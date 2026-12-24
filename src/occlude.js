// What stands behind a building is not drawn. On Green Street nine out of ten things in front of the camera are: whole
// districts, with their walls, windows and lamps, worked out in full and then painted over.
//
// The skyline test. The campus is a height map: for every 3 m cell, how high solid building fills it (solids.js has every
// footprint's drawn roof; here the lowest of them over the cell and a good metre round it, so a cell never claims more
// than is there). From the camera a ray runs out over that map in each of 1024 directions and notes how steeply it must
// climb to clear everything so far. A thing is hidden when, in every direction its box spans, its top lies under the
// skyline of what stands nearer. No picture is read back from the graphics card, so nothing appears a frame late, and it
// works from the air as from the street.
//
// It hangs on the frustum test (matrices.js), so everything that test sees is covered, moving things too. The
// shadow pass asks another question: can this thing's shadow fall into the view at all (castSeen)? npm run occlusion compares
// all of it with what the graphics card really finds visible; npm run seethrough looks for buildings that are not solid.

import { SEE_THROUGH } from './see-through.js';
const CELL = 3, HF = 1.5, OFF = 40, COLS = 1024, REACH = 560, MAXB = 28, TAU = Math.PI * 2;
export const OCC = { on: true, active: false, fr: null, tested: 0, hidden: 0, open: SEE_THROUGH, log: null };
let G = null;                                   // { x0, z0, w, d (cells), bw, bd (blocks of 8 x 8), at: each block's place in a (0: nothing solid there), a: Uint8 (half metres above -OFF; 0: open), b: each block's highest }
let T = null;                                   // the terrain
let cx = 0, cy = 0, cz = 0, stamp = 1, blind = false;
const cs = new Float32Array(COLS), sn = new Float32Array(COLS);
for (let i = 0; i < COLS; i++) { const a = (i + 0.5) / COLS * TAU - Math.PI; cs[i] = Math.cos(a); sn[i] = Math.sin(a); }
const colAt = new Uint32Array(COLS), colN = new Uint8Array(COLS), colD = new Float32Array(COLS * MAXB), colT = new Float32Array(COLS * MAXB);

// ------------------------------------------------------------------ the height map
const boxOf = (r) => { if (r.bb) return r.bb; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r.outer) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return (r.bb = [x0, z0, x1, z1]); };
// (occluding: a piece at a time, so that it can go on behind the title; until its piece is there, nothing counts as hidden)
export function occluders(records, terrain) { for (const _ of occluding(records, terrain)); return G.a.byteLength + G.at.byteLength + G.b.byteLength; }
export function* occluding(records, terrain) {
  T = terrain; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of records) { const b = boxOf(r); x0 = Math.min(x0, b[0]); z0 = Math.min(z0, b[1]); x1 = Math.max(x1, b[2]); z1 = Math.max(z1, b[3]); }
  x0 = Math.floor(x0 / CELL) - 1; z0 = Math.floor(z0 / CELL) - 1; const w = Math.ceil(x1 / CELL) + 2 - x0, d = Math.ceil(z1 / CELL) + 2 - z0;
  const bw = (w >> 3) + 1, bd = (d >> 3) + 1; G = { x0, z0, w, d, bw, bd, at: new Uint32Array(bw * bd), a: new Uint8Array(64 * 4096), n: 1, b: new Uint8Array(bw * bd), recs: records };
  yield; yield* fill(x0, z0, w, d); G.a = G.a.slice(0, 64 * G.n);
}
// some footprints' roofs changed (a landmark was built): the map round them again
export function reoccluders(recs) {
  if (!G || !recs.length) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of recs) { const b = boxOf(r); x0 = Math.min(x0, b[0]); z0 = Math.min(z0, b[1]); x1 = Math.max(x1, b[2]); z1 = Math.max(z1, b[3]); }
  const a = Math.max(G.x0, Math.floor(x0 / CELL) - 2), b = Math.max(G.z0, Math.floor(z0 / CELL) - 2);
  for (const _ of fill(a, b, Math.min(G.x0 + G.w, Math.ceil(x1 / CELL) + 3) - a, Math.min(G.z0 + G.d, Math.ceil(z1 / CELL) + 3) - b));
}
const BAND = 64;
function* fill(gx0, gz0, w, d) {
  // roofs on their own 1.5 m grid first (the tallest wins where footprints overlap), a band of rows at a time, then the lowest of 7 x 7 for each cell: solids.js spreads a roof one point beyond
  // its outline, and the outline itself may run anywhere between two points
  // (most of the land has no roof on it: only the columns, eight cells wide, that a roof reaches in this band are gone
  // through, and those with a block from before; and the lowest of 7 with a zero among them is zero: one look)
  const X0 = gx0 * 2 - 3, W = w * 2 + 8, HM = Math.min(BAND, d) * 2 + 8, p = new Float32Array(W * HM), q = new Float32Array(w * HM);      // (one working space for all the bands)
  const col = new Uint8Array((w >> 3) + 1), nc = col.length, spans = [];
  for (let bz = gz0; bz < gz0 + d; bz += BAND) {
    const D = Math.min(BAND, gz0 + d - bz), Z0 = bz * 2 - 3, H = D * 2 + 8, wx0 = X0 * HF, wz0 = Z0 * HF, wx1 = wx0 + W * HF, wz1 = wz0 + H * HF;
    p.fill(0); col.fill(0);
    for (const r of G.recs) {
      const b = boxOf(r), h = r.hf; if (!h || r.mh > 0.5 || OCC.open.has(r.id) || b[2] < wx0 || b[0] > wx1 || b[3] < wz0 || b[1] > wz1) continue;
      const xa = Math.max(0, h.gx0 - X0), xb = Math.min(W, h.gx0 + h.w - X0); if (xb <= xa) continue;
      for (let k = Math.max(0, xa - 8 >> 4); k <= Math.min(nc - 1, xb >> 4); k++) col[k] = 1;
      for (let j = Math.max(0, Z0 - h.gz0); j < h.d; j++) {
        const zz = h.gz0 + j - Z0; if (zz >= H) break;
        for (let xx = xa, k = zz * W + xa, n = j * h.w + xa + X0 - h.gx0; xx < xb; xx++, k++, n++) { const v = h.a[n]; if (v) { const t = v / 100 - 20; if (t > p[k]) p[k] = t; } }
      }
    }
    for (let k = 0; k < nc; k++) if (!col[k]) for (let Z = bz - G.z0 >> 3, e = bz + D - 1 - G.z0 >> 3, i0 = gx0 + k * 8 - G.x0 >> 3, i1 = Math.min(G.bw - 1, i0 + 1); Z <= e; Z++) if (G.at[Z * G.bw + i0] || G.at[Z * G.bw + i1]) { col[k] = 1; break; }
    spans.length = 0; for (let k = 0; k < nc; k++) if (col[k]) { const i0 = k * 8, i1 = Math.min(w, i0 + 8), n = spans.length; if (n && spans[n - 1] === i0) spans[n - 1] = i1; else if (i1 > i0) spans.push(i0, i1); }
    // lowest of 7 along x, then along z
    for (let j = 0; j < H; j++) for (let s = 0; s < spans.length; s += 2) for (let i = spans[s], e = spans[s + 1]; i < e; i++) { const k = j * W + i * 2 + 1; if (p[k + 3] === 0) { q[j * w + i] = 0; continue; } let m = 1e9; for (let n = 0; n < 7; n++) if (p[k + n] < m) m = p[k + n]; q[j * w + i] = m; }
    for (let j = 0; j < D; j++) for (let s = 0; s < spans.length; s += 2) for (let i = spans[s], f = spans[s + 1]; i < f; i++) {
      let m = q[(j * 2 + 4) * w + i], v = 0; if (m > 0) for (let n = 0; n < 7; n++) { const v = q[(j * 2 + 1 + n) * w + i]; if (v < m) m = v; }
      if (m > 4.5) { const x = (gx0 + i) * CELL, z = (bz + j) * CELL, g = T ? Math.min(T.height(x, z), T.height(x + CELL, z), T.height(x, z + CELL), T.height(x + CELL, z + CELL)) : 0; v = Math.max(0, Math.min(255, Math.floor((m - 1 + g + OFF) * 2))); }
      const X = gx0 + i - G.x0, Z = bz + j - G.z0, k = (Z >> 3) * G.bw + (X >> 3); let e = G.at[k];
      if (e === 0) { if (v === 0) continue; e = G.at[k] = G.n++; if (64 * G.n > G.a.length) { const a = new Uint8Array(Math.ceil(G.n * 1.3) * 64); a.set(G.a); G.a = a; } }      // (most of the land is open: only blocks with something solid are kept)
      G.a[e * 64 + (Z & 7) * 8 + (X & 7)] = v;
    }
    yield;
  }
  // the highest of each 8 x 8 cells: a ray steps over a whole block that cannot raise its skyline
  const { bw, a, b, at } = G, i0 = (gx0 - G.x0) >> 3, i1 = (gx0 + w - 1 - G.x0) >> 3, j0 = (gz0 - G.z0) >> 3, j1 = (gz0 + d - 1 - G.z0) >> 3;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const e = at[j * bw + i] * 64; let m = 0; if (e) for (let q = e; q < e + 64; q++) if (a[q] > m) m = a[q]; b[j * bw + i] = m; }
  stamp++;
}

// highest ground in a box (the land is lifted under everything as it is drawn)
let tiles = null; const TN = 8;
function groundTop(x0, z0, x1, z1) {
  if (!T || !T.on) return 0; const { nx, nz, dx, h } = T;
  if (!tiles) { const w = Math.ceil(nx / TN), d = Math.ceil(nz / TN), a = new Float32Array(w * d).fill(-1e9); for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) { const k = Math.floor(r / TN) * w + Math.floor(c / TN), v = h[r * nx + c]; if (v > a[k]) a[k] = v; } tiles = { w, d, a }; }
  const cl = (v, n) => Math.max(0, Math.min(n - 1, v)), f = (v, o, n) => cl(Math.floor((v - o) / dx - 0.5), n);
  let c0 = f(x0, T.x0, nx), c1 = cl(f(x1, T.x0, nx) + 1, nx), r0 = f(z0, T.z0, nz), r1 = cl(f(z1, T.z0, nz) + 1, nz), m = -1e9;
  if ((c1 - c0) * (r1 - r0) < 100) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const v = h[r * nx + c]; if (v > m) m = v; } return m; }
  c0 = c0 / TN | 0; c1 = c1 / TN | 0; r0 = r0 / TN | 0; r1 = r1 / TN | 0;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const v = tiles.a[r * tiles.w + c]; if (v > m) m = v; } return m;
}

// ------------------------------------------------------------------ a frame
const cellAt = (x, z) => { const i = Math.floor(x / CELL) - G.x0, j = Math.floor(z / CELL) - G.z0; return i < 0 || j < 0 || i >= G.w || j >= G.d ? 0 : G.a[G.at[(j >> 3) * G.bw + (i >> 3)] * 64 + (j & 7) * 8 + (i & 7)]; };
OCC.solidTo = (x, z) => { const v = G ? cellAt(x, z) : 0; return v ? v / 2 - OFF : -1e9; };      // (how high the map says it is solid there, in the land's own heights)
// is the camera inside a building, or in the skin of one (the map's solid starts a few metres in from the walls)?
const SKIN = 5;   // (cells: a glass front or a porch can be this deep before the solid part starts)
let inX = 0, inZ = 0, inY = 0, inAt = 0, inIs = false;
function within(x, z) {
  if (inAt === stamp && inX === x && inZ === z && inY === cy) return inIs; inX = x; inZ = z; inY = cy; inAt = stamp; inIs = false; let close = false, skin = false;
  for (let j = -SKIN; j <= SKIN && !skin; j++) for (let i = -SKIN; i <= SKIN; i++) { const v = cellAt(x + i * CELL, z + j * CELL); if (v > 0 && v / 2 - OFF > cy - 3) { close = true; if (i * i <= 1 && j * j <= 1) { skin = true; break; } } }
  if (!close) return false;
  for (const r of G.recs) {
    const b = boxOf(r); if (x < b[0] - 0.6 || x > b[2] + 0.6 || z < b[1] - 0.6 || z > b[3] + 0.6) continue; const P = r.outer; let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, az] = P[i], [bx, bz] = P[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
      const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (skin && Math.hypot(ax + ex * t - x, az + ez * t - z) < 0.6) return (inIs = true);
    }
    if (c) return (inIs = true);
  }
  return false;
}
// (the camera where the picture will be drawn from; end() once it is)
export function beginOcclusion(camera) {
  OCC.active = false; if (!OCC.on || !G || !T || !T.k) return;
  const e = camera.matrixWorld.elements, nx = e[12], nz = e[14], ny = e[13] + T.ref; if (nx !== cx || ny !== cy || nz !== cz) { cx = nx; cy = ny; cz = nz; stamp++; }      // (standing still: the skyline of the frame before)
  OCC.tested = OCC.hidden = 0; OCC.fr = null;
  blind = cy < T.height(cx, cz) - 0.5 || within(cx, cz);      // (inside a building or underground: no telling)
  OCC.active = !blind;
}
export function endOcclusion() { OCC.active = false; OCC.fr = null; CAST.fr = null; wake(); }

function march(c) {
  colAt[c] = stamp; let n = 0, best = -1e9; const b = c * MAXB, dx = cs[c], dz = sn[c], { w, d, a, at, bw } = G, B = G.b, px = cx / CELL - G.x0, pz = cz / CELL - G.z0, ux = dx / CELL, uz = dz / CELL, ex = dx > 0 ? 8 : 0, ez = dz > 0 ? 8 : 0;      // (in cells of the map)
  for (let s = 2; s < REACH; s += s < 80 ? 1.5 : 2.5) {
    const fx = px + ux * s, fz = pz + uz * s; if (fx < 0 || fz < 0 || fx >= w || fz >= d) { if ((fx < 0 && ux <= 0) || (fz < 0 && uz <= 0) || (fx >= w && ux >= 0) || (fz >= d && uz >= 0)) break; continue; }
    const i = fx | 0, j = fz | 0, k = (j >> 3) * bw + (i >> 3), m = B[k];
    if (m === 0 || (m / 2 - OFF - cy) / (m / 2 - OFF > cy ? s : s + 34) <= best) {      // (34 m: the longest way through a block)
      const qx = ((i & ~7) + ex - fx) / (ux || 1e-9), qz = ((j & ~7) + ez - fz) / (uz || 1e-9), q = qx < qz ? qx : qz; if (q > 1.5) s += q - (s < 80 ? 1.5 : 2.5) + 0.05; continue;
    }
    const v = a[at[k] * 64 + (j & 7) * 8 + (i & 7)]; if (v === 0) continue;
    const t = (v / 2 - OFF - cy) / s; if (t <= best + 0.004) continue;
    best = t; if (n < MAXB) { colD[b + n] = s; colT[b + n] = t; n++; } else break;
  }
  colN[c] = n;
}
// is the box (world, before the land is lifted; top: its highest point with the land under it) behind the skyline?
function behind(x0, z0, x1, z1, top, k) {
  const far = Math.max(Math.abs(x0 - cx), Math.abs(x1 - cx)) + Math.max(Math.abs(z0 - cz), Math.abs(z1 - cz)), m = 0.5 + far * 0.0065; x0 -= m; z0 -= m; x1 += m; z1 += m;
  if (cx > x0 && cx < x1 && cz > z0 && cz < z1) return false;
  const mx = (x0 + x1) / 2 - cx, mz = (z0 + z1) / 2 - cz, am = Math.atan2(mz, mx); let lo = 0, hi = 0;
  for (let i = 0; i < 4; i++) { const px = (i & 1 ? x1 : x0) - cx, pz = (i & 2 ? z1 : z0) - cz, a = Math.atan2(mx * pz - mz * px, mx * px + mz * pz); if (a < lo) lo = a; if (a > hi) hi = a; }
  const c0 = Math.floor((am + lo + Math.PI) / TAU * COLS), c1 = Math.floor((am + hi + Math.PI) / TAU * COLS), rise = top - cy; let any = false;
  const look = (cc) => {
    const c = ((cc % COLS) + COLS) % COLS, ix = 1 / (cs[c] || 1e-9), iz = 1 / (sn[c] || 1e-9);
    let a = (x0 - cx) * ix, b = (x1 - cx) * ix; if (a > b) { const t = a; a = b; b = t; } let e = (z0 - cz) * iz, f = (z1 - cz) * iz; if (e > f) { const t = e; e = f; f = t; }
    if (e > a) a = e; if (f < b) b = f; if (a > b || b < 0) return true;
    if (colAt[c] !== stamp) march(c); const o = c * MAXB; let i = colN[c] - 1; while (i >= 0 && colD[o + i] > a) i--;
    if (i < 0) return false; any = true;
    return (rise > 0 ? rise / a : rise / b) + 0.002 < colT[o + i];
  };
  if (k.occ !== undefined && k.occ >= c0 && k.occ <= c1 && !look(k.occ)) return false;      // (seen there last time: most likely still)
  // coarse to fine: what is in view mostly shows at the first few looks
  for (let st = Math.max(1, (c1 - c0) >> 2); ; st >>= 1) { for (let c = c0; c <= c1; c += st) if (!look(c)) { k.occ = c; return false; } if (st <= 1) break; }
  return any;
}

// matrices.js: an object the camera's frustum holds. k: what is kept for it (k.v: the version of its world matrix), s: its sphere, in the world
export function occluded(o, k, s, src) {
  let b = k.box;
  if (b === undefined || b.v !== k.v || b.src !== src || b.sx !== s.center.x || b.sy !== s.center.y || b.sz !== s.center.z || b.sr !== s.radius) {
    if (b === undefined) b = k.box = { v: 0, src: null, sx: 0, sy: 0, sz: 0, sr: 0, x0: 0, z0: 0, x1: 0, z1: 0, top: 0 };
    b.v = k.v; b.src = src; b.sx = s.center.x; b.sy = s.center.y; b.sz = s.center.z; b.sr = s.radius;
    let x0 = b.sx - b.sr, x1 = b.sx + b.sr, z0 = b.sz - b.sr, z1 = b.sz + b.sr, y1 = b.sy + b.sr;
    const g = o.isInstancedMesh ? (o._ext && o._ext.s === src && o._ext.r === src.radius ? o._ext : null) : o.isSkinnedMesh ? null : o.geometry.boundingBox;
    if (g && g.min && isFinite(g.min.x)) {
      const e = o.matrixWorld.elements, hx = (g.max.x - g.min.x) / 2, hy = (g.max.y - g.min.y) / 2, hz = (g.max.z - g.min.z) / 2, mx = g.min.x + hx, my = g.min.y + hy, mz = g.min.z + hz;
      const X = e[0] * mx + e[4] * my + e[8] * mz + e[12], Y = e[1] * mx + e[5] * my + e[9] * mz + e[13], Z = e[2] * mx + e[6] * my + e[10] * mz + e[14];
      const EX = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz, EY = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz, EZ = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
      x0 = Math.max(x0, X - EX); x1 = Math.min(x1, X + EX); z0 = Math.max(z0, Z - EZ); z1 = Math.min(z1, Z + EZ); y1 = Math.min(y1, Y + EY);
    }
    b.x0 = x0; b.x1 = x1; b.z0 = z0; b.z1 = z1; b.top = y1 + groundTop(x0, z0, x1, z1) + 0.25;
  }
  OCC.tested++; if (!behind(b.x0, b.z0, b.x1, b.z1, b.top, k)) return false; OCC.hidden++; if (OCC.log) OCC.log.push([o, blockers(b)]); return true;
}
// (tools/occlusion-check.mjs: where the buildings stand that hide it, as x, z pairs)
function blockers(b) { const out = [], a0 = Math.atan2((b.z0 + b.z1) / 2 - cz, (b.x0 + b.x1) / 2 - cx), d = Math.hypot((b.x0 + b.x1) / 2 - cx, (b.z0 + b.z1) / 2 - cz), w = Math.atan2(Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2, d); for (let q = -6; q <= 6; q++) { const c = ((Math.floor((a0 + w * q / 6 + Math.PI) / TAU * COLS) % COLS) + COLS) % COLS; if (colAt[c] !== stamp) continue; for (let i = 0; i < colN[c]; i++) { const s = colD[c * MAXB + i]; if (s < d) out.push(cx + cs[c] * s, cz + sn[c] * s); } } return out; }

// The near sun shadow is drawn from the sun's side: what stands behind the player may well throw its shadow into view, so
// all of it was drawn again each frame. Only what can: a thing's shadow lies along the sun's way down from it, and where
// that stretch (its sphere drawn out down to under the lowest land about) misses the view on one side, it cannot be seen.
// wide: the shadow is kept for a few frames (Medium, Low), so the view it is made for is that much wider.
const CAST = { fr: null, on: true, dx: 0, dy: 1, dz: 0, p: new Float32Array(20), wide: 0, tested: 0, skipped: 0 };
OCC.cast = CAST;
const LOW = 30, PAD = 6;      // (metres of land under the caster's foot; how far the land lifts things from where they say they are)
export function beginCast(camera, frustum, dir, wide) {
  CAST.fr = null; if (!OCC.on || !CAST.on || dir.y < 0.02) return;
  const e = camera.matrixWorld.elements, P = camera.projectionMatrix.elements, W = wide * Math.PI / 180, p = CAST.p;
  const ax = Math.min(1.45, Math.atan((1 + Math.abs(P[8])) / P[0]) + W), ay = Math.min(1.45, Math.atan((1 + Math.abs(P[9])) / P[5]) + W);
  // left, right, bottom, top (normals into the view), then behind the camera
  const side = (k, x, y, z) => { const nx = e[0] * x + e[4] * y + e[8] * z, ny = e[1] * x + e[5] * y + e[9] * z, nz = e[2] * x + e[6] * y + e[10] * z; p[k * 4] = nx; p[k * 4 + 1] = ny; p[k * 4 + 2] = nz; p[k * 4 + 3] = -(nx * e[12] + ny * e[13] + nz * e[14]); };
  side(0, Math.cos(ax), 0, -Math.sin(ax)); side(1, -Math.cos(ax), 0, -Math.sin(ax)); side(2, 0, Math.cos(ay), -Math.sin(ay)); side(3, 0, -Math.cos(ay), -Math.sin(ay)); side(4, 0, 0, -1);
  CAST.dx = dir.x; CAST.dy = dir.y; CAST.dz = dir.z; CAST.fr = frustum; CAST.wide = wide; CAST.tested = CAST.skipped = 0;
}
export function castSeen(x, y, z, r) {
  const t = (Math.max(0, y) + r + LOW) / CAST.dy, bx = x - CAST.dx * t, by = y - CAST.dy * t, bz = z - CAST.dz * t, p = CAST.p, R = -(r + PAD + (CAST.wide ? 4 : 0));
  for (let k = 0; k < 20; k += 4) { const a = p[k], b = p[k + 1], c = p[k + 2], d = p[k + 3]; if (a * x + b * y + c * z + d < R && a * bx + b * by + c * bz + d < R) return false; }
  return true;
}
// matrices.js: another frustum than the camera's asks
export function casts(fr, s) { if (CAST.fr !== fr) return true; CAST.tested++; if (castSeen(s.center.x, s.center.y, s.center.z, s.radius)) return true; CAST.skipped++; return false; }
export const castOn = () => CAST.fr !== null;

// ------------------------------------------------------------------ whole groups asleep
// A landmark is up to a few hundred meshes, and three.js walks every one of them each frame: is its matrix still right, is
// it in view, does it throw a shadow. Asked once for the whole of it instead: a group whose box is out of the camera's
// view (or behind buildings), which no shadow in view can come from, sits the frame out (visible is false while the frame is
// drawn, and only then; nothing else in the game sees it). Nothing in such a group moves or shines (npm run occlusion looks).
// roots: the groups. quiet: false while they are still being built (a group's box is taken once it has everything).
const SLEEP = { on: true, down: [], tested: 0, awake: 0, meshes: 0 }; OCC.sleep = SLEEP;
const REST = 6;      // (metres round a group's box)
function boxed(o) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0, ok = true;
  o.updateWorldMatrix(true, true);
  o.traverse((q) => {
    if (q.isLight || q.isSkinnedMesh || q.isLOD || (q.isMesh && !q.frustumCulled)) ok = false; if (!ok || !(q.isMesh || q.isPoints || q.isLine || q.isSprite)) return; n++;
    const g = q.geometry; let s; if (q.boundingSphere !== undefined) { if (q.boundingSphere === null) q.computeBoundingSphere(); s = q.boundingSphere; } else { if (!g.boundingSphere) g.computeBoundingSphere(); s = g.boundingSphere; }
    const e = q.matrixWorld.elements, c = s.center, X = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], Y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], Z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14], r = s.radius * q.matrixWorld.getMaxScaleOnAxis();
    let a = X - r, b = X + r, h = Y + r, l = Y - r, u = Z - r, v = Z + r; const B = q.isInstancedMesh ? null : g.boundingBox;
    if (B && isFinite(B.min.x)) { const hx = (B.max.x - B.min.x) / 2, hy = (B.max.y - B.min.y) / 2, hz = (B.max.z - B.min.z) / 2, mx = B.min.x + hx, my = B.min.y + hy, mz = B.min.z + hz, px = e[0] * mx + e[4] * my + e[8] * mz + e[12], py = e[1] * mx + e[5] * my + e[9] * mz + e[13], pz = e[2] * mx + e[6] * my + e[10] * mz + e[14], ex = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz, ey = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz, ez = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
      a = Math.max(a, px - ex); b = Math.min(b, px + ex); l = Math.max(l, py - ey); h = Math.min(h, py + ey); u = Math.max(u, pz - ez); v = Math.min(v, pz + ez); }
    if (!(b >= a)) { ok = false; return; }
    if (a < x0) x0 = a; if (b > x1) x1 = b; if (l < y0) y0 = l; if (h > y1) y1 = h; if (u < z0) z0 = u; if (v > z1) z1 = v;
  });
  if (!ok || !n) return { ok: false, n: o.children.length };
  x0 -= REST; x1 += REST; z0 -= REST; z1 += REST; y1 += REST;
  return { ok: true, n: o.children.length, m: n, x0, x1, y0, y1, z0, z1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 25, top: y1 + groundTop(x0, z0, x1, z1) + 0.25, k: { occ: undefined } };
}
let built = 0;
export function sleep(roots, fr, camera, focus, sun, shadows, quiet) {
  SLEEP.tested = SLEEP.awake = SLEEP.meshes = 0; if (!OCC.on || !SLEEP.on) return;
  const e = camera.matrixWorld.elements, S = sun.shadow.camera, d = sun.position, t = sun.target.position; let sx = 0, sy = 0, sz = 0, ux = 0, uz = 0, vx = 0, vy = 0, vz = 0;
  if (shadows) { sx = d.x - t.x; sy = d.y - t.y; sz = d.z - t.z; const l = Math.hypot(sx, sy, sz); sx /= l; sy /= l; sz /= l; const h = Math.hypot(sx, sz) || 1; ux = sz / h; uz = -sx / h; vx = sy * uz; vy = sz * ux - sx * uz; vz = -sy * ux; }      // (the map's own axes: env.placeSun)
  const P = fr.planes; let work = 1;
  for (const o of roots) {
    if (!o.visible) continue; let b = o._rest;
    if (b === undefined || b.n !== o.children.length) { if (!quiet || work-- <= 0) { if (b) o._rest = undefined; continue; } b = o._rest = boxed(o); built++; }      // (one a frame)
    if (!b.ok) continue; SLEEP.tested++;
    if (Math.abs(focus.x - b.x) < (b.x1 - b.x0) / 2 + 50 && Math.abs(focus.z - b.z) < (b.z1 - b.z0) / 2 + 50) { SLEEP.awake++; continue; }      // (close by: lamps' own shadows and all)
    let inView = true; for (let k = 0; k < 6; k++) { const n = P[k].normal; if (n.x * b.x + n.y * b.y + n.z * b.z + P[k].constant < -b.r) { inView = false; break; } }
    if (inView && !(OCC.active && behind(b.x0, b.z0, b.x1, b.z1, b.top, b.k))) { SLEEP.awake++; continue; }
    if (shadows) {
      const x = b.x - t.x, y = b.y - t.y, z = b.z - t.z, u = Math.abs(x * ux + z * uz), v = x * vx + y * vy + z * vz, r = b.r;
      if (u < S.right + r && Math.abs(v) < Math.max(S.top, -S.bottom) + r && (CAST.fr === null || castSeen(b.x, b.y, b.z, r))) { SLEEP.awake++; continue; }
    }
    o.visible = false; SLEEP.down.push(o); SLEEP.meshes += b.m; if (OCC.log && inView) o.traverse(q => { if (q.isMesh) OCC.log.push([q, blockers(b)]); });
  }
}
export function wake() { for (const o of SLEEP.down) o.visible = true; SLEEP.down.length = 0; }

// The boxes: three.js works out a box on the way to every sphere and throws it away. Kept here instead (no second pass
// over the vertices, which most meshes let go of once they are on the graphics card).
export function keepBoxes(THREE) {
  const B = THREE.BufferGeometry.prototype, I = THREE.InstancedMesh.prototype, stock = B.computeBoundingSphere, stockI = I.computeBoundingSphere, setB = THREE.Box3.prototype.setFromBufferAttribute, M = new THREE.Matrix4(), V = new THREE.Vector3();
  B.computeBoundingSphere = function () {
    const P = this.attributes.position; let first = null;
    if (!this.boundingBox && P && !this.morphAttributes.position) THREE.Box3.prototype.setFromBufferAttribute = function (a) { const r = setB.call(this, a); if (a === P && !first) first = this.clone(); return r; };
    try { stock.call(this); } finally { THREE.Box3.prototype.setFromBufferAttribute = setB; }
    if (first && !this.boundingBox) this.boundingBox = first;
  };
  I.computeBoundingSphere = function () {
    stockI.call(this); const g = this.geometry.boundingSphere, n = this.count; if (!g || !n) { this._ext = null; return; }
    const x = this._ext = { s: this.boundingSphere, r: this.boundingSphere.radius, min: new THREE.Vector3(1e9, 1e9, 1e9), max: new THREE.Vector3(-1e9, -1e9, -1e9) };
    for (let i = 0; i < n; i++) { this.getMatrixAt(i, M); V.copy(g.center).applyMatrix4(M); const r = g.radius * M.getMaxScaleOnAxis(); x.min.x = Math.min(x.min.x, V.x - r); x.min.y = Math.min(x.min.y, V.y - r); x.min.z = Math.min(x.min.z, V.z - r); x.max.x = Math.max(x.max.x, V.x + r); x.max.y = Math.max(x.max.y, V.y + r); x.max.z = Math.max(x.max.z, V.z + r); }
  };
}
