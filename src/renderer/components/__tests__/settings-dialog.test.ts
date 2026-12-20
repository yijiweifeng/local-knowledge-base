/**
 * SettingsDialog 结构断言（0.16.0 批次 5 T06 C80 默认模板行 + T07 C81 设置搜索——源码级手法，
 * tag-manage-dialog.test 先例；无 jsdom 基建豁免口径沿历批）。
 * 分支来源口径：默认模板行的选项源（「无」/内置/自定义）与 title 定稿文案为稳定标识；
 * 交互行为（select 变更即存即效）为隔离手工面。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = await readFile(join(here, '..', 'SettingsDialog.tsx'), 'utf8');

describe('SettingsDialog 默认模板行（C80 结构断言）', () => {
  it('行在位：form-label「默认模板」+ select 控件（editor-input 族既有形态）', () => {
    expect(src).toContain('<label className="form-label">默认模板</label>');
    const rowStart = src.indexOf('<label className="form-label">默认模板</label>');
    const rowSlice = src.slice(rowStart, rowStart + 900);
    expect(rowSlice).toContain('<select');
    expect(rowSlice).toContain('className="editor-input"');
  });

  it('title 提示定稿逐字：「新建笔记将自动以此模板的内容起始（每日笔记与快速收集不受影响）」', () => {
    expect(src).toContain('title="新建笔记将自动以此模板的内容起始（每日笔记与快速收集不受影响）"');
  });

  it('选项源三段：「无」（value=""）+ BUILTIN_TEMPLATES 内置组 + 自定义组（template:list 拉取）', () => {
    expect(src).toContain('<option value="">无</option>');
    expect(src).toContain('BUILTIN_TEMPLATES.map');
    expect(src).toContain('customTemplateNames.map');
    expect(src).toContain('kb.templateList()'); // 对话框打开拉取（TemplateDialog 先例）
  });

  it('变更即存即效：onChange 走 applyPatch templates 段（config:set 既有链路）', () => {
    expect(src).toContain('void applyPatch({ templates: { defaultTemplate: e.target.value } })');
  });
});