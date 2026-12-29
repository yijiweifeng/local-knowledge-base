# it1 发布计划 — v0.37.0（expert-team-27 迭代 1/3）

- 版本：package.json 0.36.0 → **0.37.0**（独立 bump；CHANGELOG [0.37.0] - 2026-12-29 Fixed 段一条目在册——三硬伤加固）。
- 产物：`release\LocalKnowledgeBase-setup-0.37.0.exe`（85,321,990 B）+ `release\LocalKnowledgeBase-portable-0.37.0.exe`（85,098,587 B），electron-builder 24.13.3 win x64，asar 26,433,442 B，setup blockmap 在册——打包完成核验通过。
- 构建日志注记：`default Electron icon is used reason=application icon is not set`——CR-01 图标缺项实证，it2 承载。
- 纪律：**仅打包不装机**（装机需用户确认；装机前告知 Stop-Process）。
- 零 git 提交（轮内纪律；收官询问裁定）。
- 测试基线：2410 → **2427**（149 文件）；typecheck 零错；零新增依赖。
- 签名面：按 D1 裁定延期（signAndEditExecutable: false 现状维持）；信任面缓解由 it2 法务三件套 + it3 官网落地页承载。