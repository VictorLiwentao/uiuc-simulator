// Alma Mater (Lorado Taft, bronze, unveiled 1929; at Green & Wright since 1962) and her granite pedestal.
// Research: Wikimedia Commons "Alma Mater by Lorado Taft" photos (front, 3/4, side with Altgeld, base without the
// bronze) plus the OSM artwork node 634161668 and the Alma Mater Plaza outline (way 534647611).
// She stands in front of a klismos-style throne with arms outstretched; behind her Labor (her right, bare-chested,
// blacksmith's apron) and Learning (her left, classical gown) clasp hands over the throne back. Group ~4.1 m high
// (13'6"), on a polished dark granite base (Charles Platt) with a projecting front panel and front step.
// She faces north-west, straight down the plaza strip toward the Green & Wright corner, Altgeld Hall at her back.
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const meta = {
  name: 'Alma Mater',
  osm: [],
};

// OSM artwork node (local metres) and facing (unit vector along the plaza strip, toward its NW end)
const SX = -102.0, SZ = -283.8;
const FX = -0.696, FZ = -0.718;
const TH = Math.atan2(FX, FZ);          // rotation.y that turns local +z (her front) to the facing

meta.flyover = { center: [SX, SZ], r: 18, h: 6, y: 3.2, a0: TH - 0.45 };

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bronzeG = [], darkG = [], lightG = [];

  // ---------------------------------------------------------------- geometry helpers (local frame: +z = her front)
  const ell = (rx, ry, rz, x, y, z, ws = 16, hs = 11) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);
  // limb from a to b, radius ra at a and rb at b
  const limb = (a, b, ra, rb, seg = 10) => {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const g = new THREE.CylinderGeometry(rb, ra, L, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };
  // lathe from [[r, y]] profile; seam at the back; optional open front; drapery folds that deepen toward the hem
  const lathe = (prof, { seg = 30, sz = 1, sx = 1, open = 0, folds = 0, amp = 0, fy0 = 0, fy1 = 1, smooth = 2 } = {}) => {
    // smooth the profile (Catmull-Rom through the given points) so silhouettes read as cloth, not cones
    let pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    if (smooth > 1 && pts.length > 2) pts = new THREE.SplineCurve(pts).getPoints((pts.length - 1) * smooth);
    let g = open ? new THREE.LatheGeometry(pts, seg, open, Math.PI * 2 - open * 2) : new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (folds) {
        const ph = Math.atan2(x, z), t = Math.min(1, Math.max(0, (fy1 - y) / (fy1 - fy0)));
        const k = 1 + amp * t * (Math.sin(folds * ph) + 0.45 * Math.sin(folds * 2.3 * ph + 1.3));
        x *= k; z *= k;
      }
      p.setXYZ(i, x * sx, y, z * sz);
    }
    if (!open) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); }
    g.computeVertexNormals();
    return g;
  };
  // sleeve / drape panel: 2D shape in (u along the arm, v up), extruded `d` thick, laid along xz direction (dx, dz)
  const panel = (shape2d, d, origin, dx, dz) => {
    const s = new THREE.Shape(shape2d.map(([u, v]) => new THREE.Vector2(u, v)));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 2 });
    g.translate(0, 0, -d / 2);
    g.rotateY(Math.atan2(-dz, dx));
    return g.translate(origin.x, origin.y, origin.z);
  };
  // put a figure built in its own frame (feet at origin, facing +z) into the statue frame
  const place = (geos, { x, y, z, yaw = 0, lean = 0, sx = 1, sz = 1 }) => {
    const m = new THREE.Matrix4().makeTranslation(x, y, z)
      .multiply(new THREE.Matrix4().makeRotationY(yaw))
      .multiply(new THREE.Matrix4().makeRotationX(lean))
      .multiply(new THREE.Matrix4().makeScale(sx, 1, sz));
    for (const g of geos) g.applyMatrix4(m);
    return m;
  };
  const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m);
  // two-segment arm from shoulder to hand, elbow pushed by `bend`
  const arm = (out, sh, hand, bend, r = [0.1, 0.085, 0.075, 0.06]) => {
    const el = sh.clone().lerp(hand, 0.5).add(bend);
    out.push(limb(sh, el, r[0], r[1]), limb(el, hand, r[2], r[3]), ell(r[1], r[1], r[1], el.x, el.y, el.z, 10, 7));
    return el;
  };
  const head = (out, m, s, hairBun) => {
    // s = head height; face points to +z in the figure frame
    const hy = 0;
    out.push(ell(0.38 * s, 0.5 * s, 0.44 * s, 0, hy, 0.02 * s));                     // skull/face
    out.push(ell(0.405 * s, 0.4 * s, 0.45 * s, 0, hy + 0.1 * s, -0.06 * s, 14, 9));  // hair cap
    out.push(ell(0.045 * s, 0.1 * s, 0.06 * s, 0, hy - 0.03 * s, 0.43 * s, 6, 5));   // nose
    out.push(ell(0.27 * s, 0.22 * s, 0.3 * s, 0, hy - 0.25 * s, 0.07 * s, 10, 7));   // jaw
    if (hairBun) out.push(ell(0.26 * s, 0.22 * s, 0.22 * s, 0, hy + 0.02 * s, -0.42 * s, 10, 7));
    for (const g of out) g.applyMatrix4(m);
    return out;
  };

  // ---------------------------------------------------------------- pedestal (polished dark granite) and platform
  const G = 0.15;                 // light granite platform top
  const P = 1.85;                 // pedestal top
  const B = P + 0.12;             // top of the bronze ground slab (figures stand here)
  lightG.push(kit.box(6.6, G, 5.8, 0, 0, 0.5));
  darkG.push(
    kit.box(5.0, 0.43, 3.5, 0, G, -0.1),            // plinth
    kit.box(3.3, 0.47, 0.5, 0, G, 1.9),             // front block / step
    kit.box(3.0, 0.08, 0.12, 0, G + 0.47, 1.71),    // step lip
    kit.box(4.1, 1.14, 2.9, 0, 0.58, -0.1),         // die
    kit.box(2.4, 1.14, 0.15, 0, 0.58, 1.425),       // front inscription panel
    kit.box(2.4, 1.14, 0.15, 0, 0.58, -1.625),      // rear panel
    kit.box(4.25, 0.13, 3.25, 0, 1.72, -0.1),       // cap
  );
  // incised inscription, read as pale lines: ALMA MATER / To thy happy children / of the future / those of the past / send greetings
  [[1.2, 0.075, 1.47], [0.95, 0.03, 1.34], [0.62, 0.03, 1.26], [0.72, 0.03, 1.18], [0.68, 0.03, 1.1]]
    .forEach(([w, h, y]) => lightG.push(kit.box(w, h, 0.012, 0, y, 1.503)));
  // the round granite bowls that flank the base
  for (const s of [-1, 1]) lightG.push(kit.cyl(0.27, 0.22, 0.42, s * 2.9, G, 1.0, 12), kit.cyl(0.29, 0.29, 0.05, s * 2.9, G + 0.42, 1.0, 12));

  // ---------------------------------------------------------------- bronze: ground slab and throne
  bronzeG.push(kit.box(3.9, 0.12, 2.7, 0, P, -0.1));
  const TZ = -0.82;               // throne back plane
  bronzeG.push(
    kit.box(1.62, 2.0, 0.2, 0, B, TZ),                       // back
    kit.box(1.8, 0.12, 0.34, 0, B + 2.0, TZ),                // back cornice
    kit.box(1.5, 0.1, 0.25, 0, B + 2.12, TZ - 0.02),         // crest
    kit.box(1.5, 0.14, 0.9, 0, B + 0.86, -0.4),              // seat
    new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20).rotateX(Math.PI / 2).translate(0, B + 1.25, TZ - 0.12), // state seal on the back
  );
  for (const s of [-1, 1]) {
    const x = s * 0.78;
    bronzeG.push(
      kit.box(0.2, 1.52, 0.86, x, B, -0.38),                 // arm side
      kit.box(0.24, 0.08, 1.0, x, B + 1.52, -0.36),          // arm rail
      new THREE.CylinderGeometry(0.17, 0.17, 0.26, 14).rotateZ(Math.PI / 2).translate(x, B + 1.52, 0.1), // top volute
      new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12).rotateZ(Math.PI / 2).translate(x, B + 1.33, 0.16),
      kit.box(0.17, 1.25, 0.14, x, B + 0.1, 0.12),           // front leg
      new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12).rotateZ(Math.PI / 2).translate(x, B + 0.13, 0.17),  // foot scroll
    );
  }
  bronzeG.push(kit.box(0.55, 0.1, 0.38, -0.98, B, 0.32, 0.4));  // the map book at Labor's feet

  // ---------------------------------------------------------------- Alma Mater (front centre, ~4.0 m)
  {
    const f = [], m = new THREE.Matrix4().makeTranslation(0, B, 0.38);
    // inner gown (visible in the open front of the academic robe)
    f.push(lathe([[0, 0], [0.5, 0], [0.5, 0.07], [0.46, 0.5], [0.4, 1.2], [0.35, 1.85], [0.31, 2.3], [0.33, 2.6], [0.37, 2.88], [0.37, 3.08], [0.27, 3.26], [0.12, 3.33], [0, 3.34]],
      { sz: 0.6, folds: 11, amp: 0.085, fy0: 0.1, fy1: 2.5 }));
    f.push(new THREE.TorusGeometry(0.325, 0.045, 6, 20).rotateX(Math.PI / 2).scale(1, 1, 0.62).translate(0, 2.6, 0));   // high waist band
    // academic robe, open at the front, falling in deep folds
    f.push(lathe([[0.6, 0.04], [0.58, 0.45], [0.52, 1.2], [0.47, 1.9], [0.45, 2.4], [0.46, 2.85], [0.47, 3.1], [0.36, 3.27], [0.17, 3.37], [0.08, 3.4]],
      { sz: 0.66, open: 0.58, folds: 9, amp: 0.12, fy0: 0.2, fy1: 3.0 }));
    // shoulder yoke and collar of the robe
    f.push(ell(0.56, 0.19, 0.31, 0, 3.17, -0.02), new THREE.TorusGeometry(0.19, 0.075, 8, 18).rotateX(Math.PI / 2 - 0.3).translate(0, 3.36, 0.0));
    f.push(limb(V(0, 3.26, 0), V(0, 3.52, 0.02), 0.115, 0.1));   // neck
    for (const g of f) g.applyMatrix4(m);
    bronzeG.push(...f);
    bronzeG.push(...head([], new THREE.Matrix4().makeTranslation(0, B + 3.75, 0.4), 0.52, true));
    // arms outstretched in welcome, palms up; wide bell sleeves hanging from them
    for (const s of [-1, 1]) {
      const sh = V(s * 0.47, B + 3.19, 0.38), hand = V(s * 1.45, B + 3.3, 0.8);
      const out = [];
      // robe cloth over the upper arm, bare forearm
      const el = arm(out, sh, hand, V(0, -0.03, -0.06), [0.15, 0.125, 0.085, 0.062]);
      const dx = hand.x - el.x, dz = hand.z - el.z, L = Math.hypot(dx, dz);
      // open hand, palm up, continuing the forearm
      out.push(ell(0.08, 0.03, 0.14, 0, 0, 0, 10, 6).rotateY(Math.atan2(dx, dz)).translate(hand.x + dx / L * 0.12, hand.y + 0.01, hand.z + dz / L * 0.12));
      out.push(ell(0.025, 0.022, 0.07, 0, 0, 0, 6, 4).rotateY(Math.atan2(dx, dz) - s * 0.9).translate(hand.x + dx / L * 0.04, hand.y + 0.03, hand.z + dz / L * 0.04 + 0.07));
      // the academic robe's wide sleeve hanging in a deep bell under the upper arm
      out.push(lathe([[0.13, 0.02], [0.19, -0.25], [0.24, -0.58], [0.27, -0.88], [0.24, -0.98], [0.1, -1.0], [0, -1.0]],
        { seg: 16, sx: 1.3, sz: 0.6, folds: 5, amp: 0.09, fy0: -1.0, fy1: 0 }).rotateY(-s * 0.25).translate(s * 0.76, B + 3.25, 0.48));
      bronzeG.push(...out);
    }
  }

  // ---------------------------------------------------------------- Labor (her right = local -x), ~3.55 m
  const clasp = V(0.02, B + 2.42, -0.48);
  {
    const f = [];
    // legs in work trousers, boots
    for (const s of [-1, 1]) {
      const st = s < 0 ? 0.22 : -0.12;   // inner leg forward, outer leg back
      const hip = V(s * 0.17, 1.72, 0), knee = V(s * 0.2, 0.92, 0.06 + st * 0.6), ank = V(s * 0.22, 0.13, st);
      f.push(limb(hip, knee, 0.2, 0.15, 12), limb(knee, ank, 0.15, 0.11, 12), ell(0.15, 0.15, 0.15, knee.x, knee.y, knee.z, 10, 7));
      f.push(kit.box(0.19, 0.14, 0.42, s * 0.22, 0, st + 0.08));
    }
    f.push(ell(0.33, 0.24, 0.22, 0, 1.78, 0));                         // pelvis
    // bare, muscular torso: broad chest tapering to the waist
    f.push(lathe([[0.3, 1.7], [0.31, 1.95], [0.3, 2.15], [0.36, 2.45], [0.43, 2.68], [0.45, 2.8], [0.36, 2.92], [0.16, 2.99], [0.1, 3.0]], { seg: 16, sz: 0.56 }));
    for (const s of [-1, 1]) f.push(ell(0.17, 0.11, 0.08, s * 0.16, 2.62, 0.13, 10, 6));   // pectorals
    for (const s of [-1, 1]) f.push(ell(0.15, 0.15, 0.15, s * 0.42, 2.83, -0.02, 10, 7)); // deltoids
    f.push(limb(V(0, 2.85, 0), V(0, 3.05, 0.04), 0.12, 0.1));          // neck
    // blacksmith's apron, chest to below the knee
    f.push(lathe([[0.29, 0.75], [0.37, 1.1], [0.36, 1.6], [0.34, 1.95], [0.28, 2.3], [0.25, 2.62]],
      { seg: 10, open: Math.PI - 1.05, sz: 0.62, folds: 4, amp: 0.03, fy0: 0.8, fy1: 2.2 }).scale(1.05, 1, 1).translate(0, 0, 0.04).rotateY(Math.PI));
    f.push(new THREE.TorusGeometry(0.31, 0.03, 4, 16).rotateX(Math.PI / 2).scale(1, 1, 0.6).translate(0, 2.0, 0));   // apron tie
    f.push(limb(V(-0.2, 2.62, 0.18), V(-0.3, 2.95, -0.06), 0.025, 0.025, 4), limb(V(0.2, 2.62, 0.18), V(0.3, 2.95, -0.06), 0.025, 0.025, 4));
    const mL = place(f, { x: -1.5, y: B, z: -0.42, yaw: 0.55, lean: 0.22, sx: 1.25, sz: 1.2 });
    bronzeG.push(...f);
    bronzeG.push(...head([], new THREE.Matrix4().multiplyMatrices(mL, new THREE.Matrix4().makeTranslation(0, 3.27, 0.06)), 0.45, false));
    // arms
    const shIn = at(mL, 0.44, 2.82, 0), shOut = at(mL, -0.44, 2.82, 0);
    const out = [];
    // (as in the photos: his right arm comes across his chest to the handshake, his left rests on the throne arm)
    arm(out, shOut, clasp.clone().add(V(-0.08, 0, 0)), V(0.05, -0.2, 0.3), [0.13, 0.11, 0.1, 0.075]);
    const rest = V(-0.8, B + 1.62, -0.25);
    arm(out, shIn, rest, V(-0.1, -0.1, 0.12), [0.13, 0.11, 0.1, 0.075]);
    out.push(ell(0.09, 0.05, 0.12, rest.x, rest.y + 0.03, rest.z + 0.04, 8, 6));
    bronzeG.push(...out);
  }

  // ---------------------------------------------------------------- Learning (her left = local +x), ~3.45 m
  {
    const f = [];
    // classical gown (chiton) to the ground, with an overfold to the hips
    f.push(lathe([[0, 0], [0.44, 0], [0.44, 0.06], [0.41, 0.5], [0.36, 1.2], [0.31, 1.75], [0.29, 2.1], [0.31, 2.3], [0.34, 2.52], [0.33, 2.7], [0.24, 2.84], [0.1, 2.9], [0, 2.9]],
      { sz: 0.62, folds: 13, amp: 0.07, fy0: 0.05, fy1: 2.2 }));
    f.push(lathe([[0.4, 1.6], [0.36, 1.95], [0.35, 2.3], [0.37, 2.55], [0.35, 2.72]], { seg: 20, sz: 0.66, folds: 9, amp: 0.06, fy0: 1.6, fy1: 2.6 }));
    // mantle over her outer shoulder, falling down her side and back
    f.push(lathe([[0.47, 0.35], [0.45, 1.0], [0.42, 1.8], [0.4, 2.4], [0.38, 2.75], [0.24, 2.9]],
      { seg: 12, open: 1.3, sz: 0.68, folds: 6, amp: 0.08, fy0: 0.4, fy1: 2.6 }).rotateY(-0.6));
    f.push(ell(0.43, 0.15, 0.27, 0, 2.76, -0.02));                     // shoulders
    f.push(new THREE.TorusGeometry(0.315, 0.035, 6, 18).rotateX(Math.PI / 2).scale(1, 1, 0.64).translate(0, 2.32, 0));   // girdle
    f.push(limb(V(0, 2.8, 0), V(0, 3.0, 0.02), 0.1, 0.09));
    const mR = place(f, { x: 1.48, y: B, z: -0.45, yaw: -0.5, lean: 0.06, sx: 1.3, sz: 1.2 });
    bronzeG.push(...f);
    bronzeG.push(...head([], new THREE.Matrix4().multiplyMatrices(mR, new THREE.Matrix4().makeTranslation(0, 3.2, 0.03)), 0.44, true));
    const shIn = at(mR, -0.38, 2.74, 0), shOut = at(mR, 0.38, 2.74, 0);
    const out = [];
    arm(out, shIn, clasp.clone().add(V(0.08, 0.02, 0)), V(0.02, -0.14, 0.14), [0.09, 0.08, 0.075, 0.055]);
    out.push(ell(0.1, 0.07, 0.08, clasp.x, clasp.y, clasp.z, 8, 6));   // the clasped hands
    // outer arm bent, hand gathering the mantle at her chest
    const chest = at(mR, 0.08, 2.42, 0.3);
    arm(out, shOut, chest, at(mR, 0.22, 1.98, 0.12).sub(shOut.clone().lerp(chest, 0.5)), [0.13, 0.12, 0.1, 0.075]);
    // the mantle wrapped over the outer arm, hanging from the forearm
    out.push(ell(0.17, 0.36, 0.16, ...at(mR, 0.38, 2.32, 0.04).toArray(), 12, 8));
    out.push(ell(0.12, 0.3, 0.1, ...at(mR, 0.18, 1.9, 0.25).toArray(), 10, 7));
    bronzeG.push(...out);
  }

  // ---------------------------------------------------------------- local -> world, merge into 3 meshes
  const M = new THREE.Matrix4().makeTranslation(SX, 0, SZ).multiply(new THREE.Matrix4().makeRotationY(TH));
  for (const g of [...bronzeG, ...darkG, ...lightG]) g.applyMatrix4(M);
  // the paved Alma Mater Plaza strip in front of her (world coordinates)
  const plaza = kit.place('Alma Mater');
  if (plaza && plaza.poly) lightG.push(kit.extrude(plaza.poly, 0, 0.04));

  const bronze = kit.material({ color: '#614d35', top: '#6a553a', y0: 2, y1: 6, kind: 5, rough: 0.44, metal: 0.45 });
  const darkGranite = kit.material({ color: '#3a3532', kind: 2, rough: 0.32 });
  const lightGranite = kit.material({ color: '#bdb7ac', kind: 1, rough: 0.8 });
  const object = new THREE.Group();
  object.add(kit.merge(bronzeG, bronze), kit.merge(darkG, darkGranite), kit.merge(lightG, lightGranite));

  // ---------------------------------------------------------------- colliders, interaction
  const W = (x, z) => [SX + x * Math.cos(TH) + z * Math.sin(TH), SZ - x * Math.sin(TH) + z * Math.cos(TH)];
  const c0 = W(0, -0.1), c1 = W(0, 1.9);
  kit.collideBox(c0[0], c0[1], 5.0, 3.5, -TH, 6.2);
  kit.collideBox(c1[0], c1[1], 3.3, 0.5, -TH, 0.62);
  for (const s of [-1, 1]) { const c = W(s * 2.9, 1.0); kit.collideCircle(c[0], c[1], 0.3, 0.47); }

  const pose = W(0, 4.2), cam = W(0.7, 12.6), look = W(0, 1.0);
  return {
    object,
    interact: [{ id: 'alma-mater', x: pose[0], z: pose[1], r: 4, label: 'Pose with the Alma Mater', cam: [cam[0], 1.75, cam[1]], look: [look[0], 2.7, look[1]] }],
  };
}
