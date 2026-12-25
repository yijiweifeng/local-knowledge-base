# GitHub star 快照 — expert-team-23（2026-12-25 实时，api.github.com curl 口径）

> 采集渠道：`curl https://api.github.com/repos/<owner>/<repo>`（et22 先例——github.com HTML 经 WebFetch 超时，GitHub 面全走 api.github.com）；node UTF-8 解析（Windows Git Bash python GBK 坑在册）。
> 用途：PRD §3 竞品矩阵 star 证据链；活账户计数同日微漂移属正常（et22 先例口径）。

| 仓库 | star | description（截断） | pushed_at |
|---|---:|---|---|
| siyuan-note/siyuan | 47,829 | An open-source, privacy-first, self-hosted knowledge workspace where humans and AI agents… | 2026-12-25T10:46:08Z |
| logseq/logseq | 46,059 | A privacy-first, open-source platform for knowledge management and collaboration | 2026-12-25T11:05:05Z |
| laurent22/joplin | 57,808 | Joplin - the privacy-focused note taking app with sync capabilities for Windows,… | 2026-12-25T09:50:56Z |
| Zettlr/Zettlr | 14,064 | Your One-Stop Publication Workbench | 2026-12-24T13:02:54Z |
| anyproto/anytype-ts | 9,244 | Official Anytype client for MacOS, Linux, and Windows | 2026-12-17T09:01:22Z |
| TriliumNext/Trilium | 39,663 | Build your personal knowledge base with Trilium Notes | 2026-12-25T11:08:32Z |
| AppFlowy-IO/AppFlowy | 80,890 | Bring projects, wikis, and teams together with AI. AppFlowy is the AI collaborat… | 2026-12-23T00:41:54Z |
| toeverything/AFFiNE | 83,295 | There can be more than Notion and Miro. AFFiNE(pronounced…) is a next-ge… | 2026-12-25T10:21:07Z |
| usememos/memos | 65,291 | Memos is an open-source, self-hosted note-taking app that brings your everyday t… | 2026-12-25T00:56:45Z |
| docmost/docmost | 22,739 | Docmost is an open-source collaborative wiki and documentation software. It is a… | 2026-12-24T04:15:31Z |
| shadcn-ui/ui | 131,576 | Composable, accessible components with thoughtful defaults. Build your own compo… | 2026-12-25T09:26:39Z |

## README 摘录（设计语言证据）

- **AFFiNE**（api.github.com readme raw）：「Write, Draw and Plan All at Once」「A privacy-focused, local-first, open-source, and ready-to-use alternative for Notion & Miro. One hyper-fused platform for wildly creative minds.」
- **AppFlowy**（readme raw）：「The Open Source Alternative To Notion」「AppFlowy is the AI workspace where you achieve more without losing control of your data」；README 图注含「Beautiful docs for notes and reports」。
- **memos**（readme raw）：「Simple note-taking for your everyday thoughts.」「Your data stays yours, and you choose what to keep private or share.」
- **docmost**（readme raw）：「Open-source collaborative wiki and documentation software.」Features 面：Nested pages with drag-and-drop / Callouts and toggle blocks / Page history / Tables 等。

## 失败与负面结果

- `8bit/8bit`（思源旧仓名）：API 返回空对象（PARSE 失败）——改用 siyuan-note/siyuan 成功（上表）。
- `TriliumNextNotes/Trilium`：空返回——改用 TriliumNext/Trilium 成功（上表）。