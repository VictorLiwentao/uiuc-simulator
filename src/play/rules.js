// The small toys of the campus, as rules only (no three.js, no world): heaps of leaves to burst, edges to slide along,
// slacklines to bounce on, and what a tap on the hoverboard does. The places are places.js (tools/play/place.mjs), the
// looks and the hands-on part index.js. npm run play checks this file and the places against the dumped campus.
import { PILES, RAILS, SLACKS } from './places.js'; import { TAG_ARENA as ARENA } from '../fun/spots.js';

const hyp = Math.hypot, CELL = 24;
// ---------------------------------------------------------------- the places, by cell
// (none on the lawn of Quad Tag: it has heaps of its own, and people hide in those)
export const piles = []; for (let i = 0; i < PILES.length; i += 3) { const p = { i: i / 3, x: PILES[i] / 10, z: PILES[i + 1] / 10, r: PILES[i + 2] / 10 }; if (hyp(p.x - ARENA.x, p.z - ARENA.z) > ARENA.r + p.r) piles.push(p); }
export const rail = (x0, z0, x1, z1, y, rack, i = -1) => { const l = hyp(x1 - x0, z1 - z0); return { i, x0, z0, x1, z1, y, rack, l, dx: (x1 - x0) / l, dz: (z1 - z0) / l }; };
export const rails = []; for (let i = 0; i < RAILS.length; i += 6) rails.push(rail(RAILS[i] / 10, RAILS[i + 1] / 10, RAILS[i + 2] / 10, RAILS[i + 3] / 10, RAILS[i + 4] / 100 + (RAILS[i + 5] ? 0.06 : 0), !!RAILS[i + 5], i / 6));
export const SLACK_Y = 0.95;
export const slacks = []; for (let i = 0; i < SLACKS.length; i += 4) slacks.push(rail(SLACKS[i] / 10, SLACKS[i + 1] / 10, SLACKS[i + 2] / 10, SLACKS[i + 3] / 10, SLACK_Y, false, i / 4));
const key = (i, j) => i * 8192 + j;
export class Cells {   // what lies about (x, z): things with x, z, or lines
  constructor(list, line = false) { this.m = new Map(); for (const o of list) { const n = line ? Math.ceil(o.l / 6) : 0, seen = new Set(); for (let k = 0; k <= n; k++) { const x = line ? o.x0 + (o.x1 - o.x0) * k / Math.max(1, n) : o.x, z = line ? o.z0 + (o.z1 - o.z0) * k / Math.max(1, n) : o.z, q = key(Math.floor(x / CELL), Math.floor(z / CELL)); if (seen.has(q)) continue; seen.add(q); const a = this.m.get(q); if (a) a.push(o); else this.m.set(q, [o]); } } }
  near(x, z, r, fn) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const a = this.m.get(key(i, j)); if (a) for (const o of a) if (fn(o) === false) return; } }
}

// ---------------------------------------------------------------- sliding along an edge
// foot: you land on it out of a jump, from near enough; board: it takes hold when you come along it low, or land on it
export const G = {
  reach: 0.8, up: 1.0, down: 0.5, lead: 0.9,                  // how far beside, above and under the edge still counts; what must be left of it
  foot: { min: 7.5, max: 11.5, acc: 3, off: 5.6, hop: 8.2 },    // [m/s]; off: up at the end of it, hop: with Jump
  board: { min: 11, max: 22, acc: 4, off: 6.2, hop: 8.4 },
  angle: 0.5, airAngle: 0.94,                                 // rad: how far from along it (0.94: 54 degrees, out of a jump)
  cool: 0.45,
};
// the edge someone at (x, y, z) going (vx, vz), up at vy, gets onto: { r, s, dir } or null
export function catchRail(cells, x, y, z, vx, vy, vz, how) {
  const v = hyp(vx, vz); if (v < 1.5 || vy > 3.2) return null; let best = null, bd = 9;
  cells.near(x, z, 1.5, (r) => {
    const up = y - r.y; if (up > G.up || up < -G.down) return; const ex = x - r.x0, ez = z - r.z0, s = ex * r.dx + ez * r.dz, k = Math.abs(-ex * r.dz + ez * r.dx); if (k > G.reach || s < -0.5 || s > r.l + 0.5) return;
    const c = (vx * r.dx + vz * r.dz) / v, dir = c >= 0 ? 1 : -1; if (Math.acos(Math.min(1, Math.abs(c))) > (how.air ? G.airAngle : G.angle)) return;
    if ((dir > 0 ? r.l - s : s) < G.lead) return; const d = k + Math.abs(up) * 0.3; if (d < bd) { bd = d; best = { r, s: Math.max(0, Math.min(r.l, s)), dir }; }
  });
  return best;
}
export class Slide {
  constructor() { this.on = null; this.cool = 0; this.v = 0; this.len = 0; this.t = 0; }
  start(c, v, k) { this.on = c; this.k = k; this.v = Math.max(k.min, Math.min(k.max, v)); this.len = 0; this.t = 0; }
  // one step along it: false once its end is reached
  step(dt) { const o = this.on, d = this.v * dt; this.t += dt; this.v = Math.min(this.k.max, this.v + this.k.acc * dt); o.s += d * o.dir; this.len += d; return o.dir > 0 ? o.s < o.r.l : o.s > 0; }
  get x() { const o = this.on; return o.r.x0 + o.r.dx * o.s; } get z() { const o = this.on; return o.r.z0 + o.r.dz * o.s; }
  get facing() { const o = this.on; return Math.atan2(o.r.dx * o.dir, -o.r.dz * o.dir); }
  stop() { this.on = null; this.cool = G.cool; }
}

// ---------------------------------------------------------------- slacklines
export const S = { reach: 0.75, v: [9.5, 11.5, 13.2], hold: 1.12 };   // (each bounce in a row higher; with Jump held or pressed as you land: higher still)
export function onSlack(cells, x, y0, y1, z) {
  let got = null; cells.near(x, z, 1.5, (r) => { const ex = x - r.x0, ez = z - r.z0, s = ex * r.dx + ez * r.dz, k = Math.abs(-ex * r.dz + ez * r.dx); if (k > S.reach || s < 0.7 || s > r.l - 0.7) return; const y = r.y - 0.25 * Math.sin(Math.PI * s / r.l); if (y0 >= y - 0.05 && y1 <= y) got = { r, s, y }; }); return got;
}

// ---------------------------------------------------------------- the board: a tap is a trick, held it climbs
export const TAP = 0.19;
export const B = { pop: 7.4, high: 4.6, g: 17, dur: 0.6 };
export const TRICKS = {
  kick: { name: 'Kickflip', pts: 80, dur: 0.56 },
  shuv: { name: 'Shove-it', pts: 90, dur: 0.56 },
  spinL: { name: '360 Spin', pts: 100, dur: 0.66 }, spinR: { name: '360 Spin', pts: 100, dur: 0.66 },
  back: { name: 'Backflip', pts: 140, dur: 0.74 },
  front: { name: 'Front Flip', pts: 140, dur: 0.72 },
};
// which one: by the stick; straight on, two that take turns; with Boost held, over the front
export const trickOf = (ax, ay, boost, n) => (ax < -0.4 ? 'spinL' : ax > 0.4 ? 'spinR' : ay < -0.4 ? 'back' : boost && ay > 0.4 ? 'front' : n % 2 ? 'shuv' : 'kick');

// ---------------------------------------------------------------- what counts towards a combo, on the ground
// (src/skystreak.js holds the table of the Illini Suit's moves and joins these to it)
export const GROUND = {
  tri: { name: 'Triple Jump', pts: 90 }, leap: { name: 'Long Leap', pts: 60, cd: 0.5 }, belly: { name: 'Dive', pts: 50, link: true, cd: 0.5 }, rollout: { name: 'Roll Out', pts: 50 }, back: { name: 'Backflip', pts: 110 },
  walljump: { name: 'Wall Jump', pts: 90 }, stomp: { name: 'Stomp', pts: 50 }, stompjump: { name: 'Stomp Jump', pts: 90 }, climb: { name: 'Ledge Climb', pts: 40, link: true },
  leaf: { name: 'Leaf Burst', pts: 70 }, slide: { name: 'Rail Slide', pts: 110 }, slack: { name: 'Slackline', pts: 100, auto: true }, five: { name: 'High Five', pts: 120 }, birds: { name: 'Bird Burst', pts: 60, cd: 2 }, disc: { name: 'Frisbee Catch', pts: 150 },
  kickflip: { name: 'Kickflip', pts: 80 }, spin: { name: '360 Spin', pts: 100 }, loop: { name: 'Backflip', pts: 140 }, carve: { name: 'Carve', pts: 40, link: true, cd: 1.2 }, skim: { name: 'Water Skim', pts: 120, cd: 3 }, drop: { name: 'Big Drop', pts: 160, cd: 3 },
  race: { name: 'Leaf Race', pts: 160 }, page: { name: 'Page', pts: 40, own: true }, saved: { name: 'Saved', pts: 200 }, gosling: { name: 'Gosling', pts: 50, own: true },
  balloon: { name: 'Balloons', pts: 60, own: true }, flock: { name: 'Flying in Formation', pts: 60, own: true },   // (own: a count that goes up, one after another: worth what it says however often)
  hop: { name: 'Bunny Hop', pts: 45, cd: 0.4 }, skid: { name: 'Skid', pts: 45, cd: 0.8 }, wheelie: { name: 'Wheelie', pts: 90, cd: 1 },
};
export const FROM_MOVE = { jump3: 'tri', leap: 'leap', dive: 'belly', roll: 'rollout', flip: 'back', wall: 'walljump', stompland: 'stomp', stompjump: 'stompjump', ledge: 'climb', hop: 'hop', skid: 'skid', wheelie: 'wheelie' };   // bus 'move' -> the above
export const TRICK_KIND = { kick: 'kickflip', shuv: 'kickflip', spinL: 'spin', spinR: 'spin', back: 'loop', front: 'loop' };
