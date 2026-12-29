# it4 PRD — 沉浸阅读面（v0.34.0）

> 日期：2026-12-29 ｜ 类型：UI 迭代（先功能后 UI 裁定——第 4/5 迭代）｜ 对标：Bear focus / MarkText typewriter / Readwise

## 1. 去重收敛登记（调研去重铁律，it1 LinkPanel 同族纪律）

开工前核验发现两候选已在册：
- **阅读字号三档 = C19 已在册**（0.9.0 批次 2：compact/medium/large + SettingsDialog「阅读字号」行 + data-font-size 属性链）→ 「字号微调」排除出范围。
- **焦点模式 chrome 隐藏 = C20 已在册**（0.9.0 批次 2：store.focusMode + .app.focus-mode 隐藏侧栏/列表/批量栏 + Ctrl/Cmd+E）→ 范围收敛为「焦点模式增强」承载（打字机面），零新开关零新守护链。

**真实缺口**：焦点模式仅隐藏 chrome，正文无沉浸淡出；阅读行宽 --layout-reader-width 固定 840px 无档位。

## 2. 范围（it4 修订后）

1. **打字机淡出面（焦点模式增强）**：焦点模式下，非活跃段落淡出（--tw-dim-opacity），活跃段清晰——阅读线 = 视口中心判据，滚动驱动 rAF 节流重选；退出焦点/编辑态零作用。
2. **阅读行宽三档**：compact 680px / medium 840px（默认=现状零回归）/ wide 980px——设置「阅读」分区新行 + config.reading.lineWidth 字段（字段只增不 bump，C19/C14 段先例）+ data-line-width 属性接线（C19 data-font-size 同款）。

## 3. 验收口径

- **AC-1** 焦点模式开启：正文直接子级（段落块粒度，C86 组渲染展开后）非活跃者淡出、活跃者清晰；滚动实时重选；rAF 节流。
- **AC-2** 非焦点模式：零淡出零标记（CSS 仅 .app.focus-mode 作用域）；行为与 v0.33.0 全等。
- **AC-3** 行宽三档切换即时生效（属性接线）+ 重启保持（config 落盘）；老 config 缺字段回落 medium 零回归。
- **AC-4** 守护受控登记：settings-dialog 行钉 27→28；config 测试夹具/严格断言补字段；settings-search 相对钉自适应零改；palette/overlayOpen/shortcuts/icon/tokens 必备名单/PREFS_VERSION 零触。
- **AC-5** 测试基线 ≥2398 只增；typecheck 零错；零新增依赖。

## 4. 非目标（登记）

- 自动滚动居中（打字机 scroll-centering）：与用户滚动争抢风险——「居中」解释为阅读线中心判据（淡出判定），非强制居中；Backlog。
- 每笔记行宽覆写/行宽拖拽调节：三档克制（C19 档位族同构）。
- 淡出粒度细化到组内子段：C86 组渲染直接子级即段落块粒度，已达标。