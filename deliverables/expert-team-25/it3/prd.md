# it3 PRD — 智能文件夹（v0.33.0，探针门控降级执行）

> 日期：2026-12-29 ｜ 原主题：视频转录笔记（Cand-5，Readwise 对标）｜ 降级依据：OQ-25-01 探针门控（已 RESOLVED 落册，待用户复核）

## 1. 探针门控结果（真链路实证）

- **YouTube**：`yt-dlp --list-subs` 真跑——ConnectionResetError 10054 网络层阻断（3 重试全败）。本机环境不可达。
- **B站**：提取器可达（视频信息/章节/字幕信息均提取成功），但「Subtitles are only available when logged in」——样本视频仅 danmaku 无 CC；AI/人工字幕需登录态 SESSDATA cookie。既有 video-cookies.ts 为抖音 Argus 专用（免登录页面 cookie 即可），B站登录态引导 = 新隐窗流程 + 用户账号依赖 + 逐视频可用性不确定。
- **置顶现状**：C25 置顶组已全量在位（togglePin + palette 动作 + star 行标 + 分组渲染）——降级候选中「置顶」零增量。
- **裁定**：字幕链路不满足门控「可行」口径 → 降级执行「智能文件夹」单主题（置顶已在册）。OPEN-DECISIONS §一 OQ-25-01 行已就地关闭（Resolution 在册）。

## 2. 目标（用户价值）

常用过滤组合命名保存为一键入口（Apple Notes 智能文件夹 / Bear 智能分组对标）：设好「类型+标签+搜索」过滤后存名，下次侧栏一点即回——高频检索路径零重复操作。

## 3. 需求条目（验收口径）

- **AC-1 保存**：侧栏「智能文件夹」分区「保存当前过滤…」→ 内联命名行（输入+保存/取消，Enter 确认）；无活跃过滤时按钮禁用+title 披露；名称 trim 空拒绝。
- **AC-2 应用**：点击文件夹行 = 过滤三元组（type/tag/query）写入 + 退出回收站/待办（类型按钮同口径）；当前过滤与文件夹三元组全等时行高亮 active。
- **AC-3 删除**：行尾 × 按钮（Icon x 既有）即删。
- **AC-4 持久化**：prefs.smartFolders 列表（字段只增不 bump 先例——老 v4 文件缺键 normalize 回落 [] 零回归）；写入通道 prefs:setSmartFolders 全量替换（受控新频道登记）；加载走 kb.prefsGet 搭车一次性。
- **AC-5 守护零增量声明**：零模态（overlayOpen 23 不变）/零 palette 动作（47 不变）/零新图标（x 既有）/零新 token/PREFS_VERSION 零 bump（batch1 钉不涉）。
- **AC-6** 测试基线 ≥2386 只增；typecheck 零错；零新增依赖。

## 4. 非目标（登记）

- 嵌套文件夹/条件规则引擎/文件夹内排序：Backlog（扁平列表克制——Cand-10 笔记本层级同族纪律）。
- palette 入口：命名需模态（overlayOpen 受控链 23→24）——本轮侧栏单入口，双入口原则无分叉风险；Backlog 登记。
- 文件夹计数徽标（命中笔记数）：Backlog（type-count 同款面收益低）。

## 5. 范围修正登记

it3 主题由「视频转录笔记」修正为「智能文件夹」——探针门控预授权降级（OQ-25-01），非计划外扩项。