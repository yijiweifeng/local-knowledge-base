/**
 * C83 属性编辑器（front-matter 自定义属性）— FrontmatterCodec 扩展测试先写（v0.17.0 批 1；
 * QA「严过关」撰写，写测试角色 ≠ 写代码角色）。落位对齐 system-design §8 测试落位清单
 * （core/__tests__/frontmatter-custom.test.ts——C83 codec 宽读严写/键序）。
 *
 * 依据（契约回溯）：
 * - spec.md §9 C83 EARS-①②：属性入 front-matter 白名单且键序稳定（FrontmatterCodec diff 纪律）；
 *   非法值（类型不符/超长）披露 VALIDATION 信封、不得写入半态。
 * - spec.md §4 数据兼容红线：FRONTMATTER_KEYS 键序稳定；自定义属性键走扩展白名单（OQ7 复核）。
 * - system-design §3.1-§3.4（锁定）：FrontMatter.custom?: Record<string, CustomAttrValue>；
 *   键名规则 /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/ + 长度 2-64 + FRONTMATTER_KEYS 碰撞禁止 +
 *   custom-kb- 前缀保留 + 单篇 ≤20 键；值规则 string ≤500 码点无控制字符 / number 有限 |v|≤1e15 /
 *   boolean；宽读严写（读侧非法键剔除不断篇——数据可达性优先；写侧 validateCustom 前置 atomicWrite）；
 *   键序分区（固定键段 FRONTMATTER_KEYS 序零改动 + 自定义段字母序 ASCII——同键集恒同序）；
 *   中文消息规范（属性键不合法/属性值超长/自定义属性数量超限）。
 * - system-design §3.3：NoteService pickMutableMeta 携带 custom（整对象替换语义：{}=清空、
 *   缺键=不动）；update merged 后 atomicWrite 前 validateCustom（不写半态）。
 * - system-design §3.5：自定义属性不入倒排索引（Doc 形状零变更——INDEX_FILE_VERSION=1 不动）。
 *
 * 红绿预期：custom 相关用例红相位预期红（codec 现丢弃未知键、无 validateCustom）；
 * 零回归守护类当前即绿。MCP 只读输出面见 src/mcp/__tests__/mcp-custom-attrs.test.ts。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FrontmatterCodec } from '../frontmatter';
import { ValidationError } from '../safe-fs';
import { createTestEnv, type TestEnv } from './fixtures';
import { FRONTMATTER_KEYS } from '../../shared/constants';
import type { FrontMatter, Note } from '../../shared/types';

const codec = new FrontmatterCodec();

/** 契约镜像类型（红相位 FrontMatter 未增补 custom——本地过渡，类型落地后结构一致） */
type CustomAttrValue = string | number | boolean;
type MetaWithCustom = FrontMatter & { custom?: Record<string, CustomAttrValue> };
type BuildMetaInput = Partial<FrontMatter> & { title: string; attrs?: never } & { custom?: Record<string, CustomAttrValue> };

function validMeta(overrides: Partial<FrontMatter> = {}): FrontMatter {
  return {
    id: randomUUID(),
    type: 'note',
    title: '测试标题',
    tags: ['a', 'b'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-02T00:00:00.000Z',
    ...overrides
  };
}

/** front-matter 区块行提取（首尾 --- 之间） */
function fmLines(raw: string): string[] {
  const lines = raw.split('\n');
  expect(lines[0], '序列化输出首行应为 --- front-matter 起始标记').toBe('---');
  const end = lines.indexOf('---', 1);
  expect(end, '序列化输出缺少 --- front-matter 结束标记').toBeGreaterThan(1);
  return lines.slice(1, end);
}

/** VALIDATION 信封断言：错误码 + 简体中文消息 + 可选关键词（EARS C83-②披露口径） */
function expectValidation(fn: () => unknown, scene: string, keyword?: string): void {
  let caught: unknown = null;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  expect(caught, `${scene}：应抛 ValidationError（VALIDATION 信封——EARS C83-②）`).toBeInstanceOf(ValidationError);
  expect((caught as ValidationError).code, `${scene}：错误码应为 VALIDATION`).toBe('VALIDATION');
  const message = (caught as ValidationError).message;
  expect(/[\u4e00-\u9fff]/.test(message), `${scene}：错误消息应为简体中文披露：${message}`).toBe(true);
  if (keyword !== undefined) {
    expect(message, `${scene}：消息应含规范关键词「${keyword}」（§3.4 中文消息规范）：${message}`).toContain(keyword);
  }
}

describe('C83 codec 键序分区与 diff 稳定（system-design §3.2；EARS C83-①键序稳定）', () => {
  it('serialize：固定键段 FRONTMATTER_KEYS 序零改动 + 自定义键段字母序（ASCII）置其后', () => {
    const meta: MetaWithCustom = { ...validMeta(), custom: { status: 'reading', priority: 2, topic: 'kb' } };
    const lines = fmLines(codec.serialize(meta, '正文'));
    const lineIndex = (key: string): number => lines.findIndex((l) => l.startsWith(`${key}:`));
    const stdKeys = ['id', 'type', 'title', 'tags', 'createdAt', 'updatedAt'];
    const stdIdx = stdKeys.map(lineIndex);
    expect(stdIdx.every((v) => v >= 0), `固定键行缺失：${stdKeys.filter((_, i) => stdIdx[i] < 0).join(', ')}`).toBe(true);
    for (let i = 1; i < stdIdx.length; i += 1) {
      expect(stdIdx[i], `固定键序错乱：${stdKeys[i]} 应在 ${stdKeys[i - 1]} 之后（FRONTMATTER_KEYS 键序稳定红线）`).toBeGreaterThan(stdIdx[i - 1]);
    }
    const maxStd = Math.max(...stdIdx);
    const iPriority = lineIndex('priority');
    const iStatus = lineIndex('status');
    const iTopic = lineIndex('topic');
    expect(iPriority, '自定义键 priority 应在全部固定键之后（键序分区——§3.2）').toBeGreaterThan(maxStd);
    expect(iStatus, '自定义段字母序：priority < status（ASCII 比较）').toBeGreaterThan(iPriority);
    expect(iTopic, '自定义段字母序：status < topic').toBeGreaterThan(iStatus);
  });

  it('标量序列化形态：string 双引号、number/boolean 无引号原生标量（YAML 反解析类型保真闭环）', () => {
    const meta: MetaWithCustom = { ...validMeta(), custom: { status: 'reading', priority: 2, flag: true, ratio: 0.5 } };
    const lines = fmLines(codec.serialize(meta, '正文'));
    expect(lines.find((l) => l.startsWith('status:')), 'string 值应双引号（yamlQuote 既有口径）').toBe('status: "reading"');
    expect(lines.find((l) => l.startsWith('priority:')), 'number 值应无引号原生标量（反解析回 number）').toBe('priority: 2');
    expect(lines.find((l) => l.startsWith('flag:')), 'boolean 值应无引号原生标量').toBe('flag: true');
    expect(lines.find((l) => l.startsWith('ratio:')), 'number 小数值应无引号原生标量').toBe('ratio: 0.5');
  });

  it('往返幂等：serialize(parseFull(serialize(meta))) 字节级一致且 custom 类型保全', () => {
    const meta: MetaWithCustom = { ...validMeta(), custom: { status: 'reading', priority: 2, flag: true } };
    const once = codec.serialize(meta, '正文内容');
    const reparsed = codec.parseFull(once);
    const again = codec.serialize(reparsed.meta as MetaWithCustom, reparsed.body);
    expect(again, '二次序列化字节级不一致——键序/类型不稳定即 diff 噪声（EARS 键序稳定）').toBe(once);
    expect((reparsed.meta as MetaWithCustom).custom, '往返后 custom 应保全（值与类型）')
      .toEqual({ status: 'reading', priority: 2, flag: true });
  });

  it('同键集插入序不同 → 序列化字节全等（字母序裁定：插入序随 UI 路径漂移免疫——diff 稳定）', () => {
    // 固定 id（随机 id 会使字节比较因 id 差异假红——单变量纪律）+ 判别力前提（custom 段在位）
    const metaA: MetaWithCustom = { ...validMeta({ id: 'fixed-insertion-order' }), custom: { status: 'reading', priority: 2 } };
    const metaB: MetaWithCustom = { ...validMeta({ id: 'fixed-insertion-order' }), custom: { priority: 2, status: 'reading' } };
    const outA = codec.serialize(metaA, '正文');
    expect(outA, '前置：序列化输出应含 custom 键行（custom 段缺席时本断言无插入序判别力——红相位预期红）').toContain('status:');
    expect(codec.serialize(metaB, '正文'), '同键集不同插入序应产出字节全等文件（字母序恒同序）').toBe(outA);
  });

  it('custom 空对象/undefined → 零输出行（未定义可选键自动省略惯例——frontmatter.ts:133 注释同款）', () => {
    // 固定 id（随机 id 使零输出行比较因 id 差异假红——单变量纪律）+ 阳性对照（判别力前提）
    const fixed = { id: 'fixed-empty-custom' };
    const withKeys = codec.serialize({ ...validMeta(fixed), custom: { status: 'reading' } } as MetaWithCustom, '正文');
    expect(withKeys, '前置对照：含键 custom 序列化应含 status 行（否则「空值零输出行」断言无判别力——红相位预期红）').toContain('status:');
    const emptyObj: MetaWithCustom = { ...validMeta(fixed), custom: {} };
    const undefinedCustom: MetaWithCustom = { ...validMeta(fixed) };
    const linesEmpty = fmLines(codec.serialize(emptyObj, '正文'));
    const linesPlain = fmLines(codec.serialize(undefinedCustom, '正文'));
    expect(linesEmpty, 'custom={} 应零输出行（不落空段）').toEqual(linesPlain);
    expect(codec.serialize(emptyObj, '正文'), 'custom={} 与无 custom 字节全等').toBe(codec.serialize(undefinedCustom, '正文'));
  });

  it('无自定义属性零回归守护：固定键段 serialize 输出与现行口径字节一致（frontmatter.test 受保护同构）', () => {
    const id = randomUUID();
    const meta: MetaWithCustom = { ...validMeta({ id, tags: ['a'] }) };
    const out = codec.serialize(meta, '正文');
    expect(fmLines(out), '固定键输出行应逐行等于现行口径（无 custom 时零变化——受保护基线同构守护）').toEqual([
      `id: "${id}"`,
      'type: "note"',
      'title: "测试标题"',
      'tags: ["a"]',
      'createdAt: "2025-01-01T00:00:00.000Z"',
      'updatedAt: "2025-01-02T00:00:00.000Z"'
    ]);
    expect(out.endsWith('\n\n正文'), '正文分隔形态应零回归（--- 后空行 + 正文）').toBe(true);
  });
});

describe('C83 validateCustom 严写校验（system-design §3.1/§3.4；EARS C83-② VALIDATION 信封）', () => {
  const validate = (custom?: Record<string, CustomAttrValue>): void => {
    // 契约提案：FrontmatterCodec 公开方法 validateCustom（§3.2 签名）——红相位方法未建即 TypeError（红）
    (codec as unknown as { validateCustom(c?: Record<string, CustomAttrValue>): void }).validateCustom(custom);
  };

  it('键名规则：空键/单字符/65 字符/含空格/数字开头/固定键碰撞/custom-kb- 前缀 → ValidationError「属性键不合法」', () => {
    const bad: Array<[string, Record<string, CustomAttrValue>]> = [
      ['空键名', { '': 'v' }],
      ['单字符键（长度下限 2）', { a: 'v' }],
      ['65 字符键（长度上限 64）', { [`${'k'.repeat(64)}y`]: 'v' }],
      ['含空格键', { 'My Key': 'v' }],
      ['大写字母键', { Status: 'v' }],
      ['数字开头键', { '1abc': 'v' }],
      ['固定键碰撞 title', { title: 'v' }],
      ['固定键碰撞 id', { id: 'v' }],
      ['固定键碰撞 createdAt', { createdAt: 'v' }],
      ['思源保留前缀 custom-kb-', { 'custom-kb-note-id': 'v' }]
    ];
    for (const [scene, custom] of bad) {
      expectValidation(() => validate(custom), `validateCustom ${scene}`, '属性键');
    }
    // 碰撞集自证：固定键名单未漂移
    expect(FRONTMATTER_KEYS).toContain('title');
    expect(FRONTMATTER_KEYS).toContain('id');
  });

  it('键名合法边界：2 字符/64 字符/多段 kebab 通过（值域内零误杀）', () => {
    expect(() => validate({ ab: 'v' }), '2 字符键（长度下限）应通过').not.toThrow();
    expect(() => validate({ [`${'k'.repeat(63)}y`]: 'v' }), '64 字符键（长度上限）应通过').not.toThrow();
    expect(() => validate({ 'reading-status-2': 'v' }), '多段 kebab-case 键应通过').not.toThrow();
  });

  it('值规则 string：500 码点通过、501 拒（「属性值超长」）；控制字符（含 \\n）拒', () => {
    expect(() => validate({ sv: 'x'.repeat(500) }), '500 码点（上限内）应通过').not.toThrow();
    expectValidation(() => validate({ sv: 'x'.repeat(501) }), '501 码点超限', '属性值超长');
    expectValidation(() => validate({ sv: 'a\nb' }), 'string 含换行控制字符应拒（标量属性纪律——多行内容属正文）', '属性');
    expectValidation(() => validate({ sv: 'a\tb' }), 'string 含制表控制字符应拒', '属性');
  });

  it('值规则 number：有限且 |v| ≤ 1e15 通过；NaN/Infinity/超限拒；boolean 通过；object/array/null 拒', () => {
    expect(() => validate({ nm: 0 }), '0 应通过').not.toThrow();
    expect(() => validate({ nm: 1e15 }), '1e15（序列化安全域上界）应通过').not.toThrow();
    expectValidation(() => validate({ nm: Number.NaN }), 'NaN 应拒');
    expectValidation(() => validate({ nm: Number.POSITIVE_INFINITY }), 'Infinity 应拒');
    expectValidation(() => validate({ nm: 1e15 + 10 }), '超 1e15 上界应拒');
    expect(() => validate({ b1: true, c2: false }), 'boolean 双值应通过').not.toThrow();
    expectValidation(() => validate({ ob: {} as unknown as CustomAttrValue }), 'object 值应拒（v1 标量三型）');
    expectValidation(() => validate({ av: [] as unknown as CustomAttrValue }), 'array 值应拒（v1 标量三型）');
    expectValidation(() => validate({ nm: null as unknown as CustomAttrValue }), 'null 值应拒');
  });

  it('数量上限：单篇 ≤20 键——21 键拒（「自定义属性数量超限」）、20 键通过', () => {
    const keys21: Record<string, CustomAttrValue> = {};
    for (let i = 0; i < 21; i += 1) keys21[`key-${String(i).padStart(2, '0')}`] = 'v';
    expectValidation(() => validate(keys21), '21 键超限', '数量超限');
    const keys20: Record<string, CustomAttrValue> = {};
    for (let i = 0; i < 20; i += 1) keys20[`key-${String(i).padStart(2, '0')}`] = 'v';
    expect(() => validate(keys20), '20 键（上限内）应通过').not.toThrow();
  });

  it('undefined/空对象不抛（缺键 = 本次不动语义的宽容面——写路径由 NoteService 整对象替换承载）', () => {
    expect(() => validate(undefined), 'validateCustom(undefined) 应不抛').not.toThrow();
    expect(() => validate({}), 'validateCustom({}) 应不抛').not.toThrow();
  });

  it('buildMeta 携带 custom 经同闸校验：合法透传、非法抛（create 路径与 update 路径校验同闸——§3.2）', () => {
    const ok: BuildMetaInput = { title: '属性笔记', custom: { status: 'reading', priority: 3 } };
    const meta = codec.buildMeta(ok) as MetaWithCustom;
    expect(meta.custom, 'buildMeta 应保留合法 custom（create 路径携带——EARS C83-① 写入链路起点）')
      .toEqual({ status: 'reading', priority: 3 });
    const badInput: BuildMetaInput = { title: '属性笔记', custom: { 'Bad Key': 'v' } };
    expectValidation(() => codec.buildMeta(badInput), 'buildMeta 非法 custom', '属性键');
  });
});

describe('C83 宽读（system-design §3.2——读路径宽：非法键剔除不断篇，数据可达性优先）', () => {
  const head = (id: string): string[] => [
    '---',
    `id: "${id}"`,
    'type: note',
    'title: t',
    'tags: []',
    'createdAt: "2025-01-01T00:00:00.000Z"',
    'updatedAt: "2025-01-02T00:00:00.000Z"'
  ];

  it('文件含非法自定义键（键名非法/值类型非法）→ 该键剔除不抛错，固定键段与合法 custom 键完好', () => {
    const id = randomUUID();
    const raw = [...head(id), 'Bad Key: v', 'arr: [1, 2]', 'status: reading', '---', '', '正文'].join('\n');
    let parsed: { meta: MetaWithCustom; body: string } | null = null;
    expect(() => {
      parsed = codec.parseFull(raw);
    }, '宽读：非法自定义键不得断整篇（数据可达性优先——外部手改/旧版本文件兼容）').not.toThrow();
    expect(parsed!.meta.title, '固定键段应完好').toBe('t');
    expect((parsed!.meta as MetaWithCustom).custom, '合法 custom 键应保留、非法键应剔除')
      .toEqual({ status: 'reading' });
  });

  it('合法 custom 标量保真：number/boolean 原生标量按解析类型保留（值类型保真——§3.2）', () => {
    const id = randomUUID();
    const raw = [...head(id), 'count: 42', 'ratio: 0.5', 'flag: true', 'name: x', '---', '', '正文'].join('\n');
    const parsed = codec.parseFull(raw) as { meta: MetaWithCustom };
    expect(parsed.meta.custom, 'custom 标量应按 YAML 解析类型保真（count 为 number 非 "42"）')
      .toEqual({ count: 42, ratio: 0.5, flag: true, name: 'x' });
  });
});

describe('C83 NoteService 写路径（system-design §3.3——整对象替换 + 不写半态；EARS C83-①②）', () => {
  let env: TestEnv;
  beforeEach(async () => {
    env = await createTestEnv();
  });
  afterEach(async () => {
    await env.cleanup();
  });

  it('create 携带 custom：落盘 front-matter 含自定义键行（字母序段）+ 读回保全', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '属性笔记', tags: [], createdAt: '', updatedAt: '', custom: { status: 'reading', priority: 2 } } as unknown as FrontMatter,
      body: '正文',
      relativePath: '',
      absolutePath: undefined
    });
    const raw = await readFile(join(env.root, 'notes', `${created.meta.id}.md`), 'utf8');
    const lines = fmLines(raw);
    expect(lines.some((l) => l.startsWith('status:')), `落盘 front-matter 应含 status 自定义键行：${lines.join(' / ')}`).toBe(true);
    expect(lines.some((l) => l.startsWith('priority:')), '落盘 front-matter 应含 priority 自定义键行').toBe(true);
    expect((created.meta as MetaWithCustom).custom, 'create 返回 meta 应携带 custom').toEqual({ status: 'reading', priority: 2 });
    const readBack = await env.notes.read(created.meta.id);
    expect((readBack.meta as MetaWithCustom).custom, '读回应保全 custom（写入即读回一致）').toEqual({ status: 'reading', priority: 2 });
  });

  it('update 补丁未携带 custom → 磁盘既有 custom 存活（merged 展开链——思源拉取覆盖兼容关键）', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '存活笔记', tags: [], createdAt: '', updatedAt: '', custom: { status: 'reading' } } as unknown as FrontMatter,
      body: '原始正文',
      relativePath: '',
      absolutePath: undefined
    });
    const { mtimeMs } = await env.safeFs.readWithMtime(join(env.root, 'notes', `${created.meta.id}.md`));
    await env.notes.update(created.meta.id, {
      meta: { title: '改题笔记' } as unknown as FrontMatter,
      body: '新正文',
      relativePath: created.relativePath,
      absolutePath: undefined
    }, mtimeMs);
    const raw = await readFile(join(env.root, 'notes', `${created.meta.id}.md`), 'utf8');
    expect(raw, '补丁未携带 custom 时磁盘既有 custom 键应存活（pickMutableMeta 缺键不动语义）').toContain('status: "reading"');
  });

  it('update custom={} → 清空全部自定义属性（整对象替换语义——{} = 清空）', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '清空笔记', tags: [], createdAt: '', updatedAt: '', custom: { status: 'reading', priority: 2 } } as unknown as FrontMatter,
      body: '正文',
      relativePath: '',
      absolutePath: undefined
    });
    const abs = join(env.root, 'notes', `${created.meta.id}.md`);
    // 前置自证：create 后磁盘已含 custom 键行（防红相位「本就没写入」的空洞绿——先决条件断言）
    const rawBefore = await readFile(abs, 'utf8');
    expect(rawBefore, '前置：create 携带 custom 后磁盘应含 status 键行（清空断言的前提——先写后清全链自证）').toContain('status:');
    const { mtimeMs } = await env.safeFs.readWithMtime(abs);
    // 类型标注修正（迭代 3 任务书授权项·最小修正）：patch 有意省略 body——update 服务端语义
    // 即 patch.body === undefined 时保留磁盘正文（note-service.ts body 三元分支）；字面量缺
    // Note 必填 body 属 TS2345 类型噪声，以断言收敛形态。断言语义与运行时行为零改动。
    await env.notes.update(created.meta.id, {
      meta: { custom: {} } as unknown as FrontMatter,
      relativePath: created.relativePath,
      absolutePath: undefined
    } as unknown as Note, mtimeMs);
    const raw = await readFile(abs, 'utf8');
    expect(raw, 'custom={} 应清空自定义键行（整对象替换——面板保存即全量提交）').not.toContain('status:');
    expect(raw, '清空后固定键段应完好（标题零回归）').toContain('title: "清空笔记"');
  });

  it('不得写入半态：update 非法 custom 抛 VALIDATION 且磁盘文件字节不变', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '半态防线', tags: [], createdAt: '', updatedAt: '' } as unknown as FrontMatter,
      body: '原始正文',
      relativePath: '',
      absolutePath: undefined
    });
    const abs = join(env.root, 'notes', `${created.meta.id}.md`);
    const before = createHash('sha256').update(await readFile(abs)).digest('hex');
    const { mtimeMs } = await env.safeFs.readWithMtime(abs);
    const patch: Note = {
      meta: { ...created.meta, custom: { broken: {} as unknown as CustomAttrValue } } as unknown as FrontMatter,
      body: '新正文',
      relativePath: created.relativePath,
      absolutePath: undefined
    };
    let caught: unknown = null;
    try {
      await env.notes.update(created.meta.id, patch, mtimeMs);
    } catch (err) {
      caught = err;
    }
    expect(caught, 'update 非法 custom 应抛 ValidationError（EARS C83-② 不得写入半态——validateCustom 前置 atomicWrite）').toBeInstanceOf(ValidationError);
    expect((caught as ValidationError).code, '错误码应为 VALIDATION').toBe('VALIDATION');
    const after = createHash('sha256').update(await readFile(abs)).digest('hex');
    expect(after, '磁盘文件字节应不变（拒绝写入半态——原子写前校验拦截）').toBe(before);
  });
});

describe('C83 检索索引边界（system-design §3.5——自定义属性不入倒排索引 v1）', () => {
  let env: TestEnv;
  beforeEach(async () => {
    env = await createTestEnv();
  });
  afterEach(async () => {
    await env.cleanup();
  });

  it('custom distinctive 词不入检索索引：search 零命中（Doc 形状零变更——INDEX_FILE_VERSION=1 不动数据面）', async () => {
    await env.notes.create({
      meta: { id: '', type: 'note', title: '索引边界', tags: [], createdAt: '', updatedAt: '', custom: { status: '紫水晶洞' } } as unknown as FrontMatter,
      body: '正文只讲日常词汇',
      relativePath: '',
      absolutePath: undefined
    });
    const hits = await env.search.search('紫水晶洞', 10);
    expect(hits, '自定义属性词不得进倒排索引（v1 裁定——属性是元数据非检索对象；MCP search_knowledge 同口径）').toHaveLength(0);
  });
});