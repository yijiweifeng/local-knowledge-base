/**
 * iter-5 AC-09 渲染面代理测量（0.21.0 expert-team-21——react-dom/server renderToString 无头代理：
 * remark/rehype 管线 + 元素树构建时长面；浏览器 commit/paint 面 = rig 走查承载诚实登记）。
 * 测量口径（先测后改纪律——§7.3 长文 2 万/5 万/10 万字档，CJK 计数含标点零空白）：
 * - 全量单次渲染 = 接入前基线面（单段 text = 单 ReactMarkdown 调用现状口径）；
 * - 首屏切片渲染（VIEWER_FIRST_CHUNK_BLOCKS=30 块 join）= 接入后首屏面；
 * - 单空闲批渲染（VIEWER_CHUNK_BLOCKS=25 块）= 增量批面；
 * - 累计追加渲染 = Σ 各前缀渲染（O(ticks×content) 重解析代价面诚实量化——bodyComponents
 *   闭包恒等不稳定零 memo 化裁定登记 ITERATION-NOTES 回滚候选面）；
 * 插件集与 ViewerEditor 阅读管线同构（remarkGfm + rehypeRaw + rehypeCodeTables +
 * rehypeHeadingAnchors）；components/urlTransform 覆写面缺省 = 代理面偏差登记。
 * 运行：cd 项目根 && node_modules/.bin/tsx deliverables/expert-team-21/design/.scratch/iter5-render-proxy.mts
 */
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { chunkBodyByBlocks, planChunks } from '../../../../src/renderer/lib/viewer-chunk';
import { rehypeCodeTables } from '../../../../src/renderer/lib/rehype-code-tables';
import { rehypeHeadingAnchors } from '../../../../src/renderer/lib/rehype-heading-anchors';
import { VIEWER_CHUNK_BLOCKS, VIEWER_FIRST_CHUNK_BLOCKS } from '../../../../src/shared/constants';
import { performance } from 'node:perf_hooks';

// ---- 与 iter5-baseline-measure.ts 同参数字面量（seed 钉死 20261225——两脚本夹具同源可复现）----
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
const HAN_POOL = '知识库数据系统笔记文档索引搜索结构内容信息处理存储管理设计实现测试部署运行配置接口模块功能性能安全权限版本迭代计划任务进度质量效率稳定扩展兼容优化重构维护升级修复调试监控日志缓存队列事务并发异步同步事件消息通信协议解析序列化压缩加密解密签名验证审计追踪回溯同步冲突合并分支标签提交发布回滚部署环境依赖构建打包分发安装卸载启动停止重启暂停恢复快照备份还原迁移转换导入导出采集清洗过滤去重聚合统计分词命名实体识别语义向量相似度匹配排序打分召回截断分页游标窗口视图面板列表网格卡片表单弹窗对话框抽屉标签页工具栏状态栏侧边栏导航面包屑分页器进度条加载骨架屏空态错误异常边界防御容错降级重试超时熔断限流削峰填谷弹性伸缩水平垂直分片分区复制主从哨兵仲裁选举心跳探活健康检查就绪存活';
const CJK_RE = /[㐀-䶿一-鿿　-〿！-ｾ]/g;
function cjkCount(text: string): number {
  return (text.match(CJK_RE) ?? []).length;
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

function renderMs(markdown: string): { ms: number; htmlLen: number } {
  const t0 = performance.now();
  const html = renderToString(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors] }, markdown)
  );
  return { ms: performance.now() - t0, htmlLen: html.length };
}

async function main(): Promise<void> {
  const results: unknown[] = [];
  for (const target of [20000, 50000, 100000]) {
    const rnd = mulberry32(SEED + target);
    const body = generateBody(rnd, target);
    const actual = cjkCount(body);
    const blocks = chunkBodyByBlocks(body, 1);
    const plan = planChunks(blocks.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS);
    // ① 全量单次渲染（接入前基线面——单段 text 单调用现状口径）
    const full = renderMs(body);
    // ② 首屏切片渲染（接入后首屏面——30 块 join 单管线组）
    const firstScreen = blocks.slice(0, plan.initialCount).join('\n\n');
    const first = renderMs(firstScreen);
    // ③ 单空闲批渲染（增量批面——25 块）
    const batch = renderMs(blocks.slice(plan.initialCount, plan.initialCount + VIEWER_CHUNK_BLOCKS).join('\n\n'));
    // ④ 累计追加渲染（Σ 前缀——O(ticks×content) 重解析代价面诚实量化）
    let cumulative = 0;
    let rendered = plan.initialCount;
    while (rendered < plan.total) {
      rendered = Math.min(rendered + VIEWER_CHUNK_BLOCKS, plan.total);
      cumulative += renderMs(blocks.slice(0, rendered).join('\n\n')).ms;
    }
    const row = {
      target,
      actualCjk: actual,
      blocks: blocks.length,
      plan,
      fullRenderMs: +full.ms.toFixed(1),
      firstScreenRenderMs: +first.ms.toFixed(1),
      singleBatchRenderMs: +batch.ms.toFixed(1),
      cumulativeAppendRenderMs: +cumulative.toFixed(1),
      firstScreenRatio: +(first.ms / full.ms).toFixed(3),
      htmlLenFull: full.htmlLen,
    };
    results.push(row);
    console.log(`\n=== 渲染代理 ${target} 字档（实际 CJK ${actual}，块 ${blocks.length}）===`);
    console.log(`全量单次 ${full.ms.toFixed(1)}ms ｜ 首屏(30块) ${first.ms.toFixed(1)}ms（占比 ${(100 * first.ms / full.ms).toFixed(1)}%）｜ 单批(25块) ${batch.ms.toFixed(1)}ms ｜ 累计追加 Σ前缀 ${cumulative.toFixed(1)}ms`);
  }
  console.log('\n=== JSON ===');
  console.log(JSON.stringify(results, null, 2));
}
void main();