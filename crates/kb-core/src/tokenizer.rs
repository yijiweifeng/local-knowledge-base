//! 中英混合分词器：拉丁词/数字按连续串切分；中文按字符 2-gram 切分（单字串保留为 1-gram）。
//! 与 Electron 版 src/core/search/tokenizer.ts 对齐。召回优先，不引入专业分词库。

/// 对文本分词，返回小写 token 列表（含重复，索引侧自行去重）。
/// 例："知识库KB search" → ["kb","search","知识","识库"]（先拉丁后 CJK 两遍扫描，2-gram 含重叠）。
pub fn tokenize(text: &str) -> Vec<String> {
    if text.is_empty() {
        return Vec::new();
    }
    let lower = text.to_lowercase();
    let mut tokens: Vec<String> = Vec::new();

    // 第一遍：拉丁词/数字（含下划线）连续串 [a-z0-9_]+
    let mut latin_run = String::new();
    for ch in lower.chars() {
        if ch.is_ascii_lowercase() || ch.is_ascii_digit() || ch == '_' {
            latin_run.push(ch);
        } else if !latin_run.is_empty() {
            tokens.push(std::mem::take(&mut latin_run));
        }
    }
    if !latin_run.is_empty() {
        tokens.push(latin_run);
    }

    // 第二遍：连续 CJK 串 [\u4e00-\u9fff\u3400-\u4dbf]+ → 2-gram（单字保留 1-gram）
    let mut cjk_run: Vec<char> = Vec::new();
    for ch in lower.chars() {
        if is_cjk(ch) {
            cjk_run.push(ch);
        } else {
            flush_cjk(&mut cjk_run, &mut tokens);
        }
    }
    flush_cjk(&mut cjk_run, &mut tokens);
    tokens
}

fn is_cjk(ch: char) -> bool {
    matches!(ch as u32, 0x4E00..=0x9FFF | 0x3400..=0x4DBF)
}

fn flush_cjk(run: &mut Vec<char>, tokens: &mut Vec<String>) {
    if run.is_empty() {
        return;
    }
    if run.len() == 1 {
        tokens.push(run[0].to_string());
    } else {
        for i in 0..run.len() - 1 {
            let s: String = run[i..i + 2].iter().collect();
            tokens.push(s);
        }
    }
    run.clear();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn latin_and_cjk_mixed() {
        let tokens = tokenize("知识库KB search");
        // 中文 2-gram：知识、识库 + 单字无；latin：kb、search
        assert!(tokens.contains(&"kb".to_string()));
        assert!(tokens.contains(&"search".to_string()));
        assert!(tokens.contains(&"知识".to_string()));
        assert!(tokens.contains(&"识库".to_string()));
    }

    #[test]
    fn single_cjk_char() {
        let tokens = tokenize("我");
        assert_eq!(tokens, vec!["我".to_string()]);
    }

    #[test]
    fn empty() {
        assert!(tokenize("").is_empty());
    }

    #[test]
    fn underscore_latin() {
        let tokens = tokenize("hello_world");
        assert!(tokens.contains(&"hello_world".to_string()));
    }
}
