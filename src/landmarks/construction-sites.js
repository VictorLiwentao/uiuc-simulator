// Construction sites (late 2026): every OSM construction area (landuse=construction, the 'sand' class of world.areas)
// of 600 m² or more on and around campus gets a fenced site, plus the three that matter most dressed from photos.
//  - Generic site (Hub Champaign Green Street, Mosaic, Bromley Commons and the unnamed lots): a 2.4 m chain-link
//    fence on posts every 3 m with a dark green privacy screen over the lower 1.8 m, set 1.2 m inside the outline,
//    open wherever a road or footway crosses the line, a double gate on the street side, a plain-text project
//    sign by the gate (no developer or contractor marks), and inside: an office trailer on blocks, a roll-off
//    dumpster, portable toilets and material stacks.
//  - Illini Hall (Wright and John): the steel frame of the new six-storey building rising on a ~8 m grid with
//    concrete decks on the lower four levels, golden sheathing on parts of the lower two floors, a concrete stair and
//    elevator core and a flat-top tower crane (F&S: the crane went up in November 2025, structural steel deliveries
//    through summer 2026; the 2025 renderings show six storeys over a tall ground floor). The covered walkway over
//    the west sidewalk of Wright (F&S, July 2025): posts every ~2.4 m, a plywood roof at 2.7 m, solid painted hoarding
//    on the site side, downlights under the roof after dark, open at the Green and John ends; Jersey barriers along
//    the west kerb. East John Street is closed west of Wright for the whole project (the map's John ends at x -203.4):
//    the block is filled with asphalt, Type III barricades at both ends, and the site fence takes in the north
//    sidewalk ("closed for the whole project"). The site's screen is blue, as in F&S's November 2025 photo.
//  - Altgeld Hall stays open (hero interior): no fence round it, only a small fenced staging yard on the lawn east
//    of the building, clear of every walk and door.
//  - Archives and Special Collections Building (the old Undergraduate Library plaza): only the inner plaza is fenced;
//    the Gregory Drive walk, the edge walks, the Main Library approach, both steam-tunnel stairs and the Espresso
//    Royale pavilion stay open (library news, 25 Nov 2026: completion July 2027, grand opening spring 2028).
// Cost: three draws (one vertex-coloured opaque mesh, one alpha-tested fence/lattice mesh on a 256x512 canvas, one
// unlit mesh for the lamps that is brightened after dark), all merged across the module.
import { U, fogify } from '../env.js';

export const meta = { name: 'Construction sites', osm: [] };

// ---------------------------------------------------------------- the sites (also used by bike-racks.js)
const ringArea = (r) => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
export function findSites(world) {
  const out = [];
  if (!world || !world.areas) return out;
  for (const a of world.areas) {
    if (a[0] !== 'sand') continue;
    const f = a[1], ring = [];
    for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 10, f[i + 1] / 10]);
    if (ring.length < 3) continue;
    const A = Math.abs(ringArea(ring));
    if (A < 600) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x0 < -900 || x1 > 700 || z0 < -1000 || z1 > 800) continue;
    const name = a[3] != null && a[3] >= 0 && world.names ? world.names[a[3]] || '' : '';
    // an outline that already holds a finished building (stale mapping: Bromley Commons, the houses west of
    // Neil Street) is not fenced; the hand-set sites keep their own lines round their buildings
    if (!HAND.has(name) && (world.b || []).some(b => {
      const f = b && b[0]; if (!f || !f.length) return false;
      let cx = 0, cz = 0; for (let i = 0; i < f.length; i += 2) { cx += f[i]; cz += f[i + 1]; }
      cx /= f.length * 5; cz /= f.length * 5;
      return cx > x0 && cx < x1 && cz > z0 && cz < z1 && insideRing(ring, cx, cz);
    })) continue;
    out.push({ name, ring, area: A, bb: [x0, z0, x1, z1] });
  }
  return out;
}
// Hand-set fence lines (x east, z south, metres)
// Illini Hall: east side 1.2 m in from the Wright sidewalk, the north-west corner cut back round the walk that dips
// into the outline, the south side out to the John Street kerb line (taking in the closed north sidewalk)
// (open: the walkway's hoarding along Wright closes the east side)
const ILLINI_FENCE = [[-154.6, -255.9], [-191.0, -255.3], [-194.6, -249.0], [-199.0, -243.6], [-201.8, -241.9], [-201.8, -194.4], [-158.4, -194.4], [-158.4, -203.6], [-154.6, -203.6]];
// the old Undergraduate Library plaza: inside the loop of walks, stepped back where the steam-tunnel stair opens
const UGL_FENCE = [[-13.5, 262.4], [16.9, 262.4], [16.9, 320.4], [-13.5, 320.4], [-13.5, 299.5], [-6.6, 299.5], [-6.6, 280.5], [-13.5, 280.5]];
// Altgeld: the staging yard on the lawn east of the building (12 x 8 m)
const ALTGELD_YARD = [[-78.0, -222.0], [-66.0, -222.0], [-66.0, -214.0], [-78.0, -214.0]];
const NAMES = { illini: 'Illini Hall', ugl: 'Archives and Special Collections Facility', altgeld: 'Altgeld Hall' };
const HAND = new Set(Object.values(NAMES));
const fenceRingOf = (kit, s) => s.name === NAMES.illini ? ILLINI_FENCE : s.name === NAMES.ugl ? UGL_FENCE : s.name === NAMES.altgeld ? ALTGELD_YARD : kit.offset(s.ring, -1.2);
// the fenced outlines, for keeping other things (bike racks) out
export function sitePolys(world, offset) {
  const kit = { offset: (r, d) => offsetRing(r, d) };
  return findSites(world).map(s => offsetRing(fenceRingOf(kit, s), offset || 0));
}
function offsetRing(r, d) {
  if (!d) return r.map(p => p.slice());
  const n = r.length, out = [], s = ringArea(r) > 0 ? 1 : -1;
  const nrm = ([x, z]) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  for (let i = 0; i < n; i++) {
    const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
    const n1 = nrm([(c[1] - p[1]) * s, -(c[0] - p[0]) * s]), n2 = nrm([(q[1] - c[1]) * s, -(q[0] - c[0]) * s]);
    const m = nrm([n1[0] + n2[0], n1[1] + n2[1]]); const k = d / Math.max(0.3, m[0] * n2[0] + m[1] * n2[1]);
    out.push([c[0] + m[0] * k, c[1] + m[1] * k]);
  }
  return out;
}
export function insideRing(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

// ---------------------------------------------------------------- 5x7 block capitals for the plain-text signs
const GLY = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], H: ['10001', '10001', '11111', '10001', '10001', '10001', '10001'],
  I: ['111', '010', '010', '010', '010', '010', '111'], J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '11100', '10010', '10001', '10001', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10010', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '01010', '00100', '00100', '01010', '10001', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00010', '00100', '01000', '10000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['010', '110', '010', '010', '010', '010', '111'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '-': ['000', '000', '000', '111', '000', '000', '000'], ' ': ['00', '00', '00', '00', '00', '00', '00'], '.': ['0', '0', '0', '0', '0', '0', '1'],
};
const textWidth = (str, ch) => { const s = ch / 7, gap = s * 1.1; return [...str].reduce((w, k) => w + (GLY[k] || GLY[' '])[0].length * s + gap, -gap); };

export function build(kit) {
  const { THREE } = kit;
  const world = kit.world;
  const C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

  // ---------------------------------------------------------------- triangle buckets
  const OP = { p: [], n: [], c: [] }, AL = { p: [], n: [], u: [] }, EM = { p: [], c: [] };
  const nrm3 = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  // a quad a-b-c-d, counter-clockwise seen from its front
  function quad(a, b, c, d, col) {
    const n = nrm3(a, b, c);
    for (const v of [a, b, c, a, c, d]) { OP.p.push(v[0], v[1], v[2]); OP.n.push(n[0], n[1], n[2]); OP.c.push(col[0], col[1], col[2]); }
  }
  // the same, but turned to face away from point o (for boxes and beams)
  function quadOut(a, b, c, d, col, o) {
    const n = nrm3(a, b, c), m = [(a[0] + c[0]) / 2 - o[0], (a[1] + c[1]) / 2 - o[1], (a[2] + c[2]) / 2 - o[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) quad(d, c, b, a, col); else quad(a, b, c, d, col);
  }
  function aquad(a, b, c, d, uv) {   // alpha-tested quad, uv = [u0, v0, u1, v1] for a..d (a = u0 v0, c = u1 v1)
    const n = nrm3(a, b, c), U4 = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const v = [a, b, c, d][k]; AL.p.push(v[0], v[1], v[2]); AL.n.push(n[0], n[1], n[2]); AL.u.push(U4[k][0], U4[k][1]); }
  }
  function equad(a, b, c, d, col) { for (const v of [a, b, c, a, c, d]) { EM.p.push(v[0], v[1], v[2]); EM.c.push(col[0], col[1], col[2]); } }
  // box centred on (x, z), from y0 up h, w along the yaw direction (cos a, sin a), d across; faces: skip bottom
  function box(x, y0, z, w, h, d, a, col, o = {}) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
    const hw = w / 2, hd = d / 2, y1 = y0 + h, ctr = [x, y0 + h / 2, z];
    const q = (A, B, Cc, D, cc) => quadOut(A, B, Cc, D, cc || col, ctr);
    q(P(-hw, y0, hd), P(hw, y0, hd), P(hw, y1, hd), P(-hw, y1, hd), o.sides);
    q(P(hw, y0, -hd), P(-hw, y0, -hd), P(-hw, y1, -hd), P(hw, y1, -hd), o.sides);
    q(P(hw, y0, hd), P(hw, y0, -hd), P(hw, y1, -hd), P(hw, y1, hd), o.ends);
    q(P(-hw, y0, -hd), P(-hw, y0, hd), P(-hw, y1, hd), P(-hw, y1, -hd), o.ends);
    if (!o.noTop) q(P(-hw, y1, hd), P(hw, y1, hd), P(hw, y1, -hd), P(-hw, y1, -hd), o.top);
    if (o.bottom) q(P(-hw, y0, -hd), P(hw, y0, -hd), P(hw, y0, hd), P(-hw, y0, hd), o.top);
  }
  // a beam from p to q (3D) with a rectangular section a wide x b deep; caps only if asked
  function beam(p, q, a, b, col, caps = false) {
    const t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...t); if (L < 1e-4) return;
    t[0] /= L; t[1] /= L; t[2] /= L;
    let s = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [t[2], 0, -t[0]]; { const l = Math.hypot(...s); s = s.map(v => v / l); }
    const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    const V = (o, i, j) => [o[0] + s[0] * i * a / 2 + u[0] * j * b / 2, o[1] + s[1] * i * a / 2 + u[1] * j * b / 2, o[2] + s[2] * i * a / 2 + u[2] * j * b / 2];
    const ctr = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let k = 0; k < 4; k++) { const [i0, j0] = cs[k], [i1, j1] = cs[(k + 1) % 4]; quadOut(V(p, i0, j0), V(p, i1, j1), V(q, i1, j1), V(q, i0, j0), col, ctr); }
    if (caps) { quadOut(V(p, 1, 1), V(p, -1, 1), V(p, -1, -1), V(p, 1, -1), col, ctr); quadOut(V(q, 1, 1), V(q, -1, 1), V(q, -1, -1), V(q, 1, -1), col, ctr); }
  }
  // a flat slab on the ground (decal) from a ring of 4 corners, in cells of <= 2.5 m so the terrain lift follows it
  function groundRect(x0, z0, x1, z1, y, col) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / 2.5)), nz = Math.max(1, Math.ceil((z1 - z0) / 2.5));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz;
      quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], col);
    }
  }
  // a facade frame: origin (x, z), outward normal (nx, nz); text reads along d = (nz, -nx)
  const frame = (x, z, nx, nz) => ({ n: [nx, nz], d: [nz, -nx], P: (u, y, w = 0) => [x + nz * u + nx * w, y, z - nx * u + nz * w] });
  // block letters on frame F, centred at u, baseline yb, cap height ch, w proud of the face: each glyph's pixel runs
  // are merged down the rows into rectangles, two triangles apiece
  function text(F, str, u, yb, ch, w, col) {
    const s = ch / 7, gap = s * 1.1;
    let x = u - textWidth(str, ch) / 2;
    for (const k of str) {
      const g = GLY[k] || GLY[' '], act = new Map();
      const emit = (key, r0, r1) => { const [i, e] = key.split(',').map(Number); quad(F.P(x + i * s, yb + (6 - r1) * s, w), F.P(x + (e + 1) * s, yb + (6 - r1) * s, w), F.P(x + (e + 1) * s, yb + (7 - r0) * s, w), F.P(x + i * s, yb + (7 - r0) * s, w), col); };
      for (let r = 0; r <= 7; r++) {
        const runs = new Set(), row = g[r] || '';
        for (let i = 0; i < row.length;) { if (row[i] === '1') { let e = i; while (e + 1 < row.length && row[e + 1] === '1') e++; runs.add(i + ',' + e); i = e + 1; } else i++; }
        for (const [key, r0] of act) if (!runs.has(key)) { emit(key, r0, r - 1); act.delete(key); }
        for (const key of runs) if (!act.has(key)) act.set(key, r);
      }
      x += g[0].length * s + gap;
    }
  }
  function tri(a, b, c, col) { const n = nrm3(a, b, c); for (const v of [a, b, c]) { OP.p.push(v[0], v[1], v[2]); OP.n.push(n[0], n[1], n[2]); OP.c.push(col[0], col[1], col[2]); } }

  // ---------------------------------------------------------------- roads and paths, for the gaps and keep-outs
  const ROADS = [];
  for (const r of world.roads || []) {
    if (r[0] > 6) continue;
    const f = r[2]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { x0 = Math.min(x0, f[k]); x1 = Math.max(x1, f[k]); z0 = Math.min(z0, f[k + 1]); z1 = Math.max(z1, f[k + 1]); }
    if (x1 < -9500 || x0 > 7500 || z1 < -10500 || z0 > 8500) continue;
    ROADS.push({ cls: r[0], hw: r[1] / 20, f, bb: [x0 / 10, z0 / 10, x1 / 10, z1 / 10] });
  }
  const sd = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-9; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
  const crs = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const segSeg = (a, b, c, d) => {
    if (crs(a, b, c) * crs(a, b, d) < 0 && crs(c, d, a) * crs(c, d, b) < 0) return 0;
    return Math.min(sd(a[0], a[1], c[0], c[1], d[0], d[1]), sd(b[0], b[1], c[0], c[1], d[0], d[1]), sd(c[0], c[1], a[0], a[1], b[0], b[1]), sd(d[0], d[1], a[0], a[1], b[0], b[1]));
  };
  // does the segment a-b come within 'pad' of any road / path (cls 0..maxCls)? returns the nearest clearance
  function roadClear(a, b, maxCls = 6) {
    let best = 1e9;
    const x0 = Math.min(a[0], b[0]) - 15, x1 = Math.max(a[0], b[0]) + 15, z0 = Math.min(a[1], b[1]) - 15, z1 = Math.max(a[1], b[1]) + 15;
    for (const R of ROADS) {
      if (R.cls > maxCls || R.bb[2] < x0 || R.bb[0] > x1 || R.bb[3] < z0 || R.bb[1] > z1) continue;
      const f = R.f;
      for (let k = 0; k + 3 < f.length; k += 2) {
        const c = [f[k] / 10, f[k + 1] / 10], d = [f[k + 2] / 10, f[k + 3] / 10];
        best = Math.min(best, segSeg(a, b, c, d) - R.hw);
      }
    }
    return best;
  }
  const nearestStreet = (x, z) => { let best = 1e9; for (const R of ROADS) { if (R.cls > 1 || R.bb[2] < x - 40 || R.bb[0] > x + 40 || R.bb[3] < z - 40 || R.bb[1] > z + 40) continue; const f = R.f; for (let k = 0; k + 3 < f.length; k += 2) best = Math.min(best, sd(x, z, f[k] / 10, f[k + 1] / 10, f[k + 2] / 10, f[k + 3] / 10) - R.hw); } return best; };

  // ---------------------------------------------------------------- palette
  const COL = {
    post: C('#a3a8aa'), postD: C('#7f8487'), white: C('#eceae4'), whiteS: C('#d4d2cc'), navy: C('#13294b'), orange: C('#e84a27'),
    trailer: C('#e6e4dc'), trailerB: C('#5d6f80'), win: C('#26313a'), block: C('#8d8a84'), dump: C('#2f4f7a'), dumpR: C('#7c3d2c'),
    loo: C('#2b62b5'), looTop: C('#e9e9e4'), pallet: C('#8a6a45'), cmu: C('#b5b1a8'), rebar: C('#6a4232'), pipe: C('#3a3d40'),
    steel: C('#8b4a36'), steelD: C('#6f3c2d'), deck: C('#a9a59d'), deckM: C('#8f9396'), core: C('#bdb8ad'), sheath: C('#cfa94c'),
    crane: C('#e3b52c'), craneD: C('#3b3e41'), cwt: C('#a8a49b'), jersey: C('#c9c5bc'), asphalt: C('#41444a'), gravel: C('#8c8780'),
    barO: C('#ff5a12'), barW: C('#f1efe8'), hoard: C('#1d3557'), roofPly: C('#b49a72'), timber: C('#9a7a52'), lamp: C('#fff1d2'), red: C('#ff3020'),
  };

  // ---------------------------------------------------------------- fences
  // style rows on the canvas: 0 green screen, 1 blue screen, 2 gate (open mesh), 3 lattice
  const ROWV = (r) => [1 - (r + 1) / 4 + 0.004, 1 - r / 4 - 0.004];
  const FH = 2.4;
  const sites = [];
  function fence(ring, o = {}) {
    const style = o.style || 0, n = ring.length, panels = [];
    const ccw = ringArea(ring) > 0;
    for (let i = 0; i < (o.open ? n - 1 : n); i++) {
      const A = ring[i], B = ring[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.3) continue;
      const k = Math.max(1, Math.ceil(L / 3 - 0.05)), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
      // outward normal (x east, z south; for a positive-area ring the outside is on the left of travel)
      const nx = ccw ? dz : -dz, nz = ccw ? -dx : dx;
      for (let j = 0; j < k; j++) {
        const a = [A[0] + dx * L * j / k, A[1] + dz * L * j / k], b = [A[0] + dx * L * (j + 1) / k, A[1] + dz * L * (j + 1) / k];
        const clear = o.noGaps ? 9 : roadClear(a, b);
        panels.push({ a, b, e: i, j, k, gap: clear < 0.45, gate: false, n: [nx, nz], d: [dx, dz], len: L / k });
      }
    }
    // gate: two panels near the middle of the side closest to a street
    if (!o.noGate) {
      let best = null;
      for (let i = 0; i < panels.length - 1; i++) {
        const p = panels[i], q = panels[i + 1];
        if (p.gap || q.gap || p.e !== q.e || p.k < 3) continue;
        const mx = p.b[0], mz = p.b[1];
        let s = o.gateAt ? Math.hypot(mx - o.gateAt[0], mz - o.gateAt[1]) : nearestStreet(mx + p.n[0] * 3, mz + p.n[1] * 3) * 3 + Math.abs(p.j + 1 - p.k / 2);
        if (!best || s < best.s) best = { s, i };
      }
      if (best) panels[best.i].gate = panels[best.i + 1].gate = true;
    }
    // draw: posts at every panel end, the panel itself, collision per straight run
    const seen = new Set();
    const post = (p, big) => { const key = Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10); if (seen.has(key) && !big) return; seen.add(key); box(p[0], 0, p[1], big ? 0.1 : 0.065, FH + 0.05, big ? 0.1 : 0.065, 0, COL.post, { noTop: false }); };
    let run = null;
    const flush = () => { if (!run) return; const [a, b] = [run.a, run.b], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.2) kit.collideBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.2, Math.atan2(b[1] - a[1], b[0] - a[0]), FH); run = null; };
    for (const p of panels) {
      if (p.gap) { flush(); continue; }
      post(p.a, p.gate); post(p.b, p.gate);
      const [v0, v1] = ROWV(p.gate ? 2 : style);
      // the gate swings on its own frame a hair inside the line so its posts read as heavier
      const lift = p.gate ? 0.04 : 0.05;
      aquad([p.a[0], lift, p.a[1]], [p.b[0], lift, p.b[1]], [p.b[0], FH, p.b[1]], [p.a[0], FH, p.a[1]], [0.002, v0, 0.998, v1]);
      if (!run || run.e !== p.e) { flush(); run = { a: p.a, b: p.b, e: p.e }; } else run.b = p.b;
    }
    flush();
    return panels;
  }
  // a plain-text project board hung on the outside of the fence (or a wall): white with navy letters, orange rule
  function board(F, u, lines, o = {}) {
    const w = o.w || 3.0, ch = o.ch || 0.2, y0 = o.y0 ?? 0.95, lh = ch * 1.75;
    const h = 0.34 + lines.reduce((s, l) => s + (l.big ? lh * 1.35 : lh), 0) + 0.1, w0 = o.w0 ?? 0.03;
    quad(F.P(u - w / 2, y0, w0), F.P(u + w / 2, y0, w0), F.P(u + w / 2, y0 + h, w0), F.P(u - w / 2, y0 + h, w0), COL.white);
    quad(F.P(u + w / 2, y0, w0 - 0.01), F.P(u - w / 2, y0, w0 - 0.01), F.P(u - w / 2, y0 + h, w0 - 0.01), F.P(u + w / 2, y0 + h, w0 - 0.01), COL.whiteS);
    quad(F.P(u - w / 2, y0 + h - 0.09, w0 + 0.006), F.P(u + w / 2, y0 + h - 0.09, w0 + 0.006), F.P(u + w / 2, y0 + h - 0.02, w0 + 0.006), F.P(u - w / 2, y0 + h - 0.02, w0 + 0.006), COL.orange);
    let y = y0 + h - 0.2;
    for (const l of lines) {
      const c = l.big ? ch * 1.35 : ch; y -= c * 1.75 * (l.big ? 1 : 1);
      text(F, l.t, u, y + c * 0.35, c * Math.min(1, (w - 0.3) / Math.max(0.01, textWidth(l.t, c))), w0 + 0.008, l.col || COL.navy);
    }
  }

  // ---------------------------------------------------------------- site furniture
  // keep-outs inside a site (rects [x0, z0, x1, z1]) and the placed items
  function placer(ring, keep = []) {
    const inner = offsetRing(ring, -0.9), placed = [];
    const ok = (x, z, w, d, a, pad = 0.6) => {
      const c = Math.cos(a), s = Math.sin(a);
      for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]]) {
        const px = x + u * c - v * s, pz = z + u * s + v * c;
        if (!insideRing(inner, px, pz)) return false;
        for (const k of keep) if (px > k[0] && px < k[2] && pz > k[1] && pz < k[3]) return false;
      }
      const r = Math.hypot(w, d) / 2;
      for (const q of placed) if (Math.hypot(q[0] - x, q[1] - z) < r + q[2] + pad) return false;
      // paths and roads crossing a site stay clear
      const P0 = [x - c * w / 2, z - s * w / 2], P1 = [x + c * w / 2, z + s * w / 2];
      if (roadClear(P0, P1) < d / 2 + 1.0) return false;
      placed.push([x, z, r]); return true;
    };
    return ok;
  }
  function trailer(x, z, a, len = 10) {
    const W = 3.0, H = 2.6, y0 = 0.55, c = Math.cos(a), s = Math.sin(a);
    box(x, y0, z, len, H, W, a, COL.trailer, { top: COL.whiteS });
    box(x, y0 + 0.05, z, len + 0.02, 0.28, W + 0.02, a, COL.trailerB, { noTop: true });
    for (const u of [-len / 2 + 0.8, -len / 4, len / 4, len / 2 - 0.8]) box(x + u * c, 0, z + u * s, 0.4, y0, W - 0.3, a, COL.block);
    // windows and a door on both long sides
    for (const sg of [-1, 1]) {
      const F = frame(x - s * sg * (W / 2 + 0.01), z + c * sg * (W / 2 + 0.01), -s * sg, c * sg);
      for (const u of [-len * 0.32, -len * 0.08, len * 0.3]) quad(F.P(u - 0.55, y0 + 1.15), F.P(u + 0.55, y0 + 1.15), F.P(u + 0.55, y0 + 2.05), F.P(u - 0.55, y0 + 2.05), COL.win);
      quad(F.P(len * 0.1 - 0.45, y0 + 0.08), F.P(len * 0.1 + 0.45, y0 + 0.08), F.P(len * 0.1 + 0.45, y0 + 2.15), F.P(len * 0.1 - 0.45, y0 + 2.15), COL.trailerB);
      if (sg > 0) { const p = F.P(len * 0.1, 0, 0.6); box(p[0], 0, p[2], 1.3, y0 - 0.02, 1.0, a, COL.timber); }
    }
    kit.collideBox(x, z, len, W + 0.4, a, y0 + H);
  }
  function dumpster(x, z, a) {
    box(x, 0.1, z, 6.4, 1.6, 2.4, a, COL.dumpR, { top: COL.dumpR });
    box(x, 0, z, 6.0, 0.12, 2.0, a, COL.pipe);
    const c = Math.cos(a), s = Math.sin(a);
    for (const u of [-2, 0, 2]) box(x + u * c, 0.1, z + u * s, 0.12, 1.62, 2.46, a, COL.steelD, { noTop: false });
    // debris heaped inside
    box(x - 0.8 * c, 1.0, z - 0.8 * s, 3.4, 0.85, 1.9, a + 0.05, C('#7d756a'));
    kit.collideBox(x, z, 6.5, 2.5, a, 1.8);
  }
  function loo(x, z, a) {
    box(x, 0, z, 1.12, 2.25, 1.15, a, COL.loo, { top: COL.looTop });
    box(x, 2.25, z, 1.2, 0.08, 1.22, a, COL.looTop);
    kit.collideCircle(x, z, 0.75, 2.3);
  }
  function stack(x, z, a, kind) {
    if (kind === 0) {   // concrete block on pallets
      for (const u of [-0.7, 0.7]) { const p = [x + u * Math.cos(a), z + u * Math.sin(a)]; box(p[0], 0, p[1], 1.2, 0.14, 1.1, a, COL.pallet); box(p[0], 0.14, p[1], 1.1, 0.8, 1.0, a, COL.cmu); }
      kit.collideBox(x, z, 2.7, 1.3, a, 1.0);
    } else if (kind === 1) {   // steel beams on dunnage
      for (const u of [-2.4, 2.4]) box(x + u * Math.cos(a), 0, z + u * Math.sin(a), 0.2, 0.18, 1.6, a, COL.timber);
      for (let k = 0; k < 4; k++) box(x, 0.18 + (k > 2 ? 0.35 : 0), z + 0, 7.5, 0.32, 0.28, a, k % 2 ? COL.steel : COL.steelD);
      kit.collideBox(x, z, 7.6, 1.7, a, 0.9);
    } else {   // rebar bundles
      for (const u of [-1.8, 0, 1.8]) box(x + u * Math.cos(a), 0, z + u * Math.sin(a), 0.2, 0.16, 1.4, a, COL.timber);
      box(x, 0.16, z, 6.0, 0.3, 1.1, a, COL.rebar);
      kit.collideBox(x, z, 6.2, 1.5, a, 0.6);
    }
  }
  // fill a site: trailer and dumpster near the gate, toilets, stacks further in
  function dress(ring, panels, gateI, keep = [], o = {}) {
    if (gateI == null) return;
    const g = panels[gateI], gx = g.b[0], gz = g.b[1], ix = -g.n[0], iz = -g.n[1], dx = g.d[0], dz = g.d[1];
    const a = Math.atan2(dz, dx), ok = placer(ring, keep);
    const at = (along, inn) => [gx + dx * along + ix * inn, gz + dz * along + iz * inn];
    const tryPut = (fn, w, d, list, ang = a) => { for (const [al, inn] of list) { const [x, z] = at(al, inn); if (ok(x, z, w, d, ang)) { fn(x, z, ang); return true; } } return false; };
    if (!o.noTrailer) tryPut((x, z, an) => trailer(x, z, an), 10.4, 3.4, [[11, 3.2], [-11, 3.2], [13, 3.6], [-13, 3.6], [9, 6], [-9, 6], [16, 3.5], [-16, 3.5]]);
    tryPut(dumpster, 6.6, 2.6, [[-9, 3.0], [9, 3.0], [-12, 3.2], [12, 3.2], [-8, 9], [8, 9], [-15, 4]]);
    tryPut(loo, 1.3, 1.3, [[5.5, 1.5], [-5.5, 1.5], [6.8, 1.5], [-6.8, 1.5]]);
    tryPut(loo, 1.3, 1.3, [[6.9, 1.5], [-6.9, 1.5], [8.1, 1.5], [-8.1, 1.5]]);
    const deep = o.deep || 12;
    tryPut((x, z, an) => stack(x, z, an, 0), 2.8, 1.4, [[-4, deep], [4, deep], [-6, deep - 3], [6, deep - 3], [0, deep + 4]]);
    tryPut((x, z, an) => stack(x, z, an, 2), 6.3, 1.6, [[7, deep + 2], [-7, deep + 2], [10, deep], [-10, deep], [0, deep + 7]]);
    if (o.steel) tryPut((x, z, an) => stack(x, z, an, 1), 7.7, 1.8, [[-8, deep + 5], [8, deep + 5], [0, deep + 9], [-12, deep + 1]]);
  }

  // ---------------------------------------------------------------- a flat-top tower crane
  function crane(x, z, H, jibA, jibL, cjL) {
    const m = 1.8, h2 = m / 2;
    // mast: four chords and lattice faces every 2 m
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(x + sx * h2, 0, z + sz * h2, 0.16, H, 0.16, 0, COL.crane, { noTop: true });
    box(x, 0, z, 3.2, 0.6, 3.2, 0, COL.core);   // footing
    const [v0, v1] = ROWV(3), seg = Math.round(H / 2), sh = H / seg;
    for (let i = 0; i < seg; i++) {
      const y0 = i * sh, y1 = y0 + sh;
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
        aquad([x + ax * h2, y0, z + az * h2], [x + bx * h2, y0, z + bz * h2], [x + bx * h2, y1, z + bz * h2], [x + ax * h2, y1, z + az * h2], [0.002, v0, 0.498, v1]);
    }
    // slewing unit and cab
    const c = Math.cos(jibA), s = Math.sin(jibA);
    box(x, H, z, 2.6, 1.4, 2.6, jibA, COL.crane);
    box(x + c * 0.4 - s * 1.9, H + 0.2, z + s * 0.4 + c * 1.9, 2.0, 2.1, 1.5, jibA, COL.whiteS);
    // jib: two bottom chords and a top chord, lattice sides
    const yb = H + 1.4, yt = yb + 1.8, w = 0.8, tipL = jibL;
    const J = (u, v, y) => [x + c * u - s * v, y, z + s * u + c * v];
    beam(J(1, -w, yb), J(tipL, -w, yb), 0.14, 0.14, COL.crane); beam(J(1, w, yb), J(tipL, w, yb), 0.14, 0.14, COL.crane);
    beam(J(1, 0, yt), J(tipL - 1.5, 0, yb + 0.3), 0.14, 0.14, COL.crane);
    const js = Math.round((tipL - 1) / 2.4);
    for (let i = 0; i < js; i++) {
      const u0 = 1 + (tipL - 1) * i / js, u1 = 1 + (tipL - 1) * (i + 1) / js, t0 = yt + (yb + 0.3 - yt) * Math.max(0, (u0 - 1) / (tipL - 2.5)), t1 = yt + (yb + 0.3 - yt) * Math.min(1, (u1 - 1) / (tipL - 2.5));
      for (const sg of [-1, 1]) aquad(J(u0, sg * w, yb), J(u1, sg * w, yb), J(u1, 0, t1), J(u0, 0, t0), [0.502, v0, 0.998, v1]);
    }
    // counter-jib with its walkway and ballast
    beam(J(-1, -0.7, yb), J(-cjL, -0.7, yb), 0.16, 0.2, COL.crane); beam(J(-1, 0.7, yb), J(-cjL, 0.7, yb), 0.16, 0.2, COL.crane);
    box(x - c * cjL * 0.5, yb + 0.1, z - s * cjL * 0.5, cjL - 1.5, 0.08, 1.8, jibA, COL.craneD);
    for (let k = 0; k < 4; k++) { const u = cjL - 0.7 - k * 0.75; box(x - c * u, yb - 2.2, z - s * u, 0.65, 2.6, 2.2, jibA, COL.cwt); }
    // trolley, hoist ropes and hook block
    const tu = tipL * 0.55, hy = H * 0.55;
    const T = J(tu, 0, yb);
    box(T[0], yb - 0.5, T[2], 1.6, 0.5, 1.9, jibA, COL.craneD);
    for (const v of [-0.25, 0.25]) beam(J(tu, v, yb - 0.5), J(tu, v, hy + 0.8), 0.03, 0.03, COL.craneD);
    box(T[0], hy, T[2], 0.6, 0.9, 0.45, jibA, COL.barO);
    // aviation lights on the mast head and the jib tip
    for (const p of [[x, H + 1.45, z], J(tipL - 0.3, 0, yb + 0.15)]) { const r = 0.18; equad([p[0] - r, p[1], p[2]], [p[0] + r, p[1], p[2]], [p[0] + r, p[1] + 2 * r, p[2]], [p[0] - r, p[1] + 2 * r, p[2]], COL.red); equad([p[0], p[1], p[2] - r], [p[0], p[1], p[2] + r], [p[0], p[1] + 2 * r, p[2] + r], [p[0], p[1] + 2 * r, p[2] - r], COL.red); }
    kit.collideBox(x, z, 2.4, 2.4, 0, H);
  }

  // ---------------------------------------------------------------- the Illini Hall frame
  function illiniFrame() {
    const XS = [-192, -184.25, -176.5, -168.75, -161], ZS = [-249, -240.8, -232.6, -224.4, -216.2, -208];
    const LV = [0, 5.2, 9.4, 13.6, 17.8, 22.0, 26.2];
    const DECK = 4;   // levels 1..4 have concrete decks; the top two tiers are bare steel
    // how far the steel has gone up at each column line: the north-east bays stop a tier short
    const topAt = (i, j) => (i >= 3 && j <= 1) ? 5 : 6;
    for (let i = 0; i < XS.length; i++) for (let j = 0; j < ZS.length; j++) {
      const tl = topAt(i, j), x = XS[i], z = ZS[j];
      box(x, 0, z, 0.36, LV[tl] + 0.3, 0.36, 0, COL.steel, { noTop: true });
      box(x, 0, z, 0.8, 0.25, 0.8, 0, COL.core);   // base plate on its pier
      kit.collideBox(x, z, 0.5, 0.5, 0, LV[tl]);
    }
    const bm = (p, q, l) => beam(p, q, 0.24, l > DECK ? 0.46 : 0.55, l % 2 ? COL.steel : COL.steelD);
    for (let l = 1; l < LV.length; l++) {
      const y = LV[l] - 0.3;
      const ok = (i, j) => topAt(i, j) >= l;
      for (let j = 0; j < ZS.length; j++) for (let i = 0; i + 1 < XS.length; i++) {
        if (l <= DECK && j > 0 && j < ZS.length - 1) continue;   // under a deck only the edge beams show
        if (ok(i, j) && ok(i + 1, j)) bm([XS[i], y, ZS[j]], [XS[i + 1], y, ZS[j]], l);
      }
      for (let i = 0; i < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
        if (l <= DECK && i > 0 && i < XS.length - 1) continue;
        if (ok(i, j) && ok(i, j + 1)) bm([XS[i], y, ZS[j]], [XS[i], y, ZS[j + 1]], l);
      }
      if (l <= DECK) {
        // the deck, its edge and a cable guard rail round it
        const x0 = XS[0] - 0.25, x1 = XS[4] + 0.25, z0 = ZS[0] - 0.25, z1 = ZS[5] + 0.25;
        box((x0 + x1) / 2, LV[l] - 0.05, (z0 + z1) / 2, x1 - x0, 0.28, z1 - z0, 0, l === DECK ? COL.deckM : COL.deck, { bottom: true });
        const yr = LV[l] + 1.05;
        for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) beam([a[0], yr, a[1]], [b[0], yr, b[1]], 0.05, 0.05, COL.barO);
      }
    }
    // a few infill joists on the open tiers
    for (let l = 5; l < LV.length; l++) for (let i = 0; i + 1 < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
      if (topAt(i, j) < l || topAt(i + 1, j + 1) < l || (i + j + l) % 3 === 0) continue;
      const xm = (XS[i] + XS[i + 1]) / 2; beam([xm, LV[l] - 0.35, ZS[j]], [xm, LV[l] - 0.35, ZS[j + 1]], 0.14, 0.32, COL.steelD);
    }
    // golden sheathing on parts of the two lowest floors, set on the column line
    const sheath = (a, b, y0, y1, nx, nz) => {
      const o = 0.22, A = [a[0] + nx * o, a[1] + nz * o], B = [b[0] + nx * o, b[1] + nz * o];
      quadOut([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], COL.sheath, [A[0] - nx, (y0 + y1) / 2, A[1] - nz]);
      quadOut([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], C('#bfa065'), [A[0] + nx, (y0 + y1) / 2, A[1] + nz]);
    };
    const pat = (k) => ((k * 7 + 3) % 5) < 3;
    for (let fl = 1; fl <= 2; fl++) {
      const y0 = LV[fl] + 0.05, y1 = LV[fl + 1] - 0.35;
      for (let i = 0; i + 1 < XS.length; i++) {
        if (pat(i + fl)) sheath([XS[i], ZS[0]], [XS[i + 1], ZS[0]], y0, y1, 0, -1);
        if (pat(i + fl + 2)) sheath([XS[i], ZS[5]], [XS[i + 1], ZS[5]], y0, y1, 0, 1);
      }
      for (let j = 0; j + 1 < ZS.length; j++) {
        if (pat(j + fl + 1)) sheath([XS[4], ZS[j]], [XS[4], ZS[j + 1]], y0, y1, 1, 0);
        if (pat(j + fl + 4)) sheath([XS[0], ZS[j]], [XS[0], ZS[j + 1]], y0, y1, -1, 0);
      }
    }
    // the stair / elevator core, a little proud of the top steel
    box(-180.4, 0, -228.5, 6.2, 28.6, 7.4, 0, COL.core);
    box(-180.4, 28.6, -228.5, 6.4, 0.25, 7.6, 0, C('#a7a296'));
    kit.collideBox(-180.4, -228.5, 6.2, 7.4, 0, 28);
  }

  // ---------------------------------------------------------------- Wright Street: covered walkway and barriers
  function wrightWalk() {
    const xw = -154.45, xe = -152.0, zN = -257.6, zS = -203.8, nb = 22, bl = (zS - zN) / nb, yR = 2.7;
    // hoarding: navy plywood on both faces, an orange rule and a dark kick strip on the walk side
    const Fw = frame(xw, zN, -1, 0), Fe = frame(xw + 0.03, zS, 1, 0), Ff = frame(xe + 0.2, zS, 1, 0), L = zS - zN;
    const fq = (F, u0, u1, y0, y1, col, w = 0) => quad(F.P(u0, y0, w), F.P(u1, y0, w), F.P(u1, y1, w), F.P(u0, y1, w), col);
    for (let k = 0; k < nb; k++) {
      const u0 = k * bl, u1 = u0 + bl;
      fq(Fw, u0, u1, 0.02, yR + 0.25, COL.hoard);
      fq(Fe, u0, u1, 0.02, yR, COL.hoard);
      fq(Fe, u0, u1, 2.18, 2.26, COL.orange, 0.005);
      fq(Fe, u0, u1, 0.02, 0.2, C('#0f1f38'), 0.005);
    }
    kit.collideBox(xw + 0.02, (zN + zS) / 2, 0.25, L, 0, 3.0);
    // posts and roof
    for (let k = 0; k <= nb; k++) {
      const z = zN + k * bl;
      box(xe, 0, z, 0.1, yR, 0.1, 0, COL.whiteS, { noTop: true });
      box(xw + 0.12, 0, z, 0.09, yR, 0.09, 0, COL.whiteS, { noTop: true });
      beam([xw - 0.05, yR - 0.08, z], [xe + 0.12, yR - 0.08, z], 0.08, 0.16, COL.whiteS);
      kit.collideCircle(xe, z, 0.1, yR);
    }
    for (let k = 0; k < nb; k++) {
      const z0 = zN + k * bl, z1 = z0 + bl;
      quad([xw - 0.1, yR + 0.02, z1], [xe + 0.2, yR + 0.02, z1], [xe + 0.2, yR + 0.02, z0], [xw - 0.1, yR + 0.02, z0], COL.roofPly);   // top
      quad([xw - 0.1, yR, z0], [xe + 0.2, yR, z0], [xe + 0.2, yR, z1], [xw - 0.1, yR, z1], C('#e4e1d8'));                          // soffit (painted)
      fq(Ff, L - (k + 1) * bl, L - k * bl, yR - 0.22, yR + 0.25, COL.hoard);                                                      // fascia
      fq(Ff, L - (k + 1) * bl, L - k * bl, yR + 0.06, yR + 0.14, COL.orange, 0.005);
      beam([xe, yR - 0.14, z0], [xe, yR - 0.14, z1], 0.1, 0.14, COL.whiteS);
      // downlights: a lens under the soffit in every bay
      const zm = (z0 + z1) / 2, xm = (xw + xe) / 2, y = yR - 0.012;
      equad([xm - 0.22, y, zm - 0.22], [xm + 0.22, y, zm - 0.22], [xm + 0.22, y, zm + 0.22], [xm - 0.22, y, zm + 0.22], COL.lamp);
    }
    // project board on the hoarding, facing the walk
    board(frame(xw + 0.03, -232.0, 1, 0), 0, [{ t: 'ILLINI HALL', big: true }, { t: 'OPENING FALL 2027' }], { w: 3.2, ch: 0.2, y0: 0.75, w0: 0.012 });
    board(frame(xw + 0.03, -216.0, 1, 0), 0, [{ t: 'COVERED WALKWAY' }, { t: 'GREEN ST TO JOHN ST' }], { w: 2.6, ch: 0.15, y0: 1.0, w0: 0.012 });
    // Jersey barriers along the west kerb (the right-turn lane is closed), in 3 m units
    const kerbX = (z) => z > -226 ? -147.25 : -146.0;
    const prof = [[-0.3, 0], [0.3, 0], [0.24, 0.08], [0.1, 0.32], [0.075, 0.81], [-0.075, 0.81], [-0.1, 0.32], [-0.24, 0.08]];
    for (let z = -261.5; z + 3 <= -205.2; z += 3.04) {
      const xa = kerbX(z), xb = kerbX(z + 3), za = z, zb = z + 2.98;
      const sh = ((z * 7.3) % 1 + 1) % 1 * 0.06, col = [COL.jersey[0] - sh, COL.jersey[1] - sh, COL.jersey[2] - sh];
      for (let k = 0; k < prof.length; k++) {
        const p = prof[k], q = prof[(k + 1) % prof.length];
        if (p[1] === 0 && q[1] === 0) continue;
        quadOut([xa + p[0], p[1], za], [xb + p[0], p[1], zb], [xb + q[0], q[1], zb], [xa + q[0], q[1], za], col, [(xa + xb) / 2, 0.35, (za + zb) / 2]);
      }
      for (const [x, zz, sg] of [[xa, za, -1], [xb, zb, 1]]) {
        const pts = prof.map(([u, y]) => [x + u, y, zz]);
        for (let k = 1; k + 1 < pts.length; k++) { const a = pts[0], b = pts[k], c = pts[k + 1]; const n = nrm3(a, b, c); if (n[2] * sg < 0) tri(a, c, b, col); else tri(a, b, c, col); }
      }
      kit.collideBox((xa + xb) / 2, (za + zb) / 2, 0.6, 3.0, Math.atan2(zb - za, xb - xa) - Math.PI / 2, 0.85);
    }
  }
  // Type III barricade: two legs, three striped boards, facing along (nx, nz)
  function barricade(x, z, nx, nz, w = 3.6, sign = null) {
    const F = frame(x, z, nx, nz);
    for (const u of [-w / 2 + 0.2, w / 2 - 0.2]) { const p = F.P(u, 0); box(p[0], 0, p[2], 0.1, 1.55, 0.1, Math.atan2(F.d[1], F.d[0]), COL.barW); box(p[0], 0, p[2], 0.14, 0.08, 0.9, Math.atan2(F.d[1], F.d[0]), COL.pipe); }
    for (const y of [0.35, 0.8, 1.25]) {
      const ns = 8, sw = w / ns;
      for (let k = 0; k < ns; k++) {
        const u0 = -w / 2 + k * sw, u1 = u0 + sw, col = k % 2 ? COL.barO : COL.barW;
        for (const sg of [1, -1]) {
          const G = sg > 0 ? F : frame(x, z, -nx, -nz), a0 = sg > 0 ? u0 : -u1, a1 = sg > 0 ? u1 : -u0;
          // diagonal stripes: shear each block by its height
          quad(G.P(a0, y, 0.07), G.P(a1, y, 0.07), G.P(a1 + 0.12, y + 0.22, 0.07), G.P(a0 + 0.12, y + 0.22, 0.07), sg > 0 ? col : (k % 2 ? COL.barO : COL.barW));
        }
      }
      const p = F.P(0, y); beam([p[0] - F.d[0] * w / 2, y + 0.11, p[2] - F.d[1] * w / 2], [p[0] + F.d[0] * w / 2, y + 0.11, p[2] + F.d[1] * w / 2], 0.12, 0.22, COL.barW);
    }
    if (sign) {
      quad(F.P(-0.75, 1.55, 0.1), F.P(0.75, 1.55, 0.1), F.P(0.75, 2.1, 0.1), F.P(-0.75, 2.1, 0.1), COL.white);
      const B = frame(x, z, -nx, -nz); quad(B.P(-0.75, 1.55, -0.09), B.P(0.75, 1.55, -0.09), B.P(0.75, 2.1, -0.09), B.P(-0.75, 2.1, -0.09), COL.whiteS);
      text(F, sign, 0, 1.68, 0.2, 0.112, C('#111111'));
    }
    kit.collideBox(x, z, w, 0.4, Math.atan2(F.d[1], F.d[0]), 1.5);
  }
  function johnBlock() {
    const x0 = -203.4, x1 = -157.5, zc = -189.7, hw = 3.5;
    groundRect(x0, zc - hw, x1, zc + hw, 0.035, COL.asphalt);
    // a worn kerb edge on the north side (the site fence stands behind it)
    groundRect(x0 + 0.5, zc - hw - 0.35, x1 - 0.5, zc - hw, 0.045, C('#9a968d'));
    barricade(-202.6, zc, -1, 0, 6.2, 'ROAD CLOSED');
    barricade(-158.4, zc, 1, 0, 6.2, 'ROAD CLOSED');
    barricade(-196.4, zc + hw + 0.4, 0, 1, 4.6);   // across the alley mouth
    // delivery staging: steel beams laid down on the closed block
    stack(-185, zc + 1.2, 0, 1);
  }

  // ---------------------------------------------------------------- build every site
  const found = findSites(world);
  for (const s of found) {
    try {
      if (s.name === NAMES.altgeld) {
        const ring = ALTGELD_YARD;
        groundRect(-78.6, -222.6, -65.4, -213.4, 0.03, COL.gravel);
        const panels = fence(ring, { style: 0, noGaps: true, gateAt: [-66, -219.3] });
        // dumpster along the north fence, a short trailer along the south (door and steps facing in), a toilet
        dumpster(-72.6, -220.6, 0);
        trailer(-73.4, -216.3, Math.PI, 7.6);
        loo(-67.4, -220.9, 0);
        board(frame(-66.0, -215.33, 1, 0), 0, [{ t: 'ALTGELD HALL' }, { t: 'CONSTRUCTION STAGING' }], { w: 2.3, ch: 0.13, y0: 1.0 });
        sites.push({ name: s.name, panels: panels.length });
        continue;
      }
      const ring = fenceRingOf(kit, s);
      if (s.name === NAMES.illini) {
        const panels = fence(ring, { style: 1, open: true, gateAt: [-172, -194.4] });
        const g = panels.findIndex(p => p.gate);
        if (g >= 0) { const p = panels[g]; board(frame(p.a[0] - p.d[0] * 4.4, p.a[1] - p.d[1] * 4.4, p.n[0], p.n[1]), 0, [{ t: 'ILLINI HALL', big: true }, { t: 'HARD HAT AREA' }], { w: 3.0, ch: 0.19 }); }
        illiniFrame();
        crane(-197.2, -221.0, 46, Math.atan2(-15, 33), 44, 13);
        wrightWalk();
        johnBlock();
        dress(ring, panels, g >= 0 ? g : null, [[-193, -250, -160, -207], [-199, -223, -195, -219]], { deep: 7, steel: true, noTrailer: false });
        sites.push({ name: s.name, panels: panels.length });
        continue;
      }
      const isUgl = s.name === NAMES.ugl;
      const panels = fence(ring, { style: 0, gateAt: isUgl ? [2, 320.4] : null });
      const g = panels.findIndex(p => p.gate);
      if (g >= 0 && s.name) {
        const p = panels[g];
        const title = isUgl ? ['ARCHIVES AND SPECIAL', 'COLLECTIONS BUILDING'] : s.name.toUpperCase().split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && (l + ' ' + w).length <= 16) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, []);
        const lines = title.map(t => ({ t, big: title.length === 1 })).concat([{ t: isUgl ? 'OPENING SPRING 2028' : 'CONSTRUCTION SITE' }]);
        const F = frame(p.a[0] - p.d[0] * 4.2, p.a[1] - p.d[1] * 4.2, p.n[0], p.n[1]);
        board(F, 0, lines, { w: 3.0, ch: 0.17 });
      }
      dress(ring, panels, g >= 0 ? g : null, [], { deep: isUgl ? 9 : 12 });
      // the bigger private sites have their first concrete core up
      if (/Hub|Mosaic/.test(s.name)) {
        let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
        if (insideRing(ring, cx, cz) && roadClear([cx - 4, cz], [cx + 4, cz]) > 5) { box(cx, 0, cz, 7, 14, 9, 0, COL.core); kit.collideBox(cx, cz, 7, 9, 0, 14); }
      }
      sites.push({ name: s.name || '(unnamed)', panels: panels.length });
    } catch (e) { console.error('construction site failed', s.name, e); }
  }

  // ---------------------------------------------------------------- meshes
  const object = new THREE.Group();
  if (OP.p.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(OP.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(OP.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(OP.c, 3));
    const m = new THREE.Mesh(g, kit.material({ color: '#ffffff', kind: 2, rough: 0.82, vertexColors: true }));
    m.castShadow = true; m.receiveShadow = true; m.name = 'construction'; object.add(m);
  }
  if (AL.p.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(AL.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(AL.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(AL.u, 2));
    const tex = new THREE.CanvasTexture(fenceCanvas());
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = fogify(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0.05 }));
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.name = 'construction-fence'; object.add(m);
  }
  let emat = null;
  if (EM.p.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(EM.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(EM.c, 3));
    emat = fogify(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide }));
    const m = new THREE.Mesh(g, emat); m.castShadow = false; m.receiveShadow = false; m.name = 'construction-lamps'; object.add(m);
  }
  object.userData.sites = sites;
  object.userData.tris = (OP.p.length + AL.p.length + EM.p.length) / 9;
  // update() below shares this scope with quad() and friends, which would keep these buckets alive for good (~3 MB)
  for (const B of [OP, AL, EM]) for (const k in B) B[k].length = 0;
  // lenses: dim by day, lit after dark (no real lights)
  let lastK = -1;
  const update = () => {
    if (!emat) return;
    const k = Math.round((0.45 + 0.75 * U.uNight.value) * 50) / 50;
    if (k !== lastK) { lastK = k; emat.color.setScalar(k); }
  };
  update();
  return { object, update };
}

// ---------------------------------------------------------------- the fence canvas (256 x 512, four rows)
function fenceCanvas() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 256, 512);
  const wire = (y0, y1, col) => {
    g.save(); g.beginPath(); g.rect(0, y0, 256, y1 - y0); g.clip();
    g.strokeStyle = col; g.lineWidth = 1.6;
    for (let x = -140; x < 300; x += 9) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (y1 - y0), y1); g.stroke(); g.beginPath(); g.moveTo(x, y1); g.lineTo(x + (y1 - y0), y0); g.stroke(); }
    g.restore();
  };
  const rail = (y, h, col) => { g.fillStyle = col; g.fillRect(0, y, 256, h); };
  // rows 0 and 1: screen over the lower 75%, chain link above, top rail
  [['#203b2c', '#2a4a37'], ['#1f56a8', '#2a63b8']].forEach(([a, b], r) => {
    const y0 = r * 128;
    wire(y0, y0 + 34, '#b9bec1');
    rail(y0 + 1, 4, '#a4a9ab');
    g.fillStyle = a; g.fillRect(0, y0 + 32, 256, 96);
    // weave and a lighter hem with grommets
    g.globalAlpha = 0.18; g.fillStyle = b; for (let x = 0; x < 256; x += 4) g.fillRect(x, y0 + 32, 2, 96); g.globalAlpha = 1;
    g.fillStyle = b; g.fillRect(0, y0 + 32, 256, 5); g.fillRect(0, y0 + 123, 256, 5);
    g.fillStyle = '#d9dcdc'; for (let x = 10; x < 256; x += 42) g.fillRect(x, y0 + 33, 3, 3);
    // a slight sag of the fabric between ties
    g.globalAlpha = 0.12; g.fillStyle = '#000'; for (let x = 0; x < 256; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y0 + 40, 64, 80); } g.globalAlpha = 1;
  });
  // row 2: gate, chain link in a tube frame with a mid rail and a diagonal brace
  {
    const y0 = 256;
    wire(y0, y0 + 128, '#b5babd');
    g.fillStyle = '#9ea3a6'; g.fillRect(0, y0 + 1, 256, 6); g.fillRect(0, y0 + 121, 256, 6); g.fillRect(0, y0, 6, 128); g.fillRect(250, y0, 6, 128); g.fillRect(124, y0, 8, 128); g.fillRect(0, y0 + 62, 256, 4);
    g.strokeStyle = '#9ea3a6'; g.lineWidth = 4; g.beginPath(); g.moveTo(6, y0 + 122); g.lineTo(124, y0 + 6); g.moveTo(132, y0 + 6); g.lineTo(250, y0 + 122); g.stroke();
    g.fillStyle = '#d63b20'; g.fillRect(117, y0 + 70, 22, 16);   // the chained padlock's tag
  }
  // row 3: crane lattice: left half a mast face (chords both sides, X bracing), right half a jib side (zigzag)
  {
    const y0 = 384, col = '#e3b52c';
    g.strokeStyle = col; g.fillStyle = col;
    g.fillRect(0, y0, 10, 128); g.fillRect(118, y0, 10, 128); g.fillRect(0, y0, 128, 6); g.fillRect(0, y0 + 122, 128, 6);
    g.lineWidth = 6; g.beginPath(); g.moveTo(6, y0 + 4); g.lineTo(122, y0 + 124); g.moveTo(122, y0 + 4); g.lineTo(6, y0 + 124); g.stroke();
    g.fillRect(128, y0 + 118, 128, 10); g.fillRect(128, y0, 128, 8);
    g.lineWidth = 6; g.beginPath(); g.moveTo(130, y0 + 122); g.lineTo(192, y0 + 4); g.lineTo(254, y0 + 122); g.stroke();
  }
  return cv;
}
