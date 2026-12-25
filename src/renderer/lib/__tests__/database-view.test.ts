/**
 * C84 数据库轻量视图（表格/看板投影）— renderer/lib/database-view.ts 纯函数测试先写（v0.18.0 批 2；
 * QA「严过关」撰写，写测试角色 ≠ 写代码角色）。零配置只读投影（列派生/行映射/媒体计数/看板分组）
 * + 行内编辑仅限 C83 自定义属性（validateAttrValue 同源闸）。
 *
 * 依据（EARS 回溯，spec.md §9 C84 + batch2/DESIGN.md §2 + OQ2 代理裁定收窄）：
 * - 「While 数据库视图开启，系统必须仅做零配置只读投影（标签/类型/时间/媒体成组），行内编辑仅限
 *   C83 自定义属性；必须不出现对象模型/关系/汇总/自动化/列定义。」——OQ2 收窄硬边界（DESIGN §2.1
 *   逐条落实）：列 = 固定维度 + 属性键投影自动派生零配置；禁止面以产物形状锁钉死（形状即契约）。
 * - 「When 视图切换，系统必须防全量重渲（与 C100 协同）。」——分支切换零 IPC 零重拉 + useMemo 派生
 *   = 渲染层结构面（rig/源码走查缺口披露）；本文件钉投影纯函数数据面（确定性 = 重渲防御的内存侧前提）。
 * - 视图态持久化（dbSubView table/board）归 core/__tests__/prefs-view-state.test.ts（同批文件）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定冲突时
 * 断言机械改址/改名，语义零改动）：
 * - buildDatabaseTable(notes): { columns: DatabaseColumn[]; rows: DatabaseRow[] }——表格投影。
 *   DatabaseColumn = { key, label, kind: 'fixed'|'custom', editable }；DatabaseRow = { id, values }。
 *   列结构（DESIGN §2.2 逐字）：标题|类型|标签|时间|媒体（固定五列定序）+ [自定义属性键列…]（全库
 *   custom 键并集，稀疏表语义：无值 = 空单元格）；custom 列内排序算法 = 设计自由（登记——本文件只钉
 *   并集完备性 + 固定前缀定序 + 两次调用确定性）。
 * - groupBoardByType(notes): Array<{ type: NoteType; notes: Note[] }>——看板分组 = 类型固定枚举四列
 *   （C-8 裁定：VALID_NOTE_TYPES 序；零笔记类型列照常存在 = 空列「暂无笔记」弱文本数据面；零拖拽 =
 *   分组函数零重排 API 面，列内保输入序）。
 * - countMediaRefs(body): number——媒体列计数（正文媒体引用轻量计数；口径提案 = extractLocalMediaRefs
 *   同族三形态：图片语法/链接语法/HTML src，外链零计数——DESIGN §2.2「计数纯函数落位归架构域」）。
 * - applyInlineEdit(notes, rowId, key, text): { ok: true; notes } | { ok: false; message }——行内编辑
 *   数据面：校验 = lib/attribute-rows validateAttrValue 同源（C83 双层校验第一闸同口径，DESIGN §2.2）；
 *   提交语义 = 既有键值修改（note:update 全量 custom 经渲染层接线——IPC 面归 Phase 3/rig）；
 *   键集由投影决定零列结构变更（新键拒绝——零新键创建面收窄纪律）；失败零写（C83 不写半态同口径）。
 *   空单元格读法（并集列 × 行无该键 → 可否写值）= 设计待定项（test-plan §7 登记——本文件不钉）。
 *
 * 夹具算术披露（桌面验算——批 1 夹具互检纪律固化）：
 * - 值边界（attribute-rows 常量实算核验 2026-12-24）：CUSTOM_ATTR_VALUE_MAX_LEN=500 码点（500 合法/
 *   501 拒「过长」）；CUSTOM_ATTR_NUMBER_MAX=1e15——'1000000000000000'（=1e15，plain decimal 识别为
 *   number）合法、'1000000000000001'（>1e15）拒「数值安全域」；控制字符 U+0000（CUSTOM_ATTR_CONTROL_CHAR_RE
 *   \u0000-\u001F/\u007F-\u009F 族）拒。码位一律 U+ 记法/转义形态（P0-1 纪律——零字形字面量）。
 * - 键名白名单：CUSTOM_ATTR_KEY_PATTERN /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/（'priority'/'due-date' 合法、
 *   'Bad_key' 非法）；保留前缀 custom-kb- 拒（C83 白名单同源）。
 * - 媒体计数样本：media/images/a.png（图片语法）+ media/videos/b.mp4（链接语法）+ media/audio/c.mp3
 *   （HTML audio src）= 3 本地媒体引用；https:// 外链图片零计数（isExternalUrl 排除——extractLocalMediaRefs
 *   同族口径）；media/ 前缀或裸媒体扩展名 = 本地媒体路径（isLocalMediaPath 实读核验）。
 * - 时间列格式：本地 Date(2026,11,24,9,5) → 'yyyy-MM-dd HH:mm' = '2026-12-24 09:05'（list-item-time
 *   同语汇；本地时区族——localDateStamp 口径同族，TZ-robust：期望串由同一本地 Date 分量构造）。
 * - 夹具互检：合法编辑夹具（priority 既有键 × 合法值）与非法值夹具（控制字符/超长/越界）键空间同列
 *   但输入值互斥 disjoint；固定列拒绝夹具（title/type/tags/time/media 五键）与 custom 键夹具零交集；
 *   新键拒绝夹具（brand-new 不在并集）与既有键夹具 disjoint——无同输入双断言矛盾。
 *
 * 红绿预期：database-view.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck 噪声纪律：
 * 禁删 import/删测试消除）。绿守护 it（validateAttrValue 既有面）处收集失败侧——红相位不跑、
 * Phase 3 建模块后激活（台账登记「绿守护休眠侧」体例，test-plan §2）。视觉面（sticky 列/横滚/密度档/
 * hover affordance/编辑态输入族/960px）= rig 走查面（缺口披露 test-plan §7；DESIGN 附录 B 走查清单 2）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyInlineEdit, buildDatabaseTable, countMediaRefs, groupBoardByType } from '../database-view';
import { validateAttrValue } from '../attribute-rows';
import type { Note } from '../../../shared/types';

const HERE = dirname(fileURLToPath(import.meta.url));
/** 仓库根（src/renderer/lib/__tests__ 上溯四级） */
const REPO_ROOT = join(HERE, '..', '..', '..', '..');

/** 笔记夹具（Note 模型直构；custom/type/tags/body/updatedAt 可覆写） */
function note(
  id: string,
  title: string,
  opts: { type?: Note['meta']['type']; tags?: string[]; body?: string; updatedAt?: Date; custom?: Note['meta']['custom'] } = {}
): Note {
  const local = opts.updatedAt ?? new Date(2026, 11, 20, 10, 0);
  return {
    meta: {
      id,
      type: opts.type ?? 'note',
      title,
      tags: opts.tags ?? [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: local.toISOString(),
      ...(opts.custom !== undefined ? { custom: opts.custom } : {})
    },
    body: opts.body ?? '',
    relativePath: `notes/${id}.md`
  };
}

/** 深冻结（纯函数不可变性证明——strict 模式变更即抛；related-notes.test 先例同手法） */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/** 三篇主夹具（并集/看板/媒体计数共用底座——互检披露：custom 键并集 = {priority, count}） */
function sampleNotes(): Note[] {
  return [
    note('n1', '阅读笔记', { tags: ['阅读', '摘要'], custom: { priority: 'high', count: 3 }, body: '![图](media/images/a.png)' }),
    note('n2', '项目提案', { type: 'link', tags: ['项目'], custom: { priority: 'low' } }),
    note('n3', '视频课', { type: 'video', body: '<audio src="media/audio/c.mp3"></audio>' })
  ];
}

describe('C84-① 零配置只读投影：列派生与行映射（spec §9 C84；DESIGN §2.2 列结构——标题|类型|标签|时间|媒体 + 属性键列）', () => {
  it('固定五列定序与标签语汇（标题/类型/标签/时间/媒体——TYPE_LABEL 图文/链接/视频/音乐 commands.ts:54-59 同源；kind=fixed editable=false 只读面）', () => {
    const table = buildDatabaseTable(sampleNotes());
    const fixed = table.columns.filter((c) => c.kind === 'fixed');
    expect(fixed.map((c) => c.key), '固定维度列序 = 标题|类型|标签|时间|媒体（DESIGN §2.2 逐字定序——零配置自动派生）').toEqual(['title', 'type', 'tags', 'time', 'media']);
    expect(fixed.map((c) => c.label), '类型列标签语汇与 TYPE_LABEL 同源（图文/链接/视频/音乐——ItemList.tsx:54-59 同族）');
    for (const col of fixed) {
      expect(col.editable, `固定列 ${col.key} 应只读（editable=false——行内编辑仅限 C83 自定义属性，OQ2 收窄）`).toBe(false);
    }
  });

  it('自定义属性键列 = 全库 custom 键并集（完备性 + 稀疏表空单元格 + 固定前缀 custom 后缀 + editable=true 可编辑面）', () => {
    const table = buildDatabaseTable(sampleNotes());
    const custom = table.columns.filter((c) => c.kind === 'custom');
    const customKeys = custom.map((c) => c.key);
    expect(customKeys, '并集完备：n1 {priority,count} ∪ n2 {priority} ∪ n3 {} = {priority,count}（稀疏表语义）').toEqual(expect.arrayContaining(['priority', 'count']));
    expect(customKeys.length, '并集恰为两键（零多余列——键集由投影决定零列结构变更）').toBe(2);
    expect(table.columns.map((c) => c.key).indexOf('priority'), '固定五列在前、属性键列在后（DESIGN §2.2 列结构序）').toBeGreaterThan(4);
    for (const col of custom) {
      expect(col.editable, `custom 列 ${col.key} 应可编辑（editable=true——行内编辑仅限 C83 自定义属性值）`).toBe(true);
      expect(col.label, `custom 列 ${col.key} 列头 = 键名（micro 组头同族 §2.2）`).toBe(col.key);
    }
    const rowOf = (id: string): Record<string, string> => {
      const row = table.rows.find((r) => r.id === id);
      expect(row, `行 ${id} 应存在`).toBeDefined();
      return row!.values;
    };
    expect(rowOf('n1').priority, '有值行：priority=high 原样映射').toBe('high');
    expect(rowOf('n2').count, '稀疏表：n2 无 count 键 → 空单元格').toBe('');
    expect(rowOf('n3').priority, '稀疏表：n3 无 custom → 全空单元格').toBe('');
  });

  it('列派生确定性 + 行形状（行数 = 笔记数；行序 = 输入序保持——filter 非排序，store.notes 现序 updatedAt 倒序同族 QA 提案口径）', () => {
    const notes = sampleNotes();
    const first = buildDatabaseTable(notes);
    const second = buildDatabaseTable(notes);
    expect(second, '同输入两次调用深相等（确定性——useMemo 派生重渲防御的内存侧前提；EARS 防全量重渲协同面）').toEqual(first);
    expect(first.rows.length, '行数 = 笔记数（3）').toBe(3);
    expect(first.rows.map((r) => r.id), '行序 = 输入序保持（投影零重排——排序控件在数据库视图隐藏 §2.1 裁定同族）').toEqual(['n1', 'n2', 'n3']);
  });

  it('单元格值映射（标题原样 / 类型标签 / 标签逗号分隔微行 / 时间 yyyy-MM-dd HH:mm 本地族 / 媒体「N 项」与零「—」）', () => {
    const notes = [
      note('t1', '阅读笔记', { tags: ['阅读', '摘要'], updatedAt: new Date(2026, 11, 24, 9, 5), body: '![图](media/images/a.png)' }),
      note('t2', '空媒体笔记', { type: 'video', tags: [] })
    ];
    const values = buildDatabaseTable(notes).rows.map((r) => r.values);
    expect(values[0]!.title, '标题列 = meta.title 原样（ellipsis 为渲染面）').toBe('阅读笔记');
    expect(values[0]!.type, '类型列 = 图文（note）').toBe('图文');
    expect(values[1]!.type, '类型列 = 视频（video）——badge-{type} 同语汇').toBe('视频');
    expect(values[0]!.tags, '标签列 = 逗号分隔文本微行（全角逗号 join——QA 提案口径「逗号分隔」§2.2 登记）').toBe('阅读，摘要');
    expect(values[1]!.tags, '零标签 = 空串（微行空态渲染面归 rig）').toBe('');
    expect(values[0]!.time, '时间列 = updatedAt 本地截断形 yyyy-MM-dd HH:mm（桌面算术：本地 2026-12-24 09:05）').toBe('2026-12-24 09:05');
    expect(values[0]!.media, '媒体列 = 正文媒体引用计数「N 项」（1 项——图片语法一条）').toBe('1 项');
    expect(values[1]!.media, '零媒体引用 = 「—」弱化（text-faint——§2.2 逐字）').toBe('—');
  });

  it('媒体计数 countMediaRefs：三形态本地媒体引用（图片语法/链接语法/HTML src）= 3；https 外链零计数；零引用 = 0（extractLocalMediaRefs 同族口径）', () => {
    const body = '![图](media/images/a.png) 与 [文件](media/videos/b.mp4) 与 <audio src="media/audio/c.mp3"></audio> 与 ![网图](https://example.com/x.png)';
    expect(countMediaRefs(body), '本地媒体三形态各一 = 3（外链 https 图片排除——isExternalUrl 同族口径）').toBe(3);
    expect(countMediaRefs(''), '零引用正文 = 0（「—」弱化数据面前提）').toBe(0);
    expect(countMediaRefs('纯文本正文无媒体引用'), '纯文本零计数').toBe(0);
  });

  it('看板分组 groupBoardByType：类型固定枚举四列（VALID_NOTE_TYPES 序 + 标签语汇）；零笔记类型列照常存在（空列弱文本数据面）；列内保输入序；零拖拽零重排', () => {
    const columns = groupBoardByType(sampleNotes());
    expect(columns.map((c) => c.type), '看板列 = 类型固定枚举四列（C-8 裁定——note/link/video/music 序；列数稳定可预期 ≤4）').toEqual(['note', 'link', 'video', 'music']);
    expect(columns[0]!.notes.map((n) => n.meta.id), '图文列收 n1（列内保输入序——分组 filter 语义零重排）').toEqual(['n1']);
    expect(columns[1]!.notes.map((n) => n.meta.id), '链接列收 n2').toEqual(['n2']);
    expect(columns[2]!.notes.map((n) => n.meta.id), '视频列收 n3').toEqual(['n3']);
    expect(columns[3]!.notes, '音乐列零笔记仍存在（空列「暂无笔记」弱文本数据面——§2.3 列头照常 + 列身弱文本）').toEqual([]);
    const emptyLibrary = groupBoardByType([]);
    expect(emptyLibrary.map((c) => c.type), '库全空四列照常（结构常驻——空态 §2.5 数据面）').toEqual(['note', 'link', 'video', 'music']);
    expect(emptyLibrary.every((c) => c.notes.length === 0), '空库全列零笔记').toBe(true);
  });

  it('只读投影零写：深冻结输入不抛错 + 输出新对象 + 输入字节级零变更（不可变性证明——OQ2 只读语义数据面；renderer lib 纯函数族零 IO 纪律）', () => {
    const notes = deepFreeze(sampleNotes());
    const before = JSON.stringify(notes);
    const table = buildDatabaseTable(notes);
    const board = groupBoardByType(notes);
    expect(JSON.stringify(notes), '投影全程输入零变更（冻结下 mutation 即抛——strict 模式证明）').toBe(before);
    expect(table.rows, '输出 rows 为新数组（非输入引用透传）').not.toBe(notes);
    expect(table.rows[0], '行对象非笔记对象直引（投影产物独立形状）').not.toBe(notes[0]);
    expect(board[0]!.notes[0], '看板列内笔记内容零变更（分组不改内容——透传或浅拷贝皆合法，语义面钉内容相等）').toEqual(notes[0]);
  });

  it('禁止面零出现形状锁（EARS「必须不出现对象模型/关系/汇总/自动化/列定义」——产物键集深钉：OQ2 收窄数据面结构即契约）', () => {
    const table = buildDatabaseTable(sampleNotes());
    expect(Object.keys(table).sort(), 'DatabaseTable 键集锁死 {columns, rows}——零 relations/rollups/automations/columnDefinitions/objectModel 面').toEqual(['columns', 'rows']);
    expect(Object.keys(table.columns[0]!).sort(), 'DatabaseColumn 键集锁死 {editable, key, kind, label}——零列定义 schema 面（用户自定义列 schema 排除 §2.1）').toEqual(['editable', 'key', 'kind', 'label']);
    expect(Object.keys(table.rows[0]!).sort(), 'DatabaseRow 键集锁死 {id, values}——零汇总行/关系单元格面').toEqual(['id', 'values']);
    const board = groupBoardByType(sampleNotes());
    expect(Object.keys(board[0]!).sort(), '看板列键集锁死 {notes, type}——零拖拽/零分组 schema 面').toEqual(['notes', 'type']);
    const editResult = applyInlineEdit(sampleNotes(), 'n1', 'priority', 'urgent');
    expect(Object.keys(editResult).sort(), '行内编辑结果键集锁死 {ok, notes}（成功支）——零对象模型变更面').toEqual(['notes', 'ok']);
  });
});

describe('C84-② 行内编辑仅限 C83 自定义属性（spec §9 C84；DESIGN §2.2——validateAttrValue 同源第一闸 + note:update 全量 custom 语义 + 零新键创建面）', () => {
  it('绿守护：validateAttrValue 同源第一闸行为钉（attribute-rows 既有——控制字符/U+0000、500 码点界、1e15 数值安全域界、合法 null；C83 双层校验第一闸同口径）', () => {
    expect(validateAttrValue('正常值'), '合法值 → null（放行）').toBeNull();
    expect(validateAttrValue('bad\u0000value'), '控制字符 U+0000 → 拒（CUSTOM_ATTR_CONTROL_CHAR_RE 族——码位 U+ 记法纪律）').toContain('控制字符');
    expect(validateAttrValue('值'.repeat(500)), '500 码点界值 → 放行（上限含界）').toBeNull();
    expect(validateAttrValue('值'.repeat(501)), '501 码点 → 拒「过长」').toContain('过长');
    expect(validateAttrValue('1000000000000000'), '1e15 界值（plain decimal 识别为 number）→ 放行（绝对值不超过 1e15 含界）').toBeNull();
    expect(validateAttrValue('1000000000000001'), '1e15+1 → 拒「数值安全域」（桌面算术验算在册）').toContain('数值安全域');
  });

  it('合法编辑往返：既有键 × 合法值 → ok:true + notes 新数组 + 标量识别值写入（文本 "42" → number 42——parseAttributeValue 既有同源）+ 其他行与输入数组零变更', () => {
    const notes = sampleNotes();
    const before = JSON.stringify(notes);
    const result = applyInlineEdit(notes, 'n1', 'count', '42');
    expect(result.ok, '既有键 count × 合法文本 → 放行（validateAttrValue 同源闸零拒）').toBe(true);
    if (!result.ok) return; // 类型收窄（ok:false 支无 notes）
    expect(result.notes, '输出为新数组（不可变语义——输入零变更前提）').not.toBe(notes);
    expect(result.notes[0]!.meta.custom!.count, '标量自动识别：文本 "42" → number 42（parseAttributeValue 既有口径——YAML 反解析类型保真闭环）').toBe(42);
    expect(result.notes[0]!.meta.custom!.priority, '同行其他键零变更（priority=high 保持）').toBe('high');
    expect(result.notes[1]!.meta.custom!.priority, '其他行零变更（n2 priority=low 保持）').toBe('low');
    expect(JSON.stringify(notes), '输入数组字节级零变更（失败/成功两侧皆零写半态——C83 同口径）').toBe(before);
  });

  it('非法值拒绝零写：控制字符值 → ok:false 中文消息 + 输入零变更（EARS 不写半态数据面——近场 form-hint-error 微行文案面归渲染层）', () => {
    const notes = sampleNotes();
    const before = JSON.stringify(notes);
    const result = applyInlineEdit(notes, 'n1', 'priority', 'bad\u0000value');
    expect(result.ok, '控制字符值应拒（validateAttrValue 同源第一闸）').toBe(false);
    if (result.ok) return;
    expect(result.message, '拒绝消息为中文近场文案族（form-hint-error 微行数据面）').toContain('控制字符');
    expect(JSON.stringify(notes), '拒绝路径输入零变更（零写半态——C83「不得写入半态」同口径）').toBe(before);
    const longResult = applyInlineEdit(notes, 'n1', 'priority', '值'.repeat(501));
    expect(longResult.ok, '501 码点超长值应拒').toBe(false);
    if (!longResult.ok) {
      expect(longResult.message, '超长拒绝消息含「过长」（500 上限公式族）').toContain('过长');
    }
  });

  it('固定列拒绝：title/type/tags/time/media 五键全拒 ok:false（行内编辑仅限 C83 自定义属性——OQ2 收窄锁定面；只读列 hover 零 affordance §2.2）', () => {
    const notes = sampleNotes();
    const before = JSON.stringify(notes);
    for (const fixedKey of ['title', 'type', 'tags', 'time', 'media']) {
      const result = applyInlineEdit(notes, 'n1', fixedKey, 'hack-value');
      expect(result.ok, `固定列 ${fixedKey} 应拒（编辑面 = custom 属性列 exclusively）`).toBe(false);
      if (!result.ok) {
        expect(result.message.length, `固定列 ${fixedKey} 拒绝消息非空中文（近场披露数据面）`).toBeGreaterThan(0);
      }
    }
    expect(JSON.stringify(notes), '全拒路径输入零变更').toBe(before);
  });

  it('新键零创建面 + 行不存在防御：并集外键拒绝（键集由投影决定——新键走 C83 属性分区入口 §2.2）；rowId 不存在拒绝（防御面零写）', () => {
    const notes = sampleNotes();
    const before = JSON.stringify(notes);
    const newKey = applyInlineEdit(notes, 'n1', 'brand-new', 'value');
    expect(newKey.ok, '并集外新键应拒（数据库视图零新键创建面——收窄纪律；「品牌新键」不在任何笔记 custom）').toBe(false);
    const ghostRow = applyInlineEdit(notes, 'ghost-id', 'priority', 'value');
    expect(ghostRow.ok, 'rowId 不存在应拒（防御面——零写零幻觉行）').toBe(false);
    expect(JSON.stringify(notes), '两拒路径输入零变更').toBe(before);
  });
});

describe('批 2 命令面板动作契约钉（spec §7 通用纪律 ≤3/批；DESIGN §6.4 定稿——C84 侧 view.database）', () => {
  it('view.database 动作登记（commands.ts 源码守护——§6.4 定稿 label「数据库视图」+ keywords 定稿面 + group 视图 + 分段控件同函数双入口 OQ9；36→39 顶格三枚之一）', async () => {
    const commands = await readFile(join(REPO_ROOT, 'src', 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands.includes("id: 'view.database'"), '命令面板应登记 view.database 动作（§6.4 定稿表——C84 入口双段之一；批 2 ≤3 动作限额内）').toBe(true);
    expect(commands.includes('数据库视图'), 'view.database label 应逐字「数据库视图」（§6.4 定稿源——文案逐字纪律）').toBe(true);
    expect(commands.includes("'看板'"), 'view.database keywords 应含「看板」（§6.4 定稿 keywords 族：数据库/表格/看板/投影/database/table/kanban）').toBe(true);
    expect(/view\.database[\s\S]{0,200}group: '视图'/.test(commands), 'view.database 应归 group 视图（§6.4 定稿——分组显示序 动作→视图→笔记）').toBe(true);
  });
});