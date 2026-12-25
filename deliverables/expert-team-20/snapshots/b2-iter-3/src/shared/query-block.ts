/**
 * C87 文内查询块纯函数模块（v0.18.0 批 2 iter-3；spec §5「C87 解析」锁定落位 shared/）：
 * 零依赖、零 DOM、零 store、零 electron——node 环境直接单测（批 1 shared 纯模块体例同款；
 * search-syntax 同层内部模块 import——外部依赖零新增 ADR-001 红线延续）。
 *
 * 语法载体（编排者 2026-12-23 预裁定中转① + DESIGN §3.1 C-4 提案锁定 + system-design §3.1
 * 对齐锁定）：info string 为 query 的围栏代码块——```query 与 ~~~query 变体同族（FENCE_RE
 * ~{3,} 同口径——wiki-refs/wiki-links 逐模块同口径副本先例）；判定 = 围栏 info string 首段
 * trim + toLowerCase 全等 QUERY_BLOCK_LANG（system-design §3.1 大小写不敏感口径——测试未钉
 * 面，test-plan §7.2 待定项 2 以设计文档收敛）。围栏排除口径天然复用理由四点见 DESIGN §3.1。
 *
 * 模块面分工（契约源 = QA 先写 query-block.test.ts 11 例 + test-plan §5 iter-3 行；API 命名
 * 冲突时 D-1 纪律「机械改址语义零改动」——测试契约为约束面）：
 * - extractQueryBlocks：源文本围栏扫描（测试契约面——C87-① 围栏识别/内容原样/lineIndex/
 *   orderIndex 断言；system-design §3.2 否决之 extractQueryBlockQueries 系不同名零消费者
 *   预扫描辅助——该否决名未建件，否决理由登记尊重）。
 * - runQueryBlock：纯操作符路径（路 B）数据面——buildOperatorHits 同源（sort/shape 既有
 *   口径零重实现——oracle 等价测试契约）；cap 内化（QUERY_BLOCK_RESULT_LIMIT）+ total
 *   （cap 前全量命中数——头部计数「查询结果 · N 篇」与 cap 尾行「共 N 条」数据源，
 *   system-design §3.4/§3.3；测试契约四字段 status/errorKind/hits/truncated 原样只增）。
 *   含自由词查询（textTokens 非空）= 渲染层索引路径编排面（kb.searchQuery +
 *   filterHitsBySyntax——SearchBar doSearch 先例同款两路编排）；matchesSyntax 不消费
 *   textTokens（既有口径）——本函数不承接该面（调用方路由责任）。
 * - parseQueryBlockInput / isQueryBlockLang / buildQueryBlockTruncationNotice /
 *   QUERY_BLOCK_LANG：system-design §3.2 设计侧 API（消费者 = QueryBlock 组件渲染编排
 *   与 ViewerEditor pre 拦截——真实消费者在位，零过度工程）。
 *
 * 错误态口径（system-design §3.5 + DESIGN §3.4 ①「发生了什么 + 怎么修」文案公式之数据面）：
 * 空值标记族（emptyTag/emptyType/emptyExclude/emptyTask——search-syntax AST 标志同源）→
 * status 'error' + errorKind 各归其位 + 零命中 AND 短路（空候选集诚实——matchesSyntax
 * 首检同口径）；空表达式（trim 后空）→ errorKind 'empty'（test-plan §7.2 待定项 1 收敛：
 * system-design §3.5「空表达式 → 错误态」非全命中）；非法 type 值归并 emptyType
 * （search-syntax 既有口径）；多标志并存优先级 = AST 声明序 emptyTag → emptyType →
 * emptyExclude → emptyTask（确定性口径——测试逐案单标志面零碰撞）。
 */
import { buildOperatorHits, parseSearchSyntax, type SearchSyntaxAst } from './search-syntax';
import type { Note, SearchHit } from './types';

/** 围栏 info-string 词法单源（system-design §3.1/§3.2——C-4 裁定词法；'query' 全等判定基准） */
export const QUERY_BLOCK_LANG = 'query';

/** 结果上限（C-5 锁定 10——设计侧建议值架构常量可校；测试 QUERY_BLOCK_RESULT_LIMIT=10 钉死。
 *  命名收敛登记：system-design §3.2 提案名 QUERY_BLOCK_MAX_RESULTS 归并测试契约名
 *  QUERY_BLOCK_RESULT_LIMIT——test-plan §5 iter-3 行与测试头注同源命名，语义同一 cap 10） */
export const QUERY_BLOCK_RESULT_LIMIT = 10;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（wiki-refs/wiki-links 逐模块同口径副本先例——本模块第三副本） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 查询块标记（extractQueryBlocks 产物——测试契约面四字段） */
export interface QueryBlockMarker {
  /** 围栏内容整体原样（零 trim——scanTokens 空白切分天然兼容多行；DESIGN §3.2 查询文本口径） */
  query: string;
  /** 围栏 info string 原形态（零变换——'```query' 行 '```' 后余段原样；判定经 isQueryBlockLang） */
  info: string;
  /** 围栏起始行号（0 起——extractBodyLinks lineIndex 同族口径） */
  lineIndex: number;
  /** 文档序号（0 起——查询块出现序） */
  orderIndex: number;
}

/** 错误态分类（system-design §3.5——空值标记族四枚 search-syntax AST 标志同源 + 空表达式收敛枚） */
export type QueryBlockErrorKind = 'empty' | 'emptyTag' | 'emptyType' | 'emptyExclude' | 'emptyTask';

/** runQueryBlock 产物（测试契约四字段 status/errorKind/hits/truncated 原样 + total 数据面只增——头注分工节登记） */
export interface QueryBlockResult {
  status: 'ok' | 'error';
  /** 命中列表（错误态 = 空数组 AND 短路；ok 态 = cap 后 ≤ QUERY_BLOCK_RESULT_LIMIT——sort/shape 既有口径） */
  hits: SearchHit[];
  /** 全量命中数（cap 前——头部计数「查询结果 · N 篇」与 cap 尾行「共 N 条」数据源；system-design §3.4 头部计数 = 总命中数 N） */
  total: number;
  /** 截断标志（> LIMIT 才截断——恰上限零截断界值测试钉死；cap 是展示面非查询面诚实披露） */
  truncated: boolean;
  /** 错误态分类（仅 status='error' 时有值——渲染层错误文案映射数据源） */
  errorKind?: QueryBlockErrorKind;
}

/** parseQueryBlockInput 产物（system-design §3.2 签名 verbatim——渲染层错误态分类预检面） */
export type QueryBlockInputParse =
  | { ok: true; input: string }
  | { ok: false; reason: 'empty' | 'incomplete'; detail?: string };

/**
 * 围栏 info string 判定（词法单源）：首段 trim + toLowerCase 全等 QUERY_BLOCK_LANG
 * （system-design §3.1 判定规则；'queryx'/空 info/其他语言名零命中——正文代码块回归渲染面）。
 */
export function isQueryBlockLang(info: string): boolean {
  const first = info.trim().split(/\s+/)[0] ?? '';
  return first.toLowerCase() === QUERY_BLOCK_LANG;
}

/**
 * 围栏内容解析预检（system-design §3.2/§3.5——渲染层错误态分流数据面）：
 * 空表达式（trim 后空）→ reason 'empty'（文案「查询条件不完整：请提供搜索表达式」数据前提）；
 * 空值/非法标记族 → reason 'incomplete' + detail = 前缀标签（「{prefix} 需要值」文案公式
 * 数据源——emptyTag→'tag:' / emptyType→'type:' / emptyTask→'task:' / emptyExclude→'-'，
 * 与 firstEmptyKind 同优先级序）；合法 → ok + input（trim 后查询串——parseSearchSyntax
 * 调用方已 trim 口径同款）。
 */
export function parseQueryBlockInput(raw: string): QueryBlockInputParse {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: 'empty' };
  }
  const kind = firstEmptyKind(parseSearchSyntax(trimmed));
  if (kind === null) {
    return { ok: true, input: trimmed };
  }
  const detail = kind === 'emptyTag' ? 'tag:' : kind === 'emptyType' ? 'type:' : kind === 'emptyTask' ? 'task:' : '-';
  return { ok: false, reason: 'incomplete', detail };
}

/**
 * cap 尾行截断提示（system-design §3.3——「仅显示前 10 条结果（共 N 条）」诚实披露：
 * cap 是展示面非查询面，count 来自全量命中；C76 截断披露同哲学禁虚构全量）。
 */
export function buildQueryBlockTruncationNotice(shown: number, total: number): string {
  return `仅显示前 ${shown} 条结果（共 ${total} 条）`;
}

/** 空值标志优先级判定（AST 声明序确定性——多标志并存取首枚；无标志 → null） */
function firstEmptyKind(ast: SearchSyntaxAst): QueryBlockErrorKind | null {
  if (ast.emptyTag) return 'emptyTag';
  if (ast.emptyType) return 'emptyType';
  if (ast.emptyExclude) return 'emptyExclude';
  if (ast.emptyTask) return 'emptyTask';
  return null;
}

/**
 * 源文本查询块提取（FENCE_RE 状态机口径沿 wiki-refs/wiki-links 逐模块同口径副本先例）：
 * - 围栏开（≤3 前导空格 + ≥3 连续同字符）：info 首段判定 query 词法族 → 入查询块态收集
 *   内容行；非 query info（js/无 info/queryx 等）零识别但照常进入围栏态（内容行跳过——
 *   普通代码块回归正文渲染零误吞）；
 * - 闭围栏（同字符且长度 ≥ 开围栏，≤3 前导空格 + 尾随空白）：查询块态 → 落定产出标记；
 * - 未闭合查询块：至文档尾落定（FENCE_RE 族「未闭合至文档尾」自然语义——测试未钉面登记）；
 * - 嵌套围栏不支持：内层同字符闭围栏终止外层（围栏状态机天然语义——system-design §3.1 登记）。
 */
export function extractQueryBlocks(body: string): QueryBlockMarker[] {
  const lines = body.split('\n');
  const result: QueryBlockMarker[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  let queryOpen = false;
  let queryStartLine = 0;
  let queryInfo = '';
  let content: string[] = [];
  let orderIndex = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // ---- 围栏内：查询块态收集内容行；非查询围栏纯跳过（未闭合至文档尾自然语义）----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      if (fenceCloseRe.test(line)) {
        if (queryOpen) {
          result.push({ query: content.join('\n'), info: queryInfo, lineIndex: queryStartLine, orderIndex });
          orderIndex += 1;
          queryOpen = false;
          content = [];
        }
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      } else if (queryOpen) {
        content.push(line);
      }
      continue;
    }
    // ---- 围栏外：围栏开判定（query 词法族入查询块态；其余入普通围栏态跳过内容）----
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      const info = line.slice(fence[0].length);
      if (isQueryBlockLang(info)) {
        queryOpen = true;
        queryStartLine = i;
        queryInfo = info;
        content = [];
      }
    }
  }
  // 未闭合查询块收尾（至文档尾——FENCE_RE 族自然语义；非查询围栏未闭合零产出）
  if (queryOpen) {
    result.push({ query: content.join('\n'), info: queryInfo, lineIndex: queryStartLine, orderIndex });
  }
  return result;
}

/**
 * 查询块执行（纯操作符路径路 B 数据面——测试契约）：
 * 空表达式/空值标记族 → error（errorKind 各归其位 + 零命中 AND 短路）；合法 →
 * buildOperatorHits 同源命中（sort/shape 既有口径——updatedAt 倒序显式排序）+ cap 内化
 * （> QUERY_BLOCK_RESULT_LIMIT 截断 + truncated 标志；total = cap 前全量命中数）。
 * 全形态零抛错（块级隔离异常安全数据面——「不得阻断其余正文渲染」纯函数侧前提）。
 * 含自由词查询请经渲染层索引路径编排（头注分工节——matchesSyntax 不消费 textTokens）。
 */
export function runQueryBlock(notes: Note[], query: string): QueryBlockResult {
  const raw = query.trim();
  if (raw.length === 0) {
    // 空表达式（§7.2 待定项 1 收敛——system-design §3.5 错误态非全命中）
    return { status: 'error', hits: [], total: 0, truncated: false, errorKind: 'empty' };
  }
  const ast = parseSearchSyntax(raw);
  const kind = firstEmptyKind(ast);
  if (kind !== null) {
    // 空值/非法标记 → 错误态零命中 AND 短路（空候选集诚实——matchesSyntax 首检同口径）
    return { status: 'error', hits: [], total: 0, truncated: false, errorKind: kind };
  }
  const hits = buildOperatorHits(notes, ast);
  const total = hits.length;
  if (total > QUERY_BLOCK_RESULT_LIMIT) {
    return { status: 'ok', hits: hits.slice(0, QUERY_BLOCK_RESULT_LIMIT), total, truncated: true };
  }
  return { status: 'ok', hits, total, truncated: false };
}