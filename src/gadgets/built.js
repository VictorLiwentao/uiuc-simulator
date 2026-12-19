// Landmarks built after the load (streaming.js), for the gadgets and the fun:
//   onBuilt(game, fn)          fn(batch) each time a batch of landmark modules is finished (its roofs are in the roof map,
//                              its footprints' drawn roofs filled in, it is shown). streaming.js is set up after the
//                              gadgets and the fun, so this waits for it
//   prefetch(game, x, z, R?)   build what is missing around a spot, without holding the player (a Promise)
//   ready(game, x, z, R?)      is everything around a spot built?
//   batchIds(batch)            the footprint ids a batch replaced (its records' meta.osm)
export function onBuilt(game, fn) {
  const L = game.landmarks; if (!L) return;
  let n = 0;
  const sub = () => {
    if (typeof L.onBuilt === 'function') { L.onBuilt(fn); return; }
    if (++n < 900) requestAnimationFrame(sub);   // (all built at load, nothing streams: nothing to hear)
  };
  if (typeof L.onBuilt === 'function') L.onBuilt(fn); else Promise.resolve().then(sub);
}
export function prefetch(game, x, z, R) {
  const L = game.landmarks;
  if (!L || typeof L.prefetch !== 'function' || !Number.isFinite(x) || !Number.isFinite(z)) return Promise.resolve();
  try { return Promise.resolve(L.prefetch(x, z, R)).catch(() => {}); } catch { return Promise.resolve(); }
}
export function ready(game, x, z, R = 120) {
  const L = game.landmarks;
  return !L || typeof L.ready !== 'function' || L.ready(x, z, R);
}
export function batchIds(batch) {
  const ids = [];
  for (const r of batch || []) for (const id of (r.meta && r.meta.osm) || []) ids.push(id);
  return ids;
}
