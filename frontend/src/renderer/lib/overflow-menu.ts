/**
 * U03 溢出菜单——开合态/分组描述符/锚定模块级信号源（0.24.0 expert-team-22 iter-3；DESIGN
 * §3.4/§3.5 Path A 模态受控终裁承载——C-19 模块级信号源纪律：note-key-dialog.ts 状态直持 +
 * tryClose 层消费 + useSyncExternalStore 消费面模板承用 + related-panel.ts/slash-menu.ts
 * 关闭通道注册即开态族；overlayOpen 名单第 22 项 isOverflowMenuOpen() keydown 时刻 plain
 * 读取零订阅——isNoteKeyDialogOpen 同款消费面）。
 *
 * 职责边界（store.ts 零触碰红线延续——C83/C88/C95/C96/C106/C109 先例同族）：
 * - open/groups/anchor 三键状态直持：分组描述符 = ViewerEditor 施工面打开时刻注入（溢出项 =
 *   既有动作闭包注入零动作逻辑迁移——contract-design §3.2 run 面）；锚定 = 「更多」钮视口
 *   坐标（组件 fixed 定位承载面——DOM 尾挂载物理后果施工侧裁定，偏差登记 ITERATION-NOTES）；
 * - 零任务锁（OverflowMenu 零写面——hitsPreview/slashMenu 同口径 Esc 即关；DESIGN §3.4
 *   contract-design §3.4 advisory 零遮罩零锁定面承用）；
 * - 组件面（OverflowMenu.tsx 纯展示）零开合态自建零键盘监听——开合态/分组描述符/锚定全读
 *   本信号源；「更多」钮 toggle/项 run+close 编排 = ViewerEditor 施工面承载。
 *
 * 层序登记（DESIGN §3.5 四处同步义务——C106 信号源同族同类第四实例）：①shortcut-table.ts
 * 头注 + 序表注释登记；②closeTopLayer 实现插位承载（浮层组末——selectionAi 之后、焦点模式
 * 之前，菜单类瞬态面同族段）；③App.tsx overlayOpen 名单增项（isOverflowMenuOpen() 一枚——
 * 本文件消费面）；④shortcuts.test :1145 计数钉受控更新 22 + :1128 标题链登记（同轮原子——
 * 期望值溯源 spec §5 契约面「21→22 受控（唯一增量=U03 溢出容器）」反作弊禁④纪律）。
 *
 * 焦点回还通道（DESIGN §3.4 a11y 最小面——aiPanel/relatedPanel 先例同族 ViewerEditor.tsx
 * :485/:506）：onRequestOverflowMenuClose 单槽位注册即开态（related-panel.ts:44-49 同形——
 * ViewerEditor 仅菜单打开期间注册，关闭/卸载自动退订同 listener 判定防误清）；
 * closeOverflowMenu 全部关闭路径（Esc/项点击/click-outside/「更多」钮 toggle）统一触发——
 * 焦点回还「更多」钮。
 *
 * 纯模块零 DOM 零 IPC 零落盘（related-panel.ts:15 同口径——anchor.el = 调用方注入数据面
 * 只读 contains 判定，零查询零挂载零事件安装；document 监听唯一一枚由组件生命周期安装——
 * 共享约定 App.tsx:249 不违）。
 */
import { useSyncExternalStore } from 'react';
import type { IconName } from '../components/Icon';

/** 溢出菜单项（ViewerEditor 侧原动作闭包注入——title 词族 verbatim 零改动，spec §5；
 *  contract-design §3.2 契约承用——id/label/title/icon/run 五键） */
export interface OverflowMenuItem {
  /** 稳定键（canary 锚点面 + React key——contract-design §3.2） */
  id: string;
  /** 按钮文案 verbatim（原动作行按钮文字面——分组只动排布不动文案，spec §5 词族面） */
  label: string;
  /** hover 披露 verbatim（原 title 属性逐字——spec §5 title 词族面；原钮零 title 者 = label
   *  复现零虚构裁定登记，ViewerEditor 描述符构建面承载） */
  title: string;
  /** 图标面（IconName 白名单 30 名零新增——原按钮图标 JSX 迁移承载；属性/导出 PDF 等纯文本
   *  钮缺省 = undefined；「更多」钮纯文本裁定独立面 DESIGN §3.4 图标零消耗登记） */
  icon?: IconName;
  /** 动作闭包（ViewerEditor 侧原闭包——零动作逻辑迁移，五条件渲染矩阵零触碰
   *  contract-design §3.2 run 面） */
  run: () => void;
}

/** 溢出菜单组（三段分组承载——面板组/动作组组头面；单组退化面零组头 contract-design §3.2
 *  ——互斥组语义面板组非空恒成立零退化面可达，登记 ITERATION-NOTES） */
export interface OverflowMenuGroup {
  /** 组头微标签（「面板」/「操作」——DESIGN §3.4 组头文案终稿；palette-group-title 词族） */
  title: string;
  items: ReadonlyArray<OverflowMenuItem>;
}

/** 锚定面（「更多」钮视口坐标——组件 fixed 定位承载；DESIGN §3.4 relative 容器形态与
 *  App 挂载区尾 DOM 尾挂载物理不相容施工侧裁定：fixed + 锚 rect 坐标，裁切面核验 =
 *  .viewer overflow-y auto 在位 fixed 零裁切，偏差登记 ITERATION-NOTES） */
export interface OverflowMenuAnchor {
  /** 锚定元素（「更多」钮——click-outside 锚钮豁免判定面组件消费） */
  el: HTMLElement;
  /** 按钮视口底边（getBoundingClientRect——top calc(100% + space-2xs) 同口径） */
  bottom: number;
  /** 按钮视口右缘（getBoundingClientRect——right 偏移承载面） */
  right: number;
}

/** 溢出菜单状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求；
 *  note-key-dialog.ts:31 同口径） */
export interface OverflowMenuState {
  /** 开合态（App.tsx 挂载条件 + ViewerEditor「更多」钮浅染/aria-expanded 判定 + overlayOpen
   *  名单消费——三面同源零漂移） */
  open: boolean;
  /** 分组描述符（ViewerEditor 施工面打开时刻注入；关闭 = INITIAL 空集） */
  groups: ReadonlyArray<OverflowMenuGroup>;
  /** 锚定（「更多」钮视口坐标；null = 无锚面（关闭态）——组件 fixed 定位消费） */
  anchor: OverflowMenuAnchor | null;
}

const INITIAL_STATE: OverflowMenuState = { open: false, groups: [], anchor: null };

let current: OverflowMenuState = INITIAL_STATE;
const listeners = new Set<() => void>();

/** Esc 关闭通道监听（单槽位：ViewerEditor 仅菜单打开期间注册——注册即开态；
 *  related-panel.ts:24-25 同形） */
let closeListener: (() => void) | null = null;

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（clip-dialog/selection-ai 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: OverflowMenuState): void {
  if (
    current.open === next.open &&
    current.groups === next.groups &&
    current.anchor === next.anchor
  ) {
    return;
  }
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换；OverflowMenu
 *  组件零参挂载面 plain read 同款消费——getOverflowMenuState 非 hook） */
export function getOverflowMenuState(): OverflowMenuState {
  return current;
}

/** 订阅（App.tsx 挂载条件/ViewerEditor「更多」钮判定面共用——组件卸载自动退订零泄漏） */
export function subscribeOverflowMenu(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + ViewerEditor moreBtnRef 浅染/aria-expanded——
 *  useSyncExternalStore 模板 note-key-dialog.ts:82 同形） */
export function useOverflowMenuState(): OverflowMenuState {
  return useSyncExternalStore(subscribeOverflowMenu, getOverflowMenuState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅；
 *  isNoteKeyDialogOpen/isClipDialogOpen 同款） */
export function isOverflowMenuOpen(): boolean {
  return current.open;
}

/** 打开溢出菜单（ViewerEditor「更多」钮 toggle 施工面——分组描述符 + 锚定视口坐标注入；
 *  已开重复打开 = 描述符替换零关闭闪烁面（挂载条件恒真零卸载）） */
export function openOverflowMenu(groups: ReadonlyArray<OverflowMenuGroup>, anchor: OverflowMenuAnchor): void {
  setState({ open: true, groups, anchor });
}

/** 关闭溢出菜单（Esc/项点击/click-outside/「更多」钮 toggle 四通道共用路径；已关早退零
 *  通知——note-key-dialog.ts:101 同纪律；closeListener 触发 = 焦点回还通道全路径统一
 *  accompanies——contract-design §3.4「关闭时焦点回还」面） */
export function closeOverflowMenu(): void {
  if (!current.open) return;
  setState(INITIAL_STATE);
  if (closeListener !== null) closeListener();
}

/** 注册 Esc 关闭通道（ViewerEditor 仅菜单打开期间注册——注册即开态；返回退订函数——
 *  同 listener 判定防误清；related-panel.ts:43-49 同形） */
export function onRequestOverflowMenuClose(listener: () => void): () => void {
  closeListener = listener;
  return () => {
    if (closeListener === listener) closeListener = null;
  };
}

/** closeTopLayer 尝试关闭溢出菜单：true = 曾打开且已请求关闭（序层消费）；false = 未打开
 *  （序表续下）——related-panel.ts:51 签名注释同构逐字（contract-design §2.2 ④ 同族签名） */
export function tryCloseOverflowMenu(): boolean {
  if (!current.open) return false;
  closeOverflowMenu();
  return true;
}