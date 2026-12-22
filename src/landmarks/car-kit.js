// Parked cars for lots, kerbs and parking decks: stylised but shapely cars (lofted bodies with a tumblehome
// glasshouse, pillars, lamps, grille, plates, mirrors and wheels in dark arches) in two bodies, a sedan and an SUV. One
// InstancedMesh per body, so two draw calls however many cars. Each car gets a paint colour per instance; only the
// paintwork takes it (aPaint = 1): glass, tyres, trim and lamps keep their own colours.
// spots: [{ x, y, z, ang }], ang = heading of the car's long axis (like Math.atan2(dz, dx)).
// Returns { mesh, n } (mesh is a Group holding both bodies) or null when there are no spots.
import { fogify } from '../env.js';

const PAINT = ['#f2f2f0', '#1b1c1f', '#8d9196', '#c4c7cb', '#7a1d1d', '#1f3558', '#3c4a3a', '#d8d3c4', '#5a5f66', '#2d2f33', '#a33a1c', '#e8e6e0', '#4a3426', '#b9b2a0', '#26364a', '#6e2430'];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Round 15: the bodies are lofted now instead of a flat side profile pushed out sideways. A car is a run of cross
// sections from nose to tail (each a half section mirrored: sill, flank, shoulder, the crowned hood or deck), with the
// plan view rounded at the corners and a tumblehome glasshouse on top (windscreen, side glass, roof, rear glass, with
// body-coloured A and C pillars); the wheels stand out of dark arches, with tread, sidewall and a silver rim; lamps,
// grille, number plates and bumpers sit on the end faces. Normals are smoothed across the panels and kept sharp at
// the creases. About 450 triangles a car (330 for the light build the baked lots use), as before.
// x: along the car (+x the nose), y up, z across; ground at y = 0.
const BODIES = {
  sedan: {
    W: 1.8, r: 0.32, axle: [1.36, -1.32], tyreW: 0.21, clad: false,
    // stations: x, sill y, belt y (top of the flank), crown y (top centre of hood / deck), plan half-width fraction
    st: [[2.33, 0.3, 0.62, 0.66, 0.8], [2.27, 0.27, 0.7, 0.75, 0.93], [2.08, 0.24, 0.75, 0.81, 0.985], [1.0, 0.22, 0.85, 0.9, 1.0],
      [0.0, 0.22, 0.88, 0.92, 1.0], [-1.0, 0.22, 0.9, 0.95, 1.0], [-1.62, 0.23, 0.93, 0.97, 1.0], [-2.1, 0.25, 0.94, 0.98, 0.98],
      [-2.28, 0.29, 0.9, 0.94, 0.93], [-2.34, 0.35, 0.8, 0.84, 0.83]],
    // glasshouse: x, roof y (null: the glass meets the body here); base half-width and roof half-width fractions
    gh: [[1.02, null], [0.1, 1.42], [-0.92, 1.43], [-1.64, null]], gb: 0.93, gt: 0.74, cGlass: false,
    lamps: { hy: [0.5, 0.6], ty: [0.66, 0.76], plate: [0.42, 0.39], grille: [0.45, 0.55] },
  },
  suv: {
    W: 1.9, r: 0.37, axle: [1.42, -1.38], tyreW: 0.24, clad: true,
    st: [[2.36, 0.4, 0.74, 0.8, 0.84], [2.3, 0.34, 0.86, 0.92, 0.95], [2.1, 0.31, 0.92, 0.98, 0.99], [1.15, 0.3, 1.0, 1.05, 1.0],
      [0.0, 0.3, 1.02, 1.06, 1.0], [-1.2, 0.3, 1.04, 1.08, 1.0], [-2.08, 0.31, 1.05, 1.1, 0.99], [-2.3, 0.35, 1.02, 1.06, 0.95],
      [-2.37, 0.42, 0.95, 0.99, 0.88]],
    gh: [[1.18, null], [0.42, 1.72], [-1.98, 1.74], [-2.2, null]], gb: 0.93, gt: 0.8, cGlass: true, rails: true,
    lamps: { hy: [0.6, 0.7], ty: [0.8, 0.93], plate: [0.56, 0.5], grille: [0.46, 0.6] },
  },
};
const COL = { glass: '#0e151b', tyre: '#161616', wall: '#26272a', rim: '#9a9ea3', trim: '#202124', arch: '#0b0b0c',
  head: '#dfe4e6', headIn: '#fff4dc', tail: '#8e1015', plate: '#e9e7de', grille: '#141516', mirror: '#141516' };

export function carGeometry(THREE, kind = 'sedan', { light = false } = {}) {
  const B = BODIES[kind], H = B.W / 2;
  const P = [], N = [], C = [], A = [], G = [];   // positions, (face) normals, colours, paint flags, smoothing groups
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const WHITE = rgb('#ffffff');
  let grp = 0;
  // a triangle, turned to face `out` (a direction) when given
  const tri = (a, b, c, col, paint, g, out) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-10) return;
    nx /= l; ny /= l; nz /= l;
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); C.push(...col); A.push(paint); G.push(g); }
  };
  // a quad a-b-c-d turned to face `out` (a direction), in one colour
  const quad = (a, b, c, d, col, paint, g, out) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { tri(a, d, c, col, paint, g); tri(a, c, b, col, paint, g); }
    else { tri(a, b, c, col, paint, g); tri(a, c, d, col, paint, g); }
  };
  const paintC = (c) => (c === null ? [WHITE, 1] : [rgb(c), 0]);

  // ---- the lower body: a loft of half sections, each side
  const st = light ? B.st.filter((_, i) => i !== 2 && i !== B.st.length - 3) : B.st;
  const beltAt = (x) => { for (let i = 0; i + 1 < B.st.length; i++) { const a = B.st[i], b = B.st[i + 1]; if (x <= a[0] && x >= b[0]) { const t = (a[0] - x) / (a[0] - b[0]); return a[2] + (b[2] - a[2]) * t; } } return B.st[0][2]; };
  const sec = ([x, yb, ybelt, ytop, wf]) => {   // half section, outside in: sill, flank foot, flank top, shoulder, hood edge, centre
    const w = H * wf;
    const pts = [[x, yb, w * 0.9], [x, yb + 0.13, w], [x, ybelt - 0.09, w], [x, ybelt, w * 0.975], [x, ytop - 0.012, w * 0.66], [x, ytop, 0]];
    return light ? [pts[0], pts[1], pts[2], pts[3], pts[5]] : pts;
  };
  const bands = light ? 4 : 5;
  const bandCol = (b) => (b === 0 && B.clad ? COL.trim : null);
  const SM = [];   // smoothing group per band: the sill, flank and shoulder are one, the hood top another
  for (let b = 0; b < bands; b++) SM.push(b < 3 ? 1 : 2);
  for (const sd of [1, -1]) {
    for (let i = 0; i + 1 < st.length; i++) {
      const s0 = sec(st[i]), s1 = sec(st[i + 1]);
      for (let b = 0; b < bands; b++) {
        const m = (p) => [p[0], p[1], p[2] * sd];
        const [col, pa] = paintC(bandCol(b));
        quad(m(s0[b]), m(s1[b]), m(s1[b + 1]), m(s0[b + 1]), col, pa, SM[b] * 10 + (sd > 0 ? 0 : 5), [0, b >= 3 ? 1 : 0.2, sd]);
      }
    }
  }
  // the end faces: a fan over the nose and tail sections (both halves)
  for (const [S, dir] of [[st[0], 1], [st[st.length - 1], -1]]) {
    const h = sec(S), ring = [...h.map(p => [p[0], p[1], p[2]]), ...h.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])];
    const c = [S[0], (S[1] + S[3]) / 2, 0];
    for (let k = 0; k < ring.length; k++) tri(c, ring[k], ring[(k + 1) % ring.length], WHITE, 1, 40 + dir, [dir, 0, 0]);
  }

  // ---- the glasshouse: windscreen, side glass, roof, rear glass; pillars in body colour
  const gsec = (x, yr) => {
    const yb = beltAt(x) - 0.005, wb = H * B.gb;
    if (yr === null) return [[x, yb, wb], [x, yb + 0.01, wb * 0.9], [x, yb + 0.015, wb * 0.78], [x, yb + 0.02, 0]];
    const wt = H * B.gt; return [[x, yb, wb], [x, yr - 0.05, wt], [x, yr - 0.005, wt * 0.82], [x, yr, 0]];
  };
  const gh = B.gh.map(([x, yr]) => gsec(x, yr));
  for (const sd of [1, -1]) {
    const m = (p) => [p[0], p[1], p[2] * sd];
    for (let i = 0; i + 1 < gh.length; i++) {
      const front = i === 0, rear = i === gh.length - 2;
      for (let b = 0; b < 3; b++) {
        // band 0 the side (glass, but the sedan's C pillar is body), 1 the roof edge (the A and C pillars at the ends), 2 the roof
        let col = COL.glass;
        if (b === 0 && rear && !B.cGlass) col = null;
        if (b === 1) col = null;
        if (b === 2) col = front || rear ? COL.glass : null;
        const [cc, pa] = paintC(col);
        quad(m(gh[i][b]), m(gh[i + 1][b]), m(gh[i + 1][b + 1]), m(gh[i][b + 1]), cc, pa, 60 + i * 3 + b + (sd > 0 ? 0 : 30), [front ? 1 : rear ? -1 : 0, 0.6, sd * 0.8]);
      }
    }
    // the B pillar (and the SUV's D pillar) standing just proud of the side glass
    const pil = (x, w, col) => {
      const yb = beltAt(x), r0 = gh[1][1][1], z0 = H * B.gb + 0.006, z1 = H * B.gt + 0.006;
      const [cc, pa] = paintC(col);
      quad(m([x - w, yb, z0]), m([x + w, yb, z0]), m([x + w, r0, z1]), m([x - w, r0, z1]), cc, pa, 0, [0, 0, sd]);
    };
    const xb = B.gh[1][0] + (B.gh[2][0] - B.gh[1][0]) * (kind === 'suv' ? 0.4 : 0.48);
    pil(xb, 0.05, COL.trim);
    if (kind === 'suv') pil(B.gh[1][0] + (B.gh[2][0] - B.gh[1][0]) * 0.82, 0.07, null);
    // roof rails
    if (B.rails && !light) { const y = B.gh[1][1] + 0.005, z = H * B.gt * 0.8; const [cc, pa] = paintC(COL.trim); quad(m([B.gh[1][0] - 0.1, y, z]), m([B.gh[2][0] + 0.1, y, z]), m([B.gh[2][0] + 0.1, y + 0.05, z]), m([B.gh[1][0] - 0.1, y + 0.05, z]), cc, pa, 0, [0, 0, sd]); }
    // mirror: a wedge that grows out of the door's shoulder at the foot of the A pillar
    { const x = B.gh[0][0] - 0.18, y = beltAt(x), z0 = H * B.gb - 0.02, z1 = H + 0.16;
      const [cc, pa] = paintC(null), f = [[x, y - 0.012, z0], [x, y + 0.05, z1], [x - 0.02, y + 0.15, z1 - 0.02], [x - 0.02, y + 0.16, z0]], k = f.map(p => [x - 0.1, p[1], p[2]]);
      quad(m(f[0]), m(f[1]), m(f[2]), m(f[3]), cc, pa, 0, [1, 0, 0]);
      quad(m(k[0]), m(k[1]), m(k[2]), m(k[3]), rgb(COL.mirror), 0, 0, [-1, 0, 0]);
      quad(m(f[3]), m(f[2]), m(k[2]), m(k[3]), cc, pa, 0, [0, 1, 0]);
      quad(m(f[0]), m(f[1]), m(k[1]), m(k[0]), rgb(COL.trim), 0, 0, [0, -1, 0]);
      if (!light) quad(m(f[1]), m(k[1]), m(k[2]), m(f[2]), cc, pa, 0, [0, 0, sd]); }
  }

  // ---- the end faces' details: lamps, grille, plates, bumper strips (flat plates a few mm proud)
  const L = B.lamps, xn = st[0][0] + 0.006, xt = st[st.length - 1][0] - 0.006, wn = H * st[0][4], wt = H * st[st.length - 1][4];
  const plate = (x, y0, y1, z0, z1, col, dir) => quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], rgb(col), 0, 0, [dir, 0, 0]);
  for (const sd of [1, -1]) {
    plate(xn, L.hy[0], L.hy[1], sd * wn * 0.5, sd * wn * 0.93, COL.head, 1);
    if (!light) plate(xn + 0.003, L.hy[0] + 0.025, L.hy[1] - 0.025, sd * wn * 0.58, sd * wn * 0.72, COL.headIn, 1);
    plate(xt, L.ty[0], L.ty[1], sd * wt * 0.45, sd * wt * 0.95, COL.tail, -1);
  }
  plate(xn, L.grille[0], L.grille[1], -wn * 0.42, wn * 0.42, COL.grille, 1);
  plate(xt + 0.002, L.plate[0], L.plate[0] + 0.12, -0.26, 0.26, COL.plate, -1);
  if (!light) plate(xn + 0.002, L.plate[1] - 0.06, L.plate[1] + 0.06, -0.26, 0.26, COL.plate, 1);
  plate(xn, st[0][1], st[0][1] + 0.09, -wn * 0.9, wn * 0.9, COL.trim, 1);
  plate(xt, st[st.length - 1][1], st[st.length - 1][1] + 0.09, -wt * 0.9, wt * 0.9, COL.trim, -1);

  // ---- wheels: a dark arch on the flank, the tyre standing just out of it, sidewall and rim
  const seg = light ? 8 : 10;
  for (const ax of B.axle) for (const sd of [1, -1]) {
    const r = B.r, ra = r + 0.075, zF = H + 0.012, zo = H + 0.024, zi = zo - B.tyreW;   // the arch 12 mm off the flank: at 4 mm the two fought across a lot
    const ring = (rad, k) => { const a = (k / seg) * Math.PI * 2; return [ax + Math.cos(a) * rad, r + Math.sin(a) * rad]; };
    // the arch: a half disc above the axle line, flat on the flank
    const na = light ? 4 : 5;
    for (let k = 0; k < na; k++) { const a0 = Math.PI * k / na, a1 = Math.PI * (k + 1) / na;
      tri([ax, r, zF * sd], [ax + Math.cos(a0) * ra, r + Math.sin(a0) * ra, zF * sd], [ax + Math.cos(a1) * ra, r + Math.sin(a1) * ra, zF * sd], rgb(COL.arch), 0, 0, [0, 0, sd]); }
    // tread (open band)
    for (let k = 0; k < seg; k++) { const p0 = ring(r, k), p1 = ring(r, k + 1);
      quad([p0[0], p0[1], zi * sd], [p1[0], p1[1], zi * sd], [p1[0], p1[1], zo * sd], [p0[0], p0[1], zo * sd], rgb(COL.tyre), 0, 7, [Math.cos((k + 0.5) / seg * Math.PI * 2), Math.sin((k + 0.5) / seg * Math.PI * 2), 0]); }
    // sidewall (a disc) and the rim, a shallow dome just proud of it
    for (let k = 0; k < seg; k++) { const p0 = ring(r, k), p1 = ring(r, k + 1); tri([ax, r, zo * sd], [p0[0], p0[1], zo * sd], [p1[0], p1[1], zo * sd], rgb(COL.wall), 0, 0, [0, 0, sd]); }
    const rs = light ? 6 : 8;
    for (let k = 0; k < rs; k++) { const a0 = k / rs * Math.PI * 2, a1 = (k + 1) / rs * Math.PI * 2, rr = r * 0.64;
      const c = [ax, r, (zo + 0.014) * sd], p0 = [ax + Math.cos(a0) * rr, r + Math.sin(a0) * rr, (zo + 0.004) * sd], p1 = [ax + Math.cos(a1) * rr, r + Math.sin(a1) * rr, (zo + 0.004) * sd];
      tri(c, p0, p1, rgb(COL.rim), 0, 0, [0, 0, sd]); }
  }

  // ---- normals: smooth within a group where the faces agree to within ~38 degrees, sharp across creases
  const nV = P.length / 3, key = (i) => G[i] + ':' + Math.round(P[i * 3] * 500) + ',' + Math.round(P[i * 3 + 1] * 500) + ',' + Math.round(P[i * 3 + 2] * 500);
  const acc = new Map();
  for (let i = 0; i < nV; i++) { if (!G[i]) continue; const k = key(i); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += N[i * 3]; a[1] += N[i * 3 + 1]; a[2] += N[i * 3 + 2]; }
  const NO = new Float32Array(N);
  for (let i = 0; i < nV; i++) {
    if (!G[i]) continue;
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1, d = (a[0] * N[i * 3] + a[1] * N[i * 3 + 1] + a[2] * N[i * 3 + 2]) / l;
    if (d > 0.79) { NO[i * 3] = a[0] / l; NO[i * 3 + 1] = a[1] / l; NO[i * 3 + 2] = a[2] / l; }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(NO, 3));
  out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
  out.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(A), 1));
  out.computeBoundingSphere();
  return out;
}

let MAT = null;
function carMaterial(THREE) {
  if (MAT) return MAT;
  MAT = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.38, metalness: 0.3 }), (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPaint;')
      .replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.0), instanceColor.xyz, aPaint);');
  });
  return MAT;
}

// What stands parked so far: x, y, z, the way it points (x, z) and its length to a usual one's, for the shade under it
// (contact.js) and tools/feet-check.mjs. The cars of the lots, whose colliders then need none; and the bicycles and
// scooters that street modules draw themselves (bike-racks.js, which has nearly all of them, keeps its own).
export const PARKED = { cars: [], bikes: [] };
export const parkedAt = (kit, s, id) => { PARKED.cars.push(s.x, s.y || 0, s.z, Math.cos(s.ang), Math.sin(s.ang), 1); if (id !== undefined) kit.bare(id); };
export const parkedBike = (x, y, z, ang, size = 1) => { PARKED.bikes.push(x, y, z, Math.cos(ang), Math.sin(ang), size); };

const LOT = 0.02;   // the map's lots lie this high (ground.js)

export function parkedCars(kit, spots, { seed = 7, collide = true } = {}) {
  const { THREE } = kit;
  if (!spots.length) return null;
  const r = rng(seed);
  const pick = spots.map(() => (r() < 0.36 ? 'suv' : 'sedan'));
  const group = new THREE.Group(); group.name = 'parked-cars';
  const mat = carMaterial(THREE);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), C = new THREE.Color();
  for (const kind of ['sedan', 'suv']) {
    const ids = []; pick.forEach((k, i) => { if (k === kind) ids.push(i); });
    if (!ids.length) continue;
    const mesh = new THREE.InstancedMesh(carGeometry(THREE, kind), mat, ids.length);
    ids.forEach((i, k) => {
      const s = spots[i];
      const flip = r() < 0.5 ? Math.PI : 0;                  // nose in or nose out
      Q.setFromAxisAngle(Y, -s.ang + flip + (r() - 0.5) * 0.05);
      const sc = 0.95 + r() * 0.08;
      S.set(sc, 0.97 + r() * 0.06, 0.97 + r() * 0.05);
      if (!s.y || Math.abs(s.y) <= 0.03) s.y = kit.standing(s.x, s.z, LOT); P.set(s.x, s.y, s.z);
      M.compose(P, Q, S); mesh.setMatrixAt(k, M);
      mesh.setColorAt(k, C.set(PAINT[Math.floor(r() * PAINT.length)]));
      parkedAt(kit, s, collide ? kit.collideBox(s.x, s.z, 4.6 * sc, 1.9, s.ang, (s.y || 0) + 1.5) : undefined);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.name = 'parked-cars-' + kind;
    group.add(mesh);
  }
  return { mesh: group, n: spots.length };
}
