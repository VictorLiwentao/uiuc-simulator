// High Tide: the rules, with no pictures (npm run tide climbs it with made-up players). The pool at the ARC will not stop
// filling. You hang from a hold on a wall a hundred metres high; pull back, let go, and you fly. Whatever hold you come near you
// catch. Once in every flight you can leap again from thin air. At the top hangs a bell.
//  - The dots show the flight exactly, up to the hold that will catch you.
//  - The water comes up behind you, never far behind. It throws you back up three times (three rubber ducks), then you are out.
export const W = 6.4, TOP = 100, G = 17, VMAX = 15.6, VMIN = 4, CATCH = 0.95, DT = 1 / 120, DUCKS = 3, AIR = 0.8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sin = Math.sin, cos = Math.cos;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// k: 'jug' holds, 'crumb' breaks soon after you take it, 'slide' runs along a rail, 'spin' sits on a turning wheel, 'spring' throws you on
function route() {
  seed = 4242; const H = []; let y = 1.6, x = 0, side = 1; const put = (k, X, Y, o = {}) => { const h = { k, x: clamp(X, -W + 0.6, W - 0.6), y: Y, i: H.length, ...o }; h.hx = h.x; h.hy = h.y; H.push(h); return h; };
  put('jug', 0, 1.6);
  const up = (k, dy, dx, o) => { y += dy; x += side * dx; if (Math.abs(x) > W - 1.2) { x = Math.sign(x) * (W - 1.2); } side = x > 1.5 ? -1 : x < -1.5 ? 1 : -side; return put(k, x, y, o); };
  while (y < 15) { up('jug', 3 + rnd() * 0.5, 2.2 + rnd()); if (rnd() < 0.5) put('jug', -x * 0.8 + rnd() - 0.5, y + 0.8); }                                      // learning to fly
  while (y < 29) { up('jug', 3.9 + rnd() * 0.6, 2.6 + rnd() * 1.4); if (rnd() < 0.3) put('crumb', -x * 0.7, y - 1.2); }                                          // further apart
  while (y < 43) { up(H.length % 3 ? 'crumb' : 'jug', 3.5 + rnd() * 0.6, 2.4 + rnd() * 1.2); }                                                                   // keep moving
  put('spring', 0, y + 3.2); y += 11.4; x = 0; put('jug', -2.4, y); put('jug', 2.4, y); put('jug', 0, y + 0.8); side = 1;                                        // the first spring
  while (y < 68) { y += 3.7 + rnd() * 0.5; x = 0; up(H.length % 3 === 0 ? 'jug' : 'slide', 0, 0, { r: 2.2 + rnd() * 1.6, w: 1 + rnd() * 0.45, p: rnd() * 6 }); }   // rails
  for (let i = 0; i < 3; i++) { y += 5; const cx = i % 2 ? 1.9 : -1.9; for (let j = 0; j < 3; j++) put('spin', cx, y, { r: 1.9, w: (i % 2 ? -1 : 1) * 1.15, p: j * Math.PI * 2 / 3 }); }  // wheels
  y += 4; x = 0; put('jug', 0, y); put('spring', -3, y + 3.4); put('spring', 3, y + 3.4); y += 11; put('jug', 0, y); put('crumb', -3, y); put('crumb', 3, y);
  while (y < TOP - 4.5) { side = side || 1; up(H.length % 2 ? 'crumb' : 'jug', Math.min(3.8 + rnd() * 0.4, TOP - 3.9 - y), 2.6 + rnd()); }
  return H;
}
export const HOLDS = route(), BELL = { x: 0, y: TOP + 0.6, r: 1.5 };
// acorns along the way: over the middle of each jump
export const NUTS = HOLDS.filter((h, i) => i && i % 2 === 0 && h.k !== 'spin').map(h => ({ x: h.x * 0.45, y: h.y - 1.2 }));
export const MEDALS = [['gold', 100], ['silver', 70], ['bronze', 38]];
export const pose = (h, t) => { if (h.k === 'slide') h.x = clamp(h.hx + h.r * sin(t * h.w + h.p), -W + 0.5, W - 0.5); else if (h.k === 'spin') { h.x = h.hx + h.r * cos(t * h.w + h.p); h.y = h.hy + h.r * sin(t * h.w + h.p); } };

export class TidePlay {
  constructor() { this.on = {}; this.reset(); }
  reset() { this.t = 0; this.acc = 0; this.holds = HOLDS.map(h => ({ ...h, x: h.hx, y: h.hy, gone: 0, hold: 0 })); this.nuts = NUTS.map(n => ({ ...n, got: 0 })); for (const h of this.holds) pose(h, 0); this.at = this.holds[0]; this.x = this.at.x; this.y = this.at.y; this.vx = this.vy = 0; this.from = null; this.air = 0; this.again = false; this.water = -7; this.wait = 2.5; this.ducks = DUCKS; this.best = this.y; this.flow = 0; this.hang = 0; this.got = 0; this.over = false; this.won = false; this.leaps = 0; this.moved = false; this.wetT = 0; }
  // pull: which way and how hard (0..1); from a hold, or once more in mid-air
  speed(q) { const p = clamp(q, 0, 1); return VMIN + (VMAX - VMIN) * p; }
  can() { return !this.over && (this.at ? true : this.again); }
  leap(dx, dy, q) { if (!this.can()) return false; const l = Math.hypot(dx, dy) || 1, v = this.speed(q) * (this.at ? 1 : AIR), two = !this.at; this.vx = dx / l * v; this.vy = dy / l * v; if (this.at) { if (this.at.k === 'crumb') this.at.hold = 9; this.from = this.at; this.at = null; this.again = true; } else { this.again = false; this.from = null; } this.air = 0; this.leaps++; this.moved = true; this.flow = this.hang < 0.9 || two ? this.flow : 0; this.say('leap', two, q); return true; }
  // the flight as it will be: points, and the hold at the end of it (or null)
  preview(dx, dy, q, out = []) {
    out.length = 0; const l = Math.hypot(dx, dy) || 1, v = this.speed(q) * (this.at ? 1 : AIR); let x = this.x, y = this.y, vx = dx / l * v, vy = dy / l * v; const from = this.at, H = this.holds.map(h => ({ h, x: h.x, y: h.y }));
    for (let i = 0; i < 200; i++) { const t = i / 60; vy -= G / 60; x += vx / 60; y += vy / 60; if (Math.abs(x) > W) { x = Math.sign(x) * W; vx *= -0.6; } if (i % 4 === 0) out.push([x, y]); if (y > BELL.y - 1.5 && Math.hypot(x - BELL.x, y - BELL.y) < BELL.r) return BELL; for (const o of H) { const h = o.h; if (h.gone || (h === from && t < 0.35)) continue; if (h.k === 'slide' || h.k === 'spin') { const p = { ...h }; pose(p, this.t + t); o.x = p.x; o.y = p.y; } if (Math.hypot(o.x - x, o.y - y) < CATCH) return h; } if (y < this.water || y < this.y - 9) return null; }
    return null;
  }
  // a hand that helps: when the flight you ask for just misses, the nearest one that does not (the dots show that one)
  assist(dx, dy, q) {
    const out = this._p || (this._p = []); if (this.preview(dx, dy, q, out)) return { dx, dy, q }; const a = Math.atan2(dx, dy); for (const e of [0.06, 0.12, 0.18]) for (const f of [0, 0.09, -0.09]) for (const k of [1, -1]) { const b = a + e * k, h = this.preview(Math.sin(b), Math.cos(b), clamp(q + f, 0, 1), out); if (h && (h === BELL || h.y > this.y + 0.5)) return { dx: Math.sin(b), dy: Math.cos(b), q: clamp(q + f, 0, 1) }; } return { dx, dy, q };
  }
  step(dt) { this.acc += Math.min(dt, 0.1); while (this.acc >= DT) { this.acc -= DT; this.tick(DT); } }
  tick(dt) {
    if (this.over) return; this.t += dt; for (const h of this.holds) { pose(h, this.t); if (h.gone) { h.gone += dt; if (h.gone > 6 && this.y > h.y + 12) h.gone = 9; } else if (h.k === 'crumb' && h.hold > 0) { h.hold += dt; if (h.hold > 1.5) { h.gone = 0.001; h.hold = 0; this.say('crumble', h); if (this.at === h) { this.at = null; this.vx = 0; this.vy = -1; this.from = h; this.again = true; this.air = 0; } } } }
    // the water: it waits for your first leap, then never stops, and is never far behind
    if (this.moved) { if (this.wait > 0) this.wait -= dt; else { const v = 0.75 + 1.05 * clamp(this.best / TOP, 0, 1); this.water = Math.max(this.water + v * dt, this.best - 19); } }
    if (this.at) { this.hang += dt; this.x = this.at.x; this.y = this.at.y; if (this.at.y < this.water + 0.3) this.wet(); return; }
    this.air += dt; this.vy -= G * dt; this.vy = Math.max(this.vy, -17); this.x += this.vx * dt; this.y += this.vy * dt; if (Math.abs(this.x) > W) { this.x = Math.sign(this.x) * W; this.vx *= -0.6; this.say('side'); }
    for (const n of this.nuts) if (!n.got && Math.hypot(n.x - this.x, n.y - this.y) < 1.15) { n.got = this.t; this.got++; this.say('nut', n); }
    if (this.y > BELL.y - 2 && Math.hypot(this.x - BELL.x, this.y - BELL.y) < BELL.r) { this.won = this.over = true; this.best = TOP; this.say('bell'); return; }
    for (const h of this.holds) { if (h.gone || (h === this.from && this.air < 0.35) || Math.hypot(h.x - this.x, h.y - this.y) >= CATCH) continue; if (h.k === 'spring') { if (this.vy > 9 && this.air < 0.3) continue; this.x = h.x; this.y = h.y + 0.1; this.vx = -h.x * 0.45; this.vy = 17.6; this.from = h; this.air = 0; this.again = true; this.up(h.y); this.say('spring', h); return; } this.take(h); return; }
    if (this.y < this.water + 0.2) this.wet();
  }
  take(h) { this.at = h; this.x = h.x; this.y = h.y; const v = Math.hypot(this.vx, this.vy); this.vx = this.vy = 0; this.again = false; const high = h.y > this.best + 0.5; if (h.k === 'crumb' && !h.hold) h.hold = 0.001; if (high) this.flow++; else if (h !== this.from) this.flow = 0; this.up(h.y); this.hang = 0; this.say('catch', h, high, v); }
  up(y) { const b = this.best; this.best = Math.min(TOP, Math.max(b, y)); for (const m of [25, 50, 75]) if (b < m && this.best >= m) this.say('mark', m); }
  wet() { if (this.best > 9) this.ducks--;   // (falling in while you are learning is free)
     this.flow = 0; if (this.ducks < 0) { this.over = true; this.say('out'); return; } this.water = Math.min(this.water, this.y - 0.2); this.wait = 2.4; this.at = null; this.from = null; this.air = 0; this.again = true; this.vx = clamp(-this.x * 0.3, -2, 2); this.vy = 16.5; this.y = Math.max(this.y, this.water + 0.5); this.say('splash', this.ducks); }
  say(k, ...a) { const f = this.on[k]; if (f) f(...a); }
}
// the best leap from here: tries many, wants the highest hold (the checks' robot; the first hint in the game)
export function choose(p, far = 1) {
  let best = null, score = p.at ? p.at.y - 0.5 : -1e9; for (let a = -0.95; a <= 0.96; a += 0.095) for (let q = 0.3; q <= far + 0.001; q += 0.1) { const h = p.preview(Math.sin(a), Math.cos(a), q); if (!h || h === p.at) continue; const s = h === BELL ? 999 : h.y + (h.k === 'crumb' ? -0.6 : 0) + (h.k === 'spring' ? 5 : 0) - Math.abs(h.x) * 0.05; if (s > score + 0.01) { score = s; best = { dx: Math.sin(a), dy: Math.cos(a), q, h }; } } return best;
}
