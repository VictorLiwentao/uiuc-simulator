// Small historic structures, fountains and memorials around the Main Quad and the Illini Union, modelled from
// reference photos (University Archives, Wikimedia Commons, Street View, the Historical Marker Database, F&S):
//  - Halfway House (OSM w1316493156), the old waiting station of the Urbana & Champaign street railway, re-erected
//    on Mathews Avenue in 1964 and again after the Natural History Building renovation: a low hipped roof of grey
//    standing-seam metal on a deep boxed cornice; an open frieze with the cast word UNIVERSITY on the long sides and
//    spindles all round; slender cast-iron columns in clusters of three at each corner (on square stone plates) with
//    bell capitals and scroll brackets, all painted a warm off-white; two slatted park benches inside; grey pavers in
//    a shallow D toward the street, a shrub bed behind.
//  - Diana Fountain (Carl Milles, 1930; from Chicago's Michigan Square Building, given 1971 by the Class of 1921 and
//    Time Inc.) in the court west of the Illini Union: a cream limestone basin on a broad round step, a stone drum in
//    the water carrying a flaring green-patinated bronze vase with hunters and boars in relief, water spilling over
//    its rim, a small cup and a sheaf of bronze leaves on which the slim Diana stands, one arm flung out, the other
//    raised with a long arrow; four little marble groups (a reclining woman on sheaves, two children on a shell...)
//    sitting in the basin. Bluestone flags all round, a ring of curved limestone benches backed by clipped box hedges,
//    lavender beds by the walk from Wright Street.
//  - The fountain in the garden in front of Harker Hall (OSM w1519150145): a round limestone basin with a tazza and
//    a low jet, in a paved ring off the garden walk, with planting (from aerial imagery: no ground photo found).
//  - The Class of 1900 Senior Bench, west of the Illini Union: a long grey stone bench with a solid back, its ends
//    carved as winged griffins on clawed feet, on a low plinth (it replaces the generic park bench at that spot).
//  - John Milton Gregory's grave (first regent, d. 1898; marker 1914): a low granite boulder with a verdigris bronze
//    tablet laid on its sloping face, in a mulched bed under small trees; and a small memorial plaque for Michael
//    Andrechak nearby (no photo found: a standard small bronze plaque on a low granite block).
//  - The "Illini Supersweet Corn" historical marker by Davenport Hall: a University of Illinois cast marker, black
//    field with a raised gold border and lettering, a crest with the block I, on a single dark post.
//  - "Mimos" (DeWitt Godfrey, 2026) outside Everitt Laboratory: a sphere of weathering-steel bands, short slices of
//    tube bolted rim to rim in a Voronoi pattern (radiolaria), smaller cells inside, in a gravel bed with edging.
// The Eternal Flame (Class of 1912) is built by acts/features.js buildFlame(). Not modelled (could not identify from
// any photo): the two untagged memorials in the garden behind Engineering Hall and the sculpture by its west lawn.
// Four meshes: stone / paving / planting (vertex colours), painted iron, wood and weathering steel (vertex colours),
// bronze and cast metal (vertex colours), water.
import { waterMaterial } from '../ground.js';

export const meta = { name: 'Main Quad details', osm: [] };

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;
  const L = { stone: [], paint: [], metal: [], water: [] };
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // ---------------------------------------------------------------- geometry helpers
  const col = (g, hex) => kit.tint(g, hex);
  const ell = (rx, ry, rz, x, y, z, ws = 10, hs = 7) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  const limb = (a, b, ra, rb, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const ball = (p, r, ws = 8, hs = 6) => ell(r, r, r, p.x, p.y, p.z, ws, hs);
  const pod = (a, b, rw, rd, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)).scale(rw, len / 2, rd);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // a box between two points (its width w across, depth d along `up`)
  const beam = (a, b, w, d, up = V(0, 1, 0)) => {
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
    let side = new THREE.Vector3().crossVectors(up, dir); if (side.lengthSq() < 1e-6) side = new THREE.Vector3().crossVectors(V(1, 0, 0), dir);
    side.normalize(); const u2 = new THREE.Vector3().crossVectors(dir, side).normalize();
    const g = new THREE.BoxGeometry(len, d, w);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(dir, u2, side).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    return g;
  };
  // lathe around +y from a [[r, y]] profile
  const lathe = (prof, seg = 16, smooth = 1) => {
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    if (smooth > 1) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    return new THREE.LatheGeometry(pts, seg);
  };
  // flat ring (annulus) from y0 to y1
  const annulus = (r0, r1, y0, y1, n = 40, a0 = 0, a1 = TAU) => {
    const o = [], h = [], full = a1 - a0 >= TAU - 1e-6;
    if (full) {
      for (let i = 0; i < n; i++) { const a = -i / n * TAU; o.push([Math.cos(a) * r1, Math.sin(a) * r1]); h.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
      return kit.extrude(o, y0, y1, [h.slice().reverse()]);
    }
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; o.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    let A = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; A += p[0] * q[1] - q[0] * p[1]; }
    return kit.extrude(A > 0 ? o : o.reverse(), y0, y1);
  };
  const disc = (r, y0, y1, n = 32) => new THREE.CylinderGeometry(r, r, y1 - y0, n, 1).translate(0, (y0 + y1) / 2, 0);
  const TR = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const RX = (a) => new THREE.Matrix4().makeRotationX(a), RY = (a) => new THREE.Matrix4().makeRotationY(a), RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  const apply = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m);
  const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  // a leafy shrub (kit.shrub: instanced leaf cards, as the trees) at local (x, y, z) of placement matrix m
  const bush = (m, x, y, z, h, w, tint = null) => { const p = at(m, x, y, z); kit.shrub(p.x, p.y, p.z, h, w, tint); };
  // small loose triangles with per-vertex colours -> one geometry (flat normals)
  const triGeo = (pos, cl) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return g;
  };
  // flower heads dotted over the crown of a bush standing at local (x, y, z), h tall and w across: n small flattened
  // octahedra (about s across) in the given colours, mostly on its upper half
  const blooms = (x, y, z, h, w, n, cols, s = 0.04, cover = 0.8) => {
    const pos = [], cl = [], C = cols.map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, ce = 1 - rnd() * cover, se = Math.sqrt(1 - ce * ce), k = 0.9 + rnd() * 0.16;
      const cx = x + Math.cos(a) * se * w * 0.5 * k, cy = y + h * (0.47 + 0.6 * ce * k), cz = z + Math.sin(a) * se * w * 0.5 * k;
      const r = s * (0.7 + rnd() * 0.5), b = rnd() * TAU, c = C[Math.floor(rnd() * C.length)], f = 0.88 + rnd() * 0.2;
      const T = [cx, cy + r * 0.45, cz], D = [cx, cy - r * 0.35, cz], E = [0, 1, 2, 3].map(j => [cx + Math.cos(b + j * 1.571) * r, cy, cz + Math.sin(b + j * 1.571) * r]);
      for (let j = 0; j < 4; j++) {
        const A = E[j], B = E[(j + 1) % 4];
        pos.push(...T, ...B, ...A, ...D, ...A, ...B);
        for (let q = 0; q < 6; q++) { const g = q === 0 ? 1.08 : q === 3 ? 0.8 : 1; cl.push(c.r * f * g, c.g * f * g, c.b * f * g); }
      }
    }
    return triGeo(pos, cl);
  };
  // flower spikes (lavender, salvia) rising out of a low bush at local (x, y, z): each a slim three-sided spindle,
  // a stem-coloured point down in the foliage swelling into the flower head and tapering to its tip
  const spikes = (x, y, z, h, w, n, stem, flower, tip) => {
    const pos = [], cl = [], S = new THREE.Color(stem), F = new THREE.Color(flower), Tc = new THREE.Color(tip);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r0 = Math.sqrt(rnd()) * w * 0.3, lean = 0.15 + r0 / w * 0.9;
      const b = [x + Math.cos(a) * r0, y + h * 0.45, z + Math.sin(a) * r0], L = h * (0.75 + rnd() * 0.4);
      const d = [Math.cos(a) * lean, 1, Math.sin(a) * lean], dl = Math.hypot(...d); d[0] /= dl; d[1] /= dl; d[2] /= dl;
      const t = b.map((v, j) => v + d[j] * L), m = b.map((v, j) => v + d[j] * L * 0.62), r = 0.014 + rnd() * 0.006, q = rnd() * TAU;
      const ring = [0, 1, 2].map(j => [m[0] + Math.cos(q + j * 2.094) * r, m[1], m[2] + Math.sin(q + j * 2.094) * r]);
      const f = 0.85 + rnd() * 0.3;
      for (let j = 0; j < 3; j++) {
        const A = ring[j], Bq = ring[(j + 1) % 3];
        pos.push(...b, ...A, ...Bq); cl.push(S.r, S.g, S.b, F.r * f, F.g * f, F.b * f, F.r * f, F.g * f, F.b * f);
        pos.push(...Bq, ...A, ...t); cl.push(F.r * f, F.g * f, F.b * f, F.r * f, F.g * f, F.b * f, Tc.r, Tc.g, Tc.b);
      }
    }
    return triGeo(pos, cl);
  };
  // strokes of a simple capital font, as thin bars on a face (o: centre of the word's baseline; r along the word,
  // n out of the face), letter height h, stroke width sw, relief depth dp
  const FONT = (() => {
    const arc = (cx, cy, rx, ry, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; };
    const P = [[0, 0], [0, 1], [0.36, 1], [0.52, 0.92], [0.57, 0.75], [0.52, 0.58], [0.36, 0.5], [0, 0.5]];
    return {
      U: { w: 0.58, s: [[[0, 1], [0, 0.25], ...arc(0.29, 0.27, 0.29, 0.27, Math.PI, TAU, 6).slice(1, -1), [0.58, 0.25], [0.58, 1]]] },
      N: { w: 0.6, s: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]] },
      I: { w: 0, s: [[[0, 0], [0, 1]]] },
      V: { w: 0.62, s: [[[0, 1], [0.31, 0], [0.62, 1]]] },
      E: { w: 0.5, s: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.51], [0.4, 0.51]]] },
      R: { w: 0.58, s: [P, [[0.3, 0.5], [0.58, 0]]] },
      S: { w: 0.56, s: [[[0.55, 0.84], [0.45, 0.96], [0.28, 1], [0.11, 0.95], [0.03, 0.8], [0.09, 0.63], [0.3, 0.53], [0.49, 0.43], [0.57, 0.26], [0.51, 0.07], [0.31, 0], [0.12, 0.04], [0.01, 0.17]]] },
      T: { w: 0.6, s: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]] },
      Y: { w: 0.62, s: [[[0, 1], [0.31, 0.5], [0.62, 1]], [[0.31, 0.5], [0.31, 0]]] },
      1: { w: 0.3, s: [[[0, 0.8], [0.25, 1], [0.25, 0]]] },
      9: { w: 0.56, s: [[[0.55, 0.62], [0.4, 0.48], [0.18, 0.49], [0.03, 0.66], [0.07, 0.9], [0.28, 1], [0.48, 0.93], [0.56, 0.72], [0.54, 0.36], [0.44, 0.1], [0.25, 0], [0.07, 0.07]]] },
      0: { w: 0.56, s: [arc(0.28, 0.5, 0.28, 0.5, 0, TAU, 14)] },
    };
  })();
  const word = (str, o, r, n, h, sw, dp) => {
    const up = new THREE.Vector3().crossVectors(n, r).normalize(), gap = h * 0.3, out = [];
    const total = [...str].reduce((s, ch) => s + FONT[ch].w * h + gap, -gap);
    let u0 = -total / 2;
    const p3 = (u, v) => o.clone().addScaledVector(r, u).addScaledVector(up, v).addScaledVector(n, dp / 2);
    for (const ch of str) {
      const f = FONT[ch];
      for (const s of f.s) for (let i = 0; i < s.length - 1; i++) {
        const a = p3(u0 + s[i][0] * h, s[i][1] * h), b = p3(u0 + s[i + 1][0] * h, s[i + 1][1] * h);
        const d = b.clone().sub(a).setLength(sw * 0.45); a.sub(d); b.add(d);
        out.push(beam(a, b, sw, dp, n));
      }
      u0 += f.w * h + gap;
    }
    return out;
  };
  // a slatted park bench (local: +z is the front, seat centred on x = 0), length len
  const parkBench = (len, wood = '#7b5434', iron = '#25272a') => {
    const W = [], I = [];
    for (let i = 0; i < 4; i++) W.push(col(kit.box(len, 0.035, 0.1, 0, 0.42, 0.17 - i * 0.12), wood));
    for (let i = 0; i < 3; i++) W.push(col(kit.box(len, 0.09, 0.03, 0, 0.55 + i * 0.12, -0.28 - i * 0.02), wood));
    for (const x of [-len / 2 + 0.18, len / 2 - 0.18]) {
      I.push(col(kit.box(0.05, 0.42, 0.05, x, 0, 0.17), iron), col(kit.box(0.05, 0.42, 0.05, x, 0, -0.24), iron));
      I.push(col(beam(V(x, 0.42, -0.25), V(x, 0.9, -0.33), 0.05, 0.05), iron));
      I.push(col(kit.box(0.05, 0.04, 0.5, x, 0.38, -0.04), iron));
      I.push(col(beam(V(x, 0.62, -0.27), V(x, 0.64, 0.2), 0.05, 0.04), iron), col(kit.box(0.05, 0.2, 0.04, x, 0.44, 0.2), iron));
    }
    return { W, I };
  };

  // =====================================================================================================
  // 1. Halfway House, Mathews Avenue between Noyes Lab and the Natural History Building
  // =====================================================================================================
  {
    const HX = 122.05, HZ = -175.15, HR = 0.03;            // centre of the OSM outline; it is turned ~1.7 deg
    const M = TR(HX, 0, HZ, HR);
    const W = 4.7, D = 5.8;                                 // roof outline (east-west, north-south)
    const PAINT = '#d9d1bc', PAINT2 = '#cfc6af', IRON = '#463c32', ROOF = '#7f8588', PLATE = '#b6b0a5';
    const P = [], S = [], Mt = [];
    const cu = W / 2 - 0.62, cv = D / 2 - 0.62;             // outer column of each corner cluster
    const Y0 = 0.2, YC = 2.92, YB = 3.0, YF0 = 3.12, YF1 = 3.52, YT = 3.68, YE = 3.94, YR = 4.5;
    const colProf = [[0.1, 0], [0.1, 0.05], [0.075, 0.08], [0.062, 0.2], [0.056, 1.6], [0.052, YC - Y0 - 0.32], [0.06, YC - Y0 - 0.26],
      [0.055, YC - Y0 - 0.2], [0.075, YC - Y0 - 0.1], [0.12, YC - Y0 - 0.02], [0.12, YC - Y0]];
    const colGeo = lathe(colProf, 7);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const x0 = su * cu, z0 = sv * cv;
      // square stone plate under the cluster
      S.push(col(kit.box(0.78, Y0 + 0.02, 0.78, x0 - su * 0.14, -0.02, z0 - sv * 0.14), PLATE));
      // three columns in an L: the corner and one in from it along each face
      for (const [du, dv] of [[0, 0], [-su * 0.3, 0], [0, -sv * 0.3]]) {
        P.push(col(colGeo.clone().translate(x0 + du, Y0, z0 + dv), PAINT));
        P.push(col(kit.box(0.25, 0.07, 0.25, x0 + du, YC, z0 + dv), PAINT));
      }
      // scroll brackets from the outer columns to the beam, along both faces
      for (const [ax, az, bx, bz] of [[x0, z0 - sv * 0.3, x0, z0 - sv * 0.95], [x0 - su * 0.3, z0, x0 - su * 0.95, z0], [x0, z0, x0 + su * 0.42, z0], [x0, z0, x0, z0 + sv * 0.42]]) {
        const n = 4, pts = [];
        for (let k = 0; k <= n; k++) { const t = k / n, a = t * Math.PI / 2; pts.push(V(ax + (bx - ax) * Math.sin(a), YC - 0.42 + 0.42 * (1 - Math.cos(a)) * 1.0 + 0.02, az + (bz - az) * Math.sin(a))); }
        for (let k = 0; k < n; k++) P.push(col(beam(pts[k], pts[k + 1], 0.04, 0.04), PAINT));
      }
    }
    collideCluster: for (const su of [-1, 1]) for (const sv of [-1, 1]) { const p = at(M, su * (cu - 0.1), 0, sv * (cv - 0.1)); kit.collideBox(p.x, p.z, 0.55, 0.55, -HR, 3.0); }
    // entablature: lower beam, open frieze, upper beam, on all four sides between the clusters
    const faces = [[W, 'z', -1], [W, 'z', 1], [D, 'x', -1], [D, 'x', 1]];
    for (const [len, ax, s] of faces) {
      const along = (t, y, out) => ax === 'z' ? V(t, y, s * (cv + out)) : V(s * (cu + out), y, t);
      const span = (ax === 'z' ? cu : cv) + 0.22;
      for (const [y0, y1, dd] of [[YB, YF0, 0.16], [YF1, YT, 0.18]]) {
        P.push(col(beam(along(-span, (y0 + y1) / 2, 0), along(span, (y0 + y1) / 2, 0), dd, y1 - y0, ax === 'z' ? V(0, 0, s) : V(s, 0, 0)), PAINT2));
      }
      const nrm = ax === 'z' ? V(0, 0, s) : V(s, 0, 0), rr = ax === 'z' ? V(s, 0, 0) : V(0, 0, -s);   // reads left to right from outside
      if (ax === 'x') {
        // the long sides: the cast word in the middle of the frieze, spindles either side
        const o = along(0, YF0 + 0.05, 0.0);
        P.push(...word('UNIVERSITY', o, rr, nrm, 0.3, 0.05, 0.05).map(g => col(g, PAINT)));
        for (let t = -span + 0.12; t <= span - 0.1; t += 0.13) if (Math.abs(t) > 1.42) P.push(col(kit.box(0.03, YF1 - YF0, 0.03, along(t, 0, 0).x, YF0, along(t, 0, 0).z), PAINT));
      } else {
        for (let t = -span + 0.12; t <= span - 0.1; t += 0.13) P.push(col(kit.box(0.03, YF1 - YF0, 0.03, along(t, 0, 0).x, YF0, along(t, 0, 0).z), PAINT));
      }
      P.push(col(beam(along(-span, YF0 + 0.2, 0), along(span, YF0 + 0.2, 0), 0.03, 0.03), PAINT));    // rail through the spindles
    }
    // boxed cornice: soffit, deep fascia with a crown, then the low hipped roof in grey standing-seam metal
    P.push(col(kit.box(W, 0.04, D, 0, YT - 0.02, 0), PAINT2));
    for (const [w, d, x, z] of [[W + 0.06, 0.06, 0, -D / 2], [W + 0.06, 0.06, 0, D / 2], [0.06, D + 0.06, -W / 2, 0], [0.06, D + 0.06, W / 2, 0]]) {
      P.push(col(kit.box(w, YE - YT, d, x, YT, z), PAINT));
      P.push(col(kit.box(w + (d < 0.1 ? 0.0 : 0.08), 0.05, d + (d < 0.1 ? 0.08 : 0), x, YE - 0.06, z), PAINT2));
    }
    {
      const e = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(([x, z]) => V(x, YE, z));
      const r0 = V(0, YR, -(D - W) / 2), r1 = V(0, YR, (D - W) / 2);
      const pos = [], push = (...ps) => { for (const p of ps) pos.push(p.x, p.y, p.z); };
      push(e[1], e[2], r1, e[1], r1, r0);        // east
      push(e[3], e[0], r0, e[3], r0, r1);        // west
      push(e[0], e[1], r0);                      // north
      push(e[2], e[3], r1);                      // south
      push(e[0], e[3], e[2], e[0], e[2], e[1]);  // underside (hidden by the soffit, keeps shadows solid)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      // fix winding: make sure faces point outward/up (flip any whose normal disagrees)
      const p = g.attributes.position, nn = g.attributes.normal;
      for (let i = 0; i < p.count; i += 3) {
        const c = V((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3);
        const want = i >= 30 ? V(0, -1, 0) : V(c.x, (YR - YE) * 2, c.z);
        const n = V(nn.getX(i), nn.getY(i), nn.getZ(i));
        if (n.dot(want) < 0) { const tx = p.getX(i + 1), ty = p.getY(i + 1), tz = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, tx, ty, tz); }
      }
      g.computeVertexNormals();
      P.push(col(g, ROOF));
      // standing seams
      const k = (YR - YE) / (W / 2);
      for (let z = -D / 2 + 0.3; z < D / 2 - 0.1; z += 0.42) for (const s of [-1, 1]) {
        const se = Math.min(W / 2, D / 2 - Math.abs(z)) - 0.02; if (se < 0.15) continue;
        P.push(col(beam(V(s * W / 2, YE + 0.015, z), V(s * (W / 2 - se), YE + se * k + 0.015, z), 0.022, 0.024), '#8d9396'));
      }
      for (let x = -W / 2 + 0.3; x < W / 2 - 0.1; x += 0.42) for (const s of [-1, 1]) {
        const se = W / 2 - Math.abs(x) - 0.02; if (se < 0.15) continue;
        P.push(col(beam(V(x, YE + 0.015, s * D / 2), V(x, YE + se * k + 0.015, s * (D / 2 - se)), 0.022, 0.024), '#8d9396'));
      }
      P.push(col(beam(r0.clone().setY(YR + 0.02), r1.clone().setY(YR + 0.02), 0.08, 0.05), '#8d9396'));
      for (const [a, b] of [[e[0], r0], [e[1], r0], [e[2], r1], [e[3], r1]]) P.push(col(beam(a.clone().setY(YE + 0.02), b.clone().setY(YR + 0.02), 0.07, 0.05), '#8d9396'));
    }
    // two slatted benches side by side along the back (west) side, facing the street
    for (const s of [-1, 1]) {
      const b = parkBench(1.8);
      const m = mul(new THREE.Matrix4().makeTranslation(-0.75, 0.05, s * 0.95), RY(Math.PI / 2));
      P.push(...apply([...b.W, ...b.I], m));
      const c = at(M, -0.8, 0, s * 0.95); kit.collideBox(c.x, c.z, 0.6, 1.8, -HR, 0.9);
    }
    // grey paver floor: a shallow D toward the street (flat side along the shrub bed), with a kerb
    {
      const cx = -4.15, R = 7.6, pts = [];
      for (let k = 0; k <= 24; k++) { const a = -1.0 + 2.0 * k / 24; pts.push([cx + Math.cos(a) * R, Math.sin(a) * R]); }
      const zN = pts[0][1], zS = pts[24][1];
      const ring = [[-3.0, zS], ...pts.slice().reverse(), [-3.0, zN]];
      const fl = kit.extrude(ring.map(([x, z]) => [x, z]), 0, 0.06);
      S.push(col(fl, '#8b8a87'));
      for (let k = 0; k < 24; k++) S.push(col(beam(V(cx + Math.cos(-1 + 2 * k / 24) * (R + 0.08), 0.035, Math.sin(-1 + 2 * k / 24) * (R + 0.08)), V(cx + Math.cos(-1 + 2 * (k + 1) / 24) * (R + 0.08), 0.035, Math.sin(-1 + 2 * (k + 1) / 24) * (R + 0.08)), 0.16, 0.07), '#a9a59d'));
      // the shrub bed behind (west): mulch and big rounded shrubs, small trees
      S.push(col(kit.box(4.6, 0.07, Math.abs(zS - zN) + 1.0, -5.4, 0, 0), '#4a3527'));
      S.push(col(kit.box(0.12, 0.12, Math.abs(zS - zN) + 1.0, -3.05, 0, 0), '#a9a59d'));
      for (let z = zN; z <= zS; z += 1.35) {
        const g = 0.85 + rnd() * 0.45, x = -4.2 + (rnd() - 0.5) * 0.5, zz = z + (rnd() - 0.5) * 0.4, h = 1.2 * g, w = 1.45 * g;
        const white = rnd() < 0.4;                        // some are white-flowering (hydrangea), the rest plain green
        bush(M, x, 0.06, zz, h, w, white ? [1.04, 1.06, 0.92] : null);
        if (white) S.push(blooms(x, 0.06, zz, h, w, 22, ['#ece9dc', '#e2e0cf', '#f3f1e8'], 0.085, 0.7));
        if (rnd() < 0.5) bush(M, -6.3 + (rnd() - 0.5) * 0.5, 0.06, z + 0.6, 1.1 * g, 1.3 * g, [0.86, 0.93, 0.86]);
      }
      for (const z of [zN + 2.2, zS - 2.0]) { const p = at(M, -6.4, 0, z); kit.tree(p.x, 0, p.z, 5.5, 'orn'); }
    }
    L.paint.push(...apply(P, M)); L.stone.push(...apply(S, M)); L.metal.push(...apply(Mt, M));
  }

  // =====================================================================================================
  // 2. Diana Fountain, in the court west of the Illini Union (OSM w643252897)
  // =====================================================================================================
  {
    const CX = -43.0, CZ = -223.3;
    const M = TR(CX, 0, CZ);                                  // angles below: 0 = east (the Union), pi = west (Wright Street)
    const S = [], Br = [], Wt = [], Pn = [];
    const CREAM = '#d2c4a0', CREAM2 = '#c6b892', MARBLE = '#dccda5';
    // bluestone flags in rings round the basin, with darker joints, and a low kerb at the edge of the circle
    S.push(col(disc(5.3, 0, 0.055, 40), '#5f6266'));
    {
      // the flags: each band of the circle one ring mesh with a shade per stone (two triangles a flag)
      const shades = ['#8e9296', '#9a9c9c', '#868a8f', '#a3a29d', '#8b8d8c', '#94989d'].map(h => new THREE.Color(h));
      for (const [r0, r1, n] of [[2.45, 3.15, 14], [3.15, 3.9, 18], [3.9, 4.6, 22], [4.6, 5.28, 26]]) {
        const g = new THREE.RingGeometry(r0 + 0.012, r1 - 0.012, n, 1, rnd() * TAU).rotateX(-Math.PI / 2).translate(0, 0.067, 0).toNonIndexed();   // 12 mm over the joint disc
        const c = new Float32Array(g.attributes.position.count * 3);
        for (let f = 0; f < g.attributes.position.count / 6; f++) { const k = shades[Math.floor(rnd() * shades.length)]; for (let v = 0; v < 6; v++) c.set([k.r, k.g, k.b], (f * 6 + v) * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); S.push(g);
      }
    }
    // the broad round step, the basin wall with a rounded coping, water, and the stone drum in the middle
    S.push(col(annulus(2.04, 2.46, 0, 0.2, 36), CREAM2));
    S.push(col(annulus(1.68, 2.06, 0, 0.42, 36), CREAM));
    S.push(col(lathe([[1.66, 0.42], [1.7, 0.47], [1.8, 0.5], [1.97, 0.5], [2.07, 0.47], [2.09, 0.42]], 36), CREAM));
    S.push(col(disc(1.68, 0, 0.2, 40), '#5d5a4c'));                // basin floor
    Wt.push(new THREE.CircleGeometry(1.69, 48).rotateX(-Math.PI / 2).translate(0, 0.36, 0));
    S.push(col(lathe([[0.52, 0.2], [0.5, 0.5], [0.46, 0.56], [0.46, 0.6], [0.42, 0.62], [0.001, 0.62]], 24), CREAM2));
    // four little marble groups sitting in the basin
    {
      const groups = [
        // a reclining woman on wheat sheaves (her head back, one arm over it)
        (m) => { const p = []; p.push(col(ell(0.2, 0.14, 0.3, 0, 0.12, 0), '#cdbd93')); for (let k = 0; k < 5; k++) p.push(col(pod(V(-0.15 + k * 0.075, 0.05, -0.25), V(-0.13 + k * 0.07, 0.22, 0.22), 0.05, 0.05, 6), '#d5c69c'));
          p.push(col(pod(V(0, 0.2, 0.18), V(0.02, 0.42, -0.08), 0.09, 0.07), MARBLE), col(ball(V(0.03, 0.48, -0.12), 0.075), MARBLE), col(pod(V(0.05, 0.47, -0.08), V(-0.05, 0.56, -0.2), 0.03, 0.03, 6), MARBLE));
          p.push(col(pod(V(-0.06, 0.2, 0.18), V(-0.1, 0.08, 0.45), 0.05, 0.05, 6), MARBLE), col(pod(V(0.07, 0.22, 0.18), V(0.14, 0.1, 0.42), 0.05, 0.05, 6), MARBLE)); return apply(p, m); },
        // two children on a shell
        (m) => { const p = []; p.push(col(ell(0.24, 0.16, 0.2, 0, 0.12, 0, 10, 6), '#cdbd93'));
          for (const [x, h] of [[-0.09, 0.42], [0.11, 0.5]]) { p.push(col(pod(V(x, 0.22, 0), V(x, h, 0.02), 0.08, 0.07), MARBLE), col(ball(V(x, h + 0.08, 0.03), 0.07), MARBLE), col(ell(0.075, 0.035, 0.075, x, h + 0.13, 0.02, 8, 4), '#c9b98e')); p.push(col(pod(V(x, 0.26, 0.04), V(x + 0.03, 0.12, 0.2), 0.04, 0.04, 6), MARBLE)); }
          return apply(p, m); },
      ];
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + k * Math.PI / 2, r = 1.18;
        S.push(...groups[k % 2](TR(Math.cos(a) * r, 0.3, Math.sin(a) * r, -a + Math.PI / 2)));
      }
    }
    // the bronze: base ring, the flaring vase, the little cup, the sheaf of leaves
    const PAT = '#55705e', PAT2 = '#6c6040', DARK = '#3f4a3e';
    const patina = (g, a = PAT, b = PAT2, sc = 7) => {
      const p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * sc + y * 2.3) * Math.cos(y * 5.1 + x * 3); t.copy(A).lerp(B, Math.max(0, Math.min(1, k * k))); c.set([t.r, t.g, t.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
    };
    Br.push(col(lathe([[0.44, 0.62], [0.44, 0.7], [0.38, 0.72], [0.38, 0.76]], 28), DARK));
    const vase = lathe([[0.37, 0.75], [0.34, 0.86], [0.34, 1.0], [0.38, 1.18], [0.45, 1.38], [0.54, 1.58], [0.62, 1.74], [0.66, 1.79], [0.64, 1.82], [0.58, 1.8], [0.5, 1.76]], 28);
    Br.push(patina(vase));
    // relief: hunters and boars round the vase
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + 0.2, y = 1.1 + (k % 2) * 0.22, r = 0.38 + (y - 0.9) * 0.37;
      const m = mul(TR(Math.cos(a) * r, y, Math.sin(a) * r, -a + Math.PI / 2));
      const f = k % 2 ? [ell(0.13, 0.07, 0.05, 0, 0, 0.03, 8, 5), ell(0.05, 0.05, 0.04, 0.12, 0.03, 0.04, 6, 4), pod(V(-0.08, -0.02, 0.03), V(-0.12, -0.12, 0.04), 0.02, 0.02, 5), pod(V(0.07, -0.02, 0.03), V(0.12, -0.11, 0.04), 0.02, 0.02, 5)]   // boar
        : [pod(V(0, -0.14, 0.03), V(0.02, 0.1, 0.03), 0.045, 0.03, 6), ball(V(0.03, 0.16, 0.035), 0.04, 6, 4), pod(V(0.02, 0.06, 0.03), V(-0.12, 0.14, 0.04), 0.018, 0.018, 5), pod(V(0.02, 0.06, 0.03), V(0.12, 0.0, 0.04), 0.018, 0.018, 5), pod(V(-0.01, -0.12, 0.03), V(-0.07, -0.27, 0.04), 0.022, 0.02, 5), pod(V(0.02, -0.12, 0.03), V(0.09, -0.25, 0.04), 0.022, 0.02, 5)];  // hunter
      Br.push(...apply(f, m).map(g => col(g, '#6f8166')));
    }
    Br.push(patina(lathe([[0.2, 1.7], [0.22, 1.84], [0.3, 1.98], [0.33, 2.04], [0.3, 2.05], [0.001, 2.05]], 20)));
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * TAU, h = 0.55 + (k % 3) * 0.12, tw = 0.35;
      const base = V(Math.cos(a) * 0.12, 2.02, Math.sin(a) * 0.12), tip = V(Math.cos(a + tw) * (0.05 + (k % 2) * 0.12), 2.02 + h, Math.sin(a + tw) * (0.05 + (k % 2) * 0.12));
      Br.push(col(pod(base, tip, 0.06, 0.025, 6), '#4b5b46'));
    }
    Br.push(col(kit.cyl(0.06, 0.08, 0.72, 0, 2.02, 0, 8), '#4b5b46'));
    // Diana, about 1.65 m, standing on the leaves: weight on her right leg, the left stepping out; her left arm flung
    // out to the side, the right raised high with a long arrow; head turned toward her outstretched hand
    {
      const F = [], BZ = '#4a5547', BZ2 = '#5d6a58', Y = 2.74;
      const v = (x, y, z) => V(x, Y + y, z);
      const hipR = v(-0.075, 0.86, 0), kneeR = v(-0.07, 0.46, 0.03), ankR = v(-0.06, 0.07, 0);
      const hipL = v(0.075, 0.86, 0), kneeL = v(0.2, 0.5, 0.1), ankL = v(0.28, 0.12, 0.02);
      for (const [h, k, a] of [[hipR, kneeR, ankR], [hipL, kneeL, ankL]]) {
        F.push(col(limb(h, k, 0.075, 0.048, 8), BZ), col(ball(k, 0.048, 6, 5), BZ), col(limb(k, a, 0.046, 0.03, 8), BZ));
        F.push(col(pod(a.clone().add(V(0, -0.04, -0.03)), a.clone().add(V(0, -0.05, 0.14)), 0.03, 0.025, 6), BZ));
      }
      F.push(col(ell(0.15, 0.11, 0.1, 0, Y + 0.88, 0, 10, 6), BZ));                       // hips
      const MT = mul(TR(0, Y + 0.88, 0), RZ(-0.08), RY(0.15));
      F.push(...apply([col(lathe([[0.12, 0.0], [0.105, 0.12], [0.11, 0.24], [0.125, 0.34], [0.12, 0.42], [0.07, 0.48], [0.04, 0.5]], 10).scale(1, 1, 0.72), BZ2)], MT));
      F.push(...apply([col(ell(0.05, 0.05, 0.045, -0.055, 0.33, 0.07, 6, 5), BZ2), col(ell(0.05, 0.05, 0.045, 0.055, 0.33, 0.07, 6, 5), BZ2)], MT));
      const neck = at(MT, 0, 0.48, 0), head = at(MT, 0.03, 0.64, 0.01);
      F.push(col(limb(neck, at(MT, 0.01, 0.56, 0.01), 0.035, 0.032, 6), BZ));
      F.push(...apply([col(ell(0.07, 0.09, 0.08, 0, 0, 0, 8, 6), BZ2), col(ell(0.072, 0.06, 0.07, -0.01, 0.04, -0.03, 8, 5), DARK)], mul(new THREE.Matrix4().setPosition(head), RY(0.7), RZ(0.12))));
      // left arm flung out to her side, hand open; right arm raised, bent, with the arrow
      const shL = at(MT, 0.15, 0.43, 0), shR = at(MT, -0.15, 0.43, 0);
      const elL = shL.clone().add(V(0.27, 0.06, 0.07)), hdL = elL.clone().add(V(0.25, 0.06, 0.06));
      const elR = shR.clone().add(V(-0.12, 0.26, -0.02)), hdR = elR.clone().add(V(0.06, 0.27, 0.03));
      for (const [s, e, h] of [[shL, elL, hdL], [shR, elR, hdR]]) {
        F.push(col(ball(s, 0.05, 6, 5), BZ), col(limb(s, e, 0.045, 0.034, 7), BZ), col(ball(e, 0.033, 5, 4), BZ), col(limb(e, h, 0.032, 0.024, 7), BZ));
        F.push(col(pod(h, h.clone().add(h.clone().sub(e).setLength(0.1)), 0.026, 0.012, 6), BZ));
      }
      F.push(col(limb(hdR.clone().add(V(0.42, 0.22, 0.05)), hdR.clone().add(V(-0.62, -0.38, -0.08)), 0.011, 0.011, 4), DARK));   // the arrow
      F.push(col(pod(hdR.clone().add(V(0.42, 0.22, 0.05)), hdR.clone().add(V(0.5, 0.27, 0.06)), 0.02, 0.006, 4), DARK));
      Br.push(...F);
    }
    // water spilling over the rim in streams, and a little falling into the cup
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU + 0.11, pts = [];
      for (let i = 0; i <= 5; i++) { const t = i / 5, r = 0.66 + 0.45 * t, y = 1.8 - 1.44 * t * t; pts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); }
      for (let i = 0; i < 5; i++) Pn.push(col(beam(pts[i], pts[i + 1], 0.07 - i * 0.007, 0.014, V(Math.cos(a), 0, Math.sin(a))), '#d7e2e2'));
    }
    // curved limestone benches round the plaza (open to the west walk), clipped box hedges behind them
    for (const c of [-1.43, -0.49, 0.49, 1.43]) {
      const a0 = c - 0.38, a1 = c + 0.38, rr = 4.55;
      S.push(col(annulus(rr - 0.24, rr + 0.24, 0.36, 0.46, 10, a0, a1), CREAM));
      for (const t of [0.1, 0.5, 0.9]) { const a = a0 + (a1 - a0) * t; S.push(col(kit.box(0.3, 0.36, 0.34, Math.cos(a) * rr, 0, Math.sin(a) * rr, -a), CREAM2)); }
      for (const t of [0, 0.33, 0.67, 1]) { const a = a0 + (a1 - a0) * (0.1 + t * 0.8); const p = at(M, Math.cos(a) * rr, 0, Math.sin(a) * rr); kit.collideCircle(p.x, p.z, 0.4, 0.46); }
    }
    {
      // clipped box: a continuous hedge behind the benches, a row of overlapping dark box bushes in a mulch strip
      const a0 = -1.95, a1 = 1.95, n = 38;
      S.push(col(annulus(5.3, 6.15, 0, 0.06, 40, a0 - 0.03, a1 + 0.03), '#4a3526'));
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n, r = 5.73 + (rnd() - 0.5) * 0.06;
        bush(M, Math.cos(a) * r, 0.05, Math.sin(a) * r, 0.78 + rnd() * 0.08, 0.86 + rnd() * 0.1, [0.82, 0.9, 0.82]);
      }
      for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; const p = at(M, Math.cos(a) * 5.73, 0, Math.sin(a) * 5.73); kit.collideCircle(p.x, p.z, 0.45, 0.8); }
    }
    // lavender beds either side of the walk from Wright Street
    for (const s of [-1, 1]) {
      const a0 = s > 0 ? 2.45 : -2.95, a1 = s > 0 ? 2.95 : -2.45;
      S.push(col(annulus(5.35, 7.6, 0, 0.07, 10, a0, a1), '#4a3a2c'));
      // lavender: grey-green mounds in staggered rows, violet flower spikes standing out of each
      for (let r = 5.75; r < 7.4; r += 0.55) {
        const na = Math.max(2, Math.round((a1 - a0) * r / 0.6));
        for (let i = 0; i < na; i++) {
          const a = a0 + (a1 - a0) * (i + 0.5 + (rnd() - 0.5) * 0.3) / na, rr = r + (rnd() - 0.5) * 0.12, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
          const h = 0.36 + rnd() * 0.08, w = 0.58 + rnd() * 0.1;
          bush(M, x, 0.06, z, h, w, [1.35, 1.2, 1.3]);
          S.push(spikes(x, 0.06, z, h, w, 9, '#8a977a', '#8670b6', '#a898d0'));
        }
      }
    }
    L.stone.push(...apply(S, M)); L.metal.push(...apply(Br, mul(M.clone(), RY(-Math.PI / 2)))); L.water.push(...apply(Wt, M)); L.paint.push(...apply(Pn, M));
    kit.collideCircle(CX, CZ, 2.1, 0.5); kit.collideCircle(CX, CZ, 0.7, 4.4);
  }

  // =====================================================================================================
  // 3. Harker Hall garden fountain (OSM w1519150145) in its paved ring
  //    (moved 0.8 m east of the OSM centre so the basin clears Harker Hall's garden fence)
  // =====================================================================================================
  {
    const FX = 61.1, FZ = -179.0;
    const M = TR(FX, 0, FZ);
    const S = [], Wt = [], Pn = [];
    const LS = '#cbbf9f';
    S.push(col(disc(2.95, 0, 0.06, 30), '#b2ada3'));
    for (let i = 0; i < 20; i++) { const a0 = i / 20 * TAU + 0.01, a1 = (i + 1) / 20 * TAU - 0.01; S.push(col(annulus(1.7, 2.93, 0.06, 0.066, 2, a0, a1), i % 2 ? '#b9b4aa' : '#aea99f')); }
    S.push(col(annulus(1.3, 1.55, 0, 0.45, 30), LS));
    S.push(col(lathe([[1.27, 0.45], [1.3, 0.5], [1.55, 0.5], [1.6, 0.46]], 30), LS));
    S.push(col(disc(1.31, 0, 0.18, 32), '#5f5c50'));
    Wt.push(new THREE.CircleGeometry(1.32, 30).rotateX(-Math.PI / 2).translate(0, 0.38, 0));
    // the tazza: a baluster stem and a shallow round bowl with a lip, water brimming and a low jet
    S.push(col(lathe([[0.22, 0.18], [0.2, 0.3], [0.12, 0.42], [0.1, 0.6], [0.14, 0.7], [0.11, 0.78], [0.16, 0.84], [0.5, 0.92], [0.56, 0.98], [0.52, 1.0], [0.001, 0.96]], 24), LS));
    Wt.push(new THREE.CircleGeometry(0.52, 24).rotateX(-Math.PI / 2).translate(0, 0.985, 0));
    Pn.push(col(lathe([[0.05, 0.98], [0.035, 1.25], [0.02, 1.4], [0.045, 1.46], [0.001, 1.5]], 8), '#e3ecec'));
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; Pn.push(col(beam(V(Math.cos(a) * 0.56, 0.99, Math.sin(a) * 0.56), V(Math.cos(a) * 0.62, 0.42, Math.sin(a) * 0.62), 0.09, 0.012, V(Math.cos(a), 0, Math.sin(a))), '#d4e0e0')); }
    // planting on the east side of the ring: mulch, clipped shrubs and perennials
    S.push(col(annulus(2.98, 4.1, 0, 0.07, 16, -1.25, 1.25), '#4b3829'));
    for (let i = 0; i < 16; i++) {
      const a = -1.12 + 2.24 * (i + 0.5 + (rnd() - 0.5) * 0.5) / 16, r = 3.3 + (i % 2) * 0.45 + rnd() * 0.15, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const fl = [['#e0b532', '#d4a42a'], ['#c45584', '#b84a78'], ['#ece9de', '#e2dfd0'], null][i % 4];
      if (fl) {                                           // perennials: a low leafy clump with its flowers held above it
        const h = 0.5 + rnd() * 0.15, w = 0.75;
        bush(M, x, 0.06, z, h, w, [0.95, 1.0, 0.9]); S.push(blooms(x, 0.06, z, h, w, 18, fl, 0.042, 0.6));
      } else bush(M, x, 0.06, z, 0.75 + rnd() * 0.15, 0.85, [0.86, 0.93, 0.86]);   // clipped evergreen
    }
    L.stone.push(...apply(S, M)); L.water.push(...apply(Wt, M)); L.paint.push(...apply(Pn, M));
    kit.collideCircle(FX, FZ, 1.6, 0.5);
    // the matching round bed at the west end of the garden walk (OSM's small circle at x 37): a ring of paving
    // round a low bed of groundcover
    {
      const m2 = TR(37.0, 0, -178.9), G = [];
      G.push(col(disc(2.3, 0, 0.06, 32), '#b2ada3'));
      G.push(col(annulus(1.05, 1.2, 0, 0.16, 28), LS));
      G.push(col(disc(1.06, 0, 0.12, 24), '#4b3829'));
      for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i ? 0.6 : 0; bush(m2, Math.cos(a) * r, 0.11, Math.sin(a) * r, i ? 0.36 : 0.46, 0.62, [1.0, 1.05, 0.9]); }
      L.stone.push(...apply(G, m2));
    }
  }

  // =====================================================================================================
  // 4. Class of 1900 Senior Bench, west of the Illini Union (OSM n5434361498)
  // =====================================================================================================
  const BENCH = [-52.6, -209.1];
  {
    // face the nearest walk (the generic bench placed from the same OSM node is hidden in update())
    let best = 1e9, ang = 0;
    for (const [cls, , flat] of kit.world.roads || []) {
      if (cls < 3) continue;
      for (let i = 0; i + 3 < flat.length; i += 2) {
        const ax = flat[i] / 10, az = flat[i + 1] / 10, bx = flat[i + 2] / 10, bz = flat[i + 3] / 10;
        if (Math.abs(ax - BENCH[0]) > 30 || Math.abs(az - BENCH[1]) > 30) continue;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        let t = ((BENCH[0] - ax) * dx + (BENCH[1] - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(BENCH[0] - px, BENCH[1] - pz);
        if (d < best) { best = d; ang = Math.atan2(px - BENCH[0], pz - BENCH[1]); }
      }
    }
    const M = TR(BENCH[0], 0, BENCH[1], ang);              // local +z = the front, toward the walk
    const G = [], ST = '#a8a69d', ST2 = '#9a988f', ST3 = '#8b897f';
    const LN = 2.6;
    G.push(col(kit.box(LN + 0.9, 0.12, 0.95, 0, 0, -0.08), ST3));                 // plinth
    // seat slab with a rounded front edge, and the tall solid back, slightly raked
    {
      const sh = new THREE.Shape();
      sh.moveTo(0.32, 0.12); sh.lineTo(0.28, 0.12); sh.lineTo(0.28, 0.36);
      for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; sh.lineTo(0.22 + 0.06 * Math.cos(a), 0.44 + 0.06 * Math.sin(a) - 0.06 + 0.06); }
      sh.lineTo(-0.2, 0.5); sh.lineTo(-0.24, 0.98); sh.lineTo(-0.28, 1.02); sh.lineTo(-0.46, 1.02); sh.lineTo(-0.48, 0.98); sh.lineTo(-0.44, 0.12); sh.lineTo(0.32, 0.12);
      const g = new THREE.ExtrudeGeometry(sh, { depth: LN, bevelEnabled: false, curveSegments: 1 });
      g.rotateY(-Math.PI / 2).translate(LN / 2, 0, 0);
      G.push(col(g, ST));
      G.push(...word('1900', V(0, 0.8, -0.215), V(1, 0, 0), V(0, 0.08, 1).normalize(), 0.11, 0.018, 0.012).map(g2 => col(g2, '#77756d')));
    }
    // the carved ends: thick slabs as high as the back, rounded over at the rear and swept down at the front into a
    // griffin, its breast and hooked head at the arm, wing feathers cut along the sides, clawed feet on the plinth
    for (const s of [-1, 1]) {
      const x = s * (LN / 2 + 0.12);
      const sh = new THREE.Shape();
      sh.moveTo(-0.5, 0.12); sh.lineTo(0.34, 0.12); sh.lineTo(0.34, 0.3); sh.quadraticCurveTo(0.3, 0.62, 0.12, 0.74);
      sh.quadraticCurveTo(-0.12, 0.86, -0.26, 1.04); sh.quadraticCurveTo(-0.42, 1.12, -0.5, 1.0); sh.lineTo(-0.5, 0.12);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: 5 });
      g.rotateY(-Math.PI / 2).translate(x + 0.12, 0, 0);
      G.push(col(g, ST2));
      G.push(col(ell(0.15, 0.2, 0.13, x, 0.46, 0.3, 10, 7), ST));                    // breast
      G.push(col(ell(0.09, 0.1, 0.11, x, 0.68, 0.33, 8, 6), ST));                    // head
      G.push(col(pod(V(x, 0.7, 0.42), V(x, 0.6, 0.47), 0.035, 0.03, 6), ST));       // hooked beak
      for (const e of [-1, 1]) G.push(col(ell(0.02, 0.02, 0.02, x + e * 0.075, 0.71, 0.38, 5, 4), ST3));
      for (let k = -1; k <= 1; k++) G.push(col(pod(V(x + k * 0.07, 0.26, 0.3), V(x + k * 0.08, 0.13, 0.42), 0.035, 0.03, 6), ST));   // claws
      for (let k = 0; k < 5; k++) for (const e of [-1, 1]) G.push(col(beam(V(x + e * 0.121, 0.3 + k * 0.1, 0.12 - k * 0.05), V(x + e * 0.121, 0.5 + k * 0.1, -0.38 + k * 0.02), 0.022, 0.006, V(e, 0, 0)), ST3));  // feathers
    }
    // a pad of grey flags under it, out to the walk
    G.push(col(kit.box(LN + 1.3, 0.04, 2.0, 0, 0, 0.35), '#8f8d86'));
    L.stone.push(...apply(G, M));
    const c = at(M, 0, 0, -0.1); kit.collideBox(c.x, c.z, LN + 0.95, 0.9, -ang + Math.PI / 2 - Math.PI / 2, 0.5);
    const b = at(M, 0, 0, -0.35); kit.collideBox(b.x, b.z, LN + 0.95, 0.3, -ang, 1.05);
  }

  // =====================================================================================================
  // 5. John Milton Gregory's grave beside Altgeld Hall, and the Andrechak plaque
  // =====================================================================================================
  {
    const GX = -112.7, GZ = -164.2;
    const S = [], Mt = [];
    // mulched bed under small trees and yews, around the boulder at the end of its little paved spur
    S.push(col(new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2).scale(1.25, 1, 1).translate(GX - 0.6, 0.045, GZ - 1.0), '#5a4433'));
    for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = rnd() * 3.2; S.push(col(new THREE.CircleGeometry(0.08 + rnd() * 0.06, 5).rotateX(-Math.PI / 2).translate(GX - 0.6 + Math.cos(a) * r * 1.2, 0.05, GZ - 1.0 + Math.sin(a) * r), ['#6b4a30', '#76553a', '#5d4029'][i % 3])); }
    // the boulder: a low, rounded granite stone with a sloping top
    const ang = Math.atan2(-113.7 - GX, -163.0 - GZ);          // the tablet faces back up the spur
    const M = TR(GX, 0, GZ, ang);
    {
      const g = new THREE.SphereGeometry(1, 18, 11), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + 0.05 * Math.sin(x * 5.1 + z * 3.3) + 0.04 * Math.sin(y * 7.3 - x * 2.1) - (z > 0.4 && y > 0 ? 0.04 * z : 0);
        x *= 0.68 * k; z *= 0.56 * k; y = Math.max(y, -0.35) * 0.46 * k;
        y += -0.1 * z;                                         // the top slopes toward the front (+z)
        y += 0.14;
        const dn = (y - 0.415) * 0.866 + (z - 0.282) * 0.5;   // the dressed face the tablet is set on
        if (dn > 0) { y -= dn * 0.866; z -= dn * 0.5; }
        p.setXYZ(i, x, y, z);
      }
      g.computeVertexNormals();
      const c = new Float32Array(p.count * 3), A = new THREE.Color('#8f8983'), B = new THREE.Color('#a39890'), C = new THREE.Color('#77726d');
      for (let i = 0; i < p.count; i++) { const t = hash(p.getX(i), p.getY(i), p.getZ(i)), q = t < 0.5 ? A : t < 0.85 ? B : C; c.set([q.r, q.g, q.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      S.push(...apply([g], M));
      // the bronze tablet (1914), laid on the sloping face: raised border, lines of lettering, corner rosettes
      const MP = mul(M.clone(), new THREE.Matrix4().makeTranslation(0, 0.415, 0.282), RX(Math.PI / 6));
      const T = [col(kit.box(0.48, 0.03, 0.62, 0, 0, 0), '#79b8a6')];
      for (const [w, d, x, z] of [[0.48, 0.025, 0, -0.3], [0.48, 0.025, 0, 0.3], [0.025, 0.62, -0.23, 0], [0.025, 0.62, 0.23, 0]]) T.push(col(kit.box(w, 0.012, d, x, 0.03, z), '#6aa896'));
      for (const [x, z] of [[-0.2, -0.27], [0.2, -0.27], [-0.2, 0.27], [0.2, 0.27]]) T.push(col(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8).translate(x, 0.036, z), '#3f6f62'));
      const lines = [[0.34, -0.22, 0.03], [0.18, -0.15, 0.015], [0.2, -0.11, 0.015], [0.2, -0.04, 0.022], [0.06, 0.0, 0.012], [0.28, 0.04, 0.02], [0.12, 0.1, 0.015], [0.3, 0.17, 0.016], [0.2, 0.21, 0.016]];
      for (const [w, z, h] of lines) T.push(col(kit.box(w, 0.008, h, 0, 0.03, z), '#2f4a42'));
      Mt.push(...apply(T, MP));
      kit.collideCircle(GX, GZ, 0.62, 0.6);
    }
    // yews and two small trees over the bed
    kit.shrub(GX - 1.9, 0.04, GZ - 0.9, 0.85, 1.5, [0.8, 0.88, 0.82]); kit.shrub(GX + 1.5, 0.04, GZ - 2.0, 0.75, 1.25, [0.8, 0.88, 0.82]);
    kit.tree(GX - 1.6, 0, GZ - 2.3, 5.0, 'orn'); kit.tree(GX + 1.8, 0, GZ - 0.2, 4.4, 'orn');
    // Michael Andrechak: a small bronze plaque on a low slanted granite block (no photo found; a standard campus
    // memorial plaque)
    {
      const AX = -121.3, AZ = -170.8, Ma = TR(AX, 0, AZ, Math.PI);
      const g = new THREE.BoxGeometry(0.46, 0.24, 0.32); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && p.getZ(i) > 0) p.setY(i, p.getY(i) - 0.08);
      g.computeVertexNormals(); g.translate(0, 0.12, 0);
      S.push(...apply([col(g, '#6f6c6a')], Ma));
      Mt.push(...apply([col(kit.box(0.3, 0.012, 0.2, 0, 0, 0), '#6b5a3a')], mul(Ma.clone(), new THREE.Matrix4().makeTranslation(0, 0.205, 0), RX(Math.atan2(0.08, 0.32)))));
      S.push(col(new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2).translate(AX, 0.04, AZ), '#5a4433'));
    }
    L.stone.push(...S); L.metal.push(...Mt);
  }

  // =====================================================================================================
  // 7. "Illini Supersweet Corn" historical marker, Main Quad side of Davenport Hall (OSM n1759494614)
  // =====================================================================================================
  {
    const MX = 48.2, MZ = 55.7, n = V(-1, 0, 0.35).normalize();
    const M = TR(MX, 0, MZ, Math.atan2(n.x, n.z));
    const G = [], BLK = '#1d1e20', AU = '#c4a24e';
    G.push(col(kit.cyl(0.05, 0.06, 2.12, 0, 0, -0.05, 10), '#232426'));
    G.push(col(kit.cyl(0.09, 0.09, 0.06, 0, 0, -0.05, 10), '#232426'));
    const PW = 0.94, PH = 0.8, PY = 1.15, PD = 0.05;
    G.push(col(kit.box(PW, PH, PD, 0, PY, 0), BLK));
    // crest: a stepped, arched top with the block I in a panel
    const cr = new THREE.Shape(); cr.moveTo(-0.24, 0); cr.lineTo(-0.24, 0.07); cr.quadraticCurveTo(-0.2, 0.22, 0, 0.24); cr.quadraticCurveTo(0.2, 0.22, 0.24, 0.07); cr.lineTo(0.24, 0);
    G.push(col(new THREE.ExtrudeGeometry(cr, { depth: PD, bevelEnabled: false, curveSegments: 6 }).translate(0, PY + PH, -PD / 2), BLK));
    for (const s of [-1, 1]) {
      const z = s * (PD / 2 + 0.006), nz = V(0, 0, s);
      const strip = (w, h, x, y) => G.push(col(kit.box(w, h, 0.012, x, y, z), AU));
      strip(PW - 0.06, 0.022, 0, PY + PH - 0.052); strip(PW - 0.06, 0.022, 0, PY + 0.03); strip(0.022, PH - 0.06, -PW / 2 + 0.04, PY + 0.03); strip(0.022, PH - 0.06, PW / 2 - 0.04, PY + 0.03);
      strip(0.13, 0.13, 0, PY + PH + 0.05); G.push(col(kit.box(0.03, 0.1, 0.02, 0, PY + PH + 0.065, z * 1.15), BLK));   // the block I
      strip(0.62, 0.05, 0, PY + PH - 0.16);                                                    // title
      for (let k = 0; k < 9; k++) strip([0.78, 0.8, 0.79, 0.8, 0.78, 0.8, 0.79, 0.76, 0.6][k] * (PW - 0.14), 0.016, 0, PY + PH - 0.24 - k * 0.042);
      strip(0.26, 0.014, 0, PY + 0.09);                                                          // UNIVERSITY OF ILLINOIS
      void nz;
    }
    L.metal.push(...apply(G, M));
    kit.collideCircle(MX, MZ, 0.18, 2.2);
  }

  // =====================================================================================================
  // 8. "Mimos" by DeWitt Godfrey (2026), outside Everitt Laboratory (OSM n14067092960)
  // =====================================================================================================
  {
    const SX = -57.1, SZ = -362.3, R = 1.9, YC = 1.85;
    const M = TR(SX, 0, SZ, 0.4);
    const S = [], St = [];
    S.push(col(disc(2.8, 0, 0.07, 36), '#9b958a'));
    for (let i = 0; i < 30; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 2.7; S.push(col(ell(0.06, 0.02, 0.05, Math.cos(a) * r, 0.07, Math.sin(a) * r, 4, 2), ['#837d72', '#aaa497', '#8f897e'][i % 3])); }
    S.push(col(annulus(2.8, 2.85, 0, 0.1, 40), '#3b3a38'));
    // cells: short slices of tube with their axes on the sphere's radii, rims nearly touching; a second, smaller
    // layer inside. Plate thickness shown by an inner wall and a rim.
    // a cell: a short, slightly flared slice of tube, its axis along the sphere's radius; thin plate, so an outer and an
    // inner wall (smooth normals each), both seen
    const cell = (dir, dist, rr, wid, flare, hex) => {
      const o = new THREE.CylinderGeometry(rr * flare, rr, wid, 12, 1, true);
      const i = new THREE.CylinderGeometry(rr * flare - 0.01, rr - 0.01, wid, 12, 1, true);
      const ix = i.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
      const nn = i.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, -nn.getX(k), -nn.getY(k), -nn.getZ(k));
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd() * TAU));
      const out = [];
      for (const g of [o, i]) { g.applyQuaternion(q); g.translate(dir.x * dist, YC + dir.y * dist, dir.z * dist); out.push(col(g, hex)); }
      return out;
    };
    const RUST = ['#7a4426', '#8a4f2a', '#6e3b20', '#93562e', '#80482a'];
    const fib = (n, rad, rr, wid, flare, skipBelow) => {
      const ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + 0.5) / n * 2, rad2 = Math.sqrt(1 - y * y), th = ga * i;
        const d = V(Math.cos(th) * rad2, y, Math.sin(th) * rad2);
        if (YC + d.y * rad < skipBelow) continue;
        const k = 0.86 + 0.28 * rnd();
        St.push(...cell(d, rad, rr * k, wid * (0.85 + 0.3 * rnd()), flare, RUST[Math.floor(rnd() * RUST.length)]));
      }
    };
    fib(40, R - 0.25, 0.47, 0.5, 1.15, 0.1);
    fib(14, R * 0.48, 0.27, 0.3, 1.1, 0.2);
    L.paint.push(...apply(St, M)); L.stone.push(...apply(S, M));
    kit.collideCircle(SX, SZ, R + 0.05, 3.3);
  }

  // ---------------------------------------------------------------- materials, one mesh each
  const object = new THREE.Group();
  const mats = {
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.88, vertexColors: true }),
    paint: kit.material({ color: '#ffffff', kind: 5, rough: 0.72, metal: 0.05, vertexColors: true }),
    metal: kit.material({ color: '#ffffff', kind: 5, rough: 0.42, metal: 0.6, vertexColors: true }),
  };
  for (const k of ['stone', 'paint', 'metal']) if (L[k].length) object.add(kit.merge(L[k], mats[k]));
  if (L.water.length) { const w = kit.merge(L.water, waterMaterial(), { shadow: false }); w.name = 'quad-fountain-water'; object.add(w); }

  // the generic park bench the map puts on the Class of 1900 bench's node: hide that one instance
  let hidden = false;
  const update = (dt, game) => {
    if (hidden) return; hidden = true;
    const g = game && game.props && game.props.group; if (!g) return;
    const m4 = new THREE.Matrix4(), p = new THREE.Vector3();
    for (const m of g.children) {
      if (!m.isInstancedMesh) continue;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, m4); p.setFromMatrixPosition(m4);
        if (Math.abs(p.x - BENCH[0]) < 0.12 && Math.abs(p.z - BENCH[1]) < 0.12) { m.setMatrixAt(i, new THREE.Matrix4().makeScale(1e-5, 1e-5, 1e-5).setPosition(p.x, -10, p.z)); m.instanceMatrix.needsUpdate = true; }
      }
    }
  };
  return { object, update };
}
