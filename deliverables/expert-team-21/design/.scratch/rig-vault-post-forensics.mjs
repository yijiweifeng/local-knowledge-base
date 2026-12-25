/**
 * Phase 4 rig——真实库后置取证全等对账（零触达纪律的举证面：元数据读 vs 内容零写）
 * 口径：walk 元数据（path/size/mtimeMs，零内容读取）递归 E:\tool\zsk 与 E:\tool\zsk\data，
 * 与前置取证 real-vault-before.json（zsk/zskData 同形）做全等对账：
 * - 新增/缺失条目清单（应恒为空集）；
 * - size 漂移条目（应恒为空集）；
 * - mtime 漂移条目（登记面：mtime 漂移=有进程触碰元数据或写入——真实库零触达判定的核心证据面）；
 * - 条目总数三要素（count+bytes+mtime 分布摘要）前后对账表。
 * 纪律：元数据读 only（readdir/stat，零 open 内容读）；junction zsk\data→33.3GB 仅元数据遍历；
 * 运行毕零残留（本脚本自身只写 rig 证据 JSON）。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-vault-post-forensics.mjs
 */
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = [
  { key: 'zsk', path: 'E:\\tool\\zsk' },
  { key: 'zskData', path: 'E:\\tool\\zsk\\data' },
];
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';

function walk(root) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const ent of entries) {
      const p = join(dir, ent.name);
      let st = null;
      try { st = statSync(p); } catch { continue; }
      if (ent.isDirectory()) { stack.push(p); out.push({ path: p, dir: true, size: st.size, mtimeMs: st.mtimeMs }); }
      else if (ent.isFile()) out.push({ path: p, dir: false, size: st.size, mtimeMs: st.mtimeMs });
    }
  }
  return out;
}

const mapOf = (arr) => new Map((arr ?? []).map((r) => [r.path, r]));
function diff(before, after) {
  const mb = mapOf(before), ma = mapOf(after);
  const added = [], removed = [], sizeDrift = [], mtimeDrift = [];
  for (const [p, a] of ma) {
    const b = mb.get(p);
    if (!b) { added.push(p); continue; }
    if (b.size !== a.size) sizeDrift.push({ path: p, before: b.size, after: a.size });
    if (b.mtimeMs !== a.mtimeMs) mtimeDrift.push({ path: p, before: b.mtimeMs, after: a.mtimeMs });
  }
  for (const p of mb.keys()) if (!ma.has(p)) removed.push(p);
  return { added, removed, sizeDrift, mtimeDrift };
}

const before = JSON.parse(readFileSync(join(EVID, 'real-vault-before.json'), 'utf8'));
const ev = { session: 'vault-post-forensics', roots: {}, verdict: null, startedAt: new Date().toISOString() };
let zeroTouch = true;
for (const { key, path } of ROOTS) {
  const after = walk(path);
  const d = diff(before[key] ?? [], after);
  const bytes = after.filter((r) => !r.dir).reduce((s, r) => s + r.size, 0);
  ev.roots[key] = {
    root: path,
    beforeCount: (before[key] ?? []).length,
    afterCount: after.length,
    fileBytesAfter: bytes,
    added: d.added, removed: d.removed,
    sizeDriftCount: d.sizeDrift.length, sizeDrift: d.sizeDrift.slice(0, 10),
    mtimeDriftCount: d.mtimeDrift.length, mtimeDrift: d.mtimeDrift.slice(0, 10),
  };
  if (d.added.length || d.removed.length || d.sizeDrift.length || d.mtimeDrift.length) zeroTouch = false;
}
ev.verdict = zeroTouch ? 'ZERO_TOUCH_CONFIRMED' : 'DRIFT_DETECTED';
ev.finishedAt = new Date().toISOString();
writeFileSync(join(EVID, 'real-vault-after.json'), JSON.stringify(ev, null, 1), 'utf8');
console.log('[done] vault-post-forensics →', ev.verdict, JSON.stringify(Object.fromEntries(Object.entries(ev.roots).map(([k, v]) => [k, { before: v.beforeCount, after: v.afterCount, added: v.added.length, removed: v.removed.length, sizeDrift: v.sizeDriftCount, mtimeDrift: v.mtimeDriftCount }]))));