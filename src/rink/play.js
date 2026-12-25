// Break the Ice: the rules, with no pictures (npm run rink plays it with made-up players). Old 31, a giant goalie made of ice, has
// not let one in since 1931. You have three short periods to break him. x across, y up, d away from you.
//  - A quick shot is worth 1, a held one (a slap shot) 4, and it goes on through whatever it breaks.
//  - He watches where you point and slides and reaches there: what you point at for long, he covers. Point one way, shoot the other,
//    and it is a goal. What you broke off him he can't save with.
//  - Three shots at the same spot and he has seen through you: he catches the next ones. Shoot somewhere else.
//  - Break his chest and he falls apart: only his head is left, hopping about in front of the net until the horn. The sooner, the longer
//    you have for the stars in the net. The next period he is frozen together again, bigger and angrier.
//  - From the second period he throws snowballs (hit them back) and a pane of the glass lights up (off the glass, onto his head). In the
//    third the Zamboni crosses: hit it four times and it turns and drives through him.
//  - Goals and what you break in a row are worth more, up to four times. A shot that hits nothing costs half the run, a snowball in the face all of it.
export const DT = 1 / 120, SPEED = 44, HEAVY = 58, WAIT = 0.34, WIND = 0.5, PUCK = 0.17, SLAP = 4;
export const NET = { d: 10.6, w: 3.6, h: 4 }, GLASS = { d: 15.3, x: 5.75, y: 2.25, r: 1.1 }, BODY = 9.7, ZAM = { d: 7.4, v: 2.9, hw: 2.1, h: 2.1, hp: 4, out: 11 };   // (GLASS.d: the end boards)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sin = Math.sin, near = (k, dt) => 1 - Math.exp(-k * dt), to = (v, a, m) => v + clamp(a - v, -m, m);
// the three periods: how long, how big he is, how fast he slides and reaches, what his parts take, what else comes
export const PERIODS = [
  { clock: 22, size: 0.96, v: 2.5, reach: 4, hand: 2, pad: 2, chest: 5, mask: 2, wall: true, won: 500 },
  { clock: 26, size: 1.06, v: 3.4, reach: 6, hand: 3, pad: 3, chest: 11, mask: 3, snow: 5.2, glass: 6.5, won: 750 },
  { clock: 30, size: 1.2, v: 4.2, reach: 8, hand: 4, pad: 4, chest: 14, mask: 4, snow: 4.6, glass: 6.5, zam: [10, 20], won: 1000 },
];
export const PTS = { crack: 10, piece: 50, chest: 150, block: 20, goal: 100, corner: 50, five: 100, hat: 200, star: 40, open: 10, head: 75, glass: 100, back: 75, zam: 20, ram: 300, horn: 100 };
export const MEDALS = [['gold', 28000], ['silver', 13000], ['bronze', 4000]], MULT = (n) => 1 + Math.min(3, Math.floor(n / 8)), BREAK = 3;
// what there is to find out, for the card: [id, its name, how]
export const TRICKS = [['corner', 'Top shelf', 'Score in a top corner'], ['five', 'Five hole', 'Score between his legs'], ['hat', 'Hat trick', 'Three goals in a row'], ['glass', 'Off the glass', 'Hit the lit pane beside the net'], ['back', 'Return to sender', 'Hit his snowball back'], ['head', 'Use your head', 'Shoot his head into the net'], ['ram', 'Zamboni express', 'Hit the Zamboni four times'], ['horn', 'Buzzer beater', 'Score as the horn sounds']];
// his parts at size 1, from the middle of his feet: [x, y, half width, half height, how far towards you]. s: which side (-1 left)
const PARTS = { hand0: [-1.55, 2.15, 0.46, 0.56, 0.55], hand1: [1.55, 2.25, 0.52, 0.5, 0.55], pad0: [-0.64, 0.95, 0.47, 0.95, 0.3], pad1: [0.64, 0.95, 0.47, 0.95, 0.3], chest: [0, 2.35, 0.92, 0.72, 0], mask: [0, 3.5, 0.62, 0.64, 0.05] };
export const ORDER = ['hand0', 'hand1', 'pad0', 'pad1', 'mask', 'chest'];

export class RinkPlay {
  constructor(seed = 1) { this.on = {}; this.seed = seed; this.reset(); }
  rnd() { this.sd = (this.sd * 16807) % 2147483647; return this.sd / 2147483647; }
  reset() {
    this.sd = (this.seed = (this.seed * 48271 + 11) % 2147483647) || 7; this.t = 0; this.acc = 0; this.score = 0; this.run = 0; this.best = 0; this.shots = 0; this.goals = 0; this.broke = 0; this.inRow = 0; this.same = 0; this.lx = 99; this.ly = 0; this.pucks = []; this.cool = 0; this.over = false; this.period = -1; this.made = -1; this.zams = 0; this.rammed = false; this.lob = null; this.won = [false, false, false];
    this.tally = { goals: [0, 0], ice: [0, 0], stars: [0, 0], tricks: [0, 0], won: [0, 0] }; this.tricks = {}; this.ax = 0; this.ay = 2; this.px = 0; this.winding = 0; this.pieces = []; this.balls = []; this.zam = null; this.glass = null; this.g = null; this.phase = 'wait'; this.pt = 0; this.clock = PERIODS[0].clock;
  }
  get mult() { return MULT(this.run); } get P() { return PERIODS[this.period]; } get playing() { return this.phase === 'play' || this.phase === 'horn'; }
  say(k, ...a) { const f = this.on[k]; if (f) f(...a); }
  // points: how many, for what (a row of the card), and where they go up
  add(n, what, count = 1, mult = this.mult) { const v = n * mult; this.score += v; this.tally[what][0] += count; this.tally[what][1] += v; return v; }
  hit(n = 1) { this.run += n; this.best = Math.max(this.best, this.run); }
  trick(id, n, x, y, d) { const first = !this.tricks[id]; this.tricks[id] = (this.tricks[id] || 0) + 1; const v = this.add(n, 'tricks'); this.say('trick', id, v, x, y, d, first); return v; }

  // ---- a period
  next() {
    const i = ++this.period, P = PERIODS[i]; this.clock = P.clock; this.phase = 'play'; this.pt = 0; this.inRow = 0; this.pucks = []; this.zam = null; this.snowT = (P.snow || 0) * 0.55; this.glassT = 3; this.starT = 0; if (this.made !== i) this.form(i); this.say('period', i, P);
  }
  // old 31 for period i, whole again (and in the first period the wall in front of him)
  form(i) {
    const P = PERIODS[i]; this.made = i; const s = P.size, g = this.g = { x: 0, v: 0, y: 0, s, lean: 0, dizzy: 0, wind: 0, hurt: 0, alive: true, head: null, parts: {}, gap: 0, lunge: null };
    for (const k of ORDER) { const [x, y, hw, hh, f] = PARTS[k], hp = k === 'chest' ? P.chest : k === 'mask' ? P.mask : k[0] === 'h' ? P.hand : P.pad; g.parts[k] = { k, bx: x * s, by: y * s, x: x * s, y: y * s, hw: hw * s, hh: hh * s, d: BODY - f, hp, full: hp, gone: false, hurt: 0, side: k.endsWith('0') ? -1 : k.endsWith('1') ? 1 : 0 }; }
    this.pieces = []; if (P.wall) for (let r = 0; r < 3; r++) for (let j = 0; j < 4 - r; j++) this.pieces.push({ k: 'block', x: (j - (3 - r) / 2) * 1.16, y: 0.54 + r * 1.08, d: 6.6, hw: 0.54, hh: 0.54, on: r ? [[r - 1, j], [r - 1, j + 1]] : null, key: [r, j], vy: 0, fall: false, gone: false });
    this.say('form', i);
  }
  // where you point (on the plane of the net): he sees it a moment later
  aim(x, y) { this.ax = x; this.ay = y; }
  // a shot at a place; q: how long you held (0..1)
  shoot(x, y, d, q = 0) {
    if (this.phase !== 'play' || this.cool > 0) return false; const heavy = q >= 0.95, fx = this.px + 0.25, a = [x - fx, y - 0.12, d], l = Math.hypot(...a) || 1, v = heavy ? HEAVY : SPEED;
    const k = { x: fx, y: 0.12, d: 0, vx: a[0] / l * v, vy: a[1] / l * v, vd: a[2] / l * v, heavy, pow: heavy ? SLAP : 1, hit: 0, t: 0, fly: true, wide: d > NET.d + 1 && Math.abs(x) > NET.w + 0.6 }; this.pucks.push(k); const w = NET.d / d; this.same = d > 8 && Math.hypot(fx + (x - fx) * w - this.lx, y * w - this.ly) < 0.9 ? this.same + 1 : 0; if (!this.same) { this.lx = fx + (x - fx) * w; this.ly = y * w; } k.read = this.same >= 3; this.cool = WAIT; this.shots++; this.say('shot', heavy, x); return k;
  }
  // everything a shot can hit now, the nearest first: { k, x, y, d, hw, hh }
  targets() {
    const L = []; if (!this.playing) return L; for (const b of this.balls) if (!b.back) L.push({ k: 'snow', x: b.x, y: b.y, d: b.d, hw: b.r, hh: b.r, o: b }); for (const p of this.pieces) if (!p.gone) L.push(p); const z = this.zam; if (z && z.st === 'go') L.push({ k: 'zam', x: z.x, y: ZAM.h / 2, d: ZAM.d, hw: ZAM.hw, hh: ZAM.h / 2, o: z });
    const g = this.g; if (g.alive) for (const k of ORDER) { if (!g.parts[k].gone) L.push(g.parts[k]); } else if (g.head && g.head.on) L.push({ k: 'head', x: g.head.x, y: g.head.y, d: BODY, hw: g.head.r, hh: g.head.r, o: g.head }); if (this.glass) L.push({ k: 'glass', x: this.glass.s * GLASS.x, y: GLASS.y, d: GLASS.d, hw: GLASS.r, hh: GLASS.r, o: this.glass }); return L.sort((a, b) => a.d - b.d);
  }

  step(dt) { this.acc += Math.min(dt, 0.1); while (this.acc >= DT) { this.acc -= DT; this.tick(DT); } }
  tick(dt) {
    this.t += dt; this.pt += dt; if (this.cool > 0) this.cool -= dt; if (this.over) { this.goalie(dt); return; } if (this.phase === 'wait') return; const P = this.P;
    this.px += (clamp(this.ax * 0.42, -1.7, 1.7) - this.px) * near(3.2, dt);
    if (this.phase === 'play') {
      const was = this.clock; this.clock = Math.max(0, was - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock <= 5) this.say('tick', Math.ceil(was) - 1);
      this.things(dt, P); if (this.clock <= 0) { this.phase = 'horn'; this.pt = 0; this.say('horn', this.period); }
    } else if (this.phase === 'horn') {   // (a puck in the air when the horn goes still counts)
      if (this.pt > 0.45 && !this.pucks.some(k => k.fly)) this.close();
    } else if (this.phase === 'break') { if (this.made === this.period && this.pt >= 1.2) this.form(this.period + 1); if (this.pt >= BREAK) this.next(); }
    if (this.g) this.goalie(dt); this.blocks(dt); this.fly(dt);
  }
  close() {
    const i = this.period, P = this.P, w = this.won[i]; this.pucks = []; this.balls = []; this.pieces = []; this.glass = null; if (this.zam && this.zam.st === 'go') this.zam = null; if (w) this.add(P.won, 'won', 1, 1); this.phase = 'break'; this.pt = 0;
    if (i === PERIODS.length - 1) { this.over = true; this.phase = 'end'; } this.say('closed', i, w, P.won); if (this.over) this.say('over', w);
  }

  // ---- what else comes: snowballs, the lit pane, the Zamboni, the stars in an empty net
  things(dt, P) {
    const g = this.g, played = P.clock - this.clock;
    if (P.snow && g.alive && g.dizzy <= 0) { if (g.wind > 0) { g.wind -= dt; if (g.wind <= 0) { const h = g.parts[g.arm]; if (!h.gone) { const b = { x: g.x + h.x, y: h.y + g.y + 0.5, d: BODY - 0.8, r: 0.5, t: 0, T: 1.25, x0: g.x + h.x, y0: h.y + g.y + 0.5 }; this.balls.push(b); this.say('throw', b); } } } else if ((this.snowT -= dt) <= 0) { const L = ['hand1', 'hand0'].filter(k => !g.parts[k].gone); this.snowT = P.snow; if (L.length && this.clock > 2) { g.arm = L[Math.floor(this.rnd() * L.length)]; g.wind = 0.75; this.say('windup', g.arm); } } }
    for (const b of this.balls) { b.t += dt; if (b.back) { const u = clamp(b.t / 0.32, 0, 1); b.x = b.x1 + (g.x - b.x1) * u; b.y = b.y1 + ((g.alive ? 3.2 * g.s + g.y : 0.6) - b.y1) * u + sin(u * Math.PI) * 0.4; b.d = b.d1 + (BODY - b.d1) * u; if (u >= 1) { b.done = true; this.bonk(3, 0.9, 'back'); } } else { const u = b.t / b.T; b.x = b.x0 + (this.px - b.x0) * u; b.d = (BODY - 0.8) * (1 - u) + 0.2; b.y = b.y0 + (1.5 - b.y0) * u + sin(u * Math.PI) * 1.3; b.r = 0.5; if (u >= 1) { b.done = true; this.run = 0; this.cool = 0.5; this.say('splat'); } } } if (this.balls.some(b => b.done)) this.balls = this.balls.filter(b => !b.done);
    if (P.glass) { if (this.glass) { this.glass.t -= dt; if (this.glass.t <= 0) this.glass = null; } else if (g.alive && (this.glassT -= dt) <= 0 && this.clock > 2.5) { this.glassT = P.glass; this.glass = { s: this.rnd() < 0.5 ? -1 : 1, t: 3.6 }; this.say('pane', this.glass.s); } }
    const z = this.zam; if (!z) { const n = this.zams; if (P.zam && !this.rammed && n < P.zam.length && played >= P.zam[n]) { this.zams = n + 1; const s = this.rnd() < 0.5 ? -1 : 1; this.zam = { s, x: -s * ZAM.out, d: ZAM.d, h: 0, hp: ZAM.hp, st: 'go', t: 0 }; this.say('zam', s); } }
    if (!g.alive) { this.starT -= dt; if (this.starT <= 0 && this.pieces.filter(p => p.k === 'star' && !p.gone).length < 2) { this.starT = 0.6; let x, y, n = 0; do { x = (this.rnd() * 2 - 1) * 2.8; y = 0.8 + this.rnd() * 2.5; } while (n++ < 12 && this.pieces.some(p => !p.gone && Math.hypot(p.x - x, p.y - y) < 1.3)); this.pieces.push({ k: 'star', x, y, d: NET.d - 0.2, hw: 0.5, hh: 0.5, gone: false, born: this.t }); } }
  }

  // ---- old 31
  goalie(dt) {
    const g = this.g, P = PERIODS[this.made], s = g.s, A = g.parts, free = this.phase !== 'play', up = (this.over || (this.phase === 'break' && this.made === this.period)) && !this.won[this.period]; if (g.hurt > 0) g.hurt -= dt; for (const k of ORDER) if (A[k].hurt > 0) A[k].hurt -= dt;
    const z = this.zam; if (z) this.drive(z, dt); if (!g.alive) return this.hop(g, dt);
    if (g.dizzy > 0) g.dizzy -= dt; const dz = g.dizzy > 0, legs = !A.pad0.gone + !A.pad1.gone, lim = NET.w - 1.5 * s; if (g.lunge) { g.lunge.t -= dt; if (g.lunge.t <= 0) g.lunge = null; }
    // he slides to where you point; no legs, no hurry
    const L = g.lunge, sway = sin(this.t * 1.7) * 0.35, ax = dz || free ? sway : L ? L.x : this.ax + sway * 0.4, ay = dz || free ? 2 : L ? L.y : this.ay, want = clamp(ax * 0.72, -lim, lim), top = P.v * (legs === 2 ? 1 : legs ? 0.72 : 0.5) * (dz ? 0.4 : 1), v = clamp((want - g.x) * 5, -top, top); g.v += (v - g.v) * near(9, dt); g.x += g.v * dt;
    g.y = to(g.y, legs ? (legs === 1 ? -0.12 * s : 0) : -1.45 * s, 5 * dt); const rx = ax - g.x, ry = ay - g.y, r = P.reach * (L ? 1.5 : 1) * (dz ? 0.4 : 1) * dt, mid = Math.abs(rx) < 0.95 * s && ry > 1.5 * s && ry < 4.1 * s;
    for (const k of ['hand0', 'hand1']) { const h = A[k]; if (h.gone) continue; let x = h.bx, y = h.by; const other = A[k === 'hand0' ? 'hand1' : 'hand0']; if (up) { x = h.side * 1.6 * s; y = 3.7 * s; } else if (g.wind > 0 && g.arm === k) { x = h.side * 1.5 * s; y = 3.6 * s; } else if (!dz && !free && (rx * h.side > 0.95 * s || (mid && (other.gone || rx * h.side >= 0) && !(g.wind > 0 && g.arm !== k && other.gone))) && ry > 1.2 * s) { const cx = h.side * 0.75 * s, cy = 2.6 * s, dx = rx - cx, dy = ry - cy, l = Math.hypot(dx, dy) || 1, m = Math.min(l, 1.55 * s); x = cx + dx / l * m; y = Math.max(1.2 * s, cy + dy / l * m); } h.x = to(h.x, x, r); h.y = to(h.y, y, r); }
    // the pads: one kicks out for a low one; sliding fast opens a hole between them
    g.gap += ((dz ? 0.5 : Math.min(0.62, Math.abs(g.v) * 0.17)) - g.gap) * near(8, dt); for (const k of ['pad0', 'pad1']) { const p = A[k]; let x = p.bx + p.side * g.gap * s; if (!dz && !free && ry < 1.5 * s && rx * p.side > 1 * s) x = p.side * Math.min(1.75 * s, Math.abs(rx)); p.x = to(p.x, x, r * 0.9); }
    // all of him goes when the chest goes
    if (A.chest.gone && g.alive) this.fallApart();
  }
  fallApart() { const g = this.g, A = g.parts; g.alive = false; g.wind = 0; g.dizzy = 0; let n = 0; for (const k of ORDER) if (!A[k].gone) { A[k].gone = true; n++; this.broke++; const v = this.add(PTS.piece, 'ice'); this.say('piece', A[k], v, 'fall', g.x + A[k].x, g.y + A[k].y); } this.glass = null; this.won[this.period] = true; g.head = { x: g.x, y: 2.4 * g.s, vx: 0, vy: 3, r: 0.62 * g.s, on: true, t: 0, dir: 1, spin: 0 }; this.starT = 0.5; this.say('apart', this.period, n); }
  // only the head is left: it hops up and down in front of the net and still thinks it can save
  hop(g, dt) {
    const h = g.head; if (!h) return; h.t += dt; if (!h.on) { if (h.t > 1.7) { h.on = true; h.x = (this.rnd() - 0.5) * 3; h.y = 4.6; h.vy = 0; h.vx = 0; this.say('headback', h); } return; }
    h.vy -= 15 * dt; h.y += h.vy * dt; h.x += h.vx * dt; if (h.y < h.r) { h.y = h.r; if (this.over) { h.vy = h.vy < -1.6 ? -h.vy * 0.5 : 0; h.vx = -h.x * 0.9; if (!h.vy) return; } else { h.vy = 5.2 + this.rnd() * 2.4; h.vx = clamp((this.rnd() * 5.2 - 2.6 - h.x) * 1.3, -3.4, 3.4); } this.say('boing', h); } if (Math.abs(h.x) > 3) { h.x = Math.sign(h.x) * 3; h.vx *= -1; }
  }
  // something hit him on the head: hard, and he sees stars for a while
  bonk(n, sec, why) {
    const g = this.g, x = g.alive ? g.x : g.head.x, y = g.alive ? 3.4 * g.s + g.y : g.head.y; this.hit(2); this.trick(why, PTS[why], x, y + 0.6, BODY); if (!g.alive) { this.headShot(g.head, why); return; }
    g.dizzy = sec; g.wind = 0; g.hurt = 0.3; this.say('dizzy', sec, why); const m = g.parts.mask; this.damage(m.gone ? g.parts.chest : m, n, why);
  }
  damage(p, n, how) { const g = this.g; if (p.gone) return 0; const took = Math.min(p.hp, n); p.hp -= took; p.hurt = 0.22; const x = g.x + p.x, y = g.y + p.y; if (p.hp <= 0) { p.gone = true; this.broke++; this.hit(); const v = this.add(p.k === 'chest' ? PTS.chest : PTS.piece, 'ice'); this.say('piece', p, v, how, x, y); } else { const v = this.add(PTS.crack * took, 'ice', 0); this.say('crack', p, v, x, y, how); } return took; }
  headShot(h, how) { h.on = false; h.t = 0; this.hit(); this.trick('head', PTS.head, h.x, h.y, BODY); this.say('headshot', h, how); }

  // ---- the Zamboni: across, or (hit often enough) round and through him
  drive(z, dt) {
    z.t += dt; if (z.st === 'go') { z.x += z.s * ZAM.v * dt; if (Math.abs(z.x) > ZAM.out && z.x * z.s > 0) this.zam = null; }
    else if (z.st === 'turn') { z.h = clamp(z.t / 0.75, 0, 1); z.d = ZAM.d - 2.2 * z.h; z.x += (this.headX() - z.x) * near(3.4, dt); if (z.t >= 0.75) { z.st = 'ram'; z.t = 0; this.say('charge', z); } }
    else if (z.st === 'ram') { z.d += (4 + z.t * 22) * dt; const g = this.g; if (z.d + 1.9 >= BODY && !z.done) { z.done = true; this.rammed = true; const x = g.alive ? g.x : g.head.x; this.trick('ram', PTS.ram, x, 2.6, BODY); this.say('ram', z, x); if (g.alive) { for (const k of ['pad0', 'pad1', 'hand0', 'hand1', 'chest']) if (!g.parts[k].gone) this.damage(g.parts[k], 99, 'ram'); } else for (const p of this.pieces) if (p.k === 'star' && !p.gone) this.star(p); } if (z.d > NET.d - 1) { z.st = 'back'; z.t = 0; } }
    else { z.h = 1 - clamp((z.t - 0.5) / 0.7, 0, 1); if (z.t > 0.5) { z.d = Math.max(ZAM.d, z.d - 3.4 * dt); z.x += z.s * clamp((z.t - 0.9) * 5, 0, 8) * dt; } if (Math.abs(z.x) > ZAM.out) this.zam = null; }
  }
  headX() { const g = this.g; return g.alive ? g.x : g.head.x; }
  star(p, how) { p.gone = true; this.broke++; this.hit(); const v = this.add(PTS.star, 'stars'); this.say('star', p, v, how); }

  // ---- the wall: what stood on a broken block falls and breaks too
  blocks(dt) {
    for (const p of this.pieces) { if (p.gone || p.k !== 'block') continue; if (p.on && !p.fall && p.on.every(k => { const o = this.pieces.find(q => q.key && q.key[0] === k[0] && q.key[1] === k[1]); return !o || o.gone || o.fall; })) p.fall = true; if (p.fall) { p.vy -= 16 * dt; p.y += p.vy * dt; if (p.y < 0.4) this.smash(p, 'fall'); } }
  }
  smash(p, how) { p.gone = true; this.broke++; this.hit(); const v = this.add(PTS.block, 'ice'); this.say('block', p, v, how); }

  // ---- the pucks
  fly(dt) {
    for (const k of this.pucks) {
      k.t += dt; if (!k.fly) { k.vy -= 16 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.d += k.vd * dt; if (k.y < 0.06) { k.y = 0.06; k.vy = Math.abs(k.vy) * 0.3; k.vx *= 0.8; k.vd *= 0.8; } continue; }
      const d0 = k.d, x0 = k.x, y0 = k.y; k.x += k.vx * dt; k.y += k.vy * dt; k.d += k.vd * dt; if (k.y < 0.06) k.y = 0.06; const at = (d) => { const u = clamp((d - d0) / (k.d - d0 || 1), 0, 1); return [x0 + (k.x - x0) * u, y0 + (k.y - y0) * u]; }, over = (o, pad = PUCK, gx = 0, gy = 0) => { if (o.d < d0 || o.d >= k.d) return false; const [x, y] = at(o.d); return Math.abs(x - gx - o.x) < o.hw + pad && Math.abs(y - gy - o.y) < o.hh + pad; };
      // (he sees the shot leave the stick and throws himself at it)
      const g = this.g; if (!k.seen && k.d > 0.6 && g.alive && g.dizzy <= 0) { k.seen = true; const u = (BODY - k.d) / k.vd; g.lunge = { x: k.x + k.vx * u, y: k.y + k.vy * u, t: u + 0.12 }; }
      for (const b of this.balls) if (k.fly && !b.back && b.d >= d0 - 0.3 && b.d < k.d + b.r + 0.2) { const [x, y] = at(b.d); if (k.home === b || Math.hypot(x - b.x, y - b.y) < b.r + 0.3) { b.back = true; b.t = 0; b.x1 = b.x; b.y1 = b.y; b.d1 = b.d; k.hit++; this.say('smack', b); if (!k.heavy) this.bounce(k); } }
      if (k.fly) for (const p of this.pieces) if (!p.gone && p.d >= d0 && p.d < k.d && over(p, p.k === 'star' ? 0.3 : PUCK)) { k.hit++; if (p.k === 'star') { this.star(p, k.heavy ? 'slap' : 'shot'); k.star = true; } else { this.smash(p, k.heavy ? 'slap' : 'shot'); k.pow -= 1; if (k.pow <= 0) { this.bounce(k); break; } } }
      const z = this.zam; if (k.fly && z && z.st === 'go' && over({ x: z.x, y: ZAM.h / 2, d: ZAM.d, hw: ZAM.hw, hh: ZAM.h / 2 })) { k.hit++; z.hp = Math.max(0, z.hp - k.pow); const [x, y] = at(ZAM.d), v = this.add(PTS.zam, 'tricks', 0); this.say('clang', z, v, x, y); this.bounce(k); if (z.hp <= 0) { z.st = 'turn'; z.t = 0; this.say('turn', z); } }
      if (k.fly && g.alive && !k.wide && k.read && !k.heavy && g.dizzy <= 0 && k.d >= BODY - 0.6 && d0 < BODY - 0.6 && !(g.parts.hand0.gone && g.parts.hand1.gone)) { const [x, y] = at(BODY - 0.6), h = g.parts.hand1.gone || (x < g.x && !g.parts.hand0.gone) ? g.parts.hand0 : g.parts.hand1; if (Math.abs(x) < NET.w && y < NET.h) { h.x = x - g.x; h.y = y - g.y; k.hit++; k.fly = false; k.t = 9; this.inRow = 0; this.say('caught', h, x, y); } }
      if (k.fly && g.alive && !k.wide) for (const n of ORDER) { const p = g.parts[n]; if (p.gone || !over(p, PUCK, g.x, g.y)) continue; k.hit++; const [x, y] = at(p.d); k.hx = x; k.hy = y; k.pow -= this.damage(p, k.pow, k.heavy ? 'slap' : 'shot'); this.inRow = 0; if (k.pow <= 0 || !p.gone) { this.say('save', p, k); this.bounce(k); break; } if (!g.parts.chest.gone) continue; break; }
      if (k.fly && g.head && g.head.on && !g.alive && over({ x: g.head.x, y: g.head.y, d: BODY, hw: g.head.r + 0.12, hh: g.head.r + 0.12 })) { k.hit++; this.headShot(g.head, 'shot'); }
      if (k.fly && !k.wide && d0 < NET.d && k.d >= NET.d) this.line(k, ...at(NET.d));
      if (k.fly && k.d >= GLASS.d) { const [x, y] = at(GLASS.d), G = this.glass; k.d = GLASS.d; if (G && Math.hypot(x - G.s * GLASS.x, y - GLASS.y) < GLASS.r + 0.35) { this.glass = null; k.hit++; this.say('bank', G.s, x, y); this.pucks.push({ x, y, d: GLASS.d, vx: 0, vy: 0, vd: 0, t: 0, fly: false, lob: true }); this.lob = { t: 0, x, y }; this.pucks.splice(this.pucks.indexOf(k), 1); return; } this.say('glass', x, y, k); if (!k.hit) { this.run = Math.floor(this.run / 2); this.inRow = 0; this.say('miss', k); } this.bounce(k); }
    }
    // off the lit pane: up, over the net and down on his head
    if (this.lob) { const L = this.lob, q = this.pucks.find(k => k.lob), g = this.g, u = clamp((L.t += dt) / 0.6, 0, 1), hx = this.headX(), hy = g.alive ? 3.9 * g.s + g.y : g.head.y; if (q) { q.vx = q.vy = q.vd = 0; q.x = L.x + (hx - L.x) * u; q.y = L.y + (hy - L.y) * u + sin(u * Math.PI) * 2.6; q.d = GLASS.d + (BODY - GLASS.d) * u; } if (u >= 1 || !q) { this.lob = null; if (q) { q.lob = false; q.vd = -4; q.vy = 5; } if (this.playing) this.bonk(4, 2.2, 'glass'); } }
    if (this.pucks.length && this.pucks[0].t > 1.7) this.pucks.shift();
  }
  bounce(k) { k.fly = false; k.vd *= -0.16; k.vx = k.vx * 0.3 + (this.rnd() - 0.5) * 9; k.vy = 3 + this.rnd() * 3; }
  // the goal line: in, off the post, or wide
  line(k, x, y) {
    const ax = Math.abs(x), g = this.g; if (ax > NET.w + 0.12 || y > NET.h + 0.12) return; if (ax > NET.w - 0.1 || y > NET.h - 0.1) { k.hit++; this.say('post', x, y); this.bounce(k); return; }
    k.fly = false; k.vd = 1.5; k.vx *= 0.04; k.vy *= 0.05; k.net = true; k.hit++; if (!g.alive) { if (!k.star) { const v = this.add(PTS.open, 'goals'); this.goals++; this.say('goal', x, y, v, 'open'); } if (this.phase === 'horn' && !this.tricks.horn) this.trick('horn', PTS.horn, x, y, NET.d); return; }
    this.goals++; this.inRow++; const legs = !g.parts.pad0.gone && !g.parts.pad1.gone, five = legs && y < 1.7 * g.s && x - g.x > g.parts.pad0.x && x - g.x < g.parts.pad1.x, corner = !five && ax > 2.1 && y > 2.6; const v = this.add(PTS.goal, 'goals'); this.hit(2); this.say('goal', x, y, v, five ? 'five' : corner ? 'corner' : ''); if (five) this.trick('five', PTS.five, x, y, NET.d); else if (corner) this.trick('corner', PTS.corner, x, y, NET.d);
    if (this.phase === 'horn') this.trick('horn', PTS.horn, x, y, NET.d); if (this.inRow % 3 === 0) this.trick('hat', PTS.hat, 0, 3, NET.d - 2); g.lunge = { x, y, t: 0.5 }; g.sad = this.t;
  }
}

// a made-up player, for npm run rink and for playing by itself in the browser (Stage.bot): picks what to shoot as a person would.
// how: { fool: how often they shoot where he is not, slap: how often they hold, notice: how often they see what is new }
export function pick(play, how, rnd = Math.random) {
  const T = play.targets(), g = play.g, is = (k) => T.find(t => t.k === k), see = rnd() < how.notice; if (!T.length) return null; const snow = is('snow'), zam = is('zam'), pane = is('glass'), block = T.filter(t => t.k === 'block' && !t.fall), S = rnd() < how.slap;
  if (snow && see) return { x: snow.x, y: snow.y, d: snow.d, o: snow.o, q: 0 }; if (zam && see && Math.abs(zam.x) < 5) return { x: zam.x + zam.o.s * 0.8, y: 1.1, d: zam.d, q: S ? 1 : 0, k: 'zam' }; if (pane && see) return { x: pane.x, y: pane.y, d: pane.d, q: 0 };
  if (block.length) { const b = block.sort((a, c) => a.y - c.y)[Math.floor(rnd() * Math.min(3, block.length))]; return { x: b.x, y: b.y, d: b.d, q: S ? 1 : 0 }; }
  if (!g.alive) { const st = T.filter(t => t.k === 'star'), hd = is('head'); if (st.length && (rnd() < 0.75 || !hd)) { const s = st[Math.floor(rnd() * st.length)]; return { x: s.x, y: s.y, d: s.d, q: 0 }; } return hd ? { x: hd.x, y: hd.y, d: hd.d, q: 0, k: 'head' } : { x: 0, y: 1.5, d: NET.d, q: 0 }; }
  if (g.dizzy > 0.3 || rnd() < how.fool) { const s = g.dizzy > 0.3 ? (g.x > 0 ? -1 : 1) : play.ax > 0.2 ? -1 : play.ax < -0.2 ? 1 : rnd() < 0.5 ? -1 : 1; return { x: s * (2.5 + rnd() * 0.5), y: rnd() < 0.5 ? 0.9 : 3, d: NET.d, q: 0 }; }
  const L = ORDER.map(k => g.parts[k]).filter(p => !p.gone), p = rnd() < 0.55 ? g.parts.chest : L[Math.floor(rnd() * L.length)]; return { x: g.x + p.x, y: g.y + p.y, d: p.d, q: S ? 1 : 0 };
}
