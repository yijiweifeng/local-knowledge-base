/**
 * C95 AI 问答面板——答案面纯函数（来源引用锚定/禁编造 + RAG top-k 上下文构建 + 密钥安全面）测试先写
 * （v0.19.0 批 3；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 C95 + §2 批 3 表② + §4 密钥存储（OQ4 代理裁定）+ §10 安全/隐私）：
 * - 「答案必须附来源笔记引用链接（点击定位，locateIntent 复用）；无来源必须明示『未检索到库内来源』、
 *   禁止编造」——formatAiCitations 纯函数面（引用计数等式 = 禁编造数据面自证；空源明示文案逐字钉死）。
 * - 「RAG top-k 复用检索（同源断言）」——buildAiContext 消费 SearchHit[]（检索管线复用零重排零
 *   再过滤——真实 env SearchService oracle 等价断言承载；spec §12 步 4 同源纪律 C95 侧）。
 * - 「密钥必须 safeStorage 加密存 userData、渲染层永不见真实值」+ spec §4 OQ4「渲染层输入即送 main
 *   加密、显示恒为脱敏态（『省略=保持、空串=清除』语义沿思源 Token 先例）」——toAiConfigPublic
 *   （脱敏公开面：apiKey 恒空串 + hasKey 布尔——siyuan Token AppConfigPublic 脱敏先例同构
 *   ipc.ts L721-722「siyuan.token 恒为空串，另附 hasToken」）+ resolveAiKeyPatch（三分支语义）。
 *   真实 safeStorage 加密行为归 rig/e2e（测试面到纯函数/接口层为止——任务书口径）。
 * - 「对话内容默认会话态不落盘，『存为笔记』仅显式动作」——会话态/落盘边界归 capture/面板编排面
 *   （本文件纯函数面零落盘断言承载；持久化编排 = rig 缺口登记 test-plan §7）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 shared/ai-answer.ts（引用格式化 + 上下文构建——main ai:ask 处理器与渲染层展示双端共用，
 *   ADR-001 方案 B）+ shared/ai-key.ts（密钥脱敏/补丁语义——main safeStorage 链与渲染层显示双端共用）。
 * - formatAiCitations(sources): { items: Array<{ noteId, title }>; empty: boolean; hint: string | null }
 *   ——非空：items = 源计数等式（禁编造）+ empty=false + hint=null；空：items=[] + empty=true +
 *   hint='未检索到库内来源'（EARS 逐字文案）。
 * - buildAiContext(question, hits, topK?): { question, hits }——topK 缺省 AI_RAG_TOP_K=5 提案、
 *   钳制 [1,20]（边界算术 node 实跑：0→1 / -3→1 / 25→20 / 20→20 / 8→8）；hits 原序 slice（零重排——
 *   检索管线复用声明的数据面）。question 原样透传（trim 面属提交守卫——设计待定 §7.2 登记）。
 * - toAiConfigPublic(cfg): { enabled, baseUrl, model, apiKey: '', hasKey }——apiKey 恒空串 + hasKey =
 *   真实值非空（渲染层永不见真实值——JSON 序列化扫描零命中断言承载）。
 * - resolveAiKeyPatch(current, patch): patch undefined→current（省略=保持）/ ''→''（空串=清除）/
 *   非空→patch（替换）——思源 Token 同款语义族（ipc.ts SiyuanConfigPatch L345 先例）。
 *
 * 夹具算术披露（桌面算术联立验算——node 实跑核验 2026-12-24，scratch 脚本第一/二轮）：
 * - top-k 钳制表实算：0→1 / -3→1 / 1→1 / 5→5 / 8→8 / 20→20 / 25→20（min(max(k,1),20) 口径）；
 * - 单句摘要体「紫水晶洞的形成需要高温高压环境。」经真实 createTestEnv + NoteService 落盘回环保真
 *   （第三轮验算 body 往返 OK）——it7 真实 env oracle 面：search('紫水晶洞') 命中 ≥1 → buildAiContext
 *   topK 缺省 5 > 命中数 → hits 原样等值（slice 短数组恒等——重排/再过滤零的判别力：若实现偷加
 *   再过滤/重排该断言必红）。
 * - 密钥夹具 'sk-abc123'/'sk-new'（10/6 码点）——序列化扫描子串判别零命中面。
 * - 引用计数等式：输入 2 条 → 输出 items 2 条（计数等式钉死——禁编造 = 输出可导性自证）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 非空源（it1/it3/it4：2 条夹具）vs 空源（it2：[] 夹具）互斥胜负面 disjoint（空数组永不做计数
 *   等式断言、非空夹具永不做 hint 断言）；hint 文案断言仅空源族。
 * - topK 边界夹具七输入互斥（0/-3/1/5/8/20/25 各归其位——钳制界值 1/20 双侧判别）。
 * - 密钥三分支夹具 disjoint（'sk-new' 替换 / undefined 保持 / '' 清除——三输入三断言零交叉）；
 *   公开面扫描（it12）与分支语义（it11）不同夹具组。
 * - 合法性/存在性/剪枝/容量四闸：it7 真实 env 面——存在性闸语义适用（种子笔记真实落盘 stat 前提，
 *   createTestEnv os.tmpdir 隔离）；合法性闸 = 种子 id UUID 形态（assertValidId 盘上路闸前置）；
 *   剪枝/容量闸零适用面判定如实披露（AI 面零 recent/prefs 写路径夹具）。
 *
 * 红绿预期：shared/ai-answer.ts + shared/ai-key.ts 未建——本文件收集失败即红相位预期红（TS2307 ×2
 * 同族 typecheck 噪声纪律：禁删 import/删测试消除）；12 例全数收集失败侧登记（含 it7/it8 真实 env
 * oracle 例——休眠侧登记口径批 2 D-5 先例：收集失败侧文件内绿守护/可跑例红相位不跑，建件后激活）。
 * 零真实网络纪律：it7 检索为本地 SearchService 直调（零 fetch 零端点）；SSE 流式面归 ai-sse.test。
 * 零真实库（E:\tool\zsk\data 零触达）；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { formatAiCitations, buildAiContext } from '../ai-answer';
import { toAiConfigPublic, resolveAiKeyPatch } from '../ai-key';
import { createTestEnv } from '../../core/__tests__/fixtures';
import type { Note, SearchHit } from '../types';

/** 引用列表视图（提案形状 AiCitationList） */
interface CitationListView {
  items: Array<{ noteId: string; title: string }>;
  empty: boolean;
  hint: string | null;
}

/** 假检索命中夹具（SearchHit 形状 { id, snippet, score }——types.ts L63-68 既有契约） */
function fakeHits(count: number): SearchHit[] {
  return Array.from({ length: count }, (_, i) => ({ id: `hit-${i + 1}`, snippet: `片段 ${i + 1} 紫水晶洞`, score: count - i }));
}

function note(id: string, title: string, body: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
    body,
    relativePath: '',
    absolutePath: undefined
  };
}

describe('C95 来源引用锚定 + 禁编造（spec §9 C95「答案必须附来源笔记引用链接…禁止编造」；预期红：模块未建）', () => {
  it('非空源：items 计数等式（输入 2 → 输出 2）+ noteId/title 透传 + empty=false + hint=null', () => {
    const sources = [
      { noteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', title: '紫水晶洞' },
      { noteId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', title: '晶体生长' }
    ];
    const out = formatAiCitations(sources) as CitationListView;
    expect(out.items.length, '计数等式：输出条目数 === 输入源数（禁编造——零额外条目）').toBe(2);
    expect(out.items, 'noteId/title 原样透传（点击定位 locateIntent 复用数据面——锚定形状锁）').toEqual(sources);
    expect(out.empty, '非空源 empty=false').toBe(false);
    expect(out.hint, '非空源 hint=null（无「未检索到」文案）').toBeNull();
  });

  it('空源明示：empty=true + hint 逐字「未检索到库内来源」（EARS 文案逐字钉死）+ items=[]', () => {
    const out = formatAiCitations([]) as CitationListView;
    expect(out.empty, '空源 empty=true（明示面开关）').toBe(true);
    expect(out.hint, '无来源明示文案逐字（EARS C95「未检索到库内来源」——禁编造的正向披露面）').toBe('未检索到库内来源');
    expect(out.items, '空源 items=[]（零条目——不得以空壳条目充数）').toEqual([]);
  });

  it('禁编造计数自证：输入 2 条 → 输出恰 2 条（输出可导性——每条输出可溯源至输入条目，零虚构 noteId）', () => {
    const sources = [
      { noteId: 'cccccccc-cccc-cccc-cccc-cccccccccccc', title: '甲' },
      { noteId: 'dddddddd-dddd-dddd-dddd-dddddddddddd', title: '乙' }
    ];
    const out = formatAiCitations(sources) as CitationListView;
    expect(out.items.length, '计数等式复验（独立夹具组——禁编造数据面）').toBe(2);
    const inputIds = new Set(sources.map((s) => s.noteId));
    for (const item of out.items) {
      expect(inputIds.has(item.noteId), `输出 noteId ${item.noteId} 必属输入集（虚构条目即红——禁编造判别力）`).toBe(true);
    }
  });

  it('引用锚定形状锁：每条目 noteId+title 双键在位（点击定位锚定数据面——locateIntent 复用前提）', () => {
    const out = formatAiCitations([{ noteId: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', title: '锚定夹具' }]) as CitationListView;
    expect(out.items.length, '单源单条目').toBe(1);
    expect(Object.keys(out.items[0]).sort(), '条目键集 = [noteId, title]（形状锁——database-view 形状即契约先例同族）')
      .toEqual(['noteId', 'title']);
  });
});

describe('C95 RAG top-k 上下文构建（检索管线复用同源——spec §12 步 4 同源纪律 C95 侧；预期红：模块未建）', () => {
  it('topK 缺省 = 5：8 条命中 → 上下文 5 条（AI_RAG_TOP_K=5 提案缺省——钳制表实算）', () => {
    const ctx = buildAiContext('紫水晶洞', fakeHits(8));
    expect(ctx.hits.length, '缺省 topK=5 → 8 条截为 5（缺省值提案——设计轮锁定时常量随动 D-1）').toBe(5);
  });

  it('topK 钳制边界：0→1 / -3→1 / 25→20 / 20→20 / 8→8（min(max(k,1),20) 实算表——界值双侧判别）', () => {
    expect(buildAiContext('q', fakeHits(8), 0).hits.length, '0 → 1（下界）').toBe(1);
    expect(buildAiContext('q', fakeHits(8), -3).hits.length, '-3 → 1（下界负值钳）').toBe(1);
    expect(buildAiContext('q', fakeHits(25), 25).hits.length, '25 → 20（上界截断——命中池 25 充足判别）').toBe(20);
    expect(buildAiContext('q', fakeHits(25), 20).hits.length, '20 → 20（恰上限零截断界值）').toBe(20);
    expect(buildAiContext('q', fakeHits(8), 8).hits.length, '8 → 8（池内恰足零截断）').toBe(8);
  });

  it('上下文同源 oracle（真实 env 休眠侧）：buildAiContext(q, hits).hits === SearchService 直出 hits（零重排零再过滤——检索管线复用同源零漂移）', async () => {
    const env = await createTestEnv();
    try {
      await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '紫水晶洞笔记', '紫水晶洞在高温高压下形成。'));
      const hits = await env.search.search('紫水晶洞', 10);
      expect(hits.length, '种子笔记命中 ≥1（索引新鲜度——写入即刻可检索口径 mcp-tools.test 同族）').toBeGreaterThan(0);
      const ctx = buildAiContext('紫水晶洞', hits);
      expect(ctx.hits, 'hits 原样（slice 短数组恒等——若实现偷加重排/再过滤/二次截断该断言必红）').toEqual(hits);
      expect(ctx.question, 'question 原样透传').toBe('紫水晶洞');
    } finally {
      await env.cleanup();
    }
  });

  it('question 透传口径：含空白原样（trim 面属提交守卫——设计待定 §7.2 登记；本面钉零改写）', () => {
    const ctx = buildAiContext('  带空白问题  ', fakeHits(3));
    expect(ctx.question, 'question 字节级透传（纯函数零改写——trim/校验面分离纪律）').toBe('  带空白问题  ');
  });
});

describe('C95 密钥安全面（OQ4 代理裁定 + spec §4「渲染层永不见真实值」——思源 Token 脱敏先例同构；预期红：模块未建）', () => {
  const realKey = 'sk-abc123';

  it('公开面脱敏：toAiConfigPublic → apiKey 恒空串 + hasKey=true + 序列化零命中真实值', () => {
    const pub = toAiConfigPublic({ enabled: true, baseUrl: 'https://api.example.com/v1', apiKey: realKey, model: 'test-model' });
    expect(pub.apiKey, '公开面 apiKey 恒空串（渲染层永不见真实值——AppConfigPublic.siyuan.token 同构先例）').toBe('');
    expect(pub.hasKey, 'hasKey=true（真实值非空——存在性布尔披露）').toBe(true);
    expect(JSON.stringify(pub), `序列化扫描零命中真实值「${realKey}」（脱敏不变量——任何携带路径即红）`).not.toContain(realKey);
  });

  it('空密钥形态：apiKey="" → hasKey=false + 公开面 apiKey 仍空串（未配置态数据面——「未配置」引导态判据源）', () => {
    const pub = toAiConfigPublic({ enabled: false, baseUrl: '', apiKey: '', model: '' });
    expect(pub.hasKey, '空密钥 → hasKey=false').toBe(false);
    expect(pub.apiKey, '空密钥公开面仍空串（形状恒定——消费端零分支）').toBe('');
    expect(pub.enabled, 'enabled 透传（默认关闭面——spec §2 C95「默认关闭+启用披露」数据前提）').toBe(false);
  });

  it('补丁三分支（思源 Token 同款语义族）：非空替换 / undefined 保持 / 空串清除', () => {
    expect(resolveAiKeyPatch('old-key-value', 'sk-new'), '非空 patch → 替换（输入即送 main 加密链前置语义）').toBe('sk-new');
    expect(resolveAiKeyPatch('old-key-value', undefined), 'undefined patch → 保持现值（省略=保持——SiyuanConfigPatch L345 先例）').toBe('old-key-value');
    expect(resolveAiKeyPatch('old-key-value', ''), '空串 patch → 清除（空串=清除语义——显示恒脱敏态配合面）').toBe('');
  });

  it('真实值零残留链扫描：公开面 JSON 对两代真实值零命中 + 补丁产物 main 侧语义钉死（反作弊扫描面）', () => {
    const replaced = resolveAiKeyPatch(realKey, 'sk-new');
    const pub = toAiConfigPublic({ enabled: true, baseUrl: 'https://x.example', apiKey: replaced, model: 'm' });
    const pubJson = JSON.stringify(pub);
    expect(pubJson, '公开面序列化零命中一代真实值（真实值仅存 main/safeStorage 链——渲染层接口面零残留）').not.toContain('sk-abc123');
    expect(pubJson, '公开面序列化零命中二代真实值（替换链残留扫描）').not.toContain('sk-new');
    expect(replaced, '补丁产物 = 二代真实值（main 侧加密链入参语义——渲染层接口面不携）').toBe('sk-new');
  });
});