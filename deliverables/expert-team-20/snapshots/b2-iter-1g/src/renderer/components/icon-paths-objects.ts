/**
 * icon-paths-objects.ts — C110 图标 path 常量表 · 空态物件族（0.18.0 批 2 iter-1g 拆分落位）。
 *
 * 拆分依据 = system-design §6.3（icon-paths.ts 拆分预案——245 行现行逼近 250 预警线 +
 * 批 2 增 12 名必然超 300 行硬上限，iter-1g 执行）：本文件承载空态物件族条目 = 批 1 既有
 * 7 名（filter-off/trash/clipboard-list/file-text/tag/book-open/sliders-horizontal）+ 批 2
 * 新增 1 名 calendar-days（C85 日面板空态 glyph 24px lg——DESIGN 批 2 §6.3/§6.4）。
 * 双许可归属全文（Tabler MIT / Lucide ISC）与 ICON_PATHS 聚合表/IconName 导出居 icon-paths.ts
 * 聚合入口——消费者 import 路径零涟漪（Icon.tsx/组件 import 面不变）；每条目三行来源注释
 * 随条目迁移（许可披露不丢）；条目形态契约 = icon-paths.ts IconPathDef（d 纯 ASCII）。
 */

export const OBJECTS_PATHS = {
  /** filter-off：无过滤结果（列表过滤空态——漏斗加划形表「过滤无结果」）
   *  来源：Tabler Icons（MIT License）v1.26 filter-off——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'filter-off': {
    d: [
      'M8 4h12v2.172a2 2 0 0 1 -.586 1.414l-3.914 3.914m-.5 3.5v4l-6 2v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227',
      'M3 3l18 18'
    ]
  },
  /** trash：回收站（列表回收站空态——删除的笔记移入这里，可随时恢复）
   *  来源：Tabler Icons（MIT License）v1.0 trash——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'trash': {
    d: [
      'M4 7l16 0',
      'M10 11l0 6',
      'M14 11l0 6',
      'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12',
      'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3'
    ]
  },
  /** clipboard-list：待办/模板（列表待办空态 + 模板对话框空态——同名两站点 24px）
   *  来源：Tabler Icons（MIT License）v1.0 clipboard-list——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'clipboard-list': {
    d: [
      'M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2',
      'M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2',
      'M9 12l.01 0',
      'M13 12l2 0',
      'M9 16l.01 0',
      'M13 16l2 0'
    ]
  },
  /** file-text：空知识库（列表知识库空态——新建第一条笔记或导入 Markdown）
   *  来源：Tabler Icons（MIT License）v1.0 file-text——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'file-text': {
    d: [
      'M14 3v4a1 1 0 0 0 1 1h4',
      'M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2',
      'M9 9l1 0',
      'M9 13l6 0',
      'M9 17l6 0'
    ]
  },
  /** book-open：阅读区（阅读区未选择空态——从左侧列表选择或新建笔记）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）book-open——main 分支仓库 path 常量提取
   *        （2026-12-23 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'book-open': {
    d: [
      'M12 5v16',
      'M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z'
    ]
  },
  /** tag：标签（侧栏暂无标签空态 + 过滤面板暂无标签空态——同名两站点 24px）
   *  来源：Tabler Icons（MIT License）v3.22 tag——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'tag': {
    d: [
      'M6.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
      'M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592 -5.592a2.41 2.41 0 0 0 0 -3.408l-7.71 -7.71a2 2 0 0 0 -1.414 -.586h-5.172a3 3 0 0 0 -3 3'
    ]
  },
  /** sliders-horizontal：属性/可配置项（C83 属性分区空态 glyph 24px——批 1 新增；
   *  C83 入口为纯文本按钮不占图标）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）sliders-horizontal——main 分支仓库
   *        path 常量提取（2026-12-23 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'sliders-horizontal': {
    d: [
      'M10 5H3',
      'M12 19H3',
      'M14 3v4',
      'M16 17v4',
      'M21 12h-9',
      'M21 19h-5',
      'M21 5h-7',
      'M8 10v4',
      'M8 12H3'
    ]
  },
  /** calendar-days：日历/日期（C85 日面板空态 EmptyState glyph 24px lg——批 2 新增；月格当日
   *  分区空态语义，DESIGN 批 2 §1.4 空态定稿）
   *  来源：Lucide Icons（ISC License，如实标注非 MIT）calendar-days——main 分支仓库 path 常量
   *        提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖；源文件 rect 几何按 SVG 规范
   *        忠实转 path（x3 y3 w18 h18 rx2——唯一非 path 元素，几何零改动）
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'calendar-days': {
    d: [
      'M8 2v3',
      'M16 2v3',
      'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
      'M3 9h18',
      'M8 13h.01',
      'M12 13h.01',
      'M16 13h.01',
      'M8 17h.01',
      'M12 17h.01',
      'M16 17h.01'
    ]
  }
} as const;