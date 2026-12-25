// iter-1 门禁 P0 代码面扫描（编排者门禁工具）
// 修改文件：pre 镜像 vs 当前命中增量法（新增命中=本轮引入，须语境复核；存量命中=基线面非本轮责任）
// 新建文件：全量扫描
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/workspace/商城/knowledge-base';
const SNAP = path.join(ROOT, 'deliverables/expert-team-21/snapshots/iter-1/pre');

const EMOJI_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}]/gu;
const GRADIENT_RE = /linear-gradient[^)]*(7C3AED|A855F7|EC4899|8B5CF6|D946EF|F472B6)[^)]*/gi;
const INDIGO_PINK_RE = /(6366F1|4F46E5)[^)]{0,80}(EC4899|F472B6|DB2777)/gi;
const TEMPLATE_RE = /lorem ipsum|welcome to our|sign up today|try it now/i;
const BOUNCE_RE = /cubic-bezier\(\s*0?\.68\s*,\s*-0?\.55\s*,\s*0?\.265\s*,\s*1\.55\s*\)/i;
const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;
const HEX_WL = new Set(['#fff', '#000', '#ffffff', '#000000']);

function scan(text) {
  const lines = text.split(/\r?\n/);
  const hits = [];
  lines.forEach((line, i) => {
    const e = line.match(EMOJI_RE);
    if (e) hits.push({ ln: i + 1, rule: 'emoji', v: [...new Set(e)].join(' '), ctx: line.trim().slice(0, 80) });
    const g = line.match(GRADIENT_RE); const ip = line.match(INDIGO_PINK_RE);
    if (g || ip) hits.push({ ln: i + 1, rule: 'gradient', v: [...(g || []), ...(ip || [])].join(' '), ctx: line.trim().slice(0, 80) });
    const t = line.match(TEMPLATE_RE);
    if (t) hits.push({ ln: i + 1, rule: 'template', v: t[0], ctx: line.trim().slice(0, 80) });
    const b = line.match(BOUNCE_RE);
    if (b) hits.push({ ln: i + 1, rule: 'bounce', v: b[0], ctx: line.trim().slice(0, 80) });
    const h = line.match(HEX_RE);
    if (h) { const bad = h.filter(x => !HEX_WL.has(x.toLowerCase())); if (bad.length) hits.push({ ln: i + 1, rule: 'hex', v: [...new Set(bad)].join(' '), ctx: line.trim().slice(0, 80) }); }
  });
  return hits;
}

const modified = [
  'src/renderer/styles/global.css',
  'src/renderer/api/kb.ts',
  'src/renderer/App.tsx',
  'src/renderer/state/store.ts',
  'src/renderer/components/ViewerEditor.tsx',
  'src/renderer/components/ItemList.tsx',
  'src/renderer/lib/shortcut-table.ts',
  'src/renderer/components/CommandPalette.tsx',
  'src/renderer/components/ShortcutHelpDialog.tsx',
  'src/renderer/components/StatusBar.tsx',
];
const fresh = [
  'src/renderer/components/NoteKeyDialog.tsx',
  'src/renderer/lib/__tests__/note-key-dialog.test.ts',
  'src/renderer/lib/__tests__/kbd-hints.test.ts',
  'src/shared/__tests__/batch5-contract-guards.test.ts',
  'src/renderer/api/__tests__/kb-wrap.test.ts',
];

console.log('=== 修改文件：pre 镜像 vs 当前 命中增量 ===');
for (const f of modified) {
  const preP = path.join(SNAP, f), curP = path.join(ROOT, f);
  if (!fs.existsSync(preP)) { console.log(`${f}: PRE-MIRROR MISSING（无法做增量对比）`); continue; }
  if (!fs.existsSync(curP)) { console.log(`${f}: CURRENT MISSING(!)`); continue; }
  const pre = scan(fs.readFileSync(preP, 'utf8')), cur = scan(fs.readFileSync(curP, 'utf8'));
  const key = x => x.rule + '|' + x.v;
  const preKeys = new Set(pre.map(key));
  const newHits = cur.filter(c => !preKeys.has(key(c)));
  console.log(`${f}: pre=${pre.length} cur=${cur.length} NEW=${newHits.length}`);
  newHits.forEach(h => console.log(`  NEW L${h.ln} [${h.rule}] ${h.v} | ${h.ctx}`));
}
console.log('');
console.log('=== 新建文件：全量扫描 ===');
for (const f of fresh) {
  const cur = scan(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  console.log(`${f}: ${cur.length} hit(s)`);
  cur.forEach(h => console.log(`  L${h.ln} [${h.rule}] ${h.v} | ${h.ctx}`));
}