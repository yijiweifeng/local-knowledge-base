/**
 * 资源保存弹窗（双来源）：
 * - 本地文件：选择视频文件 → 复制入库 / 仅引用 → 挂到新视频条目或已有笔记
 * - 链接一键下载：粘贴 URL → 解析元数据（标题/上传者/时长/简介预览）→
 *   视频模式下载转 MP4 入库（video 条目）；音乐模式提取 MP3 或下载 MV 入库（music 条目），
 *   简介写入笔记正文与摘要。下载委托 store.startVideoDownload 全局编排后台执行
 *   （视频下载后台化 media-download-bg——任务态/并发锁/取消入口/状态栏呈现由 store +
 *   lib/video-task 承接，发起后对话框自动收起，重开显示任务态视图）。
 * 首次链接下载会自动准备 yt-dlp/ffmpeg 引擎（userData/engines，一次性）。
 */
import { useCallback, useEffect, useState } from 'react';
import { kb, KbError } from '../api/kb';
import { cancelVideoDownload, refreshNotes, run, startVideoDownload, store, useApp } from '../state/store';
import { appendToNote, buildProgressMessage, PHASE_TEXT, type VideoTaskKind } from '../lib/video-task';
import { clipText, formatDuration } from '../../shared/video-note';
import { CANCELLED_MESSAGE } from '../../shared/cancel';
import type { NoteType, VideoInfo, VideoProgress } from '../../shared/types';

/** 提取路径最后一段作为默认标题（渲染层无 node:path，自行处理两种分隔符） */
function basename(p: string): string {
  const normalized = p.replace(/\\/g, '/');
  const segs = normalized.split('/');
  return segs[segs.length - 1] ?? p;
}

type SourceMode = 'local' | 'link';
type SaveMode = 'copy' | 'ref';
type TargetMode = 'new' | 'existing';
/** 链接资源格式：video=视频条目（MP4）；music=音乐条目（MP3 音频或 MV 视频） */
type LinkKind = 'video' | 'music';
/** 音乐条目下载格式：audio=仅音频（提取 MP3）；mv=音乐视频（MP4） */
type MusicFormat = 'audio' | 'mv';

export function VideoSaver(): JSX.Element {
  const open = useApp((s) => s.videoSaverOpen);
  const notes = useApp((s) => s.notes);
  const videoTask = useApp((s) => s.videoDownloadTask);
  const [source, setSource] = useState<SourceMode>('local');
  const [srcPath, setSrcPath] = useState('');
  const [mode, setMode] = useState<SaveMode>('copy');
  const [linkKind, setLinkKind] = useState<LinkKind>('video');
  const [musicFormat, setMusicFormat] = useState<MusicFormat>('audio');
  const [url, setUrl] = useState('');
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [target, setTarget] = useState<TargetMode>('new');
  const [targetNoteId, setTargetNoteId] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<VideoProgress | null>(null);

  const busy = saving || parsing;

  const close = useCallback((): void => {
    store.set({ videoSaverOpen: false });
  }, []);

  // 打开时复位全部状态（避免上次残留）
  useEffect(() => {
    if (!open) return;
    setSource('local');
    setSrcPath('');
    setMode('copy');
    setLinkKind('video');
    setMusicFormat('audio');
    setUrl('');
    setInfo(null);
    setParsing(false);
    setParseError(null);
    setTarget('new');
    setTargetNoteId('');
    setNoteTitle('');
    setTagsText('');
    setSaving(false);
    setProgress(null);
  }, [open]);

  // 弹窗打开期间订阅主进程进度推送（关闭自动退订）
  useEffect(() => {
    if (!open) return;
    return kb.onVideoProgress((p) => setProgress(p));
  }, [open]);

  /** 弹出系统文件选择框 */
  const pickFile = useCallback(async (): Promise<void> => {
    const picked = await kb.pickVideo();
    if (picked) {
      setSrcPath(picked);
      setNoteTitle((prev) => (prev.trim().length > 0 ? prev : basename(picked)));
    }
  }, []);

  /** 解析链接元数据（首次会自动下载引擎，进度经订阅实时展示） */
  const doParse = useCallback(async (): Promise<void> => {
    if (url.trim().length === 0) return;
    setParsing(true);
    setInfo(null);
    setProgress(null);
    setParseError(null);
    try {
      const parsed = await kb.videoParse(url.trim());
      setInfo(parsed);
      // 标题缺省时用视频标题预填
      setNoteTitle((prev) => (prev.trim().length > 0 ? prev : parsed.title));
    } catch (err) {
      // 用户取消是正常操作：不进错误提示，界面回到空闲态（底部状态栏普通提示）
      if (err instanceof KbError && err.message === CANCELLED_MESSAGE) {
        store.set({ statusMessage: { kind: 'info', text: CANCELLED_MESSAGE } });
        return;
      }
      // 解析错误在弹窗内醒目展示（此前只落底部状态栏，容易被忽略）
      setParseError(err instanceof Error ? err.message : String(err));
    } finally {
      setParsing(false);
      // 清除解析阶段的进度残留：否则「正在解析视频信息…」会一直挂在弹窗里，
      // 预览出来了还显示解析中，看起来像永远解析不完
      setProgress(null);
    }
  }, [url]);

  /** 取消进行中的引擎下载/解析任务（链接下载任务取消走 store.cancelVideoDownload——双入口共用） */
  const doCancelTask = useCallback(async (): Promise<void> => {
    await run(async () => {
      await kb.videoCancel();
    });
  }, []);

  /** 解析标签输入 */
  const parseTags = useCallback((): string[] => {
    return tagsText.split(/[,，\s]+/).map((t) => t.trim()).filter((t) => t.length > 0);
  }, [tagsText]);

  /** 执行保存（本地文件 / 链接下载 两分支——链接分支委托全局编排，视频下载后台化） */
  const doSave = useCallback(async (): Promise<void> => {
    if (target === 'new' && noteTitle.trim().length === 0) return;
    if (target === 'existing' && targetNoteId.length === 0) return;
    if (source === 'local' && srcPath.length === 0) return;
    if (source === 'link' && (info === null || saving)) return;

    // 链接下载：委托 store.startVideoDownload（唯一发起入口——任务锁/建任务/自动收起/§6-6 提示
    // 全在 store 内完成；编排主体 runLinkDownload 脱离组件生命周期——任务跨视图切换存活，AC-2）
    if (source === 'link' && info) {
      // 资源格式折叠：video=视频条目；music=仅音频（MP3）/ mv（音乐条目 MV）——镜像现状 isAudioOnly 判定
      const kind: VideoTaskKind = linkKind === 'music' ? (musicFormat === 'audio' ? 'music' : 'mv') : 'video';
      await startVideoDownload({
        url: info.url,
        kind,
        target,
        noteTitle: noteTitle.trim(),
        tags: parseTags(),
        targetNoteId,
        description: info.description,
        webpageUrl: info.webpageUrl,
        info
      });
      return;
    }

    setSaving(true);
    setProgress(null);
    try {
      const tags = parseTags();
      // 本地保存恒落 video 条目（现状 isMusic/isAudioOnly 判定仅链接来源成立——链接分支已迁全局编排）
      const entryType: NoteType = 'video';

      // 目标笔记：新建条目 或 选用既有条目
      let noteRel: string;
      let noteId: string;
      if (target === 'new') {
        const created = await kb.createNote({
          meta: { id: '', type: entryType, title: noteTitle.trim(), tags, createdAt: '', updatedAt: '' },
          body: '',
          relativePath: '',
          absolutePath: undefined
        });
        noteRel = created.relativePath;
        noteId = created.meta.id;
      } else {
        const existing = notes.find((n) => n.meta.id === targetNoteId);
        if (!existing) throw new Error('目标笔记不存在，请刷新后重试');
        noteRel = existing.relativePath;
        noteId = existing.meta.id;
      }

      if (mode === 'copy') {
        const rel = await kb.saveVideoCopy(srcPath, noteRel);
        await appendToNote(noteId, `\n## 视频\n\n![](${rel})\n源文件：${srcPath}\n`);
      } else {
        const ref = await kb.saveVideoRef(srcPath);
        await appendToNote(noteId, `\n## 视频（引用）\n\n源文件：${srcPath}\n\n> 未复制到知识库，可用外部播放器打开：${ref}\n`);
      }

      await refreshNotes();
      store.set({
        videoSaverOpen: false,
        statusMessage: { kind: 'info', text: '视频已保存' }
      });
    } catch (err) {
      // 保存失败时清除进度残留（错误详情在底部状态栏展示），避免旧进度条误导
      setProgress(null);
      // 用户取消：普通提示（本地保存无新建空条目——现状取消清理判定仅链接来源成立，
      // 链接分支迁全局编排后本地路径零回归；空条目清理单点在 runLinkDownload 取消分支）
      const cancelled = err instanceof KbError && err.message === CANCELLED_MESSAGE;
      store.set({
        statusMessage: cancelled
          ? { kind: 'info', text: CANCELLED_MESSAGE }
          : { kind: 'error', text: err instanceof Error ? err.message : String(err) }
      });
    } finally {
      setSaving(false);
    }
  }, [source, srcPath, mode, linkKind, musicFormat, info, target, targetNoteId, noteTitle, notes, parseTags, saving]);

  // 保存按钮可用条件（两来源共用归属校验）
  const canSave =
    !busy &&
    (target === 'new' ? noteTitle.trim().length > 0 : targetNoteId.length > 0) &&
    (source === 'local' ? srcPath.length > 0 : info !== null);

  if (!open) {
    return <></>;
  }

  // 任务态视图（视频下载后台化 D4/T03）：running 时不渲染表单——进度块复用既有 progress-* 类
  // （indeterminate 与完整 eta——状态栏为简版文本，对话框任务视图展示全文）+ 取消
  // （cancelVideoDownload 双入口共用，cancelPending 防重复点击）+ 关闭；
  // 终态后重开复位既有表单（AC-5 复位空闲态口径不变）
  if (videoTask !== null && videoTask.status === 'running') {
    return (
      <div className="modal-mask" onClick={close}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-title">保存资源</div>

          <div className="form-row">
            <div className="progress-track" role="progressbar">
              <div
                className={`progress-fill${videoTask.progress && videoTask.progress.percent === null ? ' indeterminate' : ''}`}
                style={videoTask.progress && videoTask.progress.percent !== null ? { width: `${videoTask.progress.percent}%` } : undefined}
              />
            </div>
            <div className="progress-row">
              <span className="progress-text">
                {buildProgressMessage(videoTask.progress)}
                {videoTask.progress?.speed ? ` · ${videoTask.progress.speed}` : ''}
                {videoTask.progress?.eta ? ` · 剩余 ${videoTask.progress.eta}` : ''}
                {videoTask.progress && videoTask.progress.percent !== null && videoTask.progress.percent !== undefined ? `（${Math.round(videoTask.progress.percent)}%）` : ''}
              </span>
              <button className="btn btn-sm" disabled={videoTask.cancelPending} onClick={() => void run(() => cancelVideoDownload())}>取消任务</button>
            </div>
          </div>

          <div className="modal-actions">
            <button className="btn" onClick={close}>关闭</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-mask" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">保存资源</div>

        <div className="form-row">
          <label className="form-label">来源</label>
          <div className="radio-group">
            <label>
              <input type="radio" name="video-source" checked={source === 'local'} onChange={() => setSource('local')} disabled={busy} />
              本地视频文件
            </label>
            <label>
              <input type="radio" name="video-source" checked={source === 'link'} onChange={() => setSource('link')} disabled={busy} />
              链接一键下载
            </label>
          </div>
        </div>

        {source === 'local' ? (
          <>
            <div className="form-row">
              <label className="form-label">视频文件</label>
              <div className="form-inline">
                <input className="editor-input" value={srcPath} readOnly placeholder="未选择" />
                <button className="btn" disabled={busy} onClick={() => void run(pickFile)}>选择…</button>
              </div>
            </div>
            <div className="form-row">
              <label className="form-label">保存方式</label>
              <div className="radio-group">
                <label>
                  <input type="radio" name="video-mode" checked={mode === 'copy'} onChange={() => setMode('copy')} disabled={busy} />
                  复制到知识库（media/videos/）
                </label>
                <label>
                  <input type="radio" name="video-mode" checked={mode === 'ref'} onChange={() => setMode('ref')} disabled={busy} />
                  仅记录引用（不复制文件）
                </label>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="form-row">
              <label className="form-label">资源格式</label>
              <div className="radio-group">
                <label>
                  <input type="radio" name="link-kind" checked={linkKind === 'video'} onChange={() => setLinkKind('video')} disabled={busy} />
                  视频（存为视频条目）
                </label>
                <label>
                  <input type="radio" name="link-kind" checked={linkKind === 'music'} onChange={() => setLinkKind('music')} disabled={busy} />
                  音乐（存为音乐条目）
                </label>
              </div>
            </div>
            {linkKind === 'music' && (
              <div className="form-row">
                <label className="form-label">下载格式</label>
                <div className="radio-group">
                  <label>
                    <input type="radio" name="music-format" checked={musicFormat === 'audio'} onChange={() => setMusicFormat('audio')} disabled={busy} />
                    仅音频（提取 MP3，体积小）
                  </label>
                  <label>
                    <input type="radio" name="music-format" checked={musicFormat === 'mv'} onChange={() => setMusicFormat('mv')} disabled={busy} />
                    MV（视频 MP4，可看画面）
                  </label>
                </div>
              </div>
            )}
            <div className="form-row">
              <label className="form-label">{linkKind === 'music' ? '音乐链接 *' : '视频链接 *'}</label>
              <div className="form-inline">
                <input
                  className="editor-input"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setParseError(null);
                  }}
                  placeholder={linkKind === 'music' ? '粘贴 B 站 / 抖音 / 小红书 等音乐、MV 链接' : '粘贴 B 站 / 抖音 / 小红书 等视频链接'}
                  disabled={busy}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !busy) void run(doParse);
                  }}
                />
                <button className="btn" disabled={busy || url.trim().length === 0} onClick={() => void run(doParse)}>
                  {parsing ? '解析中…' : '解析'}
                </button>
              </div>
            </div>
            {parseError !== null && <div className="form-hint-error">{parseError}</div>}
            {info === null && !busy && parseError === null && (
              <div className="video-hint">
                解析后可预览视频信息与内容简介；首次下载会自动获取开源下载引擎（yt-dlp + ffmpeg，约 100MB），之后离线可用。
              </div>
            )}
            {info !== null && (
              <div className="video-preview">
                <div className="video-preview-title">{info.title}</div>
                <div className="video-preview-meta">
                  {info.uploader && <span>{info.uploader}</span>}
                  {formatDuration(info.durationSeconds) && <span>{formatDuration(info.durationSeconds)}</span>}
                  {info.uploadDate && <span>{info.uploadDate}</span>}
                </div>
                <div className="video-preview-desc">{clipText(info.description, 600) ?? '（无简介）'}</div>
              </div>
            )}
          </>
        )}

        <div className="form-row">
          <label className="form-label">归属笔记</label>
          <div className="radio-group">
            <label>
              <input type="radio" name="video-target" checked={target === 'new'} onChange={() => setTarget('new')} disabled={busy} />
              新建{source === 'link' && linkKind === 'music' ? '音乐' : '视频'}条目
            </label>
            <label>
              <input type="radio" name="video-target" checked={target === 'existing'} onChange={() => setTarget('existing')} disabled={busy} />
              挂到已有笔记
            </label>
          </div>
        </div>

        {target === 'new' ? (
          <>
            <div className="form-row">
              <label className="form-label">条目标题 *</label>
              <input className="editor-input" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="如：课程录像 01" disabled={busy} />
            </div>
            <div className="form-row">
              <label className="form-label">标签</label>
              <input className="editor-input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="逗号分隔" disabled={busy} />
            </div>
          </>
        ) : (
          <div className="form-row">
            <label className="form-label">目标笔记</label>
            <select className="editor-input" value={targetNoteId} onChange={(e) => setTargetNoteId(e.target.value)} disabled={busy}>
              <option value="">请选择…</option>
              {notes.map((n) => (
                <option key={n.meta.id} value={n.meta.id}>{n.meta.title}</option>
              ))}
            </select>
          </div>
        )}

        {(busy || progress !== null) && (
          <div className="form-row">
            <div className="progress-track" role="progressbar">
              <div
                className={`progress-fill${progress && progress.percent === null ? ' indeterminate' : ''}`}
                style={progress && progress.percent !== null ? { width: `${progress.percent}%` } : undefined}
              />
            </div>
            <div className="progress-row">
              <span className="progress-text">
                {progress?.message ?? (progress ? PHASE_TEXT[progress.phase] : '准备中…')}
                {progress?.speed ? ` · ${progress.speed}` : ''}
                {progress?.eta ? ` · 剩余 ${progress.eta}` : ''}
                {progress && progress.percent !== null && progress.percent !== undefined ? `（${Math.round(progress.percent)}%）` : ''}
              </span>
              {busy && (
                <button className="btn btn-sm" onClick={() => void doCancelTask()}>取消任务</button>
              )}
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn-primary" disabled={!canSave} onClick={() => void run(doSave)}>
            {saving ? '下载保存中…' : '保存'}
          </button>
          <button className="btn" onClick={close}>关闭</button>
        </div>
      </div>
    </div>
  );
}