/**
 * 批 7 批次级契约守护（v0.27.0→v0.29.0 expert-team-23 高级感 + 可用性 UI 迭代专项——「批 7」= 三迭代
 * 逐迭代守护体系；batch1/3/4/5/6-contract-guards 先例族体例承用：源码级 readFile + 专指正则
 * 零 TS2339 噪声；D 档。batch6 冻结 it1-it10 零触（DEF-1 it10 :199-209 全局钉承载面保留——断言
 * :208 openCount===closeCount 今日实读在位；守护文件单写者纪律 ADR-23-02 §7 同构：写者随迭代
 * 切换 iter-1 it1-it3 → iter-2 it4-it5 → iter-3 it6-it7，逐迭代 describe 只增追加零触前迭代 it）。
 *
 * 职责（spec §9 验收 EARS 为测试唯一依据 + test-ledger §2.1-§2.3 pin 设计定稿面——施工方按台账
 * 落码零自改断言权；只钉「本轮增量面」——palette 45/overlayOpen 22/IPC 93/版本常量三枚/图标
 * 30 名/快捷键 131 例/tokens 13 例/注释平衡已由 batch4/bulk-pdf-plan/shortcuts/batch6/
 * icon-governance/tokens.test 钉死，本文件零重复钉（batch5 :5-6 纪律承用））：
 * - it1 键盘语义承载四面 canary（U01①②③④——三件套字面量轨 1（OQ2 终裁双层分工：role="button" +
 *   tabIndex={0} + onKeyDown）+ 行为锚零变化断言族（onClick :87/:144/:105/:58 逐字保留 +
 *   stopPropagation :94/:65 逐字 + jumpTo/selectEntry/store.set 字面量在位）+ span 零 onClick
 *   互斥登记；口径差披露 = contract-design §2.2「三承载面」（三文件面）vs DESIGN §1.2 四承载面
 *   （状态栏两面）——台账以 DESIGN 四承载面为权威细格（test-ledger §2.0 口径差披露行）；
 *   spec §9.2 U01 + DESIGN §1.1/§1.2/§1.7）；
 * - it2 字形三站点 Icon x 落位（U02⑤⑥——三站点段内 Icon x 存在 + 段内 U+00D7 缺席（转义记法
 *   书写防源文件字符混入）+ title/aria-label 逐字在位 + button 容器标签保留零结构触碰 + 同族锚
 *   search-recent-x 全链零触登记；spec §9.2 U02⑤⑥ + DESIGN §1.5 + test-ledger §2.2）；
 * - it3 分区归属 + token 零插入自证（U01U02⑥ 契约面——iter-1 追加分区头注钉 + token 计数钉
 *   行首口径 124/67 两段切片段内计数 + 边界唯一性/DEF-1 零重复钉声明式登记；spec §8 +
 *   test-ledger §2.3）。
 *
 * 红绿相位与施工序（batch6 头注 :29-33 先例逐字承用）：施工序「源码施工先行 + 测试落码即绿」——
 * it1-it3 随 iter-1 施工轮落位即绿，it4-it5 随 iter-2，it6-it7 随 iter-3；红转绿轨迹压缩为
 * 单迭代交付，语义零改动。后续迭代 it 以本头注预登记承载（append-only——零 skip 零 todo：
 * 反作弊禁⑤面「红相位以台账登记承载，禁止以 skip 静音」）：
 * - it4（iter-2）排印台账分区落位（U03①——iter-2 分区头注钉 + 台账词族宽松锚（标题/代码块/
 *   表格/引用/列表五骨架族）+ 台账文档在位 + 双字阶体系映射登记卡/倒挂发现登记卡段落锚；
 *   test-ledger §2.4）；
 * - it5（iter-2）行高四常量零改 + reader 三档补充面（U03②——constants.ts :274-276/:280 四常量
 *   64/108/116/26 精确串 toContain + global.css :205-207 reader 三档字面量在位补充面
 *   （advisory-QA-3）+ ViewerEditor 零触声明；test-ledger §2.5）；
 * - it6（iter-3）动效规则表落位（U04①③——iter-3 头注钉 + 规则表段切片锚 + 动效 token 七枚
 *   计数零新 + :455-460 reduced-motion 锚在位声明；test-ledger §2.6）；
 * - it7（iter-3）遮罩审计台账 + JS 动效面登记（U04②④——审计台账在位 + 18 组件/19 站点枚举
 *   口径登记声明 + OutlinePanel :66-67 matchMedia 既有字面量在位零触声明；test-ledger §2.7）。
 *
 * 碰撞面预登记（test-ledger §2.0/§2.2 + contract-design §2.3——当日实读核定）：
 * - video-task-indicator.test :48-49 逐字钉串（className="status-item status-video-task" /
 *   onClick={() => store.set({ videoSaverOpen: true })}）= 承载面④外层两串零改动面（本轮施工
 *   逐字保留——it1 断言在位）；:111-118 块首正则「.status-video-task 后随花括号」= 派生类名
 *   status-video-task-text 不构成误匹配（-text 后缀不吞——design-tokens §5 硬纪律 5）；
 * - batch5 it10 :179-181 顺序钉（idxSummary < idxDue < idxShortcut）= 承载面③属性增量零移动
 *   锚字符串（store.set({ shortcutHelpOpen: true }) 首现 = onClick 属性行——onKeyDown 增量在其后，
 *   顺序零破坏）；
 * - history-panel.test 行 div 本体未锁（当日实读：diff-row 行/confirm 文案/setDiffMode 复位
 *   ≥2/CSS token 规则——行 div 属性增量零碰撞；contract-design §4.1 披露 5 同族登记）；
 * - icon-governance 20 例 = 30 名锁定零新增（Icon x 既有名 icon-paths-core.ts:117 双线段交叉
 *   路径）+ P0-1 emoji 区段/扩展区扫描面零新增字形（本轮迁移方向 = U+00D7 文本退役——扫描集
 *   零交集）；
 * - tokens.test 13 例 = token 分区零插入（it3 计数钉 = 段切片计数面与 tokens.test 边界守护面
 *   :145-148 异面互补——零重复钉声明见 it3 登记）；
 * - search-syntax.test :413/:501 SearchBar hasOps/emptyResult 逻辑面钉 = 本轮零触（字形面 =
 *   JSX 渲染区，逻辑面零触）；
 * - TabBar 关闭钮同族锚 = batch5 it11 双按钮兄弟结构承载（本文件零重复钉——同族锚声明式登记）。
 *
 * 口径定义登记（advisory-A 锁定——test-ledger §2.3 it3 token 计数钉面）：
 * - token 计数钉 = 行首口径（grep -cE 行首两横杠等价——段切片内正则 /^\s*--/ 多行行首计数）：
 *   :root 124 / 暗色 67（期望值溯源 contract-design §1.4 当日机械复证值——反作弊禁④「期望值
 *   一律溯源契约文档而非实现返回值」）；
 * - 严格声明口径差异面登记：严格声明口径 121/66 = 行首口径减注释续行 3+1 行（:162/:166/:196/
 *   :354-359 族）与数字名 token 7 枚盲区（:117/:190/:210-211/:217-219——正则 [a-zA-Z-] 不含
 *   数字）——双口径同册登记防未来 QA 复算口径混淆；
 * - 两段切片边界定义：:root 段 = token 分区开始标记 →「深色模式 token 覆盖分区」头注行（段内
 *   复现 :12-250 区间——:root 闭括号 :250；暗色头注 :258 续行「--surface 对比度…」不入段，
 *   若以暗色选择器为段尾将吞该行致 125 口径漂移）；暗色段 = '[data-theme="dark"] {' 选择器行
 *   → token 分区结束标记行（段内复现 :259-360 区间）。
 *
 * DEF-1 高危触面注入声明（test-ledger §2.3 施工纪律注入面）：注释平衡全局钉 = batch6 it10
 * :199-209 承载（断言 :208 openCount===closeCount）——本文件零重复钉；每迭代 append 后必过
 * it10 全绿 = 放行判据（ADR-23-02 §5）；追加分区头注与注释文本严禁相邻星号-斜杠序列；通配
 * 记法空格分隔（:243-244 动效/布局通配符空格分隔现行修复面先例——DEF-1 事故 :243 在册）。
 *
 * 零重复钉声明面（batch5 :5-6 纪律——面 6 全表）：palette 45 = bulk-pdf-plan :57 承载 /
 * overlayOpen 22 = shortcuts :1145 承载 / IPC 93 = batch4 :108 承载 / 图标 30 名 =
 * icon-governance 承载 / tokens 13 例 = tokens.test 承载 / 注释平衡 = batch6 it10 承载 /
 * 版本常量三枚 = batch4 承载 / 行高四常量 = constants.ts + virtual-list 16 例承载 / 快捷键
 * 131 例 = shortcuts.test 承载——batch7 全部 it 零重复计数钉。
 *
 * 零真实网络零真实库零 git 操作（源码级静态断言面——batch1/3/4/5/6 同族口径）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/shared/__tests__ 上溯两级——batch3/batch4/batch5/batch6-contract-guards 同款路径基） */
const SRC = join(HERE, '..', '..');

describe('批 7 iter-1 契约守护（键盘语义承载四面 canary/字形三站点 Icon x 落位/分区归属 + token 零插入自证）', () => {
  it('it1 键盘语义承载四面 canary（U01①②③④——三件套轨 1 字面量 + 行为锚零变化断言族；spec §9.2 U01 + DESIGN §1.1/§1.2/§1.7）', async () => {
    const outline = await readFile(join(SRC, 'renderer', 'components', 'OutlinePanel.tsx'), 'utf8');
    const history = await readFile(join(SRC, 'renderer', 'components', 'HistoryPanel.tsx'), 'utf8');
    const status = await readFile(join(SRC, 'renderer', 'components', 'StatusBar.tsx'), 'utf8');

    // ---- 承载面① OutlinePanel span.outline-item-text 升格（DESIGN §1.2 选型理由：div 内已有真 button 折叠钮——div 加 role 构成 ARIA 嵌套；升格文本面 = search-recent-x 先例同构） ----
    const spanAnchor = outline.indexOf('className="outline-item-text"');
    const spanSeg = outline.slice(spanAnchor, outline.indexOf('</span>', spanAnchor));
    expect(spanAnchor, '承载面① 文本面 span 在位（升格承载目标——DESIGN §1.2 承载面①）').toBeGreaterThan(-1);
    // 三件套轨 1 字面量（OQ2 终裁面——DESIGN §1.1 施工级定稿；激活键族 = Enter + Space 原生 button 语义同纪律；Space 处理必须 preventDefault 防页面滚动）
    expect(spanSeg, '三件套轨 1：role="button" 字面量（OQ2 终裁——DESIGN §1.1 定稿面）').toContain('role="button"');
    expect(spanSeg, '三件套轨 1：tabIndex={0} 字面量（Tab 落达——焦点环 = :focus-visible 全局规则 :440-443 自动承载零新 CSS）').toContain('tabIndex={0}');
    expect(spanSeg, '三件套轨 1：onKeyDown 字面量（激活键族 Enter/Space——Space preventDefault 面板/状态栏面防页面滚动）').toContain('onKeyDown');
    // span 零 onClick——鼠标走 div 冒泡 / 键盘走 span 互斥分工零双触发（DESIGN §1.2 承载面①「span 不加 onClick」声明的机械承载）
    expect(spanSeg, 'span 零 onClick——鼠标 div 冒泡/键盘 span 互斥分工（DESIGN §1.2 承载面①）').not.toContain('onClick');
    // 行为锚零变化（EARS ④ 鼠标面零退化）：jumpTo 函数体既有字面量 + div onClick 逐字 + 折叠钮 stopPropagation 逐字
    expect(outline, 'jumpTo 函数体既有在位（:58-69 行为锚零变化——spec §9.2 U01① 等价判定基准面）').toContain('const jumpTo = (key: string): void => {');
    expect(outline, 'jumpTo 激活语义等价锚：rAF + scrollIntoView 既有（:63-67——键盘/鼠标同目标态到达同函数）').toContain("el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });");
    expect(outline, 'div onClick 逐字零改动（:87——鼠标流零退化）').toContain('onClick={() => jumpTo(h.key)}');
    expect(outline, '折叠钮 stopPropagation 逐字零改动（:94——防触发行点击跳转；包装层无 handler 冒泡拓扑零改变）').toContain('e.stopPropagation();');

    // ---- 承载面② HistoryPanel div.history-item 本体（DESIGN §1.2：本体承载最简形态——ARIA 树每行一个 button 节点无嵌套；子元素三 span 全非交互 :146-148 实读注册） ----
    const itemAnchor = history.indexOf('key={entry.file}');
    const itemSeg = history.slice(itemAnchor, history.indexOf('</div>', itemAnchor));
    expect(itemAnchor, '承载面② 行 div 在位（:141-149——DESIGN §1.2 承载面②）').toBeGreaterThan(-1);
    expect(itemSeg, '三件套轨 1（div 本体）：role="button" 字面量').toContain('role="button"');
    expect(itemSeg, '三件套轨 1（div 本体）：tabIndex={0} 字面量').toContain('tabIndex={0}');
    expect(itemSeg, '三件套轨 1（div 本体）：onKeyDown 字面量').toContain('onKeyDown');
    expect(itemSeg, 'selectEntry 激活等价锚：键盘面与鼠标面同函数同参（EARS ② 历史预览选中一致等价判定基准）').toContain('selectEntry(entry.file)');
    // 行为锚零变化（EARS ④）：selectEntry 函数体签名 + onClick 逐字（还原钮/diff 钮独立区零触 = 声明式登记——confirm 文案钉 history-panel.test 承载）
    expect(history, 'selectEntry 函数体既有在位（:96-107 行为锚零变化——spec §9.2 U01②）').toContain('const selectEntry = async (file: string): Promise<void> => {');
    expect(history, '行 div onClick 逐字零改动（:144——鼠标流零退化）').toContain('onClick={() => void selectEntry(entry.file)}');

    // ---- 承载面③ StatusBar span.status-link 本体（DESIGN §1.2：语义取 button 不取 link——浮层开启非页面导航；OBS-9 键盘缺口登记面 :101-102 = 本面施工承载） ----
    const linkAnchor = status.indexOf('className="status-item status-link"');
    const linkSeg = status.slice(linkAnchor, status.indexOf('</span>', linkAnchor));
    expect(linkAnchor, '承载面③ 快捷键 span 在位（:105-107 无子元素仅文本——DESIGN §1.2 承载面③）').toBeGreaterThan(-1);
    expect(linkSeg, '三件套轨 1：role="button" 字面量').toContain('role="button"');
    expect(linkSeg, '三件套轨 1：tabIndex={0} 字面量').toContain('tabIndex={0}');
    expect(linkSeg, '三件套轨 1：onKeyDown 字面量').toContain('onKeyDown');
    // 行为锚零变化（EARS ③④）：store.set 字面量 + onClick 逐字 + title 词族逐字（batch5 it10 顺序钉锚字符串面零移动——首现 = onClick 属性行）
    expect(linkSeg, 'store.set 字面量在位（:105——batch5 it10 顺序钉锚字符串面零移动 idxSummary < idxDue < idxShortcut 顺序零破坏）').toContain('store.set({ shortcutHelpOpen: true })');
    expect(linkSeg, 'onClick 逐字零改动（:105——鼠标流零退化）').toContain('onClick={() => store.set({ shortcutHelpOpen: true })}');
    expect(linkSeg, 'title 双披露词族逐字（:105——功能 + ? 键次级通道；OBS-9 登记面词族零触）').toContain('title="查看键盘快捷键（? 键）"');

    // ---- 承载面④ StatusBar status-video-task 文本包装（DESIGN §1.2：外层有真 button 后代 → 文本包装承载 = 唯一干净面；备选 target guard 案已登记不取） ----
    const wrapAnchor = status.indexOf('className="status-video-task-text"');
    const wrapSeg = status.slice(wrapAnchor, status.indexOf('</span>', wrapAnchor));
    expect(wrapAnchor, '承载面④ 文本包装 span 在位（status-video-task-text 定稿类名——DESIGN §1.2 承载面④）').toBeGreaterThan(-1);
    expect(wrapSeg, '三件套轨 1（包装层）：role="button" 字面量').toContain('role="button"');
    expect(wrapSeg, '三件套轨 1（包装层）：tabIndex={0} 字面量').toContain('tabIndex={0}');
    expect(wrapSeg, '三件套轨 1（包装层）：onKeyDown 字面量').toContain('onKeyDown');
    expect(wrapSeg, '包装层键盘激活 = 外层 onClick 同 store.set 信号（EARS ③ 弹层开启一致等价判定基准）').toContain('store.set({ videoSaverOpen: true })');
    // 外层两串原样零改动断言（video-task-indicator.test :48-49 联动面——今日实读 :48-49 在位）
    expect(status, '外层 className 逐字钉串零改动（video-task-indicator :48 联动——承载面④外层）').toContain('className="status-item status-video-task"');
    expect(status, '外层 onClick 逐字钉串零改动（video-task-indicator :49 联动——承载面④外层）').toContain('onClick={() => store.set({ videoSaverOpen: true })}');
    // 取消钮原生语义零触声明（状态栏两面合并文件面——stopPropagation :65 逐字 + 取消调用面 :66 逐字；文本纯函数面 buildDownloadStatusText/cancelVideoDownload 由 VTI :37/:53 承载零重复钉）
    expect(status, '取消钮 stopPropagation 逐字零触（:65——原生 button 语义面零触声明）').toContain('e.stopPropagation();');
    expect(status, '取消钮 run 调用面逐字零触（:66——取消控制原生语义零触声明）').toContain('void run(() => cancelVideoDownload());');
  });

  it('it2 字形三站点 Icon x 落位（U02⑤⑥——段内 Icon x 存在 + 段内 U+00D7 缺席 + title/aria-label 逐字 + 容器标签保留；spec §9.2 U02 + DESIGN §1.5）', async () => {
    const bar = await readFile(join(SRC, 'renderer', 'components', 'SearchBar.tsx'), 'utf8');
    const tagDialog = await readFile(join(SRC, 'renderer', 'components', 'TagBatchDialog.tsx'), 'utf8');

    // ---- 站点① button.search-clear（button 段 = '<button' 开标签至 '</button>' 闭——容器标签保留断言面；施工注释面在段外——负向扫描先剥注释同纪律） ----
    const clearAnchor = bar.indexOf('className="search-clear"');
    const clearStart = bar.lastIndexOf('<button', clearAnchor);
    const clearSeg = bar.slice(clearStart, bar.indexOf('</button>', clearAnchor) + '</button>'.length);
    expect(clearAnchor, '站点① search-clear button 在位（button 段——DESIGN §1.5 站点①）').toBeGreaterThan(-1);
    expect(clearSeg, '站点① button 容器开标签段内在位（容器标签保留——零结构触碰内部字形通道替换；spec §7 SearchBar 行）').toContain('<button');
    expect(clearSeg, '站点① Icon x sm 落位（recent 单项删除同谱——icon-paths-core.ts:117 既有名 30 名锁定零新增）').toContain('<Icon name="x"');
    expect(clearSeg, '站点① 段内 U+00D7 缺席（文本退役面——转义记法书写防源文件字符混入）').not.toContain('\u00D7');
    expect(clearSeg, '站点① title 逐字在位（「清除搜索」——鼠标流零退化 title 词族面；22px 方形命中区与 absolute 定位面不动）').toContain('title="清除搜索"');

    // ---- 站点② button.search-chip-x（容器 line-height 20px 豁免面不动——16px 图标低于 20px 行高零漂移预期面） ----
    const chipXAnchor = bar.indexOf('className="search-chip-x"');
    const chipXStart = bar.lastIndexOf('<button', chipXAnchor);
    const chipXSeg = bar.slice(chipXStart, bar.indexOf('</button>', chipXAnchor) + '</button>'.length);
    expect(chipXAnchor, '站点② search-chip-x button 在位（button 段——DESIGN §1.5 站点②）').toBeGreaterThan(-1);
    expect(chipXSeg, '站点② button 容器开标签段内在位（容器标签保留——零结构触碰）').toContain('<button');
    expect(chipXSeg, '站点② Icon x sm 落位（同站点①族——三站点迁移后五面同族 = glyph 纪律完成态）').toContain('<Icon name="x"');
    expect(chipXSeg, '站点② 段内 U+00D7 缺席（文本退役面——三站点限定口径 advisory-D：MediaPlayer 倍速记法零触碰）').not.toContain('\u00D7');
    expect(chipXSeg, '站点② title 模板字面量逐字在位（「移除条件」——发现性引导面零触）').toContain('title={`移除条件：${chip.label}`}');

    // ---- 站点③ button.bulk-chip-remove（行盒基线漂移风险面——vertical-align:middle 候选 = rig 对照面默认零施工，design-advisory-4 在册） ----
    const removeAnchor = tagDialog.indexOf('className="bulk-chip-remove"');
    const removeStart = tagDialog.lastIndexOf('<button', removeAnchor);
    const removeSeg = tagDialog.slice(removeStart, tagDialog.indexOf('</button>', removeAnchor) + '</button>'.length);
    expect(removeAnchor, '站点③ bulk-chip-remove button 在位（button 段——DESIGN §1.5 站点③；漂移披露 = 台账当日实读 className/aria-label/onClick/span 四锚一行为权威）').toBeGreaterThan(-1);
    expect(removeSeg, '站点③ button 容器开标签段内在位（容器标签保留——零结构触碰；spec §7 TagBatchDialog 行）').toContain('<button');
    expect(removeSeg, '站点③ Icon x sm 落位（与①②同族——五面同族 rig 目检面）').toContain('<Icon name="x"');
    expect(removeSeg, '站点③ 段内 U+00D7 缺席（文本退役面——TagBatchDialog 全文件零残留）').not.toContain('\u00D7');
    expect(removeSeg, '站点③ aria-label 模板字面量逐字在位（「移除标签」——可访问名单通道零改动；advisory-B 双全属性增补候选 = 设计裁定面零代行）').toContain('aria-label={`移除标签 ${tag}`}');
    // Icon import 面在位（站点③施工伴随面——原文件零 Icon import，迁移伴随引入声明）
    expect(tagDialog, 'TagBatchDialog Icon import 在位（站点③迁移伴随面——Icon 组件既有件零新依赖）').toContain("import { Icon } from './Icon';");

    // ---- 同族锚（收敛完成态判据——DESIGN §1.5）：search-recent-x span 形态先例全链零触登记（TabBar 关闭钮 = batch5 it11 承载——本文件零重复钉声明式登记） ----
    const recentXAnchor = bar.indexOf('className="search-recent-x"');
    const recentXSeg = bar.slice(recentXAnchor, bar.indexOf('</span>', recentXAnchor));
    expect(recentXAnchor, '同族锚 search-recent-x 在位（span 形态先例——今日实读全链在位面）').toBeGreaterThan(-1);
    expect(recentXSeg, '同族锚 Icon x 全链零触（三站点迁移后五面同族 = glyph 纪律完成态判据）').toContain('<Icon name="x"');
    expect(recentXSeg, '同族锚 role 面零触（span 形态先例——嵌套 button 无效 HTML 规避面）').toContain('role="button"');
    expect(recentXSeg, '同族锚 aria-label 面零触（「删除」可访问名单通道）').toContain('aria-label={`删除「${q}」`}');
    expect(recentXSeg, '同族锚 stopPropagation 面零触（防触发行点击重搜——x 与「清除记录」点击目标区分）').toContain('e.stopPropagation();');
  });

  it('it3 分区归属 + token 零插入自证（U01U02⑥ 契约面——iter-1 头注钉 + token 计数钉行首口径 124/67；spec §8 + test-ledger §2.3）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');

    // iter-1 追加分区头注钉（batch6 :75-76 头注钉先例逐字同构——contract-design §1.2 归属表 iter-1 行 + §1.3 头注四要素格式先例）
    expect(css, 'iter-1 追加分区头注登记在位（EOF 追加位 :5612 起——contract-design §1.2 归属表；上一迭代分区零触）').toContain('expert-team-23 iter-1');

    // token 计数钉（口径锁定 advisory-A 已裁——期望值 124/67 溯源 contract-design §1.4 当日机械复证值，契约文档口径非实现返回值——禁④）
    // 两段切片边界定义（头注口径登记面）：:root 段 = token 分区开始标记 →「深色模式 token 覆盖分区」
    // 头注行（复现 :12-250 区间——:root 闭括号 :250；暗色头注 :258 续行「--surface 对比度…」不入段，
    // 若以暗色选择器为段尾将吞该行致 125 口径漂移）；暗色段 = 暗色选择器行 → token 分区结束标记行
    // （复现 :259-360 区间）。行首口径 = 段内正则 /^\s*--/ 多行行首计数（grep -cE 等价——架构 §1.1 机械口径）。
    const lines = css.split('\n');
    const countLineHead = (seg: string[]): number => seg.filter((l) => /^\s*--/.test(l)).length;
    const iRoot = lines.findIndex((l) => l.includes(':root {'));
    const iDarkNote = lines.findIndex((l) => l.includes('深色模式 token 覆盖分区'));
    const iDark = lines.findIndex((l) => l.includes('[data-theme="dark"] {'));
    const iEnd = lines.findIndex((l) => l.includes('/* ==================== token 分区结束 ==================== */'));
    expect(iRoot, ':root 块首行在位（token 分区 :12-250——边界标记 :11 冻结面）').toBeGreaterThan(-1);
    expect(iDarkNote, '暗色头注边界行在位（:252——:root 段尾边界锚；:258 续行陷阱规避面）').toBeGreaterThan(iRoot);
    expect(iDark, '暗色选择器行在位（:259——暗色覆盖分区 :259-360 段首锚）').toBeGreaterThan(iDarkNote);
    expect(iEnd, 'token 分区结束标记行在位（:361——边界标记冻结面；tokens.test :145-148 唯一性守护联动）').toBeGreaterThan(iDark);
    expect(countLineHead(lines.slice(iRoot + 1, iDarkNote)), 'token 计数钉 :root 段行首口径 124（段切片段内计数——零插入语义 = 只增不减纪律承载面；token 分区 :12-250 全程零插入 spec §8）').toBe(124);
    expect(countLineHead(lines.slice(iDark, iEnd)), 'token 计数钉暗色段行首口径 67（段切片段内计数——暗色覆盖分区 :259-360 零触发登记）').toBe(67);

    // 边界唯一性零重复钉声明：tokens.test.ts:145-148（split(SECTION_START/END) toHaveLength(2)——今日实读在位）
    // 承载——batch7 零断言（声明式登记——边界守护件承载；contract-design §2.3 面 4/面 6 + batch5 :5-6 零重复钉纪律）。
    // DEF-1 零重复钉声明：batch6 it10 :199-209（断言 :208 openCount===closeCount）承载全局注释平衡钉——
    // 本 it 零断言（头注 DEF-1 高危触面注入声明面登记；每迭代 append 后必过 it10 全绿 = 放行判据——ADR-23-02 §5）。
  });
});