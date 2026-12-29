/**
 * 批量 PDF 导出文案组合纯函数单测（0.15.0 批次 4 C69，迭代 39/T09；设计 D4④/§1.9）：
 * buildProgressText/buildDoneText/buildCancelledText（PRD 定稿逐字）/buildFailReasonLines
 * （drop-media 文案组合先例同构）+ 命令面板动作表 33 维持断言（零动作增量口径登记——
 * C69 入口 = BulkActionBar 按钮非命令面板）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCancelledText,
  buildDoneText,
  buildFailReasonLines,
  buildProgressText
} from '../bulk-pdf-plan';

const here = dirname(fileURLToPath(import.meta.url));

describe('buildProgressText（进度文案定稿逐字）', () => {
  it('「正在导出 PDF {i}/{N}…」', () => {
    expect(buildProgressText(1, 3)).toBe('正在导出 PDF 1/3…');
    expect(buildProgressText(3, 3)).toBe('正在导出 PDF 3/3…');
  });
});

describe('buildDoneText（终态文案定稿逐字）', () => {
  it('「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」', () => {
    expect(buildDoneText(3, 0)).toBe('PDF 导出完成：成功 3 个 · 失败 0 个');
    expect(buildDoneText(2, 1)).toBe('PDF 导出完成：成功 2 个 · 失败 1 个');
  });
});

describe('buildCancelledText（取消终态定稿——BackupDialog L234 族一致）', () => {
  it('「已取消：已完成部分保留（已导出 {n} 个文件）」', () => {
    expect(buildCancelledText(0)).toBe('已取消：已完成部分保留（已导出 0 个文件）');
    expect(buildCancelledText(2)).toBe('已取消：已完成部分保留（已导出 2 个文件）');
  });
});

describe('buildFailReasonLines（失败原因逐条——含笔记标题定位）', () => {
  it('title 非空 → 「{title}：{reason}」', () => {
    expect(buildFailReasonLines([{ title: '坏笔记', reason: 'PDF 导出失败：模拟原因' }])).toEqual(['坏笔记：PDF 导出失败：模拟原因']);
  });
  it('title 空 → 仅 reason（防御形态）', () => {
    expect(buildFailReasonLines([{ title: '', reason: 'PDF 导出失败：模拟原因' }])).toEqual(['PDF 导出失败：模拟原因']);
  });
  it('空清单 → []（终态卡零渲染）', () => {
    expect(buildFailReasonLines([])).toEqual([]);
  });
});

describe('命令面板动作表计数（0.32.0 expert-team-25 it2 recall.open 唯一增量受控 46→47（research Cand-3 回顾面板——三点套同纪律：commands.ts 动作 + 本钉 + kbd-hints 例7 顶格钉同轮登记）；0.31.0 expert-team-25 it1 view.graph 唯一增量受控 45→46（research Cand-1 图谱视图——三点套同纪律：commands.ts 动作 + 本钉 + kbd-hints 例7 顶格钉同轮登记）；0.21.0 expert-team-21 iter-4 view.split 唯一增量（任务书 D6 独立裁定——受控 44→45 三点套：commands.ts 动作 + 本钉 + kbd-hints 例7 顶格钉同轮登记；不得援引批 4 先例自动放行——architecture §3.3 纪律原文 + system-design §4.6 推荐纳入四理由承接）；0.20.0 批 4 iter-5 C106 受控更新 43→44——note.encrypt 笔记加密动作唯一增量（任务书 D6 裁定顶格预登记 + system-design §5.5 入口面；批 4 预算 44 顶格位）；0.20.0 批 4 iter-4 C105 受控更新 42→43——view.review 复习视图唯一增量（任务书预登记 + system-design §4.5/§6.7 动作表定稿六枚 keywords）；0.20.0 批 4 iter-3 C101 受控更新 41→42——view.weekly 周度回顾视图唯一增量（任务书预登记 + system-design §3.3/§6.7 动作表定稿）；0.19.0 批 3 iter-4 C109 受控更新③ 40→41——clip.open 网页剪藏快照唯一增量（任务书 §5 预登记 + system-design §6.5 动作表定稿）；0.19.0 批 3 C95 受控更新② 39→40——ai.ask AI 问答面板开合唯一增量（任务书 §5② 预授权）；0.18.0 批 2 iter-5 C108 受控更新 38→39——template.insert 模板斜杠插入唯一增量；0.18.0 批 2 C84 受控更新 37→38——view.database 数据库视图唯一增量；0.18.0 批 2 C85 受控更新 36→37——view.calendar 日历视图唯一增量；0.17.0 批 1 C88 受控更新 35→36——note.related 唯一增量；0.17.0 批 1 C83 受控更新 34→35——note.attributes 唯一增量；0.16.0 批次 5 T05 受控更新 33→34——C82 note.duplicate 唯一增量）', () => {
  it('commands.ts 静态动作 id 计数 = 47（C69 批量 PDF 入口为 BulkActionBar 按钮非命令面板 + C82 副本动作 + C83 属性分区动作 + C88 相关面板动作 + C85 日历视图动作 + C84 数据库视图动作 + C108 模板斜杠插入动作 + C95 AI 问答面板动作 + C109 网页剪藏快照动作 + C101 周度回顾视图动作 + C105 复习视图动作 + C106 笔记加密动作 + C116 分屏布局动作 + expert-team-25 it1 图谱视图动作 + expert-team-25 it2 回顾面板动作——受控更新登记）', async () => {
    const commandsSrc = await readFile(join(here, '..', 'commands.ts'), 'utf8');
    const ids = commandsSrc.match(/id: '/g) ?? [];
    expect(ids).toHaveLength(47); // 46→47 受控更新（expert-team-25 it2 recall.open 回顾面板唯一增量——research Cand-3 对标 flomo/Readwise Daily Review，design §3 接线清单在册；view.graph/C116/C106/C105/C101/C109/C95/C108/C85/C84/C88/C83/C82 先例同纪律——断言仍为精确计数零弱化）
  });
});