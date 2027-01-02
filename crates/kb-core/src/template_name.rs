//! 模板文件名清洗纯函数（移植 Electron 版 src/shared/template-name.ts，口径逐字对齐）。
//! 口径：去路径分隔符与 Windows 非法字符 <>:"/\|?* 及控制字符（\x00-\x1f）、折叠空白为单空格、
//! trim、限长 60 码点（chars 防代理对切断）、空名报错（中文文案不变——core 侧映射 ValidationError）。

/// 模板名长度上限（码点）
pub const TEMPLATE_NAME_MAX: usize = 60;

/// 清洗失败错误消息（core 侧 TemplateService 映射为 CoreError::Validation，信封码不变）。
pub fn sanitize_template_name(raw: &str) -> Result<String, String> {
    // 去路径分隔符与非法字符（含控制符 \x00-\x1f）
    let cleaned: String = raw
        .chars()
        .filter(|c| !matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*'))
        .filter(|c| !c.is_control())
        .collect();
    // 折叠连续空白为单空格 + trim（首尾空白与连续空格不入名）
    let mut collapsed = String::with_capacity(cleaned.len());
    let mut prev_space = false;
    for c in cleaned.trim().chars() {
        if c.is_whitespace() {
            if !prev_space {
                collapsed.push(' ');
                prev_space = true;
            }
        } else {
            collapsed.push(c);
            prev_space = false;
        }
    }
    let collapsed = collapsed.trim().to_string();
    // 限长 60 码点（防代理对切断中文/emoji）
    let limited: String = collapsed.chars().take(TEMPLATE_NAME_MAX).collect();
    if limited.is_empty() {
        return Err("模板名称不能为空（清洗后无有效字符）".into());
    }
    Ok(limited)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_illegal_and_collapses_spaces() {
        assert_eq!(sanitize_template_name("a<b>c:d/e\\f|g?h*i").unwrap(), "abcdefghi");
        assert_eq!(sanitize_template_name("  周报   模板  ").unwrap(), "周报 模板");
    }

    #[test]
    fn limits_60_codepoints() {
        let long = "字".repeat(80);
        assert_eq!(sanitize_template_name(&long).unwrap().chars().count(), TEMPLATE_NAME_MAX);
    }

    #[test]
    fn empty_after_clean_is_error() {
        assert!(sanitize_template_name("***").is_err());
        assert!(sanitize_template_name("   ").is_err());
    }

    #[test]
    fn control_chars_stripped() {
        assert_eq!(sanitize_template_name("a\u{1}b\u{0}c").unwrap(), "abc");
    }
}