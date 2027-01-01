/**
 * 快捷键帮助面板（C23，v0.8.0 批次 1）：模态浮层，内容 = 注册表命令清单按分类分组（组内按注册序）。
 * 关闭 = 遮罩点击 / 关闭按钮 / 全局 Esc（注册表分层处理器）；本组件不添加 window 级 Esc 监听（共享约定）。
 * 样式复用既有 modal/form/tag-chip/status-spacer 类（T02 不新增 CSS；.shortcut-help 细化样式随 T03 落地）。
 */
import { formatCombo, type ShortcutCategory, type ShortcutDef } from '../lib/shortcuts';
import { shortcutRegistry } from '../lib/shortcut-table';
import { store } from '../state/store';
import { DialogShell } from './DialogShell';

/** 平台判定（与 SearchBar 同口径：⌘ / Ctrl 等符号按平台显示） */
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgent);

/** 帮助面板分组显示序（设计 1.5.7） */
const CATEGORY_ORDER: readonly ShortcutCategory[] = ['导航', '编辑', '面板', '其他'];

export function ShortcutHelpDialog(): JSX.Element {
  const defs: readonly ShortcutDef[] = shortcutRegistry.list();
  const close = (): void => {
    store.set({ shortcutHelpOpen: false });
  };
  const groups = CATEGORY_ORDER.map(
    (category) => [category, defs.filter((d) => d.category === category)] as const
  ).filter(([, list]) => list.length > 0);

  return (
    <DialogShell id="shortcut-help" title="快捷键" maskClassName="modal-mask shortcut-help" onMaskClick={close}>
        <div className="modal-title">快捷键</div>
        {groups.map(([category, list]) => (
          <div className="form-row" key={category}>
            <div className="form-label">{category}</div>
            {list.map((d) => (
              <div className="form-inline" key={d.id}>
                <span>{d.label}</span>
                <span className="status-spacer" />
                {/* R12 迁移（0.21.0 expert-team-21 iter-1 C122——DESIGN §2.3③ 单点）：tag-chip →
                    kbd.kbd 键帽语义元素升级（SearchBar kbd 先例同谱——屏幕阅读器键位记号语义
                    通道）；formatCombo 文本零改动；tag-chip 类零删（标签面 ItemList :379 /
                    global.css :1048 零触）；同键同语言 = 同键位记号跨 palette 徽章与帮助表面
                    同视觉（.kbd 类族三处一致性锚） */}
                <kbd className="kbd">{formatCombo(d.keys, IS_MAC)}</kbd>
              </div>
            ))}
          </div>
        ))}
        {/* 语法说明静态行（0.14.0 批次 3 C54/C53，设计 1.9.2/1.10——T06/T07 先后落位同区）：
            面板内容 = 注册表清单无自由文案区先例，底部追加静态 form-hint 行（登记 §1.1-㉓）；
            文案定稿逐字（PRD C53 P0 UI 口径 + C54 P1） */}
        <div className="form-row">
          <div className="form-hint">搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。（短语可含空格。）</div>
          <div className="form-hint">搜索支持排除语法：词前加 - 排除含该词的结果；-tag:标签名 排除含该标签的笔记。</div>
          <div className="form-hint">搜索支持任务操作符：task:关键词 找含该任务的笔记，task-todo: 仅未完成，task-done: 仅已完成。</div>
          <div className="form-hint">文内搜索支持正则（.* 按钮）与大小写敏感（Aa 按钮）。</div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-primary" onClick={close}>关闭</button>
        </div>
    </DialogShell>
  );
}