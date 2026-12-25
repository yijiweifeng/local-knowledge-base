/**
 * video-task 库视频下载后台化单测（media-download-bg T02，设计 §1.6 全组）：
 * 纯文案函数（四组合/三分支逐字）+ 编排三终态 × 三 kind + 取消双分支（新建/挂载）+
 * 取消清理失败静默 + 目标不存在 + 并发锁拦截 + 进度订阅独立于 videoSaverOpen + 取消动作幂等。
 * 分支覆盖手法：编排分支经 VideoTaskDeps 依赖注入 mock 全覆盖（无需 window——设计 D2）；
 * store 三动作（startVideoDownload/cancelVideoDownload/handleVideoProgress）经 window.kb
 * 信封桩注入（bulk-pdf-export.test.ts 先例同款）。
 * 分支来源口径（掩盖史纪律）：① 视频/音乐/MV 三分支终态文案 ② 新建 vs 挂载取消清理分支
 * ③ 成功/失败/取消三终态 ④ 有/无 percent 指示形态——断言分列互不跨分支通过。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  BACKGROUND_DOWNLOAD_MESSAGE,
  DOWNLOAD_BUSY_MESSAGE,
  PHASE_TEXT,
  VIDEO_TASK_CANCEL_LABEL,
  VIDEO_TASK_CANCEL_TITLE,
  VIDEO_TASK_VIEW_TITLE,
  appendToNote,
  buildDownloadStatusText,
  buildProgressMessage,
  buildTerminalSuccessText,
  runLinkDownload,
  type LinkDownloadRequest,
  type VideoDownloadTask,
  type VideoTaskDeps,
  type VideoTaskKind
} from '../video-task';
import { cancelVideoDownload, handleVideoProgress, startVideoDownload, store } from '../../state/store';
import { KbError } from '../../api/kb';
import { CANCELLED_MESSAGE } from '../../../shared/cancel';
import type { Note, VideoInfo, VideoProgress } from '../../../shared/types';

// ---- 构造助手 ----

function mkInfo(overrides?: Partial<VideoInfo>): VideoInfo {
  return {
    url: 'https://example.com/watch?v=test',
    title: '测试视频',
    description: '这是内容简介。',
    ...overrides
  };
}

function mkReq(overrides: Partial<LinkDownloadRequest> = {}): LinkDownloadRequest {
  const info = overrides.info ?? mkInfo();
  const base: LinkDownloadRequest = {
    url: info.url,
    kind: 'video',
    target: 'new',
    noteTitle: '测试条目',
    tags: ['标签1'],
    targetNoteId: '',
    description: info.description,
    webpageUrl: info.webpageUrl,
    info
  };
  return { ...base, ...overrides };
}

function mkNote(id: string, title: string): Note {
  return {
    meta: { id, type: 'video', title, tags: [], createdAt: '', updatedAt: '2025-01-01T00:00:00.000Z' },
    body: '原有正文',
    relativePath: `notes/${id}.md`
  };
}

function mkRunningTask(kind: VideoTaskKind = 'video', overrides: Partial<VideoDownloadTask> = {}): VideoDownloadTask {
  return { status: 'running', kind, progress: null, createdNoteId: null, cancelPending: false, ...overrides };
}

interface Harness {
  createNoteCalls: Note[];
  downloadCalls: Array<{ url: string; noteRel: string; audio: boolean }>;
  discardCalls: string[];
  updateCalls: Array<{ id: string; body: string; baseMtimeMs: number }>;
  refreshCount: number;
  download: { ok: true; rel: string } | { ok: false; err: unknown };
  discardOk: boolean;
  noteBody: string;
}

function mkHarness(overrides: Partial<Harness> = {}): Harness {
  return {
    createNoteCalls: [],
    downloadCalls: [],
    discardCalls: [],
    updateCalls: [],
    refreshCount: 0,
    download: { ok: true, rel: 'media/videos/test.mp4' },
    discardOk: true,
    noteBody: '原有正文',
    ...overrides
  };
}

/** 依赖注入 deps（编排分支全 mock——无需 window；设计 D2 可测性口径） */
function mkDeps(h: Harness): VideoTaskDeps {
  const downloadOutcome = (audio: boolean): string => {
    if (!h.download.ok) throw h.download.err;
    return audio ? 'media/audio/test.mp3' : h.download.rel;
  };
  const kbApi = {
    createNote: async (note: Note): Promise<Note> => {
      h.createNoteCalls.push(note);
      const id = `note-${h.createNoteCalls.length}`;
      return { meta: { ...note.meta, id }, body: note.body, relativePath: `notes/${id}.md` };
    },
    readNote: async (id: string) => ({
      note: { ...mkNote(id, '目标笔记'), body: h.noteBody },
      mtimeMs: 321
    }),
    updateNote: async (id: string, patch: Note, baseMtimeMs: number): Promise<Note> => {
      h.updateCalls.push({ id, body: patch.body, baseMtimeMs });
      return patch;
    },
    videoDownloadCopy: async (url: string, noteRel: string): Promise<string> => {
      h.downloadCalls.push({ url, noteRel, audio: false });
      return downloadOutcome(false);
    },
    videoAudioDownloadCopy: async (url: string, noteRel: string): Promise<string> => {
      h.downloadCalls.push({ url, noteRel, audio: true });
      return downloadOutcome(true);
    },
    videoDiscardNote: async (id: string): Promise<void> => {
      h.discardCalls.push(id);
      if (!h.discardOk) throw new KbError('INTERNAL', '清理失败');
    }
  };
  return {
    kbApi: kbApi as unknown as VideoTaskDeps['kbApi'],
    setStore: (patch) => store.set(patch),
    getSnapshot: () => store.getSnapshot(),
    refreshNotes: async (): Promise<void> => {
      h.refreshCount += 1;
    }
  };
}

// ---- window.kb 信封桩（store 三动作测试——bulk-pdf-export.test.ts 先例同款） ----

interface WindowStub {
  counts: { noteCreate: number; videoDownloadCopy: number; videoAudioDownloadCopy: number; videoCancel: number; videoDiscardNote: number };
  /** noteCreate 调用时刻的 store 快照捕获（验证自动收起与 §6-6 提示时序） */
  atNoteCreate: { videoSaverOpen: boolean; statusMessageText: string | null; statusMessageKind: string | null } | null;
}

let stub: WindowStub;
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

function installWindowStub(): void {
  stub = {
    counts: { noteCreate: 0, videoDownloadCopy: 0, videoAudioDownloadCopy: 0, videoCancel: 0, videoDiscardNote: 0 },
    atNoteCreate: null
  };
  const ok = <T>(data: T): Promise<{ ok: true; data: T }> => Promise.resolve({ ok: true, data });
  const kbStub = {
    noteCreate: (note: Note) => {
      stub.counts.noteCreate += 1;
      stub.atNoteCreate = {
        videoSaverOpen: store.getSnapshot().videoSaverOpen,
        statusMessageText: store.getSnapshot().statusMessage?.text ?? null,
        statusMessageKind: store.getSnapshot().statusMessage?.kind ?? null
      };
      const id = 'note-created';
      return ok({ meta: { ...note.meta, id }, body: note.body, relativePath: `notes/${id}.md` });
    },
    noteRead: (id: string) => ok({ note: mkNote(id, '目标笔记'), mtimeMs: 654 }),
    noteUpdate: (payload: { id: string; patch: Note; baseMtimeMs: number }) => ok(payload.patch),
    noteList: () => ok([] as Note[]),
    tagList: () => ok([] as string[]),
    noteListTrash: () => ok([] as Note[]),
    prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1 }),
    videoDownloadCopy: () => {
      stub.counts.videoDownloadCopy += 1;
      return ok('media/videos/test.mp4');
    },
    videoAudioDownloadCopy: () => {
      stub.counts.videoAudioDownloadCopy += 1;
      return ok('media/audio/test.mp3');
    },
    videoCancel: () => {
      stub.counts.videoCancel += 1;
      return ok(undefined);
    },
    videoDiscardNote: () => {
      stub.counts.videoDiscardNote += 1;
      return ok(undefined);
    },
    onVideoProgress: () => () => undefined
  };
  (globalThis as unknown as { window: unknown }).window = { kb: kbStub };
}

beforeEach(() => {
  store.set({ videoDownloadTask: null, videoSaverOpen: false, statusMessage: null, notes: [], selectedId: null, selected: null });
});

afterEach(() => {
  if (savedWindow === undefined) {
    delete (globalThis as unknown as { window?: unknown }).window;
  } else {
    (globalThis as unknown as { window: unknown }).window = savedWindow;
  }
});

// ---- 纯文案函数与常量（PRD §6 定稿逐字） ----

describe('纯文案函数与常量（PRD §6 定稿逐字）', () => {
  it('PHASE_TEXT 五阶段映射逐字（自 VideoSaver 迁入唯一来源）', () => {
    expect(PHASE_TEXT).toEqual({
      engine: '准备下载引擎',
      parse: '解析视频信息',
      download: '下载视频',
      merge: '合并转 MP4',
      copy: '保存到知识库'
    });
  });

  it('buildProgressMessage：null →「准备中…」；message 缺省 → PHASE_TEXT 阶段中文；message 有值 → 透传逐字', () => {
    expect(buildProgressMessage(null)).toBe('准备中…');
    expect(buildProgressMessage({ phase: 'download', percent: null })).toBe('下载视频');
    expect(buildProgressMessage({ phase: 'engine', percent: 30, message: '准备下载引擎（yt-dlp）…' })).toBe('准备下载引擎（yt-dlp）…');
  });

  it('buildDownloadStatusText 四组合逐字（§6-1：有/无 percent × 有/无 speed）', () => {
    const base = { status: 'running' as const, kind: 'video' as const, createdNoteId: null, cancelPending: false };
    // ① 无进度（刚发起）→「准备中…」兜底
    expect(buildDownloadStatusText({ ...base, progress: null })).toBe('下载中 · 准备中…');
    // ② 有 percent 无 speed（message 缺省 → 阶段中文兜底；Math.round 镜像现状）
    expect(buildDownloadStatusText({ ...base, progress: { phase: 'download', percent: 45.6 } })).toBe('下载中 · 下载视频（46%）');
    // ③ 无 percent（indeterminate）有 speed
    expect(buildDownloadStatusText({ ...base, progress: { phase: 'download', percent: null, speed: '1.23MiB/s' } })).toBe('下载中 · 下载视频 · 1.23MiB/s');
    // ④ 有 percent 有 speed
    expect(buildDownloadStatusText({ ...base, progress: { phase: 'download', percent: 45.6, speed: '1.23MiB/s' } })).toBe('下载中 · 下载视频（46%） · 1.23MiB/s');
    // message 透传优先于阶段中文；eta 不进状态栏（§6-1 未列——窄条空间取舍）
    expect(buildDownloadStatusText({ ...base, progress: { phase: 'copy', percent: null, message: '正在保存到知识库…', eta: '00:12' } })).toBe('下载中 · 正在保存到知识库…');
  });

  it('buildTerminalSuccessText 三分支逐字（§6-4：视频/音乐/MV——与既有文案一致）', () => {
    expect(buildTerminalSuccessText('video')).toBe('视频已保存');
    expect(buildTerminalSuccessText('music')).toBe('音乐已保存');
    expect(buildTerminalSuccessText('mv')).toBe('MV 已保存');
  });

  it('文案常量逐字（§6-2/§6-3/§6-5/§6-6 定稿）', () => {
    expect(VIDEO_TASK_CANCEL_LABEL).toBe('取消');
    expect(VIDEO_TASK_CANCEL_TITLE).toBe('取消当前下载任务');
    expect(VIDEO_TASK_VIEW_TITLE).toBe('查看下载进度');
    expect(DOWNLOAD_BUSY_MESSAGE).toBe('已有下载任务进行中，请等待完成或先取消。');
    expect(BACKGROUND_DOWNLOAD_MESSAGE).toBe('下载已在后台进行，可继续浏览其它笔记。');
  });
});

// ---- 编排主体（runLinkDownload——设计 §1.6 编排全组） ----

describe('runLinkDownload 编排（VideoTaskDeps 依赖注入）', () => {
  it('编排·成功（video/新建条目）：createNote meta + videoDownloadCopy + 正文信息块 + 成功终态四件', async () => {
    const h = mkHarness();
    store.set({ videoDownloadTask: mkRunningTask('video'), videoSaverOpen: true, statusMessage: null });
    await runLinkDownload(mkReq(), mkDeps(h));
    // 建条目 meta：type=video + 标题/标签 + url 回落输入链接 + 简介摘要
    expect(h.createNoteCalls).toHaveLength(1);
    expect(h.createNoteCalls[0]?.meta).toMatchObject({
      type: 'video',
      title: '测试条目',
      tags: ['标签1'],
      url: 'https://example.com/watch?v=test',
      summary: '这是内容简介。'
    });
    // createdNoteId 记入任务态（替代组件 useRef——卸载不丢）
    expect(store.getSnapshot().videoDownloadTask?.createdNoteId).toBe('note-1');
    // 下载：videoDownloadCopy（非音频分支），url 与新建条目相对路径传参
    expect(h.downloadCalls).toEqual([{ url: 'https://example.com/watch?v=test', noteRel: 'notes/note-1.md', audio: false }]);
    // 正文：\n 前缀追加 + 视频信息块 + 媒体引用 + mtime 乐观锁基准
    expect(h.updateCalls).toHaveLength(1);
    const body = h.updateCalls[0]?.body ?? '';
    expect(body.startsWith('原有正文\n## 视频信息\n')).toBe(true);
    expect(body).toContain('![](media/videos/test.mp4)');
    expect(body).toContain('这是内容简介。');
    expect(h.updateCalls[0]?.id).toBe('note-1');
    expect(h.updateCalls[0]?.baseMtimeMs).toBe(321);
    // 终态收敛：刷新 + 成功文案 + 收起对话框 + 任务终态
    expect(h.refreshCount).toBe(1);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: '视频已保存' });
    expect(store.getSnapshot().videoSaverOpen).toBe(false);
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('success');
  });

  it('编排·成功（music/仅音频）：videoAudioDownloadCopy + 音乐正文 + 「音乐已保存」', async () => {
    const h = mkHarness({ download: { ok: true, rel: 'media/audio/test.mp3' } });
    store.set({ videoDownloadTask: mkRunningTask('music'), videoSaverOpen: true });
    await runLinkDownload(mkReq({ kind: 'music' }), mkDeps(h));
    expect(h.createNoteCalls[0]?.meta.type).toBe('music');
    expect(h.downloadCalls[0]?.audio).toBe(true);
    const body = h.updateCalls[0]?.body ?? '';
    expect(body).toContain('## 音乐信息\n');
    expect(body).toContain('## 音乐\n\n![](media/audio/test.mp3)');
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: '音乐已保存' });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('success');
  });

  it('编排·成功（mv）：videoDownloadCopy + 音乐视频正文 + 「MV 已保存」', async () => {
    const h = mkHarness();
    store.set({ videoDownloadTask: mkRunningTask('mv') });
    await runLinkDownload(mkReq({ kind: 'mv' }), mkDeps(h));
    expect(h.createNoteCalls[0]?.meta.type).toBe('music');
    expect(h.downloadCalls[0]?.audio).toBe(false);
    const body = h.updateCalls[0]?.body ?? '';
    expect(body).toContain('## 音乐信息\n');
    expect(body).toContain('## 音乐视频\n\n![](media/videos/test.mp4)');
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: 'MV 已保存' });
  });

  it('编排·成功（挂载既有笔记）：零建条目、createdNoteId 保持 null、正文追加到目标笔记', async () => {
    const h = mkHarness();
    store.set({ notes: [mkNote('target-1', '目标笔记')], videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq({ target: 'existing', targetNoteId: 'target-1' }), mkDeps(h));
    expect(h.createNoteCalls).toHaveLength(0);
    expect(h.downloadCalls[0]?.noteRel).toBe('notes/target-1.md');
    expect(h.updateCalls[0]?.id).toBe('target-1');
    expect(store.getSnapshot().videoDownloadTask?.createdNoteId).toBeNull();
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('success');
  });

  it('编排·meta.url：webpageUrl 优先、缺省回落输入链接', async () => {
    const h = mkHarness();
    store.set({ videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq({ info: mkInfo({ webpageUrl: 'https://example.com/page' }) }), mkDeps(h));
    expect(h.createNoteCalls[0]?.meta.url).toBe('https://example.com/page');
  });

  it('编排·失败（目标不存在）：「目标笔记不存在，请刷新后重试」逐字 + failed 终态 + 零下载', async () => {
    const h = mkHarness();
    store.set({ notes: [], videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq({ target: 'existing', targetNoteId: 'ghost' }), mkDeps(h));
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'error', text: '目标笔记不存在，请刷新后重试' });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('failed');
    expect(h.downloadCalls).toHaveLength(0);
    expect(h.refreshCount).toBe(0);
  });

  it('编排·失败（下载错误）：中文 CoreError 透传 + failed 终态 + 空条目保留（discardNote 零调用——现状失败保留语义）', async () => {
    const h = mkHarness({ download: { ok: false, err: new KbError('INTERNAL', '视频下载失败：站点报错') } });
    store.set({ videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq(), mkDeps(h));
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'error', text: '视频下载失败：站点报错' });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('failed');
    // 失败终态不清理空条目（设计 §5-2 事实锁定——现状语义逐字镜像，不顺手扩展）
    expect(h.discardCalls).toHaveLength(0);
    expect(store.getSnapshot().videoDownloadTask?.createdNoteId).toBe('note-1');
    expect(h.refreshCount).toBe(0);
  });

  it('编排·取消（新建条目）：videoDiscardNote 一次 + refresh + 「已取消」+ cancelled 终态 + createdNoteId 用后置 null', async () => {
    const h = mkHarness({ download: { ok: false, err: new KbError('VALIDATION', CANCELLED_MESSAGE) } });
    store.set({ videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq(), mkDeps(h));
    expect(h.discardCalls).toEqual(['note-1']);
    expect(h.refreshCount).toBe(1);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: CANCELLED_MESSAGE });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('cancelled');
    expect(store.getSnapshot().videoDownloadTask?.createdNoteId).toBeNull();
  });

  it('编排·取消（挂载笔记）：discardNote 零调用（零触碰）+ 其余取消语义同', async () => {
    const h = mkHarness({ download: { ok: false, err: new KbError('VALIDATION', CANCELLED_MESSAGE) } });
    store.set({ notes: [mkNote('target-1', '目标笔记')], videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq({ target: 'existing', targetNoteId: 'target-1' }), mkDeps(h));
    expect(h.discardCalls).toHaveLength(0);
    expect(h.refreshCount).toBe(1);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: CANCELLED_MESSAGE });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('cancelled');
  });

  it('编排·取消清理失败静默：videoDiscardNote reject 不掩盖取消终态', async () => {
    const h = mkHarness({
      download: { ok: false, err: new KbError('VALIDATION', CANCELLED_MESSAGE) },
      discardOk: false
    });
    store.set({ videoDownloadTask: mkRunningTask('video') });
    await runLinkDownload(mkReq(), mkDeps(h));
    expect(h.discardCalls).toEqual(['note-1']);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: CANCELLED_MESSAGE });
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('cancelled');
    expect(h.refreshCount).toBe(1);
  });

  it('appendToNote：读-改-写带 mtime 基准（注入面；自 VideoSaver 迁入行为逐字）', async () => {
    const calls: Array<{ id: string; body: string; base: number }> = [];
    await appendToNote('n1', '\n新内容', {
      readNote: async () => ({ note: mkNote('n1', 'T'), mtimeMs: 77 }),
      updateNote: async (id, patch, base) => {
        calls.push({ id, body: patch.body, base });
        return patch;
      }
    });
    expect(calls).toEqual([{ id: 'n1', body: '原有正文\n新内容', base: 77 }]);
  });
});

// ---- store 三薄动作（window.kb 信封桩） ----

describe('store 三薄动作（window.kb 信封桩注入）', () => {
  it('startVideoDownload：空闲发起 → 建任务 + 自动收起 + §6-6 提示 → 成功终态（全链接线）', async () => {
    installWindowStub();
    store.set({ videoDownloadTask: null, videoSaverOpen: true, statusMessage: null });
    await startVideoDownload(mkReq());
    // 建条目时刻：对话框已自动收起（OQ5）+ §6-6 info 提示已落（§6-6 逐字）
    expect(stub.atNoteCreate?.videoSaverOpen).toBe(false);
    expect(stub.atNoteCreate?.statusMessageKind).toBe('info');
    expect(stub.atNoteCreate?.statusMessageText).toBe(BACKGROUND_DOWNLOAD_MESSAGE);
    // 终态：成功 + 三分支文案（video）+ 任务终态
    expect(stub.counts.videoDownloadCopy).toBe(1);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: '视频已保存' });
    expect(store.getSnapshot().videoSaverOpen).toBe(false);
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('success');
  });

  it('startVideoDownload·终态快照覆盖：终态后再发起 → 任务对象整体覆盖（旧终态零残留）', async () => {
    installWindowStub();
    store.set({
      videoDownloadTask: { status: 'failed', kind: 'mv', progress: { phase: 'download', percent: 10 }, createdNoteId: 'old', cancelPending: true },
      videoSaverOpen: false,
      statusMessage: null
    });
    await startVideoDownload(mkReq({ kind: 'video' }));
    const task = store.getSnapshot().videoDownloadTask;
    expect(task?.status).toBe('success');
    expect(task?.kind).toBe('video'); // 旧 mv 被覆盖
    expect(task?.createdNoteId).toBe('note-created'); // 旧 id 被覆盖
    expect(task?.cancelPending).toBe(false);
    expect(task?.progress).toBeNull(); // 旧进度清零
  });

  it('并发锁：running 中再发起 → 拦截提示（§6-5 error）+ 零 kb 调用 + 原任务字段不动 + 对话框不收起', async () => {
    installWindowStub();
    const before = mkRunningTask('music', { progress: { phase: 'download', percent: 42 }, createdNoteId: 'n0' });
    store.set({ videoDownloadTask: before, videoSaverOpen: true, statusMessage: null });
    await startVideoDownload(mkReq()); // req kind=video 与任务 kind=music 不同——原任务被覆盖即暴露
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'error', text: DOWNLOAD_BUSY_MESSAGE });
    expect(stub.counts.noteCreate).toBe(0);
    expect(stub.counts.videoDownloadCopy).toBe(0);
    expect(stub.counts.videoAudioDownloadCopy).toBe(0);
    expect(store.getSnapshot().videoDownloadTask).toBe(before); // 同引用——零写入
    expect(store.getSnapshot().videoSaverOpen).toBe(true); // 拦截不收起对话框
  });

  it('cancelVideoDownload：running → videoCancel 一次 + cancelPending 置位', async () => {
    installWindowStub();
    store.set({ videoDownloadTask: mkRunningTask('video') });
    await cancelVideoDownload();
    expect(stub.counts.videoCancel).toBe(1);
    expect(store.getSnapshot().videoDownloadTask?.cancelPending).toBe(true);
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('running');
  });

  it('cancelVideoDownload·幂等：cancelPending 中重复点击 → 不再调用（防重复取消）', async () => {
    installWindowStub();
    store.set({ videoDownloadTask: mkRunningTask('video', { cancelPending: true }) });
    await cancelVideoDownload();
    expect(stub.counts.videoCancel).toBe(0);
  });

  it('cancelVideoDownload：非 running（无任务/终态）→ 无操作', async () => {
    installWindowStub();
    store.set({ videoDownloadTask: null });
    await cancelVideoDownload();
    store.set({ videoDownloadTask: { status: 'success', kind: 'video', progress: null, createdNoteId: null, cancelPending: false } });
    await cancelVideoDownload();
    expect(stub.counts.videoCancel).toBe(0);
    expect(store.getSnapshot().videoDownloadTask?.status).toBe('success');
  });

  it('handleVideoProgress：running → 进度写入且其余字段保留', () => {
    const p: VideoProgress = { phase: 'download', percent: 42, speed: '1.2MiB/s' };
    store.set({ videoDownloadTask: mkRunningTask('music', { createdNoteId: 'n9' }) });
    handleVideoProgress(p);
    const task = store.getSnapshot().videoDownloadTask;
    expect(task?.progress).toBe(p);
    expect(task?.kind).toBe('music');
    expect(task?.createdNoteId).toBe('n9');
    expect(task?.status).toBe('running');
    expect(task?.cancelPending).toBe(false);
  });

  it('handleVideoProgress：无任务（解析段）→ 不写任何字段', () => {
    store.set({ videoDownloadTask: null, statusMessage: null });
    handleVideoProgress({ phase: 'parse', percent: null });
    expect(store.getSnapshot().videoDownloadTask).toBeNull();
    expect(store.getSnapshot().statusMessage).toBeNull();
  });

  it('handleVideoProgress：订阅独立于 videoSaverOpen——开合任意值不影响结果（AC-3）', () => {
    const p: VideoProgress = { phase: 'download', percent: 66 };
    for (const open of [true, false]) {
      store.set({ videoSaverOpen: open, videoDownloadTask: mkRunningTask('video') });
      handleVideoProgress(p);
      expect(store.getSnapshot().videoDownloadTask?.progress).toBe(p);
    }
  });

  it('handleVideoProgress：终态后迟到事件 → 忽略（终态快照不被旧进度覆盖）', () => {
    const done: VideoDownloadTask = { status: 'success', kind: 'video', progress: null, createdNoteId: null, cancelPending: false };
    store.set({ videoDownloadTask: done });
    handleVideoProgress({ phase: 'copy', percent: 99 });
    expect(store.getSnapshot().videoDownloadTask).toBe(done); // 零写入——同引用
  });
});