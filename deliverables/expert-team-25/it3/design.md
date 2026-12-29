# it3 设计 — 智能文件夹（v0.33.0）

## §1 数据流（store.ts 零触碰红线）

- 文件夹列表态：lib/smart-folders.ts 模块级信号源（C-19 承接 view-state/clip-dialog 族）——加载 kb.prefsGet() 搭车一次性（store bootstrap 零触）；写 kb.prefsSetSmartFolders 全量替换 fire-and-forget（失败静默 best-effort——view-state 同口径）。
- 应用面：store.set 既有过滤三元组（filterType/filterTag/searchQuery + 退出回收站/待办）——lib→store 消费合法（view-state setSplitEnabled 同族先例；Sidebar 类型按钮 :75 同口径）。
- 命名行态：Sidebar 组件本地 useState（零模态零 overlayOpen 增量）。

## §2 模块清单

| 文件 | 改动 | 纪律 |
|---|---|---|
| shared/types.ts | +SmartFolder 接口（id/name/type/tag/query）+ PrefsData.smartFolders 字段 | 字段只增不 bump 登记注释 |
| shared/ipc.ts | +PrefsSetSmartFolders 频道常量 + PrefsSetSmartFoldersPayload {folders} | 受控新频道登记（PrefsSetViewState 先例族） |
| core/prefs-service.ts | +normalizeSmartFolders 宽松 normalize + emptyPrefs/v1/v2/v3/等值五处字段补齐 + getData 副本 + setSmartFolders 方法 | C46 宽容口径（静默回落非报错）；enqueue 串行原子写 |
| main/ipc-handlers.ts | +handler（委托 prefs.setSmartFolders；无 VALIDATION 面） | best-effort 记忆同口径 |
| preload/index.ts + api/kb.ts | +通道透传 + 类型化包装 | 既有族同构 |
| renderer/lib/smart-folders.ts | 新：纯核（snapshotFromFilters/hasActiveFilter/matchesActiveFilter/summarizeFolder/makeSmartFolder）+ 信号源七件套 + applySmartFolder | randomUUID 防御回退（file:// 安全上下文不可靠先例规避） |
| renderer/components/Sidebar.tsx | 「智能文件夹」分区（回顾之后回收站之前）：列表行（apply+删除×）+ 保存内联行 + 空态 hint | 既有族复用零新类（结构类除外） |
| global.css | EOF 追加智能文件夹分区 | DEF-1 平衡 + 零裸 hex + 间距 token 化（tokens 钉④口径） |

## §3 接线与守护面（零增量声明）

零模态（overlayOpen 23 不变）/零 palette（47 不变）/零新图标（Icon x 既有——SearchBar/HitPreviewPanel 先例）/零新 token/PREFS_VERSION 零 bump（batch1-contract-guards :84 钉不涉）/ItemList 零触/store.ts 零触。

**碰撞登记（跑测显形，勘正原「IPC 常量无计数钉」误判）**：batch3-contract-guards :87 与 batch4-contract-guards :108 双钉 `Object.keys(IPC).length === 93` 碰撞——受控更新 93→94（expert-team-25 it3 三次受控登记，PrefsSetViewState 先例族口径；登记链追加式，iter-5 二次受控登记同款簿记纪律），两钉 message 内登记勘正自证。另 prefs-service.test 六处严格 toEqual + onDisk 钉（design §6 预判碰撞面显形）受控更新补 `smartFolders: []`；prefs-split-layout/media-state 类型化夹具补字段。其余守护面（palette/overlayOpen/icon/tokens/shortcuts）零触碰实证：全量 145 文件/2398 例绿。

## §4 文案面（verbatim 登记）

分区题「智能文件夹」/按钮「保存当前过滤…」「保存」「取消」/删除 title「删除智能文件夹」/禁用 title「暂无过滤（先设类型/标签/搜索）」/空态「设置类型/标签/搜索过滤后可保存。」「将当前过滤存为常用入口。」/行 title = summarizeFolder（「类型: 图文 · 标签: X · 搜索: Y」/「无过滤」）。

## §5 测试设计

- core/__tests__/prefs-smart-folders.test.ts（新，createTestEnv 夹具同族）：缺键空态/老 v4 文件回落/全量替换往返落盘/宽松 normalize（非数组→[]、非法项剔除、trim、type 域外→null）。
- renderer/lib/__tests__/smart-folders.test.ts（新）：纯核五函数行为面（IO 面零单测登记——view-state 信号源族同口径）。

## §6 风险与简化

- prefs-view-state.test 头部披露「prefs-service.test 六处严格 toEqual」碰撞面——新增字段若触严格形状断言则受控更新登记（跑测显形后处理）。
- 并发写：enqueue 串行化既有纪律承载；渲染层乐观更新 + fire-and-forget（失败静默——下次挂载重拉）。
- id 生成：crypto.randomUUID 优先，防御回退 sf-时间戳随机串（file:// 安全上下文不确定性）。