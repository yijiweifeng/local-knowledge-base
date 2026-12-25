/**
 * MediaPlayer：媒体播放包装组件（iter50-post5 媒体播放增强——提示续播/播放倍速/音量记忆/±10s 跳转）。
 * 替换 ViewerEditor 内联裸 <video>/<audio>（扩展名分支 + 媒体链接分支两处接线），原生 controls
 * 属性保留不变（增强为媒体旁附加控制条/提示，不替换原生控制条——用户裁定红线）。
 * - 提示续播（非自动续播）：loadedmetadata 时读 store mediaPositions[key]，资格判定
 *   canResumeFrom（距开头 >5s ∧ 距结尾 >5s 严格不等式）合格 → 显示「从 {mm:ss} 继续」按钮
 *   （视频浮于媒体中央、音乐入控制条）；点击 → seek 到该位置并隐藏提示；忽略（play 事件 /
 *   按钮外任意 pointerdown）→ 从头播并隐藏提示；不合格/无记录 → 不显示（回落现状零回归）
 * - 播放倍速：MEDIA_SPEEDS 六档 select（0.5×–2×，title「播放倍速」），设 playbackRate；
 *   默认 1×（组件会话态不落盘——prefs 仅记忆位置与音量两字段）
 * - 音量记忆：loadedmetadata 恢复 store mediaVolume；volumechange 节流(500ms)经
 *   recordMediaVolume 回写（恢复回显经 store 动作同值判定天然去重）；卸载 flush
 * - ±10s 跳转：Icon rewind/fast-forward 两枚控制配「10s」文本（原 U+23EA/U+23E9 字符形批 2
 *   iter-1g 退役；title「快退 10 秒」/「快进 10 秒」），clampSeekTime 防越界，
 *   用户驱动单动作即时回写位置（不等节流窗）
 * - 位置持久化：timeupdate 节流(≈1s)/pause 即时 flush/卸载 flush 经 recordMediaPosition
 *   （store 动作内部乐观更新切片 + fire-and-forget prefs:setMediaState——受控例外频道，C75 先例）；
 *   ended 置 0 使下次从头（pause 紧随 ended 的 duration 覆写经 endedRef 旗标防御）
 * - 一篇笔记内多个媒体各自独立：key = mediaPositionKey(relPath) 归一化，组件实例互不串扰
 *   （同文件不同写法 ./media/x.mp4 ≡ media/x.mp4 收敛同 key）
 * 读取一律 store.getSnapshot()（切片订阅不引入——timeupdate 高频写切片，订阅即每秒重渲染）。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { recordMediaPosition, recordMediaVolume, store } from '../state/store';
import {
  MEDIA_SPEEDS,
  canResumeFrom,
  clampSeekTime,
  formatMediaTime,
  mediaPositionKey,
  type MediaSpeed
} from '../lib/media-playback';
import { Icon } from './Icon';

/** timeupdate 位置回写节流窗（≈1s——用户裁定口径；pause/卸载 flush 不受节流） */
const POSITION_WRITE_THROTTLE_MS = 1000;
/** volumechange 音量回写节流窗（音量拖动高频；store 动作同值判定二次去重） */
const VOLUME_WRITE_THROTTLE_MS = 500;
/** ±10s 跳转步进（秒——用户裁定「快退 10 秒 / 快进 10 秒」） */
const JUMP_STEP_SECONDS = 10;

export interface MediaPlayerProps {
  /** kbmedia:// 可播放 URL（toMediaUrl 归一化产物） */
  src: string;
  /** 正文原始相对路径（key 归一化来源——./media/x.mp4 与 media/x.mp4 收敛同 key） */
  relPath: string;
  /** 媒体种类：video=视频（提示浮于媒体中央）/ audio=音乐（提示入控制条） */
  kind: 'video' | 'audio';
}

export function MediaPlayer({ src, relPath, kind }: MediaPlayerProps): JSX.Element {
  /** 媒体元素引用（video/audio 共用 HTMLMediaElement 基类——duration/currentTime/volume/playbackRate） */
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const setMediaRef = (el: HTMLMediaElement | null): void => {
    mediaRef.current = el;
  };
  /** 续播按钮引用（文档 pointerdown 守卫：按钮内点击走 onClick，按钮外任意处 = 忽略路径隐藏提示） */
  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);
  /** 续播位置（null = 不显示提示——无记录/资格不合格/已被消费） */
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  /** 播放倍速（默认 1×；组件会话态——不落盘） */
  const [speed, setSpeed] = useState<MediaSpeed>(1);
  /** 节流时间戳（0 初值 = 首次事件立即写，随后进窗） */
  const lastPosWriteRef = useRef(0);
  const lastVolWriteRef = useRef(0);
  /** ended 旗标（pause 紧随 ended 时防御 duration 覆写清零值） */
  const endedRef = useRef(false);

  /** 位置记忆 key（relPath 归一化——同文件不同写法同 key，媒体实例间零串扰） */
  const key = useMemo(() => mediaPositionKey(relPath), [relPath]);
  const promptVisible = resumeAt !== null;

  // 文档级 pointerdown 守卫（提示可见期挂捕获监听）：按钮外任意点击 = 忽略路径 → 隐藏提示
  //（媒体从头播——未 seek 天然在 0；原生控制条播放键点击经此 + play 事件双路隐藏）
  useEffect(() => {
    if (!promptVisible) return undefined;
    const onPointerDown = (e: PointerEvent): void => {
      const btn = resumeBtnRef.current;
      if (btn !== null && e.target instanceof Node && btn.contains(e.target)) return; // 按钮点击走 onClick
      setResumeAt(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [promptVisible]);

  // 卸载/换源 flush：位置（currentTime > 0 且未播完——防 0 值垃圾 key；ended 已清零不覆写）
  // 与音量即时回写（best-effort 静默；layout effect 清理先于 ref detach——引用仍有效）
  useLayoutEffect(() => {
    return () => {
      const el = mediaRef.current;
      if (el === null) return;
      if (!endedRef.current && el.currentTime > 0) {
        recordMediaPosition(key, el.currentTime);
      }
      recordMediaVolume(el.volume);
    };
  }, [key]);

  /** loadedmetadata：音量恢复 + 倍速施加 + 续播资格判定（快照一次性读取——不订阅高频切片） */
  const handleLoadedMetadata = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    // 音量恢复（老 prefs 缺键 → 服务端 normalize 补 1 = 默认音量现状零回归）
    el.volume = Math.min(Math.max(store.getSnapshot().mediaVolume, 0), 1);
    // 倍速施加（默认 1×；会话态——重挂载回 1× 现状口径）
    el.playbackRate = speed;
    // 续播资格判定：saved>5 ∧ saved<duration-5（严格不等式单一来源 canResumeFrom）；
    // 无记录/不合格/时长未知 → null 不显示提示（回落现状从头播零回归）
    const saved = store.getSnapshot().mediaPositions[key];
    setResumeAt(saved !== undefined && canResumeFrom(saved, el.duration) ? saved : null);
  };

  /** timeupdate 节流位置回写（≈1s；首事件立即写——lastPosWriteRef 0 初值天然达成） */
  const handleTimeUpdate = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    const now = Date.now();
    if (now - lastPosWriteRef.current < POSITION_WRITE_THROTTLE_MS) return;
    lastPosWriteRef.current = now;
    recordMediaPosition(key, el.currentTime);
  };

  /** pause 即时 flush（暂停 = 用户离开播放态的位置定格；ended 紧随 pause 场景经旗标跳过） */
  const handlePause = (): void => {
    if (endedRef.current) return;
    const el = mediaRef.current;
    if (el === null) return;
    lastPosWriteRef.current = Date.now();
    recordMediaPosition(key, el.currentTime);
  };

  /** ended 清零位置（下次从头——用户裁定「清该 key 或置 0」取置 0；资格判定 >5s 天然排除） */
  const handleEnded = (): void => {
    endedRef.current = true;
    recordMediaPosition(key, 0);
  };

  /** play：忽略路径隐藏提示（媒体未 seek 天然从头播）+ 清 ended 旗标（重播语义） */
  const handlePlay = (): void => {
    endedRef.current = false;
    setResumeAt(null);
  };

  /** volumechange 节流回写（恢复回显经 store 动作同值判定去重——不回写不落盘） */
  const handleVolumeChange = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    const now = Date.now();
    if (now - lastVolWriteRef.current < VOLUME_WRITE_THROTTLE_MS) return;
    lastVolWriteRef.current = now;
    recordMediaVolume(el.volume);
  };

  /** 续播点击：seek 到记录位置（clamp 防越界）并隐藏提示；即时回写定格新位置 */
  const handleResume = (): void => {
    const el = mediaRef.current;
    if (el === null || resumeAt === null) return;
    const target = clampSeekTime(resumeAt, el.duration);
    el.currentTime = target;
    lastPosWriteRef.current = Date.now();
    recordMediaPosition(key, target);
    setResumeAt(null);
  };

  /** ±10s 跳转：clamp 到 [0, duration]（快进越尾贴尾/快退越头贴头）；即时回写（用户驱动单动作） */
  const handleJump = (delta: number): void => {
    const el = mediaRef.current;
    if (el === null) return;
    const target = clampSeekTime(el.currentTime + delta, el.duration);
    el.currentTime = target;
    lastPosWriteRef.current = Date.now();
    recordMediaPosition(key, target);
  };

  /** 倍速切换：select 变更即设 playbackRate（元素存续期速率保持；重挂载回默认 1×） */
  const handleSpeedChange = (e: React.ChangeEvent<HTMLSelectElement>): void => {
    const next = Number(e.target.value) as MediaSpeed;
    setSpeed(next);
    const el = mediaRef.current;
    if (el !== null) el.playbackRate = next;
  };

  const mediaEvents = {
    onLoadedMetadata: handleLoadedMetadata,
    onTimeUpdate: handleTimeUpdate,
    onPause: handlePause,
    onEnded: handleEnded,
    onPlay: handlePlay,
    onVolumeChange: handleVolumeChange
  };

  return (
    <div className="kb-media">
      {kind === 'video' ? (
        <video ref={setMediaRef} src={src} controls preload="metadata" {...mediaEvents} />
      ) : (
        <audio ref={setMediaRef} src={src} controls preload="metadata" {...mediaEvents} />
      )}
      {/* 续播提示（视频）：浮于媒体中央（pointer-events 容器穿透——仅按钮可点，见 global.css） */}
      {kind === 'video' && resumeAt !== null && (
        <button
          type="button"
          ref={resumeBtnRef}
          className="kb-media-resume kb-media-resume-overlay"
          title={`从 ${formatMediaTime(resumeAt)} 继续播放`}
          onClick={handleResume}
        >
          从 {formatMediaTime(resumeAt)} 继续
        </button>
      )}
      {/* 附加控制条（视频/音乐同构）：音乐续播提示入条首 + rewind 图标+10s + 倍速 select + 10s+fast-forward 图标
          （原 U+23EA/U+23E9 字符形批 2 iter-1g 退役——Icon 配「10s」文本 uiux §4.7） */}
      <div className="kb-media-bar">
        {kind === 'audio' && resumeAt !== null && (
          <button
            type="button"
            ref={resumeBtnRef}
            className="kb-media-resume"
            title={`从 ${formatMediaTime(resumeAt)} 继续播放`}
            onClick={handleResume}
          >
            从 {formatMediaTime(resumeAt)} 继续
          </button>
        )}
        {/* C110 批 2 治理站点：Icon rewind 16px sm 档配「10s」文本（原 U+23EA 字符形退役；title 不变） */}
        <button type="button" className="kb-media-jump btn-icon" title="快退 10 秒" onClick={() => handleJump(-JUMP_STEP_SECONDS)}>
          <Icon name="rewind" size="sm" />
          10s
        </button>
        <select className="kb-media-speed" title="播放倍速" value={speed} onChange={handleSpeedChange}>
          {MEDIA_SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        {/* C110 批 2 治理站点：Icon fast-forward 16px sm 档配「10s」文本（原 U+23E9 字符形退役；title 不变） */}
        <button type="button" className="kb-media-jump btn-icon" title="快进 10 秒" onClick={() => handleJump(JUMP_STEP_SECONDS)}>
          10s
          <Icon name="fast-forward" size="sm" />
        </button>
      </div>
    </div>
  );
}