// Chance encounters on campus, the rules (no three.js in here: npm run play tries them out): somebody runs up and says
// "Race you to those leaves!", a gust takes their notes across the lawn, a squirrel has their sandwich, or goslings have lost
// their mother and follow you. Nothing to
// agree to and nothing to lose: join in by running, or walk on. How it looks and sounds: meets.js.
export const E = {
  first: 45, every: [65, 110], after: 2.4,       // [s] of roaming before the first; between two; before a second race
  from: [15, 24], come: 7.6, near: 3.6, late: 10, // [m] where they come from (out of your sight); [m/s]; [m] how near; [s] or they give up
  race: { far: [38, 92], cone: 1.3, set: 2.1, slow: 4.6, easy: 5.3, run: 6.05, home: 9, lead: 0.8, max: 45 },
  notes: { n: 7, life: 30, wind: 5.8, calm: 0.03, reach: 1.3, high: 2.35, fan: 1.7 },   // (calm: how much of the wind drops each second)
  thief: { life: 26, dash: 8.1, trot: 4.2, beat: [1.0, 0.8], reach: 1.35, dive: 2.1, sees: 9, tire: 0.022 },   // (tire: how much slower it gets each second)
  brood: { n: 5, slots: [[0.7, -0.75], [0.85, 0.8], [1.6, -0.3], [1.55, 1.25], [1.7, -1.35]], v: 6.4, lose: 7, call: 2.8, far: [34, 58], home: 6.5, stray: [4.5, 7.5], strays: 2, max: 80 },   // (slots: [m] behind you and to the side, where each goes: around your heels, where you see them; v: a little slower than you run; lose: this far off they sit down; call: this near they join again; strays: how often one stops to look at something)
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

// The goslings: they go at your heels, along the way you went. Run on and on and they fall behind and sit down; now and then
// the last one stops to look at something. Come near and they join again. Near their mother they run to her
export class Brood {
  constructor(x, z, yaw, free, rnd = random) {
    this.free = free; this.rnd = rnd; this.t = 0; this.trail = []; this.wait = E.brood.stray[1]; this.strays = 0; this.home = 0; this.mum = null; this.rush = false;
    this.list = Array.from({ length: E.brood.n }, (_, i) => ({ i, x: x + sin(i * 2.4) * 0.5, z: z + cos(i * 2.4) * 0.5, yaw, v: 0, st: 'line', t: 0, down: 0 })); this.line = this.list.slice();
  }
  // s metres behind whoever they follow, along their way, and w to the side of it
  at(s, w = 0) { const T = this.trail; for (let i = T.length - 1; i > 0; i--) { const a = T[i], b = T[i - 1], d = hypot(a.x - b.x, a.z - b.z) || 1e-6; if (s <= d || i === 1) { const u = min(1, s / d), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, x = a.x + ux * d * u, z = a.z + uz * d * u; return this.free(x - uz * w, z + ux * w, 0.15) ? { x: x - uz * w, z: z + ux * w } : { x, z }; } s -= d; } return T[0]; }
  drop(c, st) { c.st = st; c.t = 0; const i = this.line.indexOf(c); if (i >= 0) this.line.splice(i, 1); }
  // px, pz: whoever they follow. What happened: 'lost', 'stray', 'back', 'home' (one each), or ''
  step(dt, px, pz) {
    const B = E.brood, T = this.trail, l = T[T.length - 1]; let ev = ''; this.t += dt; this.lv = (this.lv || 0) + (min(9, l ? hypot(px - this.lx, pz - this.lz) / dt : 0) - (this.lv || 0)) * min(1, dt * 8); this.lx = px; this.lz = pz; if (!l || hypot(px - l.x, pz - l.z) > 0.2) { T.push({ x: px, z: pz }); if (T.length > 120) T.shift(); }
    if ((this.wait -= dt) <= 0) { this.wait = B.stray[0] + this.rnd() * (B.stray[1] - B.stray[0]); const c = this.line[this.line.length - 1]; if (!this.rush && this.strays < B.strays && this.line.length > 2 && c.v > 1 && !(this.mum && hypot(this.mum.x - c.x, this.mum.z - c.z) < 12)) { this.strays++; this.drop(c, 'stray'); ev = 'stray'; } }
    for (const c of this.list) {
      c.t += dt; let tx = c.x, tz = c.z, v = 0, near = 0.15; const d = hypot(px - c.x, pz - c.z);
      if (this.mum && c.st !== 'home' && c.st !== 'stray' && hypot(this.mum.x - c.x, this.mum.z - c.z) < B.home) { this.drop(c, 'home'); c.slot = this.home++; ev = 'home'; }
      if (c.st === 'line') { const o = B.slots[c.i], q = this.at(o[0], o[1]) || c, e = hypot(q.x - c.x, q.z - c.z); tx = q.x; tz = q.z; v = min(this.rush ? 12 : B.v - c.i * 0.12, e * 4 + (e > 0.3 ? this.lv * 0.9 : 0)); if (!this.rush && d > B.lose + c.i * 0.3) { this.drop(c, 'lost'); ev = 'lost'; } }
      else if (c.st === 'home') { const a = c.slot * 1.25 + 0.6; tx = this.mum.x + sin(a) * 0.62; tz = this.mum.z - cos(a) * 0.62; const e = hypot(tx - c.x, tz - c.z); v = min(B.v, e * 5); }
      else { c.down = c.st === 'stray' && sin(c.t * 2.2) > -0.2 ? 1 : 0; if (d < B.call && c.t > 0.8) { c.st = 'line'; c.t = 0; c.down = 0; this.line.push(c); ev = 'back'; } }
      const e = hypot(tx - c.x, tz - c.z); c.v += ((e < near ? 0 : v) - c.v) * min(1, dt * 9); if (e > 0.02) { const q = wrap(YAW(tx - c.x, tz - c.z) - c.yaw); if (e > near) c.yaw = wrap(c.yaw + q * min(1, dt * 11)); const m = min(e, c.v * dt); c.x += (tx - c.x) / e * m; c.z += (tz - c.z) / e * m; } else if (c.st === 'lost') c.yaw = wrap(c.yaw + wrap(YAW(px - c.x, pz - c.z) - c.yaw) * min(1, dt * 4));
    }
    return ev;
  }
  // the rest go to their mother on their own
  go() { for (const c of this.list) if (c.st !== 'home') { this.drop(c, 'home'); c.slot = this.home++; } }
  // the nearest one that is not with you
  astray(x, z) { let b = null, bd = 1e9; for (const c of this.list) if (c.st === 'lost' || c.st === 'stray') { const d = hypot(c.x - x, c.z - z); if (d < bd) { bd = d; b = c; } } return b; }
  get all() { return this.home === this.list.length; }
}
// where their mother is: some way off, ahead rather than behind, on a lawn she fits on, with a clear way there. grass(x, z)
export function nest(free, grass, x, z, yaw, rnd = random) { const B = E.brood; for (let i = 0; i < 40; i++) { const a = yaw + (rnd() - 0.5) * (0.6 + i * 0.12), d = B.far[0] + rnd() * (B.far[1] - B.far[0]), nx = x + sin(a) * d, nz = z - cos(a) * d; if (grass(nx, nz) && free(nx, nz, 1.6) && clear(free, x, z, nx, nz, 0.6)) return { x: nx, z: nz }; } return null; }
