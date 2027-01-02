//! C60/C11 单篇导出编排（Electron src/main/pdf-export.ts + ipc-handlers export:html 移植）。
//!
//! export:html = 纯 fs 编排直移（校验三连 + ExportNaming 命名——kb_core::bulk 既有移植面
//! + SafeFs 原子写）；note:exportPdf = 一频道两态（dir 有值 → 目录写入分支恒成功无对话框；
//! 缺省 → 保存对话框分支取消 null 静默）。busy 单任务锁（备份/还原任务锁同款语义）。
//!
//! 渲染替代登记（偏差）：Electron BrowserWindow.printToPDF（进程内 Chromium 打印）→
//! 系统 Edge headless --print-to-pdf（Tauri webview 无等价进程内静默打印面；Edge =
//! Windows 标配 + WebView2 运行时宿主，零新增依赖）。参数口径对等：
//! --no-pdf-header-footer ≡ displayHeaderFooter:false；printBackground = headless 默认含背景
//! （「接近阅读区」口径）；纸张 = headless 默认基线（A4 承诺为实机手工验证项——Electron
//! 「实机为隔离手工验证项」先例同款纪律）。Edge 缺失/启动失败/产物缺失 → 中文失败口径
//! 「PDF 导出失败：{原因}」（BulkReveal/C52 错误口径）。

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

use kb_core::bulk::{sanitize_file_stem, unique_file_name};
use kb_core::safe_fs::atomic_write;
use kb_core::CoreError;
use serde::{Deserialize, Serialize};

// ---- 频道载荷（ipc.ts ExportHtmlPayload/ExportHtmlResult/NoteExportPdfPayload 同形）----

/// export:html 载荷（渲染层 assembleExportHtml 装配产物——dir 经 dialog:chooseDir 选定）。
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportHtmlPayloadRust {
    /// 导出目录（绝对路径；trim 空 → 校验拒绝）。
    #[serde(default)]
    pub dir: String,
    /// 笔记 id（命名回退基准：标题清洗为空时用）。
    #[serde(default)]
    pub note_id: String,
    /// 笔记标题（sanitize_file_stem 清洗为文件名主干）。
    #[serde(default)]
    pub title: String,
    /// 完整自包含 HTML 文档字符串（空 → 校验拒绝）。
    #[serde(default)]
    pub html: String,
}

/// export:html 响应：落盘文件名（同名序号惯例由 unique_file_name 保证）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportHtmlResultRust {
    pub file_name: String,
}

/// note:exportPdf 响应：落盘文件名（null = 用户取消保存对话框——静默信封语义在 KbApi 注释；
/// 渲染层 kb.ts exportPdf 消费形态 {fileName} | null 对拍）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportPdfResultRust {
    pub file_name: String,
}

/// note:exportPdf 载荷（渲染层装配产物；lastDir = 会话记忆；dir 有值 = 目录写入分支）。
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NoteExportPdfPayloadRust {
    /// 笔记标题（sanitize_file_stem 清洗为文件名主干）。
    #[serde(default)]
    pub title: String,
    /// 笔记 id（命名回退基准）。
    #[serde(default)]
    pub note_id: String,
    /// 完整自包含 HTML 文档字符串（空 → 校验拒绝，export:html 同款口径）。
    #[serde(default)]
    pub html: String,
    /// 导出目录（会话记忆；缺省回退用户主目录）。
    #[serde(default)]
    pub last_dir: Option<String>,
    /// 目录写入分支（批量 PDF——dir 有值无对话框直接落盘；缺省 = 保存对话框分支）。
    #[serde(default)]
    pub dir: Option<String>,
}

// ---- export:html（纯 fs 编排——ipc-handlers 1294-1322 直移）----

/// exportHtml 移植：校验三连（目录无效/内容为空/目录不存在）+ 命名（标题清洗 + .html
/// 既有名扫描小写不敏感 + 同名序号）+ SafeFs 原子写。
pub fn export_html(payload: &ExportHtmlPayloadRust) -> Result<ExportHtmlResultRust, CoreError> {
    let dir = payload.dir.trim();
    if dir.is_empty() {
        return Err(CoreError::Validation("导出目录无效".into()));
    }
    if payload.html.is_empty() {
        return Err(CoreError::Validation("导出内容为空".into()));
    }
    let dir_path = Path::new(dir);
    match std::fs::metadata(dir_path) {
        Ok(m) if m.is_dir() => {}
        _ => return Err(CoreError::Validation("导出目录不存在".into())),
    }
    let stem = sanitize_file_stem(&payload.title, &payload.note_id);
    // 同名集合扫描（失败按空集容错——scanDir catch(() => []) 同款）
    let taken: HashSet<String> = std::fs::read_dir(dir_path)
        .map(|rd| {
            rd.filter_map(|e| e.ok())
                .filter_map(|e| e.file_name().into_string().ok())
                .filter(|n| n.to_lowercase().ends_with(".html"))
                .map(|n| n.to_lowercase())
                .collect()
        })
        .unwrap_or_default();
    let file_name = unique_file_name(&stem, &taken, ".html");
    atomic_write(&dir_path.join(&file_name), payload.html.as_bytes())?;
    Ok(ExportHtmlResultRust { file_name })
}

// ---- note:exportPdf（一频道两态——pdf-export.ts 移植）----

/// 模块级单任务锁（备份/还原任务锁同款语义；占用中拒绝——终态必释放）。
static PDF_BUSY: AtomicBool = AtomicBool::new(false);
/// 临时文件序号（同毫秒 ts 碰撞防御——批量串行逐篇独立 tmp 路径，D4⑤）。
static TMP_SEQ: AtomicU32 = AtomicU32::new(0);

/// 错误 → 中文原因（BulkReveal/C52 错误口径：detail 非空包中文外壳，空则裸文案）。
fn pdf_failure_message(detail: &str) -> String {
    if detail.is_empty() { "PDF 导出失败".to_string() } else { format!("PDF 导出失败：{detail}") }
}

fn home_dir() -> String {
    std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or_default()
}

fn now_millis() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

/// 共用编排（Electron exportPdfFromHtml/exportPdfToDir 同款纪律全复用）：
/// 临时文件写入 → render（打印）→ 命名（dir 扫描 .pdf 同名集合小写不敏感 + 序号）→
/// 落盘（dir_choice 有值 = 直接落盘；None = pick_save 对话框——None 取消静默）→
/// finally 清理必达红线（tmp rm——成功/失败/取消三路径）。
/// dir_choice: Some(dir) = 目录写入分支；None = last_dir.trim() ?? home 对话框分支。
fn export_pdf_inner(
    title: &str,
    note_id: &str,
    html: &str,
    last_dir: &str,
    dir_choice: Option<&str>,
    render: &dyn Fn(&Path) -> Result<Vec<u8>, String>,
    pick_save: Option<&dyn Fn(&Path) -> Option<PathBuf>>,
) -> Result<Option<String>, CoreError> {
    let seq = TMP_SEQ.fetch_add(1, Ordering::Relaxed) + 1;
    let tmp_path = std::env::temp_dir().join(format!("kb-export-{}-{}-{}.html", std::process::id(), now_millis(), seq));
    // 编排主体（错误统一 String 终态文案——pdf_failure_message 单点包裹语义等价 catch 层）
    let outcome: Result<Option<String>, String> = (|| {
        atomic_write(&tmp_path, html.as_bytes()).map_err(|e| pdf_failure_message(&e.to_string()))?;
        let pdf = render(&tmp_path).map_err(|d| pdf_failure_message(&d))?;
        // 命名职责留主进程：标题清洗（空回退笔记 id）+ dir 目录扫描同名集合（小写不敏感）+ 序号
        let dir_str = match dir_choice {
            Some(d) => d.to_string(),
            None => {
                let last = last_dir.trim();
                if !last.is_empty() { last.to_string() } else { home_dir() }
            }
        };
        let dir_path = Path::new(&dir_str);
        let taken: HashSet<String> = std::fs::read_dir(dir_path)
            .map(|rd| {
                rd.filter_map(|e| e.ok())
                    .filter_map(|e| e.file_name().into_string().ok())
                    .filter(|n| n.to_lowercase().ends_with(".pdf"))
                    .map(|n| n.to_lowercase())
                    .collect()
            })
            .unwrap_or_default();
        let stem = sanitize_file_stem(title, note_id);
        let file_name = unique_file_name(&stem, &taken, ".pdf");
        match dir_choice {
            // 目录写入分支：产物直接落用户选定目录（库外产物零新增目录——无对话框分支）
            Some(_) => {
                atomic_write(&dir_path.join(&file_name), &pdf).map_err(|e| pdf_failure_message(&e.to_string()))?;
                Ok(Some(file_name))
            }
            // 对话框分支：取消 → None 静默（dialog cancel 语义不落错误）；确认 → 落盘
            // （filePath 缺省回退规划路径——防御式，pick_save Some 即用户选定）
            None => {
                let pick = pick_save.expect("对话框分支必携 pick_save");
                let default_path = dir_path.join(&file_name);
                match pick(&default_path) {
                    None => Ok(None),
                    Some(chosen) => {
                        atomic_write(&chosen, &pdf).map_err(|e| pdf_failure_message(&e.to_string()))?;
                        Ok(Some(file_name))
                    }
                }
            }
        }
    })();
    // finally 清理必达红线：临时文件 rm（成功/失败/取消三路径——防泄漏）
    let _ = std::fs::remove_file(&tmp_path);
    outcome.map_err(CoreError::Internal)
}

/// note:exportPdf 命令入口（薄委托——html 空校验 + busy 锁 + 两态分流）。
/// render/pick_save 为依赖注入缝（实机 = Edge headless + tauri 对话框；单测 = 替身钉死编排）。
pub fn note_export_pdf(
    payload: &NoteExportPdfPayloadRust,
    render: &dyn Fn(&Path) -> Result<Vec<u8>, String>,
    pick_save: &dyn Fn(&Path) -> Option<PathBuf>,
) -> Result<Option<String>, CoreError> {
    if payload.html.is_empty() {
        return Err(CoreError::Validation("导出内容为空".into())); // export:html 同款校验口径
    }
    // busy 占用拒绝（compare_exchange 单任务锁——finally 必释放于本函数尾）
    if PDF_BUSY
        .compare_exchange(false, true, Ordering::AcqRel, Ordering::Acquire)
        .is_err()
    {
        return Err(CoreError::Validation("已有 PDF 导出任务进行中".into()));
    }
    let dir_choice = payload.dir.as_deref().map(str::trim).filter(|d| !d.is_empty());
    let result = match dir_choice {
        // C69 一频道两态分流：dir 有值 → 目录写入分支（恒成功语义——取消在渲染层篇间检查点表达）
        Some(d) => export_pdf_inner(&payload.title, &payload.note_id, &payload.html, "", Some(d), render, None),
        // 缺省 → 保存对话框分支（现状零回归）
        None => export_pdf_inner(
            &payload.title,
            &payload.note_id,
            &payload.html,
            payload.last_dir.as_deref().unwrap_or(""),
            None,
            render,
            Some(pick_save),
        ),
    };
    PDF_BUSY.store(false, Ordering::Release);
    result
}

// ---- 实机渲染面（Edge headless——依赖注入缝的缺省实现）----

/// Edge 可执行发现：标准双路径（x86 优先——Windows 标配安装位；注册表 App Paths 读取省略，
/// 双路径覆盖充分）。
fn find_edge() -> Option<PathBuf> {
    for candidate in [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ] {
        let p = PathBuf::from(candidate);
        if p.is_file() {
            return Some(p);
        }
    }
    None
}

/// Edge headless print-to-pdf（渲染替代登记的实机实现——tmp HTML → PDF 字节）。
pub fn render_pdf_edge(tmp_html: &Path) -> Result<Vec<u8>, String> {
    let edge = find_edge().ok_or_else(|| "未找到 Microsoft Edge（PDF 打印引擎不可用）".to_string())?;
    let out = tmp_html.with_extension("pdf");
    let _ = std::fs::remove_file(&out); // 同名残留防御
    let file_url = url::Url::from_file_path(tmp_html).map_err(|_| "临时文件路径无效".to_string())?;
    let status = Command::new(&edge)
        .args([
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer", // displayHeaderFooter:false 对等
            &format!("--print-to-pdf={}", out.display()),
            file_url.as_str(),
        ])
        .status()
        .map_err(|e| format!("Edge 启动失败: {e}"))?;
    if !status.success() {
        return Err(format!("Edge 打印进程异常退出: {status}"));
    }
    let bytes = std::fs::read(&out).map_err(|e| format!("打印产物缺失: {e}"))?;
    let _ = std::fs::remove_file(&out);
    if bytes.is_empty() {
        return Err("打印产物为空".to_string());
    }
    Ok(bytes)
}

// ---- 测试（替身注入钉死编排——零真实 Edge 零真实对话框；Electron PdfExportDeps mock 同款纪律）----

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)]

    use super::*;

    /// 系统 temp 目录断言临界区（pdf 测试并行执行——kb-export-* 残留计数会互见在途
    /// 临时文件；触及 temp 断言的测试以此锁串行化临界段）。
    static TEMP_CRITICAL: std::sync::Mutex<()> = std::sync::Mutex::new(());

    fn fake_render(tag: &'static str) -> impl Fn(&Path) -> Result<Vec<u8>, String> {
        move |_tmp: &Path| Ok(format!("%PDF-1.4 fake {tag}").into_bytes())
    }

    fn failing_render(msg: &'static str) -> impl Fn(&Path) -> Result<Vec<u8>, String> {
        move |_tmp: &Path| Err(msg.to_string())
    }

    fn payload_dir(title: &str, dir: &str) -> NoteExportPdfPayloadRust {
        NoteExportPdfPayloadRust {
            title: title.into(),
            note_id: "n-1".into(),
            html: "<html><body>x</body></html>".into(),
            last_dir: None,
            dir: Some(dir.into()),
        }
    }

    #[test]
    fn export_html_校验三连() {
        let mut p = ExportHtmlPayloadRust { dir: "  ".into(), note_id: "n".into(), title: "t".into(), html: "<html/>".into() };
        assert_eq!(export_html(&p).unwrap_err().to_string(), "导出目录无效");
        p.dir = "x".into();
        p.html = String::new();
        assert_eq!(export_html(&p).unwrap_err().to_string(), "导出内容为空");
        let dir = tempfile::tempdir().unwrap();
        p.html = "<html/>".into();
        p.dir = dir.path().join("不存在").to_string_lossy().to_string();
        assert_eq!(export_html(&p).unwrap_err().to_string(), "导出目录不存在");
    }

    #[test]
    fn export_html_命名序号与原子写() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join("报告.html"), b"old").unwrap();
        let p = ExportHtmlPayloadRust {
            dir: dir.path().to_string_lossy().to_string(),
            note_id: "n-1".into(),
            title: "报告".into(),
            html: "<html>新内容</html>".into(),
        };
        let r = export_html(&p).unwrap();
        assert_eq!(r.file_name, "报告 (2).html", "同名占用 → 序号 (2)");
        let written = std::fs::read(dir.path().join("报告 (2).html")).unwrap();
        assert_eq!(written, b"<html>\xe6\x96\xb0\xe5\x86\x85\xe5\xae\xb9</html>", "原子写字节级");
        assert_eq!(std::fs::read(dir.path().join("报告.html")).unwrap(), b"old", "既有文件零触碰");
    }

    #[test]
    fn export_html_空标题回退_id() {
        let dir = tempfile::tempdir().unwrap();
        let p = ExportHtmlPayloadRust {
            dir: dir.path().to_string_lossy().to_string(),
            note_id: "fallback-id".into(),
            title: "   ".into(),
            html: "<html/>".into(),
        };
        let r = export_html(&p).unwrap();
        assert_eq!(r.file_name, "fallback-id.html", "标题清洗空 → id 回退");
    }

    #[test]
    fn pdf_目录分支_恒成功_命名序号() {
        let _guard = TEMP_CRITICAL.lock().unwrap_or_else(|e| e.into_inner());
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join("a.pdf"), b"old").unwrap();
        let p = payload_dir("a", &dir.path().to_string_lossy());
        let render = fake_render("dir");
        let r = note_export_pdf(&p, &render, &|_| None).unwrap();
        assert_eq!(r, Some("a (2).pdf".to_string()), "目录分支恒 Some(fileName)");
        let written = std::fs::read(dir.path().join("a (2).pdf")).unwrap();
        assert_eq!(written, b"%PDF-1.4 fake dir", "产物字节落盘");
        assert_eq!(std::fs::read(dir.path().join("a.pdf")).unwrap(), b"old", "既有文件零触碰");
    }

    #[test]
    fn pdf_对话框取消_静默_null() {
        let _guard = TEMP_CRITICAL.lock().unwrap_or_else(|e| e.into_inner());
        let dir = tempfile::tempdir().unwrap();
        let p = NoteExportPdfPayloadRust {
            title: "b".into(),
            note_id: "n-1".into(),
            html: "<html/>".into(),
            last_dir: Some(dir.path().to_string_lossy().to_string()),
            dir: None,
        };
        let render = fake_render("dialog");
        let r = note_export_pdf(&p, &render, &|_| None).unwrap();
        assert_eq!(r, None, "取消 → null 静默（dialog cancel 语义不落错误）");
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0, "取消零落盘");
    }

    #[test]
    fn pdf_对话框确认_default_path_与落盘() {
        let _guard = TEMP_CRITICAL.lock().unwrap_or_else(|e| e.into_inner());
        let dir = tempfile::tempdir().unwrap();
        let p = NoteExportPdfPayloadRust {
            title: "b".into(),
            note_id: "n-1".into(),
            html: "<html/>".into(),
            last_dir: Some(dir.path().to_string_lossy().to_string()),
            dir: None,
        };
        let render = fake_render("confirm");
        let chosen = dir.path().join("用户选定.pdf");
        let picked = chosen.clone();
        let r = note_export_pdf(&p, &render, &|default: &Path| {
            // defaultPath = join(lastDir, 规划文件名)——命名规划消费面
            assert!(default.to_string_lossy().ends_with("b.pdf"), "defaultPath 规划名: {}", default.to_string_lossy());
            Some(picked.clone())
        })
        .unwrap();
        assert_eq!(r, Some("b.pdf".to_string()));
        assert_eq!(std::fs::read(chosen).unwrap(), b"%PDF-1.4 fake confirm", "用户选定路径落盘");
    }

    #[test]
    fn pdf_渲染失败_中文口径_清理必达() {
        let _guard = TEMP_CRITICAL.lock().unwrap_or_else(|e| e.into_inner());
        let dir = tempfile::tempdir().unwrap();
        let p = payload_dir("c", &dir.path().to_string_lossy());
        let err = note_export_pdf(&p, &failing_render("boom"), &|_| None).unwrap_err();
        assert_eq!(err.code(), "INTERNAL");
        // CoreError::Internal Display 约定带「内部错误: 」前缀（全代码库 e.to_string() 信封惯例）
        // ——失败中文口径以后缀逐字判别。
        assert!(err.to_string().ends_with("PDF 导出失败：boom"), "失败中文口径: {}", err.to_string());
        // 清理必达：busy 已释放（后续调用不再 busy 拒绝——终态必达红线数据面）
        let render = fake_render("after");
        assert!(note_export_pdf(&p, &render, &|_| None).is_ok(), "busy 锁已释放");
    }

    #[test]
    fn pdf_html空_校验拒绝() {
        let p = NoteExportPdfPayloadRust { title: "t".into(), note_id: "n".into(), html: String::new(), last_dir: None, dir: None };
        assert_eq!(note_export_pdf(&p, &failing_render("x"), &|_| None).unwrap_err().to_string(), "导出内容为空");
    }

    #[test]
    fn pdf_busy_占用拒绝() {
        let dir = tempfile::tempdir().unwrap();
        let p = payload_dir("d", &dir.path().to_string_lossy());
        PDF_BUSY.store(true, Ordering::SeqCst);
        let err = note_export_pdf(&p, &failing_render("x"), &|_| None).unwrap_err();
        PDF_BUSY.store(false, Ordering::SeqCst);
        assert_eq!(err.to_string(), "已有 PDF 导出任务进行中", "busy 占用中文拒绝逐字");
    }

    #[test]
    fn pdf_tmp_清理_零残留() {
        let _guard = TEMP_CRITICAL.lock().unwrap_or_else(|e| e.into_inner());
        let dir = tempfile::tempdir().unwrap();
        let p = payload_dir("e", &dir.path().to_string_lossy());
        let render = fake_render("cleanup");
        note_export_pdf(&p, &render, &|_| None).unwrap();
        let residue = std::fs::read_dir(std::env::temp_dir())
            .unwrap()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_name().to_string_lossy().starts_with("kb-export-"))
            .count();
        assert_eq!(residue, 0, "成功路径 tmp 清理必达（零残留）");
    }
}