// Downloads that survive a blip. A host can answer 503 for a moment (GitHub Pages does just after a deploy), a phone
// can drop off the network for a second; without a retry that cost a whole building (a code chunk) or the people (a
// data file) until the page was reloaded. Everything the game downloads goes through these two.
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
export const fetchJSON = (url, opts) => fetchRetry(url, opts).then(r => r.json());
export const fetchBuffer = (url, opts) => fetchRetry(url, opts).then(r => r.arrayBuffer());
export const fetchBlob = (url, opts) => fetchRetry(url, opts).then(r => r.blob());

// A lazily loaded module: load is `() => import('./x.js')`, base the caller's import.meta.url. A browser that keeps
// a failed module fetch in its module map (Chrome re-fetches; older engines may not) would fail every retry at once,
// so the last try asks for the same file under a fresh query (its own imports still resolve to the shared copies).
export async function importRetry(load, base, tries = TRIES) {
  let err;
  for (let i = 0; i < tries; i++) {
    if (i) await wait(BACKOFF * i);
    try {
      if (i === tries - 1 && base) {
        const m = /import\(\s*(["'`])([^"'`]+)\1\s*\)/.exec(String(load));
        if (m) return await import(/* @vite-ignore */ new URL(m[2], base).href + '?retry=' + i);
      }
      return await load();
    } catch (e) { err = e; if (!/fetch|load|import|network/i.test(String(e && e.message))) break; }   // a bug in the module itself: no use asking again
  }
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
