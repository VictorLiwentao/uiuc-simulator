// Play stats for the stats Worker (workers/stats): "N playing now", all-time totals, and anonymous counts of how far
// a visit gets and what players try, so we can see where people drop off. Local and test copies read the counts but
// never report (see api.js). Exactly what is sent, and nothing else:
//   POST /hello, /ping  {"id"}    a random per-browser id (made here, kept in localStorage as uiuc.sid): a play
//                                 started, still playing (every 30 s); /bye with the id on leaving
//   POST /e  {"id","s","k":[..]}  the same id, a random id for this page load (s, never stored), and keys from the
//                                 fixed list on the server, each at most once per page load: open (with new or back
//                                 and phone / tablet / desktop), ready, a load-time bucket, the quality tier, play,
//                                 1 / 5 / 15 / 30 minutes played, errors, the first try of each activity, guide steps
// No names, positions, times of day, chat, place names or free text. Keys wait in a queue and go with the 30 s
// cycle and when the page is hidden or closed (one request per batch, never one per event).
import { API, REPORT, READ } from './api.js';
import { isTouch } from './config.js';
import { bus } from './bus.js';

const ID = /^[a-z0-9]{12,32}$/;
const rid = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 2 * n);
const MAX = 40;   // keys per request (the server's limit)

// a touch screen held in one hand, a bigger touch screen, or a computer (the game's own touch test, config.js)
function device() {
  if (!isTouch) return 'desktop';
  return Math.min(screen.width || innerWidth, screen.height || innerHeight) < 600 ? 'phone' : 'tablet';
}

// One page load. The id is made here but only saved by Stats (main.js reads uiuc.sid to tell a first visit, and a
// page that never finishes loading should still count as one next time).
const S = { id: '', s: rid(8), dev: 'desktop', sent: new Set(), q: [], ready: false, bg: false, play: 0, last: 0, booted: false };

// queue a key, once per page load; STAGES also go per device ("ready@phone"), so drop-off can be told apart by device
const STAGES = new Set(['open', 'ready', 'play', 'm1', 'm5', 'm15', 'm30']);
function mark(k) {
  if (!REPORT || !k || S.sent.has(k)) return;
  S.sent.add(k); S.q.push(k);
  if (STAGES.has(k)) { S.sent.add(k + '@' + S.dev); S.q.push(k + '@' + S.dev); }
}

// send what is queued: with fetch on the 30 s cycle, with sendBeacon when the page is going away
function flush(leaving) {
  if (!REPORT) return;
  while (S.q.length) {
    const k = S.q.splice(0, MAX), body = JSON.stringify({ id: S.id, s: S.s, k });
    try {
      if (leaving && navigator.sendBeacon && navigator.sendBeacon(API + '/e', body)) continue;
      // (a failed send goes back in the queue for the next cycle; the server ignores a key it already has)
      fetch(API + '/e', { method: 'POST', body, keepalive: true }).catch(() => { for (const x of k) if (!S.q.includes(x)) S.q.push(x); });
    } catch { /* no network API: just no stats */ }
    if (!leaving) return;
  }
}

// every bus event that counts as trying something: event -> key (or keys, or nothing) for its payload
const ACTS = {
  suit: (d) => d.on && (d.boosted ? ['suit', 'boost'] : 'suit'),
  air: (d) => d.mode === 'swing' ? 'swing' : /^(glide|para|paraG)$/.test(d.mode || '') ? 'glide' : null,
  cannon: () => 'cannon',
  travel: (d) => d.via === 'link' ? 'link' : 'travel',
  ride: (d) => d.on && (d.what === 'bike' || d.what === 'board') ? d.what : null,
  interior: (d) => d.on && (d.key === 'tunnels' ? ['interior', 'tunnels'] : 'interior'),   // (steam-tunnels.js meta.id)
  race: (d) => d.phase === 'start' ? 'race' : d.phase === 'finish' ? 'race-finish' : null,
  quest: (d) => d.phase === 'accept' ? 'quest' : d.phase === 'complete' ? 'quest-done' : null,
  journal: () => 'journal',
  collect: () => 'collect',
  secret: () => 'secret',
  feed: () => 'feed',
  chime: () => 'chime',
  golf: () => 'golf',
  event: () => 'event',
  shop: () => 'shop',
  share: () => 'share',
  daily: (d) => d.phase === 'done' ? 'daily' : null,
  install: (d) => ({ offer: 'inst-offer', yes: 'inst-yes', launch: 'inst-launch' })[d.phase],
  sill: (d) => ({ place: 'sill', collect: 'sill-collect' })[d.phase],
  // how far players get: sem2..sem20 (n 9 is graduation, which is also 'grad')
  semester: (d) => { const n = d.n | 0; return n >= 2 && n <= 20 ? (n === 9 ? ['sem9', 'grad'] : `sem${n}`) : null; },
  streak: (d) => d.phase === 'bank' ? (d.mult >= 5 ? ['streak', 'streak5'] : 'streak') : null,
  // the guided start: g<step>-show / -done / -skip for steps 1-9, and g-finish
  guide: (d) => d.phase === 'finish' ? 'g-finish' : (d.step >= 1 && d.step <= 9 && /^(show|done|skip)$/.test(d.phase)) ? `g${d.step | 0}-${d.phase}` : null,
  error: (d) => ({ 'context-lost': 'err-gpu', load: 'err-load', crash: 'err-crash' })[d.kind],
};

// Coming back: days since this browser's first visit, on Chicago calendar dates (the daily challenge's days), sent at
// most once a day per browser (not once per page load), so "came back the next day" over "new" yesterday is the
// next-day return rate. Browsers from before this was kept (uiuc.first) count as 'old' and send none.
const chicagoDay = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(t);
function markReturn(isNew) {
  try {
    const today = chicagoDay();
    let first = localStorage.getItem('uiuc.first');
    if (!first) { first = isNew ? today : 'old'; localStorage.setItem('uiuc.first', first); }
    if (!/^\d{4}-\d\d-\d\d$/.test(first) || first === today || localStorage.getItem('uiuc.retDay') === today) return;
    const days = Math.round((Date.parse(today) - Date.parse(first)) / 864e5);
    mark(days <= 1 ? 'ret-d1' : days <= 7 ? 'ret-w1' : days <= 30 ? 'ret-m1' : 'ret-old');
    localStorage.setItem('uiuc.retDay', today);
  } catch { /* storage blocked: no return counts */ }
}

// Called first thing in main.js, before anything loads: counts the opens that never get as far as the title.
export function markBoot() {
  if (S.booted) return; S.booted = true;
  try {
    let had = ''; try { had = localStorage.getItem('uiuc.sid') || ''; } catch { /* storage blocked */ }
    const isNew = !ID.test(had);
    S.id = isNew ? rid(10) : had;
    S.dev = device();
    if (!REPORT) return;
    mark('open'); mark(isNew ? 'new' : 'back'); mark(S.dev);
    markReturn(isNew);
    // the browser killed the last page (out of memory) and reloaded it: the same flag main.js recovers from
    try { const c = JSON.parse(sessionStorage.getItem('uiuc.live') || 'null'); if (c && Date.now() - c.t < 20 * 60e3) mark('err-crash'); } catch { /* private mode */ }
    // the loading screen's own checks (no WebGL 2) may have failed before this ran; later failures come through __fail
    if (document.querySelector('#loaderr:not(.hidden)')) mark('err-load');
    const fail = window.__fail;
    if (typeof fail === 'function') window.__fail = function (...a) { try { mark('err-load'); flush(true); } catch { /* never in the way */ } return fail.apply(this, a); };
    const own = (f) => !f || f.startsWith(location.origin);   // (not a browser extension's script)
    addEventListener('error', (e) => { if (own(e.filename) && !/ResizeObserver/.test(e.message || '')) mark('err-js'); });
    addEventListener('unhandledrejection', (e) => { const n = e.reason && e.reason.name; if (n !== 'AbortError' && n !== 'NotAllowedError') mark('err-js'); });
    // a load that spent time in a background tab is slow for a reason of its own: it gets a bucket of its own
    S.bg = document.hidden;
    addEventListener('visibilitychange', () => { if (document.hidden) { if (!S.ready) S.bg = true; flush(true); } });
    addEventListener('pagehide', () => flush(true));
    for (const [ev, f] of Object.entries(ACTS)) bus.on(ev, (d) => { const k = f(d || {}); for (const x of [].concat(k || [])) mark(x); });
    bus.on('play', () => mark('play'));
    flush(true);
  } catch { /* stats never get in the way of the game */ }
}

const PLAYING = new Set(['play', 'chimes', 'photo']);   // the game in front of you (not the title, a menu or the map)
const MINUTES = [[60, 'm1'], [300, 'm5'], [900, 'm15'], [1800, 'm30']];

export class Stats {
  constructor(game) {
    this.g = game; this.data = null; this.hello = false; this.t = 0;
    let id = S.id;
    if (!ID.test(id)) { try { id = localStorage.getItem('uiuc.sid') || ''; } catch { id = ''; } }
    if (!ID.test(id)) id = rid(10);
    try { localStorage.setItem('uiuc.sid', id); } catch { /* private mode: a new id each visit */ }
    this.id = S.id = id;
    this.refresh();
    addEventListener('pagehide', () => { if (this.hello && REPORT) try { navigator.sendBeacon(API + '/bye', this.id); } catch { /* gone anyway */ } });
  }
  async refresh() {
    if (!READ) return;   // (a local copy shows no counts rather than ask the real server)
    try { const r = await fetch(API + '/stats', { cache: 'no-store' }); if (r.ok) this.data = await r.json(); } catch { /* offline or not deployed: just no counts */ }
  }
  async post(path) {
    try { const r = await fetch(API + path, { method: 'POST', body: JSON.stringify({ id: this.id }), keepalive: true }); if (r.ok) return await r.json(); } catch {}
    return null;
  }
  // the title is up: how long that took (from the moment the page opened), and the graphics tier in use
  noteReady() {
    S.ready = true; mark('ready');
    const t = performance.now() / 1000;
    mark(S.bg ? 'load-bg' : t < 10 ? 'load10' : t < 20 ? 'load20' : t < 40 ? 'load40' : t < 80 ? 'load80' : 'load-slow');
    const q = this.g.quality && this.g.quality.key; if (q === 'low' || q === 'medium' || q === 'high') mark('q-' + q);
  }
  track() {
    // minutes of play: wall-clock time in play with the tab in front (frame dt is capped, so slow devices would under-count)
    const now = performance.now(), d = S.last ? Math.min(2, (now - S.last) / 1000) : 0; S.last = now;
    if (!PLAYING.has(this.g.state) || document.hidden) return;
    S.play += d;
    for (const [sec, k] of MINUTES) if (S.play >= sec) mark(k);
  }
  update(dt) {
    if (REPORT) try { if (!S.ready && window.__ready) this.noteReady(); this.track(); } catch { /* never in the way */ }
    const s = this.g.state, inGame = s !== 'title';
    this.t -= dt;
    if (inGame && !this.hello && REPORT) {
      this.hello = true; this.t = 30;
      this.post('/hello').then(d => { if (d) this.data = d; });
      flush(false);
      return;
    }
    if (this.t > 0 || document.hidden) return;
    this.t = 30;
    flush(false);
    if (this.hello && REPORT) this.post('/ping').then(d => { if (d) this.data = { ...(this.data || {}), ...d }; });
    else this.refresh();
  }
}
