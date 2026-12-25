// Phase 2 设计门禁 P0 全量扫描（编排者门禁工具）
// P0-1 emoji 功能图标 / P0-2 紫粉渐变 / P0-3 AI 模板味（模板占位/hex 色值字面量/弹跳缓动）
const fs = require('fs');
const path = require('path');

const dir = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design';
const files = ['DESIGN.md', 'system-design.md', 'test-plan.md'];

// P0-1 emoji（技能规范正则，u 旗标）
const EMOJI_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
// P0-2 紫粉渐变特征
const GRADIENT_RE = /linear-gradient[^)]*(7C3AED|A855F7|EC4899|8B5CF6|D946EF|F472B6)[^)]*/gi;
const INDIGO_PINK_RE = /(6366F1|4F46E5)[^)]{0,80}(EC4899|F472B6|DB2777)/gi;
// P0-3 模板味特征
const TEMPLATE_RE = /lorem ipsum|welcome to our|sign up today|try it now/i;
const BOUNCE_RE = /cubic-bezier\(\s*0?\.68\s*,\s*-0?\.55\s*,\s*0?\.265\s*,\s*1\.55\s*\)/i;
// hex 色值（#fff/#000 白名单外）
const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;
const HEX_WHITELIST = new Set(['#fff', '#000', '#ffffff', '#000000']);

let totalFindings = 0;
for (const f of files) {
  const p = path.join(dir, f);
  const content = fs.readFileSync(p, 'utf8');
  const lines = content.split(/\r?\n/);
  const findings = [];

  lines.forEach((line, idx) => {
    const ln = idx + 1;
    // emoji
    const emojiHits = line.match(EMOJI_RE);
    if (emojiHits) findings.push({ ln, rule: 'P0-1 emoji', hits: [...new Set(emojiHits)].join(' '), ctx: line.trim().slice(0, 90) });
    // 紫粉渐变
    const gHits = line.match(GRADIENT_RE);
    const iPinkHits = line.match(INDIGO_PINK_RE);
    if (gHits || iPinkHits) findings.push({ ln, rule: 'P0-2 gradient', hits: [...(gHits || []), ...(iPinkHits || [])].join(' '), ctx: line.trim().slice(0, 90) });
    // 模板味
    const tHit = line.match(TEMPLATE_RE);
    if (tHit) findings.push({ ln, rule: 'P0-3 template', hits: tHit[0], ctx: line.trim().slice(0, 90) });
    const bHit = line.match(BOUNCE_RE);
    if (bHit) findings.push({ ln, rule: 'P0-3 bounce', hits: bHit[0], ctx: line.trim().slice(0, 90) });
    // hex 色值
    const hexHits = line.match(HEX_RE);
    if (hexHits) {
      const bad = hexHits.filter(h => !HEX_WHITELIST.has(h.toLowerCase()));
      if (bad.length) findings.push({ ln, rule: 'P0-3 hex', hits: [...new Set(bad)].join(' '), ctx: line.trim().slice(0, 90) });
    }
  });

  console.log(`\n=== ${f} (${lines.length} lines) ===`);
  if (findings.length === 0) {
    console.log('  P0 scan: ZERO findings');
  } else {
    console.log(`  P0 scan: ${findings.length} finding(s) — context review required:`);
    findings.forEach(fd => console.log(`  L${fd.ln} [${fd.rule}] ${fd.hits} | ctx: ${fd.ctx}`));
    totalFindings += findings.length;
  }
}
console.log(`\nTOTAL findings: ${totalFindings} (0 = gate pass; >0 = 逐条语境复核：禁则原文引用语境判放行先例)`);