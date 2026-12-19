/**
 * 思源笔记 HTTP 客户端（设计 siyuan-client.ts / 1.11 / 1.13）。
 * - 全部请求走 node:http/https，不用全局 fetch——undici 的 headersTimeout 固定 300 秒
 *   且无法配置，大文件上传会在「请求体发送完毕、等待响应头」阶段被掐断（设计 1.11 已验证）；
 * - 大文件上传用手工拼装 multipart + fs.createReadStream 流式发送，下载流式直接落盘，
 *   全程不把文件内容读进内存；取消即 destroy，语义直接；
 * - 错误分类产出中文消息（网络/超时/HTTP 状态/内核 code），不透传思源原始英文错误
 *   （设计 S7）；内核原始 msg 只留在内部字段供只读判定与排查，永不直接展示；
 * - Token 经 tokenProvider() 惰性获取，本模块不持久化配置、不打日志；
 * - 纯 Node 实现，不依赖 electron；transport 可构造注入，测试走假思源真实 HTTP。
 */
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import { basename, dirname } from 'node:path';
import { Readable } from 'node:stream';
import {
  SIYUAN_DOC_ID_PATTERN,
  SIYUAN_MIN_VERSION,
  SIYUAN_NOTEBOOK_NAME_MAX,
  SIYUAN_PROBE_TIMEOUT_MS,
  SIYUAN_REQUEST_TIMEOUT_MS
} from '../../shared/constants';
import type {
  SiyuanConnectionKind,
  SiyuanConnectionResult,
  SiyuanNotebook
} from '../../shared/types';
import { ValidationError } from '../safe-fs';

// ---- 错误模型 ----

/** 错误分类：网络层（unreachable/timeout/aborted）与 HTTP/内核层（auth/rate-limited/http/api） */
export type SiyuanErrorKind =
  | 'unreachable'
  | 'timeout'
  | 'aborted'
  | 'auth'
  | 'rate-limited'
  | 'http'
  | 'api';

/** 思源调用失败：message 一律由本应用生成（简体中文）；其余字段供内部分类与诊断，不直接展示 */
export class SiyuanError extends Error {
  readonly kind: SiyuanErrorKind;
  readonly httpStatus?: number;
  readonly apiCode?: number;
  /** 内核原始 msg：只读判定与内部排查用（可能含英文/路径），永不直接给用户 */
  readonly apiMsg?: string;
  /** 内核失败 data.reason（如 documentIDConflict，幂等续跑依赖，设计 1.8） */
  readonly apiReason?: string;
  /** 内核失败 data.commitState（none|committed|unknown） */
  readonly apiCommitState?: string;
  /** 内部诊断细节（底层网络错误原文等）：仅排查用，永不直接展示 */
  readonly detail?: string;

  constructor(opts: {
    kind: SiyuanErrorKind;
    message: string;
    httpStatus?: number;
    apiCode?: number;
    apiMsg?: string;
    apiReason?: string;
    apiCommitState?: string;
    detail?: string;
  }) {
    super(opts.message);
    this.name = 'SiyuanError';
    this.kind = opts.kind;
    this.httpStatus = opts.httpStatus;
    this.apiCode = opts.apiCode;
    this.apiMsg = opts.apiMsg;
    this.apiReason = opts.apiReason;
    this.apiCommitState = opts.apiCommitState;
    this.detail = opts.detail;
  }
}

/** 是否内核只读拒绝（CheckReadonly：HTTP 200 + code -1 + 只读提示，kernel/model/session.go） */
export function isReadonlyError(err: unknown): err is SiyuanError {
  return (
    err instanceof SiyuanError &&
    err.apiCode === -1 &&
    /只读|read.?only/i.test(err.apiMsg ?? '')
  );
}

// ---- 传输层（可注入；测试用假思源走真实 HTTP）----

export interface SiyuanTransportRequest {
  method: 'GET' | 'POST';
  /** 接口路径（如 /api/query/sql），传输层与自身 baseUrl 拼接 */
  path: string;
  /** JSON 请求体（与 streamBody 二选一） */
  body?: unknown;
  /** 流式请求体（手工拼装 multipart）：直接管道进 socket，不在内存缓冲 */
  streamBody?: { stream: Readable; contentLength: number; contentType: string };
  /** 附加请求头（Authorization 由客户端统一加） */
  headers?: Record<string, string>;
  /** 非流式请求超时毫秒；0 或缺省为不超时（流式上传/下载不设短超时，设计 1.11） */
  timeoutMs?: number;
  signal?: AbortSignal;
  /** 期望二进制响应（下载）：直接返回流，不读进内存 */
  binary?: boolean;
}

export interface SiyuanTransportResponse {
  status: number;
  headers: Record<string, string>;
  /** 文本响应体（未设 binary 时） */
  text?: string;
  /** 二进制响应流（设 binary 时） */
  stream?: Readable;
}

export interface SiyuanTransport {
  request(req: SiyuanTransportRequest): Promise<SiyuanTransportResponse>;
}

export interface SiyuanTransportOptions {
  baseUrl: string;
  /** JSON 响应体字节上限（防御病态大响应），默认 64MB */
  maxResponseBytes?: number;
}

const DEFAULT_MAX_RESPONSE_BYTES = 64 * 1024 * 1024;

/** 地址规范化：去首尾空白与末尾斜杠（指纹计算与请求拼接共用） */
function normalizeEndpoint(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/** 严格校验并规范化思源地址（客户端构造用） */
export function normalizeSiyuanBaseUrl(raw: string): string {
  const trimmed = normalizeEndpoint(raw);
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) {
    throw new ValidationError('思源地址必须以 http:// 或 https:// 开头，且不能包含空格');
  }
  return trimmed;
}

function classifyNetworkError(err: Error): SiyuanError {
  return new SiyuanError({
    kind: 'unreachable',
    message: '无法连接思源服务，请检查地址与端口是否正确、思源是否已启动。',
    detail: err.message
  });
}

/** node:http/https 实现：支持流式请求体、二进制响应流、超时与取消（设计 1.11） */
export class NodeHttpTransport implements SiyuanTransport {
  private readonly baseUrl: string;
  private readonly maxResponseBytes: number;

  constructor(opts: SiyuanTransportOptions) {
    this.baseUrl = normalizeSiyuanBaseUrl(opts.baseUrl);
    this.maxResponseBytes = opts.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
  }

  request(req: SiyuanTransportRequest): Promise<SiyuanTransportResponse> {
    return new Promise<SiyuanTransportResponse>((resolve, reject) => {
      let settled = false;
      let timer: NodeJS.Timeout | null = null;
      let onAbort: (() => void) | null = null;
      const cleanup = (): void => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        if (onAbort && req.signal) {
          req.signal.removeEventListener('abort', onAbort);
          onAbort = null;
        }
      };
      const settle = (fn: () => void): void => {
        if (!settled) {
          settled = true;
          cleanup();
          fn();
        }
      };

      if (req.signal?.aborted) {
        settle(() => reject(new SiyuanError({ kind: 'aborted', message: '请求已取消' })));
        return;
      }

      const url = `${this.baseUrl}${req.path}`;
      const headers: Record<string, string> = { ...req.headers };
      let payload: Buffer | undefined;
      if (req.streamBody) {
        headers['content-length'] = String(req.streamBody.contentLength);
        headers['content-type'] = req.streamBody.contentType;
      } else if (req.body !== undefined) {
        payload = Buffer.from(JSON.stringify(req.body), 'utf8');
        headers['content-length'] = String(payload.length);
        headers['content-type'] ??= 'application/json';
      }

      const lib = url.startsWith('https://') ? https : http;
      const r = lib.request(url, { method: req.method, headers }, (res) => {
        const status = res.statusCode ?? 0;
        const resHeaders: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers)) {
          if (typeof v === 'string') resHeaders[k] = v;
          else if (Array.isArray(v)) resHeaders[k] = v.join(', ');
        }
        if (req.binary) {
          settle(() => resolve({ status, headers: resHeaders, stream: res }));
          // 响应流仍在使用：取消监听保留到流关闭，取消时销毁请求与响应使流报错
          if (req.signal) {
            const signal = req.signal;
            onAbort = (): void => {
              r.destroy();
              // 带错误销毁：响应流会触发 error 事件，调用方据此落定取消
              res.destroy(new SiyuanError({ kind: 'aborted', message: '请求已取消' }));
            };
            signal.addEventListener('abort', onAbort, { once: true });
            res.on('close', () => {
              if (onAbort) {
                signal.removeEventListener('abort', onAbort);
                onAbort = null;
              }
            });
          }
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let overflow = false;
        res.on('data', (chunk: Buffer) => {
          if (overflow) return;
          size += chunk.length;
          if (size > this.maxResponseBytes) {
            overflow = true;
            settle(() =>
              reject(
                new SiyuanError({
                  kind: 'http',
                  message: `思源接口返回内容过大（超过 ${this.maxResponseBytes} 字节）`,
                  httpStatus: status
                })
              )
            );
            r.destroy();
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          settle(() =>
            resolve({ status, headers: resHeaders, text: Buffer.concat(chunks).toString('utf8') })
          );
        });
        res.on('error', (err: Error) => {
          settle(() =>
            reject(
              req.signal?.aborted
                ? new SiyuanError({ kind: 'aborted', message: '请求已取消' })
                : classifyNetworkError(err)
            )
          );
        });
      });

      r.on('error', (err: Error) => {
        settle(() =>
          reject(
            req.signal?.aborted
              ? new SiyuanError({ kind: 'aborted', message: '请求已取消' })
              : classifyNetworkError(err)
          )
        );
      });

      if (req.signal) {
        const signal = req.signal;
        onAbort = (): void => {
          // 先主动落定取消（destroy 未必触发 error 事件），再销毁请求释放连接
          settle(() => reject(new SiyuanError({ kind: 'aborted', message: '请求已取消' })));
          r.destroy();
        };
        signal.addEventListener('abort', onAbort, { once: true });
      }

      if ((req.timeoutMs ?? 0) > 0 && !req.streamBody) {
        timer = setTimeout(() => {
          settle(() => reject(new SiyuanError({ kind: 'timeout', message: '请求思源接口超时' })));
          r.destroy();
        }, req.timeoutMs as number);
      }

      // payload 仅用于计算 content-length，发送由 Node 按 header 处理
      if (payload) {
        r.end(payload);
      } else if (!req.streamBody) {
        r.end();
      } else {
        req.streamBody.stream.pipe(r);
      }
    });
  }
}

// ---- 客户端 ----

export interface SiyuanClientOptions {
  /** 思源地址（http://host:port） */
  baseUrl: string;
  /** 惰性获取 Token（主进程从配置注入；本模块不持久化、不打日志） */
  tokenProvider: () => string;
  /** 注入传输层（测试用假思源，走真实 HTTP） */
  transport?: SiyuanTransport;
  /** 探测全程时限（缺省 SIYUAN_PROBE_TIMEOUT_MS=10 秒；测试可缩短） */
  probeTimeoutMs?: number;
}

/** 内核响应信封：{ code, msg, data }；SQL 接口顶层另有 limit / truncated */
interface SiyuanEnvelope<T> {
  code: number;
  msg: string;
  data: T;
  limit?: number;
  truncated?: boolean;
}

/** 各方法的可选调用参数 */
export interface SiyuanCallOptions {
  /** SQL 模式：readonly（默认，单条只读语句）/ multiple（多条语句） */
  mode?: 'readonly' | 'multiple';
  /** 超时毫秒；缺省用 SIYUAN_REQUEST_TIMEOUT_MS */
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** SQL 查询结果：rows 列名为语句别名；limit/truncated 来自信封顶层（设计 8 保护④依赖 truncated） */
export interface SiyuanSqlResult {
  rows: Array<Record<string, unknown>>;
  /** 内核实际应用的行数上限（自带 LIMIT 的语句为 0） */
  limit: number;
  /** 是否被内核 search.limit 截断 */
  truncated: boolean;
}

/** createDocByParent 请求（标题固定 plain 格式；tags 逗号分隔字符串，设计 1.2 5b） */
export interface CreateDocRequest {
  notebook: string;
  parentID?: string | null;
  /** 文档 ID：必须匹配 SIYUAN_DOC_ID_PATTERN（14 位时间戳-7 位随机） */
  id: string;
  title: string;
  markdown: string;
  tags?: string;
}

/** 内核返回的文档路径信息（DocumentPath 子集） */
export interface DocPathInfo {
  notebook: string;
  id: string;
  parentID: string | null;
  path: string;
  displayPath: string;
  revision?: string;
}

export interface CreatedDocInfo {
  id: string;
  document: DocPathInfo;
}

/** exportMdContent 结果 */
export interface ExportMdResult {
  hPath: string;
  content: string;
}

export interface UploadAssetOptions {
  /** 本地文件绝对路径 */
  localPath: string;
  /** 上传文件名（默认取本地文件名；思源对重名自动调整，以返回路径为准） */
  fileName?: string;
  signal?: AbortSignal;
  /** 进度：已写字节/总字节（按实际写入计，设计 1.11） */
  onProgress?: (written: number, total: number) => void;
}

export interface UploadAssetResult {
  /** 思源资源路径（succFiles[].path；重名时内核会调整，以此为准） */
  path: string;
  name: string;
  index: number;
}

export interface DownloadFileOptions {
  signal?: AbortSignal;
  /** 进度：已收字节/总字节（总字节来自 content-length，可能缺失记 0） */
  onProgress?: (written: number, total: number) => void;
}

interface RawNotebook {
  id?: unknown;
  name?: unknown;
  icon?: unknown;
  closed?: unknown;
  encrypted?: unknown;
  unlocked?: unknown;
}

interface AssetUploadData {
  errFiles?: string[] | null;
  failedFiles?: Array<{ index?: number; name?: string; error?: string }> | null;
  succFiles?: Array<{ index?: number; name?: string; path?: string }> | null;
  succMap?: Record<string, string> | null;
}

interface SearchHistoryData {
  itemCounts?: number;
  histories?: string[];
  pageCount?: number;
  totalCount?: number;
}

function toNotebook(raw: RawNotebook): SiyuanNotebook {
  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    name: typeof raw.name === 'string' ? raw.name : '',
    icon: typeof raw.icon === 'string' ? raw.icon : '',
    closed: raw.closed === true,
    encrypted: raw.encrypted === true,
    unlocked: raw.unlocked === true
  };
}

function httpKindFor(status: number): SiyuanErrorKind {
  if (status === 401) return 'auth';
  if (status === 429) return 'rate-limited';
  return 'http';
}

function envelopeError(
  env: { code: number; msg: string; data: unknown },
  httpStatus?: number
): SiyuanError {
  const d =
    env.data !== null && typeof env.data === 'object'
      ? (env.data as Record<string, unknown>)
      : null;
  return new SiyuanError({
    kind: 'api',
    message: `思源接口返回错误（code ${env.code}）`,
    httpStatus,
    apiCode: env.code,
    apiMsg: env.msg,
    apiReason: d && typeof d['reason'] === 'string' ? d['reason'] : undefined,
    apiCommitState: d && typeof d['commitState'] === 'string' ? d['commitState'] : undefined
  });
}

function sanitizeFileName(name: string): string {
  // multipart 头里的 filename 不能含引号/换行/反斜杠，替换为下划线（本应用媒体名均为 ASCII）
  const cleaned = name.replace(/[\r\n"\\]/g, '_');
  return cleaned.length > 0 ? cleaned : 'file';
}

/** 版本串归一化：取前三段数字（"3.9.0" / "v3.9.0" / "3.9.0-nightly" 均可解析）；解析不出返回 null */
function normalizeVersion(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(raw.trim());
  if (!m) return null;
  return `${m[1]}.${m[2]}.${m[3] ?? '0'}`;
}

/** 版本号比较：a<b → -1，a=b → 0，a>b → 1（按数值段比较） */
export function compareVersions(a: string, b: string): number {
  const pa = normalizeVersion(a);
  const pb = normalizeVersion(b);
  if (!pa || !pb) return 0;
  const [a1, a2, a3] = pa.split('.').map(Number);
  const [b1, b2, b3] = pb.split('.').map(Number);
  return a1 - b1 || a2 - b2 || a3 - b3;
}

/** SHA-256 十六进制（笔记内容指纹与地址/Token 指纹共用） */
export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/** 思源地址指纹（不含 Token）：同步记录 endpointFp 用，地址变了即视为换了实例 */
export function siyuanEndpointFp(baseUrl: string): string {
  return sha256Hex(normalizeEndpoint(baseUrl));
}

/** 「地址+Token」指纹：连接状态 testedFp 用；任一变化即视为未测试（P0-03） */
export function siyuanTestedFp(baseUrl: string, token: string): string {
  return sha256Hex(`${normalizeEndpoint(baseUrl)}\n${token}`);
}

/** 时区探测 SQL：%s 取 UTC 秒、localtime 取思源机器墙钟；差值即偏移（P0-17 要求误差 ≤1 秒） */
const TZ_SQL =
  "SELECT strftime('%s','now') AS now_utc, strftime('%Y-%m-%d %H:%M:%S','now','localtime') AS now_local LIMIT 1";

/** 探测能力快照（probeCapabilities 产出；buildConnectionResult 映射为用户结果） */
export interface SiyuanCapabilities {
  ok: boolean;
  kind: SiyuanConnectionKind;
  version?: string;
  notebooks: SiyuanNotebook[];
  readonly: boolean;
  /** 时区偏移分钟（东正西负）；null=探测失败 */
  timezoneOffsetMinutes: number | null;
  timezoneProbeFailed: boolean;
}

/** 探测中网络层错误的归类（只读/SQL 不可用等内核层错误不在这里处理） */
function probeNetworkKind(err: unknown): SiyuanConnectionKind {
  if (err instanceof SiyuanError) {
    if (err.kind === 'timeout') return 'timeout';
    if (err.kind === 'auth') return 'token-invalid';
    if (err.kind === 'rate-limited') return 'rate-limited';
  }
  return 'unreachable';
}

export class SiyuanClient {
  private readonly transport: SiyuanTransport;
  private readonly tokenProvider: () => string;
  private readonly probeTimeoutMs: number;

  constructor(opts: SiyuanClientOptions) {
    const baseUrl = normalizeSiyuanBaseUrl(opts.baseUrl);
    this.tokenProvider = opts.tokenProvider;
    this.transport = opts.transport ?? new NodeHttpTransport({ baseUrl });
    this.probeTimeoutMs =
      typeof opts.probeTimeoutMs === 'number' && opts.probeTimeoutMs > 0
        ? opts.probeTimeoutMs
        : SIYUAN_PROBE_TIMEOUT_MS;
  }

  /** Authorization 头：内核接受 Token 等多种前缀，本应用统一 "Token "（设计 1.13） */
  private authHeaders(): Record<string, string> {
    const token = this.tokenProvider();
    return token.length > 0 ? { Authorization: `Token ${token}` } : {};
  }

  /** POST JSON 接口并解析信封；非 2xx / code!=0 抛 SiyuanError */
  private async requestJson<T>(
    path: string,
    body: unknown,
    opts?: SiyuanCallOptions
  ): Promise<SiyuanEnvelope<T>> {
    const res = await this.transport.request({
      method: 'POST',
      path,
      body,
      headers: this.authHeaders(),
      timeoutMs: opts?.timeoutMs ?? SIYUAN_REQUEST_TIMEOUT_MS,
      signal: opts?.signal
    });
    if (res.status === 401) {
      throw new SiyuanError({ kind: 'auth', message: 'Token 无效', httpStatus: 401 });
    }
    if (res.status === 429) {
      throw new SiyuanError({
        kind: 'rate-limited',
        message: '认证失败次数过多：思源暂时拒绝了连接',
        httpStatus: 429
      });
    }
    if (res.status < 200 || res.status >= 300) {
      throw new SiyuanError({
        kind: httpKindFor(res.status),
        message: `思源接口返回 HTTP ${res.status}`,
        httpStatus: res.status
      });
    }
    let env: SiyuanEnvelope<T> | null = null;
    try {
      env = JSON.parse(res.text ?? '') as SiyuanEnvelope<T>;
    } catch {
      env = null;
    }
    if (!env || typeof env.code !== 'number') {
      throw new SiyuanError({
        kind: 'api',
        message: '思源接口返回了无法解析的内容',
        httpStatus: res.status
      });
    }
    if (env.code !== 0) throw envelopeError(env, res.status);
    return env;
  }

  private async callData<T>(
    path: string,
    body: unknown,
    opts?: SiyuanCallOptions
  ): Promise<T> {
    const env = await this.requestJson<T>(path, body, opts);
    return env.data;
  }

  // ---- 探测与连接（设计 1.13：6 步顺序，全程 SIYUAN_PROBE_TIMEOUT_MS 时限）----

  /**
   * 连接探测：版本（公开）→ 笔记本列表（401/429）→ 版本比较 → SQL 只读探测 →
   * flushTransaction（只读签名）→ 时区偏移。只读签名在第 4、5 步都会检查
   * （query/sql 与 flushTransaction 都是 WritableAccess）。
   * 取消信号触发时向上抛 SiyuanError('aborted')，由调用方按取消处理。
   */
  async probeCapabilities(signal?: AbortSignal): Promise<SiyuanCapabilities> {
    const deadline = Date.now() + this.probeTimeoutMs;
    const remain = (): number => Math.max(1, deadline - Date.now());
    const opts = (): SiyuanCallOptions => ({ timeoutMs: remain(), signal });
    const fail = (
      kind: SiyuanConnectionKind,
      extra?: Partial<SiyuanCapabilities>
    ): SiyuanCapabilities => ({
      ok: false,
      kind,
      notebooks: [],
      readonly: false,
      timezoneOffsetMinutes: null,
      timezoneProbeFailed: false,
      ...extra
    });
    const rethrowAbort = (err: unknown): void => {
      if (err instanceof SiyuanError && err.kind === 'aborted') throw err;
    };

    // 1. 版本（公开接口，无需 Token；失败 → 网络错误/超时）
    let version: string;
    try {
      const data = await this.callData<string>('/api/system/version', {}, opts());
      const normalized = normalizeVersion(data);
      if (normalized === null) {
        // 返回内容不像思源（被代理劫持或异常古老版本），按无法连接处理
        return fail('unreachable');
      }
      version = normalized;
    } catch (err) {
      rethrowAbort(err);
      return fail(probeNetworkKind(err));
    }

    // 2. 笔记本列表（需要 Token；401 → Token 无效，429 → 限流）
    let notebooks: SiyuanNotebook[];
    try {
      notebooks = await this.lsNotebooks(opts());
    } catch (err) {
      rethrowAbort(err);
      return fail(probeNetworkKind(err), { version });
    }

    // 3. 版本比较（低于 v3.9.0 → 版本过低）
    if (compareVersions(version, SIYUAN_MIN_VERSION) < 0) {
      return fail('version-too-low', { version });
    }

    // 4/5 步共用的失败归类：只读签名 → readonly；网络层 → 对应分类；
    // 其余（接口被拒、code!=0）→ SQL 不可用（发布模式等）
    const stepFailure = (err: unknown): SiyuanCapabilities => {
      rethrowAbort(err);
      const extra = { version, notebooks };
      if (isReadonlyError(err)) return fail('readonly', { ...extra, readonly: true });
      if (err instanceof SiyuanError) {
        if (err.kind === 'timeout') return fail('timeout', extra);
        if (err.kind === 'unreachable') return fail('unreachable', extra);
      }
      return fail('sql-unavailable', extra);
    };

    // 4. SQL 探测（mode=readonly；只读实例在此即被拒 → readonly）
    try {
      await this.sql('SELECT 1 AS probe LIMIT 1', { ...opts(), mode: 'readonly' });
    } catch (err) {
      return stepFailure(err);
    }

    // 5. flushTransaction（只读实例的第二处只读签名）
    try {
      await this.flushTransaction(opts());
    } catch (err) {
      return stepFailure(err);
    }

    // 6. 时区偏移（失败不影响整体结论：退回本机时区换算，P0-17）
    let timezoneOffsetMinutes: number | null = null;
    let timezoneProbeFailed = false;
    try {
      const result = await this.sql(TZ_SQL, { ...opts(), mode: 'readonly' });
      const row = result.rows[0];
      const utcSec = Number(row?.['now_utc']);
      const localRaw = row?.['now_local'];
      const localMs =
        typeof localRaw === 'string' ? Date.parse(`${localRaw.replace(' ', 'T')}Z`) : NaN;
      if (Number.isFinite(utcSec) && utcSec > 0 && Number.isFinite(localMs)) {
        timezoneOffsetMinutes = Math.round((localMs / 1000 - utcSec) / 60);
      } else {
        timezoneProbeFailed = true;
      }
    } catch (err) {
      rethrowAbort(err);
      timezoneProbeFailed = true;
    }

    return {
      ok: true,
      kind: 'success',
      version,
      notebooks,
      readonly: false,
      timezoneOffsetMinutes,
      timezoneProbeFailed
    };
  }

  /** 探测事实 → 用户可见结果（文案逐字取自设计 1.13） */
  static buildConnectionResult(caps: SiyuanCapabilities): SiyuanConnectionResult {
    switch (caps.kind) {
      case 'success':
        return {
          ok: true,
          kind: 'success',
          message: `已连接 · 思源 ${caps.version} · ${caps.notebooks.length} 个笔记本`,
          version: caps.version,
          notebookCount: caps.notebooks.length,
          readonly: false,
          timezoneOffsetMinutes: caps.timezoneOffsetMinutes,
          ...(caps.timezoneProbeFailed
            ? { timezoneNote: '未能探测思源所在时区，时间换算暂按本机时区处理。' }
            : {})
        };
      case 'version-too-low':
        return {
          ok: false,
          kind: 'version-too-low',
          version: caps.version,
          message: `思源版本过低：当前 ${caps.version}，本功能需要思源 v${SIYUAN_MIN_VERSION} 或更高版本。请先在 NAS 上升级思源笔记，再点击「测试连接」。`
        };
      case 'readonly':
        return {
          ok: false,
          kind: 'readonly',
          version: caps.version,
          readonly: true,
          message: '已连接，但该实例为只读模式：无法推送，也无法拉取。请关闭思源的只读模式后再试。'
        };
      case 'token-invalid':
        return {
          ok: false,
          kind: 'token-invalid',
          message: 'Token 无效：请核对思源「设置 → 关于」中的 API token 后重新填写。'
        };
      case 'rate-limited':
        return {
          ok: false,
          kind: 'rate-limited',
          message: '认证失败次数过多：思源暂时拒绝了连接，请稍后再试。'
        };
      case 'sql-unavailable':
        return {
          ok: false,
          kind: 'sql-unavailable',
          version: caps.version,
          message: `已连接（思源 ${caps.version}），但缺少同步所需的接口（发布模式下不可用）。请在普通模式下使用。`
        };
      default:
        // timeout / unreachable 共用「无法连接」文案（设计 1.13）
        return {
          ok: false,
          kind: caps.kind === 'timeout' ? 'timeout' : 'unreachable',
          message: '无法连接思源：请检查地址与端口是否正确、思源是否已启动。'
        };
    }
  }

  // ---- 笔记本 ----

  /** 笔记本列表（已关闭/已加密在界面置灰；closed 笔记本不参与 SQL 扫描） */
  async lsNotebooks(opts?: SiyuanCallOptions): Promise<SiyuanNotebook[]> {
    const data = await this.callData<{ notebooks?: RawNotebook[] }>('/api/notebook/lsNotebooks', {}, opts);
    return (data.notebooks ?? []).map(toNotebook);
  }

  /**
   * 新建笔记本：仅由用户在去向选择里点「新建专用笔记本」触发（P0-07），
   * 同步引擎与管理器不得调用。名称超 512 码点或实例只读时给出中文原因。
   */
  async createNotebook(name: string, opts?: SiyuanCallOptions): Promise<SiyuanNotebook> {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      throw new ValidationError('笔记本名称不能为空');
    }
    if ([...trimmed].length > SIYUAN_NOTEBOOK_NAME_MAX) {
      throw new ValidationError(`笔记本名称过长：最多 ${SIYUAN_NOTEBOOK_NAME_MAX} 个字符`);
    }
    try {
      const data = await this.callData<{ notebook?: RawNotebook }>(
        '/api/notebook/createNotebook',
        { name: trimmed },
        opts
      );
      return toNotebook(data.notebook ?? {});
    } catch (err) {
      if (isReadonlyError(err)) {
        throw new SiyuanError({
          kind: 'api',
          message: '思源实例为只读模式，无法新建笔记本。请关闭思源的只读模式后再试。',
          apiCode: err.apiCode,
          apiMsg: err.apiMsg
        });
      }
      throw err;
    }
  }

  // ---- SQL 与事务 ----

  /**
   * SQL 查询：本应用发出的语句一律自带 LIMIT（设计 8）；结果列名为语句别名。
   * mode 缺省 readonly（单条只读语句）；truncated=true 表示被内核 search.limit 截断。
   */
  async sql(stmt: string, opts?: SiyuanCallOptions): Promise<SiyuanSqlResult> {
    if (typeof stmt !== 'string' || stmt.trim().length === 0) {
      throw new ValidationError('SQL 语句不能为空');
    }
    const env = await this.requestJson<Array<Record<string, unknown>>>(
      '/api/query/sql',
      { stmt, mode: opts?.mode ?? 'readonly' },
      opts
    );
    return {
      rows: Array.isArray(env.data) ? env.data : [],
      limit: typeof env.limit === 'number' ? env.limit : 0,
      truncated: env.truncated === true
    };
  }

  /** 刷新写队列：写操作后需立即 SQL 读取时先调用（设计 8；只读实例会报只读错误） */
  async flushTransaction(opts?: SiyuanCallOptions): Promise<void> {
    await this.callData<unknown>('/api/sqlite/flushTransaction', undefined, opts);
  }

  // ---- 文档写入（顺序约定见设计 1.2：createDocHistory → updateBlock →(标题变)renameDocByID → setBlockAttrs → 重读）----

  /**
   * 以指定 ID 创建文档（v3.9.0 起可用）。documentIDConflict 表示「上次已创建」，
   * 引擎据此幂等续跑（1.8）；apiCommitState 指明落盘状态。
   */
  async createDocByParent(
    req: CreateDocRequest,
    opts?: SiyuanCallOptions
  ): Promise<CreatedDocInfo> {
    if (!SIYUAN_DOC_ID_PATTERN.test(req.id)) {
      throw new ValidationError(`思源文档 ID 不合法：${req.id}`);
    }
    const body: Record<string, unknown> = {
      notebook: req.notebook,
      parentID: req.parentID ?? null,
      id: req.id,
      title: { format: 'plain', text: req.title },
      markdown: req.markdown
    };
    if (req.tags !== undefined && req.tags.length > 0) body['tags'] = req.tags;
    const data = await this.callData<{ id?: string; document?: Partial<DocPathInfo> }>(
      '/api/filetree/createDocByParent',
      body,
      opts
    );
    const doc = data.document ?? {};
    return {
      id: typeof data.id === 'string' ? data.id : req.id,
      document: {
        notebook: typeof doc.notebook === 'string' ? doc.notebook : req.notebook,
        id: typeof doc.id === 'string' ? doc.id : req.id,
        parentID: doc.parentID ?? null,
        path: typeof doc.path === 'string' ? doc.path : '',
        displayPath: typeof doc.displayPath === 'string' ? doc.displayPath : '',
        revision: typeof doc.revision === 'string' ? doc.revision : undefined
      }
    };
  }

  /** 覆盖文档正文：内核在同事务内「校验 → 删除子块 → appendInsert」，文档 ID/标题/属性不变（1.2 1） */
  async updateBlock(docId: string, markdown: string, opts?: SiyuanCallOptions): Promise<void> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    await this.callData<unknown>(
      '/api/block/updateBlock',
      { id: docId, data: markdown, dataType: 'markdown' },
      opts
    );
  }

  /** 重命名文档（会刷新 updated，故必须放在读取 updated 之前；笔记本根文档不得调用） */
  async renameDocByID(docId: string, title: string, opts?: SiyuanCallOptions): Promise<void> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    await this.callData<unknown>('/api/filetree/renameDocByID', { id: docId, title }, opts);
  }

  /** 删除文档：内核无条件先备份进历史，备份失败即中止删除（1.2 2a，P0-12⑤ 的依据） */
  async removeDocByID(docId: string, opts?: SiyuanCallOptions): Promise<void> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    await this.callData<unknown>('/api/filetree/removeDocByID', { id: docId }, opts);
  }

  /** 写块属性（custom-kb-* 身份与状态属性；不刷新 updated，1.2 5e） */
  async setBlockAttrs(
    docId: string,
    attrs: Record<string, string>,
    opts?: SiyuanCallOptions
  ): Promise<void> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    await this.callData<unknown>('/api/attr/setBlockAttrs', { id: docId, attrs }, opts);
  }

  /** 读块属性（S2 删除前复核身份用） */
  async getBlockAttrs(docId: string, opts?: SiyuanCallOptions): Promise<Record<string, string>> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    const data = await this.callData<Record<string, string>>(
      '/api/attr/getBlockAttrs',
      { id: docId },
      opts
    );
    return data ?? {};
  }

  /**
   * 导出文档为 Markdown。固定参数（设计 1.2 5d）：yfm:false、addTitle:false、
   * headingNumber:false、refMode:2（引用按思源原样保留）。
   */
  async exportMdContent(docId: string, opts?: SiyuanCallOptions): Promise<ExportMdResult> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    const data = await this.callData<{ hPath?: string; content?: string }>(
      '/api/export/exportMdContent',
      { id: docId, yfm: false, addTitle: false, headingNumber: false, refMode: 2 },
      opts
    );
    return {
      hPath: typeof data.hPath === 'string' ? data.hPath : '',
      content: typeof data.content === 'string' ? data.content : ''
    };
  }

  // ---- 历史（可恢复性依据，1.7 / S1）----

  /** 覆盖前主动快照：不受周期历史开关影响（1.2 2b） */
  async createDocHistory(docId: string, opts?: SiyuanCallOptions): Promise<void> {
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError(`思源文档 ID 不合法：${docId}`);
    }
    await this.callData<unknown>('/api/history/createDocHistory', { id: docId }, opts);
  }

  /** 按文档 ID 复核历史条数（type=3 按文档 ID 匹配；op：all/update/delete） */
  async countHistory(
    docId: string,
    op: 'all' | 'update' | 'delete',
    opts?: SiyuanCallOptions
  ): Promise<number> {
    const data = await this.callData<SearchHistoryData>('/api/history/searchHistory', {
      query: docId,
      type: 3,
      op,
      page: 1
    }, opts);
    return typeof data.totalCount === 'number' ? data.totalCount : 0;
  }

  // ---- 资源（流式上传/下载，设计 1.11）----

  /**
   * 上传单个资源文件：手工拼装 multipart（字段名 file[]），文件流式发送不进内存。
   * 内核 code=0 但逐文件失败时会回报 failedFiles，此处一并检查（asset_test.go 先例）。
   */
  async uploadAsset(opts: UploadAssetOptions): Promise<UploadAssetResult> {
    const localPath = opts.localPath;
    let size: number;
    try {
      size = (await stat(localPath)).size;
    } catch {
      throw new ValidationError(`本地文件不存在或不可读：${basename(localPath)}`);
    }
    const name = sanitizeFileName(opts.fileName ?? basename(localPath));
    const boundary = `----kb${randomBytes(12).toString('hex')}`;
    const header = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file[]"; filename="${name}"\r\nContent-Type: application/octet-stream\r\n\r\n`,
      'utf8'
    );
    const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');

    const fileStream = createReadStream(localPath);
    if (opts.signal?.aborted) {
      fileStream.destroy();
      throw new SiyuanError({ kind: 'aborted', message: '请求已取消' });
    }
    // 监听器在生成器结束时移除，避免长任务中同一 signal 上累积
    const abortListener = (): void => {
      fileStream.destroy();
    };
    opts.signal?.addEventListener('abort', abortListener, { once: true });

    let written = 0;
    async function* body(): AsyncGenerator<Buffer> {
      yield header;
      try {
        for await (const chunk of fileStream) {
          const buf = chunk as Buffer;
          written += buf.length;
          opts.onProgress?.(written, size);
          yield buf;
        }
      } finally {
        fileStream.destroy();
        opts.signal?.removeEventListener('abort', abortListener);
      }
      yield footer;
    }

    const res = await this.transport.request({
      method: 'POST',
      path: '/api/asset/upload',
      streamBody: {
        stream: Readable.from(body()),
        contentLength: header.length + size + footer.length,
        contentType: `multipart/form-data; boundary=${boundary}`
      },
      headers: this.authHeaders(),
      signal: opts.signal
    });
    if (res.status !== 200) {
      throw new SiyuanError({
        kind: httpKindFor(res.status),
        message:
          res.status === 401
            ? 'Token 无效'
            : res.status === 429
              ? '认证失败次数过多：思源暂时拒绝了连接'
              : `思源接口返回 HTTP ${res.status}`,
        httpStatus: res.status
      });
    }
    let env: SiyuanEnvelope<AssetUploadData>;
    try {
      env = JSON.parse(res.text ?? '') as SiyuanEnvelope<AssetUploadData>;
    } catch {
      throw new SiyuanError({
        kind: 'api',
        message: '思源接口返回了无法解析的内容',
        httpStatus: res.status
      });
    }
    if (env.code !== 0) throw envelopeError(env, res.status);
    const succ = env.data?.succFiles?.[0];
    if (succ && typeof succ.path === 'string' && succ.path.length > 0) {
      return { path: succ.path, name: succ.name ?? name, index: succ.index ?? 0 };
    }
    // code 0 但单文件失败：不能只看外层 code
    const failed = env.data?.failedFiles?.[0];
    throw new SiyuanError({
      kind: 'api',
      message: `资源上传失败：${failed?.name ?? name}`,
      httpStatus: res.status,
      apiCode: env.code,
      apiMsg: env.msg
    });
  }

  /**
   * 下载思源资源到本地（remotePath 为工作空间相对路径，如 /assets/20261213/xxx.png，
   * 原样透传内核返回的路径）。流式落盘：临时文件 + 改名，失败/取消不留半截文件。
   */
  async downloadFile(
    remotePath: string,
    localPath: string,
    opts?: DownloadFileOptions
  ): Promise<void> {
    const res = await this.transport.request({
      method: 'POST',
      path: '/api/file/getFile',
      body: { path: remotePath },
      headers: this.authHeaders(),
      signal: opts?.signal,
      binary: true
    });
    if (res.status !== 200 || !res.stream) {
      throw new SiyuanError({
        kind: httpKindFor(res.status),
        message:
          res.status === 401
            ? 'Token 无效'
            : res.status === 429
              ? '认证失败次数过多：思源暂时拒绝了连接'
              : `思源接口返回 HTTP ${res.status}`,
        httpStatus: res.status
      });
    }
    const totalRaw = Number(res.headers['content-length'] ?? '');
    const total = Number.isFinite(totalRaw) && totalRaw > 0 ? totalRaw : 0;
    const tmpPath = `${localPath}.${process.pid}.tmp`;
    try {
      await mkdir(dirname(localPath), { recursive: true });
      await new Promise<void>((resolve, reject) => {
        const out = createWriteStream(tmpPath);
        let written = 0;
        const stream = res.stream as Readable;
        stream.on('data', (chunk: Buffer) => {
          written += chunk.length;
          opts?.onProgress?.(written, total);
        });
        stream.on('error', reject);
        out.on('error', reject);
        out.on('finish', resolve);
        stream.pipe(out);
      });
      // 双保险：取消与流结束竞态时，以取消信号为准（流可能恰好 finish 而未报错）
      if (opts?.signal?.aborted) {
        throw new SiyuanError({ kind: 'aborted', message: '请求已取消' });
      }
      await rename(tmpPath, localPath);
    } catch (err) {
      await rm(tmpPath, { force: true }).catch(() => undefined);
      if (opts?.signal?.aborted) {
        throw new SiyuanError({ kind: 'aborted', message: '请求已取消' });
      }
      throw err;
    }
  }
}