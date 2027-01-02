/**
 * C39 草稿保护纯函数单测（50 迭代计划批次 1 T07，设计 1.10.1 口径钉死）：
 * 四字段各自变更判脏、纯空白差异（trim 口径）不判脏、baseline/draft null → false、
 * parseDraftTags（逗号/中文逗号/空格分隔、trim 去空）、tagsText 顺序敏感口径。
 */
import { describe, it, expect } from 'vitest';
import { isDraftDirty, parseDraftTags, type EditorDraft } from '../draft-guard';

/** 基线草稿夹具 */
function base(): EditorDraft {
  return { title: '周报 W51', tagsText: '工作, 周报', summary: '本周进展', body: '# 正文\n内容' };
}

describe('isDraftDirty（逐字段 trim 后比对）', () => {
  it('基线与草稿一致 → 非脏', () => {
    expect(isDraftDirty(base(), base())).toBe(false);
  });

  it('四字段各自变更判脏', () => {
    expect(isDraftDirty(base(), { ...base(), title: '周报 W52' })).toBe(true);
    expect(isDraftDirty(base(), { ...base(), tagsText: '工作, 日报' })).toBe(true);
    expect(isDraftDirty(base(), { ...base(), summary: '下周计划' })).toBe(true);
    expect(isDraftDirty(base(), { ...base(), body: '# 正文\n内容改了' })).toBe(true);
  });

  it('纯空白差异（trim 口径）不判脏：首尾空格/行尾空白/首尾空行', () => {
    expect(isDraftDirty(base(), { ...base(), title: '  周报 W51  ' })).toBe(false);
    expect(isDraftDirty(base(), { ...base(), body: '# 正文\n内容 \n\n' })).toBe(false);
    expect(isDraftDirty(base(), { ...base(), tagsText: ' 工作, 周报 ' })).toBe(false);
    expect(isDraftDirty(base(), { ...base(), summary: ' 本周进展\n' })).toBe(false);
  });

  it('内部差异（非首尾空白）判脏：trim 口径只消首尾噪音', () => {
    expect(isDraftDirty(base(), { ...base(), body: '# 正文\n  内容' })).toBe(true); // 行首空格为内部差异
    expect(isDraftDirty(base(), { ...base(), tagsText: '工作,周报' })).toBe(true); // 分隔符差异
  });

  it('baseline/draft 任一为 null → false（无镜像不判脏）', () => {
    expect(isDraftDirty(null, base())).toBe(false);
    expect(isDraftDirty(base(), null)).toBe(false);
    expect(isDraftDirty(null, null)).toBe(false);
  });
});

describe('parseDraftTags（MarkdownEditor 既有口径单一来源）', () => {
  it('逗号/中文逗号/空格分隔', () => {
    expect(parseDraftTags('工作, 周报')).toEqual(['工作', '周报']);
    expect(parseDraftTags('工作，周报')).toEqual(['工作', '周报']);
    expect(parseDraftTags('工作 周报')).toEqual(['工作', '周报']);
    expect(parseDraftTags('工作,， 周报 ,')).toEqual(['工作', '周报']);
  });

  it('trim 去空：空串/纯分隔符 → 空数组', () => {
    expect(parseDraftTags('')).toEqual([]);
    expect(parseDraftTags('   ,,  ， ')).toEqual([]);
  });

  it('顺序敏感口径（数组序 = 输入序，不排序不去重外的重排）', () => {
    expect(parseDraftTags('乙, 甲, 丙')).toEqual(['乙', '甲', '丙']);
  });
});