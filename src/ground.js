// Ground: a painted land-cover canvas under everything, crisp polygon meshes for paved and water areas,
// and ribbon meshes for every road and path.
import { pieces, LAST } from './pieces.js';
import { Nums, indexOf } from './nums.js';
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_WEATHER } from './materials.js';
import { ring } from './data.js';
import { plainLots } from './lots.js';
import { creekChannel, creekMask, creekCuts, creekCutMask } from './creek.js';
import { lieFlat, underAll } from './terrain.js';
import { RIBBON, ROAD_LIFT, GROUND } from './layers.js';
import { GLSL_TEX, texUniforms } from './textures.js';
import { GLSL_BLK, GLSL_BLK_ROAD, blkUniforms } from './block-tex.js';
import { roadJoins, streetIndex, subLine, cutWalks, strips, triangles, trimKerbs, runStrips, roadLine, onto, hull, Cells, box, area } from './paving.js';

// Lane paint from the baked OSM lane code (see lanePieces and tools/build_world.py): double yellow or a centre turn lane
// between the directions, dashed white between lanes of one direction (solid for the last 15 m before a stop bar),
// bike lanes with their line and a stencilled bike and arrow, parking edge lines, stop bars. Lines are box-filtered so
// they stay crisp up close and fade to an even tint far away instead of shimmering.
const GLSL_LANES = `
  float lcov(float d, float hw) { float fw = max(fwidth(d), 1e-4), h = 0.5 * fw; return (clamp(d + hw, -h, h) - clamp(d - hw, -h, h)) / fw; }
  float dashCov(float a, float period, float on) {
    float fw = max(fwidth(a), 1e-4);
    float sharp = step(fract(a / period), on / period);
    return mix(sharp, on / period, smoothstep(period * 0.15, period * 0.6, fw));
  }
  float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  // a stencilled bike symbol and arrow, in lane-local metres (u along travel, v across), 0..1 coverage
  float bikeGlyph(vec2 q) {
    float d = 1e3;
    d = min(d, abs(length(q - vec2(-0.55, 0.0)) - 0.34));
    d = min(d, abs(length(q - vec2(0.55, 0.0)) - 0.34));
    d = min(d, segD(q, vec2(-0.55, 0.0), vec2(0.0, 0.0)));
    d = min(d, segD(q, vec2(0.0, 0.0), vec2(0.4, 0.42)));
    d = min(d, segD(q, vec2(-0.55, 0.0), vec2(-0.2, 0.42)));
    d = min(d, segD(q, vec2(-0.2, 0.42), vec2(0.4, 0.42)));
    d = min(d, segD(q, vec2(0.4, 0.42), vec2(0.55, 0.0)));
    d = min(d, segD(q, vec2(0.4, 0.42), vec2(0.35, 0.62)));
    d = min(d, segD(q, vec2(-0.2, 0.42), vec2(-0.3, 0.55)));
    d = min(d, length(q - vec2(-0.05, 0.98)) - 0.13);
    d = min(d, segD(q, vec2(-0.05, 0.85), vec2(-0.15, 0.55)));
    float fw = max(fwidth(q.x), 1e-4);
    return 1.0 - smoothstep(0.045 - fw, 0.045 + fw, d);
  }
  float arrowGlyph(vec2 q) {   // straight-ahead arrow, pointing +u
    float d = segD(q, vec2(-1.1, 0.0), vec2(0.6, 0.0)) - 0.07;
    float head = max(0.55 - q.x, (abs(q.y) - 0.36 * (1.15 - q.x) / 0.6) * 0.86);
    d = min(d, head);
    float fw = max(fwidth(q.x), 1e-4);
    return 1.0 - smoothstep(-fw, fw, d);
  }
  vec3 paintLanes(vec3 c, float along, float across, float w, vec3 ln, vec2 wp) {
    int code = int(ln.x + 0.5); float L = ln.y; int fl = int(ln.z + 0.5);
    int ow = code & 3, lf = (code >> 2) & 7, lb = (code >> 5) & 7;
    bool ctr = ((code >> 8) & 1) == 1, bR = ((code >> 9) & 1) == 1, bL = ((code >> 10) & 1) == 1;
    bool pR = ((code >> 11) & 1) == 1, pL = ((code >> 12) & 1) == 1;
    bool sS = (fl & 1) != 0, sE = (fl & 2) != 0;
    float dr = across * w * 0.5 + w * 0.5;   // metres from the right kerb (of travel along the points)
    float al = along;
    if (ow == 2) { dr = w - dr; al = L - along; bool t = sS; sS = sE; sE = t; }
    if (ow != 0) lb = 0;
    float n = float(max(1, lf + lb));
    float wp_R = pR ? 2.4 : 0.0, wp_L = pL ? 2.4 : 0.0, wb_R = bR ? 1.6 : 0.0, wb_L = bL ? 1.6 : 0.0, wc = ctr ? 3.3 : 0.0;
    float lw = (w - wp_R - wp_L - wb_R - wb_L - wc) / n;
    if (lw < 2.8) { wp_R = 0.0; wp_L = 0.0; lw = (w - wb_R - wb_L - wc) / n; }
    if (lw < 2.6) { wb_R = 0.0; wb_L = 0.0; lw = (w - wc) / n; }
    float x1 = wp_R + wb_R;                    // right edge of the forward lanes
    float xc = x1 + float(lf) * lw;            // centre (start of the turn lane)
    float xb = xc + wc;                        // left edge of the backward lanes (their right, travelling back)
    float xe = w - wp_L - wb_L;
    vec3 Y = vec3(0.66, 0.46, 0.07), Wt = vec3(0.74, 0.74, 0.72);
    float wear = 0.82 + 0.18 * nz(wp * 3.1);
    float paintY = 0.0, paintW = 0.0;
    float toEnd = L - al, toStart = al;
    // centre
    if (ow == 0) {
      if (ctr) {
        paintY += lcov(dr - (xc + 0.12), 0.055) + lcov(dr - (xc + 0.38), 0.055) * dashCov(al, 4.0, 1.5);
        paintY += lcov(dr - (xb - 0.12), 0.055) + lcov(dr - (xb - 0.38), 0.055) * dashCov(al + 2.0, 4.0, 1.5);
      } else {
        paintY += lcov(dr - (xc - 0.13), 0.055) + lcov(dr - (xc + 0.13), 0.055);
      }
    }
    // lane lines: dashed, solid for the last 15 m before a stop bar
    for (int i = 1; i < 7; i++) {
      if (i < lf) { float solid = sE && toEnd < 15.0 ? 1.0 : dashCov(al, 12.0, 3.0); paintW += lcov(dr - (x1 + float(i) * lw), 0.06) * solid; }
      if (i < lb) { float solid = sS && toStart < 15.0 ? 1.0 : dashCov(-al, 12.0, 3.0); paintW += lcov(dr - (xb + float(i) * lw), 0.06) * solid; }
    }
    // bike lanes and parking lines
    if (wb_R > 0.0) paintW += lcov(dr - x1, 0.08);
    if (wb_L > 0.0) paintW += lcov(dr - xe, 0.08);
    if (wp_R > 0.0) paintW += lcov(dr - wp_R, 0.05) * 0.8;
    if (wp_L > 0.0) paintW += lcov(dr - (w - wp_L), 0.05) * 0.8;
    // stencils in the bike lanes, every 55 m (and soon after each intersection)
    if (wb_R > 0.0 && dr > wp_R && dr < x1) {
      float u = mod(al - 9.0, 55.0) - 2.0; vec2 q = vec2(u, (dr - wp_R - wb_R * 0.5));
      if (u > -1.5 && u < 6.0 && al > 6.0 && toEnd > 8.0) paintW += max(bikeGlyph(vec2(q.x, -q.y) * 1.25), arrowGlyph(vec2(q.x - 3.6, q.y) * 1.3));
    }
    if (wb_L > 0.0 && dr > xe && dr < w - wp_L) {
      float u = mod(toEnd - 9.0, 55.0) - 2.0; vec2 q = vec2(u, (w - wp_L - wb_L * 0.5) - dr);
      if (u > -1.5 && u < 6.0 && toStart > 8.0 && toEnd > 6.0) paintW += max(bikeGlyph(vec2(q.x, -q.y) * 1.25), arrowGlyph(vec2(q.x - 3.6, q.y) * 1.3));
    }
    // stop bars across the approach lanes
    float bar = 0.0;
    if (sE) bar += lcov(toEnd - 0.75, 0.3) * step(wp_R, dr) * step(dr, ow == 0 ? xc : xe);
    if (sS && ow == 0) bar += lcov(toStart - 0.75, 0.3) * step(xb, dr) * step(dr, w - wp_L);
    paintW += bar;
    c = mix(c, Y * wear, clamp(paintY, 0.0, 1.0) * 0.92);
    c = mix(c, Wt * wear, clamp(paintW, 0.0, 1.0) * 0.9);
    return c;
  }
`;

const AREA_COL = {
  urban: '#9d988c', rail: '#7d7468', farm: '#5e4e34', grass: '#789a45', wood: '#5a7834', sand: '#b8a27a',
  parking: '#55565a', plaza: '#bdb5a5', playground: '#a88f6a', pitch: '#6ea544', court: '#3f6e5a', track: '#9a4b38',
  stadium: '#6a9a3f', water: '#2f4c52',
};
const LAWN = '#7b9d47';
const SITE_COL = '#6e6255';   // packed brown-grey dirt of a construction site

// Kerbside parking the bake laid along streets that have none: a painted bike lane against the kerb (the road's lane
// code, bits 9/10, with no parking tag on that side, bits 11/12), and Campustown's Armory Avenue and White Street,
// whose bike lanes OSM leaves untagged on most blocks. Those curb runs become plain kerbs at the road edge (park 0)
// and their parking meters go. Runs once per world, before anything reads world.street.curbs (the ground's verges,
// the grass mask, bike racks, StreetLife).
const NO_PARK_NAMES = new Set(['East Armory Avenue', 'East White Street']);
const CT_WEST = -980;   // Campustown's west edge, First Street (m)
// x (m) at distance s along a road's points (decimetres)
function xAlong(f, s) {
  let cum = 0;
  for (let k = 0; k + 3 < f.length; k += 2) {
    const l = Math.hypot(f[k + 2] - f[k], f[k + 3] - f[k + 1]) / 10;
    if (cum + l >= s) return (f[k] + (f[k + 2] - f[k]) * (l > 0 ? (s - cum) / l : 0)) / 10;
    cum += l;
  }
  return f[f.length - 2] / 10;
}
// share of a road's length east of First Street
function eastShare(f) {
  let all = 0, east = 0;
  for (let k = 0; k + 3 < f.length; k += 2) {
    const ax = f[k] / 10, bx = f[k + 2] / 10, l = Math.hypot(f[k + 2] - f[k], f[k + 3] - f[k + 1]) / 10;
    all += l;
    if (ax > CT_WEST && bx > CT_WEST) east += l;
    else if (ax > CT_WEST || bx > CT_WEST) east += l * (Math.max(ax, bx) - CT_WEST) / (Math.abs(bx - ax) || 1);
  }
  return all > 0 ? east / all : 0;
}
// Lincoln Avenue's divided blocks: each one-way carriageway was baked 12 m wide, so the two overlapped across the
// median and their kerb cars stood on its grass. A carriageway that runs end to end against a twin (the same two end
// points, the other way) is narrowed to its lanes (3.3 m each plus a metre of gutter) and loses its kerbside parking.
function fixTwinCarriageways(world) {
  const R = world.roads, S = world.street, ends = new Map(), key = (x, z) => Math.round(x / 20) + ',' + Math.round(z / 20);
  const lin = [];
  R.forEach((r, i) => {
    if (r[0] !== 0 || !r[4] || !(r[4] & 3) || !/Lincoln Avenue$/.test(world.names[r[3]] || '')) return;
    const f = r[2], n = f.length; lin.push(i); ends.set(key(f[0], f[1]) + '>' + key(f[n - 2], f[n - 1]), i);
  });
  const narrow = new Set();
  for (const i of lin) {
    const f = R[i][2], n = f.length, j = ends.get(key(f[n - 2], f[n - 1]) + '>' + key(f[0], f[1]));
    if (j === undefined || j === i) continue;
    const r = R[i], lanes = Math.max(1, (r[4] >> 2) & 7), w = Math.round((lanes * 3.3 + 1) * 10);
    if (r[1] > w) { r[1] = w; r[4] &= ~(3 << 11); narrow.add(i); }
  }
  if (S && S.curbs) for (let i = 0; i < S.curbs.length; i += 5) if (narrow.has(S.curbs[i])) S.curbs[i + 4] = 0;
}

export function fixKerbParking(world) {
  const S = world.street; if (!S || !S.curbs || S._parkFixed) return; S._parkFixed = true;
  fixTwinCarriageways(world);
  const dropped = [];
  for (let i = 0; i < S.curbs.length; i += 5) {
    if (!S.curbs[i + 4]) continue;
    const r = world.roads[S.curbs[i]], code = r[4] || 0, side = S.curbs[i + 1];
    // side +1 is the true right of the point order ((-dz, dx) for a heading (dx, dz)); the bits follow travel, so on a
    // one-way street running against the points they swap
    let right = side === 1; if ((code & 3) === 2) right = !right;
    const bike = (code >> (right ? 9 : 10)) & 1, park = (code >> (right ? 11 : 12)) & 1;
    // Campustown is the strip between First Street (x -980) and Wright Street (x -142); Armory runs on past the Armory.
    // Judged per curb run: one OSM way of Armory starts west of First and runs 450 m on into Campustown.
    const named = NO_PARK_NAMES.has(world.names[r[3]]) && xAlong(r[2], (S.curbs[i + 2] + S.curbs[i + 3]) / 20) > CT_WEST;
    if ((bike && !park) || named) { S.curbs[i + 4] = 0; dropped.push(i); }
  }
  // and those two get the bike lanes OSM leaves off (painted from the lane code; marked two-way blocks only; a way
  // mostly in Campustown is painted end to end)
  for (const r of world.roads) {
    if (NO_PARK_NAMES.has(world.names[r[3]]) && r[4] && (r[4] & 3) === 0 && eastShare(r[2]) >= 0.5) r[4] |= 1536;
  }
  dropMeters(world, dropped.map(i => S.curbs.slice(i, i + 4)));
  dropMeters(world, trimKerbs(world));
  // two hydrants a step apart (one mapped twice) are one hydrant
  const H = S.hydrants || [], keep = [];
  const by = new Map(), cell = (v) => Math.floor(v / 120);   // (those kept, by 12 m cell)
  for (let i = 0; i < H.length; i += 3) {
    const cx = cell(H[i]), cz = cell(H[i + 1]); let near = false;
    for (let u = cx - 1; u <= cx + 1 && !near; u++) for (let v = cz - 1; v <= cz + 1 && !near; v++) near = (by.get(u * 65536 + v) || []).some(j => Math.hypot(keep[j] - H[i], keep[j + 1] - H[i + 1]) < 120);
    if (near) continue;
    const k = cx * 65536 + cz, a = by.get(k); if (a) a.push(keep.length); else by.set(k, [keep.length]);
    keep.push(H[i], H[i + 1], H[i + 2]);
  }
  S.hydrants = keep;
}
// Meters stood 2.85 m out from the road edge along the parking lanes: drop the ones by a stretch that lost its lane
// ([road, side, from, to] in decimetres).
function dropMeters(world, dropped) {
  const S = world.street; if (!dropped.length || !S.meters) return;
  const runs = dropped.map(([ri, side, s0, s1]) => {
    const r = world.roads[ri], p = ring(r[2]);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    return { p, hw: r[1] / 20, side, s0: s0 / 10, s1: s1 / 10, bb: [x0 - 8, z0 - 8, x1 + 8, z1 + 8] };
  });
  const near = new Cells(runs.map(({ bb: [x0, z0, x1, z1] }) => [x0, z0, x1, z0, x1, z1, x0, z1]), 32);
  const byRun = (x, z) => near.at(x, z).some(i => {
    const R = runs[i]; if (x < R.bb[0] || x > R.bb[2] || z < R.bb[1] || z > R.bb[3]) return false;
    let cum = 0;
    for (let k = 0; k + 1 < R.p.length; k++) {
      const [ax, az] = R.p[k], [bx, bz] = R.p[k + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1e-6;
      const t = ((x - ax) * dx + (z - az) * dz) / (l * l), s = cum + t * l; cum += l;
      if (t < -0.02 || t > 1.02 || s < R.s0 - 1 || s > R.s1 + 1) continue;
      const off = ((x - ax) * -dz + (z - az) * dx) / l * R.side;
      if (off > R.hw + 1.5 && off < R.hw + 4) return true;
    }
    return false;
  });
  const M = S.meters, keep = [];
  for (let i = 0; i < M.length; i += 3) if (!byRun(M[i] / 10, M[i + 1] / 10)) keep.push(M[i], M[i + 1], M[i + 2]);
  S.meters = keep;
}

// Walks the map draws through a building, reshaped: [first point, last point (to find the way), new points, width (dm)],
// then extra pieces [points, width], unnamed footways in the bake's own shape ([4, 22, flat dm, -1, 0, 0]) appended to
// the END of world.roads once per world (curb runs and traffic lines are index-aligned with the roads, so no existing
// index moves). Runs before anything else reads the roads (traffic, grass, spawns, StreetLife).
//  - Gregory Drive's south sidewalk past Irwin Doctoral Study Hall (the 1905 Surveying Building): the map's line runs
//    along the building's north face, so a 1.8 m walk went half into the hall. The hall really does stand at the
//    street: a renovation photo of its north gable end (Shive-Hattery project page) shows the stone base behind a
//    narrow concrete strip at the kerb, and the way in is on the east lawn. The walk now ends at the hall's corners and
//    a 0.5 m strip runs between the kerb (357.9-358.1) and the wall (358.6); in front of the set-back one-storey west
//    wing (wall at 360.4) it widens again.
//  - Materials Research Laboratory: the path to the west front ended at the terrace's hedge; it goes to the steps.
//  - Psychology Building: the path from Daniel Street ran into the garden wall; it goes through the gap by the doors.
const RESHAPED_WALKS = [
  [[317.3, -477.7], [323.0, -477.6], [[317.6, -464.7], [320.3, -464.6]], 22],
  [[-225.2, -59.4], [-225.0, -36.7], [[-225.2, -59.4], [-225.2, -46.5], [-230.7, -42.5], [-230.8, -37.0]], 22],
  [[-134.7, 359.0], [-208.9, 359.6], [[-134.7, 359.0], [-178.3, 359.9], [-182.6, 359.3], [-184.0, 358.4]], 18],
];
const RESHAPED_EXTRA = [
  [[[-184.0, 358.4], [-197.3, 358.38]], 5],
  [[[-197.3, 358.38], [-198.6, 359.3], [-205.1, 359.35], [-208.9, 359.6]], 18],
  [[[61.0, -839.5], [57.0, -838.6], [52.6, -838.5]], 22],   // past the end of the drive to the Coordinated Science Laboratory's door
];
export function addMissingWalks(world) {
  if (world._walksAdded) return; world._walksAdded = true;
  const dm = (pts) => pts.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
  let found = 0;
  for (const [a, b, pts, w] of RESHAPED_WALKS) {
    const A = dm([a, b]);
    for (const r of world.roads) {
      const f = r[2], n = f.length; if (r[0] !== 4 || n < 4) continue;
      if (f[0] === A[0] && f[1] === A[1] && f[n - 2] === A[2] && f[n - 1] === A[3]) { r[2] = dm(pts); r[1] = w; found++; break; }
    }
  }
  if (found === RESHAPED_WALKS.length) for (const [pts, w] of RESHAPED_EXTRA) world.roads.push([4, w, dm(pts), -1, 0, 0]);
}

// Construction sites: the bake files landuse=construction as 'sand' (beach sand). Sand courts and bunkers are
// 230-340 m2; sites are over 1400. A sand area of 600 m2 or more is drawn as a packed-dirt site, except the one named
// for Altgeld Hall: its renovation is indoors, and the lawn around the hall stays lawn. 'site', 'lawn' or null.
export function sandKind(world, a) {
  if (a[0] !== 'sand') return null;
  if (world.names && world.names[a[3]] === 'Altgeld Hall') return 'lawn';
  const area = (f) => { let s = 0; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) s += f[j] * f[i + 1] - f[i] * f[j + 1]; return Math.abs(s) / 200; };
  let m = area(a[1]); for (const h of a[2] || []) m -= area(h);
  return m >= 600 ? 'site' : null;
}

// Street surfaces. Most of the map's streets are asphalt; these are not:
//  - brick: OSM ways tagged surface=paving_stones / sett / brick (December 2026): West Urbana's restored brick streets
//    (Nevada, Indiana, Michigan, Orchard, High, Busey, Stoughton, Clark; the APA's 2007 profile of the neighbourhood
//    notes "some streets and sidewalks feature restored brick") and Champaign's on the West Side and north of
//    Campustown. Each entry is a street name and the boxes of its brick ways; a world road takes the surface when its
//    name matches and its points lie inside one of the boxes (the bake keeps one road per OSM way, simplified 0.4 m).
//  - concrete: the drives of the concrete surface lots below.
// The surface rides on the ribbon's class attribute (class + 16 x surface), so it costs no attribute and no draw call.
const BRICK_STREETS = [
  ['Clark Street', [834.1, -900.8, 963.7, -898.7]],
  ['East Clark Street', [-792.9, -886.9, -705.7, -886.8], [-696, -887.5, -557.3, -886.7], [-522, -888.3, -428, -887.7], [-407.9, -888.9, -298.8, -888.4], [-258.9, -889.3, -163.4, -889.1]],
  ['East Healey Street', [-968.4, -452.6, -861.5, -451.3], [-687.1, -456.1, -542.6, -454.7]],
  ['East Park Street', [-966.2, -1103, -854.8, -1102.4], [-701.1, -1105, -573.6, -1104.2], [-545.7, -1106.6, -288.8, -1105.2], [-265.4, -1107.2, -147.6, -1106.7]],
  ['North Busey Avenue', [803.4, -760.2, 830.1, -612.7], [803.5, -593.4, 804.4, -558]],
  ['North Elm Street', [-1954.9, -1528.6, -1952.1, -1219.1], [-1952.9, -1189.2, -1951.9, -1003.6]],
  ['South Busey Avenue', [804.6, -539.4, 804.8, -505.9]],
  ['South Elm Boulevard', [-1963.3, -145.4, -1929.5, 164], [-1954, -61.6, -1950.5, 164], [-1947, -182, -1946.5, -145.4]],
  ['South Elm Street', [-1951.7, -971.8, -1951.2, -896.6], [-1950.8, -864.9, -1947.2, -320.1], [-1947.2, -296.7, -1947, -182]],
  ['South Lynn Street', [-2092, -987, -2090.4, -594.4], [-2090.8, -572.1, -2088, -320], [-2088.6, -241.6, -2087.9, -194.2]],
  ['South New Street', [-2302.5, -489.1, -2286, -469.1]],
  ['South Orchard Street', [1085.6, 208.7, 1089.4, 500.3], [1089.4, 500.3, 1090.9, 608.1]],
  ['South Prairie Street', [-1811.3, -869.9, -1810, -591.6], [-1811.2, -987.8, -1810.2, -896.3], [-1810.3, -573.3, -1807.7, -320.5], [-1807.5, -298.8, -1805.2, 151.3], [-1805, 176.6, -1804.1, 219.2]],
  ['West Clark Street', [270.4, -898.8, 834.1, -893.1]],
  ['West Healey Street', [-1508.3, -475.6, -1418.4, -475.2]],
  ['West High Street', [806.1, -270.8, 958.5, -268.1], [958.5, -271.8, 1012.7, -270.8], [1012.7, -281, 1555.7, -271.8]],
  ['West Hill Street', [-3016.2, -1314.6, -2626.6, -1309.9], [-2601, -1309.9, -2093.6, -1309.8], [-2093.6, -1310.9, -1808, -1309.9]],
  ['West Indiana Avenue', [683.8, 500.3, 1089.4, 505.2], [1089.4, 499.9, 1190.4, 500.3], [1190.4, 497.8, 1391.5, 499.9], [1391.5, 496.4, 1483.7, 497.8]],
  ['West Michigan Avenue', [685.2, 596.4, 1486.1, 605.1]],
  ['West Nevada Street', [673.7, 81.3, 1565.6, 98.3]],
  ['West Park Avenue', [-2092.1, -1098.1, -1952.9, -1097.4]],
  ['West Stoughton Street', [802.1, -666.8, 822.2, -663.2]],
  ['West Union Street', [-2304.3, -679.8, -1949.9, -678.3]],
  ['West White Street', [-3001.4, -781, -2621.7, -775.8], [-2596.7, -775.6, -2304.8, -774.7], [-2304.8, -776, -1670.3, -773.9]],
  ['West William Street', [-1959.6, 59.1, -1930, 59.3]],
];
// Surface lots that are pale concrete, not asphalt (Esri satellite view): Lot E19 east of Krannert Art Museum, which
// from the air read as a bare dark square beside the museum. Their area draws as scored concrete, their aisles as
// concrete ribbons, and their stall rows (LOT_ROWS) are painted.
const CONCRETE_LOTS = new Set(['E19']);
// Park paths the map tags as concrete cycleways (drawn as campus asphalt paths otherwise): Scott Park's (surface=concrete
// on every one, and pale concrete from the air)
const CONCRETE_PATHS = [[-836, -583, -703, -457]];
const CONCRETE_DRIVES = [[-323, 593, -276, 651]];   // boxes: a service drive wholly inside one is concrete (E19's aisles)
// Painted stall rows: [x0, z0, x1, z1, depth]: a row's centre line and its stall depth (one row of stalls, 2.7 m wide;
// a double row is two). Fitted to the map's own aisles and lot edge; the layout follows the satellite view.
const LOT_ROWS = [
  [-310.4, 598.1, -280.7, 598.1, 5.5],                                     // E19 north row (11 stalls), nose to the trees
  [-307.7, 612.05, -286.1, 612.05, 5.5], [-307.7, 617.55, -286.1, 617.55, 5.5],   // the island's double row (2 x 8)
  [-310.4, 631.4, -280.7, 631.4, 5.3],                                     // south row (11), under the trees
];
const BRICK_BY_NAME = new Map(BRICK_STREETS.map(([n, ...boxes]) => [n, boxes]));
// a road's surface: 0 asphalt, 1 brick, 2 concrete (world.roads fields: class, name index, flat decimetre points)
export function roadSurface(world, cls, nmi, flat) {
  if (cls > 2 || flat.length < 4) return 0;
  if (cls <= 1 && (nmi < 0 || !world.names || !BRICK_BY_NAME.has(world.names[nmi]))) return 0;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < flat.length; i += 2) { const x = flat[i] / 10, z = flat[i + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const inside = (b, pad) => x0 >= b[0] - pad && x1 <= b[2] + pad && z0 >= b[1] - pad && z1 <= b[3] + pad;
  if (cls === 2) return CONCRETE_DRIVES.some(b => inside(b, 0)) ? 2 : 0;
  const nm = nmi >= 0 && world.names ? world.names[nmi] : null; if (!nm) return 0;
  const boxes = BRICK_BY_NAME.get(nm);
  return boxes && boxes.some(b => inside(b, 1.5)) ? 1 : 0;
}

export function buildGround(world, scene, quality, terrain = null, drawn = new Set()) {
  addMissingWalks(world);
  fixKerbParking(world);
  settleTrees(world);
  const TR = terrain && terrain.on && terrain.k ? terrain : null;
  const [bx0, bz0, bx1, bz1] = world.bounds.map(v => v / 10);
  const W = bx1 - bx0, H = bz1 - bz0;
  const size = quality.groundTex;           // 4096 desktop, 2048 phone
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const sx = size / W, sz = size / H;
  const tx = (x) => (x - bx0) * sx, tz = (z) => (z - bz0) * sz;
  g.fillStyle = LAWN; g.fillRect(0, 0, size, size);
  // macro patches of lawn variation
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = (10 + Math.random() * 60) * size / 4096;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,140,60,0.10)' : 'rgba(60,90,40,0.10)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const pathPoly = (flat) => { g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const x = tx(flat[i] / 10), y = tz(flat[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  for (const a of world.areas) {
    const [cls, oFlat, holes] = a, sk = sandKind(world, a);
    if (sk === 'lawn') continue;
    g.fillStyle = sk === 'site' ? SITE_COL : cls === 'parking' && CONCRETE_LOTS.has(world.names[a[3]]) ? '#a9a497' : AREA_COL[cls] || LAWN;
    pathPoly(oFlat);
    for (const h of holes) { for (let i = 0; i < h.length; i += 2) { const x = tx(h[i] / 10), y = tz(h[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
    g.fill('evenodd');
  }
  // soft shade under tree canopies (reads as ambient occlusion from a distance)
  const T = world.trees;
  g.fillStyle = 'rgba(25,40,15,0.16)';
  for (let i = 0; i < T.length; i += 4) {
    const r = Math.max(1.5, (T[i + 2] / 10) * 0.32) * sx;
    g.beginPath(); g.arc(tx(T[i] / 10), tz(T[i + 1] / 10), r, 0, Math.PI * 2); g.fill();
  }
  // roads painted for far distance (ribbons cover them near)
  g.lineCap = 'round'; g.lineJoin = 'round';
  const RC = ['#4b4b4d', '#4e4e50', '#5a5a5b', '#b9b1a1', '#c4bdae', '#4f4d4c', '#b0a999', '#a3926f', '#5a5a5a'];
  for (const [cls, wdm, flat, nmi] of world.roads) {
    // only streets, painted narrower than the ribbon so the blurry canvas never shows around crisp ribbons
    if (cls > 2) continue;
    const sf = roadSurface(world, cls, nmi, flat);
    g.strokeStyle = sf === 1 ? '#6b4334' : sf === 2 ? '#a9a497' : RC[cls]; g.lineWidth = Math.max(1, (wdm / 10) * sx * 0.7);
    g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const x = tx(flat[i] / 10), y = tz(flat[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  // storefront aprons: paved out to the kerb
  g.fillStyle = '#b4ad9f';
  for (const ap of storefrontAprons(world)) { pathPoly(ap.flat); g.fill(); }
  // building footprints darker (ground at the wall base)
  g.fillStyle = 'rgba(40,36,30,0.55)';
  for (const b of world.b) pathPoly(b[0]), g.fill();

  const tex = new THREE.CanvasTexture(cv);
  // canvas row 0 is the north edge (z0) and the shaders sample v = (z - z0) / H, so no flip (flipY would mirror the map)
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = quality.aniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;

  // Ground mesh: land cover from the canvas inside the bounds, farmland outside.
  const cut = creekMask(world, THREE), cut2 = creekCutMask(world, THREE);
  // (solid: for the pieces nothing is cut from. The graphics cards of Macs and phones skip whatever ends up behind something
  // else, but not under a material that may leave holes: that one is worked out in full)
  const groundMat = (hole = null, solid = false) => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 });
  mat.defines = { ...mat.defines, ...(TR ? { TERRAIN_NORMAL: '' } : {}), ...(solid ? { GROUND_SOLID: '' } : {}) };
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uLand = { value: tex }; texUniforms(shader);
    shader.uniforms.uBounds = { value: new THREE.Vector4(bx0, bz0, W, H) };
    shader.uniforms.uHole = hole || { value: new THREE.Vector4(0, 0, -1, 0) };
    shader.uniforms.uCut = { value: cut ? cut.texture : null }; shader.uniforms.uCutBox = { value: cut ? cut.box : new THREE.Vector4(0, 0, 0, 0) };
    shader.uniforms.uCut2 = { value: cut2 ? cut2.texture : null }; shader.uniforms.uCutBox2 = { value: cut2 ? cut2.box : new THREE.Vector4(0, 0, 0, 0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vGW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform sampler2D uLand; uniform vec4 uBounds; uniform vec4 uHole; varying vec3 vGW;
        uniform sampler2D uCut; uniform vec4 uCutBox; uniform sampler2D uCut2; uniform vec4 uCutBox2;
        ${GLSL_TEX}
        ${GLSL_NOISE}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        #ifndef GROUND_SOLID
        // terrain grids: a finer grid covers this square (z > 0), or (z < -1.5) this mesh is only for outside the map box
        if (uHole.z > 0.0 && all(lessThan(abs(vGW.xz - uHole.xy), vec2(uHole.z)))) discard;
        // Boneyard Creek's sunken channel (the creek landmark fills it)
        vec2 cuv = (vGW.xz - uCutBox.xy) / max(uCutBox.zw, vec2(1e-3));
        if (uCutBox.z > 0.0 && all(greaterThan(cuv, vec2(0.0))) && all(lessThan(cuv, vec2(1.0))) && texture2D(uCut, cuv).r > 0.5) discard;
        // and its walled stretches east of Goodwin (creek.js creekCuts)
        vec2 cuv2 = (vGW.xz - uCutBox2.xy) / max(uCutBox2.zw, vec2(1e-3));
        if (uCutBox2.z > 0.0 && all(greaterThan(cuv2, vec2(0.0))) && all(lessThan(cuv2, vec2(1.0))) && texture2D(uCut2, cuv2).r > 0.5) discard;
        if (uHole.z < -1.5 && all(greaterThan(vGW.xz, uBounds.xy + 30.0)) && all(lessThan(vGW.xz, uBounds.xy + uBounds.zw - 30.0))) discard;
        #endif
        vec2 luv = (vGW.xz - uBounds.xy) / uBounds.zw;
        vec3 land = texture2D(uLand, luv).rgb;
        // paved town blocks (AREA_COL.urban) against lawn: over a metre a texel, that edge was a smear; up close it is cut
        // sharp halfway, and the paving gets the walks' slabs and grain
        const vec3 PAVE = vec3(0.337, 0.314, 0.262), TURF = vec3(0.198, 0.337, 0.063);
        float tG = clamp(dot(land - PAVE, TURF - PAVE) / dot(TURF - PAVE, TURF - PAVE), 0.0, 1.0);
        float camG = length(vGW.xz - cameraPosition.xz), onIt = (1.0 - smoothstep(0.03, 0.06, length(land - mix(PAVE, TURF, tG)))) * (1.0 - smoothstep(60.0, 140.0, camG));
        float aaG = clamp(fwidth(tG), 0.01, 0.4), cutG = smoothstep(0.5 - aaG, 0.5 + aaG, tG), paved = onIt * (1.0 - cutG);
        land = mix(land, mix(PAVE, TURF, cutG), onIt);
        if (paved > 0.01) {
          vec2 jG = abs(fract(vGW.xz / 3.0) - 0.5) * 3.0, fwG = fwidth(vGW.xz) + 1e-4;
          land *= mix(vec3(1.0), mix(vec3(1.0), texDetail(vGW.xz, 4), 0.75 * uTexOn) * (1.0 - 0.4 * max(clamp((0.008 + 0.5 * fwG.x - jG.x) / fwG.x, 0.0, 1.0) * min(1.0, 0.016 / fwG.x), clamp((0.008 + 0.5 * fwG.y - jG.y) / fwG.y, 0.0, 1.0) * min(1.0, 0.016 / fwG.y))), paved);
        }
        // outside the box: Champaign County farmland in late September (soy gold, corn tan, some green)
        float fx = floor(vGW.x / 402.0), fz = floor(vGW.z / 402.0);
        float field = hash12(vec2(fx, fz));
        vec3 farm = field < 0.45 ? vec3(0.42, 0.33, 0.12) : field < 0.8 ? vec3(0.36, 0.30, 0.15) : vec3(0.16, 0.24, 0.08);
        float rows = fract((field < 0.5 ? vGW.x : vGW.z) / 0.76);
        farm *= 0.9 + 0.1 * smoothstep(0.2, 0.5, rows);
        float inside = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0);
        vec3 c = mix(farm, land, inside);
        // three scales of variation
        float g1 = fbm3(vGW.xz * 0.02), g2 = nzs(vGW.xz * 0.6), g3 = nzs(vGW.xz * 5.0);
        float green = smoothstep(0.02, 0.12, c.g - max(c.r, c.b));
        c *= 0.86 + 0.22 * g1;
        c *= mix(1.0, 0.88 + 0.24 * g2, green);
        c *= mix(0.95 + 0.1 * g3, 0.86 + 0.28 * g3, green);
        // real turf is a deeper, cooler green than the painted map: pull lawns off lime
        c *= mix(vec3(1.0), vec3(0.86, 0.94, 0.9), green);
        // golden-hour lawn: slight warmth in the tips
        c = mix(c, c * vec3(1.08, 1.02, 0.86), green * 0.5 * g3);
        float gR = 0.96;
        // photo lawn up close: mown grass with patches of thinner turf and soil, fading out with distance
        vec3 gN = vec3(0.0);
        float camD = length(vGW.xz - cameraPosition.xz);
        float near = uTexOn * green * (1.0 - smoothstep(60.0, 160.0, camD));
        if (near > 0.001) {
          float patchy = smoothstep(0.55, 0.8, fbm3(vGW.xz * 0.08 + 31.0));
          vec3 gd = mix(texDetail(vGW.xz, 6), texDetail(vGW.xz * 0.8, 7), patchy * 0.7);
          c *= mix(vec3(1.0), gd, near);
          vec4 nr = texNR(vGW.xz, 6);
          gN = vec3(nr.x, 0.0, -nr.y) * near * 0.6;
        }
        c = weatherSurface(c, gR, vGW.xz, 1.0, 1.0);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * gN);');
  });
  return mat;
  };
  let ground, grids = null;
  if (!TR) {
    const geo = new THREE.PlaneGeometry(40000, 40000, 160, 160); geo.rotateX(-Math.PI / 2);  // subdivided: huge triangles lose shadow/varying precision
    ground = new THREE.Mesh(geo, groundMat());
  } else {
    // real relief: a fine grid at the elevation spacing that follows the camera, a coarser one over the whole map,
    // and the old plane for the farmland outside the box. Grid points sit on elevation samples, so the ground is
    // exactly the land the GPU warps everything else onto.
    const D = TR.dx, N0 = quality.groundTex >= 4096 ? 240 : 160, S0 = N0 * D;       // 1440 m or 960 m across
    const hole = { value: new THREE.Vector4(0, 0, -1, 0) }, isCut = cutsIn([cut, cut2]), inset = S0 / 2 - D * 3, BLOCK = 40;      // (samples along a piece)
    const solid = underAll(groundMat(null, true)), holed = underAll(groundMat());
    const grid = (name, g, size, y) => {
      const o = new THREE.Group(); o.name = name; o.position.y = y;
      o.pieces = pieces(g, size).map((p) => { const m = new THREE.Mesh(p.geo, solid); m.receiveShadow = true; m.name = name; m.matrixAutoUpdate = false; m.renderOrder = LAST.ground; o.add(m); return Object.assign(p, { m }); });
      return o;
    };
    const g0 = new THREE.PlaneGeometry(S0, S0, N0, N0); g0.rotateX(-Math.PI / 2);
    ground = grid('ground', g0, BLOCK * D, 0);
    const D1 = D * 4, n1x = Math.ceil(W / D1) + 2, n1z = Math.ceil(H / D1) + 2;
    const g1 = new THREE.PlaneGeometry(n1x * D1, n1z * D1, n1x, n1z); g1.rotateX(-Math.PI / 2);
    const mid = grid('ground-mid', g1, 32 * D1, -0.08), midSolid = underAll(groundMat(null, true), 3, 6), midHoled = underAll(groundMat(hole), 3, 6);
    mid.position.x = TR.x0 + D / 2 + Math.round((W / 2) / D1) * D1; mid.position.z = TR.z0 + D / 2 + Math.round((H / 2) / D1) * D1;
    for (const p of mid.pieces) { p.x0 += mid.position.x; p.x1 += mid.position.x; p.z0 += mid.position.z; p.z1 += mid.position.z; p.cut = isCut(p.x0, p.z0, p.x1, p.z1); }
    const g2 = new THREE.PlaneGeometry(40000, 40000, 160, 160); g2.rotateX(-Math.PI / 2);
    const far = grid('ground-far', g2, 10000, -0.6), farHoled = underAll(groundMat({ value: new THREE.Vector4(0, 0, -2, 0) })), IN = 30;
    for (const p of [...far.pieces]) {      // (only for outside the map's box)
      if (p.x0 > bx0 + IN && p.x1 < bx0 + W - IN && p.z0 > bz0 + IN && p.z1 < bz0 + H - IN) far.remove(p.m);
      else if (p.x1 > bx0 && p.x0 < bx0 + W && p.z1 > bz0 && p.z0 < bz0 + H) p.m.material = farHoled;
    }
    scene.add(mid, far);
    let cx = NaN, cz = NaN;
    grids = {
      update(x, z) {
        // snap to elevation samples (texel centres), in steps of 4 samples so the grid rarely moves
        const sx = TR.x0 + D / 2 + Math.round((x - TR.x0 - D / 2) / (D * 4)) * D * 4, sz = TR.z0 + D / 2 + Math.round((z - TR.z0 - D / 2) / (D * 4)) * D * 4;
        if (sx === cx && sz === cz) return;
        cx = sx; cz = sz; ground.position.set(sx, 0, sz); hole.value.set(sx, sz, inset, 0);
        for (const p of ground.pieces) p.m.material = isCut(p.x0 + sx, p.z0 + sz, p.x1 + sx, p.z1 + sz) ? holed : solid;
        for (const p of mid.pieces) {
          p.m.visible = !(p.x0 > sx - inset && p.x1 < sx + inset && p.z0 > sz - inset && p.z1 < sz + inset);      // (all of it under the fine grid)
          p.m.material = p.cut || (p.x1 > sx - inset - 1 && p.x0 < sx + inset + 1 && p.z1 > sz - inset - 1 && p.z0 < sz + inset + 1) ? midHoled : midSolid;
        }
      },
    };
  }
  ground.name = 'ground'; if (ground.isMesh) ground.receiveShadow = true;
  scene.add(ground);

  const areas = buildAreaMeshes(world, scene, TR, drawn);   // (drawn: areas another module draws, courts.js)
  const roads = buildRoads(world, scene, TR, () => {
    world._paved = quality.key === 'low' ? null : packPaved(world);   // (no grass blades there)
    world._walks = world._kerbRuns = world._streets = null;   // (only needed to build)
  });
  return { ground, canvas: cv, texture: tex, areas, roads, update: grids ? grids.update : () => {} };
}

// is anything cut out of the land in this box (creekMask, creekCutMask)? By squares: those the outlines pass, and those
// whose middle lies inside one.
function cutsIn(masks) {
  const Q = 12, hit = new Set(), k = (i, j) => i * 65536 + j; let any = false, X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9;
  for (const m of masks) for (const r of m ? m.rings : []) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
      const [ax, az] = r[a], [bx, bz] = r[b], n = Math.ceil(Math.hypot(bx - ax, bz - az)) + 1; any = true;
      for (let s = 0; s <= n; s++) { const x = bx + (ax - bx) * s / n, z = bz + (az - bz) * s / n; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); for (const dx of [-1, 1]) for (const dz of [-1, 1]) hit.add(k(Math.floor((x + dx) / Q), Math.floor((z + dz) / Q))); }
    }
    for (let i = Math.floor(x0 / Q); i <= x1 / Q; i++) for (let j = Math.floor(z0 / Q); j <= z1 / Q; j++) {
      const x = (i + 0.5) * Q, z = (j + 0.5) * Q; let c = false;
      for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > z) !== (r[b][1] > z) && x < (r[b][0] - r[a][0]) * (z - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) c = !c;
      if (c) hit.add(k(i, j));
    }
    X0 = Math.min(X0, x0); X1 = Math.max(X1, x1); Z0 = Math.min(Z0, z0); Z1 = Math.max(Z1, z1);
  }
  return (x0, z0, x1, z1) => {
    if (!any || x1 < X0 - 1 || x0 > X1 + 1 || z1 < Z0 - 1 || z0 > Z1 + 1) return false;
    for (let i = Math.floor(Math.max(x0, X0 - Q) / Q); i <= Math.min(x1, X1 + Q) / Q; i++) for (let j = Math.floor(Math.max(z0, Z0 - Q) / Q); j <= Math.min(z1, Z1 + Q) / Q; j++) if (hit.has(k(i, j))) return true;
    return false;
  };
}

// ---------------------------------------------------------------- polygon areas (paved / water / courts)
function buildAreaMeshes(world, scene, TR, drawn) {
  const MESH = { parking: 0, plaza: 1, court: 2, track: 3, water: 4, playground: 5, sand: 6, pitch: 7, site: 8, concrete: 9 };
  const pos = new Nums(Float32Array, 65536), aCls = new Nums(Float32Array, 65536), index = new Nums(Uint32Array, 65536), wpos = [];
  const creek = creekChannel(world), eastA = new Set(creekCuts(world).map(c => c.ai));
  for (const [ai, ar] of world.areas.entries()) {
    let [cls, oFlat, holes] = ar;
    if (!(cls in MESH) || (creek && ai === creek.waterArea) || eastA.has(ai) || drawn.has(ai)) continue;
    const sk = sandKind(world, ar); if (sk === 'lawn') continue; if (sk === 'site') cls = 'site';
    if (cls === 'parking' && CONCRETE_LOTS.has(world.names[ar[3]])) cls = 'concrete';
    const outer = ring(oFlat).map(p => new THREE.Vector2(p[0], p[1]));
    const hs = holes.map(h => ring(h).map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(outer, hs); } catch (e) { continue; }
    const all = outer.concat(...hs);
    for (const t of tris) {
      const a = all[t[2]], b = all[t[1]], c = all[t[0]];   // reversed: face up
      if (cls === 'water') { wpos.push(a.x, 0.025, a.y, b.x, 0.025, b.y, c.x, 0.025, c.y); continue; }   // ponds are level in the data
      const emit = (P) => {
        const v = pos.length / 3;
        for (let i = 0; i < P.length; i += 2) { const x = P[i], z = P[i + 1]; pos.push(x, GROUND.under + (TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) : 0), z); aCls.push(MESH[cls]); }
        for (let i = 2; i < P.length / 2; i++) if (Math.abs((P[2 * i - 2] - P[0]) * (P[2 * i + 1] - P[1]) - (P[2 * i] - P[0]) * (P[2 * i - 1] - P[1])) > 1e-4) index.push(v, v + i - 1, v + i);
      };
      if (TR) drape(TR, a.x, a.y, b.x, b.y, c.x, c.y, emit); else emit([a.x, a.y, b.x, b.y, c.x, c.y]);
    }
  }
  const out = {};
  if (pos.length) {
    const geo = new THREE.BufferGeometry();
    const corners = aCls.length;
    geo.setAttribute('position', new THREE.BufferAttribute(pos.done(), 3));
    geo.setAttribute('aCls', new THREE.BufferAttribute(aCls.done(), 1));
    const nrm = new Int8Array(corners * 4); for (let i = 1; i < nrm.length; i += 4) nrm[i] = 127;
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 4, true)); geo.setIndex(new THREE.BufferAttribute(indexOf(index, corners), 1));
    const mat = underAll(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 1.94, 2);
    // (barely nearer than the land it is cut to fit; a whole pixel, 30 cm at 230 m, hid every bay line laid on it from the air)
    fogify(mat, (shader) => {
      shader.uniforms.uNoise = U.uNoise; texUniforms(shader);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCls; varying float vCls; varying vec3 vAW;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n vCls = aCls; vAW = (modelMatrix * vec4(transformed,1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying float vCls; varying vec3 vAW; ${GLSL_NOISE} ${GLSL_WEATHER} ${GLSL_TEX}`)
        .replace('#include <map_fragment>', `
          vec3 c; float rr = 0.9;
          int k = int(vCls + 0.5);
          if (k == 0) c = vec3(0.075, 0.077, 0.082);
          else if (k == 1) { c = vec3(0.42, 0.394, 0.35); vec2 pv = fract(vAW.xz / vec2(0.6, 0.3)); float j = max(1.0 - smoothstep(0.0, 0.06, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y)); c *= 1.0 - 0.18 * j * (1.0 - smoothstep(0.01, 0.04, fwidth(vAW.x))); }
          else if (k == 2) { c = vec3(0.09, 0.22, 0.17); }
          else if (k == 3) { c = vec3(0.36, 0.11, 0.07); }
          else if (k == 5) { c = vec3(0.35, 0.26, 0.16); }
          else if (k == 9) {
            // a concrete surface lot: pale weathered slabs on a 4.6 m saw-cut grid, darker oil drips down the stalls
            c = vec3(0.4, 0.385, 0.35) * (0.92 + 0.12 * fbm3(vAW.xz * 0.35));
            float fwC = fwidth(vAW.x);
            vec2 jq = abs(fract(vAW.xz / 4.6) - 0.5);
            float jc = 1.0 - smoothstep(0.485, 0.495, max(jq.x, jq.y));
            c *= 1.0 - 0.28 * (1.0 - jc) * (1.0 - smoothstep(0.02, 0.08, fwC));
            c *= 1.0 - 0.22 * smoothstep(0.62, 0.8, fbm3(vAW.xz * 0.5 + 13.0));
            rr = 0.86;
          }
          else if (k == 6) { c = vec3(0.5, 0.42, 0.28); }
          else if (k == 8) {
            // construction site: packed brown-grey dirt, gravel speckle, faint tyre ruts in patches
            c = vec3(0.2, 0.16, 0.12) * (0.86 + 0.24 * fbm3(vAW.xz * 0.06));
            float fwS = fwidth(vAW.x), nearS = 1.0 - smoothstep(0.03, 0.12, fwS);
            float gr = nzs(vAW.xz * 9.0) * 0.6 + nzs(vAW.xz * 23.0) * 0.4;
            c *= mix(1.0, 0.72 + 0.56 * gr, nearS);
            vec2 dirR = normalize(vec2(0.8, 0.6) + 0.5 * vec2(fbm3(vAW.xz * 0.01) - 0.5, 0.0));
            float u = dot(vAW.xz, vec2(-dirR.y, dirR.x)) + 5.0 * fbm3(vAW.xz * 0.025), r = mod(u, 11.0);
            float rut = (1.0 - smoothstep(0.12, 0.3, abs(r - 2.0))) + (1.0 - smoothstep(0.12, 0.3, abs(r - 3.8)));
            c *= 1.0 - 0.13 * rut * smoothstep(0.45, 0.7, fbm3(vAW.xz * 0.04 + 7.0));
            rr = 0.97;
          }
          else { c = vec3(0.12, 0.25, 0.06); float s = step(0.5, fract(vAW.x / 9.0)); c *= 0.9 + 0.12 * s; }
          c *= 0.85 + 0.25 * fbm3(vAW.xz * 0.15);
          c *= 0.92 + 0.12 * nzs(vAW.xz * 3.0);
          // the streets' and walks' own photo grain (asphalt lots, concrete)
          vec3 rN = vec3(0.0);
          if (uTexOn > 0.001 && (k == 0 || k == 1 || k == 8 || k == 9)) {
            int L = k == 0 ? 5 : k == 8 ? 7 : 4; float tk = uTexOn * (k == 0 ? 1.0 : 0.75); vec4 nr = texNR(vAW.xz, L);
            c *= mix(vec3(1.0), texDetail(vAW.xz, L), tk); rr = mix(rr, 0.6 + 0.4 * nr.w, tk);
            rN = vec3(nr.x, 0.0, -nr.y) * tk * (k == 0 ? 0.9 : 0.6);
          }
          c = weatherSurface(c, rr, vAW.xz, 1.0, k == 0 ? 0.55 : k == 1 ? 0.6 : 1.0);
          diffuseColor.rgb = c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * rN);');
    });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'areas'; m.renderOrder = LAST.areas; scene.add(m); out.paved = m;
  }
  if (wpos.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    geo.computeVertexNormals(); fixWinding(geo);
    const m = new THREE.Mesh(geo, waterMaterial()); m.receiveShadow = true; m.name = 'water'; scene.add(m); out.water = m;
  }
  // the material callbacks above live as long as the game and share this function's scope with emit(), which keeps
  // these plain arrays alive (~12 MB): empty them now that the geometry has its own copy
  pos.length = aCls.length = index.length = wpos.length = 0;
  return out;
}

// The land under a triangle, kept per terrain (asked millions of times while the ground is laid).
//   h     the higher of the drawn grid (gridH) and the land the picture is warped by (TR.height), from the same four samples
//   lies  whether a flat triangle stays within `under` below it and `over` above it
function landOf(TR) {
  if (TR.land) return TR.land;
  const D = TR.dx, X0 = TR.x0 + D / 2, Z0 = TR.z0 + D / 2, H = TR.h, NX = TR.nx, NZ = TR.nz;
  const h = (x, z) => {
    let u = (x - X0) / D, v = (z - Z0) / D; u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; v = v < 0 ? 0 : v > NZ - 1.001 ? NZ - 1.001 : v;
    const c = u | 0, r = v | 0, i = r * NX + c, a = H[i], b = H[i + 1], e = H[i + NX], f = H[i + NX + 1]; u -= c; v -= r;
    return Math.max(u + v <= 1 ? a + (b - a) * u + (e - a) * v : f + (e - f) * (1 - u) + (b - f) * (1 - v), a + (b - a) * u + (e - a) * v + (a - b - e + f) * u * v);
  };
  const lies = (x0, z0, bx, bz, cx, cz, under, over) => {
    const h0 = h(x0, z0), hb = h(bx, bz), hc = h(cx, cz), n = Math.max(2, Math.ceil(Math.max(Math.hypot(bx - x0, bz - z0), Math.hypot(cx - bx, cz - bz), Math.hypot(x0 - cx, z0 - cz)) / D * 2));
    for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) { const u = j / n, v = k / n, w = 1 - u - v, d = h(x0 * w + bx * u + cx * v, z0 * w + bz * u + cz * v) - (h0 * w + hb * u + hc * v); if (d > under || d < -over) return false; }
    return true;
  };
  return TR.land = { h, lies };
}

// Split a flat triangle until it follows the land. A big one that is less than 5 cm (`over`) over the drawn ground, and
// nowhere more than 1.2 cm (`under`) under it, stays whole (areas lie 2 cm up: bare ground showed in patches through a plaza's paving, an
// eighth of it all). The rest is cut into squares of the ground grid, 8 x 8 cells, then 4, 2 and 1, and a cell along its
// own fold (gridH): there it lies on the drawn ground exactly, with no more triangles than the ground itself. Hands
// convex polygons [x, z, ...], wound like the triangle, to emit. (`fine`: down to quarter cells, for what must also hide a
// walk. In a saddle the land the picture is warped by stands over the drawn grid, and the walks' corners stand on it.)
export function drape(TR, ax, az, bx, bz, cx, cz, emit, under = 0.012, over = 0.05, fine = false) {
  const D = TR.dx, X0 = TR.x0 + D / 2, Z0 = TR.z0 + D / 2, { lies } = landOf(TR);
  // the convex polygon P cut into the strips between the lines nx x + nz z = whole numbers
  const slice = (P, nx, nz, c, out) => {
    const n = P.length / 2, v = []; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { const q = P[2 * i] * nx + P[2 * i + 1] * nz + c; v.push(q); lo = Math.min(lo, q); hi = Math.max(hi, q); }
    if (Math.floor(lo + 1e-3) >= Math.ceil(hi - 1e-3) - 1) { out.push(P); return; }
    for (let k = Math.floor(lo + 1e-3); k < hi - 1e-3; k++) {
      let Q = P, w = v;
      for (const s of [1, -1]) {   // keep k <= value, then value <= k + 1
        const e = s > 0 ? k : -k - 1, R = [], r = [];
        for (let i = 0, j = w.length - 1; i < w.length; j = i++) {
          const a = w[j] * s - e, b = w[i] * s - e;
          if ((a < 0) !== (b < 0)) { const t = a / (a - b); R.push(Q[2 * j] + (Q[2 * i] - Q[2 * j]) * t, Q[2 * j + 1] + (Q[2 * i + 1] - Q[2 * j + 1]) * t); r.push(w[j] + (w[i] - w[j]) * t); }
          if (b >= 0) { R.push(Q[2 * i], Q[2 * i + 1]); r.push(w[i]); }
        }
        Q = R; w = r;
      }
      if (w.length > 2) out.push(Q);
    }
  };
  const fan = (q) => { if (Math.abs(area(q)) > 2e-3) emit(q); };
  const flat = (q) => {
    for (let i = 4; i < q.length; i += 2) if (!lies(q[0], q[1], q[i - 2], q[i - 1], q[i], q[i + 1], under, over)) return false;
    return true;
  };
  const go = (q, m) => {   // m cells to the square q was cut to
    if (m <= 8 && flat(q)) { fan(q); return; }
    const X = [], Z = []; m /= 2;
    if (m === 0.5) { slice(q, 1 / D, 1 / D, -(X0 + Z0) / D, Z); if (!fine) { Z.forEach(fan); return; } for (const p of Z) { if (flat(p)) { fan(p); continue; } const X = [], Y = []; slice(p, 2 / D, 0, -2 * X0 / D, X); for (const r of X) slice(r, 0, 2 / D, -2 * Z0 / D, Y); for (const r of Y) go(r, 0.5); } return; }
    if (m < 0.25) { fan(q); return; }
    slice(q, 1 / D / m, 0, -X0 / D / m, X); for (const p of X) slice(p, 0, 1 / D / m, -Z0 / D / m, Z);
    for (const p of Z) go(p, m);
  };
  go([ax, az, bx, bz, cx, cz], Math.max(Math.abs(bx - ax), Math.abs(cx - ax), Math.abs(cx - bx), Math.abs(bz - az), Math.abs(cz - az), Math.abs(cz - bz)) > D * 8 ? 16 : 8);
}
// Extra points along a line wherever the land between two points is not straight (so ribbons don't cut into it):
// halve a segment while its midpoint or quarter points are more than 6 cm off the straight line.
// (`fine`: 2 cm, against the drawn ground, for the walks: one in eight metres of them stood 2 cm clear of it or sank)
function densify(TR, pts, fine = false) {
  if (!TR) return pts;
  const H = fine ? (x, z) => Math.max(gridH(TR, x, z), TR.height(x, z)) : (x, z) => TR.height(x, z), out = [pts[0]], tol = fine ? 0.02 : 0.06, min = fine ? 3 : 6;
  const split = (ax, az, bx, bz, ha, hb, d) => {
    if (d > 7 || Math.hypot(bx - ax, bz - az) < min) return;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, hm = H(mx, mz);
    if (Math.abs(hm - (ha + hb) / 2) < tol && Math.abs(H(ax + (bx - ax) * 0.25, az + (bz - az) * 0.25) - (ha * 0.75 + hb * 0.25)) < tol &&
        Math.abs(H(ax + (bx - ax) * 0.75, az + (bz - az) * 0.75) - (ha * 0.25 + hb * 0.75)) < tol) return;
    split(ax, az, mx, mz, ha, hm, d + 1); out.push([mx, mz]); split(mx, mz, bx, bz, hm, hb, d + 1);
  };
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    split(ax, az, bx, bz, H(ax, az), H(bx, bz), 0);
    out.push(pts[i]);
  }
  return out;
}

function fixWinding(geo) {
  // ensure every triangle faces +y
  const p = geo.attributes.position.array;
  const extra = Object.values(geo.attributes).filter(a => a !== geo.attributes.position && a.itemSize);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], az = p[i + 2], bx = p[i + 3], bz = p[i + 5], cx = p[i + 6], cz = p[i + 8];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny < 0) {
      for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
      const vi = i / 3;
      for (const a of extra) { if (a.name === 'normal') continue; const s = a.itemSize, arr = a.array; for (let k = 0; k < s; k++) { const t = arr[(vi + 1) * s + k]; arr[(vi + 1) * s + k] = arr[(vi + 2) * s + k]; arr[(vi + 2) * s + k] = t; } }
    }
  }
}

export function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#203a40'), roughness: 0.06, metalness: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
  fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uTime = U.uTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vWW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; uniform float uTime; varying vec3 vWW; ${GLSL_NOISE}
      vec2 ripple(vec2 p) {          // the slope of smooth noise (rounded between its corners: straight blends glint in squares)
        vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
        float a = nz(i), b = nz(i + vec2(1.0, 0.0)), c = nz(i + vec2(0.0, 1.0)), d = nz(i + vec2(1.0));
        return du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // three drifting sets of ripples, 3 m, 70 and 32 cm, under gusts that ruffle one patch and leave the next smooth. Each
        // lies down before it is finer than the pixels, and what the surface loses in slope it gains in roughness: far water
        // is dark, streaked by the wind, with a soft sheen of sun, neither a field of white specks nor a grey sheet.
        vec2 q = vWW.xz * 0.35, dq = fwidth(vWW.xz); float fw = max(dq.x, dq.y);
        float gust = nzs(vWW.xz * vec2(0.05, 0.11) + uTime * 0.03), k0 = 1.0 - smoothstep(0.5, 1.6, fw), k1 = 1.0 - smoothstep(0.1, 0.35, fw), k2 = 1.0 - smoothstep(0.045, 0.16, fw);
        vec2 sl = (0.03 + 0.06 * gust) * k0 * ripple(q * vec2(0.8, 1.3) + uTime * 0.25) + 0.12 * k1 * ripple(q * 4.0 + uTime * 0.6) + 0.135 * k2 * ripple(q * 9.0 - uTime * 0.9);
        vec3 wn = normalize(vec3(-sl.x, 1.0, -sl.y)), nx = dFdx(wn), ny = dFdy(wn);
        float var = (0.01 * (1.0 - k1 * k1) + 0.013 * (1.0 - k2 * k2)) * (0.5 + gust) + min(0.25 * (dot(nx, nx) + dot(ny, ny)), 0.02);
        roughnessFactor = sqrt(sqrt(pow(roughnessFactor, 4.0) + 2.0 * var));
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
      // the sun's sheen levels off well under white (a whole pond of mirrored sun burnt out and bloomed); single ripples near by may sparkle
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular /= 1.0 + dot(reflectedLight.directSpecular, vec3(0.333)) / (0.03 + 0.07 * gust + 1.3 * k2 * k2);');
  });
  return m;
}

// ---------------------------------------------------------------- storefront aprons
// Commercial streets are paved from the building fronts out to the kerb (Green Street, downtown Champaign and Urbana),
// not grass verges. Commercial ground is where the map has storefronts (street.shops: [ax, az, bx, bz, cat, name,
// flags, h, front, bi], decimetres): every wall of a shop, and every wall of a non-residential building with four or
// more storefronts within 60 m, that faces a through street within 12 m is paved out to the kerb. Houses, sheds and
// halls keep their yards. Cached on the world: the grass keeps off them too.
const ringOf = (P) => { const o = []; for (let i = 0; i < P.length; i += 2) o.push([P[i], P[i + 1]]); return o; };
// every kerb run's ground: the kerb, with the parking lane between it and the carriageway if it has one
function kerbRuns(world) {
  if (world._kerbRuns) return world._kerbRuns;
  fixKerbParking(world);
  const S = world.street, out = [], line = new Map();
  if (S && S.curbs) for (let i = 0; i < S.curbs.length; i += 5) {
    const ri = S.curbs[i], park = S.curbs[i + 4]; let L = line.get(ri); if (!L) line.set(ri, L = roadLine(world, ri));
    for (const P of runStrips(L, S.curbs[i + 1], S.curbs[i + 2] / 10, S.curbs[i + 3] / 10, L.hw, L.hw + (park ? 2.57 : 0.17))) out.push({ P, park: !!park, kind: 'kerb' });
  }
  return world._kerbRuns = out;
}
const NO_APRON = new Set(['house', 'farm', 'garage', 'industrial', 'sports', 'church', 'greenhouse']);
export function storefrontAprons(world) {
  if (world._aprons) return world._aprons;
  const out = []; world._aprons = out;
  const S = world.street; if (!S || !S.shops) return out;
  // through streets (cls 0-1; alleys and parking aisles do not count), hashed for the kerb search
  const G = 16, cells = new Map(), segs = [];
  for (const [cls, wdm, flat] of world.roads) {
    if (cls > 1) continue;
    for (let i = 2; i < flat.length; i += 2) {
      const x1 = flat[i - 2] / 10, z1 = flat[i - 1] / 10, x2 = flat[i] / 10, z2 = flat[i + 1] / 10, si = segs.length;
      segs.push([x1, z1, x2, z2, wdm / 20]);
      for (let gx = Math.floor((Math.min(x1, x2) - 8) / G); gx <= Math.floor((Math.max(x1, x2) + 8) / G); gx++)
        for (let gz = Math.floor((Math.min(z1, z2) - 8) / G); gz <= Math.floor((Math.max(z1, z2) + 8) / G); gz++) {
          const k = gx * 65536 + gz; (cells.get(k) || cells.set(k, []).get(k)).push(si);
        }
    }
  }
  // (and the parking lanes beside them, out to their kerb: paved to the carriageway, a shop's pavement covered its own lane)
  const lanes = kerbRuns(world).filter(b => b.park).map(b => b.P), laneCells = new Cells(lanes, 16);
  const onStreet = (x, z) => {
    for (const i of laneCells.at(x, z)) if (inside(ringOf(lanes[i]), x, z)) return true;
    const l = cells.get(Math.floor(x / G) * 65536 + Math.floor(z / G)); if (!l) return false;
    for (let i = 0; i < l.length; i++) {
      const sg = segs[l[i]], x1 = sg[0], z1 = sg[1], hw = sg[4], sx = sg[2] - x1, sz = sg[3] - z1, l2 = sx * sx + sz * sz || 1e-9;
      let t = ((x - x1) * sx + (z - z1) * sz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(x1 + sx * t - x, z1 + sz * t - z) < hw) return true;
    }
    return false;
  };
  const kerb = (x, z, nx, nz, max) => { for (let t = 0.5; t <= max; t += 0.25) if (onStreet(x + nx * t, z + nz * t)) return t; return Infinity; };
  const inside = (o, x, z) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const a = o[i], b = o[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // storefronts per building, and a coarse grid of them for the commercial test
  const shopsOf = new Map(), SG = 30, sgrid = new Map();
  for (const s of S.shops) {
    (shopsOf.get(s[9]) || shopsOf.set(s[9], []).get(s[9])).push(s);
    const k = Math.floor(s[0] / 10 / SG) * 65536 + Math.floor(s[1] / 10 / SG); sgrid.set(k, (sgrid.get(k) || 0) + 1);
  }
  const shopsNear = (x, z) => { let n = 0; const gx = Math.floor(x / SG), gz = Math.floor(z / SG); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) n += sgrid.get((gx + i) * 65536 + gz + j) || 0; return n; };
  for (let bi = 0; bi < world.b.length; bi++) {
    const b = world.b[bi]; if (typeof b[0][0] !== 'number') continue;
    // a wall with a shopfront is a storefront whatever the building is filed as (Potbelly on Green is in a 'house')
    const A = world.arch[b[5]], own = shopsOf.get(bi); if (!A || (!own && NO_APRON.has(A.name))) continue;
    const o = ring(b[0]), mine = [];
    let cx = 0, cz = 0; for (const p of o) { cx += p[0]; cz += p[1]; } cx /= o.length; cz /= o.length;
    if (!own && shopsNear(cx, cz) < 4) continue;
    for (let i = 0; i < o.length; i++) {
      const a = o[i], c = o[(i + 1) % o.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 3) continue;
      let nx = dz / L, nz = -dx / L;
      if (inside(o, a[0] + dx * 0.5 + nx * 0.3, a[1] + dz * 0.5 + nz * 0.3)) { nx = -nx; nz = -nz; }
      // the shops on this wall, if any: their clear distance is the fallback depth
      let front = Infinity;
      if (own) for (const s of own) {
        const mx = (s[0] + s[2]) / 20 - a[0], mz = (s[1] + s[3]) / 20 - a[1], u = (mx * dx + mz * dz) / L;
        if (u > -0.3 && u < L + 0.3 && Math.abs((mx * dz - mz * dx) / L) < 0.8) front = Math.min(front, s[8] / 10);
      }
      const ks = [0.1, 0.5, 0.9].map(f => kerb(a[0] + dx * f, a[1] + dz * f, nx, nz, 12)).sort((p, q) => p - q), k = ks[1];
      let d;
      if (k < 12 && k >= 1.0) d = k + 0.05;
      else if (front >= 1.2 && front <= 9.5) d = front;
      else continue;
      const q = [a, c, [c[0] + nx * d, c[1] + nz * d], [a[0] + nx * d, a[1] + nz * d]];
      const ap = { a, b: c, nx, nz, d, flat: q.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]) };
      out.push(ap); mine.push([i, ap]);
    }
    // Pave round the building's outside corners: where two paved walls meet (or nearly, past a short chamfer wall), the
    // square out to where their two kerbs meet was left as lawn, a green wedge on every street corner. Split along the
    // diagonal from the building corner to the kerb corner, so each half carries its own wall's paving and kerb band.
    for (let m = 0; m < mine.length && mine.length > 1; m++) {
      const [ia, A1] = mine[m], [ib, B1] = mine[(m + 1) % mine.length];
      let gap = 0, k = (ia + 1) % o.length;
      const mid = [];
      while (k !== ib) { const k2 = (k + 1) % o.length; gap += Math.hypot(o[k2][0] - o[k][0], o[k2][1] - o[k][1]); mid.push(o[k2]); k = k2; if (gap > 4) break; }
      if (gap > 4) continue;
      const tax = (A1.b[0] - A1.a[0]), taz = (A1.b[1] - A1.a[1]), la = Math.hypot(tax, taz), tbx = (B1.b[0] - B1.a[0]), tbz = (B1.b[1] - B1.a[1]), lb = Math.hypot(tbx, tbz);
      const ux = tax / la, uz = taz / la, vx = tbx / lb, vz = tbz / lb, cr = ux * vz - uz * vx;
      if (Math.abs(cr) < 0.35) continue;                                        // nearly straight on: the gap fill's business
      const pA = [A1.b[0] + A1.nx * A1.d, A1.b[1] + A1.nz * A1.d], pB = [B1.a[0] + B1.nx * B1.d, B1.a[1] + B1.nz * B1.d];
      // K = pA + s u = pB + t v
      const rx = pB[0] - pA[0], rz = pB[1] - pA[1], sA = (rx * vz - rz * vx) / cr, tB = (rx * uz - rz * ux) / cr;
      if (sA < -0.05 || tB > 0.05 || sA > 9 || tB < -9) continue;               // an inside corner, or a very sharp one
      const K = [pA[0] + ux * sA, pA[1] + uz * sA];
      const C0 = A1.b, chain = [C0, ...mid];             // the building's corner, round any chamfer to the next wall
      if (inside(o, K[0], K[1]) || onStreet((C0[0] + K[0]) / 2, (C0[1] + K[1]) / 2) || onStreet(K[0] - (A1.nx + B1.nx) * 0.4, K[1] - (A1.nz + B1.nz) * 0.4)) continue;
      const poly = [...chain, pB, K, pA];
      out.push({
        a: C0, b: C0, nx: A1.nx, nz: A1.nz, d: 0, corner: true,
        // two halves: [ring, its wall's origin, along unit, outward normal, depth]
        parts: [[[C0, K, pA], A1.a, [ux, uz], [A1.nx, A1.nz], A1.d], [[...chain, pB, K], B1.a, [vx, vz], [B1.nx, B1.nz], B1.d]],
        flat: poly.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]),
      });
    }
  }
  // Pave the gaps between neighbouring storefronts on the same side of the street (passages, setbacks, the
  // slivers between party walls): the sidewalk runs on unbroken, lawn only where there is no shopfront at all.
  const n0 = out.length, AG = 24, agrid = new Map();
  const ends = out.map(A => {
    const tx = -A.nz, tz = A.nx, pa = A.a[0] * tx + A.a[1] * tz, pb = A.b[0] * tx + A.b[1] * tz;
    return pa < pb ? [A.a, A.b] : [A.b, A.a];
  });
  for (let i = 0; i < n0; i++) if (!out[i].corner) for (const p of ends[i]) {
    const k = Math.floor(p[0] / AG) * 65536 + Math.floor(p[1] / AG); (agrid.get(k) || agrid.set(k, []).get(k)).push(i);
  }
  for (let i = 0; i < n0; i++) {
    const A = out[i], tx = -A.nz, tz = A.nx, p1 = ends[i][1];
    if (A.corner) continue;
    let best = -1, bestAlong = 14;
    const gx0 = Math.floor(p1[0] / AG), gz0 = Math.floor(p1[1] / AG);
    for (let gi = -1; gi <= 1; gi++) for (let gj = -1; gj <= 1; gj++) for (const j of agrid.get((gx0 + gi) * 65536 + gz0 + gj) || []) {
      if (j === i) continue;
      const B = out[j]; if (A.nx * B.nx + A.nz * B.nz < 0.97) continue;
      const p0 = ends[j][0], gx = p0[0] - p1[0], gz = p0[1] - p1[1];
      const along = gx * tx + gz * tz, off = gx * A.nx + gz * A.nz;
      if (along < 0.15 || along >= bestAlong || Math.abs(off) > 1.5) continue;
      // both reach the same kerb line
      if (Math.abs(off + B.d - A.d) > 1.2) continue;
      best = j; bestAlong = along;
    }
    if (best < 0) continue;
    const p0 = ends[best][0], mx = (p1[0] + p0[0]) / 2, mz = (p1[1] + p0[1]) / 2;
    // never across a through street
    let cross = false;
    for (const f of [0.15, 0.5, 0.85]) {
      const sx = p1[0] + (p0[0] - p1[0]) * f, sz = p1[1] + (p0[1] - p1[1]) * f;
      if (onStreet(sx + A.nx * 0.5, sz + A.nz * 0.5)) cross = true;
    }
    if (cross) continue;
    const k = kerb(mx, mz, A.nx, A.nz, 12), want = (A.d + out[best].d) / 2;
    const d = k < 12 && Math.abs(k + 0.05 - want) < 1.5 ? k + 0.05 : Math.min(A.d, out[best].d);
    const q = [p1, p0, [p0[0] + A.nx * d, p0[1] + A.nz * d], [p1[0] + A.nx * d, p1[1] + A.nz * d]];
    out.push({ a: p1, b: p0, nx: A.nx, nz: A.nz, d, gap: true, flat: q.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]) });
  }
  pavedVerges(world, out, inside);
  return out;
}

// Verges on shopping streets: where a block has no storefront of its own (a parking garage, a blank side wall, a
// house among shops, a sidewalk set back from the kerb), the strip between StreetLife's kerb (road half width + 2.57 m
// past a parking lane, + 0.17 m without) and the sidewalk, wall or apron behind it was still lawn: green stripes and
// patches through Campustown's sidewalks. Wherever five or more storefronts lie within 40 m, and two within 50 m on
// the same side of the street, pave that strip (up to 4 m wide) in pieces along each kerb run; quieter streets, and the
// campus side of Wright Street, keep their grass verges.
function pavedVerges(world, out, inside) {
  const S = world.street; if (!S || !S.curbs || !S.shops) return;
  const G = 20, hashAdd = (m, x0, z0, x1, z1, v) => {
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
      const k = gx * 65536 + gz; let a = m.get(k); if (!a) m.set(k, a = []); a.push(v);
    }
  };
  const cell = (m, x, z) => m.get(Math.floor(x / G) * 65536 + Math.floor(z / G));
  // the kerb pieces on busy streets: [mx, mz, nx, nz, kb, pa (start on the kerb line), pb, run id]
  const cand = [], lines = new Map(), want = new Set();
  // only streets that pass within reach of a storefront are walked
  const near = new Set();
  for (const sh of S.shops) {
    const gx = Math.floor((sh[0] + sh[2]) / 20 / G), gz = Math.floor((sh[1] + sh[3]) / 20 / G);
    for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) near.add((gx + u) * 65536 + gz + v);
  }
  const reach = (f) => {
    for (let k = 0; k + 3 < f.length; k += 2) {
      const ax = f[k] / 10, az = f[k + 1] / 10, bx = f[k + 2] / 10, bz = f[k + 3] / 10, n = Math.ceil(Math.hypot(bx - ax, bz - az) / G);
      for (let j = 0; j <= n; j++) if (near.has(Math.floor((ax + (bx - ax) * j / n) / G) * 65536 + Math.floor((az + (bz - az) * j / n) / G))) return true;
    }
    return false;
  };
  // storefronts within 40 m of each 8 m cell's centre, splatted once
  const dens = new Map();
  for (const sh of S.shops) {
    const x = (sh[0] + sh[2]) / 20, z = (sh[1] + sh[3]) / 20, gx = Math.floor(x / 8), gz = Math.floor(z / 8);
    for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) {
      const cx = gx + u, cz = gz + v; if ((cx * 8 + 4 - x) ** 2 + (cz * 8 + 4 - z) ** 2 >= 1600) continue;
      const k = cx * 65536 + cz; dens.set(k, (dens.get(k) || 0) + 1);
    }
  }
  const busyAt = (x, z) => (dens.get(Math.floor(x / 8) * 65536 + Math.floor(z / 8)) || 0) >= 5;
  // and at least two within 50 m on this side of the street (the far side of Wright is campus lawn, not Campustown)
  const shopAt = new Map();
  for (const sh of S.shops) { const x = (sh[0] + sh[2]) / 20, z = (sh[1] + sh[3]) / 20; hashAdd(shopAt, x, z, x, z, [x, z]); }
  const ownSide = (x, z, nx, nz) => {
    let n = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const [sx, sz] of shopAt.get((Math.floor(x / G) + i) * 65536 + Math.floor(z / G) + j) || [])
      if ((sx - x) ** 2 + (sz - z) ** 2 < 2500 && (sx - x) * nx + (sz - z) * nz > 1 && ++n >= 2) return true;
    return false;
  };
  for (let i = 0; i < S.curbs.length; i += 5) {
    const ri = S.curbs[i], side = S.curbs[i + 1], s0 = S.curbs[i + 2] / 10, s1 = S.curbs[i + 3] / 10, park = S.curbs[i + 4];
    let L = lines.get(ri);
    if (L === undefined) { const r = world.roads[ri]; L = reach(r[2]) ? { p: ring(r[2]), hw: r[1] / 20 } : null; lines.set(ri, L); }
    if (!L) continue;
    const kb = L.hw + (park ? 2.57 : 0.17);
    let cum = 0;
    for (let k = 0; k + 1 < L.p.length; k++) {
      const [ax, az] = L.p[k], [bx, bz] = L.p[k + 1], l = Math.hypot(bx - ax, bz - az);
      const a0 = Math.max(s0, cum), a1 = Math.min(s1, cum + l);
      if (l > 1e-3 && a1 - a0 >= 0.5) {
        const tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz * side, nz = tx * side, n = Math.ceil((a1 - a0) / 3);
        for (let j = 0; j < n; j++) {
          const sa = a0 + (a1 - a0) * j / n, sb = a0 + (a1 - a0) * (j + 1) / n, sm = (sa + sb) / 2;
          const mx = ax + tx * (sm - cum), mz = az + tz * (sm - cum);
          if (!busyAt(mx, mz) || !ownSide(mx, mz, nx, nz)) continue;
          cand.push([mx, mz, nx, nz, kb, [ax + tx * (sa - cum), az + tz * (sa - cum)], [ax + tx * (sb - cum), az + tz * (sb - cum)], i * 4096 + k, j]);
          const gx = Math.floor(mx / G), gz = Math.floor(mz / G);
          for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) want.add((gx + u) * 65536 + gz + v);
        }
      }
      cum += l;
    }
  }
  if (!cand.length) return;
  const wanted = (x0, z0, x1, z1) => {
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) if (want.has(gx * 65536 + gz)) return true;
    return false;
  };
  // what the strip runs back to: a footway, a building wall, or a storefront apron (only near those pieces)
  const walks = new Map(), blds = new Map(), aps = new Map();
  for (const [cls, wdm, f] of world.roads) {
    if (cls !== 3 && cls !== 4) continue;
    for (let i = 2; i < f.length; i += 2) {
      const sg = [f[i - 2] / 10, f[i - 1] / 10, f[i] / 10, f[i + 1] / 10, wdm / 20];
      const x0 = Math.min(sg[0], sg[2]) - sg[4], z0 = Math.min(sg[1], sg[3]) - sg[4], x1 = Math.max(sg[0], sg[2]) + sg[4], z1 = Math.max(sg[1], sg[3]) + sg[4];
      if (wanted(x0, z0, x1, z1)) hashAdd(walks, x0, z0, x1, z1, sg);
    }
  }
  for (const b of world.b) {
    const f = b[0]; if (typeof f[0] !== 'number') continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x1 - x0 < 400 && z1 - z0 < 400 && wanted(x0, z0, x1, z1)) hashAdd(blds, x0, z0, x1, z1, ring(f));
  }
  for (const A of out) {
    if (A.corner) continue;
    const xs = [A.a[0], A.b[0], A.a[0] + A.nx * A.d, A.b[0] + A.nx * A.d], zs = [A.a[1], A.b[1], A.a[1] + A.nz * A.d, A.b[1] + A.nz * A.d];
    const x0 = Math.min(...xs), z0 = Math.min(...zs), x1 = Math.max(...xs), z1 = Math.max(...zs);
    if (wanted(x0, z0, x1, z1)) hashAdd(aps, x0, z0, x1, z1, A);
  }
  const backstop = (x, z) => {
    for (const [ax, az, bx, bz, hw] of cell(walks, x, z) || []) {
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw) return true;
    }
    for (const o of cell(blds, x, z) || []) if (inside(o, x, z)) return true;
    for (const A of cell(aps, x, z) || []) {
      const ux = A.b[0] - A.a[0], uz = A.b[1] - A.a[1], L = Math.hypot(ux, uz) || 1e-9, u = ((x - A.a[0]) * ux + (z - A.a[1]) * uz) / L, v = (x - A.a[0]) * A.nx + (z - A.a[1]) * A.nz;
      if (u > 0 && u < L && v > -0.05 && v < A.d + 0.05) return true;
    }
    return false;
  };
  const push = (a, b, nx, nz, d) => {
    const q = [a, b, [b[0] + nx * d, b[1] + nz * d], [a[0] + nx * d, a[1] + nz * d]];
    out.push({ a, b, nx, nz, d, verge: true, flat: q.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]) });
  };
  // pieces in order along each kerb; neighbours of about the same width join into one strip
  let run = null, last = -1;
  const flush = () => { if (run) push(run.a, run.b, run.nx, run.nz, run.d); run = null; };
  for (const [mx, mz, nx, nz, kb, sa, sb, id, j] of cand) {
    if (id !== last || !run || j !== run.j + 1) flush();
    last = id;
    let w = 0;
    for (let t = 0.15; t <= 4; t += 0.25) if (backstop(mx + nx * (kb + t), mz + nz * (kb + t))) { w = t + 0.1; break; }
    if (w < 0.4) { flush(); continue; }
    const o = kb + w, pa = [sa[0] + nx * o, sa[1] + nz * o], pb = [sb[0] + nx * o, sb[1] + nz * o];
    if (run && Math.abs(run.d - w) < 0.3) { run.b = [pb[0] - nx * (w - run.d), pb[1] - nz * (w - run.d)]; run.j = j; continue; }
    flush(); run = { a: pa, b: pb, nx: -nx, nz: -nz, d: w, j };
  }
  flush();
}

// ---------------------------------------------------------------- lane pieces
// A painted street's polyline cut at its baked zones (intersections with their crosswalks, mid-block crosswalks):
// [{ pts, lane: [code, length, flags] }]. Pieces between zones carry the lane code; flags: 1 a stop bar at the piece's
// start (for traffic travelling against the points), 2 at its end (travelling with them). Pieces inside zones get
// code 0 (bare asphalt).
const NO_LANE = [-1, 0, 0];
function lanePieces(P, code, zones) {
  const acc = [0]; for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = acc[acc.length - 1];
  const at = (a) => {
    a = Math.max(0, Math.min(total, a));
    let k = 0; while (k < acc.length - 2 && acc[k + 1] < a) k++;
    const L = acc[k + 1] - acc[k] || 1, u = (a - acc[k]) / L;
    return [P[k][0] + (P[k + 1][0] - P[k][0]) * u, P[k][1] + (P[k + 1][1] - P[k][1]) * u];
  };
  const cut = (a0, a1) => { const out = [at(a0)]; for (let i = 0; i < P.length; i++) if (acc[i] > a0 + 0.05 && acc[i] < a1 - 0.05) out.push(P[i]); out.push(at(a1)); return out; };
  const Z = zones.map(([a, h, f]) => [(a - h) / 10, (a + h) / 10, f]).filter(z => z[1] > 0 && z[0] < total).sort((x, y) => x[0] - y[0]);
  const out = []; let a = 0, prevF = 0;
  for (const [z0, z1, f] of Z) {
    if (z0 > a + 0.8) out.push({ pts: cut(a, z0), s: a, lane: [code, z0 - a, (prevF & 2 ? 1 : 0) | (f & 1 ? 2 : 0)] });
    if (z1 > Math.max(a, z0) + 0.05) out.push({ pts: cut(Math.max(a, z0), Math.min(total, z1)), s: Math.max(a, z0), lane: [0, 0, 0] });
    a = Math.max(a, z1); prevF = f;
    if (a >= total) break;
  }
  if (total > a + 0.8) out.push({ pts: cut(a, total), s: a, lane: [code, total - a, prevF & 2 ? 1 : 0] });
  return out.filter(p => p.pts.length >= 2 && Math.hypot(p.pts[p.pts.length - 1][0] - p.pts[0][0], p.pts[p.pts.length - 1][1] - p.pts[0][1]) > 0.3);
}

// ---------------------------------------------------------------- walks
// The map's walks, cut into tiles that fit together (paving.js: cutWalks); once per world, for the ribbons, the grass and
// surface.js.
// OSM crossing ribbons that sit on a forecourt walk, not on a street (no zebra there in real life): the Illini Union's
// Green Street forecourt
const NO_ZEBRA = [[-14, -290, 10, -275]];
const allIn = (boxes, P) => boxes.some(([x0, z0, x1, z1]) => P.every(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1));
export function walkTiles(world) {
  if (world._walks) return world._walks;
  const S = streetIndex(world, roadSurface), lines = [], blocks = [], stops = [], landings = [];
  world.roads.forEach(([cls, wdm, flat], ri) => {
    const raw = ring(flat); if (raw.length < 2) return;
    const hw = wdm / 20, put = (pts, k, w = hw) => { if (pts.length >= 2) lines.push({ pts, cls: k, hw: w, ri }); };
    if (cls < 2) { for (const P of strips(raw, hw)) blocks.push({ P, kind: 'street' }); return; }
    if (cls === 2) { for (const P of strips(raw, hw)) stops.push({ P, kind: 'drive' }); return; }
    if (cls === 8) {   // concrete landings where a crossing runs over the verge, sidewalk-wide
      if (!allIn(NO_ZEBRA, raw)) S.carriageRuns(raw).forEach(([a0, a1, on], k, R) => {
        if (on || a1 - a0 < 0.3) return; const pts = subLine(raw, a0, a1); put(pts, 4, Math.min(hw, 1.25));
        // from the sidewalk to the kerb (a crossing mapped as one line round the junction turns at its corners)
        const a = pts[0], b = pts[pts.length - 1];
        if (R.length < 2 || pts.length < 2) return;
        const w = Math.min(hw, 1.25);
        if (!k) landings.push([a, b, w]); else if (k === R.length - 1) landings.push([b, a, w]);
        else { let m = null, far = 0.8; for (const q of pts) { const d = Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); if (d > far) { far = d; m = q; } } if (m) landings.push([m, a, w], [m, b, w]); }
      });
      return;
    }
    if (cls !== 5) { put(raw, cls); return; }
    // cycleways: a track beside a street keeps its bike-lane paint (class 5); one out across lawns and quads is a plain
    // campus path (class 12), or one of the concrete park paths
    if (allIn(CONCRETE_PATHS, raw)) { put(raw, 4); return; }
    const track = S.streetSide(raw);
    for (const [a0, a1, on] of S.carriageRuns(raw)) {
      const pts = subLine(raw, a0, a1);
      if (a1 - a0 >= 0.3 && pts.length >= 2 && (!on || (track && !S.crossesIt(pts)))) put(pts, track ? 5 : 12);
    }
  });
  for (const a of world.areas) {
    if (a[0] === 'plaza') for (const P of triangles(a[1], a[2])) blocks.push({ P, kind: 'plaza' });
    else if (a[0] === 'parking') for (const P of triangles(a[1], a[2])) stops.push({ P, kind: 'lot' });
  }
  for (const j of roadJoins(world)) (j.cls < 2 ? blocks : stops).push({ P: j.P, kind: j.cls < 2 ? 'street' : 'drive' });
  blocks.push(...kerbRuns(world));
  // the shop pavements first, each off the asphalt and off the ones before it (they overlap at corners and gaps), in the
  // walks' own terms: along the wall, across to +1 at the kerb
  const aprons = [], hard = new Cells(blocks.map(b => b.P), 16), quads = [];
  for (const ap of storefrontAprons(world)) for (const [f, o, [nx, nz], d] of ap.parts ? ap.parts.map(q => [q[0].flat(), q[1], q[3], q[4]]) : [[ap.flat.map(v => v / 10), ap.a, [ap.nx, ap.nz], ap.d]])
    for (const P of ap.parts ? triangles(f.map(v => v * 10)) : [convex(f)]) quads.push({ P, s: { ax: o[0] + nx * d / 2, az: o[1] + nz * d / 2, tx: -nz, tz: nx, hw: d / 2, cls: 11, s: 0, c: 0, d: 1e-3 } });
  const all = new Cells(quads.map(q => q.P), 16);
  quads.forEach((q, i) => {
    const b = box(q.P), on = [...hard.around(b).map(j => blocks[j].P), ...all.around(b).filter(j => j < i).map(j => quads[j].P)];
    for (const P of onto(q.P, on, true)) aprons.push({ s: q.s, P });
  });
  for (const q of quads) blocks.push({ P: q.P, kind: 'apron' });
  const W = world._walks = cutWalks(lines, blocks, stops, footprints(world));
  // a street corner with a landing to each side is concrete out to the kerb between them (it left a scrap of lawn there)
  const by = new Map(), near = (x, z) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of by.get(`${Math.floor(x / 4) + i},${Math.floor(z / 4) + j}`) || []) if (Math.hypot(l[0][0] - x, l[0][1] - z) < 3.5) o.push(l); return o; };
  const fills = new Map(), fill = (P, s) => {   // (they may overlap: each only where none lies yet)
    const b = box(P), K = []; for (let i = Math.floor(b[0] / 16); i <= Math.floor(b[2] / 16); i++) for (let j = Math.floor(b[1] / 16); j <= Math.floor(b[3] / 16); j++) K.push(i * 65536 + j);
    const on = new Set(K.flatMap(k => fills.get(k) || []));
    for (const q of on.size ? onto(P, [...on], true) : [P]) { aprons.push({ s, P: q }); for (const k of K) { const a = fills.get(k); if (a) a.push(q); else fills.set(k, [q]); } }
  };
  // a pocket of lawn under 2.2 m wide between the side of a landing (or the end of a shop pavement) and the next paving
  // is paved too: from (x, z) d metres along (tx, tz) and `on` further (to a slanting kerb), out along (nx, nz)
  const pocket = (x, z, tx, tz, d, nx, nz, on) => {
    const wide = (k) => { const u = x + tx * k, v = z + tz * k, o = W.open(u, v, u + nx * 2.6, v + nz * 2.6); return o.length && o[0][0] < 0.3 ? o[0][1] : 0; };
    const a = wide(0.3), b = wide(d - 0.7); if (Math.min(a, b) > 2.2 || Math.max(a, b) > 2.5) return;
    const at = (k, w) => [x + tx * k + nx * w, z + tz * k + nz * w], s = { ax: x, az: z, tx, tz, hw: 3, cls: 4, s: 0, c: 0, d: 1e-3 };
    for (const p of W.rest(hull([at(0, -0.1), at(d + on, -0.1), at(0, a + 0.4), at(d + on, b + 0.4)]))) fill(p, s);
  };
  for (const { P, s } of quads) P.forEach((v, i) => {
    if (i & 1) return; const x = P[i], z = P[i + 1], j = (i + 2) % P.length, dx = P[j] - x, dz = P[j + 1] - z, d = Math.hypot(dx, dz);
    if (d > 1 && Math.abs(dx * s.tx + dz * s.tz) < 0.5 * d) pocket(x, z, dx / d, dz / d, d, dz / d, -dx / d, 0.6);
  });
  for (const l of landings) {
    const hw = l[2];
    const on = ([n, e]) => { const d = Math.hypot(e[0] - n[0], e[1] - n[1]) || 1, f = 1 + 0.4 / d; return [n, [n[0] + (e[0] - n[0]) * f, n[1] + (e[1] - n[1]) * f]]; };   // (a little on into the street, to be cut there)
    const [n, e] = on(l), ux = e[0] - n[0], uz = e[1] - n[1], u = Math.hypot(ux, uz);
    for (const [m, f] of near(...n).map(on)) {
      const vx = f[0] - m[0], vz = f[1] - m[1], v = Math.hypot(vx, vz); if (u * v > 30 || Math.abs(ux * vx + uz * vz) > 0.7 * u * v) continue;
      const cx = (n[0] + m[0]) / 2, cz = (n[1] + m[1]) / 2, P = hull([n, m, e, f, [cx + ux + vx, cz + uz + vz]]), s = { ax: cx + vx / 2, az: cz + vz / 2, tx: ux / u, tz: uz / u, hw: v / 2 + 2, cls: 4, s: 0, c: 0, d: 1e-3 };
      for (const p of W.rest(P)) fill(p, s);
    }
    const tx = ux / u, tz = uz / u;
    if (u >= 1 && u <= 8) for (const sd of [1, -1]) pocket(n[0] - tz * sd * hw, n[1] + tx * sd * hw, tx, tz, u, -tz * sd, tx * sd, 1.5);
    const k = `${Math.floor(n[0] / 4)},${Math.floor(n[1] / 4)}`; let a = by.get(k); if (!a) by.set(k, a = []); a.push(l);
  }
  // no strip of lawn under 80 cm wide between a kerb that turns a corner (paving.js closeCorners), or the edge of a plaza,
  // and the next paving: a metre at a time from (ax, az) to (bx, bz), out along (nx, nz)
  { const paved = (x, z) => !W.rest([x - 0.2, z - 0.2, x + 0.2, z - 0.2, x + 0.2, z + 0.2, x - 0.2, z + 0.2]).length, K = world._corners || [];
    const seam = (ax, az, bx, bz, nx, nz, skip) => {
      const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(d)), tx = (bx - ax) / d, tz = (bz - az) / d; if (d < 0.2) return;
      for (let j = 0; j < n; j++) {
        const u = d * j / n, v = d * (j + 1) / n, at = (s, o) => [ax + tx * s + nx * o, az + tz * s + nz * o]; if (!paved(...at((u + v) / 2, 1)) || (skip && paved(...at((u + v) / 2, 0.25)))) continue;
        for (const p of W.rest(hull([at(u, -0.02), at(v, -0.02), at(v, 0.8), at(u, 0.8)]))) fill(p, { ax: ax + nx * 0.4, az: az + nz * 0.4, tx, tz, hw: 1.2, cls: 4, s: 0, c: 0, d: 1e-3 });
      }
    };
    for (let i = 0; i < K.length; i += 5) {
      const L = roadLine(world, K[i]), a = K[i + 2] / 10, b = K[i + 3] / 10;
      for (let k = 0; k + 1 < L.p.length; k++) {
        const s0 = Math.max(a, L.cum[k]), s1 = Math.min(b, L.cum[k + 1]), l = L.cum[k + 1] - L.cum[k]; if (s1 - s0 < 0.1) continue;
        const [px, pz] = L.p[k], tx = (L.p[k + 1][0] - px) / l, tz = (L.p[k + 1][1] - pz) / l, nx = -tz * K[i + 1], nz = tx * K[i + 1], o = L.hw + 0.17, at = (s) => [px + tx * (s - L.cum[k]) + nx * o, pz + tz * (s - L.cum[k]) + nz * o];
        seam(...at(s0), ...at(s1), nx, nz);
      }
    }
    for (const a of world.areas) if (a[0] === 'plaza') {
      const r = ring(a[1]); let A = 0; r.forEach(([x, z], i) => { const q = r[(i + 1) % r.length]; A += x * q[1] - q[0] * z; }); const sg = A > 0 ? 1 : -1;
      r.forEach(([x, z], i) => { const q = r[(i + 1) % r.length], d = Math.hypot(q[0] - x, q[1] - z) || 1; seam(x, z, q[0], q[1], (q[1] - z) / d * sg, -(q[0] - x) / d * sg, true); });
    } }
  // An asphalt lot or drive ends at the lawn in a flat concrete rim (class 15); without one it lay there like spilt
  // black paint. Not where it runs on into another paved thing, nor far out of town (it is a third of the vertices there).
  const RIM = 0.16, rim = (ax, az, bx, bz) => {   // the asphalt is on the left of a -> b (in x, z)
    const d = Math.hypot(bx - ax, bz - az); if (d < 0.4 || Math.hypot(ax, az) > 1900) return;
    const tx = (bx - ax) / d, tz = (bz - az) / d;
    for (const [u, v] of W.open(ax + tz * 0.12, az - tx * 0.12, bx + tz * 0.12, bz - tx * 0.12)) {
      const x0 = ax + tx * u, z0 = az + tz * u, x1 = ax + tx * v, z1 = az + tz * v, P = [x0, z0, x1, z1, x1 - tz * RIM, z1 + tx * RIM, x0 - tz * RIM, z0 + tx * RIM];
      aprons.push({ s: { ax: x0 - tz * RIM / 2, az: z0 + tx * RIM / 2, tx, tz, hw: RIM / 2, cls: 15, s: 0, c: 0, d: 1e-3 }, P });
    }
  };
  for (const a of world.areas) if (a[0] === 'parking' && !CONCRETE_LOTS.has(world.names[a[3]])) [a[1], ...(a[2] || [])].forEach((f, h) => {
    const r = ring(f); let A = 0; r.forEach(([x, z], i) => { const q = r[(i + 1) % r.length]; A += x * q[1] - q[0] * z; });
    if (A > 0 === !!h) r.reverse();   // (a hole the other way round)
    r.forEach(([x, z], i) => { const q = r[(i + 1) % r.length]; rim(x, z, q[0], q[1]); });
  });
  world.roads.forEach(([cls, wdm, flat, nmi]) => {
    if (cls !== 2 || roadSurface(world, cls, nmi, flat)) return;
    strips(ring(flat), wdm / 20).forEach((P, k, all) => { rim(P[0], P[1], P[2], P[3]); rim(P[4], P[5], P[6], P[7]); if (!k) rim(P[6], P[7], P[0], P[1]); if (k === all.length - 1) rim(P[2], P[3], P[4], P[5]); });
  });
  W.aprons = aprons;
  return W;
}
// The map's trees were never looked at against its walks: a tree with its trunk on a walk or a street steps off onto the
// verge (up to 2.2 m, the shortest way that is clear); one on a shop pavement or a plaza, or with nowhere to go, gets a pit in the
// paving. world._pits: [x, z, heading x, heading z, height].
const FELLED = [[334.3, 135.7]];   // in the middle of the way to the Music Building's doors
const PIT = 0.62;
export function settleTrees(world) {
  if (world._pits) return; const T = world.trees || [], pits = world._pits = [];
  for (const [x, z] of FELLED) for (let i = 0; i < T.length; i += 4) if (Math.hypot(T[i] / 10 - x, T[i + 1] / 10 - z) < 0.5) { T.splice(i, 4); break; }
  const { segs, tiles, aprons } = walkTiles(world), flat = { tx: 1, tz: 0, cls: 'plaza' };
  const all = [...tiles.map(t => ({ P: t.P, s: segs[t.g] })), ...aprons.filter(t => t.s.cls !== 15), ...world.areas.filter(a => a[0] === 'plaza').flatMap(a => triangles(a[1], a[2]).map(P => ({ P, s: flat })))], cells = new Cells(all.map(t => t.P), 16);
  const kerbs = kerbRuns(world), kerbCells = new Cells(kerbs.map(b => b.P), 16), { onStreet } = streetIndex(world, roadSurface), solid = footprints(world);
  const inP = (P, x, z, r) => { for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const dx = P[i] - P[j], dz = P[i + 1] - P[j + 1], l = Math.hypot(dx, dz); if (l > 1e-6 && (dx * (z - P[j + 1]) - dz * (x - P[j])) / l < -r) return false; } return true; };
  const hit = (list, c, x, z, r) => c.around([x - r, z - r, x + r, z + r]).find(i => inP(list[i].P, x, z, r));
  const clear = (x, z) => hit(all, cells, x, z, 0.3) === undefined && hit(kerbs, kerbCells, x, z, 0.3) === undefined && !onStreet(x, z) && !solid(x, z);
  for (let i = 0; i < T.length; i += 4) {
    const x = T[i] / 10, z = T[i + 1] / 10, h = hit(all, cells, x, z, 0.05), t = all[h], road = onStreet(x, z) || hit(kerbs, kerbCells, x, z, 0) !== undefined;
    if (!t && !road) continue;
    let to = null;
    if (!t || (t.s.cls !== 11 && t.s !== flat)) for (let d = 0.3; d <= 2.2 && !to; d += 0.3) for (let a = 0; a < 16 && !to; a++) { const u = x + Math.cos(a * Math.PI / 8) * d, v = z + Math.sin(a * Math.PI / 8) * d; if (clear(u, v)) to = [u, v]; }
    if (to) { T[i] = Math.round(to[0] * 10); T[i + 1] = Math.round(to[1] * 10); }
    else if (t && !road) pits.push([x, z, t.s.tx, t.s.tz, t.s === flat ? GROUND.on(GROUND.under) : RIBBON.landing]);
  }
}
// Everything paved that is drawn from the map's lines, for the grass: streets, parking lanes, drives, the tiles, as convex
// polygons in two flat arrays (polygon i is xz[2 from[i] .. 2 from[i + 1]], metres)
function packPaved(world) {
  const { tiles, aprons } = walkTiles(world), all = [...tiles.map(t => t.P), ...aprons.map(t => t.P)];
  for (const [cls, wdm, flat] of world.roads) if (cls < 3) all.push(...strips(ring(flat), wdm / 20 + (cls < 2 ? 0.2 : 0)));   // (a street with its kerb)
  for (const b of kerbRuns(world)) if (b.park) all.push(b.P);
  for (const j of roadJoins(world)) all.push(j.P);
  const from = new Uint32Array(all.length + 1); all.forEach((P, i) => { from[i + 1] = from[i] + P.length / 2; });
  const xz = new Float32Array(from[all.length] * 2); all.forEach((P, i) => xz.set(P, from[i] * 2));
  return { xz, from };
}
const convex = (P) => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; if (s >= 0) return P; const o = []; for (let i = P.length - 2; i >= 0; i -= 2) o.push(P[i], P[i + 1]); return o;}
// (x, z) => is it inside a building's footprint
function footprints(world) {
  const G = 32, cells = new Map();
  for (const b of world.b) {
    const f = b[0]; if (typeof f[0] !== 'number') continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i * 65536 + j; let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(f); }
  }
  return (x, z) => {
    for (const f of cells.get(Math.floor(x / G) * 65536 + Math.floor(z / G)) || []) {
      let c = false;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if ((f[i + 1] / 10 > z) !== (f[j + 1] / 10 > z) && x < (f[j] - f[i]) / 10 * (z - f[i + 1] / 10) / ((f[j + 1] - f[i + 1]) / 10) + f[i] / 10) c = !c;
      if (c) return true;
    }
    return false;
  };
}
// The tiles into the ribbons' meshes, in the ribbons' terms (metres along the walk, across -1..1). On real terrain a tile
// is split wherever the land under its centre line bends (densify); a wide one is cut along the land's folds (drape).
const WALK_LIFT = { 15: RIBBON.footway, 11: RIBBON.apron, 3: RIBBON.pedestrian, 4: RIBBON.footway, 5: RIBBON.cycleway, 6: RIBBON.steps, 7: RIBBON.track, 12: RIBBON.cycleway };
function drawWalks(world, add, CH, TR) {
  const { segs, tiles, aprons } = walkTiles(world), k = TR ? TR.k || 1 : 0, bends = new Map();
  for (const t of [...tiles, ...aprons]) {
    const s = t.s || segs[t.g], o = s.ax * s.tx + s.az * s.tz, lift = WALK_LIFT[s.cls], seed = (s.c * 0.618034) % 1;
    const c = add(`${Math.floor(s.ax / CH)},${Math.floor(s.az / CH)}`);   // (by where the walk's straight starts)
    const put = (P) => {
      const base = c.pos.length / 3, n = P.length / 2;
      for (let i = 0; i < P.length; i += 2) {
        const x = P[i], z = P[i + 1], up = TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) * k : 0;
        c.pos.push(x, lift + up, z);
        c.road.push(s.s + x * s.tx + z * s.tz - o, ((x - s.ax) * s.tz - (z - s.az) * s.tx) / s.hw, s.cls, s.hw * 2); c.lane.push(-1, seed, 0); c.kerb.push(127, 127);
      }
      for (let i = 2; i < n; i++) c.idx.push(base, base + i, base + i - 1);   // (face up)
    };
    // (paving before shop fronts too: it lies 8 mm over the door pads under it)
    if (TR && (s.cls === 11 || s.hw > 1.6)) { for (let i = 4; i < t.P.length; i += 2) drape(TR, t.P[0], t.P[1], t.P[i - 2], t.P[i - 1], t.P[i], t.P[i + 1], put, 0.005, 0.01, true); continue; }
    let cuts = bends.get(t.s || t.g);
    if (!cuts) { let a = 0, b = s.d; if (t.s) { a = Infinity; b = -Infinity; for (let i = 0; i < t.P.length; i += 2) { const v = t.P[i] * s.tx + t.P[i + 1] * s.tz - o; a = Math.min(a, v); b = Math.max(b, v); } } bends.set(t.s ? t : t.g, cuts = TR ? densify(TR, [[s.ax + s.tx * a, s.az + s.tz * a], [s.ax + s.tx * b, s.az + s.tz * b]], true).slice(1, -1).map(([x, z]) => x * s.tx + z * s.tz - o) : []); }
    let parts = [t.P];
    const split = (nx, nz, d) => { const out = []; for (const P of parts) { const a = halve(P, nx, nz, d); out.push(...a); } parts = out; };
    for (const v of cuts) split(s.tx, s.tz, o + v);
    for (const P of parts) put(P);
  }
  for (const [x, z, tx, tz, y] of world._pits || []) {
    const c = add(`${Math.floor(x / CH)},${Math.floor(z / CH)}`), base = c.pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = x + (a * tx - b * tz) * PIT, pz = z + (a * tz + b * tx) * PIT;
      c.pos.push(px, y + (TR ? Math.max(0, gridH(TR, px, pz) - TR.height(px, pz)) * k : 0), pz); c.road.push(a * PIT, b, 14, PIT * 2); c.lane.push(-1, 0, 0); c.kerb.push(127, 127);
    }
    c.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}
// a convex polygon cut by the line nx x + nz z = d: its one or two parts
function halve(P, nx, nz, d) {
  const a = [], b = []; let px = P[P.length - 2], pz = P[P.length - 1], pv = nx * px + nz * pz - d; if (Math.abs(pv) < 1e-3) pv = 0;
  for (let i = 0; i < P.length; i += 2) {
    const x = P[i], z = P[i + 1]; let v = nx * x + nz * z - d; if (Math.abs(v) < 1e-3) v = 0;
    if (v * pv < 0) { const f = pv / (pv - v), mx = px + (x - px) * f, mz = pz + (z - pz) * f; a.push(mx, mz); b.push(mx, mz); }
    if (v <= 0) a.push(x, z); if (v >= 0) b.push(x, z);
    px = x; pz = z; pv = v;
  }
  return a.length < 6 || b.length < 6 ? [P] : [a, b];
}

// ---------------------------------------------------------------- road and path ribbons
// how far each class floats over the ground: layers.js (RIBBON, ROAD_LIFT), with the landmark ground and facade layers
export { ROAD_LIFT };
// Two steps, so that what the first one works with (the walks as they were cut, the street index, each ribbon's lookups:
// some 150 MB) is gone before the second makes the shapes, and each chunk's lists go as soon as its own shape is made. A
// phone's page is at its largest while it loads. (drawn: called between the two)
export function buildRoads(world, scene, TR, drawn = null) {   // (exported for tools/ground-check.mjs)
  const chunks = layRibbons(world, TR);
  if (drawn) drawn();
  const group = roadShapes(chunks, TR); scene.add(group);
  return group;
}
function layRibbons(world, TR) {
  const CH = 500;
  const chunks = new Map();
  const add = (key) => { let c = chunks.get(key); if (!c) { c = { pos: new Nums(Float32Array), road: new Nums(Float32Array), lane: new Nums(Float32Array), kerb: new Nums(Int8Array), idx: new Nums(Uint32Array) }; chunks.set(key, c); } return c; };
  const LIFT = ROAD_LIFT;
  // Where two carriageways overlap (a divided street's two ways laid over one another, a busway beside its street, a
  // side street's mouth) each ribbon's pale kerb band would run on across the other one's asphalt: in front of the
  // Illini Union, Green Street's two ways and the two busways crossed in a tangle of stray lines. Streets (cls 0-1) by
  // road in 16 m cells; a ribbon edge more than 0.3 m inside another street's asphalt gets no kerb band.
  const KC = 16, kgrid = new Map();
  world.roads.forEach(([cls, wdm, flat], ri) => {
    if (cls > 1) return;
    const hw = wdm / 20;
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const sg = [flat[i] / 10, flat[i + 1] / 10, flat[i + 2] / 10, flat[i + 3] / 10, hw, ri];
      for (let gx = Math.floor((Math.min(sg[0], sg[2]) - hw) / KC); gx <= Math.floor((Math.max(sg[0], sg[2]) + hw) / KC); gx++)
        for (let gz = Math.floor((Math.min(sg[1], sg[3]) - hw) / KC); gz <= Math.floor((Math.max(sg[1], sg[3]) + hw) / KC); gz++) {
          const key = gx * 65536 + gz; let a = kgrid.get(key); if (!a) kgrid.set(key, a = []); a.push(sg);
        }
    }
  });
  const kerbCut = (ri) => (x, z) => {
    const l = kgrid.get(Math.floor(x / KC) * 65536 + Math.floor(z / KC));
    if (l) for (let i = 0; i < l.length; i++) {
      const sg = l[i], r = sg[4] - 0.3; if (sg[5] === ri || r <= 0) continue;
      const sx = sg[0], sz = sg[1], dx = sg[2] - sx, dz = sg[3] - sz, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - sx) * dx + (z - sz) * dz) / l2));
      const qx = x - sx - dx * t, qz = z - sz - dz * t; if (qx * qx + qz * qz < r * r) return true;
    }
    return false;
  };
  const { onCarriage, onStreet, crossesIt, carriageRuns } = streetIndex(world, roadSurface);
  let ri = -1;
  for (const [cls, wdm, flat, nmi, code, zones] of world.roads) {
    ri++;
    const raw = ring(flat);
    if (raw.length < 2) continue;
    const sf = roadSurface(world, cls, nmi, flat), ks = cls + 16 * sf;   // the surface rides on the class (see BRICK_STREETS)
    if (cls === 8 && allIn(NO_ZEBRA, raw)) continue;
    const hw = wdm / 20;
    const c = add(`${Math.floor(raw[0][0] / CH)},${Math.floor(raw[0][1] / CH)}`);
    // painted streets: cut at every intersection and crosswalk, so the lines stop there and each approach can end in a
    // stop bar; the stretches inside are bare asphalt
    if (code !== undefined && cls <= 1) {
      for (const pc of lanePieces(raw, code, zones || [])) {
        const pts = densify(TR, pc.pts); if (pts.length < 2) continue;
        // brick streets carry no lane paint, and measure along from the street's start so the courses run on unbroken
        // into the parking-lane bricks below
        const kc = kerbCut(ri);
        if (sf) ribbon(c, pts, hw, ks, LIFT[cls], TR, NO_LANE, pc.s, kc); else ribbon(c, pts, hw, ks, LIFT[cls], TR, pc.lane, 0, kc);
      }
      continue;
    }
    if (cls === 2) {   // a service drive: only where it is off the streets
      for (const [a0, a1, on] of carriageRuns(raw, onStreet)) {
        if (on || a1 - a0 < 0.3) continue;
        const pts = densify(TR, subLine(raw, a0, a1)); if (pts.length >= 2) ribbon(c, pts, hw, ks, LIFT[cls], TR, NO_LANE);
      }
      continue;
    }
    // walks and paths are tiles (below); here only what is painted on the asphalt where they cross it: a crosswalk (an
    // unmarked one has no paint), or a bike path's or cycle track's two dashed edge lines (its own surface and arrows
    // would blank out the side street's crosswalk and lane paint)
    if (cls !== 5 && (cls !== 8 || zones === 0)) continue;
    for (const [a0, a1, on] of carriageRuns(raw)) {
      if (!on || a1 - a0 < 0.5) continue;
      const pts = densify(TR, subLine(raw, a0, a1)); if (pts.length < 2) continue;
      if (cls === 5) { if (crossesIt(pts)) ribbon(c, pts, hw, 8, LIFT[8], TR, [-1, 0, 3]); continue; }
      // on a brick street only the white bars are drawn (the bricks show between them, vLane.y = 1)
      const mid = pts[pts.length >> 1], sg = onCarriage(mid[0], mid[1], true);
      ribbon(c, pts, hw, 8, LIFT[8], TR, [-1, sg && sg[5] ? 1 : 0, zones || 1]);
    }
  }
  // (the wedge on the outside of a bend where one road ends and the next begins)
  for (const { P, cls, r } of roadJoins(world)) {
    const c = add(`${Math.floor(P[0] / CH)},${Math.floor(P[1] / CH)}`), base = c.pos.length / 3, n = P.length / 2;
    for (let i = 0; i < P.length; i += 2) { c.pos.push(P[i], LIFT[cls] - 0.002 + (TR ? lifted(TR, P[i], P[i + 1]) : 0), P[i + 1]); c.road.push(P[i] + P[i + 1], 0, cls + 16 * roadSurface(world, r[0], r[3], r[2]), r[1] / 10); c.lane.push(...NO_LANE); c.kerb.push(-127, -127); }
    for (let i = 2; i < n; i++) c.idx.push(base, base + i, base + i - 1);
  }
  drawWalks(world, add, CH, TR);
  // Brick streets' parking lanes. StreetLife lays an asphalt strip with stall ticks over each kerbside parking lane (from
  // hw - 0.12 to hw + 2.0 out from the centre line, at 0.036 m); on a brick street the lane is brick like the rest. A
  // brick strip (surface 3: no wheel tracks, no kerb band) goes over it, 3.4 cm higher so it wins the depth test out to
  // StreetLife's range, in the street's own terms (along from the street's start, across in metres from its centre
  // line), so the bond runs on from the carriageway without a seam. It starts 0.25 m inside the carriageway to cover
  // the ribbon's pale edge band there.
  {
    const S = world.street, sfC = new Map();
    if (S && S.curbs) for (let i = 0; i < S.curbs.length; i += 5) {
      if (!S.curbs[i + 4]) continue;
      const ri = S.curbs[i], r = world.roads[ri]; if (!r || r[0] > 1) continue;
      let sf = sfC.get(ri); if (sf === undefined) sfC.set(ri, sf = roadSurface(world, r[0], r[3], r[2]));
      if (sf !== 1) continue;
      const side = S.curbs[i + 1], s0 = S.curbs[i + 2] / 10, s1 = S.curbs[i + 3] / 10, hw = r[1] / 20;
      const pts = densify(TR, subLine(ring(r[2]), s0, s1)); if (pts.length < 2) continue;
      brickLane(add(`${Math.floor(pts[0][0] / CH)},${Math.floor(pts[0][1] / CH)}`), pts, s0, hw, side, TR);
    }
  }
  // painted stall rows on the concrete lots (class 13: only the white lines are drawn)
  // (on surface 1 of that class: the same on asphalt, for every lot no module dresses)
  for (const [rows, k] of [[LOT_ROWS, 13], [plainLots(world), 13 + 16]]) for (const [x0, z0, x1, z1, d] of rows) {
    const pts = densify(TR, [[x0, z0], [x1, z1]]); if (pts.length < 2) continue;
    ribbon(add(`${Math.floor(x0 / CH)},${Math.floor(z0 / CH)}`), pts, d / 2, k, RIBBON.lot, TR);
  }
  const creek = creekChannel(world), eastW = new Set(creekCuts(world).map(c => c.wi));
  for (const [wi, [wdm, flat]] of world.water.entries()) {
    if ((creek && wi === creek.waterLine) || eastW.has(wi)) continue;   // drawn sunken in its channel by the creek landmark
    const pts = densify(TR, ring(flat)); if (pts.length < 2) continue;
    const c = add('water'); ribbon(c, pts, Math.max(1.5, wdm / 20), 9, RIBBON.water, TR);
  }
  for (const flat of world.rail) {
    const pts = densify(TR, ring(flat)); if (pts.length < 2) continue;
    const c = add(`${Math.floor(pts[0][0] / CH)},${Math.floor(pts[0][1] / CH)}`); ribbon(c, pts, 1.6, 10, RIBBON.rail, TR);
  }
  return chunks;
}
function roadShapes(chunks, TR) {
  const mat = roadMaterial();
  const wmat = waterMaterial();
  const group = new THREE.Group(), KM = new Map(); group.name = 'roads';
  for (const key of [...chunks.keys()]) {
    const c = chunks.get(key); chunks.delete(key);
    if (TR) settle(c, TR);
    const geo = new THREE.BufferGeometry();
    packStreet(c, geo);
    if (key === 'water') { const up = new Int8Array(geo.attributes.position.count * 4); for (let i = 1; i < up.length; i += 4) up[i] = 127; geo.setAttribute('normal', new THREE.BufferAttribute(up, 4, true)); }   // (its material asks)
    geo.computeBoundingSphere();
    // (pieces of the same kilometre in a group, which can sit out a frame as one: occlude.js)
    for (const p of key === 'water' ? [{ geo }] : pieces(geo, 250, 12000)) {
      const m = new THREE.Mesh(p.geo, key === 'water' ? wmat : mat);
      m.receiveShadow = true; m.name = 'roads:' + key; if (key !== 'water') m.renderOrder = LAST.roads;
      const s = p.x0 === undefined ? '' : Math.floor((p.x0 + p.x1) / 2000) + ',' + Math.floor((p.z0 + p.z1) / 2000); if (!s) { group.add(m); continue; }
      const k = KM.get(s); if (k) k.add(m); else { const q = new THREE.Group(); q.name = 'roads'; q.add(m); KM.set(s, q); group.add(q); }
    }
  }
  return group;
}

// A chunk's lists into its geometry, 32 bytes a corner (they are the largest shapes in the game). Corners alike to 2 mm
// in place and in all they say about the street are one: tiles and cut pieces each come with corners of their own.
//   position   aRun: metres along, and the lane's length (or a slab's seed)   no normal: the material says up
//   aSide: across x 8192, width x 256, lane code, flags x 64 + class          aKerb: the two kerb bands, -127..127
// (STREET_IN, in the material, reads them back)
function packStreet(c, geo) {
  const n = c.pos.length / 3, P = c.pos.a, R = c.road.a, L = c.lane.a, K = c.kerb.a, W = 7, q = new Int32Array(n * W), to = new Uint32Array(n);
  let bits = 1; while (1 << bits < n * 2) bits++;
  const slot = new Int32Array(1 << bits).fill(-1), mask = (1 << bits) - 1; let w = 0;
  for (let i = 0; i < n; i++) {
    const o = w * W;
    q[o] = Math.round(P[3 * i] * 500); q[o + 1] = Math.round(P[3 * i + 2] * 500); q[o + 2] = Math.round(R[4 * i] * 100); q[o + 3] = Math.round(L[3 * i + 1] * 100);
    q[o + 4] = Math.round(R[4 * i + 1] * 8192) << 16 | Math.round(R[4 * i + 3] * 256); q[o + 5] = L[3 * i] << 16 | L[3 * i + 2] * 64 + R[4 * i + 2]; q[o + 6] = K[2 * i] << 8 | K[2 * i + 1] & 255;
    let h = 0; for (let s = 0; s < W; s++) h = Math.imul(h ^ q[o + s], 0x9E3779B1) ^ h >>> 15;
    for (h &= mask; ; h = h + 1 & mask) {
      const j = slot[h]; if (j < 0) { slot[h] = w; break; }
      let s = 0; while (s < W && q[j * W + s] === q[o + s]) s++;
      if (s === W) { to[i] = j; h = -1; break; }
    }
    if (h < 0) continue;
    to[i] = w;
    for (let s = 0; s < 3; s++) P[3 * w + s] = P[3 * i + s];
    R[2 * w] = R[4 * i]; R[2 * w + 1] = L[3 * i + 1];
    K[2 * w] = K[2 * i]; K[2 * w + 1] = K[2 * i + 1]; w++;
  }
  const side = new Int16Array(w * 4), kerb = new Int8Array(w * 4), I = c.idx, A = I.a; let m = 0;
  for (let i = 0; i < w; i++) {
    const a = q[i * W + 4], b = q[i * W + 5]; side[4 * i] = a >> 16; side[4 * i + 1] = a; side[4 * i + 2] = b >> 16; side[4 * i + 3] = b;
    kerb[4 * i] = K[2 * i]; kerb[4 * i + 1] = K[2 * i + 1];
  }
  for (let i = 0; i < I.length; i += 3) { const a = to[A[i]], b = to[A[i + 1]], d = to[A[i + 2]]; if (a !== b && b !== d && d !== a) { A[m] = a; A[m + 1] = b; A[m + 2] = d; m += 3; } }
  I.length = m; c.pos.length = 3 * w; c.road.length = 2 * w; c.lane.done(); c.kerb.done();
  geo.setAttribute('position', new THREE.BufferAttribute(c.pos.done(), 3)); geo.setAttribute('aRun', new THREE.BufferAttribute(c.road.done(), 2));
  geo.setAttribute('aSide', new THREE.BufferAttribute(side, 4)); geo.setAttribute('aKerb', new THREE.BufferAttribute(kerb, 4, true));
  geo.setIndex(new THREE.BufferAttribute(indexOf(I, w), 1));
}
const STREET_IN = /* glsl */`attribute vec2 aRun; attribute vec4 aSide; attribute vec4 aKerb; varying vec4 vRoad; varying vec3 vLane; varying vec2 vKerb;
void streetIn() { float f = floor(aSide.w / 64.0); vRoad = vec4(aRun.x, aSide.x / 8192.0, aSide.w - f * 64.0, aSide.y / 256.0); vLane = vec3(aSide.z, aRun.y, f); vKerb = aKerb.xy; }`;

// The last word on the ribbons: each is laid in rows and columns of its own, and between those the drawn land folds. A
// triangle that the land would come within 8 mm of between its corners (or that dips 8 mm, if it is paint on a street),
// or that stands more than 6 cm clear of it, is cut along the folds (drape). So no lawn shows through a street, and
// next to no street through a crosswalk. Most of the campus is so even that a look at its folds is enough (foldsOf).
function settle(c, TR) {
  const k = TR.k || 1, D = TR.dx, F = foldsOf(TR), { lies } = landOf(TR), NX = TR.nx, NZ = TR.nz, X0 = TR.x0 + D / 2, Z0 = TR.z0 + D / 2, { pos, road, lane, kerb } = c, idx = c.idx.a, n = c.idx.length, out = new Nums(Uint32Array, n + 1024);
  let P3 = pos.a;
  const ALL = [[road, 4], [lane, 3], [kerb, 2]];
  let cut = 0;
  for (let t = 0; t < n; t += 3) {
    const a = idx[t], b = idx[t + 1], e = idx[t + 2], ax = P3[3 * a], az = P3[3 * a + 2], bx = P3[3 * b], bz = P3[3 * b + 2], ex = P3[3 * e], ez = P3[3 * e + 2];
    const x0 = Math.min(ax, bx, ex), x1 = Math.max(ax, bx, ex), z0 = Math.min(az, bz, ez), z1 = Math.max(az, bz, ez), L = Math.max(x1 - x0, z1 - z0);
    const i0 = Math.max(0, Math.floor((x0 - X0) / D)), i1 = Math.min(NX - 1, Math.floor((x1 - X0) / D)), j0 = Math.max(0, Math.floor((z0 - Z0) / D)), j1 = Math.min(NZ - 1, Math.floor((z1 - Z0) / D));
    const la = P3[3 * a + 1] - lifted(TR, ax, az), dip = road.a[4 * a + 2] === 8 ? 0.008 : la - 0.008;
    let f = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f = Math.max(f, F[j * NX + i]);
    // (a line of length L over a fold is off by at most a quarter of L times the change of slope; it can meet a few of them)
    if (f * k * L / (4 * D) * (1 + i1 - i0 + j1 - j0) * 1.5 < Math.min(dip, 0.02)) { out.push(a, b, e); continue; }
    const det = (bx - ax) * (ez - az) - (ex - ax) * (bz - az); if (Math.abs(det) < 4e-3) { out.push(a, b, e); continue; }
    if (L <= D * 8 && lies(ax, az, bx, bz, ex, ez, dip / k, 0.06 / k)) { out.push(a, b, e); continue; }   // (nine in ten: drape's own first question, without its lists)
    const P = []; drape(TR, ax, az, bx, bz, ex, ez, (q) => P.push(q), dip / k, 0.06 / k);
    if (P.length < 2) { out.push(a, b, e); continue; }
    cut++;
    const lb = P3[3 * b + 1] - lifted(TR, bx, bz), le = P3[3 * e + 1] - lifted(TR, ex, ez);
    for (const q of P) {
      const base = pos.length / 3;
      for (let i = 0; i < q.length; i += 2) {
        const x = q[i], z = q[i + 1], v = ((x - ax) * (ez - az) - (ex - ax) * (z - az)) / det, w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det, u = 1 - v - w;
        pos.push(x, la * u + lb * v + le * w + lifted(TR, x, z), z);
        for (const [A, S] of ALL) for (let s = 0; s < S; s++) { const f = A.a; A.push(f[S * a + s] * u + f[S * b + s] * v + f[S * e + s] * w); }
      }
      for (let i = 4; i < q.length; i += 2) out.push(base, base + i / 2 - 1, base + i / 2);
    }
    P3 = pos.a;
  }
  if (!cut) return;
  // leave out the corners no triangle has any more
  const m = pos.length / 3, to = new Int32Array(m).fill(-1), O = out.a, R4 = road.a, L3 = lane.a, K2 = kerb.a; let w = 0;
  for (let i = 0; i < out.length; i++) to[O[i]] = 0;
  for (let i = 0; i < m; i++) if (!to[i]) {
    to[i] = w;
    if (w < i) { for (let s = 0; s < 3; s++) { P3[3 * w + s] = P3[3 * i + s]; L3[3 * w + s] = L3[3 * i + s]; } for (let s = 0; s < 4; s++) R4[4 * w + s] = R4[4 * i + s]; K2[2 * w] = K2[2 * i]; K2[2 * w + 1] = K2[2 * i + 1]; }
    w++;
  }
  pos.length = 3 * w; road.length = 4 * w; lane.length = 3 * w; kerb.length = 2 * w;
  for (let i = 0; i < out.length; i++) O[i] = to[O[i]];
  c.idx = out;
}
// how far the drawn land stands over the height the picture is warped by
const lifted = (TR, x, z) => Math.max(0, gridH(TR, x, z) - TR.height(x, z)) * (TR.k || 1);
// per cell of the land grid: the sharpest fold in it or on its edges, in metres of height over one cell
function foldsOf(TR) {
  if (TR.folds) return TR.folds;
  const H = TR.h, X = TR.nx, Z = TR.nz, F = TR.folds = new Float32Array(X * Z), h = (i, j) => H[(j < 0 ? 0 : j >= Z ? Z - 1 : j) * X + (i < 0 ? 0 : i >= X ? X - 1 : i)];
  for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) {
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    F[j * X + i] = Math.max(Math.abs(a + d - b - c) * 1.42, Math.abs(h(i - 1, j) + b - 2 * a), Math.abs(a + h(i + 2, j) - 2 * b), Math.abs(h(i - 1, j + 1) + d - 2 * c), Math.abs(c + h(i + 2, j + 1) - 2 * d),
      Math.abs(h(i, j - 1) + c - 2 * a), Math.abs(a + h(i, j + 2) - 2 * c), Math.abs(h(i + 1, j - 1) + d - 2 * b), Math.abs(b + h(i + 1, j + 2) - 2 * d));
  }
  return F;
}

// The fine ground grid's own surface at (x, z): vertices on elevation texel centres, each cell split along the diagonal
// from (x0, z1) to (x1, z0) as PlaneGeometry does. Inside a cell it can sit above the bilinear height that a ribbon
// vertex gets, by up to a quarter of the cell's twist (several cm on a crowned street).
// (Asked some half a million times while the ground is laid. The same as TR.height() at each of the cell's corners, to the
// last bit: what that works out for a column and for a row is kept, which leaves the blending of four heights.)
export function gridH(TR, x, z) {
  const D = TR.dx, fx = (x - TR.x0) / D - 0.5, fz = (z - TR.z0) / D - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const G = TR.axes || (TR.axes = { c: gridAxis(TR.x0, D, TR.nx), r: gridAxis(TR.z0, D, TR.nz) }), i = gridAt(ix, TR.nx), j = gridAt(iz, TR.nz);
  const h10 = corner(TR, G, i + 1, j), h01 = corner(TR, G, i, j + 1);
  if (u + v <= 1) { const h00 = corner(TR, G, i, j); return h00 + (h10 - h00) * u + (h01 - h00) * v; }
  const h11 = corner(TR, G, i + 1, j + 1); return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
}
// per grid line -2 .. n + 2 (further out the height stays the same): the texel it lies in, and how far along
const gridAt = (i, n) => (i < -2 ? 0 : i > n ? n + 2 : i + 2);
function gridAxis(o, D, n) {
  const at = new Int32Array(n + 5), t = new Float64Array(n + 5);
  for (let k = -2; k <= n + 2; k++) { let f = (o + (k + 0.5) * D - o) / D - 0.5; f = Math.min(Math.max(f, 0), n - 1.001); at[k + 2] = f | 0; t[k + 2] = f - (f | 0); }
  return { at, t };
}
function corner(TR, G, c, r) {
  const h = TR.h, w = TR.nx, k = G.r.at[r] * w + G.c.at[c], tx = G.c.t[c], a = h[k] + (h[k + 1] - h[k]) * tx, b = h[k + w] + (h[k + w + 1] - h[k + w]) * tx;
  return a + (b - a) * G.r.t[r];
}

// Wide ribbons on terrain also get a row every half grid cell along their length: the ground grid folds between its
// samples, and a long straight span would otherwise dip under a fold mid-way and show lawn through the asphalt.
function rowsFor(TR, pts, hw, cols, lift) {
  // does the grid rise too far above a straight span between two rows? (sampled along each column line every ~1.5 m)
  const far = lift * 0.8, K = TR.k || 1;
  const over = (ax, az, bx, bz, nx, nz) => {
    let worst = 0;
    const L = Math.hypot(bx - ax, bz - az), m = Math.max(2, Math.ceil(L / 1.5));
    for (let j = 0; j <= cols; j++) {
      const ac = -1 + 2 * j / cols, ox = -nx * hw * ac, oz = -nz * hw * ac;
      const x0 = ax + ox, z0 = az + oz, x1 = bx + ox, z1 = bz + oz;
      const h0 = Math.max(gridH(TR, x0, z0), TR.height(x0, z0)), h1 = Math.max(gridH(TR, x1, z1), TR.height(x1, z1));
      for (let s = 1; s < m; s++) {
        const f = s / m, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
        worst = Math.max(worst, gridH(TR, x, z) - (h0 + (h1 - h0) * f));
        if (worst * K >= far) return true;
      }
    }
    return !(worst * K < far);
  };
  const fine = [pts[0]];
  const split = (ax, az, bx, bz, d) => {
    const L = Math.hypot(bx - ax, bz - az); if (d > 5 || L < 1.5) return;
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    if (!over(ax, az, bx, bz, nx, nz)) return;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    split(ax, az, mx, mz, d + 1); fine.push([mx, mz]); split(mx, mz, bx, bz, d + 1);
  };
  for (let i = 1; i < pts.length; i++) { split(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 0); fine.push(pts[i]); }
  return fine;
}

// A ribbon along pts, hw either side. On real terrain wide ribbons are split into columns (~2.5 m) so they follow the
// land across, and every vertex is raised by however far the ground grid sits above the bilinear height there, so the
// ground never shows through near the kerbs.
function ribbon(c, pts, hw, cls, lift, TR = null, lane = NO_LANE, along0 = 0, kerb = null) {
  const cols = TR && hw > 1.6 ? Math.ceil(hw * 2 / 2.5) : 1, S = cols + 1;
  if (cols > 1) pts = rowsFor(TR, pts, hw, cols, lift);
  // kerb bands (kerb(x, z): is that edge point on another street's asphalt). Each side's flag is +1 (band) or -1 (none)
  // at a row, and 0 on a row put in where that edge crosses onto or off another carriageway: it interpolates to the
  // right sign on either side of that row, so the band stops there sharply however long the spans around it are.
  // (pts may come back as [x, z, mask]: mask bit 1 / 2, the -across / +across edge crosses at this row.)
  if (kerb) {
    const st = (x, z, nx, nz) => (kerb(x + nx * hw, z + nz * hw) ? 1 : 0) | (kerb(x - nx * hw, z - nz * hw) ? 2 : 0);
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      let endMask = 0;
      if (L > 0.2) {
        const nx = -(bz - az) / L, nz = (bx - ax) / L, m = Math.ceil(L), at = (f) => [ax + (bx - ax) * f, az + (bz - az) * f];
        let prev = st(ax, az, nx, nz), last = 0;
        for (let s = 1; s <= m; s++) {
          const cur = st(...at(s / m), nx, nz); if (cur === prev) continue;
          let lo = (s - 1) / m, hi = s / m;
          for (let it = 0; it < 7; it++) { const mid = (lo + hi) / 2; if (st(...at(mid), nx, nz) === prev) lo = mid; else hi = mid; }
          const t = (lo + hi) / 2, mask = prev ^ cur;
          if (t * L < 0.05) { const q = out[out.length - 1]; out[out.length - 1] = [q[0], q[1], (q[2] | 0) | mask]; }
          else if ((1 - t) * L < 0.05) endMask |= mask;
          else if (t > last) { out.push([...at(t), mask]); last = t; }
          prev = cur;
        }
      }
      out.push(endMask ? [bx, bz, (pts[i][2] | 0) | endMask] : pts[i]);
    }
    pts = out;
  }
  const n = pts.length;
  const base = c.pos.length / 3;
  const k = TR ? TR.k || 1 : 0;
  let along = along0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let d0x = p[0] - a[0], d0z = p[1] - a[1], d1x = b[0] - p[0], d1z = b[1] - p[1];
    const l0 = Math.hypot(d0x, d0z) || 1, l1 = Math.hypot(d1x, d1z) || 1;
    d0x /= l0; d0z /= l0; d1x /= l1; d1z /= l1;
    if (i === 0) { d0x = d1x; d0z = d1z; } if (i === n - 1) { d1x = d0x; d1z = d0z; }
    let tx = d0x + d1x, tz = d0z + d1z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx;
    const cosHalf = Math.max(0.35, nx * -d1z + nz * d1x);
    const m = hw / cosHalf;
    if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const mk = p[2] | 0;
    const kL = mk & 1 ? 0 : kerb && kerb(p[0] + nx * m, p[1] + nz * m) ? -127 : 127, kR = mk & 2 ? 0 : kerb && kerb(p[0] - nx * m, p[1] - nz * m) ? -127 : 127;
    for (let j = 0; j < S; j++) {
      const ac = -1 + 2 * j / cols, x = p[0] - nx * m * ac, z = p[1] - nz * m * ac;
      const up = TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) * k : 0;
      c.pos.push(x, lift + up, z);
      c.road.push(along, ac, cls, hw * 2); c.lane.push(lane[0], lane[1], lane[2]); c.kerb.push(kL, kR);
    }
    if (i > 0) {
      const v0 = base + (i - 1) * S, v1 = base + i * S;
      for (let j = 0; j < cols; j++) c.idx.push(v0 + j, v1 + j, v0 + j + 1, v0 + j + 1, v1 + j, v1 + j + 1);
    }
  }
  // the material is double-sided, so winding does not matter
}

// A brick parking lane beside a brick street (see buildRoads): from hw - 0.25 to hw + 2.0 on the street's side
// (+1 left of its points), class 1 with surface 3; across is written so across * w / 2 is metres from the street's
// centre line, as on the carriageway (w = 2 * (hw + 2.4), the kerb line, so no kerb band is drawn).
function brickLane(c, pts, s0, hw, side, TR) {
  const n = pts.length, base = c.pos.length / 3, k = TR ? TR.k || 1 : 0, W = 2 * (hw + 2.4), lift = 0.07;
  let along = s0;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let d0x = p[0] - a[0], d0z = p[1] - a[1], d1x = b[0] - p[0], d1z = b[1] - p[1];
    const l0 = Math.hypot(d0x, d0z) || 1, l1 = Math.hypot(d1x, d1z) || 1;
    d0x /= l0; d0z /= l0; d1x /= l1; d1z /= l1;
    if (i === 0) { d0x = d1x; d0z = d1z; } if (i === n - 1) { d1x = d0x; d1z = d0z; }
    let tx = d0x + d1x, tz = d0z + d1z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const sc = 1 / Math.max(0.35, -tz * -d1z + tx * d1x), nx = -tz * sc, nz = tx * sc;   // left normal, mitred
    if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    for (const m of [hw - 0.25, hw + 2.0]) {
      const x = p[0] + nx * side * m, z = p[1] + nz * side * m;
      const up = TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) * k : 0;
      c.pos.push(x, lift + up, z);
      c.road.push(along, -side * m / (W / 2), 1 + 16 * 3, W); c.lane.push(-1, 0, 0); c.kerb.push(127, 127);
    }
    if (i > 0) { const v0 = base + (i - 1) * 2, v1 = base + i * 2; c.idx.push(v0, v1, v0 + 1, v0 + 1, v1, v1 + 1); }
  }
}

function roadMaterial() {
  const mat = lieFlat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }));
  mat.defines = { ...mat.defines, SUN_CLOSE: '' };   // (not in the sun's map itself: asked half a metre up, a car's shadow lay beside its place and missed the bay lines)
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; texUniforms(shader); blkUniforms(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${STREET_IN} varying vec3 vRW;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n streetIn(); vRW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying vec4 vRoad; varying vec3 vLane; varying vec2 vKerb; varying vec3 vRW; ${GLSL_NOISE} ${GLSL_WEATHER} ${GLSL_TEX}
      ${GLSL_LANES} ${GLSL_BLK} ${GLSL_BLK_ROAD}
      const vec3 CONC = vec3(0.385, 0.362, 0.324);   // a concrete walk
      float cut(float a, float period) { return lcov((fract(a / period) - 0.5) * period, 0.008); }   // joints halfway between multiples of period`)
      .replace('#include <map_fragment>', `
        float along = vRoad.x, across = vRoad.y, w = vRoad.w; int kk = int(vRoad.z + 0.5);
        int sf = kk / 16, k = kk - sf * 16;     // class, and the street's surface (0 asphalt, 1 brick, 2 concrete)
        float ax = abs(across) * w * 0.5;      // metres from centre line
        float edge = w * 0.5 - ax;             // metres from edge
        bool kerbOn = (across < 0.0 ? vKerb.x : vKerb.y) > 0.0;   // off where this edge lies on another street
        vec3 c, c0 = vec3(0.0), pC = vec3(0.7, 0.7, 0.67); float rr = 0.9, pM = 0.0;
        float fw = fwidth(along);
        float aa = 1.0 - smoothstep(0.05, 0.25, fw);
        if (k <= 2 && (sf == 1 || sf == 3)) {
          // brick pavers in running bond, each course laid across the street (0.1 x 0.21 m), in sand joints: a muted
          // red-brown with darker purple and paler orange bricks among them, fading to their mean colour with distance
          float u = along / 0.1, cu = floor(u);
          float v = across * w * 0.5 / 0.21 + 0.5 * mod(cu, 2.0), cv = floor(v);
          float h = hash12(vec2(cu, cv) + 0.37);
          vec3 bc = h < 0.62 ? mix(vec3(0.17, 0.062, 0.04), vec3(0.25, 0.098, 0.058), h / 0.62) : mix(vec3(0.25, 0.098, 0.058), vec3(0.115, 0.05, 0.042), (h - 0.62) / 0.38);
          vec2 f = abs(fract(vec2(u, v)) - 0.5);
          float jt = max(smoothstep(0.38, 0.47, f.x), smoothstep(0.44, 0.485, f.y));
          float pat = 1.0 - smoothstep(0.012, 0.05, fw);
          c = mix(vec3(0.175, 0.07, 0.047), mix(bc, vec3(0.07, 0.058, 0.05), jt * 0.85), pat);
          c *= 0.84 + 0.28 * fbm3(vRW.xz * 0.3);
          // worn wheel tracks: smoother and greyer
          if (sf == 1) {
            float trk = 1.0 - smoothstep(0.35, 0.8, abs(abs(ax - w * 0.25) - 0.9));
            c = mix(c, c * vec3(1.06, 0.96, 0.92), 0.35 * trk);
            if (k <= 1 && edge < 0.18 && kerbOn) { c = vec3(0.42, 0.40, 0.36); }   // curb
          }
          rr = 0.82;
        } else if (k <= 2 && sf == 2) {
          // concrete drive: pale slabs, a joint down the middle and across every 4.5 m
          c = vec3(0.4, 0.385, 0.35) * (0.9 + 0.14 * fbm3(vRW.xz * 0.4));
          c *= 1.0 - 0.4 * max(cut(along, 4.5), lcov(ax, 0.012));
          c *= 1.0 - 0.2 * smoothstep(0.62, 0.8, fbm3(vRW.xz * 0.5 + 13.0));
          rr = 0.86;
        } else if (k <= 2) {
          c = k == 2 ? vec3(0.085, 0.085, 0.088) : vec3(0.062, 0.062, 0.066);
          c *= 0.85 + 0.3 * fbm3(vRW.xz * 0.4);
          c *= 0.9 + 0.15 * nz(vRW.xz * 9.0);
          // patched cracks / tar seams
          float seam = smoothstep(0.92, 0.97, nzs(vRW.xz * 0.9)); c *= 1.0 - 0.25 * seam;
          c0 = c; if (vLane.x > 0.5) c = paintLanes(c, along, across, w, vLane, vRW.xz); pM = clamp((c.r - c0.r) / 0.5, 0.0, 1.0); if (c.b < c.r * 0.6) pC = vec3(0.68, 0.43, 0.05);
          if (k <= 1 && edge < 0.18 && kerbOn) { c = vec3(0.42, 0.40, 0.36); }   // curb
          rr = 0.92;
        } else if (k == 13) {
          // a lot's stall row: a white line every 2.7 m across its depth (ends 0.25 m short); the lot shows between
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          float paint = clamp(lcov((fract(along / 2.7 + 0.5) - 0.5) * 2.7, 0.05) * step(0.25, edge), 0.0, 1.0);
          if (paint < (sf == 0 ? 0.01 : 0.06)) discard;
          c = mix(sf == 0 ? vec3(0.4, 0.385, 0.35) : vec3(0.1), vec3(0.74, 0.74, 0.72) * wear, paint * 0.9);
          rr = 0.8;
        } else if (k == 15) {
          c = CONC * (0.92 + 0.15 * fbm3(vRW.xz * 1.5)) * (1.0 - 0.45 * cut(along, 3.0));   // the rim of an asphalt lot or drive
        } else if (k == 14) {
          // a street tree's pit: bark mulch in a steel edge
          float e = min(edge, w * 0.5 - abs(along));
          c = e < 0.05 ? vec3(0.1, 0.1, 0.1) : mix(vec3(0.075, 0.045, 0.028), vec3(0.17, 0.105, 0.065), hash12(floor(vRW.xz / vec2(0.055, 0.03)) + floor(nz(vRW.xz * 4.0) * 6.0))) * (0.8 + 0.4 * nz(vRW.xz * 6.0));
          rr = 0.95;
        } else if (k == 3) {
          c = vec3(0.44, 0.40, 0.35);
          vec2 pv = fract(vRW.xz / vec2(0.5, 0.25)); float j = max(1.0 - smoothstep(0.0, 0.07, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y));
          c *= 1.0 - 0.2 * j * aa;
        } else if (k == 4 || k == 6) {
          // concrete slabs 1.5 m long, each poured a shade apart, a sawn joint between them and one along the edge (which
          // is also the seam where another walk meets this one); a wide walk has joints lengthwise too
          float slab = hash12(vec2(floor(along / 1.5 + 0.5), vLane.y * 91.0)), n = max(1.0, floor(w / 1.7));
          c = CONC * (0.95 + 0.1 * slab) * (0.9 + 0.15 * fbm3(vRW.xz * 1.5));
          c *= 1.0 - 0.42 * max(cut(along, 1.5), max(lcov(edge, 0.014), n > 1.5 ? cut(across * w * 0.5 + w * 0.5 * (n - 1.0) / n + w, w / n) * step(0.1, edge) : 0.0));
        } else if (k == 11) {
          // storefront apron: scored concrete squares, a band of brick pavers along the kerb with the street trees in it
          float ke = across > 0.0 ? edge : w - edge;   // from the kerb
          c = CONC * (0.95 + 0.1 * hash12(floor(vec2(along, ke - 1.1) / 1.5 + 0.5) + 7.0)) * (0.9 + 0.15 * fbm3(vRW.xz * 1.5));
          c *= 1.0 - 0.42 * max(cut(along, 1.5), cut(ke - 1.1, 1.5));
          if (across > 0.0 && ke < 1.1 && w > 3.2) {
            vec2 pv = fract(vec2(along / 0.2, ke / 0.1)); float j = max(1.0 - smoothstep(0.0, 0.08, pv.x), 1.0 - smoothstep(0.0, 0.12, pv.y));
            c = vec3(0.34, 0.17, 0.12) * (0.85 + 0.3 * hash12(floor(vec2(along / 0.2, ke / 0.1)))) * (1.0 - 0.3 * j * aa);
            if (ke > 1.0 || ke < 0.15) c = vec3(0.45, 0.43, 0.4);
          }
        } else if (k == 5) {
          // a street's cycle track: asphalt, white edge lines and a stencilled bike and arrow every 40 m (each way on a
          // two-way track, with its dashed yellow centre line)
          c = vec3(0.075, 0.075, 0.078) * (0.9 + 0.2 * fbm3(vRW.xz * 0.5));
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          bool two = w > 1.9;
          float pW = lcov(edge - 0.12, 0.05);
          float pY = two ? lcov(ax, 0.05) * dashCov(along, 4.0, 2.0) : 0.0;
          float lw = two ? w * 0.5 : w, sc = clamp(lw / 1.5, 0.55, 1.0);
          float v = two ? (across > 0.0 ? ax - lw * 0.5 : lw * 0.5 - ax) : across * w * 0.5;
          float u = mod(along - (two && across > 0.0 ? 20.0 : 0.0), 40.0) - 4.0;
          float dir = two && across > 0.0 ? -1.0 : 1.0;
          if (abs(u) < 4.0) pW += max(bikeGlyph(vec2(u * dir + 1.0, -v * dir) / (0.8 * sc) + vec2(0.0, -0.38)), arrowGlyph(vec2(u * dir - 1.8, v * dir) / (0.8 * sc)));
          c = mix(c, vec3(0.66, 0.46, 0.07) * wear, clamp(pY, 0.0, 1.0) * 0.9 * aa);
          c = mix(c, vec3(0.74, 0.74, 0.72) * wear, clamp(pW, 0.0, 1.0) * 0.88 * aa);
          pM = clamp(max(pW, pY), 0.0, 1.0); if (pY > pW) pC = vec3(0.68, 0.43, 0.05);
        } else if (k == 12) {
          // a bike path across campus: weathered, lighter asphalt with soft worn edges, no road paint
          c = vec3(0.17, 0.168, 0.162) * (0.88 + 0.22 * fbm3(vRW.xz * 0.35));
          c *= 0.94 + 0.1 * nz(vRW.xz * 6.0);
          c *= 0.82 + 0.18 * smoothstep(0.0, 0.35, edge);
          float seam = smoothstep(0.93, 0.98, nzs(vRW.xz * 0.7)); c *= 1.0 - 0.18 * seam;
        } else if (k == 7) {
          c = vec3(0.36, 0.31, 0.24) * (0.85 + 0.3 * nz(vRW.xz * 7.0));
        } else if (k == 8) {
          // crosswalk: ladder bars (parallel to traffic), or two transverse lines along its edges; no ribbon colour of
          // its own, so it lies on whatever asphalt is under it
          c = vec3(0.07) * (0.85 + 0.3 * fbm3(vRW.xz * 0.4));
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          // (style 3: a bike path's crossing, dashed edge lines)
          float paint = vLane.z > 2.5 ? lcov(edge - 0.12, 0.07) * dashCov(along, 1.2, 0.6)
                      : vLane.z > 1.5 ? lcov(edge - 0.22, 0.15)
                                      : lcov((fract(ax / 0.9) - 0.5) * 0.9, 0.22) * step(0.3, edge);
          if ((vLane.z > 1.5 || vLane.y > 0.5) && paint < 0.01) discard;   // two-line style, or on bricks: the street shows through
          c = mix(c, vec3(0.74, 0.74, 0.72) * wear, paint * 0.9); pM = paint;
        } else {
          // rail bed: ballast with two steel rails
          c = vec3(0.24, 0.22, 0.2) * (0.8 + 0.4 * nz(vRW.xz * 12.0));
          float tie = step(0.6, fract(along / 0.6));
          if (ax < 1.3) c = mix(c, vec3(0.2, 0.15, 0.1), tie * 0.8 * aa);
          if (abs(ax - 0.72) < 0.05) { c = vec3(0.35, 0.33, 0.32); rr = 0.4; }
        }
        // photo grain and relief: asphalt on streets and drives, cast concrete on walks
        vec3 rN = vec3(0.0);
        if (uTexOn > 0.001 && sf != 1 && sf != 3 && (k <= 2 || k == 5 || k == 12 || k == 4 || k == 6 || k == 11 || k == 15)) {
          bool asph = (k <= 2 && sf == 0) || k == 5 || k == 12;
          int L = asph ? 5 : 4;
          float tk = uTexOn * (asph ? 1.0 : 0.75);
          vec3 d = texDetail(vRW.xz, L);
          vec4 nr = texNR(vRW.xz, L);
          bool paint = asph && dot(c, vec3(0.33)) > 0.2;      // lane paint and curbs keep their colour, gain the grain
          c *= mix(vec3(1.0), paint ? mix(vec3(1.0), d, 0.4) : d, tk);
          rr = mix(rr, 0.6 + 0.4 * nr.w, tk);
          rN = vec3(nr.x, 0.0, -nr.y) * tk * (asph ? 0.9 : 0.6);
        }
        #ifdef RICH
        float rich = richAt(vRW.xz) * uBlkOn;
        if (rich > 0.001) {
          vec3 qc = c, qn = rN; float qr = rr, s = across * w * 0.5; bool curb = k <= 1 && edge < 0.18 && kerbOn;
          float jl = abs(fract(along / 1.5) - 0.5) * 1.5;
          if ((k <= 2 && sf == 0 || k == 5 || k == 8) && !curb) richAsphalt(vRW.xz, along, k == 8 ? edge : s, k <= 1 && kerbOn ? edge - 0.18 : 9.0, pM, pC, qc, qr, qn);
          else if (k == 4 || k == 6 || k == 15 || curb) {
            float n = max(1.0, floor(w / 1.7)), wj = w / n; float jc = curb ? 9.0 : min(edge, n > 1.5 ? abs(fract((s + w * 0.5 * (n - 1.0) / n + w) / wj) - 0.5) * wj : 9.0);
            qc = CONC * (curb ? 1.12 : 1.0); richWalk(vRW.xz, min(jl, jc), floor(along / 1.5 + 0.5) + 17.0 * floor((s + w) / wj) + vLane.y * 91.0, 9.0, qc, qr, qn);
          } else if (k == 11) {
            float ke = across > 0.0 ? edge : w - edge; qc = CONC;
            if (across > 0.0 && ke < 1.1 && w > 3.2 && ke > 0.15 && ke < 1.0) richPavers(vec2(along, ke), vRW.xz, qc, qr, qn);
            else richWalk(vRW.xz, min(jl, min(abs(fract((ke - 1.1) / 1.5) - 0.5) * 1.5, ke < 1.1 ? min(abs(ke - 1.05), 1.0) + 0.05 : 9.0)), floor(along / 1.5 + 0.5) + 17.0 * floor((ke - 1.1) / 1.5 + 0.5), w - ke, qc, qr, qn);
          }
          c = mix(c, qc, rich); rr = mix(rr, qr, rich); rN = mix(rN, qn, rich);
        }
        #endif
        // plowed streets keep snow at the curbs; sidewalks are shovelled down the middle
        float cover = k <= 2 ? 0.25 + 0.7 * (1.0 - smoothstep(0.0, 1.4, edge)) : (k == 4 || k == 6 || k == 11 || k == 12) ? 0.35 + 0.5 * (1.0 - smoothstep(0.0, 0.5, edge)) : k == 8 ? 0.3 : 0.9;
        c = weatherSurface(c, rr, vRW.xz, 1.0, cover);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * rN);');
  });
  return mat;
}
