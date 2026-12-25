/**
 * C96 AI 选区处理——选区解析 + 落地三态纯函数面测试先写（v0.19.0 批 3；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 C96 + §2 批 3 表③）：
 * - 「When 用户选区并触发动作（摘要/扩写/翻译/自定义指令），系统必须复用 C95 管线流式处理」——
 *   管线复用面归 C95（ai:ask 频道同源）；本文件钉选区解析纯函数面（范围 → 文本提取，无效范围
 *   拒绝）——动作菜单复用 C95 管线的入参构造数据前提。
 * - 「结果落地三态：插入为新笔记/替换选区（必须显式确认）/仅预览」——resolveLandingPlan 确认闸
 *   纯函数面（replace 须 confirmed=true；insert/preview 无需）+ applySelectionResult 落地纯函数面。
 *   频道面披露（编排者 2026-12-24 架构师裁定在案）：C96 零新频道——选区处理复用 ai:ask（mode 字段
 *   承载摘要/扩写/翻译/自定义动作）；本文件纯函数面零频道依赖（落地规则与频道面解耦）。
 * - 「默认不得改动原文」——零写入断言面（反作弊）：preview/insert 两态 nextBody 字节级原样 +
 *   replace 未确认拒绝零写入 + 默认落地常量 SELECTION_LANDING_DEFAULT='preview' 数据面。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 shared/ai-selection.ts（选区/落地规则类纯函数——ADR-001 方案 B 规则类落 shared；若
 *   架构域裁定 renderer/lib 单端落位（选区提取随编辑器面）→ import 机械改址预授权同批 2 C86 先例）。
 * - extractSelectionText(body, range | null): string | null——range={start,end}（UTF-16 code unit
 *   口径——JS 字符串原生语义，判别夹具钉死）；start<0 / end>body.length / start>end / start===end
 *   / range=null → null（无效/零长选区 no-op）。
 * - resolveLandingPlan(mode, confirmed?): { canApply, needsConfirm }——replace ∧ ¬confirmed →
 *   { canApply:false, needsConfirm:true }；其余 → { canApply:true, needsConfirm:false }。
 * - applySelectionResult(body, range, mode, resultText, confirmed?): { nextBody, newNoteContent,
 *   applied, needsConfirm }——preview：nextBody=body 原样 + newNoteContent=null + applied=false；
 *   insert：nextBody=body 原样（零写入——新笔记路径）+ newNoteContent=resultText + applied=true；
 *   replace+confirmed：nextBody=body.slice(0,start)+resultText+body.slice(end) + applied=true；
 *   replace+¬confirmed：nextBody=body 原样（拒绝零写入）+ needsConfirm=true + applied=false。
 * - SELECTION_LANDING_DEFAULT='preview'（缺省落地常量——EARS「默认不得改动原文」数据面）。
 *
 * 夹具算术披露（桌面算术联立验算——node 实跑核验 2026-12-24，scratch 脚本第一轮）：
 * - '知识库检索功能'.length = 7；slice(2,5) = '库检索'（索引 0-6：知/识/库/检/索/功/能）。
 * - astral 判别夹具 '𰻝𰻝面'（U+30EDD 扩展 B 区非 emoji——P0 主正则零涉入）：length = 5（代理对
 *   各 2 码元）；slice(0,2) = '𰻝'（恰一 astral 字符）；slice(1,2) = 孤立低代理码元 '\udedd'
 *   （length=1）——UTF-16 code unit 口径判别力钉死（codepoint 读法分歧 §7.2 登记：编辑器选区
 *   offset 口径若为 codepoint 则本夹具语义随动——断言机械改址预授权）。
 * - replace 夹具 '前置内容【选中】后置内容'：【选中】位于索引 4-8（start=4 end=8 实算）；
 *   替换 '改写结果' → nextBody = '前置内容改写结果后置内容'（slice 算术实算钉死）。
 * - 未确认夹具 '未确认原文【选中】尾部'：【选中】位于索引 5-9（未确认原文=5 码元前缀实算）——
 *   与 it9 夹具 disjoint（互斥胜负面不同输入）。
 * - 全选取代夹具 {0,7} on '知识库检索功能'：nextBody = resultText（全文替换零偏移边界）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 零写入族（preview it7 / insert it8 / replace 未确认 it10 / 默认 it11——nextBody 字节级原样断言）
 *   vs 改写族（replace+confirmed it9——nextBody 变更断言）为互斥胜负面：四组各用 disjoint 夹具
 *   （预览原文夹具/插入原文夹具/未确认原文夹具/前置内容夹具——body 字符串互异），零写入断言永不
 *   施于改写夹具、变更断言永不施于零写入夹具。
 * - 无效范围五输入（it2/it3/it12）互斥（负 start/越界 end/倒置/零长/空 body 越界各归其位）；
 *   合法提取（it1/it4）与无效族 disjoint。
 * - 确认闸两态（it5：false/true）disjoint 输入；insert/preview 免确认（it6）与 replace 确认闸
 *   （it5）模式面互斥。
 * - 合法性/存在性/剪枝/容量四闸：本文件零 IO 零盘上零写路径——四闸零适用面判定如实披露（防后续批
 *   误读为遗漏；批 2 报告 §7-1 容量闸零适用先例同口径）。
 *
 * 红绿预期：shared/ai-selection.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck
 * 噪声纪律：禁删 import/删测试消除）；12 例全数收集失败侧登记（test-plan 台账闭合表）；Phase 3
 * C96 迭代建件后参与红绿。选区提取的编辑器接线面（MarkdownEditor 选区事件/动作菜单 UI/流式处理
 * 编排）= 渲染层 rig 面（缺口披露 test-plan §7）。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { extractSelectionText, resolveLandingPlan, applySelectionResult, SELECTION_LANDING_DEFAULT } from '../ai-selection';

describe('C96 选区解析纯函数（范围 → 文本提取；预期红：模块未建）', () => {
  it('合法选区提取：知识库检索功能 {2,5} → 库检索（实算钉死；ASCII+CJK 混合口径）', () => {
    expect(extractSelectionText('知识库检索功能', { start: 2, end: 5 }), 'slice(2,5) 实算 = 库检索').toBe('库检索');
  });

  it('无效范围三重拒绝：start<0 / end>len / start>end → null（防御面——越界不得抛错泄漏）', () => {
    expect(extractSelectionText('知识库检索功能', { start: -1, end: 3 }), '负 start → null').toBeNull();
    expect(extractSelectionText('知识库检索功能', { start: 2, end: 99 }), 'end 越界(>7) → null').toBeNull();
    expect(extractSelectionText('知识库检索功能', { start: 5, end: 2 }), '倒置范围 → null').toBeNull();
  });

  it('零长选区 no-op：start===end → null（空选区不触发——菜单入口前置判别数据面）', () => {
    expect(extractSelectionText('知识库检索功能', { start: 3, end: 3 }), '零长选区 → null').toBeNull();
    expect(extractSelectionText('知识库检索功能', null), 'range=null → null（无选区形态）').toBeNull();
  });

  it('astral 字符 code unit 口径判别：𰻝𰻝面(len 5) {0,2}→𰻝；{1,2}→孤立代理码元(len 1)（口径钉死——codepoint 读法分歧 §7.2）', () => {
    const body = '𰻝𰻝面';
    expect(body.length, '前置实算：代理对字符串 length=5').toBe(5);
    expect(extractSelectionText(body, { start: 0, end: 2 }), '恰一 astral 字符提取').toBe('𰻝');
    const split = extractSelectionText(body, { start: 1, end: 2 });
    expect(split, '跨代理对中缝提取 = 孤立低代理码元（UTF-16 code unit 原生语义——不抛错不替换）').toBe('\udedd');
    expect(split?.length, '孤立码元 length=1（判别力钉死——codepoint 读法则为 0 或 2）').toBe(1);
  });
});

describe('C96 落地三态 + 确认闸（插入新笔记/替换选区显式确认/仅预览——EARS「落地三态」；预期红：模块未建）', () => {
  it('replace 确认闸：未确认 → canApply=false + needsConfirm=true；已确认 → canApply=true（EARS「替换选区必须显式确认」）', () => {
    const unconfirmed = resolveLandingPlan('replace', false);
    expect(unconfirmed.canApply, 'replace 未确认 → 不可落地').toBe(false);
    expect(unconfirmed.needsConfirm, 'needsConfirm=true（确认交互数据面）').toBe(true);
    const confirmed = resolveLandingPlan('replace', true);
    expect(confirmed.canApply, 'replace 已确认 → 可落地').toBe(true);
    expect(confirmed.needsConfirm, '已确认零二次索求').toBe(false);
  });

  it('insert/preview 免确认：两态 confirmed=false → canApply=true + needsConfirm=false（确认语义仅 replace 面）', () => {
    const insert = resolveLandingPlan('insert', false);
    expect([insert.canApply, insert.needsConfirm], 'insert 免确认').toEqual([true, false]);
    const preview = resolveLandingPlan('preview', false);
    expect([preview.canApply, preview.needsConfirm], 'preview 免确认').toEqual([true, false]);
  });

  it('preview 零写入：nextBody 字节级原样 + newNoteContent=null + applied=false（仅预览——EARS 落地三态枚 3）', () => {
    const body = '预览原文夹具内容。';
    const out = applySelectionResult(body, { start: 0, end: 4 }, 'preview', '预览结果文本');
    expect(out.nextBody, 'preview → 原文字节级不变（零写入）').toBe(body);
    expect(out.newNoteContent, 'preview 零新笔记').toBeNull();
    expect(out.applied, 'preview 非落地动作').toBe(false);
  });

  it('insert 零写入（反作弊面）：nextBody 字节级原样 + newNoteContent=resultText + applied=true（插入为新笔记——原文不改）', () => {
    const body = '插入原文夹具内容。';
    const out = applySelectionResult(body, { start: 0, end: 4 }, 'insert', '新笔记内容');
    expect(out.nextBody, 'insert → 原文字节级不变（EARS「默认不得改动原文」——新笔记路径零写入判别力）').toBe(body);
    expect(out.newNoteContent, '新笔记内容 = 结果文本（插入语义）').toBe('新笔记内容');
    expect(out.applied, 'insert 为落地动作（新笔记创建面——落盘编排归 IPC/rig）').toBe(true);
  });

  it('replace+confirmed 落地：nextBody = slice 算术实算「前置内容改写结果后置内容」（EARS 落地三态枚 2）', () => {
    const body = '前置内容【选中】后置内容';
    const out = applySelectionResult(body, { start: 4, end: 8 }, 'replace', '改写结果', true);
    expect(out.nextBody, 'slice(0,4)+结果+slice(8) 实算 = 前置内容改写结果后置内容').toBe('前置内容改写结果后置内容');
    expect(out.newNoteContent, 'replace 零新笔记').toBeNull();
    expect(out.applied, 'replace 已确认为落地动作').toBe(true);
  });

  it('replace 未确认拒绝（零写入 + 确认闸）：nextBody 原样 + needsConfirm=true + applied=false（disjoint 夹具——未确认原文）', () => {
    const body = '未确认原文【选中】尾部';
    const out = applySelectionResult(body, { start: 5, end: 9 }, 'replace', '改写结果', false);
    expect(out.nextBody, '未确认 → 原文字节级不变（确认闸零写入——EARS「必须显式确认」数据面）').toBe(body);
    expect(out.needsConfirm, 'needsConfirm=true（确认交互触达面）').toBe(true);
    expect(out.applied, '未确认非落地').toBe(false);
    expect(out.newNoteContent, '未确认零新笔记').toBeNull();
  });

  it('默认落地常量：SELECTION_LANDING_DEFAULT === preview + 默认模式应用零写入（EARS「默认不得改动原文」数据面）', () => {
    expect(SELECTION_LANDING_DEFAULT, '缺省落地 = preview（默认零写入——三态中唯一「无副作用」态为缺省）').toBe('preview');
    const body = '默认落地夹具内容。';
    const out = applySelectionResult(body, { start: 0, end: 4 }, SELECTION_LANDING_DEFAULT, '默认结果');
    expect(out.nextBody, '默认模式应用 → 原文字节级不变').toBe(body);
    expect(out.applied, '默认模式非落地').toBe(false);
  });

  it('边界：全选 {0,7} replace+confirmed → nextBody=resultText（全文替换零偏移）+ 空 body 越界 range → 提取 null', () => {
    const full = applySelectionResult('知识库检索功能', { start: 0, end: 7 }, 'replace', '全文替换', true);
    expect(full.nextBody, '全选取代 → nextBody 恒等于 resultText（slice(0,0)+结果+slice(7,7) 零偏移边界）').toBe('全文替换');
    expect(extractSelectionText('', { start: 0, end: 2 }), '空 body 越界 range → null（len=0 判别）').toBeNull();
    expect(applySelectionResult('', { start: 0, end: 0 }, 'insert', '空body新笔记').nextBody, '空 body insert → 原文(空串)不变').toBe('');
  });
});