/**
 * 搜索语法操作符解析与后置过滤纯函数族（0.14.0 批次 3 C53 P0，设计 1.10/D1）：零依赖、零 DOM、
 * 零 store、零 electron——node 环境直接单测。落位 shared/ 判定（D1）：C57 P2 MCP search_knowledge
 * 参数双端同源预留 + query-history 先例同向；消费方为渲染层 SearchBar doSearch 增量分支。
 *
 * **索引层零触碰红线**：tokenizer/InvertedIndex/search-service/limit 50 全零改动——操作符解析与
 * 后置过滤全部纯函数下沉本模块；token 路径经既有 kb.search 得候选后内存过滤（Note.body 全量在
 * 内存零 IPC，C01 先例）；索引路径后置过滤后条数可能 < 50——如实缩减非缺陷（OQ1③ 批准口径）。
 *
 * 词法口径（0.15.0 批次 4 C63 收口，D1 钉死，单测钉死——scanTokens 引号感知单遍扫描）：
 * - `"` 起至下一 `"` 止（含两端）= 一个短语——**引号内允许空格**（Obsidian `"star wars"` 口径）；
 *   引号内一律按字面取值（含 tag:/type: 前缀字面、含保留字与 `-` 字面，无转义语法；slice(1,-1)
 *   等价口径不变）；**引号作 token 边界**：引号字符出现处即当前普通段结束点（`a"b c"d` → 普通段
 *   `a` + 短语 `b c` + 普通段 `d`；邻接不产生空 token）；
 * - 未闭合引号 → 该 `"` 按普通字符并入当前累积段继续扫描（现状容错形态逐字保持：
 *   `报销 "季度 总结` → textTokens ['报销', '"季度', '总结']）；
 * - 非引号文本仍按空白切分；普通查询恒等：无引号查询产出全普通 token → textTokens = 原词、其余空
 *   （与 v0.14.0 字节级恒等——收口只改提取不改匹配）；
 * - tag:/type: 前缀判定仅施于非引号 token（引号内字面口径零变更）；前缀判定 = token 起始段
 *   （toLowerCase() 后 startsWith——操作符名大小写不敏感，TAG:报销 合法）；值 = 前缀后剩余段
 *   trim；空值 → emptyTag/emptyType 标志；
 * - type 值大小写不敏感（枚举 NoteType 全集 VALID_NOTE_TYPES 单一来源）；非法值归并 emptyType；
 * - 组合语义：跨类型 = AND、同类型多值 = OR；emptyTag/emptyType 任一 true → 整体空候选集
 *   （零结果诚实口径——matchesSyntax 首检，filter/build 消费方一致）；textTokens 保持输入序。
 *
 * 匹配口径（matchesSyntax 单一来源——filter 与 build 共用，口径漂移零风险）：
 * - tag = note.meta.tags.includes(值)（大小写敏感精确——与侧栏过滤/sanitizeTags 口径一致）；
 * - type = ast.types.includes(note.meta.type)（枚举）；
 * - 短语 = 任一短语对 note.body 大小写不敏感子串（C37/C48 口径一致；body 原文匹配不做围栏
 *   排除——搜索为全文语义，C37 文内搜索对围栏内文本同样命中，口径单测钉死）。
 */
import { VALID_NOTE_TYPES } from './constants';
import { extractTodos } from './todo-extract';
import type { Note, NoteType, SearchHit } from './types';

/** 解析产物 AST（D1 钉死结构；emptyTag/emptyType/emptyExclude 为「空候选集贡献」标志——AND 短路语义） */
export interface SearchSyntaxAst {
  /** 普通文本词（保持输入序——供索引路径 join(' ') 原样下发） */
  textTokens: string[];
  /** tag: 值清单（同型多值 OR；大小写敏感精确匹配） */
  tags: string[];
  /** type: 值清单（同型多值 OR；枚举 NoteType） */
  types: NoteType[];
  /** "精确短语" 清单（同型多值 OR；body 大小写不敏感子串） */
  phrases: string[];
  /** -词 排除清单（0.15.0 批次 4 C64，D2：同型多值 = 合取否定 AND；body 大小写不敏感子串） */
  excludes: string[];
  /** -tag:值 排除清单（0.15.0 批次 4 C64；值口径与 tag: 一致——trim + 大小写敏感精确） */
  excludedTags: string[];
  /** task:/task-todo:/task-done: 任务条件清单（0.15.0 批次 4 C65，D2：三前缀同族 OR——
   *  scope 三态 × term 大小写不敏感子串；extractTodos 资产口径联动——围栏排除/GFM 两态） */
  tasks: Array<{ scope: 'any' | 'todo' | 'done'; term: string }>;
  /** tag: 空值标志（true → 整体空候选集——零结果诚实） */
  emptyTag: boolean;
  /** type: 空值/非法枚举值标志（true → 整体空候选集） */
  emptyType: boolean;
  /** 排除空值标志（0.15.0 批次 4 C64：`-`/`-tag:` 空值 → true → 整体空候选集诚实） */
  emptyExclude: boolean;
  /** 任务空值标志（0.15.0 批次 4 C65：task: 空 term → true → 整体空候选集诚实） */
  emptyTask: boolean;
}

/** 词法扫描 token（scanTokens 私有产物）：text = 段字面；quoted = true 时引号内短语（可含空格） */
interface ScanToken {
  text: string;
  quoted: boolean;
}

/**
 * 引号感知单遍扫描（0.15.0 批次 4 C63 词法收口，D1）：
 * - 遇 `"` 进入引号态向后寻找下一个 `"`：找到 → 产出引号间字面短语 token（引号内允许空格、
 *   一律字面）；未找到（未闭合）→ 该 `"` 按普通字符并入当前累积段继续扫描（现状容错形态）；
 * - 引号作 token 边界：引号字符出现处即当前普通段结束点（邻接不产生空 token）；
 * - 普通态按空白切分累积——无引号查询产出全 { quoted: false } token（恒等口径）。
 */
function scanTokens(raw: string): ScanToken[] {
  const tokens: ScanToken[] = [];
  let cursor = 0;
  let current = '';
  const flush = (): void => {
    if (current.length > 0) {
      tokens.push({ text: current, quoted: false });
      current = '';
    }
  };
  while (cursor < raw.length) {
    const ch = raw[cursor];
    if (ch === '"') {
      const close = raw.indexOf('"', cursor + 1);
      if (close === -1) {
        // 未闭合：引号按普通字符并入当前累积段继续扫描（现状容错形态零回归——D1 交互口径）
        current += '"';
        cursor += 1;
      } else {
        flush(); // 引号作 token 边界——闭合引号成对时当前普通段在此结束
        tokens.push({ text: raw.slice(cursor + 1, close), quoted: true });
        cursor = close + 1;
      }
    } else if (/\s/.test(ch)) {
      flush();
      cursor += 1;
    } else {
      current += ch;
      cursor += 1;
    }
  }
  flush();
  return tokens;
}

/**
 * 解析原始查询串为 AST（纯提取零过滤——普通查询恒等：textTokens = 原词、其余空）。
 * @param raw 原始查询串（调用方已 trim；内部经 scanTokens 引号感知词法扫描）
 */
export function parseSearchSyntax(raw: string): SearchSyntaxAst {
  const ast: SearchSyntaxAst = {
    textTokens: [],
    tags: [],
    types: [],
    phrases: [],
    excludes: [],
    excludedTags: [],
    tasks: [],
    emptyTag: false,
    emptyType: false,
    emptyExclude: false,
    emptyTask: false
  };
  // 引号感知扫描 → 逐 token 消费：引号短语 → phrases（前缀判定跳过——引号内字面零变更）；
  // 普通 token → tag:/type: 前缀判定链 → textToken 兜底
  for (const token of scanTokens(raw)) {
    if (token.quoted) {
      // 引号内一律按字面取值（含 tag:/type: 前缀字面、保留字与 `-` 字面——无转义语法）
      ast.phrases.push(token.text);
      continue;
    }
    const lower = token.text.toLowerCase();
    if (lower.startsWith('tag:')) {
      const value = token.text.slice(4).trim();
      if (value.length === 0) {
        ast.emptyTag = true; // 空值 → 空候选集贡献标志
      } else {
        ast.tags.push(value); // 大小写敏感精确（原样保留值形态）
      }
      continue;
    }
    if (lower.startsWith('type:')) {
      const value = token.text.slice(5).trim();
      if (value.length === 0) {
        ast.emptyType = true;
        continue;
      }
      const normalized = value.toLowerCase(); // type 值大小写不敏感（枚举）
      if ((VALID_NOTE_TYPES as readonly string[]).includes(normalized)) {
        ast.types.push(normalized as NoteType);
      } else {
        ast.emptyType = true; // 非法枚举值归并 emptyType（两态口径单测分列——空值/非法值同空集）
      }
      continue;
    }
    // - 前缀排除判定（0.15.0 批次 4 C64，D2——引号感知词法地基 T03：quoted 永不进本支，
    // 引号内 `-` 字面天然成立；`--词` 仅剥首个 `-` 余下原样；词中 `-`（abc-def）非起始不命中）
    if (token.text.startsWith('-')) {
      const rest = token.text.slice(1);
      if (rest.toLowerCase().startsWith('tag:')) {
        const value = rest.slice(4).trim();
        if (value.length === 0) {
          ast.emptyExclude = true; // -tag: 空值 → 空候选集诚实（emptyTag 族同族）
        } else {
          ast.excludedTags.push(value); // 值口径与 tag: 一致（trim + 大小写敏感精确）
        }
        continue;
      }
      if (rest.length === 0) {
        ast.emptyExclude = true; // `-` 裸词 → 空候选集诚实
      } else {
        ast.excludes.push(rest); // 排除词（含 `--词` 剥首个后的 `-词` 原样形态）
      }
      continue;
    }
    // task 三前缀判定（0.15.0 批次 4 C65，D2——判定序长前缀先判防御性钉死：task-todo:/
    // task-done: 先于 task:；三前缀互斥无碰撞——`task-todo:` 第 7 字符 `-` ≠ `:` 天然不以
    // `task:` 起始；lowercase 域判定——TASK:/Task-Todo: 合法（tag: 族口径）；term = 前缀后
    // 剩余段 trim，单 token 内段不跨空白（UNCLEAR-2——含空格需求引号包裹为短语场景））
    const taskMatch = /^(task-todo:|task-done:|task:)/.exec(lower);
    if (taskMatch !== null) {
      const prefix = taskMatch[1];
      const scope: 'todo' | 'done' | 'any' = prefix === 'task-todo:' ? 'todo' : prefix === 'task-done:' ? 'done' : 'any';
      const term = token.text.slice(prefix.length).trim();
      if (term.length === 0) {
        ast.emptyTask = true; // 空 term → 空候选集诚实（emptyTag/emptyExclude 族同族）
      } else {
        ast.tasks.push({ scope, term }); // 同族多值 OR 由 matchesSyntax some 语义承担
      }
      continue;
    }
    ast.textTokens.push(token.text); // 普通词（含未闭合引号原样容错形态）保持输入序
  }
  return ast;
}

/**
 * 单笔记判定单一来源（filterHitsBySyntax 与 buildOperatorHits 共用——口径漂移零风险）：
 * empty 标志首检（空候选集诚实——C64 扩展 emptyExclude）→ tag 精确大小写敏感（同型 OR）
 * → type 枚举（同型 OR）→ 短语 body 大小写不敏感子串（同型 OR；围栏不排除——全文语义）
 * → 排除检查（C64，D2：excludes body 不敏感子串**合取否定 AND**——任一命中即 false；
 * excludedTags 精确大小写敏感）→ true。跨类型 AND。
 *
 * 口径差异如实记录（非缺陷）：正向词 = 索引族（search-service content = summary+tags+url+body）；
 * 排除/短语 = body 全文族——C53 口径族既有差异延续。
 */
export function matchesSyntax(note: Note, ast: SearchSyntaxAst): boolean {
  if (ast.emptyTag || ast.emptyType || ast.emptyExclude || ast.emptyTask) return false; // 空值 → 整体空候选集（AND 短路）
  if (ast.tags.length > 0 && !ast.tags.some((tag) => note.meta.tags.includes(tag))) return false;
  if (ast.types.length > 0 && !ast.types.includes(note.meta.type)) return false;
  if (ast.phrases.length > 0) {
    const lowerBody = note.body.toLowerCase();
    if (!ast.phrases.some((phrase) => lowerBody.includes(phrase.toLowerCase()))) return false;
  }
  // 排除检查（C64 合取否定——与正向同型 OR 区分：`-a -b` = 不含 a 且不含 b，任一命中即排除）
  if (ast.excludes.length > 0) {
    const lowerBody = note.body.toLowerCase();
    if (ast.excludes.some((word) => lowerBody.includes(word.toLowerCase()))) return false;
  }
  if (ast.excludedTags.length > 0 && ast.excludedTags.some((tag) => note.meta.tags.includes(tag))) return false;
  // 任务条件（C65，D2：extractTodos 单笔记单调用——多 task 条件复用同数组；scope 三态
  // any/todo/done × term 大小写不敏感子串；同族 OR = some 语义；围栏排除 = 资产口径联动）
  if (ast.tasks.length > 0) {
    const items = extractTodos(note.meta.id, note.body);
    const ok = ast.tasks.some((t) => {
      const lowerTerm = t.term.toLowerCase();
      return items.some((item) => {
        if (t.scope === 'todo' && item.checked) return false;
        if (t.scope === 'done' && !item.checked) return false;
        return item.text.toLowerCase().includes(lowerTerm);
      });
    });
    if (!ok) return false;
  }
  return true;
}

/**
 * token 路径后置过滤（D1 编排）：既有 kb.search 候选（索引路径口径零改动——多词 AND 语义由
 * textTokens 承载、limit 50 原样）经 matchesSyntax 逐一过滤；命中而内存无对应笔记（极端竞态）
 * → 剔除（诚实口径）。返回新数组（不可变）。
 */
export function filterHitsBySyntax(hits: SearchHit[], notes: Note[], ast: SearchSyntaxAst): SearchHit[] {
  const byId = new Map(notes.map((note) => [note.meta.id, note]));
  return hits.filter((hit) => {
    const note = byId.get(hit.id);
    if (note === undefined) return false;
    return matchesSyntax(note, ast);
  });
}

/**
 * 纯操作符路径候选构造（D1 编排）：全活跃笔记（store.notes——不含回收站，trashNotes 独立切片
 * 天然排除）经 matchesSyntax 过滤 → 映射 { id, snippet: '', score: 0 }（snippet 恒空串——
 * 不产生新 snippet 路径，ItemList 既有 Highlighted 空串渲染空摘要行）→ **显式按 updatedAt 倒序
 * 排序**（store.notes 现序即倒序——显式排序为 sort 配置漂移防御，口径单测钉死；相等保持原序稳定）。
 */
export function buildOperatorHits(notes: Note[], ast: SearchSyntaxAst): SearchHit[] {
  const matched = notes.filter((note) => matchesSyntax(note, ast));
  matched.sort((a, b) => {
    // ISO 8601 UTC 同形态字典序即时间序；相等返回 0（稳定排序保 store.notes 原序）
    if (a.meta.updatedAt === b.meta.updatedAt) return 0;
    return a.meta.updatedAt < b.meta.updatedAt ? 1 : -1;
  });
  return matched.map((note) => ({ id: note.meta.id, snippet: '', score: 0 }));
}