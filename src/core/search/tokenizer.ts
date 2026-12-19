/**
 * 中英混合分词器：拉丁词/数字按连续串切分；中文按字符 2-gram 切分
 * （单字串保留为 1-gram）。设计 C4：召回优先，不引入专业分词库。
 */

/** 拉丁词/数字（含下划线）连续串 */
const LATIN_RE = /[a-z0-9_]+/g;

/** 连续 CJK 字符串（基本区 + 扩展 A 区） */
const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf]+/g;

export class Tokenizer {
  /**
   * 对文本分词，返回小写 token 列表（含重复，索引侧自行去重）。
   * 例："知识库KB search" → ["知","识","库","kb","search","识","库"]（2-gram 含重叠）
   */
  tokenize(text: string): string[] {
    if (!text) return [];
    const lower = text.toLowerCase();
    const tokens: string[] = [];

    const latin = new RegExp(LATIN_RE.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = latin.exec(lower)) !== null) {
      tokens.push(m[0]);
    }

    const cjk = new RegExp(CJK_RE.source, 'g');
    while ((m = cjk.exec(lower)) !== null) {
      const run = m[0];
      if (run.length === 1) {
        tokens.push(run);
        continue;
      }
      for (let i = 0; i + 2 <= run.length; i++) {
        tokens.push(run.slice(i, i + 2));
      }
    }

    return tokens;
  }
}