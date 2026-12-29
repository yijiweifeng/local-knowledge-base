# it5 PRD — 连接感知与首用打磨（v0.35.0，末迭代）

> 日期：2026-12-29 ｜ 类型：UI 迭代 5/5 ｜ 对标：Trilium 笔记色 / Craft 空态引导

## 1. 去重收敛登记

- **悬停链接预览浮层（Cand-7）= 伪候选排除**：HoverPreviewCard（C31）已在ItemList/ViewerEditor/SearchBar/LinkPanel 等全面消费 + 阅读区文内链悬停预览（C01）已接线——开工前去重核验（it1 LinkPanel 同族铁律）。
- 收敛后范围 = **笔记彩色标签（Cand-8 色部，Trilium 对标）+ 空态行动引导（Craft 对标）**。

## 2. 范围

1. **笔记彩色标签**：笔记 id→色键（TAG_COLOR_KEYS 8 色域复用）存 prefs.noteColors（字段只增不 bump）；入口 = 阅读区溢出菜单「笔记颜色」组（8 色 + 清除，IconName 白名单零新增——icon 可选属性承载）；展示 = ItemList 行题前色点（tag-color-dot 族类复用，行高恒定纪律 v0.30.7 口径）。
2. **空态行动引导**：EmptyState actions 槽（C16 既有）接入方组装——阅读区空态「选择一条笔记」补「新建笔记」CTA（createBlankNote 既有触发面，commands note.create 同源）；过滤无结果空态 CTA 已在册（零改动）。

## 3. 验收口径

- **AC-1** 色键写入/清除经 prefs:setNoteColor 单写频道（prefsSetTagColor 镜像：id 校验 + 色域 VALIDATION + null/''=清除）；老 config/prefs 缺字段回落 {} 零回归。
- **AC-2** ItemList 行色点仅已着色笔记渲染；虚拟列表行高恒定零扰动。
- **AC-3** 溢出菜单「笔记颜色」组零新图标零 overlayOpen 增量（菜单机制承载，batch6 canary 只钉机制不钉内容——实证在册）。
- **AC-4** 阅读区空态 CTA「新建笔记」可达（createBlankNote 同源）。
- **AC-5** 频道总数钉 94→95 受控登记（batch3/batch4 双钉）；守护面其余零触；基线 ≥2405 只增；typecheck 零错；零新增依赖。

## 4. 非目标（登记）

- 笔记色在 Sidebar/图谱着色：列表行单面承载（Trilium 树色对标裁剪）；Backlog。
- 色板浮卡复用 TagColorPicker：标签专属信号源（store.tagColorPickerTag）——笔记色走溢出菜单组零新浮层，避免 overlayOpen 链增项。