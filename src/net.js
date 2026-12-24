// Downloads that survive a blip. A host can answer 503 for a moment (GitHub Pages does just after a deploy), a phone
// can drop off the network for a second; without a retry that cost a whole building (a code chunk) or the people (a
// data file) until the page was reloaded. Everything the game downloads goes through these.
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const TRIES = 4, BACKOFF = 600;   // waits 0.6, 1.2 and 1.8 s between tries

// fetch() that retries network errors and 5xx / 429 answers; other 4xx are final (the file is not there). Resolves
// to an ok Response or throws.
export async function fetchRetry(url, opts, tries = TRIES) {
  let err;
  for (let i = 0; i < tries; i++) {
    if (i) await wait(BACKOFF * i);
    try {
      const r = await fetch(url, opts);
      if (r.ok) return r;
      err = new Error(`${url}: HTTP ${r.status}`);
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) { err = e; if (opts && opts.signal && opts.signal.aborted) break; }
  }
  throw err;
}

// A file the title waits for (the campus map: start.js, data.js), over a line that may drop or go quiet. What has
// arrived is kept and only the rest is asked for again, as often as it takes while the page is open: a phone moving
// from Wi-Fi to its own network used to end the whole load. Only an answer that the file is not there (4xx) is final:
// the error thrown then has that .status. Resolves to the bytes.
//   size             how long the file is, when known (a download that stops short of it goes on)
//   onBytes(got)     as it comes in
//   onState(s)       'quiet': nothing came for QUIET ms, or the line dropped: asking again; 'offline': the same, and the
//                    browser says there is no network; 'ok': it is coming in again
const QUIET = 12000;
export async function download(url, { size = 0, onBytes, onState, quiet = QUIET, priority } = {}) {
  let buf = new Uint8Array(size || 1 << 20), got = 0, tries = 0, state = 'ok';
  const say = (s) => { if (s !== state) { state = s; if (onState) onState(s); } };
  for (;;) {
    const ac = new AbortController(), had = got; let timer = 0;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), quiet); };
    try {
      alive();
      const r = await fetch(url, { signal: ac.signal, priority, headers: got ? { Range: `bytes=${got}-` } : {} });
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
      if (got && r.status !== 206) got = 0;   // (a host that sends the whole file again)
      for (const rd = r.body.getReader(); ;) {
        const { done, value } = await rd.read(); if (done) break;
        alive(); say('ok');
        if (got + value.length > buf.length) { const b = new Uint8Array(Math.max(got + value.length, buf.length * 2)); b.set(buf.subarray(0, got)); buf = b; }
        buf.set(value, got); got += value.length;
        if (onBytes) onBytes(got);
        if (size && got >= size) break;   // (all there: no need for the line to say so)
      }
      if (got < size) throw new Error('cut short');
      return buf.subarray(0, got);
    } catch (e) {
      if (e.status === 416 && got && !size) return buf.subarray(0, got);   // (nothing after what we have)
      if (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) throw e;
      tries = got > had ? 1 : tries + 1;   // (it moved: start counting again)
      if (tries > 1 || navigator.onLine === false) say(navigator.onLine === false ? 'offline' : 'quiet');
      await waitOr('online', Math.min(8000, BACKOFF * 2 ** (tries - 1)));
    } finally { clearTimeout(timer); }
  }
}
// a pause of ms, cut short by a window event: waitOr('online', 8000) asks again as soon as the network is back
export const waitOr = (event, ms) => new Promise((r) => { const go = () => { removeEventListener(event, go); r(); }; addEventListener(event, go); setTimeout(go, ms); });

export const fetchJSON = (url, opts) => fetchRetry(url, opts).then(r => r.json());
export const fetchBuffer = (url, opts) => fetchRetry(url, opts).then(r => r.arrayBuffer());
export const fetchBlob = (url, opts) => fetchRetry(url, opts).then(r => r.blob());

// the address a module will come from: load is `() => import('./x.js')`, base the caller's import.meta.url
export function moduleUrl(load, base) { const m = /import\(\s*(["'`])([^"'`]+)\1\s*\)/.exec(String(load)); return m && new URL(m[2], base).href; }

// A lazily loaded module: load is `() => import('./x.js')`, base the caller's import.meta.url. Most browsers remember a
// module that failed to load for as long as the page is open (Chrome until 156, Firefox until 155, every iPhone when a
// file it shares was the one that failed), so each new try asks for the same file under a name not used before (its own
// imports still resolve to the shared copies). A module that has not come after LATE ms counts as a failed try too (a
// line that went quiet gives no error). An error thrown while there is no network has .offline set.
const LATE = 90000;
// A page from before the last update: the files it would still fetch went when the new ones came, so whatever loads from now
// on fails until the page is loaded again. onStale(fn): told once, when a module did not come and the game's own code is gone.
let old = false; const told = [];
export const onStale = (fn) => { told.push(fn); if (old) fn(); };
export async function stale() {
  const F = typeof window !== 'undefined' && window.__FILES; if (old || !F) return old;   // (served from source there is no such list)
  const s = await fetch(F.code, { method: 'HEAD', cache: 'no-store' }).then((r) => r.status, () => 0); if (old || (s !== 404 && s !== 410)) return old;
  old = true; for (const fn of told) fn(); return true;
}
let turn = 0;
export const again = (url) => url + '?retry=' + (++turn);
export async function importRetry(load, base, tries = TRIES) {
  let err;
  for (let i = 0; i < tries; i++) {
    if (i) await wait(BACKOFF * i);
    const fresh = base && (i > 0 || load.failed) && moduleUrl(load, base);
    let timer;
    try {
      return await Promise.race([
        fresh ? import(/* @vite-ignore */ again(fresh)) : load(),
        new Promise((_, no) => { timer = setTimeout(() => no(new Error('import: nothing came')), LATE); })]);
    } catch (e) {
      err = e; if (!/fetch|load|import|network/i.test(String(e && e.message))) break;   // a bug in the module itself: no use asking again
      load.failed = true;   // (the plain name is spent: a later call starts with a fresh one)
    } finally { clearTimeout(timer); }
  }
  if (err && navigator.onLine === false) err.offline = true; else if (load.failed) stale();
  throw err;
}

// An <img> for a texture (what THREE.TextureLoader makes), retried the same way. A browser may remember a failed image,
// so a retry asks under a fresh query. Resolves to the loaded image or rejects after the last try.
export function loadImage(url, tries = TRIES) {
  return new Promise((res, rej) => {
    let i = 0;
    const go = () => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = () => { if (++i >= tries) rej(new Error(url + ': image failed to load')); else setTimeout(go, BACKOFF * i); };
      im.src = i ? url + (url.includes('?') ? '&' : '?') + 'retry=' + i : url;
    };
    go();
  });
}
