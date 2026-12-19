# 本地知识库 0.8.0「效率与地基」发布计划

> S5 发布事项产出。**声明**：当前环境无独立 release-manager 代理类型，按 software-delivery-pipeline 角色档案的替代条款，由主理人（陆天枢）代行发布经理职责执行本阶段（沿用 0.7.0 先例）。

## 1. 构建产物验证

| 项目 | 结果 |
|---|---|
| `npm run typecheck` | 通过（版本号 0.8.0 下复跑） |
| 全量测试 `npx vitest run` | **642/642 通过**（33 个测试文件；QA 两轮路由判定 NoOne；主理人 G2/G3 独立复核数字一致；手工验证实录 142 项全过见 test_report.md §7） |
| `npm run build`（electron-vite） | 通过 |
| `npm run pack`（electron-builder，win x64，electron 33.4.11） | 通过 |

产物清单（`release/`，时间戳 2026-12-19 23:10）：

- **安装包（本次发布唯一安装包）**：`LocalKnowledgeBase-setup-0.8.0.exe`（84,906,104 字节，附 blockmap 88,783 字节）
- 便携版（历次发布惯例的附带产物）：`LocalKnowledgeBase-portable-0.8.0.exe`（84,682,796 字节）
- 包体抽查：`win-unpacked/resources/` 含 `app.asar` 与 `mcp/bin.js`（extraResources 生效）

安装包行为（沿用既有配置，未改动）：NSIS 非一键安装、可改目录、用户级安装（perMachine=false）、无代码签名；内置 `build/installer.nsh`——升级时检测旧进程，中文弹窗确认后自动关闭旧进程再升级（静默安装默认走「确定」分支）。

## 2. 版本与变更日志

- `package.json` version：**0.8.0**（语义化：新功能 → minor）
- `CHANGELOG.md`：`[0.8.0] - 2026-12-19` 条目已就位——Added：全局快捷键体系（含设置开关与 `?` 帮助面板）、命令面板 Ctrl/Cmd+K、快速切换器 Ctrl/Cmd+O、置顶与最近访问（`.kbmeta/prefs.json` 独立存储）、搜索聚焦快捷键迁移 Ctrl/Cmd+F；Changed：设计 token 系统（内部地基、像素级零差异验证）

## 3. 部署方案

- **部署目标**：Windows 桌面（用户级安装），目标机为用户本机，升级安装至既有目录 `F:\tool\zsk\LocalKnowledgeBase`
- **前置条件**：零新增 npm 依赖；数据向后兼容——本批唯一新增落盘物为 `.kbmeta/prefs.json`（独立偏好文件，版本化、损坏静默降级并隔离坏文件）；`config.json` 只增不改（新增 `shortcuts` 段，缺段时防御式默认启用，既有字段逐项不变——隔离验证 S6 实测）；同步记录文件与笔记 `.md` 零侵入（S7 磁盘终审逐字节核对）
- **步骤**：
  1. 主理人执行 `release\LocalKnowledgeBase-setup-0.8.0.exe /S /D=F:\tool\zsk\LocalKnowledgeBase`（静默升级；旧进程由 installer.nsh 自动处理）。**注意**：Git Bash 环境须 `MSYS_NO_PATHCONV=1`（0.7.0 已踩坑记录在案）；
  2. 安装验证：安装目录 exe 更新时间戳；
  3. 启动验证：应用正常打开，列表/阅读/设置如常；按 `?` 出帮助面板、Ctrl+K 出命令面板、Ctrl+O 出切换器；
  4. （用户可选）试用置顶/最近、命令面板动作、快捷键开关。
- **验证方式**：QA 自动化 642 例 + 主理人隔离手工 142 项（test_report.md §7）+ 安装后启动抽查
- **负责人/时间窗口**：安装与启动由主理人在打包完成后立即执行（用户已授权「好了直接帮我安装好并且打开」）

## 4. 回滚预案

- **触发条件**（任一即回滚）：应用无法启动；笔记数据丢失或损坏；快捷键体系导致既有操作不可用且开关无法恢复；MCP 工具不可用。
- **回滚步骤**：关闭 0.8.0（或经安装器旧进程检测自动处理）→ 重新安装 `release/LocalKnowledgeBase-setup-0.7.0.exe` → 启动。
- **回滚后验证**：应用正常启动、笔记完整、设置保留、MCP 9 工具正常。
- **数据兼容性**：回滚无损——`.kbmeta/prefs.json` 为 0.8.0 新增独立文件，0.7.0 不读不写不删（留盘无害）；`config.json` 的 `shortcuts` 段在 0.7.0 的 config 归一化下属未知键，回滚后该新设置项丢失（降级预期行为），**其余既有设置逐项保留**；笔记/媒体/回收站/同步记录与版本无关。
- **外部副作用提示**：无新增对外副作用；置顶/最近仅写知识库内 `.kbmeta/prefs.json`。

## 5. 发布检查清单

- [x] **P0**：测试报告无未解决源码 Bug（642/642、路由 NoOne；观察项 4 条均非阻塞，见 test_report.md §8；手工 142 项全过无产品缺陷）
- [x] **P0**：构建产物验证通过（见第 1 节）
- [x] **P0**：回滚预案就绪且可执行（0.7.0 安装包在盘、数据回滚兼容，见第 4 节）
- [x] **P1**：CHANGELOG 已更新
- [x] **P1**：部署步骤已写明（用户已授权直接安装并启动）
- [x] **P1**：依赖/环境变量/密钥清单已核对（零新增依赖；无新增密钥；思源 Token 机制未动）

## 6. 发布后事项（非阻塞）

1. 用户试用反馈收集：命令面板动作覆盖度、置顶/最近交互手感、快捷键开关必要性；
2. 下一批（批次 2 v0.9.0「阅读与视觉」）：C03 大纲目录与章节折叠、C19 阅读排版优化、C20 焦点/沉浸模式、C31 悬浮预览卡片、C14 深色模式（依赖本批 token 地基）；
3. 观察项（沿用 0.7.0 记录）：安装器未写系统「设置 → 应用」卸载入口（electron-builder 24.13.3 per-user assisted 安装段不含注册表写入），卸载方式 = 运行安装目录内 `Uninstall LocalKnowledgeBase.exe`；
4. 验证 rig 清理待用户确认：`kb-verify-bulk`、`kb-verify-b1`（含本批脚本与截图）、`kb-backup-check-v052` 临时目录；对照 worktree 已随发布清理摘除。