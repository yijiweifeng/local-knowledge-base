/**
 * C100 大库性能——长文块级分片纯函数模块（v0.20.0 批 4 iter-1；编排者预决 I：chunk 模块
 * 独立落位——列表窗口化与正文块级分片关注点分离，§1.3「施工轮择一登记」开放位收敛；
 * splitBodyForEmbed C86 块级拆分先例族——块边界纯函数面）：零 IPC 零 store 零 DOM——
 * 纯函数 node 可测体例（renderer/lib 层可 import shared——本案零 shared 依赖纯本地词法）。
 *
 * 分片语义（测试契约面 virtual-list.test.ts 分片族七例钉死）：
 * - 块界 = 空行界分隔（line.trim() 空且围栏外）——块内行结构保留（非空行不界分，
 *   多行单块——「one\ntwo\nthree」单片原样例）；
 * - 围栏原子性：FENCE_RE 状态机（block-embed.ts 同口径副本先例族——≤3 前导空格 +
 *   ≥3 连续反引号或波浪号；闭合 = 同字符 ≥ 开长 + 尾随空白容忍）——围栏内空行不界分
 *   （围栏块整体原子；未闭合至文档尾同族先例——block-embed 口径）；
 * - 表原子性：连续 | 行天然一块（无空行界不拆——GFM 表格无内嵌空行语义同口径）；
 * - 分组：块序 blocksPerChunk 分组 → 片 = 片内块 '\n\n' join（恰界整除无余片）；
 * - 重组恒等：chunks.join('\n\n') = 原文（良构夹具面——零内容丢失纪律 C109 同构；
 *   首尾/连续空行界规范化归一面诚实登记：空行零内容语义，块界规范单空行）；
 * - CRLF 纪律：split('\n') LF 切分——CRLF 行尾块内保留（\r 随行尾），块界 = LF 空行
 *   规范分隔（B7 推演捕获 CRLF 块界重组歧义当场修正——重组字节恒等）。
 *
 * 施工轮承载面登记（§1.3——本轮零预置零接线）：首屏优先分片调度（VIEWER_FIRST_CHUNK_
 * BLOCKS 首 N 块先渲 + VIEWER_CHUNK_BLOCKS 余量增量 + requestIdleCallback 族调度 +
 * 底部追加零跳动纪律——增量渲染只追加不重排既有内容）= 调度器施工轮承载面；ViewerEditor
 * 增量 ≤50 行（react-markdown 既有管线 per-chunk 调用面零改动）；MarkdownEditor textarea
 * 面零分片（原生 value 单节点渲染性能面——编辑态长文性能域登记非本特性范围）。
 *
 * iter-5 施工轮承载落位（0.21.0 expert-team-21 C121——system-design §5.5 裁定 = 本文件族
 * 增补：分片族域内聚 + virtual-list.test 同族纪律消费）：planChunks 调度决策纯核心（首屏
 * 切片数 + 空闲批次数；AC-09 节点可测）+ 既有 chunkBodyByBlocks 零改动消费（chunksPer=1
 * 逐块片数据面承载——virtual-list.test :148-153 首屏优先语义登记面）；effect 编排 =
 * ViewerEditor 组件内聚（ADR-003 档三——调度状态组件局部，store.ts 零触）。
 */

/** 代码围栏开（≤3 前导空格 + ≥3 连续 ` 或 ~——逐模块同口径副本先例族，口径逐字
 *  block-embed.ts FENCE_RE/wiki-links 族同文） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * 正文块级分片（§1.3 块边界纯函数面）：空行界分块（围栏原子状态机防御 + 表连续行天然
 * 一块）+ blocksPerChunk 顺序分组。空文本 → 零片组（调用方零渲染防御——EmptyState 数据
 * 面）；blocksPerChunk 非正 → 钳制 1（逐块片——垃圾入参防御，纯函数零抛错；正整数面 =
 * VIEWER_FIRST_CHUNK_BLOCKS 调度器常量族语义，施工轮承载）。
 */
export function chunkBodyByBlocks(body: string, blocksPerChunk: number): string[] {
  const per = Math.max(1, Math.floor(blocksPerChunk));
  const lines = body.split('\n');
  const blocks: string[] = [];
  let current: string[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  for (const line of lines) {
    // ---- 围栏内：恒归当前块（围栏内空行不界分——围栏块整体原子；闭合判定随行） ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      current.push(line);
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      current.push(line);
      continue;
    }
    // ---- 围栏外：空行 = 块界（块内行结构保留——非空行不界分；连续空行界跳过零空块） ----
    if (line.trim() === '') {
      if (current.length > 0) {
        blocks.push(current.join('\n'));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) {
    blocks.push(current.join('\n'));
  }
  const chunks: string[] = [];
  for (let i = 0; i < blocks.length; i += per) {
    chunks.push(blocks.slice(i, i + per).join('\n\n'));
  }
  return chunks;
}

/** 分片调度计划（iter-5 C121——system-design §5.2 公式面：批次 = (总块 − firstN)/chunkN
 *  上取整，块级口径逐字；D-1 机械对齐登记：设计提案形 planChunks(chunks, firstN, chunkN) →
 *  标量 unitCount 形（组件消费面 units 序列零数组依赖——语义零变化，登记于 ITERATION-NOTES） */
export interface ChunkSchedulePlan {
  /** 首屏同步渲染单元数 = min(total, firstN)——单次全量路径零调度面（batches=0） */
  initialCount: number;
  /** 总单元数（全量达成判定面：renderedCount ≥ total → 调度终止零驻留空闲回调） */
  total: number;
  /** 空闲批次数 = ceil((total−firstN)/chunkN) 钳 ≥0——每批追加 chunkN 单元直至全量 */
  batches: number;
}

/**
 * 分片调度决策纯核心（AC-09——零 DOM 零 IPC 零 store 节点可测；垃圾入参防御 chunkBodyByBlocks
 * 同族——非正钳制零抛错）。单元序列计数 + 首屏/批常量 → 首屏切片数与空闲批次计划。
 * total ≤ firstN → 单次全量路径（batches=0——短笔记低于阈值单片全量零退化，AC-09 逐字）；
 * total > firstN → 首屏 = firstN 单元，余量按 chunkN 批次追加（底部追加零跳动 = 只追加不
 * 重排：前缀序列零重排数据面由消费端 slice(0, renderedCount) 承载——滚动锚点浏览器原生保留）。
 */
export function planChunks(unitCount: number, firstN: number, chunkN: number): ChunkSchedulePlan {
  const total = Math.max(0, Math.floor(unitCount));
  const first = Math.max(0, Math.floor(firstN));
  const per = Math.max(1, Math.floor(chunkN));
  if (total <= first) return { initialCount: total, total, batches: 0 };
  return { initialCount: first, total, batches: Math.ceil((total - first) / per) };
}