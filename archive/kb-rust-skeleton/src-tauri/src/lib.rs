//! 本地笔记本知识库桌面应用（Rust + Tauri 重构版）。
//! IPC 命令封装 kb-core 服务；前端为零构建原生 HTML/JS。

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::{Arc, Mutex};

use tauri::Manager;

use kb_core::error::Result;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::search::SearchService;
use kb_core::tag_service::TagService;
use kb_core::types::{Note, NoteSummary, NoteType, SearchHit};
use kb_core::vault::{MediaLayout, VaultService};
use serde::{Deserialize, Serialize};

/// 应用状态：core 服务集合 + 知识库根目录。
struct AppState {
    notes: Arc<NoteService>,
    search: Arc<SearchService>,
    tags: Arc<TagService>,
    kb_root: String,
}

/// 应用配置（<appConfigDir>/config.json）。
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct AppConfig {
    kb_root: String,
}

fn config_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    app.path()
        .app_config_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."))
        .join("config.json")
}

fn load_config(app: &tauri::AppHandle) -> AppConfig {
    let path = config_path(app);
    if path.exists() {
        if let Ok(raw) = std::fs::read_to_string(&path) {
            if let Ok(cfg) = serde_json::from_str::<AppConfig>(&raw) {
                if !cfg.kb_root.is_empty() {
                    return cfg;
                }
            }
        }
    }
    // 默认：应用配置目录下的 kb-data（独立于 Electron 版数据，零触碰）
    let default_root = app
        .path()
        .app_config_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."))
        .join("kb-data");
    AppConfig {
        kb_root: default_root.to_string_lossy().to_string(),
    }
}

fn save_config(app: &tauri::AppHandle, cfg: &AppConfig) {
    let path = config_path(app);
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(cfg) {
        let _ = std::fs::write(&path, json);
    }
}

fn build_state(app: &tauri::AppHandle) -> AppState {
    let cfg = load_config(app);
    let vault = VaultService::new(&cfg.kb_root, MediaLayout::Fixed).unwrap();
    let _ = vault.init();
    let notes = Arc::new(NoteService::new(vault));
    let index_dir = app
        .path()
        .app_config_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."))
        .join("index");
    let search = Arc::new(SearchService::new(
        notes.clone(),
        index_dir.to_string_lossy().as_ref(),
    ));
    let tags = Arc::new(TagService::new(notes.clone()));
    AppState {
        notes,
        search,
        tags,
        kb_root: cfg.kb_root,
    }
}

// ---- IPC 命令 ----

#[tauri::command]
fn get_config(app: tauri::AppHandle) -> AppConfig {
    load_config(&app)
}

#[tauri::command]
fn set_kb_root(app: tauri::AppHandle, path: String, state: tauri::State<Mutex<AppState>>) -> Result<String> {
    let vault = VaultService::new(&path, MediaLayout::Fixed)?;
    vault.init()?;
    let mut cfg = load_config(&app);
    cfg.kb_root = path.clone();
    save_config(&app, &cfg);
    // 重建服务
    let notes = Arc::new(NoteService::new(vault));
    let index_dir = app
        .path()
        .app_config_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."))
        .join("index");
    let search = Arc::new(SearchService::new(notes.clone(), index_dir.to_string_lossy().as_ref()));
    let tags = Arc::new(TagService::new(notes.clone()));
    if let Ok(mut s) = state.lock() {
        s.notes = notes;
        s.search = search;
        s.tags = tags;
        s.kb_root = path.clone();
    }
    Ok(path)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct NoteFilter {
    #[serde(default)]
    note_type: Option<String>,
    #[serde(default)]
    tag: Option<String>,
}

#[tauri::command]
fn list_notes(state: tauri::State<Mutex<AppState>>, filter: Option<NoteFilter>) -> Result<Vec<NoteSummary>> {
    let s = state.lock().unwrap();
    let mut notes = s.notes.list_all()?;
    if let Some(f) = &filter {
        if let Some(t) = &f.note_type {
            if let Some(nt) = NoteType::parse(t) {
                notes.retain(|n| n.meta.note_type == nt);
            }
        }
        if let Some(tag) = &f.tag {
            notes.retain(|n| n.meta.tags.iter().any(|t| t == tag));
        }
    }
    Ok(notes.iter().map(NoteSummary::from_note).collect())
}

#[tauri::command]
fn get_note(state: tauri::State<Mutex<AppState>>, id: String) -> Result<Note> {
    let s = state.lock().unwrap();
    s.notes.read(&id)
}

/// mtime 为 u64 纳秒（~1.7e18），超出 JS Number 安全整数范围，IPC 层用字符串传递。
#[tauri::command]
fn get_note_with_mtime(state: tauri::State<Mutex<AppState>>, id: String) -> Result<(Note, String)> {
    let s = state.lock().unwrap();
    let r = s.notes.read_with_mtime(&id)?;
    Ok((r.note, r.mtime.to_string()))
}

#[tauri::command]
fn create_note(state: tauri::State<Mutex<AppState>>, note: Note) -> Result<Note> {
    let s = state.lock().unwrap();
    let created = s.notes.create(&note, &WriteOptions::default())?;
    let _ = s.search.reindex_doc(&created.meta.id);
    Ok(created)
}

#[tauri::command]
fn update_note(state: tauri::State<Mutex<AppState>>, id: String, patch: Note, mtime: String) -> Result<Note> {
    let s = state.lock().unwrap();
    let mtime: u64 = mtime
        .parse()
        .map_err(|_| kb_core::error::CoreError::Validation("mtime 参数非法".into()))?;
    let updated = s.notes.update(&id, &patch, mtime)?;
    let _ = s.search.reindex_doc(&id);
    Ok(updated)
}

#[tauri::command]
fn delete_note(state: tauri::State<Mutex<AppState>>, id: String) -> Result<()> {
    let s = state.lock().unwrap();
    s.notes.delete(&id)?;
    let _ = s.search.reindex_doc(&id);
    Ok(())
}

#[tauri::command]
fn restore_note(state: tauri::State<Mutex<AppState>>, id: String) -> Result<Note> {
    let s = state.lock().unwrap();
    let note = s.notes.restore(&id)?;
    let _ = s.search.reindex_doc(&id);
    Ok(note)
}

#[tauri::command]
fn list_trash(state: tauri::State<Mutex<AppState>>) -> Result<Vec<NoteSummary>> {
    let s = state.lock().unwrap();
    let notes = s.notes.list_trash()?;
    Ok(notes.iter().map(NoteSummary::from_note).collect())
}

#[tauri::command]
fn search_knowledge(state: tauri::State<Mutex<AppState>>, query: String, limit: Option<u64>) -> Result<Vec<SearchHit>> {
    let s = state.lock().unwrap();
    s.search.search(&query, limit.unwrap_or(50) as usize)
}

#[tauri::command]
fn list_tags(state: tauri::State<Mutex<AppState>>) -> Result<Vec<(String, u32)>> {
    let s = state.lock().unwrap();
    let counter = s.tags.count_by_tag()?;
    let mut items: Vec<(String, u32)> = counter.into_iter().collect();
    items.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    Ok(items)
}

#[tauri::command]
fn get_vault_stats(state: tauri::State<Mutex<AppState>>) -> Result<serde_json::Value> {
    let s = state.lock().unwrap();
    let notes = s.notes.list_all()?;
    let trash = s.notes.list_trash()?;
    let tags = s.tags.count_by_tag()?;
    Ok(serde_json::json!({
        "noteCount": notes.len(),
        "trashCount": trash.len(),
        "tagCount": tags.len(),
        "kbRoot": s.kb_root
    }))
}

#[tauri::command]
fn choose_dir(app: tauri::AppHandle) -> Option<String> {
    use tauri_plugin_dialog::DialogExt;
    app.dialog()
        .file()
        .blocking_pick_folder()
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().to_string())
}

pub fn run() {
    // 占位状态：setup() 立即用 build_state() 替换（指向真实 kbRoot）
    let placeholder_vault = VaultService::new(".", MediaLayout::Fixed).unwrap();
    let placeholder_notes = Arc::new(NoteService::new(placeholder_vault));
    let placeholder = AppState {
        notes: placeholder_notes.clone(),
        search: Arc::new(SearchService::new(placeholder_notes.clone(), ".")),
        tags: Arc::new(TagService::new(placeholder_notes)),
        kb_root: String::new(),
    };
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Mutex::new(placeholder))
        .invoke_handler(tauri::generate_handler![
            get_config,
            set_kb_root,
            list_notes,
            get_note,
            get_note_with_mtime,
            create_note,
            update_note,
            delete_note,
            restore_note,
            list_trash,
            search_knowledge,
            list_tags,
            get_vault_stats,
            choose_dir
        ])
        .setup(|app| {
            let state = build_state(app.handle());
            *app.state::<Mutex<AppState>>().lock().unwrap() = state;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
