// Public art, memorials and small historic structures of north and east campus, modelled from reference photos.
// Figures are stylised on purpose (clean rounded forms, no attempt at real faces).
//  - "Grasp (Oscillation Overthruster)", Pete Beeman 2023: 21 ft of stainless steel in front of the Sidney Lu
//    Mechanical Engineering Building. Three tapering blade legs rise from a round concrete footing and splay into
//    arms; each arm carries a hinged fin, a long pointed cage of steel ribs and rods edged near its tip with fused
//    glass diamonds (warm, cool and pastel). Closed, the three fins make a 9 ft pointed bud; a crank box on the
//    central rod opens them. Interactive here too: stand at the crank and press E.
//  - "Structural Mechanics", Ted Metz (2021): a dark bronze left hand, fingers up, its lower left cut away above the
//    thumb to show a pale stainless plate in the shape of the hand, the bones cut through it; on a limestone cube in
//    front of the Medical Sciences Building, beside a big tree.
//  - "Illinois Split", Barry Tinsley: rough-split pink granite blocks, a green bronze column and a granite post
//    carrying a split granite lintel, a low granite slab, two green bronze drum seats; on a paver plaza with junipers.
//  - "It's Unlikely We'll Run Out of Rabbits Anytime Soon (Raptor 6)", Peter Fagan 1997: a bronze hawk mantling
//    over a limp rabbit on two crossed logs, on a bronze base plate, by the Chemical and Life Sciences Lab entrance.
//  - "The Landing": the round stone artwork in the courtyard north of the Chemical and Life Sciences Lab (OSM outline).
//  - Hallene Gateway (1998): the sandstone portal of University Hall (1871): four Corinthian columns, an entablature
//    lettered LEARNING & LABOR, a balustrade with ball finials, set against two tall brick towers joined by an arch;
//    round paver plaza, low brick walls, bronze plaques, and the UNIVERSITY / of ILLINOIS walls at Lincoln and Illinois.
//  - Alumni Center Fountain: a round basin with a tall central plume and a ring of jets, a paver ring and seat wall.
//  - "Lincoln on Lincoln", Mark Lundeen: Lincoln seated at the end of a slatted bench, top hat upturned in his right
//    hand on the bench back, by the east entrance of the Alice Campbell Alumni Center, on checkered pavers.
//    Three flagpoles (US, Illinois, Alumni Association) on the circle lawn south of it.
//  - The Class of 1909 Senior Memorial: an exposed-aggregate drinking fountain pavilion, arched on all four sides,
//    banded with coloured tile diamonds, in front of Kenney Gym; and the memorial flagpole with its ornate base.
//  - "Diss-Connections", John Adduci 2014: three stainless steel "wires" twisting up out of a bronze collar, each
//    capped with a big bronze wire nut, in a round raised planter at the ECE Building's west entrance.
// Meshes are merged per site and material (brick, stone, paint/glass, metal), so each site is culled on its own;
// Grasp's fins and the fountain's water are the only extra meshes.
import { GROUND } from '../layers.js';
import { mergeGeometries as mergeG } from 'three/addons/utils/BufferGeometryUtils.js';
import { waterMaterial } from '../ground.js';
import { fogify, U } from '../env.js';

export const meta = { name: 'North and east campus art', osm: [] };

export function* build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;
  const col = (g, hex) => kit.tint(g, hex);
  const sites = {};
  const S = (name) => sites[name] || (sites[name] = { brick: [], stone: [], paint: [], metal: [] });
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // ---------------------------------------------------------------- geometry helpers
  const ell = (rx, ry, rz, x, y, z, ws = 10, hs = 7) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  const limb = (a, b, ra, rb, seg = 10) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const ball = (p, r, ws = 8, hs = 6) => ell(r, r, r, p.x, p.y, p.z, ws, hs);
  const pod = (a, b, rw, rd, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.SphereGeometry(1, seg, 6).scale(rw, len / 2, rd);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // lathe around +y from a [[r, y]] profile; sx/sz squash the section
  const lathe = (prof, { seg = 16, sx = 1, sz = 1, smooth = 1 } = {}) => {
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y));
    if (smooth > 1 && pts.length > 2) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    const g = new THREE.LatheGeometry(pts, seg);
    if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
    g.computeVertexNormals();
    return g;
  };
  const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0) => kit.box(w, h, d, x, y, z, ry);
  const cyl = (rt, rb, h, x = 0, y = 0, z = 0, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(x, y + h / 2, z);
  const apply = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const TR = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const RX = (a) => new THREE.Matrix4().makeRotationX(a);
  const RY = (a) => new THREE.Matrix4().makeRotationY(a);
  const RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  // frame whose local +x runs along unit (ux, uz) on the ground and local +z is (-uz, ux) (right-handed), origin (x, z)
  const FR = (x, z, ux, uz, y = 0) => new THREE.Matrix4().set(ux, 0, -uz, x, 0, 1, 0, y, uz, 0, ux, z, 0, 0, 0, 1);
  // raw triangle soup with per-vertex normals; quads orient themselves to the wanted normal
  const raw = () => {
    const P = [], N = [];
    const tri = (a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
    return {
      tri(a, b, c, n) { tri(a, b, c, n, n, n); },
      quad(a, b, c, d, na, nb = na, nc = na, nd = na) {
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const fn = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const want = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
        const flip = fn[0] * want[0] + fn[1] * want[1] + fn[2] * want[2] < 0;
        if (!flip) { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); } else { tri(a, c, b, na, nc, nb); tri(a, d, c, na, nd, nc); }
      },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; },
    };
  };
  // sweep a closed 2D section along a polyline of Vector3s. side(i) gives the section's u axis (perpendicular to
  // the path), sec(i) the section as [[u, v], ...] (counter-clockwise). Smooth normals around the section.
  const sweep = (pts, side, sec, { capA = true, capB = true } = {}) => {
    const R = raw(), n = pts.length, rings = [];
    for (let i = 0; i < n; i++) {
      const t = new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const u = side(i).clone(); u.addScaledVector(t, -u.dot(t)).normalize();
      const v = new THREE.Vector3().crossVectors(t, u).normalize();
      const s = sec(i), m = s.length;
      const ring = s.map(([a, b], k) => {
        const p = pts[i].clone().addScaledVector(u, a).addScaledVector(v, b);
        const q0 = s[(k - 1 + m) % m], q1 = s[(k + 1) % m];
        const ex = q1[0] - q0[0], ey = q1[1] - q0[1];            // outward normal of a CCW section: (ey, -ex)
        const nn = u.clone().multiplyScalar(ey).addScaledVector(v, -ex).normalize();
        return [p.toArray(), nn.toArray()];
      });
      rings.push({ ring, t });
    }
    for (let i = 0; i < n - 1; i++) {
      const A = rings[i].ring, B = rings[i + 1].ring, m = A.length;
      for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; R.quad(A[k][0], A[k2][0], B[k2][0], B[k][0], A[k][1], A[k2][1], B[k2][1], B[k][1]); }
    }
    const cap = (i, dir) => {
      const A = rings[i].ring, c = A.reduce((s, q) => [s[0] + q[0][0] / A.length, s[1] + q[0][1] / A.length, s[2] + q[0][2] / A.length], [0, 0, 0]);
      const nn = rings[i].t.clone().multiplyScalar(dir).toArray();
      for (let k = 0; k < A.length; k++) R.quad(A[k][0], A[(k + 1) % A.length][0], c, c, nn);
    };
    if (capA) cap(0, -1); if (capB) cap(n - 1, 1);
    return R.geo();
  };
  const rectSec = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];
  const roundSec = (r, k = 6) => Array.from({ length: k }, (_, i) => [Math.cos(i / k * TAU) * r, Math.sin(i / k * TAU) * r]);
  const smoothPath = (ctrl, n) => new THREE.CatmullRomCurve3(ctrl).getPoints(n);
  // flat extruded 2D shape (in x-y) of thickness t centred on z = 0
  const slab = (shape, t, curve = 6) => new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -t / 2);
  // annulus on the ground from radius r0 to r1, y0 to y1
  const annulus = (r0, r1, y0, y1, n = 48) => {
    const o = [], h = [];
    for (let i = 0; i < n; i++) { const a = -i / n * TAU; o.push([Math.cos(a) * r1, Math.sin(a) * r1]); h.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    return kit.extrude(o, y0, y1, [h.slice().reverse()]);
  };
  const disc = (r, y0, y1, n = 32) => cyl(r, r, y1 - y0, 0, y0, 0, n);
  // A word in a simple stroke font as thin flat strips on a face: origin o (centre of the baseline), reading
  // direction r, face normal n (Vector3s), letter height h; strips stand `lift` proud of the face
  const FONT = (() => {
    const arc = (cx, cy, rx, ry, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; };
    const P = [[0, 0], [0, 1], [0.36, 1], [0.52, 0.92], [0.57, 0.75], [0.52, 0.58], [0.36, 0.5], [0, 0.5]];
    return {
      A: { w: 0.62, s: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.13, 0.38], [0.49, 0.38]]] },
      B: { w: 0.56, s: [[[0, 0], [0, 1], [0.34, 1], [0.5, 0.92], [0.52, 0.77], [0.44, 0.58], [0.3, 0.52], [0, 0.52]], [[0.3, 0.52], [0.48, 0.44], [0.56, 0.27], [0.5, 0.08], [0.34, 0], [0, 0]]] },
      D: { w: 0.6, s: [[[0, 0], [0, 1], [0.27, 1], [0.49, 0.9], [0.6, 0.65], [0.6, 0.35], [0.49, 0.1], [0.27, 0], [0, 0]]] },
      E: { w: 0.52, s: [[[0.52, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.51], [0.42, 0.51]]] },
      F: { w: 0.5, s: [[[0.5, 1], [0, 1], [0, 0]], [[0, 0.51], [0.4, 0.51]]] },
      G: { w: 0.62, s: [arc(0.32, 0.5, 0.31, 0.5, 0.8, TAU - 0.05, 10), [[0.63, 0.46], [0.36, 0.46]]] },
      I: { w: 0, s: [[[0, 0], [0, 1]]] },
      L: { w: 0.48, s: [[[0, 1], [0, 0], [0.48, 0]]] },
      N: { w: 0.6, s: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]] },
      O: { w: 0.64, s: [arc(0.32, 0.5, 0.32, 0.5, 0, TAU, 14)] },
      R: { w: 0.58, s: [P, [[0.3, 0.5], [0.58, 0]]] },
      S: { w: 0.54, s: [[[0.52, 0.86], [0.4, 0.98], [0.2, 0.99], [0.05, 0.88], [0.04, 0.7], [0.16, 0.57], [0.4, 0.46], [0.52, 0.3], [0.5, 0.11], [0.34, 0.01], [0.14, 0.01], [0.01, 0.13]]] },
      T: { w: 0.6, s: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]] },
      U: { w: 0.58, s: [[[0, 1], [0, 0.3], [0.08, 0.08], [0.29, 0], [0.5, 0.08], [0.58, 0.3], [0.58, 1]]] },
      V: { w: 0.62, s: [[[0, 1], [0.31, 0], [0.62, 1]]] },
      Y: { w: 0.6, s: [[[0, 1], [0.3, 0.5], [0.6, 1]], [[0.3, 0.5], [0.3, 0]]] },
      '&': { w: 0.6, s: [[[0.62, 0], [0.18, 0.62], [0.12, 0.82], [0.22, 0.98], [0.38, 0.97], [0.45, 0.82], [0.36, 0.66], [0.08, 0.42], [0.03, 0.2], [0.14, 0.03], [0.34, 0.0], [0.5, 0.12], [0.6, 0.32]]] },
      ' ': { w: 0.25, s: [] },
    };
  })();
  const word = (str, o, r, n, h, lift = 0.004, swk = 0.12) => {
    const R = raw(), up = new THREE.Vector3().crossVectors(n, r).normalize(), sw = h * swk, gapW = h * 0.3;
    const total = [...str].reduce((s, ch) => s + FONT[ch].w * h + gapW, -gapW);
    let u0 = -total / 2;
    const p3 = (u, v) => o.clone().addScaledVector(r, u).addScaledVector(up, v).addScaledVector(n, lift).toArray();
    const nn = n.toArray();
    for (const ch of str) {
      const f = FONT[ch];
      for (const s of f.s) for (let i = 0; i < s.length - 1; i++) {
        const [ax, ay] = s[i], [bx, by] = s[i + 1];
        const ux = (bx - ax) * h, uy = (by - ay) * h, l = Math.hypot(ux, uy) || 1, px = -uy / l * sw / 2, py = ux / l * sw / 2;
        const ex = ux / l * sw / 2, ey = uy / l * sw / 2;
        const A = [u0 + ax * h - ex, ay * h - ey], B = [u0 + bx * h + ex, by * h + ey];
        R.quad(p3(A[0] + px, A[1] + py), p3(B[0] + px, B[1] + py), p3(B[0] - px, B[1] - py), p3(A[0] - px, A[1] - py), nn);
      }
      u0 += f.w * h + gapW;
    }
    return R.geo();
  };
  // low planting: leafy bushes (kit.shrub, real leaf cards lit and swayed like the trees) at pts, which are local to
  // matrix m (world when m is null); r0..r1 their radius, h their height to width, tint an optional leaf multiplier.
  // flowers: small flat five-petalled heads of those colours over each crown, pushed to out in the frame of pts
  // (bush false: the flower heads alone, held over strappy leaves drawn by tuft()).
  const clumps = (out, pts, { r0 = 0.22, r1 = 0.32, h = 0.65, flowers = null, y = 0.04, m = null, tint = null, nf = 7, fs = 0.04, bush = true } = {}) => {
    const pos = [], cl = [], C = flowers && flowers.map(c => new THREE.Color(c));
    for (const [x, z] of pts) {
      const r = r0 + rnd() * (r1 - r0), H = Math.max(0.22, 2.2 * r * h), Wd = 2.3 * r, p = V(x, y, z);
      if (m) p.applyMatrix4(m);
      if (bush) kit.shrub(p.x, p.y, p.z, H, Wd, tint);
      if (!C) continue;
      for (let k = 0; k < nf; k++) {
        const a = rnd() * TAU, ce = 1 - rnd() * 0.7, se = Math.sqrt(1 - ce * ce), q = 0.92 + rnd() * 0.14;
        const cx = x + Math.cos(a) * se * Wd * 0.5 * q, cy = y + H * (0.47 + 0.6 * ce * q), cz = z + Math.sin(a) * se * Wd * 0.5 * q;
        const fr = fs * (0.75 + rnd() * 0.5), b = rnd() * TAU, c = C[Math.floor(rnd() * C.length)], f = 0.88 + rnd() * 0.2;
        const ring = [0, 1, 2, 3, 4].map(j => [cx + Math.cos(b - j * 1.2566) * fr, cy + (j % 2 ? 0.006 : -0.004), cz + Math.sin(b - j * 1.2566) * fr]);
        for (let j = 0; j < 5; j++) { pos.push(cx, cy + 0.01, cz, ...ring[j], ...ring[(j + 1) % 5]); cl.push(c.r * f * 0.8, c.g * f * 0.8, c.b * f * 0.8, c.r * f, c.g * f, c.b * f, c.r * f, c.g * f, c.b * f); }
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); out.push(g);
    }
  };
  // grass tufts (ornamental grasses / daylilies): a fan of thin blades
  const tuft = (out, x, z, h, hex, n = 7) => {
    const R = raw(), c = new THREE.Color(hex);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, lean = 0.25 + rnd() * 0.35, w = 0.035;
      const dx = Math.cos(a), dz = Math.sin(a), px = -dz * w, pz = dx * w;
      const tip = [x + dx * lean * h, h * (0.75 + rnd() * 0.25), z + dz * lean * h];
      const nn = [dx * 0.3, 0.9, dz * 0.3];
      R.quad([x + px, 0.02, z + pz], [x - px, 0.02, z - pz], tip, tip, nn);
      R.quad([x - px, 0.02, z - pz], [x + px, 0.02, z + pz], tip, tip, nn.map(v => -v));
    }
    const g = R.geo(); out.push(col(g, '#' + c.getHexString()));
  };

  // =====================================================================================================
  // 1. Grasp, in the planting bed in front of the Sidney Lu Mechanical Engineering Building
  // =====================================================================================================
  const G = { x: 236.0, z: -367.3 };
  const grasp = { steel: [], glass: [], base: null, angle: 0, target: 0, petalAz: [] };
  yield;
  {
    const L = S('grasp');
    const STEEL = '#c9ccce', STEEL2 = '#aeb2b5';
    const M = TR(G.x, 0, G.z, 0.35);   // turned so one fin faces the building, the other two the street corners
    const st = [];
    // round concrete footing, a mulch and gravel bed with low plants around it
    L.stone.push(...apply([col(cyl(0.86, 0.9, 0.2, 0, -0.02, 0, 32), '#b9b6ae')], M));
    {
      const bed = [], pts = [];
      bed.push(col(kit.extrude([[-3.4, -2.2], [3.6, -2.2], [3.6, 2.6], [-3.4, 2.6]].map(([x, z]) => [G.x + x, G.z + z]), -0.02, 0.05), '#5b4a3d'));
      for (let i = 0; i < 26; i++) {
        const x = -3.1 + rnd() * 6.4, z = -1.95 + rnd() * 4.3;
        if (Math.hypot(x, z) > 1.25) pts.push([G.x + x, G.z + z]);
      }
      clumps(bed, pts, { r0: 0.18, r1: 0.3, h: 0.55, tint: [0.95, 1.02, 0.88] });
      for (let i = 0; i < 6; i++) { const a = rnd() * TAU, d = 1.6 + rnd() * 1.4; tuft(bed, G.x + Math.cos(a) * d * 1.1, G.z + Math.sin(a) * d * 0.8, 0.75, '#9a9a62', 9); }
      L.stone.push(...bed);
    }
    // three blade legs: narrow folded plates from the footing, pinched at the waist, splaying into arms
    const AZ = [0, 1, 2].map(k => k * TAU / 3);
    grasp.petalAz = AZ;
    const HINGE_R = 1.32, HINGE_Y = 4.05;
    for (const az of AZ) {
      const rad = V(Math.cos(az), 0, Math.sin(az)), tan = V(-Math.sin(az), 0, Math.cos(az));
      const ctrl = [[0.42, 0.18], [0.36, 0.9], [0.27, 1.75], [0.3, 2.45], [0.52, 3.05], [0.86, 3.55], [1.2, 3.95], [HINGE_R - 0.02, HINGE_Y + 0.08]]
        .map(([r, y]) => rad.clone().multiplyScalar(r).setY(y));
      const pts = smoothPath(ctrl, 22);
      const n = pts.length;
      st.push(col(sweep(pts, () => tan, (i) => { const t = i / (n - 1); return [[-0.115 + 0.05 * t, -0.03], [0, -0.055], [0.115 - 0.05 * t, -0.03], [0.1 - 0.045 * t, 0.03], [-0.1 + 0.045 * t, 0.03]]; }), STEEL));
      // pivot boss and pin at the arm tip
      st.push(col(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 14).rotateX(Math.PI / 2).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tan)).translate(rad.x * HINGE_R, HINGE_Y, rad.z * HINGE_R), STEEL2));
      // anchor plate where the leg meets the footing
      st.push(col(box(0.3, 0.03, 0.3, rad.x * 0.42, 0.18, rad.z * 0.42, -az), STEEL2));
    }
    // the mechanism: a square post up to the crank box (round mirror on top, crank on the side), then a thin rod up
    // to the hub that drives the three links
    st.push(col(box(0.12, 0.85, 0.12, 0, 0.18, 0), STEEL));
    st.push(col(box(0.42, 0.46, 0.42, 0, 1.0, 0), STEEL2));
    st.push(col(cyl(0.165, 0.165, 0.012, 0, 1.46, 0, 24), '#e6eaec'));
    st.push(col(cyl(0.03, 0.03, 0.1, 0, 1.46, 0, 8), STEEL));
    {
      const cp = V(0.21, 1.22, 0);
      st.push(col(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12).rotateZ(Math.PI / 2).translate(cp.x + 0.03, cp.y, cp.z), STEEL2));
      st.push(col(box(0.03, 0.03, 0.26, cp.x + 0.07, cp.y - 0.015, cp.z + 0.1), STEEL));
      st.push(col(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8).rotateZ(Math.PI / 2).translate(cp.x + 0.15, cp.y, cp.z + 0.22), '#2f3133'));
    }
    st.push(col(cyl(0.022, 0.022, 2.05, 0, 1.46, 0, 8), STEEL));
    st.push(col(cyl(0.1, 0.1, 0.12, 0, 3.45, 0, 16), STEEL2));
    L.metal.push(...apply(st, M));

    // the fins, built around their hinge (local: +x radial out, +y up, +z tangential) for the animation
    const prof = [[0.98, 2.8], [1.18, 3.2], [1.31, 3.75], [1.37, 4.3], [1.33, 4.85], [1.16, 5.35], [0.86, 5.82], [0.46, 6.18], [0.0, 6.4]];
    const curve = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y)));
    const NT = 40, prf = curve.getPoints(NT);              // t = i / NT from the fin's foot to its tip
    const W = (t) => 0.7 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06)), 0.62) + 0.02;   // half-width (rad)
    const surf = (t, f, off = 0) => {                       // point on the bud surface, f in [-1, 1] across the fin
      const i = Math.min(NT, Math.max(0, t * NT)), i0 = Math.floor(i), i1 = Math.min(NT, i0 + 1), u = i - i0;
      const r = prf[i0].x + (prf[i1].x - prf[i0].x) * u + off, y = prf[i0].y + (prf[i1].y - prf[i0].y) * u, ph = f * W(t);
      return V(Math.cos(ph) * r - HINGE_R, y - HINGE_Y, Math.sin(ph) * r);
    };
    const nrm = (t, f) => { const a = surf(t, f), b = surf(t, f, 0.05); return b.sub(a).normalize(); };
    const PAL = [
      ['#c4302a', '#e0662a', '#f0a92c', '#f2d03b', '#e98a9e', '#b9323e', '#f07c2b', '#ffd25a'],
      ['#2050b8', '#2f8fd0', '#45b8c8', '#2c9a8a', '#7cc8e8', '#1b3f8f', '#5ab0a0', '#9ad7e6'],
      ['#9b7cc8', '#e5a3c8', '#a8d48a', '#efe38a', '#c2a6e0', '#8fd0c0', '#f2b8a0', '#b49ad8'],
    ];
    const finSteel = (k) => {
      const out = [];
      // ribs: flat straps across the fin, wide face along the surface normal
      for (let j = 1; j <= 17; j++) {
        const t = 0.035 + j / 18.5 * 0.93, pts = [];
        for (let i = 0; i <= 6; i++) pts.push(surf(t, -1 + 2 * i / 6, 0.012));
        const nn = nrm(t, 0);
        out.push(col(sweep(pts, () => nn, () => rectSec(0.05, 0.011), { capA: false, capB: false }), STEEL));
      }
      // longitudinal rods and the two rim bars, the spine bar down the middle
      for (const f of [-0.66, -0.33, 0.33, 0.66]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(surf(0.02 + i / 12 * 0.96, f, -0.01)); out.push(col(sweep(pts, () => V(0, 1, 0), () => roundSec(0.007, 4)), STEEL2)); }
      for (const f of [-1, 1]) { const pts = []; for (let i = 0; i <= 18; i++) pts.push(surf(i / 18 * 0.995, f, 0.005)); out.push(col(sweep(pts, (i) => nrm(i / 18 * 0.995, f), () => rectSec(0.05, 0.012)), STEEL)); }
      { const pts = []; for (let i = 0; i <= 18; i++) pts.push(surf(0.005 + i / 18 * 0.99, 0, 0.0)); out.push(col(sweep(pts, (i) => nrm(0.005 + i / 18 * 0.99, 0), () => rectSec(0.075, 0.014)), STEEL)); }
      // the link from the fin's foot in to the hub, and its clevis
      const foot = surf(0.02, 0, -0.02);
      out.push(col(sweep([foot, V(-HINGE_R + 0.12, 3.5 - HINGE_Y, 0)], () => V(0, 0, 1), () => rectSec(0.04, 0.018)), STEEL2));
      return out;
    };
    const finGlass = (k) => {
      const out = [], pal = PAL[k];
      let ci = k * 3;
      for (const f of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          const t0 = 0.5 + j * 0.047, t1 = t0 + 0.062, tm = (t0 + t1) / 2;
          const a = surf(t0, f, 0.03), b = surf(t1, f, 0.03), c = surf(tm, f * 1.17, 0.03), d = surf(tm, f * 0.83, 0.03);
          const nn = nrm(tm, f), th = nn.clone().multiplyScalar(0.006);
          const R = raw(), A = a.toArray(), B = b.toArray(), C = c.toArray(), D = d.toArray();
          const Ab = a.clone().sub(th).toArray(), Bb = b.clone().sub(th).toArray(), Cb = c.clone().sub(th).toArray(), Db = d.clone().sub(th).toArray();
          R.quad(A, C, B, D, nn.toArray()); R.quad(Ab, Cb, Bb, Db, nn.clone().negate().toArray());
          const side = (p, q, pb, qb) => { const m = new THREE.Vector3().fromArray(p).add(new THREE.Vector3().fromArray(q)).multiplyScalar(0.5).sub(surf(tm, f, 0.03)).normalize(); R.quad(p, q, qb, pb, m.toArray()); };
          side(A, C, Ab, Cb); side(C, B, Cb, Bb); side(B, D, Bb, Db); side(D, A, Db, Ab);
          out.push(col(R.geo(), pal[ci++ % pal.length]));
        }
      }
      return out;
    };
    // merged fin geometry per material, with per-fin vertex ranges and the hinge transform of each fin
    const finMesh = (make) => {
      const parts = [], ranges = [];
      let count = 0;
      AZ.forEach((az, k) => {
        const gs = make(k).map(g => g.index ? g.toNonIndexed() : g);
        const n = gs.reduce((s, g) => s + g.attributes.position.count, 0);
        ranges.push([count, n]); count += n; parts.push(...gs);
      });
      return { parts, ranges };
    };
    grasp.M = M; grasp.AZ = AZ; grasp.HR = HINGE_R; grasp.HY = HINGE_Y;
    grasp.steelParts = finMesh(finSteel); grasp.glassParts = finMesh(finGlass);
    kit.collideCircle(G.x, G.z, 0.95, 0.3);
    for (const az of AZ) { const p = V(Math.cos(az) * 0.4, 0, Math.sin(az) * 0.4).applyMatrix4(M); kit.collideCircle(p.x, p.z, 0.14, 4); }
    kit.collideCircle(G.x, G.z, 0.3, 1.5);
  }

  // rough split stone: a subdivided box whose vertices are pushed about by a hash of their position (so shared
  // corners move together), the bottom kept flat; flat-shaded
  const rough = (w, h, d, amp = 0.05, segs = [3, 3, 3], keepTop = false) => {
    let g = new THREE.BoxGeometry(w, h, d, ...segs).translate(0, h / 2, 0);
    const p = g.attributes.position;
    const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < p.count; i++) {
      const x = +p.getX(i).toFixed(4), y = +p.getY(i).toFixed(4), z = +p.getZ(i).toFixed(4);
      if (y < 1e-4 || (keepTop && y > h - 1e-4)) continue;
      p.setXYZ(i, x + (hsh(x, y, z) - 0.5) * amp * 2, y + (hsh(z, x, y) - 0.5) * amp * (y > h - 1e-4 ? 2 : 1), z + (hsh(y, z, x) - 0.5) * amp * 2);
    }
    g = g.toNonIndexed(); g.computeVertexNormals();
    return g;
  };
  yield;

  // =====================================================================================================
  // 2. Structural Mechanics, west of the Medical Sciences Building, facing the Mathews Avenue walk
  // =====================================================================================================
  {
    const L = S('chem');
    const HX = 156.6, HZ = -108.0;
    const M = FR(HX, HZ, 0, 1);        // local +z = west (toward the viewer), local +x = south (viewer's right)
    const PH = 0.5;                    // limestone cube
    L.stone.push(...apply([col(rough(1.0, PH, 0.8, 0.004, [1, 1, 1]), '#d9d3c4').translate(0, 0, 0)], M));
    L.stone.push(...apply([col(kit.box(1.5, 0.04, 1.3, 0, 0, 0), '#6b5a48')], M));     // mulch skirt
    // hand outline in the plate's plane (x right, y up from the plinth top); thumb toward -x
    const F = [   // fingers: base x, base y, tip y, half width, lean
      [0.185, 0.93, 1.42, 0.047, 0.03], [0.07, 0.97, 1.6, 0.052, 0.01], [-0.05, 0.97, 1.7, 0.054, -0.01], [-0.17, 0.95, 1.6, 0.052, -0.03],
    ];
    const outline = (grow, dx, dy) => {
      const sh = new THREE.Shape(), P = [];
      const add = (x, y) => P.push([x + dx, y + dy]);
      add(0.17 + grow, -0.0); add(0.19 + grow, 0.42); add(0.27 + grow, 0.62); add(0.265 + grow, 0.9);
      for (const [bx, by, ty, hw, ln] of F) {
        const w = hw + grow;
        add(bx + w + ln * 0.2, by + 0.02); add(bx + w + ln, ty - w);
        for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; add(bx + ln + Math.cos(a) * w, ty - w + Math.sin(a) * (w + grow)); }
        add(bx - w + ln, ty - w); add(bx - w + ln * 0.2, by + 0.02);
      }
      // thumb, spread out to the left and up
      add(-0.255 - grow, 0.86); add(-0.33 - grow, 0.93); add(-0.43 - grow, 1.08);
      for (let k = 0; k <= 6; k++) { const a = Math.PI * 0.75 + k / 6 * Math.PI; add(-0.47 + Math.cos(a) * (0.05 + grow), 1.11 + Math.sin(a) * (0.05 + grow)); }
      add(-0.41 + grow, 1.0); add(-0.33 + grow, 0.8); add(-0.28 - grow, 0.56); add(-0.22 - grow, 0.42); add(-0.17 - grow, 0.0);
      sh.moveTo(...P[0]); for (let i = 1; i < P.length; i++) sh.lineTo(...P[i]);
      return sh;
    };
    // the stainless "X-ray": the hand's outline and its bones drawn as narrow cut steel bars, set behind the bronze
    // and shifted toward the thumb, the forearm lines running down to the plinth
    {
      const dx = -0.2, dy = -0.06, Pl = [], SSc = '#bdb5a3';
      const bar = (pts, closed, w = 0.026) => {
        const vs = pts.map(([x, y]) => V(x + dx, PH + y + dy, -0.05));
        if (closed) vs.push(vs[0].clone(), vs[1].clone());
        Pl.push(col(sweep(vs, () => V(0, 0, 1), () => rectSec(0.018, w), { capA: !closed, capB: !closed }), SSc));
      };
      const P = outline(0, 0, 0).getPoints(1);
      bar(P.map(p => [p.x, p.y]).filter(p => p[1] > 0.02), false);
      const loop = (ax, ay, bx, by, r, n = 10) => {
        const a = Math.atan2(by - ay, bx - ax), pts = [];
        for (let k = 0; k <= n; k++) { const t = a - Math.PI / 2 + k / n * Math.PI; pts.push([bx + Math.cos(t) * r, by + Math.sin(t) * r]); }
        for (let k = 0; k <= n; k++) { const t = a + Math.PI / 2 + k / n * Math.PI; pts.push([ax + Math.cos(t) * r, ay + Math.sin(t) * r]); }
        bar(pts, true, 0.016);
      };
      for (const [bx, by, ty, hw, ln] of F) {
        const L0 = by - 0.06, Lt = ty - 0.035, seg = (Lt - L0) / 3;
        for (let k = 0; k < 3; k++) { const y0 = L0 + seg * k + 0.022, y1 = L0 + seg * (k + 1) - 0.022, x0 = bx + ln * (y0 - by) / (ty - by), x1 = bx + ln * (y1 - by) / (ty - by); loop(x0, y0, x1, y1, hw * (0.5 - k * 0.07), 3); }
        loop(bx * 0.8, 0.56, bx * 0.97, by - 0.1, 0.028, 3);
      }
      loop(-0.235, 0.62, -0.3, 0.8, 0.03, 3); loop(-0.34, 0.86, -0.39, 0.97, 0.026, 3); loop(-0.415, 1.03, -0.455, 1.09, 0.022, 3);
      for (const [x, y, r] of [[-0.12, 0.47, 0.032], [-0.04, 0.46, 0.03], [0.04, 0.47, 0.03], [0.12, 0.48, 0.03], [-0.08, 0.39, 0.03], [0.0, 0.385, 0.03], [0.08, 0.39, 0.03]]) {
        const pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7 * TAU; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r * 0.8]); } bar(pts.slice(0, 7), true, 0.014);
      }
      loop(-0.09, -0.02, -0.07, 0.33, 0.035, 3); loop(0.06, -0.02, 0.08, 0.33, 0.03, 3);    // radius, ulna
      L.metal.push(...apply(Pl, M));
    }
    // the bronze: fingers, the top of the palm and the forearm, cut away diagonally above the thumb
    {
      const B = [], BR = '#2d2520';
      const sh = new THREE.Shape();
      const pp = [[0.02, 0], [0.19, 0], [0.205, 0.42], [0.262, 0.6], [0.258, 0.95], [-0.225, 0.97], [-0.255, 0.84], [0.0, 0.5]];
      sh.moveTo(...pp[0]); for (let i = 1; i < pp.length; i++) sh.lineTo(...pp[i]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.028, bevelSegments: 2, curveSegments: 4 });
      B.push(col(g.translate(0, PH, -0.035), BR));
      for (const [bx, by, ty, hw, ln] of F) {
        const a = V(bx + ln * 0.1, PH + by - 0.05, 0), b = V(bx + ln, PH + ty - hw * 0.9, 0.005);
        const k1 = a.clone().lerp(b, 0.42), k2 = a.clone().lerp(b, 0.72);
        B.push(col(limb(a, k1, hw * 1.05, hw * 0.98, 8), BR), col(limb(k1, k2, hw * 0.98, hw * 0.92, 8), BR), col(limb(k2, b, hw * 0.92, hw * 0.86, 8), BR));
        B.push(col(ball(b, hw * 0.86, 8, 5), BR));
        for (const [k, r] of [[k1, 1.02], [k2, 0.95]]) B.push(col(ell(hw * r, hw * 0.75, hw * r * 1.02, k.x, k.y, k.z + 0.006, 8, 5), BR));
        B.push(col(ell(hw * 1.1, hw * 0.9, hw * 1.1, a.x, a.y + 0.02, 0.025, 8, 5), BR));    // knuckle
      }
      L.metal.push(...apply(B, M));
    }
    kit.collideBox(HX, HZ, 0.85, 1.05, 0, 2.3);
    kit.tree(157.4, 0, -105.6, 14, 'oak');
  }

  // =====================================================================================================
  // 3. Illinois Split, on the paver plaza between the Medical Sciences Building and the Chemical and Life
  //    Sciences Lab (x along the plaza, east; local +z south, toward the walk the photo was taken from)
  // =====================================================================================================
  {
    const L = S('chem');
    const PX = 191.4, PZ = -81.75;
    const M = TR(PX, 0, PZ);
    const PINK = ['#a8786c', '#b08276', '#9e6f64', '#b98c7f'], GRN = '#5e9a82';
    const pk = () => PINK[Math.floor(rnd() * PINK.length)];
    const P = [], Br = [];
    // plaza: brick-toned pavers in a concrete edge
    P.push(col(kit.box(9.6, GROUND.over, 5.5, 0, 0, 0), '#b4ab9e'), col(kit.box(9.2, GROUND.on(GROUND.over), 5.1, 0, 0, 0), '#a59383'));
    // west block with the green bronze column
    P.push(col(rough(0.78, 1.05, 0.62, 0.05).rotateY(0.12).translate(-1.5, 0.07, 0.05), pk()));
    Br.push(col(cyl(0.125, 0.135, 1.62, -1.5, 1.08, 0.05, 16), GRN), col(cyl(0.16, 0.16, 0.06, -1.5, 1.06, 0.05, 16), GRN), col(cyl(0.15, 0.125, 0.08, -1.5, 2.68, 0.05, 16), GRN));
    // big central block and its rough granite post with a round neck
    P.push(col(rough(1.3, 1.0, 1.05, 0.06).rotateY(-0.08).translate(0.3, 0.07, 0.1), pk()));
    P.push(col(rough(0.62, 1.05, 0.5, 0.05, [2, 3, 2]).translate(0.32, 1.05, 0.12), pk()));
    P.push(col(lathe([[0.2, 0], [0.19, 0.35], [0.17, 0.6], [0.2, 0.68], [0.21, 0.7]], { seg: 12 }).translate(0.32, 2.05, 0.12), PINK[1]));
    // the split lintel resting across the column and the post
    P.push(col(rough(2.85, 0.27, 0.78, 0.035, [5, 1, 2]).translate(-0.12, 0, 0).rotateZ(-0.025).translate(-0.48, 2.75, 0.08), PINK[3]));
    // low wedge slab to the east, a small block behind
    P.push(col(rough(1.75, 0.38, 1.3, 0.04, [3, 1, 3]).rotateZ(0.06).rotateY(0.18).translate(2.05, 0.07, 0.35), pk()));
    P.push(col(rough(0.42, 0.58, 0.38, 0.03).translate(1.15, 0.07, -0.55), pk()));
    // two green bronze drum seats at the edges of the plaza
    for (const [x, z] of [[-4.0, -1.6], [4.1, 1.5]]) Br.push(col(cyl(0.25, 0.25, 0.4, x, 0.07, z, 18), GRN), col(cyl(0.26, 0.26, 0.02, x, 0.46, z, 18), '#6aa78e'));
    L.stone.push(...apply(P, M)); L.metal.push(...apply(Br, M));
    for (const x of [186.4, 188.2, 190.0, 191.9]) kit.tree(x + rnd() * 0.3, 0, -86.4 - rnd() * 0.3, 4.6 + rnd(), 'conifer');
    kit.collideBox(PX - 1.5, PZ + 0.05, 0.8, 0.65, 0, 2.7); kit.collideBox(PX + 0.3, PZ + 0.1, 1.35, 1.1, 0, 3); kit.collideBox(PX + 2.05, PZ + 0.35, 1.7, 1.3, 0, 0.45);
  }

  // =====================================================================================================
  // 4. Raptor 6 ("It's unlikely we'll run out of rabbits anytime soon"), by the lab's south entrance walk
  //    (local +z east toward the walk, local +x north)
  // =====================================================================================================
  {
    const L = S('chem');
    const RXp = 217.5, RZp = -81.3;
    const M = FR(RXp, RZp, 0, -1);
    const BZ = '#8a6b3e', BZd = '#6e5230', BZl = '#a38552';
    const Pc = [], B = [];
    // mulch bed with ivy, a concrete slab and the bronze base plate
    Pc.push(col(kit.box(3.6, 0.05, 3.0, 0, 0, -0.1), '#4a3a2e'));
    { const pts = []; for (let i = 0; i < 40; i++) { const x = -1.7 + rnd() * 3.4, z = -1.5 + rnd() * 2.8; if (Math.abs(x) > 1.15 || Math.abs(z + 0.0) > 0.9) pts.push([x, z]); } const g = []; clumps(g, pts, { r0: 0.3, r1: 0.4, h: 0.36, m: M, tint: [0.8, 0.9, 0.82] }); Pc.push(...g); }
    Pc.push(col(kit.box(2.05, 0.22, 1.6, 0, 0, 0), '#bdb8ae'));
    B.push(col(kit.box(1.86, 0.05, 1.42, 0, 0.22, 0), BZd));
    const Y = 0.27;
    // the main log lying along the plate on two branch stubs, and a thicker broken branch crossing it from the
    // front-right up to a jagged, split top behind the crossing
    const log = (a, b, r0, r1) => { B.push(col(limb(a, b, r0, r1, 14), BZ)); for (const [p, q, r] of [[a, b, r0], [b, a, r1]]) B.push(col(new THREE.CircleGeometry(r * 0.97, 14).lookAt(p.clone().sub(q)).translate(p.x, p.y, p.z), BZl)); };
    log(V(-0.95, Y + 0.3, -0.12), V(0.95, Y + 0.36, 0.0), 0.17, 0.15);
    B.push(col(limb(V(-0.62, Y + 0.25, -0.1), V(-0.66, Y, -0.12), 0.06, 0.075, 8), BZ), col(limb(V(0.74, Y + 0.3, -0.02), V(0.8, Y, 0.02), 0.055, 0.07, 8), BZ));
    const b0 = V(0.5, Y + 0.17, 0.6), b1 = V(-0.08, Y + 0.86, -0.22);
    log(b0, b0.clone().lerp(b1, 0.92), 0.17, 0.15);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; const base = b1.clone().add(V(Math.cos(a) * 0.08, -0.06, Math.sin(a) * 0.08)); B.push(col(pod(base, base.clone().add(V(Math.cos(a) * 0.04 + 0.02, 0.1 + 0.07 * ((k * 7) % 3), Math.sin(a) * 0.04)), 0.045, 0.035, 6), BZl)); }
    B.push(col(limb(V(0.26, Y + 0.45, 0.27), V(0.42, Y + 0.6, 0.48), 0.05, 0.03, 8), BZ));   // a broken twig
    // the rabbit: limp, draped over the crossing toward the walk, head and forelegs hanging, a hind leg kicked out
    {
      const a = V(0.02, Y + 0.62, 0.12), b = V(-0.12, Y + 0.3, 0.42);
      B.push(col(pod(a, b, 0.14, 0.11, 10), BZl), col(ell(0.13, 0.12, 0.12, a.x + 0.04, a.y + 0.02, a.z - 0.06, 9, 6), BZl));
      const h = V(-0.16, Y + 0.14, 0.5);
      B.push(col(ell(0.075, 0.1, 0.07, h.x, h.y, h.z, 8, 6), BZl));
      for (const s of [-1, 1]) B.push(col(pod(V(h.x + s * 0.03, h.y - 0.04, h.z + 0.02), V(h.x + s * 0.07, h.y - 0.2, h.z + 0.07), 0.03, 0.014, 6), BZl));   // ears
      for (const s of [-1, 1]) B.push(col(pod(V(b.x + s * 0.06, b.y - 0.02, b.z + 0.02), V(b.x + s * 0.09, b.y - 0.26, b.z + 0.1), 0.035, 0.03, 6), BZl));  // forelegs
      B.push(col(pod(V(0.1, Y + 0.6, 0.05), V(0.36, Y + 0.42, 0.2), 0.05, 0.04, 6), BZl), col(pod(V(-0.05, Y + 0.62, 0.04), V(-0.32, Y + 0.5, 0.26), 0.05, 0.04, 6), BZl));
    }
    // the hawk: hunched on the crossing over its kill, seen in profile from the walk, head down over the rabbit, wings mantled up and back over
    // its shoulders with the primaries fanned, tail cocked up behind
    {
      const HM = mul(TR(0.25, Y + 1.12, -0.12, -1.2), new THREE.Matrix4().makeRotationX(0.22), new THREE.Matrix4().makeScale(1.3, 1.3, 1.3));
      const H = [];
      H.push(col(ell(0.2, 0.21, 0.31, 0, 0, 0, 12, 9), BZ));                                   // body
      H.push(col(ell(0.17, 0.19, 0.17, 0, -0.07, 0.17, 10, 7), BZ));                           // breast
      H.push(col(pod(V(0, -0.02, 0.22), V(0, -0.12, 0.38), 0.1, 0.09, 8), BZ));                // neck
      H.push(col(ell(0.1, 0.095, 0.12, 0, -0.14, 0.42, 10, 7), BZ));                           // head
      H.push(col(pod(V(0, -0.15, 0.52), V(0, -0.24, 0.56), 0.03, 0.025, 6), BZd));             // hooked beak
      for (const s of [-1, 1]) {
        H.push(col(ell(0.025, 0.02, 0.02, s * 0.065, -0.1, 0.48, 6, 4), BZd));                 // brow
        // mantled wing: a broad hump raised up and back from the shoulder, then the fanned primaries
        const sh = V(s * 0.14, 0.08, 0.16), tip = V(s * 0.1, 0.24, -0.52);
        H.push(col(pod(sh, tip, 0.17, 0.08, 12), BZ));
        H.push(col(ell(0.1, 0.14, 0.3, s * 0.17, 0.02, -0.02, 10, 7), BZ));
        for (let k = 0; k < 5; k++) {
          const p0 = tip.clone().lerp(sh, 0.3).add(V(0, -0.03 * k, 0.03 * k)), p1 = p0.clone().add(V(s * (0.04 + 0.03 * k), 0.1 - 0.05 * k, -0.3 + 0.03 * k));
          H.push(col(pod(p0, p1, 0.05, 0.016, 6), k % 2 ? BZl : BZ));
        }
      }
      H.push(col(pod(V(0, 0.05, -0.28), V(0.04, 0.22, -0.72), 0.09, 0.03, 8), BZd));           // tail
      for (const s of [-1, 1]) {                                                               // legs and talons
        const k = V(s * 0.09, -0.16, 0.02), f = V(s * 0.1, -0.33, 0.12);
        H.push(col(pod(k, k.clone().add(V(0, 0.08, -0.02)), 0.07, 0.07, 7), BZ), col(limb(k, f, 0.032, 0.024, 6), BZd));
        for (const d of [[-0.05, 0.05], [0, 0.07], [0.05, 0.05], [0, -0.05]]) H.push(col(limb(f, f.clone().add(V(d[0], -0.03, d[1])), 0.014, 0.008, 4), BZd));
      }
      B.push(...apply(H, HM));
    }
    L.stone.push(...apply(Pc, M)); L.metal.push(...apply(B, M));
    kit.collideBox(RXp, RZp, 2.05, 1.6, 0, 1.5);
  }

  // =====================================================================================================
  // 5. The Landing: the round stone artwork in the courtyard on the north side of the Chemical and Life
  //    Sciences Lab (outline from OSM): a disc of split limestone paving inside a ring of rough stone seats
  // =====================================================================================================
  {
    const L = S('chem');
    const ring = [[230.36, -103.0], [229.41, -102.38], [228.32, -102.09], [227.21, -102.16], [226.16, -102.58], [225.29, -103.29], [224.71, -104.24], [224.43, -105.32], [224.53, -106.44], [225.02, -107.56], [225.86, -108.43], [226.96, -108.97], [228.18, -109.11], [229.37, -108.84], [230.39, -108.17], [231.13, -107.2], [231.48, -106.04], [231.45, -104.92], [231.06, -103.87]];
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const R0 = ring.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cz), 0) / ring.length;
    const P = [];
    P.push(col(kit.extrude(ring, 0, 0.06), '#c4bba8'));
    // flagstone joints: concentric bands of slightly varied stone
    for (let k = 0; k < 3; k++) {
      const r1 = R0 * (0.3 + k * 0.23), r0 = r1 - 0.62;
      const n = 8 + k * 6;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU + 0.02, a1 = (i + 1) / n * TAU - 0.02, R = raw();
        const q = (r, a) => [cx + Math.cos(a) * r, 0.065, cz + Math.sin(a) * r];
        for (let j = 0; j < 3; j++) { const b0 = a0 + (a1 - a0) * j / 3, b1 = a0 + (a1 - a0) * (j + 1) / 3; R.quad(q(r0 + 0.02, b0), q(r1 - 0.02, b0), q(r1 - 0.02, b1), q(r0 + 0.02, b1), [0, 1, 0]); }
        const sh = ['#cfc6b2', '#bdb39f', '#c8bea8', '#b8ae9a'][Math.floor(rnd() * 4)];
        P.push(col(R.geo(), sh));
      }
    }
    P.push(col(cyl(0.55, 0.6, 0.12, cx, 0.04, cz, 20), '#b7ad98'));
    // rough limestone seat blocks round the rim, open toward the walks on the west and north
    const nB = 9;
    for (let i = 0; i < nB; i++) {
      const a = -Math.PI * 0.65 + i / nB * TAU * 0.78;
      const w = 1.25 + rnd() * 0.35, x = cx + Math.cos(a) * (R0 - 0.45), z = cz + Math.sin(a) * (R0 - 0.45);
      P.push(col(rough(w, 0.45 + rnd() * 0.08, 0.55, 0.03, [2, 1, 1]).rotateY(-a + Math.PI / 2).translate(x, 0.04, z), ['#d3ccb9', '#c9c0aa', '#ddd6c4'][i % 3]));
      kit.collideBox(x, z, w * 0.9, 0.5, a + Math.PI / 2, 0.5);
    }
    L.stone.push(...P);
  }

  // =====================================================================================================
  // 6. Hallene Gateway (OSM outline 11.1 x 3.7 m), facing north-east to the corner of Lincoln and Illinois.
  //    Local frame: +x along the gateway, front (columns, inscription) toward local -z, the fountain behind (+z).
  // =====================================================================================================
  const HG = { x: 624.56, z: -142.54, ux: 0.681, uz: 0.732 };
  yield;
  {
    const L = S('alumni');
    const M = FR(HG.x, HG.z, HG.ux, HG.uz);
    const Bk = [], St = [], Pn = [], Mt = [];
    const HW = 5.45, AO = 1.54, SPR = 6.45, TOP = 13.4, BR = 10.45, Z0 = -0.35, Z1 = 1.87;
    const LS = '#c2b9a6', LS2 = '#b3a993', LSd = '#a39a86';
    // brick: two tall towers joined by an arched wall
    {
      const sh = new THREE.Shape();
      sh.moveTo(-HW, 0); sh.lineTo(-AO, 0); sh.lineTo(-AO, SPR); sh.absarc(0, SPR, AO, Math.PI, 0, true);
      sh.lineTo(AO, 0); sh.lineTo(HW, 0); sh.lineTo(HW, TOP); sh.lineTo(AO, TOP); sh.lineTo(AO, BR); sh.lineTo(-AO, BR); sh.lineTo(-AO, TOP); sh.lineTo(-HW, TOP); sh.lineTo(-HW, 0);
      Bk.push(col(new THREE.ExtrudeGeometry(sh, { depth: Z1 - Z0, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, Z0), '#7a4136'));
      // rowlock brick arch rings, front and back, and the dark brick plinth course
      for (const [z, s] of [[Z0 - 0.025, 1], [Z1 + 0.025, 1]]) {
        const ring = new THREE.Shape(); ring.absarc(0, SPR, AO + 0.34, Math.PI, 0, true); ring.lineTo(AO, SPR); ring.absarc(0, SPR, AO, 0, Math.PI, false); ring.lineTo(-AO - 0.34, SPR);
        Bk.push(col(slab(ring, 0.05, 16).translate(0, 0, z), '#63342b'));
        for (const sx of [-1, 1]) Bk.push(col(kit.box(0.34, SPR, 0.05, sx * (AO + 0.17), 0, z), '#683229'));
      }
      // limestone caps on the towers
      for (const sx of [-1, 1]) St.push(col(kit.box(HW - AO + 0.12, 0.16, Z1 - Z0 + 0.12, sx * (HW + AO) / 2, TOP, (Z0 + Z1) / 2), LS2));
      St.push(col(kit.box(2 * AO, 0.14, Z1 - Z0 + 0.06, 0, BR, (Z0 + Z1) / 2), LS2));
    }
    // the sandstone portico
    const CX = [-3.66, -2.38, 2.38, 3.66], CZ = -1.12;
    for (const s of [-1, 1]) {
      St.push(col(kit.box(2.72, 0.16, 1.62, s * 3.02, 0, -1.11), LSd));               // footing course
      St.push(col(kit.box(2.6, 0.78, 1.5, s * 3.02, 0.14, -1.1), LS));                // plinth block
      St.push(col(kit.box(2.7, 0.1, 1.6, s * 3.02, 0.86, -1.12), LS2));               // its moulded cap
    }
    Pn.push(col(kit.box(0.82, 0.32, 0.03, -3.02, 0.36, -1.865), '#cbbf9f'));         // the A.D. 1871 stone
    const capital = (x, z, w, flat) => {
      const out = [];
      if (!flat) out.push(col(lathe([[0.29, 0], [0.3, 0.06], [0.31, 0.3], [0.35, 0.55], [0.39, 0.7], [0.41, 0.76]], { seg: 12 }).translate(x, 7.94, z), LS));
      else out.push(col(kit.box(w, 0.76, 0.16, x, 7.94, z + 0.02), LS));
      // two rows of acanthus leaves curling out, volutes at the corners, the abacus
      const n = flat ? 3 : 5;
      for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
        const a = flat ? 0 : (i + row * 0.5) / n * TAU, rr = 0.3 + row * 0.03;
        const bx = flat ? x + (i - 1) * w / 3.2 : x + Math.cos(a) * rr, bz = flat ? z - 0.1 : z + Math.sin(a) * rr;
        const ox = flat ? 0 : Math.cos(a) * 0.12, oz = flat ? -0.1 : Math.sin(a) * 0.12;
        out.push(col(pod(V(bx, 7.98 + row * 0.24, bz), V(bx + ox, 8.3 + row * 0.26, bz + oz), flat ? 0.085 : 0.12, 0.04, 5), LS2));
      }
      if (!flat) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; out.push(col(ell(0.07, 0.08, 0.07, x + Math.cos(a) * 0.41, 8.6, z + Math.sin(a) * 0.41, 6, 5), LS2)); }
      out.push(col(kit.box(flat ? w + 0.12 : 0.96, 0.12, flat ? 0.3 : 0.96, x, 8.7, flat ? z - 0.02 : z), LS));
      return out;
    };
    for (const x of CX) {
      St.push(col(kit.box(0.84, 0.12, 0.84, x, 0.96, CZ), LS2));
      St.push(col(lathe([[0.41, 0], [0.42, 0.06], [0.37, 0.12], [0.355, 0.15], [0.385, 0.2], [0.34, 0.27], [0.33, 0.32]], { seg: 12 }).translate(x, 1.08, CZ), LS2));
      St.push(col(lathe([[0.33, 0], [0.336, 1.8], [0.325, 3.8], [0.3, 5.6], [0.288, 6.54]], { seg: 14 }).translate(x, 1.4, CZ), LS));
      St.push(...capital(x, CZ, 0, false));
      // pilaster behind each column on the brick face
      St.push(col(kit.box(0.6, 6.98, 0.12, x, 0.96, Z0 - 0.06), LS2));
      St.push(...capital(x, Z0 - 0.06, 0.6, true));
    }
    // entablature: three-fascia architrave, frieze lettered LEARNING & LABOR, cornice
    const EW = 8.76;
    St.push(col(kit.box(EW, 0.16, 1.17, 0, 8.82, (Z0 - 1.52) / 2), LS), col(kit.box(EW, 0.17, 1.2, 0, 8.98, (Z0 - 1.55) / 2), LS), col(kit.box(EW, 0.17, 1.23, 0, 9.15, (Z0 - 1.58) / 2), LS));
    St.push(col(kit.box(EW + 0.06, 0.06, 1.27, 0, 9.32, (Z0 - 1.62) / 2), LS2));
    St.push(col(kit.box(EW - 0.04, 0.48, 1.2, 0, 9.38, (Z0 - 1.55) / 2), LS));
    {
      const prof = [[Z0, 9.86], [-1.62, 9.86], [-1.68, 9.92], [-1.74, 9.96], [-1.77, 10.0], [-1.96, 10.05], [-1.99, 10.1], [-1.99, 10.27], [-2.03, 10.31], [-2.04, 10.42], [Z0, 10.42]];
      const sh = new THREE.Shape(); sh.moveTo(prof[0][0], prof[0][1]); for (let i = 1; i < prof.length; i++) sh.lineTo(prof[i][0], prof[i][1]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: EW + 0.3, bevelEnabled: false }).rotateY(-Math.PI / 2).translate((EW + 0.3) / 2, 0, 0);
      St.push(col(g, LS));
      for (let i = 0; i < 34; i++) St.push(col(kit.box(0.11, 0.09, 0.08, -EW / 2 + 0.12 + i * (EW - 0.24) / 33, 9.95, -1.73), LS2));   // dentils
    }
    Pn.push(col(word('LEARNING & LABOR', V(0, 9.5, -1.55), V(-1, 0, 0), V(0, 0, -1), 0.25, 0.004, 0.13), '#655b4c'));
    // balustrade: a plinth course, pedestals over the columns with ball finials, turned balusters and a rail
    St.push(col(kit.box(EW, 0.13, 1.5, 0, 10.42, -1.1), LS2));
    for (const x of CX) {
      St.push(col(kit.box(0.62, 0.78, 0.62, x, 10.55, CZ), LS), col(kit.box(0.72, 0.1, 0.72, x, 11.33, CZ), LS2));
      St.push(col(kit.box(0.38, 0.44, 0.02, x, 10.72, CZ - 0.32), LSd));
      St.push(col(lathe([[0.2, 0], [0.2, 0.05], [0.12, 0.1], [0.1, 0.18], [0.19, 0.28], [0.23, 0.42], [0.2, 0.56], [0.12, 0.64], [0.05, 0.73], [0.012, 0.8]], { seg: 10 }).translate(x, 11.43, CZ), LS2));
    }
    const baluster = lathe([[0.075, 0], [0.05, 0.09], [0.088, 0.31], [0.045, 0.51], [0.066, 0.56], [0.066, 0.61]], { seg: 6 });
    for (const [x0, x1] of [[-2.05, 2.05], [-3.33, -2.71], [2.71, 3.33]]) {
      const n = Math.max(2, Math.round((x1 - x0) / 0.25));
      for (let i = 0; i <= n; i++) St.push(col(baluster.clone().translate(x0 + (x1 - x0) * i / n, 10.55, CZ), LS));
      St.push(col(kit.box(x1 - x0 + 0.26, 0.12, 0.3, (x0 + x1) / 2, 11.16, CZ), LS2));
    }
    // bronze plaques on the back of the towers (HALLENE GATEWAY PLAZA, THE PORTAL FROM UNIVERSITY HALL)
    for (const s of [-1, 1]) {
      const x = s * 3.5, z = Z1 + 0.012;
      Mt.push(col(kit.box(0.62, 0.84, 0.02, x, 1.25, z), s < 0 ? '#5a4831' : '#4c3d2a'));
      Mt.push(col(kit.box(0.66, 0.88, 0.012, x, 1.23, z - 0.004), '#b08d4e'));
      for (let k = 0; k < 9; k++) Mt.push(col(kit.box(k < 3 ? 0.4 : 0.48, k < 3 ? 0.045 : 0.018, 0.006, x, 1.92 - k * (k < 3 ? 0.07 : 0.055) - (k >= 3 ? 0.08 : 0), z + 0.012), '#a8895a'));
    }
    // round paver plaza, lilies along the plinths, low brick walls with stone coping either side
    {
      const disk = (r0, r1, y1, hex, n = 64) => St.push(col(r0 > 0 ? annulus(r0, r1, 0, y1, n) : disc(r1, 0, y1, n), hex));
      disk(0, 7.1, GROUND.over, '#a9a094'); disk(6.85, 7.25, GROUND.on(GROUND.over), '#8d8478');
      const pl = [];
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tuft(pl, s * (1.85 + i * 0.47), -2.15 - rnd() * 0.2, 0.62, '#4f7a32', 9);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tuft(pl, s * (4.55 + rnd() * 0.3), -1.9 + i * 0.5, 0.6, '#4f7a32', 8);
      clumps(pl, Array.from({ length: 12 }, (_, i) => [(-1 + (i % 2) * 2) * (2.1 + (i >> 1) * 0.42), -2.25]), { r0: 0.12, r1: 0.16, h: 2.0, flowers: ['#e8a628', '#f0b93a', '#e39a22'], y: 0.03, nf: 4, fs: 0.05, bush: false });
      Pn.push(...pl);
      for (const s of [-1, 1]) {
        const x0 = s * 7.6, x1 = s * 13.0, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
        Bk.push(col(kit.box(w, 0.95, 0.42, cx, 0, 4.0), '#7a4136'));
        St.push(col(kit.box(w + 0.08, 0.1, 0.52, cx, 0.95, 4.0), LS2));
        kit.collideBox(...(() => { const p = V(cx, 0, 4.0).applyMatrix4(M); return [p.x, p.z]; })(), w, 0.45, Math.atan2(HG.uz, HG.ux), 1.05);
        const gr = []; for (let i = 0; i < 10; i++) tuft(gr, cx - w / 2 + 0.4 + i * (w - 0.8) / 9, 3.5, 0.9, '#8a9a5a', 10); Pn.push(...gr);
      }
    }
    // colliders: towers, plinths with their columns
    const wp = (x, z) => V(x, 0, z).applyMatrix4(M), ang = Math.atan2(HG.uz, HG.ux);
    for (const s of [-1, 1]) {
      let p = wp(s * (HW + AO) / 2, (Z0 + Z1) / 2); kit.collideBox(p.x, p.z, HW - AO, Z1 - Z0, ang, TOP);
      p = wp(s * 3.02, -1.11); kit.collideBox(p.x, p.z, 2.72, 1.62, ang, 8.8);
    }
    L.brick.push(...apply(Bk, M)); L.stone.push(...apply(St, M)); L.paint.push(...apply(Pn, M)); L.metal.push(...apply(Mt, M));

    // the UNIVERSITY / of ILLINOIS walls flanking the walk in from the corner of Lincoln and Illinois
    {
      const W = [], Ws = [], Wp = [];
      for (const s of [-1, 1]) {
        const x0 = s * 1.9, x1 = s * 7.6, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0), z = -40;
        W.push(col(kit.box(w, 0.92, 0.45, cx, 0, z), '#7a4136'), col(kit.box(0.5, 1.12, 0.55, x0 + s * 0.05, 0, z), '#6c362c'), col(kit.box(0.5, 1.12, 0.55, x1 - s * 0.05, 0, z), '#6c362c'));
        Ws.push(col(kit.box(w + 0.1, 0.09, 0.55, cx, 0.92, z), LS2), col(kit.box(0.6, 0.09, 0.65, x0 + s * 0.05, 1.12, z), LS2), col(kit.box(0.6, 0.09, 0.65, x1 - s * 0.05, 1.12, z), LS2));
        Ws.push(col(word(s > 0 ? 'UNIVERSITY' : 'OF ILLINOIS', V(cx, 0.36, z - 0.226), V(-1, 0, 0), V(0, 0, -1), 0.27, 0.006, 0.15), '#efe8d8'));
        if (s < 0) { Wp.push(col(kit.box(0.34, 0.4, 0.02, x1 + 0.75, 0.32, z - 0.235), '#13294b')); Wp.push(col(kit.box(0.2, 0.28, 0.01, x1 + 0.75, 0.38, z - 0.25), '#e84a27')); }
        // red begonias in a bed in front of each wall
        Ws.push(col(kit.box(w + 0.6, 0.06, 1.1, cx, 0, z - 0.85), '#4a3a2e'));
        const fl = []; for (let i = 0; i < 24; i++) fl.push([cx - w / 2 + 0.2 + (i + rnd() * 0.6) / 24 * (w - 0.4), z - 0.5 - (i % 2) * 0.4 - rnd() * 0.15]);
        clumps(Wp, fl, { r0: 0.17, r1: 0.22, h: 0.5, flowers: ['#c8202a', '#d9302e', '#b51d2a'], y: 0.05, m: M, nf: 9, fs: 0.032 });
        const p = V(cx, 0, z).applyMatrix4(M); kit.collideBox(p.x, p.z, w, 0.5, ang, 1.1);
      }
      L.brick.push(...apply(W, M)); L.stone.push(...apply(Ws, M)); L.paint.push(...apply(Wp, M));
    }
  }
  yield;

  // =====================================================================================================
  // 7. Alumni Center Fountain: a round basin (OSM outline), a tall central plume and a ring of jets, a paver ring
  //    and a curved seat wall with planting on its west side
  // =====================================================================================================
  const FT = { x: 591.95, z: -111.0, r: 6.5 };
  {
    const L = S('alumni');
    const M = TR(FT.x, 0, FT.z);
    const St = [], Pn = [];
    St.push(col(annulus(FT.r - 0.42, FT.r, 0, 0.46, 56), '#cdc5b3'));
    St.push(col(annulus(FT.r - 0.46, FT.r + 0.05, 0.46, 0.52, 56), '#d8d1c0'));
    St.push(col(disc(FT.r - 0.4, -0.02, 0.06, 48), '#56656a'));
    St.push(col(annulus(FT.r + 0.05, 12.3, 0, 0.03, 56), '#ada496'));
    // jet nozzles ring and the central jet's bronze crown
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; St.push(col(cyl(0.08, 0.1, 0.38, Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, 8), '#6f6a60')); }
    St.push(col(cyl(0.32, 0.4, 0.4, 0, 0, 0, 16), '#6f6a60'));
    // seat wall and planting on the west side, between the basin and the ring walk
    {
      const a0 = Math.PI * 0.62, a1 = Math.PI * 1.38, n = 28;
      const arc = (r0, r1, y0, y1, hex) => {
        const R = raw();
        for (let i = 0; i < n; i++) {
          const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
          const p = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
          R.quad(p(r0, t0, y1), p(r1, t0, y1), p(r1, t1, y1), p(r0, t1, y1), [0, 1, 0]);
          R.quad(p(r0, t0, y0), p(r0, t1, y0), p(r0, t1, y1), p(r0, t0, y1), [-Math.cos((t0 + t1) / 2), 0, -Math.sin((t0 + t1) / 2)]);
          R.quad(p(r1, t0, y0), p(r1, t1, y0), p(r1, t1, y1), p(r1, t0, y1), [Math.cos((t0 + t1) / 2), 0, Math.sin((t0 + t1) / 2)]);
        }
        for (const t of [a0, a1]) { const q = (r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], nn = [-Math.sin(t) * (t === a0 ? -1 : 1), 0, Math.cos(t) * (t === a0 ? -1 : 1)]; R.quad(q(r0, y0), q(r1, y0), q(r1, y1), q(r0, y1), nn); }
        return col(R.geo(), hex);
      };
      St.push(arc(8.6, 9.05, 0, 0.42, '#c8c0ae'), arc(8.55, 9.1, 0.42, 0.48, '#d6cfbd'));
      St.push(arc(9.05, 11.7, 0, 0.12, '#4a3a2e'));
      const pts = []; for (let i = 0; i < 46; i++) { const t = a0 + 0.05 + rnd() * (a1 - a0 - 0.1), r = 9.4 + rnd() * 2.0; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
      clumps(Pn, pts, { r0: 0.32, r1: 0.5, h: 0.75, y: 0.11, m: M });
      for (let i = 0; i < 10; i++) { const t = a0 + 0.08 + i / 9 * (a1 - a0 - 0.16); tuft(Pn, Math.cos(t) * 11.2, Math.sin(t) * 11.2, 0.85, '#8b9a58', 10); }
      for (let i = 0; i < 5; i++) { const t = a0 + 0.12 + i / 4 * (a1 - a0 - 0.24); kit.collideBox(FT.x + Math.cos(t) * 8.83, FT.z + Math.sin(t) * 8.83, 2.0, 0.5, t + Math.PI / 2, 0.48); }
    }
    L.stone.push(...apply(St, M)); L.paint.push(...apply(Pn, M));
    kit.collideCircle(FT.x, FT.z, FT.r, 0.5, 28);
  }

  // =====================================================================================================
  // 8. Lincoln on Lincoln: Lincoln on a slatted bench against the Alumni Center's south-east wall, beside the east
  //    entrance, on checkered pavers. Bench frame: +x along the wall (his left), +z out from the wall.
  // =====================================================================================================
  {
    const L = S('alumni');
    const A = [644.9, -87.4], Bp = [648.2, -80.5], len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
    const dx = (Bp[0] - A[0]) / len, dz = (Bp[1] - A[1]) / len, t = 6.35;
    // FR's local +z is (-dz, dx), which points into the building here; build with +x = (-dx, -dz) so +z = (dz, -dx), out
    const M = FR(A[0] + dx * t + dz * 0.62, A[1] + dz * t - dx * 0.62, -dx, -dz);
    const Pv = [], Bn = [], F = [];
    // checkered pavers: charcoal, grey, white and rose squares, a donor stone in front of the bench
    const PAV = ['#4a4a4c', '#8d8c8a', '#d9d6cf', '#b98a86', '#9c9a96'];
    for (let i = -4; i < 4; i++) for (let j = 0; j < 5; j++) {
      const c = j === 0 ? (i % 2 ? '#5a5a5c' : '#7a7976') : PAV[(i * 7 + j * 3 + 20) % PAV.length];
      Pv.push(col(kit.box(0.595, 0.04, 0.595, i * 0.6 + 0.3, 0, j * 0.6 + 0.3 - 0.62), c));
    }
    Pv.push(col(kit.box(0.5, 0.004, 0.32, -0.55, 0.04, 1.6), '#7d5a55'));
    // bench: dark cast scroll ends, warm teak slats
    const WD = '#a07a4e', CI = '#2f2722';
    for (const s of [-1, 1]) {
      const x = s * 0.86;
      Bn.push(col(limb(V(x, 0, 0.2), V(x, 0.43, 0.02), 0.025, 0.025, 6), CI), col(limb(V(x, 0, -0.28), V(x, 0.43, -0.3), 0.025, 0.025, 6), CI));
      Bn.push(col(limb(V(x, 0.43, 0.06), V(x, 0.43, -0.38), 0.025, 0.025, 6), CI), col(limb(V(x, 0.42, -0.38), V(x, 0.88, -0.5), 0.024, 0.022, 6), CI));
      const sc = []; for (let k = 0; k <= 12; k++) { const a = -Math.PI * 0.5 + k / 12 * Math.PI * 1.6; sc.push(V(x, 0.6 + Math.sin(a) * 0.1, 0.0 + Math.cos(a) * 0.1 - 0.04)); }
      Bn.push(col(sweep(sc, () => V(1, 0, 0), () => rectSec(0.05, 0.03)), CI));
      Bn.push(col(limb(V(x, 0.7, -0.05), V(x, 0.72, -0.42), 0.022, 0.022, 6), CI));
    }
    for (let k = 0; k < 3; k++) Bn.push(col(kit.box(1.8, 0.035, 0.12, 0, 0.43, 0.02 - k * 0.15), WD));
    for (let k = 0; k < 2; k++) { const y = 0.6 + k * 0.17; Bn.push(col(kit.box(1.8, 0.12, 0.035, 0, y, -0.4 - (y - 0.45) * 0.26).applyMatrix4(new THREE.Matrix4().makeRotationX(0)), WD)); }
    // Lincoln (stylised): seated at the bench's east end, right arm along the back with the hat, frock coat
    // folded beside him, left hand on his knee, long legs out
    {
      const DK = '#2d2621', VE = '#3a2f27', SL = '#6e5538', TR_ = '#33302e', SK = '#7e5d40', HR = '#241c17', BT = '#1e1a17';
      const ox = 0.42;
      const v = (x, y, z) => V(ox + x, y, z);
      // trousers: hips, thighs, shins, boots
      F.push(col(ell(0.21, 0.13, 0.22, ox, 0.55, -0.2, 12, 7), TR_));
      const hipR = v(-0.1, 0.55, -0.15), kneeR = v(-0.2, 0.56, 0.38), ankR = v(-0.36, 0.1, 0.68);
      const hipL = v(0.1, 0.55, -0.15), kneeL = v(0.17, 0.57, 0.36), ankL = v(0.18, 0.1, 0.45);
      for (const [h, k, a] of [[hipR, kneeR, ankR], [hipL, kneeL, ankL]]) F.push(col(limb(h, k, 0.1, 0.075, 10), TR_), col(ball(k, 0.075, 8, 6), TR_), col(limb(k, a, 0.072, 0.06, 10), TR_));
      F.push(col(pod(v(-0.37, 0.06, 0.62), v(-0.42, 0.05, 0.92), 0.06, 0.055, 8), BT), col(pod(v(0.18, 0.06, 0.42), v(0.2, 0.05, 0.72), 0.06, 0.055, 8), BT));
      // torso: shirt and vest, leaning back on the bench
      const MT = mul(TR(ox, 0.56, -0.26), RX(-0.12));
      F.push(...apply([col(lathe([[0.17, 0], [0.175, 0.12], [0.19, 0.3], [0.205, 0.45], [0.21, 0.52], [0.16, 0.58], [0.07, 0.62]], { seg: 14, sx: 1.08, sz: 0.66 }), SL)], MT));
      F.push(...apply([col(lathe([[0.178, 0.0], [0.182, 0.12], [0.196, 0.3], [0.205, 0.42]], { seg: 14, sx: 1.1, sz: 0.69 }), VE)], MT));
      F.push(...apply([col(pod(V(0.0, 0.61, 0.07), V(0, 0.59, 0.09), 0.05, 0.02, 6), HR)], MT));     // bow tie
      for (const s of [-1, 1]) F.push(...apply([col(ell(0.075, 0.07, 0.08, s * 0.2, 0.52, 0, 8, 6), SL)], MT));
      // head: bearded, hair swept back, turned a little to his right
      const neck = V(ox, 0.56 + 0.6, -0.24), MH = mul(new THREE.Matrix4().setPosition(ox - 0.01, 0.56 + 0.72, -0.24), RY(-0.35), RX(0.12));
      F.push(col(limb(neck, V(ox, 1.3, -0.24), 0.048, 0.045, 8), SK));
      F.push(...apply([
        col(ell(0.078, 0.11, 0.092, 0, 0.06, 0.01, 12, 9), SK),
        col(ell(0.072, 0.07, 0.07, 0, -0.03, 0.03, 10, 6), HR),                   // chin beard
        col(ell(0.084, 0.07, 0.1, 0, 0.12, -0.012, 12, 7), HR),                   // hair
        col(ell(0.014, 0.028, 0.02, 0, 0.06, 0.095, 6, 4), SK),                   // nose
        col(ell(0.013, 0.026, 0.012, -0.078, 0.06, -0.005, 6, 4), SK), col(ell(0.013, 0.026, 0.012, 0.078, 0.06, -0.005, 6, 4), SK),
      ], MH));
      // right arm along the bench back, hand down holding the upturned top hat; left arm to the knee
      const shR = V(ox - 0.22, 1.08, -0.27), elR = v(-0.42, 0.9, -0.42), hdR = v(-0.5, 0.7, -0.18);
      const shL = V(ox + 0.22, 1.08, -0.27), elL = v(0.3, 0.8, -0.18), hdL = v(0.2, 0.62, 0.22);
      for (const [sh, el, hd] of [[shR, elR, hdR], [shL, elL, hdL]]) {
        F.push(col(limb(sh, el, 0.065, 0.055, 8), SL), col(ball(el, 0.055, 8, 6), SL), col(limb(el, hd, 0.054, 0.044, 8), SL));
        F.push(col(pod(el.clone().lerp(hd, 0.95), hd.clone().add(hd.clone().sub(el).setLength(0.09)), 0.04, 0.025, 6), SK));
      }
      // the top hat, upturned, its opening toward the viewer
      {
        const H = mul(new THREE.Matrix4().setPosition(ox - 0.5, 0.62, -0.08), RX(Math.PI / 2 - 0.2), RZ(0.25));
        F.push(...apply([col(lathe([[0.001, 0.2], [0.09, 0.2], [0.092, 0.05], [0.095, 0.02], [0.16, 0.012], [0.17, 0.0], [0.15, -0.01], [0.08, -0.005]], { seg: 14 }), DK),
          col(new THREE.CircleGeometry(0.08, 14).rotateX(Math.PI / 2).translate(0, -0.004, 0), '#14110f')], H));
      }
      // the frock coat folded over the bench beside him, falling over the seat's front edge
      F.push(col(pod(v(-0.33, 0.62, -0.35), v(-0.2, 0.52, -0.1), 0.17, 0.12, 10), DK));
      F.push(col(pod(v(-0.26, 0.5, -0.05), v(-0.24, 0.12, 0.1), 0.16, 0.05, 8), DK));
    }
    L.stone.push(...apply(Pv, M)); L.paint.push(...apply(Bn, M)); L.metal.push(...apply(F, M));
    const c = V(0, 0, -0.1).applyMatrix4(M); kit.collideBox(c.x, c.z, 1.9, 0.62, Math.atan2(-dz, -dx), 1.0);
    const f = V(0.3, 0, 0.45).applyMatrix4(M); kit.collideCircle(f.x, f.z, 0.3, 0.8);
  }

  // =====================================================================================================
  // 9. Flagpoles on the circle lawn south of the Alumni Center: the US flag, Illinois, and the Alumni
  //    Association's blue flag (gold Ricker symbol in a gold eight-point star, gold stripes at the ends)
  // =====================================================================================================
  // a flag as a waving grid of coloured cells; pattern(u, v) -> hex (u along the fly from the hoist, v down)
  const flag = (out, x, z, top, w, h, pattern, nu = 16, nv = 10, dir = [1, 0]) => {
    const R = raw(), cells = new Map();
    const P = (u, v) => { const wv = Math.sin(u * 7.5 + v * 1.5) * 0.06 * u, fx = dir[0], fz = dir[1]; return [x + fx * u * w - fz * wv, top - v * h - u * u * 0.08, z + fz * u * w + fx * wv]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
      const hex = pattern((u0 + u1) / 2, (v0 + v1) / 2);
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
      const nn = n.map(q => q / l), nb = nn.map(q => -q);
      const g = raw(); g.quad(a, b, c, d, nn); g.quad(a, d, c, b, nb);
      out.push(col(g.geo(), hex));
    }
  };
  const usFlag = (u, v) => (u < 0.4 && v < 7 / 13) ? (((Math.floor(u * 40) + Math.floor(v * 26)) % 3 === 0) ? '#e8e8ee' : '#22306a') : (Math.floor(v * 13) % 2 ? '#f2f0ea' : '#b5232f');
  const ilFlag = (u, v) => { const d = Math.hypot((u - 0.5) * 1.6, v - 0.45); return d < 0.25 ? (d < 0.14 ? '#7d5a35' : '#2f6a3f') : (v > 0.78 && Math.abs(u - 0.5) < 0.3 ? '#2a3f8a' : '#f3f1ea'); };
  const alFlag = (u, v) => { if (u < 0.06 || u > 0.94) return '#d4a83a'; const dx = (u - 0.5) * 1.6, dy = v - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); const star = 0.23 + 0.09 * Math.cos(8 * a); return r < star ? (r < 0.11 ? '#13294b' : '#d4a83a') : '#1d3f8f'; };
  const pole = (out, x, z, H, r0 = 0.075, r1 = 0.045, hex = '#e4e6e6') => {
    out.push(col(cyl(r1, r0, H, x, 0, z, 10), hex), col(ball(V(x, H + 0.08, z), 0.09, 10, 7), '#d4a83a'));
    out.push(col(cyl(0.14, 0.17, 0.12, x, 0, z, 12), '#bfbab0'));
    out.push(col(limb(V(x + r0, 1.2, z), V(x + r0, H - 0.2, z), 0.004, 0.004, 3), '#d8d8d8'));     // halyard
  };
  {
    const L = S('alumni'), Pm = [], Pf = [];
    const poles = [[644.8, -98.8, 9.0, alFlag, 1.65, 1.05], [646.0, -100.2, 10.2, usFlag, 1.9, 1.0], [647.3, -98.8, 9.0, ilFlag, 1.65, 1.05]];
    for (const [x, z, H, pat, w, h] of poles) {
      pole(Pm, x, z, H);
      flag(Pf, x + 0.08, z, H - 0.12, w, h, pat, pat === usFlag ? 20 : 16, pat === usFlag ? 13 : 10, [0.8, 0.6]);
      kit.collideCircle(x, z, 0.16, 6);
    }
    Pm.push(col(disc(1.6, 0, 0.04, 28).translate(646.0, 0, -99.4), '#b7b1a6'));
    L.metal.push(...Pm); L.paint.push(...Pf);
  }
  yield;

  // =====================================================================================================
  // 10. The Class of 1909 Senior Memorial in front of Kenney Gym: an exposed-aggregate drinking fountain, a basin
  //     block under a square pavilion pierced by arches on all four sides, banded with coloured tile diamonds,
  //     a moulded cornice and a low hipped cap; and the memorial flagpole in front of the Annex
  // =====================================================================================================
  {
    const L = S('kenney');
    const MX = -70.0, MZ = -607.0;
    const M = TR(MX, 0, MZ);
    const St = [], Pn = [], Mt = [];
    const AG = '#bdb1a2', AG2 = '#c9bfb1', AGd = '#a99d8e';
    const TILE = ['#2f5f9a', '#3f8a5a', '#d2a640', '#b8473a', '#e6dcc4', '#2c7f8f'];
    St.push(col(kit.box(2.9, 0.08, 2.9, 0, 0, 0), '#b5afa5'));                       // concrete apron
    St.push(col(kit.box(1.96, 0.78, 1.96, 0, 0.06, 0), AG), col(kit.box(2.04, 0.1, 2.04, 0, 0.78, 0), AG2));
    const W = 1.72, HWp = W / 2, AW = 0.47, SP = 1.55, TOPY = 2.42, Y0 = 0.88;
    // four arched faces (front/back slabs span the full width; side slabs fill the arch heads between them)
    const face = (full) => {
      const sh = new THREE.Shape(), x0 = full ? -HWp : -AW;
      if (full) { sh.moveTo(-HWp, Y0); sh.lineTo(-AW, Y0); } else sh.moveTo(-AW, SP);
      if (full) sh.lineTo(-AW, SP);
      sh.absarc(0, SP, AW, Math.PI, 0, true);
      if (full) { sh.lineTo(AW, Y0); sh.lineTo(HWp, Y0); sh.lineTo(HWp, TOPY); sh.lineTo(-HWp, TOPY); sh.lineTo(-HWp, Y0); }
      else { sh.lineTo(AW, TOPY); sh.lineTo(-AW, TOPY); sh.lineTo(-AW, SP); }
      return sh;
    };
    const dz = HWp - AW;
    for (const [ry, full] of [[0, true], [Math.PI, true], [Math.PI / 2, false], [-Math.PI / 2, false]]) {
      St.push(col(slab(face(full), dz, 14).translate(0, 0, AW + dz / 2).rotateY(ry), AG));
    }
    St.push(col(kit.box(2 * AW, TOPY - SP - AW, 2 * AW, 0, SP + AW, 0), AGd));       // groin ceiling
    // basin and spout seen through the arches
    St.push(col(lathe([[0.001, 0], [0.42, 0.0], [0.46, 0.05], [0.47, 0.1], [0.4, 0.1], [0.2, 0.04], [0.001, 0.04]], { seg: 20 }).translate(0, Y0 - 0.02, 0), '#9d9284'));
    Mt.push(col(cyl(0.035, 0.05, 0.22, 0, Y0, 0, 8), '#6b5a44'));
    // cornice, cap, and the inscription band (SENIOR MEMORIAL 1909) over each arch
    St.push(col(kit.box(W + 0.12, 0.1, W + 0.12, 0, TOPY, 0), AG2), col(kit.box(W + 0.2, 0.08, W + 0.2, 0, TOPY + 0.1, 0), AG2));
    St.push(col(new THREE.ConeGeometry((W + 0.16) * Math.SQRT1_2, 0.42, 4, 1).rotateY(Math.PI / 4).translate(0, TOPY + 0.18 + 0.21, 0), AG));
    for (let k = 0; k < 4; k++) {
      const ry = k * Math.PI / 2, Rm = new THREE.Matrix4().makeRotationY(ry);
      // tile diamonds: round the arch, and up both corners
      const tile = (x, y, s, hex) => { const g = new THREE.PlaneGeometry(s, s).rotateZ(Math.PI / 4).translate(x, y, HWp + 0.008); Pn.push(col(g.applyMatrix4(Rm), hex)); };
      let ci = k;
      for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI, r = AW + 0.08; tile(Math.cos(a) * r, SP + Math.sin(a) * r, 0.06, TILE[ci++ % TILE.length]); }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) tile(s * (AW + 0.08), Y0 + 0.12 + i * 0.13, 0.06, TILE[ci++ % TILE.length]);
        for (let i = 0; i < 11; i++) tile(s * (HWp - 0.1), Y0 + 0.1 + i * 0.135, 0.06, TILE[(ci + i) % TILE.length]);
      }
    }
    L.stone.push(...apply(St, M)); L.paint.push(...apply(Pn, M)); L.metal.push(...apply(Mt, M));
    kit.collideBox(MX, MZ, 2.05, 2.05, 0, 3.3);
    kit.tree(-77.8, 0, -605.8, 13, 'maple'); kit.tree(-54.5, 0, -606.2, 12, 'maple');
  }
  {
    // the memorial flagpole: an ornate cast base (white) on a granite plinth, rose beds
    const L = S('kenney'), Pm = [], Pf = [], Ps = [];
    const FX = -39.9, FZ = -607.8, H = 16;
    Ps.push(col(kit.box(1.2, 0.45, 1.2, FX, 0, FZ), '#a7a29a'), col(kit.box(1.3, 0.06, 1.3, FX, 0.45, FZ), '#b8b3aa'));
    Pm.push(col(lathe([[0.42, 0], [0.43, 0.07], [0.36, 0.12], [0.34, 0.3], [0.38, 0.38], [0.27, 0.5], [0.22, 0.62], [0.2, 1.0], [0.17, 1.38], [0.14, 1.5], [0.165, 1.56], [0.12, 1.68], [0.1, 1.72]], { seg: 14 }).translate(FX, 0.51, FZ), '#dfe2e0'));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; Pm.push(col(limb(V(FX + Math.cos(a) * 0.205, 1.15, FZ + Math.sin(a) * 0.205), V(FX + Math.cos(a) * 0.17, 1.88, FZ + Math.sin(a) * 0.17), 0.018, 0.015, 4), '#eceeec')); }
    Pm.push(col(cyl(0.065, 0.1, H - 2.2, FX, 2.2, FZ, 10), '#dfe2e0'), col(ball(V(FX, H + 0.12, FZ), 0.12, 10, 7), '#d4a83a'));
    flag(Pf, FX + 0.1, FZ, H - 0.15, 2.4, 1.3, usFlag, 16, 13, [0.8, 0.6]);
    // rose beds either side
    for (const s of [-1, 1]) {
      Ps.push(col(kit.box(2.6, 0.06, 1.2, FX + s * 2.2, 0, FZ - 0.2), '#4a3a2e'));
      const pts = []; for (let i = 0; i < 12; i++) pts.push([FX + s * (1.1 + rnd() * 2.2), FZ - 0.7 + rnd() * 1.0]);
      clumps(Pf, pts, { r0: 0.22, r1: 0.3, h: 0.85, flowers: ['#c4243a', '#d8324a', '#b01e34'], y: 0.05, tint: [0.88, 0.95, 0.86], nf: 8, fs: 0.04 });
    }
    L.metal.push(...Pm); L.paint.push(...Pf); L.stone.push(...Ps);
    kit.collideBox(FX, FZ, 1.25, 1.25, 0, 2.2);
  }
  yield;

  // =====================================================================================================
  // 11. Diss-Connections, in the round raised planter at the ECE Building's west entrance on Wright Street:
  //     three stainless "wires" twisting up out of a bronze collar, each ending in a big bronze wire nut
  // =====================================================================================================
  {
    const L = S('north');
    const DX = -131.4, DZ = -797.1;
    const M = TR(DX, 0, DZ, -1.4);     // the wires spread north-south, facing Wright Street and the entrance walk
    const St = [], Mt = [], Pn = [];
    const R = 3.0;
    St.push(col(annulus(R - 0.28, R, 0, 0.46, 56), '#c9c5bc'), col(annulus(R - 0.3, R + 0.02, 0.46, 0.5, 56), '#d6d2c9'));
    St.push(col(disc(R - 0.28, 0, 0.36, 40), '#4b3d31'));
    St.push(col(cyl(1.08, 1.1, 0.25, 0, 0.3, 0, 28), '#bdb8ae'));                      // concrete pad
    Mt.push(col(lathe([[0.95, 0], [0.98, 0.05], [0.97, 0.33], [0.93, 0.4], [0.55, 0.43], [0.4, 0.43]], { seg: 32 }).translate(0, 0.55, 0), '#a8854a'));
    const Y = 0.95, SS = '#cfd3d6', BZ = '#b08a4e';
    const wires = [
      [[-0.3, Y - 0.1, 0.1], [-0.36, 1.8, 0.05], [-0.14, 2.6, 0.0], [-0.42, 3.2, 0.05], [-0.85, 3.5, 0.1], [-1.32, 3.68, 0.12]],
      [[0.0, Y - 0.1, -0.3], [0.1, 2.0, -0.26], [-0.16, 3.0, -0.2], [-0.1, 3.9, -0.16], [-0.45, 4.4, -0.2], [-0.88, 4.62, -0.24]],
      [[0.3, Y - 0.1, 0.16], [0.36, 1.9, 0.2], [0.1, 2.8, 0.15], [0.3, 3.6, 0.1], [0.62, 4.1, 0.0], [1.05, 4.32, -0.05]],
    ];
    for (const w of wires) {
      const pts = smoothPath(w.map(p => V(...p)), 22);
      Mt.push(col(sweep(pts, () => V(1, 0, 0), () => roundSec(0.14, 10)), SS));
      // the wire nut: a ribbed bronze cone, its open end over the wire's tip
      const tip = pts[pts.length - 1], dir = tip.clone().sub(pts[pts.length - 4]).normalize();
      const g = lathe([[0.24, 0], [0.285, 0.05], [0.285, 0.16], [0.265, 0.4], [0.225, 0.62], [0.16, 0.78], [0.08, 0.84], [0.001, 0.86]], { seg: 24 });
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.max(0, Math.cos(a * 8)) * (p.getY(i) > 0.12 && p.getY(i) < 0.8 ? 1 : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals();
      g.scale(1.25, 1.25, 1.25).translate(0, -0.22, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)).translate(tip.x, tip.y, tip.z);
      Mt.push(col(g, BZ));
    }
    // ornamental grasses and low shrubs in the planter
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd() * 0.2, r = 1.6 + rnd() * 0.9; tuft(Pn, Math.cos(a) * r, Math.sin(a) * r, 0.95, ['#8f9a58', '#a2a067', '#7e8c4c'][i % 3], 10); }
    for (const g of Pn) g.translate(0, 0.34, 0);
    { const pts = []; for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 1.3 + rnd() * 1.3; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } clumps(Pn, pts, { r0: 0.22, r1: 0.32, h: 0.65, y: 0.36, m: M }); }
    L.stone.push(...apply(St, M)); L.metal.push(...apply(Mt, M)); L.paint.push(...apply(Pn, M));
    kit.collideCircle(DX, DZ, R, 0.5);
  }

  // ---------------------------------------------------------------- sculptures: undo the shader's wall-base
  // darkening (the landmark shader darkens upright faces below 1.6 m as contact shading)
  const unshade = (geos) => {
    for (const g of geos) {
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      if (!c || !n) continue;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getY(i)) >= 0.8) continue;
        const t = Math.min(1, Math.max(0, p.getY(i) / 1.6)), k = 1 / (0.74 + 0.26 * t * t * (3 - 2 * t));
        c.setXYZ(i, Math.min(1, c.getX(i) * k), Math.min(1, c.getY(i) * k), Math.min(1, c.getZ(i) * k));
      }
    }
  };

  // ---------------------------------------------------------------- materials, one mesh per site and material
  const mats = {
    brick: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.88, vertexColors: true }),
    paint: kit.material({ color: '#ffffff', kind: 2, rough: 0.5, metal: 0.02, vertexColors: true }),
    metal: kit.material({ color: '#ffffff', kind: 5, rough: 0.4, metal: 0.62, vertexColors: true }),
  };
  const object = new THREE.Group();
  yield;
  for (const [name, L] of Object.entries(sites)) {
    const g = new THREE.Group(); g.name = 'site:' + name;
    for (const k of Object.keys(L)) {
      if (!L[k].length) continue;
      const gs = L[k].map(q => (q.index ? q.toNonIndexed() : q));
      for (const q of gs) if (!q.attributes.normal) q.computeVertexNormals();
      if (k === 'metal' || k === 'paint') unshade(gs.map(q => { if (!q.attributes.color) kit.tint(q, '#ffffff'); return q; }));
      const m = yield* kit.mergeSteps(gs, mats[k]); m.name = name + ':' + k; g.add(m);
    }
    object.add(g);
    yield;
  }

  // ---------------------------------------------------------------- Grasp's fins: one mesh per material, re-posed
  // around their hinges when the crank turns
  const finMeshes = [];
  for (const [parts, mat] of [[grasp.steelParts, mats.metal], [grasp.glassParts, mats.paint]]) {
    unshade(parts.parts.map(q => { if (!q.attributes.normal) q.computeVertexNormals(); return q; }));
    const m = yield* kit.mergeSteps(parts.parts, mat);
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    m.userData = { p0: Float32Array.from(pos.array), n0: Float32Array.from(nor.array), ranges: parts.ranges };
    m.geometry.boundingSphere = new THREE.Sphere(V(G.x, 4, G.z), 4.5);
    m.frustumCulled = true; m.name = 'grasp:fins';
    finMeshes.push(m); object.add(m);
  }
  const poseFins = (alpha) => {
    const mtx = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const m of finMeshes) {
      const { p0, n0, ranges } = m.userData, pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
      grasp.AZ.forEach((az, k) => {
        mtx.copy(grasp.M).multiply(new THREE.Matrix4().makeTranslation(Math.cos(az) * grasp.HR, grasp.HY, Math.sin(az) * grasp.HR)).multiply(RY(-az)).multiply(RZ(-alpha));
        nm.getNormalMatrix(mtx);
        const [s, n] = ranges[k];
        for (let i = s; i < s + n; i++) {
          v.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]).applyMatrix4(mtx); pos.setXYZ(i, v.x, v.y, v.z);
          v.set(n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]).applyMatrix3(nm).normalize(); nor.setXYZ(i, v.x, v.y, v.z);
        }
      });
      pos.needsUpdate = true; nor.needsUpdate = true;
    }
  };
  poseFins(0);

  // ---------------------------------------------------------------- the fountain's water and jets
  {
    const water = new THREE.Mesh(new THREE.CircleGeometry(FT.r - 0.4, 48).rotateX(-Math.PI / 2).translate(FT.x, 0.33, FT.z), waterMaterial());
    water.receiveShadow = true; water.name = 'fountain:water'; object.add(water);
    const jm = fogify(new THREE.MeshStandardMaterial({ color: new THREE.Color('#eef6f8'), roughness: 0.25, metalness: 0.0, transparent: true, opacity: 0.62, depthWrite: false, emissive: new THREE.Color('#2a3438') }), (shader) => {
      shader.uniforms.uTime = U.uTime;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vH; varying float vA;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vH = uv.y; vA = atan(position.z, position.x);
          float wob = sin(uTime * 7.0 + position.y * 3.1 + vA * 2.0) * 0.025 * min(uv.y, 1.0) + sin(uTime * 3.3 + position.y * 1.7) * 0.02 * min(uv.y, 1.0);
          transformed.xz += normalize(position.xz + 1e-4) * wob;
          transformed.y *= 1.0 + 0.035 * sin(uTime * 2.1 + position.x * 9.0);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vH; varying float vA;')
        .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
          float streak = 0.6 + 0.4 * sin(vA * 9.0 + vH * 3.0) * sin(vH * 26.0 - uTime * 11.0 + vA * 4.0);
          diffuseColor.a *= vH > 1.5 ? sin(clamp(vH - 2.0, 0.0, 1.0) * 3.1416) * (0.3 + 0.1 * sin(vA * 7.0 + uTime * 1.7) * sin(vA * 5.0 - uTime * 2.3)) : clamp(streak * (1.0 - smoothstep(0.82, 1.0, vH) * 0.55), 0.15, 1.0);`);
    });
    const jets = [];
    const jet = (x, z, h, r0, r1, rt) => {
      const g = new THREE.LatheGeometry([[r0, 0], [r1, h * 0.25], [r1 * 0.8, h * 0.7], [rt, h * 0.93], [rt * 1.4, h * 0.97], [0.001, h]].map(([a, b]) => new THREE.Vector2(a, b)), 12);
      jets.push(g.translate(x, 0.3, z));
    };
    jet(0, 0, 5.3, 0.22, 0.2, 0.32);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; jet(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 2.9 + (i % 2) * 0.5, 0.07, 0.1, 0.16); }
    // foam where the plumes fall back
    for (const [r, w] of [[0.6, 0.55], [2.0, 0.6]]) {   // (uv.y: 2 to 3 across the ring, for its soft edges)
      const g = new THREE.RingGeometry(r - w, r + w, 32, 2).rotateX(-Math.PI / 2).translate(0, 0.36, 0), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0, 2 + (Math.hypot(p.getX(i), p.getZ(i)) - r + w) / (2 * w));
      jets.push(g);
    }
    const jg = mergeG(jets.map(g => (g.index ? g.toNonIndexed() : g)));
    const jmesh = new THREE.Mesh(jg.translate(FT.x, 0, FT.z), jm);
    jmesh.name = 'fountain:jets'; jmesh.renderOrder = 2; object.add(jmesh);
  }

  // ---------------------------------------------------------------- Grasp's crank (press E at the crank box)
  let registered = false, tick = 0;
  const crank = (() => { const p = V(0.62, 0, 0.05).applyMatrix4(grasp.M); return [p.x, p.z]; })();
  const update = (dt, game) => {
    if (!registered && game && game.activities && game.activities.extra) {
      registered = true;
      game.activities.extra.push((P) => {
        const d = Math.hypot(P.x - crank[0], P.z - crank[1]);
        if (d > 1.7) return null;
        return { id: 'grasp-crank', d, label: grasp.target > 0 ? 'Turn the crank: close Grasp' : 'Turn the crank: open Grasp', onInteract: () => {
          grasp.target = grasp.target > 0 ? 0 : 0.62;
          const a = game.activities.audio; if (a && a.blip) a.blip(180, 0.12, 'square', 0.05);
        } };
      });
    }
    if (Math.abs(grasp.angle - grasp.target) > 1e-4) {
      const step = Math.min(Math.abs(grasp.target - grasp.angle), dt * 0.16);
      grasp.angle += Math.sign(grasp.target - grasp.angle) * step;
      poseFins(grasp.angle);
      tick += step;
      if (tick > 0.07) { tick = 0; const a = game && game.activities && game.activities.audio; if (a && a.blip) a.blip(260 + Math.random() * 40, 0.03, 'square', 0.025); }
    }
  };

  return { object, update };
}
