/**
 * C84 数据库轻量视图 · 投影纯函数模块（0.18.0 批 2 iter-2；DESIGN §2.2/§2.3 /
 * system-design §2.1-§2.5）：零依赖、零 DOM、零 store、零 IO——node 环境直接单测
 * （database-view.test.ts 14 例契约先写；写测试角色 ≠ 写代码角色）。
 *
 * OQ2 收窄硬边界（spec §9 C84「必须不出现对象模型/关系/汇总/自动化/列定义」）：产物键集即契约——
 * DatabaseTable {columns, rows} / DatabaseColumn {editable, key, kind, label} / DatabaseRow {id, values} /
 * BoardColumn {notes, type} / 行内编辑结果 {ok, notes}｜{ok, message} 五键集形状锁由测试钉死。
 * 零配置 = 固定五列定序（标题|类型|标签|时间|媒体）+ 全库 custom 键并集自动派生（稀疏表语义：
 * 无值 = 空单元格）；禁止面以形状锁承载（结构即契约——OQ2 收窄数据面）。
 *
 * 口径登记（system-design §2.1/§2.2 + test-plan §7.2 待定项 6 收敛面）：
 * - 行序 = 输入序保持（投影零重排——排序控件在数据库视图隐藏 §2.1 裁定；组件侧派生链
 *   sortNotes 'updated' 固定口径承载行序（DatabaseView useMemo），本模块不排序——不依赖
 *   store.notes 现序假设，坑 #10 确定性纪律）；
 * - 属性列序 = ASCII 字母序（C83 键序分区纪律族单源——kebab-case 白名单键面，默认 sort 码位序
 *   即 ASCII 序；固定五列在前、属性键列在后）；
 * - 标签列 join = 全角逗号（测试夹具钉「阅读，摘要」——QA 提案口径 §2.2 登记；零标签 = 空串）；
 * - 时间列 = updatedAt 本地截断形 yyyy-MM-dd HH:mm（localDateStamp/localTimeLabel 单源词族——
 *   templates.ts；ISO 解析 → 本地 getter 零 UTC 直出，时区纪律 calendar-view 同族；list-item-time
 *   同语汇）；
 * - 媒体列 = countMediaRefs 计数「N 项」；零引用 = 「—」（em dash 弱化 text-faint——system-design
 *   §2.1 verbatim 面；计数口径链见 shared/preview-text C84 分区）；
 * - 行内编辑范围 = 该笔记 custom 段既有键（system-design §2.2「编辑目标 = 该笔记 custom 段已存在
 *   键的属性格」verbatim 面——稀疏空格为只读展示面；新键唯一入口 = C83 属性分区 NoteAttributesSection；
 *   test-plan §7.2 待定项 6「空单元格读法」收敛登记）；校验 = validateAttrValue 同源第一闸（C83
 *   双层校验第一闸同口径——主进程 validateCustom 终闸兜底）；写入值 = parseAttributeValue 标量
 *   识别（"42" → 42——YAML 反解析类型保真闭环）。
 * - 失败零写半态（C83「不得写入半态」同口径）：任一门拒绝即返回中文近场消息（form-hint-error
 *   微行数据面——渲染层文案面），输入数组字节级零变更。
 */
import type { Note, NoteType } from '../../shared/types';
import { VALID_NOTE_TYPES } from '../../shared/constants';
import { countMediaReferences } from '../../shared/preview-text';
import { attrValueToText, parseAttributeValue, validateAttrValue } from './attribute-rows';
import { localDateStamp, localTimeLabel } from './templates';

/** 表格列定义（DatabaseColumn 键集锁 {editable, key, kind, label}——零列定义 schema 面，OQ2 收窄） */
export interface DatabaseColumn {
  /** 列键（固定列 = 维度键 title/type/tags/time/media；属性列 = custom 键名） */
  key: string;
  /** 列头可见文本（属性列 = 键名——micro 组头同族 §2.2；固定列 = 维度名） */
  label: string;
  /** 列类别（fixed = 固定维度只读面；custom = 属性键投影列） */
  kind: 'fixed' | 'custom';
  /** 行内可编辑（固定列 false——OQ2 收窄锁定；custom 列 true——仅限 C83 自定义属性值） */
  editable: boolean;
}

/** 表格行（DatabaseRow 键集锁 {id, values}——零汇总行/关系单元格面） */
export interface DatabaseRow {
  /** 笔记 id（行锚点——selectNote 打开与行内编辑 rowId 消费面） */
  id: string;
  /** 单元格值映射（列键 → 展示文本；稀疏表：行无该键 = 空串） */
  values: Record<string, string>;
}

/** 表格投影产物（DatabaseTable 键集锁 {columns, rows}——零 relations/rollups/automations 面） */
export interface DatabaseTable {
  columns: DatabaseColumn[];
  rows: DatabaseRow[];
}

/** 看板列（BoardColumn 键集锁 {notes, type}——零拖拽/零分组 schema 面，C-8 裁定） */
export interface BoardColumn {
  /** 类型（VALID_NOTE_TYPES 固定枚举四列——note/link/video/music 序） */
  type: NoteType;
  /** 列内笔记（保输入序——分组 filter 语义零重排；零拖拽 = 零重排 API 面） */
  notes: Note[];
}

/** 行内编辑结果（成功支 {ok, notes} 键集锁 / 失败支 {ok, message}——零对象模型变更面；
 *  失败零写半态——C83「不得写入半态」同口径） */
export type InlineEditResult =
  | { ok: true; notes: Note[] }
  | { ok: false; message: string };

/** 固定五列定序（DESIGN §2.2 逐字——标题|类型|标签|时间|媒体；label = 维度名；
 *  类型列单元格值用 TYPE_LABEL 同语汇——badge-{type} 文本形态） */
const FIXED_COLUMNS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'title', label: '标题' },
  { key: 'type', label: '类型' },
  { key: 'tags', label: '标签' },
  { key: 'time', label: '时间' },
  { key: 'media', label: '媒体' }
];

/** 固定键集（行内编辑拒绝面——OQ2 收窄锁定：编辑仅限 C83 自定义属性值） */
const FIXED_KEY_SET: ReadonlySet<string> = new Set(FIXED_COLUMNS.map((c) => c.key));

/** 类型标签文案（ItemList TYPE_LABEL 同语汇——模块私有 const 零导出同值本地定义；
 *  CalendarView/CommandPalette/HoverPreviewCard 先例纪律——跨组件 import 成环，lib 侧同源词族本地登记） */
const TYPE_LABEL: Record<NoteType, string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 时间列单元格：updatedAt ISO → 本地截断形 yyyy-MM-dd HH:mm（localDateStamp/localTimeLabel
 *  单源词族——本地时区纪律零 UTC 直出；list-item-time 同语汇 §2.2） */
function formatLocalMinute(iso: string): string {
  const d = new Date(iso);
  return `${localDateStamp(d)} ${localTimeLabel(d)}`;
}

/** 媒体列单元格：计数「N 项」；零引用 = 「—」（em dash 弱化 text-faint——system-design §2.1 verbatim 面） */
function formatMediaCell(body: string): string {
  const total = countMediaRefs(body);
  return total > 0 ? `${total} 项` : '—';
}

/**
 * 表格投影（DESIGN §2.2 列结构：固定五列定序 + [自定义属性键列…]——零配置自动派生）。
 * 列集 = 固定维度 + 全库 custom 键并集（单次遍历派生——watcher 刷新 useMemo 自动重算，待办视图
 * 同款；ASCII 字母序——C83 键序分区纪律族）；行序 = 输入序保持（零重排）；确定性 = 同输入两次
 * 调用深相等（useMemo 派生防全量重渲的内存侧前提——EARS「与 C100 协同」条款）。
 */
export function buildDatabaseTable(notes: Note[]): DatabaseTable {
  const keyUnion = new Set<string>();
  for (const note of notes) {
    const custom = note.meta.custom;
    if (custom !== undefined) {
      for (const key of Object.keys(custom)) keyUnion.add(key);
    }
  }
  const customKeys = [...keyUnion].sort();
  const columns: DatabaseColumn[] = [
    ...FIXED_COLUMNS.map((c) => ({ key: c.key, label: c.label, kind: 'fixed' as const, editable: false })),
    ...customKeys.map((key) => ({ key, label: key, kind: 'custom' as const, editable: true }))
  ];
  const rows: DatabaseRow[] = notes.map((note) => {
    const values: Record<string, string> = {
      title: note.meta.title,
      type: TYPE_LABEL[note.meta.type],
      tags: note.meta.tags.join('，'),
      time: formatLocalMinute(note.meta.updatedAt),
      media: formatMediaCell(note.body)
    };
    const custom = note.meta.custom;
    for (const key of customKeys) {
      const value = custom === undefined ? undefined : custom[key];
      values[key] = value !== undefined ? attrValueToText(value) : '';
    }
    return { id: note.meta.id, values };
  });
  return { columns, rows };
}

/**
 * 看板分组（C-8 裁定：类型固定枚举四列——VALID_NOTE_TYPES 序 note/link/video/music；列数稳定
 * 可预期 ≤4 认知负荷。零笔记类型列照常存在 = 空列「暂无笔记」弱文本数据面 §2.3；列内保输入序
 * （分组 filter 语义零重排——排序由组件侧派生链承载）；零拖拽 = 分组函数零重排 API 面——
 * 类型迁移仅经笔记编辑（属性编辑器既有面），零新交互契约面）。
 */
export function groupBoardByType(notes: Note[]): BoardColumn[] {
  return VALID_NOTE_TYPES.map((type) => ({
    type,
    notes: notes.filter((note) => note.meta.type === type)
  }));
}

/**
 * 媒体计数（表格媒体列「N 项」数据源；DESIGN §2.2——内存 body 轻量计数零 IPC，C01 先例）。
 * 同源派生：shared/preview-text countMediaReferences（total = images+videos+audios；三形态
 * 图片语法/链接语法/HTML src + 外链零计数口径链见 preview-text C84 分区头注）。
 */
export function countMediaRefs(body: string): number {
  const { images, videos, audios } = countMediaReferences(body);
  return images + videos + audios;
}

/**
 * 行内编辑数据面（DESIGN §2.2——OQ2 收窄锁定面：仅既有键值修改；零新键创建面）。
 * 门序：①行存在防御（rowId 未命中零写零幻觉行）→ ②固定列拒绝（五维键全拒——只读投影）→
 * ③该笔记既有键校验（并集外新键拒——新键走 C83 属性分区入口；稀疏空格只读展示）→
 * ④validateAttrValue 同源第一闸（控制字符/超长/数值安全域——C83 双层校验第一闸同口径；
 * 主进程 validateCustom 终闸 = 正确性面兜底，纵深防御双闸纪律延续）。
 * 成功支：parseAttributeValue 标量识别写入（{...custom, [key]} 新对象——输入数组字节级零变更，
 * 不可变语义）；note:update 写路径（read-modify-write + mtime 乐观锁 + CONFLICT 既有族）=
 * 组件侧接线（DatabaseView AttributeCell commit 面——system-design §2.2；IPC 面归 Phase 3/rig）。
 * 值未变零提交防御（防空写面）在组件 commit 入口承载（updateNote 无变更不发起——§2.2 状态机面）。
 */
export function applyInlineEdit(notes: Note[], rowId: string, key: string, text: string): InlineEditResult {
  const index = notes.findIndex((note) => note.meta.id === rowId);
  if (index < 0) {
    return { ok: false, message: '目标笔记不存在，行内编辑已拒绝' };
  }
  if (FIXED_KEY_SET.has(key)) {
    return { ok: false, message: `固定维度列「${key}」为只读投影——行内编辑仅限自定义属性值` };
  }
  const prevCustom = notes[index].meta.custom;
  if (prevCustom === undefined || !Object.keys(prevCustom).includes(key)) {
    return { ok: false, message: `该笔记暂无属性「${key}」——新增属性键请通过笔记属性面板` };
  }
  const valueError = validateAttrValue(text);
  if (valueError !== null) {
    return { ok: false, message: valueError };
  }
  const nextNotes = notes.map((note, i) =>
    i === index
      ? { ...note, meta: { ...note.meta, custom: { ...prevCustom, [key]: parseAttributeValue(text) } } }
      : note
  );
  return { ok: true, notes: nextNotes };
}