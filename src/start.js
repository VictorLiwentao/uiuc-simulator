// The first moments of a visit, before the game's code is here. tools/build.mjs puts this file into the page itself (a
// dev copy loads it as a module ahead of main.js, which then does its own downloading). In order:
//   · storage that is switched off gets a stand-in for this page, so the game can run without it
//   · the visit is counted (tally.js; what is counted and why: stats.js), and that it was left, if it is left early
//   · a browser without WebGL 2 is told so, and the campus is not downloaded for it
//   · the game's code and the campus map come down side by side, under one progress bar
//   · until the title is up, whatever goes wrong puts itself right (a download goes on where it stopped; a page from
//     before an update, or one that lost its graphics, loads itself again, once), or says what happened, with a button
// The game reaches it as window.__boot: files and mapped (the map's downloads), why (what stopped the last try), again, fail,
// gone, done. tools/loading-check.mjs (npm run loading) breaks a load in each of these ways and checks what happens.
import { S, mark, flush, reach, ID, rid } from './tally.js';
import { download, waitOr, again as retry } from './net.js';
import { API, TEST } from './api.js';

const B = window.__boot, F = window.__FILES || null;   // F (tools/build.mjs): { code, parts: { path: bytes }, map: [{ name, bytes }], ground }
const $ = (id) => document.getElementById(id), now = () => performance.now(), ua = navigator.userAgent;
const hidden = () => document.visibilityState !== 'visible', offline = () => navigator.onLine === false;

// ------------------------------------------------------------------ storage that is switched off
// Site data blocked in the browser's settings, or a small app's built-in browser: localStorage throws or is null the
// first time anything reads a setting, and the whole load ended there. This page remembers for as long as it is open.
for (const k of ['localStorage', 'sessionStorage']) {
  try { window[k].getItem('uiuc'); continue; } catch { /* off */ }
  const m = new Map();
  const value = { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, clear: () => m.clear(), removeItem: (x) => { m.delete(String(x)); },
    getItem: (x) => (m.has(String(x)) ? m.get(String(x)) : null), setItem: (x, v) => { m.set(String(x), String(v)); } };
  try { Object.defineProperty(window, k, { configurable: true, value }); } catch { /* the load says what is wrong */ }
}

// ------------------------------------------------------------------ the last try, if this is a second one
// While loading, a note sits in this tab (session storage). Leaving takes it away; still there at the next start means
// the browser stopped the page part way (a phone short of memory does, then loads it again), or, with a reason (why),
// that the page loaded itself again. Either way it is the same visit, so it keeps its ids and is not counted twice.
const NOTE = 'uiuc.boot';
let prev = null; try { prev = JSON.parse(sessionStorage.getItem(NOTE) || 'null'); } catch { /* not ours */ }
if (!prev || !(Date.now() - prev.t < 5 * 60e3) || !ID.test(prev.id)) prev = null;
B.why = prev ? prev.why || (prev.away ? 'away' : 'killed') : '';   // (away: stopped while out of sight, as phones do to any big page)
const second = !!prev || (performance.getEntriesByType('navigation')[0] || {}).type === 'reload';
const note = (why) => { try { sessionStorage.setItem(NOTE, JSON.stringify({ t: Date.now(), id: S.id, s: S.s, first: isNew || undefined, why, away: hidden() || undefined, left: S.left || undefined })); } catch { /* full */ } };
const noNote = () => { try { sessionStorage.removeItem(NOTE); } catch { /* never written */ } };
let started = false, going = false, failed = '';   // downloading; loading itself again; what stopped it
const loading = () => started && !S.ready && !failed && !going;

// ------------------------------------------------------------------ the visit
// Crawlers and test browsers count as that and nothing else. A page the browser loads ahead (typing the address can do
// it) or in a background tab counts as opened once it is looked at: until then it is only 'unseen'.
const BOT = /bot\b|crawl|spider|headless|lighthouse|pagespeed|inspectiontool|googleother|facebookexternalhit|preview/i;
const bot = (navigator.webdriver && !TEST) || (BOT.test(ua) && !/cubot/i.test(ua));   // (Cubot: a make of phone)
let had = ''; try { had = localStorage.getItem('uiuc.sid') || ''; } catch { /* none */ }
const isNew = B.first = prev ? !!prev.first : !ID.test(had);   // (a first visit stays one when its load takes two tries)
S.id = prev ? prev.id : isNew ? rid(10) : had;
if (prev) { S.s = prev.s; S.left = !!prev.left || (B.why === 'killed' && !!window.fetchLater); }   // (stopped: goodbye() went out)
let seenAt = 0;
function seen() {
  S.seen = true; seenAt = now();
  mark('open'); mark(isNew ? 'new' : 'back'); mark(S.dev); markReturn();
  S.held.splice(0).forEach(mark);
  goodbye(); for (const [s] of LEFT) if (s) setTimeout(goodbye, s * 1000 + 50);
}
// Coming back: days since this browser's first visit, on Chicago calendar dates (the daily challenge's days), sent at
// most once a day per browser (not once per page load), so "came back the next day" over "new" yesterday is the
// next-day return rate. Browsers from before this was kept (uiuc.first) count as 'old' and send none.
function markReturn() {
  if (S.off) return;
  try {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(Date.now());
    let first = localStorage.getItem('uiuc.first');
    if (!first) { first = isNew ? today : 'old'; localStorage.setItem('uiuc.first', first); }
    if (!/^\d{4}-\d\d-\d\d$/.test(first) || first === today || localStorage.getItem('uiuc.retDay') === today) return;
    const days = Math.round((Date.parse(today) - Date.parse(first)) / 864e5);
    mark(days <= 1 ? 'ret-d1' : days <= 7 ? 'ret-w1' : days <= 30 ? 'ret-m1' : 'ret-old');
    localStorage.setItem('uiuc.retDay', today);
  } catch { /* storage full: no return counts */ }
}
// Left before the title was up: how long the page had been looked at, by the time it was left (from this many seconds
// on). How far it had got is the last stage counted.
const LEFT = [[0, 'left-5'], [5, 'left-15'], [15, 'left-30'], [30, 'left-60'], [60, 'left-long']];
const waiting = () => S.seen && !S.left && !S.ready && !failed && !going;
const leftNow = () => LEFT.filter(([s]) => now() - seenAt >= s * 1000).pop()[1];
function left() { if (waiting()) { mark(leftNow()); S.left = true; goodbye(); } }
// A page too busy building to notice that its tab was closed, or one the browser stops, can't say so itself. Chrome
// takes the message ahead of time and sends it when the page goes (fetchLater): kept up to date, and taken back when
// the wait is over or the page has said it.
let later = null;
function goodbye() {
  if (later) later.abort(); later = null;
  if (!waiting() || S.off || !window.fetchLater) return;
  later = new AbortController();
  try { window.fetchLater(API + '/e', { method: 'POST', body: JSON.stringify({ id: S.id, s: S.s, k: [leftNow()] }), signal: later.signal }); } catch { later = null; }
}
S.bg = hidden();
if (bot) { mark('bot'); S.off = true; } else if (hidden()) mark('unseen'); else seen();
if (B.why === 'killed') mark('fail-killed');
document.addEventListener('visibilitychange', () => {
  if (hidden()) { if (!S.ready) S.bg = true; left(); flush(true); }
  else { if (!S.seen) { mark('seen'); seen(); setTimeout(flush, 500); } cameBack(); alive(); }   // (a phone holds a page that is away: no fault of the line)
  if (loading()) note();
});
addEventListener('pagehide', () => { left(); if (!going) noNote(); flush(true); });
addEventListener('pageshow', (e) => { if (e.persisted && loading()) note(); });   // (back to a page kept as it was)
setTimeout(flush, 1500);   // (sooner on a fast line: stats.js, as the game's code arrives)

// ------------------------------------------------------------------ when something goes wrong
// What the player reads, by reason; the same reason is counted (fail-<why>).
const APP = /Instagram|FBA[NV]|Snapchat|TikTok|musical_ly|Bytedance|MicroMessenger|\bLine\/|GSA\/|; wv\)/i.test(ua);
const SAY = {
  gl: () => (APP ? 'The campus needs 3D graphics (WebGL 2), which this app’s built-in browser does not have. Open the page in Safari or Chrome instead: look for “Open in browser” in the app’s menu.'
    : window.WebGL2RenderingContext ? 'The browser could not start its 3D graphics (WebGL 2). Close other tabs and try again. On a computer, check that graphics acceleration is on in the browser’s settings.'
      : 'This browser does not have the 3D graphics (WebGL 2) the campus needs. Try a recent Chrome, Safari, Edge or Firefox.'),
  code: () => 'The game could not be downloaded. Check your connection, then try again.',
  map: () => 'The campus map could not be downloaded. Check your connection, then try again.',
  old: () => 'The campus was updated a moment ago and the new version is still on its way. Try again in a minute.',
  gpu: () => 'The 3D graphics stopped while the campus was loading, which happens when memory runs short. Close other tabs and apps, then try again.',
  js: () => 'The campus could not start in this browser. Try again, or try a recent Chrome, Safari, Edge or Firefox.',
};
function fail(why, detail) {
  if (S.ready || failed || going) return;
  B.failed = failed = why; mark('err-load'); mark('fail-' + why); flush(true); goodbye(); noNote();
  const e = $('loaderr'); e.textContent = (SAY[why] || SAY.js)();
  if (detail) { const d = document.createElement('small'); d.textContent = String(detail).slice(0, 160); e.append(d); }
  const c = $('curtain'); c.classList.add('failed'); c.classList.remove('live', 'gone');   // (the title may be up already: main.js puts it up before the first picture)
  for (const id of ['menu', 'tmenu']) { const m = $(id); if (m) m.classList.add('hidden'); } $('loadwrap').classList.remove('hidden');
  $('loadmsg').textContent = 'Something went wrong';
  $('loadslow').classList.add('hidden'); e.classList.remove('hidden');
  $('loadagain').classList.toggle('hidden', why === 'gl' && !window.WebGL2RenderingContext);   // (no use trying again)
  window.__tabTitle('fail');
}
// load the page again by itself, once: false when this load is already a second try
function again(why) {
  if (going) return true;
  if (second || failed || S.ready) return false;
  going = true; mark('fail-' + why); flush(true); goodbye(); note(why); location.reload(); return true;
}
// Is this page from before the last update? A new version takes the place of the old one's files, all at once, so
// asking after the game's code tells.
const ask = () => (F ? Promise.race([fetch(F.code, { method: 'HEAD', cache: 'no-store' }).then((r) => r.status, () => 0), waitOr('offline', 8000).then(() => 0)]) : 0);
const gone = async () => [404, 410].includes(await ask());
const stale = async () => await gone() && (again('old') || (fail('old'), true));   // (true: it is dealt with)
const noMap = async (msg) => { if (!await stale()) fail('map', msg); };   // (a map that is not there most often means this page is an old one)
$('loadagain').addEventListener('click', () => { going = true; goodbye(); note('hand'); location.reload(); });
Object.assign(B, { again, fail, gone });
window.__fail = (msg, why) => (why === 'map' ? noMap(msg) : fail(why || 'js', msg));

// Nothing has moved for a long while: say so and offer the button, but let it go on. (A slow phone can work on one step
// for ten seconds; a download has nothing to do but arrive.)
let aliveAt = now(), slow = false;
function setSlow(on) {
  slow = on; if (failed) return;
  $('loadslow').classList.toggle('hidden', !on); $('loadagain').classList.toggle('hidden', !on);
  if (on) { mark('fail-stuck'); flush(); }
}
function alive() { aliveAt = now(); if (slow) setSlow(false); }
const watch = setInterval(() => { if (!slow && loading() && !hidden() && !offline() && now() - aliveAt > (B.main ? 45e3 : 25e3)) setSlow(true); }, 2000);
const bar = window.__setLoad, tell = (f, m) => { if (!failed && !going) bar(Math.max(f, window.__loadFrac || 0), m); };   // (tell: says something, but nothing has moved)
window.__setLoad = (f, m) => { if (failed || going) return; alive(); tell(f, m); };
// the title is up and its first picture is drawn (main.js, then stats.js)
B.done = () => { clearInterval(watch); noNote(); if (slow) setSlow(false); if (prev && B.why !== 'away') mark('fail-ok'); S.ready = true; goodbye(); cameBack(); };
// left before the title, and here again to see it
function cameBack() { if (S.ready && S.left && !hidden()) mark('left-back'); }

// ------------------------------------------------------------------ the downloads
const DL = B.DL = 0.34;   // the downloads' part of the bar (the rest is main.js building)
begin();
async function begin() {
  // (graphics just switched off, or a page the browser is loading ahead of time, may have them in a moment)
  if (!webgl()) { await (document.prerendering ? new Promise((r) => document.addEventListener('prerenderingchange', r, { once: true })) : waitOr('focus', 1000)); if (!webgl()) return fail('gl'); }
  started = true; note();
  if (F) { map(); code(0); } else addEventListener('error', (e) => { if (!B.main && e.message) fail('js', e.message); });
}
// (the test context is handed back at once: a phone allows few, and each holds memory)
function webgl() {
  let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch { /* none */ }
  const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  return !!gl;
}
// One bar for both, by bytes. A file of code is there or not yet, as far as a page can tell, so at first the bar also
// creeps up a little by itself: a slow line is seen to be at work.
function map() {
  const base = new URL('.', location.href).href, parts = new Map(Object.entries(F.parts)), sum = (a) => a.reduce((x, y) => x + y, 0);
  const codeAll = sum([...parts.values()]), mapAll = sum(F.map.map((f) => f.bytes));
  let codeGot = 0, mapGot = 0;
  const show = (say) => { if (!B.main || mapGot < mapAll) say(DL * Math.min(1, Math.max((codeGot + mapGot) / (codeAll + mapAll), 0.5 * (1 - Math.exp(-now() / 6000))))); };
  const creep = setInterval(() => { if (B.main || !loading() || now() > 20e3) clearInterval(creep); else show(tell); }, 400);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        // (a request that failed is listed too, in some browsers: only a file that came is a step on)
        const p = e.name.startsWith(base) ? e.name.slice(base.length).replace(/\?.*/, '') : '';
        if (!p || p.startsWith('data/pack') || e.responseStatus >= 400 || e.decodedBodySize === 0) continue;   // (the map says itself how much has come)
        codeGot += parts.get(p) || 0; parts.delete(p); alive();
      }
      if (!B.main) show(tell);
    }).observe({ type: 'resource', buffered: true });
  } catch { /* the bar goes by the map alone */ }
  const line = (s) => tell(0, s === 'offline' ? 'You are offline. Waiting for the connection…' : s === 'quiet' ? 'The connection is slow. Trying again…' : 'Fetching the campus map…');
  B.files = {};
  for (const f of F.map) {
    let g = 0, best = 0;
    B.files[f.name] = download(window.__PACK + f.name, { size: f.bytes, priority: 'low', onState: line, onBytes: (n) => { mapGot += n - g; if (n > best) { best = n; show(window.__setLoad); } g = n; } });
  }
  ground();
  B.mapped = Promise.all(Object.values(B.files)).then(() => reach('map'), (e) => noMap(e.message));
}
// The ground's own thread (ground-worker.js) gets the map the moment it is here, while this page is still reading the
// game's code. What it answers waits in q until the game takes over (groundwork.js); if it can't work, the game does it.
function ground() {
  if (!F.ground || !window.Worker || typeof DecompressionStream !== 'function' || /[?&](flat|nogroundworker)\b/.test(location.search)) return;
  const G = B.ground = { w: null, q: [], on: (d) => { G.q.push(d); }, dead: '' }, dead = (e) => { if (!G.dead) G.on({ dead: G.dead = (e && e.message) || 'it did not start' }); };
  try { G.w = new Worker(F.ground); } catch (e) { return dead(e); }
  G.w.onmessage = (e) => G.on(e.data); G.w.onerror = G.w.onmessageerror = dead;
  Promise.all(F.map.map((f) => B.files[f.name])).then((files) => { if (!G.dead) G.w.postMessage({ files, list: F.map }); }).catch(() => { /* (no map: said below) */ });
}
// The code. Its shared parts are asked for by the page's head (modulepreload), so they come side by side. A host can
// answer 503 for a moment (GitHub Pages does just after a deploy) and a phone can lose its line, so it is asked for
// again, under a name not used before each time (most browsers remember a module that failed: net.js); then a new page.
async function code(i) {
  try { await import(i ? retry(F.code) : F.code); return; }
  catch (e) { if (B.main || !/fetch|load|import/i.test(String(e && e.message))) return fail('js', e && e.message); }
  if (offline()) { window.__setLoad(0, 'You are offline. Waiting for the connection…'); await waitOr('online', 8000); return code(i); }
  if (await stale()) return;
  if (i < 3) { await waitOr('online', 700 * (i + 1)); return code(i + 1); }
  if (!(await ask() === 200 && again('code'))) fail('code');
}
B.up = true;   // (all of this ran: index.html says something itself when it cannot)
