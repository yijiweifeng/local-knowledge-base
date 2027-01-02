/**
 * MediaPlayer：媒体播放组件（v2 自定义控制条——2027-01-02 播放器 UI 升级轮）。
 * 用户裁定：全自定义控制条替换原生 controls（推翻 iter50-post5「原生 controls 保留」旧红线——
 * 旧红线为当时裁定，本轮用户明示升级至主流标准集）；零新增依赖纪律 → 全手写。
 *
 * 主流标准集（全手写）：
 * - 自定义控制条：播放/暂停（中央浮层 + 控制条双入口）/ ±10s 跳转（旧红线保留）/ 时间显示
 *   （当前/总时长 mm:ss）/ 自定义进度条（缓冲指示 + 已播填充 + 拖拽 seek + 悬停时间提示 +
 *   role=slider 键盘可达）/ 音量（静音切换 + range 滑条）/ 倍速六档 select（旧红线保留）/
 *   画中画（特性检测，不支持隐藏）/ 全屏（容器 requestFullscreen，仅视频）
 * - 交互：单击媒体面切换播放（双击守卫 220ms）/ 双击全屏 / 播放中指针静止自动隐藏控制条
 *   （~2.5s，暂停恒显）/ 加载 spinner（waiting）/ 错误面板（error → 中文文案 + 重试）
 * - 键盘快捷键（作用域 = 指针悬停或焦点所在实例——同篇多播放器不互扰；输入框/编辑器不拦截，
 *   按钮/select 原生激活不劫持）：空格/k 播放暂停、←/→ ±10s（与按钮步进一致）、↑/↓ 音量 ±5%、
 *   m 静音、f 全屏、0-9 百分比跳转
 *
 * 旧红线逐字保留：进度缓存全链路（timeupdate 节流 ≈1s / pause·卸载 flush / ended 置 0 /
 * ±10s 与续播点击即时回写；用户裁定常量 1000/500ms/10s）/ 提示式续播（非自动，「从 {mm:ss}
 * 继续」逐字，canResumeFrom 资格单一来源）/ 倍速六档 MEDIA_SPEEDS 单一来源 / store.getSnapshot()
 * 读取模式（高频写切片不订阅）/ ViewerEditor 四路接线零改动 / Rust 侧零改动。
 * 音频形态：同控制条（无中央浮层/全屏/画中画/媒体面点击），条静态居下（复用 .kb-media-bar 旧观感）。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { recordMediaPosition, recordMediaVolume, store } from '../state/store';
import {
  MEDIA_SPEEDS,
  bufferedRatio,
  canResumeFrom,
  clampSeekTime,
  formatMediaTime,
  mediaPositionKey,
  percentTime,
  seekRatioToTime,
  stepVolume,
  type MediaSpeed
} from '../lib/media-playback';
import { Icon } from './Icon';

/** timeupdate 位置回写节流窗（≈1s——用户裁定口径；pause/卸载 flush 不受节流） */
const POSITION_WRITE_THROTTLE_MS = 1000;
/** volumechange 音量回写节流窗（音量拖动高频；store 动作同值判定二次去重） */
const VOLUME_WRITE_THROTTLE_MS = 500;
/** ±10s 跳转步进（秒——用户裁定「快退 10 秒 / 快进 10 秒」；←/→ 键同步进） */
const JUMP_STEP_SECONDS = 10;
/** 自动隐藏延迟（播放中指针静止该时长后隐藏控制条+光标；暂停恒显） */
const AUTO_HIDE_DELAY_MS = 2500;
/** 音量键步进（↑/↓；0.05 = 5%） */
const VOLUME_KEY_STEP = 0.05;
/** 媒体面单击切换播放的延迟窗（双击全屏守卫——detail>1 的点击让位 dblclick） */
const SURFACE_CLICK_DELAY_MS = 220;

/** 媒体错误码 → 中文文案（MEDIA_ERR_* 1-4；未知码回落通用文案） */
const MEDIA_ERROR_TEXT: Record<number, string> = {
  1: '播放已中止',
  2: '网络错误——媒体加载中断',
  3: '解码失败——文件损坏或编码不支持',
  4: '媒体源不可用——文件缺失或格式不支持'
};

export interface MediaPlayerProps {
  /** kbmedia:// 可播放 URL（toMediaUrl 归一化产物） */
  src: string;
  /** 正文原始相对路径（key 归一化来源——./media/x.mp4 与 media/x.mp4 收敛同 key） */
  relPath: string;
  /** 媒体种类：video=视频（控制条浮于媒体上）/ audio=音乐（控制条静态居下） */
  kind: 'video' | 'audio';
}

export function MediaPlayer({ src, relPath, kind }: MediaPlayerProps): JSX.Element {
  /** 媒体元素引用（video/audio 共用 HTMLMediaElement 基类——duration/currentTime/volume/playbackRate） */
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const setMediaRef = (el: HTMLMediaElement | null): void => {
    mediaRef.current = el;
  };
  /** 容器引用（全屏请求面 + 快捷键作用域闸 :hover/contains 判定） */
  const containerRef = useRef<HTMLDivElement | null>(null);
  /** 进度条轨道引用（clientX → 时间比率换算基准） */
  const progressRef = useRef<HTMLDivElement | null>(null);
  /** 续播按钮引用（文档 pointerdown 守卫：按钮内点击走 onClick，按钮外任意处 = 忽略路径隐藏提示） */
  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);

  /** 续播位置（null = 不显示提示——无记录/资格不合格/已被消费） */
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  /** 播放倍速（默认 1×；组件会话态——不落盘） */
  const [speed, setSpeed] = useState<MediaSpeed>(1);
  /** 播放态（中央浮层/控制条图标/自动隐藏共用） */
  const [playing, setPlaying] = useState(false);
  /** 当前时间/总时长/缓冲比率（自定义进度条显示面——timeupdate 驱动） */
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  /** 音量显示面（volumechange 同步；静音独立旗标） */
  const [volumeState, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  /** 控制条可见性（自动隐藏面——播放中指针静止隐藏；暂停恒显由渲染态兜底） */
  const [controlsVisible, setControlsVisible] = useState(true);
  /** 进度条悬停时间提示（null = 不显示） */
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  /** 拖拽 seek 会话（scrubTime = 拖拽预览时间；提交时写元素 + 即时回写） */
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  /** 全屏态（fullscreenchange 同步——图标切换 minimize/maximize） */
  const [fullscreen, setFullscreen] = useState(false);
  /** 加载态（waiting 起 / playing·canplay 止）与错误文案（error 起 / 重试清） */
  const [waiting, setWaiting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  /** 节流时间戳（0 初值 = 首次事件立即写，随后进窗） */
  const lastPosWriteRef = useRef(0);
  const lastVolWriteRef = useRef(0);
  /** ended 旗标（pause 紧随 ended 时防御 duration 覆写清零值） */
  const endedRef = useRef(false);
  /** 自动隐藏/双击守卫定时器（卸载清理） */
  const hideTimerRef = useRef<number | null>(null);
  const clickTimerRef = useRef<number | null>(null);

  /** 位置记忆 key（relPath 归一化——同文件不同写法同 key，媒体实例间零串扰） */
  const key = useMemo(() => mediaPositionKey(relPath), [relPath]);
  const promptVisible = resumeAt !== null;
  /** 画中画支持检测（WebView2/Chromium pictureInPictureEnabled；不支持则隐藏按钮） */
  const pipSupported =
    kind === 'video' && typeof document !== 'undefined' && document.pictureInPictureEnabled === true;

  // 文档级 pointerdown 守卫（提示可见期挂捕获监听）：按钮外任意点击 = 忽略路径 → 隐藏提示
  //（媒体从头播——未 seek 天然在 0；控制条播放键点击经此 + play 事件双路隐藏）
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

  // 定时器卸载清理（自动隐藏 + 单击切换守卫）
  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (clickTimerRef.current !== null) window.clearTimeout(clickTimerRef.current);
    };
  }, []);

  // 全屏态同步（容器级 fullscreenchange——F 键/双击/按钮三入口共用单一来源）
  useEffect(() => {
    const onFullscreenChange = (): void => {
      setFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  /** 自动隐藏调度（播放中指针静止后隐藏；暂停态渲染兜底恒显——timer 误触无害） */
  const scheduleHide = (): void => {
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      setControlsVisible(false);
    }, AUTO_HIDE_DELAY_MS);
  };

  /** 控制条显形 + 重新计时（指针移动/任意已处理按键/播放开始共用） */
  const showControls = (): void => {
    setControlsVisible(true);
    scheduleHide();
  };

  /** loadedmetadata：音量恢复 + 倍速施加 + 续播资格判定（快照一次性读取——不订阅高频切片） */
  const handleLoadedMetadata = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    // 音量恢复（老 prefs 缺键 → 服务端 normalize 补 1 = 默认音量现状零回归）
    el.volume = Math.min(Math.max(store.getSnapshot().mediaVolume, 0), 1);
    // 倍速施加（默认 1×；会话态——重挂载回 1× 现状口径）
    el.playbackRate = speed;
    setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    setVolumeState(el.volume);
    setMuted(el.muted);
    // 续播资格判定：saved>5 ∧ saved<duration-5（严格不等式单一来源 canResumeFrom）；
    // 无记录/不合格/时长未知 → null 不显示提示（回落现状从头播零回归）
    const saved = store.getSnapshot().mediaPositions[key];
    setResumeAt(saved !== undefined && canResumeFrom(saved, el.duration) ? saved : null);
    setErrorText(null);
  };

  /** timeupdate：显示面（当前时间/缓冲比率）+ 节流位置回写（≈1s；首事件立即写） */
  const handleTimeUpdate = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    setCurrentTime(el.currentTime);
    setBuffered(bufferedRatio(el.buffered, el.currentTime, el.duration));
    const now = Date.now();
    if (now - lastPosWriteRef.current < POSITION_WRITE_THROTTLE_MS) return;
    lastPosWriteRef.current = now;
    recordMediaPosition(key, el.currentTime);
  };

  /** pause 即时 flush（暂停 = 用户离开播放态的位置定格；ended 紧随 pause 场景经旗标跳过） */
  const handlePause = (): void => {
    setPlaying(false);
    setControlsVisible(true);
    if (endedRef.current) return;
    const el = mediaRef.current;
    if (el === null) return;
    lastPosWriteRef.current = Date.now();
    recordMediaPosition(key, el.currentTime);
  };

  /** ended 清零位置（下次从头——用户裁定「清该 key 或置 0」取置 0；资格判定 >5s 天然排除） */
  const handleEnded = (): void => {
    setPlaying(false);
    setControlsVisible(true);
    endedRef.current = true;
    recordMediaPosition(key, 0);
  };

  /** play：忽略路径隐藏提示（媒体未 seek 天然从头播）+ 清 ended 旗标（重播语义）+ 自动隐藏起计时 */
  const handlePlay = (): void => {
    setPlaying(true);
    endedRef.current = false;
    setResumeAt(null);
    showControls();
  };

  /** volumechange 节流回写（恢复回显经 store 动作同值判定去重——不回写不落盘）+ 显示面同步 */
  const handleVolumeChange = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    setVolumeState(el.volume);
    setMuted(el.muted);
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

  /** 播放/暂停切换（控制条键/中央浮层/媒体面单击/空格键四入口共用） */
  const togglePlay = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };

  /** 音量步进（↑/↓ 键；静音态步进同时解除静音——主流口径） */
  const changeVolume = (delta: number): void => {
    const el = mediaRef.current;
    if (el === null) return;
    el.volume = stepVolume(el.volume, delta);
    el.muted = false;
  };

  /** 全屏切换（容器级——视频充满视口，控制条浮层随容器；UA backdrop 承接黑底零 CSS 面） */
  const toggleFullscreen = (): void => {
    if (document.fullscreenElement !== null) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void containerRef.current?.requestFullscreen().catch(() => undefined);
    }
  };

  /** 画中画切换（仅视频；特性不支持时按钮不渲染——此函数理论不达） */
  const togglePip = (): void => {
    const el = mediaRef.current;
    if (!(el instanceof HTMLVideoElement)) return;
    if (document.pictureInPictureElement !== null) {
      void document.exitPictureInPicture().catch(() => undefined);
    } else {
      void el.requestPictureInPicture().catch(() => undefined);
    }
  };

  /** 静音切换（控制条音量键） */
  const handleMuteToggle = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    el.muted = !el.muted;
  };

  /** 音量滑条（range 输入即设；拖动经 volumechange 节流回写持久化） */
  const handleVolumeInput = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const el = mediaRef.current;
    if (el === null) return;
    el.volume = Number(e.target.value);
    el.muted = false;
  };

  /** 错误重试（load 重走媒体管线；等待态起 + 错误文案清） */
  const handleRetry = (): void => {
    const el = mediaRef.current;
    if (el === null) return;
    setErrorText(null);
    setWaiting(true);
    el.load();
  };

  /** 媒体面单击（视频）：延迟切换播放——双击全屏守卫（detail>1 让位；dblclick 清定时器） */
  const handleSurfaceClick = (e: React.MouseEvent): void => {
    if (e.detail > 1) return;
    if (clickTimerRef.current !== null) window.clearTimeout(clickTimerRef.current);
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      togglePlay();
    }, SURFACE_CLICK_DELAY_MS);
  };

  /** 媒体面双击（视频）：全屏切换（清单击待决定时器防双动作） */
  const handleSurfaceDoubleClick = (): void => {
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    if (kind === 'video') toggleFullscreen();
  };

  /** clientX → [0,1] 比率（轨道 rect 基准；宽 0 防御 → 0） */
  const ratioFromClientX = (clientX: number): number => {
    const track = progressRef.current;
    if (track === null) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
  };

  /** 进度条指针按下：捕获指针起拖拽会话（预览时间随 move 更新；up 提交 seek + 即时回写） */
  const handleProgressPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (duration <= 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const t = seekRatioToTime(ratioFromClientX(e.clientX), duration);
    setScrubbing(true);
    setScrubTime(t);
    setHoverTime(t);
    showControls();
  };

  /** 进度条指针移动：拖拽中更新预览 / 悬停更新时间提示 */
  const handleProgressPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (duration <= 0) return;
    const t = seekRatioToTime(ratioFromClientX(e.clientX), duration);
    if (scrubbing) setScrubTime(t);
    else setHoverTime(t);
  };

  /** 进度条指针抬起：提交 seek（clamp 单一来源 seekRatioToTime）+ 即时回写（用户驱动单动作） */
  const handleProgressPointerUp = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!scrubbing) return;
    setScrubbing(false);
    setHoverTime(null);
    const el = mediaRef.current;
    if (el === null || duration <= 0) return;
    const t = seekRatioToTime(ratioFromClientX(e.clientX), duration);
    el.currentTime = t;
    lastPosWriteRef.current = Date.now();
    recordMediaPosition(key, t);
    setCurrentTime(t);
  };

  /** 键盘快捷键（文档级监听 + 实例作用域闸：指针悬停或焦点在容器内——同篇多播放器不互扰；
      输入框/编辑器不拦截，按钮/select 的原生空格/回车激活不劫持，range 方向键让位原生） */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const container = containerRef.current;
      if (container === null) return;
      const active = container.matches(':hover') || container.contains(document.activeElement);
      if (!active) return;
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
        if ((e.key === ' ' || e.key === 'Enter') && (tag === 'BUTTON' || tag === 'SELECT' || tag === 'A')) return;
      }
      const el = mediaRef.current;
      if (el === null) return;
      const handled = (fn: () => void): void => {
        e.preventDefault();
        fn();
        showControls();
      };
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          handled(() => {
            if (el.paused) void el.play().catch(() => undefined);
            else el.pause();
          });
          break;
        case 'ArrowLeft':
          handled(() => handleJump(-JUMP_STEP_SECONDS));
          break;
        case 'ArrowRight':
          handled(() => handleJump(JUMP_STEP_SECONDS));
          break;
        case 'ArrowUp':
          handled(() => changeVolume(VOLUME_KEY_STEP));
          break;
        case 'ArrowDown':
          handled(() => changeVolume(-VOLUME_KEY_STEP));
          break;
        case 'm':
        case 'M':
          handled(() => {
            el.muted = !el.muted;
          });
          break;
        case 'f':
        case 'F':
          if (kind === 'video') handled(() => toggleFullscreen());
          break;
        default:
          if (/^[0-9]$/.test(e.key)) {
            handled(() => {
              const t = percentTime(Number(e.key), el.duration);
              el.currentTime = t;
              lastPosWriteRef.current = Date.now();
              recordMediaPosition(key, t);
              setCurrentTime(t);
            });
          }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 处理器仅触 ref/setState/稳定 memo（key），stale 闭包行为等价
  }, [kind, key]);

  const mediaEvents = {
    onLoadedMetadata: handleLoadedMetadata,
    onTimeUpdate: handleTimeUpdate,
    onPause: handlePause,
    onEnded: handleEnded,
    onPlay: handlePlay,
    onVolumeChange: handleVolumeChange,
    onDurationChange: () => {
      const el = mediaRef.current;
      if (el !== null) setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    },
    onWaiting: () => setWaiting(true),
    onPlaying: () => setWaiting(false),
    onCanPlay: () => setWaiting(false),
    onError: () => {
      const el = mediaRef.current;
      setWaiting(false);
      setPlaying(false);
      setErrorText(MEDIA_ERROR_TEXT[el?.error?.code ?? 0] ?? '播放失败');
    }
  };

  /** 显示面派生：拖拽中显示预览时间；已播比率/控制条隐藏态（仅视频浮层形态参与自动隐藏） */
  const displayTime = scrubbing ? scrubTime : currentTime;
  const playedRatio = duration > 0 ? Math.min(Math.max(displayTime / duration, 0), 1) : 0;
  const barHidden = kind === 'video' && playing && !controlsVisible;

  return (
    <div
      ref={containerRef}
      className={`kb-media kb-player${kind === 'video' ? ' kb-player--video' : ' kb-player--audio'}${barHidden ? ' kb-player--idle' : ''}${fullscreen ? ' kb-player--fullscreen' : ''}`}
      onMouseMove={kind === 'video' ? showControls : undefined}
      onMouseLeave={
        kind === 'video'
          ? () => {
              if (playing) scheduleHide();
            }
          : undefined
      }
    >
      {kind === 'video' ? (
        <video
          ref={setMediaRef}
          src={src}
          preload="metadata"
          onClick={handleSurfaceClick}
          onDoubleClick={handleSurfaceDoubleClick}
          {...mediaEvents}
        />
      ) : (
        <audio ref={setMediaRef} src={src} preload="metadata" {...mediaEvents} />
      )}
      {/* 续播提示（视频）：浮于媒体中央（pointer-events 容器穿透——仅按钮可点，见 global.css）——旧红线逐字保留 */}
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
      {/* 中央播放浮层（视频暂停态；错误面板/续播提示优先互斥——同屏单浮层） */}
      {kind === 'video' && !playing && resumeAt === null && errorText === null && (
        <button type="button" className="kb-player-center" title="播放" onClick={togglePlay}>
          <Icon name="play" size="lg" />
        </button>
      )}
      {/* 加载 spinner（waiting 起 / playing·canplay 止；错误态让位错误面板） */}
      {waiting && errorText === null && <div className="kb-player-spinner" aria-hidden="true" />}
      {/* 错误面板（error → 中文文案 + 重试） */}
      {errorText !== null && (
        <div className="kb-player-error" role="alert">
          <span>{errorText}</span>
          <button type="button" className="kb-media-jump" title="重试播放" onClick={handleRetry}>
            <Icon name="rotate-cw" size="sm" />
            重试
          </button>
        </div>
      )}
      {/* 控制条（视频 = 浮层自动隐藏 / 音频 = 静态居下）：播放暂停 + ±10s + 时间 + 进度条 + 音量 + 倍速 + PiP + 全屏 */}
      <div className={`kb-media-bar kb-player-controls${kind === 'video' ? ' kb-player-controls--overlay' : ''}`}>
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
        <button
          type="button"
          className="kb-player-btn"
          title={playing ? '暂停' : '播放'}
          onClick={togglePlay}
        >
          <Icon name={playing ? 'pause' : 'play'} size="md" />
        </button>
        {/* C110 批 2 治理站点：Icon rewind 16px sm 档配「10s」文本（title 不变——旧红线保留） */}
        <button type="button" className="kb-media-jump btn-icon" title="快退 10 秒" onClick={() => handleJump(-JUMP_STEP_SECONDS)}>
          <Icon name="rewind" size="sm" />
          10s
        </button>
        <span className="kb-player-time">
          {formatMediaTime(displayTime)} / {formatMediaTime(duration)}
        </span>
        {/* 自定义进度条：缓冲指示 + 已播填充 + 拖拽 seek + 悬停时间提示（role=slider 键盘可达） */}
        <div
          className="kb-player-progress"
          role="slider"
          aria-label="播放进度"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(displayTime)}
          aria-valuetext={formatMediaTime(displayTime)}
          tabIndex={0}
          onPointerDown={handleProgressPointerDown}
          onPointerMove={handleProgressPointerMove}
          onPointerUp={handleProgressPointerUp}
          onPointerLeave={() => {
            if (!scrubbing) setHoverTime(null);
          }}
        >
          <div className="kb-player-progress-track" ref={progressRef}>
            <div className="kb-player-progress-buffered" style={{ width: `${buffered * 100}%` }} />
            <div className="kb-player-progress-played" style={{ width: `${playedRatio * 100}%` }} />
            <div className="kb-player-progress-thumb" style={{ left: `${playedRatio * 100}%` }} />
          </div>
          {hoverTime !== null && duration > 0 && (
            <div className="kb-player-progress-tip" style={{ left: `${(hoverTime / duration) * 100}%` }}>
              {formatMediaTime(hoverTime)}
            </div>
          )}
        </div>
        {/* C110 批 2 治理站点：Icon fast-forward 16px sm 档配「10s」文本（title 不变——旧红线保留） */}
        <button type="button" className="kb-media-jump btn-icon" title="快进 10 秒" onClick={() => handleJump(JUMP_STEP_SECONDS)}>
          10s
          <Icon name="fast-forward" size="sm" />
        </button>
        <div className="kb-player-volume">
          <button
            type="button"
            className="kb-player-btn"
            title={muted || volumeState === 0 ? '取消静音' : '静音'}
            onClick={handleMuteToggle}
          >
            <Icon name={muted || volumeState === 0 ? 'volume-x' : 'volume-2'} size="md" />
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volumeState}
            onChange={handleVolumeInput}
            title="音量"
            aria-label="音量"
          />
        </div>
        <select className="kb-media-speed" title="播放倍速" value={speed} onChange={handleSpeedChange}>
          {MEDIA_SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        {pipSupported && (
          <button type="button" className="kb-player-btn" title="画中画" onClick={togglePip}>
            <Icon name="picture-in-picture" size="md" />
          </button>
        )}
        {kind === 'video' && (
          <button
            type="button"
            className="kb-player-btn"
            title={fullscreen ? '退出全屏' : '全屏'}
            onClick={toggleFullscreen}
          >
            <Icon name={fullscreen ? 'minimize' : 'maximize'} size="md" />
          </button>
        )}
      </div>
    </div>
  );
}