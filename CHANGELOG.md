# Changelog

本仓库为 LocalKnowledgeBase（Electron v0.43.0，仓库 `E:\workspace\商城\knowledge-base`）的全量 Rust 重构版：Tauri 2 桌面壳 + Electron React 前端逐字保留（window.kb shim → Tauri invoke）。功能与 UI 对齐 Electron v0.43.0。

## 0.2.4（2027-01-02）— MCP 子进程装机缺失修复

- 用户实测反馈：装机版 MCP 面板「子进程启动失败: 系统找不到指定的文件 (os error 2)」——根因=阶段 5 打包缺口：NSIS 只装主 exe，kb-mcp.exe 未随包（dev 环境 sibling 命中掩盖缺口）。
- 修复：kb-mcp.exe（2.78 MiB）入库 src-tauri/binaries/ + tauri.conf bundle.externalBin 随 NSIS 装机（sidecar 三后缀命名）；mcp_binary_path 增 sidecar kb-mcp-*.exe 回退（env 覆盖 → 同目录 plain → 扫描回退）。
- 验证：cargo workspace 全绿；装机目录 sidecar 在位；MCP 启动 UI 实证留用户轮。

## 0.2.3（2027-01-02）— 遮罩白字 token 修复（暗主题实测反馈）

- 用户实测反馈（暗主题）：控制条文字对比度不足——根因=--on-accent 暗主题为深色 #062a25（accent 底深字语义），v2 遮罩白字误用致暗主题深色字压暗遮罩不可见。
- 修复：新增 --on-mask: #fff（遮罩面白字 token，:root 定义暗主题继承），v2 分区全部 var(--on-accent)→var(--on-mask)（7 处）；头注同步。
- 验证：tokens/comment-balance 守卫绿；注释平衡 447=447；Rust 零改动。

## 0.2.2（2027-01-02）— 控制条蒙版反差修复（装机实测反馈）

- 用户实测反馈：亮视频画面下控制条文字/数字不可见——单层遮罩过弱（--mask-bg 亮主题仅 42% 暗，白字在亮内容上反差不足）。
- 修复：浮层控制条背景改双层（渐变 + 实底 var(--mask-bg) 叠底，亮主题叠底 ≥66% 暗 / 暗主题 ≥84%）保证白字反差；v2 分区头注①同步；零新 token。
- 验证：tokens/comment-balance 守卫绿；注释平衡 447=447；Rust 零改动。

## 0.2.1（2027-01-02）— 进度条可见性修复（装机实测反馈）

- 用户实测反馈：亮视频画面下控制条进度轨道过淡不可见（透明底 + sheen 描边在亮暗双主题亮内容上均近隐形）。
- 修复（零新 token）：轨道底色改暗底 --mask-bg（亮暗视频双可见）且 4px→6px；缓冲填充 sheen→--text-dim 不透明灰；thumb 由悬停显现改恒显（删 hover/focus 显现规则）；v2 分区头注③同步。
- 验证：tokens/comment-balance 守卫绿；注释平衡 447=447；Rust 零改动。

## 0.2.0（2027-01-02）— 播放器 UI 升级（全自定义控制条）

### 背景与裁定
- 用户实测 Rust 版反馈播放组件过于简陋，要求对齐主流视频播放面板；三裁定：①全自定义控制条（推翻「保留原生 controls」旧红线）②主流标准功能集 ③仅 Rust 版（Electron v0.43.0 冻结参照不动）。

### 新增
- **MediaPlayer 全量重写**（~245→~560 行）：自定义控制条 = 播放/暂停 + ±10s + 时间显示 + 自定义进度条（缓冲指示 + 拖拽 seek + 悬停时间提示 + role=slider 键盘可达）+ 音量（静音切换 + 滑条）+ 倍速六档 + 画中画（特性检测，不支持隐藏）+ 全屏；单击媒体面切换播放 / 双击全屏（220ms detail 守卫）；播放中鼠标静止 2.5s 自动隐藏控制条与光标；中央大播放浮层（暂停态）；加载 spinner；错误面板（四错误码中文文案）+ 重试。
- **键盘快捷键**（作用域 = 指针悬停或焦点所在播放器实例，输入框/编辑器内不拦截）：空格/k 播放暂停、←/→ ±10s、↑/↓ 音量 ±5%、m 静音、f 全屏、0-9 百分比跳转。
- **media-playback.ts +4 纯函数**：seekRatioToTime / bufferedRatio / stepVolume / percentTime（既有 5 函数零改动）。
- **icon-paths-media.ts +8 图标**：play / pause / volume-2 / volume-x / picture-in-picture / maximize / minimize / rotate-cw（Lucide ISC vendoring + 三行来源注释）；icon-governance ICON_NAMES 名单 30→38 受控同步。
- **global.css EOF 新「媒体播放器 v2」分区**（~150 行）：零新 token（遮罩渐变 --mask-bg / 浮层白字 --on-accent / 轨道 --sheen / 已播 --accent），暗色随 token 覆盖自动适配。

### 保留红线（逐字）
- 进度缓存全链路：1s/500ms 节流回写 + ended 清零 + seek/续播即时回写 + canResumeFrom 资格判定；提示式续播文案「从 {mm:ss} 继续」；±10s title 与倍速六档单一来源。
- ViewerEditor 四分支接线零改动；Rust 侧零改动（media_server / prefs / command 全不碰）。

### 验证
- vitest 五件 97 绿：media-player 17 / media-playback 41 / icon-governance 20 / tokens 13 / comment-balance 6（新增 v2 分区钉）。
- tsc 改动文件零新增错误；CSS 注释平衡 447=447；Rust 零改动 workspace 门禁恒绿。

## 0.1.0（2027-01-02）— 全量重构完成（阶段 0-5）

### 阶段 0：备份与清理
- Electron 原版补推 GitHub：v0.42.0 / v0.43.0 提交 + tag v0.43.0（还原锚点）。
- 旧 Rust 骨架（workbuddy 改造版）源码存档备份分支 `rust-skeleton-backup` 后删除。

### 阶段 1：新骨架 POC
- Tauri 2 项目重建（MSVC 工具链 `cargo +stable-x86_64-pc-windows-msvc`，中文路径纪律）。
- `frontend/` 承载 Electron React bundle 逐字（Vite build → dist 直供 frontendDist）；`kb-bridge.js` shim 映射 preload 白名单 API → Tauri invoke（命令名 = Electron 频道 snake_case，单参包命名键，零参 none()），渲染层组件零改动。
- 纵向切片：笔记 CRUD / 检索 / 标签 / 回收站 / 配置 / prefs / 目录选择。

### 阶段 2：核心域移植（crates/kb-core）
- front-matter 编解码（字节级兼容 Electron gray-matter 产物）、NoteService（原子写 + mtime 乐观锁）、倒排索引检索（中文 2-gram + 拉丁词）、标签 / 历史 / 模板 / SRS / 笔记加密（AES-256-GCM）/ 批量操作 / 思源同步引擎 / TODO / 双链 / 媒体布局 / 视频（抖音隐窗解析 + yt-dlp 编排）/ 剪藏 / 导出 / 备份 / 导入 / AI 客户端 / 摘要调度。

### 阶段 3：IPC 面扩全
- **89 命令 1:1**（Electron invoke 频道 ↔ Tauri command snake_case，bridge 全覆盖，机械 diff 验证一致）。
- **8 事件**：kb-changed / video-progress / siyuan-progress / bulk-progress / backup-progress / import-progress / ai-stream / window-close-request（emit 面 8/8 核验）。
- 统一信封 `IpcResult = {ok:true,data} | {ok:false,error:{code,message}}` 原样返回，渲染层拆信封零改动。

### 阶段 4：外围集成（批 1-8）
- 批 1 MCP 服务：kb-mcp 18 工具（stdio + Streamable HTTP 127.0.0.1:37321），冒烟 14/14。
- 批 2 视频下载：引擎多源下载（含国内镜像回退）+ 子进程任务/令牌级取消 + 抖音隐窗（cookie 导出 + detail hook + 验证码窗）。
- 批 3-5 批量操作 / 一键备份（30s 调度 + 三避让门）/ 导入生态（宽限解析 + 媒体本地化）。
- 批 6 思源同步：client/planner/engine 移植 + 管理器（30s 防抖自动推送）。
- 批 7 导出（Edge headless PDF）/ AI 问答（流式）/ 剪藏 / 摘要调度器。
- 批 8 桌面壳：更新检查（GitHub Releases 三态降级）/ 应用日志（1MB×4 代轮转 + panic 钩子 + 渲染层报错通道）/ 窗口边界钳制持久化（960×600 下限 + 500ms 防抖 + 关闭末次写）/ 托盘 + 全局收集窗（420×320，Ctrl+Alt+J）/ C75 退出握手（3s 超时放行）/ 单实例。

### 阶段 5：打包与验证
- **NSIS 安装包**：`LocalKnowledgeBase-Rust_0.1.0_x64-setup.exe`（7.21 MiB，tauri 2.13 bundler）。
- 启动冒烟全绿：窗口标题「本地知识库」/ 启动日志 `[INFO] [main] 应用启动 v0.1.0` / 进程清场零残留 / 窗口边界持久化实库验证（config window 段 2560×1392 落盘）。
- 97 频道机械核对：89 命令 1:1 完全一致 + 8 事件全在。
- 测试基线：**workspace 377/377 绿零警告**（kb-core 273 + kb-mcp 17 + src-tauri 104 中 lib 面）。

### 偏差登记（对 Electron v0.43.0）
1. **portable 无对位**：Tauri 无原生 portable 目标（electron-builder 双产物 → NSIS 单产物承载安装面）。
2. **日志路径**：`<userData>/index/logs/app.log`（Electron `<userData>/logs`；接线经 index_dir）。
3. **全局快捷键冲突预检**：Electron `globalShortcut.isRegistered` 预检 → 插件注册失败降级披露面合并（Tray 主入口仍在）。
4. **PDF 导出**：Edge headless `--print-to-pdf` 替代 `BrowserWindow.printToPDF`（零新增依赖；纸张 A4 headless 默认）。
5. **workArea**：以全屏尺寸钳制（Tauri Monitor 无 workArea 面）。
6. **GUI 对拍**（列表/搜索/写入格式/回收站/历史与 Electron 同库比对）：留用户轮——仅打包不装机纪律，装机需用户确认。

### 构建纪律
- MSVC 工具链必须（GNU dlltool 中文路径挂）。
- E: 盘容量紧张时 `CARGO_TARGET_DIR` 迁他盘（本次构建目录 `C:/temp/kb-rust-target`）。
- 仅打包不装机；装机需用户确认。