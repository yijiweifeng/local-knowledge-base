/**
 * C88 智能相关笔记 — shared/related-notes.ts 纯函数测试先写（v0.17.0 批 1；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。零模型共现：三维理由（共链/共标签/token 重叠）+ 加权评分 +
 * top-N 排序 + 强度披露 + 孤立笔记兜底。
 *
 * 依据（EARS 回溯，spec.md §9 C88）：
 * - ①「When 任一笔记打开，相关面板必须展示 top-N 相关且每条附可解释理由（共链/共标签/token
 *   重叠维度标注），无相关呈空态文案。」
 * - ②「When 库发生编辑，相关数据必须增量更新、不得入全量热点路径。」——纯函数单篇按需计算
 *   （零全局副作用）；增量服务面（core/related-notes-service.ts）属 Phase 3 实现域（缺口披露）。
 * - ③「When 零链接零标签孤立笔记打开，系统必须以 token 重叠兜底并披露理由强度、不得呈虚假关联。」
 *
 * 契约（system-design §4.1/§4.2 锁定，测试逐条对照）：
 * - buildRelatedIndex(notes, tokenize: TokenizeFn): RelatedIndex——内部 buildLinkGraph 一次
 *   （shared/wiki-links 同源复用）；NoteFeature = {id,title,tags,outLinkIds:Set,tokens:Set}
 *   （outLinkIds = LinkGraph.outBySource 口径——仅出链；tokens = 标题+正文注入分词 2-gram 去重）。
 * - scoreRelated(index, targetId, limit?): RelatedItem[]——{id,title,score,strength,reasons}；
 *   reasons = [{dimension, detail}]（dimension ∈ shared-link|shared-tag|token-overlap）。
 * - 权重表（§4.2）：shared-tag ×3/标签；shared-link ×2/条（出链目标交集——「共链邻居的邻居」，
 *   单方向直链不构成本维度）；token-overlap ×1/个。score = 三维度加权和。
 * - 候选剪枝：三维交集均空 → 零分不候选。强度：维度数 ≥2 → strong；恰 1 且非 token-overlap →
 *   medium；仅 token-overlap → weak（EARS ③ 兜底披露档）。
 * - 排序 tie-break：score 降序 → updatedAt 降序 → id 字典序（确定性纪律——§4.2 表末行）。
 * - RELATED_TOP_N = 8（shared/constants.ts 追加，C-7 锁定）；limit 参数可覆盖缺省。
 * - 模块纪律：shared 纯函数零 IO 零 Electron 零 DOM（esbuild MCP bundle 可达性硬约束）；
 *   不得 import core（方向纪律——TokenizeFn 依赖倒置注入；本测试文件跨层注入真实 Tokenizer
 *   属测试侧特权，被测模块本体不得反向依赖）。
 *
 * 夹具算术披露（token 数 = Tokenizer 2-gram 口径实算，权重钉死依赖零污染前提）：
 * - 共链维度用零分词链接目标（标题纯标点「??」——WIKI_LINK_RE 接受任意非方括号内文，
 *   titleToId trim 精确匹配）：链接文本不贡献 token，shared-link 权重可纯净钉死。
 * - 单维度样本分数精确断言（6 = 2 标签 ×3；2 = 1 共链 ×2；3 = 3 重叠 ×1；5 = 标签×3+共链×2；
 *   7 = 三维叠加）——权重表逐格钉死，实现偏离即红。
 * - 标题/正文 token 集互斥性逐夹具人工核验（拉丁标题互异 + CJK 正文 2-gram 无交集）。
 *
 * 红绿预期：模块未建——本文件收集失败即红相位预期红；Phase 3 建模块后按本契约转绿。
 * 面板落位/Esc 序表（互斥组第五成员，§4.5）为渲染层 rig 手工面——缺口披露，本文件不涉。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRelatedIndex, scoreRelated } from '../related-notes';
import { Tokenizer } from '../../core/search/tokenizer';
import type { TokenizeFn, RelatedIndex, RelatedItem, RelatedDimension, RelatedStrength } from '../related-notes';
import { RELATED_TOP_N } from '../constants';
import type { Note } from '../types';

/** 真实分词器注入（2-gram 口径单一来源——tokenizer.ts:12-41；测试跨层特权，被测模块不得 import core） */
const tokenizer = new Tokenizer();
const tokenize: TokenizeFn = (text: string): string[] => tokenizer.tokenize(text);

/** 笔记夹具（Note 模型直构；updatedAt 可覆写——tie-break 测试用） */
function note(id: string, title: string, opts: { tags?: string[]; body?: string; updatedAt?: string } = {}): Note {
  return {
    meta: {
      id,
      type: 'note',
      title,
      tags: opts.tags ?? [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: opts.updatedAt ?? '2026-01-02T00:00:00.000Z'
    },
    body: opts.body ?? '',
    relativePath: `notes/${id}.md`
  };
}

/** 深冻结（纯函数不可变性证明——strict 模式下变更即抛） */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/** 维度提取辅助 */
function dimsOf(item: RelatedItem): RelatedDimension[] {
  return item.reasons.map((r) => r.dimension);
}

describe('C88 buildRelatedIndex 特征面（system-design §4.1——索引形状与口径）', () => {
  it('索引形状：features Map 逐篇建档（id/title/tags 透传）+ builtAt 为合法 ISO 时间戳', () => {
    const notes = [note('id-s', 'Alpha', { tags: ['golang'] }), note('id-a', 'Beta', { tags: ['rust'] })];
    const index = buildRelatedIndex(notes, tokenize) as RelatedIndex;
    expect(index.features, 'features 应为 Map 且逐篇建档（全库一次构建）').toBeInstanceOf(Map);
    expect(index.features.size, '每篇笔记应各有一条特征').toBe(2);
    const s = index.features.get('id-s');
    expect(s, 'id-s 特征应存在').toBeDefined();
    expect(s!.title, 'title 应透传（面板行渲染数据源）').toBe('Alpha');
    expect(s!.tags, 'tags 应透传（共标签维度数据源）').toEqual(['golang']);
    expect(index.builtAt, 'builtAt 应为合法 ISO 8601 时间戳（§4.1 RelatedIndex.builtAt）').toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(Number.isNaN(Date.parse(index.builtAt)), 'builtAt 应可被 Date 解析').toBe(false);
  });

  it('tokens = 标题+正文 2-gram 集（去重 Set；标题词进 token 集——§4.1 NoteFeature.tokens）', () => {
    const index = buildRelatedIndex([note('id-s', '知识库', { body: '知识库治理' })], tokenize) as RelatedIndex;
    const tokens = index.features.get('id-s')!.tokens;
    expect(tokens, 'tokens 应为 Set（去重语义——「知识库」重复出现只计一次）').toBeInstanceOf(Set);
    expect(tokens.has('知识'), '标题 CJK 2-gram 应入集（「知识库」→ 知识/识库）').toBe(true);
    expect(tokens.has('识库'), '标题 2-gram 第二段应入集').toBe(true);
    expect(tokens.has('治理'), '正文 2-gram 应入集').toBe(true);
    expect(tokens.has('库治'), '跨标题/正文边界的连续段按各自 CJK run 切分（正文「知识库治理」含库治）').toBe(true);
  });

  it('outLinkIds 仅出链（LinkGraph.outBySource 口径）：单向直链不反注入链侧', () => {
    const notes = [
      note('id-s', 'Alpha', { body: '参见 [[??]]' }),
      note('id-c', '??', { body: '被引用目标' })
    ];
    const index = buildRelatedIndex(notes, tokenize) as RelatedIndex;
    const sOut = index.features.get('id-s')!.outLinkIds;
    const cOut = index.features.get('id-c')!.outLinkIds;
    expect(sOut, 'S 出链应解析 ?? 标题命中 C').toEqual(new Set(['id-c']));
    expect(cOut.size, 'C 无出链——出链口径单向（共链维度 = 双方出链目标交集，非链接关系本身）').toBe(0);
  });

  it('未解析标题不入 outLinkIds（宁缺勿错——wiki-links 解析口径同源复用，不重造围栏/歧义排除）', () => {
    const index = buildRelatedIndex([note('id-s', 'Alpha', { body: '参见 [[不存在的标题]]' })], tokenize) as RelatedIndex;
    expect(index.features.get('id-s')!.outLinkIds.size, '目标不存在不建链——outLinkIds 应为空集').toBe(0);
  });
});

describe('C88 三维评分权重表（system-design §4.2——×3/×2/×1 逐格钉死；EARS C88-①维度标注）', () => {
  it('shared-tag ×3/标签：2 个共享标签且零其他信号 → score 恰为 6，strength=medium（恰 1 维非重叠）', () => {
    const s = note('id-s', 'Alpha', { tags: ['golang', 'rust'], body: '番茄烹饪食谱大全' });
    const a = note('id-a', 'Beta', { tags: ['golang', 'rust', 'dev'], body: '知识库治理项目计划' });
    const results = scoreRelated(buildRelatedIndex([s, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item, '共享 2 标签候选应在结果集内').toBeDefined();
    expect(item!.score, 'score = 2 共享标签 ×3 = 6（标题/正文 2-gram 互斥零污染——夹具算术见文件头）').toBe(6);
    expect(dimsOf(item!), '单维度应恰为 shared-tag').toEqual(['shared-tag']);
    // 最小类型标注修正（TS6196 授权残项处置——任务书 §二）：as RelatedStrength 同型标注（文件既有
    // as RelatedDimension[] 转换惯用法同款）；类型导入使用锚成立，断言语义零改动
    expect(item!.strength as RelatedStrength, '恰 1 维且非 token-overlap → medium（§4.2 强度判定）').toBe('medium');
    expect(item!.reasons[0].detail, 'detail 应为简体中文可读明细（「共标签：golang rust」形态——可解释理由本体）')
      .toMatch(/[\u4e00-\u9fff]/);
    expect(item!.reasons[0].detail, '共标签 detail 应含共享标签名（渲染层披露数据源）').toContain('golang');
  });

  it('shared-link ×2/条：出链目标交集 1 条且零其他信号 → score 恰为 2（单方向直链不构成——口径对照下条）', () => {
    const s = note('id-s', 'Alpha', { body: '参见 [[??]] 甲物' });
    const c = note('id-c', '??', { body: '被共同引用' });
    const a = note('id-a', 'Beta', { body: '亦见 [[??]] 乙谈' });
    const results = scoreRelated(buildRelatedIndex([s, c, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item, '共链邻居的邻居（A 与 S 同指 ??）应在结果集内').toBeDefined();
    expect(item!.score, 'score = 1 共链 ×2 = 2（链接目标标题「??」零分词——token 维度零污染）').toBe(2);
    expect(dimsOf(item!), '单维度应恰为 shared-link').toEqual(['shared-link']);
    expect(item!.strength, 'shared-link 单维 → medium').toBe('medium');
    expect(results.some((r) => r.id === 'id-c'), 'C 对 S 零信号（出链交集空/标签空/token 空）应被剪枝').toBe(false);
  });

  it('单方向直链不构成 shared-link 维度（口径锁定：维度 = 双方出链目标交集——S→C 直链时 S-C 对零信号）', () => {
    // 链接目标标题用零分词标点「??」——隔离链接文本对 token 重叠维度的污染（文件头夹具算术）
    const s = note('id-s', 'Alpha', { body: '直链 [[??]]' });
    const b = note('id-b', '??', { body: '被引用目标' });
    const results = scoreRelated(buildRelatedIndex([s, b], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    expect(results, 'S→B 直链（B 无出链）不构成交集信号——不得呈虚假关联（EARS C88-③ 底线同构）')
      .toEqual([]);
  });

  it('token-overlap ×1/个：3 个共享 2-gram 且零其他信号 → score 恰为 3，strength=weak（仅重叠档）', () => {
    const s = note('id-s', 'Delta', { body: '紫水晶洞交易策略' });
    const a = note('id-a', 'Epsilon', { body: '紫水晶洞市场行情' });
    const results = scoreRelated(buildRelatedIndex([s, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item, '词面重叠候选应在结果集内').toBeDefined();
    expect(item!.score, 'score = 3 共享 token（紫水/水晶/晶洞）×1 = 3').toBe(3);
    expect(dimsOf(item!), '单维度应恰为 token-overlap').toEqual(['token-overlap']);
    expect(item!.strength, '仅 token-overlap → weak（EARS ③ 兜底披露档——UI「文本相似（弱关联）」数据源）')
      .toBe('weak');
  });

  it('标题词参与 token 集（标题重叠计入 token-overlap 维度——§4.1 tokens = 标题+正文）', () => {
    const s = note('id-s', '番茄食谱', { body: '日常烹饪记录' });
    const a = note('id-a', '番茄种植', { body: '阳台园艺笔记' });
    const results = scoreRelated(buildRelatedIndex([s, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item, '标题共享词候选应在结果集内').toBeDefined();
    expect(item!.score, '标题「番茄」共享 2-gram 番茄 ×1 = 1（正文零交集——纯标题词权重路径）').toBe(1);
    expect(dimsOf(item!), '仅 token-overlap（标题词贡献）').toEqual(['token-overlap']);
  });

  it('维度叠加：标签×3 + 共链×2 + 重叠×2 → score 恰为 7，strength=strong（≥2 维），三维理由齐备且各维至多一条', () => {
    const s = note('id-s', 'Zeta', { tags: ['golang'], body: '参见 [[??]] 紫水晶洞' });
    const c = note('id-c', '??', { body: '共同目标' });
    const a = note('id-a', 'Eta', { tags: ['golang', 'dev'], body: '亦见 [[??]] 紫水晶湖' });
    const results = scoreRelated(buildRelatedIndex([s, c, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item, '三维候选应在结果集内').toBeDefined();
    expect(item!.score, 'score = 1 标签×3 + 1 共链×2 + 2 重叠（紫水/水晶）×1 = 7').toBe(7);
    const dims = dimsOf(item!);
    expect(new Set(dims).size, '各维度理由至多一条（维度去重）').toBe(dims.length);
    for (const dim of ['shared-tag', 'shared-link', 'token-overlap'] as RelatedDimension[]) {
      expect(dims, `三维叠加应含 ${dim} 维度理由`).toContain(dim);
    }
    expect(item!.strength, '维度数 ≥2 → strong（§4.2 强度判定）').toBe('strong');
  });

  it('二维叠加（标签+共链，零重叠）：score 恰为 5，strength=strong（「≥2 维」边界——恰 2 维即 strong）', () => {
    const s = note('id-s', 'Alpha', { tags: ['golang'], body: '参见 [[??]] 甲物' });
    const c = note('id-c', '??', { body: '共同目标' });
    const a = note('id-a', 'Beta', { tags: ['golang', 'rust'], body: '亦见 [[??]] 乙谈' });
    const results = scoreRelated(buildRelatedIndex([s, c, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item!.score, 'score = 1 标签×3 + 1 共链×2 = 5（正文 2-gram 互斥零重叠）').toBe(5);
    expect(item!.strength, '恰 2 维 → strong（≥2 维下界——强度判定边界钉死）').toBe('strong');
  });

  it('共链 2 条：score = 2×2 = 4（权重逐条累计——「共引用 2 篇笔记」detail 数字同源）', () => {
    // 双链接目标均零分词（「??」/「。」标点标题）；正文 CJK 2-gram 互斥（甲引/乙引 vs 丙引/丁引）
    const s = note('id-s', 'Alpha', { body: '甲引 [[??]] 乙引 [[。]]' });
    const c1 = note('id-c1', '??', { body: '目标一' });
    const c2 = note('id-c2', '。', { body: '目标二' });
    const a = note('id-a', 'Beta', { body: '丙引 [[??]] 丁引 [[。]]' });
    const results = scoreRelated(buildRelatedIndex([s, c1, c2, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    const item = results.find((r) => r.id === 'id-a');
    expect(item!.score, 'score = 2 共链（??/点）×2 = 4').toBe(4);
    expect(item!.reasons.find((r) => r.dimension === 'shared-link')!.detail, '共链 detail 应含数量语义（2 条）')
      .toMatch(/[\u4e00-\u9fff]/);
  });
});

describe('C88 排序与稳定 tie-break（system-design §4.2 确定性纪律；§11 坑 #10 沉默逻辑错误靶点）', () => {
  it('score 同分 → updatedAt 降序 → id 字典序（三级 tie-break 全链钉死——同输入恒同输出）', () => {
    const s = note('id-src', 'T0', { tags: ['shared'], body: '档案索引' });
    const a = note('id-cand-a', 'T1', { tags: ['shared'], body: '乙文志', updatedAt: '2026-01-03T00:00:00.000Z' });
    const b = note('id-cand-b', 'T2', { tags: ['shared'], body: '丙文录', updatedAt: '2026-01-02T00:00:00.000Z' });
    const d = note('id-cand-d', 'T4', { tags: ['shared'], body: '戊文述', updatedAt: '2026-01-02T00:00:00.000Z' });
    const c = note('id-cand-c', 'T3', { tags: ['shared'], body: '丁文记', updatedAt: '2026-01-01T00:00:00.000Z' });
    const index = buildRelatedIndex([s, a, b, d, c], tokenize) as RelatedIndex;
    const results = scoreRelated(index, 'id-src') as RelatedItem[];
    expect(results.map((r) => r.id), '同分 3（各 1 共享标签 ×3）→ updatedAt 降序（A 03 前）；B/D 同 02 → id 字典序 b<d；C 01 末')
      .toEqual(['id-cand-a', 'id-cand-b', 'id-cand-d', 'id-cand-c']);
  });

  it('score 降序优先于时间（新不如分高——权重排序语义）', () => {
    const s = note('id-src', 'Root', { tags: ['common', 'common2'], body: 'baseline' });
    const strong = note('id-strong', 'S1', { tags: ['common', 'common2'], body: 'w9', updatedAt: '2026-01-01T00:00:00.000Z' });
    const weak = note('id-weak', 'W1', { tags: ['common'], body: 'w8', updatedAt: '2026-01-09T00:00:00.000Z' });
    const results = scoreRelated(buildRelatedIndex([s, strong, weak], tokenize) as RelatedIndex, 'id-src') as RelatedItem[];
    expect(results.map((r) => r.id), 'strong（2 共享标签 ×3=6）应压过时间更新的 weak（1 共享标签 ×3=3）').toEqual(['id-strong', 'id-weak']);
  });

  it('limit 缺省 = RELATED_TOP_N=8；limit 显式覆盖切片且保持排序', () => {
    expect(RELATED_TOP_N, 'RELATED_TOP_N 应为 8（shared/constants.ts 追加——C-7 锁定）').toBe(8);
    const s = note('id-src', 'Root', { tags: ['common'], body: 'baseline' });
    const candidates = Array.from({ length: 10 }, (_, i) => note(
      `id-c${i + 1}`,
      `C${i + 1}`,
      {
        tags: ['common'],
        body: `w${i + 1}`,
        updatedAt: `2026-01-${String(10 - i).padStart(2, '0')}T00:00:00.000Z`
      }
    ));
    const index = buildRelatedIndex([s, ...candidates], tokenize) as RelatedIndex;
    const full = scoreRelated(index, 'id-src') as RelatedItem[];
    expect(full, '10 候选同分 3 → 缺省 limit 应截为 RELATED_TOP_N=8').toHaveLength(8);
    expect(full.map((r) => r.id), '8 条应按 updatedAt 降序（c1 最新在前）').toEqual(
      ['id-c1', 'id-c2', 'id-c3', 'id-c4', 'id-c5', 'id-c6', 'id-c7', 'id-c8']
    );
    const limited = scoreRelated(index, 'id-src', 3) as RelatedItem[];
    expect(limited, 'limit=3 应恰返回 3 条').toHaveLength(3);
    expect(limited.map((r) => r.id), 'limit 切片应保持排序语义（前 3 即缺省序前 3）').toEqual(['id-c1', 'id-c2', 'id-c3']);
  });
});

describe('C88 候选剪枝/自身排除/空态（EARS C88-①「无相关呈空态」+ ③「不得呈虚假关联」）', () => {
  it('零信号候选排除：无任何维度的笔记不入结果（三集合交集均空 → 零分不候选）', () => {
    const s = note('id-s', 'Alpha', { tags: ['golang'], body: '紫水晶洞交易策略' });
    const related = note('id-r', 'Beta', { tags: ['golang'], body: '知识库治理' });
    const zero = note('id-zero', 'Gamma', { tags: ['tomato'], body: '番茄烹饪食谱大全' });
    const results = scoreRelated(buildRelatedIndex([s, related, zero], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    expect(results.some((r) => r.id === 'id-zero'), '零信号候选不得入结果（不得呈虚假关联）').toBe(false);
    expect(results.map((r) => r.id), '仅共享标签候选应入结果').toEqual(['id-r']);
  });

  it('自身排除：目标笔记在特征集内（含自指链接）也不得出现在结果', () => {
    const s = note('id-s', 'Self', { body: '自指 [[Self]] 参见 [[??]]' });
    const c = note('id-c', '??', { body: '目标' });
    const a = note('id-a', 'Alpha', { body: '亦见 [[??]]' });
    const results = scoreRelated(buildRelatedIndex([s, c, a], tokenize) as RelatedIndex, 'id-s') as RelatedItem[];
    expect(results.some((r) => r.id === 'id-s'), '相关计算必须排除自身（架构纪律——DESIGN §4.2）').toBe(false);
    expect(results.some((r) => r.id === 'id-a'), '排除自身不影响他候选（自指不污染共链维度）').toBe(true);
  });

  it('空库/仅自身/目标不在索引：一律空数组不抛错（面板 EmptyState 数据面）', () => {
    expect(scoreRelated(buildRelatedIndex([], tokenize) as RelatedIndex, 'id-x') as RelatedItem[], '空库索引评分应空数组不抛错')
      .toEqual([]);
    const only = [note('id-s', 'Alpha', { body: '正文' })];
    expect(scoreRelated(buildRelatedIndex(only, tokenize) as RelatedIndex, 'id-s') as RelatedItem[], '仅自身一篇应空数组')
      .toEqual([]);
    const index = buildRelatedIndex(only, tokenize) as RelatedIndex;
    expect(scoreRelated(index, 'id-missing') as RelatedItem[], '目标 id 不在索引应空数组不抛错（main 侧 NotFoundError 属服务面）')
      .toEqual([]);
  });
});

describe('C88 纯度与模块纪律（EARS C88-② 数据面前提：单篇按需计算零副作用；§4.1 硬约束）', () => {
  it('深冻结输入不抛错 + 两次调用输出深相等（确定性——增量刷新零漂移；纯函数零变更副作用）', () => {
    const notes = deepFreeze([
      note('id-s', 'Alpha', { tags: ['golang'], body: '参见 [[??]] 紫水晶洞' }),
      note('id-c', '??', { body: '共同目标' }),
      note('id-a', 'Beta', { tags: ['golang', 'dev'], body: '亦见 [[??]] 紫水晶湖' })
    ]);
    const index = buildRelatedIndex(notes, tokenize) as RelatedIndex;
    const first = scoreRelated(index, 'id-s') as RelatedItem[];
    const second = scoreRelated(index, 'id-s') as RelatedItem[];
    expect(second, '同索引两次评分输出应深相等（确定性纪律——§4.2 tie-break 同口径）').toEqual(first);
    expect(first.length, '冻结输入下计算应正常产出').toBeGreaterThan(0);
  });

  it('模块纪律：shared/related-notes.ts 零 electron/零 core/零 node IO import（esbuild MCP bundle 可达性 + 方向纪律）', async () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', 'related-notes.ts'), 'utf8');
    expect(src, 'shared/related-notes.ts 不得 import electron（双端同源纯函数硬约定——bulk/prefs 先例同款）').not.toMatch(/from\s+'electron'/);
    expect(src, 'shared/related-notes.ts 不得 import core（方向纪律 constants.ts:28-30——分词经 TokenizeFn 注入，不得反向依赖）')
      .not.toMatch(/from\s+'(\.\.\/)+core\//);
    expect(src, 'shared/related-notes.ts 不得 import node: 内建（纯函数零 IO——§4.1 硬约束）').not.toMatch(/from\s+'node:/);
    expect(src, 'shared/related-notes.ts 不得触碰 DOM 全局（纯函数零 DOM——MCP bundle 可达性）').not.toMatch(/\b(document|window)\b/);
  });
});