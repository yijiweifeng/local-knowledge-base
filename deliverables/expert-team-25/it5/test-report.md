# it5 QA 测试报告 — 连接感知与首用打磨（v0.35.0）

**判定：IS_PASS** ｜ 日期：2026-12-29 ｜ 口径：六路门禁不信自报（全量实跑机械复证）

## 1. 机械核验证据

| 路 | 证据 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` exit 0（两轮：首跑 test 标题 `''` 截断字符串 TS1005 + media-state makePrefs 夹具缺字段 TS2322——均已修，复跑零错） | 零错 ✓ |
| 测试基线 | `npm test` 全量 **147 文件 / 2410 例全绿**（10.08s）——基线 146/2405 → +1 文件/+5 例（prefs-note-colors 5 例），只增不减 ✓ | 绿 |
| DEF-1 注释平衡 | global.css `/*` 433 = `*/` 433（node 实测；it5 零 CSS 改动——tag-color-dot 族复用，守恒不变） | 守恒 ✓ |
| 依赖冻结 | runtime 9 / dev 12（零新增；version 0.35.0） | 冻结 ✓ |
| 触碰面 | store.ts 零触（信号源承载——C-19 体例）；palette 47/overlayOpen 23/shortcuts 131/icon 30 零触（菜单 item icon 可选属性承载零新图标）/tokens 必备名单/PREFS_VERSION 4 零触；batch6 overflow canary 只钉机制不钉组内容——零碰 | ✓ |
| 打包产物 | setup **85,318,178 B** / portable **85,094,774 B**（首跑全量成功，无 it4 ENOENT 残件复发）；asar 提取实证：main `noteColors`×12 / `prefs:setNoteColor`×1 / `setNoteColor`×2、renderer `笔记颜色`×4 / `新建笔记`×12 / `note-color-`×2 / `prefsSetNoteColor`×3、css `tag-color-dot`×6（族复用）、版本双证 0.35.0（asar package.json + exe 名） | ✓ |

## 2. 守护碰撞受控更新登记（跑测显形前预置 + 首跑全绿）

1. **频道总数钉双钉 94→95**（design §3 在册预判命中）：batch3-contract-guards :86-87 / batch4-contract-guards :107-108——prefs:setNoteColor 笔记颜色受控新频道（PrefsSetTagColor 先例族镜像），title/message/断言三处登记链追加。
2. **prefs-service.test 夹具**：严格 toEqual 面 `tagColors: {}, queries:` → `noteColors: {}, queries:` replace_all 受控更新（getData 输出形状 +7 处 + writePrefsRaw 原始写入面同步——normalize 对多余键宽容，零语义改动）。
3. **media-state.test makePrefs**（typed PrefsData）：+`noteColors: {}` 字段补齐（TS2322 显形即修）。
4. **零改动面实证**：prefs-smart-folders v4Base / prefs-split-layout 原始写入夹具——normalize 缺键回落天然覆盖，typecheck+全绿双证。

## 3. AC 对照（prd.md §3）

- **AC-1** 色键写入/清除经 prefs:setNoteColor 单写频道（setTagColor 镜像：id trim 校验 + TAG_COLOR_KEYS 域 VALIDATION + null/''=清除）；prefs-note-colors 5 例绿（缺键空态/老文件回落/写入往返/域外剔除+VALIDATION/清除双态）。
- **AC-2** ItemList 行色点仅命中渲染（`noteColors[id] &&` 守卫）；tag-color-dot 族复用 8px flex-shrink 0 + list-item-title flex gap 间距——零新 CSS 零行高扰动（v0.30.7 口径）。**视觉核验归末版联验 rig 轮**。
- **AC-3** 溢出菜单「笔记颜色」组（8 色+清除）零新图标（icon 可选缺省）零 overlayOpen 增量（菜单机制承载）；batch6 canary 机制钉零碰。
- **AC-4** 阅读区空态 CTA「新建笔记」（createBlankNote store 既有导出 :1004 同源）；过滤无结果 CTA 已在册零改动（ItemList 无 main-empty 分支实证——CTA 范围收敛 viewer 单面，PRD 在册）。
- **AC-5** 频道钉 94→95 双钉受控登记 ✓ / 守护面其余零触 ✓ / 基线 2410 ≥2405 ✓ / typecheck ✓ / 零新增依赖 ✓。

## 4. 残余风险登记

- 色点视觉（8px 点在行题左端与 gap 间距观感）/菜单组 9 项排布/CTA 按钮态归 rig 轮人工核验。
- 笔记色 Sidebar/图谱着色未做（非目标登记 PRD §4——Trilium 树色对标裁剪，Backlog）。
- 信号源失败静默 best-effort 口径（不回滚不重试）与 smart-folders 同构——极端 IPC 失败窗口色点显示与磁盘短暂不一致，重载即校准（克制裁定登记）。