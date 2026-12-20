# Test Report · 批次 3（v0.14.0「检索深化与安心守护」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：50 迭代计划批次 3 全部施工提交 + BugFix（`4d3d51c..337184c`，11 个提交 / T01–T10 + 1 枚 P2 级 BugFix 双缺陷修复）
> 依据：`deliverables/iteration-50/batch3/prd.md`（541 行，C53–C62 验收标准与文案定稿；§6 九条 OQ 均代理裁定批准，「区分分支来源」验收口径全局门槛）、`deliverables/iteration-50/batch3/system_design.md`（1267 行，D1–D6 定夺 / T01–T10 / §8 共享约定 / UNCLEAR 15 条 / 受控例外 3 处）、11 提交说明正文（实现要点/验证行/例数分列/待手工验证清单/偏差记录）、结构先例 `deliverables/iteration-50/batch2/test_report.md`
> 施工提交：`4d3d51c` T01 C61 ｜ `dae46e8` T02 C62 ｜ `5bb6937` T03 C58 ｜ `b7cbc08` T04 C55(P0) ｜ `fbb25e1` T05 C56 ｜ `eb80785` T06 C54 ｜ `c0cb960` T07 C53(P0) ｜ `da6c7b1` T08 C59 ｜ `3472691` T09 C60 ｜ `d07936a` T10 C57 ｜ **`337184c` BugFix（C62 对话框内色板点击冒泡关对话框 + D6 Esc 层序倒置——双缺陷修复）**；基线 `b4c8994`（v0.13.0；测试基线 = 1230 例 / 60 文件）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **1408**（67 个测试文件） |
| Passed | **1408**（QA 两轮全量均一次通过：第 1 轮常规 reporter 67 文件 1408/1408（Duration ≈ 8.4s）+ 第 2 轮 JSON reporter 逐文件计数轮 67 文件 1408——历批登记 siyuan 并行抖动项本轮 QA 两次全量 **0 次触发**，详见 §2/§9） |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 **1230**（60 文件，全数保持零回归）+ 新增测试文件 **89**（backup-status 12 / note-lock 6 / delete-confirm 18 / search-syntax 28 / drop-media 15 / pdf-export 7 / tag-manage-dialog 3）+ 增量扩展 **89**（query-history +6、prefs-service +22、ipc-contract +10、shortcuts +12、backup-service +5、viewer-find +16、media-service +6、mcp-tools +12）；1230 + 89 + 89 = **1408**，与工程师声明终态逐数吻合。**逐提交例数链与逐文件分列声明全部与实数核对一致**（§2 链式复算）——本批未再现批次 1 P3-1 类口径偏差。文件数链 60→60→61→62→63→63→64→65→66→66→67 逐提交吻合；T10 迁移三测试文件（wiki-links/preview-text/random-review → shared/__tests__）净增减 0、git rename 相似度 99%/100%/98% 核实。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；BugFix 双缺陷修复经四项独立复核全部成立（§3）；未发现需修正的测试代码缺陷（增量测试删改仅为受控例外登记在册：prefs-service 形状断言联动 ×7、mcp-tools 工具数 11→13 与 Token 扫描计数、shortcuts.test 色板层序断言 BugFix 受控增量、tokens.test COLOR_TOKENS 名单 +2——全部逐一举证合规，§5.2/§6.1）。 |
| 测试轮次 | 1 轮审查 + 稳定性复跑（全量两轮，均绿），未触及 2 轮上限的修复循环。 |
| build | **未运行**（遵守硬约束：QA 隔离纪律禁 build/pack、禁启动 electron）。仅 vitest / typecheck / git diff / 源码走读 / 历史探针审查。 |

**Coverage 估计（定性）**：本批新增 7 个纯函数/模块（shared search-syntax、renderer note-lock/delete-confirm/backup-status/drop-media、main pdf-export）全部公共 API 均有用例；C53 操作符解析与后置过滤全形态钉死（普通查询恒等/引号内字面/未闭合容错/同型 OR 跨型 AND/空值空集/倒序与不可变）；C55 编辑入口守卫收敛（tryBeginEditing 六置位点 + 拦截/直通/防御三分支状态机）；C56 删除披露三框文案与计数口径（自身排除/歧义计入/围栏联动/异常降级）编排面以 window.confirm mock 捕获钉死；C60 隐藏窗口编排以 mock deps 记录面钉死（清理必达三路径/busy 互斥确定性闸门/命名序号/参数口径）；IPC 契约 4 新频道显式断言钉死（线名/委托/载荷/preload/kb.ts 包装）；prefs v2 字段演进红线（v2 缺字段补默认/非法剔除/陈旧 id 保留/quarantine 零误伤/写路径字段保全）单测钉死；Esc 层序终态四处同步经 shortcuts.test 钉死（含 BugFix 同开态前置专检语义）。BugFix 新增 tag-manage-dialog.test 3 例为源码级结构断言（DOM 冒泡本体无 jsdom 基建豁免沿历批，活体行为由主理人 rig 手工验证覆盖 §8）。渲染层组件交互（色点/色板/锁定按钮/徽标/Aa .*/✕/导出按钮）为 DOM/CSS 交互，项目无 jsdom 自动化基建（设计 §1.16 豁免口径），由主理人隔离手工验证覆盖（§8，78 断言全绿已并入）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run` 第 1 轮**：**67 文件、1408/1408 通过**（Duration ≈ 8.4s）——终态一次通过。
- **全量第 2 轮**（JSON reporter 逐文件例数提取轮）：67 文件、1408/1408 通过；`siyuan-sync-engine.test.ts` 48/48 绿。**历批登记抖动项「记录丢失重建→重建后本地有改动」并行抖动（约 1/5）本轮 QA 两次全量 0 次触发**——S3 施工期该抖动在 T02/T07 两个提交说明中登记出现（首跑遇抖动单独重跑确认非回归、零源文件改动，纪律沿用），QA 侧同样零触碰（`git diff b4c8994..337184c -- src/core/siyuan/` 为空）。判定：既有观察项，沿用历批口径（§9）。
- **增量逐数核对**（逐提交声明计数 vs 基线 grep 计数 vs 终态 JSON reporter 实数，三方吻合）：
  - 7 个新增测试文件实跑 89 例：backup-status 12 / note-lock 6 / delete-confirm 18 / search-syntax 28 / drop-media 15 / pdf-export 7 / tag-manage-dialog 3——与逐提交声明分列（T03 +12 / T04 +6 / T05 +18 / T07 +28 / T08 +15 / T09 +7 / BugFix +3）全部吻合 ✓。
  - 8 个增量测试文件基线（b4c8994）grep 计数 → 终态实数：query-history 7→13（+6，T01 声明 6 ✓）、prefs-service 32→54（+22 = T01+7 / T03+7 / T04+8，逐提交声明吻合 ✓）、ipc-contract 46→56（+10 = T01+1 / T04+1 / T08+4 / T09+4 ✓）、shortcuts 83→95（+12 = T02+1 / T04+5 / T06+3 / T09+3，BugFix 受控断言改不动例数 ✓）、backup-service 19→24（+5，T03 ✓）、viewer-find 13→29（+16，T06 ✓）、media-service 19→25（+6，T08 ✓）、mcp-tools 32→44（+12，T10 ✓）。
  - 逐提交总数复算：T01 1230+14=1244 ✓、T02 +1=1245 ✓、T03 +24=1269 ✓、T04 +20=1289 ✓、T05 +18=1307 ✓、T06 +19=1326 ✓、T07 +28=1354 ✓、T08 +25=1379 ✓、T09 +14=1393 ✓、T10 +12=1405 ✓、BugFix +3=1408 ✓——**11 个提交总数与文件数链（60/60/61/62/63/63/64/65/66/66/67）全部正确，零口径偏差**。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `%APPDATA%\local-knowledge-base` 与 `F:\tool\zsk\data`，未连接真实思源，未 taskkill msedge，未使用 mcp__knowledge-base 工具，零 git 写操作（逐提交计数全部经 `git show`/`git diff` 只读命令）。工作树 clean（仅本报告落盘），HEAD = `337184c` 与审查对象一致。

---

## 3. BugFix 独立复核（重点 · `337184c` P2 级双缺陷：色板点击冒泡关对话框 + D6 Esc 层序倒置）

> 背景：主理人隔离手工验证（rig kb-verify-i50b3）发现两枚缺陷，同一提交修复——① C62 对话框内色板点击（色块/「无颜色」）冒泡至 mask onClick 连对话框同灭（TagColorPicker 挂 mask 内与 .modal 平级，TagColorPicker 组件 pick/backdrop 均无 click stopPropagation）；② D6 Esc 层序倒置（C62 的「组末位移」把先关色板的正确语义倒置成先关对话框，且被当批 shortcuts.test 断言固化）。修复 = 挂载点包 stopPropagation 阻断容器 + closeTopLayer tagsManage 检查前增同开态前置专检 + shortcuts.test 受控增量改断言 + tag-manage-dialog.test 3 例结构断言。以下五项为 QA 独立复核（不采信提交说明结论，逐项源码/git 历史实证）。

### 3.a 冒泡机理根因独立核实 —— **根因成立，修复充分**

- **源码实锤**（现行文件实读）：TagManageDialog mask `<div className="modal-mask tag-manage-modal" onClick={running ? undefined : closeTagManageDialog}>`（mask 承接点击关框）；`.modal` 子树 `onClick={(e) => e.stopPropagation()}` 在位；色板修复前与 .modal **平级**挂载于 mask 内——色板子树 click 冒泡路径直达 mask onClick，机理链与提交说明逐环吻合。
- **TagColorPicker 组件零改动核实**：`git diff b4c8994..337184c -- TagColorPicker.tsx` 为空；pick 两枚 onClick（色块 L63/「无颜色」L69）与 backdrop onMouseDown（L54）均无 click stopPropagation——组件侧无阻断为事实（侧栏场景 backdrop 全屏覆盖下点击本就被 backdrop 承接，故 C46 时代无此缺陷面；对话框内场景 mask 在 backdrop 之下承接冒泡，缺陷新显）。
- **修复充分性（阻断容器覆盖三路径逐一核实）**：
  - **色块/「无颜色」click 路径**：阻断容器 `<div onClick={(e) => e.stopPropagation()}><TagColorPicker anchor={pickerAnchor} /></div>` 为色板 DOM 祖先——fixed 定位不改变 DOM 层级，色板子树 click 必经过容器被阻断，不再冒泡 mask ✓；
  - **backdrop 路径**：backdrop onMouseDown 即自毁色板（closeTagColorPicker），节点移除后浏览器不再向 mask 派发 click（提交说明 Chromium 活体探针实证 + 主理人 rig s3「backdrop 点击后对话框留存」实探吻合）——无需阻断，语义正确 ✓；
  - **mask 空白关框零回归**：阻断容器为零尺寸 flex item（.modal-mask flex 容器居中语义不受影响），空白区点击不经容器路径、mask onClick 原样 ✓；running 锁语义（`running ? undefined : closeTagManageDialog`）逐字保留 ✓；
  - **侧栏路径零影响**：TagColorPicker 组件零 diff + Sidebar 挂载路径（aside 内，无 mask 包裹）不经阻断容器 ✓；Sidebar 条件卸载 `{!tagManageOpen && <TagColorPicker/>}` 在位（tagManageOpen 期间唯一挂载点 = 对话框内副本，防双挂载双 backdrop）。
- **布局零贡献**：阻断容器无样式（fixed 子树定位不受影响；0 尺寸 flex item 不改 mask 居中）——主理人待手工验证清单第 5 项「对话框居中布局零变化」经 rig s3 覆盖。
- **判定**：修复最小面、机理正确、三路径全覆盖、零副作用。**充分**。

### 3.b D6 层序倒置修复正确性 —— **前置专检语义正确，四处同步齐备**

- **倒置事实核实（git 历史实证）**：基线 `b4c8994` closeTopLayer 检查序实读 = advancedFilter(L91) → **tagColorPicker(L98)** → backupDialog(L105) → … → unsavedChanges(L146) → tagManage(~L153) → renameConfirm(L161)——**位移前色板检查实在 tagsManage 之前**。C62（dae46e8）把色板检查移至浮层组末（renameConfirm 之后）后，tagsManage 检查先于色板 → 对话框+色板同开时 Esc 先关对话框、色板孤儿化（对话框卸载自身副本，Sidebar 重挂载副本复现）——与 C62 提交自身待手工验证第 3 项「对话框内色板打开时先关色板再关对话框（第二次 Esc）」相悖。倒置事实成立。
- **修复语义核实（现行 closeTopLayer 实读）**：检查序终态 = … unsavedChanges(L150) → **同开态前置专检 `if (s.tagManageOpen && s.tagColorPickerTag !== null)` 先关色板留对话框(L159)** → tagsManage(L166，任务锁语义不变) → renameConfirm(L174) → tagColorPicker 组末保留(L183) → 焦点模式(L188) → 编辑态(L194) → 搜索态(L203)。三相位逐一核实：
  - 第一次 Esc（同开态）：专检 closeTagColorPicker + return——对话框留存（管理会话不丢）✓；
  - 第二次 Esc（仅对话框）：tagsManage 检查关框；tagGovernRunning 执行中不关（任务锁语义不变——专检无锁仅辖色板，色板无执行态即关正确）✓；
  - 侧栏色板与其他 z100 对话框同开：tagManageOpen 为假不落专检，那些层检查仍在组末色板检查之前——先关对话框（z100 视觉恒在 z44/45 色板之上，正确）✓；组末色板检查保留承接该场景与单独色板场景 ✓。
- **专检前提核实**：Sidebar 条件卸载保证同开态色板必为对话框自身副本（唯一挂载点）——专检「先关色板留对话框」不会误伤侧栏副本（侧栏副本场景 tagManageOpen 必为假）✓；C62 提层 CSS（.tag-manage-modal 内 backdrop 101 / picker 102）使对话框内色板视觉恒在 z100 对话框之上——先关上层 = 先关色板，语义自洽 ✓。
- **四处同步核实**：① shortcut-table 头注序表（修复段注释 + 终态序表更新）✓；② closeTopLayer 专检 if 分支 ✓；③ App.tsx overlayOpen 名单 17 项不变（本批零新增浮层——App.tsx diff 仅 bootstrap 轻提示块）✓；④ shortcuts.test 断言（§3.d）✓。浮层组件零自建 window Esc 监听约定延续（TagManageDialog/TagColorPicker 无 addEventListener）。
- **判定**：修复正确、语义完备（同开/执行中/renameConfirm/侧栏四场景全有断言或结构性保障）。**成立**。

### 3.c shortcuts.test 受控改断言正当性 —— **原断言固化倒置语义，改断言为纠正非弱化**

- **工程师论证核实**：「位移前色板检查实在 tagsManage 之前，先关色板本为正确语义」——**成立**（§3.b git 历史实证：基线 L98 色板检查先于 tagManage 检查）。对照设计 §1.1-⑮ 原文：「tagColorPicker 现位 advancedFilter 之后（backupDialog/tagsManage 等 z100 锁定层之前）：**若色板在 tagManage 对话框内打开，Esc 会先关对话框（层序错误）**」——该结论与其自身前提**自相矛盾**：前提（色板检查在 tagsManage 检查之前）恰恰意味着同开态 Esc 先关**色板**（检查序即层序），而非先关对话框。设计 D6 据此前提开出的「组末位移」药方反把正确语义倒置。BugFix 提交说明「D6 论据文本与 §1.1-⑮ 实读结论均有事实错误」的记录**如实**——本 QA 独立复核确认设计文档该处结论与代码事实相反（前提正确、结论错误），非工程师推卸。
- **C62 提交原文对照**：dae46e8 待手工验证第 3 项「Esc 层序：对话框内色板打开时先关色板再关对话框（第二次 Esc）；侧栏色板场景回归（色板开着时上层对话框先关）」——C62 实现（组末位移）产出的行为恰与其自列验收预期相悖（先关对话框）；当批 shortcuts.test 新断言「与 tagsManage/renameConfirm 同开先关对话框再关色板」把该倒置行为固化为「正确」。BugFix 改断言 = 恢复 C62 自列验收预期语义，正当性成立。
- **新断言质量**：同开态三相位（第一次 Esc 对话框留存 `tagManageOpen toBe(true)` + 色板先关 `tagColorPickerTag toBeNull`；第二次 Esc 关框；执行中相位先关色板、再 Esc 任务锁不关框 `tagGovernRunning: true` 下 `tagManageOpen toBe(true)`）+ renameConfirm 同规则断言保留 + 阶段间状态复位（`tagGovernRunning: false` 防泄漏后续断言）——断言测真实行为、非恒真非自证。describe/块注释同步更新登记受控增量。**改动为纠正倒置语义，非弱化覆盖**（例数净增减 0：替换 1 例，相位扩充于同一例内）。
- **判定**：受控改断言**正当**。

### 3.d tag-manage-dialog.test 3 例质量 —— **结构钉死有效，活体豁免口径如实**

- 3 例为源码级结构断言（App.tsx overlayOpen 名单源码断言先例同款手法，readFile + 正则/toContain）：① 阻断容器形态正则匹配 `<div onClick={(e) => e.stopPropagation()}>\s*<TagColorPicker`（修复形态钉死——防有人拆容器回归裸挂）；② mask onClick running 锁关框路径逐字保留；③ `<TagColorPicker` 单挂载计数 toHaveLength(1)（防双挂载双 backdrop 回归——Sidebar 条件卸载配套之镜像约束）。
- DOM 冒泡本体无 jsdom 基建——豁免口径沿历批（设计 §1.16「渲染层 DOM 交互无 jsdom 基建——浮层/组件行为以隔离手工验证覆盖为准」）；头注如实登记「活体行为（对话框留存/空白关框/侧栏零影响）待 rig 手工复核清单在案」——主理人 rig s3 9/9 已覆盖（选色后对话框留存/backdrop/重开色板/Esc 先关色板留对话框/色点联动）。
- **判定**：3 例为有效结构防线（形态回归可捕获），活体行为由手工验证闭环覆盖，**质量有效**。

**BugFix 复核结论：IS_PASS 口径内双缺陷修复均正确、完整、零副作用；D6 设计文档事实错误之记录如实；无需返工。**

---

## 4. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 4.1 `src/shared/__tests__/search-syntax.test.ts`（28 例，新增，有效——本批最大纯函数面）

解析 10 例：普通查询恒等零回归（textTokens 原词保序/其余全空——字节级零回归主断言）；tag: 提取（操作符名大小写不敏感 TAG:/Tag: + 值原样保留 + 首尾空白切分剥离）；tag 值大小写敏感（ABC/abc 各自成列）；type: 提取（Type:NOTE → note 大小写归一枚举）；type 非法值归并 emptyType（pdf/空值/纯空白三形态 + Note 合法对照）；tag 空值 emptyTag（含混合查询「有值但含空值项 → 仍空集」）；引号内字面（tag:/type: 前缀字面不作操作符——无转义语法）；未闭合引号容错（`报销 "季度 总结` → textTokens ['报销','"季度','总结'] 不吞后续 token——切分先行扫描序钉死）；同型多值各自成列；混合查询全形态 toEqual 全结构。判定 7 例：tag 精确大小写敏感（全等命中/包含形态不命中/大小写差异不命中）；type 枚举 + 同型 OR；短语不敏感子串**含围栏内命中**（全文语义不排除——C37 口径联动）；跨型 AND 三向（tag∧type∧短语逐一破坏）；同型 OR；emptyTag/emptyType → false 短路；纯 textTokens 恒 true。过滤 5 例：tag 缩减 + snippet/score 原样保留（<mark> 对齐）；跨型 AND 组合；命中而内存无笔记剔除（竞态诚实）；空集短路；空 hits 直通。构造 6 例：全量过滤 + updatedAt 倒序显式排序（乱序输入）；snippet 恒空串 + score 恒 0；纯 type 倒序；空集/全过全量倒序；updatedAt 相等稳定保序；**输入不可变**（store.notes 原序红线）。无空断言；设计 §1.16 T07 行用例清单逐项覆盖。

### 4.2 `src/renderer/lib/__tests__/delete-confirm.test.ts`（18 例 = 纯函数 13 + 编排 5，新增，有效）

buildDeleteConfirmText 5 例：n=0 现状文案**逐字节**（deleteSelected 现状基线）；负数防御；n>0 两行模板逐字（\n 分隔——PRD 定稿）；n=1 单数如实；标题特殊字符（「」【】| 原样嵌入不转义）。countTitleRefs 8 例：自身排除（自引用不计——C43 含自身口径差异点）；excludeId 不在清单全量计入；去重（同篇两处引用计 1）；歧义同名如实计入（丙丁均计——OQ4③ 宁缺勿漏反向的宁多勿漏口径）；围栏排除联动 scanWikiTitleRefs；行内代码与 ![[ 排除联动；回收站排除（活跃切片结构性口径）；空清单 0。编排 5 例（window.confirm mock 捕获 + 测后恢复 + store 复位）：零引用现状单行逐字且取消行为零变化；有引用两行披露（自身排除生效——目标自引 [[合同条款]] 不计、甲乙别名引用计入 n=2）；**异常降级不阻断**（body undefined 坏数据 → scanWikiTitleRefs 抛 TypeError → catch 降级现状文案继续 confirm）；脏草稿守卫先行（editing 脏 → unsavedChangesOpen + intent=delete，confirm 不触达 captured null）；无选中 no-op。断言全部具体值对照。

### 4.3 `src/renderer/lib/__tests__/drop-media.test.ts`（15 例，新增，有效）

extractMedia 9 例：图片 MIME 判定（extractImages 既有口径原样）；视频白名单六扩展名；音频白名单七扩展名；**大小写不敏感 .MP4/.WAV/.WEBM 大写形态入流程**；MIME 图片判定优先（image/mp4 + .mp4 罕见构造 → images 组互斥）；非白名单 ignored（.txt/.pdf/无扩展名静默）；混合四组各就位保序；空输入四组全空；隐藏扩展名构造（'.mp4' 全名末段判定如实登记）。文案 4 例：仅图现状逐字零回归；仅音视频定稿；混合合并；(0,0) 空串 + 负数防御归零。护栏 2 例：buildOversizeMessage 定稿/k<=0 空串；MEDIA_DRAG_MAX_BYTES = 200MB 常量值。File 鸭子类型 stub（name/type/size）node 可测——设计 §1.16 T08 行全覆盖。

### 4.4 `src/main/__tests__/pdf-export.test.ts`（7 例，新增，有效——依赖注入缝编排面）

vi.mock('electron') 工厂 + 全 mock deps 记录面（tmpWritten/loaded/printed/dialogOptions/removed/destroyed/scanned 六面轨迹）：成功路径（临时文件 kb-export-<pid>-<ts>.html + loadFile 同路径 + **printToPDF 参数口径定稿 toEqual({printBackground:true,pageSize:'A4',displayHeaderFooter:false})** + Buffer 落盘 + 返回 {fileName} + 清理必达 destroy=1/rm=[tmp]）；取消静默 null（对话框已弹打印先行 + 产物零写入 + 清理必达）；失败中文（printToPDF 异常 → CoreError /PDF 导出失败：boom/ + 对话框不触达 + 两次调用各清理）；**busy 互斥确定性闸门**（dialogGate promise 挂起持锁 → 二次进入 rejects「已有 PDF 导出任务进行中」→ release 终态 → 释放后可再发起——非时序赌博）；命名（lastDir 同名集合**大小写不敏感**扫描 note.pdf/NOTE (2).PDF → 序号 3 + defaultPath/filters 组合）；homeDir 回退；title 空 → sanitizeFileStem 回退 noteId 主干。清理必达三路径（成功/失败/取消）调用断言钉死——PRD P0「隐藏窗口生命周期红线」自动化面达成；实机窗口/打印管线为隔离手工面（观察项①）。

### 4.5 `src/renderer/lib/__tests__/backup-status.test.ts`（12 例，新增，有效）

backupReminderText 9 例：null → 尚未备份定稿逐字；**29/30/31 天边界三态钉死**（固定时钟注入 NOW——阈值等值 30 天不提醒 > 判定、31 天定稿文案「距上次备份已 31 天…」）；新鲜 1 天静默；未满 24 小时（23.9h）足日计数 0 静默（UNCLEAR-5 足 24h 口径）；非法串（'not-a-date'/''）静默防御；未来时间戳负差静默（时钟回拨防御）；100 天大数如实。formatLocalDateTime 3 例：零填充（09:03）；24 小时制（13:45）；全串正则形态 + 本地时区构造同族。设计 §1.16 T03 行逐项覆盖。

### 4.6 `src/renderer/lib/__tests__/note-lock.test.ts`（6 例，新增，有效）

isNoteLocked 5 例：命中/未命中/空 locks 恒 false（默认未锁定零回归）/陈旧 id 无害保留（已删 id 与存活 id 并存互不干扰——不剪枝口径）/大小写敏感精确；LOCK_BLOCKED_MESSAGE 1 例：PRD 定稿「该笔记已锁定，请先解锁再编辑。」逐字。tryBeginEditing 状态机与 lockToggle 动作面在 shortcuts.test 覆盖（§4.7）。

### 4.7 增量测试文件（8 个，+89 例，均为有效增量）

- **query-history.test.ts**（7→13，+6）：removeQuery 存在剔除新数组保序/不存在**原引用直返**（toBe 同引用 no-op 断言）/trim 口径/大小写敏感/trim 空 no-op 原引用/不可变（输入零改动 + 命中新数组）——pushQuery 既有断言零改动。
- **prefs-service.test.ts**（32→54，+22）：T01 removeQuery 编排 7 例（存在落盘一致/不存在零 IO 文件内容不变/trim/大小写敏感/空 no-op/**串行化并发收敛**/写路径字段保全 pins·recent·tagColors 不丢）；T03 lastBackupAt 7 例（v2 缺字段补默认 null/非法值三形态回落/合法串往返/setLastBackupAt 落盘+重载一致+覆盖写/null 语义保留位/写路径保全/v1 迁移回落后正常）；T04 locks 8 例（v2 缺字段补默认 []/非字符串剔除+陈旧 id 保留/setLock 两态幂等/多 id 独立/非法 UUID ValidationError/串行化并发收敛/写路径保全/**零侵入笔记 .md 字节 hash 不变**——思源零破坏红线）。既有 getData/onDisk 形状断言 7 处受控联动（+lastBackupAt/+locks——D3 登记例外，行为断言零改动，PREFS_VERSION+999 隔离用例原样通过）。
- **ipc-contract.test.ts**（46→56，+10，零删除行纯追加）：4 新频道各 2-4 例——prefs:removeQuery/prefs:setLock 线名+委托；media:saveMediaBytes 线名+kind 分派委托（Buffer.from 结构化克隆 saveImage 同款）+preload/KbApi 契约+**白名单单一来源迁 shared/constants 断言**（别名再导出保引用路径双端同源）；note:exportPdf 线名+薄委托 exportPdfFromHtml+html 空校验+**pdf-export 模块依赖面断言**（electron+ExportNaming 同源、无 renderer 依赖——主进程模块分层）+preload/KbApi 契约（Result|null 取消静默信封）。
- **shortcuts.test.ts**（83→95，+12）：T02 +1（色板层序位移断言——后被 BugFix 受控替换 §3.c）；T04 +5（startEditing 锁定拦截/未锁定直通/无选中防御三分支——**分支来源口径显式入断言名**/lockToggle label 动态+when+keywords/动作表 31→32）；T06 +3（toggle 翻转会话态+current 重置/closeInNoteFind 重置/clearSelection 重置对称）；T09 +3（exportPdf label+keywords/group/when 守卫 selected∧!editing/动作表 32→33 无重名）。
- **backup-service.test.ts**（19→24，+5）：成功终态记录 lastBackupAt（ISO 形态+落盘一致+重载一致）/取消终态不记录（manifest 不写=忠实口径）/任务级失败不记录（目录阻断 mkdir 抛）/prefs 未注入静默跳过（旧装配兼容）/**记录失败不阻断备份**（setLastBackupAt 抛——主链路正常+manifest 照写，best-effort UNCLEAR-6）。
- **viewer-find.test.ts**（13→29，+16）：缺省 options 现状口径逐字零回归/敏感子串/敏感与缺省对照/regex 默认 gi（colou?r 量词两形态）/regex+Aa 叠加去 i（g flag 仅精确命中——OQ2）/无效正则 [] 不抛/**零宽匹配防御**（lastIndex 推进）/特殊字符正则语义原文（子串口径字面 0 命中对照）/中英混排 UTF-16 偏移同构（代理对）/**正则与普通词一致性断言**（无元字词上命中对完全一致——迁移安全网）/空查询三态一致/countTextMatches 透传同构/validateFindQuery 三态（未开恒 true/合法 true/无效 false）/trim 口径同构。
- **media-service.test.ts**（19→25，+6）：saveVideoBytes 命名 <noteId>-<i>.mp4+字节一致+序号递增不覆盖/大写扩展名 .MP4/.WAV 命中/白名单校验中文（视频 .txt 与音频 .mp4 交叉拒绝）/空 buffer ValidationError/非法 noteRel ValidationError/**非目标文件零触碰**（笔记 .md 与既有媒体目录字节不变）。
- **mcp-tools.test.ts**（32→44，+12）：工具数 11→13 受控更新（特性本体）+Token 保密扫描遍历 **13** 工具（textstoHaveLength(13)）；get_backlinks 6 例（去重聚合 refCount 三引合一/自引用忠实含入 LinkPanel 同源/NotFound 中文信封/回收站不可为目标+引用者侧宁缺勿错不建链/**与 buildLinkGraph(notes).inByTarget 同源聚合等价断言**（防直算空真）/零写入目录清单前后对照）；random_note 3 例（空库 isError 中文「暂无可回顾的笔记」C36 同源/**均匀性 vi.spyOn(Math,'random') 固定种子三值互异→全量各中一次**/回收站天然排除+完整笔记 {meta,body} 形态）；includeCompleted 3 例（true 全量含 checked+字段契约不变/缺省仅未完成零回归/文档序）。

### 4.8 BugFix 新增 `src/renderer/components/__tests__/tag-manage-dialog.test.ts`（3 例）

见 §3.d——结构断言三例（阻断容器形态/mask 路径保留/单挂载点），活体豁免口径如实登记。

### 4.9 夹具与受保护测试改动（非断言弱化）

- `core/__tests__/fixtures.ts`：BackupService 装配注入 prefs（+5 行，与 createCoreServices 同源——C58 注入改动面，设计 §2 登记）。
- 受保护测试全数零 diff：siyuan-sync-engine 48/siyuan-sync-planner 67/siyuan-convert 43/siyuan-client 23/siyuan-sync-store 11/note-service 30/history-service 24/bulk-service 31/frontmatter 16/safe-fs 18——全绿（两轮）。
- tokens.test.ts：仅 COLOR_TOKENS 名单 +2（--badge-lock/--find-toggle-active——设计 §2 登记「防漏调校名单增量惯例」，batch2 +10 键先例同款），13 例全过；global.css 新增 hex 字面量仅 token 分区定义 4 处（两 token × 明暗双分区），分区外全 var() 引用——零字面量静态检查持续通过。

### 4.10 总体评价

七个新增测试文件 + 八个增量文件全部断言真实行为（具体值/逐字节对照/引用同一性/确定性注入（busy 闸门/Math.random spy/固定时钟）/跨模块口径联动（scanWikiTitleRefs·buildLinkGraph·wiki-refs·ExportNaming）/源码级结构断言），无空断言、无自证循环、无恒真断言；设计 §1.16 测试表逐行用例清单全覆盖无遗漏；边界钉死到位（未闭合引号/围栏内短语/代理对偏移/零宽正则/29-30-31 天边界/未来时间戳/大小写混排白名单/串行化收敛/歧义同名/自引用排除/坏数据降级）。

---

## 5. 设计一致性 + 偏差判定表

### 5.1 设计 D1–D6 定夺逐条核对（重点项）

| 定夺 | 设计要求 | 实现核实 | 判定 |
|---|---|---|---|
| D1 C53 解析口径 | shared/search-syntax 四函数（parse/matches/filter/build）；引号内字面/未闭合容错/操作符名不敏感/type 归并 emptyType/同型 OR 跨型 AND/empty 标志空集 | search-syntax.ts 实读 + 28 例逐项钉死（§4.1）；matchesSyntax 单一来源 filter/build 共用零漂移 | ✅ 一致 |
| D1 后置过滤编排 | doSearch 增量分支三路径（无操作符直通字节级/token 路径索引零改动+内存过滤/纯操作符全量过滤倒序）；empty 短路不发索引请求；searchQuery 派生（UNCLEAR-2）；recordQuery 原始串 | SearchBar.tsx doSearch 实读（hasOps 判定三路径 + emptyResult 短路 + searchQuery textTokens∨原串 + recordQuery(trimmed) 原样）；索引层（tokenizer/index/search-service）零 diff | ✅ 一致 |
| D2 C55 守卫收敛 | tryBeginEditing 单一入口六置位点收编（startEditing/openInboxNote 守卫可达 + 四新建恒放行）；isNoteLocked/LOCK_BLOCKED_MESSAGE 单一来源；豁免面（UNCLEAR-4） | store.ts 实读六处收编逐一核实（startEditing selected null 防御分支如实）；note-lock.ts 常量单一来源；拦截/直通/防御三分支 shortcuts 断言 | ✅ 一致 |
| D2 IPC 契约 | prefs:setLock 频道五件 + UUID 校验 ValidationError 中文 + 幂等 + 串行化 | ipc.ts/preload/ipc-handlers/kb.ts/ipc-contract 五处实读；prefs-service setLock 实读（assertValidId + enqueue + 两态幂等）；8 例单测钉死 | ✅ 一致 |
| D3 C58 终态记录 | !cancelled 且 manifest 写成功后 setLastBackupAt best-effort；prefs 构造注入零 IPC；取消/失败不记录 | backup-service.ts 实读（manifest atomicWrite 后 try/catch 吞错记录；未注入静默跳过）；5 例编排单测钉死（成功/取消/失败/未注入/记录失败不阻断） | ✅ 一致 |
| D3 启动轻提示 | backupReminderText 纯函数（null/30 天阈值/静默三态）+ bootstrap 接线至多一次非模态 + ?? null 防御 | backup-status.ts/App.tsx 实读（bootstrap 单次执行 + try/catch 静默 + 降级对象缺字段防御如实）；12 例钉死 | ✅ 一致 |
| D4 C59 bytes 通道 | 新频道 media:saveMediaBytes（一动作一频道）；saveVideoBytes/saveAudioBytes 镜像校验命名；200MB 渲染层前置护栏；三态文案；失败不静默 | media-service/ipc/kb/MarkdownEditor 实读（kind 分派 + extname toLowerCase 白名单 + nextIndex 命名 + writeBufferAtomic + 护栏过滤 + buildOversizeMessage 独立追加）；15+6+4 例钉死 | ✅ 一致 |
| D5 C60 编排 | pdf-export.ts 主进程模块 + 依赖注入缝 + busy 锁 + finally 清理必达三路径 + 命名职责留主进程 + assembleExportHtml 抽取共享 | pdf-export.ts/store.ts 实读（注入缝六面 + finally destroy/rm/busy 释放 + ExportNaming.sanitizeFileStem/uniqueFileName 主进程 + 抽取段零行为变更）；7 例 mock deps 钉死 + exportCurrentHtml 既有 21 例回归绿 | ✅ 一致 |
| D6 C57 迁移 | 三模块整文件迁 shared（wiki-links + preview-text 连带 + random-review 同源增迁）；git mv + import 改址 + 零行为变更；48 例迁移全绿 | git rename 相似度 99%/100%/96% + 三测试 99%/100%/98%；残留 import grep 零命中；wiki-links 48/preview-text 21/random-review 7 迁移后全绿；ToolContext/bin.ts 零扩展 | ✅ 一致 |
| D6 C62 层序 | 色板复用三件配套（条件卸载/提层 CSS/层序）——**组末位移前提被 BugFix 证伪**：对话框内色板 z101/102 恒在 z100 之上，先关上层 = 先关色板 | 现行 closeTopLayer 前置专检语义正确（§3.b 三相位实证）；组末检查保留承接侧栏场景；四处同步齐备。**设计 D6 论据与 §1.1-⑮ 结论的事实错误由 BugFix 如实记录**（§3.c） | ✅ BugFix 修正后一致 |
| C61 回填+单删 | research 内 setInput 一步；removeQuery 纯函数（trim/大小写敏感/no-op 原引用/不可变）；prefs:removeQuery 新频道；✕ 悬停可见 stopPropagation；Delete 键 | SearchBar/query-history/prefs-service/ipc 实读（research setInput(q) 先行；removeQuery 原引用直返；✕ span role=button + stopPropagation + aria-label；Delete 键 recentIndex 收敛）；6+7 例钉死 | ✅ 一致 |
| C62 色点 | 对话框行色点+颜色按钮+色板复用；命令面板 filter.tag.* 行内色点（动作结构零改动渲染派生）；零新存储零新 IPC | TagManageDialog/CommandPalette/Sidebar 实读（tagColors 切片订阅 + id 前缀判定 + 类族复用 ≤8px；CommandAction 类型零改动）；C46 侧栏行为零回归（TagColorPicker 零 diff） | ✅ 一致 |
| C54 options 扩展 | 三函数同构第三参只增不改；缺省字节级零回归；flags 口径（默认 gi/Aa 叠加去 i）；无效正则 []+validateFindQuery；零宽防御；会话态三重置点 | viewer-find.ts/store/ViewerFindBar/ViewerEditor 实读（planTextMatches/countTextMatches/validateFindQuery + toggle 动作 + selectNote/clearSelection/closeInNoteFind 三重置 + 重放 effect 依赖扩展）；16 例钉死 | ✅ 一致 |
| C56 披露接线 | buildDeleteConfirmText 单一来源；计数 = scanWikiTitleRefs 复用+自身排除+回收站天然+歧义计入；守卫先行零改动；降级不阻断 | delete-confirm.ts/store deleteSelected 实读（try/catch 降级 + confirm 文案来源替换 + 既有删除链路零改动）；18 例钉死 | ✅ 一致 |
| C58 存储体检 | 复用既有 HistoryStats（偏差 §5-1）；「最近备份」行插入位（版本历史快照行后/数据备份行前）；「尚未备份」+ 非法串防御 | SettingsDialog 实读（行插入位正确 + formatLocalDateTime + NaN 回落「尚未备份」）；storage-service.ts 零 diff（inspect 零改动——复用定夺达成） | ✅ 一致 |

### 5.2 偏差判定表（工程师登记 + QA 独立发现，逐条判定）

| # | 偏差 | 登记处 | QA 核实 | 判定 |
|---|---|---|---|---|
| ① | T03 StorageReport 复用既有 HistoryStats（PRD 字面「新增 historyBytes/historyCount 字段与新行」与 0.10.0 既有字段/行重叠） | 设计 §5-1/UNCLEAR-1 + T03 提交说明 | storage-service.ts 零 diff 核实；「版本历史快照」既有行零改动；本批实际增量 = 「最近备份」行 + lastBackupAt 链路——复用避免冗余字段，PRD 意图（可见性）完整达成 | **接受** |
| ② | T08 音视频白名单迁 shared/constants + media-service `export const VIDEO_EXTS = SHARED_VIDEO_EXTS` 别名再导出 | 设计 §5-3 + T08 提交说明（「纯别名零行为变化，import-service 零触碰」如实声明） | 别名保留 0.11.0 ImportService 引用路径与 ipc-contract 断言形态（既有引用零改址）；双端同源单一事实源达成；ipc-contract 新增「白名单单一来源迁 shared」断言钉死 | **接受** |
| ③ | T10 设计 D6 迁移改址清单笔误——wiki-links「'../../shared/constants' → '../constants'」实际应为 './constants'/'./types'（'../' 指向 src/ 不存在模块，TS2307 实证后按真实解析修正） | T10 提交说明（「设计文档 D6 迁移改址清单笔误一处」如实记录） | 实读迁移后 wiki-links.ts import './constants'/'./types'/'./preview-text' 正确；设计 D6 原文确系笔误（迁移后模块与依赖同目录）；48 例迁移同源全绿 + typecheck 绿实证行为等价 | **接受**（设计文档笔误，实现修正如实记录） |
| ④ | **T10 之外重点独立发现——设计 §1.1-⑮ 实读结论与代码事实相反**：设计称「若色板在 tagManage 对话框内打开，Esc 会先关对话框（层序错误）」，但其自身前提（色板检查在 tagsManage 检查之前）恰恰意味着先关色板；C62 据此错误结论实施组末位移反成倒置 | BugFix 提交说明（「D6 论据文本与 §1.1-⑮ 实读结论均有事实错误」如实记录）+ 本报告 §3.c 独立实证 | git 历史实证基线检查序（色板 L98 先于 tagsManage）；C62 提交自列验收预期（先关色板再关对话框）与其实现相悖；BugFix 前置专检恢复正确语义。**记录如实**——设计文档该处确系结论性事实错误（前提正确结论自相矛盾），非工程师归因偏差 | **接受**（BugFix 修正 + 如实记录；设计文档勘误留档本表） |
| ⑤ | T05/T06/T07/T08 四项 P1/P2 顺延（批量路径披露/全词匹配/联想提示与 file: 结论/跳过文件披露） | 各提交说明 + 设计 UNCLEAR-7/8 与 D4 登记 | PRD P1「应该」非承诺；顺延项逐条登记在案；范围纪律达成（风险 9 缓解） | **接受** |
| ⑥ | **QA 独立发现（未登记微差）**：IPC 载荷类型落位 ipc.ts（MediaSaveMediaBytesPayload/PrefsSetLockPayload/NoteExportPdfPayload 等），设计 §2 文件清单字面写 types.ts | T08/T09 提交说明如实记录实际落位（「ipc.ts 常量+载荷+KbApi」/「契约链五件：ipc.ts NoteExportPdf + NoteExportPdfPayload/Result」） | 既有先例核实：PrefsTagColorPayload/PrefsQueryPayload 等全部 IPC 载荷类型本就在 ipc.ts——实现遵循既有惯例更一致；设计 §2 清单字面不精确（与 ③ 同类文档笔误）；行为零差异 | **接受**（P3 观察级登记，建议设计文档下轮修订顺手勘误） |

**判定汇总**：6 处偏差/微差全部**接受**——①②⑤为设计已登记偏差（复用定夺/别名迁移/顺延纪律），③④为设计文档事实错误由实现/BugFix 如实修正记录（重点复核项：③ T10 改址笔误记录如实、④ §1.1-⑮ 结论与代码事实相反的记录如实），⑥为 QA 独立发现的未登记微差（载荷类型落位遵循既有先例、提交说明如实描述、建议下轮文档修订勘误）。无一处偏离 PRD 裁定语义或红线。T01/T02/T04/T09 四提交声明「无偏差」核实属实。

---

## 6. 回归与红线审查

### 6.1 既有 1230 零回归

- 全量 1408 = 1230 基线 + 178 增量（§2 逐数吻合）；两轮全量既有测试零失败。
- 既有受保护测试全数通过：siyuan-sync-engine 48/48、siyuan-sync-planner 67/67、siyuan-convert 43/43、siyuan-client 23/23、siyuan-sync-store 11/11、note-service 30/30、history-service 24/24、bulk-service 31/31、bulk-manager 31/31、frontmatter 16/16、safe-fs 18/18、tokens 13/13、config-store 58/58 等（两轮全绿）。
- 增量测试既有断言零弱化（逐文件删除行核实）：ipc-contract.test **零删除行**（纯追加 +10）；query-history.test 零删除行；viewer-find/media-service/backup-service 零删除行；prefs-service.test 删除行仅 getData/onDisk 形状断言 7 处 += 字段联动（设计 §1.14 受控例外登记——行为断言零改动，PREFS_VERSION+999 隔离用例原样通过）；mcp-tools.test 删除行仅工具数 11→13 与 Token 扫描计数联动（特性本体登记）；shortcuts.test 全批删除行仅注释/标题/import 行 + BugFix 受控断言替换（原断言固化倒置语义——§3.c 正当性成立）；tokens.test 仅 COLOR_TOKENS 名单 +2（设计 §2 登记惯例）。

### 6.2 零新增依赖与零 config 禁区

- `git diff b4c8994..337184c -- package.json package-lock.json` **空** ✅；迭代期版本号未动（0.13.0，typecheck 输出头核实——批次末统一 v0.14.0 纪律）；CHANGELOG.md/README/electron.vite.config.ts/tsconfig*.json 零 diff ✅。
- **config 零变更红线**：src/main/config-store.ts 与 src/main/index.ts **零 diff** ✅；shared/types.ts diff 仅 PrefsData +2 字段（lastBackupAt/locks——prefs 契约非 config）；C58 走 prefs 非 config（备份目录会话记忆沿用 exportLastDir/backupLastDir 既有会话态，无 config 新段）✅；零禁区键（siyuan/shortcuts/reading/theme/mcp 五段结构零触碰）✅。
- prefs 演进仅 C55/C58 白名单**文件内**字段（locks/lastBackupAt，version=2 字段只增不 bump——PREFS_VERSION 常量与 v1 迁移分支/quarantine 隔离分支零触碰，diff 核实）✅；v2 文件缺字段补默认（normalize 单测钉死）+ 非法剔除 + 陈旧 id 保留 + 写路径字段保全（pins/recent/tagColors/queries 零丢失——§8 s1 手工 6/6 双证）✅；零新增目录 ✅（C59 走既有 media/videos|audio；C60 产物库外；其余零落盘）。
### 6.3 Esc 层序终态四处同步（含 BugFix 修正）

- **最终序核实**（shortcut-table.ts 头注序表 + closeTopLayer if 链实读）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind（非模态）→ hitsPreview（非模态）→ captureOverlay（非模态）→ unsavedChanges → **tagsManage（锁定；与 tagColorPicker 同开态前置专检：先关色板留对话框——C62/D6 修复）** → renameConfirm（锁定）→ tagColorPicker（非模态——浮层组末：侧栏色板与其他层同开先关上层））→ 焦点模式 → 编辑态 → 搜索态。
- **四处同步逐一核实**：① 头注序表（T02 位移记录 + BugFix 修正段双层如实登记）✅；② closeTopLayer 前置专检 if 分支（现行 L159，tagsManage 检查之前）+ 组末检查保留（L183）✅；③ App.tsx overlayOpen 名单 **17 项不变**（本批零新增浮层——C59 拖拽非浮层/C60 原生保存框/C55·C58 无浮层；App.tsx diff 仅 bootstrap 轻提示块）✅；④ shortcuts.test 断言（同开态三相位 + renameConfirm 同规则 + 任务锁——BugFix 受控增量 §3.c）✅。
- 浮层组件零自建 window Esc 监听：TagManageDialog/TagColorPicker grep addEventListener 零命中 ✅；注册表命令零新增（仅 closeTopLayer 检查序调整——零新增快捷键零新增层）✅。

### 6.4 IPC 4 频道注册一致

shared/ipc.ts 常量 4 枚（prefs:removeQuery/prefs:setLock/media:saveMediaBytes/note:exportPdf）+ 载荷类型（落位 ipc.ts 遵循既有先例——§5.2-⑥）+ KbApi 声明 + preload 白名单 4 方法（纯 invoke 转发）+ ipc-handlers 4 handle（信封既有；exportPdf 薄委托 pdf-export 主进程模块——「Electron 能力留主进程」纪律强化）+ kb.ts 4 包装（saveMediaBytes File→arrayBuffer→Uint8Array 结构化克隆 saveImage 同款）+ ipc-contract 显式断言 10 例（线名钉死/委托核对/pdf-export 模块依赖面分层断言）——**四处（含第五处 kb.ts 包装）一致** ✅。C58 零新增 IPC（core 服务间直调 setLastBackupAt——PrefsService 注入 BackupService）✅；C57 MCP 独立进程零 Electron IPC 频道 ✅。

### 6.5 MCP 13 工具 + Token 纪律

工具数断言 11→13（特性本体受控更新）：tools-read 8（既有 6 + get_backlinks + random_note）+ tools-write 5 = **13**（grep 计数核实）✅；**Token 保密扫描遍历全 13 工具**（textstoHaveLength(13)——新工具返回值纳入扫描）✅；独立进程红线保持（bin.ts/ToolContext 零扩展——新工具消费面 = notes 服务 + shared 纯函数）✅；新工具全只读零新增写路径（get_backlinks 反链去重聚合/random_note 均匀抽取/list_todos includeCompleted 增参——零写入目录清单前后对照断言钉死）✅；错误信封中文口径沿用（NotFoundError「笔记不存在: {id}」/isError「暂无可回顾的笔记」C36 同源）✅。
### 6.6 迁移重构零残留（T10）

- git rename 相似度：wiki-links.ts 99% / preview-text.ts 100% / random-review.ts 96%；三测试文件 99%/100%/98%——整文件迁移零内容重写 ✅。
- 残留 import grep（renderer/lib/wiki-links|preview-text|random-review 引用）：**零命中** ✅；消费方改址 7 处（LinkPanel/ViewerEditor/url-sanitize/ItemList/HoverPreviewCard/advanced-filter/commands）+ 测试联动，全部 import 路径变更零行为变化（diff 核实各 1-4 行）。
- 既有 wiki-links 48 例/preview-text 21 例/random-review 7 例迁移后全绿（同源断言）✅；shared/ 三模块零 electron 零 DOM 零 store（MCP 进程可达性达成——import './constants'/'./types'/'./preview-text' 同目录正确解析，T10 笔误修正实证 §5.2-③）。

### 6.7 思源语义零破坏

- **src/core/siyuan/ 全目录零 diff** ✅；noteFingerprint/siyuan-sync.json 结构/note-service/history-service/frontmatter 零 diff ✅；全 diff grep `custom-kb-*` 仅命中 PRD/设计文档文字（红线纪律陈述本身），源码零新增属性 ✅。
- C55 锁定态仅存本地 prefs（零侵入测试：setLock 前后笔记 .md 字节 hash 不变钉死——不进 front-matter/指纹/同步记录）✅；C59 媒体插入致 body 变更按「本地改动」重推为既有语义（零特殊处理代码；快照合法触发既有纪律）✅；C57 全只读 ✅；C58/C60/C61/C62 零触库 ✅。

### 6.8 界面文案与 PRD 定稿逐字抽查

| 文案 | PRD 定稿 | 实现核实 | 结果 |
|---|---|---|---|
| 删除披露（n>0） | 「另有 {n} 篇笔记引用了 [[{title}]]，删除后这些链接将成为未解析链接。」 | delete-confirm.ts 模板逐字（\n 分隔）+ 编排捕获断言 | ✅ |
| 删除确认基线（n=0） | 「确认删除「{title}」？将移入回收站，可一键还原。」 | 同上逐字（现状零回归） | ✅ |
| 锁定拦截 | 「该笔记已锁定，请先解锁再编辑。」 | note-lock.ts LOCK_BLOCKED_MESSAGE 单一来源逐字 | ✅ |
| 锁定按钮 | 「锁定」/「解锁」+ title「锁定笔记，防止误改」/「解锁笔记」 | ViewerEditor 按钮三元逐字 | ✅ |
| 锁定徽标/反馈 | 「已锁定」「已解锁」 | badge badge-lock + store setLock 逐字 | ✅ |
| lockToggle 动作 | 「锁定当前笔记」/「解锁当前笔记」+ keywords 锁定/解锁/保护 | commands.ts 动态 label 逐字 | ✅ |
| 最近备份行 | 「最近备份」/「尚未备份」/「最近备份：{yyyy-MM-dd HH:mm}」 | SettingsDialog + formatLocalDateTime 逐字 | ✅ |
| 启动轻提示 | 「尚未备份知识库，可在设置中「备份」。」/「距上次备份已 {n} 天，可在设置中「备份」。」 | backup-status.ts 两态逐字 | ✅ |
| PDF 导出 | 「导出 PDF」+ title「将当前笔记导出为 PDF 文件」+「已导出 PDF」+ busy「已有 PDF 导出任务进行中」 | ViewerEditor/commands/store/pdf-export 逐字 | ✅ |
| Aa/.* 按钮 | title「区分大小写」「正则表达式」+ 计数区「正则表达式无效」 | ViewerFindBar 逐字 | ✅ |
| 拖拽三态文案 | 「已插入 {n} 张图片（保存笔记后生效）」/「…个视频/音频文件…」/「…张图片、…个视频/音频文件…」+「已跳过 {k} 个超过 200MB 限制的文件」 | drop-media.ts 逐字（仅图态现状零回归） | ✅ |
| 帮助面板双行 | 「搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。」+「文内搜索支持正则（.* 按钮）与大小写敏感（Aa 按钮）。」 | ShortcutHelpDialog L45-46 逐字 | ✅ |
| C62 颜色按钮/过滤项 | 「颜色」（侧栏同款）/「过滤标签：{tag}」 | TagManageDialog/commands 逐字 | ✅ |
| random_note 空库 | 「暂无可回顾的笔记」（C36 同源） | tools-read.ts isError 逐字 | ✅ |
| 搜索占位 | 「全文检索（中文/英文，多词为且关系）…」（零回归） | SearchBar 占位零 diff | ✅ |

### 6.9 视觉与样式红线

- global.css 新增 hex 字面量**仅 token 分区定义 4 处**（--badge-lock 明暗 + --find-toggle-active 明暗）——分区外零字面量静态检查（tokens.test 13 例）持续通过 ✅；COLOR_TOKENS 名单 +2 键（防漏调校惯例）✅。
- z-index 阶梯登记依设计 §8：对话框内色板提层走局部覆盖（.tag-manage-modal 内 backdrop 101 / picker 102——modal 100 族之上；既有 2/5/40/44/45/60/100 不动）✅；字符图标零资源原则延续（Aa/.* /✕/色点/徽标全文字或 CSS 形态——本批零图片资源）✅。
- 暗色覆盖分区：两新 token 对应校 ✅；本批零新增动效（reduced-motion 全局归零天然覆盖）✅。
---

## 7. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| 九特性零写文件（C53/C54/C55/C56/C57/C58/C60/C61/C62） | 代码核实：纯渲染层（会话态/纯函数/内存计算/类驱动 CSS）+ C55/C58 仅 prefs + C57 MCP 只读 + C60 产物库外；单测零落盘依赖 | ✅ |
| C59 零侵入例外口径（目标笔记仅引用行变更 + 非目标笔记不变） | media-service 测试「非目标文件零触碰：bytes 落盘前后笔记 .md 与既有媒体目录字节不变」断言钉死；零新增目录（media/videos|audio 既有） | ✅ |
| prefs.json version=2 字段只增不 bump | PREFS_VERSION 常量/v1 迁移分支/quarantine 隔离分支零触碰（diff 核实）；normalize 单测（缺字段补默认/非法剔除/陈旧 id 保留）+ 写路径字段保全（pins/recent/tagColors/queries 零丢失）+ §8 s1 手工 6/6 双证 | ✅ OQ3 红线达成 |
| 思源同步语义零破坏 | src/core/siyuan/ 零 diff + 零新增 custom-kb-* + 锁定态不进指纹（setLock 字节 hash 断言）+ C59 body 变更重推既有语义零特殊代码（§6.7） | ✅ |
| 搜索索引层零触碰 | src/core/search/（tokenizer/InvertedIndex/search-service）零 diff；limit 50 口径零改动（缩减为如实口径 OQ1③）；解析纯函数普通查询恒等断言钉死 | ✅ |
| 既有保存/删除流 | deleteSelected 仅 confirm 文案来源替换（n=0 逐字零回归）；脏守卫先行口径零改动（编排测试 captured null + unsavedPendingIntent 断言）；doSave C43 检测链零触碰 | ✅ |
| 既有编辑态语义 | 未锁定笔记全路径直通（tryBeginEditing 收编不改行为——四新建路径恒放行 + startEditing 无选中防御分支断言）；focusMode 互斥收敛保持（store.set({editing:true, focusMode:false}) 同款） | ✅ |
| 既有快捷键与 Esc 层序 | 零新增快捷键零新增层；仅 tagColorPicker 检查序位移 + BugFix 前置专检（§6.3 四处同步）；overlayOpen 名单 17 项不变 | ✅ |
| 既有渲染契约 | viewer-find 缺省口径逐字回归（16 例中「缺省 options = 现状口径字节级零回归」钉死）；TagColorPicker 组件零 diff；wiki-links 迁移零行为变更；ItemList 搜索分支零触碰（T10 仅 import 改址） | ✅ |
| 既有测试基线 | 1230 例不回归；受控例外仅登记在册（prefs 形状断言 ×7 / mcp 工具数 11→13 / shortcuts 层序断言 BugFix 受控增量 + tokens COLOR_TOKENS 名单 +2）——其余一律只增不改（§6.1 逐文件删除行核实） | ✅ |
| 受保护源文件零 diff | vault/vault-watcher/safe-fs/frontmatter/note-service/history-service/rename-refs-service/tag-governance-service/tag-service/storage-service/search//bulk//siyuan//config-store/main-index/CHANGELOG/README/electron.vite.config 全数零 diff（git diff --stat 核实空） | ✅ |
| 浮层禁自建 window Esc 监听 | TagManageDialog/TagColorPicker grep addEventListener 零命中（共享约定延续） | ✅ |
| 隐藏窗口生命周期红线（C60） | finally destroy + rmTmp 三路径（成功/失败/取消）调用断言钉死（pdf-export.test 清理必达）；实机任务管理器/临时目录核验留安装后走查（观察项①） | ✅ 自动化面达成 |

---

## 8. 手工验证实录

### 8.1 主理人隔离手工验证实录（已并入 · 2026-12-20）

**环境**：rig `kb-verify-i50b3`，BugFix 后修复版构建干净谱系，%TEMP% 隔离 udd + 10 篇种子笔记 + prefs v2 缺 locks/lastBackupAt 种子。CDP 驱动，真实数据目录与思源实例零触碰。

**断言 tally（全绿 78）**：

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| s1 prefs 字段演进 | **6/6** | version=2 不 bump / pins·recent·tagColors·queries 零丢失 / 零 quarantine / 延迟回写口径如实登记——字段默认补齐为读时 normalize、盘上回写搭首次 prefs 保存，幂等无害，功能闭环由 s4/s5/s11 E2E 三证 |
| s2 C61 | **8/8** | 两词记录新在前 / 点击回填+重搜——批次2观察项闭环 / ✕ 单删落盘+下拉即时刷新 |
| s3 C62 | **9/9** | 对话框颜色按钮 / 色板复用同在场 / **BugFix 复核：选色后对话框留存** / 色点订阅联动 / 重开色板 / Esc 先关色板留对话框——D6 层序修复验证 |
| s4 C58 | **6/6** | 尚未备份态文案 / 备份目录可写 / **端到端真实备份**：开始备份→完成终态→时间戳子目录+manifest→prefs.lastBackupAt ISO 落盘→设置行时间戳态 |
| s5 C55 | **10/10** | 锁定按钮 title 定稿 / locks 落盘 / 已锁定徽标 / 解锁按钮态 / **编辑守卫拦截+状态栏告知** / 阅读不受影响 / 快速收集豁免面 / 解锁复原+编辑恢复 |
| s6 C56 | **5/5** | 删除确认文案逐字「另有 2 篇笔记引用了 [[被引-目标]]，删除后这些链接将成为未解析链接。」/ 回收站落盘 / 还原卫生 |
| s7 C54 | **9/9** | Aa/.* 双按钮 title 定稿 / 缺省双关零回归 / 大小写不敏感 3 命中 / Aa 开启 1 命中 / 激活态 aria-pressed+data-active 分支来源口径 / 正则 [ABC]\d+ 3 命中 / 无效正则文案 / 切换笔记会话态重置 |
| s8 C53 | **6/6** | tag:工作 2 篇 / 「精确短语」2 篇丙排除 / tag:项目+词 AND 叠加 / 裸 tag: 容错 / 未知操作符容错 / 帮助面板语法行 |
| s9 C60 | **3/3** | PDF 双入口存在性——不点击避让用户桌面原生对话框 / 观察项登记 |
| s11 磁盘终审 | **16/16** | 字节变更集空——s6 删除经还原复原 / 回收站 0 / 同步记录逐字节不变 / history 零新增——本批无 body 覆写面 / prefs 终态全字段 / config 未落盘或零禁区键 / .kbmeta 白名单 / 媒体零改动 / 备份输出已清理 |

**合计 78 断言 0 失败，无产品缺陷。**

**观察项 3 枚（均非缺陷）**：
- ① PDF 执行链（printToPDF 隐藏窗口+showSaveDialog）原生对话框 CDP 不可驱动——pdf-export 单测 7 例覆盖（编排/清理/命名/参数口径全 mock deps 钉死），实机产出留安装后走查。
- ② C59 拖拽 CDP 无法合成带文件 DataTransfer——extractMedia/护栏纯函数单测 25 例覆盖（drop-media 15 + media-service 6 + ipc-contract 4），实机拖拽留走查。
- ③ MCP 真实客户端（get_backlinks/random_note/includeCompleted）独立进程——契约断言覆盖（mcp-tools 12 例），实机留走查。

**环境 artifact（非产品缺陷）**：rig 遮挡窗口后台节流（焦点模拟+轮询防线）；输入框已聚焦时 focus() 无操作需 blur→focus 重触发下拉（脚本教训）。

**验证期脚本级修正 ~8 枚（均 rig 口径非产品）**：延迟回写断言容错 / 下拉在场守卫 / 色板重开验层序 / 备份行父级文本收集 / 关闭等待 / 正则预期口径（编号前缀仅 1 处——产品正确脚本误设）等。

**对照各提交「待手工验证」清单的覆盖声明**：T01 历史五项（s2 八断言 + prefs 落盘链路）✅；T02 颜色五项（s3 九断言含 BugFix 复核两项 + s11 磁盘终审；命令面板色点以 s3 在场断言与代码核实覆盖）✅；T03 备份五项（s4 六断言端到端 + s1 prefs 演进 + s11 lastBackupAt 终态；人为老化样本重启提示以 backupReminderText 12 例固定时钟单测覆盖——rig 未做二次重启走查，纯函数边界已钉死）✅；T04 锁定八项（s5 十断言全路径 + 豁免面；重启记忆以 locks 落盘+s11 终态覆盖）✅；T05 删除五项（s6 五断言逐字文案 + delete-confirm 18 例编排；\n 呈现以 rig confirm 捕获核实）✅；T06 文内搜索六项（s7 九断言含分支来源口径；高亮 span 分支区分以 aria-pressed/data-active + 类特征代码核实）✅；T07 操作符七项（s8 六断言 + search-syntax 28 例；历史回放含操作符原串以 s2 回填链路 + recordQuery 原始串代码核实）✅；T08 拖拽九项（观察项② CDP 不可驱动——25 例单测覆盖纯函数面，实机留走查）✅ 口径内；T09 PDF 八项（观察项① 原生对话框不可驱动——7 例编排单测覆盖；双入口存在性 s9 三断言；实机产出/窗口泄漏/临时目录留安装后走查）✅ 口径内；T10 MCP 六项（观察项③ 独立进程——12 例契约覆盖；渲染层链接面板/内链渲染迁移后零回归以 wiki-links 48 例同源 + s11 字节终审覆盖）✅ 口径内；BugFix 复核五项（s3 九断言含选色留存/Esc 层序 + §3 四项独立实证；对话框居中布局以零尺寸 flex item 结构核实 + s3 会话连续操作覆盖）✅。
---

## 9. Known Issues / 观察项分级清单

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **C53 多词短语局限（口径钉死非缺陷）** | 「精确短语」按设计 D1 词法口径（查询串按空白切分扫描）仅支持单段无空白短语——`"季度 总结"`（引号内含空白）被切分为两个 textToken 降级普通词检索（含引号字符字面）。设计 D1 词法口径明示如此、search-syntax.test 未闭合引号例如实登记该形态；Obsidian 支持多词引号短语——留后续批次复评（与 PRD P2「排除语法 -词」批次 4 复评同类）。实现无缺陷、与批准设计一致。 |
| P3-2 | **IPC 载荷类型落位设计文档字面差（微差）** | MediaSaveMediaBytesPayload/PrefsSetLockPayload/NoteExportPdfPayload 等落位 ipc.ts（遵循 PrefsTagColorPayload 族既有先例），设计 §2 文件清单字面写 types.ts——提交说明如实记录实际落位、行为零差异。处置：登记在案；建议设计文档下轮修订顺手勘误（与 T10 改址笔误同类），不阻塞不返工。 |
| P3-3 | **SearchBar ✕ 按钮 a11y 嵌套形态（裁量登记）** | 历史项 ✕ 为 span[role=button] 嵌于 button.search-recent-item 内（注释如实登记「span 形态避免嵌套 button（无效 HTML）」动机）+ stopPropagation 防触发行点击 + aria-label「删除「{q}」」——功能与可感知名达成；严格 a11y 语义下 button 内嵌 role=button 非标准嵌套。零 jsdom 基建下为务实裁量，视觉/交互经 s2 手工验证。处置：观察池登记，后续批次如需严格 a11y 可评估结构调整（下拉项改 div[role=option] 族），不阻塞。 |
| 观察项（主理人 §8 移交） | GUI 不可驱动观察 3 枚（① PDF 原生对话框 CDP 不可驱动 ② C59 拖拽 CDP 无法合成 DataTransfer ③ MCP 真实客户端独立进程）+ 环境 artifact 2 枚 + rig 脚本修正 ~8 枚 | 均非产品缺陷（§8.1 如实记录）；①②③实机走查留安装后（批次末安装包阶段）；单测覆盖面已如实分列。 |
| 观察项（既有，非本批引入） | siyuan-sync-engine「记录丢失重建→重建后本地有改动」并行抖动约 1/5 | 批次 1 起历批登记在案；本批 S3 施工期 T02/T07 两提交说明登记出现，工程师各自单独重跑确认非回归（零源文件改动）；**QA 侧两轮全量 0 次触发**（siyuan-sync-engine 48/48 ×2），src/core/siyuan/ 本批零 diff。处置：沿用先例——全量遇该例失败单独重跑确认，绝不改 siyuan 源文件；继续留观察池。 |
| 观察项（设计文档勘误留档） | 设计 §1.1-⑮ 结论与 §8 共享约定「Esc 分层固定序」终态序表已被 BugFix 修正语义超越 | §1.1-⑮「Esc 会先关对话框（层序错误）」结论与代码事实相反（前提正确结论自相矛盾——§3.c/§5.2-④ 独立实证）；D6「组末位移」药方随之被前置专检方案修正。文档为历史交付物不回改（勘误留档本表与 §5.2）；shortcut-table 头注序表已双层如实登记（T02 位移 + BugFix 修正）。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷（BugFix 双缺陷修复经四项独立实证正确）、未发现测试断言缺陷、未发现红线违例、未发现回归。

---

## 10. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 11 提交中文 conventional 齐备 ✅；每迭代 typecheck + 全量绿（1244/1245/1269/1289/1307/1326/1354/1379/1393/1405/1408 声明与实算吻合，终态 1408/1408 实跑核实）✅；测试基线登记 1230→1408 增量逐数吻合（本报告 §1/§2，**本批零口径偏差**——batch1 移交纪律「单文件例数 + 提交总增量分列附合计自校验」执行到位）✅；git 主线干净（工作树仅本报告）✅ | CHANGELOG v0.14.0 条目（Added 十特性 + **Changed 如实登记**——C56 删除确认文案增量（OQ4 已报备）、C54 文内搜索栏新增按钮、C53 帮助面板文案行、C58 启动轻提示为新行为；**BugFix 337184c 建议入 Fixed**——色板点击冒泡关对话框与 Esc 层序倒置均用户可感知行为修正（C62 为 v0.14.0 批内新特性自发现自修复，亦可并入 Added 说明——S5 评估））；安装包批次末统一 v0.14.0（S5；回滚锚点 0.13.0 留盘——prefs v2 字段追加回滚无降级风险，PRD §7.1 口径 release_plan 阶段核实登记）；roadmap 批次 3 裁定登记（主理人） |
| 7.2 验证 rig | 本批 rig = kb-verify-i50b3（主理人已完成验证，§8 并入） | release_plan「发布后事项」列 rig 清单终版供用户一键确认（历批 kb-verify-bulk/b1/b2/b3/b4/i50b1/i50b2/i50b3 待确认口径）；清理时机 = 发布验证通过后经用户确认 |
| 7.3 观察池复评 | 本批新增观察项已在 §9 登记（P3-1 多词短语局限/P3-2 载荷落位微差/P3-3 ✕ a11y 形态/GUI 观察 3 枚/siyuan 既有抖动/设计勘误留档）；PRD §7.3 落选候选 16 项去向与既有观察池口径不变；批次 4 方向建议（检索深水区余量/MCP search 参数快跟/剪藏/笔记合并/用户反馈定向）在案 | 复评机制 = 发布后 2–4 周试用观察期（主理人汇总）；C53 操作符第二批与 MCP search_knowledge 参数为批次 4 快跟项（shared 解析函数天然可达） |
| 7.4 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；✅/⚠️ 两面素材齐备（✅ 搜索操作符零索引触碰后置过滤三路径/prefs version=2 字段追加零迁移模式/编辑入口多点守卫收敛 tryBeginEditing/隐藏窗口 printToPDF 依赖注入缝编排/bytes 拖拽 IPC 护栏/三模块迁移先例三度延续/BugFix 前置专检层序修正；⚠️ 设计层序论据事实错误教训（前提与结论自相矛盾未自察——设计文档实读结论须以代码检查序为准复核）/组末位移类「层序修复」须区分同开态场景（侧栏副本 vs 对话框内副本）/CDP 不可驱动面（原生对话框/DataTransfer）留实机走查） | 主理人收尾 Cognee remember（项目库「个人项目与工具」批次 3 交付状态条目 + 经验库【Electron/桌面】【React/前端】【通用】打标条目，PRD §7.3 纪律——含设计勘误教训） |

---

## 11. 结论

**IS_PASS = true。**

- 全量 1408/1408（67 文件）实跑核实（QA 两轮全量均绿）：typecheck 绿、基线 1230 零回归、增量 178 逐数吻合（89 新增 + 89 增量）；11 个提交总数与文件数链全部正确、逐文件分列声明零口径偏差；历批登记 siyuan 并行抖动 QA 两轮全量 0 次触发。
- **BugFix（337184c）独立复核四项全部通过**：① 冒泡机理根因源码实锤成立、阻断容器修复三路径（色块/无颜色 click 阻断、backdrop mousedown 自毁天然安全、mask 空白关框零回归）充分且最小面、TagColorPicker 零 diff 侧栏路径零影响；② D6 层序倒置修复正确——基线检查序 git 历史实证（色板检查先于 tagsManage，位移前「先关色板」本为正确语义）、前置专检三相位（同开先关色板留对话框/第二次关框/任务锁相位）语义完备、组末检查保留承接侧栏场景、四处同步齐备；③ shortcuts.test 受控改断言正当——原断言固化倒置语义（与 C62 自列验收预期相悖），设计 §1.1-⑮ 结论与代码事实相反之记录如实（前提正确结论自相矛盾，QA 独立实证）；④ tag-manage-dialog.test 3 例结构断言有效（DOM 冒泡豁免口径如实、活体由 rig s3 9/9 覆盖）。
- 七个新增测试文件公共 API 全覆盖、断言测真实行为（具体值/逐字节对照/引用同一性/确定性注入（busy 闸门/Math.random spy/固定时钟）/跨模块口径联动/源码级结构断言）、设计 §1.16 用例清单无遗漏；边界钉死到位（未闭合引号/围栏内短语/代理对偏移/零宽正则/29-30-31 天边界/未来时间戳/大小写混排白名单/串行化收敛/歧义同名/自引用排除/坏数据降级/同名序号大小写不敏感）。
- 红线全数通过：零新增依赖（package.json/lockfile diff 空）、config 零变更零禁区键（config-store/main-index 零 diff——C58 走 prefs 非 config）、prefs v2 字段演进零丢失（version 不 bump/quarantine 零触碰/写路径字段保全——单测 + §8 s1 手工 6/6 双证）、受保护文件全数零 diff（siyuan/note/history/bulk/frontmatter/tokens 名单增量惯例/shortcuts 仅登记受控增量）、IPC 4 频道四处注册一致、MCP 13 工具 + Token 扫描覆盖、迁移三模块 git rename 96-100% + 零残留 import + 75 例迁移全绿、思源语义零破坏（零代码触碰零新增属性）、界面文案 PRD 定稿逐字抽查 15 组全过、浮层零自建 Esc 监听、token 分区外零字面量、隐藏窗口清理必达三路径断言。
- 6 处偏差/微差逐条独立判定全部接受（设计已登记偏差 ①②⑤ + 设计文档事实错误如实修正记录 ③④ + QA 独立发现微差 ⑥）；无一处源码 bug。
- 已知问题 3 枚均 P3/观察级（C53 多词短语局限设计口径钉死 / 载荷落位文档字面微差 / ✕ a11y 嵌套形态裁量），另有 GUI 不可驱动观察 3 枚与环境 artifact 如实移交，无阻塞项。
- §8 主理人隔离手工验证实录已并入（rig kb-verify-i50b3：78 断言 0 失败 + 3 观察项 + 环境 artifact 与 ~8 枚脚本修正如实记录，无产品缺陷）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（CHANGELOG v0.14.0 条目含 Changed 登记与 BugFix Fixed 评估、安装包 v0.14.0、rig 清理与知识沉淀按 §10 清单执行；实机走查三项——PDF 产出/拖拽/MCP 真实客户端——留安装后）。

*本报告为 50 迭代计划批次 3（v0.14.0）S4 测试审查交付物；落盘 `deliverables/iteration-50/batch3/test_report.md`。*
