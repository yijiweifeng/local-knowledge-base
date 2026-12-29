# LocalKnowledgeBase 第八轮专家团收官报告（expert-team-25 · 调研驱动功能+UI 五迭代）

**项目**：本地笔记本知识库 APP（E:\workspace\商城\knowledge-base）
**轮次**：expert-team-25（第八轮，调研驱动——同类热门产品 15 家 + GitHub 开源 13 项三路调研，取长补短）
**版本跨度**：v0.31.0 → v0.35.0（五迭代，版本单调递增）
**完成日期**：2026-12-29
**状态**：五版本打包完成；**v0.35.0 已装机（2026-12-29 用户裁定，三证全绿，装机版=v0.35.0，启动留用户）**；**git 双提交推送完成（db8337c+f4504c4 → origin/main）**

## 一、迭代总览（先功能后 UI——用户裁定在册）

| 迭代 | 版本 | 内容 | 对标 | 基线 |
|---|---|---|---|---|
| it1 | v0.31.0 | 知识连接面：图谱视图（canvas 手写力导引，零依赖）+ 反向链接面板 | Obsidian/Logseq/siyuan | 2367 例绿 |
| it2 | v0.32.0 | 回顾与统计面：随机回顾 +「当天在历史上」+ 状态栏字数/阅读时长 | flomo/Readwise/Zettlr | 2386 例绿 |
| it3 | v0.33.0 | 智能文件夹（视频转录经真链路探针门控降级——OQ-25-01 在册待复核） | Apple Notes/Bear | 2398 例绿 |
| it4 | v0.34.0 | 沉浸阅读面：打字机淡出（焦点模式）+ 阅读行宽三档 | Bear/MarkText/Readwise | 2405 例绿 |
| it5 | v0.35.0 | 连接感知与首用打磨：笔记彩色标签（溢出菜单+行色点）+ 空态 CTA | Trilium/Craft | 2410 例绿 |

每迭代六件套（prd/design/test-report/release-plan 等）落 `deliverables/expert-team-25/it{1..5}/`；去重收敛、守护碰撞受控登记、探针门控裁定全程 DECISION-LOG 在册。

## 二、机械核验终态（六路门禁不信自报——收官复证）

- **测试基线**：139 文件/~2348 例 → **147 文件/2410 例全绿**（只增不减；it5 终态 10.08s）。
- **typecheck**：零错（tsconfig 全量）。
- **依赖冻结**：runtime 9 / dev 12 零新增（五迭代全程）。
- **DEF-1 注释平衡**：global.css `/*` 433 = `*/` 433 守恒。
- **触碰面**：store.ts 零触（信号源体例承载 C-19/C46 先例族）；palette 47 / overlayOpen 23 / shortcuts 131 / icon 30 零触；频道总数钉 93→94（it3）→95（it5）受控登记双钉同步。
- **产物**：五版 setup+portable 全落 release/；v0.35.0 asar 双证（main noteColors×12 / renderer 笔记颜色×4 / 版本 0.35.0）。
- **rig 末版联验启动烟测**（_scratch-rig25，隔离 userData + CDP 探针）：主窗口 appShell ✓ / it1 图谱段 ✓ / it2 回顾段 ✓ / it3 智能文件夹段 ✓ / it4 token 0.35+680px ✓ / it5「新建笔记」CTA 按钮元素 ✓；装机版 config.json sha 前后同值零损；进程树清场零残留。截图面受窗口不可见限制（rig20 Win32 先例同款约束）——视觉细验归装机后用户会话。

## 三、遗留与裁定待决

1. **装机执行（2026-12-29 用户裁定「装机 v0.35.0」）**：无运行中实例（免 Stop-Process 告知）；NSIS /S 静默升级；三证全绿=注册表 0.35.0 / exe mtime / asar 195ABBBC… 字节同一；config sha C71B71E8… 零损；快捷方式命中；装机版=v0.35.0，装机≠启动——启动留用户。
2. **git 推送执行（用户裁定「提交并推送」）**：树含 et24+et25 混合未提交 → 双提交 db8337c（源码面）+ f4504c4（交付物归档）推送 cfa3d1d..f4504c4 → origin/main，后置零脏零 ahead；release/ 二进制按 .gitignore 先例不入库。
3. **OQ-25-01**：it3 视频转录降级智能文件夹裁定——OPEN-DECISIONS 在册待用户复核。
4. 视觉细验（图谱交互/回顾弹窗/行色点观感/打字机淡出）归装机后用户会话；Backlog：笔记色 Sidebar/图谱着色（it5 非目标登记）、笔记本层级（OQ9 缓做延续）。

**工作区镜像**：deliverables/expert-team-25 按先例同步 E:\workspace\笔记本知识库\deliverables\；根 FINAL-REPORT.md 更新为第八轮。

## 轮后修复轮附记（2026-12-29）

- **v0.36.0**：装机后用户实测报两症修复轮闭合——①分屏无效（paneBNoteId 零生产写入面致守卫恒假退化单栏）→ PaneBPicker 右窗格独立选择器接通双窗格 + divider 常驻；②分段控件窄窗 CJK 竖排 → 容器横滚 + 段 nowrap。typecheck 零错 / 2410 守恒 / DEF-1 436=436；装机三证全绿（注册表 0.36.0 / asar 148C0599… 字节同一）；git b519c79 推送 origin/main。**装机版 = v0.36.0**。详见 DECISION-LOG 修复轮条目。