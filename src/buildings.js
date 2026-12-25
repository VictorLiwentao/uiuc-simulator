// Procedural buildings: every OSM footprint extruded, batched into 250 m chunks, one facade shader for all.
// The facade shader paints brick (several bonds), stone, siding or panels, and windows set back in a reveal that look
// into fake rooms (interior mapping: floor, ceiling, walls, furniture, blinds or curtains, lit at night), a door on the
// wall that faces the nearest street, base course, belt course and cornice. Small solid parts (copings and cornices,
// rooftop plant, chimneys, gutters, porches, entrance canopies and steps) are instanced unit boxes, one InstancedMesh
// per chunk and tier behind a distance LOD, so they cost a handful of draw calls and nothing far away.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_ROOF, GLSL_SURFACE, GLSL_WEATHER } from './materials.js';
import { texUniforms } from './textures.js';
import { ring } from './data.js';
import { initialQuality } from './quality.js';
import { GLSL_ROOMS } from './rooms-glsl.js';
import { GLSL_PANO, blkUniforms } from './block-tex.js';
import { GLSL_EDGES } from './edges-glsl.js';
import { isHallsOwnShop } from './interiors/hall-doors.js';

const CHUNK = 250;
let QKEY = 'high'; try { QKEY = initialQuality().key; } catch (e) { /* keep high */ }
// facade shader detail: 2 rooms with furniture + reveals, 1 rooms and reveals, 0 flat glass (Low; shops are furnished on every setting)
const FQ = QKEY === 'high' ? 2 : QKEY === 'medium' ? 1 : 0;
// detail tiers are hidden beyond these distances from the chunk centre (half a chunk diagonal is ~177 m)
const LOD_FAR = [430, 580, 720][FQ], LOD_NEAR = [270, 310, 350][FQ];

function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function jitter(rgb, k, f) { return rgb.map(c => Math.max(0, Math.min(255, Math.round(c * (1 + (k - 0.5) * f))))); }
function rng(seed) { let s = (Math.floor(seed * 4294967296) >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const q20 = (v) => Math.max(0, Math.min(255, Math.round(v * 20)));

// material code per archetype: 0 brick 1 stone 2 smooth 3 siding
const ARCH_MAT = { campus_brick: 0, campus_brick_arched: 0, tan_brick: 0, limestone: 1, modern_glass: 2, modern_brick: 0, concrete: 2,
  dorm_brick: 0, house: 3, garage: 3, apartments: 0, commercial: 0, sports: 2, industrial: 2, farm: 3, church: 0, greenhouse: 2 };
// door kind per archetype: 1 house door, 2 institutional double door (canopy + steps), 3 shop door, 4 garage door
const DOOR = { house: 1, farm: 1, garage: 4, industrial: 4, commercial: 3, apartments: 2, dorm_brick: 2, church: 2, sports: 2,
  campus_brick: 2, campus_brick_arched: 2, tan_brick: 2, limestone: 2, modern_glass: 2, modern_brick: 2, concrete: 2 };
// traditional campus styles: classical entrances, dormers and chimneys on their hipped roofs
const TRAD = { campus_brick: 1, campus_brick_arched: 1, tan_brick: 1, limestone: 1 };
const HOUSE_BRICK = ['#8e4a37', '#9b5b45', '#7f4a3b', '#a56b52', '#86503f', '#b07a5a'];
// detail colours (sRGB bytes) and codes for the detail shader
const C_UNIT = [170, 172, 170], C_UNIT2 = [138, 144, 148], C_VENT = [70, 72, 74], C_CONC = [172, 167, 158], C_CAP = [104, 102, 98],
  C_WHITE = [236, 234, 228], C_DARKM = [52, 55, 58], C_GUTTER = [84, 80, 74], C_DECK = [128, 104, 80],
  C_DOME = [196, 206, 208];
const K_STONE = 1, K_UNIT = 2, K_BRICK = 3, K_PAINT = 4, K_ROOF = 5, K_CONC = 6, K_DECK = 7, K_DARK = 8;
const NODOOR = [0, 0];

class Builder {
  // growable typed arrays (one entry per vertex): no boxed-number arrays, little garbage at load
  constructor() { this.n = 0; this.cap = 0; this.grow(2048); }
  grow(c) {
    const mk = (T, k, old) => { const a = new T(c * k); if (old) a.set(old); return a; };
    this.pos = mk(Float32Array, 3, this.pos); this.nor = mk(Int8Array, 4, this.nor); this.uv = mk(Float32Array, 2, this.uv);
    // (byte attributes padded to 4: a 3-byte stride makes Metal keep a second, padded copy of the buffer)
    this.wall = mk(Uint8Array, 4, this.wall); this.trim = mk(Uint8Array, 4, this.trim); this.roof = mk(Uint8Array, 4, this.roof);
    this.win = mk(Uint8Array, 4, this.win); this.info = mk(Float32Array, 4, this.info); this.door = mk(Uint16Array, 2, this.door);
    this.cap = c;
  }
  vert(p, n, uv, s) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const i = this.n++, i3 = i * 3, i2 = i * 2, i4 = i * 4;
    const P = this.pos, N = this.nor, W = this.wall, T = this.trim, R = this.roof, w = s.wall, t = s.trim, r = s.roof;
    P[i3] = p[0]; P[i3 + 1] = p[1]; P[i3 + 2] = p[2];
    N[i4] = Math.round(n[0] * 127); N[i4 + 1] = Math.round(n[1] * 127); N[i4 + 2] = Math.round(n[2] * 127);
    this.uv[i2] = uv[0]; this.uv[i2 + 1] = uv[1];
    W[i4] = w[0]; W[i4 + 1] = w[1]; W[i4 + 2] = w[2]; T[i4] = t[0]; T[i4 + 1] = t[1]; T[i4 + 2] = t[2]; R[i4] = r[0]; R[i4 + 1] = r[1]; R[i4 + 2] = r[2];
    const wi = s.win, f = s.info, d = s.door, WI = this.win, F = this.info;
    WI[i4] = wi[0]; WI[i4 + 1] = wi[1]; WI[i4 + 2] = wi[2]; WI[i4 + 3] = wi[3];
    F[i4] = f[0]; F[i4 + 1] = f[1]; F[i4 + 2] = f[2]; F[i4 + 3] = f[3];
    this.door[i2] = d[0]; this.door[i2 + 1] = d[1];
  }
  tri(a, b, c, n, ua, ub, uc, s) {
    // enforce winding so the face points along n
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { this.vert(a, n, ua, s); this.vert(c, n, uc, s); this.vert(b, n, ub, s); }
    else { this.vert(a, n, ua, s); this.vert(b, n, ub, s); this.vert(c, n, uc, s); }
  }
  geometry() {
    // compact vertex format: int8 normals, byte window spec, uint16 door slot
    const n = this.n, A = (arr, k, norm = false) => new THREE.BufferAttribute(arr.slice(0, n * k), k, norm);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', A(this.pos, 3));
    g.setAttribute('normal', A(this.nor, 4, true));
    g.setAttribute('uv', A(this.uv, 2));
    g.setAttribute('aWall', A(this.wall, 4, true));
    g.setAttribute('aTrim', A(this.trim, 4, true));
    g.setAttribute('aRoof', A(this.roof, 4, true));
    g.setAttribute('aWin', A(this.win, 4));
    g.setAttribute('aInfo', A(this.info, 4));
    g.setAttribute('aDoor', A(this.door, 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Instanced unit boxes: 3x4 affine per box (axes X, Y, Z full lengths + centre) and a colour + material code.
class Boxes {
  constructor() { this.m = []; this.c = []; }
  // centre (x, y, z), axes X and Y as full-length vectors, depth sz along X x Y (keeps the basis right-handed)
  add(x, y, z, X, Y, sz, col, code) {
    let zx = X[1] * Y[2] - X[2] * Y[1], zy = X[2] * Y[0] - X[0] * Y[2], zz = X[0] * Y[1] - X[1] * Y[0];
    const l = Math.hypot(zx, zy, zz) || 1; zx *= sz / l; zy *= sz / l; zz *= sz / l;
    this.m.push(X[0], X[1], X[2], Y[0], Y[1], Y[2], zx, zy, zz, x, y, z);
    this.c.push(col[0], col[1], col[2], code);
  }
  // upright box: length sx along the unit direction (ax, az), height sy from y0, depth sz across
  up(x, y0, z, ax, az, sx, sy, sz, col, code) { this.add(x, y0 + sy / 2, z, [ax * sx, 0, az * sx], [0, sy, 0], sz, col, code); }
}

// ---- storefronts on a plain building (streetlife.js draws them on its walls)
// Building number -> [[ax, az, bx, bz]]: the fronts on its walls, in metres; own: building number -> its name, where the
// shop list holds the whole building (a library, a clinic): that one has no shopfront but its own entrance with its name.
function shopFronts(world) {
  const on = new Map(), own = new Map(), S = world.street;
  for (const s of (S && S.shops) || []) {
    const b = world.b[s[9]], name = S.names[s[5]]; if (!b) continue;
    if (isHallsOwnShop(b[7], name)) { own.set(s[9], name); continue; }
    if (!on.has(s[9])) on.set(s[9], []);
    on.get(s[9]).push([s[0] / 10, s[1] / 10, s[2] / 10, s[3] / 10]);
  }
  return { on, own };
}
// the stretches [u0, u1] of the wall a -> b that storefronts take up
function shopSpans(fronts, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), out = [];
  for (const [ax, az, bx, bz] of fronts || []) {
    const u = [[ax, az], [bx, bz]].map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) / L, Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / L]);
    if (u[0][1] > 0.8 || u[1][1] > 0.8 || Math.min(u[0][0], u[1][0]) < -0.8 || Math.max(u[0][0], u[1][0]) > L + 0.8) continue;
    out.push([Math.min(u[0][0], u[1][0]), Math.max(u[0][0], u[1][0])]);
  }
  return out.sort((p, q) => p[0] - q[0]);
}
// The ground-floor windows a storefront covers, or would cut in two, are left out: the strips of the wall (whole window
// bays) drawn with door kind BLANK. du: the wall's door, whose own bay the shader leaves blank already.
const BLANK = 8;
function blankBays(spans, L, win, du) {
  const type = win[3] % 10, sp = win[2] / 20, half = win[1] / 40 + 0.14, out = [];
  if (!spans.length || type > 4.5) return out;           // (blank walls, and shop floors: all glass, fronts and all)
  const add = (u0, u1) => { const p = out[out.length - 1]; if (p && u0 < p[1] + 0.01) p[1] = Math.max(p[1], u1); else out.push([u0, u1]); };
  if (type > 1.5 && type < 3.5) for (const [u0, u1] of spans) add(Math.max(0, u0 - 0.3), Math.min(L, u1 + 0.3));
  else {
    const nb = Math.floor(L / sp), off = (L - nb * sp) / 2;
    for (let k = 0; k < nb; k++) { const c = off + (k + 0.5) * sp; if (spans.some(([u0, u1]) => c + half > u0 - 0.1 && c - half < u1 + 0.1)) add(c - sp / 2, c + sp / 2); }
  }
  return du < 0 ? out : out.flatMap(([u0, u1]) => [[u0, Math.min(u1, du - 1.9)], [Math.max(u0, du + 1.9), u1]]).filter(([u0, u1]) => u1 - u0 > 0.02);
}

function wallsForRing(B, r, y0, y1, s, seed, doorEdge = -1, doorAttr = NODOOR, fronts = null) {
  const n = r.length;
  const inf = [s.info[0], s.info[1], 0, seed];
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: inf, door: NODOOR };
  for (let i = 0; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nrm = [dz / L, 0, -dx / L];
    inf[2] = L; st.door = i === doorEdge ? doorAttr : NODOOR;
    const own = st.door;
    const strip = (u0, u1, door) => {
      if (u1 - u0 < 0.01) return;
      const P = (u, y) => [a[0] + dx * u / L, y, a[1] + dz * u / L]; st.door = door;
      B.tri(P(u0, y0), P(u1, y0), P(u1, y1), nrm, [u0, y0], [u1, y0], [u1, y1], st);
      B.tri(P(u0, y0), P(u1, y1), P(u0, y1), nrm, [u0, y0], [u1, y1], [u0, y1], st);
    };
    let u = 0;
    for (const [u0, u1] of fronts ? blankBays(shopSpans(fronts, a, b), L, s.win, i === doorEdge ? doorAttr[0] / 10 - 0.1 : -1) : []) { strip(u, u0, own); strip(u0, u1, [0, BLANK]); u = u1; }
    strip(u, L, own);
  }
}

// Inner face of a parapet, facing the roof (segment length 0 in the info slot: plain wall, no windows).
function parapetInner(B, r, y0, y1, s, seed) {
  const n = r.length;
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [s.info[0], s.info[1], 0, seed], door: NODOOR };
  for (let i = 0; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nrm = [-dz / L, 0, dx / L];
    const p1 = [a[0], y0, a[1]], p2 = [b[0], y0, b[1]], p3 = [b[0], y1, b[1]], p4 = [a[0], y1, a[1]];
    B.tri(p1, p2, p3, nrm, [L, y0], [0, y0], [0, y1], st);
    B.tri(p1, p3, p4, nrm, [L, y0], [0, y1], [L, y1], st);
  }
}

// the direction of a footprint's longest edge
function mainAxis(outer) {
  let best = 0, ax = 1, az = 0;
  for (let i = 0; i < outer.length; i++) { const a = outer[i], b = outer[(i + 1) % outer.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; ax = (b[0] - a[0]) / L; az = (b[1] - a[1]) / L; } }
  return [ax, az];
}

// A level roof; uv runs along and across the building. code: -1 a dark membrane, GRAVEL stone ballast, PALE a white membrane gone grey.
const GRAVEL = -0.75, PALE = -1.25;
function flatRoof(B, outer, holes, y, s, code = -1) {
  const contour = outer.map(p => new THREE.Vector2(p[0], p[1]));
  const hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
  let tris;
  try { tris = THREE.ShapeUtils.triangulateShape(contour, hs); } catch (e) { return; }
  const all = contour.concat(...hs);
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, y, 0, code], door: NODOOR };
  const up = [0, 1, 0], [ax, az] = mainAxis(outer), uv = (p) => [p.x * ax + p.y * az, p.y * ax - p.x * az];
  for (const t of tris) {
    const a = all[t[0]], b = all[t[1]], c = all[t[2]];
    B.tri([a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], up, uv(a), uv(b), uv(c), st);
  }
}

// Gabled (kind 1) or hipped (kind 2) roof over the oriented bounding box, with soffits, fascia + gutters, rake
// boards, downspouts and (houses) a chimney.
function pitchedRoof(B, obb, eave, rh, kind, s, seed, DX) {
  const [cx, cz, ang, L, W] = obb;
  const o = 0.4;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (u, v, y) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca];
  const hl = L / 2 + o, hw = W / 2 + o;
  const slope = rh / (W / 2);
  const ye = eave - o * slope; const yr = eave + rh;
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, yr, 0, -2], door: NODOOR };
  const face = (pts) => {
    // normal from first three points; uv = (along the eave, up the slope) in metres
    const [a, b, c] = pts;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l); if (n[1] < 0) n = n.map(x => -x);
    let tx = -n[2], tz = n[0]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const sl = Math.max(0.2, Math.hypot(n[0], n[2]));
    const uvs = pts.map(p => [p[0] * tx + p[2] * tz, (p[1] - ye) / sl]);
    for (let i = 1; i < pts.length - 1; i++) B.tri(pts[0], pts[i], pts[i + 1], n, uvs[0], uvs[i], uvs[i + 1], st);
  };
  if (kind === 1) { // gabled: ridge along u
    face([P(-hl, -hw, ye), P(hl, -hw, ye), P(hl, 0, yr), P(-hl, 0, yr)]);
    face([P(-hl, hw, ye), P(hl, hw, ye), P(hl, 0, yr), P(-hl, 0, yr)]);
    // gable ends: wall material; the real eave is flagged (+1000) and the ridge height rides in the door slot
    const ws = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [s.info[0], eave + 1000, W, seed], door: [Math.round(rh * 10) + 1, 9] };
    for (const sgn of [-1, 1]) {
      const u = sgn * L / 2;
      const a = P(u, -W / 2, eave), b = P(u, W / 2, eave), c = P(u, 0, yr);
      const n = [ca * sgn, 0, sa * sgn];
      B.tri(a, b, c, n, [0, eave], [W, eave], [W / 2, yr], ws);
    }
  } else { // hipped
    const rl = Math.max(0, hl - hw);
    face([P(-hl, -hw, ye), P(hl, -hw, ye), P(rl, 0, yr), P(-rl, 0, yr)]);
    face([P(-hl, hw, ye), P(hl, hw, ye), P(rl, 0, yr), P(-rl, 0, yr)]);
    face([P(-hl, -hw, ye), P(-hl, hw, ye), P(-rl, 0, yr)]);
    face([P(hl, -hw, ye), P(hl, hw, ye), P(rl, 0, yr)]);
  }
  // soffit underside so the overhang reads from below
  const sof = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, ye, 0, -1], door: NODOOR };
  const dn = [0, -1, 0];
  const hs = kind === 1 ? L / 2 : hl;   // (under a gable's overhang the rake boards close it)
  const c1 = P(-hs, -hw, ye - 0.02), c2 = P(hs, -hw, ye - 0.02), c3 = P(hs, hw, ye - 0.02), c4 = P(-hs, hw, ye - 0.02);
  B.tri(c1, c2, c3, dn, [0, 0], [1, 0], [1, 1], sof); B.tri(c1, c3, c4, dn, [0, 0], [1, 1], [0, 1], sof);
  if (!DX) return;
  const { far, near } = DX.D, fc = DX.fascia;
  // fascia board + gutter along the eaves (box top flush with the roof edge)
  for (const sv of [-1, 1]) { const p = P(0, sv * (hw + 0.03), 0); far.up(p[0], ye - 0.2, p[2], ca, sa, 2 * hl + 0.06, 0.2, 0.15, fc, K_PAINT); }
  if (kind !== 1) for (const su of [-1, 1]) { const p = P(su * (hl + 0.03), 0, 0); far.up(p[0], ye - 0.2, p[2], -sa, ca, 2 * hw + 0.06, 0.2, 0.15, fc, K_PAINT); }
  else {
    // rake boards up the gable edges, as deep as the overhang: their undersides are its soffit. They lean a little, so
    // that the top stands proud of the tiles at the edge and runs under them further in
    const lean = 0.12, mid = (o + 0.05 - 0.02) / 2, deep = o + 0.05 + 0.02;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const s0 = P(su * (L / 2 + mid), sv * hw, ye), s1 = P(su * (L / 2 + mid), 0, yr);
      const X = [s1[0] - s0[0], s1[1] - s0[1], s1[2] - s0[2]], lx = Math.hypot(...X), xn = X.map(v => v / lx), d = xn[1];
      let Y = [-d * xn[0], 1 - d * xn[1], -d * xn[2]]; const ly = Math.hypot(...Y) || 1; Y = Y.map(v => v / ly);
      const dy = 0.1 + deep / 2 * lean, k = (lx + 0.06) / lx, e = -0.03;   // (6 cm past the eave, up to the ridge and no further)
      far.add((s0[0] + s1[0]) / 2 - Y[0] * dy + xn[0] * e, (s0[1] + s1[1]) / 2 - Y[1] * dy + xn[1] * e, (s0[2] + s1[2]) / 2 - Y[2] * dy + xn[2] * e,
        [X[0] * k, X[1] * k, X[2] * k], [(Y[0] - ca * su * lean) * 0.22, Y[1] * 0.22, (Y[2] - sa * su * lean) * 0.22], deep, fc, K_PAINT);
    }
  }
  if (DX.house) {
    // downspouts at two corners
    for (const sg of [-1, 1]) { const p = P(sg * (L / 2 - 0.15), sg * (W / 2 + 0.1), 0); near.up(p[0], 0, p[2], ca, sa, 0.08, ye - 0.15, 0.08, fc, K_PAINT); }
    // brick chimney through the roof near one gable end, with a concrete cap
    const r = DX.rnd;
    if (r() < 0.72 && L > 5) {
      const uc = (r() < 0.5 ? -1 : 1) * Math.max(0, L / 2 - 0.8 - r() * 1.4), vc = (r() - 0.5) * W * 0.3;
      const p = P(uc, vc, 0), top = yr + 0.55 + r() * 0.5, cw = 0.65 + r() * 0.35;
      far.up(p[0], eave - 0.4, p[2], ca, sa, cw, top - eave + 0.4, 0.62, DX.chimney, K_BRICK);
      near.up(p[0], top, p[2], ca, sa, cw + 0.16, 0.1, 0.78, C_CAP, K_CONC);
    }
  }
}

function ringArea(r) { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; }
function insetRing(r, d) {
  const n = r.length, out = [];
  const s = ringArea(r) > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
    let n1x = (c[1] - p[1]) * s, n1z = -(c[0] - p[0]) * s; const l1 = Math.hypot(n1x, n1z) || 1; n1x /= l1; n1z /= l1;
    let n2x = (q[1] - c[1]) * s, n2z = -(q[0] - c[0]) * s; const l2 = Math.hypot(n2x, n2z) || 1; n2x /= l2; n2z /= l2;
    let mx = n1x + n2x, mz = n1z + n2z; const lm = Math.hypot(mx, mz) || 1; mx /= lm; mz /= lm;
    const k = d / Math.max(0.35, mx * n2x + mz * n2z);
    out.push([c[0] - mx * k, c[1] - mz * k]);
  }
  return out;
}
// Dormers along the slopes of a traditional hipped roof (painted cheeks and front, a dark sash with a cross bar, a small
// gabled cap) and brick chimneys standing on the roof's flat top near the ends of its longest run.
// d: the roof's horizontal run (inset of the flat top), slope 0.62; X: { dormers, sp, chimneys, cheek, glass, roof, brick, cap, rnd }
function roofDormers(D, outer, inner, eave, d, X) {
  const k = 0.62, t0 = Math.max(0.55, d * 0.2), hd = Math.min(1.65, (d - t0 - 0.35) * k);
  if (X.dormers && hd > 1.0) {
    const wd = 1.45, t1 = t0 + hd / k + 0.15, sp = X.sp, m = t1 + wd / 2 + 0.5;
    const yf = eave + t0 * k, y1 = yf + hd, hx = wd / 2 + 0.16, rv = 0.6, lx = Math.hypot(hx, rv);
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 2 * m + 0.5) continue;
      const ax = (b[0] - a[0]) / L, az = (b[1] - a[1]) / L;
      const P = (uu, t) => [a[0] + ax * uu - az * t, a[1] + az * uu + ax * t];   // t: inward from the wall line
      const nD = Math.floor((L - 2 * m) / sp) + 1, u0 = (L - (nD - 1) * sp) / 2;
      for (let j = 0; j < nD; j++) {
        const uu = u0 + j * sp;
        let c = P(uu, (t0 + t1) / 2);
        D.far.up(c[0], yf - 0.3, c[1], ax, az, wd, hd + 0.3, t1 - t0, X.cheek, K_PAINT);
        D.near.up(c[0], y1, c[1], ax, az, wd * 0.5, 0.27, t1 - t0, X.cheek, K_PAINT);
        c = P(uu, t0 - 0.03);
        D.near.up(c[0], yf + 0.22, c[1], ax, az, wd - 0.46, hd - 0.42, 0.06, X.glass, K_DARK);
        c = P(uu, t0 - 0.05);
        D.near.up(c[0], yf + 0.22, c[1], ax, az, 0.06, hd - 0.42, 0.05, X.cheek, K_PAINT);
        D.near.up(c[0], yf + 0.22 + (hd - 0.42) * 0.55, c[1], ax, az, wd - 0.46, 0.05, 0.05, X.cheek, K_PAINT);
        for (const sg of [-1, 1]) {
          const Xv = [ax * sg * hx, -rv, az * sg * hx], Yn = [ax * sg * rv / lx, hx / lx, az * sg * rv / lx];
          c = P(uu + sg * hx / 2, (t0 - 0.18 + t1) / 2);
          D.far.add(c[0] + Yn[0] * 0.06, y1 - 0.04 + rv / 2 + Yn[1] * 0.06, c[1] + Yn[2] * 0.06, Xv, Yn.map(v => v * 0.12), t1 - t0 + 0.18, X.roof, K_ROOF);
        }
      }
    }
  }
  if (!X.chimneys) return;
  let bi = 0, bl = 0;
  for (let i = 0; i < inner.length; i++) { const p = inner[i], q = inner[(i + 1) % inner.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > bl) { bl = l; bi = i; } }
  if (bl < 6) return;
  const p = inner[bi], q = inner[(bi + 1) % inner.length], ax = (q[0] - p[0]) / bl, az = (q[1] - p[1]) / bl;
  const yt = eave + d * k, top = yt + 1.5 + X.rnd() * 0.6;
  for (const t of bl > 45 ? [0.1, 0.36, 0.64, 0.9] : [0.12, 0.88]) {
    const x = p[0] + ax * bl * t - az * 1.1, z = p[1] + az * bl * t + ax * 1.1;
    D.far.up(x, yt - 0.6, z, ax, az, 2.1, top - yt + 0.6, 0.85, X.brick, K_BRICK);
    D.near.up(x, top, z, ax, az, 2.3, 0.16, 1.05, X.cap, K_STONE);
  }
}

// Hipped roof that follows any footprint: slopes from the eave up to an inset ring, flat on top.
function hipRingRoof(B, outer, eave, s, D, fascia, X = null) {
  const A0 = Math.abs(ringArea(outer));
  let d = Math.min(6, Math.sqrt(A0) * 0.16), inner = null;
  for (let tries = 0; tries < 4 && d > 1.2; tries++, d *= 0.7) {
    const cand = insetRing(outer, d);
    const A1 = ringArea(cand);
    if (Math.sign(A1) !== Math.sign(ringArea(outer)) || Math.abs(A1) < A0 * 0.12) continue;
    let ok = true;
    for (let i = 0; i < outer.length && ok; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length], c = cand[i], e = cand[(i + 1) % cand.length];
      if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) ok = false;
    }
    if (ok) { inner = cand; break; }
  }
  if (!inner) return false;
  const rh = d * 0.62, o = 0.35;
  const ov = insetRing(outer, -o);
  const yo = eave - o * 0.62, yt = eave + rh;
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, yt, 0, -2], door: NODOOR };
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const a = [ov[i][0], yo, ov[i][1]], b = [ov[j][0], yo, ov[j][1]], c = [inner[j][0], yt, inner[j][1]], e = [inner[i][0], yt, inner[i][1]];
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    let nx = -(uz * vy), ny = uz * vx - ux * vz, nz = ux * vy; // cross(u, v) with u.y = 0
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const L = Math.hypot(ux, uz);
    const slope = Math.hypot(vx, vy, vz);
    B.tri(a, b, c, [nx, ny, nz], [0, 0], [L, 0], [L, slope], st);
    B.tri(a, c, e, [nx, ny, nz], [0, 0], [L, slope], [0, slope], st);
    if (D && L > 0.5) D.far.up((a[0] + b[0]) / 2, yo - 0.22, (a[2] + b[2]) / 2, ux / L, uz / L, L + 0.1, 0.22, 0.16, fascia, K_PAINT);
  }
  flatRoof(B, inner, [], yt, s, -1);
  if (X && D && d >= 3.4) roofDormers(D, outer, inner, eave, d, X);
  // soffit
  const sof = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, yo, 0, -1], door: NODOOR };
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const a = [outer[i][0], eave - 0.02, outer[i][1]], b = [outer[j][0], eave - 0.02, outer[j][1]], c = [ov[j][0], yo - 0.02, ov[j][1]], e = [ov[i][0], yo - 0.02, ov[i][1]];
    B.tri(a, b, c, [0, -1, 0], [0, 0], [1, 0], [1, 1], sof); B.tri(a, c, e, [0, -1, 0], [0, 0], [1, 1], [0, 1], sof);
  }
  return true;
}

function domeRoof(B, outer, y, s, flatness) {
  let cx = 0, cz = 0; for (const p of outer) { cx += p[0]; cz += p[1]; } cx /= outer.length; cz /= outer.length;
  let A = 0; for (let i = 0; i < outer.length; i++) { const a = outer[i], b = outer[(i + 1) % outer.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const R = Math.sqrt(Math.abs(A / 2) / Math.PI) * 0.92, H = R * flatness;
  const seg = 28, rings = 8;
  const st = { wall: s.wall, trim: s.trim, roof: s.roof, win: s.win, info: [0, y + H, 0, -1], door: NODOOR };
  const pt = (i, j) => { const t = j / rings, th = i / seg * Math.PI * 2; const r = R * Math.cos(t * Math.PI / 2); return [cx + Math.cos(th) * r, y + H * Math.sin(t * Math.PI / 2), cz + Math.sin(th) * r]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    const mid = [(a[0] + c[0]) / 2 - cx, ((a[1] + c[1]) / 2 - y) * (R / Math.max(H, 0.1)) * 0.6, (a[2] + c[2]) / 2 - cz];
    const l = Math.hypot(...mid) || 1; const n = mid.map(v => v / l);
    B.tri(a, b, c, n, [0, 0], [1, 0], [1, 1], st); B.tri(a, c, d, n, [0, 0], [1, 1], [0, 1], st);
  }
  flatRoof(B, outer, [], y, s);
}

function pip(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function rectInside(x, z, ax, az, hx, hz, outer, holes) {
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
    const px = x + ax * hx * su - az * hz * sv, pz = z + az * hx * su + ax * hz * sv;
    if (!pip(px, pz, outer)) return false;
    for (const h of holes) if (pip(px, pz, h)) return false;
  }
  return true;
}

// Copings and cornices along every roof edge, then rooftop plant on bigger roofs.
function flatRoofDetails(D, outer, holes, h, ph, area, opt, rnd) {
  const { far, near } = D;
  for (const r of [outer, ...holes]) {
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.4) continue;
      const ax = dx / L, az = dz / L, nx = az, nz = -ax, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      // coping over the parapet, 5 cm proud of the wall
      far.up(mx - nx * 0.16, h - 0.06, mz - nz * 0.16, ax, az, L + 0.1, 0.17, 0.44, opt.coping, K_STONE);
      // projecting cornice on traditional masonry
      if (opt.cornice > 0 && L > 0.8) far.up(mx + nx * (opt.cornice / 2 - 0.2), h - 0.8, mz + nz * (opt.cornice / 2 - 0.2), ax, az, L + opt.cornice * 2, 0.3, opt.cornice + 0.4, opt.trim, K_STONE);
    }
  }
  if (area < 200 || h < 7) return;
  const [ax, az] = mainAxis(outer);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (const p of outer) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); }
  const y = h - ph, placed = [];
  const tryPlace = (sx, sz, margin) => {
    for (let t = 0; t < 8; t++) {
      const x = minx + rnd() * (maxx - minx), z = minz + rnd() * (maxz - minz);
      const rr = Math.hypot(sx, sz) / 2;
      if (placed.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rr + 0.6)) continue;
      if (!rectInside(x, z, ax, az, sx / 2 + margin, sz / 2 + margin, outer, holes)) continue;
      placed.push([x, z, rr]); return [x, z];
    }
    return null;
  };
  // a stair / lift overrun on big roofs
  if (area > 650 && h > 11 && rnd() < 0.85) {
    const sx = 4 + rnd() * 3, sz = 3.5 + rnd() * 2, sy = 2.8 + rnd() * 0.8;
    const p = tryPlace(sx, sz, 1.5);
    if (p) { far.up(p[0], y, p[1], ax, az, sx, sy, sz, opt.wall, opt.brick ? K_BRICK : K_CONC); far.up(p[0], y + sy, p[1], ax, az, sx + 0.2, 0.14, sz + 0.2, C_CAP, K_STONE); }
  }
  const nU = Math.min(9, 1 + Math.floor(area / 420 * (0.5 + rnd())));
  for (let i = 0; i < nU; i++) {
    const big = rnd() < 0.75;
    const sx = big ? 2.2 + rnd() * 3.2 : 1.0 + rnd() * 0.8, sz = big ? 1.4 + rnd() * 1.4 : 1.0 + rnd() * 0.6, sy = big ? 1.0 + rnd() * 1.1 : 0.7 + rnd() * 0.5;
    const p = tryPlace(sx, sz, 1.2);
    if (!p) continue;
    far.up(p[0], y, p[1], ax, az, sx, sy, sz, big ? C_UNIT : C_UNIT2, K_UNIT);
    // concrete curb under the unit
    near.up(p[0], y, p[1], ax, az, sx + 0.3, 0.18, sz + 0.3, C_CONC, K_CONC);
  }
  // vents and pipes
  const nV = Math.min(8, 1 + Math.floor(area / 300 * rnd()));
  for (let i = 0; i < nV; i++) {
    const s = 0.3 + rnd() * 0.35, p = tryPlace(s, s, 0.8);
    if (p) far.up(p[0], y, p[1], ax, az, s, 0.4 + rnd() * 0.9, s, C_VENT, K_DARK);
  }
  if (area > 1500) bigRoof(D, outer, holes, y, [ax, az], placed, area, opt, rnd);
}

// A big flat roof is furnished in rows along the building: at each bay of a loose grid a rooftop unit, a skylight, a
// vent pipe or (mostly) nothing, and a hatch. All from the building's own seed.
function bigRoof(D, outer, holes, y, [ax, az], placed, area, opt, rnd) {
  const { far, near } = D;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of outer) { const u = p[0] * ax + p[1] * az, v = p[1] * ax - p[0] * az; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const at = (u, v) => [u * ax - v * az, u * az + v * ax], bay = Math.max(13, Math.sqrt(area / 60));
  const nu = Math.max(1, Math.round((u1 - u0) / bay)), nv = Math.max(1, Math.round((v1 - v0) / bay)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
  const lights = rnd() < 0.45, free = (x, z, r) => !placed.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.6);
  let hatch = false;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const k = rnd(), off = rnd() - 0.5, [x, z] = at(u0 + (i + 0.5) * du + off * 2, v0 + (j + 0.5) * dv);
    const [sx, sz, sy] = k < 0.2 ? [2.6 + off * 1.2, 1.7, 1.3 + off * 0.5] : k < 0.5 ? (lights ? [2.5, 1.3, 0.35] : [0.35, 0.35, 0.8 + off * 0.6]) : hatch ? [0, 0, 0] : [0.9, 0.9, 0.4];
    if (!sx || !free(x, z, Math.hypot(sx, sz) / 2) || !rectInside(x, z, ax, az, sx / 2 + 1.2, sz / 2 + 1.2, outer, holes)) continue;
    placed.push([x, z, Math.hypot(sx, sz) / 2]);
    if (k < 0.2) { far.up(x, y, z, ax, az, sx, sy, sz, off > 0 ? C_UNIT : C_UNIT2, K_UNIT); near.up(x, y, z, ax, az, sx + 0.3, 0.18, sz + 0.3, C_CONC, K_CONC); }
    else if (k < 0.5 && lights) { far.up(x, y, z, ax, az, sx, 0.25, sz, C_CAP, K_STONE); far.up(x, y + 0.25, z, ax, az, sx - 0.16, 0.16, sz - 0.16, C_DOME, K_PAINT); }
    else if (k < 0.5) far.up(x, y, z, ax, az, sx, sy, sz, C_VENT, K_DARK);
    else { hatch = true; far.up(x, y, z, ax, az, sx, sy, sz, C_UNIT, K_DARK); }
  }
}

// ---------------------------------------------------------------- entrances: which wall faces the street
function roadIndex(world) {
  const G = 40, cells = new Map(), segs = [];
  const key = (gx, gz) => (gx + 4000) * 8000 + (gz + 4000);
  for (const r of world.roads) {
    const cls = r[0]; if (cls > 4) continue;
    const f = r[2], hw = r[1] / 20;
    for (let i = 0; i + 3 < f.length; i += 2) {
      const x1 = f[i] / 10, z1 = f[i + 1] / 10, x2 = f[i + 2] / 10, z2 = f[i + 3] / 10;
      const id = segs.length / 6; segs.push(x1, z1, x2, z2, cls, hw);
      const gx0 = Math.floor(Math.min(x1, x2) / G), gx1 = Math.floor(Math.max(x1, x2) / G);
      const gz0 = Math.floor(Math.min(z1, z2) / G), gz1 = Math.floor(Math.max(z1, z2) / G);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const k = key(gx, gz); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(id);
      }
    }
  }
  return { G, cells, segs: new Float32Array(segs), key, mark: new Uint32Array(segs.length / 6), stamp: 0, cand: [], best: new Int32Array(10), bestD: new Float32Array(10) };
}
const len2 = (x, z) => Math.sqrt(x * x + z * z);   // (Math.hypot takes ten times as long, and this is asked half a million times)
// extra distance (m) charged for entering from a lesser way, by road class; institutional buildings face paths too
const ROAD_COST = { 1: [0, 0, 10, 30, 6], 2: [0, 0, 8, 0, 4], 3: [0, 0, 12, 4, 10], 4: [3, 0, 0, 30, 30] };
function pickDoor(outer, dk, RI, rnd) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (const p of outer) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); }
  const R = 32, G = RI.G, cand = RI.cand; cand.length = 0;
  const stamp = ++RI.stamp;
  for (let gx = Math.floor((minx - R) / G); gx <= Math.floor((maxx + R) / G); gx++)
    for (let gz = Math.floor((minz - R) / G); gz <= Math.floor((maxz + R) / G); gz++) {
      const c = RI.cells.get(RI.key(gx, gz)); if (!c) continue;
      for (const si of c) if (RI.mark[si] !== stamp) { RI.mark[si] = stamp; cand.push(si); }
    }
  const cost = ROAD_COST[dk === 5 ? 4 : dk];
  const minL = dk === 1 ? 2.4 : dk === 2 ? 4 : dk === 3 ? 3 : 2.8;
  const S = RI.segs, n = outer.length;
  // keep the ~10 segments nearest the footprint centre (by distance plus class cost); edges are scored against those
  const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2, K = 10, best10 = RI.best, bd = RI.bestD; let nb = 0;
  for (const si of cand) {
    const o = si * 6, c = cost[S[o + 4]]; if (c >= 30) continue;
    const x1 = S[o], z1 = S[o + 1], sx = S[o + 2] - x1, sz = S[o + 3] - z1, l2 = sx * sx + sz * sz || 1e-9;
    let t = ((cx - x1) * sx + (cz - z1) * sz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = len2(x1 + sx * t - cx, z1 + sz * t - cz) + c;
    if (nb < K) { best10[nb] = si; bd[nb++] = d; continue; }
    let w = 0; for (let j = 1; j < K; j++) if (bd[j] > bd[w]) w = j;
    if (d < bd[w]) { best10[w] = si; bd[w] = d; }
  }
  cand.length = 0; for (let j = 0; j < nb; j++) cand.push(best10[j]);
  let best = -1, bestS = Infinity, longest = -1, longL = 0;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < minL) continue;
    if (L > longL) { longL = L; longest = i; }
    const nx = dz / L, nz = -dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    for (const si of cand) {
      const o = si * 6, x1 = S[o], z1 = S[o + 1], sx = S[o + 2] - x1, sz = S[o + 3] - z1;
      const l2 = sx * sx + sz * sz || 1e-9;
      let t = ((mx - x1) * sx + (mz - z1) * sz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x1 + sx * t - mx, pz = z1 + sz * t - mz, d = len2(px, pz) || 1e-6;
      if ((px * nx + pz * nz) / d < 0.5) continue;
      const sc = d - S[o + 5] + cost[S[o + 4]] - Math.min(L, 14) * 0.5;
      if (sc < bestS) { bestS = sc; best = i; }
    }
  }
  if (best < 0) best = longest;
  if (best < 0) return null;
  const a = outer[best], b = outer[(best + 1) % n];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  let u = L / 2;
  if (dk === 1) u = Math.min(L - 1.0, Math.max(1.0, L * (0.5 + (rnd() - 0.5) * 0.4)));
  const ax = dx / L, az = dz / L;
  return { i: best, u, L, a, ax, az, nx: az, nz: -ax, x: a[0] + ax * u, z: a[1] + az * u };
}

// The door moves along its wall to where no storefront stands (half: the room its steps and canopy need to each side);
// d.lo, d.hi: how far the wall is free beside it, for the ramp. Where there is no room it stays: behind the shop.
function clearOfShops(d, spans, half) {
  d.lo = 0; d.hi = d.L; if (!spans.length) return d;
  let best = null, p = 0;
  for (const [u0, u1] of [...spans, [d.L, d.L]]) {
    if (u0 - p >= 2 * half) { const u = Math.min(u0 - half, Math.max(p + half, d.u)); if (!best || Math.abs(u - d.u) < Math.abs(best[0] - d.u)) best = [u, p, u0]; }
    p = Math.max(p, u1);
  }
  if (!best) return d;
  [d.u, d.lo, d.hi] = best;
  d.x = d.a[0] + d.ax * d.u; d.z = d.a[1] + d.az * d.u;
  return d;
}

function porch(D, d, rnd, roofCol, eave) {
  const { a, ax, az, nx, nz, L, u: du } = d;
  const pw = Math.min(5.2, Math.max(2.4, L * (0.38 + rnd() * 0.3)));
  if (pw > L - 0.3) return;
  const uc = Math.min(L - pw / 2 - 0.1, Math.max(pw / 2 + 0.1, du));
  const pd = 1.7 + rnd() * 0.6;
  const at = (u, o) => [a[0] + ax * u + nx * o, a[1] + az * u + nz * o];
  const deck = 0.46;
  let c = at(uc, pd / 2); D.near.up(c[0], 0, c[1], ax, az, pw, deck, pd, C_DECK, K_DECK);
  c = at(du, pd + 0.2); D.near.up(c[0], 0, c[1], ax, az, 1.3, 0.23, 0.42, C_CONC, K_CONC);
  // shed roof sloping away from the wall, on two posts
  const len = pd + 0.3, y0 = Math.min(3.22, eave - 0.12), y1 = y0 - 0.26;
  const yPost = y0 + (y1 - y0) * (pd - 0.12) / len - 0.11;
  for (const sg of [-1, 1]) { c = at(uc + sg * (pw / 2 - 0.12), pd - 0.12); D.near.up(c[0], deck, c[1], ax, az, 0.14, yPost - deck, 0.14, C_WHITE, K_PAINT); }
  const Zd = [nx * len, y1 - y0, nz * len], X = [ax * (pw + 0.3), 0, az * (pw + 0.3)];
  let Y = [Zd[1] * X[2] - Zd[2] * X[1], Zd[2] * X[0] - Zd[0] * X[2], Zd[0] * X[1] - Zd[1] * X[0]];
  const yl = Math.hypot(...Y) || 1; Y = Y.map(v => v / yl); if (Y[1] < 0) Y = Y.map(v => -v);
  c = at(uc, len / 2);
  D.far.add(c[0] - Y[0] * 0.06, (y0 + y1) / 2 - Y[1] * 0.06, c[1] - Y[2] * 0.06, X, [Y[0] * 0.13, Y[1] * 0.13, Y[2] * 0.13], Math.hypot(...Zd), roofCol, K_ROOF);
}

function entrance(D, d, yb, opt) {
  const { a, ax, az, nx, nz, u } = d;
  const at = (o) => [a[0] + ax * u + nx * o, a[1] + az * u + nz * o];
  const dw = 2.0;
  // flat canopy over the door
  const cd = opt.resid ? 1.3 : 1.8, cwid = dw + (opt.resid ? 0.9 : 1.6);
  let c = at(cd / 2);
  D.far.up(c[0], yb + 3.18, c[1], ax, az, cwid, 0.28, cd, opt.canopy, opt.canopyK);
  d.name = [yb + 3.45, 0.5, cwid + 0.8, cd - 0.25];                                    // the building's name stands on the canopy
  // steps up to the door: a landing plus one deeper slab per riser
  const n = Math.round(yb / 0.15);
  const sw = dw + 1.3;
  if (n < 1) { leadWalk(D, d, u, 0.05, opt.resid ? 1.6 : 2.2, opt); return; }
  const rise = yb / n;
  for (let i = 0; i < n; i++) {
    const dep = 1.1 + i * 0.34;
    c = at(dep / 2);
    D.near.up(c[0], 0, c[1], ax, az, sw, yb - i * rise, dep, opt.step, opt.stepK);
  }
  const foot = 1.1 + (n - 1) * 0.34;
  apron(d, u, sw + 0.8, foot + 0.2, opt);
  // an accessible ramp beside the steps on the larger entrances, where the wall has room
  let rampSide = 0;
  if (!opt.resid && yb >= 0.24) {
    const rl = Math.min(7.2, yb * 12) + 0.4, need = sw / 2 + 0.25 + rl + 0.6;
    if (u + need < d.hi) rampSide = 1; else if (u - need > d.lo) rampSide = -1;
    if (rampSide) ramp(D, d, rampSide, sw / 2 + 0.25, rl, yb, opt);
  }
  stairSides(D, d, u, sw, yb, n, rise, foot, opt.stepK === K_STONE ? opt.step : null, rampSide);
  leadWalk(D, d, u, foot, Math.min(sw, opt.resid ? 1.6 : 2.4), opt);
}

// Cheek blocks (on masonry steps) and black steel handrails down both sides of a flight: a level run over the landing,
// the slope over the nosings, a short level extension at the foot, posts at the turns. `skip` (+1/-1) leaves that side
// open (a ramp joins there).
function stairSides(D, d, u, sw, yb, n, rise, foot, cheek, skip = 0) {
  const { a, ax, az, nx, nz } = d;
  const P = (uu, o) => [a[0] + ax * uu + nx * o, a[1] + az * uu + nz * o];
  const top = 1.1, H = 0.9, slope = n > 1;
  for (const sd of [-1, 1]) {
    if (sd === skip) continue;
    let ro = sw / 2 - 0.16;
    if (cheek && n >= 2) {
      const c = P(u + sd * (sw / 2 + 0.17), foot / 2);
      D.near.up(c[0], 0, c[1], ax, az, 0.34, yb + 0.14, foot, cheek, K_STONE);
      const k = P(u + sd * (sw / 2 + 0.17), foot / 2);
      D.near.up(k[0], yb + 0.14, k[1], ax, az, 0.42, 0.06, foot + 0.08, cheek, K_STONE);
      ro = sw / 2 - 0.12;
    }
    const uu = u + sd * ro;
    // level over the landing, from the wall to the top nosing
    rail(D, P(uu, 0.25), yb + H, P(uu, top), yb + H);
    post(D, P(uu, 0.3), yb, H); post(D, P(uu, top), yb, H);
    if (slope) {
      const yf = rise;                                     // tread of the lowest step
      rail(D, P(uu, top), yb + H, P(uu, foot), yf + H);
      rail(D, P(uu, foot), yf + H, P(uu, foot + 0.3), yf + H);
      post(D, P(uu, foot + 0.25), 0, yf + H);
      if (foot - top > 1.2) { const m = (top + foot) / 2; post(D, P(uu, m), yb - (m - top) / (foot - top) * (yb - yf), H); }
    } else {
      rail(D, P(uu, top), yb + H, P(uu, top + 0.3), yb + H);
    }
  }
}
const C_RAIL = [34, 36, 38];
// a handrail bar between two ground points at heights y0 and y1
function rail(D, p0, y0, p1, y1, t = 0.05) {
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], dy = y1 - y0, L = Math.hypot(dx, dy, dz); if (L < 0.05) return;
  const h = Math.hypot(dx, dz) || 1e-6;
  const Y = [-dx / h * dy / L * t, h / L * t, -dz / h * dy / L * t];
  D.near.add((p0[0] + p1[0]) / 2, (y0 + y1) / 2, (p0[1] + p1[1]) / 2, [dx, dy, dz], Y, t, C_RAIL, K_DARK);
}
function post(D, p, y0, h) { D.near.add(p[0], y0 + h / 2, p[1], [0.045, 0, 0], [0, h, 0], 0.045, C_RAIL, K_DARK); }

// A concrete ramp along the wall beside the steps (1:12), with a curb and handrails on its open side and a level
// landing at the foot.
function ramp(D, d, sd, u0, rl, yb, opt) {
  const { a, ax, az, nx, nz, u } = d;
  const P = (uu, o) => [a[0] + ax * uu + nx * o, a[1] + az * uu + nz * o];
  const w = 1.5, o = 0.15 + w / 2, run = rl - 0.4, col = opt.stepK === K_STONE ? opt.step : C_CONC, k = opt.stepK;
  const s0 = u + sd * u0, s1 = u + sd * (u0 + run), c = P((s0 + s1) / 2, o);
  apron(d, (s0 + s1) / 2, run + 0.6, 0.15 + w + 0.3, opt);
  if (opt.ramps) opt.ramps.push([+c[0].toFixed(1), +c[1].toFixed(1), d.nx, d.nz]);
  leadWalk(D, d, s1 + sd * 0.75, 0.15, w, opt);
  // the sloped slab: its top runs from the landing height down to the ground
  const X = [ax * sd * run, -yb, az * sd * run], Lx = Math.hypot(run, yb), th = 0.24;
  const Y = [ax * sd * yb / Lx * th, run / Lx * th, az * sd * yb / Lx * th];
  D.near.add(c[0] - Y[0] / 2, yb / 2 - th / 2 + 0.01, c[1] - Y[2] / 2, X, Y, w, col, k);
  // fill under it, so the high end does not float
  const f = P(u + sd * (u0 + run * 0.25), o);
  D.near.up(f[0], 0, f[1], ax, az, run * 0.5, yb * 0.72, w, col, k);
  // curb + rails on the open side
  const oo = 0.15 + w + 0.08;
  rail(D, P(s0, oo), yb + 0.08, P(s1, oo), 0.08, 0.12);
  rail(D, P(s0, oo), yb + 0.9, P(s1, oo), 0.9);
  rail(D, P(s1, oo), 0.9, P(s1 + sd * 0.3, oo), 0.9);
  rail(D, P(s0, oo), yb + 0.9, P(s0 - sd * 0.25, oo), yb + 0.9);
  const np = Math.max(2, Math.ceil(run / 1.8));
  for (let i = 0; i <= np; i++) { const t = i / np; post(D, P(s0 + sd * run * t, oo), 0, yb * (1 - t) + 0.9); }
  // and a rail on the wall side
  rail(D, P(s0, 0.2), yb + 0.9, P(s1, 0.2), 0.9);
}

// A concrete walk from the foot of an entrance straight out to the nearest road or path ahead (when there is one
// within reach and the gap is real). Grass is kept off it (the footprints go to opt.walks).
const C_WALK = [178, 174, 166];
function apron(d, u, w, dep, opt) {
  if (!opt.walks) return;
  const { a, ax, az, nx, nz } = d, P = (uu, o) => [a[0] + ax * uu + nx * o, a[1] + az * uu + nz * o];
  opt.walks.push([P(u - w / 2, 0), P(u + w / 2, 0), P(u + w / 2, dep), P(u - w / 2, dep)].flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]));
}
function leadWalk(D, d, uu, off, width, opt) {
  const RI = opt.RI; if (!RI || !opt.walks) return;
  const { a, ax, az, nx, nz } = d;
  const x0 = a[0] + ax * uu + nx * off, z0 = a[1] + az * uu + nz * off;
  const G = RI.G, S = RI.segs;
  let best = Infinity, si0 = 0;
  const inRoad = (o, x, z) => { const x1 = S[o], z1 = S[o + 1], sx = S[o + 2] - x1, sz = S[o + 3] - z1, q = Math.max(0, Math.min(1, ((x - x1) * sx + (z - z1) * sz) / (sx * sx + sz * sz || 1e-9))); return len2(x1 + sx * q - x, z1 + sz * q - z) < S[o + 5]; };
  for (let t = 0.5; t <= 28 && best === Infinity; t += 0.5) {
    const x = x0 + nx * t, z = z0 + nz * t;
    const cell = RI.cells.get(RI.key(Math.floor(x / G), Math.floor(z / G))); if (!cell) continue;
    for (const si of cell) {
      if (inRoad(si * 6, x, z)) { best = t; si0 = si * 6; break; }
    }
  }
  if (!(best < 28) || best < 1.2) return;
  // where each side of it meets the road's edge: up to the nearer of the two it lies 4 cm up, from there on low enough to
  // run in under the asphalt (a slanting road showed its corner as a spike across the lane)
  const reach = [-1, 1].map(sd => { for (let t = Math.max(0.5, best - 3); t < best + 3; t += 0.1) if (inRoad(si0, x0 + nx * t + ax * sd * width / 2, z0 + nz * t + az * sd * width / 2)) return t; return best; });
  const first = Math.min(...reach, best), len = Math.max(...reach, best) + 0.3, cx = x0 + nx * len / 2, cz = z0 + nz * len / 2, tail = len - first;
  D.near.up(x0 + nx * first / 2, 0, z0 + nz * first / 2, nx, nz, first, 0.04, width, C_WALK, K_CONC);
  D.near.up(x0 + nx * (first + tail / 2), 0, z0 + nz * (first + tail / 2), nx, nz, tail, 0.022, width, C_WALK, K_CONC);
  const hx = nx * len / 2, hz = nz * len / 2, wx = ax * width / 2, wz = az * width / 2;
  const q = [[cx - hx - wx, cz - hz - wz], [cx + hx - wx, cz + hz - wz], [cx + hx + wx, cz + hz + wz], [cx - hx + wx, cz - hz + wz]];
  opt.walks.push(q.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]));
}

// Classical entrance for traditional campus buildings, in dressed stone: pilasters, an entablature and a pediment
// framing the door, or (on long fronts) a pedimented portico on four columns with a stone platform and steps. It is kept
// under the second-floor sills (top); the facade shader leaves the bays beside the door blank (door kind 6).
function frontispiece(D, d, yb, o) {
  const { a, ax, az, nx, nz, u } = d;
  const at = (uu, off) => [a[0] + ax * uu + nx * off, a[1] + az * uu + nz * off];
  const portico = o.portico, half = portico ? 3.5 : 2.05, pw = portico ? 0.62 : 0.45, pd = portico ? 0.62 : 0.24;
  if (u - half - 1.2 < d.lo || u + half + 1.2 > d.hi) return false;
  const yE = Math.min(o.top - 1.55, yb + (portico ? 4.4 : 3.95));      // underside of the entablature
  if (yE < yb + 3.3) return false;
  const S = o.stone, S2 = jitter(o.stone, 0.62, 0.1), off = portico ? 2.6 : pd / 2;
  for (const cu of portico ? [-half, -half / 3, half / 3, half] : [-half, half]) {
    const c = at(u + cu, off);
    D.far.up(c[0], yb, c[1], ax, az, pw, yE - yb, pd, S, K_STONE);                     // shaft
    D.near.up(c[0], yb, c[1], ax, az, pw + 0.18, 0.34, pd + 0.18, S2, K_STONE);         // plinth
    D.near.up(c[0], yE - 0.26, c[1], ax, az, pw + 0.2, 0.26, pd + 0.2, S2, K_STONE);    // capital
  }
  const W = 2 * half + pw + 0.5, dep = portico ? off + pd / 2 + 0.25 : 0.5;
  d.name = [yE + 0.05, 0.52, W - 0.3, dep];                                           // where the building's name goes (streetlife.js): on the frieze
  let c = at(u, dep / 2);
  D.far.up(c[0], yE, c[1], ax, az, W, 0.62, dep, S, K_STONE);                          // architrave + frieze
  c = at(u, (dep + 0.16) / 2);
  D.far.up(c[0], yE + 0.62, c[1], ax, az, W + 0.3, 0.17, dep + 0.16, S2, K_STONE);     // cornice
  // pediment: a stepped tympanum (reads as a triangle) under two raking cornices
  const yP = yE + 0.79, Hp = Math.min(W * 0.21, o.top - yP - 0.12);
  if (Hp > 0.55) {
    const k = 7, td = portico ? 0.3 : 0.26, tOff = portico ? dep - td / 2 - 0.05 : td / 2;
    for (let i = 0; i < k; i++) {
      c = at(u, tOff);
      D.far.up(c[0], yP + i * Hp / k, c[1], ax, az, (W - 0.2) * (1 - (i + 0.6) / k), Hp / k + 0.01, td, S, K_STONE);
    }
    const hx = W / 2 + 0.15, lx = Math.hypot(hx, Hp + 0.05);
    for (const sg of [-1, 1]) {
      const X = [ax * sg * hx, -(Hp + 0.05), az * sg * hx];                             // ridge to eave
      const Y = [ax * sg * (Hp + 0.05) / lx, hx / lx, az * sg * (Hp + 0.05) / lx];      // up, normal to the slope
      const ru = u + sg * hx / 2, ry = yP + (Hp + 0.05) / 2;
      const rd = portico ? dep + 0.16 : 0.42;
      c = at(ru, rd / 2);
      D.far.add(c[0] + Y[0] * 0.1, ry + Y[1] * 0.1, c[1] + Y[2] * 0.1, X, Y.map(v => v * 0.2), rd, S2, K_STONE);
      if (portico) {   // roof over the portico, behind the raking cornice
        c = at(ru, (dep + 0.1) / 2);
        D.far.add(c[0] + Y[0] * 0.24, ry + Y[1] * 0.24, c[1] + Y[2] * 0.24, X, Y.map(v => v * 0.12), dep + 0.1, o.roof, K_ROOF);
      }
    }
  }
  // platform and steps: a portico stands on a stone deck, a frontispiece on a short flight
  if (yb < 0.1) { leadWalk(D, d, u, portico ? off + pd / 2 + 0.3 : 0.3, 3.0, o); return true; }
  const n = Math.max(1, Math.round(yb / 0.15)), rise = yb / n;
  const deck = portico ? off + pd / 2 + 0.6 : 1.1, sw = portico ? W + 0.5 : 2 * half + pw - 0.3;
  for (let i = 0; i < n; i++) {
    const dd = deck + i * 0.36;
    c = at(u, dd / 2);
    D.near.up(c[0], 0, c[1], ax, az, sw, yb - i * rise, dd, o.step, K_STONE);
  }
  const foot = deck + (n - 1) * 0.36;
  apron(d, u, sw + 0.8, foot + 0.2, o);
  let rampSide = 0;
  if (yb >= 0.24) {
    const rl = Math.min(7.2, yb * 12) + 0.4, need = sw / 2 + 0.25 + rl + 0.6;
    if (u + need < d.hi) rampSide = 1; else if (u - need > d.lo) rampSide = -1;
    if (rampSide) ramp(D, d, rampSide, sw / 2 + 0.25, rl, yb, { step: o.step, stepK: K_STONE, walks: o.walks, ramps: o.ramps, RI: o.RI });
  }
  if (!portico) stairSides(D, d, u, sw, yb, n, rise, foot, o.step, rampSide);
  leadWalk(D, d, u, foot, Math.min(sw, 3.0), o);
  return true;
}

// hiddenIds: footprints a landmark draws instead. standIn (Map id -> key): of those, the ones whose landmark is not built
// yet; they are drawn plainly meanwhile (walls and roof: no door, porch or walk, which would outlive the swap), one mesh
// per key, so main.js can take each away the moment its landmark is built.
export function buildBuildings(world, scene, hiddenIds = new Set(), standIn = null) {
  const arch = world.arch;
  const chunks = new Map(), details = new Map(), stands = new Map();
  const records = [];
  const RI = roadIndex(world);
  const fronts = shopFronts(world);
  const walks = [], ramps = [];   // entrance walks and aprons (decimetre rings), kept free of grass; ramp centres
  for (const b of world.b) {
    const [oFlat, hFlat, hdm, mhdm, roofCode, archIdx, nameIdx, id, obb, ov] = b;
    const outer = ring(oFlat);
    const holes = hFlat ? hFlat.map(ring) : [];
    const h = hdm / 10, mh = mhdm / 10;
    let cx = 0, cz = 0; for (const p of outer) { cx += p[0]; cz += p[1]; } cx /= outer.length; cz /= outer.length;
    const rec = { outer, holes, h, mh, id, name: nameIdx >= 0 ? world.names[nameIdx] : null, cx, cz };
    records.push(rec);
    const stand = hiddenIds.has(id) ? (standIn && standIn.get(id)) : null;
    if (hiddenIds.has(id) && !stand) continue;
    const A = arch[archIdx];
    if (A.name === 'commercial' && !stand) rec.shops = true;   // its ground floor is shop windows all round
    const k = hash(id);
    const rnd = rng(hash(id + 'd'));
    const isHouse = A.name === 'house';
    let matCode = ARCH_MAT[A.name] ?? 0;
    let wallHex = (ov && ov.wall) || A.wall[Math.floor(k * A.wall.length) % A.wall.length];
    if (isHouse && !(ov && ov.wall)) { // some houses are brick, a few stucco
      const v = hash(id + 'm');
      if (v < 0.2) { matCode = 0; wallHex = HOUSE_BRICK[Math.floor(v * 31) % HOUSE_BRICK.length]; } else if (v < 0.26) matCode = 2;
    }
    const wall = jitter(hexToRgb(wallHex), hash(id + 'w'), 0.12);
    const trim = hexToRgb((ov && ov.trim) || A.trim);
    const roofRgb = jitter(hexToRgb((ov && ov.roofc) || A.roofc), hash(id + 'r'), 0.15);
    const win = (ov && ov.win) || A.win;
    const floor = (ov && ov.floor) || A.floor;
    const base = Math.min(A.base, h * 0.12);
    let eave = h;
    let rh = 0;
    // houses keep a full storey under the eaves (OSM gives the ridge height; a flatter pitch reads better than squat walls)
    if (obb) { rh = obb[5] / 10; eave = Math.max(mh + (isHouse ? 3.3 : 2.6), h - rh); rh = h - eave; }
    const s = { wall, trim, roof: roofRgb, win: [q20(floor), q20(win[0]), q20(win[1]), win[2] + 10 * matCode], info: [mh + base, eave, 0, 0], door: NODOOR };
    const key = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    let B, D;
    if (stand) { B = stands.get(stand); if (!B) stands.set(stand, B = new Builder()); D = { far: new Boxes(), near: new Boxes() }; }   // (details dropped)
    else {
      B = chunks.get(key); if (!B) { B = new Builder(); chunks.set(key, B); }
      D = details.get(key); if (!D) { D = { far: new Boxes(), near: new Boxes() }; details.set(key, D); }
    }
    const seed = k * 10;
    // entrance on the wall facing the street
    let doorEdge = -1, doorAttr = NODOOR, door = null;
    const dk0 = stand ? 0 : DOOR[A.name] || 0;
    if (dk0 && mh < 0.5 && h > 2.4) {
      door = pickDoor(outer, dk0, RI, rnd);
      if (door) {
        const own = fronts.own.get(records.length - 1), spans = shopSpans(fronts.on.get(records.length - 1), door.a, outer[(door.i + 1) % outer.length]);
        if (dk0 !== 3 || own) clearOfShops(door, spans, dk0 === 1 ? 1.2 : dk0 === 2 ? 2.7 : 1.6); else { door.lo = 0; door.hi = door.L; }
        const dk = dk0 === 4 && door.L >= 6.2 ? 5 : dk0;
        doorEdge = door.i; doorAttr = [Math.round(door.u * 10) + 1, dk];
        rec.door = [+door.x.toFixed(2), +door.z.toFixed(2), +door.nx.toFixed(3), +door.nz.toFixed(3)];
        rec.lantern = dk === 3 ? 0 : dk === 2 || (seed * 17.3) % 1 >= 0.25 ? dk : 0;   // the lamp the shader draws by it is lit after dark (0: none, or dark): lamps.js
        const yb = Math.min(base, 0.6);
        const wopt = { RI, walks };
        if (dk === 1 || dk === 3) leadWalk(D, door, door.u, dk === 1 ? 0.6 : 0.05, dk === 1 ? 1.1 : 1.8, wopt);
        if (dk === 1 && isHouse && h < 13 && door.L >= 4 && rnd() < 0.72) porch(D, door, rnd, roofRgb, eave);
        else if (dk === 2 && door.L >= 4.5) {
          const masonry = matCode < 1.5, modern = A.win[2] >= 2;
          // traditional campus buildings: a stone frontispiece or portico, kept under the second-floor sills
          let classical = false;
          if (TRAD[A.name] && masonry && win[2] < 2 && h >= 9 && door.L >= 10 && rnd() < 0.85) {
            const fb = mh + base, avail = eave - 0.95 - fb, nfl = Math.max(1, Math.floor(avail / floor + 0.35)), fhs = avail / nfl;
            const top = nfl >= 2 ? fb + fhs + Math.max(0.85, fhs * 0.22) : eave - 1.0;
            classical = frontispiece(D, door, yb, { top, portico: door.L >= 22 && nfl >= 2 && rnd() < 0.35,
              stone: A.name === 'limestone' ? jitter(trim, 0.6, 0.06) : trim, step: jitter(trim, 0.4, 0.1), roof: roofRgb, RI, walks, ramps });
            if (classical) doorAttr = [doorAttr[0], 6];
          }
          if (!classical) entrance(D, door, yb, { resid: A.name === 'apartments' || A.name === 'dorm_brick',
            canopy: masonry && !modern ? trim : C_DARKM, canopyK: masonry && !modern ? K_STONE : K_DARK,
            step: masonry ? jitter(trim, 0.4, 0.1) : C_CONC, stepK: masonry ? K_STONE : K_CONC, RI, walks, ramps });
        }
        if (own && dk > 1.5) rec.sign = { name: own, at: dk === 3 ? [3.2, 0.5, Math.min(5.5, door.L - 0.8), 0] : door.name, bg: dk === 3 || matCode > 1.5 ? '#2a2f33' : (ov && ov.trim) || A.trim };
      }
    }
    const y0 = mh;
    wallsForRing(B, outer, y0, eave, s, seed, doorEdge, doorAttr, stand ? null : fronts.on.get(records.length - 1));
    for (const hr of holes) wallsForRing(B, hr, y0, eave, s, seed);
    const area = Math.abs(ringArea(outer));
    const fascia = isHouse || A.name === 'farm' || A.name === 'garage' ? jitter(trim, 0.5, 0.05) : C_GUTTER;
    let flat = false;
    if (obb && rh > 0.3) {
      const o = [obb[0] / 10, obb[1] / 10, obb[2], obb[3] / 10, obb[4] / 10];
      const chimney = matCode === 0 ? wall : hexToRgb(HOUSE_BRICK[Math.floor(hash(id + 'c') * HOUSE_BRICK.length)]);
      pitchedRoof(B, o, eave, rh, roofCode, s, seed, { D, house: isHouse, fascia, chimney, rnd });
      flatRoof(B, outer, holes, eave - 0.05, s);   // ceiling so gaps between footprint and roof never show sky
    } else if (roofCode === 4 && holes.length === 0 && outer.length <= 80) {
      // h is the eave here; the hipped roof sits on top
      const X = TRAD[A.name] && matCode < 1.5 && win[2] < 2 && h >= 8 ? {
        dormers: hash(id + 'dm') < 0.6, sp: Math.max(3.2, (hash(id + 'sp') < 0.5 ? 1 : 2) * win[1]), chimneys: hash(id + 'ch') < 0.7,
        cheek: hash(id + 'ck') < 0.75 ? C_WHITE : trim, glass: [26, 30, 33], roof: roofRgb, brick: wall, cap: trim, rnd } : null;
      if (!hipRingRoof(B, outer, h, s, D, fascia, X)) flat = true;
    } else if (roofCode === 3) {
      domeRoof(B, outer, h, s, A.name === 'concrete' ? 0.2 : 0.45);
    } else flat = true;
    if (flat) {
      const small = isHouse || A.name === 'garage' || h <= 6;
      const ph = h <= 6 ? 0.1 : small ? 0.45 : area > 600 ? 0.85 : 0.6;
      // (campus roofs are what their record says; in the city some are gravelled, some newer ones white gone grey)
      const kr = hash(id + 'rf');
      flatRoof(B, outer, holes, h - ph, s, (ov && ov.roofc) || small ? -1 : kr < 0.3 ? GRAVEL : kr < 0.5 ? PALE : -1);
      if (ph >= 0.4) {
        parapetInner(B, outer, h - ph, h, s, seed);
        for (const hr of holes) parapetInner(B, hr, h - ph, h, s, seed);
        const traditional = matCode < 1.5 && A.win[2] < 2 && h > 8;
        flatRoofDetails(D, outer, holes, h, ph, small ? 0 : area, {
          coping: matCode < 1.5 ? (traditional ? trim : jitter(trim, 0.3, 0.2)) : C_CAP,
          cornice: traditional ? (floor > 3.7 ? 0.34 : 0.2) : 0, trim, wall, brick: matCode === 0,
        }, rnd);
      }
    }
    if (mh > 0.5) flatRoof(B, outer, holes, mh, s); // underside of raised parts (bottom face points up but is rarely seen)
  }

  const mat = makeFacadeMaterial();
  const dmat = makeDetailMaterial();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const group = new THREE.Group(); group.name = 'buildings';
  for (const [key, B] of chunks) {
    if (!B.n) continue;
    const mesh = new THREE.Mesh(B.geometry(), mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;   // chunks sit at the origin; skip per-frame matrix composition
    mesh.name = 'bchunk:' + key;
    group.add(mesh);
  }
  // one InstancedMesh per chunk: far-tier boxes first, near-tier boxes after them. A LOD drops the whole chunk beyond
  // LOD_FAR (culled before the render list, so no draw call); onBeforeRender trims the instance count to the far tier
  // when the camera is beyond LOD_NEAR. Matrices are static (no per-frame matrix updates for ~1000 objects).
  const camP = new THREE.Vector3();
  for (const [key, D] of details) {
    const nF = D.far.c.length / 4, nN = D.near.c.length / 4, n = nF + nN; if (!n) continue;
    const [gx, gz] = key.split(',').map(Number);
    const ccx = (gx + 0.5) * CHUNK, ccz = (gz + 0.5) * CHUNK;
    const g = new THREE.BufferGeometry();
    g.setIndex(boxGeo.index); g.setAttribute('position', boxGeo.attributes.position); g.setAttribute('normal', boxGeo.attributes.normal);
    const col = new Uint8Array(n * 4); col.set(D.far.c); col.set(D.near.c, nF * 4);
    g.setAttribute('aDet', new THREE.InstancedBufferAttribute(col, 4, true));
    const im = new THREE.InstancedMesh(g, dmat, n);
    const arr = im.instanceMatrix.array;
    let i = 0;
    for (const m of [D.far.m, D.near.m]) for (let o = 0; o < m.length; o += 12, i++) {
      const j = i * 16;
      arr[j] = m[o]; arr[j + 1] = m[o + 1]; arr[j + 2] = m[o + 2]; arr[j + 3] = 0;
      arr[j + 4] = m[o + 3]; arr[j + 5] = m[o + 4]; arr[j + 6] = m[o + 5]; arr[j + 7] = 0;
      arr[j + 8] = m[o + 6]; arr[j + 9] = m[o + 7]; arr[j + 10] = m[o + 8]; arr[j + 11] = 0;
      arr[j + 12] = m[o + 9] - ccx; arr[j + 13] = m[o + 10]; arr[j + 14] = m[o + 11] - ccz; arr[j + 15] = 1;
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = true; im.receiveShadow = true;
    im.name = 'bdetail:' + key;
    if (nN) im.onBeforeRender = function (renderer, scene, camera) {
      camP.setFromMatrixPosition(camera.matrixWorld);
      this.count = Math.hypot(camP.x - ccx, camP.z - ccz) < LOD_NEAR ? n : nF;
    };
    const lod = new THREE.LOD(); lod.name = 'blod:' + key;
    lod.position.set(ccx, 0, ccz);
    const empty = new THREE.Object3D();
    lod.addLevel(im, 0); lod.addLevel(empty, LOD_FAR);
    for (const o of [lod, im, empty]) { o.matrixAutoUpdate = false; o.updateMatrix(); }
    group.add(lod);
  }
  scene.add(group);
  // stand-ins for landmarks still to be built
  const standIns = new Map();
  if (stands.size) {
    const sg = new THREE.Group(); sg.name = 'standins';
    for (const [k, B] of stands) {
      if (!B.n) continue;
      const mesh = new THREE.Mesh(B.geometry(), mat);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      mesh.name = 'standin:' + k;
      sg.add(mesh); standIns.set(k, mesh);
    }
    scene.add(sg);
  }
  return { group, records, material: mat, walks, ramps, standIns };
}

// ---------------------------------------------------------------- facade shader
const GLSL_FACADE = /* glsl */`
vec3 fBump;              // world-space normal tilt from the facade relief (laps, reveals, panes)
float gGlow;             // light from an entrance lantern falling on the wall
${GLSL_ROOMS}
// ---- soft edges. A wall is painted in layers, each laid on by the share of the pixel it covers (a box as wide as the
// pixel), so every edge is smooth, and a bar, or a whole window, thinner than a pixel sinks into the average of what is
// there instead of breaking into dashes. (Multisampling cannot do this: it all lies inside one flat wall.)
vec2 gPx;                                   // the pixel on the wall: its width along it and up it (m)
vec3 pAlb, pEms; float pRgh, pMet;          // what is painted so far
void lay(float k, vec3 a, float r, float m, vec3 e, vec3 b) { pAlb = mix(pAlb, a, k); pRgh = mix(pRgh, r, k); pMet = mix(pMet, m, k); pEms = mix(pEms, e, k); fBump = mix(fBump, b, k); }
void lay(float k, vec3 a, float r, float m) { lay(k, a, r, m, vec3(0.0), vec3(0.0)); }
${GLSL_EDGES}
// ... and inside opening o = (x0, x1, y0, y1); ar > 0 rounds the head into a semicircular arch
float inOpen(vec2 p, vec4 o, float ar) {
  float k = span(p.x, gPx.x, o.x, o.y) * span(p.y, gPx.y, o.z, o.w);
  vec2 q = vec2(p.x - (o.x + o.y) * 0.5, p.y - o.w + ar);
  if (ar > 0.0 && q.y > 0.0) { float l = length(q); k = min(k, sat((ar - l) * l / length(q * gPx) + 0.5)); }
  return k;
}

// US modular brick: running bond, American common bond (header course every sixth) or Flemish bond, per building.
vec3 brickWall(vec3 base, vec2 uv, float seed, float fw, out float rough) {
  rough = 0.86;
  float ch = 0.0762;
  float row = floor(uv.y / ch), fy = fract(uv.y / ch);
  float bond = fract(seed * 7.31);
  float len, bx, fx; bool hdr;
  if (bond > 0.82) {
    float xx = uv.x + mod(row, 2.0) * 0.1524;
    float cell = floor(xx / 0.3048), lp = xx - cell * 0.3048;
    hdr = lp >= 0.2032;
    bx = cell * 2.0 + (hdr ? 1.0 : 0.0);
    fx = hdr ? (lp - 0.2032) / 0.1016 : lp / 0.2032;
    len = hdr ? 0.1016 : 0.2032;
  } else {
    hdr = bond > 0.5 && mod(row, 6.0) < 0.5;
    len = hdr ? 0.1016 : 0.2032;
    float xx = uv.x + mod(row, 2.0) * 0.5 * len + (hdr ? 0.05 : 0.0);
    bx = floor(xx / len); fx = fract(xx / len);
  }
  vec3 h = hash32(vec2(bx * 1.37 + seed * 31.0, row * 2.71 + seed * 3.0));
  float detail = 1.0 - smoothstep(0.025, 0.12, fw);
  vec3 c = base * (0.84 + 0.3 * h.x) * mix(vec3(1.0), vec3(1.07, 0.96, 0.9), h.y);
  if (h.z > 0.975) c *= 0.75;
  if (hdr && bond > 0.82) c *= 0.8;
  c = mix(base, c, detail);
  float ms = fract(seed * 13.7);
  vec3 mortar = ms < 0.7 ? vec3(0.40, 0.38, 0.34) : ms < 0.88 ? vec3(0.52, 0.5, 0.46) : vec3(0.15, 0.145, 0.14);
  float mj = max(1.0 - smoothstep(0.12, 0.12 + fw / ch, fy), 1.0 - smoothstep(0.045, 0.045 + fw / len, fx));
  float fade = 1.0 - smoothstep(0.007, 0.03, fw);
  c = mix(c, mortar, mj * fade);
  return mix(mix(base, mortar, 0.12), c, fade);
}

// Lap siding: board exposure per house, a shadow line under every lap (also tilts the normal).
vec3 sidingWall(vec3 base, vec2 uv, float seed, float fw, out float rough, out float by) {
  rough = 0.62;
  float bw = 0.11 + 0.08 * fract(seed * 5.3);
  float row = floor(uv.y / bw), fy = fract(uv.y / bw);
  float fade = 1.0 - smoothstep(0.012, 0.045, fw);
  vec3 c = base * (0.97 + 0.05 * hash12(vec2(row, seed * 7.0)));
  c *= mix(1.0, 0.8 + 0.2 * smoothstep(0.0, 0.14, fy), fade);
  by = fade * (fy < 0.09 ? -0.6 : -0.06);
  return mix(base * 0.94, c, fade);
}

void roofSurface(vec3 n, float code, float fw, out vec3 alb, out float rough) {
  alb = vRoof; rough = 0.9;
  if (n.y < -0.5) { alb = vTrim * 0.8; return; }
  if (code < -1.5) {           // pitched: asphalt shingles, slate, or clay barrel tile; vFac = (along eave, up slope)
    float tile = step(vRoof.b * 1.6 + 0.01, vRoof.r);
    float rowH = tile > 0.5 ? 0.33 : 0.143;
    float row = floor(vFac.y / rowH), fy = fract(vFac.y / rowH);
    float tw = tile > 0.5 ? 0.25 : 0.34;
    float xx = vFac.x + mod(row, 2.0) * tw * 0.5;
    float col = floor(xx / tw), fx = fract(xx / tw);
    float fade = 1.0 - smoothstep(0.015, 0.06, fw);
    vec3 hv = hash32(vec2(col, row) + vInfo.y * 3.1);
    alb *= mix(1.0, 0.8 + 0.36 * hv.x, fade * 0.85);
    if (tile > 0.5) alb *= mix(1.0, 0.62 + 0.38 * sin(fx * 3.14159), fade);
    else alb *= mix(1.0, 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.012 + fw, min(fx, 1.0 - fx) * tw)) * step(0.3, fy), fade);
    alb *= mix(1.0, 0.66 + 0.34 * smoothstep(0.0, 0.22, fy), fade);
    alb *= 0.88 + 0.22 * fbm3(vec2(vFac.x * 0.35, vFac.y * 1.2) + vInfo.y);
    alb = mix(alb, alb * vec3(0.82, 0.95, 0.78), smoothstep(0.62, 0.9, nzs(vFac.xy * 0.7 + 9.0)) * 0.6);
    rough = 0.8;
    // slate and shingle roofs: photographed slates (their own courses, chips and weathering) over the roof's colour
    if (tile < 0.5 && uTexOn > 0.001) {
      vec3 ph = vRoof * texDetail(vFac.xy, 9) * (0.9 + 0.2 * hv.x) * (0.88 + 0.22 * fbm3(vec2(vFac.x * 0.35, vFac.y * 1.2) + vInfo.y));
      alb = mix(alb, ph, uTexOn * 0.85);
      rough = mix(rough, 0.55 + 0.4 * texNR(vFac.xy, 9).w, uTexOn);
    }
    return;
  }
  // flat: a membrane in taped sheets, black or pale, or river gravel over it (its stones show close up)
  if (code > -0.9) alb = mix(alb, vec3(0.27, 0.26, 0.24), 0.55) * (0.93 + 0.14 * fbm3(vFac.xy * 0.09)) * (0.8 + 0.4 * nzs(vFac.xy * 23.0));
  else alb = (code < -1.1 ? mix(alb, vec3(0.42, 0.42, 0.41), 0.75) : alb) * 0.96 * membrane(vFac.xy, fw);
  alb *= sunCap(alb);
  rough = 0.85;
}

void facadeCore(float fw, float fwr) {
  pEms = vec3(0.0); pMet = 0.0; pRgh = 0.9; fBump = vec3(0.0);
  #ifdef RICH
    gRich = richAt(vBW.xz) * uBlkOn; gTownW = richTown(vBW.xz) ? 1.0 : 0.0;
  #endif
  vec3 n = normalize(vBN);
  float code = vInfo.w, wx = gPx.x, wy = gPx.y;
  if (code < -0.5 || abs(n.y) > 0.5) { roofSurface(n, code, max(fw, fwr), pAlb, pRgh); return; }
  float u = vFac.x, y = vFac.y;
  float fh = vWin.x, ww = vWin.y, sp = vWin.z;
  float matk = floor(vWin.w / 10.0 + 0.001), type = vWin.w - matk * 10.0;
  float base = vInfo.x, eave = vInfo.y, segL = vInfo.z, seed = vInfo.w;
  float dk = vFac.w, du = vFac.z;
  bool cut = dk > 7.5 && dk < 8.5; if (cut) dk = 0.0;     // a storefront stands here: no ground-floor windows (blankBays)
  bool fronti = dk > 5.5 && dk < 6.5;     // institutional door inside a stone frontispiece or portico (instanced)
  if (fronti) dk = 2.0;
  bool gable = eave > 500.0;
  if (gable) eave -= 1000.0;
  bool masonry = matk < 1.5;
  bool house = type > 3.5 && type < 4.5;
  bool campus = masonry && fh > 3.75 && type < 1.5;
  vec3 Tn = vec3(-n.z, 0.0, n.x);
  vec3 trimC = vTrim * (0.93 + 0.12 * nzs(vec2(u * 1.3, y * 2.1) + seed * 7.0));     // cheap; dressed stone only where it shows
  float pr = 0.86; vec3 wall = vWall; vec2 wuv = vec2(u + seed * 3.7, y);
  if (matk < 0.5) {        // most brick is photographed; the rest is drawn close up (its bond shows) and photographed from where the joints fade
    float ph = fract(seed * 5.3) < 0.75 ? 1.0 : smoothstep(0.007, 0.03, fw);
    gTexN = vec3(0.0, 0.0, 1.0);
    if (ph * uTexOn < 0.999) wall = brickWall(vWall, wuv, seed, fw, pr);
    if (ph > 0.0) { vec3 d = wall; wall = mix(d, photoWall(d, vWall, wuv, 0.0, seed, pr), ph); gTexN.xy *= ph; }
  }
  else if (matk > 2.5) { float by; wall = sidingWall(vWall, wuv, seed, fw, pr, by); fBump.y = by; gTexN = vec3(0.0, 0.0, 1.0); }
  else wall = surfacePattern(vWall, wuv, matk, seed, pr);
  fBump += (Tn * gTexN.x + vec3(0.0, gTexN.y, 0.0)) * 0.8;
  wall *= 0.92 + 0.14 * fbm3(wuv * 0.3 + seed * 13.0);                                 // weathering patches / brick batches
  wall *= mix(0.9, 1.03, smoothstep(0.0, max(eave, 4.0), y));
  if (eave - y < 3.0) wall *= 1.0 - 0.16 * smoothstep(3.0, 0.0, eave - y) * smoothstep(0.42, 0.72, nzs(vec2(u * 3.4 + seed * 5.0, y * 0.25)));  // run-off below the roofline
  if (y < 0.8) wall *= 1.0 - 0.18 * (1.0 - smoothstep(0.05, 0.8, y)) * (0.5 + 0.5 * nzs(vec2(u * 2.0, y * 4.0))); // splash grime
  pAlb = wall; pRgh = pr;

  if (gable) {             // one attic window or vent centred in the gable
    float gx = u - segL * 0.5, gy = y - eave - 0.55, wh = min(1.25, du - 1.5);
    if (wh > 0.45) {
      lay(span(gx, wx, -0.55, 0.55) * span(gy, wy, -0.1, wh + 0.1), trimC, 0.6, 0.0);
      lay(span(gx, wx, -0.45, 0.45) * span(gy, wy, 0.0, wh) * (1.0 - span(gx, wx, -0.03, 0.03)) * (1.0 - span(gy - wh * 0.5, wy, -0.03, 0.03)), vec3(0.04, 0.045, 0.05), 0.06, 0.6,
        vec3(1.0, 0.66, 0.36) * step(1.0 - uNight * 0.35, hash12(vec2(seed * 17.0, segL))) * uNight * 1.2, vec3(0.0));
    }
    return;
  }

  // ---- door (ground floor, on the wall facing the street): mixed here, laid over everything else at the end
  float dw = 0.0, sw = 0.0, kD = 0.0, dR = 0.5, dM = 0.0, kL = 0.0; vec3 dA = vec3(0.0), dE = vec3(0.0), lA = vec3(0.0), lE = vec3(0.0);
  if (dk > 0.5) {
    dw = dk < 1.5 ? 0.95 : dk < 2.5 ? 2.0 : dk < 3.5 ? 1.1 : dk < 4.5 ? 2.6 : 4.9;
    float dh = dk < 1.5 ? 2.1 : dk < 2.5 ? 2.5 : dk < 3.5 ? 2.3 : 2.2;
    float yb = dk > 3.5 ? 0.0 : min(base, 0.6);
    float tw = (dk > 1.5 && dk < 2.5) ? 0.6 : 0.0;                         // transom over institutional doors
    sw = dk < 1.5 ? 0.12 : dk < 2.5 ? (masonry ? 0.38 : 0.14) : 0.08;
    float dx = u - du, dy = y - yb, hd = dw * 0.5;
    // entrance lights: a lantern beside a house door, a pair at institutional doors, one over a garage; lit after dark
    if (dk < 2.5 || dk > 3.5) {
      float side = fract(seed * 5.7) < 0.5 ? -1.0 : 1.0;
      vec2 L1 = dk < 1.5 ? vec2(side * (hd + sw + 0.24), 1.85) : dk < 2.5 ? vec2(hd + sw + 0.35, 2.3) : vec2(0.0, dh + 0.35);
      vec2 q = vec2(dk > 1.5 && dk < 2.5 ? abs(dx) : dx, dy) - L1;
      float on = (dk > 1.5 && dk < 2.5 ? 1.0 : step(0.25, fract(seed * 17.3))) * smoothstep(0.35, 0.8, uNight);   // (some homes are dark, no hall's entrance is)
      kL = span(q.x, wx, -0.09, 0.09) * span(q.y, wy, -0.15, 0.15);
      float ki = kL > 0.0 ? span(q.x, wx, -0.06, 0.06) * span(q.y, wy, -0.11, 0.11) / kL : 0.0;
      lA = mix(vec3(0.03), vec3(0.25, 0.22, 0.18), ki); lE = vec3(1.0, 0.74, 0.45) * (0.15 + 5.0 * on) * ki;
      gGlow = on * 1.8 * exp(-dot(q, q) / 1.4) * (1.0 - kL);
    }
    kD = span(dx, wx, -hd - sw, hd + sw) * span(dy, wy, 0.0, dh + tw + sw);
    if (kD > 0.0) {
      float k = span(dx, wx, -hd, hd) * span(dy, wy, 0.0, dh + tw) / kD;     // the leaf, inside its surround or casing
      vec3 cA = dk < 1.5 || dk > 3.5 || masonry ? trimC : vec3(0.05, 0.055, 0.06);
      if (dk > 1.5 && dk < 2.5 && masonry) cA *= 1.0 + 0.12 * past(dy - dh - tw, wy) * span(dx, wx, -0.22, 0.22);
      if (dk > 3.5) {                                                        // sectional garage door
        float gw = 0.05 + wy / (dh * 0.25);
        dA = (fract(seed * 3.1) < 0.28 ? vec3(0.2, 0.12, 0.06) : vTrim * 0.9) * (1.0 - 0.35 * (0.05 / gw) * (1.0 - smoothstep(0.0, gw, fract(dy / (dh * 0.25)))));
        float kw = fract(seed * 9.7) < 0.4 ? span(dy, wy, dh * 0.78, dh * 0.93) * comb(dx + 6.2, wx, 0.62, 20.0, vec2(0.087), vec2(0.533)).x : 0.0;
        dA = mix(dA, vec3(0.025), kw); dR = mix(0.5, 0.08, kw); dM = 0.6 * kw;
      } else if (dk < 1.5) {                                                 // painted panel door
        float hc = fract(seed * 23.17);
        vec3 dc = hc < 0.22 ? vec3(0.72, 0.7, 0.65) : hc < 0.38 ? vec3(0.025) : hc < 0.54 ? vec3(0.025, 0.05, 0.13) : hc < 0.68 ? vec3(0.24, 0.025, 0.02) : hc < 0.8 ? vec3(0.03, 0.09, 0.05) : vec3(0.15, 0.075, 0.03);
        vec2 pc = vec2(fract(dx / dw * 2.0 + 1.0), fract(dy / dh * 3.0));
        float e = min(min(pc.x, 1.0 - pc.x) * hd, min(pc.y, 1.0 - pc.y) * dh / 3.0);
        float kw = fract(seed * 31.0) < 0.5 ? span(dx, wx, -0.36 * dw, 0.36 * dw) * span(dy, wy, 0.74 * dh, 0.94 * dh) : 0.0;
        float kk = past(0.035 - length(vec2(dx - 0.36 * dw, dy - 1.0)), max(wx, wy)) * (1.0 - kw);
        dA = mix(mix(dc * (1.0 - 0.3 * span(e, max(wx, wy), 0.06, 0.09)), vec3(0.03), kw), vec3(0.55, 0.42, 0.18), kk);
        dR = mix(mix(0.45, 0.06, kw), 0.3, kk); dM = mix(0.6 * kw, 1.0, kk); dE = vec3(1.0, 0.75, 0.45) * uNight * 0.6 * kw;
      } else {                                                               // glazed doors, lobby light behind
        float leaf = dk < 2.5 ? hd : dw;
        float kg = comb(dx + hd, wx, leaf, 2.0, vec2(0.08), vec2(leaf - 0.08)).x * (span(dy, wy, 0.22, 0.97) + span(dy, wy, 1.03, dh - 0.06) + span(dy, wy, dh + 0.06, dh + tw - 0.06));
        float F = 0.05 + 0.95 * pow(1.0 - sat(-dot(normalize(vBW - cameraPosition), n)), 5.0);
        dA = mix(campus ? vec3(0.06, 0.04, 0.03) : vec3(0.05, 0.055, 0.06), vec3(0.07, 0.08, 0.085), kg);
        dM = mix(campus ? 0.0 : 0.6, 0.72, kg); dR = mix(0.45, 0.05, kg);
        dE = (dk < 2.5 ? vec3(1.0, 0.8, 0.55) : vec3(1.0, 0.86, 0.66)) * ((1.0 - uNight) * 0.12 + uNight * 0.6) * (0.45 + 0.55 * smoothstep(0.0, 2.4, dy)) * (1.0 - F) * kg;
      }
      dA = mix(cA, dA, k); dR = mix(0.7, dR, k); dM *= k; dE *= k;
    }
  }

  float corn = eave - y, cornH = masonry ? 0.95 : 0.35, avail = eave - cornH - base;
  bool clad = type > 2.5 && type < 3.5, blank = type > 4.5 && type < 5.5;
  if (masonry && !clad) pAlb *= mix(0.8, 1.0, smoothstep(cornH, cornH + 0.7, corn));   // shade under the cornice
  if (blank && matk > 1.5 && matk < 2.5) {        // blank walls: ribbed metal cladding on sheds and halls
    float rib = fract(u / 0.2), f = 1.0 - smoothstep(0.01, 0.04, fw); pAlb *= mix(1.0, 0.86 + 0.14 * smoothstep(0.1, 0.4, abs(rib - 0.5)), f); fBump = Tn * (rib < 0.5 ? 0.2 : -0.2) * f;
  }

  // ---- floors: stretch the storey height so whole floors fill the wall
  if (!blank && segL >= 1.2 && avail >= fh * 0.62 && kD < 1.0) {
    float nfl = max(1.0, floor(avail / fh + 0.35));
    bool resid = house || fh < 3.5;
    fh = avail / nfl;
    float fy = y - base, fl = floor(fy / fh), ly = fy - fl * fh;
    bool shop = type > 5.5 && fl < 0.5 && base < 2.0, ribbon = type > 1.5 && type < 2.5, bays = false, none = cut && fl < 0.5;
    float hw = ww * 0.5, sill = max(0.85, fh * 0.22), hh = fh * 0.84;
    if (house) hh = min(hh, sill + 1.55);
    vec4 op; float ar = 0.0, px = u, bu = u, nb = 1.0, bp = 1.6, roomI, rcx, rw, rd, rH = fh - 0.3, ry0 = 0.0, recess, kind, scat = -1.0;   // bp: from bar to bar in wide glass
    if (shop) {
      ly = fy; op = vec4(0.4, segL - 0.4, 0.45, 3.2);
      float cw = (segL - 0.8) / max(1.0, floor((segL - 0.8) / 7.0 + 0.5));
      roomI = floor((u - 0.4) / cw); rcx = 0.4 + (roomI + 0.5) * cw; rw = cw * 0.5; rd = 8.0; rH = 3.6; recess = 0.1; kind = 2.0;
      bp = cw / max(1.0, floor(cw / 2.2 + 0.5));      // (one shop always ends at a bar, never behind one pane)
      // shop floors with no mapped business behind them (mapped ones get streetlife's display windows): a mix of trades
      float r = hash12(vec2(roomI * 3.1 + seed, segL));
      scat = r < 0.18 ? 0.0 : r < 0.36 ? 1.0 : r < 0.46 ? 2.0 : r < 0.54 ? 3.0 : r < 0.78 ? 4.0 : r < 0.86 ? 5.0 : 6.0;
    } else if (clad) {                    // curtain wall: flush glass, an opaque spandrel at each slab
      lay(1.0, vec3(0.045, 0.05, 0.055), 0.12, 0.8);
      op = vec4(-1e4, 1e4, 0.6, fh); roomI = floor(u / 9.0); rcx = (roomI + 0.5) * 9.0; rw = 4.5; rd = 10.0; ry0 = 0.6; rH = fh - 0.9; recess = 0.0; kind = 3.0;
      bp = max(sp * 0.5, 0.8);
    } else if (ribbon) {                  // ribbon windows
      op = vec4(0.6, segL - 0.6, sill, hh); roomI = floor(u / 4.8); rcx = (roomI + 0.5) * 4.8; rw = 2.4; rd = 7.0; recess = 0.12; kind = 3.0;
    } else {                              // punched windows in bays
      bays = true; nb = floor(segL / sp);
      float off = (segL - nb * sp) * 0.5; bu = u - off; roomI = floor(bu / sp);
      none = none || nb < 0.5 || roomI < 0.0 || roomI >= nb || (dk > 0.5 && fl < 0.5 && abs(off + (roomI + 0.5) * sp - du) < hw + dw * 0.5 + sw + 0.25 + (fronti ? 1.25 : 0.0));
      px = bu - (roomI + 0.5) * sp; op = vec4(-hw, hw, sill, hh); rcx = 0.0; rw = sp * 0.5;
      rd = resid ? 4.0 : 6.0; recess = masonry ? 0.2 : 0.1; kind = resid ? 1.0 : 0.0;
      if (type > 0.5 && type < 1.5) ar = hw;
      else if (campus) {                  // per building: round-arched ground-floor windows, or an arched top storey
        float av = fract(seed * 6.7);
        if ((av < 0.28 && fl < 0.5) || (av > 0.28 && av < 0.46 && nfl > 2.5 && fl > nfl - 1.5)) ar = hw;
      }
    }
    vec2 p = vec2(px, ly);
    float cx = (op.x + op.y) * 0.5, fr = masonry ? 0.14 : ribbon ? 0.07 : 0.1;
    vec4 so = vec4(op.x - fr, op.y + fr, op.z - (masonry ? 0.12 : 0.09), op.w + (masonry && ar == 0.0 ? 0.32 : fr));
    if (!none) {
      if (house && fract(seed * 4.3) < 0.45) {                                                 // shutters
        float sc = fract(seed * 11.3), k = span(abs(px) - hw - fr, wx, 0.0, hw * 0.62) * span(p.y, wy, op.z, op.w);
        vec3 c = sc < 0.3 ? vec3(0.02, 0.025, 0.02) : sc < 0.55 ? vec3(0.02, 0.06, 0.035) : sc < 0.8 ? vec3(0.02, 0.035, 0.08) : vec3(0.12, 0.02, 0.02);
        if (k > 0.0) lay(k, c * (1.0 - 0.25 * bars(p.y - 0.014, wy, 0.07, 0.014)), 0.55, 0.0);
      }
      if (!shop && !clad && p.y < op.z) pAlb *= 1.0 - 0.16 * span(px - cx, wx, op.x - cx - 0.05, op.y - cx + 0.05) * smoothstep(1.3, 0.0, op.z - p.y) * smoothstep(0.4, 0.8, nzs(vec2(px * 8.0 + seed * 40.0 + roomI * 17.0, fl * 5.0 + ly * 0.8)));   // dirt streaks under the sill
      // the share of the pixel in the opening (kO) and in its surround (kS); from far off a pixel reaches the next windows too
      float k1 = inOpen(p, op, ar), kO = k1, kS = clad ? 0.0 : inOpen(p, so, ar > 0.0 ? ar + fr : 0.0);
      float farK = shop ? 0.0 : smoothstep(0.5, 1.0, max(wy / max(fh - so.w + so.z, 0.2), bays ? wx / max(sp - so.y + so.x, 0.2) : 0.0));
      if (farK > 0.0) {
        float cut = 0.215 * ar;                       // (what an arch leaves empty, as a share of its height)
        vec2 ky = comb(fy, wy, fh, clad ? nfl + 1.0 : nfl, vec2(op.z, so.z), vec2(op.w, so.w) - cut);
        vec2 kx = bays ? comb(bu, wx, sp, nb, sp * 0.5 + vec2(op.x, so.x), sp * 0.5 + vec2(op.y, so.y)) : vec2(span(u, wx, op.x, op.y), span(u, wx, so.x, so.y));
        kO = mix(kO, kx.x * ky.x, farK); if (!clad) kS = mix(kS, kx.y * ky.y, farK);
      }
      if (kS > 0.0) {                                                                          // surround, sill, lintel with keystone
        vec3 c = shop ? vec3(0.05, 0.055, 0.06) : masonry || house ? trimC : vec3(0.14, 0.15, 0.16);
        if (!shop) c *= 1.0 + 0.1 * max(past(op.z - p.y, wy), masonry && ar == 0.0 ? past(p.y - op.w, wy) * span(p.x - cx, wx, -0.2, 0.2) : 0.0);
        lay(kS, c, 0.7, 0.0);
      }

      // ---- the opening: reveal, sash, glass, and the room behind it
      if (kO > 0.0) {
        vec3 V = normalize(vBW - cameraPosition);
        vec3 dl = vec3(dot(V, Tn), V.y, max(-dot(V, n), 0.03));
        float rid = hash12(vec2(roomI * 1.618 + fl * 7.31, seed * 13.0 + segL * 0.137));
        float avg = smoothstep(0.35, 1.0, max(wx / (bays ? sp : 6.0), wy / fh));      // from far off no window stands out from the rest
        vec3 h3 = mix(hash32(vec2(rid * 17.0, fl + seed)), vec3(0.5), avg);
        float nearK = 1.0 - smoothstep(0.03, 0.08, wy);   // vertical footprint: oblique views keep their rooms
        vec2 g = p; float kI = k1; vec3 rA = trimC, rB = vec3(0.0);   // kI: where the view gets past the reveal, to the glass
#if FQ >= 1
        float rk0 = recess * (1.0 - smoothstep(0.08, 0.2, wy));
        if (rk0 > 0.0) {
          vec2 sh = dl.xy * (rk0 / dl.z), hs = vec2(sh.x < 0.0 ? -1.0 : 1.0, sh.y < 0.0 ? -1.0 : 1.0), as = max(abs(sh), 1e-4);
          g = p + sh; kI = min(k1, inOpen(g, op, ar));
          if (kI < k1) {           // the side of the opening the view meets first: a jamb, or the sill or the head
            vec2 t = (vec2(hs.x < 0.0 ? p.x - op.x : op.y - p.x, hs.y < 0.0 ? p.y - op.z : op.w - p.y)) / as;
            float kj = sat((t.y - t.x) / (wx / as.x + wy / as.y) + 0.5), up = hs.y < 0.0 ? 1.0 : 0.0, head = (1.0 - kj) * (1.0 - up);
            vec3 rn = mix(vec3(0.0, up * 2.0 - 1.0, 0.0), -Tn * hs.x, kj);
            vec2 q = vec2(g.x - cx, g.y - op.w + ar);
            if (ar > 0.0 && q.y > 0.0) { q = normalize(q); rn = vec3(0.0, -q.y, 0.0) - Tn * q.x; head = q.y; }        // the arch
            rA = masonry ? mix(mix(trimC * 1.05, wall, max(kj, 1.0 - up)), wall * 0.9, head) : trimC;
            // a facade turned away from the sun keeps its reveals out of the sun too (the wall is in the way)
            if (dot(uBSun, n) < 0.02) { rn = n; rA *= mix(0.75, 0.55, head); }
            rB = (rn - n) * (rk0 / recess);
          }
        }
#endif
        // the panes (kG) between the sash bars
        float kG;
        vec3 sashC = house || campus && fract(seed * 6.7) < 0.7 ? vec3(0.78, 0.77, 0.73) : (masonry ? vec3(0.06, 0.05, 0.045) : vec3(0.1, 0.105, 0.11));
        if (bays) {
          float top = op.w - ar, mid = (op.z + top) * 0.5 + 0.03, by = span(g.y - mid, wy, -0.035, 0.035), bx = 0.0;     // meeting rail
          if (campus || house && fract(seed * 2.9) < 0.5) {                                    // six-over-six muntins
            bx = span(abs(g.x) - hw / 3.0, wx, -0.016, 0.016);
            by += span(g.y - (op.z + mid) * 0.5, wy, -0.016, 0.016) + span(g.y - (mid + top) * 0.5, wy, -0.016, 0.016);
          }
          kG = inOpen(g, op + vec4(0.055, -0.055, 0.055, -0.055), max(ar - 0.055, 0.0)) * (1.0 - bx) * (1.0 - min(by, 1.0));
        } else {
          kG = inOpen(g, op + vec4(0.0, 0.0, clad ? 0.0 : 0.05, shop ? 0.0 : -0.05), 0.0) * (1.0 - bars(g.x - (clad ? 0.0 : op.x), wx, bp, 0.035));
          if (shop) kG *= 1.0 - span(g.y - 2.55, wy, -0.035, 0.035);
          if (clad) sashC = vec3(0.12, 0.13, 0.14);
        }
        // shares of the opening: reveal 1 - a, sash a - b, glass b
        float a = mix(kI / max(k1, 1e-3), 1.0, farK), b = mix(min(kG, kI) / max(k1, 1e-3), 0.85, farK);
        vec3 oA = rA * (1.0 - a) + sashC * (a - b), oE = vec3(0.0), oB = rB * (1.0 - a);
        float oR = 0.8 * (1.0 - a) + 0.5 * (a - b), oM = (kind > 2.5 ? 0.5 : 0.0) * (a - b);
        if (b > 0.0) {
          float dayL = (1.0 - uNight) * 0.17 * (0.45 + 0.55 * sat(uBSun.y * 4.0));
          bool rk = kind > 0.5 && kind < 1.5, sk = kind > 1.5 && kind < 2.5;
          float litP = sk ? (h3.z < 0.12 ? 0.0 : 0.95) : rk ? mix(0.05, 0.6, uNight) : mix(0.55, 0.35, uNight);
          float lit = mix(step(1.0 - litP, hash12(vec2(rid * 91.7, fl + 3.3))), litP, avg);
          // lights on by day are faint next to daylight; at night they carry the window
          // shop light by trade: warm and low in cafes, restaurants and bars, bright neutral white in stores
          bool warmShop = scat < 1.5 || scat > 2.5 && scat < 3.5 || scat > 6.5;
          vec3 shopLamp = warmShop ? vec3(1.0, 0.7, 0.4) * (scat > 2.5 && scat < 3.5 ? 0.8 : 1.1) : vec3(1.0, 0.95, 0.88) * 1.25;
          vec3 lamp = (rk ? mix(vec3(1.0, 0.58, 0.28), vec3(1.0, 0.76, 0.5), h3.y) : sk ? shopLamp : mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.9, 0.76), h3.y))
                    * mix(sk ? 0.4 : 0.14, 1.6, uNight) * (0.8 + 0.4 * h3.z);
          // seen from afar (and on phones): the room's average, varied per window (some brighter, some darker, curtains
          // tinting it); after dark lighter toward its ceiling, until the window is too small to tell
          float dusk = mix(0.55 + 0.6 * sat((g.y - op.z) / max(op.w - op.z, 0.1)), 0.85, farK);
          vec3 inside = (rk ? mix(vec3(0.42), vec3(0.6, 0.5, 0.36), h3.x) : vec3(0.38)) * dayL * (0.3 + 0.7 * h3.z) + lamp * lit * (sk ? 0.32 : 0.45) * mix(1.0, dusk, uNight);
          if (nearK > 0.01 && (FQ > 0 || sk)) {      // (Low: only shops have rooms)
            vec3 ins; bool cover = false;
            if (rk) {                          // curtains drawn in from the sides
              float cl = h3.x * h3.x * hw * 1.2, cr = h3.y * h3.y * hw * 1.2;
              if (g.x < op.x + cl || g.x > op.y - cr) {
                float cs = hash12(vec2(rid * 5.0, seed));
                vec3 cc = cs < 0.35 ? vec3(0.72, 0.68, 0.58) : cs < 0.55 ? vec3(0.62, 0.62, 0.6) : cs < 0.7 ? vec3(0.2, 0.24, 0.32) : cs < 0.85 ? vec3(0.4, 0.16, 0.12) : vec3(0.3, 0.33, 0.22);
                ins = cc * (0.82 + 0.18 * sin(g.x * 30.0 + rid * 6.0)) * (dayL * 0.9 + lamp * lit * 0.45 + 0.004);
                cover = true;
              }
            } else if (!sk && recess > 0.0) {   // venetian blinds lowered part way
              float bl = op.w - (op.w - op.z) * sat(h3.x * 1.6 - 0.7);
              if (g.y > bl) { ins = vec3(0.5, 0.48, 0.44) * mix(1.0, 0.72 + 0.28 * step(0.3, fract(g.y / 0.045)), 1.0 - smoothstep(0.003, 0.01, fw)) * (dayL * 0.9 + lamp * lit * 0.3 + 0.003); cover = true; }
            }
            #ifdef RICH
            if (!cover && gRich > 0.5 && gTownW > 0.5) {
              float rec = -1.0, sox = g.x - rcx, shw = rw; if (sk) rec = shopAt(vBW, Tn, sox, shw);
              ins = panoRoom(vec3(sox, g.y - ry0, 0.0), dl, shw, rH, rd, rid * 977.0, sk, rec) * (sk ? mix(1.0, 1.5, uNight) : mix(0.62, 0.05 + 1.35 * lit, uNight)) * 0.5 * mix(vec3(1.0), vec3(1.12, 0.96, 0.78), uNight); cover = true;
            }
            #endif
            if (!cover) ins = roomColor(vec3(g.x - rcx, g.y - ry0, 0.0), dl, rw, rH, rd, rid, kind, lit, lamp, dayL, scat);
            inside = mix(inside, ins, nearK);
          }
          float F = 0.05 + 0.95 * pow(1.0 - dl.z, 5.0);
          oA += (clad ? vec3(0.1, 0.135, 0.14) : vec3(0.06, 0.068, 0.072)) * b;
          oM += (clad ? 0.85 : 0.5) * b; oR += (0.035 + 0.05 * h3.z) * b;
          oE = inside * (1.0 - F) * (clad ? 0.6 : 1.0) * b;
          #ifdef RICH
          if (gRich > 0.5) { oA = mix(oA, sashC * (a - b) + rA * (1.0 - a), nearK); oM *= 1.0 - nearK; if (uBlkCubeP.w > 0.5) { oE = mix(oE, inside * (1.0 - F) * b + blkReflect(vBW, V, n, floor(g.x / 1.7) + fl * 31.0) * (F + 0.055) * b, nearK); oR = mix(oR, 0.6 * b + 0.8 * (1.0 - a), nearK); } }
          #endif
          vec3 pn = clad ? mix(hash32(vec2(floor(g.x / bp), fl + seed)), vec3(0.5), avg) : h3;   // each pane tilts a little: reflections break up
          oB += (pn - 0.5) * (clad ? vec3(0.07, 0.03, 0.07) : vec3(0.05, 0.02, 0.05)) * mix(0.4, 1.0, nearK) * b;
        }
        lay(kO, oA, oR, oM, oE, oB);
      }
      if (clad) lay(bars(fy, wy, fh, 0.05), vec3(0.12, 0.13, 0.14), 0.4, 0.6);
      if (shop) lay(span(u, wx, 0.2, segL - 0.2) * span(ly, wy, 3.2, 3.7), mix(vec3(0.05, 0.055, 0.06), trimC, 0.15), pr, 0.0);   // the fascia over the shop
    }
    if (campus && nfl > 1.5 && fract(seed * 5.1) < 0.6) lay(span(fy - fh, wy, -0.04, 0.16), trimC, pr, 0.0);                       // belt course
    if (campus && segL > 6.0 && fract(seed * 2.3) < 0.65) {                                                                        // quoins, long and short by turns
      vec2 k = vec2(1.0 - span(u, wx, 0.38, segL - 0.38), 1.0 - span(u, wx, 0.6, segL - 0.6));
      if (k.y > 0.0) { vec2 q = comb(fy, wy, 0.9, 200.0, vec2(0.0), vec2(0.45, 0.0)); lay(mix(k.x, k.y, q.x), trimC * 0.98 * (1.0 - 0.23 * bars(fy - 0.011, wy, 0.45, 0.011)), pr, 0.0); }
    }
  }
  if (!blank && matk > 2.5 && segL > 1.0) lay(1.0 - span(u, wx, 0.1, segL - 0.1), trimC, 0.6, 0.0);   // siding corner boards

  // ---- cornice band, water table, base course, then the door and its lantern
  float tr;
  if (!clad && segL > 0.0 && corn < cornH + 2.0 * wy) {
    vec3 c = masonry ? surfacePattern(vTrim, vec2(u, y), 1.0, seed, tr) : house ? trimC : wall * 0.9;
    c *= 1.0 - 0.15 * past(0.22 - corn, wy); if (masonry) c *= 1.0 - 0.3 * span(corn, wy, 0.6, 0.72);
    lay(past(cornH - corn, wy), c, pr, 0.0);
  }
  float wt = masonry ? 0.22 : 0.0;
  if (y < base + wt + 2.0 * wy) {
    vec3 c = masonry ? surfacePattern(vTrim, vec2(u, y), 1.0, seed, tr) : house ? vec3(0.3, 0.29, 0.27) * (0.9 + 0.2 * nzs(wuv * 3.0)) : wall * 0.82;
    if (masonry) { lay(past(base + wt - y, wy), c, pr, 0.0); c *= 0.88; }
    lay(past(base - y, wy), c * (1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.6, y))), 0.85, 0.0);
  }
  if (kD > 0.0) lay(kD, dA, dR, dM, dE, vec3(0.0));
  if (kL > 0.0) lay(kL, lA, 0.5, 0.0, lE, vec3(0.0));
}

void facade(out vec3 alb, out float rough, out float metal, out vec3 emis) {
  gGlow = 0.0;
  vec4 d = vec4(dFdx(vFac.xy), dFdy(vFac.xy));
  gPx = max(vec2(length(d.xz), length(d.yw)), 1e-4);
  facadeCore(max(abs(d.x) + abs(d.z), abs(d.y) + abs(d.w)), max(fwidth(vBW.x), fwidth(vBW.z)));
  alb = pAlb; rough = pRgh; metal = pMet; emis = pEms;
  if (gGlow > 0.001) emis += alb * vec3(1.0, 0.72, 0.42) * gGlow;
}
`;

export function makeFacadeMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uNight = U.uNight;
    shader.uniforms.uBSun = U.uSunDir; texUniforms(shader); blkUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aWall; attribute vec3 aTrim; attribute vec3 aRoof; attribute vec4 aWin; attribute vec4 aInfo; attribute vec2 aDoor;
        varying vec3 vWall; varying vec3 vTrim; varying vec3 vRoof; varying vec4 vWin; varying vec4 vInfo; varying vec4 vFac; varying vec3 vBN; varying vec3 vBW;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vWall = pow(aWall, vec3(2.2)); vTrim = pow(aTrim, vec3(2.2)); vRoof = pow(aRoof, vec3(2.2));
        vWin = vec4(aWin.xyz * 0.05, aWin.w); vInfo = aInfo; vFac = vec4(uv, aDoor.x * 0.1 - 0.1, aDoor.y);
        vBN = normal; vBW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        #define FQ ${FQ}
        #define SHOP_ROOMS 1
        uniform sampler2D uNoise; uniform float uNight; uniform vec3 uBSun;
        varying vec3 vWall; varying vec3 vTrim; varying vec3 vRoof; varying vec4 vWin; varying vec4 vInfo; varying vec4 vFac; varying vec3 vBN; varying vec3 vBW;
        ${GLSL_NOISE}
        ${GLSL_ROOF}
        ${GLSL_SURFACE}
        ${GLSL_WEATHER}
        ${GLSL_PANO}
        ${GLSL_FACADE}`)
      .replace('#include <map_fragment>', `
        vec3 fAlb; float fRough; float fMetal; vec3 fEmis;
        facade(fAlb, fRough, fMetal, fEmis);
        vec3 fN0 = normalize(vBN);
        if (abs(fN0.y) < 0.5) fAlb *= mix(0.72, 1.0, smoothstep(0.0, 1.6, vBW.y)); // contact shading at the wall base
        fAlb = weatherSurface(fAlb, fRough, vBW.xz, fN0.y + fBump.y, 1.0);
        diffuseColor.rgb = fAlb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * fBump);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += fEmis;');
  });
  return mat;
}

// Material for the instanced detail boxes: colour + material code per instance, patterns in world space.
export function makeDetailMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; texUniforms(shader); blkUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aDet; varying vec4 vDet; varying vec3 vDW; varying vec3 vDN; varying vec4 vDT;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vDet = aDet;
        mat3 dIM = mat3(instanceMatrix);
        vDT.zw = vec2(length(dIM[0]), length(dIM[2])); vDT.xy = (position.xz + 0.5) * vDT.zw;   // metres across the box's top, and its size
        vDN = mat3(modelMatrix) * (dIM * (normal / vec3(dot(dIM[0], dIM[0]), dot(dIM[1], dIM[1]), dot(dIM[2], dIM[2]))));
        vDW = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying vec4 vDet; varying vec3 vDW; varying vec3 vDN; varying vec4 vDT;
        ${GLSL_NOISE}
        ${GLSL_ROOF}
        ${GLSL_SURFACE}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        vec3 dn = normalize(vDN);
        vec3 dc = pow(vDet.rgb, vec3(2.2));
        float dcode = floor(vDet.a * 255.0 + 0.5);
        vec2 duv = abs(dn.y) > 0.7 ? vDW.xz : vec2(dot(vDW.xz, normalize(vec2(-dn.z, dn.x) + 1e-5)), vDW.y);
        float dR = 0.8, dM = 0.0, dfw = max(max(fwidth(duv.x), fwidth(duv.y)), 1e-4);
        if (dcode < 1.5) { dc = surfacePattern(dc, duv, 2.0, 0.0, dR); dc *= 0.94 + 0.1 * fbm3(duv * 1.3); dR = 0.78; }
        else if (dcode < 2.5) {                       // rooftop units: panel seams, fan grilles on top
          if (dn.y > 0.7) {
            vec2 cell = vDT.zw / max(floor(vDT.zw / 1.3), 1.0), fc = (fract(vDT.xy / cell) - 0.5) * cell;
            float r = length(fc), R = 0.4 * min(min(cell.x, cell.y), 1.6);
            dc *= mix(1.0, mix(0.425, 0.3 + 0.25 * step(0.5, fract(r * 17.0)), 1.0 - smoothstep(0.008, 0.03, dfw)), clamp((R - r) / dfw + 0.5, 0.0, 1.0));
          } else dc *= 1.0 - 0.08 * lineOf(abs(fract(duv.x / 1.1 + 0.5) - 0.5) * 1.1, 0.022, dfw);
          dc *= 0.9 + 0.12 * fbm3(duv * 0.9 + 4.0); dR = 0.5; dM = 0.35;
        }
        else if (dcode < 3.5) { dc = surfacePattern(dc, duv + vec2(0.37, 0.0), 0.0, 1.0, dR); }
        else if (dcode < 4.5) { dc *= 0.96 + 0.06 * nzs(duv * 5.0); dR = 0.55; }
        else if (dcode < 5.5) { dc *= 0.84 + 0.22 * fbm3(duv * 3.0); dR = 0.82; }
        else if (dcode < 6.5) { dc *= 0.88 + 0.16 * fbm3(duv * 2.2); dR = 0.9; }
        else if (dcode < 7.5) { dc *= (dn.y > 0.7 ? 1.0 - 0.14 * lineOf(abs(fract(duv.x / 0.14 + 0.5) - 0.5) * 0.14, 0.0056, dfw) : 1.0) * (0.9 + 0.15 * nzs(duv * vec2(0.5, 6.0))); dR = 0.7; }
        else { dc *= 0.9 + 0.1 * nzs(duv * 3.0); dR = 0.45; dM = 0.5; }
        if (abs(dn.y) < 0.7) dc *= mix(0.75, 1.0, smoothstep(0.0, 0.6, vDW.y));
        dc = weatherSurface(dc, dR, vDW.xz, dn.y, 1.0);
        diffuseColor.rgb = dc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = dR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = dM;');
  });
  return mat;
}
