// Loading check: opens the built page (npm run build first) as a phone, breaks the load in the ways a real one breaks,
// and checks that the title still comes up, or that the page says what is wrong, and what is counted (src/start.js,
// src/tally.js, src/stats.js). Nothing leaves this computer: the counts go to the small server below.
//
//   node tools/loading-check.mjs [name,name...]      (npm run loading; about three minutes; needs Google Chrome)
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ALONE } from './page-prelude.mjs';

const DIR = path.resolve('dist'), only = (process.argv[2] || '').split(',').filter(Boolean);
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ---- what can happen on the way. In the browser, before any of the page's own scripts (init):
const noWebGL = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; };
const noStorage = () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); };
const noUnzip = () => { delete window.DecompressionStream; };
const noRoundRect = () => { delete CanvasRenderingContext2D.prototype.roundRect; };   // (iPhones that stop at iOS 15)
const noWorkers = () => { window.Worker = function () { throw new Error('refused'); }; };
const muteWorkers = () => { window.Worker = class { constructor() { this.onmessage = null; } postMessage() {} terminate() {} addEventListener() {} removeEventListener() {} }; };   // (started, and never heard of again)
const fastClock = () => { const now = performance.now.bind(performance); performance.now = () => now() * 6; };
const badScript = () => setTimeout(() => { const s = document.createElement('script'); s.textContent = 'undefinedThing.postMessage(1)\n//# sourceURL=app://inject.js'; document.head.append(s); }, 700);   // (as an app's built-in browser adds)
const outOfSight = () => {   // a tab in the background until window.__look(true)
  let away = true; const raf = window.requestAnimationFrame.bind(window);
  Object.defineProperty(document, 'hidden', { get: () => away }); Object.defineProperty(document, 'visibilityState', { get: () => (away ? 'hidden' : 'visible') });
  window.requestAnimationFrame = (f) => (away ? 0 : raf(f));
  window.__look = (on) => { away = !on; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); };
};
// on the way (then), once the page has started:
const barAt = (p, f) => p.waitForFunction(`(window.__loadFrac || 0) > ${f}`, { timeout: 60000, polling: 30 });
const loseGraphics = async (p) => { await barAt(p, 0.4); await p.evaluate(() => document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); };
const loseLate = async (p) => { await p.waitForFunction('window.game && game.hud && !window.__ready', { timeout: 60000, polling: 5 }); await p.evaluate(() => document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); };
const stopped = async (p) => { await barAt(p, 0.36); const dead = new Promise(r => p.once('error', r)); const c = await p.createCDPSession(); c.send('Page.crash').catch(() => {}); await dead; await p.reload({ waitUntil: 'domcontentloaded' }); };
const noTitle = async (p) => { await barAt(p, 0.9); await p.evaluate(() => { window.requestAnimationFrame = () => { throw new Error('no title today'); }; }); };
const saysSlow = async (p) => { await p.waitForFunction(() => { const s = document.getElementById('loadslow'), b = document.getElementById('loadagain'); return s && !s.classList.contains('hidden') && b && !b.classList.contains('hidden') && b.getBoundingClientRect().height > 20; }, { timeout: 60000, polling: 100 }); };
// at the server (hook: what it does with a request; docs: how often the page itself was asked for, n: this file):
const code = (f) => /^\/assets\/main-/.test(f), map = (f) => /world\.json/.test(f), files = (f) => /^\/(assets|data)\//.test(f);

// after the title, with the game at hand (query: debug): a landmark's file, held back at the server until release()
const fileOf = (name) => fs.readdirSync(DIR + '/assets').find(f => f.endsWith('.js') && !/^main-/.test(f) && fs.readFileSync(`${DIR}/assets/${f}`, 'utf8').includes(`={name:"${name}",`));
let held = null, release = null;
const hold = (f) => { if (!held) held = new Promise(r => { release = r; }); return (hold.file || (hold.file = '/assets/' + fileOf('Mumford Hall'))) === f && { hold: held }; };
// the ground's thread stops half way: the page has to lay what is missing, once
const halfThread = () => { const Real = window.Worker; window.Worker = class extends Real { constructor(u, o) { super(u, o); if (!/ground-worker/.test(String(u))) return; let n = 0;
  this.addEventListener('message', (e) => { if (e.data && ++n > 30) { e.stopImmediatePropagation(); this.terminate(); this.dispatchEvent(new ErrorEvent('error', { message: 'stopped half way' })); } }); } }; };
// every street is there in the end, whoever laid it (by: 'thread' or 'page')
let streets = 0;
const laidBy = (by) => async (p) => {
  await barAt(p, 0.99); await p.waitForFunction('window.__ready && window.game.laying.done', { timeout: 60000 });
  const r = await p.evaluate(() => { const g = window.game; let n = 0; g.ground.roads.traverse(o => { const q = o.isMesh && o.geometry; if (q) n += q.drawRange.count < Infinity ? q.drawRange.count : (q.index || q.attributes.position).count; }); return { by: g.laying.by, parts: g.laying.parts, n }; });
  if (r.by !== by) throw new Error(`the ground was laid by the ${r.by}, not the ${by}`);
  const all = r.parts + ' parts, ' + r.n + ' corners'; if (streets && all !== streets) throw new Error(`the ground came out as ${all}, not ${streets}`); streets = streets || all;
};
// a trip to a building whose file does not come: it must not wait long, nor keep the others from being built, nor its door
// shut; and the building must go up once the file is there
const trip = async (p) => {
  await barAt(p, 0.99); await p.waitForFunction('window.__ready');
  const r = await p.evaluate(async () => {
    const g = window.game, L = g.landmarks, wait = (ms) => new Promise(f => setTimeout(f, ms)), since = (t) => (performance.now() - t) / 1000, o = {};
    g.hud.startPlay(); while (g.arriving) await wait(50);
    let d; while (!(d = g.interiors.doors.find(x => x.kind === 'hall' && /Mumford Hall/.test(x.name)))) await wait(100);
    const left = L.left();
    let t = performance.now(); await Promise.race([g.sim.tp(d.x + d.nx * 4, d.z + d.nz * 4, 0), wait(25e3)]); o.trip = since(t);
    o.others = left - L.left();
    t = performance.now(); await Promise.race([g.interiors.enter(d), wait(25e3)]); o.door = g.interiors.inside ? since(t) : 'shut';
    if (g.interiors.inside) await g.interiors.exit();
    return o;
  });
  if (r.trip > 13) throw new Error(`the trip waited ${r.trip.toFixed(1)} s for a file that does not come`);
  if (r.others < 1) throw new Error('nothing else was built meanwhile');
  if (!(r.door < 13)) throw new Error(`a door there: ${r.door}`);
  release(); await p.waitForFunction('window.game.landmarks.list.some(l => l.meta.name === "Mumford Hall")', { timeout: 20000 }).catch(() => { throw new Error('the building did not go up when its file came'); });
};
// a second visit after an update, with the first one's offline cache at work: the files the update changed are fetched
// ahead of their turn all the same
const update = async (p) => {
  await barAt(p, 0.99); await p.waitForFunction('navigator.serviceWorker.controller', { timeout: 30000 }); await sleep(1500);
  const far = fileOf('Japan House'), main = fs.readdirSync(DIR + '/assets').find(f => /^main-/.test(f)), to = (s) => s.replaceAll(far, 'chunk-CHANGED1.js').replaceAll(main, 'main-CHANGED1.js');
  const text = (f) => fs.readFileSync(`${DIR}/${f}`, 'utf8'), one = '/assets/chunk-CHANGED1.js';
  deploy = new Map([['/', to(text('index.html'))], ['/sw.js', to(text('sw.js')).replace(/"id":"[^"]*"/, '"id":"next"')], ['/assets/main-CHANGED1.js', to(text('assets/' + main))], [one, text('assets/' + far)], ['/assets/' + main, null], ['/assets/' + far, null]]);
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready', { timeout: 60000 });
  if (!await p.evaluate(() => !!navigator.serviceWorker.controller && performance.getEntriesByType('resource').some(r => /main-CHANGED1/.test(r.name)))) throw new Error('not the new version under the old offline cache');
  for (const till = Date.now() + 15000; !asked.get(one) && Date.now() < till;) await sleep(50);
  const left = await p.evaluate(() => window.game.landmarks.left());
  if (!asked.get(one) || left < 20) throw new Error(`a file the update changed was ${asked.get(one) ? 'asked for only when its turn came' : 'not fetched'} (${left} landmarks left to build)`);
};

// an update while somebody plays: a part that is fetched only now is gone; the page says so, once nothing is going on, and
// its button brings the new version
const playing = async (p) => {
  await p.waitForFunction('window.__ready', { timeout: 60000 }); await p.evaluate(() => window.game.hud.startPlay()); await p.waitForFunction('window.game.state === "play" && !window.game.arriving', { timeout: 30000 }); await sleep(1500);
  deploy = { get: (f) => (/^\/assets\//.test(f) ? null : undefined) }; await p.evaluate(() => { window.game.fun.planets.enter('quad'); });
  await p.waitForFunction(() => /campus was updated/.test((document.querySelector('.modal h2') || {}).textContent), { timeout: 40000 }).catch(() => { throw new Error('nothing says that the campus was updated'); });
  if (await p.evaluate(() => window.game.state !== 'play' || window.game.fun.planets.on)) throw new Error('left in between: not back on campus');
  deploy = null; await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.evaluate(() => document.querySelector('.modal .close').click())]);
};

// say: what the loading screen must read (none: the title must come up); loads: page loads it may take (1, or
// a list), visits: how many of them are new visits (1); query: more for the address; keys: counted, not: never counted
const CASES = {
  plain: { what: 'nothing wrong', query: '&debug', then: laidBy('thread'), keys: 'open new phone code map built ready open@phone ready@phone', not: 'err- fail- left- unseen bot' },
  webgl: { what: 'no WebGL 2', init: [noWebGL], say: /WebGL 2/, keys: 'open err-load fail-gl', not: 'ready' },
  line: { what: 'a busy host, then a line that keeps dropping', hook: (f, r) => map(f) && (r.n <= 2 ? { status: 503 } : r.n <= 5 && { cut: 300e3 }), keys: 'map ready', not: 'err- fail-' },
  quiet: { what: 'a download that goes quiet', hook: (f, r) => map(f) && r.n === 1 && { cut: 600e3, hang: true }, keys: 'map ready', not: 'err- fail-' },
  gone: { what: 'the campus map is missing', hook: (f) => map(f) && { status: 404 }, say: /campus map could not be downloaded/, keys: 'code err-load fail-map', not: 'ready' },
  old: { what: 'a page from before an update', hook: (f, r) => files(f) && r.docs < 2 && { status: 404 }, loads: 2, keys: 'open fail-old fail-ok ready', not: 'err-' },
  update: { what: 'an update half way up', hook: (f) => code(f) && { status: 404 }, say: /updated a moment ago/, loads: 2, keys: 'fail-old err-load', not: 'code ready' },
  busy: { what: 'the map only ever gets "busy"', init: [fastClock], hook: (f) => map(f) && { status: 503 }, then: saysSlow, end: true, keys: 'open code', not: 'ready' },
  piece: { what: 'a shared piece of the code fails once', hook: (f, r) => /^\/assets\/chunk-/.test(f) && r.n === 1 && (r.first = r.first || f) === f && { status: 503 }, loads: [1, 2], keys: 'open ready', not: 'err-' },
  late: { what: 'an error just as the title comes up', then: noTitle, say: /went wrong|error|reload|try again/i, keys: 'open built err-load fail-js', not: 'ready' },
  refused: { what: 'no background threads', query: '&debug', init: [noWorkers], then: laidBy('page'), keys: 'open built ready', not: 'err- fail-' },
  mute: { what: 'background threads that never answer', query: '&debug', init: [muteWorkers], then: laidBy('page'), keys: 'open built ready', not: 'err- fail-' },
  half: { what: 'the thread that lays the ground stops half way', query: '&debug', init: [halfThread], then: laidBy('page'), keys: 'open built ready', not: 'err- fail-' },
  relic: { what: 'a browser the start script itself cannot run in', init: [() => Object.defineProperty(window, '__FILES', { get() { throw new Error('no'); }, set() {} })], say: /could not start in this browser/, keys: '', not: 'ready' },
  odd: { what: 'an odd browser: no storage, no unzipping, scripts of its own that fail', init: [noStorage, noUnzip, noRoundRect, badScript], keys: 'open ready', not: 'err- fail-' },
  graphics2: { what: 'the graphics stop just before the title', query: '&debug', then: loseLate, loads: 2, keys: 'open fail-gpu fail-ok ready', not: 'err-' },
  graphics: { what: 'the graphics stop', then: loseGraphics, loads: 2, keys: 'open fail-gpu fail-ok ready', not: 'err-' },
  memory: { what: 'the browser stops the page', then: stopped, loads: 2, keys: 'open fail-killed fail-ok ready', not: 'err-' },
  tab: { what: 'opened in a background tab, looked at later', init: [outOfSight], then: async (p, had) => { await sleep(2500); if (!had('unseen') || had('open')) throw new Error('counted before it was looked at'); await p.evaluate(() => window.__look(true)); }, keys: 'unseen seen open new ready', not: 'err- fail- left-' },
  trip: { what: 'a trip and a door while a landmark\'s file does not come', query: '&debug', hook: hold, then: trip, keys: 'ready play', not: 'err- fail-' },
  cached: { what: 'a second visit after an update, with an offline cache', query: '&debug&sw', then: update, loads: [2, 3, 4], visits: 2, keys: 'ready', not: 'err- fail-' },   // (each version's cache asks for the page too, if it gets round to it in time)
  playing: { what: 'an update while somebody plays', query: '&debug', then: playing, loads: 2, visits: 2, keys: 'ready play', not: 'err- fail-' },
  left: { what: 'left early', then: async (p) => { await barAt(p, 0.4); await p.goto('about:blank'); }, end: true, keys: 'open code left-5', not: 'ready err- fail-' },
  crawler: { what: 'a crawler', ua: UA + ' (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', keys: 'bot', not: 'open code ready unseen' },
};

let seenBy = {}, hook = null, keys = new Set(), ids = new Set(), asked = new Map(), docs = 0, deploy = null;   // (deploy: what a new version's files hold, null: gone)
const srv = http.createServer(async (q, r) => {
  const f = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (f === '/e') { let b = ''; for await (const c of q) b += c; try { const m = JSON.parse(b); m.k.forEach(k => keys.add(k)); ids.add(m.id + ' ' + m.s); } catch { keys.add('bad message'); } r.writeHead(200); return r.end('{}'); }
  if (f === '/') docs++;
  const n = (asked.get(f) || 0) + (q.method === 'GET'); asked.set(f, n);
  const act = (hook && hook(f, Object.assign(seenBy, { n, docs }))) || {}, file = path.join(DIR, f === '/' ? 'index.html' : f), now = deploy ? deploy.get(f) : undefined;
  if (act.hold) await act.hold;
  if (act.status || now === null || (!now && (!file.startsWith(DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()))) { r.writeHead(act.status || 404); return r.end(); }
  let body = now ? Buffer.from(now) : fs.readFileSync(file); const from = +(/^bytes=(\d+)-/.exec(q.headers.range || '') || [0, 0])[1], all = body.length; body = body.subarray(from);
  r.writeHead(from ? 206 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': body.length, ...(from ? { 'Content-Range': `bytes ${from}-${all - 1}/${all}` } : {}) });
  if (q.method === 'HEAD') return r.end();
  if (!act.cut) return r.end(body);
  r.write(body.subarray(0, act.cut), () => { if (!act.hang) setTimeout(() => r.destroy(), 100); });
});
await new Promise(r => srv.listen(0, 'localhost', r));
const at = `http://localhost:${srv.address().port}`;
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 240000 });
let bad = 0;
for (const [name, c] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue;
  hook = c.hook || null; seenBy = {}; keys = new Set(); ids = new Set(); asked = new Map(); docs = 0; deploy = null;
  const t0 = Date.now(), wrong = [], had = (k) => [...keys].some(x => (k.endsWith('-') ? x.startsWith(k) : x === k)), ctx = await browser.createBrowserContext();
  try {
    const p = await ctx.newPage();
    await p.setUserAgent(c.ua || UA); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const cdp = await p.createCDPSession(); await cdp.send('Network.enable'); await cdp.send('Network.setBlockedURLs', { urls: ['*illinoissimulator.com/*', '*cloudflareinsights.com*', '*open-meteo.com*'] });
    for (const f of [ALONE, ...(c.init || [])]) await p.evaluateOnNewDocument(f);
    await p.goto(`${at}/?wx=clear&statsapi=${at}&stats${c.query || ''}`, { waitUntil: 'domcontentloaded' });
    if (c.then) await c.then(p, had);
    if (!c.end) {
      const look = () => p.evaluate(() => { const e = document.querySelector('#loaderr:not(.hidden)'); return { up: document.getElementById('curtain').classList.contains('live'), says: e && e.textContent, again: !document.getElementById('loadagain').classList.contains('hidden') }; }).catch(() => null);
      let s = null; for (const till = Date.now() + 90000; Date.now() < till && !(s && (s.up || s.says)); await sleep(100)) s = await look();
      if (!s || (!s.up && !s.says)) wrong.push('neither the title nor a message after 90 s');
      else if (c.say && !c.say.test(s.says || '')) wrong.push(s.up ? 'the title came up' : `it says: ${s.says}`);
      else if (!c.say && !s.up) wrong.push(`no title; it says: ${s.says}`);
      if (s && s.says && !s.again) wrong.push('no Try again button');
      if (![].concat(c.loads || 1).includes(docs)) wrong.push(`${docs} page loads, not ${[].concat(c.loads || 1).join(' or ')}`);
    }
    await sleep(700);
  } catch (e) { wrong.push(e.message); }
  await ctx.close().catch(() => {}); await sleep(300);
  for (const k of c.keys.split(' ').filter(Boolean)) if (!had(k)) wrong.push(`not counted: ${k}`);
  for (const k of c.not.split(' ')) if (had(k)) wrong.push(`counted: ${[...keys].filter(x => x.startsWith(k)).join(' ')}`);
  if (ids.size > (c.visits || 1)) wrong.push(`${c.visits || 1} visit(s) counted as ${ids.size}`);
  bad += !!wrong.length;
  console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${name.padEnd(9)} ${c.what} (${((Date.now() - t0) / 1000).toFixed(1)} s)${wrong.map(w => '\n       ' + w).join('')}`);
}
await browser.close(); srv.closeAllConnections(); srv.close();
console.log(bad ? `LOADING CHECK FAILED (${bad})` : 'loading check passed');
process.exit(bad ? 1 : 0);
