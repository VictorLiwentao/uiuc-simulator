// The frisbee with whoever is about: thrown towards somebody it goes to their hands, they wait a moment and throw it back,
// and every catch counts towards the combo, more in the air. Thrown at nobody it flies as it always did (acts/features.js).
// The rules (who it goes to, how it flies, what is a catch) are plain functions, checked by npm run play.
export const D = { near: 4.5, far: 32, cone: 0.42, speed: 15, back: 12.5, hold: 0.5, wait: 4.5, reach: 2.1, high: 3.4, bend: 1.5, shift: 3.2 };
// who a throw from (x, z) towards yaw is for: the nearest to the middle of the view. people: { x, z, ... }
export function mark(people, x, z, yaw, ok = () => true) {
  let best = null, bw = 1e9; for (const a of people) { const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d < D.near || d > D.far) continue; let q = Math.atan2(dx, -dz) - yaw; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); if (q > D.cone || !ok(a)) continue; const w = q * 30 + d * 0.25; if (w < bw) { bw = w; best = a; } } return best;
}
export const flightTime = (d, v) => 0.38 + d / v;
// where it is at t (0..1) between the hands a and b ([x, y, z]): it rises, floats and bends to one side
export function path(a, b, t, bend, out) {
  const dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1, s = Math.sin(Math.PI * t), e = t * (1.18 - 0.18 * t), w = bend * s * Math.min(1, d / 14);
  out[0] = a[0] + dx * e - dz / d * w; out[1] = a[1] + (b[1] - a[1]) * t + s * (0.5 + d * 0.045); out[2] = a[2] + dz * e + dx / d * w; return out;
}

import { say } from '../input.js';
const TAKE = ['Got it!', 'Nice throw!', 'Oh, we are doing this!', 'Good arm!', 'Mine!'], MORE = ['Keep it going!', 'You are good at this.', 'Again!', 'Go long!', 'One more!'], BYE = ['Good game!', 'Gotta run. Fun!', 'See you on the Quad!'], MISS = ['So close!', 'My bad, bad throw.', 'Nearly!'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Disc {
  constructor(g, toys) { this.g = g; this.T = toys; this.st = null; this.n = 0; this.pal = null; this.a = [0, 0, 0]; this.b = [0, 0, 0]; this.p = [0, 0, 0]; this.t = 0; this.dur = 1; this.wait = 0; try { this.best = +localStorage.getItem('uiuc.rally') || 0; } catch { this.best = 0; } }
  get on() { return !!this.st; }
  get mesh() { return this.g.activities.frisbee; }
  // true when somebody is there to throw to
  throw() {
    const g = this.g, P = g.player, all = this.T.people.all, free = (a) => a === this.pal || !(a.mate || a.uo > 0.02 || a.done || a.five || a.halt); if (!this.T.open || this.st === 'to' || this.st === 'back' || this.st === 'has') return !!this.st && this.st !== 'mine';
    const a = mark(all, P.pos.x, P.pos.z, g.rig.yaw, free); if (!a) { this.end(); return false; } if (a !== this.pal) { this.end(); this.n = 0; } this.pal = a; a.halt = 1; a.face = Math.atan2(P.pos.x - a.x, P.pos.z - a.z);
    P.facing = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)); P.sitting = false; const f = P.facing; this.a[0] = P.pos.x + Math.sin(f) * 0.45; this.a[1] = P.pos.y + 1.25; this.a[2] = P.pos.z - Math.cos(f) * 0.45; this.hand(a);
    this.b[0] = this.h[0]; this.b[1] = this.h[1]; this.b[2] = this.h[2]; this.fly('to', D.speed, -D.bend); if (g.social && g.social.chat) g.social.chat.pose('me', 'throw'); return true;
  }
  h = [0, 0, 0];
  hand(a) { const dx = Math.sin(a.face), dz = Math.cos(a.face); this.h[0] = a.x + dx * 0.42; this.h[1] = 1.35; this.h[2] = a.z + dz * 0.42; }
  fly(st, v, bend) { this.st = st; this.t = 0; this.bend = bend; this.dur = flightTime(Math.hypot(this.b[0] - this.a[0], this.b[2] - this.a[2]), v); const M = this.mesh; M.state = 'rally'; M.mesh.visible = true; M.mesh.scale.setScalar(1.35); const s = this.T.sfx; if (s) { s.noise(0, 0.22, 700, 2200, 0.09, 'bandpass', 1.1); s.noise(0.1, this.dur * 0.8, 1500, 1100, 0.018, 'bandpass', 2.5); } }
  // over: the person goes on their way and the disc is yours again (or lies where it fell)
  end(say) { const a = this.pal; if (a) { a.halt = 0; a.up = 0; if (say) this.T.people.say(a, say); } this.pal = null; const M = this.g.activities && this.mesh; if (this.st && M && M.state === 'rally') { M.state = 'held'; M.mesh.visible = false; } this.st = null; }
  drop() { const M = this.mesh; M.state = 'ground'; M.pos.set(this.p[0], 0.03, this.p[2]); M.mesh.position.copy(M.pos); M.mesh.rotation.set(0, 0, 0); this.st = null; const n = this.n; this.n = 0; if (this.pal) { this.pal.halt = 0; this.pal.up = 0; if (n || 1) this.T.people.say(this.pal, pick(MISS)); } this.pal = null; }
  update(dt) {
    if (!this.st) return; const g = this.g, P = g.player, a = this.pal, T = this.T;
    if (!a || a.done || !T.people.all.includes(a) || !T.open || P.boarding || P.riding || Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 55) return this.end();
    a.halt = 1; a.face = Math.atan2(P.pos.x - a.x, P.pos.z - a.z); this.hand(a); const M = this.mesh.mesh;
    if (this.st === 'mine') { M.visible = false; if ((this.wait -= dt) <= 0) this.end(this.n > 1 ? pick(BYE) : null); return; }
    if (this.st === 'has') {
      M.position.set(this.h[0], this.h[1], this.h[2]); M.rotation.set(0.2, 0, 0.1); if ((this.wait -= dt) > 0) return;
      // back to you: to where you will be, a little way off, so that you may have to run or jump
      const d = Math.hypot(a.x - P.pos.x, a.z - P.pos.z), t = flightTime(d, D.back), v = Math.max(0, P.speed), k = Math.min(9, v * t * 0.8), q = Math.random() * 6.283, off = Math.min(1.6, 0.25 * this.n), up = this.n >= 2 && Math.random() < 0.4 ? 2.5 : 1.35;
      for (let i = 0; i < 3; i++) this.a[i] = this.h[i]; this.b[0] = P.pos.x + Math.sin(P.facing) * k + Math.cos(q) * off; this.b[1] = up; this.b[2] = P.pos.z - Math.cos(P.facing) * k + Math.sin(q) * off; this.fly('back', D.back, D.bend); a.up = 1; a.upT = 0.25; return;
    }
    this.t += dt / this.dur;
    // it leans towards you while you come for it
    if (this.st === 'back') { const w = Math.min(1, dt * 1.6), dx = P.pos.x - this.b[0], dz = P.pos.z - this.b[2], d = Math.hypot(dx, dz); if (d > 0.4 && d < D.shift * 2) { this.b[0] += dx * w * 0.5; this.b[2] += dz * w * 0.5; } }
    const t = Math.min(1, this.t), p = path(this.a, this.b, t, this.bend, this.p); M.position.set(p[0], p[1], p[2]); M.rotation.set(0.12 + 0.25 * Math.sin(Math.PI * t) * Math.sign(this.bend), this.t * this.dur * 24, 0.05); M.visible = true;
    this.puff = (this.puff || 0) + dt * 55; if (T.fx) while (this.puff > 1) { this.puff--; T.fx.puff('spark', p[0], p[1], p[2], { speed: 0.12, size: 0.17, life: 0.4, rise: 0, color: '#ff9a4a' }); }
    if (this.st === 'to') {
      if (t > 0.7 && !a.up) { a.up = 1; a.upT = 0.45; } if (t < 1) return;
      this.st = 'has'; this.wait = D.hold; const s = T.sfx; if (s) { s.noise(0, 0.05, 1100, 700, 0.13, 'bandpass', 0.9); s.tone(420, 0, 0.09, 'triangle', 0.05); } if (this.n === 0 || Math.random() < 0.3) T.people.say(a, pick(this.n ? MORE : TAKE)); return;
    }
    // yours? anywhere near your hands, sooner if you jump into its way
    const d = Math.hypot(p[0] - P.pos.x, p[2] - P.pos.z), h = p[1] - P.pos.y; if (t > 0.45 && d < (t >= 1 ? D.reach : 1.1) && h > -0.3 && h < D.high) return this.caught(!P.onGround || P.pos.y > 0.7, p);
    if (t >= 1) this.drop();
  }
  caught(air, p) {
    this.n++; const T = this.T, P = this.g.player, s = T.sfx, X = this.g.fun && this.g.fun.fx, n = this.n; this.st = 'mine'; this.wait = D.wait; P.waveT = 0.4; this.pal.up = 0;
    T.add('disc', air ? 'Air Catch' : n > 1 ? `Rally ${n}` : 'Frisbee Catch', (air ? 220 : 150) + Math.min(10, n - 1) * 15);
    if (s) { const f = 523 * Math.pow(2, [0, 2, 4, 7, 9][n % 5 === 0 ? 4 : (n - 1) % 5] / 12) * (n > 5 ? 2 : 1); s.noise(0, 0.05, 1300, 800, 0.16, 'bandpass', 0.9); s.tone(f, 0.02, 0.2, 'triangle', 0.09); s.tone(f * 1.5, 0.09, 0.26, 'triangle', 0.06); if (air) s.tone(f * 2, 0.16, 0.3, 'triangle', 0.05); }
    if (X) { X.burst('star', p[0], p[1], p[2], air ? 9 : 5, { speed: 3, size: 0.26, life: 0.4 }); if (n % 5 === 0) X.burst('confetti', p[0], p[1] + 0.3, p[2], 26, { speed: 4 }); }
    if (n % 5 === 0) for (const [i, q] of T.people.near(P.pos.x, P.pos.z, 18).slice(0, 3).entries()) T.people.cheers.push({ a: q, t: 0.2 + i * 0.35, joy: true, s: ['Whoa!', `${n} in a row!`, 'Keep going!'][i] });
    if (n > this.best) { this.best = n; try { localStorage.setItem('uiuc.rally', n); } catch { /* private mode */ } }
    if (n === 1 && this.best < 4) this.g.hud.toast('Nice catch!', say('Press F to send it back.', 'Tap Throw to send it back.'), 2600, { ambient: true });
  }
}
