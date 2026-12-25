/**
 * icon-paths.ts — C110 图标 path 常量表（0.17.0 批 1；Icon.tsx 组件唯一数据源）。
 *
 * 本文件为 path 常量 vendoring 摘录（几何数据提取），非源码复制；图标几何数据版权
 * 归各自原作者。代码级 vendoring，非 npm 依赖——package.json/锁文件零改动，
 * 「零新增 npm 依赖」红线不破（Spec §4 ADR-002 / ADR-002 Decision 4；先例：项目已
 * vendoring rehype 插件用法于 renderer/lib/，同性质）。
 *
 * ============================ 许可全文登记（attribution 两层之一） ============================
 *
 * 【Tabler Icons】MIT License — https://github.com/tabler/tabler-icons（main 分支，2026-12-23 抓取）
 *
 * MIT License
 *
 * Copyright (c) 2020-2026 Paweł Kuna
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * 【Lucide Icons】ISC License — https://github.com/lucide-icons/lucide（main 分支，2026-12-23 抓取）
 * 许可如实标注：Lucide 实为 ISC（MIT 兼容族，OSI 认证），非 MIT（许可文本诚实纪律，
 * ADR-002 Decision 4）。本表取用的 book-open / sliders-horizontal 两枚不在其 Feather
 * 衍生清单内，仅适用下文 ISC 全文。
 *
 * ISC License
 *
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION
 * OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN
 * CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 *
 * ============================================================================================
 *
 * 合规红线：① 不从图标集复制组件代码/React 包装（只取 path 几何数据）；② 不移除或
 * 改写许可文本；③ path 数据纯 ASCII（无杂散码位混入几何数据——icon-governance 自检）；
 * ④ attribution 注释不入 UI 渲染字符串面（P0-1 扫描注释面天然豁免，system-design §1.3）。
 */

/** 单条目形态：d = SVG path 数据数组（viewBox 24 基准几何；一图标多描边 = 多条目） */
export interface IconPathDef {
  /** SVG path d 属性数据（纯 ASCII；提取自许可图标集，溯源见各条目注释） */
  d: readonly string[];
}

/**
 * 常量表（17 名 = DESIGN.md §1.3 十五迁移名 + network/sliders-horizontal 两新增；
 * system-design §1.6 终表）。as const 保留字面量键集——IconName 取其键集为编译期
 * 白名单（传入未登记图标名即类型错误，幻觉图标零容忍）。
 * 拆分预案（system-design §1.1）：批 2-4 增量累计逼近 250 行预警线时按功能域拆
 * icon-paths-core/objects/media 三文件 + 本文件聚合（聚合文件恒短）。
 */
export const ICON_PATHS = {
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
  }
} as const;

/** 图标名联合类型 = 常量表键集（编译期白名单——system-design §1.1；kebab-case 语义名） */
export type IconName = keyof typeof ICON_PATHS;