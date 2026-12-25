import fs from 'fs';
const files = process.argv.slice(2);
const banned = ['无缝','赋能','抓手','闭环','沉淀','生态','链路','打通','全面提升','全方位','多维度','助力','助推','一站式','智能化','数字化转型','用户至上','体验为王','极致','顶级','卓越','Lorem ipsum','Welcome to'];
const hexRe = /#[0-9a-fA-F]{3,8}/g;
const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}]/gu;
const miscRe = /[\u{2190}-\u{21FF}\u{2460}-\u{24FF}]/gu;
let totalHard = 0;
for (const p of files) {
  const t = fs.readFileSync(p, 'utf8');
  const lines = t.split(/\r?\n/);
  console.log('=== ' + p + ' | lines: ' + lines.length + ' | bytes: ' + Buffer.byteLength(t, 'utf8'));
  let hits = 0;
  lines.forEach((l, i) => { for (const w of banned) { if (l.includes(w)) { console.log('BANNED line ' + (i+1) + ': ' + w); hits++; } } });
  lines.forEach((l, i) => { const m = l.match(hexRe); if (m) { console.log('HEX line ' + (i+1) + ': ' + m.join(',')); hits++; } });
  lines.forEach((l, i) => { const m = l.match(emojiRe); if (m) { console.log('EMOJI line ' + (i+1) + ': ' + m.map(c => 'U+' + c.codePointAt(0).toString(16)).join(',')); hits++; } });
  const misc = {};
  lines.forEach(l => { const m = l.match(miscRe); if (m) m.forEach(c => { const k = 'U+' + c.codePointAt(0).toString(16); misc[k] = (misc[k] || 0) + 1; }); });
  console.log('MISC informational (2190-21FF arrows allowed / 2460-24FF enclosed must be zero): ' + JSON.stringify(misc));
  if (misc['U+2460'] || Object.keys(misc).some(k => parseInt(k.slice(2), 16) >= 0x2460 && parseInt(k.slice(2), 16) <= 0x24FF)) { console.log('WARN: enclosed-alphanumeric present'); hits++; }
  console.log('hard hits: ' + hits);
  totalHard += hits;
}
console.log('TOTAL hard hits across files: ' + totalHard);
console.log('scan done');