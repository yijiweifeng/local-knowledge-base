# it2 设计 — 回顾与统计面（v0.32.0）

## §1 数据流（store.ts 零触碰红线）

- 回顾面：`notes`（既有 store 订阅）→ `buildRecallSets(notes, now, random)` 纯函数 → RecallDialog 组件本地 state（useState/useEffect——重开净态，clipDialog 表单态同族心智）；换一批 = 重调纯函数。
- 统计面：`selectedId` → notes.find → `computeReadingStats(body)` 纯函数 → StatusBar 条件渲染。
- 开合态：`lib/recall-dialog.ts` 模块级信号源（C-19 裁定承接——clip-dialog.ts 模板逐字承用，简化为单键 {open}：零任务锁零 prefill）。

## §2 新增模块

| 文件 | 职责 | 纪律 |
|---|---|---|
| `lib/recall.ts` | pickOnThisDay（月日字符串 slice 匹配 + 年<今年；降序）/ pickRandomSample（部分 Fisher-Yates + 排除集 + random 可注入 + clamp 防御——random-review.ts 口径承用）/ buildRecallSets / RANDOM_SAMPLE_SIZE=6 | 零 DOM 零 store 零 Date 解析笔记串（时区漂移零）；永不改动入参 |
| `lib/reading-stats.ts` | computeReadingStats(body) → {chars, minutes}；chars=非空白计数，minutes=chars==0?0:max(1,round(chars/400)) | 纯函数 |
| `lib/recall-dialog.ts` | 信号源七件套：get/subscribe/useSyncExternalStore/isRecallDialogOpen/open/close/tryClose | clip-dialog.ts 体例；无 busy（零异步面） |
| `components/RecallDialog.tsx` | 模态两段列表 + 换一批；行点击 selectNote+关框 | modal-mask/modal 家族（UnsavedChangesDialog 骨架）；零自建 Esc 监听（共享约定） |

## §3 接线清单（C-19 四处同步义务）

1. **shortcut-table.ts**：头注链 + 终态序表插位（noteKeyDialog 之后 lightbox 之前——工具对话框族段末）+ closeTopLayer 实现插位 + import。
2. **App.tsx**：lib import（overflow-menu 后）+ 组件 import（NoteKeyDialog 后）+ 订阅（noteKeyDialog 后）+ overlayOpen 名单第 23 项（isOverflowMenuOpen() 之后追加 `|| isRecallDialogOpen()`）+ 挂载（noteKeyDialog 挂载后、overflowMenu 前——工具对话框族段）。
3. **commands.ts** `recall.open`（动作表 46→47）：label「回顾面板」/ group 动作 / keywords 六枚 / run openRecallDialog()——与侧栏按钮同信号源（OQ9）；插入 view.randomReview 块后（回顾族相邻）。**Sidebar.tsx**「回顾」分区（待办与回收站之间）按钮同信号源。
4. **守护钉受控更新**：shortcuts.test :1128 标题链 += it2 22→23、:1145 注释+toBe(23)+成员断言 isRecallDialogOpen()；batch6 canary :144 期望串 22→23；bulk-pdf-plan :53/:56/:58 46→47 三点套；kbd-hints :91/:92/:99 46→47。

## §4 文案面（verbatim 登记）

「回顾面板」「当天在历史上」「随机回顾」「换一批」「没有往年今天的笔记。」「没有可随机抽取的笔记。」「暂无笔记可回顾。」「{n} 字 · 约 {m} 分钟阅读」；侧栏分区题「回顾」按钮「回顾面板」hint「往年今日重现 + 随机抽取旧笔记。」

## §5 落位

- StatusBar 字数位：左组 status-path 之后 spacer 之前（右组顺序钉零触——batch5 it10/batch7 钉面不涉）。
- CSS：global.css EOF 追加分区（recall-section/head/title/list/item/item-title/year——零裸 hex 全 token；DEF-1 注释平衡守恒）。侧栏复用既有 type-item/form-hint 族零新 CSS。
- 图标零新增（icon-paths 30 钉零触）。

## §6 测试设计（~17 例）

- recall.test：当天命中/同年排除/降序/入参零改动；排除集/无重复/count 截断/池不足全量/空池；固定种子确定性；random()=1 clamp；buildRecallSets 双显防。
- reading-stats.test：CJK 计数/空白排除/minutes 边界（0→0、1→1、400→1、600→2）/空 body。
- recall-dialog.test：开/关/tryClose 层语义/isOpen plain 读/快照引用稳定+通知计数/同值零通知/关框态零效。

## §7 风险与简化

- 无任务锁（零异步）——closeTopLayer 即关，先例 zero-lock 族（overflowMenu 同口径）。
- 键盘遍历/焦点管理不做（家族对话框先例零 role 声明——一致性优先；Backlog 登记）。
- 日期口径 = createdAt ISO 串 slice（本地月日由调用方 Date 格式化）——跨时区零漂移。