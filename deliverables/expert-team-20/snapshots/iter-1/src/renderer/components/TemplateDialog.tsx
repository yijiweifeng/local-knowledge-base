/**
 * C04 模板选择对话框（批次 3 T03，设计 1.6.3）：模态浮层（modal-mask + --layout-modal-width
 * 480px 家族；mask 点击关闭与 TagBatchDialog 先例同款）。
 * - 分组「内置」（代码常量 BUILTIN_TEMPLATES，摘要行 = 常量描述文案）/
 *   「我的模板（.kbmeta/templates/）」（打开时拉 template:list，摘要行 = 正文首个非空行）；
 * - P1 关键字过滤复用 fuzzy.ts（fuzzyRank 空查询保持输入序）；
 * - 选定 → createNoteFromTemplate（标题=模板名、占位符替换、光标落位、关对话框）；
 * - store 布尔 templateDialogOpen 入 overlayOpen 口径与 Esc 层序（tagDialog 之后插入，设计 §8）。
 */
import { useEffect, useMemo, useState } from 'react';
import type { TemplateEntry } from '../../shared/ipc';
import { kb } from '../api/kb';
import { createNoteFromTemplate, run, store } from '../state/store';
import { BUILTIN_TEMPLATES } from '../lib/templates';
import { fuzzyRank } from '../lib/fuzzy';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 内置模板摘要描述（常量文案；TemplateDef 接口保持 { name, body } 设计原样，描述独立登记） */
const BUILTIN_DESCRIPTIONS: Record<string, string> = {
  会议纪要: '日期 / 参会人 / 议题结论 / 行动项结构化记录',
  周报: '本周完成、问题风险与下周计划',
  读书笔记: '核心观点、摘录与思考'
};

/** 自定义模板摘要：正文首个非空行（截断展示） */
function customSummary(body: string): string {
  const line = body.split('\n').map((l) => l.trim()).find((l) => l.length > 0) ?? '';
  const chars = Array.from(line);
  return chars.length > 40 ? `${chars.slice(0, 40).join('')}…` : line;
}

export function TemplateDialog(): JSX.Element {
  const [customTemplates, setCustomTemplates] = useState<TemplateEntry[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [query, setQuery] = useState('');

  // 打开时拉取自定义模板列表（失败静默空态 + 提示；内置为代码常量不依赖 IPC）
  useEffect(() => {
    let cancelled = false;
    kb.templateList()
      .then((list) => {
        if (!cancelled) {
          setCustomTemplates(list);
          setLoadFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCustomTemplates([]);
          setLoadFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** P1 关键字过滤（fuzzyRank：空查询保持输入序不截断；limit 足够大不截断模板量级） */
  const builtinMatches = useMemo(
    () => fuzzyRank(query, BUILTIN_TEMPLATES.map((t) => ({ text: t.name, value: t })), 50),
    [query]
  );
  const customMatches = useMemo(
    () => fuzzyRank(query, customTemplates.map((t) => ({ text: t.name, value: t })), 50),
    [query, customTemplates]
  );

  const close = (): void => {
    store.set({ templateDialogOpen: false });
  };

  const pick = (name: string, body: string): void => {
    void run(async () => {
      await createNoteFromTemplate({ name, body });
    });
  };

  return (
    <div className="modal-mask" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">从模板新建</div>
        <input
          className="search-input template-filter-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="过滤模板（名称模糊匹配）…"
          autoFocus
        />
        <div className="form-row">
          <label className="form-label">内置</label>
          {builtinMatches.length === 0 && <div className="bulk-progress-text">无匹配模板</div>}
          <div className="template-list">
            {builtinMatches.map(({ item }) => (
              <div key={`builtin-${item.name}`} className="template-item" onClick={() => pick(item.name, item.body)}>
                <span className="template-item-name">{item.name}</span>
                <span className="template-item-summary">{BUILTIN_DESCRIPTIONS[item.name] ?? '内置模板'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="form-row">
          <label className="form-label">我的模板（.kbmeta/templates/）</label>
          {loadFailed && <div className="form-hint form-hint-error">自定义模板加载失败，请关闭后重试</div>}
          {!loadFailed && customMatches.length === 0 && (
            query.trim().length > 0
              ? <div className="bulk-progress-text">无匹配模板</div>
              : (
                /* ⑥ 自定义模板空态（0.11.0 批次 4 C16，设计 1.7.2 文案定稿）；
                   过滤无匹配为搜索态非库空态——保持既有轻文本（设计 1.7.3 语义区分口径）；
                   C110 批 1 站点 B6：glyph = Icon clipboard-list 24px 独立档（原 U+1F4CB 字符形退役） */
                <EmptyState iconNode={<Icon name="clipboard-list" size="lg" />} title="暂无自定义模板" description="「保存为模板」动作可将当前笔记存入 .kbmeta/templates/" />
              )
          )}
          <div className="template-list">
            {customMatches.map(({ item }) => (
              <div key={`custom-${item.name}`} className="template-item" onClick={() => pick(item.name, item.body)}>
                <span className="template-item-name">{item.name}</span>
                <span className="template-item-summary">{customSummary(item.body)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn" onClick={close}>
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}