# iter-1 施工轮迭代笔记 — U01 焦点与输入流精细化（expert-team-22）

> 日期：2026-12-25 ｜ 版本：0.21.0 → 0.22.0（发布九步②单行 bump）｜ 设计权威：design/DESIGN.md §1 终稿（U01①置位点裁定 + U01②发丝界主案单规则）
> 快照：本目录 pre/ = 施工前 8 文件镜像（5 修改面 + 3 零触邻接）；回环全等实证 = 5 修改面镜像经逆向重建（new→old）后与 old→new 正向替换回环 SHA256 全等（ALL_LOOP=true，替换对全部源自本轮 Edit 调用原文）；
> 收尾 diff 自证：8 镜像中恰好 5 文件与现状有差异 = 声称修改集全集，其余 3 文件（CommandPalette.tsx / MarkdownEditor.tsx / tsconfig.json）零 diff——镜像 diff 恰合声称修改集。
> batch6 新建文件无 pre 态（施工前不存在——镜像树天然缺位，登记于分歧 ②）。

## 一、改动清单

### 新建（1 文件）

| 文件 | 内容 |
|---|---|
| src/shared/__tests__/batch6-contract-guards.test.ts | 批 6 契约守护族 iter-1 交付 it1/it2/it3 三例——it1 createBlankNote 普通新建路径置位锚（字段声明 + :1271 模板调用 + `tryBeginEditing(note.meta.id,[^;]*pendingEditorCursor: 0` 落位 + editor 消费门控）/ it2 palette 发丝界 CSS 落位锚（.palette-group JSX + iter-1 分区头注 + 单规则 border 断言 + 组头节奏零调整）/ it3 overlayOpen 21 恒定自证（App.tsx 切片 + isNoteKeyDialogOpen 在场）——源码级 readFile 结构断言族，batch1/3/4/5 同谱；it4-it9 头注预登记 append-only（test-ledger §6.1 头注草案逐字 + §6.3 断言草案落码；零 skip 零 todo） |

### 修改（5 文件；repo 相对路径）

| 文件 | 增量 |
|---|---|
| src/renderer/state/store.ts | :1045 一行级——createBlankNote 普通分支三元假侧 `undefined` → `{ pendingEditorCursor: 0 }`（caret 落位首行首列；OD-22-P1 小改裁定核准例外；AppState 字段零新增——pendingEditorCursor 既有字段；:1271 模板 {{cursor}} 路径三元语义零改动；:1043-1044 注释零触；四入口同源同效——顶栏新建/DatabaseView/ItemList/WeeklyView） |
| src/renderer/styles/global.css | EOF :5355 后 iter-1 追加分区（头注登记「expert-team-22 iter-1 U01 主题分区」）——单规则 `.palette-group + .palette-group { border-top: 1px solid var(--border); }`（DESIGN §1.2 终稿主案：palette 组容器相邻兄弟选择器纯 CSS append 零结构触；var(--border) 发丝族与 weekly-card :5032-5035/db-board-card :4257 同谱语言；QuickSwitcher 零命中——无包裹结构相邻兄弟选择器零误伤；组头 padding 节奏 :2252-2259 零调整零布局漂移；token 分区零插入 + 既有规则零改动 + 零新增 token；.kbd 案 B 五要素 :4987-4997 正交零触；palette 计数 45 恒定；badge-act 次案本轮零施工登记） |
| src/renderer/lib/__tests__/shortcuts.test.ts | :1603-1606 C80 块「无默认」例受控更新（碰撞面同步——断言 toBeNull → toBe(0) + 标题「零光标置位」→「光标置位 0」+ 期望值溯源契约文档注释；131 例计数零变化；判别力零弱化——精确值钉保持 null/非零偏移均红；详见分歧 ①） |
| package.json | version 0.21.0 → 0.22.0（单行 Edit + JSON 自验 + deps 零触自证 Object.keys(deps).length=9 红线完形） |
| CHANGELOG.md | [0.22.0] - 2026-12-25 条目（Added ×3：U01①置位/U01②发丝界/batch6 新建 + Changed ×1：shortcuts C80 受控更新）；字符集纪律自验：§/‖/≠ 零、emoji 零、·仅逐字 UI 文案面 |

## 二、测试证据（全部实跑数）

- **全量 vitest**：135 文件 / 2310 收集 / 2310 过 / 0 败 / 0 pending + **tsc exit 0**（施工收尾门禁复跑）。
- **基线零回归**：134 文件/2307 例全数保持通过（2310 = 2307 + batch6 新建 3）；机械计数权威口径 `grep -cE "^[[:space:]]*it\("`（POSIX 类在 grep 生效、JS 正则不支持——实测坑登记）。
- **受控更新面**：shortcuts.test.ts 严格 it( 计数 131 零变化（计数钉+名单+登记链三件齐）；batch6 严格 it( = 3；全仓零 skip/零 todo/零 .only。
- **反作弊五禁机械核验**：零测试删改（受控更新 = 最小 diff 登记链）、零断言弱化（toBe(0) 精确值钉强于 toBeNull）、零裸 any、零 tsconfig/vitest 配置弱化（镜像零 diff 自证）、零 skip 静音。
- **P0 扫描**：全部触碰文件 emoji 区段（U+1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-FE0F，JS codePointAt 代理对处理）NEW=0；紫粉渐变零触碰（--brand-gradient teal 族零触）；AI 模板味文案增量扫描 NEW=0。
- **构建窗纪律**：windowStart=2026-12-25T05:24:31.396Z，窗内 src 336 文件扫描零变动（零命中自证）。

## 三、偏差与文档分歧登记（设计冲突以 DESIGN.md §1 终稿为准——逐项不静默）

1. **shortcuts C80 受控更新（碰撞面同步，非计划内测试改动）**：既有测试钉住旧契约「普通新建路径零光标置位」（`toBeNull()`）——U01 置位语义迁移后被全量门禁首轮实跑检出（`expected +0 to be null`）。按 test-ledger §4 碰撞预判纪律受控同步：最小 diff（断言值 + 标题两要素）+ 期望值溯源契约文档（DESIGN.md §1.1 终稿「置位 pendingEditorCursor: 0」+ spec §2 iter-1 行）而非实现返回值（禁④纪律）+ 判别力零弱化（精确值钉保持）+ 计数零变化。其余 130 例零触。台账行备注承载。
2. **batch6 新建无 pre 态**：镜像树含 5 修改面 + 3 零触邻接共 8 镜像；batch6-contract-guards.test.ts 为新建文件，施工前不存在，无 pre 镜像（天然形态——et-21 先例同款登记口径）。
3. **注释漂移 advisory（零施工登记）**：store.ts :1043-1044 注释语境与新行语义存在轻微漂移（原文案围绕「undefined 分支」措辞）——严格一行级增量纪律（:1045 单行）下注释零触；MarkdownEditor.tsx :208-222 消费门控注释不受影响（`if (pendingEditorCursor === null) return;` :213 门控语义对 0 值天然兼容）。advisory 级——后续轮注释同步或随 batch6 守护族自然收敛。
4. **PE 版本面结构口径**：electron-builder.yml `signAndEditExecutable: false`（先于全部轮次的既有配置——规避 winCodeSign 工具链）→ PE 版本资源面 = Electron|33.4.11 运行时锚而非 0.22.0；应用版本面由 asar 内 package.json=0.22.0 承载（金丝雀实测全等）。结构后果非缺陷——登记。
5. **rig 视觉锚 deferred（Phase 4 rig 轮承载）**：U01 rig 锚「普通新建 30 字落达率 0/30 → 30/30」与 palette 发丝界视觉可辨性 = GUI 视觉实测面，非单测可执行（不以单测冒充分布式实测——派发书纪律）。施工轮交付 = 源码级结构守护（batch6 it1/it2）+ 金丝雀 smoke（窗口标题「本地知识库」/隔离生效/版本面）。
6. **施工序**：test-ledger §5.2 红相位机制——「源码施工先行 + 测试落码即绿」：batch6 it1-it3 于 iter-1 落码即绿；it4-it9 头注预登记 append-only 兑现（零 skip 禁⑤面）。

## 四、发布记录（九步摘要；详细对账见回传 RoleVerdict）

- 构建：kb-pack-017 wrapper 口径（defaultApp=true + noAsar=true + PATH 三件注入）；产物 setup 85,161,139 B / portable 84,937,811 B；SHA256 setup=53ED3494…57F / portable=93EE259E…B0D；latest.yml sha512（raw→base64 口径）三向全等 ALL_MATCH=true。
- 金丝雀 smoke：--user-data-dir=Temp 隔离正向实证（canary userdata 全量 Electron 工件 + kb/ 子目录 = kbRoot 隔离）；窗口标题「本地知识库」命中；真实配置 SHA256 前后全等（78FFFFC9…CD906CD，816 B）；真实 userData 零新写入；PID 定点 taskkill /PID /T /F（禁 /IM）+ 进程消失确认 + 金丝雀目录清理。
- 真实库零触达终审：E:\tool\zsk（81 条目）+ E:\tool\zsk\data（257 条目）双根 mtime-in-window（窗口起点 2026-12-25T05:10:00Z 保守宽窗）扫描零命中——ZERO_TOUCH_CONFIRMED=true。
- 装机：仅打包不装机（装机需用户确认——零安装动作执行）。
