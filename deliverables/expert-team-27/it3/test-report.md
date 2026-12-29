# it3 测试报告 — 基建（v0.39.0）｜ IS_PASS

> 日期：2026-12-29 ｜ 口径：全量实跑 + 机械核验（cd 绝对路径 ✓ / JSON 反斜杠未涉 / tasklist 涉——pack 首跑残留排查）

## 1. 全量测试

- `npm test`（vitest run）：**153 文件 / 2479 例全绿**（起点 150/2439 → +3 文件 +40 例：app-logger.test 8 / update-check.test 11 / it3-contract-guards.test 21）。
- `npm run typecheck`：首跑 2 错（TS2769 child-process-gone 事件归属——webContents 级不匹配，Electron 33 类型实证为 app 级事件；TS2322 ErrorBoundary stack `error.stack ?? info.componentStack` null 不可赋——`?? undefined` 收敛）→ 修复复跑 **exit 0**。

## 2. 守护钉受控更新（零触自证 + 同步面）

- 频道总数钉 **95→97**：batch3-contract-guards :86 / batch4-contract-guards :107 双钉同轮（expert-team-27 it3 五次受控登记实例两枚——kb:reportError/update:check，沿 C106 体例登记）。
- brand-legal-guards 版本钉 0.38.0→0.39.0（it3 bump 同轮受控同步）。
- **零触自证**（全量绿即证）：overlayOpen 计数钉 25（零新模态——检查区内嵌关于面）/ batch1 推送频道钉 8 枚（两新频道全 invoke 零推送）/ 设置面元数据钉（分区十一/行数 34/divider 9——零新设置行）/ icon-paths 30（零新图标）/ global.css 438=438（零新类——检查区复用 about-section/form-row/btn/form-hint 既有类）/ store.ts 零触碰 / 依赖 runtime 9 + dev 12 冻结（package.json 仅 version 行变更）。

## 3. 机械核验 + 打包实测

- **pack 首跑失败**：NSIS makensis「Can't open output file」——release 目录残留 0.39.0 半成品 exe（164,563 B）占用（疑杀软扫描句柄）→ 删净半成品复跑 **EXIT=0**（踩坑登记 test-report §3 首条）。
- **产物**：`release\LocalKnowledgeBase-setup-0.39.0.exe`（85,309,025 B）+ `release\LocalKnowledgeBase-portable-0.39.0.exe`（85,107,841 B）——打包完成核验通过。
- 构建日志：零 `default Electron icon` 警告（win.icon 生效延续 it2）；版本面 0.39.0 落位（build 脚本输出 + nsis target 行）。
- global.css 注释平衡：`/*` 438 = `*/` 438（node 口径；本轮 CSS 零触——6170 行守恒）。
- site/favicon.png：build/icon.ico 32px 条目 PNG 提取（141 B，签名 89504e47 核验）——零新设计面。

## 4. 走查面登记（rig 面——vitest node 环境零 UI / 零网络）

- **更新检查降级路径**：checkForUpdate failed 三入口（fetcher null / 抛错 / tag 非法）单测全绿——「网络不可达提示 + 下载页入口恒在位」契约 node 断言承载；真实网络可达性（api.github.com 国内环境）归发布走查。
- **日志落盘**：app-logger 真目录回环全绿（首写建目录/三级别格式/轮转链 .1→.2 顶老/封顶/best-effort 不可写零抛错）；userData 真实路径（SHGetKnownFolderPath——坑 #3 在册：APPDATA 注入无效）归运行时走查。
- **三捕获面接线**（window-error/unhandled-rejection/render-error-boundary）：源码级守护钉承载（it3-contract-guards）；运行时触发归末版联验 rig。
- 视觉/交互核验（关于面检查区三态呈现/下载页外链/官网页浏览）归末版联验 rig 第二波。

## 5. 验收对照（PRD §3）

1. AC-1 日志模块：app-logger 零依赖 + 1MB×4 代轮转 + best-effort ✓
2. AC-2 崩溃钩子：四面钩子（process×2 + webContents render-process-gone + app child-process-gone——归属实测修正 §6 登记）✓
3. AC-3 渲染报错通道：kb:reportError 三捕获面 + 白名单 + fire-and-forget ✓
4. AC-4 更新检查：Releases API + semver 纯函数 + fetch 注入三态 + 关于面入口 + 手动触发 ✓
5. AC-5 隐私一致性：legal-texts 更新检查披露 + 日志本机披露（brand-legal 更新检查钉增强绿）✓
6. AC-6 CI：ci.yml 三步门禁 + pack 不上 CI 登记 ✓
7. AC-7 官网：site/index.html 四区 + 六要素 + favicon 派生 ✓
8. AC-8 钉受控：频道钉 95→97 双钉 + 版本钉同步 + 零触自证五项 ✓
9. AC-9 基线：2439→2479 只增 / typecheck 零错 / 零依赖 / css 守恒 ✓