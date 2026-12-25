// Phase 4 rig 轮 P0 全量扫描（源码面——qa.md P0 三规则口径 + icon-governance :409 同口径）
// P0-1 emoji 功能图标（src/ 全域，__tests__ 域豁免口径与 icon-governance 一致——测试断言面可含词法引用）
// P0-2 紫粉渐变 / P0-3 AI 模板味（Welcome to / Lorem ipsum / Sign up today / Try it now / Get started 填充）
// 运行：node deliverables/expert-team-21/design/.scratch/rig-p0-scan.js
const fs = require('fs');
const path = require('path');

const ROOT = 'E:/workspace/商城/knowledge-base';
const SCAN_DIRS = ['src/renderer', 'src/shared', 'src/core', 'src/main', 'src/mcp'];
const EXT = ['.ts', '.tsx', '.css', '.html'];

// P0-1 emoji（qa.md 技能规范正则 + icon-governance :409 扩展面）
const EMOJI_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
// P0-2 紫粉渐变
const GRADIENT_RE = /linear-gradient[^)]*(7C3AED|A855F7|EC4899|8B5CF6|D946EF|F472B6)[^)]*/gi;
const INDIGO_PINK_RE = /(6366F1|4F46E5)[^)]{0,80}(EC4899|F472B6|DB2777)/gi;
// P0-3 AI 模板味
const TEMPLATE_RE = /lorem ipsum|welcome to|sign up today|try it now|get started/gi;

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '__tests__' || e.name === 'node_modules') continue; // __tests__ 豁免（icon-governance 同口径）
      walk(p, out);
    } else if (EXT.includes(path.extname(e.name))) {
      out.push(p);
    }
  }
  return out;
}

let total = 0;
const files = [];
for (const d of SCAN_DIRS) {
  const abs = path.join(ROOT, d);
  if (fs.existsSync(abs)) walk(abs, files);
}
files.sort();
const perRule = { emoji: 0, gradient: 0, template: 0 };
for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    const ln = idx + 1;
    const e = line.match(EMOJI_RE);
    if (e) { perRule.emoji++; total++; console.log(`P0-1 emoji  ${f.replace(ROOT + '/', '')}:${ln} ${[...new Set(e)].join(' ')} | ${line.trim().slice(0, 80)}`); }
    const g = line.match(GRADIENT_RE);
    const i = line.match(INDIGO_PINK_RE);
    if (g || i) { perRule.gradient++; total++; console.log(`P0-2 gradient ${f.replace(ROOT + '/', '')}:${ln} | ${line.trim().slice(0, 80)}`); }
    const t = line.match(TEMPLATE_RE);
    if (t) { perRule.template++; total++; console.log(`P0-3 template ${f.replace(ROOT + '/', '')}:${ln} ${t[0]} | ${line.trim().slice(0, 80)}`); }
  });
}
console.log(`\n扫描文件数 ${files.length}（__tests__ 豁免）｜emoji ${perRule.emoji} / gradient ${perRule.gradient} / template ${perRule.template}｜TOTAL ${total}（0 = 门禁通过）`);