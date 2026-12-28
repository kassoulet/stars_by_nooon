// Jumps against the uninterrupted run (web/run.js).   node web/tools/jumptest.mjs [OTHER/web] [--all]
//  1. the whole demo played, every picture drawn: the parts start where run.js says and last as long.  With OTHER/web (another copy) that copy's pictures count
//  2. every tick reached the way the end of a jump is made (frames counted, the last DRAWN drawn): a pass over the whole demo in hops of DRAWN + 8
//     ticks, `HOPS` times with another beginning (--all: every tick)
//  3. 240 random jumps, a third of them sent elsewhere on the way, in slices of a few ms as in the page; some play on for 20 ticks
// The picture compared is the one on the canvas (RGBA).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { Vga, Resources } from '../engine.js'; import { SCRIPT } from '../script.js'; import { Run, PARTS, DRAWN, HZ } from '../run.js';
const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), other = args.find(a => !a.startsWith('--')), END = 380 * HZ;
const tl = JSON.parse(fs.readFileSync(path.join(web, 'timeline.json'))), at = new Uint16Array(END + 1);
for (let t = 0, k = 0; t <= END; t++) { while (k + 1 < tl.length && tl[k + 1][0] <= t / HZ) k++; at[t] = tl[k][1]; }
const res = new Resources(async n => new Uint8Array(fs.readFileSync(path.join(web, 'assets', String(n).padStart(2, '0') + '.dec'))));
const load = async dir => { const p = []; for (const s of SCRIPT) p.push((await import(pathToFileURL(path.join(dir, `parts/${s.part}.js`)).href))[s.x || 'default']); await res.preload(p.flatMap(x => x.resources || [])); return p; };
const make = parts => new Run({ vga: new Vga(), res: res.get, parts, pos: t => at[t], swap: 0 });
const px = new Uint32Array(64000), sum = r => { r.vga.toRGBA(px); let h = 0x811c9dc5; for (let i = 0; i < 64000; i++) h = Math.imul(h ^ px[i], 0x01000193) ^ (h >>> 15); return h >>> 0; };
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const parts = await load(web), played = new Uint32Array(END + 1), found = [], frames = [];
{ const r = make(other ? await load(path.resolve(other)) : parts); r.onStart = (i, t) => { found[i] = t; };
  for (let t = 1; t <= END; t++) { const was = r.done; r.step(); played[t] = sum(r); if (r.done && !was) frames[r.i] = r.f; } }
ok(PARTS.every(([s, n], i) => s === found[i] && (frames[i] ?? Infinity) === n), `the ${PARTS.length} parts start and end at run.js's ticks`);
{ const hop = DRAWN + 8, begins = args.includes('--all') ? hop : 3; let bad = 0, n = 0, first = '';
  for (let b = 0; b < begins; b++) { const r = make(parts); for (let t = 1 + Math.floor(b * hop / begins); t <= END; t += hop) { r.goTo(t); n++; if (sum(r) !== played[t]) { bad++; first ||= `, first at tick ${t} (${SCRIPT[r.i].part})`; } } }
  ok(!bad, `${n - bad} of ${n} pictures after ${hop - DRAWN} frames left out are the played ones${first}`); }
{ let seed = 7; const rnd = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor(seed / 2 ** 32 * n); };
  const r = make(parts); let bad = 0, turned = 0, n = 0, worst = 0, where = '', first = '';
  for (let j = 0; j < 240; j++) {
    let t = 1 + rnd(END - 20), ms = 0;
    if (j % 3 === 0) for (let k = 1 + rnd(3); k > 0; k--) { for (let s = 1 + rnd(6); s > 0; s--) r.goTo(t, performance.now() + 5); t = 1 + rnd(END - 20); turned++; }
    const a = performance.now(); while (!r.goTo(t, performance.now() + 5)); ms = performance.now() - a;
    if (ms > worst) { worst = ms; where = `${(t / HZ).toFixed(1)} s, ${SCRIPT[r.i].part}`; }
    for (let k = 0; k <= (j % 3 === 1 ? 20 : 0); k++) { if (k) r.step(); n++; if (sum(r) !== played[t + k]) { bad++; first ||= `, first at tick ${t} + ${k} (${SCRIPT[r.i].part})`; } }
  }
  ok(!bad, `240 random jumps, ${turned} more given up on the way: ${n - bad} of ${n} pictures are the played ones${first}; slowest ${worst.toFixed(0)} ms (${where})`); }
process.exit(fails ? 1 : 0);
