/**
 * C92 摘要缓存 — core/summary-service.ts 测试先写（v0.17.0 批 1；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。.kbmeta/summaries/<noteId>.json 侧车缓存（Spec §6 锁定结构——
 * front-matter summary 写回方案已被红线级否决，侧车为唯一口径——编排者中转④）。
 *
 * 依据（EARS 回溯，spec.md §9 C92 + system-design §5.2/§5.5）：
 * - 「笔记 mtime 变化必须失效缓存重算；不得呈陈旧摘要」——缓存条目携带 sourceMtimeMs
 *   （失效判定基准；本文件钉存储面字段保全，读侧 mtime 比对属 note:read 编排路径——rig e2e 缺口披露）。
 * - 降级条目 text='' 为有效缓存（避免降级笔记每启动重复检测——§5.2 SummaryCacheEntry 注释）。
 * - 损坏容错：JSON 解析失败/结构非法 → 隔离改名 *.corrupt-<ts> 后返回 null（prefs-service
 *   损坏隔离惯例族——prefs-service.ts:217-219 / siyuan-sync-store.ts:296-298 同款时间戳格式）。
 * - 三重隔离（architecture §1.7）：watcher 不监听 .kbmeta / 倒排索引不枚举 .kbmeta / MCP listAll
 *   走 notes/——本文件以检索零命中断言钉第三重（索引面）。
 * - 写纪律（§5.5）：原子写（SafeFs.atomicWrite）+ 服务独占写 + notes/ 零触碰（front-matter
 *   summary 写回红线——缓存写入不得改动笔记文件字节）。
 * - 进度泵零新频道（§5.4）：invalidateChanged 对非 notes/<id>.md 路径（含 '.kbmeta/summaries/'
 *   进度标记路径）必须 no-op——进度标记误删全缓存即 P0 回归。
 *
 * 契约（system-design §5.2 锁定）：
 * - 常量 SUMMARIES_DIR='summaries' / SUMMARY_CACHE_VERSION=1（shared/constants.ts 追加）。
 * - SummaryCacheEntry = {version:1, noteId, text, generatedAt, sourceMtimeMs}。
 * - SummaryService(kbRoot, safeFs)：get/getMany/set/invalidateChanged 四方法。
 *
 * 红绿预期：模块未建——本文件收集失败即红相位预期红。三重隔离检索断言与常量断言中，
 * 隔离检索为守护类（当前即绿——缓存不存在时索引自然无摘要面；Phase 3 落地后须保持绿）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { SummaryService } from '../summary-service';
import { createTestEnv, type TestEnv } from './fixtures';
import { META_DIR, SUMMARIES_DIR, SUMMARY_CACHE_VERSION } from '../../shared/constants';
import type { SummaryCacheEntry } from '../summary-service';

let env: TestEnv;
let summaries: SummaryService;

/** 缓存条目夹具（set 入参形态 = Omit<SummaryCacheEntry, 'version'>——§5.2 签名） */
function entry(noteId: string, text: string, overrides: Partial<{ generatedAt: string; sourceMtimeMs: number }> = {}): Omit<SummaryCacheEntry, 'version'> {
  return {
    noteId,
    text,
    generatedAt: overrides.generatedAt ?? '2026-01-02T00:00:00.000Z',
    sourceMtimeMs: overrides.sourceMtimeMs ?? 1_700_000_000_000
  };
}

function summariesDir(): string {
  return join(env.root, META_DIR, SUMMARIES_DIR);
}

function cacheFile(noteId: string): string {
  return join(summariesDir(), `${noteId}.json`);
}

async function sha256(file: string): Promise<string> {
  return createHash('sha256').update(await readFile(file)).digest('hex');
}

beforeEach(async () => {
  env = await createTestEnv();
  summaries = new SummaryService(env.root, env.safeFs);
});

afterEach(async () => {
  await env.cleanup();
});

describe('C92 SummaryService 读写往返（system-design §5.2——存储面契约）', () => {
  it('set/get 往返：version 恒 SUMMARY_CACHE_VERSION + 全字段保全（noteId/text/generatedAt/sourceMtimeMs 逐字段）', async () => {
    await summaries.set('id-a', entry('id-a', '摘要文本甲', { sourceMtimeMs: 1_700_000_000_123 }));
    const got = await summaries.get('id-a');
    expect(got, 'set 后 get 应命中（缓存往返闭环）').not.toBeNull();
    expect(got!.version, 'version 应恒 SUMMARY_CACHE_VERSION=1（结构版本化——PREFS_VERSION 同款纪律）').toBe(SUMMARY_CACHE_VERSION);
    expect(got!.version, 'SUMMARY_CACHE_VERSION 常量应为 1（shared/constants.ts 追加）').toBe(1);
    expect(got!.noteId, 'noteId 应保全').toBe('id-a');
    expect(got!.text, 'text 应保全（摘要文本零改动）').toBe('摘要文本甲');
    expect(got!.generatedAt, 'generatedAt 应原样保全（ISO 串不规范化——存储面忠实）').toBe('2026-01-02T00:00:00.000Z');
    expect(got!.sourceMtimeMs, 'sourceMtimeMs 应原样保全（mtime 失效判定基准——毫秒精度不丢失）').toBe(1_700_000_000_123);
  });

  it('落盘路径 = .kbmeta/summaries/<noteId>.json 且目录自动创建（无需预建——独占写惯例）', async () => {
    expect(SUMMARIES_DIR, 'SUMMARIES_DIR 常量应为 summaries（.kbmeta/summaries/——§5.2）').toBe('summaries');
    expect(existsSync(summariesDir()), 'set 前 summaries 目录可不存在（构造即断言前置态）').toBe(false);
    await summaries.set('id-path', entry('id-path', '路径样本'));
    expect(existsSync(cacheFile('id-path')), '缓存文件应落盘于 .kbmeta/summaries/<noteId>.json（目录自动创建）').toBe(true);
    const onDisk = JSON.parse(await readFile(cacheFile('id-path'), 'utf8')) as Record<string, unknown>;
    expect(onDisk['version'], '盘上 JSON 应含 version 字段').toBe(1);
    expect(onDisk['text'], '盘上 JSON 应含 text 字段').toBe('路径样本');
  });

  it('降级条目 text 空串为有效缓存（get 命中返回条目而非 null——「避免降级笔记每启动重复检测」）', async () => {
    await summaries.set('id-empty', entry('id-empty', ''));
    const got = await summaries.get('id-empty');
    expect(got, '降级条目应为有效缓存命中（text 空串 ≠ 缺失——§5.2 SummaryCacheEntry 注释锁定）').not.toBeNull();
    expect(got!.text, '降级条目 text 应为空串').toBe('');
  });

  it('未命中：缓存缺失 get 返回 null 不抛错（首算窗口期常态——渲染层回落链数据面）', async () => {
    expect(await summaries.get('id-missing'), '缺失条目应返回 null（不抛错——「不得报错」EARS 同构）').toBeNull();
  });

  it('原子写零 tmp 残渣：set 后目录仅含目标 JSON（SafeFs.atomicWrite tmp+rename 纪律——中断零半态前提）', async () => {
    await summaries.set('id-clean', entry('id-clean', '清洁样本'));
    const files = await readdir(summariesDir());
    expect(files, 'set 后目录应仅含 <noteId>.json（*.tmp 残渣即原子写泄漏）').toEqual(['id-clean.json']);
  });
});

describe('C92 SummaryService 损坏容错（§5.2/§5.5——prefs-service 损坏隔离惯例族）', () => {
  it('损坏 JSON → get 返回 null + 现场隔离为 *.corrupt-<ts>（不丢弃——隔离红线）+ set 后恢复可读', async () => {
    await summaries.set('id-corrupt', entry('id-corrupt', '待损坏样本'));
    await writeFile(cacheFile('id-corrupt'), '{ 这不是合法 JSON !!!', 'utf8');
    expect(await summaries.get('id-corrupt'), '损坏条目 get 应返回 null（不抛错——best-effort 降级）').toBeNull();
    const files = await readdir(summariesDir());
    const quarantined = files.filter((f) => f.startsWith('id-corrupt.json.corrupt-'));
    expect(quarantined, '损坏现场应隔离改名 *.corrupt-<ts> 保留（prefs-service.ts:219 同款时间戳格式）')
      .toHaveLength(1);
    await summaries.set('id-corrupt', entry('id-corrupt', '恢复后样本'));
    const got = await summaries.get('id-corrupt');
    expect(got, '隔离后 set 应覆盖恢复（写路径不被损坏现场阻塞）').not.toBeNull();
    expect(got!.text, '恢复后 text 应为新值').toBe('恢复后样本');
  });

  it('结构非法（version≠1 / 缺字段 / 字段类型不符）→ get 返回 null + 隔离（「JSON 解析失败/结构非法」同待遇）', async () => {
    await summaries.set('id-struct', entry('id-struct', '结构样本'));
    const illegalSamples: Array<[string, string]> = [
      ['version 非 1', JSON.stringify({ version: 99, noteId: 'id-struct', text: 'x', generatedAt: '2026-01-02T00:00:00.000Z', sourceMtimeMs: 1 })],
      ['缺 noteId', JSON.stringify({ version: 1, text: 'x', generatedAt: '2026-01-02T00:00:00.000Z', sourceMtimeMs: 1 })],
      ['text 类型不符', JSON.stringify({ version: 1, noteId: 'id-struct', text: 42, generatedAt: '2026-01-02T00:00:00.000Z', sourceMtimeMs: 1 })],
      ['sourceMtimeMs 缺失', JSON.stringify({ version: 1, noteId: 'id-struct', text: 'x', generatedAt: '2026-01-02T00:00:00.000Z' })]
    ];
    for (const [scene, raw] of illegalSamples) {
      await summaries.set('id-struct', entry('id-struct', '结构样本'));
      await writeFile(cacheFile('id-struct'), raw, 'utf8');
      expect(await summaries.get('id-struct'), `${scene}：结构非法应返回 null（不抛错）`).toBeNull();
    }
    const files = await readdir(summariesDir());
    const quarantined = files.filter((f) => f.startsWith('id-struct.json.corrupt-'));
    expect(quarantined.length, '每种结构非法都应产生隔离现场（≥1——隔离纪律不因样本类型豁免）')
      .toBeGreaterThanOrEqual(1);
  });

  it('getMany：缺失/损坏条目跳过不报错（listAll 载荷合并消费面——部分失效不拖垮整批）', async () => {
    await summaries.set('id-ok1', entry('id-ok1', '有效条目一'));
    await summaries.set('id-ok2', entry('id-ok2', '有效条目二'));
    await summaries.set('id-bad', entry('id-bad', '待损坏'));
    await writeFile(cacheFile('id-bad'), 'null-not-object', 'utf8');
    const map = await summaries.getMany(['id-ok1', 'id-missing', 'id-bad', 'id-ok2']);
    expect(map, 'getMany 应仅含有效条目（缺失/损坏跳过——Map 语义）').toBeInstanceOf(Map);
    expect(map.size, 'getMany 应恰含 2 条有效条目').toBe(2);
    expect(map.get('id-ok1')?.text, 'id-ok1 应命中').toBe('有效条目一');
    expect(map.get('id-ok2')?.text, 'id-ok2 应命中').toBe('有效条目二');
    expect(map.has('id-bad'), '损坏条目应被跳过').toBe(false);
    expect(map.has('id-missing'), '缺失条目应被跳过').toBe(false);
  });
});

describe('C92 invalidateChanged watcher 联动失效（§5.2 双保险主链 + §5.4 进度泵零误伤）', () => {
  it('notes/<id>.md 变更 → 对应缓存删除（失效主链——先失效后转发时序的存储面前提）', async () => {
    await summaries.set('id-inv', entry('id-inv', '待失效样本'));
    expect(existsSync(cacheFile('id-inv')), '前置：缓存已落盘').toBe(true);
    await summaries.invalidateChanged(['notes/id-inv.md']);
    expect(existsSync(cacheFile('id-inv')), 'notes/<id>.md 失效后缓存文件应删除').toBe(false);
  });

  it('非笔记路径 no-op：media/ 与 .trash/ 与「.kbmeta/summaries/」进度标记路径均不得触碰缓存（进度泵误删全缓存即 P0 回归——§5.4）', async () => {
    await summaries.set('id-keep', entry('id-keep', '保留样本'));
    await summaries.invalidateChanged([
      'media/photo.png',
      '.trash/old.md',
      '.kbmeta/summaries/',
      'README.md'
    ]);
    expect(existsSync(cacheFile('id-keep')), '非 notes/<id>.md 路径应 no-op（进度标记路径「.kbmeta/summaries/」尤其不得清空缓存）')
      .toBe(true);
    const got = await summaries.get('id-keep');
    expect(got, 'no-op 后缓存仍可读').not.toBeNull();
  });

  it('缓存缺失时失效静默（best-effort——失败静默纪律：下次读侧 mtime 比对兜底）', async () => {
    await expect(summaries.invalidateChanged(['notes/id-not-cached.md'])).resolves.toBeUndefined();
  });
});

describe('C92 三重隔离与红线（architecture §1.7 + 编排者中转④：front-matter 写回已否决）', () => {
  it('红线：缓存写入零触碰 notes/——笔记文件字节前后全等（front-matter summary 写回 = 红线级否决方案）', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '红线笔记', tags: [], createdAt: '', updatedAt: '' },
      body: '红线正文',
      relativePath: '',
      absolutePath: undefined
    });
    const noteFile = join(env.root, 'notes', `${created.meta.id}.md`);
    const before = await sha256(noteFile);
    await summaries.set(created.meta.id, entry(created.meta.id, '自动摘要文本', { sourceMtimeMs: 123 }));
    const after = await sha256(noteFile);
    expect(after, '摘要缓存写入后笔记文件字节应全等（.kbmeta 侧车唯一口径——机算内容不得写回 front-matter）')
      .toBe(before);
    const raw = await readFile(noteFile, 'utf8');
    expect(raw, '笔记 front-matter 不得出现 summary 机算写回（既有手动 summary 字段零污染）')
      .not.toContain('自动摘要文本');
  });

  it('三重隔离之索引面：摘要词不入倒排检索（.kbmeta 不被索引枚举——search 零命中）', async () => {
    await env.notes.create({
      meta: { id: '', type: 'note', title: '隔离笔记', tags: [], createdAt: '', updatedAt: '' },
      body: '正文只讲日常词汇',
      relativePath: '',
      absolutePath: undefined
    });
    await summaries.set('id-iso', entry('id-iso', '紫水晶洞交易策略独家摘要词'));
    const hits = await env.search.search('紫水晶洞交易策略独家摘要词', 10);
    expect(hits, '摘要缓存词不得进倒排索引（三重隔离——.kbmeta 对索引不可见；MCP search_knowledge 同口径）')
      .toHaveLength(0);
  });

  it('watcher 隔离面：缓存写入不产生笔记面副作用（notes/ 目录清单零变化——缓存目录独占）', async () => {
    const notesBefore = (await readdir(join(env.root, 'notes'))).sort();
    await summaries.set('id-dir', entry('id-dir', '目录隔离样本'));
    await summaries.set('id-dir2', entry('id-dir2', '目录隔离样本二'));
    const notesAfter = (await readdir(join(env.root, 'notes'))).sort();
    expect(notesAfter, '缓存写入不应向 notes/ 添加/删除任何文件').toEqual(notesBefore);
    expect(existsSync(join(env.root, META_DIR, SUMMARIES_DIR, 'id-dir.json')), '缓存目录应独立承载条目').toBe(true);
  });
});