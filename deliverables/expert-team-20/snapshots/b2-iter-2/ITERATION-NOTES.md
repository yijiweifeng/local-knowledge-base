# 批 2 迭代 2 快照笔记 — C84 数据库轻量视图（表格/看板投影 + 属性行内编辑）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 2（v0.18.0）施工序迭代 2/6
- 角色：iter-2 施工代理（代码/测试/笔记亲手写；编排者只协调与门禁）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C84（OQ2 收窄：笔记只读投影表格视图 + 属性行内编辑复用 C83 机制）+ 受控更新授权两点（bulk-pdf-plan 37→38 + store computeVisibleIds 防御分支 ADR-003 carve-out）；C87/C86/C108 模块与测试面零触碰；icon 零新增名。
- 依据：spec §9 C84 EARS + batch2/DESIGN.md §2.1-§2.9/§6.3-§6.4 + batch2/system-design.md §0.2-§0.4/§2.1-§2.7/§6.5/§7 + batch2/test-plan.md §3/§4/§5/§7.2 + docs/decisions/OPEN-DECISIONS.md OQ2（收窄裁定）+ ADR-003（store carve-out 条款/三档表）+ snapshots/b2-iter-1 与 b2-iter-1g ITERATION-NOTES（偏差与教训承接）。
- 回滚锚点：git 零操作纪律——本快照目录（8 文件 UTF8 行数 + SHA256 钉死，源==快照 8/8 MATCH 自检 + Get-FileHash 互证）为唯一回滚锚点。
- 停线事项预告：database-view.test.ts 存在两枚数学不可满足断言（§3.1/§3.2 blocking 级）——测试本体零改动红线遵守，按契约冲突停线上报（先例 = iter-1 media-player / iter-1 案 5），待编排者裁决。**已裁决收敛（编排者 2026-12-24 批准受控点③④——批 2 全序第六/七受控点；两枚单行机械修正落地，database-view 14/14 全绿，终态 2011/1986/25 命中台账目标；执行与自验全登记 §11）。**

## 0. 终态对账（任务书 §三预期 vs 实测逐项——2026-12-24 当轮实跑，非记忆值；套件例数写前磁盘实测 it( 计数）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 1997 收集/1972 过/25 败 + typecheck 36 | 108 文件（104 passed + 4 failed）/1997/1972/25；typecheck 36（database-view 15/template-slash 9/block-anchor 5/query-block 7）——开跑前亲跑确认，基线相符未触发环境漂移预案 | ✓ |
| vitest 收集 | 2011（1997+14 入集） | **2011**（database-view 收集侧入集——it( 磁盘实测 14 枚） | ✓ |
| 通过 | 1986 | **1986**（1972+14——修前历史值 1984 登记 §3.3①/§11） | ✓（裁决③④收敛后实测） |
| 失败 | 25 | **25**（block-anchor 14 + template-slash 11——修前历史值 27 登记 §3.3①/§11） | ✓（裁决③④收敛后实测） |
| RED 区 | block-anchor 14 + template-slash 11 一位不得动 | **14 + 11 = 25 一位未动**（JSON 逐套件：template-slash 14 tests/11 failed；block-anchor 16 tests/14 failed） | ✓ |
| database-view.test | 14 例全转绿 | **14/14 全绿**（修前 12/14——两枚不可满足断言经裁决受控点③④单行修正 §11；停线条款核验：L116 案 L123+ 下游断言解封即绿零第六枚） | ✓ |
| 收集失败套件 | 1 套件 11 例（query-block） | **1 套件**（query-block.test.ts it( 磁盘实测 11 枚；database-view 已入集） | ✓ |
| typecheck | 21（template-slash 9/block-anchor 5/query-block 7） | **21 同分布**（TS2305×5 + TS7006×15 + TS2307×1；database-view 15 条随建件消解；施工面零错误零 TS7006——D-6 纪律达成）；裁决③④修后复跑 **21 不变**（零类型面风险实证） | ✓ |
| 受保护绿面 | shortcuts 131/contract-guards 10/ipc-contract 59/icon-governance 20/media-player 10/note-service 30/siyuan 192/history 24/draft-guard 8/tokens 13 | **全绿**（JSON 逐套件实测：131/10/59/20/10/30/192=23+43+48+67+11/24/8/13） | ✓ |
| 邻接绿面 | 零扰动 | bulk-pdf-plan 7/7（38 计数案绿）/calendar-view 12/12/preview-text 21/21/item-list-lock-badge 4/4/item-list-search 4/4/bulk-action-bar 7/7/prefs-service 65/65/prefs-view-state 8/8/history-panel 7/7 | ✓ |
| bulk-pdf-plan 受控 | 37→38 | describe/it/expect 三面同步落地，计数案绿（/id: '/g 实测 38） | ✓ |
| 图标 | 优先复用既有 29 名；确需新名先登记 | **零新增名**（DatabaseView 空态 file-text 既有注册名；分段控件/表格/看板全文本形态——DESIGN §2.6「本屏零图标」密度纪律；icon-governance 登记册零触碰 20/20 绿） | ✓ |
| P0 六模式 | 自检零命中 | 施工面 9 文件全 CLEAN（受控③④修后 database-view.test.ts 复扫六模式零命中——§11.4-5；2 项登记非命中：DatabaseView L22「debounce」子串误报——iter-1 先例族；global.css 既有字形 5 处扫描域外 advisory——§5/§3.3⑫） | ✓ |
| 快照 | 全部改动/新增 src 文件镜像 + 笔记 | 9 文件（src/ 相对路径镜像——含受控③④ database-view.test.ts，§11.4-4）+ 本笔记；SHA 自检 9/9 MATCH | ✓ |
| 零新增 IPC/preload | 83 不变、preload 零改动 | ipc.ts/preload/ipc-handlers 零触碰（频道面零增量——ipc-contract 59 绿自证） | ✓ |
| 零新增依赖 | 9 运行时依赖红线 | package.json 零触碰（零 npm 安装） | ✓ |
| 不打包不升版 | CHANGELOG/package.json version 零触 | 零触碰（Phase 4 事项） | ✓ |

## 1. 文件清单（8 = 新增 2 + 修改 5 + 受控测试更新 1；另有受控点③④ database-view.test.ts 镜像为快照第 9 文件——§11；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = node crypto 与 Get-FileHash 互证）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/database-view.ts | 新增 | 206 | b5542c7ab8a46b21 | 投影纯函数模块（测试 import 面四函数）：buildDatabaseTable（固定五列定序 title/type/tags/time/media + custom 键并集 ASCII 字母序列——C83 键序分区纪律族；稀疏表无值=空串；单元格映射：标题原样/TYPE_LABEL 同语汇/标签全角逗号 join/时间本地 yyyy-MM-dd HH:mm（localDateStamp+localTimeLabel 单源词族零 UTC 直出）/媒体「N 项」零「—」；行序=输入序保持零重排；确定性=两次调用深相等）；groupBoardByType（VALID_NOTE_TYPES 四列恒定+列内保序+零拖拽零重排 API）；countMediaRefs（委派 shared countMediaReferences total）；applyInlineEdit（四门序：行存在防御→固定列拒→该笔记 custom 既有键校验（零新键创建面——§3.3②裁定）→validateAttrValue 同源第一闸；成功支 parseAttributeValue 标量识别 + 不可变新数组；失败支中文近场消息零写半态）；形状锁五键集接口（DatabaseTable/DatabaseColumn/DatabaseRow/BoardColumn/InlineEditResult——OQ2 收窄结构即契约） |
| 2 | src/renderer/components/DatabaseView.tsx | 新增 | 432 | fbdb77851de20e45 | 视图组件（分支体外提坑 #12）：DbSubViewSwitch（表格/看板二段——list-view-switch 族类复用零新 CSS，ViewModeSwitch 落位纪律同族；setDbSubView 双入口 OQ9）；表格视图（原生 table 语义 §2.7——thead 列头 scope=col + sticky top、标题列 sticky left surface 底发丝分隔、行点击 selectNote、标题列格 = 行键盘入口锚点 tabIndex+Enter、时间/媒体微行、媒体零「—」text-faint）；看板视图（section region aria-label 类型名+计数、卡片 button 语义 aria-label 标题、badge-{type}+时间+「N 项属性」meta 微行、空列「暂无笔记」弱文本、零拖拽）；AttributeCell（单格组件本地态——编辑态机 Enter/blur 提交 Esc 取消 + autoFocus + aria-label「{键名} 值」+ stopPropagation 全局键状态机不受扰 + ref 重入锁防 Enter/blur 双路竞态 + 值未变零提交防御；写路径 = applyInlineEdit 闸 → kb.readNote fresh mtime 乐观锁 → kb.updateNote 全量 custom → statusMessage「属性已保存」/CONFLICT「保存失败：笔记已被其他进程修改，请重试」/VALIDATION 近场族——NoteAttributesSection catch 面同款）；库全空空态 = 列表空态同源（file-text lg + 定稿文案 + 既有动作按钮）；派生链 useMemo（sortNotes 'updated' 固定口径 → 投影；排序控件隐藏 §2.1 裁定——坑 #10 不依赖 store.notes 现序假设） |
| 3 | src/shared/preview-text.ts | 修改 | 212（+69） | 0e2846b8267bec68 | 文末 C84 分区只增（system-design §2.1/§7.2 登记 verbatim）：countMediaReferences(body): {images,videos,audios}——stripFences 同纪律 + 三形态目标枚举（图片语法/链接语法 (?<!!) 互斥防双计/HTML src——extractLocalMediaRefs 族源形态）+ hash/query 剥离 + 外链排除（isExternalUrl 同族）+ 本地判定（media/ 前缀或裸音视频扩展名——constants VIDEO_EXTS/AUDIO_EXTS 同源复用）+ 图片兜底归类（extractLocalMediaRefs「未知扩展名按图片」同族）；头部注释增量行 + constants import（search-syntax → ./constants 同族先例——三零口径不变）；**detectMediaReferences 函数体零 diff**（布尔 API 零变更——C28 advanced-filter 消费面零回归；preview-text.test 21/21 绿自证） |
| 4 | src/renderer/components/ItemList.tsx | 修改 | 677（+22） | 587642f2e61036c1 | 数据库分支（覆盖层链尾 §0.2——日历分支后：viewMode==='database' → section + list-header（ViewModeSwitch + DbSubViewSwitch + 共 N 条；排序/批量控件隐藏 §2.4）+ 过滤空引导 filterNoResults 同源判定 + DatabaseView）；computeVisibleIds 调用面 += viewMode（deps 同步——防御分支接线，iter-1 偏差⑤归位）；头注/日历分支注/普通 header 注三处陈旧「数据库段回落」措辞刷新（pinned 子串零涉入——item-list 两守护 4+4 绿自证）；增量 +22 行在 ≈30-50 预算内 |
| 5 | src/renderer/lib/commands.ts | 修改 | 584（+14） | 5570b1fa2872e47b | view.database 动作（view.calendar 后邻接插位——group 视图族聚）：label「数据库视图」逐字 + keywords 七枚定稿（数据库/表格/看板/投影/database/table/kanban——DESIGN §6.4 定稿表 verbatim）+ run→setViewMode('database')（分段控件同函数双入口 OQ9）+ 动作前注（互斥收敛/37→38 受控登记）；头注批 2 增量行 +1（「批 2 增量：view.database（…37→38 动作，OQ9 双入口）」——iter-1 view.calendar 行同款体例；批 2 三行增量之第二行，template.insert 行归 iter-5） |
| 6 | src/renderer/state/store.ts | 修改 | 2320（+11） | 670b4b5fa5e03c88 | computeVisibleIds 函数面受控增项（ADR-003 动作层 carve-out——§8.2 逐行清单）：类型 import += ListViewMode（只增）；函数 doc 注释 +4 行（防御分支口径登记）；参数面 += viewMode?: ListViewMode 可选参 +4 行注释（模块信号源不入 AppState/undefined=列表现语义零回归/三调用点零改动论证）；分支 +1 行（viewMode !== 'list' → []——覆盖层优先链尾 §0.2：回收站/待办/搜索三覆盖层分支在前）；iter-1 偏差⑤顺延归位（「该分支随 C84 数据库视图（iter-2）落位时一并施工」） |
| 7 | src/renderer/styles/global.css | 修改 | 4269（+232） | a30297c3b2e74452 | 文末 C84 分区 append-only（既有规则零改动——tokens.test 13/13 绿自证）：表格族（滚动容器 overflow-x/原生 table separate+spacing 0/列头 micro 组头四 token sticky/标题列 sticky left surface 底+1px 发丝/min-width 160px 结构值/数据行 nowrap/密度档 compact-loose 覆盖/list-item.active 同族选中行/属性格 hover affordance bg-hover+cursor:text/格内省略 span 块级口径 max-width 220/180/200px 结构值/微行 micro+text-dim+tabular-nums/编辑态输入 editor-input 族宽度随格/近场错误微行）；看板族（flex 横滚列不压缩/列宽 240px 结构字面量语义独立不复用——C-14/列头 micro 组头/卡片 bg-alt+1px border+radius-sm+space-md+hover border-strong+选中 accent-ring inset/卡题 flex min-width:0 省略/meta 微行/空列弱文本）；空态槽位 db-empty；全 var 引用零 hex 零 rgba（含注释面）；暗色分区零改动（§2.8 既有 token 覆盖自动适配） |
| 8 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控①（任务书 §四.1 授权） | 59（零行数增量） | b2a6adeda3018805 | 计数守护 37→38 三面同步（§8.1 登记）：describe 标题前插「0.18.0 批 2 C84 受控更新 37→38——view.database 数据库视图唯一增量；」段 + it 标题 =38 面（+C84 数据库视图动作）+ expect(ids).toHaveLength(38) 与行注同步；断言仍精确计数零弱化；it( 计数零变化（零删零增）；头注 L4-5「33 维持」陈旧历史面零触碰（iter-1 先例同族——最小受控 diff） |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i2.json）

- 全量 vitest（修后终态——裁决③④收敛后同路径 JSON 覆写当轮实跑）：**108 文件（104 passed + 4 failed）/ 收集 2011 / 通过 1986 / 失败 25**；失败谱系 = block-anchor 14（iter-4 面）+ template-slash 11（iter-5 面）；收集失败 1 套件 = query-block 11 例（it( 磁盘实测；iter-3 面）。（修前历史值 1984/27——database-view 2 枚不可满足断言所致，登记 §3.3①/§11）
- database-view.test 定向（修后终态）：**14/14 全绿**（修前 12/14——红 2 例 = 自定义属性键列并集案（L122）+ 禁止面形状锁案（L200）均数学不可满足 §3.1/§3.2；裁决受控点③④单行修正后全绿 §11）。停线条款核验：L116 案 L123+ 下游断言（editable/label 循环 + 稀疏表三案）解封执行全过——零新失败（红相位掩盖族第六枚未出现）。绿面 14 枚 = 固定五列定序/并集完备与稀疏表/确定性+行形状/单元格值映射/countMediaRefs 三形态/看板分组/不可变性/形状锁五键集/validateAttrValue 绿守护休眠侧激活/合法编辑往返标量识别/非法值拒绝/固定列五键全拒/新键+ghost 行防御/view.database 动作钉。
- 受保护绿面（JSON 逐套件）：shortcuts 131/131、batch1-contract-guards 10/10、ipc-contract 59/59、icon-governance 20/20、media-player 10/10、note-service 30/30、siyuan 族 192/192（client 23+convert 43+engine 48+planner 67+store 11）、history-service 24/24、draft-guard 8/8、tokens 13/13。
- 邻接绿面：bulk-pdf-plan 7/7（38 计数案绿）、calendar-view 12/12（view.calendar 守护零扰动）、preview-text 21/21（只增零回归）、item-list-lock-badge 4/4、item-list-search 4/4、bulk-action-bar 7/7、prefs-service 65/65、prefs-view-state 8/8、history-panel 7/7。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**21 错误**（基线 36 → 21，-15 = database-view.test 15 条随建件自然消解——TS2307 模块未建 + TS7006 派生全清）；分布 = template-slash 9 / block-anchor 5 / query-block 7（码谱 TS2305×5 + TS7006×15 + TS2307×1——全部批 2 后续迭代 QA 测试文件预期红）；**施工面（8 文件）零错误零 TS7006**；未以删 import/删测试/加 any 消除噪声（反作弊门守纪）。

## 3. 偏差登记（诚实披露——含两枚 blocking 级发现）

### 3.1 【blocking 级】database-view.test L122 数学不可满足断言（契约冲突——任务书 §二/§九「测试自身矛盾→停线上报」，先例 = iter-1 media-player）

- **现象**：it「自定义属性键列 = 全库 custom 键并集…」红——失败消息「固定五列在前、属性键列在后（DESIGN §2.2 列结构序）: expected 1 to be greater than 4」。
- **根因（数学证明——与实现无关的互斥性）**：同案 L120 `expect(customKeys).toEqual(expect.arrayContaining(['priority', 'count']))`（并集两键必在）× L121 `expect(customKeys.length).toBe(2)`（恰两键）⇒ customKeys 只能是 ['priority','count'] 或 ['count','priority'] 之排列 ⇒ L122 `customKeys.indexOf('priority')` ∈ {0, 1} ⇒ `toBeGreaterThan(4)` 恒假。**任何实现均不可满足**（实测落点：本实现 ASCII 字母序 ['count','priority'] → indexOf=1）。
- **真意还原（断言消息自证）**：消息「固定五列在前、属性键列在后」描述的是**全列表面**位置语义——全列 = [title,type,tags,time,media,count,priority] 时 indexOf('priority')=6 > 4 成立；QA 变量作用域笔误（以 custom-only 的 customKeys 承载全列序断言）。
- **本迭代执行面**：database-view.test.ts 本体零改动（任务书 §二反作弊红线「14 例断言原文不动——转绿靠实现，不靠改测试」绝对遵守）；施工面按契约正确实现（固定五列在前/属性列在后/字母序/稀疏表——L120/L121/L123-134 全部通过，唯 L122 不可满足）。
- **建议裁决案（供编排者——最小受控修正，授权后执行）**：L122 主语机械改址 `customKeys.indexOf('priority')` → `table.columns.map((c) => c.key).indexOf('priority')`——断言强度零弱化**反而收紧**（钉全列序而非子集序）；消息与实现意图逐字对齐；D-1 纪律「断言机械改址、语义零改动」同族。备选案 b（不推荐）：接受诚实终态 1984/27 登记在案（台账永久 -2/+2 漂移）。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = 受控点③（批 2 全序第六受控点）；单行机械改址执行完毕，修后定向 14/14 全绿——执行与自验全登记 §11。
- **红相位掩盖族登记**：本案红相位期（模块未建 TS2307 → 套件收集失败）用例从未执行——缺陷潜伏至建件后显形；先例族第四枚（前三枚：iter-3 键名矛盾/iter-5 TS6133/b2 case-5 剪枝闸——任务书 §六点名口径）。

### 3.2 【blocking 级】database-view.test L200 sort 纪律错误期望值（同源停线上报）

- **现象**：it「禁止面零出现形状锁…」红——失败消息「行内编辑结果键集锁死 {ok, notes}（成功支）——零对象模型变更面: expected [ 'notes', 'ok' ] to deeply equal [ 'ok', 'notes' ]」。
- **根因（数学证明）**：L200 `expect(Object.keys(editResult).sort()).toEqual(['ok', 'notes'])`——成功支键集契约 = {ok, notes}（类型 + 消息双钉）；`.sort()` 恒产码位序 ['notes','ok']（'n' < 'o'）；期望值 ['ok','notes'] 为插入序非排序序 ⇒ **任何实现均不可满足**（键集锁死前提下 sort 结果唯一）。
- **族纪律自证**：同案其余四把形状锁期望值均已按排序族纪律书写——[columns,rows]（c<r ✓）/[editable,key,kind,label]（e<k<k<l ✓）/[id,values]（i<v ✓）/[notes,type]（n<t ✓）——四锁全绿实证族纪律 = sort() 对 + 排序序期望值；唯 L200 期望值未按族纪律（QA 笔误）。
- **建议裁决案**：L200 期望值 `['ok', 'notes']` → `['notes', 'ok']`——键集锁语义零变更（sort 对比本就不敏感于插入序；修正后仍钉死恰两键 {ok,notes} 零多余键）；与同案四锁族纪律对齐。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = 受控点④（批 2 全序第七受控点）；期望值单行替换执行完毕，修后定向 14/14 全绿——执行与自验全登记 §11。
- **红相位掩盖族登记**：同 §3.1（收集失败期潜伏；先例族第五枚）。

### 3.3 偏差登记清单

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | 终态台账差 -2/+2（1984/27 vs 预期 1986/25）【修前历史登记】 | 唯一来源 = §3.1/§3.2 两枚不可满足断言；其余全部对账项中 target（收集 2011 ✓/RED 区 25 一位未动 ✓/收集失败 1 套件 ✓/typecheck 21 ✓）——**裁决③④执行后收敛归零：1986/25 实测命中（§11.4）** |
| ② | 空单元格读法裁定（test-plan §7.2 待定项 6「并集列 × 行无该键可否写值——#3 it13 未钉」） | applyInlineEdit 门③ = **该笔记 custom 段既有键校验**（system-design §2.2「编辑目标 = 该笔记 custom 段已存在键的属性格」verbatim 面 + DESIGN §2.2「编辑范围 = 既有键值修改」+ OQ2 零新键创建面——稀疏空格为只读展示面；拒绝消息引导属性面板入口）。测试未钉面，收敛登记 |
| ③ | 媒体计数口径裁定（§7.2 待定项 6「媒体计数去重口径」同族） | 出现次数不去重（展示语义「N 项」；去重口径属上传场景 P0-18——extractLocalMediaRefs 去重动机不复用）；图片裸扩展名不入本地判定（架构 §2.1「扩展名判定复用 VIDEO_EXTS/AUDIO_EXTS（constants.ts 既有）」verbatim——constants 无图片清单位；应用内媒体命名均带 media/ 前缀 fixed/flat 双布局——裸图片形态边缘登记）；图片归类 = 兜底（extractLocalMediaRefs「未知扩展名本地文件按图片处理」同族）；围栏剥离同 detectMediaReferences 纪律（代码示例不算真实引用） |
| ④ | countMediaReferences「同源检测 helper 重构」解释性裁定 | detectMediaReferences 函数体**零 diff**（布尔 API 零变更为最高优先——C28 消费面零回归；其规则①②为语法级/文本级宽判定，与目标枚举语义不同构，强行合并有语义变更风险）；「同源」承载 = 同模块正则族 + 同 stripFences 围栏口径 + 同 constants 扩展名单源 + 交叉引用注释；目标枚举 helper（COUNT_*_RE/mediaExtOf/isExternalMediaTarget/isLocalMediaTarget）为 count 函数私有。偏差如实登记 |
| ⑤ | 标签列全角逗号 join('，') | 测试夹具钉死（'阅读，摘要'）；§7.2 待定项 6「tags join 分隔符（全角提案）」以夹具面收敛（测试即契约——D-1 口径） |
| ⑥ | 数据库分支过滤空引导结构 | filtered.length===0 && hasActiveFilters → filterNoResults()（ItemList 分支面——普通分支同构同款）；else DatabaseView 内 EmptyState（库全空同源）。DESIGN §2.5 空态条款仅钉「库无笔记」形态——过滤空子态为设计未明面，按列表区既有惯例收敛登记 |
| ⑦ | 表格行键盘入口机制 | 标题列格 tabIndex=0 + Enter → selectNote（§2.7「卡片/行 Tab 序流转 + Enter 打开」的机制选择——td 可聚焦面承载行打开语义；卡片 = button 原生达标）；属性格 Tab 可达 + Enter 编辑 + Esc 取消独立承载 |
| ⑧ | 行/卡选中态词族 | 表格选中行 = list-item.active 同配方（accent-softer 底 + accent-ring inset——列表区既有选中语汇一致性）；看板选中卡 = accent-ring inset 描边（底色不变——配额保护）；DESIGN §2.2/§2.3 未钉面，既有惯例裁定登记 |
| ⑨ | AttributeCell 提交竞态防御 | ref 重入锁（committing.current）+ saving 态 disabled——Enter/blur 双路提交去重（state 异步面竞态防护；「值未变零提交防御」在 commit 入口承载——system-design §2.2 防空写面） |
| ⑩ | bulk-pdf-plan 头注 L4-5 陈旧面 | 「命令面板动作表 33 维持断言」历史措辞零触碰（iter-1 36→37 先例同款——最小受控 diff 三面纪律：describe/it/expect） |
| ⑪ | CalendarView.tsx ViewModeSwitch 注释陈旧面 | 「『数据库』段功能归 iter-2（C84）——本批点击 = viewMode 持久化 + 普通列表回落」为 iter-1「本批」历史注记面——零触碰（iter-1g §3.2⑪ global.css 陈旧注释同族裁定；CalendarView 非本迭代施工面）；advisory：后续批触达时顺带刷新 |
| ⑫ | P0 扫描两登记（非命中） | DatabaseView.tsx L22「vault-watcher debounce 泵」——bounce 子串误报（iter-1 §5 SIYUAN_AUTO_PUSH_DEBOUNCE_MS 同族先例；非缓动语义）；global.css 既有字形 5 处（L484/L2986 U+25BE 注释 + L2422/L2439 U+2023 注释 + L2441 content ' ‣' 代码——0.10.0/大纲时代存量）——icon-governance walk 过滤 /\.(tsx\|ts\|jsx)$/ **不含 .css**（扫描域外）；本迭代 C84 分区零字形；append-only 零触碰；advisory 登记（Phase 4 或后续批顺带治理面评估） |
| ⑬ | iter-1g 笔记 §0 对调笔误指正 | iter-1g 笔记「收集失败 2 套件（query-block 14 + database-view 11）」与磁盘实测对调（实测 query-block it(=11 / database-view it(=14——iter-1 笔记 §0 与 test-plan §3 与任务书 §三同口径）；总数 25 不变；本笔记与回传以磁盘实测为准（防台账漂移登记） |
| ⑭ | database-view.test L110 死断言观察（测试侧 advisory——非本迭代处置面） | `expect(fixed.map((c) => c.label), '类型列标签语汇与 TYPE_LABEL 同源…')` 无匹配器调用（vitest/chai 空转 no-op）——固定五列 label 文案实际未被机器钉死；本实现 label 按 DESIGN §2.2 列结构词族（标题/类型/标签/时间/媒体）落地，语义与设计一致；登记供编排者/QA 侧评估是否随 §3.1/§3.2 受控授权同批补 matcher（零擅自修正——测试本体零改动纪律） |

## 4. 遗留预期红清单（批 2 后续迭代责任——保留不动零弱化）

- query-block 收集失败 11 例（iter-3 C87 面——shared/query-block.ts 未建）+ typecheck 7。
- block-anchor 14 红（iter-4 C86 面——wiki-links/wiki-refs 块锚扩展未建）+ typecheck 5。
- template-slash 11 红（iter-5 C108 面——templates.ts 斜杠扩展未建；template.insert 动作未登记——本迭代 commands.ts 增 view.database 行零误绿实证：其 4 断言面（id/label/斜杠/slash）零涉入）+ typecheck 9。
- database-view 2 例红【已收敛——裁决③④受控授权执行后 14/14 全绿，§11；修前「待裁决期如实保留红态未擅自消除」阶段为反作弊门第 1/2 类纪律的正确执行登记（历史面）】。
- commands.ts 头注批 2 增量行：批 2 三行体例已落两行（view.calendar iter-1 / view.database 本迭代）；template.insert 行归 iter-5。

## 5. P0 自检结果（实跑——六模式 × 8 改动文件 + 受控点③④ database-view.test.ts 复扫（§11.4-5），node 脚本当轮；口径 = b2-iter-1 §5 / iter-1g §5 先例：raw 含注释面不剥离加严 + global.css 模式④按 token 分区结束标记后正文）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（P01_RE 全区 /gu 码位）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 施工面 TS/TSX 5 文件**零命中**；global.css 命中 5 处全为既有存量（L484/2422/2439/2441/2986——U+25BE/U+2023，扫描域外 + 非本分区 + 零触碰，§3.3⑫ advisory）；本迭代 C84 CSS 分区零字形 |
| ② 紫粉渐变六 hex（#7C3AED/#A855F7/#EC4899/#8B5CF6/#D946EF/#F472B6） | 8 文件**零命中**（CSS 新增分区全 var 零 hex 字面量含注释面；tokens.test ① 13/13 绿自证） |
| ③ bounce 缓动（cubic-bezier(0.68 / bounce） | **零实义命中**——唯一命中 = DatabaseView.tsx L22「debounce」子串误报（vault-watcher 防抖泵设计术语——iter-1 先例同族登记）；新增 CSS 零 animation/零 transition 声明（全局 button transition 规则自动覆盖零新动效） |
| ④ 硬编码颜色走 token | TS/TSX 零色值字面量；global.css 分区结束标记后正文（含 C85+C84 分区）零 hex 零 rgba（node 扫描实测——C84 分区全 var 引用；结构字面量仅宽/高族豁免面 240/160/220/180/200px + z-index + 1px 发丝 border + inset 结构偏移） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 8 文件**零命中**（UI 文案全按设计文档字句：暂无笔记/知识库还是空的/新建第一条笔记，或导入已有的 Markdown 文件/属性已保存/保存失败：笔记已被其他进程修改，请重试/表格/看板/数据库视图等） |
| ⑥ 块注释 glob 字面量（**/ 形态） | 8 文件**零命中** |

新增注释纪律：本迭代全部新增注释零字形字面量（U+ 记法惯例——database-view.ts/DatabaseView.tsx 注释中「—」（U+2014 em dash）与「，」（U+FF0C 全角逗号）为文案标点非字形图标，均不在 P01 主正则区/扩展区码位面——iter-1g 纪律兑现）。

## 6. 禁触合规声明

- **database-view.test.ts 本体：零改动**（14 例断言原文不动——两枚不可满足断言 §3.1/§3.2 停线上报未擅自修正；反作弊门五项全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only——该测试文件整体零编辑）。
- block-anchor.test/template-slash.test/query-block.test 及其目标模块（wiki-links 块锚扩展/shared/query-block.ts/templates.ts 斜杠面）：**零触碰**（iter-3/4/5 施工面）。
- icon-paths 四文件/Icon.tsx/icon-governance.test：**零触碰**（零新增图标名——登记册 20/20 机械守纪面；file-text 既有注册名复用）。
- shared/ipc.ts/preload/index.ts/main/ipc-handlers.ts：**零触碰**（零新增 IPC 频道——83 不变；推送频道 7 枚不变；ipc-contract 59 绿自证）。
- shared/constants.ts/shared/types.ts：**零触碰**（INDEX_FILE_VERSION 不动；PREFS_VERSION=3 iter-1 面；ListViewMode/DbSubView/VALID_NOTE_TYPES/VIDEO_EXTS/AUDIO_EXTS/CUSTOM_ATTR_* 全既有复用；front-matter 新键禁止——OQ7 批 1 裁定承接，属性值仅写既有 custom 段键）。
- core/main 层（FrontmatterCodec/NoteService/PrefsService/vault-watcher/summary 侧车）：**零触碰**（.kbmeta/summaries 侧车红线承接——零新侧车文件；写路径 = note:update 既有通道 C83 先例族；noteFingerprint 零影响——custom 键不入指纹 iter-1/OQ7 裁定面承接）。
- 真实库 E:\tool\zsk\data：**零触碰**（测试只用夹具/源码守护；不启动应用、不跑 rig——rig 属 Phase 4）。
- package.json/CHANGELOG.md：**零触碰**（不打包不升版——Phase 4 事项；9 运行时依赖红线零新增）。
- store.ts：仅 computeVisibleIds 函数面（可选参 + 防御分支 + 注释——ADR-003 动作层受控增项，§8.2 逐行清单）；共享状态面/其余动作/openDailyNote（iter-1 面）零触碰。
- global.css：仅文末 append-only（既有规则零改动——tokens.test 13/13 + history-panel .diff-* 钉 + video-task-indicator .status-video-task 钉全绿自证）。
- git：**零操作**（全程未执行任何 git 命令——快照 = 回滚锚点）。
- deliverables 文档：只读（本目录快照 8 文件 + 本笔记为唯一新增产物）。
- 测试文件：仅受控①（bulk-pdf-plan 37→38 三面同步）；其余全部测试文件零编辑。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(renderer,shared): 批2-iter2 C84 数据库轻量视图——表格/看板投影 + 属性行内编辑

- renderer/lib/database-view.ts：buildDatabaseTable/groupBoardByType/countMediaRefs/applyInlineEdit 纯函数（固定五列+custom 键并集 ASCII 序稀疏表/类型四列保序/四门序编辑闸——validateAttrValue 同源第一闸；形状锁五键集 = OQ2 收窄契约）
- shared/preview-text.ts：countMediaReferences 只增（三形态枚举外链排除 media/ 前缀或裸音视频扩展名本地判定图片兜底；detectMediaReferences 布尔 API 零 diff）
- renderer/components/DatabaseView.tsx：表格（原生 table 语义 sticky 标题列/micro 列头/密度档）+ 看板（240px 四列/卡片 button 语义/空列弱文本）+ AttributeCell 行内编辑（read-modify-write + mtime 乐观锁 + CONFLICT 近场族 + 值未变零提交 + ref 重入锁）+ DbSubViewSwitch（list-view-switch 族复用）
- ItemList：数据库分支（覆盖层链尾；排序/批量控件隐藏；过滤空引导同源）+ computeVisibleIds viewMode 接线
- commands：view.database 动作（37→38 定稿表 verbatim）；store：computeVisibleIds viewMode 防御分支（iter-1 偏差⑤归位——ADR-003 carve-out）
- global.css：C84 分区 append-only（全 var 引用；结构字面量 240/160/220/180/200px 豁免族）
- 受控更新：bulk-pdf-plan 37→38（三面同步零弱化）
- 台账：2011 收集/1984 过/27 败（RED 区 25 一位未动；database-view 12/14——两枚不可满足断言待编排者裁决，见本目录 ITERATION-NOTES §3.1/§3.2）；typecheck 21
```

## 8. 受控更新登记（任务书 §四授权面——编排者门禁逐行核验依据）

### 8.1 受控①：bulk-pdf-plan.test.ts 计数守护 37→38（任务书 §四.1 授权）

- 授权链：任务书 §四.1「新增 view.database 条目（设计文档依据：数据库视图加入视图切换面；先例 = iter-1 36→37 加 view.calendar）」+ test-plan §5 碰撞表「bulk-pdf-plan.test.ts 命令计数 36→39 | iter-1/2/5 三动作落地 | 33→34→35→36 三例在册惯例」+ DESIGN §6.4 定稿表（view.database label/keywords/group verbatim）。
- 变更内容（三面同步，行数零增量）：①describe 标题前插「0.18.0 批 2 C84 受控更新 37→38——view.database 数据库视图唯一增量；」段（既有四段登记原样保留）；②it 标题「= 37」→「= 38」+「+ C84 数据库视图动作」追加；③expect(ids).toHaveLength(37) → (38) + 行注「37→38 受控更新（批 2 C84 唯一动作增量 = view.database 数据库视图，DESIGN §6.4 定稿表；C85/C88/C83/C82 先例同纪律——断言仍为精确计数零弱化）」。
- 零弱化自证：断言仍为精确计数（/id: '/g 全量匹配——非下限非近似）；it( 计数零变化；skip/expect(true)/toMatchSnapshot 零新增；头注 L4-5 历史面零触碰（iter-1 先例同族）。

### 8.2 受控②：store.ts computeVisibleIds 函数面（任务书 §四.2 授权 ADR-003 carve-out——逐行清单）

- 设计条款依据：system-design §2.4「computeVisibleIds 防御分支共用（§1.3）」+ §1.3「computeVisibleIds 增项（store.ts:1424-1442）：viewMode !== 'list' → 返回 []（防御分支——viewTodos :1407-1410 同款形态；normal 分支零渲染，calendar/database 由新组件接管）」+ iter-1 偏差⑤登记「该分支随 C84 数据库视图（iter-2）落位时一并施工」+ ADR-003 裁定二（动作层受控增项：动作语义编排非共享状态面触碰；增量受控函数体级禁结构性重构）。
- 逐行变更清单（+11 行，函数体级零结构重构）：
  1. 类型 import 面 +1 行：`ListViewMode,`（既有 shared/types import 块字母序位插入——ListSortMode 后；只增）。
  2. 函数 doc 注释 +4 行：viewMode 防御分支口径登记（§1.3/§2.4 共用增点/iter-1 偏差⑤归位/覆盖层优先链尾 §0.2 语义）。
  3. 参数面 +5 行：`viewMode?: ListViewMode;` 可选参 + 4 行注释（view-state 模块级信号源不入 AppState——ADR-003 store 零触碰；undefined = 列表视图语义零回归；BulkActionBar/TagBatchDialog/bulkSelectedInVisible 三调用点零改动论证——批量控件面 database 视图隐藏 + viewSignature 切换清选择集双防御在位）。
  4. 分支 +1 行：`if (s.viewMode !== undefined && s.viewMode !== 'list') return [];`（viewTodos 防御分支同款形态；插位 = searchHits 分支后——覆盖层优先链 viewTrash > viewTodos > searchHits > viewMode > normal §0.2，搜索态优先语义零冲突）。
- 调用点影响面：ItemList visibleIds 传 viewMode（本迭代接线 +2 行含 deps）；其余三调用点（BulkActionBar.tsx:142/TagBatchDialog.tsx:36/store.ts bulkSelectedInVisible:1461）零改动——可选参类型兼容（AppState 无 viewMode 键结构可赋值）；bulkSelectedInVisible 消费面行为零变化（undefined → 列表语义）。
- 行为影响自证：calendar/database 视图下 ItemList 批量控件零渲染（visibleIds 零消费面）——防御分支为设计要求的防泄漏保险丝（陈旧选择集混入批量操作之防御），非行为变更面；shortcuts 131/bulk-action-bar 7/contract-guards 10 全绿零回归实证。
- 纯注释面纪律承接 iter-1g：新增注释零字形字面量（U+ 记法纪律——本变更注释面零 glyph 引用）。

### 8.3 图标：零新增（任务书 §四.3——未触发登记义务）

- DatabaseView 全文本形态（分段控件/表格/看板——DESIGN §2.6「Icon 零使用…本屏零图标」密度纪律）；空态 glyph = file-text 既有注册名（objects 族——iter-1g 29 名清单内）；icon-governance 登记册/名单/扫描区零触碰（20/20 绿机械守纪面）；icon-paths 四文件零改动。

## 9. 教训沉淀

1. **QA 先写测试可含不可满足断言——红相位掩盖族第四/五枚**：database-view.test L122（变量作用域：custom-only 数组承载全列序断言）与 L200（sort 纪律：期望值未按排序族书写）均在红相位收集失败期潜伏（套件未收集 → 用例从未执行 → 缺陷不可见）。教训：建件转绿时除跑测量外，应对「红转绿失败案」先做数学可满足性核查（断言间互斥性/变量作用域/sort 与序纪律）再定性为实现缺陷还是测试缺陷；本轮两案均先证明「任何实现不可满足」再停线上报——避免误改实现迁就坏断言（反作弊门第 1/2 类的正确打开方式）。
2. **源码级守护面改前全盘点**：commands.ts 增动作前盘点全部 readFile+断言守护面（bulk-pdf-plan /id: '/g 精确计数/calendar-view label+group 窗口/template-slash 红面不误绿/contract-guards 存在面）——iter-1g media-player 碰撞教训（字形调用点迁移前必 grep 测试面代理串）的正向执行：本轮零碰撞。
3. **源码守护正则窗口算术先行**：/view\.database[\s\S]{0,200}group: '视图'/ 窗口断言——落笔前桌面验算 id 行→group 声明字符数（实测 128 < 200；keywords 七枚定稿面长度敏感）；批 1/批 2 多枚窗口断言先例（preload 160 窗/noteRelated 120 窗）同族纪律。
4. **computeVisibleIds 可选参模式（store 动作层增项可复用解法）**：viewMode 模块信号源不入 AppState（ADR-003 store 零触碰）与函数防御分支（§1.3 处方）两全——调用点可选参注入 + undefined = 现语义零回归 + 三静默调用点零改动。后续批 store 动作层增项（批 4 C99 预登记面）可援引。
5. **哈希/行数纪律互证执行**：node crypto SHA256 == Get-FileHash SHA256 互证一致（B5542C7A…双通道同值）；行数 node fs utf8 split(/\r?\n/) 口径（任务书 §五 GBK 误读两踩坑承接——本轮零复发）；快照源==自检 8/8 MATCH 后落盘。
6. **icon-governance 扫描域边界认知**：walk 过滤 /\.(tsx|ts|jsx)$/——.css 字形字面量在测试治理域外（global.css 存量 5 处 U+25BE/U+2023 为证）；施工自检应严于测试面（raw 全区 + CSS 纳入 + 含注释面）方能发现域外残留并 advisory 登记（本轮 §3.3⑫）。
7. **QA 变量作用域笔误/插入序笔误族（与 iter-1 键名矛盾同根因——红相位掩盖族第四/五枚收敛闭环，编排者裁决语口径）**：L122 = 变量作用域笔误（custom-only 数组 customKeys 承载全列序断言——断言消息「固定五列在前」自证真意为全列表面）；L200 = 插入序笔误（.sort() 对 + 期望值 ['ok','notes'] 未按排序族纪律书写——兄弟四锁 L194/195/196/198 期望值均已排序唯此偏离）。两处均红相位收集失败期潜伏（套件未收集 → 用例从未执行 → 矛盾不可见），与先例族（iter-3 键名矛盾/iter-5 TS6133/b2 case-5 剪枝闸）同根因。教训固化三条：① 建件转绿前对红相位测试文件做断言可满足性数学推演（互斥性/作用域/序纪律），先于实现迭代定性「测试缺陷 vs 实现缺陷」；② 「不可满足」上报必须双证——实现侧反证（任何实现不可过）+ 断言消息语义还原（真意），禁盲改实现迁就坏断言；③ 修后停线条款（L123+ 下游被掩盖断言解封执行）是红相位掩盖族的收尾闸——本轮解封即绿零第六枚实证该条款有效。

## 10. Cognee 记录

- **recall（动工前检索）**：query="C84 数据库视图 批2 数据库轻量视图"，top_k=5 → **命中 5 条**；project-LocalKnowledgeBase 数据集直接命中 1 条（批 2 iter-1 C85 日历视图施工记录——本迭代 view-state/setDbSubView/prefs 频道/ViewModeSwitch 落位直接消费）；另 4 条邻接数据集（好实践与经验/个人项目与工具/模型可视化优化——十迭代批次施工模式等，弱相关）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=7594e6bf-f6eb-4199-a73e-57456a204d63**（pipeline_run fee0bd5d-17ee-45da-9c5e-1e3acf17f825 PipelineRunCompleted；cognify 54556f40-5422-461c-b249-924525edda18 PipelineRunCompleted——建索引完成）。内容按模板：日期/任务类型/涉及项目/产物清单/终态台账/两枚 BLOCKING 矛盾/踩坑（现象→根因→方案）/可复用经验五枚/相关命令。
- **remember（裁决③④收敛补充沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=28296739-a903-4961-b787-25f9cf6f4811**（pipeline_run 0a069da6-387e-42af-8c3a-d90a0d21f5d7 PipelineRunCompleted；cognify 8af8e51a-b75a-4b05-a1d1-ddd0400dd8c7 PipelineRunCompleted）。内容：裁决执行登记（受控点③④ diff + 红线遵守）/修后收敛序列五步实测/台账终态 2011-1986-25/可复用经验三枚（红相位掩盖类标准处置链/sort 族纪律兄弟互证/修前基证三件套）。

## 11. 编排者裁决登记——受控点③④（database-view.test.ts 两枚不可满足断言修正；批 2 全序第六/七受控点，2026-12-24）

### 11.1 裁决与授权链

编排者行级亲验三锚后批准执行（裁决回文在案）：①测试原文 L108-133/L186-211 亲读；②vitest-b2i2.json 失败消息亲验（:122:79 / :200:85 与施工代理上报一致）；③足迹亲扫（01:30 后 src 改动恰 8 文件 01:38-01:40 与清单一一对应，icon-paths/package.json/preload/ipc 零触）。两枚 blocking 均批准 = **iter-2 受控点③④**（批 2 全序第六/七受控点）。红线承先例：database-view.test.ts 仅该两处变更其余零触（14 it/断言计数/其余文本字节不变）；反作弊红线继续（禁删/禁弱化/禁加 any）。

### 11.2 批准 diff（两处单行替换；行号 = 文件现值；修前基证 sha256=68e8da2ae2023c77…）

- **受控点③（L122）**：主语 `customKeys.indexOf('priority')` → `table.columns.map((c) => c.key).indexOf('priority')`；断言消息字符串「固定五列在前、属性键列在后（DESIGN §2.2 列结构序）」字节级零改动；`toBeGreaterThan(4)` 零改动。自验依据（裁决文口径）：全列表面 = 固定五列（L109 [title,type,tags,time,media]）+ custom 两键 ⇒ indexOf('priority') ≥ 5 > 4 成立（本实现字母序全列 [title,type,tags,time,media,count,priority] → 实测 6）；table 在 L117 作用域内。
- **受控点④（L200）**：期望值 `toEqual(['ok', 'notes'])` → `toEqual(['notes', 'ok'])`；断言消息字符串「行内编辑结果键集锁死 {ok, notes}（成功支）——零对象模型变更面」字节级零改动；键集锁语义零变更（{ok,notes} 集合不变——sort 对比本就不敏感于插入序）。自验依据（裁决文口径）：实际侧 .sort() 恒产 ['notes','ok']（'n'<'o'）；兄弟锁 L194/L195/L196/L198 四锁期望值均已排序（族纪律）唯此偏离。

### 11.3 零弱化自证（反作弊门照旧——修前/修后完整性对照实测）

- 行数 274 零增量；it( 计数 14 零变化；expect( 计数 69 零变化（node  substring 计数修前修后同值）。
- 旧片段零残留（`customKeys.indexOf('priority')` / `toEqual(['ok', 'notes'])` 全文子串检索 false）；新片段逐字在位（L122/L200 打印比对）。
- 消息字符串两处字节级不变；删测试/加 any/skip/it.only/toMatchSnapshot 零新增；其余 12 例文本零触达（Edit 精确单处替换 ×2 + 完整性对照）。
- 修后 sha256=f0290eef503df560…（快照镜像同源钉死，§11.4-4）。

### 11.4 修后收敛序列执行记录（裁决文六步——逐步实跑）

1. **定向跑 database-view.test.ts → 14/14 全绿**（Test Files 1 passed / Tests 14 passed (14)）。停线条款核验：L116 案原在 L122 中断，其后 L123+ 下游断言（custom 列 editable/label 循环 + rowOf 稀疏表三案）解封执行**全过零新失败**——红相位掩盖族第六枚未出现。
2. **全量 JSON 覆写**（同路径 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i2.json）→ **108 文件 / 2011 收集 / 1986 过 / 25 败**（目标命中）；RED 区 = block-anchor 14 + template-slash 11 一位不动；database-view 14 tests/0 failed 全绿入集；收集失败 1 套件 query-block（it( 磁盘实测 11）；受保护绿面全绿（shortcuts 131/batch1-contract-guards 10/ipc-contract 59/icon-governance 20/media-player 10/note-service 30/siyuan 族 192/history-service 24/draft-guard 8/tokens 13）+ 邻接面（bulk-pdf-plan 7/calendar-view 12/preview-text 21/item-list 4+4/bulk-action-bar 7）。
3. **typecheck 复跑 → 21 不变**（template-slash 9/block-anchor 5/query-block 7——裁决文零类型面风险预测命中：①表达式改址②字面量变更）。
4. **快照补入第 9 文件**：snapshots/b2-iter-2/src/renderer/lib/__tests__/database-view.test.ts 镜像（274 行 sha16=f0290eef503df560）；源==快照自验 **9/9 MATCH**。
5. **P0 复扫**（database-view.test.ts，六模式 raw 口径）：P01 主区/扩展区/紫粉/bounce/Lorem/glob **全零命中**。
6. **笔记更新**：§0 对账表四行更新为修后实测 + §2 计数更新 + §3.1/§3.2/§3.3①/§4 收敛标记 + §9 教训第 7 枚追加 + 本登记节（§11）+ §10 补充沉淀 data_id 登记。

### 11.5 红相位掩盖族登记（第四/五枚——收敛闭环）

- **第四枚**：§3.1 L122 = QA 变量作用域笔误（custom-only 数组承载全列序断言）；**第五枚**：§3.2 L200 = 插入序笔误（sort 族纪律偏离）。同根因（裁决语口径）：红相位收集失败掩盖测试自身矛盾（套件未收集 → 用例从未执行 → 矛盾不可见）——先例族对齐：iter-3 键名矛盾/iter-5 TS6133/b2 case-5 剪枝闸。裁决③④执行后两枚收敛归零（1986/25 命中台账目标；RED 区全程一位未动）。
- L110 死断言（expect 无 matcher no-op）：**advisory 登记维持、本轮不修**（裁决文明示：修之须新造断言内容 = QA 测试编写面，超出最小受控修正授权；归批 2 Phase 4 QA 报告轮处置）。

### 11.6 修后台账终态（iter-2 完工判据全命中）

| 项 | 任务书/裁决目标 | 实测 | 对账 |
|---|---|---|---|
| vitest | 2011 收集/1986 过/25 败 | 108 文件/2011/1986/25 | ✓ |
| database-view.test | 14/14 全绿 | 14/14 | ✓ |
| RED 区 | block-anchor 14 + template-slash 11 一位不动 | 14+11=25 | ✓ |
| 收集失败 | 1 套件 query-block 11 例 | 1 套件（it( 实测 11） | ✓ |
| typecheck | 21 不变 | 21（9/5/7 分布） | ✓ |
| 受控点 | ③④两处单行、其余零触 | 274 行/14 it/69 expect 不变；旧片段零残留 | ✓ |
| 快照 | 9 文件 + 笔记 | 9/9 MATCH + §0-§11 十一节 | ✓ |