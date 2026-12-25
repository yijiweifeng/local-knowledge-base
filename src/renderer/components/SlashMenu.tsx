/**
 * 模板斜杠菜单浮层（0.18.0 批 2 iter-5 C108；DESIGN §5.1-§5.8——菜单类非模态浮层：编辑容器下挂
 * textarea 底缘附着零光标像素计算、面板族配方（link-panel 同配方 surface + 1px border + radius-lg
 * + shadow-lg）、z 45 阶梯、入场 kb-rise-sm-in base 档既有二选；纯展示面零 hooks——开合/过滤/高亮
 * 状态由 MarkdownEditor + lib/slash-menu 信号源承载）。
 *
 * 内容 = 内置组（BUILTIN_TEMPLATES 常量 + 组头「内置」+ BUILTIN_DESCRIPTIONS 单源摘要行）+
 * 自定义组（组头「我的模板」+ template:list 拉取缓存面 + customSummary 首非空行 40 字截断同口径）
 * + template-item 同族行（名称 + 摘要微行；鼠标点击行 = 选中 §5.1）。过滤产物由调用面经
 * filterSlashTemplates 注入（fuzzyRank 同口径——零独立输入框）。
 *
 * 五态文本面（DESIGN §5.4——双通道纪律全文本）：自定义组加载轻文本「正在加载模板…」/ 失败组内
 * 轻文本「自定义模板加载失败，请关闭后重试」（TemplateDialog.tsx:104 同文案同族）/ 过滤无匹配
 * 「无匹配模板」（:92/:107 同文案；搜索态非库空态语义区分 :105-107 口径）/ 自定义组库空
 * 「暂无自定义模板」（:112 词族轻文本化——菜单紧凑档零 EmptyState 零图标 §5.5）；内置 3 套恒在
 * → 零全空态（登记不可达）。
 *
 * a11y（DESIGN §5.6）：容器 role=listbox + aria-label「插入模板」+ option 行 aria-selected +
 * id 锚（MarkdownEditor textarea aria-activedescendant 指向高亮项——增强通道）；行文本 = 可访问名
 * （名称 + 摘要微行读出）。键盘全路径（ArrowUp/Down + Enter + Esc）由 MarkdownEditor keydown
 * 状态机（lib/slash-menu reduceSlashMenuKeydown）+ 全局注册表 slashMenu 层承载——本组件零监听。
 *
 * 摘要词族单源登记（批 3 iter-3g 治理搭载 4a——system-design §6.4）：BUILTIN_DESCRIPTIONS/
 * customSummary = lib/templates.ts 单源（模板域语义归属——前 TemplateDialog 逐模块副本与本文件
 * 副本俱退役，import 改址零行为变化；FENCE_RE 同口径副本先例族登记为本轮范围外）。Icon 零使用
 * （§5.5——模板行文本形态 TemplateDialog 零图标先例同族）。
 */
import type { TemplateDef } from '../lib/templates';
import { BUILTIN_DESCRIPTIONS, customSummary } from '../lib/templates';

/** 斜杠菜单浮层 props（过滤产物 + 五态 + 高亮索引 + 选中回调——全注入零内部状态） */
export interface SlashMenuProps {
  /** 内置组过滤产物（filterSlashTemplates 输出——原序/层级序由 fuzzyRank 承载） */
  builtin: TemplateDef[];
  /** 自定义组过滤产物（template:list 拉取缓存面） */
  custom: Array<{ name: string; body: string }>;
  /** 自定义组加载中（轻文本「正在加载模板…」） */
  loading: boolean;
  /** 自定义组加载失败（组内轻文本 + 内置组照常） */
  failed: boolean;
  /** 当前过滤词（「/」后键入累积——组内搜索态/库空态语义区分判定面） */
  filter: string;
  /** roving 高亮索引（展平序：内置组先/自定义组后——与渲染序同源） */
  highlightIndex: number;
  /** 选中回调（鼠标点击行 = 选中；键盘选中由调用面状态机执行同回调） */
  onSelect: (template: { name: string; body: string }) => void;
}

export function SlashMenu({ builtin, custom, loading, failed, filter, highlightIndex, onSelect }: SlashMenuProps): JSX.Element {
  const flatCount = builtin.length + custom.length;
  // 展平序游标（内置组先/自定义组后——分组序 TemplateDialog 同源；aria-activedescendant 锚同号）
  let cursor = -1;
  const renderRow = (template: { name: string; body: string }, summary: string, groupKey: string): JSX.Element => {
    cursor += 1;
    const index = cursor;
    const active = index === highlightIndex;
    return (
      <div
        key={`${groupKey}-${template.name}`}
        id={`slash-menu-option-${index}`}
        role="option"
        aria-selected={active}
        className={active ? 'template-item slash-menu-item-active' : 'template-item'}
        onClick={() => { onSelect(template); }}
      >
        <span className="template-item-name">{template.name}</span>
        <span className="template-item-summary">{summary}</span>
      </div>
    );
  };
  return (
    <div className="slash-menu" role="listbox" aria-label="插入模板">
      {flatCount === 0 && !loading && !failed && <div className="bulk-progress-text">无匹配模板</div>}
      {builtin.length > 0 && (
        <>
          <div className="slash-menu-group">内置</div>
          {builtin.map((t) => renderRow(t, BUILTIN_DESCRIPTIONS[t.name] ?? '内置模板', 'builtin'))}
        </>
      )}
      <div className="slash-menu-group">我的模板</div>
      {loading && <div className="bulk-progress-text">正在加载模板…</div>}
      {failed && <div className="form-hint form-hint-error">自定义模板加载失败，请关闭后重试</div>}
      {!loading && !failed && custom.length === 0 && (
        /* 搜索态/库空态语义区分（TemplateDialog.tsx:105-107 口径——过滤无匹配非库空态） */
        filter.trim().length > 0
          ? <div className="bulk-progress-text">无匹配模板</div>
          : <div className="bulk-progress-text">暂无自定义模板</div>
      )}
      {custom.map((t) => renderRow(t, customSummary(t.body), 'custom'))}
    </div>
  );
}