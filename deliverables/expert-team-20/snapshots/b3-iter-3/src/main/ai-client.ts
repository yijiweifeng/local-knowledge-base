/**
 * AiClient：主进程 AI 代理面（0.19.0 批 3 C95；ADR-004 强制裁定 + system-design §2.3/§2.4）。
 *
 * 层级裁定（密钥纪律强制）：fetch 必须发生于**主进程**——渲染层永不见真实密钥（密钥
 * safeStorage 专档 main/ai-key-store 独占）；ai:stream 为推送频道（main→renderer
 * webContents.send）天然要求主流生成方。主进程 fetch 先例 = link-fetcher.ts:108-119
 * （Node fetch + res.body.getReader() 流式读取）+ video-fetcher.ts:332-337（fetch +
 * AbortController signal）。
 *
 * 编排链（§2.3 步骤序）：取密钥 → 组装请求（POST {baseUrl 去尾斜杠}/chat/completions，
 * Authorization: Bearer 仅密钥存在时携——本地无密钥端点兼容面）→ fetch + 复合信号
 * （用户取消 controller + 首字节超时定时器，首块到达后清定时器）→ SSE 自解析（零依赖——
 * shared/ai-sse AiSseParser 行缓冲 + TextDecoder 流式解码）→ 流式推送（sources 流首 /
 * delta 增量 / done 终态 / error 分类）→ 错误映射五 kind（classifyAiError 消费——
 * aborted 用户动作非错误）。
 *
 * RAG 检索编排（§2.4 发送面最小化裁定）：question 分词（Tokenizer 单例——
 * relatedTokenize/summaryTokenizer 同族先例）→ search.search(tokens.join(' '),
 * AI_RAG_TOP_K)（倒排 top-k 既有面复用——零重排零再过滤经 buildAiContext 同源声明）→
 * 自动命中 = snippet 级（标题补全经 readNote 批量 k≤5 低频可接受 + ±60 字符片段——非
 * 全文）；用户显式选择 noteIds = 全文面（用户选中内容字面兑现）。
 *
 * 提示词拼装：system = 知识库助手纪律（禁编造条款 EARS 承载 + 语言随用户提问）+
 * context 块（【笔记：标题】+ snippet 逐条 + 显式选中笔记全文块）；user = question。
 * C96 选区路径（0.19.0 批 3 iter-3 开放——零新频道复用本管线）：mode='selection' 零检索
 * 零 sources（选区文本即全部上下文），提示词 = 动作指令模板（summarize/expand/translate
 * 中文指令词族 / custom 用户指令原文）+ 选区文本块；fetch/SSE/错误映射共用段复用。
 *
 * 在途请求面：Map<requestId, {controller, timedOut}>；完成/取消/异常即清理；应用退出
 * （before-quit 既有面 main/index.ts）abortAll；重复 requestId → VALIDATION 防御。
 * 并发语义：多 requestId 并行允许（C95 面板 + C96 选区同时流式——requestId 多路复用，
 * 渲染层按 id 路由；C95 面板面单飞纪律由渲染层会话态承载）。
 *
 * 零真实网络测试纪律：实现面真实 fetch 存在但测试零出网——本模块无单测（编排面归
 * rig/e2e；纯函数面契约由 shared/ai-sse.test + ai-answer.test 承载）。
 */
import { Tokenizer } from '../core/search/tokenizer';
import { ValidationError } from '../core/safe-fs';
import { AI_FIRST_BYTE_TIMEOUT_MS, AI_MAX_QUESTION_CHARS, AI_RAG_TOP_K } from '../shared/constants';
import { AiSseParser, classifyAiError, type AiErrorKind } from '../shared/ai-sse';
import { buildAiContext, type AiContext } from '../shared/ai-answer';
import type { AiAskPayload, AiSourceRef, AiStreamEvent } from '../shared/ipc';
import type { AppConfig, Note, SearchHit } from '../shared/types';

/** C95 RAG 分词器单例（relatedTokenizer/summaryTokenizer 同族先例——core/search/tokenizer
 *  2-gram 口径单一来源；无状态实例复用零重建成本） */
const aiTokenizer = new Tokenizer();
const aiTokenize = (text: string): string[] => aiTokenizer.tokenize(text);

/** 在途请求条目（复合信号载体——timedOut 标志判别超时族 vs 用户取消族） */
interface InFlightEntry {
  controller: AbortController;
  timedOut: boolean;
}

/** 显式选中笔记全文块（noteIds 全文面——发送面最小化裁定的用户选中内容字面兑现） */
interface SelectedNoteBlock {
  id: string;
  title: string;
  body: string;
}

/**
 * AiClient 依赖注入面（BulkManager deps 注入先例同族——窄接口结构收窄零循环 import：
 * search/readNote/keys 为 core 服务与 AiKeyStore 的结构子集；push 为 broadcastAiStream
 * 注入——webContents.send 所有窗口面归 ipc-handlers）。
 */
export interface AiClientDeps {
  /** 当前配置（始终最近一次成功保存值——ai 段启用态/端点/模型判据源） */
  getConfig(): AppConfig;
  /** 检索面（SearchService.search 结构收窄——倒排 top-k 复用） */
  search(q: string, limit: number): Promise<SearchHit[]>;
  /** 笔记读取面（NoteService.read 结构收窄——标题补全 k≤5 低频 + 选中全文消费） */
  readNote(id: string): Promise<Note>;
  /** 密钥面（AiKeyStore 结构收窄——load 解密/降级标志披露） */
  keys: { load(): string | null; readonly encryptionDegraded: boolean };
  /** 流事件推送（broadcastAiStream 注入——第 8 推送频道发送路线） */
  push(event: AiStreamEvent): void;
}

export class AiClient {
  /** 在途请求面（requestId 多路复用——完成/取消/异常即清理） */
  private readonly inFlight = new Map<string, InFlightEntry>();

  constructor(private readonly deps: AiClientDeps) {}

  /**
   * 提问受理（ai:ask handler 入口）：校验闸 → 受理信封立即返回 → 异步编排启动
   * （检索 + fetch 流——受理与流解耦：受理后启动 §2.3 口径）。
   * 校验闸（VALIDATION 中文——引导态数据面）：ai 段已启用且端点配置齐备（enabled=true +
   * baseUrl/model 非空——缺省/未启用同归）+ 模式分支校验（chat=question 非空/上限；
   * selection=C96 选区三面 validateSelectionPayload）+ requestId 唯一防御。
   */
  async ask(payload: AiAskPayload): Promise<{ requestId: string }> {
    const config = this.deps.getConfig();
    const ai = config.ai;
    const baseUrl = (ai?.baseUrl ?? '').trim();
    const model = (ai?.model ?? '').trim();
    if (ai?.enabled !== true || baseUrl.length === 0 || model.length === 0) {
      throw new ValidationError('AI 端点未配置或不可用');
    }
    const question = (payload.question ?? '').trim();
    if (payload.mode === 'selection') {
      // C96 选区处理 = iter-3 面（零新频道裁定复用本管线——本迭代开放 iter-2 预登记门：
      // 校验闸 selectionText/actionType/instruction 三面；question 不消费——选区文本即内容面，
      // DESIGN §3.5「选区长度零 cap」裁定面）
      validateSelectionPayload(payload);
    } else {
      if (question.length === 0) {
        throw new ValidationError('问题内容不能为空');
      }
      if (Array.from(question).length > AI_MAX_QUESTION_CHARS) {
        throw new ValidationError(`问题过长（上限 ${AI_MAX_QUESTION_CHARS} 字），请精简后重试`);
      }
    }
    if (this.inFlight.has(payload.requestId)) {
      throw new ValidationError('重复的请求标识'); // 防御面（渲染层 randomUUID 天然唯一）
    }
    const entry: InFlightEntry = { controller: new AbortController(), timedOut: false };
    this.inFlight.set(payload.requestId, entry);
    // 受理后启动编排（异步——异常兜底推 error 面，不破坏受理信封语义）
    void this.run(payload, question, entry).catch((err: unknown) => {
      this.pushError(payload.requestId, 'unknown', err instanceof Error ? err.message : String(err));
      this.inFlight.delete(payload.requestId);
    });
    return { requestId: payload.requestId };
  }

  /** 中止流（ai:cancel handler 入口——幂等：重复 cancel no-op；abort + Map 清理） */
  cancel(requestId: string): void {
    const entry = this.inFlight.get(requestId);
    if (entry === undefined) return;
    entry.controller.abort();
    this.inFlight.delete(requestId);
  }

  /** 应用退出全量中止（before-quit 既有面 main/index.ts 调用——取消信号全链承载坑 #7） */
  abortAll(): void {
    for (const entry of this.inFlight.values()) {
      entry.controller.abort();
    }
    this.inFlight.clear();
  }

  /** 错误面推送（分类 + 中文明细——渲染层三分类语汇映射消费） */
  private pushError(requestId: string, kind: AiErrorKind, message: string): void {
    this.deps.push({ requestId, error: { kind, message } });
  }

  /**
   * 编排主体（受理后台步执行——终态必达：done/error 恰好一次；finally 清理在途面）。
   */
  private async run(payload: AiAskPayload, question: string, entry: InFlightEntry): Promise<void> {
    const { requestId } = payload;
    const config = this.deps.getConfig();
    const ai = config.ai;
    const baseUrl = (ai?.baseUrl ?? '').trim();
    const model = (ai?.model ?? '').trim();
    try {
      // ---- 0. 模式分支拼装面（C96 iter-3 开放——选区路径复用本管线：零检索零 sources 推送
      //      （提示词 = 动作指令模板 + 选区文本块，buildSelectionMessages）；fetch/SSE 解析/
      //      错误映射共用段下文逐字复用零新机制。chat 路径 §2.3 步骤序保持零变化
      //      （检索 → 标题补全 → sources 流首 → 拼装——重排仅为分支收编，语义零变更）----
      const isSelection = payload.mode === 'selection';
      let requestBody: string;
      if (isSelection) {
        requestBody = JSON.stringify({ model, messages: buildSelectionMessages(payload), stream: true });
      } else {
        // ---- 1. 检索编排（倒排 top-k 复用——§2.4 发送面最小化：snippet 级自动命中）----
        const tokens = aiTokenize(question);
        const query = tokens.join(' ');
        const hits = query.length > 0 ? await this.deps.search(query, AI_RAG_TOP_K) : [];
        const ctx: AiContext = buildAiContext(question, hits);
        // ---- 2. 标题补全（notes.read 批量 k≤5 低频可接受——§2.4；失败回落 id 诚实退化）----
        const titles = new Map<string, string>();
        for (const hit of ctx.hits) {
          try {
            const note = await this.deps.readNote(hit.id);
            titles.set(hit.id, note.meta.title);
          } catch {
            titles.set(hit.id, hit.id);
          }
        }
        // ---- 3. 显式选中笔记全文面（noteIds——用户选中内容字面兑现；best-effort 缺篇跳过）----
        const selected: SelectedNoteBlock[] = [];
        for (const id of payload.noteIds ?? []) {
          try {
            const note = await this.deps.readNote(id);
            selected.push({ id, title: note.meta.title, body: note.body });
          } catch {
            // best-effort——缺失/不可读跳过（诚实退化登记）
          }
        }
        // ---- 4. 流首 sources 推送（检索命中 + 显式选中清单；空数组 = 空源明示数据面）----
        const sources: AiSourceRef[] = [
          ...ctx.hits.map((hit) => ({ id: hit.id, title: titles.get(hit.id) ?? hit.id, snippet: hit.snippet })),
          ...selected.map((note) => ({ id: note.id, title: note.title }))
        ];
        this.deps.push({ requestId, sources });
        requestBody = JSON.stringify({
          model,
          messages: [
            { role: 'system', content: buildSystemPrompt(ctx, titles, selected) },
            { role: 'user', content: question }
          ],
          stream: true
        });
      }
      // ---- 5. 密钥取用（safeStorage 专档；降级面 = 会话内存——ai-key-store）----
      const key = this.deps.keys.load() ?? '';
      // ---- 6. 请求组装（OpenAI 兼容端点拼接规则：baseUrl 去尾斜杠 + /chat/completions）----
      const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (key.length > 0) headers.Authorization = `Bearer ${key}`; // 本地无密钥端点兼容面
      // ---- 7. fetch + 复合信号（用户取消 controller + 首字节超时定时器）----
      const timer = setTimeout(() => {
        entry.timedOut = true;
        entry.controller.abort();
      }, AI_FIRST_BYTE_TIMEOUT_MS);
      let firstByte = false;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: requestBody,
          signal: entry.controller.signal
        });
        if (!res.ok) {
          // HTTP 错误面：401/403 → invalid-key；其余状态 → unreachable（服务端不可用族——
          // 测试映射口径承用；状态码明细 message 承载）
          const kind = classifyAiError({ kind: 'http-status', status: res.status });
          this.pushError(
            requestId,
            kind,
            kind === 'invalid-key'
              ? `端点鉴权失败（HTTP ${res.status}）——请检查 API 密钥`
              : `端点返回错误状态码 ${res.status}`
          );
          return;
        }
        // ---- 8. SSE 自解析（零依赖——TextDecoder 流式解码 + AiSseParser 行缓冲跨 chunk
        //        拼接；link-fetcher getReader 先例同族）----
        const parser = new AiSseParser();
        const decoder = new TextDecoder();
        const reader = res.body?.getReader();
        if (reader === undefined) {
          this.pushError(requestId, 'unknown', '端点响应无可读流');
          return;
        }
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!firstByte && value !== undefined && value.byteLength > 0) {
            firstByte = true;
            clearTimeout(timer); // 首块到达后清定时器（§2.3 步骤 3 口径）
          }
          if (value === undefined || value.byteLength === 0) continue;
          const text = decoder.decode(value, { stream: true }); // 流式解码——多字节 CJK 跨 chunk 安全
          if (text.length === 0) continue;
          for (const event of parser.feed(text)) {
            if (event.done === true) {
              this.deps.push({ requestId, done: true }); // [DONE] 哨兵终止
              return;
            }
            if (event.data === undefined) continue;
            // OpenAI 兼容增量提取：choices[0].delta.content；解析失败行跳过不中断
            // （容错纪律——单行异常局部化，C87 块级隔离同族）
            try {
              const parsed = JSON.parse(event.data) as { choices?: Array<{ delta?: { content?: string } }> };
              const delta = parsed.choices?.[0]?.delta?.content;
              if (typeof delta === 'string' && delta.length > 0) {
                this.deps.push({ requestId, delta });
              }
            } catch {
              // 非 JSON data 行跳过（心跳扩展字段/端点私有事件族——免疫面）
            }
          }
        }
        // 流自然结束（无 [DONE] 哨兵——graceful 收尾终态必达）
        this.deps.push({ requestId, done: true });
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      // ---- 9. 错误映射（五 kind——aborted 用户动作非错误；超时/取消判别经 timedOut 标志）----
      if (entry.timedOut) {
        this.pushError(requestId, 'timeout', `首字节超时：端点 ${Math.round(AI_FIRST_BYTE_TIMEOUT_MS / 1000)} 秒未响应`);
      } else if (entry.controller.signal.aborted) {
        this.pushError(requestId, 'aborted', '已停止生成'); // 用户取消（ai:cancel）——取消语义
      } else if (err instanceof TypeError) {
        // fetch 网络异常族（ENOTFOUND/ECONNREFUSED/TypeError "fetch failed"——离线降级引导态数据面）
        this.pushError(requestId, 'unreachable', `端点不可达：${err.message}`);
      } else {
        this.pushError(requestId, 'unknown', err instanceof Error ? err.message : String(err));
      }
    } finally {
      this.inFlight.delete(requestId); // 完成/取消/异常即清理
    }
  }
}

/**
 * 提示词 system 消息拼装（§2.4）：知识库助手纪律（禁编造条款 EARS 提示词承载 + 语言随
 * 用户提问）+ context 块（【笔记：标题】+ snippet 逐条 + 显式选中笔记全文块）。
 */
function buildSystemPrompt(ctx: AiContext, titles: Map<string, string>, selected: SelectedNoteBlock[]): string {
  const discipline = [
    '你是本地笔记本知识库的知识库助手（端点为用户自配）。',
    '纪律：仅依据提供的库内上下文回答；无来源时明示「未检索到库内来源」——禁止编造库内事实或笔记内容。',
    '回答语言随用户提问的语言。'
  ].join('\n');
  const blocks: string[] = [];
  if (ctx.hits.length > 0) {
    const lines = ctx.hits.map((hit) => `【笔记：${titles.get(hit.id) ?? hit.id}】${hit.snippet}`);
    blocks.push(`库内检索命中（snippet 级）：\n${lines.join('\n')}`);
  } else {
    blocks.push('库内检索命中：无——回答时明示「未检索到库内来源」。');
  }
  if (selected.length > 0) {
    blocks.push(`用户显式选中的笔记（全文级）：\n${selected.map((note) => `【笔记：${note.title}】\n${note.body}`).join('\n\n')}`);
  }
  return `${discipline}\n\n${blocks.join('\n\n')}`;
}

// ==================== C96 选区处理面（iter-3 开放——零新频道复用本管线；DESIGN §3.3/§3.5） ====================

/** 选区动作类型四值（shared/ipc AiAskPayload.actionType 同口径——main 侧校验闸消费） */
const SELECTION_ACTION_TYPES = ['summarize', 'expand', 'translate', 'custom'] as const;

/**
 * C96 选区校验闸（VALIDATION 中文——受理面引导数据；ai:ask handler 入口 ask() 消费）：
 * selectionText 非空（trim 判别——纯空白选区无处理对象）+ actionType 四值域 + custom
 * 指令非空。选区长度零 cap（system-design §3.5「选区长度零 cap——检索上下文 = 选区全文」
 * 裁定面；提示词拼装截断策略归架构师——首版零截断诚实登记）。
 */
function validateSelectionPayload(payload: AiAskPayload): void {
  const selectionText = payload.selectionText ?? '';
  if (selectionText.trim().length === 0) {
    throw new ValidationError('选区内容不能为空');
  }
  const actionType = payload.actionType;
  if (actionType === undefined || !SELECTION_ACTION_TYPES.includes(actionType)) {
    throw new ValidationError('选区动作类型无效');
  }
  if (actionType === 'custom' && (payload.instruction ?? '').trim().length === 0) {
    throw new ValidationError('指令内容不能为空');
  }
}

/**
 * 选区动作指令模板（DESIGN §3.3「summarize/expand/translate 中文指令词族——设计师/QA 可
 * 微调面登记」；custom = 用户指令原文——system-design §3.3）。施工轮文案登记：指令词族
 * 为可微调面，语义锁定「直接输出结果，不附加解释」（system 纪律承载）；translate 目标
 * 语言 = 中文（中文语境应用主用例—— foreign 文本 → 中文；微调面登记）。
 */
function buildSelectionInstruction(payload: AiAskPayload): string {
  switch (payload.actionType) {
    case 'summarize':
      return '请为以下选区文本生成一份简洁的摘要，直接输出摘要内容。';
    case 'expand':
      return '请在保持原意的基础上扩写以下选区文本，使内容更加完整流畅，直接输出扩写后的内容。';
    case 'translate':
      return '请将以下选区文本翻译成中文，保持原意与术语准确，直接输出译文。';
    default:
      // custom：用户指令原文（校验闸保证非空——受理面前提）
      return (payload.instruction ?? '').trim();
  }
}

/**
 * 选区路径 messages 拼装（C96——system = 选区处理纪律；user = 动作指令 + 选区文本块）。
 * 零检索零 RAG：选区文本即全部上下文（system-design §3.5「检索上下文 = 选区全文」）。
 */
function buildSelectionMessages(payload: AiAskPayload): Array<{ role: 'system' | 'user'; content: string }> {
  return [
    {
      role: 'system',
      content:
        '你是本地笔记本知识库的选区处理助手（端点为用户自配）。' +
        '纪律：仅针对用户提供的选区文本执行指定处理；直接输出处理结果，不附加解释、前言或后记。'
    },
    {
      role: 'user',
      content: `${buildSelectionInstruction(payload)}\n\n选区文本：\n${payload.selectionText ?? ''}`
    }
  ];
}