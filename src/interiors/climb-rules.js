// The climbing wall at the ARC: the route and what your hands can take. No drawing, no imports: tools/games-check.mjs climbs it in node.
// Wall frame: w metres to the right of the route's middle, y metres up. One hand holds you; hold the button and the other's reach
// grows; let go when it gets to the next hold. Big green holds rest you, yellow ones tire you slowly, small red ones fast.
export const JUG = 0, EDGE = 1, CRIMP = 2;
export const HOLDS = [
  [-0.3, 1.75, 0], [0.3, 1.75, 0],
  // the winding way, on the left: more moves, and somewhere to rest
  [-0.75, 2.45, 1], [-1.25, 3.05, 1], [-0.8, 3.7, 0], [-1.5, 4.25, 1], [-2.05, 4.9, 1], [-1.6, 5.6, 0], [-2.05, 6.3, 1], [-1.35, 6.8, 1], [-0.65, 7.35, 0], [-1.2, 8.05, 1], [-1.75, 8.7, 1], [-1.05, 9.3, 0], [-0.45, 9.95, 1], [-1.0, 10.55, 1], [-0.4, 11.2, 0],
  // the straight way: long reaches on small holds
  [0.45, 2.75, 1], [0.15, 3.85, 2], [0.75, 4.75, 2], [0.4, 5.85, 2], [0.65, 6.9, 2], [0.35, 8.1, 2], [0.8, 9.15, 2], [0.4, 10.3, 2], [0.6, 11.35, 1],
  // off to the right: one good rest for those who need it
  [1.55, 5.45, 1], [1.7, 6.35, 0], [1.35, 7.4, 1],
  [0, 12.2, 0],
];
export const TOP = HOLDS.length - 1, SPAN = 1.6;                    // the bell hangs over the last hold; the farthest a hand can go from the other
const R0 = 0.3, GROW = 1.75, DRAIN = [-0.42, 0.06, 0.09], MOVE = 0.17;   // reach: m at once, m a second; grip a second by hold (minus: it comes back); s a hand is on its way
export const GOOD = 0.14;                                            // let go this close to the mark: a clean reach, less than half the effort
const hyp = Math.hypot;

export class Climb {
  constructor() { this.hand = [0, 1]; this.grip = 1; this.t = 0; this.r = 0; this.pick = -1; this.stay = 1; this.go = null; this.safe = 0; this.fall = 0; this.done = false; this.moves = this.clean = this.falls = 0; this.on = false; this.choose(0, 1); }
  // which hand would stay for this hold: the higher one, or with both level the one on the other side
  stays(h) { const [a, b] = this.hand, A = HOLDS[a], B = HOLDS[b], H = HOLDS[h]; const d = A[1] - B[1]; const first = Math.abs(d) > 0.12 ? (d > 0 ? 0 : 1) : (H[0] < (A[0] + B[0]) / 2 ? 1 : 0); return this.can(first, h) ? first : this.can(1 - first, h) ? 1 - first : -1; }
  can(s, h) { const S = HOLDS[this.hand[s]], H = HOLDS[h]; return h !== this.hand[0] && h !== this.hand[1] && hyp(S[0] - H[0], S[1] - H[1]) <= SPAN; }
  dist(h) { const S = HOLDS[this.hand[this.stays(h)]]; return hyp(S[0] - HOLDS[h][0], S[1] - HOLDS[h][1]); }
  // the hold you point at: (x, y) a direction, up if you give none
  choose(x, y) {
    const l = hyp(x, y) || 1, A = HOLDS[this.hand[0]], B = HOLDS[this.hand[1]], cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2; let best = -1, bs = -1e9;
    for (let h = 0; h < HOLDS.length; h++) { if (this.stays(h) < 0) continue; const dx = HOLDS[h][0] - cx, dy = HOLDS[h][1] - cy, d = hyp(dx, dy) || 1, s = (dx * x + dy * y) / d / l * 2 - Math.abs(d - 1) * 0.35 + (h === this.pick ? 0.12 : 0); if (s > bs) { bs = s; best = h; } }
    this.pick = best; this.stay = best >= 0 ? this.stays(best) : this.stay; return best;
  }
  // one frame: aim, and whether the button is down. Returns 'grab' | 'clean' | 'miss' | 'fall' | 'caught' | 'top' | null
  step(dt, ax, ay, held) {
    if (this.done) return null; if (this.t > 0 || held) this.t += dt;
    if (this.fall > 0) { this.fall -= dt; if (this.fall <= 0) { const a = this.safe; let b = -1, bd = 9; for (let h = 0; h < HOLDS.length; h++) if (h !== a) { const d = hyp(HOLDS[h][0] - HOLDS[a][0], HOLDS[h][1] - HOLDS[a][1]) + (HOLDS[h][1] > HOLDS[a][1] + 0.1 ? 1 : 0); if (d < bd) { bd = d; b = h; } } this.hand = HOLDS[b][0] < HOLDS[a][0] ? [b, a] : [a, b]; this.grip = 0.75; this.choose(0, 1); return 'caught'; } return null; }
    if (this.go) { const G = this.go; G.t += dt / MOVE; if (G.t < 1) return null; this.go = null; this.hand[G.i] = G.h; if (HOLDS[G.h][2] === JUG && HOLDS[G.h][1] > HOLDS[this.safe][1]) this.safe = G.h; if (G.h === TOP) { this.done = true; return 'top'; } this.choose(ax, ay); return G.clean ? 'clean' : 'grab'; }
    const drain = (DRAIN[HOLDS[this.hand[0]][2]] + DRAIN[HOLDS[this.hand[1]][2]]) / 2; if (this.t > 0) this.grip = Math.min(1, this.grip - drain * dt - (this.on ? 0.03 * dt : 0));
    if (this.grip <= 0) return this.drop();
    if (!this.on) this.choose(ax || 0, ax || ay ? ay : 1);
    if (held && !this.on) { this.on = true; this.r = R0; }
    if (this.on) {
      this.r = Math.min(SPAN + 0.12, this.r + GROW * dt); if (held) return null; this.on = false; const h = this.pick; if (h < 0) return null;
      const d = this.dist(h), over = this.r - d; this.moves++;
      if (over < -0.09) { this.grip -= 0.1; this.r = 0; if (this.grip <= 0) return this.drop(); return 'miss'; }
      const clean = Math.abs(over) <= GOOD; if (clean) this.clean++; this.grip -= (0.05 + 0.06 * d) * (clean ? 0.4 : 1) + Math.max(0, over - 0.3) * 0.12; this.go = { i: 1 - this.stays(h), h, t: 0, clean, from: this.hand[1 - this.stays(h)] }; this.r = 0; if (this.grip <= 0) return this.drop();
    }
    return null;
  }
  drop() { this.grip = 0; this.on = false; this.go = null; this.r = 0; this.falls++; this.fall = 1.5; this.from = [...this.hand]; return 'fall'; }
}
