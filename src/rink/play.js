// Break the Ice: the rules, with no pictures (npm run rink plays it with made-up players). The Ice Arena is full of ice sculptures
// and the game starts in a minute. Point, shoot, and they burst. x across, y up, d away from you.
//  - A quick shot breaks what it hits. Hold for a slap shot: it goes through everything on its way.
//  - Every piece in a row without a miss is worth more, up to eight times. What stood on a broken piece falls and breaks too.
//  - Nine waves, then the big one. Each wave cleared gives time back.
export const DT = 1 / 120, FROM = [0.25, 0.12, 0], SPEED = 44, HEAVY = 58, WAIT = 0.2, WIND = 0.55, CLOCK = 60, BACK = 17.5, PUCK = 0.2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sin = Math.sin, cos = Math.cos, PI = Math.PI;
const B = (x, y, d, o = {}) => ({ k: 'block', x, y, d, r: 0.5, hp: 1, pts: 10, ...o });
const S = (k, x, y, d, r, o = {}) => ({ k, x, y, d, r, hp: 1, pts: 15, ...o });
// each wave: its pieces, how they move, and a line the first time
export const WAVES = [
  { name: 'Warm-up', make: () => [-4, -2, 0, 2, 4].map((x, i) => S(i % 2 ? 'star' : 'ball', x, 0.8, 7.4, 0.78)), say: ['Point and click. Break the ice!', 'Tap the ice to break it!'] },
  { name: 'The pyramid', make: () => { const L = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) L.push(B((i - (3 - r) / 2) * 1.12, 0.52 + r * 1.04, 8, { on: r ? [[r - 1, i], [r - 1, i + 1]] : null, key: [r, i] })); return L; }, say: ['Break the bottom: the rest comes down.', 'Break the bottom: the rest comes down.'] },
  { name: 'Crossing', make: () => [0, 1, 2, 3, 4, 5].map(i => S('fish', 0, 0.8 + (i % 2) * 1.6, 7.6 + (i % 2) * 2.2, 0.72, { i })), move: (p, t) => { const w = 6, s = p.i % 2 ? -1 : 1; p.x = s * (((t * 3 + p.i * 3.9 + w) % (w * 2)) - w); p.y = 0.9 + (p.i % 2) * 1.7 + sin(t * 3 + p.i) * 0.25; } },
  { name: 'Domino day', make: () => Array.from({ length: 9 }, (_, i) => B((i - 4) * 0.72, 0.9, 5.6 + i * 1, { k: 'slab', r: 0.62, pts: 8 })), say: ['Hold, then let go: a slap shot goes through them all.', 'Hold, then let go: a slap shot goes through them all.'] },
  { name: 'Round and round', make: () => Array.from({ length: 8 }, (_, i) => S(i % 2 ? 'star' : 'heart', 0, 2.4, 8, 0.6, { i })), move: (p, t) => { const a = t * 1.1 + p.i * PI / 4; p.x = cos(a) * 2.9; p.y = 2.95 + sin(a) * 2.15; } },
  { name: 'Peekaboo', make: () => Array.from({ length: 7 }, (_, i) => S('squirrel', (i - 3) * 1.6, 0.2, 8.4, 0.72, { i, pts: 20 })), move: (p, t) => { const u = sin(t * 1.7 + p.i * 2.4); p.y = -0.9 + 1.95 * clamp(u * 1.8 + 0.4, 0, 1); p.safe = p.y < -0.1; } },
  { name: 'The train', make: () => Array.from({ length: 7 }, (_, i) => (i ? B(0, 0.95, 8, { i, r: 0.62, pts: 15 }) : S('engine', 0, 1, 8, 0.95, { i, hp: 2, pts: 40 }))), move: (p, t) => { const s = ((t * 3.4 - p.i * 1.75 + 9) % 30 + 30) % 30; p.x = s < 18 ? s - 9 : 40; p.d = 8 + sin(p.x * 0.35) * 1.2; } },
  { name: 'The wall', make: () => { const L = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) L.push(B((i - 3) * 1.1 + (r % 2) * 0.28, 0.52 + r * 1.04, 8.6, { on: r ? [[r - 1, i]] : null, key: [r, i], pts: 6 })); return L; } },
  { name: 'Falling stars', make: () => Array.from({ length: 9 }, (_, i) => S('star', (i * 2.9) % 9 - 4.5, 8, 7.4 + (i % 3) * 1.3, 0.62, { i, pts: 20 })), move: (p, t) => { const c = 4.2, u = ((t * 0.62 + p.i * 0.47) % c) / c; p.y = 7 - u * 7.6; p.x = ((p.i * 2.9) % 9) - 4.5 + sin(t * 1.4 + p.i) * 0.8; p.safe = p.y < 0; } },
  { name: 'The big one', boss: true, make: () => [S('king', 0, 2.6, 10, 2.25, { hp: 16, pts: 25 })], move: (p, t) => { p.x = sin(t * 0.8) * 2.6 * (0.4 + 0.6 * (1 - p.hp / 16)); p.y = 2.6 + Math.abs(sin(t * 2.4)) * 0.5; }, say: ['Everything you have got!', 'Everything you have got!'] },
];
export const MEDALS = [['gold', 9000], ['silver', 5500], ['bronze', 2500]], MULT = (n) => 1 + Math.min(7, Math.floor(n / 4)), BONUS = [0, 3, 3, 3, 4, 4, 4, 4, 4, 6];

export class RinkPlay {
  constructor() { this.on = {}; this.reset(); }
  reset() { this.t = 0; this.acc = 0; this.clock = CLOCK; this.score = 0; this.run = 0; this.best = 0; this.shots = 0; this.hits = 0; this.broke = 0; this.pucks = []; this.cool = 0; this.over = false; this.won = false; this.wave = -1; this.pause = 0.4; this.pieces = []; this.wt = 0; this.wind = 0; }
  get mult() { return MULT(this.run); }
  next() { this.wave++; const W = WAVES[this.wave]; if (!W) { this.won = this.over = true; this.score += Math.round(this.clock) * 50; this.say('won'); return; } this.wt = 0; this.pieces = W.make().map((p, n) => ({ ...p, n, hx: p.x, hy: p.y, full: p.hp, gone: false, vy: 0, fall: false, hurt: 0 })); if (W.move) for (const p of this.pieces) W.move(p, 0); this.pucksOut = 0; this.say('wave', this.wave, W); }
  // a shot at a place; q: how long you held (0..1)
  shoot(x, y, d, q = 0) { if (this.over || this.cool > 0) return false; const heavy = q >= 0.95, a = [x - FROM[0], y - FROM[1], d - FROM[2]], l = Math.hypot(...a) || 1, v = heavy ? HEAVY : SPEED; this.pucks.push({ x: FROM[0], y: FROM[1], d: FROM[2], vx: a[0] / l * v, vy: a[1] / l * v, vd: a[2] / l * v, heavy, hit: 0, t: 0 }); this.cool = WAIT; this.shots++; this.say('shot', heavy, x); return true; }
  step(dt) { this.acc += Math.min(dt, 0.1); while (this.acc >= DT) { this.acc -= DT; this.tick(DT); } }
  tick(dt) {
    this.t += dt; if (this.cool > 0) this.cool -= dt; if (this.over) return this.move(dt);
    if (this.wave >= 0 && this.pause <= 0) { const was = this.clock; this.clock = Math.max(0, this.clock - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 10) this.say('tick', Math.ceil(this.clock)); if (this.clock <= 0) { this.over = true; this.say('time'); return; } }
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) this.next(); }
    this.move(dt); const W = WAVES[this.wave]; if (W && this.pause <= 0 && !this.over && this.pieces.every(p => p.gone)) { const b = BONUS[this.wave]; this.clock = Math.min(99, this.clock + b); this.score += 100; this.pause = this.wave === WAVES.length - 1 ? 1.6 : 0.75; this.say('clear', this.wave, b); }
  }
  move(dt) {
    this.wt += dt; const W = WAVES[this.wave]; for (const p of this.pieces) { if (p.gone) continue; if (p.hurt > 0) p.hurt -= dt; if (W && W.move && !p.fall) W.move(p, this.wt, this); if (p.on && !p.fall && p.on.every(k => { const o = this.pieces.find(q => q.key && q.key[0] === k[0] && q.key[1] === k[1]); return !o || o.gone || o.fall; })) { p.fall = true; p.vy = 0; } if (p.fall) { p.vy -= 16 * dt; p.y += p.vy * dt; if (p.y < 0.4) this.break(p, 'fall'); } }
    for (const k of this.pucks) {
      k.t += dt; const d0 = k.d; k.x += k.vx * dt; k.y += k.vy * dt; k.d += k.vd * dt; if (k.y < 0.06) { k.y = 0.06; k.vy = Math.abs(k.vy) * 0.3; } let hit = null, far = 1e9;
      if (!k.dead) for (const p of this.pieces) { if (p.gone || p.safe || k.last === p) continue; const e = clamp(p.d, d0, k.d), u = (e - d0) / ((k.d - d0) || 1), hx = k.x - k.vx * dt * (1 - u), hy = k.y - k.vy * dt * (1 - u); if (Math.hypot(hx - p.x, hy - p.y, e - p.d) < p.r + PUCK && p.d < far) { far = p.d; hit = p; } }
      if (hit) { k.hit++; k.last = hit; this.hits++; const w = k.heavy ? 3 : 1; hit.hp -= w; if (hit.hp <= 0) this.break(hit, k.heavy ? 'slap' : 'shot'); else { hit.hurt = 0.25; this.run++; this.best = Math.max(this.best, this.run); this.score += hit.pts * this.mult; this.say('crack', hit); } if (!k.heavy || hit.hp > 0) { k.dead = true; k.vd *= -0.2; k.vx += (Math.random() - 0.5) * 8; k.vy = 4; } }
      if (k.dead) k.vy -= 16 * dt; if (k.d > BACK && !k.out) { k.out = true; k.dead = true; k.vd *= -0.25; if (!k.hit) { this.run = 0; this.say('miss', k); } }
    }
    if (this.pucks.length && this.pucks[0].t > 1.6) this.pucks.shift();
  }
  break(p, how) { p.gone = true; this.broke++; this.run++; this.best = Math.max(this.best, this.run); const n = p.pts * this.mult; this.score += n; this.say('break', p, n, how); }
  say(k, ...a) { const f = this.on[k]; if (f) f(...a); }
}
// where to shoot to hit a piece that moves: it is where it will be when the puck gets there
export function lead(play, p) { const W = WAVES[play.wave]; const t = Math.hypot(p.d, p.x) / SPEED; if (!W || !W.move || p.fall) return [p.x, p.y, p.d]; const q = { ...p }; W.move(q, play.wt + t, play); return q.safe ? null : [q.x, q.y, q.d]; }
