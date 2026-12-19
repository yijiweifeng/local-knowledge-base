/**
 * 资源保存弹窗（双来源）：
 * - 本地文件：选择视频文件 → 复制入库 / 仅引用 → 挂到新视频条目或已有笔记
 * - 链接一键下载：粘贴 URL → 解析元数据（标题/上传者/时长/简介预览）→
 *   视频模式下载转 MP4 入库（video 条目）；音乐模式提取 MP3 或下载 MV 入库（music 条目），
 *   简介写入笔记正文与摘要，全程弹窗内进度条 + 可取消。
 * 首次链接下载会自动准备 yt-dlp/ffmpeg 引擎（userData/engines，一次性）。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { kb, KbError } from '../api/kb';
import { refreshNotes, run, store, useApp } from '../state/store';
import { buildMusicMvNoteBody, buildMusicNoteBody, buildVideoNoteBody, clipText, formatDuration } from '../../shared/video-note';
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

/** 进度阶段 → 中文说明（消息缺省时兜底展示） */
const PHASE_TEXT: Record<VideoProgress['phase'], string> = {
  engine: '准备下载引擎',
  parse: '解析视频信息',
  download: '下载视频',
  merge: '合并转 MP4',
  copy: '保存到知识库'
};

export function VideoSaver(): JSX.Element {
  const open = useApp((s) => s.videoSaverOpen);
  const notes = useApp((s) => s.notes);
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
  /** 本次保存新建的条目 id：取消/失败时据此清理空条目（挂到已有笔记时为 null） */
  const createdNoteIdRef = useRef<string | null>(null);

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
    createdNoteIdRef.current = null;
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

  /** 取消进行中的引擎下载/解析/视频下载/入库复制 */
  const doCancelTask = useCallback(async (): Promise<void> => {
    await run(async () => {
      await kb.videoCancel();
    });
  }, []);

  /** 丢弃本次保存新建的空条目（取消后执行；回收站软删除，失败静默——条目留在列表也不碍事） */
  const discardCreatedNote = useCallback(async (): Promise<void> => {
    const id = createdNoteIdRef.current;
    createdNoteIdRef.current = null;
    if (id === null) return;
    try {
      await kb.videoDiscardNote(id);
    } catch {
      // 清理失败不掩盖取消结果：条目留在列表，用户可手动删除
    }
  }, []);

  /** 解析标签输入 */
  const parseTags = useCallback((): string[] => {
    return tagsText.split(/[,，\s]+/).map((t) => t.trim()).filter((t) => t.length > 0);
  }, [tagsText]);

  /** 执行保存（本地文件 / 链接下载 两分支） */
  const doSave = useCallback(async (): Promise<void> => {
    if (target === 'new' && noteTitle.trim().length === 0) return;
    if (target === 'existing' && targetNoteId.length === 0) return;
    if (source === 'local' && srcPath.length === 0) return;
    if (source === 'link' && (info === null || saving)) return;
    setSaving(true);
    setProgress(null);
    try {
      const tags = parseTags();
      // 音乐资源（链接来源）落 music 条目，其余落 video 条目
      const isMusic = source === 'link' && linkKind === 'music';
      const isAudioOnly = isMusic && musicFormat === 'audio';
      const entryType: NoteType = isMusic ? 'music' : 'video';

      // 目标笔记：新建条目 或 选用既有条目
      let noteRel: string;
      let noteId: string;
      if (target === 'new') {
        const created = await kb.createNote({
          meta:
            source === 'link' && info
              ? {
                  id: '',
                  type: entryType,
                  title: noteTitle.trim(),
                  tags,
                  url: info.webpageUrl ?? info.url,
                  summary: clipText(info.description, 200),
                  createdAt: '',
                  updatedAt: ''
                }
              : { id: '', type: entryType, title: noteTitle.trim(), tags, createdAt: '', updatedAt: '' },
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
      // 新建条目的 id 记入 ref：取消/失败时清理这个空条目（已有笔记不动）
      if (target === 'new') createdNoteIdRef.current = noteId;

      if (source === 'link' && info) {
        // 音频→提取 MP3 / 视频与 MV→下载转 MP4，入库后正文写入信息块 + 内容简介 + 播放引用
        const rel = isAudioOnly
          ? await kb.videoAudioDownloadCopy(info.url, noteRel)
          : await kb.videoDownloadCopy(info.url, noteRel);
        const body = isAudioOnly
          ? buildMusicNoteBody(info, rel)
          : isMusic
            ? buildMusicMvNoteBody(info, rel)
            : buildVideoNoteBody(info, rel);
        await appendToNote(noteId, `\n${body}`);
      } else if (mode === 'copy') {
        const rel = await kb.saveVideoCopy(srcPath, noteRel);
        await appendToNote(noteId, `\n## 视频\n\n![](${rel})\n源文件：${srcPath}\n`);
      } else {
        const ref = await kb.saveVideoRef(srcPath);
        await appendToNote(noteId, `\n## 视频（引用）\n\n源文件：${srcPath}\n\n> 未复制到知识库，可用外部播放器打开：${ref}\n`);
      }

      await refreshNotes();
      store.set({
        videoSaverOpen: false,
        statusMessage: { kind: 'info', text: isMusic ? (isAudioOnly ? '音乐已保存' : 'MV 已保存') : '视频已保存' }
      });
    } catch (err) {
      // 保存失败时清除进度残留（错误详情在底部状态栏展示），避免旧进度条误导
      setProgress(null);
      // 用户取消：普通提示；链接下载被取消时顺带清掉本次新建的空条目（回收站可找回）
      const cancelled = err instanceof KbError && err.message === CANCELLED_MESSAGE;
      if (cancelled && source === 'link') {
        await discardCreatedNote();
        await refreshNotes();
      }
      store.set({
        statusMessage: cancelled
          ? { kind: 'info', text: CANCELLED_MESSAGE }
          : { kind: 'error', text: err instanceof Error ? err.message : String(err) }
      });
    } finally {
      setSaving(false);
    }
  }, [source, srcPath, mode, linkKind, musicFormat, info, target, targetNoteId, noteTitle, notes, parseTags, saving, discardCreatedNote]);

  // 保存按钮可用条件（两来源共用归属校验）
  const canSave =
    !busy &&
    (target === 'new' ? noteTitle.trim().length > 0 : targetNoteId.length > 0) &&
    (source === 'local' ? srcPath.length > 0 : info !== null);

  if (!open) {
    return <></>;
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
                  placeholder={linkKind === 'music' ? '粘贴 B 站 / YouTube 等音乐、MV 链接' : '粘贴 B 站 / YouTube 等视频链接'}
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

/** 向已有笔记正文追加内容（读-改-写，带最新 mtime 基准） */
async function appendToNote(noteId: string, appendText: string): Promise<void> {
  const { note, mtimeMs } = await kb.readNote(noteId);
  const patch = {
    ...note,
    body: `${note.body}${appendText}`
  };
  await kb.updateNote(noteId, patch, mtimeMs);
}