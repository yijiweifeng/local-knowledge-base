# it5 发布计划 — 连接感知与首用打磨（v0.35.0，末迭代）

## 版本面

- package.json 0.34.0 → **0.35.0**；CHANGELOG `[0.35.0] - 2026-12-29` Added 一条（Cand-7 伪候选去重缘由于条目内登记）。

## 产物（已打包，未装机）

- `release/LocalKnowledgeBase-setup-0.35.0.exe`（85,318,178 B，NSIS）
- `release/LocalKnowledgeBase-portable-0.35.0.exe`（85,094,774 B）
- 核验：test-report.md §1（字节面 + asar 内容面 + 版本双证）。
- 打包过程：首跑全量成功（it4 ENOENT 残件未复发）。

## 装机纪律（用户裁定在册）

- **仅打包不装机**——装机版维持 v0.30.7；**末版 v0.35.0 经用户确认后装机**（装机前告知需 Stop-Process 关闭运行中应用）。
- 回退：零装机零影响；产物目录独立可弃。

## 遗留项

- 色点/菜单组/CTA 视觉核验归末版联验 rig 轮（it1-it4 同款登记）。
- git：轮内零提交纪律延续；收官统一询问推送裁定。