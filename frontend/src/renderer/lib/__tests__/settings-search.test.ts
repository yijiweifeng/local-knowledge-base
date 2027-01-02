/**
 * 设置搜索过滤纯函数单测（0.16.0 批次 5 T07 C81，设计 D8/§1.7）：
 * label 命中 / 分区名命中整分区 / 大小写不敏感 / 多行混合 / 空查询全量 / 零命中空集 /
 * SETTINGS_ROWS 元数据完整性（行 id 唯一 + 分区名清单钉死 + label 非空）。
 * 分支来源口径（batch2 P3-2 纪律）：命中/分区命中/空态/清空以可见集逐 id 断言区分归属。
 */
import { describe, it, expect } from 'vitest';
import { SETTINGS_ROWS, filterSettingsRows } from '../settings-search';

describe('filterSettingsRows（C81 设置搜索过滤）', () => {
  it('空查询（含纯空白）→ 全量 id 集（清空全量恢复现状零回归）', () => {
    const all = filterSettingsRows(SETTINGS_ROWS, '');
    expect(all.size).toBe(SETTINGS_ROWS.length);
    expect(filterSettingsRows(SETTINGS_ROWS, '   ').size).toBe(SETTINGS_ROWS.length);
  });

  it('label 子串命中：「字号」→ 阅读字号行保留；「模板」→ 默认模板行保留', () => {
    expect(filterSettingsRows(SETTINGS_ROWS, '字号').has('reading-font-size')).toBe(true);
    expect(filterSettingsRows(SETTINGS_ROWS, '模板').has('default-template')).toBe(true);
    // 非命中行隐藏
    expect(filterSettingsRows(SETTINGS_ROWS, '字号').has('theme')).toBe(false);
  });

  it('分区名命中 → 整分区全部行保留（「外观」→ 主题/列表密度/默认模板）', () => {
    const visible = filterSettingsRows(SETTINGS_ROWS, '外观');
    expect(visible.has('theme')).toBe(true);
    expect(visible.has('list-density')).toBe(true);
    expect(visible.has('default-template')).toBe(true);
    expect(visible.has('kb-root')).toBe(false); // 其他分区不保留
  });

  it('大小写不敏感：「token」命中「API Token」；「TOKEN」同效', () => {
    expect(filterSettingsRows(SETTINGS_ROWS, 'token').has('siyuan-token')).toBe(true);
    expect(filterSettingsRows(SETTINGS_ROWS, 'TOKEN').has('siyuan-token')).toBe(true);
    expect(filterSettingsRows(SETTINGS_ROWS, 'http').has('mcp-port')).toBe(true); // HTTP 端口
  });

  it('多行混合命中：「备份」→ 最近备份/数据备份两行（label 命中集）', () => {
    const visible = filterSettingsRows(SETTINGS_ROWS, '备份');
    expect(visible.has('storage-last-backup')).toBe(true);
    expect(visible.has('storage-backup')).toBe(true);
  });

  it('零命中 → 空集（空态「没有匹配的设置项」由组件消费）', () => {
    expect(filterSettingsRows(SETTINGS_ROWS, '不可能存在的关键词zzz').size).toBe(0);
  });

  it('注入行表：自定义 rows 独立判定（纯函数零全局耦合）', () => {
    const rows = [
      { id: 'a', label: 'Alpha', section: 'S1' },
      { id: 'b', label: 'Beta', section: 'S2' }
    ];
    expect(filterSettingsRows(rows, 'alpha')).toEqual(new Set(['a']));
    expect(filterSettingsRows(rows, 'S2')).toEqual(new Set(['b']));
  });
});

describe('SETTINGS_ROWS 元数据完整性（C81 钉死）', () => {
  it('行 id 全局唯一', () => {
    const ids = SETTINGS_ROWS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('分区名清单钉死（十一分区——与 SettingsDialog 分区结构对应；客户端接入独立分区；「备份」= 0.17.0 批次 1 C91 新增分区，DESIGN §2.8 随批同步；「AI 问答」= 0.19.0 批 3 C95 新增分区，DESIGN §2.7 随批同步；「关于」= expert-team-27 it2 v0.38.0 CR-04 新增分区随批同步）', () => {
    const sections = [...new Set(SETTINGS_ROWS.map((r) => r.section))];
    expect(sections).toEqual(['知识库与媒体', '外观', '阅读', '通用', '思源笔记同步', 'MCP 服务', 'AI 问答', '存储体检', '备份', '客户端接入', '关于']);
  });

  it('行数 = 34（与 SettingsDialog form-row 一一对应——顺序 = 渲染序；23 + C91 备份分区 4 行 + iter-1 C94 MCP 服务分区 mcp-write-permission 1 行 + C95 AI 问答分区 4 行，DESIGN §2.8/§1.2/§2.7 随批同步；+1 = expert-team-25 it4 阅读分区 reading-line-width 行随批同步；+1 = expert-team-27 it2 CR-04 关于分区 about-entry 行随批同步）', () => {
    expect(SETTINGS_ROWS).toHaveLength(34);
  });

  it('label 全部非空（匹配源完整性）', () => {
    for (const row of SETTINGS_ROWS) {
      expect(row.label.trim().length > 0).toBe(true);
    }
  });
});