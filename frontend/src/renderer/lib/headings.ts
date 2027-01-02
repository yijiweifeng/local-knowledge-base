/**
 * C03 标题提取与折叠纯函数模块（批次 2 T01，设计 1.4.1/1.4.4）：
 * 零依赖、零 DOM、零 store——node 环境直接单测。
 *
 * 标题 key 单一事实源（共享约定 §8）：
 * headingKey = '<level>|<normalizeHeadingText(text)>|<orderIndex>'；
 * 提取器（本模块）、rehype 锚点插件（rehype-heading-anchors.ts）、大纲条目、
 * 折叠状态与点击定位五处共用同一函数，禁止各自拼 key。
 * 同名标题按 orderIndex 区分不合并（OQ1 裁定）；提取器为保守行扫描，
 * 与 remark 块结构分歧时按「查得到就定位得了、查不到 no-op」兜底（UNCLEAR-1）。
 */

/** 单条标题信息（大纲条目与折叠状态共用） */
export interface HeadingInfo {
  /** 标题层级（1–6） */
  level: number;
  /** 标题文本（ATX：去记号与收尾 # 串后的余量；Setext：段落行文本；用于展示与 key 推导） */
  text: string;
  /** 同 level+归一化文本分组内的出现次序（0 起；同名标题不合并，OQ1） */
  orderIndex: number;
  /** 唯一键 = headingKey(level, text, orderIndex) */
  key: string;
}

/** 折叠区间：自 startKey 标题的下一个兄弟起隐藏全部内容，至 stopKey 标题（不含）止；stopKey=null 表示至文档尾 */
export interface CollapseSpan {
  /** 被折叠标题的 key（隐藏自其下一个兄弟元素起） */
  startKey: string;
  /** 边界标题 key（下一个 level ≤ 被折叠标题的标题）；null = 无边界，隐藏至文档尾 */
  stopKey: string | null;
}

/** ATX 标题行：≤3 前导空格 + 1–6 个 # + 后随空白或行尾（行内代码/缩进代码天然不匹配） */
const ATX_RE = /^ {0,3}(#{1,6})(?=\s|$)/;
/** Setext 下划线行：≤3 前导空格 + 全 = 或全 -（各 ≥1）+ 可尾随空白 */
const UNDERLINE_RE = /^ {0,3}(=+|-+)\s*$/;
/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~ */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * 归一化标题文本（提取器与 rehype 插件共用——两侧过同一函数，key 口径天然一致）：
 * 剥离强调/删除线记号（星号族、下划线族、双波浪线）、行内代码反引号、图片语法（整段弃）、
 * 链接语法（保留锚文本）、HTML 标签与行首标题/引用/列表记号；
 * 折叠连续空白为单空格；trim。
 * 提取器侧对原始行文本归一、插件侧对 textContent（已是纯文本）归一——
 * 同一函数幂等无害，两侧 key 天然一致（设计 1.4.1）。
 */
export function normalizeHeadingText(raw: string): string {
  let text = raw;
  // 图片整段弃（含 alt）：![alt](src) / ![alt][ref]
  text = text.replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, '');
  // 链接保留锚文本：[text](url) / [text][ref]
  text = text.replace(/\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1');
  // HTML 标签（含自动链接 <url>）整段弃
  text = text.replace(/<[^>]+>/g, '');
  // 行内代码反引号剥离（remark 渲染为 <code>，textContent 无反引号——两侧同口径）
  text = text.replace(/`/g, '');
  // 强调/删除线记号：先多字符后单字符（* 与 _ 全局剥离——两侧同函数，
  // 词内 _ 不构成强调时两侧 key 仍一致）
  text = text.replace(/\*\*|__|~~/g, '');
  text = text.replace(/[*_]/g, '');
  // 行首标题/引用/列表记号（ATX 的 # 已在提取时去除；此处理字面残留与 Setext 段落行）
  text = text.replace(/^#{1,6}\s+/, '');
  text = text.replace(/^>\s?/, '');
  text = text.replace(/^([-*+]|\d{1,9}[.)])\s+/, '');
  // 折叠连续空白为单空格 + trim
  return text.replace(/\s+/g, ' ').trim();
}

/** 标题唯一键（单一事实源）：'<level>|<归一化文本>|<orderIndex>' */
export function headingKey(level: number, text: string, orderIndex: number): string {
  return `${level}|${normalizeHeadingText(text)}|${orderIndex}`;
}

/** querySelector `[attr="…"]` 属性值转义（key 可能含引号/反斜杠，防选择器语法破坏） */
export function escapeSelectorAttrValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * 从 Markdown 正文提取 H1–H6 标题（行扫描状态机，口径即单测清单，设计 1.4.1）：
 * - 支持 ATX（#–######，可带收尾 # 串）与 Setext（=→H1、-→H2）；
 * - 代码围栏（```/~~~，闭围栏须同字符且长度 ≥ 开围栏）内所有行一律排除；
 * - 4 空格以上缩进行天然不匹配（ATX/Setext 均限 ≤3 前导空格），无需独立状态；
 * - 行内代码反引号包裹的 # 不构成误提取（ATX 锚定行首；Setext 受段落行状态约束）；
 * - 上方无段落行（空行/文档首行/标题/围栏/下划线）的 =/- 行不判标题
 *   （thematic break 口径，PRD 1.11 钉死：`---` 前为空行/文档首行不判标题）；
 * - Setext 多行段落（懒延续）回溯合并为一条标题——与 remark 整段成标题同口径。
 */
export function extractHeadings(body: string): HeadingInfo[] {
  const lines = body.split('\n');
  /** 逐行分类：para=段落行（Setext 候选）；other=非段落（空行/标题/围栏/下划线/已被 Setext 消费） */
  const kinds: Array<'para' | 'other'> = [];
  const collected: Array<{ level: number; text: string }> = [];
  /** 围栏态：开围栏字符与长度（闭围栏须同字符且 ≥ 开长度） */
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // ---- 围栏内：所有行跳过（含 # 行与 Setext 下划线行），只找闭围栏 ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      kinds.push('other');
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    // ---- 围栏开：记录字符与长度，进入围栏态 ----
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      kinds.push('other');
      continue;
    }
    // ---- ATX 标题 ----
    const atx = ATX_RE.exec(line);
    if (atx !== null) {
      const level = atx[1].length;
      const remainder = line.slice(atx[0].length);
      let text = remainder.trim();
      // 收尾 # 串（CommonMark 口径：须 preceded by 空白）；纯 # 内容（如 `## ###`）记空文本
      text = text.replace(/[ \t]+#+[ \t]*$/, '').trim();
      if (/^#+$/.test(text) && /^\s/.test(remainder)) text = '';
      collected.push({ level, text });
      kinds.push('other');
      continue;
    }
    // ---- Setext 下划线：上一行为段落行才判标题（=→1 级、-→2 级）----
    const underline = UNDERLINE_RE.exec(line);
    if (underline !== null) {
      const level = underline[1][0] === '=' ? 1 : 2;
      if (i > 0 && kinds[i - 1] === 'para') {
        // 回溯段落起点（连续 para 行；懒延续多行段落合并为一条——remark 整段成标题同口径）
        let start = i - 1;
        while (start - 1 >= 0 && kinds[start - 1] === 'para') start--;
        const text = lines.slice(start, i).map((l) => l.trim()).join(' ');
        collected.push({ level, text });
        // 已消费的段落行改判 other：不可再被后续下划线复用
        for (let k = start; k < i; k++) kinds[k] = 'other';
      }
      kinds.push('other'); // 下划线行自身不是段落行（无论否判标题）
      continue;
    }
    // ---- 其余：非空行记段落行（Setext 候选）；空行记 other ----
    kinds.push(line.trim().length > 0 ? 'para' : 'other');
  }

  // orderIndex：按 level+归一化文本分组计出现次序（0 起；同名标题不合并，OQ1）
  const counters = new Map<string, number>();
  return collected.map(({ level, text }) => {
    const group = `${level}|${normalizeHeadingText(text)}`;
    const orderIndex = counters.get(group) ?? 0;
    counters.set(group, orderIndex + 1);
    return { level, text, orderIndex, key: headingKey(level, text, orderIndex) };
  });
}

/**
 * 折叠区间计算（设计 1.4.4）：对每个折叠标题（索引 i），隐藏范围 = i+1 起
 * 至下一个 level ≤ level[i] 的标题 j 之前（j 不存在 → stopKey=null 即至文档尾）。
 * 同名/同级/更高级边界与「折叠最后一个标题」情形全部单测钉死。
 */
export function computeCollapseSpans(headings: HeadingInfo[], collapsedKeys: string[]): CollapseSpan[] {
  const collapsed = new Set(collapsedKeys);
  const spans: CollapseSpan[] = [];
  for (let i = 0; i < headings.length; i++) {
    if (!collapsed.has(headings[i].key)) continue;
    let stopKey: string | null = null;
    for (let j = i + 1; j < headings.length; j++) {
      if (headings[j].level <= headings[i].level) {
        stopKey = headings[j].key;
        break;
      }
    }
    spans.push({ startKey: headings[i].key, stopKey });
  }
  return spans;
}

/**
 * 查找包含目标 key 的折叠标题（设计 1.4.3/UNCLEAR-4：大纲点击目标处于隐藏区间时
 * 先自动展开包含它的折叠 key 再滚动定位）。目标不在任何折叠区间内 → 空数组。
 */
export function findContainingCollapsedKeys(
  targetKey: string,
  collapsedKeys: string[],
  headings: HeadingInfo[]
): string[] {
  const targetIndex = headings.findIndex((h) => h.key === targetKey);
  if (targetIndex < 0) return [];
  const result: string[] = [];
  for (let i = 0; i < targetIndex; i++) {
    const h = headings[i];
    if (!collapsedKeys.includes(h.key)) continue;
    // i 被折叠：目标（targetIndex）落在其隐藏区间内 ⟺ (i, targetIndex] 间无 level ≤ level[i] 的标题
    // （含 targetIndex 自身：目标即边界标题时不在隐藏区间内——边界标题恒可见）
    let contained = true;
    for (let j = i + 1; j <= targetIndex; j++) {
      if (headings[j].level <= h.level) {
        contained = false;
        break;
      }
    }
    if (contained) result.push(h.key);
  }
  return result;
}

/**
 * scroll spy 判定（设计 1.4.3/UNCLEAR-5）：tops 为文档序标题的视口顶偏移（升序），
 * 返回最后一个 top ≤ viewportTop + threshold 的标题索引；无命中 → -1（面板层高亮首项）。
 */
export function computeActiveHeadingIndex(tops: number[], viewportTop: number, threshold: number): number {
  let active = -1;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] <= viewportTop + threshold) active = i;
    else break; // tops 文档序升序：后续只会更大
  }
  return active;
}