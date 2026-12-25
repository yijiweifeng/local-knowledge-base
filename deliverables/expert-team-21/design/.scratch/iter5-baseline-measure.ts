/**
 * iter-5 AC-11 实测基线三点 + 大库响应读数测量工具（施工轮临时插桩——零产品面零测试收集面；
 * test-plan §7.3 种子夹具规格执行面）：
 * - 测量点（system-design §5.6）：listAll（笔记全量读取）/ buildAll（索引重建）/ persist（索引
 *   落盘）+ reindexAll 端到端参考 + search 响应读数（三档规模）——performance.now 单时长，
 *   每点 3 跑报 min/中位/max（OS 缓存暖机效应诚实登记：首跑含冷读）；
 * - 种子库规模 1000/5000/10000 条（§7.3——seed 参数钉死 SEED=20261225 可复现；标题/正文/
 *   时间戳随机化 mulberry32 确定性 PRNG）；
 * - 长文面（AC-09 先测后改承载）：2 万/5 万/10 万字单文件（字数口径 = CJK 字符计数含标点零
 *   空白——cjkCount 正则面）；纯函数面测量 = chunkBodyByBlocks 逐块分片 + planChunks 决策 +
 *   首屏前缀 join（渲染面 = rig 走查承载诚实登记——render-proxy 脚本另行承载 react-markdown
 *   服务器渲染代理面）；
 * - 零触纪律（AC-G4）：全部夹具落 mkdtemp 临时目录，运行毕清理零残留；零真实库路径
 *   （E:\tool\zsk 与 E:\tool\zsk\data 绝对零触）；零网络零 git；
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-21/design/.scratch/iter5-baseline-measure.ts
 */
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { VaultService } from '../../../../src/core/vault';
import { SafeFs } from '../../../../src/core/safe-fs';
import { NoteService } from '../../../../src/core/note-service';
import { SearchService } from '../../../../src/core/search/search-service';
import { FrontmatterCodec } from '../../../../src/core/frontmatter';
import { chunkBodyByBlocks, planChunks } from '../../../../src/renderer/lib/viewer-chunk';
import { VIEWER_CHUNK_BLOCKS, VIEWER_FIRST_CHUNK_BLOCKS } from '../../../../src/shared/constants';
import type { Doc, Note } from '../../../../src/shared/types';

// ---- 确定性 PRNG（seed 钉死——可复现纪律；mulberry32）----
const SEED = 20261225;
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- CJK 夹具词池（汉字常用面 + CJK 标点——字数口径含标点零空白）----
const HAN_POOL = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活';
const PUNCT_POOL = '。、！？：；「」《》（）——…·';
const TAG_POOL = ['工作', '学习', '生活', '项目', '笔记', '参考'];
const TITLE_WORDS = ['架构', '索引', '性能', '测试', '设计', '数据', '流程', '规范', '案例', '工具'];

/** CJK 字符计数（口径 = 汉字 + CJK 标点 + 全形形式，零空白——§7.3 字数口径逐字） */
const CJK_RE = /[㐀-䶿一-鿿　-〿！-ｾ]/g;
function cjkCount(text: string): number {
  return (text.match(CJK_RE) ?? []).length;
}

/** 生成 target 字数量 CJK 正文（段落块结构：3-8 句/段，段间单空行；注入围栏块与表格各一——
 *  围栏/表原子性参与块计数标定；「知识库」高频词注入——search 响应读数载体） */
function generateBody(rnd: () => number, target: number): string {
  const paras: string[] = [];
  let count = 0;
  const randHan = (): string => HAN_POOL[Math.floor(rnd() * HAN_POOL.length)];
  const sentence = (): string => {
    const len = 6 + Math.floor(rnd() * 10);
    let s = '';
    for (let i = 0; i < len; i++) s += randHan();
    return s + '。知识库数据。';
  };
  while (count < target) {
    const sentences = 3 + Math.floor(rnd() * 6);
    let para = '';
    for (let i = 0; i < sentences; i++) para += sentence();
    if (rnd() < 0.02) para += PUNCT_POOL[Math.floor(rnd() * PUNCT_POOL.length)];
    paras.push(para);
    count += cjkCount(para); // 精确 CJK 计数口径（含标点零空白——围栏/表尾块增量登记 actualCjk）
  }
  // 围栏块 + 表格注入（原子性标定面——块计数含围栏/表整块）
  const fence = '```\nconst seed = ' + SEED + ';\n// 围栏块（原子单元）\n```';
  const table = '| 列一 | 列二 |\n| --- | --- |\n| 数据 | 索引 |';
  return paras.join('\n\n') + '\n\n' + fence + '\n\n' + table;
}

/** 确定性 UUID 生成（UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
 *  ——vault.assertNoteId 核验面；种子 id 必须 UUID 形态——noteRelPath 非法 id 抛 ValidationError 被
 *  listAll 逐文件 catch 静默吞掉 = 整库「服务视角为空」零报错假象（iter-5 实测坑，ITERATION-NOTES 登记） */
function detUuid(rnd: () => number): string {
  const seg = (n: number): string => {
    let s = '';
    for (let k = 0; k < n; k++) s += Math.floor(rnd() * 16).toString(16);
    return s;
  };
  return `${seg(8)}-${seg(4)}-${seg(4)}-${seg(4)}-${seg(12)}`;
}

/** 种子笔记 meta 构造（时间戳 400 天跨度确定性散布——排序多样性面；id = 确定性 UUID） */
function buildSeedMeta(rnd: () => number, i: number): { id: string; type: 'note'; title: string; tags: string[]; createdAt: string; updatedAt: string; summary?: string } {
  const id = detUuid(rnd);
  const base = Date.parse('2025-01-01T00:00:00.000Z');
  const spread = 400 * 24 * 3600 * 1000;
  const created = new Date(base + Math.floor(rnd() * spread)).toISOString();
  const updated = new Date(base + Math.floor(rnd() * spread)).toISOString();
  const w1 = TITLE_WORDS[Math.floor(rnd() * TITLE_WORDS.length)];
  const w2 = TITLE_WORDS[Math.floor(rnd() * TITLE_WORDS.length)];
  const tagCount = Math.floor(rnd() * 4);
  const tags: string[] = [];
  for (let t = 0; t < tagCount; t++) {
    const tag = TAG_POOL[Math.floor(rnd() * TAG_POOL.length)];
    if (!tags.includes(tag)) tags.push(tag);
  }
  return {
    id,
    type: 'note',
    title: `${w1}${w2}笔记 ${i}`,
    tags,
    createdAt: created,
    updatedAt: updated,
    summary: rnd() < 0.3 ? `种子摘要 ${i}：知识库数据系统笔记。` : undefined,
  };
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
async function measure3(fn: () => Promise<unknown>): Promise<{ runs: number[]; median: number }> {
  const runs: number[] = [];
  for (let k = 0; k < 3; k++) {
    const t0 = performance.now();
    await fn();
    runs.push(performance.now() - t0);
  }
  return { runs, median: median(runs) };
}
function fmt(xs: number[]): string {
  return xs.map((x) => x.toFixed(1)).join(' / ');
}

// ---- 主流程 ----
async function main(): Promise<void> {
const codec = new FrontmatterCodec();
const root = await mkdtemp(join(tmpdir(), 'kb-iter5-baseline-'));
const results: Record<string, unknown> = { seed: SEED, generatedAt: new Date().toISOString(), scales: [], longText: [] };
try {
  for (const n of [1000, 5000, 10000]) {
    const rnd = mulberry32(SEED + n); // 规模档位独立种子流（同档可复现）
    const vaultDir = join(root, `vault-${n}`);
    const notesDir = join(vaultDir, 'notes');
    await mkdir(notesDir, { recursive: true });
    // 种子文件生成（幂等：mkdtemp 全新目录；批次并发写）
    const tGen0 = performance.now();
    const metas: ReturnType<typeof buildSeedMeta>[] = [];
    const bodies: string[] = [];
    for (let i = 0; i < n; i++) {
      metas.push(buildSeedMeta(rnd, i));
      bodies.push(generateBody(rnd, 200 + Math.floor(rnd() * 600)));
    }
    for (let i = 0; i < n; i += 200) {
      await Promise.all(
        metas.slice(i, i + 200).map((meta, k) => writeFile(join(notesDir, `${meta.id}.md`), codec.serialize(meta, bodies[i + k])))
      );
    }
    const genMs = performance.now() - tGen0;
    // 服务接线（main/ipc-handlers.ts :230-239 同款形）
    const vault = new VaultService(vaultDir);
    const safeFs = new SafeFs();
    const notes = new NoteService(vault, safeFs);
    const indexDir = join(root, `index-${n}`);
    const search = new SearchService(vault, notes, indexDir);
    // ---- 测量三点 + 端到端参考 + search 响应读数 ----
    const listAllM = await measure3(() => notes.listAll());
    const noteList = await notes.listAll(); // docs 构造载体（不计时——§5.6 三点口径）
    const docs: Doc[] = noteList.map((note: Note) => {
      const { meta, body } = note;
      const content = [meta.summary ?? '', meta.tags.join(' '), meta.url ?? '', body].join('\n');
      return { id: meta.id, title: meta.title, content, updatedAt: meta.updatedAt };
    });
    const index = search.getIndex();
    const buildAllM = await measure3(() => index.buildAll(docs));
    const persistM = await measure3(() => index.persist());
    const reindexM = await measure3(() => search.reindexAll());
    const searchM = await measure3(() => search.search('知识库', 200));
    const row = {
      n,
      seedFilesMs: +genMs.toFixed(1),
      listAll: { runs: listAllM.runs.map((x) => +x.toFixed(1)), medianMs: +listAllM.median.toFixed(1) },
      buildAll: { runs: buildAllM.runs.map((x) => +x.toFixed(1)), medianMs: +buildAllM.median.toFixed(1) },
      persist: { runs: persistM.runs.map((x) => +x.toFixed(1)), medianMs: +persistM.median.toFixed(1) },
      reindexAllEndToEnd: { runs: reindexM.runs.map((x) => +x.toFixed(1)), medianMs: +reindexM.median.toFixed(1) },
      search: { runs: searchM.runs.map((x) => +x.toFixed(2)), medianMs: +searchM.median.toFixed(2) },
      totalCjkChars: noteList.reduce((sum, note) => sum + cjkCount(note.body), 0),
    };
    results.scales.push(row);
    console.log(`\n=== 规模 ${n} 条（种子生成 ${genMs.toFixed(0)}ms，总 CJK ${row.totalCjkChars}）===`);
    console.log(`listAll    : ${fmt(listAllM.runs)} → 中位 ${listAllM.median.toFixed(1)}ms`);
    console.log(`buildAll   : ${fmt(buildAllM.runs)} → 中位 ${buildAllM.median.toFixed(1)}ms`);
    console.log(`persist    : ${fmt(persistM.runs)} → 中位 ${persistM.median.toFixed(1)}ms`);
    console.log(`reindexAll : ${fmt(reindexM.runs)} → 中位 ${reindexM.median.toFixed(1)}ms（端到端参考）`);
    console.log(`search(知识库,200) : ${fmt(searchM.runs)} → 中位 ${searchM.median.toFixed(2)}ms`);
    // 档内清理（零残留纪律——逐档测量毕即删，峰值磁盘 = 单档）
    await rm(vaultDir, { recursive: true, force: true });
    await rm(indexDir, { recursive: true, force: true });
  }
  // ---- 长文面（AC-09 先测后改——纯函数面；渲染面 = rig/render-proxy 承载）----
  for (const target of [20000, 50000, 100000]) {
    const rnd = mulberry32(SEED + target);
    const body = generateBody(rnd, target);
    const actual = cjkCount(body);
    const t0 = performance.now();
    const blocks = chunkBodyByBlocks(body, 1); // 逐块片（chunksPer=1 调度器数据面）
    const tChunk = performance.now() - t0;
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    const t1 = performance.now();
    const firstScreen = blocks.slice(0, plan.initialCount).join('\n\n'); // 首屏前缀（单管线组面）
    const tFirst = performance.now() - t1;
    const t2 = performance.now();
    const fullRebuild = blocks.join('\n\n'); // 全量达成重组（恒等核验面）
    const tFull = performance.now() - t2;
    const identity = fullRebuild === body;
    results.longText.push({
      target,
      actualCjk: actual,
      blocks: blocks.length,
      plan,
      chunkMs: +tChunk.toFixed(2),
      firstScreenJoinMs: +tFirst.toFixed(3),
      fullRebuildMs: +tFull.toFixed(3),
      firstScreenChars: firstScreen.length,
      reconstructionIdentity: identity,
    });
    console.log(`\n=== 长文 ${target} 字档（实际 CJK ${actual}）===`);
    console.log(`块数 ${blocks.length}（含围栏/表原子块）→ plan ${JSON.stringify(plan)}`);
    console.log(`逐块分片 ${tChunk.toFixed(2)}ms；首屏前缀 join ${tFirst.toFixed(3)}ms（${firstScreen.length} 字符）；全量重组 ${tFull.toFixed(3)}ms；重组恒等 ${identity ? 'PASS' : 'FAIL'}`);
    if (!identity) throw new Error(`长文 ${target} 字档重组恒等失败——夹具或分片契约回归`);
  }
} finally {
  await rm(root, { recursive: true, force: true }); // 零残留（幂等纪律）
}
console.log('\n=== JSON 结果（ITERATION-NOTES 数据面载体）===');
console.log(JSON.stringify(results, null, 2));
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});