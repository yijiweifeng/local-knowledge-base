# it1 测试报告 — 商用发版阻塞面·体验硬伤三项（v0.37.0）｜ IS_PASS

> 日期：2026-12-29 ｜ 口径：全量实跑 + 机械核验（kb-verification-calibers 硬清单：cd 绝对路径 ✓ / head-vs-head 未涉 / wc 尾换行未涉新增 / tasklist 未涉 / JSON 反斜杠未涉）

## 1. 全量测试

- `npm test`（vitest run）：**149 文件 / 2427 例全绿**（起点 2410 → +2 文件 +17 例：confirm-dialog.test 6 + commercial-hardening-guards.test 11）。
- `npm run typecheck`：exit 0（零错）。
- 首跑 1 红（batch6-contract-guards :144 双钉漏同步）→ 同轮修复复跑全绿——登记于踩坑面（§3）。

## 2. 守护钉受控更新（四处同步 + 双钉）

- overlayOpen **23→24**：App.tsx 名单第 24 项（isRecallDialogOpen() 后追加 isConfirmDialogOpen()）+ shortcut-table 头注链（:86-88 义务①-④登记）+ closeTopLayer 浮层组首插位（:143，commandPaletteOpen 前——通用确认面层序最顶）+ shortcuts.test :1128 标题链/:1145 计数钉 23→24 + 成员断言。
- **双钉同步**：batch6-contract-guards :142/:144 期望串 23→24（C106 同类第六实例，expert-team-27 it1 CR-08 登记）——首跑红根因即此钉漏同步，同轮修复。
- 恒定零触（全量绿即证）：palette 动作表 47 / icon-paths / tokens / 依赖 runtime 9 + dev 12 冻结 / store 既有测试零改动（回退路径契约承载）。

## 3. 机械核验

- global.css 注释平衡：`/*` 437 = `*/` 437（DEF-1 保持；EOF append-only `.confirm-message` 分区）。
- window.confirm 生产面调用语法零命中：6 受保护文件 grep 零（confirm-dialog.ts 回退承载件豁免——契约注释自证）。
- ItemList 四 listbox section + 四 role="option" + listKeyDown/keyboardNavRef/data-kb-row 锚点在场（结构守护钉 11 例绿）。
- 10 调用点转换核对（机械 grep）：store ×4（:973/:1304/:1620/:2083）+ BackupDialog :152 + BulkActionBar :67 + HistoryPanel :114 + SettingsDialog :466/:481 + commands :549——文案逐字保留。

## 4. 踩坑记录（避坑点）

- **坑1**：现象=首跑 batch6-contract-guards :144 红 → 根因=overlayOpen 计数钉为**双钉结构**（shortcuts.test + batch6-contract-guards 各持一份），只更新其一 → 方案=双钉同轮受控更新（登记第六实例）；无效尝试=无。
- **坑2**（沿前轮）：报告正文「20 处 window.confirm」为 grep 行数口径（含注释行）；调用点实数 10——收官报告勘误登记。

## 5. 验收对照（PRD §3）

- AC-1 ErrorBoundary ✓（结构钉 + main.tsx 包裹序钉）。
- AC-2 confirm 模态化 ✓（10 点转换 + 回退路径 + 重入纪律 6 例单测）。
- AC-3 列表键盘可达 ✓（四分支 listbox/option/键盘 handler 结构钉；行为面由既有点击链零回归担保）。
- AC-4 钉受控更新 ✓（四处同步 + 双钉全绿）。
- AC-5 基线 ✓：2410→2427 只增不减；typecheck 零错；零新增依赖。