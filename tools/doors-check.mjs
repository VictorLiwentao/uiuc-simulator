// Doors check: looks at every entrance on campus the way someone walking up to it does, and fails when a change breaks
// one that is not in tools/doors-baseline.json. The entrances are the ones the game knows: every door a player can open
// (hand-built interiors, halls with their mats, homes, shops) and the arrival spots of src/spawns.js. It finds
//   a  something crossing the opening between 0.1 and 2.0 m above its floor (a band, a sill, a bar, a post, a tree)
//   b  a mat, a step or a prompt at a wall with no door in it (a shop: nothing but one wall along its whole front)
//   c  a door that hangs above its step, or stands sunk behind it
//   d  open leaves on both sides of a closed wall
//   e  a bare pane of glass from the floor up, with no leaf and no handle
//   f  an arrival spot that has no door in view
//   g  a door nobody can walk up to: the game switches a hall's or a home's door off when solid ground is right outside it
//
//   node tools/doors-check.mjs              the built dist/ (npm run build first); under a minute
//   node tools/doors-check.mjs --src        the source with ?trace: also says which lines drew what is in the way (slow)
//   node tools/doors-check.mjs --update     write what is there now as the new baseline
//   --only <text>                           only entrances whose name, key or map id contains <text>
//   --at "x,z,nx,nz;..."                    look at these spots too (world metres, outward normal), to try a place for a door
//   --save <file>                           every entrance with what was measured, as JSON
//
// tools/doors/gather.js collects the triangles round each door in the page, tools/doors/judge.js looks at them (no
// pictures are drawn: 5 cm rasters of the front view and the plan, some 2 ms a door).
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import { ALONE } from './page-prelude.mjs';

const argv = process.argv.slice(2), opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : '');
const SRC = argv.includes('--src'), UPDATE = argv.includes('--update'), ONLY = opt('--only').toLowerCase();
const AT = opt('--at').split(';').filter(Boolean).map((s, i) => { const [x, z, nx, nz] = s.split(',').map(Number); return { name: `spot ${i} (${s})`, x, z, nx, nz }; });
const BASE = new URL('./doors-baseline.json', import.meta.url);
const PORT = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';

const srv = spawn(process.execPath, ['tools/serve.mjs', String(PORT), SRC ? '.' : 'dist'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 500));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--max-old-space-size=8192'], protocolTimeout: 1800000,
});
let R = null; const errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 400 });
  page.on('pageerror', e => errors.push(e.message));
  await page.evaluateOnNewDocument(ALONE);
  await page.setRequestInterception(true);   // (a test is no visit: nothing reaches the counters)
  page.on('request', r => (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]|^(data|blob):/.test(r.url()) ? r.continue() : r.abort('blockedbyclient')));
  await page.goto(`http://localhost:${PORT}/?debug&snap&allnow&keepcpu&nopool&noweld&nopack&wx=clear&q=high&t=13${SRC ? '&trace' : ''}`, { waitUntil: 'load', timeout: 0 });
  await page.waitForFunction('window.__ready === true', { timeout: 1800000, polling: 300 });
  console.log(`loaded in ${secs()}`);
  for (const f of ['gather', 'judge']) await page.addScriptTag({ content: fs.readFileSync(new URL(`./doors/${f}.js`, import.meta.url), 'utf8') });
  R = await page.evaluate(async (only, extra) => {
    game.hud.startPlay(); await game.interiors.ready; sim.step(2); if (!game.interiors._settled) game.interiors.settleDoors();
    await new Promise(r => setTimeout(r, 1500));   // (the lawn signs are built again a moment after the doors have settled)
    const G = await __doorGather({ only, extra }), out = [];
    for (const d of G.doors) { const j = __doorJudge(d, G.meshes); d.t = null; const g = __doorReach(d); if (g) j.faults.push({ code: 'g', text: g }); out.push({ key: d.key, kind: d.kind, name: d.name, osm: d.osm, own: d.own, x: d.x, z: d.z, nx: d.nx, nz: d.nz, D: j.D, f: j.f, faults: j.faults.map(q => ({ ...q, src: q.src >= 0 && globalThis.__srcTab ? __srcTab[q.src] : '' })) }); }
    return { doors: out, places: only || extra.length ? [] : __doorArrivals(G.doors) };
  }, ONLY, AT);
} catch (e) { errors.push(e.message); }
await browser.close(); srv.kill();
if (errors.length || !R) { console.error('doors check could not finish:\n  ' + errors.slice(0, 5).join('\n  ')); process.exit(2); }

// one row per finding, known by the entrance and the letter: [entrance, letters, name]. (Keys number the buildings of the
// map data, so an entrance is known by its map id and its kind.)
const id = (d) => d.kind + ':' + (d.osm || '') + (d.kind === 'shop' ? ':' + d.name : d.kind === 'hero' ? ':' + d.key : '');
const rows = [...R.doors.filter(d => d.faults.length).map(d => ({ id: id(d), code: [...new Set(d.faults.map(q => q.code))].sort().join(''), name: d.name, at: `${d.x.toFixed(1)}, ${d.z.toFixed(1)}`, d })),
  ...R.places.map(p => ({ id: 'arrival:' + p.name, code: 'f', name: p.name, at: `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`, d: { faults: [{ code: 'f', text: p.text }] } }))];
if (opt('--save')) fs.writeFileSync(opt('--save'), JSON.stringify(R));
const count = (l) => { const c = {}; for (const r of l) c[r.d.kind || 'arrival'] = (c[r.d.kind || 'arrival'] || 0) + 1; return Object.entries(c).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'; };
if (UPDATE) {
  if (ONLY || AT.length) { console.error('--update needs the whole campus (drop --only and --at)'); process.exit(2); }
  let old = {}; try { old = Object.fromEntries(JSON.parse(fs.readFileSync(BASE, 'utf8')).items.map(q => [q[0], q[3]])); } catch { /* the first one */ }
  const items = rows.map(r => { const q = [r.id, r.code, r.name]; if (old[r.id]) q.push(old[r.id]); return q; }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  fs.writeFileSync(BASE, `{"about":"tools/doors-check.mjs: entrances with something odd about them that were looked at and accepted (entrance, what, name, why)","items":[${items.map(q => JSON.stringify(q)).join(',\n')}]}\n`);
  console.log(`baseline written: ${rows.length} of ${R.doors.length} entrances (${secs()})`); process.exit(0);
}
let known = new Map(); try { known = new Map(JSON.parse(fs.readFileSync(BASE, 'utf8')).items.map(q => [q[0], q[1]])); } catch { console.log('(no baseline yet)'); }
const fresh = rows.filter(r => [...r.code].some(c => !(known.get(r.id) || '').includes(c)));
for (const r of ONLY || AT.length ? rows : fresh) { console.log(`\n${r.name} (${r.id}) at ${r.at}`); for (const q of r.d.faults) console.log(`  ${q.code}  ${q.text}${q.src ? '\n       ' + q.src : ''}`); }
console.log(`\n${R.doors.length} entrances looked at, ${rows.length} with something odd (${count(rows)}), ${fresh.length} not in the baseline (${secs()})`);
process.exit(fresh.length ? 1 : 0);
