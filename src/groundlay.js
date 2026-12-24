// How the ground is laid: the walks and kerbs put right, every street, walk, lot and paved area as flat arrays of corners.
// Only numbers here, no three.js, so the same code runs in three places: tools/build.mjs works out once and for all what
// the map file can carry (prepareGround), a background thread lays the rest while the page builds other things
// (ground-worker.js), and the page itself does it where there is no such thread. ground.js makes the pictures of it.
import { Nums, indexOf } from './nums.js';
import { ring } from './ring.js';
import { plainLots } from './lots.js';
import { creekChannel, creekCuts } from './creek.js';
import { RIBBON, ROAD_LIFT, GROUND } from './layers.js';
import { roadJoins, streetIndex, subLine, cutWalks, strips, triangles, trimKerbs, runStrips, roadLine, onto, hull, Cells, box, area } from './paving.js';
import { triangulate } from './triangulate.js';
import { order, bounds } from './cut.js';

// ---------------------------------------------------------------- all of it, step by step
// What is worked out from the map before anything reads it: walks added, kerbs and parking put right, trees off the walks,
// where shop pavements and the plain lots' bays run. The built game's map comes with this done (world._laid).
export function prepareGround(world) {
  if (world._laid) return;
  const S = world.street, mm = (list, q) => { for (let i = 0; list && i < list.length; i++) list[i] = Math.round(list[i] * q) / q; };   // (whole millimetres: a third of the bytes)
  addMissingWalks(world); fixKerbParking(world);
  if (S) { mm(S.curbs, 100); for (const p of Object.values(S.turns || {})) mm(p, 1000); }
  mm(world._corners, 100);   // (decimetres)
  settleTrees(world); creekChannel(world); creekCuts(world);
  for (const p of world._pits) mm(p, 1e4);
  for (const p of plainLots(world)) mm(p, 1000);
  for (const a of storefrontAprons(world)) { mm(a.a, 1000); mm(a.b, 1000); a.nx = Math.round(a.nx * 1e5) / 1e5; a.nz = Math.round(a.nz * 1e5) / 1e5; a.d = Math.round(a.d * 1000) / 1000; mm(a.flat, 100); if (a.parts) for (const p of a.parts) for (const l of p) if (Array.isArray(l)) (Array.isArray(l[0]) ? l : [l]).forEach(v => mm(v, 1e5)); }
  world._walks = world._streets = null;   // (worked out again from what the map now says, so that it comes out the same wherever this was done)
  world._laid = 1;
}
// The shapes themselves, one at a time, those around `near` ([x, z]) first:
//   { areas: { paved, water } }   { paved: { xz, from } or null }   { road: '<chunk>', shape, cut }   (cut.js: order)
//   { reach: metres around `near` within which that is all }
// skip: numbers of the areas another module draws (courts.js); want(): { near, paved } once it is known; beat(): still at it.
export function* layGround(world, TR, skip, want, beat = () => {}) {
  prepareGround(world); beat();
  yield { areas: shapeAreas(world, TR, skip) }; beat();
  const lay = ribbonsOf(world, TR, beat); walkTiles(world); beat();
  yield null;   // (a moment for want() to be known)
  const { near = [0, 0], paved = false } = want();
  yield { paved: paved ? packPaved(world) : null }; beat();
  const D = new Map(), far = (key) => { let d = D.get(key); if (d === undefined) { const [i, j] = key.split(',').map(Number); D.set(key, d = key === 'water' ? -1 : Math.hypot((i + 0.5) * CH - near[0], (j + 0.5) * CH - near[1])); } return d; };
  // (twice over the map: the squares the title waits for come sooner that way than with all of them laid first)
  for (const ring of [(d) => d < FIRST_R, (d) => d >= FIRST_R]) {
    const chunks = lay((key) => ring(far(key)));
    if (ring(1e9)) world._walks = world._kerbRuns = world._streets = null;   // (only needed to build)
    for (const key of [...chunks.keys()].sort((a, b) => far(a) - far(b))) {
      const c = chunks.get(key), dist = far(key); chunks.delete(key);
      if (TR) settle(c, TR);
      const shape = packStreet(c), cut = key === 'water' ? null : order(shape.position, shape.index, 250, 12000);
      if (cut && cut.index) shape.index = cut.index;
      yield { road: key, far: dist, shape, cut, bounds: bounds(shape.position) };
    }
    if (!ring(1e9)) yield { reach: FIRST_R - CH / 1.4 };
  }
}
const CH = 500;   // metres: the streets come in squares of this size
export const STREETS_R = 900, FIRST_R = STREETS_R + 400;   // how far around the start they are there when the title comes up (main.js); squares whose middle is within FIRST_R are laid first

// ---------------------------------------------------------------- polygon areas (paved / water / courts)
export const AREA_KIND = { parking: 0, plaza: 1, court: 2, track: 3, water: 4, playground: 5, sand: 6, pitch: 7, site: 8, concrete: 9 };
function shapeAreas(world, TR, skip) {
  const pos = new Nums(Float32Array, 65536), aCls = new Nums(Float32Array, 65536), index = new Nums(Uint32Array, 65536), wpos = [];
  const creek = creekChannel(world), eastA = new Set(creekCuts(world).map(c => c.ai));
  for (const [ai, ar] of world.areas.entries()) {
    let [cls, oFlat, holes] = ar;
    if (!(cls in AREA_KIND) || (creek && ai === creek.waterArea) || eastA.has(ai) || skip.has(ai)) continue;
    const sk = sandKind(world, ar); if (sk === 'lawn') continue; if (sk === 'site') cls = 'site';
    if (cls === 'parking' && CONCRETE_LOTS.has(world.names[ar[3]])) cls = 'concrete';
    let T; try { T = triangulate(ring(oFlat), holes.map(ring)); } catch (e) { continue; }
    const kind = AREA_KIND[cls];
    for (let t = 0; t < T.tris.length; t += 3) {
      const a = T.all[T.tris[t + 2]], b = T.all[T.tris[t + 1]], c = T.all[T.tris[t]];   // reversed: face up
      if (cls === 'water') { wpos.push(a[0], 0.025, a[1], b[0], 0.025, b[1], c[0], 0.025, c[1]); continue; }   // ponds are level in the data
      const emit = (P) => {
        const v = pos.length / 3;
        for (let i = 0; i < P.length; i += 2) { const x = P[i], z = P[i + 1]; pos.push(x, GROUND.under + (TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) : 0), z); aCls.push(kind); }
        for (let i = 2; i < P.length / 2; i++) if (Math.abs((P[2 * i - 2] - P[0]) * (P[2 * i + 1] - P[1]) - (P[2 * i] - P[0]) * (P[2 * i - 1] - P[1])) > 1e-4) index.push(v, v + i - 1, v + i);
      };
      if (TR) drape(TR, a[0], a[1], b[0], b[1], c[0], c[1], emit); else emit([a[0], a[1], b[0], b[1], c[0], c[1]]);
    }
  }
  const n = aCls.length, position = pos.done();
  return { paved: n ? { position, aCls: aCls.done(), index: indexOf(index, n), bounds: bounds(position) } : null, water: wpos.length ? new Float32Array(wpos) : null };
}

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
export const CONCRETE_LOTS = new Set(['E19']);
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
    // (h written out, without its clamps where the whole triangle is well inside the map: a fifth of all the laying is this loop)
    if (Math.min(x0, bx, cx) > X0 + D && Math.min(z0, bz, cz) > Z0 + D && Math.max(x0, bx, cx) < X0 + D * (NX - 3) && Math.max(z0, bz, cz) < Z0 + D * (NZ - 3)) {
      for (let j = 0; j <= n; j++) {
        const u = j / n, xu = bx * u, zu = bz * u, hu = hb * u;
        for (let k = 0; k <= n - j; k++) {
          const v = k / n, w = 1 - u - v; let p = (x0 * w + xu + cx * v - X0) / D, q = (z0 * w + zu + cz * v - Z0) / D;
          const c = p | 0, i = (q | 0) * NX + c, a = H[i], b = H[i + 1], e = H[i + NX], f = H[i + NX + 1]; q -= q | 0; p -= c;
          const s = a + (b - a) * p + (e - a) * q, m = s + (a - b - e + f) * p * q, g = p + q <= 1 ? s : f + (e - f) * (1 - p) + (b - f) * (1 - q), d = (g > m ? g : m) - (h0 * w + hu + hc * v);
          if (d > under || d < -over) return false;
        }
      }
      return true;
    }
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
function drawWalks(world, add, at, TR) {
  const { segs, tiles, aprons } = walkTiles(world), k = TR ? TR.k || 1 : 0, bends = new Map();
  for (const t of [...tiles, ...aprons]) {
    const s = t.s || segs[t.g], key = at(s.ax, s.az); if (!key) continue;   // (by where the walk's straight starts)
    const o = s.ax * s.tx + s.az * s.tz, lift = WALK_LIFT[s.cls], seed = (s.c * 0.618034) % 1;
    const c = add(key);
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
    const key = at(x, z); if (!key) continue;
    const c = add(key), base = c.pos.length / 3;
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

// All of them, or the squares `only` says yes to (called again for the others: what is worked out for all is kept).
export function layRibbons(world, TR, beat = () => {}, only = () => true) { return ribbonsOf(world, TR, beat)(only); }
function ribbonsOf(world, TR, beat) {
  let chunks = null, only = null;
  const at = (x, z) => { const key = `${Math.floor(x / CH)},${Math.floor(z / CH)}`; return only(key) ? key : null; };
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
  return (which) => {
  chunks = new Map(); only = which;
  let ri = -1;
  for (const [cls, wdm, flat, nmi, code, zones] of world.roads) {
    ri++; if (!(ri & 1023)) beat();
    const raw = ring(flat);
    if (raw.length < 2) continue;
    const key = at(raw[0][0], raw[0][1]); if (!key) continue;
    const sf = roadSurface(world, cls, nmi, flat), ks = cls + 16 * sf;   // the surface rides on the class (see BRICK_STREETS)
    if (cls === 8 && allIn(NO_ZEBRA, raw)) continue;
    const hw = wdm / 20;
    const c = add(key);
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
    const key = at(P[0], P[1]); if (!key) continue;
    const c = add(key), base = c.pos.length / 3, n = P.length / 2;
    for (let i = 0; i < P.length; i += 2) { c.pos.push(P[i], LIFT[cls] - 0.002 + (TR ? lifted(TR, P[i], P[i + 1]) : 0), P[i + 1]); c.road.push(P[i] + P[i + 1], 0, cls + 16 * roadSurface(world, r[0], r[3], r[2]), r[1] / 10); c.lane.push(...NO_LANE); c.kerb.push(-127, -127); }
    for (let i = 2; i < n; i++) c.idx.push(base, base + i, base + i - 1);
  }
  beat(); walkTiles(world); beat(); drawWalks(world, add, at, TR); beat();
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
      const line = subLine(ring(r[2]), s0, s1), key = line.length > 1 && at(line[0][0], line[0][1]); if (!key) continue;
      brickLane(add(key), densify(TR, line), s0, hw, side, TR);
    }
  }
  // painted stall rows on the concrete lots (class 13: only the white lines are drawn)
  // (on surface 1 of that class: the same on asphalt, for every lot no module dresses)
  for (const [rows, k] of [[LOT_ROWS, 13], [plainLots(world), 13 + 16]]) for (const [x0, z0, x1, z1, d] of rows) {
    const key = at(x0, z0); if (!key) continue;
    ribbon(add(key), densify(TR, [[x0, z0], [x1, z1]]), d / 2, k, RIBBON.lot, TR);
  }
  const creek = creekChannel(world), eastW = new Set(creekCuts(world).map(c => c.wi));
  if (only('water')) for (const [wi, [wdm, flat]] of world.water.entries()) {
    if ((creek && wi === creek.waterLine) || eastW.has(wi)) continue;   // drawn sunken in its channel by the creek landmark
    const pts = densify(TR, ring(flat)); if (pts.length < 2) continue;
    const c = add('water'); ribbon(c, pts, Math.max(1.5, wdm / 20), 9, RIBBON.water, TR);
  }
  for (const flat of world.rail) {
    const key = flat.length >= 4 && at(flat[0] / 10, flat[1] / 10); if (!key) continue;
    ribbon(add(key), densify(TR, ring(flat)), 1.6, 10, RIBBON.rail, TR);
  }
  return chunks;
  };
}
// A chunk's lists into its shape, 32 bytes a corner (they are the largest shapes in the game). Corners alike to 2 mm
// in place and in all they say about the street are one: tiles and cut pieces each come with corners of their own.
//   position   aRun: metres along, and the lane's length (or a slab's seed)   no normal: the material says up
//   aSide: across x 8192, width x 256, lane code, flags x 64 + class          aKerb: the two kerb bands, -127..127
// (STREET_IN, in ground.js's material, reads them back)
export function packStreet(c) {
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
  return { position: c.pos.done(), aRun: c.road.done(), aSide: side, aKerb: kerb, index: indexOf(I, w) };
}
// The last word on the ribbons: each is laid in rows and columns of its own, and between those the drawn land folds. A
// triangle that the land would come within 8 mm of between its corners (or that dips 8 mm, if it is paint on a street),
// or that stands more than 6 cm clear of it, is cut along the folds (drape). So no lawn shows through a street, and
// next to no street through a crosswalk. Most of the campus is so even that a look at its folds is enough (foldsOf).
export function settle(c, TR) {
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
