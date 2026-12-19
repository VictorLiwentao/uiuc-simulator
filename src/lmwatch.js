// Catching up with landmarks built after the start (streaming.js builds most modules after the title, nearest first).
//
// Until a module is built its footprints stand as plain blocks. Building it puts up its own blockers (steps, plazas,
// walls, statues, its trees), may take a footprint's blocker away (kit.uncollideFootprint) and bakes its roofs into the
// roof map. Anything that decided something at load from what stood there (a spawn spot, a lamp post, a door, a pole
// line) decides it again, by one rule that does not depend on the order things were built in:
//
//   settled(game, x, z, r)   every landmark module that draws within r m of (x, z) is built and finished: what is
//                            decided there now is what a build of everything at load decides, and it never changes
//                            again. Until then a decision is provisional, and is worked out again as modules around
//                            it are built.
//   onLandmarks(game, fn, order)
//                            fn(batch, ch) once each batch of modules is finished (streaming.js: roofs merged, heights
//                            filled, shown), lowest order first (doors before the spawn spots that face them).
//                            ch.added: blockers the batch put up; ch.removed: footprint blockers it took away;
//                            ch.trees: trees it planted; ch.near(x, z, r[, what]): did any of that happen within r m
//                            (what: a mask of ch.ADDED, ch.REMOVED, ch.TREES); ch.drawsNear(x, z, r): does a module of
//                            this batch draw within r m (areas.js cells).

const STATE = new WeakMap();
const GC = 32;   // m, the grid ch.near looks things up in

function state(game) {
  const L = game && game.landmarks; if (!L) return null;
  let s = STATE.get(L); if (s) return s;
  const C = game.collision, T = (game.world && game.world._lmTrees) || [];
  s = { L, subs: [], n: C ? C.polys.length : 0, gone: new Set(), nt: T.length, done: new Set((L.list || []).map(r => r.meta.name)), key: '', open: [] };
  if (C) for (const p of C.polys) if (p.removed) s.gone.add(p);
  STATE.set(L, s);
  hook(L, (batch) => {
    for (const r of batch) s.done.add(r.meta.name);
    const ch = changes(game, s, batch);
    for (const sub of s.subs) try { sub.fn(batch, ch); } catch (e) { console.error('landmark catch-up failed', e); }
  });
  return s;
}

// the modules not built and finished yet, with where they draw (null: everywhere). While a build is running, everything
// not finished counts (a module part way through a build has only some of its blockers up); otherwise the ones still
// waiting (a module that failed to build is never coming: it counts as done).
function open(s) {
  const L = s.L, busy = !!(L.busy && L.busy()), key = (L.left ? L.left() : 0) + '|' + busy + '|' + s.done.size;
  if (key === s.key) return s.open;
  s.key = key;
  const names = busy ? (L.registry || []).filter(n => !s.done.has(n)) : (L.plan ? L.plan(0, 0, Infinity).map(m => m.name) : []);
  s.open = names.filter(n => !s.done.has(n)).map(n => { const a = L.areas && L.areas[n]; return a && a[1] ? a[1] : null; });
  return s.open;
}

export function settled(game, x, z, r = 0) {
  const s = state(game); if (!s || !s.L.ready) return true;
  const CELL = s.L.CELL || 120, r2 = r * r;
  for (const c of open(s)) {
    if (!c) return false;
    for (let i = 0; i < c.length; i += 2) {
      const x0 = c[i] * CELL, z0 = c[i + 1] * CELL;
      const dx = Math.max(x0 - x, 0, x - (x0 + CELL)), dz = Math.max(z0 - z, 0, z - (z0 + CELL));
      if (dx * dx + dz * dz <= r2) return false;
    }
  }
  return true;
}

export function onLandmarks(game, fn, order = 0) {
  const s = state(game); if (!s) return;
  s.subs.push({ fn, order });
  s.subs.sort((a, b) => a.order - b.order);   // (stable: equal orders keep the order they signed up in)
}

// streaming.js sets landmarks.onBuilt when it starts, after the systems that watch have started: sign up the moment it
// does (or now, if it already has)
function hook(L, dispatch) {
  if (typeof L.onBuilt === 'function') { L.onBuilt(dispatch); return; }
  Object.defineProperty(L, 'onBuilt', {
    configurable: true, enumerable: true, get: () => undefined,
    set(v) {
      Object.defineProperty(L, 'onBuilt', { value: v, writable: true, configurable: true, enumerable: true });
      if (typeof v === 'function') v(dispatch);
    },
  });
}

const ADDED = 1, REMOVED = 2, TREES = 4;
function changes(game, s, batch) {
  const C = game.collision, L = game.landmarks, names = new Set(batch.map(r => r.meta && r.meta.name));
  const added = [], removed = [], boxes = [];
  if (C) {
    // a module's blockers carry its name (collision.tag while it builds); others' (street furniture, lamps) do not
    for (let i = s.n; i < C.polys.length; i++) { const p = C.polys[i]; if (p.src !== undefined && names.has(p.src) && !p.removed) added.push(p); }
    s.n = C.polys.length;
    for (const p of C.polys) if (p.removed && !s.gone.has(p)) { s.gone.add(p); if (p.rec) removed.push(p); }
  }
  const T = (game.world && game.world._lmTrees) || [], trees = T.slice(s.nt); s.nt = T.length;
  for (const p of added) boxes.push([p.minx, p.minz, p.maxx, p.maxz, ADDED]);
  for (const p of removed) boxes.push([p.minx, p.minz, p.maxx, p.maxz, REMOVED]);
  for (const t of trees) boxes.push([t.x - 0.5, t.z - 0.5, t.x + 0.5, t.z + 0.5, TREES]);
  // boxes by grid cell (a huge one is checked every time)
  const grid = new Map(), big = [];
  boxes.forEach((b, i) => {
    const x0 = Math.floor(b[0] / GC), x1 = Math.floor(b[2] / GC), z0 = Math.floor(b[1] / GC), z1 = Math.floor(b[3] / GC);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 64) { big.push(i); return; }
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 65536 + z; const a = grid.get(k); if (a) a.push(i); else grid.set(k, [i]); }
  });
  const hit = (b, x, z, r, what) => (b[4] & what) && x + r >= b[0] && x - r <= b[2] && z + r >= b[1] && z - r <= b[3]
    && Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])) <= r;
  const near = (x, z, r = 0, what = ADDED | REMOVED | TREES) => {
    if (!boxes.length) return false;
    for (const i of big) if (hit(boxes[i], x, z, r, what)) return true;
    const x0 = Math.floor((x - r) / GC), x1 = Math.floor((x + r) / GC), z0 = Math.floor((z - r) / GC), z1 = Math.floor((z + r) / GC);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) return boxes.some(b => hit(b, x, z, r, what));
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const a = grid.get(gx * 65536 + gz); if (a) for (const i of a) if (hit(boxes[i], x, z, r, what)) return true;
    }
    return false;
  };
  // where the batch's modules draw (areas.js: map cells); a module missing from the table counts as everywhere
  const cells = [], CELL = (L && L.CELL) || 120;
  let everywhere = false;
  for (const n of names) { const a = L && L.areas && L.areas[n]; if (!a || !a[1]) everywhere = true; else cells.push(a[1]); }
  const drawsNear = (x, z, r = 0) => {
    if (everywhere) return true;
    for (const c of cells) for (let i = 0; i < c.length; i += 2) {
      const x0 = c[i] * CELL, z0 = c[i + 1] * CELL;
      const dx = Math.max(x0 - x, 0, x - (x0 + CELL)), dz = Math.max(z0 - z, 0, z - (z0 + CELL));
      if (dx * dx + dz * dz <= r * r) return true;
    }
    return false;
  };
  return { names, added, removed, trees, boxes, near, drawsNear, ADDED, REMOVED, TREES };
}
