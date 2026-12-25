// The rules of the small games in rooms: the Dean's putting strip, ping-pong in the basements, and first to seven at the air
// hockey table. No drawing, no imports, so tools/rooms-check.mjs can play them thousands of times in node.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- putting: the cup is at (0, 0), the ball comes from -x; z is across the strip. Three balls, each from further back; the
// strip leans under the second and third, so those bend. Brass edges: a ball comes back off them.
export const PUTT = { x0: -5.5, x1: 0.5, half: 0.6, slow: 0.9, cup: 0.085, fast: 1.7, reach: [0.5, 6.5], fill: 1.8, spare: 0.35 };
export const HOLES = [{ d: 2.4, z: 0, lean: 0 }, { d: 3.6, z: 0.22, lean: 0.045 }, { d: 4.9, z: -0.26, lean: -0.05 }];
export const puttQ = (d) => (d + PUTT.spare - PUTT.reach[0]) / (PUTT.reach[1] - PUTT.reach[0]);   // the mark on the meter: just past the cup
// a (radians): 0 is along the strip, + toward +z. q: 0..1 on the meter
export function putt(H, a, q, b = {}) { const v = Math.sqrt(2 * PUTT.slow * (PUTT.reach[0] + (PUTT.reach[1] - PUTT.reach[0]) * clamp(q, 0, 1))); b.x = -H.d; b.z = H.z; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.lean = H.lean; b.live = true; b.lip = b.over = b.in = false; b.t = 0; b.near = 9; return b; }
// one step; says 'in', 'lip', 'edge', 'stop' or null
export function stepPutt(b, h) {
  if (!b.live) return null; b.t += h; let v = Math.hypot(b.vx, b.vz); if (v < 0.05) { b.live = false; b.vx = b.vz = 0; return 'stop'; }
  const f = Math.max(0, 1 - PUTT.slow * h / v); b.vx *= f; b.vz = b.vz * f + b.lean * h; b.x += b.vx * h; b.z += b.vz * h; v *= f; const d = Math.hypot(b.x, b.z); b.near = Math.min(b.near, d);
  if (b.over && d > PUTT.cup * 1.4) b.over = false; if (d < PUTT.cup && !b.over) { if (v < PUTT.fast) { b.live = false; b.in = true; return 'in'; } { b.lip = b.over = true; const s = b.z > 0 ? 1 : -1, c = Math.cos(0.5), n = Math.sin(0.5) * s, x = b.vx, z = b.vz; b.vx = (x * c - z * n) * 0.55; b.vz = (x * n + z * c) * 0.55; return 'lip'; } }
  if (b.x > PUTT.x1 && b.vx > 0) { b.x = PUTT.x1; b.vx *= -0.5; return 'edge'; } if (b.x < PUTT.x0 && b.vx < 0) { b.x = PUTT.x0; b.vx *= -0.5; return 'edge'; } if (Math.abs(b.z) > PUTT.half && b.z * b.vz > 0) { b.z = PUTT.half * Math.sign(b.z); b.vz *= -0.6; return 'edge'; }
  return null;
}
// where it goes: n points of [x, z] along the first `share` of its way; returns how many
const _p = {};
export function puttPath(H, a, q, share, n, out) { const b = putt(H, a, q, _p), far = (PUTT.reach[0] + (PUTT.reach[1] - PUTT.reach[0]) * q) * share; let k = 0, gone = 0; while (k < n && b.live) { if (gone >= far * k / (n - 1)) { out[k * 2] = b.x; out[k * 2 + 1] = b.z; k++; } const x = b.x, z = b.z; stepPutt(b, 1 / 120); gone += Math.hypot(b.x - x, b.z - z); if (gone > far) break; } return k; }

// ---- ping-pong: the ball comes, a ring closes on the place you meet it, and you hit as it closes. Three balls. Each hit makes the
// next one a little quicker. Four clean hits in a row and the other side pops one up: hit that and it is a smash, worth three.
export const PONG = { balls: 3, T: 1.3, quick: 0.975, least: 0.62, lob: 1.65, win: [0.18, 0.06], clean: 0.06, early: 0.38, hot: 4, smash: 3, rest: 1.0, goals: [5, 12, 25] };
export class Rally {
  constructor() { this.balls = PONG.balls; this.best = this.hits = this.hot = this.n = this.smashes = 0; this.kind = false; this.ph = 'rest'; this.t = 0; this.T = 0.8; this.lob = false; this.over = false; }
  get win() { return Math.max(PONG.win[1], PONG.win[0] - this.hits * 0.0032); }                 // seconds each side of the right moment
  get time() { return Math.max(PONG.least, PONG.T * Math.pow(PONG.quick, this.hits)); }
  serve() { this.ph = 'in'; this.t = 0; this.lob = false; this.T = this.time + 0.15; return 'serve'; }
  // you swing: null (too soon to count: nothing happens), 'clean', 'good', 'smash' or 'early'
  swing() {
    if (this.ph !== 'in') return null; const e = this.t - this.T; if (e < -PONG.early) return null;
    if (e < -this.win) { this.ph = 'by'; return 'early'; }                                          // (the ball goes by; step() says when it is lost)
    const clean = Math.abs(e) <= PONG.clean; this.off = e; this.n++; if (this.lob) { this.hits += PONG.smash; this.smashes++; this.best = Math.max(this.best, this.hits); this.hot = 0; this.ph = 'smash'; this.t = 0; this.T = 1.5; return 'smash'; }
    this.hits++; this.best = Math.max(this.best, this.hits); this.hot = clean ? this.hot + 1 : Math.max(0, this.hot - 1); this.ph = 'out'; this.t = 0; this.T = 0.25 + this.time * 0.45; return clean ? 'clean' : 'good';
  }
  // returns 'serve', 'back' (they hit it), 'lob', 'lost' (one ball fewer), 'free' (your first slip costs nothing), 'over' or null
  step(dt) {
    if (this.over) return null; this.t += dt;
    if (this.ph === 'rest') return this.t >= this.T ? this.serve() : null;
    if (this.ph === 'out') { if (this.t < this.T) return null; this.ph = 'in'; this.t = 0; this.lob = this.hot >= PONG.hot; if (this.lob) this.hot = 0; this.T = this.lob ? PONG.lob : this.time; return this.lob ? 'lob' : 'back'; }
    if (this.ph === 'smash') { if (this.t < this.T) return null; return this.serve(); }
    if (this.t < this.T + this.win) return null; this.ph = 'rest'; this.t = 0; this.T = PONG.rest; this.last = this.hits;   // it went by
    if (!this.kind && this.hits < 3) { this.kind = true; this.hits = this.hot = 0; return 'free'; }
    this.hits = this.hot = 0; if (--this.balls <= 0) { this.over = true; return 'over'; } return 'lost';
  }
}

// ---- first to so many, for you or for the house; then a new game
export class FirstTo {
  constructor(n) { this.n = n; this.me = this.them = 0; this.lost = 0; }
  // a point; says 'won', 'lost' or null, and the game starts again after either
  point(mine) { if (mine) this.me++; else this.them++; const r = this.me >= this.n ? 'won' : this.them >= this.n ? 'lost' : null; if (r) { this.was = [this.me, this.them]; this.me = this.them = 0; this.lost = r === 'won' ? 0 : this.lost + 1; } return r; }
  get ease() { return Math.pow(0.86, Math.min(4, this.lost)); }   // (the house goes easier on you after each game you lose)
}
