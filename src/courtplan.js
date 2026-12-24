// Where the tennis and basketball courts stand, and how far their paving goes (courts.js draws them). No three.js here:
// tools/build.mjs asks which of the map's areas are drawn there, so that the background thread that lays the ground
// (ground-worker.js) leaves them out.
import { ring } from './ring.js';

export const TENNIS = [23.77 / 2, 10.97 / 2];   // half a court's length and width
const DRAWN = [[-772, -556]];                                   // Scott Park's (green-street-edge.js)
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// A court's rectangle: middle, half length and width, direction along it.
function rectOf(r) {
  let best = null;
  r.forEach((p, k) => {
    const q = r[(k + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.5) return;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, s = r.map(v => v[0] * ux + v[1] * uz), t = r.map(v => v[1] * ux - v[0] * uz);
    const a0 = Math.min(...s), a1 = Math.max(...s), b0 = Math.min(...t), b1 = Math.max(...t), A = (a1 - a0) * (b1 - b0);
    if (best && A >= best.A) return;
    const c = (a0 + a1) / 2, d = (b0 + b1) / 2; best = { A, x: c * ux - d * uz, z: c * uz + d * ux, hl: (a1 - a0) / 2, hw: (b1 - b0) / 2, ux, uz };
  });
  if (best && best.hl < best.hw) best = { ...best, hl: best.hw, hw: best.hl, ux: -best.uz, uz: best.ux };
  if (best && (best.ux < -0.01 || (Math.abs(best.ux) <= 0.01 && best.uz < 0))) { best.ux *= -1; best.uz *= -1; }
  return best;
}

// The groups of courts with their surrounds. Adds each surround to the map's areas, so the lawn, the grass and the map
// treat it as paved. Call before the ground is built. The built game's map brings the groups along (world._courts: a second
// of a slow phone's start).
export function planCourts(world) {
  const { groups, drawn } = world._courts || courtGroups(world), all = new Set(drawn);
  for (const g of groups) {
    if (!g.at) g.at = placeIn(g);
    world.areas.push(['court', [[g.u0, g.v0], [g.u1, g.v0], [g.u1, g.v1], [g.u0, g.v1]].flatMap(([u, v]) => g.at(u, v).map(k => Math.round(k * 10))), [], -1]); all.add(world.areas.length - 1);
  }
  return { groups, drawn: all };
}
const placeIn = (g) => (u, v) => [g.x + g.ux * u - g.uz * v, g.z + g.uz * u + g.ux * v];   // (metres along and across the group -> the map)

// { groups, drawn: numbers of the map's areas they stand for }, as plain data
export function courtGroups(world) {
  const all = [], groups = [];
  world.areas.forEach((a, i) => {
    if (a[0] !== 'court') return;
    const r = ring(a[1]), c = rectOf(r); if (!c || c.A < 90 || r.length > 6 || DRAWN.some(d => Math.hypot(c.x - d[0], c.z - d[1]) < 8)) return;
    if (all.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 4)) return;                                  // (a small court marked inside another)
    const near = world.b.filter(b => Math.hypot(b[0][0] / 10 - c.x, b[0][1] / 10 - c.z) < 160).map(b => ring(b[0]));
    if (near.some(o => inRing(c.x, c.z, o))) return;                                                       // a gym's floor
    const tennis = Math.abs(c.hl - TENNIS[0]) < 0.5 && Math.abs(c.hw - TENNIS[1]) < 0.6;
    if (tennis) [c.hl, c.hw] = TENNIS;
    all.push({ ...c, i, tennis, full: !tennis && c.hl > 10.5 && c.hw > 6.4, near });
  });
  for (const c of all) {
    c.segs = []; c.trees = [];
    for (const [, w, f] of world.roads) for (let k = 2; k < f.length; k += 2) {
      const s = [f[k - 2] / 10, f[k - 1] / 10, f[k] / 10, f[k + 1] / 10, w / 20];
      if (Math.min(s[0], s[2]) < c.x + 45 && Math.max(s[0], s[2]) > c.x - 45 && Math.min(s[1], s[3]) < c.z + 45 && Math.max(s[1], s[3]) > c.z - 45) c.segs.push(s);
    }
  }
  const T = world.trees;
  for (let k = 0; k < T.length; k += 4) for (const c of all) { const x = T[k] / 10, z = T[k + 1] / 10; if (Math.abs(x - c.x) < 25 && Math.abs(z - c.z) < 25) c.trees.push([x, z]); }
  const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) - s[4]; };
  const clear = (c, x, z) => !c.segs.some(s => segD(x, z, s) < 0.35) && !c.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 0.8) && !c.near.some(o => inRing(x, z, o));
  // how far court c's strip from (u, v0) outward can go: rows of points half a metre apart
  const room = (c, along, sign, want) => {
    let m = 0;
    for (let d = 0.5; d <= want + 0.01; d += 0.5) {
      const n = Math.ceil(2 * (along ? c.hw : c.hl));
      for (let k = 0; k <= n; k++) { const s = (k / n - 0.5) * 2, u = along ? sign * (c.hl + d) : s * c.hl, v = along ? s * c.hw : sign * (c.hw + d); if (!clear(c, c.x + c.ux * u - c.uz * v, c.z + c.uz * u + c.ux * v)) return m; }
      m = d;
    }
    return m;
  };
  const left = new Set(all);
  for (const c of all) {
    if (!left.delete(c)) continue;
    // neighbours side by side, nothing between them
    const row = [c]; c.v = 0;
    for (let grew = true; grew;) {
      grew = false;
      for (const o of left) {
        const dx = o.x - c.x, dz = o.z - c.z, u = dx * c.ux + dz * c.uz, v = dz * c.ux - dx * c.uz;
        if (o.tennis !== c.tennis || o.full !== c.full || Math.abs(o.ux * c.uz - o.uz * c.ux) > 0.06 || Math.abs(u) > 1.5) continue;
        const nb = row.find(r => { const gap = Math.abs(r.v - v) - r.hw - o.hw; return gap > 0 && gap < 8 && room(r, false, Math.sign(v - r.v), Math.floor(gap * 2) / 2) >= gap - 0.6; });
        if (nb) { o.v = v; row.push(o); left.delete(o); grew = true; }
      }
    }
    row.sort((a, b) => a.v - b.v);
    const end = c.tennis ? 6 : c.full ? 1.5 : 1, side = c.tennis ? 3.5 : 1, hl = Math.max(...row.map(r => r.hl));
    const g = { x: c.x, z: c.z, ux: c.ux, uz: c.uz, row, tennis: c.tennis, full: c.full,
      u1: hl + Math.min(...row.map(r => room(r, true, 1, end))), u0: -hl - Math.min(...row.map(r => room(r, true, -1, end))),
      v1: row[row.length - 1].v + c.hw + room(row[row.length - 1], false, 1, side), v0: row[0].v - c.hw - room(row[0], false, -1, side) };
    const at = placeIn(g);
    g.fence = g.tennis && g.u1 - hl >= 2 && -hl - g.u0 >= 2 && g.v1 - row[row.length - 1].v - c.hw >= 1 && row[0].v - c.hw - g.v0 >= 1;
    // the gate faces the nearest path
    const mids = [[g.u1, (g.v0 + g.v1) / 2], [g.u0, (g.v0 + g.v1) / 2], [0, g.v1], [0, g.v0]].map(([u, v]) => { const [x, z] = at(u, v); return Math.min(...c.segs.map(s => segD(x, z, s)), 1e9); });
    g.gate = mids.indexOf(Math.min(...mids));
    groups.push(g);
  }
  const drawn = new Set(all.map(c => c.i));
  // what the map has within a group (service boxes, mini courts) goes with it
  world.areas.forEach((a, i) => { const f = a[1], x = f[0] / 10, z = f[1] / 10; for (const g of groups) if (Math.abs(x - g.x) < 90 && Math.abs(z - g.z) < 90) { let all = true; for (let k = 0; k < f.length && all; k += 2) { const dx = f[k] / 10 - g.x, dz = f[k + 1] / 10 - g.z, u = dx * g.ux + dz * g.uz, v = dz * g.ux - dx * g.uz; all = u > g.u0 && u < g.u1 && v > g.v0 && v < g.v1; } if (all) drawn.add(i); } });
  for (const c of all) c.near = c.segs = c.trees = undefined;   // (only needed to plan)
  return { groups, drawn: [...drawn] };
}
