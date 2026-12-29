# it5 设计 — 连接感知与首用打磨（v0.35.0）

## §1 数据流（store.ts 零触碰红线——it3 信号源先例承载）

- 颜色态：lib/note-colors.ts 模块级信号源 {colors}——加载 kb.prefsGet 搭车一次性（ItemList/ViewerEditor 双消费共享单载）；写 kb.prefsSetNoteColor 乐观更新 + fire-and-forget（失败静默 best-effort——smart-folders 同口径）。
- 持久化：PrefsData.noteColors（Record<string,string>，字段只增不 bump C46 tagColors 先例族）；prefs-service setNoteColor = setTagColor 镜像（assertValidId + TAG_COLOR_KEYS 域 VALIDATION + null/'' 删除）；normalizeNoteColors = normalizeTagColors 镜像（id 键域同检）。
- 频道：prefs:setNoteColor 单写（PrefsTagColorPayload 镜像 {id, color: string|null}）——频道总数钉 batch3:87/batch4:108 双钉 94→95 受控登记。

## §2 模块清单

| 文件 | 改动 | 纪律 |
|---|---|---|
| shared/types.ts | +PrefsData.noteColors 字段 | C46 tagColors 注释镜像 |
| shared/ipc.ts | +PrefsSetNoteColor 常量 + PrefsSetNoteColorPayload + KbApi 方法 | PrefsSetTagColor 镜像；频道钉登记 |
| shared/constants.ts | 零改动（TAG_COLOR_KEYS 复用） | — |
| core/prefs-service.ts | +normalizeNoteColors + 五分支字段补齐 + getData 副本 + setNoteColor 方法 | setTagColor/normalizeTagColors 镜像 |
| main/ipc-handlers.ts + preload + api/kb.ts | +handler/透传/包装 | 既有族同构 |
| renderer/lib/note-colors.ts | 新：信号源七件套 + setNoteColor 写面 + 纯核 summarize? （零纯核需求——渲染面直读 colors[id]） | it3 smart-folders 体例 |
| renderer/components/ItemList.tsx | 行题前色点（colors[id] 命中渲染 tag-color-N dot 类） | v0.30.7 行高恒定纪律 |
| renderer/components/ViewerEditor.tsx | 溢出菜单 +「笔记颜色」组（8 色+清除）；空态 CTA「新建笔记」 | buildOverflowGroups 既有机制；createBlankNote 同源 |
| global.css | EOF 分区：色点行内微调（如需）——优先零新 CSS（tag-color-dot 族复用） | DEF-1 |

## §3 守护面

频道总数钉双钉 94→95（登记链追加）；palette 47/overlayOpen 23/shortcuts 131/icon 30（零新图标——菜单 item icon 可选缺省）/tokens 必备名单/PREFS_VERSION 4 零触；batch6 overflow canary 只钉机制（interface/挂载/overlayOpen 项）不钉组内容——实证在册零碰。prefs-service.test 严格 toEqual 面若含 tagColors 形状——noteColors 新增字段触严格断言则受控更新登记（跑测显形）。

## §4 文案面（verbatim）

菜单组题「笔记颜色」/项 label 红/橙/琥珀/绿/天蓝/靛/紫/粉（title「标记为X色」）+「清除颜色」（title「清除笔记颜色」）/空态 CTA「新建笔记」/色点 title「笔记颜色：X」（ItemList 行 aria/title 披露）。

## §5 测试设计

- core/__tests__/prefs-note-colors.test.ts（新，镜像 prefs 家族）：缺键空态/老文件回落/写入往返/域外剔除/清除语义。
- 信号源 IO 面零单测登记（it3 同口径）；UI 面（色点/菜单组/CTA）归末版联验 rig 轮视觉核验。