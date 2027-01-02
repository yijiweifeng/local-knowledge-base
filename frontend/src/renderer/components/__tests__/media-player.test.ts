/**
 * MediaPlayer + ViewerEditor 媒体接线结构断言（2027-01-02 播放器 v2 升级轮）。
 * 手法沿用源码级结构断言先例（bulk-action-bar.test readFile + indexOf 同款；无 jsdom 基建
 * 豁免口径沿历批）。钉死面：① 全自定义控制条替换原生 controls（2027-01-02 用户裁定——
 * 推翻 iter50-post5「原生 controls 保留」旧红线）；② 旧红线保留逐字（续播提示文案/±10s
 * title/倍速 select/节流·步进常量/持久化接线）；③ v2 新增面（进度条 a11y/中央浮层/spinner/
 * 错误面板/自动隐藏/全屏·PiP/键盘快捷键/媒体面点击守卫）；④ ViewerEditor 两分支全部收敛
 * MediaPlayer、裸 <video>/<audio> 零残留（接线零改动钉）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const playerSrc = await readFile(join(here, '..', 'MediaPlayer.tsx'), 'utf8');
const viewerSrc = await readFile(join(here, '..', 'ViewerEditor.tsx'), 'utf8');

describe('MediaPlayer v2 自定义控制条（2027-01-02 用户裁定——推翻原生 controls 旧红线）', () => {
  it('video/audio 两分支均不携原生 controls 属性（全自定义；preload 元数据懒载口径不变）', () => {
    expect(playerSrc).not.toContain('src={src} controls');
    expect(playerSrc).toContain('preload="metadata"');
  });

  it('控制条件齐：播放暂停切换 + ±10s（旧红线）+ 时间显示 + 进度条 + 音量 + 倍速 + PiP + 全屏', () => {
    expect(playerSrc).toContain('kb-player-controls');
    expect(playerSrc).toContain("<Icon name={playing ? 'pause' : 'play'} size=\"md\" />");
    expect(playerSrc).toContain('kb-player-time');
    expect(playerSrc).toContain('kb-player-progress');
    expect(playerSrc).toContain('kb-player-volume');
    expect(playerSrc).toContain('picture-in-picture');
    expect(playerSrc).toContain('maximize');
    expect(playerSrc).toContain('minimize');
  });

  it('旧红线文案逐字：续播「从 {mm:ss} 继续」+ title「快退 10 秒」/「快进 10 秒」/「播放倍速」+ 六档单一来源', () => {
    expect(playerSrc).toContain('从 {formatMediaTime(resumeAt)} 继续');
    expect(playerSrc).toContain('title="快退 10 秒"');
    expect(playerSrc).toContain('title="快进 10 秒"');
    expect(playerSrc).toContain('title="播放倍速"');
    expect(playerSrc).toContain('MEDIA_SPEEDS.map((s) => (');
    expect(playerSrc).not.toContain('0.75, 1, 1.25'); // 档位值域不在组件内复制
  });

  it('常量定稿：位置 ≈1s / 音量 500ms / 步进 10s（旧红线）+ 自动隐藏 2500ms / 音量步进 0.05 / 单击守卫 220ms（v2 新）', () => {
    expect(playerSrc).toContain('const POSITION_WRITE_THROTTLE_MS = 1000;');
    expect(playerSrc).toContain('const VOLUME_WRITE_THROTTLE_MS = 500;');
    expect(playerSrc).toContain('const JUMP_STEP_SECONDS = 10;');
    expect(playerSrc).toContain('const AUTO_HIDE_DELAY_MS = 2500;');
    expect(playerSrc).toContain('const VOLUME_KEY_STEP = 0.05;');
    expect(playerSrc).toContain('const SURFACE_CLICK_DELAY_MS = 220;');
  });

  it('持久化接线逐字：store 动作 + ended 清零 + 资格/clamp/比率/步进/百分比单一来源函数全消费', () => {
    expect(playerSrc).toContain("import { recordMediaPosition, recordMediaVolume, store } from '../state/store';");
    expect(playerSrc).toContain('recordMediaPosition(key, 0);'); // ended 清零 → 下次从头
    expect(playerSrc).toContain('canResumeFrom(saved, el.duration)'); // 资格判定单一来源
    expect(playerSrc).toContain('clampSeekTime('); // seek/跳转 clamp 单一来源
    expect(playerSrc).toContain('seekRatioToTime('); // 进度条比率 → 时间单一来源
    expect(playerSrc).toContain('bufferedRatio(el.buffered'); // 缓冲指示单一来源
    expect(playerSrc).toContain('stepVolume('); // 音量步进单一来源
    expect(playerSrc).toContain('percentTime('); // 百分比跳转单一来源
  });

  it('续播提示文档级守卫保留：pointerdown 捕获 + 按钮外忽略路径隐藏', () => {
    expect(playerSrc).toContain("document.addEventListener('pointerdown', onPointerDown, true)");
  });

  it('进度条 a11y 面：role=slider + aria 值族 + tabIndex 键盘可达', () => {
    expect(playerSrc).toContain('role="slider"');
    expect(playerSrc).toContain('aria-label="播放进度"');
    expect(playerSrc).toContain('aria-valuenow={Math.floor(displayTime)}');
    expect(playerSrc).toContain('aria-valuetext={formatMediaTime(displayTime)}');
    expect(playerSrc).toContain('tabIndex={0}');
  });

  it('浮层互斥：中央播放浮层 / spinner / 错误面板（role=alert + 重试钮复用 pill 面 + 错误码中文表）', () => {
    expect(playerSrc).toContain('kb-player-center');
    expect(playerSrc).toContain('kb-player-spinner');
    expect(playerSrc).toContain('kb-player-error');
    expect(playerSrc).toContain('role="alert"');
    expect(playerSrc).toContain('title="重试播放"');
    expect(playerSrc).toContain('MEDIA_ERROR_TEXT[el?.error?.code ?? 0]');
  });

  it('自动隐藏面：scheduleHide/showControls 双函数 + idle 类名（CSS 消费侧 .kb-player--idle）', () => {
    expect(playerSrc).toContain('const scheduleHide = ');
    expect(playerSrc).toContain('const showControls = ');
    expect(playerSrc).toContain('kb-player--idle');
  });

  it('全屏与画中画面：requestFullscreen/exitFullscreen + fullscreenchange 同步 + PiP 特性检测', () => {
    expect(playerSrc).toContain('requestFullscreen()');
    expect(playerSrc).toContain('exitFullscreen()');
    expect(playerSrc).toContain("document.addEventListener('fullscreenchange'");
    expect(playerSrc).toContain('pictureInPictureEnabled');
    expect(playerSrc).toContain('requestPictureInPicture()');
  });

  it('键盘快捷键面：文档级 keydown + 方向/空格/m/全屏/百分比分支全覆盖（作用域闸 :hover/contains）', () => {
    expect(playerSrc).toContain("document.addEventListener('keydown'");
    expect(playerSrc).toContain("container.matches(':hover')");
    expect(playerSrc).toContain("case 'ArrowLeft':");
    expect(playerSrc).toContain("case 'ArrowRight':");
    expect(playerSrc).toContain("case 'ArrowUp':");
    expect(playerSrc).toContain("case 'm':");
    expect(playerSrc).toContain("case 'f':");
    expect(playerSrc).toContain('/^[0-9]$/');
  });

  it('媒体面单击与双击守卫：单击延迟切换（220ms 窗）+ 双击全屏 + detail>1 让位', () => {
    expect(playerSrc).toContain('onClick={handleSurfaceClick}');
    expect(playerSrc).toContain('onDoubleClick={handleSurfaceDoubleClick}');
    expect(playerSrc).toContain('if (e.detail > 1) return;');
  });

  it('音量交互面：静音切换 + range 滑条 onChange 即设（volumechange 节流回写口径不变）', () => {
    expect(playerSrc).toContain('handleMuteToggle');
    expect(playerSrc).toContain('handleVolumeInput');
    expect(playerSrc).toContain('type="range"');
    expect(playerSrc).toContain("'取消静音' : '静音'");
  });
});

describe('ViewerEditor 媒体分支收敛 MediaPlayer（iter50-post5 接线——v2 零改动钉）', () => {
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