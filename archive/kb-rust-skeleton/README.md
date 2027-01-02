# workbuddy Rust 骨架源码存档（2027-01-02）

本目录是 `E:\workspace\商城\knowledge-base-rust`（workbuddy 做的 LocalKnowledgeBase Rust 改造版，**不完整**）的源码存档，不含 6GB 的 `target/` 构建缓存与 `src-tauri/gen/` 生成物。原目录已删除，新全量 Rust 重构在此路径重建。

## 存档价值（新重构可复用）

- `crates/kb-core`：核心域 13 模块（front-matter 编解码、NoteService CRUD + 原子写 + mtime 乐观锁、倒排索引检索 + 中文 2-gram tokenizer、标签/TODO/双链/历史/prefs/回收站/路径穿越防护），7 集成测试 + 6 单测全绿，数据格式与 Electron 版字节级兼容。
- `crates/kb-mcp`：MCP 服务器 18 工具（与 Electron 版完全同名对齐），stdio + Streamable HTTP 双传输，JSON-RPC 2.0。
- `src-tauri`：Tauri 2 桌面壳 14 个 IPC 命令 + 已验证的 Windows 构建配置要点（withGlobalTauri / icon.ico / capabilities / MSVC 工具链）。
- `frontend`：434 行极简原生 JS 前端（**非** Electron 的 React UI，新重构不沿用，仅留档对照）。

## 已知缺口（新重构需补齐）

IPC 面仅 14/97 频道；缺设置/版本历史/媒体/视频采集/导入导出/备份/AI/SRS UI/批量/思源同步/剪藏/加密/模板/标签治理/MCP 管理/vault 监听/托盘等外围功能；UI 为全新极简版而非 Electron React UI 移植。