/**
 * C99 多标签页与分屏——renderer/lib/tab-state.ts 标签模型纯核面测试先写（受控更新对齐版；v0.20.0 批 4
 * 第二十一枚受控面）。原 tab-model.test.ts 改址 tab-state.test.ts：模块改址 renderer/lib/tab-state.ts
 * （架构师 system-design §2.2 锁定——ADR-003 第一档模块级信号源；编排者预决 H：纯核 reducer + 信号源壳
 * 双导出——本文件钉纯核面）。与 core/__tests__/prefs-split-layout.test.ts（split prefs 持久化面）构成
 * 分层两文件——C85「calendar-view + prefs-view-state」先例同构。QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 A/H 清单 + 设计师线终裁；头注自证口径「机械改址/改名，语义零改动」）：
 * - A 模块改址：../tab-state（原 ../tab-model）；纯核 reducer 面（信号源壳 useSyncExternalStore = 施工轮
 *   承载面，本批钉纯核——预决 H）。
 * - H 语义面对齐：状态形 TabModel{tabId=`${noteId}#${instanceSeq}`, noteId}（§2.2 锁定）+ 信号源状态
 *   {tabs, activeTabId, paneBNoteId, split}；closeTab 邻接激活规则 = 右侧优先回落无左侧（§2.2 锁定——
 *   原「前位回退」改右侧优先：关激活 tab → 右邻接，无右邻接 → null 末 tab 空态 selectNote(null) 承接）；
 *   setTabLayout → setSplit 键形对齐（split{enabled,ratio}——§2.3/§2.4 锁定，原 layout 枚举退役）；
 *   findDualPaneNote → paneBNoteId 窗格级双开语义（paneA 激活 tab 笔记 vs paneB 独立选择同 noteId =
 *   冲突判定——§2.3/§2.5 锁定，原窗格 Record 提案改 paneBNoteId 会话态）。
 * - 零触面（任务书清单逐字零动）：openTab/closeTab/activateTab 幂等唯一集语义（openTab 同 noteId 已存在
 *   → 激活不入二次集——D3 裁定自证）；shouldLoadContent 非激活降载面。
 * - 桌面推演重实算（b4p2r-desksim.js C1-C6 全过——期望值全锁定形实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 203 C99 + 架构师 §2.6 EARS 技术映射）：
 * - 「While 多标签开启，系统必须支持标签模型（打开集合会话态/激活…）」——打开集合会话态（openTab 幂等
 *   唯一集/closeTab 右侧优先回落/activateTab）本文件承载；「分屏布局 prefs 持久化」面归 prefs-split-layout。
 * - 「同笔记双开必须触发乐观锁冲突交互」——findDualPaneNote paneBNoteId 窗格级双开检测数据面（§2.5
 *   ConflictError 既有面触发判定）；CONFLICT UI 交互 = rig 走查（缺口 test-plan §7.1）。
 * - 「When 非激活视图存在，系统必须降载」——shouldLoadContent 三层降载数据面（§2.3：激活 tab 笔记 +
 *   paneB 笔记加载，其余降载）。
 * - 「施工序必须 C100 在前」——施工序纪律归编排者派发面（test-plan §5.1；测试面零承载）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：renderer/lib/tab-state.ts（§2.2——store.ts 零触碰 ADR-003 红线；lib/view-state 信号源
 *   先例族）。纯核 reducer API 提案：TabModel/TabModelState 类型 + openTab(state, noteId)/closeTab(state,
 *   tabId)/activateTab(state, tabId)/setSplit(state, patch)/findDualPaneNote(state)/shouldLoadContent(state,
 *   noteId) 六纯函数（§2.2 未锁定逐字签名——D-1 登记：信号源壳双导出面施工轮择一，语义零改动）。
 * - 状态形提案 TabModelState = { tabs: TabModel[]; activeTabId: string|null; paneBNoteId: string|null;
 *   split: { enabled: boolean; ratio: number } }（§2.2「...」省略面 + §2.3 split——D-1 登记）。
 * - tabId instanceSeq 提案：幂等唯一集下 instanceSeq = 集合序（同 noteId 不重复入集——D3 裁定；双开承载
 *   经 paneBNoteId 窗格级而非双 tab 实例——§2.3「pane B = 独立笔记选择」）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5 同步）：prefs-service 65（getData toEqual 形状钉——split 键
 * 入形状路线碰撞，§5.2 ②面）；shortcuts 131（overlayOpen 20 钉——标签条/分屏 = 主视图结构面非浮层，
 * §2.7 零新增模态裁定下零碰撞自证）；note-service 30（CONFLICT UI 复用 mtime 乐观锁既有面零新机制）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 零盘上夹具零写路径（纯函数会话态面）；四闸零适用面判定如实披露。
 * - disjoint 断言面：open/close/activate 族（集合操作）与 setSplit 族（键形 normalize）与 findDualPaneNote
 *   族（paneB 双开）与降载族（shouldLoadContent）四组函数面互不重叠；closeTab 族内「关激活页」与「关非激活页」
 *   夹具互斥（右侧优先回退断言仅用于关激活页夹具）——B 系列桌面验算拦截纪律延续（关非激活页 = 移除不动激活）。
 * - 全部实算值经仓外 scratch 桌面验算（gate b4p2r-desksim.js C1-C6 全过——D-7）。
 *
 * 红绿预期：模块未建（../tab-state）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；
 * Phase 3 C99 迭代建件后全数参与红绿。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import {
  openTab,
  closeTab,
  activateTab,
  setSplit,
  findDualPaneNote,
  shouldLoadContent,
  type TabModel,
  type TabModelState
} from '../tab-state';

/** 空标签态夹具（split 缺省 {enabled:false, ratio:0.5}——§2.4 零键增量惯例默认） */
const EMPTY: TabModelState = { tabs: [], activeTabId: null, paneBNoteId: null, split: { enabled: false, ratio: 0.5 } };

describe('C99 标签模型·打开集合会话态与激活（spec §9 L203——§2.2 幂等唯一集语义零触面）', () => {
  it('openTab 幂等唯一集：同 noteId 已存在 → 激活不入二次集（D3 裁定自证——零触面语义）', () => {
    let s = openTab(EMPTY, 'n1');
    expect(s.tabs.map((t: TabModel) => t.noteId), '首开入集合').toEqual(['n1']);
    expect(s.activeTabId, '首开即激活').toBe(s.tabs[0].tabId);
    s = openTab(s, 'n2');
    expect(s.tabs.map((t: TabModel) => t.noteId), '再开追加').toEqual(['n1', 'n2']);
    expect(s.activeTabId, '后开激活').toBe(s.tabs[1].tabId);
    s = openTab(s, 'n1');
    expect(s.tabs.map((t: TabModel) => t.noteId), '重复开同 noteId 不入集合（幂等唯一集——D3 裁定）').toEqual(['n1', 'n2']);
    expect(s.activeTabId, '重复开 = 重新激活现有 tab').toBe(s.tabs.find((t: TabModel) => t.noteId === 'n1')!.tabId);
  });

  it('closeTab 右侧优先回落：关激活中位 → 右邻接激活；关末 tab → null（§2.2 锁定邻接规则——无左侧回落）', () => {
    let s = openTab(openTab(openTab(EMPTY, 'a'), 'b'), 'c');
    s = activateTab(s, s.tabs[0].tabId); // 激活首位 a
    s = closeTab(s, s.activeTabId!); // 关 a → 右邻接 b
    expect(s.tabs.map((t: TabModel) => t.noteId), '关首位激活 → 右邻接顶上').toEqual(['b', 'c']);
    expect(s.activeTabId, '右侧优先回落（无左侧——§2.2 锁定）').toBe(s.tabs[0].tabId);
    // 关末 tab（激活 c）→ 无右邻接 → null（末 tab 关闭 = 阅读区空态 selectNote(null) 承接）
    s = activateTab(s, s.tabs[s.tabs.length - 1].tabId);
    s = closeTab(s, s.activeTabId!);
    expect(s.tabs.map((t: TabModel) => t.noteId), '关末 tab 移除').toEqual(['b']);
    expect(s.activeTabId, '无右邻接 = null（空态语义承接零新语义）').toBe(null);
  });

  it('closeTab 关非激活 tab 激活态不动 + 未开 tabId no-op（集合操作与激活态解耦）', () => {
    let s = openTab(openTab(EMPTY, 'a'), 'b');
    s = activateTab(s, s.tabs[0].tabId); // 激活 a
    const before = s.activeTabId;
    s = closeTab(s, s.tabs[1].tabId); // 关非激活 b
    expect(s.tabs.map((t: TabModel) => t.noteId), '非激活页关闭 = 从集合移除').toEqual(['a']);
    expect(s.activeTabId, '关非激活页激活态不动（桌面验算拦截纪律——期望写错当场修正）').toBe(before);
    expect(closeTab(s, 'zzz#9'), '未开 tabId no-op 原样').toEqual(s);
    expect(activateTab(s, 'zzz#9'), '激活未开 tabId no-op 原样').toEqual(s);
  });
});

describe('C99 分屏 split 键形与窗格级双开（spec §9 L203——§2.3/§2.4 split{enabled,ratio} + paneBNoteId）', () => {
  it('setSplit 键形 normalize：enabled 布尔/ratio clamp [0.2,0.8]/非法回落 0.5/缺省字段保持（§2.4 锁定）', () => {
    let s = setSplit(EMPTY, { enabled: true, ratio: 0.6 });
    expect(s.split, '合法值直通').toEqual({ enabled: true, ratio: 0.6 });
    s = setSplit(s, { ratio: 0.95 });
    expect(s.split.ratio, 'ratio 上界 clamp 0.8（§2.3 分隔条拖拽 0.2-0.8 clamp）').toBe(0.8);
    s = setSplit(s, { ratio: 0.05 });
    expect(s.split.ratio, 'ratio 下界 clamp 0.2').toBe(0.2);
    s = setSplit(s, { ratio: 'bogus' as unknown as number });
    expect(s.split.ratio, '非法 ratio 回落 0.5（C46 normalize 宽容——cast 先例 prefs-view-state L126）').toBe(0.5);
    s = setSplit(s, {});
    expect(s.split.enabled, '缺省字段保持现值（enabled true 保持——部分合并语义）').toBe(true);
  });

  it('findDualPaneNote paneBNoteId 窗格级双开：paneA 激活笔记 === paneB 笔记 → 冲突判定（§2.5 乐观锁触发面）', () => {
    let s = openTab(EMPTY, 'n1'); // paneA = n1（激活）
    s = { ...s, paneBNoteId: 'n1' };
    expect(findDualPaneNote(s), 'paneA=paneB=n1 → 双开冲突（EARS L203 原文场景——§2.5 ConflictError 触发）').toBe('n1');
    s = { ...s, paneBNoteId: 'n2' };
    expect(findDualPaneNote(s), 'paneA≠paneB → 零双开').toBe(null);
    s = { ...s, paneBNoteId: null };
    expect(findDualPaneNote(s), 'paneB 空（单 pane）→ 零双开').toBe(null);
  });

  it('shouldLoadContent 非激活降载：激活 tab 笔记 + paneB 笔记加载，其余降载（§2.3 三层降载数据面）', () => {
    let s = openTab(openTab(EMPTY, 'n1'), 'n2'); // activeTabId = n2
    s = { ...s, paneBNoteId: 'n1' };
    expect(shouldLoadContent(s, 'n2'), '激活 tab 笔记加载').toBe(true);
    expect(shouldLoadContent(s, 'n1'), 'paneB 笔记加载').toBe(true);
    s = { ...s, paneBNoteId: 'n3' };
    expect(shouldLoadContent(s, 'n1'), '非激活非 paneB 笔记降载（渲染预算半减——EARS「非激活视图必须降载」）').toBe(false);
    expect(shouldLoadContent(s, 'n3'), 'paneB=n3 加载').toBe(true);
  });
});

describe('C99 会话态确定性（EARS「打开集合会话态」——纯核双注入同构）', () => {
  it('同操作序列双跑同构：打开集合为确定性会话态（零随机零落盘——信号源壳可测前提）', () => {
    const run = (): TabModelState => {
      let s = openTab(EMPTY, 'n1');
      s = openTab(s, 'n2');
      s = activateTab(s, s.tabs[0].tabId!);
      return s;
    };
    expect(run(), '双注入同构（会话态确定性——应用重启零残留 EARS 直读）').toEqual(run());
  });
});
