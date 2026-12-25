/**
 * icon-paths-media.ts — C110 图标 path 常量表 · media 族（0.18.0 批 2 iter-1g 拆分落位）。
 *
 * 拆分依据 = system-design §6.3（icon-paths.ts 拆分预案——245 行现行逼近 250 预警线 +
 * 批 2 增 12 名必然超 300 行硬上限，iter-1g 执行）：本文件承载 media 族条目 = 批 2 迁移
 * 2 名 rewind/fast-forward（MediaPlayer ±10s 跳转，配「10s」文本——uiux §4.7 批 2 行；
 * 批 1 既有媒体名零——本文件为 media 族首承载，后续媒体图标增量预留）。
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
  }
} as const;