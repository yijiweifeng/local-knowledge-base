/**
 * Tokenizer 单元测试：中英混合分词（拉丁连续串 + 中文 2-gram，单字保留 1-gram）。
 * 依据：设计 C4 / 假设 5（中文 2-gram 召回优先）。
 */
import { describe, it, expect } from 'vitest';
import { Tokenizer } from '../search/tokenizer';

const tokenizer = new Tokenizer();

describe('Tokenizer.tokenize', () => {
  it('中文按 2-gram 切分（含重叠）', () => {
    expect(tokenizer.tokenize('知识库')).toEqual(['知识', '识库']);
    // 3 字仅产生 2 个重叠 2-gram（i+2<=len 约束）
    expect(tokenizer.tokenize('四个字')).toEqual(['四个', '个字']);
  });

  it('单个中文字符保留为 1-gram', () => {
    expect(tokenizer.tokenize('库')).toEqual(['库']);
  });

  it('拉丁词/数字按连续串切分并转小写', () => {
    expect(tokenizer.tokenize('Hello World 123')).toEqual(['hello', 'world', '123']);
  });

  it('中英混合：两部分都参与分词', () => {
    const tokens = tokenizer.tokenize('知识库KB search');
    expect(tokens).toContain('知识');
    expect(tokens).toContain('识库');
    expect(tokens).toContain('kb');
    expect(tokens).toContain('search');
    expect(tokens).toHaveLength(4);
  });

  it('空文本返回空数组', () => {
    expect(tokenizer.tokenize('')).toEqual([]);
  });

  it('标点/空白不产生 token', () => {
    expect(tokenizer.tokenize('你好，世界！')).toEqual(['你好', '世界']);
  });
});