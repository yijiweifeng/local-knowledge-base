/**
 * 属性分区（0.17.0 批次 1 C83；DESIGN §3 阅读区 · 属性分区 / 提示词 3）：
 * 阅读区内嵌折叠分区（非悬浮面板非模态——§3.1 形态裁定四点理由），§3.2 纵向落位
 * viewer-summary（C92 节——尚未建成，现处链接区之后）viewer-body 之前。键值行编辑
 * （键输入 + 值输入 + 行删除 hover/焦点渐进披露——搜索历史单删先例配方）；保存走
 * 既有 note:update 通道全量提交（§3.3 面板内编辑态即全量——mtime 乐观锁 + CONFLICT
 * 既有族披露；坑 #1「写成功后 best-effort 重读基准」由保存时 fresh 读取天然承载）。
 * 双层校验（§3.4）：行级前端预检（lib/attribute-rows 共享同源常量）+ 主进程白名单
 * 终校（VALIDATION 信封近场披露，不写半态）。会话态不落盘（§3.1 组件本地 state 档——
 * store.ts 零触碰）；开合信号 lib/attributes-toggle（命令面板双入口同源）。
 * a11y（§3.6）：列头行 + 行级 aria-label 双通道（可见 label 红线——placeholder 不作
 * 唯一 label）；Tab 序 = 原生输入族序；Esc 不登记（内嵌分区非浮层——关闭路径 = 按钮
 * 再点 / 取消）。token：editor-input/btn/btn-sm/form-hint/form-hint-error/组头弱化四
 * token/激活浅染族全既有（global.css 属性分区只增不改），零新色值。
 */
import { useEffect, useRef, useState } from 'react';
import { kb, KbError } from '../api/kb';
import { store } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import type { Note } from '../../shared/types';
import { CUSTOM_ATTR_MAX_COUNT } from '../../shared/constants';
import {
  customToRows,
  rowsToCustom,
  validateAttrKey,
  validateAttrValue,
  type AttributeRow
} from '../lib/attribute-rows';

interface NoteAttributesSectionProps {
  /** 当前笔记（meta.custom = 分区初始化值；meta.id = 行态重初始化锚点） */
  note: Note;
  /** 取消/关闭回调（§3.6 关闭路径登记：动作行按钮再点同路；取消 = 分区级统一还原后关闭） */
  onClose: () => void;
}

export function NoteAttributesSection({ note, onClose }: NoteAttributesSectionProps): JSX.Element {
  const noteId = note.meta.id;
  const [rows, setRows] = useState<AttributeRow[]>(() => customToRows(note.meta.custom));
  /** 任务锁（§3.2 底部动作执行中禁用） */
  const [saving, setSaving] = useState(false);
  /** 行级错误披露开关：保存尝试时置位，此后随行编辑实时重推导（近场即时反馈） */
  const [showRowErrors, setShowRowErrors] = useState(false);
  /** 分区级错误（VALIDATION/CONFLICT 信封近场披露——§3.4 错误态） */
  const [sectionError, setSectionError] = useState<string | null>(null);
  /** 新行键输入聚焦落位（添加即编辑零摩擦——§3.3） */
  const [focusRowKey, setFocusRowKey] = useState<number | null>(null);
  const keyInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // 笔记切换 → 行态自该笔记 custom 重初始化（id 锚点依赖——watcher 刷新不携未保存编辑：
  // §3.3 键/值输入为即时本地态纪律；同 id 下 custom 引用变化不触发重初始化）
  useEffect(() => {
    setRows(customToRows(note.meta.custom));
    setShowRowErrors(false);
    setSectionError(null);
  }, [noteId]);

  // 新行键输入自动聚焦（添加即编辑——§3.3；rows 更新后 ref 落位）
  useEffect(() => {
    if (focusRowKey === null) return;
    keyInputRefs.current[focusRowKey]?.focus();
    setFocusRowKey(null);
  }, [focusRowKey, rows]);

  const addRow = (): void => {
    if (rows.length >= CUSTOM_ATTR_MAX_COUNT) return;
    setRows([...rows, { key: '', value: '' }]);
    setFocusRowKey(rows.length);
    setSectionError(null);
  };

  const updateRow = (index: number, patch: Partial<AttributeRow>): void => {
    setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    setSectionError(null);
  };

  const removeRow = (index: number): void => {
    setRows(rows.filter((_, i) => i !== index));
    setSectionError(null);
  };

  /** 行级错误推导（showRowErrors 时渲染——每行首错优先：键名四则在前、值规则在后） */
  const rowError = (index: number): string | null => {
    const keyError = validateAttrKey(rows[index].key, rows, index);
    if (keyError !== null) return keyError;
    return validateAttrValue(rows[index].value);
  };

  const save = async (): Promise<void> => {
    if (saving) return;
    setShowRowErrors(true);
    setSectionError(null);
    // 双层第一闸：行级前端预检（全行通过方可提交——不写半态前端侧）
    for (let i = 0; i < rows.length; i += 1) {
      if (rowError(i) !== null) return;
    }
    setSaving(true);
    try {
      // 乐观锁基准 = 保存时 fresh 读取（坑 #1 基准重读纪律天然承载——CONFLICT 窗 = 读写间隔）
      const { note: fresh, mtimeMs } = await kb.readNote(noteId);
      const result = await kb.updateNote(
        noteId,
        { ...fresh, meta: { ...fresh.meta, custom: rowsToCustom(rows) } },
        mtimeMs
      );
      // 写后面板态：行以提交结果重初始化（result.meta.custom = 全量提交 custom——整对象替换语义）
      setRows(customToRows(result.meta.custom));
      setShowRowErrors(false);
      store.set({ statusMessage: { kind: 'info', text: '属性已保存' } });
    } catch (err) {
      if (err instanceof KbError && err.code === 'VALIDATION') {
        // §3.4 错误态近场披露（发生了什么 + 为什么；怎么修 = 行级错误文本与类型提示已在位）
        setSectionError(`保存失败：${err.message}，请修正后重试`);
      } else if (err instanceof KbError && err.code === 'CONFLICT') {
        setSectionError('保存失败：笔记已被其他进程修改，请重试');
      } else {
        store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      }
    } finally {
      setSaving(false);
    }
  };

  /** 取消 = 分区级统一还原（§3.3 不做行级脏态单独披露）后关闭（§3.6 关闭路径） */
  const cancel = (): void => {
    setRows(customToRows(note.meta.custom));
    setShowRowErrors(false);
    setSectionError(null);
    onClose();
  };

  const count = rows.length;
  /** 真空态判定（§3.4：笔记无自定义属性且分区打开 → EmptyState 引导；磁盘口径——
   *  行删空但磁盘仍有属性 = 清空路径，保持键值行形态使保存可达） */
  const diskEmpty = note.meta.custom === undefined || Object.keys(note.meta.custom).length === 0;

  if (count === 0 && diskEmpty) {
    return (
      <section className="note-attributes" aria-label="笔记自定义属性">
        <EmptyState
          className="note-attributes-empty"
          iconNode={<Icon name="sliders-horizontal" size="lg" />}
          title="暂无自定义属性"
          description="自定义属性会写入笔记头部（front-matter），键序稳定"
          actions={
            <button type="button" className="btn btn-sm" onClick={addRow}>
              添加属性
            </button>
          }
        />
      </section>
    );
  }

  return (
    <section className="note-attributes" aria-label="笔记自定义属性">
      <div className="note-attributes-header">
        <span className="note-attributes-title">
          属性{count > 0 ? `（${count}）` : ''}
        </span>
        <button
          type="button"
          className="btn btn-sm"
          disabled={saving || count >= CUSTOM_ATTR_MAX_COUNT}
          title={count >= CUSTOM_ATTR_MAX_COUNT ? `单篇上限 ${CUSTOM_ATTR_MAX_COUNT} 个自定义属性` : undefined}
          onClick={addRow}
        >
          添加属性
        </button>
      </div>
      {/* 列头行（micro 弱化——列语义；行级 aria-label 双通道之可见列签，§3.6） */}
      <div className="attr-columns">
        <span className="attr-col-key">属性名</span>
        <span className="attr-col-value">属性值</span>
      </div>
      {rows.map((row, index) => {
        const error = showRowErrors ? rowError(index) : null;
        return (
          <div className="attr-row" key={index}>
            <div className="attr-row-fields">
              <input
                ref={(el) => { keyInputRefs.current[index] = el; }}
                type="text"
                className="editor-input attr-key-input"
                value={row.key}
                aria-label={`第 ${index + 1} 行属性名`}
                disabled={saving}
                onChange={(e) => updateRow(index, { key: e.target.value })}
              />
              <input
                type="text"
                className="editor-input attr-value-input"
                value={row.value}
                aria-label={`第 ${index + 1} 行属性值`}
                title={row.value}
                disabled={saving}
                onChange={(e) => updateRow(index, { value: e.target.value })}
              />
              {/* 行删除（hover/行内焦点渐进披露——CSS visibility 占位零抖动；文本按钮多数先例） */}
              <button
                type="button"
                className="btn btn-sm attr-row-delete"
                aria-label={`删除第 ${index + 1} 行属性`}
                disabled={saving}
                onClick={() => removeRow(index)}
              >
                删除
              </button>
            </div>
            {error !== null && (
              <div className="form-hint form-hint-error">{error}</div>
            )}
          </div>
        );
      })}
      {/* 类型提示（§3.2 分区尾一行说明——识别规则诚实披露） */}
      <div className="form-hint note-attributes-hint">值支持文本、数字与布尔（自动识别）；键名不可重复。</div>
      {sectionError !== null && (
        <div className="form-hint form-hint-error">{sectionError}</div>
      )}
      <div className="note-attributes-actions">
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>保存</button>
        <button type="button" className="btn" disabled={saving} onClick={cancel}>取消</button>
      </div>
      {/* 脚注披露（§3.6 定稿文案——本地元数据口径三件事） */}
      <div className="form-hint note-attributes-footnote">自定义属性为本地元数据：不参与检索、不随思源同步推送；思源拉取覆盖时保留。</div>
    </section>
  );
}