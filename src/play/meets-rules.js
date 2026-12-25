// Chance encounters on campus, the rules (no three.js in here: npm run play tries them out): somebody runs up and says
// "Race you to those leaves!", a gust takes their notes across the lawn, or a squirrel has their sandwich. Nothing to
// agree to and nothing to lose: join in by running, or walk on. How it looks and sounds: meets.js.
export const E = {
  first: 45, every: [65, 110], after: 2.4,       // [s] of roaming before the first; between two; before a second race
  from: [15, 24], come: 7.6, near: 3.6, late: 10, // [m] where they come from (out of your sight); [m/s]; [m] how near; [s] or they give up
  race: { far: [38, 92], cone: 1.3, set: 2.1, slow: 4.6, easy: 5.3, run: 6.05, home: 9, lead: 0.8, max: 45 },
  notes: { n: 7, life: 30, wind: 5.8, calm: 0.03, reach: 1.3, high: 2.35, fan: 1.7 },   // (calm: how much of the wind drops each second)
  thief: { life: 26, dash: 8.1, trot: 4.2, beat: [1.0, 0.8], reach: 1.35, dive: 2.1, sees: 9, tire: 0.022 },   // (tire: how much slower it gets each second)
};
const { hypot, sin, cos, atan2, min, max, abs, random, PI } = Math, TAU = PI * 2, wrap = (a) => atan2(sin(a), cos(a));
export const YAW = (dx, dz) => atan2(dx, -dz);   // (0 looks along -z, as the player's facing)

// can someone r wide run straight from here to there? free(x, z, r)
export function clear(free, x0, z0, x1, z1, r = 0.55, from = 0) { const d = hypot(x1 - x0, z1 - z0), n = max(1, Math.ceil(d / 1.2)); for (let i = from; i <= n; i++) { const u = i / n; if (!free(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, r)) return false; } return true; }
// how many of eight ways are open for m metres, and the most open one near yaw
export function open(free, x, z, m, yaw = 0) { let n = 0, best = null, bw = 9; for (let i = 0; i < 8; i++) { const a = i * PI / 4; if (!clear(free, x, z, x + sin(a) * m, z - cos(a) * m, 0.5)) continue; n++; const w = abs(wrap(a - yaw)); if (w < bw) { bw = w; best = a; } } return { n, best }; }
// which heap of leaves to race to: not too near or far, ahead of you rather than behind, nothing in the way
export function goal(piles, free, x, z, yaw, not = null) { let best = null, bw = 1e9; for (const p of piles) { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); if (p === not || d < E.race.far[0] || d > E.race.far[1]) continue; const a = abs(wrap(YAW(dx, dz) - yaw)); if (a > E.race.cone) continue; const w = abs(d - 60) / 30 + a; if (w < bw && clear(free, x, z, p.x, p.z, 0.6)) { bw = w; best = p; } } return best; }
// how fast they run: they wait for you a little, and come home at a pace a good runner beats
// (lost: how many races in a row you have lost to them: each makes them a little slower)
export function pace(mine, theirs, lost = 0) { const R = E.race, lead = mine - theirs; return max(0.8, 1 - 0.07 * lost) * (lead > R.lead * 2 ? R.slow : lead > R.lead || (theirs < R.home && lead > 0) ? R.easy : lead < -R.lead ? R.run + 0.6 : R.run); }

// Someone who runs somewhere without running into things: turns to where it is free
export class Runner {
  constructor(x, z, yaw = 0) { this.x = x; this.z = z; this.yaw = yaw; this.v = 0; this.turn = 0; }
  go(dt, tx, tz, v, free, stop = 0.3) {
    const d = hypot(tx - this.x, tz - this.z), want = YAW(tx - this.x, tz - this.z); let a = want; if (d > 1.4) for (const o of [0, 0.45, -0.45, 0.95, -0.95, 1.5, -1.5]) { a = want + o; if (free(this.x + sin(a) * 1.3, this.z - cos(a) * 1.3, 0.45)) break; }
    const q = wrap(a - this.yaw), t = max(-1, min(1, q / max(1e-3, dt * 9))) * 9 * dt; this.yaw = wrap(this.yaw + (abs(t) < abs(q) ? t : q)); this.turn = q; const w = d < stop ? 0 : min(v, max(1.2, d * 3)) * max(0.25, cos(q)); this.v += (w - this.v) * min(1, dt * 7);
    const nx = this.x + sin(this.yaw) * this.v * dt, nz = this.z - cos(this.yaw) * this.v * dt; if (free(nx, nz, 0.3) || !free(this.x, this.z, 0.3)) { this.x = nx; this.z = nz; } else this.v *= 0.5; return d;
  }
  face(dt, yaw) { this.v += -this.v * min(1, dt * 8); const q = wrap(yaw - this.yaw); this.yaw = wrap(this.yaw + q * min(1, dt * 8)); this.turn = 0; }
}

// The notes: sheets of paper in the wind. It comes in gusts; in between they settle and slide
export class Notes {
  constructor(x, z, yaw, free, rnd = random) { this.yaw = yaw; this.free = free; this.t = 0; this.got = 0; this.off = rnd() * 9; this.list = Array.from({ length: E.notes.n }, (_, i) => ({ i, x, z, y: 1.2, vx: 0, vz: 0, k: 0.72 + rnd() * 0.45, side: (i / (E.notes.n - 1) - 0.5) * E.notes.fan + (rnd() - 0.5) * 0.3, p: rnd() * TAU, top: i % 3 === 1 ? 2.3 : 1, wait: i * 0.1, st: 'fly', on: 0 })); }
  gust(t = this.t) { return max(0, 0.34 + 0.72 * sin(t * 1.15 + 1.2) + 0.25 * sin(t * 2.9 + this.off)); }
  get left() { let n = 0; for (const s of this.list) if (s.st === 'fly') n++; return n; }
  step(dt) {
    this.t += dt; const g = this.gust(), end = this.t > E.notes.life; for (const s of this.list) { if (s.st !== 'fly') continue; if (this.t < s.wait) continue; const a = this.yaw + s.side + 0.35 * sin(this.t * 0.9 + s.p), v = E.notes.wind * s.k * (end ? 2 : min(1, 0.3 + g) * max(0.45, 1 - E.notes.calm * this.t)) * (this.t < 1.4 ? 1.35 : 1); s.vx += (sin(a) * v - s.vx) * min(1, dt * 2.4); s.vz += (-cos(a) * v - s.vz) * min(1, dt * 2.4);
      const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; if (this.free(nx, nz, 0.15)) { s.x = nx; s.z = nz; } else { s.side = -s.side - 0.8; s.vx *= -0.4; s.vz *= -0.4; }
      const h = end ? s.y + dt * (2 + (this.t - E.notes.life) * 5) : 0.12 + min(1, g) * s.top * (0.55 + 0.45 * sin(this.t * 2.1 + s.p)); s.y = end ? h : s.y + (max(0.1, h) - s.y) * min(1, dt * 3.4); if (s.y > 22) s.st = 'gone'; }
  }
  // the sheets somebody at (x, z), feet at y, has in reach now (with, near your hands: jumping gets the high ones)
  take(x, z, y, reach = E.notes.reach) { const out = []; for (const s of this.list) if (s.st === 'fly' && this.t > s.wait + 0.5 && hypot(s.x - x, s.z - z) < reach && s.y - y < E.notes.high && s.y - y > -0.6) { s.st = 'got'; this.got++; out.push(s); } return out; }
  near(x, z) { let b = null, bd = 1e9; for (const s of this.list) if (s.st === 'fly') { const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b; }
}

// The squirrel with the sandwich: dashes, looks round, dashes again, away from whoever is nearest
export class Thief {
  constructor(x, z, yaw, free, rnd = random) { this.x = x; this.z = z; this.yaw = yaw; this.free = free; this.rnd = rnd; this.t = 0; this.v = 0; this.dash = true; this.bt = 1.1; this.w = 0; this.st = 'run'; this.lead = null; }   // (lead: a place it runs to first, whoever is in the way)
  step(dt, px, pz) {
    const T = E.thief; this.t += dt; if (this.st !== 'run') { this.v *= max(0, 1 - dt * 9); return; }
    if (this.lead) { const lx = this.lead.x - this.x, lz = this.lead.z - this.z, l = hypot(lx, lz); if (l < 1 || this.t > 2.4 || !this.free(this.x + lx / l * 0.6, this.z + lz / l * 0.6, 0.2)) this.lead = null; else { this.yaw = YAW(lx, lz); this.v = 9.6; this.x += lx / l * this.v * dt; this.z += lz / l * this.v * dt; return; } }
    if ((this.bt -= dt) <= 0) { this.dash = !this.dash; this.bt = T.beat[this.dash ? 1 : 0] * (0.8 + this.rnd() * 0.5); if (this.dash) this.w = (this.rnd() - 0.5) * 1.5; }
    const d = hypot(this.x - px, this.z - pz), away = YAW(this.x - px, this.z - pz), late = this.t > T.life; let want = away + this.w * (d > 4 ? 1 : 0.5); if (d > T.sees && !late) want = this.yaw + this.w * dt;
    let a = want; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { a = want + o; if (this.free(this.x + sin(a) * 2.4, this.z - cos(a) * 2.4, 0.4) && this.free(this.x + sin(a) * 1.1, this.z - cos(a) * 1.1, 0.35)) break; }
    const q = wrap(a - this.yaw), m = dt * 6.5; this.yaw = wrap(this.yaw + max(-m, min(m, q))); const v = late ? 11 : (this.dash ? T.dash : d > T.sees ? 2.2 : T.trot) * max(0.6, 1 - T.tire * this.t); this.v += (v * max(0.35, cos(q)) - this.v) * min(1, dt * 6);
    const nx = this.x + sin(this.yaw) * this.v * dt, nz = this.z - cos(this.yaw) * this.v * dt; if (this.free(nx, nz, 0.2)) { this.x = nx; this.z = nz; } else { this.yaw = wrap(this.yaw + 0.9); this.v *= 0.6; } if (late && d > 30) this.st = 'away';
  }
  caught(px, pz, diving) { if (this.st !== 'run' || this.t < 0.9 || this.lead || hypot(this.x - px, this.z - pz) > (diving ? E.thief.dive : E.thief.reach)) return false; this.st = 'caught'; return true; }
}
