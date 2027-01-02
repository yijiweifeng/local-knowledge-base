/**
 * 媒体播放增强纯函数单测（iter50-post5）：formatMediaTime / canResumeFrom /
 * mediaPositionKey / clampSeekTime 边界逐条钉死——续播资格严格不等式（=5 / =duration-5
 * 边界不合格）、mm:ss 格式化（零值/取整/跨小时/防御回落）、key 归一化（./ 前缀/反斜杠/
 * 连续斜杠收敛同 key）、clamp（越界/未知时长/非有限目标）。
 */
import { describe, it, expect } from 'vitest';
import {
  MEDIA_RESUME_MIN_GAP_SECONDS,
  MEDIA_SPEEDS,
  bufferedRatio,
  clampSeekTime,
  canResumeFrom,
  formatMediaTime,
  mediaPositionKey,
  percentTime,
  seekRatioToTime,
  stepVolume
} from '../media-playback';

describe('formatMediaTime（mm:ss 续播文案格式化）', () => {
  it('零与个位秒：00:00 / 00:05 / 00:09（分钟两位补零）', () => {
    expect(formatMediaTime(0)).toBe('00:00');
    expect(formatMediaTime(5)).toBe('00:05');
    expect(formatMediaTime(9)).toBe('00:09');
  });

  it('整分与分秒界：60 → 01:00；59.9 向下取整 → 00:59；3599 → 59:59', () => {
    expect(formatMediaTime(60)).toBe('01:00');
    expect(formatMediaTime(59.9)).toBe('00:59');
    expect(formatMediaTime(3599.99)).toBe('59:59');
  });

  it('跨小时不封顶：3661 → 61:01（长视频如实显示，mm 可超 60）', () => {
    expect(formatMediaTime(3661)).toBe('61:01');
    expect(formatMediaTime(7325)).toBe('122:05');
  });

  it('防御回落：负值/NaN/±Infinity → 00:00（非有限与非正一律按 0）', () => {
    expect(formatMediaTime(-3)).toBe('00:00');
    expect(formatMediaTime(Number.NaN)).toBe('00:00');
    expect(formatMediaTime(Number.POSITIVE_INFINITY)).toBe('00:00');
    expect(formatMediaTime(Number.NEGATIVE_INFINITY)).toBe('00:00');
  });
});

describe('canResumeFrom（续播资格：saved>5 ∧ saved<duration-5 严格不等式）', () => {
  it('中间位置合格：duration=100 时 saved=50 → true（距两端均 >5s）', () => {
    expect(canResumeFrom(50, 100)).toBe(true);
  });

  it('下边界不合格：saved=5（=阈值）→ false；saved=6（>5）→ true（严格不等式钉死）', () => {
    expect(canResumeFrom(5, 100)).toBe(false);
    expect(canResumeFrom(6, 100)).toBe(true);
  });

  it('上边界不合格：duration=100 时 saved=95（=duration-5）→ false；saved=94 → true', () => {
    expect(canResumeFrom(95, 100)).toBe(false);
    expect(canResumeFrom(94, 100)).toBe(true);
  });

  it('阈值常量定稿 5 秒（距开头/距结尾最小间隔）', () => {
    expect(MEDIA_RESUME_MIN_GAP_SECONDS).toBe(5);
  });

  it('时长未知/非法一律不合格：duration=0/负值/NaN/Infinity → false（无依据不提示，回落现状）', () => {
    expect(canResumeFrom(50, 0)).toBe(false);
    expect(canResumeFrom(50, -10)).toBe(false);
    expect(canResumeFrom(50, Number.NaN)).toBe(false);
    expect(canResumeFrom(50, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('saved 非有限一律不合格：NaN/±Infinity → false', () => {
    expect(canResumeFrom(Number.NaN, 100)).toBe(false);
    expect(canResumeFrom(Number.POSITIVE_INFINITY, 100)).toBe(false);
    expect(canResumeFrom(Number.NEGATIVE_INFINITY, 100)).toBe(false);
  });

  it('负位置不合格（脏数据防御）：saved=-1 → false', () => {
    expect(canResumeFrom(-1, 100)).toBe(false);
  });

  it('短视频两端挤压：duration=10 合格域 (5,5) 为空集——任意 saved 均不合格', () => {
    expect(canResumeFrom(5.5, 10)).toBe(false); // 需 <5 且 >5：空集
    expect(canResumeFrom(5, 10)).toBe(false);
    expect(canResumeFrom(7, 10)).toBe(false); // 7 > 10-5=5 → 不合格
  });

  it('窄合格域：duration=11 合格域 (5,6)——saved=5.5 合格、6（=duration-5）不合格', () => {
    expect(canResumeFrom(5.5, 11)).toBe(true);
    expect(canResumeFrom(6, 11)).toBe(false);
  });
});

describe('mediaPositionKey（位置记忆 key 归一化）', () => {
  it('标准相对路径原样：media/videos/x.mp4 → 同值', () => {
    expect(mediaPositionKey('media/videos/x.mp4')).toBe('media/videos/x.mp4');
  });

  it('./ 前缀收敛：./media/videos/x.mp4 与 .//media/videos/x.mp4 → media/videos/x.mp4（同文件同 key）', () => {
    expect(mediaPositionKey('./media/videos/x.mp4')).toBe('media/videos/x.mp4');
    expect(mediaPositionKey('.//media/videos/x.mp4')).toBe('media/videos/x.mp4');
  });

  it('Windows 反斜杠收敛：media\\videos\\x.mp4 → media/videos/x.mp4（与 toMediaUrl 口径一致）', () => {
    expect(mediaPositionKey('media\\videos\\x.mp4')).toBe('media/videos/x.mp4');
  });

  it('连续斜杠折叠 + 首尾空白剥离：media//videos///x.mp4（含空格包裹）→ media/videos/x.mp4', () => {
    expect(mediaPositionKey('  media//videos///x.mp4  ')).toBe('media/videos/x.mp4');
  });

  it('前导 / 剥除（防御口径——isMediaSrc 闸门后理论不现）：/media/x.mp4 → media/x.mp4', () => {
    expect(mediaPositionKey('/media/x.mp4')).toBe('media/x.mp4');
  });

  it('大小写不折叠（路径以正文写法为准）：Media/X.MP4 原样保留', () => {
    expect(mediaPositionKey('Media/X.MP4')).toBe('Media/X.MP4');
  });
});

describe('clampSeekTime（±10s 跳转目标 clamp [0, duration]）', () => {
  it('区间内原样：clamp(50, 100) → 50', () => {
    expect(clampSeekTime(50, 100)).toBe(50);
  });

  it('上越界压 duration：clamp(150, 100) → 100（快进 10s 越尾贴尾）', () => {
    expect(clampSeekTime(150, 100)).toBe(100);
  });

  it('下越界压 0：clamp(-5, 100) → 0（快退 10s 越头贴头）', () => {
    expect(clampSeekTime(-5, 100)).toBe(0);
  });

  it('duration 未知（NaN/0/负值）→ 仅下限 clamp：clamp(50, NaN) → 50；clamp(-3, 0) → 0', () => {
    expect(clampSeekTime(50, Number.NaN)).toBe(50);
    expect(clampSeekTime(50, 0)).toBe(50);
    expect(clampSeekTime(-3, 0)).toBe(0);
    expect(clampSeekTime(-3, Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('target 非有限 → 0（防御口径）：clamp(NaN, 100) → 0；clamp(Infinity, 100) → 0', () => {
    expect(clampSeekTime(Number.NaN, 100)).toBe(0);
    expect(clampSeekTime(Number.POSITIVE_INFINITY, 100)).toBe(0);
  });
});

describe('MEDIA_SPEEDS（倍速档单一来源）', () => {
  it('六档定稿 0.5/0.75/1/1.25/1.5/2（升序；用户裁定 0.5×–2× 范围）', () => {
    expect(MEDIA_SPEEDS).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
  });
});

describe('seekRatioToTime（进度条比例 → seek 目标，v2 升级轮）', () => {
  it('中点精确：ratio=0.5, duration=100 → 50', () => {
    expect(seekRatioToTime(0.5, 100)).toBe(50);
  });

  it('边界闭区间：ratio=0 → 0；ratio=1, duration=200 → 200', () => {
    expect(seekRatioToTime(0, 200)).toBe(0);
    expect(seekRatioToTime(1, 200)).toBe(200);
  });

  it('越界比率 clamp：1.5 → 贴尾；-0.2 → 贴头（clampRatio 闸同口径）', () => {
    expect(seekRatioToTime(1.5, 100)).toBe(100);
    expect(seekRatioToTime(-0.2, 100)).toBe(0);
  });

  it('防御回落：duration NaN → 0；ratio NaN → 0（clampSeekTime 防御口径一致）', () => {
    expect(seekRatioToTime(0.5, Number.NaN)).toBe(0);
    expect(seekRatioToTime(Number.NaN, 100)).toBe(0);
  });
});

describe('bufferedRatio（进度条缓冲指示，v2 升级轮）', () => {
  const ranges = (list: [number, number][]) => ({
    length: list.length,
    start: (i: number) => list[i][0],
    end: (i: number) => list[i][1]
  });

  it('包含当前位置：单区间 [0,60]，current=30，duration=120 → 0.5', () => {
    expect(bufferedRatio(ranges([[0, 60]]), 30, 120)).toBe(0.5);
  });

  it('多区间取包含者：[0,10]/[40,80]，current=50，duration=100 → 0.8', () => {
    expect(bufferedRatio(ranges([[0, 10], [40, 80]]), 50, 100)).toBe(0.8);
  });

  it('无区间包含（seek 落未缓冲洞）→ 0', () => {
    expect(bufferedRatio(ranges([[0, 10]]), 50, 100)).toBe(0);
  });

  it('区间尾超 duration clamp 到 1：[0,150]，current=10，duration=100 → 1', () => {
    expect(bufferedRatio(ranges([[0, 150]]), 10, 100)).toBe(1);
  });

  it('duration 未知 / 空区间 → 0：duration=0 → 0；length=0 → 0', () => {
    expect(bufferedRatio(ranges([[0, 60]]), 30, 0)).toBe(0);
    expect(bufferedRatio(ranges([]), 30, 100)).toBe(0);
  });
});

describe('stepVolume（音量步进，v2 升级轮）', () => {
  it('常规步进：0.5+0.05 → 0.55；0.5-0.05 → 0.45', () => {
    expect(stepVolume(0.5, 0.05)).toBe(0.55);
    expect(stepVolume(0.5, -0.05)).toBe(0.45);
  });

  it('浮点噪声消除：0.1+0.05 → 0.15（非 0.15000000000000002）', () => {
    expect(stepVolume(0.1, 0.05)).toBe(0.15);
  });

  it('两端 clamp：0.98+0.05 → 1；0.02-0.05 → 0', () => {
    expect(stepVolume(0.98, 0.05)).toBe(1);
    expect(stepVolume(0.02, -0.05)).toBe(0);
  });

  it('防御回落：current NaN 取 delta；delta NaN 取 current；双 NaN → 0', () => {
    expect(stepVolume(Number.NaN, 0.2)).toBe(0.2);
    expect(stepVolume(0.3, Number.NaN)).toBe(0.3);
    expect(stepVolume(Number.NaN, Number.NaN)).toBe(0);
  });
});

describe('percentTime（0-9 键百分比跳转，v2 升级轮）', () => {
  it('常规：digit=5, duration=100 → 50；digit=0 → 0；digit=9, duration=200 → 180', () => {
    expect(percentTime(5, 100)).toBe(50);
    expect(percentTime(0, 100)).toBe(0);
    expect(percentTime(9, 200)).toBe(180);
  });

  it('非法 digit → 0：10 / -1 / 2.5（非整数）均防御回落', () => {
    expect(percentTime(10, 100)).toBe(0);
    expect(percentTime(-1, 100)).toBe(0);
    expect(percentTime(2.5, 100)).toBe(0);
  });

  it('duration 未知 → 0：NaN / 0 / 负值均不跳', () => {
    expect(percentTime(5, Number.NaN)).toBe(0);
    expect(percentTime(5, 0)).toBe(0);
    expect(percentTime(5, -10)).toBe(0);
  });
});