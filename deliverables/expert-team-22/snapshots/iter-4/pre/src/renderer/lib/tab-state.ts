/**
 * C99 多标签页与分屏——标签模型纯核 reducer（0.20.0 批 4 iter-2 施工；批 4 架构师 system-design
 * §2.2 标签模型锁定面 + §2.3 分屏布局 + §2.5 窗格级双开；QA 测试契约面 tab-state.test.ts 7 例——
 * 编排者预决 H「纯核 reducer + 信号源壳双导出」本轮钉纯核面）。
 *
 * 承载裁定（ADR-003 第一档——§2.2）：renderer/lib 模块级信号源承载面；store.ts 零触碰（打开集合
 * 不入 AppState——批 1 任务书红线 + ADR-003 延续；lib/view-state 信号源先例族同构）。信号源壳
 * （useSyncExternalStore 订阅族 + TabBar 组件 + store.selectNote 伴生接线）= 施工轮承载面（测试
 * 头注「施工轮承载面，本批钉纯核」登记——本轮零壳零 UI 零接线；纯函数零 DOM 零落盘零随机——
 * 会话态确定性测试面前提）。
 *
 * 会话态定性（EARS L203「打开集合会话态」直读）：零 prefs 落盘——打开集合非用户偏好显式设置面
 * （应用重启零残留诚实口径；零 tab 持久化恢复——§2.7 明确不做；split 键持久化面归 core/
 * prefs-service viewState.split——两层分立：本模块 = 渲染层会话镜像，prefs = 跨会话持久化面）。
 *
 * 语义锁定（§2.2 + 测试契约 D3 裁定）：
 * - openTab 幂等唯一集：同 noteId 已存在 → 重新激活不入二次集（D3 裁定自证）；tabId =
 *   `${noteId}#${instanceSeq}`——instanceSeq = 集合序（tabs.length 快照；幂等唯一集下 tabId
 *   唯一性自证：同 noteId 不共现）。双开承载 = paneBNoteId 窗格级（§2.3「pane B = 独立笔记
 *   选择」）而非双 tab 实例。首开/后开即激活；重复开 = 重新激活现有 tab；已激活再开 = 原样。
 * - closeTab 邻接激活 = 右侧优先回落无左侧（§2.2 锁定）：关激活 → 右邻接顶上（过滤后 idx 位 =
 *   原右邻）；无右邻接（关末 tab）→ null——阅读区空态 selectNote(null) 语义承接零新语义（无左侧
 *   回落登记）；关非激活 → 激活态不动（集合操作与激活态解耦——tabId 稳定字符串不受索引位移
 *   影响）；未开 tabId → no-op 原样。paneBNoteId 零联动（pane B 独立选择——§2.3「pane B 零 tab
 *   联动」数据面；closeTab 不清 paneB）。
 * - setSplit 键形 normalize（§2.3 分隔条拖拽界 + §2.4 键设计）：enabled 非布尔回落 false /
 *   ratio 非有限数回落 0.5 / 有限数 clamp [0.2, 0.8]；省略字段保持现值（部分合并——prefs
 *   setViewState 同频道 provided 判定先例同构）；C46 宽容口径静默回落非 ValidationError 中断。
 *   界值常量与 core/prefs-service normalizeSplit 族同口径副本（渲染层不得反向 import core——
 *   FENCE_RE 逐模块副本先例族）。
 * - findDualPaneNote（§2.5 乐观锁冲突触发面数据面）：paneA 激活 tab 笔记 === paneB 笔记 →
 *   返回双开 noteId（ConflictError 既有面触发判定——note-service mtime 乐观锁；CONFLICT UI
 *   交互 = rig 走查面 test-plan §7.1 缺口登记）。
 * - shouldLoadContent（§2.3 三层降载数据面）：激活 tab 笔记 + paneB 笔记加载，其余降载（渲染
 *   预算半减——EARS「When 非激活视图存在，系统必须降载」；ViewerEditor 实例上限 2 消费面判定）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：renderer/lib/tab-state.ts（§2.2——store.ts 零触碰 ADR-003 红线；lib/view-state
 *   信号源先例族）；原 tab-model.test.ts 改址 tab-state.test.ts 同源模块。
 * - 纯核 API（测试头注登记面）：TabModel/TabModelState 类型 + openTab/closeTab/activateTab/
 *   setSplit/findDualPaneNote/shouldLoadContent 六纯函数（§2.2 未锁定逐字签名——D-1 登记：
 *   信号源壳双导出面施工轮择一，语义零改动）。
 * - 状态形提案：{ tabs, activeTabId, paneBNoteId, split }（§2.2「...」省略面 + §2.3 split——
 *   D-1 登记；测试夹具 EMPTY 同形）。
 *
 * 零真实网络；零真实库；零 DOM；零 git 操作。
 *
 * 壳增补登记（0.21.0 expert-team-21 iter-4 施工轮——头注 :6-10「信号源壳 = 施工轮承载面」兑现）：
 * 文件末追加信号源壳节（useSyncExternalStore 订阅族 + actions 包装 + paneB 独立选择数据面 action，
 * system-design §4.4）；纯核六函数（openTab/activateTab/closeTab/setSplit/findDualPaneNote/
 * shouldLoadContent 区域）与 tab-state.test 7 例零触碰 additive 纪律承接
 * （react import 一行 = 壳订阅族承载件——纯函数面零 react 依赖原样；系统侧计数偏差登记：architecture
 * 文档面「13 例」与实际 7 例出入，以实读为准零触纪律不受影响）。
 */
import { useSyncExternalStore } from 'react';

/** 标签模型（§2.2 锁定——renderer 本地类型零 shared 面零 IPC） */
export interface TabModel {
  /** 标签实例 id `${noteId}#${instanceSeq}`——instanceSeq = 集合序（D3 幂等唯一集；稳定字符串
   *  关非激活页后激活态不受索引位移影响） */
  tabId: string;
  /** 笔记 id（FrontMatter.id 既有面） */
  noteId: string;
}

/** split 键形规范化值（§2.4 键设计——盘上/载荷面可选字段经 normalize 后内存形态；测试夹具
 *  EMPTY.split 同形 {enabled:false, ratio:0.5} 缺省） */
export interface TabSplitState {
  /** 分屏开启（缺省 false = 现状单 pane 零回归——§2.4） */
  enabled: boolean;
  /** 左 pane 宽度比（缺省/非法 0.5；clamp [0.2, 0.8]——§2.3 分隔条拖拽界） */
  ratio: number;
}

/** 信号源状态（§2.2「...」省略面 + §2.3 split——D-1 登记提案；纯核 state-in/state-out 族） */
export interface TabModelState {
  /** 打开集合（会话态零落盘——开启序 = 集合序；零拖拽重排 §2.7 明确不做） */
  tabs: TabModel[];
  /** 激活 tab id（null = 空集合/末 tab 关闭——阅读区空态 selectNote(null) 承接） */
  activeTabId: string | null;
  /** pane B 独立笔记选择（会话态——§2.3 pane 归属：paneA = 激活 tab 笔记 / paneB = 独立选择；
   *  null = 单 pane） */
  paneBNoteId: string | null;
  /** 分屏布局会话镜像（§2.4——持久化面归 prefs viewState.split；本态 = 渲染层会话面） */
  split: TabSplitState;
}

// ---- split normalize 界值（§2.3 分隔条拖拽 0.2-0.8 clamp + §2.4 缺省/非法 0.5——prefs-service
//      normalizeSplit 族同口径副本：渲染层不得反向 import core，FENCE_RE 逐模块副本先例族） ----
const SPLIT_RATIO_MIN = 0.2;
const SPLIT_RATIO_MAX = 0.8;
const SPLIT_RATIO_DEFAULT = 0.5;

/**
 * 打开标签（幂等唯一集——D3 裁定）：同 noteId 已存在 → 重新激活不入二次集；未存在 → 追加
 * （instanceSeq = 集合序）并激活。首开/后开即激活；重复开 = 重新激活现有 tab；已激活再开 =
 * 原样引用（零变更 no-op）。
 */
export function openTab(state: TabModelState, noteId: string): TabModelState {
  const existing = state.tabs.find((t) => t.noteId === noteId);
  if (existing !== undefined) {
    if (state.activeTabId === existing.tabId) return state; // 已激活再开：幂等原样
    return { ...state, activeTabId: existing.tabId };
  }
  const tab: TabModel = { tabId: `${noteId}#${state.tabs.length}`, noteId };
  return { ...state, tabs: [...state.tabs, tab], activeTabId: tab.tabId };
}

/**
 * 关闭标签（§2.2 锁定邻接规则——右侧优先回落无左侧）：关激活 → 右邻接顶上；无右邻接（关末
 * tab）→ null（空态 selectNote(null) 承接零新语义）；关非激活 → 激活态不动（集合操作与激活态
 * 解耦）；未开 tabId → no-op 原样。paneBNoteId 零联动（pane B = 独立笔记选择——§2.3）。
 */
export function closeTab(state: TabModelState, tabId: string): TabModelState {
  const idx = state.tabs.findIndex((t) => t.tabId === tabId);
  if (idx === -1) return state; // 未开 tabId no-op 原样
  const tabs = state.tabs.filter((t) => t.tabId !== tabId);
  let activeTabId = state.activeTabId;
  if (state.activeTabId === tabId) {
    // 过滤后 idx 位 = 原右邻接；无右邻接（末 tab 关闭）→ null（无左侧回落——§2.2 登记）
    activeTabId = tabs[idx] !== undefined ? tabs[idx].tabId : null;
  }
  return { ...state, tabs, activeTabId };
}

/** 激活标签：未开 tabId no-op 原样；已激活幂等原样；激活驱动阅读区（selectNote 联动 = 信号源壳
 *  施工轮承载面——§2.2 接线编排单点登记） */
export function activateTab(state: TabModelState, tabId: string): TabModelState {
  if (!state.tabs.some((t) => t.tabId === tabId)) return state;
  if (state.activeTabId === tabId) return state;
  return { ...state, activeTabId: tabId };
}

/**
 * 分屏设置（部分合并 + 键形 normalize——§2.3/§2.4 锁定）：提供字段规范化写入（enabled 非布尔
 * 回落 false / ratio 非有限数回落 0.5 / 有限数 clamp [0.2,0.8]）；省略字段保持现值；零变更
 * 原样引用。C46 宽容口径——静默回落非 ValidationError 中断。
 */
export function setSplit(state: TabModelState, patch: { enabled?: boolean; ratio?: number }): TabModelState {
  const split: TabSplitState = {
    enabled: patch.enabled === undefined ? state.split.enabled : typeof patch.enabled === 'boolean' ? patch.enabled : false,
    ratio:
      patch.ratio === undefined
        ? state.split.ratio
        : typeof patch.ratio === 'number' && Number.isFinite(patch.ratio)
          ? Math.min(SPLIT_RATIO_MAX, Math.max(SPLIT_RATIO_MIN, patch.ratio))
          : SPLIT_RATIO_DEFAULT
  };
  if (split.enabled === state.split.enabled && split.ratio === state.split.ratio) return state; // 零变更原样
  return { ...state, split };
}

/**
 * 窗格级双开判定（§2.5 乐观锁冲突触发面数据面）：paneA 激活 tab 笔记 === paneB 笔记 → 返回
 * 双开 noteId（ConflictError 既有面触发判定——EARS L203「同笔记双开必须触发乐观锁冲突交互」
 * 原文场景）；paneB 空/异笔记/无激活 tab → null（零双开）。
 */
export function findDualPaneNote(state: TabModelState): string | null {
  if (state.paneBNoteId === null) return null; // paneB 空（单 pane）→ 零双开
  const active = state.tabs.find((t) => t.tabId === state.activeTabId);
  return active !== undefined && active.noteId === state.paneBNoteId ? active.noteId : null;
}

/**
 * 非激活降载判定（§2.3 三层降载数据面）：激活 tab 笔记（paneA）+ paneB 笔记加载，其余降载
 * （渲染预算半减——EARS「When 非激活视图存在，系统必须降载」；ViewerEditor 实例上限 2 消费面）。
 */
export function shouldLoadContent(state: TabModelState, noteId: string): boolean {
  const active = state.tabs.find((t) => t.tabId === state.activeTabId);
  if (active !== undefined && active.noteId === noteId) return true; // paneA 激活笔记加载
  return state.paneBNoteId === noteId; // paneB 笔记加载；其余降载
}

// ============================================================================
// 信号源壳（0.21.0 expert-team-21 iter-4 施工轮承载——头注 :6-10 登记面兑现；ADR-003 第一档
// 模块级信号源承载，view-state/summary-state 先例族同构；additive 纪律 = 纯核六函数与
// tab-state.test 7 例零触碰——本节为追加面，纯核零行改动）。会话态定性承接头注 :12-14
//（零 prefs 落盘——应用重启零残留诚实口径；启动磁盘真相镜像同步 = App 挂载 effect 一次性
// setSplitInSession(getViewState().split)——system-design §4.4 编排/写面 + 启动快照）。
// ============================================================================

/** 壳态初值（EMPTY 夹具同形口径——split 缺省 {enabled:false, ratio:0.5} §2.4 零键增量惯例；
 *  SPLIT_RATIO_DEFAULT 模块私有界值同文件直读（界值常量区）——零 export 触碰纯核面） */
let current: TabModelState = {
  tabs: [],
  activeTabId: null,
  paneBNoteId: null,
  split: { enabled: false, ratio: SPLIT_RATIO_DEFAULT }
};

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面整体替换；纯核零变更原样
 *  引用语义承接（:94 已激活再开/:108 未开/:122 已激活/:141 split 零变更——同值零 notify 纪律） */
export function getTabState(): TabModelState {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏，view-state/summary-state 同款；
 *  直接遍历 Set 语义 = view-state :37-39 现值口径同谱） */
export function subscribeTabState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（TabBar + App 右区双 pane 容器——唯一订阅点纪律 §4.4：反应式消费面 =
 *  useTabState().split；双反应源分歧风险面消除——ViewStateSlice.split = 启动快照面非反应面） */
export function useTabState(): TabModelState {
  return useSyncExternalStore(subscribeTabState, getTabState);
}

/**
 * openTab 壳 action（伴生接线①——store.selectNote 成功路径专用，system-design §4.2 案 B 两行
 * 增量承载）：纯核 openTab 调用（幂等唯一集 D3——同 noteId 不共现双 tab；首开/后开即激活）+
 * 壳态置位 + notify。零变更原样引用（:94 已激活再开）→ 壳守卫零写零 notify（§4.2 联动回路
 * 防御——伴生同值幂等收敛面）。
 */
export function openTabInSession(noteId: string): void {
  const next = openTab(current, noteId);
  if (next === current) return; // 零变更原样引用——零 notify（纯核幂等语义承接）
  current = next;
  notify();
}

/**
 * activateTab 壳 action（镜像激活——TabBar tab 点击面 + 拦截回滚编排承载）：纯核 activateTab +
 * 置位 + notify；未开 tabId/已激活 = 纯核原样引用 → 零写零 notify（§4.2 回路防御核验面——
 * tab-state.test 保护语义承接）。
 */
export function activateTabInSession(tabId: string): void {
  const next = activateTab(current, tabId);
  if (next === current) return;
  current = next;
  notify();
}

/**
 * activateTab noteId 口径壳 action（伴生接线②——§4.2 第二行 activateTab(id) 承载：id = noteId，
 * tabId = `${noteId}#${instanceSeq}` 解析面；openTabInSession 激活语义已达成（纯核两分支均置
 * activeTabId :95/:98）——本 action = 同值冗余零写零 notify（纯核 :122 守卫承接）+ 笔记不在集
 * 防御 no-op（伴生路径 openTabInSession 先行——恒在集）。
 */
export function activateTabForNote(noteId: string): void {
  const tab = current.tabs.find((t) => t.noteId === noteId);
  if (tab === undefined) return; // 防御 no-op（伴生路径恒在集——零 notify）
  activateTabInSession(tab.tabId);
}

/**
 * closeTab 壳 action（TabBar 关闭编排面——§4.3 verbatim）：返回壳态快照供编排消费
 * （activeTabId null = 末标签关闭 → clearSelection 族；否则 selectNote(新激活 tab 的 noteId)
 * ——TabModel.noteId 直读 instanceSeq 后缀零抽取）；纯核右邻优先回落/无左侧/null/paneBNoteId
 * 零联动语义全部承接（:106-116）；未开 tabId = 原样返回零 notify。
 */
export function closeTabInSession(tabId: string): TabModelState {
  const next = closeTab(current, tabId);
  if (next !== current) {
    current = next;
    notify();
  }
  return next;
}

/**
 * setSplit 壳 action（分屏会话镜像写——view-state setSplitEnabled 编排单点消费 + App 挂载
 * 镜像同步专用）：纯核 setSplit（部分合并 + 键形 normalize + clamp [0.2,0.8] :131-143）+
 * 置位 + notify；零变更原样引用（启动盘缺省 false/零残留 → 幂等零写零 notify——§4.4 verbatim）承接。
 */
export function setSplitInSession(patch: { enabled?: boolean; ratio?: number }): void {
  const next = setSplit(current, patch);
  if (next === current) return;
  current = next;
  notify();
}

/**
 * paneB 独立选择壳 action（D3 窗格级双开承载数据面——§2.3「pane B = 独立笔记选择」；同值
 * 零变更零 notify）。用户手势面（活动窗格跟踪 + 列表行点击路由）= 扩展面登记：ItemList 热区
 * iter-4 零授权 + store AppState 字段零新增红线 + TabModelState 形零触三重约束（设计侧「机制面
 * 诚实登记——零独立 paneB 选择器 UI」口径承接——DESIGN §6.1/batch4 §2.1）；本 action = 数据面/
 * 编排面承载（未来手势面/rig 注入面同信号源；paneB 渲染守卫 = App 侧 paneBNoteId !== null）。
 */
export function setPaneBInSession(noteId: string | null): void {
  if (current.paneBNoteId === noteId) return; // 同值零变更零 notify
  current = { ...current, paneBNoteId: noteId };
  notify();
}