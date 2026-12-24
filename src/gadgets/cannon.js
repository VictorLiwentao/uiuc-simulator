// The human cannon. Two ways to ride it:
//   · Campus cannons stand on the Quad side of the Illini Union and a few other spots. Climb in (E), aim it yourself
//     (mouse or drag to turn and raise the barrel, W / S or the slider for power), and a dotted arc shows exactly where
//     you'll come down: on a lawn, a roof, or splat against a wall. Space or Fire lights the fuse.
//   · Fast travel: picking a place on the map or in Travel brings up a cannon right where you stand. You hop in, it
//     swings round to face the place, the fuse burns, and BOOM: you fly there across the sky and land on your face
//     (or in a three-point landing in the Illini Suit). Space skips the ride; the Illini Suit can break out of the arc and
//     swing (hold Shift or the right mouse button). Landmarks still to be built where you land are asked for as the
//     trip begins; if they arrive while you're on your way, the rest of the flight is planned again (built()).
//   · The pocket cannon (K, or Cannon on the travel dock): toss its capsule ahead of you, watch it unfold (launcher.js),
//     climb in and aim it like a campus cannon. It packs itself away after the shot, or when you climb out (the capsule
//     flies back to your hand). Fast travel uses the same pocket cannon.
// The campus cannons are our own design: an Illini orange barrel with navy bands and a "CAMPUS EXPRESS" band, a gold muzzle,
// a wooden carriage on spoked wheels, on a navy turntable.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { isTouch } from '../config.js';
import { COM, BALL_G, arcAt, glideAt } from './air.js';
import { prefetch } from './built.js';
import { treesNear } from './web.js';
import { buildLauncher } from './launcher.js';
import { bus } from '../bus.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };   // overshoot
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const V0 = (p) => 24 + p * 76;   // muzzle speed for power 0..1
const LAND_R = 160;              // landmarks built ahead of a fast-travel landing: the glide in starts up to 120 m out
const AIM_R = 120;               // ...and around where an aimed shot would land (streaming.js ARRIVE_R)

// spots: [name, x, z, yaw of the barrel at rest]
const SPOTS = [
  ['Illini Union', -21, -165, 0],                 // on the Quad below the Union's terrace, facing down the Quad
  ['Bardeen Quad', -4, -486, Math.PI],
  ['Foellinger Auditorium', 10, 104, Math.PI],    // the south end of the Quad, facing back up it
  ['Memorial Stadium', -738, 900, Math.PI],       // on the field, aimed out over the north stands
];

let _band = null;
function bandTex() {
  if (_band) return _band;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = '#13294b'; c.fillRect(0, 0, 1024, 96);
  c.fillStyle = '#c9a35c'; c.fillRect(0, 6, 1024, 4); c.fillRect(0, 86, 1024, 4);
  c.font = '900 50px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const x of [256, 768]) {
    c.fillStyle = '#f4ead8'; c.fillText('CAMPUS EXPRESS', x, 50);
    for (const sx of [-232, 232]) { star(c, x + sx, 48, 15, '#ff6a10'); }
  }
  _band = new THREE.CanvasTexture(cv); _band.colorSpace = THREE.SRGBColorSpace; _band.anisotropy = 4;
  return _band;
}
function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

let _mats = null;
function mats() {
  if (_mats) return _mats;
  return (_mats = {
    barrel: fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', metalness: 0.55, roughness: 0.3, side: THREE.DoubleSide })),
    navy: fogify(new THREE.MeshStandardMaterial({ color: '#13294b', metalness: 0.4, roughness: 0.4 })),
    gold: fogify(new THREE.MeshStandardMaterial({ color: '#d9ad55', metalness: 0.9, roughness: 0.25 })),
    wood: fogify(new THREE.MeshStandardMaterial({ color: '#8a5a2e', roughness: 0.75 })),
    woodD: fogify(new THREE.MeshStandardMaterial({ color: '#5e3b1d', roughness: 0.8 })),
    iron: fogify(new THREE.MeshStandardMaterial({ color: '#26282c', metalness: 0.6, roughness: 0.45 })),
    bore: new THREE.MeshBasicMaterial({ color: '#050505' }),
    band: fogify(new THREE.MeshStandardMaterial({ map: bandTex(), metalness: 0.3, roughness: 0.4 })),
    fuse: fogify(new THREE.MeshStandardMaterial({ color: '#d8c08a', roughness: 0.9 })),
  });
}

export function buildCannon() {
  const M = mats(), root = new THREE.Group(); root.name = 'cannon';
  const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  // turntable
  const base = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.42, 0.24, 36), M.navy)); base.position.y = 0.12; root.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.035, 6, 48), M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.24; root.add(rim);
  const turn = new THREE.Group(); turn.position.y = 0.24; root.add(turn);
  // carriage cheeks
  const s = new THREE.Shape();
  [[-1.0, 0], [0.75, 0], [0.75, 0.5], [0.42, 0.9], [0.05, 1.02], [-0.3, 0.86], [-0.62, 0.52], [-1.0, 0.42]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const cg = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  cg.rotateY(-Math.PI / 2);
  for (const x of [-0.4, 0.53]) { const m = sh(new THREE.Mesh(cg, M.wood)); m.position.x = x; turn.add(m); }
  const tr = sh(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 1.9), M.woodD)); tr.position.set(0, 0.08, -0.12); turn.add(tr);
  // wheels
  const spokeG = new THREE.BoxGeometry(0.05, 1.0, 0.07);
  for (const x of [-0.66, 0.66]) {
    const w = new THREE.Group(); w.position.set(x, 0.6, 0.18); turn.add(w);
    const tire = sh(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 32), M.iron)); tire.rotation.y = Math.PI / 2; w.add(tire);
    const fel = sh(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 28), M.wood)); fel.rotation.y = Math.PI / 2; w.add(fel);
    const hub = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), M.gold)); hub.rotation.z = Math.PI / 2; w.add(hub);
    for (let i = 0; i < 10; i++) { const sp = new THREE.Mesh(spokeG, M.wood); sp.rotation.x = i / 10 * Math.PI; sp.scale.y = 0.98; w.add(sp); }
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), M.iron); axle.rotation.z = Math.PI / 2; axle.position.set(0, 0.6, 0.18); turn.add(axle);
  // barrel on its trunnions
  const pitch = new THREE.Group(); pitch.position.set(0.065, 1.08, 0.05); turn.add(pitch);
  const recoil = new THREE.Group(); pitch.add(recoil);
  const prof = [[0, -1.06], [0.1, -1.06], [0.13, -0.99], [0.08, -0.93], [0.22, -0.9], [0.44, -0.83], [0.49, -0.7], [0.49, -0.42], [0.45, -0.38], [0.42, 0.2], [0.46, 0.23], [0.46, 0.33], [0.4, 0.36], [0.37, 1.2], [0.42, 1.25], [0.48, 1.4], [0.48, 1.52], [0.36, 1.52], [0.33, 0.62], [0, 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
  const bg = new THREE.LatheGeometry(prof, 32); bg.rotateX(Math.PI / 2);
  const barrel = sh(new THREE.Mesh(bg, M.barrel)); recoil.add(barrel);
  for (const [z, r] of [[-0.56, 0.495], [0.28, 0.465]]) { const b = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 32), M.navy); b.position.z = z; recoil.add(b); }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 32), M.gold); lip.position.z = 1.52; recoil.add(lip);
  const bandG = new THREE.CylinderGeometry(0.405, 0.385, 0.42, 40, 1, true); bandG.rotateX(Math.PI / 2);
  const band = new THREE.Mesh(bandG, M.band); band.position.z = 0.82; band.rotation.z = Math.PI / 2; recoil.add(band);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.335, 24), M.bore); bore.position.z = 0.63; recoil.add(bore);
  for (const x of [-0.5, 0.5]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12), M.gold); t.rotation.z = Math.PI / 2; t.position.x = x; recoil.add(t); }
  // fuse on the breech
  const fc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.42, -0.7), new THREE.Vector3(0, 0.6, -0.78), new THREE.Vector3(0.08, 0.72, -0.7), new THREE.Vector3(0.12, 0.78, -0.58)]);
  const fuse = new THREE.Mesh(new THREE.TubeGeometry(fc, 12, 0.025, 6), M.fuse); recoil.add(fuse);
  root.userData = { turn, pitch, recoil, fuseTip: new THREE.Vector3(0.12, 0.78, -0.58), muzzle: new THREE.Vector3(0, 0, 1.6) };
  // every part receives shadows: parts that shared a material but differed here switched shader every draw (~140 a frame)
  root.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.receiveShadow = true; });
  return root;
}

export class Cannons {
  constructor(H) {
    this.H = H; this.g = H.g;
    this.list = SPOTS.map(([name, x, z, yaw]) => {
      const o = buildCannon(); o.position.set(x, 0, z); o.userData.turn.rotation.y = yaw; o.userData.pitch.rotation.x = -0.6;
      this.g.scene.add(o);
      this.g.collision.addCircle(x, z, 1.25, 1.0);
      return { o, name, x, z, yaw, rest: yaw, elev: 0.6 };
    });
    this.port = null;          // the fast-travel cannon, made the first time it's needed
    this.st = null;            // { kind: 'aim' | 'travel', ... }
    this.power = 0.55; this.aimYaw = 0; this.aimElev = 0.75;
    this.buildPreview(); this.buildUI();
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.override = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 60 };
    try { this.skipAlways = localStorage.getItem('uiuc.cannonTravel') === '0'; } catch { this.skipAlways = false; }
  }
  get busy() { return !!this.st; }
  // ---------------------------------------------------------------- the pocket cannon
  makePort() {
    if (this.port) return this.port;
    const o = buildLauncher(mats().band); o.visible = false; this.g.scene.add(o); this.g.scene.add(o.userData.puck);
    return (this.port = { o, x: 0, z: 0, port: true });
  }
  // open ground about d m ahead of you (or round to the side) for the 2.5 m deck, or null
  spot(d = 3.3) {
    const g = this.g, P = g.player;
    for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const a = P.facing + off, x = P.pos.x + Math.sin(a) * d, z = P.pos.z - Math.cos(a) * d;
      if (g.collision.inside(x, z, 1.6) || this.H.sky.blockAt(x, z, 1.7)) continue;
      return [x, z];
    }
    return null;
  }
  // set the pocket cannon down at (x, z), barrel along yaw, folded shut, and send its capsule from your hand
  placePort(x, z, yaw) {
    const P = this.g.player, port = this.makePort(), U = port.o.userData;
    if (this.packing) { this.packing = null; U.puck.visible = false; }
    port.x = x; port.z = z; port.o.position.set(x, 0, z); port.o.visible = false;
    U.turn.rotation.y = yaw; U.pitch.rotation.x = 0; U.recoil.position.set(0, 0, 0); U.deploy(0); U.charge(0);
    const fa = P.facing, hand = new THREE.Vector3(P.pos.x + Math.sin(fa) * 0.35 + Math.cos(fa) * 0.28, P.pos.y + 1.3, P.pos.z - Math.cos(fa) * 0.35 + Math.sin(fa) * 0.28);
    P.obj.rotation.set(0, Math.PI - Math.atan2(x - P.pos.x, -(z - P.pos.z)), 0);
    return { port, hand };
  }
  // the capsule's flight and the unfolding (s.t from 0); true when it's ready
  stepDeploy(s, dt) {
    const c = s.c, U = c.o.userData, H = this.H, P = this.g.player, TF = 0.42, TD = 1.5;
    const arm = P.char && P.char.arms ? P.char.arms[P.char.arms.length - 1] : null;
    if (s.t < TF) {   // the throw: wind up, toss, the capsule spins out in an arc
      const u = s.t / TF, pk = U.puck; pk.visible = u > 0.25;
      if (arm) { const w = u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7; arm.sh.rotation.x = u < 0.3 ? 0.9 * w : -2.2 * (1 - w) * (u < 0.6 ? 1 : (1 - u) / 0.4); arm.el.rotation.x = -0.6 * w; }
      const v = clamp((u - 0.25) / 0.75, 0, 1);
      pk.position.lerpVectors(s.hand, _a.set(c.x, 0.11, c.z), v); pk.position.y += Math.sin(Math.PI * v) * 1.2;
      pk.rotation.set(v * 11, v * 6, 0); pk.scale.setScalar(1);
      if (!s.thrown && u > 0.25) { s.thrown = true; H.audio.toss(); }
      return false;
    }
    if (!s.landed) {
      s.landed = true; U.puck.visible = false; c.o.visible = true;
      if (arm) { arm.sh.rotation.x = 0; arm.el.rotation.x = 0; }
      H.audio.transform(TD);
      H.fx.ring(c.x, 0.06, c.z, 2.6, 0.45, '#ffb070');
      H.fx.burst('spark', c.x, 0.25, c.z, 22, { speed: 3.8, up: 0.7, color: '#ff8a2a' });
    }
    const u = clamp((s.t - TF) / TD, 0, 1);
    U.deploy(u);
    if (u > 0.86 && !s.lit) { s.lit = true; H.fx.ring(c.x, 0.12, c.z, 3.4, 0.5, '#ff9a40'); for (let i = 0; i < 16; i++) H.fx.puff('spark', c.x + (Math.random() - 0.5) * 2, 0.15, c.z + (Math.random() - 0.5) * 2, { speed: 1.2, up: 1.4, life: 0.6, color: i % 2 ? '#ffd28a' : '#ff8a2a' }); }
    return u >= 1;
  }
  // fold the pocket cannon back up (after delay s); back: the capsule flies home to your hand
  pack(c, back = false, delay = 0) { if (c && c.port) this.packing = { c, back, delay, t: 0 }; }
  stepPack(dt) {
    const k = this.packing, c = k.c, U = c.o.userData, H = this.H, P = this.g.player; k.t += dt;
    const t = k.t - k.delay; if (t < 0) return;
    if (!k.folded) {
      if (!k.snd) { k.snd = true; H.audio.packUp(); }
      const u = 1 - clamp(t / 0.9, 0, 1); U.deploy(u);
      if (u > 0) return;
      k.folded = true; k.ft = 0; c.o.visible = false;
      H.fx.burst('spark', c.x, 0.3, c.z, 14, { speed: 2.4, up: 0.8, color: '#ffb070' });
      if (!k.back || P.pos.distanceTo(_a.set(c.x, 0, c.z)) > 12) { H.fx.ring(c.x, 0.08, c.z, 1.6, 0.35, '#ffd8a0'); this.packing = null; return; }
      U.puck.visible = true; k.from = new THREE.Vector3(c.x, 0.11, c.z);
    }
    k.ft += dt; const v = clamp(k.ft / 0.38, 0, 1), pk = U.puck;
    const fa = P.facing, to = _b.set(P.pos.x + Math.sin(fa) * 0.3 + Math.cos(fa) * 0.28, P.pos.y + 1.15, P.pos.z - Math.cos(fa) * 0.3 + Math.sin(fa) * 0.28);
    pk.position.lerpVectors(k.from, to, ease(v)); pk.position.y += Math.sin(Math.PI * v) * 0.9; pk.rotation.set(v * 9, v * 4, 0); pk.scale.setScalar(1 - 0.5 * v);
    if (v >= 1) { pk.visible = false; pk.scale.setScalar(1); H.audio.plunk(); this.packing = null; }
  }
  // pull the pocket cannon out here (K); false (with a word why) when it can't
  pullOut() {
    const g = this.g, H = this.H, P = g.player, hud = g.hud;
    if (this.st || g.state !== 'play' || g.activities.chimeUI || g.hud.modalOpen) return false;
    if ((g.interiors && g.interiors.inside) || g.indoors) { hud.toast('Pocket cannon', 'Take it outside first.', 2600); return false; }
    if (g.fun && g.fun.busy && g.fun.busy()) return false;
    const floor = P.boarding ? (P.floorY || 0) : P.pos.y;   // (the board hovers: what's under it counts)
    if ((H.air.active && H.air.mode !== 'roof') || (P.boarding && P.pos.y - floor > 2.5)) { hud.toast('Pocket cannon', 'Land on the ground first.', 2600); return false; }
    if (floor > 0.6 || (H.air.active && H.air.mode === 'roof')) { hud.toast('Pocket cannon', 'Find open ground: it needs a level spot.', 2600); return false; }
    const sp = this.spot(); if (!sp) { hud.toast('Pocket cannon', 'No room here. Find a bit of open ground.', 2600); return false; }
    if (P.boarding) P.dismount(true); if (P.riding) P.setBike(false);
    const yaw = Math.atan2(sp[0] - P.pos.x, sp[1] - P.pos.z);
    const { port, hand } = this.placePort(sp[0], sp[1], yaw);
    this.aimYaw = yaw; this.aimElev = clamp(this.aimElev || 0.75, 0.35, 1.1);
    H.air.take(); H.air.setMode('puppet');
    this.st = { kind: 'aim', c: port, phase: 'deploy', t: 0, from: P.pos.clone(), hand };
    g.input.showTouch(false); this.show('deploy');
    return true;
  }
  // ---------------------------------------------------------------- the dotted arc and landing marker
  buildPreview() {
    const g = this.g, N = this.NDOT = 90;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }), N);
    this.dots.count = 0; this.dots.frustumCulled = false; this.dots.renderOrder = 6; this.dots.visible = false; g.scene.add(this.dots);
    for (let i = 0; i < N; i++) this.dots.setColorAt(i, new THREE.Color('#ffffff'));
    const mk = this.marker = new THREE.Group(); mk.visible = false; g.scene.add(mk);
    const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true });
    this.ringA = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.55, 40), ringM); this.ringB = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.5, 28), ringM.clone());
    for (const r of [this.ringA, this.ringB]) { r.renderOrder = 6; mk.add(r); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 7, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb070', transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
    beam.renderOrder = 6; beam.position.y = 3.5; mk.add(beam); this.beam = beam;
    this.pts = []; for (let i = 0; i < 400; i++) this.pts.push(new THREE.Vector3());
  }
  // simulate a shot: returns { n points, hit: { p, n, kind: 'ground' | 'roof' | 'wall', b } }
  simulate(p0, v0) {
    const sky = this.H.sky, P = this.pts, p = _a.copy(p0), v = _b.copy(v0), dt = 1 / 30;
    let n = 0, hit = null;
    for (let i = 0; i < 380 && !hit; i++) {
      P[n++].copy(p);
      const sub = 4; for (let k = 0; k < sub; k++) {
        v.y -= BALL_G * dt / sub; p.addScaledVector(v, dt / sub);
        const b = sky.blockAt(p.x, p.z, p.y - COM + 0.3);
        if (b) {   // came down on a roof, or into a wall?
          const top = sky.topAt(b, p.x, p.z);
          if (p.y - COM >= top - 1.2 && v.y < 0) hit = { p: p.clone().setY(top), n: new THREE.Vector3(0, 1, 0), kind: 'roof', b };
          else { const pp = sky.push(p.x, p.z, 0.4, p.y - COM, p.y); hit = { p: pp ? new THREE.Vector3(pp[0], p.y, pp[1]) : p.clone(), n: pp ? new THREE.Vector3(pp[2], 0, pp[3]) : new THREE.Vector3(0, 1, 0), kind: 'wall', b }; }
          break;
        }
        if (p.y - COM <= 0) { hit = { p: p.clone().setY(0), n: new THREE.Vector3(0, 1, 0), kind: 'ground', b: null }; break; }
      }
    }
    if (hit) P[n++].copy(hit.p);
    return { n, hit };
  }
  drawPreview(sim, t) {
    const cam = this.g.camera, D = this.dots, m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    let k = 0; this.apex = 0;
    for (let i = 0; i < sim.n; i++) this.apex = Math.max(this.apex, this.pts[i].y);
    const off = (t * 1.6) % 1;
    for (let i = 1; i < sim.n && k < this.NDOT; i += 2) {
      const a = this.pts[i], b = this.pts[Math.min(sim.n - 1, i + 1)];
      const p = _c.copy(a).lerp(b, off), d = cam.position.distanceTo(p), r = clamp(d * 0.006, 0.1, 0.9) * (1 - 0.3 * i / sim.n);
      m.compose(p, q, s.set(r, r, r)); D.setMatrixAt(k, m);
      c.set(sim.hit && sim.hit.kind === 'wall' ? '#ff6b5a' : '#ffffff').lerp(new THREE.Color('#ffb070'), i / sim.n); D.setColorAt(k, c); k++;
    }
    D.count = k; D.instanceMatrix.needsUpdate = true; if (D.instanceColor) D.instanceColor.needsUpdate = true; D.visible = k > 0;
    const mk = this.marker, h = sim.hit;
    if (h) {
      mk.visible = true; mk.position.copy(h.p).addScaledVector(h.n, 0.08);
      mk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), h.n);
      const pulse = 1 + 0.12 * Math.sin(t * 6), d = cam.position.distanceTo(h.p), sc = clamp(d / 40, 0.6, 4);
      this.ringA.scale.setScalar(pulse * sc); this.ringB.scale.setScalar(sc); this.ringA.rotation.x = this.ringB.rotation.x = -Math.PI / 2;
      this.ringA.material.color.set(h.kind === 'wall' ? '#ff4d3a' : '#ff7a2a').multiplyScalar(1.6); this.ringB.material.color.copy(this.ringA.material.color);
      this.beam.visible = h.kind !== 'wall'; this.beam.scale.set(sc, sc, sc); this.beam.position.y = 3.5 * sc;
    } else mk.visible = false;
  }
  hidePreview() { this.dots.visible = false; this.marker.visible = false; }
  placeName(x, z) {
    let best = null, bd = 1e9;
    for (const p of this.g.hud.places || []) { if (p.rank > 220) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
    return best && bd < 170 ? best.name : null;
  }
  // ---------------------------------------------------------------- UI
  buildUI() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.ui = document.createElement('div'); el.id = 'cannon-ui';
    el.innerHTML = `<div class="cu-aim"><div class="cu-top"><div class="cu-kick">Campus Express</div><div class="cu-where"></div></div>
        <div class="cu-row"><div class="cu-pw"><span>Power</span><div class="cu-bar"><i></i></div><input type="range" min="0" max="100" class="cu-range"></div>
        <div class="cu-ang"><span>Angle</span><b>45°</b></div></div>
        <div class="cu-btns"><button class="cu-out">${isTouch ? 'Climb out' : 'Climb out <kbd>E</kbd>'}</button><button class="cu-fire">${isTouch ? 'FIRE' : 'FIRE <kbd>Space</kbd>'}</button></div>
        <div class="cu-keys">${isTouch ? 'Drag to aim · slide for power' : 'Mouse to aim · <kbd>W</kbd><kbd>S</kbd> or scroll for power'}</div></div>
      <div class="cu-fly"><div class="cu-kick">Campus Express</div><div class="cu-dest"></div><div class="cu-prog"><i></i></div>
        <div class="cu-fbtns"><button class="cu-skip">Skip ${isTouch ? '›' : '<kbd>Space</kbd>'}</button><button class="cu-never">Always skip</button></div><div class="cu-tip"></div></div>`;
    document.body.appendChild(el);
    const stop = (e) => e.stopPropagation();
    el.addEventListener('pointerdown', stop); el.addEventListener('mousedown', stop); el.addEventListener('click', stop);
    el.querySelector('.cu-fire').onclick = () => this.fire();
    el.querySelector('.cu-out').onclick = () => this.climbOut();
    el.querySelector('.cu-skip').onclick = () => this.skip();
    el.querySelector('.cu-never').onclick = () => { this.skipAlways = true; try { localStorage.setItem('uiuc.cannonTravel', '0'); } catch {} this.skip(); this.g.hud.toast('Cannon travel off', 'Travel fades straight there now. Turn the cannon back on in Settings.', 4000); };
    const rg = el.querySelector('.cu-range'); rg.oninput = () => { this.power = rg.value / 100; };
  }
  show(which) { this.ui.className = which || ''; document.body.classList.toggle('cannon-busy', !!which); }   // (the dock, prompts and touch buttons step aside)
  // ---------------------------------------------------------------- interaction prompt
  prompt(P) {
    if (this.st) return this.st.kind === 'aim' && this.st.phase === 'aim' ? { d: -1, label: 'Climb out of the cannon', onInteract: () => this.climbOut() } : { d: -99, label: ' ', onInteract: () => {} };
    if (this.g.state !== 'play' || this.H.air.active || this.g.player.boarding) return null;
    for (const c of this.list) {
      const d = Math.hypot(P.x - c.x, P.z - c.z);
      if (d < 3.4) return { d: d - 1, label: 'Climb into the cannon', onInteract: () => this.climbIn(c) };
    }
    return null;
  }
  // ---------------------------------------------------------------- free-aim cannons
  climbIn(c) {
    const H = this.H, P = this.g.player;
    if (P.riding) P.setBike(false);
    H.air.take(); H.air.setMode('puppet');
    const U = c.o.userData;
    this.aimYaw = U.turn.rotation.y; this.aimElev = clamp(c.elev, 0.25, 1.3);
    this.st = { kind: 'aim', c, phase: 'hop', t: 0, from: P.pos.clone() };
    this.g.input.showTouch(false);
    this.startAim();
  }
  startAim() {
    this.H.audio.hop();
    this.show('aim');
    this.ui.querySelector('.cu-range').value = Math.round(this.power * 100);
    if (document.pointerLockElement == null && !isTouch) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
  }
  climbOut() {
    const s = this.st; if (!s || s.kind !== 'aim') return;
    const H = this.H, c = s.c;
    if (c.port) H.air.com.set(c.x - Math.sin(this.aimYaw) * 2.7, COM, c.z - Math.cos(this.aimYaw) * 2.7);   // behind the deck, facing it
    else H.air.com.set(c.x + Math.sin(this.aimYaw + Math.PI) * 2.2, COM, c.z - Math.cos(this.aimYaw + Math.PI) * 2.2);
    H.air.vel.set(0, 0, 0); H.air.facing = this.aimYaw; this.g.player.obj.visible = true;
    H.air.toGround(); H.audio.hop();
    this.end();
    if (c.port) { const P = this.g.player; P.facing = Math.PI - this.aimYaw; P.obj.rotation.set(0, Math.PI - P.facing, 0); this.g.rig.yaw = P.facing; this.pack(c, true, 0.35); }
  }
  end() {
    this.st = null; this.hidePreview(); this.show(''); this.H.air.cam.override = null;
    if (this.g.input.touchRoot) this.g.input.showTouch(true);
  }
  muzzle(c, out) { c.o.updateMatrixWorld(true); return out.copy(c.o.userData.muzzle).applyMatrix4(c.o.userData.recoil.matrixWorld); }
  dir(out) { const ce = Math.cos(this.aimElev); return out.set(Math.sin(this.aimYaw) * ce, Math.sin(this.aimElev), Math.cos(this.aimYaw) * ce); }
  fire() {
    const s = this.st; if (s && s.phase === 'hop') s.want = true;   // (pressed on the way in: it goes off once you are inside)
    if (!s || s.phase !== 'aim') return;
    s.phase = 'fuse'; s.t = 0; this.fuseSnd(s.c, 0.55); this.hidePreview();
  }
  fuseSnd(c, sec) { if (c.o.userData.launcher) this.H.audio.charge(sec); else this.H.audio.fuse(sec); }
  boom(c, launch) {
    if (c.o.userData.charge) c.o.userData.charge(0);
    const H = this.H, U = c.o.userData, m = this.muzzle(c, new THREE.Vector3()), d = this.dir(new THREE.Vector3());
    H.audio.boom(1);
    for (let i = 0; i < 26; i++) H.fx.puff('smoke', m.x + d.x * 0.6, m.y + d.y * 0.6, m.z + d.z * 0.6, { vx: d.x * (6 + Math.random() * 12), vy: d.y * (6 + Math.random() * 12) + 1, vz: d.z * (6 + Math.random() * 12), speed: 2.5, size: 1.4 + Math.random(), life: 2.6 });
    for (let i = 0; i < 6; i++) H.fx.puff('flash', m.x + d.x * (0.4 + i * 0.35), m.y + d.y * (0.4 + i * 0.35), m.z + d.z * (0.4 + i * 0.35), { size: 3.5 - i * 0.4 });
    H.fx.burst('spark', m.x, m.y, m.z, 30, { vx: d.x * 14, vy: d.y * 14, vz: d.z * 14, speed: 7 });
    H.fx.ring(c.x, 0.3, c.z, 7, 0.5, '#fff1d6');
    H.fx.burst('dust', c.x, 0.2, c.z, 16, { speed: 5, up: 0.1 });
    U.recoilT = 0;
    H.air.cam.shake = 0.7;
    bus.emit('cannon', { kind: this.st && this.st.kind === 'travel' ? 'travel' : 'shot' });
    launch(m, d);
  }
  // ---------------------------------------------------------------- fast travel
  // returns false when it can't (the caller fades instead)
  travel(spawn, then) {
    const g = this.g, H = this.H, P = g.player;
    if (this.skipAlways || this.st || g.state !== 'play' || (g.interiors && g.interiors.inside) || g.indoors) return false;
    if (g.fun && g.fun.busy && g.fun.busy()) return false;
    const dx = spawn.x - P.pos.x, dz = spawn.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 35) return false;
    if (H.air.active) { if (H.air.mode === 'hidden' || H.air.mode === 'puppet') return false; H.air.com.y = COM; H.air.toGround(); }
    if (P.boarding) P.dismount(true); if (P.riding) P.setBike(false);
    // the cannon comes up just ahead of you, already facing about the right way
    const hd = Math.atan2(dx, dz);
    // the pocket cannon unfolds just ahead of you (or round to the side), already facing about the right way
    const sp = this.spot() || [P.pos.x + Math.sin(P.facing) * 3.3, P.pos.z - Math.cos(P.facing) * 3.3], cx = sp[0], cz = sp[1];
    const { port, hand } = this.placePort(cx, cz, Math.atan2(cx - P.pos.x, cz - P.pos.z));
    const U = port.o.userData;
    this.aimYaw = U.turn.rotation.y; this.aimElev = 0.15;
    H.air.take(); H.air.setMode('puppet');
    this.st = { kind: 'travel', c: port, phase: 'deploy', t: 0, spawn, then, hd, d, hand, from: P.pos.clone(), name: spawn.name || this.placeName(spawn.x, spawn.z) || 'somewhere on campus' };
    // the landmarks where you'll come down (the glide in included) are built while the cannon unfolds and you fly
    prefetch(g, spawn.x, spawn.z, LAND_R);
    g.input.showTouch(false);
    this.ui.querySelector('.cu-dest').textContent = `${this.st.name} · ${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'}`;
    this.ui.querySelector('.cu-tip').innerHTML = H.suit.on ? (isTouch ? 'Hold <b>Swing</b> to break out and swing' : 'Hold <kbd>Shift</kbd> or the right mouse button to break out and swing') : '';
    this.show('fly');
    // camera: a three-quarter view of you and the cannon
    const cam = g.camera; this.camPos.copy(cam.position); this.camLook.copy(P.pos).y += 1.4;
    return true;
  }
  skip() {
    const s = this.st; if (!s || s.kind !== 'travel' || s.skipping) return;
    s.skipping = true;
    let f = document.getElementById('fade');
    if (!f) { f = document.createElement('div'); f.id = 'fade'; f.style.cssText = 'position:fixed;inset:0;background:#0d1a30;opacity:0;pointer-events:none;transition:opacity 0.35s;z-index:40'; document.body.appendChild(f); }
    f.style.opacity = 1;
    setTimeout(() => {
      const H = this.H, sp = s.spawn;
      H.air.onLand = null; H.air.guide = null;
      H.air.com.set(sp.x, COM, sp.z); H.air.vel.set(0, 0, 0); H.air.facing = sp.yaw ?? s.hd; this.g.player.obj.visible = true;
      H.air.toGround(); this.g.rig.yaw = this.g.player.facing;
      // (as any trip: if the landmarks there are still being built, "Getting ready…" until they are)
      if (this.g.sim && this.g.sim.tp) this.g.sim.tp(sp.x, sp.z);
      if (s.c.port) { s.c.o.visible = false; s.c.o.userData.puck.visible = false; s.c.noPack = true; }
      this.arrive(s);
      setTimeout(() => { f.style.opacity = 0; }, 120);
    }, 360);
  }
  // the trip is over (landed: down at the spot, where a landmark still being built holds you behind "Getting ready…"
  // as any trip would; almost never, as they were asked for at the start)
  arrive(s, landed = false) {
    const g = this.g, L = g.landmarks; g.hud.curPlace = null; g.hud.placeTimer = 0;
    if (landed && L && L.arrive) { const p = g.player.pos; L.arrive(p.x, p.z); }
    this.end();
    if (s.c.port) { if (s.c.noPack) s.c.noPack = false; else this.pack(s.c, false, 0.8); }
    bus.emit('travel', { name: s.name || '', x: this.g.player.pos.x, z: this.g.player.pos.z, via: 'cannon' });
    s.then && s.then();
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const g = this.g, H = this.H, I = g.input, s = this.st, t = H.air.t;
    // the cannons' idle life: barrels drift a little, recoil springs back
    // a standing cannon is 41 small meshes, each its own draw call: past ~220 m it is a few pixels, so it goes (three of
    // them in view from a Campustown roof were ~120 draw calls)
    const cp = g.camera.position;
    for (const c of this.list) { const far = (cp.x - c.x) ** 2 + (cp.z - c.z) ** 2 > 220 * 220; if (c.o.visible === far && !(s && s.c === c)) c.o.visible = !far; }
    for (const c of [...this.list, this.port].filter(Boolean)) {
      const U = c.o.userData;
      if (!c.o.visible) continue;
      if (U.recoilT !== undefined) { U.recoilT += dt; const u = U.recoilT; U.recoil.position.z = -0.45 * Math.exp(-u * 6) * Math.cos(u * 4) * (u < 1.5 ? 1 : 0); if (u > 1.5) { delete U.recoilT; U.recoil.position.z = 0; } }
      if (!s || s.c !== c) { if (!c.port) { U.turn.rotation.y += wrap(c.rest + Math.sin(t * 0.21 + c.x) * 0.25 - U.turn.rotation.y) * Math.min(1, dt * 0.8); U.pitch.rotation.x += (-0.6 - Math.sin(t * 0.33 + c.z) * 0.08 - U.pitch.rotation.x) * Math.min(1, dt); } }
    }
    if (this.packing) this.stepPack(dt);   // the pocket cannon folding itself away
    if (!s) return;
    if (s.kind === 'aim') this.updAim(dt, s, I);
    else this.updTravel(dt, s, I);
  }
  // a three-quarter view of you and the pocket cannon unfolding
  deployCam(dt, c) {
    const P = this.g.player, yaw = Math.atan2(c.x - P.pos.x, c.z - P.pos.z), side = yaw + Math.PI / 2;
    const mx = P.pos.x + (c.x - P.pos.x) * 0.62, mz = P.pos.z + (c.z - P.pos.z) * 0.62;
    const pos = _a.set(mx - Math.sin(yaw) * 1.6 + Math.sin(side) * 4.6, 2.0, mz - Math.cos(yaw) * 1.6 + Math.cos(side) * 4.6);
    const look = _b.set(mx + Math.sin(yaw) * 0.3, 0.85, mz + Math.cos(yaw) * 0.3);
    this.ease(dt, pos, look, 52, 4);
  }
  // the camera behind the cannon, looking along the barrel at the landing spot
  aimCam(dt, c, hit) {
    const yaw = this.aimYaw, bx = -Math.sin(yaw), bz = -Math.cos(yaw), pk = c.port ? 0.62 : 1;   // (closer to the pocket cannon, so it stays in shot)
    const pos = _a.set(c.x + bx * 7.6 * pk + Math.cos(yaw) * 1.4 * pk, c.port ? 2.3 + this.aimElev * 1.1 : 4.6 + this.aimElev * 2.2, c.z + bz * 7.6 * pk - Math.sin(yaw) * 1.4 * pk);
    const look = _b.copy(hit ? hit.p : _c.set(c.x - bx * 40, 8, c.z - bz * 40));
    const near = _c.set(c.x - bx * 14, 3 + this.aimElev * 8, c.z - bz * 14);
    look.lerp(near, 0.6);
    if (hit) look.y = Math.max(look.y, Math.min(this.apex, 90) * 0.42);   // tilt up so the top of a lob stays in frame
    this.ease(dt, pos, look, 62, 6);
  }
  ease(dt, pos, look, fov, k = 5) {
    const o = this.override, f = 1 - Math.exp(-dt * k);
    if (!this.H.air.cam.override) { o.pos.copy(this.g.camera.position); const d = new THREE.Vector3(); this.g.camera.getWorldDirection(d); o.look.copy(this.g.camera.position).addScaledVector(d, 10); o.fov = this.g.camera.fov; }
    o.pos.lerp(pos, f); o.look.lerp(look, f); o.fov += (fov - o.fov) * f;
    this.H.air.cam.override = o;
  }
  updAim(dt, s, I) {
    const H = this.H, c = s.c, U = c.o.userData, P = this.g.player; s.t += dt;
    if (s.phase === 'deploy') {   // the pocket cannon unfolding in front of you
      const done = this.stepDeploy(s, dt), u = clamp((s.t - 0.42) / 1.5, 0, 1);
      U.pitch.rotation.x = -this.aimElev * ease(clamp((u - 0.72) / 0.28, 0, 1));
      this.deployCam(dt, c);
      if (done) { s.phase = 'hop'; s.t = 0; s.from = P.pos.clone(); this.startAim(); }
      return;
    }
    if (s.phase === 'hop') {   // a little hop up into the muzzle
      const u = clamp(s.t / 0.7, 0, 1), m = this.muzzle(c, _a);
      const p = _b.copy(s.from).lerp(m, ease(u)); p.y += Math.sin(Math.PI * u) * 2.2 - COM * u * 0.3;
      P.obj.position.copy(p); P.obj.rotation.set(-Math.PI / 2 * u, this.aimYaw, 0); P.obj.scale.setScalar(1 - 0.3 * u);
      H.air.com.copy(p).y += COM;
      this.aimCam(dt, c, null); if (I.wasPressed('Space')) this.fire();
      if (u >= 1) { P.obj.scale.setScalar(1); P.obj.rotation.set(0, 0, 0); H.air.hide(H.air.com); H.audio.plunk(); s.phase = 'aim'; s.t = 0; H.ui.learn('cannon'); }
      return;
    }
    if (s.phase === 'aim') {
      const k = 0.0022 * I.sens;
      this.aimYaw -= I.look.dx * k; this.aimElev = clamp(this.aimElev - I.look.dy * k * (I.invert ? -1 : 1), 0.18, 1.32);
      const pw = (I.keys.has('KeyW') || I.keys.has('ArrowUp') ? 1 : 0) - (I.keys.has('KeyS') || I.keys.has('ArrowDown') ? 1 : 0);
      this.power = clamp(this.power + pw * dt * 0.45 - I.zoom * 0.03, 0, 1);
      const rg = this.ui.querySelector('.cu-range'); if (document.activeElement !== rg) rg.value = Math.round(this.power * 100);
      this.ui.querySelector('.cu-bar i').style.width = Math.round(this.power * 100) + '%';
      this.ui.querySelector('.cu-ang b').textContent = Math.round(this.aimElev * 180 / Math.PI) + '°';
      const prevYaw = U.turn.rotation.y;
      U.turn.rotation.y = this.aimYaw; U.pitch.rotation.x = -this.aimElev;
      if (Math.abs(wrap(prevYaw - this.aimYaw)) > 0.0001) { s.clickA = (s.clickA || 0) + Math.abs(wrap(prevYaw - this.aimYaw)); if (s.clickA > 0.12) { s.clickA = 0; H.audio.click(); } }
      const m = this.muzzle(c, new THREE.Vector3()), v = this.dir(new THREE.Vector3()).multiplyScalar(V0(this.power));
      const sim = this.simulate(m, v); this.drawPreview(sim, H.air.t);
      if (sim.hit && (s.preT = (s.preT || 0) - dt) <= 0) { s.preT = 0.25; this.aimAhead(sim.hit.p); }
      const where = this.ui.querySelector('.cu-where');
      if (sim.hit) {
        const d = Math.round(Math.hypot(sim.hit.p.x - c.x, sim.hit.p.z - c.z)), nm = sim.hit.b && sim.hit.b.name ? sim.hit.b.name : this.placeName(sim.hit.p.x, sim.hit.p.z);
        const txt = sim.hit.kind === 'wall' ? `<span class="bad">Splat!</span> Into ${nm ? 'the wall of ' + nm : 'a wall'} · ${d} m` : sim.hit.kind === 'roof' ? `On the roof of ${nm || 'a building'} · ${d} m` : `${nm ? 'Near ' + nm : 'On campus'} · ${d} m`;
        if (where._t !== txt) { where._t = txt; where.innerHTML = txt; }
      }
      this.aimCam(dt, c, sim.hit);
      if (I.wasPressed('Space') || H.mouse.lPress || (s.want && s.t > 0.2)) this.fire();
      return;
    }
    if (s.phase === 'fuse') {
      this.fuseFx(c, dt, clamp(s.t / 0.55, 0, 1));
      U.recoil.position.x = (Math.random() - 0.5) * 0.03 * s.t;
      this.aimCam(dt, c, null);
      if (s.t >= 0.55) {
        U.recoil.position.x = 0;
        this.boom(c, (m, d) => { H.air.launchBall(m, d.multiplyScalar(V0(this.power))); });
        c.elev = this.aimElev; c.rest = this.aimYaw;
        this.g.rig.yaw = this.aimYaw + Math.PI; this.g.rig.pitch = 0.12;
        this.end();
        this.pack(c, false, 1.1);
      }
    }
  }
  // the landmarks where an aimed shot comes down are built while you aim (one spot at a time). The shot itself flies
  // real ballistics against whatever is built when it gets there, and the preview redraws as they come in
  aimAhead(p) {
    const L = this.g.landmarks; if (!L || !L.ready || L.ready(p.x, p.z, AIM_R)) return;
    const k = this.pre; if (k && k.busy && Math.hypot(k.x - p.x, k.z - p.z) < 60) return;
    const e = this.pre = { x: p.x, z: p.z, busy: true };
    prefetch(this.g, p.x, p.z, AIM_R).then(() => { e.busy = false; });
  }
  fuseFx(c, dt, k = 0) {
    const U = c.o.userData; c.o.updateMatrixWorld(true);
    if (U.charge) U.charge(k, this.H.air.t);
    const p = _c.copy(U.fuseTip).applyMatrix4(U.recoil.matrixWorld);
    if (Math.random() < dt * 60) this.H.fx.puff('spark', p.x, p.y, p.z, { speed: 2.5, up: 0.8, life: 0.35 });
    if (Math.random() < dt * 14) this.H.fx.puff('smoke', p.x, p.y, p.z, { speed: 0.3, size: 0.35, life: 1, alpha: 0.4 });
  }
  updTravel(dt, s, I) {
    const g = this.g, H = this.H, c = s.c, U = c.o.userData, P = g.player; s.t += dt;
    if (!s.skipping && s.phase !== 'land' && I.wasPressed('Space') && (s.phase !== 'fly' || !H.suit.on)) { this.skip(); return; }
    if (s.skipping) return;
    const prog = this.ui.querySelector('.cu-prog i');
    // camera: three-quarter view during the build-up
    const side = s.hd + Math.PI / 2;
    const view = (k = 5) => {
      const pos = _a.set(c.x + Math.sin(side) * 6.5 - Math.sin(s.hd) * 3.5, 3.0, c.z + Math.cos(side) * 6.5 - Math.cos(s.hd) * 3.5);
      const look = _b.set(c.x + Math.sin(s.hd) * 1.5, 1.6, c.z + Math.cos(s.hd) * 1.5);
      this.ease(dt, pos, look, 55, k);
    };
    if (s.phase === 'deploy') {
      const done = this.stepDeploy(s, dt);
      U.pitch.rotation.x = -0.15 * ease(clamp((s.t - 0.42) / 1.5, 0, 1));
      this.deployCam(dt, c);
      if (done) { s.phase = 'hop'; s.t = 0; s.from = P.pos.clone(); H.audio.hop(); }
      return;
    }
    if (s.phase === 'hop') {
      const u = clamp(s.t / 0.6, 0, 1), m = this.muzzle(c, _c);
      const p = _a.copy(s.from).lerp(m, ease(u)); p.y += Math.sin(Math.PI * u) * 2.2 - u * 0.4;
      P.obj.position.copy(p); P.obj.rotation.set(-Math.PI / 2 * u, Math.PI - Math.atan2(m.x - s.from.x, -(m.z - s.from.z)), 0); P.obj.scale.setScalar(1 - 0.3 * u);
      H.air.com.copy(p).y += COM;
      view(4);
      if (u >= 1) { P.obj.scale.setScalar(1); P.obj.rotation.set(0, 0, 0); H.air.hide(H.air.com); H.audio.plunk(); s.phase = 'turn'; s.t = 0; s.y0 = U.turn.rotation.y; s.e0 = -U.pitch.rotation.x; }
      return;
    }
    // where the arc goes: apex high enough to clear the campus on the way (against the landmarks built so far: if the
    // landing's are still being built, built() plans again when they are)
    if (!s.plan) s.plan = this.planTravel(s, this.muzzle(c, new THREE.Vector3()));
    if (s.phase === 'turn') {
      const u = clamp(s.t / 0.75, 0, 1), e = ease(u);
      const yaw = s.y0 + wrap(s.hd - s.y0) * e, el = s.e0 + (Math.min(1.35, s.plan.elev) - s.e0) * e;
      if (Math.floor(e * 9) !== s.tick) { s.tick = Math.floor(e * 9); H.audio.click(); }
      U.turn.rotation.y = yaw; U.pitch.rotation.x = -el; this.aimYaw = yaw; this.aimElev = el;
      view(5); prog.style.width = '0%';
      if (u >= 1) { s.phase = 'fuse'; s.t = 0; this.fuseSnd(c, 0.5); }
      return;
    }
    if (s.phase === 'fuse') {
      this.fuseFx(c, dt, clamp(s.t / 0.5, 0, 1)); U.recoil.position.x = (Math.random() - 0.5) * 0.04 * s.t; view(6);
      if (s.t >= 0.5) {
        U.recoil.position.x = 0;
        this.boom(c, (m) => {
          s.S = m.clone(); s.phase = 'fly'; s.t = 0; s.ft = 0; s.fT = s.plan.T + s.plan.Tg;
          H.air.launchGuided(s.S, s.plan.A, s.plan.apex, s.plan.T, (broke) => {
            if (broke) { this.arrive(s); return; }
            this.arrive(s, true); g.rig.yaw = g.player.facing; g.rig.pitch = 0.15;
            H.audio.cheer();
          }, s.plan.glide);
        });
      }
      return;
    }
    if (s.phase === 'fly') {
      const mode = H.air.mode, gl = mode === 'paraG';
      if (mode !== 'guided' && !gl) return;   // landed (the land callback ends this)
      s.ft += dt;   // (time in the air: the arc and the glide, however often they were re-planned)
      const u = clamp(s.ft / s.fT, 0, 1); prog.style.width = Math.round(u * 100) + '%';
      const com = H.air.com, v = _c.copy(H.air.vel); v.y *= gl ? 0.3 : 1; v.normalize(); const E = s.plan.E;
      const hx = Math.sin(s.hd), hz = Math.cos(s.hd);
      // chase behind and above; under the canopy, closer and lower so the wing fills the top of the frame; then swing
      // round to watch the landing
      const chase = _a.copy(com).addScaledVector(v, gl ? -8 : -9.5); chase.y += gl ? 1.6 : 3.2; chase.x += Math.cos(s.hd) * (gl ? 2.6 : 1.6); chase.z -= Math.sin(s.hd) * (gl ? 2.6 : 1.6);
      const lookA = _b.copy(com).addScaledVector(v, 6); if (gl) lookA.y += 2.2;
      const w = clamp((u - (gl ? 0.86 : 0.8)) / (gl ? 0.12 : 0.17), 0, 1), we = ease(w);
      const landPos = new THREE.Vector3(E.x - hx * 11 + hz * 4, 4.5, E.z - hz * 11 - hx * 4), landLook = new THREE.Vector3().copy(com).lerp(E, 0.5);
      chase.lerp(landPos, we); lookA.lerp(landLook, we);
      this.ease(dt, chase, lookA, (gl ? 60 : 64 + 8 * Math.sin(Math.PI * u)) - 6 * we, gl ? 4 : 7);
    }
  }
  // fast travel's flight from the muzzle m: an arc to the start of a glide in to the spot (or, for a short hop, onto it)
  planTravel(s, m) {
    const E = new THREE.Vector3(s.spawn.x, COM, s.spawn.z), d = s.d;
    // the arc ends short of the spot, high enough to glide the rest of the way in on the paraglider
    const { O, Lg } = this.approach(E, Math.atan2((E.x - m.x) / d, (E.z - m.z) / d), d < 70 ? 0 : clamp(d * 0.35, 30, 120));
    const A = O || E, da = Math.hypot(A.x - m.x, A.z - m.z);
    let apex = clamp(22 + da * 0.2, 28, 300); const T = clamp(2.5 + da / 480, 2.7, 6.4);
    for (let k = 0; k < 6; k++) { if (!this.arcHits(m, A, apex)) break; apex *= 1.3; }
    const Tg = Lg ? Math.max(3, Lg / 17, (O.y - E.y) / 7) : 0;   // (a high, short glide spirals down slower)
    // aim the barrel along the start of the arc
    return { E, A, apex, T, Tg, glide: Lg ? { E, T: Tg } : null, elev: Math.atan2(4 * apex + (A.y - m.y), da) };
  }
  // where the glide in to E starts, coming from heading a0 (Lg m out at first): spots sit beside buildings, so if the
  // straight-in approach is blocked, come in from a more open side (or a shorter, higher glide). { O: null } for none
  approach(E, a0, Lg) {
    if (Lg) for (const lf of [1, 0.7, 0.45, 0.3]) for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, Math.PI]) for (let k = 0; k < 5; k++) {
      const L = Lg * lf, a = a0 + off, P = new THREE.Vector3(E.x - Math.sin(a) * L, E.y + Math.max(10, L * 0.24) + k * 8, E.z - Math.cos(a) * L);
      if (!this.glideHits(P, E)) return { O: P, Lg: L };
    }
    return { O: null, Lg: 0 };
  }
  // A landmark was just built (gadgets built()). Fast travel planned its flight against what was there; the landing's
  // landmarks were asked for when the trip began (travel()), so they usually arrive while you're on your way. Before
  // the shot: plan again (the barrel swings to the new angle). In the air: if the rest of the way now runs into
  // something, carry on along a new path from where you are, blended in so nothing jumps (air.js replanGuided)
  built(batch, changed) {
    const s = this.st; if (!s || s.kind !== 'travel' || s.skipping || !s.plan || !changed.length) return;
    const H = this.H, A = H.air, c = s.c, U = c.o.userData;
    if (s.phase === 'turn' || s.phase === 'fuse') {
      const p = this.planTravel(s, this.muzzle(c, new THREE.Vector3())), moved = Math.abs(Math.min(1.35, p.elev) - Math.min(1.35, s.plan.elev)) > 0.03;
      s.plan = p;
      if (moved) { if (U.charge) U.charge(0); s.phase = 'turn'; s.t = 0; s.y0 = U.turn.rotation.y; s.e0 = -U.pitch.rotation.x; }
      return;
    }
    if (s.phase !== 'fly') return;
    const E = s.plan.E;
    if (A.mode === 'guided' && A.guide) {
      const G = A.guide, u0 = Math.min(1, A.mt / G.T);
      const glideBad = !!G.glide && this.glideHits(G.E, G.glide.E), arcBad = this.restHits(G, u0);
      if (!glideBad && !arcBad) return;
      const C = A.com, dE = Math.hypot(E.x - C.x, E.z - C.z);
      let end = G.E, glide = G.glide, Tg = s.plan.Tg;
      if (glideBad || (!glide && arcBad)) {   // a new way in
        const { O, Lg } = this.approach(E, Math.atan2(E.x - C.x, E.z - C.z), dE < 70 ? 0 : clamp(dE * 0.35, 30, 120));
        end = O || E; Tg = Lg ? Math.max(3, Lg / 17, (O.y - E.y) / 7) : 0; glide = Lg ? { E, T: Tg } : null;
      }
      // the rest of the arc in the time it had left, going up or down as it was as far as the new path allows
      const T = Math.max(1.2, G.T - A.mt);
      let apex = Math.max(0, (A.vel.y * T - (end.y - C.y)) / 4);
      for (let k = 0; k < 10; k++) { if (!this.arcHits(C, end, apex)) break; apex = Math.max(apex * 1.3, 8); }
      if (!A.replanGuided(end, apex, T, glide, Math.min(1.2, T * 0.5))) return;
      s.plan = { ...s.plan, A: end, apex, T, Tg, glide };
      s.fT = s.ft + T + (glide ? Tg : 0);
      return;
    }
    if (A.mode === 'paraG' && A.pg) {
      const G = A.pg, u0 = Math.min(1, A.mt / G.T);
      if (!this.glideRestHits(G, u0)) return;
      // from here: the S-turn the other way, or none, holding the height longer before the flare if that's what clears it
      const T = Math.max(1.5, G.T - A.mt);
      for (const k of [1, 1.6, 2.4]) for (const [side, amp] of [[G.side, G.amp], [-G.side, G.amp], [G.side, 0]]) {
        const n = A.glidePath(A.com, G.E, T, side, amp, k);
        if (this.glideRestHits(n, 0)) continue;
        if (A.replanGlide(n, Math.min(1, T * 0.5))) s.fT = s.ft + T;
        return;
      }
      // (no clear way in from here: carry on as planned)
    }
  }
  // does the rest of an arc (from u0) run into a building?
  restHits(G, u0) {
    const sky = this.H.sky, p = _a;
    for (let i = 1; i <= 40; i++) {
      const u = u0 + (1 - u0) * i / 40; if (u > 0.985) break;
      arcAt(G, u, p);
      if (sky.blockAt(p.x, p.z, p.y - COM)) return true;
    }
    return false;
  }
  // ...or the rest of a glide (air.js glideAt), the pilot and the wing above
  glideRestHits(G, u0) {
    const sky = this.H.sky, p = _a, dx = G.E.x - G.O.x, dz = G.E.z - G.O.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L;
    for (let i = 1; i <= 40; i++) {
      const u = u0 + (1 - u0) * i / 40; if (u > 0.94) break;
      glideAt(G, u, p);
      if (sky.blockAt(p.x, p.z, p.y - COM - 0.6)) return true;
      for (const w of [-3.6, 0, 3.6]) if (sky.blockAt(p.x + rx * w, p.z + rz * w, p.y + 3.6)) return true;
    }
    return false;
  }
  // the straight glide from O down to E (the flare at the end hugs the ground, so check above the line)
  // (the same path the air controller flies, S-turn either way; the pilot, and the wing's full span above, clear of
  // buildings and big trees)
  glideHits(O, E) {
    const sky = this.H.sky, trees = this.g.trees, dx = E.x - O.x, dz = E.z - O.z, L = Math.hypot(dx, dz) || 1, amp = Math.min(6, L * 0.07), rx = -dz / L, rz = dx / L;
    const near = treesNear(trees, (O.x + E.x) / 2, (O.z + E.z) / 2, L / 2 + 8, []);
    for (let i = 1; i < 50; i++) {
      const u = i / 50;
      const y = E.y + (O.y - E.y) * Math.pow(1 - u, 1.55), lat = Math.sin(Math.PI * u) * amp * Math.sin(Math.PI * u * 2 + 0.3);
      for (const sd of [1, -1]) {
        const x = O.x + dx * u + rx * lat * sd, z = O.z + dz * u + rz * lat * sd;
        if (u < 0.94 && sky.blockAt(x, z, y - COM - 0.6)) return true;
        for (const w of [-3.6, 0, 3.6]) if (sky.blockAt(x + rx * w, z + rz * w, y + 3.6)) return true;
        if (u < 0.86) for (const t of near) {   // (the flare at the end can drop in among trees)
          const h = trees.h[t]; if (y + 4.6 < h * 0.3 || y - COM > h + 0.5) continue;
          if ((trees.x[t] - x) ** 2 + (trees.z[t] - z) ** 2 < (2.4 + h * 0.17) ** 2) return true;
        }
      }
    }
    return false;
  }
  arcHits(S, E, apex) {
    const sky = this.H.sky;
    for (let i = 2; i < 60; i++) {
      const u = i / 60, x = S.x + (E.x - S.x) * u, z = S.z + (E.z - S.z) * u, y = S.y + (E.y - S.y) * u + 4 * apex * u * (1 - u);
      if (u > 0.96) break;
      if (sky.blockAt(x, z, y - COM)) return true;
    }
    return false;
  }
}

const CSS = `
#cannon-ui { position: fixed; inset: 0; pointer-events: none; z-index: 19; font-family: var(--ui); color: #f4ead8; }
#cannon-ui .cu-aim, #cannon-ui .cu-fly { position: absolute; left: 50%; transform: translate(-50%, 16px); opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; }
#cannon-ui.aim .cu-aim, #cannon-ui.fly .cu-fly { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
#cannon-ui .cu-aim { bottom: calc(18px + var(--sab)); width: min(560px, 94vw); padding: 14px 18px 12px; border-radius: 18px; background: rgba(12,22,40,.92); border: 1px solid rgba(201,163,92,.7); box-shadow: 0 14px 40px rgba(0,0,0,.45); }
#cannon-ui .cu-kick { font: 800 calc(11.5px * var(--s)) var(--ui); letter-spacing: .3em; text-transform: uppercase; color: #ff9a52; }
#cannon-ui .cu-where { font: 400 calc(21px * var(--s)) var(--font); margin: 4px 0 10px; min-height: 1.2em; }
#cannon-ui .cu-where .bad { color: #ff7a66; font-weight: 700; font-family: var(--ui); }
#cannon-ui .cu-row { display: flex; gap: 18px; align-items: center; }
#cannon-ui .cu-pw { flex: 1; display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 4px 12px; position: relative; }
#cannon-ui .cu-pw span, #cannon-ui .cu-ang span { font-size: calc(12.5px * var(--s)); font-weight: 700; opacity: .7; letter-spacing: .06em; text-transform: uppercase; }
#cannon-ui .cu-bar { height: 12px; border-radius: 999px; background: rgba(244,234,216,.12); overflow: hidden; }
#cannon-ui .cu-bar i { display: block; height: 100%; width: 50%; border-radius: 999px; background: linear-gradient(90deg, #ffcf5a, #ff6a10 70%, #ff3b2a); box-shadow: 0 0 10px rgba(255,120,40,.6); }
#cannon-ui .cu-range { position: absolute; left: 0; right: 0; top: -8px; bottom: -8px; width: 100%; opacity: 0; margin: 0; cursor: pointer; }
#cannon-ui .cu-ang b { font: 800 calc(20px * var(--s)) var(--ui); font-variant-numeric: tabular-nums; margin-left: 8px; }
#cannon-ui .cu-btns { display: flex; gap: 10px; margin-top: 12px; }
#cannon-ui button { border: 0; border-radius: 12px; font: 800 calc(15px * var(--s)) var(--ui); letter-spacing: .06em; color: #f4ead8; background: rgba(244,234,216,.1); border: 1px solid rgba(244,234,216,.25); padding: 0 16px; min-height: 48px; cursor: pointer; }
#cannon-ui .cu-fire { flex: 1; background: linear-gradient(180deg, #ff7a22, #e04e00); border-color: #ffb27a; font-size: calc(18px * var(--s)); letter-spacing: .14em; box-shadow: 0 6px 20px rgba(255,90,10,.45); }
#cannon-ui .cu-fire:active { transform: scale(.97); }
#cannon-ui .cu-keys { margin-top: 9px; font-size: calc(12.5px * var(--s)); opacity: .6; text-align: center; }
#cannon-ui kbd { font-size: .78em !important; }
#cannon-ui .cu-fly { bottom: calc(22px + var(--sab)); width: min(440px, 92vw); text-align: center; padding: 12px 18px 12px; border-radius: 16px; background: rgba(12,22,40,.8); border: 1px solid rgba(201,163,92,.6); box-shadow: 0 10px 30px rgba(0,0,0,.4); }
#cannon-ui .cu-dest { font: 400 calc(22px * var(--s)) var(--font); margin: 3px 0 9px; }
#cannon-ui .cu-prog { height: 5px; border-radius: 999px; background: rgba(244,234,216,.14); overflow: hidden; }
#cannon-ui .cu-prog i { display: block; height: 100%; width: 0; background: #ff7a2a; transition: width .1s linear; }
#cannon-ui .cu-fbtns { display: flex; gap: 8px; justify-content: center; margin-top: 10px; }
#cannon-ui .cu-fbtns button { min-height: 40px; font-size: calc(13.5px * var(--s)); }
#cannon-ui .cu-never { background: none !important; border-color: transparent !important; opacity: .6; font-weight: 600 !important; letter-spacing: 0 !important; }
#cannon-ui .cu-tip { font-size: calc(12.5px * var(--s)); opacity: .75; margin-top: 6px; }
#cannon-ui .cu-tip:empty { display: none; }
#cannon-ui .cu-tip b { color: #ffd28a; }
body.cannon-busy #travel, body.cannon-busy #ttravel, body.cannon-busy #tbtns, body.cannon-busy #tweb, body.cannon-busy #hud #prompt { opacity: 0 !important; pointer-events: none !important; transition: opacity .25s; }
@media (max-width: 700px) { #cannon-ui .cu-aim { padding: 12px 14px 10px; } #cannon-ui .cu-where { font-size: calc(18px * var(--s)); } }
`;
