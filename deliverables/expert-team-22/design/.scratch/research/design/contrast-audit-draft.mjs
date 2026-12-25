// 设计侧对比度粗测稿（U02 正式台账输入）——WCAG 2.x 相对亮度公式，sRGB hex 输入
function lin(c){c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)}
function L(hex){const m=hex.replace('#','');const r=parseInt(m.slice(0,2),16),g=parseInt(m.slice(2,4),16),b=parseInt(m.slice(4,6),16);return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)}
function CR(a,b){const l1=L(a),l2=L(b);const hi=Math.max(l1,l2),lo=Math.min(l1,l2);return (hi+0.05)/(lo+0.05)}
const pairs=[
 ['浅色','--text #24292f on --surface #ffffff','#24292f','#ffffff'],
 ['浅色','--text #24292f on --bg #f5f6f8','#24292f','#f5f6f8'],
 ['浅色','--text-dim #667085 on --surface #ffffff','#667085','#ffffff'],
 ['浅色','--text-dim #667085 on --bg #f5f6f8','#667085','#f5f6f8'],
 ['浅色','--text-faint #98a2b3 on --surface #ffffff','#98a2b3','#ffffff'],
 ['浅色','--text-faint #98a2b3 on --bg #f5f6f8','#98a2b3','#f5f6f8'],
 ['浅色','--accent #0d9488 on --surface #ffffff','#0d9488','#ffffff'],
 ['浅色','--accent-strong #0f766e on --surface #ffffff','#0f766e','#ffffff'],
 ['浅色','badge-note fg --accent-strong #0f766e on #e6f6f3','#0f766e','#e6f6f3'],
 ['浅色','badge-link fg #0b6bcb on #e3f1fd','#0b6bcb','#e3f1fd'],
 ['浅色','badge-video fg #b45309 on #fdf0d5','#b45309','#fdf0d5'],
 ['浅色','badge-music fg #be185d on #fde8f0','#be185d','#fde8f0'],
 ['浅色','badge-lock fg --text-dim #667085 on #e7ebf0','#667085','#e7ebf0'],
 ['浅色','--on-accent #fff on --accent #0d9488 (btn-primary)','#ffffff','#0d9488'],
 ['浅色','--warn-fg #92600a on --warn-bg #fdf6e8','#92600a','#fdf6e8'],
 ['浅色','--mark-text #6b4e00 on --mark #ffe9a8','#6b4e00','#ffe9a8'],
 ['深色','--text #e4e9ee on --surface #161c22','#e4e9ee','#161c22'],
 ['深色','--text #e4e9ee on --bg #0f1418','#e4e9ee','#0f1418'],
 ['深色','--text-dim #a3adb8 on --surface #161c22','#a3adb8','#161c22'],
 ['深色','--text-dim #a3adb8 on --bg #0f1418','#a3adb8','#0f1418'],
 ['深色','--text-faint #717d89 on --surface #161c22','#717d89','#161c22'],
 ['深色','--text-faint #717d89 on --bg #0f1418','#717d89','#0f1418'],
 ['深色','--accent #2dd4bf on --surface #161c22','#2dd4bf','#161c22'],
 ['深色','--on-accent #062a25 on --accent #2dd4bf','#062a25','#2dd4bf'],
 ['深色','badge-note fg --accent-strong(dark) #5eead4 on #12352f','#5eead4','#12352f'],
 ['深色','badge-link fg #7cc0f7 on #0f2a44','#7cc0f7','#0f2a44'],
 ['深色','badge-video fg #fbbf24 on #32270d','#fbbf24','#32270d'],
 ['深色','badge-music fg #f7a8c9 on #3a1530','#f7a8c9','#3a1530'],
 ['深色','badge-lock fg --text-dim(dark) #a3adb8 on #2c343d','#a3adb8','#2c343d'],
 ['深色','--warn-fg(dark) #fcd34d on --warn-bg(dark) #32270d','#fcd34d','#32270d'],
 ['深色','--mark-text(dark) #ffe9a8 on --mark(dark) #57450b','#ffe9a8','#57450b'],
];
const out=[];
for(const [theme,name,fg,bg] of pairs){
  const r=CR(fg,bg);
  const aa=r>=4.5?'AA-normal PASS':(r>=3?'AA-large only (3:1)':'FAIL (<3:1)');
  out.push(`${theme} | ${name} | ${r.toFixed(2)}:1 | ${aa}`);
}
console.log(out.join('\n'));
