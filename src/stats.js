// Play stats for the stats Worker (workers/stats): "N playing now", all-time totals, and anonymous counts of how far
// a visit gets and what players try, so we can see where people drop off. Local and test copies read the counts but
// never report (see api.js). Exactly what is sent, and nothing else:
//   POST /hello, /ping  {"id"}    a random per-browser id (made here, kept in localStorage as uiuc.sid): a play
//                                 started, still playing (every 30 s); /bye with the id on leaving
//   POST /e  {"id","s","k":[..]}  the same id, a random id for this page load (s, never stored), and keys from the
//                                 fixed list on the server, each at most once per page load: open (with new or back
//                                 and phone / tablet / desktop), how far loading got (the game's code, the map, the
//                                 campus built, the title), a load-time bucket, what stopped it or how long it had been
//                                 open when it was left before the title, the quality tier, play, 1 / 5 / 15 / 30 minutes played,
//                                 errors, the first try of each activity, guide steps
// No names, positions, times of day, chat, place names or free text. Keys wait in a queue (tally.js) and go with the
// 30 s cycle and when the page is hidden or closed (one request per batch, never one per event); while loading, also as
// each stage is reached, as a page may be stopped there without notice. What happens before this file is here (the page
// opened, left again, a download that failed) is counted by start.js.
import { API, REPORT, READ } from './api.js';
import { S, mark, flush, reach } from './tally.js';
import { bus } from './bus.js';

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

// Called first thing in main.js: the game's code is here. Problems from now on are counted, and what players try.
export function markBoot() {
  const B = window.__boot; if (B.main) return; B.main = true;
  if (S.off) return;
  try {
    reach('code');
    // the browser killed the last page (out of memory) and reloaded it: the same flag main.js recovers from
    try { const c = JSON.parse(sessionStorage.getItem('uiuc.live') || 'null'); if (c && Date.now() - c.t < 20 * 60e3) mark('err-crash'); } catch { /* not ours */ }
    // errors in the game's own code only: not a browser extension's, nor what an app's built-in browser adds to the page
    const ours = (f) => { f = String(f || ''); return f.includes(location.origin) && /\/(assets|src)\//.test(f); };
    addEventListener('error', (e) => { if (ours(e.filename) && !/ResizeObserver/.test(e.message || '')) mark('err-js'); });
    addEventListener('unhandledrejection', (e) => { const r = e.reason || {}; if (ours(r.stack) && r.name !== 'AbortError' && r.name !== 'NotAllowedError') mark('err-js'); });
    for (const [ev, f] of Object.entries(ACTS)) bus.on(ev, (d) => { const k = f(d || {}); for (const x of [].concat(k || [])) mark(x); });
    bus.on('play', () => mark('play'));
  } catch { /* stats never get in the way of the game */ }
}

const PLAYING = new Set(['play', 'chimes', 'photo']);   // the game in front of you (not the title, a menu or the map)
const MINUTES = [[60, 'm1'], [300, 'm5'], [900, 'm15'], [1800, 'm30']];

export class Stats {
  constructor(game) {
    this.g = game; this.data = null; this.hello = false; this.t = 0;
    this.id = S.id;   // (made by start.js; kept from here on, so a browser that never gets this far is new each time)
    try { localStorage.setItem('uiuc.sid', S.id); } catch { /* storage full: a new id each visit */ }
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
  // the title is up (main.js): how long that took (from the moment the page opened), and the graphics tier in use
  noteReady() {
    window.__boot.done(); mark('ready');
    const t = performance.now() / 1000;
    mark(S.bg ? 'load-bg' : t < 10 ? 'load10' : t < 20 ? 'load20' : t < 40 ? 'load40' : t < 80 ? 'load80' : 'load-slow');
    const q = this.g.quality && this.g.quality.key; if (q === 'low' || q === 'medium' || q === 'high') mark('q-' + q);
    flush();
  }
  track() {
    // minutes of play: wall-clock time in play with the tab in front (frame dt is capped, so slow devices would under-count)
    const now = performance.now(), d = S.last ? Math.min(2, (now - S.last) / 1000) : 0; S.last = now;
    if (!PLAYING.has(this.g.state) || document.hidden) return;
    S.play += d;
    for (const [sec, k] of MINUTES) if (S.play >= sec) mark(k);
  }
  update(dt) {
    if (REPORT) try { this.track(); } catch { /* never in the way */ }
    const s = this.g.state, inGame = s !== 'title';
    this.t -= dt;
    if (inGame && !this.hello && REPORT) {
      this.hello = true; this.t = 30;
      this.post('/hello').then(d => { if (d) this.data = d; });
      flush();
      return;
    }
    if (this.t > 0 || document.hidden) return;
    this.t = 30;
    flush();
    if (this.hello && REPORT) this.post('/ping').then(d => { if (d) this.data = { ...(this.data || {}), ...d }; });
    else this.refresh();
  }
}
