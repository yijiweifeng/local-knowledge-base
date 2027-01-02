/**
 * window.kb shim：Electron preload 白名单 API → Tauri invoke 桥。
 *
 * 以传统 <script> 在渲染层 bundle 之前加载（index.html 中置于 module script 之前；
 * tauri.conf.json withGlobalTauri=true → window.__TAURI__ 全局可用）。
 *
 * 映射约定：
 * - 命令名 = Electron IPC 通道 <domain>:<action> 的 snake_case（note:create → note_create）；
 * - 参数包装与 preload/index.ts 一致（单参方法包一层命名键；无参方法零参调用）；
 * - AppHandle / State 参数由 Tauri 自动注入，JS 侧零传递；
 * - 信封 IpcResult 由 Rust 命令层原样返回，渲染层 api/kb.ts unwrap 拆信封零改动；
 * - 未移植命令（阶段 2-4 补齐）invoke 会 reject，UI 按错误信封/异常面披露。
 */
(function () {
  'use strict';
  var T = window.__TAURI__;
  if (!T || !T.core || typeof T.core.invoke !== 'function') {
    // withGlobalTauri 未开启或注入失败——如实报错，不静默降级
    console.error('[kb-bridge] window.__TAURI__ 不可用，请检查 tauri.conf.json app.withGlobalTauri');
    return;
  }

  function invoke(cmd, args) {
    return T.core.invoke(cmd, args);
  }
  function none(cmd) {
    return T.core.invoke(cmd);
  }
  /** Uint8Array → base64（IPC JSON 面载体；渲染层结构化克隆字节的 Tauri 等价面，Rust 侧 STANDARD.decode 还原） */
  function toB64(bytes) {
    if (typeof bytes === 'string') return bytes; // 防御：已是 base64 形态
    var s = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }
  /** 事件订阅：返回取消订阅函数（preload on* 契约同款；事件名与 Rust emit 侧约定一致） */
  function on(event, cb) {
    var unlisten = null;
    var cancelled = false;
    if (!T.event || typeof T.event.listen !== 'function') {
      return function () {};
    }
    T.event
      .listen(event, function (e) {
        cb(e && e.payload !== undefined ? e.payload : e);
      })
      .then(function (fn) {
        if (cancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(function () {
        /* 事件通道不可用：静默（订阅面非致命） */
      });
    return function () {
      cancelled = true;
      if (unlisten) unlisten();
    };
  }

  window.kb = {
    // ---- 笔记 ----
    noteCreate: function (note) { return invoke('note_create', { note: note }); },
    noteRead: function (id) { return invoke('note_read', { id: id }); },
    noteUpdate: function (payload) { return invoke('note_update', { payload: payload }); },
    noteDelete: function (id) { return invoke('note_delete', { id: id }); },
    noteList: function (filter) { return invoke('note_list', { filter: filter === undefined ? null : filter }); },
    noteListByTag: function (tag) { return invoke('note_list_by_tag', { tag: tag }); },
    noteListTrash: function () { return none('note_list_trash'); },
    noteRestore: function (id) { return invoke('note_restore', { id: id }); },
    noteRewriteRefs: function (payload) { return invoke('note_rewrite_refs', { payload: payload }); },
    noteReveal: function (id) { return invoke('note_reveal', { id: id }); },
    noteCopyPath: function (id) { return invoke('note_copy_path', { id: id }); },
    noteRelated: function (noteId) { return invoke('note_related', { noteId: noteId }); },
    noteEncrypt: function (payload) { return invoke('note_encrypt', { payload: payload }); },
    noteDecrypt: function (payload) { return invoke('note_decrypt', { payload: payload }); },
    // ---- 链接收藏 ----
    linkFetch: function (url) { return invoke('link_fetch', { url: url }); },
    linkSave: function (payload) { return invoke('link_save', { payload: payload }); },
    linkSaveManual: function (meta) { return invoke('link_save_manual', { meta: meta }); },
    // ---- 标签 ----
    tagList: function () { return none('tag_list'); },
    tagRename: function (payload) { return invoke('tag_rename', { payload: payload }); },
    tagMerge: function (payload) { return invoke('tag_merge', { payload: payload }); },
    // ---- 检索 ----
    searchQuery: function (q) { return invoke('search_query', { q: q }); },
    // ---- 媒体 ----
    mediaSaveImage: function (payload) { return invoke('media_save_image', { payload: { noteRel: payload.noteRel, data: toB64(payload.data), ext: payload.ext } }); },
    mediaSaveMediaBytes: function (payload) { return invoke('media_save_media_bytes', { payload: { noteRel: payload.noteRel, kind: payload.kind, fileName: payload.fileName, data: toB64(payload.data) } }); },
    mediaSaveVideoCopy: function (payload) { return invoke('media_save_video_copy', { payload: payload }); },
    mediaSaveVideoRef: function (srcPath) { return invoke('media_save_video_ref', { srcPath: srcPath }); },
    mediaPickVideo: function () { return none('media_pick_video'); },
    // ---- 链接视频一键下载 ----
    videoParse: function (url) { return invoke('video_parse', { url: url }); },
    videoDownloadCopy: function (payload) { return invoke('video_download_copy', { payload: payload }); },
    videoAudioDownloadCopy: function (payload) { return invoke('video_audio_download_copy', { payload: payload }); },
    videoCancel: function () { return none('video_cancel'); },
    videoDiscardNote: function (id) { return invoke('video_discard_note', { id: id }); },
    // ---- 回收站 / 存储体检 ----
    storageInspect: function () { return none('storage_inspect'); },
    cleanOrphanMedia: function () { return none('clean_orphan_media'); },
    emptyTrash: function () { return none('empty_trash'); },
    // ---- 配置 ----
    configGet: function () { return none('config_get'); },
    configSet: function (patch) { return invoke('config_set', { patch: patch }); },
    dialogChooseDir: function (options) { return invoke('dialog_choose_dir', { options: options === undefined ? null : options }); },
    // ---- MCP ----
    mcpStart: function () { return none('mcp_start'); },
    mcpStop: function () { return none('mcp_stop'); },
    mcpStatus: function () { return none('mcp_status'); },
    // ---- 思源笔记同步 ----
    siyuanTestConnection: function () { return none('siyuan_test_connection'); },
    siyuanListNotebooks: function () { return none('siyuan_list_notebooks'); },
    siyuanCreateNotebook: function (name) { return invoke('siyuan_create_notebook', { name: name }); },
    siyuanStart: function (payload) { return invoke('siyuan_start', { payload: payload }); },
    siyuanConfirm: function (payload) { return invoke('siyuan_confirm', { payload: payload }); },
    siyuanCancel: function (payload) { return invoke('siyuan_cancel', { payload: payload }); },
    siyuanGetOverview: function () { return none('siyuan_get_overview'); },
    siyuanGetAssociations: function (payload) { return invoke('siyuan_get_associations', { payload: payload }); },
    // ---- 批量操作 ----
    bulkStart: function (payload) { return invoke('bulk_start', { payload: payload }); },
    bulkCancel: function (payload) { return invoke('bulk_cancel', { payload: payload }); },
    bulkTrashCounts: function () { return none('bulk_trash_counts'); },
    bulkReveal: function (payload) { return invoke('bulk_reveal', { payload: payload }); },
    bulkUndo: function (payload) { return invoke('bulk_undo', { payload: payload }); },
    // ---- 置顶与最近 / prefs ----
    prefsGet: function () { return none('prefs_get'); },
    prefsTogglePin: function (id) { return invoke('prefs_toggle_pin', { id: id }); },
    prefsRecordRecent: function (id) { return invoke('prefs_record_recent', { id: id }); },
    prefsSetTagColor: function (payload) { return invoke('prefs_set_tag_color', { payload: payload }); },
    prefsSetNoteColor: function (payload) { return invoke('prefs_set_note_color', { payload: payload }); },
    prefsRecordQuery: function (payload) { return invoke('prefs_record_query', { payload: payload }); },
    prefsRemoveQuery: function (payload) { return invoke('prefs_remove_query', { payload: payload }); },
    prefsSetLock: function (payload) { return invoke('prefs_set_lock', { payload: payload }); },
    prefsSetMediaState: function (payload) { return invoke('prefs_set_media_state', { payload: payload }); },
    prefsSetViewState: function (payload) { return invoke('prefs_set_view_state', { payload: payload }); },
    prefsSetSmartFolders: function (payload) { return invoke('prefs_set_smart_folders', { payload: payload }); },
    // ---- 本地版本历史 ----
    historyList: function (payload) { return invoke('history_list', { payload: payload }); },
    historyRead: function (payload) { return invoke('history_read', { payload: payload }); },
    historyCreate: function (payload) { return invoke('history_create', { payload: payload }); },
    historyRestore: function (payload) { return invoke('history_restore', { payload: payload }); },
    // ---- 笔记模板 ----
    templateList: function () { return none('template_list'); },
    templateCreate: function (payload) { return invoke('template_create', { payload: payload }); },
    // ---- 一键全库备份 ----
    backupStart: function (payload) { return invoke('backup_start', { payload: payload }); },
    backupCancel: function () { return none('backup_cancel'); },
    backupRestorePreview: function (payload) { return invoke('backup_restore_preview', { payload: payload }); },
    backupRestore: function (payload) { return invoke('backup_restore', { payload: payload }); },
    // ---- 导入生态 ----
    importScan: function (payload) { return invoke('import_scan', { payload: payload }); },
    importRun: function (payload) { return invoke('import_run', { payload: payload }); },
    importCancel: function () { return none('import_cancel'); },
    importPickFile: function () { return none('import_pick_file'); },
    // ---- 导出 ----
    exportHtml: function (payload) { return invoke('export_html', { payload: payload }); },
    noteExportPdf: function (payload) { return invoke('note_export_pdf', { payload: payload }); },
    // ---- 窗口 / 退出草稿保护 ----
    windowCloseRespond: function (payload) { return invoke('window_close_respond', { payload: payload }); },
    // ---- AI 问答 ----
    aiAsk: function (payload) { return invoke('ai_ask', { payload: payload }); },
    aiCancel: function (payload) { return invoke('ai_cancel', { payload: payload }); },
    // ---- 网页剪藏 ----
    clipFetch: function (payload) { return invoke('clip_fetch', { payload: payload }); },
    clipSave: function (payload) { return invoke('clip_save', { payload: payload }); },
    // ---- 闪卡与间隔重复 ----
    srsDue: function (payload) { return invoke('srs_due', { payload: payload }); },
    srsGrade: function (payload) { return invoke('srs_grade', { payload: payload }); },
    // ---- 可观测与更新检查 ----
    reportError: function (payload) { return invoke('report_error', { payload: payload }); },
    checkUpdate: function () { return none('check_update'); },
    // ---- 事件订阅（main → renderer 推送；事件名与 Rust emit 侧约定一致）----
    onWindowCloseRequest: function (cb) { return on('window-close-request', cb); },
    onKbChanged: function (cb) { return on('kb-changed', cb); },
    onVideoProgress: function (cb) { return on('video-progress', cb); },
    onSyncProgress: function (cb) { return on('siyuan-progress', cb); },
    onBulkProgress: function (cb) { return on('bulk-progress', cb); },
    onBackupProgress: function (cb) { return on('backup-progress', cb); },
    onImportProgress: function (cb) { return on('import-progress', cb); },
    onAiStream: function (cb) { return on('ai-stream', cb); }
  };
})();