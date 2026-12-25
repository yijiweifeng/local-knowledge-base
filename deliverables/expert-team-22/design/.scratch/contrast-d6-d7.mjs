const hex = h => { h = h.replace('#',''); return [0,2,4].map(i => parseInt(h.slice(i,i+2),16)); };
const lin = c => { c /= 255; return c <= 0.04045 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4); };
const L = ([r,g,b]) => 0.2126*lin(r) + 0.7152*lin(g) + 0.0722*lin(b);
const CR = (a,b) => { const [l1,l2] = [L(a),L(b)].sort((x,y)=>y-x); return (l1+0.05)/(l2+0.05); };
const mix = (a,b,t) => a.map((v,i) => Math.round(v + (b[i]-v)*t));
const h2s = m => '#' + m.map(v => v.toString(16).padStart(2,'0')).join('');
const W='#ffffff', BG='#f5f6f8', DS='#161c22', DBG='#0f1418';
const FA='#98a2b3', DI='#667085', DFA='#717d89', DDI='#a3adb8';
console.log('--- D6 btn-primary 级联链（on-accent 文字对底色）---');
console.log('light base #fff on accent-strong :', CR(hex(W),hex('#0f766e')).toFixed(2));
console.log('light hover #fff on accent-deep  :', CR(hex(W),hex('#115e56')).toFixed(2));
console.log('light 基线 #fff on accent        :', CR(hex(W),hex('#0d9488')).toFixed(2));
console.log('dark base on-accent on accent-strong(dark) :', CR(hex('#062a25'),hex('#5eead4')).toFixed(2));
console.log('dark hover on-accent on accent-deep(dark)  :', CR(hex('#062a25'),hex('#14b8a6')).toFixed(2));
console.log('dark 基线 on-accent on accent(dark)        :', CR(hex('#062a25'),hex('#2dd4bf')).toFixed(2));
console.log('light border accent-strong on surface = text ratio (非文字 3:1 附带达标)');
console.log('--- D7 b1 混合区间测算（faint→dim 线性混合 t）---');
for (const t of [0.5,0.6,0.7,0.75,0.8,0.9,0.95,1.0]) {
  const m = mix(hex(FA),hex(DI),t);
  console.log(`light t=${t} ${h2s(m)} surface:${CR(m,hex(W)).toFixed(2)} bg:${CR(m,hex(BG)).toFixed(2)}`);
}
for (const t of [0.5,0.75,0.9,1.0]) {
  const m = mix(hex(DFA),hex(DDI),t);
  console.log(`dark  t=${t} ${h2s(m)} surface:${CR(m,hex(DS)).toFixed(2)} bg:${CR(m,hex(DBG)).toFixed(2)}`);
}
console.log('--- D7 b2 终裁值（dim 消费面上调后双底）---');
console.log('light dim on surface :', CR(hex(DI),hex(W)).toFixed(2), ' on bg :', CR(hex(DI),hex(BG)).toFixed(2));
console.log('dark  dim on surface :', CR(hex(DDI),hex(DS)).toFixed(2), ' on bg  :', CR(hex(DDI),hex(DBG)).toFixed(2));
console.log('light faint 基线 on surface :', CR(hex(FA),hex(W)).toFixed(2), ' on bg :', CR(hex(FA),hex(BG)).toFixed(2));
console.log('dark  faint 基线 on surface :', CR(hex(DFA),hex(DS)).toFixed(2), ' on bg :', CR(hex(DFA),hex(DBG)).toFixed(2));
