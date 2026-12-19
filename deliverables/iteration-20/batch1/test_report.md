# Test Report · 批次 1（v0.8.0「效率与地基」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-19 ｜ 对象：批次 1 全部施工提交（`9b163d2..HEAD`，6 个提交 / T01–T05）
> 依据：`deliverables/iteration-20/batch1/prd.md`（含 8 条用户裁定回写）、`deliverables/iteration-20/batch1/system_design.md`（907 行，§1.4–1.8 / §1.11 测试表 / §7 任务清单 / §8 共享知识）
> 施工提交：`1b02f44` T01 token ｜ `c195b7f` T02 快捷键 ｜ `f1edbf7` T03 命令面板 ｜ `162f906` T04 切换器 ｜ `53b98b6` T05 置顶与最近 ｜ `42607b4` 一致性审查修正

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **642**（33 个测试文件） |
| Passed | **642** |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 563（全数保持，零回归）+ 增量扩展 7（config-store +4、ipc-contract +3）+ 新增测试文件 72（shortcuts 33 / prefs-service 17 / fuzzy 13 / tokens 9） |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现任何源码缺陷；未发现需修正的测试代码缺陷（无缺 await、无不可达断言、无自证同义反复作为有效断言）。 |
| 测试轮次 | 1 轮（写/审测试 → 运行 → 分析 → 路由；全过即成功退出）。未触及 2 轮上限。 |
| build | **未运行**（遵守硬约束：主理人正用构建产物在隔离 rig 手工 GUI 验证，build 会覆写 dist）。仅 vitest / typecheck。 |

**Coverage 估计（定性）**：四个新增纯逻辑/服务模块（`shortcuts.ts` / `shortcut-table.ts` / `fuzzy.ts` / `prefs-service.ts`）的**全部公共 API**均有用例，且覆盖 PRD 主场景与关键边界（见 §3）；`commands.ts` / `siyuan-gate.ts` / 浮层组件（CommandPalette / QuickSwitcher / ShortcutHelpDialog）为渲染层接线，项目无 jsdom 自动化基建，由主理人隔离手工 GUI 验证覆盖（§7）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run`**：**33 文件、642/642 通过**（Duration ≈ 6.7s）。
- **抖动项处置**：已知既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载下约 1/5 概率）——**本轮全量未触发**，该文件 48/48 通过。处理规则沿用 0.7.0 先例：全量遇该例失败时单独重跑该文件确认，**绝不修改任何 siyuan 模块源文件**（禁改约束）。本轮无需处理。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `AppData\Roaming\local-knowledge-base` / `F:\tool\zsk\data`，未连接真实思源；core 测试全部经 `createTestEnv` 临时目录 + 测后 cleanup。
- **推送状态核实**：`git rev-parse HEAD` 与 `origin/main` 一致（`42607b4`），工作树 clean——工程师「已全部推送」声明属实。

---

## 3. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 3.1 `src/renderer/lib/__tests__/shortcuts.test.ts`（33 例，有效）
- **解析/规范化**：`parseCombo`（mod/shift/alt 前缀、空 spec/缺主键/非法修饰键抛中文错）、`normalizeCombo`（Escape→esc、大小写混合多字符键小写化、mod 宽容 Ctrl/Cmd 任一、裸键与 alt/shift 拼装）——逐值断言，非恒真。
- **冲突检测**：重复组合键、重复 id 注册均抛 `/快捷键冲突/`，且断言「冲突注册不改变注册表」（`list()` 长度不变）——真实测了「不覆盖、不去重」语义。
- **互斥判定序（设计 1.5.3 五步短路）**逐步覆盖：总开关关全静默（Esc/S/K/? 四键）、未注册组合 null、**浮层开只放行 Esc**、**输入态裸键 `?` 被拦而 Esc 与带修饰键组合放行**、`when` 谓词为假不响应、浮层+输入态叠加时 Esc 仍放行。
- **Esc 分层序**：面板→切换器→帮助→编辑→搜索的「关闭即止」语义有专项断言（`commandPalette` 与 `quickSwitcher` 同开时先关面板、不动下一层；帮助/编辑/搜索逐层）。
- **命令表**：`buildShortcutTable()` 全量注册无冲突、必备 id 齐全且键位符合当前迭代（T03 `search.focus`→`mod+f`、`palette.open` 占 `mod+k`；T04 `switcher.open` 占 `mod+o`）、面板/切换器打开动作**互斥双向断言**、计数字段（searchFocusTick/editorSaveTick）只增不清零。
- 断言基于 `store.getSnapshot()` 真实状态与注册表真实查表结果，无实现细节耦合。

### 3.2 `src/renderer/lib/__tests__/fuzzy.test.ts`（13 例，有效）
- **打分四档恒序**（全等 > 前缀 > 子串 > 子序列）断言**次序关系而非绝对分值**（符合设计 1.6.1「单测断言次序关系」），并补「层级差 ≫ 位置/长度罚分」的长目标构造例。
- **大小写不敏感**（两侧 toLowerCase）、**中文标题字符子序列**（纯中文 + 混合中英 `v3程`）、**空查询基线 0 不截断**、**query trim**、**不匹配返回 null**（含顺序颠倒子序列、空目标）、**代理对 emoji 不切断**（码点级操作，`🚀` 整体参与）。
- `fuzzyRank`：按分降序、不匹配剔除、limit 截断、**同分稳定保持输入序**（显式次级键，不依赖引擎排序稳定性）、携带原值引用。
- 纯函数输入/输出具体值断言，无实现细节耦合。

### 3.3 `src/core/__tests__/prefs-service.test.ts`（17 例，有效）
- 全部经 `createTestEnv` 真实临时知识库 + 真实 `NoteService.create/delete` 路径（fixture 真实经过目标路径），测后 cleanup。
- **读写往返**（togglePin/recordRecent 落盘后重新 load 一致）、**原子写**（无 `*.tmp` 残留、文件为完整合法 JSON）、**getData 副本隔离**（调用方改动不影响内部）。
- **MRU 去重前置**（重复记录移到最前）、**容量 RECENT_MAX=20 淘汰最旧**（构造 23 条，断言最新在前、最早两条被淘汰、末位为第 20 条）。
- **剪枝读写两侧**：读侧（删除笔记后 `get()` 即剔除）、写侧（直接构造含陈旧 id 的 prefs.json，`togglePin` 落盘前剔除）；**pins 不剪枝**（删除笔记后置顶保留，UNCLEAR-2）。
- **损坏降级三分**：非法 JSON / 顶层非对象（数组）/ 版本不符 → 均隔离 `*.corrupt-*` + 静默空态，且断言原路径让位；**缺失 → 空态**；**非法 id → ValidationError**（含路径穿越 `../../../etc`）。
- **串行化**：并发 toggle 同一 id 10 次结果收敛（偶数次抵消）、并发记录不同 id 全部保留无互相覆盖。
- **零侵入三断言**：操作前后 `notes/*.md` 逐文件 sha256 串联、`siyuan-sync.json` sha256、`noteFingerprint` 输出均不变；并断言 `.kbmeta/` 落盘物恰为 `[prefs.json, siyuan-sync.json]`（无额外文件、无隔离现场）。**其中 notes 字节 hash 与 siyuan-sync.json hash 是有效守卫**；noteFingerprint 断言见 §8 观察项 O1。

### 3.4 `src/renderer/styles/__tests__/tokens.test.ts`（9 例，有效）
- node fs+正则源码级断言（仿 ipc-contract 惯例）。**边界标记唯一性**、**分区外零 `#hex` 与零 `rgba?(/rgb(` 字面量**、**必备 token 名单全定义**（既有 26 + 新增清单）、**既有 token 值保留不改**（只增不改红线抽查 --bg/--accent/--radius 等）、**正文 border-radius/font-size 无 px/% 裸值**、**box-shadow 零 hex/rgba 颜色字面量**、**间距属性内零标准刻度裸值**（负 margin 配方豁免）、**列宽三处同源**（.sidebar/.item-list/.bulk-bar 用 `--layout-*` token）、**豁免清单保留字面量钉死**（防后续过度 token 化）。
- 断言带失败诊断消息（残留值列表），可定位。

### 3.5 `src/main/__tests__/config-store.test.ts`（+4 例增量，有效）
- 旧配置缺 shortcuts 段 → 规范化补 `{enabled:true}` 且**既有字段原样**（kbRoot/mcp/siyuan 逐项断言不变）；enabled:false 原样保留、非法值（非布尔/段非对象）回落默认；**patch 只动 shortcuts.enabled 不碰 siyuan/mcp/kbRoot**；writeConfig 往返 + 顶层未知键保留。
- 既有断言的更新（`toEqual` 增 `shortcuts` 字段）系 `AppConfig.shortcuts` 必选类型的**必要适配**，既有行为断言（kbRoot/mcp/siyuan）逐字保留，无弱化。

### 3.6 `src/shared/__tests__/ipc-contract.test.ts`（+3 例增量，有效）
- 静态源码级断言：3 个 prefs 频道线名钉死（`prefs:get`/`prefs:togglePin`/`prefs:recordRecent`）、handlers 注册并委托 `ctx.services.prefs.*`、**`core/prefs-service.ts` 不 import electron**（共享知识硬约定，bulk 先例同款）。
- 既有循环（命名正则/唯一性/三处出现性）自动覆盖新频道，未改动。

### 3.7 增量夹具（非断言，必要适配）
- `src/core/__tests__/fixtures.ts`：TestEnv 增装 `prefs: PrefsService`（与 main/ipc-handlers 装配同源）。
- `src/main/__tests__/siyuan-sync-manager.test.ts`：baseConfig 夹具补 `shortcuts: {enabled:true}`（AppConfig.shortcuts 必选所必需）——见 §4 偏差①。

---

## 4. 设计一致性 + 5 处偏差判定表

实现与 `system_design.md` §1.4（token 表）/ §1.5（快捷键）/ §1.6（面板）/ §1.7（切换器）/ §1.8（偏好）逐节核对一致：token 分区结构与命名约定、组合键规范化与 match 五步判定序、Esc 固定层序、模糊打分四档、PrefsService 结构/剪枝/降级/串行化、IPC 三频道三处注册、store 切片与记录时机、UI 三处落位均与设计吻合。工程师记录的 5 处偏差逐条判定：

| # | 偏差 | 判定 | 依据 |
|---|------|------|------|
| ① | `siyuan-sync-manager.test.ts` 夹具加 shortcuts 默认值（清单外触碰） | **合理** | `git diff 9b163d2..HEAD --stat -- src/core/siyuan src/main/siyuan-sync-manager.ts` 为**空**——siyuan 源文件确实零触碰；改动仅在**测试夹具** baseConfig 补 `shortcuts:{enabled:true}`，系 `AppConfig.shortcuts` 必选类型下通过 typecheck 的**必要适配**，纯增量、不改同步逻辑。 |
| ② | CommandPalette 在 T05 被改动（设计 §7 清单缺口） | **合理** | 设计 §7 T05 文件清单确未列 CommandPalette.tsx，但 §1.6.3 明定空查询默认内容为「置顶笔记→最近笔记→常用动作」，且 T03 完成判定 4 要求「置顶/最近落地前自动跳过半程」——置顶/最近切片在 T05 才可用，故 T05 在此**最小触碰**以兑现设计意图（+56 行，仅接入 pinnedIds/recentIds 分区与增量动作）。提交说明已显式登记为「清单遗漏的最小触碰」。 |
| ③ | tokens 测试粒度细化（box-shadow 禁 hex/rgba、font-size 禁裸 px） | **合理（强化守卫）** | 设计 1.11 原文为「border-radius/font-size/box-shadow 声明值均为 var 引用」。工程师细化为：box-shadow **专禁颜色字面量**（hex/rgba）而允许结构偏移分量（如 `inset 0 1px 0`，非颜色）；font-size 禁裸 px。此细化**更精确地落地设计意图**（颜色/尺寸不得硬编码），且与实际 CSS（`box-shadow: inset 0 1px 0 var(--sheen), var(--shadow-sm)`）吻合——若机械要求「全 var」反而误伤合法结构偏移。测试通过，守卫未弱化。 |
| ④ | normalizeCombo 符号键判定（非字母数字单字符为符号键） | **合理（必要修正）** | 设计原文「单字符符号键（如 '?'）→ 键本身（忽略修饰键位）」。工程师以 `/[\p{L}\p{N}]/u` 判定：字母/数字单字符**不**入符号分支（走修饰键分支 → `mod+k`），仅非字母数字单字符入符号分支（→ `?`，忽略修饰）。这正是**避免 Ctrl+K 被折叠成裸 'k'** 的关键——若「所有单字符皆符号键」则 `mod+k` 查表失配。已有专项测试钉死双向（`k`+ctrl→`mod+k`；`?`+ctrl+shift→`?`）。 |
| ⑤ | TYPE_LABEL 按既有代码惯例重复定义 | **合理** | `TYPE_LABEL` 在基线 `ItemList.tsx:26` 已存在（逐组件本地定义惯例）；CommandPalette/QuickSwitcher 各自定义同口径 4 项映射，符合设计「禁跨文件结构重构」约束（合并冗余类出本批范围）。轻微 DRY 观察见 §8 O3，非缺陷。 |

**结论**：5 处偏差全部判定合理，均有设计依据或必要性支撑，无需路由工程师。

---

## 5. 回归风险审查（既有 keydown 监听迁移）

既有散落快捷键监听已按设计迁入注册表并**删除原监听**，逐条核对迁移后无行为丢失：

| 既有行为 | 基线实现 | 迁移后 | 判定 |
|---|---|---|---|
| Ctrl/Cmd+S 保存 | `MarkdownEditor.tsx` window 监听 | `editor.save`（`mod+s`，`when: editing===true`）→ `editorSaveTick` 递增 → 组件监听 tick 调 `doSave`（CONFLICT 确认流保留在组件内） | **无丢失**。tick 守卫（首渲染/ doSave 重建不触发）正确；`when` 谓词经测试覆盖。 |
| 编辑态 Esc 退出 | `MarkdownEditor.tsx` window 监听 | `overlay.close`（`esc`）分层处理器第 2 步（`editing===true → set editing:false`） | **无丢失**。分层序经测试覆盖（面板→切换器→帮助→编辑→搜索）。 |
| Ctrl/Cmd+K 聚焦搜索框 | `SearchBar.tsx` window 监听 | T02 阶段语义不变（`search.focus` 仍占 `mod+k`）→ `searchFocusTick` → 组件 `focus()+select()`；T03 移交命令面板（`palette.open` 占 `mod+k`，`search.focus` 迁 `mod+f`） | **无丢失**，且符合 PRD §6-1 裁定时序。tick 守卫（`<=0` 不触发）正确。 |
| 搜索框内 Esc 清空 | `SearchBar.tsx` 组件级 onKeyDown | **保留**（组件级行为，先于 window 分层处理器，与分层第 3 步天然幂等） | **无丢失**（设计 1.5.5 既有例外保留）。 |
| 搜索聚焦 Ctrl/Cmd+F | —（新增） | `search.focus` 迁 `mod+f`；SearchBar kbd chip 改 `formatCombo('mod+f')`（Ctrl F/⌘ F） | 符合裁定，chip 文案经 `formatCombo` 单一来源。 |

**全渲染层 window keydown 监听从多处收敛为 `App.tsx` 单一入口**（grep 核实仅 `App.tsx:158` 一处 `addEventListener('keydown')`），浮层组件零新增本地 Esc 监听（共享约定走查通过：CommandPalette/QuickSwitcher 仅处理输入框内方向键/Enter，无 window 级 Esc）。`prefers-reduced-motion` 全局规则保留（global.css:222）。**回归风险：低。**

---

## 6. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| **config.json 只增不改**（用户硬约束） | `config-store.ts` diff：`normalizeConfig` 增 shortcuts 段（缺失/非法补 `{enabled:true}`，不碰已有字段）、`mergeConfigPatch` 按字段合并、`writeConfig` 顶层 spread 天然保留未知键；`main/index.ts` defaultConfig 增段。config-store.test 新用例断言「旧配置补默认且既有字段原样」「patch 只动新段」「未知键保留」。 | **通过**（shortcuts.enabled 默认 true，不改旧设置内容）。 |
| **.kbmeta/prefs.json 为新增独立文件** | PrefsService 独占写权限；零侵入测试断言 `.kbmeta/` 落盘物恰为 `[prefs.json, siyuan-sync.json]`；bulk-service「不写 .kbmeta/」明细指同步记录，不受影响。 | **通过**（独立新文件，不冲突）。 |
| **笔记 .md 文件零改动** | 零侵入测试：切换置顶/记录最近前后 `notes/*.md` 逐文件 sha256 串联不变。FRONTMATTER_KEYS/codec/NoteService/思源属性映射/MCP 全批零改动（保护清单 diff 为空）。 | **通过**。 |
| **思源同步零破坏** | `git diff 9b163d2..HEAD -- src/core/siyuan src/main/siyuan-sync-manager.ts` 为**空**；零侵入测试断言 `siyuan-sync.json` sha256 不变、`noteFingerprint` 输出不变。 | **通过**。 |
| **PrefsService 无 electron import（纯 core）** | 源码 grep 无 `from 'electron'`；ipc-contract.test 显式断言钉死（bulk 先例同款）。SafeFs/常量经构造注入或 shared 引用。 | **通过**。 |
| **MCP 9 工具 / vault / note-service / watcher / safe-fs / frontmatter 全批不改** | `git diff 9b163d2..HEAD --stat` 对应路径为空。 | **通过**。 |
| **package.json / CHANGELOG 迭代期不动** | diff 为空（版本号留批次末统一）。 | **通过**。 |
| **既有 563 测试零回归** | 全量 642/642 含既有 29 文件；增量夹具/断言更新均为必要适配且保留既有行为断言（§3.5/3.7）。 | **通过**。 |

---

## 7. 手工验证实录（主理人 · 隔离 GUI + 像素对照 · 2026-12-19）

**Rig 环境**：隔离实例 `npx electron . --user-data-dir=<temp>/udd --remote-debugging-port=9333`（KB 根默认 `<userData>/kb`，真实数据目录零触碰）；CDP 驱动（文本 `Input.insertText`、按键 `Input.dispatchKeyEvent` 带修饰位、`trackDialogs` 自动确认对话框）。种子 72 条笔记（P 组 55 条「面板笔记-NN」供 50 上限测试、F 组 15 条混合中文标题、同名「读书摘录」×2 更新时间不同）+ 回收站 1 条 + 同步记录桩；全部 `.md` 入 sha256 基线。像素对照用 base(9b163d2)/t01(1b02f44)/new(HEAD) 三 worktree 实例 + 自研零依赖 PNG 解码器（zlib inflate + 五类 filter 还原）逐像素比对；**顺序采集**（遮挡窗口不出帧致 `captureScreenshot` 挂起、`bringToFront` 无效——环境坑记录在案）。

**阶段 A 功能场景（99 断言全绿）**：
- S1 命令面板 36 例：Ctrl+K 打开、默认内容仅「常用动作」（置顶/最近空节跳过）、when 谓词（无选中置顶动作不可见、同关键字笔记正常命中）、50 条跨组上限、分组相对序（视图→笔记、动作→笔记）、Enter 先关再执行、Ctrl+F 聚焦 + chip「Ctrl F」、空态文案、思源门槛（面板动作与顶栏**逐字一致** + 自动打开设置）、OQ6 动作抽检（打开设置/快捷键帮助/新建笔记落盘+1/过滤标签 3 条/显示全部/进入与返回回收站/显示最近空态静默）、置顶动作 label 随状态切换且净零、全程无 JS 对话框。
- S2 快速切换器 16 例：Ctrl+O、占位文案、空查询前 50、单层浮层（mask=1）、同名两行以更新时间消歧、Enter 直达（阅读区为较晚一条）、与面板互斥交替不叠加（含浮层只放行 Esc 的拦截语义）、Esc 全关、空态文案。
- S3 快捷键体系 20 例：? 帮助面板（分类导航/编辑/面板/其他 + 键位 Ctrl F/O/S/K、Esc、?）、关闭按钮、Ctrl+S 保存落盘（标记文本入盘）、Esc 退出编辑态、输入态 ? 不开帮助且 **keydown 未被 preventDefault（拦截≠吞键）**且字符正常输入、Esc 清搜索态、总开关关闭后 Ctrl+K/?/Ctrl+F 全静默而鼠标行点击不受影响且开关即持久化、回开即时生效。
- S4 置顶与最近 27 例：★ 按钮状态切换、置顶分组组头 + 行 ★ 标记、组内 updatedAt 倒序、prefs.json 落盘（version=1、pins）、最近分区 ≤10 且最新居首、OQ7（搜索/标签过滤/回收站视图隐藏置顶组、普通列表恢复）、含置顶组批量「选中 ∩ 可见」口径不变、删除置顶笔记后磁盘 pins 保留、已删除笔记最近 UI 即时剪枝 + 磁盘随下次写剪枝、回收站还原恢复置顶、终态 72 条/回收站 2 个、同步记录不变、全程仅两次删除确认。

**阶段 B/C/D 重启链（30 断言）**：S4b 持久化 5 例（重启后置顶组两条次序保持、最近持久、prefs 结构健康、无对话框）；S5 损坏降级 7 例（写垃圾后正常启动、静默空态、隔离文件 `prefs.json.corrupt-*` 生成、置顶操作后 prefs 重建）；S6 配置兼容 + 动效 9 例（config 缺 shortcuts 段默认启用、开关往返后其余既有字段 kbRoot/mediaLayout/mcp/siyuan 逐项不变、reduced-motion 下 transition/animation 归零且恢复还原）。

**S7 磁盘终审 9 例**：`.md` 变更集 = 仅被编辑保存的 1 条、新增 = 仅新建 1 条、缺失 = 仅删除未还原 1 条、其余 70 条种子笔记逐字节不变、同步记录逐字节不变、回收站终态 2 个、prefs 结构健康、pins 正确、recent 无陈旧条目。

**S8 像素对照 13 判定**：① 噪声地板（new 同实例连拍）零差异 ✓；② T01 验收 base↔t01：批量操作栏与回收站**零差异**，v1/v2/v3 各 6px maxΔ1（子像素抗锯齿噪声，占 0.0006%，低于感知阈值），v4 差异集中于设置输入框路径文本尾段（两实例 udd 路径字符数不同，属内容差异非渲染回归）→ **像素级零差异验收 PASS（两处文档化例外）**；③ 参考 base↔new：v1 38px（状态点相位），v2/v3/v8/v9 差异全部由功能新增解释（打开笔记后侧栏「最近」分区出现致列表整体下移、★ 置顶按钮、快捷键开关段）→ 无未解释回归。

**合计 142 项（129 断言 + 13 比对判定）全过，未发现产品缺陷。**

**脚本缺陷分诊（均为验证脚本自身问题，已修正并记录；非产品缺陷）**：① S1「查置顶空态」漏算种子同关键字笔记 → 改 when 谓词断言 + 真不存在查询验空态；② S1 分组序查询「笔记」因子串评分惩罚长度被短标题笔记挤满 50 上限（设计行为）→ 改双组相对序验证；③ S3 '?' 字符输入：CDP `rawKeyDown` 按定义不产字符 → 改 `keyDown+text` 并加 `defaultPrevented` 探针；④ S4/S4b 行标题提取未剥 ★/徽标前缀、prefs 磁盘字段为 `recent`（store 切片名 `recentIds`）、磁盘剪枝口径「读剪枝仅内存、写剪枝落盘」需触发一次写 → 相应修正断言；⑤ S7 哈希循环对缺失文件 ENOENT → 容忍缺失计入 missing 集；⑥ S8 首轮 base 实例误从主仓启动（HEAD 代码冒充基线）+ 旧代码设置弹窗无 Esc 关闭路径（改遮罩点击兼容）+ 遮挡窗口截图挂起 → 顺序采集 + 各 worktree 正确启动。

---

## 8. Known Issues / 观察项分级清单

**源码缺陷：无。测试代码缺陷：无（无需修正项）。** 以下为观察项（均非阻塞）：

| 级别 | 编号 | 观察项 | 处置建议 |
|---|---|---|---|
| 低（说明性） | O1 | 零侵入测试的 `noteFingerprint` 断言在 PrefsService 语境下**技术上不可达失败**——PrefsService 仅接收 id 字符串、从不接触 Note 对象，故 `noteFingerprint(noteA)` 恒等于操作前值。该断言系为兑现设计「三断言」要求而保留；**真正有效守卫是 `notes/*.md` 字节 hash 与 `siyuan-sync.json` 字节 hash 两条**，均已通过。 | 无需修改（移除会偏离设计三断言规格，且该断言无害）。记录在案。 |
| 低（设计既定） | O2 | `recordRecent` 按设计顺序「MRU 去重前置 → 截断 RECENT_MAX → 剪枝」执行，**截断先于剪枝**：若 recent 中存在陈旧 id，单次记录后条目可能少于 20（ older 有效条目不回填）。此为设计 1.8.1 明确指定的顺序，「淘汰最旧」语义保持。 | 非缺陷，符合设计。若未来产品希望「剪枝后补足 20」，需调整顺序（当前不动）。 |
| 低（DRY 观察） | O3 | `TYPE_LABEL`（4 项类型徽标映射）在 ItemList/CommandPalette/QuickSwitcher 三处重复定义。系遵循既有逐组件本地定义惯例 + 设计「禁跨文件结构重构」约束。 | 非缺陷。后续批次若做类名结构性重构可一并收敛（出本批范围）。 |
| 信息 | O4 | 既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载约 1/5 概率）——本轮全量未触发（48/48 通过）。 | 沿用 0.7.0 处理规则：全量遇失败单独重跑该文件确认，不改 siyuan 源文件。 |

---

## 9. 结论

**IS_PASS: YES**

批次 1（v0.8.0「效率与地基」）全部施工提交通过 S4 测试审查：typecheck 绿、全量 **642/642** 通过（33 文件）、既有 563 基线零回归、无源码缺陷、无需修正的测试代码缺陷。新增测试真实测行为、边界覆盖充分（Esc 分层、输入态裸键拦截与修饰键豁免、when 谓词、模糊四档、RECENT_MAX 裁剪、pins 不裁剪、prefs 损坏隔离、零侵入断言、config 只增不改均钉死）。实现与设计 §1.4–1.8 一致，5 处工程师记录偏差经逐条判定**全部合理**。零侵入与保护清单核验全部通过。具备进入发布流程（S5，主理人统一提交 + 批次末版本号 0.8.0）的测试条件。隔离手工 GUI 验证已并入 §7：142 项（129 断言 + 13 比对判定）全过，未发现产品缺陷；G3 门（QA IS_PASS + 手工实录）成立。

---

*本报告由 S4 QA 工程师 严过关 出具；源码 bug 路由判定为「无」，测试代码修正为「无」。所有产出经主理人中转。*