/**
 * C109 网页剪藏快照——快照模型/元数据/渲染输入契约纯函数面测试先写（v0.19.0 批 3；QA「严过关」
 * 撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（EARS 回溯，spec.md §9 C109 + §2 批 3 表④ + §10 数据边界绝对清单①）：
 * - 「When 用户触发剪藏（用户显式网络行为），系统必须将正文级内容存为 Markdown 笔记（含来源链接；
 *   媒体本地化复用 C10 导入管线）」——buildClipNote 纯函数面：Note 草稿构造（来源链接 url 携带 +
 *   正文 markdown 透传 + 元数据契约）。抓取编排（用户显式触发出网——§10①「现存对外网络行为均
 *   用户显式配置/触发：…C109 剪藏」）与媒体本地化 C10 管线复用 = rig/集成面（缺口登记 §7）。
 * - 「If 正文提取失败，系统必须降级为既有 C02 元数据行为并披露、不得丢内容不得报错崩溃」——
 *   降级路径纯函数面：degraded 快照 → C02 元数据行为（link 型提案）+ 披露 body 非空（失败事实
 *   不丢）+ 零抛错（不崩溃数据面）。
 * - 「首版仅承诺常见文章结构（文案诚实披露）」——文案面归渲染/rig（缺口登记 §7）；本文件钉
 *   数据契约（markdown 字节级透传 = 渲染输入契约零改写）。
 *
 * 数据来源边界披露（任务书口径：「数据来源边界待架构师定——先写可测面：快照模型/元数据/渲染输入
 * 契约；不可测面登记缺口归 rig」）：
 * - 可测面（本文件承载）：ClipSnapshot 模型键集 / buildClipNote 草稿构造（类型/url/title/body/
 *   时间戳/UUID 形态）/ 降级元数据行为 / url 校验拒绝面 / 重复剪藏独立性 / 渲染输入透传契约。
 * - 不可测面（缺口归 rig/集成，§7 登记）：fetch 抓取编排（用户显式触发纪律——真实网络零触）/
 *   正文提取算法（常见文章结构承诺面）/ 媒体本地化 C10 管线复用（media-service 落盘链）/
 *   失败降级的状态栏披露文案 / note 落盘 IPC 编排（clip:save 频道面——batch3-contract-guards 承载）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 落位提案 shared/clip-snapshot.ts（快照模型与构造规则——ADR-001 方案 B；抓取编排在 main
 *   link-fetcher 同族面，模型/规则双端可复用落 shared；架构域裁定改址预授权）。
 * - ClipSnapshot = { url, title, fetchedAt, markdown, mediaRefs, degraded, degradeReason? }
 *   （七键模型——degradeReason 仅降级形态可选携带）。
 * - buildClipNote(snapshot, now?): Note 草稿——正常：type='note' + meta.url=来源链接 + body=
 *   markdown 字节级透传 + meta.title；降级：type='link'（C02 元数据行为同族——link:save 先例）+
 *   url/title 保留 + body=披露标记文案（非空——「不得丢内容」数据面：失败事实披露载体；措辞设计
 *   待定 §7.2）；id=UUID（randomUUID 形态——UUID_PATTERN 核验）；createdAt/updatedAt=now 注入
 *   （缺省 new Date()——固定时钟单测纪律 daily-note.ts:12 先例）；relativePath=''（草稿形态——
 *   tools-write.draftNote L18-35 同族）。url trim 空 → 抛原生 Error（shared 零 core import 方向
 *   纪律——ValidationError 不可达；校验拒绝语义承载，错误类型设计待定 §7.2）。
 *
 * 夹具算术披露（桌面算术联立验算——node 实跑核验 2026-12-24）：
 * - 时间戳：now = new Date(2026, 11, 24, 10, 0)（本地固定时钟）→ toISOString() 双侧同表达式
 *   （TZ 无关判别——期望值与夹具同构生成）；fetchedAt ISO 8601 形态（/\d{4}-\d{2}-\d{2}T/ 判别）。
 * - UUID 形态：夹具 id 全 UUID_PATTERN 核验（constants.ts:83 既有正则——合法性闸前置）。
 * - 计数断言：降级 body 非空 length>0；重复剪藏两 id 互异（集合 size=2）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 正常形态（it2/it3/it8/it9/it10：degraded=false + markdown 非空）vs 降级形态（it4/it5：
 *   degraded=true + markdown 空串 + degradeReason）互斥胜负面 disjoint（两族快照夹具字段值互斥，
 *   断言面零交叉——正常族永不施降级断言、降级族永不施 markdown 透传断言）。
 * - url 校验拒绝（it6：trim 空）与合法 url（其余用例 https 形态）disjoint；title 空 fallback
 *   （it7）与常规 title 夹具 disjoint。
 * - 合法性/存在性/剪枝/容量四闸：本文件零 IO 零盘上（buildClipNote 纯构造——落盘编排归 rig）；
 *   合法性闸语义适用 = 夹具 id/url 形态核验（UUID_PATTERN + https 前缀）；存在性/剪枝/容量闸
 *   零适用面判定如实披露（防后续批误读为遗漏；批 2 报告 §7-1 同口径）。
 *
 * 红绿预期：shared/clip-snapshot.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck
 * 噪声纪律：禁删 import/删测试消除）；10 例全数收集失败侧登记（test-plan 台账闭合表）；Phase 3
 * C109 迭代建件后参与红绿。媒体面触达纪律承用（media-player 碰撞教训 test-plan §5 批 2 先例）：
 * 本文件零媒体字形/零 readFile+toContain 代理串断言面——C10 媒体本地化归 rig（§7 登记），若批 3
 * 施工触媒体调用点迁移须先 grep 测试面代理串（教训入表纪律延续）。零真实网络（纯构造零 fetch——
 * 用户显式触发纪律归编排面）；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { buildClipNote } from '../clip-snapshot';
import { UUID_PATTERN } from '../constants';
import type { ClipSnapshot } from '../clip-snapshot';
import type { Note } from '../types';

/** 正常快照夹具（degraded=false——markdown 非空形态） */
function normalSnapshot(overrides: Partial<ClipSnapshot> = {}): ClipSnapshot {
  return {
    url: 'https://example.com/article/amethyst',
    title: '紫水晶洞的形成条件',
    fetchedAt: '2026-12-24T02:00:00.000Z',
    markdown: '# 紫水晶洞\n\n高温高压环境下结晶。\n',
    mediaRefs: [],
    degraded: false,
    ...overrides
  };
}

/** 降级快照夹具（degraded=true——提取失败形态；markdown 空串 + degradeReason） */
function degradedSnapshot(overrides: Partial<ClipSnapshot> = {}): ClipSnapshot {
  return {
    url: 'https://example.com/broken/page',
    title: '降级剪藏页',
    fetchedAt: '2026-12-24T02:10:00.000Z',
    markdown: '',
    mediaRefs: [],
    degraded: true,
    degradeReason: '正文提取失败',
    ...overrides
  };
}

describe('C109 快照模型与正常构造（spec §9 C109「正文级内容存为 Markdown 笔记（含来源链接）」；预期红：模块未建）', () => {
  it('快照夹具七键模型面：必备六键键集钉死（degradeReason 仅降级形态可选——形状锁 lite 披露）', () => {
    const snap = normalSnapshot();
    expect(Object.keys(snap).sort(), '必备键集 = degraded/fetchedAt/markdown/mediaRefs/title/url（degradeReason 缺省不携）')
      .toEqual(['degraded', 'fetchedAt', 'markdown', 'mediaRefs', 'title', 'url']);
    const deg = degradedSnapshot();
    expect(Object.keys(deg).sort(), '降级形态增携 degradeReason（七键全集）')
      .toEqual(['degradeReason', 'degraded', 'fetchedAt', 'markdown', 'mediaRefs', 'title', 'url']);
  });

  it('正常构造：type=note + meta.url 来源链接 + title + body=markdown 字节级（EARS「含来源链接」数据面）', () => {
    const snap = normalSnapshot();
    const note = buildClipNote(snap);
    expect(note.meta.type, '正常剪藏 = note 型（正文级内容笔记语义——link 型为 C02 元数据降级面）').toBe('note');
    expect(note.meta.url, '来源链接携带（EARS「含来源链接」——点击溯源数据面）').toBe(snap.url);
    expect(note.meta.title, '标题透传').toBe(snap.title);
    expect(note.body, 'body = markdown 字节级（渲染输入契约——it10 透传判别同族）').toBe(snap.markdown);
  });

  it('Note 模型合规：id UUID 形态 + createdAt/updatedAt = now 注入 ISO（固定时钟纪律）+ relativePath 空草稿', () => {
    const now = new Date(2026, 11, 24, 10, 0);
    const note = buildClipNote(normalSnapshot(), now);
    expect(UUID_PATTERN.test(note.meta.id), `id UUID 形态（合法性闸——UUID_PATTERN 既有正则核验：${note.meta.id}）`).toBe(true);
    expect(note.meta.createdAt, 'createdAt = now.toISOString()（双侧同表达式 TZ 无关）').toBe(now.toISOString());
    expect(note.meta.updatedAt, 'updatedAt 同基准（草稿零历史差——落盘编排时 mtime 链另计）').toBe(now.toISOString());
    expect(note.relativePath, 'relativePath 空串草稿形态（tools-write.draftNote L32 同族——落盘时补全）').toBe('');
  });

  it('重复剪藏独立草稿：同 url 两次构造 → 两 id 互异（UUID 唯一面——去重语义设计待定 §7.2 登记不钉）', () => {
    const snap = normalSnapshot();
    const first = buildClipNote(snap);
    const second = buildClipNote(snap);
    expect(first.meta.id, '首次构造 UUID 形态').toMatch(UUID_PATTERN);
    expect(new Set([first.meta.id, second.meta.id]).size, '两草稿 id 互异（纯函数零去重——重复剪藏 = 两篇独立笔记提案口径）').toBe(2);
  });

  it('渲染输入契约：body === snapshot.markdown 字节级透传零改写（渲染管线面 = rig；危险协议 sanitize = url-sanitize 30 绿受保护面引用声明零重复建设）', () => {
    const markdown = '# 标题\n\n正文含 [链接](https://example.com/a) 与 ![图](media/x.png)\n\n- 列表项\n';
    const note = buildClipNote(normalSnapshot({ markdown }));
    expect(note.body, 'markdown 字节级透传（提取产物零改写——渲染层 react-markdown 管线消费契约）').toBe(markdown);
  });
});

describe('C109 降级路径（EARS「降级为既有 C02 元数据行为并披露、不得丢内容不得报错崩溃」；预期红：模块未建）', () => {
  it('降级 C02 元数据行为：type=link + url/title 保留 + body 披露标记非空（「不得丢内容」数据面——失败事实披露载体）', () => {
    const snap = degradedSnapshot();
    const note = buildClipNote(snap);
    expect(note.meta.type, '降级 = link 型（C02 链接收集元数据行为同族——link:save 先例口径提案）').toBe('link');
    expect(note.meta.url, '来源链接降级保留（元数据行为核心——内容不丢判别面）').toBe(snap.url);
    expect(note.meta.title, '标题降级保留').toBe(snap.title);
    expect(note.body.length, '披露 body 非空（失败事实披露载体——「不得丢内容」数据面；措辞设计待定 §7.2）').toBeGreaterThan(0);
  });

  it('降级零抛错：degraded 输入 → 返回草稿不异常（EARS「不得报错崩溃」数据面——异常安全）', () => {
    let note: Note | undefined;
    expect(() => {
      note = buildClipNote(degradedSnapshot());
    }, '降级构造零抛错（崩溃免疫——guard 面归编排层）').not.toThrow();
    expect(note, '降级返回草稿在位').toBeDefined();
    expect(note!.meta.url, '降级草稿 url 保留（构造完整性）').toBe('https://example.com/broken/page');
  });
});

describe('C109 校验拒绝面（防御——提案口径；预期红：模块未建）', () => {
  it('url trim 空 → 抛原生 Error（shared 零 core import 方向纪律——ValidationError 不可达；错误类型设计待定 §7.2）', () => {
    expect(() => buildClipNote(normalSnapshot({ url: '   ' })), '空 url 拒绝（剪藏无来源 = 无效输入——校验面前置）').toThrow();
    expect(() => buildClipNote(normalSnapshot({ url: '' })), '空串 url 同拒').toThrow();
  });

  it('title 空 fallback：title 空串 → note 标题非空（fallback 在位——措辞设计待定 §7.2 登记不钉字面）', () => {
    const note = buildClipNote(normalSnapshot({ title: '' }));
    expect(note.meta.title.length, 'fallback 标题非空（url 回退或默认文案提案——消费端零空标题分支）').toBeGreaterThan(0);
    expect(note.meta.url, 'title fallback 不影响 url 携带').toBe('https://example.com/article/amethyst');
  });

  it('fetchedAt ISO 形态判别：快照 fetchedAt ISO 8601（日期时间 T 分隔——元数据契约）', () => {
    const snap = normalSnapshot({ fetchedAt: new Date(2026, 11, 24, 10, 5).toISOString() });
    expect(snap.fetchedAt, 'fetchedAt ISO 8601 形态（\d{4}-\d{2}-\d{2}T 判别）').toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    const note = buildClipNote(snap);
    expect(note.meta.createdAt, '构造时间戳与 fetchedAt 解耦（now 注入面——it3 同纪律）').toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});