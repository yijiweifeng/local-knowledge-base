/**
 * drop-media 纯函数单测（0.14.0 批次 3 C59，设计 1.11/D4）：extractMedia（扩展名白名单/
 * 大小写不敏感 .MP4 .WAV/MIME 图片优先/混合/空/ignored 归组）；buildDropInsertMessage 三态
 * 分句省略/(0,0) 空串；buildOversizeMessage；MEDIA_DRAG_MAX_BYTES 常量值。
 * File 为结构化输入——node 环境鸭子类型 stub（name/type/size）。
 */
import { describe, it, expect } from 'vitest';
import { extractMedia, buildDropInsertMessage, buildOversizeMessage, MEDIA_DRAG_MAX_BYTES } from '../drop-media';

/** File 结构 stub（extractMedia 仅消费 name/type/size——鸭子类型可测） */
function file(name: string, type: string, size = 1024): File {
  return { name, type, size } as unknown as File;
}

describe('extractMedia（0.14.0 批次 3 C59 媒体提取分组）', () => {
  it('图片 = MIME image/ 判定（extractImages 既有口径原样）', () => {
    const png = file('a.png', 'image/png');
    const jpeg = file('b.jpg', 'image/jpeg');
    const groups = extractMedia([png, jpeg]);
    expect(groups.images).toEqual([png, jpeg]);
    expect(groups.videos).toEqual([]);
    expect(groups.audios).toEqual([]);
    expect(groups.ignored).toEqual([]);
  });

  it('视频扩展名白名单命中（.mp4/.webm/.mov/.mkv/.avi/.m4v）', () => {
    const mp4 = file('v.mp4', 'video/mp4');
    const webm = file('v.webm', '');
    const mov = file('v.mov', '');
    const groups = extractMedia([mp4, webm, mov]);
    expect(groups.videos).toEqual([mp4, webm, mov]);
    expect(groups.images).toEqual([]);
  });

  it('音频扩展名白名单命中（.mp3/.m4a/.flac/.wav/.ogg/.opus/.aac）', () => {
    const mp3 = file('a.mp3', 'audio/mpeg');
    const flac = file('a.flac', '');
    const opus = file('a.opus', '');
    const groups = extractMedia([mp3, flac, opus]);
    expect(groups.audios).toEqual([mp3, flac, opus]);
  });

  it('大小写不敏感：.MP4/.WAV/.WEBM 大写形态入流程（口径单测钉死）', () => {
    const upper = file('V.MP4', '');
    const wav = file('A.WAV', '');
    const mixed = file('B.WEBM', '');
    const groups = extractMedia([upper, wav, mixed]);
    expect(groups.videos).toEqual([upper, mixed]);
    expect(groups.audios).toEqual([wav]);
    expect(groups.ignored).toEqual([]);
  });

  it('MIME 图片判定优先（罕见构造：image/ MIME 且音视频扩展名 → images 组，分组互斥）', () => {
    const weird = file('x.mp4', 'image/mp4');
    const groups = extractMedia([weird]);
    expect(groups.images).toEqual([weird]);
    expect(groups.videos).toEqual([]);
  });

  it('非白名单文件归 ignored（.txt/.pdf/无扩展名——静默跳过零错误噪音）', () => {
    const txt = file('doc.txt', 'text/plain');
    const pdf = file('doc.pdf', 'application/pdf');
    const noext = file('README', '');
    const groups = extractMedia([txt, pdf, noext]);
    expect(groups.ignored).toEqual([txt, pdf, noext]);
    expect(groups.images).toEqual([]);
    expect(groups.videos).toEqual([]);
    expect(groups.audios).toEqual([]);
  });

  it('混合拖入：图 + 视频 + 音频 + 忽略四组各就位（保持输入序）', () => {
    const img = file('a.png', 'image/png');
    const vid = file('b.mp4', '');
    const aud = file('c.mp3', '');
    const ign = file('d.txt', '');
    const groups = extractMedia([img, vid, aud, ign]);
    expect(groups.images).toEqual([img]);
    expect(groups.videos).toEqual([vid]);
    expect(groups.audios).toEqual([aud]);
    expect(groups.ignored).toEqual([ign]);
  });

  it('空输入 → 四组全空', () => {
    const groups = extractMedia([]);
    expect(groups).toEqual({ images: [], videos: [], audios: [], ignored: [] });
  });

  it('隐藏扩展名构造（.开头文件名末段判定）：' + "'.mp4' 后缀命中白名单", () => {
    // 末段 `.` 起口径：'clip.mp4' 命中；'.mp4' 全名末段亦 '.mp4' 命中（鸭子 stub 边界如实登记）
    expect(extractMedia([file('clip.mp4', '')]).videos).toHaveLength(1);
    expect(extractMedia([file('.mp4', '')]).videos).toHaveLength(1);
  });
});

describe('buildDropInsertMessage（0.14.0 批次 3 C59 状态栏三态文案定稿）', () => {
  it('仅图 → 现状文案逐字零回归', () => {
    expect(buildDropInsertMessage(3, 0)).toBe('已插入 3 张图片（保存笔记后生效）');
    expect(buildDropInsertMessage(1, 0)).toBe('已插入 1 张图片（保存笔记后生效）');
  });

  it('仅音视频 → 「已插入 {n} 个视频/音频文件（保存笔记后生效）」', () => {
    expect(buildDropInsertMessage(0, 2)).toBe('已插入 2 个视频/音频文件（保存笔记后生效）');
  });

  it('混合 → 合并文案（n 张图、m 音视频；零分句省略）', () => {
    expect(buildDropInsertMessage(1, 1)).toBe('已插入 1 张图片、1 个视频/音频文件（保存笔记后生效）');
    expect(buildDropInsertMessage(2, 3)).toBe('已插入 2 张图片、3 个视频/音频文件（保存笔记后生效）');
  });

  it('(0,0) → 空串（无插入无文案）；负数防御归零', () => {
    expect(buildDropInsertMessage(0, 0)).toBe('');
    expect(buildDropInsertMessage(-1, 0)).toBe('');
    expect(buildDropInsertMessage(0, -2)).toBe('');
  });
});

describe('buildOversizeMessage 与护栏常量（0.14.0 批次 3 C59）', () => {
  it('k>0 → 「已跳过 {k} 个超过 200MB 限制的文件」定稿；k<=0 → 空串', () => {
    expect(buildOversizeMessage(1)).toBe('已跳过 1 个超过 200MB 限制的文件');
    expect(buildOversizeMessage(3)).toBe('已跳过 3 个超过 200MB 限制的文件');
    expect(buildOversizeMessage(0)).toBe('');
    expect(buildOversizeMessage(-1)).toBe('');
  });

  it('MEDIA_DRAG_MAX_BYTES = 200MB（渲染层前置护栏阈值——D4/UNCLEAR-8 交互护栏口径）', () => {
    expect(MEDIA_DRAG_MAX_BYTES).toBe(200 * 1024 * 1024);
  });
});