/**
 * icon-paths-media.ts — C110 图标 path 常量表 · media 族（0.18.0 批 2 iter-1g 拆分落位）。
 *
 * 拆分依据 = system-design §6.3（icon-paths.ts 拆分预案——245 行现行逼近 250 预警线 +
 * 批 2 增 12 名必然超 300 行硬上限，iter-1g 执行）：本文件承载 media 族条目 = 批 2 迁移
 * 2 名 rewind/fast-forward（MediaPlayer ±10s 跳转，配「10s」文本——uiux §4.7 批 2 行；
 * 批 1 既有媒体名零——本文件为 media 族首承载；2027-01-02 播放器 v2 升级轮 +8 名
 * （play/pause/volume-2/volume-x/picture-in-picture/maximize/minimize/rotate-cw——
 * 用户裁定全自定义控制条；ICON_NAMES 治理名单同批 30→38 受控同步）。
 * 双许可归属全文（Tabler MIT / Lucide ISC）与 ICON_PATHS 聚合表/IconName 导出居
 * icon-paths.ts 聚合入口——消费者 import 路径零涟漪（Icon.tsx/组件 import 面不变）；
 * 每条目三行来源注释随条目迁移（许可披露不丢）；条目形态契约 = icon-paths.ts IconPathDef（d 纯 ASCII）。
 */

export const MEDIA_PATHS = {
  /** rewind：媒体快退 10 秒（MediaPlayer ±10s 跳转配「10s」文本 16px——原 U+23EA 字符形退役）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）rewind——main 分支仓库 path 常量提取
   *        （2026-12-24 抓取），代码级 vendoring 非 npm 依赖；Tabler 集 v3.61.0 无 rewind 形
   *        （实测 404），取 Lucide 原生名（uiux §4.7 批 2 行名单）
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'rewind': {
    d: [
      'M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18z',
      'M22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z'
    ]
  },
  /** fast-forward：媒体快进 10 秒（MediaPlayer ±10s 跳转配「10s」文本 16px——原 U+23E9 字符形退役）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）fast-forward——main 分支仓库 path 常量
   *        提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖；Tabler 集 v3.61.0 无
   *        fast-forward 形（实测 404），取 Lucide 原生名（uiux §4.7 批 2 行名单）
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'fast-forward': {
    d: [
      'M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z',
      'M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z'
    ]
  },
  /** play：播放（v2 控制条主播放键/中央浮层——2027-01-02 播放器 v2 升级轮，用户裁定全自定义控制条）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）play——lucide-static v1.98.0 SVG 抓取提取
   *        （2027-01-02 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定；源 SVG stroke-width 2 仅源参数，
   *  Icon 组件统一 1.5 渲染不受影响——仅取 d 数据） */
  'play': {
    d: [
      'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'
    ]
  },
  /** pause：暂停（v2 控制条播放键切换态；源 SVG 为双 rect——等价转圆角矩形 path d，rx=1 同参）
   *  来源：Lucide Icons（ISC License）pause——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        rect(x14 y3 w5 h18 rx1)/rect(x5 y3 w5 h18 rx1) → path 等价转换（d 纯 ASCII 契约）
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'pause': {
    d: [
      'M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z',
      'M6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z'
    ]
  },
  /** volume-2：音量开（v2 控制条静音切换键非静音态）
   *  来源：Lucide Icons（ISC License）volume-2——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'volume-2': {
    d: [
      'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
      'M16 9a5 5 0 0 1 0 6',
      'M19.364 18.364a9 9 0 0 0 0-12.728'
    ]
  },
  /** volume-x：静音（v2 控制条静音切换键静音态——与 volume-2 同形 speaker 体）
   *  来源：Lucide Icons（ISC License）volume-x——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'volume-x': {
    d: [
      'M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z',
      'm16.5 14.5 5-5',
      'm16.5 9.5 5 5'
    ]
  },
  /** picture-in-picture：画中画（v2 控制条 PiP 键；源 SVG 含 rect(x12 y14 w10 h7 rx1)——等价转 path）
   *  来源：Lucide Icons（ISC License）picture-in-picture——lucide-static v1.98.0 SVG 抓取提取（2027-01-02）
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'picture-in-picture': {
    d: [
      'M2 10h6V4',
      'm2 4 6 6',
      'M21 10V7a2 2 0 0 0-2-2h-7',
      'M3 14v2a2 2 0 0 0 2 2h3',
      'M13 14h8a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z'
    ]
  },
  /** maximize：全屏进入（v2 控制条全屏键非全屏态）
   *  来源：Lucide Icons（ISC License）maximize——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'maximize': {
    d: [
      'M8 3H5a2 2 0 0 0-2 2v3',
      'M21 8V5a2 2 0 0 0-2-2h-3',
      'M3 16v3a2 2 0 0 0 2 2h3',
      'M16 21h3a2 2 0 0 0 2-2v-3'
    ]
  },
  /** minimize：全屏退出（v2 控制条全屏键全屏态）
   *  来源：Lucide Icons（ISC License）minimize——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'minimize': {
    d: [
      'M8 3v3a2 2 0 0 1-2 2H3',
      'M21 8h-3a2 2 0 0 1-2-2V3',
      'M3 16h3a2 2 0 0 1 2 2v3',
      'M16 21v-3a2 2 0 0 1 2-2h3'
    ]
  },
  /** rotate-cw：重试（v2 错误面板重试键——rotate 语义复用为刷新重试）
   *  来源：Lucide Icons（ISC License）rotate-cw——lucide-static v1.98.0 SVG 抓取提取（2027-01-02），
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'rotate-cw': {
    d: [
      'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8',
      'M21 3v5h-5'
    ]
  }
} as const;