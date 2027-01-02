/**
 * C05 历史悬浮面板（批次 3 T02，设计 1.5.4）：.app-body 内右侧绝对定位悬浮层
 * （与大纲/链接面板同形态同 z-index 45 族；三面板互斥经 setViewerPanel）。
 * - 列表条目 = 时间（ts 本地化 MM-DD HH:mm:ss）+ 字节数（KB 一位小数）+ 来源徽标
 *   （自动/手动/批量/还原前，badge-* 家族新类全 token 消费）；
 * - 选中条目 → 只读预览：history:read 返回 body 以 markdown-body 风格 ReactMarkdown 渲染
 *   （面板内滚动区；零媒体加载口径同正文——img 渲染为空）；
 * - 「还原到此版本」→ window.confirm 明示影响 → history:restore（主进程侧安全快照 +
 *   mtime 乐观锁 + 正常保存链）→ statusMessage + selectNote 重载 + 历史列表重拉（本地态）；
 * - 「保存快照」按钮与 viewer-actions「快照」入口同动作（saveSnapshot；C110 起该入口
 *   图标走 Icon 组件 archive，原 U+1F4BE 字符形退役）；
 * - 面板打开时拉 history:list（本地 state 不入全局 store——瞬态 UI 态惯例）；
 *   失败静默显示空态 + 重试提示。
 * - C74 差异对照（0.16.0 批次 5 T09，设计 §1.4）：「与当前对比」/「收起对比」切换
 *   （预览区替代渲染——面板容器复用）；当前 body = store.notes 订阅（watcher 实时——
 *   编辑态期间 = 最近保存 body，UNCLEAR-4 登记）；条目切换 diffMode 复位（基线重算）；
 *   着色 --ok/--ok-ring + --danger/--danger-soft 复用（暗色覆盖已在——零新增 token）；
 *   零写零快照零新 IPC；「还原到此版本」confirm 流零回归；非模态 z-index 45 族不入
 *   overlayOpen 零层序改动；history-service 受保护零触碰。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { HistoryEntry } from '../../shared/types';
import { kb } from '../api/kb';
import { restoreFromHistory, run, saveSnapshot, useApp } from '../state/store';
import { buildDiffSummaryLine, DIFF_LEGEND_LINE, lineDiff } from '../lib/text-diff';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——版本还原确认模态化）
import { openConfirm } from '../lib/confirm-dialog';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 来源中文标签（文件名 source 编码 → 展示；设计 1.5.1 映射在渲染层） */
const SOURCE_LABEL: Record<HistoryEntry['source'], string> = {
  auto: '自动',
  manual: '手动',
  bulk: '批量',
  safety: '还原前'
};

/** 字节数 → KB 一位小数 */
function formatBytes(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/** ISO ts → 本地 MM-DD HH:mm:ss（解析失败回退原文） */
function formatTs(ts: string): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return ts;
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function HistoryPanel({ noteId }: { noteId: string }): JSX.Element {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [previewBody, setPreviewBody] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  // C74 差异视图开关（本地态——预览区切换语义；条目切换/面板重开复位基线重算）
  const [diffMode, setDiffMode] = useState(false);
  // 当前 body = store.notes 订阅（watcher 实时；保存态 body——编辑态期间 = 最近保存 UNCLEAR-4）
  const currentBody = useApp((s) => s.notes.find((n) => n.meta.id === noteId)?.body ?? '');
  // LCS 差异计算（useMemo 依赖快照 body/当前 body——条目切换天然重算）
  const diff = useMemo(() => {
    const prevLines = previewBody !== null ? previewBody.split('\n') : [];
    const nextLines = currentBody.split('\n');
    const rows = lineDiff(prevLines, nextLines);
    return {
      rows,
      added: rows.filter((r) => r.kind === 'add').length,
      removed: rows.filter((r) => r.kind === 'del').length
    };
  }, [previewBody, currentBody]);

  /** 拉取历史列表（面板打开与还原后重拉；失败静默空态 + 重试提示） */
  const reload = useCallback(async (): Promise<void> => {
    try {
      const list = await kb.historyList(noteId);
      setEntries(list);
      setLoadFailed(false);
    } catch {
      setEntries([]);
      setLoadFailed(true);
    }
  }, [noteId]);

  // 面板打开/切换笔记：重置选中与预览并拉取列表
  useEffect(() => {
    setSelectedFile(null);
    setPreviewBody(null);
    setPreviewFailed(false);
    setDiffMode(false); // C74：面板重开/切换笔记复位差异视图
    void reload();
  }, [reload]);

  /** 选中条目 → 只读预览（缺失/损坏落失败提示，不阻断面板） */
  const selectEntry = async (file: string): Promise<void> => {
    setSelectedFile(file);
    setPreviewFailed(false);
    setDiffMode(false); // C74：切换选中条目 → 差异基线随新快照重算（复位回预览现状）
    try {
      const body = await kb.historyRead(noteId, file);
      setPreviewBody(body);
    } catch {
      setPreviewBody(null);
      setPreviewFailed(true);
    }
  };

  /** 还原到此版本：确认框明示影响（条数外溢由主进程安全快照与乐观锁兜底）→ 还原 → 列表重拉 */
  const restore = async (entry: HistoryEntry): Promise<void> => {
    // CR-08 模态化（expert-team-27 it1）：文案零改动迁移（history-panel.test 文案钉原样保持）
    const ok = await openConfirm({
      title: '还原版本',
      message: `还原到 ${formatTs(entry.ts)} 版本？当前内容将被覆盖；还原前会自动保存当前版本为安全快照。`
    });
    if (!ok) return;
    void run(async () => {
      await restoreFromHistory(noteId, entry.file);
      setSelectedFile(null);
      setPreviewBody(null);
      await reload();
    });
  };

  const selectedEntry = entries.find((entry) => entry.file === selectedFile) ?? null;

  return (
    <aside className="history-panel">
      <div className="history-head">
        <span className="history-title">历史</span>
        <button className="btn btn-sm" title="手动保存当前版本快照" onClick={() => void run(saveSnapshot)}>
          保存快照
        </button>
      </div>
      <div className="history-list">
        {loadFailed && <div className="history-empty">历史加载失败，请关闭面板后重试</div>}
        {!loadFailed && entries.length === 0 && (
          /* ⑤ 历史面板空态（0.11.0 批次 4 C16，设计 1.7.2 文案定稿）；加载失败提示保持轻文本原样（设计 1.7.3）；
             C110 批 1 站点 B11：glyph = Icon history 24px 独立档（原 U+27F2 字符形退役；与动作行按钮同名两档两用） */
          <EmptyState className="history-empty" iconNode={<Icon name="history" size="lg" />} title="暂无快照" description="保存笔记时会自动生成快照，也可点击「快照」手动保存" />
        )}
        {entries.map((entry) => (
          // U01 承载面②（expert-team-23 iter-1 键盘语义）：div 本体三件套 role="button" + tabIndex={0} + onKeyDown——
          // 键盘激活 = 与 onClick 同 selectEntry(entry.file)（EARS ④ 等价面）；子元素全非交互 span（三 span 零嵌套面，
          // DESIGN §1.2 承载面②登记）；Space preventDefault 防页面滚动；焦点环 = :focus-visible 全局规则自动承载
          <div
            key={entry.file}
            className={`history-item${selectedFile === entry.file ? ' history-item-active' : ''}`}
            onClick={() => void selectEntry(entry.file)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                void selectEntry(entry.file);
              }
            }}
          >
            <span className="history-item-time">{formatTs(entry.ts)}</span>
            <span className={`badge badge-history-${entry.source}`}>{SOURCE_LABEL[entry.source]}</span>
            <span className="history-item-bytes">{formatBytes(entry.bytes)}</span>
          </div>
        ))}
      </div>
      {selectedEntry !== null && (
        <div className="history-preview-wrap">
          <div className="history-preview-head">
            <button className="btn btn-sm" onClick={() => void restore(selectedEntry)}>
              还原到此版本
            </button>
            {/* C74「与当前对比」/「收起对比」切换（「还原到此版本」相邻同族 .btn——文案切换定稿） */}
            <button
              className="btn btn-sm"
              disabled={previewBody === null || previewFailed}
              onClick={() => setDiffMode((prev) => !prev)}
            >
              {diffMode ? '收起对比' : '与当前对比'}
            </button>
          </div>
          <div className="history-preview markdown-body">
            {previewFailed && <div className="history-empty">快照内容加载失败</div>}
            {!previewFailed && previewBody !== null && diffMode && (
              /* C74 差异视图（替代 ReactMarkdown 预览——面板内滚动区既有容器复用）：
                 计数行 + 图例行定稿 + diff-add（绿系 --ok/--ok-ring）/diff-del（红系
                 --danger/--danger-soft）/同文原样——类名机器可区分分支归属 */
              <div className="history-diff">
                <div className="diff-summary">{buildDiffSummaryLine(diff.added, diff.removed)}</div>
                <div className="diff-legend">{DIFF_LEGEND_LINE}</div>
                <div className="diff-rows">
                  {diff.rows.map((row, index) =>
                    row.kind === 'add' ? (
                      <div key={`diff-${index}`} className="diff-row diff-add">+ {row.text}</div>
                    ) : row.kind === 'del' ? (
                      <div key={`diff-${index}`} className="diff-row diff-del">− {row.text}</div>
                    ) : (
                      <div key={`diff-${index}`} className="diff-row">{row.text}</div>
                    )
                  )}
                </div>
              </div>
            )}
            {!previewFailed && previewBody !== null && !diffMode && (
              // 零媒体加载口径同正文：快照预览不渲染图片（相对路径在面板上下文无意义）
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ img: () => null }}>
                {previewBody}
              </ReactMarkdown>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}