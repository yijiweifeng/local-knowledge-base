# 证据附录 — expert-team-20 第三轮 20 迭代 · 竞品与产品调研

- 角色：产品经理 许清楚（MVP 开发专家团）
- 调研日期：2026-12-23（所有 GitHub 数据与网页抓取均为当日实取）
- 服务对象：LocalKnowledgeBase v0.16.4（`E:\workspace\商城\knowledge-base`，GitHub: yijiweifeng/local-knowledge-base）
- 配套产物：`deliverables/expert-team-20/docs/prd.md`（本文件为其证据附录，PRD 中以 [E-n] 锚点引用本文件条目）
- 纪律遵守：本文档遵守团队 P0 三规则（无 emoji 功能图标、无紫粉渐变方案、无空洞文案）；所有数据真实抓取，抓取失败项如实标注「未获取到数据」；未修改任何源码。

---

## E-0 调研方法与网络环境声明

**方法**：
1. GitHub 数据：Bash curl 调 GitHub REST API（`/repos/{owner}/{repo}` 取 stargazers_count/forks_count/open_issues_count/created_at/pushed_at/language/license/archived/default_branch；`/search/repositories` 取热门榜与生态榜）；README 机制细节经 `raw.githubusercontent.com/{full_name}/{default_branch}/README.md` 实抓（16/17 成功，foam 404）。
2. 热门产品：WebFetch 官网/帮助文档实抓；JS 渲染站仅得定位语者如实标注。
3. 本地基线：源码仓库 package.json、架构文档、决策日志、第一轮 roadmap/market_research、开发过程记忆文档实读。

**网络可达性实测（2026-12-23）**：

| 数据源 | 结果 |
|---|---|
| api.github.com / raw.githubusercontent.com | 可达（未认证配额 core 60/h、search 10/min，本次用量约 21 core + 4 search） |
| notion.com、obsidian.md、joplinapp.org、help.flomo.app | 可达，取到正文 |
| wolai.com、yuque.com、ima.qq.com、roamresearch.com | 可达但 JS 渲染，仅得定位语/标题；help.wolai.com 返回 HTTP 440 |
| notebooklm.google、en.wikipedia.org | 连接超时（ECONNREFUSED / timeout） |
| flomo.app 主域 | ECONNREFUSED 47.52.70.86:443（帮助子域 help.flomo.app 反而可达） |
| baike.baidu.com | HTTP 403（反爬） |
| web.archive.org（Wayback Machine） | ECONNREFUSED / 超时 |
| cn.bing.com 搜索 | 可达（经 www.bing.com 302 重定向），用于 NotebookLM 特性摘要取证 |

**诚实声明**：NotebookLM 官方页在本网络环境不可达，其特性证据由「Bing 搜索摘要（标注来源站）+ GitHub 开源生态项目（notebooklm-py/SurfSense/podcastfy 等，API 实抓）」两路补充，未编造官方原文。Wolai/语雀/ima/Roam 细节未取到者，一律标注「未获取到数据」，仅引用已取到的定位语与第一轮调研文档（2026-12-19，`deliverables/iteration-20/market_research.md`）中的既有记载。

---

## E-1 GitHub 项目硬数据（API 实抓，2026-12-23）

取数端点：`https://api.github.com/repos/{owner}/{repo}`。按 star 降序：

| 仓库 | Stars | Forks | Open Issues | 创建 | 最近推送 | 主语言 | License（API 字段） | 归档 |
|---|---:|---:|---:|---|---|---|---|---|
| toeverything/AFFiNE | 83,216 | 6,026 | 675 | 2022-07-31 | 2026-12-23 | TypeScript | NOASSERTION（README 载 CE 自托管 MIT） | 否 |
| AppFlowy-IO/AppFlowy | 80,794 | 6,530 | 815 | 2021-06-16 | 2026-12-11 | Dart | AGPL-3.0 | 否 |
| Mintplex-Labs/anything-llm | 69,519 | 7,908 | 321 | 2023-06-04 | 2026-12-23 | JavaScript | MIT | 否 |
| usememos/memos | 65,248 | 5,096 | 83 | 2021-12-08 | 2026-12-22 | Go | MIT | 否 |
| laurent22/joplin | 57,783 | 6,586 | 678 | 2017-01-16 | 2026-12-22 | TypeScript | NOASSERTION | 否 |
| CherryHQ/cherry-studio | 54,719 | 5,432 | 4,229 | 2024-05-24 | 2026-12-23 | TypeScript | AGPL-3.0 | 否 |
| siyuan-note/siyuan | 47,799 | 3,177 | 8 | 2020-08-30 | 2026-12-22 | TypeScript | AGPL-3.0 | 否 |
| logseq/logseq | 46,027 | 2,931 | 917 | 2020-05-23 | 2026-12-22 | Clojure | AGPL-3.0 | 否 |
| outline/outline | 41,657 | 3,741 | 57 | 2016-05-22 | 2026-12-22 | TypeScript | NOASSERTION | 否 |
| TriliumNext/Trilium | 39,632 | 2,702 | 633 | 2017-05-23 | 2026-12-22 | TypeScript | AGPL-3.0 | 否 |
| khoj-ai/khoj | 38,518 | 2,610 | 16 | 2021-08-16 | 2026-12-20 | Python | AGPL-3.0 | 否 |
| obsidianmd/obsidian-releases | 24,383 | 8,092 | 4 | 2020-05-08 | 2026-12-23 | — | —（Obsidian 主程序闭源，此仓为社区插件清单+发布仓） | 否 |
| MODSetter/SurfSense | 17,556 | 1,745 | 94 | 2024-07-30 | 2026-12-22 | Python | Apache-2.0 | 否 |
| foambubble/foam | 17,547 | 792 | 18 | 2020-06-19 | 2026-12-22 | TypeScript | NOASSERTION | 否 |
| Zettlr/Zettlr | 14,056 | 887 | 528 | 2017-12-26 | 2026-12-22 | TypeScript | GPL-3.0 | 否 |
| anyproto/anytype-ts | 9,241 | 619 | 239 | 2023-05-22 | 2026-12-17 | TypeScript | NOASSERTION | 否 |
| reorproject/reor | 8,523 | 522 | 127 | 2023-11-27 | 2025-05-13 | JavaScript | AGPL-3.0 | **是（已归档）** |
| silverbulletmd/silverbullet | 6,868 | 600 | 328 | 2022-02-16 | 2026-12-22 | TypeScript | MIT | 否 |

备注：
- `joplin/joplin` 路径 404，现行路径为 `laurent22/joplin`（API 200）。
- Reor 的 pushed_at 停在 2025-05-13 且 archived=true——「本地 AI 笔记」赛道有项目死亡实据（详见 E-3.13）。
- Cherry Studio open_issues=4,229 为全场最高（对比思源 8、Memos 83、Khoj 16）；issue 治理口径各家不同（思源疑似高频清理），此数字仅反映「待办积压规模」，不直接等价质量结论。
- SurfSense 与 notebooklm-py 元数据经搜索接口+单独 repos 调用取得：SurfSense 17,556*（forks 1,745 / issues 94 / created 2024-07-30 / pushed 2026-12-22 / Apache-2.0）；teng-lin/notebooklm-py 20,641*（forks 2,717 / issues 25 / created 2026-01-07 / pushed 2026-12-20 / MIT）。notebooklm-py 创建于 2026-01-07、半年余即 2 万星，是「NotebookLM 程序化访问需求强度」的最直接实据。

**搜索结果榜（`/search/repositories`，2026-12-23）**：
- `q=trilium+in:name`（total 566）：TriliumNext/Trilium 39,632* 居首；Nriver/trilium-translation 2,852*；Nriver/awesome-trilium 982*；FliegendeWurst/TriliumDroid 417*（Android 客户端）。原 zadam/trilium 已停更，社区迁移至 TriliumNext。
- `q=personal+knowledge+management`（total 1,627，按星降序前 8）：foambubble/foam 17,547*；AgriciDaniel/claude-obsidian 17,286*（"Self-organizing AI second brain for Obsidian + Claude Code"，2026-12-20 推送——Obsidian+AI Agent 组合形态热度实据）；reorproject/reor 8,523*；dendronhq/dendron 7,472*；ballred/obsidian-claude-pkm 1,912*；LeslieLeung/glean 886*（自托管 RSS+PKM）；swarmclawai/swarmvault 747*（"local-first LLM Wiki: open-source knowledge graph builder, RAG knowledge base"）；kdsz001/OpenWiki 633*（Mac 桌面 AI 知识管理）。
- `q=notebooklm`（total 12,884，按星降序前 8）：teng-lin/notebooklm-py 20,641*；MODSetter/SurfSense 17,556*；PleasePrompto/notebooklm-skill 7,811*；souzatharsis/podcastfy 6,905*（"An Open Source Python alternative to NotebookLM's podcast feature"）；joeseesun/qiaomu-anything-to-notebooklm 6,715*（多源内容处理，支持微信文章）；serenakeyitan/awesome-notebookLM-prompts 4,870*；PleasePrompto/notebooklm-mcp 3,457*（"MCP server for NotebookLM"）；HKUDS/VideoAgent 2,262*。
- `q=joplin+in:name`：laurent22/joplin 居首（57,783*）。

---

## E-2 直接同类项目机制精华（README 实抓摘录）

### E-2.1 思源笔记 siyuan-note/siyuan（47,799*，AGPL-3.0）
README（master 分支）Features 节实录：
- 定位（仓库描述实抓）："An open-source, privacy-first, self-hosted knowledge workspace where humans and AI agents work together 开源、隐私优先、自托管的知识工作空间，让人与智能体在此协作"；topics 含 `ai-agent`、`mcp`、`local-first`、`knowledge-base`。
- 块级："Block-level reference and two-way links"、"Custom attributes"、"SQL query embed"、协议 `siyuan://`。
- 编辑器："Block-style"、"Markdown WYSIWYG"、"Block zoom-in"、"Million-word large document editing"、"Web clipping"、"PDF Annotation link"、公式/图表/甘特/五线谱。
- 导出："Standard Markdown with assets"、"PDF, Word and HTML"、"Copy to WeChat MP, Zhihu and Yuque"。
- 结构化与学习："Database — Table view"、"Flashcard spaced repetition"（生态子项目 riff："Spaced repetition"）。
- AI："AI writing and Q/A chat via OpenAI API"、"Tesseract OCR"。
- 工作区："Multi-tab, drag and drop to split screen"、"Template snippet"、"JavaScript/CSS snippet"、"Community marketplace"（bazaar）、Android/iOS/HarmonyOS App、Docker。
- 商业化（README 原文）："Most features are free, even for commercial use." / "Some features are only available to paid members, for more details please refer to Pricing"（定价页 https://b3log.org/siyuan/en/pricing.html ，具体价格本次未抓取）。
- CLI（README 实录）：全文搜索 JSON 输出、"Search inside asset files (PDF/Word/Excel …)"、导出 Markdown。
- 数据存储（FAQ 实录）：".sy documents as JSON; encrypted notebooks store them as ciphertext"——即普通本为 JSON 块结构、加密本为密文；第三方同步盘不支持（FAQ 原文），官方同步为付费能力口径。

### E-2.2 Logseq logseq/logseq（46,027*，AGPL-3.0）
- 定位（README "Why Logseq?" 实录）："focuses on privacy, longevity, and user control"；"knowledge management, collaboration, PDF annotation, and task management with support for multiple file formats, including Markdown and Org-mode"。
- DB 版（README 实录，重要风险证据）："The DB version is in beta status while the new mobile app and RTC is in alpha. This means that **data loss is possible** so we recommend automated backups or regular SQLite DB backups"；新同步方式 RTC（Real Time Collaboration）；DB 版专属新移动端（iOS 已发、Android 将发）。
- 生态："a growing ecosystem of plugins and themes"、Plugin API 章节。
- topics 实抓：`git`、`graph`、`knowledge-graph`、`local-first`、`org-mode`。
- open_issues 917（全场第二高，仅次于 Cherry Studio）。

### E-2.3 TriliumNext/Trilium（39,632*，AGPL-3.0）
README（main 分支）Features 节实录：
- 结构："Notes can be arranged into an arbitrarily deep tree, and a single note can be placed in several places in the tree (see cloning)"。
- 笔记类型："code … Markdown, spreadsheets, Mermaid diagrams, canvas drawings based on Excalidraw, mind maps, handwriting, relation maps and note maps, plus files with a built-in PDF viewer"。
- 集合视图："Collections show a group of notes as a calendar, a table, a Kanban board, a geo map with location pins and GPX tracks, or a presentation"。
- 导航与历史："Fast and easy navigation between notes, full text search and note hoisting"、"Seamless note versioning"。
- 属性与脚本："Note attributes can be used for note organization, querying and advanced scripting"。
- AI（重点实录）："Optional AI assistant that works on your notes with the provider of your choice, including models running on your own hardware, and an MCP server for external AI tools"。
- 同步与共享："Synchronization with self-hosted sync server"、"Sharing (publishing) notes to public internet"、"Strong note encryption with per-note granularity"。
- 规模（实录）："Scales well in both usability and performance upwards of 100 000 notes"。
- 多端："Desktop application, Android app, and a touch optimized mobile frontend"。
- 导入："Import from OneNote, Notion, Evernote, Google Keep, Obsidian and more, Markdown import & export, and printing and export to PDF"、"Web Clipper for easy saving of web content"。
- 自动化："REST API for automation"（ETAPI）、Metrics + Grafana Dashboard。
- 第三方生态：awesome-trilium（982*）、TriliumDroid（417*，Android）、Pocket Trilium、Trinote（iOS）。

### E-2.4 Obsidian（闭源；obsidianmd/obsidian-releases 24,383*）
官网 obsidian.md 实抓（2026-12-23）：
- 本地格式："Obsidian stores notes privately on your device, so you can access them quickly, even offline." / "stores your notes locally as plain text Markdown files" / "open file formats, so you're never locked in."
- 插件生态："With thousands of plugins and themes, you can shape Obsidian to fit your way of thinking."；页点名社区插件：Calendar、Kanban、Dataview、Outliner、Tasks；"our open API, it's easy to tailor Obsidian to fit your personal workflow"。
- 图谱："Visualize the relationships between your notes. Find hidden patterns in your thinking through a visually engaging and interactive graph."
- Canvas："An infinite space to research, brainstorm, diagram, and lay out your ideas."
- Sync（服务）："end-to-end encryption"、"one year of version history for every note"、共享文件协作、"Fine-grained control"（按文件选择同步范围）。
- Publish（服务）："Turn your notes into an online wiki, knowledge base, documentation, or digital garden."、"fast, mobile-friendly, and optimized for SEO, no configuration required"、主题/自定义域名/密码保护。
- 定价："Free without limits."（指应用本体；Sync/Publish 为付费服务，具体价格页内未列，未抓取定价页）。
- obsidian-releases 仓 README 实录社区插件收录机制（community-plugins.json 名单、manifest.json + GitHub Releases 分发、版本兼容表 versions.json）。

### E-2.5 Joplin laurent22/joplin（57,783*）
官网 joplinapp.org 实抓：
- 同步与加密："synchronising with various services, including Joplin Cloud, Dropbox and OneDrive." / "Uses End-To-End Encryption (E2EE) to secure your notes." / Joplin Cloud "implements strong end-to-end encryption so that not even we can access your data."
- 平台："The app is available on Windows, macOS, Linux, Android and iOS. A terminal app is also available!"
- 剪藏："Use the web clipper extension, available on Chrome and Firefox, to save web pages or take screenshots as notes."
- 扩展："Customise the app with plugins, custom themes and multiple text editors (Rich Text or Markdown). Or create your own scripts and plugins using the Extension API."
- 媒体与分享："Images, videos, PDFs and audio files are supported. Create math expressions and diagrams directly from the app." / "publish a note to the internet and share the URL with others."
- 数据主权："The app is open source and your notes are saved to an open format, so you'll always have access to them."
- topics 实抓：`enex-files`、`evernote`、`dropbox`、`nextcloud`、`android`、`electron`。

### E-2.6 AFFiNE toeverything/AFFiNE（83,216*）
README（canary 分支）实录：
- 定位（仓库描述）："There can be more than Notion and Miro. AFFiNE … is a next-gen knowledge base that brings planning, sorting and creating all togeth[er]"。
- 白板："one of the very few which allows you to put any building block on an edgeless canvas"。
- 本地优先："We love the idea of local-first -- you always own your data on your disk, independent of the cloud. Furthermore, AFFiNE supports real-time sync and collaborat[ion]"。
- 谱系："Quip & Notion with their great concept of 'everything is a block'" / "Miro & Whimsical with their edgeless visual whiteboard"。
- 技术栈（README Ecosystem 实录）：BlockSuite（协作编辑器）、y-octo（Rust 实现的 YJS CRDT）、OctoBase（Rust 本地优先数据库）；topics 含 `crdt`、`electron`、`rust`、`notion-alternative`。
- 版本："AFFiNE Community Edition (CE) … free for self-hosting under the MIT license"；EE 未发布。

### E-2.7 AppFlowy-IO/AppFlowy（80,794*，AGPL-3.0）
- 定位（仓库描述实录）："Bring projects, wikis, and teams together with AI. AppFlowy is the AI collaborative workspace where you achieve more without losing control of your da[ta]"。
- 形态：Rust 后端 + Flutter 前端（topics：`flutter`、`note-taking`）；Android Play Store 分发（README 安装节）。
- 注：README 功能细节多为 badge/路线图链接，本次未逐条展开；「AI 协作工作空间 + 数据自主」定位语为实抓原文。

### E-2.8 Anytype anyproto/anytype-ts（9,241*）
README（develop 分支）Key Features 实录：
- "**Offline-first, local storage** with optional peer-to-peer sync."
- "**Zero-knowledge encryption** powered by any-sync."
- "**Composable blocks**: text, databases, kanban, calendar & custom Types."
- "**Extensible** through a gRPC API and AI 'Agents' (see AGENTS.md)."
- Web Clipper Extension 章节存在（浏览器扩展）。
- topics 实抓：`e2ee`、`local-first`、`offline-first`、`p2p`、`privacy`。

### E-2.9 Zettlr Zettlr/Zettlr（14,056*，GPL-3.0）
README（develop 分支）Features 节实录：
- "Zettlr is privacy-first"
- "Citations made easy: Tight and ever-growing integration with your favorite reference manager (Zotero, JabRef, and many others)"
- "Draft your publications in a professional environment, with LaTeX and Word template support"
- "Simple and beautiful exports with Pandoc, LaTeX, and Textbundle"
- "Snippets allow you to automate insertion of boilerplate code"
- "Support for state of the art knowledge management techniques (Zettelkasten)"
- "A powerful full text search that helps you find anything, anywhere"
- 定位语（仓库描述）："Your One-Stop Publication Workbench"。

### E-2.10 Memos usememos/memos（65,248*，MIT）
README（main 分支）实录：
- 定位（仓库描述）："an open-source, self-hosted note-taking app that brings your everyday thoughts together in a personal timeline. Your data stays yours"。
- 共享控制："You choose what stays private, what to share with family and friends, and what to publish on the web."
- 剪藏："Web Clipper for Chrome and Firefox saves pages, selections, and images to your memos as Markdown with a link to the source."
- Agent 接入："The API and MCP server connect Memos to your own scripts and AI tools."

### E-2.11 SilverBullet silverbulletmd/silverbullet（6,868*，MIT）
- 定位（仓库描述）："The malleable knowledge base for you and your team. Powered by Markdown and Lua."
- README 代码结构实录："libraries: A set of libraries (space scripts, page templates, slash templates) distributed with SilverBullet (Space Lua)"、"plug-api/: Useful APIs for use in plugs"。
- 注：用户侧 Lua 脚本运行时 = 可执行扩展形态，与本项目零依赖/安全边界不同构（借鉴其 slash 模板思想，不引入运行时）。

### E-2.12 Foam foambubble/foam（17,547*）
- 仅 API 元数据+搜索描述："A personal knowledge management and sharing system for VSCode"；topics 含 `graph-visualisation`。README.md 抓取 404（未获取到数据），机制细节不展开。

### E-2.13 Outline outline/outline（41,657*）
- 定位（仓库描述实录）："The fastest knowledge base for growing teams. Beautiful, realtime collaborative, feature packed, and markdown compatible."——团队向替代品基准（非个人知识库直接竞品）。

---

## E-3 AI 生态项目机制证据（README/描述实抓，2026-12-23）

### E-3.1 AnythingLLM（Mintplex-Labs/anything-llm，69,519*，MIT）
README "Cool Features" 节实录：
- "Built-in local LLM engine - Run local models on your CPU or GPU (NVIDIA via CUDA, AMD and Intel via Vulkan) with no extra setup, powered by Lemonade and llama.cpp"
- "Dynamic Model Routing - Automatically route chats to the best provider & model for the conversation based on rules you define."
- "Automatic & User Managed Memories"、"Scheduled Tasks - Run recurring tasks or prompts on a cron schedule with full agent capabilities."
- "Intelligent Skill Selection - Enable unlimited tools for your models while reducing token usage by up to 80% per query."
- "No-code AI Agent builder"、"MCP-compatibility"、"Custom AI Agents"。
- "Intuitive chat UI with drag-and-drop uploads and source citations."
- 支持端点清单实录（节选）：OpenAI、Azure OpenAI、Google Gemini Pro、Ollama、LM Studio、LocalAI、OpenRouter、Mistral、LiteLLM 等 20+ 提供商。
- 产品概述实录："AnythingLLM is the all-in-one AI application that lets you build a private, fully-featured ChatGPT—without compromises."
- 对本项目的含义：内置本地引擎路线依赖 llama.cpp/Lemonade 等重型第三方——触碰零新增依赖红线，不可学；其「MCP 兼容 + 多提供商适配 + 引用标注」为可学形态。

### E-3.2 Cherry Studio（CherryHQ/cherry-studio，54,719*，AGPL-3.0）
README Key Features 四节实录：
- Agents & Automation："Create agents with their own instructions, workspaces, models, and tool permissions." / "Extend capabilities with Skills and MCP (Model Context Protocol) servers." / "Run scheduled tasks and connect agents to messaging platforms through Channels."
- Models & Conversations："Connect OpenAI, Anthropic, Gemini, and other cloud providers, or add custom compatible services." / "Use local models through Ollama and LM Studio." / "compare responses from multiple models in one conversation"。
- Knowledge & Documents："Build local knowledge bases from files, folders, and web pages, then use them in conversations and agents." / "Process PDF, Office documents, images, and text, with OCR and document processing options."
- Voice & Workspace："Dictate messages and listen to responses with speech recognition and text-to-speech options, including local models." / "Work across tabs and detached windows, with window pinning, Quick Assistant, and text selection tools." / "Keep conversation history and knowledge bases on your device, with local and WebDAV backup options."
- 数据边界表（README 实录）："On-device history and knowledge bases, local/WebDAV backup; cloud providers receive task request content"。
- open_issues 4,229（全场最高，见 E-1 备注）。

### E-3.3 Khoj（khoj-ai/khoj，38,518*，AGPL-3.0）
README Overview 实录：
- "Your private AI second brain. Get answers from the web and your docs."（仓库描述）
- "Use any LLM: connect cloud models (OpenAI, Anthropic, Gemini, DeepSeek) or run local/open models via Ollama, LM Studio, vLLM, or any OpenAI-compatible API"
- "Grounded in your knowledge: index and search Markdown, Org-mode, PDF, Word, Notion, GitHub repositories, and images alongside live web search and webpage [reading]"
- "Multi-step research & custom agents: create agents with custom personas, knowledge bases, chat models, and tools (including MCP servers), or run deep rese[arch]"
- "Automations & voice: schedule recurring research briefings delivered to your inbox (via your own SMTP server or Resend), generate images, and chat by voic[e]"
- topics 实抓：`offline-llm`、`obsidian`、`obsidian-md`。

### E-3.4 SurfSense（MODSetter/SurfSense，17,556*，Apache-2.0）
README 实录（本次 AI 方向调研最高相关样本）：
- 定位："Air-gapped, private AI for confidential documents. Open-source NotebookLM alternative that runs on your computer."
- 机制："A private, NotebookLM-style AI agent that researches, transforms and edits your documents, on your machine. The index stays on your disk, you pick the model, local or remote, and there is no account."
- 能力矩阵（README 表格实录，格式×动作）：PDF/Word/Excel/PPT/CSV/图像/Markdown/HTML/书籍(EPUB, MOBI, AZW3 无 DRM)/录音(本机转录)/播客("voiced on your machine by default")/思维导图/闪卡/测验——「Research (cited answers) / Create / Edit (as a copy) / Transform」四动作。
- 编辑安全纪律（实录）："Edits, conversions and PDF tools always make a new file; your original is never changed."
- 插件（实录）："Connect them in Settings › Plugins: MCP servers from the plugin registry … They stay off until you allow them."；内置免费："the agent and Add from the web … search the web through a SearXNG server you add in Settings › Network … read pages and YouTube transcripts on your own connection"。
- 与 NotebookLM 对比表（实录）：离线/air-gap「No vs Yes」；"Your documents leave your machine: Yes vs No, unless you pick a remote model"；模型「Gemini only vs Any OpenAI-compatible API, or a local one」。
- OCR 语种（实录脚注）："OCR reads Latin, Chinese and Japanese script."

### E-3.5 Reor（reorproject/reor，8,523*，AGPL-3.0，已归档 archived=true，最后推送 2025-05-13）
README 实录（赛道死亡样本，教训价值最高）：
- 定位："Private & local AI personal knowledge management app." / "it automatically links related notes, answers questions on your notes and provides semantic search. Everything is stored locally"。
- 机制："Every note you write is chunked and embedded into an internal vector database. Related notes are connected automatically via vector similarity. LLM-powered Q&A does RAG on your corpus of notes. Everything can be searched semantically."
- 技术栈自述："Reor stands on the shoulders of the giants Ollama, Transformers.js & LanceDB to enable both LLMs and embedding models to run locally"。
- 产品哲学（实录）："The hypothesis of the project is that AI tools for thought should run models locally by default." / "One way to think about Reor is as a RAG app with two generators: the LLM and the human."（编辑者侧边栏展示语料检索出的相关笔记——「人机互检」思想）。
- 接入形态（实录）："Reor interacts directly with Ollama which means you can download and run models locally right from inside Reor." / "You can also connect to an OpenAI-compatible API like Oobabooga, Ollama or OpenAI itself!"
- 教训判读：8.5k star、机制完整（向量库+本地模型+RAG+自动关联）仍于 2025-05 归档停更——内置/捆绑模型路线的维护成本不可持续；「接入层（用户自配端点）+ 零模型内置」是更可持续的形态。对本项目启示：C88 智能相关用轻量共现算法而非向量库；AI 能力走架构文档 §5 形态①/②，不内置模型。

### E-3.6 NotebookLM 生态与特性证据（官方页不可达，两路补充）
- Bing 搜索摘要（cn.bing.com，2026-12-23 实抓，标注来源站）：
  - notebooklm.xin："基于源本（Source-Grounded）技术的 AI 笔记工具"。
  - notebooklm.aiproducthub.cn：可"围绕这些材料生成思维导图"。
  - labs.google.com："Upload PDFs, websites, YouTube videos, audio files, Google Docs, or Google Slides."（来源类型清单）。
- GitHub 生态（API 实抓，见 E-1 搜索榜）：notebooklm-py 20,641*（"Unofficial Python API and agentic skill for Google Gemini Notebook. Full programmatic acce[ss]"——程序化访问需求强度实据）；podcastfy 6,905*（"Open Source Python alternative to NotebookLM's podcast feature"——音频概览=播客形态的生态印证）；notebooklm-mcp 3,457*（NotebookLM 自身也提供 MCP 服务）；qiaomu-anything-to-notebooklm 6,715*（多源内容处理器，"Supports WeChat articles, web[ pages…]"）。
- 结论口径：NotebookLM 的「来源锚定回答 + 引用 + 思维导图 + 音频概览」四特性有搜索摘要与生态项目双重佐证，但官方页面原文本次未获取到数据，PRD 引用时保持此标注。

---

## E-4 热门产品调研记录（WebFetch 实抓，2026-12-23）

### E-4.1 Notion（https://www.notion.com/product ，成功）
- 定位："A shared brain for your team and agents." / "Bring all your context together"——"docs, projects, meetings, and tools together, your team and agents work off the same info."
- AI/Agent（实录）："ChatGPT, Claude, Cursor… they all share your context. Switch agents without starting over." / "With Notion MCP, you decide what agents can and can't do."（MCP 权限控制层）/ "spending up to 91% fewer tokens"（官方宣称，未独立验证）/ "New: Agent can build forms."
- 价值叙事（实录）："Stop re-explaining old decisions and re-researching what the company already knows." / "Three customers asked for the same thing, in three different places. Now you'll know."
- 生态（实录）：Slack、Jira、Zendesk、Salesforce、Ramp 等集成；Templates 与 Marketplace。
- 判读：Notion 把「知识库 = Agent 的上下文供给层」做成主叙事，MCP 是权限控制面——与本项目 MCP 双端同源架构同向；差异在 Notion 云协作、本项目纯本地单人。

### E-4.2 Obsidian（https://obsidian.md/ ，成功）
见 E-2.4（官网实抓全文）。

### E-4.3 Flomo（https://help.flomo.app ，成功；主域 flomo.app ECONNREFUSED）
- 理念（实录）："record more ideas, not more complex articles"。
- 组织（实录）："idea hub where you can tag, explore, annotate, and link"；标签方法论文章 "to organize your tags with I.A.R.P"。
- 回顾（实录）："Deep customization of your daily reviews"。
- 输入渠道（实录）："Fast and powerful input via Kindle, Raycast, etc. based on API"。
- 商业化（实录）："Learn more about flomo PRO"（Pro 会员存在，价格未抓取）。
- 判读：Flomo 验证「轻记录 + 标签 + 每日回顾 + 多端输入」的心智模型；其「卡片式记录而非长文」理念与本产品「碎片收集→整理」链路（C44 快速收集 + 每日笔记）同向，回顾机制 customizable 是周度回顾候选（C101）的体验参照。

### E-4.4 Joplin（https://joplinapp.org/ ，成功）
见 E-2.5（官网实抓全文：E2EE 同步、全平台+终端、Web Clipper、Extension API、开放格式）。

### E-4.5 Wolai（https://www.wolai.com ，仅标题；https://help.wolai.com HTTP 440）
- 实取：页面标题定位语"不仅仅是未来的云端协作平台与个人笔记"；正文 JS 渲染未取到；帮助站 440。
- 既有记载（第一轮 market_research.md，2026-12-19）：块编辑笔记，已被钉钉全资收购，转向企业/付费方向。
- 本轮增量：无（细节未获取到数据，如实标注）。

### E-4.6 语雀（https://www.yuque.com ，仅标语；https://www.yuque.com/yuque/help 仅标题"小记帮助 · 语雀"）
- 实取：标语"语雀，为每一个人提供优秀的文档和知识库工具"。
- 既有记载（第一轮 market_research.md）：知识库→文档层级、小记碎片收集、历史版本自动保存、yuque-ecosystem 21 个 MCP 工具覆盖 Search/Books/Docs/TOC。
- 本轮增量：无新实抓（细节未获取到数据，如实标注）。

### E-4.7 腾讯 ima（https://ima.qq.com ，仅导航）
- 实取：产品定位"腾讯AI知识管家"；导航栏目：知识库、问答历史、发现广场、精选示例、探索更多。
- 细节（共享知识库/微信生态集成）未获取到数据（JS 渲染）。

### E-4.8 Roam Research（https://roamresearch.com/ ，仅标语）
- 实取："A note taking tool for networked thought."
- 细节未获取到数据（JS 渲染）。双链/每日笔记理念为行业公开常识级，本轮不作证据引用，仅存档定位语。

---

## E-5 本地基线证据（实读）

| 证据 | 位置 | 关键内容 |
|---|---|---|
| 运行时依赖全集（零新增基线） | `E:\workspace\商城\knowledge-base\package.json` | dependencies 9 项：@modelcontextprotocol/sdk ^1.0.0、gray-matter ^4.0.3、react ^18.3.1、react-dom ^18.3.1、react-markdown ^9.0.0、rehype-raw ^7.0.0、remark-frontmatter ^5.0.0、remark-gfm ^4.0.0、zod ^3.23.0；version 0.16.4 |
| 架构现状/六维预评框架/AI 三形态/图标治理 | `deliverables\expert-team-20\docs\architecture.md`（高见远，2026-12-23） | §1.1 依赖清单；§1.3 16 服务；§1.4 82 IPC 频道；§1.5 MCP 14 工具三条同源保证；§1.6 倒排索引（2-gram 分词、万条 <1s）；§1.7 .kbmeta 三重隔离惯例；§3 六维评级框架；§5 AI 三形态与数据边界绝对清单；§6 emoji 遗留 11 处点位清单与 SVG 图标模块建议 |
| 决策日志 | `deliverables\expert-team-20\docs\decisions\DECISION-LOG.md` | Phase 0：4 批×5、v0.17.0→v0.20.0、零新增依赖、仅 v0.20.0 装机、编排者已执行 Cognee 任务前检索（CHUNKS 45 条） |
| 版本史与 C33–C82 | `E:\workspace\笔记本知识库\docs\开发过程记忆.md` §二/§三/§五 | v0.12.0–v0.16.0 每版本特性清单（C33–C82 逐条可对应）；测试基线 1701/1701（v0.16.0 收官）；用户裁定（仅最后一版装机等） |
| 第一轮 C01–C32 映射与观察池 | `deliverables\iteration-20\roadmap.md`（2026-12-19 用户批准） | 批次映射：C13/C23/C22/C24/C25（v0.8.0）、C03/C19/C20/C31/C14（v0.9.0）、C01/C05/C04/C27/C28（v0.10.0）、C06/C10/C11/C16/C18（v0.11.0）；观察池 12 项：C02 关系图谱、C07 闪卡复习、C08 嵌入块、C09 AI 辅助、C12 网页剪藏、C15 图标体系、C17 列表密度、C21 标签颜色、C26 拖拽、C29 大库性能、C30 快速捕捉收件箱、C32 MCP 工具扩展 |
| 第一轮调研全文（32 候选定义+7 排除项） | `deliverables\iteration-20\market_research.md`（许清楚分身，2026-12-19） | C01–C32 逐条定义/影响/工作量/依据产品；排除清单：云协作多人权限、完整块数据库、内嵌 AI 模型/在线 AI 服务、移动端/白板手写、发布到网络、插件/主题市场生态、P2P 多设备同步 |
| 第二轮批次交付 | `deliverables\iteration-50\batch1–5\`（prd/system_design/test_report/release_plan） | C33–C82 已实现特性的逐批 PRD（本轮去重以开发过程记忆 §二 时间线 + 各批 prd 为准） |

**观察池兑现核对（本轮去重关键）**：第一轮观察池 12 项中，C17 列表密度→第二轮 C50（v0.13.0）、C21 标签颜色→C46（v0.13.0）、C26 拖拽→C58（v0.14.0 拖拽增强）、C32 MCP 扩展→C49（v0.13.0 二批 11→13 工具）+C65（v0.15.0 三批 13→14 工具）、C30 快速捕捉收件箱→部分兑现为 C44（v0.13.0 快速收集 Ctrl+J，应用内快捷键形态；系统级托盘/独立窗口形态仍未实现）。**仍未实现 7 项：C02 关系图谱、C07 闪卡复习、C08 嵌入块、C09 AI 辅助、C12 网页剪藏、C15 图标体系、C29 大库性能**——本轮候选池对其逐项标注「复评」并附新证据。

---

## E-6 抓取失败与未验证清单（诚实标注汇总）

| 项 | 状态 |
|---|---|
| notebooklm.google 官方页 | 连接超时，未获取到数据（特性经 E-3.6 两路补充） |
| en.wikipedia.org/wiki/NotebookLM | 连接超时 |
| web.archive.org（两产品尝试） | ECONNREFUSED/超时 |
| baike.baidu.com（NotebookLM/Flomo 条目） | HTTP 403 反爬 |
| flomo.app 主域 | ECONNREFUSED（help.flomo.app 成功） |
| help.wolai.com | HTTP 440 |
| wolai.com / yuque.com / ima.qq.com / roamresearch.com 正文 | JS 渲染，仅得定位语/标语/导航 |
| foambubble/foam README.md | 404（仅 API 元数据） |
| joplin/joplin 路径 | 404，已改用 laurent22/joplin |
| Logseq 闪卡功能 | 本轮仍未获直接来源证据（第一轮已标注未验证；闪卡候选改以思源 riff 为实据） |
| SiYuan 同步定价、Obsidian Sync/Publish 定价、Flomo Pro 价格 | 未抓取定价页，不引用具体数字 |
| Notion「省 91% tokens」 | 官方宣称，未独立验证（引用时标注） |
| 各产品应用商店差评 | 本网络环境不可达，本轮差评证据以官方警示原文（Logseq「data loss is possible」）、生态事实（Reor 归档、Cherry 4,229 open issues）与第一轮调研记载替代，均已标注 |

（完）