// Everything off the ground: the Illini Suit's swinging and the cannon's flights. While a mode here is running it owns
// the player (position, pose, the camera's feel); on solid ground it hands back to the normal walking code.
//
// Modes
//   air     free flight: gravity, steering in the air, dive (C), web zip (Space), point launch (left click)
//   swing   hanging from a web line (SWING below): a pendulum on a line that takes up its own slack, catches you over a
//           few frames instead of in one, and turns the fall it stops into speed along the swing. Near the ground the
//           fall is turned forwards too, so the arc skims it. Pumped along the swing so speed builds, steered sideways
//           by the stick. A building that comes between bends the line round its edge. Let go at the right moment (past
//           the bottom, rising) for a boost; the perfect window adds a flip. Holding on with the stick forward lets go
//           by itself at the far end and looks for the next line, so holding one button keeps you going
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
// H.hooks, when a race sets it (the balloons of the Green Street Swing, src/fun/swing-rules.js), is asked first for something to
// hang from: pick(com, vel, ctl) -> { i, p, len } or null. A line on a hook winds in or pays out to len, so the bottom of the
// swing is where the course wants it, and the gold moment is the narrower FEEL.hook. H.hooks.caught(i) and let(i, how) hear of it.
// H.onMove(kind, arg), when something sets it (the combo, src/skystreak.js), hears the moves that count, as they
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
// The swing. step: the longest physics step (the same swing at 30 and 120 frames a second); pull: how hard the line may
// stop a fall (m/s2, more when it runs out of room); keep: the share of a stopped fall that comes back as speed along the
// swing; skim: feet above the ground (or roof) at the lowest; brake: how hard the fall is turned forwards above it
const SWING = { step: 1 / 90, pull: 130, stretch: 3, keep: 0.8, skim: 0.7, brake: 70, tug: 3.5, end: 5, sidle: 0.75, steep: 1.5, chain: [26, 38] };
// The feel. gold: let go now and it is a perfect release (climbing between these angles, rad, at this speed or more; the
// line shows it); float: the share of gravity near the top of the arc after a release, while you rise or fall slower than
// floatV; bank: how far the camera leans into a turn (rad, at most); skim: feet this near the ground at this speed
// throw up leaves; hook, wind, haul: the same moment on a race's hook, how fast its line winds to its length (m/s, and more for
// each m there is to wind in), and how
// hard it hauls you down to it when you catch it from above (m/s2)
const FEEL = { gold: [0.22, 1.1, 11], hook: [0.42, 0.95, 11], wind: 20, windMore: 0.9, haul: 52, float: 0.6, floatV: 5.5, bank: 0.075, skim: [1.9, 13] };
const STILL = { wish: new THREE.Vector3(), camFwd: new THREE.Vector3(0, 0, 1), ax: 0, ay: 0, camYaw: 0, sprint: false, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
const VAULT = 0.5;            // seconds after a vault in which a ledge is climbed over instead of caught again
const CALM = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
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
    this.anchor = new THREE.Vector3(); this.pivot = new THREE.Vector3(); this.lie = this.pinT = 0; this.pinP = new THREE.Vector3(); this.anchorKind = ''; this.L = 0; this.arm = 0; this.side = 1;
    this.wallN = new THREE.Vector3(); this.wallTop = 0; this.runUp = 0; this.ph = 0; this.stepPh = 0;
    this.zipA = new THREE.Vector3(); this.zipB = new THREE.Vector3(); this.zipRoof = false; this.zipCd = 0; this.missCd = 0; this.jumpBuf = 0;
    this.diving = false; this.drop = 0; this.dropT = 0; this.facing = 0; this.speedG = 0;
    this.poser = new Poser();
    this.lines = [new WebLine(H.g.scene), new WebLine(H.g.scene)];
    this.landing = null; this.onLand = null; this.guide = null;
    this.hook = null; this.still = false;   // (the race's hook you hang from; held where you stand)
    this.cam = { dist: 0, fov: 0, pitch: 0, roll: 0, shake: 0, follow: 1, override: null };
    this.camT = { dist: 0, fov: 0, pitch: 0, roll: 0 }; this.turn = 0; this.lastA = null; this.row = 0; this.floatT = 0; this.skimT = 0; this.gold = false;   // where the camera's feel is heading (easeCam)
    this.slip = new THREE.Vector3();              // a jump in position still to be shown (hop)
    this.vaultT = 0; this.vaultV = 0; this.wallCd = 0;
    this.punch = 0; this.trailT = 0; this.wheeT = 0;
    this.wings = new Wings(H.g.scene); this.canopy = new Canopy(H.g.scene); this.turnRate = 0; this.chute = false; this.pg = null;
  }
  get boosted() { return this.H.suit.on && !!this.H.suit.boosted; }
  get maxV() { return this.H.hooks ? this.H.hooks.top : this.boosted ? 66 : MAXV; }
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
    this.drop = this.dropT = 0; this.flip = null; this.tumble.w = 0; this.slip.set(0, 0, 0); this.vaultT = this.wallCd = 0;
  }
  // the physics had to move you further than you flew (out of a wall, up over a roof edge): what is drawn follows in a
  // few frames instead of one
  hop(x, y, z) { this.slip.set(x - this.com.x + this.slip.x, y - this.com.y + this.slip.y, z - this.com.z + this.slip.z); if (this.slip.lengthSq() > 16) this.slip.setLength(4); }
  // the camera's extra distance, field of view and tilt ease in and out (they used to step at every catch and landing)
  easeCam(dt) {
    const C = this.cam, T = this.camT; if (!this.mode) { T.dist = T.fov = T.pitch = T.roll = 0; this.lastA = null; }
    const e = (k, up, dn) => { C[k] += (T[k] - C[k]) * (1 - Math.exp(-dt * (T[k] > C[k] ? up : dn))); if (Math.abs(C[k]) < 1e-3 && !T[k]) C[k] = 0; };
    e('dist', 3.5, 2.6); e('fov', 8, 4); e('pitch', 4, 4); C.fly = !!this.mode; C.roll += (T.roll - C.roll) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(C.roll) < 1e-4 && !T.roll) C.roll = 0;
  }
  setMode(m) {
    if (this.mode === m) return;
    if (this.mode === 'glide') this.wings.close();
    if (this.mode === 'para' || this.mode === 'paraG') this.canopy.close();
    this.mode = m; this.mt = 0; if (m !== 'swing') this.hook = null;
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
    resetBoardPose(P.char); P.char.hips.position.y = this.poser.hips0;
    P.obj.position.copy(P.pos);
    this.wings.close(); this.canopy.close(); this.chute = false; this.pg = null;
    this.mode = null; this.flip = null; this.landing = null; this.diving = false;
    this.cam.follow = 1; this.slip.set(0, 0, 0);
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
  swingFromGround(ctl) { this.take(); if (this.H.hooks) return this.pullUp(); this.vel.y = 8.5; this.setMode('air'); if (!this.attach(ctl)) this.H.audio.launch(); }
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
    const race = H.hooks && H.hooks.pick(this.com, this.vel, ctl), a = race ? this.onHook(race) : H.hooks ? null : findAnchor(this.sky, this.g.trees, this.com, this.vel, ctl.camFwd, ctl.wish, this.side, fl, this.boosted);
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
    this.L = this.com.distanceTo(this.anchor); this.pivot.copy(this.anchor);
    this.lines[0].shoot(this.poser.hand(this.arm, _b), this.anchor, 280);
    this.setMode('swing'); this.hook = race || null; if (race) H.hooks.caught(race.i);
    this.flip = null; this.stuck = false; this.below = this.com.y < this.anchor.y - 1.5; this.backT = 0; this.risen = false;
    H.audio.thwip(); H.ui.learn('swing'); this.tell('swing');
    return true;
  }
  // off the street (a roof, a wall) in a race: the next hook pulls you up to it in one long leap, over whatever is in the way
  pullUp() {
    const H = this.H, u = H.hooks.up(this.com); if (!u) return; for (const l of this.lines) l.release();
    this.arm = 0; this.lines[0].shoot(this.poser.hand(0, _b), _c.set(u.p.x, u.p.y, u.p.z), 320); this.vel.set(u.v.x, u.v.y, u.v.z); this.com.y += 0.1; this.landing = null; this.extra.identity(); this.dropT = this.drop = 0; this.vaultT = 0.35; this.setMode('air'); this.missCd = 0.25; this.punch = 4; H.audio.launch(); H.audio.zip(); this.tell('pull');
  }
  onHook(q) { _c.subVectors(q.p, this.com); const s = _c.x * Math.cos(this.facing) + _c.z * Math.sin(this.facing); return { p: q.p, n: this._up0 || (this._up0 = new THREE.Vector3()), kind: 'hook', side: Math.abs(s) > 3 ? Math.sign(s) : this.side }; }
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
  // auto: the line let go by itself at the far end (no boost: that is for letting go yourself)
  // letting go now would be: 0 nothing, 1 a good release (past the bottom, rising), 2 a perfect one
  timing() {
    const v = this.vel, x = this.com.x - this.pivot.x, z = this.com.z - this.pivot.z; if (!(v.y > 0.5 && x * v.x + z * v.z > 0 && this.mt > 0.25)) return 0;
    const climb = Math.atan2(v.y, Math.hypot(v.x, v.z)), G = this.hook ? FEEL.hook : FEEL.gold; return climb > G[0] && climb < G[1] && v.length() > G[2] ? 2 : 1;
  }
  release(ctl, auto = false) {
    const H = this.H; this.lines[0].release();
    const v = this.vel, how = auto ? 0 : this.timing(), good = how > 0, perfect = how > 1; this.gold = false; if (good) this.floatT = 1.1; this.row = perfect ? this.row + 1 : 0;
    // the regular suit keeps a chain low and quick among the buildings; Boosted throws you high and far
    const B = this.boosted;
    if (good) {
      const sp = v.length(), g = B ? 1 : clamp((SWING.chain[1] - sp) / (SWING.chain[1] - SWING.chain[0]), 0, 1);   // (the regular suit's chain stops gaining at some 135 km/h)
      v.multiplyScalar(1 + g * (perfect ? (B ? 0.24 : 0.11) : (B ? 0.1 : 0.05))); v.y += perfect ? (B ? 7.5 : 2.6) : (B ? 3 : 1);
      if (!B) { const hz = Math.hypot(v.x, v.z); if (hz > 1) { const k = g * (perfect ? 2.6 : 1.4) / hz; v.x += v.x * k; v.z += v.z * k; } }   // the boost goes forward
    }
    if (v.length() > this.maxV) v.setLength(this.maxV);
    const hk = this.hook; this.setMode('air'); if (hk && H.hooks) H.hooks.let(hk.i, how, v, this.com);   // (none: the race was given up while you hung there)
    H.audio.release(perfect, this.row);
    if (good) this.tell(perfect ? 'perfect' : 'release');
    if (perfect) { this.startFlip(); this.punch = 7; H.ui.perfect((H.hooks && H.hooks.word) || undefined); }   // (a race counts them: races.js letGo)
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
    this.vaultT = 0;
    this.wallN.set(n[0] ?? n.x, 0, n[1] ?? n.z).normalize(); this.wallTop = top;
    this.runUp = clamp(speed * 0.85, 0, 17); this.wallCd = 0; this.vel.set(0, 0, 0);
    this.setMode('wall'); this.H.audio.land(0); this.H.ui.learn('wall'); this.tell('wall', speed);
  }
  room() { return this.com.y - COM - this.floorAt(this.com.x, this.com.z, this.com.y - COM)[0]; }   // metres under your feet
  tell(kind, arg) { const f = this.H.onMove; if (f) f(kind, arg); }
  // ------------------------------------------------------------------ per frame
  update(dt, ctl) {
    const P = this.P, H = this.H;
    P.t += dt; this.mt += dt; this.t += dt;
    P._rayBudget = 1;
    this.zipCd -= dt; this.missCd -= dt; this.vaultT -= dt; this.wallCd -= dt; this.jumpBuf = ctl.jump ? 0.3 : this.jumpBuf - dt;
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
    this.q.slerp(this.qT, 1 - Math.exp(-dt * (this.mode === 'swing' ? 9 : this.mode === 'roof' || this.mode === 'land' ? 16 : 8)));
    _q2.copy(this.q).multiply(this.extra);
    this.drop += (this.dropT - this.drop) * Math.min(1, dt * 10);
    this.slip.multiplyScalar(Math.exp(-dt * 13));
    P.pos.copy(this.com).add(this.slip).y -= COM;
    P.obj.position.set(P.pos.x, P.pos.y - this.drop, P.pos.z);
    P.obj.rotation.set(0, 0, 0);
    P.leanG.quaternion.copy(_q2); P.leanG.position.copy(PIV).sub(_a.copy(PIV).applyQuaternion(_q2));
    this.poser.apply(dt, this.mode === 'roof' ? 22 : this.mode === 'land' ? 16 : 13);
    if (this.lie > 0 && this.mode === 'land') { P.obj.updateMatrixWorld(true); P.obj.position.y -= (this.poser.low() - P.pos.y) * this.lie; }   // (rolling: whatever is lowest touches the ground)
    this.lie = 0;
    if (this.mode === 'swing' && this.lines[0].state !== 'off') { P.obj.updateMatrixWorld(true); this.poser.pointArm(this.arm, this.anchor); }
    if (this.mode === 'zip') { P.obj.updateMatrixWorld(true); this.poser.pointArm(0, this.zipA); this.poser.pointArm(1, this.zipA); }
    // ---- what the rest of the game reads
    const hs = Math.hypot(this.vel.x, this.vel.z);
    P.speed = hs; P.facing = this.facing; P.vy = this.vel.y; P.onGround = this.mode === 'roof' || this.mode === 'land';
    this.speedG = this.vel.length();
    // ---- camera feel
    const sp = this.speedG, C = this.cam, T = this.camT;
    this.punch = Math.max(0, this.punch - dt * 14);
    const flying = this.mode !== 'roof' && this.mode !== 'land';
    T.dist = flying ? 0.7 + smooth(8, 46, sp) * 2.5 + (this.mode === 'swing' ? 0.5 : 0) : 0;   // (not further: you are to stay large on the screen, the wide lens tells the speed)
    T.fov = flying ? smooth(14, 50, sp) * 16 + this.punch : 0;
    T.pitch = flying ? clamp(-this.vel.y * 0.006, -0.1, 0.22) : 0;
    // the camera leans into a turn, a little (not for those who asked their device for less motion)
    const va = hs > 6 && dt > 0 ? Math.atan2(this.vel.x, -this.vel.z) : null; if (va !== null && this.lastA !== null) this.turn += (clamp(wrap(va - this.lastA) / dt, -3, 3) - this.turn) * Math.min(1, dt * 6); else this.turn *= Math.exp(-dt * 6); this.lastA = va;
    T.roll = flying && !CALM ? clamp(this.turn * smooth(8, 26, hs) * -0.062, -FEEL.bank, FEEL.bank) : 0;
    if (this.mode === 'para' || this.mode === 'paraG') { T.dist += 2.4; T.pitch = -0.07; T.fov = 6; }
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
  // move with collisions; returns { land: [floor, block] | null, wall: push result | null, into: how fast you met it }
  move(dt, opt = {}) {
    const v = this.vel, steps = Math.max(1, Math.ceil(v.length() * dt / 0.4)), h = dt / steps;
    let wall = null, land = null, into = 0;
    for (let i = 0; i < steps; i++) {
      this.com.addScaledVector(v, h);
      const x0 = this.com.x, y0 = this.com.y, z0 = this.com.z, feet = y0 - COM;
      const r = this.sky.push(x0, z0, 0.36, feet + 0.08, y0 + 0.75);
      if (r) {
        const far = Math.hypot(r[0] - x0, r[1] - z0), over = r[5] - feet, vn = v.x * r[2] + v.z * r[3];
        // just over the edge of a wall you vaulted, or caught low on a parapet: up over it, not back against it
        if (over < 2.4 && (this.vaultT > 0 || (over < 1.1 && v.y > -12))) {
          if (this.vaultT > 0 && over > 0.5) { this.com.x = r[0]; this.com.z = r[1]; v.y = Math.max(v.y, 6.5); if (far > 0.3) this.hop(x0, y0, z0); }
          else { this.com.y = r[5] + COM + 0.02; this.hop(x0, y0, z0); if (v.y < 0) v.y = 0; }
          continue;
        }
        this.com.x = r[0]; this.com.z = r[1]; wall = r; into = Math.max(into, -vn);
        if (far > 0.6) this.hop(x0, y0, z0);
        if (opt.slide && vn < 0) { v.x -= r[2] * vn; v.z -= r[3] * vn; }
      }
      if (feet < 3.2) { const w = this.bump(feet); if (w && !wall) { wall = w; into = Math.max(into, w[6]); } }
      const at = this.com.y - COM, [fl, b] = this.floorAt(this.com.x, this.com.z, at);   // (a bump may have lifted you)
      if (at <= fl && v.y <= 0.01) { this.com.y = fl + COM; land = [fl, b]; break; }
      if (wall && !opt.slide) break;
      if (at < fl) { const y = this.com.y; this.com.y = fl + COM; if (fl - at > 0.15) this.hop(this.com.x, y, this.com.z); }   // rising into a sloped roof: ride up over it
      if (this.com.y > 420) { this.com.y = 420; if (v.y > 0) v.y = 0; }
    }
    return { land, wall, into };
  }
  // Things that stand on the ground (racks, signs, posts, trunks, small walls), met in flight. They used to take all the
  // speed out of a swing. Now: what is low you skip over, round what is thin you slip, and only a real wall stops you
  // (returned as a wall: the 7th entry is how fast you met it).
  bump(feet) {
    const x = this.com.x, z = this.com.z, v = this.vel, C = this.g.collision, c = C.resolve(x, z, 0.34, Math.max(0, feet)); if (!c[2]) return null;
    const suit = this.H.suit.on && (this.mode === 'air' || this.mode === 'swing');
    let top = 0, size = 0;
    C.near(x, z, (p) => {
      if (p.water || p.h <= feet || x < p.minx - 0.36 || x > p.maxx + 0.36 || z < p.minz - 0.36 || z > p.maxz + 0.36) return;
      top = Math.max(top, p.rec && p.rec.hf ? p.rec.top : p.h); size = Math.max(size, p.maxx - p.minx, p.maxz - p.minz);
    });
    if (suit && top - feet < (Math.hypot(v.x, v.z) > 9 ? 2.4 : 1.2) && this.sky.floor(x, z, top + 3)[0] <= top + 0.1) { this.com.y = top + COM + 0.05; this.hop(x, feet + COM, z); v.y = Math.max(v.y, 2.5); return null; }
    const dx = c[0] - x, dz = c[1] - z, l = Math.hypot(dx, dz); this.com.x = c[0]; this.com.z = c[1]; if (l > 0.5) this.hop(x, this.com.y, z);
    if (l < 1e-4) return null;
    const nx = dx / l, nz = dz / l, vn = v.x * nx + v.z * nz; if (vn >= 0) return null;
    if (suit && size > 1.8 && vn < -3) {   // a wall you can run up?
      const h = this.sky.ray(_a.set(c[0] + nx * 0.3, this.com.y, c[1] + nz * 0.3), _b.set(-nx, 0, -nz), 1.6, this._hit || (this._hit = {}));
      if (h && Math.abs(h.n.y) < 0.3) { if (this.mode === 'swing') { v.x -= nx * vn; v.z -= nz * vn; } return [c[0], c[1], h.n.x, h.n.z, h.b, h.top, -vn]; }
    }
    const sp = Math.hypot(v.x, v.z); v.x -= nx * vn; v.z -= nz * vn;
    if (suit && size <= 1.8) { let t = Math.hypot(v.x, v.z); if (t < 0.5) { v.x = -nz; v.z = nx; t = 1; } const k = sp * 0.95 / t; v.x *= k; v.z *= k; }
    return null;
  }
  // ------------------------------------------------------------------ modes
  updAir(dt, ctl) {
    const H = this.H, suit = H.suit.on, v = this.vel;
    this.diving = suit && ctl.dive && v.y < 3;
    // after a release you hang at the top a moment longer: time to look, and to choose the next line
    this.floatT -= dt; const top = suit && this.floatT > 0 && !this.diving ? 1 - (1 - FEEL.float) * (1 - smooth(FEEL.floatV * 0.5, FEEL.floatV, Math.abs(v.y))) : 1;
    v.y -= GRAV * dt * (this.diving ? 1.7 : top);
    if (this.diving) { const hs = Math.hypot(v.x, v.z); v.y = Math.max(v.y, -78); if (hs > 2) { v.x *= 1 - 0.3 * dt; v.z *= 1 - 0.3 * dt; } }
    else v.y = Math.max(v.y, -56);
    this.steer(dt, ctl, suit ? 1 : 0.3);
    this.drag(dt);
    if (!suit && this.chute && ctl.jump && v.y < 4) return this.openPara();   // out of a cannon: the glider again
    if (suit) {
      if (ctl.swingPress || (ctl.swingHeld && this.mt > 0.18 && this.missCd <= 0)) {
        // nothing to swing from up here: the regular suit glides instead (and keeps looking)
        const canGlide = !this.boosted && !H.hooks && v.y < 4 && this.com.y - COM - this.floorAt(this.com.x, this.com.z, this.com.y - COM)[0] > 2.5;
        if (this.attach(ctl, ctl.swingPress && !canGlide && !H.hooks)) return this.updSwing(0, ctl);
        if (canGlide && ctl.swingHeld) return this.startGlide();
      }
      if (ctl.jump && this.zipCd <= 0) this.webZip(ctl);
      if (ctl.launch && H.target) { this.pointLaunch(H.target); return; }
    }
    const r = this.move(dt);
    if (r.land) return this.touchDown(r.land);
    if (r.wall) return this.hitWall(r.wall);
    if (suit) this.unpin(dt, ctl);
    // pose + facing
    const hd = this.heading(_h);
    if (this.flip) this.poser.tuck();
    else if (this.zipVis > 0) { this.zipVis -= dt; this.poser.zip(this.t); }
    else if (this.diving && this.room() > -v.y * 0.4) this.poser.dive();
    else this.poser.air(clamp(v.y / 9, -1, 1), this.t, suit ? 0 : 0.7);
    const hs = Math.hypot(v.x, v.z);
    if (this.diving && this.room() > -v.y * 0.4) {   // head first, along the way you fall; feet down again in time for the ground
      const th = Math.min(2.7, Math.atan2(hs, v.y)), c = Math.cos(th), s = Math.sin(th);
      _a.copy(UP).multiplyScalar(c).addScaledVector(hd, s); _b.copy(hd).multiplyScalar(c).addScaledVector(UP, -s); this.orient(_a, _b, this.qT);
    }
    else { _a.copy(UP).addScaledVector(hd, clamp(hs * 0.012, 0, 0.45) - (v.y < -8 ? 0.15 : 0)); this.orient(_a, hd, this.qT); }
  }
  updSwing(dt, ctl) {
    const H = this.H, v = this.vel, line = this.lines[0], A = this.pivot;
    if (!ctl.swingHeld && this.mt > 0.06) return this.release(ctl);
    if (dt <= 0) return;
    const engaged = line.attached || line.state === 'off', n = Math.max(1, Math.ceil(dt / SWING.step));
    let wall = null, into = 0, land = null;
    for (let i = 0; i < n; i++) {
      this.swingStep(dt / n, ctl, engaged);
      const r = this.move(dt / n, { slide: true });
      if (r.wall && r.into >= into) { wall = r.wall; into = r.into; }
      if (r.land) land = r.land;
    }
    if (land) {
      if (land[0] > 0.5 && v.length() < 9) return this.touchDown(land);   // set down on a roof
      if (v.y < 0) v.y = 0;                                               // skimming: run along it, still on the line
    }
    // into a wall: run up it (and so does hanging dead against one and pushing into it)
    if (wall && (into > (this.mt > 0.2 ? 3 : 8) || (this.mt > 0.3 && v.length() < 3 && -(ctl.wish.x * wall[2] + ctl.wish.z * wall[3]) > 0.3))) {
      line.release(); return this.enterWall([wall[2], wall[3]], wall[5], Math.max(Math.hypot(into, v.x, v.z), v.y));
    }
    this.unpin(dt, ctl); this.gold = engaged && this.timing() > 1; this.skim(dt);
    _r.subVectors(this.com, A); const dist = _r.length();
    if (dist < 1.5) return this.release(ctl);
    if (engaged && !this.clearLine(this.com.distanceTo(this.anchor))) return this.release(ctl);
    const away = _r.x * v.x + _r.z * v.z > 0, hs = Math.hypot(v.x, v.z);
    // over the top of the anchor, or past one you never got below: let go
    if (engaged && this.mt > 0.3 && away && (this.below ? this.com.y > A.y - 0.6 : dist > (this.hook ? 40 : 6))) return this.release(ctl);
    // the far end of the swing: with the stick forward the line lets go there and the next one is looked for, so just
    // holding on works; without it you swing back and forth
    if (away && v.y > 1.5) this.risen = true; else if (!away) this.risen = false;
    this.backT = away && this.risen && this.below && (hs < SWING.end || v.y < 0 || v.y > SWING.steep * hs || v.x * ctl.wish.x + v.z * ctl.wish.z < 0) ? this.backT + dt : 0;
    if (this.backT > 0.03 && this.mt > 0.45 && ctl.ay > 0.25) { v.y = Math.max(v.y, 4.5); this.missCd = 0.12; return this.release(ctl, true); }
    if (this.mt > 12) return this.release(ctl);
    // pose: along the rope, facing the way you swing (and still that way on the way back)
    const hd = this.swingHeading(dt, _h);
    const fwd = clamp(((v.x * hd.x + v.z * hd.z >= 0 ? v.y : -v.y) / Math.max(4, v.length())) * 1.6, -1, 1);
    this.poser.swing(fwd, this.t, this.arm);
    _a.subVectors(this.anchor, this.com).normalize();
    const taut = engaged && this.below && dist > this.L - 0.4 ? 1 : 0.35;
    _b.copy(UP).lerp(_a, (engaged ? 0.85 : 0.3) * taut * clamp((A.y - this.com.y + 1) / 3, 0.15, 1));
    this.orient(_b, hd, this.qT);
  }
  // low and fast over the ground: leaves and dust fly up behind you
  skim(dt) {
    const v = this.vel, hs = Math.hypot(v.x, v.z); if (hs < FEEL.skim[1] || (this.skimT -= dt) > 0) return; const room = this.room(); if (room > FEEL.skim[0]) return; this.skimT = 0.05;
    const y = this.com.y - COM - room, F = this.g.fun, back = 0.5 / hs, x = this.com.x - v.x * back, z = this.com.z - v.z * back; this.H.fx.puff('dust', x, y + 0.15, z, { speed: 1.6, up: 0.7, life: 0.7, size: 0.5, alpha: 0.3, color: '#cbbfa6' });
    if (F && F.fx && y < 0.5 && this.g.surface && this.g.surface.kind(x, z) === 'grass') F.fx.burst('leaf', x, y + 0.2, z, 2, { speed: 2.4, up: 1.3 });
  }
  // one short step of the pendulum: speeds only (move() does the moving, so nothing is ever pulled through a wall)
  swingStep(h, ctl, engaged) {
    const v = this.vel, A = this.pivot; v.y -= (this.hook && !this.below ? FEEL.haul : GRAV) * h; if (engaged) this.sidle(h, ctl);
    const rn = _r.subVectors(this.com, A), d = rn.length() || 1; rn.divideScalar(d);
    if (!this.below && this.com.y < A.y - 1.5) { this.below = true; this.L = d; }   // (a catch from above: free until you are under it)
    const on = engaged && this.below;
    if (!on) this.steer(h, ctl, 1);
    else {
      const hk = this.hook; if (hk) { const w = (FEEL.wind + Math.max(0, this.L - hk.len) * FEEL.windMore) * h; this.L += clamp(hk.len - this.L, -w, w); }   // (a race's line: to its own length, in or out)
      else if (d < this.L) this.L = Math.max(3.5, d);                      // the line takes up its own slack
      const tug = this.mt < 0.4 && !hk ? SWING.tug : 0;
      if (tug) this.L = Math.max(3.5, this.L - tug * h);
      // pump along the swing (more holding forward), and steer the swing plane with the stick
      _a.copy(v).addScaledVector(rn, -v.dot(rn)); let vt = _a.length();
      if (vt > 1) v.addScaledVector(_a.divideScalar(vt), (3.5 + 6 * Math.max(0, ctl.ay)) * (this.boosted ? 1.45 : 1) * h * (vt < (this.boosted ? 44 : 30) ? 1 : 0.3));
      const w = ctl.wish;
      if (Math.hypot(w.x, w.z) > 0.05) { _b.set(w.x, 0, w.z).addScaledVector(rn, -(w.x * rn.x + w.z * rn.z)); v.addScaledVector(_b, 9 * h); }
      // the line: pulls only. It brings the speed away from the anchor to nothing within its stretch; most of what it
      // stops comes back along the swing, so a long fall turns into a fast swing instead of a dead stop
      const over = d - this.L, vr = v.dot(rn), want = over > 0 ? -Math.min(14, over * 8) : 0;
      if (over > -0.02 && vr > want) {
        const room = Math.max(0.4, SWING.stretch - over), dv = Math.min(vr - want, Math.max(SWING.pull, vr > 0 ? vr * vr / (2 * room) : 0) * h);
        v.addScaledVector(rn, -dv);
        if (vr > 1.5) {
          _a.copy(v).addScaledVector(rn, -v.dot(rn)); vt = _a.length();
          if (vt < 1) { this.heading(_a); _a.addScaledVector(rn, -_a.dot(rn)); vt = 0; }
          const v1 = Math.max(0, vr - dv), vt2 = Math.min(this.maxV, Math.sqrt(vt * vt + SWING.keep * (vr * vr - v1 * v1)));
          v.addScaledVector(_a.normalize(), vt2 - vt);
        }
        if (!this.stuck) { this.stuck = true; this.H.audio.stick(); }
      }
    }
    // the ground (or a roof) coming up: the fall is turned forwards above it
    if (v.y < 0) {
      const fl = this.floorAt(this.com.x + v.x * 0.06, this.com.z + v.z * 0.06, this.com.y - COM)[0], room = this.com.y - COM - fl - SWING.skim;
      const lim = -Math.sqrt(2 * SWING.brake * Math.max(0, room)) - 0.4;
      if (v.y < lim) {
        const hs = Math.hypot(v.x, v.z), hs2 = Math.min(this.maxV, Math.sqrt(hs * hs + SWING.keep * (v.y * v.y - lim * lim)));
        if (hs > 0.5) { v.x *= hs2 / hs; v.z *= hs2 / hs; } else { this.heading(_a); v.x += _a.x * hs2; v.z += _a.z * hs2; }
        v.y = lim;
      }
    }
    this.drag(h, 0.0008);
  }
  // A line off to one side would carry you round in a circle, away from where you are heading. So the point the swing
  // turns about slides over towards the line you are steering along (most of the way, in about half a second): every
  // swing goes where the stick points, whichever side of the street it hangs from.
  sidle(h, ctl) {
    const w = ctl.wish, wl = Math.hypot(w.x, w.z), A = this.anchor, B = this.pivot; if (wl < 0.3) return;
    const x = -w.z / wl, z = w.x / wl, lat = (A.x - this.com.x) * x + (A.z - this.com.z) * z, now = (B.x - this.com.x) * x + (B.z - this.com.z) * z;
    const d = (lat * (1 - SWING.sidle) - now) * (1 - Math.exp(-h * 3)); B.x += x * d; B.z += z * d;
  }
  // Is the line still free? A building between you and the anchor: the line bends round its edge, which is the new
  // anchor (what lies beyond is behind the building). False when there is no edge to hang from.
  clearLine(dist) {
    const A = this.anchor; if (dist < 3) return true;
    _a.subVectors(A, this.com).divideScalar(dist);
    const hit = this.sky.ray(this.com, _a, dist - 1.1, this._hit || (this._hit = {})); if (!hit) return true;
    const y = hit.top + 0.08; if (!this.below) return false;
    if (y - hit.p.y > 5 || y < this.com.y + 2.5 || hit.t < 3) return false;
    A.set(hit.p.x + hit.n.x * 0.12, y, hit.p.z + hit.n.z * 0.12); this.anchorKind = 'edge'; this.pivot.copy(A); this.L = this.com.distanceTo(A); this.lines[0].bend(A);
    return true;
  }
  // Wedged between things on the ground (café tables, a tree and its bench) and going nowhere: a hop out through the
  // nearest gap to the way you are steering.
  unpin(dt, ctl) {
    const v = this.vel, C = this.g.collision, x = this.com.x, z = this.com.z, feet = this.com.y - COM, w = ctl.wish, O = this.pinP;
    if (feet > 3 || (x - O.x) ** 2 + (z - O.z) ** 2 > 0.36 || Math.hypot(w.x, w.z) < 0.3) { O.set(x, 0, z); this.pinT = 0; return; }
    if (C.resolve(x, z, 0.4, Math.max(0, feet))[2]) this.pinT += dt;
    if (this.pinT < 0.3) return; this.pinT = 0;
    const a0 = Math.atan2(w.x, w.z);
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, sx = Math.sin(a), sz = Math.cos(a); let free = true;
      for (const d of [0.5, 1, 1.5, 2.1]) if (C.resolve(x + sx * d, z + sz * d, 0.3, feet + 0.6)[2]) { free = false; break; }
      if (free) { v.x = sx * 8; v.z = sz * 8; v.y = Math.max(v.y, 5); return; }
    }
    v.y = Math.max(v.y, 15);   // (shut in all round: over it)
  }
  // which way you face on the line: along the swing, and still that way as it takes you back
  swingHeading(dt, out) {
    const v = this.vel, hs = Math.hypot(v.x, v.z);
    if (hs > 1.5) {
      const a = Math.atan2(v.x, -v.z), d = wrap(a - this.facing);
      if (Math.abs(d) < 1.9 || this.mt < 0.1) this.facing = wrap(this.facing + d * (1 - Math.exp(-dt * 10)));
    }
    return out.set(Math.sin(this.facing), 0, -Math.cos(this.facing));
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
        this.com.set(to.x, to.y + COM, to.z); this.hop(this.com.x, to.y, this.com.z); this.vaultT = VAULT; this.vel.copy(hd).multiplyScalar(17); this.vel.y = 17.5;
        this.setMode('air'); this.startFlip(); this.punch = 9; H.audio.launch(); H.ui.perfect('Launch!'); this.cam.shake = 0.15; this.tell('launch');
        return;
      }
      const x0 = this.com.x, y0 = this.com.y, z0 = this.com.z;
      this.com.copy(this.zipB).y += COM; this.vel.set(d.x, 0, d.z).setLength(2);
      const [fl] = this.floorAt(this.com.x, this.com.z, this.com.y - COM + 0.5); this.com.y = fl + COM; this.hop(x0, y0, z0);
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
      v.copy(n).multiplyScalar(9.5).addScaledVector(_a, 4); v.y = 8.5; this.wallCd = 0.2;
      this.setMode('air'); if (Math.random() < 0.6) this.startFlip(); H.audio.launch(); this.tell('kick'); return;
    }
    if (H.hooks && (ctl.swingPress || (ctl.swingHeld && this.mt > 0.3))) { this.com.addScaledVector(n, 0.3); this.pullUp(); return; }
    if (ctl.swingPress) { v.copy(n).multiplyScalar(6); v.y = 7; this.setMode('air'); this.attach(ctl); return; }
    if (ctl.dive) { v.copy(n).multiplyScalar(2.5); this.setMode('air'); return; }
    this.com.addScaledVector(v, dt);
    // stay on the wall (it may turn a corner), or fall off where it ends
    _a.copy(this.com).addScaledVector(n, 0.3); _b.copy(n).negate();
    const hit = this.sky.ray(_a, _b, 1.6);
    if (hit && Math.abs(hit.n.y) < 0.3) { n.copy(hit.n); n.y = 0; n.normalize(); this.com.x = hit.p.x + n.x * 0.42; this.com.z = hit.p.z + n.z * 0.42; this.wallTop = hit.top; }
    else if (this.com.y - COM > this.wallTop - 1.6) { this.vault(); return; }
    else { this.vel.copy(n).multiplyScalar(1.5); this.wallCd = 0.4; this.setMode('air'); return; }
    if (this.com.y + 0.5 > this.wallTop) { this.vault(); return; }   // over the top
    if (this.com.y - COM <= 0.02 && vu <= 0) { this.com.y = COM; v.set(0, 0, 0); this.toGround(); return; }
    this.ph += Math.hypot(vu, vs) * dt * 2.4;
    this.facing = Math.atan2(-n.x, n.z);
    this.poser.crawl(this.ph, Math.abs(vu) + Math.abs(vs) > 0.4);
    _a.copy(UP).addScaledVector(n, this.runUp > 2 ? -0.18 : 0.05);
    this.orient(_a, _b.copy(n).negate(), this.qT);
  }
  vault() {
    const n = this.wallN; this.vel.copy(n).multiplyScalar(-Math.max(4.5, this.runUp * 0.8)); this.vel.y = 6.5; this.vaultT = VAULT;
    this.com.addScaledVector(n, -0.2); this.setMode('air'); this.H.audio.launch(); this.tell('vault');
    if (Math.random() < 0.5) this.startFlip();
  }
  updRoof(dt, ctl) {
    if (this.still) ctl = STILL;   // (a race's countdown, on a roof's edge)
    const H = this.H, suit = H.suit.on, v = this.vel, P = this.P;
    if (H.hooks && (ctl.swingPress || (ctl.swingHeld && this.mt > 0.15))) { this.pullUp(); return; }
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
    this.landing = { kind, t: 0, dur, roof, vy, hs, from: this.extra.clone() };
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
    const L = this.landing, H = this.H, v = this.vel; L.t += dt; if (H.hooks && (ctl.swingHeld || ctl.swingPress) && L.t > 0.3) { this.pullUp(); return; }
    const u = clamp(L.t / L.dur, 0, 1);
    // slide along whatever speed is left
    const fr = L.kind === 'roll' ? Math.max(4.8, (L.hs - (H.suit.on ? 11 : 7)) / L.dur) / 4 : L.kind === 'face' ? 5 : L.kind === 'tumble' ? 2.4 : 8;
    const hs = Math.hypot(v.x, v.z); if (hs > 0) { const ns = Math.max(0, hs - fr * dt * (L.kind === 'roll' ? 4 : hs)); v.x *= ns / hs; v.z *= ns / hs; }
    const x0 = this.com.x, z0 = this.com.z;
    this.com.x += v.x * dt; this.com.z += v.z * dt;
    const r = this.sky.push(this.com.x, this.com.z, 0.36, this.com.y - COM + 0.3, this.com.y + 0.5);
    if (r) {
      const vn = -(v.x * r[2] + v.z * r[3]), x1 = this.com.x, z1 = this.com.z; this.com.x = r[0]; this.com.z = r[1];
      if (Math.hypot(r[0] - x1, r[1] - z1) > 0.5) this.hop(x1, this.com.y, z1);
      // rolled up to a wall still fast and pushing on: up it you go
      if (H.suit.on && L.kind !== 'hero' && vn > 6 && ctl.ay > 0.3) { this.extra.identity(); this.dropT = this.drop = 0; this.landing = null; return this.enterWall([r[2], r[3]], r[5], vn); }
      if (vn > 0) { v.x += r[2] * vn; v.z += r[3] * vn; }
    }
    if (this.com.y - COM < 3) { const c = this.g.collision.resolve(this.com.x, this.com.z, 0.34, 0); if (c[2]) { const x1 = this.com.x, z1 = this.com.z; this.com.x = c[0]; this.com.z = c[1]; if (Math.hypot(c[0] - x1, c[1] - z1) > 0.5) this.hop(x1, this.com.y, z1); } }
    if (L.roof) {   // slid off the roof edge
      const y = this.com.y, [fl] = this.floorAt(this.com.x, this.com.z, y - COM + 0.3);
      if (fl > y - COM - 0.4) { this.com.y = fl + COM; if (Math.abs(this.com.y - y) > 0.1) this.hop(this.com.x, y, this.com.z); }   // (up and down the slope of it)
      else { this.extra.identity(); this.dropT = 0; this.landing = null; this.setMode('air'); return; }
    }
    void x0; void z0;
    const hd = this.heading(_h);
    this.orient(UP, hd, this.qT);
    const k = L.kind;
    if (k === 'soft') { this.poser.crouch(Math.sin(Math.PI * u) * clamp(L.vy / 14, 0.35, 1)); this.dropT = 0; }
    else if (k === 'roll') {
      this.poser.tuck(); this.dropT = 0; this.lie = Math.min(1, 6 * Math.min(u, 1 - u));
      this.extra.setFromAxisAngle(XA, Math.PI * 2 * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2));
      if (u > 0.85) this.poser.crouch(0.4);
    } else if (k === 'hero') {
      const rise = smooth(0.5, 1, u); this.poser.hero(rise); this.dropT = 0;
      if (L.t < dt * 1.5) this.poser.snap();
    } else if (k === 'face' || k === 'tumble') {
      const down = k === 'face' ? smooth(0, 0.18, u) : 1, up = smooth(0.72, 0.95, u);
      if (k === 'tumble' && u < 0.45) {   // two cartwheeling rolls along the ground
        const w = u / 0.45; this.poser.tuck(); this.dropT = 0; this.lie = 1;
        this.extra.setFromAxisAngle(XA, Math.PI * 4 * (1 - Math.pow(1 - w, 2)));
      } else if (u < 0.72) {
        this.poser.splayed(this.t); this.extra.setFromAxisAngle(XA, Math.PI / 2 * down); this.dropT = 0.78 * down;
        if (Math.random() < dt * 9) { const a = this.t * 6; H.fx.puff('spark', this.com.x + Math.cos(a) * 0.4, this.com.y - 0.55 + 0.3, this.com.z + Math.sin(a) * 0.4, { speed: 0.5, life: 0.6, color: '#ffe680', size: 0.3 }); }
      } else {
        this.poser.dazed(this.t); this.extra.slerp(_q.identity(), up); this.dropT = 0.78 * (1 - up) * 0.4;
        if (u > 0.9) this.poser.crouch(0.3);
      }
    } else if (k === 'dazed') { this.poser.dazed(this.t); this.dropT = 0; if (u > 0.85) this.poser.crouch(0.3); }
    if (L.from && k !== 'face' && k !== 'tumble') {   // (caught in the middle of a flip: out of it over a few frames)
      if (k !== 'roll') this.extra.identity();
      const w = smooth(0, 0.16, L.t); if (w < 1) { _q.copy(this.extra); this.extra.copy(L.from).slerp(_q, w); }
    }
    if (u >= 1) {
      this.extra.identity(); this.dropT = 0; this.landing = null;
      if (L.roof) { this.setMode('roof'); return; }
      this.com.y = COM; this.toGround();
    }
  }
  hitWall(w) {
    const H = this.H, v = this.vel, into = -(v.x * w[2] + v.z * w[3]);
    if (H.suit.on && this.mode !== 'guided') {
      if (into > (this.wallCd > 0 ? 6 : 0.5) || this.mode === 'ball') return this.enterWall([w[2], w[3]], w[5], Math.max(Math.hypot(v.x, v.z), v.y));
    }
    if (!H.suit.on && into > 11 || this.mode === 'ball') return this.splat(w);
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
    if (L0.state !== 'off') L0.update(dt, L0.state === 'snap' || L0.state === 'miss' && L0.p >= 1 ? null : h0, cam, t, this.gold && this.mode === 'swing');
    if (L1.state !== 'off') { const h1 = this.poser.char ? this.poser.hand(this.mode === 'zip' ? 1 : this.P.char.arms.findIndex(x => x.s < 0), _b) : null; L1.update(dt, L1.state === 'snap' ? null : h1, cam, t); if (this.mode !== 'zip' && L1.state === 'hold' && L1.t > 0.08) L1.release(); }
    if (L0.state === 'hold' && this.mode !== 'swing' && this.mode !== 'zip') L0.release();
    if (this.poser.char) {
      this.wings.update(dt, P.char, this.poser);
      if (this.canopy.state !== 'off') this.canopy.update(dt, this.com, this.facing, this.turnRate, [this.poser.hand(0, new THREE.Vector3()), this.poser.hand(1, new THREE.Vector3())]);
    }
  }
}
