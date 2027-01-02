/**
 * C100 大库性能（虚拟滚动先行 + 长文块级分片）——受控更新对齐版（v0.20.0 批 4 第二十一枚受控面）。
 * 原 virtual-window.test.ts 改址 virtual-list.test.ts：模块改址 renderer/lib/virtual-list.ts（架构师
 * system-design §1.2 锁定）+ 分片测试面改址 renderer/lib/viewer-chunk.ts（编排者预决 I：分片模块独立
 * 落位——§1.3 splitBodyForEmbed C86 块拆分先例族）。QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（D1-D8 裁定消费 + 任务书 A/B/E 清单；头注自证口径「设计锁定文本与本案冲突时断言
 * 机械改址/改名，语义零改动」+「受控更新协调，禁静默弱化」）：
 * - A 模块改址：computeWindow 自 ../virtual-list（原 ../virtual-window）；块级分片自 ../viewer-chunk
 *   （原同文件 chunkTextLines 行级）。
 * - B 签名面锁定：computeWindow(input: VirtualWindowInput) → VirtualWindow{start, end, padTop, padBottom}
 *   ——原 computeVirtualWindow 之 offsetY 形机械对齐为 padTop/padBottom（spacer 撑开面：padTop =
 *   start×rowHeight、padBottom = (itemCount−end)×rowHeight——§1.2「top/bottom padding 撑开全量高度」
 *   零绝对定位技法）；入参键名机械改名 itemHeight→rowHeight、totalItems→itemCount（VirtualWindowInput
 *   锁定形）；visibleCount 出参退役（VirtualWindow 锁定四键——有界性改以 end−start 断言承载，语义零弱化）。
 * - E chunk 粒度块级化（架构师优）：原行级 maxLines 七例 → 块级分片面（splitBodyForEmbed C86 块边界
 *   先例——块边界 = 空行界分隔 + 围栏/表原子性；零丢失/重组恒等/恰界/空文本/CRLF 语义块级化保留，
 *   断言不弱化：块边界 = 围栏/表原子性 + 重组恒等全等原块序列）。
 * - 桌面推演重实算（b4p2r-desksim.js A1-A9/B1-B7 全过——先例族 b4p2-desksim 同纪律；期望值全锁定形实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 202 C100 + 架构师 §1.5 EARS 技术映射）：
 * - 「While 万级笔记库，列表渲染必须支持虚拟滚动（滚动窗口计算）」——computeWindow 窗口算术九例
 *   （顶部/中部有界/底部钳制/overscan 钳制/空库/非整数/小库/视口小于行高/spacer 高度守恒）。
 * - 「且长文分片渲染」——块级分片七例（基本块/围栏原子/表原子/恰界/空文本/单块/CRLF+首屏）。
 * - 「万条检索 <1s 验收线零退化、受保护基线零弱化」——性能验收线归 rig/e2e（spec §10 + §12 步 0）；
 *   受保护基线零弱化 = 本轮全量实跑复核（item-list 族 4+4 碰撞预检义务——架构师 §1.2 结构断言碰撞
 *   预检：施工轮 ItemList 窗口化接入若触全量 .map 结构断言 → 受控更新登记，本批纯函数面零 ItemList 断言）。
 * - 「When 优化索引启动/persist 频率，必须先实测基线再改并披露前后对比」——实测基线纪律归 rig/Phase 3
 *   施工面（INDEX_FILE_VERSION=1 不动红线由 batch4-contract-guards 常量钉承载——零触面）。
 * - 「首版范围=虚拟滚动先行（按需加载可拆分次版）」——范围锁定自证：零按需加载断言；首屏优先分片
 *   调度（VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS 常量族 + requestIdleCallback 增量追加）=
 *   调度器施工轮承载面（§1.3——本批钉块级拆分纯函数面，调度编排归 rig/施工轮）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：renderer/lib/virtual-list.ts（computeWindow——§1.2 锁定签名逐字）+
 *   renderer/lib/viewer-chunk.ts（块级分片——§1.3「施工轮择一登记」，编排者预决 I 独立落位）。
 * - 块级分片函数签名提案 chunkBodyByBlocks(body: string, blocksPerChunk: number): string[]（§1.3 未锁定
 *   逐字签名——D-1 登记：块边界纯函数面 + 块数参数 VIEWER_FIRST_CHUNK_BLOCKS 族；施工轮锁定后机械改址）。
 * - 窗口公式（桌面推演钉死）：firstVisible = floor(scrollTop/rowHeight)；visibleCount = ceil(viewportHeight/
 *   rowHeight)；start = max(0, firstVisible−overscan)；end = min(itemCount, firstVisible+visibleCount+overscan)；
 *   padTop = start×rowHeight；padBottom = (itemCount−end)×rowHeight。overscan 缺省 VIRTUAL_OVERSCAN=5
 *   （constants 追加段——例面显式 3 承任务书 [0,18)/[97,118)/21 数值例，零触面）。
 *
 * 碰撞面预登记（零测试体编辑——编排者授权通道在册，test-plan §5 同步）：item-list 族 4+4（架构师 §1.2
 * 结构断言碰撞预检义务——施工轮 ItemList 窗口化接入预检清单面；本批纯函数面零 ItemList.tsx 断言零触碰）；
 * headings/query-block 解析族（块级分片零 markdown 语义解析——splitBlocks 仅空行界+围栏态，候选碰撞低危）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 零盘上夹具零写路径（纯函数算术面）；四闸零适用面判定如实披露。
 * - disjoint 断言面：窗口族（computeWindow 九例）与分片族（chunkBodyByBlocks 七例）函数面互不重叠；
 *   窗口族内「合法输入」与「越界/空库防御输入」夹具互斥（越界例永不做常规窗口断言）；分片族内「围栏/表
 *   原子夹具」与「普通段落夹具」disjoint（原子性断言仅用于围栏/表夹具）。
 * - 全部实算值经仓外 scratch 桌面验算（gate b4p2r-desksim.js A1-A9/B1-B7 全过——D-7；CRLF 块内行尾保留
 *   与 LF 块界重组恒等分断——B7 推演捕获 CRLF 块界重组歧义当场修正：块界 = LF 空行规范分隔，CRLF 行尾
 *   块内保留）。
 *
 * 红绿预期：模块未建（../virtual-list + ../viewer-chunk）——本文件收集失败即红相位预期红（套件级红 +
 * TS2307 预登记）；Phase 3 C100 迭代建件后全数参与红绿。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { computeWindow } from '../virtual-list';
import { chunkBodyByBlocks } from '../viewer-chunk';

describe('C100 虚拟滚动窗口计算（spec §9 L202「滚动窗口计算」——架构师 §1.2 computeWindow 锁定签名；万级行窗口有界性）', () => {
  it('顶部首屏窗口 [0,18)：10000 行/视口 600/行高 40/overscan 3 → padTop=0 padBottom=399280（spacer 撑开全量高度）', () => {
    const w = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 3 });
    expect(w, '首屏窗口 = 可视 15 行 + overscan 3 = [0,18)；padTop=0；padBottom=(10000−18)×40=399280').toEqual({ start: 0, end: 18, padTop: 0, padBottom: 399280 });
  });

  it('中部窗口 [97,118) + 窗口有界性：scrollTop=4000 → end−start = visibleCount+2×overscan = 21（万级行渲染压力常数级）', () => {
    const w = computeWindow({ scrollTop: 4000, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 3 });
    expect(w, 'firstVisible=floor(4000/40)=100；start=97；end=118；padTop=97×40=3880；padBottom=(10000−118)×40=395280').toEqual({ start: 97, end: 118, padTop: 3880, padBottom: 395280 });
    expect(w.end - w.start, '窗口规模有界 = 15+2×3=21——EARS「列表支持万级行」数据面（visibleCount 出参退役改以 end−start 承载）').toBe(21);
  });

  it('底部钳制：scrollTop=scrollMax=399400 → [9982,10000) padBottom=0（末端不越界）', () => {
    const w = computeWindow({ scrollTop: 399400, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 3 });
    expect(w, 'firstVisible=9985；end=min(10000,10003)=10000 末端钳制；padBottom=(10000−10000)×40=0').toEqual({ start: 9982, end: 10000, padTop: 399280, padBottom: 0 });
  });

  it('overscan 顶部钳制：scrollTop=40/overscan=5 → start=max(0,1−5)=0 end=21', () => {
    const w = computeWindow({ scrollTop: 40, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 5 });
    expect(w, 'firstVisible=1；start 钳制 0；end=1+15+5=21').toEqual({ start: 0, end: 21, padTop: 0, padBottom: (10000 - 21) * 40 });
  });

  it('空库防御：itemCount=0 → [0,0) padTop=padBottom=0（零渲染零抛错）', () => {
    const w = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: 40, itemCount: 0, overscan: 3 });
    expect(w, '空库 = 空窗口（end=min(0,18)=0）——零行渲染不抛错').toEqual({ start: 0, end: 0, padTop: 0, padBottom: 0 });
  });

  it('非整数 scrollTop=100.5：firstVisible=floor(2.5125)=2 → start=0 end=20', () => {
    const w = computeWindow({ scrollTop: 100.5, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 3 });
    expect(w, 'firstVisible=2；start=max(0,2−3)=0；end=2+15+3=20').toEqual({ start: 0, end: 20, padTop: 0, padBottom: (10000 - 20) * 40 });
  });

  it('小库窗口截断：itemCount=10 < 窗口容量 18 → end=10 全量渲染', () => {
    const w = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: 40, itemCount: 10, overscan: 3 });
    expect(w, '小库 end=min(10,18)=10——窗口容量大于总量时全量渲染').toEqual({ start: 0, end: 10, padTop: 0, padBottom: 0 });
  });

  it('视口小于行高：viewport=20/rowHeight=40 → visibleCount=ceil(0.5)=1 end=4', () => {
    const w = computeWindow({ scrollTop: 0, viewportHeight: 20, rowHeight: 40, itemCount: 10000, overscan: 3 });
    expect(w, 'ceil(20/40)=1 行可视；end=0+1+3=4').toEqual({ start: 0, end: 4, padTop: 0, padBottom: (10000 - 4) * 40 });
  });

  it('spacer 撑开高度守恒：padTop + 渲染高(end−start)×rowHeight + padBottom = itemCount×rowHeight（全量高度零丢失）', () => {
    const w = computeWindow({ scrollTop: 4000, viewportHeight: 600, rowHeight: 40, itemCount: 10000, overscan: 3 });
    const rendered = (w.end - w.start) * 40;
    expect(w.padTop + rendered + w.padBottom, 'spacer 撑开技法高度守恒（§1.2 零绝对定位——滚动容器原生滚动语义全保留）').toBe(10000 * 40);
  });
});

describe('C100 长文块级分片（spec §9 L202「长文分片渲染」——架构师 §1.3 splitBodyForEmbed C86 块边界先例；零内容丢失）', () => {
  it('基本块分片：三块 chunksPer=2 → [p1\\n\\np2, p3] 且重组恒等全等原块序列', () => {
    const chunks = chunkBodyByBlocks('p1\n\np2\n\np3', 2);
    expect(chunks, '空行界分块 + 块数参数分组 = 两块片').toEqual(['p1\n\np2', 'p3']);
    expect(chunks.join('\n\n'), '分片重组恒等——块级化「不得丢内容」纪律（C109 同构）').toBe('p1\n\np2\n\np3');
  });

  it('围栏原子性：``` 内空行不界分（围栏块整体——splitBodyForEmbed FENCE_RE 状态机先例）', () => {
    const body = '```\ncode1\n\n\ncode2\n```\n\npara';
    const chunks = chunkBodyByBlocks(body, 5);
    expect(chunks, '围栏块（含内部空行）原子不拆 + para 独立块 = 两块一片').toEqual([body]);
    expect(chunks.join('\n\n'), '围栏原子重组恒等').toBe(body);
  });

  it('表原子性：连续 | 行 = 一块（无空行界不拆——表格原子性）', () => {
    const body = '| a | b |\n| - | - |\n| 1 | 2 |\n\nnext para';
    const chunks = chunkBodyByBlocks(body, 5);
    expect(chunks, '表格连续行一块 + next para 一块 = 两块一片（chunksPer=5 不余）').toEqual([body]);
  });

  it('恰界分片：4 块 chunksPer=2 → 2 片整除无余片', () => {
    const chunks = chunkBodyByBlocks('a\n\nb\n\nc\n\nd', 2);
    expect(chunks, '恰界 = 整除两片').toEqual(['a\n\nb', 'c\n\nd']);
    expect(chunks.join('\n\n'), '恰界重组恒等').toBe('a\n\nb\n\nc\n\nd');
  });

  it('空文本 → 空片组（零片防御——EmptyState 数据面）', () => {
    expect(chunkBodyByBlocks('', 3), '空文本零片组（调用方零渲染）').toEqual([]);
  });

  it('单块（无空行多行）→ 单片原样（块内 \\n 保留——非空行不界分）', () => {
    const chunks = chunkBodyByBlocks('one\ntwo\nthree', 5);
    expect(chunks, '多行无空行 = 单块单片（块内行结构保留）').toEqual(['one\ntwo\nthree']);
  });

  it('CRLF 块内行尾保留 + 首屏 N 块语义（chunksPer=1 逐块片——VIEWER_FIRST_CHUNK_BLOCKS 首屏优先数据面）', () => {
    // CRLF 行尾块内保留（多行块原子）；块界 = LF 空行规范分隔 → 重组字节恒等（B7 推演捕获 CRLF 块界歧义修正）
    const body = 'l1\r\nl2\n\np2';
    expect(chunkBodyByBlocks(body, 5).join('\n\n'), 'CRLF 块内行尾保留 + LF 块界重组字节恒等').toBe(body);
    expect(chunkBodyByBlocks('a\n\nb\n\nc', 1), '首屏优先：chunksPer=1 → 逐块片（首块先渲语义——调度器施工轮承载）').toEqual(['a', 'b', 'c']);
  });
});
