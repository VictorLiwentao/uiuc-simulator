// Start check: what stands between opening the page and walking, measured on the built page (npm run build first).
// Opens it as a first visit on a phone (390 x 844, touch, 3x), with the line and the processor slowed down the same way
// every time, waits for the title, taps PLAY and holds the walk key until the player has moved.
//
//   node tools/start-check.mjs                    the budget: what is downloaded and run before the title, in bytes and
//                                                 counts (they do not depend on how fast or busy this computer is)
//   node tools/start-check.mjs --update           write what is measured now as the new budget
//   node tools/start-check.mjs --time N           times too: N visits, medians of each step
//   ... --against DIR                             and the same for another build's dist/, visits taken in turn
//   --laptop    1440 x 900 on High, nothing slowed down     --profile FILE    a CPU profile of the last visit (.cpuprofile)
//   --cpu 6  --mbps 9  --rtt 165                  the slow phone (Chrome's own "Fast 4G"; a mid-range phone's processor
//                                                 is about a sixth of this Mac's); background threads are slowed down as
//                                                 much. The graphics card can't be: a real phone's is slower than here.
//   --shots DIR                                   pictures of the title and of the first step, last visit of each build
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ALONE } from './page-prelude.mjs';

const argv = process.argv.slice(2), has = (k) => argv.includes(k), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const LAPTOP = has('--laptop'), TIMED = ['--time', '--profile', '--shots', '--against', '--laptop'].some(has), RUNS = +opt('--time', 1), CPU = LAPTOP ? 1 : +opt('--cpu', 6), MBPS = LAPTOP ? 0 : +opt('--mbps', 9), RTT = +opt('--rtt', 165);
const DIRS = [path.resolve('dist'), ...(has('--against') ? [path.resolve(opt('--against'))] : [])];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// a server that answers as the live site's host does: text packed, everything kept for ten minutes
const packed = new Map();
const serve = (dir) => new Promise((res) => {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dir, p), type = TYPES[path.extname(f)];
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    const zip = /^(text|application)/.test(type || '');
    if (!packed.has(f)) packed.set(f, zip ? zlib.gzipSync(fs.readFileSync(f)) : fs.readFileSync(f));
    const b = packed.get(f);
    r.writeHead(200, { 'Content-Type': type || 'application/octet-stream', 'Cache-Control': 'max-age=600', 'Content-Length': b.length, ...(zip ? { 'Content-Encoding': 'gzip' } : {}) });
    r.end(q.method === 'HEAD' ? undefined : b);
  }).listen(0, () => res(s));
});

// in the page, before its own scripts: note when each step of the load begins, and the title
const watch = () => {
  try { localStorage.setItem('uiuc.mp', '0'); } catch { /* storage off */ }
  const T = window.__T = { steps: [], long: 0, longAll: 0 };
  const noted = (f) => (x, m) => { const s = (m || '').replace(/\s*\d+%$/, ''); if (s && (!T.steps.length || T.steps[T.steps.length - 1][0] !== s)) T.steps.push([s, performance.now()]); return f(x, m); };
  let load; Object.defineProperty(window, '__setLoad', { configurable: true, get: () => load, set: (f) => { load = noted(f); } });
  let ready = false;
  Object.defineProperty(window, '__ready', { configurable: true, get: () => ready, set: (v) => { ready = v; if (v && !T.ready) { T.ready = performance.now(); performance.mark('ready'); } } });
  new MutationObserver((_, o) => { const b = document.getElementById('btn-play'), m = document.getElementById('menu'); if (b && !m.classList.contains('hidden')) { T.title = performance.now(); o.disconnect(); requestAnimationFrame(() => setTimeout(() => { T.shown = performance.now(); })); } }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
};

// The browser slows down the page's own thread only. Here every worker is slowed down as much: before each answer it does
// nothing for (rate - 1) times as long as it was busy with it.
const slowWorkers = (rate) => {
  URL.revokeObjectURL = () => {};   // (a script made in the page is let go as soon as its worker is; here it is still to be read)
  const Real = window.Worker, pre = `{let t=performance.now();const R=${rate - 1},pm=self.postMessage.bind(self);addEventListener('message',()=>{t=performance.now()});self.postMessage=(m,x)=>{const n=performance.now(),e=n+(n-t)*R;while(performance.now()<e);t=performance.now();pm(m,x)};}\n`;
  window.Worker = class extends Real { constructor(u, o) { const at = new URL(u, location.href).href; super(URL.createObjectURL(new Blob([pre, o && o.type === 'module' ? `import(${JSON.stringify(at)});` : `importScripts(${JSON.stringify(at)});`], { type: 'text/javascript' })), o); } };
};
const SHOTS = opt('--shots', '');

async function visit(url, last, shot, count) {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], timeout: 180000, protocolTimeout: 900000 });
  try {
    const p = await b.newPage(), c = await p.createCDPSession(), errors = [];
    await p.setViewport(LAPTOP ? { width: 1440, height: 900, deviceScaleFactor: 2 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await p.evaluateOnNewDocument(ALONE); await p.evaluateOnNewDocument(watch);
    if (CPU > 1 && !count) await p.evaluateOnNewDocument(slowWorkers, CPU);
    p.on('pageerror', e => errors.push(e.message));
    // tests never reach the stats server, Cloudflare's analytics or anything else outside this computer
    await c.send('Network.enable'); await c.send('Network.setBypassServiceWorker', { bypass: true });
    await p.setRequestInterception(true);
    p.on('request', r => (/^(https?|wss?):\/\/(?!localhost)/.test(r.url()) ? r.abort() : r.continue()));
    if (MBPS && !count) await c.send('Network.emulateNetworkConditions', { offline: false, latency: RTT, downloadThroughput: MBPS * 125000 * 0.9, uploadThroughput: MBPS * 125000 * 0.4 });
    if (CPU > 1 && !count) await c.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const got = [], open = new Map(), now = () => p.evaluate(() => performance.now());
    c.on('Network.requestWillBeSent', e => open.set(e.requestId, e.request.url));
    c.on('Network.loadingFinished', e => { const u = open.get(e.requestId) || ''; if (u.startsWith(url)) got.push({ u: u.slice(url.length).replace(/\?.*/, ''), n: e.encodedDataLength, t: e.timestamp }); });
    const m = async () => Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    await c.send('Performance.enable');
    if (count) { await c.send('Profiler.enable'); await c.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false }); }
    if (last) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start'); }
    await p.goto(url + '?debug&wx=clear' + (LAPTOP ? '&q=high' : ''), { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 300000, polling: 50 });
    const err = await p.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return e && e.textContent; }); if (err) throw new Error(err);
    if (count) {
      const { result } = await c.send('Profiler.takePreciseCoverage'); let calls = 0;
      for (const f of result) if (f.url.startsWith(url)) for (const g of f.functions) calls += g.ranges[0].count;
      return { calls, ...await p.evaluate(() => ({ built: window.game.landmarks.list.length, ground: window.game.laying ? window.game.laying.by : 'page' })), errors };
    }
    const M1 = await m(), before = got.slice();
    await sleep(300);
    if (shot) { await p.screenshot({ path: shot + '-title.png' }); if (CPU > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }
    // PLAY, then the walk key held until the player has moved half a metre
    const r = await p.evaluate(async () => {
      const g = window.game, T = window.__T, wait = () => new Promise(f => setTimeout(f, 16));
      const t0 = performance.now(); document.getElementById('btn-play').click();
      const x = g.player.pos.x, z = g.player.pos.z; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
      while (Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < 0.5 && performance.now() - t0 < 60000) await wait();
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
      return { ...T, fcp: (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime, play: performance.now() - t0, t0, modules: g.landmarks.list.length, left: g.landmarks.left(), walkCalls: g.renderer.info.render.calls, q: g.quality.key, lay: g.laying && { by: g.laying.by, parts: g.laying.parts, waited: g.laying.waited } };
    });
    if (shot) await p.screenshot({ path: shot + '-walk.png' });
    if (last) { const { profile } = await c.send('Profiler.stop'); fs.writeFileSync(last, JSON.stringify(profile)); }
    if (errors.length) throw new Error('page errors: ' + errors.slice(0, 3).join(' | '));
    return { r, before, cpu: M1.TaskDuration, script: M1.ScriptDuration };
  } finally { await b.close(); }
}

const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const kind = (u) => (u.startsWith('assets/') ? 'code' : u.startsWith('data/pack') ? 'map' : u.startsWith('data/') ? u.split('/')[1].replace(/-.*/, '') : 'page');
const servers = await Promise.all(DIRS.map(serve)), urls = servers.map(s => `http://localhost:${s.address().port}/`), all = DIRS.map(() => []);
let bad = 0;
try {
  if (!TIMED) await budget();
  else await times();
} finally { for (const s of servers) s.close(); }
process.exit(bad ? 1 : 0);

// ---------------------------------------------------------------- the budget: nothing here depends on this computer's speed
async function budget() {
  const FILE = new URL('./start-budget.json', import.meta.url), dir = DIRS[0], html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const F = JSON.parse(/window\.__FILES = (\{.*?\});<\/script>/.exec(html)[1]), size = (f) => fs.statSync(path.join(dir, f)).size, gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(dir, f)), { level: 9 }).length;
  const parts = Object.keys(F.parts), sum = (a) => a.reduce((x, y) => x + y, 0), runs = [];
  for (let i = 0; i < 3; i++) runs.push(await visit(urls[0], '', '', true));
  const errors = runs.flatMap(r => r.errors); if (errors.length) { console.error('page errors: ' + errors.slice(0, 3).join(' | ')); bad++; }
  if (runs.some(r => r.ground !== 'thread')) { console.error('the ground was laid on the page, not in its own thread'); bad++; }
  const now = {
    page: ['the page itself, packed (bytes)', zlib.gzipSync(html).length],
    code: ['code the title waits for, packed (bytes)', sum(parts.map(gz))],
    codeRaw: ['the same to be read by the browser (bytes)', sum(parts.map(size))],
    codeFiles: ['in so many files', parts.length],
    thread: ["the ground thread's code, packed (bytes)", F.ground ? gz(F.ground) : 0],
    map: ['the campus map, packed (bytes)', sum(F.map.map(f => f.bytes))],
    mapRaw: ['the same to be read (bytes)', sum(F.map.map(f => f.raw))],
    landmarks: ['landmarks built before the title', med(runs.map(r => r.built))],
    calls: ["function calls on the page's own thread before the title", med(runs.map(r => r.calls))],
  };
  const was = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : {}, room = { calls: 1.1, landmarks: 1, codeFiles: 1.25 };
  for (const [k, [what, n]] of Object.entries(now)) {
    const max = was[k], over = max !== undefined && n > max; if (over && !has('--update')) bad++;
    console.log(`${over ? 'OVER ' : 'ok   '}${what.padEnd(58)} ${n.toLocaleString('en').padStart(12)}   ${max === undefined ? 'new' : 'at most ' + max.toLocaleString('en')}`);
  }
  if (has('--update')) { fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(Object.entries(now).map(([k, [, n]]) => [k, Math.ceil(n * (room[k] || 1.03))])), null, 1) + '\n'); console.log('written: tools/start-budget.json'); }
  else if (bad) console.log('The start got heavier. If that is worth it: node tools/start-check.mjs --update');
}
async function times() {
  for (let i = 0; i < RUNS; i++) for (const [k, u] of urls.entries()) {
    const v = await visit(u, i === RUNS - 1 && k === 0 && opt('--profile', ''), SHOTS && i === RUNS - 1 && `${SHOTS}/${k ? 'old' : 'new'}-${LAPTOP ? 'laptop' : 'phone'}`); all[k].push(v);
    console.log(`${path.basename(path.dirname(DIRS[k]))} ${i + 1}/${RUNS}: title ${(v.r.title / 1000).toFixed(1)} s, ${v.r.lay ? `(ground by ${v.r.lay.by}, ${v.r.lay.parts} parts, waited ${v.r.lay.waited} ms) ` : ''}ready ${(v.r.ready / 1000).toFixed(1)} s, PLAY to walking ${(v.r.play / 1000).toFixed(1)} s, main thread ${v.cpu.toFixed(1)} s`);
  }
  for (const [k, vs] of all.entries()) {
    const f = (g) => (med(vs.map(g)) / 1000).toFixed(2).padStart(6) + ' s';
    console.log(`\n${DIRS[k]}  (${LAPTOP ? 'laptop, High' : `phone, ${CPU}x slower, ${MBPS} Mbps, ${RTT} ms`}; median of ${vs.length}; quality ${vs[0].r.q})`);
    console.log(`  first paint ${f(v => v.r.fcp)}   title ${f(v => v.r.title)}   ready ${f(v => v.r.ready)}   PLAY to walking ${f(v => v.r.play)}   main thread busy before ready ${f(v => v.cpu * 1000)} (script ${f(v => v.script * 1000)})`);
    const names = vs[0].r.steps.map(s => s[0]);
    for (const [i, n] of names.entries()) console.log(`    ${n.padEnd(38)} from ${f(v => (v.r.steps[i] || [0, 0])[1])}  for ${f(v => ((v.r.steps[i + 1] || [0, v.r.ready])[1] - (v.r.steps[i] || [0, 0])[1]))}`);
    const by = {}; for (const e of vs[0].before) { const o = by[kind(e.u)] || (by[kind(e.u)] = [0, 0]); o[0]++; o[1] += e.n; }
    console.log('  arrived before ready: ' + Object.entries(by).map(([n, [c, b]]) => `${n} ${c} files ${(b / 1000).toFixed(0)} kB`).join(', '));
  }
}
