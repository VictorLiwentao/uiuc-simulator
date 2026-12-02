// The student: a procedural character with distance-driven walk, sprint and jump; a bike as the second verb.
import * as THREE from 'three';
import { fogify } from './env.js';

export const LOOKS = {
  skin: ['#f1c9a5', '#e0ac85', '#c68b62', '#9a6643', '#6e4630', '#4a2f22'],
  hair: ['#1d1611', '#3b2618', '#6b4426', '#a8763f', '#d8b779', '#8c2f1c', '#e8e2d8'],
  top: ['#ff5f05', '#13294b', '#f4ead8', '#2f5d3a', '#7a1f2b', '#4a4f57', '#c9a35c'],
  bottom: ['#2c3a55', '#1c1c1f', '#6b5b45', '#4a4f57', '#a89b80'],
  style: ['hoodie', 'tee', 'blazer'],
  hairStyle: ['short', 'long', 'bun', 'cap'],
};
const DEFAULT_LOOK = { skin: 1, hair: 1, top: 0, bottom: 0, style: 0, hairStyle: 0, backpack: true };

function mat(hex, rough = 0.8, metal = 0) { return fogify(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: rough, metalness: metal })); }

export function loadLook() {
  try { return { ...DEFAULT_LOOK, ...JSON.parse(localStorage.getItem('uiuc.look') || '{}') }; } catch { return { ...DEFAULT_LOOK }; }
}
export function saveLook(l) { localStorage.setItem('uiuc.look', JSON.stringify(l)); }

export class Character {
  constructor(look = loadLook()) {
    this.root = new THREE.Group(); this.root.name = 'player';
    this.look = look;
    this.build();
  }
  build() {
    if (this.body) this.root.remove(this.body);
    const L = this.look;
    const skin = mat(LOOKS.skin[L.skin], 0.6), hair = mat(LOOKS.hair[L.hair], 0.7), top = mat(LOOKS.top[L.top], 0.85);
    const bottom = mat(LOOKS.bottom[L.bottom], 0.9), shoe = mat('#e9e6df', 0.7), sole = mat('#2a2a2a', 0.9);
    const B = this.body = new THREE.Group();
    const cap = (r, h, m) => { const g = new THREE.CapsuleGeometry(r, h, 4, 10); const me = new THREE.Mesh(g, m); me.castShadow = true; return me; };
    // hips + torso
    this.hips = new THREE.Group(); this.hips.position.y = 0.95; B.add(this.hips);
    const pelvis = cap(0.15, 0.08, bottom); pelvis.scale.set(1.15, 1, 0.8); this.hips.add(pelvis);
    this.chest = new THREE.Group(); this.chest.position.y = 0.08; this.hips.add(this.chest);
    const torso = cap(0.17, 0.36, top); torso.position.y = 0.26; torso.scale.set(1.12, 1, 0.72); this.chest.add(torso);
    if (LOOKS.style[L.style] === 'hoodie') { const hood = cap(0.13, 0.04, top); hood.position.set(0, 0.5, -0.1); hood.scale.set(1.3, 0.8, 0.8); this.chest.add(hood); }
    if (LOOKS.style[L.style] === 'blazer') { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.02), mat('#f4ead8', 0.8)); lap.position.set(0, 0.36, 0.12); this.chest.add(lap); }
    // neck + head
    const neck = cap(0.055, 0.06, skin); neck.position.y = 0.55; this.chest.add(neck);
    this.head = new THREE.Group(); this.head.position.y = 0.7; this.chest.add(this.head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), skin); skull.scale.set(0.95, 1.08, 1.0); skull.castShadow = true; this.head.add(skull);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 6), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.005, 0.115); this.head.add(nose);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat('#1a1410', 0.3)); eye.position.set(0.04 * s, 0.025, 0.1); this.head.add(eye); }
    const hs = LOOKS.hairStyle[L.hairStyle];
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.123, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    hairCap.position.y = 0.012; hairCap.rotation.x = -0.25; hairCap.castShadow = true; this.head.add(hairCap);
    if (hs === 'long') { const back = cap(0.1, 0.18, hair); back.position.set(0, -0.1, -0.06); back.scale.set(1.2, 1, 0.6); this.head.add(back); }
    if (hs === 'bun') { const bun = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), hair); bun.position.set(0, 0.1, -0.09); this.head.add(bun); }
    if (hs === 'cap') {
      const cm = mat('#13294b', 0.8);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cm); crown.position.y = 0.02; this.head.add(crown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 16, 1, false, -Math.PI / 2, Math.PI), cm); brim.position.set(0, 0.03, 0.08); brim.scale.z = 1.2; this.head.add(brim);
      const logo = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), mat('#ff5f05', 0.7)); logo.position.set(0, 0.07, 0.118); logo.rotation.x = -0.4; this.head.add(logo);
    }
    // arms
    this.arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(0.22 * s, 0.47, 0); this.chest.add(sh);
      const upper = cap(0.055, 0.22, top); upper.position.y = -0.14; sh.add(upper);
      const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
      const fore = cap(0.045, 0.2, LOOKS.style[L.style] === 'tee' ? skin : top); fore.position.y = -0.12; el.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin); hand.position.y = -0.27; el.add(hand);
      this.arms.push({ sh, el, s });
    }
    // legs
    this.legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(0.09 * s, -0.04, 0); this.hips.add(hip);
      const thigh = cap(0.075, 0.32, bottom); thigh.position.y = -0.22; hip.add(thigh);
      const knee = new THREE.Group(); knee.position.y = -0.45; hip.add(knee);
      const shin = cap(0.06, 0.3, bottom); shin.position.y = -0.2; knee.add(shin);
      const foot = new THREE.Group(); foot.position.y = -0.42; knee.add(foot);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), shoe); sh.position.set(0, -0.01, 0.05); sh.castShadow = true; foot.add(sh);
      const so = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.02, 0.25), sole); so.position.set(0, -0.045, 0.05); foot.add(so);
      this.legs.push({ hip, knee, foot, s });
    }
    if (L.backpack) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.16), mat(L.top === 1 ? '#ff5f05' : '#13294b', 0.85));
      bp.position.set(0, 0.28, -0.19); bp.castShadow = true; this.chest.add(bp);
    }
    this.root.add(B);
  }
  setLook(l) { this.look = l; this.build(); }
  // phase: step phase in radians (advanced by distance); speed01: 0 idle .. 1 walk .. 2 sprint
  pose(phase, speed01, t, air = 0, sit = 0) {
    const w = Math.min(speed01, 1), run = Math.max(0, speed01 - 1);
    const swing = (0.55 + 0.35 * run) * w;
    for (const g of this.legs) {
      const p = phase + (g.s > 0 ? Math.PI : 0);
      g.hip.rotation.x = -Math.sin(p) * swing - air * 0.5 - sit * 1.5;
      g.knee.rotation.x = Math.max(0, Math.cos(p + 0.6)) * (0.9 + 0.6 * run) * w + air * 0.9 + sit * 1.5;
      g.foot.rotation.x = -0.2 * w * Math.sin(p) ;
    }
    for (const a of this.arms) {
      const p = phase + (a.s > 0 ? 0 : Math.PI);
      a.sh.rotation.x = -Math.sin(p) * swing * 0.8 + air * -0.6;
      a.sh.rotation.z = a.s * (0.08 + 0.05 * run);
      a.el.rotation.x = -(0.25 + 0.9 * run) * w - 0.1;
    }
    const bob = Math.abs(Math.cos(phase)) * 0.035 * w * (1 + run);
    const breathe = Math.sin(t * 1.6) * 0.008 * (1 - w);
    this.hips.position.y = 0.95 + bob - 0.02 * w + breathe - sit * 0.5;
    this.chest.rotation.x = 0.08 * run + 0.03 * w;
    this.chest.rotation.y = Math.sin(phase) * 0.1 * w;
    this.head.rotation.x = -0.06 * run;
  }
}

// Raise the right arm and wave (t counts down from 2 s)
export function waveArm(char, t) {
  const a = char.arms.find(x => x.s > 0); if (!a) return;
  const up = Math.min(1, t * 4, (2 - t) * 6);
  a.sh.rotation.x = -2.7 * up; a.sh.rotation.z = (0.35 + Math.sin(t * 14) * 0.35) * up; a.el.rotation.x = -0.4 * up;
}

// Lean into turns like a real rider (tan(lean) = v * yawRate / g) and steer the front wheel. Also used for remote players.
export class Leaner {
  constructor() { this.a = 0; this.steer = 0; this.prev = null; this.rate = 0; }
  update(dt, facing, speed, riding, group, frontWheel) {
    if (this.prev === null) this.prev = facing;
    let d = facing - this.prev; d = Math.atan2(Math.sin(d), Math.cos(d)); this.prev = facing;
    const w = d / Math.max(dt, 1e-3);
    this.rate += (w - this.rate) * Math.min(1, dt * 10);
    const v = Math.max(0, speed);
    let target = Math.atan(v * this.rate / 9.81);
    target = riding ? Math.max(-0.6, Math.min(0.6, target)) : Math.max(-0.16, Math.min(0.16, target * 0.4));
    this.a += (target - this.a) * Math.min(1, dt * (riding ? 6 : 8));
    group.rotation.z = this.a;
    if (frontWheel) {
      const st = Math.max(-0.45, Math.min(0.45, Math.atan(1.04 * this.rate / Math.max(v, 1.5))));
      this.steer += (st - this.steer) * Math.min(1, dt * 8);
      frontWheel.rotation.y = -this.steer;
    }
  }
}

export function buildBike() {
  const g = new THREE.Group(); g.name = 'bike';
  const frameM = mat('#ff5f05', 0.4, 0.5), dark = mat('#1e1f22', 0.6, 0.2), tire = mat('#141414', 0.9), steel = mat('#b8bcc0', 0.3, 0.9);
  const wheels = [];
  for (const z of [-0.52, 0.52]) {
    const w = new THREE.Group(); w.position.set(0, 0.34, z); g.add(w);
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), tire); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62), steel); sp.rotation.x = i / 6 * Math.PI; w.add(sp); }
    wheels.push(w);
  }
  const tube = (a, b, r = 0.02, m = frameM) => {
    const d = new THREE.Vector3().subVectors(b, a); const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m);
    me.position.copy(a).addScaledVector(d, 0.5); me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); me.castShadow = true; g.add(me); return me;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bb = V(0, 0.36, -0.05), seat = V(0, 0.82, -0.2), head = V(0, 0.86, 0.38);
  tube(bb, seat); tube(bb, head); tube(seat, head); tube(bb, V(0, 0.34, -0.52)); tube(seat, V(0, 0.34, -0.52));
  tube(head, V(0, 0.34, 0.52), 0.016, steel);
  tube(V(-0.25, 0.98, 0.34), V(0.25, 0.98, 0.34), 0.014, dark); tube(head, V(0, 0.98, 0.34), 0.016, steel);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.24), dark); saddle.position.set(0, 0.86, -0.22); g.add(saddle);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.24), mat('#2a2a2c', 0.7, 0.3)); basket.position.set(0, 0.95, 0.56); g.add(basket);
  wheels[1].rotation.order = 'YXZ';  // front wheel: steer (y) then roll (x)
  g.userData.wheels = wheels;
  return g;
}

export class Player {
  constructor(scene, collision) {
    this.char = new Character();
    this.obj = new THREE.Group(); scene.add(this.obj);
    this.leanG = new THREE.Group(); this.obj.add(this.leanG); this.leanG.add(this.char.root);
    this.bike = buildBike(); this.bike.visible = false; this.leanG.add(this.bike);
    this.leaner = new Leaner(); this.onBell = null;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.facing = 0;
    this.phase = 0; this.vy = 0; this.onGround = true; this.collision = collision;
    this.riding = false; this.speed = 0; this.t = 0; this.stun = 0; this.sitting = false;
    this.radius = 0.35; this.boost = 1;
  }
  setBike(on) {
    this.riding = on; this.bike.visible = on; this.sitting = false;
  }
  update(dt, input, camYaw, extForce) {
    this.t += dt;
    const [ax, ay] = this.stun > 0 ? [0, 0] : input.axis();
    const sprint = input.isSprint();
    const walk = 3.0 * this.boost, run = 7.0 * this.boost, ride = 11 * this.boost;
    let target = this.riding ? ride * (sprint ? 1.35 : 1) : sprint ? run : walk;
    const mag = Math.hypot(ax, ay);
    if (mag > 0.02) this.sitting = false;
    // camera-relative direction
    const fx = Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = Math.sin(camYaw);
    let dx = fx * ay + rx * ax, dz = fz * ay + rz * ax;
    const want = mag > 0.02 ? target * Math.min(1, mag) : 0;
    if (mag > 0.02) { const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
    // accelerate
    const acc = this.riding ? 6 : 14;
    this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), acc * dt);
    if (mag > 0.02) {
      const targetFacing = Math.atan2(dx, -dz);
      let d = targetFacing - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * (this.riding ? 4 : 10));
    }
    const mvx = Math.sin(this.facing) * this.speed, mvz = -Math.cos(this.facing) * this.speed;
    let nx = this.pos.x + (mvx + (extForce ? extForce.x : 0)) * dt;
    let nz = this.pos.z + (mvz + (extForce ? extForce.z : 0)) * dt;
    // jump / gravity
    if (input.wasPressed('Space') && this.onGround && !this.riding) { this.vy = 4.6; this.onGround = false; }
    if (input.wasPressed('Space') && this.riding && this.onBell) this.onBell();
    this.vy -= 12 * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; this.onGround = true; }
    const [cx, cz] = this.collision.resolve(nx, nz, this.riding ? 0.5 : this.radius, this.pos.y);
    const moved = Math.hypot(cx - this.pos.x, cz - this.pos.z);
    this.pos.x = cx; this.pos.z = cz;
    if (this.stun > 0) this.stun -= dt;
    // distance-driven step phase: stride ~1.4 m walking, ~2.2 m running
    const stride = this.speed > 3.5 ? 2.3 : 1.45;
    this.phase += moved / stride * Math.PI * 2 * (this.riding ? 0 : 1);
    this.obj.position.copy(this.pos);
    this.obj.rotation.y = Math.PI - this.facing; // model is built facing +z; facing 0 means travelling -z
    this.leaner.update(dt, this.facing, this.speed, this.riding, this.leanG, this.riding ? this.bike.userData.wheels[1] : null);
    const s01 = this.riding ? 0 : Math.min(2, this.speed / walk > 1 ? 1 + (this.speed - walk) / (run - walk) : this.speed / walk);
    if (this.riding) {
      this.ridePhase = (this.ridePhase || 0) + moved / 0.34;
      for (const w of this.bike.userData.wheels) w.rotation.x = this.ridePhase;
      // stand on the pedals when sprinting
      this.char.root.rotation.x = this.speed > 11.5 ? 0.12 : 0;
      this.char.root.position.set(0, -0.12, -0.12);
      this.char.pose(this.ridePhase * 0.5, 0, this.t, 0, 0.62);
      // pedal: legs rotate
      this.char.legs.forEach((g, i) => { const p = this.ridePhase * 0.5 + i * Math.PI; g.hip.rotation.x = -1.1 + Math.sin(p) * 0.45; g.knee.rotation.x = 1.3 + Math.cos(p) * 0.4; });
      this.char.arms.forEach(a => { a.sh.rotation.x = -1.0; a.el.rotation.x = -0.3; });
      this.char.chest.rotation.x = 0.3;
      this.obj.rotation.z = 0;
    } else {
      this.char.root.position.set(0, 0, 0); this.char.root.rotation.x = 0;
      this.char.pose(this.phase, s01, this.t, this.onGround ? 0 : 1, this.sitting ? 1 : 0);
      if (this.waveT > 0) { this.waveT -= dt; waveArm(this.char, Math.max(0, this.waveT)); }
    }
    return moved / Math.max(dt, 1e-4);
  }
}
