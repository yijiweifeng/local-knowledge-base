//! YAML front-matter 解析与序列化（与 Electron 版 src/core/frontmatter.ts 对齐）。
//!
//! 序列化按键序手工生成 YAML（保证 diff 稳定）；解析针对本应用受控格式
//! （扁平 key: value + flow 数组 + 双引号转义字符串 + 原生标量）。
//! 固定键顺序：id, type, title, tags, url, summary, favicon, createdAt, updatedAt；
//! 自定义键段置固定键段之后、按字母序（BTreeMap 天然保证）。

use std::collections::BTreeMap;

use crate::error::{CoreError, Result};
use crate::types::{CustomAttrValue, FrontMatter, NoteType};

/// 固定键集合（自定义键碰撞禁止判定）。
const FIXED_KEYS: [&str; 9] = [
    "id",
    "type",
    "title",
    "tags",
    "url",
    "summary",
    "favicon",
    "createdAt",
    "updatedAt",
];

/// 自定义属性键名形态：kebab-case 小写 ASCII。
fn is_valid_custom_key(key: &str) -> bool {
    if key.len() < 2 || key.len() > 64 {
        return false;
    }
    if FIXED_KEYS.contains(&key) {
        return false;
    }
    if key.starts_with("custom-kb-") {
        return false;
    }
    // /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
    let bytes = key.as_bytes();
    if !bytes[0].is_ascii_lowercase() {
        return false;
    }
    let mut prev_hyphen = false;
    for &b in &bytes[1..] {
        let ok = b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-';
        if !ok {
            return false;
        }
        if b == b'-' {
            if prev_hyphen {
                return false;
            }
            prev_hyphen = true;
        } else {
            prev_hyphen = false;
        }
    }
    !prev_hyphen && !key.ends_with('-')
}

/// 自定义属性单值严校验。
fn validate_custom_value(key: &str, value: &CustomAttrValue) -> Result<()> {
    match value {
        CustomAttrValue::String(s) => {
            if s.chars().count() > 500 {
                return Err(CoreError::Validation(format!("属性值超长: {key}（上限 500 字）")));
            }
            if s.chars().any(|c| (c as u32) <= 0x1F || (0x7F..=0x9F).contains(&(c as u32))) {
                return Err(CoreError::Validation(format!(
                    "属性值不合法: {key}（不得包含控制字符——多行内容属正文）"
                )));
            }
            Ok(())
        }
        CustomAttrValue::Number(n) => {
            if !n.is_finite() || n.abs() > 1e15 {
                return Err(CoreError::Validation(format!(
                    "属性值不合法: {key}（须为有限数且绝对值不超过 1e15）"
                )));
            }
            Ok(())
        }
        CustomAttrValue::Bool(_) => Ok(()),
    }
}

/// YAML 字符串值转义（双引号风格）。
fn yaml_quote(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 2);
    out.push('"');
    for c in value.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\r' => out.push_str("\\r"),
            '\n' => out.push_str("\\n"),
            _ => out.push(c),
        }
    }
    out.push('"');
    out
}

/// 解析双引号 YAML 字符串（含转义）。输入须以引号开头。
fn parse_quoted(s: &str) -> Option<String> {
    let s = s.strip_prefix('"')?;
    let mut out = String::new();
    let mut chars = s.chars();
    loop {
        match chars.next() {
            None => return None, // 未闭合
            Some('\\') => match chars.next()? {
                '\\' => out.push('\\'),
                '"' => out.push('"'),
                'r' => out.push('\r'),
                'n' => out.push('\n'),
                't' => out.push('\t'),
                other => {
                    out.push('\\');
                    out.push(other);
                }
            },
            Some('"') => break,
            Some(c) => out.push(c),
        }
    }
    Some(out)
}

/// 解析 YAML 标量值：引号字符串 / flow 数组 / 原生标量 / 裸字符串。
/// pub(crate)：导入宽限解析（import.rs adopt_fields）复用同口径。
pub(crate) enum YamlValue {
    Str(String),
    Array(Vec<String>),
    Number(f64),
    Bool(bool),
}

pub(crate) fn parse_yaml_value(raw: &str) -> YamlValue {
    let trimmed = raw.trim();
    if trimmed.starts_with('"') {
        if let Some(s) = parse_quoted(trimmed) {
            return YamlValue::Str(s);
        }
    }
    if trimmed.starts_with('[') && trimmed.ends_with(']') {
        let inner = &trimmed[1..trimmed.len() - 1];
        let mut arr = Vec::new();
        if !inner.trim().is_empty() {
            for part in split_flow(inner) {
                let p = part.trim();
                if p.starts_with('"') {
                    if let Some(s) = parse_quoted(p) {
                        arr.push(s);
                    }
                } else {
                    arr.push(p.to_string());
                }
            }
        }
        return YamlValue::Array(arr);
    }
    if trimmed == "true" {
        return YamlValue::Bool(true);
    }
    if trimmed == "false" {
        return YamlValue::Bool(false);
    }
    if let Ok(n) = trimmed.parse::<f64>() {
        if n.is_finite() {
            return YamlValue::Number(n);
        }
    }
    YamlValue::Str(trimmed.to_string())
}

/// 按 `, ` 切分 flow 数组（尊重引号内逗号）。
fn split_flow(inner: &str) -> Vec<String> {
    let mut parts = Vec::new();
    let mut current = String::new();
    let mut in_quote = false;
    let mut chars = inner.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '"' => {
                in_quote = !in_quote;
                current.push(c);
            }
            '\\' if in_quote => {
                current.push(c);
                if let Some(next) = chars.next() {
                    current.push(next);
                }
            }
            ',' if !in_quote => {
                parts.push(std::mem::take(&mut current));
            }
            _ => current.push(c),
        }
    }
    if !current.trim().is_empty() {
        parts.push(current);
    }
    parts
}

/// 标签规范化：去空、去重、trim。
pub fn normalize_tags(tags: &[String]) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for item in tags {
        let tag = item.trim();
        if !tag.is_empty() && !result.iter().any(|t| t == tag) {
            result.push(tag.to_string());
        }
    }
    result
}

/// parse_full 的返回结构：front-matter 元数据 + 正文。
#[derive(Debug, Clone)]
pub struct ParsedNoteFile {
    pub meta: FrontMatter,
    pub body: String,
}

/// FrontmatterCodec：解析 / 序列化 / 构造 / 校验。
pub struct FrontmatterCodec;

impl FrontmatterCodec {
    /// 解析 .md 原文，返回元数据 + 正文（严格校验）。
    pub fn parse_full(raw: &str) -> Result<ParsedNoteFile> {
        let lines: Vec<&str> = raw.lines().collect();
        if lines.is_empty() || lines[0].trim() != "---" {
            return Err(CoreError::Validation("front-matter 缺失或不是对象".into()));
        }
        // 定位闭合 ---
        let close_idx = lines
            .iter()
            .enumerate()
            .skip(1)
            .find(|(_, line)| line.trim() == "---")
            .map(|(i, _)| i)
            .ok_or_else(|| CoreError::Validation("front-matter 未闭合".into()))?;
        // 解析键值对（lines[1..close_idx]）
        let mut key_values: Vec<(String, String)> = Vec::new();
        for line in &lines[1..close_idx] {
            if line.trim().is_empty() || line.trim_start().starts_with('#') {
                continue;
            }
            if let Some(colon) = line.find(':') {
                let key = line[..colon].trim().to_string();
                let value = line[colon + 1..].trim().to_string();
                if !key.is_empty() {
                    key_values.push((key, value));
                }
            }
        }
        // 正文：闭合 --- 之后的内容（去掉首个空行）
        let mut body = lines[close_idx + 1..].join("\n");
        if let Some(stripped) = body.strip_prefix("\r\n").or_else(|| body.strip_prefix('\n')) {
            body = stripped.to_string();
        }
        let meta = Self::normalize_meta(&key_values)?;
        Ok(ParsedNoteFile { meta, body })
    }

    /// 校验并规范化 front-matter 键值对。
    fn normalize_meta(key_values: &[(String, String)]) -> Result<FrontMatter> {
        let get = |key: &str| key_values.iter().find(|(k, _)| k == key).map(|(_, v)| v);

        let id = get("id").filter(|s| !s.is_empty()).cloned();
        let id = match id {
            Some(v) => match parse_yaml_value(&v) {
                YamlValue::Str(s) if !s.is_empty() => s,
                _ => return Err(CoreError::Validation("front-matter 缺少 id".into())),
            },
            None => return Err(CoreError::Validation("front-matter 缺少 id".into())),
        };

        let type_str = get("type").cloned().unwrap_or_default();
        let note_type = match parse_yaml_value(&type_str) {
            YamlValue::Str(s) => NoteType::parse(&s)
                .ok_or_else(|| CoreError::Validation(format!("front-matter type 非法: {s}")))?,
            _ => return Err(CoreError::Validation(format!("front-matter type 非法: {type_str}"))),
        };

        let title = get("title").cloned().unwrap_or_default();
        let title = match parse_yaml_value(&title) {
            YamlValue::Str(s) => {
                let t = s.trim();
                if t.is_empty() {
                    return Err(CoreError::Validation("front-matter 缺少 title".into()));
                }
                t.to_string()
            }
            _ => return Err(CoreError::Validation("front-matter 缺少 title".into())),
        };

        let created_at = Self::normalize_timestamp(get("createdAt"), "createdAt")?;
        let updated_at = Self::normalize_timestamp(get("updatedAt"), "updatedAt")?;

        let tags = match get("tags") {
            Some(v) => match parse_yaml_value(v) {
                YamlValue::Array(arr) => normalize_tags(&arr),
                _ => Vec::new(),
            },
            None => Vec::new(),
        };

        let mut meta = FrontMatter {
            id,
            note_type,
            title,
            tags,
            url: None,
            summary: None,
            favicon: None,
            created_at,
            updated_at,
            custom: None,
        };

        for key in ["url", "summary", "favicon"] {
            if let Some(v) = get(key) {
                if let YamlValue::Str(s) = parse_yaml_value(v) {
                    if !s.is_empty() {
                        match key {
                            "url" => meta.url = Some(s),
                            "summary" => meta.summary = Some(s),
                            _ => meta.favicon = Some(s),
                        }
                    }
                }
            }
        }

        // 自定义属性宽读：非固定键 + 合法键名 + 合法值类型；非法剔除不抛错。
        let mut custom: BTreeMap<String, CustomAttrValue> = BTreeMap::new();
        for (key, value) in key_values {
            if FIXED_KEYS.contains(&key.as_str()) {
                continue;
            }
            if !is_valid_custom_key(key) {
                continue;
            }
            match parse_yaml_value(value) {
                YamlValue::Str(s) => {
                    custom.insert(key.clone(), CustomAttrValue::String(s));
                }
                YamlValue::Bool(b) => {
                    custom.insert(key.clone(), CustomAttrValue::Bool(b));
                }
                YamlValue::Number(n) if n.is_finite() => {
                    custom.insert(key.clone(), CustomAttrValue::Number(n));
                }
                _ => {}
            }
        }
        if !custom.is_empty() {
            meta.custom = Some(custom);
        }
        Ok(meta)
    }

    /// 时间戳容错归一化：字符串须可解析为 ISO 8601。
    fn normalize_timestamp(value: Option<&String>, label: &str) -> Result<String> {
        let v = value.cloned().unwrap_or_default();
        let s = match parse_yaml_value(&v) {
            YamlValue::Str(s) => s,
            _ => v.clone(),
        };
        if s.is_empty() {
            return Err(CoreError::Validation(format!(
                "front-matter {label} 非法（应为 ISO 8601）"
            )));
        }
        // 校验可解析（宽松：接受常见 ISO 形态）
        if chrono::DateTime::parse_from_rfc3339(&s).is_err()
            && chrono::NaiveDateTime::parse_from_str(&s, "%Y-%m-%dT%H:%M:%S%.fZ").is_err()
            && chrono::NaiveDate::parse_from_str(&s, "%Y-%m-%d").is_err()
        {
            return Err(CoreError::Validation(format!(
                "front-matter {label} 非法（应为 ISO 8601）"
            )));
        }
        Ok(s)
    }

    /// 自定义属性严格校验（写路径闸）。
    pub fn validate_custom(custom: &Option<BTreeMap<String, CustomAttrValue>>) -> Result<()> {
        let Some(map) = custom else { return Ok(()) };
        if map.len() > 20 {
            return Err(CoreError::Validation("自定义属性数量超限（上限 20）".into()));
        }
        for (key, value) in map {
            if !is_valid_custom_key(key) {
                return Err(CoreError::Validation(format!(
                    "属性键不合法: {key}（须为小写字母数字连字符）"
                )));
            }
            validate_custom_value(key, value)?;
        }
        Ok(())
    }

    /// 序列化笔记文件：YAML front-matter + Markdown 正文（固定键序 + 自定义字母序）。
    pub fn serialize(meta: &FrontMatter, body: &str) -> String {
        let mut lines: Vec<String> = vec!["---".into()];
        lines.push(format!("id: {}", yaml_quote(&meta.id)));
        lines.push(format!("type: {}", yaml_quote(meta.note_type.as_str())));
        lines.push(format!("title: {}", yaml_quote(&meta.title)));
        lines.push(format!(
            "tags: [{}]",
            meta.tags.iter().map(|t| yaml_quote(t)).collect::<Vec<_>>().join(", ")
        ));
        if let Some(v) = &meta.url {
            lines.push(format!("url: {}", yaml_quote(v)));
        }
        if let Some(v) = &meta.summary {
            lines.push(format!("summary: {}", yaml_quote(v)));
        }
        if let Some(v) = &meta.favicon {
            lines.push(format!("favicon: {}", yaml_quote(v)));
        }
        lines.push(format!("createdAt: {}", yaml_quote(&meta.created_at)));
        lines.push(format!("updatedAt: {}", yaml_quote(&meta.updated_at)));
        if let Some(custom) = &meta.custom {
            for (key, value) in custom {
                let rendered = match value {
                    CustomAttrValue::String(s) => yaml_quote(s),
                    CustomAttrValue::Number(n) => {
                        if n.fract() == 0.0 && n.abs() < 1e15 {
                            format!("{}", *n as i64)
                        } else {
                            format!("{n}")
                        }
                    }
                    CustomAttrValue::Bool(b) => b.to_string(),
                };
                lines.push(format!("{key}: {rendered}"));
            }
        }
        lines.push("---".into());
        lines.push(String::new());
        let normalized_body = body
            .strip_prefix("\r\n")
            .or_else(|| body.strip_prefix('\n'))
            .unwrap_or(body);
        format!("{}\n{}", lines.join("\n"), normalized_body)
    }

    /// 构造完整 front-matter：补齐 id / 时间戳 / 类型默认值，规范化标签。
    pub fn build_meta(
        id: Option<&str>,
        note_type: Option<NoteType>,
        title: &str,
        tags: &[String],
        created_at: Option<&str>,
        url: Option<&str>,
        summary: Option<&str>,
        favicon: Option<&str>,
        custom: &Option<BTreeMap<String, CustomAttrValue>>,
    ) -> Result<FrontMatter> {
        let now = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
        let title = title.trim();
        if title.is_empty() {
            return Err(CoreError::Validation("笔记标题不能为空".into()));
        }
        let tags = normalize_tags(tags);
        Self::validate_custom(custom)?;
        let id = match id {
            Some(s) if !s.is_empty() => s.to_string(),
            _ => uuid::Uuid::new_v4().to_string(),
        };
        let created_at = match created_at {
            Some(s) if !s.is_empty() => s.to_string(),
            _ => now.clone(),
        };
        let pick = |v: Option<&str>| v.filter(|s| !s.is_empty()).map(|s| s.to_string());
        Ok(FrontMatter {
            id,
            note_type: note_type.unwrap_or(NoteType::Note),
            title: title.to_string(),
            tags,
            url: pick(url),
            summary: pick(summary),
            favicon: pick(favicon),
            created_at,
            updated_at: now,
            custom: custom.clone(),
        })
    }

    /// 标签规范化（公开）。
    pub fn sanitize_tags(tags: &[String]) -> Vec<String> {
        normalize_tags(tags)
    }
}
