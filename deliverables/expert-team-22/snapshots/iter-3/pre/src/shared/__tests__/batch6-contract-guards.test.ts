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