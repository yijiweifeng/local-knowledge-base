/**
 * 假思源服务器（设计 1.16 / 第 8 节）：只监听 127.0.0.1、纯内存实现，
 * 供单元测试与界面手工验证的隔离环境使用——绝不连接真实思源实例。
 *
 * T01 覆盖连接与查询子集：
 * - /api/system/version（公开，无需 Token）
 * - /api/notebook/lsNotebooks、/api/notebook/createNotebook
 * - /api/query/sql（含时区探测语句仿真、内核截断语义仿真）
 * - /api/sqlite/flushTransaction
 * T03 扩展（引擎测试所需的完整写路径与引用语义）：
 * - 文档写入：createDocByParent（含 documentIDConflict）、updateBlock、renameDocByID、
 *   removeDocByID（含级联子文档、笔记本文档拒删）
 * - 属性：setBlockAttrs / getBlockAttrs（custom-kb-* 与 tags）
 * - 导出：exportMdContent；历史：createDocHistory / searchHistory（删除后复核）
 * - 资源：asset/upload（multipart 解析）、file/getFile（二进制下载）
 * - SQL 仿真：按文档 ID / 笔记本取文档行、attributes 查询、refs 引用聚合、子文档计数
 *   （语句形态与引擎发出的模板一一对应，见 simSql）
 * - P0-14 降级检测 SQL 仿真：块类型计数（FakeDoc.blockTypes）/ 指向文档外的块引用计数 /
 *   闪卡属性计数（文档属性行仿真）
 * 以及故障注入（HTTP 状态码 / 延迟 / 断开连接 / code!=0 信封，对所有路径生效）。
 *
 * 独立启动入口（设计第 8 节手工验证，只监听 127.0.0.1:16806）：
 *   npx tsx src/core/siyuan/__tests__/fake-siyuan-server.ts --port 16806
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

/** 假笔记本（lsNotebooks / createNotebook 的公开字段子集） */
export interface FakeNotebook {
  id: string;
  name: string;
  icon?: string;
  closed?: boolean;
  encrypted?: boolean;
  unlocked?: boolean;
}

/** 假文档（blocks 表 type='d' 行的内存形态） */
export interface FakeDoc {
  id: string;
  /** 所在笔记本（box） */
  notebook: string;
  parentID: string | null;
  /** 思源文档路径 */
  hpath: string;
  title: string;
  /** Markdown 正文（导出原样返回） */
  content: string;
  /** 14 位本地时间戳（思源时间形态） */
  updated: string;
  created: string;
  /** 块属性（custom-kb-* 与 tags） */
  attrs: Record<string, string>;
  /**
   * 子块类型清单（P0-14 降级检测仿真用）：对应 blocks 表中 root_id 为该文档的非文档块。
   * 假思源不建模子块行，以本清单表达「文档下存在某类块」（如 mindmap / query_embed / iframe）。
   */
  blockTypes: string[];
}

/** 假 refs 表行（列语义见设计 1.2 的 3b / 1.9） */
export interface FakeRefRow {
  /** 发起引用的块 */
  blockId: string;
  /** 发起引用块所在文档 */
  rootId: string;
  /** 被引用的块 */
  defBlockId: string;
  /** 被引用块所在文档 */
  defBlockRootId: string;
}

/** 假历史条目（searchHistory type=3 的文档历史） */
export interface FakeHistoryEntry {
  id: string;
  docId: string;
  op: 'create' | 'update' | 'delete' | 'rename';
  /** 14 位本地时间戳 */
  at: string;
}

/** 故障注入动作 */
export type FakeFaultAction =
  /** 直接返回指定 HTTP 状态码（如 401 / 429 / 500） */
  | { type: 'status'; status: number }
  /** 延迟响应（配合客户端短超时测超时分类；延迟后仍按正常流程处理） */
  | { type: 'delay'; ms: number }
  /** 直接断开连接（测「无法连接」分类） */
  | { type: 'disconnect' }
  /** HTTP 200 但信封 code!=0（如只读 code -1、SQL 执行错误 code 1） */
  | { type: 'apiError'; code: number; msg?: string };

export interface FakeFault {
  /** 只对以该前缀开头的路径生效；省略 = 所有路径 */
  path?: string;
  /** 作用于第 n 个匹配请求（从 1 计数）；默认 1 = 下一个匹配请求 */
  callIndex?: number;
  action: FakeFaultAction;
}

export interface FakeSiyuanOptions {
  /** 监听端口；0 = 随机（单测默认）。设计第 8 节手工验证固定用 16806 */
  port?: number;
  /** 期望的 API token（默认 'fake-token'）；version 接口公开，其余接口都要它 */
  token?: string;
  /** 版本号（默认 3.9.0） */
  version?: string;
  /** 初始笔记本列表 */
  notebooks?: FakeNotebook[];
  /** 只读实例：sql / flushTransaction / createNotebook 返回只读签名（code -1 + 只读提示） */
  readonly?: boolean;
  /** 时区偏移分钟（东正西负）；缺省按测试机真实时区返回 */
  timezoneOffsetMinutes?: number;
}

const READONLY_MSG = '只读模式下不支持该操作';
/** 内核 search.limit 默认值（无自带 LIMIT 的语句按此截断，v3.9.0 源码核实） */
const KERNEL_SEARCH_LIMIT = 64;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 生成 14 位时间戳-7 位随机的思源形态 ID */
export function genFakeId(): string {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  const ts =
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  let rand = '';
  for (let i = 0; i < 7; i++) rand += chars[Math.floor(Math.random() * chars.length)];
  return `${ts}-${rand}`;
}

export class FakeSiyuanServer {
  private server: Server | null = null;
  private portBound = 0;
  private readonly port: number;
  private readonly token: string;
  private readonly version: string;
  private readonly readonly: boolean;
  private readonly timezoneOffsetMinutes: number | null;
  private notebooks: FakeNotebook[];
  private readonly faults: FakeFault[] = [];
  private readonly counters = new Map<string, number>();
  /** 注册语句 → 返回行集（分页/截断语义测试用）；按注册顺序首个匹配生效 */
  private readonly queryRows = new Map<RegExp, unknown[]>();
  /** 文档内存库（id → FakeDoc） */
  private readonly docs = new Map<string, FakeDoc>();
  /** 引用行（refs 表仿真） */
  private readonly refRows: FakeRefRow[] = [];
  /** 历史条目（searchHistory 仿真） */
  private readonly historyEntries: FakeHistoryEntry[] = [];
  /** 资源库（思源资源路径 → 字节） */
  private readonly assets = new Map<string, Buffer>();

  constructor(opts: FakeSiyuanOptions = {}) {
    this.port = opts.port ?? 0;
    this.token = opts.token ?? 'fake-token';
    this.version = opts.version ?? '3.9.0';
    this.readonly = opts.readonly === true;
    this.timezoneOffsetMinutes =
      typeof opts.timezoneOffsetMinutes === 'number' ? opts.timezoneOffsetMinutes : null;
    this.notebooks = (opts.notebooks ?? []).map((nb) => ({ ...nb }));
  }

  // ---- 测试夹具 API（种子数据与断言） ----

  /** 当前生效的时区偏移分钟（与 tzRow 一致） */
  private get effectiveOffsetMinutes(): number {
    return this.timezoneOffsetMinutes ?? -new Date().getTimezoneOffset();
  }

  /** 14 位本地时间戳（按假思源时区） */
  private nowStamp(): string {
    const local = new Date(Date.now() + this.effectiveOffsetMinutes * 60_000);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return (
      `${local.getUTCFullYear()}${pad(local.getUTCMonth() + 1)}${pad(local.getUTCDate())}` +
      `${pad(local.getUTCHours())}${pad(local.getUTCMinutes())}${pad(local.getUTCSeconds())}`
    );
  }

  /** 预置一篇文档（模拟思源侧已有内容）；updated 省略时取当前时间 */
  seedDoc(doc: {
    id?: string;
    notebook: string;
    parentID?: string | null;
    title?: string;
    content?: string;
    updated?: string;
    created?: string;
    attrs?: Record<string, string>;
    hpath?: string;
    /** 子块类型清单（P0-14 降级检测仿真；如 ['mindmap']、['query_embed', 'iframe']） */
    blockTypes?: string[];
  }): FakeDoc {
    const id = doc.id ?? genFakeId();
    const title = doc.title ?? '未命名';
    const full: FakeDoc = {
      id,
      notebook: doc.notebook,
      parentID: doc.parentID ?? null,
      hpath: doc.hpath ?? `/${title}`,
      title,
      content: doc.content ?? '',
      updated: doc.updated ?? this.nowStamp(),
      created: doc.created ?? doc.updated ?? this.nowStamp(),
      attrs: { ...(doc.attrs ?? {}) },
      blockTypes: [...(doc.blockTypes ?? [])]
    };
    this.docs.set(id, full);
    return { ...full, attrs: { ...full.attrs }, blockTypes: [...full.blockTypes] };
  }

  /** 预置引用行（refs 表）：文档级引用 / 内部块引用 / 同文档自引用 / 单块嵌入都可表达 */
  seedRef(row: FakeRefRow): void {
    this.refRows.push({ ...row });
  }

  /** 预置资源（getFile 下载用） */
  seedAsset(remotePath: string, data: Buffer): void {
    this.assets.set(remotePath, Buffer.from(data));
  }

  getDoc(id: string): FakeDoc | undefined {
    const doc = this.docs.get(id);
    return doc ? { ...doc, attrs: { ...doc.attrs }, blockTypes: [...doc.blockTypes] } : undefined;
  }

  listDocs(): FakeDoc[] {
    return [...this.docs.values()].map((d) => ({ ...d, attrs: { ...d.attrs }, blockTypes: [...d.blockTypes] }));
  }

  /** 模拟思源侧改动：改标题/移动笔记本/改正文/改子块类型清单；updated 缺省刷新为当前 14 位戳，可显式指定（避免同秒撞戳） */
  touchDoc(
    id: string,
    patch: {
      title?: string;
      notebook?: string;
      content?: string;
      hpath?: string;
      updated?: string;
      blockTypes?: string[];
    }
  ): void {
    const doc = this.docs.get(id);
    if (!doc) return;
    if (patch.title !== undefined) doc.title = patch.title;
    if (patch.notebook !== undefined) doc.notebook = patch.notebook;
    if (patch.content !== undefined) doc.content = patch.content;
    if (patch.hpath !== undefined) doc.hpath = patch.hpath;
    if (patch.blockTypes !== undefined) doc.blockTypes = [...patch.blockTypes];
    doc.updated = patch.updated ?? this.nowStamp();
  }

  /** 模拟思源侧删除文档（级联子文档，与内核行为一致），并写入删除历史 */
  removeDocOnSiYuanSide(id: string): void {
    const doc = this.docs.get(id);
    if (!doc) return;
    const targets = [id, ...[...this.docs.values()].filter((d) => d.parentID === id).map((d) => d.id)];
    for (const t of targets) {
      this.docs.delete(t);
      this.historyEntries.push({ id: genFakeId(), docId: t, op: 'delete', at: this.nowStamp() });
    }
  }

  getHistory(docId?: string, op?: FakeHistoryEntry['op']): FakeHistoryEntry[] {
    return this.historyEntries.filter(
      (h) => (docId === undefined || h.docId === docId) && (op === undefined || h.op === op)
    );
  }

  getRefCount(): number {
    return this.refRows.length;
  }

  /** 某路径的请求次数（零写入断言用） */
  getCallCount(path: string): number {
    return this.counters.get(path) ?? 0;
  }

  /** 启动并返回 baseUrl（只监听 127.0.0.1） */
  async start(): Promise<string> {
    const server = createServer((req, res) => {
      // 客户端超时/取消会断开连接：后续写入触发的 error 事件必须守护，否则未捕获异常
      res.on('error', () => undefined);
      void this.handleReq(req, res).catch(() => {
        if (!res.headersSent) {
          try {
            res.writeHead(500);
            res.end();
          } catch {
            // 连接已断，忽略
          }
        }
      });
    });
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(this.port, '127.0.0.1', () => resolve());
    });
    this.server = server;
    this.portBound = (server.address() as AddressInfo).port;
    return this.baseUrl;
  }

  /** 停止：先销毁 keep-alive 连接再 close，避免挂起 */
  async stop(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  get baseUrl(): string {
    return `http://127.0.0.1:${this.portBound}`;
  }

  get boundPort(): number {
    return this.portBound;
  }

  /** 追加故障注入（按注册顺序消费） */
  addFault(fault: FakeFault): void {
    this.faults.push(fault);
  }

  /** 清空故障注入与请求计数 */
  clearFaults(): void {
    this.faults.length = 0;
    this.counters.clear();
  }

  /** 注册语句模式 → 返回行集（配合 LIMIT 语义仿真测分页/截断） */
  setQueryRows(pattern: RegExp, rows: unknown[]): void {
    this.queryRows.set(pattern, rows);
  }

  /** 当前笔记本列表副本（断言用） */
  getNotebooks(): FakeNotebook[] {
    return this.notebooks.map((nb) => ({ ...nb }));
  }

  // ---- 内部实现 ----

  private sendJson(res: ServerResponse, status: number, payload: unknown): void {
    const text = JSON.stringify(payload);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    res.end(text);
  }

  private sendReadonly(res: ServerResponse): void {
    // 内核 CheckReadonly：HTTP 200 + code -1 + 只读提示（kernel/model/session.go）
    this.sendJson(res, 200, { code: -1, msg: READONLY_MSG, data: { closeTimeout: 5000 } });
  }

  private checkAuth(req: IncomingMessage): boolean {
    const header = String(req.headers['authorization'] ?? '').trim();
    const m = /^(?:token|bearer)\s+(.+)$/i.exec(header);
    return m !== null && m[1] === this.token;
  }

  /** 取故障：按路径前缀匹配 + 请求序号（callIndex 从 1 计数），命中即消费 */
  private takeFault(path: string): FakeFaultAction | null {
    const seen = (this.counters.get(path) ?? 0) + 1;
    this.counters.set(path, seen);
    for (let i = 0; i < this.faults.length; i++) {
      const f = this.faults[i];
      if (f.path !== undefined && !path.startsWith(f.path)) continue;
      if (seen === (f.callIndex ?? 1)) {
        this.faults.splice(i, 1);
        return f.action;
      }
    }
    return null;
  }

  private readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
    return new Promise((resolve) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size <= 1024 * 1024) chunks.push(chunk);
      });
      req.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        if (text.length === 0) {
          resolve({});
          return;
        }
        try {
          const parsed: unknown = JSON.parse(text);
          resolve(
            typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
              ? (parsed as Record<string, unknown>)
              : {}
          );
        } catch {
          resolve({});
        }
      });
      req.on('error', () => resolve({}));
    });
  }

  /** 时区探测行：now_utc 为 UTC 秒（SQLite strftime 返回文本），now_local 为墙钟时间 */
  private tzRow(): Record<string, string> {
    const nowUtc = Math.floor(Date.now() / 1000);
    const offsetMin =
      this.timezoneOffsetMinutes ?? -new Date().getTimezoneOffset();
    const local = new Date((nowUtc + offsetMin * 60) * 1000);
    const pad = (n: number): string => String(n).padStart(2, '0');
    const nowLocal =
      `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())} ` +
      `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}`;
    return { now_utc: String(nowUtc), now_local: nowLocal };
  }

  // ---- SQL 仿真（引擎语句模板 → 内存库行集） ----

  /** 从 `IN ('a', 'b')` 中提取引号内 ID 列表 */
  private extractInList(stmt: string, keyword: string): string[] | null {
    const re = new RegExp(`${keyword}\\s+IN\\s*\\(([^)]*)\\)`, 'i');
    const m = re.exec(stmt);
    if (!m) return null;
    return [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]);
  }

  private extractOffset(stmt: string): number {
    const m = /\bOFFSET\s+(\d+)/i.exec(stmt);
    return m ? Number(m[1]) : 0;
  }

  /** 文档行投影（列别名与引擎模板一致：content AS title、box 等） */
  private docRow(doc: FakeDoc): Record<string, unknown> {
    return {
      id: doc.id,
      updated: doc.updated,
      title: doc.title,
      box: doc.notebook,
      hpath: doc.hpath,
      parent_id: doc.parentID
    };
  }

  /**
   * 引擎 SQL 模板仿真：按语句形态识别并投影内存库。
   * 返回 null 表示不是已知模板（交由注册表 / 空结果处理）。
   * 已知模板一律自带 LIMIT：按 limit:0 / truncated:false 返回（内核语义），
   * 分页是否取全由调用方以「本页行数是否等于 LIMIT」判定。
   */
  private simSql(stmt: string): Record<string, unknown>[] | null {
    // ---- P0-14 降级检测（设计 1.9）：三条汇总语句仿真（引擎 SqlTemplates 同名模板） ----
    // ① 无法完整转换的块类型计数：按 FakeDoc.blockTypes 仿真 blocks 表中 root_id 下的子块
    const lossyTypes =
      /COUNT\(\*\)\s+AS\s+cnt\s+FROM\s+blocks\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+type\s+IN\s*\(([^)]+)\)\s+GROUP\s+BY\s+type/i.exec(
        stmt
      );
    if (lossyTypes) {
      const rootId = lossyTypes[1];
      const wanted = [...lossyTypes[2].matchAll(/'([^']*)'/g)].map((m) => m[1]);
      const doc = this.docs.get(rootId);
      const counts = new Map<string, number>();
      if (doc !== undefined) {
        for (const t of doc.blockTypes) {
          if (!wanted.includes(t)) continue;
          counts.set(t, (counts.get(t) ?? 0) + 1);
        }
      }
      return [...counts.entries()]
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([type, cnt]) => ({ block_type: type, cnt }));
    }
    // ② 指向文档外的块引用计数：root_id=发起文档、def_block_root_id=被引用块所在文档（列语义见设计 1.2 3b）
    const outbound =
      /COUNT\(\*\)\s+AS\s+outbound_ref_count\s+FROM\s+refs\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+def_block_root_id\s*<>\s*'([^']+)'/i.exec(
        stmt
      );
    if (outbound) {
      const docId = outbound[1];
      const n = this.refRows.filter((r) => r.rootId === docId && r.defBlockRootId !== docId).length;
      return [{ outbound_ref_count: n }];
    }
    // ③ 闪卡属性计数：假思源以文档属性行仿真（命中记 1 处；真实内核为块级属性多行，取样后在引擎规则表调整）
    const riff =
      /COUNT\(\*\)\s+AS\s+riff_deck_count\s+FROM\s+attributes\s+WHERE\s+name\s*=\s*'([^']+)'\s+AND\s+root_id\s*=\s*'([^']+)'/i.exec(
        stmt
      );
    if (riff) {
      const doc = this.docs.get(riff[2]);
      const n = doc !== undefined && doc.attrs[riff[1]] !== undefined ? 1 : 0;
      return [{ riff_deck_count: n }];
    }
    // E：子文档计数（删除护栏「含子文档不删」）
    const childCount = /COUNT\(\*\)\s+AS\s+child_count\s+FROM\s+blocks\s+WHERE\s+parent_id\s*=\s*'([^']+)'/i.exec(
      stmt
    );
    if (childCount) {
      const parentId = childCount[1];
      const n = [...this.docs.values()].filter((d) => d.parentID === parentId).length;
      return [{ child_count: n }];
    }
    // D：refs 引用聚合（S11 inbound-refs；过滤条件与真实内核口径一致）
    const refIds = this.extractInList(stmt, 'def_block_root_id');
    if (refIds !== null && /FROM\s+refs/i.test(stmt)) {
      const idSet = new Set(refIds);
      const counts = new Map<string, Set<string>>();
      for (const row of this.refRows) {
        if (!idSet.has(row.defBlockRootId)) continue;
        if (row.defBlockId === row.defBlockRootId) continue; // 指向文档本身：不算
        if (row.rootId === row.defBlockRootId) continue; // 同文档自引用：不算
        const set = counts.get(row.defBlockRootId) ?? new Set<string>();
        set.add(row.blockId);
        counts.set(row.defBlockRootId, set);
      }
      return [...counts.entries()]
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([docId, set]) => ({ doc_id: docId, ref_count: set.size }));
    }
    // C：attributes 查询（重建认领 / 身份属性）
    if (/FROM\s+attributes/i.test(stmt)) {
      const nameMatch = /name\s*=\s*'([^']+)'/.exec(stmt);
      const blockIds = this.extractInList(stmt, 'block_id');
      const rows: Record<string, unknown>[] = [];
      for (const doc of [...this.docs.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) {
        for (const [name, value] of Object.entries(doc.attrs).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
          if (nameMatch !== null && name !== nameMatch[1]) continue;
          if (blockIds !== null && !blockIds.includes(doc.id)) continue;
          rows.push({ block_id: doc.id, name, value });
        }
      }
      rows.sort((a, b) => {
        const ka = `${String(a['block_id'])}\u0000${String(a['name'])}`;
        const kb = `${String(b['block_id'])}\u0000${String(b['name'])}`;
        return ka < kb ? -1 : 1;
      });
      return rows;
    }
    // A：按文档 ID 取文档行（push 快照 / 删除前复查）
    const byId = this.extractInList(stmt, 'id');
    if (byId !== null && /FROM\s+blocks/i.test(stmt) && /type\s*=\s*'d'/i.test(stmt)) {
      const rows = byId
        .map((id) => this.docs.get(id))
        .filter((d): d is FakeDoc => d !== undefined)
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((d) => this.docRow(d));
      return rows;
    }
    // B：按笔记本取文档行（pull 全量清单，分页）
    const byBox = this.extractInList(stmt, 'box');
    if (byBox !== null && /FROM\s+blocks/i.test(stmt) && /type\s*=\s*'d'/i.test(stmt)) {
      const boxSet = new Set(byBox);
      const offset = this.extractOffset(stmt);
      const rows = [...this.docs.values()]
        .filter((d) => boxSet.has(d.notebook))
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .slice(offset)
        .map((d) => this.docRow(d));
      return rows;
    }
    return null;
  }

  private async handleReq(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const path = url.pathname;

    // 故障注入对所有接口生效（delay 睡后仍按正常流程处理）
    const fault = this.takeFault(path);
    if (fault) {
      if (fault.type === 'delay') {
        await sleep(fault.ms);
      } else if (fault.type === 'status') {
        this.sendJson(res, fault.status, { code: fault.status, msg: '假思源故障注入', data: null });
        return;
      } else if (fault.type === 'disconnect') {
        req.destroy();
        res.destroy();
        return;
      } else if (fault.type === 'apiError') {
        this.sendJson(res, 200, { code: fault.code, msg: fault.msg ?? '', data: null });
        return;
      }
    }

    // version 为公开接口（无需 Token）
    if (path === '/api/system/version') {
      this.sendJson(res, 200, { code: 0, msg: '', data: this.version });
      return;
    }

    if (!this.checkAuth(req)) {
      this.sendJson(res, 401, { code: 401, msg: 'Token 无效', data: null });
      return;
    }

    // 资源上传是 multipart 二进制体，不能走 JSON 读取器
    if (path === '/api/asset/upload') {
      await this.handleUploadAsset(req, res);
      return;
    }

    const body = await this.readJsonBody(req);
    switch (path) {
      case '/api/notebook/lsNotebooks': {
        this.sendJson(res, 200, {
          code: 0,
          msg: '',
          data: { notebooks: this.notebooks.map((nb) => ({ ...nb })), boxDocEnabled: false }
        });
        return;
      }
      case '/api/notebook/createNotebook': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        const name = typeof body['name'] === 'string' ? body['name'].trim() : '';
        if (name.length === 0) {
          this.sendJson(res, 200, { code: -1, msg: '笔记本名称不能为空', data: null });
          return;
        }
        if ([...name].length > 512) {
          this.sendJson(res, 200, { code: -1, msg: '笔记本名称过长', data: null });
          return;
        }
        if (this.notebooks.some((nb) => nb.name === name)) {
          this.sendJson(res, 200, { code: -1, msg: '已存在同名笔记本', data: null });
          return;
        }
        const nb: FakeNotebook = {
          id: genFakeId(),
          name,
          icon: '',
          closed: false,
          encrypted: false,
          unlocked: true
        };
        this.notebooks.push(nb);
        this.sendJson(res, 200, { code: 0, msg: '', data: { notebook: nb } });
        return;
      }
      case '/api/query/sql': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        const stmt = typeof body['stmt'] === 'string' ? body['stmt'] : '';
        if (stmt.trim().length === 0) {
          this.sendJson(res, 200, { code: -1, msg: 'SQL 语句不能为空', data: null });
          return;
        }
        // readonly 模式只允许单条语句（内核 mode 校验，code -1）
        if (body['mode'] === 'readonly' && /;\s*\S/.test(stmt.replace(/;\s*$/, ''))) {
          this.sendJson(res, 200, { code: -1, msg: '只读模式不支持多条语句', data: null });
          return;
        }
        // 时区探测语句仿真
        if (/strftime\('%s'\s*,\s*'now'\)/.test(stmt)) {
          this.sendJson(res, 200, {
            code: 0,
            msg: '',
            data: [this.tzRow()],
            limit: 0,
            truncated: false
          });
          return;
        }
        // 引擎语句模板仿真优先（blocks / attributes / refs）；未命中再走注册表
        const simulated = this.simSql(stmt);
        let rows: unknown[];
        if (simulated !== null) {
          rows = simulated;
        } else {
          rows = [];
          for (const [pattern, set] of this.queryRows) {
            if (pattern.test(stmt)) {
              rows = set;
              break;
            }
          }
        }
        // 内核截断语义（v3.9.0 源码核实）：自带 LIMIT 不截断（limit:0）；
        // 无 LIMIT 按 search.limit=64 截断，超出部分标记 truncated:true
        if (/\bLIMIT\b/i.test(stmt)) {
          this.sendJson(res, 200, { code: 0, msg: '', data: rows, limit: 0, truncated: false });
        } else {
          this.sendJson(res, 200, {
            code: 0,
            msg: '',
            data: rows.slice(0, KERNEL_SEARCH_LIMIT),
            limit: KERNEL_SEARCH_LIMIT,
            truncated: rows.length > KERNEL_SEARCH_LIMIT
          });
        }
        return;
      }
      case '/api/sqlite/flushTransaction': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.sendJson(res, 200, { code: 0, msg: '', data: null });
        return;
      }
      // ---- T03：文档写入 ----
      case '/api/filetree/createDocByParent': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        await this.handleCreateDoc(body, res);
        return;
      }
      case '/api/block/updateBlock': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.handleUpdateBlock(body, res);
        return;
      }
      case '/api/filetree/renameDocByID': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.handleRenameDoc(body, res);
        return;
      }
      case '/api/filetree/removeDocByID': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.handleRemoveDoc(body, res);
        return;
      }
      // ---- T03：属性 ----
      case '/api/attr/setBlockAttrs': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.handleSetBlockAttrs(body, res);
        return;
      }
      case '/api/attr/getBlockAttrs': {
        this.handleGetBlockAttrs(body, res);
        return;
      }
      // ---- T03：导出与历史 ----
      case '/api/export/exportMdContent': {
        this.handleExportMd(body, res);
        return;
      }
      case '/api/history/createDocHistory': {
        if (this.readonly) {
          this.sendReadonly(res);
          return;
        }
        this.handleCreateDocHistory(body, res);
        return;
      }
      case '/api/history/searchHistory': {
        this.handleSearchHistory(body, res);
        return;
      }
      // ---- T03：资源下载 ----
      case '/api/file/getFile': {
        await this.handleGetFile(body, res);
        return;
      }
      default: {
        this.sendJson(res, 404, { code: 404, msg: 'not found', data: null });
      }
    }
  }

  // ---- T03 端点实现 ----

  private err(res: ServerResponse, msg: string, data?: unknown): void {
    this.sendJson(res, 200, { code: -1, msg, data: data ?? null });
  }

  private async handleCreateDoc(body: Record<string, unknown>, res: ServerResponse): Promise<void> {
    const notebook = typeof body['notebook'] === 'string' ? body['notebook'] : '';
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const titleRaw = body['title'];
    const title =
      typeof titleRaw === 'string'
        ? titleRaw
        : typeof titleRaw === 'object' && titleRaw !== null && typeof (titleRaw as Record<string, unknown>)['text'] === 'string'
          ? ((titleRaw as Record<string, unknown>)['text'] as string)
          : '';
    const markdown = typeof body['markdown'] === 'string' ? body['markdown'] : '';
    const parentID = typeof body['parentID'] === 'string' ? body['parentID'] : null;
    const nb = this.notebooks.find((n) => n.id === notebook);
    if (nb === undefined || nb.closed === true) {
      this.err(res, '笔记本不存在或已关闭');
      return;
    }
    if (!/^\d{14}-[0-9a-z]{7}$/.test(id)) {
      this.err(res, '文档 ID 不合法');
      return;
    }
    if (this.docs.has(id)) {
      // 幂等续跑契约（1.8）：reason/commitState 供引擎判定「上次已创建」
      this.err(res, '文档已存在', { reason: 'documentIDConflict', commitState: 'documentIDConflict' });
      return;
    }
    if (title.trim().length === 0) {
      this.err(res, '文档标题不能为空');
      return;
    }
    const stamp = this.nowStamp();
    const doc = this.seedDoc({ id, notebook, parentID, title, content: markdown, updated: stamp, created: stamp });
    this.historyEntries.push({ id: genFakeId(), docId: id, op: 'create', at: stamp });
    this.sendJson(res, 200, {
      code: 0,
      msg: '',
      data: {
        id,
        document: {
          notebook,
          id,
          parentID,
          path: `/${id}.sy`,
          displayPath: doc.hpath,
          rootID: notebook
        }
      }
    });
  }

  private handleUpdateBlock(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    const data = body['data'];
    doc.content = typeof data === 'string' ? data : '';
    doc.updated = this.nowStamp();
    this.historyEntries.push({ id: genFakeId(), docId: id, op: 'update', at: doc.updated });
    this.sendJson(res, 200, { code: 0, msg: '', data: null });
  }

  private handleRenameDoc(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const title = typeof body['title'] === 'string' ? body['title'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    if (id === doc.notebook) {
      // 内核把「重命名笔记本文档」当作重命名整个笔记本（file.go:2589-2600），引擎不得调用
      this.err(res, '笔记本文档不能重命名');
      return;
    }
    if (title.trim().length === 0) {
      this.err(res, '文档标题不能为空');
      return;
    }
    doc.title = title;
    doc.hpath = `/${title}`;
    doc.updated = this.nowStamp(); // 改名刷新 updated（1.2 1b）
    this.historyEntries.push({ id: genFakeId(), docId: id, op: 'rename', at: doc.updated });
    this.sendJson(res, 200, { code: 0, msg: '', data: null });
  }

  private handleRemoveDoc(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    if (id === doc.notebook) {
      // 内核拒绝删除笔记本文档（file.go:2337-2339）
      this.err(res, '笔记本文档不能删除');
      return;
    }
    // 级联删除子文档（file.go:2455-2475），每篇都进删除历史（内核先备份再删，1.2 2a）
    const targets = [id, ...[...this.docs.values()].filter((d) => d.parentID === id).map((d) => d.id)];
    for (const t of targets) {
      this.docs.delete(t);
      this.historyEntries.push({ id: genFakeId(), docId: t, op: 'delete', at: this.nowStamp() });
    }
    this.sendJson(res, 200, { code: 0, msg: '', data: null });
  }

  private handleSetBlockAttrs(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const attrs = body['attrs'];
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    if (typeof attrs === 'object' && attrs !== null) {
      for (const [k, v] of Object.entries(attrs as Record<string, unknown>)) {
        if (typeof v === 'string') doc.attrs[k] = v;
      }
    }
    // setBlockAttrs 不刷新 updated（1.2 5e）
    this.sendJson(res, 200, { code: 0, msg: '', data: null });
  }

  private handleGetBlockAttrs(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    this.sendJson(res, 200, { code: 0, msg: '', data: { ...doc.attrs, id } });
  }

  private handleExportMd(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    this.sendJson(res, 200, { code: 0, msg: '', data: { hPath: doc.hpath, content: doc.content } });
  }

  private handleCreateDocHistory(body: Record<string, unknown>, res: ServerResponse): void {
    const id = typeof body['id'] === 'string' ? body['id'] : '';
    const doc = this.docs.get(id);
    if (doc === undefined) {
      this.err(res, '文档不存在');
      return;
    }
    this.historyEntries.push({ id: genFakeId(), docId: id, op: 'update', at: this.nowStamp() });
    this.sendJson(res, 200, { code: 0, msg: '', data: null });
  }

  private handleSearchHistory(body: Record<string, unknown>, res: ServerResponse): void {
    const query = typeof body['query'] === 'string' ? body['query'] : '';
    const op = typeof body['op'] === 'string' ? body['op'] : 'all';
    const entries = this.historyEntries.filter((h) => {
      if (query.length > 0 && !h.docId.includes(query)) return false;
      if (op !== 'all' && h.op !== op) return false;
      return true;
    });
    this.sendJson(res, 200, {
      code: 0,
      msg: '',
      data: {
        itemCounts: entries.length,
        histories: entries.map((h) => h.id),
        pageCount: 1,
        totalCount: entries.length
      }
    });
  }

  /** 资源上传：解析 multipart（字段 file[]），按 assets/<日期>/<名> 落内存库 */
  private async handleUploadAsset(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (this.readonly) {
      this.sendReadonly(res);
      return;
    }
    const contentType = String(req.headers['content-type'] ?? '');
    const boundaryMatch = /boundary=([^;]+)/.exec(contentType);
    const raw = await this.readRawBody(req, 256 * 1024 * 1024);
    if (boundaryMatch === null || raw.length === 0) {
      this.sendJson(res, 200, {
        code: 0,
        msg: '',
        data: { succFiles: null, failedFiles: [{ index: 0, name: '', error: 'empty' }], errFiles: null, succMap: null }
      });
      return;
    }
    const boundary = Buffer.from(`--${boundaryMatch[1].replace(/^"|"$/g, '')}`);
    const parts: Array<{ name: string; data: Buffer }> = [];
    let start = raw.indexOf(boundary);
    while (start >= 0) {
      const partStart = start + boundary.length;
      const next = raw.indexOf(boundary, partStart);
      if (next < 0) break;
      const chunk = raw.subarray(partStart, next);
      // 每个 part 以 \r\n 开头、以 \r\n 结尾边界前
      const headerEnd = chunk.indexOf('\r\n\r\n');
      if (headerEnd >= 0) {
        const headers = chunk.subarray(0, headerEnd).toString('utf8');
        const nameMatch = /filename="([^"]*)"/.exec(headers);
        const bodyBytes = chunk.subarray(headerEnd + 4, chunk.length - 2); // 去掉尾部 \r\n
        if (nameMatch !== null) parts.push({ name: nameMatch[1], data: Buffer.from(bodyBytes) });
      }
      start = next;
    }
    if (parts.length === 0) {
      this.sendJson(res, 200, {
        code: 0,
        msg: '',
        data: { succFiles: null, failedFiles: [{ index: 0, name: '', error: 'empty' }], errFiles: null, succMap: null }
      });
      return;
    }
    const d = new Date();
    const pad = (n: number): string => String(n).padStart(2, '0');
    const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const succFiles = parts.map((p, i) => {
      const path = `assets/${day}/${p.name}`;
      this.assets.set(path, p.data);
      return { index: i, name: p.name, path, size: p.data.length };
    });
    this.sendJson(res, 200, { code: 0, msg: '', data: { succFiles, failedFiles: null, errFiles: null, succMap: null } });
  }

  /** 资源下载：按路径返回字节（未找到 → 404，客户端归类为网络错误） */
  private async handleGetFile(body: Record<string, unknown>, res: ServerResponse): Promise<void> {
    const p = typeof body['path'] === 'string' ? body['path'] : '';
    const data = this.assets.get(p);
    if (data === undefined) {
      this.sendJson(res, 404, { code: 404, msg: 'not found', data: null });
      return;
    }
    res.writeHead(200, {
      'content-type': 'application/octet-stream',
      'content-length': String(data.length)
    });
    res.end(data);
  }

  /** 读取原始请求体（multipart 上传用；超限即截断守护） */
  private readRawBody(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
    return new Promise((resolve) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size <= maxBytes) chunks.push(chunk);
      });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', () => resolve(Buffer.concat(chunks)));
    });
  }
}

// ---- 独立启动入口（设计第 8 节手工验证；vitest 导入本文件时不触发）----

function isDirectInvocation(): boolean {
  const invoked = process.argv[1];
  if (!invoked) return false;
  return /fake-siyuan-server\.(ts|js)$/.test(invoked.replace(/\\/g, '/'));
}

if (isDirectInvocation()) {
  const portArg = process.argv.find((a) => a.startsWith('--port='));
  const portIndex = process.argv.indexOf('--port');
  const port = portArg
    ? Number(portArg.slice('--port='.length))
    : portIndex >= 0
      ? Number(process.argv[portIndex + 1])
      : 16806;
  const standalone = new FakeSiyuanServer({
    port: Number.isFinite(port) && port > 0 ? port : 16806,
    version: '3.9.0',
    token: 'fake-token',
    notebooks: [{ id: genFakeId(), name: '示例笔记本', icon: '', closed: false, encrypted: false, unlocked: true }]
  });
  void standalone
    .start()
    .then((url) => {
      console.log(`[fake-siyuan] 已监听 ${url}（token：fake-token）`);
    })
    .catch((err: unknown) => {
      console.error('[fake-siyuan] 启动失败：', err instanceof Error ? err.message : err);
      process.exit(1);
    });
  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.on(sig, () => {
      void standalone.stop().then(() => process.exit(0));
    });
  }
}