/**
 * video-note 纯函数单测：时长/日期格式化、文本截断、视频笔记正文构造。
 */
import { describe, expect, it } from 'vitest';
import { buildMusicMvNoteBody, buildMusicNoteBody, buildVideoNoteBody, clipText, formatDuration, formatUploadDate } from '../video-note';
import type { VideoInfo } from '../types';

describe('formatDuration', () => {
  it('不足一小时 → m:ss', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(9)).toBe('0:09');
  });

  it('超过一小时 → h:mm:ss', () => {
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatDuration(7325)).toBe('2:02:05');
  });

  it('非法/空值返回 undefined', () => {
    expect(formatDuration(undefined)).toBeUndefined();
    expect(formatDuration(0)).toBeUndefined();
    expect(formatDuration(-5)).toBeUndefined();
    expect(formatDuration(Number.NaN)).toBeUndefined();
  });
});

describe('formatUploadDate', () => {
  it('YYYYMMDD → YYYY-MM-DD', () => {
    expect(formatUploadDate('20260105')).toBe('2026-01-05');
  });

  it('非 8 位数字原样返回；空值返回 undefined', () => {
    expect(formatUploadDate('2026年1月')).toBe('2026年1月');
    expect(formatUploadDate('')).toBeUndefined();
    expect(formatUploadDate(undefined)).toBeUndefined();
  });
});

describe('clipText', () => {
  it('不超长原样返回（去首尾空白）', () => {
    expect(clipText('  hello  ', 100)).toBe('hello');
  });

  it('超长截断并追加省略号', () => {
    expect(clipText('abcdef', 3)).toBe('abc…');
  });

  it('空值/空白返回 undefined', () => {
    expect(clipText(undefined, 10)).toBeUndefined();
    expect(clipText('   ', 10)).toBeUndefined();
  });
});

describe('buildVideoNoteBody', () => {
  const info: VideoInfo = {
    url: 'https://example.com/watch?v=1',
    title: '示例视频',
    uploader: '张三',
    durationSeconds: 125,
    uploadDate: '2026-01-05',
    description: '这是内容简介。',
    webpageUrl: 'https://example.com/watch?v=1'
  };

  it('包含视频信息、内容简介与内嵌播放引用', () => {
    const body = buildVideoNoteBody(info, 'media/videos/n1-1.mp4', new Date('2026-12-11T08:00:00Z'));
    expect(body).toContain('## 视频信息');
    expect(body).toContain('- 来源链接：https://example.com/watch?v=1');
    expect(body).toContain('- 上传者：张三');
    expect(body).toContain('- 时长：2:05');
    expect(body).toContain('- 发布日期：2026-01-05');
    expect(body).toContain('- 抓取日期：2026-12-11');
    expect(body).toContain('## 内容简介');
    expect(body).toContain('这是内容简介。');
    expect(body).toContain('## 视频');
    expect(body).toContain('![](media/videos/n1-1.mp4)');
  });

  it('缺省字段自动省略；无简介时用占位文案', () => {
    const minimal: VideoInfo = { url: 'https://a.b/v', title: 't' };
    const body = buildVideoNoteBody(minimal, 'media/videos/x-1.mp4', new Date('2026-01-01T00:00:00Z'));
    expect(body).not.toContain('上传者');
    expect(body).not.toContain('时长');
    expect(body).not.toContain('发布日期');
    expect(body).toContain('- 来源链接：https://a.b/v');
    expect(body).toContain('（无简介）');
  });

  it('超长简介按 5000 字截断', () => {
    const long: VideoInfo = { url: 'https://a.b/v', title: 't', description: 'd'.repeat(6000) };
    const body = buildVideoNoteBody(long, 'media/videos/x-1.mp4', new Date('2026-01-01T00:00:00Z'));
    expect(body).toContain(`${'d'.repeat(5000)}…`);
    expect(body).not.toContain('d'.repeat(5001));
  });
});

describe('buildMusicNoteBody / buildMusicMvNoteBody（音乐条目）', () => {
  const song: VideoInfo = {
    url: 'https://example.com/music/1',
    title: '示例歌曲',
    uploader: '歌手甲',
    durationSeconds: 245,
    uploadDate: '2026-02-14',
    description: '歌曲简介。',
    webpageUrl: 'https://example.com/music/1'
  };

  it('仅音频：音乐信息 + 内容简介 + 内嵌播放（media/audio）', () => {
    const body = buildMusicNoteBody(song, 'media/audio/s1-0.mp3', new Date('2026-12-11T08:00:00Z'));
    expect(body).toContain('## 音乐信息');
    expect(body).toContain('- 来源链接：https://example.com/music/1');
    expect(body).toContain('- 上传者：歌手甲');
    expect(body).toContain('- 时长：4:05');
    expect(body).toContain('## 音乐');
    expect(body).toContain('![](media/audio/s1-0.mp3)');
    expect(body).not.toContain('## 视频');
  });

  it('MV 模式：音乐信息 + 内嵌视频播放（media/videos）', () => {
    const body = buildMusicMvNoteBody(song, 'media/videos/s1-0.mp4', new Date('2026-12-11T08:00:00Z'));
    expect(body).toContain('## 音乐信息');
    expect(body).toContain('## 音乐视频');
    expect(body).toContain('![](media/videos/s1-0.mp4)');
  });
});