// The rules of the small finds, as plain numbers: what a stash and an acorn line are worth, how near you have to be, where
// the compass points, how the glint comes and goes, which note comes next. No three.js, no DOM (tools/finds-check.mjs runs
// this in node).
import { AREAS, STASHES as S } from './stashes.js';

export const KINDS = {   // a stash's kind says where it hides; level: 0 on foot, 1 up on a roof, 2 a bit of cunning
  f: { level: 0, name: 'foot of a tree' }, g: { level: 0, name: 'corner' }, w: { level: 0, name: 'wall' },
  r: { level: 1, name: 'roof edge' }, t: { level: 1, name: 'behind something on a roof' },
  y: { level: 2, name: 'closed courtyard' }, p: { level: 2, name: 'top' },
};
export const WORTH = [15, 20, 25];                   // acorns, by level
export const TAKE = { r: 1.5, up: 2.2, down: 1.2 };  // m: across, and how far over or under it your feet may be
export const SEE = { far: 150, full: 105, nest: 75, chime: 24 };   // m: the glint starts, is whole; the nest is drawn; the chime

// ---- stashes
// The compass points at an area, not at the spot: a point 10 to 14 m off, always the same one for the same stash, so
// walking about does not give it away; from there on the glint does the rest
export const hint = (s) => { const a = (s.id * 2.399963) % (Math.PI * 2), d = 10 + (s.id * 7 % 5); return { x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, y: s.y }; };
export const taken = (s, x, y, z) => { const dy = y - s.y, dx = x - s.x, dz = z - s.z; return dy < TAKE.up && dy > -TAKE.down && dx * dx + dz * dz < TAKE.r * TAKE.r; };
// found and of, by area: Map name -> [found, of]
export function byArea(got) { const m = new Map(AREAS.map(a => [a.name, [0, 0]])); for (const s of S) { const c = m.get(AREAS[s.area].name); c[1]++; if (got[s.id]) c[0]++; } return m; }
export const count = (got) => { let n = 0; for (const s of S) if (got[s.id]) n++; return n; };

// The glint: a flash of the sun on gold every few seconds, each stash in its own time, so that a view over campus has one
// here and one there and never a field of lamps. 0..1 at time t for stash i
export const PERIOD = 3.4;
export const phase = (i, t) => { const u = t / PERIOD + i * 0.618034; return u - Math.floor(u); };
export function glint(u) { return u < 0.05 ? u / 0.05 : u < 0.34 ? (1 - (u - 0.05) / 0.29) ** 2 : 0; }
export const fade = (d) => (d >= SEE.far ? 0 : d <= SEE.full ? 1 : (SEE.far - d) / (SEE.far - SEE.full));

// ---- lines of acorns
export const LINE = { reach: { suit: 4, bike: 2.4, board: 2.6, foot: 1.8 }, see: 210, idle: 5, back: 420, bonus: 15, whole: 0.8, few: 3, soon: 15 };   // taken within reach (m; fast things reach further); over after idle s without one; back after `back` s
// (fewer than `few`: you only brushed against it on your way somewhere else: what you took is back after `soon` s, the rest never went)
// one acorn each, and a bonus for the share you got, whole from LINE.whole of them on: 25 to 40 for a line well flown
export const lineWorth = (got, n) => (got ? got + Math.round(LINE.bonus * Math.min(1, got / n / LINE.whole)) : 0);
// Following one line, whatever else you touch: every line counts for itself, so an acorn of a line that crosses yours is
// one acorn more and ends nothing. take(i): the k-th you have; step(dt): true once, when it is over
export class Run {
  constructor(n) { this.n = n; this.on = false; this.got = 0; this.idle = 0; this.end = false; }
  take(i) { if (!this.on) { this.on = true; this.got = 0; this.end = false; } this.idle = 0; const k = this.got++; this.end = this.got === this.n || (i === this.n - 1 && k > 0); return k; }
  step(dt) { if (!this.on || (this.idle += dt) <= (this.end ? 0.9 : LINE.idle)) return false; this.on = false; return true; }
  get brushed() { return this.got < LINE.few; }
}
// does a body whose way since the last frame went from (hx, hy, hz) back by (vx, vy, vz) touch an acorn (ax, ay, az) from it?
export function touches(ax, ay, az, vx, vy, vz, reach) { const vl = vx * vx + vy * vy + vz * vz, u = vl > 1e-6 ? Math.min(1, Math.max(0, (ax * vx + ay * vy + az * vz) / vl)) : 0, ex = ax - vx * u, ez = az - vz * u; return ex * ex + ez * ez < reach * reach && Math.abs(ay - vy * u) < Math.max(2.4, reach); }
const SCALE = [0, 2, 4, 5, 7, 9, 11];
// the k-th you take is one step up a major scale; the start is chosen so that a line of n ends on the same bright note
export const note = (k, n) => { const top = 21, s = Math.max(0, top - (n - 1)) + Math.min(k, n - 1); return 60 + 12 * Math.floor(s / 7) + SCALE[s % 7]; };
