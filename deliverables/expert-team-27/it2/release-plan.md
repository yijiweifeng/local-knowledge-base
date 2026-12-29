# it2 发布计划 — v0.38.0（expert-team-27 迭代 2/5）

- 版本：package.json 0.37.0 → **0.38.0**（独立 bump；CHANGELOG [0.38.0] - 2026-12-29 Added 段一条目在册——品牌资产+法务三件套+关于面）。
- 产物：`release\LocalKnowledgeBase-setup-0.38.0.exe`（85,303,086 B）+ `release\LocalKnowledgeBase-portable-0.38.0.exe`（85,101,914 B），electron-builder 24.13.3 win x64——打包完成核验通过；构建日志零 `default Electron icon` 警告（win.icon 生效）。
- 纪律：**仅打包不装机**（用户裁定：装机前告知 Stop-Process）；**零 git 提交**（轮内纪律；收官询问裁定）。
- 测试基线：2427 → **2439**（150 文件）。
- 遗留登记（未尽事项）：① exe 本体图标嵌入待签名基建（signAndEditExecutable 实测回退 false——winCodeSign darwin 符号链接非管理员无特权；NSIS 安装器图标已生效）；② mac/linux 图标（.icns/.png 512）未接线（本轮 pack --win）；③ 更新检查面零实现（隐私政策披露口径「后续版本引入将另行披露」）；④ 关于面视觉/交互核验归末版联验 rig 第二波。