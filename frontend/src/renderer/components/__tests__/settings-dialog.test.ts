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
describe('SettingsDialog 设置搜索（C81 结构断言，设计 D8）', () => {
  it('搜索框在位：顶部行（modal-title 后）+ 占位符定稿「搜索设置…」+ editor-input 族', () => {
    const iTitle = src.indexOf('<div className="modal-title">设置</div>');
    const iInput = src.indexOf('className="editor-input settings-search-input"');
    expect(iTitle).toBeGreaterThan(-1);
    expect(iInput).toBeGreaterThan(iTitle); // 落点 = 标题后顶部行
    expect(src).toContain('placeholder="搜索设置…"');
  });

  it('行可见性条件渲染：29 行逐 id show() 接线（SETTINGS_ROWS 元数据一一对应；+4 = 0.17.0 批次 1 C91 备份分区行，DESIGN §2.8/附录 B-4 随批同步；+1 = expert-team-25 it4 阅读行宽行 reading-line-width 随批同步；+1 = expert-team-27 it2 CR-04 关于分区 about-entry 行随批同步）', () => {
    const ids = [
      'kb-root', 'media-layout', 'theme', 'list-density', 'default-template', 'reading-font-size', 'reading-line-width',
      'shortcuts-enabled', 'siyuan-url', 'siyuan-token', 'siyuan-connection', 'siyuan-autopush',
      'siyuan-thresholds', 'mcp-transport', 'mcp-port', 'mcp-autostart', 'mcp-status',
      'storage-usage', 'storage-media', 'storage-history', 'storage-last-backup', 'storage-backup',
      'storage-orphans', 'backup-enabled', 'backup-frequency', 'backup-retention', 'backup-dir',
      'client-example', 'about-entry'
    ];
    for (const id of ids) {
      expect(src).toContain(`show('${id}')`);
    }
  });

  it('空态文案定稿「没有匹配的设置项」（C16 空态族）+ 触发口径 = 查询非空 ∧ 可见集空', () => {
    expect(src).toContain('没有匹配的设置项');
    expect(src).toContain('trimmedQuery.length > 0 && visibleIds.size === 0');
  });

  it('清空全量恢复：filterSettingsRows 空查询全量（组件消费单一来源——零内联过滤逻辑）', () => {
    expect(src).toContain('filterSettingsRows(SETTINGS_ROWS, trimmedQuery)');
    const calls = src.match(/filterSettingsRows\(/g) ?? [];
    expect(calls).toHaveLength(1); // import 外调用恰一次
  });

  it('Esc 组件级处理器（非 window 级监听——共享约定合规）：文本非空清文本 + 阻止传播', () => {
    expect(src).toContain("e.key === 'Escape' && query.length > 0");
    const handler = src.slice(src.indexOf("e.key === 'Escape'"), src.indexOf("e.key === 'Escape'") + 300);
    expect(handler).toContain('e.preventDefault()');
    expect(handler).toContain('e.stopPropagation()');
    expect(handler).toContain("setQuery('')");
    // 零 window 级监听（共享约定——搜索框 Esc 走组件 onKeyDown）
    expect(src).not.toContain("window.addEventListener('keydown'");
  });

  it('分区可见性成对隐藏：divider 与 sidebar-title 包于 sectionVisible（D8③ 规则）', () => {
    expect(src).toContain("sectionVisible('外观')");
    expect(src).toContain("sectionVisible('存储体检')");
    expect(src).toContain("sectionVisible('备份')"); // C91 备份分区（DESIGN §2.1 分区头同族——随批同步）
    const dividers = src.match(/<div className="settings-divider" \/>/g) ?? [];
    expect(dividers).toHaveLength(9); // 六处分隔线 + C91 备份分区一处 + C95 AI 问答分区一处 + expert-team-27 it2 CR-04 关于分区一处，随批同步（DESIGN §2.1/§2.8/§2.7——精确计数守护语义不变）
  });
});
