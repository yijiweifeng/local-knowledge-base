# expert-team-28 iter-2（v0.41.0）— 发布计划

> 日期：2027-01-01 ｜ 版本：0.40.0 → 0.41.0（`package.json` + CHANGELOG + `brand-legal-guards` 版本钉同轮同步）

## 1. 发布物

| 产物 | 路径 | 大小 |
|---|---|---|
| 安装包 | `release/LocalKnowledgeBase-setup-0.41.0.exe` | 85,316,072 字节 |
| 便携版 | `release/LocalKnowledgeBase-portable-0.41.0.exe` | 85,114,896 字节 |
| 解包目录 | `release/win-unpacked/` | — |

`npm run pack`（build + electron-builder --win）一次产出；**仅打包，不装机**，装机与 git 推送留收官用户裁定。

## 2. 发布前门禁

- [x] `npm test` 160 文件 / 2533 例全绿（基线 157 / 2512 只增）
- [x] `npm run typecheck` 零错误
- [x] CSS 注释平衡 442/442（DEF-1）
- [x] 计数钉同步：`tokens.test`（新 token + z-index 46/47/48）、`batch7-contract-guards`（:root 128→129）、`brand-legal-guards`（0.41.0）
- [x] 守线：零新依赖、append-only、minWidth 960×600 零改、`E:\tool\zsk` 零触碰、无 git 操作

## 3. 发布后验证（待 rig 9226）

按 `design/test-plan.md` §5.2 窄窗走查：1280 阅读 compact / 1100 列表 280 + bulk 流式 / 960 抽屉 + scrim + 顶栏 4 钮收起 / 连续 resize 恢复 / hint 一次性。运行时行为未在单元测试内覆盖（无 jsdom）。

## 4. 回滚

`release/` 保留历史版本产物；回滚 = 重新 `npm run pack` 于 0.40.0 代码（git 历史未改动本轮提交——本轮零提交，工作树即发布态）。
