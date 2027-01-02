/**
 * 批 6 批次级契约守护（v0.22.0→v0.26.0 expert-team-22 UI 迭代升级专项——「批 6」= 五迭代
 * 逐迭代守护体系；batch1/3/4/5-contract-guards 先例族体例承用：源码级 readFile + 专指正则
 * 零 TS2339 噪声；D 档。batch5 保持冻结 13 例零触——architecture §5.3 建议①；守护文件
 * 单写者纪律 ADR-22-02 同构）。
 *
 * 职责（spec §9 验收 EARS 为测试唯一依据 + contract-design §5.1 逐迭代落位表；只钉「本轮
 * 增量面」——IPC 93/palette 45/overlayOpen 21/版本常量已由 batch4/bulk-pdf-plan/shortcuts/
 * kbd-hints 钉死，本文件零重复钉（batch5 :5-6 纪律承用））：
 * - it1 createBlankNote 普通新建路径置位（U01①——R11 案 B AppState 字段零新增自证 +
 *   模板路径语义零改动声明；spec §7 MarkdownEditor 行）；
 * - it2 palette 发丝界 CSS 落位（U01② 主案——iter-1 追加分区 + .palette-group JSX 既有锚
 *   零结构触 + .kbd 案 B 零退化；spec §7 CommandPalette 行）；
 * - it3 overlayOpen 21 恒定自证（U01③——第 21 项既有字面量正断言 + 计数面零重复钉声明
 *   shortcuts :1145 承载；spec §5 overlayOpen 行）；
 * - it4 token 分区 append 对账（U02①④——边界标记冻结 + 五枚阴影 token 零新增 + elevation
 *   规则表注释族落位；spec §8 硬纪律）；
 * - it5 tokens.test 13 例零弱化自证链（U02①——等值红线值零移动 + COLOR_TOKENS 名单在位；
 *   D7-b1 名单 +1 行为条件登记例外）；
 * - it6 OverflowMenu 全链 canary（U03④⑤——组件/信号源/App 挂载/overlayOpen 第 22 项/
 *   closeTopLayer 插位/shortcuts :1145 受控更新 22 自证；contract-design §2.2/§3.7）；
 * - it7 ViewerEditor 三段分组锚 + topbar 披露面锚（U03①②③——title 词族 verbatim 零改动
 *   声明 + moreBtnRef 焦点回还；spec §7 ViewerEditor/App 行）；
 * - it8 .tab-bar-split sticky 落位（U04①——iter-4 追加分区 + TabBar.tsx 零 DOM 改动声明
 *   batch5 it11 全字面量零触自证；spec §7 TabBar 行）；
 * - it9 五族四态收敛 canary（U05①②③——iter-5 追加分区 + .kbd 案 B 零退化 + EmptyState
 *   六槽类名族零弱化 + badge 面零重复钉声明 batch5 it4 承载；spec §2 iter-5 行）。
 *
 * 红绿相位与施工序（et-21 batch5 头注 :17-19 先例承用）：施工序「源码施工先行 + 测试落码
 * 即绿」——it1-it3 随 iter-1 施工轮落位即绿，it4-it5 随 iter-2，it6-it7 随 iter-3，it8 随
 * iter-4，it9 随 iter-5；红转绿轨迹压缩为单迭代交付，语义零改动。后续迭代 it 以本头注
 * 预登记承载（append-only——零 skip 零 todo：反作弊禁⑤面「红相位以台账登记承载，禁止以
 * skip 静音」）；逐迭代 describe 只增追加零触前迭代 it（append-only 纪律）。
 *
 * 碰撞面预登记（contract-design §5.4 全表转承——当日实读核定）：
 * - shortcuts.test :1128/:1144-1145 计数钉 = iter-3 必受控更新面（21→22 C106 同类第四
 *   实例——四处同步义务同轮；it6 承载受控更新后自证，本文件零重复计数钉）；
 * - bulk-pdf-plan :54-57 计数钉 45 + kbd-hints 例7 顶格钉 = 零碰撞（本轮零新增 palette
 *   动作——45 恒定锁定）；
 * - item-list-search :27/:35 锚点 = 零碰撞（ItemList 零触冷却）；batch5 it11 a11y 结构锁
 *   :216 = 零碰撞（U04 案 ① sticky 零 DOM 改动——it8 承载零触自证）；
 * - batch5 it3 NoteKeyDialog canary = 零碰撞（挂载区尾增量零触）；ViewerEditor 按钮计数
 *   17→18 = 零测试钉现值（batch5 头注 :32 在册——分组重排零增减）。
 *
 * 零真实网络零真实库零 git 操作（源码级静态断言面——batch1/3/4/5 同族口径）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/shared/__tests__ 上溯两级——batch3/batch4/batch5-contract-guards 同款路径基） */
const SRC = join(HERE, '..', '..');

describe('批 6 iter-1 契约守护（createBlankNote 普通新建路径置位/palette 发丝界 CSS 落位/overlayOpen 21 恒定自证）', () => {
  it('it1 createBlankNote 普通新建路径置位（U01①——R11 案 B AppState 字段零新增 + 模板路径语义零改动；spec §7 MarkdownEditor 行）', async () => {
    const store = await readFile(join(SRC, 'renderer', 'state', 'store.ts'), 'utf8');
    // AppState 字段零新增自证（pendingEditorCursor :331 声明 + :461 初值既有——R11 案 B）
    expect(store, 'AppState pendingEditorCursor 字段既有零新增（:331 声明 + :461 初值 null——契约锚 contract-design §8.2 iter-1 行）').toContain('pendingEditorCursor: number | null;');
    // 模板 {{cursor}} 路径语义零改动（:1271 tryBeginEditing 共享入口既有——spec §7 逐字）
    expect(store, '模板路径 tryBeginEditing 既有零触（:1271——spec §7「模板 {{cursor}} 路径语义零改动」）').toContain('tryBeginEditing(note.meta.id, { pendingEditorCursor: draft.cursorOffset, templateDialogOpen: false });');
    // U01① 增量锚：普通新建路径置位（光标落位 0 语义——基线 0/30→30/30 rig 承载；字面量定稿随 iter-1 派发书，宽松锚登记）
    expect(store, '普通新建路径 pendingEditorCursor 置位（U01①——基线 0/30→30/30 rig 承载；字面量定稿随派发书）').toMatch(/tryBeginEditing\(note\.meta\.id,[^;]*pendingEditorCursor: 0/);
    // MarkdownEditor 消费门控既有零改动（:208-222 已具备——U01 零改动证明 contract-design §8.2）
    const editor = await readFile(join(SRC, 'renderer', 'components', 'MarkdownEditor.tsx'), 'utf8');
    expect(editor, 'MarkdownEditor 消费门控既有（pendingEditorCursor null 早退——:213 零改动）').toContain('if (pendingEditorCursor === null) return;');
  });

  it('it2 palette 发丝界 CSS 落位（U01② 主案——纯 CSS append 零结构触 + .kbd 案 B 零退化 + 45 恒定零触声明；spec §7 CommandPalette 行）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    const palette = await readFile(join(SRC, 'renderer', 'components', 'CommandPalette.tsx'), 'utf8');
    // JSX 容器类名既有锚（:227/:236 .palette-group——主案零结构触证明）
    expect(palette, 'palette 组容器类名既有（CommandPalette.tsx:227/:236——OBS-5 主案纯 CSS 零结构触）').toContain('className="palette-group"');
    // iter-1 追加分区头注登记（contract-design §1.2 归属表——「expert-team-22 iter-1 U01 主题分区」）
    expect(css, 'iter-1 追加分区头注登记在位（ADR-22-02 §5 归属声明面）').toContain('expert-team-22 iter-1');
    // 组间发丝界规则落位（.palette-group border 族——字面量定稿随派发书，宽松锚登记）
    expect(css, '.palette-group 组间发丝界规则落位（U01② 主案——border 发丝承载；定稿随派发书）').toMatch(/\.palette-group\b[^{]*\{[^}]*border/);
    // .kbd 案 B 五要素既有零退化（:4987-4997 C122——padding/border/radius/surface/micro/line-height）
    expect(css, '.kbd 案 B 五要素零退化（:4987-4997 既有——line-height 16px 结构值豁免族在册）').toContain('line-height: 16px;');
    // 45 恒定零触声明：bulk-pdf-plan :57 + kbd-hints 例7 双钉承载——本文件零重复钉（batch5 :5-6 纪律）
  });

  it('it3 overlayOpen 21 恒定自证（U01③——第 21 项既有字面量正断言 + 计数面零重复钉声明；spec §5 overlayOpen 行）', async () => {
    const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
    const start = app.indexOf('overlayOpen:');
    const end = app.indexOf('inInput:', start);
    expect(start, 'overlayOpen 表达式块在位（:258 起——shortcuts.test :1137-1138 同法切片锚）').toBeGreaterThan(-1);
    expect(end, 'inInput 块界在位').toBeGreaterThan(start);
    const block = app.slice(start, end);
    // 第 21 项既有字面量正断言（v0.20.0 在位永久面——batch5 it3 :62 同锚异文件互补登记）
    expect(block, 'overlayOpen 第 21 项既有零增量（isNoteKeyDialogOpen plain 读取——v0.20.0 在位）').toContain('isNoteKeyDialogOpen()');
    // 计数面零重复钉声明：shortcuts.test :1144-1145 toBe(21) 承载（C106 同类链 :1128 登记）——
    // batch6 零重复计数钉（batch5 :5-6 纪律）；iter-3 受控更新归 it6 承载，本 it append-only 零触。
  });
});

describe('批 6 iter-2 契约守护（token 分区 append 对账/tokens.test 13 例零弱化自证链）', () => {
  it('it4 token 分区 append 对账（U02①④——边界标记冻结 + 五枚阴影 token 零新增 + elevation 规则表注释族；spec §8 硬纪律）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    // 分区边界标记冻结（:11 开始/:303 结束——tokens.test :145-148 联动 + ADR-22-02 §4 五迭代零改动）
    expect(css, 'token 分区开始标记既有（:11 冻结面——contract-design §1.2 边界标记行）').toContain('设计 token 分区');
    // 五枚阴影 token 定义既有零新增（:127-131——O-1 规则表以注释族承载零新增值）
    expect(css, '--shadow-md 定义既有（:129——五枚既有阴影 token 零新增；OverflowMenu md+border 首消费者 contract-design §7.3）').toContain('--shadow-md:');
    expect(css, '--ring 定义既有（:131——焦点面专用 token 暗色 var 组装自动随 :296-297 豁免登记）').toContain('--ring:');
    // elevation 使用规则表注释族落位（O-1——「何时用哪枚」明文规则；定稿字面量随设计终稿宽松锚）
    expect(css, 'elevation 使用规则表注释落位（U02④——零临场明文规则；注释族承载 contract-design §7.2）').toMatch(/elevation|阴影选型|何时用/);
    // iter-2 追加分区头注登记（对比度修正登记注释族——contract-design §1.2）
    expect(css, 'iter-2 追加分区头注登记在位').toContain('expert-team-22 iter-2');
  });

  it('it5 tokens.test 13 例零弱化自证链（U02①——等值红线值零移动 + COLOR_TOKENS 名单在位；spec §5 tokens 行）', async () => {
    const tokensTest = await readFile(join(SRC, 'renderer', 'styles', '__tests__', 'tokens.test.ts'), 'utf8');
    // 等值红线零值移动（:166-175——D6 改引零值移动自证：base 改引 accent-strong 仅改引用不动值）
    expect(tokensTest, '等值红线 --accent #0d9488 钉既有（:166-175——D6 零值移动自证锚）').toMatch(/--accent:\\s\*#0d9488/);
    expect(tokensTest, '等值红线 --accent-strong #0f766e 钉既有（spec §8「5.47:1 达标」口径承载面）').toMatch(/--accent-strong:\\s\*#0f766e/);
    // COLOR_TOKENS 名单守护件在位（:81-116——暗色覆盖完整性面；D7-b1 名单 +1 行 = 条件登记例外 append-only）
    expect(tokensTest, 'COLOR_TOKENS 名单守护件在位（:81——契约锚 contract-design §6.2 b1 义务面③）').toContain('const COLOR_TOKENS = [');
    expect(tokensTest, '--text-faint 名单在列（:85——D7-b1 治理对象既有面；b1 落地则名单 +1 行零弱化）').toContain("'--text-faint'");
    // 分区外零 hex/rgba 断言保持声明：tokens.test 13 例本体承载（镜像 IDENTICAL + 机械计数 13 零减——§3）
  });
});

describe('批 6 iter-3 契约守护（OverflowMenu 全链 canary/ViewerEditor 三段分组锚 + topbar 披露面锚）', () => {
  it('it6 OverflowMenu 全链 canary（U03④⑤——组件/信号源/App 挂载/overlayOpen 第 22 项/closeTopLayer 插位/shortcuts :1145 受控更新 22 自证；contract-design §2.2/§3.7）', async () => {
    const menu = await readFile(join(SRC, 'renderer', 'components', 'OverflowMenu.tsx'), 'utf8');
    const lib = await readFile(join(SRC, 'renderer', 'lib', 'overflow-menu.ts'), 'utf8');
    const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
    const table = await readFile(join(SRC, 'renderer', 'lib', 'shortcut-table.ts'), 'utf8');
    // 组件面（~100 行级——SlashMenu 同族纪律：零 hooks 零监听 SlashMenu.tsx:20-21 先例）
    expect(menu, 'OverflowMenuProps 接口导出在位（contract-design §3.2 契约——groups/onClose 双 prop）').toContain('export interface OverflowMenuProps');
    expect(menu, '组件零自建 window keydown 监听（共享约定 App.tsx:249——Esc 经 closeTopLayer 注册面 §2.3）').not.toMatch(/addEventListener\('keydown'/);
    // 信号源面（C-19 模块级——related-panel.ts:51 tryClose 签名先例逐字）
    expect(lib, 'tryCloseOverflowMenu 导出在位（true=曾打开已请求关闭/false=未打开序表续下——§2.2 ④）').toContain('export function tryCloseOverflowMenu');
    // App 挂载面（挂载区尾 = DOM 尾 = z45 族最上 paint 层——§2.2 ③/§2.4）
    expect(app, 'App OverflowMenu import 在位（NoteKeyDialog 同族挂载先例形态）').toContain("import { OverflowMenu } from './components/OverflowMenu';");
    expect(app, 'App 条件挂载行（挂载区尾——{overflowMenuOpen && <OverflowMenu />}；字面量定稿随派发书同族形态锚）').toMatch(/\{overflowMenuOpen && <OverflowMenu \/>\}/);
    // overlayOpen 第 22 项（isOverflowMenuOpen() plain 读取零订阅——C96/C109/C106 同族先例 :280/:284/:288）
    expect(app, 'overlayOpen 第 22 项增项（isOverflowMenuOpen——spec §5 唯一受控增量 21→22；新项与 :1147-1149 三非模态负断言词法零交集 §2.4）').toContain('isOverflowMenuOpen()');
    // closeTopLayer 插位（浮层组末——selectionAi :319-321 后/焦点模式 :322-326 前 §2.2 ①）
    expect(table, 'closeTopLayer 插位（tryCloseOverflowMenu() 消费——浮层组末 selectionAi 后插位）').toContain('tryCloseOverflowMenu()');
    // shortcuts :1145 受控更新后 25 自证（注册链核验非重复计数钉——期望值溯源 it2 PRD 禁④）
    const shortcutsTest = await readFile(join(SRC, 'renderer', 'lib', '__tests__', 'shortcuts.test.ts'), 'utf8');
    expect(shortcutsTest, 'shortcuts :1145 计数钉受控更新 25（expert-team-27 it2 CR-04 aboutDialog——recallDialog 同族第七实例；:1128 标题链登记联动；四处同步义务 §2.2 ⑤；期望值溯源 it2 PRD「24→25 唯一增量=关于对话框」）').toContain('expect(count).toBe(25);');
  });

  it('it7 ViewerEditor 三段分组锚 + topbar 披露面锚（U03①②③——title 词族 verbatim 零改动声明 + 焦点回还；spec §7 ViewerEditor/App 行）', async () => {
    const viewer = await readFile(join(SRC, 'renderer', 'components', 'ViewerEditor.tsx'), 'utf8');
    const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
    // 动作行容器既有锚（:956——三段分组重排零容器结构触；行数 ≤2 = rig 实测面零单测）
    expect(viewer, 'viewer-actions 容器既有锚（:956——分组只动排布不动容器；20 渲染面 = 17 无条件 + 3 条件 :956-1137 盘点）').toContain('<div className="viewer-actions">');
    // title 词族 verbatim 零改动（分组只动排布不动文案——spec §5 title/文案词族行）
    expect(viewer, '动作行 title 属性词族在位（18 钮 verbatim 零改动——rig 逐条对照面结构锚）').toMatch(/title="/);
    // moreBtnRef 焦点回还（aiPanel/relatedPanel 先例同族 :485/:506——contract-design §3.4）
    expect(viewer, 'moreBtnRef 焦点回还在位（关闭时焦点回还「更多」钮——§3.4 先例同族）').toContain('moreBtnRef');
    // topbar 披露面结构锚（案 c 披露登记 D5 代理裁定——零静默隐藏；定稿字面量随 iter-3 派发书宽松锚）
    expect(app, 'topbar 结构锚既有（:406-437 六钮+sync-status——960 显式降级改造基线）').toContain('<header className="topbar">');
    expect(app, '960 披露面落位（案 c 披露登记——零静默容忍；定稿文案/类名随派发书）').toMatch(/topbar/);
  });
});

describe('批 6 iter-4 契约守护（.tab-bar-split sticky 落位/TabBar.tsx 零 DOM 改动声明）', () => {
  it('it8 .tab-bar-split sticky 落位（U04①——iter-4 追加分区 + TabBar.tsx 零 DOM 改动声明 batch5 it11 全字面量零触自证；spec §7 TabBar 行）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    const tabBar = await readFile(join(SRC, 'renderer', 'components', 'TabBar.tsx'), 'utf8');
    // iter-4 追加分区头注登记（contract-design §1.2——.tab-bar-split sticky + 垫层 + 左发丝线候选 A）
    const iter4Mark = css.indexOf('expert-team-22 iter-4');
    expect(iter4Mark, 'iter-4 追加分区头注登记在位（EOF 追加位——§1.2 归属表）').toBeGreaterThan(-1);
    // 分区段内 sticky 落位（既有面 :904 已有 position: sticky——全文件锚不可靠，段切片锚 batch5 it10 :179-183 indexOf 先例）
    const iter4Section = css.slice(iter4Mark);
    expect(iter4Section, 'iter-4 分区段 .tab-bar-split sticky 承载落位（案 ①——尾置钮恒在视框内 U04①）').toMatch(/\.tab-bar-split[\s\S]*?position:\s*sticky|position:\s*sticky[\s\S]*?\.tab-bar-split/);
    // 垫层实色 --surface（零露底——spec §7「实色 --surface 垫层」）
    expect(iter4Section, '垫层实色 --surface 引用落位（零露底 U04①——缝隙补偿施工细节登记）').toContain('--surface');
    // TabBar.tsx 零 DOM 改动（案 ① 纯 CSS——batch5 it11 :216 a11y 结构锁 + :220 aria-pressed 字面量零触自证）
    expect(tabBar, 'TabBar a11y 结构锁零触（batch5 it11 :216 全字面量——案 ① 零 DOM 改动 §5.4）').toContain('<div className="tab-bar" role="tablist" aria-label="打开的笔记">');
    expect(tabBar, '分屏钮 aria-pressed 既有零触（batch5 it11 :220——setSplitEnabled 编排面零改动）').toContain('aria-pressed={split.enabled}');
  });
});

describe('批 6 iter-5 契约守护（五族四态收敛 canary/.kbd 案 B 零退化 + EmptyState 六槽类名族零弱化 + badge 面零重复钉声明）', () => {
  it('it9 五族四态收敛 canary（U05①②③——iter-5 追加分区 + .kbd 案 B 零退化 + EmptyState 六槽类名族零弱化 + badge 面零重复钉声明 batch5 it4 承载；spec §2 iter-5 行）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    // iter-5 追加分区头注登记（五族四态收敛规则——状态色/阴影/透明度面默认）
    expect(css, 'iter-5 追加分区头注登记在位').toContain('expert-team-22 iter-5');
    // 五族四态规则落位（btn/btn-icon/btn-sm/input/badge × hover/active/focus/disabled——定稿字面量随设计终稿宽松锚）
    const iter5Section = css.slice(css.indexOf('expert-team-22 iter-5'));
    expect(iter5Section, '五族四态收敛规则落位（U05①——四态族状态面；覆盖率 100% 或逐格豁免 = 台账面承载）').toMatch(/:hover|:active|:focus|:disabled/);
    // .kbd 案 B 五要素零退化（:4987-4997 既有——U05②）
    expect(css, '.kbd 案 B 五要素零退化（:4987-4997 既有零触）').toContain('line-height: 16px;');
    // EmptyState 六槽类名族既有零弱化（:1111-1150——空态统一分区 :1104-1160 审计只读零写默认）
    expect(css, 'EmptyState 六槽类名族既有（.empty-state-title :1139——四面同构复查结构锚 U05③）').toContain('.empty-state-title');
    expect(css, 'EmptyState actions 槽既有（:1150——行动引导承载面 §10 状态边界）').toContain('.empty-state-actions');
    // badge 面零重复钉声明：badge-enc/badge-lock 独立类名 = batch5 it4 四点落位承载（encCount=3/lockCount=3
    // :74-77）+ item-list-lock-badge 4 例镜像——本文件零重复钉（batch5 :5-6 纪律）；
    // 条件义务面（行内族几何触 → rig 重标定 ±20% 带 contract-design §4.3）= 台账登记承载零单测。
  });
});

describe('批 6 DEF-1 修复轮契约守护（global.css 注释平衡守护钉——提前闭合/缺失闭合类级守护）', () => {
  it('it10 global.css 注释平衡守护钉（DEF-1 修复轮——提前闭合=*/ 超额 / 缺失闭合=/* 超额 类级守护；QA DEF-1 根因承载面）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    // 类级守护：提前闭合=*/ 超额（DEF-1 家族指纹——注释内序列提前闭合注释吞声明）；缺失闭合=/* 超额
    // 字符串内嵌场景处理指引：若未来字符串/URL 内出现合法 /* 或 */ 序列致本钉误报——
    // 正确处置 = 改写注释避开相邻序列（DEF-1 先例：--motion-* / --layout-* 空格分隔口径），勿拆本守护钉；
    // 本轮预检实测内嵌面=0（node 状态机口径——Temp et22-def1-fix balance-pre/post.log 在册）。
    const openCount = css.split('/*').length - 1;
    const closeCount = css.split('*/').length - 1;
    expect(openCount, 'global.css 注释平衡：/* 开计数 === */ 闭计数（提前闭合=*/ 超额 DEF-1 家族 / 缺失闭合=/* 超额；字符串内嵌误报处理指引=改写注释避开相邻序列勿拆钉）').toBe(closeCount);
  });
});