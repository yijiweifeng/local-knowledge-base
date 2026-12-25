/**
 * Phase 4 rig 轮种子夹具生成器（expert-team-21 易用性专项——只读产品面零触；夹具全部落
 * %TEMP%\kb-rig-0.21.0 临时目录；真实库 E:\tool\zsk 与 data 绝对零触达）：
 * - vault-ui：UI 走查库（~30 篇——SEED=20261225 mulberry32 确定性；iter5-baseline-measure 同谱
 *   PRNG/UUID/词池口径承用）：可搜索标题族 / srs 围栏卡 3 篇×2 卡 / 本周活动时间戳 4 篇 /
 *   10 万字长文 1 篇（C121 载体）/ 置顶 1 篇 / 索引陈旧实证笔记 1 篇（明文特征词族）；
 * - vault-perf：10000 条大库（浏览器面复测载体——listAll/search/窗口化）；
 * - vault-empty：空库（冷启动功能地图走查载体）；
 * - 金丝雀 userData ×3：config.json kbRoot 指向对应库（--user-data-dir 旗标金丝雀——
 *   SET APPDATA 无效教训在册；kbRoot 经 ConfigStore 合并默认值消费）；
 * - 幂等：重跑先 rm 整个 rig 目录再重建（零残留纪律）；
 * - 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-21/design/.scratch/rig-seed.ts
 */
import { rm, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { FrontmatterCodec } from '../../../../src/core/frontmatter';

// ---- 确定性 PRNG（mulberry32 标准形——SEED 钉死可复现）----
// 诚实登记：iter5-baseline-measure.ts 在盘版本的 mulberry32 存在 `let t = Math.imul(..., 1 | t)`
// 自引用 TDZ 缺陷（tsx 直跑即抛 ReferenceError——rig 轮实跑实证）；本脚本用标准形替代，
// 夹具分布同谱（汉字词池/句长/段落结构一致），SEED 确定性保持——性能读数为分布级对照非字节级对照。
const SEED = 20261225;
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const HAN_POOL = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活';
const TAG_POOL = ['工作', '学习', '生活', '项目', '笔记', '参考'];
const TITLE_WORDS = ['架构', '索引', '性能', '测试', '设计', '数据', '流程', '规范', '案例', '工具'];
const CJK_RE = /[㐀-䶿一-鿿　-〿！-ｾ]/g;
function cjkCount(text: string): number {
  return (text.match(CJK_RE) ?? []).length;
}
function detUuid(rnd: () => number): string {
  const seg = (n: number): string => {
    let s = '';
    for (let k = 0; k < n; k++) s += Math.floor(rnd() * 16).toString(16);
    return s;
  };
  return `${seg(8)}-${seg(4)}-${seg(4)}-${seg(4)}-${seg(12)}`;
}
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
    paras.push(para);
    count += cjkCount(para);
  }
  const fence = '```\nconst seed = ' + SEED + ';\n// 围栏块（原子单元）\n```';
  const table = '| 列一 | 列二 |\n| --- | --- |\n| 数据 | 索引 |';
  return paras.join('\n\n') + '\n\n' + fence + '\n\n' + table;
}

interface SeedMeta {
  id: string;
  type: 'note';
  title: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  summary?: string;
}

const RIG_DIR = join(tmpdir(), 'kb-rig-0.21.0');
const codec = new FrontmatterCodec();

async function writeNote(vaultDir: string, meta: SeedMeta, body: string): Promise<string> {
  const file = join(vaultDir, 'notes', `${meta.id}.md`);
  await writeFile(file, codec.serialize(meta, body), 'utf8');
  return meta.id;
}

function mkMeta(rnd: () => number, i: number, title?: string, updatedAt?: string): SeedMeta {
  const base = Date.parse('2025-01-01T00:00:00.000Z');
  const spread = 400 * 24 * 3600 * 1000;
  const created = new Date(base + Math.floor(rnd() * spread)).toISOString();
  const w1 = TITLE_WORDS[Math.floor(rnd() * TITLE_WORDS.length)];
  const w2 = TITLE_WORDS[Math.floor(rnd() * TITLE_WORDS.length)];
  const tagCount = Math.floor(rnd() * 4);
  const tags: string[] = [];
  for (let t = 0; t < tagCount; t++) {
    const tag = TAG_POOL[Math.floor(rnd() * TAG_POOL.length)];
    if (!tags.includes(tag)) tags.push(tag);
  }
  return {
    id: detUuid(rnd),
    type: 'note',
    title: title ?? `${w1}${w2}笔记 ${i}`,
    tags,
    createdAt: created,
    updatedAt: updatedAt ?? new Date(base + Math.floor(rnd() * spread)).toISOString(),
    summary: rnd() < 0.5 ? `种子摘要 ${i}：知识库数据系统笔记，窗口化与分片走查载体。` : undefined,
  };
}

async function main(): Promise<void> {
  const t0 = performance.now();
  // 幂等：整目录重建
  await rm(RIG_DIR, { recursive: true, force: true });
  await mkdir(join(RIG_DIR, 'userdata'), { recursive: true });
  await mkdir(join(RIG_DIR, 'userdata-perf'), { recursive: true });
  await mkdir(join(RIG_DIR, 'userdata-empty'), { recursive: true });
  const vaultUi = join(RIG_DIR, 'vault-ui');
  const vaultPerf = join(RIG_DIR, 'vault-perf');
  const vaultEmpty = join(RIG_DIR, 'vault-empty');
  for (const v of [vaultUi, vaultPerf, vaultEmpty]) await mkdir(join(v, 'notes'), { recursive: true });

  const manifest: Record<string, unknown> = { seed: SEED, rigDir: RIG_DIR, generatedAt: new Date().toISOString() };

  // ---- vault-ui：UI 走查库 ----
  const rndUi = mulberry32(SEED + 1);
  const ids: Record<string, string> = {};
  // (a) 12 篇可搜索常规笔记（标题词族可检索——「架构」「索引」等高频词天然入题）
  for (let i = 0; i < 12; i++) {
    const meta = mkMeta(rndUi, i);
    ids[`plain${i}`] = await writeNote(vaultUi, meta, generateBody(rndUi, 300 + Math.floor(rndUi() * 500)));
  }
  // (b) 索引陈旧实证笔记（明文特征词族——加密前搜索基线载体）
  {
    const meta = mkMeta(rndUi, 100, '陈旧窗口实证笔记');
    ids.stale = await writeNote(vaultUi, meta, '# 陈旧窗口实证\n\n甲午机密数据片段——此为索引陈旧窗口实证专用明文特征词族。机密片段甲午。正文其余为常规内容：' + generateBody(rndUi, 200));
  }
  // (c) srs 围栏卡 3 篇 ×2 卡 = 6 张到期卡（F-1 注册链——新卡 nextDue=今日即到期）
  const srsNotes: string[] = [];
  for (let k = 0; k < 3; k++) {
    const meta = mkMeta(rndUi, 200 + k, `复习卡笔记 ${k + 1}`);
    const body = `# 复习卡笔记 ${k + 1}\n\n正文前言：知识库数据系统复习载体。\n\n\`\`\`srs\n问题面甲${k + 1}：SM-2 调度中 EF 因子的含义是什么？\n---\n答案面甲${k + 1}：Easy Factor——初始 2.5，评分<3 时下调，决定后续复习间隔放大系数。\n\`\`\`\n\n\`\`\`srs\n问题面乙${k + 1}：间隔重复的核心原理是什么？\n---\n答案面乙${k + 1}：在遗忘临界点安排复习，以最小复习次数维持长期记忆。\n\`\`\`\n`;
    srsNotes.push(await writeNote(vaultUi, meta, body));
  }
  ids.srs = srsNotes;
  // (d) 本周活动时间戳 4 篇（WeeklyView created/updated 计数非零载体——今日）
  const nowIso = new Date().toISOString();
  for (let k = 0; k < 4; k++) {
    const meta = mkMeta(rndUi, 300 + k, `本周活动笔记 ${k + 1}`, nowIso);
    ids[`weekly${k}`] = await writeNote(vaultUi, meta, generateBody(rndUi, 250));
  }
  // (e) 置顶候选笔记 1 篇（pin 标题高度 + 窗口化置顶组载体——pinned 为 UI 态非 front-matter 键，
  //     置顶动作经走查会话 UI 触发；FRONTMATTER_KEYS 九键白名单外键 serialize 丢弃零残留）
  {
    const meta = mkMeta(rndUi, 400, '置顶走查笔记');
    ids.pinned = await writeNote(vaultUi, meta, generateBody(rndUi, 300));
  }
  // (f) 10 万字长文 1 篇（C121 浏览器面首屏/累计追加载体——SEED 确定性）
  {
    const rndLong = mulberry32(SEED + 100000);
    const meta = mkMeta(rndUi, 500, '十万字长文走查笔记', nowIso);
    const body = generateBody(rndLong, 100000);
    ids.long100k = await writeNote(vaultUi, meta, body);
    manifest.long100kCjk = cjkCount(body);
  }
  // (g) 加密走查笔记 1 篇（NoteKeyDialog 全链载体——encrypt→badge-enc→unlock→decrypt）
  {
    const meta = mkMeta(rndUi, 600, '加密走查笔记');
    ids.encTarget = await writeNote(vaultUi, meta, '# 加密走查\n\n这是加密走查专用笔记的明文正文，加密后应不可读。特征词族：加密走查明文。\n');
  }
  // (h) 待办载体（todo-extract——- [ ] 任务行；WeeklyView todoDone 面 + 空态对照）
  {
    const meta = mkMeta(rndUi, 700, '待办走查笔记', nowIso);
    ids.todo = await writeNote(vaultUi, meta, '# 待办\n\n- [ ]  rig 走查待办甲：验证 WeeklyView 计数\n- [x] 已完成项乙：窗口化行高校准\n- [ ] 待办丙：分屏双 pane 走查\n');
  }
  manifest.vaultUi = { noteCount: 12 + 1 + 3 + 4 + 1 + 1 + 1 + 1, ids };

  // ---- vault-perf：10000 条大库（浏览器面复测——iter-5 同谱生成口径）----
  const rndPerf = mulberry32(SEED + 10000);
  const tGen = performance.now();
  const metas: SeedMeta[] = [];
  const bodies: string[] = [];
  for (let i = 0; i < 10000; i++) {
    metas.push(mkMeta(rndPerf, i));
    bodies.push(generateBody(rndPerf, 200 + Math.floor(rndPerf() * 600)));
  }
  for (let i = 0; i < 10000; i += 200) {
    await Promise.all(
      metas.slice(i, i + 200).map((meta, k) => writeFile(join(vaultPerf, 'notes', `${meta.id}.md`), codec.serialize(meta, bodies[i + k]), 'utf8'))
    );
  }
  manifest.vaultPerf = { noteCount: 10000, genMs: +(performance.now() - tGen).toFixed(0) };

  // ---- 金丝雀 config.json ×3（kbRoot 指向对应库——ConfigStore 合并默认值消费）----
  const writeConfig = async (dir: string, kbRoot: string): Promise<void> => {
    await writeFile(join(dir, 'config.json'), JSON.stringify({ kbRoot }, null, 2), 'utf8');
  };
  await writeConfig(join(RIG_DIR, 'userdata'), vaultUi);
  await writeConfig(join(RIG_DIR, 'userdata-perf'), vaultPerf);
  await writeConfig(join(RIG_DIR, 'userdata-empty'), vaultEmpty);
  manifest.configs = {
    userdata: join(RIG_DIR, 'userdata', 'config.json'),
    userdataPerf: join(RIG_DIR, 'userdata-perf', 'config.json'),
    userdataEmpty: join(RIG_DIR, 'userdata-empty', 'config.json'),
  };

  manifest.totalMs = +(performance.now() - t0).toFixed(0);
  const outPath = join('E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/.scratch', 'rig-seed-manifest.json');
  await writeFile(outPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`种子生成完毕：${manifest.totalMs}ms`);
  console.log(JSON.stringify({ vaultUi: manifest.vaultUi, vaultPerf: manifest.vaultPerf, long100kCjk: manifest.long100kCjk, rigDir: RIG_DIR }, null, 2));
}

void main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});