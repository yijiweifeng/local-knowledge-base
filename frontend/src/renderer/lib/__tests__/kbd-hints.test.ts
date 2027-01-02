/**
 * C122 键位提示映射面单测（0.21.0 expert-team-21 易用性专项 iter-1——test-plan §2.2 AC-03
 * 七例；A 档纯函数面 + 源码正则夹具先例 bulk-pdf-plan.test.ts:56 同口径）。
 *
 * 落位分歧登记（test-plan D-1 机械改址预授权面——AC-03 例7 预授权在册）：test-plan D-1 提案
 * lib/kbd-hints.ts 新模块；实施裁定 = system-design §1.7①「落位裁定 = shortcut-table.ts 同域
 * 新导出 actionBindingFor」（注册表域内聚——映射本质 = 注册表侧与动作侧跨域关系）；本文件保持
 * test-plan §3 iter-1 文件名与七例语义，import 面改址 '../shortcut-table'（红相位形态 = 缺导出
 * 收集失败族 → iter-1 建件转绿——TS2307 预登记同谱消解口径）。
 *
 * 防通胀纪律四篇（DESIGN §2.4）消费面：①有绑定者显徽章/无绑定者零渲染（例2/例3 数据基础）
 * ③formatCombo 单一来源（例2——零手写键位字符串；shortcuts.ts 131 例受保护零触）；例5 注册
 * 表面零增量（AC-G5② batch5 it5 源码面联动——本文件运行时 length 面 disjoint 互补）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { actionBindingFor, buildShortcutTable } from '../shortcut-table';
import { formatCombo } from '../shortcuts';

const here = dirname(fileURLToPath(import.meta.url));

describe('C122 键位提示映射面（AC-03——actionBindingFor × shortcut-table 同源）', () => {
  it('例1 映射表形状钉：四枚映射逐枚 keys 登记 + 高频面注册表侧同源核对（审计表面入迭代笔记）', () => {
    // 四枚映射（DESIGN §2.3① 语义映射表逐字——palette 动作 id → 注册表绑定 id 跨域映射；
    // 注册表 id 空间与 palette 动作 id 空间非同构，仅 help.open 同 id 重合——例7 交集钉承载）
    expect(actionBindingFor('help.open'), 'help.open → help.open 绑定（同 id 重合唯一枚）').toEqual({ keys: '?' });
    expect(actionBindingFor('view.focus'), 'view.focus → focus.toggle 绑定（跨 id 映射①）').toEqual({ keys: 'mod+e' });
    expect(actionBindingFor('note.daily'), 'note.daily → daily.open 绑定（跨 id 映射②）').toEqual({ keys: 'mod+d' });
    expect(actionBindingFor('note.capture'), 'note.capture → capture.open 绑定（跨 id 映射③）').toEqual({ keys: 'mod+j' });
    // 高频面注册表侧同源核对（DESIGN §2.4 审计表三载体——搜索/快速切换/palette 键位承载自注册表）
    const byId = new Map(buildShortcutTable().map((d) => [d.id, d.keys]));
    expect(byId.get('search.focus'), '搜索 = mod+f（search-kbd 搜索框既有徽章承载面）').toBe('mod+f');
    expect(byId.get('switcher.open'), '快速切换 = mod+o').toBe('mod+o');
    expect(byId.get('palette.open'), 'palette = mod+k').toBe('mod+k');
  });

  it('例2 有绑定面：help.open → "?"（注册表同源直查 + formatCombo 单一来源消费——零手写键位字符串）', () => {
    const binding = actionBindingFor('help.open');
    if (binding === null) throw new Error('help.open 映射缺失——注册表同源面漂移（例1 联动红）');
    expect(binding.keys, '注册表同源直查 keys = ?').toBe('?');
    // formatCombo 显示文案消费既有纯函数（lib/shortcuts.ts 131 例受保护零触——'?' 直通语义逐字）
    expect(formatCombo(binding.keys, false), 'formatCombo("?") 直通（Win/Mac 同形）').toBe('?');
  });

  it('例3 无绑定面：view.weekly/view.review/note.encrypt 等 → null（假徽章零——夹具覆盖无绑定动作 ≥5 枚）', () => {
    // AC-03 核心「无绑定者不显示假徽章」数据基础（防通胀纪律①）——其余 41 动作零绑定零徽章面
    // （45 枚口径——iter-4 view.split 零键位绑定入列：palette 行零 kbd 徽章 AC-03 承接）
    expect(actionBindingFor('view.weekly'), '周度回顾（iter-2 面）零键位绑定').toBeNull();
    expect(actionBindingFor('view.review'), '复习视图（会话局部键 1/2/3 非注册面）零键位绑定').toBeNull();
    expect(actionBindingFor('note.encrypt'), '加密笔记（对话框承载面）零键位绑定').toBeNull();
    expect(actionBindingFor('note.attributes'), '属性分区零键位绑定').toBeNull();
    expect(actionBindingFor('note.duplicate'), '创建副本零键位绑定').toBeNull();
    expect(actionBindingFor('prefs.pin.toggle'), '置顶切换零键位绑定').toBeNull();
  });

  it('例4 未知动作 id 防御 → null（映射表与注册表 id 交集外零假绑定）', () => {
    expect(actionBindingFor('nonexistent.action'), '未知 id 防御').toBeNull();
    expect(actionBindingFor(''), '空串防御').toBeNull();
    // 注册表 id 直查亦 null——映射表只登记 palette 动作 id（跨 id 映射方向单向：palette→registry）
    expect(actionBindingFor('focus.toggle'), '注册表 id 非映射表键（方向性面）').toBeNull();
    expect(actionBindingFor('daily.open'), '注册表 id 直查 null').toBeNull();
  });

  it('例5 注册表面零增量自证：映射纯读取零注册副作用（九枚不变——AC-G5② 与 batch5 it5 源码面联动）', () => {
    expect(buildShortcutTable().length, '注册表面九枚（mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d/mod+j）').toBe(9);
    // 映射面全量遍历读取（纯查询——零注册增量零注册表变更副作用）
    for (const id of ['help.open', 'view.focus', 'note.daily', 'note.capture', 'view.weekly', 'nonexistent.x']) {
      actionBindingFor(id);
    }
    expect(buildShortcutTable().length, '遍历读取后注册表面仍九枚（零副作用自证）').toBe(9);
  });

  it('例6 覆盖审计例：高频动作键位覆盖 = 设计定稿零新键（诚实缺口显式登记——设计缺口非测试失败）', () => {
    // DESIGN §2.4 审计表结论承接——高频六面：搜索 mod+f / 快速切换 mod+o / palette mod+k /
    // 视图切换零绑定（分段控件指针面诚实登记）/ 复习会话局部键（非注册面）/ 快收集 mod+j；
    // 三段键链全部承载于既有注册面——零新键位（AC-03「零鼠标」= 可发现性问题非可达性问题）
    const table = buildShortcutTable();
    expect(table.length, '审计基座 = 注册表面九枚').toBe(9);
    // 映射四枚 = 设计映射表全集（零第五枚映射——防通胀纪律①数据面）
    for (const id of ['help.open', 'view.focus', 'note.daily', 'note.capture']) {
      expect(actionBindingFor(id), `${id} 映射在位（设计映射表全集面）`).not.toBeNull();
    }
    // 审计表缺口面显式登记（诚实口径 D-1——覆盖率审计结果入迭代笔记；缺口 = 设计定稿非失败）
    expect(actionBindingFor('view.weekly'), '视图切换面 = 零键位绑定（分段控件指针承载——诚实登记）').toBeNull();
    expect(actionBindingFor('view.review'), '复习面 = 会话局部键非注册面（屏上披露优于静态表——诚实登记）').toBeNull();
    expect(actionBindingFor('view.graph'), '图谱面 = 零键位绑定（分段控件指针承载——expert-team-25 it1 诚实登记，view.weekly 同族）').toBeNull();
  });

  it('例7 palette 动作 id × 注册表 def id 交集面钉 = {help.open}（47 枚同源口径 + 跨 id 映射面登记）', async () => {
    // commands.ts 47 枚 id 源码正则抽取（bulk-pdf-plan.test.ts:56 /id: '/g 同源口径——46→47
    // 受控更新 expert-team-25 it2 recall.open 唯一增量（research Cand-3；前序 45→46 =
    // expert-team-25 it1 view.graph，research Cand-1）；双钉联动同轮登记（it1 handoff 纪律：
    // bulk-pdf :57 守护钉 + 本顶格钉两文件同轮）；recall.open 零键位绑定 → 非注册表成员 →
    // 交集面 {help.open} 唯一枚零漂移）
    const commandsSrc = await readFile(join(here, '..', 'commands.ts'), 'utf8');
    const paletteIds = (commandsSrc.match(/id: '([^']+)'/g) ?? []).map((m) => m.slice("id: '".length, -1));
    expect(paletteIds, 'palette 动作 47 枚顶格（recall.open 受控增量——expert-team-25 it2 登记）').toHaveLength(47);
    const registryIds = buildShortcutTable().map((d) => d.id);
    expect(registryIds, '注册表面九枚').toHaveLength(9);
    // 交集现值 = {help.open} 唯一同 id 重合（architecture 实读核定在册）；view.focus↔focus.toggle
    // 等三枚 = 跨 id 语义映射（ACTION_BINDING_MAP 映射表承载——非 id 空间重合面）
    const intersection = registryIds.filter((id) => paletteIds.includes(id));
    expect(intersection, 'id 空间交集钉 = help.open 唯一枚（其余映射经语义映射表面承载）').toEqual(['help.open']);
  });
});