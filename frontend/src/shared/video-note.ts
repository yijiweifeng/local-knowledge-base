/**
 * 视频笔记纯函数工具：时长/日期格式化、文本截断、笔记正文构造。
 * 渲染层（保存流程）与单测共用，零 Electron / Node 依赖。
 */
import type { VideoInfo } from './types';

/** 秒 → h:mm:ss / m:ss；非法值返回 undefined */
export function formatDuration(seconds?: number): string | undefined {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return undefined;
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** yt-dlp upload_date（YYYYMMDD）→ YYYY-MM-DD；非 8 位数字原样返回，空值返回 undefined */
export function formatUploadDate(raw?: string): string | undefined {
  if (typeof raw !== 'string' || raw.trim().length === 0) return undefined;
  const v = raw.trim();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : v;
}

/** 截断长文本（超长时追加省略号）；空值返回 undefined */
export function clipText(text: string | undefined, max: number): string | undefined {
  if (typeof text !== 'string') return undefined;
  const t = text.trim();
  if (t.length === 0) return undefined;
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

/** 媒体类条目正文通用构造：信息块 + 内容简介 + 内嵌引用（视频/音乐条目共用） */
function buildMediaNoteBody(
  info: VideoInfo,
  mediaRel: string,
  infoHeading: string,
  mediaHeading: string,
  fetchedAt: Date
): string {
  const lines: string[] = [infoHeading, ''];
  lines.push(`- 来源链接：${info.webpageUrl ?? info.url}`);
  if (info.uploader) lines.push(`- 上传者：${info.uploader}`);
  const duration = formatDuration(info.durationSeconds);
  if (duration) lines.push(`- 时长：${duration}`);
  if (info.uploadDate) lines.push(`- 发布日期：${info.uploadDate}`);
  lines.push(`- 抓取日期：${fetchedAt.toISOString().slice(0, 10)}`);
  lines.push('', '## 内容简介', '');
  lines.push(clipText(info.description, 5000) ?? '（无简介）');
  lines.push('', mediaHeading, '', `![](${mediaRel})`, '');
  return lines.join('\n');
}

/**
 * 构造视频笔记正文：视频信息（源链接/上传者/时长/发布日期）+ 内容简介 + 内嵌播放引用。
 * @param info      解析出的视频元数据
 * @param mediaRel  已入库的媒体相对路径（media/videos/<...>.mp4）
 * @param fetchedAt 抓取时间（默认当前时间，注入便于测试）
 */
export function buildVideoNoteBody(info: VideoInfo, mediaRel: string, fetchedAt: Date = new Date()): string {
  return buildMediaNoteBody(info, mediaRel, '## 视频信息', '## 视频', fetchedAt);
}

/**
 * 构造音乐条目正文（仅音频）：音乐信息 + 内容简介 + 内嵌播放。
 * @param mediaRel 已入库音频相对路径（media/audio/<...>.mp3）
 */
export function buildMusicNoteBody(info: VideoInfo, mediaRel: string, fetchedAt: Date = new Date()): string {
  return buildMediaNoteBody(info, mediaRel, '## 音乐信息', '## 音乐', fetchedAt);
}

/**
 * 构造音乐条目正文（MV 模式）：音乐信息 + 内容简介 + 内嵌视频播放。
 * @param mediaRel 已入库视频相对路径（media/videos/<...>.mp4）
 */
export function buildMusicMvNoteBody(info: VideoInfo, mediaRel: string, fetchedAt: Date = new Date()): string {
  return buildMediaNoteBody(info, mediaRel, '## 音乐信息', '## 音乐视频', fetchedAt);
}