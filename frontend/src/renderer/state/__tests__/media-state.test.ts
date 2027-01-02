/**
 * 媒体播放增强 store 接线单测（iter50-post5）：mediaPositions/mediaVolume 切片
 * ——recordMediaPosition/recordMediaVolume 乐观更新 + fire-and-forget 回写、同值 no-op、
 * 防御口径（空 key/非法值不收）、IPC 失败静默（best-effort 不打扰主流程）、
 * refreshNotes prefsGet 搭车装载两切片（老 prefs 缺字段回落现状由服务端 normalize 保证，
 * 渲染层直读响应字段）。vi.mock ../../api/kb 捕获 IPC 调用面（save-mtime.test 先例同款）。
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../api/kb', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/kb')>();
  return {
    ...actual,
    kb: {
      ...actual.kb,
      prefsGet: vi.fn(),
      prefsSetMediaState: vi.fn(),
      listNotes: vi.fn(),
      listTags: vi.fn()
    }
  };
});

import { refreshNotes, recordMediaPosition, recordMediaVolume, store } from '../store';
import { kb } from '../../api/kb';
import type { PrefsData } from '../../../shared/types';

/** 全量 PrefsData 构造（老形态无媒体两字段的回落语义在服务端 normalize——本层直读响应） */
function makePrefs(overrides?: Partial<PrefsData>): PrefsData {
  return {
    version: 2,
    pins: [],
    recent: [],
    tagColors: {},
    noteColors: {},
    queries: [],
    lastBackupAt: null,
    locks: [],
    mediaPositions: {},
    mediaVolume: 1,
    smartFolders: [], // it3 字段只增不 bump——makePrefs 夹具补齐（PrefsData 必填字段）
    ...overrides
  };
}

/** 微任务冲刷（refreshNotes 末尾 prefsGet 搭车为 void fire-and-forget） */
async function flushMicrotasks(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('recordMediaPosition（媒体播放位置记录——iter50-post5）', () => {
  beforeEach(() => {
    vi.mocked(kb.prefsSetMediaState).mockReset();
    vi.mocked(kb.prefsSetMediaState).mockResolvedValue(makePrefs());
    store.set({ mediaPositions: {}, mediaVolume: 1 });
  });

  it('乐观更新切片 + prefsSetMediaState 回写（positions 整体替换语义——受控例外频道）', () => {
    recordMediaPosition('media/videos/a.mp4', 42.5);
    expect(store.getSnapshot().mediaPositions).toEqual({ 'media/videos/a.mp4': 42.5 });
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledWith({ positions: { 'media/videos/a.mp4': 42.5 } });
  });

  it('多媒体独立记忆：先后两 key 各自累积互不覆盖（一篇笔记多媒体口径）', () => {
    recordMediaPosition('media/videos/a.mp4', 10);
    recordMediaPosition('media/music/b.mp3', 20);
    expect(store.getSnapshot().mediaPositions).toEqual({ 'media/videos/a.mp4': 10, 'media/music/b.mp3': 20 });
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenLastCalledWith({
      positions: { 'media/videos/a.mp4': 10, 'media/music/b.mp3': 20 }
    });
  });

  it('同值 no-op：重复写同一位置不触发第二次 IPC（省往返——恢复定格/节流抖动防御）', () => {
    recordMediaPosition('media/videos/a.mp4', 42.5);
    recordMediaPosition('media/videos/a.mp4', 42.5);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledTimes(1);
  });

  it('ended 置 0 语义：同 key 写 0 覆盖旧位置（下次从头——资格判定 >5s 天然排除）', () => {
    recordMediaPosition('media/videos/a.mp4', 42.5);
    recordMediaPosition('media/videos/a.mp4', 0);
    expect(store.getSnapshot().mediaPositions['media/videos/a.mp4']).toBe(0);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenLastCalledWith({ positions: { 'media/videos/a.mp4': 0 } });
  });

  it('防御口径：空 key/负值/NaN/Infinity 一律不收（切片与 IPC 双零——脏数据不入记忆）', () => {
    recordMediaPosition('', 10);
    recordMediaPosition('media/x.mp4', -1);
    recordMediaPosition('media/x.mp4', Number.NaN);
    recordMediaPosition('media/x.mp4', Number.POSITIVE_INFINITY);
    expect(store.getSnapshot().mediaPositions).toEqual({});
    expect(vi.mocked(kb.prefsSetMediaState)).not.toHaveBeenCalled();
  });

  it('IPC 失败静默：best-effort 不回写不落状态栏（切片已乐观更新——刷新免等语义）', async () => {
    vi.mocked(kb.prefsSetMediaState).mockRejectedValue(new Error('IPC 断连'));
    recordMediaPosition('media/videos/a.mp4', 30);
    expect(store.getSnapshot().mediaPositions).toEqual({ 'media/videos/a.mp4': 30 }); // 乐观更新保留
    expect(store.getSnapshot().statusMessage).toBeNull(); // 不打扰主流程
    await flushMicrotasks(); // catch 分支冲刷无未处理拒绝
    expect(store.getSnapshot().statusMessage).toBeNull();
  });
});

describe('recordMediaVolume（媒体音量记忆——跨媒体共享单值）', () => {
  beforeEach(() => {
    vi.mocked(kb.prefsSetMediaState).mockReset();
    vi.mocked(kb.prefsSetMediaState).mockResolvedValue(makePrefs());
    store.set({ mediaPositions: {}, mediaVolume: 1 });
  });

  it('乐观更新切片 + prefsSetMediaState 回写（volume 单字段——positions 省略 = 服务端保持）', () => {
    recordMediaVolume(0.35);
    expect(store.getSnapshot().mediaVolume).toBe(0.35);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledWith({ volume: 0.35 });
  });

  it('volume=0 合法（静音是有效音量——[0,1] 闭区间）', () => {
    recordMediaVolume(0);
    expect(store.getSnapshot().mediaVolume).toBe(0);
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledWith({ volume: 0 });
  });

  it('同值 no-op：恢复回显去重（loadedmetadata 置 volume 触发的 volumechange 不回写不落盘）', () => {
    recordMediaVolume(0.6); // 用户改音量
    recordMediaVolume(0.6); // 恢复回显同值
    expect(vi.mocked(kb.prefsSetMediaState)).toHaveBeenCalledTimes(1);
  });

  it('防御口径：越界/非有限一律不收（切片与 IPC 双零）', () => {
    recordMediaVolume(1.5);
    recordMediaVolume(-0.1);
    recordMediaVolume(Number.NaN);
    expect(store.getSnapshot().mediaVolume).toBe(1);
    expect(vi.mocked(kb.prefsSetMediaState)).not.toHaveBeenCalled();
  });
});

describe('refreshNotes prefsGet 搭车装载媒体两切片（iter50-post5 零新增拉取路径）', () => {
  beforeEach(() => {
    vi.mocked(kb.prefsGet).mockReset();
    vi.mocked(kb.listNotes).mockReset();
    vi.mocked(kb.listTags).mockReset();
    vi.mocked(kb.listNotes).mockResolvedValue([]);
    vi.mocked(kb.listTags).mockResolvedValue([]);
    store.set({ mediaPositions: { stale: 1 }, mediaVolume: 0.2, viewTrash: false, selectedId: null, selected: null });
  });

  it('prefs 响应带媒体两字段 → 切片随搭车刷新（老形态无新键由服务端 normalize 补默认）', async () => {
    vi.mocked(kb.prefsGet).mockResolvedValue(
      makePrefs({ mediaPositions: { 'media/videos/a.mp4': 42.5 }, mediaVolume: 0.8 })
    );
    await refreshNotes();
    await flushMicrotasks();
    expect(store.getSnapshot().mediaPositions).toEqual({ 'media/videos/a.mp4': 42.5 });
    expect(store.getSnapshot().mediaVolume).toBe(0.8);
  });

  it('服务端回落形态（{} / 1——老 prefs 无新键）→ 切片即回落现状（无提示/默认音量零回归）', async () => {
    vi.mocked(kb.prefsGet).mockResolvedValue(makePrefs());
    await refreshNotes();
    await flushMicrotasks();
    expect(store.getSnapshot().mediaPositions).toEqual({});
    expect(store.getSnapshot().mediaVolume).toBe(1);
  });

  it('prefsGet 失败静默：切片保持现状不清空（C46 搭车静默同款）', async () => {
    vi.mocked(kb.prefsGet).mockRejectedValue(new Error('IPC 断连'));
    await refreshNotes();
    await flushMicrotasks();
    expect(store.getSnapshot().mediaPositions).toEqual({ stale: 1 });
    expect(store.getSnapshot().mediaVolume).toBe(0.2);
  });
});