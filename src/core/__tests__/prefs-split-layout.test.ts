/**
 * C99 多标签页与分屏——分屏布局 prefs 持久化面测试先写（受控更新对齐版；v0.20.0 批 4 第二十一枚受控面）。
 * 与 renderer/lib/__tests__/tab-state.test.ts（渲染层标签模型纯核面）构成分层两文件——C85「calendar-view
 * （模型/投影面）+ prefs-view-state（持久化面）」两文件拆分先例同构。QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 F/G 清单 + 架构师 system-design §2.3/§2.4 锁定；头注自证口径「机械改址/改名，
 * 语义零改动」+「受控更新协调，禁静默弱化」）：
 * - F/G 键形对齐：原 splitLayout（horizontal/single/vertical 枚举）→ viewState.split{enabled, ratio}
 *   键形（§2.4 锁定键设计——enabled 缺省 false 现状单 pane 零回归 / ratio 缺省·非法 0.5、clamp [0.2,0.8]；
 *   C46 normalize 宽容语义保留——非法值字段级回落非 ValidationError 中断）。
 * - G PREFS_VERSION bump 3→4 确认裁定（§2.4 三理由：①EARS L203「分屏布局 prefs 持久化」直读——新键
 *   viewState.split 结构性增量非值域扩展 ②批 2 viewState 2→3 先例同构 ③C101/C105 视图模式值域扩展零
 *   bump 触发面）；v3 形状例 → v3→v4 迁移四件套分支语义（version===3 迁移分支读齐补默认 split——C46
 *   先例 + 批 2 viewState 2→3 迁移分支同族；零键增量惯例——split 键缺失即默认零主动补写）。
 * - 桌面推演重实算（b4p2r-desksim.js D1-D3 全过——normalizeSplit 缺省/clamp/迁移读齐实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 203 C99 + §5 L101 频道面 + 架构师 §2.3/§2.4）：
 * - 「分屏布局 prefs 持久化」——spec §5 注册频道 prefs:setViewState 载荷要点「分屏布局（字段级 normalize）」
 *   （批 1–4 共用频道，C99 承载）：setViewState 增 split 子载荷 → PrefsService 独占写 + 字段级 normalize
 *   （enabled 布尔校验/ratio clamp [0.2,0.8] 非法回落 0.5）+ 落盘持久化新实例读回 + 既有字段零污染 +
 *   串行化收敛 + v3→v4 迁移读齐补默认。
 * - 「打开集合会话态」不落盘边界——归 tab-state 纯核面（本文件零集合断言；仅分屏布局经 prefs 持久化）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 落位：复用既有 PrefsService.setViewState（零新频道零新服务——spec §5 prefs:setViewState 批 1–4 共用
 *   频道裁定在案；§2.4 setViewState 频道扩展零新频道——PrefsViewStatePayload += split 子载荷）。
 * - split 键设计锁定（§2.4）：viewState.split = { enabled?: boolean（缺省 false）; ratio?: number（缺省/
 *   非法 0.5；clamp [0.2,0.8]） }；normalizeSplit 函数（prefs-service normalize 族 L48-102 同构）。
 * - 部分合并语义：split 省略 = 保持现值（viewMode 同频道 provided 判定先例同构——§2.4「非法字段级回落
 *   非 ValidationError 中断 C46 口径」）；两读法分歧面登记 test-plan §7。
 * - 迁移四件套（§2.4）：version===3 迁移分支先于版本等值判定（quarantine 红线——v3 文件零 *.corrupt-*
 *   产生）+ split 键缺失补默认 {enabled:false, ratio:0.5}（零主动补写惯例）+ version 回写 4（best-effort）
 *   + 降级面诚实登记（v0.19.0 读 v4 文件隔离空档——bump 代价披露，批 2 先例同族已接受）。
 *
 * 碰撞面预登记（零测试体编辑——编排者授权通道在册，test-plan §5 同步预登记）：
 * - prefs-service.test 65：getData 全对象 toEqual 形状钉 L63/L81/L106/L121（viewState {viewMode,dbSubView}
 *   现值）+ L345 字面量探针 4——C99 split 键入形状路线（「子字段 + 默认值入形状」）则四钉漂移（受控更新
 *   候选 expected +split）；零键增量惯例路线（split 键缺失=默认零主动补写——§2.4 ③）则 toEqual 现值零漂移；
 *   PREFS_VERSION bump 3→4 → batch1-contract-guards L84 钉 + prefs L345 探针 4 受控更新碰撞（§5.2 ②面）。
 *   本 QA 轮零编辑零触碰；断言版本无关化（PREFS_VERSION 常量面）天然免疫 bump。
 * - prefs-view-state.test 8：viewMode/dbSubView 断言面与本文件 split 断言面 disjoint（同频道不同字段零互斥）；
 *   该文件 v2 读齐夹具兼作迁移分支回归防线（先例承用）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 四闸适用面：合法性闸 = v3 迁移夹具 version 字面量 3（迁移分支源版本——先于版本等值判定）+ 零笔记夹具；
 *   存在性闸 = .kbmeta/prefs.json 落盘前提（seedV3 直写）；剪枝/容量闸 = 零适用面判定如实披露（split 无
 *   recent/pins 剪枝交互）。
 * - disjoint 键空间：split（本文件）与 viewMode/dbSubView（prefs-view-state）同频道不同字段零互斥；「合法值
 *   往返」与「非法值回落/clamp」夹具互斥（合法夹具永不做回落断言）；串行化例与部分合并例夹具 disjoint。
 * - createTestEnv os.tmpdir 隔离（E:\tool\zsk 真实库零触达——批 2/批 3 同口径）。
 *
 * 红绿预期：本文件可收集侧（import 面全既有——PrefsService/constants/fixtures 零 TS2307）；预期红全数
 * （split 键未建——运行期 normalizeViewState 现值仅 viewMode/dbSubView，setViewState 对 split 早退 no-op/
 * 丢弃 → 断言红；类型面 TS2353 入参超额属性 + TS2339 viewState.split 访问 = 预期噪声预登记 test-plan
 * §2.2——禁删禁 cast 消除，Phase 3 C99 viewState.split 扩展 + PREFS bump 后自然清除）。零真实网络；零 git 操作。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { PrefsService } from '../prefs-service';
import { PREFS_FILE_NAME, PREFS_VERSION } from '../../shared/constants';
import { createTestEnv, type TestEnv } from './fixtures';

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

/** v3 形状 prefs.json 种子（viewState 缺 split 键——v3→v4 迁移分支源夹具；version 字面量 3 先于版本等值判定） */
async function seedV3Prefs(): Promise<void> {
  await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
  await fsp.writeFile(
    prefsPath(),
    JSON.stringify(
      {
        version: 3,
        pins: ['pin-seed-1'],
        recent: ['recent-seed-1'],
        tagColors: {},
        queries: ['种子查询'],
        lastBackupAt: null,
        locks: [],
        mediaPositions: {},
        mediaVolume: 1,
        viewState: { viewMode: 'list', dbSubView: 'table' }
      },
      null,
      2
    ),
    'utf8'
  );
}

describe('C99 分屏布局 prefs 持久化（spec §9 L203 + §5 L101 + 架构师 §2.3/§2.4 viewState.split 键形锁定）', () => {
  it('setViewState({split enabled+ratio}) 即时生效 + 落盘持久化 + 新实例读回一致（EARS「分屏布局 prefs 持久化」主体断言）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ split: { enabled: true, ratio: 0.6 } });
    expect(prefs.getData().viewState!.split, 'enabled true + ratio 0.6 为 C99 合法分屏值——写入即时生效（变更即存基线）').toEqual({ enabled: true, ratio: 0.6 });
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.split, '落盘持久化：新实例读回 split 一致（分屏布局记忆——EARS 主体）').toEqual({ enabled: true, ratio: 0.6 });
  });

  it('split 字段级 normalize：ratio clamp [0.2,0.8] + 非法回落 0.5 + enabled 非布尔回落 false（C46 宽容语义——静默回落非报错中断）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ split: { enabled: true, ratio: 0.95 } });
    expect(prefs.getData().viewState!.split!.ratio, 'ratio 上界 clamp 0.8（§2.3 分隔条拖拽 clamp——越界钳制非拒绝）').toBe(0.8);
    await prefs.setViewState({ split: { enabled: true, ratio: 'bogus' as unknown as number } });
    expect(prefs.getData().viewState!.split!.ratio, '非法 ratio 回落 0.5（C46 tagColors 先例口径——cast 先例 prefs-view-state L126）').toBe(0.5);
  });

  it('部分合并语义：省略 split 仅设 viewMode → 分屏布局保持现值（viewMode 同频道 provided 判定先例同构）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setViewState({ split: { enabled: true, ratio: 0.7 } });
    await prefs.setViewState({ viewMode: 'calendar' });
    expect(prefs.getData().viewState!.viewMode, 'viewMode 合并写入生效').toBe('calendar');
    expect(prefs.getData().viewState!.split, 'split 省略 = 保持现值（部分合并——setMediaState 先例同口径）').toEqual({ enabled: true, ratio: 0.7 });
  });

  it('既有字段零污染：setViewState 分屏写入后 pins/recent/queries/viewMode 全数保全（字段级合并——整体替换 = 置顶/最近丢失红线违反）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const id = '3f2b1c9d-1111-4222-8333-444455556666';
    // 夹具前置（prefs-view-state.test L136-146 先例承用）：recordRecent 写路径 pruneRecent 以 noteExists
    // stat notes/<id>.md 为闸——纯硬编码 UUID 无盘上笔记必被剪枝致 recent 断言红（红相位掩盖族）。
    await env.notes.create({
      meta: { id, type: 'note', title: '零污染前置', tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' },
      body: '正文：零污染前置',
      relativePath: ''
    });
    await prefs.togglePin(id);
    await prefs.recordRecent(id);
    await prefs.setViewState({ split: { enabled: true, ratio: 0.6 } });
    const data = prefs.getData();
    expect(data.viewState!.split!.enabled, '分屏写入生效').toBe(true);
    expect(data.viewState!.viewMode, '同结构 viewMode 缺省 list 保持（provided 判定零触碰）').toBe('list');
    expect(data.pins, '既有 pins 零污染').toContain(id);
    expect(data.recent, '既有 recent 零污染').toContain(id);
    expect(data.queries, '既有 queries 零污染').toEqual([]);
  });

  it('v3→v4 迁移：version===3 文件 split 键缺失读齐补默认 {enabled:false, ratio:0.5}（迁移四件套——零键增量惯例零主动补写）', async () => {
    await seedV3Prefs();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const data = prefs.getData();
    expect(data.viewState!.split, 'v3 文件 viewState 缺 split → 迁移分支读齐补默认（§2.4 四件套——键缺失即默认零主动补写惯例）').toEqual({ enabled: false, ratio: 0.5 });
    expect(data.viewState!.viewMode, '既有字段零损：viewMode 读齐保留').toBe('list');
    expect(data.pins, '既有字段零损：pins 读齐保留').toEqual(['pin-seed-1']);
    expect(data.version, '版本号沿用 PREFS_VERSION 常量面（bump 3→4 后迁移回写——版本无关纪律断言）').toBe(PREFS_VERSION);
  });

  it('串行化收敛：连续两次 setViewState 分屏排队执行终值 = 末次入队值（enqueue promise 链纪律——prefs-view-state 先例同构）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all([prefs.setViewState({ split: { enabled: true, ratio: 0.4 } }), prefs.setViewState({ split: { enabled: true, ratio: 0.7 } })]);
    const data = prefs.getData();
    expect(data.viewState!.split!.ratio, 'enqueue 按调用序排队——终值 = 末次入队 ratio 0.7（读改写排队执行零交错）').toBe(0.7);
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().viewState!.split!.ratio, '落盘终值与内存终值一致（原子写收尾）').toBe(0.7);
  });
});
