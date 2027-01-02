/**
 * C109 网页剪藏对话框（0.19.0 批 3 iter-4；DESIGN 提示词 4 定稿面——模态三段
 * URL 输入+预览+保存 system-design §4.6/spec L157）。
 *
 * 形态：modal-mask + modal modal-wide 620px 既有类（SettingsDialog.tsx:403 先例）；
 * 结构五区（modal-title「网页剪藏」/ URL 行 form-label「网页地址」+ editor-input +
 * [抓取] btn（Enter 同效；URL 格式校验近场「地址格式无效」——http/https 白名单）/
 * 披露行 form-hint「抓取将访问目标网站；正文内容将保存为知识库笔记。」/ 预览区分流
 * 五态 / 诚实披露行常驻「首版支持常见文章页结构；复杂排版可能提取不全。」/
 * modal-actions [取消][保存为笔记 btn-primary 右置]）。
 *
 * 预览区五态：input 引导轻文本（TemplateDialog 先例模态紧凑面）/ fetching 轻文本 +
 * 按钮「抓取中…」/ ready 成功态（标题行 editor-input 默认页面标题可改 + 来源行 micro
 * URL ellipsis + 正文预览 markdown-body 既有管线 max-height 收敛滚动 + 媒体提示行
 * 「正文含 {n} 张图片，保存时将本地化到媒体目录」n≥1）/ error「抓取失败：{原因中文}」
 * + [重试]（重试 = 重新 fetch）/ degraded 降级卡（alert-triangle sm 前缀 aria-hidden +
 * form-hint-error「正文提取失败，将降级为链接收藏：仅保存标题与描述元数据」+
 * [保存链接收藏]（C02 link 路径）[重试]）。
 *
 * 预览面零网络裁定（§4.2/§4.6）：预览 = 提取结果 Markdown 渲染（react-markdown 既有
 * 管线 + kbSafeUrlTransform 白名单坑 #8 纪律 + iter-3 §9-4 口径承接）；远程图 =
 * img-fallback 占位文本呈现（零 <img> 加载面——下载仅发生于保存动作）；外链 a 组件
 * target=_blank（ViewerEditor 外链分支同族——预览内导航零发生）。
 *
 * 任务锁（busy = lib/clip-dialog 信号源——importDialog/backupDialog「锁定」族先例）：
 * 抓取/保存进行中按钮禁用「抓取中…/保存中…」+ 遮罩/Esc 不关（closeClipDialog busy
 * 内部 no-op + closeTopLayer 层消费语义）；解锁先于关框（AiReplaceConfirmDialog finish
 * 同款）。成功 = 关框 + statusMessage「已剪藏保存为笔记」；单图失败降级 = 「N 张图片
 * 未能本地化，已保留原始链接」（返回 body 剩余远程图计数——shared/clip-snapshot
 * scanRemoteImageUrls 双端同源；零信封扩展）；降级成功 = 「正文提取失败，已保存为
 * 链接收藏」。保存失败 = 状态栏中文 + 对话框保留（内容不丢可重试）。
 *
 * 入口双通道（OQ9）：命令面板 clip.open（commands.ts）+ LinkCollector「剪藏为笔记」
 * 移交（关收藏链接框 + 开剪藏框 URL 预填不自动抓取）——同信号源 openClipDialog。
 * 零自建 window Esc 监听（共享约定——closeTopLayer clipDialog 层 importDialog 后插位）。
 */
import { useCallback, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ClipFetchResult } from '../../shared/ipc';
import { scanRemoteImageUrls, serializeClipBlocks } from '../../shared/clip-snapshot';
import { kb } from '../api/kb';
import { refreshNotes, store } from '../state/store';
import { kbSafeUrlTransform } from '../lib/url-sanitize';
import { extractBlocksFromHtml } from '../lib/clip-extract';
import { closeClipDialog, setClipBusy, useClipDialogState } from '../lib/clip-dialog';
import { Icon } from './Icon';
import { DialogShell } from './DialogShell';

/** 预览分流五态（DESIGN 提示词 4——input 引导/抓取中/成功预览/抓取失败/提取降级卡） */
type ClipPhase = 'input' | 'fetching' | 'ready' | 'error' | 'degraded';

/** 预览 components 面：远程图占位（零 <img> 加载——预览零网络面）+ 外链新窗口
 *  （ViewerEditor 外链分支同族——预览内导航零发生） */
const previewComponents: Components = {
  img: ({ src, alt }) => (
    <span
      className="img-fallback"
      title={typeof src === 'string' && src.startsWith('http') ? src : undefined}
    >
      {`[图片${alt ? `：${alt}` : ''} · 预览不加载，保存时本地化]`}
    </span>
  ),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
};

export function ClipDialog(): JSX.Element | null {
  const clip = useClipDialogState();
  // 表单态 = 组件本地（条件挂载天然重开净态——LinkCollector 打开重置表单同族心智；
  // 信号源仅辖开合与任务锁——store.ts 零触碰红线延续）
  const [url, setUrl] = useState(clip.prefillUrl);
  const [phase, setPhase] = useState<ClipPhase>('input');
  const [failReason, setFailReason] = useState('');
  const [result, setResult] = useState<ClipFetchResult | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [urlError, setUrlError] = useState('');
  const [saving, setSaving] = useState(false);

  const imageCount = phase === 'ready' ? scanRemoteImageUrls(markdown).length : 0;

  /** 抓取编排（近场校验 → clip:fetch → 层 1 提取 + 层 2 序列化 → 五态分派）：
   *  降级判别数据面——title 空 = 元数据零收获（抓取失败错误态）；非空 = 元数据保留
   *  （降级卡 link 收藏可达面）；提取异常/零块 = 提取失败降级卡（EARS 降级链路） */
  const doFetch = useCallback(async (): Promise<void> => {
    const trimmed = url.trim();
    if (trimmed.length === 0) return;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      setUrlError('地址格式无效');
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      setUrlError('地址格式无效');
      return;
    }
    setUrlError('');
    setSaving(false);
    setClipBusy(true);
    setPhase('fetching');
    try {
      const res = await kb.clipFetch({ url: trimmed });
      setResult(res);
      if (res.degraded === true) {
        setFailReason(res.degradeReason ?? '未知原因');
        setPhase(res.title.trim().length > 0 ? 'degraded' : 'error');
        return;
      }
      if (typeof res.bodyHtml === 'string' && res.bodyHtml.length > 0) {
        try {
          const blocks = extractBlocksFromHtml(res.bodyHtml, res.sourceUrl);
          const md = serializeClipBlocks(blocks);
          if (md.trim().length === 0) throw new Error('未识别到正文结构');
          setMarkdown(md);
          setTitleDraft(res.title);
          setPhase('ready');
        } catch {
          setPhase('degraded'); // 提取失败 → 降级卡（EARS「降级为既有 C02 元数据行为并披露」）
        }
        return;
      }
      setPhase('degraded'); // bodyHtml 缺失防御面（main 降级信封已覆盖——理论不可达）
    } catch (err) {
      setFailReason(err instanceof Error ? err.message : String(err));
      setPhase('error');
    } finally {
      setClipBusy(false);
    }
  }, [url]);

  /** 保存为笔记（ready 态——§4.5 写序编排经 clip:save；成功关框 + 状态栏披露；
   *  剩余远程图计数 = 单图失败降级披露面「N 张图片未能本地化，已保留原始链接」） */
  const doSave = useCallback(async (): Promise<void> => {
    if (result === null) return;
    setClipBusy(true);
    setSaving(true);
    try {
      const note = await kb.clipSave({
        sourceUrl: result.sourceUrl,
        title: titleDraft.trim(),
        ...(result.favicon !== undefined && result.favicon.trim().length > 0
          ? { favicon: result.favicon.trim() }
          : {}),
        bodyMarkdown: markdown
      });
      const remaining = scanRemoteImageUrls(note.body).length;
      await refreshNotes();
      store.set({
        statusMessage: {
          kind: 'info',
          text: remaining > 0 ? `${remaining} 张图片未能本地化，已保留原始链接` : '已剪藏保存为笔记'
        }
      });
      setClipBusy(false); // 任务锁解除先于关闭——closeClipDialog busy 内部 no-op 语义承接
      closeClipDialog();
    } catch (err) {
      // 保存失败：状态栏中文披露 + 对话框保留（内容不丢——用户可重试；EARS 不丢内容）
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      setClipBusy(false);
      setSaving(false);
    }
  }, [result, titleDraft, markdown]);

  /** 保存链接收藏（降级卡——C02 link 路径：空 bodyMarkdown → main 空 body 推断
   *  degraded → link 型元数据笔记创建必成功（§4.3 载荷零 degraded 键契约内）） */
  const doSaveLink = useCallback(async (): Promise<void> => {
    if (result === null) return;
    setClipBusy(true);
    try {
      await kb.clipSave({
        sourceUrl: result.sourceUrl,
        title: result.title,
        ...(result.favicon !== undefined && result.favicon.trim().length > 0
          ? { favicon: result.favicon.trim() }
          : {}),
        bodyMarkdown: ''
      });
      await refreshNotes();
      store.set({ statusMessage: { kind: 'info', text: '正文提取失败，已保存为链接收藏' } });
      setClipBusy(false); // 解锁先于关框（finish 同款纪律）
      closeClipDialog();
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      setClipBusy(false);
    }
  }, [result]);

  // 早退置于全部 hooks 之后（hooks 规则——关框重渲染零 hook 数漂移；App 条件挂载双闸）
  if (!clip.open) return null;

  return (
    <DialogShell
      id="clip-dialog"
      title="网页剪藏"
      className="modal modal-wide"
      onMaskClick={() => {
        if (!clip.busy) closeClipDialog(); // 遮罩点击 = 取消语义（任务锁期不关——importDialog 同纪律）
      }}
    >
        <div className="modal-title">网页剪藏</div>

        <div className="form-row">
          <label className="form-label" htmlFor="clip-url-input">
            网页地址
          </label>
          <div className="form-inline">
            <input
              id="clip-url-input"
              className="editor-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              disabled={clip.busy}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void doFetch(); // Enter 同效（LinkCollector URL 行同款）
              }}
              data-autofocus
            />
            <button className="btn" disabled={clip.busy || url.trim().length === 0} onClick={() => void doFetch()}>
              {phase === 'fetching' ? '抓取中…' : '抓取'}
            </button>
          </div>
          {urlError.length > 0 && <div className="form-hint form-hint-error">{urlError}</div>}
        </div>

        <div className="form-row">
          <div className="form-hint">抓取将访问目标网站；正文内容将保存为知识库笔记。</div>
        </div>

        {phase === 'input' && (
          <div className="form-row">
            <div className="form-hint">输入网页地址并点击抓取，正文预览将显示在这里。</div>
          </div>
        )}
        {phase === 'fetching' && (
          <div className="form-row">
            <div className="form-hint">正在抓取…</div>
          </div>
        )}

        {phase === 'ready' && result !== null && (
          <>
            <div className="form-row">
              <label className="form-label" htmlFor="clip-title-input">
                标题
              </label>
              <input
                id="clip-title-input"
                className="editor-input"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                disabled={clip.busy}
              />
            </div>
            <div className="form-row">
              <div className="clip-meta-line" title={result.sourceUrl}>
                来源：{result.sourceUrl}
              </div>
            </div>
            {imageCount > 0 && (
              <div className="form-row">
                <div className="form-hint">正文含 {imageCount} 张图片，保存时将本地化到媒体目录。</div>
              </div>
            )}
            <div className="form-row">
              {/* 预览零网络面：远程图占位文本（img-fallback 既有类——.markdown-body 作用域内）；
                  下载仅发生于保存动作（§4.2 边界） */}
              <div className="clip-preview markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={kbSafeUrlTransform} components={previewComponents}>
                  {markdown}
                </ReactMarkdown>
              </div>
            </div>
          </>
        )}

        {phase === 'error' && (
          <div className="form-row clip-error-row">
            <span className="form-hint-error">抓取失败：{failReason}</span>
            <button type="button" className="btn btn-sm" disabled={clip.busy} onClick={() => void doFetch()}>
              重试
            </button>
          </div>
        )}

        {phase === 'degraded' && (
          <div className="form-row clip-error-row">
            <Icon name="alert-triangle" size="sm" />
            <span className="form-hint-error">正文提取失败，将降级为链接收藏：仅保存标题与描述元数据</span>
            <button type="button" className="btn btn-sm" disabled={clip.busy} onClick={() => void doSaveLink()}>
              保存链接收藏
            </button>
            <button type="button" className="btn btn-sm" disabled={clip.busy} onClick={() => void doFetch()}>
              重试
            </button>
          </div>
        )}

        {/* 诚实披露行常驻（首版常见文章结构集承诺面——prd L199 口径承接） */}
        <div className="form-row">
          <div className="form-hint">首版支持常见文章页结构；复杂排版可能提取不全。</div>
        </div>

        <div className="modal-actions">
          <button className="btn" disabled={clip.busy} onClick={() => closeClipDialog()}>
            取消
          </button>
          <button
            className="btn btn-primary"
            disabled={clip.busy || phase !== 'ready'}
            onClick={() => void doSave()}
          >
            {saving ? '保存中…' : '保存为笔记'}
          </button>
        </div>
    </DialogShell>
  );
}