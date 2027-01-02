/**
 * C40 标签管理对话框（50 迭代计划批次 1 T08，设计 1.11.3）：模态（modal-mask + modal 家族）。
 * 标签列表（store.tags 全量 + 计数——useMemo 以 store.notes 内存计算含各标签篇数，零 IPC，D4）；
 * 选中源标签 → 模式切换「重命名…」（新标签名输入框，占位文案定稿「新标签名」）/「合并到…」
 * （目标标签下拉，排除源标签自身）；实时预览「将为 N 篇笔记更新标签。」（N = notes 含 source
 * 篇数内存计算，与 core 扫描口径一致；rename 转合并时预览如实披露影响篇数——OQ5）；
 * 【执行】→ kb.tagRename/tagMerge（running 锁定：禁用关闭与执行，Esc 不关——closeTopLayer
 * tagsManage 层经动作关闭保留锁定语义）→ 终态结果面板「更新完成：成功 N 篇 · 失败 M 篇」
 * + 失败原因逐条 → refreshNotes + refreshTags（watcher 亦触发，双保险实时一致）。
 * 校验（渲染层前置 + core 防御双层）：source/target 空或相同 → 提示不执行。
 *
 * 颜色能力触达（0.14.0 批次 3 C62，设计 1.5/D6）：标签行前色点（tag-color-dot 类族复用零新
 * CSS 主体）+ 行悬停「颜色」按钮（tag-color-btn 同族，title 定稿「颜色」——侧栏同款）→
 * openTagColorPicker(tag) + 行锚点 rect → TagColorPicker 组件零改动复用（store 驱动
 * tagColorPickerTag + 锚点 fixed 定位；含「无颜色」项）；设色/清除即写 prefs（setTagColor
 * 既有频道零新增）+ tagColors 切片实时刷新对话框内色点（useApp 订阅天然联动）。
 * 三件配套（D6 定夺）：Sidebar 挂载点 tagManageOpen 期间条件卸载（防双挂载双 backdrop）；
 * 本容器增类名 tag-manage-modal（局部提层 CSS backdrop 101 / picker 102——modal 100 族之上）；
 * closeTopLayer tagColorPicker 检查移至浮层组末（Esc 层序位移——shortcut-table D6；
 * 同开态先关色板之修正见下【修复】段与 shortcut-table tagManage 前置专检）。
 *
 * 【修复】对话框内色板点击冒泡关对话框（C62/D6 修复，rig kb-verify-i50b3 实探 P2）：
 * 色板原与 .modal 平级挂载于 mask 内——色块/「无颜色」click 沿原路径冒泡直达 mask onClick，
 * 设色成功但对话框同灭（管理会话丢失）。修复：色板挂载点包一层无样式点击阻断容器
 * （stopPropagation；零布局贡献——fixed 子树定位不受影响，0 尺寸 flex item 不改 mask 居中）；
 * mask 空白关框语义零回归；backdrop 路径无需阻断——mousedown 即关色板，节点移除后
 * 浏览器不再向 mask 派发 click（Chromium 活体实证）。Esc 同开态层序经 shortcut-table
 * tagManage 前置专检修正（先关色板留对话框——条件卸载保证同开色板必为本对话框副本）。
 */
import { useMemo, useState } from 'react';
import type { TagGovernResult } from '../../shared/types';
import { kb } from '../api/kb';
import { closeTagManageDialog, openTagColorPicker, refreshNotes, refreshTags, store, useApp } from '../state/store';
import { TagColorPicker } from './TagColorPicker';
import { DialogShell } from './DialogShell';

type GovernMode = 'rename' | 'merge';

export function TagManageDialog(): JSX.Element | null {
  const open = useApp((s) => s.tagManageOpen);
  const running = useApp((s) => s.tagGovernRunning);
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  /** 标签颜色（0.14.0 C62）：prefs tagColors 切片——行前色点与色点按钮状态（Sidebar C46 同源） */
  const tagColors = useApp((s) => s.tagColors);
  // 组件本地态（关闭即卸载重挂载——天然复位；任务锁走 store.tagGovernRunning）
  const [source, setSource] = useState<string | null>(null);
  const [mode, setMode] = useState<GovernMode | null>(null);
  const [newName, setNewName] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [result, setResult] = useState<TagGovernResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** 色板浮卡锚点 rect（组件局部会话态——Sidebar pickerAnchor 同族；开合状态走 store.tagColorPickerTag） */
  const [pickerAnchor, setPickerAnchor] = useState<DOMRect | null>(null);

  /** 各标签篇数（store.notes 内存计算零 IPC——D4 预览计数口径；含 tags 表外陈旧引用防御） */
  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const note of notes) {
      for (const tag of note.meta.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return map;
  }, [notes]);

  if (!open) return null;

  /** 预览 N = notes 含 source 篇数（与 core 扫描口径一致：活跃区全量、含 source 者） */
  const affectedCount = source === null ? 0 : notes.filter((n) => n.meta.tags.includes(source)).length;
  const target = mode === 'rename' ? newName.trim() : mergeTarget;
  // 校验（渲染层前置；core 防御双层）：空或相同 → 提示不执行
  const validationError =
    mode === null
      ? null
      : target.length === 0
        ? mode === 'rename'
          ? '新标签名不能为空'
          : '请选择目标标签'
        : target === source
          ? '新标签名不能与源标签相同'
          : null;
  const canExecute = source !== null && mode !== null && validationError === null && !running && result === null;

  /** 选源标签（切换即复位模式/目标/终态——执行中禁用） */
  const pickSource = (tag: string): void => {
    if (running) return;
    setSource(tag);
    setMode(null);
    setNewName('');
    setMergeTarget('');
    setResult(null);
    setError(null);
  };

  const pickMode = (next: GovernMode): void => {
    if (running) return;
    setMode(next);
    setError(null);
  };

  /** 执行治理：running 锁定 → kb.tagRename/tagMerge → 结果面板 + 双保险刷新 */
  const onExecute = async (): Promise<void> => {
    if (!canExecute || source === null || mode === null) return;
    store.set({ tagGovernRunning: true });
    setResult(null);
    setError(null);
    try {
      const payload = { source, target };
      const res = mode === 'rename' ? await kb.tagRename(payload) : await kb.tagMerge(payload);
      setResult(res);
      // 终态刷新（watcher 亦触发，双保险列表/侧栏/搜索实时一致——handleBulkProgress 终态刷新先例）
      await refreshNotes();
      await refreshTags();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      store.set({ tagGovernRunning: false });
    }
  };

  return (
    <DialogShell
      id="tag-manage-dialog"
      title="标签管理"
      maskClassName="modal-mask tag-manage-modal"
      onMaskClick={running ? undefined : closeTagManageDialog}
      maskChildren={
        <>
          {/* 色板浮卡（0.14.0 批次 3 C62，D6 三件配套之二）：TagColorPicker 组件零改动复用
              （store 驱动 tagColorPickerTag + 锚点 fixed 定位；含「无颜色」项）；挂载位在本容器内 →
              局部提层 CSS .tag-manage-modal .tag-color-backdrop/.tag-color-picker（101/102——modal 100 族之上）；
              Sidebar 挂载点 tagManageOpen 期间条件卸载（防双挂载双 backdrop）；
              Esc 同开态经 closeTopLayer tagManage 前置专检先关色板（提层 z102 视觉恒在 z100
              对话框之上——先关上层），第二次 Esc 关框（shortcut-table C62/D6 修复）；
              【修复】点击阻断容器（C62/D6 修复，rig 实探 P2）：色板原与 .modal 平级挂载于 mask 内，
              色块/「无颜色」click 冒泡直达 mask onClick 连对话框同灭——本层无样式容器阻断冒泡
              （零布局贡献：fixed 子树定位不变，0 尺寸 flex item 不改 mask 居中）；mask 空白关框
              语义零回归；backdrop 无需阻断——mousedown 即关色板，节点移除后浏览器不再向 mask
              派发 click（Chromium 实证） */}
          <div onClick={(e) => e.stopPropagation()}>
            <TagColorPicker anchor={pickerAnchor} />
          </div>
        </>
      }
    >
        <div className="modal-title">标签管理</div>

        {/* 标签列表（全量 + 计数；选中源标签高亮；0.14.0 C62：行前色点 + 行悬停「颜色」按钮
            ——tag-row/tag-color-dot/tag-color-btn 类族复用侧栏 C46 形态零新 CSS 主体） */}
        <div className="form-row">
          <label className="form-label">标签</label>
          {tags.length === 0 ? (
            <div className="form-hint">暂无标签</div>
          ) : (
            <div className="tag-manage-list">
              {tags.map((tag) => {
                const colorKey = tagColors[tag];
                return (
                  <span className="tag-row tag-manage-row" key={tag}>
                    <button
                      className={`btn btn-sm tag-manage-item${source === tag ? ' btn-primary' : ''}`}
                      disabled={running}
                      onClick={() => pickSource(tag)}
                    >
                      {/* 有色标签行前色点（≤8px 圆点、全 token；色点仅辅助非唯一信息通道——标签文本恒在） */}
                      {colorKey !== undefined && (
                        <span className={`tag-color-dot tag-color-${colorKey}`} aria-hidden="true" />
                      )}
                      {tag}（{tagCounts.get(tag) ?? 0} 篇）
                    </button>
                    {/* 行悬停「颜色」按钮（title 定稿「颜色」——侧栏同款）：点击开色板浮卡
                        （锚点 rect 供 TagColorPicker fixed 定位）；已着色者显当前色、未着色者显空心点 */}
                    <button
                      className="tag-color-btn"
                      title="颜色"
                      aria-label={`设置标签「${tag}」的颜色`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPickerAnchor(e.currentTarget.getBoundingClientRect());
                        openTagColorPicker(tag);
                      }}
                    >
                      {colorKey !== undefined ? (
                        <span className={`tag-color-dot tag-color-${colorKey}`} aria-hidden="true" />
                      ) : (
                        <span className="tag-color-dot tag-color-dot-empty" aria-hidden="true" />
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {source !== null && (
          <>
            {/* 模式切换（文案定稿：重命名… / 合并到…） */}
            <div className="form-row form-inline">
              <button
                className={`btn btn-sm${mode === 'rename' ? ' btn-primary' : ''}`}
                disabled={running}
                onClick={() => pickMode('rename')}
              >
                重命名…
              </button>
              <button
                className={`btn btn-sm${mode === 'merge' ? ' btn-primary' : ''}`}
                disabled={running}
                onClick={() => pickMode('merge')}
              >
                合并到…
              </button>
            </div>

            {mode === 'rename' && (
              <div className="form-row">
                <input
                  className="editor-input"
                  value={newName}
                  disabled={running}
                  onChange={(e) => { setNewName(e.target.value); setError(null); }}
                  placeholder="新标签名"
                />
              </div>
            )}

            {mode === 'merge' && (
              <div className="form-row">
                <select
                  className="editor-input"
                  value={mergeTarget}
                  disabled={running}
                  onChange={(e) => { setMergeTarget(e.target.value); setError(null); }}
                >
                  <option value="">选择目标标签…</option>
                  {/* 目标标签下拉排除源标签自身 */}
                  {tags.filter((t) => t !== source).map((tag) => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 实时预览（文案定稿「将为 N 篇笔记更新标签。」；rename 转合并时 N 如实披露影响篇数——OQ5） */}
            {mode !== null && validationError === null && (
              <div className="form-hint">将为 {affectedCount} 篇笔记更新标签。</div>
            )}
            {validationError !== null && <div className="form-hint form-hint-error">{validationError}</div>}
            {error !== null && <div className="form-hint form-hint-error">{error}</div>}
          </>
        )}

        {/* 终态结果面板（文案定稿「更新完成：成功 N 篇 · 失败 M 篇」+ 失败原因逐条） */}
        {result !== null && (
          <div className="tag-manage-result">
            <div className="form-hint">
              更新完成：成功 {result.successCount} 篇 · 失败 {result.failCount} 篇
            </div>
            {result.issues.length > 0 && (
              <ul className="tag-manage-issues">
                {result.issues.map((issue, index) => (
                  <li key={`${issue.id}-${index}`}>
                    {issue.title !== undefined ? `${issue.title}：` : ''}{issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button className="btn" disabled={running} onClick={closeTagManageDialog}>取消</button>
          <button className="btn btn-primary" disabled={!canExecute} onClick={() => void onExecute()}>
            {running ? '执行中…' : '执行'}
          </button>
        </div>
    </DialogShell>
  );
}