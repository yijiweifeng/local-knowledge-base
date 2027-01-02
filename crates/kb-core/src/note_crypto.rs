//! C106 笔记加密（单篇级）——整文件 AES-256-GCM 纯函数面（移植 Electron 版 src/core/note-crypto.ts）。
//!
//! 哨兵信封格式（§5.3 锁定 verbatim）：
//!   行1（哨兵行·明文）: %%kb-enc:v1%%
//!   行2（载荷·单行 base64）: <base64( salt(16B) ‖ iv(12B) ‖ authTag(16B) ‖ ciphertext )>
//! 密钥 = scrypt(passphrase, salt, 32) 派生（N=16384/r=8/p=1 node 内置缺省；salt 随机存文件头
//! 明文非敏感面）；salt/iv 双随机注入（同明文两次加密信封互异——重放不可区分面）。
//!
//! 解密失败三分类（§5.3 L392 锁定）：
//! ① wrong-passphrase：authTag 校验失败（最高频面；篡改与异口令密码学不可区分同归类）
//!   → CoreError::Validation("密钥不正确")；
//! ② corrupt：base64 解析失败/载荷长度不足（< 44）/iv-tag 越界 → CoreError::CryptoCorrupt；
//! ③ unsupported-version：哨兵版本段 ≠ 1 → CoreError::CryptoUnsupportedVersion。
//! 零内容丢失纪律：失败解密零写面（密文文件零触达——写面编排在 handler 侧解密成功之后）。
//!
//! 偏差登记：TS Buffer.from(base64) 宽容（忽略非法字符）；Rust base64 严格——解码失败先
//! 滤除非 base64 字母表字符再解，仍失败归 corrupt「载荷长度不足」词族（最接近文案）。

use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use rand::RngCore;

use crate::error::{CoreError, Result};

/// 哨兵行常量（§5.3 锁定字面量——锁定态检测面；isEncryptedFile 严格 v1 判别同源）。
pub const SENTINEL: &str = "%%kb-enc:v1%%";

/// 载荷字节序常量（salt 16 ‖ iv 12 ‖ authTag 16——GCM 标准参数；ct 长度自适应）。
const SALT_LEN: usize = 16;
const IV_LEN: usize = 12;
const TAG_LEN: usize = 16;

/// scrypt 派生键长（AES-256 = 32 字节——§5.2 锁定）。
const KEY_LEN: usize = 32;

/// 加密结果：信封密文文件文本 + salt（会话密钥库/测试断言面；密钥本体零返回零驻留）。
#[derive(Debug, Clone)]
pub struct EncryptResult {
    pub file_content: String,
    pub salt: Vec<u8>,
}

/// 整文件加密：plainContent（front-matter+body 原始全文）→ 哨兵信封密文文件文本。
pub fn encrypt_note(plain_content: &str, passphrase: &str) -> Result<EncryptResult> {
    let mut salt = vec![0u8; SALT_LEN];
    let mut iv = vec![0u8; IV_LEN];
    rand::thread_rng().fill_bytes(&mut salt);
    rand::thread_rng().fill_bytes(&mut iv);
    let key = derive_key(passphrase, &salt);
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| CoreError::Internal(e.to_string()))?;
    // aead encrypt 输出 = ciphertext ‖ authTag(16)
    let sealed = cipher
        .encrypt(Nonce::from_slice(&iv), plain_content.as_bytes())
        .map_err(|e| CoreError::Internal(e.to_string()))?;
    let ct_len = sealed.len() - TAG_LEN;
    let mut payload = Vec::with_capacity(SALT_LEN + IV_LEN + sealed.len());
    payload.extend_from_slice(&salt);
    payload.extend_from_slice(&iv);
    payload.extend_from_slice(&sealed[ct_len..]); // authTag
    payload.extend_from_slice(&sealed[..ct_len]); // ciphertext
    let encoded = STANDARD.encode(&payload);
    Ok(EncryptResult { file_content: format!("{SENTINEL}\n{encoded}"), salt })
}

/// 整文件解密：哨兵信封密文文件文本 + 口令 → 原始全文（往返恒等——encrypt_note 逆运算）。
/// 三分类顺序：版本段先判（≠1 → unsupported-version，载荷闸之前）→ 载荷长度闸（< 44 → corrupt）
/// → scrypt 派生 + AES-256-GCM 解密 + authTag 校验（失败 → wrong-passphrase）。
pub fn decrypt_note(file_content: &str, passphrase: &str) -> Result<String> {
    let (first_line, rest) = match file_content.find('\n') {
        Some(idx) => (file_content[..idx].trim(), file_content[idx + 1..].trim()),
        None => (file_content.trim(), ""),
    };
    let version = match parse_sentinel(first_line) {
        Some(v) => v,
        None => {
            return Err(CoreError::CryptoCorrupt("密文数据损坏：缺少加密哨兵行".into()));
        }
    };
    if version != 1 {
        return Err(CoreError::CryptoUnsupportedVersion(format!("不支持的加密版本（v{version}）")));
    }
    let payload = decode_base64_lenient(rest)
        .ok_or_else(|| CoreError::CryptoCorrupt("密文数据损坏：载荷长度不足".into()))?;
    if payload.len() < SALT_LEN + IV_LEN + TAG_LEN {
        return Err(CoreError::CryptoCorrupt("密文数据损坏：载荷长度不足".into()));
    }
    let salt = &payload[..SALT_LEN];
    let iv = &payload[SALT_LEN..SALT_LEN + IV_LEN];
    let auth_tag = &payload[SALT_LEN + IV_LEN..SALT_LEN + IV_LEN + TAG_LEN];
    let ciphertext = &payload[SALT_LEN + IV_LEN + TAG_LEN..];
    let key = derive_key(passphrase, salt);
    let decipher = Aes256Gcm::new_from_slice(&key).map_err(|e| CoreError::Internal(e.to_string()))?;
    // aead decrypt 入参 = ciphertext ‖ authTag（与 encrypt 输出同序）
    let mut sealed = ciphertext.to_vec();
    sealed.extend_from_slice(auth_tag);
    let plaintext = decipher
        .decrypt(Nonce::from_slice(iv), sealed.as_slice())
        .map_err(|_| CoreError::Validation("密钥不正确".into()))?;
    Ok(String::from_utf8_lossy(&plaintext).into_owned())
}

/// 加密文件哨兵判别（锁定态检测面）：首行 trim 后严格 == v1 哨兵（CRLF/尾随空白容忍；
/// 版本段 ≠ v1 → false——不支持版本不排除，分类披露归解密面）。
pub fn is_encrypted_file(content: &str) -> bool {
    let first_line = content.split('\n').next().unwrap_or("");
    first_line.trim() == SENTINEL
}

/// 哨兵行版本段解析（^%%kb-enc:v(\d+)%%$ 词法）；不匹配 → None。
fn parse_sentinel(line: &str) -> Option<u32> {
    let inner = line.strip_prefix("%%kb-enc:v")?.strip_suffix("%%")?;
    if inner.is_empty() || !inner.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    inner.parse().ok()
}

/// scrypt 派生键（N=16384 → log_n=14；r=8/p=1 node 内置缺省）。
fn derive_key(passphrase: &str, salt: &[u8]) -> Vec<u8> {
    let params = scrypt::Params::new(14, 8, 1, KEY_LEN).expect("valid scrypt params");
    let mut out = vec![0u8; KEY_LEN];
    scrypt::scrypt(passphrase.as_bytes(), salt, &params, &mut out).expect("scrypt derive");
    out
}

/// base64 宽容解码（TS Buffer.from 口径近似）：先滤除非 base64 字母表字符，
/// 再按标准/无填充双尝试；均失败 → None（corrupt 分类）。
fn decode_base64_lenient(s: &str) -> Option<Vec<u8>> {
    let cleaned: String = s
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '/' | '='))
        .collect();
    if let Ok(v) = STANDARD.decode(&cleaned) {
        return Some(v);
    }
    // 无填充形态（node 容忍缺失 '='）
    let trimmed = cleaned.trim_end_matches('=');
    base64::engine::general_purpose::STANDARD_NO_PAD
        .decode(trimmed)
        .ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_and_salt_randomness() {
        let plain = "# 标题\n正文内容\n";
        let a = encrypt_note(plain, "口令").unwrap();
        let b = encrypt_note(plain, "口令").unwrap();
        assert_ne!(a.file_content, b.file_content); // salt/iv 双随机
        assert_eq!(decrypt_note(&a.file_content, "口令").unwrap(), plain);
        assert!(is_encrypted_file(&a.file_content));
        assert!(!is_encrypted_file(plain));
    }

    #[test]
    fn empty_plaintext_roundtrip() {
        let enc = encrypt_note("", "k").unwrap();
        // 空明文 → payload = 44 字节（GCM 空 ct 合法）→ base64 60 字符内
        let line = enc.file_content.split('\n').nth(1).unwrap();
        assert_eq!(STANDARD.decode(line).unwrap().len(), 44);
        assert_eq!(decrypt_note(&enc.file_content, "k").unwrap(), "");
    }

    #[test]
    fn wrong_passphrase_classification() {
        let enc = encrypt_note("secret", "right").unwrap();
        let err = decrypt_note(&enc.file_content, "wrong").unwrap_err();
        assert_eq!(err.code(), "VALIDATION");
        assert_eq!(err.to_string(), "密钥不正确");
    }

    #[test]
    fn corrupt_and_version_classification() {
        assert_eq!(
            decrypt_note("无哨兵行", "k").unwrap_err().code(),
            "INTERNAL"
        );
        assert!(decrypt_note("%%kb-enc:v2%%\nAAAA", "k").is_err());
        let err = decrypt_note("%%kb-enc:v9%%\nAAAA", "k").unwrap_err();
        assert_eq!(err.to_string(), "不支持的加密版本（v9）");
        // 载荷长度不足
        let err2 = decrypt_note("%%kb-enc:v1%%\nAAAA", "k").unwrap_err();
        assert_eq!(err2.to_string(), "密文数据损坏：载荷长度不足");
    }

    #[test]
    fn sentinel_strict_v1() {
        assert!(is_encrypted_file("%%kb-enc:v1%%\npayload"));
        assert!(is_encrypted_file("  %%kb-enc:v1%%  \r\nx")); // trim 容错
        assert!(!is_encrypted_file("%%kb-enc:v2%%\nx"));
        assert!(!is_encrypted_file("%%kb-enc:vx%%\nx"));
    }
}