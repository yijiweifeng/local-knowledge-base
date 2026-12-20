/**
 * delete-confirm 纯函数单测（0.14.0 批次 3 C56，设计 1.8.1）：buildDeleteConfirmText
 * （n=0 现状逐字零回归/n>0 模板/标题特殊字符/负数防御）；countTitleRefs
 * （自身排除/回收站排除（活跃区天然）/去重/歧义同名计入/围栏排除联动 scanWikiTitleRefs）。
 * 编排面（设计 1.16 T05 行）：deleteSelected 脏守卫先行/降级不阻断/零引用现状文案——
 * window.confirm mock 捕获文案（node 环境 globalThis.window 注入，测后恢复）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildBulkTrashConfirmText, buildBulkTrashResultLine, buildDeleteConfirmText, countBulkTitleRefs, countTitleRefs } from '../delete-confirm';
import { deleteSelected, store } from '../../state/store';
import type { Note } from '../../../shared/types';

/** 构造测试笔记（id/title/body——countTitleRefs 计数口径用） */
function note(id: string, title: string, body: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('buildDeleteConfirmText（0.14.0 批次 3 C56 删除确认文案）', () => {
  it('refCount=0 → 现状文案字节级零回归（deleteSelected 现状逐字基线）', () => {
    expect(buildDeleteConfirmText('合同条款', 0)).toBe('确认删除「合同条款」？将移入回收站，可一键还原。');
  });

  it('负数防御 → 同零引用现状文案（refCount <= 0 归一）', () => {
    expect(buildDeleteConfirmText('合同条款', -3)).toBe('确认删除「合同条款」？将移入回收站，可一键还原。');
  });

  it('refCount>0 → 两行模板（\n 分隔；PRD 定稿逐字）', () => {
    const text = buildDeleteConfirmText('合同条款', 3);
    expect(text).toBe(
      '确认删除「合同条款」？将移入回收站，可一键还原。\n另有 3 篇笔记引用了 [[合同条款]]，删除后这些链接将成为未解析链接。'
    );
  });

  it('n=1 单数形态如实（文案不随 n 变体——定稿口径）', () => {
    expect(buildDeleteConfirmText('X', 1)).toBe('确认删除「X」？将移入回收站，可一键还原。\n另有 1 篇笔记引用了 [[X]]，删除后这些链接将成为未解析链接。');
  });

  it('标题特殊字符原样嵌入（「」【】与 wiki 标记字面——不做转义改写）', () => {
    const text = buildDeleteConfirmText('【测试】a|b', 2);
    expect(text).toContain('确认删除「【测试】a|b」？');
    expect(text).toContain('另有 2 篇笔记引用了 [[【测试】a|b]]');
  });
});

describe('countTitleRefs（0.14.0 批次 3 C56 计数口径——scanWikiTitleRefs 复用）', () => {
  it('排除被删笔记自身：自引用不计入「另有 N 篇」（C43 含自身口径的差异点）', () => {
    const notes = [
      note('id-self', '目标', '正文引用 [[目标]] 自身'), // 自引用（排除）
      note('id-a', '甲', '引用 [[目标]]'),
      note('id-b', '乙', '提及目标但不带 wiki 标记') // 非 [[ ]] 引用不计
    ];
    expect(countTitleRefs(notes, '目标', 'id-self')).toBe(1); // 仅甲
  });

  it('无自身排除需求时全量计入：excludeId 不在清单 → 引用篇数如实', () => {
    const notes = [note('id-a', '甲', '[[目标]]'), note('id-b', '乙', '[[目标]]')];
    expect(countTitleRefs(notes, '目标', 'id-c')).toBe(2);
  });

  it('去重：同一笔记多处引用计 1 篇（scanWikiTitleRefs 产出已去重保序）', () => {
    const notes = [note('id-a', '甲', '[[目标]] 与 [[目标|别名]] 两处引用')];
    expect(countTitleRefs(notes, '目标', 'id-x')).toBe(1);
  });

  it('歧义同名标题如实计入：引用同标题者的笔记均计入（宁多勿漏——OQ4③）', () => {
    // 两篇同名「目标」存在（歧义——[[目标]] 不辨指向哪篇）：凡 body 引用 [[目标]] 的笔记均计入
    //（不限定唯一同名篇；同名篇自身 body 无引用不计）
    const notes = [
      note('id-1', '目标', '第一篇同名'),
      note('id-2', '目标', '第二篇同名'),
      note('id-3', '丙', '引用 [[目标]]（歧义——不辨指向）'),
      note('id-4', '丁', '也引用 [[目标]]')
    ];
    expect(countTitleRefs(notes, '目标', 'id-1')).toBe(2); // 丙 + 丁（excludeId 仅剔 id-1 自身）
  });

  it('围栏排除联动：代码围栏内 [[标题]] 不计（scanWikiTitleRefs 口径零改动复用）', () => {
    const notes = [
      note('id-a', '甲', '```\n[[目标]]\n```\n围栏外正文'), // 围栏内不计；围栏外无引用
      note('id-b', '乙', '```\n[[目标]]\n```\n正文引用 [[目标]]') // 围栏外命中
    ];
    expect(countTitleRefs(notes, '目标', 'id-x')).toBe(1); // 仅乙
  });

  it('行内代码与 ![[ 排除联动：掩码口径零改动复用', () => {
    const notes = [
      note('id-a', '甲', '行内 `[[目标]]` 不计；嵌入 ![[目标]] 不计')
    ];
    expect(countTitleRefs(notes, '目标', 'id-x')).toBe(0);
  });

  it('回收站排除（活跃区天然）：调用方仅传 store.notes 活跃切片——回收站笔记引用不计', () => {
    // 口径结构性达成：trashNotes 为独立切片不在 store.notes；本测试以活跃清单模拟验证计数只按传入清单
    const active = [note('id-a', '甲', '[[目标]]')];
    expect(countTitleRefs(active, '目标', 'id-x')).toBe(1);
  });

  it('空清单 → 0（零引用现状文案分支天然）', () => {
    expect(countTitleRefs([], '目标', 'id-x')).toBe(0);
  });
});

// ---- 编排面（设计 1.16 T05 行）：deleteSelected 接线——脏守卫先行/降级不阻断/两分支文案；
// window.confirm mock 捕获（取消路径不触 kb——node 环境 window 注入测后恢复）----

describe('deleteSelected 编排（0.14.0 批次 3 C56，设计 1.8.2）', () => {
  let captured: string | null = null;
  const globalRecord = globalThis as unknown as Record<string, unknown>;
  const originalWindow = globalRecord.window;

  beforeEach(() => {
    captured = null;
    globalRecord.window = {
      confirm: (msg: string): boolean => {
        captured = msg;
        return false; // 取消路径——既有删除链路零触达（行为零变化断言基础）
      }
    };
  });

  afterEach(() => {
    if (originalWindow === undefined) delete globalRecord.window;
    else globalRecord.window = originalWindow;
    store.set({
      selected: null, selectedId: null, editing: false, notes: [],
      editorBaseline: null, editorDraft: null,
      unsavedChangesOpen: false, unsavedPendingIntent: null,
      locks: [], statusMessage: null
    });
  });

  it('零引用 → 现状单行文案（字节级零回归）且取消行为零变化（删除链路零触达）', async () => {
    const target = note('id-x', '孤立笔记', '无引用正文');
    store.set({ selected: target, selectedId: 'id-x', notes: [target] });
    await deleteSelected();
    expect(captured).toBe('确认删除「孤立笔记」？将移入回收站，可一键还原。');
  });

  it('有引用 → 两行披露文案（\n 分隔定稿；自身排除生效）', async () => {
    const target = note('id-x', '合同条款', '正文引用自身 [[合同条款]]'); // 自引用不计
    const a = note('id-a', '甲', '引用 [[合同条款]]');
    const b = note('id-b', '乙', '引用 [[合同条款|别名]]');
    store.set({ selected: target, selectedId: 'id-x', notes: [target, a, b] });
    await deleteSelected();
    expect(captured).toBe(
      '确认删除「合同条款」？将移入回收站，可一键还原。\n另有 2 篇笔记引用了 [[合同条款]]，删除后这些链接将成为未解析链接。'
    );
  });

  it('异常降级不阻断：计数抛错 → 降级现状文案继续走 confirm（防御口径）', async () => {
    // body undefined 的坏数据笔记 → scanWikiTitleRefs countWikiTitleRefs body.split 抛 TypeError → catch 降级
    const bad = {
      meta: { id: 'id-x', type: 'note', title: '坏数据', tags: [], createdAt: '', updatedAt: '' },
      body: undefined,
      relativePath: 'notes/id-x.md'
    } as unknown as Note;
    store.set({ selected: bad, selectedId: 'id-x', notes: [bad] });
    await deleteSelected();
    expect(captured).toBe('确认删除「坏数据」？将移入回收站，可一键还原。'); // 降级现状文案（不阻断删除）
  });

  it('脏草稿守卫先行：编辑态脏 → 确认框（intent=delete）接管，confirm 文案不计算', async () => {
    const target = note('id-x', '编辑中', '正文');
    store.set({
      selected: target, selectedId: 'id-x', editing: true,
      editorBaseline: { title: '编辑中', tagsText: '', summary: '', body: '正文' },
      editorDraft: { title: '改过的标题', tagsText: '', summary: '', body: '正文' }
    });
    await deleteSelected();
    expect(captured).toBeNull(); // 未达 confirm（守卫先行口径零改动）
    expect(store.getSnapshot().unsavedChangesOpen).toBe(true);
    expect(store.getSnapshot().unsavedPendingIntent).toEqual({ kind: 'delete' });
  });

  it('无选中 no-op：selected null → confirm 不触达（现状防御零回归）', async () => {
    store.set({ selected: null, selectedId: null });
    await deleteSelected();
    expect(captured).toBeNull();
  });
});
describe('countBulkTitleRefs（0.15.0 批次 4 C68 批量引用计数——并集去重 − 选中集自身）', () => {
  it('并集去重：多个引用者引用不同选中笔记 → 并集 size', () => {
    const notes = [
      note('s1', '选中甲', 'x'),
      note('s2', '选中乙', 'x'),
      note('r1', '引用者一', '[[选中甲]]'),
      note('r2', '引用者二', '[[选中乙]]')
    ];
    expect(countBulkTitleRefs(notes, ['s1', 's2'])).toBe(2);
  });

  it('选中集自身排除：批内互引不计（选中 A 引用选中 B 非外部损害）', () => {
    const notes = [
      note('s1', '选中甲', '[[选中乙]]'),
      note('s2', '选中乙', 'x')
    ];
    expect(countBulkTitleRefs(notes, ['s1', 's2'])).toBe(0);
  });

  it('混合场景：批内互引 + 外部引用 → 仅外部计入', () => {
    const notes = [
      note('s1', '选中甲', '[[选中乙]]'),
      note('s2', '选中乙', 'x'),
      note('r1', '外部引用者', '[[选中甲]] 与 [[选中乙]]')
    ];
    expect(countBulkTitleRefs(notes, ['s1', 's2'])).toBe(1); // 仅 r1
  });

  it('零引用 → 0（零披露基线）', () => {
    const notes = [note('s1', '选中甲', 'x'), note('o1', '无关', 'x')];
    expect(countBulkTitleRefs(notes, ['s1'])).toBe(0);
  });

  it('围栏排除联动 scanWikiTitleRefs（围栏内引用不计）', () => {
    const notes = [
      note('s1', '选中甲', 'x'),
      note('r1', '围栏引用者', '```\n[[选中甲]]\n```')
    ];
    expect(countBulkTitleRefs(notes, ['s1'])).toBe(0);
  });

  it('同名歧义标题计入（C01 宁多勿漏诚实披露——引用同标题者均计入）', () => {
    const notes = [
      note('s1', '周报', 'x'),
      note('r1', '引用者一', '[[周报]]'),
      note('r2', '引用者二', '[[周报]]')
    ];
    expect(countBulkTitleRefs(notes, ['s1'])).toBe(2);
  });

  it('多选中笔记被同一引用者引用 → 并集去重计 1', () => {
    const notes = [
      note('s1', '选中甲', 'x'),
      note('s2', '选中乙', 'x'),
      note('r1', '双引者', '[[选中甲]] 和 [[选中乙]]')
    ];
    expect(countBulkTitleRefs(notes, ['s1', 's2'])).toBe(1);
  });
});

describe('buildBulkTrashConfirmText（0.15.0 批次 4 C68 批量确认文案——bulkTrashSelected L1261 基线）', () => {
  it('N=0 → 现状文案逐字零回归', () => {
    expect(buildBulkTrashConfirmText(25, 0)).toBe('将移入回收站 25 条笔记。回收站中的笔记可逐条还原。是否继续？');
  });

  it('负数防御 → 现状文案（refCount <= 0 归一）', () => {
    expect(buildBulkTrashConfirmText(3, -1)).toBe('将移入回收站 3 条笔记。回收站中的笔记可逐条还原。是否继续？');
  });

  it('N>0 → 两行模板（\n 分隔——呈现为隔离手工验证项 C56 T05 先例）', () => {
    expect(buildBulkTrashConfirmText(25, 4)).toBe(
      '将移入回收站 25 条笔记。回收站中的笔记可逐条还原。是否继续？\n另有 4 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。'
    );
  });
});

describe('buildBulkTrashResultLine（0.15.0 批次 4 C68 终态结果面追加行——事后披露）', () => {
  it('定稿文案逐字（「已成为未解析链接」——成功移入部分已成删除事实）', () => {
    expect(buildBulkTrashResultLine(3)).toBe('另有 3 篇笔记引用了本批笔记，这些链接已成为未解析链接。');
  });
});
