/**
 * C96 AI 选区处理——选区解析 + 落地三态纯函数面（0.19.0 批 3；spec §9 C96 EARS L199 +
 * §2 批 3 表③；测试契约权威面 = src/shared/__tests__/ai-selection.test.ts 12 例头注契约）。
 *
 * EARS 回溯：
 * - 「When 用户选区并触发动作（摘要/扩写/翻译/自定义指令），系统必须复用 C95 管线流式处理」
 *   ——管线复用面归 C95（ai:ask mode='selection' 同源——架构师裁定零新频道）；本模块钉
 *   选区解析纯函数面（范围 → 文本提取，无效范围拒绝）= 动作菜单复用管线的入参构造数据前提。
 * - 「结果落地三态：插入为新笔记/替换选区（必须显式确认）/仅预览」——resolveLandingPlan
 *   确认闸纯函数面（replace ∧ ¬confirmed → canApply=false + needsConfirm=true；insert/preview
 *   免确认）+ applySelectionResult 落地纯函数面（三态分派）。落地规则与频道面解耦（零频道
 *   依赖——IPC 编排在 main/renderer 面）。
 * - 「默认不得改动原文」——preview/insert 两态 nextBody 字节级原样（零写入判别力反作弊面）
 *   + replace 未确认拒绝零写入 + SELECTION_LANDING_DEFAULT='preview' 缺省落地常量数据面
 *   （三态中唯一「无副作用」态为缺省）。
 *
 * 口径钉死（测试夹具判别力面——ai-selection.test 头注契约披露承用）：
 * - range 偏移 = UTF-16 code unit（JS 字符串原生语义——textarea selectionStart/End 与
 *   String.slice 同口径；astral 判别夹具 {1,2} 孤立低代理码元 length=1 钉死；codepoint
 *   读法分歧 §7.2 登记：编辑器选区 offset 口径若为 codepoint 则夹具语义随动——断言机械
 *   改址预授权 D-1）。
 * - 无效范围五输入拒绝（start<0 / end>body.length / start>end / start===end / range=null）
 *   → null（防御面——越界不得抛错泄漏；零长选区 no-op = 菜单入口前置判别数据面）。
 * - replace+confirmed 非法范围为契约未覆盖输入——防御面零写入（调用面以 extractSelectionText
 *   合法范围为前提；slice 负偏移静默错构防御）。
 *
 * 落位：shared（ADR-001 方案 B 规则类落 shared——双端可共用；测试 import '../ai-selection'
 * 面为准，设计域 renderer/lib 改址 D-1 机械改址预授权未触发）。
 *
 * 零 IO 零盘上零写路径（纯函数——四闸零适用面判定如实披露：合法性/存在性/剪枝/容量四闸
 * 零适用，批 2 报告 §7-1 容量闸零适用先例同口径）。零真实网络；零真实库；零 git 操作。
 */

/** 选区落地模式三态（EARS 落地三态——仅预览为缺省 SELECTION_LANDING_DEFAULT） */
export type SelectionLandingMode = 'preview' | 'insert' | 'replace';

/** 缺省落地常量 = preview（EARS「默认不得改动原文」数据面——菜单开合/流式过程零笔记写） */
export const SELECTION_LANDING_DEFAULT: SelectionLandingMode = 'preview';

/** 选区范围（UTF-16 code unit 偏移——textarea selectionStart/End 同口径） */
export interface SelectionRange {
  start: number;
  end: number;
}

/** 落地计划（确认闸产出——canApply 可落地判据 / needsConfirm 显式确认交互数据面） */
export interface SelectionLandingPlan {
  canApply: boolean;
  needsConfirm: boolean;
}

/** 落地结果（nextBody 原文合成 / newNoteContent 新笔记内容路径 / applied 落地动作判别 /
 *  needsConfirm 确认触达面） */
export interface SelectionApplyResult {
  nextBody: string;
  newNoteContent: string | null;
  applied: boolean;
  needsConfirm: boolean;
}

/** 范围合法性判别单一来源（无效/零长——extractSelectionText 与 replace 防御面共用） */
function isValidRange(body: string, range: SelectionRange): boolean {
  return range.start >= 0 && range.end <= body.length && range.start < range.end;
}

/**
 * 选区文本提取（范围 → 文本；无效/零长/无选区形态一律 null——菜单入口前置判别数据面）。
 * UTF-16 code unit 口径：body.slice(start, end) 原生语义（astral 跨代理对中缝提取 = 孤立
 * 码元原样返回——不抛错不替换，测试 it4 判别力钉死）。
 */
export function extractSelectionText(body: string, range: SelectionRange | null): string | null {
  if (range === null) return null;
  if (!isValidRange(body, range)) return null;
  return body.slice(range.start, range.end);
}

/**
 * 落地计划确认闸（EARS「替换选区必须显式确认」数据面）：replace ∧ ¬confirmed →
 * { canApply:false, needsConfirm:true }（确认交互触达）；insert/preview 免确认 →
 * { canApply:true, needsConfirm:false }（确认语义仅 replace 面）。
 */
export function resolveLandingPlan(mode: SelectionLandingMode, confirmed = false): SelectionLandingPlan {
  if (mode === 'replace' && !confirmed) return { canApply: false, needsConfirm: true };
  return { canApply: true, needsConfirm: false };
}

/**
 * 落地三态分派纯函数（EARS 落地三态 + 默认不改原文核验面）：
 * - preview：nextBody=body 原样（零写面）+ newNoteContent=null + applied=false；
 * - insert：nextBody=body 原样（原文零触碰——新笔记路径写面归 IPC 编排）+
 *   newNoteContent=resultText + applied=true；
 * - replace + confirmed：nextBody = slice(0,start) + resultText + slice(end)（slice 算术
 *   实算——全选 {0,len} 零偏移边界天然承接）+ applied=true；
 * - replace + ¬confirmed：确认闸拒绝——nextBody=body 原样（零写入）+ needsConfirm=true +
 *   applied=false。
 */
export function applySelectionResult(
  body: string,
  range: SelectionRange,
  mode: SelectionLandingMode,
  resultText: string,
  confirmed = false
): SelectionApplyResult {
  const plan = resolveLandingPlan(mode, confirmed);
  if (!plan.canApply) {
    // replace 未确认：确认闸拒绝零写入（EARS「必须显式确认」数据面——disjoint 夹具 it10）
    return { nextBody: body, newNoteContent: null, applied: false, needsConfirm: true };
  }
  if (mode === 'preview') {
    // 仅预览（缺省姿态）：卡即预览面，零写面零新笔记
    return { nextBody: body, newNoteContent: null, applied: false, needsConfirm: false };
  }
  if (mode === 'insert') {
    // 插入为新笔记：原文零触碰（newNoteContent = 结果文本——来源披露拼装归编排面）
    return { nextBody: body, newNoteContent: resultText, applied: true, needsConfirm: false };
  }
  // replace + confirmed：防御面——非法范围零写入（契约未覆盖输入；调用面以合法范围为前提）
  if (!isValidRange(body, range)) {
    return { nextBody: body, newNoteContent: null, applied: false, needsConfirm: false };
  }
  return {
    nextBody: body.slice(0, range.start) + resultText + body.slice(range.end),
    newNoteContent: null,
    applied: true,
    needsConfirm: false
  };
}