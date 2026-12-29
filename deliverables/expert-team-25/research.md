# expert-team-25 调研报告（三路汇总·去重·选型）

> 撰写：编排者（主会话）｜ 日期：2026-12-29 ｜ 轮次：第八轮 expert-team-25「调研驱动功能+UI 五迭代」
> 用户指令原话：「在进行项目调研，看看同类热门产品和GITHUB上的同类项目，取长补短，进行功能和UI迭代5次」
> 用户已裁定：①发布纪律=仅打包、末版（v0.35.0）确认后装机；②迭代构成=先功能后 UI（前 3 迭代功能、后 2 迭代 UI）。
> 调研方法：三路并行——A 仓库现状盘点（本地代码实读）；B 热门产品调研（15 个，官网/帮助中心/第三方评测）；C GitHub 开源调研（13+ 项目，README/官网/星标经 GitHub API）。

## 一、现状基线（路 A：仓库盘点摘要）

- 版本 v0.30.7；Electron 33 + React 18 + electron-vite + TS5.5 + vitest；测试基线 **139 文件 / 2354 例**（本轮起点实跑复证全绿）；运行时依赖 9 个冻结、开发依赖 12 个冻结（零新增依赖纪律）。
- 已有库：react-markdown 9 + remark-gfm + rehype-raw + gray-matter + zod；**无**编辑器库（自研 MarkdownEditor）、**无** UI kit（手写 token 体系）、**无**状态库（自研 store.ts）、**无**图标库（30 名自持 icon-paths 注册表）、**无**日期/图表库。
- 功能已覆盖（去重基准，调研候选一律先对照此清单）：笔记四类型 CRUD（note/link/video/music）、原子写+mtime 乐观锁、标签（云/色/改名/合并/治理/批量）、全文搜索（tag:/type:/task:/-/引号运算符+历史+命中预览）、剪藏（ClipDialog+远程图本地化）、多平台视频下载（B站/YouTube/抖音无水印自写解析/小红书）、备份+调度器、回收站、设置 32 行、TabBar 分栏、虚拟列表+长文档分块、思源双向同步、AI 对话（SSE+safeStorage）、笔记加密、SRS 复习（SM-2）、模板、日记、日历/数据库（表+看板）/周/回顾视图、命令面板 45 动作、快速切换器、快速捕获+托盘窗、批量操作+撤销、Markdown 导入/HTML+PDF 导出、历史 diff、图片灯箱、媒体播放器、131 快捷键、暗色模式（light/dark/system 三态 matchMedia 跟随）、排印/动效 token 体系、反向链接**数据层**（link-service+MCP get_backlinks/get_forward_backlinks/get_related）。
- 结构缺口：**无文件夹/笔记本层级**（扁平 notes/ + 类型 + 标签；既有分析型 PRD「kb-notebook-hierarchy」结论=本期不做，方案 B 为触发条件候选）；无反向链接 **UI 面板**；无图谱视图；无打字机/专注模式；无悬停链接预览；无笔记置顶/彩色标签 UI；无视频转录笔记；无智能文件夹。

## 二、热门产品调研摘要（路 B，15 个）

| 产品 | 功能亮点（可借面） | UI/UX 亮点 |
|---|---|---|
| Notion | 数据库多视图、模板市场、AI、发布站点 | 侧栏导航、块+斜杠菜单、拖拽手柄 |
| Obsidian | 本地优先、反向链接、**图谱视图**、Canvas、版本历史、插件生态 | 命令面板+热键驱动、主题、标签 pills |
| flomo | 零摩擦快记、标签为主组织、**随机回顾**、关联笔记、8 维写作统计 | 聊天式输入、知识川流、极简 |
| Wolai | 块级双链、数据表格、看板、模板 | Notion 式斜杠、左树侧栏 |
| 语雀 | 知识库→文档→目录层级、小记、发布、版本历史 | **目录树**核心导航隐喻 |
| FlowUs | 文档+多维表格（表/看板/日历）、块编辑、导入中心 | 视图切换器 |
| Heptabase | 白板+卡片双链、PDF 标注、闪卡、日记、剪藏 | 卡片画布工作区 |
| Logseq | 大纲/块、双链、**图谱**、PDF 标注、任务、插件市场 | 日记中心、侧栏面板、键盘驱动 |
| Readwise Reader | 全源保存（含 **YouTube 转录**）、高亮批注导出、**每日复习 SRS**、AI、TTS | 键盘优先、分诊收件箱、沉浸阅读排印 |
| Cubox | 剪藏+网页快照、阅读模式、高亮、AI 摘要 | 收件箱分诊、干净阅读视图 |
| 得到大脑（原 Get笔记） | 语音转笔记、AI 自动归类、主动 AI 助手 | 捕获优先极简输入 |
| Craft | 块编辑、精美排印+主题、双链、发布、模板 | Spaces/Folders/Tags、工作/个人模式 |
| Bear | 内联 MD、250+ 标签图标、**嵌套标签工作区+置顶标签**、9 格式导出、OCR、加密、标题折叠 focus | 极简、Apple 设计奖级打磨 |
| Joplin | 笔记本树、E2EE 同步、剪藏（页面+截图）、插件主题 | 三栏（笔记本树/笔记列表/编辑器） |
| Apple Notes | **置顶**、单笔记加锁、扫描、**智能文件夹**、Quick Note 全局入口 | 侧栏文件夹+智能文件夹、全局快速入口 |

## 三、GitHub 开源调研摘要（路 C，星标为调研时点约数）

| 项目 | ★ | 核心可借面 | 栈相关性 |
|---|---|---|---|
| siyuan | ~47.9k | 块引用+双链、SQL 可查询、闪卡、插件市场、剪藏 | Electron+TS 同壳 |
| Logseq | ~46.1k | 大纲、双链、**图谱**、PDF 标注、插件 API | React-in-Electron 直接同构 |
| Joplin | ~57.9k | 笔记本、E2EE 同步、剪藏、插件主题 | TS Electron |
| Trilium(Next) | ~39.8k | 层级树+克隆、多笔记类型、collections、属性查询、修订、脚本 | TS monorepo Electron |
| AFFiNE | ~83.4k | 文档+无边画布合并、多视图数据库、本地优先 | React+Electron |
| Outline | ~41.7k | 团队 wiki、协作、collections、历史 | 服务端模型，低相关 |
| docmost | ~22.8k | Notion 式编辑器、空间 | NestJS+React |
| Memos | ~65.4k | 微博客时间线、快速compose、标签 chips | Go+React |
| Notesnook | ~15.1k | E2EE、剪藏扩展、提醒 | TS monorepo |
| Standard Notes | ~6.8k | E2EE、扩展系统 | TS |
| Zettlr | ~14.1k | 学术 Zettelkasten、引用、**字数目标**、focus/打字机、图谱、CSS 主题 | Vue+Electron 同壳 |
| MarkText | ~65.4k | 实时预览、**source/typewriter/focus 模式**、导出 | Electron+CodeMirror |
| obsidian-dataview | ~9.5k | 元数据查询语言、表/列表/卡片结果 | 模式可借引擎不可借 |
| Templater | ~5.5k | JS 模板、folder-templates | 模式可借 |
| Obsidian Canvas | （jsoncanvas.org 开放格式） | 无限画布 JSON 格式可自持实现 | 格式规范可借 |
| 另：obsidian-git ~12.5k、obsidian-calendar ~2.3k、obsidian-kanban ~4.6k | | git 自动备份 UX、月历联动日记、MD 节看板 | 模式可借 |

排除面（需新依赖，违反冻结令）：PDF 标注（pdf.js）、Mermaid 渲染（mermaid.js）、OCR（tesseract）、富 WYSIWYG 块编辑器（ProseMirror/TipTap）。

## 四、去重后候选池（真实缺口 × 零依赖可行 × 价值/工作量）

| # | 候选 | 对标 | 可行性 | 价值/工作量 |
|---|---|---|---|---|
| Cand-1 | 图谱视图（canvas 手写力导引，节点=笔记/边=链接，悬停高亮/点击跳转/过滤） | Obsidian/Logseq/siyuan | JS canvas，中 | 高/中 |
| Cand-2 | 反向链接面板（link-service 数据层已有，补 UI：被引列表/跳转/计数） | Obsidian/Logseq/siyuan | JS，低-中 | 高/低 |
| Cand-3 | 随机回顾+「当天在历史上」面板（旧知识重现） | flomo/Readwise Daily Review | JS 查既有 store，低 | 高/低 |
| Cand-4 | StatusBar 字数/阅读时长统计 | Zettlr/flomo 8 维统计 | JS，低 | 中/低 |
| Cand-5 | 视频转录笔记（YouTube/B站 字幕→MD 笔记，复用 yt-dlp 引擎） | Readwise transcripts | ELECTRON 既有引擎，中 | 高/中（字幕可用性有不确定，需探针门控） |
| Cand-6 | 打字机/专注模式（活跃段落居中、余文淡出）+阅读行宽/字号微调 | Bear focus/MarkText/Zettlr/Readwise | CSS/JS，低-中 | 高/低 |
| Cand-7 | 悬停链接预览浮层（[[链接]] 悬停显示目标笔记摘要） | Obsidian page preview | JS，中 | 中/中 |
| Cand-8 | 笔记置顶+彩色标签 UI | Apple Notes/Bear/Trilium | JS/CSS，低 | 中/低 |
| Cand-9 | 智能文件夹（保存搜索规则为虚拟集合） | Apple Notes Smart Folders | JS，中 | 中/中 |
| Cand-10 | 笔记本层级（虚拟笔记本，front-matter 字段，文件不移动） | Joplin/语雀/Bear/PRD 方案 B | 中-大（热区 store.ts） | 中/大（**缓做**：PRD OQ9 决策+触发条件未满足，见 OPEN-DECISIONS OQ-25-02） |
| Cand-11 | 无限画布/白板（jsoncanvas 格式自持实现） | Heptabase/Obsidian Canvas/AFFiNE | JS，大 | 中/大（Backlog） |
| Cand-12 | WebDAV/S3 增量同步 | Joplin/siyuan 同步 | 主进程 JS，中 | 中/中-大（Backlog） |

已核对**不做**的「伪候选」（仓库盘点确认已有）：命令面板/快速切换器、模板、日记、SRS、PDF 导出、快速捕获/托盘、斜杠菜单、大纲面板、历史 diff/版本快照、搜索运算符、暗色自动跟随（system 态 matchMedia 已有）、数据库表+看板视图、媒体播放器。

## 五、选型与五迭代分配（用户裁定：先功能后 UI）

| 迭代 | 版本 | 类型 | 主题 | 吸收候选 | 对标 |
|---|---|---|---|---|---|
| it1 | v0.31.0 | 功能 | 知识连接面 | Cand-1 + Cand-2（同源于 link-service 链接数据，主题内聚） | Obsidian/Logseq/siyuan |
| it2 | v0.32.0 | 功能 | 回顾与统计面 | Cand-3 + Cand-4（同主题：让旧知识流动+产出感知） | flomo/Readwise/Zettlr |
| it3 | v0.33.0 | 功能 | 视频转录笔记 | Cand-5（开工先做真链路可行性探针；探针失败降级=Cand-8+9 置顶+智能文件夹，裁定落 OPEN-DECISIONS OQ-25-01） | Readwise |
| it4 | v0.34.0 | UI | 沉浸阅读面 | Cand-6 | Bear/MarkText/Zettlr/Readwise |
| it5 | v0.35.0 | UI | 连接感知与首用打磨 | Cand-7 + 空状态/引导打磨 | Obsidian page preview/Craft |

选型理由：①it1/it2 为低-中工作量高日用价值的「连接/回顾」双主题，开局稳；②it3 为调研区分度最高的对标项（Readwise 转录）且复用本轮已验证的 yt-dlp 引擎投资，但字幕可用性外部依赖强，故设探针门控+降级预案；③it4/it5 收 UI 面，纯 CSS/JS 零风险，与功能迭代热区正交；④Cand-10/11/12 工作量/风险大，落 Backlog 与缓做登记。

## 六、来源清单（路 B/C 主要引用）

notion.com/help、obsidian.md(+help)、flomoapp.com、wolai.com、yuque.com、flowus.cn/product、heptabase.com、logseq.com、readwise.io/read、cubox.cc、biji.com/getbiji.cn、craft.do、bear.app、joplinapp.org、support.apple.com；github.com：siyuan-note/siyuan、logseq/logseq、laurent22/joplin、TriliumNext/Trilium、toeverything/AFFiNE、outline/outline、docmost/docmost、usememos/memos、streetwriters/notesnook、standardnotes/app、Zettlr/Zettlr、marktext/marktext、blacksmithgu/obsidian-dataview、SilentVoid13/Templater、jsoncanvas.org、Vinzent03/obsidian-git、liamcain/obsidian-calendar、community-archive/obsidian-kanban。星标为 2026-12-29 GitHub API 约数。