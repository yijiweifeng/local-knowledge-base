/**
 * Markdown 编辑器：标题/标签/摘要/正文编辑 + 媒体粘贴/拖拽入库。
 * - 图片：粘贴或拖入 → kb.saveImage 落盘到 media/ → 光标处插入 ![](相对路径)
 * - 视频/音频（0.14.0 批次 3 C59，设计 1.11/D4）：extractMedia 三分组（图片 MIME 判定优先/
 *   扩展名白名单大小写不敏感/其余 ignored 静默）→ 200MB 护栏过滤（超限中文提示跳过）→
 *   图片走既有 saveImage 通道零改动 + 音视频走新通道 kb.saveMediaBytes（bytes IPC 结构化克隆）
 *   → 全部光标处插入引用（同族语法）→ 状态栏三态文案（buildDropInsertMessage 定稿）；
 *   失败口径与图片分支同构（整批 try、中文不静默、已插入部分保留）
 * - 保存：带 mtime 乐观锁提交；CONFLICT 时询问「覆盖 / 放弃」
 * - Ctrl/Cmd+S 保存，Esc 取消
 * - 模板斜杠菜单（0.18.0 批 2 iter-5 C108，设计 5.1-5.3）：编辑态行首「/」触发（findSlashTrigger
 *   判定——IME 组合期零触发）→ 浮层菜单（SlashMenu）过滤 + 键盘状态机（lib/slash-menu reducer
 *   外提纯函数）→ 选中 applyTemplateInsert 插入模板渲染（{{date}}/{{time}} 本地时区、{{title}} =
 *   当前笔记 meta.title C-12、{{cursor}} 光标落位）+ 旧内容零覆盖；命令面板 template.insert 双入口
 *   共享 lib/slash-menu 信号源（pending 槽位——编辑器挂载消费）；Esc 走全局注册表 slashMenu 层
 *   （组件零自拦截——「浮层组件不得再添加自己的 window 级 Esc 监听」共享约定）。
 * - AI 选区处理（0.19.0 批 3 iter-3 C96，DESIGN §3.1-§3.3/system-design §3.2）：编辑态
 *   textarea 选区触发面（mouseup/select 双入口 → 选区非空 extractSelectionText 纯函数判别
 *   ——IME 守护 C108 同族；斜杠菜单族优先同开边缘裁定）→ 选区动作菜单/结果卡浮层
 *   （SelectionAi editor 作用域——editor-textarea-wrap 底缘下挂 SlashMenu 同形零光标像素
 *   计算）；菜单键盘 roving = 本组件受控高亮（slashHighlight 同族本地态 ADR-003 档三）；
 *   替换选区 = 草稿手术（registerEditorSelectionReplace 注册——活体选区 + 快照等值漂移
 *   守卫 + applySelectionResult slice 合成纯函数消费；不自动保存用户保存链决策——
 *   draft-guard 脏检查覆盖）。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { Note } from '../../shared/types';
import { applySelectionResult, extractSelectionText } from '../../shared/ai-selection';
import { scanWikiTitleRefs } from '../../shared/wiki-refs';
import { kb } from '../api/kb';
import { errorTitle, showErrorNotice } from '../lib/error-map';
import { buildDropInsertMessage, buildOversizeMessage, extractMedia, MEDIA_DRAG_MAX_BYTES } from '../lib/drop-media';
import { buildSelectionLinkPaste } from '../lib/paste-link';
import { applyTemplateInsert, BUILTIN_TEMPLATES, filterSlashTemplates, findSlashTrigger, localDateStamp, localTimeLabel } from '../lib/templates';
import { closeSlashMenu, consumePendingSlashMenuOpen, getSlashMenuState, reduceSlashMenuKeydown, requestSlashMenuOpen, useSlashMenuState } from '../lib/slash-menu';
import {
  SELECTION_ACTION_ORDER,
  dismissSelectionMenuIfCollapsed,
  enterCustomInstruction,
  getSelectionAiState,
  openSelectionMenu,
  registerEditorSelectionReplace,
  sendSelectionAction
} from '../lib/selection-ai';
import { commitDraft, run, store, useApp } from '../state/store';
import { SelectionAi } from './SelectionAi';
import { SlashMenu } from './SlashMenu';

/** 依据 MIME 推断扩展名 */
function extFromMime(mime: string): string | undefined {
  switch (mime) {
    case 'image/png': return 'png';
    case 'image/jpeg': return 'jpg';
    case 'image/gif': return 'gif';
    case 'image/webp': return 'webp';
    case 'image/bmp': return 'bmp';
    default: return undefined;
  }
}

export function MarkdownEditor({ note }: { note: Note }): JSX.Element {
  const [title, setTitle] = useState(note.meta.title);
  const [tagsText, setTagsText] = useState(note.meta.tags.join(', '));
  const [summary, setSummary] = useState(note.meta.summary ?? '');
  const [body, setBody] = useState(note.body);
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // ---- 草稿保护接线（0.12.0 批次 5-1 T07，设计 1.10.2/D3）----
  // 挂载捕获基线（[] 依赖防 watcher 刷新 note prop 污染基线——进入编辑时快照）
  useEffect(() => {
    store.set({
      editorBaseline: {
        title: note.meta.title,
        tagsText: note.meta.tags.join(', '),
        summary: note.meta.summary ?? '',
        body: note.body
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps —— 基线只认挂载时刻（D3 口径）
  }, []);
  // 草稿镜像：击键同步 store.editorDraft（仅编辑态非 null——卸载清理覆盖一切退出路径）
  useEffect(() => {
    store.set({ editorDraft: { title, tagsText, summary, body } });
  }, [title, tagsText, summary, body]);
  // 卸载清理：清镜像与基线（单点清理覆盖一切退出路径：保存/取消/Esc/切换——D3）
  useEffect(
    () => () => {
      store.set({ editorDraft: null, editorBaseline: null });
    },
    []
  );

  /** 在光标处插入文本并归还焦点 */
  const insertAtCursor = useCallback((insert: string): void => {
    const el = bodyRef.current;
    if (!el) {
      setBody((prev) => prev + insert);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = body.slice(0, start) + insert + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + insert.length;
      el.setSelectionRange(pos, pos);
    });
  }, [body]);

  /** 保存（批次 5-1 T07 行为等价重构，D3）：CONFLICT「覆盖保存/放弃」流提取为 store commitDraft
   *  （确认文案/放弃重载/乐观锁语义逐字沿用——与确认框「保存并继续」共用）；本处变薄委托
   *  （setSaving 包裹），行为零变化。tagsText → 数组口径单一来源 = lib/draft-guard parseDraftTags。
   *  0.13.0 批次 5-2 C43（D1 编排）：委托 commitDraft 之前前置标题变更检测——标题 trim 后
   *  与 editorBaseline.title.trim() 不等且存在引用 → 打开确认框（不保存、留编辑态）；
   *  相等（含纯空白差异）或零引用 → 现状 commitDraft 直通零回归。 */
  const doSave = useCallback(async (): Promise<void> => {
    // ---- C43 标题变更检测（委托前前置分支——现状路径字节级直通）----
    const snapshot = store.getSnapshot();
    const baseline = snapshot.editorBaseline;
    const oldTitle = (baseline?.title ?? note.meta.title).trim();
    const newTitle = title.trim();
    if (newTitle !== oldTitle) {
      // 渲染层内存扫描（零 IPC，C01 全量扫描先例）：围栏/行内代码/![[ 排除 + 精确与别名匹配
      const refIds = scanWikiTitleRefs(snapshot.notes, oldTitle);
      if (refIds.length > 0) {
        // 有引用 → 确认框接管（不保存、留编辑态）；重名警示内存判定零 IPC
        const duplicateTitle = snapshot.notes.some(
          (n) => n.meta.id !== note.meta.id && n.meta.title.trim() === newTitle
        );
        store.set({
          renameConfirm: { oldTitle, newTitle, refIds, duplicateTitle },
          renameRefsResult: null
        });
        return; // 不保存——确认框三选接管（同步更新引用/仅改标题/取消）
      }
    }
    // 标题未变 / 零引用：现状 commitDraft 直通（含 CONFLICT 流）——零弹窗零回归
    const retrySave = async (): Promise<void> => {
      const outcome = await commitDraft({ title, tagsText, summary, body });
      if (outcome === 'failed') {
        throw new Error(store.getSnapshot().statusMessage?.text ?? '保存失败');
      }
    };
    setSaving(true);
    try {
      const outcome = await commitDraft({ title, tagsText, summary, body });
      // CR-10 L2：保存失败（commitDraft 已落状态栏）→ 持久错误通知（标题映射 + 详情 +
      // 安全重入重试）；重试失败由 ErrorNotice 捕获回写 detail
      if (outcome === 'failed') {
        showErrorNotice({
          title: '保存失败',
          detail: store.getSnapshot().statusMessage?.text ?? '保存失败',
          retry: retrySave
        });
      }
    } catch (err) {
      showErrorNotice({ title: errorTitle(err), err, retry: retrySave });
    } finally {
      setSaving(false);
    }
  }, [title, tagsText, summary, body, note.meta.title]);

  /** 拖拽/粘贴媒体入库（0.14.0 批次 3 C59，设计 1.11/D4——handleImages 升级取代调用位）：
   *  extractMedia 三分组 → 护栏过滤（超限入 oversize 计数中文提示跳过）→ 图片组既有
   *  kb.saveImage 通道零改动 + 视频/音频组新通道 kb.saveMediaBytes（逐文件 arrayBuffer →
   *  Uint8Array 包装内完成）→ 全部 insertAtCursor 引用（图片/媒体同族语法）→ 状态栏三态文案
   *  （超限独立追加：主文案后空格拼接；全跳过无插入 → 超限文案独立成条）。失败口径与图片
   *  分支现状同构：整批 try、错误状态栏简体中文不静默丢弃（已插入部分保留——保存由用户决策）。
   *  分支来源断言口径：三分支以状态栏文案 + 落盘扩展名/目录归属双特征区分（P3-2 纪律）。 */
  const handleDroppedMedia = useCallback(async (files: File[]): Promise<void> => {
    if (files.length === 0) return;
    const groups = extractMedia(files);
    const acceptedCount = groups.images.length + groups.videos.length + groups.audios.length;
    if (acceptedCount === 0) return; // 全 ignored：静默跳过（零错误噪音——与图片分支现状同构）
    // 护栏过滤（渲染层前置 200MB——交互护栏非安全边界，UNCLEAR-8 主进程不重复限长）
    const images = groups.images.filter((f) => f.size <= MEDIA_DRAG_MAX_BYTES);
    const videos = groups.videos.filter((f) => f.size <= MEDIA_DRAG_MAX_BYTES);
    const audios = groups.audios.filter((f) => f.size <= MEDIA_DRAG_MAX_BYTES);
    const oversize = acceptedCount - images.length - videos.length - audios.length;
    const mediaCount = videos.length + audios.length;
    if (images.length === 0 && mediaCount === 0) {
      // 全部超限：独立文案（全 ignored 已在上方早退——不达此处）
      store.set({ statusMessage: { kind: 'info', text: buildOversizeMessage(oversize) } });
      return;
    }
    setImageBusy(true);
    try {
      for (const file of images) {
        const rel = await kb.saveImage(note.relativePath, file, extFromMime(file.type));
        insertAtCursor(`\n![](${rel})\n`);
      }
      for (const file of videos) {
        const rel = await kb.saveMediaBytes({ noteRel: note.relativePath, kind: 'video', fileName: file.name, file });
        insertAtCursor(`\n![](${rel})\n`);
      }
      for (const file of audios) {
        const rel = await kb.saveMediaBytes({ noteRel: note.relativePath, kind: 'audio', fileName: file.name, file });
        insertAtCursor(`\n![](${rel})\n`);
      }
      let message = buildDropInsertMessage(images.length, mediaCount);
      if (oversize > 0) {
        const extra = buildOversizeMessage(oversize);
        message = message.length > 0 ? `${message} ${extra}` : extra; // 独立追加（D4 实现定夺）
      }
      store.set({ statusMessage: { kind: 'info', text: message } });
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setImageBusy(false);
    }
  }, [note.relativePath, insertAtCursor]);

  // 全局快捷键接线（C23，T02）：Ctrl/Cmd+S 保存与编辑态 Esc 退出均由 App 的注册表统一派发——
  // editor.save 命中后递增 editorSaveTick，本组件监听 tick 变化调 doSave（CONFLICT 确认流保留在组件内）。
  const editorSaveTick = useApp((s) => s.editorSaveTick);
  const lastSaveTickRef = useRef(editorSaveTick);
  useEffect(() => {
    if (editorSaveTick === lastSaveTickRef.current) return; // 首渲染与 doSave 重建不触发
    lastSaveTickRef.current = editorSaveTick;
    void doSave();
  }, [editorSaveTick, doSave]);

  // 模板新建光标落位（0.10.0 批次 3 C04，设计 1.6.3）：pendingEditorCursor 非 null（且编辑态已置）→
  // textarea focus + setSelectionRange 落位（滚动到视口）→ 一次性消费清字段；
  // 普通「新建」/「编辑」路径字段恒 null，零影响。
  const pendingEditorCursor = useApp((s) => s.pendingEditorCursor);
  useEffect(() => {
    if (pendingEditorCursor === null) return;
    const el = bodyRef.current;
    if (el === null) return; // 挂载未完成：字段保留，下次渲染再消费
    el.focus();
    // 偏移夹取进正文长度（模板清洗后光标标记已移除，理论不越界；防御式兜底）
    const offset = Math.min(Math.max(pendingEditorCursor, 0), el.value.length);
    el.setSelectionRange(offset, offset);
    store.set({ pendingEditorCursor: null });
  }, [pendingEditorCursor]);

  // ---- C108 模板斜杠菜单（0.18.0 批 2 iter-5；DESIGN §5.1-§5.3——开合态 = lib/slash-menu 信号源
  // 快照面（命令面板 template.insert 与行首「/」双入口共享，OQ9）；过滤词/高亮索引 = 组件内部 UI 态档
  // （ADR-003 三档表第三档——组件本地 useState）；触发锚 = ref（「/」码点偏移；面板路径 null——
  // 插入位 = 当前光标码点位，零「/」锚）。IME 守护：composingRef（组合期零触发/零状态机——
  // system-design §5.2 isComposing 口径 onChange 面承载）----
  const slashMenu = useSlashMenuState();
  const [slashFilter, setSlashFilter] = useState('');
  const [slashHighlight, setSlashHighlight] = useState(0);
  const slashTriggerRef = useRef<{ slashIndex: number } | null>(null);
  const composingRef = useRef(false);

  // ---- C96 选区动作菜单（0.19.0 批 3 iter-3；DESIGN §3.1-§3.3——开合态 = lib/selection-ai
  // 信号源快照面（命令面归信号源单点）；菜单高亮 = 本组件受控本地态（slashHighlight 同族
  // ADR-003 档三——textarea 键盘 roving 承载者）；触发锚 = textarea 选区非空（extractSelectionText
  // 纯函数判别——shared/ai-selection 契约面消费）；浮层 = editor-textarea-wrap 底缘下挂 ----
  const [selHighlight, setSelHighlight] = useState(0);

  /** 选区触发评估（mouseup/select 双入口共用——选区非空 → 菜单浮现/更新；零长/无效 →
   *  菜单族自关（瞬态面自清——结果卡存续显式关闭纪律）；在途守卫 no-op（单飞纪律）；
   *  斜杠菜单族优先（同开边缘裁定——菜单重叠零共存登记）；IME 组合期零触发 C108 同族） */
  const evaluateEditorSelection = useCallback((): void => {
    const el = bodyRef.current;
    if (el === null) return;
    if (composingRef.current) return; // IME 守护（组合期零触发——system-design §3.2）
    if (slashMenu.open) return; // 斜杠菜单族优先（同开边缘裁定登记）
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = extractSelectionText(el.value, { start, end });
    if (text === null) {
      dismissSelectionMenuIfCollapsed(); // 选区塌缩 = 菜单族自关（结果卡/处理中零干预）
      return;
    }
    const st = getSelectionAiState();
    if (st.open && st.scope === 'editor' && st.phase === 'processing') return; // 在途守卫（单飞）
    openSelectionMenu({
      scope: 'editor',
      selectionText: text,
      selectionRange: { start, end },
      noteId: note.meta.id,
      noteTitle: note.meta.title,
      anchor: null // 编辑区 = 编辑容器下挂（CSS 锚——SlashMenu 同形零光标像素计算）
    });
    setSelHighlight(0); // 菜单开 = 高亮回首匹配（SlashMenu 触发复位同族）
  }, [slashMenu.open, note.meta.id, note.meta.title]);

  /** 选区菜单开启期 keydown 状态机（C96——DESIGN §3.1 键盘：ArrowUp/Down roving 线性
   *  clamp 首尾不回绕 + Enter 选中；IME 守护组合同文键零拦截；Esc 零拦截放行
   *  （closeTopLayer selectionAi 层 phase-aware 单一入口——组件自拦截会致单次 Esc 穿透
   *  后续层，SlashMenu 同纪律）；斜杠菜单开态让位（族优先边缘裁定） */
  const handleSelectionMenuKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>): void => {
    if (slashMenu.open) return;
    const st = getSelectionAiState();
    if (!st.open || st.scope !== 'editor' || st.phase !== 'menu') return;
    if (e.nativeEvent.isComposing) return; // IME 守护（组合期零触发）
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelHighlight(Math.max(selHighlight - 1, 0));
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelHighlight(Math.min(selHighlight + 1, SELECTION_ACTION_ORDER.length - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const actionType = SELECTION_ACTION_ORDER[selHighlight] ?? SELECTION_ACTION_ORDER[0];
      if (actionType === 'custom') enterCustomInstruction();
      else sendSelectionAction(actionType);
    }
  };

  /** 过滤产物（实时：过滤词 = 「/」后正文键入——零独立输入框 §5.1；内置组常量直出 + 自定义组缓存面） */
  const slashGroups = useMemo(
    () => filterSlashTemplates(BUILTIN_TEMPLATES, slashMenu.customTemplates, slashFilter),
    [slashMenu.customTemplates, slashFilter]
  );
  /** 展平清单（内置组先/自定义组后——渲染序/高亮序/aria-activedescendant 锚同源） */
  const flatSlashItems = useMemo(() => [...slashGroups.builtin, ...slashGroups.custom], [slashGroups]);

  /** 触发判定刷新（onChange/compositionEnd 值面单一来源——过滤词 = 「/」后文本；菜单开合生命周期 =
   *  组件状态机面：命中 → 开/累积 + 高亮回首匹配，失效（「/」删除/光标移出行首）→ 触发路径关闭；
   *  面板路径（锚 null）零「/」不判定关闭——过滤面 = 触发路径专属口径登记） */
  const refreshSlashTrigger = useCallback((nextBody: string, selStartUtf16: number): void => {
    if (composingRef.current) return; // IME 组合期零触发（中文输入法组合期——system-design §5.2 守护）
    const cursorCp = Array.from(nextBody.slice(0, selStartUtf16)).length; // UTF-16 → 码点偏移（findSlashTrigger 口径）
    const hit = findSlashTrigger(nextBody, cursorCp);
    if (hit !== null) {
      slashTriggerRef.current = { slashIndex: hit.slashIndex };
      setSlashFilter(hit.filter);
      setSlashHighlight(0); // 过滤词变化 → 高亮回默认首匹配（§5.2 Enter 语义同源）
      requestSlashMenuOpen(); // 未开则开（已开 no-op 守卫——拉取/pending 面归信号源单点）
      return;
    }
    if (slashTriggerRef.current !== null) {
      slashTriggerRef.current = null;
      closeSlashMenu(); // 触发路径菜单：触发失效关闭（信号源复位——缓存清零「缓存至菜单关闭」）
    }
  }, []);

  /** 模板插入（Enter 选中/点击行选中共用——DESIGN §5.2 四步：触发「/」移除 + insertAtCursor 同族
   *  插入光标位 + applyPlaceholders 渲染 + 菜单关；光标落位 = applyTemplateInsert 码点合成偏移 →
   *  UTF-16 索引换算 setSelectionRange——insertAtCursor/pendingEditorCursor 同族手法 L66-82/L183-193） */
  const insertSlashTemplate = useCallback((tpl: { name: string; body: string }): void => {
    const el = bodyRef.current;
    // 插入锚：触发路径 = 触发「/」码点位；面板路径 = 当前光标码点位（零「/」锚——光标处插入）
    let slashIndex = 0;
    if (slashTriggerRef.current !== null) {
      slashIndex = slashTriggerRef.current.slashIndex;
    } else if (el !== null) {
      slashIndex = Array.from(el.value.slice(0, el.selectionStart)).length;
    }
    // ctx（C-12）：date/time = 插入时刻本地钟（localDateStamp/localTimeLabel——每日笔记词族同源）；
    // title = 当前笔记 meta.title（设计师锁定 concurrence——调用方注入纯函数零模板名耦合）
    const ctx = { date: localDateStamp(new Date()), time: localTimeLabel(new Date()), title: note.meta.title };
    const draft = applyTemplateInsert(body, slashIndex, tpl.body, ctx);
    setBody(draft.body);
    slashTriggerRef.current = null;
    closeSlashMenu(); // ④ 菜单关闭 + 过滤态清零（信号源复位）
    setSlashFilter('');
    setSlashHighlight(0);
    requestAnimationFrame(() => {
      const node = bodyRef.current;
      if (node === null) return;
      node.focus();
      // 码点偏移 → UTF-16 索引（setSelectionRange 口径——Array.from slice join 换算防代理对切断）
      const pos = Array.from(draft.body).slice(0, draft.cursorOffset).join('').length;
      node.setSelectionRange(pos, pos);
    });
  }, [body, note.meta.title]);

  /** 菜单开启期 keydown 状态机（system-design §5.2 表逐行——reducer 外提 lib/slash-menu 纯函数；
   *  菜单未开零拦截既有面零回归）：高亮移动/选中拦截；Tab 关 + 放行（焦点序零劫持）；Esc 零拦截
   *  （全局注册表 closeTopLayer slashMenu 层单一入口——组件自拦截会致单次 Esc 穿透后续层）；
   *  可打印字符/Backspace 放行（字符正常入正文——过滤累积 = onChange 重算面，正文零侵入） */
  const handleSlashKeyDown = useCallback((e: ReactKeyboardEvent<HTMLTextAreaElement>): void => {
    if (!slashMenu.open) return;
    const result = reduceSlashMenuKeydown(e.key, e.nativeEvent.isComposing, flatSlashItems.length, slashHighlight);
    if (result.action === 'highlight-prev' || result.action === 'highlight-next') {
      e.preventDefault();
      setSlashHighlight(result.highlightIndex);
      return;
    }
    if (result.action === 'select') {
      e.preventDefault();
      const item = flatSlashItems[result.highlightIndex] ?? flatSlashItems[0]; // 默认首匹配（§5.2）
      if (item !== undefined) insertSlashTemplate(item);
      return; // 零命中（item undefined）零操作——菜单留开态（Esc 可关；边界口径登记）
    }
    if (result.action === 'close') {
      // Tab：关菜单 + 事件放行（零 preventDefault——焦点序既有语义零劫持）
      slashTriggerRef.current = null;
      closeSlashMenu();
    }
    // action 'none'（Esc/可打印字符/Backspace 等）：零拦截透传
  }, [slashMenu.open, flatSlashItems, slashHighlight, insertSlashTemplate]);

  // pending 槽位消费（面板入口信号先于挂载——system-design §5.4「先信号后消费」）+ 卸载清理
  // （切笔记菜单随卸载关闭——DESIGN §5.4 边界口径：条件渲染卸载口径；未开幂等零副作用）
  useEffect(() => {
    if (consumePendingSlashMenuOpen()) {
      // 曾有 pending 开态信号（面板入口——信号先于挂载）：触发路径初始化（零「/」锚——过滤空串/全量/高亮首项）
      slashTriggerRef.current = null;
      setSlashFilter('');
      setSlashHighlight(0);
    }
    return () => {
      if (getSlashMenuState().open) closeSlashMenu();
    };
  }, []);
  // 关闭复位面（open false——Esc/Tab/插入/卸载切换共用路径：本地过滤词/高亮/触发锚归零——过滤态清零 §5.3）
  useEffect(() => {
    if (slashMenu.open) return;
    slashTriggerRef.current = null;
    setSlashFilter('');
    setSlashHighlight(0);
  }, [slashMenu.open]);

  // ---- C96 编辑区替换手术处理器注册（AiReplaceConfirmDialog 确认面跨组件桥——DESIGN
  // §3.5 编辑区面：草稿文本替换不自动保存，用户经既有保存链决策；draft-guard 脏检查覆盖。
  // 活体 selectionStart/End 读取 + 快照等值漂移守卫（处理期用户改动选区/正文 → 失败路径
  // 诚实披露「原文已变化，未找到选中内容」族）；applySelectionResult slice 合成纯函数消费
  // （shared/ai-selection 契约面——落地规则单一来源；前后字节零覆盖）；光标落位 = 替换后
  // （insertAtCursor 同族手法 rAF focus + setSelectionRange UTF-16 偏移同口径））----
  useEffect(() => {
    registerEditorSelectionReplace(async (resultText: string): Promise<boolean> => {
      const el = bodyRef.current;
      if (el === null) return false;
      const st = getSelectionAiState();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      if (start === end || el.value.slice(start, end) !== st.selectionText) return false; // 选区漂移守卫
      const out = applySelectionResult(body, { start, end }, 'replace', resultText, true);
      if (!out.applied) return false;
      setBody(out.nextBody);
      requestAnimationFrame(() => {
        const node = bodyRef.current;
        if (node === null) return;
        node.focus();
        const pos = start + resultText.length; // 光标落位替换后（UTF-16 偏移同口径）
        node.setSelectionRange(pos, pos);
      });
      return true;
    });
    return () => registerEditorSelectionReplace(null);
  }, [body]);

  return (
    <div
      className="editor"
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => {
        e.preventDefault();
        // C59：extractMedia 经 handleDroppedMedia 取代 extractImages/handleImages 调用位
        //（图片单拖场景文案逐字零回归——buildDropInsertMessage 仅图态）
        void run(async () => { await handleDroppedMedia(Array.from(e.dataTransfer.files)); });
      }}
    >
      <div className="editor-row">
        <label className="editor-label">标题</label>
        <input className="editor-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="笔记标题" />
      </div>
      <div className="editor-row">
        <label className="editor-label">标签</label>
        <input className="editor-input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="逗号分隔，如：工作, 灵感" />
      </div>
      <div className="editor-row">
        <label className="editor-label">摘要</label>
        <input className="editor-input" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="可选，一句话摘要" />
      </div>
      <div className="editor-row editor-row-body">
        <label className="editor-label">正文（支持粘贴/拖入图片）</label>
        {/* C108 菜单锚定层（position relative——浮层 textarea 底缘下挂零光标像素计算 §5.1；布局等价 = 原 textarea 直接子面 flex:1 + column） */}
        <div className="editor-textarea-wrap">
          <textarea
            ref={bodyRef}
            className="editor-textarea"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              // C108 触发判定刷新（值面单一来源——composingRef IME 守护；selectionStart UTF-16 → 码点换算在函数内）
              refreshSlashTrigger(e.target.value, e.target.selectionStart ?? e.target.value.length);
            }}
            onKeyDown={(e) => {
              // C108 斜杠菜单状态机 + C96 选区菜单状态机（族优先：slashMenu 开态 selection
              // 处理器内部让位——同开边缘裁定登记）
              handleSlashKeyDown(e);
              handleSelectionMenuKeyDown(e);
            }}
            onMouseUp={evaluateEditorSelection}
            onSelect={evaluateEditorSelection}
            onCompositionStart={() => { composingRef.current = true; }}
            onCompositionEnd={(e) => {
              composingRef.current = false;
              // 组合结束终文本触发判定补完（change 事件序浏览器差异——值面单一来源幂等重算）
              refreshSlashTrigger(e.currentTarget.value, e.currentTarget.selectionStart);
            }}
            aria-activedescendant={
              slashMenu.open && flatSlashItems.length > 0
                ? `slash-menu-option-${Math.min(slashHighlight, flatSlashItems.length - 1)}`
                : undefined
            }
            onPaste={(e) => {
              // 粘贴板媒体分支（0.14.0 批次 3 C59 P1 做）：extractMedia 三分组判定——有媒体即
              // preventDefault + handleDroppedMedia 同构接入（音视频粘贴与图片分支同款）；
              // 纯非白名单文件不 preventDefault（现状图片分支语义同构）
              const files = Array.from(e.clipboardData?.files ?? []);
              const groups = extractMedia(files);
              if (groups.images.length + groups.videos.length + groups.audios.length > 0) {
                e.preventDefault();
                void run(async () => { await handleDroppedMedia(files); });
                return;
              }
              // C78 选区 URL 粘贴链接化（0.16.0 批次 5 T03，设计 D3——媒体分支先行零回归后追加）：
              // 四条件全满足 → preventDefault + 替换选区为 [sel](url) + 光标落链接后
              // （insertAtCursor L66-81 同族手法：setBody + rAF 焦点归还 + setSelectionRange）；
              // null → 零干预（默认粘贴行为现状）。零写零 IPC 零文案（保存由用户决策既有通道）。
              const el = bodyRef.current;
              if (el === null) return;
              const link = buildSelectionLinkPaste(
                el.value.slice(el.selectionStart, el.selectionEnd),
                e.clipboardData?.getData('text') ?? ''
              );
              if (link === null) return;
              e.preventDefault();
              const start = el.selectionStart;
              const end = el.selectionEnd;
              setBody(body.slice(0, start) + link + body.slice(end));
              requestAnimationFrame(() => {
                el.focus();
                const pos = start + link.length;
                el.setSelectionRange(pos, pos);
              });
            }}
            placeholder="Markdown 正文…（Ctrl+S 保存）"
            spellCheck={false}
          />
          {slashMenu.open && (
            <SlashMenu
              builtin={slashGroups.builtin}
              custom={slashGroups.custom}
              loading={slashMenu.loading}
              failed={slashMenu.failed}
              filter={slashFilter}
              highlightIndex={Math.min(slashHighlight, Math.max(flatSlashItems.length - 1, 0))}
              onSelect={insertSlashTemplate}
            />
          )}
          {/* C96 选区 AI 浮层（编辑态作用域——editor-textarea-wrap 底缘下挂锚定 SlashMenu
              同形；菜单高亮受控 = selHighlight 本地态；关闭焦点回还 textarea DESIGN §3.9） */}
          <SelectionAi
            scope="editor"
            highlightIndex={selHighlight}
            onHighlightIndex={setSelHighlight}
            onRefocusEditor={() => bodyRef.current?.focus()}
          />
        </div>
      </div>
      <div className="editor-actions">
        <button className="btn btn-primary" disabled={saving || imageBusy || title.trim().length === 0} onClick={() => void doSave()}>
          {saving ? '保存中…' : '保存（Ctrl+S）'}
        </button>
        <button className="btn" disabled={saving} onClick={() => store.set({ editing: false })}>取消</button>
        {imageBusy && <span className="editor-hint">图片入库中…</span>}
        {title.trim().length === 0 && <span className="editor-hint editor-hint-error">标题不能为空</span>}
      </div>
    </div>
  );
}