/**
 * 搜索语法操作符解析与后置过滤纯函数族（0.14.0 批次 3 C53 P0，设计 1.10/D1）：零依赖、零 DOM、
 * 零 store、零 electron——node 环境直接单测。落位 shared/ 判定（D1）：C57 P2 MCP search_knowledge
 * 参数双端同源预留 + query-history 先例同向；消费方为渲染层 SearchBar doSearch 增量分支。
 *
 * **索引层零触碰红线**：tokenizer/InvertedIndex/search-service/limit 50 全零改动——操作符解析与
 * 后置过滤全部纯函数下沉本模块；token 路径经既有 kb.search 得候选后内存过滤（Note.body 全量在
 * 内存零 IPC，C01 先例）；索引路径后置过滤后条数可能 < 50——如实缩减非缺陷（OQ1③ 批准口径）。
 *
 * 词法口径（D1 钉死，单测钉死）：
 * - 查询串按空白切分扫描；`"…"` 双引号段 = 精确短语（引号内一律按字面取值——含 tag:/type:
 *   前缀字面、含保留字，无转义语法；未闭合引号 → 该 token 原样容错为普通 textToken，
 *   不吞后续已切分 token——切分先行扫描序天然达成）；
 * - tag:/type: 前缀判定 = token 起始段（toLowerCase() 后 startsWith——操作符名大小写不敏感，
 *   TAG:报销 合法）；值 = 前缀后剩余段 trim；空值 → emptyTag/emptyType 标志；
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
import type { Note, NoteType, SearchHit } from './types';

/** 解析产物 AST（D1 钉死结构；emptyTag/emptyType 为「空候选集贡献」标志——AND 短路语义） */
export interface SearchSyntaxAst {
  /** 普通文本词（保持输入序——供索引路径 join(' ') 原样下发） */
  textTokens: string[];
  /** tag: 值清单（同型多值 OR；大小写敏感精确匹配） */
  tags: string[];
  /** type: 值清单（同型多值 OR；枚举 NoteType） */
  types: NoteType[];
  /** "精确短语" 清单（同型多值 OR；body 大小写不敏感子串） */
  phrases: string[];
  /** tag: 空值标志（true → 整体空候选集——零结果诚实） */
  emptyTag: boolean;
  /** type: 空值/非法枚举值标志（true → 整体空候选集） */
  emptyType: boolean;
}

/** 双引号段判定：token 以 `"` 起且以 `"` 止（长度 ≥2）→ 引号内字面短语 */
function isQuotedSegment(token: string): boolean {
  return token.length >= 2 && token.startsWith('"') && token.endsWith('"');
}

/**
 * 解析原始查询串为 AST（纯提取零过滤——普通查询恒等：textTokens = 原词、其余空）。
 * @param raw 原始查询串（调用方已 trim；内部按空白切分扫描）
 */
export function parseSearchSyntax(raw: string): SearchSyntaxAst {
  const ast: SearchSyntaxAst = {
    textTokens: [],
    tags: [],
    types: [],
    phrases: [],
    emptyTag: false,
    emptyType: false
  };
  // 空白切分（split 天然滤空段）→ 逐 token 扫描：引号段 → 短语；tag:/type: 前缀 → 操作符；其余 → textToken
  for (const token of raw.split(/\s+/)) {
    if (token.length === 0) continue;
    if (isQuotedSegment(token)) {
      // 引号内一律按字面取值（含 tag:/type: 前缀字面与保留字——无转义语法）；
      // 未闭合引号 token（startsWith '"' 非成对）不入本支——落入 textToken 原样容错
      ast.phrases.push(token.slice(1, -1));
      continue;
    }
    const lower = token.toLowerCase();
    if (lower.startsWith('tag:')) {
      const value = token.slice(4).trim();
      if (value.length === 0) {
        ast.emptyTag = true; // 空值 → 空候选集贡献标志
      } else {
        ast.tags.push(value); // 大小写敏感精确（原样保留值形态）
      }
      continue;
    }
    if (lower.startsWith('type:')) {
      const value = token.slice(5).trim();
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
    ast.textTokens.push(token); // 普通词（含未闭合引号原样容错形态）保持输入序
  }
  return ast;
}

/**
 * 单笔记判定单一来源（filterHitsBySyntax 与 buildOperatorHits 共用——口径漂移零风险）：
 * emptyTag/emptyType 首检（空候选集诚实）→ tag 精确大小写敏感（同型 OR）→ type 枚举（同型 OR）
 * → 短语 body 大小写不敏感子串（同型 OR；围栏不排除——全文语义）。跨类型 AND。
 */
export function matchesSyntax(note: Note, ast: SearchSyntaxAst): boolean {
  if (ast.emptyTag || ast.emptyType) return false; // 空值/非法值 → 整体空候选集（AND 短路）
  if (ast.tags.length > 0 && !ast.tags.some((tag) => note.meta.tags.includes(tag))) return false;
  if (ast.types.length > 0 && !ast.types.includes(note.meta.type)) return false;
  if (ast.phrases.length > 0) {
    const lowerBody = note.body.toLowerCase();
    if (!ast.phrases.some((phrase) => lowerBody.includes(phrase.toLowerCase()))) return false;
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