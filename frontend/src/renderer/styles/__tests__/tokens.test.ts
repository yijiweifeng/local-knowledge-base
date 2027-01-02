/**
 * C13 设计 token 系统静态检查（T01，node 环境 fs+正则，仿 ipc-contract.test.ts 源码级断言惯例）：
 * ① token 分区结束标记之外：零 #hex 字面量、零 rgba?(/rgb( 字面量；
 * ② 必备 token 名单（设计 1.4.2 既有 26 个 + 1.4.3 新增清单）在分区内全部定义，既有 token 值不动；
 * ③ 正文 border-radius:/font-size: 声明值无 px/% 裸值（允许 0 与 var 混排分量）；
 *    box-shadow: 声明值无 hex/rgba 颜色字面量（颜色一律走 token；结构性偏移分量如 inset 0 1px 0 允许保留——
 *    设计 1.4.3 的 --sheen/--shadow-* token 仅收颜色，偏移量属结构字面量）；
 * ④ 间距属性（padding/margin/gap 家族）内零标准刻度（2/3/4/6/8/10/12/14/16/24px）裸字面量；
 *    含负值的声明（负 margin 配方 -10px -10px 8px）整体豁免；
 * ⑤ .sidebar/.item-list/.bulk-bar 的宽度与 left 用 --layout-sidebar-width/--layout-list-width（选择器块正则）；
 * ⑥ 豁免清单（5/7/9/22/28/40/48/64px 一次性结构值、边框宽、z-index、关键帧 1.2s 时长）保留字面量并钉死，
 *    防止后续批次过度 token 化。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = join(here, '..', 'global.css');

const SECTION_START = '/* ==================== 设计 token 分区（唯一允许字面量视觉参数的区域） ==================== */';
const SECTION_END = '/* ==================== token 分区结束 ==================== */';

/** 设计 1.4.2 既有 token（保留不改名） */
const LEGACY_TOKENS = [
  '--bg', '--surface', '--bg-alt', '--bg-hover', '--border', '--border-strong',
  '--text', '--text-dim', '--text-faint',
  '--accent', '--accent-strong', '--accent-soft', '--accent-softer',
  '--danger', '--danger-soft', '--ok', '--mark', '--mark-text',
  '--radius', '--radius-sm', '--radius-pill',
  '--shadow-sm', '--shadow-md', '--shadow-lg', '--ring', '--font-mono',
] as const;

/** 设计 1.4.3 新增 token 全清单（颜色 37 / 圆角 5 / 阴影 1 / 字号 9 / 间距 10 / 布局 5 / 动效 3） */
const NEW_TOKENS = [
  // 颜色
  '--on-accent', '--accent-deep', '--accent-bright', '--brand-gradient',
  '--accent-border', '--accent-border-strong', '--accent-strong-border', '--accent-ring',
  '--accent-selection', '--accent-pulse', '--sheen',
  '--danger-border', '--danger-border-strong', '--danger-ring', '--ok-ring',
  '--warn', '--warn-ring', '--warn-border', '--warn-bg', '--warn-fg',
  '--warn-badge-bg', '--warn-badge-fg',
  '--badge-note-bg', '--badge-link-bg', '--badge-link-fg',
  '--badge-video-bg', '--badge-video-fg', '--badge-music-bg', '--badge-music-fg',
  '--skeleton-bg', '--skeleton-shimmer',
  '--scrollbar-thumb', '--scrollbar-thumb-hover',
  '--code-bg', '--code-fg', '--code-fg-strong', '--quote-bg', '--input-bg', '--mask-bg',
  // 圆角 / 阴影
  '--radius-2xs', '--radius-xs', '--radius-lg', '--radius-xl', '--radius-circle', '--shadow-xs',
  // 字号
  '--font-size-micro', '--font-size-caption', '--font-size-caption-lg', '--font-size-body',
  '--font-size-body-lg', '--font-size-base', '--font-size-lg', '--font-size-xl', '--font-size-2xl',
  // 间距
  '--space-3xs', '--space-2xs', '--space-xs', '--space-sm', '--space-md',
  '--space-lg', '--space-xl', '--space-2xl', '--space-3xl', '--space-4xl',
  // 布局 / 动效
  '--layout-sidebar-width', '--layout-list-width', '--layout-list-width-compact', '--layout-topbar-height',
  '--layout-reader-width', '--layout-modal-width',
  '--duration-fast', '--duration-base', '--ease-standard',
  // 图标尺寸（0.17.0 批 1 C110——结构类尺寸 token 暗色豁免，--motion-*/--layout-* 同族先例；
  // 非颜色类不入 COLOR_TOKENS 名单；编排者放行增补，QA advisory #1/D-2——清单保持全量盘点口径，
  // 断言②名单 token 在分区内全部定义持续通过，属强化非弱化；除名单追加外本测试零改动）
  '--icon-size-sm', '--icon-size-md', '--icon-size-lg',
] as const;

const ALL_TOKENS = [...LEGACY_TOKENS, ...NEW_TOKENS];

/** 标准间距刻度（px）：间距属性内出现即违规 */
const SCALE_PX = new Set([2, 3, 4, 6, 8, 10, 12, 14, 16, 24]);

/** 间距属性（padding/margin/gap 家族）判定 */
const SPACING_PROP_RE = /^(padding|margin|gap|row-gap|column-gap)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/;

/**
 * C14 深色模式覆盖完整性名单（批次 2 T05，设计 1.8.3 基准表除组合型/结构型豁免项——防漏调校）：
 * 豁免登记于 global.css 暗色块内注释——--brand-gradient/--ring（var 组装自动随）、
 * --shadow-* 家族（暗底阴影感知弱沿用）、圆角/字号/间距/布局/动效结构全家族、
 * --font-mono、--reader-font-size 家族（C19 变量链与主题无关）。
 * 本测试只钉「覆盖完整性」不钉具体值（暗色基准值 ±微调权在实施，UNCLEAR-8；不许改 token 名与名单）。
 */
const COLOR_TOKENS = [
  // 表面分层
  '--bg', '--surface', '--bg-alt', '--bg-hover', '--border', '--border-strong',
  // 文字字阶
  '--text', '--text-dim', '--text-faint',
  // 主色族（除 --brand-gradient 组合型豁免）
  '--accent', '--accent-strong', '--accent-soft', '--accent-softer',
  '--on-accent', '--accent-deep', '--accent-bright',
  '--accent-border', '--accent-border-strong', '--accent-strong-border',
  '--accent-ring', '--accent-selection', '--accent-pulse', '--sheen',
  // 语义色
  '--danger', '--danger-soft', '--danger-border', '--danger-border-strong', '--danger-ring',
  '--ok', '--ok-ring', '--mark', '--mark-text',
  '--warn', '--warn-ring', '--warn-border', '--warn-bg', '--warn-fg',
  // 徽标色
  '--warn-badge-bg', '--warn-badge-fg',
  '--badge-note-bg',
  '--badge-link-bg', '--badge-link-fg',
  '--badge-video-bg', '--badge-video-fg',
  '--badge-music-bg', '--badge-music-fg',
  // 代码/引用/输入底 + 滚动条 + 遮罩
  '--code-bg', '--code-fg', '--code-fg-strong', '--quote-bg', '--input-bg',
  '--scrollbar-thumb', '--scrollbar-thumb-hover',
  '--mask-bg',
  // 0.13.0 批次 5-2：C51 待办完成项弱化色（暗色覆盖分区对应调校——防漏调校名单钉死惯例）
  '--todo-done',
  // 0.13.0 批次 5-2 C45：未解析链接弱化色（暗色覆盖分区对应调校）
  '--wiki-unresolved',
  // 0.13.0 批次 5-2 C46：标签色板八键（暗色覆盖分区对应调校——prefs 存键不存值，色值可安全调校）
  '--tag-color-red', '--tag-color-orange', '--tag-color-amber', '--tag-color-green',
  '--tag-color-sky', '--tag-color-indigo', '--tag-color-violet', '--tag-color-pink',
  // 0.14.0 批次 3 C55：锁定徽标弱化底（暗色覆盖分区对应调校——防漏调校名单钉死惯例）
  '--badge-lock',
  // expert-team-28 iter-1 CR-28：锁定徽标前景（light 加深达 WCAG 4.5:1——暗色覆盖分区须有定义）
  '--badge-lock-fg',
  // expert-team-29 iter-1 CR-25：骨架屏底色 / 扫光色（暗色覆盖分区须有定义）
  '--skeleton-bg', '--skeleton-shimmer',
  // 0.14.0 批次 3 C54：文内搜索切换按钮激活态浅染（暗色覆盖分区对应调校）
  '--find-toggle-active'
] as const;

/** 暗色覆盖分区选择器（带花括号形态：文件头注释亦提及该选择器，须以块形态定位） */
const DARK_SELECTOR = '[data-theme="dark"] {';

async function readCss(): Promise<string> {
  return readFile(cssPath, 'utf8');
}

/** 以边界注释切分：分区（含标记）与正文（结束标记之后） */
function splitSections(css: string): { section: string; body: string } {
  const start = css.indexOf(SECTION_START);
  const end = css.indexOf(SECTION_END);
  if (start < 0 || end < 0 || end < start) {
    throw new Error('token 分区边界注释缺失或顺序错误');
  }
  return { section: css.slice(start, end), body: css.slice(end + SECTION_END.length) };
}

/** 逐条声明扫描（本文件声明均为单行 prop: value; 形态） */
function forEachDeclaration(body: string, visit: (prop: string, value: string) => void): void {
  const re = /([a-zA-Z-]+)\s*:\s*([^;{}]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    visit(m[1], m[2]);
  }
}

describe('C13 设计 token 系统（global.css 静态检查）', () => {
  it('边界标记唯一且分区结构完整（开始在前、结束在后）', async () => {
    const css = await readCss();
    expect(css.split(SECTION_START)).toHaveLength(2);
    expect(css.split(SECTION_END)).toHaveLength(2);
    expect(css.indexOf(SECTION_START)).toBeLessThan(css.indexOf(SECTION_END));
  });

  it('① token 分区之外零 #hex 与零 rgba?(/rgb( 字面量', async () => {
    const { body } = splitSections(await readCss());
    const hex = [...body.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
    const rgb = [...body.matchAll(/\brgba?\(/g)].map((m) => m[0]);
    expect(hex, `分区外残留 hex 字面量: ${hex.join(', ')}`).toEqual([]);
    expect(rgb, `分区外残留 rgb/rgba 字面量: ${rgb.join(', ')}`).toEqual([]);
  });

  it('② 必备 token 名单在分区内全部定义', async () => {
    const { section } = splitSections(await readCss());
    const missing = ALL_TOKENS.filter((name) => !new RegExp(`${name}\\s*:`).test(section));
    expect(missing, `分区内缺失 token: ${missing.join(', ')}`).toEqual([]);
  });

  it('② 既有 token 值保留不改（只增不改红线抽查）', async () => {
    const { section } = splitSections(await readCss());
    expect(section).toMatch(/--bg:\s*#f5f6f8\s*;/);
    expect(section).toMatch(/--accent:\s*#0d9488\s*;/);
    expect(section).toMatch(/--accent-strong:\s*#0f766e\s*;/);
    expect(section).toMatch(/--radius:\s*10px\s*;/);
    expect(section).toMatch(/--radius-sm:\s*8px\s*;/);
    expect(section).toMatch(/--radius-pill:\s*999px\s*;/);
    expect(section).toMatch(/--font-mono:\s*Consolas/);
  });

  it('③ 正文 border-radius/font-size 声明值无 px/% 裸值（0 与 var 混排允许）', async () => {
    const { body } = splitSections(await readCss());
    const violations: string[] = [];
    forEachDeclaration(body, (prop, value) => {
      if (prop !== 'border-radius' && prop !== 'font-size') return;
      if (/\d+(\.\d+)?(px|%)/.test(value)) violations.push(`${prop}: ${value.trim()}`);
    });
    expect(violations, `非 var 化的圆角/字号声明:\n${violations.join('\n')}`).toEqual([]);
  });

  it('③ 正文 box-shadow 声明值零 hex/rgba 颜色字面量（结构偏移分量允许）', async () => {
    const { body } = splitSections(await readCss());
    const violations: string[] = [];
    forEachDeclaration(body, (prop, value) => {
      if (prop !== 'box-shadow') return;
      if (/#[0-9a-fA-F]{3,8}|rgba?\(/i.test(value)) violations.push(`box-shadow: ${value.trim()}`);
    });
    expect(violations, `含颜色字面量的 box-shadow 声明:\n${violations.join('\n')}`).toEqual([]);
  });

  it('④ 间距属性内零标准刻度（2/3/4/6/8/10/12/14/16/24px）裸字面量（负值配方声明豁免）', async () => {
    const { body } = splitSections(await readCss());
    const violations: string[] = [];
    forEachDeclaration(body, (prop, value) => {
      if (!SPACING_PROP_RE.test(prop)) return;
      if (/-\d+(\.\d+)?px/.test(value)) return; // 负 margin 配方整体豁免
      for (const pm of value.matchAll(/(?:^|\s)(\d+(?:\.\d+)?)px/g)) {
        if (SCALE_PX.has(Number(pm[1]))) violations.push(`${prop}: ${value.trim()}`);
      }
    });
    expect(violations, `间距属性内残留标准刻度裸值:\n${violations.join('\n')}`).toEqual([]);
  });

  it('⑤ 列宽三处同源：.sidebar/.item-list/.bulk-bar 用布局 token', async () => {
    const { body } = splitSections(await readCss());
    const sidebar = body.match(/\.sidebar\s*\{[^}]*\}/);
    const itemList = body.match(/\.item-list\s*\{[^}]*\}/);
    const bulkBar = body.match(/\.bulk-bar\s*\{[^}]*\}/);
    expect(sidebar, '.sidebar 选择器块缺失').not.toBeNull();
    expect(itemList, '.item-list 选择器块缺失').not.toBeNull();
    expect(bulkBar, '.bulk-bar 选择器块缺失').not.toBeNull();
    expect(sidebar![0]).toMatch(/width:\s*var\(--layout-sidebar-width\)/);
    expect(itemList![0]).toMatch(/width:\s*var\(--layout-list-width\)/);
    expect(bulkBar![0]).toMatch(/left:\s*var\(--layout-sidebar-width\)/);
    expect(bulkBar![0]).toMatch(/width:\s*var\(--layout-list-width\)/);
  });

  it('⑥ 豁免清单保留字面量（钉死豁免决策，防后续过度 token 化）', async () => {
    const { body } = splitSections(await readCss());
    // 一次性结构值：阅读区内边距 / 空态 / 表格单元格 / 模态 / 侧栏品牌 / 表单
    expect(body).toMatch(/padding:\s*28px 40px 64px/);
    expect(body).toMatch(/padding:\s*48px var\(--space-3xl\)/);
    expect(body).toMatch(/padding:\s*7px var\(--space-xl\)/);
    expect(body).toMatch(/padding:\s*22px var\(--space-4xl\)/);
    expect(body).toMatch(/gap:\s*9px/);
    expect(body).toMatch(/margin-bottom:\s*5px/);
    // 负 margin 配方整体保留
    expect(body).toMatch(/margin:\s*-10px -10px 8px/);
    // 关键帧结构性时长保留
    expect(body).toMatch(/animation:\s*progress-slide 1\.2s ease-in-out infinite/);
    expect(body).toMatch(/animation:\s*sync-pulse 1\.2s ease-in-out infinite/);
    // 边框宽与 z-index 层级数不进 token 体系
    expect(body).toMatch(/border:\s*1px solid/);
    expect(body).toMatch(/z-index:\s*100/);
    // expert-team-28 iter-1：ErrorNotice 结构层级值（z-index: 90——模态 100 之下、主界面之上；
    // 结构值豁免同 z-index: 100 惯例，不进 token 体系）
    expect(body).toMatch(/z-index:\s*90/);
    // expert-team-28 iter-2 CR-17：流式 bulk-bar 46 / scrim 47 / 侧栏抽屉 48（结构层级豁免同族）
    expect(body).toMatch(/z-index:\s*46/);
    expect(body).toMatch(/z-index:\s*47/);
    expect(body).toMatch(/z-index:\s*48/);
  });
});

describe('C14 深色模式覆盖分区（批次 2 T05，设计 1.8.2/1.8.3 静态检查）', () => {
  /** 提取暗色覆盖分区文本（选择器起至 token 分区结束标记） */
  function darkBlock(css: string): string {
    const start = css.indexOf(DARK_SELECTOR);
    if (start < 0) throw new Error('深色模式覆盖分区缺失（[data-theme="dark"] 块未找到）');
    return css.slice(start, css.indexOf(SECTION_END));
  }

  it('暗色覆盖分区位于 token 分区边界之内（:root 块之后、「token 分区结束」标记之前）', async () => {
    const css = await readCss();
    const start = css.indexOf(DARK_SELECTOR);
    expect(start, '暗色覆盖分区缺失').toBeGreaterThan(-1);
    expect(start).toBeGreaterThan(css.indexOf(':root'));
    expect(start).toBeLessThan(css.indexOf(SECTION_END));
  });

  it('COLOR_TOKENS 名单（1.8.3 基准表除豁免项）在暗色分区内全部有覆盖定义（防漏调校）', async () => {
    const block = darkBlock(await readCss());
    const missing = COLOR_TOKENS.filter((name) => !new RegExp(`${name}\\s*:`).test(block));
    expect(missing, `暗色分区缺失覆盖定义: ${missing.join(', ')}`).toEqual([]);
  });

  it('color-scheme: dark 声明于暗色分区内（原生控件/滚动条 UA 协调通道）', async () => {
    const block = darkBlock(await readCss());
    expect(block).toMatch(/color-scheme:\s*dark\s*;/);
  });

  it('分区外仍零字面量断言不变（暗色字面量全落分区内，① 无需开口子）', async () => {
    // 显式重述①口径于暗色分区落地后：分区外（body）不得因暗色实现产生任何豁免开口
    const { body } = splitSections(await readCss());
    const hex = [...body.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
    const rgb = [...body.matchAll(/\brgba?\(/g)].map((m) => m[0]);
    expect(hex, `分区外残留 hex 字面量: ${hex.join(', ')}`).toEqual([]);
    expect(rgb, `分区外残留 rgb/rgba 字面量: ${rgb.join(', ')}`).toEqual([]);
  });
});