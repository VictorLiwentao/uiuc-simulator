// The play counts' queue (what is counted, and the privacy rules: stats.js). One per page load. The start script
// (start.js, inside the page itself) makes it, so a visit that ends before the game's code has arrived counts too; the
// game (stats.js) goes on with the same one.
import { API, REPORT } from './api.js';
import { isTouch } from './config.js';

export const ID = /^[a-z0-9]{12,32}$/;
export const rid = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 2 * n);
const MAX = 40;   // keys per request (the server's limit)

// a touch screen held in one hand, a bigger touch screen, or a computer (the game's own touch test, config.js)
function device() {
  if (!isTouch) return 'desktop';
  return Math.min(screen.width || innerWidth, screen.height || innerHeight) < 600 ? 'phone' : 'tablet';
}

// how far a visit gets: these keys also go per device ("ready@phone"), so drop-off can be told apart by device
const STAGES = new Set(['open', 'code', 'map', 'built', 'ready', 'play', 'm1', 'm5', 'm15', 'm30']);
// nothing else counts until the page has been looked at (start.js seen()): one opened out of sight is not a visit yet
const UNSEEN = new Set(['unseen', 'bot']);

function make() {
  // id: this browser (saved by stats.js once the game has loaded); s: this page load; seen: the page has been on screen
  // (held: what waits for that); left: left before the title; off: nothing more is counted (a crawler)
  const S = { id: '', s: rid(8), dev: device(), sent: new Set(), q: [], held: [], seen: false, left: false, ready: false, bg: false, play: 0, last: 0, off: !REPORT };
  // queue a key, once per page load
  const mark = (k) => {
    if (S.off || !k || S.sent.has(k)) return;
    if (!S.seen && !UNSEEN.has(k)) { S.held.push(k); return; }
    S.sent.add(k); S.q.push(k);
    if (STAGES.has(k)) { S.sent.add(k + '@' + S.dev); S.q.push(k + '@' + S.dev); }
  };
  // send what is queued: with fetch, or with sendBeacon when the page is going away
  const flush = (leaving) => {
    while (REPORT && S.id && S.q.length) {
      const k = S.q.splice(0, MAX), body = JSON.stringify({ id: S.id, s: S.s, k });
      try {
        if (leaving && navigator.sendBeacon && navigator.sendBeacon(API + '/e', body)) continue;
        // (a failed send goes back in the queue for the next one; the server ignores a key it already has)
        fetch(API + '/e', { method: 'POST', body, keepalive: true }).catch(() => { for (const x of k) if (!S.q.includes(x)) S.q.push(x); });
      } catch { /* no network API: just no stats */ }
      if (!leaving) return;
    }
  };
  // a stage of loading: sent at once, as a page may be stopped there without notice
  const reach = (k) => { mark(k); flush(); };
  return { S, mark, flush, reach };
}

const B = window.__boot || (window.__boot = { t0: performance.now() });   // (index.html makes it first)
export const { S, mark, flush, reach } = B.tally || (B.tally = make());
