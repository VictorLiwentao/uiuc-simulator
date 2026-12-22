// Research Park (round 12), part two: the shared toolkit both Research Park files build with, and the non-park half of
// the area: the South Neil Street commercial strip (Illini Plaza, Carriage Center, the restaurants, banks and shops down
// to Windsor Road), Ashton Woods Apartments at First and Windsor, the Illinois Fire Service Institute grounds on Gerty
// Drive, the School of Art and Design south studios, St. Mary's Cemetery's sheds, garages and the two silos.
// References (nothing ships), see scratchpad r12/rp/refs/NOTES.md: Street View May 2026 on Neil Street (concrete walk
// at the kerb, wood poles and wires, brick hip-roof offices with white porticoes, pylon signs, billboards) and on First
// Street at Ashton Woods (three-storey beige flat-roof blocks with balconies, wide lawns, lots), satellite imagery for
// the lots, drive-throughs, the FSI training yard and the studio sheds.
// This file is not a landmark module itself: research-park.js imports it. Its own meshes (one set of buckets from
// makeRP) stay within the per-file budget: brick, trim, glass, metal, roof, ground decals, painted furniture, the sign
// atlas and the two parked-car bodies (10 draw calls).
import { fogify, U } from '../env.js';
import { parkedCars } from './car-kit.js';
import { makeHall } from './hall-kit.js';
import { TU } from '../terrain.js';
import { GROUND } from '../layers.js';

// The renderer lifts every vertex by the real ground relief. Each building stands on a level pad baked into that relief,
// but where two buildings with different pads touch (the Water Survey wings sit 2.9 m apart) the 6 m texels blend the
// pads under the walls and bend them. reliefAt reads the same texture the GPU samples, so a building's vertices can be
// pre-offset to land on one level (its pad) whatever the relief does under them.
function reliefAt() {
  const tex = TU.uTerrain.value, X = TU.uTerrainXf.value;
  if (!tex || !tex.image || !tex.image.data || !TU.uTerrainK.value) return null;
  const { data, width: nx, height: nz } = tex.image, half = THREE_.DataUtils.fromHalfFloat;
  const W = 1 / X.z, D = 1 / X.w, dx = W / nx, dz = D / nz, at = (c, r) => half(data[r * nx + c]);
  return (x, z) => {
    let fx = (x - X.x) / dx - 0.5, fz = (z - X.y) / dz - 0.5;
    fx = Math.min(Math.max(fx, 0), nx - 1.001); fz = Math.min(Math.max(fz, 0), nz - 1.001);
    const c = fx | 0, r = fz | 0, tx = fx - c, tz = fz - r;
    const a = at(c, r) + (at(c + 1, r) - at(c, r)) * tx, b = at(c, r + 1) + (at(c + 1, r + 1) - at(c, r + 1)) * tx;
    return (a + (b - a) * tz) * TU.uTerrainK.value;
  };
}
let THREE_ = null;

// the area this builder owns (claims and props never cross it)
export const BOX = { x0: -1700, x1: -930, z0: 1420, z1: 2660 };
export const inBox = (x, z, m = 0) => x > BOX.x0 + m && x < BOX.x1 - m && z > BOX.z0 + m && z < BOX.z1 - m;

// ------------------------------------------------------------------------------------------------ geometry helpers
export const segD = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
export const pip = (x, z, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
export const ringD = (x, z, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) d = Math.min(d, segD(x, z, ring[i], ring[(i + 1) % ring.length])); return d; };
export const areaOf = (r) => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
// oriented frame of a footprint: angle of its longest edge, the extents along (u) and across (v) it
export function obb(ring) {
  let best = 0, ang = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
  const c = Math.cos(ang), s = Math.sin(ang);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const W = (u, v) => [u * c - v * s, u * s + v * c];
  return { ang, c, s, u0, u1, v0, v1, W, L: u1 - u0, D: v1 - v0, cx: W((u0 + u1) / 2, (v0 + v1) / 2) };
}

// ------------------------------------------------------------------------------------------------ the toolkit
// One instance = one set of buckets (one file's meshes). Everything is in world coordinates.
export function* makeRP(kit, tag, opts = {}) {
  const { THREE, world } = kit;
  const TAU = Math.PI * 2;
  const H = makeHall(kit);
  THREE_ = THREE; const relief = reliefAt();
  const G = { pave: [], paint: [], sign: [] };
  const stats = { buildings: 0, benches: 0, stalls: 0, cars: 0, trees: 0, shrubs: 0, signs: 0, storefronts: 0 };
  const log = [];
  let seed = opts.seed || 7919;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];

  // ---------------------------------------------------------------- what this builder owns: the box, plus extra zones
  // (polygons) handed over outside it (the I Hotel parcel east of First Street)
  const ZONES = (opts.zones || []).map(r => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { r, x0, x1, z0, z1 }; });
  const own = (x, z, m = 0) => inBox(x, z, m) || ZONES.some(Z => x > Z.x0 && x < Z.x1 && z > Z.z0 && z < Z.z1 && pip(x, z, Z.r) && ringD(x, z, Z.r) >= m);
  // ---------------------------------------------------------------- map lookups (the owned area plus a margin)
  const M0 = 40;
  let AX0 = BOX.x0 - M0, AX1 = BOX.x1 + M0, AZ0 = BOX.z0 - M0, AZ1 = BOX.z1 + M0;
  for (const Z of ZONES) { AX0 = Math.min(AX0, Z.x0 - M0); AX1 = Math.max(AX1, Z.x1 + M0); AZ0 = Math.min(AZ0, Z.z0 - M0); AZ1 = Math.max(AZ1, Z.z1 + M0); }
  const ROADS = [];
  world.roads.forEach((r, i) => {
    const f = r[2]; let hit = false;
    for (let k = 0; k < f.length; k += 2) if (f[k] / 10 > AX0 && f[k] / 10 < AX1 && f[k + 1] / 10 > AZ0 && f[k + 1] / 10 < AZ1) { hit = true; break; }
    if (!hit) return;
    const P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    ROADS.push({ i, cls: r[0], hw: r[1] / 20, nm: world.names[r[3]] || '', P, x0, x1, z0, z1 });
  });
  yield;
  const roadD = (x, z, R) => { let d = 1e9; for (let k = 0; k + 1 < R.P.length; k++) d = Math.min(d, segD(x, z, R.P[k], R.P[k + 1])); return d - R.hw; };
  const nearR = (R, x, z, m) => x > R.x0 - R.hw - m && x < R.x1 + R.hw + m && z > R.z0 - R.hw - m && z < R.z1 + R.hw + m;
  const clearOfRoads = (x, z, m, skip, maxCls = 99) => { for (const R of ROADS) { if (R.cls > maxCls || R.cls === 8 || (skip && skip.has(R)) || !nearR(R, x, z, m + 1)) continue; if (roadD(x, z, R) < m) return false; } return true; };
  // nearest road of some classes: { R, d, nx, nz } (n points from the road towards (x, z))
  const nearestRoad = (x, z, filt, reach = 60) => {
    let best = null;
    for (const R of ROADS) {
      if (filt && !filt(R)) continue; if (!nearR(R, x, z, reach)) continue;
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
        if (!best || d - R.hw < best.d) { const L = Math.sqrt(L2); best = { R, d: d - R.hw, px, pz, tx: dx / L, tz: dz / L, nx: (x - px) / (d || 1), nz: (z - pz) / (d || 1) }; }
      }
    }
    return best;
  };
  const BLD = [];
  world.b.forEach((b, bi) => {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { x0 = Math.min(x0, f[k] / 10); x1 = Math.max(x1, f[k] / 10); z0 = Math.min(z0, f[k + 1] / 10); z1 = Math.max(z1, f[k + 1] / 10); }
    if (x1 < AX0 || x0 > AX1 || z1 < AZ0 || z0 > AZ1) return;
    const ring = []; for (let k = 0; k < f.length; k += 2) ring.push([f[k] / 10, f[k + 1] / 10]);
    BLD.push({ ring, x0, x1, z0, z1, id: b[7], bi });
  });
  yield;
  const nearBuilding = (x, z, m) => { for (const B of BLD) { if (x < B.x0 - m || x > B.x1 + m || z < B.z0 - m || z > B.z1 + m) continue; if (pip(x, z, B.ring) || ringD(x, z, B.ring) < m) return true; } return false; };
  const AREAS = [];
  for (const a of world.areas) {
    const f = a[1], r = []; let inb = false;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; r.push([x, z]); if (x > AX0 && x < AX1 && z > AZ0 && z < AZ1) inb = true; }
    if (inb) AREAS.push({ cls: a[0], r, A: Math.abs(areaOf(r)) });
  }
  const inArea = (x, z, cls) => AREAS.some(a => (!cls || a.cls === cls) && pip(x, z, a.r));
  // shop doors from the map's storefront records (the game makes its doors from the same list)
  const SHOPS = [];
  { const S = world.street; if (S && S.shops) for (const s of S.shops) { const b = world.b[s[9]]; if (!b) continue; const ax = s[0] / 10, az = s[1] / 10, bx = s[2] / 10, bz = s[3] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 2.4) continue; SHOPS.push({ id: b[7], x: (ax + bx) / 2, z: (az + bz) / 2, nx: (bz - az) / L, nz: -(bx - ax) / L, w: L, name: (s[6] & 2) ? '' : (S.names[s[5]] || ''), cat: s[4] }); } }

  // point obstacles on a hash grid: map trees, landmark trees, map props, street furniture
  const CELL = 8, GRID = new Map();
  const gk = (i, j) => i * 100003 + j;
  const addPt = (x, z, r) => { if (x < AX0 || x > AX1 || z < AZ0 || z > AZ1) return; const k = gk(Math.floor(x / CELL), Math.floor(z / CELL)); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push([x, z, r]); };
  const clearOfPts = (x, z, r) => {
    const i0 = Math.floor((x - r - 5) / CELL), i1 = Math.floor((x + r + 5) / CELL), j0 = Math.floor((z - r - 5) / CELL), j1 = Math.floor((z + r + 5) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = GRID.get(gk(i, j)); if (a) for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; }
    return true;
  };
  { const T = world.trees; for (let i = 0; i + 3 < T.length; i += 4) addPt(T[i] / 10, T[i + 1] / 10, 1.6); }
  for (const t of world._lmTrees || []) addPt(t.x, t.z, t.kind === 'shrub' ? 0.6 : 1.4);
  for (const k of Object.keys(world.props || {})) for (const p of world.props[k]) addPt(p[0] / 10, p[1] / 10, k === 'bench' ? 2.5 : k === 'bike' ? 3.5 : 1.2);
  { const S = world.street || {}; const flatPts = (arr, n, r) => { if (arr) for (let i = 0; i + 1 < arr.length; i += n) addPt(arr[i] / 10, arr[i + 1] / 10, r); };
    flatPts(S.stops, 4, 0.8); flatPts(S.hydrants, 3, 0.9); flatPts(S.cans, 3, 0.9); flatPts(S.blades, 6, 0.8); flatPts(S.bus, 5, 4.2); flatPts(S.boxes, 3, 0.8); flatPts(S.meters, 3, 0.6); }
  for (const s of SHOPS) addPt(s.x + s.nx * 1.5, s.z + s.nz * 1.5, 3.2);
  yield;
  // lamps.js candidate spots beside streets and wide paths
  {
    const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
    for (const R of ROADS) {
      const path = R.cls === 3 || R.cls === 5 || (R.cls === 4 && R.hw * 2 >= 2.0), street = R.cls <= 1;
      if (!path && !street) continue;
      const sp = street ? (R.cls === 0 ? 36 : 48) : 26;
      let total = 0; for (let k = 0; k + 1 < R.P.length; k++) total += Math.hypot(R.P[k + 1][0] - R.P[k][0], R.P[k + 1][1] - R.P[k][1]);
      let s = total < sp ? total / 2 : sp * (0.3 + 0.4 * hash(R.i + (street ? 0.5 : 0.25)));
      const offs = street ? [R.hw + 0.9, R.hw + 2.4] : [R.hw + 0.6, R.hw + 1.4];
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        let t = s; for (; t <= L; t += sp) { const x = a[0] + dx * t, z = a[1] + dz * t; for (const o of offs) { addPt(x - dz * o, z + dx * o, 1.3); addPt(x + dz * o, z - dx * o, 1.3); } }
        s = t - L;
      }
    }
    for (const p of (world.props && world.props.lamp) || []) addPt(p[0] / 10, p[1] / 10, 1.2);
  }
  function spotOK(x, z, r, { road = 0.35, bld = 1.2, pts = true, skip = null, area = true, box = true } = {}) {
    if (box && !own(x, z, r + 0.5)) return false;
    if (nearBuilding(x, z, bld + r)) return false;
    if (road !== null && !clearOfRoads(x, z, road + r, skip)) return false;
    if (pts && !clearOfPts(x, z, r)) return false;
    if (area && inArea(x, z, 'parking')) return false;
    if (inArea(x, z, 'water')) return false;
    return true;
  }
  const findSpot = (x, z, ok, reach = 6) => {
    if (ok(x, z)) return [x, z];
    for (let r = 0.75; r <= reach; r += 0.75) { const n = Math.max(6, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k / n * TAU + r; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; } }
    return null;
  };
  let vegLeft = opts.veg ?? 200;
  const tree = (x, z, h, kind, r = 1.6, y = 0, force = false) => { if (vegLeft <= 0 || (!force && !clearOfPts(x, z, r)) || !own(x, z, 1)) return false; kit.tree(x, y, z, h, kind); addPt(x, z, r); vegLeft--; stats.trees++; return true; };
  const shrub = (x, y, z, h, w, tint) => { if (vegLeft <= 0 || !own(x, z, 0.5)) return false; kit.shrub(x, y, z, h, w, tint); addPt(x, z, w * 0.4); vegLeft--; stats.shrubs++; return true; };

  // ---------------------------------------------------------------- geometry into buckets
  const put = (bucket, g, col) => { if (col) kit.tint(g, col); G[bucket].push(g); return g; };
  const xf = (g, x, y, z, ry) => { if (ry) g.rotateY(ry); return g.translate(x, y, z); };
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const cy = (r0, r1, h, x, y, z, seg = 8) => new THREE.CylinderGeometry(r0, r1, h, seg, 1).translate(x, y + h / 2, z);
  const beamG = (a, b, w, d) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const g = new THREE.BoxGeometry(w, d, L); g.applyMatrix4(new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(0, 1, 0)));
    return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // a flat rectangle on the ground (centre, length along angle 'ang', width across), split into ~cell pieces so it
  // follows the drawn terrain
  function flat(bucket, cx, cz, len, wid, ang, y, col, cell = 3) {
    const nx = Math.max(1, Math.ceil(len / cell)), nz = Math.max(1, Math.ceil(wid / cell));
    const g = new THREE.PlaneGeometry(len, wid, nx, nz).rotateX(-Math.PI / 2).rotateY(-ang).translate(cx, y, cz);
    return put(bucket, g.toNonIndexed(), col);
  }
  function flatPoly(bucket, ring, y, col) {
    const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    return put(bucket, g, col);
  }
  // a ring-shaped band on the ground (a kerb, a pond edge) from ring offset d0 to d1, y high
  function bandRing(bucket, ring, d0, d1, y, col, wall = 0) {
    const a = kit.offset(ring, d1), b = kit.offset(ring, d0);
    const g = kit.extrude(a, 0, y, [b]);
    return put(bucket, g, col);
  }

  // ---------------------------------------------------------------- the sign atlas (one 2048 canvas)
  const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const cx2 = cv.getContext('2d');
  const font = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  function txt(s, x, y, px, col, w = 'bold', align = 'center', maxW) { cx2.font = font(w, px); cx2.fillStyle = col; cx2.textAlign = align; cx2.textBaseline = 'middle'; cx2.fillText(s, x, y, maxW); }
  // cells: a 4 x 4 grid of 512 x 128 panels (rows 0-3), then 512 x 96 sign bands from y = 512
  let cellN = 0, bandN = 0, bigN = 0;
  const R_ = { glow: [1984, 1984, 2048, 2048], white: [1920, 1984, 1984, 2048] };
  cx2.fillStyle = '#fff4dc'; cx2.fillRect(...R_.glow.slice(0, 2), 64, 64);
  cx2.fillStyle = '#f4f2ec'; cx2.fillRect(...R_.white.slice(0, 2), 64, 64);
  // a monument panel 512 x 128: up to two lines; style { bg, ink, sub, rule }
  function panel(l1, l2 = '', st = {}) {
    if (cellN >= 16) return null;
    const x = (cellN % 4) * 512, y = Math.floor(cellN / 4) * 128; cellN++;
    cx2.fillStyle = st.bg || '#e9e3d4'; cx2.fillRect(x, y, 512, 128);
    if (st.rule) { cx2.fillStyle = st.rule; cx2.fillRect(x, y + 118, 512, 10); }
    if (l2) { txt(l1, x + 256, y + 50, st.px || 44, st.ink || '#1d2b45', '700', 'center', 480); txt(l2, x + 256, y + 96, 26, st.sub || '#5a4a3a', '600', 'center', 480); }
    else txt(l1, x + 256, y + 62, st.px || 48, st.ink || '#1d2b45', '700', 'center', 480);
    return [x, y, x + 512, y + 128];
  }
  // a storefront / fascia band 512 x 96 (text auto-shrinks to fit)
  function band(text, st = {}) {
    if (bandN >= 52) return null;
    const x = (bandN % 4) * 512, y = 512 + Math.floor(bandN / 4) * 96; bandN++;
    cx2.fillStyle = st.bg || '#1f2a33'; cx2.fillRect(x, y, 512, 96);
    if (st.draw) { st.draw(cx2, x, y, 512, 96, font); return [x, y, x + 512, y + 96]; }
    let px = st.px || 54; cx2.font = font(800, px); while (cx2.measureText(text).width > 470 && px > 20) { px -= 2; cx2.font = font(800, px); }
    txt(text, x + 256, y + 50, px, st.ink || '#ffffff', '800', 'center', 490);
    return [x, y, x + 512, y + 96];
  }
  // a free canvas cell 256 x 256 from y = 1792 (for the Research Park identity mark, pylons, etc.)
  function big(draw) {
    if (bigN >= 7) return null;
    const x = bigN * 256, y = 1792; bigN++;
    draw(cx2, x, y, 256, 256);
    return [x, y, x + 256, y + 256];
  }
  let atlasTex = null;
  function face(r, w, h, x, y, z, ry) {
    if (!r) return null;
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / AT, 1 - (r[1] + (1 - uv.getY(i)) * (r[3] - r[1])) / AT);
    xf(g, x, y, z, ry); G.sign.push(g); stats.signs++; return g;
  }
  // a face in a hall-kit wall frame: centred at u, from y0 to y1, at depth dep (negative = proud)
  function faceF(r, F, u, y0, y1, w, dep) { const p = F.P(u, (y0 + y1) / 2, dep); return face(r, w, y1 - y0, p[0], p[1], p[2], Math.atan2(F.n[0], F.n[2])); }
  function glowBox(w, h, d, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, r = R_.glow;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + 8 + uv.getX(i) * (r[2] - r[0] - 16)) / AT, 1 - (r[1] + 8 + (1 - uv.getY(i)) * (r[3] - r[1] - 16)) / AT);
    G.sign.push(xf(g.translate(0, h / 2, 0), x, y, z, ry));
  }

  // ---------------------------------------------------------------- prefabs (local: front = +z, origin at the foot)
  const PRE = {};
  const M4 = new THREE.Matrix4();
  const pre = (name, fn) => { const L = []; fn((bucket, g, col) => { if (col) kit.tint(g, col); L.push([bucket, g.index ? g.toNonIndexed() : g]); }); PRE[name] = L; };
  function place(name, x, z, ry, y = 0) { M4.makeRotationY(ry).setPosition(x, y, z); for (const [b, g] of PRE[name]) { const c = g.clone().applyMatrix4(M4); if (b === 'BR' || b === 'TR' || b === 'MT') H[b].g.push(c); else G[b].push(c); } }
  const C = {
    conc: '#bdb7aa', concLt: '#cdc8bc', concDk: '#a39d91', paint: '#eeeeea', yellow: '#e2c23a', blue: '#2b5cab', curb: '#c2bcb0',
    mulch: '#4a3a2c', steel: '#2d3134', steelLt: '#5d6468', wood: '#8a5d3a', woodDk: '#6e4a2f', galv: '#9aa0a3',
    navy: '#13294b', orange: '#e84a27', brick: '#8a4b3d', stoneCap: '#d3c9b4', bronze: '#4a4038', rp: '#2c3a46',
  };
  // a modern office-plaza bench: dark steel frame, slatted wood seat and back (1.8 m)
  pre('bench', (A) => {
    for (const sx of [-0.8, 0.8]) { A('paint', bx(0.06, 0.44, 0.5, sx, 0, -0.02), '#2a2d30'); A('paint', bx(0.06, 0.45, 0.06, sx, 0.44, -0.24), '#2a2d30'); }
    A('paint', bx(1.8, 0.05, 0.46, 0, 0.42, 0), C.wood);
    A('paint', bx(1.8, 0.32, 0.04, 0, 0.52, -0.25), C.wood);
  });
  // a backless granite-top seat block (plazas)
  pre('seatblock', (A) => { A('TR', bx(2.2, 0.42, 0.6, 0, 0, 0), '#b9b3a6'); A('paint', bx(2.0, 0.04, 0.5, 0, 0.42, 0), C.wood); });
  // steel litter and recycling bins
  pre('bins', (A) => {
    A('paint', cy(0.27, 0.27, 0.92, -0.32, 0, 0, 8), '#2b2f33'); A('paint', cy(0.3, 0.3, 0.06, -0.32, 0.92, 0, 8), '#1d2023');
    A('paint', cy(0.27, 0.27, 0.92, 0.32, 0, 0, 8), '#245aa0'); A('paint', cy(0.3, 0.3, 0.06, 0.32, 0.92, 0, 8), '#1d3f73');
  });
  pre('picnic', (A) => {
    A('paint', bx(1.9, 0.05, 0.75, 0, 0.74, 0), C.wood);
    for (const s of [-1, 1]) A('paint', bx(1.9, 0.045, 0.28, 0, 0.44, s * 0.66), C.woodDk);
    for (const sx of [-0.7, 0.7]) { for (const s of [-1, 1]) A('paint', beamG([sx, 0.02, s * 0.78], [sx, 0.74, s * 0.12], 0.05, 0.05), C.galv); A('paint', bx(0.05, 0.05, 1.7, sx, 0.4, 0), C.galv); }
  });
  // patio table with an umbrella (plazas, restaurant patios)
  pre('umbrella', (A) => {
    A('paint', cy(0.45, 0.45, 0.04, 0, 0.72, 0, 10), '#33363a'); A('paint', cy(0.04, 0.04, 2.3, 0, 0, 0, 6), '#d8d8d4');
    A('paint', kit.canopy(1.4, 0.45, 0, 2.13, 0), '#2f4f5f');
    for (const a of [0, 1.57, 3.14, 4.71]) A('paint', bx(0.4, 0.45, 0.4, Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75), '#3a3d40');
  });
  pre('planter', (A) => { A('TR', cy(0.7, 0.62, 0.55, 0, 0, 0, 10), C.concLt); A('paint', cy(0.62, 0.62, 0.03, 0, 0.53, 0, 10), '#3f3328'); });
  pre('bollard', (A) => { A('paint', cy(0.11, 0.11, 0.95, 0, 0, 0, 8), '#3a3d40'); });
  // a lot light: concrete base, square steel pole, two shoebox heads (9 m)
  pre('pole', (A) => {
    A('TR', cy(0.28, 0.3, 0.6, 0, 0, 0, 8), C.concLt);
    A('MT', bx(0.16, 8.6, 0.16, 0, 0.6, 0), '#4c5156');
    for (const s of [-1, 1]) { A('MT', bx(0.08, 0.08, 1.0, 0, 8.95, s * 0.55), '#4c5156'); A('MT', bx(0.48, 0.15, 0.7, 0, 8.86, s * 1.3), '#3b4045'); }
  });
  // a hoop bike rack (five inverted U)
  pre('rack', (A) => { for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.8; A('paint', bx(0.05, 0.85, 0.05, x, 0, -0.35), '#2f3336'); A('paint', bx(0.05, 0.85, 0.05, x, 0, 0.35), '#2f3336'); A('paint', bx(0.05, 0.05, 0.75, x, 0.85, 0), '#2f3336'); } });
  // a wood utility pole is streetlife's; a billboard on two steel masts (Neil Street)
  pre('billboard', (A) => {
    for (const s of [-2.2, 2.2]) A('MT', bx(0.35, 6.5, 0.35, s, 0, 0), '#6c7074');
    A('MT', bx(9.0, 3.2, 0.3, 0, 6.3, 0), '#3b3f43'); A('MT', bx(9.4, 0.1, 0.9, 0, 6.1, 0.3), '#55595d');
  });

  yield;

  // ---------------------------------------------------------------- placement wrappers
  const SEATS = [];
  function bench(x, z, ry, o = {}) {
    if (!o.force && !spotOK(x, z, 1.05, o)) return false;
    place('bench', x, z, ry); kit.collideBox(x - Math.sin(ry) * 0.05, z - Math.cos(ry) * 0.05, 1.8, 0.5, -ry, 0.9);
    SEATS.push([x, z]); addPt(x, z, 1.1); stats.benches++; return true;
  }
  function bins(x, z, ry, o = {}) { if (!o.force && !spotOK(x, z, 0.7, o)) return false; place('bins', x, z, ry); kit.collideBox(x, z, 1.25, 0.62, -ry, 1.0); addPt(x, z, 0.8); return true; }
  function picnic(x, z, ry, o = {}) { if (!o.force && !spotOK(x, z, 1.3, o)) return false; place('picnic', x, z, ry); kit.collideBox(x, z, 1.95, 1.7, -ry, 0.78); addPt(x, z, 1.5); return true; }
  function umbrella(x, z, o = {}) { if (!o.force && !spotOK(x, z, 1.2, o)) return false; place('umbrella', x, z, 0); kit.collideCircle(x, z, 0.5, 0.8); addPt(x, z, 1.4); return true; }
  function planter(x, z, o = {}) { if (!o.force && !spotOK(x, z, 0.75, o)) return false; place('planter', x, z, 0); shrub(x, 0.53, z, 0.75, 1.0, o.tint || null); kit.collideCircle(x, z, 0.72, 0.55); addPt(x, z, 0.8); return true; }
  function rack(x, z, ry, o = {}) { if (!o.force && !spotOK(x, z, 1.8, o)) return false; place('rack', x, z, ry); kit.collideBox(x, z, 3.4, 0.8, -ry, 0.9); addPt(x, z, 2.0); return true; }
  const pad = (x, z, w, d, ry, col = C.conc, y = 0.035) => flat('pave', x, z, w, d, -ry, y, col);

  // ---------------------------------------------------------------- facades and buildings
  // A wall edge from hall-kit ringFrames: draws windows by floor, entries, storefronts and accents.
  // st: { mat: 'BR'|'TR'|'MT', c (wall), n floors, gf (ground floor height), fh, bay, wr (window share of a bay), pierMin,
  //       sill, gSill, head (gap under the next floor), D (reveal), glass, frame, ribbon (thin metal piers), band: [c, h]
  //       (a proud sill band each floor), plinth: [c, h], pil: [c, w, every] (proud strips), mull: spacing, top (wall top) }
  function facadeEdge(e, st, H0, zones) {
    const { F, L } = e;
    const M = H[st.mat || 'BR'], c = st.c, top = H0;
    const n = st.n, gf = st.gf ?? st.fh, fh = st.fh;
    const yb = (f) => (f === 0 ? 0 : gf + (f - 1) * fh);
    const D = st.D ?? 0.2, glass = st.glass || '#26343d', frame = st.frame || '#cfd2d2';
    if (L < (st.minEdge ?? 3.2) || st.blank) { H.fq(M, c, F, 0, L, 0, top, 0); return; }
    const win = (f) => {
      const y0 = yb(f), h = f === 0 ? gf : fh;
      const sill = y0 + (f === 0 ? (st.gSill ?? st.sill ?? 0.9) : (st.sill ?? 0.9)), head = y0 + h - (st.head ?? 0.75);
      return [sill, Math.min(head, top - 0.25)];
    };
    // solid wall pieces are drawn as horizontal strips between window bands
    const bands = []; for (let f = 0; f < n; f++) { const [s, h] = win(f); if (h - s > 0.4) bands.push([s, h, f]); }
    let yPrev = 0;
    // per-floor wall finish (st.floorC: { floor: [bucket, colour] }, e.g. a stone ground floor, an EIFS top floor)
    const FM = (f) => { const o = st.floorC && st.floorC[f]; return o ? [H[o[0]], o[1]] : [M, c]; };
    const st0 = st.floorC && st.floorC[0] ? { ...st, mat: st.floorC[0][0], c: st.floorC[0][1] } : st;
    const solid = (y0, y1, segs, f = 0) => { if (y1 - y0 < 0.005) return; const [Mf, cf] = FM(f); for (const [u0, u1] of segs) if (u1 - u0 > 0.01) H.fq(Mf, cf, F, u0, u1, y0, y1, 0); };
    const ez = (zones || []).filter(z => z.u1 > 0.3 && z.u0 < L - 0.3).map(z => ({ ...z, u0: Math.max(0.15, z.u0), u1: Math.min(L - 0.15, z.u1) })).sort((a, b) => a.u0 - b.u0);
    const minus = (segs, cut) => { const out = []; for (const [a, b] of segs) { let cur = a; for (const z of cut) { if (z.u1 <= cur || z.u0 >= b) continue; if (z.u0 > cur) out.push([cur, z.u0]); cur = Math.max(cur, z.u1); } if (cur < b) out.push([cur, b]); } return out; };
    const full = [[0, L]];
    const bayU = [];   // pier centres of the upper floors (for pilasters)
    const windowBand = (u0, u1, ys, yh, f) => {
      const m = st.margin ?? 0.7, len = u1 - u0 - 2 * m;
      if (len < 1.6) { const [Mf, cf] = FM(f); H.fq(Mf, cf, F, u0, u1, ys, yh, 0); return; }
      const nb = Math.max(1, Math.round(len / (st.bay || 3.4))), p = len / nb;
      const w = st.ribbon ? p - (st.pier ?? 0.12) : Math.min(p - (st.pierMin ?? 0.5), p * (st.wr ?? 0.6));
      const piers = []; let cur = u0;
      for (let k = 0; k < nb; k++) { const cu = u0 + m + p * (k + 0.5); piers.push([cur, cu - w / 2]); cur = cu + w / 2; if (f > 0 && k > 0) bayU.push(u0 + m + p * k); }
      piers.push([cur, u1]);
      const [Mf, cf] = FM(f), PM = st.ribbon ? H.MT : Mf, pc = st.ribbon ? (st.pierC || frame) : cf, Dp = st.ribbon ? (st.D ?? 0.1) : D;
      for (const [a, b] of piers) {
        if (b - a < 0.005) continue;
        H.fq(PM, pc, F, a, b, ys, yh, 0);
        if (a > u0 + 0.01) H.sq(PM, pc, F, a, ys, yh, 0, Dp, -1);
        if (b < u1 - 0.01) H.sq(PM, pc, F, b, ys, yh, 0, Dp, 1);
      }
      H.fq(H.GL, glass, F, u0 + 0.01, u1 - 0.01, ys, yh, Dp);
      { const sc = st.sillC || (st.mat === 'BR' ? '#cfc6b2' : c); H.hq(H.TR, sc, F, u0, u1, ys, -0.04, Dp, 1); H.fq(H.TR, sc, F, u0, u1, ys - 0.07, ys, -0.04); H.hq(H.TR, sc, F, u0, u1, ys - 0.07, -0.04, 0, -1); }
      H.hq(PM, pc, F, u0, u1, yh, 0, Dp, -1);
      // mullions and a transom
      const ms = st.mull ?? (st.ribbon ? 0 : 1.5);
      for (let k = 0; k < nb; k++) {
        const cu = u0 + m + p * (k + 0.5), a = cu - w / 2, b = cu + w / 2;
        if (ms > 0 && w > ms * 1.2) { const nm = Math.round(w / ms); for (let j = 1; j < nm; j++) { const um = a + w * j / nm; H.fq(H.MT, frame, F, um - 0.035, um + 0.035, ys, yh, Dp - 0.02); } }
        if (st.transom && yh - ys > 1.6) { const yt = ys + (yh - ys) * st.transom; H.fq(H.MT, frame, F, a, b, yt - 0.03, yt + 0.03, Dp - 0.02); }
      }
    };
    for (const [ys, yh, f] of bands) {
      const segs = f === 0 ? minus(full, ez) : full;
      solid(yPrev, ys, f === 0 ? minus(full, ez) : full, f);
      for (const [a, b] of segs) windowBand(a, b, ys, yh, f);
      yPrev = yh;
      if (f === 0) {   // the entry zones: storefront glass or an office entrance, the wall above them drawn here
        for (const z of ez) { entry(F, z, st0, yh); }
      }
    }
    // the ground floor has no window band at all (a blank storey): still cut the entries
    if (!bands.some(b => b[2] === 0)) { const ent = Math.min(top, 3.4); solid(0, ent, minus(full, ez)); for (const z of ez) entry(F, z, st0, ent); yPrev = Math.max(yPrev, ent); }
    solid(yPrev, top, full, n - 1);
    if (st.band) for (const [ys, , f] of bands) if ((f > 0 || st.bandG) && (!st.bandOnly || st.bandOnly.includes(f))) H.slab(H.TR, st.band[0], F, 0, L, ys - (st.band[1] || 0.3), ys - 0.02, -0.04, 0);
    if (st.plinth) for (const [a, b] of minus(full, ez)) H.slab(H.TR, st.plinth[0], F, a, b, 0, st.plinth[1], -0.075, 0);   // proud of the bands (4 cm), piers (6) and pilasters (6 cm) it meets
    if (st.pil && n > 1) { const [pc, pw, ev] = st.pil; bayU.filter((u, k) => k % (ev || 1) === 0 && !ez.some(z => u > z.u0 - 1 && u < z.u1 + 1)).forEach(u => H.slab(H.TR, pc, F, u - pw / 2, u + pw / 2, 0.15, top - 0.2, -0.06, 0)); }
    if (st.cornerPier) { H.slab(st.cornerPier[1] ? H[st.cornerPier[1]] : H.TR, st.cornerPier[0], F, 0, 0.7, 0, top, -0.05, 0); H.slab(st.cornerPier[1] ? H[st.cornerPier[1]] : H.TR, st.cornerPier[0], F, L - 0.7, L, 0, top, -0.05, 0); }
  }
  // an entry zone on a facade: kind 'shop' (storefront + fascia sign), 'office' (glass doors, canopy), 'garage'
  // (overhead doors), 'portico' (white columns and a pediment, the hip-roof offices on Neil Street)
  function entry(F, z, st, yTop) {
    const { u0, u1 } = z, uc = (u0 + u1) / 2, w = u1 - u0, M = H[st.mat || 'BR'], c = st.c;
    const frame = z.frame || st.sfFrame || '#3a3e42';
    if (z.kind === 'garage') {
      const dh = Math.min(yTop - 0.3, z.dh || 4.2);
      H.fq(H.MT, z.doorC || '#d9dad6', F, u0 + 0.1, u1 - 0.1, 0, dh, 0.12);
      for (let y = 0.55; y < dh - 0.1; y += 0.55) H.fq(H.MT, '#b9bbb8', F, u0 + 0.1, u1 - 0.1, y - 0.02, y + 0.02, 0.1);
      H.sq(M, c, F, u0 + 0.1, 0, dh, 0, 0.12, 1); H.sq(M, c, F, u1 - 0.1, 0, dh, 0, 0.12, -1); H.hq(M, c, F, u0 + 0.1, u1 - 0.1, dh, 0, 0.12, -1);
      H.fq(M, c, F, u0, u0 + 0.1, 0, dh, 0); H.fq(M, c, F, u1 - 0.1, u1, 0, dh, 0);
      H.fq(M, c, F, u0, u1, dh, yTop, 0);
      pad(...F.P(uc, 0, -2.5).filter((v, i) => i !== 1), w, 5, Math.atan2(F.n[0], F.n[2]), C.concLt, 0.03);
      return;
    }
    const gTop = z.kind === 'shop' ? Math.min(yTop, 3.1) : Math.min(yTop, 3.3), Dg = z.kind === 'shop' ? 0.18 : 0.45;
    H.fq(H.GL, z.glass || '#2a3b46', F, u0, u1, 0.05, gTop, Dg);
    // frame: jambs, head, mullions, the door pair with push bars
    const q = (a, b, y0, y1) => H.fq(H.MT, frame, F, a, b, y0, y1, Dg - 0.03);
    q(u0, u0 + 0.08, 0, gTop); q(u1 - 0.08, u1, 0, gTop); q(u0, u1, gTop - 0.08, gTop); q(u0, u1, 0, 0.12);
    const dw = Math.min(1.9, w * 0.45);
    q(uc - dw / 2 - 0.06, uc - dw / 2, 0, 2.3); q(uc + dw / 2, uc + dw / 2 + 0.06, 0, 2.3); q(uc - 0.03, uc + 0.03, 0, 2.3); q(uc - dw / 2, uc + dw / 2, 2.25, 2.35);
    for (const s of [-1, 1]) q(uc + s * dw * 0.25 - 0.2, uc + s * dw * 0.25 + 0.2, 1.0, 1.05);
    for (let um = u0 + 1.4; um < uc - dw / 2 - 0.6; um += 1.4) q(um - 0.03, um + 0.03, 0, gTop);
    for (let um = u1 - 1.4; um > uc + dw / 2 + 0.6; um -= 1.4) q(um - 0.03, um + 0.03, 0, gTop);
    // reveals and the wall above
    H.sq(M, c, F, u0, 0, gTop, 0, Dg, 1); H.sq(M, c, F, u1, 0, gTop, 0, Dg, -1); H.hq(M, c, F, u0, u1, gTop, 0, Dg, -1);
    if (yTop > gTop + 0.01) H.fq(M, c, F, u0, u1, gTop, yTop, 0);
    const ang = Math.atan2(F.n[0], F.n[2]);
    const [px, , pz] = F.P(uc, 0, -1.8);
    if (z.kind === 'shop') {
      stats.storefronts++;
      // fascia sign band with the name, a slim awning on some
      const sy0 = gTop + 0.2, sy1 = Math.min(sy0 + 0.75, (st.top || 99) - 0.35);
      if (z.name && sy1 - sy0 > 0.3) {
        const r = band(z.name.toUpperCase().length > 26 ? z.name : z.name.toUpperCase(), { bg: z.signBg || '#1f2a33', ink: z.signInk || '#ffffff' });
        const sw = Math.min(w - 0.2, (sy1 - sy0) * 5.33);
        H.fbx(H.MT, '#2a2e32', F, uc - sw / 2 - 0.05, uc + sw / 2 + 0.05, sy0 - 0.05, sy1 + 0.05, -0.12, 0);
        faceF(r, F, uc, sy0, sy1, sw, -0.125);
      }
      if (z.awning) { const ac = z.awning; H.fbx(H.MT, ac, F, u0 + 0.1, u1 - 0.1, gTop + 0.02, gTop + 0.14, -1.3, 0); H.fbx(H.MT, ac, F, u0 + 0.1, u1 - 0.1, gTop - 0.25, gTop + 0.02, -1.32, -1.2); }
      pad(px, pz, w + 0.6, 3.4, ang, C.concLt, GROUND.over);
    } else if (z.kind === 'portico') {
      const pw = w + 1.6, dep = 2.6, ph = Math.min(yTop + 0.2, 3.9);
      for (const s of [-1, 1]) for (const d of [0.25, dep - 0.25]) { const p = F.P(uc + s * (pw / 2 - 0.3), 0, -d); H.cyl(H.TR, '#f1efe9', 0.17, 0.2, ph, p[0], 0, p[2], 10); kit.collideCircle(p[0], p[2], 0.22, ph); }
      H.fbx(H.TR, '#f1efe9', F, uc - pw / 2, uc + pw / 2, ph, ph + 0.45, -dep, 0);
      const a = F.P(uc - pw / 2, ph + 0.45, -dep), b = F.P(uc + pw / 2, ph + 0.45, -dep), m = F.P(uc, ph + 1.5, -dep);
      H.tri(H.TR, '#f1efe9', a, b, m, F.n);
      const a2 = F.P(uc - pw / 2, ph + 0.45, 0), b2 = F.P(uc + pw / 2, ph + 0.45, 0), m2 = F.P(uc, ph + 1.5, 0);
      H.quad(H.RF, st.roofC || '#5a5e60', a, m, m2, a2, [-F.d[0], 1, -F.d[2]]); H.quad(H.RF, st.roofC || '#5a5e60', m, b, b2, m2, [F.d[0], 1, F.d[2]]);
      pad(...F.P(uc, 0, -dep / 2).filter((v, i) => i !== 1), pw + 0.4, dep + 0.4, ang, C.concLt, 0.05);
    } else {
      // office entry: a flat canopy on two posts, a concrete apron
      const cw = w + 1.2, cd = z.canopy ?? 2.6, cyy = Math.min(gTop + 0.35, 3.8);
      if (cd > 0) {
        H.fbx(H.MT, z.canopyC || '#e9e9e6', F, uc - cw / 2, uc + cw / 2, cyy, cyy + 0.32, -cd, 0);
        for (const s of [-1, 1]) { const p = F.P(uc + s * (cw / 2 - 0.25), 0, -cd + 0.25); H.cyl(H.MT, '#3b3f43', 0.1, 0.1, cyy, p[0], 0, p[2], 8); kit.collideCircle(p[0], p[2], 0.14, cyy); }
        glowBox(cw - 1.0, 0.02, 0.5, ...F.P(uc, cyy - 0.02, -cd / 2), ang);
      }
      pad(px, pz, w + 2.5, 3.8, ang, C.concLt, GROUND.over);
    }
  }
  // the roof: flat membrane inside a coping band (with rooftop units), or a hip / gable / low metal gable over the
  // footprint's oriented box
  function roofOf(ring, top, st, B) {
    const rt = st.roof || 'flat';
    if (rt === 'flat') {
      const cope = st.cope || '#d9d9d4';
      const hTop = top + (st.parapet ?? 0.9);
      H.ext(st.copeM ? H[st.copeM] : H.MT, cope, kit.offset(ring, st.copeOut ?? 0.06), top, hTop, [kit.offset(ring, -0.28)]);
      const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, top + 0.15, 0); H.add(H.RF, g, st.roofC || '#8f9290');
      // rooftop units on bigger roofs
      const A = Math.abs(areaOf(ring));
      const nu = st.rtus ?? Math.min(6, Math.floor(A / 450));
      const ob = obb(ring);
      for (let k = 0, tries = 0; k < nu && tries < 30; tries++) {
        const u = ob.u0 + 3 + rnd() * Math.max(0.1, ob.L - 6), v = ob.v0 + 3 + rnd() * Math.max(0.1, ob.D - 6), [x, z] = ob.W(u, v);
        const w = 1.6 + rnd() * 2.2, d = 1.4 + rnd() * 1.4;
        if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => { const p = ob.W(u + a * (w / 2 + 1), v + b * (d / 2 + 1)); return pip(p[0], p[1], ring); })) continue;
        const g2 = kit.box(w, 1.3, d, x, top + 0.15, z, -ob.ang); H.add(H.MT, g2, '#b8bbbb');
        if (rnd() < 0.5) H.add(H.MT, kit.cyl(0.4, 0.45, 0.6, x + (rnd() - 0.5) * w * 0.5, top + 1.45, z, 8), '#9ea2a3');
        k++;
      }
      return hTop;
    }
    // pitched: over the oriented box of the footprint
    const ob = obb(ring), ov = st.ov ?? 0.45, pitch = st.pitch ?? (rt === 'lowgable' ? 0.18 : 0.42);
    const u0 = ob.u0, u1 = ob.u1, v0 = ob.v0, v1 = ob.v1;
    const alongU = st.ridgeAcross ? false : ob.L >= ob.D;
    const half = (alongU ? v1 - v0 : u1 - u0) / 2 + ov, rise = half * pitch, yE = top - ov * pitch, yR = yE + rise;
    const rc = st.roofC || '#55595c';
    const P = (u, y, v) => { const [x, z] = ob.W(u, v); return [x, y, z]; };
    const N = (du, dy, dv) => { const [x, z] = [du * ob.c - dv * ob.s, du * ob.s + dv * ob.c]; return [x, dy, z]; };
    const S0 = (alongU ? u0 : v0) - ov, S1 = (alongU ? u1 : v1) + ov, tc = alongU ? (v0 + v1) / 2 : (u0 + u1) / 2, ta = (alongU ? v0 : u0) - ov, tb = (alongU ? v1 : u1) + ov;
    const inset = rt === 'hip' ? Math.min(half, (S1 - S0) / 2 - 0.01) : 0;
    const Q = (s, t, y) => (alongU ? P(s, y, t) : P(t, y, s));
    const Nn = (ds, dt, dy) => (alongU ? N(ds, dy, dt) : N(dt, dy, ds));
    const r0 = S0 + inset, r1 = S1 - inset;
    const tr = st.trimC || '#e8e6e0', slope = rt === 'hip' ? H.quad : (...a) => H.sheet(...a, 0.04, tr);   // (a gable's roof is seen from below past its ends)
    slope(H.RF, rc, Q(S0, ta, yE), Q(S1, ta, yE), Q(r1, tc, yR), Q(r0, tc, yR), Nn(0, -1, 1));
    slope(H.RF, rc, Q(S1, tb, yE), Q(S0, tb, yE), Q(r0, tc, yR), Q(r1, tc, yR), Nn(0, 1, 1));
    if (rt === 'hip') { H.tri(H.RF, rc, Q(S0, tb, yE), Q(S0, ta, yE), Q(r0, tc, yR), Nn(-1, 0, 1)); H.tri(H.RF, rc, Q(S1, ta, yE), Q(S1, tb, yE), Q(r1, tc, yR), Nn(1, 0, 1)); }
    else {
      // gable ends: wall-coloured triangles at the box ends (just inside the eaves), thin verge boards
      const gc = st.gableC || st.c, GM = st.gableM ? H[st.gableM] : H[st.mat || 'BR'];
      for (const [s, sd] of [[S0 + ov, -1], [S1 - ov, 1]]) H.tri(GM, gc, Q(s, ta + ov, top), Q(s, tb - ov, top), Q(s, tc, yR - ov * pitch * 0 - 0.02), Nn(sd, 0, 0));
      for (const [s, sd] of [[S0, -1], [S1, 1]]) { H.sheet(H.TR, tr, Q(s, ta, yE - 0.2), Q(s, tc, yR - 0.2), Q(s, tc, yR), Q(s, ta, yE), Nn(sd, 0, 0)); H.sheet(H.TR, tr, Q(s, tc, yR - 0.2), Q(s, tb, yE - 0.2), Q(s, tb, yE), Q(s, tc, yR), Nn(sd, 0, 0)); }
    }
    // soffit under the eaves (from gable to gable)
    const s0 = rt === 'hip' ? S0 : S0 + ov, s1 = rt === 'hip' ? S1 : S1 - ov;
    H.quad(H.TR, tr, Q(s0, ta, yE), Q(s0, tb, yE), Q(s1, tb, yE), Q(s1, ta, yE), [0, -1, 0]);
    return yR;
  }
  // terrain levelling (see reliefAt): snapB() marks the buckets, levelOn(snap, ring) lifts or drops everything added
  // since onto the pad that most of 'ring' stands on. Returns true when anything moved.
  const snapB = () => { const sn = {}; for (const k of ['BR', 'TR', 'GL', 'MT', 'RF']) { const M = H[k], t = {}; for (const c in M.t) t[c] = M.t[c].length; sn[k] = { g: M.g.length, t }; } return sn; };
  function levelOn(sn, ring, padY) {
    if (!relief) return false;
    // the pad: the relief most of the outline stands on (median of samples every metre round it)
    const hs = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = 0; k < m; k++) hs.push(relief(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m)); }
    hs.sort((a, b) => a - b); const pad = padY ?? hs[hs.length >> 1];
    if (padY == null && hs[hs.length - 1] - hs[0] <= 0.1) return false;
    const lev = (A, i0) => { for (let i = i0; i < A.length; i += 3) A[i + 1] -= relief(A[i], A[i + 2]) - pad; };
    for (const k of ['BR', 'TR', 'GL', 'MT', 'RF']) {
      const M = H[k], s0 = sn[k];
      for (const c in M.t) lev(M.t[c], s0.t[c] || 0);
      for (let j = s0.g; j < M.g.length; j++) { const P = M.g[j].attributes.position; lev(P.array, 0); P.needsUpdate = true; }
    }
    return true;
  }
  const padOf = (ring) => { if (!relief) return null; const hs = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = 0; k < m; k++) hs.push(relief(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m)); } hs.sort((a, b) => a - b); return hs[hs.length >> 1]; };
  // a whole building on an OSM footprint. st: facade style (see facadeEdge) plus roof, cope, roofC, rtus, entries
  // (extra zones { x, z, w, kind }), doors: 'shops' (default: the map's storefront doors become storefronts)
  function building(id, st) {
    let fp; try { fp = kit.footprint(id); } catch (e) { fp = null; }
    if (!fp || !fp.outer || fp.outer.length < 3) { log.push('no footprint ' + id); return null; }
    const ring = st.ring || fp.outer;
    { let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length; if (!own(cx, cz)) { log.push('outside box ' + id); return null; } }
    const n = st.n || 1, gf = st.gf ?? st.fh ?? 4, fh = st.fh ?? 3.9;
    const top = st.top ?? (gf + (n - 1) * fh + (st.roof && st.roof !== 'flat' ? 0.3 : 0.25));
    const S = { ...st, n, gf, fh, top };
    // entry zones from the map's doors and the style's extra entries
    const doors = [];
    if (!st.noShops) for (const s of SHOPS) if (s.id === id) doors.push({ x: s.x, z: s.z, w: Math.min(st.sfMax ?? 7, Math.max(3.2, s.w - 0.6)), kind: st.doorKind || 'shop', name: st.signName === false ? '' : (st.signName || s.name), ...(st.sf || {}) });
    for (const e of st.entries || []) doors.push(e);
    const frames = H.ringFrames(ring);
    // remember where each bucket stood, so everything this building adds can be levelled onto its pad afterwards
    const snap = snapB();
    for (const e of frames) {
      const zones = [];
      for (const d of doors) {
        const P0 = e.F.P(0, 0), u = (d.x - P0[0]) * e.F.d[0] + (d.z - P0[2]) * e.F.d[2], off = (d.x - P0[0]) * e.F.n[0] + (d.z - P0[2]) * e.F.n[2];
        if (Math.abs(off) < 1.6 && u > -0.5 && u < e.L + 0.5) zones.push({ ...d, u0: u - d.w / 2, u1: u + d.w / 2 });
      }
      facadeEdge(e, S, top, zones);
    }
    const hTop = roofOf(ring, top, S);
    if (levelOn(snap, ring, st.padY)) stats.levelled = (stats.levelled || 0) + 1;
    stats.buildings++;
    return { ring, top, hTop, fp, frames };
  }

  // ---------------------------------------------------------------- surface lots
  // stalls along the map's parking aisles (service roads through the lot): stripes, wheel stops, end islands with a tree
  // or a light pole, accessible stalls by the building, parked cars at 'fill'
  const carSpots = [], carPool = [];
  const STALL_W = 2.7, STALL_D = 5.4;
  let carsLeft = opts.cars ?? 160;
  function* lot(ring, o = {}) {
    const fill = o.fill ?? 0.55, treeKind = o.tree || 'locust';
    const inLot = (x, z, m) => pip(x, z, ring) && ringD(x, z, ring) >= m;
    const aisles = [];
    let nR = 0;
    for (const R of ROADS) {
      if (R.cls !== 2) continue;
      if (++nR % 32 === 0) yield;
      let any = false;
      for (let k = 0; k + 1 < R.P.length && !any; k++) for (let t = 0; t <= 1; t += 0.1) { const x = R.P[k][0] + (R.P[k + 1][0] - R.P[k][0]) * t, z = R.P[k][1] + (R.P[k + 1][1] - R.P[k][1]) * t; if (pip(x, z, ring)) { any = true; break; } }
      if (!any) continue;
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k].slice(), b = R.P[k + 1].slice(); const Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 2) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        if (k === 0 && pip(a[0], a[1], ring)) { let n = 0; while (pip(a[0] - dx, a[1] - dz, ring) && n++ < 400) { a[0] -= dx; a[1] -= dz; } }
        if (k === R.P.length - 2 && pip(b[0], b[1], ring)) { let n = 0; while (pip(b[0] + dx, b[1] + dz, ring) && n++ < 400) { b[0] += dx; b[1] += dz; } }
        aisles.push({ a, b, dx, dz, hw: Math.max(R.hw, 3.0), L: Math.hypot(b[0] - a[0], b[1] - a[1]), R });
      }
    }
    yield;
    if (!aisles.length) { log.push('lot without aisles ' + Math.round(ring[0][0]) + ',' + Math.round(ring[0][1])); return 0; }
    aisles.sort((p, q) => q.L - p.L);
    const occ = new Set(), key = (x, z) => Math.round(x * 4) * 1000003 + Math.round(z * 4), ok_ = (x, z) => !occ.has(key(x, z)), mark = (x, z) => occ.add(key(x, z));
    const aisleClear = (x, z, self) => { for (const A of aisles) { const d = segD(x, z, A.a, A.b) - A.hw; if (A === self ? d < -0.05 : d < 0.25) return false; } return true; };
    const aisleRoads = new Set(aisles.map(A => A.R));
    const rows = [];
    for (const A of aisles) for (const side of [1, -1]) {
      const nx = -A.dz * side, nz = A.dx * side;
      let row = null;
      for (let s = 0.6 + STALL_W / 2; s <= A.L - STALL_W / 2 - 0.3; s += STALL_W) {
        const px = A.a[0] + A.dx * s, pz = A.a[1] + A.dz * s;
        const o0 = A.hw + 0.05, o1 = o0 + STALL_D;
        const samp = [];
        for (const u of [-1.25, 0, 1.25]) for (const oo of [o0 + 0.2, o0 + 1.5, (o0 + o1) / 2, o1 - 1.4, o1 - 0.1]) samp.push([px + A.dx * u + nx * oo, pz + A.dz * u + nz * oo]);
        const mx = px + nx * (o0 + o1) / 2, mz = pz + nz * (o0 + o1) / 2;
        const good = own(mx, mz, 3) && samp.every(([x, z]) => inLot(x, z, 0.15) && ok_(x, z) && aisleClear(x, z, A)) && !nearBuilding(mx, mz, 3.2) && clearOfRoads(mx, mz, 2.6, aisleRoads) && clearOfPts(mx, mz, 1.2);
        if (!good) { if (row) { rows.push(row); row = null; } continue; }
        for (let u = -0.95; u <= 0.95 + 1e-6; u += 0.19) for (let oo = o0 + 0.15; oo <= o1 - 0.15 + 1e-6; oo += 0.2) mark(px + A.dx * u + nx * oo, pz + A.dz * u + nz * oo);
        if (!row) row = { A, nx, nz, o0, o1, st: [] };
        row.st.push(s);
      }
      if (row) rows.push(row);
      yield;
    }
    let isl = 0, adaLeft = o.ada ?? 2, nStalls = 0;
    rows.sort((p, q) => q.st.length - p.st.length);
    for (const row of rows) {
      const { A, nx, nz, o0, o1, st } = row;
      const ang = Math.atan2(nz, nx);
      const isIsland = new Set();
      if (st.length >= 6) { isIsland.add(0); isIsland.add(st.length - 1); }
      if (st.length >= 18) isIsland.add(Math.floor(st.length / 2));
      const P = (s, oo) => [A.a[0] + A.dx * s + nx * oo, A.a[1] + A.dz * s + nz * oo];
      const linesAt = new Set();
      st.forEach((s, k) => {
        linesAt.add(Math.round((s - STALL_W / 2) * 10)); linesAt.add(Math.round((s + STALL_W / 2) * 10));
        if (isIsland.has(k)) {
          const [cx, cz] = P(s, (o0 + o1) / 2 + 0.1);
          H.add(H.TR, kit.box(STALL_W - 0.3, 0.15, STALL_D - 0.3, cx, 0, cz, -ang + Math.PI / 2), C.curb);
          flat('pave', cx, cz, STALL_D - 0.6, STALL_W - 0.6, ang, 0.16, C.mulch);
          kit.collideBox(cx, cz, STALL_D - 0.3, STALL_W - 0.3, ang, 0.15);
          let treed = false;
          if (isl % 2 === 0 || st.length < 10) treed = tree(cx, cz, treeKind === 'orn' ? 6 : 8, treeKind, 1.0, 0.15);
          if (!treed && (o.poles ?? true) && isl % 2 === 1) { const [qx, qz] = P(s, o0 + 1.8); place('pole', qx, qz, Math.atan2(A.dx, A.dz), 0.15); for (const sg of [1, -1]) glowBox(0.42, 0.02, 0.6, qx + A.dx * 1.3 * sg, 8.84, qz + A.dz * 1.3 * sg, Math.atan2(A.dx, A.dz)); kit.collideCircle(qx, qz, 0.3, 8); }
          else if (!treed) shrub(cx, 0.15, cz, 0.7, 1.4);
          isl++;
          return;
        }
        nStalls++; stats.stalls++;
        const [scx, scz] = P(s, (o0 + o1) / 2 + 0.15);
        if (adaLeft > 0 && k < 3 && k >= (st.length >= 6 ? 1 : 0)) {
          const [cx, cz] = P(s, (o0 + o1) / 2);
          flat('pave', cx, cz, STALL_D - 0.2, STALL_W - 0.15, ang, 0.034, C.blue);
          adaLeft--; return;
        }
        if (rnd() < fill) carPool.push({ x: scx + (rnd() - 0.5) * 0.2, z: scz, ang });
      });
      for (const sk of linesAt) { const s = sk / 10, [cx, cz] = P(s, (o0 + 0.35 + o1) / 2); flat('pave', cx, cz, o1 - o0 - 0.35, 0.1, ang, 0.036, o.lineC || C.paint); }
      yield;
    }
    return nStalls;
  }
  const findArea = (cls, x, z) => {
    const a = AREAS.find(q => q.cls === cls && pip(x, z, q.r)); if (a) return a.r;
    let best = null, bd = 45; for (const q of AREAS) { if (q.cls !== cls) continue; const d = ringD(x, z, q.r); if (d < bd) { bd = d; best = q.r; } }
    return best;
  };
  // kerbside rows (a drive-through queue, a row along a building) without a mapped aisle: n spots from (x, z) along ang
  function carRow(x, z, ang, n, o = {}) {
    const c = Math.cos(ang), s = Math.sin(ang), side = o.side ?? 1, nx = -s * side, nz = c * side;
    for (let k = 0; k < n; k++) {
      const px = x + c * STALL_W * k, pz = z + s * STALL_W * k;
      flat('pave', px - c * STALL_W / 2 + nx * STALL_D / 2, pz - s * STALL_W / 2 + nz * STALL_D / 2, STALL_D, 0.1, ang + Math.PI / 2, 0.036, C.paint);
      if (rnd() < (o.fill ?? 0.6)) carPool.push({ x: px + nx * STALL_D / 2, z: pz + nz * STALL_D / 2, ang: ang + Math.PI / 2 });
    }
  }

  // ---------------------------------------------------------------- output
  function* finish(name) {
    const object = new THREE.Group(); object.name = name;
    const fin = (gs) => gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; });
    const finM = function* (Mb) {
      for (const [c, T] of Object.entries(Mb.t)) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals(); kit.tint(g, c); Mb.g.push(g); yield; }
      Mb.t = {}; return fin(Mb.g);
    };
    const mats = {
      BR: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
      TR: kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true }),
      GL: kit.material({ color: '#ffffff', kind: 4, vertexColors: true }),
      MT: kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true }),
      RF: kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true }),
    };
    for (const k of ['BR', 'TR', 'GL', 'MT', 'RF']) {
      yield;
      const gs = yield* finM(H[k]); if (!gs.length) continue;
      const mesh = yield* kit.mergeSteps(gs, mats[k], { shadow: k !== 'GL' }); mesh.name = tag + '-' + k; object.add(mesh);
    }
    // ground decals and small furniture are street furniture: named so the landmark loader culls them as early as cars
    if (G.pave.length) {
      const m = kit.material({ color: '#fefefd', kind: 2, rough: 0.94, vertexColors: true });
      m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
      const mesh = yield* kit.mergeSteps(fin(G.pave), m, { shadow: false }); mesh.name = 'parked-cars-' + tag + '-pave'; object.add(mesh);
    }
    yield;
    if (G.paint.length) {
      const m = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.15, vertexColors: true }));
      const mesh = yield* kit.mergeSteps(fin(G.paint), m); mesh.name = 'parked-cars-' + tag + '-props'; object.add(mesh);
    }
    yield;
    let signMat = null;
    if (G.sign.length) {
      atlasTex = new THREE.CanvasTexture(cv); atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 8;
      signMat = fogify(new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      const mesh = yield* kit.mergeSteps(fin(G.sign.map(g => g.index ? g.toNonIndexed() : g)), signMat, { shadow: false }); mesh.name = tag + '-signs'; object.add(mesh);
    }
    for (const k of ['BR', 'TR', 'GL', 'MT', 'RF']) H[k].g.length = 0;
    G.pave.length = 0; G.paint.length = 0; G.sign.length = 0;
    // the pooled lot spots: a random subset up to the car budget, so every lot gets its share
    for (let i = carPool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = carPool[i]; carPool[i] = carPool[j]; carPool[j] = t; }
    for (const c of carPool) { if (carsLeft <= 0) break; carSpots.push(c); carsLeft--; }
    yield;
    const pc = parkedCars(kit, carSpots, { seed: opts.carSeed || 61 }); if (pc) { object.add(pc.mesh); stats.cars = pc.n; }
    if (world.props && Array.isArray(world.props.bench)) for (const [x, z] of SEATS) world.props.bench.push([Math.round(x * 10), Math.round(z * 10)]);
    let tris = 0; object.traverse(o => { if (o.isMesh) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; tris += o.isInstancedMesh ? n * o.count : n; } });
    stats.tris = Math.round(tris); stats.meshes = 0; object.traverse(o => { if (o.isMesh) stats.meshes++; }); stats.vegLeft = vegLeft;
    object.userData.stats = stats; object.userData.rejects = log;
    const update = signNight(signMat);
    return { object, update };
  }

  return {
    THREE, H, G, C, stats, log, rnd, pick, own, snapB, levelOn, padOf, relief, ROADS, BLD, AREAS, SHOPS, roadD, nearestRoad, clearOfRoads, clearOfPts, nearBuilding, inArea, findArea, addPt,
    spotOK, findSpot, tree, shrub, put, xf, bx, cy, beamG, flat, flatPoly, bandRing, panel, band, big, face, faceF, glowBox, place, pre, PRE,
    bench, bins, picnic, umbrella, planter, rack, pad, building, facadeEdge, roofOf, obb, lot, carRow, finish, carSpots, carPool, STALL_W, STALL_D,
    get vegLeft() { return vegLeft; }, set vegLeft(v) { vegLeft = v; }, get carsLeft() { return carsLeft; },
  };
}

// ================================================================================================ part two content
// Styles for the non-park half (a few presets, varied per building)
const RETAIL = [
  { mat: 'BR', c: '#8d5640', band: ['#d8cfbb', 0.25], plinth: ['#6e6a64', 0.5], cope: '#d8d4ca' },
  { mat: 'TR', c: '#c9b99c', plinth: ['#8f7d64', 0.6], cope: '#b5a688', pil: ['#b3a385', 0.6, 2] },
  { mat: 'BR', c: '#b08a66', plinth: ['#7a6450', 0.55], cope: '#e2ddd2' },
  { mat: 'TR', c: '#d3cfc6', plinth: ['#5d6063', 0.45], cope: '#3a3e42', copeM: 'MT' },
  { mat: 'BR', c: '#7c4636', plinth: ['#c9bfa8', 0.5], cope: '#c9bfa8', copeM: 'TR' },
];

export function* buildParts(kit) {
  const R = yield* makeRP(kit, 'rp2', { seed: 4421, veg: 150, cars: 140, carSeed: 77, zones: [IHOTEL_ZONE] });
  const { H, C } = R;
  const done = new Set();
  const B = (id, st) => { if (done.has(id)) return null; try { const b = R.building(id, st); if (b) done.add(id); return b; } catch (e) { R.log.push('bld ' + id + ' ' + e.message); return null; } };
  yield;

  // ---------------------------------------------------------------- South Neil Street: shops, restaurants, banks
  // one-storey retail with storefronts at the map's doors, parapets 5-6 m, a fascia sign band per shop
  const retail = (id, k, o = {}) => B(id, { ...RETAIL[k % RETAIL.length], n: 1, gf: 4.6, top: o.top ?? 5.4, bay: 3.2, wr: 0.7, gSill: 0.75, head: 1.0, glass: '#2b3d48', sf: { awning: o.awning }, ...o });
  retail('w506141511', 0, { sf: { awning: '#2f5e3e' } });            // Starbucks / Dave's Hot Chicken (Carriage Center)
  retail('w617099229', 1);                                            // AT&T / Orangetheory
  yield;
  retail('w617099232', 3);                                            // Moe's / FirstLine Urgent Care
  retail('w617099230', 2, { top: 5.8 });                              // Chipotle
  yield;
  retail('w1532365156', 4);                                           // Verizon
  retail('w1532365157', 1, { sf: { awning: '#6b2a3a' } });            // Elegant Nails Lounge
  yield;
  retail('w1532365158', 0);                                           // Patricia's
  retail('w1094958170', 2);                                           // Andy's Barbershop
  yield;
  retail('w611843877', 3, { sf: { awning: '#2c3e57' } });             // The Well Dressed Window / Crumbl
  retail('w1094958169', 0, { top: 5.0 });                             // Old Time Meat, CU Flower House, Siddity Pig, Brya
  yield;
  retail('w1094958171', 4);                                           // Castle Home Comfort
  retail('w1094958164', 1);                                           // Smoothie King
  yield;
  retail('w1094958168', 2, { top: 4.6 });                             // Global Smoke & Vape
  retail('w617099606', 0, { top: 6.0, sf: { awning: '#7a2e1f' } });   // SangEat
  yield;
  // restaurants with their own lots: taller brick boxes with a tower element over the door
  B('w611843879', { mat: 'BR', c: '#6f4a39', n: 1, gf: 5.2, top: 6.4, bay: 3.6, wr: 0.68, gSill: 0.7, head: 1.4, band: ['#c2b49a', 0.3], bandG: true, plinth: ['#3c3a38', 0.6], cope: '#2f3235', copeM: 'MT', sf: { awning: '#31342f' } });   // Aspen Tap House
  yield;
  B('w102923849', { mat: 'BR', c: '#c2a27a', n: 1, gf: 4.8, top: 5.6, bay: 3.0, wr: 0.7, gSill: 0.7, head: 1.1, plinth: ['#7a6a58', 0.6], cope: '#1f4a8a', copeM: 'MT', parapet: 1.3, sf: { awning: '#1f4a8a', signBg: '#1f4a8a' } });   // Culver's
  yield;
  B('w1094957496', { mat: 'BR', c: '#7b4a33', n: 1, gf: 4.6, top: 5.4, bay: 3.0, wr: 0.7, gSill: 0.7, head: 1.0, plinth: ['#4a3a30', 0.6], cope: '#8a2a1e', copeM: 'MT', parapet: 1.1, sf: { signBg: '#8a2a1e' } });   // Arby's
  yield;
  B('w617097409', { mat: 'TR', c: '#d8c7a4', n: 1, gf: 5.0, top: 5.6, bay: 3.2, wr: 0.6, gSill: 0.5, head: 0.9, plinth: ['#8a6e52', 0.6], roof: 'hip', roofC: '#7a4a32', pitch: 0.45, ov: 0.6, trimC: '#efe9dc', sf: { awning: '#6a2a24', signBg: '#3a2a22' } });   // Biaggi's: stucco, tile hip
  yield;
  // service and offices
  B('w1094957497', { mat: 'TR', c: '#d9d8d2', n: 1, gf: 5.4, top: 6.0, bay: 4.2, wr: 0.5, gSill: 2.6, head: 0.8, plinth: ['#2e5f9a', 1.0], cope: '#b5281e', copeM: 'MT', doorKind: 'shop',
    entries: [] });                                                    // Car-X
  yield;
  B('w617099607', { mat: 'TR', c: '#e2e0d8', n: 1, gf: 5.0, top: 5.6, bay: 4.0, wr: 0.5, gSill: 2.4, head: 0.7, plinth: ['#a12b25', 0.9], cope: '#1d4f91', copeM: 'MT' });   // Jiffy Lube
  yield;
  B('w1094958165', { mat: 'MT', c: '#c8c6bf', n: 1, gf: 4.6, top: 5.2, bay: 4.0, wr: 0.4, gSill: 1.8, head: 0.8, plinth: ['#6b6760', 0.8], roof: 'lowgable', roofC: '#7c3a2c', ridgeAcross: false });   // Coach House Garages
  yield;
  B('w566506938', { mat: 'BR', c: '#8e5a44', n: 1, gf: 4.8, top: 5.0, bay: 3.2, wr: 0.55, gSill: 0.8, head: 0.9, plinth: ['#c9bfa8', 0.5], roof: 'hip', roofC: '#4b4f53', pitch: 0.5, ov: 0.7, doorKind: 'portico' });   // BankChampaign
  yield;
  B('w617097404', { mat: 'BR', c: '#8a4c3a', n: 1, gf: 4.4, top: 4.6, bay: 3.0, wr: 0.5, gSill: 0.8, head: 0.8, roof: 'hip', roofC: '#5a5d60', pitch: 0.48, ov: 0.6, doorKind: 'portico' });   // Wells Fargo Advisors
  yield;
  B('w617097405', { mat: 'BR', c: '#946048', n: 1, gf: 4.2, top: 4.4, bay: 3.0, wr: 0.5, gSill: 0.8, head: 0.8, roof: 'hip', roofC: '#4e5256', pitch: 0.48, ov: 0.6, entries: [] });   // Keri Powell Therapy
  yield;
  B('w566506934', { mat: 'BR', c: '#7f5040', n: 2, gf: 4.2, fh: 3.8, bay: 3.4, wr: 0.55, band: ['#d6cdb8', 0.3], cope: '#d6cdb8', copeM: 'TR' });   // 2107 S Neil (offices)
  yield;
  // the little ones near Neil and Fox: garages, sheds (gables)
  for (const [id, c] of [['w1094958166', '#c9c5bb'], ['w1094958167', '#b7bcb4'], ['w1532353093', '#cfc9bd'], ['w1094958172', '#d8d2c2'], ['w1094958173', '#c4a98c'], ['w1449948103', '#bfc3c0'], ['w1449948105', '#d4cdbd']])
    B(id, { mat: 'TR', c, n: 1, gf: 3.0, top: 3.0, blank: true, roof: 'gable', roofC: '#5c5f62', pitch: 0.4, ov: 0.3 });
  yield;

  // ---------------------------------------------------------------- Ashton Woods Apartments (University housing)
  // three-storey beige blocks, flat roofs with a deep fascia, recessed balconies, a centre stair entry
  const AW = ['w234138333', 'w234138334', 'w234138335', 'w234138337', 'w234138338', 'w234138339', 'w234138340', 'w234138341', 'w234138342', 'w234138343', 'w234138344', 'w234138345', 'w234138346'];
  const awC = ['#d9cdb4', '#cfc3aa', '#d6d0c2', '#c8bea8'];
  for (const [k, id] of AW.entries()) {
    yield;
    const b = B(id, { mat: 'TR', c: awC[k % awC.length], n: 3, gf: 3.0, fh: 3.0, bay: 3.1, wr: 0.42, sill: 0.95, gSill: 0.9, head: 0.75, plinth: ['#8a7d68', 0.6], band: ['#a8977a', 0.18], bandG: false, cope: '#5b4f43', copeM: 'MT', parapet: 0.7, rtus: 0 });
    if (!b) continue;
    // balconies: wood decks on two posts, on the long sides
    const ob = R.obb(b.ring);
    for (const sd of [-1, 1]) {
      const v = sd > 0 ? ob.v1 : ob.v0;
      for (const uf of [0.27, 0.73]) for (let f = 1; f < 3; f++) {
        const u = ob.u0 + ob.L * uf, y = f * 3.0;
        const [x, z] = ob.W(u, v + sd * 0.8);
        H.add(H.MT, kit.box(2.8, 0.18, 1.5, x, y - 0.1, z, -ob.ang), '#7a644c');
        const [rx, rz] = ob.W(u, v + sd * 1.52); H.add(H.MT, kit.box(2.8, 0.95, 0.05, rx, y + 0.08, rz, -ob.ang), '#e6e2d8');
      }
      // the ground floor patio slabs
      for (const uf of [0.27, 0.73]) { const [x, z] = ob.W(ob.u0 + ob.L * uf, v + sd * 1.3); R.pad(x, z, 3.2, 2.4, -ob.ang + (sd > 0 ? 0 : Math.PI), C.concLt, GROUND.over); }
    }
  }
  B('w234138336', { mat: 'BR', c: '#8f5a44', n: 1, gf: 4.0, top: 4.2, bay: 3.0, wr: 0.6, gSill: 0.6, head: 0.6, roof: 'hip', roofC: '#4e5256', pitch: 0.45, ov: 0.7, doorKind: 'office', sf: { canopy: 0 }, signName: false });   // Community Building
  yield;
  B('w234138353', { mat: 'TR', c: '#cfc6b2', n: 1, gf: 2.9, top: 2.9, blank: true, roof: 'gable', roofC: '#5a5d60', pitch: 0.3, ov: 0.3 });   // maintenance garage
  yield;

  // ---------------------------------------------------------------- University of Illinois Community Credit Union
  {
    const b = B('w234138351', { mat: 'BR', c: '#8a4f3c', n: 1, gf: 5.0, top: 5.6, bay: 3.4, wr: 0.6, gSill: 0.7, head: 1.0, plinth: ['#cfc4ad', 0.6], band: ['#cfc4ad', 0.35], bandG: true, cope: '#cfc4ad', copeM: 'TR', doorKind: 'office', signName: false });
    if (b) {
      // drive-through canopy on the south side: four brick piers carrying a flat roof
      const ob = R.obb(b.ring);
      const [x, z] = ob.W((ob.u0 + ob.u1) / 2, ob.v1 + 5.5);
      const g = kit.box(ob.L * 0.6, 0.7, 8.5, x, 4.0, z, -ob.ang); H.add(H.TR, g, '#d7cdb6');
      for (const su of [-1, 1]) for (const sv of [-1, 1]) { const [px, pz] = ob.W((ob.u0 + ob.u1) / 2 + su * ob.L * 0.27, ob.v1 + 5.5 + sv * 3.6); H.add(H.BR, kit.box(0.7, 4.0, 0.7, px, 0, pz, -ob.ang), '#8a4f3c'); kit.collideBox(px, pz, 0.7, 0.7, ob.ang, 4); }
      R.glowBox(ob.L * 0.5, 0.02, 6, x, 3.98, z, -ob.ang);
    }
  }
  yield;

  // ---------------------------------------------------------------- Illinois Fire Service Institute, the fire station
  B('w138383888', { mat: 'BR', c: '#8b4a37', n: 2, gf: 4.2, fh: 3.8, bay: 3.4, wr: 0.55, band: ['#d3c7ad', 0.3], plinth: ['#d3c7ad', 0.6], cope: '#d3c7ad', copeM: 'TR',
    entries: (() => { const f = kit.footprint('w138383888'); if (!f) return []; const ob = R.obb(f.outer); const [x, z] = ob.W((ob.u0 + ob.u1) / 2, ob.v1); return [{ x, z, w: 5, kind: 'office' }]; })() });
  yield;
  B('w138383851', { mat: 'BR', c: '#8f3e2e', n: 1, gf: 5.6, top: 6.0, bay: 4.6, wr: 0.78, gSill: 0, head: 0.9, plinth: ['#c8bea8', 0.4], cope: '#c8bea8', copeM: 'TR', doorC: '#c7c9c6' });   // Champaign Fire Station (bays below)
  yield;
  {
    // the station's apparatus bays: three red overhead doors on the long side facing Gerty Drive
    const f = kit.footprint('w138383851');
    if (f) {
      const fr = H.ringFrames(f.outer); let best = null;
      for (const e of fr) { const c = e.F.P(e.L / 2, 0); const nr = R.nearestRoad(c[0], c[2], q => q.cls <= 2, 80); const d = nr ? (nr.px - c[0]) * e.F.n[0] + (nr.pz - c[2]) * e.F.n[2] : -1; if (e.L > 12 && d > 0 && (!best || d < best.d)) best = { e, d }; }
      if (best) { const { F, L } = best.e; for (let k = 0; k < 3; k++) { const uc = L * (k + 1) / 4; H.fq(H.MT, '#b3221a', F, uc - 2, uc + 2, 0, 4.2, -0.02); for (let y = 0.6; y < 4.1; y += 0.6) H.fq(H.MT, '#8c1a14', F, uc - 2, uc + 2, y - 0.02, y + 0.02, -0.03); H.fq(H.GL, '#2a3b46', F, uc - 1.6, uc + 1.6, 2.4, 2.9, -0.035); } }
    }
  }
  yield;
  B('w138383852', { mat: 'TR', c: '#a9a59c', n: 4, gf: 3.4, fh: 3.2, bay: 4, wr: 0.35, gSill: 1.0, sill: 1.0, head: 0.9, D: 0.3, glass: '#14181b', cope: '#7d7a74', copeM: 'TR', rtus: 0 });   // Firemanship Training: concrete burn tower
  yield;
  // training props and sheds (metal, low gables) in the yard
  for (const id of ['w1553406482', 'w1553406488', 'w1553406489', 'w1094958175', 'w1094958174', 'w138383889', 'w138383882'])
    B(id, { mat: 'MT', c: R.pick(['#c9c9c2', '#b9bdbd', '#d3cfc4']), n: 1, gf: 5.5, top: 5.6, bay: 5, wr: 0.3, gSill: 3.2, head: 0.8, glass: '#3a4a52', roof: 'lowgable', roofC: R.pick(['#8c2d24', '#5f6468', '#2f5a7a']), entries: [] });
  yield;
  for (const id of ['w1094958176', 'w1553406483', 'w1553406485', 'w1553406486', 'w1553406487', 'w1553406484'])
    B(id, { mat: R.pick(['TR', 'MT']), c: R.pick(['#8f8a80', '#a29d92', '#6e6a64', '#b1aca1']), n: 2, gf: 3.0, fh: 3.0, bay: 3.5, wr: 0.4, sill: 1.0, gSill: 1.0, head: 0.8, glass: '#15191c', roof: R.pick(['flat', 'gable']), roofC: '#4c4f52', cope: '#6a6660', copeM: 'TR', rtus: 0, pitch: 0.5 });
  yield;

  // ---------------------------------------------------------------- the two silos by the railway (round footprints)
  for (const id of ['w138383870', 'w138383846']) {
    const f = kit.footprint(id); if (!f || !inBox(f.cx, f.cz)) continue;
    let r = 0; for (const [x, z] of f.outer) r = Math.max(r, Math.hypot(x - f.cx, z - f.cz)); r *= 0.98;
    const h = id === 'w138383870' ? 15 : 11;
    H.add(H.MT, kit.cyl(r, r, h, f.cx, 0, f.cz, 18), '#c9cccc');
    for (let y = 1.2; y < h; y += 1.2) H.add(H.MT, kit.cyl(r + 0.04, r + 0.04, 0.08, f.cx, y, f.cz, 18), '#a9adae');
    H.add(H.MT, kit.canopy(r * 1.02, r * 0.5, f.cx, h, f.cz, 18), '#dcdedd');
    done.add(id);
  }
  yield;

  // ---------------------------------------------------------------- the I Hotel and Illinois Conference Center (east of First)
  try { yield* buildHotel(R, kit); done.add(IHOTEL); } catch (e) { R.log.push('hotel ' + e.message); }
  yield;

  // ---------------------------------------------------------------- lots, plantings and furniture
  const LOTS = [
    [-1665, 1517, 0.6, 'maple'], [-1659, 1478, 0.5, 'orn'], [-1596, 1517, 0.5, 'orn'], [-1608, 1572, 0.6, 'orn'], [-1611, 1699, 0.75, 'locust'], [-1634, 1807, 0.7, 'orn'],
    [-1633, 1861, 0.7, 'orn'], [-1650, 1914, 0.55, 'orn'], [-1670, 1992, 0.5, 'maple'], [-1671, 2052, 0.4, 'maple'], [-1643, 1675, 0.6, 'orn'], [-1565, 1883, 0.5, 'orn'],
    [-1550, 1756, 0.6, 'orn'], [-1536, 1647, 0.5, 'orn'], [-1528, 1617, 0.5, 'orn'], [-1015, 2431, 0.6, 'locust'], [-974, 2303, 0.6, 'orn'],
  ];
  const seen = new Set();
  for (const [x, z, fill, tk] of LOTS) { yield; const ring = R.findArea('parking', x, z); if (ring && !seen.has(ring)) { seen.add(ring); try { yield* R.lot(ring, { fill, tree: tk, ada: 1 }); } catch (e) { R.log.push('lot ' + x + ',' + z + ' ' + e.message); } } }
  // Ashton Woods: perpendicular parking bays along the drives between the blocks (asphalt bays, stripes, cars)
  for (const Rd of R.ROADS) {
    if (Rd.cls !== 2) continue; let inAW = false;
    yield;
    for (const [x, z] of Rd.P) if (x > -1065 && x < -955 && z > 2350 && z < 2580) { inAW = true; break; }
    if (!inAW) continue;
    for (let k = 0; k + 1 < Rd.P.length; k++) {
      const a = Rd.P[k], b = Rd.P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 14) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (const side of [1, -1]) {
        const nx = -dz * side, nz = dx * side, o0 = Rd.hw + 0.05, oc = o0 + R.STALL_D / 2;
        let run = [];
        const flush = () => {
          if (run.length >= 3) {
            const s0 = run[0], s1 = run[run.length - 1], sm = (s0 + s1) / 2, len = s1 - s0 + R.STALL_W;
            R.flat('pave', a[0] + dx * sm + nx * oc, a[1] + dz * sm + nz * oc, len, R.STALL_D, Math.atan2(dz, dx), 0.03, '#45484b');
            for (let j = 0; j <= run.length; j++) { const s = s0 - R.STALL_W / 2 + j * R.STALL_W; R.flat('pave', a[0] + dx * s + nx * (oc + 0.2), a[1] + dz * s + nz * (oc + 0.2), R.STALL_D - 0.4, 0.1, Math.atan2(nz, nx), 0.036, C.paint); }
            for (const s of run) if (R.rnd() < 0.6) R.carPool.push({ x: a[0] + dx * s + nx * (oc + 0.15), z: a[1] + dz * s + nz * (oc + 0.15), ang: Math.atan2(nz, nx) });
          }
          run = [];
        };
        for (let s = 5; s < L - 5; s += R.STALL_W) {
          const x = a[0] + dx * s + nx * oc, z = a[1] + dz * s + nz * oc;
          const ok = inBox(x, z, 3) && !R.nearBuilding(x, z, 2.6) && R.clearOfPts(x, z, 1.5) && R.clearOfRoads(x, z, 2.8, new Set([Rd])) && !R.inArea(x, z, 'parking');
          if (ok) { run.push(s); R.addPt(x, z, 1.4); } else flush();
        }
        flush();
      }
    }
  }
  // Ashton Woods lawns: shade trees and benches by the community building, picnic tables, a play area's benches
  for (const id of AW) { yield; const f = kit.footprint(id); if (!f) continue; const ob = R.obb(f.outer); for (const [u, v] of [[ob.u0 - 5, ob.v0 - 6], [ob.u1 + 5, ob.v1 + 6]]) { const [x, z] = ob.W(u, v); const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, 2.2, { bld: 3 }), 5); if (s) R.tree(s[0], s[1], 9 + R.rnd() * 4, R.pick(['maple', 'oak', 'locust']), 2.2); } }
  { const f = kit.footprint('w234138336'); if (f) { const ob = R.obb(f.outer); for (const [u, v, ry] of [[ob.u0 - 4, (ob.v0 + ob.v1) / 2, 0], [ob.u1 + 4, (ob.v0 + ob.v1) / 2, 0]]) { const [x, z] = ob.W(u, v); const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, 1.4, { bld: 1.5 }), 6); if (s) R.picnic(s[0], s[1], -ob.ang + ry, { force: true }); } } }
  yield;

  // Neil Street frontage: pylon signs naming the plazas, a billboard, restaurant patios
  const pylon = (x, z, ry, lines, col = '#2a2f35') => {
    if (!inBox(x, z, 2)) return;
    const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, 1.2, { road: 1.2, area: false }), 6); if (!s) return;
    [x, z] = s;
    const g = []; const B2 = (w, h, d, y) => kit.box(w, h, d, 0, y, 0);
    H.add(H.TR, B2(2.6, 0.6, 0.9, 0).applyMatrix4(new R.THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)), '#8a7f70');
    H.add(H.MT, B2(2.2, 5.4, 0.5, 0.6).applyMatrix4(new R.THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)), col);
    H.add(H.MT, B2(2.5, 0.25, 0.65, 6.0).applyMatrix4(new R.THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)), '#c8c4ba');
    lines.slice(0, 5).forEach((t, k) => { const r = R.band(t, { bg: '#f2f0ea', ink: '#1f2933' }); const y = 5.3 - k * 0.95; for (const sd of [1, -1]) R.face(r, 1.9, 0.36 * 2, x + Math.sin(ry) * 0.26 * sd, y, z + Math.cos(ry) * 0.26 * sd, ry + (sd < 0 ? Math.PI : 0)); });
    kit.collideBox(x, z, 2.6, 0.9, -ry, 6); R.addPt(x, z, 2);
  };
  pylon(-1580, 1705, -0.12, ['CARRIAGE CENTER', 'Starbucks', 'Crumbl Cookies', "Dave's Hot Chicken"]);
  pylon(-1594, 1832, -0.12, ['AT&T', 'Orangetheory', "Moe's", 'FirstLine Urgent Care']);
  pylon(-1616, 2212, -0.12, ['SHOPPES OF KNOLLWOOD', 'Verizon', 'Elegant Nails Lounge', "Patricia's"]);
  pylon(-1537, 1566, -0.12, ['ILLINI PLAZA', 'Smoothie King', 'Coach House Garages', 'Global Smoke & Vape']);
  yield;
  {
    const s = R.findSpot(-1622, 2345, (px, pz) => R.spotOK(px, pz, 5, { road: 2, area: false }), 10);
    if (s) { const ry = -Math.PI / 2 - 0.12; R.place('billboard', s[0], s[1], ry); const r = R.big((c, x, y, w, h) => { c.fillStyle = '#e84a27'; c.fillRect(x, y, w, h); c.fillStyle = '#13294b'; c.fillRect(x, y + h * 0.62, w, h * 0.38); txt2(c, 'GO ILLINI', x + w / 2, y + 70, 54, '#ffffff'); txt2(c, 'Home games at', x + w / 2, y + 128, 24, '#ffffff'); txt2(c, 'Memorial Stadium', x + w / 2, y + 196, 28, '#ffffff'); }); R.face(r, 8.6, 3.0, s[0] + Math.sin(ry) * 0.17, 7.9, s[1] + Math.cos(ry) * 0.17, ry); kit.collideBox(s[0], s[1], 5, 0.6, -ry, 6); }
  }
  yield;
  // restaurant patios: umbrella tables by the doors that have room
  for (const nm of ['Aspen Tap House', "Culver's", 'SangEat Indian Restaurant & Bar', "Biaggi's Ristorante Italiano", 'Chipotle']) {
    const s = R.SHOPS.find(q => q.name === nm); if (!s) continue;
    const tx = -s.nz, tz = s.nx;
    for (const k of [-1, 1]) { const x = s.x + s.nx * 3.2 + tx * (s.w / 2 + 3) * k, z = s.z + s.nz * 3.2 + tz * (s.w / 2 + 3) * k; if (R.spotOK(x, z, 1.4, { bld: 0.6, road: 1.5 })) { R.pad(x, z, 3.4, 3.4, 0, C.concLt, GROUND.over); R.umbrella(x, z, { force: true }); } }
  }
  yield;
  // the cemetery: a stone gate pair at the entrance on St Mary's Road
  {
    const r = R.panel('ST. MARY CEMETERY', 'Est. 1903', { bg: '#d9d2c2', ink: '#2c2a27', sub: '#5a5248' });
    const x = -1404, z = 1436;
    if ([-5.5, 5.5, -9.5].every(dx => R.clearOfRoads(x + dx, z + 1.5, 1.0, null, 1))) {
      for (const s of [-1, 1]) { H.add(H.TR, kit.box(1.0, 2.2, 1.0, x + s * 5.5, 0, z + 1.5), '#b9b1a1'); H.add(H.TR, kit.box(1.2, 0.2, 1.2, x + s * 5.5, 2.2, z + 1.5), '#a69e8e'); kit.collideBox(x + s * 5.5, z + 1.5, 1, 1, 0, 2.4); }
      H.add(H.TR, kit.box(3.2, 1.0, 0.4, x - 9.5, 0, z + 1.5), '#b9b1a1'); R.face(r, 3.0, 0.75, x - 9.5, 0.55, z + 1.29, Math.PI);
      kit.collideBox(x - 9.5, z + 1.5, 3.2, 0.4, 0, 1);
    }
  }
  return { R, built: done };
}

// small helpers kept out of the toolkit
function txt2(c, s, x, y, px, col) { c.font = `800 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }

// ================================================================================================ the I Hotel
// I Hotel and Illinois Conference Center, 1900 South First Street: just east of the box, handed over in round 12 with
// its lots (nothing north of St Mary's Road). References (scratchpad r12/rp/refs): sv_ihotel_portecochere.jpg (the
// west front, Jul 2019), sv_ihotel_north_stmarys.jpg (May 2026), sat_ihotel.jpg. The map has one outline for the whole
// complex; it is split here into its masses: the five-storey hotel bar on the west (stone ground floor, brick, a tan
// top floor, thin projecting roof) with the porte-cochere on its west face over the First Street drive loop, the
// hotel's one-storey restaurant wing behind a hedge, a glass link, the Conference Center's hip-roofed hall with low
// ranges north and south, the two-storey pre-function strip on the east (the map's conference door) and the white
// flat-roofed east wing with solar arrays.
export const IHOTEL = 'w138383849';
// the parcel: the building, its drive loop and its three lots (front, north-east, south)
export const IHOTEL_ZONE = [[-947, 1430], [-718, 1430], [-718, 1545], [-786, 1562], [-786, 1612], [-947, 1612]];
function* buildHotel(R, kit) {
  const { THREE, H, C } = R;
  const fp = kit.footprint(IHOTEL); if (!fp) { R.log.push('no I Hotel footprint'); return; }
  const padY = R.padOf(fp.outer) ?? 0;
  const lift = (x, z) => (R.relief ? -(R.relief(x, z) - padY) : 0);   // for loose parts that must sit on the pad
  const brick = '#8b4636', stone = '#cbc5b6', eifs = '#cdbd9b', trim = '#e6e4de';
  const Bh = (ring, st) => { try { return R.building(IHOTEL, { noShops: true, padY, ...st, ring }); } catch (e) { R.log.push('hotel ' + e.message); return null; } };
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const TW = -892.4, EZ = 1535;   // the hotel's west face, the porte-cochere's centre line

  // the hotel bar
  Bh(rect(TW, -872.4, 1479.3, 1558.3), { mat: 'BR', c: brick, n: 5, gf: 4.6, fh: 3.3, bay: 3.3, wr: 0.6, mull: 0.85, sill: 0.8, gSill: 0.55, head: 0.7, glass: '#2c3d48', frame: '#ecebe6',
    floorC: { 0: ['TR', stone], 4: ['TR', eifs] }, band: ['#d8d1c0', 0.35], bandOnly: [1, 4], cope: trim, copeM: 'TR', copeOut: 0.6, parapet: 0.45, roofC: '#5d6164', rtus: 5,
    entries: [{ x: TW, z: EZ, w: 9, kind: 'office', canopy: 0, glass: '#33464f' }] });
  yield;
  // the restaurant wing (closed; big windows behind the arborvitae)
  Bh([[-908.6, 1481.5], [TW, 1481.3], [TW, 1509.6], [-900.8, 1512.7]], { mat: 'BR', c: '#8e4a38', n: 1, gf: 4.8, top: 5.2, bay: 3.0, wr: 0.72, gSill: 0.6, head: 0.8, glass: '#2a3a44', plinth: [stone, 0.55], cope: trim, copeM: 'TR', parapet: 0.7, rtus: 1, entries: [] });
  yield;
  // the glass link between the hotel and the hall
  Bh([[-872.4, 1491.8], [-860.6, 1491.8], [-860.6, 1539.6], [-872.4, 1542.6]], { mat: 'MT', c: '#c3c8ca', n: 2, gf: 4.4, fh: 3.8, ribbon: true, pier: 0.1, pierC: '#8d9498', bay: 1.6, sill: 0.3, gSill: 0.1, head: 0.35, glass: '#3a5260', cope: '#c3c8ca', parapet: 0.6, roofC: '#7d8184', rtus: 0, entries: [] });
  yield;
  // the Conference Center hall: brick, tall windows, a grey standing-seam hip roof
  Bh(rect(-860.6, -828, 1478, 1532), { mat: 'BR', c: brick, n: 1, gf: 8.2, top: 8.4, bay: 4.2, wr: 0.5, gSill: 1.2, head: 2.2, glass: '#2c3d48', frame: '#d9d9d4', mull: 1.0, transom: 0.7, plinth: [stone, 0.7], roof: 'hip', roofC: '#9aa1a6', pitch: 0.3, ov: 0.35, trimC: trim, entries: [] });
  yield;
  // its low north range with the glass entrance off St Mary's Road
  Bh([[-859.6, 1471.5], [-840.3, 1465.8], [-837.8, 1474.7], [-832.1, 1472.6], [-818.4, 1473.0], [-818.5, 1478.0], [-860.4, 1478.0]], { mat: 'BR', c: brick, n: 1, gf: 5.0, top: 5.4, bay: 3.4, wr: 0.55, gSill: 0.8, head: 0.8, glass: '#2c3d48', plinth: [stone, 0.6], cope: trim, copeM: 'TR', parapet: 0.7, rtus: 1,
    entries: [{ x: -849.95, z: 1468.65, w: 6.5, kind: 'office', canopy: 2.6, canopyC: '#a9b0b4' }] });
  yield;
  // the two-storey pre-function strip on the east: the map's conference door, a canopy and the name over it
  const e1 = Bh([[-828, 1478], [-818.5, 1478], [-819.0, 1532], [-828, 1532]], { mat: 'BR', c: '#874434', n: 2, gf: 4.8, fh: 4.2, bay: 3.2, wr: 0.5, sill: 0.9, gSill: 0.6, head: 0.8, glass: '#2c3d48', band: ['#d8d1c0', 0.3], plinth: [stone, 0.6], cope: trim, copeM: 'TR', parapet: 0.8, rtus: 1,
    noShops: false, doorKind: 'office', sf: { canopy: 3.0, canopyC: '#5b6064' }, signName: false });
  yield;
  // the low south range
  Bh([[-860.6, 1532], [-819.0, 1532], [-818.9, 1537.3], [-825.5, 1537.1], [-825.6, 1540], [-832.4, 1539.7], [-856.3, 1546.3], [-858.6, 1539.1], [-860.6, 1539.6]], { mat: 'BR', c: brick, n: 1, gf: 4.6, top: 5.0, bay: 3.4, wr: 0.55, gSill: 0.8, head: 0.8, plinth: [stone, 0.6], cope: trim, copeM: 'TR', parapet: 0.7, rtus: 1, entries: [] });
  yield;
  // the east wing: pale stone-coloured walls over a brick base, tall narrow windows, white roof with solar arrays
  const eRing = [[-819.0, 1526], [-815.8, 1525.7], [-777.2, 1515], [-747, 1515], [-731.9, 1511.2], [-724, 1541.7], [-786.7, 1559], [-790.8, 1541.8], [-815.8, 1548.4], [-818.9, 1537.3]];
  Bh(eRing, { mat: 'TR', c: '#ddd6c6', n: 1, gf: 8.6, top: 8.9, bay: 5.2, wr: 0.32, gSill: 1.0, head: 2.4, glass: '#2c3d48', frame: '#bfc3c4', mull: 0, plinth: [brick, 1.4], cope: '#efeee9', copeM: 'TR', parapet: 0.9, roofC: '#e9e9e5', rtus: 0,
    entries: [{ x: -762, z: 1515, w: 8, kind: 'office', canopy: 3.0, canopyC: '#5b6064' }] });
  yield;
  {
    const sn = R.snapB(), ob = R.obb(eRing), yT = 8.9 + 0.2;
    for (let v = ob.v0 + 3.5; v < ob.v1 - 3.5; v += 3.0) {
      let run = null, best = null;
      for (let u = ob.u0 + 2; u <= ob.u1 - 2; u += 1) {
        const ok = [v, v + 1.9].every(vv => { const [x, z] = ob.W(u, vv); return pip(x, z, eRing) && ringD(x, z, eRing) > 2.2; });
        if (ok) { if (!run) run = [u, u]; run[1] = u; } else if (run) { if (!best || run[1] - run[0] > best[1] - best[0]) best = run; run = null; }
      }
      if (run && (!best || run[1] - run[0] > best[1] - best[0])) best = run;
      if (!best || best[1] - best[0] < 6) continue;
      const P = (u, vv, y) => { const [x, z] = ob.W(u, vv); return [x, y, z]; };
      H.sheet(H.MT, '#1f2c46', P(best[0], v, yT + 0.35), P(best[1], v, yT + 0.35), P(best[1], v + 1.9, yT + 0.95), P(best[0], v + 1.9, yT + 0.95), [0, 1, 0]);
      H.sheet(H.MT, '#9aa0a3', P(best[0], v, yT), P(best[1], v, yT), P(best[1], v, yT + 0.35), P(best[0], v, yT + 0.35), [ob.s, 0, -ob.c]);
    }
    R.levelOn(sn, fp.outer, padY);
  }
  yield;
  // the name over the conference door
  if (e1) {
    const d = R.SHOPS.find(q => q.id === IHOTEL);
    if (d) for (const e of e1.frames) {
      const P0 = e.F.P(0, 0), off = (d.x - P0[0]) * e.F.n[0] + (d.z - P0[2]) * e.F.n[2], u = (d.x - P0[0]) * e.F.d[0] + (d.z - P0[2]) * e.F.d[2];
      if (Math.abs(off) > 1.6 || u < 0 || u > e.L) continue;
      const sn = R.snapB(); H.fbx(H.MT, '#3a3e42', e.F, u - 2.6, u + 2.6, 4.05, 5.05, -0.08, 0); R.levelOn(sn, fp.outer, padY);
      const r = R.band('ILLINOIS CONFERENCE CENTER', { bg: '#3a3e42', ink: '#f4f1ea' });
      const p = e.F.P(u, 4.55, -0.09); R.face(r, 4.9, 0.92, p[0], p[1] + lift(p[0], p[2]), p[2], Math.atan2(e.F.n[0], e.F.n[2]));
      break;
    }
  }
  yield;

  // the porte-cochere: a flat canopy with a deep grey fascia on two round columns, white soffit with downlights
  {
    const sn = R.snapB(), x0 = -904.4, x1 = TW, z0 = EZ - 7, z1 = EZ + 7, fc = '#c4c7c7';
    H.bx(H.TR, '#d8d8d3', x0 + 0.2, x1, 6.3, 6.6, z0 + 0.2, z1 - 0.2);
    H.bx(H.TR, fc, x0, x0 + 0.4, 5.0, 6.7, z0, z1);
    for (const zz of [z0, z1 - 0.4]) H.bx(H.TR, fc, x0 + 0.4, x1, 5.0, 6.7, zz, zz + 0.4);
    H.bx(H.TR, '#f3f2ee', x0 + 0.4, x1, 5.4, 5.5, z0 + 0.4, z1 - 0.4);
    for (const zc of [z0 + 1.6, z1 - 1.6]) { const xc = x0 + 1.3; H.cyl(H.TR, '#c9cccc', 0.38, 0.38, 5.4, xc, 0, zc, 14); H.cyl(H.TR, '#b3b6b6', 0.46, 0.46, 0.35, xc, 0, zc, 14); kit.collideCircle(xc, zc, 0.46, 5.4); }
    R.levelOn(sn, fp.outer, padY);
    for (const xx of [x0 + 2.4, x0 + 6.4, x0 + 10.0]) for (const zz of [EZ - 4, EZ, EZ + 4]) R.glowBox(0.55, 0.03, 0.55, xx, 5.37 + lift(xx, zz), zz);
    // the name on the street face of the fascia: the I in Illinois orange, HOTEL in grey
    const r = R.band('', { bg: fc, draw: (g, x, y, w, h, font) => {
      g.font = font('800', 66); g.textBaseline = 'middle'; g.textAlign = 'left';
      const a = 'I', b = ' HOTEL', wa = g.measureText(a).width, wb = g.measureText(b).width, sx = x + (w - wa - wb) / 2;
      g.fillStyle = '#e84a27'; g.fillText(a, sx, y + h / 2 + 3); g.fillStyle = '#3d4247'; g.fillText(b, sx + wa, y + h / 2 + 3);
    } });
    R.face(r, 6.4, 1.2, x0 - 0.012, 5.85 + lift(x0, EZ), EZ, -Math.PI / 2);
    // the drop-off walk along the hotel front, kerb to doors
    R.pad(TW - 2.65, EZ - 1, 5.3, 30, 0, C.concLt, GROUND.over);
    // benches and planters on the walk either side of the doors
    for (const s of [-1, 1]) { R.planter(TW - 1.6, EZ + s * 6.2, { bld: 0.2, road: 0.4 }); R.bench(TW - 1.1, EZ + s * 9.0, -Math.PI / 2, { bld: 0.1, road: 0.4 }); }
    R.bins(TW - 1.0, EZ + 11.2, -Math.PI / 2, { bld: 0.1, road: 0.4 });
  }
  yield;

  // the planted island inside the drive loop: a kerb, mulch, boulders, perennials and an ornamental tree
  {
    const cx = -912.6, cz = 1539.2, ring = [];
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2; let f = 1;
      while (f > 0.4 && !R.clearOfRoads(cx + Math.cos(a) * 7.2 * f, cz + Math.sin(a) * 5.2 * f, 0.5)) f -= 0.05;
      ring.push([cx + Math.cos(a) * 7.2 * f, cz + Math.sin(a) * 5.2 * f]);
    }
    R.bandRing('pave', ring, -0.25, 0, 0.16, C.curb);
    R.flatPoly('pave', ring, 0.12, '#4a3a2c');
    R.addPt(cx, cz, 5.5);
    const rocks = ['#b8b1a3', '#a59d8f', '#c4beb1', '#9d978b'];
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + 0.3, rr = 0.45 + R.rnd() * 0.4, f = 0.72 + R.rnd() * 0.12, x = cx + Math.cos(a) * 7.2 * f * 0.95, z = cz + Math.sin(a) * 5.2 * f * 0.95;
      if (!pip(x, z, ring)) continue;
      const g = new THREE.DodecahedronGeometry(rr, 0); g.scale(1.2, 0.65, 1.0); g.rotateY(R.rnd() * 3); g.translate(x, 0.12 + rr * 0.35, z);
      R.put('paint', g.toNonIndexed(), rocks[k % rocks.length]); kit.collideCircle(x, z, rr * 1.05, rr);
    }
    const tints = [[1.05, 1.12, 0.62], [0.72, 0.9, 0.68], [1.15, 0.86, 0.72], [0.85, 1.0, 0.7]];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, f = 0.42 + (k % 2) * 0.18; R.shrub(cx + Math.cos(a) * 7.2 * f, 0.12, cz + Math.sin(a) * 5.2 * f, 0.6 + R.rnd() * 0.5, 1.1 + R.rnd() * 0.6, tints[k % 4]); }
    R.tree(cx - 5.4, cz - 1.6, 5.0, 'orn', 1.0, 0.12, true);   // west end, clear of the sign line from the drive
  }
  yield;

  // arborvitae hedge along the restaurant wing (the tall evergreen screen in the photo)
  { const a = [-910.9, 1481.0], b = [-903.2, 1513.3], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 1; s < L; s += 2.4) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L; if (R.spotOK(x, z, 0.7, { road: 0.3, bld: 0.4 })) R.shrub(x, 0, z, 3.4 + R.rnd() * 0.6, 1.5, [0.5, 0.68, 0.52]); } }
  yield;

  // stone name signs at the First Street and St Mary's Road drives
  const nameSign = (x, z, ry) => {
    const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, 2.0, { road: 1.6, bld: 3 }), 8); if (!s) { R.log.push('hotel sign ' + x + ',' + z); return; }
    const r = R.panel('I Hotel and Conference Center', '1900 South First Street', { bg: '#ece6d6', ink: '#1d2b45', sub: '#6a5a46', rule: '#e84a27', px: 34 });
    const M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(s[0], 0, s[1]);
    H.add(H.TR, kit.box(3.8, 0.35, 0.9, 0, 0, 0).applyMatrix4(M4), '#a39d91');
    H.add(H.TR, kit.box(3.5, 1.05, 0.6, 0, 0.35, 0).applyMatrix4(M4), '#b9ae98');
    H.add(H.TR, kit.box(3.6, 0.08, 0.68, 0, 1.4, 0).applyMatrix4(M4), '#d3c9b4');
    for (const sd of [1, -1]) { const p = new THREE.Vector3(0, 0.88, sd * 0.305).applyMatrix4(M4); R.face(r, 3.2, 0.8, p.x, p.y, p.z, ry + (sd < 0 ? Math.PI : 0)); }
    kit.collideBox(s[0], s[1], 3.8, 0.9, -ry, 1.5); R.addPt(s[0], s[1], 2.6);
    for (const sd of [1, -1]) R.shrub(s[0] + Math.cos(ry) * 2.6 * sd, 0, s[1] - Math.sin(ry) * 2.6 * sd, 0.7, 1.1, [0.85, 0.95, 0.8]);
  };
  nameSign(-937, 1552, -Math.PI / 2);
  nameSign(-831, 1441, 0);
  yield;

  // the conference door's forecourt: benches, planters, bins, a bike rack
  { const d = R.SHOPS.find(q => q.id === IHOTEL);
    if (d) { const tx = -d.nz, tz = d.nx, w = 7;
      for (const s of [-1, 1]) { R.bench(d.x + d.nx * 4.6 + tx * s * (w / 2 + 2.6), d.z + d.nz * 4.6 + tz * s * (w / 2 + 2.6), Math.atan2(tx * -s, tz * -s), { bld: 0.8, road: 0.6 }); R.planter(d.x + d.nx * 2.2 + tx * s * (w / 2 + 1.2), d.z + d.nz * 2.2 + tz * s * (w / 2 + 1.2), { bld: 0.2, road: 0.6 }); }
      R.bins(d.x + d.nx * 2.6 + tx * (w / 2 + 3.6), d.z + d.nz * 2.6 + tz * (w / 2 + 3.6), Math.atan2(d.nx, d.nz), { bld: 0.3, road: 0.6 });
      R.rack(d.x + d.nx * 3.0 - tx * (w / 2 + 6.5), d.z + d.nz * 3.0 - tz * (w / 2 + 6.5), Math.atan2(d.nx, d.nz) + Math.PI / 2, { bld: 0.3, road: 0.6 }); } }
  yield;

  // shade trees on the lawns round the complex (St Mary's frontage, the north lawn, the south side)
  { const o = kit.offset(fp.outer, 12); let acc = 0;
    for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < L; t += 1) { acc += 1; if (acc < 15) continue; const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L;
        if (z > 1434 && R.spotOK(x, z, 2.4, { road: 1.5, bld: 5 })) { R.tree(x, z, 8.5 + R.rnd() * 4, R.pick(['maple', 'locust', 'maple']), 2.4); acc = 0; } } } }
  yield;

  // the lots: front (First Street), north-east (St Mary's Road), south
  const seen = new Set();
  for (const [x, z, fill, tk] of [[-926, 1487, 0.7, 'orn'], [-755, 1480, 0.6, 'locust'], [-856, 1585, 0.55, 'orn']]) {
    const ring = R.findArea('parking', x, z); if (!ring || seen.has(ring)) { R.log.push('hotel lot ' + x + ',' + z); continue; }
    seen.add(ring); try { yield* R.lot(ring, { fill, tree: tk, ada: 2 }); } catch (e) { R.log.push('hotel lot ' + x + ',' + z + ' ' + e.message); }
  }
}

// (module level, so the closure holds only the material, not the build-time scope)
function signNight(m) { return () => { if (m) m.emissiveIntensity = 0.02 + 0.55 * (U.uNight ? U.uNight.value : 0); }; }
