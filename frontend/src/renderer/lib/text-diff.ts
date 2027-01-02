/**
 * 行级文本差异纯函数（0.16.0 批次 5 C74，T09，设计 §1.4——手写 LCS 零依赖，jsdiff 一律拒绝）：
 * lineDiff(prevLines, nextLines) 经典 DP 表 + 回溯（O(n·m)——数百行笔记规模可接受，C42 注释同款；
 * 内存 O(n·m) 单人工具规模登记）；prev = 快照 body 行、next = 当前 body 行；快照与当前均原文
 * 逐行（零 trim 归一——空白差异如实呈现，诚实口径 OQ2⑦）。
 * 边界钉死：双空 → []、单空全 add/全 del、完全相同全 same、重复行 LCS 标准语义（保序子序列）。
 * 零写入零快照零新 IPC（只读对照——HistoryPanel 消费；history-service 受保护零触碰）。
 */

/** 差异行类别：same=两侧同文 / add=当前新增 / del=快照有而当前无 */
export type DiffRowKind = 'same' | 'add' | 'del';

/** 差异行（prevIndex/nextIndex 归属按需——same 双有；add 仅 nextIndex；del 仅 prevIndex） */
export interface DiffRow {
  kind: DiffRowKind;
  text: string;
  prevIndex?: number;
  nextIndex?: number;
}

/**
 * LCS 行级差异（DP 表自底向上 + 回溯成行——保序子序列钉死）。
 * @param prevLines 快照 body 行
 * @param nextLines 当前 body 行
 */
export function lineDiff(prevLines: string[], nextLines: string[]): DiffRow[] {
  const n = prevLines.length;
  const m = nextLines.length;
  // dp[i][j] = prevLines[i:] 与 nextLines[j:] 的 LCS 长度
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i]![j] = prevLines[i] === nextLines[j]
        ? (dp[i + 1]![j + 1] ?? 0) + 1
        : Math.max(dp[i + 1]![j] ?? 0, dp[i]![j + 1] ?? 0);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (prevLines[i] === nextLines[j]) {
      rows.push({ kind: 'same', text: prevLines[i]!, prevIndex: i, nextIndex: j });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]![j] ?? 0) >= (dp[i]![j + 1] ?? 0)) {
      rows.push({ kind: 'del', text: prevLines[i]!, prevIndex: i });
      i += 1;
    } else {
      rows.push({ kind: 'add', text: nextLines[j]!, nextIndex: j });
      j += 1;
    }
  }
  while (i < n) {
    rows.push({ kind: 'del', text: prevLines[i]!, prevIndex: i });
    i += 1;
  }
  while (j < m) {
    rows.push({ kind: 'add', text: nextLines[j]!, nextIndex: j });
    j += 1;
  }
  return rows;
}

/** 计数行文案定稿（PRD 逐字）：n=0 ∧ m=0 → 「无内容变化」；否则「新增 {n} 行 · 删除 {m} 行」 */
export function buildDiffSummaryLine(added: number, removed: number): string {
  if (added === 0 && removed === 0) return '与当前版本对比：无内容变化';
  return `与当前版本对比：新增 ${added} 行 · 删除 ${removed} 行`;
}

/** 图例行文案定稿（PRD 逐字——快照 → 当前方向说明） */
export const DIFF_LEGEND_LINE = '− 为快照有而当前无 · + 为当前新增（快照 → 当前）';