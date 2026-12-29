# 本地知识库系统（local_knowledge_base）

纯本地化的知识库桌面系统：链接、图文、视频以 **Markdown + 媒体目录** 保存；内置**独立 MCP 进程**，外部 Agent 可在应用关闭后继续检索/写入知识库。

## 技术栈

- Electron 33 + electron-vite（main / preload / renderer 三入口）
- React 18 + Vite 渲染层
- 纯 TypeScript 领域层（`src/core/`，无 Electron 依赖，应用与 MCP 共享）
- `@modelcontextprotocol/sdk`（MCP stdio + Streamable HTTP 传输）
- 自研内存倒排索引全文检索（中英混合分词，中文 2-gram）

## 目录说明

```
knowledge-base/
├── src/shared/    # 共享类型 / 常量 / IPC 契约
├── src/core/      # ★ 纯领域层（Vault、笔记 CRUD、检索、标签、媒体）
├── src/main/      # Electron 主进程（窗口、IPC、MCP 子进程管理、链接抓取）
├── src/preload/   # contextBridge 白名单 API（window.kb.*）
├── src/renderer/  # React 三栏 UI
├── src/mcp/       # ★ 独立 MCP 进程入口（不依赖 Electron）
└── docs/          # ★ 官网静态页（零构建零依赖：下载/FAQ/隐私政策/系统要求；GitHub Pages /docs 标准路径）
```

用户知识库数据（纯 Markdown）与运行时索引均存放在**代码目录之外**：默认知识库根目录为 `<userData>/kb`，索引在 `<userData>/index/`（按知识库路径分库）。可在应用「设置」中修改。

## 开发与运行

```bash
npm install
npm run dev          # 启动 Electron 应用（开发模式）
npm run typecheck    # 全量 TypeScript 编译检查
```

## 构建

```bash
npm run build        # 产出 out/（main/preload/renderer）与 dist-mcp/（MCP 独立入口）
npm run pack         # electron-builder 打包（Windows nsis/portable）
npm run icons        # 再生品牌资产（build/icon.ico + 托盘双档 base64 常量块）
```

## 许可与隐私

- **许可**：MIT（Copyright (c) 2026 yijiweifeng），详见仓库根 [LICENSE](LICENSE)；第三方组件与运行时引擎（yt-dlp / ffmpeg）许可清单见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
- **隐私**：本地优先——笔记数据全部保存在您自选的目录，无账号、无遥测、不收集个人信息。网络请求仅在您主动使用联网功能（网页剪藏、视频/媒体下载、思源同步、AI 问答、更新检查）时发生；除更新检查（GitHub api.github.com）外，目标均由您指定。崩溃与错误日志仅写入本机应用数据目录（永不上传）。完整隐私政策见应用内「设置 → 关于」或官网 [docs/index.html](docs/index.html)。

## 官网与更新检查

- **官网**：`docs/index.html` 单页（零构建零依赖，浏览器直接打开；GitHub Pages 部署源）——下载区 / 常见问题 / 隐私政策全文 / 系统要求 / 剪藏合规声明；下载入口与 GitHub Releases 同源。
- **更新检查**：应用内「设置 → 关于 → 检查更新」手动触发（零后台轮询、零自动升级）——比对 GitHub Releases 最新版本号，三态呈现：有新版（引导下载页）/ 已最新 / 检查失败（网络不可达时仍给下载页入口，不阻塞使用）。

## MCP 接入（外部 Agent）

MCP server 可脱离 Electron 应用独立运行（stdio 传输）：

```bash
# 方式一：直接用打包后的独立入口
node dist-mcp/bin.js --root <知识库根目录>

# 方式二：开发模式用 tsx 直跑 TS 源码（配合 MCP Inspector 调试）
npm run mcp -- --root <知识库根目录>
npx @modelcontextprotocol/inspector node dist-mcp/bin.js --root <知识库根目录>
```

Claude Desktop / 其他 MCP 客户端配置示例（stdio）：

```json
{
  "mcpServers": {
    "local-kb": {
      "command": "node",
      "args": ["D:/path/to/knowledge-base/dist-mcp/bin.js", "--root", "D:/my-kb"]
    }
  }
}
```

也可在应用「设置 → MCP」中一键启动/停止，或开启 Streamable HTTP（`127.0.0.1:37321`）供同机多客户端复用。

### MCP 工具列表

| 工具 | 读/写 | 说明 |
|------|------|------|
| `search_knowledge` | 读 | 关键词全文检索（返回片段/得分/路径） |
| `get_note` | 读 | 按 id 读取笔记全文（Markdown + front-matter） |
| `list_notes` | 读 | 列出条目（可按类型/标签过滤） |
| `list_tags` | 读 | 枚举全部标签及计数 |
| `list_todos` | 读 | 汇总活跃笔记的 GFM 待办项（可按类型/标签过滤；默认仅未完成） |
| `list_trash` | 读 | 列出回收站笔记摘要（.trash/ 软删除落点，可按类型/标签过滤） |
| `get_backlinks` | 读 | 查询哪些笔记引用了某篇笔记（去重清单 + 每目标引用次数） |
| `get_forwardlinks` | 读 | 查询某篇笔记引用了哪些笔记（未解析与歧义链接不建链） |
| `random_note` | 读 | 从全部活跃笔记中均匀随机抽取一篇完整笔记用于回顾 |
| `get_related` | 读 | 智能相关笔记（共链/共标签/词面重叠三维共现加权评分 + 可解释理由；builtAt 构建时刻披露） |
| `get_summaries` | 读 | 批量读取笔记摘要（手动摘要优先；缺省回落摘录式自动摘要——与桌面端同纯函数同源） |
| `get_vault_stats` | 读 | 库统计（活跃/回收站/标签/四类型分组/媒体分类计数；includeStorage 显式启用附存储字节统计） |
| `list_due_cards` | 读 | 今日复习队列（SRS 到期卡片——SM-2 简化调度；nextDue ≤ 今日按到期日升序 + limit 截断；卡面摘录 = 正文 ```srs 围栏解析） |
| `save_note` | 写 | 新增笔记（对话沉淀知识） |
| `update_note` | 写 | 修改笔记（mtime 乐观锁冲突检测） |
| `delete_note` | 写 | 删除笔记 |
| `restore_note` | 写 | 还原回收站笔记（移回 notes/） |
| `rename_tag` | 写 | 全局重命名标签（to 为既有标签时自动转合并语义；串行 + mtime 乐观锁） |

写权限开关：可在「设置 → MCP 服务」中关闭外部客户端写权限——关闭后写工具调用将被 MCP 端拒绝并披露（只读工具不受影响）；MCP 子进程运行中变更时自动重启即时生效。

所有写入经路径穿越防护与原子写（tmp + rename），与应用端共用同一 `NoteService`，写入后立即进入检索索引。

## 思源笔记导入（手动）

知识库目录本身即思源兼容的纯 Markdown（`notes/*.md` + `media/` 相对路径引用）。在思源笔记中使用「导入 → Markdown」选择知识库的 `notes` 目录即可，零格式转换。

注意：手动导入**会丢失图片与视频**（媒体文件不会被思源导入流程携带）。0.6.0 起内置「思源笔记同步」功能（设置中配置思源地址与 Token 后可推送/拉取，媒体完整双向同步），请使用该功能代替手动导入。