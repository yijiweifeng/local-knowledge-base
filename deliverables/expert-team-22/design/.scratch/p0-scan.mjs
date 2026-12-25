import fs from 'fs';
const p = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-22/docs/uiux.md';
const t = fs.readFileSync(p, 'utf8');
const lines = t.split(/\r?\n/);
console.log('lines:', lines.length, 'chars:', t.length);

const banned = ['无缝','赋能','抓手','闭环','沉淀','生态','链路','打通','全面提升','全方位','多维度','助力','助推','一站式','智能化','数字化转型','用户至上','体验为王','极致','顶级','卓越','Lorem ipsum','Welcome to'];
let bannedHits = 0;
for (const w of banned) {
  const idx = [];
  lines.forEach((l, i) => { if (l.includes(w)) idx.push(i + 1); });
  if (idx.length) { bannedHits++; console.log('BANNED:', w, '-> lines', idx.join(',')); }
}
console.log('banned hit families:', bannedHits);

const hexRe = /#[0-9a-fA-F]{3,8}/g;
let hexHits = 0;
lines.forEach((l, i) => {
  const mm = l.match(hexRe);
  if (mm) { hexHits++; console.log('HEX: line', i + 1, mm.join(','), '|', l.slice(0, 60)); }
});
console.log('hex hit lines:', hexHits);

const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}]/gu;
let emojiHits = 0;
lines.forEach((l, i) => {
  const mm = l.match(emojiRe);
  if (mm) { emojiHits++; console.log('EMOJI: line', i + 1, mm.map(c => 'U+' + c.codePointAt(0).toString(16)).join(','), '|', l.slice(0, 50)); }
});
console.log('emoji hit lines:', emojiHits);

const miscRe = /[\u{2190}-\u{21FF}\u{2460}-\u{24FF}]/gu;
const hits = {};
lines.forEach(l => {
  const mm = l.match(miscRe);
  if (mm) mm.forEach(c => { const k = 'U+' + c.codePointAt(0).toString(16); hits[k] = (hits[k] || 0) + 1; });
});
console.log('MISC typographic symbols (arrows/enclosed, non-emoji):', JSON.stringify(hits));
console.log('scan done');