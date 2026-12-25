// Quad Tag, the rules: chain tag round a giant leaf pile. No drawing and no imports, so tools/tag-check.mjs can play whole rounds
// in node with robots. Everything is in the arena's own space: x to the right, z towards you, the big pile at 0, 0.
//   · You are IT. Whoever you touch takes your hand, and you all run on as one chain. Whoever the chain touches joins it too:
//     turn hard and its tail swings out like a whip.
//   · Run through the big pile and everybody goes in, one after the other: 10, 20, 30 ... so one long chain is worth far more
//     than two short ones. They climb out again and run.
//   · A long chain is slower, and from the middle of the round somebody comes to break it (Red Rover!): only you can stop them.
//   · Everyone has a habit (KIND) and shows it. When the clock stops, a chain still has a moment to reach the leaves.
export const ARENA = { x: 6, z: -34, r: 17 };                    // on the open lawn of the Main Quad, clear of elms, lamps and the people who live there
export const TIME = 80, LAST = 6;                               // s a round takes; s a chain has after the bell
export const PILE = { r: 2.5, h: 1.75 };                        // the big one
export const HEAPS = [[-10.6, -3.4], [8.6, -9.2], [4.4, 11.4]].map(([x, z]) => ({ x, z, r: 1.55 }));       // somewhere to hide
export const BENCHES = [[-6.4, 7.6, 0.5], [10.4, 3.2, -1.1], [-4.6, -10.4, -0.25]].map(([x, z, a]) => ({ x, z, a, hw: 1.0 }));   // to jump over (a: which way it lies)
export const RUN = 7.7, HEAVY = 0.13, DIVE = { v: 14.5, t: 0.34, end: 0.62, rest: 0.22 }, TOUCH = 1.12, REACH = 1.5, ROOM = 0.84, LINK = 1.12, NET = 0.98;
export const BRAVE = 24, STREAK = 2.6, WHIP = 9;                // m/s somebody in the chain has to be going for a catch to be a whip
export const MEDALS = [['gold', 1600], ['silver', 1000], ['bronze', 400]];
// what each of them is like. v: m/s, breath: s they can run hard, puff: s they pant after that
export const KIND = {
  jog: { v: 6.0, breath: 3.2, puff: 1.4 },
  dodge: { v: 6.2, breath: 4, puff: 1.4 },                      // steps aside once when you dive, then has to find their feet
  sprint: { v: 9.1, breath: 1.9, puff: 2.6 },                   // nobody catches them, until they stop
  hide: { v: 6.2, breath: 3, puff: 1.4 },                       // in the leaves, with their shoes out
  rover: { v: 6.2, breath: 4, puff: 1.4 },                      // runs through the chain
  champ: { v: 7.25, breath: 9, puff: 1.5 },                     // two steps aside; the pile counts double
};
export const CAST = [['jog', 0], ['jog', 0], ['jog', 0], ['dodge', 0], ['sprint', 16], ['hide', 27], ['rover', 37], ['champ', 56]];   // who, and s into the round they join in
const hyp = Math.hypot, WAYS = 16, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DX = Array.from({ length: WAYS }, (_, k) => Math.cos(k / WAYS * Math.PI * 2)), DZ = Array.from({ length: WAYS }, (_, k) => Math.sin(k / WAYS * Math.PI * 2));
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const worth = (n) => 5 * n * (n + 1);                    // 10 + 20 + ... n times
// how far (x, z) is from a bench
export const toBench = (b, x, z) => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dz = z - b.z, u = clamp(dx * c + dz * s, -b.hw, b.hw); return hyp(dx - u * c, dz - u * s); };
// how high somebody is who runs here: everyone jumps the benches, and nobody has to press anything for it
export const lift = (x, z) => { let y = 0; for (const b of BENCHES) { const d = toBench(b, x, z); if (d < 1.5) { const k = 1 - (d / 1.5) ** 2; y = Math.max(y, 0.98 * k * (2 - k)); } } return y; };

export class TagPlay {
  constructor(seed = 1) { this.on = {}; this.me = { x: 0, z: 0, vx: 0, vz: 0, f: 0, fx: 0, fz: -1 }; this.folk = CAST.map(([kind, at], i) => ({ i, kind, at, K: KIND[kind] })); this.chain = []; this.reset(seed); }
  reset(seed = (Math.random() * 1e9) | 0) {
    this.rand = rng(seed); this.t = 0; this.left = TIME; this.score = 0; this.caught = 0; this.over = false; this.last = 0; this.long = 0; this.piles = 0; this.best = 0; this.whips = 0; this.snaps = 0; this.denied = 0; this.extra = 0; this.run = 0; this.runT = 0; this.pour = 0; this.pourN = 0; this.k = 1; this.aim = null; this.charge = null; this.calm = 0; this.taunts = 1.5; this.all = 0; this.dives = 0;
    Object.assign(this.me, { x: 0, z: 10.5, vx: 0, vz: 0, f: 0, fx: 0, fz: -1, dive: null, cool: 0, boost: 0, through: 0, down: 0 }); this.chain.length = 0;
    this.folk.forEach((p, i) => { const a = -Math.PI / 2 + (i - 1.5) * 0.62, r = i < 4 ? 6.6 : ARENA.r + 5; Object.assign(p, { s: p.at ? 'away' : 'run', x: Math.cos(a) * r, z: Math.sin(a) * r, ox: 0, oz: 0, vx: 0, vz: 0, f: Math.PI, dx: 0, dz: 0, safe: 0, breath: 1, puff: 0, think: 0, side: i % 2 ? 1 : -1, step: 0, off: 0, ready: 0, steps: p.kind === 'champ' ? 2 : 1, wave: 0, t: 0, hot: false, heap: -1, out: 0, order: 0, far: 0 }); });
  }
  say(k, d) { const f = this.on[k]; if (f) f(d); }
  get n() { return this.chain.length; }
  get pot() { return this.n ? (worth(this.n) + this.extra) * (this.champ ? 2 : 1) : 0; }
  get champ() { for (const p of this.chain) if (p.kind === 'champ') return true; return false; }
  free(p) { return p.s === 'run' || p.s === 'wind' || p.s === 'dizzy' || p.s === 'hid'; }

  // would a dive at them now get there? (somebody who can still step aside will)
  sure(p) { const m = this.me, dx = p.x - m.x, dz = p.z - m.z, d = hyp(dx, dz) || 1, away = (p.vx * dx + p.vz * dz) / d; return !this.canStep(p, d) && p.s !== 'charge' && d - REACH < (DIVE.v - Math.max(0, away)) * DIVE.t; }
  canStep(p, d = 9) { return p.steps > 0 && p.ready <= 0 && p.puff <= 0 && p.s === 'run' && d > 2 && (p.kind === 'dodge' || p.kind === 'champ'); }
  // whom a dive would go for: near, and ahead of you
  pick() { const m = this.me; let b = null, s = 1e9; for (const p of this.folk) { if (!(this.free(p) || p.s === 'charge') || p.safe > 0) continue; const dx = p.x - m.x, dz = p.z - m.z, d = hyp(dx, dz); if (d > 7.5) continue; const a = Math.acos(clamp((dx * m.fx + dz * m.fz) / (d || 1), -1, 1)); if (a > 1 && d > 2) continue; const q = d + a * 3.2 - (p.kind === 'champ' ? 1 : 0); if (q < s) { s = q; b = p; } } return b; }

  // one frame. inp: { x, z: where you want to go (at most 1 long), dive: asked for just now }
  step(dt, inp) { if (!(dt > 0)) return; const n = Math.max(1, Math.ceil(dt * 75)); for (let i = 0; i < n && !this.over; i++) this.tick(dt / n, inp, i === 0 && inp.dive); }
  tick(dt, inp, dive) {
    this.t += dt; const was = this.left; if (!this.last) { this.left = Math.max(0, this.left - dt); if (was > 10 && this.left <= 10) this.say('hurry'); if (was > 0 && this.left <= 0) { this.last = 1e-6; this.say('bell', { n: this.n }); for (const p of this.folk) if (p.s !== 'link' && p.s !== 'pour' && p.s !== 'away') { p.s = 'done'; } } }
    else this.last += dt;
    this.k = 1 + 0.11 * Math.min(1, this.t / TIME); if (this.run && (this.runT -= dt) <= 0) this.run = 0; this.calm -= dt; this.taunts -= dt;
    this.mine(dt, inp, dive); for (const p of this.folk) this.one(p, dt); this.rope(dt); this.touch();
    if (this.last && !this.pour && (!this.n || this.last > LAST)) { if (this.n) { this.say('late', { n: this.n }); this.loose(0); } this.over = true; this.say('over'); }
  }
  mine(dt, inp, dive) {
    const m = this.me, l = hyp(inp.x, inp.z); m.cool -= dt; m.boost -= dt; m.through -= dt; m.down -= dt; const D = m.dive;
    if (l > 0.15 && !D) { m.fx = inp.x / l; m.fz = inp.z / l; }
    this.aim = D ? D.to : this.pick();
    if (dive && !D && m.cool <= 0 && m.down <= 0) {
      const v = this.aim; let sure = !!v && this.sure(v); if (v) { const d = hyp(v.x - m.x, v.z - m.z); if (this.canStep(v, d)) { v.steps--; v.step = 0.3; v.ready = 0; v.side = this.rand() < 0.5 ? -1 : 1; this.say('step', { p: v }); } }
      m.dive = { t: 0, to: v, sure }; if (v && (sure || hyp(v.x - m.x, v.z - m.z) < 7)) { const dx = v.x + v.vx * 0.12 - m.x, dz = v.z + v.vz * 0.12 - m.z, q = hyp(dx, dz) || 1; m.fx = dx / q; m.fz = dz / q; } this.dives++; this.say('dive', { sure, p: v });
    }
    if (m.dive) {
      const D = m.dive; D.t += dt; const v = D.to; if (v && D.sure && D.t < DIVE.t && this.free(v)) { const dx = v.x + v.vx * 0.07 - m.x, dz = v.z + v.vz * 0.07 - m.z, q = hyp(dx, dz) || 1, k = Math.min(1, dt * 14); m.fx += (dx / q - m.fx) * k; m.fz += (dz / q - m.fz) * k; const u = hyp(m.fx, m.fz) || 1; m.fx /= u; m.fz /= u; }
      const s = D.t < DIVE.t ? DIVE.v : DIVE.v + (4.2 - DIVE.v) * clamp((D.t - DIVE.t) / (DIVE.end - DIVE.t) * 1.5, 0, 1); m.vx = m.fx * s; m.vz = m.fz * s;
      if (D.t > DIVE.end) { m.dive = null; m.cool = DIVE.rest; let near = null, nd = 3; for (const p of this.folk) if (this.free(p)) { const d = hyp(p.x - m.x, p.z - m.z); if (d < nd) { nd = d; near = p; } } if (near) near.wave = 0.7; this.say('miss', { p: near, d: nd }); }
    } else {
      const top = (RUN - HEAVY * this.n) + (m.boost > 0 ? 1.3 : 0), go = l > 0.15 ? Math.min(1, l) * top : 0, tx = m.fx * go - m.vx, tz = m.fz * go - m.vz, e = hyp(tx, tz), k = e > 0 ? Math.min(1, (go ? 44 : 26) * dt / e) : 0; m.vx += tx * k; m.vz += tz * k;
    }
    m.x += m.vx * dt; m.z += m.vz * dt; const r = hyp(m.x, m.z), R = ARENA.r - 0.3; if (r > R) { m.x *= R / r; m.z *= R / r; }
    if (hyp(m.vx, m.vz) > 0.5) m.f += wrap(Math.atan2(m.vx, -m.vz) - m.f) * Math.min(1, dt * 16);
    if (m.boost < 0.4 && !m.dive) for (const b of BENCHES) if (toBench(b, m.x, m.z) < 0.35 && hyp(m.vx, m.vz) > 5) { m.boost = 0.9; this.say('vault'); }
    if (r < PILE.r - 0.3 && m.through <= 0) { m.through = 0.9; if (this.n) this.bank(); else this.say('plough'); }
    for (const h of HEAPS) if (hyp(m.x - h.x, m.z - h.z) < h.r) { if (!h.in) { h.in = true; this.say('heap', { h }); } } else h.in = false;
  }
  // everybody in: from here on they run by themselves, one behind the other
  bank() {
    const n = this.n, x2 = this.champ; this.piles++; this.long = Math.max(this.long, n); this.pour += n; this.pourN = 0; this.best = Math.max(this.best, this.pot); const all = n >= 5 && !this.folk.some(p => p.s === 'run' || p.s === 'hid' || p.s === 'wind' || p.s === 'charge' || p.s === 'dizzy' || p.s === 'tumble');
    this.chain.forEach((p, i) => { p.s = 'pour'; p.order = i; p.of = n; p.pts = 10 * (i + 1) * (x2 ? 2 : 1); p.bonus = i === n - 1 ? this.extra * (x2 ? 2 : 1) + (all ? 100 : 0) : 0; p.t = 0; }); this.chain.length = 0; this.extra = 0; if (all) this.all++; this.say('bank', { n, x2, all });
  }
  // the chain breaks: everybody from the i-th on is free, and flat on the grass
  loose(i, vx = 0, vz = 0) { const L = this.chain.splice(i); for (const p of L) { p.s = 'tumble'; p.t = 0.75 + this.rand() * 0.25; const a = this.rand() * 6.28; p.vx = vx * 0.4 + Math.cos(a) * 3; p.vz = vz * 0.4 + Math.sin(a) * 3; p.safe = 0; } this.extra = this.n ? Math.floor(this.extra / 20) * 10 : 0; return L.length; }

  // ------------------------------------------------------------------ the others
  one(p, dt) {
    const m = this.me; p.safe -= dt; p.ready -= dt; p.wave -= dt; if (p.s === 'link') return;
    if (p.s === 'away') { if (this.t > p.at && !this.last) { const a = Math.atan2(-m.z, -m.x) + (this.rand() - 0.5); p.x = Math.cos(a) * (ARENA.r + 3); p.z = Math.sin(a) * (ARENA.r + 3); p.s = 'run'; p.safe = 0.6; this.say('join', { p }); } return; }
    if (p.s === 'pour') {
      p.t += dt; const d = hyp(p.x, p.z) || 1, v = 9.4; p.vx += (-p.x / d * v - p.vx) * Math.min(1, dt * 12); p.vz += (-p.z / d * v - p.vz) * Math.min(1, dt * 12); p.x += p.vx * dt; p.z += p.vz * dt; p.f = Math.atan2(p.vx, -p.vz);
      if ((d < 1.5 || p.t > 3.5) && this.pourN >= p.order) { this.pourN = p.order + 1; p.s = 'pile'; p.x = p.z = 0; p.t = 1 + 0.2 * (p.of - p.order) + this.rand() * 0.5; this.pour--; this.score += p.pts + p.bonus; this.say('in', { p, k: p.order, n: p.of, pts: p.pts, bonus: p.bonus, end: p.order === p.of - 1 }); }
      return;
    }
    if (p.s === 'pile') { p.t -= dt; if (p.t <= 0) { if (this.last) { p.s = 'done'; p.out = 1; } else { p.s = 'run'; p.puff = 0; p.breath = 1; p.steps = p.kind === 'champ' ? 2 : 1; } const b = Math.atan2(-m.z, -m.x) + (this.rand() - 0.5) * 2.4; p.x = Math.cos(b) * PILE.r * 1.1; p.z = Math.sin(b) * PILE.r * 1.1; p.vx = Math.cos(b) * 7; p.vz = Math.sin(b) * 7; p.f = Math.atan2(p.vx, -p.vz); p.safe = 0.9; p.think = 0.25; p.dx = Math.cos(b); p.dz = Math.sin(b); this.say('out', { p }); } return; }
    if (p.s === 'done') { this.go(p, dt, 0, 0, 0, 12); return; }
    if (p.s === 'tumble') { p.t -= dt; const k = Math.exp(-3.4 * dt); p.vx *= k; p.vz *= k; this.move(p, dt); if (p.t <= 0) { p.s = 'run'; p.breath = 1; p.puff = 0; p.safe = 1.3; p.think = 0; p.steps = p.kind === 'champ' ? 2 : 1; } return; }
    if (p.s === 'dizzy') { p.t -= dt; this.go(p, dt, 0, 0, 0, 9); if (p.t <= 0) { p.s = 'run'; p.breath = 1; } return; }
    const dx = p.x - m.x, dz = p.z - m.z, d = hyp(dx, dz) || 1, K = p.K;
    if (p.s === 'hid') { p.t -= dt; p.vx = p.vz = 0; if (p.t <= 0) { p.s = 'run'; p.heap = -1; p.far = 5; this.say('up', { p }); } return; }
    if (p.s === 'wind') { p.t -= dt; const c = this.link(); this.go(p, dt, 0, 0, 0, 20); p.f += wrap(Math.atan2(c.x - p.x, -(c.z - p.z)) - p.f) * Math.min(1, dt * 10); if (p.t <= 0 || !this.n) { if (this.n < 2) { p.s = 'run'; this.charge = null; } else { p.s = 'charge'; p.t = 0; this.say('charge', { p }); } } return; }
    if (p.s === 'charge') {
      p.t += dt; if (p.t < 1.6 && this.n > 1) { const c = this.link(), q = Math.min(0.5, hyp(c.x - p.x, c.z - p.z) / 14), cx = c.x + c.vx * q - p.x, cz = c.z + c.vz * q - p.z, e = hyp(cx, cz) || 1; p.dx = cx / e; p.dz = cz / e; } this.go(p, dt, p.dx, p.dz, 11.4, 44, true);
      for (let i = 0; i < this.n; i++) { const a = i ? this.chain[i - 1] : m, b = this.chain[i], ex = b.x - a.x, ez = b.z - a.z, u = clamp(((p.x - a.x) * ex + (p.z - a.z) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (hyp(p.x - a.x - ex * u, p.z - a.z - ez * u) < 0.55) { if (i === 0) break; const n = this.loose(i, p.vx, p.vz); this.snaps++; this.end(p, 1.7); this.say('snap', { p, n }); return; } }
      if (p.t > 2.3 || (p.t > 0.5 && hyp(p.x, p.z) > ARENA.r - 0.8 && p.x * p.dx + p.z * p.dz > 0) || this.n < 1) { this.end(p, 1.5); this.say('past', { p }); } return;
    }
    // somebody comes for the chain: not at once again, not while it is short, never in the first third. The longer it is, the braver they all are
    if (this.calm <= 0 && !this.charge && !this.last && d > 4.5 && p.puff <= 0 && this.t > BRAVE && this.n >= (p.kind === 'rover' ? 3 : 4)) { p.s = 'wind'; p.t = 1.05; this.charge = p; this.say('wind', { p }); return; }
    // hide: the heap furthest from you, or out of one that has been looked into
    if (p.kind === 'hide') { p.far -= dt; if (p.heap < 0 && p.far <= 0 && d > 5) { let b = -1, bd = 7; HEAPS.forEach((h, i) => { const e = hyp(h.x - m.x, h.z - m.z) - hyp(h.x - p.x, h.z - p.z) * 0.5; if (e > bd) { bd = e; b = i; } }); p.heap = b; if (b < 0) p.far = 1; } if (p.heap >= 0) { const h = HEAPS[p.heap], e = hyp(h.x - p.x, h.z - p.z); if (d < 3.4 && e > 1.5) { p.heap = -1; p.far = 2; } else if (e < 0.5) { p.s = 'hid'; p.x = h.x; p.z = h.z; p.vx = p.vz = 0; p.t = 7 + this.rand() * 3; this.say('hide', { p }); return; } else { this.go(p, dt, (h.x - p.x) / e, (h.z - p.z) / e, 6.8, 26); return; } } }
    // out of breath?
    const hot = d < 6.8 && p.safe <= 0; if (p.puff > 0) { p.puff -= dt; if (p.puff <= 0) p.breath = 1; } else { p.breath = clamp(p.breath + dt * (hot ? -1 / K.breath : 0.3), 0, 1); if (p.breath <= 0) { p.puff = K.puff; this.say('puff', { p }); } }
    // the step aside, then a moment on one leg
    if (p.step > 0) { p.step -= dt; const q = p.side; this.go(p, dt, -dz / d * q + dx / d * 0.2, dx / d * q + dz / d * 0.2, 9.2, 80); if (p.step <= 0) { p.off = p.kind === 'champ' ? 0.55 : 0.95; p.ready = 2.4; if (p.kind === 'dodge') p.steps = 1; this.say('wobble', { p }); } return; }
    if (p.off > 0) { p.off -= dt; this.go(p, dt, dx / d, dz / d, 2.1, 30); return; }
    if (p.kind === 'champ' && p.steps < 2 && p.ready <= -3) { p.steps++; p.ready = 0; }
    // plenty of room: turn round and make faces
    if (p.wave <= 0 && d > 7.5 && this.taunts <= 0 && p.puff <= 0) { this.taunts = 1.6 + this.rand() * 1.6; p.wave = 1.5; this.say('taunt', { p }); }
    if (p.wave > 0 && d > 6.2) { this.go(p, dt, 0, 0, 0, 18); p.f += wrap(Math.atan2(-dx, dz) - p.f) * Math.min(1, dt * 9); return; } p.wave = Math.min(p.wave, 0);
    const v = p.puff > 0 ? (p.kind === 'sprint' ? 1.5 : 2.6) : p.safe > 0 ? 7.6 : hot ? K.v * this.k : (p.kind === 'sprint' ? 5.6 : Math.min(K.v, 5.8)) * 0.9; this.flee(p, dt, v, d);
  }
  end(p, t) { p.s = 'dizzy'; p.t = t; this.charge = null; this.calm = Math.max(1.2, 6.4 - this.n * 0.8); }
  link() { const n = this.n; return n ? this.chain[Math.min(n - 1, Math.max(1, Math.floor(n * 0.6)))] : this.me; }
  // of sixteen ways to go the best: away from you and from the chain, round the pile, never into a corner; and not too far away
  // either, that is no fun
  flee(p, dt, v, d) {
    p.think -= dt;
    if (p.think <= 0) {
      p.think = 0.13 + this.rand() * 0.12; const m = this.me, fx = m.x + m.vx * 0.35, fz = m.z + m.vz * 0.35, d0 = hyp(p.x - fx, p.z - fz), far = d > 8.5; let best = -1e9; const l = hyp(p.vx, p.vz) || 1;
      for (let k = 0; k < WAYS; k++) {
        const x = DX[k], z = DZ[k], X = p.x + x * 2.6, Z = p.z + z * 2.6; let s = (hyp(X - fx, Z - fz) - d0) * (far ? -0.5 : d0 < 5 ? 1.15 : 0.75);
        for (let i = 0; i < this.chain.length; i++) { const q = this.chain[i], e = hyp(X - q.x, Z - q.z); if (e < 3) s -= (3 - e) * 1.3; }
        const r = hyp(X, Z), r2 = hyp(p.x + x * 1.3, p.z + z * 1.3); if (r > ARENA.r - 1.4) s -= (r - ARENA.r + 1.4) * 2.4; if (r2 < PILE.r + 0.9) s -= 5; else if (r < PILE.r + 0.7) s -= 2.5; s -= r / ARENA.r * 0.8;
        for (const q of this.folk) if (q !== p && q.s === 'run') { const e = hyp(X - q.x, Z - q.z); if (e < 2.4) s -= (2.4 - e) * 0.7; }
        s += (x * p.vx + z * p.vz) / l * 0.75 + this.rand() * 0.4; if (s > best) { best = s; p.dx = x; p.dz = z; }
      }
    }
    this.go(p, dt, p.dx, p.dz, v, p.safe > 0 ? 40 : 21);
  }
  go(p, dt, x, z, v, acc, wild) { const tx = x * v - p.vx, tz = z * v - p.vz, e = hyp(tx, tz), k = e > 0 ? Math.min(1, acc * dt / e) : 0; p.vx += tx * k; p.vz += tz * k; this.move(p, dt, wild); if (hyp(p.vx, p.vz) > 0.7) p.f += wrap(Math.atan2(p.vx, -p.vz) - p.f) * Math.min(1, dt * 13); }
  move(p, dt, wild) { p.x += p.vx * dt; p.z += p.vz * dt; const r = hyp(p.x, p.z) || 1; if (r > ARENA.r - 0.5 && p.safe <= 0.2) { const q = (ARENA.r - 0.5) / r; p.x *= q; p.z *= q; p.think = Math.min(p.think, 0.03); } if (r < PILE.r + 0.35 && !wild && p.s !== 'pile') { const q = (PILE.r + 0.35) / r; p.x *= q; p.z *= q; } }

  // ------------------------------------------------------------------ the chain: everyone keeps the way they were going and is
  // held by the hand in front. (ox, oz: where they were a step ago)
  rope(dt) {
    const L = this.chain, m = this.me; if (!L.length) return; const drag = Math.exp(-0.75 * dt);
    for (const p of L) { const v = hyp(p.vx, p.vz), k = drag * (v > 15.5 ? 15.5 / v : 1); p.ox = p.x; p.oz = p.z; p.x += p.vx * k * dt; p.z += p.vz * k * dt; }
    // (len: how far somebody is from the hand in front; whoever has just been caught comes in to it. The last time round nobody pulls the one ahead: no gaps)
    for (const p of L) p.len += clamp(LINK - p.len, -5 * dt, 5 * dt);
    for (let it = 0; it < 6; it++) {
      let ax = m.x, az = m.z, a = null; const w0 = it < 5 ? 0.42 : 0;
      for (const b of L) { const dx = b.x - ax, dz = b.z - az, d = hyp(dx, dz) || 1e-4; if (d > b.len || d < ROOM) { const q = (d - (d < ROOM ? ROOM : b.len)) / d, k = a ? w0 : 0; if (k) { a.x += dx * q * k; a.z += dz * q * k; } b.x -= dx * q * (1 - k); b.z -= dz * q * (1 - k); } ax = b.x; az = b.z; a = b; }
      // nobody stands in anybody: not in you, and not in each other
      for (let i = 1; i < L.length; i++) { const p = L[i], dx = p.x - m.x, dz = p.z - m.z, d = hyp(dx, dz) || 1e-4; if (d < ROOM) { const e = (ROOM - d) / d; p.x += dx * e; p.z += dz * e; } for (let j = 0; j < i - 1; j++) { const q = L[j], ex = p.x - q.x, ez = p.z - q.z, l = hyp(ex, ez) || 1e-4; if (l < ROOM) { const e = (ROOM - l) / l * 0.5; p.x += ex * e; p.z += ez * e; q.x -= ex * e; q.z -= ez * e; } } }
    }
    for (let i = 0; i < L.length; i++) {
      const p = L[i], r = hyp(p.x, p.z) || 1, R = ARENA.r + 0.5; if (r > R) { p.x *= R / r; p.z *= R / r; } if (r < PILE.r + 0.2) { const q = (PILE.r + 0.2) / r; p.x *= q; p.z *= q; }
      p.vx = (p.x - p.ox) / dt; p.vz = (p.z - p.oz) / dt; const v = hyp(p.vx, p.vz), f = i ? L[i - 1] : m, look = v > 2 ? Math.atan2(p.vx, -p.vz) : Math.atan2(f.x - p.x, -(f.z - p.z)), to = Math.atan2(f.x - p.x, -(f.z - p.z)); p.f += wrap(look + wrap(to - look) * 0.45 - p.f) * Math.min(1, dt * 11);
    }
  }
  touch() {
    const m = this.me, L = this.chain; if (this.last) return;
    for (const p of this.folk) {
      if (!(this.free(p) || p.s === 'charge') || p.safe > 0) continue; const d = hyp(p.x - m.x, p.z - m.z);
      if (d < (p.s === 'hid' ? 1.75 : m.dive ? REACH : TOUCH) && !(p.step > 0)) { this.take(p, 'hand'); continue; }
      if (p.s === 'charge') continue;
      for (let i = 0; i < L.length; i++) { const q = L[i], dx = p.x - q.x, dz = p.z - q.z; if (dx * dx + dz * dz < NET * NET) { this.take(p, hyp(q.vx, q.vz) > WHIP && i >= 2 ? 'whip' : 'net', q); break; } }
    }
  }
  take(p, how, by = null) {
    const m = this.me, L = this.chain, was = p.s, dive = !!m.dive && how === 'hand'; this.caught++; this.run = this.runT > 0 ? this.run + 1 : 1; this.runT = STREAK; let extra = 0; if (how === 'whip') { extra += 20; this.whips++; } if (was === 'hid') extra += 10; if (was === 'wind' || was === 'charge') { extra += 30; this.denied++; } if (this.run > 1) extra += 10; if (p === this.charge) { this.charge = null; this.calm = Math.max(2.4, 9.5 - this.n); }
    // (they take the hand of whoever touched them: next to you, or in the middle of the chain, which makes room)
    const j = by ? L.indexOf(by) + 1 : 0, to = by || m; p.s = 'link'; p.puff = p.step = p.off = p.wave = 0; p.breath = 1; p.heap = -1; p.far = 4; p.vx = to.vx * 0.8; p.vz = to.vz * 0.8; p.ox = p.x; p.oz = p.z; p.len = hyp(p.x - to.x, p.z - to.z); if (L[j]) L[j].len = hyp(L[j].x - p.x, L[j].z - p.z); L.splice(j, 0, p); this.extra += extra; this.long = Math.max(this.long, L.length);
    if (dive) { m.dive = null; m.cool = 0; } if (how === 'hand') m.boost = Math.max(m.boost, 0.55); this.say('take', { p, how, was, dive, n: L.length, run: this.run, extra, by });
  }
}
