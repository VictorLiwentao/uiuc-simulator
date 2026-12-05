// The human cannon. Two ways to ride it:
//   · Campus cannons stand on the Quad side of the Illini Union and a few other spots. Climb in (E), aim it yourself
//     (mouse or drag to turn and raise the barrel, W / S or the slider for power), and a dotted arc shows exactly where
//     you'll come down: on a lawn, a roof, or splat against a wall. Space or Fire lights the fuse.
//   · Fast travel: picking a place on the map or in Travel brings up a cannon right where you stand. You hop in, it
//     swings round to face the place, the fuse burns, and BOOM: you fly there across the sky and land on your face
//     (or in a three-point landing in the Illini Suit). Space skips the ride; the Illini Suit can break out of the arc and
//     swing (hold Shift or the right mouse button).
// The cannon is our own design: an Illini orange barrel with navy bands and a "CAMPUS EXPRESS" band, a gold muzzle,
// a wooden carriage on spoked wheels, on a navy turntable.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { isTouch } from '../config.js';
import { COM, BALL_G } from './air.js';
import { treesNear } from './web.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };   // overshoot
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const V0 = (p) => 24 + p * 76;   // muzzle speed for power 0..1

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
  // ---------------------------------------------------------------- the dotted arc and landing marker
  buildPreview() {
    const g = this.g, N = this.NDOT = 90;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }), N);
    this.dots.count = 0; this.dots.frustumCulled = false; this.dots.renderOrder = 6; this.dots.visible = false; g.scene.add(this.dots);
    for (let i = 0; i < N; i++) this.dots.setColorAt(i, new THREE.Color('#ffffff'));
    const mk = this.marker = new THREE.Group(); mk.visible = false; g.scene.add(mk);
    const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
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
          if (p.y - COM >= b.h - 1.2 && v.y < 0) hit = { p: p.clone().setY(b.h), n: new THREE.Vector3(0, 1, 0), kind: 'roof', b };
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
    H.audio.hop();
    this.g.input.showTouch(false);
    this.show('aim');
    this.ui.querySelector('.cu-range').value = Math.round(this.power * 100);
    if (document.pointerLockElement == null && !isTouch) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
  }
  climbOut() {
    const s = this.st; if (!s || s.kind !== 'aim') return;
    const H = this.H, c = s.c;
    H.air.com.set(c.x + Math.sin(this.aimYaw + Math.PI) * 2.2, COM, c.z - Math.cos(this.aimYaw + Math.PI) * 2.2);
    H.air.vel.set(0, 0, 0); H.air.facing = this.aimYaw; this.g.player.obj.visible = true;
    H.air.toGround(); H.audio.hop();
    this.end();
  }
  end() {
    this.st = null; this.hidePreview(); this.show(''); this.H.air.cam.override = null;
    if (this.g.input.touchRoot) this.g.input.showTouch(true);
  }
  muzzle(c, out) { c.o.updateMatrixWorld(true); return out.copy(c.o.userData.muzzle).applyMatrix4(c.o.userData.recoil.matrixWorld); }
  dir(out) { const ce = Math.cos(this.aimElev); return out.set(Math.sin(this.aimYaw) * ce, Math.sin(this.aimElev), Math.cos(this.aimYaw) * ce); }
  fire() {
    const s = this.st; if (!s || s.phase !== 'aim') return;
    s.phase = 'fuse'; s.t = 0; this.H.audio.fuse(0.55); this.hidePreview();
  }
  boom(c, launch) {
    const H = this.H, U = c.o.userData, m = this.muzzle(c, new THREE.Vector3()), d = this.dir(new THREE.Vector3());
    H.audio.boom(1);
    for (let i = 0; i < 26; i++) H.fx.puff('smoke', m.x + d.x * 0.6, m.y + d.y * 0.6, m.z + d.z * 0.6, { vx: d.x * (6 + Math.random() * 12), vy: d.y * (6 + Math.random() * 12) + 1, vz: d.z * (6 + Math.random() * 12), speed: 2.5, size: 1.4 + Math.random(), life: 2.6 });
    for (let i = 0; i < 6; i++) H.fx.puff('flash', m.x + d.x * (0.4 + i * 0.35), m.y + d.y * (0.4 + i * 0.35), m.z + d.z * (0.4 + i * 0.35), { size: 3.5 - i * 0.4 });
    H.fx.burst('spark', m.x, m.y, m.z, 30, { vx: d.x * 14, vy: d.y * 14, vz: d.z * 14, speed: 7 });
    H.fx.ring(c.x, 0.3, c.z, 7, 0.5, '#fff1d6');
    H.fx.burst('dust', c.x, 0.2, c.z, 16, { speed: 5, up: 0.1 });
    U.recoilT = 0;
    H.air.cam.shake = 0.7;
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
    const port = this.port || (this.port = (() => { const o = buildCannon(); o.visible = false; g.scene.add(o); return { o, x: 0, z: 0, port: true }; })());
    let cx = P.pos.x + Math.sin(P.facing) * 2.1, cz = P.pos.z - Math.cos(P.facing) * 2.1;
    if (g.collision.inside(cx, cz, 0.5) || H.sky.blockAt(cx, cz, 1)) { cx = P.pos.x; cz = P.pos.z; }
    port.x = cx; port.z = cz; port.o.position.set(cx, 0, cz); port.o.visible = true; port.o.scale.set(1, 0.01, 1);
    const U = port.o.userData; U.turn.rotation.y = Math.atan2(P.pos.x - cx, P.pos.z - cz) + Math.PI; U.pitch.rotation.x = -0.15;
    this.aimYaw = U.turn.rotation.y; this.aimElev = 0.15;
    H.air.take(); H.air.setMode('puppet');
    this.st = { kind: 'travel', c: port, phase: 'rise', t: 0, spawn, then, hd, d, from: P.pos.clone(), name: spawn.name || this.placeName(spawn.x, spawn.z) || 'somewhere on campus' };
    H.audio.pop(); H.fx.dust(cx, 0, cz, 0.7);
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
      if (s.c.port) s.c.o.visible = false;
      this.arrive(s);
      setTimeout(() => { f.style.opacity = 0; }, 120);
    }, 360);
  }
  arrive(s) {
    const g = this.g; g.hud.curPlace = null; g.hud.placeTimer = 0;
    this.end();
    if (s.c.port) { s.sinkT = 0; this.sinking = s.c; this.sinkT = 0; }
    s.then && s.then();
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const g = this.g, H = this.H, I = g.input, s = this.st, t = H.air.t;
    // the cannons' idle life: barrels drift a little, recoil springs back
    for (const c of [...this.list, this.port].filter(Boolean)) {
      const U = c.o.userData;
      if (U.recoilT !== undefined) { U.recoilT += dt; const u = U.recoilT; U.recoil.position.z = -0.45 * Math.exp(-u * 6) * Math.cos(u * 4) * (u < 1.5 ? 1 : 0); if (u > 1.5) { delete U.recoilT; U.recoil.position.z = 0; } }
      if (!s || s.c !== c) { if (!c.port) { U.turn.rotation.y += wrap(c.rest + Math.sin(t * 0.21 + c.x) * 0.25 - U.turn.rotation.y) * Math.min(1, dt * 0.8); U.pitch.rotation.x += (-0.6 - Math.sin(t * 0.33 + c.z) * 0.08 - U.pitch.rotation.x) * Math.min(1, dt); } }
    }
    if (this.sinking) {   // the fast-travel cannon goes back underground
      this.sinkT += dt; const c = this.sinking;
      if (this.sinkT > 1.6) { const u = clamp((this.sinkT - 1.6) / 0.6, 0, 1); c.o.scale.y = Math.max(0.01, 1 - ease(u)); if (u >= 1) { c.o.visible = false; this.sinking = null; } }
    }
    if (!s) return;
    if (s.kind === 'aim') this.updAim(dt, s, I);
    else this.updTravel(dt, s, I);
  }
  // the camera behind the cannon, looking along the barrel at the landing spot
  aimCam(dt, c, hit) {
    const yaw = this.aimYaw, bx = -Math.sin(yaw), bz = -Math.cos(yaw);
    const pos = _a.set(c.x + bx * 7.6 + Math.cos(yaw) * 1.4, 4.6 + this.aimElev * 2.2, c.z + bz * 7.6 - Math.sin(yaw) * 1.4);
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
    if (s.phase === 'hop') {   // a little hop up into the muzzle
      const u = clamp(s.t / 0.7, 0, 1), m = this.muzzle(c, _a);
      const p = _b.copy(s.from).lerp(m, ease(u)); p.y += Math.sin(Math.PI * u) * 2.2 - COM * u * 0.3;
      P.obj.position.copy(p); P.obj.rotation.set(-Math.PI / 2 * u, this.aimYaw, 0); P.obj.scale.setScalar(1 - 0.3 * u);
      H.air.com.copy(p).y += COM;
      this.aimCam(dt, c, null);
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
      const where = this.ui.querySelector('.cu-where');
      if (sim.hit) {
        const d = Math.round(Math.hypot(sim.hit.p.x - c.x, sim.hit.p.z - c.z)), nm = sim.hit.b && sim.hit.b.name ? sim.hit.b.name : this.placeName(sim.hit.p.x, sim.hit.p.z);
        const txt = sim.hit.kind === 'wall' ? `<span class="bad">Splat!</span> Into ${nm ? 'the wall of ' + nm : 'a wall'} · ${d} m` : sim.hit.kind === 'roof' ? `On the roof of ${nm || 'a building'} · ${d} m` : `${nm ? 'Near ' + nm : 'On campus'} · ${d} m`;
        if (where._t !== txt) { where._t = txt; where.innerHTML = txt; }
      }
      this.aimCam(dt, c, sim.hit);
      if (I.wasPressed('Space') || H.mouse.lPress) this.fire();
      return;
    }
    if (s.phase === 'fuse') {
      this.fuseFx(c, dt);
      U.recoil.position.x = (Math.random() - 0.5) * 0.03 * s.t;
      this.aimCam(dt, c, null);
      if (s.t >= 0.55) {
        U.recoil.position.x = 0;
        this.boom(c, (m, d) => { H.air.launchBall(m, d.multiplyScalar(V0(this.power))); });
        c.elev = this.aimElev; c.rest = this.aimYaw;
        this.g.rig.yaw = this.aimYaw + Math.PI; this.g.rig.pitch = 0.12;
        this.end();
      }
    }
  }
  fuseFx(c, dt) {
    const U = c.o.userData; c.o.updateMatrixWorld(true);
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
    if (s.phase === 'rise') {
      const u = clamp(s.t / 0.45, 0, 1); c.o.scale.y = Math.max(0.01, back(u));
      P.obj.rotation.set(0, Math.PI - Math.atan2(c.x - P.pos.x, -(c.z - P.pos.z)), 0);
      view(4);
      if (u >= 1) { c.o.scale.y = 1; s.phase = 'hop'; s.t = 0; H.audio.clank(); H.audio.hop(); }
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
    // where the arc goes: apex high enough to clear the campus on the way
    if (!s.plan) {
      // the arc ends short of the spot, high enough to glide the rest of the way in on the paraglider
      const E = new THREE.Vector3(s.spawn.x, COM, s.spawn.z), d = s.d;
      const m = this.muzzle(c, new THREE.Vector3());
      const ux = (E.x - m.x) / d, uz = (E.z - m.z) / d;
      // spots sit beside buildings, so if the straight-in approach is blocked, come in from a more open side (or a
      // shorter, higher glide)
      let Lg = d < 70 ? 0 : clamp(d * 0.35, 30, 120), O = null;
      if (Lg) {
        const a0 = Math.atan2(ux, uz);
        search: for (const lf of [1, 0.7, 0.45, 0.3]) for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, Math.PI]) for (let k = 0; k < 5; k++) {
          const L = Lg * lf, a = a0 + off, P = new THREE.Vector3(E.x - Math.sin(a) * L, E.y + Math.max(10, L * 0.24) + k * 8, E.z - Math.cos(a) * L);
          if (!this.glideHits(P, E)) { O = P; Lg = L; break search; }
        }
        if (!O) Lg = 0;
      }
      const A = O || E, da = Math.hypot(A.x - m.x, A.z - m.z);
      let apex = clamp(22 + da * 0.2, 28, 300); const T = clamp(2.5 + da / 480, 2.7, 6.4);
      for (let k = 0; k < 6; k++) { if (!this.arcHits(m, A, apex)) break; apex *= 1.3; }
      const Tg = Lg ? Math.max(3, Lg / 17, (O.y - E.y) / 7) : 0;   // (a high, short glide spirals down slower)
      // aim the barrel along the start of the arc
      s.plan = { E, A, apex, T, Tg, glide: Lg ? { E, T: Tg } : null, elev: Math.atan2(4 * apex + (A.y - m.y), da) };
    }
    if (s.phase === 'turn') {
      const u = clamp(s.t / 0.75, 0, 1), e = ease(u);
      const yaw = s.y0 + wrap(s.hd - s.y0) * e, el = s.e0 + (Math.min(1.35, s.plan.elev) - s.e0) * e;
      if (Math.floor(e * 9) !== s.tick) { s.tick = Math.floor(e * 9); H.audio.click(); }
      U.turn.rotation.y = yaw; U.pitch.rotation.x = -el; this.aimYaw = yaw; this.aimElev = el;
      view(5); prog.style.width = '0%';
      if (u >= 1) { s.phase = 'fuse'; s.t = 0; H.audio.fuse(0.5); }
      return;
    }
    if (s.phase === 'fuse') {
      this.fuseFx(c, dt); U.recoil.position.x = (Math.random() - 0.5) * 0.04 * s.t; view(6);
      if (s.t >= 0.5) {
        U.recoil.position.x = 0;
        this.boom(c, (m) => {
          s.S = m.clone(); s.phase = 'fly'; s.t = 0;
          H.air.launchGuided(s.S, s.plan.A, s.plan.apex, s.plan.T, (broke) => {
            if (broke) { this.arrive(s); return; }
            this.arrive(s); g.rig.yaw = g.player.facing; g.rig.pitch = 0.15;
            H.audio.cheer();
          }, s.plan.glide);
        });
      }
      return;
    }
    if (s.phase === 'fly') {
      const mode = H.air.mode, gl = mode === 'paraG';
      if (mode !== 'guided' && !gl) return;   // landed (the land callback ends this)
      const Tt = s.plan.T + s.plan.Tg, tt = gl ? s.plan.T + H.air.mt : H.air.mt;
      const u = clamp(tt / Tt, 0, 1); prog.style.width = Math.round(u * 100) + '%';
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
#cannon-ui .cu-aim { bottom: calc(18px + var(--sab)); width: min(560px, 94vw); padding: 14px 18px 12px; border-radius: 18px; background: rgba(12,22,40,.86); border: 1px solid rgba(201,163,92,.7); box-shadow: 0 14px 40px rgba(0,0,0,.45); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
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
