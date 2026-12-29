# OPEN-DECISIONS 登记册 — expert-team-25（调研驱动功能+UI 五迭代 v0.31.0→v0.35.0）

> 铁律：只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution 字段）；每次 Phase 开始时把未决项复现到工作上下文最前面。
> 代理裁定口径：用户未响应确认交互时，编排者按推荐项代理裁定并标注「待用户复核」，用户可随时否决（否决=打回修正）。

## 一、本轮 Phase 0 裁定（2026-12-29）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-29 | Phase 0 选型 | it3 主题=视频转录笔记（Readwise 对标，复用 yt-dlp 引擎）；**门控**=开工第一步真链路可行性探针（YouTube/B站 样本 URL 字幕提取），探针失败→降级 Cand-8+9（置顶+智能文件夹，Apple/Bear 对标），降级裁定同册登记 | 零新增依赖；yt-dlp/ffmpeg 引擎已在 %APPDATA%\local-knowledge-base\engines\；et24 视频链路热区 | 转录为主+探针门控（推荐项） | 探针结果 | it3 探针完成时关闭 | OPEN（探针门控·裁定待用户复核） |
| 2026-12-29 | Phase 0 选型 | Cand-10 笔记本层级继续缓做：沿 kb-notebook-hierarchy PRD 结论（OQ9「本地保持扁平」+方案 B 触发条件 T1=用户组织痛点反馈，未出现）；本轮用户指令为调研迭代，未报组织痛点 | PRD 硬约束（向后兼容/MCP 契约/交付节奏）；store.ts 热区 | 缓做+Backlog 登记；用户若提组织痛点即触发重评 | 用户痛点反馈 | 用户提出组织需求时关闭 | OPEN（缓做·披露面） |
| 2026-12-29 | Phase 0 排除面 | 排除项落册：PDF 标注（pdf.js）/Mermaid（mermaid.js）/OCR（tesseract）/富 WYSIWYG（ProseMirror/TipTap）=需新依赖违反冻结令；Cand-11 画布白板/Cand-12 WebDAV 同步=工作量 Backlog | 零新增依赖纪律（9+12 冻结） | 排除/Backlog | — | 依赖冻结令变更时 | OPEN（披露面） |

## 二、用户已裁定项（非代理裁定，登记备考）

- 2026-12-29 发布纪律=**仅打包不装机，末版 v0.35.0 经用户确认后装机**（装机前告知需 Stop-Process 关闭运行中应用）——用户本轮作答。
- 2026-12-29 迭代构成=**先功能后 UI**（it1–it3 功能、it4–it5 UI）——用户本轮作答。

## 三、承接项（自 prior rounds 复现，2026-12-29 落册；明细见各轮登记册，此处摘要）

| Date | Source | Open Item | Current Leaning | Status |
|---|---|---|---|---|
| 2026-12-29（承接） | et23 §一/§二 | et23 定调三问代理裁定+九项待用户复核（明细 et23 登记册） | 维持原裁定 | OPEN（承接·披露面） |
| 2026-12-29（承接） | et21 OQ2–OQ6 | 数据库轻视图范围/块引用语法/AI 密钥存储/SRS 载体/加密-vs-思源张力 | 维持 | OPEN（承接·披露面） |
| 2026-12-29（承接） | et22/et23 无障碍 | 临界两枚豁免（badge-video 4.45/badge-lock 4.15）待用户复核；总档 Bronze | 本轮 QA 重评 | OPEN（承接） |
| 2026-12-29（承接） | v0.30.6 | bytedance:// 系统框拦截用户未复验 | v0.30.7 含同款拦截，待用户反馈 | OPEN（承接） |
| 2026-12-29（承接） | 卫生面 | E:\tool\zsk 遗留安装目录（保护区勿触）+9 个 rig %TEMP% 目录清理待裁定 | 勿触/待裁定 | OPEN（承接） |