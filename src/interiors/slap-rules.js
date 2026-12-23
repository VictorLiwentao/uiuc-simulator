// The slap shot at the Ice Arena: five shots, and a goalie who watches your stick. No drawing, no imports (tools/games-check.mjs
// shoots thousands). Net frame: x across the goal mouth (+ to the shooter's right), y up, metres.
export const NET = { half: 0.915, high: 1.22, far: 9.8 };
export const SHOTS = 5, WIND = 0.95, WILD = 0.93;           // s to full power; past WILD the puck goes where it likes
export const speed = (p) => 15 + 21 * p;                      // m/s
// the goalie, shot by shot: how fast they follow your aim (1/s), how long before they move for the puck (s), how fast they get across (m/s), how much of the way to your aim they go
export const GOALIE = [[1.6, 0.2, 0.9, 0.2], [2.0, 0.18, 1.2, 0.28], [2.4, 0.17, 1.4, 0.36], [2.8, 0.16, 1.6, 0.43], [3.2, 0.15, 1.8, 0.5]];
const OUT = 0.52, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
// the mark in the net for each shot: hit it and the goal counts three instead of two
export const MARKS = [[0.62, 0.95], [-0.64, 0.3], [-0.62, 0.98], [0.66, 0.24], [0, 1.03]], MARK_R = 0.23;

export class Goalie {
  constructor(shot = 0, seen = 0) { this.k = GOALIE[Math.min(shot, GOALIE.length - 1)]; this.x = 0; this.bias = clamp(seen, -1, 1) * 0.16; this.t = 0; this.shot = null; }
  // before the shot: across to where you are aiming, a little late, and a little to the side you like
  watch(dt, aim) { this.t += dt; const to = clamp(aim * this.k[3] + this.bias, -OUT, OUT) + Math.sin(this.t * 2.6) * 0.03; const d = to - this.x; this.x += clamp(d * (1 - Math.exp(-dt * this.k[0])), -2 * dt, 2 * dt); }
  // the puck is on its way for t seconds: they go for the place it is going
  react(dt, t, aim) { if (t < this.k[1]) return; const d = clamp(aim, -0.75, 0.75) - this.x; this.x += clamp(d, -this.k[2] * dt, this.k[2] * dt); }
  // how far to either side they cover at this height: the pads low down, the body, one hand up
  cover(y, t) { const s = clamp((t - this.k[1]) / 0.3, 0, 1); return y < 0.35 ? 0.34 + 0.12 * s : y < 0.82 ? 0.31 + 0.07 * s : 0.22 + 0.12 * s; }
  saves(x, y, t) { return Math.abs(x - this.x) < this.cover(y, t) && y < 1.2; }
}
// where a shot goes: aim (ax, ay), power, and two random numbers -1..1 -> { x, y, v, T }
export function shot(ax, ay, p, r1, r2, out = {}) { const wild = Math.max(0, (p - WILD) / (1 - WILD)), soft = 0.018 + wild * 0.42; out.x = ax + r1 * soft; out.y = Math.max(0.03, ay + r2 * soft + wild * 0.5 - Math.max(0, 0.3 - p) * 1.2); out.v = speed(p); out.T = hyp(NET.far, ax) / out.v; return out; }
// what happened when it gets there
export function judge(s, goalie, mark) {
  const X = Math.abs(s.x); if (goalie.saves(s.x, s.y, s.T)) return 'save';
  if (Math.abs(X - NET.half) < 0.045 && s.y < NET.high + 0.05 || (Math.abs(s.y - NET.high) < 0.04 && X < NET.half)) return 'post';
  if (X > NET.half) return 'wide'; if (s.y > NET.high) return 'over'; return mark && hyp(s.x - mark[0], s.y - mark[1]) < MARK_R ? 'mark' : 'goal';
}
export const POINTS = { goal: 2, mark: 3 };
