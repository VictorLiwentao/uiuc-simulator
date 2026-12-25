// How a golf disc flies, on its own: no drawing, no sounds, nothing from the game (sight.js is numbers too), so the throw and the checks in node
// (tools/games-check.mjs) run exactly the same flight. Fixed steps: the same throw, steered the same, always ends in the same place.
// You ride it: the disc flies level at chain height and slowly loses speed, you turn it (d.steer, -1 left .. 1 right), and every elm
// you brush gives speed back. So the trees are what you fly on, and what stops you. When it is too slow to fly it comes down.
//   env = { trees: [[x, z, height], ...], wall(x, z, y) -> the height of what stands there (0: nothing), basket(t) -> [x, y, z] at
//           t seconds into the flight (y: how far its foot is off the ground), hoop: [x, y, z, r, yaw] or null }
import { wayFree } from '../sight.js';

export const DT = 1 / 120, HAND = 1.2;                                  // s a step; m, the height it leaves the hand
export const RIDE = { v0: 17, top: 22, low: 7.5, drag: 0.115, turn: 1.2, quick: 9, level: 1.32, fade: 0.3 };   // m/s out of the hand, at most, where it starts to sink; speed lost a second (of itself); rad/s; how fast it answers; m over the grass; rad/s it drifts left as it slows
export const BRUSH = { r: 2.7, close: 1.35, hit: 0.5, kick: 3.4, best: 5 };   // m from the middle of a trunk that count, that count as very close, that stop it; m/s given back
export const BASKET = { r: 0.62, tray: 0.45, top: 1.75, mid: 1.12, pull: 11 };   // where the chains catch, over its foot; m from which it leans towards them
export const FAR = (RIDE.v0 - RIDE.low) / RIDE.drag;                    // m an untouched throw flies before it sinks
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// how hard the arm throws at a basket d metres off: all it has from the tee, softly from close by
export const speedFor = (d) => clamp(RIDE.low + RIDE.drag * d * 1.5 + 2.2, 10, RIDE.v0);
export function launch(x, z, yaw, v, out = {}) {
  return Object.assign(out, { state: 'fly', x: x + Math.sin(yaw) * 0.5, y: HAND, z: z - Math.cos(yaw) * 0.5, yaw, v, vy: 1.1, w: 0, steer: 0, t: 0, near: 99, min: 99, past: false, chain: 0, hoop: false, seen: new Map(), gap: 0 });
}
// one step. Says what happened: 'chains' (it's in), 'brush' (d.gap: how close, d.chain: how many this throw), 'trunk', 'wall',
// 'hoop', 'low' (it starts to sink), 'land', 'stop', or null
export function step(d, env) {
  d.t += DT; const b = env.basket(d.t);
  if (d.state === 'roll') { d.v -= 9 * DT; if (d.v <= 0) { d.v = 0; d.state = 'rest'; return 'stop'; } move(d, env); return null; }
  if (d.state === 'fall') { d.vy -= 9.8 * DT; d.y += d.vy * DT; move(d, env); if (d.y <= 0.04) { d.y = 0.04; d.state = 'roll'; d.v = Math.min(d.v, 2); return 'land'; } return null; }
  let ev = null; const dx = b[0] - d.x, dz = b[2] - d.z, bd = Math.hypot(dx, dz), off = turnTo(Math.atan2(dx, -dz) - d.yaw);
  // it turns the way you ask, and near the chains it leans in by itself unless you fight it
  let want = d.steer * RIDE.turn - RIDE.fade * clamp((RIDE.v0 - 1 - d.v) / 6, 0, 1);
  if (bd < BASKET.pull && Math.abs(off) < 0.6) { const k = clamp(1.1 - bd / BASKET.pull, 0, 0.8) * (d.steer * off < 0 && Math.abs(d.steer) > 0.6 ? 0.45 : 1); want += (clamp(off * 5, -2, 2) - want) * k; }
  d.w += (want - d.w) * RIDE.quick * DT; d.yaw += d.w * DT;
  // flown by, and nobody turning it round: it gives up soon
  if (bd < d.min) d.min = bd; d.past = d.min < 9 && Math.abs(off) > 1.5;
  d.v = Math.min(d.v, RIDE.top) * (1 - (d.past && Math.abs(d.steer) < 0.3 ? 0.75 : RIDE.drag) * DT);
  if (d.v > RIDE.low) { const near = clamp((20 - bd) / 15, 0, 1), y = RIDE.level + (b[1] + BASKET.mid - RIDE.level) * near * near * (3 - 2 * near); d.vy += ((y - d.y) * 26 - d.vy * 8) * DT; d.sunk = false; }
  else { if (!d.sunk) { d.sunk = true; ev = 'low'; } d.vy += (-0.7 - (RIDE.low - d.v) * 0.55 - d.vy) * 4 * DT; }
  d.y += d.vy * DT;
  const px = d.x, pz = d.z; d.x += Math.sin(d.yaw) * d.v * DT; d.z -= Math.cos(d.yaw) * d.v * DT;
  const h = d.y - b[1], now = Math.hypot(b[0] - d.x, b[2] - d.z); if (now < 6) d.near = Math.min(d.near, Math.hypot(now, Math.max(0, h - BASKET.top, BASKET.tray - h)));
  if (now < BASKET.r && h > BASKET.tray && h < BASKET.top) { d.state = 'in'; return 'chains'; }
  const H = env.hoop;
  if (H && !d.hoop) {   // through the gold hoop: its plane crossed inside the ring
    const nx = Math.sin(H[4]), nz = -Math.cos(H[4]), a = (px - H[0]) * nx + (pz - H[2]) * nz, c = (d.x - H[0]) * nx + (d.z - H[2]) * nz;
    if (a * c <= 0 && a !== c && Math.hypot((d.x - H[0]) * -nz + (d.z - H[2]) * nx, d.y - H[1]) < H[3]) { d.hoop = true; d.v = Math.min(RIDE.top, d.v + BRUSH.best); ev = 'hoop'; }
  }
  const T = env.trees;
  for (let i = 0; i < T.length; i++) {
    const t = T[i], ax = d.x - t[0], az = d.z - t[1]; if (ax > 4 || ax < -4 || az > 4 || az < -4) { if (d.seen.size && d.seen.has(i)) d.seen.delete(i); continue; }
    const r = Math.hypot(ax, az); if (r < BRUSH.hit) { d.x = px; d.z = pz; drop(d); return 'trunk'; }
    const s = d.seen.get(i); if (s === 0) continue;   // (paid already: it counts again once you have left it)
    if (r < BRUSH.r && s !== undefined && r > s) { d.seen.set(i, 0); d.gap = s; d.tree = i; d.chain++; d.v = Math.min(RIDE.top, d.v + (s < BRUSH.close ? BRUSH.best : BRUSH.kick)); d.sunk = false; ev = 'brush'; }
    else d.seen.set(i, r);
  }
  if (env.wall(d.x, d.z, d.y)) { d.x = px; d.z = pz; drop(d); return 'wall'; }
  if (d.y <= 0.04) { d.y = 0.04; d.state = 'roll'; d.v *= 0.6; return 'land'; }
  return ev;
}
function drop(d) { d.state = 'fall'; d.yaw += Math.PI; d.v *= 0.14; d.vy = 0.6; }
function move(d, env) { const x = d.x + Math.sin(d.yaw) * d.v * DT, z = d.z - Math.cos(d.yaw) * d.v * DT; if (env.wall(x, z, 0.05)) d.v = 0; else { d.x = x; d.z = z; } }
// where you throw from next: where it came to rest, unless a trunk or a wall stands right between there and the basket. Then
// it is the nearest place with a clear start, a step or a few to the side, or else the middle of the fairway (or the same
// throw would hit the same thing again, and again)
export function lieBy(x, z, h, b, env, out = []) {
  const room = BRUSH.hit + 0.35;
  const clear = (x, z) => {
    if (env.wall(x, z, 0.5) || env.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 1)) return false;
    const dx = b[0] - x, dz = b[2] - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    for (let s = 0.5; s < Math.min(l - 0.6, 30); s += 0.5) if (env.wall(x + ux * s, z + uz * s, RIDE.level)) return false;
    return !env.trees.some(t => { const ax = t[0] - x, az = t[1] - z, k = ax * ux + az * uz; return k > 0 && k < Math.min(l, 3.5) && Math.abs(ax * uz - az * ux) < room; });
  };
  out[0] = x; out[1] = z; if (clear(x, z)) return out;
  const mx = h.bk[0] - h.tee[0], mz = h.bk[1] - h.tee[1], L = mx * mx + mz * mz, near = (X, Z, r) => { const a0 = Math.atan2(b[2] - Z, b[0] - X); for (; r < 6; r += 0.8) for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6, px = X + Math.cos(a) * r, pz = Z + Math.sin(a) * r; if (clear(px, pz)) { out[0] = px; out[1] = pz; return true; } } return false; };
  if (near(x, z, 0.8)) return out;
  const t = clamp(((x - h.tee[0]) * mx + (z - h.tee[1]) * mz) / L, 0, 0.85); near(h.tee[0] + mx * t, h.tee[1] + mz * t, 0); return out;
}
// the whole flight at once: how it ends. each(d, event) is called every step (and may steer it)
export function fly(d, env, each) {
  for (let i = 0; i < 40 / DT && d.state !== 'rest' && d.state !== 'in'; i++) { const ev = step(d, env); if (each && each(d, ev) === false) break; }
  return d;
}

// ------------------------------------------------------------------ the course
// tee [x, z]; bk: basket [x, z]; y: it stands on a tall pole; move: [dx, dz, seconds] it rolls there and back; hoop: thread
// it for a bonus and speed [x, y, z, r, yaw]; tip: what this hole is about. Every hole asks for something new.
export const HOLES = [
  { tee: [0, -152], bk: [-14, -100], par: 3, name: 'Union Steps', tip: 'Fly it into the chains' },
  { tee: [-8, -92], bk: [31, -33], par: 3, name: 'The Crossing', tip: 'Brush an elm: it flies on' },
  { tee: [8, -30], bk: [-4, 34], par: 3, name: 'Middle Lawn', move: [14, 0, 11], tip: 'The basket is rolling: chase it' },
  { tee: [-8, 30], bk: [31, 77], par: 3, name: 'Foellinger Approach', y: 1.9, tip: 'In between the two elms' },
  { tee: [6, 90], bk: [-32, 112], par: 3, name: 'Elm Pocket', tip: 'It hides behind the elm' },
  { tee: [-34, 100], bk: [-21, -17], par: 3, name: 'West Walk', tip: 'Too far for one throw, unless you brush the elms' },
  { tee: [-36, 8], bk: [-10, -62], par: 3, name: 'English Corridor', hoop: [-25.2, 1.7, -17.5, 1.7, 0.95], tip: 'Through the gold hoop' },
  { tee: [-30, -72], bk: [36, -100], par: 3, name: 'Noyes Diagonal', move: [0, -10, 12], tip: 'Across the Quad to a basket on the move' },
  { tee: [30, -110], bk: [30, 32], par: 3, name: 'The Long Row', tip: 'Seven elms in a row. One throw?' },
];
export const PAR = HOLES.reduce((a, h) => a + h.par, 0);
for (const h of HOLES) { h.yaw = Math.atan2(h.bk[0] - h.tee[0], -(h.bk[1] - h.tee[1])); h.len = Math.hypot(h.bk[0] - h.tee[0], h.bk[1] - h.tee[1]); }
// The picture once it's in: the camera swings round the basket (b), r metres off it. side: the way the disc came in, [x, z];
// a: the angle it starts from (its sign: the way round); pinFrom picks that so that no trunk or wall comes in between on
// the whole way round (S: sight.js sightOf)
export const PIN = { r: 2.9, tall: 3.6, turn: 0.55, secs: 2.4 }, pinAt = (b, [x, z], a, t, r) => { const q = a + Math.sign(a) * t * PIN.turn, s = Math.sin(q), c = Math.cos(q); return [b[0] + (-x * c - z * s) * r, b[1] + 1.35, b[2] + (-z * c + x * s) * r]; };
export function pinFrom(S, b, side, r) {
  const at = [b[0], b[1] + 1.15, b[2]], bk = { inside: (x, z, y) => Math.hypot(x - b[0], z - b[2]) > 0.6 && S.inside(x, z, y), trunks: S.trunks }; let best = 0.5, most = -1;
  for (const a of [0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6]) { let f = Infinity; for (let t = 0; t <= PIN.secs && f > most; t += 0.3) f = Math.min(f, wayFree(bk, at, pinAt(b, side, a, t, r))); if (f === Infinity) return a; if (f > most) { most = f; best = a; } }
  return best;
}
// where a hole's basket is at t seconds on the course clock
export function basketAt(h, t, out = []) {
  const k = h.move ? 0.5 - 0.5 * Math.cos(t / h.move[2] * Math.PI * 2) : 0;
  out[0] = h.bk[0] + (k ? h.move[0] * k : 0); out[1] = h.y || 0; out[2] = h.bk[1] + (k ? h.move[1] * k : 0); return out;
}
