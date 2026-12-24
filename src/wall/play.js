// Running on a wall: the rules, with no pictures in them (so a robot can play a level in Node: tools/wall-check.mjs).
// A level is a wall seen straight on, x along it and y up, in metres. You are a paper cut-out: run, jump, and jump
// again in the air to fold into a paper plane. Everything you stand on lets you up through it from below.
//   level: { name, w, start: [x, y], ledges: [[x0, x1, y, from which phrase on]], phrases: [{ words: [...], pennies, hats, winds, birds, gust }], finish: { x, y, r } }
export const P = {
  run: 8.4, acc: 62, stop: 78, air: 40, airStop: 14,          // m/s and m/s²
  jump: 15.9, up: 34, cut: 88, down: 46, fall: 19,            // a full jump rises 3.7 m; let go early for a low one
  coyote: 0.1, buffer: 0.13, w: 0.34, h: 1.62,                // (w: half the body's width, for standing)
  foldV: 12.6, foldCruise: 9.6, foldUp: 3.4, foldG: 11, sink: 2.5, foldT: 1.15,
  hat: 21.5, bird: 13.5, step: 0.62,
  gustV: 21, drop: 0.55, gone: 2.1, lost: 0.55,               // (lost: this long on the lawn, and a hat comes up to throw you back)
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

// a word's letters are drawn to these widths (in cap heights), whatever font a machine has: same platforms for everyone
const LW = { I: 0.42, J: 0.62, L: 0.68, E: 0.7, F: 0.68, T: 0.74, S: 0.74, R: 0.8, B: 0.8, P: 0.76, C: 0.8, A: 0.84, Y: 0.8, V: 0.84, D: 0.84, H: 0.86, N: 0.88, U: 0.84, O: 0.88, G: 0.86, Q: 0.88, M: 1.04, W: 1.16 };
export const GAP = 0.09;
export const letterW = (c) => LW[c] || 0.8;
export const wordW = (s, h) => { let w = 0; for (const c of s) w += letterW(c) + GAP; return (w - GAP) * h; };

export class WallPlay {
  constructor(level) { this.L = level; this.on = {}; this.reset(); }
  emit(k, d) { const f = this.on[k] || this.on['*']; if (f) f(d, k); }
  reset() {
    const L = this.L;
    this.t = 0; this.clock = 0; this.x = L.start[0]; this.y = L.start[1]; this.vx = 0; this.vy = 0; this.dir = 1;
    this.ground = null; this.coy = 0; this.buf = 0; this.held = false; this.fold = 0; this.canFold = true; this.stun = 0; this.safe = 0;
    this.phrase = -1; this.got = 0; this.said = 0; this.falls = 0; this.done = false; this.gust = null; this.back = null; this.jumped = false;
    this.words = []; this.pennies = []; this.hats = []; this.winds = []; this.birds = [];
    L.phrases.forEach((f, p) => {
      f.words.forEach((w, i) => { const h = w.h || 0.92, hw = wordW(w.s, h) / 2; this.words.push({ ...w, p, i, h, hw, x0: w.x, y0: w.y, px: w.x, py: w.y, dx: 0, dy: 0, lit: false, up: false, since: 0, k: 0, st: 0, vy: 0, pair: null }); });
      for (const c of f.pennies || []) this.pennies.push({ x: c[0], y: c[1], p, got: false });
      for (const c of f.hats || []) this.hats.push({ x: c[0], y: c[1], p, sq: 0 });
      for (const c of f.winds || []) this.winds.push({ x0: c[0], x1: c[1], y0: c[2], y1: c[3], p });
      for (const c of f.birds || []) this.birds.push({ x: c[0], a: c[0], b: c[1], y: c[2], p, dir: 1, off: 0, t: c[0] });
    });
    for (const w of this.words) if (w.with) w.pair = this.words.find(o => o.p === w.p && o.s === w.with);
    this.cp = { x: this.x, y: this.y }; this.low = 0; this.help = null;
    this.open(0);
  }
  open(p) { if (p <= this.phrase || p >= this.L.phrases.length) return; this.phrase = p; for (const w of this.words) if (w.p === p) { w.up = true; w.since = this.t; } this.emit('phrase', p); }
  // the word that calls you: the next one of this line after the furthest you have said (never one you have passed)
  get next() { let n = null; for (const w of this.words) if (w.p === this.phrase && w.up) { if (w.lit) n = null; else if (!n) n = w; } return n; }
  // down on the lawn under a line you have begun: a top hat comes up out of the grass where a bounce leads back to a word
  rescue(dt) {
    const h = this.help, on = this.ground && this.ground[3] === -1;
    if (h) { h.k = clamp(h.k + (h.off ? -4 : 5) * dt, 0, 1); if (!h.off && this.ground && this.y > 3) h.off = true; if (h.off && h.k <= 0) { this.hats.splice(this.hats.indexOf(h), 1); this.help = null; } }
    this.low = on ? this.low + dt : this.y > 3 ? 0 : this.low;
    if (this.low < P.lost || this.done || this.gust || (!this.said && this.x < 14)) return;
    if (h && !h.off && Math.abs(h.x - this.x) < h.far) return;
    const W = this.next; if (!W) return;
    if (h) { h.off = true; return; }
    // (a few steps towards the word, where a ledge or a word 3 to 7 m up catches you)
    const good = (x) => x > 1 && x < this.L.w - 1 && !this.birds.some(b => b.p <= this.phrase && b.y > 3 && b.y < 8 && x > b.a - 1.5 && x < b.b + 1.5) && (this.L.ledges.some(l => l[3] <= this.phrase && l[2] > 3 && l[2] < 7 && x > l[0] + 0.6 && x < l[1] - 0.6) || this.words.some(w => w.up && !w.falls && w.py > 2.5 && w.py < 7 && Math.abs(x - w.px) < w.hw));
    const to = Math.sign(W.px - this.x) || 1; for (const s of [to, -to]) for (let d = 3.6; d < 40; d += 0.4) { const x = this.x + s * d; if (!good(x)) continue; this.help = { x, y: 0, p: 0, sq: 0, k: 0, off: false, help: true, far: d + 7 }; this.hats.push(this.help); this.emit('help', this.help); return; }
  }
  get floor() { return this.L.phrases[this.phrase].floor ?? 0; }

  // the platforms under (or over) you: [x0, x1, y, thing]
  under(x, y0, y1) {   // the highest top that lies between y0 (feet before) and y1 (feet after)
    let best = null, by = -1e9;
    const hw = P.w * 0.7;
    for (const l of this.L.ledges) if (l[3] <= this.phrase && x > l[0] - hw && x < l[1] + hw && l[2] <= y0 + 1e-4 && l[2] >= y1 && l[2] > by) { best = l; by = l[2]; }
    for (const w of this.words) {
      if (!w.up || w.st === 2 || w.k < 0.35) continue;
      if (x > w.px - w.hw - hw && x < w.px + w.hw + hw && w.py <= y0 + 0.02 + Math.max(0, w.dy) && w.py >= y1 && w.py > by) { best = w; by = w.py; }
    }
    return best;
  }
  light(w) {
    if (w.lit || !w.up) return;
    w.lit = true; this.said++; this.cp = { x: w.x0, y: w.y0 }; this.canFold = true;
    const f = this.L.phrases[w.p]; this.emit('word', w);
    if (w.i === f.words.length - 1 && w.p === this.phrase) {
      if (f.gust) this.gust = { wait: 0.35, on: false, ...f.gust, next: w.p + 1 };
      else this.open(w.p + 1);
    }
  }
  jump(v = P.jump) { this.vy = v; this.ground = null; this.coy = 0; this.buf = 0; this.jumped = true; this.fold = 0; }
  // inp: { x: -1..1, y: -1..1, jump: held, press: pressed since the last step, down: held }
  step(dt, inp) {
    // (always the same small steps, so a jump is the same jump on every screen)
    const n = Math.max(1, Math.round(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) this.sub(h, inp, i === 0 && inp.press);
  }
  sub(dt, inp, press) {
    this.t += dt; const L = this.L;
    if (!this.done && this.moved) this.clock += dt;
    if (!this.moved && (Math.abs(inp.x) > 0.2 || press)) this.moved = true;
    this.world(dt);
    if (this.back) return this.goBack(dt);
    if (this.gust && this.gust.on) return this.ride(dt, inp);
    if (this.stun > 0) this.stun -= dt; if (this.safe > 0) this.safe -= dt;
    const ax = this.stun > 0 || this.done ? 0 : clamp(inp.x, -1, 1);
    if (Math.abs(ax) > 0.15 && !this.fold) this.dir = ax > 0 ? 1 : -1;
    if (press) this.buf = P.buffer; else this.buf -= dt;
    this.held = inp.jump; this.coy -= dt;
    // carried along by what you stand on
    const G = this.ground;
    if (G && G.s !== undefined) { this.x += G.dx; this.y = G.py; if (!G.up || G.st === 2) this.ground = null; }
    // ---- along the wall
    if (this.fold > 0) {
      this.vx = toward(this.vx, this.dir * P.foldCruise * (ax * this.dir < -0.3 ? 0.35 : 1), (ax * this.dir < -0.3 ? 30 : 9) * dt);
    } else {
      const want = ax * P.run, on = !!this.ground, turning = want * this.vx < 0;
      const a = Math.abs(ax) > 0.05 ? (on ? (turning ? P.stop : P.acc) : P.air * (Math.abs(this.vx) > P.run && !turning ? 0.25 : 1)) : on ? P.stop * 0.62 : P.airStop;
      this.vx = toward(this.vx, want, a * dt);
    }
    this.x = clamp(this.x + this.vx * dt, 0.5, L.w - 0.5);
    if (this.x <= 0.5 || this.x >= L.w - 0.5) this.vx = 0;
    // ---- jump, drop, fold
    const dropped = inp.down && !this.downWas; this.downWas = inp.down;
    if (this.ground && dropped && this.ground[3] !== -1 && !this.done) { this.y -= 0.06; this.ground = null; this.coy = 0; this.buf = 0; this.vy = -3; this.emit('drop'); }
    else if (this.buf > 0 && (this.ground || this.coy > 0) && this.stun <= 0 && !this.done) { this.jump(); this.emit('jump'); }
    else if (press && !this.ground && this.stun <= 0 && !this.done) {
      if (this.fold > 0) { this.fold = 0; this.emit('unfold'); }                       // (pressed again: open up)
      else if (this.canFold && !this.under(this.x, this.y, this.y - (this.vy < 0 ? 0.9 : 0))) {   // (about to land: that press is the next jump)
        this.fold = P.foldT; this.canFold = false; this.buf = 0; this.vx = this.dir * P.foldV; this.vy = Math.max(this.vy * 0.4, P.foldUp); this.jumped = false; this.emit('fold');
      }
    }
    // ---- up and down
    let wind = null;
    for (const w of this.winds) if (w.p <= this.phrase && this.x > w.x0 && this.x < w.x1 && this.y > w.y0 - 0.8 && this.y < w.y1) wind = w;
    this.inWind = !!wind;
    if (this.ground) { this.vy = 0; }
    else {
      if (this.fold > 0) {
        if (!wind) this.fold -= dt; else { this.fold = P.foldT; }
        if (!inp.jump || this.fold <= 0) { this.fold = 0; this.emit('unfold'); }
        this.vy = Math.max(this.vy - P.foldG * dt, -P.sink);
      } else {
        const g = this.vy > 0 ? (this.jumped && !this.held ? P.cut : P.up) : P.down;
        this.vy = Math.max(this.vy - g * dt, -P.fall);
      }
      if (wind) { const lift = this.fold > 0 ? 9.5 : 6.5, near = clamp((wind.y1 - this.y) / 1.4, 0, 1); this.vy = toward(this.vy, lift * near, 75 * dt); this.canFold = true; this.jumped = false; }
    }
    const y0 = this.y; this.y += this.vy * dt;
    // ---- landing
    if (this.vy <= 0) {
      const down = this.ground ? P.step * 0 + 0.03 : 0;
      const u = this.under(this.x, y0, this.y - down);
      if (u) this.land(u); else if (this.ground) {
        const s = this.under(this.x, this.y, this.y - P.step);        // a small step down: stay on your feet
        if (s) this.land(s, true); else { this.ground = null; this.coy = P.coyote; this.vy = 0; this.jumped = false; }
      }
    }
    if (this.y < 0) { this.y = 0; }
    this.touch(dt); this.rescue(dt);
    // ---- off the wall's upper lines: back to the last word
    if (this.phrase > 0 && this.floor > 0 && this.y < this.floor - 0.2 && this.y < this.cp.y - 3 && !this.done && !(this.gust)) { this.falls++; this.back = { t: 0, x: this.x, y: this.y }; this.fold = 0; this.emit('fell'); }
    // ---- the wind that takes you back to the start of the next line
    if (this.gust && !this.gust.on && (this.gust.wait -= dt) <= 0) { this.gust.on = true; this.gust.t = 0; this.fold = 1; this.ground = null; this.dir = -1; this.emit('gust'); }
  }
  land(u, quiet) {
    const v = this.vy, was = !!this.ground;
    this.y = u.s !== undefined ? u.py : u[2]; this.vy = 0; this.ground = u; this.canFold = true; this.jumped = false;
    if (this.fold > 0) { this.fold = 0; this.emit('unfold'); }
    if (u.s !== undefined) { this.light(u); if (u.falls && u.st === 0) { u.st = 1; u.tm = P.drop; } }
    if (!was && !quiet) this.emit('land', v);
  }
  touch(dt) {
    const x = this.x, y = this.y + 0.75, riding = this.gust && this.gust.on, ph = this.phrase + (riding ? 1 : 0);
    for (const c of this.pennies) if (!c.got && c.p <= ph) { const dx = c.x - x, dy = c.y - y; if (dx * dx / 0.72 + dy * dy / 1.35 < 1) { c.got = true; this.got++; this.emit('penny', c); } }
    if (this.done || riding) return;
    for (const w of this.words) if (w.up && !w.lit && w.k > 0.6 && Math.abs(x - w.px) < w.hw && this.y < w.py && this.y + P.h > w.py - w.h) this.light(w);     // (brushed on the way up)
    if (this.vy <= 0 && !this.ground) for (const h of this.hats) if (h.p <= this.phrase && !h.help && Math.abs(x - h.x) < 0.95 && this.y < h.y + 1.25 && this.y > h.y + 0.5) { this.jump(P.hat); this.jumped = false; this.canFold = true; h.sq = 1; this.emit('hat', h); }
    // (the one that comes to fetch you takes you as you run into it, too)
    const H = this.help; if (H && !H.off && H.k > 0.6 && this.vy <= 0 && Math.abs(x - H.x) < 0.85 && this.y < 1.25) { this.jump(P.hat); this.jumped = false; this.canFold = true; H.sq = 1; this.emit('hat', H); }
    for (const b of this.birds) {
      if (b.p > this.phrase || b.off > 0 || this.safe > 0) continue;
      if (Math.abs(x - b.x) < 0.72 && this.y < b.y + 0.72 && this.y + P.h > b.y) {
        b.off = 6; b.fx = b.x; b.fy = b.y;
        if (this.vy < 0 && this.y > b.y + 0.12) { this.jump(P.bird); this.jumped = false; this.canFold = true; this.emit('bird', b); }
        else { this.vx = (x < b.x ? -1 : 1) * 7; this.vy = 6.5; this.ground = null; this.fold = 0; this.stun = 0.32; this.safe = 1.4; this.emit('ouch', b); }
      }
    }
    const F = this.L.finish;
    if (this.phrase === this.L.phrases.length - 1 && Math.hypot(x - F.x, y - F.y) < F.r + 0.5) { this.done = true; this.vx *= 0.3; this.emit('done'); }
  }
  // blown back along the wall as a paper plane, steering up and down
  ride(dt, inp) {
    const g = this.gust; g.t += dt;
    const v = P.gustV * Math.min(1, g.t * 3) * clamp((this.x - g.x) / 5, 0.25, 1);
    this.vx = -v; this.x -= v * dt;
    const s = clamp((inp.jump ? 1 : 0) + (inp.y || 0), -1, 1), mid = (g.lo + g.hi) / 2;
    this.vy = toward(this.vy, s > 0.1 ? 8 * s : s < -0.1 ? 8 * s : (mid - this.y) * 0.5 - 1.4, 46 * dt);
    this.y = clamp(this.y + this.vy * dt, g.lo, g.hi); this.fold = 1; this.dir = -1;
    this.touch(dt);
    if (this.x <= g.x) { this.x = g.x; this.y = Math.max(this.y, g.cp + 0.6); this.gust = null; this.fold = 0; this.dir = 1; this.vx = -2; this.vy = 4; this.canFold = true; this.cp = { x: g.x, y: g.cp }; this.emit('gustEnd'); this.open(g.next); this.emit('unfold'); }
  }
  goBack(dt) {
    const b = this.back; b.t += dt; const k = clamp(b.t / 0.55, 0, 1), e = k * k * (3 - 2 * k), ty = this.cp.y + 2.4;
    this.x = b.x + (this.cp.x - b.x) * e; this.y = b.y + (ty - b.y) * e; this.vx = 0; this.vy = 0; this.ground = null;
    if (k >= 1) { this.back = null; this.canFold = true; this.safe = 1; }
  }
  world(dt) {
    const t = this.t;
    for (const w of this.words) {
      if (!w.up) continue;
      w.k = Math.min(1, w.k + (t - w.since > w.i * 0.07 ? dt * 4 : 0));
      let x = w.x0, y = w.y0;
      if (w.move) { const a = Math.sin((t - w.since) * w.move[2]); x += w.move[0] * a; y += w.move[1] * a; }
      if (w.pair) {     // two words on one beam: the one you stand on goes down, the other up
        const on = this.ground === w ? 1 : this.ground === w.pair ? -1 : 0;
        w.b = toward(w.b || 0, on * 1.5, (on ? 2.6 : 1.3) * dt); y -= w.b;
      }
      if (w.st === 1) { if ((w.tm -= dt) <= 0) { w.st = 2; w.tm = P.gone; w.vy = 0; w.fy = 0; if (this.ground === w) { this.ground = null; this.coy = P.coyote; } this.emit('crumble', w); } }
      else if (w.st === 2) { w.vy += 22 * dt; w.fy += w.vy * dt; if ((w.tm -= dt) <= 0) { w.st = 0; w.k = 0; w.since = t - w.i * 0.07; w.fy = 0; } }
      w.dx = x - w.px; w.dy = y - w.py; w.px = x; w.py = y;
    }
    for (const h of this.hats) h.sq = Math.max(0, h.sq - dt * 2.6);
    for (const b of this.birds) {
      if (b.p > this.phrase) continue;
      if (b.off > 0) { b.off -= dt; continue; }
      b.x += b.dir * 1.25 * dt; if (b.x > b.b) { b.x = b.b; b.dir = -1; } else if (b.x < b.a) { b.x = b.a; b.dir = 1; }
    }
  }
}
