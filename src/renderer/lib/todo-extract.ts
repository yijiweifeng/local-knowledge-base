/**
 * C42 待办提取纯函数模块（50 迭代计划批次 1 T10，设计 1.13.1/D5）：零依赖、零 DOM、零 store——
 * node 环境直接单测。定夺 = 手写行扫描正则口径，不引 AST/remark 插件（零新增依赖硬红线 +
 * GFM 任务列表语法简单固定 + headings/wiki-links/preview-text 三个行扫描先例成熟）。
 *
 * 口径要点（D5 定夺 + 单测钉死）：
 * - 任务行 = 行首锚定 `^(前导空白)([-*+]) \[( |x|X)\] (.*)$`（`- [ ]`/`- [x]`/`[X]` 三态 +
 *   `*`/`+` 标记变体同容）；
 * - 围栏排除 = headings.ts 同款状态机：开围栏 ≤3 前导空格 + ≥3 连续 ` 或 ~；闭围栏须同字符
 *   且长度 ≥ 开围栏；未闭合围栏至文档尾全部排除；
 * - 行内代码排除 = 行首锚定天然达成（`` `- [ ] 假项` `` 行首是反引号，不匹配）；
 * - 缩进折算：前导空白折算空格数（tab = 2 空格），indentLevel = floor(折算空格数 / 2)，无上限；
 * - 空文本项（`] ` 后无内容或纯空白）跳过（噪音口径，PRD 明示）；
 * - text 原样保留反引号等语法字符（不剥离——UNCLEAR-9：定位失败自然降级正常打开兜底）；
 * - collectTodos 模块级单条目引用缓存（buildLinkGraph 先例）；仅活跃区（调用方传 store.notes，
 *   trashNotes 不扫描——待办视图数据源 = 内存 notes 全量 body，C01 反链全量扫描先例）。
 */
import type { Note } from '../../shared/types';

/** 单条待办项（TodoItem 契约见设计 1.13.1） */
export interface TodoItem {
  /** 来源笔记 id */
  noteId: string;
  /** 任务项文本（`] ` 之后原样 trim；反引号不剥离——UNCLEAR-9） */
  text: string;
  /** [x]/[X] → true；[ ] → false（大小写仅 x/X 两态，GFM 口径） */
  checked: boolean;
  /** 前导空白折算（tab=2 空格）floor(/2)——D5 口径；无上限（嵌套多深算多深） */
  indentLevel: number;
  /** 单篇内文档序从 0 起 */
  orderIndex: number;
}

/** GFM 任务行：行首（≤任意前导空白）+ [-*+] 标记 + `[ ]`/`[x]`/`[X]` + 空格 + 文本 */
const TASK_LINE_RE = /^([ \t]*)([-*+]) \[( |x|X)\] (.*)$/;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（headings.ts/preview-text.ts 同口径） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * 单篇提取：围栏内任务行一律不提取；空文本项跳过；orderIndex 为提取结果内文档序（0 起）。
 */
export function extractTodos(noteId: string, body: string): TodoItem[] {
  const lines = body.split('\n');
  const result: TodoItem[] = [];
  /** 围栏态：开围栏字符与长度（闭围栏须同字符且 ≥ 开长度；未闭合至文档尾） */
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;

  for (const line of lines) {
    // ---- 围栏内：任务行不提取，只找闭围栏 ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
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
      continue;
    }
    // ---- 任务行判定（行首锚定：行内代码形态天然排除）----
    const m = TASK_LINE_RE.exec(line);
    if (m === null) continue;
    const text = m[4].trim();
    if (text.length === 0) continue; // 空文本项跳过（噪音口径，PRD 明示）
    // 前导空白折算：tab = 2 空格；indentLevel = floor(折算空格数 / 2)
    const indent = m[1].replace(/\t/g, '  ').length;
    result.push({
      noteId,
      text,
      checked: m[3] === 'x' || m[3] === 'X',
      indentLevel: Math.floor(indent / 2),
      orderIndex: result.length
    });
  }
  return result;
}

/** 模块级单条目缓存（buildLinkGraph 先例）：notes 数组引用为键，引用相同直接返回（O(1)） */
let lastNotes: Note[] | null = null;
let lastTodos: TodoItem[] | null = null;

/**
 * 全量收集（活跃区 notes 序；调用方传 store.notes——trashNotes 不扫描）。
 * watcher 刷新/增删改导致 notes 新引用时重算一次，成本 = O(Σ 全笔记 body)——
 * 个人知识库规模毫秒级（C01 先例已验证）。
 */
export function collectTodos(notes: Note[]): TodoItem[] {
  if (lastNotes === notes && lastTodos !== null) return lastTodos;
  const result: TodoItem[] = [];
  for (const note of notes) {
    result.push(...extractTodos(note.meta.id, note.body));
  }
  lastNotes = notes;
  lastTodos = result;
  return result;
}

/** 按完成态稳定分组结果（0.13.0 批次 5-2 C51，设计 1.5）：未完成组在前、已完成组在后（OQ8 采纳） */
export interface TodoGroups {
  pending: TodoItem[];
  done: TodoItem[];
}

/**
 * 按完成态稳定分组（0.13.0 批次 5-2 C51，设计 1.5）：未完成组在前、已完成组在后（OQ8 采纳）；
 * 组内保持输入序（collectTodos 输出序——笔记序 + orderIndex，零新排序语义）；
 * 永不做原地修改（返回新数组；filter 天然保序稳定）。
 */
export function groupTodosByCompletion(todos: TodoItem[]): TodoGroups {
  return {
    pending: todos.filter((t) => !t.checked),
    done: todos.filter((t) => t.checked)
  };
}