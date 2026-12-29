# it3 发布计划 — v0.39.0（expert-team-27 迭代 3/5）

- 版本：package.json 0.38.0 → **0.39.0**（独立 bump；CHANGELOG [0.39.0] - 2026-12-29 Added 段一条目在册——可观测+更新检查+CI+官网四段）。
- 产物：`release\LocalKnowledgeBase-setup-0.39.0.exe`（85,309,025 B）+ `release\LocalKnowledgeBase-portable-0.39.0.exe`（85,107,841 B），electron-builder 24.13.3 win x64——打包完成核验通过；构建日志零 `default Electron icon` 警告。
- 纪律：**仅打包不装机**（用户裁定：装机前告知 Stop-Process）；**零 git 提交**（轮内纪律；收官询问裁定）。
- 测试基线：2439 → **2479**（153 文件）。
- 发布动作（用户面，登记非本轮施工）：GitHub Releases 发布 v0.39.0（tag 形态 v0.39.0——update-check parseSemver v 前缀容忍）；官网 site/ 托管发布（GitHub Pages 或仓库直载——静态页零构建可任意托管）。
- 遗留登记（未尽事项）：① 更新检查真实网络可达性（api.github.com 国内环境）归发布走查——降级面已契约在册；② 崩溃钩子运行时触发面（render-process-gone 等）归末版联验 rig；③ 官网托管发布待定（文件已备）；④ mac/linux 崩溃面与图标沿历轮未尽登记；⑤ exe 本体图标嵌入待签名基建（it2 在册延续）。