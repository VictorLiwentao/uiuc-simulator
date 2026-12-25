// What five of the campus characters (Tilly, Ollie, Bram, the lady by the English Building, Captain Ducky) share: someone who can
// walk about and be posed, a way to sew a costume out of shapes, a few passers-by who take part, and a little of each sound.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NPC } from '../fun/npc.js';
import { Character, reach } from '../player.js';
import { fogify } from '../env.js';

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const UI_FONT = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';

// ---------------------------------------------------------------- costumes
// Shapes with a colour each, merged into one mesh of cloth and one of metal, so a costume is a draw or two per part of the body.
let MATS = null;
const mats = () => MATS || (MATS = {
  cloth: fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide })),
  shiny: fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.88, side: THREE.DoubleSide })),
  gloss: fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: THREE.DoubleSide })),
});
const _o = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3();
export class Sewn {
  constructor() { this.by = { cloth: [], shiny: [], gloss: [] }; }
  // geo at (x, y, z), turned (rx, ry, rz), scaled s (a number or [x, y, z])
  add(kind, col, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); if (typeof s === 'number') _o.scale.setScalar(s); else _o.scale.set(...s); _o.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose(); g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1'); g.applyMatrix4(_o.matrix);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(col); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.by[kind].push(g); return this;
  }
  // into a group (or a bone of a Character)
  into(o) {
    for (const k in this.by) { const L = this.by[k]; if (!L.length) continue; const g = L.length > 1 ? mergeGeometries(L) : L[0]; if (L.length > 1) for (const x of L) x.dispose(); const m = new THREE.Mesh(g, mats()[k]); m.castShadow = m.receiveShadow = true; m.name = 'folk-' + k; o.add(m); }
    this.by = { cloth: [], shiny: [], gloss: [] }; return o;
  }
}
export const tube = (pts, r, n = 40, sides = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, sides);
export const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
// a small painted picture as a texture
export function painted(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const paintedMat = (tex, o = {}) => fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, ...o }));

// ---------------------------------------------------------------- the person
// def (besides the cast's own keys): dress(ch, THREE, me) their costume, put on again whenever the body is rebuilt;
// after(me, ch, dt) their own pose, after the motion capture and before the feet are planted.
const HOLD = 0.32;
export class Folk extends NPC {
  constructor(fun, def) {
    super(fun, { ...def, prop: null, idle: () => { if (def.after && this.dressed) def.after(this, this.char, this._dt); } });
    this.v = 0; this.phase = 0; this.back = false; this.path = null; this.lock = false; this._dt = 0; this.bare = []; this.home = { x: this.x, z: this.z, yaw: this.yaw0 };
    this.solid(true);
  }
  // the ring of ground nobody else can stand on: only while they stay where they are
  solid(on) {
    const C = this.fun.g.collision; if (!C.addCircle) return;
    if (this.ring == null) { this.ring = C.polys.length - 1; const p = C.polys[this.ring]; if (!p || !p.bare) { this.ring = -1; return; } }   // (NPC's own constructor just made it)
    if (on && this.def.thin) on = false;   // (you can walk through a ghost)
    if (on && this.ring < 0) { this.ring = C.addCircle(this.x, this.z, HOLD, 1.8); C.polys[this.ring].bare = true; } else if (!on && this.ring >= 0) { C.remove(this.ring); this.ring = -1; }
  }
  build() {
    const ch = this.char = new Character(this.def.look, { seed: this.def.seed }); ch.root.name = 'npc-body'; this.obj.add(ch.root);
    const pose = ch.pose.bind(ch);
    ch.pose = (a, b, t, ...r) => {
      if (this.v < 0.05) { pose(0, 0, t, ...(this.sit ? [0, this.sit, 0, 0] : r)); return; }
      const u = ch.rig && ch.rig.u; pose(this.phase, this.v <= 3 ? this.v / 3 : 1 + (this.v - 3) / 4, t, ...r);
      if (this.back && ch.rig) ch.rig.u = (2 * u - ch.rig.u + 2) % 1;   // (backwards: the same strides, played the other way)
    };
    const dress = () => {
      if (this.def.dress) this.def.dress(ch, THREE, this); this.dressed = true; this.shadow = null; const g = this.fun.g;
      if (g.warmCompile) { const done = () => { this.warming = null; }; this.warming = g.warmCompile(ch.root).then(done, done); }
    };
    ch.onBuild = dress; if (!ch.wanting) dress();
  }
  // put them somewhere at once
  place(x, z, yaw) { this.solid(false); this.x = x; this.z = z; if (yaw != null) this.yaw = this.yaw0 = yaw; this.path = null; this.v = 0; this.stand(); this.solid(true); }
  stand() { this.obj.position.x = this.marker.position.x = this.x; this.obj.position.z = this.marker.position.z = this.z; }
  goHome() { this.back = false; this.lock = false; this.sit = 0; this.place(this.home.x, this.home.z, this.home.yaw); }
  // walk through these points ([x, z] each) at speed m/s; backwards: with their back to where they are going
  walk(path, speed, { back = false, then } = {}) { this.solid(false); this.path = path.map(p => [p[0], p[1]]); this.pace = speed; this.back = back; this.then = then; this.wait = false; }
  halt() { this.path = null; this.v = 0; this.solid(true); }
  step(dt) {
    const p = this.path && this.path[0], want = p && !this.wait ? this.pace : 0; this.v += clamp(want - this.v, -dt * 6, dt * 5);
    if (p) {
      const dx = p[0] - this.x, dz = p[1] - this.z, d = Math.hypot(dx, dz), s = Math.min(d, this.v * dt); if (d > 1e-4) { this.x += dx / d * s; this.z += dz / d * s; if (!this.wait) this.yaw0 = Math.atan2(dx, dz) + (this.back ? Math.PI : 0); }
      this.phase += s / 1.45 * Math.PI * 2; this.stand();
      if (d - s < 0.06) { this.path.shift(); if (!this.path.length) { this.path = null; this.v = 0; this.solid(true); const f = this.then; this.then = null; if (f) f(); } }
    }
  }
  update(dt, P, done) {
    this._dt = dt; if (this.def.live) this.def.live(this, dt, P, done); this.step(dt);
    const y = this.yaw, sh = this.shadow, d = super.update(dt, P, done);
    if (this.obj.visible && (this.lock || this.path)) { this.yaw = y + wrap(this.yaw0 - y) * Math.min(1, dt * 6); this.obj.rotation.y = this.yaw; }
    if (this.up) this.obj.position.y += this.up;   // (off the ground)
    if (this.def.markUp) this.marker.position.y += this.def.markUp;
    if (sh !== this.shadow) for (const m of this.bare) m.castShadow = false;   // (glass, glow and shimmer throw none)
    return d;
  }
  // a hand to a place on the costume: (x, y, z) from the chest
  hand(i, x, y, z, pole) { const ch = this.char; ch.chest.updateWorldMatrix(true, false); _v.set(x, y, z).applyMatrix4(ch.chest.matrixWorld); this.obj.worldToLocal(_v); reach(ch, ch.arms[i], _v.x, _v.y, _v.z, pole); }
  within(d) { return this.dist !== undefined && this.dist < d; }
}

// ---------------------------------------------------------------- passers-by with a part
// People of the crowd (crowd.js draws them with the others: next to nothing extra) who go where a character wants them.
//   const e = extras(g).add({ x, z, yaw }); e.go = speed [m/s]; extras(g).drop(e)
const DOTS = ['#ff8a3c', '#7fc4ff', '#9be58a', '#ffd06a', '#ff9ec0', '#c79bff'];   // (the dot on what they say)
let EX = null;
export function extras(g) { return EX || (EX = new Extras(g)); }
class Extras {
  constructor(g) { this.g = g; this.list = []; this.hooked = null; this.at = 0; }
  add(o) {
    const a = { x: 0, z: 0, yaw: 0, go: 0, mv: 0, cyc: Math.random(), it: Math.random() * 9, h: 0.97 + Math.random() * 0.06, ur: 9, uo: 0, style: this.list.length % 2 ? 'walk2' : 'walk', n: this.list.length, col: new THREE.Color(DOTS[this.list.length % DOTS.length]), ...o };
    this.list.push(a); this.hook(); return a;
  }
  drop(a) { const i = this.list.indexOf(a); if (i >= 0) this.list.splice(i, 1); }
  hook() {
    const T = this.g.activities && this.g.activities.traffic; if (!T || !T.crowd || this.hooked === T.crowd) return; const C = this.hooked = T.crowd, end = C.end.bind(C);
    C.end = () => { if (this.list.length) try { this.draw(T); } catch (e) { console.warn('extras', e); this.list.length = 0; } end(); };
  }
  draw(T) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.at) / 1000), P = this.g.player.pos, cast = T.crowd.cast; this.at = now; if (!cast.length) return;
    for (const a of this.list) {
      if (!a.av || !T.crowd.bank(a.av)) { const i = (a.n * 3 + 1) % cast.length; a.av = cast[i]; }
      const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < 130) T.walker(a, this.g.state === 'play' ? dt : dt, d, 0, 0);
    }
  }
}
// walk an extra toward (x, z), up to v m/s; true once there
export function steer(a, x, z, v, dt, yaw = null) {
  const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), want = d < 0.12 ? 0 : Math.min(v, d * 2.2); a.go = want;
  if (want) { const s = Math.min(d, want * dt); a.x += dx / d * s; a.z += dz / d * s; }
  const y = want > 0.4 && yaw === null ? Math.atan2(dx, dz) : yaw; if (y !== null) a.yaw += wrap(y - a.yaw) * Math.min(1, dt * 7); return d < 0.15;
}
// words over someone's head (chatter.js), if there is room for them
export function mutter(g, who, text) { const C = g.chatter; if (!who.col) who.col = new THREE.Color(DOTS[0]); return !!(C && C.say && C.say(who, text, false, true, true)); }

// ---------------------------------------------------------------- while a request runs
// Why it cannot go on right now ('inside', 'away', 'riding') or ''. A door, a cannon or the planets do not end it at once: it waits.
export function trouble(fun, x, z, r, feet = false) {
  const g = fun.g, P = g.player; if (g.indoors || fun.room || (g.space && g.space.on) || fun.stages.some(m => m.on)) return 'inside';
  if (Math.hypot(P.pos.x - x, P.pos.z - z) > r) return 'away'; if (feet && (P.riding || P.boarding || (g.gadgets && g.gadgets.air && g.gadgets.air.mode))) return 'riding'; return '';
}
// the quit button every one of them has
export const quitBtn = (Q) => ({ id: 'quit', label: 'Give up', key: 'Backspace', code: 'Backspace', fn: () => Q.abandon() });
// the band and the background music step aside while someone plays
export function hush(g, on) { try { const m = g.music, G = m && m.hide; if (G) G.gain.setTargetAtTime(on ? 0.1 : 1, m.ctx.currentTime, on ? 0.25 : 1.2); } catch { /* no sound yet */ } }

// ---------------------------------------------------------------- sounds
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const out = (S) => S.a.mix.world || S.a.mix.ui;
// how loud something d metres away is
export const hear = (d, r = 45) => { const k = clamp(1 - d / r, 0, 1); return k * k; };
export const sound = {
  // one note of a tuba: a buzzing lip through a long pipe
  tuba(S, midi, when, len, gain = 0.3) {
    const c = S.ctx; if (!c || gain < 0.004) return; const t = c.currentTime + Math.max(0, when), f = hz(midi), g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(f * 1.6, t); lp.frequency.linearRampToValueAtTime(f * 6.5, t + 0.05); lp.frequency.exponentialRampToValueAtTime(f * 2.6, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.028); g.gain.setTargetAtTime(gain * 0.7, t + 0.05, 0.1); g.gain.setTargetAtTime(0.0001, t + len * 0.86, 0.035);
    for (const [type, k, v] of [['sawtooth', 1, 0.55], ['sine', 1, 0.7], ['triangle', 2, 0.16]]) { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f * k * 0.97, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.04); a.gain.value = v; o.connect(a); a.connect(lp); o.start(t); o.stop(t + len + 0.25); }
    lp.connect(g); g.connect(out(S));
  },
  // the big drum (and how well it was hit), and a stick on its rim
  boom(S, great) { S.tone(96, 0, 0.42, 'sine', 0.34, 0.002, S.ctx && out(S), 44); S.tone(190, 0, 0.09, 'triangle', 0.12, 0.001, S.ctx && out(S), 80); S.noise(0, 0.07, 900, 300, 0.16, 'lowpass'); if (great) S.noise(0, 0.5, 7000, 5200, 0.05, 'highpass', 0.7); },
  rim(S, when, gain = 0.06) { S.tone(1250, when, 0.05, 'triangle', gain, 0.001); S.noise(when, 0.03, 3200, 2600, gain, 'bandpass', 2); },
  splash(S, k = 1) { S.noise(0, 0.5, 1900, 420, 0.16 * k, 'bandpass', 0.7); S.noise(0.02, 0.22, 5200, 2600, 0.06 * k, 'highpass', 0.6); S.tone(330, 0.04, 0.16, 'sine', 0.05 * k, 0.004, null, 760); S.tone(520, 0.15, 0.12, 'sine', 0.03 * k, 0.004, null, 980); },
  // a rubber duck, pressed
  squeak(S, p = 1, gain = 0.07) { const c = S.ctx; if (!c || gain < 0.004) return; S.tone(880 * p, 0, 0.09, 'square', gain * 0.5, 0.006, null, 1500 * p); S.tone(1480 * p, 0.09, 0.13, 'square', gain * 0.42, 0.01, null, 980 * p); S.noise(0, 0.16, 2600, 3400, gain * 0.4, 'bandpass', 3); },
  drip(S) { S.tone(700 + Math.random() * 500, 0, 0.06, 'sine', 0.045, 0.002, null, 1500); },
  page(S) { S.noise(0, 0.16, 2600, 5200, 0.05, 'bandpass', 0.8); },
};
// a tube that grows from radius r0 to r1 along its points
export function taper(pts, r0, r1, n = 30, sides = 12) {
  const cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cur, n, 1, sides), A = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { cur.getPointAt(i / n, c); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; A.setXYZ(k, c.x + (A.getX(k) - c.x) * r, c.y + (A.getY(k) - c.y) * r, c.z + (A.getZ(k) - c.z) * r); } }
  return g;
}
