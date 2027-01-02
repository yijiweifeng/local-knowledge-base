/**
 * 笔记合并计划纯函数单测（0.16.0 批次 5 C73，T10，设计 D7/§1.7）：
 * findDuplicateMergeTitles（目标重复/源间重复/零重复/trim 口径/大小写敏感/空集）；
 * 分隔段组合逐字；终态文案（k>0/k=0/失败中断三态定稿）；同名拦截状态栏文案。
 * 分支来源口径（batch2 P3-2 纪律）：拦截/合并、k>0/k=0、成功/失败以文案逐字区分。
 */
import { describe, it, expect } from 'vitest';
import {
  buildMergeDoneText,
  buildMergeFailedText,
  buildSeparatorBlock,
  DUPLICATE_MERGE_MESSAGE,
  findDuplicateMergeTitles
} from '../merge-plan';

describe('findDuplicateMergeTitles 同名前置拦截（C73）', () => {
  it('零重复 → []（直通确认框）', () => {
    expect(findDuplicateMergeTitles(['甲', '乙', '丙'])).toEqual([]);
  });

  it('目标与源重复 → 拦截（含目标篇）', () => {
    expect(findDuplicateMergeTitles(['甲', '甲', '乙'])).toEqual(['甲']);
  });

  it('源与源互重 → 拦截', () => {
    expect(findDuplicateMergeTitles(['乙', '甲', '甲', '丙'])).toEqual(['甲']);
  });

  it('trim 口径：首尾空白包裹的同名视为重复（C01 精确口径族）', () => {
    expect(findDuplicateMergeTitles([' 甲 ', '甲'])).toEqual(['甲']);
  });

  it('大小写敏感：a 与 A 不互重（C01 大小写敏感口径）', () => {
    expect(findDuplicateMergeTitles(['a', 'A'])).toEqual([]);
    expect(findDuplicateMergeTitles(['a', 'a'])).toEqual(['a']);
  });

  it('空集/单元素 → []（<2 由入口守卫拦——本函数纯判定）', () => {
    expect(findDuplicateMergeTitles([])).toEqual([]);
    expect(findDuplicateMergeTitles(['甲'])).toEqual([]);
  });

  it('多重重复：两个不同重复标题各报一次（去重清单）', () => {
    expect(findDuplicateMergeTitles(['甲', '乙', '甲', '乙', '丙'])).toEqual(['甲', '乙']);
  });
});

describe('buildSeparatorBlock 分隔段（OQ1② 定稿逐字）', () => {
  it('拼接形态：\\n\\n---\\n\\n## 来源：{源题}\\n\\n{源body}', () => {
    expect(buildSeparatorBlock('源篇', '源正文')).toBe('\n\n---\n\n## 来源：源篇\n\n源正文');
  });

  it('空 body 防御形态（调用侧空源跳过分隔——本函数不判空纯拼接）', () => {
    expect(buildSeparatorBlock('源篇', '')).toBe('\n\n---\n\n## 来源：源篇\n\n');
  });
});

describe('buildMergeDoneText / buildMergeFailedText 终态文案（PRD 定稿逐字）', () => {
  it('成功 k>0：含引用改写披露', () => {
    expect(buildMergeDoneText(3, '目标篇', 5)).toBe('合并完成：3 篇源笔记已合并入《目标篇》并移入回收站（可还原）；5 篇笔记的引用已同步改写。');
  });

  it('成功 k=0：零引用诚实文案（无分号段）', () => {
    expect(buildMergeDoneText(2, '目标篇', 0)).toBe('合并完成：2 篇源笔记已合并入《目标篇》并移入回收站（可还原）。');
  });

  it('失败中断：reason 原样 + 已完成部分保留', () => {
    expect(buildMergeFailedText('磁盘写入失败')).toBe('合并失败：磁盘写入失败（已完成部分保留）');
  });

  it('同名拦截状态栏文案定稿', () => {
    expect(DUPLICATE_MERGE_MESSAGE).toBe('无法合并：所选笔记中存在同名笔记。');
  });
});