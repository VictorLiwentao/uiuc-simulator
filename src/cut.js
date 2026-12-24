// A large flat shape put in order square by square, and its bounds: numbers only (no three.js), so a background thread can
// do it too (ground-worker.js). pieces.js makes the views, one a square.

// P: corners [x, y, z, ...]; I: triangles; size: metres a square; at least `least` triangles or it stays whole.
// Returns { index: the triangles in their new order, null if they stay as they are; list: [{ from, n, x0, x1, y0, y1, z0, z1 }] }.
// Within a square the triangles keep their order.
export function order(P, I, size, least = 0) {
  const n = I.length, S = 3 * size, by = new Map(), key = new Int32Array(n / 3); let nk = 0;
  for (let t = 0; t < n; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, k = Math.floor((P[a] + P[b] + P[c]) / S) * 65536 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / S);
    let e = by.get(k); if (!e) by.set(k, e = { i: nk++, n: 0, at: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }); e.n += 3; key[t / 3] = e.i;
    for (const q of [a, b, c]) { const x = P[q], y = P[q + 1], z = P[q + 2]; if (x < e.x0) e.x0 = x; if (x > e.x1) e.x1 = x; if (y < e.y0) e.y0 = y; if (y > e.y1) e.y1 = y; if (z < e.z0) e.z0 = z; if (z > e.z1) e.z1 = z; }
  }
  const L = [...by.values()];
  if (n < least * 3 || L.length < 2) { let q = null; for (const e of L) q = q ? { ...q, x0: Math.min(q.x0, e.x0), x1: Math.max(q.x1, e.x1), z0: Math.min(q.z0, e.z0), z1: Math.max(q.z1, e.z1) } : { ...e }; return { index: null, list: [q] }; }
  const out = new I.constructor(n); let at = 0; for (const e of L) { e.at = e.from = at; at += e.n; }
  for (let t = 0; t < n; t += 3) { const e = L[key[t / 3]]; out[e.at] = I[t]; out[e.at + 1] = I[t + 1]; out[e.at + 2] = I[t + 2]; e.at += 3; }
  return { index: out, list: L };
}

// The box and the ball round a shape's corners, as three.js works them out: [x0, y0, z0, x1, y1, z1, middle x, y, z, radius]
export function bounds(P) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, r = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  for (let i = 0; i < P.length; i += 3) { const x = cx - P[i], y = cy - P[i + 1], z = cz - P[i + 2]; r = Math.max(r, x * x + y * y + z * z); }
  return [x0, y0, z0, x1, y1, z1, cx, cy, cz, Math.sqrt(r)];
}
