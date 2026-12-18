// The offline cache for the Home Screen app (a service worker). tools/build.mjs writes dist/sw.js from this file with
// BUILD filled in: the build's id, its entry script and every file it made (path -> a hash of the file's content).
// src/install.js registers it once the game has loaded, on the live site only (or with ?sw); ?nosw takes it away.
//
//  · the game page (index.html): network first, so a new deploy runs on the next load; the copy kept here opens the
//    game when the network is down, or slower than NAV_WAIT
//  · the build's files (assets/*, data/<kind>-<hash>/*, pwa/*.png): cache first, each kept the first time it is
//    fetched (nothing is downloaded ahead: the people alone are 38 MB). Copies are kept by content, not by name, so a
//    file that didn't change survives a deploy even when its folder's name did; files the running build doesn't have
//    any more are pruned when it takes over
//  · everything else is never touched: other sites (the stats server, multiplayer relays, the weather), other pages
//    here, anything not from this build, ranges, and anything that isn't a GET
const BUILD = /*BUILD*/{ id: 'dev', entry: '', files: {} }/*END*/;
const FILES = 'uiuc-files-v1', PAGE = 'uiuc-page-v1', NAV_WAIT = 3000;
const scope = new URL(self.registration.scope);
// a file's copy is filed under a name made from its content (never fetched: there is nothing at that address)
const key = (h) => scope.href + '.sw/' + h;
// a URL's path inside the game, or null when it isn't ours
const rel = (u) => (u.origin === scope.origin && u.pathname.startsWith(scope.pathname) ? decodeURIComponent(u.pathname.slice(scope.pathname.length)) : null);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let filesP = null;   // the files' cache, opened once (every file the game asks for looks in it)
const files = () => filesP || (filesP = caches.open(FILES).catch((e) => { filesP = null; throw e; }));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(keepPage().catch(() => {}));   // (offline, it is kept on the next load instead)
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('uiuc-') && k !== FILES && k !== PAGE) await caches.delete(k);
    const want = new Set(Object.values(BUILD.files)), c = await caches.open(FILES);
    for (const r of await c.keys()) if (!want.has(r.url.slice(r.url.lastIndexOf('/') + 1))) await c.delete(r);
    await self.clients.claim();
  })());
});

let off = false;   // ?nosw: unregistered; until its pages close it keeps nothing and stays out of the way
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (off || req.method !== 'GET') return;
  const url = new URL(req.url), path = rel(url);
  if (path === null) return;
  if (req.mode === 'navigate') { if (path === '' || path === 'index.html') e.respondWith(page(e)); return; }
  const h = BUILD.files[path];                  // (a ?retry= query is the same file)
  if (h && !req.headers.has('range')) e.respondWith(file(e, h, path));
});

// what this visit downloaded before the worker was there (src/install.js sends the list): keep copies, one at a time,
// from the browser's own cache
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.off) off = true;
  else if (Array.isArray(d.warm)) e.waitUntil(warm(d.warm));
});

// The page: the network's copy if it answers in time (kept for next time), else the kept one.
async function page(e) {
  let done; e.waitUntil(new Promise((r) => { done = r; }));
  const net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
  net.then((r) => (r.ok && !r.redirected ? keepPage(r.clone()) : null)).catch(() => {}).then(done);
  const kept = () => caches.open(PAGE).then((c) => c.match(key('page'))).catch(() => null);
  let res = await Promise.race([net.catch(() => null), sleep(NAV_WAIT).then(() => undefined)]);
  if (res === undefined) { const k = await kept(); if (k) return k; res = await net.catch(() => null); }
  if (res && res.ok) return res.redirected ? fetch(e.request) : res;
  return (await kept()) || res || Response.error();
}

// Keep the page, but only one made by this build (its files are the ones this worker keeps).
async function keepPage(res) {
  if (!res) res = await fetch(scope.href, { cache: 'no-cache', credentials: 'same-origin' });
  if (!res.ok || !/html/.test(res.headers.get('content-type') || '')) return;
  if (BUILD.entry && !(await res.clone().text()).includes(BUILD.entry)) return;
  await (await caches.open(PAGE)).put(key('page'), res);
}

// A file of this build: the kept copy, else the network's (kept as it streams to the page).
async function file(e, h, path) {
  let c = null, hit = null;
  try { c = await files(); hit = await c.match(key(h)); } catch { /* no cache to be had (storage full, private mode): the network */ }
  if (hit) {
    // a copy made under another name (same content, a renamed folder) is handed over as this request's own
    return rel(new URL(hit.url || e.request.url)) === path ? hit : new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: hit.headers });
  }
  const res = await fetch(e.request);
  if (c && res.status === 200 && res.type === 'basic') e.waitUntil(c.put(key(h), res.clone()).catch(() => {}));
  return res;
}

async function warm(urls) {
  const c = await files(), seen = new Set();
  for (const u of urls) {
    let path = null; try { path = rel(new URL(u)); } catch { /* not a URL */ }
    const h = path !== null && BUILD.files[path];
    if (!h || seen.has(h)) continue;
    seen.add(h);
    try {
      if (off) return;
      if (await c.match(key(h))) continue;
      const res = await fetch(scope.href + path, { credentials: 'same-origin' });
      if (res.status === 200 && res.type === 'basic') await c.put(key(h), res);
    } catch { /* kept the next time it is fetched */ }
  }
}
