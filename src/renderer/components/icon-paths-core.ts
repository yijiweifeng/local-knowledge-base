/**
 * icon-paths-core.ts — C110 图标 path 常量表 · 动作行/控件/导航族（0.18.0 批 2 iter-1g 拆分落位）。
 *
 * 拆分依据 = system-design §6.3（icon-paths.ts 拆分预案——245 行现行逼近 250 预警线 +
 * 批 2 增 12 名必然超 300 行硬上限，iter-1g 执行）：本文件承载动作行/控件/导航族条目 =
 * 批 1 既有 10 名（menu-list/link/history/crosshair/archive/expand/arrow-up-right/star/
 * search/network）+ 批 2 九名（迁移 7：check-square/square/x/chevron-down/chevron-up/
 * caret-right/alert-triangle + 新增 2：chevron-left/chevron-right——DESIGN 批 2 §6.1/§6.3）
 * + 批 3 一名（message-square——AI 问答入口；DESIGN §2.12 登记建议、任务书 §5③ 受控预授权，
 * 0.19.0 批 3 C95）。
 * 双许可归属全文（Tabler MIT / Lucide ISC）与 ICON_PATHS 聚合表/IconName 导出居 icon-paths.ts
 * 聚合入口——消费者 import 路径零涟漪（Icon.tsx/组件 import 面不变）；每条目三行来源注释
 * 随条目迁移（许可披露不丢）；条目形态契约 = icon-paths.ts IconPathDef（d 纯 ASCII）。
 */

export const CORE_PATHS = {
  /** menu-list：目录/大纲（阅读区动作行大纲按钮、大纲面板标题）
   *  来源：Tabler Icons（MIT License）v1.11 menu-2——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'menu-list': { d: ['M4 6l16 0', 'M4 12l16 0', 'M4 18l16 0'] },
  /** link：双链/链接（阅读区动作行链接按钮、链接面板）
   *  来源：Tabler Icons（MIT License）v1.0 link——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'link': {
    d: [
      'M9 15l6 -6',
      'M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464',
      'M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463'
    ]
  },
  /** history：版本历史/回退（阅读区动作行历史按钮 20px + 历史面板空态 24px——同名两档两用）
   *  来源：Tabler Icons（MIT License）v1.7 history——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'history': { d: ['M12 7v5l3 3', 'M13 20.94a9 9 0 1 0 -4.087 -.49', 'M4 21h5v-5'] },
  /** crosshair：命中定位（阅读区动作行命中按钮——仅正文命中时渲染）
   *  来源：Tabler Icons（MIT License）v1.11 crosshair——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'crosshair': {
    d: [
      'M4 8v-2a2 2 0 0 1 2 -2h2',
      'M4 16v2a2 2 0 0 0 2 2h2',
      'M16 4h2a2 2 0 0 1 2 2v2',
      'M16 20h2a2 2 0 0 0 2 -2v-2',
      'M9 12l6 0',
      'M12 9l0 6'
    ]
  },
  /** archive：版本快照（阅读区动作行快照按钮——手动快照恒写）
   *  来源：Tabler Icons（MIT License）v1.0 archive——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'archive': {
    d: [
      'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2',
      'M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10',
      'M10 12l4 0'
    ]
  },
  /** expand：焦点/沉浸模式（阅读区动作行焦点按钮——图标恒 expand 形，文字随 focusMode 切换）
   *  来源：Tabler Icons（MIT License）v1.0 arrows-maximize——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'expand': {
    d: [
      'M16 4l4 0l0 4',
      'M14 10l6 -6',
      'M8 20l-4 0l0 -4',
      'M4 20l6 -6',
      'M16 20l4 0l0 -4',
      'M14 14l6 6',
      'M8 4l-4 0l0 4',
      'M4 4l6 6'
    ]
  },
  /** arrow-up-right：导出（阅读区动作行导出按钮——与「导出 PDF」纯文本按钮相邻同族）
   *  来源：Tabler Icons（MIT License）v1.0 arrow-up-right——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'arrow-up-right': { d: ['M17 7l-10 10', 'M8 7l9 0l0 9'] },
  /** star：置顶（阅读区动作行置顶按钮 20px + 列表置顶行标 16px——同名两档两用，C-1 随行迁移）
   *  来源：Tabler Icons（MIT License）v1.0 star——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'star': { d: ['M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245'] },
  /** search：搜索/无匹配（命令面板无匹配空态 + 列表搜索无结果空态——同名两站点 24px）
   *  来源：Tabler Icons（MIT License）v1.0 search——path 常量提取，代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'search': { d: ['M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M21 21l-6 -6'] },
  /** network：关联/关系网络（C88 相关面板按钮 20px + 相关面板空态 glyph 24px——批 1 新增，
   *  节点互联形直指「相关笔记」；C89 图谱若未来触发另取形不冲突）
   *  来源：Tabler Icons（MIT License）v1.0 share（官方 tags 含 network）——path 常量提取，
   *        代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'network': {
    d: [
      'M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M8.7 10.7l6.6 -3.4',
      'M8.7 13.3l6.6 3.4'
    ]
  },
  /** check-square：待办完成行标（待办视图已完成行行标 16px——C-20 裁定落地，原 U+2611 字符形
   *  退役；.todo-check 行标位与 pin-star 16px 同档先例；aria-hidden 装饰面不变）
   *  来源：Tabler Icons（MIT License）v3.61.0 square-check——npm 分发包 SVG path 常量提取
   *        （2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'check-square': {
    d: [
      'M3 3m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z',
      'M9 12l2 2l4 -4'
    ]
  },
  /** square：待办未完成行标（待办视图未完成行行标 16px——原 U+2610 字符形退役；check-square 同族空框）
   *  来源：Tabler Icons（MIT License）v3.61.0 square——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'square': { d: ['M3 3m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z'] },
  /** x：关闭/单删（搜索历史单删 + 命中预览关闭 + 文内搜索关闭——同名三站点 16px；原 U+2715 字符形退役）
   *  来源：Tabler Icons（MIT License）v3.61.0 x——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'x': { d: ['M18 6l-12 12', 'M6 6l12 12'] },
  /** chevron-down：下拉/折叠展开态（过滤下拉 + 大纲展开态 + 文内搜索下一处——同名三站点 16px；原 U+25BE 字符形退役）
   *  来源：Tabler Icons（MIT License）v3.61.0 chevron-down——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'chevron-down': { d: ['M6 9l6 6l6 -6'] },
  /** chevron-up：文内搜索上一处（16px——原 U+2191 作功能按钮用形退役；D4 边界：键位提示文案豁免、按钮用形不豁免）
   *  来源：Tabler Icons（MIT License）v3.61.0 chevron-up——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'chevron-up': { d: ['M6 15l6 -6l6 6'] },
  /** caret-right：折叠前缀/折叠态（命中预览项前缀 + 大纲折叠态——同名两站点 16px；原 U+25B8/U+2023
   *  双现状形单名收敛 C-13——一名双站点禁双形并存）
   *  来源：Tabler Icons（MIT License）v3.61.0 caret-right——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'caret-right': { d: ['M10 18l6 -6l-6 -6v12'] },
  /** chevron-left：月导航上一月（C85 月头行纯图标按钮 16px sm——批 2 新增；title/aria-label 双全 DESIGN §1.6；
   *  与 caret-right 语义分立：导航 vs 折叠，命名不混用 C-13）
   *  来源：Tabler Icons（MIT License）v3.61.0 chevron-left——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'chevron-left': { d: ['M15 6l-6 6l6 6'] },
  /** chevron-right：月导航下一月（C85 月头行纯图标按钮 16px sm——批 2 新增；title/aria-label 双全 DESIGN §1.6）
   *  来源：Tabler Icons（MIT License）v3.61.0 chevron-right——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'chevron-right': { d: ['M9 6l6 6l-6 6'] },
  /** alert-triangle：导入警示前缀（ImportDialog 同名重复警示 form-hint-error 行内前缀 16px——原 U+26A0
   *  字符形退役；错误文本通道不变）
   *  来源：Tabler Icons（MIT License）v3.61.0 alert-triangle——npm 分发包 SVG path 常量提取（2026-12-24 抓取），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'alert-triangle': {
    d: [
      'M12 9v4',
      'M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z',
      'M12 16h.01'
    ]
  },
  /** message-square：AI 问答（阅读区动作行「AI」按钮 20px + 引导态/会话空 EmptyState glyph
   *  24px——同名两档两用（history 先例同族）；对话语义形——禁 sparkle/魔法棒陈词形
   *  （uiux §4.10 AI 类图标特别条款 + P0-2 邻接）；批 3 新增 1 枚（DESIGN §2.12 登记建议
   *  ——任务书 §5③ 受控预授权；icon-governance 名单守护随批同步 29→30）
   *  来源：Lucide Icons（ISC License）message-square——官方源 raw.githubusercontent.com/
   *        lucide-icons/lucide main 分支 2026-12-24 实抓（现行官方形——Tabler 集 message
   *        形无对应），代码级 vendoring 非 npm 依赖
   *  参数基准：viewBox 24 / stroke 1.5 / round cap-join（ADR-002 锁定） */
  'message-square': {
    d: [
      'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z'
    ]
  }
} as const;