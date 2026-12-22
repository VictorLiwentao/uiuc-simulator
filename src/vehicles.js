// Vehicles: the bike (the player's, other players' and the street bikes in traffic) and the cars (moving traffic in
// acts/traffic.js and parked cars in streetlife.js). One model each; the callers only decide how it is drawn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UPY = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();

// a (tapered, open-ended) tube from a to b: radius r0 at a, r1 at b
function rod(a, b, r0, r1 = r0, seg = 8, open = true) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, open);
  g.applyQuaternion(_q.setFromUnitVectors(UPY, d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
// a lathe ring in the y-z plane (axle along x): profile [radius, axial offset]; phi from +z towards -y
function ring(profile, seg, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg, phiStart, phiLength).rotateZ(-Math.PI / 2);
}
// a profile point on a circle of radius t around (R, 0), angle a (0 = outermost)
const arcPts = (R, t, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([R + t * Math.cos(a), t * Math.sin(a)]); } return p; };
// plain indexed geometry from triangle soup (position + normal + uv), so it merges with the built-in shapes
function soup(pos, nrm) {
  const g = new THREE.BufferGeometry(), n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const D2R = Math.PI / 180;

// ================================================================== the bike
// A city bike in Illini orange: a tapered diamond frame with curved fork blades, deep-section rims on 24 crossed
// spokes, gum-wall tyres, a toothed chainring with the chain running to the rear cog, a sprung-leather-look saddle,
// swept bars with leather grips, brake levers and cables, mudguards, a headlamp and a rear reflector.
// The geometry follows the rider's contact points (poseRider in player.js): saddle top y 0.875 at z -0.22, the grips
// where that pose puts the palms (y 0.99, z 0.47, 0.3 out), the bottom bracket and crank radius from CRANK; wheels of
// radius 0.345 at z = +/-0.52.
// Parts that move: wheels[] (roll on x; the front one also steers on y), crank (turns on x) with pedals (counter-turn
// to stay level). The fork blades and front mudguard sit in a group inside the front wheel that cancels its roll, so
// they steer with the wheel but don't spin. Static parts are merged into one mesh per material per group.
// opts: { mat(hex, rough, metal), lampLens(r), lampHousing(r, len, m), CRANK, lite } (lite: fewer segments, for the
// street bikes).
export function makeBike(opts) {
  const { mat, lampLens, lampHousing, CRANK, lite = false } = opts;
  const g = new THREE.Group(); g.name = 'bike';
  const paint = mat('#ff5f05', 0.3, 0.35);
  const M = {
    paint, dark: mat('#1c1d20', 0.42, 0.45), alloy: mat('#c9cdd2', 0.24, 0.95), tyre: mat('#17171a', 0.88),
    wall: mat('#b08a5c', 0.78), leather: mat('#5e3722', 0.5), chain: mat('#4a4d52', 0.35, 0.85),
    red: mat('#c4160e', 0.3), amber: mat('#e08c12', 0.35),
  };
  M.red.emissive = new THREE.Color('#ff2a10'); M.red.emissiveIntensity = 0.35;
  const guardM = mat('#26282c', 0.3, 0.6); guardM.side = THREE.DoubleSide; M.guard = guardM;
  const SEG = lite ? 18 : 36;
  const bins = new Map();
  // (the bars and all that is on them go last in their mesh, so the view over the handlebars, which has its own closer
  // look at them, leaves them out by drawing less of it: handlebar.js)
  let bars = false; const isBars = new Set();
  const add = (grp, m, geo) => { if (bars) isBars.add(geo); let b = bins.get(grp); if (!b) bins.set(grp, b = new Map()); let l = b.get(m); if (!l) b.set(m, l = []); l.push(geo); };
  const WY = 0.345, WZ = 0.52;

  // ---- wheels
  const wheels = [];
  for (const z of [-WZ, WZ]) {
    const w = new THREE.Group(); w.position.set(0, WY, z); g.add(w); wheels.push(w);
    const R = 0.3225, t = 0.0225;
    add(w, M.tyre, ring(arcPts(R, t, -58 * D2R, 58 * D2R, lite ? 3 : 5), SEG));                      // tread
    add(w, M.wall, ring(arcPts(R, t, -150 * D2R, -58 * D2R, lite ? 1 : 2), SEG));                    // gum walls
    add(w, M.wall, ring(arcPts(R, t, 58 * D2R, 150 * D2R, lite ? 1 : 2), SEG));
    // deep-section rim, polished
    add(w, M.alloy, ring(lite ? [[0.303, -0.012], [0.272, -0.006], [0.272, 0.006], [0.303, 0.012]]
      : [[0.3035, -0.0118], [0.287, -0.0118], [0.2715, -0.006], [0.2695, 0], [0.2715, 0.006], [0.287, 0.0118], [0.3035, 0.0118]], SEG));
    // hub with two flanges, spokes crossing from alternate flanges
    add(w, M.alloy, rod(V3(-0.05, 0, 0), V3(0.05, 0, 0), 0.016, 0.016, lite ? 6 : 10, false));
    for (const s of [-1, 1]) add(w, M.alloy, rod(V3(s * 0.025, 0, 0), V3(s * 0.031, 0, 0), 0.03, 0.03, lite ? 8 : 12, lite));
    const N = lite ? 16 : 24;
    for (let i = 0; i < N; i++) {
      const s = i % 2 ? 1 : -1, a = (i / N) * Math.PI * 2, b = a + ((i >> 1) % 2 ? 1 : -1) * 0.42;
      add(w, M.alloy, rod(V3(s * 0.028, Math.sin(a) * 0.027, Math.cos(a) * 0.027), V3(s * 0.003, Math.sin(b) * 0.27, Math.cos(b) * 0.27), 0.0017, 0.0017, 3));
    }
    if (z < 0) for (const [x, r] of [[-0.064, 0.046], [-0.07, 0.041], [-0.076, 0.036], [-0.082, 0.031]]) add(w, M.chain, rod(V3(x - 0.002, 0, 0), V3(x + 0.002, 0, 0), r, r, lite ? 12 : 20, false)); // the cog stack
  }
  wheels[1].rotation.order = 'YXZ';  // front wheel: steer (y) then roll (x)
  // the steering parts ride in the front wheel but cancel its roll
  const steer = new THREE.Group(); steer.name = 'bike-steer'; wheels[1].add(steer);
  steer.updateMatrix = function () { this.rotation.x = -this.parent.rotation.x; THREE.Object3D.prototype.updateMatrix.call(this); };
  const toF = (v) => v.clone().sub(V3(0, WY, WZ));   // frame space -> front wheel space

  // ---- frame (frame space: origin on the ground under the bottom bracket's centre plane)
  const BB = V3(0, CRANK.y, CRANK.z);
  const sd = V3(0, 0.52, -0.15).normalize();                       // seat tube direction (about 74 degrees)
  const SC = BB.clone().addScaledVector(sd, 0.47), post = BB.clone().addScaledVector(sd, 0.552);
  const h = V3(0, -0.9563, 0.2923);                               // steering axis, pointing down (73 degrees)
  const P0 = V3(0, WY, 0.475);                                     // the axis at axle height: 45 mm fork offset
  const at = (s) => P0.clone().addScaledVector(h, -s);            // a point on the steering axis, s up from P0
  const HTb = at(0.42), HTt = at(0.55), crown = at(0.398);
  const F = g;                                                     // static parts live straight in the bike group
  const sph = (p, r, m, grp = F) => add(grp, m, new THREE.SphereGeometry(r, lite ? 6 : 12, lite ? 4 : 8).translate(p.x, p.y, p.z));
  const TS = lite ? 8 : 12;
  add(F, paint, rod(HTb.clone().addScaledVector(h, 0.012), HTt.clone().addScaledVector(h, -0.012), 0.0245, 0.0215, TS, false)); // head tube
  add(F, paint, rod(BB.clone().add(V3(0, 0.012, 0.018)), HTb.clone().add(V3(0, 0.022, -0.012)), 0.0185, 0.0235, TS)); // down tube
  add(F, paint, rod(BB, SC.clone().addScaledVector(sd, 0.014), 0.019, 0.0165, TS));                 // seat tube
  const ttF = HTt.clone().addScaledVector(h, 0.035);
  add(F, paint, rod(SC.clone().addScaledVector(sd, -0.012), ttF, 0.0158, 0.0178, TS));              // top tube
  sph(SC.clone().addScaledVector(sd, -0.012), 0.0175, paint); sph(ttF, 0.019, paint);
  sph(BB, 0.024, paint);
  add(F, M.dark, rod(V3(-0.045, BB.y, BB.z), V3(0.045, BB.y, BB.z), 0.021, 0.021, TS, false));  // bottom bracket shell
  const ra = (s) => V3(s * 0.056, WY, -WZ);                       // rear dropouts
  for (const s of [-1, 1]) {
    add(F, paint, rod(V3(s * 0.03, BB.y + 0.004, BB.z - 0.02), ra(s).add(V3(0, 0.005, 0.012)), 0.0115, 0.0078, TS));       // chainstay
    const ss0 = SC.clone().add(V3(s * 0.017, -0.012, 0.006));
    add(F, paint, rod(ss0, ra(s).add(V3(0, 0.014, 0.008)), 0.0092, 0.0068, TS));                                      // seatstay
    sph(ss0, 0.0098, paint);
    add(F, paint, new THREE.BoxGeometry(0.008, 0.045, 0.04).translate(s * 0.056, WY + 0.008, -WZ + 0.006));                 // dropout
  }
  // seatstay bridge with the rear brake, the seat clamp and post
  const br = (s) => SC.clone().add(V3(s * 0.017, -0.012, 0.006)).lerp(ra(s).add(V3(0, 0.014, 0.008)), 0.3);
  add(F, paint, rod(br(-1), br(1), 0.006, 0.006, 6));
  add(F, M.dark, new THREE.BoxGeometry(0.07, 0.022, 0.02).translate(0, br(1).y + 0.003, br(1).z - 0.012));
  add(F, M.dark, rod(SC.clone().addScaledVector(sd, -0.004), SC.clone().addScaledVector(sd, 0.024), 0.0205, 0.0205, TS, false));
  add(F, M.alloy, rod(SC, post, 0.0135, 0.0135, TS, false));
  // headset cups, spacer stack, stem
  add(F, M.dark, rod(HTt.clone().addScaledVector(h, 0.004), HTt.clone().addScaledVector(h, -0.035), 0.0235, 0.018, TS, false));
  add(F, M.dark, rod(HTb.clone().addScaledVector(h, -0.006), HTb.clone().addScaledVector(h, 0.016), 0.025, 0.0255, TS, false));
  // stem up to riser bars; the grips sit where the rider's palms are (about y 0.99, z 0.47, 0.3 out)
  const stem0 = HTt.clone().addScaledVector(h, -0.028), clamp = V3(0, 0.946, 0.428);
  bars = true;
  add(F, M.dark, rod(stem0, clamp, 0.0155, 0.0145, TS)); sph(stem0, 0.0158, M.dark); sph(clamp, 0.0205, M.dark);
  const bp = [[0.356, 0.985, 0.462], [0.235, 0.98, 0.472], [0.13, 0.962, 0.453], [0.05, 0.948, 0.432], [0, 0.946, 0.428]];
  const bar = new THREE.CatmullRomCurve3([...bp.map(([x, y, z]) => V3(-x, y, z)), ...bp.slice(0, -1).reverse().map(([x, y, z]) => V3(x, y, z))]);
  add(F, M.dark, new THREE.TubeGeometry(bar, lite ? 14 : 32, 0.0112, lite ? 5 : 8));
  for (const s of [-1, 1]) {
    const a = V3(s * 0.242, 0.981, 0.471), b = V3(s * 0.36, 0.985, 0.461);
    add(F, M.leather, rod(a, b, 0.0168, 0.0168, TS, false)); sph(b, 0.0168, M.leather);
    add(F, M.dark, rod(V3(s * 0.226, 0.979, 0.472), V3(s * 0.224, 0.977, 0.497), 0.009, 0.009, 6));                     // lever perch
    add(F, M.alloy, rod(V3(s * 0.226, 0.975, 0.498), V3(s * 0.32, 0.969, 0.503), 0.0055, 0.004, 6));                      // lever
  }
  if (!lite) {
    add(F, M.alloy, new THREE.CylinderGeometry(0.019, 0.024, 0.016, 14).translate(-0.16, 0.98, 0.455));                       // bell
    // brake cables: front to the caliper on the crown, rear along the top tube to the bridge
    const cab = (pts) => add(F, M.dark, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0032, 4));
    cab([V3(0.224, 0.977, 0.497), V3(0.16, 0.955, 0.55), V3(0.05, 0.87, 0.5), V3(0.012, 0.77, 0.43), crown.clone().add(V3(0, 0.0, 0.05))]);
    const tt = (k) => SC.clone().addScaledVector(sd, -0.012).lerp(ttF, k).add(V3(-0.019, -0.008, 0));
    cab([V3(-0.224, 0.977, 0.497), V3(-0.165, 0.955, 0.555), V3(-0.06, 0.88, 0.49), V3(-0.026, 0.84, 0.37), tt(0.78), tt(0.4), tt(0.08), br(-1).add(V3(0.012, 0.02, 0.0))]);
  }
  bars = false;
  // saddle: a leather city saddle, wide at the back and narrow at the nose, crowned and slightly dipped
  {
    const sg = new THREE.BoxGeometry(1, 1, 1, lite ? 3 : 6, 1, lite ? 5 : 10), p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = z + 0.5;           // u: 0 rear .. 1 nose
      const hw = 0.026 + 0.062 * (1 - THREE.MathUtils.smoothstep(u, 0.3, 0.92)) - 0.012 * Math.max(0, 1 - u / 0.12) ** 2;
      const top = 0.876 + 0.006 * Math.sin(u * Math.PI) - 0.008 * Math.max(0, (u - 0.8) / 0.2) - 0.014 * (2 * x) ** 2;
      p.setXYZ(i, x * 2 * hw, y > 0 ? top : top - 0.042 + 0.012 * u, -0.352 + u * 0.27);
    }
    sg.computeVertexNormals(); add(F, M.leather, sg);
    for (const s of [-1, 1]) add(F, M.alloy, rod(V3(s * 0.022, 0.84, -0.31), V3(s * 0.02, 0.836, -0.12), 0.0035, 0.0035, 5));
    add(F, M.dark, new THREE.BoxGeometry(0.05, 0.02, 0.05).translate(post.x, post.y + 0.004, post.z));
  }
  // mudguards: the rear one on the frame, the front one steering with the fork; thin stays to the axles
  const guard = (phi0, len) => ring([[0.36, -0.03], [0.368, -0.021], [0.371, 0], [0.368, 0.021], [0.36, 0.03]], lite ? 10 : 22, phi0, len);
  add(F, guardM, guard(-205 * D2R, 132 * D2R).translate(0, WY, -WZ));
  add(steer, guardM, guard(-112 * D2R, 132 * D2R));
  for (const s of [-1, 1]) {
    const e = (deg, r) => V3(s * 0.034, WY + r * Math.sin(deg * D2R), -WZ + r * Math.cos(deg * D2R));
    add(F, M.alloy, rod(e(200, 0.36), V3(s * 0.058, WY, -WZ), 0.0025, 0.0025, 4));
    add(steer, M.alloy, rod(toF(V3(s * 0.034, WY + 0.36 * Math.sin(-18 * D2R), WZ + 0.36 * Math.cos(-18 * D2R))), V3(s * 0.054, 0, 0), 0.0025, 0.0025, 4));
  }
  // fork: crown and two curved blades raked forward to the axle (steer group)
  add(steer, paint, rod(toF(crown.clone().add(V3(-0.052, 0, 0))), toF(crown.clone().add(V3(0.052, 0, 0))), 0.019, 0.019, TS, false));
  for (const s of [-1, 1]) sph(toF(crown.clone().add(V3(s * 0.052, 0, 0))), 0.019, paint, steer);
  for (const s of [-1, 1]) {
    const c0 = toF(crown.clone().add(V3(s * 0.046, -0.012, 0.004))), c1 = toF(at(0.2).add(V3(s * 0.05, 0, 0))), c2 = V3(s * 0.052, 0, 0);
    add(steer, paint, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(c0, c1, c2), lite ? 6 : 12, 0.0118, lite ? 6 : 8));
    add(steer, paint, new THREE.BoxGeometry(0.008, 0.04, 0.034).translate(s * 0.052, 0.006, 0));
  }
  add(steer, M.dark, new THREE.BoxGeometry(0.075, 0.024, 0.022).translate(...toF(crown.clone().add(V3(0, -0.006, 0.034))).toArray()));   // front brake
  // ---- drivetrain on the right (-x): chainring on a five-arm spider, chain to the rear cog, cranks and pedals
  const cx = -0.07, rr = 0.088, rc = 0.044;
  const crank = new THREE.Group(); crank.position.copy(BB); g.add(crank);
  add(crank, M.alloy, rod(V3(-0.09, 0, 0), V3(0.09, 0, 0), 0.0105, 0.0105, 10, false));
  {
    // toothed ring (both faces), the teeth a little proud of the chain
    const n = lite ? 22 : 44, pos = [], nrm = [];
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, ro = (i % 2 ? 0.0915 : 0.0865), ri = 0.07, x = cx + side * 0.0022;
      const P = (r, a) => [x, Math.sin(a) * r, Math.cos(a) * r];
      const q = [P(ri, a0), P(ro, a0), P(ro, a1), P(ri, a1)];
      const tri = side > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]];
      for (const v of tri) { pos.push(...v); nrm.push(side, 0, 0); }
    }
    add(crank, M.alloy, soup(pos, nrm));
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3;
      add(crank, M.alloy, rod(V3(cx, Math.sin(a) * 0.016, Math.cos(a) * 0.016), V3(cx, Math.sin(a) * 0.072, Math.cos(a) * 0.072), 0.0065, 0.0045, 5));
    }
  }
  // the chain: two runs and the wraps round the ring (front half) and the cog (back half)
  {
    const top0 = V3(cx, BB.y + rr, BB.z), top1 = V3(cx, WY + rc, -WZ), bot0 = V3(cx, BB.y - rr, BB.z), bot1 = V3(cx, WY - rc, -WZ);
    add(F, M.chain, rod(top0, top1, 0.0042, 0.0042, 4)); add(F, M.chain, rod(bot0, bot1, 0.0042, 0.0042, 4));
    add(F, M.chain, new THREE.TorusGeometry(rr, 0.0042, 4, lite ? 8 : 16, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(cx, BB.y, BB.z));
    add(F, M.chain, new THREE.TorusGeometry(rc, 0.0042, 4, lite ? 6 : 10, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2).translate(cx, WY, -WZ));
  }
  const pedals = [];
  for (const s of [-1, 1]) {
    const up = s < 0 ? 1 : -1;
    // forged arm, wider at the spindle
    add(crank, M.alloy, rod(V3(s * 0.084, 0, 0), V3(s * 0.088, up * CRANK.r, 0), 0.0125, 0.0085, 8));
    sph(V3(s * 0.088, up * CRANK.r, 0), 0.0095, M.alloy, crank);
    const pedal = new THREE.Group(); pedal.position.set(s * CRANK.x, up * CRANK.r, 0); crank.add(pedal);
    add(pedal, M.dark, rod(V3(-s * 0.03, 0, 0), V3(s * 0.045, 0, 0), 0.006, 0.006, 6));
    add(pedal, M.dark, new THREE.BoxGeometry(0.08, 0.016, 0.07).translate(s * 0.01, 0, 0));
    for (const zz of [-0.036, 0.036]) add(pedal, M.amber, new THREE.BoxGeometry(0.05, 0.012, 0.004).translate(s * 0.01, 0, zz));
    pedals.push(pedal);
  }
  // headlamp on a bracket in front of the head tube; a red reflector on the rear guard
  const lampAt = V3(0, 0.79, 0.418);
  const hl = lampHousing(0.03, 0.052, M.dark); hl.position.copy(lampAt); g.add(hl);
  add(F, M.dark, new THREE.BoxGeometry(0.012, 0.012, 0.05).translate(0, lampAt.y, lampAt.z - 0.045));
  const lens = lampLens(0.025); lens.position.set(0, lampAt.y, lampAt.z + 0.0265); g.add(lens);
  {
    const a = 152 * D2R, r = 0.374;
    add(F, M.red, new THREE.BoxGeometry(0.045, 0.028, 0.012).rotateX(-(a - Math.PI / 2)).translate(0, WY + Math.sin(a) * r, -WZ + Math.cos(a) * r));
  }

  // one mesh per material per group
  const count = (l) => l.reduce((n, x) => n + (x.index ? x.index.count : x.attributes.position.count), 0);
  g.userData.bars = [];   // the meshes with a part of the bars in them, and where it starts
  for (const [grp, b] of bins) for (const [m, all] of b) {
    const tail = all.filter(x => isBars.has(x)), list = [...all.filter(x => !isBars.has(x)), ...tail];
    const me = new THREE.Mesh(mergeGeometries(list.map(x => x.index ? x : x.toNonIndexed())), m);
    me.castShadow = true; me.receiveShadow = true; grp.add(me);
    if (tail.length) g.userData.bars.push({ mesh: me, start: count(all) - count(tail) });
  }
  g.userData.wheels = wheels; g.userData.lens = lens; g.userData.crank = crank; g.userData.pedals = pedals;
  g.userData.paintMats = [paint]; g.userData.steer = steer;
  return g;
}

// ================================================================== cars
// Five body types, each a lofted shell (cross-sections along the car with a tucked sill, a beltline crease and a
// rounded shoulder; fender flares and true wheel-arch cut-outs) under a glass greenhouse with painted roof and
// pillars, alloy wheels with rounded tyres, wrap-around lamps, grille, bumpers, mirrors and door handles.
// Car space: +z forward, x across, y up from the ground. carParts(kind, low) returns [{ g, role }] with role one of
//   paint (tinted per car), glass, trim (black plastic), dark (grille openings, wheel wells), chrome, rim, rubber,
//   head, tail, amber, plate.
// The low variant (far away) keeps the silhouette at about a fifth of the triangles.
export const CAR_KINDS = ['sedan', 'suv', 'hatch', 'pickup', 'van'];
// footprint per kind for collision and spacing: [width, length, height]
export const CAR_SIZE = {};
const CAR = {
  sedan: { L: 4.62, W: 1.80, base: 0.30, r: 0.33, tw: 0.215, ax: [1.38, -1.36], roof: 1.43, crown: [0.03, 0.02],
    top: [[-2.31, 0.84], [-2.25, 0.925], [-2.05, 0.97], [-1.6, 0.965], [-1.0, 0.94], [0.95, 0.905], [1.5, 0.862], [2.0, 0.8], [2.22, 0.75], [2.31, 0.67]],
    f0: 0.95, f1: 0.08, r1: -0.84, r0: -1.6, glass: [-1.12, 0.9], pillars: [[-0.16, -0.06]], seams: [0.86, -0.11, -0.9],
    head: { w: 0.44, h: 0.1, dy: -0.055, inset: 0.27, rot: 0.36 }, tail: { w: 0.42, h: 0.1, dy: -0.07, inset: 0.24, rot: 0.42, bar: true },
    grille: { w: 0.66, h: 0.12, dy: -0.14, chrome: true } },
  hatch: { L: 4.08, W: 1.77, base: 0.30, r: 0.32, tw: 0.205, ax: [1.28, -1.27], roof: 1.49, crown: [0.03, 0.0],
    top: [[-2.04, 0.9], [-1.99, 0.985], [-1.75, 1.0], [-1.1, 0.955], [0.8, 0.9], [1.3, 0.855], [1.8, 0.785], [1.98, 0.72], [2.04, 0.65]],
    f0: 0.8, f1: -0.02, r1: -1.64, r0: -1.99, glass: [-1.42, 0.76], pillars: [[-0.3, -0.21]], seams: [0.76, -0.255, -1.02], spoiler: true,
    head: { w: 0.42, h: 0.1, dy: -0.05, inset: 0.27, rot: 0.38 }, tail: { w: 0.24, h: 0.14, dy: 0.02, inset: 0.15, rot: 0.6 },
    grille: { w: 0.56, h: 0.1, dy: -0.12 } },
  suv: { L: 4.72, W: 1.88, base: 0.40, r: 0.37, tw: 0.245, ax: [1.42, -1.40], roof: 1.76, crown: [0.03, 0.0], clad: true,
    top: [[-2.36, 1.02], [-2.3, 1.1], [-2.05, 1.13], [-1.0, 1.12], [1.0, 1.08], [1.6, 1.045], [2.1, 0.985], [2.3, 0.925], [2.36, 0.85]],
    f0: 1.0, f1: 0.24, r1: -2.02, r0: -2.3, glass: [-2.0, 0.95], pillars: [[-0.27, -0.17], [-1.36, -1.24]], seams: [0.9, -0.22, -1.3], rails: true,
    head: { w: 0.42, h: 0.12, dy: -0.065, inset: 0.28, rot: 0.32 }, tail: { w: 0.2, h: 0.26, dy: 0.05, inset: 0.12, rot: 0.7 },
    grille: { w: 0.9, h: 0.2, dy: -0.17, chrome: true } },
  pickup: { L: 5.25, W: 1.95, base: 0.46, r: 0.39, tw: 0.26, ax: [1.72, -1.55], roof: 1.86, crown: [0.02, 0.0], clad: true, bed: -0.93,
    top: [[-2.625, 1.12], [-2.585, 1.17], [-0.6, 1.17], [1.05, 1.145], [1.8, 1.125], [2.4, 1.085], [2.56, 1.03], [2.625, 0.95]],
    f0: 1.05, f1: 0.42, r1: -0.84, r0: -0.9, glass: [-0.84, 0.98], pillars: [[-0.08, 0.02]], seams: [1.17, -0.03, -0.86],
    head: { w: 0.36, h: 0.16, dy: -0.08, inset: 0.3, rot: 0.25 }, tail: { w: 0.09, h: 0.3, dy: -0.2, inset: 0.05, rot: 0, vert: true },
    grille: { w: 1.14, h: 0.32, dy: -0.21, chrome: true } },
  van: { L: 4.98, W: 1.92, base: 0.36, r: 0.35, tw: 0.23, ax: [1.5, -1.52], roof: 1.76, crown: [0.02, 0.0],
    top: [[-2.49, 0.98], [-2.44, 1.06], [-2.0, 1.075], [1.2, 1.02], [1.7, 0.975], [2.2, 0.885], [2.42, 0.8], [2.49, 0.72]],
    f0: 1.62, f1: 0.55, r1: -2.3, r0: -2.44, glass: [-2.14, 1.5], pillars: [[0.36, 0.48], [-0.98, -0.86]], seams: [0.97, 0.42, -0.92],
    head: { w: 0.46, h: 0.12, dy: -0.06, inset: 0.28, rot: 0.42 }, tail: { w: 0.14, h: 0.34, dy: 0.06, inset: 0.08, rot: 0.75 },
    grille: { w: 0.62, h: 0.1, dy: -0.15 } },
};
for (const k of CAR_KINDS) CAR_SIZE[k] = [CAR[k].W + 0.06, CAR[k].L + 0.04, CAR[k].roof];

const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function interp(pts, z) {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
}
// Loft cross-sections (each a half ring from the bottom-right up to the top centre, mirrored to the left) through
// stations along z; smooth normals; triangles go to role buckets by roleOf(station gap, half-ring segment, z).
function loft(stations, ringOf, roleOf, out, caps) {
  const rings = stations.map(s => { const h = ringOf(s), f = h.slice(); for (let j = h.length - 2; j >= 0; j--) f.push([-h[j][0], h[j][1]]); return f; });
  const M = rings[0].length, nS = stations.length;
  const pos = new Float32Array(nS * M * 3);
  rings.forEach((r, i) => r.forEach(([x, y], j) => pos.set([x, y, stations[i].z], (i * M + j) * 3)));
  const idx = [], roles = [];
  for (let i = 0; i + 1 < nS; i++) for (let j = 0; j + 1 < M; j++) {
    const a = i * M + j, b = (i + 1) * M + j, c = (i + 1) * M + j + 1, d = i * M + j + 1;
    const role = roleOf(i, j < (M >> 1) ? j : M - 2 - j, (stations[i].z + stations[i + 1].z) / 2);
    if (!role) continue;
    idx.push(a, d, b, b, d, c); roles.push(role);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const P = g.attributes.position.array, N = g.attributes.normal.array, B = {};
  roles.forEach((role, k) => {
    const b = B[role] || (B[role] = [[], []]);
    for (let t = 0; t < 6; t++) { const v = idx[k * 6 + t] * 3; b[0].push(P[v], P[v + 1], P[v + 2]); b[1].push(N[v], N[v + 1], N[v + 2]); }
  });
  // flat end caps, fanned from the centroid
  if (caps) for (const [i, dir] of [[0, -1], [nS - 1, 1]]) {
    const r = rings[i], z = stations[i].z, role = caps(dir); if (!role) continue;
    let cxs = 0, cys = 0; for (const [x, y] of r) { cxs += x; cys += y; } cxs /= r.length; cys /= r.length;
    const b = B[role] || (B[role] = [[], []]);
    for (let j = 0; j < M; j++) {
      const p = r[j], q = r[(j + 1) % M], tri = dir > 0 ? [[cxs, cys], p, q] : [[cxs, cys], q, p];
      for (const [x, y] of tri) { b[0].push(x, y, z); b[1].push(0, 0, dir); }
    }
  }
  for (const role in B) out.push({ g: soup(B[role][0], B[role][1]), role });
}

export function carParts(kind, low = false) {
  const S = CAR[kind], out = [], hl = S.L / 2, W2 = S.W / 2;
  const push = (g, role) => out.push({ g, role });
  const box = (w, h, d, x, y, z, role, ry = 0, rx = 0) => push(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z), role);
  const Ra = S.r + 0.075;
  const y1 = (z) => interp(S.top, z);
  // plan shape: elliptical corners, a little flare over each wheel
  const wOf = (z) => {
    const e = Math.min(hl - z, z + hl), k = Math.max(0, 1 - e / 0.32);
    let w = W2 - 0.16 * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
    for (const a of S.ax) { const d = Math.abs(z - a); if (d < Ra + 0.25) w += 0.014 * (0.5 + 0.5 * Math.cos(Math.PI * d / (Ra + 0.25))); }
    return w;
  };
  // bottom line: tucked up at both ends, cut out over the wheels
  const y0Of = (z) => {
    const e = Math.min(hl - z, z + hl); let y = S.base + 0.06 * (1 - sstep(0, 0.3, e));
    for (const a of S.ax) { const d = Math.abs(z - a); if (d < Ra - 1e-4) y = Math.max(y, S.r + 0.035 + Math.sqrt(Ra * Ra - d * d) * 0.93); }
    return y;
  };
  const cOf = (z) => z > S.f0 ? S.crown[0] * sstep(S.f0, S.f0 + 0.3, z) * sstep(hl, hl - 0.25, z) : z < S.r0 ? S.crown[1] * sstep(S.r0, S.r0 - 0.25, z) : 0;
  const keys = (list) => { list.sort((a, b) => a - b); const o = []; for (const z of list) if (z >= -hl - 1e-6 && z <= hl + 1e-6 && (!o.length || z - o[o.length - 1] > 0.025)) o.push(z); return o; };

  // ---- body shell
  // (far away: six sections and no arches, about a tenth of the shell)
  const zs = low ? [-hl, -hl + 0.18, S.r0, S.f0, hl - 0.18, hl] : [-hl, -hl + 0.06, -hl + 0.16, -hl + 0.32, hl - 0.32, hl - 0.16, hl - 0.06, hl, S.f0, S.r0];
  if (!low) for (const a of S.ax) { zs.push(a - Ra - 0.03, a + Ra + 0.03); for (let i = 0; i <= 6; i++) zs.push(a + Ra * Math.cos(Math.PI * i / 6) * (i === 0 || i === 6 ? 0.999 : 1)); }
  if (!low) for (const [z] of S.top) if (zs.every(q => Math.abs(q - z) > 0.12)) zs.push(z);
  if (!low) for (const z of S.seams) zs.push(z - 0.0075, z + 0.0075);
  const st = keys(zs).map(z => ({ z, y0: low ? S.base + 0.04 : y0Of(z), y1: y1(z), w: wOf(z), c: cOf(z) }));
  const bodyRing = low
    ? (s) => [[s.w - 0.02, s.y0], [s.w, Math.max(s.y0, s.y1 - 0.06)], [s.w * 0.6, s.y1 + s.c * 0.7], [0, s.y1 + s.c]]
    : (s) => { const yc = Math.max(s.y0, s.y1 - 0.13); return [[s.w - 0.032, s.y0], [s.w, Math.min(yc, s.y0 + 0.09)], [s.w + 0.006, yc], [s.w - 0.036, Math.max(yc, s.y1 - 0.03)], [s.w * 0.7, s.y1 + s.c * 0.75], [0, s.y1 + s.c]]; };
  // door shut lines: thin dark bands in the shell itself, from the sill to the beltline
  const seamAt = (z) => !low && S.seams.some(q => Math.abs(z - q) < 0.0076);
  loft(st, bodyRing, (i, j, z) => (j >= 1 && j <= 3 && seamAt(z) ? 'dark' : S.clad && j === 0 && !low ? 'trim' : 'paint'), out, () => 'paint');

  // ---- greenhouse: glass with painted roof and pillars
  const yb = (z) => y1(z) - 0.012;
  const roofY = (z) => {
    const cv = (t) => t * (1.32 - 0.32 * t);
    if (z >= S.f1) return lerp(yb(S.f0), S.roof, cv((S.f0 - z) / (S.f0 - S.f1)));
    if (z <= S.r1) return lerp(yb(S.r0), S.roof, cv((z - S.r0) / (S.r1 - S.r0)));
    return S.roof + 0.022 * Math.sin(Math.PI * (z - S.r1) / (S.f1 - S.r1));
  };
  const gz = low ? [S.r0, S.r1, S.f1, S.f0] : [S.r0, S.r1, S.f1, S.f0, lerp(S.f0, S.f1, 0.5), lerp(S.r0, S.r1, 0.5), ...S.glass, ...S.pillars.flat()];
  if (!low) gz.push(lerp(S.f0, S.f1, 0.25), lerp(S.f0, S.f1, 0.75), lerp(S.r1, S.f1, 0.33), lerp(S.r1, S.f1, 0.66));
  const gst = keys(gz).filter(z => z >= S.r0 - 1e-6 && z <= S.f0 + 1e-6).map(z => {
    const wb = wOf(z) - 0.048, ybz = yb(z), yt = roofY(z); return { z, wb, wr: wb - 0.18, yb: ybz, yt };
  });
  const ghRing = low
    ? (s) => [[s.wb, s.yb], [s.wr, Math.max(s.yb, s.yt - 0.03)], [0, Math.max(s.yb, s.yt + 0.01)]]
    : (s) => [[s.wb, s.yb], [s.wr + 0.04, Math.max(s.yb, s.yt - 0.075)], [s.wr - 0.05, Math.max(s.yb, s.yt - 0.008)], [0, Math.max(s.yb, s.yt + 0.018)]];
  const inPil = (z) => S.pillars.some(([a, b]) => z > a && z < b);
  loft(gst, ghRing, (i, j, z) => {
    const ws = z > S.f1, rs = z < S.r1, side = j === 0, top = low ? j === 1 : j === 2;
    if (side) return z < S.glass[0] || z > S.glass[1] ? 'paint' : inPil(z) ? 'trim' : 'glass';
    if (ws || rs) return top ? 'glass' : 'paint';
    return 'paint';
  }, out, null);

  // ---- wheels: rounded tyres; alloys with five spokes over a dark barrel
  const wx = W2 - S.tw / 2 - 0.006;
  if (low) {
    for (const a of S.ax) push(new THREE.CylinderGeometry(S.r, S.r, wx * 2 + S.tw, 8).rotateZ(Math.PI / 2).translate(0, S.r, a), 'rubber');
  } else {
    const r = S.r, t2 = S.tw / 2, rimR = r * 0.68, SEG = 13;
    const tyre = ring([[r - 0.03, -t2], [r, -t2 + 0.06], [r, t2 - 0.06], [r - 0.009, t2 - 0.022], [r - 0.04, t2], [rimR + 0.01, t2 - 0.004]], SEG);
    const lip = new THREE.RingGeometry(rimR * 0.9, rimR + 0.012, SEG, 1).rotateY(Math.PI / 2).translate(t2 - 0.004, 0, 0);
    const barrel = new THREE.CircleGeometry(rimR * 0.92, SEG).rotateY(Math.PI / 2).translate(t2 - 0.035, 0, 0);
    const hub = new THREE.CircleGeometry(rimR * 0.24, 8).rotateY(Math.PI / 2).translate(t2 - 0.008, 0, 0);
    const sp = [], sn = [];
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2, P = (rad, da, x) => [x, Math.sin(a + da) * rad, Math.cos(a + da) * rad];
      // a spoke: a flat face with two slanted sides, from the hub out to the lip
      const r0 = rimR * 0.2, r1 = rimR * 0.92, w0 = 0.2, w1 = 0.075, xo = t2 - 0.01, xi = t2 - 0.03;
      const f = [P(r0, -w0, xo), P(r1, -w1, xo), P(r1, w1, xo), P(r0, w0, xo)];
      const bk = [P(r0, -w0 * 1.25, xi), P(r1, -w1 * 1.4, xi), P(r1, w1 * 1.4, xi), P(r0, w0 * 1.25, xi)];
      const quad = (A, Bv, C, Dv) => { const e1 = new THREE.Vector3(...Bv).sub(new THREE.Vector3(...A)), e2 = new THREE.Vector3(...Dv).sub(new THREE.Vector3(...A)), n = e2.cross(e1).normalize(); for (const v of [A, Bv, C, A, C, Dv]) { sp.push(...v); sn.push(n.x, n.y, n.z); } };
      quad(f[0], f[1], f[2], f[3]); quad(bk[0], bk[1], f[1], f[0]); quad(f[3], f[2], bk[2], bk[3]);
    }
    const spokes = soup(sp, sn);
    for (const a of S.ax) for (const s of [-1, 1]) {
      const place = (geo) => { const q = geo.clone(); if (s < 0) q.rotateY(Math.PI); return q.translate(s * wx, r, a); };
      push(place(tyre), 'rubber'); push(place(lip), 'rim'); push(place(barrel), 'dark'); push(place(hub), 'chrome'); push(place(spokes), 'rim');
    }
  }
  // inner box: wheel wells and underside, so the arches read as openings (its lid dips towards the nose: its corners came
  // up through the bonnet)
  const ih = Math.max(0.3, y1(0) - S.base - 0.12), ib = new THREE.BoxGeometry(S.W - 0.36, ih, S.L - 0.9).translate(0, S.base + ih / 2 + 0.02, 0), ip = ib.attributes.position;
  for (let i = 0; i < ip.count; i++) if (ip.getY(i) > S.base + 0.1) ip.setY(i, Math.min(ip.getY(i), y1(ip.getZ(i)) - 0.05));
  push(ib, 'dark');

  // ---- lamps, grille, bumpers, plates
  // Lamps sit flush on the nose or tail and wrap round its corners: each is two boxes, each turned to the chord of
  // the plan outline it covers and set just proud of it.
  const endAt = (x, dir) => { let z = dir * hl; for (let k = 0; k < 160 && wOf(z) < Math.abs(x); k++) z -= dir * 0.004; return z; };
  const lamp = (cx, y, wid, hgt, dir, role, out = 0.01, depth = 0.14) => {
    const n = !low && Math.abs(cx) + wid / 2 > wOf(dir * hl) - 0.02 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const x0 = cx - wid / 2 + wid * k / n, x1 = cx - wid / 2 + wid * (k + 1) / n, z0 = endAt(x0, dir), z1 = endAt(x1, dir);
      const th = -Math.atan2(z1 - z0, x1 - x0), len = Math.hypot(x1 - x0, z1 - z0) + (n > 1 ? 0.02 : 0.004);
      const nx = dir * Math.sin(th), nz = dir * Math.cos(th), back = depth / 2 - out - Math.abs(z1 - z0) * 0.25;
      box(len, hgt, depth, (x0 + x1) / 2 - nx * back, y, (z0 + z1) / 2 - nz * back, role, th);
    }
  };
  const H = S.head, T = S.tail, G = S.grille;
  const yN = Math.min(y1(hl) - 0.015, y1(hl - 0.1) + H.dy) - H.h / 2, yT = y1(-hl + 0.02) - 0.035 - T.h / 2 + Math.min(0, T.dy);
  for (const s of [-1, 1]) {
    const hx = s * (W2 - H.inset);
    // a silver reflector housing with the bright lamp strip across its top
    if (low) lamp(hx, yN, H.w, H.h, 1, 'head', 0.012);
    else { lamp(hx, yN, H.w, H.h, 1, 'chrome', 0.01); lamp(hx, yN + H.h * 0.22, H.w * 0.92, H.h * 0.38, 1, 'head', 0.016); lamp(hx, yN - 0.004, H.w + 0.03, H.h + 0.028, 1, 'trim', 0.004); }
    lamp(s * (W2 - T.inset), yT, T.w, T.h, -1, 'tail', 0.012);
    if (!low) lamp(s * (W2 - T.inset), yT, T.w + 0.025, T.h + 0.025, -1, 'trim', 0.004);
    if (!low) lamp(s * (W2 - 0.17), S.base + 0.21, 0.1, 0.035, 1, 'amber', 0.01);
  }
  const yG = yN + H.h / 2 + G.dy + 0.06;
  if (!low) {
    if (S.tail.bar) box(S.W - 2 * (T.inset + T.w / 2) + 0.02, 0.032, 0.05, 0, yT + 0.02, -hl - 0.008, 'tail');
    box(G.w, G.h, 0.05, 0, yG, hl - 0.008, 'dark');
    if (G.chrome) box(G.w + 0.04, 0.022, 0.06, 0, yG + G.h / 2 + 0.006, hl - 0.006, 'chrome');
    box(S.W - 0.62, 0.09, 0.05, 0, S.base + 0.13, hl - 0.012, 'dark');                              // lower intake
    box(S.W - 0.26, 0.075, 0.26, 0, S.base + 0.04, hl - 0.12, 'trim');                              // front lip
    box(S.W - 0.26, 0.1, 0.24, 0, S.base + 0.055, -hl + 0.11, 'trim');                              // rear valance
    box(0.31, 0.105, 0.015, 0, Math.min(lerp(S.base, yG - G.h / 2, 0.5), yG - G.h / 2 - 0.08), hl + 0.006, 'plate');
    box(0.31, 0.155, 0.015, 0, lerp(S.base + 0.1, yT - T.h / 2, 0.5), -hl - 0.006, 'plate');
    push(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 8).rotateX(Math.PI / 2).translate(-W2 + 0.42, S.base + 0.07, -hl + 0.02), 'chrome');
    // rocker panels between the arches
    const rz0 = S.ax[1] + Ra + 0.06, rz1 = S.ax[0] - Ra - 0.06;
    for (const s of [-1, 1]) box(0.04, S.clad ? 0.13 : 0.085, rz1 - rz0, s * (W2 - 0.03), S.base + (S.clad ? 0.07 : 0.045), (rz0 + rz1) / 2, 'trim');
    // mirrors: a rounded housing, its glass flat at the back, on an arm that rises from the door's shoulder (the glass
    // leans away above the belt, so an arm level with the housing ends in the air)
    const mz = S.f0 - 0.2, wbm = wOf(mz) - 0.048, sx = wbm - 0.03, sy = yb(mz) - 0.022, ax = wbm + 0.09, ay = yb(mz) + 0.065;
    for (const s of [-1, 1]) {
      push(new THREE.BoxGeometry(Math.hypot(ax - sx, ay - sy), 0.026, 0.055).rotateZ(s * Math.atan2(ay - sy, ax - sx)).translate(s * (sx + ax) / 2, (sy + ay) / 2, mz), 'trim');
      const at = (g) => g.rotateY(s * 0.14).translate(s * (wbm + 0.14), yb(mz) + 0.1, mz - 0.01);
      push(at(new THREE.CylinderGeometry(1, 0.62, 0.105, 8, 1).rotateY(Math.PI / 8).rotateX(-Math.PI / 2).scale(0.094, 0.06, 1)), 'paint');
      push(at(new THREE.CircleGeometry(0.88, 8).rotateZ(Math.PI / 8).rotateY(Math.PI).scale(0.094, 0.06, 1).translate(0, 0, -0.0555)), 'glass');
    }
    // door handles
    for (const z of [S.seams[1] + 0.17, S.seams[2] + 0.17]) for (const s of [-1, 1]) box(0.016, 0.026, 0.13, s * (wOf(z) + 0.012), y1(z) - 0.16, z, 'chrome');
    // roof rails, hatch spoiler, pickup bed cover and cab seam
    if (S.rails) for (const s of [-1, 1]) {
      const za = S.r1 + 0.12, zb = S.f1 - 0.2, xw = (wOf(0) - 0.07 - 0.17) - 0.02;
      box(0.04, 0.035, zb - za, s * xw, S.roof + 0.05, (za + zb) / 2, 'trim');
      for (const z of [za + 0.05, zb - 0.05]) box(0.05, 0.05, 0.08, s * xw, S.roof + 0.025, z, 'trim');
    }
    if (S.spoiler) box(wOf(S.r1) * 2 - 0.36, 0.03, 0.13, 0, roofY(S.r1 - 0.03) + 0.006, S.r1 - 0.03, 'paint', 0, 0.16);
    if (S.bed !== undefined) {
      const z0 = -hl + 0.07, z1 = S.bed - 0.035;
      box(S.W - 0.12, 0.02, z1 - z0, 0, y1(-1.5) + 0.006, (z0 + z1) / 2, 'trim');
      box(S.W + 0.012, y1(-1.5) - S.r - 0.32, 0.012, 0, (y1(-1.5) + S.r + 0.32) / 2, S.bed, 'dark');
      box(0.24, 0.035, 0.04, 0, y1(-hl) - 0.08, -hl - 0.012, 'chrome');
    }
  } else {
    box(G.w, G.h, 0.04, 0, yG, hl - 0.01, 'dark');
  }
  return out;
}

// Car colours, weighted roughly as they are on the road here: whites, blacks, greys and silvers, then blues and
// reds, and a few bolder ones. carPaint(r) maps 0..1 to a colour.
export const CAR_PAINTS = [
  ['#e8e8e3', 18], ['#f2efe6', 5], ['#131417', 16], ['#4b5056', 12], ['#a8adb3', 11], ['#7d8389', 5],
  ['#1c3766', 7], ['#2d5eaa', 3], ['#5d8fbf', 2], ['#a01519', 7], ['#5a1420', 3], ['#21402f', 2],
  ['#c7b793', 3], ['#2e6c71', 2], ['#d2601b', 1], ['#d9b02b', 1], ['#5b3f2d', 2],
];
const PAINT_SUM = CAR_PAINTS.reduce((a, c) => a + c[1], 0);
export function carPaint(r) { let t = r * PAINT_SUM; for (const [c, w] of CAR_PAINTS) { if ((t -= w) < 0) return c; } return CAR_PAINTS[0][0]; }
