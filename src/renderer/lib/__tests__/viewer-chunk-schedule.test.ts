/**
 * iter-5 C121 首屏优先分片调度——调度决策纯核心测试族（0.21.0 expert-team-21；test-plan §2
 * AC-09 六例 + §3 iter-5 行 viewer-chunk-schedule 6 例；A 级纯函数外提——requestIdleCallback
 * DI 注入消费面 node 环境零 DOM API；虚拟滚动族 virtual-list.test 同款纪律同谱）。
 *
 * 消费面登记（system-design §5.5 裁定 = viewer-chunk.ts 族增补）：planChunks 纯核心（首屏
 * 切片数 + 空闲批次数决策）+ chunkBodyByBlocks 既有纯核心消费（chunksPer=1 逐块片——
 * virtual-list.test :148-153 首屏优先数据面承载例；FENCE_RE 围栏原子性契约承接零重分片）。
 * D-1 机械对齐登记：设计提案形 planChunks(chunks, firstN, chunkN) → 标量 unitCount 形
 * （组件消费面 units 序列零数组依赖——语义零变化，登记于 ITERATION-NOTES 偏差节）。
 *
 * 红绿预期：模块未建（planChunks 导出缺失）——收集失败预期红；iter-5 施工件建后全绿
 * （test-plan §1.5 测试先落纪律）。零真实网络；零真实库（夹具全内存字符串面）；零 git。
 */
import { describe, expect, it } from 'vitest';
import { chunkBodyByBlocks, planChunks } from '../viewer-chunk';
import { VIEWER_CHUNK_BLOCKS, VIEWER_FIRST_CHUNK_BLOCKS } from '../../../shared/constants';

/** 块序列夹具（种子参数固定可复现——N 个单行段落块，块界 = 单空行规范分隔） */
function blockFixture(blocks: number): string {
  return Array.from({ length: blocks }, (_, i) => `第 ${i + 1} 段正文内容 seed-${i + 1}`).join('\n\n');
}

describe('viewer-chunk-schedule 调度决策（AC-09）', () => {
  it('① 首屏分片决策：85 块序列 + 首屏块数 30 → 首屏切片 = 前 30 块（chunkBodyByBlocks 产物消费零重分片）', () => {
    // 常量口径前置（§5.2 提案落位值 30/25——漂移当场失败防常量族静默改值；族恰 6 例口径合并）
    expect(VIEWER_FIRST_CHUNK_BLOCKS, 'VIEWER_FIRST_CHUNK_BLOCKS = 30').toBe(30);
    expect(VIEWER_CHUNK_BLOCKS, 'VIEWER_CHUNK_BLOCKS = 25').toBe(25);
    const body = blockFixture(85);
    const blocks = chunkBodyByBlocks(body, 1); // 逐块片——首屏优先数据面（virtual-list.test 同族口径）
    expect(blocks).toHaveLength(85);
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    expect(plan, '首屏切片数 = 首屏块数（85 > 30 → firstN 口径；批次 = ceil((85−30)/25) = 3）').toEqual({
      initialCount: 30,
      total: 85,
      batches: 3,
    });
    const firstScreen = blocks.slice(0, plan.initialCount).join('\n\n');
    expect(firstScreen, '首屏切片 = 前 30 块逐字（slice 消费面零重分片——既有块序零重排）').toBe(blockFixture(30));
  });

  it('② 增量队列计划：余量 55 块 → 调度序列 3 批 DI 消费（每批追加序 + 全量达成终止）', () => {
    const plan = planChunks(85, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    // DI 注入调度器（requestIdleCallback 消费面注入桩——零 DOM API：video-task 依赖注入先例同族）
    const idleCalls: number[] = [];
    const fakeIdleSchedule = (fn: () => void): void => fn();
    let rendered = plan.initialCount;
    for (let batch = 0; batch < plan.batches; batch++) {
      fakeIdleSchedule(() => {
        rendered = Math.min(rendered + VIEWER_CHUNK_BLOCKS, plan.total);
        idleCalls.push(rendered);
      });
    }
    expect(idleCalls, '调度序列 = 首屏后每批追加序 [55, 80, 85]（末批钳制全量达成）').toEqual([55, 80, 85]);
    expect(idleCalls, '注入桩调用次数 = 批次数（零驻留——全量达成终止调度面）').toHaveLength(plan.batches);
    expect(rendered, '全量达成 = total（调度终止零残余未渲单元）').toBe(plan.total);
  });

  it('③ 底部追加零跳动决策面：追加序列前缀链零重排（滚动锚点保留语义数据面——DOM 零跳动实测 = rig 承载）', () => {
    const body = blockFixture(85);
    const blocks = chunkBodyByBlocks(body, 1);
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    // 只追加不重排决策：渲染前缀序列单调增长——每批前缀 = 原块序列前缀（零重排 → 既有节点偏移不变）
    const prefixChain: string[] = [];
    let rendered = plan.initialCount;
    prefixChain.push(blocks.slice(0, rendered).join('\n\n'));
    for (let batch = 0; batch < plan.batches; batch++) {
      rendered = Math.min(rendered + VIEWER_CHUNK_BLOCKS, plan.total);
      prefixChain.push(blocks.slice(0, rendered).join('\n\n'));
    }
    for (let k = 1; k < prefixChain.length; k++) {
      expect(prefixChain[k].startsWith(prefixChain[k - 1]), `第 ${k} 批前缀 = 前批前缀 + 尾部追加（append-only 零跳动数据面）`).toBe(true);
    }
    expect(prefixChain[prefixChain.length - 1], '全量达成重组恒等（良构夹具面——零内容丢失 C109 同构）').toBe(body);
  });

  it('④ 短笔记低于阈值 → 单次全量路径零退化（调度器零触发面——注入桩零调用计数）', () => {
    const body = blockFixture(10);
    const blocks = chunkBodyByBlocks(body, 1);
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    expect(plan, '10 块 ≤ 首屏阈值 30 → 单次全量（batches=0 零调度）').toEqual({ initialCount: 10, total: 10, batches: 0 });
    // 调度器零触发面：消费端触发条件 renderedCount < total——单次全量路径恒 false → 注入桩零调用
    const stubCalls: number[] = [];
    const fakeIdle = (fn: () => void): void => {
      stubCalls.push(1);
      fn();
    };
    let rendered = plan.initialCount;
    while (rendered < plan.total) {
      fakeIdle(() => {
        rendered = Math.min(rendered + VIEWER_CHUNK_BLOCKS, plan.total);
      });
    }
    expect(stubCalls, '注入桩零调用计数（短笔记零调度零退化——AC-09 逐字面）').toHaveLength(0);
    expect(blocks.slice(0, rendered).join('\n\n'), '单次全量路径 = 全块（slice 恒等零退化回归面）').toBe(body);
  });

  it('⑤ 恰阈值边界：恰 30 块单次全量路径、31 块两段序（首屏片 + 1 空闲批）', () => {
    const at = planChunks(30, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    expect(at, '恰 N(30) 块 = 单次全量路径（batches=0）').toEqual({ initialCount: 30, total: 30, batches: 0 });
    const over = planChunks(31, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    expect(over, 'N+1(31) 块 = 两段序（首屏片 + 1 空闲批——边界值行逐字）').toEqual({ initialCount: 30, total: 31, batches: 1 });
    // 夹具面：chunkBodyByBlocks 产物消费链同口径核验（30 块单段路径 / 31 块两段序）
    const atBlocks = chunkBodyByBlocks(blockFixture(30), 1);
    const overBlocks = chunkBodyByBlocks(blockFixture(31), 1);
    expect(planChunks(atBlocks.length, 30, 25).batches, '恰 30 块夹具 → 零调度').toBe(0);
    expect(planChunks(overBlocks.length, 30, 25).batches, '31 块夹具 → 1 批').toBe(1);
  });

  it('⑥ 围栏跨分片原子（FENCE_RE 契约）：跨批次边界围栏块调度器零重分片（零内容丢失纪律）', () => {
    // 围栏块跨首屏/批次边界位：30 普通块 + 围栏块（含内部空行）+ 5 尾块 = 36 单元
    const fenceBlock = '```\ncode1\n\n\ncode2\n```';
    const body =
      [...Array(30)].map((_, i) => `段 ${i + 1}`).join('\n\n') +
      '\n\n' +
      fenceBlock +
      '\n\n' +
      [...Array(5)].map((_, i) => `尾 ${i + 1}`).join('\n\n');
    const blocks = chunkBodyByBlocks(body, 1);
    expect(blocks, '36 单元（围栏块整体 1 单元——内部空行不界分）').toHaveLength(36);
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    expect(plan, '36 单元 → 首屏 30 + 1 批（围栏块整块归批 1）').toEqual({ initialCount: 30, total: 36, batches: 1 });
    // 围栏单元原子面：单块内含围栏开合 + 内部空行保留（FENCE_RE 状态机契约承接）
    const fenceUnit = blocks[30];
    expect(fenceUnit, '围栏块原子 = 单单元（围栏开合逐字）').toContain(fenceBlock);
    // 跨边界零重分片面：首屏切片（0-29）零围栏内容 + 批 1 全量达成重组恒等
    const firstScreen = blocks.slice(0, 30).join('\n\n');
    expect(firstScreen, '首屏切片零围栏内容（围栏块整块归批 1 单元——跨边界零重分片）').not.toContain('```');
    expect(blocks.join('\n\n'), '全量达成重组恒等（零内容丢失——chunkBodyByBlocks 良构夹具面承接）').toBe(body);
  });
});