/**
 * AI 问答面板（0.19.0 批 3 C95；DESIGN §2 主视觉面 / system-design §2.5-§2.6）：阅读区
 * 右侧悬浮面板（.app-body 内绝对定位——related-panel 同配方 z-index 45 族；互斥组第六
 * 成员——开合态 ViewerEditor 组件本地态 aiOpen 承载，本组件零开合态；同槽位 z-45/240px
 * 几何重叠事实由互斥语义杜绝——DESIGN §2.1/system-design §4.5 裁定族）。
 *
 * 会话态 = lib/ai-view-state 模块级信号源（useAiSessionState——消息流 + 草稿 + 在途
 * requestId；关闭面板不丢会话重开恢复；应用重启归零——零 prefs 落盘 uiux §5.4 判定表
 * 档一，guards it8 PREFS_VERSION=3 零 bump 纪律零触碰）。流式 chunk = App.tsx App 级
 * 常驻订阅 onAiStream → routeAiStreamEvent 按 requestId 路由（本组件零 IPC 订阅——
 * 路由单点纪律；ai:ask 受理面与 stream 推送面解耦）。
 *
 * 状态五态（DESIGN §2.6；deriveAiPanelState 纯函数推导——ai-view-state.test 8 例契约面）：
 * - 未配置/未启用 → EmptyState 引导态（message-square glyph lg + §2.7 文案表逐字 +
 *   [打开设置] btn-sm——settingsOpen 既有链 app.settings 动作同族；引导态输入区隐藏
 *   ——零发送面防误触 §2.4）；
 * - 会话空（配置齐备零消息）→ EmptyState（零 actions——输入区在位即行动通道 §2.6 空②）；
 * - 加载 → 思考态轻文本「正在思考…」（loading ≠ empty——轻文本非 EmptyState §2.3）；
 * - 流式 → ReactMarkdown 同栈渐进渲染（remarkGfm 同插件 + kbSafeUrlTransform 同消毒
 *   ——零新渲染栈 §2.2）+ 静态 accent 光标（零新无限循环动效 §2.3/tokens 断言⑥纪律）+
 *   自动跟随滚动（用户上滚暂停跟随、回底恢复——附录 C-7 聊天面惯例）；
 * - 终态 → done：来源区 + [存为笔记]（显式动作）/ stopped：断点弱文本「已停止生成」+
 *   已收内容保留（取消终态三分支 §2.3）/ error：三分类弱文本（form-hint-error 族 §2.7
 *   文案表逐字）+ [重试]（isAiErrorRetryable 闸——unreachable/timeout 才可重试；unknown
 *   端点修正面语义不呈）+ 状态栏分类披露（run() 中文不暴露技术细节 §2.6）。
 *
 * 披露三层（§2.4——本组件承载第 2 层常驻微行）：{端点主机} = baseUrl origin（解析失败
 * 防御回落「你配置的端点」定稿文案）；第 1 层设置启用行 form-hint 由 SettingsDialog
 * ai 段承载；第 3 层发送前预览 = advisory 升级路径（附录 C-6 登记不阻塞首版）。
 *
 * 交互纪律（§2.5/§2.6）：Enter 发送 / Shift+Enter 换行 / IME 组合同文不发送（C108 IME
 * 守护先例）；单飞（[停止] 替代 [发送] 位——无双按钮歧义；生成中发送 no-op 双保险）；
 * 输入空 no-op（trim 空发送禁用）；重试 = 错误消息原位替换新尝试（retryAssistant——
 * 用户泡不重复、问题重发）；来源行点击 = snippet 片段查询定位（openNoteAndLocate
 * locateIntent 复用——C38/C48 同管线；零命中既有链 graceful 降级正常打开；无片段
 * selectNote 仅打开——诚实退化登记 §2.5「无位置信息时退化为仅打开笔记」）+ 点击后
 * 面板保持打开（selectNote/openNoteAndLocate 不重置组件本地开合态——C88 同款；会话与
 * 笔记解耦：切换笔记会话延续，RAG = 全库检索零语境失效）。
 *
 * a11y（§2.9 键盘全路径升级口径——新面板 P1 欠账零顺延）：容器 role="region"
 * aria-label「AI 问答」；消息容器 role="log"（aria-live="off"——流式过程零播报、终态
 * 单面播报纪律：文本通道可见承载，读屏主动导航读取）；消息区 tabIndex 0 键盘滚动可达 +
 * 方向键承载（原生滚动容器 focus 态）；零自建 window Esc 监听（closeTopLayer aiPanel 层
 * ——ViewerEditor 经 lib/ai-view-state 关闭通道承载，焦点回还「AI」按钮）；双通道：
 * 思考态/错误/零来源/已停止全文本通道，生成中 = [停止] 按钮形态 + 光标视觉辅助。
 */
import { Fragment, useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isAiErrorRetryable } from '../../shared/ai-sse';
import { formatAiCitations } from '../../shared/ai-answer';
import { kb, KbError } from '../api/kb';
import { openNoteAndLocate, refreshNotes, run, selectNote, store, useApp } from '../state/store';
import { formatLocalDateTime } from '../lib/backup-status';
import {
  beginAsk,
  deriveAiPanelState,
  failAsk,
  retryAssistant,
  setAiDraft,
  useAiSessionState,
  type AiSessionMessage
} from '../lib/ai-view-state';
import { kbSafeUrlTransform } from '../lib/url-sanitize';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 错误弱文本文案（§2.7 定稿三分类逐字 + unknown 回落 message 中文明细承载——状态码
 * 披露族诚实面；状态栏分类披露同源同文案——run() 中文不暴露技术细节纪律 §2.6） */
function errorText(msg: AiSessionMessage): string {
  if (msg.errorKind === 'invalid-key') return '请求失败：密钥无效，请在设置中检查 API 密钥';
  if (msg.errorKind === 'timeout') return '请求失败：请求超时';
  if (msg.errorKind === 'unreachable') return '请求失败：端点不可达';
  return msg.errorMessage !== null && msg.errorMessage.length > 0
    ? `请求失败：${msg.errorMessage}`
    : '请求失败';
}

export function AiPanel(): JSX.Element {
  const config = useApp((s) => s.config);
  const session = useAiSessionState();
  const messages = session.messages;

  // ---- 配置面派生（configured = baseUrl+model 双非空——hasKey 缺席兼容：本地无密钥
  // 端点合法面；enabled 缺省 false——opt-in 纪律：未启用与未配置同归引导态 §2.6 空①）----
  const aiCfg = config?.ai;
  const enabled = aiCfg?.enabled === true;
  const baseUrl = (aiCfg?.baseUrl ?? '').trim();
  const model = (aiCfg?.model ?? '').trim();
  const configured = baseUrl.length > 0 && model.length > 0;

  // ---- 推导输入（末条 assistant 消息承载 answer/errorKind——deriveAiPanelState 五态
  // 优先级序；error/stopped 两终态携分类输入，streaming/done 无错误输入 null）----
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const panelState = deriveAiPanelState({
    configured,
    enabled,
    loading: session.requestId !== null,
    answer: lastAssistant?.text ?? null,
    errorKind:
      lastAssistant !== undefined && (lastAssistant.state === 'error' || lastAssistant.state === 'stopped')
        ? lastAssistant.errorKind
        : null
  });

  // ---- 披露微行端点主机（§2.4 第 2 层——baseUrl origin；解析失败防御回落定稿文案）----
  const endpointHost = (() => {
    if (baseUrl.length === 0) return '你配置的端点';
    try {
      return new URL(baseUrl).origin;
    } catch {
      return '你配置的端点';
    }
  })();

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  /** 自动跟随滚动态（§2.6 边界/附录 C-7——流式期视口随新内容滚动；用户上滚即暂停跟随、
   * 回底恢复；判定阈值 = 近底 24px 结构值——JS 面零 CSS 扫描面） */
  const followRef = useRef(true);

  // 消息区自动跟随（messages 引用替换 = route/fail/retry 写面 notify → useSyncExternalStore
  // 重渲染链；用户上滚暂停期零强制滚动——回底后恢复）
  useEffect(() => {
    const el = scrollRef.current;
    if (el !== null && followRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // 输入区 auto-grow（§2.2——单行起至多 4 行 + 内部滚动；lineHeight 实测 ×4 上限，
  // 实测失败回落 4 行结构估值——JS 内联样式面零 CSS 文件落点零扫描面）
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (el === null) return;
    el.style.height = 'auto';
    const lineHeight = Number.parseFloat(window.getComputedStyle(el).lineHeight);
    const max = Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight * 4 : 88;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, [session.draft]);

  // 错误状态栏分类披露（§2.6——转移检测 false→true 每错误幕次一次；重试原位替换错误
  // 消息 → state 回 streaming → 次错再触发；RelatedPanel catch 状态栏披露同纪律。
  // 无依赖数组每渲染执行——转移判定 ref 承载，通知面克制零重复披露）
  const prevErrorRef = useRef(false);
  useEffect(() => {
    const last = messages[messages.length - 1];
    const isError = last !== undefined && last.role === 'assistant' && last.state === 'error';
    if (isError && last !== undefined && !prevErrorRef.current) {
      store.set({ statusMessage: { kind: 'error', text: errorText(last) } });
    }
    prevErrorRef.current = isError;
  });

  /** 提问流（§2.5——Enter/[发送] 共用：用户消息行落定 + 思考态 + 流式 + 终态；草稿清空
   * 由 beginAsk 承载——提问期间输入区可继续键入草稿不锁；单飞守卫双保险：在途 no-op） */
  const send = (): void => {
    const question = session.draft.trim();
    if (question.length === 0) return; // 输入空 no-op（§2.6 边界——trim 空发送禁用）
    if (session.requestId !== null) return; // 单飞纪律（§2.3——生成中 [停止] 替代 [发送] 位）
    const requestId = crypto.randomUUID();
    beginAsk(requestId, question);
    void kb
      .aiAsk({ requestId, question, mode: 'chat' })
      .catch((err: unknown) => {
        // 受理失败面（invoke 信封 KbError 中文——VALIDATION「AI 端点未配置或不可用」族；
        // failAsk 陈旧守卫：requestId 匹配才落 error 态）
        failAsk(requestId, err instanceof KbError ? err.message : '提问提交失败');
      });
  };

  /** 停止（§2.3——[停止] = ai:cancel 幂等 no-op 面；取消终态三分支：已收内容保留 +
   * 断点弱文本「已停止生成」（routeAiStreamEvent aborted→stopped 面承载）+ 输入区恢复
   * 可发送；cancel invoke 失败静默——终态事件仍经流面到达（主进程 abortAll 兜底）） */
  const stop = (): void => {
    const requestId = session.requestId;
    if (requestId === null) return;
    void kb.aiCancel({ requestId }).catch(() => undefined);
  };

  /** 重试（§2.6——「流中断裂 = 断点错误态 + [重试]（重发该问）」）：错误消息原位替换
   * 新 streaming 占位（retryAssistant——用户泡不重复）+ 同 requestId 重发；重试闸 =
   * isAiErrorRetryable（unreachable/timeout 可重试；invalid-key 端点修正面/unknown 受理
   * 失败面不呈按钮——渲染侧 gate）；单飞守卫同款 */
  const retry = (): void => {
    if (session.requestId !== null) return;
    const last = messages[messages.length - 1];
    if (last === undefined || last.role !== 'assistant' || last.state !== 'error') return;
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser === undefined) return;
    const requestId = crypto.randomUUID();
    retryAssistant(requestId); // 守卫同前提预检已过——恒替换成功
    void kb
      .aiAsk({ requestId, question: lastUser.text, mode: 'chat' })
      .catch((err: unknown) => {
        failAsk(requestId, err instanceof KbError ? err.message : '提问提交失败');
      });
  };

  /** 来源行点击（§2.5——打开目标笔记 + 定位）：snippet = 命中片段原文 → openNoteAndLocate
   * (query=片段) 片段级定位（locateIntent 复用——C38/C48 同管线 planTextMatches；零命中 →
   * 既有链 graceful 降级正常打开——防御内建）；无片段（显式选中笔记面——AiSourceRef.snippet
   * 可选）→ selectNote 仅打开（诚实退化登记——DESIGN §2.5「无位置信息时退化为仅打开笔记」）。
   * 点击后 AI 面板保持打开（互斥组语义——selectNote 不重置组件本地开合态，C88 同款） */
  const jumpSource = (id: string, snippet: string | undefined): void => {
    const query = (snippet ?? '').trim();
    void run(() => (query.length > 0 ? openNoteAndLocate(id, query) : selectNote(id)));
  };

  /** 正文拼装（§2.5 定稿——会话消息流 Markdown 化：## 问题 n / ## 回答 n 分节；零内容
   * 回答不落（error/stopped 空壳零填充——禁编造族）；来源链接行去重（wiki 链接族 C96
   * §3.3 同源语汇）+ 零来源 EARS 逐字明示；生成时间行（system-design「问题 + 回答 +
   * 来源清单 + 时间」要素——formatLocalDateTime yyyy-MM-dd HH:mm 既有口径） */
  const assembleBody = (): string => {
    const sections: string[] = [];
    let turn = 0;
    for (const msg of messages) {
      if (msg.role === 'user') {
        turn += 1;
        sections.push(`## 问题 ${turn}\n\n${msg.text}`);
        continue;
      }
      if (msg.text.trim().length === 0) continue;
      sections.push(`## 回答 ${turn}\n\n${msg.text}`);
    }
    const titles: string[] = [];
    for (const msg of messages) {
      for (const ref of msg.sources) {
        if (!titles.includes(ref.title)) titles.push(ref.title);
      }
    }
    sections.push(
      titles.length > 0 ? `## 来源\n\n${titles.map((t) => `- [[${t}]]`).join('\n')}` : '未检索到库内来源'
    );
    sections.push(`> 生成于：${formatLocalDateTime(new Date())}`);
    return sections.join('\n\n');
  };

  /** 存为笔记（§2.5 定稿——note:create 既有链 kb.createNote 零新 IPC；标题 = 首个用户
   * 问题前 20 码点截断 + 「（AI 问答）」后缀（C82「（复制）」括号后缀同族 + C92 AI 生成
   * 标注哲学同 family）；不自动打开新笔记（克制——阅读语境保持，扩展面登记）；成功状态栏
   * 「已存为笔记」（run 一次性披露）；失败 run() 状态栏中文落点） */
  const saveAsNote = (): void => {
    void run(async () => {
      const firstQuestion = messages.find((m) => m.role === 'user')?.text ?? '';
      const stem = Array.from(firstQuestion.trim()).slice(0, 20).join('');
      const title = `${stem.length > 0 ? stem : 'AI 问答'}（AI 问答）`;
      await kb.createNote({
        meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
        body: assembleBody(),
        relativePath: '',
        absolutePath: undefined
      });
      await refreshNotes();
      store.set({ statusMessage: { kind: 'info', text: '已存为笔记' } });
    });
  };

  /** IME 守护（§2.2/§2.6——组合同文 Enter 不发送；C108 IME 守护先例同纪律）：
   * Enter 发送 / Shift+Enter 换行（默认行为放行） */
  const handleInputKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (e.nativeEvent.isComposing) return; // IME 组合 Enter = 候选词确认——不触发发送
    e.preventDefault();
    send();
  };

  /** 自动跟随滚动态维护（§2.6 边界——近底 24px 判定阈值结构值；上滚暂停回底恢复） */
  const handleMessagesScroll = (): void => {
    const el = scrollRef.current;
    if (el === null) return;
    followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 24;
  };

  /** 来源区渲染（§2.2——组头「库内来源 · {N}」micro 组头四 token + 来源行 related-item
   * 两行结构同族：行1 标题 body ellipsis + 行2 命中片段微行 caption/text-dim 自然折行；
   * 行 = button 语义（HitPreviewPanel 先例——Enter 激活原生按钮）；formatAiCitations
   * 计数等式（items ↔ sources 下标对应零漂移）。零来源弱文本 EARS 逐字仅 done 终态承载
   * （stopped/error 面断点弱文本/错误弱文本已承载披露——零来源 hint 不叠加） */
  const renderSources = (msg: AiSessionMessage): JSX.Element | null => {
    const citation = formatAiCitations(msg.sources.map((ref) => ({ noteId: ref.id, title: ref.title })));
    if (citation.empty) {
      return msg.state === 'done' ? (
        <div className="ai-no-sources">{citation.hint ?? '未检索到库内来源'}</div>
      ) : null;
    }
    return (
      <div className="ai-sources">
        <div className="ai-sources-title">库内来源 · {citation.items.length}</div>
        {citation.items.map((item, index) => {
          const snippet = msg.sources[index]?.snippet;
          return (
            <button
              key={`${item.noteId}-${index}`}
              type="button"
              className="ai-source-item"
              title={item.title}
              onClick={() => jumpSource(item.noteId, snippet)}
            >
              <span className="ai-source-title">{item.title}</span>
              {snippet !== undefined && snippet.length > 0 && (
                <span className="ai-source-snippet">{snippet}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  /** assistant 消息渲染（四终态：思考态轻文本 / 流式渐进 + 静态光标 / done 全套 /
   * stopped 断点弱文本 + 已收内容保留 / error 三分类弱文本 + 重试闸内联同行） */
  const renderAssistant = (msg: AiSessionMessage): JSX.Element => {
    // 思考态（§2.3——发送后至首 chunk 到达前：轻文本非 EmptyState；loading ≠ empty 语义区分）
    if (msg.state === 'streaming' && msg.text.length === 0) {
      return <div className="ai-thinking" aria-busy="true">正在思考…</div>;
    }
    const retryable = msg.state === 'error' && msg.errorKind !== null && isAiErrorRetryable(msg.errorKind);
    return (
      <div className="ai-answer">
        {msg.text.length > 0 && (
          <div className="ai-answer-md markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={kbSafeUrlTransform}>
              {msg.text}
            </ReactMarkdown>
            {/* 流式光标（§2.3——回答末尾 accent 静态块：静态不闪烁，零新无限循环动效
                （tokens 断言⑥ + uiux §6.3 豁免名单零扩张纪律）；随文本流动已足「生成中」
                语义——双通道：光标视觉辅助 + [停止] 按钮形态通道 §2.9） */}
            {msg.state === 'streaming' && <span className="ai-cursor" aria-hidden="true" />}
          </div>
        )}
        {msg.state === 'stopped' && <div className="ai-stopped">已停止生成</div>}
        {msg.state === 'error' && (
          <div className="ai-error">
            <span className="form-hint-error">{errorText(msg)}</span>
            {retryable && (
              <button type="button" className="btn btn-sm" title="重新发送该问题" onClick={retry}>
                重试
              </button>
            )}
          </div>
        )}
        {(msg.state === 'done' || msg.state === 'stopped') && renderSources(msg)}
        {msg.state === 'done' && msg.text.length > 0 && (
          <div className="ai-answer-actions">
            <button type="button" className="btn btn-sm" onClick={saveAsNote}>
              存为笔记
            </button>
          </div>
        )}
      </div>
    );
  };

  // ---- 未配置/未启用 → 引导态（§2.4/§2.6 空①——EARS「入口必须呈引导态而非报错」；
  // 输入区隐藏零发送面——不可用即不可见防误触发送；[打开设置] = settingsOpen 既有链
  // app.settings 动作同族 commands.ts:566-572 同款）----
  if (panelState === 'unconfigured') {
    return (
      <aside className="ai-panel" role="region" aria-label="AI 问答">
        <div className="ai-panel-title">AI 问答</div>
        <EmptyState
          className="ai-empty"
          iconNode={<Icon name="message-square" size="lg" />}
          title="AI 问答未启用"
          description="在设置中启用并配置端点；问答内容将发送至你配置的端点"
          actions={
            <button type="button" className="btn btn-sm" onClick={() => store.set({ settingsOpen: true })}>
              打开设置
            </button>
          }
        />
      </aside>
    );
  }

  return (
    <aside className="ai-panel" role="region" aria-label="AI 问答">
      <div className="ai-panel-title">AI 问答</div>
      {/* 消息滚动区（§2.2——flex:1 + overflow-y auto 满列表滚动承载 related-list 同族配方；
          role="log" 聊天面惯例 + aria-live="off" 流式期零播报（终态单面播报纪律 §2.9）；
          tabIndex 0 键盘滚动可达 + 方向键承载——原生滚动容器 focus 态 §2.9 键盘全路径） */}
      <div
        className="ai-messages"
        ref={scrollRef}
        role="log"
        aria-live="off"
        tabIndex={0}
        onScroll={handleMessagesScroll}
      >
        {messages.length === 0 ? (
          /* 会话空态（§2.6 空②——已配置零消息：零 actions 输入区在位即行动通道） */
          <EmptyState
            className="ai-empty"
            iconNode={<Icon name="message-square" size="lg" />}
            title="问出你的第一个问题"
            description="可以就库内内容提问，回答将附库内来源引用"
          />
        ) : (
          messages.map((msg, index) =>
            msg.role === 'user' ? (
              /* 用户消息行（§2.2——bg-alt 全宽泡：240px 窄面无左右气泡之分序列自明；
                 序列 + 形态双通道角色区分零头像零标签——240px 密度纪律） */
              <div key={`msg-${index}`} className="ai-user">
                {msg.text}
              </div>
            ) : (
              <Fragment key={`msg-${index}`}>{renderAssistant(msg)}</Fragment>
            )
          )
        )}
      </div>
      {/* 披露微行（§2.4 第 2 层——输入区上缘常驻：发送前披露每次发送时刻可见；会话期
          常驻 = 零交互成本恒在——一次性卡升级路径附录 C-6 登记） */}
      <div className="ai-disclosure">问题与检索到的库内片段将发送至 {endpointHost}</div>
      {/* 输入区（§2.2——textarea editor-input 族单行起 auto-grow 至多 4 行 + 内部滚动；
          按钮行右对齐 [发送]/[停止] 状态切换单按钮——焦点按钮文字切换先例同族；
          生成中 [发送] 禁用语义由 [停止] 替代位承载——单飞无双按钮歧义 §2.3） */}
      <div className="ai-input-zone">
        <textarea
          ref={textareaRef}
          className="editor-input ai-input"
          value={session.draft}
          placeholder="提问（Enter 发送 / Shift+Enter 换行）"
          rows={1}
          onChange={(e) => setAiDraft(e.target.value)}
          onKeyDown={handleInputKeyDown}
        />
        <div className="ai-actions">
          {session.requestId !== null ? (
            <button type="button" className="btn btn-sm" onClick={stop}>
              停止
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              disabled={session.draft.trim().length === 0}
              onClick={send}
            >
              发送
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}