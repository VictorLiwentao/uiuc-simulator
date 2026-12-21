// Pixel comparison: the same fixed camera views from two builds, compared pixel for pixel. For changes that must not
// change the picture (draw-call batching, matrix and culling work, shader or material reshuffles): before vs after must
// match exactly, and two runs of one build must match too (otherwise the views are not deterministic and prove nothing).
//
//   node tools/pixel-compare.mjs <dirA> <dirB>       serve both folders and compare every view. Compare sources ('.'
//                                                    and e.g. a git archive of the older commit), not two builds: a
//                                                    minified build renames its functions, which changes the random
//                                                    stream each place in the code gets (below), so things placed at
//                                                    random (people indoors, scattered details) differ
//   node tools/pixel-compare.mjs <dirA>              shoot one build twice: the determinism check
//   node tools/pixel-compare.mjs <dirA> --toggle     one build, one page: each view drawn again with the render-work
//                                                    savings switched off (sim.cpuSkips(false): src/matrices.js,
//                                                    src/shadowkinds.js) and compared with the shot taken with them on
//                                                    (pixels unstable with them on or among the off drawings left out)
//   --q low,high      qualities (default both)       --views green-st,night-quad   only these views
//   --out <dir>       where the pictures go (default: a temporary folder); on a difference A, B and a diff map are kept
//   --size 1100x700   viewport                         --list   print the views and exit
//
// How the pictures are made deterministic: ?snap builds every landmark before the title and waits for the photo
// textures; Math.random is seeded before any game code runs (a stream for each place in the code that asks, so loads
// finishing in a different order can't shuffle the numbers) and seeded again before each view; once loaded,
// performance.now stops following the wall clock and moves only with the frames the tool steps (fixed 1/30 s); the
// clock of the day is held at each view's hour; multiplayer is off and the weather clear. Each view is stepped twice,
// waiting for downloads in between. Things that move by themselves (people, traffic, squirrels, the player) are hidden:
// their state depends on the order downloads finish (see shootView). The static world, lights, shadows, sky, fog,
// night windows, interiors and post-processing are all in. Pixels the GPU itself draws differently from one drawing of
// an unchanged frame to the next (coplanar surfaces tying in the depth test) are found by drawing each frame a dozen
// times more, and left out of the comparison; the report gives their number. Known noise left between two runs of the
// same build (Apple M1 Pro, Chrome, ANGLE Metal): on High, 1-2 levels on up to ~0.06% of pixels at silhouette edges;
// on Low, in some runs, up to ~0.35% of pixels by up to 9 levels in long thin strips (along a path edge on a lawn,
// along the foot of shop fronts), cause not found. Comparing two builds, read a difference against a determinism run
// of each. --toggle compares within one page and has neither.
// Exit code: 0 all identical, 1 any view differs, 2 the tool could not run.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

// x, z in metres (east, south of the Alma Mater); h: eye height above the ground under it (or absolute y with abs);
// look: the point looked at (its y above the ground there); hour: clock of the day
export const VIEWS = [
  { name: 'green-st', eye: [-150, 1.8, -322], look: [-420, 3, -326], hour: 14 },            // Green Street at Sixth, looking west
  { name: 'main-quad', eye: [0, 7, -165], look: [0, 4, 110], hour: 14 },                     // from the Union steps to Foellinger
  { name: 'stadium', eye: [-1010, 85, 905], look: [-749, 8, 901], hour: 14 },                // Memorial Stadium from the west
  { name: 'downtown', eye: [-1250, 26, -1040], look: [-1460, 4, -1260], hour: 14 },          // downtown Champaign
  { name: 'research-park', eye: [-930, 70, 1700], look: [-1220, 0, 2020], hour: 14 },        // Research Park
  { name: 'campustown', eye: [-560, 38, -245], look: [-705, 14, -335], hour: 14 },          // Campustown towers at Fourth
  { name: 'aerial', eye: [420, 360, 650], look: [-220, 0, -220], hour: 14 },                 // the whole campus from high up
  { name: 'night-quad', eye: [0, 1.8, -125], look: [0, 5, 20], hour: 21.5 },                 // the Quad at night: lit windows, lamps
  { name: 'interior', inside: 'illini-union', hour: 14 },                                    // inside the Illini Union
];

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['--list', '--toggle'].includes(argv[i - 1])));
const QS = opt('--q', 'low,high').split(',');
const ONLY = opt('--views', '') ? opt('--views', '').split(',') : null;
const [W, H] = opt('--size', '1100x700').split('x').map(Number);
const TOGGLE = argv.includes('--toggle');
const OUT = opt('--out', fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-compare-')));
if (argv.includes('--list')) { for (const v of VIEWS) console.log(v.name, JSON.stringify(v)); process.exit(0); }
if (!positional.length) { console.error('usage: node tools/pixel-compare.mjs <dirA> [dirB | --toggle] [--q low,high] [--views a,b] [--out dir]'); process.exit(2); }
const dirA = positional[0], dirB = positional[1] || positional[0];
const views = VIEWS.filter(v => !ONLY || ONLY.includes(v.name));
fs.mkdirSync(OUT, { recursive: true });

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

// runs before any page script: a seeded Math.random, a clock the tool moves, no multiplayer
const PRELUDE = () => {
  // Math.random: one seeded stream per place that asks (file and function), so pieces of the game loading side by side
  // can't take each other's numbers in a different order from run to run (the lawn's colour patches, the props...)
  let seed = 0x9e3779b9;
  const streams = new Map(), str = (k) => { let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return h; };
  const capture = (e, cs) => cs;
  const site = () => {
    const prep = Error.prepareStackTrace, lim = Error.stackTraceLimit;
    Error.prepareStackTrace = capture; Error.stackTraceLimit = 5;
    const cs = new Error().stack; Error.prepareStackTrace = prep; Error.stackTraceLimit = lim;
    if (!Array.isArray(cs) || cs.length < 3) return '?';
    const file = String(cs[2].getFileName() || '').replace(/^.*\//, '').replace(/[?#].*$/, '').replace(/-[A-Z0-9]{8}\.js$/, '.js');   // (no build hash)
    for (let i = 2; i < cs.length; i++) { const f = cs[i].getFunctionName(); if (f) return file + ':' + f + (i > 2 ? '<' + (i - 2) : ''); }
    return file + ':' + cs[2].getLineNumber();
  };
  Math.random = function () {
    const k = site(); let s = streams.get(k); if (s === undefined) s = str(k) ^ seed;
    s = (s + 0x6D2B79F5) | 0; streams.set(k, s);
    let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__seed = (v) => { seed = v | 0; streams.clear(); };
  const now = performance.now.bind(performance);
  window.__vt = null;   // set once loaded: performance.now() returns it, and the tool advances it frame by frame
  performance.now = () => (window.__vt === null ? now() : window.__vt);
  try { localStorage.setItem('uiuc.mp', '0'); } catch (e) { /* storage off */ }
  // downloads and image decodes under way (people, interiors), so a view can wait until they have all landed
  window.__busy = 0; window.__quietSince = 0;
  const track = (f) => function () { window.__busy++; const done = () => { window.__busy--; window.__quietSince = now(); }; const p = f.apply(this, arguments); p.then(done, done); return p; };
  window.fetch = track(window.fetch); window.createImageBitmap = track(window.createImageBitmap);
};

// in the page: one view, stepped to a settled state, read back as RGBA (bottom row first)
async function shootView(v, toggle) {
  const g = window.game, sim = window.sim, T = g.THREE;
  const ground = (x, z) => (g.terrain && g.terrain.k ? g.terrain.warp(x, z) : 0);
  const step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { window.__vt += dt * 1000; sim.step(1, dt); } };
  // until nothing has been downloading or decoding for 400 ms (people met on the way load their bodies)
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const settle = async () => { const t0 = Date.now(); await sleep(100); while (Date.now() - t0 < 30000 && window.__busy > 0) await sleep(50); await sleep(400); };
  window.__seed(12345);
  g.env.hold = true; g.env.real = false; g.env.setHour(v.hour);
  if (v.inside) {
    await g.interiors.ready;
    window.__seed(4242);
    await g.interiors.enter(v.inside);
    const P = g.player, f = P.facing, fx = Math.sin(f), fz = -Math.cos(f);
    const e = new T.Vector3(P.pos.x - fx * 0.6, P.pos.y + 1.65, P.pos.z - fz * 0.6);
    g.state = 'free'; g.camera.position.copy(e); g.camera.lookAt(e.x + fx * 6, e.y - 0.4, e.z + fz * 6);
  } else {
    const [x, h, z] = v.eye, [tx, th, tz] = v.look;
    sim.cam(x, ground(x, z) + h, z, tx, ground(tx, tz) + th, tz);
  }
  // the default near plane (the rig moves it out with the room round the camera, and keeps a value within 3% of the
  // last: so it depends on where the camera was before, and with it the depth buffer's precision)
  g.camera.fov = 55; if (g.rig && g.rig.near0) g.camera.near = g.rig.near0; g.camera.updateProjectionMatrix();
  // What moves by itself is left out of the pictures: the walking crowd and traffic, squirrels, people standing about,
  // the fun markers and the player. Which walker wears which body, and so what the shared random numbers go to next,
  // depends on the order downloads finish, which differs from run to run. (Moving things are checked by the matrix
  // audit instead: src/matrices.js.) Everything else that animates (water, flags, lamps, the sky) stays in.
  const MOVER = /^(crowd-|traffic|walker-|squirrel|npc$|fun-|cannon|player$)/;
  const tk = g.activities && g.activities.traffic && g.activities.traffic.kinds, own = new Set();
  if (tk) for (const k of Object.values(tk)) { if (k.m) own.add(k.m); if (k.batch && k.batch.bm) own.add(k.batch.bm); }
  const hide = (c) => { if (c.__off) return; c.__off = 1; Object.defineProperty(c, 'visible', { get: () => false, set() {} }); };
  const movers = () => { for (const c of g.scene.children) if (MOVER.test(c.name) || own.has(c) || c === g.player.obj) hide(c); };
  // twice from the same seed: the first run meets whatever is about and loads it, the second is the picture
  movers(); window.__seed(777); step(45); await settle();
  movers(); window.__seed(778); step(45); await settle();
  movers();
  // the shadow maps drawn in this very frame: Low draws them every 3rd frame (quality.js shadowEvery), counting the
  // frames the page drew by itself while the tool waited, so otherwise they could be one or two frames old, or not
  g.renderer.shadowMap.needsUpdate = true;
  g.renderer.info.autoReset = false; g.renderer.info.reset(); step(1, 1 / 60); g.renderer.info.autoReset = true;
  const calls = g.renderer.info.render.calls;   // (the frame's draw calls, shadow maps and post-processing included)
  const gl = g.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // The same frame drawn again, unchanged, a dozen times: pixels where two surfaces lie in the same plane (the depth test
  // ties) can come out differently from one drawing to the next on the GPU, with nothing in the scene changing. Those
  // are marked unstable, and the comparison leaves them out (and says how many there were).
  const again = new Uint8Array(px.length), unstable = new Uint8Array(w * h);
  for (let k = 0; k < 12; k++) {
    g.renderer.shadowMap.needsUpdate = k % 2 === 1;   // (every other time with the shadow maps drawn again too)
    g.post.render(0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, again);
    for (let i = 0, j = 0; j < unstable.length; i += 4, j++) if (again[i] !== px[i] || again[i + 1] !== px[i + 1] || again[i + 2] !== px[i + 2]) unstable[j] = 1;
  }
  // --toggle: the same frame drawn six times with the savings off, each followed by one with them on again. A pixel the
  // off drawings do not agree on among themselves is unstable too (as above); the first off drawing is the one compared.
  let alt = null;
  if (toggle) {
    alt = new Uint8Array(px.length);
    const mark = (a, b) => { for (let i = 0, j = 0; j < unstable.length; i += 4, j++) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) unstable[j] = 1; };
    for (let k = 0; k < 6; k++) {
      sim.cpuSkips(false);
      g.renderer.shadowMap.needsUpdate = true; g.post.render(0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, k ? again : alt);
      if (k) mark(again, alt);
      sim.cpuSkips(true);
      g.renderer.shadowMap.needsUpdate = true; g.post.render(0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, again); mark(again, px);
    }
  }
  if (v.inside) await g.interiors.exit({ instant: true });
  // base64 in slices (a whole frame at once overflows String.fromCharCode)
  const b64 = (a) => { let bin = ''; for (let i = 0; i < a.length; i += 0x8000) bin += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(bin); };
  return { w, h, b64: b64(px), unstable: b64(unstable), calls, alt: alt && b64(alt) };
}

async function shoot(dir, q, tag) {
  const port = await freePort();
  const srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), dir], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
    args: ['--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${W},${H}`], protocolTimeout: 1800000 });
  const errors = [], shots = {};
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    // tests never reach the real stats server or Cloudflare's analytics
    await page.setRequestInterception(true);
    page.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_FAILED|net::/.test(m.text())) errors.push(m.text().slice(0, 300)); });
    await page.evaluateOnNewDocument(PRELUDE);
    await page.goto(`http://localhost:${port}/?debug&snap&q=${q}&wx=clear&t=14`, { waitUntil: 'load', timeout: 0 });
    await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 1800000, polling: 500 });
    const err = await page.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; });
    if (err) throw new Error('loading error: ' + err);
    // let late loads (people, interiors' textures) land, then stop the clock
    await new Promise(r => setTimeout(r, 4000));
    await page.evaluate(() => { window.__vt = 1e6; });
    for (const v of views) {
      const r = await page.evaluate(shootView, v, TOGGLE);
      const raw = Buffer.from(r.b64, 'base64');
      shots[v.name] = { w: r.w, h: r.h, px: raw, unstable: Buffer.from(r.unstable, 'base64'), calls: r.calls, alt: r.alt && Buffer.from(r.alt, 'base64') };
      if (r.alt) fs.writeFileSync(path.join(OUT, `${q}-${v.name}-off.png`), png(r.w, r.h, shots[v.name].alt));
      fs.writeFileSync(path.join(OUT, `${q}-${v.name}-${tag}.png`), png(r.w, r.h, raw));
    }
  } finally { await browser.close(); srv.kill(); }
  return { shots, errors };
}

// a PNG from bottom-up RGBA rows (alpha dropped: the canvas is opaque)
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const src = (h - 1 - y) * w * 4, dst = y * (w * 3 + 1);
    for (let x = 0; x < w; x++) { raw[dst + 1 + x * 3] = rgba[src + x * 4]; raw[dst + 2 + x * 3] = rgba[src + x * 4 + 1]; raw[dst + 3 + x * 3] = rgba[src + x * 4 + 2]; }
  }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// pixels unstable in either run (see shootView) are counted apart: u of them, uDiff differing
function compare(a, b) {
  if (a.w !== b.w || a.h !== b.h) return { size: true };
  let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, u = 0, uDiff = 0;
  const map = Buffer.alloc(a.px.length);
  for (let i = 0; i < a.px.length; i += 4) {
    const d = Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2]));
    const g = a.px[i] * 0.3 + a.px[i + 1] * 0.59 + a.px[i + 2] * 0.11;
    map[i] = map[i + 1] = map[i + 2] = g * 0.35; map[i + 3] = 255;
    if (a.unstable[i / 4] || b.unstable[i / 4]) { u++; if (d) uDiff++; map[i + 2] = 160; continue; }
    if (!d) continue;
    n++; if (d > max) max = d;
    const p = i / 4, x = p % a.w, y = a.h - 1 - Math.floor(p / a.w);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    map[i] = 255; map[i + 1] = Math.min(255, d * 8); map[i + 2] = 0;
  }
  return { n, max, box: n ? [x0, y0, x1, y1] : null, map, u, uDiff };
}

let differ = 0;
try {
  for (const q of QS) {
    const A = await shoot(dirA, q, 'A');
    // --toggle: B is each view's own second drawing with the savings off (the calls are the same frame's)
    const B = TOGGLE ? { errors: [], shots: Object.fromEntries(Object.entries(A.shots).map(([k, a]) => [k, { ...a, px: a.alt }])) } : await shoot(dirB, q, 'B');
    for (const e of [...A.errors.map(e => 'A: ' + e), ...B.errors.map(e => 'B: ' + e)]) console.log(`  [${q}] page error ${e}`);
    for (const v of views) {
      const a = A.shots[v.name], b = B.shots[v.name], r = compare(a, b);
      const calls = `draw calls ${a.calls} -> ${b.calls}`, un = r.u ? `; ${r.u} unstable pixels left out, ${r.uDiff} of them differ` : '';
      if (r.size) { differ++; console.log(`${q.padEnd(5)} ${v.name.padEnd(14)} DIFFERENT SIZE`); continue; }
      if (!r.n) { console.log(`${q.padEnd(5)} ${v.name.padEnd(14)} identical  (${calls}${un})`); fs.rmSync(path.join(OUT, `${q}-${v.name}-${TOGGLE ? 'off' : 'B'}.png`), { force: true }); continue; }
      differ++;
      fs.writeFileSync(path.join(OUT, `${q}-${v.name}-diff.png`), png(a.w, a.h, r.map));
      console.log(`${q.padEnd(5)} ${v.name.padEnd(14)} ${r.n} pixels differ (${(100 * r.n / (a.w * a.h)).toFixed(3)}%), max channel difference ${r.max}, within x ${r.box[0]}-${r.box[2]}, y ${r.box[1]}-${r.box[3]}  (${calls}${un})`);
    }
  }
} catch (e) { console.error('pixel compare could not finish:', e.message); process.exit(2); }
console.log(`pictures in ${OUT}`);
console.log(differ ? `${differ} view(s) differ` : 'all views identical');
process.exit(differ ? 1 : 0);
