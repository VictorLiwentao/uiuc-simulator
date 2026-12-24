// Flicker check: finds pairs of overlapping faces under 5.5 mm apart (layers are meant to be 6 mm or more apart: 4 mm
// z-fights from ~75-115 m away; see src/layers.js) and fails when a change adds any that are not in tools/flicker-baseline.json. The overlaps already
// there are the baseline; fix some, look at the result, then --update to ratchet it down.
//
//   node tools/flicker-check.mjs            serve the source with ?trace: new overlaps come with the lines that drew them
//   node tools/flicker-check.mjs --dist     check the built dist/ instead (no source lines)
//   node tools/flicker-check.mjs --update   write what is there now as the new baseline
//   --all                                   list every new one, not only the largest forty
//   --only <text>                           only areas of landmarks whose name contains <text>, or one of several: 'a|b' (no baseline update)
//   --baseline <file>                       compare with (or --update) another baseline, e.g. one made on an older commit
//
// It loads the whole campus with everything kept in memory and walks it in 240 m tiles; allow 5-10 minutes.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import { ALONE, SETTLED } from './page-prelude.mjs';

const argv = process.argv.slice(2);
const DIST = argv.includes('--dist'), UPDATE = argv.includes('--update');
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].toLowerCase().split('|') : null, wanted = (name) => !ONLY || ONLY.some(t => name.toLowerCase().includes(t));
const SEP = 0.0055, MIN_AREA = 0.25, TILE = 240;
// any free port, so checks in two worktrees can run at the same time
const PORT = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const BASE = argv.includes('--baseline') ? new URL(argv[argv.indexOf('--baseline') + 1], 'file://' + process.cwd() + '/') : new URL('./flicker-baseline.json', import.meta.url);
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';

const srv = spawn(process.execPath, ['tools/serve.mjs', String(PORT), DIST ? 'dist' : '.'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 600));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=8192'], protocolTimeout: 1800000,
});
let found = [], errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 500 });
  page.on('pageerror', e => errors.push(e.message));
  await page.evaluateOnNewDocument(ALONE); await page.evaluateOnNewDocument(SETTLED);
  // (allnow: every landmark built before the title, as the scan needs them all; they otherwise stream in after it)
  const q = `debug&allnow&keepcpu&nopool&wx=clear&q=high&t=13${DIST ? '' : '&trace'}`;
  await page.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'load', timeout: 0 });
  await page.waitForFunction('window.__ready === true', { timeout: 1800000, polling: 1000 });
  await page.evaluate(() => game.hud.startPlay());
  await page.addScriptTag({ content: fs.readFileSync(new URL('./flicker/scan.js', import.meta.url), 'utf8') });
  console.log(`loaded in ${secs()}`);
  // the tiles every landmark covers
  const boxes = await page.evaluate(() => {
    const T = game.THREE, out = [];
    for (const l of game.landmarks.list) {
      if (!l.object) continue; const box = new T.Box3(); l.object.updateMatrixWorld(true);
      l.object.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      if (!box.isEmpty()) out.push({ name: l.meta.name, x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, y1: box.max.y });
    }
    return out;
  });
  const tiles = new Map();
  for (const B of boxes) {
    if (!wanted(B.name)) continue;
    for (let i = Math.floor(B.x0 / TILE); i <= Math.floor(B.x1 / TILE); i++) for (let j = Math.floor(B.z0 / TILE); j <= Math.floor(B.z1 / TILE); j++) {
      const k = i + ',' + j, t = tiles.get(k) || { i, j, y1: 0 }; t.y1 = Math.max(t.y1, B.y1); tiles.set(k, t);
    }
  }
  const list = [...tiles.values()].sort((a, b) => a.i - b.i || a.j - b.j), seen = new Set();
  let n = 0;
  for (const t of list) {
    const Z = { x0: t.i * TILE, x1: (t.i + 1) * TILE, z0: t.j * TILE, z1: (t.j + 1) * TILE, y0: -0.3, y1: t.y1 + 5, sep: SEP };
    const r = await page.evaluate((Z) => { sim.tp((Z.x0 + Z.x1) / 2, (Z.z0 + Z.z1) / 2, 0); sim.step(30); return window.__zscan(Z); }, Z).catch(e => ({ error: e.message }));
    n++;
    if (r.error) { errors.push(`tile ${t.i},${t.j}: ${r.error}`); continue; }
    for (const c of r.clusters) {
      if (c.area < MIN_AREA || c.sepMax >= SEP) continue;
      const k = c.bin + '|' + c.lo.map(v => Math.round(v * 2)).join(',') + '|' + c.hi.map(v => Math.round(v * 2)).join(',');
      if (seen.has(k)) continue; seen.add(k); found.push(c);
    }
    if (n % 20 === 0 || n === list.length) console.log(`${n}/${list.length} tiles, ${found.length} overlaps (${secs()})`);
  }
} catch (e) { errors.push(String(e)); }
await browser.close(); srv.kill();
if (errors.length) { console.error('flicker check could not finish:\n  ' + errors.slice(0, 5).join('\n  ')); process.exit(2); }

// compact form: [landmark, normal bin, x0, y0, z0, x1, y1, z1, area, sep]; a cluster is "known" when the baseline has
// clusters of the same landmark and facing whose boxes touch it and whose areas add up to at least two thirds of its own
const mod = (c) => (c.mods.find(m => m.startsWith('landmark:')) || c.mods[0] || '?').replace(/^landmark:/, '');
const rows = found.map(c => [mod(c), c.bin, ...c.lo, ...c.hi, c.area, c.sepMax, c]).filter(r => wanted(r[0]));
if (UPDATE) {
  if (ONLY) { console.error('--update needs the whole campus (drop --only)'); process.exit(2); }
  fs.writeFileSync(BASE, JSON.stringify({ about: 'tools/flicker-check.mjs: overlapping faces under 5.5 mm apart that were there when it was last updated', sep: SEP, minArea: MIN_AREA, items: rows.map(r => r.slice(0, 10)) }).replace(/\],\[/g, '],\n['));
  console.log(`baseline written: ${rows.length} overlaps (${secs()})`);
  process.exit(0);
}
const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')).items : [];
const byKey = new Map();
for (const b of base) { const k = b[0] + '|' + b[1]; let a = byKey.get(k); if (!a) byKey.set(k, a = []); a.push(b); }
const PAD = 0.5, touches = (a, b) => a[2] - PAD <= b[5] && b[2] - PAD <= a[5] && a[3] - PAD <= b[6] && b[3] - PAD <= a[6] && a[4] - PAD <= b[7] && b[4] - PAD <= a[7];
const fresh = [];
for (const r of rows) {
  const near = (byKey.get(r[0] + '|' + r[1]) || []).filter(b => touches(r, b));
  const had = near.reduce((s, b) => s + b[8], 0);
  if (r[8] > had * 1.5 + 0.5) fresh.push({ r, had });
}
const inScope = base.filter(b => wanted(b[0]));
console.log(`${rows.length} overlaps closer than ${SEP * 1000} mm (baseline ${inScope.length}${ONLY ? ' in scope' : ''}), ${fresh.length} new or grown (${secs()})`);
if (!fresh.length) {
  // parked cars and people move a few overlaps between runs; only a real drop is worth a new baseline
  if (inScope.length - rows.length >= 20 && !ONLY) console.log(`${inScope.length - rows.length} fewer than the baseline: run with --update to lock that in`);
  process.exit(0);
}
fresh.sort((a, b) => b.r[8] - a.r[8]);
const SHOW = argv.includes('--all') ? fresh.length : 40;
for (const { r, had } of fresh.slice(0, SHOW)) {
  const c = r[10], ctr = [0, 1, 2].map(w => ((c.lo[w] + c.hi[w]) / 2).toFixed(1)).join(', ');
  console.log(`\n  ${r[0]}  at (${ctr})  facing ${c.bin}  ${(c.sepMin * 1000).toFixed(1)}-${(c.sepMax * 1000).toFixed(1)} mm apart, ${c.area.toFixed(2)} m2${had ? ` (was ${had.toFixed(2)} m2)` : ''}  colours ${c.cols.slice(0, 2).join(' / ')}`);
  for (const s of c.srcs || []) console.log('    ' + s.replace('  ||  ', '\n    against '));
}
if (fresh.length > SHOW) console.log(`\n  ... and ${fresh.length - SHOW} more (--all lists them)`);
console.log(`\nMove one of each pair a layer apart (src/layers.js), or if this is on purpose run with --update.`);
process.exit(1);
