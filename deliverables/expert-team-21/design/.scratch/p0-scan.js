// QA scratch: P0 compliance scan on test-plan.md (emoji functional icons / purple-pink gradient / AI boilerplate markers)
const fs = require('fs');
const p = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/test-plan.md';
const buf = fs.readFileSync(p);
// UTF-8 validity check
let text;
try {
  text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
} catch (e) {
  console.log('UTF-8 DECODE FAIL:', e.message);
  process.exit(1);
}
console.log('encoding: valid UTF-8 | bytes:', buf.length, '| lines:', text.split('\n').length);

const lines = text.split('\n');
let emojiHits = 0;
lines.forEach((l, i) => {
  if (/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(l)) {
    emojiHits++;
    console.log('EMOJI L' + (i + 1) + ':', l.slice(0, 120));
  }
});
console.log('emoji hits:', emojiHits);

let gradHits = 0;
lines.forEach((l, i) => {
  if (/purple|violet|#8B5CF6|#A855F7|#D946EF|pink.*gradient|gradient.*pink/i.test(l)) {
    gradHits++;
    console.log('GRADIENT-PURPLE L' + (i + 1) + ':', l.slice(0, 120));
  }
});
console.log('purple/pink gradient mentions (context check only):', gradHits);

const boiler = ['作为AI', '值得注意的是', '总而言之', '综上所述，本方案', 'hope this helps', 'let me know if'];
let boilerHits = 0;
lines.forEach((l, i) => {
  for (const b of boiler) if (l.includes(b)) { boilerHits++; console.log('BOILERPLATE L' + (i + 1) + ':', l.slice(0, 120)); }
});
console.log('AI boilerplate hits:', boilerHits);

// sanity: required section anchors present
const required = ['## 0', '## 1', '## 2', '## 3', '## 4', '## 5', '## 6', '## 7', '## 8', '## 9', '## 10', '## 11', '## 12'];
for (const r of required) {
  const ok = lines.some(l => l.trimStart().startsWith(r));
  console.log('anchor', r, ok ? 'OK' : 'MISSING');
}