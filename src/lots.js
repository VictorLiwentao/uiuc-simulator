// Stall rows for the car parks no landmark module dresses. From the air a big lot without its bay lines is a bare black
// field. Rows run along both sides of the aisles the map draws through a lot, then along its own edges where an aisle's
// width of lot lies in front of them (the same reading of the map as autoLots in corridors-goodwin-fourth-parts.js, but
// painted on the ground: no geometry per stall, no cars). The layout is inferred; the map has only outlines and aisles.
import { ring } from './ring.js';

const SW = 2.7, SD = 5.4, MIN = 600;            // a stall's width and depth; the smallest lot worth lines (m2)

// Where the modules stripe the lots themselves: a lot whose middle lies in one of these boxes is left alone. (Fitted round
// the lots that carried a module's lines, with none that did not; widen them when a module takes on more.)
const DRESSED = [
  [-1117, 969, -1088, 2298], [-220, 138, 481, 1097], [-619, -963, -606, 1350], [-1146, 727, -746, 1583],
  [342, -970, 537, -426], [-1683, 1468, -992, 2438], [173, -270, 630, 218], [193, -1059, 237, -259],
  [-1358, -1473, -1142, -1131], [-1631, -1059, -1116, -863], [-723, -23, -338, 183], [-745, -730, -463, -281],
  [-637, 501, 572, 506], [-825, 625, -545, 1001], [-588, -562, -209, -545], [-1609, -1134, -1605, -1130],
  [-370, -156, -221, -147], [-1619, -1390, -1415, -1281], [-667, -428, -229, -351], [-510, -149, -450, 587],
  [-303, -106, -295, 616], [-257, -948, 77, -658], [-685, 240, -656, 313],
];

// distance from (x, z) to the edge of a strip [x0, z0, x1, z1, half width]
const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) - s[4]; };
const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

const by = (x, z, s) => Math.min(s[0], s[2]) < x + 4 && Math.max(s[0], s[2]) > x - 4 && Math.min(s[1], s[3]) < z + 4 && Math.max(s[1], s[3]) > z - 4;   // within 4 m, roughly

// The rows, [x0, z0, x1, z1, depth] along each row's middle.
export function plainLots(world) {
  if (world._lots) return world._lots;
  const lots = [], G = new Map(), CELL = 60, rows = world._lots = [];
  for (const a of world.areas) {
    if (a[0] !== 'parking') continue;
    const r = ring(a[1]); let A = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    if (Math.abs(A) / 2 < MIN || DRESSED.some(b => x0 + x1 > 2 * b[0] && x0 + x1 < 2 * b[2] && z0 + z1 > 2 * b[1] && z0 + z1 < 2 * b[3])) continue;
    const L = { r, holes: (a[2] || []).map(ring), segs: [], blds: [], box: [x0, z0, x1, z1] }; lots.push(L);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 4001 + j; if (!G.has(k)) G.set(k, []); G.get(k).push(L); }
  }
  const at = (x0, z0, x1, z1, put) => {          // the lots a box touches
    const seen = new Set();
    for (let i = Math.floor((x0 - 3) / CELL); i <= Math.floor((x1 + 3) / CELL); i++) for (let j = Math.floor((z0 - 3) / CELL); j <= Math.floor((z1 + 3) / CELL); j++)
      for (const L of G.get(i * 4001 + j) || []) if (!seen.has(L) && x1 > L.box[0] - 3 && x0 < L.box[2] + 3 && z1 > L.box[1] - 3 && z0 < L.box[3] + 3) { seen.add(L); put(L); }
  };
  for (const [cls, w, f] of world.roads) for (let k = 2; k < f.length; k += 2) {
    const s = [f[k - 2] / 10, f[k - 1] / 10, f[k] / 10, f[k + 1] / 10, w / 20, cls];
    at(Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3]), L => L.segs.push(s));
  }
  for (const b of world.b) {
    const f = b[0]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    at(x0, z0, x1, z1, L => { const r = ring(f); L.blds.push(Object.assign(r, { x0, z0, x1, z1 })); });
  }
  for (const L of lots) {
    const laid = [], edges = [L.r, ...L.holes].flatMap(r => r.map((p, i) => { const q = r[(i + 1) % r.length]; return [p[0], p[1], q[0], q[1], 0]; }));
    // what lies near a stall is looked up once, then its points are tested against that alone
    let nearE = edges, nearS = L.segs, nearB = L.blds;
    const around = (x, z) => { nearE = edges.filter(e => by(x, z, e)); nearS = L.segs.filter(s => segD(x, z, s) < 4); nearB = L.blds.filter(b => x > b.x0 - 4 && x < b.x1 + 4 && z > b.z0 - 4 && z < b.z1 + 4); };
    // (laid: the rows so far, [x, z, ux, uz, wx, wz, length] from a corner)
    const taken = (x, z) => laid.some(q => { const dx = x - q[0], dz = z - q[1], u = dx * q[2] + dz * q[3], o = dx * q[4] + dz * q[5]; return u > 0 && u < q[6] && o > 0 && o < SD; });
    const free = (x, z, self) => !taken(x, z) && !nearS.some(s => segD(x, z, s) < (s === self ? -0.05 : 0.25)) && !nearE.some(e => segD(x, z, e) < 0.15)
      && pip(x, z, L.r) && !L.holes.some(h => pip(x, z, h)) && !nearB.some(b => pip(x, z, b));
    // a run of stalls: its aisle side starts at (x, z) and goes along u; the stalls reach out along w
    const run = (x, z, len, ux, uz, wx, wz, self, ok) => {
      let from = -1; const n = Math.floor(len / SW);
      for (let i = 0; i <= n; i++) {
        const t = (i + 0.5) * SW, px = x + ux * t, pz = z + uz * t;
        let good = i < n && ok(px, pz) && pip(px + wx * SD / 2, pz + wz * SD / 2, L.r);
        if (good) around(px + wx * SD / 2, pz + wz * SD / 2);
        for (const u of [-1.3, 1.3]) for (const o of [0.15, 1.8, 3.6, 5.25]) if (good && !free(px + ux * u + wx * o, pz + uz * u + wz * o, self)) good = false;
        if (good) { if (from < 0) from = i; continue; }
        if (from >= 0 && i - from >= 3) {
          const p = (k) => [x + ux * SW * k + wx * SD / 2, z + uz * SW * k + wz * SD / 2], a = p(from), b = p(i);
          rows.push([...a, ...b, SD]);
          laid.push([x + ux * SW * from, z + uz * SW * from, ux, uz, wx, wz, (i - from) * SW]);
        }
        from = -1;
      }
    };
    for (const s of L.segs) {
      const len = Math.hypot(s[2] - s[0], s[3] - s[1]); if (s[5] !== 2 || len < SW * 3) continue;
      const ux = (s[2] - s[0]) / len, uz = (s[3] - s[1]) / len;
      for (const d of [1, -1]) run(s[0] - uz * d * (s[4] + 0.05), s[1] + ux * d * (s[4] + 0.05), len, ux, uz, -uz * d, ux * d, s, () => true);
    }
    for (const e of edges) {
      const len = Math.hypot(e[2] - e[0], e[3] - e[1]); if (len < SW * 3) continue;
      const ux = (e[2] - e[0]) / len, uz = (e[3] - e[1]) / len, mx = (e[0] + e[2]) / 2, mz = (e[1] + e[3]) / 2;
      const d = pip(mx - uz * 0.5, mz + ux * 0.5, L.r) && !L.holes.some(h => pip(mx - uz * 0.5, mz + ux * 0.5, h)) ? 1 : -1, wx = -uz * d, wz = ux * d, off = SD + 0.25;
      run(e[0] + wx * off, e[1] + wz * off, len, ux, uz, -wx, -wz, null, (x, z) => pip(x + wx * 3, z + wz * 3, L.r) && !taken(x + wx * 3, z + wz * 3));
    }
  }
  return rows;
}
