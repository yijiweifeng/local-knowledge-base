# 迭代 3 快照笔记 — C83 属性编辑器（front-matter 自定义属性）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 1（v0.17.0）施工序第 3 迭代
- 角色：后端工程师 贝洛奇 + 前端工程师 贾思敏（双角色串行，MVP 开发专家团）｜ 日期：2026-12-23
- 范围纪律：本迭代只做 C83（codec 宽读严写/键序分区 + NoteService 写路径闸 + MCP 只读输出扩展 + 阅读区属性分区 + 命令面板动作 note.attributes）+ 授权修正（L318 fixture 类型标注）+ 既有计数守护受控同步（bulk-pdf-plan 34→35，§3-2 登记）；C88/C92 面（related-notes/summary*）、store.ts、topbar、C91 产物、C110 产物（Icon.tsx/icon-paths.ts/global.css 既有规则）、contract-guards 4 红、package.json（0.16.4）、deliverables 设计文档零触达。
- 依据：spec.md §2 批1③/§6 存储清单（front-matter 自定义键）/§9 C83 EARS①②④/§10/§11 + system-design §3 全节（§3.1 白名单与值规则/§3.2 codec 键序分区/§3.3 NoteService/§3.4 VALIDATION 披露/§3.5 检索索引边界/§3.6 思源兼容/§3.7 MCP 输出/§3.8 OQ7 复核三硬约束）+ DESIGN.md §3（L228-310 八小节）/提示词 3（L478）/附录 C-2（L565）/§1.3 表（L100 sliders-horizontal 预登记）+ test-plan §5 转绿责任表/§6 反作弊门 + OPEN-DECISIONS OQ7 行（宽读严写+键序分区+思源零副作用）+ ADR-001（零依赖路线）。

## 0. QA 契约冲突（blocking——终态对账唯一差额来源，如实上报不擅自裁定）

**现象**：frontmatter-custom.test 转绿 16/18——余 2 例红（「值规则 string：500 码点通过、501 拒」「值规则 number：有限且 |v| ≤ 1e15 通过…」），实测失败消息均为「expected [Function] to not throw an error but 'ValidationError: 属性键不合法: s/n…' was thrown」。

**根因（QA 夹具内部矛盾，非实现缺陷）**：
- 键名规则夹具（同文件 L164）：`{ a: 'v' }` 场景「单字符键（长度下限 2）」断言**必须抛** ValidationError（关键词「属性键」）；合法边界夹具（L183）「2 字符键（长度下限）应通过」。
- 值规则夹具（L189/L196/L201）：`{ s: 'x'.repeat(500) }`、`{ n: 0 }`、`{ n: 1e15 }`、`{ b: true, c: false }` 断言**不得抛**——其键 's'/'n'/'b'/'c' 均为单字符小写。
- 'a' 与 's'/'n'/'b'/'c' 结构同构（单字符 [a-z]），任何确定性键名规则不可能同时「拒 'a'」且「收 's'」——两夹具集互斥，测试文件内部自相矛盾。

**实现依据（保持设计忠实，不偏向任一夹具集）**：system-design §3.1 值规则表「长度 2-64 码点」+ 键名规则夹具标签「长度下限 2」+ 合法边界夹具「2 字符键（长度下限）应通过」三处一致 → 实现取下限 2（§3.1 字面）。值规则夹具单字符键属 QA 笔误级瑕疵（夹具 incidental 选择，非断言主题）。

**最小修正建议（供编排者路由 QA——超出本迭代授权「最小类型标注修正」范围，未擅自执行）**：值规则两个 it 块内单字符夹具键改为 ≥2 字符（如 s→sv、n→nm、b→b1、c→c2、o→ob、a→av），断言语义（值边界/类型判定）零改动。推演核验：改后两块全用例经实现逻辑逐条追踪均可绿（500/501 界、控制字符、NaN/Infinity/1e15 界、boolean 双值、object/array/null 拒）——即终态可达任务书对账 1884/4。

**对账影响**：终态通过 1882（任务书预期 1884，差 2）/失败 6（预期 4，多出的 2 例即本冲突）；其余全中（102 文件/1888 总例/收集失败 3 套件 58 例/typecheck 14/contract-guards 4 红零漂移/受保护基线全绿）。

## 1. 文件清单（13 = 新增 3 + 修改 10；git 缺失，回滚锚点=本快照目录；行数 = 当轮文件实测）

| # | 相对路径 | 类型 | 行数（实测） | 变更要点 |
|---|---|---|---|---|
| 1 | src/shared/types.ts | 修改 | 910 | CustomAttrValue 类型（v1 标量三型）+ FrontMatter.custom 可选键（键序分区/不参与指纹与索引口径注释挂 §3.1/§3.2/§3.5 出处） |
| 2 | src/shared/constants.ts | 修改 | 192 | CUSTOM_ATTR_* 规则常量七枚 + 控制字符正则（kebab 形态/长度 2-64/值上限 500/键数上限 20/数值域 1e15/保留前缀 custom-kb-）——codec 严写与渲染层预检共享单一来源（§3.4 双层纪律防漂移） |
| 3 | src/core/frontmatter.ts | 修改 | 284（≤300 合规） | 宽读（normalizeMeta custom 逐键宽判定剔除不断篇+标量类型保真+非有限数剔除）/严写（validateCustom 公开方法+isValidCustomKey·validateCustomValue 私有助手）/键序分区（serialize 固定段零改动+自定义段字母序 ASCII+空对象零输出行）/yamlLine number·boolean 原生标量分支/buildMeta 同闸（create 与 update 校验同闸） |
| 4 | src/core/note-service.ts | 修改 | 328 | pickMutableMeta 携带 custom（整对象替换语义：{}=清空/缺键=不动/携带=全量替换）；update merged 后历史钩子与 atomicWrite 前 validateCustom（不写半态+被拒不产生空快照）；JSDoc 补 custom |
| 5 | src/mcp/tools-read.ts | 修改 | 337 | get_note textResult 增 customAttributes（仅非空携带——条件展开缺省零回归）；toSummary 同键（list_notes/list_trash 共用）；nonEmptyCustomAttributes 判据助手；get_note description 追加自定义属性口径（§3.7）；工具数 14 零变化 |
| 6 | src/core/__tests__/frontmatter-custom.test.ts | 修改（QA 文件·最小类型标注修正） | 379 | L318 补丁字面量增 `as unknown as Note` 断言收敛（fixture 有意省略 body——服务端 body 保留语义；TS2345 噪声）+ 缘由注释；断言语义与运行时行为零改动（任务书授权项） |
| 7 | src/renderer/lib/attributes-toggle.ts | 新增 | 28 | 属性分区开合信号（模块级发布订阅）——命令面板动作与动作行按钮双入口共享同一函数入口（OQ9 防行为分叉）；store.ts 零触碰纪律下唯一共享面（§3.1 组件本地 state 档） |
| 8 | src/renderer/lib/attribute-rows.ts | 新增 | 100 | 键值行纯助手：customToRows/rowsToCustom/attrValueToText/parseAttributeValue（YAML 标量自动识别）/validateAttrKey·validateAttrValue（行级预检——与 codec 共享同源常量）；纯函数零 IO 零 DOM 零 store |
| 9 | src/renderer/components/NoteAttributesSection.tsx | 新增 | 230 | 属性分区组件（§3 全节落地）：分区头（组头弱化四 token+计数+添加属性 btn-sm）/列头行/键值行（key 40%+value 50%+删除渐进披露）/类型提示/保存·取消（任务锁）/脚注披露（§3.6 定稿文案）/真空态 EmptyState（sliders-horizontal lg+定稿文案）/双层校验流（行级预检→fresh 读取乐观锁基准→updateNote→VALIDATION·CONFLICT 近场披露）/a11y（列头+行级 aria-label 双通道、Tab 序原生族、Esc 不登记） |
| 10 | src/renderer/components/ViewerEditor.tsx | 修改 | 717 | attrsOpen 会话态+信号订阅（hooks 区，早退分支前守规则）；动作行「编辑」后「创建副本」前插纯文本按钮「属性」（btn-panel-active 同族浅染、双文案 title、双入口同信号源）；分区落位链接区后 viewer-body 前（§3.2——C92 viewer-summary 建成后天然插前兼容） |
| 11 | src/renderer/lib/commands.ts | 修改 | 536 | note.attributes 动作（label「编辑当前笔记属性」+keywords 五枚定稿+when=有选中且非编辑态 note.exportHtml 同款先例+run=信号源）；文件头增量注释行；动作表 34→35 |
| 12 | src/renderer/styles/global.css | 修改（末尾追加·只增不改） | 3692 | 属性分区样式段（.note-attributes 族 12 规则）：全 token 引用零新字面量零新颜色 token（暗色分区零改动自动适配）；键值行 flex 折行窄窗防御（§3.8）；删除按钮 hover/focus-within 渐进披露（visibility 占位零抖动——搜索历史单删先例同配方）；阅读列宽同源（max-width reader-width auto 居中——.viewer 直接子元素族同款） |
| 13 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 修改（既有断言随批受控同步） | 59 | 动作 id 计数 34→35 + describe/it 标题受控更新登记（C83 note.attributes 唯一增量）——该测试自身惯例（33→34 C82 先例载题）+ iter-2 #17/#18 同性质先例；精确计数守护语义零弱化（仅值同步至新契约） |

## 2. 测试与 typecheck 实测计数（2026-12-23 当轮实跑；非记忆值）

全量 `npx vitest run`（JSON reporter 解析，终态）：

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 测试文件 | 102 不变 | **102** | 中 |
| 用例总数 | 1888 不变 | **1888** | 中 |
| 通过 | 1884（1864+20） | **1882**（1864+18） | **差 2 = §0 QA 夹具矛盾** |
| 失败 | 4（全 contract-guards） | **6**（contract-guards 4 + frontmatter-custom 2） | 同上 |
| 收集失败 | 3 套件 58 例 | **3 套件 58 例**（related-notes 20/summary 24/summary-service 14） | 中 |

`npm run typecheck`（tsc --noEmit）：**14 错误**——summary-service 5 / related-notes 6 / summary 3（全部位于迭代 4/5 责任测试文件，TS2307/TS2305/TS7006/TS6133/TS6196 未建模块族噪声）；frontmatter-custom L318 TS2345 已清除（15→14 精确）；**本迭代改动/新增文件零类型错误**；未以删 import/删测试/加 any 方式消除噪声（反作弊门第 1/2 类守纪）。

本迭代责任文件逐例明细：

| 文件 | 结果 |
|---|---|
| src/core/__tests__/frontmatter-custom.test.ts | **18/20**（2 绿守护保持：无 custom 零回归/检索索引边界；18 红中 16 转绿：键序分区×2/标量形态/往返幂等/插入序字节全等/空 custom 零输出行/buildMeta 同闸/键名规则 ×10 形态/合法边界 ×3/值超长界/控制字符 ×2/数量上限/undefined·{} 宽容/宽读剔除不断篇/标量保真/create 落盘读回/update 缺键存活/{} 清空/不写半态磁盘字节全等/检索零命中；余 2 红 = §0 QA 夹具矛盾） |
| src/mcp/__tests__/mcp-custom-attrs.test.ts | **4/4 全绿**（2 绿守护保持：缺省钉死含既有输出面前置自证/工具数 14；2 红转绿：get_note customAttributes 键值齐全标量保真/list_notes 摘要同键非空携带） |

受保护基线（batch1-contract-guards 6 绿守护 + 实跑核验）：note-service 30 / bulk-service 31 / siyuan 族 192（23+43+48+67+11）/ history-service 24 / draft-guard 8 / tokens 13 —— **全绿零弱化**；FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=2 常量守护绿；推送频道 7 条不变绿。

邻接面零回归实跑：frontmatter.test 16 / mcp-tools 56 / ipc-contract 59 / bulk-pdf-plan 7（计数同步后）/ settings-dialog 10 / settings-search 11 / icon-governance 19 / backup-schedule-config 13 / backup-scheduler 24 —— 全绿。contract-guards 10 例 = 6 绿保持 + 4 红**零漂移**（note.attributes 首断言已满足，该用例整体仍红——note.related 属迭代 4）。

## 3. 偏差与勘误登记

1. **QA 契约冲突（§0，blocking 上报）**：值规则夹具单字符键与键名规则夹具「长度下限 2」互斥——实现按 §3.1 取下限 2；最小修正建议（夹具键改 ≥2 字符）供编排者路由 QA，未擅自执行。
2. **bulk-pdf-plan.test.ts 计数 34→35 受控同步**：DESIGN §3.1/Spec §7 锁定 note.attributes 属 C83 范围（任务书括注「照文档施工」）→ 动作表 34→35 → 该既有计数守护随批值同步。授权链：测试自身标题惯例「受控更新登记」（33→34 C82 先例）+ iter-2 #17/#18 同性质先例（settings-search/settings-dialog 计数随批同步，编排者门禁通过）+ 任务书终态对账 1884 数值本身要求同步（不同步则 1883/5 双失）。断言语义零弱化（精确计数守护，值同步至新契约）。
3. **numberToYaml 未采纳（实证决策）**：设计文本「number/boolean → 无引号原生标量」的实现形态取 String(value) 直接输出——当轮实证 js-yaml 4.3.3（仓库锁定版本）：String() 全部形态（整数/小数/指数 1e-7·1e+21/22 位 plain 整数）反解析均回 number，往返类型保真闭环成立；非有限数（.inf/.nan → Infinity/NaN）经宽读 isFinite 守卫剔除，serialize 只接触有限数。无需 toFixed 展开助手（少一层精度边界）。
4. **键名引号守卫未采纳（实证决策）**：实证 js-yaml 4.3.3 映射键全为 string 类型（true/yes/on/null/123 键均保持字符串形态；日期形态键 coercion 后落入正则剔除）——kebab-case 小写键无 YAML 隐式键解析碰撞面，零额外守卫。
5. **存量大文件加量登记**（坑 #12 存量豁免、新增从严）：ViewerEditor 691→717（+26）/note-service 321→328（+7）/tools-read 323→337（+14）/commands 517→536（+19）/global.css 3585→3692（+107 末尾追加段）——新逻辑主体全部落新文件（NoteAttributesSection 230/attribute-rows 100/attributes-toggle 28，均 ≤300 合规；frontmatter.ts 179→284 仍 ≤300）。
6. **属性分区落位与 C92 次序**：DESIGN §3.2 纵向落位 viewer-summary 之后——C92 摘要行属迭代 5 尚未建成，现落位链接区（viewer-link/favicon）后 viewer-body 前；C92 落地时摘要行插前零返工（次序天然兼容）。
7. **空态判据边界补充**：行删空但磁盘仍有属性（清空路径）→ 保持键值行形态使保存可达（真空态 EmptyState 判据 = 行空且磁盘无属性）——DESIGN §3.4 未登记此边界，实现补充登记（避免「删空即无法提交清空」死路）。
8. **保存成功/CONFLICT 文案**：「属性已保存」/「保存失败：笔记已被其他进程修改，请重试」——DESIGN 未逐字锁定（仅 VALIDATION 公式「保存失败：…请修正后重试」锁定并逐字执行），按 §3.4 公式 + 既有族口径（run/statusMessage 中文）落定，登记。
9. **值自动识别规则实现细则**：'true'/'false' 精确匹配 → boolean；plain decimal（可选符号/整数部无前导零/前导点小数）且有限 → number；指数形态/十六进制等歧义形不识别保持 string（往返稳定优先——识别产物序列化后反解析类型必保真）；超数值安全域的 plain decimal 行级近场错误（预检与主进程闸同常量源）。类型提示行按 §3.2 定稿文案诚实披露。
10. **行级预检消息扩展**：键名「系统属性名/保留前缀」两类消息为 DESIGN 行级四类清单（空/重复/非法字符/超长）的同族扩展（预检完整性 > 主进程闸兜底，同常量源零语义分叉风险），登记。
11. **渲染层视觉走查未做**：属性分区明暗双底 × 窄窗 960px/1024×600 截图走查（DESIGN 附录 B-3）属 Phase 4 rig 执行面（任务书口径；test-plan §7 缺口披露在册——无 jsdom，渲染层断言为源码级结构断言惯例）。

## 4. 遗留预期红清单（test-plan §5 口径，保留不动——后续迭代转绿责任）

| 红余量 | 归属 | 迭代 |
|---|---|---|
| frontmatter-custom.test 2 红（值规则 string/number 两块） | **QA 夹具矛盾（§0）——非实现缺陷**；待编排者路由：QA 夹具键改 ≥2 字符（最小修正，推演全绿）或编排者另裁定口径 | 编排者路由（即办） |
| batch1-contract-guards.test 4 红（note:related 契约钉 ×3 + 命令面板动作 ≤2 受控）+ related-notes.test 收集失败 20 例（typecheck 6 同文件） | C88 智能相关笔记（IPC/preload/handlers/commands note.related） | 迭代 4 |
| summary.test 收集失败 24 例（typecheck 3）+ summary-service.test 收集失败 14 例（typecheck 5） | C92 摘录式摘要（shared 纯函数/缓存服务） | 迭代 5 |

合计：红 6（2 QA 矛盾 + 4 迭代 4）+ 收集失败 58 例（3 套件）+ typecheck 14——与开工前台账守恒核验：24 红 − 18 转绿（16 C83 + 2 C83-MCP）= 6 ✓；82 − 24 = 58 ✓；15 − 1 = 14 ✓。

## 5. P0 自检结果（实跑，python -I 扫描脚本五模式，13 个改动/新增文件全量）

- **emoji 主正则**（U+1F300-1F9FF / U+2600-26FF / U+2700-27BF，含注释面）：**零命中**（新增注释全 CJK + ASCII + 主正则区外符号——§/①-④ U+2460 族/→ U+2192/·/—；无字形字面量）。
- **紫粉渐变 hex**（#7C3AED/#A855F7/#EC4899/#8B5CF6/#D946EF/#F472B6）：**零命中**。
- **弹跳缓动**（cubic-bezier(0.68…)）：**零命中**（本迭代零新动效零新缓动——删除按钮渐进披露走 visibility 静态切换）。
- **硬编码色值**：新增声明面**零命中**（属性分区全 var(--token)；#fff/#000 豁免面未使用）。global.css 全文件扫描 99 命中**全部为既有 token 分区定义**（L16-294，:root 浅色 + [data-theme=dark] 暗色覆盖——token 定义处为 hex 唯一合法面，tokens.test 断言①治理口径）；本迭代追加段（L3586 起）零命中；tokens.test 13/13 绿（分区外零 hex 断言）为独立佐证。
- **Lorem**：**零命中**。
- 块注释 `**/` glob 字面量截断隐患（iter-2 踩坑）：findstr 全量排查零命中；typecheck 全 src 通过佐证无注释截断语法错。
- 禁触面自证：store.ts 零触碰（NoteAttributesSection 仅消费 store.set statusMessage 既有公开面）；topbar 零新增；Icon.tsx/icon-paths.ts 零触碰（sliders-horizontal 用预登记名，零新增图标——任务书预期兑现）；global.css 既有规则零改动（末尾追加段）。

## 6. git 缺失披露与待补提交

本环境 **git 不可用**（任务书明示零操作）——未执行 commit/push/diff/回滚；回滚锚点=本快照目录（iter-3 全部 13 文件按相对路径落盘，复制一致性已校验 OK）。

单提交语义（本迭代逻辑上为一个提交）——待 git 恢复后按下述信息补提交：

```
feat(core): 迭代3 C83 属性编辑器——frontmatter 自定义属性 codec 宽读严写键序分区+NoteService 写路径闸+MCP 只读输出扩展+阅读区属性分区与命令面板双入口
```

## 7. 知识库纪律（AGENTS.md）

- recall：已执行（query「C83 属性编辑器 frontmatter 自定义键 codec validateCustom 键序分区」，dataset project-LocalKnowledgeBase，CHUNKS+LEXICAL 5 条命中——iter-2 C91 沉淀对账条目（102/1888/1864/24 基线口径）、P0 五模式扫描惯例、快照与提交信息格式、持久化边界惯例（字段级 normalize/.kbmeta 独立文件/瞬态 UI 态组件本地不落盘）；纳入执行上下文：基线对账数字、快照目录格式、组件本地 state 档判定）。
- remember：本迭代结论沉淀 project-LocalKnowledgeBase（任务结束后经 MCP stdio 一次性脚本通道写入：日期/任务类型/关键结论/踩坑（QA 夹具矛盾形态与归因法、Edit 工具 \u 转义被 JSON 解码为控制字符、js-yaml 键/数值解析实证结论）/可复用经验/相关命令）。

## 8. 编排者路由 QA 修正登记（2026-12-23——QA「严过关」执行 §0 blocking 最小修正；快照终态随本节同步）

**性质**：§0 QA 契约冲突 blocking 的处置落地——编排者门禁核验确认「QA 测试夹具契约冲突（非实现缺陷）」，路由 QA 执行最小修正：断言语义零改动，仅值规则夹具键名替换（13 处）。

**根因（补全登记）**：QA 红相位编写缺陷被「预期红台账」掩盖——值规则夹具与键名规则夹具同文件同键空间，结构同构单字符 [a-z] 键断言互斥（'a' 必拒 vs 's'/'n'/'b'/'c' 必收，任何确定性键名规则不可兼得）；红相位时两块同为「预期红」，矛盾在台账口径下不可见，实现落地后才显形为 2 例差额。教训：红相位登记后须做夹具一致性互检（同键空间/结构同构的断言面互斥前提）。

**证据**：
- 编排者亲验行号：L164 键名规则夹具 `{ a: 'v' }` 期望抛「属性键」正确且必须保持（设计下限 2，由 L183「2 字符键应通过」自证）；L189-192/L196-204 值规则夹具单字符键被键名规则必拒 → 恰 2 例失败，与 iter-3 施工代理自报逐位吻合。
- iter-3 施工代理仓外 scratch 实证：值规则断言面改 ≥2 字符键后 19/19 全过——实现满足 QA 断言全集，仅矛盾夹具键选择不可兼得。
- 施工代理按红线守纪未擅改测试、上报编排者路由 QA（处置正确，登记）。

**改动明细（仅 src/core/__tests__/frontmatter-custom.test.ts 一个文件，13 处键名替换，全部位于两个值规则 it 块内）**：

| 位置 | 旧键 | 新键 | 断言面 |
|---|---|---|---|
| L189/L190/L191/L192 | s | sv | string 值规则（500 过/501 拒/换行·制表控制字符拒 ×2） |
| L196/L197/L198/L199/L200/L204 | n | nm | number 值规则（0 过/1e15 过/NaN 拒/Infinity 拒/超 1e15 拒/null 拒） |
| L201 | b、c | b1、c2 | boolean 双值过 |
| L202 | o | ob | object 值拒（拒绝侧同改键） |
| L203 | a | av | array 值拒（拒绝侧同改键） |

拒绝侧断言（L202/L203/L204）同改键之必要性：单字符键抛的是键名错误，断言会「意外通过」但测的不是值规则——比失败更隐蔽的语义漂移。零改动面自证：L161-180 键名规则块（含 L164）、L182-186 合法边界块、L207+ 数量上限块、L318-325 iter-3 类型标注修正（as unknown as Note）全部未触碰；import/测试/断言弱化/any 零（反作弊门 1/2/3 类守纪）；断言关键词与语义（值边界 500/501、|v|≤1e15、NaN/Infinity、boolean、object/array/null 拒、数量上限 20/21）零改动；文件行数 379 不变（§1 表行数仍准）。

**前后实测（全跑对账，当轮实跑非记忆值）**：

| 项 | 修正前（§2 实测） | 修正后（本轮实测） | 任务书预期 | 对账 |
|---|---|---|---|---|
| 测试文件 | 102 | 102（4 failed / 98 passed） | 102 | 中 |
| 用例总数 | 1888 | 1888 | 1888 | 中 |
| 通过 | 1882 | **1884** | 1884 | 中 |
| 失败 | 6 | **4**（全 contract-guards，迭代 4 责任） | 4 | 中 |
| 收集失败 | 3 套件 58 例 | 3 套件 58 例（related-notes 20/summary 24/summary-service 14，套件级 FAIL 本轮复核在案） | 同 | 中 |
| frontmatter-custom | 18/20 | **20/20 全绿** | 20/20 | 中 |
| typecheck | 14 错误 | 14 错误（summary-service 5/related-notes 6/summary 3），frontmatter-custom 零错误 | 14 | 中 |
| 受保护基线 | 全绿 | 全绿（note 30/bulk 31/siyuan 族 192/history 24/draft-guard 8/tokens 13） | 全绿 | 中 |

**P0 扫描（修正后文件重跑）**：五模式（emoji 主正则/紫粉渐变 hex/弹跳缓动/硬编码色值/Lorem）379 行全查零命中；本节新增文字零字形字面量。

**快照终态**：src/core/__tests__/frontmatter-custom.test.ts 修正后覆盖复制至本快照目录，SHA256 源=快照字节级一致（1dee425467c23784a5963a6747305960e355add6c7e44ce5442ea71372e71eff）。

**禁触守纪自证**：bulk-pdf-plan.test.ts（34→35 受控同步已编排者追认，未再改）、contract-guards 4 红保留、一切实现文件、deliverables 设计文档/DECISION-LOG/OPEN-DECISIONS、package.json 零触碰；git 零操作（环境无 git）。§4 遗留清单中「frontmatter-custom 2 红（编排者路由·即办）」一行由此节闭环，其余红余量归属不变。