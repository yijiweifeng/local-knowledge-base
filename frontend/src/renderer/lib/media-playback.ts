/**
 * 媒体播放增强纯函数（iter50-post5：提示续播/倍速/音量记忆/±10s 跳转；
 * 2027-01-02 播放器 v2 升级轮 +4：比例 seek / 缓冲比率 / 音量步进 / 百分比跳转——
 * 全自定义控制条消费面）：全部无副作用，MediaPlayer 组件与 store 接线消费；
 * 单测 media-playback.test.ts 逐条钉死边界。
 * - formatMediaTime：续播按钮「从 {mm:ss} 继续」文案单一来源；非有限/非正值回落 00:00；
 *   分钟位不封顶 60（长视频如实显示，如 3661s → 61:01）
 * - canResumeFrom：续播资格 = 距开头 >5s ∧ 距结尾 >5s（实现要点定稿严格不等式
 *   saved>5 ∧ saved<duration-5；边界值 =5 / =duration-5 均不合格——过近起止点不唠叨）；
 *   duration 非有限/≤0 或 saved 非有限 → 不合格（不显示提示，回落现状从头播零回归）
 * - mediaPositionKey：mediaPositions 持久化 key 归一化（trim / 反斜杠→正斜杠 / 剥前导 ./ 与 /
 *   / 折叠连续斜杠）——同一文件不同写法同 key（./media/x.mp4 ≡ media/x.mp4 ≡ media\videos\x.mp4）
 * - clampSeekTime：±10s 跳转目标 clamp 到 [0, duration]；duration 未知（非有限/≤0）→ 仅下限 clamp 0；
 *   target 非有限 → 0（防御口径）
 */

/** 续播提示距开头/结尾的最小间隔阈值（秒；用户裁定「距开头 ≥5s 且距结尾 ≥5s」的严格实现） */
export const MEDIA_RESUME_MIN_GAP_SECONDS = 5;

/** 播放倍速档（0.5×–2×；MediaPlayer select 选项单一来源） */
export const MEDIA_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/** 倍速档位类型（MEDIA_SPEEDS 值域） */
export type MediaSpeed = (typeof MEDIA_SPEEDS)[number];

/**
 * 秒 → mm:ss（续播文案「从 {mm:ss} 继续」消费）。
 * 非有限（NaN/±Infinity）与非正值一律按 0 处理；向下取整；分钟位不封顶（≥60 如实显示）。
 */
export function formatMediaTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mm = Math.floor(safe / 60);
  const ss = safe % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/**
 * 续播资格判定：上次位置 saved 距开头 >5s 且距结尾 >5s（严格不等式，边界值不合格）。
 * duration 缺失语义（非有限/≤0）→ 不合格（无时长依据不提示）；saved 非有限 → 不合格。
 */
export function canResumeFrom(saved: number, duration: number): boolean {
  if (!Number.isFinite(saved) || !Number.isFinite(duration)) return false;
  if (duration <= 0) return false;
  return saved > MEDIA_RESUME_MIN_GAP_SECONDS && saved < duration - MEDIA_RESUME_MIN_GAP_SECONDS;
}

/**
 * 媒体相对路径 → 位置记忆 key 归一化：trim、反斜杠→正斜杠、剥前导 `./` 与 `/`、折叠连续斜杠。
 * 口径与 toMediaUrl 的路径归一一致（Windows 反斜杠写法收敛同一 key）；大小写不折叠
 * （路径以笔记正文写法为准，同篇同写法稳定）。
 */
export function mediaPositionKey(relPath: string): string {
  return relPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.?\/+/, '')
    .replace(/\/{2,}/g, '/');
}

/**
 * seek 目标 clamp 到 [0, duration]（±10s 跳转防越界）。
 * duration 非有限/≤0（元数据未就绪/未知时长）→ 仅下限 clamp 0；target 非有限 → 0。
 */
export function clampSeekTime(target: number, duration: number): number {
  const t = Number.isFinite(target) ? target : 0;
  if (!Number.isFinite(duration) || duration <= 0) return Math.max(0, t);
  return Math.min(Math.max(t, 0), duration);
}

/** 比率 clamp（[0,1] 闭区间；非有限 → 0——v2 控制条比例面共用闸） */
function clampRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0;
  return Math.min(Math.max(ratio, 0), 1);
}

/**
 * 比例 → seek 目标时间（进度条拖拽/点击/悬停换算单一来源，v2 升级轮）：ratio 先 clamp [0,1]
 * 再乘 duration，经 clampSeekTime 双重防越界（同口径）；duration 未知（非有限/≤0）→ 乘积
 * 非有限或 0，clampSeekTime 防御回落 0（进度条此时 disabled，理论不达）。
 */
export function seekRatioToTime(ratio: number, duration: number): number {
  return clampSeekTime(clampRatio(ratio) * duration, duration);
}

/** TimeRanges 结构接口（HTMLTimeRanges 同构——组件直传 el.buffered，单测传同构字面量） */
export interface TimeRangesLike {
  readonly length: number;
  start(index: number): number;
  end(index: number): number;
}

/**
 * 缓冲比率（进度条缓冲指示，v2 升级轮）：取包含 currentTime 的 TimeRange 区间 end / duration
 * （clamp [0,1]）；无区间包含（seek 落在未缓冲洞）→ 0；duration 未知/非有限 → 0。
 */
export function bufferedRatio(ranges: TimeRangesLike, currentTime: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const t = Number.isFinite(currentTime) ? currentTime : 0;
  for (let i = 0; i < ranges.length; i++) {
    const s = ranges.start(i);
    const e = ranges.end(i);
    if (t >= s && t <= e) return clampRatio(e / duration);
  }
  return 0;
}

/**
 * 音量步进（↑/↓ 键与音量面共用，v2 升级轮）：current + delta clamp [0,1] 后四舍五入两位
 * （消 0.1+0.05 类浮点噪声——显示与持久化同取净值）；current/delta 非有限各自防御回落。
 */
export function stepVolume(current: number, delta: number): number {
  const base = Number.isFinite(current) ? current : 0;
  const d = Number.isFinite(delta) ? delta : 0;
  return Math.round(clampRatio(base + d) * 100) / 100;
}

/**
 * 百分比跳转目标（0-9 键 → duration × digit/10，v2 升级轮）：digit 非整数或越出 [0,9] → 0
 * （防御口径）；duration 未知/非正 → 0（无依据不跳）。
 */
export function percentTime(digit: number, duration: number): number {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9) return 0;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return clampSeekTime((digit / 10) * duration, duration);
}