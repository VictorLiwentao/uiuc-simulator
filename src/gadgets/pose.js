// Procedural poses for flying, swinging and landing, on the shared character handles. Each frame a pose sets target
// angles; the Poser eases every joint toward its target (quaternion slerp), so switching from a swing to a flip to a
// landing blends instead of popping. The arm holding a web line is aimed at its anchor by pointArm() after the pose.
//
// Conventions (the model faces +z): arms hang along -y from the shoulder; sh.x < 0 swings an arm forward and up, a
// positive sh.z (times the arm's side s) lifts it out sideways; el.x < 0 bends the elbow. Legs: hip.x < 0 lifts the
// thigh forward, knee.x > 0 bends the knee back, hip.z (times s) spreads the legs.
import * as THREE from 'three';

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);

export class Poser {
  constructor() { this.char = null; this.T = new Map(); this.hy = 0; this.hyT = 0; this.hips0 = 0.95; }
  bind(char) {
    if (this.char === char && this.hips === char.hips) return;   // (a rebuilt body has new bones)
    this.char = char; this.hips = char.hips; this.T.clear(); this.hips0 = char.rig ? char.rig.d.rig.hips.y : 0.95; this.hy = 0;   // (how high this body's hips stand)
    const all = [char.hips, char.chest, char.head];
    for (const a of char.arms) all.push(a.sh, a.el);
    for (const l of char.legs) all.push(l.hip, l.knee, l.foot);
    for (const o of all) this.T.set(o, new THREE.Quaternion().copy(o.quaternion));
  }
  set(o, x = 0, y = 0, z = 0, order = 'XYZ') { const q = this.T.get(o); if (q) q.setFromEuler(_e.set(x, y, z, order)); }
  // start blending from wherever the joints are now (call when taking over from another animation)
  sync() { for (const [o, q] of this.T) q.copy(o.quaternion); this.hy = this.char ? this.char.hips.position.y - this.hips0 : 0; }
  apply(dt, rate = 14) {
    const k = 1 - Math.exp(-dt * rate);
    for (const [o, q] of this.T) o.quaternion.slerp(q, k);
    this.hy += (this.hyT - this.hy) * k;
    if (this.char) this.char.hips.position.y = this.hips0 + this.hy;
  }
  // targets from another animation (the character's own walk cycle): run fn, keep what it set as targets, then put
  // the joints back so apply() blends there
  capture(fn) {
    const saved = this._saved || (this._saved = new Map());
    for (const [o] of this.T) { let q = saved.get(o); if (!q) saved.set(o, q = new THREE.Quaternion()); q.copy(o.quaternion); }
    const hy = this.char.hips.position.y;
    fn();
    for (const [o, q] of this.T) { q.copy(o.quaternion); o.quaternion.copy(saved.get(o)); }
    this.hyT = this.char.hips.position.y - this.hips0; this.char.hips.position.y = hy;
  }
  snap() { for (const [o, q] of this.T) o.quaternion.copy(q); this.hy = this.hyT; if (this.char) this.char.hips.position.y = this.hips0 + this.hy; }
  // ------------------------------------------------------------------ poses (targets only)
  base() { const C = this.char; this.hyT = 0; this.set(C.hips); this.set(C.chest); this.set(C.head); for (const a of C.arms) { this.set(a.sh); this.set(a.el); } for (const l of C.legs) { this.set(l.hip); this.set(l.knee); this.set(l.foot); } }
  // hanging on a line. fwd: -1 swinging back .. 1 swinging forward; t: time; armIdx: the arm on the line
  swing(fwd, t, armIdx) {
    const C = this.char; this.base();
    const k = (fwd + 1) / 2;
    this.set(C.chest, -0.12 - 0.1 * k, 0, 0); this.set(C.head, -0.25, 0, 0);
    C.arms.forEach((a, i) => {
      if (i === armIdx) return;
      this.set(a.sh, -0.35 + 0.25 * Math.sin(t * 2.2), 0, a.s * (1.15 + 0.1 * Math.sin(t * 3))); this.set(a.el, -0.55);
    });
    for (const l of C.legs) {
      const lead = l.s > 0 ? 1 : 0;
      this.set(l.hip, 0.3 - 1.05 * k - 0.15 * lead, 0, l.s * 0.06); this.set(l.knee, 1.25 - 0.85 * k + 0.45 * lead); this.set(l.foot, 0.25);
    }
  }
  // free flight: rising (up 1) to spread falling (up -1); flail adds panic
  air(up, t, flail = 0) {
    const C = this.char; this.base();
    const r = Math.max(0, up), f = Math.max(0, -up);
    this.set(C.chest, 0.15 * r - 0.1 * f, 0, 0); this.set(C.head, -0.15 - 0.2 * f, 0, 0);
    for (const a of C.arms) {
      const fl = flail * Math.sin(t * 13 + a.s * 1.7);
      this.set(a.sh, -0.6 * r - 0.25 * f + fl * 0.6, 0, a.s * (0.5 * r + 1.75 * f + fl * 0.3)); this.set(a.el, -0.9 * r - 0.35 * f);
    }
    for (const l of C.legs) {
      const lead = l.s > 0 ? 1 : 0, fl = flail * Math.sin(t * 12 + l.s * 2);
      this.set(l.hip, (-0.9 * lead + 0.1) * r + 0.2 * f + fl * 0.45, 0, l.s * 0.32 * f); this.set(l.knee, (1.4 * lead + 0.3) * r + 0.7 * f + Math.abs(fl) * 0.4); this.set(l.foot, 0.3);
    }
  }
  dive() {
    const C = this.char; this.base();
    this.set(C.chest, -0.1); this.set(C.head, -0.75);
    for (const a of C.arms) { this.set(a.sh, 0.35, 0, a.s * 0.28); this.set(a.el, -0.15); }
    for (const l of C.legs) { this.set(l.hip, 0.08, 0, l.s * 0.04); this.set(l.knee, 0.12); this.set(l.foot, 0.6); }
  }
  // the lowest point of the body (its matrices are up to date)
  low() {
    const C = this.char; let y = 1e9; const at = (o, r, dy = 0, dz = 0) => { y = Math.min(y, _p.set(0, dy, dz).applyMatrix4(o.matrixWorld).y - r); };
    at(C.hips, 0.12); at(C.chest, 0.13); at(C.head, 0.11, 0.1);
    for (const a of C.arms) { at(a.sh, 0.06); at(a.el, 0.045); }
    for (const l of C.legs) { at(l.knee, 0.055); at(l.foot, 0.02, -0.06, -0.03); at(l.foot, 0.02, -0.06, 0.15); }
    return y;
  }
  tuck() {
    const C = this.char; this.base(); this.hyT = 0.1;
    this.set(C.chest, 0.55); this.set(C.head, 0.35);
    for (const a of C.arms) { this.set(a.sh, -1.0, 0, a.s * 0.2); this.set(a.el, -1.7); }
    for (const l of C.legs) { this.set(l.hip, -2.0, 0, l.s * 0.08); this.set(l.knee, 2.3); this.set(l.foot, 0.3); }
  }
  // both hands reaching for a point-launch target
  zip(t) {
    const C = this.char; this.base();
    this.set(C.chest, 0.05); this.set(C.head, -0.3);
    for (const a of C.arms) { this.set(a.sh, -2.5, 0, a.s * 0.18); this.set(a.el, -0.1); }
    for (const l of C.legs) { this.set(l.hip, 0.35 + 0.1 * Math.sin(t * 9 + l.s), 0, l.s * 0.08); this.set(l.knee, 0.7); this.set(l.foot, 0.4); }
  }
  // on a wall, facing it: hands and feet walk up it in turn (ph advances with distance climbed)
  crawl(ph, moving) {
    const C = this.char; this.base(); this.hyT = -0.12;
    const s = Math.sin(ph), m = moving ? 1 : 0.25;
    this.set(C.chest, 0.2); this.set(C.head, -0.45);
    for (const a of C.arms) { const o = a.s > 0 ? s : -s; this.set(a.sh, -2.35 + 0.55 * o * m, 0, a.s * 0.55); this.set(a.el, -1.0 - 0.3 * o * m); }
    for (const l of C.legs) { const o = l.s > 0 ? -s : s; this.set(l.hip, -1.0 + 0.55 * o * m, 0, l.s * 0.42); this.set(l.knee, 1.55 - 0.35 * o * m); this.set(l.foot, -0.3); }
  }
  // the three-point landing: front knee up, back knee down, a fist on the ground, the other arm swept back
  hero(rise) {
    const C = this.char; this.base(); this.hyT = -0.5 * (1 - rise);
    this.set(C.chest, 0.65 * (1 - rise) + 0.05); this.set(C.head, 0.25 - 0.6 * rise);
    C.arms.forEach((a, i) => {
      if (i === 1) { this.set(a.sh, -0.55 * (1 - rise), 0, a.s * 0.18); this.set(a.el, -0.15); }
      else { this.set(a.sh, 0.7 * (1 - rise), 0, a.s * (0.95 * (1 - rise) + 0.1)); this.set(a.el, -0.3); }
    });
    C.legs.forEach((l, i) => {
      if (i === 0) { this.set(l.hip, -1.35 * (1 - rise), 0, l.s * 0.12); this.set(l.knee, 1.45 * (1 - rise)); this.set(l.foot, 0.1); }
      else { this.set(l.hip, 0.55 * (1 - rise), 0, l.s * 0.1); this.set(l.knee, 2.1 * (1 - rise)); this.set(l.foot, 0.7 * (1 - rise)); }
    });
  }
  crouch(k) {
    const C = this.char; this.base(); this.hyT = -0.32 * k;
    this.set(C.chest, 0.45 * k); this.set(C.head, -0.3 * k);
    for (const a of C.arms) { this.set(a.sh, -0.6 * k, 0, a.s * 0.25 * k); this.set(a.el, -0.7 * k); }
    for (const l of C.legs) { this.set(l.hip, -1.1 * k, 0, l.s * 0.1 * k); this.set(l.knee, 1.75 * k); this.set(l.foot, -0.5 * k); }
  }
  // cannon flight: arms and legs flung wide and windmilling
  starfish(t, panic = 1) {
    const C = this.char; this.base();
    this.set(C.chest, -0.15); this.set(C.head, -0.45 + 0.1 * Math.sin(t * 9));
    for (const a of C.arms) { const w = Math.sin(t * 14 + a.s * 1.3) * panic; this.set(a.sh, -0.5 + 0.7 * w, 0, a.s * (1.9 + 0.35 * Math.cos(t * 11 + a.s))); this.set(a.el, -0.3 - 0.3 * Math.abs(w)); }
    for (const l of C.legs) { const w = Math.sin(t * 12 + l.s * 2.1) * panic; this.set(l.hip, 0.45 * w, 0, l.s * (0.5 + 0.2 * Math.cos(t * 10 + l.s))); this.set(l.knee, 0.35 + 0.45 * Math.abs(w)); this.set(l.foot, 0.2); }
  }
  // the suit's glide (the body is laid prone by the caller): arms out wide to stretch the wing panels, legs together
  glide(t, bank = 0) {
    const C = this.char; this.base();
    this.set(C.chest, -0.08, 0, bank * 0.25); this.set(C.head, -0.8, 0, 0);
    for (const a of C.arms) { const w = 0.04 * Math.sin(t * 7 + a.s); this.set(a.sh, 0.12 + w, 0, a.s * (1.42 + bank * a.s * 0.18)); this.set(a.el, -0.06); }
    for (const l of C.legs) { this.set(l.hip, 0.12, 0, l.s * 0.14); this.set(l.knee, 0.12 + 0.06 * Math.sin(t * 5 + l.s)); this.set(l.foot, 0.55); }
  }
  // hanging under the paraglider: hands up on the brake toggles (pull = lean into a turn), legs out in the harness
  para(t, turn = 0) {
    const C = this.char; this.base(); this.hyT = -0.08;
    this.set(C.chest, -0.12, 0, -turn * 0.12); this.set(C.head, -0.12, turn * 0.25, 0);
    for (const a of C.arms) { const pull = Math.max(0, a.s * turn); this.set(a.sh, -2.75 + pull * 0.7, 0, a.s * (0.42 - pull * 0.12)); this.set(a.el, -0.55 - pull * 0.35); }
    for (const l of C.legs) { const k = Math.sin(t * 1.7 + l.s * 0.8); this.set(l.hip, -1.05 + 0.12 * k, 0, l.s * 0.1); this.set(l.knee, 0.95 - 0.15 * k); this.set(l.foot, 0.25); }
  }
  // flat on your face (the body is laid down by the caller), limbs splayed and twitching
  splayed(t) {
    const C = this.char; this.base();
    this.set(C.chest, 0); this.set(C.head, -0.6 + 0.1 * Math.sin(t * 3));
    for (const a of C.arms) { this.set(a.sh, -1.4, 0, a.s * (1.3 + 0.08 * Math.sin(t * 7 + a.s))); this.set(a.el, -0.2); }
    for (const l of C.legs) { this.set(l.hip, 0.05, 0, l.s * 0.3); this.set(l.knee, 0.2 + 0.25 * Math.max(0, Math.sin(t * 6 + l.s))); this.set(l.foot, 0.9); }
  }
  // stuck to a wall like a dropped pancake
  pancake(t) {
    const C = this.char; this.base();
    this.set(C.head, -0.2);
    for (const a of C.arms) { this.set(a.sh, -0.25, 0, a.s * (2.3 + 0.06 * Math.sin(t * 8))); this.set(a.el, -0.1); }
    for (const l of C.legs) { this.set(l.hip, 0, 0, l.s * 0.45); this.set(l.knee, 0.1); this.set(l.foot, 0.6); }
  }
  // sitting dazed after a crash, head wobbling
  dazed(t) {
    const C = this.char; this.base(); this.hyT = -0.62;
    this.set(C.chest, -0.25, Math.sin(t * 4) * 0.12); this.set(C.head, 0.1 + 0.15 * Math.sin(t * 5), Math.sin(t * 3.3) * 0.35, Math.sin(t * 4.1) * 0.2);
    for (const a of C.arms) { this.set(a.sh, 0.5, 0, a.s * 0.4); this.set(a.el, -0.3); }
    for (const l of C.legs) { this.set(l.hip, -1.45, 0, l.s * 0.25); this.set(l.knee, 0.35); this.set(l.foot, 0.4); }
  }
  // aim one arm straight at a world point (after apply; overrides that arm's angles)
  pointArm(i, world) {
    const C = this.char, a = C.arms[i]; if (!a) return;
    const sh = a.sh; sh.parent.updateWorldMatrix(true, false);
    _m.copy(sh.parent.matrixWorld).invert();
    _v.copy(world).applyMatrix4(_m).sub(sh.position);
    if (_v.lengthSq() < 1e-6) return;
    _v.normalize(); _q.setFromUnitVectors(DOWN, _v);
    sh.quaternion.slerp(_q, 0.85); this.T.get(sh).copy(sh.quaternion);
    a.el.quaternion.identity(); this.T.get(a.el).identity();
  }
  // where a hand is (world)
  hand(i, out) { const a = this.char.arms[i]; a.el.updateWorldMatrix(true, false); return out.set(0, this.char.rig ? -a.fore - 0.065 : -0.27, 0.02).applyMatrix4(a.el.matrixWorld); }
}
