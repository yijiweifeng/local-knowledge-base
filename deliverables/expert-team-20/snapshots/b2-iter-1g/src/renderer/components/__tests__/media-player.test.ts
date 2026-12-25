/**
 * MediaPlayer + ViewerEditor 媒体接线结构断言（iter50-post5 媒体播放增强）：
 * 手法沿用源码级结构断言先例（bulk-action-bar.test readFile + indexOf 同款；无 jsdom 基建
 * 豁免口径沿历批）。钉死面：① 原生 controls 保留（用户裁定红线——增强为附加不替换）；
 * ② 文案定稿（「从 {mm:ss} 继续」/「快退 10 秒」/「快进 10 秒」/「播放倍速」）；
 * ③ 倍速六档单一来源 MEDIA_SPEEDS；④ 节流/步进常量；⑤ ViewerEditor 两分支
 * （扩展名 + 媒体链接）全部收敛 MediaPlayer、裸 <video>/<audio> 零残留。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const playerSrc = await readFile(join(here, '..', 'MediaPlayer.tsx'), 'utf8');
const viewerSrc = await readFile(join(here, '..', 'ViewerEditor.tsx'), 'utf8');

describe('MediaPlayer 原生控制条保留与附加控制（iter50-post5 红线）', () => {
  it('video/audio 两分支均保留原生 controls preload="metadata"（增强为附加不替换）', () => {
    expect(playerSrc).toContain('<video ref={setMediaRef} src={src} controls preload="metadata" {...mediaEvents} />');
    expect(playerSrc).toContain('<audio ref={setMediaRef} src={src} controls preload="metadata" {...mediaEvents} />');
  });

  it('附加控制条四件齐：音乐续播提示入条首 + rewind 图标+10s + 倍速 select + 10s+fast-forward 图标（视频续播为媒体中央浮层；批 2 iter-1g icon 迁移——原 U+23EA/U+23E9 字形代理退役）', () => {
    expect(playerSrc).toContain('className="kb-media-bar"');
    expect(playerSrc).toContain('<Icon name="rewind" size="sm" />');
    expect(playerSrc).toContain('<Icon name="fast-forward" size="sm" />');
    expect(playerSrc).toContain('className="kb-media-speed"');
    expect(playerSrc).toContain('kb-media-resume-overlay'); // 视频浮层形态
  });

  it('文案定稿：续播「从 {mm:ss} 继续」+ title「快退 10 秒」/「快进 10 秒」/「播放倍速」（用户裁定逐字）', () => {
    expect(playerSrc).toContain('从 {formatMediaTime(resumeAt)} 继续');
    expect(playerSrc).toContain('title="快退 10 秒"');
    expect(playerSrc).toContain('title="快进 10 秒"');
    expect(playerSrc).toContain('title="播放倍速"');
  });

  it('倍速六档单一来源 MEDIA_SPEEDS（lib/media-playback 纯函数模块——组件零内联档位表）', () => {
    expect(playerSrc).toContain('MEDIA_SPEEDS.map((s) => (');
    expect(playerSrc).not.toContain('0.75, 1, 1.25'); // 档位值域不在组件内复制
  });

  it('节流/步进常量定稿：位置 ≈1s / 音量 500ms / 跳转步长 10 秒（用户裁定口径）', () => {
    expect(playerSrc).toContain('const POSITION_WRITE_THROTTLE_MS = 1000;');
    expect(playerSrc).toContain('const VOLUME_WRITE_THROTTLE_MS = 500;');
    expect(playerSrc).toContain('const JUMP_STEP_SECONDS = 10;');
  });

  it('持久化接线：recordMediaPosition/recordMediaVolume store 动作（受控例外频道唯一写路径）', () => {
    expect(playerSrc).toContain("import { recordMediaPosition, recordMediaVolume, store } from '../state/store';");
    expect(playerSrc).toContain('recordMediaPosition(key, 0);'); // ended 清零 → 下次从头
    expect(playerSrc).toContain('canResumeFrom(saved, el.duration)'); // 资格判定单一来源
    expect(playerSrc).toContain('clampSeekTime('); // seek/跳转 clamp 单一来源
  });
});

describe('ViewerEditor 媒体分支收敛 MediaPlayer（iter50-post5 接线）', () => {
  it('import 接线在案', () => {
    expect(viewerSrc).toContain("import { MediaPlayer } from './MediaPlayer';");
  });

  it('扩展名分支（img 组件）：视频/音频两路均 MediaPlayer（relPath 原文传参供 key 归一化）', () => {
    expect(viewerSrc).toContain('<MediaPlayer src={toMediaUrl(raw)} relPath={raw} kind="video" />');
    expect(viewerSrc).toContain('<MediaPlayer src={toMediaUrl(raw)} relPath={raw} kind="audio" />');
  });

  it('媒体链接分支（a 组件）：视频/音频两路同口径 MediaPlayer', () => {
    expect(viewerSrc).toContain('<MediaPlayer src={toMediaUrl(href)} relPath={href} kind="video" />');
    expect(viewerSrc).toContain('<MediaPlayer src={toMediaUrl(href)} relPath={href} kind="audio" />');
  });

  it('裸 <video>/<audio> 内联渲染零残留（两处分支全收敛——增强口径单一来源）', () => {
    expect(viewerSrc).not.toContain('<video src=');
    expect(viewerSrc).not.toContain('<audio src=');
  });
});