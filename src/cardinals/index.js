// The cardinals: ten red birds, each with a landmark of its own. Come near one in the Illini Suit and it takes off; follow
// it from feather to feather, each a note higher than the last, to the roof it sits down on, and it joins your flock. The
// flock is what you keep: it flies along beside you every time you swing, one bird more for each you have followed, and
// while you stand still one of them sits on your shoulder.
//   rules.js    what the bird does (the robots of `npm run cardinals` play the same class)
//   routes.js   where the suit really goes (written by tools/cardinals/route.mjs)
//   look.js, sound.js   four draw calls and a few whistles
// Saved in fun.s.birds: { id: feathers }. Bus 'cardinal' { id, n, total, got, of }. Nothing runs indoors, underground, in a
// race or a game, off campus, or while June still shows a new player round.
import * as THREE from 'three';
import { bus } from '../bus.js';
import { PAY, Chase, along } from './rules.js';
import { ROUTES } from './routes.js';
import { Birds } from './look.js';
import { BirdSound } from './sound.js';

const SEE = 230, HEAR = 75, SIZE = { lead: 1.15, flock: 0.78, shoulder: 0.27 };   // m; m from beak to tail (a real one is 0.22: these are to be seen from behind at 20 m/s)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const FLY = { air: 1, swing: 1, glide: 1, zip: 1, wall: 1 };
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.5c4.6 1 10-.4 12-5.5l3.5-1.8-3-1.4C15.8 6.900 13.500 5 11 3.500c.2 2-.4 3-1.500 4.500C7.500 11 6.500 14.500 4 18.500z"/><path d="M8 12.500c2 .2 3.600 1.300 4.600 3.300"/><circle cx="13.600" cy="8.900" r=".9" fill="currentColor" stroke="none"/></svg>';
const _v = new THREE.Vector3(), _q = [0, 0, 0];

// one bird as it moves: a place it is drawn to, and wings that beat harder the harder it works
class Bird {
  constructor(i) { this.i = i; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.ph = i * 1.7; this.fold = 0; this.k = 0; this.flap = 0; this.on = false; this.t = i * 0.9; }
  // drawn after the place x, y, z (stiff: how closely), facing the way it goes
  fly(dt, x, y, z, stiff) {
    const p = this.p, k = 1 - Math.exp(-dt * stiff), ox = p.x, oy = p.y, oz = p.z; p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; this.aim(dt, (p.x - ox) / Math.max(dt, 1e-3), (p.y - oy) / Math.max(dt, 1e-3), (p.z - oz) / Math.max(dt, 1e-3));
  }
  aim(dt, vx, vy, vz) {
    const v = this.v, k = Math.min(1, dt * 9); v.x += (vx - v.x) * k; v.y += (vy - v.y) * k; v.z += (vz - v.z) * k; const hs = Math.hypot(v.x, v.z); this.t += dt;
    if (hs > 0.8) { const to = Math.atan2(v.x, v.z), d = wrap(to - this.yaw); this.yaw = wrap(this.yaw + d * Math.min(1, dt * 8)); this.roll += (clamp(-d * 1.6, -0.8, 0.8) - this.roll) * Math.min(1, dt * 6); } else this.roll *= Math.exp(-dt * 5);
    this.pitch += (clamp(Math.atan2(v.y, Math.max(3, hs)) * 0.8, -0.9, 0.9) - this.pitch) * Math.min(1, dt * 7);
    // a few beats, then a moment with the wings held; climbing it beats all the time, dropping it hardly does
    const work = clamp(0.55 + v.y * 0.06, 0.12, 1), beat = Math.sin(this.t * 1.9 + this.i * 2.1) < work * 2 - 0.75 ? 1 : 0.12; this.amp = (this.amp || 0) + (beat - (this.amp || 0)) * Math.min(1, dt * 9);
    this.ph += dt * (17 + 13 * work); this.flap = 0.18 + Math.sin(this.ph) * 0.95 * this.amp; this.fold += (0 - this.fold) * Math.min(1, dt * 12);
  }
  sit(dt, yaw) { this.t += dt; this.yaw = wrap(this.yaw + wrap(yaw - this.yaw) * Math.min(1, dt * 5)); this.pitch += (0.32 - this.pitch) * Math.min(1, dt * 8); this.roll *= Math.exp(-dt * 8); this.fold += (1 - this.fold) * Math.min(1, dt * 9); this.v.set(0, 0, 0); }
}

export class Cardinals {
  constructor(game) {
    this.g = game; this.fun = game.fun; this.total = ROUTES.length; const s = this.fun.s; if (!s.birds || typeof s.birds !== 'object') s.birds = {}; this.got = s.birds; this.routes = ROUTES; this.pt = along;
    this.sound = new BirdSound(this.fun); this.look = null; this.t = 0; this.pickT = 0; this.near = null; this.chase = null; this.lead = new Bird(0); this.flock = ROUTES.map((r, i) => new Bird(i + 1)); this.out = 0; this.shoulderK = 0; this.songT = 3; this.fxT = 0;
    this.chases = ROUTES.map(() => null); this.tips = +(localStorage.getItem('uiuc.cardinal') || 0); this.join = null; this.calm = 0; this.flies = [0, 1, 2, 3].map(() => ({ t: -1, row: 0, x: 0, y: 0, z: 0 })); this.dir = new THREE.Vector3(0, 0, -1);
    if (game.passport) game.passport.add(this.section());
  }
  count() { let n = 0; for (const r of ROUTES) if (this.got[r.id] !== undefined) n++; return n; }
  // where the nearest one not followed yet lives
  nearest() { const P = this.g.player.pos; let b = null, bd = 1e12; for (const r of ROUTES) { if (this.got[r.id] !== undefined) continue; const x = r.p[0] / 10, z = r.p[2] / 10, d = (x - P.x) ** 2 + (z - P.z) ** 2; if (d < bd) { bd = d; b = { x, z, y: 0, id: r.id, d: Math.sqrt(d) }; } } return b; }
  // for the maps: where the ones not followed yet live
  homes() { return ROUTES.filter(r => this.got[r.id] === undefined).map(r => ({ x: r.p[0] / 10, z: r.p[2] / 10, k: 'bird' })); }
  get active() { const c = this.chase; return !!c && (c.state === 'fly' || c.state === 'wait' || c.state === 'roost'); }
  // your eyes are on a bird: following it, or the one that just joined you. Whatever else there is to say waits (fun.index holdNews)
  get news() { return this.active || this.calm > 0; }
  off() { const g = this.g, I = g.interiors, H = g.gadgets; return g.state !== 'play' || !H || !!g.space || !!g.indoors || !!(I && I.inside) || this.fun.busy() || !!this.fun.hands() || !!(g.guide && g.guide.quiet) || H.cannon.busy; }
  make() { const low = this.g.quality.key === 'low'; this.look = new Birds(this.g.scene, { birds: this.total + 2, feathers: 80, shadows: !low }); }
  update(dt) {
    this.t += dt; if (this.calm > 0) this.calm -= dt; if (this.off()) { this.calm = 0; if (this.active) this.quit(); if (this.look && !this.hid) { this.hid = true; this.look.begin(); this.look.end(); } this.out = 0; this.shoulderK = 0; return; } this.hid = false;
    const g = this.g, H = g.gadgets, A = H.air, suit = H.suit.on, P = g.player.pos, x = P.x, y = P.y + 1, z = P.z, flock = this.count();
    if ((this.pickT -= dt) <= 0 && !this.active) { this.pickT = 0.4; this.pick(x, z); }
    if (!this.near && !this.chase && !(flock && suit)) { if (this.look && !this.idle) { this.idle = true; this.look.begin(); this.look.end(); } return; } this.idle = false;
    if (!this.look) this.make(); const L = this.look; L.begin();
    if (this.chase) this.follow(dt, x, y, z, suit);
    if (flock || this.join) this.together(dt, x, y, z, suit, A, flock);
    L.end();
  }
  pick(x, z) {
    let b = -1, bd = SEE * SEE; for (let i = 0; i < ROUTES.length; i++) { const r = ROUTES[i]; if (this.got[r.id] !== undefined) continue; const d = (r.p[0] / 10 - x) ** 2 + (r.p[2] / 10 - z) ** 2; if (d < bd) { bd = d; b = i; } }
    if (b < 0) { this.near = this.chase = null; return; } const c = this.chases[b] || (this.chases[b] = new Chase(ROUTES[b])); if (this.chase !== c) { this.chase = c; this.near = ROUTES[b]; this.k = 0.88 + (b * 0.618 % 1) * 0.26; const p = c.pos, B = this.lead; B.p.set(p[0], p[1], p[2]); B.v.set(0, 0, 0); B.fold = 1; B.yaw = b; }
  }
  quit() { if (this.chase) this.chase.reset(); this.chase = this.near = null; }

  // ------------------------------------------------------------------ the bird ahead
  follow(dt, x, y, z, suit) {
    const c = this.chase, B = this.lead, L = this.look, S = this.sound, cam = this.g.camera, F = this.fun, ev = c.update(dt, x, y, z, suit), p = c.pos, d = Math.hypot(p[0] - x, p[1] - y, p[2] - z);
    if (ev === 'wake') { S.wings(); S.call(cam, p[0], p[2], this.k, 0.06); F.fx.burst('leaf', p[0], p[1] + 0.2, p[2], 14, { speed: 3, up: 1.2 }); F.bump('cardinal'); if (this.tips < 2) { this.tips = 2; this.tip(); F.ui.callout('Follow the cardinal!', '#ff8f7a'); } }
    else if (ev === 'wait') S.call(cam, p[0], p[2], this.k, 0.07); else if (ev === 'roost') S.song(cam, p[0], p[2], this.k, 0.07);
    if (c.hit >= 0) { along(c.T, c.F[c.hit], _q); const o = this.flies.find(q => q.t < 0) || this.flies[0]; o.t = 0; o.row = c.row - 1; o.x = _q[0]; o.y = _q[1]; o.z = _q[2]; c.hit = -1; }
    if (ev === 'caught') return this.caught(c, p);
    // where it is drawn
    const st = c.state, sz = SIZE.lead; let gx = p[0], gy = st === 'sit' ? 0 : p[1], gz = p[2];
    if (st === 'fly') { B.p.x += (gx - B.p.x) * Math.min(1, dt * 14); B.p.y += (gy + 0.5 - B.p.y) * Math.min(1, dt * 14); B.p.z += (gz - B.p.z) * Math.min(1, dt * 14); along(c.T, Math.min(c.T.len, c.s + 1.5), _q); const l = Math.hypot(_q[0] - gx, _q[1] - gy, _q[2] - gz) || 1; B.aim(dt, (_q[0] - gx) / l * c.v, (_q[1] - gy) / l * c.v, (_q[2] - gz) / l * c.v); }
    else if (st === 'wait') { const a = this.t * 2.1; B.fly(dt, gx + Math.cos(a) * 2.6, gy + 1.6 + 0.4 * Math.sin(a * 1.7), gz + Math.sin(a) * 2.6, 5); if ((this.songT -= dt) < 0) { this.songT = 2.6; S.call(cam, gx, gz, this.k, 0.07); } }
    else {   // sitting: where it lives, or on its roof
      const u = this.t % 2.7, hop = st === 'sit' && u < 0.24 ? Math.sin(u / 0.24 * Math.PI) * 0.14 : 0; if (B.p.distanceToSquared(_v.set(gx, gy + 0.2, gz)) > 0.5) B.fly(dt, gx, gy + 0.2, gz, 5); else { B.p.set(gx, gy + 0.18 + hop, gz); B.sit(dt, Math.atan2(x - gx, z - gz) + Math.sin(Math.floor(this.t / 1.6) * 2.4) * 0.5); }
      if ((this.songT -= dt) < 0) { const h = st === 'roost' ? 160 : HEAR; this.songT = st === 'roost' ? 3 : 4.5 + Math.random() * 3; if (d < h) S.song(cam, gx, gz, this.k, 0.018 + 0.05 * (1 - d / h)); }
      if (st === 'sit' && d < 34 && this.tips < (suit ? 2 : 1) && (suit || this.g.hud.turn(''))) { this.tips = suit ? 2 : 1; this.tip(); if (suit) F.ui.callout('A cardinal! Go say hi', '#ff8f7a'); else this.g.hud.toast('A cardinal', 'Put on the Illini Suit and it will show you a way through the air.', 4200, { ambient: true, here: () => Math.hypot(this.g.player.pos.x - gx, this.g.player.pos.z - gz) < 45 }); }
    }
    // feathers on their way to you: the note sounds as each arrives
    for (const o of this.flies) {
      if (o.t < 0) continue; o.t += dt / 0.24; const u = Math.min(1, o.t), e = u * u; if (u >= 1) { o.t = -1; S.feather(o.row); F.fx.burst('spark', x, y + 0.2, z, 9, { speed: 3.4, up: 0.3, size: 0.3 }); this.lift(); continue; }
      const fx = o.x + (x - o.x) * e, fy = o.y + (y - o.y) * e, fz = o.z + (z - o.z) * e; L.drop(fx, fy, fz, this.t * 14, 0.4, 1.3 * (1 - 0.6 * e)); L.light(cam, fx, fy, fz, 1.5 * (1 - 0.6 * e));
    }
    // it is always easy to find: larger the further off it is, on a bright disc, a ribbon behind it
    const cd = cam.position.distanceTo(B.p), grow = 1 + clamp((cd - 16) / 26, 0, 1.6); L.bird(B.p.x, B.p.y, B.p.z, B.yaw, B.pitch, B.roll, B.flap, B.fold, sz * grow); L.light(cam, B.p.x, B.p.y, B.p.z, (st === 'sit' ? 1.5 : 1.9) * sz * grow, 0.7);
    if (st === 'fly' && c.s > 2) L.ribbon(cam, (i, o) => { along(c.T, Math.max(0, c.s - i * 0.75), o); const k = Math.exp(-i * 0.4); o[0] += (B.p.x - gx) * k; o[1] += 0.5 + (B.p.y - gy - 0.5) * k + 0.12 * Math.sin(i * 0.7 - this.t * 9) * Math.min(1, i / 4); o[2] += (B.p.z - gz) * k; }, 0.2 * grow);
    // sitting, a few of its feathers go round and up above it: seen over hedges and roofs
    if (st === 'sit' || st === 'roost') { const N = st === 'sit' ? 5 : 8, H = st === 'sit' ? 5.5 : 11; for (let i = 0; i < N; i++) { const u = (this.t * 0.13 + i / N) % 1, a = u * 9 + i, r = 0.9 + 0.7 * u, k = Math.sin(Math.PI * u) ** 0.6 * grow * 0.75, fx = gx + Math.cos(a) * r, fy = gy + 0.9 + H * u, fz = gz + Math.sin(a) * r; L.drop(fx, fy, fz, this.t * 2 + i, 0.2, 1.05 * k); L.light(cam, fx, fy, fz, 1.2 * k); } }
    // the feathers it has dropped: the ones behind you fade
    for (let i = 0; i < c.F.length; i++) {
      if (c.fx[i] !== 1) continue; const s = c.F[i], late = 1 - ease((c.at - s - 8) / 14), born = ease((c.s - s) / 5); if (late <= 0.02) continue; along(c.T, s, _q); const k = late * born, by = Math.sin(this.t * 2.4 + i) * 0.14, dx = _q[0] - cam.position.x, dy = _q[1] - cam.position.y, dz = _q[2] - cam.position.z, near = clamp((Math.sqrt(dx * dx + dy * dy + dz * dz) - 1.2) / 2.5, 0, 1); if (near <= 0) continue;
      L.drop(_q[0], _q[1] + by, _q[2], this.t * 1.8 + i, 0.15, 1.5 * k * (0.35 + 0.65 * near)); L.light(cam, _q[0], _q[1] + by, _q[2], 1.75 * k * near);
    }
  }
  tip() { try { localStorage.setItem('uiuc.cardinal', String(this.tips)); } catch { /* private mode */ } }
  // each feather carries you a little: a breath of lift and speed along the way you go
  lift() { const A = this.g.gadgets.air, v = A.vel, hs = Math.hypot(v.x, v.z); if (A.mode !== 'air' && A.mode !== 'swing' && A.mode !== 'glide') return; if (hs > 3 && hs < 30) { v.x += v.x / hs * 1.3; v.z += v.z / hs * 1.3; } if (A.mode !== 'swing') v.y += 1.2; A.punch = Math.max(A.punch, 2); }
  caught(c, p) {
    const F = this.fun, g = this.g, r = c.r, first = this.count() === 0; this.got[r.id] = c.got; const n = this.count(), all = n === this.total, i = ROUTES.indexOf(r), B = this.flock[i];
    this.join = { t: 0, i }; this.calm = all ? 7 : 6.2; B.p.copy(this.lead.p); B.v.set(0, 0, 0); B.fold = 1; B.k = 1; this.chase = this.near = null; this.pickT = 4;
    this.sound.joined(all); this.sound.song(g.camera, p[0], p[2], this.k, 0.05); F.fx.burst('spark', p[0], p[1] + 0.6, p[2], 34, { speed: 5, up: 1, size: 0.4 }); F.fx.burst('leaf', p[0], p[1] + 0.5, p[2], 22, { speed: 4, up: 1.4 });
    if (g.gadgets.fx) g.gadgets.fx.ring(p[0], p[1] + 0.08, p[2], 7, 0.7, '#ff9a86');
    if (g.passport) g.passport.mark('cardinal:' + r.id); F.save(); bus.emit('cardinal', { id: r.id, n, total: this.total, got: c.got, of: c.F.length });
    F.ui.callout(`${r.bird} joined your flock!`, '#ff8f7a'); const pay = PAY.one + (c.whole ? PAY.whole : 0) + (all ? PAY.all : 0); setTimeout(() => F.award(pay, all ? 'The whole flock' : `Cardinal ${n} of ${this.total}`, { quiet: true, noFx: true }), 700);
    if (all) setTimeout(() => F.ui.showSplash('The whole flock', 'All ten cardinals', 'Wherever you swing on campus, they swing too.', '<span style="font-size:46px;color:#ff8f7a">✦</span>'), 1500);
    else setTimeout(() => { if (!this.active) g.hud.toast(`${r.bird} · ${n} of ${this.total}`, first ? 'It flies with you from now on. Nine more live around campus.' : c.whole ? 'Every single feather!' : `${c.got} of ${c.F.length} feathers.`, 3600); }, 2000);   // (one thing at a time: after the big words)
  }

  // ------------------------------------------------------------------ the ones that fly with you
  together(dt, x, y, z, suit, A, n) {
    const L = this.look, g = this.g, cam = g.camera, v = A.mode ? A.vel : null, up = suit && !!FLY[A.mode], hs = v ? Math.hypot(v.x, v.z) : 0; this.out += ((up ? 1 : 0) - this.out) * Math.min(1, dt * (up ? 1.6 : 1.1)); if (up && this.out > 0.98) this.out = 1; if (!up && this.out < 0.02) this.out = 0;
    if (hs > 2) { this.dir.lerp(_v.set(v.x / hs, 0, v.z / hs), Math.min(1, dt * 4)); if (this.dir.lengthSq() > 0.01) this.dir.normalize(); } const D = this.dir, rx = -D.z, rz = D.x, J = this.join; if (J) { J.t += dt; if (J.t > 2.2) this.join = null; }
    // while you stand: the last to join sits on your shoulder
    const P = g.player, still = suit && !up && P.char && !P.riding && !P.boarding && (!A.mode || A.mode === 'roof') && !(J && J.t < 1); this.shoulderK += ((still ? 1 : 0) - this.shoulderK) * Math.min(1, dt * 3); let row = 0, perch = -1; for (let i = 0; i < this.flock.length; i++) if (this.got[ROUTES[i].id] !== undefined) perch = i; if (J) perch = J.i;
    for (let i = 0; i < this.flock.length; i++) {
      if (this.got[ROUTES[i].id] === undefined) continue; const B = this.flock[i], s = row % 2 ? 1 : -1, r = row >> 1; row++;
      if (i === perch && still) {
        const a = P.char.arms[0]; a.sh.getWorldPosition(_v); const yaw = -P.facing + Math.PI, d = B.p.distanceTo(_v); _v.y += 0.085; if (d > 14) B.p.copy(_v).y += 6; if (d > 0.35) B.fly(dt, _v.x, _v.y, _v.z, 5 + 4 * Math.min(1, 1 / d)); else { B.p.copy(_v); B.sit(dt, yaw + Math.sin(Math.floor(this.t / 2.1) * 2.4) * 0.7); }
        B.k += (SIZE.shoulder / SIZE.flock - B.k) * Math.min(1, dt * 4); const near = clamp((cam.position.distanceTo(B.p) - 0.5) / 0.6, 0, 1); if (near > 0) L.bird(B.p.x, B.p.y, B.p.z, B.yaw, B.pitch, B.roll, B.flap, B.fold, SIZE.flock * B.k * near);
        if (B.fold > 0.9 && Math.random() < dt * 0.09) this.sound.chip(cam, B.p.x, B.p.z, 0.9 + 0.02 * i, 0.014); continue;
      }
      B.k += ((this.out > 0 ? 1 : 0) - B.k) * Math.min(1, dt * (up ? 3 : 1.4)); if (!up && this.out <= 0 && B.k < 0.03) { B.on = false; continue; }
      // beside you and a little ahead, wider and higher along each wing of the flock; close in where walls are near
      const w = Math.sin(this.t * 1.3 + i * 1.9), fwd = 0.9 + r * 0.95 + hs * 0.035 + w * 0.3, rise = up ? 0.75 + r * 0.4 + 0.3 * Math.sin(this.t * 1.7 + i * 2.3) : 7 + r * 2 + (1 - this.out) * 14; let lat = s * (2.1 + r * 0.95 + 0.3 * w), tx = x + D.x * fwd + rx * lat, tz = z + D.z * fwd + rz * lat; const ty = y + rise;
      if (up && g.gadgets.sky.blockAt(tx, tz, ty)) { lat *= 0.25; tx = x + D.x * 0.6 + rx * lat; tz = z + D.z * 0.6 + rz * lat; }
      if (!B.on) { B.on = true; B.k = 0; B.p.set(tx + rx * s * 5, ty + 5, tz + rz * s * 5); B.fold = 0; }
      if (v) B.p.addScaledVector(v, dt * 0.92); B.fly(dt, tx, ty, tz, 3.4 - r * 0.25); if (v) B.aim(0, v.x, v.y * 0.8, v.z), B.v.lerp(_v.set(v.x, v.y * 0.8, v.z), Math.min(1, dt * 6));
      const near = clamp((cam.position.distanceTo(B.p) - 1.4) / 1.6, 0, 1); if (near > 0 && B.k > 0.02) L.bird(B.p.x, B.p.y, B.p.z, B.yaw, B.pitch, B.roll, B.flap, B.fold, SIZE.flock * Math.min(1, B.k) * near);
    }
    if (up && n && (this.fxT -= dt) < 0) { this.fxT = 3 + Math.random() * 5; const B = this.flock[perch]; if (B && B.on) this.sound.chip(cam, B.p.x, B.p.z, 0.85 + Math.random() * 0.3, 0.016); }
  }
  section() {
    return { id: 'cardinals', title: 'Cardinals', short: 'Cardinals', icon: ICON, ink: '#b3222c', shape: 'ov', total: () => this.total, done: () => this.count(),
      view: (pp) => { const n = this.nearest(); return { items: [...ROUTES.filter(r => this.got[r.id] !== undefined).map(r => ({ done: true, label: r.bird, sub: r.place, date: pp.book.d['cardinal:' + r.id] })), ...ROUTES.filter(r => this.got[r.id] === undefined).map(r => ({ done: false, label: '?', sub: r.place }))],
        lead: `<div class="pp-p" style="margin:0 0 14px">${this.count() ? 'Each one you follow flies with you from then on.' : 'Red birds wait around campus. Fly up to one in the Illini Suit and follow it to its roof.'}</div>`,
        actions: [n && { label: 'Track nearest', gold: true, run: () => { const q = this.nearest(); pp.trackTo('a cardinal', q.x, q.z); } }] }; } };
  }
}

