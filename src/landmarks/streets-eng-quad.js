// The Bardeen Engineering Quad and the Grainger grounds at pedestrian level (round 9), modelled from photos (Wikimedia
// Commons: the quad from the Engineering Hall terrace, Grainger from the quad and its corners, 2004-2022):
//  - the Engineering Hall north terrace: a half-round of red brick (running bond, darker bricks mixed in) on the
//    quad axis, closed toward the creek by a limestone balustrade (vase balusters on a plinth carrying a row of bronze
//    donor plaques, square piers), with round steel picnic tables with attached seats, square limestone planters and a
//    limestone medallion in the middle of the paving;
//  - the crescent walk in front of Grainger, concentric with the library, along the row of benches, and a brick
//    forecourt with limestone edging from it to the columned porch, flanked by limestone block benches and planters;
//  - tree rows: an allee along the west walk (Talbot side), the lawn in front of MEL, the creek walk, the Engineering
//    Hall lawns and a few ornamentals by Grainger; the middle of the quad stays an open lawn, as it is;
//  - outdoor seating: cafe tables with Illini orange and blue umbrellas on the CIF east plaza;
//  - rows of galvanised hoop racks full of bikes beside Grainger's loggias, Engineering Hall's north door and MEL;
//  - two student-group pop-up tents with tables on the lawn by the oval walk;
//  - limestone block benches, black litter and blue recycling bins;
//  - pedestrian wayfinding signs (navy panels with an orange header), whose arrows point at the real destinations.
// Cost: stone, painted metal, fabric, brick paving, sign faces and the instanced bikes: six draws.
import { creekChannel } from '../creek.js';
import { fogify, U } from '../env.js';

export const meta = { name: 'Bardeen Engineering Quad and Grainger grounds', osm: [], detail: true };

export function build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const TAU = Math.PI * 2;
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const L = { stone: [], metal: [], fabric: [], brick: [], sign: { pos: [], uv: [] } };
  const col = (g, hex) => kit.tint(g, hex);
  const world = kit.world;

  // ---------------------------------------------------------------- placement checks (map data)
  const segs = [];
  for (const [cls, wdm, f] of world.roads) {
    for (let k = 0; k + 3 < f.length; k += 2) {
      const ax = f[k] / 10, az = f[k + 1] / 10, bx = f[k + 2] / 10, bz = f[k + 3] / 10;
      if (Math.max(ax, bx) < -160 || Math.min(ax, bx) > 210 || Math.max(az, bz) < -620 || Math.min(az, bz) > -320) continue;
      segs.push([ax, az, bx, bz, wdm / 20, cls]);
    }
  }
  const bld = [];
  for (const b of world.b) {
    const f = b[0]; const r = [];
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; r.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 < -160 || x0 > 210 || z1 < -620 || z0 > -320) continue;
    bld.push({ r, x0, x1, z0, z1 });
  }
  let creek = null;
  try { const C = creekChannel(world); creek = C && C.outline; } catch (e) { creek = null; }
  const T0 = world.trees || [];
  const oldTrees = [];
  for (let i = 0; i + 3 < T0.length; i += 4) { const x = T0[i] / 10, z = T0[i + 1] / 10; if (x > -160 && x < 210 && z > -620 && z < -320) oldTrees.push([x, z]); }
  const inPoly = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const dSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const dRing = (r, x, z) => { let d = 1e9; for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, dSeg(x, z, r[j][0], r[j][1], r[i][0], r[i][1])); return d; };
  const mine = [];   // things placed here: [x, z, r]
  const DEV = typeof location !== 'undefined' && /debug/.test(location.search);
  const chk = (name, x, z, r = 0.3) => {
    if (!DEV) return;
    for (const [ax, az, bx, bz, hw, cls] of segs) if (dSeg(x, z, ax, az, bx, bz) < hw + r) { console.warn('[eq] on path', cls, name, x.toFixed(1), z.toFixed(1)); return; }
    for (const b of bld) if (inPoly(b.r, x, z) || dRing(b.r, x, z) < r) { console.warn('[eq] in building', name, x.toFixed(1), z.toFixed(1)); return; }
    if (creek && inPoly(creek, x, z)) console.warn('[eq] in creek', name, x.toFixed(1), z.toFixed(1));
  };
  if (DEV) { const push0 = mine.push; mine.push = function (...a) { for (const it of a) chk('item r' + it[2], it[0], it[1], 0.1); return push0.apply(this, a); }; }
  // clear of paths/roads (edge + rp), buildings (rb), the creek channel (rc), trees (rt) and what this module placed
  function ok(x, z, { rp = 1.0, rb = 3, rc = 1.5, rt = 5, rm = 1.0 } = {}) {
    for (const [ax, az, bx, bz, hw] of segs) if (dSeg(x, z, ax, az, bx, bz) < hw + rp) return false;
    for (const b of bld) {
      if (x < b.x0 - rb || x > b.x1 + rb || z < b.z0 - rb || z > b.z1 + rb) continue;
      if (inPoly(b.r, x, z) || dRing(b.r, x, z) < rb) return false;
    }
    if (creek && (inPoly(creek, x, z) || dRing(creek, x, z) < rc)) return false;
    for (const [tx, tz] of oldTrees) if (Math.hypot(tx - x, tz - z) < rt) return false;
    for (const [mx, mz, mr] of mine) if (Math.hypot(mx - x, mz - z) < mr + rm) return false;
    return true;
  }

  // ---------------------------------------------------------------- geometry helpers
  const box = (list, w, h, d, x, y, z, ry, hex) => { list.push(col(kit.box(w, h, d, x, y, z, ry), hex)); };
  const cyl = (list, rt, rb, h, x, y, z, seg, hex) => { list.push(col(kit.cyl(rt, rb, h, x, y, z, seg), hex)); };
  // a box from a to b (centre line), w wide, h tall, its bottom at y
  const bar = (list, ax, az, bx, bz, w, h, y, hex) => {
    const len = Math.hypot(bx - ax, bz - az);
    box(list, len, h, w, (ax + bx) / 2, y, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), hex);
  };
  // a round rod between two 3D points
  const rod = (list, a, b, r, hex, seg = 6) => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2);
    list.push(col(g, hex));
  };
  // flat polygon ([[x,z]...]) facing up at height y
  const flat = (r, y) => {
    const s = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    return g;
  };
  const arcPts = (cx, cz, R, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } return p; };
  // ribbon (walk) along a polyline, w wide, at y
  const ribbon = (list, pts, w, y, hex) => {
    const pos = [];
    const off = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      return [-dz / l * w / 2, dx / l * w / 2];
    });
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], o = off[i], u = off[i + 1];
      const a = [p[0] + o[0], y, p[1] + o[1]], b = [p[0] - o[0], y, p[1] - o[1]], c = [q[0] - u[0], y, q[1] - u[1]], d = [q[0] + u[0], y, q[1] + u[1]];
      // wind so the face looks up
      const cr = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
      if (cr < 0) pos.push(...a, ...b, ...c, ...a, ...c, ...d); else pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    list.push(hex ? col(g, hex) : g);
  };

  // palette
  const LIME = '#d6cdb8', LIME2 = '#c9bfa8', LIMED = '#b3a88f', CONC = '#bdb8ae', SOIL = '#4a3a2c', BRONZE = '#3a2e22';
  const STEEL = '#3b3f45', SILVER = '#9aa0a6', GALV = '#a3a8ab', BLACK = '#1d1f22', NAVY = '#13294b', ORANGE = '#e84a27';

  // ---------------------------------------------------------------- furniture
  const furniture = {
    // round steel picnic table with four attached round seats (as on the Engineering Hall terrace)
    picnic(x, z, ry, hex = STEEL) {
      cyl(L.metal, 0.07, 0.09, 0.72, x, 0, z, 8, hex);
      cyl(L.metal, 0.6, 0.6, 0.04, x, 0.72, z, 16, hex);
      cyl(L.metal, 0.58, 0.58, 0.012, x, 0.762, z, 16, '#555b62');
      for (let k = 0; k < 4; k++) {
        const a = ry + k * TAU / 4 + TAU / 8, sx = x + Math.cos(a) * 0.82, sz = z + Math.sin(a) * 0.82;
        rod(L.metal, [x + Math.cos(a) * 0.08, 0.12, z + Math.sin(a) * 0.08], [sx, 0.12, sz], 0.025, hex);
        rod(L.metal, [sx, 0.12, sz], [sx, 0.43, sz], 0.025, hex);
        cyl(L.metal, 0.2, 0.2, 0.035, sx, 0.43, sz, 10, hex);
      }
      kit.collideCircle(x, z, 1.05, 0.78);
      mine.push([x, z, 1.1]);
    },
    // limestone block bench (the quad's plain seat blocks)
    stoneBench(x, z, ry, len = 1.9) {
      box(L.stone, len - 0.2, 0.1, 0.4, x, 0, z, ry, LIMED);
      box(L.stone, len, 0.36, 0.55, x, 0.08, z, ry, LIME);
      const c = Math.cos(ry), s = Math.sin(ry);
      kit.collideBox(x, z, len, 0.55, -ry, 0.45);
      mine.push([x, z, len / 2]);
      return [c, s];
    },
    // slatted wooden bench on black cast ends, back toward (bx, bz) direction ry (seat faces +local z)
    woodBench(x, z, ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const P = (u, v) => [x + u * c - v * s, z + u * s + v * c];
      for (const u of [-0.75, 0.75]) {
        const [px, pz] = P(u, 0); box(L.metal, 0.06, 0.44, 0.52, px, 0, pz, -ry, BLACK);
        const [qx, qz] = P(u, -0.22); box(L.metal, 0.06, 0.45, 0.06, qx, 0.42, qz, -ry, BLACK);
      }
      for (let i = 0; i < 4; i++) { const [px, pz] = P(0, 0.2 - i * 0.13); box(L.metal, 1.75, 0.035, 0.1, px, 0.43, pz, -ry, i % 2 ? '#8a5a35' : '#94623b'); }
      for (let i = 0; i < 3; i++) { const [px, pz] = P(0, -0.25); box(L.metal, 1.75, 0.09, 0.03, px, 0.55 + i * 0.13, pz, -ry, i % 2 ? '#8a5a35' : '#94623b'); }
      kit.collideBox(x, z, 1.8, 0.6, -ry, 0.5);
      mine.push([x, z, 1.0]);
    },
    // black litter bin with a blue recycling bin beside it
    bins(x, z, ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      cyl(L.metal, 0.27, 0.25, 0.92, x, 0, z, 10, BLACK);
      cyl(L.metal, 0.29, 0.29, 0.06, x, 0.92, z, 10, '#2a2d31');
      const bx = x + c * 0.65, bz = z + s * 0.65;
      cyl(L.metal, 0.25, 0.23, 0.9, bx, 0, bz, 10, '#1f4f9a');
      cyl(L.metal, 0.27, 0.27, 0.06, bx, 0.9, bz, 10, '#2b5fae');
      kit.collideCircle(x + c * 0.32, z + s * 0.32, 0.65, 1.0);
      mine.push([x + c * 0.32, z + s * 0.32, 0.7]);
    },
    // cafe table with chairs and a market umbrella
    cafe(x, z, ry, umb, chairs = 3) {
      cyl(L.metal, 0.04, 0.04, 0.72, x, 0, z, 6, BLACK);
      cyl(L.metal, 0.25, 0.28, 0.03, x, 0, z, 8, BLACK);
      box(L.metal, 0.76, 0.03, 0.76, x, 0.72, z, ry, '#2c3035');
      for (let k = 0; k < chairs; k++) {
        const a = ry + k * TAU / chairs + 0.3 * (rnd() - 0.5), cx = x + Math.cos(a) * 0.72, cz = z + Math.sin(a) * 0.72, cr = -a + Math.PI / 2;
        chair(cx, cz, a);
      }
      if (umb) {
        cyl(L.metal, 0.022, 0.022, 2.35, x, 0.74, z, 6, '#d8d8d4');
        const g = new THREE.ConeGeometry(1.25, 0.42, 8, 1, true); g.translate(x, 2.85, z);
        L.fabric.push(col(g, umb));
        const g2 = new THREE.ConeGeometry(1.25, 0.06, 8, 1, true); g2.rotateX(Math.PI); g2.translate(x, 2.61, z);
        L.fabric.push(col(g2, umb));
      }
      kit.collideCircle(x, z, 0.5, 0.75);
      mine.push([x, z, 1.1]);
    },
  };
  // a black metal cafe chair at (x, z), facing direction a toward... its seat faces the centre (back away from it)
  function chair(x, z, a) {
    const c = Math.cos(a), s = Math.sin(a);   // outward
    const ry = -a;
    for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      const px = x + u * c - v * s, pz = z + u * s + v * c; rod(L.metal, [px, 0, pz], [px, 0.44, pz], 0.014, BLACK, 4);
    }
    box(L.metal, 0.42, 0.03, 0.42, x, 0.44, z, ry, BLACK);
    const bx = x + c * 0.2, bz = z + s * 0.2;
    box(L.metal, 0.03, 0.4, 0.42, bx, 0.47, bz, ry, BLACK);
  }

  // ---------------------------------------------------------------- bike racks (galvanised hoops on rails) + bikes
  const bikes = [];   // [x, z, yaw, colorHex]
  const PAINT = ['#141516', '#141516', '#141516', '#3a3d40', '#8c9196', '#e8e8e4', '#1c2b52', '#2f5f9e', '#8e1d1d', '#c8322b', '#2f5a3a', '#e5672a', '#7fb2d8', '#5b2a3e', '#e8c547'];
  function rack(x0, z0, x1, z1, fill = 0.8) {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, nx = -uz, nz = ux;
    const n = Math.max(2, Math.round(len / 0.9) + 1);
    // concrete pad
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ang = Math.atan2(uz, ux);
    box(L.stone, len + 1.0, 0.05, 2.6, cx, 0, cz, -ang, '#b9b4aa');
    for (const sd of [-0.32, 0.32]) bar(L.metal, x0 + nx * sd, z0 + nz * sd, x1 + nx * sd, z1 + nz * sd, 0.05, 0.04, 0.05, GALV);
    for (let i = 0; i < n; i++) {
      const t = len * i / (n - 1), hx = x0 + ux * t, hz = z0 + uz * t;
      // inverted U across the row (in the plane of the normal)
      const A = [hx + nx * 0.32, 0.05, hz + nz * 0.32], Bp = [hx - nx * 0.32, 0.05, hz - nz * 0.32];
      rod(L.metal, A, [A[0], 0.72, A[2]], 0.024, GALV);
      rod(L.metal, Bp, [Bp[0], 0.72, Bp[2]], 0.024, GALV);
      const arc = arcPts(0, 0, 0.32, 0, Math.PI, 5);
      for (let k = 0; k + 1 < arc.length; k++) {
        const p = arc[k], q = arc[k + 1];
        rod(L.metal, [hx + nx * p[0], 0.72 + p[1] * 0.6, hz + nz * p[0]], [hx + nx * q[0], 0.72 + q[1] * 0.6, hz + nz * q[0]], 0.024, GALV);
      }
      // bikes both sides of each hoop, across the row
      for (const sd of [-1, 1]) {
        if (rnd() > fill) continue;
        const off = sd * 0.2 + (rnd() - 0.5) * 0.06, bx = hx + ux * off, bz = hz + uz * off;
        const yaw = Math.atan2(nz, nx) + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.12;
        bikes.push([bx, bz, yaw, PAINT[Math.floor(rnd() * PAINT.length)]]);
      }
    }
    kit.collideBox(cx, cz, len + 0.6, 2.0, ang, 0.95);
    mine.push([cx, cz, len / 2 + 0.6]);
  }

  // ---------------------------------------------------------------- 1. Engineering Hall north terrace
  {
    const CX = 19.5, CZ = -423.3, R = 9.6;
    // brick: the half-round plus a strip back to the walk along the hall
    const half = arcPts(CX, CZ, R - 0.25, Math.PI, TAU, 40);
    const ringB = [[CX + R - 0.25, CZ + 0.9], ...half.slice().reverse(), [CX - R + 0.25, CZ + 0.9]];
    L.brick.push(flat(ringB.slice().reverse(), 0.0785));
    // limestone soldier band round the half-round
    for (let i = 0; i < 40; i++) {
      const a0 = Math.PI + Math.PI * i / 40, a1 = Math.PI + Math.PI * (i + 1) / 40;
      bar(L.stone, CX + Math.cos(a0) * (R - 0.45), CZ + Math.sin(a0) * (R - 0.45), CX + Math.cos(a1) * (R - 0.45), CZ + Math.sin(a1) * (R - 0.45), 0.42, 0.04, 0.06, LIME2);
    }
    // medallion: limestone ring, bronze disc
    {
      const MX = CX, MZ = CZ - 4.3;
      const g = new THREE.RingGeometry(1.25, 1.6, 32); g.rotateX(-Math.PI / 2); g.translate(MX, 0.085, MZ); L.stone.push(col(g, LIME));
      const g2 = new THREE.RingGeometry(0.55, 0.7, 24); g2.rotateX(-Math.PI / 2); g2.translate(MX, 0.086, MZ); L.stone.push(col(g2, LIME));
      const g3 = new THREE.CircleGeometry(0.55, 24); g3.rotateX(-Math.PI / 2); g3.translate(MX, 0.087, MZ); L.metal.push(col(g3, '#6b5231'));
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8; bar(L.stone, MX + Math.cos(a) * 0.7, MZ + Math.sin(a) * 0.7, MX + Math.cos(a) * 1.25, MZ + Math.sin(a) * 1.25, 0.12, 0.012, 0.075, LIME); }
    }
    // balustrade: plinth, vase balusters, rail; square piers; plaques on the inside of the plinth
    const RB = R - 0.05, NSEG = 30, PIERS = new Set([0, 6, 12, 18, 24, 30]);
    const balProfile = [[0.075, 0], [0.075, 0.05], [0.045, 0.085], [0.04, 0.12], [0.075, 0.24], [0.085, 0.32], [0.05, 0.43], [0.036, 0.48], [0.065, 0.51], [0.065, 0.55]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const balGeo = new THREE.LatheGeometry(balProfile, 8);
    const PH = 0.36, BH = 0.55, RH = 0.14;
    for (let i = 0; i < NSEG; i++) {
      const a0 = Math.PI + Math.PI * i / NSEG, a1 = Math.PI + Math.PI * (i + 1) / NSEG;
      const ax = CX + Math.cos(a0) * RB, az = CZ + Math.sin(a0) * RB, bx = CX + Math.cos(a1) * RB, bz = CZ + Math.sin(a1) * RB;
      // extend each chord a little so the outer corners close
      const ex = (bx - ax) * 0.03, ez = (bz - az) * 0.03;
      bar(L.stone, ax - ex, az - ez, bx + ex, bz + ez, 0.46, PH, 0, LIME);
      bar(L.stone, ax - ex, az - ez, bx + ex, bz + ez, 0.4, RH, PH + BH, LIME);
      bar(L.stone, ax - ex, az - ez, bx + ex, bz + ez, 0.46, 0.04, PH + BH + RH, LIME2);
      const seg = Math.hypot(bx - ax, bz - az), nb = Math.max(2, Math.round(seg / 0.3));
      for (let k = 0; k < nb; k++) {
        const t = (k + 0.5) / nb; if ((PIERS.has(i) && t < 0.32) || (PIERS.has(i + 1) && t > 0.68)) continue;
        const g = balGeo.clone(); g.translate(ax + (bx - ax) * t, PH, az + (bz - az) * t); L.stone.push(col(g, LIME));
      }
      // bronze donor plaques on the terrace face of the plinth
      if (i % 2 === 0) {
        const am = (a0 + a1) / 2, pr = RB - 0.24, px = CX + Math.cos(am) * pr, pz = CZ + Math.sin(am) * pr;
        box(L.metal, 0.5, 0.17, 0.02, px, 0.1, pz, -am + Math.PI / 2, BRONZE);
      }
      kit.collideBox((ax + bx) / 2, (az + bz) / 2, seg + 0.05, 0.5, Math.atan2(bz - az, bx - ax), 1.06);
    }
    for (const i of PIERS) {
      const a = Math.PI + Math.PI * i / NSEG, px = CX + Math.cos(a) * RB, pz = CZ + Math.sin(a) * RB, ry = -a;
      box(L.stone, 0.6, 1.1, 0.6, px, 0, pz, ry, LIME);
      box(L.stone, 0.7, 0.08, 0.7, px, 1.1, pz, ry, LIME2);
      box(L.stone, 0.66, 0.08, 0.66, px, 0, pz, ry, LIMED);
    }
    // picnic tables
    for (const a of [3.62, 4.25, 5.18, 5.81]) furniture.picnic(CX + Math.cos(a) * 5.7, CZ + Math.sin(a) * 5.7, a);
    // planters with clipped shrubs, by the walk
    for (const a of [Math.PI + 0.42, TAU - 0.42]) {
      const px = CX + Math.cos(a) * 7.6, pz = CZ + Math.sin(a) * 7.6;
      box(L.stone, 1.3, 0.55, 1.3, px, 0, pz, 0, LIME);
      box(L.stone, 1.4, 0.07, 1.4, px, 0.55, pz, 0, LIME2);
      box(L.stone, 1.12, 0.04, 1.12, px, 0.6, pz, 0, SOIL);   // mounded 2 cm over the cap
      kit.shrub(px, 0.6, pz, 0.85, 1.05, [0.85, 0.95, 0.85]);
      kit.collideBox(px, pz, 1.4, 1.4, 0, 0.62);
      mine.push([px, pz, 0.9]);
    }
    furniture.bins(CX - 8.6, CZ - 1.1, Math.PI / 2);
    furniture.bins(CX + 8.6, CZ - 1.1, -Math.PI / 2);
  }

  // ---------------------------------------------------------------- 2. Grainger: crescent walk, porch forecourt
  {
    // the walk runs just north of the bench row, on an arc through it
    const BC = [29.5, -472.9], RW = 68.3;
    const pts = [];
    for (let x = 7.2; x <= 53.2; x += 1.15) pts.push([x, BC[1] - Math.sqrt(RW * RW - (x - BC[0]) ** 2)]);
    ribbon(L.stone, pts, 2.4, 0.045, '#c4bfb5');
    // brick forecourt from the walk to the porch (Grainger's crescent is centred at about (29.15, -488.1))
    const GX = 29.15, zW = BC[1] - RW - 1.1, zP = -554.25;
    const fc = [[GX - 5.4, zW], [GX + 5.4, zW], [GX + 3.5, zP], [GX - 3.5, zP]];
    L.brick.push(flat(fc.slice().reverse(), 0.0785));
    // limestone edging and a cross band halfway
    bar(L.stone, fc[0][0], fc[0][1], fc[3][0], fc[3][1], 0.3, 0.045, 0.06, LIME2);
    bar(L.stone, fc[1][0], fc[1][1], fc[2][0], fc[2][1], 0.3, 0.045, 0.06, LIME2);
    const zm = (zW + zP) / 2;
    bar(L.stone, GX - 4.45, zm, GX + 4.45, zm, 0.35, 0.04, 0.06, LIME2);
    bar(L.stone, GX - 5.4, zW + 0.15, GX + 5.4, zW + 0.15, 0.3, 0.04, 0.06, LIME2);
    // stone benches flanking the forecourt, facing it
    furniture.stoneBench(GX - 6.6, zm + 1.0, Math.PI / 2 + 0.15);
    furniture.stoneBench(GX + 6.6, zm + 1.0, Math.PI / 2 - 0.15);
    // planters at the porch foot (east side only: Grainger Bob sits on the west)
    {
      const px = GX + 5.2, pz = zP + 0.4;
      box(L.stone, 1.2, 0.5, 1.2, px, 0, pz, 0, LIME); box(L.stone, 1.3, 0.06, 1.3, px, 0.5, pz, 0, LIME2); box(L.stone, 1.05, 0.04, 1.05, px, 0.54, pz, 0, SOIL);
      kit.shrub(px, 0.55, pz, 0.8, 1.0, [1.0, 1.05, 0.9]); kit.collideBox(px, pz, 1.3, 1.3, 0, 0.6); mine.push([px, pz, 0.8]);
    }
    furniture.bins(GX + 7.0, zW + 2.6, 0);
    furniture.bins(10.5, -538.6, Math.PI * 0.1);
  }

  // ---------------------------------------------------------------- 3. CIF east plaza: cafe tables
  {
    const sets = [[-39.2, -571.2, 0.2, ORANGE], [-35.4, -567.0, 0.9, NAVY], [-39.0, -562.4, 0.4, ORANGE], [-35.0, -572.0, 1.3, NAVY]];
    for (const [x, z, r, u] of sets) furniture.cafe(x, z, r, u, 3);
    furniture.bins(-33.9, -560.3, Math.PI);
  }

  // ---------------------------------------------------------------- 4. bike racks
  rack(-15.5, -541.6, -5.0, -541.6, 0.85);    // Grainger west loggia
  rack(63.8, -541.4, 74.0, -541.4, 0.85);     // Grainger east loggia
  rack(3.5, -420.0, 12.5, -420.0, 0.75);      // Engineering Hall north door
  rack(26.5, -420.0, 35.5, -420.0, 0.75);
  rack(50.0, -475.5, 50.0, -468.0, 0.65);     // MEL front
  rack(50.0, -489.5, 50.0, -497.0, 0.65);

  // ---------------------------------------------------------------- 5. student-group tents on the lawn by the walk to Grainger's west wing
  const tents = [[0.2, -527.2, Math.PI / 2 + 0.06, ORANGE, 0], [0.0, -535.6, Math.PI / 2 - 0.05, NAVY, 1]];
  for (const [x, z, ry, hex] of tents) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (u, v) => [x + u * c - v * s, z + u * s + v * c];
    const H = 2.25, S = 1.45;
    for (const [u, v] of [[-S, -S], [S, -S], [-S, S], [S, S]]) { const [px, pz] = P(u, v); box(L.metal, 0.05, H, 0.05, px, 0, pz, -ry, '#c9cbcd'); kit.collideCircle(px, pz, 0.12, 2.2); }
    const g = new THREE.ConeGeometry(S * Math.SQRT2 + 0.05, 0.75, 4, 1, true); g.rotateY(Math.PI / 4 - ry); g.translate(x, H + 0.37, z); L.fabric.push(col(g, hex));
    for (const [u0, v0, u1, v1] of [[-S, -S, S, -S], [S, -S, S, S], [S, S, -S, S], [-S, S, -S, -S]]) {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1); bar(L.fabric, ax, az, bx, bz, 0.02, 0.24, H - 0.24, hex);
    }
    // folding table with a cloth, two chairs behind it, a stack of flyers
    const [tx, tz] = P(0, -0.35);
    box(L.fabric, 1.85, 0.62, 0.78, tx, 0.13, tz, -ry, hex === ORANGE ? '#f3f1ec' : '#e8eef6');
    box(L.fabric, 1.9, 0.03, 0.8, tx, 0.74, tz, -ry, hex === ORANGE ? '#f3f1ec' : '#e8eef6');
    for (const [u, w, h, cc] of [[-0.5, 0.3, 0.05, '#f7d046'], [0.1, 0.22, 0.12, '#5aa0d8'], [0.55, 0.35, 0.03, '#e84a27']]) { const [px, pz] = P(u, -0.35); box(L.fabric, w, h, 0.22, px, 0.77, pz, -ry, cc); }
    for (const u of [-0.55, 0.55]) { const [px, pz] = P(u, 0.45); chair(px, pz, Math.atan2(c, -s)); }
    kit.collideBox(tx, tz, 1.9, 0.8, ry, 0.78);
    mine.push([x, z, 2.4]);
  }

  // ---------------------------------------------------------------- 6. benches and bins along the walks
  for (const [x, z, ry] of [[-35.9, -506.0, Math.PI / 2], [-35.9, -528.0, Math.PI / 2], [-35.9, -472.5, Math.PI / 2], [37.2, -478.0, Math.PI / 2]]) {
    if (ok(x, z, { rp: 0.4, rt: 1.5, rb: 1.5 })) furniture.stoneBench(x, z, ry);
  }
  furniture.bins(-36.3, -517.0, Math.PI / 2);
  furniture.woodBench(3.0, -461.7, Math.PI);

  // ---------------------------------------------------------------- 6b. picnic blankets on the lawn (a backpack, a book, a drink)
  for (const [x, z, ry, hex, hex2] of [[19.5, -489.5, 0.4, '#c8322b', '#f3efe6'], [-27.5, -481.0, -0.3, '#2f5f9e', '#e8c547'], [27.0, -527.5, 1.2, '#2f6b4a', '#f3efe6']]) {
    if (!ok(x, z, { rp: 1.2, rb: 3, rc: 2, rt: 1.5, rm: 1.5 })) continue;
    const c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + u * c - v * s, z + u * s + v * c];
    box(L.fabric, 1.7, 0.012, 1.3, x, 0.035, z, -ry, hex);
    for (let k = -2; k <= 2; k++) { const [px, pz] = P(k * 0.3, 0); box(L.fabric, 0.1, 0.004, 1.3, px, 0.047, pz, -ry, hex2); }
    { const [px, pz] = P(0.55, 0.35); box(L.fabric, 0.3, 0.3, 0.17, px, 0.05, pz, -ry + 0.3, '#24324f'); box(L.fabric, 0.26, 0.1, 0.06, px + 0.02, 0.1, pz + 0.08, -ry + 0.3, '#2c3b5c'); }
    { const [px, pz] = P(-0.4, -0.2); box(L.fabric, 0.26, 0.04, 0.2, px, 0.05, pz, -ry - 0.4, '#e7e2d6'); }
    { const [px, pz] = P(0.2, -0.4); cyl(L.fabric, 0.04, 0.035, 0.16, px, 0.05, pz, 8, '#e84a27'); }
    mine.push([x, z, 1.0]);
  }

  // ---------------------------------------------------------------- 7. trees
  const planted = [];
  const tree = (x, z, h, kind, o) => {
    if (!ok(x, z, o || { rp: 1.4, rb: 4, rc: 1.8, rt: 6, rm: 1.6 })) return;
    kit.tree(x, 0, z, h, kind); mine.push([x, z, 1.2]); planted.push([x, z]);
  };
  // the west allee, both sides of the walk from the creek to CIF
  for (let z = -468; z >= -546; z -= 9.5) { tree(-34.6, z + (rnd() - 0.5), 10.5 + rnd() * 2, 'locust'); tree(-47.6, z - 4.5 + (rnd() - 0.5), 11 + rnd() * 2, 'locust'); }
  // the lawn in front of MEL
  for (let z = -463; z >= -525; z -= 10) tree(52.6, z + (rnd() - 0.5) * 1.5, 11 + rnd() * 2.5, 'maple');
  for (let z = -466; z >= -495; z -= 10) tree(37.4, z, 9.5 + rnd() * 2, 'orn');
  // along the creek walk on the quad side and the creek bank
  for (const x of [-27, -4, 23, 36]) tree(x, -469.5 - rnd(), 12 + rnd() * 2, 'oak');
  // the Engineering Hall lawns
  for (const [x, z] of [[-31, -390], [-31, -404], [-44.5, -395], [66, -380], [66, -398], [66, -412], [-31, -413]]) tree(x, z, 13 + rnd() * 3, rnd() < 0.5 ? 'oak' : 'maple');
  // ornamentals by Grainger and on the quad corners
  for (const [x, z] of [[16.8, -549.5], [41.6, -549.8], [-27, -543], [86, -545], [-30.5, -556.5]]) tree(x, z, 6 + rnd() * 1.5, 'orn', { rp: 1.0, rb: 3, rc: 1.5, rt: 4, rm: 1.2 });
  // the MEL / Transportation lawns by Mathews
  for (const [x, z] of [[114, -470], [116, -500], [118, -530], [151, -500], [152, -535]]) tree(x, z, 12 + rnd() * 3, 'maple');

  // ---------------------------------------------------------------- 8. wayfinding signs
  const DEST = {
    grainger: ['Grainger Library', 29, -560], ehall: ['Engineering Hall', 18, -395], everitt: ['Everitt Lab', -90, -404],
    talbot: ['Talbot Lab', -90, -497], mel: ['Mechanical Engineering Lab', 77, -481], mseb: ['Materials Science and Engineering Building', 92, -395],
    cif: ['Campus Instructional Facility', -92, -561], trans: ['Transportation Building', 171, -482],
    siebel: ['Siebel Center for Computer Science', 209, -737], eceb: ['ECE Building', -52, -837], green: ['Green Street', 18, -330],
    spring: ['Springfield Avenue', 18, -598], union: ['Illini Union', -15, -246], quad: ['Bardeen Quad', 18, -505], dcl: ['Digital Computer Lab', 65, -628],
  };
  // [x, z, facing (the way a reader of the front looks), destinations]
  const SIGNS = [
    [-12.6, -425.6, -Math.PI / 2, ['quad', 'grainger', 'everitt', 'mseb', 'green', 'union']],
    [-37.0, -553.6, 0, ['cif', 'grainger', 'talbot', 'spring', 'eceb', 'quad']],
    [45.6, -500.5, 0, ['grainger', 'mel', 'trans', 'siebel', 'spring', 'ehall']],
    [-9.4, -583.6, Math.PI / 2, ['quad', 'grainger', 'cif', 'dcl', 'siebel', 'ehall']],
    [-1.5, -461.6, -Math.PI / 2, ['grainger', 'ehall', 'talbot', 'mel', 'green', 'cif']],
  ];
  const PW = 320, PHt = 512, COLS = 4;
  const nPanels = SIGNS.length * 2 + 1;
  const ROWS = Math.ceil(nPanels / COLS);
  const cv = document.createElement('canvas'); cv.width = PW * COLS; cv.height = PHt * ROWS;
  const ctx = cv.getContext('2d');
  const panelUV = (k) => { const cx = (k % COLS) * PW, cy = Math.floor(k / COLS) * PHt; return [cx / cv.width, 1 - (cy + PHt) / cv.height, (cx + PW) / cv.width, 1 - cy / cv.height]; };
  const drawArrow = (x, y, ang, s) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, -s * 0.1); ctx.lineTo(s * 0.3, -s * 0.1); ctx.lineTo(s * 0.3, s); ctx.lineTo(-s * 0.3, s); ctx.lineTo(-s * 0.3, -s * 0.1); ctx.lineTo(-s * 0.8, -s * 0.1); ctx.closePath();
    ctx.fill(); ctx.restore();
  };
  const wrap = (text, maxW, font) => {
    ctx.font = font; const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  };
  function drawPanel(k, sx, sz, face, keys) {
    const ox = (k % COLS) * PW, oy = Math.floor(k / COLS) * PHt;
    ctx.fillStyle = NAVY; ctx.fillRect(ox, oy, PW, PHt);
    ctx.fillStyle = ORANGE; ctx.fillRect(ox, oy, PW, 64);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 25px Helvetica, Arial, sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText('ENGINEERING', ox + 20, oy + 22); ctx.font = '19px Helvetica, Arial, sans-serif'; ctx.fillText('CAMPUS  ·  ILLINOIS', ox + 20, oy + 46);
    // destinations, sorted ahead -> left/right -> behind
    const items = keys.map((key) => {
      const [name, dx, dz] = DEST[key];
      const bearing = Math.atan2(dx - sx, -(dz - sz));            // 0 = north, clockwise
      let rel = bearing - face; while (rel > Math.PI) rel -= TAU; while (rel < -Math.PI) rel += TAU;
      const q = Math.round(rel / (Math.PI / 4)) * (Math.PI / 4);
      return { name, q };
    }).sort((a, b) => Math.abs(a.q) - Math.abs(b.q));
    let y = oy + 92;
    const font = 'bold 23px Helvetica, Arial, sans-serif';
    for (const it of items) {
      const lines = wrap(it.name, PW - 86, font);
      if (y + lines.length * 27 > oy + PHt - 20) break;
      ctx.fillStyle = '#ffffff'; drawArrow(ox + 36, y + (lines.length - 1) * 13.5 + 2, it.q, 15);
      ctx.font = font; lines.forEach((ln, i) => ctx.fillText(ln, ox + 66, y + 2 + i * 27));
      y += lines.length * 27 + 20;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(ox + 20, y - 11, PW - 40, 2);
    }
  }
  // a quad textured with panel k, centred at (x, y, z), width w, height h, facing direction n (unit xz)
  function signFace(k, x, y, z, w, h, nx, nz) { const [u0, v0, u1, v1] = panelUV(k); quadUV(x, y, z, w, h, nx, nz, u0, v0, u1, v1); }
  function quadUV(x, y, z, w, h, nx, nz, u0, v0, u1, v1) {
    const rx = nz, rz = -nx;                     // right-hand direction for a reader facing -n
    const hw = w / 2, hh = h / 2;
    const A = [x - rx * hw, y - hh, z - rz * hw], B = [x + rx * hw, y - hh, z + rz * hw], C = [x + rx * hw, y + hh, z + rz * hw], D = [x - rx * hw, y + hh, z - rz * hw];
    // reader looks along -n: from the reader, +r is to the right
    L.sign.pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    L.sign.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  SIGNS.forEach(([x, z, face, keys], i) => {
    // front: read by someone looking along `face` (0 = north); the panel's normal points back at them
    const fx = Math.sin(face), fz = -Math.cos(face);       // look direction in world
    const W = 0.8, H = 1.28, Y = 1.55;
    drawPanel(i * 2, x, z, face, keys);
    drawPanel(i * 2 + 1, x, z, face + Math.PI, keys);
    signFace(i * 2, x - fx * 0.031, Y, z - fz * 0.031, W, H, -fx, -fz);
    signFace(i * 2 + 1, x + fx * 0.031, Y, z + fz * 0.031, W, H, fx, fz);
    const ry = -Math.atan2(fz, fx) + Math.PI / 2;
    box(L.metal, W + 0.04, H + 0.04, 0.06, x, Y - H / 2 - 0.02, z, ry, NAVY);
    box(L.metal, W + 0.08, 0.06, 0.1, x, Y + H / 2, z, ry, '#0d1d36');
    box(L.metal, 0.09, Y - H / 2, 0.09, x, 0, z, ry, '#1a1d21');
    box(L.metal, 0.22, 0.05, 0.22, x, 0, z, ry, '#1a1d21');
    kit.collideCircle(x, z, 0.3, 2.3);
    mine.push([x, z, 0.5]);
  });

  // ---------------------------------------------------------------- tent banners in the last atlas slot
  const bannerK = SIGNS.length * 2;
  {
    const ox = (bannerK % COLS) * PW, oy = Math.floor(bannerK / COLS) * PHt;
    const names = ['ENGINEERING COUNCIL', 'ILLINOIS ROBOTICS'];
    names.forEach((n, j) => {
      ctx.fillStyle = j ? NAVY : ORANGE; ctx.fillRect(ox, oy + j * 64, PW, 64);
      ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
      let fs = 30; do { ctx.font = `bold ${fs}px Helvetica, Arial, sans-serif`; fs -= 1; } while (ctx.measureText(n).width > PW - 16 && fs > 12);
      const w = ctx.measureText(n).width; ctx.fillText(n, ox + (PW - w) / 2, oy + j * 64 + 33);
    });
    const [u0, , u1] = panelUV(bannerK), vTop = 1 - oy / cv.height;
    tents.forEach(([x, z, ry], j) => {
      const c = Math.cos(ry), s = Math.sin(ry);
      // the front valance (the tent's local -v side) carries the name; outward normal (s, -c)
      const nx = s, nz = -c, cx = x + s * 1.465, cz = z - c * 1.465;
      const vb = vTop - (j + 1) * 64 / cv.height, vt = vTop - j * 64 / cv.height;
      quadUV(cx, 2.13, cz, 2.7, 0.22, nx, nz, u0, vb, u1, vt);
    });
  }

  // ---------------------------------------------------------------- bikes (one instanced draw)
  if (bikes.length) {
    const parts = [];
    const tyre = '#141414', frame = '#ffffff', dark = '#222222', chrome = '#b9bcbf';
    for (const wx of [-0.52, 0.52]) {
      const t = new THREE.TorusGeometry(0.33, 0.028, 4, 14); t.translate(wx, 0.36, 0); parts.push(col(t, tyre));
      const h = new THREE.CylinderGeometry(0.03, 0.03, 0.09, 6); h.rotateX(Math.PI / 2); h.translate(wx, 0.36, 0); parts.push(col(h, chrome));
    }
    const tube = (a, b, r, hex) => {
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), len = d.length();
      const g = new THREE.CylinderGeometry(r, r, len, 5, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); parts.push(col(g, hex));
    };
    const BB = [0, 0.33, 0], ST = [-0.12, 0.8, 0], HT = [0.36, 0.82, 0], HTb = [0.4, 0.68, 0];
    tube(BB, ST, 0.02, frame); tube(ST, HT, 0.018, frame); tube(BB, HTb, 0.022, frame); tube(HTb, HT, 0.022, frame);
    tube(BB, [-0.52, 0.36, 0.04], 0.012, frame); tube(BB, [-0.52, 0.36, -0.04], 0.012, frame);
    tube(ST, [-0.52, 0.36, 0.04], 0.011, frame); tube(ST, [-0.52, 0.36, -0.04], 0.011, frame);
    tube(HTb, [0.52, 0.36, 0], 0.016, frame);
    tube([-0.15, 0.8, 0], [-0.17, 0.9, 0], 0.013, chrome);
    tube([0.36, 0.82, 0], [0.33, 0.95, 0], 0.013, dark);
    tube([0.33, 0.95, -0.27], [0.33, 0.95, 0.27], 0.012, dark);
    { const g = new THREE.BoxGeometry(0.24, 0.05, 0.1); g.translate(-0.18, 0.92, 0); parts.push(col(g, dark)); }
    { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.02, 8); g.rotateX(Math.PI / 2); g.translate(0, 0.33, 0.04); parts.push(col(g, dark)); }
    const geo = kit.merge(parts, kit.material({ color: '#ffffff', vertexColors: true })).geometry;
    const mat = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0.2 }));
    const im = new THREE.InstancedMesh(geo, mat, bikes.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
    bikes.forEach(([x, z, yaw, hex], i) => {
      E.set(0, -yaw, (rnd() - 0.5) * 0.06, 'YXZ'); Q.setFromEuler(E); P.set(x, 0.05, z); M.compose(P, Q, S);
      im.setMatrixAt(i, M); im.setColorAt(i, C.set(hex));
    });
    im.castShadow = true; im.receiveShadow = true; im.name = 'eq-bikes';
    group.add(im);
  }

  // ---------------------------------------------------------------- materials and meshes
  const mats = {
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.86, vertexColors: true }),
    metal: kit.material({ color: '#ffffff', kind: 5, rough: 0.55, metal: 0.35, vertexColors: true }),
    fabric: kit.material({ color: '#ffffff', kind: 2, rough: 0.92, vertexColors: true, side: THREE.DoubleSide }),
  };
  if (L.stone.length) group.add(kit.merge(L.stone, mats.stone));
  if (L.metal.length) group.add(kit.merge(L.metal, mats.metal));
  if (L.fabric.length) group.add(kit.merge(L.fabric, mats.fabric));
  // brick paving: running bond, a few darker and lighter bricks, drawn once into a tile
  if (L.brick.length) {
    const bc = document.createElement('canvas'); bc.width = bc.height = 512;
    const g2 = bc.getContext('2d');
    g2.fillStyle = '#8f8473'; g2.fillRect(0, 0, 512, 512);
    const tones = ['#9a4433', '#a24b37', '#8c3c2e', '#ad5640', '#7c3328', '#b45f47', '#93402f', '#6f2e25'];
    const BW = 64, BHh = 32;
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) {
      const x = c * BW + (r % 2 ? BW / 2 : 0), y = r * BHh;
      g2.fillStyle = tones[Math.floor(rnd() * tones.length)];
      g2.fillRect(x + 2, y + 2, BW - 4, BHh - 4);
      g2.fillStyle = 'rgba(0,0,0,' + (rnd() * 0.08).toFixed(3) + ')'; g2.fillRect(x + 2, y + BHh - 8, BW - 4, 6);
    }
    const tex = new THREE.CanvasTexture(bc);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geos = L.brick.map(g => g.index ? g.toNonIndexed() : g);
    for (const g of geos) {
      const p = g.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 1.6; uv[i * 2 + 1] = p.getZ(i) / 1.6; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    const bm = fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const mesh = kit.merge(geos, bm, { shadow: false }); mesh.castShadow = false; mesh.name = 'eq-brick';
    group.add(mesh);
  }
  let signMat = null;
  if (L.sign.pos.length) {
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    signMat = fogify(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.03, roughness: 0.5, metalness: 0 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.sign.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(L.sign.uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, signMat); m.castShadow = false; m.receiveShadow = true; m.name = 'eq-signs';
    group.add(m);
  }
  const update = signMat ? () => { const n = U.uNight ? U.uNight.value : 0; signMat.emissiveIntensity = 0.03 + 0.5 * n; } : undefined;
  return { object: group, update };
}
