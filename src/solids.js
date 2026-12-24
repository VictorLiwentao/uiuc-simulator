// What the roofs really look like, for everything that flies or stands on them.
//
// Building records carry one OSM height, but the drawn buildings are not flat blocks of that height: houses have pitched
// roofs under a ridge at that height, flat roofs sit 0.8 m below their parapet, and the hand-built landmarks often bear
// no relation to it at all (HERE Champaign's tower rises to 83 m from a footprint tagged 16 m; the C7 deck is drawn at 9 m
// under a 21.5 m tag). Physics that used the tag hovered over every pitched roof and walked into or through towers.
//
// So once at load the drawn tops are read back from the GPU (roofmap.js) and kept per footprint on the same 1.5 m grid:
// rec.hf = { gx0, gz0, w, d, a } with a[(gz - gz0) * w + (gx - gx0)] the drawn top in centimetres above -20 m (0: nothing
// drawn there, or nothing above 1.2 m: a courtyard, a plaza). The footprint is dilated by one cell so a point on the
// outline still finds the roof beside it. rec.top is the highest cell. Records without rec.hf keep the old flat block.
//
//   cellTop(rec, gx, gz)              drawn top of one cell (0 where open)
//   topAt(rec, x, z)                  the surface you stand on: smooth over slopes, sharp at cliffs
//   pushOut(rec, x, z, r, y0)         push a body (circle r, feet y0) out of the solid parts: [x, z, nx, nz, wallTop] | null
//   rayHit(rec, o, d, t0, t1, mh)     first solid hit of a ray inside the footprint: { t, nx, ny, nz, top } | null
export const CELL = 1.5;
const OPEN = 1.2, LIFT = 20;
const CLIFF = 1.6;   // neighbouring cells further apart than this are a wall, not a slope (a 45° roof rises 1.5 m a cell)
let LOW = 1; while (LOW / 100 - LIFT < OPEN) LOW++;   // (what counts as nothing drawn, as roofmap.js stores it: cm above -LIFT)

const pipRings = (x, z, outer, holes) => {
  let ins = false;
  for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
    const xi = outer[i][0], zi = outer[i][1], xj = outer[j][0], zj = outer[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  if (!ins || !holes) return ins;
  for (const h of holes) {
    let inh = false;
    for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
      const xi = h[i][0], zi = h[i][1], xj = h[j][0], zj = h[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inh = !inh;
    }
    if (inh) return false;
  }
  return true;
};
export const insideRec = (rec, x, z) => pipRings(x, z, rec.outer, rec.holes);

// Fill rec.hf for every record that pick(rec) gives a RoofMap for. Returns the bytes kept.
export function fillHeights(records, pick) {
  let bytes = 0;
  const xs = [];
  for (const r of records) {
    const map = pick(r); if (!map || !r.outer || r.outer.length < 3) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of r.outer) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const gx0 = Math.floor(x0 / CELL) - 1, gz0 = Math.floor(z0 / CELL) - 1;
    const w = Math.ceil(x1 / CELL) + 2 - gx0, d = Math.ceil(z1 / CELL) + 2 - gz0;
    const a = new Uint16Array(w * d), ins = new Uint8Array(w * d);
    let nIn = 0, top = 0;
    const rings = [r.outer, ...(r.holes || [])];
    for (let j = 0; j < d; j++) {
      const z = (gz0 + j) * CELL; xs.length = 0;
      for (const ring of rings) for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
        const zi = ring[i][1], zk = ring[k][1];
        if ((zi > z) !== (zk > z)) xs.push(ring[i][0] + (z - zi) * (ring[k][0] - ring[i][0]) / (zk - zi));
      }
      if (xs.length < 2) continue;
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        // (the grid points from one wall to the next, kept inside the box)
        let g0 = Math.ceil(xs[k] / CELL), g1 = Math.ceil(xs[k + 1] / CELL); while (g1 * CELL >= xs[k + 1]) g1--;
        if (g0 < gx0) g0 = gx0; if (g1 >= gx0 + w) g1 = gx0 + w - 1; if (g1 < g0) continue;
        const i0 = j * w + g0 - gx0, i1 = i0 + g1 - g0;
        map.row(gz0 + j, g0, g1, a, i0); nIn += g1 - g0 + 1;
        for (let i = i0; i <= i1; i++) { ins[i] = 1; const v = a[i]; if (v < LOW) a[i] = 0; else if (v > top) top = v; }
      }
    }
    top = top ? top / 100 - LIFT : 0;
    if (!nIn) continue;   // too small for a cell centre: stays a flat block
    // dilate: an outside cell next to the footprint takes its highest inside neighbour, so the outline's edge finds a roof
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i; if (ins[k]) continue;
      let m = 0;
      if (i > 0 && ins[k - 1] && a[k - 1] > m) m = a[k - 1];
      if (i < w - 1 && ins[k + 1] && a[k + 1] > m) m = a[k + 1];
      if (j > 0 && ins[k - w] && a[k - w] > m) m = a[k - w];
      if (j < d - 1 && ins[k + w] && a[k + w] > m) m = a[k + w];
      a[k] = m;
    }
    r.hf = { gx0, gz0, w, d, a }; r.top = top;
    bytes += a.byteLength;
  }
  return bytes;
}

export function cellTop(rec, gx, gz) {
  const H = rec.hf, i = gx - H.gx0, j = gz - H.gz0;
  if (i < 0 || j < 0 || i >= H.w || j >= H.d) return 0;
  const v = H.a[j * H.w + i];
  return v ? v / 100 - LIFT : 0;
}

// the surface at (x, z): bilinear between cell centres, but a neighbour more than CLIFF from the nearest cell is a wall,
// not a slope, and takes the nearest cell's height (so a tower's face stays where its cells end)
export function topAt(rec, x, z) {
  const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const n = cellTop(rec, Math.round(fx), Math.round(fz));
  let v00 = cellTop(rec, ix, iz), v10 = cellTop(rec, ix + 1, iz), v01 = cellTop(rec, ix, iz + 1), v11 = cellTop(rec, ix + 1, iz + 1);
  if (Math.abs(v00 - n) > CLIFF) v00 = n; if (Math.abs(v10 - n) > CLIFF) v10 = n;
  if (Math.abs(v01 - n) > CLIFF) v01 = n; if (Math.abs(v11 - n) > CLIFF) v11 = n;
  return (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
}

// Push a body out of the drawn solid. y0 is the lowest height that counts as "in the way" (callers pass the feet plus a
// little); a cell is a wall when it rises above y0 AND is a cliff, not a slope or a parapet you can step onto.
const _o = [0, 0, 0, 0, 0];
export function pushOut(rec, x, z, r, y0) {
  const ins = insideRec(rec, x, z);
  let hit = false, nx = 0, nz = 0, wallTop = 0;
  if (ins) {
    const here = topAt(rec, x, z);
    if (here > y0 + 0.6) {
      // deep inside the solid (flew into it): out to the nearest free cell or across the outline, whichever is closer
      let best = 1e9, bx = x, bz = z;
      const gx = Math.round(x / CELL), gz = Math.round(z / CELL);
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
        const cx = (gx + i) * CELL, cz = (gz + j) * CELL;
        if (cellTop(rec, gx + i, gz + j) > y0 && insideRec(rec, cx, cz)) continue;
        // nearest point of that free cell, kept r inside it where the cell is big enough
        const m = Math.max(0, CELL / 2 - r);
        const px = Math.max(cx - m, Math.min(cx + m, x)), pz = Math.max(cz - m, Math.min(cz + m, z));
        const dd = (px - x) ** 2 + (pz - z) ** 2; if (dd < best) { best = dd; bx = px; bz = pz; }
      }
      const e = nearestEdge(rec, x, z);
      if (e && (e[2] + r) ** 2 < best) { bx = e[0] + e[3] * r; bz = e[1] + e[4] * r; }
      const L = Math.hypot(bx - x, bz - z) || 1;
      nx = (bx - x) / L; nz = (bz - z) / L; x = bx; z = bz; hit = true; wallTop = here;
    } else {
      // standing on it: step back from neighbouring cells that rise as a wall
      const gx = Math.round(x / CELL), gz = Math.round(z / CELL);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue;
        const t = cellTop(rec, gx + i, gz + j); if (t <= y0) continue;
        const cx = (gx + i) * CELL, cz = (gz + j) * CELL, h = CELL / 2;
        const qx = Math.max(cx - h, Math.min(cx + h, x)), qz = Math.max(cz - h, Math.min(cz + h, z));
        const dx = x - qx, dz = z - qz, dd = Math.hypot(dx, dz);
        if (dd >= r) continue;
        if (t - topAt(rec, qx, qz) < 0.9) continue;                  // a slope or a low step: walk onto it
        if (!insideRec(rec, cx, cz) && !insideRec(rec, qx, qz)) continue;
        const ux = dd > 1e-6 ? dx / dd : -i, uz = dd > 1e-6 ? dz / dd : -j, ul = Math.hypot(ux, uz) || 1;
        x = qx + ux / ul * r; z = qz + uz / ul * r; nx = ux / ul; nz = uz / ul; hit = true; if (t > wallTop) wallTop = t;
      }
    }
  } else {
    // outside: the outline is a wall where the roof just inside it is above y0
    const e = nearestEdge(rec, x, z);
    if (e && e[2] < r) {
      const t = cellTop(rec, Math.round((e[0] - e[3] * 0.6) / CELL), Math.round((e[1] - e[4] * 0.6) / CELL));
      if (t > y0) { x = e[0] + e[3] * r; z = e[1] + e[4] * r; nx = e[3]; nz = e[4]; hit = true; wallTop = t; }
    }
  }
  if (!hit) return null;
  _o[0] = x; _o[1] = z; _o[2] = nx; _o[3] = nz; _o[4] = wallTop;
  return _o;
}

// nearest point on the outline (outer ring and holes): [px, pz, dist, outward nx, outward nz]
const _e = [0, 0, 0, 0, 0];
function nearestEdge(rec, x, z) {
  let best = 1e9, px = 0, pz = 0, ex = 0, ez = 0;
  const rings = rec.holes && rec.holes.length ? [rec.outer, ...rec.holes] : [rec.outer];
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1], dx = ring[i][0] - ax, dz = ring[i][1] - az, L2 = dx * dx + dz * dz || 1e-9;
    let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + t * dx, qz = az + t * dz, dd = Math.hypot(x - qx, z - qz);
    if (dd < best) { best = dd; px = qx; pz = qz; ex = dx; ez = dz; }
  }
  if (best === 1e9) return null;
  const L = Math.hypot(ex, ez) || 1; let nx = ez / L, nz = -ex / L;
  // outward: a step along the normal leaves the footprint
  if (insideRec(rec, px + nx * 0.05, pz + nz * 0.05)) { nx = -nx; nz = -nz; }
  _e[0] = px; _e[1] = pz; _e[2] = best; _e[3] = nx; _e[4] = nz;
  return _e;
}

// First solid hit of o + d t (d normalised) for t in [t0, t1]: the outline's walls exactly, roofs and the faces of higher
// parts (a tower on a podium) to the grid.
export function rayHit(rec, o, d, t0, t1, mh = 0) {
  let best = t1, nx = 0, ny = 0, nz = 0, top = 0, found = false;
  // the outline: a wall where the roof just inside is above the crossing
  const rings = rec.holes && rec.holes.length ? [rec.outer, ...rec.holes] : [rec.outer];
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1], sx = ring[i][0] - ax, sz = ring[i][1] - az, den = d.x * sz - d.z * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - o.x) * sz - (az - o.z) * sx) / den;
    if (t <= Math.max(1e-4, t0 - 1e-3) || t >= best) continue;
    const u = ((ax - o.x) * d.z - (az - o.z) * d.x) / den;
    if (u < 0 || u > 1) continue;
    const y = o.y + d.y * t; if (y < mh) continue;
    const L = Math.hypot(sx, sz) || 1; let ex = sz / L, ez = -sx / L;
    if (ex * d.x + ez * d.z > 0) { ex = -ex; ez = -ez; }
    const hx = o.x + d.x * t, hz = o.z + d.z * t;
    const wt = cellTop(rec, Math.round((hx - ex * 0.6) / CELL), Math.round((hz - ez * 0.6) / CELL));
    if (y >= wt) continue;
    best = t; nx = ex; ny = 0; nz = ez; top = wt; found = true;
  }
  // inside: march the grid for roofs and inner faces
  const step = 0.45;
  let pt = Math.max(t0, 0);
  {
    const x = o.x + d.x * pt, y = o.y + d.y * pt, z = o.z + d.z * pt;
    if (y < cellTop(rec, Math.round(x / CELL), Math.round(z / CELL)) && y > mh && insideRec(rec, x, z) && !found) return null;   // starts inside the solid (the push handles that)
  }
  for (let t = pt + step; t < best + step; t += step) {
    const tt = Math.min(t, best);
    const x = o.x + d.x * tt, y = o.y + d.y * tt, z = o.z + d.z * tt;
    const gx = Math.round(x / CELL), gz = Math.round(z / CELL), ct = cellTop(rec, gx, gz);
    if (y < ct && y > mh && insideRec(rec, x, z)) {
      // came in across the outline: that wall is the edge test's (exact position and normal)
      if (!insideRec(rec, o.x + d.x * pt, o.z + d.z * pt)) break;
      // refine between pt and tt
      let lo = pt, hi = tt;
      for (let k = 0; k < 6; k++) {
        const m = (lo + hi) / 2, mx = o.x + d.x * m, my = o.y + d.y * m, mz = o.z + d.z * m;
        if (my < cellTop(rec, Math.round(mx / CELL), Math.round(mz / CELL)) && my > mh && insideRec(rec, mx, mz)) hi = m; else lo = m;
      }
      if (hi >= best) break;
      const hx = o.x + d.x * hi, hz = o.z + d.z * hi, lx = o.x + d.x * lo, lz = o.z + d.z * lo;
      const hgx = Math.round(hx / CELL), hgz = Math.round(hz / CELL), lgx = Math.round(lx / CELL), lgz = Math.round(lz / CELL);
      const ht = cellTop(rec, hgx, hgz);
      if (hgx === lgx && hgz === lgz) { nx = 0; nz = 0; ny = d.y < 0 ? 1 : -1; }   // through the top (or the underside)
      else if (hgx !== lgx && (hgz === lgz || Math.abs(d.x) >= Math.abs(d.z))) { nx = -Math.sign(d.x); nz = 0; ny = 0; }
      else { nx = 0; nz = -Math.sign(d.z); ny = 0; }
      best = hi; top = ht; found = true;
      break;
    }
    pt = tt;
    if (tt >= best) break;
  }
  if (!found) return null;
  _r.t = best; _r.nx = nx; _r.ny = ny; _r.nz = nz; _r.top = top;
  return _r;
}
const _r = { t: 0, nx: 0, ny: 0, nz: 0, top: 0 };
