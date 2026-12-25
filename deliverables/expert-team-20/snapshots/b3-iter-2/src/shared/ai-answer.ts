/**
 * C95 AI 问答——答案面纯函数（0.19.0 批 3；system-design §2.4/§2.5 / EARS C95）。
 *
 * 双端共用落位（ADR-001 方案 B）：main ai:ask 处理器（RAG 上下文构建）与渲染层展示
 * （来源引用卡）双端消费。零 DOM 零 IPC 零落盘纯函数面（node 环境直接单测——
 * ai-answer.test 12 例契约面；it7/it8 真实 env oracle = createTestEnv + SearchService
 * 夹具面——零真实库零真实网络非弱化红线，Temp 隔离环境）。
 *
 * formatAiCitations——来源引用锚定 + 禁编造（EARS「答案必须附来源笔记引用链接…无来源
 * 必须明示『未检索到库内来源』、禁止编造」）：
 * - 非空：items = 源计数等式（输出条目数 === 输入源数——零额外条目零虚构 noteId，
 *   输出可导性自证）+ empty=false + hint=null；noteId/title 原样透传（点击定位
 *   locateIntent 复用数据面——锚定形状锁：条目键集恰 [noteId, title]）；
 * - 空：items=[] + empty=true + hint='未检索到库内来源'（EARS 逐字文案钉死）。
 *
 * buildAiContext——RAG top-k 上下文构建（检索管线复用同源声明的数据面）：
 * - topK 缺省 AI_RAG_TOP_K=5、钳制 [1,20]（min(max(k,1),20)——边界算术 node 实跑：
 *   0→1 / -3→1 / 25→20 / 20→20 / 8→8）；
 * - hits 原序 slice 零重排零再过滤（检索管线复用——SearchService 直出恒等；偷加
 *   重排/再过滤/二次截断即破坏同源 oracle 等价断言）；
 * - question 原样透传（trim 面属提交守卫——设计待定 §7.2 登记，本面钉零改写）。
 */
import { AI_RAG_TOP_K } from './constants';
import type { SearchHit } from './types';

/** 引用源条目（formatAiCitations 输入——noteId/title 双键；main 侧检索命中映射 noteId=hit.id） */
export interface AiCitationSource {
  noteId: string;
  title: string;
}

/** 引用条目（输出形状锁——键集恰 [noteId, title]：点击定位锚定数据面，database-view
 *  形状即契约先例同族） */
export interface AiCitationItem {
  noteId: string;
  title: string;
}

/** 引用列表视图（非空：items 计数等式 + empty=false + hint=null；空：items=[] +
 *  empty=true + hint=EARS 逐字文案） */
export interface AiCitationList {
  items: AiCitationItem[];
  empty: boolean;
  hint: string | null;
}

/** 来源引用格式化（禁编造计数等式 + 空源明示文案——EARS C95 逐字） */
export function formatAiCitations(sources: ReadonlyArray<AiCitationSource>): AiCitationList {
  if (sources.length === 0) {
    // 空源明示：零条目不得以空壳条目充数——hint 文案逐字（渲染层「未检索到库内来源」弱文本承载）
    return { items: [], empty: true, hint: '未检索到库内来源' };
  }
  // 非空：计数等式（输入 N → 输出 N）+ 双键透传（零虚构 noteId——输出可导性自证）
  return {
    items: sources.map((source) => ({ noteId: source.noteId, title: source.title })),
    empty: false,
    hint: null
  };
}

/** RAG 上下文（buildAiContext 产出——question 透传 + hits 原序截断） */
export interface AiContext {
  question: string;
  hits: SearchHit[];
}

/**
 * RAG top-k 上下文构建（检索管线复用同源——倒排 top-k 既有面零重排零再过滤）。
 * @param question 用户问题（原样透传——trim/校验面分离纪律）
 * @param hits SearchService 直出命中（原序消费）
 * @param topK 截断上限（缺省 AI_RAG_TOP_K=5；钳制 [1,20]——界值双侧判别）
 */
export function buildAiContext(question: string, hits: ReadonlyArray<SearchHit>, topK?: number): AiContext {
  const clamped = Math.min(Math.max(topK ?? AI_RAG_TOP_K, 1), 20);
  return { question, hits: hits.slice(0, clamped) };
}