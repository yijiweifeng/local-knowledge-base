# it4 发布计划 — v0.34.0 沉浸阅读面

## 版本面

- package.json 0.33.0 → **0.34.0**；CHANGELOG `[0.34.0] - 2026-12-29` Added 一条（去重收敛缘由于条目内登记）。

## 产物（已打包，未装机）

- `release/LocalKnowledgeBase-setup-0.34.0.exe`（85,317,715 B，NSIS）
- `release/LocalKnowledgeBase-portable-0.34.0.exe`（85,094,388 B）
- 核验：test-report.md §1（字节面 + asar 内容面 + 版本双证）。
- 打包过程登记：首跑 portable 目标 ENOENT 残件（AV/文件锁瞬时竞争），复跑全量成功——产物以复跑为准。

## 装机纪律（用户裁定在册）

- **仅打包不装机**——装机版维持 v0.30.7；末版 v0.35.0 经用户确认后装机（装机前告知需 Stop-Process 关闭运行中应用）。
- 回退：零装机零影响；产物目录独立可弃。

## 遗留项

- 打字机淡出/行宽档位视觉核验归末版联验 rig 轮。
- git：轮内零提交纪律延续；收官统一询问推送裁定。