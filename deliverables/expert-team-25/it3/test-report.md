# it3 QA 测试报告 — 智能文件夹（v0.33.0）

**判定：IS_PASS** ｜ 日期：2026-12-29 ｜ 口径：六路门禁不信自报（全量实跑机械复证）

## 1. 机械核验证据

| 路 | 证据 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` exit 0 | 零错 ✓ |
| 测试基线 | `npm test` 全量 **145 文件 / 2398 例全绿**（10.22s）——基线 143/2386 → +2 文件/+12 例（prefs-smart-folders 7 + smart-folders 5），只增不减 ✓ | 绿 |
| DEF-1 注释平衡 | global.css `/*` 429 = `*/` 429（node 实测；it2 后 428 → 本分区恰一对开闭） | 守恒 ✓ |
| 依赖冻结 | runtime 9 / dev 12（零新增；package.json 仅 version 0.33.0） | 冻结 ✓ |
| 触碰面 | store.ts 零触（git status 全轮实证）；ItemList M 态属 it1 图谱（轮累计面，it3 零触）；it3 触碰=types/ipc/prefs-service/ipc-handlers/preload/kb/smart-folders(新)/Sidebar/global.css/版本面 + 测试新 2 + 受控夹具 2 | 纪律 ✓ |
| 零守护面 | palette 47 / overlayOpen 23 / shortcuts 131 / icon 30 / tokens 13 / PREFS_VERSION 4 ——全绿套件实证零触碰 | ✓ |

## 2. 守护碰撞受控更新登记（跑测显形）

- **频道总数钉**：batch3-contract-guards :87 与 batch4-contract-guards :108 双钉 `Object.keys(IPC).length === 93` → **94**（expert-team-25 it3 三次受控登记，PrefsSetViewState 先例族口径；design §3「IPC 常量无计数钉」误判已勘正，钉 message 内自证）。
- **严格形状断言**：prefs-service.test 六处 getData toEqual + v1 迁移 onDisk 钉一处补 `smartFolders: []`（design §6 预判碰撞面显形，v1 分支显式落盘该键）。
- **类型化夹具**：media-state.test makePrefs 补字段；prefs-split-layout 原样写盘夹具未类型化零改动（typecheck 实证）。

## 3. 打包产物核验（release/）

- setup `LocalKnowledgeBase-setup-0.33.0.exe` **85,317,282 B** ｜ portable `LocalKnowledgeBase-portable-0.33.0.exe` **85,093,884 B** ｜ asar 26,408,871 B。
- asar 全量提取实证：main bundle `prefs:setSmartFolders`×2 / `setSmartFolders`×4 / `normalizeSmartFolders`×5；renderer bundle `smart-folder-row|保存当前过滤`×2 / `智能文件夹`×4；版本面 package.json `"version": "0.33.0"` + main bundle 0.33.0 双证。

## 4. AC 对照（prd.md §3）

- AC-2/3/4/5：代码面实现 + 单测覆盖（纯核五函数 5 例 + 持久化 normalize/往返/空态/清终态 7 例）；频道受控登记链完整。
- AC-1（保存内联行）/AC-2 UI 面（应用/高亮/删除交互）：交互面归**末版联验 rig 轮视觉核验**（it1 canvas / it2 RecallDialog 同款登记口径）。
- AC-6：基线只增 ✓ / typecheck 零错 ✓ / 零新增依赖 ✓。

## 5. 残余风险登记

- crypto.randomUUID 防御回退路径（file:// 安全上下文）真机未验——纯核测试用注入 id，回退分支归 rig 轮观察。
- 智能文件夹写失败静默（best-effort）——重开应用重挂重试语义，rig 轮拔网场景不在本轮范围。