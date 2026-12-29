# it4 设计 — 沉浸阅读面（v0.34.0）

## §1 数据流（store.ts 零触碰红线）

- **行宽**：SettingsDialog applyPatch({reading:{lineWidth}}) → 既有 config:set 通道（store.config 更新）→ App.tsx data-line-width 属性接线（C19 data-font-size :248-255 同款）→ CSS 变量链 html[data-line-width] 覆盖 --layout-reader-width → .viewer 限宽面即时生效。config-store normalize 字段级回落（C19 fontSize 同构三值枚举写法）。
- **打字机**：ViewerEditor 组件局部态（viewerMainRef + rAF ref + classList .tw-active）——零 store 零信号源（瞬时视觉态无持久化语义）；选择算法纯核 lib/typewriter.ts pickActiveBlockIndex（rects+line → index，可测零 DOM）；坐标换算（getBoundingClientRect 视口→内容坐标）归组件面。

## §2 模块清单

| 文件 | 改动 | 纪律 |
|---|---|---|
| shared/types.ts | +ReadingLineWidth 类型 + ReadingConfig.lineWidth 字段 | C19 家族同构注释 |
| main/index.ts | 默认 reading 补 lineWidth: 'medium' | 只新增不改旧（C19 注释同款） |
| main/config-store.ts | reading normalize +lineWidth 三值枚举回落 | C19 fontSize 同构写法 |
| renderer/App.tsx | +data-line-width 属性接线 | :248-255 同款惯例 |
| renderer/lib/settings-search.ts | +reading-line-width 行（阅读分区） | 分区名复用零钉碰 |
| renderer/components/SettingsDialog.tsx | +changeLineWidth + 行宽 radio 组 | changeFontSize/行块同构镜像 |
| renderer/lib/typewriter.ts | 新：pickActiveBlockIndex 纯核 | 零 DOM 零 IO 可测 |
| renderer/components/ViewerEditor.tsx | +viewerMainRef/rAF 接线/onScroll 扩展/focusMode+body effect | 编辑态 bodyRef null no-op |
| global.css | token 区 +2 行宽端点 +1 淡出透明度；data-line-width 覆盖块（font-size 块后同族落位）；EOF 打字机分区 | DEF-1 平衡 + 端点字面量分区内合法（C19 :203 先例）+ 零裸 hex |

## §3 守护面（碰撞受控登记）

- settings-dialog.test :48 行钉 27→28 + ids 清单补 'reading-line-width'（title 登记链追加）。
- **跑测显形追加三钉**（调研漏查，受控更新登记）：settings-search.test :69 行数钉 32→33；batch7-contract-guards :222 token 计数钉 :root 段 124→127（it4 +3 token，C18/C19 分区内新增合法先例，batch7 零插入语义系该批承诺不延及后续迭代）；config-store.test :617 theme 测试 reading 严格形补 lineWidth。
- config-store.test：DEFAULTS 夹具 :47 + 严格断言（:519 normalize 补形 / :546 patch 沿用 / :559 落盘 / :565 toPublic / :577 theme 测试 reading 形）+ lineWidth 新用例（保留/非法回落/缺字段补默认）。
- 外部夹具三处（backup-schedule-config :66 / siyuan-sync-manager :49 / backup-scheduler :97）补字段。
- settings-search.test：相对钉（SETTINGS_ROWS.length）+ 分区清单复用「阅读」→ 零改动。
- tokens.test 必备名单最小集（:58 --layout-reader-width 仍在）不涉；新 token 分区内新增天然合法（C18 :231 先例）。
- 零 palette/overlayOpen/shortcuts/icon/PREFS_VERSION/store.ts 触碰。

## §4 文案面（verbatim 登记）

设置行 label「阅读行宽」/档位「窄（680px）」「标准（840px，与当前观感一致）」「宽（980px）」/hint「切换立即生效，重启后仍然有效。」（changeFontSize 行同构）。打字机 = 纯视觉零文案。

## §5 测试设计

- renderer/lib/__tests__/typewriter.test.ts（新）：纯核——命中区间/间隙最近中心/空表 -1/单块/线越界首尾。
- config-store.test 增 lineWidth 用例（三值保留/非法回落/缺字段 normalize 补默认/patch 字段合并沿用）。

## §6 风险与简化

- C121 分片调度增量渲染（renderedCount 增长）：children 集合变化不触发 effect——滚动驱动兜底重选（首次标记为近似，滚动即精确）；登记不修。
- 焦点退出残留 .tw-active 类：CSS 仅 .app.focus-mode 作用域 → 惰性无害；重进焦点 effect 立即重选。
- rAF 清理：卸载 effect cancelAnimationFrame；twRaf 前置判空防重入。
- 淡出 0.35 透明度：token 化 --tw-dim-opacity（C18 动效 token 增补先例落位）。