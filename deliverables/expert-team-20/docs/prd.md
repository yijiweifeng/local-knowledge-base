# PRD — LocalKnowledgeBase 第三轮 20 迭代增强（expert-team-20）

- 角色：产品经理 许清楚（MVP 开发专家团）
- 日期：2026-12-23
- 基线版本：v0.16.4（`package.json` version；HEAD `4d90f4d`）
- 迭代结构：4 批 × 5 迭代 = v0.17.0 → v0.20.0（编排者 Phase 0 既定，DECISION-LOG.md 2026-12-23）；每批一个安装包，仅 v0.20.0 装机（用户既定裁定）
- 产物定位：本轮功能池与批次划分的唯一交接依据，供架构师（已并行产出 `architecture.md`）、设计师、Spec 阶段逐特性引用
- 证据附录：`deliverables/expert-team-20/docs/research-evidence.md`（本文以 [E-n] 锚点引用；所有数据 2026-12-23 实抓）
- P0 合规声明：本文无 emoji 功能图标（图标一律文字描述，方案为仓库内统一 SVG 图标模块，由架构师按 `architecture.md` §6 锁定）；不推荐任何紫粉渐变主视觉；全文无空洞占位文案，逐条挂证据或标注「推断/未验证」。

---

## 1. 问题陈述

**谁、在什么场景、遇到什么痛点、现在怎么解决、为什么不行：**

用户（技术型个人知识工作者，本产品为单人自用）在 v0.16.4 已交付 82 项特性（C01–C82，`开发过程记忆.md` §二）后，真实库处于活跃状态：38 笔记 / 59 图 / 30 视频（33.3GB）/ 回收站 10 篇（`开发过程记忆.md` §六）。调研与现状对照暴露五类痛点：

1. **数据增长缺乏治理自动化**。已有 C06 一键全库备份（手动）与 C69 存储体检（媒体字节/孤儿文件），但无定时策略、无内容重复检测、无图片压缩——「本地数据不可替代」的安全焦虑（第一轮调研对思源卡片的判读原话，[E-5]）只被部分满足。媒体库已 33.3GB 且持续增长。
2. **知识「发现」层空白**。82 特性解决了「记好」（模板/双链/快收集）与「找好」（检索操作符/反链/历史），但「发现好」——隐式关联、图谱可视化、笔记摘要、周期性回顾——没有承载。第一轮观察池 12 项中 7 项至今未排期（C02 图谱、C07 闪卡、C08 嵌入块、C09 AI 辅助、C12 剪藏、C15 图标、C29 大库性能，[E-5] 核对表），当时以「待使用反馈复评」挂起，本轮即复评时点。
3. **AI 通道竞争已成型而本产品工具面静态**。思源（47,799*）仓库描述已改为「让人与智能体在此协作」且 topics 含 `ai-agent`/`mcp`，README 载「AI writing and Q/A chat via OpenAI API」[E-2.1]；TriliumNext（39,632*）载「Optional AI assistant… provider of your choice, including models running on your own hardware, and an MCP server for external AI tools」[E-2.3]；Cherry Studio（54,719*）、Khoj（38,518*）、SurfSense（17,556*）全部走「用户自配 OpenAI 兼容端点」形态 [E-3]；Notion 把 MCP 做成权限控制层叙事（"With Notion MCP, you decide what agents can and can't do"，[E-4.1]）。本产品 MCP 双端同源架构属第一梯队且更早（v0.1.0 即有），但工具面自 v0.15.0（14 工具）后未扩展，应用内智能为零。反面教训：Reor（8,523*，捆绑本地模型+向量库路线）已于 2025-05-13 归档停更 [E-3.5]——重模型内置路线不可持续。
4. **单文档工作区与大库热点路径设顶**。列表全量渲染、listAll 全量读、索引 persist 频率是既有热点路径（`architecture.md` §3 维度 5）；对照 TriliumNext「Scales well… upwards of 100,000 notes」[E-2.3] 与思源「Million-word large document editing」[E-2.1]，本产品万级库检索 <1s 的强项未延伸到「多任务并排」与「十万级规模」叙事。
5. **P0 图标治理欠账**。现有代码 11 处 emoji/符号图标（架构师盘点点位：ItemList.tsx:65/364/413/472/559、Sidebar.tsx:130、CommandPalette.tsx:204、FilterPanel.tsx:78、HistoryPanel.tsx:135、TemplateDialog.tsx:110、ViewerEditor.tsx:332，[E-5]），违反团队 P0 规则 1，属 v0.11.0 时期遗留（早于规则生效），本轮必须清偿。

**现状解决方式与不足**：用户目前靠手动整理 + 外部 Agent 经 MCP 通道补充智能。手动整理无法随库规模扩展；外部 Agent 缺少应用内体验（收集入口、即问即答、视觉发现），且 MCP 工具面静态导致外部 Agent 拿不到关联/摘要等高层上下文。

---

## 2. 目标用户

- **主要画像**：技术型个人知识工作者（即本产品用户本人）。25–45 岁，开发者/研究者背景；价值观：数据主权（纯 Markdown 本地文件、思源互通）、零依赖工程洁癖、单人单机场景；行为特征：大媒体库（视频/音频收藏与播放是日常）、中文界面、MCP 外部 Agent 重度使用方（Claude Code/ZCode 等经 stdio 或 127.0.0.1:37321 接入库）。
- **次要画像**：
  - 隐私敏感/内网场景用户——SurfSense「air-gapped, private AI」[E-3.4] 与 Khoj「private AI second brain」[E-3.3] 的受众画像，与本产品「应用自身行为绝不出网」边界（`architecture.md` §5 清单 1）同好；
  - 思源笔记用户——本产品已有双向同步，迁移/共存人群对「思源兼容口径」敏感（C86/OQ3 的裁定对象）；
  - 学术用户（观察级）——Zettlr「Zotero, JabRef integration」受众 [E-2.9]，本轮仅存观察候选 C114，不排期。
- **明确不服务**：多人协作团队（第一轮排除项维持）、移动端用户（Electron 桌面形态，排除项维持）、需要第三方插件生态的用户（零依赖文化，排除项维持）。

---

## 3. 竞品分析

口径：直接竞品 = 个人知识管理桌面产品（≥3，实列 13）；替代品 = 产品级/范式级参照（≥2，实列 12）。数据列均为 2026-12-23 GitHub API 实抓 [E-1]；定价仅录有证据者，未抓取者标「未获取」。

### 3.1 直接竞品矩阵

| 竞品 | Stars | 核心功能（实抓） | 优势 | 劣势/风险（证据标注） | 定价 |
|---|---:|---|---|---|---|
| 思源笔记 | 47,799 | 块级双链、自定义属性、SQL 嵌入、数据库表格视图、闪卡（riff）、网页剪藏、PDF 标注链接、AI via OpenAI API、Tesseract OCR、多标签分屏、加密笔记本、移动端、Docker、集市 [E-2.1] | 功能最全的中文开源同类；免费口径广（"Most features are free, even for commercial use"）；与本产品已互通（双向同步） | 同步及部分功能付费（README 原文"Some features are only available to paid members"，价格未获取）；数据为 .sy JSON 块结构非纯 Markdown（FAQ 原文），与本产品格式哲学相异；不支持第三方同步盘（FAQ 原文） | 免费+付费会员（细节未获取） |
| Logseq | 46,027 | 大纲出链、DB 版（SQLite）、RTC 实时同步、PDF 标注、任务管理、Markdown/Org 双格式、插件生态 [E-2.2] | 隐私+开源叙事强；图谱/双链成熟；任务管理与每日笔记习惯化 | DB 版官方警示"data loss is possible"（README 原文）并建议自动备份；open issues 917（全场第二）；文件版→DB 版迁移摩擦（官方建议专用测试图） | 免费+赞助（README 设 Sponsors 节） |
| TriliumNext | 39,632 | 任意深笔记树+克隆、9 种笔记类型（含 Excalidraw canvas/思维导图/关系图/PDF 查看器）、Collections 五视图（日历/表格/看板/geo/演示）、note hoisting、版本、属性+脚本、AI 助手（任意提供商含本地硬件）+MCP server、逐笔记加密、自托管同步、分享发布、ETAPI、10 万笔记规模、导入 OneNote/Notion/Evernote/Google Keep/Obsidian、Web Clipper [E-2.3] | 个人知识库形态覆盖面全场最广；AI+MCP 双通道明确；社区活跃（fork 承接 zadam 原作，README 设迁移指引节） | 多设备依赖自托管同步服务器（README 原文）；笔记存自有数据库（非纯 Markdown 文件形态，与本产品数据主权叙事相异——此句为形态对比判读） | AGPL-3.0 免费自托管 |
| Obsidian | 闭源（插件仓 24,383*） | 本地纯 Markdown、开放格式、数千插件/主题（Calendar/Kanban/Dataview/Outliner/Tasks 等被官网点名）、图谱、Canvas、Sync（E2EE+一年版本历史）、Publish、开放 API [E-2.4] | 生态规模天花板；「open file formats, so you're never locked in」叙事与本产品同频；插件机制成熟（community-plugins.json 收录制 [E-2.4]） | 核心闭源；Sync/Publish 为付费服务（价格未获取）；插件质量参差（生态事实，未逐条验证）；无官方中国生态承诺（推断） | 应用"Free without limits"；Sync/Publish 付费 |
| Joplin | 57,783 | E2EE 同步（Joplin Cloud/Dropbox/OneDrive）、全平台+终端应用、Web Clipper（Chrome/Firefox，存页面或截图）、插件+Extension API、富文本/Markdown 双编辑器、媒体/数学/图表、发布分享、开放格式 [E-2.5] | 同步方案全场最成熟（多后端+E2EE）；平台覆盖最广；剪藏形态多样（页面/截图） | 双编辑器轨道并存（官网原文"multiple text editors"）；同步依赖第三方服务或自家云；界面现代感弱（行业共识，本轮未独立验证） | 开源免费；Joplin Cloud 付费（价格未获取） |
| AFFiNE | 83,216 | 文档+无边画布双形态（"put any building block on an edgeless canvas"）、本地优先+实时协作、BlockSuite/y-octo(Rust CRDT)/OctoBase 自研栈、自托管、模板 [E-2.6] | Star 数全场第一；「比 Notion 和 Miro 更多」定位；本地优先+CRDT 技术叙事强 | 技术栈重（Electron+Rust+CRDT）；协作导向稀释单人价值（判读）；EE 未发布、CE/EE 双轨（README 原文） | CE 自托管 MIT；EE 未发布 |
| AppFlowy | 80,794 | AI 协作工作空间（"projects, wikis, and teams together with AI… without losing control of your data"）、Rust+Flutter 全平台 [E-1/E-2.7] | 数据自主+全平台（含移动）；Notion 替代头部心智 | AGPL；数据库/协作中心形态（定位语判读）；README 功能细节本次未逐条展开 | AGPL-3.0 免费 |
| Anytype | 9,241（anytype-ts） | 离线优先本地存储+可选 P2P 同步、零知识加密（any-sync）、可组合块（文本/数据库/看板/日历/自定义类型）、gRPC API+AI Agents、Web Clipper [E-2.8] | 加密与自持叙事极致；对象模型表达力强 | any-sync 自托管复杂度高（判读）；对象/类型概念学习成本（判读）；桌面仓 star 量级低于同类头部 | 开源（API license 字段 NOASSERTION，细则未抓取） |
| Zettlr | 14,056 | 学术写作工作台：Zotero/JabRef 引文集成、LaTeX/Word 模板、Pandoc/Textbundle 导出、snippets、Zettelkasten、全文检索 [E-2.9] | 学术引文工作流独家；发布级导出管线 | 学术 niche，通用知识管理弱（定位语"One-Stop Publication Workbench"判读） | GPL-3.0 免费 |
| Memos | 65,248 | 时间线碎记、自托管、三级共享控制（私有/亲友/公开）、Web Clipper（页面/选区/图片存 Markdown 带来源链接）、API+MCP server [E-2.10] | 极轻（Go 单体内）、剪藏→Markdown 管线完整、MCP 接入明确 | 非文档型知识库（无双链/图谱/数据库形态，定位差异） | MIT 免费自托管 |
| SilverBullet | 6,868 | Markdown+Lua「可塑知识库」、space scripts/页面模板/slash 模板、plugs API、同步 [E-2.11] | hackable 思想极端；slash 模板机制精巧 | 用户侧 Lua 运行时 = 代码执行安全面，与零依赖/安全边界不同构（判读） | MIT 免费 |
| Foam | 17,547 | VSCode 内 PKM（图谱可视化等，topics 实抓）[E-2.12] | 借势 VSCode 生态 | README 404 未获取到数据，机制不展开；依附编辑器的形态天花板 | 开源（API license NOASSERTION） |
| Outline | 41,657 | 团队知识库、实时协作、Markdown 兼容、Docker [E-2.13] | 团队 wiki 体验基准（"The fastest knowledge base for growing teams"） | 团队向、需服务器——对单人场景是替代品而非竞品 | 开源（API license NOASSERTION，细则未抓取） |

### 3.2 替代品与范式参照

| 参照 | 数据/证据 | 借鉴点（对本产品的「长」） |
|---|---|---|
| Notion | 官网实抓 [E-4.1] | 「知识库 = Agent 上下文供给层」主叙事；MCP 权限控制面（"you decide what agents can and can't do"）；多 Agent 共享上下文（ChatGPT/Claude/Cursor）——验证本产品 MCP 双端同源的路线正确性，权限粒度是工具面扩展方向 |
| Obsidian | 官网实抓 [E-2.4] | 图谱/Canvas 的信息架构（「Find hidden patterns in your thinking」）；插件收录制（community-plugins.json + manifest + releases 分发）对「内置扩展点」治理有参照意义；Sync 选择性同步粒度 |
| Flomo | 帮助文档实抓 [E-4.3] | 「record more ideas, not more complex articles」轻记录心智；每日回顾深度自定义；多端输入（Kindle/Raycast via API）——收集入口多元化的参照 |
| Joplin | 官网实抓 [E-2.5] | E2EE 同步的多后端抽象（Cloud/Dropbox/OneDrive 同构适配）；剪藏双形态（整页/截图） |
| NotebookLM | 官方页不可达；Bing 摘要+生态实抓 [E-3.6] | 来源锚定回答（Source-Grounded）、思维导图生成、音频概览（podcastfy 等生态印证）、多源类型（PDF/网站/YouTube/音频/Docs/Slides）——「引用锚定」是 AI 回答可信度的关键交互 |
| 腾讯 ima | 官网导航实抓 [E-4.7] | 「腾讯AI知识管家」定位+知识库/问答历史/发现广场结构；细节未获取到数据 |
| Wolai | 标题语实抓 [E-4.5] | 仅定位语；细节未获取到数据（第一轮记载：已被钉钉收购转企业方向 [E-5]） |
| 语雀 | 标语实抓 [E-4.6] | 仅标语；第一轮记载 yuque-ecosystem 21 个 MCP 工具 [E-5] 仍是「产品能力开放为 Agent 工具集」的参照 |
| Roam | 标语实抓 [E-4.8] | 仅"A note taking tool for networked thought"；细节未获取到数据 |
| AnythingLLM | 69,519* MIT [E-3.1] | MCP 兼容+多提供商适配+来源引用+定时任务；其内置 llama.cpp/Lemonade 引擎路线对我方为红线反例 |
| Cherry Studio | 54,719* AGPL [E-3.2] | 「本地知识库（文件/文件夹/网页）+会话/Agent 复用 + WebDAV 备份 + 语音」组合形态；4,229 open issues 的维护压力警示 |
| Khoj / SurfSense / Reor | 38,519* / 17,556* / 8,523*(归档) [E-3.3/3.4/3.5] | Khoj：任意 OpenAI 兼容端点+知识接地+定时简报；SurfSense：air-gap 边界设计（"The index stays on your disk, you pick the model"、"your original is never changed" 编辑纪律、MCP 插件默认关闭）；Reor：「人机互检」相关笔记思想 + 捆绑模型路线归档教训 |

### 3.3 差评与风险证据口径声明

本网络环境无法抓取应用商店评论区。差评维度以三类可验证证据替代并逐条标注：官方警示原文（Logseq「data loss is possible」）、生态事实（Reor 归档停更、Cherry Studio 4,229 open issues、Logseq 917 open issues）、第一轮调研记载（[E-5]）。未标注来源的体验评价一律不写入本 PRD。

---

## 4. 我们的差异化

用户为什么选本产品而不是竞品（逐条挂证据）：

1. **数据主权组合全场唯一**：纯 Markdown + front-matter + 媒体目录（notes/ + media/ + .kbmeta + .trash），任何工具可直接打开；同时经思源双向同步接入块级生态。对照：思源是 .sy JSON [E-2.1]、Trilium 是自有数据库 [E-2.3]、Obsidian 虽纯 Markdown 但核心闭源且 Sync 付费 [E-2.4]。「开放格式 + 思源互通」的 niche 组合判断沿自第一轮 §4.2（[E-5]），本轮竞品数据复核后依然成立。
2. **MCP 双端同源先发且持续**：应用与 MCP 进程共享同一批 core 服务与同一索引目录，写路径双端一致（`architecture.md` §1.5 三条保证）；外部 Agent 在应用关闭后可继续检索/写入（stdio 或 127.0.0.1:37321，仅本机绑定）。竞品中思源/Trilium/Cherry/AnythingLLM/Memos/Notion/语雀均在 2025–2026 押注 MCP [E-2/E-3/E-4]，本产品自 v0.1.0 即有、v0.15.0 达 14 工具——本轮 C94 工具面补强是维持领先的直接动作。本轮自身即是实证：本 PRD 与 `architecture.md` 均为外部 Agent 经数据面协作产出（`architecture.md` §5 原文「本轮已实证」）。
3. **零依赖工程纪律**：9 项运行时依赖全集（[E-5] package.json 实读）、原子写+mtime 乐观锁+路径穿越防护、v0.16.0 收官 1701/1701 测试、BugFix #1–#4 闭环记录（`开发过程记忆.md` §三/§四）。对照：AFFiNE 需 Rust+CRDT 栈 [E-2.6]、Reor 需 Ollama+Transformers.js+LanceDB 且已归档 [E-3.5]、AnythingLLM 需 llama.cpp/Lemonade [E-3.1]。
4. **个人媒体库一等公民**：视频/音频收藏、流式播放（kbmedia:// + Range）、倍速/续播/音量记忆、下载后台化（v0.16.3–0.16.4，`开发过程记忆.md` §二）；真实库 33.3GB 媒体。头部竞品几乎不把视频/音乐条目当一等公民管理（第一轮 §4.2 判断，[E-5]；本轮 Joplin「Images, videos, PDFs and audio files are supported」[E-2.5] 为媒体支持而非收藏管理形态，差异仍成立）。
5. **诚实的差距（不吹捧）**：无移动端（Trilium/思源/Logseq/Joplin/Obsidian 均有 [E-1/E-2]）；无实时协作（AFFiNE/Outline/Logseq RTC）；无第三方插件生态（Obsidian 数千插件）；无内置模型（Cherry/Khoj/AnythingLLM 有）；单人单机场景。这些是定位选择而非遗漏，本轮维持排除项不翻案（C112 白板/C107 P2P 类候选仅入观察池并标注张力）。

---

## 5. AI 知识库方向专项（本地优先 + 零新增依赖约束）

与 `architecture.md` §5 三形态完全对齐，本节补竞品证据与候选映射。

### 5.1 三种可行形态（证据对照）

| 形态 | 机制 | 竞品同构证据 | 本产品落点 |
|---|---|---|---|
| ① MCP 通道增强（主形态） | 外部 Agent 经 stdio / 127.0.0.1:37321 接 14 工具；应用只提供本地数据面，检索/摘要/问答由外部 Agent 的智能承担；应用零出网、零密钥 | Notion MCP 权限控制层 [E-4.1]；Trilium「MCP server for external AI tools」[E-2.3]；思源 topics `mcp`/`ai-agent` [E-2.1]；Cherry「Skills and MCP servers」[E-3.2]；AnythingLLM「MCP-compatibility」[E-3.1]；Memos「API and MCP server」[E-2.10]；语雀 21 工具（第一轮记载 [E-5]）；NotebookLM 生态亦有 notebooklm-mcp 3,457* [E-1] | C94 工具面补强（只读优先：隐式关联/批量摘要上下文/导出包）；数据边界：MCP 仅绑定 127.0.0.1（`architecture.md` §5 清单 2） |
| ② 应用内用户自配 OpenAI 兼容端点（辅形态，opt-in） | 设置新增 ai 段（baseUrl/model/apiKey）；原生 fetch + ReadableStream 自解析 SSE 流式；RAG = 既有倒排索引 top-k 检索 + 提示词拼装 + 流式回答 + 引用笔记链接 | 思源「AI writing and Q/A chat via OpenAI API」[E-2.1]；Trilium「provider of your choice, including models running on your own hardware」[E-2.3]；Cherry「add custom compatible services」+ Ollama/LM Studio [E-3.2]；Khoj「any OpenAI-compatible API」[E-3.3]；SurfSense「Any OpenAI-compatible API, or a local one」+「you pick the model」[E-3.4]；Reor「connect to an OpenAI-compatible API」[E-3.5] | C95 AI 问答面板 + C96 选区处理；纪律（`architecture.md` §5 形态②）：默认关闭、启用即披露「内容将发送至你配置的端点」、发送前请求预览、apiKey 存 userData/config.json 敏感段（思源 Token 同款脱敏先例）、绝不入 .kbmeta（随库走会被备份/同步带出）、须走 OQ4 用户裁定 |
| ③ 零模型本地启发式（底座） | 复用既有倒排索引（2-gram 分词）+ wiki-links/wiki-refs 共享模块 + front-matter 元数据做共现/重叠计算，零出网零密钥 | Reor「related notes connected automatically via vector similarity」的轻量替代 [E-3.5]——Reor 用向量库+LanceDB（红线不可学），本产品用共现算法同达「自动关联」体验；SurfSense「The index stays on your disk」边界同构 [E-3.4] | C88 智能相关（共链/共标签/token 重叠）、C92 摘录式摘要（首句/词频选句）、C90 重复检测（token 重叠率）——三者均为 shared 纯函数模块（方案 B 路线，`architecture.md` §2） |

### 5.2 不可行形态清单（零新增依赖红线逐项判定）

| 形态 | 竞品做法 | 不可行原因 | 替代 |
|---|---|---|---|
| 内置本地模型推理 | AnythingLLM 内置 llama.cpp/Lemonade [E-3.1]；Reor 内置 Ollama 交互+Transformers.js [E-3.5] | 引擎/模型运行库均为新依赖（红线）；Reor 归档证明即便 8.5k star 也难以为继 [E-3.5] | 形态②用户自配端点（本地跑 Ollama 等由用户侧承担，应用只发 fetch） |
| 向量库语义检索 | Reor LanceDB [E-3.5]；Khoj/SurfSense 向量索引 [E-3.3/3.4] | 向量库为第三方依赖；嵌入模型需推理端 | 既有倒排索引（词汇匹配，万条 <1s）+ 形态③共现算法；如用户端点提供 embeddings API，未来经形态②通道可选（不入本轮池） |
| PDF/Office 全文解析入检索 | 思源 CLI「Search inside asset files (PDF/Word/Excel…)」[E-2.1]；Cherry「Process PDF, Office documents…」[E-3.2] | 解析库（pdf 解析器/office 解析器）均为新依赖 | 不做；PDF 仅维持媒体条目+导出既有能力（C57/C63） |
| OCR 图片文字 | 思源 Tesseract OCR [E-2.1]；Cherry OCR [E-3.2]；SurfSense「OCR reads Latin, Chinese and Japanese script」[E-3.4] | Tesseract 系依赖；Windows 内置 OCR 需经 PowerShell 桥接，属 hacky 通道且版本碎片化 | 不入本轮池；如用户强需求，按 `architecture.md` §2 方案 C 极端豁免流程单独提请 |
| 语音识别转写（网络 STT） | Cherry「speech recognition… including local models」[E-3.2]；Khoj「chat by voice」[E-3.3] | Chromium Web Speech Recognition 走 Google 服务器（出网红线，且 Electron 内不可靠）；本地转写需模型依赖 | C98 语音备忘首版仅「录音（MediaRecorder 原生）→ media/audio 存档」；转写如要做只经形态②用户自配端点（opt-in） |
| NotebookLM 式音频文件生成 | NotebookLM Audio Overviews（官方页未获取，生态佐证 [E-3.6]）；SurfSense 播客「voiced on your machine by default」[E-3.4] | 音频文件合成需 TTS 引擎依赖；Web Speech Synthesis 可发声但录制导出复杂 | C97 首版仅「系统语音朗读」（speechSynthesis 原生，Windows 系统音源本地）；文件导出留观察 |

### 5.3 数据不出本地边界（对齐 `architecture.md` §5 绝对清单，逐条可验收）

1. 应用自身行为永不主动出网（现状唯一对外网络行为均为用户显式配置/触发：思源同步、yt-dlp 引擎下载、链接条目标题抓取）；
2. MCP 服务仅绑定 127.0.0.1，不暴露局域网；
3. 笔记正文/媒体/.kbmeta 不出本地，除非用户显式触达外部端点（形态② opt-in 时按「发送前披露」执行）；
4. 密钥类（AI apiKey、思源 Token）只存 userData（机器本地、Git 不追踪、不进备份白名单），绝不进知识库根目录；
5. 本轮新增：行为统计（§12 埋点）默认关闭、仅落 userData、绝不出网、绝不入库。

---

## 6. 功能池候选（32 项，C83–C114）

### 6.0 编号与去重总口径

- 既有 C01–C82 语义来源：`开发过程记忆.md` §二版本时间线（C33–C82 逐条可对应）+ `iteration-20/roadmap.md` 批次映射（C01–C32）+ `iteration-20/market_research.md` 候选定义（[E-5]）。C 号与特性名的精确对应以各批 prd.md 为准，本 PRD 去重论证以特性语义为单位。
- 第一轮观察池 12 项的兑现核对（[E-5]）：C17→C50、C21→C46、C26→C58、C32→C49+C65、C30→部分（C44 应用内快收集；系统级托盘形态未实现）；**未实现 7 项**（C02/C07/C08/C09/C12/C15/C29）在本池以「复评」标注并附本轮新证据，编号另起 C83+ 不复用旧号（避免跨轮语义漂移）。
- 与第一轮 7 排除项的关系：涉及张力者（C84 数据库视图 vs「完整块数据库」、C95/C96 vs「内嵌 AI/在线服务」、C104 vs「发布到网络」、C107 vs「P2P 多设备同步」、C112 vs「白板手写」）逐条标注范围差异与裁定要求，不静默翻案。
- RICE 口径适配声明：本产品为单人自用，Reach 维度按 pm.md 原义（每季度受影响用户数）无意义，重定义为「该特性覆盖用户日常使用场景的广度（1=极少触达，10=全场景日常）」；Impact/Confidence/Effort 沿用 pm.md 标准档。Score = R×I×C/E。

### 6.1 候选总表（按 Score 降序）

| 编号 | 候选 | 来源（证据锚点） | R | I | C | E | Score | 批次 | 状态 |
|---|---|---|---:|---|---:|---:|---:|---|---|
| C91 | 定时备份与保留策略 | Logseq 官方备份警示 [E-2.2]；Cherry WebDAV 备份 [E-3.2]；C06 增强 | 7 | 2 | 80% | 3 | 3.73 | 批1-② | 排期 |
| C88 | 智能相关笔记（零模型共现） | Reor 自动关联思想轻量替代 [E-3.5]；SurfSense 磁盘索引边界 [E-3.4] | 8 | 2 | 80% | 4 | 3.20 | 批1-④ | 排期 |
| C110 | 图标体系统一（治理项） | 架构师 §6 建议+11 处点位 [E-5]；P0 规则 1；第一轮 C15 复评 | 8 | 1 | 100% | 3 | 2.67 | 批1-① | 排期（治理） |
| C94 | MCP 工具面补强（只读优先） | Notion MCP 管控 [E-4.1]；Trilium MCP server [E-2.3]；Memos API+MCP [E-2.10]；C49/C65 后续 | 6 | 2 | 80% | 4 | 2.40 | 批3-① | 排期 |
| C101 | 周度回顾视图 | Flomo 每日回顾自定义 [E-4.3]；行业周回顾实践 | 6 | 2 | 80% | 4 | 2.40 | 批4-③ | 排期 |
| C83 | 属性编辑器（front-matter 自定义属性） | 思源 Custom attributes [E-2.1]；Trilium attributes [E-2.3]；Anytype Types [E-2.8]；Notion 属性面板（第一轮记载 [E-5]） | 7 | 2 | 80% | 5 | 2.24 | 批1-③ | 排期 |
| C99 | 多标签页与分屏 | 思源「Multi-tab, drag and drop to split screen」[E-2.1]；Cherry tabs+detached windows [E-3.2] | 8 | 2 | 80% | 6 | 2.13 | 批4-② | 排期 |
| C100 | 大库性能（虚拟滚动/按需加载） | Trilium 10 万笔记规模 [E-2.3]；思源百万字编辑 [E-2.1]；第一轮 C29 复评 | 8 | 2 | 80% | 6 | 2.13 | 批4-① | 排期 |
| C92 | 摘录式自动摘要（零模型） | NotebookLM 摘要理念 [E-3.6]；检索 snippet 既有基础（`architecture.md` §1.6） | 7 | 1 | 80% | 3 | 1.87 | 批1-⑤ | 排期 |
| C95 | AI 问答面板（用户自配端点，opt-in） | 思源 AI via OpenAI API [E-2.1]；Trilium AI 助手 [E-2.3]；Cherry/Khoj/SurfSense/Reor 端点形态 [E-3]；第一轮 C09 复评（范围收窄） | 7 | 3 | 50% | 6 | 1.75 | 批3-② | 排期（OQ4） |
| C87 | 文内查询块 | 思源 SQL query embed [E-2.1]；Obsidian Dataview（官网点名插件 [E-2.4]）；search-syntax.ts 复用（`architecture.md` §1.4） | 5 | 2 | 80% | 5 | 1.60 | 批2-③ | 排期 |
| C93 | 图片本地压缩 | 媒体库治理（33.3GB 实库，`开发过程记忆.md` §六）；行业通用痛点 | 6 | 1 | 80% | 3 | 1.60 | 观察 | 备选 |
| C103 | 导入生态扩展（.enex/Notion 包） | Trilium 六源导入 [E-2.3]；Joplin enex topic [E-2.5]；C10 格式面扩展 | 5 | 2 | 80% | 5 | 1.60 | 观察 | 备选 |
| C105 | 闪卡与间隔重复 | 思源 Flashcard+riff [E-2.1]；第一轮 C07 复评（Logseq 闪卡两轮均未获证，不引用） | 5 | 2 | 80% | 5 | 1.60 | 批4-④ | 排期（OQ5） |
| C96 | AI 选区处理（摘要/扩写/翻译） | Cherry 翻译工具 [E-3.2]；思源 AI writing [E-2.1] | 6 | 2 | 50% | 4 | 1.50 | 批3-③ | 排期（依赖 C95） |
| C102 | 全局收集窗（托盘+独立小窗） | Flomo 轻记录心智 [E-4.3]；Cherry Quick Assistant [E-3.2]；C44 形态扩展 | 7 | 2 | 50% | 5 | 1.40 | 批3-⑤ | 排期 |
| C106 | 笔记加密（单篇级） | Trilium per-note encryption [E-2.3]；思源加密笔记本密文 [E-2.1]；Anytype 零知识 [E-2.8]；Joplin E2EE 理念 [E-2.5] | 5 | 2 | 80% | 6 | 1.33 | 批4-⑤ | 排期（OQ6） |
| C89 | 关系图谱可视化 | Obsidian graph 官网原文 [E-2.4]；Trilium note maps [E-2.3]；Logseq graph topic [E-2.2]；第一轮 C02 复评 | 8 | 1 | 80% | 5 | 1.28 | 观察 | 备选（C88 的可视化延伸） |
| C85 | 日历视图 | Trilium Collections calendar [E-2.3]；Obsidian Calendar 插件（官网点名 [E-2.4]） | 6 | 1 | 80% | 4 | 1.20 | 批2-① | 排期 |
| C90 | 重复/相似笔记检测 | 库健康延伸（C69 存储体检同族）；行业通用痛点 | 6 | 1 | 80% | 4 | 1.20 | 观察 | 备选 |
| C108 | 模板斜杠命令与变量增强 | SilverBullet slash templates [E-2.11]；思源 Template snippet [E-2.1]；Zettlr snippets [E-2.9]；C04 增强 | 6 | 1 | 60% | 3 | 1.20 | 批2-⑤ | 排期 |
| C109 | 网页剪藏快照 | 思源 Web clipping [E-2.1]；Joplin clipper [E-2.5]；Memos clipper [E-2.10]；Trilium clipper [E-2.3]；第一轮 C12 复评 | 7 | 2 | 50% | 6 | 1.17 | 批3-④ | 排期 |
| C84 | 数据库轻量视图（表格/看板投影） | 思源 Database Table view [E-2.1]；Trilium Collections table/kanban [E-2.3]；AppFlowy/Anytype 多视图 [E-2.7/2.8]；第一轮排除项张力（OQ2） | 8 | 2 | 50% | 7 | 1.14 | 批2-② | 排期（OQ2） |
| C98 | 语音备忘（录音存档） | Cherry 语音 [E-3.2]；Khoj voice chat [E-3.3]；MediaRecorder 原生能力 | 5 | 2 | 50% | 5 | 1.00 | 观察 | 备选 |
| C86 | 块级引用与嵌入 | 思源 Block-level reference [E-2.1]；Tana 节点引用单源多处（第一轮 [E-5]）；第一轮 C08 复评（OQ3 口径） | 6 | 1 | 80% | 5 | 0.96 | 批2-④ | 排期（OQ3） |
| C104 | 全库本地静态站点生成 | Obsidian Publish 理念（本地生成范围）[E-2.4]；Trilium sharing [E-2.3]；Zettlr Pandoc [E-2.9]；第一轮排除项张力 | 4 | 2 | 50% | 5 | 0.80 | 观察 | 观察池 |
| C97 | 音频概览（系统语音朗读） | NotebookLM Audio Overviews 生态 [E-3.6]；SurfSense 本机发声 [E-3.4]；Cherry TTS [E-3.2] | 3 | 2 | 50% | 4 | 0.75 | 观察 | 观察池 |
| C107 | E2EE 远程加密备份（WebDAV/S3） | Joplin E2EE 多后端 [E-2.5]；Cherry WebDAV [E-3.2]；Anytype 自托管 [E-2.8]；Trilium 自托管同步 [E-2.3]；第一轮排除项张力 | 5 | 2 | 50% | 8 | 0.63 | 观察 | 观察池 |
| C113 | 思维导图（大纲→图渲染） | AFFiNE mindmap [E-2.6]；Trilium mind maps [E-2.3]；NotebookLM 思维导图摘要 [E-3.6] | 5 | 1 | 50% | 5 | 0.50 | 观察 | 观察池 |
| C111 | PDF 标注链接 | 思源 PDF Annotation link [E-2.1]；Logseq PDF annotation [E-2.2] | 5 | 1 | 50% | 6 | 0.42 | 观察 | 观察池（文本层提取不可行已披露） |
| C114 | 引文与参考文献管理 | Zettlr Zotero/JabRef [E-2.9]；Heptabase Zotero/Readwise（第一轮 [E-5]） | 3 | 1 | 50% | 6 | 0.25 | 观察 | 观察池 |
| C112 | 画布白板 | AFFiNE edgeless canvas [E-2.6]；Obsidian Canvas [E-2.4]；Trilium Excalidraw canvas [E-2.3]；第一轮排除项（白板手写）张力 | 4 | 1 | 50% | 9 | 0.22 | 观察 | 观察池（建议维持排除） |

### 6.2 候选详述（来源 / 学习点 / 去重论证 / 可行性初判）

**批 1 · 可信底座与发现（v0.17.0）**

- **C110 图标体系统一（治理项）**。学习点：P0 规则 1 的存量清偿 + 视觉一致性（第一轮 C15「自绘 SVG sprite，线条风格一致，零依赖」[E-5]）。去重：C13 设计 token 管色彩/尺度不管图标；C15 为第一轮观察池未实现项，本轮复评并另起新号。可行性：高——内联 SVG 单套模块（架构师建议落 `src/renderer/lib/icons.tsx`，`architecture.md` §6），替换 11 处点位，纯视觉零行为，须过 tokens/暗色走查；数据影响无；MCP 无；性能无；基线冲突：tokens 13 例受保护（只增不改）。RICE 中 C=100%（点位已盘点、方案已给）。OQ1：独立治理迭代（BugFix #1–#4 先例）vs 并入批 1 特性位（本 PRD 推荐后者，保 20 特性额度完整）。
- **C91 定时备份与保留策略**。学习点：Logseq 官方把「automated backups」写进数据丢失警示 [E-2.2]——备份自动化是数据焦虑的根治项；Cherry「local and WebDAV backup options」[E-3.2] 验证备份产品化形态。去重：C06 提供手动一键备份/还原（manifest 校验+四重兜底，`architecture.md` §1.3）；本候选新增定时策略（每日/每周可配）+保留 N 代滚动+成败披露，不改备份格式（manifest 兼容），与 C06 是「能力 vs 策略」关系。可行性：高——BackupService 复用 + 调度（主进程定时器，先例：思源同步 30s 防抖调度）；数据影响：.kbmeta/prefs 或 config 新键（扩展级，prefs bump 版本先例 C46）；MCP 无；性能：备份窗口避让编辑（与 history 快照联动提示）；基线冲突：backup 族非受保护清单但须新增测试。E=3（S-M 级）。
- **C83 属性编辑器**。学习点：思源「Custom attributes」、Trilium「Note attributes can be used for note organization, querying and advanced scripting」、Anytype「custom Types」[E-2.1/2.3/2.8]——属性是结构化的一等公民，本产品 front-matter 已有 id/title/tags/timestamps 固定键（FRONTMATTER_KEYS，`architecture.md` §1.3），用户无法可视扩展。去重：C28 组合过滤是只读查询、C40 标签治理是标签维度、C04/C79 模板是内容骨架——均非属性编辑；第一轮观察池无对应项，全新。可行性：中——UI 层纯 React 表单；关键约束：自定义属性入 front-matter = FrontmatterCodec 变更（`architecture.md` §3 维度 3「变更」档：新键须过严格校验 frontmatter.ts:56-94），**须回架构师复核**（流程 OQ7）；备选 .kbmeta 存储获三重隔离但属性对思源/外部工具不可见（体验损失，不推荐）。MCP 影响：属性变化须进索引 Doc 或 list 输出（只读级）。性能：属性面板按需读，不入热点路径。E=5（M 级：core 扩展+IPC+UI）。
- **C88 智能相关笔记（零模型共现）**。学习点：Reor「Related notes are connected automatically via vector similarity」+「RAG app with two generators: the LLM and the human」（编辑者侧栏展示语料检索结果）[E-3.5]——人机互检思想；本产品用共现算法实现同体验且零依赖（Reor 用 LanceDB 是红线反例，其归档是可持续性问题实证）。去重：C01 反链面板是显式链接（[[wiki]]），本候选是隐式关联（共链邻居的邻居/共标签/token 重叠度），wiki-links.ts 共享模块可扩展（`architecture.md` §1.4）；C31 悬浮预览是展示形态非推荐。全新。可行性：高——shared 纯函数模块（方案 B），输入既有索引+wikipedia 链接数据，输出 top-N 相关+理由标注（共现维度可解释，对齐 ai-native 规范「AI 黑盒透明化」——虽是零模型，理由化呈现同受用）；数据影响无（只读计算+渲染层缓存可选）；MCP 影响：可作 C94 get_related 工具的数据源；性能：全库共现计算须增量/异步（避开 listAll 热点，`architecture.md` §3 维度 5）；基线冲突：无。E=4。
- **C92 摘录式自动摘要（零模型）**。学习点：NotebookLM 的摘要/来源锚定理念 [E-3.6] 的零模型降级形态；既有检索 snippet 机制（SNIPPET_RADIUS ±60 字符，`architecture.md` §1.6）证明「片段抽取」管线可用。去重：C35 字数/阅读时长是统计量非内容摘要；检索 snippet 是查询时命中片段非笔记级常驻摘要。全新。可行性：高——shared 纯函数（首句优先+词频选句+标题词权重，中文 2-gram 分词复用 tokenizer.ts）；数据影响：摘要缓存建议 .kbmeta/summaries/（三重隔离+随备份白名单走，`architecture.md` §1.7/§5），front-matter summary 键为备选（变更级，须复核）；MCP 影响：可作 C94 批量上下文工具数据源；性能：逐篇计算须缓存+mtime 失效（增量），首次全库计算异步分片。E=3（S 级）。

**批 2 · 结构化组织（v0.18.0）**

- **C85 日历视图**。学习点：Trilium Collections 把笔记组呈现为 calendar/table/kanban/geomap/presentation 五视图 [E-2.3]——「同一数据多种投影」思想；Obsidian Calendar 插件被官网点名 [E-2.4] 验证需求。去重：C41 每日笔记是创建入口、C33 列表排序是行序、C25 置顶/最近是导航——无时间维度投影。全新。可行性：高——纯渲染层（React 日历网格 + 既有 list 数据按 createdAt/updatedAt/dailyNote 日期投影）；数据影响无；MCP 无；性能：投影计算 O(n) 一次性，万级库可承受（与 C100 协同）。E=4。
- **C84 数据库轻量视图（表格/看板投影）**。学习点：思源 Database「Table view」免费开放 [E-2.1]、Trilium Collections table/kanban [E-2.3]、Anytype「databases, kanban, calendar & custom Types」[E-2.8]、AppFlowy 多视图——结构化投影已是头部标配。去重与排除项张力：第一轮明确排除「完整块数据库（关系/汇总/自动化/多视图看板）」，理由「与纯 Markdown 哲学冲突，L 级工作量收益不明」[E-5]。本候选范围收窄：视图是只读投影 + 经 C83 属性的行内编辑，笔记本体仍是 Markdown 文件，不做对象模型/关系/汇总/自动化——与排除理由的范围差异须在 OQ2 向用户明示确认。另与 C28（查询过滤）、C42（待办聚合）、C50（列表密度）均不同维。可行性：中——依赖 C83（批 1 已排）；纯 React 表格/看板；数据影响：属性键（随 C83 变更档）；性能：视图切换须防全量重渲（与 C100 虚拟滚动协同）；基线冲突：无。E=7（本轮最大单项，M-L 级，按 `architecture.md` §3「L 级须拆分或降范围」纪律，首版范围=表格+看板两视图，日历已独立为 C85）。
- **C87 文内查询块**。学习点：思源「SQL query embed」[E-2.1]、Obsidian Dataview（官网点名插件 [E-2.4]）——把查询结果持久嵌入笔记。去重：C53/C64 检索操作符是全局搜索栏语法、C28 是临时过滤面板——文内持久查询块全新。可行性：中高——查询语法复用 search-syntax.ts 共享 AST（tag:/type:/task:/引号/-，`architecture.md` §1.4「C66 迁移后 MCP 进程可达」证明双端同源管线成熟）；语法载体为正文标记（如 `::query::` 或代码块约定），渲染层解析替换为结果列表（点击跳转）；思源兼容：标记在思源侧退化为纯文本（优雅降级，OQ 级口径提示）；数据影响：正文新语法（扩展级，FrontmatterCodec 不涉）；性能：查询块渲染走既有 SearchService。E=5。
- **C86 块级引用与嵌入**。学习点：思源「Block-level reference and two-way links」+「Block ref and embed」导出 [E-2.1]、Tana「节点引用单源多处：改一处处处同步」（第一轮记载 [E-5]）——块粒度单源多处。去重：C01 是笔记级双链+反链面板；C45 未解析双链点击创建；块级锚点+嵌入渲染全新（第一轮 C08 观察池复评）。可行性：中高——wiki-refs.ts 引用扫描已有（`architecture.md` §1.4）；锚点语法与思源 ((block-id)) 的兼容/转换口径是前置 OQ3（第一轮对 C01 曾留同类裁定点，[E-5] roadmap 原文）；嵌入渲染 = 引用目标片段内联展示（渲染层，既有 rehype 管线）；数据影响：正文新语法（扩展级）；MCP 影响：get_note/get_backlinks 可返回块级锚信息（只读级）；性能：锚点解析增量。E=5。
- **C108 模板斜杠命令与变量增强**。学习点：SilverBullet「slash templates」[E-2.11]、思源「Template snippet」、Zettlr「Snippets allow you to automate insertion of boilerplate code」[E-2.9]。去重：C04 笔记模板（3 内置+自定义，v0.10.0）、C79 默认模板（v0.16.0）已存在——本候选是「/ 命令插入 + 模板变量（{{date}}/{{title}} 自动填充）」增强维度；诚实标注：若现有模板插入体验已覆盖部分场景，本项为增强而非全新，故 C=60%。可行性：高——TemplateService 复用（.kbmeta/templates 独占写惯例，`architecture.md` §1.7）；渲染层斜杠菜单（命令面板 Ctrl+K 交互先例 C22）；数据影响无。E=3。

**批 3 · 智能与收集（v0.19.0）**

- **C94 MCP 工具面补强（只读优先）**。学习点：Notion「With Notion MCP, you decide what agents can and can't do」权限控制层 [E-4.1]；语雀 yuque-ecosystem 21 工具（第一轮 [E-5]）；Trilium「MCP server for external AI tools」[E-2.3]；Memos「API and MCP server connect Memos to your own scripts and AI tools」[E-2.10]。去重：C49（11→13 工具）、C65（13→14 get_forwardlinks）是工具数量扩展且已交付；本候选是能力面补强——候选工具集：get_related（C88 共现数据源）、get_summaries（C92 批量摘要上下文）、get_vault_stats（库统计供 Agent 报告）、工具粒度只读/写权限开关（Notion 管控思想落地）。第一轮 C32 观察池复评（部分兑现后剩余面）。可行性：高——tools-read.ts 注册表先例成熟（`architecture.md` §1.5「工具定义先登记注册表再由实例重放」）；shared 纯函数复用（C49/C66 先例）；mcp-tools.test.ts 契约同步（受保护契约，只增不改）；README 工具清单同步更新；数据影响无（只读）；性能：新工具不入写热点。E=4。
- **C95 AI 问答面板（用户自配端点，opt-in）**。学习点：§5.1 形态②全组证据（思源/Trilium/Cherry/Khoj/SurfSense/Reor 六家同构 [E-2/E-3]）+ NotebookLM「Source-Grounded 引用锚定」交互 [E-3.6]（回答附笔记引用链接，点击跳转——可信度关键）。去重：第一轮排除「内嵌 AI 模型/在线 AI 服务」[E-5]——本候选不内嵌模型、不默认在线、是用户显式 opt-in 接入层，范围差异已由架构师 §5 形态②预留（「若 PM 池强需求落地…单独走 OQ 裁定」），C9 观察池复评；与 MCP 通道（外部 Agent 拉取）不重叠——本候选是应用内即问即答体验。可行性：中高——原生 fetch+ReadableStream SSE 自解析（`architecture.md` §2 已载 SSE 流式解析自研能力先例）；RAG 管线 = SearchService top-k（既有）+ 提示词拼装 + 流式渲染（ai-native 规范 5 态覆盖：加载/空/错误/有值/边界）；密钥纪律：userData/config.json 敏感段 + AppConfigPublic 脱敏（思源 Token 先例 ipc.ts:303-307）+ 绝不入 .kbmeta；出网披露交互（首次启用警告+每次发送前预览可展开）；数据影响：config 新可选段（零键增量惯例，main/index.ts:120-124 先例）；MCP 无；性能：流式渲染独立于笔记主链。E=6。C=50%（OQ4 裁定前不确定性）。
- **C96 AI 选区处理**。学习点：Cherry「Translate text and documents」+ 选区工具 [E-3.2]；思源 AI writing [E-2.1]。去重：全新（依赖 C95 通道）。可行性：中高——阅读区/编辑器选区 → 动作菜单（摘要/扩写/翻译/自定义指令）→ 复用 C95 流式管线 → 结果以「插入为新笔记/替换选区/仅预览」三态落地（SurfSense「your original is never changed」编辑纪律 [E-3.4]：默认不改动原文，替换须显式确认）。E=4。
- **C109 网页剪藏快照**。学习点：四家竞品同有剪藏且形态各异——思源 Web clipping [E-2.1]、Joplin「save web pages or take screenshots as notes」[E-2.5]、Memos「saves pages, selections, and images to your memos as Markdown with a link to the source」[E-2.10]、Trilium Web Clipper [E-2.3]。学习「正文级存档 + 来源链接」而非仅元数据。去重：C02 链接收藏（v0.1.0）是元数据级（自动抓题/摘要）；本候选把正文快照存为 Markdown 笔记（含媒体本地化，复用 C10 导入管线）——第一轮 C12 观察池复评（当时判「零依赖下可读性提取难」影响低-中）。可行性：中——关键风险即提取质量：main 进程 fetch HTML（用户触发）→ renderer 侧 DOMParser+自写正文提取（既有 rehype 管线转 Markdown 可复用）→ 失败降级为既有 C02 元数据行为（不劣化）；范围控制：首版支持常见文章结构，通用性不承诺；数据影响：新笔记类型走既有 Markdown 管线（无）；性能：抓取/提取异步不阻塞。E=6。C=50%（提取质量风险）。
- **C102 全局收集窗（托盘+独立小窗）**。学习点：Flomo「record more ideas, not more complex articles」+「Fast and powerful input via Kindle, Raycast, etc. based on API」[E-4.3]——收集入口多元化与零摩擦；Cherry「Quick Assistant」[E-3.2]。去重：C44 快速收集（v0.13.0）是应用内 Ctrl+J 形态；本候选是系统级托盘图标+独立小窗（应用非前台时可收集，Electron Tray+次级 BrowserWindow 原生能力）；C30 第一轮观察池「快速捕捉收件箱」的未兑现部分（[E-5] 核对：C30 仅部分兑现为 C44）。可行性：中——单实例锁下托盘窗为同进程次级窗口（endgame 总账「单实例锁下第二实例秒退」教训适用：不得起第二实例进程）；收集落库走 NoteService 写路径（MCP 双端同源纪律）；收件箱语义（未整理区）可复用标签或置顶区，OQ 级交互裁定。E=5。C=50%（系统级交互平台差异风险）。

**批 4 · 工作区与收官（v0.20.0，装机版）**

- **C100 大库性能**。学习点：Trilium「Scales well in both usability and performance upwards of 100 000 notes」[E-2.3]、思源「Million-word large document editing」[E-2.1]——规模叙事是头部竞品明示卖点；本产品检索 <1s（万条）是强项但列表渲染/listAll 全量读/索引 persist 是热点（`architecture.md` §3 维度 5）。去重：第一轮 C29 观察池复评（「列表虚拟滚动、长文按需加载」当时未排期）；C33 列表排序是语义非性能。全新（性能项）。可行性：中高——列表虚拟滚动（渲染层自研，IntersectionObserver/滚动窗口计算，零依赖）；长文按需加载（分片渲染）；索引启动耗时与 persist 频率须实测基线先行（万级库重建耗时评估，INDEX_FILE_VERSION 不轻动——变更即全量重建，`architecture.md` §3 维度 3）；性能影响：全局（热点路径重构，须先测后改，受保护基线 note-service 30 例零弱化）；数据影响无。E=6。第一轮 C29 判 M 级，本轮因叠加虚拟滚动+按需加载+索引启动三项升 E=6，首版范围可拆分（虚拟滚动先行）。
- **C99 多标签页与分屏**。学习点：思源「Multi-tab, drag and drop to split screen」[E-2.1] 原文、Cherry「Work across tabs and detached windows, with window pinning, Quick Assistant」[E-3.2]——多任务是知识库重度使用的刚需形态。去重：C78 窗口尺寸记忆是单窗口属性、C19 焦点模式是单篇沉浸、C20 沉浸阅读非多任务。全新。可行性：中高——渲染层多视图状态机（标签模型：打开集合/激活/分屏布局，纯 React+CSS grid）；与 C100 协同（多标签放大渲染压力，虚拟滚动是前置——批次内顺序 C100 先于 C99）；拖拽分屏交互（既有拖拽增强 C58 管线可参照）；数据影响：标签布局持久化走 prefs 新键（扩展级，PREFS_VERSION bump 先例）；性能：多视图并存时非激活视图降载。E=6。
- **C101 周度回顾视图**。学习点：Flomo「Deep customization of your daily reviews」[E-4.3]——回顾 customizable 是留存机制核心；行业周回顾（weekly review）实践是个人知识管理成熟习惯。去重：C41 每日笔记是记录入口、C36 随机回顾是单篇随机抽取、C42 待办聚合是任务维度、C25 最近/置顶是导航——「周期性聚合视图」全新。可行性：高——数据源全既有：history 快照（.kbmeta/history 时间序，HistoryService）、prefs recent、random-review.ts 共享模块、todo-extract.ts；周聚合页 = 本周新增/编辑/回顾计数 + 待办完成 + 随机回顾队列入口 + 空态文案（EmptyState 体系 C16 先例）；数据影响：无（只读聚合）；MCP 无；性能：只读 O(周窗)。E=4。
- **C105 闪卡与间隔重复**。学习点：思源「Flashcard spaced repetition」+ 独立子项目 riff（「Spaced repetition」）[E-2.1]——免费开放且工程独立，证明该形态在中文知识管理用户中成立；第一轮对 Logseq 闪卡两轮均未获直接证据 [E-5/E-6]，故本候选证据锚定思源而非 Logseq（诚实口径）。去重：C36 随机回顾是无排期随机抽取，本候选是「标记卡片→评分→间隔排期→今日队列→记录留存」闭环（SM-2 简化调度器，shared 纯函数）；C04 模板非卡片。第一轮 C07 观察池复评（当时判「学习场景未被确认，功能重」影响低-中、工作量 L——本轮范围控制：首版仅笔记级卡片+三档评分+每日队列，不做媒体卡/牌组管理/卡片编辑期）。可行性：高（调度算法 S 级）但有一处口径裁定（OQ5）：卡片标记载体——front-matter 键（数据影响「变更」级，须架构师复核）vs 正文标记（思源侧退化纯文本，优雅降级）；复习进度跨设备存储——.kbmeta（不同步，单机可接受）vs front-matter（随思源同步，语义污染）；单人单机场景建议 .kbmeta + 披露。数据影响：视 OQ5 裁定。MCP 影响：可增 list_due_cards 只读工具（C94 族）。性能：调度计算 O(卡数)，非热点。E=5。
- **C106 笔记加密（单篇级）**。学习点：Trilium「Strong note encryption with per-note granularity」[E-2.3]、思源加密笔记本（「encrypted notebooks store them as ciphertext」FAQ 原文 [E-2.1]）、Anytype「Zero-knowledge encryption」[E-2.8]、Joplin E2EE 理念 [E-2.5]——四家同证「敏感内容静态加密」是成熟需求。去重：C55 笔记锁定是防误改（明文+状态位），非加密；C91 定时备份是备份维度。全新。可行性：中高——node:crypto 内置 AES-256-GCM（零依赖）；主密码派生（PBKDF2/scrypt 内置）；密钥不落盘（会话内存）或 userData 敏感段（OQ6 裁定：会话制每次输入 vs 缓存制）；**关键张力披露**：加密笔记密文对思源同步/外部工具/MCP 不可读——范围须定为「可选单篇加密 + 加密笔记排除出思源同步 + 锁定时明示披露」，数据影响「变更」级（密文文件格式）须架构师复核；基线冲突：note-service 写路径受保护（30 例零弱化），加密/解密须挂既有写路径钩子而非另建通道。E=6。C=80%（技术路径明确，范围裁定是变量）。

**观察池/备选（12 项，本轮不排期）**：C93 图片压缩（1.60，与 C92 同健康主题，备选互换位：B1 若用户强调存储膨胀可换 C92）、C103 导入扩展（1.60，一次性迁移价值，Reach 高估风险——用户库已在本产品+思源同步双轨，迁移需求未确认；如用户提出 .enex/Notion 包迁移诉求即插即用）、C89 图谱（1.28，C88 的可视化延伸，第一轮 C02 复评——力导引自研有 lib 先例但范围须控静态布局+平移缩放；建议 C88 落地后按使用反馈复评）、C90 重复检测（1.20，C91/C92 同族，B1 无额度）、C98 语音备忘（1.00，录音可行/转写受限 §5.2）、C104 静态站点（0.80，与第一轮「发布到网络」排除项张力：本候选限定本地文件生成不含托管，仍须用户确认）、C97 音频概览（0.75，speechSynthesis 系统语音本地可行，文件导出观察）、C107 E2EE 远程备份（0.63，与「P2P 多设备同步」排除项范围差异：非 P2P 而是远端对象存储，多设备需求未确认）、C113 思维导图（0.50，大纲数据已有，渲染自研）、C111 PDF 标注（0.42，文本层提取不可行已披露 §5.2，仅链接级标注价值有限）、C114 引文管理（0.25，学术 niche 用户画像未确认）、C112 画布白板（0.22，第一轮排除项「白板 L 级且与文档型笔记形态不符」本轮无新证据翻案，建议维持排除；Excalidraw 系依赖红线）。

### 6.3 RICE 纯排序 Top 20 与批次分配差异说明

纯 Score Top 20（§6.1 表前 20 行）：C91、C88、C110、C94、C101、C83、C99、C100、C92、C95、C87、C93、C103、C105、C96、C102、C106、C89、C85、C90/C108（并列 1.20）。

**批次分配不采用纯分数序**，判定原则四条：主题聚合（每批一个主题叙事）、依赖顺序（C83→C84/C87；C95→C96；C100→C99）、工作量均衡（批 E 合计 18/24/25/27）、治理优先（C110 P0 清偿居首迭代）。由此产生的差异逐条说明：

| 差异 | 高分未选者 | 低分入选者 | 理由 |
|---|---|---|---|
| C93（1.60）/C90（1.20）未入批 1 | C92（1.87）已入 | 同属健康主题但批 1 仅 5 额度，C92 分数更高；C93/C90 列备选，互换条件：用户强调存储膨胀/重复笔记痛点 |
| C103（1.60）未入批 3 | C109（1.17）/C102（1.40）已入 | 迁移是一次性价值且需求未确认（Reach 高估风险）；收集是日常高频；C103 列备选即插即用 |
| C89（1.28）未入批 2 | C85（1.20）/C86（0.96）/C108（1.20）已入 | 批 2 主题是「结构化组织」（属性→视图→查询→引用→模板）闭环，图谱属「发现可视化」且与 C88 同 theme 已在批 1 落地数据面；图谱作 C88 延伸列备选，互换条件：C88 反馈好且用户要可视化 |
| C86（0.96，纯排序第 25）入批 2 | — | 主题完整性硬需求：块级嵌入是「单源多处」基石且承载思源 (( 生态互通口径（OQ3）；第一轮已列观察池（C08），本轮补思源/Trilium/Tana 三证据后复评入选 |
| C106（1.33）入批 4 | C89（1.28）等未入 | 批 4 主题「工作区与收官」含安全收官位；四家竞品证据（Trilium/思源/Anytype/Joplin）+ node:crypto 内置可行 |

---

## 7. 批次划分建议（4 批 × 5，v0.17.0 → v0.20.0）

| 批次 | 版本 | 主题 | 迭代顺序（施工序） | 特性与 Score | E 合计 | 交付物 |
|---|---|---|---|---|---:|---|
| 批 1 | v0.17.0 | 可信底座与发现 | ①C110 图标体系（治理）→ ②C91 定时备份 → ③C83 属性编辑器 → ④C88 智能相关 → ⑤C92 摘录摘要 | 2.67 / 3.73 / 2.24 / 3.20 / 1.87 | 18 | 安装包 v0.17.0（仅打包） |
| 批 2 | v0.18.0 | 结构化组织 | ①C85 日历视图 → ②C84 数据库视图 → ③C87 查询块 → ④C86 块级引用（OQ3 先行裁定）→ ⑤C108 模板斜杠 | 1.20 / 1.14 / 1.60 / 0.96 / 1.20 | 24 | 安装包 v0.18.0（仅打包） |
| 批 3 | v0.19.0 | 智能与收集 | ①C94 MCP 补强 → ②C95 AI 问答（OQ4 先行裁定）→ ③C96 AI 选区 → ④C109 剪藏快照 → ⑤C102 全局收集窗 | 2.40 / 1.75 / 1.50 / 1.17 / 1.40 | 25 | 安装包 v0.19.0（仅打包） |
| 批 4 | v0.20.0 | 工作区与收官 | ①C100 大库性能 → ②C99 多标签分屏 → ③C101 周度回顾 → ④C105 闪卡（OQ5）→ ⑤C106 笔记加密（OQ6） | 2.13 / 2.13 / 2.40 / 1.60 / 1.33 | 27 | 安装包 v0.20.0（**装机版**） |

批次设计说明：
- 依赖链跨批闭合：C83（批1）→ C84/C87（批2）；C88/C92（批1）→ C94 工具面数据源（批3）；C95（批3）→ C96（批3 内）；C100（批4 首位）→ C99（多标签渲染压力前置缓解）。
- OQ 前置点：批 2 启动前裁 OQ2/OQ3；批 3 启动前裁 OQ4；批 4 内裁 OQ5/OQ6（先例：第一轮「C01 思源兼容口径在批次 3 启动时提交用户裁定」[E-5]）。
- 工作量均衡：18/24/25/27，批 4 偏重——缓解措施：C106 加密首版仅单篇级（OQ6 范围）、C100 首版可拆「虚拟滚动先行、按需加载次版」。
- 发布纪律沿用：每迭代一特性一提交+推送；每批一个安装包；仅 v0.20.0 装机；测试基线受保护清单零弱化（`architecture.md` §7）。

---

## 8. MVP 范围（本轮 MVP = 批 1 v0.17.0）

pm.md 模板要求「MVP 仅保留 RICE 最高的 1–3 个功能」；本项目语境为 20 迭代计划，MVP 概念映射为**批 1（5 特性）**，其中按 Score 必须交付的核心三件：

1. **C91 定时备份**（3.73）——数据焦虑根治项，Logseq 官方警示级证据 [E-2.2]；
2. **C88 智能相关笔记**（3.20）——「发现」层空白的第一块基石，零模型合规；
3. **C110 图标体系**（2.67，C=100%）——P0 规则存量清偿，治理债不过夜。

C83（属性编辑器，批 2 数据地基）与 C92（摘录摘要，低风险速赢）为批 1 第 4/5 位。其余 27 项候选：15 项入批 2–4 排期（每批 5 项），12 项观察池/备选（§6.2 末），触发条件已逐条标注。

---

## 9. 验收标准（Given/When/Then，批 1 特性 + 批次级通用）

**批次级通用（每迭代必过）**：
- Given 任一特性实现完成，When 执行 `npm run typecheck` + `npm test` 全量，Then 零类型错误且测试全绿（受保护基线 note-service 30 / bulk-service 31 / siyuan 族 192 / history-service 24 / draft-guard 8 / tokens 13 零弱化），且每迭代一特性一提交（中文 conventional 风格）并推送。
- Given 任一新增 UI，When 按最窄窗口 960px 走查（BugFix #3/#4 教训，`architecture.md` §4），Then 无竖排挤压、响应式 flex-wrap 生效、图标为 SVG 模块（非 emoji）。
- Given 任一 AI/网络相关交互（批 3 起），When 用户未配置端点，Then 功能入口呈「未配置」引导态而非报错（ai-native 规范 5 态覆盖）。

**C110 图标体系**：
- Given 存量 11 处 emoji/符号点位（清单见 `architecture.md` §6），When 替换完成，Then 全仓 grep 零 emoji 功能图标（治理点位清单为验收名单），暗色模式与 tokens 测试（13 例）通过，图标线条风格与既有设计 token 一致。
- Given 批 2–4 任一新增 UI 需要图标，When 实现时，Then 只允许引用统一 SVG 图标模块，不得新增内联 emoji。

**C91 定时备份**：
- Given 用户配置了每日/每周备份计划，When 到达计划时刻且库无编辑锁冲突，Then 自动执行备份（复用 C06 格式，manifest 可校验），成功/失败均有状态栏与历史披露，保留策略滚动淘汰超代备份。
- Given 自动备份进行中，When 用户手动触发备份或正在编辑笔记，Then 单任务锁互斥披露（bulk 单任务锁先例），不产生并发写损坏。
- Given 磁盘空间不足或目标路径不可写，When 自动备份失败，Then 错误分类披露（对齐 SafeFs 错误类型族）且不静默吞掉，下次计划重试。

**C83 属性编辑器**：
- Given 用户在属性面板添加自定义属性（如 status: reading），When 保存笔记，Then 属性写入 front-matter 且键序稳定（FrontmatterCodec diff 纪律），检索与思源同步兼容口径经架构师复核确认（OQ7 流程）。
- Given 属性值非法（类型不符/超长），When 保存，Then ValidationError 信封披露（IpcResult 五类错误码先例），不写入半态。
- Given 笔记无自定义属性，When 打开属性面板，Then 空态引导（EmptyState 体系）而非空白。

**C88 智能相关笔记**：
- Given 任一笔记打开，When 相关面板加载，Then 展示 top-N 相关笔记且每条附可解释理由（共链/共标签/token 重叠维度标注），无相关时呈空态文案。
- Given 库发生编辑（新增/删除/改标签），When 相关数据刷新，Then 走增量更新不入全量热点路径（性能影响「局部」档验收）。
- Given 零链接零标签的孤立笔记，When 打开相关面板，Then 以 token 重叠兜底推荐且披露推荐理由强度，不呈虚假关联。

**C92 摘录式摘要**：
- Given 任一笔记，When 列表卡/详情展示摘要，Then 摘要为摘录式（首句优先+词频选句）且标注「自动生成」，与手动 front-matter summary（如有）冲突时手动优先。
- Given 笔记更新（mtime 变化），When 摘要缓存失效策略生效，Then 重新计算而非展示陈旧摘要；缓存文件符合 .kbmeta 惯例（原子写+损坏隔离）。
- Given 空笔记/纯媒体笔记，When 生成摘要，Then 呈降级空态（「无文本内容」）而非报错。

---

## 10. 边界条件（批 1–4 通用矩阵）

| 类别 | 边界与要求 |
|---|---|
| 空状态 | 相关面板/摘要/日历/视图/查询块/周回顾全部接 EmptyState 体系（C16 七处先例），文案简体中文、给行动引导 |
| 错误状态 | 全部走 IpcResult 五类错误码（CONFLICT/INVALID_PATH/NOT_FOUND/VALIDATION/INTERNAL）；AI 通道错误三分类（端点不可达/密钥无效/超时）+ 重试按钮 + 降级提示（ai-native 规范） |
| 加载状态 | 全库共现/摘要/重复检测等批计算须异步分片+进度披露（video:progress 推送先例）；流式回答逐 token 渲染+中止按钮 |
| 边界值 | 备份保留 N 代（N≥1 校验）；相关 top-N 上限；日历跨时区/跨月；虚拟滚动万级行；加密主密码强度；卡片评分极值 |
| 并发 | 自动备份 × 手动备份 × 编辑写路径三方互斥（单任务锁先例）；watcher 防抖竞态纪律（`architecture.md` §4 #4）；多标签下同笔记双开须乐观锁冲突交互（CONFLICT 可被 UI 捕获先例） |
| 离线 | 全部批 1/2/4 特性天然离线；批 3 AI 通道离线时降级为「未配置/不可达」引导态，本地特性零影响；MCP 通道不依赖外网 |
| 权限拒绝 | 知识库目录不可写/备份目标不可写/托盘注册失败（平台差异）均有降级路径与披露，不静默 |
| 数据兼容 | front-matter 键序稳定（FRONTMATTER_KEYS）；.kbmeta 结构版本化+读齐迁移（PREFS_VERSION 先例 C46）；INDEX_FILE_VERSION 不轻动（变更=全量重建须评估）；加密/查询块/卡片语法对思源侧的退化行为在 OQ 中明示 |

---

## 11. 非功能需求

| 类别 | 要求 | 优先级 |
|---|---|---|
| 性能 | 万条笔记检索 <1s 基线零退化（search-service.ts:141-149 验收线）；首屏 <3s；新功能默认不入热点路径（listAll 全量读/逐篇 stat/索引 persist 频率/watcher 防抖窗），入者须先测后改并披露（`architecture.md` §3 维度 5）；C100 交付后列表渲染支持万级行 | P0 |
| 可用性 | 核心流程降级可用：AI 通道故障不影响任何本地特性；自动备份失败不阻塞编辑；无单点故障（调度失败可手动兜底） | P0 |
| 安全 | 写入三纪律（原子写 tmp+rename / mtime 乐观锁 / 路径穿越防护）全量沿用；AI 密钥只存 userData 敏感段（渲染层永不见真实值，思源 Token 脱敏先例）；sanitize 白名单纪律（0.13.0 教训）；加密特性（C106）密钥不落明文盘 | P0 |
| 兼容性 | Windows 10+ x64（现行支持面）；数据格式思源兼容口径维持（front-matter Markdown 主体）；既有知识库（38 笔记/59 图/30 视频实库）升级零迁移损坏；MCP 14 工具行为零退化（新工具只增） | P0 |
| 可访问性 | WCAG 2.1 AA 基本合规：键盘可达（C23 快捷键体系扩展）、对比度过 token 审查（明暗双主题）、新浮层登记 Esc 层序（`architecture.md` §4 浮层纪律） | P1 |
| 国际化 | 界面文案简体中文（第一轮治理规则沿用 [E-5]）；i18n 接口预留 P2（不排期） | P2 |
| 数据埋点 | 本地化埋点方案见 §12（与标准模板的偏差已声明） | P1 |
| 图标方案 | 统一 SVG 图标模块（仓库内自有，零依赖约束下「图标库」即 src/renderer/lib/icons.tsx 或同构单文件，架构师锁定，`architecture.md` §6）；禁 emoji 功能图标 | P0 |
| 视觉纪律 | 主色青绿 #0d9488 token 体系不动；禁紫粉渐变主视觉；标签色板 violet/pink 数据键不在此限（`architecture.md` §6.2）；动效 150–250ms 收敛值+尊重减少动态偏好（C18 先例） | P0 |

---

## 12. 数据埋点方案（本地化适配，含模板偏差声明）

**偏差声明**：pm.md 标准模板要求 Mixpanel/Umami 类 SDK 与 user_id 追踪——两者均违反零新增依赖红线与「数据不出本地」边界（§5.3），故采用模板允许的第三选项「自建 trackEvent() 封装」，且全部数据仅落本机。

| 事件类别 | 必埋事件（本地） | 说明 |
|---|---|---|
| 激活 | first_backup_scheduled（首次配置定时备份）、first_related_shown（首次相关面板展示结果）、icons_migrated（治理完成标记） | 验证批 1 三核心假设 |
| 核心动作 | backup_auto_completed / backup_auto_failed、related_note_clicked、attribute_saved、summary_regenerated、view_switched（批 2）、ai_answer_generated（批 3，仅计数不存内容）、clip_saved、capture_used | 特性级使用频率，决定观察池复评优先级 |
| 留存 | weekly_review_opened、cards_due_reviewed（批 4） | 周回顾/闪卡的习惯形成证据 |
| 异常 | error_occurred（code 分类，不存原始输入内容） | 对齐 IpcResult 错误码族 |

**实现要求**：自建 trackEvent()（renderer lib 单文件，零依赖）；存储 userData/stats/（不进知识库目录、不进备份白名单、不出网）；**默认关闭**，设置页显式开关（隐私纪律：行为数据与笔记数据同等级保护）；事件命名 {对象}_{动作}；属性仅含本地 timestamp/version/事件参数，无 user_id（单人产品无追踪标识）、无 IP、无原始内容。

---

## 13. 开放问题清单（OQ，供主理人/用户裁定）

| OQ | 批次 | 问题 | 建议 |
|---|---|---|---|
| OQ1 | 批 1 | C110 图标治理：独立治理迭代（BugFix 先例）vs 并入批 1 特性位 | 并入批 1（本 PRD 已按此排期）；架构师 §6 两案均可行 |
| OQ2 | 批 2 | C84 数据库轻量视图与第一轮「完整块数据库」排除项的范围差异确认（投影视图 vs 对象数据库） | 按收窄范围推进，启动前用户确认 |
| OQ3 | 批 2 | C86 块级引用语法口径：自定 [[note#anchor]] vs 兼容思源 ((block-id)) vs 同步时转换 | 启动前裁定（第一轮 C01 同类先例）；建议自定语法+思源侧退化纯文本 |
| OQ4 | 批 3 | C95 AI 端点密钥存储：userData/config.json 敏感段（思源 Token 同族现状）vs Electron safeStorage（内置加密，零依赖）；默认关闭与披露交互确认 | 建议 safeStorage（Electron 内置 API，不触红线）+ 默认关闭 + 发送前披露；架构师 §5 已注明「密钥存储位置属数据边界事项，须用户复核」 |
| OQ5 | 批 4 | C105 闪卡：卡片标记载体（front-matter 键 vs 正文标记）与复习进度存储位置（.kbmeta 不同步 vs front-matter 随思源同步） | 建议正文标记+.kbmeta 进度（单机场景自洽，思源侧退化披露） |
| OQ6 | 批 4 | C106 加密笔记与思源同步/外部工具的不可读张力：排除+披露口径确认 | 建议加密笔记排除出同步范围+锁定时明示 |
| OQ7 | 流程 | C83/C92/C105/C106 涉及 front-matter 新键或文件格式变更（数据影响「变更/扩展」档） | 按 `architecture.md` §3 纪律回架构师复核一次再进批次（编排者执行，非用户问题） |

---

## 14. 证据索引

本文全部数据与摘录见 `deliverables/expert-team-20/docs/research-evidence.md`：
- [E-0] 方法与网络可达性；[E-1] GitHub 18 仓硬数据+4 搜索榜；[E-2] 13 个同类项目 README/官网机制摘录；[E-3] 6 个 AI 生态项目证据（含 Reor 归档教训、SurfSense 边界设计）；[E-4] 8 个热门产品实抓记录；[E-5] 本地基线（package.json/架构文档/决策日志/第一轮 roadmap+market_research/观察池核对表）；[E-6] 抓取失败与未验证清单。

配套交接文档：`architecture.md`（高见远，现状架构+六维预评框架+AI 三形态+图标治理）、`decisions/DECISION-LOG.md`（Phase 0 裁定）。

（完）