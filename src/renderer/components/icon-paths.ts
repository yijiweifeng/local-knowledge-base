/**
 * icon-paths.ts — C110 图标 path 常量表 · 聚合入口（0.17.0 批 1 建；0.18.0 批 2 iter-1g 拆分——
 * Icon.tsx 组件唯一数据源，消费者 import 路径零涟漪）。
 *
 * 本文件为 path 常量 vendoring 摘录（几何数据提取），非源码复制；图标几何数据版权
 * 归各自原作者。代码级 vendoring，非 npm 依赖——package.json/锁文件零改动，
 * 「零新增 npm 依赖」红线不破（Spec §4 ADR-002 / ADR-002 Decision 4；先例：项目已
 * vendoring rehype 插件用法于 renderer/lib/，同性质）。
 *
 * 拆分落位（system-design §6.3——icon-paths.ts 拆分预案，逼近 250 行预警线触发，iter-1g 执行）：
 * 条目按功能域分布三子文件——动作行/控件/导航族 → icon-paths-core.ts（20 名——批 3 C95
 * message-square 新增）；空态物件族 →
 * icon-paths-objects.ts（8 名）；media 族 → icon-paths-media.ts（2 名）。本文件 = 聚合入口
 * （恒短）：双许可归属头注 + ICON_PATHS 聚合表 + IconName 类型导出（类型单源）；每条目三行
 * 来源注释随子文件条目（许可披露不丢）。
 *
 * ============================ 许可全文登记（attribution 两层之一） ============================
 *
 * 【Tabler Icons】MIT License — https://github.com/tabler/tabler-icons（main 分支，批 1 条目
 * 2026-12-23 抓取；批 2 条目经 @tabler/icons v3.61.0 npm 分发包镜像 2026-12-24 抓取——分发包
 * 为仓库镜像同源几何；rewind/fast-forward 两枚 Tabler 集无对应形，转 Lucide 集见下）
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
 * 【Lucide Icons】ISC License — https://github.com/lucide-icons/lucide（main 分支，批 1 条目
 * 2026-12-23 抓取 / 批 2 条目 2026-12-24 抓取 / 批 3 条目 2026-12-24 抓取）
 * 许可如实标注：Lucide 实为 ISC（MIT 兼容族，OSI 认证），非 MIT（许可文本诚实纪律，
 * ADR-002 Decision 4）。本表取用的 book-open / sliders-horizontal / calendar-days /
 * rewind / fast-forward 五枚不在其 Feather 衍生清单内，仅适用下文 ISC 全文；message-square
 * （批 3 C95 新增）取 Lucide 官方源现行形（2026-12-24 实抓——重设计几何，与 Feather 原始
 * message-square 形不同构），Lucide 集 ISC 全文适用。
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
import { CORE_PATHS } from './icon-paths-core';
import { OBJECTS_PATHS } from './icon-paths-objects';
import { MEDIA_PATHS } from './icon-paths-media';

/** 单条目形态：d = SVG path 数据数组（viewBox 24 基准几何；一图标多描边 = 多条目）——
 *  三子文件条目形态契约（icon-governance 结构断言钉死） */
export interface IconPathDef {
  /** SVG path d 属性数据（纯 ASCII；提取自许可图标集，溯源见各条目注释） */
  d: readonly string[];
}

/**
 * ICON_PATHS 聚合表（30 名 = 批 1 17 名（DESIGN §1.3 十五迁移名 + network/sliders-horizontal
 * 两新增；system-design §1.6 终表）+ 批 2 12 名（迁移 9 + 新增 3——DESIGN 批 2 §6.1/§6.3/§6.4；
 * system-design §6.3/§6.4）+ 批 3 1 名（message-square——AI 问答入口；DESIGN §2.12 登记建议、
 * 任务书 §5③ 受控预授权；icon-governance 名单守护随批同步 29→30））。三子文件各自 as const——
 * 展开聚合键集零损耗；as const 保留
 * 字面量键集——IconName 取其键集为编译期白名单（传入未登记图标名即类型错误，幻觉图标零容忍）。
 */
export const ICON_PATHS = { ...CORE_PATHS, ...OBJECTS_PATHS, ...MEDIA_PATHS } as const;

/** 图标名联合类型 = 常量表键集（编译期白名单——system-design §1.1；kebab-case 语义名；类型单源 = 本聚合入口） */
export type IconName = keyof typeof ICON_PATHS;