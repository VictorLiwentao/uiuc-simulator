// The Illini Suit race's rules: which balloon a line would catch, where its swing goes, where to let go, and the hand on your
// shoulder that turns you down the course. Plain numbers, no imports: the flight code asks through Hooks (src/gadgets/air.js:
// H.hooks), races.js draws it all (swing-show.js), and tools/games/swing-robot.mjs flies the real suit over the real campus by it.
//
// The idea: a parade of balloons over the street, one swing apart. You catch one, fall through the low point under it (that is the
// gate: its two ropes stand either side of the street), let go on the way up, float, and catch the next.

export const SWING = {
  near: 9, far: 78, low: 130,   // m: how close and how far away a balloon can be caught; from the street further
  over: 34,                // m: from this high above a balloon you can still catch it (the line hauls you down till you are under it)
  g: 24,                   // (the suit falls at this: air.js GRAV)
  gold: [0.42, 0.95],      // rad: how steeply you climb when letting go is perfect (24 to 54 degrees; air.js FEEL.hook)
  best: 0.68,              // the middle of that: where the mark stands
  shot: [9, 50, 0.4],      // a perfect release: this much faster (m/s), up to this, and flat (rad): a slingshot at the next balloon
  bend: [0.3, 0.55, 0.85], // rad: letting go turns you this much, at most, towards the next balloon (by the line, good, perfect)
  home: [2.5, 2.2, 1.8],   // s: the arc from the last balloon to the finish
  above: 5,                // m: nobody floats higher than this over the next balloon
  top: 58,                 // m/s: nobody goes faster
  again: 0.6,              // s before the balloon you let go of can be caught again
  leap: 1.25,              // the leap back up off the street takes this many times as long as the quickest one
  turn: 1.35,              // rad: the help with steering reaches this far off the way you hold
  lean: 0.35,              // rad: how far into the coming turn the end of a swing leans
  help: 0.82,              // and turns you this much of the way
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// a course's balloons: [x, y, z, len] (y: the handle you hang from; len: how long your line gets, so y - len is the lowest your middle goes)
export class Hooks {
  // end: where a leap off the street goes after the last one
  constructor(list, end = null) { this.list = list.map(([x, y, z, len], i) => ({ i, p: { x, y, z }, len })); this.next = 0; this.last = -1; this.on = -1; this.cool = 0; this.aim = null; this.onCatch = this.onLet = null; this.top = SWING.top; this.end = end; this._u = { p: null, v: { x: 0, y: 0, z: 0 } }; }   // (top: nobody goes faster than this in the race)
  // aim: where you are going now, { x, z }. Hands off the stick is straight on; holding it is steerHelp(). On a balloon whose gate
  // is behind you already it is the end of this swing first, and only a little of the turn (letting go does the rest)
  steer(C, com, vel) {
    const t = this.aim; if (!t) return; let dx = t.x - com.x, dz = t.z - com.z; const l = Math.hypot(dx, dz); if (l < 0.5) return;
    if (this.on >= 0 && this.on < this.next && vel) { const a = Math.atan2(vel.x, vel.z), d = wrap(Math.atan2(dx, dz) - a), k = a + Math.max(-SWING.lean, Math.min(SWING.lean, d)); dx = Math.sin(k) * l; dz = Math.cos(k) * l; }
    if (Math.hypot(C.ax, C.ay) < 0.1) { C.wish.x = dx / l; C.wish.z = dz / l; C.ay = 1; } else steerHelp(C.wish, dx, dz);
  }
  reset() { this.next = 0; this.last = this.on = -1; this.cool = 0; }
  // each frame: the gate you are going for (a balloon belongs to the gate under it: past that gate, it is behind you)
  step(dt, next) { this.next = next; if (this.cool > 0) this.cool -= dt; }
  // the one a line would catch now: the first ahead of you, in the order of the course
  look(com, vel, wx, wz) {
    const hs = Math.hypot(vel.x, vel.z), wl = Math.hypot(wx, wz), slow = hs < 9; let hx = vel.x, hz = vel.z; if (slow && wl > 0.1) { hx = wx; hz = wz; }
    const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl; let best = null;
    for (let i = this.next; i < this.list.length && i < this.next + 2; i++) {
      if (i === this.last && this.cool > 0) continue;
      const h = this.list[i], dx = h.p.x - com.x, dy = h.p.y - com.y, dz = h.p.z - com.z, L = Math.hypot(dx, dy, dz), f = dx * hx + dz * hz, side = Math.abs(dx * -hz + dz * hx);
      if (L > (com.y < 4 ? SWING.low : SWING.far) || L < SWING.near || dy < -SWING.over) continue;
      if (vel.y > 9 && com.y > h.p.y - 14) continue;                               // still on the way up beside it: at the top of the arc
      if (f < (slow ? 2 : Math.min(10, 2 + hs * 0.12))) continue;                  // beside or behind you
      if (side > 8 + f * 1.5) continue;                                             // too far off the way you go
      best = h; break;
    }
    return best;
  }
  pick(com, vel, ctl) { return this.look(com, vel, ctl.wish.x || ctl.camFwd.x, ctl.wish.z || ctl.camFwd.z); }
  caught(i) { this.on = i; if (this.onCatch) this.onCatch(i); }
  // letting go (how: 0 the line did it at the far end, 1 a good one, 2 a perfect one): it turns you a little towards the next
  // balloon, and a perfect one is a slingshot. From the last one everybody flies home in one big arc
  let(i, how, v, com) {
    this.on = -1; this.last = i; this.cool = SWING.again; const n = this.list[i + 1], to0 = n ? n.p : this.end;
    if (!n && to0) { this.arc(com, to0, SWING.home[how], v); if (this.onLet) this.onLet(i, how); return; }
    if (to0) { const a = Math.atan2(v.x, v.z), d = wrap(Math.atan2(to0.x - com.x, to0.z - com.z) - a), k = SWING.bend[how], t = Math.abs(d) < 2 ? Math.max(-k, Math.min(k, d)) : 0, hs = Math.hypot(v.x, v.z); v.x = Math.sin(a + t) * hs; v.z = Math.cos(a + t) * hs; }
    if (n) v.y = Math.min(v.y, Math.sqrt(2 * SWING.g * Math.max(1, n.p.y + SWING.above - com.y)));
    if (how > 1) { const [more, most, flat] = SWING.shot, hs = Math.hypot(v.x, v.z), s = Math.hypot(hs, v.y), to = Math.max(s, Math.min(most, s + more)), a = Math.min(flat, Math.atan2(v.y, hs)), k = to * Math.cos(a) / Math.max(1, hs); v.x *= k; v.z *= k; v.y = to * Math.sin(a); }
    if (this.onLet) this.onLet(i, how);
  }
  // the speed that is at p in T seconds
  arc(com, p, T, v) { v.x = (p.x - com.x) / T; v.z = (p.z - com.z) / T; v.y = (p.y - com.y) / T + SWING.g / 2 * T; return v; }
  // the leap off the street that ends just short of the next balloon (or, after the last one, at the end): { v, p: what the line goes to }
  up(com) {
    const h = this.list[this.next], e = h ? h.p : this.end; if (!e) return null;
    const dx = e.x - com.x, dz = e.z - com.z, d = Math.hypot(dx, dz) || 1, r = h ? Math.max(0.15, 1 - 20 / d) : 1, dy = (h ? e.y - 9 : e.y + 1) - com.y, T = SWING.leap * (Math.max(1.35, 0.9 + d * r / 62) + Math.max(0, dy) / 90), u = this._u;
    u.p = e; u.v.x = dx * r / T; u.v.z = dz * r / T; u.v.y = dy / T + SWING.g / 2 * T; return u;
  }
}

// holding forward turns you down the course: the stick's direction (wx, wz) drawn towards the place you are going for. Holding to a
// side, or looking well away, is still yours
export function steerHelp(w, dx, dz, k = SWING.help) {
  const m = Math.hypot(w.x, w.z), l = Math.hypot(dx, dz); if (m < 0.05 || l < 0.5) return w;
  const a = Math.atan2(w.x, w.z), d = wrap(Math.atan2(dx, dz) - a), off = Math.abs(d); if (off > SWING.turn) return w;
  const b = a + d * k * (1 - Math.max(0, off - 0.9) / (SWING.turn - 0.9)); w.x = Math.sin(b) * m; w.z = Math.cos(b) * m; return w;
}
