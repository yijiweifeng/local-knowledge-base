# 测试计划清单 - 链接下载多平台扩展 v0.30.0（链接下载多平台扩展）

> 角色：QA 严过关 ｜ 日期：2026-12-26 ｜ 迭代：expert-team-24
> 性质：test-first 先写测试（写测试角色 ≠ 写代码角色）。本清单只列「测试 → AC 映射」与红绿相位；
> **用例总数不在此写死**——机械计数为权威（口径见 §4），文档计数仅防漂移参考。
> 唯一验收依据：spec.md §9 EARS（AC-1..12）+ uiux.md §1/§2 中文文案定稿 + architecture.md §3/§4。

---

## 1. 测试文件落盘（3 个新文件，零触碰既有测试）

| 文件 | 侧 | 覆盖 |
|------|----|------|
| src\main\__tests__\video-fetcher-error-map.test.ts | main | 错误映射纯函数行为（解析/下载两阶段）+ FORMAT_SPEC avc1 护栏 + geo/非法链接回归 |
| src\main\__tests__\video-cookies.test.ts | main | 隐窗 cookie 导出（成功/失败/超时）+ VideoFetcher cookieProvider 注入（--cookies 透传/降级） |
| src\renderer\components\__tests__\video-saver-v030.test.ts | renderer | VideoSaver placeholder 两分支定稿 + PHASE_TEXT/DOWNLOAD_BUSY 回归守护 |

> 落位说明：任务书示意 src\renderer\__tests__\，但仓内 renderer 测试惯例为模块邻接 __tests__
> （components/__tests__ 与 lib/__tests__，见 icon-governance/video-task 先例），故 placeholder 与
> video-task 守护落 components/__tests__\video-saver-v030.test.ts，遵循既有 vitest 命名纪律。

## 2. 测试 → AC 映射（逐条）

### video-fetcher-error-map.test.ts
| 用例 | AC | 文案来源（逐字） | 红绿相位 |
|------|----|------------------|----------|
| 抖音 fresh cookies → 中文可行动文案 | AC-7 | uiux §2.1 行1 | 红（映射未落地） |
| 抖音签名过期 → 中文可行动文案 | AC-7 | uiux §2.1 行2 | 红 |
| 抖音短链跳转失败 → 中文可行动文案 | AC-7 | uiux §2.1 行3 | 红 |
| 快手链接 → 暂不支持中文 | AC-5 | uiux §2.3 行1 | 红 |
| 微信视频号链接 → 暂不支持中文 | AC-5 | uiux §2.3 行2 | 红 |
| 小红书 300031 → 中文原因 | AC-4 | architecture §3 表（uiux §2 未列，源为架构表） | 红 |
| 小红书 No video formats → 中文原因 | AC-4 | architecture §3 表 | 红 |
| 抖音下载期风控 → 视频下载失败中文 | AC-7 | uiux §2.2 行1 | 红 |
| 抖音下载期签名过期 → 视频下载失败中文 | AC-7 | uiux §2.2 行2 | 红 |
| 下载格式首档优先 avc1 | AC-2 | architecture §1.3/§4 护栏 | 绿（前向守护：现 FORMAT_SPEC 首档已含 avc1） |
| geo-restricted 既有映射逐字 | 回归 | uiux §2.4 | 绿（前向守护） |
| 非法链接 http/https 提示逐字 | AC-6 回归 | uiux §2.4 | 绿（前向守护） |

### video-cookies.test.ts
| 用例 | AC | 契约来源 | 红绿相位 |
|------|----|----------|----------|
| 成功：返回 cookies.txt 路径 + show:false + douyin.com | AC-1 前置 | spec §10 / arch §4 | 红（模块未落地，收集期红） |
| 失败：loadURL 拒绝 → null 交降级 | AC-1 前置 | spec §10 | 红（收集期） |
| 超时：加载不结束 → null 不挂起 | AC-1 前置 | spec §10 | 红（收集期） |
| provider 返回路径 → --cookies 透传 | AC-1 前置 | spec §5 IPC 表 | 红（收集期） |
| provider 返回 null → 不带 --cookies 降级继续 | AC-1 前置 | spec §10 不阻断 | 红（收集期） |

### video-saver-v030.test.ts
| 用例 | AC | 文案来源（逐字） | 红绿相位 |
|------|----|------------------|----------|
| 视频分支 placeholder 定稿 | AC-11 | uiux §1 行视频 | 红（文案未替换） |
| 音乐分支 placeholder 定稿 | AC-11 | uiux §1 行音乐 | 红 |
| PHASE_TEXT 五阶段逐字 | AC-8 回归 | uiux §2.4 / video-task 单点 | 绿（前向守护） |
| DOWNLOAD_BUSY_MESSAGE 逐字 | AC-9 回归 | uiux §2.4 / video-task 单点 | 绿（前向守护） |

## 3. 断言纪律（反作弊对齐）

- 断言值全部取自 uiux.md §1/§2 与 architecture.md §3 定稿逐字，**不取自实现返回值**（反作弊第 4 类）。
- 黑盒优先：错误映射经 parseVideo/downloadVideo 公开 API + mock spawn 断言可观测输出，不绑私有函数名。
- 零 skip / 零 xfail / 零 .only；零删既有测试；零弱化断言；零改 vitest 配置/阈值。
- P0 规则：测试代码零 emoji 图标、零紫粉渐变、零模板味占位。

## 4. 机械计数口径（权威，勿以本文档计数为准）

```bash
cd "E:/workspace/商城/knowledge-base"
# 用例计数（it( 行首锚定，防 describe 嵌套误计）
grep -rcE '^\s*it\(' src/main/__tests__/video-fetcher-error-map.test.ts src/main/__tests__/video-cookies.test.ts src/renderer/components/__tests__/video-saver-v030.test.ts
# 全量红绿（json reporter，不解析 stdout 文本）
npx vitest run --reporter=json --outputFile=out/v030-full.json
```

基线参照：改动前 136 文件 / 2324 例全绿；本迭代新增 3 文件后全量 = 既有 2324 全绿 + 新增红相位用例
（映射 9 + placeholder 2）+ 前向守护绿（avc1/geo/非法链接/PHASE_TEXT/DOWNLOAD_BUSY 共 5）+ video-cookies
收集期红（模块未落地，实现后计入）。既有 136 文件零回归。

## 5. Phase 3 实现对照（开发唯一依据）

- video-fetcher.ts：parseVideo friendly 链补 4 类（抖音凭证/签名/短链、小红书 300031/No video formats、快手/视频号）+ downloadMedia failLabel 分支补抖音两类；FORMAT_SPEC 首档 avc1 护栏保持。
- video-cookies.ts（新）：隐窗 BrowserWindow(show:false) 加载 douyin.com，session.cookies 导出 Netscape cookies.txt；失败/超时返回 null。
- ipc-handlers.ts:727：VideoFetcher 构造第 4 参注入 cookieProvider。
- VideoSaver.tsx:344：两分支 placeholder 替换为 uiux §1 定稿。