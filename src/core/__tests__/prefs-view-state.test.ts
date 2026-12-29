/**
 * C85-③ 视图态 prefs 持久化 + prefs:setViewState 频道契约 — 测试先写（v0.18.0 批 2；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。EARS spec.md §9 C85-③：「While 视图切换，系统必须在 prefs 记忆视图态
 * （字段级 normalize）；跨时区/跨月正确。」——跨时区/跨月正确面归 calendar-view.test（投影日期切片）；
 * 本文件钉持久化面（PrefsService 独占写 + 字段级 normalize + 频道接线）。
 *
 * 设计依据（batch2/DESIGN.md §1.1/§2.1 + spec §5/§6）：
 * - viewMode（list/calendar/database）+ dbSubView（table/board）入 prefs:setViewState 频道（spec §5
 *   注册频道「视图选择/分组方式/分屏布局（字段级 normalize）」，批 2 为首消费批；C99 分屏布局批 4 承载）；
 * - 字段级 normalize：缺键/非法值回落 list/table（C46 tagColors 先例口径——静默回落非报错中断）；
 * - 浏览月份不落盘（uiux §5.4 纯 UI 瞬态档——本文件不涉月份面）；
 * - C84 侧引用：dbSubView 回落 table（§2.1）——持久化面同文件同口径内聚（单一 prefs 面零分裂）。
 *
 * 契约（QA 提案口径——形状与合并语义裁定归架构域；批 1 D-1 纪律：设计锁定冲突时机械改址语义零改动）：
 * - PrefsData.viewState = { viewMode: 'list'|'calendar'|'database'; dbSubView: 'table'|'board' }；
 *   v2 形状文件缺字段读齐补默认（viewMode list = 现状列表视图零回归 / dbSubView table——C46/C47/C55
 *   「v2 字段只增不 bump + normalize 补默认」先例族同口径）；
 * - setViewState(patch) 部分合并语义提案（提供字段 normalize 写入 / 省略字段保持现值——setMediaState
 *   先例同口径）；写路径非法值语义两读（回落默认 vs 保持现值）在本夹具集下观测等价（现值=默认），
 *   分歧面登记 test-plan §7 设计待定项；合并语义歧义面同登记——本文件仅断言两读法皆真之面。
 *
 * PREFS_VERSION 面披露（设计待定项登记 test-plan §7）：spec §6「PREFS_VERSION 2→3 字段级 normalize
 * 读齐迁移」vs 代码库先例（C46/C47/C55/iter50-post5 字段只增不 bump）两读并存——本文件全部断言
 * normalize 行为（版本无关）：v2 形状文件读齐夹具同时充当「若 bump 则需 v2→v3 迁移分支」的回归防线
 * （迁移缺失 = 既有字段丢失红线显形）。冲突面登记：batch1-contract-guards PREFS_VERSION=2 钉死断言
 * 与 prefs-service.test 六处严格 toEqual 为 Phase 3 受控更新碰撞面（编排者授权通道——test-plan §5）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——红相位登记后互检）：合法值往返（'calendar'/'board'/'database'）
 * 与非法值回落（'bogus-view'/'gallery' → list/table）为互斥胜负断言面——两组使用不相交夹具输入
 * （合法夹具永不做回落断言、非法夹具永不做往返断言），无同键空间互斥矛盾；既有字段零污染夹具
 * （pins/recent 真 UUID 形态）与视图态夹具键空间 disjoint（viewState vs pins），联立无冲突；
 * togglePin/recordRecent 前置 = 真实写入面（非 mock——id 为 UUID 形态过 assertValidId 闸）。
 *
 * 红绿预期：全红（PrefsService.setViewState 未建——方法缺失运行时红；getData().viewState 未建——
 * 类型面 TS2339/2353 预期噪声纪律：禁删 import/删测试消除）；频道接线守护（ipc.ts/preload/ipc-handlers
 * 既有文件源码断言）同批预期红。Phase 3 落地转绿。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrefsService } from '../prefs-service';
import { PREFS_FILE_NAME, PREFS_VERSION } from '../../shared/constants';
import { createTestEnv, type TestEnv } from './fixtures';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/core/__tests__ 上溯两级）——频道接线源码守护路径基 */
const SRC = join(HERE, '..', '..');

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function prefsPath(): string {
  return join(env.root, '.kbmeta', PREFS_FILE_NAME);
}

/** v2 形状 prefs.json 种子（缺 viewState 字段——读齐迁移夹具；既有字段全量在案） */
async function seedV2Prefs(): Promise<void> {
  await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
  await fsp.writeFile(
    prefsPath(),
    JSON.stringify(
      {
        version: 2,
        pins: ['pin-seed-1'],
        recent: ['recent-seed-1'],
        tagColors: {},
        queries: ['种子查询'],
        lastBackupAt: null,
        locks: [],
        mediaPositions: {},
        mediaVolume: 1
      },
      null,
      2
    ),
    'utf8'
  );
}

describe('C85-③ 视图态 prefs 持久化（spec §9 C85-③；DESIGN §1.1 viewMode/dbSubView 字段级 normalize）', () => {
  it('v2 形状文件读齐迁移：viewState 缺字段补默认（viewMode list = 现状列表视图零回归 / dbSubView table）+ 既有字段全量零损（读齐迁移红线——OQ3 用户数据丢失红线同族）', async () => {
    await seedV2Prefs();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const data = prefs.getData();
    expect(data.viewState, 'v2 文件缺 viewState → 字段级 normalize 读齐补默认（C46/C47 先例族——缺字段补默认不隔离不报错）').toBeDefined();
    expect(data.viewState!.viewMode, 'viewMode 缺省回落 list（现状列表视图零回归——DESIGN §1.1「缺键/非法值回落 list/table」）').toBe('list');
    expect(data.viewState!.dbSubView, 'dbSubView 缺省回落 table（DESIGN §2.1——C84 表格/看板子视图缺省表格）').toBe('table');
    expect(data.pins, '既有字段零损：pins 读齐保留').toEqual(['pin-seed-1']);
    expect(data.recent, '既有字段零损：recent 读齐保留（load 直读零剪枝——剪枝面归 get()/写路径既有纪律）').toEqual(['recent-seed-1']);
    expect(data.queries, '既有字段零损：queries 读齐保留').toEqual(['种子查询']);
    expect(data.version, '版本号沿用 PREFS_VERSION 常量面（bump 与否为设计裁定——本断言版本无关纪律）').toBe(PREFS_VERSION);
  });

  it('setViewState 合法往返 + 落盘持久化：set {viewMode calendar} → getData 即时一致 + 新实例 load 读回一致（PrefsService 独占写 + 原子写既有纪律）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'calendar' });
    expect(prefs.getData().viewState!.viewMode, 'calendar 为 C85 合法视图值——写入即时生效（变更即存基线 §1.3）').toBe('calendar');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.viewMode, '落盘持久化：新实例读回 calendar（prefs 记忆视图态——EARS ③ 主体断言）').toBe('calendar');
  });

  it('graph 值域往返（expert-team-25 it1——值域五→六同频道同口径）：set {viewMode graph} → getData 即时一致 + 新实例 load 读回一致', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'graph' });
    expect(prefs.getData().viewState!.viewMode, 'graph 为合法视图值——写入即时生效（变更即存基线 §1.3）').toBe('graph');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.viewMode, '落盘持久化：新实例读回 graph（视图态记忆六值域对齐）').toBe('graph');
  });

  it('dbSubView 同频道同口径：set {dbSubView board} → 往返 board 一致（C84 表格/看板子视图——§2.1 同频道持久化）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ dbSubView: 'board' });
    expect(prefs.getData().viewState!.dbSubView, 'board 为 C84 合法子视图值——看板视图态记忆').toBe('board');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.dbSubView, 'dbSubView 落盘读回一致（视图态持久化单一面——两字段同频道）').toBe('board');
  });

  it('非法值字段级回落：viewMode 未知枚举 → 回落 list；dbSubView 未知值 → 回落 table（DESIGN §1.1 C46 先例口径——静默回落非 ValidationError 中断；夹具现值=默认，两读法观测等价）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'bogus-view' as unknown as 'calendar' });
    expect(prefs.getData().viewState!.viewMode, '未知视图值回落 list（字段级 normalize 宽容——prefs 读取零报错纪律同族；写路径「回落 vs 保持现值」两读在现值=默认下等价）').toBe('list');
    await prefs.setViewState({ dbSubView: 'gallery' as unknown as 'board' });
    expect(prefs.getData().viewState!.dbSubView, '未知子视图值回落 table（OQ2 收窄形态外零持久化——看板/表格之外不记忆）').toBe('table');
  });

  it('既有字段零污染：setViewState 后 pins/recent/tagColors/queries 等既有字段值全数保全（字段级合并——setMediaState 部分合并先例同口径；整体替换 = 置顶/最近丢失红线违反）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const id = '3f2b1c9d-1111-4222-8333-444455556666';
    // 夹具前置（编排者授权第四受控点——批 2 iter-1 案 5 最小修正）：recordRecent 写路径 pruneRecent 以
    // noteExists stat notes/<id>.md 为闸（基线 prefs-service.test L191-220 剪枝族钉死）——纯硬编码 UUID
    // 无盘上笔记必被剪枝致 recent 断言红（红相位掩盖族第三例：setViewState 缺失期更早红掩盖此缺陷，
    // 头注互检只核 assertValidId 闸未核剪枝闸）。经 env.notes.create 落真实笔记满足闸前提：buildMeta
    // 保留传入 id（frontmatter.ts L262 实读核验），字段形态 = prefs-service.test draftNote 最小集同款；
    // 断言 L151-156 零改动零弱化。
    await env.notes.create({
      meta: { id, type: 'note', title: '零污染前置', tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' },
      body: '正文：零污染前置',
      relativePath: ''
    });
    await prefs.togglePin(id);
    await prefs.recordRecent(id);
    await prefs.setViewState({ viewMode: 'database' });
    const data = prefs.getData();
    expect(data.viewState!.viewMode, '视图态写入生效').toBe('database');
    expect(data.pins, '既有 pins 零污染（视图态写入不触碰置顶面）').toEqual([id]);
    expect(data.recent, '既有 recent 零污染').toContain(id);
    expect(data.tagColors, '既有 tagColors 零污染').toEqual({});
    expect(data.queries, '既有 queries 零污染').toEqual([]);
    expect(data.mediaVolume, '既有 mediaVolume 零污染（默认 1 保持）').toBe(1);
  });

  it('串行化收敛：连续两次 setViewState 排队执行终值 = 末次入队值（enqueue promise 链纪律——prefs-service 头注同款；落盘终值与内存一致）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all([prefs.setViewState({ viewMode: 'calendar' }), prefs.setViewState({ viewMode: 'database' })]);
    const data = prefs.getData();
    expect(data.viewState!.viewMode, 'enqueue 按调用序排队（链尾 resolve）——终值 = 末次入队 database（读改写排队执行零交错）').toBe('database');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.viewMode, '落盘终值与内存终值一致（原子写收尾）').toBe('database');
  });
});

describe('批 2 prefs:setViewState 频道契约钉（spec §5 注册频道——批 2 首消费批；红相位预期红）', () => {
  it('IPC 频道值 + KbApi 方法面 + 载荷类型（shared/ipc.ts 源码守护——频道值 prefs:setViewState 命名规范 <域>:<动作>；批 2 新增 IPC 面受控登记）', async () => {
    const src = await fsp.readFile(join(SRC, 'shared', 'ipc.ts'), 'utf8');
    expect(src.includes("'prefs:setViewState'"), 'IPC 频道值应为 prefs:setViewState（spec §5 注册表——C85/C84/C99/C101 视图态频道；命名 <域>:<动作>）').toBe(true);
    expect(/setViewState\s*\(/.test(src), 'KbApi 应声明 setViewState 方法面（频道载荷类型 + IpcResult<PrefsData> 同族——prefs 频道既有形态）').toBe(true);
    expect(/PrefsSetViewStatePayload|ViewStatePayload/.test(src), '应声明视图态载荷类型面（viewMode/dbSubView 字段级 normalize 入参——spec §5 载荷要点）').toBe(true);
  });

  it('preload 白名单 + main/ipc-handlers 注册接线（白名单模式不暴露 ipcRenderer 本体；ipc-contract 通用断言自动入网——专属钉由本守护承载，既有测试零触碰纪律）', async () => {
    const preload = await fsp.readFile(join(SRC, 'preload', 'index.ts'), 'utf8');
    expect(/setViewState[\s\S]{0,160}IPC\./.test(preload), 'preload 白名单应含 setViewState 条目（批 1 #9 noteRelated 同款同构正则——白名单纪律）').toBe(true);
    const handlers = await fsp.readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8');
    expect(/setViewState/.test(handlers), 'ipc-handlers 应接线视图态频道注册（委托 ctx.services.prefs.setViewState——prefs 频道既有族；toError 信封既有）').toBe(true);
  });
});

describe('expert-team-21 iter-2 F-2 viewMode 值域五值（weekly/review 持久化读回断链修复——system-design §2.5；行为例只增零既有例触碰）', () => {
  it('setViewState({viewMode weekly}) → getData 即时 weekly + 新实例 load 读回 weekly（F-2 核心：周态跨重启持久不落 list——normalizeViewMode 值域三→五修复；AC-04 死端消除数据面）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'weekly' });
    expect(prefs.getData().viewState!.viewMode, 'weekly 为 C101 合法视图值——写入即时生效（F-2 修复前 normalizeViewMode 值域仅三值回落 list）').toBe('weekly');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.viewMode, '落盘持久化：新实例读回 weekly（周态跨重启持久——prefs round-trip 不回落 list；AC-04 验收口径）').toBe('weekly');
  });

  it('setViewState({viewMode review}) → 往返 review 一致（iter-3 ReviewView 值域同谱预落——F-2 一次修复覆盖双值，iter-3 零再触此面）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'review' });
    expect(prefs.getData().viewState!.viewMode, 'review 为 C105 合法视图值——写入即时生效（值域五值一次落地）').toBe('review');
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.viewMode, 'review 落盘读回一致（双值同谱——iter-3 零再触；§2.5 落位迭代裁定承接）').toBe('review');
  });

  it('值域五值边界防御：域外变体（大写/邻近串/数值）一律回落 list（宽容静默口径不变——F-2 值域扩展零松弛面；夹具与既有 bogus-view/gallery 例 disjoint）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ viewMode: 'WEEKLY' as unknown as 'weekly' });
    expect(prefs.getData().viewState!.viewMode, '大写 WEEKLY 域外——回落 list（值域精确匹配大小写敏感）').toBe('list');
    await prefs.setViewState({ viewMode: 'weeklyish' as unknown as 'weekly' });
    expect(prefs.getData().viewState!.viewMode, '邻近串 weeklyish 域外——回落 list（前缀相似不收）').toBe('list');
    await prefs.setViewState({ viewMode: 42 as unknown as 'weekly' });
    expect(prefs.getData().viewState!.viewMode, '数值域外——回落 list（非字符串宽容静默零 VALIDATION 面）').toBe('list');
  });
});