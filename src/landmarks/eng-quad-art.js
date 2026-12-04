// Public art of the Engineering Quad, modelled from reference photos. The figures are stylised on purpose (clean
// rounded forms and colour blocks, no attempt at real faces).
//  - "Computing a Future" ("Grainger Bob"), painted bronze by J. Seward Johnson Jr.: a life-size man in a navy
//    blazer, light shirt and cream trousers, his right ankle crossed over his left knee, head bowed over an open
//    book, on a limestone bench against the crescent wall of Grainger Library, right beside its columned porch.
//  - "Mananaan" by Alexander Liberman: about 8 m of weathered, very dark rust-brown steel on the Bardeen Quad, in
//    front of Grainger's east pavilion where four paths meet, with flower beds along the pavilion behind it: an
//    oval hoop (a slice of a big tube) resting on a sphere and leaning on a tall, obliquely cut cylinder, between
//    two tubes sliced on the diagonal into pointed, splayed legs; in a gravel bed ringed by a walk.
//  - "The Quintessential Engineer" by Julie Rotblatt-Amrany (2017): a young woman in a jacket and trousers striding
//    forward, right arm raised high with a gold panel engraved with a ripple / fingerprint pattern, a tablet in her
//    left hand; on stacked, rotated black granite blocks (PIONEERING / INNOVATIVE / CONFIDENT) on a small paved
//    plaza beside the east wall of the Holonyak Micro and Nanotechnology Lab, facing the walk to Newmark Lab.
//  - "House of Imagination" (Howard Ben Tré): three bronze posts in the round plaza on the Siebel Center courtyard
//    lawn: warm brown spindles with a pale band, capped with flat rounded slabs like tees.
// Four meshes: painted bronze + polished black granite (vertex colours), bronze and brass (vertex colours),
// weathering steel, and stone / paving (vertex colours).
export const meta = { name: 'Engineering Quad sculptures', osm: [] };

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = { paint: [], bronze: [], rust: [], stone: [] };
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- geometry helpers
  const col = (g, hex) => kit.tint(g, hex);
  const ell = (rx, ry, rz, x, y, z, ws = 10, hs = 7) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  // open tapered cylinder from a to b (radius ra at a, rb at b)
  const limb = (a, b, ra, rb, seg = 10) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  const ball = (p, r, ws = 8, hs = 6) => ell(r, r, r, p.x, p.y, p.z, ws, hs);
  // ellipsoid whose long (y) axis runs from a to b (a shoe, a hand, a hank of hair)
  const pod = (a, b, rw, rd, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.SphereGeometry(1, seg, 6).scale(rw, len / 2, rd);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // lathe around +y from a [[r, y]] profile (Catmull-Rom smoothed). sx/sz squash the section; gap(y) leaves an
  // opening of that many radians at the front (+z), e.g. the open front of a jacket.
  const lathe = (prof, { seg = 18, sx = 1, sz = 1, gap = null, smooth = 2 } = {}) => {
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    if (smooth > 1 && pts.length > 2) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    const pos = [], idx = [], closed = !gap;
    pts.forEach((p) => {
      const g = closed ? 0 : gap(p.y);
      for (let j = 0; j <= seg; j++) {
        const ph = g / 2 + (TAU - g) * j / seg;
        pos.push(Math.sin(ph) * p.x * sx, p.y, Math.cos(ph) * p.x * sz);
      }
    });
    const W = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (closed) {   // weld the seam's normals
      const n = g.attributes.normal;
      for (let i = 0; i < pts.length; i++) {
        const a = i * W, b = a + seg, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
        n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
      }
    }
    return g;
  };
  const apply = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const TR = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const RX = (a) => new THREE.Matrix4().makeRotationX(a);
  const RY = (a) => new THREE.Matrix4().makeRotationY(a);
  const RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m);
  // raw triangle soup with per-vertex normals; quads orient themselves to the wanted normal
  const raw = () => {
    const P = [], N = [];
    const tri = (a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
    return {
      quad(a, b, c, d, na, nb = na, nc = na, nd = na) {
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const fn = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const area = Math.hypot(...fn);
        const ad = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        if (area < 1e-7 && Math.hypot(ad[1] * ac[2] - ad[2] * ac[1], ad[2] * ac[0] - ad[0] * ac[2], ad[0] * ac[1] - ad[1] * ac[0]) < 1e-7) return;
        const want = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
        const flip = fn[0] * want[0] + fn[1] * want[1] + fn[2] * want[2] < 0 || (area < 1e-7 && (ad[1] * ac[2] - ad[2] * ac[1]) * want[0] + (ad[2] * ac[0] - ad[0] * ac[2]) * want[1] + (ad[0] * ac[1] - ad[1] * ac[0]) * want[2] > 0);
        if (!flip) { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); } else { tri(a, c, b, na, nc, nb); tri(a, d, c, na, nd, nc); }
      },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; },
    };
  };
  // Tube along +y with an elliptical section (rx, rz) and wall t, ending in the planes y = e[0] + e[1] x + e[2] z
  // (e0 below, e1 above). A wall as thick as the section makes it solid, capped on top. shear = [sx, sz] leans it.
  const tube = (rx, rz, t, e0, e1, { seg = 36, shear = [0, 0], rimBelow = false } = {}) => {
    const R = raw(), solid = t >= Math.min(rx, rz) - 1e-6;
    const Y = (e, x, z) => e[0] + e[1] * x + e[2] * z;
    const S = (x, y, z) => [x + shear[0] * y, y, z + shear[1] * y];
    const ring = (k, e, th) => { const x = Math.cos(th) * (rx - k), z = Math.sin(th) * (rz - k); return S(x, Y(e, x, z), z); };
    const nO = (th) => { const v = V(Math.cos(th) / rx, 0, Math.sin(th) / rz).normalize(); return [v.x, v.y, v.z]; };
    const nI = (th) => nO(th).map(v => -v);
    const up = (e, s) => { const v = V(-e[1] * s, s, -e[2] * s).normalize(); return [v.x, v.y, v.z]; };
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, b = (i + 1) / seg * TAU;
      R.quad(ring(0, e0, a), ring(0, e0, b), ring(0, e1, b), ring(0, e1, a), nO(a), nO(b), nO(b), nO(a));
      if (!solid) {
        R.quad(ring(t, e0, a), ring(t, e0, b), ring(t, e1, b), ring(t, e1, a), nI(a), nI(b), nI(b), nI(a));
        R.quad(ring(0, e1, a), ring(0, e1, b), ring(t, e1, b), ring(t, e1, a), up(e1, 1));
        if (rimBelow) R.quad(ring(0, e0, a), ring(0, e0, b), ring(t, e0, b), ring(t, e0, a), up(e0, -1));
      } else {
        const c = S(0, Y(e1, 0, 0), 0);
        R.quad(ring(0, e1, a), ring(0, e1, b), c, c, up(e1, 1));
      }
    }
    return R.geo();
  };
  // A word in a simple stroke font, as thin flat strips on a face: origin o (centre of the word's baseline),
  // r = reading direction, n = face normal (all THREE.Vector3), letter height h.
  const FONT = (() => {
    const arc = (cx, cy, rx, ry, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; };
    const P = [[0, 0], [0, 1], [0.36, 1], [0.52, 0.92], [0.57, 0.75], [0.52, 0.58], [0.36, 0.5], [0, 0.5]];
    return {
      A: { w: 0.62, s: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.13, 0.38], [0.49, 0.38]]] },
      C: { w: 0.6, s: [arc(0.32, 0.5, 0.31, 0.5, 0.8, TAU - 0.8, 10)] },
      D: { w: 0.6, s: [[[0, 0], [0, 1], [0.27, 1], [0.49, 0.9], [0.6, 0.65], [0.6, 0.35], [0.49, 0.1], [0.27, 0], [0, 0]]] },
      E: { w: 0.52, s: [[[0.52, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.51], [0.42, 0.51]]] },
      F: { w: 0.5, s: [[[0.5, 1], [0, 1], [0, 0]], [[0, 0.51], [0.4, 0.51]]] },
      G: { w: 0.62, s: [arc(0.32, 0.5, 0.31, 0.5, 0.8, TAU - 0.05, 10), [[0.63, 0.46], [0.36, 0.46]]] },
      I: { w: 0, s: [[[0, 0], [0, 1]]] },
      N: { w: 0.6, s: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]] },
      O: { w: 0.64, s: [arc(0.32, 0.5, 0.32, 0.5, 0, TAU, 14)] },
      P: { w: 0.57, s: [P] },
      R: { w: 0.58, s: [P, [[0.3, 0.5], [0.58, 0]]] },
      T: { w: 0.6, s: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]] },
      V: { w: 0.62, s: [[[0, 1], [0.31, 0], [0.62, 1]]] },
    };
  })();
  const word = (str, o, r, n, h) => {
    const R = raw(), up = new THREE.Vector3().crossVectors(n, r).normalize(), sw = h * 0.13, gapW = h * 0.32;
    const total = [...str].reduce((s, ch) => s + FONT[ch].w * h + gapW, -gapW);
    let u0 = -total / 2;
    const p3 = (u, v) => o.clone().addScaledVector(r, u).addScaledVector(up, v).addScaledVector(n, 0.004).toArray();
    const nn = n.toArray();
    for (const ch of str) {
      const f = FONT[ch];
      for (const s of f.s) for (let i = 0; i < s.length - 1; i++) {
        const [ax, ay] = s[i], [bx, by] = s[i + 1];
        const ux = (bx - ax) * h, uy = (by - ay) * h, l = Math.hypot(ux, uy) || 1, px = -uy / l * sw / 2, py = ux / l * sw / 2;
        const ex = ux / l * sw / 2, ey = uy / l * sw / 2;     // overlap the ends so strokes join
        const A = [u0 + ax * h - ex, ay * h - ey], B = [u0 + bx * h + ex, by * h + ey];
        R.quad(p3(A[0] + px, A[1] + py), p3(B[0] + px, B[1] + py), p3(B[0] - px, B[1] - py), p3(A[0] - px, A[1] - py), nn);
      }
      u0 += f.w * h + gapW;
    }
    return R.geo();
  };

  // =====================================================================================================
  // 1. Grainger Bob, against the crescent wall of Grainger Library
  // =====================================================================================================
  {
    // Circle through the recessed, south-facing vertices of Grainger's outline (its concave south face)
    let C = [29.15, -488.1], RAD = 69.0, a0 = -1.92, a1 = -1.24;
    const fp = kit.footprint('w137624140');
    if (fp) {
      const r = fp.outer, n = r.length;
      let A = 0; for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
      const s = A > 0 ? 1 : -1, zMax = Math.max(...r.map(p => p[1])), pts = [];
      for (let i = 0; i < n; i++) {
        const p = r[i], q = r[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const nz = -(q[0] - p[0]) / len * s;
        if (nz > 0.5 && (p[1] + q[1]) / 2 < zMax - 3) { if (!pts.includes(p)) pts.push(p); if (!pts.includes(q)) pts.push(q); }
      }
      if (pts.length >= 3) {
        // algebraic (Kasa) circle fit in coordinates centred on the points
        const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, mz = pts.reduce((t, p) => t + p[1], 0) / pts.length;
        let Sxx = 0, Sxz = 0, Szz = 0, Sx = 0, Sz = 0, Bx = 0, Bz = 0, Bc = 0;
        for (const [px, pz] of pts) { const x = px - mx, z = pz - mz, w = x * x + z * z; Sxx += x * x; Sxz += x * z; Szz += z * z; Sx += x; Sz += z; Bx -= x * w; Bz -= z * w; Bc -= w; }
        const M3 = [[Sxx, Sxz, Sx], [Sxz, Szz, Sz], [Sx, Sz, pts.length]], b3 = [Bx, Bz, Bc];
        const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        const D0 = det(M3);
        if (Math.abs(D0) > 1e-9) {
          const sol = [0, 1, 2].map(k => det(M3.map((row, i) => row.map((v, j) => (j === k ? b3[i] : v)))) / D0);
          const cx = -sol[0] / 2, cz = -sol[1] / 2, rr = Math.sqrt(cx * cx + cz * cz - sol[2]);
          if (rr > 15 && rr < 400) {
            C = [cx + mx, cz + mz]; RAD = rr;
            const angs = pts.map(p => Math.atan2(p[1] - C[1], p[0] - C[0]));
            a0 = Math.min(...angs); a1 = Math.max(...angs);
          }
        }
      }
    }
    // The porch stands at the middle of the curve; Bob's 2 m bench sits right beside it, centred 4.75 m west of
    // the porch centre along the wall: clear of the porch's base step (radius 3.7 m) and of the footpath that
    // meets the wall at x ~22.2 (its east edge at ~23.35).
    const BL = 2.0;
    const am = (a0 + a1) / 2, ab = am - 4.75 / RAD;
    const ux = Math.cos(ab), uz = Math.sin(ab);           // centre -> wall
    const front = RAD - 0.1 - 0.5;                         // bench back 10 cm off the wall face, 0.5 m deep
    const BX = C[0] + ux * front, BZ = C[1] + uz * front, TH = Math.atan2(-ux, -uz);
    const MB = TR(BX, 0, BZ, TH);

    // limestone bench: rounded front edge, slightly recessed toe (local: x along the wall, +z out, front at z = 0)
    {
      const sh = new THREE.Shape();
      sh.moveTo(-0.5, 0); sh.lineTo(-0.035, 0); sh.lineTo(-0.035, 0.09); sh.lineTo(0, 0.11); sh.lineTo(0, 0.37);
      for (let k = 1; k <= 5; k++) { const a = k / 5 * Math.PI / 2; sh.lineTo(-0.08 + 0.08 * Math.cos(a), 0.37 + 0.08 * Math.sin(a)); }
      sh.lineTo(-0.5, 0.45); sh.lineTo(-0.5, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: BL, bevelEnabled: false, curveSegments: 1 });
      g.rotateY(-Math.PI / 2).translate(BL / 2, 0, 0);
      L.stone.push(...apply([col(g, '#b2ab9b')], MB));
      // brick pavers in front of the bench
      L.stone.push(...apply([col(kit.box(BL + 0.1, 0.05, 1.5, 0, 0, 0.45), '#5f524d')], MB));
    }

    // the figure (local frame of the bench, +x = his left = toward the porch, y up from the ground)
    const P = [];
    const NAVY = '#222c47', SHIRT = '#8f99a6', CREAM = '#cfc6ae', SHOE = '#3a2518', SKIN = '#8b6a4a', HAIR = '#4a3021';
    const ox = 0.2;
    const v = (x, y, z) => V(ox + x, y, z);
    // seat and legs (trousers): his right leg crossed, ankle resting on his left knee, knee splayed to his right
    P.push(col(ell(0.2, 0.12, 0.21, ox, 0.57, -0.26, 12, 7), CREAM));
    const hipR = v(-0.095, 0.57, -0.2), kneeR = v(-0.35, 0.63, 0.2), ankR = v(0.1, 0.69, 0.25);
    const hipL = v(0.095, 0.56, -0.2), kneeL = v(0.12, 0.545, 0.25), ankL = v(-0.02, 0.1, 0.31);
    P.push(col(limb(hipR, kneeR, 0.108, 0.08, 12), CREAM), col(ball(kneeR, 0.08), CREAM), col(limb(kneeR, ankR, 0.076, 0.058, 10), CREAM));
    P.push(col(limb(hipL, kneeL, 0.108, 0.08, 12), CREAM), col(ball(kneeL, 0.08), CREAM), col(limb(kneeL, ankL, 0.076, 0.062, 10), CREAM));
    P.push(col(limb(ankL, v(-0.02, 0.05, 0.32), 0.062, 0.065, 10), CREAM));            // trouser hem down to the shoe
    // shoes: left flat on the paving, right dangling past the left knee
    P.push(col(pod(v(-0.02, 0.05, 0.24), v(-0.03, 0.05, 0.54), 0.056, 0.048), SHOE));
    P.push(col(pod(v(0.08, 0.69, 0.27), v(0.33, 0.6, 0.31), 0.056, 0.048), SHOE));
    P.push(col(limb(v(0.1, 0.69, 0.25), v(0.17, 0.66, 0.27), 0.04, 0.036, 8), '#2b2b33'));  // sock
    // torso: shirt, and the open navy blazer over it, leaning forward over the book
    const MT = mul(TR(ox, 0.575, -0.27), RX(0.2));
    P.push(...apply([col(lathe([[0.165, -0.02], [0.175, 0.1], [0.19, 0.24], [0.205, 0.38], [0.21, 0.45], [0.17, 0.51], [0.08, 0.55], [0.055, 0.56]], { seg: 12, smooth: 1, sx: 1.08, sz: 0.62 }), SHIRT)], MT));
    P.push(...apply([col(lathe([[0.19, -0.05], [0.19, 0.1], [0.2, 0.24], [0.215, 0.38], [0.222, 0.45], [0.18, 0.515], [0.095, 0.552]],
      { seg: 16, sx: 1.1, sz: 0.66, gap: (y) => 0.1 + Math.max(0, (y - 0.36) / 0.19) * 0.55 }), NAVY)], MT));
    P.push(...apply([col(new THREE.TorusGeometry(0.068, 0.022, 4, 12).rotateX(Math.PI / 2 - 0.25).translate(0, 0.545, 0.005), SHIRT)], MT)); // collar
    for (const s of [-1, 1]) P.push(...apply([col(ell(0.072, 0.07, 0.08, s * 0.205, 0.455, -0.01, 8, 6), NAVY)], MT)); // shoulders
    // head bowed to the book: neck, face, hair as one shell, a hint of a nose
    const neck0 = at(MT, 0, 0.53, 0.0), MH = mul(new THREE.Matrix4().setPosition(at(MT, 0, 0.65, 0.05)), RX(0.8));
    P.push(col(limb(neck0, at(MT, 0, 0.66, 0.04), 0.052, 0.048, 8), SKIN));
    P.push(...apply([
      col(ell(0.083, 0.112, 0.098, 0, 0.06, 0.012, 12, 9), SKIN),
      col(ell(0.06, 0.05, 0.06, 0, 0.0, 0.04, 8, 5), SKIN),                         // jaw
      col(ell(0.088, 0.085, 0.104, 0, 0.1, -0.012, 12, 7), HAIR),                   // hair
      col(ell(0.014, 0.026, 0.02, 0, 0.05, 0.106, 6, 5), SKIN),                     // nose
      col(ell(0.014, 0.026, 0.012, -0.083, 0.055, -0.005, 6, 4), SKIN), col(ell(0.014, 0.026, 0.012, 0.083, 0.055, -0.005, 6, 4), SKIN),
    ], MH));
    // arms in navy sleeves, hands holding the book open over the crossed shin
    const shR = at(MT, -0.24, 0.44, 0), shL = at(MT, 0.24, 0.44, 0);
    const elR = v(-0.3, 0.76, -0.09), elL = v(0.28, 0.75, -0.07), hdR = v(-0.13, 0.875, 0.13), hdL = v(0.1, 0.83, 0.15);
    for (const [sh, el, hd] of [[shR, elR, hdR], [shL, elL, hdL]]) {
      P.push(col(limb(sh, el, 0.075, 0.064), NAVY), col(ball(el, 0.064), NAVY), col(limb(el, hd, 0.062, 0.05), NAVY));
      const cuff = el.clone().lerp(hd, 0.96);
      P.push(col(pod(cuff, hd.clone().add(hd.clone().sub(el).setLength(0.09)), 0.036, 0.026), SKIN));
    }
    // the open book, tilted up toward his face: dark cover, cream pages
    {
      const bk = [];
      for (const s of [-1, 1]) {
        const half = [col(kit.box(0.165, 0.25, 0.008, s * 0.085, -0.125, 0.004), '#2b3a4c'), col(kit.box(0.155, 0.235, 0.016, s * 0.08, -0.118, -0.008), '#e4dccb')];
        apply(half, RY(s * 0.28));
        bk.push(...half);
      }
      P.push(...apply(bk, mul(TR(ox - 0.02, 0.86, 0.16), RX(1.2))));
    }
    L.paint.push(...apply(P, MB));
    kit.collideBox(BX + ux * 0.25, BZ + uz * 0.25, BL, 0.5, -TH, 0.45);
    const bp = at(MB, ox, 0, 0.1); kit.collideCircle(bp.x, bp.z, 0.42, 1.3);
    // in front of him: a 5 cm 'collider' the player walks over, but which keeps the footpath's lamp from being
    // planted in front of him (it goes to the far side of the path instead)
    const ap = at(MB, 0, 0, 1.0); kit.collideBox(ap.x, ap.z, BL + 0.2, 2.8, -TH, 0.05);
    // ...and off its far side too: from the photographed view through the west pavilion's arch a lamp there
    // stands right in front of him and the porch, so that short path gets none
    kit.collideBox(20.15, -554.85, 1.5, 0.9, 0, 0.05);
  }

  // =====================================================================================================
  // 2. Mananaan, in front of Grainger's east pavilion, on the four-way path junction south of its loggia
  //    (built in world axes: x east, z south)
  // =====================================================================================================
  {
    const MX = 57.9, MZ = -538.2;
    const M = TR(MX, 0, MZ);
    const S = [];
    // the oval hoop: a slice of a big tube, standing on edge, its opening facing north and south
    S.push(tube(1.38, 2.9, 0.09, [-0.75, 0, 0.15], [0.75, 0, 0.15], { seg: 56, rimBelow: true }).rotateX(Math.PI / 2).rotateY(-0.6).translate(0.8, 5.12, 0.2));
    // tall cylinder, cut obliquely on top so the cut face looks north, leaning toward the hoop
    S.push(tube(0.6, 0.6, 0.6, [0, 0, 0], [6.6, -0.3, 1.0], { seg: 32, shear: [0.085, 0.02] }).translate(-0.95, 0, -0.42));
    // the sphere under the hoop
    S.push(new THREE.SphereGeometry(1.14, 28, 18).translate(0.7, 1.08, 0.1));
    // two tubes sliced on the diagonal into pointed legs (high side toward the middle), splayed a little outward
    const leg = (cx, cz, r, H, dx, dz, lean) => tube(r, r, 0.06, [0, 0, 0], [H / 2, H / (2 * r) * dx, H / (2 * r) * dz], { seg: 40, shear: [lean * -dx, lean * -dz] }).translate(cx, 0, cz);
    S.push(leg(2.45, -0.8, 0.78, 4.0, -0.96, 0.28, 0.08));
    S.push(leg(-2.55, 0.3, 0.8, 4.4, 0.97, -0.24, 0.07));
    L.rust.push(...apply(S, M));
    // gravel bed (a low mound), stone curb, and the paved ring walk around it
    {
      const G = [], RG = 4.0, RC = 4.15, RW = 5.0, NS = 48;
      const R = raw(), hY = (r) => 0.085 + 0.17 * (1 - (r / RG) ** 2);
      const rings = [0, 0.9, 1.8, 2.6, 3.2, 3.65, RG];
      for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < NS; i++) {
        const a = i / NS * TAU, b = (i + 1) / NS * TAU, r0 = rings[k], r1 = rings[k + 1];
        const p = (r, t) => [Math.cos(t) * r, hY(r), Math.sin(t) * r];
        const nn = (r) => { const s = 0.34 * r / (RG * RG); const l = Math.hypot(s, 1); return [s / l, 1 / l, 0]; };
        const n0 = nn(r0), n1 = nn(r1), rot = (n, t) => [n[0] * Math.cos(t), n[1], n[0] * Math.sin(t)];
        R.quad(p(r0, a), p(r0, b), p(r1, b), p(r1, a), rot(n0, a), rot(n0, b), rot(n1, b), rot(n1, a));
      }
      G.push(col(R.geo(), '#958877'));
      const annulus = (r0, r1, y0, y1, n) => {
        const o = [], h = [];
        for (let i = 0; i < n; i++) { const a = -i / n * TAU; o.push([Math.cos(a) * r1, Math.sin(a) * r1]); h.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
        return kit.extrude(o, y0, y1, [h.slice().reverse()]);
      };
      G.push(col(annulus(RG - 0.05, RC, 0, 0.17, NS), '#bdb6a8'));
      G.push(col(annulus(RC - 0.02, RW, 0, 0.085, 64), '#aaa398'));
      L.stone.push(...apply(G, M));
    }
    // flower beds behind it, along the foot of the east pavilion's quad front (z ~ -545.8), either side of the
    // path into the loggia: mulch, and clumps of foliage topped with yellow and orange flowers (world coordinates)
    {
      const F = [], z0 = -545.6, z1 = -544.35, FL = ['#d9b52e', '#e0c13a', '#d98a2b', '#c9a02a', '#b8452e'];
      let sd = 7;
      const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (const [x0, x1] of [[53.6, 55.3], [61.2, 77.3]]) {
        F.push(col(kit.box(x1 - x0, 0.08, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2), '#3a2b22'));
        for (const [row, zz] of [[0, z0 + 0.38], [1, z1 - 0.36]]) {
          for (let x = x0 + 0.3 + row * 0.27; x < x1 - 0.2; x += 0.55) {
            const r = 0.27 + rnd() * 0.09, g = new THREE.IcosahedronGeometry(1, 0);
            g.scale(r, r * 0.62, r).rotateY(rnd() * 3).translate(x + (rnd() - 0.5) * 0.12, 0.08 + r * 0.3, zz + (rnd() - 0.5) * 0.12);
            const p = g.attributes.position, c = new Float32Array(p.count * 3);
            const top = new THREE.Color(FL[Math.floor(rnd() * FL.length)]), leaf = new THREE.Color('#4a6a2c');
            for (let i = 0; i < p.count; i++) { const k = p.getY(i) > 0.08 + r * 0.42 ? top : leaf; c.set([k.r, k.g, k.b], i * 3); }
            g.setAttribute('color', new THREE.BufferAttribute(c, 3));
            F.push(g);
          }
        }
      }
      L.stone.push(...F);
    }
    // colliders: legs, the tall cylinder, the sphere
    const c = (x, z, r, h) => kit.collideCircle(MX + x, MZ + z, r, h);
    c(2.45, -0.8, 0.78, 3.9); c(-2.55, 0.3, 0.8, 4.3); c(-0.75, -0.38, 0.62, 7); c(0.7, 0.1, 1.12, 2.3);
    c(0, 0, 5.0, 0.05);   // walkable, but keeps path lamps off the gravel and the ring walk
  }

  // =====================================================================================================
  // 3. The Quintessential Engineer, east of the Micro and Nanotechnology Lab, facing the walk to Newmark
  // =====================================================================================================
  {
    // the cross walk from Newmark's west door ends at the north-south path at z -734.9; she stands at its axis,
    // on the lawn between that path and the lab's east wall (x -27)
    const QX = -23.0, QZ = -734.9, QT = Math.PI / 2;      // facing east (+x)
    const MQ = TR(QX, 0, QZ, QT);
    const Pst = [], Pnt = [];
    // small plaza: brick-toned pavers inside a concrete edge, a light slab under the pedestal
    Pst.push(col(kit.box(5.4, 0.06, 5.4, 0, 0, 0.1), '#a49d92'), col(kit.box(4.9, 0.09, 4.9, 0, 0, 0.1), '#7e6c66'));
    Pst.push(col(kit.box(2.2, 0.11, 2.2, 0, 0, 0, 0.1), '#aaa69e'));
    // three stacked, turned and staggered hexagonal black granite blocks; each word sits on the face turned most
    // toward `want` (radians from her front toward her left), as in the photo taken from her front-left
    const blocks = [
      { r: 0.84, y0: 0.11, h: 0.34, ry: -0.1, off: 0.1, word: 'CONFIDENT', want: 0.05 },
      { r: 0.78, y0: 0.45, h: 0.3, ry: 0.22, off: 0.0, word: 'INNOVATIVE', want: 0.6 },
      { r: 0.71, y0: 0.75, h: 0.33, ry: -0.2, off: -0.08, word: 'PIONEERING', want: 1.15 },
    ];
    for (const b of blocks) {
      const c = V(0.825 * b.off, 0, -0.565 * b.off);
      Pnt.push(col(new THREE.CylinderGeometry(b.r, b.r, b.h, 6, 1).rotateY(b.ry).translate(c.x, b.y0 + b.h / 2, c.z), '#1d1d20'));
      let best = 0, bd = 9;
      for (let k = 0; k < 6; k++) { const a = b.ry + Math.PI / 6 + k * Math.PI / 3, d = Math.abs(Math.atan2(Math.sin(a - b.want), Math.cos(a - b.want))); if (d < bd) { bd = d; best = a; } }
      const n = V(Math.sin(best), 0, Math.cos(best)), r = V(n.z, 0, -n.x);
      const o = n.clone().multiplyScalar(b.r * Math.cos(Math.PI / 6)).add(c).add(V(0, b.y0 + b.h / 2 - 0.035, 0));
      Pnt.push(col(word(b.word, o, r, n, 0.07), '#c9c7bf'));
    }
    L.stone.push(...apply(Pst, MQ));
    L.paint.push(...apply(Pnt, MQ));

    // the figure, about 1.8 m, on a rough bronze base plate
    const F = [], BR = '#4b3828', SK = '#5f4630', SH = '#86693f', HR = '#3d2b1b', AU = '#b8954c';
    const Y0 = 1.08;
    F.push(col(new THREE.CylinderGeometry(0.5, 0.54, 0.07, 12, 1).scale(1, 1, 0.78).translate(0, Y0 + 0.035, 0.02), '#46352a'));
    const v = (x, y, z) => V(x, Y0 + 0.07 + y, z);
    // striding: left leg forward, right leg pushing off behind; loose trousers with rolled cuffs, boots
    const hipL = v(0.095, 0.93, 0.02), kneeL = v(0.1, 0.52, 0.12), ankL = v(0.095, 0.1, 0.17);
    const hipR = v(-0.095, 0.93, -0.02), kneeR = v(-0.1, 0.5, -0.08), ankR = v(-0.1, 0.13, -0.24);
    for (const [h, k, a] of [[hipL, kneeL, ankL], [hipR, kneeR, ankR]]) {
      F.push(col(limb(h, k, 0.105, 0.08, 10), BR), col(ball(k, 0.08), BR), col(limb(k, a, 0.078, 0.068, 10), BR));
      F.push(col(new THREE.TorusGeometry(0.064, 0.016, 4, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), k.clone().sub(a).normalize())).translate(...a.clone().lerp(k, 0.1).toArray()), BR)); // rolled cuff
    }
    F.push(col(pod(v(0.095, 0.055, 0.07), v(0.095, 0.05, 0.33), 0.058, 0.055), BR));          // boots
    F.push(col(pod(v(-0.1, 0.12, -0.31), v(-0.1, 0.035, -0.07), 0.056, 0.055), BR));
    F.push(col(ell(0.19, 0.16, 0.14, 0, Y0 + 0.07 + 0.97, 0, 12, 7), BR));               // hips, trousers up to the waist
    // torso: shirt (polished, lighter) tucked in at a belt, under a short open jacket
    const MT = mul(TR(0, Y0 + 0.07 + 0.92, 0), RX(-0.06));
    F.push(...apply([col(lathe([[0.135, 0.08], [0.14, 0.18], [0.15, 0.3], [0.155, 0.4], [0.162, 0.48], [0.12, 0.54], [0.05, 0.57]], { seg: 12, smooth: 1, sx: 1.12, sz: 0.7 }), SH)], MT));
    F.push(...apply([col(new THREE.TorusGeometry(0.14, 0.018, 4, 14).rotateX(Math.PI / 2).scale(1.06, 1, 0.68).translate(0, 0.11, 0), BR)], MT)); // belt
    F.push(...apply([col(lathe([[0.18, 0.05], [0.165, 0.14], [0.168, 0.28], [0.176, 0.4], [0.184, 0.48], [0.145, 0.535], [0.075, 0.56]],
      { seg: 16, sx: 1.16, sz: 0.74, gap: (y) => 0.5 + Math.max(0, (y - 0.15) / 0.4) * 0.45 }), BR)], MT));
    for (const s of [-1, 1]) F.push(...apply([col(pod(V(s * 0.035, 0.56, 0.05), V(s * 0.1, 0.43, 0.11), 0.036, 0.012, 8), BR)], MT)); // lapels
    for (const s of [-1, 1]) F.push(...apply([col(ell(0.08, 0.075, 0.082, s * 0.19, 0.47, 0, 8, 6), BR)], MT));
    // head, looking ahead and a little up; long wavy hair falling to her shoulders, swept toward her left
    const neck = at(MT, 0, 0.53, 0.01), MH = mul(new THREE.Matrix4().setPosition(at(MT, 0, 0.66, 0.03)), RX(-0.12));
    F.push(col(limb(neck, at(MT, 0, 0.66, 0.02), 0.048, 0.043, 8), SK));
    F.push(...apply([
      col(ell(0.077, 0.106, 0.092, 0, 0.06, 0.01, 10, 8), SK),
      col(ell(0.055, 0.05, 0.055, 0, 0.0, 0.035, 8, 5), SK),
      col(ell(0.012, 0.024, 0.018, 0, 0.05, 0.098, 6, 4), SK),
      col(ell(0.088, 0.088, 0.103, 0.004, 0.1, -0.014, 12, 7), HR),                         // crown
      col(pod(V(0.01, 0.11, -0.06), V(0.035, -0.15, -0.075), 0.095, 0.06, 10), HR),         // mass down the back
      col(pod(V(0.07, 0.1, -0.005), V(0.1, -0.13, -0.03), 0.038, 0.045, 8), HR),           // falls at the sides
      col(pod(V(-0.068, 0.1, -0.01), V(-0.08, -0.08, -0.035), 0.03, 0.04, 8), HR),
    ], MH));
    // right arm raised high holding the gold panel; left hand at her hip with a tablet
    const shR = at(MT, -0.2, 0.47, 0), shL = at(MT, 0.2, 0.47, 0);
    const elR = v(-0.25, 1.68, 0.05), hdR = v(-0.25, 1.95, 0.1);
    const elL = v(0.27, 1.15, -0.06), hdL = v(0.27, 0.92, 0.08);
    for (const [sh, el, hd] of [[shR, elR, hdR], [shL, elL, hdL]]) {
      F.push(col(limb(sh, el, 0.068, 0.058), BR), col(ball(el, 0.058), BR), col(limb(el, hd, 0.056, 0.044), BR));
      F.push(col(pod(el.clone().lerp(hd, 0.94), hd.clone().add(hd.clone().sub(el).setLength(0.085)), 0.034, 0.024), SK));
    }
    // the panel, held up by its lower edge, engraved with rings rippling out from right of centre
    {
      const MP = mul(new THREE.Matrix4().setPosition(v(-0.21, 2.2, 0.12)), RZ(-0.1), RX(-0.12));
      const W = 0.62, H = 0.38, pn = [col(kit.box(W, H, 0.02, 0, -H / 2, 0), AU)];
      const R = raw(), cx0 = 0.1, cy0 = 0.02, lw = 0.007;
      for (let k = 1; k <= 6; k++) {
        const rr = 0.036 * k, n = 12 + 3 * k;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, b = (i + 1) / n * TAU, w = (t) => rr * (1 + 0.06 * Math.sin(3 * t + k));
          const p = (t, d) => [cx0 + Math.cos(t) * (w(t) + d), cy0 + Math.sin(t) * (w(t) + d) * 0.9];
          const A = p(a, 0), B = p(b, 0);
          if ([A, B].some(([x, y]) => Math.abs(x) > W / 2 - 0.02 || Math.abs(y) > H / 2 - 0.02)) continue;
          const A2 = p(a, lw), B2 = p(b, lw);
          R.quad([A[0], A[1], 0.012], [B[0], B[1], 0.012], [B2[0], B2[1], 0.012], [A2[0], A2[1], 0.012], [0, 0, 1]);
        }
      }
      pn.push(col(R.geo(), '#8a6a3a'));
      F.push(...apply(pn, MP));
    }
    // tablet held against her left hip
    F.push(col(kit.box(0.025, 0.3, 0.22, 0, -0.15, 0).applyMatrix4(mul(new THREE.Matrix4().setPosition(v(0.31, 0.99, 0.1)), RX(0.35), RZ(0.12))), '#433224'));
    // a little over life size, as she stands on the plinth
    const yb = Y0 + 0.07, SC = mul(new THREE.Matrix4().makeTranslation(0, yb, 0), new THREE.Matrix4().makeScale(1.1, 1.1, 1.1), new THREE.Matrix4().makeTranslation(0, -yb, 0));
    apply(F.slice(1), SC);
    L.bronze.push(...apply(F, MQ));
    kit.collideCircle(QX, QZ, 0.86, 2.8);
  }

  // =====================================================================================================
  // 4. House of Imagination: bronze posts in the round plaza on the Siebel Center courtyard lawn
  // =====================================================================================================
  {
    let ax = 214.5, az = -745.8, tx = 0.88, tz = -0.476, nx = -0.476, nz = -0.88;
    const fp = kit.footprint('w138519998');
    if (fp) {
      const r = fp.outer, n = r.length;
      let A = 0; for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
      const s = A > 0 ? 1 : -1;
      let bi = 0, bd = 1e9; r.forEach((p, i) => { const d = Math.hypot(p[0] - 214.5, p[1] + 745.8); if (d < bd) { bd = d; bi = i; } });
      const p = r[bi], q = r[(bi + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (bd < 3 && len > 15) { ax = p[0]; az = p[1]; tx = (q[0] - p[0]) / len; tz = (q[1] - p[1]) / len; nx = tz * s; nz = -tx * s; }
    }
    // Howard Ben Tré's "House of Imagination": in the round granite plaza on the courtyard lawn (OSM n2699377857,
    // matching the plaza in aerial imagery); the plaza and its benches are built by more-art.js
    const GX = 230.1, GZ = -773.1;
    const MG = TR(GX, 0, GZ, Math.atan2(nx, nz));           // local +z out toward the lawn, x along the plinth
    const BRN = '#7a4728', PALE = '#e0d1a2';
    const G = [];
    // spindle: narrow foot, fullest at the band, tapering up to a neck that flares into the cap
    const KT = [0, 0.12, 0.28, 0.44, 0.6, 0.76, 0.9, 0.97, 1], KF = [0.42, 0.66, 0.9, 1, 0.93, 0.76, 0.55, 0.46, 0.58];
    const sp = (t) => { let i = 0; while (i < KT.length - 2 && t > KT[i + 1]) i++; const u = (t - KT[i]) / (KT[i + 1] - KT[i]); return KF[i] + (KF[i + 1] - KF[i]) * u * u * (3 - 2 * u); };
    const post = (x, z, H, R, capL, capW, capRy, lean, tilt = 0) => {
      const prof = (t0, t1, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; o.push([sp(t) * R, t * H]); } return o; };
      const parts = [col(lathe(prof(0, 0.38, 7), { seg: 16, smooth: 1 }), BRN), col(lathe(prof(0.38, 0.5, 2), { seg: 16, smooth: 1 }), PALE), col(lathe(prof(0.5, 1, 9), { seg: 16, smooth: 1 }), BRN)];
      // cap: a flat, rounded stadium-shaped slab, polished pale on top and round the edge, bronze underneath
      const sh = new THREE.Shape(), hl = capL / 2 - capW / 2, rw = capW / 2;
      sh.absarc(hl, 0, rw, -Math.PI / 2, Math.PI / 2, false); sh.absarc(-hl, 0, rw, Math.PI / 2, Math.PI * 1.5, false);
      const cap = new THREE.ExtrudeGeometry(sh, { depth: 0.17, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2, curveSegments: 8 });
      cap.rotateX(-Math.PI / 2).rotateZ(tilt).translate(0, H + 0.05, 0).rotateY(capRy);
      const cn = cap.attributes.normal, cc = new Float32Array(cn.count * 3), a = new THREE.Color(PALE), b = new THREE.Color(BRN);
      for (let i = 0; i < cn.count; i++) { const c = cn.getY(i) > -0.35 ? a : b; cc.set([c.r, c.g, c.b], i * 3); }
      cap.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      parts.push(cap);
      const m = new THREE.Matrix4().makeShear(0, 0, lean[0], lean[1], 0, 0);
      for (const g of parts) { g.applyMatrix4(m); g.translate(x, 0, z); G.push(g); }
      return [x, z];
    };
    const posts = [post(-1.65, 0.3, 2.9, 0.31, 1.25, 0.5, 0.6, [0.02, 0], 0.1), post(0.05, -0.3, 3.4, 0.36, 1.8, 0.64, 0.05, [0, 0.015]), post(1.7, 0.35, 3.05, 0.32, 1.3, 0.52, -0.55, [-0.025, 0], -0.1)];
    L.bronze.push(...apply(G, MG));
    for (const [x, z] of posts) { const p = at(MG, x, 0, z); kit.collideCircle(p.x, p.z, 0.36, 3.4); }
  }

  // ---------------------------------------------------------------- figures: undo the shader's wall-base darkening
  // (the landmark shader darkens upright faces below 1.6 m as contact shading; painted clothes should keep their colour)
  for (const g of [...L.paint, ...L.bronze]) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    if (!c || !n) continue;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) >= 0.8) continue;
      const t = Math.min(1, Math.max(0, p.getY(i) / 1.6)), k = 1 / (0.74 + 0.26 * t * t * (3 - 2 * t));
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
  }

  // ---------------------------------------------------------------- materials, one mesh each
  const object = new THREE.Group();
  const mats = {
    paint: kit.material({ color: '#ffffff', kind: 2, rough: 0.55, metal: 0.05, vertexColors: true }),
    bronze: kit.material({ color: '#ffffff', kind: 5, rough: 0.45, metal: 0.6, vertexColors: true }),
    rust: kit.material({ color: '#4a3426', kind: 5, rough: 0.78, metal: 0.28 }),
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.88, vertexColors: true }),
  };
  for (const k of Object.keys(L)) if (L[k].length) object.add(kit.merge(L[k], mats[k]));
  return { object };
}
