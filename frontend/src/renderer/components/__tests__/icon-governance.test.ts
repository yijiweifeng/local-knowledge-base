/**
 * C110 图标体系统一 — 批 1 测试先写（v0.17.0；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 * 落位与机械化方案对齐 batch1/system-design.md §1.5（QA 先写版落仓，设计口径为据）：
 *
 * 依据（EARS/契约回溯）：
 * - spec.md §9 批次级通用：「图标一律 Icon 组件（结构断言：UI 渲染字符串 P0-1 正则零命中，
 *   注释类豁免口径按 D3）」；C110 逐特性 EARS：Icon 组件唯一出口（禁裸内联 svg/字符图标）、
 *   治理名单点位清零（grep 断言）、装饰图标 aria-hidden、纯图标按钮 title+aria-label 双全、
 *   currentColor 暗色自动适配零额外色值。
 * - spec.md §4 ADR-002 + system-design §1.1-§1.4（锁定）：Icon.tsx 组件唯一出口（唯一 <svg> 模板）
 *   + icon-paths.ts 常量表独立文件（ICON_PATHS/IconName；≤300 行硬上限）；MIT/ISC 许可 vendoring
 *   + attribution（文件头许可全文 + 每枚 name/语义/来源三行注释）；viewBox 24 / stroke-width 1.5 /
 *   fill none / stroke currentColor / round cap+join；尺寸三档 sm/md/lg = 16/20/24px 经
 *   --icon-size-sm/md/lg token（spec §8 必增）；命名 kebab-case；EmptyState iconNode 单轨改型。
 * - 编排者终口径（Phase 2 批 1 协调消息 + system-design §1.6 终表）：批 1 迁移名单 = 20 站点
 *   （动作行 8 + 空态 11 + C-1 置顶行标 1）；图标名 17（DESIGN.md §1.3 十五迁移名 + network/
 *   sliders-horizontal 新增）。批 2 长尾清零 = iter-1g 受控更新落地（见下「批 2 iter-1g 受控更新登记」）。
 * - 扫描正则口径：任务指令 = SKILL.md「emoji 检测正则（门禁扫描用）」P0-1 原样（\u{...} 码位记法，
 *   本文件零字面 emoji）；system-design §1.5 引用的 uiux §4.1 扩展区（箭头/技术/几何）中不属
 *   P0-1 区的批 1 站点字形（U+27F2/U+25CE/U+21D7）由 §1.6 终表逐站点码位断言覆盖（表比正则更严）。
 *
 * 红绿预期：治理/契约类用例红相位预期红（Icon.tsx/icon-paths.ts/token/20 站点均未落地）；
 * Phase 3 前后端工程师按 system-design §1 施工转绿。禁止删测试/弱化断言/加 skip 转绿
 * （测试完整性反作弊门第 1/2/3 类）；当前即绿的前向守护条在 test-plan.md 红绿状态表单独标注。
 *
 * ==================== 批 2 iter-1g 受控更新登记（编排者授权——test-plan §5 受控更新碰撞表 icon-governance 行） ====================
 * 2026-12-24 批 2 iter-1g（icon 治理搭载——C110 续·长尾清零批）：本文件为该迭代唯一受控更新面
 * （授权链 = 编排者任务书 §四 + test-plan §5 碰撞表行 + DESIGN 批 2 §6.1/system-design §6.3；
 * 断言语义零弱化——迁移完成 = 治理断言收紧非放松）。变更五处：
 * ① 豁免登记册 8 条批 2 过渡条目退役（retire 条件「批 2 迁移后移除条目」逐条兑现；登记册收敛至
 *    shortcuts.ts D4 键位记号永久豁免 1 条终态；待办框 C-20 RESOLVED 闭环引用 = OPEN-DECISIONS
 *    L19 行「批 2 迁移 Icon+豁免登记册同批退役」）；
 * ② 扫描区扩展：U+2023/U+2191/U+2193/U+23E9/U+23EA/U+25B8/U+25BE 扩展区码位入清零判定
 *    （DESIGN 批 2 §6.1 末段/system-design §6.1——新增独立用例承载，it( 计数 19→20 登记于此）；
 * ③ 名单 17→29 名（批 2 迁移 9 + 新增 3——DESIGN 批 2 §6.1/§6.3/§6.4；kebab-case 纪律沿袭；
 *    新增键集恰好 29 枚无重复断言收紧）；
 * ④ icon-paths 拆分 per-file 断言同步（system-design §6.3——聚合入口 + core/objects/media 三子
 *    文件四文件各自 ≤300；名单覆盖/ASCII/attribution/来源行/色值断言改四文件合并扫描面；聚合
 *    入口三子文件 import 在位断言——防死文件）；
 * ⑤ D4 边界兑现登记：U+2191/2193 作功能按钮用形（ViewerFindBar trio）迁 chevron-up/chevron-down
 *    （批 1 §1.6 登记口径）；title 键位提示括注 U+ 码位转写记法（\u 转义入源零字形字面量——
 *    渲染文案零变化，「迁移站点 aria/语义零变化」纪律兑现；D4 文本提示豁免语境 uiux §4.9）。
 * 零触碰面：批 1 20 站点终表与断言、词法剥离自检 3 案、token 分区断言、EmptyState/裸 svg 断言——原样保留。
 */
import { describe, it, expect } from 'vitest';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const componentDir = join(here, '..');
const rendererRoot = join(componentDir, '..');
const iconTsxPath = join(componentDir, 'Icon.tsx');
const iconPathsPath = join(componentDir, 'icon-paths.ts');
/** icon-paths 拆分族四文件（system-design §6.3——聚合入口 + core/objects/media 三子文件；iter-1g 受控同步） */
const iconFamilyPaths = [
  iconPathsPath,
  join(componentDir, 'icon-paths-core.ts'),
  join(componentDir, 'icon-paths-objects.ts'),
  join(componentDir, 'icon-paths-media.ts')
];
const emptyStatePath = join(componentDir, 'EmptyState.tsx');
const globalCssPath = join(rendererRoot, 'styles', 'global.css');

/** global.css token 分区边界标记（tokens.test.ts 同口径——分区内 px 字面量合法） */
const SECTION_START = '/* ==================== 设计 token 分区（唯一允许字面量视觉参数的区域） ==================== */';
const SECTION_END = '/* ==================== token 分区结束 ==================== */';

/**
 * P0-1 emoji 检测正则（SKILL.md 门禁扫描原口径，/gu 码点模式）：
 * 1F300-1F9FF / 2600-26FF / 2700-27BF / FE00-FE0F / 1F000-1F02F / 1F0A0-1F0FF / 1F100-1F64F /
 * 1F680-1F6FF / 1FA00-1FA6F / 1FA70-1FAFF / 200D / 20E3 / E0020-E007F。
 */
const P01_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

/** 码位记法（U+1F50D 形态）——断言消息与登记册一律码位书写，禁字面 emoji（P0 规则） */
function cp(ch: string): string {
  return 'U+' + (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
}

/**
 * 批 2 扫描区扩展正则（DESIGN 批 2 §6.1 末段/system-design §6.1——iter-1g 受控新增）：
 * U+2023/U+2191/U+2193/U+23E9/U+23EA/U+25B8/U+25BE 扩展区码位入清零判定（码位级枚举——
 * P0-1 主正则区姊妹面；豁免登记册扣除机制同口径）。D4 边界（uiux §4.9）：U+2191/2193 作
 * 功能按钮用形不豁免（ViewerFindBar trio 迁 chevron-up/chevron-down——iter-1g 落地）；键位
 * 记号文本通道（formatCombo 产出 U+2318/2325/21E7）不在本集内（shortcuts.ts D4 豁免类原样）。
 */
const EXTENDED_RE = /[\u{2023}\u{2191}\u{2193}\u{23E9}\u{23EA}\u{25B8}\u{25BE}]/gu;

// ---------------------------------------------------------------------------
// 词法剥离（system-design §1.5 扫描面界定的实现口径）：注释整体不扫描（天然豁免）+
// 正则字面量内容非渲染字符串面；字符串/模板字面量/JSX 文本原样保留（渲染字符串面 = 扫描域）。
// 等价性论证：目标字形类（emoji/dingbats/键位记号）只可能存在于字符串、模板、JSX 文本与注释；
// 注释与正则内容剥离后，扫描域为渲染字符串面的超集——零漏报；代码 token 不可能承载目标字形——
// 零误报。教训登记（实测坑）：word-count.ts FENCE_RE 型含反引号正则字面量若不按正则消费，
// 其后注释会被误当代码保留（假红）——自检用例钉死该形态。
// ---------------------------------------------------------------------------

/** '/' 之后判定为正则字面量的前置词法集合（保守：其余情形按除号处理——误判方向为假红非假绿） */
const REGEX_KEYWORDS = new Set(['return', 'case', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'do', 'else', 'yield']);

function stripCommentsAndRegexLiterals(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  const lastSigChar = (): string => {
    for (let k = out.length - 1; k >= 0; k -= 1) {
      const ch = out[k];
      if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') return ch;
    }
    return '';
  };
  const lastWord = (): string => {
    const m = out.match(/[A-Za-z_$][A-Za-z0-9_$]*$/);
    return m ? m[0] : '';
  };
  const regexAllowed = (): boolean => {
    const word = lastWord();
    if (word.length > 0) return REGEX_KEYWORDS.has(word);
    const c = lastSigChar();
    return c === '' || '=(,:;!&|?+-*%^~['.includes(c);
  };
  const skipLineComment = (): void => {
    while (i < n && src[i] !== '\n') i += 1;
  };
  const skipBlockComment = (): void => {
    i += 2;
    while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
    i += 2;
    out += ' ';
  };
  const consumeQuoted = (quote: string): void => {
    out += quote;
    i += 1;
    while (i < n) {
      if (src[i] === '\\') {
        out += src[i] + (src[i + 1] ?? '');
        i += 2;
        continue;
      }
      out += src[i];
      if (src[i] === quote) {
        i += 1;
        return;
      }
      if (src[i] === '\n') return; // 未闭合兜底（JS 单/双引号串不跨行）
      i += 1;
    }
  };
  const consumeRegexLiteral = (): void => {
    i += 1;
    let inClass = false;
    while (i < n) {
      const r = src[i];
      if (r === '\\') {
        i += 2;
        continue;
      }
      if (r === '\n') break; // 未闭合兜底
      if (inClass) {
        if (r === ']') inClass = false;
        i += 1;
        continue;
      }
      if (r === '[') {
        inClass = true;
        i += 1;
        continue;
      }
      if (r === '/') {
        i += 1;
        break;
      }
      i += 1;
    }
    while (i < n && /[a-z]/.test(src[i])) i += 1; // flags
    out += ' 0 '; // 数字占位：正则字面量非渲染字符串面，且防相邻 token 粘连
  };
  const consumeTemplate = (): void => {
    i += 1; // 开反引号
    out += '`';
    while (i < n) {
      if (src[i] === '\\') {
        out += src[i] + (src[i + 1] ?? '');
        i += 2;
        continue;
      }
      if (src[i] === '`') {
        out += '`';
        i += 1;
        return;
      }
      if (src[i] === '$' && src[i + 1] === '{') {
        out += '${';
        i += 2;
        let depth = 1;
        while (i < n && depth > 0) {
          const e = src[i];
          const f = src[i + 1];
          if (e === '/' && f === '/') {
            skipLineComment();
            continue;
          }
          if (e === '/' && f === '*') {
            skipBlockComment();
            continue;
          }
          if (e === '"' || e === "'") {
            consumeQuoted(e);
            continue;
          }
          if (e === '{') {
            depth += 1;
            out += e;
            i += 1;
            continue;
          }
          if (e === '}') {
            depth -= 1;
            out += e;
            i += 1;
            continue;
          }
          out += e;
          i += 1;
        }
        continue;
      }
      out += src[i];
      i += 1;
    }
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      skipLineComment();
      continue;
    }
    if (c === '/' && d === '*') {
      skipBlockComment();
      continue;
    }
    if (c === '/' && regexAllowed()) {
      consumeRegexLiteral();
      continue;
    }
    if (c === '"' || c === "'") {
      consumeQuoted(c);
      continue;
    }
    if (c === '`') {
      consumeTemplate();
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

/** 遍历 src/renderer 源码文件（排除 __tests__——测试文件合法承载禁用示例与码位样本，system-design §1.5 条 1） */
async function walkRendererSourceFiles(dir = rendererRoot): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') out.push(...(await walkRendererSourceFiles(p)));
    } else if (/\.(tsx|ts|jsx)$/.test(entry.name)) {
      out.push(p);
    }
  }
  return out;
}

/** 剥离后源码中 P0-1 命中清单（码位 → 次数） */
function p01Hits(stripped: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const m of stripped.match(P01_RE) ?? []) {
    counts.set(m, (counts.get(m) ?? 0) + 1);
  }
  return counts;
}

/** 剥离后源码中扩展区码位命中清单（码位 → 次数）——p01Hits 同构（批 2 扫描区扩展 iter-1g） */
function extHits(stripped: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const m of stripped.match(EXTENDED_RE) ?? []) {
    counts.set(m, (counts.get(m) ?? 0) + 1);
  }
  return counts;
}

// ---------------------------------------------------------------------------
// 批 1 迁移点位终表（system-design §1.6，20 站点 = 动作行 8 + 空态 11 + C-1 置顶行标 1）
// 现状码位为 U+ 记法（实测源码核实；§1.6 表行 16 的 U+1F3D6 为笔误——实库 ViewerEditor.tsx:332
// 为 U+1F4D6（DESIGN.md §1.3 行 14 同证），本测试按实码位钉死）。
// ---------------------------------------------------------------------------
interface GovernanceSite {
  site: string;
  file: string;
  glyph: string;
  icon: string;
}
const BATCH1_SITES: GovernanceSite[] = [
  { site: 'A1 大纲按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{2630}', icon: 'menu-list' },
  { site: 'A2 链接按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{1F517}', icon: 'link' },
  { site: 'A3 历史按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{27F2}', icon: 'history' },
  { site: 'A4 命中按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{25CE}', icon: 'crosshair' },
  { site: 'A5 快照按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{1F4BE}', icon: 'archive' },
  { site: 'A6 焦点按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{26F6}', icon: 'expand' },
  { site: 'A7 导出按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{21D7}', icon: 'arrow-up-right' },
  { site: 'A8 置顶按钮', file: 'components/ViewerEditor.tsx', glyph: '\u{2605}', icon: 'star' },
  { site: 'B1 命令面板无匹配空态', file: 'components/CommandPalette.tsx', glyph: '\u{1F50D}', icon: 'search' },
  { site: 'B2 列表搜索无结果空态', file: 'components/ItemList.tsx', glyph: '\u{1F50D}', icon: 'search' },
  { site: 'B3 过滤无结果空态', file: 'components/ItemList.tsx', glyph: '\u{1F9F9}', icon: 'filter-off' },
  { site: 'B4 回收站空态', file: 'components/ItemList.tsx', glyph: '\u{1F5D1}', icon: 'trash' },
  { site: 'B5 待办空态', file: 'components/ItemList.tsx', glyph: '\u{1F4CB}', icon: 'clipboard-list' },
  { site: 'B6 模板空态', file: 'components/TemplateDialog.tsx', glyph: '\u{1F4CB}', icon: 'clipboard-list' },
  { site: 'B7 知识库空态', file: 'components/ItemList.tsx', glyph: '\u{1F5D2}', icon: 'file-text' },
  { site: 'B8 阅读区未选择空态', file: 'components/ViewerEditor.tsx', glyph: '\u{1F4D6}', icon: 'book-open' },
  { site: 'B9 侧栏暂无标签空态', file: 'components/Sidebar.tsx', glyph: '\u{1F3F7}', icon: 'tag' },
  { site: 'B10 过滤面板暂无标签空态', file: 'components/FilterPanel.tsx', glyph: '\u{1F3F7}', icon: 'tag' },
  { site: 'B11 历史面板空态', file: 'components/HistoryPanel.tsx', glyph: '\u{27F2}', icon: 'history' },
  { site: 'C1 列表置顶行标（C-1 随行迁移）', file: 'components/ItemList.tsx', glyph: '\u{2605}', icon: 'star' }
];

/**
 * 码位级豁免登记册（system-design §1.5 条 4 表逐条镜像；条目 = {文件, 码位集, 退役条件}）。
 * 豁免为码位粒度而非文件粒度：登记文件内出现未登记码位仍然红（防豁免面扩大）。
 * 批 2 iter-1g 受控更新（编排者授权——test-plan §5 碰撞表行）：8 条批 2 过渡条目随迁移同批
 * 退役（retire 条件「批 2 迁移后移除条目」逐条兑现——DESIGN 批 2 §6.1；待办框行 C-20 RESOLVED
 * 闭环引用 = OPEN-DECISIONS L19「批 2 迁移 Icon+豁免登记册同批退役」）；登记册收敛至
 * shortcuts.ts D4 键位记号永久豁免 1 条（终态）。扫描区扩展生效：扩展区码位（U+2023/2191/
 * 2193/23E9/23EA/25B8/25BE）经独立用例入清零判定（D4 豁免码位 U+2318/2325/21E7 不在该判定集
 * ——键位记号文本通道 uiux §4.9；shortcuts.ts 永久条目原样保留）。
 */
interface ExemptEntry {
  file: string;
  codepoints: string[];
  retire: string;
}
const EXEMPT_REGISTRY: ExemptEntry[] = [
  { file: 'lib/shortcuts.ts', codepoints: ['\u{2318}', '\u{2325}', '\u{21E7}'], retire: '永不退役（D4 键位记号豁免类——formatCombo 单一来源产出，非功能图标）' }
];

/** 图标名名单 38 = 批 1 17（DESIGN.md §1.3 十五迁移名 + network/sliders-horizontal 两新增；
 *  system-design §1.6 D 表）+ 批 2 12（迁移 9：DESIGN 批 2 §6.1 八文件九名表 + 新增 3：
 *  chevron-left/chevron-right/calendar-days——DESIGN 批 2 §6.3/§6.4；system-design §6.3/§6.4
 *  ——iter-1g 受控同步 17→29）+ 批 3 1（message-square——AI 问答入口；DESIGN §2.12 登记建议、
 *  任务书 §5③ 受控预授权——0.19.0 批 3 C95 受控同步 29→30）+ 播放器 v2 轮 8（play/pause/volume-2/volume-x/picture-in-picture/maximize/minimize/rotate-cw——2027-01-02 用户裁定全自定义控制条，MEDIA_PATHS 同批落位；30→38） */
const ICON_NAMES = [
  'menu-list', 'link', 'history', 'crosshair', 'archive', 'expand', 'arrow-up-right', 'star',
  'search', 'filter-off', 'trash', 'clipboard-list', 'file-text', 'book-open', 'tag',
  'network', 'sliders-horizontal',
  'check-square', 'square', 'x', 'chevron-down', 'chevron-up', 'caret-right',
  'chevron-left', 'chevron-right', 'alert-triangle', 'rewind', 'fast-forward', 'calendar-days',
  'message-square', // 批 3 C95 新增（AI 问答入口——DESIGN §2.12；任务书 §5③ 受控预授权 29→30）
  // 播放器 v2 升级轮 +8（2027-01-02 用户裁定全自定义控制条——名单 30→38；icon-paths-media.ts 同批落位）
  'play', 'pause', 'volume-2', 'volume-x', 'picture-in-picture', 'maximize', 'minimize', 'rotate-cw'
] as const;

/** 读取必备文件（红相位缺件时抛明确中文错误——禁空洞失败消息） */
async function readRequired(absPath: string, label: string): Promise<string> {
  try {
    return await readFile(absPath, 'utf8');
  } catch {
    throw new Error(`${label} 缺失：${relative(rendererRoot, absPath).split('\\').join('/')}——C110 批 1 未落地（红相位预期红；Phase 3 按 system-design §1 施工，禁止删测试/弱化断言转绿）`);
  }
}

describe('C110 词法剥离自检（扫描面界定正确性——防假绿/假红）', () => {
  it('注释整体豁免：行注释与块注释剥离；字符串内 // 与 URL 原样保留', () => {
    const src = [
      "const u = 'https://example.com'; // 行尾注释",
      '/* 块注释',
      '第二行 */',
      "const s = '\u{1F50D}';"
    ].join('\n');
    const stripped = stripCommentsAndRegexLiterals(src);
    expect(stripped, '行注释内容未剥离（假红风险）').not.toContain('行尾注释');
    expect(stripped, '块注释内容未剥离（假红风险）').not.toContain('第二行');
    expect(stripped, "字符串内 // 被误判注释（假绿风险——提取法绕开坑）").toContain("'https://example.com'");
    expect(stripped, '字符串内码位被吞（渲染字符串面必须保留）').toContain('\u{1F50D}');
  });

  it('含反引号正则字面量按正则消费（word-count.ts FENCE_RE 实测坑形态）：其后注释不泄漏', () => {
    const src = [
      'const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;',
      '// 注释内 \u{1F4BE} 应豁免',
      "const g = '\u{1F50D}';"
    ].join('\n');
    const stripped = stripCommentsAndRegexLiterals(src);
    expect(stripped, 'FENCE_RE 反引号被误判模板起始——其后注释泄漏（实测坑：假红）').not.toContain('应豁免');
    expect(stripped, '正则内码位不计入渲染字符串面').not.toContain('\u{1F4BE}');
    expect(stripped, '正则之后字符串正常保留').toContain('\u{1F50D}');
    expect((stripped.match(P01_RE) ?? []).length, '注释剥离后 P0-1 命中恰为字符串内 1 处（U+1F50D——注释内 U+1F4BE 已豁免）').toBe(1);
  });

  it('模板字面量 ${} 嵌套表达式内的字符串与注释正确处理', () => {
    const src = 'const t = `btn${cond ? \' btn-pin-active\' : \'\' /* 内联注释 */}`; // 尾注释\nconst x = `\u{2605}`;';
    const stripped = stripCommentsAndRegexLiterals(src);
    expect(stripped, '模板 ${} 内联注释应剥离').not.toContain('内联注释');
    expect(stripped, '尾行注释应剥离').not.toContain('尾注释');
    expect(stripped, '模板 ${} 内字符串保留').toContain('btn-pin-active');
    expect(stripped, '模板静态段码位保留').toContain('\u{2605}');
  });
});

describe('C110 UI 渲染字符串 P0-1 零命中（批次级通用结构断言；D3 注释豁免；SKILL P0-1 正则口径）', () => {
  it('全 renderer 扫描域（除 __tests__）：P0-1 命中扣除码位级豁免登记册后为零', async () => {
    const violations: string[] = [];
    for (const f of await walkRendererSourceFiles()) {
      const rel = relative(rendererRoot, f).split('\\').join('/');
      const stripped = stripCommentsAndRegexLiterals(await readFile(f, 'utf8'));
      const exempt = EXEMPT_REGISTRY.find((e) => e.file === rel)?.codepoints ?? [];
      for (const [glyph, count] of p01Hits(stripped)) {
        if (!exempt.includes(glyph)) {
          violations.push(`${rel} ${cp(glyph)}×${count}`);
        }
      }
    }
    expect(violations, `UI 渲染字符串 P0-1 命中未清零（豁免登记册扣除后；D3 注释豁免口径；批 1 治理名单点位在列——迁移后应消失）：\n${violations.join('\n')}`).toEqual([]);
  });

  it('豁免登记册纪律：登记码位与批 1 治理名单码位零交集（豁免不得遮蔽批 1 点位——反作弊门）', () => {
    const batch1Glyphs = new Set(BATCH1_SITES.map((s) => s.glyph));
    const overlap = EXEMPT_REGISTRY.flatMap((e) => e.codepoints).filter((g) => batch1Glyphs.has(g));
    expect(overlap.map(cp), `豁免登记册误含批 1 站点码位（豁免面扩大 = 作弊通道，零容忍）：${overlap.map(cp).join(', ')}`).toEqual([]);
  });
});

describe('C110 扫描区扩展（批 2 iter-1g 受控新增——扩展区码位入清零判定；DESIGN 批 2 §6.1 末段/system-design §6.1；it( 计数 19→20 登记头注）', () => {
  it('扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE）全 renderer 扫描域（除 __tests__）零命中（码位级豁免登记册扣除同口径）', async () => {
    const violations: string[] = [];
    for (const f of await walkRendererSourceFiles()) {
      const rel = relative(rendererRoot, f).split('\\').join('/');
      const stripped = stripCommentsAndRegexLiterals(await readFile(f, 'utf8'));
      const exempt = EXEMPT_REGISTRY.find((e) => e.file === rel)?.codepoints ?? [];
      for (const [glyph, count] of extHits(stripped)) {
        if (!exempt.includes(glyph)) {
          violations.push(`${rel} ${cp(glyph)}×${count}`);
        }
      }
    }
    expect(violations, `扫描区扩展未清零（扩展区码位——批 2 长尾清零判定面；U+2191/2193 功能按钮用形 D4 不豁免 uiux §4.9；批 2 治理名单站点字形全在本集）：\n${violations.join('\n')}`).toEqual([]);
  });
});

describe('C110 批 1 治理名单 20 站点清零断言（EARS C110「grep 断言」；system-design §1.6 终表逐站点）', () => {
  it('20 站点现状码位在其文件渲染字符串面清零（动作行 8 + 空态 11 + 置顶行标 1）', async () => {
    const cache = new Map<string, string>();
    const violations: string[] = [];
    for (const site of BATCH1_SITES) {
      if (!cache.has(site.file)) {
        cache.set(site.file, stripCommentsAndRegexLiterals(await readFile(join(rendererRoot, site.file), 'utf8')));
      }
      if (cache.get(site.file)!.includes(site.glyph)) {
        violations.push(`${site.site}（${site.file} ${cp(site.glyph)} → 应替换为 Icon name="${site.icon}"）`);
      }
    }
    expect(violations, `批 1 治理名单点位未清零（C110 EARS 治理名单；§1.6 终表 20 站点逐条）：\n${violations.join('\n')}`).toEqual([]);
  });

  it('终表完整性自证：20 站点 = 动作行 8 + 空态 11 + 置顶行标 1（名单漂移防线）', () => {
    const action = BATCH1_SITES.filter((s) => s.site.startsWith('A')).length;
    const empty = BATCH1_SITES.filter((s) => s.site.startsWith('B')).length;
    const pinRow = BATCH1_SITES.filter((s) => s.site.startsWith('C')).length;
    expect(BATCH1_SITES, '终表站点总数 != 20（编排者批准口径：19 + C-1 置顶行标）').toHaveLength(20);
    expect(action, '动作行站点 != 8').toBe(8);
    expect(empty, '空态站点 != 11').toBe(11);
    expect(pinRow, '置顶行标站点 != 1（C-1 随行迁移）').toBe(1);
  });
});

describe('C110 Icon 组件契约（system-design §1.1/§1.2；EARS C110-①②④；红相位：组件未建，预期红）', () => {
  it('Icon.tsx 在位且导出 Icon 组件 + IconName/IconSize/IconProps 类型面（组件唯一出口）', async () => {
    const src = await readRequired(iconTsxPath, 'Icon 组件');
    expect(src, 'Icon.tsx 未导出名为 Icon 的组件（唯一出口——EARS：UI 功能图标必须经 Icon 组件输出）')
      .toMatch(/export\s+(default\s+)?(function|const)\s+Icon\b/);
    expect(src, 'Icon.tsx 应导出 IconSize 尺寸档类型（sm/md/lg 三档——禁中间档一次性值）')
      .toMatch(/export\s+type\s+IconSize\s*=/);
    expect(src, 'IconSize 三档值域应为 sm/md/lg（16/20/24px → var(--icon-size-*)）').toMatch(/'sm'[\s\S]*'md'[\s\S]*'lg'/);
    expect(src, 'Icon.tsx 应导出 IconProps（name/size/className/label 属性面）').toContain('IconProps');
    expect(src, 'IconProps 应含 label 可访问名属性（语义模式通道——纯图标按钮 aria-label 数据源）').toMatch(/label\?:\s*string/);
  });

  it('icon-paths.ts 聚合入口在位：ICON_PATHS + IconName 联合类型（keyof typeof 编译期白名单）+ 拆分三子文件 import 在位（iter-1g 受控收紧——防死文件）', async () => {
    const src = await readRequired(iconPathsPath, 'path 常量表');
    expect(src, 'icon-paths.ts 应导出 ICON_PATHS 常量表（name→path 映射）').toMatch(/export\s+const\s+ICON_PATHS/);
    expect(src, 'IconName 应由 keyof typeof ICON_PATHS 导出（编译期白名单——幻觉图标零容忍，system-design §1.1；类型单源 = 聚合入口 system-design §6.3）')
      .toMatch(/export\s+type\s+IconName\s*=\s*keyof\s+typeof\s+ICON_PATHS/);
    for (const sub of ['icon-paths-core', 'icon-paths-objects', 'icon-paths-media']) {
      expect(src, `聚合入口应 import 拆分子文件 ${sub}.ts（system-design §6.3 拆分落位——子文件为活文件非死代码；消费者 import 路径零涟漪）`).toContain(`'./${sub}'`);
    }
  });

  it('常量表覆盖 38 图标名（批 1 17 + 批 2 迁移 9 + 新增 3 + 批 3 新增 1（message-square——C95 AI 问答入口，任务书 §5③ 受控预授权）+ 播放器 v2 轮 8（play/pause/volume-2/volume-x/picture-in-picture/maximize/minimize/rotate-cw——2027-01-02 全自定义控制条裁定）——DESIGN 批 2 §6.1/§6.3/§6.4 + §2.12；kebab-case + 非空 path 数据；拆分族四文件合并扫描面——iter-1g 受控同步）', async () => {
    const src = (await Promise.all(iconFamilyPaths.map((p) => readRequired(p, 'path 常量表')))).join('\n');
    const missing = ICON_NAMES.filter((name) => !new RegExp(`['"]${name}['"]\\s*:\\s*\\{\\s*d\\s*:\\s*\\[\\s*['"][^'"]+['"]`).test(src));
    expect(missing, `常量表缺失名单键或 d 数据为空（§1.6 终表 17 名 + 批 2 12 名 + 批 3 1 名 + 播放器 v2 8 名 = 38；kebab-case 语义名；条目形态 'name': { d: [...] }）：${missing.join(', ')}`).toEqual([]);
    const allKeys = [...src.matchAll(/^\s*['"]([^'"]+)['"]\s*:\s*\{\s*d\s*:/gm)].map((m) => m[1]);
    expect(allKeys.length, '常量表条目数 != 38（批 1 17 + 批 2 12 + 批 3 1 + 播放器 v2 8——名单漂移防线 iter-1g 收紧；C95 受控同步 29→30；播放器 v2 轮受控同步 30→38）').toBe(38);
    expect(new Set(allKeys).size, '常量表键集重复（三子文件功能域分治——跨域重名零容忍）').toBe(allKeys.length);
    const kebabViolations = allKeys.filter((k) => !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(k));
    expect(kebabViolations, `常量表键名非 kebab-case 语义名（ADR-002 命名纪律）：${kebabViolations.join(', ')}`).toEqual([]);
  });

  it('path 数据纯 ASCII（§1.5 条 6 常量表自检——无杂散码位混入几何数据）+ attribution 两层合规（聚合入口文件头许可全文 + 每枚来源行；拆分族四文件合并——iter-1g 受控同步）', async () => {
    const src = (await Promise.all(iconFamilyPaths.map((p) => readRequired(p, 'path 常量表')))).join('\n');
    const dValues: string[] = [];
    for (const arrayMatch of src.matchAll(/d\s*:\s*\[([^\]]*)\]/g)) {
      for (const strMatch of arrayMatch[1].matchAll(/['"]([^'"]+)['"]/g)) {
        dValues.push(strMatch[1]);
      }
    }
    expect(dValues.length, '常量表应含 d 数组 path 数据条目（条目形态 { d: [...] }）').toBeGreaterThan(0);
    const nonAscii = dValues.filter((v) => /[^ -~]/.test(v));
    expect(nonAscii, `path 几何数据混入非 ASCII 码位（杂散字形风险——几何数据纯 ASCII 纪律）：${nonAscii.map((v) => v.slice(0, 20)).join(' | ')}`).toEqual([]);
    expect(src, '文件头缺许可文本（MIT 全文或 ISC 全文——D2 许可合规：attribution 红线②不得移除或改写许可文本）')
      .toMatch(/MIT License|ISC License|Permission is hereby granted/i);
    expect(src, '文件头缺 vendoring 声明（path 常量提取摘录声明——代码级 vendoring 非 npm 依赖，红线不破佐证）')
      .toMatch(/vendoring|摘录/);
    const sourceLines = (src.match(/来源/g) ?? []).length;
    expect(sourceLines, `每枚条目来源行注释不足 30（每枚 name/语义/来源三行注释随条目迁移子文件——来源行须含集名与许可名；实得 ${sourceLines}）`).toBeGreaterThanOrEqual(ICON_NAMES.length);
  });

  it('尺寸三档一律经 --icon-size-sm/md/lg token（禁裸 px 尺寸字面量——system-design §1.2/§1.7）', async () => {
    const src = await readRequired(iconTsxPath, 'Icon 组件');
    for (const token of ['--icon-size-sm', '--icon-size-md', '--icon-size-lg']) {
      expect(src, `Icon.tsx 未引用尺寸档 token ${token}（三档 16/20/24——EARS 尺寸规范）`).toContain(token);
    }
    const barePx = src.match(/(?:width|height)\s*=\s*\{?\s*['"]?\d+(?:\.\d+)?px/g) ?? [];
    expect(barePx, `Icon.tsx 含裸 px 尺寸字面量（尺寸一律走 token——分区外零字面量纪律同构）：${barePx.join(', ')}`).toEqual([]);
  });

  it('a11y 双模（EARS C110：装饰图标必须 aria-hidden；语义 label → role=img + aria-label + title）', async () => {
    const src = await readRequired(iconTsxPath, 'Icon 组件');
    expect(src, 'Icon.tsx 缺装饰模式 aria-hidden 分发（无 label 时 aria-hidden="true"——EARS 装饰图标必须 aria-hidden）')
      .toMatch(/aria-hidden/);
    expect(src, 'Icon.tsx 缺语义模式 aria-label 产出（label 提供时可访问名——纯图标按钮 title+aria-label 双全之组件侧支撑）')
      .toMatch(/aria-label/);
    expect(src, 'Icon.tsx 缺语义模式 role="img" 分发（label 提供时角色语义）').toMatch(/role=/);
    expect(src, 'Icon.tsx 缺 <title> 产出（label 提供时悬浮提示通道）').toMatch(/<title>/);
    expect(src, 'Icon.tsx 缺 focusable="false"（svg 焦点陷阱防御——渲染契约锁定属性）').toMatch(/focusable/);
  });

  it('ADR-002 描边纪律：viewBox 0 0 24 24 / fill none / stroke currentColor / strokeWidth 1.5 / round cap+join', async () => {
    const src = await readRequired(iconTsxPath, 'Icon 组件');
    expect(src, 'Icon.tsx 缺 viewBox 0 0 24 24（ADR-002 D1 统一描边基线）').toMatch(/viewBox=\{?["']0 0 24 24["']/);
    expect(src, 'Icon.tsx 缺 fill="none"（ADR-002 D1 描边非填充）').toMatch(/fill=\{?["']none["']/);
    expect(src, 'Icon.tsx 缺 stroke="currentColor"（ADR-002 D2 暗色自动适配——EARS：图标随 currentColor 适配零额外色值）')
      .toMatch(/stroke=\{?["']currentColor["']/);
    expect(src, 'Icon.tsx 缺 strokeWidth 1.5（ADR-002 D1 统一描边）').toMatch(/strokeWidth=\{?["']?1\.5/);
    expect(src, 'Icon.tsx 缺 strokeLinecap="round"（ADR-002 D1）').toMatch(/strokeLinecap=\{?["']round["']/);
    expect(src, 'Icon.tsx 缺 strokeLinejoin="round"（ADR-002 D1）').toMatch(/strokeLinejoin=\{?["']round["']/);
  });

  it('零额外色值：Icon.tsx 与常量表拆分族四文件零 #hex/rgb 字面量（EARS C110-④；图标内禁写死色值 P0-3——iter-1g 四文件合并扫描面）', async () => {
    const iconSrc = await readRequired(iconTsxPath, 'Icon 组件');
    const pathsSrc = (await Promise.all(iconFamilyPaths.map((p) => readRequired(p, 'path 常量表')))).join('\n');
    const both = iconSrc + '\n' + pathsSrc;
    const hex = both.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    const rgb = both.match(/\brgba?\(/g) ?? [];
    expect(hex, `Icon 模块含 hex 色值字面量（须 currentColor 零色值——暗色切换零额外调校）：${hex.join(', ')}`).toEqual([]);
    expect(rgb, `Icon 模块含 rgb/rgba 色值字面量（须 currentColor 零色值）：${rgb.join(', ')}`).toEqual([]);
  });

  it('文件组织纪律：Icon.tsx 与 icon-paths 拆分族四文件各自 ≤300 行（坑 #12 新增从严；§1.1 拆分预案 + system-design §6.3 per-file 断言——iter-1g 受控同步）', async () => {
    const iconLines = (await readRequired(iconTsxPath, 'Icon 组件')).split(/\r?\n/).length;
    expect(iconLines, `Icon.tsx ${iconLines} 行超 300 行硬上限（§1.1 拆分预案：变体逻辑拆 icon-a11y.ts）`).toBeLessThanOrEqual(300);
    for (const p of iconFamilyPaths) {
      const rel = relative(rendererRoot, p).split('\\').join('/');
      const fileLines = (await readRequired(p, 'path 常量表')).split(/\r?\n/).length;
      expect(fileLines, `${rel} ${fileLines} 行超 300 行硬上限（拆分族 per-file ≤300——system-design §6.3；聚合入口恒短纪律 + 250 预警线拆分预案已执行）`).toBeLessThanOrEqual(300);
    }
  });

  it('禁裸内联 svg 全库：Icon.tsx 之外零 <svg（EARS：代码中不得出现裸内联 svg；当前零命中为前向守护）', async () => {
    const violations: string[] = [];
    for (const f of await walkRendererSourceFiles()) {
      if (f === iconTsxPath) continue;
      const src = await readFile(f, 'utf8');
      if (src.includes('<svg')) violations.push(relative(rendererRoot, f).split('\\').join('/'));
    }
    expect(violations, `Icon.tsx 之外出现裸内联 svg（组件唯一出口纪律——仅 Icon.tsx 持有唯一 <svg> 模板）：${violations.join(', ')}`).toEqual([]);
  });

  it('EmptyState iconNode 单轨改型：icon: string 通道移除 + iconNode: ReactNode 必填（system-design §1.4——不留双轨）', async () => {
    const src = await readRequired(emptyStatePath, 'EmptyState 组件');
    expect(src, 'EmptyStateProps 应含 iconNode: ReactNode 通道（批 1 起空态图标一律 <Icon name size="lg" /> 注入）')
      .toMatch(/iconNode\??:\s*ReactNode/);
    expect(src, 'EmptyState 旧 icon: string 字符图标通道应移除（单轨切换——11 处调用点同迭代迁移，零双轨）')
      .not.toMatch(/icon:\s*string/);
  });
});

describe('C110 图标尺寸 token（spec §8 必增 + system-design §1.7；batch1/design-tokens.css 配置快照）', () => {
  it('token 分区内定义 --icon-size-sm: 16px / --icon-size-md: 20px / --icon-size-lg: 24px（结构 token 暗色豁免——--motion-* 同族先例）', async () => {
    const css = await readFile(globalCssPath, 'utf8');
    const start = css.indexOf(SECTION_START);
    const end = css.indexOf(SECTION_END);
    expect(start, 'global.css token 分区开始标记缺失（tokens.test 同口径边界）').toBeGreaterThan(-1);
    expect(end, 'global.css token 分区结束标记缺失').toBeGreaterThan(start);
    const section = css.slice(start, end);
    expect(section, '--icon-size-sm token 缺失或值不符（16px 行内档——列表行标/文内控件；spec §8 必增）').toMatch(/--icon-size-sm:\s*16px\s*;/);
    expect(section, '--icon-size-md token 缺失或值不符（20px 按钮内档——动作行/工具条；spec §8 必增）').toMatch(/--icon-size-md:\s*20px\s*;/);
    expect(section, '--icon-size-lg token 缺失或值不符（24px 独立档——空态容器 glyph；spec §8 必增）').toMatch(/--icon-size-lg:\s*24px\s*;/);
  });
});