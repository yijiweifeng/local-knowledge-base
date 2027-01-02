/* 本地笔记本知识库（Rust 重构版）前端逻辑。
 * 零构建原生 JS，通过 window.__TAURI__.core.invoke 调用 Tauri IPC 命令。
 * 注意：Tauri 2 参数命名规则 —— Rust snake_case → JS camelCase。
 */
"use strict";

const { invoke } = window.__TAURI__.core;

// ---- 状态 ----
const state = {
  view: "active", // active | trash
  notes: [], // 当前列表（NoteSummary[]）
  current: null, // 当前打开的 Note（完整）
  currentMtime: null, // 乐观锁基准（字符串）
  editing: false,
  searchQuery: "",
  typeFilter: "",
  tagFilter: "",
};

const $ = (id) => document.getElementById(id);

// ---- 工具 ----
function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  } catch {
    return iso;
  }
}

const TYPE_LABEL = { note: "图文", link: "链接", video: "视频", music: "音乐" };

// ---- 极简 Markdown 渲染（先转义再替换，防注入） ----
function renderMarkdown(md) {
  const lines = String(md ?? "").split("\n");
  const out = [];
  let inCode = false;
  let listStack = []; // "ul" | "ol"

  const closeLists = () => {
    while (listStack.length) out.push(listStack.pop() === "ol" ? "</ol>" : "</ul>");
  };

  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/~~([^~]+)~~/g, "<del>$1</del>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  for (const raw of lines) {
    if (/^```/.test(raw.trim())) {
      if (inCode) {
        out.push("</code></pre>");
        inCode = false;
      } else {
        closeLists();
        out.push("<pre><code>");
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      out.push(esc(raw) + "\n");
      continue;
    }
    const line = raw;
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeLists();
      const lv = h[1].length;
      out.push(`<h${lv}>${inline(h[2])}</h${lv}>`);
      continue;
    }
    if (/^\s*([-*+]\s+|\d+\.\s+)/.test(line)) {
      const m = line.match(/^(\s*)([-*+]\s+|\d+\.\s+)(.*)$/);
      const indent = m[1].length;
      const isOl = /\d/.test(m[2]);
      const want = isOl ? "ol" : "ul";
      // 简单缩进折算：每 2 空格一层
      while (listStack.length > Math.floor(indent / 2) + 1) closeLists();
      if (listStack[listStack.length - 1] !== want) {
        closeLists();
        out.push(isOl ? "<ol>" : "<ul>");
        listStack.push(want);
      }
      out.push(`<li>${inline(m[3])}</li>`);
      continue;
    }
    closeLists();
    if (/^\s*>/.test(line)) {
      out.push(`<blockquote>${inline(line.replace(/^\s*>\s?/, ""))}</blockquote>`);
      continue;
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      out.push("<hr/>");
      continue;
    }
    if (line.trim() === "") {
      out.push("");
      continue;
    }
    out.push(`<p>${inline(line)}</p>`);
  }
  if (inCode) out.push("</code></pre>");
  closeLists();
  return out.join("\n");
}

// ---- 列表渲染 ----
function renderList() {
  const box = $("note-list");
  if (!state.notes.length) {
    box.innerHTML = `<div class="list-empty">${state.view === "trash" ? "回收站为空" : "暂无笔记"}</div>`;
    return;
  }
  box.innerHTML = state.notes
    .map((n) => {
      const tags = (n.tags || []).slice(0, 3).map((t) => `<span class="tag">#${esc(t)}</span>`).join("");
      const sub = n.url ? esc(n.url) : fmtDate(n.updatedAt);
      return `<div class="note-item" data-id="${esc(n.id)}">
        <div class="note-item-title">${esc(n.title || "（无标题）")}</div>
        <div class="note-item-meta"><span class="type-chip">${TYPE_LABEL[n.type] || n.type}</span> ${sub}</div>
        <div class="note-item-tags">${tags}</div>
      </div>`;
    })
    .join("");
  box.querySelectorAll(".note-item").forEach((el) => {
    el.addEventListener("click", () => openNote(el.dataset.id));
  });
}

// ---- 数据加载 ----
async function refreshList() {
  try {
    if (state.view === "trash") {
      state.notes = await invoke("list_trash");
    } else if (state.searchQuery) {
      const hits = await invoke("search_knowledge", { query: state.searchQuery, limit: 50 });
      // 搜索命中 → 摘要卡片（用 id 关联）
      state.notes = hits.map((h) => ({ id: h.id, type: "note", title: h.snippet, tags: [], updatedAt: "", _snippet: true }));
    } else {
      const filter = {};
      if (state.typeFilter) filter.noteType = state.typeFilter;
      if (state.tagFilter) filter.tag = state.tagFilter;
      state.notes = await invoke("list_notes", { filter: Object.keys(filter).length ? filter : null });
    }
    renderList();
  } catch (e) {
    toast("加载失败: " + errText(e));
  }
}

async function refreshTags() {
  try {
    const pairs = await invoke("list_tags");
    const sel = $("tag-filter");
    const cur = state.tagFilter;
    sel.innerHTML = `<option value="">全部标签</option>` +
      pairs.map(([t, c]) => `<option value="${esc(t)}">${esc(t)} (${c})</option>`).join("");
    sel.value = cur;
  } catch { /* 忽略 */ }
}

async function refreshStats() {
  try {
    const s = await invoke("get_vault_stats");
    $("stats-text").textContent = `${s.noteCount} 篇 · 回收站 ${s.trashCount} · 标签 ${s.tagCount}`;
    $("kb-root").textContent = s.kbRoot || "";
    $("kb-root").title = s.kbRoot || "";
  } catch { /* 忽略 */ }
}

async function refreshAll() {
  await Promise.all([refreshList(), refreshTags(), refreshStats()]);
}

// ---- 打开 / 编辑 ----
async function openNote(id) {
  try {
    const [note, mtime] = await invoke("get_note_with_mtime", { id });
    state.current = note;
    state.currentMtime = mtime;
    state.editing = false;
    showViewer(note);
    updateToolbar();
  } catch (e) {
    toast("打开失败: " + errText(e));
  }
}

function showViewer(note) {
  $("empty-state").style.display = "none";
  const art = $("note-content");
  art.style.display = "block";
  const tags = (note.meta.tags || []).map((t) => `<span class="tag">#${esc(t)}</span>`).join(" ");
  const urlLine = note.meta.url ? `<p class="note-url"><a href="${esc(note.meta.url)}" target="_blank" rel="noopener">${esc(note.meta.url)}</a></p>` : "";
  art.innerHTML = `
    <h1 class="note-title">${esc(note.meta.title)}</h1>
    <div class="note-meta">${TYPE_LABEL[note.meta.type] || note.meta.type} · ${fmtDate(note.meta.updatedAt)} ${tags}</div>
    ${urlLine}
    <div class="note-body">${renderMarkdown(note.body)}</div>`;
  $("editor").style.display = "none";
  $("viewer").style.display = "block";
}

function enterEditor(note) {
  state.editing = true;
  $("viewer").style.display = "none";
  $("editor").style.display = "flex";
  $("edit-title").value = note ? note.meta.title : "";
  $("edit-tags").value = note ? (note.meta.tags || []).join(", ") : "";
  $("edit-type").value = note ? note.meta.type : "note";
  $("edit-body").value = note ? note.body : "";
  $("edit-status").textContent = "";
  $("edit-title").focus();
}

function exitEditor() {
  state.editing = false;
  $("editor").style.display = "none";
  if (state.current) {
    $("viewer").style.display = "block";
  } else {
    $("empty-state").style.display = "block";
  }
}

function buildPatchNote() {
  const base = state.current;
  const tags = $("edit-tags").value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
  return {
    meta: {
      id: base ? base.meta.id : "",
      type: $("edit-type").value,
      title: $("edit-title").value.trim(),
      tags,
      createdAt: base ? base.meta.createdAt : "",
      updatedAt: "",
    },
    body: $("edit-body").value,
    relativePath: base ? base.relativePath : "",
  };
}

async function saveNote() {
  const title = $("edit-title").value.trim();
  if (!title) { toast("标题不能为空"); return; }
  try {
    if (state.current) {
      const patch = buildPatchNote();
      const updated = await invoke("update_note", { id: state.current.meta.id, patch, mtime: state.currentMtime });
      state.current = updated;
      toast("已保存");
    } else {
      const created = await invoke("create_note", { note: buildPatchNote() });
      state.current = created;
      toast("已创建");
    }
    showViewer(state.current);
    updateToolbar();
    await refreshAll();
  } catch (e) {
    const msg = errText(e);
    $("edit-status").textContent = msg;
    if (/mtime|修改/.test(msg)) {
      // 乐观锁冲突：提示重新加载
      if (confirm("笔记已被其他进程修改，是否重新加载最新内容？（当前编辑内容将丢失）")) {
        await openNote(state.current.meta.id);
        enterEditor(state.current);
      }
    }
  }
}

// ---- 工具栏 ----
function updateToolbar() {
  const inTrash = state.view === "trash";
  $("btn-edit").style.display = state.current && !inTrash ? "" : "none";
  $("btn-delete").style.display = state.current && !inTrash ? "" : "none";
  $("btn-restore").style.display = state.current && inTrash ? "" : "none";
}

// ---- 错误提示 ----
function errText(e) {
  if (typeof e === "string") return e;
  if (e && e.message) return e.message;
  try { return JSON.stringify(e); } catch { return String(e); }
}

let toastTimer = null;
function toast(msg) {
  let el = $("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

// ---- 事件绑定 ----
let searchTimer = null;
$("search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.searchQuery = e.target.value.trim();
    refreshList();
  }, 250);
});

$("type-filter").addEventListener("change", (e) => {
  state.typeFilter = e.target.value;
  refreshList();
});
$("tag-filter").addEventListener("change", (e) => {
  state.tagFilter = e.target.value;
  refreshList();
});

$("btn-active").addEventListener("click", () => {
  state.view = "active";
  $("btn-active").classList.add("active");
  $("btn-trash").classList.remove("active");
  state.current = null;
  $("note-content").style.display = "none";
  $("empty-state").style.display = "block";
  $("editor").style.display = "none";
  updateToolbar();
  refreshList();
});
$("btn-trash").addEventListener("click", () => {
  state.view = "trash";
  $("btn-trash").classList.add("active");
  $("btn-active").classList.remove("active");
  state.current = null;
  $("note-content").style.display = "none";
  $("empty-state").style.display = "block";
  $("editor").style.display = "none";
  updateToolbar();
  refreshList();
});

$("btn-new").addEventListener("click", () => {
  state.current = null;
  enterEditor(null);
});
$("btn-edit").addEventListener("click", () => {
  if (state.current) enterEditor(state.current);
});
$("btn-cancel").addEventListener("click", () => {
  if (state.current) {
    exitEditor();
    $("viewer").style.display = "block";
  } else {
    exitEditor();
    $("empty-state").style.display = "block";
  }
});
$("btn-save").addEventListener("click", saveNote);

$("btn-delete").addEventListener("click", async () => {
  if (!state.current) return;
  if (!confirm(`删除「${state.current.meta.title}」？（移入回收站，可还原）`)) return;
  try {
    await invoke("delete_note", { id: state.current.meta.id });
    state.current = null;
    $("note-content").style.display = "none";
    $("empty-state").style.display = "block";
    updateToolbar();
    await refreshAll();
    toast("已移入回收站");
  } catch (e) { toast("删除失败: " + errText(e)); }
});

$("btn-restore").addEventListener("click", async () => {
  if (!state.current) return;
  try {
    await invoke("restore_note", { id: state.current.meta.id });
    state.current = null;
    $("note-content").style.display = "none";
    $("empty-state").style.display = "block";
    updateToolbar();
    await refreshAll();
    toast("已还原");
  } catch (e) { toast("还原失败: " + errText(e)); }
});

$("btn-choose-dir").addEventListener("click", async () => {
  try {
    const dir = await invoke("choose_dir");
    if (!dir) return;
    await invoke("set_kb_root", { path: dir });
    state.current = null;
    $("note-content").style.display = "none";
    $("empty-state").style.display = "block";
    updateToolbar();
    await refreshAll();
    toast("已切换知识库目录");
  } catch (e) { toast("切换目录失败: " + errText(e)); }
});

// Ctrl/Cmd+S 保存
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && state.editing) {
    e.preventDefault();
    saveNote();
  }
});

// ---- 启动 ----
(async function init() {
  try {
    const cfg = await invoke("get_config");
    $("kb-root").textContent = cfg.kbRoot || "";
  } catch { /* 忽略 */ }
  await refreshAll();
})();