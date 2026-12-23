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
// It hangs on the frustum test (matrices.js), so everything that test sees is covered, moving things too. Shadows are
// drawn from the sun's side and never ask. npm run occlusion compares it with what the graphics card really finds visible.

const CELL = 3, HF = 1.5, OFF = 40, COLS = 1024, REACH = 560, MAXB = 28, TAU = Math.PI * 2;
export const OCC = { on: true, active: false, fr: null, tested: 0, hidden: 0, open: new Set(), log: null };
let G = null;                                   // { x0, z0, w, d, a: Uint8 (half metres above -OFF; 0: open) }
let T = null;                                   // the terrain
let cx = 0, cy = 0, cz = 0, stamp = 1, blind = false;
const cs = new Float32Array(COLS), sn = new Float32Array(COLS);
for (let i = 0; i < COLS; i++) { const a = (i + 0.5) / COLS * TAU - Math.PI; cs[i] = Math.cos(a); sn[i] = Math.sin(a); }
const colAt = new Uint32Array(COLS), colN = new Uint8Array(COLS), colD = new Float32Array(COLS * MAXB), colT = new Float32Array(COLS * MAXB);

// ------------------------------------------------------------------ the height map
const boxOf = (r) => { if (r.bb) return r.bb; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r.outer) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return (r.bb = [x0, z0, x1, z1]); };
export function occluders(records, terrain) {
  T = terrain; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of records) { const b = boxOf(r); x0 = Math.min(x0, b[0]); z0 = Math.min(z0, b[1]); x1 = Math.max(x1, b[2]); z1 = Math.max(z1, b[3]); }
  x0 = Math.floor(x0 / CELL) - 1; z0 = Math.floor(z0 / CELL) - 1; const w = Math.ceil(x1 / CELL) + 2 - x0, d = Math.ceil(z1 / CELL) + 2 - z0;
  const bw = (w >> 3) + 1, bd = (d >> 3) + 1; G = { x0, z0, w, d, a: new Uint8Array(w * d), bw, bd, b: new Uint8Array(bw * bd), recs: records };
  fill(x0, z0, w, d); return G.a.byteLength;
}
// some footprints' roofs changed (a landmark was built): the map round them again
export function reoccluders(recs) {
  if (!G || !recs.length) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of recs) { const b = boxOf(r); x0 = Math.min(x0, b[0]); z0 = Math.min(z0, b[1]); x1 = Math.max(x1, b[2]); z1 = Math.max(z1, b[3]); }
  const a = Math.max(G.x0, Math.floor(x0 / CELL) - 2), b = Math.max(G.z0, Math.floor(z0 / CELL) - 2);
  fill(a, b, Math.min(G.x0 + G.w, Math.ceil(x1 / CELL) + 3) - a, Math.min(G.z0 + G.d, Math.ceil(z1 / CELL) + 3) - b);
}
const BAND = 64;
function fill(gx0, gz0, w, d) {
  // roofs on their own 1.5 m grid first (the tallest wins where footprints overlap), a band of rows at a time, then the lowest of 7 x 7 for each cell: solids.js spreads a roof one point beyond
  // its outline, and the outline itself may run anywhere between two points
  const X0 = gx0 * 2 - 3, W = w * 2 + 8;
  for (let bz = gz0; bz < gz0 + d; bz += BAND) {
    const D = Math.min(BAND, gz0 + d - bz), Z0 = bz * 2 - 3, H = D * 2 + 8, p = new Float32Array(W * H), wx0 = X0 * HF, wz0 = Z0 * HF, wx1 = wx0 + W * HF, wz1 = wz0 + H * HF;
    for (const r of G.recs) {
      const b = boxOf(r), h = r.hf; if (!h || r.mh > 0.5 || OCC.open.has(r.id) || b[2] < wx0 || b[0] > wx1 || b[3] < wz0 || b[1] > wz1) continue;
      for (let j = Math.max(0, Z0 - h.gz0); j < h.d; j++) { const zz = h.gz0 + j - Z0; if (zz >= H) break; for (let i = Math.max(0, X0 - h.gx0); i < h.w; i++) { const xx = h.gx0 + i - X0; if (xx >= W) break; const v = h.a[j * h.w + i]; if (v) { const t = v / 100 - 20, k = zz * W + xx; if (t > p[k]) p[k] = t; } } }
    }
    // lowest of 7 along x, then along z
    const q = new Float32Array(w * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) { let m = 1e9; const k = j * W + i * 2 + 1; for (let n = 0; n < 7; n++) if (p[k + n] < m) m = p[k + n]; q[j * w + i] = m; }
    for (let j = 0; j < D; j++) for (let i = 0; i < w; i++) {
      let m = 1e9; for (let n = 0; n < 7; n++) { const v = q[(j * 2 + 1 + n) * w + i]; if (v < m) m = v; }
      let v = 0; if (m > 2.5) { const x = (gx0 + i) * CELL, z = (bz + j) * CELL, g = T ? Math.min(T.height(x, z), T.height(x + CELL, z), T.height(x, z + CELL), T.height(x + CELL, z + CELL)) : 0; v = Math.max(0, Math.min(255, Math.floor((m - 0.3 + g + OFF) * 2))); }
      G.a[(bz + j - G.z0) * G.w + gx0 + i - G.x0] = v;
    }
  }
  // the highest of each 8 x 8 cells: a ray steps over a whole block that cannot raise its skyline
  const { bw, a, b } = G, i0 = (gx0 - G.x0) >> 3, i1 = (gx0 + w - 1 - G.x0) >> 3, j0 = (gz0 - G.z0) >> 3, j1 = (gz0 + d - 1 - G.z0) >> 3;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { let m = 0; for (let y = j * 8, ye = Math.min(G.d, y + 8); y < ye; y++) for (let x = i * 8, xe = Math.min(G.w, x + 8); x < xe; x++) { const v = a[y * G.w + x]; if (v > m) m = v; } b[j * bw + i] = m; }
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
const cellAt = (x, z) => { const i = Math.floor(x / CELL) - G.x0, j = Math.floor(z / CELL) - G.z0; return i < 0 || j < 0 || i >= G.w || j >= G.d ? 0 : G.a[j * G.w + i]; };
// (the camera where the picture will be drawn from; end() once it is)
export function beginOcclusion(camera) {
  OCC.active = false; if (!OCC.on || !G || !T || !T.k) return;
  const e = camera.matrixWorld.elements, nx = e[12], nz = e[14], ny = e[13] + T.ref; if (nx !== cx || ny !== cy || nz !== cz) { cx = nx; cy = ny; cz = nz; stamp++; }      // (standing still: the skyline of the frame before)
  OCC.tested = OCC.hidden = 0; OCC.fr = null;
  const v = cellAt(cx, cz); blind = (v > 0 && v / 2 - OFF > cy - 0.5) || cy < T.height(cx, cz) - 0.5;      // (inside a building or underground: no telling)
  OCC.active = !blind;
}
export function endOcclusion() { OCC.active = false; OCC.fr = null; }

function march(c) {
  colAt[c] = stamp; let n = 0, best = -1e9; const b = c * MAXB, dx = cs[c], dz = sn[c], { w, d, a, bw } = G, B = G.b, px = cx / CELL - G.x0, pz = cz / CELL - G.z0, ux = dx / CELL, uz = dz / CELL, ex = dx > 0 ? 8 : 0, ez = dz > 0 ? 8 : 0;      // (in cells of the map)
  for (let s = 2; s < REACH; s += s < 80 ? 1.5 : 2.5) {
    const fx = px + ux * s, fz = pz + uz * s; if (fx < 0 || fz < 0 || fx >= w || fz >= d) { if ((fx < 0 && ux <= 0) || (fz < 0 && uz <= 0) || (fx >= w && ux >= 0) || (fz >= d && uz >= 0)) break; continue; }
    const i = fx | 0, j = fz | 0, m = B[(j >> 3) * bw + (i >> 3)];
    if (m === 0 || (m / 2 - OFF - cy) / (m / 2 - OFF > cy ? s : s + 34) <= best) {      // (34 m: the longest way through a block)
      const qx = ((i & ~7) + ex - fx) / (ux || 1e-9), qz = ((j & ~7) + ez - fz) / (uz || 1e-9), q = qx < qz ? qx : qz; if (q > 1.5) s += q - (s < 80 ? 1.5 : 2.5) + 0.05; continue;
    }
    const v = a[j * w + i]; if (v === 0) continue;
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
