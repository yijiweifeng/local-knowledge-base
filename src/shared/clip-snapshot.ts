/**
 * C109 网页剪藏快照——快照模型/构造规则 + Block 结构 + Markdown 序列化纯函数面
 * （0.19.0 批 3 iter-4；system-design §4.3/§4.4/§4.5 受控落位；QA 测试契约原文
 * clip-snapshot.test.ts 10 例为导出面/语义权威——批 1 D-1 纪律）。
 *
 * 落位裁定登记（任务书 §3——偏差裁定 QA 编写面权威）：设计 §4.4 言 renderer/lib/clip-extract.ts，
 * 测试体 TS2307×2 钉模块面 = shared/clip-snapshot.ts（'Cannot find module ../clip-snapshot'）；
 * 本模块承载 node 可单测纯函数面（快照模型 + 构造规则 + Block 结构类型 + 序列化层 + 远程图
 * 扫描/重写）；DOM 遍历层（DOMParser——Chromium 内置零依赖）留渲染层侧 renderer/lib/clip-extract.ts
 * （两层分离 system-design §4.4：层 1 DOM 遍历 = rig/人工走查面——vitest node 环境无 DOMParser，
 * 缺口登记 test-plan 体例；层 2 序列化 = 本模块 node 单测面）。
 *
 * 口径登记（桌面推演 b3i4-desksim 122/122 收敛——iter-3 §9-3 先例族）：
 * - 围栏闭合防御：FENCE_RE 副本 = core/import-service.ts:82 / renderer/lib/block-embed.ts:35 同口径
 *   （/^ {0,3}(`{3,}|~{3,})/）；选长仅计反引号 run（tilde run 不闭合反引号围栏——零多余加长）；
 *   围栏长 = max(3, 内容内最长反引号 run + 1)——代码内容含围栏行时闭合成立。
 * - 空信息块剪枝（heading/paragraph/list/link/image/code/blockquote/table/html 空文本/空项/空 src
 *   → 不占版面零丢失语义——空块零信息）；段落间空行分隔 + 尾随单换行（测试夹具同构形状）。
 * - 表格 = GFM 管道表手写（remark-gfm 渲染侧既有——序列化面手写；分隔线跟随 header 列数；
 *   单元格管道符转义 \| + 空白折叠；无 header 首行升 header；全空行剔除；ragged 行原样零丢失）。
 * - html 兜底 = 原样段落（零丢失纪律——常见文章结构集诚实口径 prd L199：通用性不承诺；
 *   Markdown 元字符暴露面如实登记——正文级承诺非全文快照）。
 * - 远程图扫描/重写：图片语法内 http/https src 口径（data:/相对路径/非图片语法链接零触达；
 *   重写仅图片语法替换——同 URL 的普通链接不误伤；alt 原样保留）。
 * - crypto.randomUUID() 全局形态（selection-ai.ts:292 同口径——渲染层/主进程/node 测试三环境
 *   可达；shared 零 node: import 先例纪律——渲染层运行时可达模块零 Node 专属依赖）。
 *
 * 思源兼容：剪藏笔记 = 普通 Markdown 笔记（body 无自定语法——零退化面零披露义务；同步引擎
 * 字节透传零触碰——siyuan 族 192 零影响；front-matter 零新键——OQ7 零触发，favicon 既有键有则
 * 携带归 main/clip-service 编排面）。
 */
import type { Note } from './types';

// ==================== 快照模型（测试契约 it1 七键钉死面） ====================

/** 剪藏快照（七键模型——degradeReason 仅降级形态可选携带；it1 键集钉死语义） */
export interface ClipSnapshot {
  /** 来源链接（url trim 空 → buildClipNote 抛原生 Error 校验拒绝面——it8） */
  url: string;
  /** 页面标题（空串 → URL 兜底词族 fallback 非空——it9；措辞设计待定 §7.2 登记不钉字面） */
  title: string;
  /** 抓取/编排时间（ISO 8601——\d{4}-\d{2}-\d{2}T 判别族 it10） */
  fetchedAt: string;
  /** 提取 Markdown 原文（body 字节级透传渲染输入契约——it5 零改写；降级形态空串） */
  markdown: string;
  /** 媒体引用清单（远程图 URL 盘点——main 编排 scanRemoteImageUrls 同源填充） */
  mediaRefs: string[];
  /** 降级标记（true = 提取失败 → link 型 C02 元数据行为——it6/it7） */
  degraded: boolean;
  /** 降级原因（仅 degraded=true 形态携带——it1 七键全集判别面） */
  degradeReason?: string;
}

// ==================== 构造规则（buildClipNote——测试契约权威面） ====================

/**
 * 剪藏快照 → Note 草稿构造（纯函数零 IO——落盘编排归 main/clip-service §4.5 写序）。
 * - 正常：type='note' + meta.url 来源链接 + title 透传 + body=markdown 字节级透传（it2/it5）；
 * - 降级：type='link'（C02 元数据行为同族——link:save 先例口径）+ url/title 保留 +
 *   body=披露标记文案非空（失败事实披露载体——「不得丢内容」数据面；措辞设计待定 §7.2）；
 * - id=UUID（crypto.randomUUID 全局形态——UUID_PATTERN 核验 it3/it4 两 id 互异零去重）；
 * - createdAt/updatedAt=now 注入（缺省 new Date()——固定时钟单测纪律 daily-note.ts:12 先例）；
 * - relativePath=''（草稿形态——tools-write.draftNote 同族；落盘时补全）；
 * - url trim 空 → 抛原生 Error（shared 零 core import 方向纪律——ValidationError 不可达；
 *   校验拒绝语义承载，错误类型设计待定 §7.2 登记）；
 * - tags 零自动打标（范围控制 §4.5——front-matter 零新键 OQ7 零触发；favicon 既有键携带归编排面）。
 */
export function buildClipNote(snapshot: ClipSnapshot, now: Date = new Date()): Note {
  const url = snapshot.url.trim();
  if (url.length === 0) {
    throw new Error('剪藏快照缺少来源链接（url 为空）——校验拒绝面（it8 契约）');
  }
  const iso = now.toISOString();
  const titleRaw = snapshot.title.trim();
  const title = titleRaw.length > 0 ? titleRaw : url; // 空标题 → URL 兜底词族（it9 非空判别）
  const baseMeta = {
    id: crypto.randomUUID(),
    title,
    tags: [],
    url,
    createdAt: iso,
    updatedAt: iso
  };
  if (snapshot.degraded) {
    // 降级 = link 型 C02 元数据行为（EARS「降级为既有 C02 元数据行为并披露、不得丢内容不得报错崩溃」）
    return {
      meta: { ...baseMeta, type: 'link' },
      // body = 来源披露 + 元数据（标题/URL/抓取时间）+ 披露文案（§4.5 verbatim 要素齐备；非空 it6）
      body: [
        '> 网页剪藏降级笔记：正文提取失败，已保留元数据——可手动编辑补充。',
        `> 标题：${title}`,
        `> 来源：${url}`,
        `> 抓取时间：${snapshot.fetchedAt}`
      ].join('\n'),
      relativePath: ''
    };
  }
  return {
    meta: { ...baseMeta, type: 'note' },
    body: snapshot.markdown, // 字节级透传（渲染输入契约零改写——it2/it5）
    relativePath: ''
  };
}

// ==================== Block 结构类型（层 1 DOM 遍历产出——渲染层 clip-extract 消费） ====================

/** 剪藏正文块（常见文章结构集——heading/paragraph/lists/link/image/code/blockquote/table/html
 *  兜底九族 system-design §4.4 verbatim；通用性不承诺诚实口径 prd L199） */
export type ClipBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'link'; text: string; href: string }
  | { kind: 'image'; alt: string; src: string }
  | { kind: 'code'; lang?: string; text: string }
  | { kind: 'blockquote'; text: string }
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'html'; text: string };

// ==================== 层 2 Markdown 序列化（纯函数——node 可单测面） ====================

/** FENCE_RE 副本族（iter-3 §9-3 先例登记——core/import-service.ts:82 / renderer/lib/block-embed.ts:35
 *  同口径逐字：至多 3 空格缩进 + 3 连以上反引号或波浪线；围栏闭合防御扫描源） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 代码围栏选长：内容内最长反引号 run + 1（下界 3）——tilde run 不计（不闭合反引号围栏，
 *  桌面推演 e-tilde 例收敛口径）；内容含围栏行时闭合成立（闭合防御算术推演在案） */
function codeFence(text: string): string {
  let maxRun = 0;
  for (const line of text.split('\n')) {
    const m = FENCE_RE.exec(line);
    if (m && m[1][0] === '`') maxRun = Math.max(maxRun, m[1].length);
  }
  return '`'.repeat(Math.max(3, maxRun + 1));
}

/** 单块序列化（空信息块 → null 剪枝；单行族空白折叠；code/html 原文保真） */
function serializeBlock(block: ClipBlock): string | null {
  switch (block.kind) {
    case 'heading': {
      const text = block.text.replace(/\s+/g, ' ').trim();
      if (text.length === 0) return null;
      const level = Math.min(6, Math.max(1, Math.round(block.level)));
      return '#'.repeat(level) + ' ' + text;
    }
    case 'paragraph': {
      const text = block.text.trim();
      return text.length === 0 ? null : text;
    }
    case 'list': {
      const items = block.items.map((it) => it.replace(/\s+/g, ' ').trim()).filter((it) => it.length > 0);
      if (items.length === 0) return null;
      return items.map((it, i) => (block.ordered ? `${i + 1}. ${it}` : `- ${it}`)).join('\n');
    }
    case 'link': {
      const href = block.href.trim();
      if (href.length === 0) return null;
      const text = block.text.replace(/\s+/g, ' ').trim() || href;
      return `[${text}](${href})`;
    }
    case 'image': {
      const src = block.src.trim();
      if (src.length === 0) return null;
      return `![${block.alt}](${src})`;
    }
    case 'code': {
      const text = block.text.replace(/\r\n/g, '\n').replace(/\n+$/, '');
      if (text.trim().length === 0) return null;
      const fence = codeFence(text);
      const lang = (block.lang ?? '').trim();
      return `${fence}${lang}\n${text}\n${fence}`;
    }
    case 'blockquote': {
      const text = block.text.replace(/\r\n/g, '\n').trim();
      if (text.length === 0) return null;
      return text.split('\n').map((line) => `> ${line}`).join('\n');
    }
    case 'table': {
      const cell = (c: string): string => c.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
      const rows = block.rows.map((row) => row.map(cell));
      let header = block.header.map(cell);
      let bodyRows = rows;
      if (header.length === 0 || header.every((c) => c.length === 0)) {
        if (rows.length === 0) return null;
        header = rows[0]; // 无 th 首行升 header（GFM 表头必备）
        bodyRows = rows.slice(1);
      }
      if (header.every((c) => c.length === 0)) return null;
      const fmt = (row: string[]): string => `| ${row.join(' | ')} |`;
      const kept = bodyRows.filter((row) => row.some((c) => c.length > 0)); // 全空行剔除（零信息）
      return [fmt(header), `| ${header.map(() => '---').join(' | ')} |`, ...kept.map(fmt)].join('\n');
    }
    case 'html': {
      const text = block.text.trim();
      return text.length === 0 ? null : text; // 兜底原样段落（零丢失纪律）
    }
    default:
      return null;
  }
}

/** Block[] → Markdown 序列化（段落间空行分隔 + 尾随单换行；空块集 → 空串——
 *  桌面推演组合算术：测试夹具同构形状 '# 标题\n\n正文。\n' 实证） */
export function serializeClipBlocks(blocks: ClipBlock[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    const md = serializeBlock(block);
    if (md !== null && md.length > 0) parts.push(md);
  }
  return parts.length === 0 ? '' : `${parts.join('\n\n')}\n`;
}

// ==================== 远程图扫描/重写（§4.5 写序编排纯函数面——main 与渲染层双端同源） ====================

/** 远程图 URL 扫描：图片语法内 http/https src（去重保序；data:/相对路径/非图片语法零触达——
 *  桌面推演 scan 族四例收敛口径） */
export function scanRemoteImageUrls(markdown: string): string[] {
  const re = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of markdown.matchAll(re)) {
    const src = m[1];
    if (!seen.has(src)) {
      seen.add(src);
      out.push(src);
    }
  }
  return out;
}

/** body 重写：远程图 URL → 本地相对路径（仅图片语法内替换——同 URL 普通链接不误伤；
 *  未映射 URL 与 alt 原样保留——单图失败降级「保留远程 URL」数据面） */
export function rewriteRemoteImages(markdown: string, mapping: Record<string, string>): string {
  return markdown.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, (full, alt: string, src: string) => {
    const local = Object.prototype.hasOwnProperty.call(mapping, src) ? mapping[src] : undefined;
    return local !== undefined ? `![${alt}](${local})` : full;
  });
}