// Holes check: finds the places where the first thing in sight is the back of a one-sided face. The game draws a face
// from its front only, so there you look through a wall that is not there: at the inside of the far walls, at a roof
// hanging in the air. Fails when a change adds any that are not in tools/holes-baseline.json. The holes already there
// are the baseline; fix some, look at the pictures, then --update to ratchet it down.
//
//   node tools/holes-check.mjs              check the built dist/ (npm run holes builds it first): about two minutes
//   --trace                                 serve the source with ?trace: every hole comes with the lines that drew it (slower)
//   --only <text>                           only around landmarks whose name contains <text> (no baseline update): under a minute
//   --update                                write what is there now as the new baseline
//   --baseline <file>                       compare with (or --update) another baseline, e.g. one made on an older commit
//   --pictures <dir>                        where the pictures of the new holes go (default: a new folder among the system's temporary files)
//   --all                                   list, and picture, the known ones too
//   --dir <dir>  --port <n>  --raw <file>   serve another build; another port; keep everything that was seen (JSON)
//
// It looks from some 35,000 places (tools/holes/scan.js): where people arrive, wherever one can walk near a landmark, on
// every roof, and from the air. It also lists the "walk-ins": spots inside a drawn building where nothing stops you
// (the blockers of game.collision leave out a corner that the drawing fills).
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ALONE } from './page-prelude.mjs';

const argv = process.argv.slice(2), has = (k) => argv.includes(k), opt = (k, d) => (has(k) ? argv[argv.indexOf(k) + 1] : d);
const TRACE = has('--trace'), UPDATE = has('--update'), ALL = has('--all'), ONLY = opt('--only', '').toLowerCase(), PORT = +opt('--port', 8198);
const BASE = opt('--baseline') ? path.resolve(opt('--baseline')) : new URL('./holes-baseline.json', import.meta.url);
const MIN = { px: 8, gap: 0.5, area: 0.3 };   // a hole: at least this many pixels of a 160 x 160 view, metres of air behind it, m2
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
if (UPDATE && ONLY) { console.error('--update needs the whole campus (drop --only)'); process.exit(2); }

const srv = spawn(process.execPath, ['tools/serve.mjs', String(PORT), opt('--dir', TRACE ? '.' : 'dist')], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 500));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 1800000,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--max-old-space-size=8192', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'],   // (nothing leaves this machine)
});
let raw = null, holes = [], fresh = [], walk = [], newWalk = [], base = { holes: [], walkins: [] }, errors = [], shots = null;
const done = async () => { await browser.close().catch(() => {}); srv.kill(); };
try {
  const page = await browser.newPage(); await page.setViewport({ width: 1200, height: 750 });
  page.on('pageerror', e => errors.push(e.message));
  await page.evaluateOnNewDocument(ALONE);
  // (snap: everything is built before the title; nopool, noweld, keepcpu: every piece keeps its own shape in memory)
  await page.goto(`http://localhost:${PORT}/?debug&snap&nopool&noweld&keepcpu&wx=clear&q=high&t=13${TRACE ? '&trace' : ''}`, { waitUntil: 'load', timeout: 0 });
  await page.waitForFunction('window.__ready === true', { timeout: 1800000, polling: 500 });
  await page.addScriptTag({ content: fs.readFileSync(new URL('./holes/scan.js', import.meta.url), 'utf8') });
  console.log(`loaded in ${secs()}`);
  const init = await page.evaluate(() => __holes.init());
  const N = await page.evaluate((o) => { __holes.bake(); window.__vs = __holes.points(o); return __vs.length; }, { only: ONLY, box: opt('--box') ? opt('--box').split(',').map(Number) : null });
  if (!N) throw new Error(`no landmark's name contains "${ONLY}"`);
  for (let i = 0; i < N; i += 4096) await page.evaluate((i) => __holes.run(__vs.slice(i, i + 4096)), i);
  raw = await page.evaluate(() => __holes.out());
  console.log(`${(init.triangles / 1e6).toFixed(1)} M triangles looked at from ${Math.round(N / 4).toLocaleString('en')} places (${secs()})`);
  if (opt('--raw')) fs.writeFileSync(opt('--raw'), JSON.stringify(raw));
  holes = gather(raw).filter(h => !ONLY || h.mod.toLowerCase().includes(ONLY));
  walk = raw.leaks.filter(l => !ONLY || l.mod.toLowerCase().includes(ONLY));
  if (!UPDATE) {
    if (fs.existsSync(BASE)) base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
    // a hole is known when the baseline's holes of the same landmark that touch it add up to at least two thirds of it
    const PAD = 0.6, by = new Map(); for (const b of base.holes) { let a = by.get(b[0]); if (!a) by.set(b[0], a = []); a.push(b); }
    for (const h of holes) {
      h.had = (by.get(h.mod) || []).filter(b => [0, 1, 2].every(w => h.lo[w] - PAD <= b[4 + w] && b[1 + w] - PAD <= h.hi[w])).reduce((s, b) => s + b[7], 0);
      if (h.area > h.had * 1.5 + 0.5) fresh.push(h);
    }
    newWalk = walk.filter(l => !base.walkins.some(b => Math.hypot(b[1] - l.x, b[2] - l.z) < 6 && l.area < b[3] * 1.5 + 4));
    const show = (ALL ? holes : fresh).slice(0, +opt('--max', 60));
    if (show.length) {
      shots = path.resolve(opt('--pictures') || fs.mkdtempSync(path.join(os.tmpdir(), 'holes-'))); fs.mkdirSync(shots, { recursive: true });
      for (let i = 0; i < show.length; i++) {
        const h = show[i], v = h.from, r = await page.evaluate((q) => __holes.picture(q), { x: v[1], y: v[2], z: v[3], to: h.at }).catch(() => null);
        if (r) { h.pic = path.join(shots, String(i + 1).padStart(3, '0') + '-' + h.mod.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) + '.jpg'); fs.writeFileSync(h.pic, Buffer.from(r.jpg.split(',')[1], 'base64')); }
      }
    }
  }
} catch (e) { errors.push(String(e && e.message || e)); }
await done();
if (errors.length || !raw) { console.error('holes check could not finish:\n  ' + errors.slice(0, 5).join('\n  ')); process.exit(2); }

// The cells that were seen from behind (2.5 m each), joined into holes: cells of one landmark that touch. The worst come
// first: a hole counts by how much of a view it fills, over all the views that see it, most from where people arrive
// and from the ground.
function gather({ cells, meshes, views }) {
  const W = { arrival: 12, ground: 3, roof: 1, air: 1 }, C = 2.5, near = new Map(), up = new Map(), keep = [];
  cells.forEach((c, i) => { if (c.bn < MIN.px || c.gap < MIN.gap) return; c.i = i; keep.push(c); up.set(i, i); c.p = c.lo.map((v, w) => Math.floor((v + c.hi[w]) / 2 / C)); const k = meshes[c.m].mod + '|' + c.p; let a = near.get(k); if (!a) near.set(k, a = []); a.push(i); });
  const root = (i) => { while (up.get(i) !== i) { up.set(i, up.get(up.get(i))); i = up.get(i); } return i; };
  for (const c of keep) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) for (const j of near.get(meshes[c.m].mod + '|' + [c.p[0] + a, c.p[1] + b, c.p[2] + d]) || []) { const x = root(c.i), y = root(j); if (x !== y) up.set(x, y); }
  const out = new Map();
  for (const c of keep) {
    const r = root(c.i); let h = out.get(r); if (!h) out.set(r, h = { mod: meshes[c.m].mod, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], area: 0, score: 0, what: new Map(), src: new Map(), spots: new Set(), arr: new Set(), big: null, best: 0, from: null, at: null });
    for (let w = 0; w < 3; w++) { h.lo[w] = Math.min(h.lo[w], c.lo[w]); h.hi[w] = Math.max(h.hi[w], c.hi[w]); }
    h.area += c.area; c.r = r; const k = [meshes[c.m].mesh, meshes[c.m].mat, c.col].filter(Boolean).join(' '); h.what.set(k, (h.what.get(k) || 0) + c.area); for (const s of c.src || []) h.src.set(s, (h.src.get(s) || 0) + c.area);
  }
  for (const v of views) {
    const per = new Map(), s = v[7];
    for (let i = 0; i < s.length; i += 2) { const c = cells[s[i]]; if (c.r === undefined) continue; let q = per.get(c.r); if (!q) per.set(c.r, q = [0, 0, null]); q[0] += s[i + 1]; if (s[i + 1] > q[1]) { q[1] = s[i + 1]; q[2] = c; } }
    for (const [r, [n, , c]] of per) {
      const h = out.get(r), w = W[v[0]] || 1; h.score += Math.min(n, 1500) / 1500 * w; if (n >= MIN.px) { h.spots.add(v[1] + ',' + v[3] + ',' + v[2]); if (v[0] === 'arrival') h.arr.add(v[8]); }
      if (Math.min(n, 1500) * w > h.best) { h.best = Math.min(n, 1500) * w; h.from = v; h.at = c.lo.map((q, k) => (q + c.hi[k]) / 2); }
    }
  }
  return [...out.values()].filter(h => h.area >= MIN.area && h.from).sort((a, b) => b.score - a.score);
}

const r1 = (v) => Math.round(v * 10) / 10;
if (UPDATE) {
  const items = holes.map(h => [h.mod, ...h.lo.map(r1), ...h.hi.map(r1), r1(h.area)]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[3] - b[3] || a[2] - b[2]));
  const w = walk.map(l => [l.mod, r1(l.x), r1(l.z), r1(l.area)]).sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  fs.writeFileSync(BASE, `{"about":"tools/holes-check.mjs: what was there when it was last updated. holes: [landmark, x0, y0, z0, x1, y1, z1 (y above the ground), m2]; walkins: [landmark, x, z, m2]",\n"holes":[\n${items.map(i => JSON.stringify(i)).join(',\n')}],\n"walkins":[\n${w.map(i => JSON.stringify(i)).join(',\n')}]}\n`);
  console.log(`baseline written: ${items.length} holes, ${w.length} walk-ins (${secs()})`); process.exit(0);
}
const scope = (a) => (ONLY ? a.filter(b => b[0].toLowerCase().includes(ONLY)) : a), m2 = holes.reduce((s, h) => s + h.area, 0);
console.log(`${holes.length} holes, ${Math.round(m2).toLocaleString('en')} m2 (baseline ${scope(base.holes).length}${ONLY ? ' in scope' : ''}), ${fresh.length} new or grown; ${walk.length} walk-ins (baseline ${scope(base.walkins).length}), ${newWalk.length} new (${secs()})`);
for (const h of ALL ? holes : fresh.slice(0, 60)) {
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(q => q[0]), v = h.from;
  console.log(`\n  ${h.mod}  at (${h.at.map(r1).join(', ')})  ${top(h.what, 2).join(' / ')}  ${r1(h.area)} m2${h.had ? ` (was ${r1(h.had)} m2)` : ''}`);
  console.log(`    seen from ${h.spots.size} place${h.spots.size > 1 ? 's' : ''}, best from (${r1(v[1])}, ${r1(v[2])} up, ${r1(v[3])})${h.arr.size ? '; from the arrival spot of ' + [...h.arr].slice(0, 3).join(', ') : ''}`);
  for (const s of top(h.src, 3)) console.log('    ' + s);
  if (h.pic) console.log('    ' + h.pic);
}
if (!ALL && fresh.length > 60) console.log(`\n  ... and ${fresh.length - 60} more`);
for (const l of ALL ? walk : newWalk) console.log(`\n  ${l.mod}  walk-in at (${r1(l.x)}, ${r1(l.z)}), ${Math.round(l.area)} m2: nothing stops you there`);
if (!fresh.length && !newWalk.length) {
  if (!ONLY && base.holes.length - holes.length >= 10) console.log(`${base.holes.length - holes.length} fewer than the baseline: run with --update to lock that in`);
  process.exit(0);
}
console.log('\nGive the missing side its own face (the kits have bq, cope, upstand...), or if it is meant to be so run with --update.');
process.exit(1);
