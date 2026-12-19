// Everything off the ground: the Illini Suit's swinging and the cannon's flights. While a mode here is running it owns
// the player (position, pose, the camera's feel); on solid ground it hands back to the normal walking code.
//
// Modes
//   air     free flight: gravity, steering in the air, dive (C), web zip (Space), point launch (left click)
//   swing   hanging from a web line: a pendulum on an inelastic rope that reels in so the bottom of the arc clears the
//           ground, pumped along the swing so speed builds, steered sideways by the stick. Let go at the right moment
//           (past the bottom, rising) for a boost; the perfect window adds a flip
//   zip     point launch: pulled along two lines to a roof edge; press Space as you arrive to launch up and over
//   wall    on a wall: crawl in any direction, run up it with the speed you hit it with, vault over the top, jump off
//   roof    running on a roof (the walking code only knows the ground)
//   land    a landing: a soft crouch, a roll that keeps your speed, the three-point superhero landing, or (out of a
//           cannon, without the suit) a faceplant with stars
//   ball    a free-aimed cannon shot: real ballistics the aim preview matches; hit a wall and you splat on it
//   guided  cannon fast travel: a scripted arc to the place you picked
//   paraG   ...whose last stretch is a paraglider ride down to the spot
//   para    the paraglider, opened yourself (Space) in a free-aimed cannon shot: steer it, drop out with Space again
//   glide   the Illini Suit's wing panels: holding Swing with nothing in reach glides instead of falling; still looking
//           for something to swing from the whole time
//   splat   stuck to a wall like a pancake, then the slow slide down
//   hidden  inside a cannon
// H.onMove(kind, arg), when something sets it (the Sky Streak, src/skystreak.js), hears the moves that count, as they
// happen: swing (a web caught), zip, pull (a point launch), launch, release, perfect, flip (arg: the flip), wall, kick,
// vault. It only listens: nothing here depends on it.
import * as THREE from 'three';
import { resetBoardPose } from '../player.js';
import { Poser } from './pose.js';
import { WebLine, findAnchor } from './web.js';
import { Wings, Canopy } from './glider.js';
import { bus } from '../bus.js';

export const COM = 1.0;          // body centre above the feet
export const BALL_G = 25;        // cannon shots fall at this (the aim preview uses the same)
const GRAV = 24, MAXV = 54;
const UP = new THREE.Vector3(0, 1, 0), PIV = new THREE.Vector3(0, COM, 0), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _h = new THREE.Vector3(), _r = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
// fast travel's paths. The arc: S to E in T seconds, a parabola apex metres above the straight line at its middle
export function arcAt(G, u, p, v) {
  const S = G.S, E = G.E;
  p.set(S.x + (E.x - S.x) * u, S.y + (E.y - S.y) * u + 4 * G.apex * u * (1 - u), S.z + (E.z - S.z) * u);
  if (v) v.set((E.x - S.x) / G.T, ((E.y - S.y) + 4 * G.apex * (1 - 2 * u)) / G.T, (E.z - S.z) / G.T);
  return p;
}
// the glide down: O to E, sinking fast at first and flaring at the end, with a lazy S-turn (amp metres) to one side.
// (G.k > 1: holds its height longer before the flare, to clear something on the way in)
export function glideAt(G, u, p) {
  const O = G.O, E = G.E, lat = Math.sin(Math.PI * u) * G.amp * G.side * Math.sin(Math.PI * u * 2 + 0.3);
  return p.set(O.x + (E.x - O.x) * u + G.rx * lat, E.y + (O.y - E.y) * Math.pow(1 - Math.pow(u, G.k || 1), 1.55), O.z + (E.z - O.z) * u + G.rz * lat);
}

export class Air {
  constructor(H) {
    this.H = H; this.g = H.g; this.P = H.g.player;
    this.mode = null; this.mt = 0; this.t = 0;
    this.com = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.q = new THREE.Quaternion(); this.qT = new THREE.Quaternion(); this.extra = new THREE.Quaternion();
    this.flip = null; this.tumble = { axis: new THREE.Vector3(1, 0, 0), a: 0, w: 0 };
    this.anchor = new THREE.Vector3(); this.anchorKind = ''; this.L = 0; this.arm = 0; this.side = 1;
    this.wallN = new THREE.Vector3(); this.wallTop = 0; this.runUp = 0; this.ph = 0; this.stepPh = 0;
    this.zipA = new THREE.Vector3(); this.zipB = new THREE.Vector3(); this.zipRoof = false; this.zipCd = 0; this.missCd = 0; this.jumpBuf = 0;
    this.diving = false; this.drop = 0; this.dropT = 0; this.facing = 0; this.speedG = 0;
    this.poser = new Poser();
    this.lines = [new WebLine(H.g.scene), new WebLine(H.g.scene)];
    this.landing = null; this.onLand = null; this.guide = null;
    this.cam = { dist: 0, fov: 0, pitch: 0, shake: 0, follow: 1, override: null };
    this.punch = 0; this.trailT = 0; this.wheeT = 0;
    this.wings = new Wings(H.g.scene); this.canopy = new Canopy(H.g.scene); this.turnRate = 0; this.chute = false; this.pg = null;
  }
  get boosted() { return this.H.suit.on && !!this.H.suit.boosted; }
  get maxV() { return this.boosted ? 66 : MAXV; }
  get active() { return !!this.mode; }
  get sky() { return this.H.sky; }
  // ------------------------------------------------------------------ taking over / handing back
  take() {
    const P = this.P;
    if (this.mode) return;
    if (P.boarding) P.dismount(true); if (P.riding) P.setBike(false);
    P.sitting = false;
    this.com.set(P.pos.x, P.pos.y + COM, P.pos.z);
    this.vel.set(Math.sin(P.facing) * P.speed, P.vy > 0 ? P.vy : 0, -Math.cos(P.facing) * P.speed);
    this.facing = P.facing;
    resetBoardPose(P.char); this.poser.bind(P.char); this.poser.sync();
    P.obj.rotation.set(0, 0, 0); P.leanG.rotation.set(0, 0, 0);
    this.orient(UP, _a.set(Math.sin(P.facing), 0, -Math.cos(P.facing)), this.q); this.qT.copy(this.q); this.extra.identity();
    this.drop = this.dropT = 0; this.flip = null; this.tumble.w = 0;
  }
  setMode(m) {
    if (this.mode === m) return;
    if (this.mode === 'glide') this.wings.close();
    if (this.mode === 'para' || this.mode === 'paraG') this.canopy.close();
    this.mode = m; this.mt = 0;
    bus.emit('air', { mode: m || null });
  }
  toGround() {
    const P = this.P;
    for (const l of this.lines) l.release();
    const sp = Math.hypot(this.vel.x, this.vel.z);
    P.pos.set(this.com.x, 0, this.com.z); P.vy = 0; P.onGround = true;
    P.speed = Math.min(sp, this.H.suit.on ? 11 : 7);
    if (sp > 0.3) P.facing = Math.atan2(this.vel.x, -this.vel.z); else P.facing = this.facing;
    P.obj.rotation.set(0, Math.PI - P.facing, 0); P.obj.visible = true;
    P.leanG.quaternion.identity(); P.leanG.position.set(0, 0, 0);
    resetBoardPose(P.char); P.char.hips.position.y = 0.95;
    P.obj.position.copy(P.pos);
    this.wings.close(); this.canopy.close(); this.chute = false; this.pg = null;
    this.mode = null; this.flip = null; this.landing = null; this.diving = false;
    this.cam.dist = this.cam.fov = this.cam.pitch = 0; this.cam.follow = 1;
    const f = this.onLand; this.onLand = null; if (f) f();
  }
  // model +Y along up, +Z along fwd
  orient(up, fwd, out) {
    _y.copy(up).normalize(); _z.copy(fwd).addScaledVector(_y, -fwd.dot(_y));
    if (_z.lengthSq() < 1e-6) _z.set(Math.sin(this.facing), 0, -Math.cos(this.facing)).addScaledVector(_y, -_y.y * 0);
    _z.normalize(); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_m);
  }
  heading(out) {
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp > 0.8) { this.facing = Math.atan2(this.vel.x, -this.vel.z); }
    return out.set(Math.sin(this.facing), 0, -Math.cos(this.facing));
  }
  // the roof (or the ground, 0) under a point; the drawn roof shape refines a block's flat top where it can
  floorAt(x, z, feet) {
    const [h, b] = this.sky.floor(x, z, feet, 0.7);
    if (b && !b.hf) { const P = this.P; const s = P.surfaceAt ? P.surfaceAt(x, z) : null; if (s !== null && s > h - 0.3 && s < h + 6 && s <= feet + 0.7) return [s, b]; }
    return [h, b];
  }
  // ------------------------------------------------------------------ entry points
  jump(vy) { this.take(); this.vel.y = vy; this.setMode('air'); this.H.audio.launch(); }
  swingFromGround(ctl) { this.take(); this.vel.y = 8.5; this.setMode('air'); if (!this.attach(ctl)) this.H.audio.launch(); }
  wallRun(n, top, speed) { this.take(); this.enterWall(n, top, speed); }
  hide(at) { this.take(); this.com.copy(at); this.vel.set(0, 0, 0); this.setMode('hidden'); this.P.obj.visible = false; for (const l of this.lines) l.off(); }
  launchBall(from, v) {
    this.take(); this.com.copy(from); this.vel.copy(v); this.setMode('ball'); this.P.obj.visible = true;
    this.tumble.axis.set(Math.random() - 0.5, Math.random() * 0.3, Math.random() - 0.5).normalize(); this.tumble.w = 4 + Math.random() * 3; this.tumble.a = 0;
    this.poser.starfish(0); this.poser.snap(); this.wheeT = 0.25; this.chute = true;
  }
  launchGuided(S, E, apex, T, onLand, glide = null) {
    this.take(); this.com.copy(S); this.guide = { S: S.clone(), E: E.clone(), apex, T, glide }; this.setMode('guided'); this.P.obj.visible = true;
    this.tumble.axis.set(1, 0, 0); this.tumble.w = 2.2; this.tumble.a = 0; this.onLand = onLand || null;
    this.poser.starfish(0); this.poser.snap(); this.wheeT = 0.2;
  }
  // ------------------------------------------------------------------ web actions
  attach(ctl, loud = true) {
    const H = this.H, fl = this.floorAt(this.com.x, this.com.z, this.com.y - COM)[0];
    const a = findAnchor(this.sky, this.g.trees, this.com, this.vel, ctl.camFwd, this.side, fl, this.boosted);
    const arm = (s) => this.P.char.arms.findIndex(x => (s > 0 ? x.s < 0 : x.s > 0));   // the arm on that side (s +1: right)
    if (!a) {
      if (!loud) { this.missCd = 0.3; return false; }   // a held button retrying: quietly
      if (this.missCd <= 0) {
        this.missCd = 0.45; const i = Math.max(0, arm(this.side));
        _a.copy(ctl.camFwd); _a.y = Math.max(_a.y, 0.55); _a.normalize();
        this.lines[0].fizzle(this.poser.hand(i, _b), _a, 26); H.audio.miss(); H.ui.hint('noanchor');
      }
      return false;
    }
    this.anchor.copy(a.p).addScaledVector(a.n, 0.05); this.anchorKind = a.kind;
    this.side = -a.side; this.arm = Math.max(0, arm(a.side));
    this.L = this.com.distanceTo(this.anchor);
    this.lines[0].shoot(this.poser.hand(this.arm, _b), this.anchor, 280);
    this.setMode('swing'); this.stuck = false; this.below = this.com.y < this.anchor.y - 1.5;
    H.audio.thwip(); H.ui.learn('swing'); this.tell('swing');
    return true;
  }
  webZip(ctl) {
    const H = this.H; this.zipCd = 0.6;
    const d = _a.copy(ctl.camFwd); d.y = clamp(d.y + 0.12, 0.08, 0.6); d.normalize();
    const sp = this.vel.length();
    _b.copy(d).multiplyScalar(this.boosted ? Math.max(26, sp + 9) : Math.max(19, sp + 5));
    this.vel.lerp(_b, 0.85); this.vel.y = Math.max(this.vel.y, 5.5);
    const i = this.P.char.arms.findIndex(x => x.s < 0), hand = this.poser.hand(Math.max(0, i), _c);
    const hit = this.sky.ray(this.com, d, 34);
    const L1 = this.lines[1];
    if (hit) { L1.shoot(hand, hit.p, 320); H.fx.splat(hit.p, hit.n); } else L1.fizzle(hand, d, 24);
    this.zipVis = 0.22; H.audio.zip(); H.ui.learn('zip'); this.tell('zip');
    if (this.mode !== 'air') this.setMode('air');
  }
  pointLaunch(tg) {
    const H = this.H;
    this.zipA.copy(tg.edge); this.zipB.copy(tg.p); this.zipRoof = true;
    const hands = this.P.char.arms.map((_, i) => this.poser.hand(i, new THREE.Vector3()));
    this.lines[0].shoot(hands[0], this.zipA, 300); this.lines[1].shoot(hands[1] || hands[0], this.zipA, 300);
    H.fx.splat(tg.edge, tg.n.y > 0.5 ? UP : tg.n);
    this.setMode('zip'); H.audio.zip(); H.ui.learn('launch'); this.tell('pull');
  }
  release(ctl) {
    const H = this.H; this.lines[0].release();
    const r = _r.subVectors(this.com, this.anchor), v = this.vel;
    const hs = Math.hypot(v.x, v.z), climb = Math.atan2(v.y, hs);
    const good = v.y > 0.5 && r.x * v.x + r.z * v.z > 0 && this.mt > 0.25;
    const perfect = good && climb > 0.22 && climb < 1.1 && v.length() > 11;
    // the regular suit keeps a chain low and quick among the buildings; Boosted throws you high and far
    const B = this.boosted;
    if (good) {
      v.multiplyScalar(perfect ? (B ? 1.24 : 1.11) : (B ? 1.1 : 1.05)); v.y += perfect ? (B ? 7.5 : 2.6) : (B ? 3 : 1);
      if (!B) { const hz = Math.hypot(v.x, v.z); if (hz > 1) { const k = (perfect ? 2.6 : 1.4) / hz; v.x += v.x * k; v.z += v.z * k; } }   // the boost goes forward
    }
    if (v.length() > this.maxV) v.setLength(this.maxV);
    this.setMode('air');
    H.audio.release(perfect);
    if (good) this.tell(perfect ? 'perfect' : 'release');
    if (perfect) { this.startFlip(); this.punch = 7; H.ui.perfect(); }
    else if (good) this.punch = 3;
    void ctl;
  }
  startFlip() {
    const r = Math.random();
    this.flip = { t: 0, dur: 0.6, axis: r < 0.55 ? XA : r < 0.8 ? ZA : YA, dir: r < 0.55 ? 1 : Math.random() < 0.5 ? 1 : -1, turns: r >= 0.8 ? 2 : 1 };
    this.H.audio.flip();
  }
  enterWall(n, top, speed) {
    for (const l of this.lines) l.release();
    this.wallN.set(n[0] ?? n.x, 0, n[1] ?? n.z).normalize(); this.wallTop = top;
    this.runUp = clamp(speed * 0.85, 0, 17); this.vel.set(0, 0, 0);
    this.setMode('wall'); this.H.audio.land(0); this.H.ui.learn('wall'); this.tell('wall', speed);
  }
  tell(kind, arg) { const f = this.H.onMove; if (f) f(kind, arg); }
  // ------------------------------------------------------------------ per frame
  update(dt, ctl) {
    const P = this.P, H = this.H;
    P.t += dt; this.mt += dt; this.t += dt;
    P._rayBudget = 1;
    this.zipCd -= dt; this.missCd -= dt; this.jumpBuf = ctl.jump ? 0.3 : this.jumpBuf - dt;
    const m = this.mode;
    if (m === 'hidden') { P.obj.visible = false; P.pos.copy(this.com).y -= COM; P.speed = 0; return 0; }
    if (m === 'puppet') { P.pos.copy(this.com).y -= COM; P.speed = 0; return 0; }   // the cannon is moving you
    if (m === 'air') this.updAir(dt, ctl);
    else if (m === 'swing') this.updSwing(dt, ctl);
    else if (m === 'zip') this.updZip(dt, ctl);
    else if (m === 'wall') this.updWall(dt, ctl);
    else if (m === 'roof') this.updRoof(dt, ctl);
    else if (m === 'land') this.updLand(dt, ctl);
    else if (m === 'ball') this.updBall(dt, ctl);
    else if (m === 'guided') this.updGuided(dt, ctl);
    else if (m === 'paraG') this.updParaG(dt, ctl);
    else if (m === 'para') this.updPara(dt, ctl);
    else if (m === 'glide') this.updGlide(dt, ctl);
    else if (m === 'splat') this.updSplat(dt, ctl);
    if (!this.mode) return P.speed;   // handed back this frame
    // ---- body: position, orientation (with flips and tumbles), pose blend
    if (this.flip) {
      const f = this.flip; f.t += dt; const u = clamp(f.t / f.dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      this.extra.setFromAxisAngle(f.axis, f.dir * f.turns * Math.PI * 2 * e);
      if (u >= 1) { this.flip = null; this.extra.identity(); this.tell('flip', f); }
    } else if (this.tumble.w > 0 && (this.mode === 'ball' || this.mode === 'guided')) {
      this.tumble.a += this.tumble.w * dt; this.extra.setFromAxisAngle(this.tumble.axis, this.tumble.a);
    } else if (this.mode !== 'land') this.extra.slerp(_q.identity(), 1 - Math.exp(-dt * 12));
    this.q.slerp(this.qT, 1 - Math.exp(-dt * (this.mode === 'swing' ? 9 : this.mode === 'roof' ? 16 : 8)));
    _q2.copy(this.q).multiply(this.extra);
    this.drop += (this.dropT - this.drop) * Math.min(1, dt * 10);
    P.pos.copy(this.com).y -= COM;
    P.obj.position.set(this.com.x, this.com.y - COM - this.drop, this.com.z);
    P.obj.rotation.set(0, 0, 0);
    P.leanG.quaternion.copy(_q2); P.leanG.position.copy(PIV).sub(_a.copy(PIV).applyQuaternion(_q2));
    this.poser.apply(dt, this.mode === 'roof' ? 22 : this.mode === 'land' ? 16 : 13);
    if (this.mode === 'swing' && this.lines[0].state !== 'off') { P.obj.updateMatrixWorld(true); this.poser.pointArm(this.arm, this.anchor); }
    if (this.mode === 'zip') { P.obj.updateMatrixWorld(true); this.poser.pointArm(0, this.zipA); this.poser.pointArm(1, this.zipA); }
    // ---- what the rest of the game reads
    const hs = Math.hypot(this.vel.x, this.vel.z);
    P.speed = hs; P.facing = this.facing; P.vy = this.vel.y; P.onGround = this.mode === 'roof' || this.mode === 'land';
    this.speedG = this.vel.length();
    // ---- camera feel
    const sp = this.speedG, C = this.cam;
    this.punch = Math.max(0, this.punch - dt * 14);
    const flying = this.mode !== 'roof' && this.mode !== 'land';
    C.dist = flying ? 0.8 + smooth(8, 46, sp) * 4.8 + (this.mode === 'swing' ? 0.8 : 0) : 0;
    C.fov = flying ? smooth(14, 50, sp) * 16 + this.punch : 0;
    C.pitch = flying ? clamp(-this.vel.y * 0.006, -0.1, 0.22) : 0;
    if (this.mode === 'para' || this.mode === 'paraG') { C.dist += 2.4; C.pitch = -0.07; C.fov = 6; }
    C.follow = flying ? 2.4 : 1.4;
    C.shake = Math.max(0, C.shake - dt * 2.2);
    return sp;
  }
  // steering in the air: turn the velocity toward the stick (keeping speed), add a little thrust, brake when pulling back
  steer(dt, ctl, k) {
    const w = ctl.wish, mag = Math.hypot(w.x, w.z); if (mag < 0.05) return;
    const v = this.vel, sp = Math.hypot(v.x, v.z);
    const wx = w.x / mag, wz = w.z / mag;
    if (sp > 2.5) {
      const dot = (v.x * wx + v.z * wz) / sp;
      if (dot < -0.35) { const ns = Math.max(0, sp - 9 * k * dt * mag); v.x *= ns / sp; v.z *= ns / sp; return; }
      const cur = Math.atan2(v.x, -v.z), want = Math.atan2(wx, -wz), d = wrap(want - cur);
      const turn = clamp(d, -1.9 * k * dt * mag, 1.9 * k * dt * mag), a = cur + turn;
      v.x = Math.sin(a) * sp; v.z = -Math.cos(a) * sp;
    }
    const cap = Math.max(sp, 6 + 8 * k), acc = 7 * k * dt * mag;
    v.x += wx * acc; v.z += wz * acc;
    const ns = Math.hypot(v.x, v.z); if (ns > cap) { v.x *= cap / ns; v.z *= cap / ns; }
  }
  drag(dt, k = 0.0011) { const s = this.vel.length(), mx = this.maxV; if (s > 0) this.vel.multiplyScalar(Math.max(0, 1 - k * s * dt)); if (s > mx) this.vel.setLength(mx); }
  // move with collisions; returns { land: [floor, block] | null, wall: push result | null }
  move(dt, opt = {}) {
    const v = this.vel, steps = Math.max(1, Math.ceil(v.length() * dt / 0.4)), h = dt / steps;
    let wall = null, land = null;
    for (let i = 0; i < steps; i++) {
      this.com.addScaledVector(v, h);
      const feet = this.com.y - COM;
      const r = this.sky.push(this.com.x, this.com.z, 0.36, feet + 0.08, this.com.y + 0.75);
      if (r) { this.com.x = r[0]; this.com.z = r[1]; wall = r; if (!opt.slide) break; const vn = v.x * r[2] + v.z * r[3]; if (vn < 0) { v.x -= r[2] * vn; v.z -= r[3] * vn; } }
      if (feet < 3.2) { const c = this.g.collision.resolve(this.com.x, this.com.z, 0.34, Math.max(0, feet)); if (c[2]) { this.com.x = c[0]; this.com.z = c[1]; } }
      const [fl, b] = this.floorAt(this.com.x, this.com.z, feet);
      if (feet <= fl && v.y <= 0.01) { this.com.y = fl + COM; land = [fl, b]; break; }
      if (feet < fl) this.com.y = fl + COM;   // rising into a sloped roof: ride up over it
      if (this.com.y > 420) { this.com.y = 420; if (v.y > 0) v.y = 0; }
    }
    return { land, wall };
  }
  // ------------------------------------------------------------------ modes
  updAir(dt, ctl) {
    const H = this.H, suit = H.suit.on, v = this.vel;
    this.diving = suit && ctl.dive && v.y < 3;
    v.y -= GRAV * dt * (this.diving ? 1.7 : 1);
    if (this.diving) { const hs = Math.hypot(v.x, v.z); v.y = Math.max(v.y, -78); if (hs > 2) { v.x *= 1 - 0.3 * dt; v.z *= 1 - 0.3 * dt; } }
    else v.y = Math.max(v.y, -56);
    this.steer(dt, ctl, suit ? 1 : 0.3);
    this.drag(dt);
    if (!suit && this.chute && ctl.jump && v.y < 4) return this.openPara();   // out of a cannon: the glider again
    if (suit) {
      if (ctl.swingPress || (ctl.swingHeld && this.mt > 0.18 && this.missCd <= 0)) {
        // nothing to swing from up here: the regular suit glides instead (and keeps looking)
        const canGlide = !this.boosted && v.y < 4 && this.com.y - COM - this.floorAt(this.com.x, this.com.z, this.com.y - COM)[0] > 2.5;
        if (this.attach(ctl, ctl.swingPress && !canGlide)) return this.updSwing(0, ctl);
        if (canGlide && ctl.swingHeld) return this.startGlide();
      }
      if (ctl.jump && this.zipCd <= 0) this.webZip(ctl);
      if (ctl.launch && H.target) { this.pointLaunch(H.target); return; }
    }
    const r = this.move(dt);
    if (r.land) return this.touchDown(r.land);
    if (r.wall) return this.hitWall(r.wall);
    // pose + facing
    const hd = this.heading(_h);
    if (this.flip) this.poser.tuck();
    else if (this.zipVis > 0) { this.zipVis -= dt; this.poser.zip(this.t); }
    else if (this.diving) this.poser.dive();
    else this.poser.air(clamp(v.y / 9, -1, 1), this.t, suit ? 0 : 0.7);
    const hs = Math.hypot(v.x, v.z);
    if (this.diving) { _a.copy(v).normalize(); _b.copy(UP).lerp(_a.negate(), 0.85); this.orient(_b.lengthSq() > 0.01 ? _b : UP, hd, this.qT); }
    else { _a.copy(UP).addScaledVector(hd, clamp(hs * 0.012, 0, 0.45) - (v.y < -8 ? 0.15 : 0)); this.orient(_a, hd, this.qT); }
  }
  updSwing(dt, ctl) {
    const H = this.H, v = this.vel, line = this.lines[0];
    if (!ctl.swingHeld && this.mt > 0.06) return this.release(ctl);
    if (dt <= 0) return;
    v.y -= GRAV * dt;
    const r = _r.subVectors(this.com, this.anchor); let dist = r.length(); const rn = r.divideScalar(dist || 1);
    const engaged = line.attached || line.state === 'off';
    if (engaged) {
      // reel in so the bottom of the swing clears whatever is underneath, and a little at first for a tug
      const fl = this.floorAt(this.com.x, this.com.z, this.com.y - COM)[0];
      const Lmax = this.anchor.y - (fl + COM + 0.55);
      if (this.L > Lmax) this.L = Math.max(3.5, this.L - Math.min(22, 6 + (this.L - Lmax) * 4) * dt);
      if (this.mt < 0.4) this.L = Math.max(3.5, this.L - 2.5 * dt);
      // pump along the swing (more holding forward), and steer the swing plane with the stick
      _a.copy(v).addScaledVector(rn, -v.dot(rn)); const vt = _a.length();
      if (vt > 1) v.addScaledVector(_a.divideScalar(vt), (3.5 + 6 * Math.max(0, ctl.ay)) * (this.boosted ? 1.45 : 1) * dt * (vt < (this.boosted ? 44 : 34) ? 1 : 0.3));
      const w = ctl.wish, mag = Math.hypot(w.x, w.z);
      if (mag > 0.05) { _b.set(w.x, 0, w.z).addScaledVector(rn, -(w.x * rn.x + w.z * rn.z)); v.addScaledVector(_b, 9 * dt); }
      if (dist < 1.5) return this.release(ctl);
    } else this.steer(dt, ctl, 1);
    this.drag(dt, 0.0008);
    const res = this.move(dt, { slide: true });
    // the rope: inelastic, pulls only
    _r.subVectors(this.com, this.anchor); dist = _r.length();
    if (engaged && dist > this.L) {
      _r.divideScalar(dist); this.com.copy(this.anchor).addScaledVector(_r, this.L);
      const vr = v.dot(_r); if (vr > 0) v.addScaledVector(_r, -vr);
      if (!this.stuck) { this.stuck = true; H.audio.stick(); }
    }
    if (res.land) {
      if (res.land[0] > 0.5) return this.touchDown(res.land);
      this.com.y = res.land[0] + COM; if (v.y < 0) v.y = 0;   // skimming the ground: run along it, still on the line
    }
    if (res.wall && Math.hypot(v.x, v.z) > 4 && this.mt > 0.2 && -(v.x * res.wall[2] + v.z * res.wall[3]) > 3) { line.release(); return this.hitWall(res.wall); }
    // hanging dead against a wall and pushing into it: run up it instead
    if (res.wall && this.mt > 0.3 && v.length() < 3 && -(ctl.wish.x * res.wall[2] + ctl.wish.z * res.wall[3]) > 0.3) { line.release(); return this.hitWall(res.wall); }
    // over the top of the anchor: let go
    if (this.com.y < this.anchor.y - 1.5) this.below = true;   // (a catch from above swings down first)
    if (engaged && this.below && this.com.y > this.anchor.y - 0.6 && this.mt > 0.3) return this.release(ctl);
    if (this.mt > 6) return this.release(ctl);
    // pose: along the rope, facing the way you swing
    const hd = this.heading(_h);
    const fwd = clamp((v.y / Math.max(4, v.length())) * 1.6, -1, 1);
    this.poser.swing(fwd, this.t, this.arm);
    _a.subVectors(this.anchor, this.com).normalize();
    const taut = engaged && _r.subVectors(this.com, this.anchor).length() > this.L - 0.4 ? 1 : 0.35;
    _b.copy(UP).lerp(_a, (engaged ? 0.85 : 0.3) * taut * clamp((this.anchor.y - this.com.y + 1) / 3, 0.15, 1));
    this.orient(_b, hd, this.qT);
  }
  updZip(dt, ctl) {
    const H = this.H;
    const to = this.zipA, d = _a.subVectors(to, this.com), dist = d.length();
    const sp = Math.min(46, 16 + this.mt * 70);
    if (dist < Math.max(1.0, sp * dt * 1.2) || this.mt > 2.6) {
      // arrived at the edge: launch (Space in the window) or perch on the roof
      for (const l of this.lines) l.release();
      if (this.jumpBuf > 0 || ctl.jumpHeld) {
        const hd = _h.set(d.x, 0, d.z); if (hd.lengthSq() < 0.01) this.heading(hd); hd.normalize();
        this.com.copy(to); this.vel.copy(hd).multiplyScalar(17); this.vel.y = 17.5;
        this.setMode('air'); this.startFlip(); this.punch = 9; H.audio.launch(); H.ui.perfect('Launch!'); this.cam.shake = 0.15; this.tell('launch');
        return;
      }
      this.com.copy(this.zipB).y += COM; this.vel.set(d.x, 0, d.z).setLength(2);
      const [fl] = this.floorAt(this.com.x, this.com.z, this.com.y - COM + 0.5); this.com.y = fl + COM;
      this.landing = { kind: 'soft', t: 0, dur: 0.22, roof: fl > 0.5, vy: 6, hs: 2 }; this.setMode('land'); H.audio.land(0.1);
      return;
    }
    d.divideScalar(dist); this.vel.copy(d).multiplyScalar(sp);
    this.com.addScaledVector(this.vel, dt);
    this.heading(_h); this.poser.zip(this.t);
    _b.copy(UP).lerp(d, 0.6); this.orient(_b, _h, this.qT);
  }
  updWall(dt, ctl) {
    const H = this.H, n = this.wallN, v = this.vel;
    const t = _c.set(n.z, 0, -n.x);                                  // along the wall
    const camR = _b.set(Math.cos(ctl.camYaw), 0, Math.sin(ctl.camYaw)), sgn = camR.dot(t) >= 0 ? 1 : -1;
    let vu = ctl.ay * (ctl.sprint ? 10 : 6.5), vs = ctl.ax * 5.5 * sgn;
    if (this.runUp > 0) { vu = Math.max(vu, this.runUp); this.runUp = Math.max(0, this.runUp - 11 * dt); }
    v.set(t.x * vs, vu, t.z * vs);
    if (ctl.jump) {   // kick off the wall, up and away
      _a.set(Math.sin(ctl.camYaw), 0, -Math.cos(ctl.camYaw));
      v.copy(n).multiplyScalar(9.5).addScaledVector(_a, 4); v.y = 8.5;
      this.setMode('air'); if (Math.random() < 0.6) this.startFlip(); H.audio.launch(); this.tell('kick'); return;
    }
    if (ctl.swingPress) { v.copy(n).multiplyScalar(6); v.y = 7; this.setMode('air'); this.attach(ctl); return; }
    if (ctl.dive) { v.copy(n).multiplyScalar(2.5); this.setMode('air'); return; }
    this.com.addScaledVector(v, dt);
    // stay on the wall (it may turn a corner), or fall off where it ends
    _a.copy(this.com).addScaledVector(n, 0.3); _b.copy(n).negate();
    const hit = this.sky.ray(_a, _b, 1.6);
    if (hit && Math.abs(hit.n.y) < 0.3) { n.copy(hit.n); n.y = 0; n.normalize(); this.com.x = hit.p.x + n.x * 0.42; this.com.z = hit.p.z + n.z * 0.42; this.wallTop = hit.top; }
    else if (this.com.y - COM > this.wallTop - 1.6) { this.vault(); return; }
    else { this.vel.copy(n).multiplyScalar(1.5); this.setMode('air'); return; }
    if (this.com.y + 0.5 > this.wallTop) { this.vault(); return; }   // over the top
    if (this.com.y - COM <= 0.02 && vu <= 0) { this.com.y = COM; v.set(0, 0, 0); this.toGround(); return; }
    this.ph += Math.hypot(vu, vs) * dt * 2.4;
    this.facing = Math.atan2(-n.x, n.z);
    this.poser.crawl(this.ph, Math.abs(vu) + Math.abs(vs) > 0.4);
    _a.copy(UP).addScaledVector(n, this.runUp > 2 ? -0.18 : 0.05);
    this.orient(_a, _b.copy(n).negate(), this.qT);
  }
  vault() {
    const n = this.wallN; this.vel.copy(n).multiplyScalar(-4.5); this.vel.y = 6.5;
    this.com.addScaledVector(n, -0.2); this.setMode('air'); this.H.audio.launch(); this.tell('vault');
    if (Math.random() < 0.5) this.startFlip();
  }
  updRoof(dt, ctl) {
    const H = this.H, suit = H.suit.on, v = this.vel, P = this.P;
    if (suit && ctl.swingPress) { v.y = 8.5; this.setMode('air'); if (this.attach(ctl)) return; return; }
    if (ctl.jump) { v.y = suit ? 11 : 5; this.setMode('air'); H.audio.launch(); return; }
    if (suit && ctl.launch && H.target) { this.pointLaunch(H.target); return; }
    const w = ctl.wish, mag = Math.min(1, Math.hypot(w.x, w.z));
    const walk = suit ? 3.6 : 3, run = suit ? 11 : 7, want = mag > 0.02 ? (ctl.sprint ? run : walk) * mag : 0;
    let sp = Math.hypot(v.x, v.z);
    sp += Math.sign(want - sp) * Math.min(Math.abs(want - sp), 16 * dt);
    if (mag > 0.02) { const tf = Math.atan2(w.x, -w.z); this.facing += wrap(tf - this.facing) * Math.min(1, dt * 11); }
    v.set(Math.sin(this.facing) * sp, 0, -Math.cos(this.facing) * sp);
    const x0 = this.com.x, z0 = this.com.z, feet = this.com.y - COM;
    this.com.x += v.x * dt; this.com.z += v.z * dt;
    const r = this.sky.push(this.com.x, this.com.z, 0.36, feet + 0.4, this.com.y + 0.75);
    if (r) {
      this.com.x = r[0]; this.com.z = r[1];
      if (suit && sp > 3 && mag > 0.3 && -(w.x * r[2] + w.z * r[3]) / mag > 0.5) { this.enterWall([r[2], r[3]], r[5], sp); return; }
    }
    const [fl] = this.floorAt(this.com.x, this.com.z, feet + 0.65);
    if (fl < feet - 0.35) { v.y = 0; this.setMode('air'); return; }   // ran off the edge
    this.com.y += (fl + COM - this.com.y) * Math.min(1, dt * 20);
    if (fl < 0.4) { this.com.y = COM; this.toGround(); return; }
    const moved = Math.hypot(this.com.x - x0, this.com.z - z0);
    this.ph += moved / (sp > 3.5 ? 2.3 : 1.45) * Math.PI * 2;
    if (Math.floor(this.ph / Math.PI) !== this.stepPh) { this.stepPh = Math.floor(this.ph / Math.PI); if (sp > 0.6) H.audio.step(sp > 5 ? 1.2 : 0.8); }
    // the character's own walk and run cycle
    const s01 = Math.min(2, sp / walk > 1 ? 1 + (sp - walk) / (run - walk) : sp / walk);
    this.poser.capture(() => P.char.pose(this.ph, s01, P.t, 0, 0));
    this.orient(UP, _h.set(Math.sin(this.facing), 0, -Math.cos(this.facing)), this.qT);
    this.dropT = 0;
  }
  // ------------------------------------------------------------------ landings
  touchDown(land) {
    const H = this.H, v = this.vel, vy = -v.y, hs = Math.hypot(v.x, v.z), roof = land[0] > 0.5, suit = H.suit.on;
    for (const l of this.lines) l.release();
    if (this.canopy.on) { this.canopy.close(); H.audio.fold && H.audio.fold(); }
    this.wings.close(); this.chute = false;
    let kind;
    if (this.mode === 'ball' || this.mode === 'guided') kind = suit ? 'hero' : hs > 9 && Math.random() < 0.45 ? 'tumble' : 'face';
    else if (suit) kind = vy > 17 ? 'hero' : hs > 8.5 ? 'roll' : 'soft';
    else kind = vy > 15 ? 'face' : 'soft';
    const dur = { hero: 0.8, roll: 0.5, soft: Math.min(0.3, 0.1 + vy * 0.012), face: 2.0, tumble: 2.1, dazed: 1.4 }[kind];
    this.landing = { kind, t: 0, dur, roof, vy, hs };
    this.flip = null; this.tumble.w = 0;
    const heavy = clamp((vy - 8) / 22, 0, 1);
    H.fx.dust(this.com.x, land[0], this.com.z, kind === 'hero' ? 1.4 : 0.3 + heavy, roof ? '#bfb8ad' : undefined);
    H.audio.land(kind === 'hero' ? 1 : heavy * 0.7);
    this.cam.shake = Math.max(this.cam.shake, kind === 'hero' ? 0.55 : kind === 'face' || kind === 'tumble' ? 0.45 : heavy * 0.3);
    if (kind === 'hero') { H.fx.ring(this.com.x, land[0] + 0.05, this.com.z, 9, 0.55, '#ffe9c8'); v.set(0, 0, 0); }
    if (kind === 'face') { H.audio.splat(); setTimeout(() => H.audio.stars(), 350); v.multiplyScalar(0.35); v.y = 0; }
    if (kind === 'tumble') { H.audio.boing(); v.multiplyScalar(0.55); v.y = 0; }
    if (kind === 'roll') { H.audio.roll(); v.y = 0; }
    if (kind === 'soft') { v.multiplyScalar(0.6); v.y = 0; }
    this.com.y = land[0] + COM;
    this.setMode('land');
  }
  updLand(dt, ctl) {
    const L = this.landing, H = this.H, v = this.vel; L.t += dt;
    const u = clamp(L.t / L.dur, 0, 1);
    // slide along whatever speed is left
    const fr = L.kind === 'roll' ? 1.2 : L.kind === 'face' ? 5 : L.kind === 'tumble' ? 2.4 : 8;
    const hs = Math.hypot(v.x, v.z); if (hs > 0) { const ns = Math.max(0, hs - fr * dt * (L.kind === 'roll' ? 4 : hs)); v.x *= ns / hs; v.z *= ns / hs; }
    const x0 = this.com.x, z0 = this.com.z;
    this.com.x += v.x * dt; this.com.z += v.z * dt;
    const r = this.sky.push(this.com.x, this.com.z, 0.36, this.com.y - COM + 0.3, this.com.y + 0.5);
    if (r) { this.com.x = r[0]; this.com.z = r[1]; v.x = v.z = 0; }
    if (this.com.y - COM < 3) { const c = this.g.collision.resolve(this.com.x, this.com.z, 0.34, 0); if (c[2]) { this.com.x = c[0]; this.com.z = c[1]; } }
    if (L.roof) {   // slid off the roof edge
      const [fl] = this.floorAt(this.com.x, this.com.z, this.com.y - COM + 0.3);
      if (fl < this.com.y - COM - 0.4) { this.extra.identity(); this.dropT = 0; this.landing = null; this.setMode('air'); return; }
    }
    void x0; void z0;
    const hd = this.heading(_h);
    this.orient(UP, hd, this.qT);
    const k = L.kind;
    if (k === 'soft') { this.poser.crouch(Math.sin(Math.PI * u) * clamp(L.vy / 14, 0.35, 1)); this.dropT = 0; }
    else if (k === 'roll') {
      this.poser.tuck(); this.dropT = 0.35 * Math.sin(Math.PI * u);
      this.extra.setFromAxisAngle(XA, Math.PI * 2 * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2));
      if (u > 0.85) this.poser.crouch(0.4);
    } else if (k === 'hero') {
      const rise = smooth(0.5, 1, u); this.poser.hero(rise); this.dropT = 0;
      if (L.t < dt * 1.5) this.poser.snap();
    } else if (k === 'face' || k === 'tumble') {
      const down = k === 'face' ? smooth(0, 0.18, u) : 1, up = smooth(0.72, 0.95, u);
      if (k === 'tumble' && u < 0.45) {   // two cartwheeling rolls along the ground
        const w = u / 0.45; this.poser.tuck(); this.dropT = 0.4;
        this.extra.setFromAxisAngle(XA, Math.PI * 4 * (1 - Math.pow(1 - w, 2)));
      } else if (u < 0.72) {
        this.poser.splayed(this.t); this.extra.setFromAxisAngle(XA, Math.PI / 2 * down); this.dropT = 0.78 * down;
        if (Math.random() < dt * 9) { const a = this.t * 6; H.fx.puff('spark', this.com.x + Math.cos(a) * 0.4, this.com.y - 0.55 + 0.3, this.com.z + Math.sin(a) * 0.4, { speed: 0.5, life: 0.6, color: '#ffe680', size: 0.3 }); }
      } else {
        this.poser.dazed(this.t); this.extra.slerp(_q.identity(), up); this.dropT = 0.78 * (1 - up) * 0.4;
        if (u > 0.9) this.poser.crouch(0.3);
      }
    } else if (k === 'dazed') { this.poser.dazed(this.t); this.dropT = 0; if (u > 0.85) this.poser.crouch(0.3); }
    if (u >= 1) {
      this.extra.identity(); this.dropT = 0; this.landing = null;
      if (L.roof) { this.setMode('roof'); return; }
      this.com.y = COM; this.toGround();
    }
  }
  hitWall(w) {
    const H = this.H, v = this.vel, into = -(v.x * w[2] + v.z * w[3]);
    if (H.suit.on && this.mode !== 'guided') {
      if (into > 0.5 || this.mode === 'ball' || this.mode === 'swing') return this.enterWall([w[2], w[3]], w[5], Math.max(Math.hypot(v.x, v.z), v.y));
    }
    if (into > 11 || this.mode === 'ball') return this.splat(w);
    // a light bump: bounce off a little
    if (into > 0) { v.x += w[2] * into * 1.3; v.z += w[3] * into * 1.3; }
  }
  splat(w) {
    const H = this.H; this.wallN.set(w[2], 0, w[3]); this.vel.set(0, 0, 0);
    this.facing = Math.atan2(-w[2], w[3]); this.tumble.w = 0; this.flip = null;
    this.com.x = w[0] - w[2] * 0.12; this.com.z = w[1] - w[3] * 0.12;
    this.setMode('splat'); H.audio.splat(); this.cam.shake = 0.5;
    H.fx.burst('dust', this.com.x + w[2] * 0.3, this.com.y, this.com.z + w[3] * 0.3, 14, { speed: 3, color: '#f0ece4', size: 0.8 });
    this.poser.pancake(0); this.poser.snap();
    this.orient(UP, _a.set(-w[2], 0, -w[3]), this.qT); this.q.copy(this.qT); this.extra.identity();
  }
  updSplat(dt) {
    const H = this.H, n = this.wallN;
    this.poser.pancake(this.t);
    if (this.mt > 0.75) {   // slide down
      if (!this.squeaked) { this.squeaked = true; H.audio.squeak(1.2); }
      this.vel.y = Math.max(-7, this.vel.y - 5 * dt); this.com.y += this.vel.y * dt;
      const [fl] = this.floorAt(this.com.x + n.x * 0.5, this.com.z + n.z * 0.5, this.com.y - COM);
      if (this.com.y - COM <= fl) {
        this.squeaked = false; this.com.x += n.x * 0.5; this.com.z += n.z * 0.5; this.com.y = fl + COM; this.vel.set(0, 0, 0);
        this.landing = { kind: 'dazed', t: 0, dur: 1.5, roof: fl > 0.5, vy: 3, hs: 0 }; this.setMode('land'); H.audio.thud ? H.audio.thud() : H.audio.land(0.2);
        setTimeout(() => H.audio.stars(), 200);
        return;
      }
    }
    this.orient(UP, _a.copy(n).negate(), this.qT);
  }
  updBall(dt, ctl) {
    const H = this.H, v = this.vel;
    if (H.suit.on && this.mt > 0.35) {   // the suit can take over mid-flight
      if (ctl.swingPress) { this.tumble.w = 0; this.extra.identity(); this.setMode('air'); this.attach(ctl); return; }
    }
    if (ctl.jump && this.mt > 0.3) return this.openPara();
    v.y -= BALL_G * dt;
    const r = this.move(dt);
    if (r.land) return this.touchDown(r.land);
    if (r.wall) return this.hitWall(r.wall);
    this.trail(dt);
    this.heading(_h); this.poser.starfish(this.t, 1);
    this.orient(UP, _h, this.qT);
  }
  updGuided(dt, ctl) {
    const G = this.guide, H = this.H;
    if (H.suit.on && ctl.swingPress && this.mt > 0.4) {   // break out of the arc and swing
      this.tumble.w = 0; this.extra.identity(); this.guide = null; const f = this.onLand; this.onLand = null; this.setMode('air'); this.attach(ctl); if (f) f(true); return;
    }
    const u = Math.min(1, this.mt / G.T), E = G.E;
    arcAt(G, u, this.com, this.vel);
    let k = Math.abs(1 - 2 * u);
    if (G.old) {   // re-planned in the air (replanGuided): out of the old arc into this one
      const O = G.old, uo = Math.min(1, (O.t0 + this.mt) / O.T), w = smooth(0, G.blend, this.mt);
      arcAt(O, uo, _a, _b);
      this.com.lerpVectors(_a, this.com, w); this.vel.lerpVectors(_b, this.vel, w); k += (Math.abs(1 - 2 * uo) - k) * (1 - w);
      if (w >= 1) G.old = null;
    }
    this.trail(dt);
    // spin slower near the top, faster coming down
    this.tumble.w = 2 + 4 * k;
    this.heading(_h); this.poser.starfish(this.t, 0.8 + 0.4 * k);
    this.orient(UP, _h, this.qT);
    if (u >= 1 && G.glide) { this.guide = null; this.startParaG(G.glide); return; }
    if (u >= 1) {
      this.com.copy(E); this.guide = null;
      this.vel.x *= 0.12; this.vel.z *= 0.12; this.vel.y = Math.min(this.vel.y, -18);
      this.touchDown([0, null]);
    }
  }
  // ------------------------------------------------------------------ gliding
  startGlide() {
    this.setMode('glide'); this.wings.open(); this.flip = null; this.turnRate = 0;
    this.H.audio.open(0.55); this.H.ui.learn('glide'); this.missCd = 0.25;
  }
  // turn the velocity toward the stick at up to `rate` rad/s; returns -1..1 (how hard you're turning)
  turnTo(dt, ctl, rate) {
    const v = this.vel, w = ctl.wish, mag = Math.hypot(w.x, w.z), hs = Math.hypot(v.x, v.z);
    if (mag < 0.05 || hs < 0.5) return 0;
    const cur = Math.atan2(v.x, -v.z), d = wrap(Math.atan2(w.x, -w.z) - cur), a = cur + clamp(d, -rate * dt * mag, rate * dt * mag);
    v.x = Math.sin(a) * hs; v.z = -Math.cos(a) * hs;
    return clamp(d * 1.4, -1, 1) * mag;
  }
  updGlide(dt, ctl) {
    const H = this.H, v = this.vel;
    if (!ctl.swingHeld || !H.suit.on) { this.setMode('air'); return; }
    if (this.missCd <= 0) { if (this.attach(ctl, false)) return this.updSwing(0, ctl); this.missCd = 0.25; }   // still looking
    if (ctl.jump && this.zipCd <= 0) { this.webZip(ctl); return; }
    if (ctl.launch && H.target) { this.pointLaunch(H.target); return; }
    const turn = this.turnTo(dt, ctl, 1.7);
    this.turnRate += (turn - this.turnRate) * Math.min(1, dt * 4);
    // the panels turn a fall into forward speed; a dive (C) trades height for more; level flight settles to a cruise
    const dive = ctl.dive, sinkT = dive ? -13 : -3.2, vy0 = v.y;
    v.y += (sinkT - v.y) * Math.min(1, dt * (v.y < sinkT ? 2.2 : 1.4));
    let hs = Math.hypot(v.x, v.z), a = hs > 0.5 ? Math.atan2(v.x, -v.z) : this.facing;
    hs += Math.max(0, v.y - vy0) * 0.45 + (dive ? 9 * dt : 0);
    const cruise = this.boosted ? 24 : 17;
    hs += (cruise - hs) * dt * (hs < cruise ? 0.6 : 0.25); hs = Math.max(hs, 8);
    v.x = Math.sin(a) * hs; v.z = -Math.cos(a) * hs;
    const r = this.move(dt, { slide: true });
    if (r.land) return this.touchDown(r.land);
    if (r.wall) return this.hitWall(r.wall);
    const hd = this.heading(_h), right = _c.set(-hd.z, 0, hd.x);
    this.poser.glide(this.t, this.turnRate);
    _a.copy(hd).multiplyScalar(0.92).addScaledVector(UP, dive ? 0.1 : 0.38).addScaledVector(right, this.turnRate * 0.35);
    _b.set(0, -1, 0).addScaledVector(hd, 0.35);
    this.orient(_a, _b, this.qT);
  }
  openPara() {
    const H = this.H;
    this.setMode('para'); this.canopy.open(); this.tumble.w = 0; this.flip = null; this.turnRate = 0; this.chute = true;
    H.audio.open(1); H.ui.learn('glider'); this.cam.shake = Math.max(this.cam.shake, 0.18); this.punch = 4;
    this.poser.para(this.t, 0);
  }
  updPara(dt, ctl) {
    const H = this.H, v = this.vel;
    if (ctl.jump && this.mt > 0.4) { this.setMode('air'); H.audio.fold(); return; }   // let go: fall (Space again reopens)
    if (H.suit.on && ctl.swingPress && this.mt > 0.3) { this.setMode('air'); this.attach(ctl); return; }
    const turn = this.turnTo(dt, ctl, 1.15);
    this.turnRate += (turn - this.turnRate) * Math.min(1, dt * 2.5);
    // the canopy catches the fall; C pulls the speed bar (faster, sinking more)
    const bar = ctl.dive, target = bar ? 16 : 11.5, sink = bar ? -3.8 : -2.3;
    let hs = Math.hypot(v.x, v.z); const a = hs > 0.5 ? Math.atan2(v.x, -v.z) : this.facing;
    hs += (target - hs) * Math.min(1, dt * 1.1); hs = Math.max(hs, 4);
    v.x = Math.sin(a) * hs; v.z = -Math.cos(a) * hs;
    v.y += (sink - v.y) * Math.min(1, dt * 2.2);
    const r = this.move(dt, { slide: true });
    if (r.land) return this.touchDown(r.land);
    if (r.wall && H.suit.on) return this.hitWall(r.wall);
    this.paraBody();
  }
  paraBody() {
    const hd = this.heading(_h), right = _c.set(-hd.z, 0, hd.x);
    this.poser.para(this.t, this.turnRate);
    _a.copy(UP).addScaledVector(right, this.turnRate * 0.22).addScaledVector(hd, 0.06);
    this.orient(_a, hd, this.qT);
  }
  // fast travel's last stretch: a scripted glide from where the arc ended down to the spot, with a lazy S-turn and a
  // flare at the end
  startParaG(gl) {
    this.pg = this.glidePath(this.com, gl.E, gl.T, Math.random() < 0.5 ? 1 : -1);
    const dx = gl.E.x - this.com.x, dz = gl.E.z - this.com.z, L = Math.hypot(dx, dz) || 1;
    this.vel.set(dx / L * 12, -3, dz / L * 12);   // (not the arc's speed, for the first frame's camera)
    this.setMode('paraG'); this.canopy.open(); this.tumble.w = 0; this.flip = null; this.turnRate = 0;
    this.H.audio.open(1); this.cam.shake = Math.max(this.cam.shake, 0.2);
    this.poser.para(this.t, 0);
  }
  glidePath(from, E, T, side, amp, k = 1) {
    const O = from.clone(), dx = E.x - O.x, dz = E.z - O.z, L = Math.hypot(dx, dz) || 1;
    return { O, E: E.clone(), T, side, amp: amp ?? Math.min(6, L * 0.07), k, rx: -dz / L, rz: dx / L, prev: O.clone() };
  }
  // A landmark on the way down was built in mid-flight (cannon.js built()): carry on along a new path from where you are,
  // blending out of the old one over the first `blend` seconds, so neither where you are nor how fast you go jumps.
  // The arc (guided): to A in T seconds, apex metres up, then the glide (or null: straight down onto A)
  replanGuided(A, apex, T, glide, blend = 1) {
    const G = this.guide; if (!G || this.mode !== 'guided') return false;
    this.guide = { S: this.com.clone(), E: A.clone(), apex, T, glide, blend: Math.min(blend, T * 0.6), old: { S: G.S, E: G.E, apex: G.apex, T: G.T, t0: this.mt } };
    this.mt = 0; return true;
  }
  // ...or the glide (paraG): n, a new glidePath from here
  replanGlide(n, blend = 1) {
    const G = this.pg; if (!G || this.mode !== 'paraG') return false;
    n.blend = Math.min(blend, n.T * 0.6); n.old = { O: G.O, E: G.E, T: G.T, side: G.side, amp: G.amp, k: G.k, rx: G.rx, rz: G.rz, t0: this.mt }; n.prev.copy(G.prev);
    this.pg = n; this.mt = 0; return true;
  }
  updParaG(dt, ctl) {
    const H = this.H, G = this.pg;
    if (H.suit.on && ctl.swingPress && this.mt > 0.3) {   // break out and swing
      this.pg = null; const f = this.onLand; this.onLand = null; this.setMode('air'); this.attach(ctl); if (f) f(true); return;
    }
    const u = Math.min(1, this.mt / G.T), E = G.E;
    glideAt(G, u, this.com);
    if (G.old) {   // re-planned (replanGlide): out of the old glide into this one
      const O = G.old, w = smooth(0, G.blend, this.mt);
      this.com.lerpVectors(glideAt(O, Math.min(1, (O.t0 + this.mt) / O.T), _a), this.com, w);
      if (w >= 1) G.old = null;
    }
    if (dt > 0) { this.vel.subVectors(this.com, G.prev).divideScalar(dt); G.prev.copy(this.com); }
    const turn = clamp(-Math.cos(Math.PI * u * 2 + 0.3) * G.side * 0.6, -1, 1);
    this.turnRate += (turn - this.turnRate) * Math.min(1, dt * 2);
    this.paraBody();
    if (u >= 1) {
      this.com.copy(E); this.pg = null;
      this.vel.set(this.vel.x, 0, this.vel.z).multiplyScalar(0.25); this.vel.y = -3;
      this.touchDown([0, null]);
    }
  }
  trail(dt) {
    const H = this.H; this.trailT -= dt;
    if (this.trailT <= 0) { this.trailT = 0.035; H.fx.puff('trail', this.com.x - this.vel.x * 0.03, this.com.y, this.com.z - this.vel.z * 0.03, { speed: 0.4 }); }
    if (this.wheeT > 0) { this.wheeT -= dt; if (this.wheeT <= 0) H.audio.whee(1.5); }
  }
  // ------------------------------------------------------------------ per-frame visuals after the camera moved
  lateUpdate(dt) {
    const P = this.P, cam = this.g.camera, t = this.t;
    P.obj.updateMatrixWorld(true);
    const h0 = this.poser.char ? this.poser.hand(this.mode === 'zip' ? 0 : this.arm, _a) : null;
    const L0 = this.lines[0], L1 = this.lines[1];
    if (L0.state !== 'off') L0.update(dt, L0.state === 'snap' || L0.state === 'miss' && L0.p >= 1 ? null : h0, cam, t);
    if (L1.state !== 'off') { const h1 = this.poser.char ? this.poser.hand(this.mode === 'zip' ? 1 : this.P.char.arms.findIndex(x => x.s < 0), _b) : null; L1.update(dt, L1.state === 'snap' ? null : h1, cam, t); if (this.mode !== 'zip' && L1.state === 'hold' && L1.t > 0.08) L1.release(); }
    if (L0.state === 'hold' && this.mode !== 'swing' && this.mode !== 'zip') L0.release();
    if (this.poser.char) {
      this.wings.update(dt, P.char, this.poser);
      if (this.canopy.state !== 'off') this.canopy.update(dt, this.com, this.facing, this.turnRate, [this.poser.hand(0, new THREE.Vector3()), this.poser.hand(1, new THREE.Vector3())]);
    }
  }
}
