// More campus art, modelled from reference photos (Wikimedia Commons, Krannert Art Museum, Street View May 2026,
// aerial imagery). Figures are stylised on purpose (clean rounded forms, no attempt at real faces).
//  - Gelvin Garden (H. I. and Mabery D. Gelvin Garden, Terry Harkness 1990), the forecourt of Krannert Art Museum
//    along Peabody Drive, with Tom Otterness's four bronzes (1994, dark grey bronze with an olive patina, worn lighter where touched):
//      "Feet": two giant bare feet cut off at the ankle, side by side on bluestone flags under the tree in the
//        hedged garden room at the east end, toes to the west;
//      "Cat with Woman": a big seated cat in a bowler hat, staring eyes and a long drooping nose, front paws curled
//        over the edge of an exposed-aggregate concrete bench, its tail wrapped round, a tiny woman at its hip;
//      "Cops Cleaning Up": two little round-headed policemen in peaked caps, one sweeping with a push broom, one
//        with a scoop, pushing a heap of giant one-cent pieces across the concrete;
//      "Radical Rich": two tiny men on their knees sawing with a two-man saw through the octagonal concrete
//        base of a light post in the bed beside the path.
//    Also in the forecourt: the tall brown-painted steel sculpture on the lawn panel at the west end (a leaning
//    stalk and tube from a square base plate, a knob, a disc with a black triangle, a stepped bar, a big thin arc
//    and two swooping rods), and the verdigris bronze figure built of slabs on a white plinth on the little plaza
//    against the museum's limestone wall.
//  - Howard Ben Tré's two pieces in the Siebel Center for Computer Science courtyard (gifts of the Siebel Systems
//    board): "House of Imagination" (three 9 ft bronze columns, modelled in eng-quad-art.js) stands in a round
//    plaza: pale paving, a red granite ring and three curved granite benches, with a walk out to the north-west.
//    "Seat of Ingenuity" sits in the round clearing under the trees north of the main walk: a pale stone pad, a
//    curved granite bench with a cast-glass seat round its west side and a granite drum with a glass block in the
//    middle (no ground photo found: the layout is from aerial imagery, the forms from Ben Tré's benches).
//  - The memorial marker at the Armory's west side, on the grass strip along Fourth Street (OSM: war memorial;
//    the Armory was ringed with the 1920 memorial trees for the war dead): a square limestone pedestal with a
//    bullnosed cap on a concrete pad, a small bronze plaque on its north face.
// Four meshes: stone / concrete / paving (vertex colours), bronze (vertex colours), painted steel (vertex colours)
// and cast glass. Trees and hedges through kit.tree / kit.shrub.
export const meta = { name: 'More campus art', osm: [] };

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = { stone: [], bronze: [], steel: [], glass: [] };
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- deterministic noise
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------- geometry helpers
  const col = (g, hex) => kit.tint(g, hex);
  const ell = (rx, ry, rz, x, y, z, ws = 10, hs = 7) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  const ball = (p, r, ws = 8, hs = 6) => ell(r, r, r, p.x, p.y, p.z, ws, hs);
  // tapered tube from a to b
  const limb = (a, b, ra, rb, seg = 8, open = true) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, open);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // ellipsoid whose long axis runs from a to b
  const pod = (a, b, rw, rd, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const g = new THREE.SphereGeometry(1, seg, 6).scale(rw, len / 2, rd);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // lathe around +y from a [[r, y]] profile; sx/sz squash the section
  const lathe = (prof, { seg = 14, sx = 1, sz = 1, smooth = 2 } = {}) => {
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    if (smooth > 1 && pts.length > 2) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    const g = new THREE.LatheGeometry(pts, seg);
    if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
    g.computeVertexNormals();
    return g;
  };
  const box = (w, h, d, x, y, z, ry = 0) => kit.box(w, h, d, x, y, z, ry);
  const cyl = (r0, r1, h, x, y, z, seg = 12) => kit.cyl(r0, r1, h, x, y, z, seg);
  const apply = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const TR = (x, y, z, ry = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  const RX = (a) => new THREE.Matrix4().makeRotationX(a);
  const RY = (a) => new THREE.Matrix4().makeRotationY(a);
  const RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  const mul = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m);
  // annulus sector (r0..r1, angles a0..a1 measured from +x toward +z) extruded from y0 to y1
  const sector = (r0, r1, a0, a1, y0, y1, n = 16) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }
    return kit.extrude(A < 0 ? pts : pts.reverse(), y0, y1);
  };
  const disc = (r, y0, y1, x, z, seg = 32) => new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1).translate(x, (y0 + y1) / 2, z);
  // sweep along +x of upper half-sections (flat bottom): secs = [[x, halfWidth, height]], a rounded body
  const sweep = (secs, n = 10) => {
    const pos = [], idx = [], W = n + 1;
    for (const [x, w, h] of secs) for (let j = 0; j <= n; j++) {
      const t = Math.PI * j / n, s = Math.sin(t);
      pos.push(x, h * Math.pow(s, 0.7), w * Math.cos(t));
    }
    for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d);
    }
    // end caps (fans to the middle of the base line)
    const cap = (i, flip) => {
      const [x, , h] = secs[i], k = pos.length / 3; pos.push(x, h * 0.4, 0);
      for (let j = 0; j < n; j++) { const a = i * W + j; if (flip) idx.push(k, a, a + 1); else idx.push(k, a + 1, a); }
    };
    cap(0, false); cap(secs.length - 1, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    g.computeVertexNormals(); return g;
  };

  // =====================================================================================================
  // 1. Gelvin Garden, Krannert Art Museum
  // =====================================================================================================
  // Otterness bronzes: dark grey bronze, olive patina on the tops and in the recesses, worn lighter on the
  // parts people touch (the cat's nose, eye rims, hat, fingers); OT collects them for the patina pass below
  const BRZ = '#4c4e47', BRZ2 = '#55574c', BRZ_HI = '#77756a', OT = [];
  {
    // ---------------- the hedged garden room at the east end: bluestone flags under the tree, boxwood hedges
    const F = [];
    {
      const x0 = -337.2, x1 = -326.0, z0 = 624.6, z1 = 630.25;
      F.push(col(box(x1 - x0, 0.05, z1 - z0, (x0 + x1) / 2, 0.0, (z0 + z1) / 2), '#5a5a58'));   // joint bed
      // irregular rectangular flags in courses
      let z = z0 + 0.02;
      while (z < z1 - 0.1) {
        const d = Math.min(z1 - 0.02 - z, 0.5 + rnd() * 0.45);
        let x = x0 + 0.02;
        while (x < x1 - 0.1) {
          const w = Math.min(x1 - 0.02 - x, 0.55 + rnd() * 0.75);
          const t = rnd(), c = new THREE.Color('#6f7476').lerp(new THREE.Color(t < 0.5 ? '#8a8a82' : '#5d6870'), rnd() * 0.7);
          F.push(col(box(w - 0.025, 0.065, d - 0.025, x + w / 2, 0.0, z + d / 2), '#' + c.getHexString()));
          x += w;
        }
        z += d;
      }
      // the paved walks round it are the map's; an edging kerb of grey concrete on the open sides
      F.push(col(box(x1 - x0, 0.09, 0.12, (x0 + x1) / 2, 0, z0 - 0.06), '#a8a59c'));
      for (const g of F) L.stone.push(g);
      // the tree over the flags (heart-shaped leaves; a small ornamental) and the boxwood hedges
      kit.tree(-330.6, 0, 624.4, 7.5, 'orn');
      const hedge = (ax, az, bx, bz, h = 0.9) => {
        const n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 0.85));
        for (let i = 0; i <= n; i++) { const t = i / n; kit.shrub(ax + (bx - ax) * t, 0, az + (bz - az) * t, h * (0.92 + rnd() * 0.16), 1.15, [0.78, 0.9, 0.8]); }
      };
      hedge(-343.6, 621.6, -343.6, 631.8);   // west side of the room
      hedge(-343.0, 621.6, -337.0, 621.6);   // north side, up to the tree
      // perennial beds against the hedges (daylilies, grasses, hostas)
      for (const [x, z, h] of [[-341.5, 623.5, 0.6], [-340.2, 625.5, 0.7], [-341.6, 627.6, 0.55], [-338.6, 623.2, 0.6]])
        kit.shrub(x, 0, z, h, 1.3, [1.05, 1.1, 0.85]);
    }

    // ---------------- "Feet": two giant bare feet cut off flat at the ankle, toes to the west
    {
      // one foot: a slab in the outline of a foot (heel at x 0, toes toward +x), flat on top with rounded edges,
      // the arch drawn in on the inner side (+z for s = 1), five rounded toes lying on the ground in front
      const foot = (s) => {
        const G = [], sh = new THREE.Shape();
        const O = [[0.04, 0], [0.1, 0.19], [0.3, 0.26], [0.6, 0.255], [0.85, 0.29], [1.02, 0.3], [1.1, 0.2], [1.13, 0.0],
          [1.1, -0.22], [1.0, -0.3], [0.7, -0.29], [0.4, -0.27], [0.18, -0.24], [0.06, -0.15]];
        const pts = O.map(([x, z]) => new THREE.Vector2(x * 0.86, -z * s));
        sh.setFromPoints(new THREE.SplineCurve([...pts, pts[0]]).getPoints(40));
        const b = new THREE.ExtrudeGeometry(sh, { depth: 0.19, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 6 });
        b.rotateX(-Math.PI / 2).translate(0, 0.06, 0);
        G.push(b);
        // toes: five long, low, rounded fingers lying forward out of the front of the foot, the big toe on the inner
        // side, the rest stepping down and back toward the outer edge: [tip x, z, length, half-height, half-width]
        const toes = [[1.24, 0.17, 0.44, 0.115, 0.09], [1.23, 0.01, 0.4, 0.09, 0.062], [1.18, -0.112, 0.37, 0.083, 0.056], [1.11, -0.218, 0.34, 0.078, 0.052], [1.01, -0.306, 0.3, 0.07, 0.047]];
        for (const [x, z, len, hh, hw] of toes) G.push(pod(V(x - len, hh + 0.01, z * s * 0.96), V(x, hh + 0.005, z * s), hh, hw, 12));
        return G.map(g => col(g, BRZ));
      };
      const scale = 1.2, MF = mul(TR(-332.4, 0.065, 627.5, Math.PI), new THREE.Matrix4().makeScale(scale, scale, scale));   // toes to -x (west)
      // the right foot (on the north) a little ahead of the left, both splayed a touch
      const A = apply(foot(1), mul(MF.clone(), new THREE.Matrix4().makeTranslation(0.12, 0, 0.36), RY(0.05)));
      const B = apply(foot(-1), mul(MF.clone(), new THREE.Matrix4().makeTranslation(-0.1, 0, -0.38), RY(-0.07)));
      OT.push(...A, ...B);
      kit.collideBox(-333.2, 627.5, 1.9, 1.75, 0, 0.5);
    }

    // ---------------- "Cat with Woman" on a concrete bench
    {
      const BX = -339.7, BZ = 628.9;
      const S = [];
      // exposed-aggregate concrete bench: a thick slab on two blocks
      S.push(col(box(1.9, 0.12, 0.52, 0, 0.36, 0), '#b9b4a6'), col(box(0.32, 0.36, 0.44, -0.62, 0, 0), '#aaa597'), col(box(0.32, 0.36, 0.44, 0.62, 0, 0), '#aaa597'));
      L.stone.push(...apply(S, TR(BX, 0, BZ)));
      kit.collideBox(BX, BZ, 1.9, 0.55, 0, 0.5);
      // the cat sits on the east end, facing south over the bench's front edge (+z local; front edge at z 0.28)
      const C = [], HI = [], Y = 0.48;
      const M4 = () => new THREE.Matrix4();
      // hunched pear-shaped body: broad on the bench, narrowing to sloping shoulders, leaning forward
      C.push(lathe([[0.27, 0], [0.31, 0.08], [0.3, 0.22], [0.26, 0.38], [0.21, 0.52], [0.17, 0.62], [0.15, 0.7], [0.12, 0.76]], { seg: 18, sx: 1.0, sz: 0.8 })
        .applyMatrix4(mul(M4().makeTranslation(0, Y, -0.06), RX(0.16))));
      // haunches: big flattened ovals on either side, the hind feet out in front of them, toes over the edge
      for (const sx of [-1, 1]) {
        C.push(ell(0.11, 0.2, 0.25, sx * 0.29, Y + 0.17, -0.02, 14, 10));
        C.push(ell(0.075, 0.05, 0.13, sx * 0.34, Y + 0.045, 0.17, 10, 6));
        for (let k = 0; k < 3; k++) {
          const fx = sx * 0.34 + (k - 1) * 0.045;
          HI.push(pod(V(fx, Y + 0.04, 0.24), V(fx + (k - 1) * 0.012, Y + 0.025, 0.3), 0.026, 0.026, 6));
          HI.push(ball(V(fx + (k - 1) * 0.012, Y + 0.02, 0.3), 0.027, 7, 5));
        }
      }
      // long arms down from the sloping shoulders, elbows a touch out, to big splayed paws on the bench edge,
      // four long fingers each hanging over it
      for (const sx of [-1, 1]) {
        const sh = V(sx * 0.22, Y + 0.6, 0.12), el = V(sx * 0.28, Y + 0.33, 0.2), wr = V(sx * 0.25, Y + 0.07, 0.235);
        C.push(ball(sh, 0.085, 12, 8), ball(el, 0.068, 10, 7));
        C.push(limb(sh, el, 0.08, 0.068, 12), limb(el, wr, 0.068, 0.06, 12));
        C.push(ell(0.1, 0.05, 0.075, wr.x, Y + 0.04, 0.245, 12, 6));
        for (let k = 0; k < 4; k++) {
          const o = (k - 1.5), fx = wr.x + o * 0.05, tx = wr.x + o * 0.072;
          HI.push(pod(V(fx, Y + 0.045, 0.25), V(tx, Y + 0.03, 0.305), 0.031, 0.031, 6));
          HI.push(pod(V(tx, Y + 0.025, 0.305), V(tx + o * 0.01, Y - 0.12, 0.312), 0.03, 0.03, 6));
        }
      }
      // head: wider than tall, a soft muzzle below, two pointed upright ears, big ringed eyes set close
      // and a long nose drooping from between them down past the chin
      const H = V(0, Y + 0.88, 0.15);
      C.push(ell(0.27, 0.19, 0.2, H.x, H.y, H.z, 18, 12));
      C.push(ell(0.17, 0.1, 0.13, 0, H.y - 0.1, H.z + 0.07, 12, 8));
      HI.push(pod(V(0, H.y + 0.01, H.z + 0.2), V(0, H.y - 0.17, H.z + 0.285), 0.038, 0.042, 10));
      HI.push(ell(0.05, 0.055, 0.048, 0, H.y - 0.185, H.z + 0.28, 10, 7));
      for (const sx of [-1, 1]) {
        C.push(ell(0.075, 0.08, 0.05, sx * 0.085, H.y + 0.035, H.z + 0.165, 12, 8));                         // eyeball
        HI.push(new THREE.TorusGeometry(0.073, 0.014, 6, 18).translate(sx * 0.085, H.y + 0.035, H.z + 0.2));  // its rim
        C.push(ell(0.03, 0.033, 0.02, sx * 0.075, H.y + 0.03, H.z + 0.21, 8, 6));                             // pupil
        const ear = lathe([[0.07, 0], [0.066, 0.04], [0.045, 0.085], [0.02, 0.12], [0.001, 0.13]], { seg: 10, sz: 0.5 });
        C.push(ear.applyMatrix4(mul(M4().makeTranslation(sx * 0.2, H.y + 0.08, H.z - 0.03), RZ(-sx * 0.5))));
      }
      // a small bowler hat on top between the ears
      HI.push(lathe([[0.001, 0.12], [0.06, 0.115], [0.082, 0.085], [0.088, 0.03], [0.092, 0.015], [0.13, 0.008], [0.14, -0.005], [0.001, -0.01]], { seg: 16, smooth: 1 })
        .applyMatrix4(mul(M4().makeTranslation(0, H.y + 0.18, H.z - 0.02), RX(0.12), M4().makeScale(1.1, 1.1, 1.1))));
      // tail: from the back round the west side, curling forward along the bench, the tip turned up
      const tail = new THREE.CatmullRomCurve3([V(0.02, Y + 0.06, -0.3), V(-0.24, Y + 0.055, -0.33), V(-0.47, Y + 0.055, -0.18), V(-0.53, Y + 0.055, 0.04), V(-0.47, Y + 0.08, 0.18), V(-0.4, Y + 0.15, 0.2)]);
      C.push(new THREE.TubeGeometry(tail, 20, 0.055, 8, false));
      C.push(ball(V(-0.4, Y + 0.15, 0.2), 0.055));
      // the little woman (about a quarter of the cat's height) clinging to the cat's left forearm, feet off the bench
      const WT = mul(M4().makeTranslation(0.37, Y + 0.12, 0.31), RZ(0.22), RY(-0.5), M4().makeScale(1.2, 1.2, 1.2));
      C.push(lathe([[0.055, 0], [0.058, 0.06], [0.04, 0.13], [0.05, 0.19], [0.035, 0.23], [0.001, 0.24]], { seg: 10, sz: 0.85 }).applyMatrix4(WT));
      const wh = at(WT, 0, 0.285, 0);
      HI.push(ball(wh, 0.05, 10, 8)); C.push(ell(0.056, 0.038, 0.056, wh.x + 0.004, wh.y + 0.022, wh.z - 0.01, 10, 6));   // head, hair
      const wsL = at(WT, 0, 0.2, 0.045), wsR = at(WT, 0, 0.2, -0.045);
      HI.push(limb(wsL, V(0.29, Y + 0.31, 0.29), 0.018, 0.016, 6), limb(V(0.29, Y + 0.31, 0.29), V(0.235, Y + 0.31, 0.24), 0.016, 0.015, 6));
      HI.push(limb(wsR, V(0.33, Y + 0.28, 0.17), 0.018, 0.016, 6), limb(V(0.33, Y + 0.28, 0.17), V(0.27, Y + 0.28, 0.16), 0.016, 0.015, 6));
      C.push(limb(at(WT, 0, 0.03, 0.03), V(0.28, Y + 0.1, 0.3), 0.022, 0.017, 6), limb(at(WT, 0, 0.03, -0.03), V(0.38, Y + 0.0, 0.25), 0.022, 0.017, 6));
      for (const g of C) col(g, BRZ);
      for (const g of HI) { col(g, BRZ_HI); C.push(g); }
      OT.push(...apply(C, TR(BX + 0.42, 0, BZ - 0.02)));
    }

    // ---------------- "Cops Cleaning Up": two cops pushing a heap of giant pennies across the concrete
    {
      const PX = -326.4, PZ = 631.8, P = [];
      // concrete apron with a pebble edge
      P.push(col(disc(1.5, 0, 0.07, 0, 0, 28), '#b6b1a5'));
      for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = 1.52 + rnd() * 0.2; P.push(col(ell(0.05 + rnd() * 0.04, 0.03, 0.04 + rnd() * 0.04, Math.cos(a) * r, 0.0, Math.sin(a) * r, 5, 3), rnd() < 0.5 ? '#8e8678' : '#a79e8c')); }
      L.stone.push(...apply(P, TR(PX, 0, PZ)));
      const C = [];
      // the pennies: a heap between the cops, some tilted, some on edge
      for (let i = 0; i < 30; i++) {
        const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.62, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 0.8;
        const h = 0.045 + (0.62 - r) * 0.18 * rnd();
        const c = new THREE.CylinderGeometry(0.135, 0.135, 0.028, 18, 1).applyMatrix4(mul(new THREE.Matrix4().makeTranslation(x, h, z), RY(rnd() * TAU), RX((rnd() - 0.5) * 0.6), RZ((rnd() - 0.5) * 0.4)));
        C.push(col(c, i % 3 ? BRZ : BRZ2));
      }
      // a cop: round head, peaked cap, round belly, suspenders, big round shoes
      const cop = (m, tool) => {
        const G = [];
        for (const sx of [-1, 1]) { G.push(limb(V(sx * 0.07, 0.36, 0), V(sx * 0.08, 0.08, 0.02), 0.06, 0.05, 8)); G.push(ell(0.07, 0.05, 0.11, sx * 0.08, 0.05, 0.05)); }
        G.push(lathe([[0.09, 0.32], [0.14, 0.4], [0.15, 0.5], [0.12, 0.6], [0.08, 0.66]], { seg: 14, sz: 0.85 }));
        G.push(ball(V(0, 0.76, 0.01), 0.1, 12, 9));
        G.push(cyl(0.085, 0.09, 0.06, 0, 0.82, 0, 12), cyl(0.105, 0.105, 0.025, 0, 0.88, 0, 12), box(0.13, 0.012, 0.09, 0, 0.83, 0.1));   // cap and visor
        G.push(ell(0.025, 0.02, 0.03, 0, 0.74, 0.1));   // nose
        // arms forward and down to the tool handle
        G.push(limb(V(-0.12, 0.6, 0), V(-0.1, 0.48, 0.22), 0.035, 0.03, 6), limb(V(0.12, 0.6, 0), V(0.05, 0.56, 0.24), 0.035, 0.03, 6));
        G.push(ball(V(-0.1, 0.48, 0.22), 0.035), ball(V(0.05, 0.56, 0.24), 0.035));
        // the tool: a long handle down past the hands to the head on the ground ahead
        const h0 = V(0.08, 0.6, 0.18), h1 = V(-0.12, 0.05, 0.72);
        G.push(limb(h0, h1, 0.014, 0.014, 6));
        if (tool === 'broom') G.push(box(0.34, 0.08, 0.07, h1.x, 0.0, h1.z, 0.3));
        else G.push(new THREE.BoxGeometry(0.22, 0.02, 0.26).applyMatrix4(mul(new THREE.Matrix4().makeTranslation(h1.x, 0.035, h1.z + 0.05), RX(-0.15))), box(0.22, 0.08, 0.015, h1.x, 0.02, h1.z - 0.07));
        return apply(G.map(g => col(g, BRZ)), m);
      };
      C.push(...cop(TR(-0.95, 0, 0.1, Math.PI * 0.5 + 0.3), 'broom'), ...cop(TR(0.95, 0, -0.1, -Math.PI * 0.5 + 0.25), 'scoop'));
      OT.push(...apply(C, TR(PX, 0.07, PZ)));
      kit.collideCircle(PX, PZ, 1.25, 0.9);
    }

    // ---------------- "Radical Rich": two tiny men sawing at the base of a light post in the bed beside the walk
    {
      const LX = -342.3, LZ = 618.0, S = [], B = [];
      // the light post: an octagonal concrete base stepping in twice, a dark pole and a frosted globe
      { const g = lathe([[0.25, 0], [0.25, 0.3], [0.2, 0.37], [0.2, 0.56], [0.15, 0.62], [0.15, 0.74], [0.07, 0.76]], { seg: 8, smooth: 1 }).toNonIndexed(); g.computeVertexNormals(); S.push(col(g, '#97958e')); }   // faceted
      S.push(col(ball(V(0, 4.15, 0), 0.24, 14, 10), '#e8e6df')); kit.lamp(LX, 4.15, LZ, 0.48, 48);
      L.stone.push(...apply(S, TR(LX, 0, LZ, Math.PI / 8)));
      B.push(col(cyl(0.065, 0.075, 3.25, 0, 0.72, 0, 10), '#1f2226'), col(cyl(0.09, 0.07, 0.18, 0, 3.92, 0, 10), '#1f2226'));
      // the saw goes through the base at shin height; a man on his knees at each end
      B.push(col(box(1.0, 0.07, 0.006, 0, 0.12, 0), '#58504a'));
      const man = (sx) => {
        const G = [], x = sx * 0.5;
        G.push(ell(0.05, 0.035, 0.08, x + sx * 0.02, 0.03, 0.0));                                  // knees / shins
        G.push(pod(V(x + sx * 0.05, 0.05, 0), V(x + sx * 0.04, 0.2, 0), 0.05, 0.04, 8));            // body
        G.push(ball(V(x + sx * 0.03, 0.25, 0), 0.04, 10, 8));                                        // head
        G.push(limb(V(x + sx * 0.03, 0.17, 0.03), V(x - sx * 0.03, 0.13, 0.0), 0.012, 0.01, 5));    // arms to the handle
        G.push(limb(V(x + sx * 0.03, 0.17, -0.03), V(x - sx * 0.03, 0.12, 0.0), 0.012, 0.01, 5));
        G.push(limb(V(x - sx * 0.02, 0.09, 0), V(x - sx * 0.02, 0.16, 0), 0.012, 0.012, 5));        // saw handle
        return G.map(g => col(g, BRZ));
      };
      B.push(...man(-1), ...man(1));
      OT.push(...apply(B, TR(LX, 0, LZ, 0.2)));
      kit.collideCircle(LX, LZ, 0.32, 4);
    }

    // ---------------- the brown-painted steel sculpture on the lawn panel at the west end
    {
      const SX = -388.6, SZ = 629.8, ST = [];
      L.stone.push(col(box(1.5, 0.22, 1.5, SX, 0, SZ), '#aaa69c'));
      const R = '#5b3a2c', R2 = '#4c3024';
      const M = TR(SX, 0.22, SZ, 0.12);     // local x across the view from Peabody, +z toward the street
      const G = [];
      G.push(col(box(1.15, 0.04, 1.15, 0, 0, 0), R2));                                             // base plate
      // the main stalk: a flat bar rising with a slight bend, splitting into two thin blades
      G.push(col(limb(V(0.05, 0.02, 0), V(-0.12, 2.0, 0.02), 0.07, 0.06, 4, false).scale(1, 1, 0.45), R));
      G.push(col(limb(V(-0.12, 2.0, 0.02), V(-0.02, 3.25, 0), 0.06, 0.05, 4, false).scale(1, 1, 0.45), R));
      G.push(col(limb(V(-0.05, 0.02, 0.05), V(-0.42, 2.2, 0.05), 0.025, 0.02, 4, false).scale(1, 1, 0.5), R));   // thin blade leaning west
      // the leaning tube by the base and the ring at its foot
      G.push(col(limb(V(0.12, 0.02, 0.1), V(0.04, 1.3, 0.08), 0.1, 0.09, 12, false), R));
      G.push(col(new THREE.TorusGeometry(0.22, 0.018, 6, 20).translate(-0.12, 0.24, 0.06), R));
      // the knob, the disc with its black triangle, the stepped bar
      G.push(col(cyl(0.09, 0.09, 0.22, -0.02, 3.2, 0, 12), R));
      G.push(col(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 28).rotateX(Math.PI / 2).translate(0.02, 3.85, 0.0), R));
      const tri = new THREE.Shape([new THREE.Vector2(-0.1, -0.08), new THREE.Vector2(0.1, -0.08), new THREE.Vector2(0, 0.1)]);
      G.push(col(new THREE.ExtrudeGeometry(tri, { depth: 0.012, bevelEnabled: false }).translate(0.08, 3.68, 0.016), '#1a1716'));
      G.push(col(new THREE.ExtrudeGeometry(tri, { depth: 0.012, bevelEnabled: false }).translate(0.08, 3.68, -0.028), '#1a1716'));
      const steps = [[0.42, 3.9], [0.42, 4.1], [0.55, 4.1], [0.55, 3.75], [0.7, 3.75], [0.7, 3.55]];
      for (let i = 0; i < steps.length - 1; i++) G.push(col(limb(V(steps[i][0], steps[i][1], 0), V(steps[i + 1][0], steps[i + 1][1], 0), 0.028, 0.028, 4), R));
      // the big thin arc round the disc's left and the two swooping rods on top
      G.push(col(new THREE.TorusGeometry(0.78, 0.022, 5, 30, Math.PI * 1.25).rotateZ(Math.PI * 0.45).translate(0.0, 3.95, -0.03), R));
      const rod = (pts, r) => G.push(col(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 18, r, 5, false), R));
      rod([[0.0, 4.2, 0], [0.12, 4.9, 0.02], [0.32, 5.7, 0.04], [0.42, 6.4, 0.02]], 0.03);
      rod([[0.02, 4.4, 0], [-0.35, 5.05, 0], [-0.9, 5.4, 0.02], [-1.3, 5.42, 0.05]], 0.022);
      L.steel.push(...apply(G, M));
      kit.collideBox(SX, SZ, 1.5, 1.5, 0, 6);
    }

    // ---------------- the verdigris slab figure on the plaza against the museum's limestone wall
    {
      const FX = -376.2, FZ = 619.8;
      L.stone.push(col(box(7.8, 0.04, 7.4, -376.4, 0, 620.0), '#cfcbc0'), col(box(1.05, 0.18, 1.05, FX, 0.04, FZ), '#e4e1d9'));
      const G = [], VG = '#6b8c80', VG2 = '#4e6e63', VG3 = '#86a397';
      const slab = (w, h, d, x, y, z, ry = 0, rz = 0, c = VG) => G.push(col(new THREE.BoxGeometry(w, h, d).applyMatrix4(mul(new THREE.Matrix4().makeTranslation(x, y + h / 2, z), RY(ry), RZ(rz))), c));
      // legs: two narrow planks
      slab(0.14, 0.92, 0.12, -0.09, 0, 0, 0.1, 0.02, VG2); slab(0.13, 0.88, 0.12, 0.1, 0, 0.02, -0.1, -0.02, VG2);
      // the body: a dark core in a lattice of short horizontal and upright plates
      slab(0.36, 1.0, 0.2, 0, 0.82, -0.02, 0.04, 0, VG2);
      for (let i = 0; i < 6; i++) {
        slab(0.4 + rnd() * 0.12, 0.05, 0.27, (rnd() - 0.5) * 0.08, 0.88 + i * 0.16, 0.01, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.08, i % 2 ? VG : VG3);
        slab(0.06, 0.13, 0.25, (rnd() - 0.5) * 0.3, 0.93 + i * 0.16, 0.02, (rnd() - 0.5) * 0.4, 0, VG);
      }
      // the wings: broad plates either side, splayed, and a narrow blade down to the left
      slab(0.05, 1.15, 0.34, 0.34, 0.6, 0.02, -0.35, 0.08, VG3);
      slab(0.05, 1.1, 0.3, -0.33, 0.45, 0.0, 0.35, -0.16, VG);
      slab(0.04, 0.72, 0.12, -0.47, 0.42, 0.06, 0.2, -0.35, VG2);
      slab(0.04, 0.5, 0.2, 0.47, 1.2, 0.05, -0.3, -0.28, VG2);
      slab(0.72, 0.06, 0.3, 0, 1.76, 0, 0.08, 0.05, VG);      // shoulders
      // head: a block with a fan-shaped crest sweeping to the right
      slab(0.2, 0.22, 0.18, 0, 1.82, 0, 0.2, 0, VG2);
      const fan = new THREE.Shape(); fan.moveTo(-0.06, 0); fan.lineTo(-0.28, 0.14); fan.lineTo(-0.12, 0.26); fan.lineTo(0.22, 0.24); fan.lineTo(0.32, 0.07); fan.lineTo(0.06, 0);
      G.push(col(new THREE.ExtrudeGeometry(fan, { depth: 0.06, bevelEnabled: false }).translate(0, 2.0, -0.03), VG));
      L.bronze.push(...apply(G, mul(TR(FX, 0.22, FZ, 0.1), new THREE.Matrix4().makeScale(1.15, 1.15, 1.15))));
      kit.collideBox(FX, FZ, 1.05, 1.05, 0, 2.5);
    }
  }

  // =====================================================================================================
  // 2. Siebel Center courtyard: House of Imagination plaza and Seat of Ingenuity
  // =====================================================================================================
  {
    // House of Imagination: the bronze columns are eng-quad-art.js's; this is their round plaza
    const HX = 230.1, HZ = -773.1, G = [];
    G.push(col(disc(3.95, 0, 0.04, 0, 0, 40), '#c9bfae'));                    // pale outer ring
    G.push(col(sector(2.25, 3.05, 0, TAU, 0.0, 0.05, 40), '#8a4c44'));         // red granite ring
    G.push(col(disc(2.25, 0, 0.055, 0, 0, 32), '#d8d0c2'));                   // pale centre under the columns
    // the walk out to the north-west (toward the main path)
    const pa = Math.atan2(-0.72, -0.69);   // direction in x/z
    G.push(col(box(1.8, 0.04, 7.2, Math.cos(pa) * 7.3, 0, Math.sin(pa) * 7.3, -pa + Math.PI / 2), '#c9bfae'));
    // three curved granite benches round the ring, open toward the walk
    for (const c of [pa + 2 * Math.PI / 3 - 0.08, pa + Math.PI, pa + 4 * Math.PI / 3 + 0.08]) {
      G.push(col(sector(3.15, 3.62, c - 0.42, c + 0.42, 0.04, 0.38, 12), '#9d968d'));
      G.push(col(sector(3.1, 3.67, c - 0.44, c + 0.44, 0.38, 0.46, 12), '#a9a297'));
      kit.collideCircle(HX + Math.cos(c) * 3.4, HZ + Math.sin(c) * 3.4, 0.6, 0.5);
      kit.collideCircle(HX + Math.cos(c - 0.3) * 3.4, HZ + Math.sin(c - 0.3) * 3.4, 0.45, 0.5);
      kit.collideCircle(HX + Math.cos(c + 0.3) * 3.4, HZ + Math.sin(c + 0.3) * 3.4, 0.45, 0.5);
    }
    L.stone.push(...apply(G, TR(HX, 0, HZ)));

    // Seat of Ingenuity: a pale pad in the clearing, a curved bench round its west side, a drum in the middle
    const SX = 215.0, SZ = -795.4, S = [], GL = [];
    S.push(col(disc(2.45, 0, 0.05, 0, 0, 36), '#cdc6b8'));
    S.push(col(sector(1.55, 2.0, Math.PI * 0.5, Math.PI * 1.45, 0.05, 0.38, 16), '#3f3e3d'));   // dark granite base
    GL.push(sector(1.5, 2.05, Math.PI * 0.5 - 0.02, Math.PI * 1.45 + 0.02, 0.38, 0.5, 16));        // cast-glass seat
    S.push(col(cyl(0.46, 0.5, 0.42, 0, 0.05, 0, 20), '#3f3e3d'));
    GL.push(lathe([[0.001, 0.47], [0.36, 0.47], [0.4, 0.62], [0.36, 0.95], [0.001, 0.97]], { seg: 18, smooth: 1 }));
    L.stone.push(...apply(S, TR(SX, 0, SZ)));
    L.glass.push(...apply(GL, TR(SX, 0, SZ)));
    kit.collideCircle(SX, SZ, 0.5, 1);
    for (let a = Math.PI * 0.55; a < Math.PI * 1.45; a += 0.3) kit.collideCircle(SX + Math.cos(a) * 1.78, SZ + Math.sin(a) * 1.78, 0.3, 0.5);
  }

  // =====================================================================================================
  // 3. The memorial marker at the Armory, on the grass strip along Fourth Street
  // =====================================================================================================
  {
    const AX = -525.0, AZ = 296.0, G = [];
    G.push(col(box(1.35, 0.08, 1.35, 0, 0, 0), '#a8a59d'));
    G.push(col(box(0.8, 0.7, 0.8, 0, 0.08, 0), '#cfcabb'));
    G.push(col(box(0.86, 0.04, 0.86, 0, 0.78, 0), '#c6c1b2'));
    // bullnosed cap
    G.push(col(new THREE.CapsuleGeometry(0.07, 0.94, 3, 8).rotateZ(Math.PI / 2).translate(0, 0.89, 0.48), '#d6d1c3'));
    G.push(col(new THREE.CapsuleGeometry(0.07, 0.94, 3, 8).rotateZ(Math.PI / 2).translate(0, 0.89, -0.48), '#d6d1c3'));
    G.push(col(new THREE.CapsuleGeometry(0.07, 0.94, 3, 8).rotateX(Math.PI / 2).translate(0.48, 0.89, 0), '#d6d1c3'));
    G.push(col(new THREE.CapsuleGeometry(0.07, 0.94, 3, 8).rotateX(Math.PI / 2).translate(-0.48, 0.89, 0), '#d6d1c3'));
    G.push(col(box(0.96, 0.14, 0.96, 0, 0.82, 0), '#d6d1c3'));
    L.stone.push(...apply(G, TR(AX, 0, AZ)));
    L.bronze.push(col(box(0.26, 0.1, 0.012, AX, 0.5, AZ - 0.406), '#3e3328'));
    kit.collideBox(AX, AZ, 1.0, 1.0, 0, 0.95);
  }

  // ---------------------------------------------------------------- Otterness patina: olive-green on up-facing
  // surfaces, a darker green in the undersides and folds, a faint mottle; then into the bronze bucket
  {
    const olive = new THREE.Color('#5d6a4a'), deep = new THREE.Color('#34402f'), c0 = new THREE.Color();
    for (const g of OT) {
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      if (!n) g.computeVertexNormals();
      const N = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        c0.setRGB(c.getX(i), c.getY(i), c.getZ(i));
        const ny = N.getY(i), up = Math.max(0, ny), dn = Math.max(0, -ny);
        const h = Math.sin(p.getX(i) * 12.9898 + p.getY(i) * 78.233 + p.getZ(i) * 37.719) * 43758.5453, m = h - Math.floor(h);
        c0.lerp(olive, 0.2 * up * up + 0.1 * m).lerp(deep, 0.4 * dn);
        c0.multiplyScalar(0.94 + 0.12 * m);
        c.setXYZ(i, c0.r, c0.g, c0.b);
      }
    }
    L.bronze.push(...OT);
  }

  // ---------------------------------------------------------------- figures: undo the shader's wall-base darkening
  for (const g of L.bronze) {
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
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.86, vertexColors: true }),
    bronze: kit.material({ color: '#ffffff', kind: 5, rough: 0.45, metal: 0.5, vertexColors: true }),
    steel: kit.material({ color: '#ffffff', kind: 5, rough: 0.7, metal: 0.25, vertexColors: true }),
    glass: kit.material({ color: '#a9c8b4', kind: 2, rough: 0.18, metal: 0.05 }),
  };
  for (const k of Object.keys(L)) if (L[k].length) object.add(kit.merge(L[k], mats[k]));
  return { object };
}
