# 质量报告 - LocalKnowledgeBase 链接下载多平台扩展 v0.30.0（expert-team-24 Phase 4 终审）

> 角色：QA 严过关 ｜ 日期：2026-12-26 ｜ 迭代：expert-team-24
> 验收唯一依据：spec.md §9 EARS（AC-1..12）+ uiux.md §1/§2 定稿 + architecture.md §3/§4
> 核验方式：全部机械核验（计数/扫描/构建/全量测试），不信自报；编排者自报数仅作对照。

---

## 1. 概览

| 指标 | 值 | 目标 | 判定 |
|------|-----|------|------|
| 冒烟测试（npm run build） | 通过（exit 0，main/preload/renderer 三 bundle 全出） | 通过 | PASS |
| 类型检查（tsc --noEmit） | exit 0 | exit 0 | PASS |
| 全量单测（vitest run） | 2345/2345 passed，0 failed，0 pending | 全绿 | PASS |
| 测试文件数 | 139（基线 136 + 新增 3） | 零删 | PASS |
| 回归率 | 0（基线 2324 例零回归，2345 = 2324 + 21 新增） | 0 | PASS |
| P0 缺陷 | 0 | 0 | PASS |
| P1 缺陷 | 0 | — | PASS |
| 测试完整性反作弊门 | 通过（5 类全过，见 §2） | 通过 | PASS |
| emoji UI 扫描 | UI 面零命中（4 处命中均为既有测试数据文件，非本次改动、非 UI 图标） | 零 | PASS |
| 依赖数 | 9 项不变（AC-10 机械核验） | 零新增 | PASS |

## 2. 测试完整性反作弊门（5 类）

| # | 检测项 | 结果 | 证据 |
|---|--------|------|------|
| 1 | 测试文件/用例被删 | PASS | find 计数 139 = CHANGELOG 基线 136 + 3 新文件；今日 mtime 仅 3 个新文件（07:13/07:16/07:20），既有测试零触碰 |
| 2 | 断言数下降 | PASS | 无 git 仓，以计数核验替代：新增 3 文件 it( 计数 12+5+4=21，与 2345-2324=21 精确吻合；既有文件 mtime 未变即断言未动 |
| 3 | 新增 skip/xfail/.only/focus | PASS | 全仓 grep 零命中；vitest JSON numPendingTests=0 |
| 4 | 断言值硬编码实现输出 | PASS | 21 例断言值逐字回溯契约源：placeholder 两条=uiux §1 表；错误文案 9 条=uiux §2.1/§2.2/§2.3 表；小红书 2 条=architecture.md §3 表 78-79 行；geo/非法链接=uiux §2.4；PHASE_TEXT/DOWNLOAD_BUSY=video-task.ts:62-71 既有常量逐字。无一取自实现返回值 |
| 5 | 测试框架配置篡改 | PASS | vitest.config.ts mtime 2026-12-23（迭代前）；package.json scripts.test 仍为 vitest run，无阈值/豁免变更 |

## 3. 改动影响分析

### 本次改动范围
- 新增：src/main/video-cookies.ts（隐窗 cookie 导出，100 行，零 Electron 依赖泄漏到 video-fetcher）
- 修改：src/main/video-fetcher.ts（mapVideoError 纯函数 +8 分支、FORMAT_SPEC avc1 护栏注释、构造第 4 参 cookieProvider、parseVideo/downloadMedia --cookies 透传、downloadMedia failLabel 走映射单点）
- 修改：src/main/ipc-handlers.ts:107 import + :729-740 VideoFetcher 第 4 参装配 exportDouyinCookies
- 修改：src/renderer/components/VideoSaver.tsx:344 placeholder 两分支
- 新增测试：3 文件 21 例

### 下游影响面与回归优先级
- parseVideo/downloadVideo/downloadAudio 参数链（高）→ 既有 video-fetcher.test.ts 17 例全绿
- video:parse/video:download IPC 行为（中）→ 渲染层契约未变，VideoSaver 仅文案
- cookieProvider 为可选第 4 参（低）→ 不传时 resolveCookiePath 返回 null，旧行为不变
- 回归结果：基线 2324 例零回归。

## 4. AC-1..12 逐条覆盖判定

| AC | 单测覆盖 | 需 rig 手工 | 判定 |
|----|----------|-------------|------|
| AC-1 抖音主链路 | cookie 前置 5 例（video-cookies.test.ts）；解析成功路径为既有行为 | 真实抖音链解析（spec §12 步 3） | 覆盖（单测+手工） |
| AC-2 抖音落库 | avc1 护栏 1 例（前向守护）；下载编排为既有 | 真实 mp4 入库预览可播 | 覆盖（单测+手工） |
| AC-3 无水印 | —（yt-dlp play_addr 引擎行为，不可单测） | 抽帧对比 App 水印版（spec §12 步 6） | 需手工 |
| AC-4 小红书 | 300031 + No video formats 映射 2 例 | 带 xsec_token 分享链实解析 | 覆盖（单测+手工） |
| AC-5 快手/视频号 | 映射 2 例（平台名+暂不支持逐字） | — | 覆盖（单测） |
| AC-6 非法链接 | validateHttpUrl 回归 1 例（逐字） | — | 覆盖（单测） |
| AC-7 抖音风控 | 解析期 3 例 + 下载期 2 例（逐字） | — | 覆盖（单测） |
| AC-8 进度与取消 | PHASE_TEXT 守护 1 例 + 既有取消编排 17 例 | — | 覆盖（单测） |
| AC-9 并发锁 | DOWNLOAD_BUSY 守护 1 例 + 既有 store.ts:2300-2308 拦截 | — | 覆盖（单测） |
| AC-10 零依赖 | 机械核验 dependencies=9 不变 | — | 覆盖（机械） |
| AC-11 UI 收敛 | placeholder 2 例 + emoji UI 扫描零命中 | — | 覆盖（单测+扫描） |
| AC-12 打包纪律 | electron-builder.yml mtime 2026-12-11 未动；build 脚本未变 | — | 覆盖（机械） |

结论：12 条 AC 全部有判定依据；AC-3 及 AC-1/2/4 的真实链路需 rig 手工（spec §12 步骤 3-6），非单测可达面，不计缺陷。

## 5. 失效模式核对（6 类）

| 失效模式 | 结果 | 证据 |
|----------|------|------|
| 抖音 cookie 引导失败降级 | PASS | video-cookies.test.ts 失败/超时 2 例 → null；resolveCookiePath catch 兜底；不阻断主路线 |
| h265 黑屏护栏 | PASS | FORMAT_SPEC 首档 avc1 护栏 1 例钉死（split('/')[0] 含 avc1） |
| 小红书 300031 | PASS | 映射逐字（architecture §3 表）；分支顺序先于抖音 redirect 分支，防误归 |
| 快手/视频号不支持 | PASS | 2 例平台名+暂不支持逐字；不承诺下载成功（spec §2 锁定） |
| 非法链接 | PASS | validateHttpUrl 逐字回归；不发起引擎调用（先验证后 spawn） |
| 并发锁 | PASS | DOWNLOAD_BUSY_MESSAGE 逐字守护；既有拦截逻辑零改动 |

## 6. 生产就绪评级（7 维 × 3 档）

| 维度 | 档位 | 证据 |
|------|------|------|
| 测试 + 回归 | Silver | 21 新例、回归率 0、回归守护进门禁、测试作者与实现作者分离（test-first） |
| 契约 | Silver | 契约先行（spec §5 IPC 表）；cookieProvider 注入与契约一致；错误模型单点（mapVideoError + CoreError） |
| 安全 | Silver | 零新增依赖；输入校验（validateHttpUrl）；cookie 落临时目录不入库；无密钥明文 |
| 无障碍 | Silver | 零新增 UI 面；纯文案改动；键盘流（Enter 解析）不变 |
| 性能 | Silver | 隐窗引导单次 + 20s 超时兜底；无新热点路径；无 N+1 |
| 可观测 | Bronze | 有进度事件 + 错误可见 + version.json；无结构化日志/指标/SLI（应用级既有缺口，非本次引入） |
| 发布安全 | Bronze | 能回退（产物带版本号）；无渐进发布/特性开关（应用级既有缺口） |
| **总档（取最低）** | **Bronze** | 短板为可观测/发布安全两维，均为应用级既有缺口，非本次迭代引入；本次迭代触动的 5 维全 Silver |

离 Silver 差距（应用级，非本迭代代码债）：结构化日志 + 关键指标（可观测）；渐进发布 + 回滚演练（发布安全）。

## 7. P0 缺陷清单

无。三类阻断（正确性缺陷/需求未满足/契约安全数据完整性破坏）逐项核验均为零。

## 8. Advisory（非阻断，记待办）

| # | 项 | 说明 |
|---|----|------|
| A1 | package.json version 仍 0.29.0 | spec §4 锁定「本迭代 bump 0.30.0」；不在 AC-1..12 内，不阻断。建议 pack/release 时 bump + CHANGELOG 0.30.0 条目（沿用 0.29.0 发布先例） |
| A2 | cookies.txt 临时文件用后未显式删除 | 含抖音 cookie（敏感但本地 %TEMP%）；建议 yt-dlp 调用完成后 rm，或记入清理纪律 |
| A3 | AC-1/2/3/4 真实链路待 rig 手工 | spec §12 步 3-6（隐窗导 cookie → 实链解析 → 入库预览 → 无水印抽帧），建议部署前跑一轮 |

## 9. 回归集更新

无新增回归用例——本次 21 例本身即回归守护（映射/护栏/placeholder/PHASE_TEXT/DOWNLOAD_BUSY 均已进门禁，每次全量跑）。

## 10. 上线建议

**通过**（P0 归零，八步门禁全过）。生产就绪总档 Bronze（短板为应用级可观测/发布安全，非本次引入）；若交付目标为商业生产（Silver 线），需补 §6 两项应用级短板；作为既有产品（0.29.0 已发布）的迭代，可进部署，建议附带 A1/A3 待办。