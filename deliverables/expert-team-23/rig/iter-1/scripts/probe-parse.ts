import { FrontmatterCodec } from '../../../../../src/core/frontmatter';
import { readFileSync } from 'node:fs';
const codec = new FrontmatterCodec();
const raw = readFileSync('C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter1/vault/notes/et23out00000000000000000000001.md', 'utf8');
console.log('rawHead:', JSON.stringify(raw.slice(0, 80)));
for (const m of ['parseFull', 'parse'] as const) {
  try {
    const fn = (codec as any)[m];
    if (typeof fn !== 'function') { console.log(m, ': not-a-function'); continue; }
    const r = fn.call(codec, raw);
    console.log(m, ': OK keys=', Object.keys(r || {}).join(','), 'meta=', JSON.stringify(r?.meta ?? r ?? null).slice(0, 220));
  } catch (e) { console.log(m, ': ERR', String(e).slice(0, 300)); }
}
console.log('codecMethods:', Object.getOwnPropertyNames(Object.getPrototypeOf(codec)).join(','));
