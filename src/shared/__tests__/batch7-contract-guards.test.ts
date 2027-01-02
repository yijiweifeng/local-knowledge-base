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

  it('it3 分区归属 + token 零插入自证（U01U02⑥ 契约面——iter-1 头注钉 + token 计数钉行首口径 128/68（expert-team-25 it4 受控登记 +3：--layout-reader-width-compact/-wide + --tw-dim-opacity，:root 段内新增合法 C18/C19 先例；expert-team-28 iter-1 CR-28 受控登记 +1/+1：--badge-lock-fg 两段各一；batch7 零插入语义系该批承诺不延及后续迭代）；spec §8 + test-ledger §2.3）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');

    // iter-1 追加分区头注钉（batch6 :75-76 头注钉先例逐字同构——contract-design §1.2 归属表 iter-1 行 + §1.3 头注四要素格式先例）
    expect(css, 'iter-1 追加分区头注登记在位（EOF 追加位 :5612 起——contract-design §1.2 归属表；上一迭代分区零触）').toContain('expert-team-23 iter-1');

    // token 计数钉（口径锁定 advisory-A 已裁——期望值 124/67 溯源 contract-design §1.4 当日机械复证值，契约文档口径非实现返回值——禁④；
    // expert-team-25 it4 受控更新 124→127：:root 段内新增三 token（行宽两端点 + 打字机淡出透明度），登记链同上）
    // expert-team-28 iter-1 CR-28 受控更新 127→128 / 67→68：--badge-lock-fg 两段各新增一行（:root + dark 覆盖），
    // 修复 badge-lock 对比度；dark 段零值移动仅新增覆盖行，登记链同上）
    // expert-team-28 iter-2 CR-17 受控更新 128→129：:root 段内新增一行 --layout-list-width-compact（布局族结构 token，暗色豁免同族先例）
    // expert-team-29 iter-1 CR-25 受控更新 129→131 / 68→70：:root 与 dark 段各新增两行 --skeleton-bg/--skeleton-shimmer（骨架屏结构 token）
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
    expect(countLineHead(lines.slice(iRoot + 1, iDarkNote)), 'token 计数钉 :root 段行首口径 131（段切片段内计数——只增不减纪律承载面；batch7 零插入语义系该批承诺，expert-team-25 it4 受控 +3 行宽端点×2 + 打字机透明度×1，expert-team-28 iter-1 CR-28 受控 +1 --badge-lock-fg，iter-2 CR-17 受控 +1 --layout-list-width-compact，expert-team-29 iter-1 CR-25 受控 +2 --skeleton-bg/--skeleton-shimmer 登记在册）').toBe(131);
    expect(countLineHead(lines.slice(iDark, iEnd)), 'token 计数钉暗色段行首口径 70（段切片段内计数——暗色覆盖分区；expert-team-28 iter-1 CR-28 受控 +1 --badge-lock-fg，expert-team-29 iter-1 CR-25 受控 +2 --skeleton-bg/--skeleton-shimmer 覆盖行登记在册）').toBe(70);

    // 边界唯一性零重复钉声明：tokens.test.ts:145-148（split(SECTION_START/END) toHaveLength(2)——今日实读在位）
    // 承载——batch7 零断言（声明式登记——边界守护件承载；contract-design §2.3 面 4/面 6 + batch5 :5-6 零重复钉纪律）。
    // DEF-1 零重复钉声明：batch6 it10 :199-209（断言 :208 openCount===closeCount）承载全局注释平衡钉——
    // 本 it 零断言（头注 DEF-1 高危触面注入声明面登记；每迭代 append 后必过 it10 全绿 = 放行判据——ADR-23-02 §5）。
  });
});

describe('批 7 iter-2 契约守护（排印台账分区落位/ViewerEditor 零触 + 常数零改自证）', () => {
  it('it4 排印台账分区落位（U03①——iter-2 分区头注钉 + 台账词族锚 + 台账文档在位 + 登记卡段落锚；spec §9.2 U03① + DESIGN §2.1/§2.2）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');

    // ---- iter-2 追加分区头注钉（batch6 :109 iter-2 先例逐字同构——contract-design §1.2 归属表 iter-2 行；链第二件，iter-1 分区 :5612-5647 之后 EOF 追加） ----
    const iter2Mark = css.indexOf('expert-team-23 iter-2');
    expect(iter2Mark, 'iter-2 追加分区头注登记在位（EOF 追加位 :5648 起——contract-design §1.2 归属表；上一迭代分区零触 + 边界标记冻结声明承载）').toBeGreaterThan(-1);

    // ---- 台账注释族词族锚（段切片——batch6 it8 :167-171 indexOf 切片先例逐字承用：防既有面全文件锚污染假绿；行集定义 = DESIGN §2.1 定稿依据，字面量 = 行族标签词族宽松锚 batch6 :63-64 先例） ----
    const iter2Section = css.slice(iter2Mark);
    // 行集五骨架族（spec §7 iter-2 行措辞「h1-h6/代码块/表格/引用/列表」——DESIGN §2.1 行集表定稿锚：标题族 :1315-1345 / 代码块族 :1454-1479 / 表格族 :1498-1514 / 引用族 :1481-1496 / 列表族 :1352-1360）
    expect(iter2Section, '标题族台账行落位（h1-h6 字阶与间距节奏——DESIGN §2.1 行集五骨架族之一；每行引既有 token 或豁免登记零临场选型）').toMatch(/标题族/);
    expect(iter2Section, '代码块族台账行落位（pre/inline code/pre code 三面——:1454-1479 实读锚族）').toMatch(/代码块族/);
    expect(iter2Section, '表格族台账行落位（table/th-td——:1498-1514 实读锚族；7px 豁免三段式登记面）').toMatch(/表格族/);
    expect(iter2Section, '引用族台账行落位（blockquote——:1481-1496 实读锚族；侧条纹辨析登记 = 引用语义惯例族）').toMatch(/引用族/);
    expect(iter2Section, '列表族台账行落位（ul-ol-li——:1352-1360 实读锚族；组内紧原则节奏面）').toMatch(/列表族/);
    // 补面族宽松锚（覆盖率 100% 验收补面——DESIGN §2.1 行集全量：段落/分隔/媒体/链接/本体/viewer/强调）
    expect(iter2Section, '补面族台账行落位（段落/分隔/媒体/链接/本体/viewer/强调——DESIGN §2.1 行集全量补面；覆盖率 100% 或逐格豁免验收面）').toMatch(/段落族[\s\S]*分隔族[\s\S]*媒体族[\s\S]*链接族/);
    // 倒挂发现登记 + B1 候选（分区内登记面——台账文档段落锚双承载之 CSS 侧）
    expect(iter2Section, '层级倒挂发现登记在位（viewer-title 22px vs 正文 h1 23.1/24.75/26.4px——DESIGN §2.2 登记卡；B1 候选默认零几何 rig 实证驱动）').toContain('倒挂');
    expect(iter2Section, 'B1 候选登记在位（h1 1.65em → 1.45em 收敛候选——几何参数触 = 停该面 + 登记 + 上报 [H-1] 纪律注入面）').toContain('B1');
    // 台账文档指针在位（全量面 = audit-iter2.md——本 it 文档读取断言于下段）
    expect(iter2Section, '台账全量面指针登记在位（audit-iter2.md——deliverables 文档面承载 17 行 × 八列全格对账；contract-design §2.3 面 5 台账文档面）').toContain('audit-iter2.md');

    // ---- 台账文档在位 + 关键段落锚（deliverables 面——test-ledger §2.0 路径基注册：join(SRC, ..) = 仓根上溯一级；vitest 运行 cwd = 仓根） ----
    const ledger = await readFile(join(SRC, '..', 'deliverables', 'expert-team-23', 'docs', 'audit-iter2.md'), 'utf8');
    // 双字阶体系映射登记卡（台账纲领导结构——DESIGN §2.2 核心发现：界面侧绝对档十档 :182-190 × 阅读侧相对制 reader 三档链 :205-207；分工原则 = 品类惯例非缺陷面）
    expect(ledger, '双字阶体系映射登记卡在位（台账纲领导结构——DESIGN §2.2/uiux §6.2.1 承接；衔接面 viewer-title ↔ 正文 h1 登记）').toContain('双字阶体系映射');
    // 倒挂发现登记卡（viewer-title 22px :1239 vs 正文 h1 23.1~26.4px :1327-1329——B1 候选在册；期望值溯源 DESIGN §2.2 登记卡定稿面非实现返回值——禁④）
    expect(ledger, '层级倒挂发现登记卡在位（DESIGN §2.2——h1 三档换算全部 ≥ viewer-title 22px 发现登记；默认零改动姿态）').toContain('倒挂发现登记卡');
    expect(ledger, '倒挂数值锚 23.1（h1 1.65em × 14px 档换算——DESIGN §2.2 登记卡数值面）').toContain('23.1');
    expect(ledger, '倒挂数值锚 26.4（h1 1.65em × 16px 档换算——同上）').toContain('26.4');
    expect(ledger, 'viewer-title 22px 衔接面数值锚（--font-size-2xl :1241——界面侧顶档消费面）').toContain('viewer-title 22px');
    expect(ledger, 'B1 候选登记卡在位（1.65em → 1.45em 收敛候选 + rig 三步标定触发条件——spec §9.2 U03① 验收摘要「B1 候选在册」）').toContain('B1');
    // 覆盖率声明承载 = 台账文档自身登记（单测零重复——声明式登记；contract-design §2.3 面 5「覆盖率 100% 或逐格豁免——台账文档承载」）
    // 受保护件镜像零触声明：batch6/tokens.test 等守护件 batch7 零重复钉（头注零重复钉声明面——全 it 承用）。
  });

  it('it5 ViewerEditor 零触 + 常数零改自证（U03②——constants.ts 四常量字面量 + reader 三档补充面 + ViewerEditor 声明式登记；spec §9.2 U03② + test-ledger §2.5）', async () => {
    const constants = await readFile(join(SRC, 'shared', 'constants.ts'), 'utf8');

    // ---- 行高四常量零改（constants.ts :274-276/:280——期望值溯源 contract-design §2.2 it5 行 + spec §5 行高四常量行契约现值 64/108/116/26，非实现返回值——禁④；virtual-list 16 例联动承载零重复钉声明） ----
    expect(constants, '行高常量 COMPACT = 64（constants.ts:274——列表行几何面标定资产；U03 阅读区排印族零触列表行几何）').toContain('= 64;');
    expect(constants, '行高常量 STANDARD = 108（constants.ts:275——同上）').toContain('= 108;');
    expect(constants, '行高常量 LOOSE = 116（constants.ts:276——同上）').toContain('= 116;');
    expect(constants, '置顶标题行高常量 = 26（constants.ts:280 VIRTUAL_PIN_TITLE_HEIGHT——同上）').toContain('= 26;');

    // ---- reader 三档常数补充面（advisory-QA-3 已裁——global.css :205-207 三档 token 字面量在位；溯源 spec §9.2 U03②「reader 三档常数（14/15/16）与行高四值零改动」逐字 + DESIGN §2.5 ±20% 标定资产零触红线） ----
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
    expect(css, 'reader 紧凑档 14px 在位（--reader-font-size-compact :206——三档常数零改动承载面）').toContain('--reader-font-size-compact: 14px;');
    expect(css, 'reader 默认档 = --font-size-lg 等值链在位（--reader-font-size :205——默认档 15px 精确等值 :203-205 头注登记在册）').toContain('--reader-font-size: var(--font-size-lg);');
    expect(css, 'reader 宽松档 16px 在位（--reader-font-size-large :207——同上）').toContain('--reader-font-size-large: 16px;');
    expect(css, '默认档基值 15px 在位（--font-size-lg :188——三档 14/15/16 之中间档溯源面；等值红线字号档零移动 tokens.test:166-175 联动）').toContain('--font-size-lg: 15px;');

    // ---- ViewerEditor 零 TSX 触声明（声明式登记承载零脆弱断言——test-ledger §2.5 裁定面；零触判定双根扫描 + mtime/内容指纹自证承载：contract-design §2.2 it5 行 + §3.1 表只读审计面） ----
    // 登记：ViewerEditor.tsx（wc 1478）= iter-2 只读审计面——阅读区 DOM 结构审计零 TSX 触（样式全在 global.css——spec §7 iter-2 行）；
    // 快照镜像 snapshots/iter-2/pre/ViewerEditor.tsx cmp IDENTICAL + mtime-in-window 窗扫描零命中 = 零触判定门禁面承载（iteration-2-notes §2 门禁 5）；
    // 审计发现面（结构与台账不符类）= 登记上报不施工（DESIGN §2.5 只读审计边界）——本轮实读复核零冲突（audit-iter2.md §五承载）。
    // 反作弊禁条自查（it4-it5）：禁① append-only 零前 it 触（it1-it3 零触 + it6-it7 头注预登记零触零 skip 零 todo）；禁② expect 只增
    // （it4 = 16 断言 / it5 = 8 断言——台账 §2.4/§2.5 断言面计数）；禁③ 零 skip 零 todo 零 .only；禁④ 期望值全溯源契约文档
    // （词族锚→DESIGN §2.1 行集定稿；四常量→spec §5 契约现值；三档→spec §9.2 U03② 逐字；登记卡→DESIGN §2.2）+ 裸 any 零 + @ts-* 零；
    // 禁⑤ 框架配置零触（package.json/tsconfig×3/vitest.config/electron.vite.config 零改动——runtime 9 枚红线）。
  });
});

describe('批 7 iter-3 契约守护（动效规则表落位/mask 审计台账 + JS 动效面登记）', () => {
  it('it6 动效规则表落位（U04①③——iter-3 头注钉 + 规则表段切片锚 + 动效 token 七枚计数零新 + :455-460 reduced-motion 锚在位声明；spec §9.2 U04①③ + DESIGN §3.1-§3.3/§3.6 + test-ledger §2.6）', async () => {
    const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');

    // ---- iter-3 追加分区头注钉（batch6 :184 iter-5 先例同构——contract-design §1.2 归属表 iter-3 行；链末件，iter-2 分区 + B1 块之后 EOF 追加 :5758 起） ----
    expect(css, 'iter-3 追加分区头注登记在位（EOF 追加位 :5758——contract-design §1.2 归属表；上一迭代分区零触 + 边界标记冻结声明承载）').toContain('expert-team-23 iter-3');

    // ---- 规则表段切片锚（batch6 it8 :167-171 indexOf 切片先例逐字承用：防既有 :1630 animation 面全文件锚污染假绿——:169 注释「全文件锚不可靠」口径承用） ----
    const iter3Section = css.slice(css.indexOf('expert-team-23 iter-3'));
    // 定稿矩阵五行词族（DESIGN §3.1 定稿表行序——入场·浮层/入场·内联/退场/hover/按压；五列 = 触发面/时长 token/位移 token/缓动/语义）
    expect(iter3Section, '定稿矩阵五行词族落位（入场·浮层/入场·内联/退场/hover/按压——DESIGN §3.1 定稿表；五行 × 五列全引既有七枚 token 零新动效 token）').toMatch(/入场·浮层[\s\S]*入场·内联[\s\S]*退场[\s\S]*hover[\s\S]*按压/);
    // 选型决策树①-⑤词族（DESIGN §3.2 定稿——⑤ reduced-motion 双通道 = U04④ 承载规范面条目化面）
    expect(iter3Section, '选型决策树①-⑤词族落位（DESIGN §3.2 定稿——⑤ = 本轮细化落码面，编排者终裁采纳设计侧建议双面承载）').toMatch(/①[\s\S]*②[\s\S]*③[\s\S]*④[\s\S]*⑤/);
    // 不做清单六项词族（DESIGN §3.3 措辞定稿——[H-8] 词汇参照登记不引入；登记即终点零施工面）
    expect(iter3Section, '不做清单六项词族落位（spring/FLIP/scroll-linked/退场状态机/stagger/装饰性循环——六项零引入；依据三件 = 零依赖红线/CSS-only 边界/大列表零动效纪律）').toMatch(/spring[\s\S]*FLIP[\s\S]*scroll-linked[\s\S]*退场状态机[\s\S]*stagger[\s\S]*装饰性循环/);

    // ---- 动效 token 七枚字面量在位 + C18 从简注释在册 + keyframes 三枚在位（期望值溯源 contract-design §2.2 it6 行 + design-tokens §3——契约文档非实现返回值，反作弊禁④） ----
    expect(css, '动效 token 七枚在位①--duration-fast :229（0.15s——C18 枚族既有声明，矩阵时长档消费面）').toContain('--duration-fast: 0.15s;');
    expect(css, '动效 token 七枚在位②--duration-base :230（0.25s——面板/mask 主档）').toContain('--duration-base: 0.25s;');
    expect(css, '动效 token 七枚在位③--ease-standard :231（ease——过渡族四属性消费面 :452）').toContain('--ease-standard: ease;');
    expect(css, '动效 token 七枚在位④--ease-out :235（cubic-bezier(0.16, 1, 0.3, 1)——15 枚 kb-* 消费面实读全量）').toContain('--ease-out: cubic-bezier(0.16, 1, 0.3, 1);');
    expect(css, '动效 token 七枚在位⑤--motion-distance-sm :236（4px——kb-rise-sm-in 位移档）').toContain('--motion-distance-sm: 4px;');
    expect(css, '动效 token 七枚在位⑥--motion-translate-md :237（8px——kb-rise-in 位移档）').toContain('--motion-translate-md: 8px;');
    expect(css, '动效 token 七枚在位⑦--motion-scale-press :238（0.98——按压两枚 :475-482 消费面）').toContain('--motion-scale-press: 0.98;');
    expect(css, 'C18 从简注释 :232-234 在位（「不增 --duration-slow——六项入场全部落既有 fast/base 档（150–250ms 区间），从简」逐字——矩阵 15 枚入场消费面全落 fast/base 两档实证该立场零触）').toContain('不增 --duration-slow');
    expect(css, 'keyframes 三枚在位①kb-fade-in :470（零位移纯 opacity——mask 族与行内消费面）').toContain('@keyframes kb-fade-in');
    expect(css, 'keyframes 三枚在位②kb-rise-in :471（translateY 8px——面板面消费；只动 opacity/transform 合成层红线 :463）').toContain('@keyframes kb-rise-in');
    expect(css, 'keyframes 三枚在位③kb-rise-sm-in :472（translateY 4px——次级与行内消费面）').toContain('@keyframes kb-rise-sm-in');
    // 段内零新声明（行首口径——段内计数口径 = 分区外零插入同纪律 it3 先例；iter-3 分区 = 纯注释承载零规则零几何）
    const segMotionDecls = iter3Section.split('\n').filter((l) => /^\s*--(duration|motion|ease)/.test(l));
    expect(segMotionDecls, 'iter-3 分区段内 --duration/--motion/--ease 行首口径零新声明（七枚全引既有 :229-238 面——零新动效 token 零新 keyframes，C18 从简立场承载）').toHaveLength(0);

    // ---- reduced-motion 锚零触声明（U04③——:455-460 唯一媒体查询；规则表轮 = 登记轮零施工，承诺沿册：零新面即零新核验义务，spec §9.2 U04③ + DESIGN §3.6） ----
    expect(css, 'reduced-motion 唯一媒体查询 :455 在位（@media (prefers-reduced-motion: reduce)——全文件唯一媒体查询零宽度断点现状延续）').toContain('@media (prefers-reduced-motion: reduce)');
    expect(css, 'reduced-motion 归零语义 :457 在位（transition none !important——通配选择器覆盖零逐组件处理承诺）').toContain('transition: none !important;');
    expect(css, 'reduced-motion 归零语义 :458 在位（animation none !important——同上；JS 动效面走决策树⑤ matchMedia 通道）').toContain('animation: none !important;');

    // 反作弊禁条自查（it6）：it1-it5 零触（单写者切换面——头注 :35-36 it6 预登记逐字承用）；段切片锚形态 = 防假绿纪律（全文件锚污染面在册——batch6 it8 :167-171 先例逐字承用）；
    // 七枚计数与词族期望值溯源 contract-design §2.2 it6 行 + design-tokens §3 + DESIGN §3.1-§3.3 定稿面（契约文档非实现返回值——禁④）；裸 any 零 + @ts-* 零；断言计数 = 19（本 it expect 面）。
  });

  it('it7 mask 审计台账 + JS 动效面登记（U04②④——审计台账在位 + 18 组件/19 站点枚举口径登记声明 + OutlinePanel :66-67 matchMedia 既有字面量在位零触声明；spec §9.2 U04②④ + DESIGN §3.4/§3.5 + test-ledger §2.7）', async () => {
    const ledger = await readFile(join(SRC, '..', 'deliverables', 'expert-team-23', 'docs', 'audit-iter3.md'), 'utf8');
    const outline = await readFile(join(SRC, 'renderer', 'components', 'OutlinePanel.tsx'), 'utf8');

    // ---- 审计台账文档在位 + 关键段落锚（deliverables 面——test-ledger §2.0 路径基注册：join(SRC, ..) = 仓根上溯一级；it4 台账文档面同式承用） ----
    // U06 残余承载结论（DESIGN §3.4 现状核验结论——18 组件 mask 面经 .modal-mask 全局统一 kb-fade-in fast（:1630）+ 面板面经 .modal 统一 kb-rise-in base（:1643）→ 入场统一现状已达标偏差面零）
    expect(ledger, 'U06 残余承载结论「审计登记达标」在位（续延口径不变——et22 FINAL-REPORT.md:192「与 U07 同批承载更优」口径承接，本轮 U04 承载审计登记面）').toContain('审计登记达标');
    expect(ledger, '入场统一现状已达标声明在位（mask 面 18/18 统一 + 面板面 16/18 .modal 继承面——组件级零个别消费全局类继承；palette 面板面现状登记 = advisory 面）').toContain('入场统一现状已达标');
    // 18 组件枚举词族（今日实读枚举 = 审计执行面——14 个 *Dialog.tsx + 4 非 Dialog 组件；VideoSaver 双站点 = 19 站点总数）
    expect(ledger, '18 文件/19 JSX 站点枚举词族在位（grep 三形态机械核验今日复核——advisory-E 口径：双引号/反引号模板字面量/多类组合）').toContain('18 文件 / 19 JSX 站点');
    expect(ledger, '枚举补面组件锚 UnsavedChangesDialog.tsx:99 在位（C39 未保存更改确认框——mask 面无 onClick close 交互面差异非动效面差异备注登记）').toContain('UnsavedChangesDialog.tsx:99');
    expect(ledger, '枚举补面组件锚 VideoSaver.tsx:232 在位（同文件双渲染面 :232 任务态/:263 表单态互斥分支）').toContain('VideoSaver.tsx:232');

    // ---- mask 枚举口径登记声明（三口径并列披露——DESIGN §3.4 格式；台账头注三口径并列披露供编排者裁定在册口径更新） ----
    expect(ledger, '口径一 PRD 历史口径「12 组件」登记在册（prd §6.5 在册——et22 期口径）').toContain('12 组件');
    expect(ledger, '口径二 uiux Phase 1 登记口径「16 文件」登记在册（uiux §4.4 枚举）').toContain('16 文件');
    expect(ledger, '口径三当日实读 = 审计执行面声明在位（18 组件枚举为准——spec §7「审计台账用实读枚举为准」纪律延伸，实读以施工当日为权威）').toContain('审计执行面');

    // ---- JS 动效面登记（U04④ 零触声明——OutlinePanel.tsx :66-67 既有字面量在位；登记面零 TSX 触） ----
    // 事实面 = 台账 §四登记栏（双面承载事实面——编排者终裁采纳设计侧建议 DESIGN §3.5）；规范面 = 决策树⑤条款化（iter-3 分区——it6 段切片锚面承载）
    expect(outline, 'JS 动效面 matchMedia 条款 :66 既有字面量在位（全渲染层唯一 JS 动效面——window.matchMedia 检查；iter-1 独占写面后零触复核本轮只读）').toContain("const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;");
    expect(outline, 'JS 动效面 scrollIntoView 二选一 :67 既有字面量在位（behavior auto/smooth 二选一——CSS 媒体查询不覆盖 JS 动效 API 面，决策树⑤双通道语义；与 it1 行为锚面同字面异契约面）').toContain("el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });");

    // 反作弊禁条自查（it7）：it1-it6 零触（链末件 append-only）；OutlinePanel:66-67 = iter-1 独占写面后零触复核（本轮只读——登记面零 TSX 触声明，DESIGN §1.2 承载面①在册）；
    // 审计枚举期望值 18/19 溯源当日机械 grep 复核值（契约文档口径非实现返回值——禁④；test-ledger §2.7 反作弊自查项）；断言计数 = 10（本 it expect 面）。
  });
});