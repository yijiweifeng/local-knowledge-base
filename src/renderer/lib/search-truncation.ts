/**
 * 搜索结果截断披露（0.16.0 批次 5 C76，T02，设计 D2——渲染层启发式零核心改动）：
 * 触发口径 = 命中数 ≥ SEARCH_DEFAULT_LIMIT(50) ∧ 非纯操作符路径（searchQuery 重解析
 * parseSearchSyntax：hasOps ∧ textTokens 空 → buildOperatorHits 全量无截断 → 抑制）；
 * 计数口径 = 原始 searchHits.length（索引层截断面 slice(0,50)——非 header 高级过滤后计数，
 * UNCLEAR-2 如实登记）；恰 50 条诚实登记（OQ4②——启发式无法区分「恰满/截断」，文案仍为有效建议）。
 * 路径态判定依据（D2 重解析正确性论证）：混合查询派生串 = token join（重解析必判「可截断」——
 * 操作符词已被 SearchBar parseSearchSyntax 消费不可能成为 textToken）；纯操作符 = 原串
 * （重解析恢复 hasOps ∧ 空 textTokens → 抑制正确）；空短路查询 hits = [] 天然不触发。
 * search-service/契约零触碰（零新 store 字段——重解析方案零生命周期纪律）。
 */
import { parseSearchSyntax } from '../../shared/search-syntax';
import { SEARCH_DEFAULT_LIMIT } from '../../shared/constants';

/** 文案定稿（PRD 逐字）：n = SEARCH_DEFAULT_LIMIT 常量单一来源注入 */
function buildTruncationText(limit: number): string {
  return `已显示前 ${limit} 条结果，细化搜索词可更精确。`;
}

/**
 * 截断提示文案构建（纯函数——node 可单测；lib 零 DOM 约定）。
 * @param hitCount 原始命中数（searchHits.length——索引层截断面口径）
 * @param searchQuery 当前搜索查询串（SearchBar searchQuery 派生口径——token 串或原串）
 * @returns 提示文案；不满足触发口径（<50 / 纯操作符路径 / 空查询）返回 null
 */
export function buildTruncationNotice(hitCount: number, searchQuery: string): string | null {
  if (hitCount < SEARCH_DEFAULT_LIMIT) return null;
  const ast = parseSearchSyntax(searchQuery.trim());
  // hasOps 判定与 SearchBar doSearch 同口径（十字段——C53/C64/C65 语法族；search-syntax 零改动复用）
  const hasOps =
    ast.tags.length > 0 || ast.types.length > 0 || ast.phrases.length > 0 || ast.emptyTag || ast.emptyType ||
    ast.excludes.length > 0 || ast.excludedTags.length > 0 || ast.emptyExclude ||
    ast.tasks.length > 0 || ast.emptyTask;
  // 纯操作符路径（buildOperatorHits 全量无截断）→ 零披露；空查询防御（天然 0 命中不触达此处）
  if (hasOps && ast.textTokens.length === 0) return null;
  return buildTruncationText(SEARCH_DEFAULT_LIMIT);
}