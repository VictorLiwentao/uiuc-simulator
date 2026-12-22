// Which homes around campus get a door, where it is, and what each one is like (for home.js and its builders).
//
// Every apartment block, residence hall, Greek house and (within 1.3 km of the Quad) ordinary house in the map data
// gets one front door. A plain building already draws a door on its street wall (buildings.js: porch, steps, canopy),
// so that door is the one you use; a hand-modelled building (a landmark) gets its door on the wall that faces the
// nearest street or walk, clear of other buildings, roads and the doors that already exist (storefronts keep their
// own wall, or at least 4 m). Each door carries a description of its building:
//   home = { kind: 'tower' | 'walkup' | 'dorm' | 'greek' | 'house', name, bi, osm, floors, height, width, depth, area,
//            seed, roof: [x, y, z] | null (towers: a point on the real roof), sub,
//            // extras: street ('Healey St'), cross ('Third St'), letters ('ΚΑΘ', Greek houses), wall (m, the door
//            // wall's own length), landmark (true when the building is hand-modelled outdoors), face (door score) }
// Heights and storeys come from the baked roof map where the building is hand-modelled (the map data's heights are
// often wrong for the towers), and from a short table of the famous ones (KNOWN, FLOORS_BY_NAME).
// Names: the map's own name where it has one, a few fixed here from the landmark modules (KNOWN), otherwise an
// honest generic one from the street the door faces ("Apartments on Healey St").
// Outdoors (drawDoors): door kits on the hand-modelled buildings and lawn signs for named places, a few draw calls.
//
// doors() runs once at load (about 100 ms): roads, buildings and doors are looked up through 32 m grids.

import { geometryView } from '../pool.js';
import { doorwayNear } from '../landmarks/door-kit.js';

const CELL = 32, OFF = 4096;
const key = (gx, gz) => (gx + OFF) * 8192 + (gz + OFF);

// ---------------------------------------------------------------- what we know beyond the map data
// osm id -> { name, floors, sub, kind, face (a word of the street its entrance is on), at: [x, z] (the entrance, snapped
// onto the footprint), door: [x, z, nx, nz] (the exact entrance and outward normal, not snapped: the foot of a modelled
// stair or terrace), drawn: true (the landmark model draws that doorway, so no door kit goes on it) }
// The Green Street towers with shops along the front have their lobby between the shops, under the building's name:
// at: is that lobby door (checked against the models and outside screenshots).
const KNOWN = {
  // Green Street high-rises (src/landmarks/campustown.js, campustown-more.js)
  w207763577: { name: '309 Green', floors: 24, sub: 'luxury' },
  w524297877: { name: 'HERE Champaign', floors: 27, sub: 'luxury' },
  w618401365: { name: 'Skyline Tower', floors: 14, sub: 'luxury' },
  w275389712: { name: 'The Dean', floors: 17, sub: 'luxury' },
  w265508784: { name: 'Green Street Towers', floors: 8, sub: 'older', at: [-180.4, -335.9], drawn: true },
  w275862587: { name: 'Skylight Court', floors: 4, sub: 'older' },
  w908468525: { name: 'Seven07', floors: 14, sub: 'luxury' },
  w618401363: { name: 'The Summit', floors: 8, sub: 'modern', at: [-340.3, -313.4], drawn: true },
  r1865334: { name: 'Lando Place', floors: 5, sub: 'older' },
  w562609200: { name: 'Smile Student Living', floors: 7, sub: 'modern' },
  w523946036: { name: '605 S Fourth', floors: 7, sub: 'modern' },
  w1212926933: { name: 'Campus Center', floors: 5, sub: 'older' },
  // the mid and north towers (campustown-towers-mid.js, campustown-towers-north.js)
  w227769689: { name: 'Burnham 310', floors: 18, sub: 'luxury' },
  w207762823: { name: 'The Tower at Third', floors: 21, sub: 'older' },
  w900185290: { name: 'Hub Champaign Daniel', sub: 'luxury' },
  w229945853: { name: 'Park Place Tower', sub: 'older' },
  r15798712: { name: 'Latitude', floors: 6, sub: 'luxury' },
  r20964020: { name: 'Latitude West', floors: 5, sub: 'luxury' },
  w1373411256: { name: 'Octave', floors: 7, sub: 'luxury' },
  w1092960575: { name: 'Octave', floors: 6, sub: 'luxury' },
  w513188280: { name: '408 E White', floors: 6, sub: 'modern' },
  w619863663: { name: '401 Hardwick Apartments', floors: 5 },
  w619863664: { name: '407 Hardwick Apartments', floors: 5 },
  w1528372190: { name: 'Icon', sub: 'luxury' },
  r14778858: { name: 'The Rive Champaign', sub: 'luxury', at: [-730.6, -329.6], drawn: true },
  w1152308962: { name: 'VUE', sub: 'luxury' },
  w1357930473: { name: 'Pacifica on Green', sub: 'luxury' },
  // Europa House (603 S Busey, urbana-edge.js): the pavilion stands on stone terraces; the way in is the railed stair
  // up from the Busey walk at their south end (the terraces themselves are solid), so the door is at its foot
  w264252195: { door: [798.0, -55.85, 1, 0], drawn: true },
  // houses and halls whose modelled front door is not on the wall their outline and street would suggest
  w265351154: { at: [591.2, -379.6] },    // Hendrick House: the podium under its tower
  w275079819: { at: [-426.8, -93.0] },    // Presby Hall, on Fourth
  w142439010: { door: [469.1, -376.9, 0.0175, 1], drawn: true },   // Daniels Hall, on Green Street
  w265726376: { at: [-812.0, 393.9] },    // Nugent Hall, from the walk along its south side
  w265723529: { at: [-928.3, 575.0] },    // Bousfield Hall, from its court
  w526844623: { at: [-928.3, 466.0] },    // Wassaja Hall, east side
  w387281101: { at: [719.7, 766.0] },     // FarmHouse
  w401517081: { at: [402.5, 787.0] },     // Alpha Tau Omega, under the portico
  w626446449: { at: [344.5, 787.0] },     // Taft House, on its porch
  w605436619: { at: [934.9, 187.5] },     // Harvest House
  w556874147: { at: [522.1, -671.8] },    // beside its bays
  w286198554: { at: [-519.6, -904.5] },
  r9918015: { at: [438.7, -1018.5] },     // 510 W University: the doors beside the drive under the building
  w151319700: { at: [503.6, 781.3] }, w151319705: { at: [558.4, 844.0] }, w151319706: { at: [657.2, 780.4] },   // PAR's halls: in their end walls
  r19565297: { at: [625.9, 355.2] },      // Lincoln Avenue Residence Halls: the veranda's door
  w1374193525: { skip: true },            // (the same hall a second time)
  w387284213: { door: [925.95, 377.4, 0, 1] },   // Beta Sigma Psi, behind its arches
  // Busey and Evans Halls (campus-fill-east.js): the pedimented doorway on Nevada Street, up its own steps
  w175628220: { at: [386.8, 175.4], drawn: true }, w175628223: { at: [328, 175.9], drawn: true },
  // residence halls whose record has no name of its own
  w227830853: { name: 'Florida Avenue Residence Halls (FAR)', kind: 'dorm', sub: 'university' },
  w151319707: { name: 'Pennsylvania Avenue Residence Halls (PAR)', kind: 'dorm', sub: 'university' },
};
// Greek houses of the west side with the street each one faces (src/landmarks/west-greek.js)
const GREEK_FACE = {
  w899342489: 'fourth', w899342487: 'fourth', w138484242: 'daniel', w562917803: 'john', w618400574: 'fourth', w229696052: 'chalmers',
  w899342485: 'chalmers', w562939991: 'chalmers', w562604465: 'fourth', w138484256: 'wright', w276040836: 'third', w562940013: 'wright',
  w562607690: 'armory', w562541855: 'john', w275079814: 'armory', w276151620: 'gregory', w899342481: 'fourth', w275264651: 'john',
  w513646863: 'armory', w274712213: 'gregory', w562372326: 'armory', w533301382: 'third', w899342483: 'armory', w618395459: 'sixth', w562917812: 'john',
};
const GREEK_L = { alpha: 'Α', beta: 'Β', gamma: 'Γ', delta: 'Δ', epsilon: 'Ε', zeta: 'Ζ', eta: 'Η', theta: 'Θ', iota: 'Ι', kappa: 'Κ', lambda: 'Λ', mu: 'Μ', nu: 'Ν', xi: 'Ξ', omicron: 'Ο', pi: 'Π', rho: 'Ρ', ro: 'Ρ', sigma: 'Σ', tau: 'Τ', upsilon: 'Υ', phi: 'Φ', chi: 'Χ', psi: 'Ψ', omega: 'Ω' };
const SORORITIES = new Set(['kappa alpha theta', 'chi omega', 'delta gamma', 'alpha delta pi', 'gamma phi beta', 'sigma kappa', 'kappa delta', 'alpha epsilon phi',
  'zeta tau alpha', 'delta zeta', 'alpha xi delta', 'alpha gamma delta', 'kappa kappa gamma', 'alpha phi', 'phi sigma sigma', 'delta delta delta', 'pi beta phi',
  'sigma delta tau', 'alpha omicron pi', 'alpha chi omega', 'phi mu']);
const GREEK_OTHER = [[/^acacia$/i, 'Acacia', 'ACACIA'], [/^triangle/i, 'Triangle', '△'], [/^farm ?house$/i, 'FarmHouse', 'FH'], [/^evans scholars/i, 'Evans Scholars House', 'ES'],
  [/^sammy'?s fraternity$/i, 'Sigma Alpha Mu', 'ΣΑΜ'], [/^nabor house/i, 'Nabor House', 'NH'], [/^4-?h house/i, '4-H House', '4-H']];
// storeys of the big private halls (the map's heights are wrong for these)
const FLOORS_BY_NAME = { 'Illini Tower': 16, 'Bromley Hall': 13, 'Newman Hall': 6, 'Presby Hall': 6, 'Hendrick House': 5, 'Oglesby Hall': 12, 'Trelease Hall': 12, 'Wardall Hall': 12, 'Townsend Hall': 5,
  'Nugent Hall': 6, 'Bousfield Hall': 6, 'Wassaja Hall': 6 };
const UNI_HALLS = /^(van doren|flagg|lundgren|clark|taft|barton|noble|daniels|allen|leonard|saunders|carr|babcock|blaisdell|busey|evans|oglesby|trelease|bousfield|nugent|wassaja|townsend|wardall|shelden|weston|scott|snyder|hopkins|sherman) hall$|^lincoln avenue residence/i;
const PRIVATE_DORM = /illini tower|armory house|europa house|hendrick house|presby hall|bromley hall|newman/i;
const COOP = /co-?op\b|stratford house|koinonia house/i;
const APT_NAME = /\bapartments?\b|\bapts\b|\blofts\b|\bresidences\b/i;
const NOT_HOME = /garage|chabad|laundry|community center|leasing/i;

function greekOf(name) {
  if (!name) return null;
  for (const [re, nm, letters] of GREEK_OTHER) if (re.test(name)) return { name: nm, letters, sub: 'fraternity' };
  const clean = name.replace(/\b(fraternity|sorority|house|senior|apartments?|chapter)\b/gi, '').replace(/\s+/g, ' ').trim();
  const w = clean.toLowerCase().split(' ');
  if (w.length < 2 || w.length > 3 || !w.every(x => GREEK_L[x])) return null;
  const base = w.join(' ').replace(/\bro\b/, 'rho');
  const nice = base.replace(/\b[a-z]/g, c => c.toUpperCase());
  return { name: /senior/i.test(name) ? nice + ' Senior House' : nice, letters: w.map(x => GREEK_L[x]).join(''), sub: SORORITIES.has(base) ? 'sorority' : 'fraternity' };
}
function shortStreet(n) {
  if (!n) return '';
  return n.replace(/^(East|West|North|South)\s+(?=\S+\s+\S)/i, '')
    .replace(/\bStreet$/i, 'St').replace(/\bAvenue$/i, 'Ave').replace(/\bDrive$/i, 'Dr').replace(/\bRoad$/i, 'Rd').replace(/\bBoulevard$/i, 'Blvd')
    .replace(/\bCourt$/i, 'Ct').replace(/\bPlace$/i, 'Pl').replace(/\bLane$/i, 'Ln');
}

export const stats = { ms: 0, counts: {}, n: 0, none: [] };

export function doors(world, ctx) {
  const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
  const W = world, B = W.b, ARCH = W.arch.map(a => a.name), NAMES = W.names;
  const { heroB, shopB, ring } = ctx;
  const game = ctx.game || {}, roofMap = game.roof || null, recs = game.buildings && game.buildings.records;
  const out = []; stats.none = [];

  // ---------------------------------------------------------------- choose
  const cand = [];   // { bi, name, arch, kn, g }
  const HOUSE_R2 = 1300 * 1300;
  for (let bi = 0; bi < B.length; bi++) {
    if (heroB.has(bi) || (ctx.gone && ctx.gone.has(bi))) continue;   // (gone: a landmark removed the building)
    const b = B[bi], arch = ARCH[b[5]], nm = b[6] >= 0 ? (NAMES[b[6]] || '') : '', kn = KNOWN[b[7]] || null; if (kn && kn.skip) continue;
    const g = greekOf(nm);
    let take = false, house = false;
    if (arch === 'apartments' || arch === 'dorm_brick') take = !NOT_HOME.test(nm);
    else if (kn || g) take = true;
    else if (nm && (PRIVATE_DORM.test(nm) || COOP.test(nm) || (APT_NAME.test(nm) && !NOT_HOME.test(nm)))) take = true;
    else if (arch === 'house' && !shopB.has(bi) && (!nm || /^(the )?[\w'. -]+ house$/i.test(nm) && !/mumford|japan|solon|custard|round table|safe house/i.test(nm))) {
      const f = b[0]; if (f[0] * f[0] + f[1] * f[1] < HOUSE_R2 * 100) take = house = true;
    }
    if (take) cand.push({ bi, nm, arch, kn, g, house });
  }

  // ---------------------------------------------------------------- grids
  // roads: every segment, in flat arrays
  let nseg = 0; for (const r of W.roads) nseg += r[2].length / 2 - 1;
  const SG = new Float32Array(nseg * 4), SC = new Uint8Array(nseg), SH = new Float32Array(nseg), SN = new Int32Array(nseg);
  const rgrid = new Map();
  { let s = 0;
    for (const r of W.roads) {
      const p = r[2], cls = r[0], hw = r[1] / 20, nid = r[3] ?? -1;
      for (let i = 0; i + 3 < p.length; i += 2, s++) {
        const ax = p[i] / 10, az = p[i + 1] / 10, bx = p[i + 2] / 10, bz = p[i + 3] / 10;
        SG[s * 4] = ax; SG[s * 4 + 1] = az; SG[s * 4 + 2] = bx; SG[s * 4 + 3] = bz; SC[s] = cls; SH[s] = hw; SN[s] = nid;
        const x0 = Math.floor(Math.min(ax, bx) / CELL), x1 = Math.floor(Math.max(ax, bx) / CELL), z0 = Math.floor(Math.min(az, bz) / CELL), z1 = Math.floor(Math.max(az, bz) / CELL);
        if ((x1 - x0) * (z1 - z0) > 400) continue;   // (a bad record; never seen)
        for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) { const k = key(gx, gz); let a = rgrid.get(k); if (!a) rgrid.set(k, a = []); a.push(s); }
      }
    }
  }
  // buildings: bounding boxes (rings are fetched when a point falls in a box)
  const bgrid = new Map(), BB = new Float32Array(B.length * 4), rings = new Map();
  const ringOf = (bi) => { let R = rings.get(bi); if (!R) { R = ring(bi); if (R.length > 1 && R[0][0] === R[R.length - 1][0] && R[0][1] === R[R.length - 1][1]) R.pop(); rings.set(bi, R); } return R; };
  for (let bi = 0; bi < B.length; bi++) {
    const f = B[bi][0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    BB[bi * 4] = x0; BB[bi * 4 + 1] = z0; BB[bi * 4 + 2] = x1; BB[bi * 4 + 3] = z1;
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) { const k = key(gx, gz); let a = bgrid.get(k); if (!a) bgrid.set(k, a = []); a.push(bi); }
  }
  const pip = (x, z, R) => { let inside = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const xi = R[i][0], zi = R[i][1], xj = R[j][0], zj = R[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside; };
  const inBuilding = (x, z) => {
    const a = bgrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false;
    for (const bi of a) { if (x < BB[bi * 4] || x > BB[bi * 4 + 2] || z < BB[bi * 4 + 1] || z > BB[bi * 4 + 3]) continue; if (pip(x, z, ringOf(bi))) return true; }
    return false;
  };
  // doors that exist (and the ones made here): each as a segment along its wall
  const dgrid = new Map();
  const addDoorSeg = (d) => {
    const tx = -d.nz, tz = d.nx, h = d.half || 1, ax = d.x - tx * h, az = d.z - tz * h, bx = d.x + tx * h, bz = d.z + tz * h, rec = [ax, az, bx, bz];
    for (let gx = Math.floor((Math.min(ax, bx) - 5) / CELL); gx <= Math.floor((Math.max(ax, bx) + 5) / CELL); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 5) / CELL); gz <= Math.floor((Math.max(az, bz) + 5) / CELL); gz++) { const k = key(gx, gz); let a = dgrid.get(k); if (!a) dgrid.set(k, a = []); a.push(rec); }
  };
  for (const d of ctx.doors || []) addDoorSeg(d);
  const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0; return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
  const doorNear = (x, z, r) => { const a = dgrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false; for (const s of a) if (segDist(x, z, s[0], s[1], s[2], s[3]) < r) return true; return false; };
  const onRoad = (x, z) => {   // on a street, an alley or a car park aisle
    const a = rgrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false;
    for (const s of a) { if (SC[s] > 2) continue; if (segDist(x, z, SG[s * 4], SG[s * 4 + 1], SG[s * 4 + 2], SG[s * 4 + 3]) < SH[s] + 0.3) return true; }
    return false;
  };
  const onWay = (x, z, pad) => {   // on any road, walk or path
    const a = rgrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false;
    for (const s of a) if (segDist(x, z, SG[s * 4], SG[s * 4 + 1], SG[s * 4 + 2], SG[s * 4 + 3]) < SH[s] + pad) return true;
    return false;
  };
  // what a wall point faces: [score, street name id]
  const CLASSW = [40, 40, 9, 24, 22, 20, 14, 6, 16];
  const facing = (x, z, nx, nz, R) => {
    const gx0 = Math.floor(x / CELL), gz0 = Math.floor(z / CELL);
    let best = -30, street = -1, sd = 1e9, anyName = -1, anyD = 1e9;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const a = rgrid.get(key(gx0 + i, gz0 + j)); if (!a) continue;
      for (const s of a) {
        const ax = SG[s * 4], az = SG[s * 4 + 1], dx = SG[s * 4 + 2] - ax, dz = SG[s * 4 + 3] - az, L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0, vx = ax + t * dx - x, vz = az + t * dz - z, d = Math.hypot(vx, vz);
        if (SN[s] >= 0 && d < anyD) { anyD = d; anyName = SN[s]; }
        if (d < 0.4) continue;
        const f = (vx * nx + vz * nz) / d; if (f < 0.55) continue;
        const eff = d / f, sc = (CLASSW[SC[s]] ?? 10) - 0.55 * Math.min(eff, 70);
        if (sc > best) best = sc;
        if (SN[s] >= 0 && eff < sd) { sd = eff; street = SN[s]; }
      }
    }
    return [best, street, anyName, sd];
  };

  // ---------------------------------------------------------------- one door per home
  for (const c of cand) {
    const bi = c.bi, b = B[bi], R = ringOf(bi), n = R.length; if (n < 3) continue;
    let A = 0, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { const p = R[i], q = R[(i + 1) % n], w = p[0] * q[1] - q[0] * p[1]; A += w; cx += (p[0] + q[0]) * w; cz += (p[1] + q[1]) * w; }
    if (Math.abs(A) < 1) continue;
    cx /= 3 * A; cz /= 3 * A; const sgn = A > 0 ? 1 : -1, area = Math.abs(A) / 2;
    if (c.house && (area < 55 || area > 700)) continue;
    const kn = c.kn || {}, faceHint = kn.face || GREEK_FACE[b[7]] || null;
    let best = null;
    if (kn.door) { const [x, z, nx, nz] = kn.door; best = { x, z, nx, nz, L: 6, sc: 999, street: -1, any: -1, own: !!kn.drawn }; }
    else if (kn.at) { const s = ctx.snapToRing(R, kn.at[0], kn.at[1]); if (s && Math.hypot(s.x - kn.at[0], s.z - kn.at[1]) < 12) best = { ...s, L: 6, sc: 999, street: -1, any: -1, own: !!kn.drawn }; }   // (of several outlines, the one it is on)
    const minL = c.house ? 2.2 : 2.6;
    // a plain building already draws a door (with its porch, steps or canopy) on its street wall: use that one
    const own = !best && recs && recs[bi] && recs[bi].door;
    if (own) {
      let x = own[0], z = own[1], nx = own[2], nz = own[3], L = 4, bd = 1e9;
      if (pip(x + nx * 0.3, z + nz * 0.3, R)) { nx = -nx; nz = -nz; }
      for (let i = 0; i < n; i++) { const p = R[i], q = R[(i + 1) % n], d = segDist(x, z, p[0], p[1], q[0], q[1]); if (d < bd) { bd = d; L = Math.hypot(q[0] - p[0], q[1] - p[1]); } }
      if (bd < 0.5 && !inBuilding(x + nx * 0.9, z + nz * 0.9) && !inBuilding(x + nx * 2.2, z + nz * 2.2) && !doorNear(x, z, 4)) {
        const [fs, street, any] = facing(x, z, nx, nz, 1);
        best = { x, z, nx, nz, L, sc: fs + 0.35 * Math.min(L, 24), street, any, own: true };
      }
    }
    if (!best) for (let i = 0; i < n; i++) {
      const p = R[i], q = R[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < minL) continue;
      const nx = sgn * dz / L, nz = -sgn * dx / L;
      const ts = L > 9 ? [0.5, 0.34, 0.66, 0.2, 0.8] : [0.5];
      for (let k = 0; k < ts.length; k++) {
        const t = ts[k], x = p[0] + dx * t, z = p[1] + dz * t;
        if (inBuilding(x + nx * 0.9, z + nz * 0.9) || inBuilding(x + nx * 2.2, z + nz * 2.2)) continue;
        if (onRoad(x + nx * 0.9, z + nz * 0.9)) continue;
        if (doorNear(x, z, 4)) continue;
        const [fs, street, any] = facing(x, z, nx, nz, 1);
        let sc = fs + 0.35 * Math.min(L, 24) - k * 1.5;
        if (faceHint && street >= 0 && (NAMES[street] || '').toLowerCase().includes(faceHint)) sc += 100;
        if (!best || sc > best.sc) best = { x, z, nx, nz, L, sc, street, any };
        break;
      }
    }
    if (!best) { stats.none.push(bi); continue; }
    // the street it is on (look wider if nothing named is in front)
    let street = best.street, cross = -1;
    if (street < 0 || best.any < 0) { const f = facing(best.x, best.z, best.nx, best.nz, 4); if (street < 0) street = f[1] >= 0 ? f[1] : f[2]; if (best.any < 0) best.any = f[2]; }
    if (best.any >= 0 && best.any !== street) cross = best.any;
    const st = shortStreet(NAMES[street] || ''), cr = shortStreet(NAMES[cross] || '');

    // size seen from the door: across the door wall, and back into the building
    const tx = -best.nz, tz = best.nx; let u0 = 1e9, u1 = -1e9, depth = 0;
    for (const p of R) { const u = (p[0] - best.x) * tx + (p[1] - best.z) * tz, v = -((p[0] - best.x) * best.nx + (p[1] - best.z) * best.nz); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v > depth) depth = v; }

    // what it is like (height, storeys, kind, name): from the drawn roof, so worked out again once its landmark is
    // built if it was not yet (describeHome)
    const inp = { c: { bi, nm: c.nm, arch: c.arch, kn: c.kn, g: c.g, house: c.house }, area, cx, cz, st, cr, own: !!best.own, L: best.L, sc: best.sc,
      width: +(u1 - u0).toFixed(1), depth: +depth.toFixed(1) };
    const D = describe(W, roofMap, R, inp);
    const d = { x: +best.x.toFixed(2), z: +best.z.toFixed(2), nx: best.nx, nz: best.nz, half: D.half, label: `Go into ${D.name}`, name: D.name, kind: 'home', key: 'home:' + bi, home: D.H };
    // drawing notes (not part of the contract): own = the building draws this door itself; sign = where its lawn sign
    // stands (a named place that is not hand-modelled: worked out for every named one, shown where it is not)
    if (best.own) d.own = true;
    if (D.named && D.H.kind !== 'house') {
      for (const [o, sd] of [[3.0, 2.4], [3.0, -2.4], [1.7, 2.4], [1.7, -2.4]]) {
        const x = best.x + best.nx * o + tx * sd, z = best.z + best.nz * o + tz * sd;
        if (inBuilding(x, z) || onWay(x, z, 0.9) || doorNear(x, z, 1.5)) continue;
        inp.signAt = [+x.toFixed(2), +z.toFixed(2)]; break;
      }
    }
    if (inp.signAt && !D.H.landmark) d.sign = inp.signAt;
    Object.defineProperty(d, 'inp', { value: inp, writable: true });   // (not enumerable: describeHome's inputs)
    out.push(d); addDoorSeg(d);
  }

  stats.n = out.length; stats.counts = {}; for (const d of out) stats.counts[d.home.kind] = (stats.counts[d.home.kind] || 0) + 1;
  try { drawDoors(game, out); } catch (e) { console.warn('home doors: could not draw them', e); }
  stats.ms = Math.round((typeof performance !== 'undefined' ? performance : Date).now() - t0);
  return out;
}

// ---------------------------------------------------------------- what a home is like
// The part of a home's description that comes from the drawn roof (roofmap.js: game.roof), so depends on whether its
// landmark is built yet: height, storeys, and from them its kind (tower or walk-up), name (an unnamed one is named for
// its kind), door width, lawn sign. inp: what doors() worked out from the map data.
function describe(W, roofMap, R, inp) {
  const { bi, nm, arch, g, house } = inp.c, kn = inp.c.kn || {}, b = W.b[bi], area = inp.area, cx = inp.cx, cz = inp.cz;
  const pip = (x, z) => { let inside = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const xi = R[i][0], zi = R[i][1], xj = R[j][0], zj = R[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside; };
  let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9;
  for (const [x, z] of R) { if (x < X0) X0 = x; if (x > X1) X1 = x; if (z < Z0) Z0 = z; if (z > Z1) Z1 = z; }
  X0 = Math.fround(X0); X1 = Math.fround(X1); Z0 = Math.fround(Z0); Z1 = Math.fround(Z1);   // (as doors() keeps them, in a Float32Array)
  const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(q * a.length)))];
  // height: the hand-modelled roof where there is one (the map's heights are often wrong for the towers)
  let height = b[2] / 10, roofPt = null, landmark = false;
  if (roofMap) {
    const step = Math.max(1, Math.round(Math.sqrt(area) / 9 / 1.5)), hs = [], pts = [];
    let tot = 0;
    for (let gx = Math.ceil(X0 / 1.5); gx * 1.5 <= X1; gx += step) for (let gz = Math.ceil(Z0 / 1.5); gz * 1.5 <= Z1; gz += step) {
      if (!pip(gx * 1.5, gz * 1.5)) continue; tot++;
      const v = roofMap.at(gx, gz); if (v === null || v < 2) continue; hs.push(v); pts.push([gx * 1.5, v, gz * 1.5]);
    }
    if (hs.length >= 4 && hs.length > tot * 0.3) {
      landmark = true; hs.sort((p, q) => p - q);
      // the highest roof level that is a real plateau (not a mast or a parapet)
      const top = pct(hs, 0.97), need = Math.max(3, hs.length * 0.06);
      let lvl = pct(hs, 0.6);
      for (let y = Math.floor(top); y > lvl; y--) { let k = 0; for (const v of hs) if (v >= y && v < y + 1.2) k++; if (k >= need) { lvl = y + 0.5; break; } }
      height = lvl;
      // stand in the middle of that plateau
      let sx = 0, sz = 0, k = 0, ys = [];
      for (const p of pts) if (Math.abs(p[1] - lvl) < 1.3) { sx += p[0]; sz += p[2]; k++; ys.push(p[1]); }
      if (k) { sx /= k; sz /= k; ys.sort((p, q) => p - q); const ym = ys[ys.length >> 1]; let bd = 1e9; for (const p of pts) if (Math.abs(p[1] - ym) < 0.6) { const d = (p[0] - sx) ** 2 + (p[2] - sz) ** 2; if (d < bd) { bd = d; roofPt = [p[0], +(p[1] + 0.4).toFixed(2), p[2]]; } } height = ym; }
    }
  }
  if (!roofPt) {
    // the plain building: its flat roof, at a point inside the outline near the middle
    let px = cx, pz = cz;
    if (!pip(px, pz)) { let bd = 1e9; for (let gx = X0 + 1; gx < X1; gx += 2) for (let gz = Z0 + 1; gz < Z1; gz += 2) if (pip(gx, gz)) { const d = (gx - cx) ** 2 + (gz - cz) ** 2; if (d < bd) { bd = d; px = gx; pz = gz; } } }
    roofPt = [+px.toFixed(1), +(height - 0.4).toFixed(2), +pz.toFixed(1)];   // (the drawn roof sits 0.8 m below the parapet)
  }
  let floors = kn.floors || FLOORS_BY_NAME[/newman/i.test(nm) ? 'Newman Hall' : nm] || (g ? Math.max(2, Math.min(4, Math.round((height - 2.5) / 3.3))) : 0) || (house ? (height < 5.2 ? 1 : height < 8.6 ? 2 : 3) : Math.max(1, Math.round((height - 0.8) / 3.1)));

  // what kind of home, and its name
  let kind, name = kn.name || nm, sub, letters;
  if (g) { kind = 'greek'; name = g.name; sub = g.sub; letters = g.letters; }
  else if (kn.kind) { kind = kn.kind; sub = kn.sub; }
  else if (PRIVATE_DORM.test(nm)) { kind = 'dorm'; sub = 'private dorm'; if (/newman/i.test(nm)) name = 'Newman Hall'; }
  else if (COOP.test(nm)) { kind = 'dorm'; sub = 'co-op'; }
  else if (arch === 'dorm_brick' || UNI_HALLS.test(nm)) { kind = 'dorm'; sub = UNI_HALLS.test(nm) ? 'university' : 'residence hall'; }
  else if (house || /^president'?s house$/i.test(nm)) { kind = 'house'; sub = nm ? 'named house' : (floors > 1 ? 'two storeys' : 'bungalow'); floors = Math.min(floors, 3); }
  else if (floors >= 6) { kind = 'tower'; sub = kn.sub || (landmark ? 'modern' : 'standard'); }
  else { kind = 'walkup'; sub = kn.sub || (floors <= 3 ? 'older' : 'standard'); }
  let named = true;
  if (!name || /^\d+$/.test(name)) {
    named = false;
    const what = kind === 'tower' ? 'Apartment tower' : kind === 'walkup' ? 'Apartments' : kind === 'dorm' ? 'Residence hall' : kind === 'greek' ? 'Chapter house' : 'House';
    name = inp.st ? `${what} on ${inp.st}` : what;
  }
  const big = kind === 'tower' || kind === 'dorm';
  const half = Math.max(0.9, Math.min(inp.own ? (arch === 'house' ? 0.95 : 1.25) : big ? 1.5 : 1.15, inp.L / 2 - 0.25));
  const H = {
    kind, name, bi, osm: b[7], floors, height: +height.toFixed(1), width: inp.width, depth: inp.depth, area: Math.round(area),
    seed: (bi * 7919 + 13) >>> 0, roof: kind === 'tower' ? roofPt : null, sub,
    street: inp.st, cross: inp.cr, wall: +inp.L.toFixed(1), landmark, face: +inp.sc.toFixed(1),
  };
  if (letters) H.letters = letters;
  return { H, name, named, half };
}

// Work a home door's description out again from the roof map as it is now (its landmark built since the doors were
// made): door, label, width and lawn sign follow. Returns what changed: { home, sign } (falsy: nothing).
export function describeHome(world, roofMap, d) {
  const inp = d.inp; if (!inp || d.kind !== 'home') return null;
  const f = world.b[inp.c.bi][0], R = [];
  for (let i = 0; i < f.length; i += 2) R.push([f[i] / 10, f[i + 1] / 10]);
  if (R.length > 1 && R[0][0] === R[R.length - 1][0] && R[0][1] === R[R.length - 1][1]) R.pop();
  const D = describe(world, roofMap, R, inp);
  const sign = inp.signAt && !D.H.landmark ? inp.signAt : undefined;
  const home = JSON.stringify(D.H) !== JSON.stringify(d.home) || D.half !== d.half || D.name !== d.name, signCh = sign !== d.sign;
  if (!home && !signCh) return null;
  d.home = D.H; d.name = D.name; d.label = `Go into ${D.name}`; d.half = D.half;
  if (sign) d.sign = sign; else delete d.sign;
  if (home) redrawHomeDoor(d);
  if (signCh) redrawSigns();
  return { home, sign: signCh };
}

// ---------------------------------------------------------------- the doors, drawn on the street
// A plain building already draws its own door, so nothing is added there. A hand-modelled building (a landmark) gets a
// frame, a canopy, a step and a door leaf on its wall (frames and leaves are two instanced meshes per 600 m block,
// tinted per door; blocks far from the camera are hidden) and a small lamp under the canopy (one mesh for all).
// Named places that are not hand-modelled get a lawn sign by the door: two posts and a board with the name and the
// street (Greek houses: their letters), all in one mesh plus one lettering mesh that reads a small two-channel atlas.
const LEAF = { tower: ['#7397aa'], walkup: ['#2f5d62', '#7a2f2a', '#24476b', '#3b3f45', '#5d4a2c', '#2e5a3a'], dorm: ['#13294b'], greek: ['#4a2d1c', '#1f2a44', '#6b1f1f'],
  house: ['#8c2f27', '#27496d', '#2f6b45', '#d9a521', '#3a3a3a', '#6b4a2f', '#5a3b6b', '#c96f2e'] };
const TRIM = { tower: '#2f3338', walkup: '#e8e3d8', dorm: '#d9d2c2', greek: '#f2efe6', house: '#f4f1ea' };
const BOARD = { tower: [0.13, 0.14, 0.16], walkup: [0.1, 0.2, 0.15], dorm: [0.075, 0.16, 0.29], greek: [0.3, 0.09, 0.08], house: [0.2, 0.15, 0.1] };
const MAX_SIGNS = 128;
// (DRAW: what drawDoors made, so a door can be drawn again when its description changes or its building goes)
let DRAW = null;
const KIT = new WeakMap();   // door -> { fr, i, lf, k, li }: its frame, two leaf slots and canopy lamp
function drawDoors(game, all) {
  const THREE = game.THREE; if (!THREE || !game.scene || !all.length) return;
  import('../env.js').then(({ fogify, U }) => {
    const boxes = (parts) => {   // [cx, cy, cz, sx, sy, sz, r, g, b, ry?] -> one geometry with vertex colours
      const P = [], N = [], C = [], I = []; let base = 0;
      for (const [cx, cy, cz, sx, sy, sz, r, g, b, ry] of parts) {
        const bg = new THREE.BoxGeometry(sx, sy, sz); if (ry) bg.rotateY(ry);
        const p = bg.attributes.position, nn = bg.attributes.normal;
        for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) + cz); N.push(nn.getX(i), nn.getY(i), nn.getZ(i)); C.push(r, g, b); }
        for (let i = 0; i < bg.index.count; i++) I.push(bg.index.getX(i) + base);
        base += p.count; bg.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
      return geo;
    };
    const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }));
    const root = new THREE.Group(); root.name = 'home-doors';
    const chunks = [];
    let lamps = null;
    DRAW = { game, THREE, all, mat, boxes, root, signs: null, letters: null };

    // ---- door kits on the hand-modelled buildings
    const list = all.filter(d => !d.own);
    if (list.length) {
      // local frame of a door: x along the wall, y up, z out of the wall; the opening is 1.1 m wide (x is scaled for double doors)
      const frameGeo = boxes([
        [-0.62, 1.16, 0.07, 0.13, 2.32, 0.16, 1, 1, 1], [0.62, 1.16, 0.07, 0.13, 2.32, 0.16, 1, 1, 1], [0, 2.26, 0.07, 1.37, 0.16, 0.16, 1, 1, 1],   // jambs and head
        [0, 1.1, 0.02, 1.12, 2.2, 0.05, 0.1, 0.1, 0.11],                                                                                           // the dark reveal behind the leaf
        [0, 2.56, 0.52, 1.9, 0.1, 1.04, 0.42, 0.42, 0.42], [0, 2.47, 1.0, 1.9, 0.1, 0.06, 0.9, 0.9, 0.9],                                           // canopy and its edge
        [0, 0.05, 0.5, 1.6, 0.1, 1.0, 0.62, 0.6, 0.56],                                                                                            // the step
      ]);
      const leafGeo = boxes([
        [0, 1.06, 0.07, 1.02, 2.1, 0.05, 1, 1, 1],                    // the door
        [0, 1.5, 0.1, 0.62, 0.9, 0.03, 0.2, 0.26, 0.3],               // its window
        [0, 0.98, 0.12, 0.74, 0.05, 0.05, 0.75, 0.72, 0.65],          // push bar
      ]);
      const BLOCK = 600, blocks = new Map();
      for (const d of list) { const k = Math.floor(d.x / BLOCK) * 4096 + Math.floor(d.z / BLOCK); let a = blocks.get(k); if (!a) blocks.set(k, a = []); a.push(d); }
      lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.05, 0.14), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), list.length);
      lamps.frustumCulled = false; lamps.name = 'home-door-lamps'; let li = 0;
      for (const a of blocks.values()) {
        // two leaf slots a door (a single door leaves its second empty: a door can widen once its landmark is built)
        const fr = new THREE.InstancedMesh(geometryView(THREE, frameGeo), mat, a.length), lf = new THREE.InstancedMesh(geometryView(THREE, leafGeo), mat, a.length * 2);   // (pool.js)
        let cx = 0, cz = 0;
        a.forEach((d, i) => { KIT.set(d, { fr, i, lf, k: i * 2, li: li++, lamps }); kitOf(d); cx += d.x; cz += d.z; });
        for (const m of [fr, lf]) { m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); }
        chunks.push({ x: cx / a.length, z: cz / a.length, fr, lf });
      }
      lamps.count = li; root.add(lamps);
    }

    // ---- lawn signs for the named places that are not hand-modelled
    buildSigns();
    game.scene.add(root);
    // hide the door blocks that are far away (checked a few times a second)
    let acc = 1;
    const upd = (dt) => {
      acc += dt; if (acc < 0.4) return; acc = 0;
      const c = game.camera && game.camera.position; if (!c) return;
      for (const ch of chunks) { const v = Math.hypot(ch.x - c.x, ch.z - c.z) < 900; ch.fr.visible = v; ch.lf.visible = v; }
      // painted lettering and lamps are unlit: tone them with the daylight
      const n = U && U.uNight ? Math.max(0, Math.min(1, U.uNight.value)) : 0;
      if (DRAW.letters) DRAW.letters.material.color.setRGB(0.96 - 0.5 * n, 0.94 - 0.5 * n, 0.88 - 0.46 * n);
      if (lamps) lamps.material.color.setRGB(0.75 + 0.25 * n, 0.68 + 0.17 * n, 0.55 + 0.08 * n);
    };
    const I = game.interiors; if (I && I.outsideUpd) I.outsideUpd.push(upd);
    stats.drawn = { blocks: chunks.length, kits: list.length, own: all.length - list.length, signs: DRAW.nSigns || 0 };
  }).catch(e => console.warn('home doors: could not draw them', e));
}

// one door kit's instances from the door as it is now (kind: trim, leaf colour, height; half: one leaf or two); none for
// a door whose building is gone
function kitOf(d) {
  const K = KIT.get(d); if (!K || !DRAW) return;
  const { THREE } = DRAW, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const Z = new THREE.Matrix4().makeScale(0, 0, 0), { fr, i, lf, k, li, lamps } = K;
  if (d.gone || d.drawn) { fr.setMatrixAt(i, Z); lf.setMatrixAt(k, Z); lf.setMatrixAt(k + 1, Z); lamps.setMatrixAt(li, Z); }
  else {
    // (on the wall: where the door was made, not where the prompt was moved out to, interiors/index.js settleDoor)
    const H = d.home, dx = d.ox ?? d.x, dz = d.oz ?? d.z, dbl = d.half > 1.2, ang = Math.atan2(d.nx, d.nz), tx = Math.cos(ang), tz = -Math.sin(ang);
    Q.setFromAxisAngle(Y, ang);
    const sy = H.kind === 'tower' || H.kind === 'dorm' ? 1.08 : 1, sx = dbl ? 1.9 : 1;
    M.compose(T.set(dx, 0, dz), Q, S.set(sx, sy, 1)); fr.setMatrixAt(i, M); fr.setColorAt(i, col.set(TRIM[H.kind] || '#e8e3d8'));
    const pal = LEAF[H.kind] || LEAF.walkup; col.set(pal[H.seed % pal.length]);
    if (dbl) for (const s of [-1, 1]) { M.compose(T.set(dx + tx * s * 0.52, 0, dz + tz * s * 0.52), Q, S.set(1, sy, 1)); lf.setMatrixAt(k + (s > 0 ? 1 : 0), M); lf.setColorAt(k + (s > 0 ? 1 : 0), col); }
    else { M.compose(T.set(dx, 0, dz), Q, S.set(1, sy, 1)); lf.setMatrixAt(k, M); lf.setColorAt(k, col); lf.setMatrixAt(k + 1, Z); lf.setColorAt(k + 1, col); }
    M.compose(T.set(dx + d.nx * 0.5, 2.5 * sy - 0.04, dz + d.nz * 0.5), Q, S.set(sx, 1, 1)); lamps.setMatrixAt(li, M);
  }
  for (const m of [fr, lf]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  lamps.instanceMatrix.needsUpdate = true;
}
// The doorway its landmark drew beside a home's door (door-kit.js notes them all): the door is there, and has no kit of its
// own. Asked when doors settle and again as landmarks are built (interiors/index.js settleDoor).
export function atDoorway(d) {
  if (d.kind !== 'home' || d.own) return null;
  const s = doorwayNear(d.ox ?? d.x, d.oz ?? d.z, d.nx, d.nz, 4.5);
  if (s && !d.drawn) {
    d.sill = s.y;
    d.drawn = true;
    if (d.sign) {   // its lawn sign keeps clear of the way to the door it really has
      const tx = -d.nz, tz = d.nx, a = (s.x - (d.ox ?? d.x)) * tx + (s.z - (d.oz ?? d.z)) * tz, b = (d.sign[0] - (d.ox ?? d.x)) * tx + (d.sign[1] - (d.oz ?? d.z)) * tz, m = a + (b < a ? -2.6 : 2.6) - b;
      if (Math.abs(b - a) < 2.2) { d.sign = [d.sign[0] + tx * m, d.sign[1] + tz * m]; redrawSigns(); }
    }
    redrawHomeDoor(d);
  }
  return s;
}
// a home door drawn again (its description changed, or its building is gone)
export function redrawHomeDoor(d) { if (DRAW) kitOf(d); }

// the lawn signs (all in one mesh, and one lettering mesh reading a small two-channel atlas), the nearest MAX_SIGNS to
// the middle of campus: built again whenever a sign comes or goes
function buildSigns() {
  const { THREE, all, mat, boxes, root } = DRAW;
  if (DRAW.signs) { root.remove(DRAW.signs, DRAW.letters); DRAW.signs.geometry.dispose(); DRAW.letters.geometry.dispose(); DRAW.letters.material.alphaMap.dispose(); DRAW.letters.material.dispose(); DRAW.signs = DRAW.letters = null; }
  const r2 = (d) => (d.ox ?? d.x) ** 2 + (d.oz ?? d.z) ** 2;
  const signed = all.filter(d => d.sign && !d.gone).sort((a, b) => r2(a) - r2(b)).slice(0, MAX_SIGNS);
  DRAW.nSigns = signed.length;
  if (!signed.length || typeof document === 'undefined') return;
  const CW = 256, CH = 64, COLS = 4, rows = Math.ceil(signed.length / COLS);
  let TH = 64; while (TH < rows * CH) TH *= 2;
  const cv = document.createElement('canvas'); cv.width = COLS * CW; cv.height = TH;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const FONT = 'Georgia, "Times New Roman", serif', fit = (txt, px, wMax, weight) => { for (; px > 9; px--) { g.font = `${weight} ${px}px ${FONT}`; if (g.measureText(txt).width <= wMax) break; } };
  const parts = [], P = [], UV = [], I = [];
  signed.forEach((d, i) => {
    const H = d.home, cxp = (i % COLS) * CW, cyp = Math.floor(i / COLS) * CH;
    // the board's lettering: the name (Greek houses: their letters) over a small second line
    const top = H.letters && H.letters.length <= 4 && /[Α-Ω△]/.test(H.letters) ? H.letters : H.name;
    const sub = top === H.name ? (H.street || '') : H.name;
    fit(top, top === H.name ? 28 : 38, CW - 22, 'bold'); g.fillText(top, cxp + CW / 2, cyp + (sub ? 25 : 32));
    if (sub) { fit(sub, 16, CW - 30, 'normal'); g.fillText(sub, cxp + CW / 2, cyp + 50); }
    g.fillRect(cxp + 14, cyp + 3, CW - 28, 2); g.fillRect(cxp + 14, cyp + CH - 5, CW - 28, 2);
    // posts and board, parallel to the wall
    const [x, z] = d.sign, ang = Math.atan2(d.nx, d.nz), tx = Math.cos(ang), tz = -Math.sin(ang), bc = BOARD[H.kind] || BOARD.walkup;
    parts.push([x - tx * 0.78, 0.65, z - tz * 0.78, 0.09, 1.3, 0.09, 0.93, 0.91, 0.86, ang], [x + tx * 0.78, 0.65, z + tz * 0.78, 0.09, 1.3, 0.09, 0.93, 0.91, 0.86, ang],
      [x, 0.95, z, 1.5, 0.44, 0.06, bc[0], bc[1], bc[2], ang], [x, 1.2, z, 1.6, 0.05, 0.1, 0.93, 0.91, 0.86, ang]);
    // lettering on both faces (u runs left to right as you read it)
    const u0 = cxp / cv.width, u1 = (cxp + CW) / cv.width, v0 = cyp / TH, v1 = (cyp + CH) / TH;
    for (const f of [1, -1]) {
      const ox = d.nx * 0.034 * f, oz = d.nz * 0.034 * f, b = P.length / 3, lx = -tx * f * 0.72, lz = -tz * f * 0.72;   // the reader's left
      P.push(x + ox + lx, 1.13, z + oz + lz, x + ox - lx, 1.13, z + oz - lz, x + ox - lx, 0.77, z + oz - lz, x + ox + lx, 0.77, z + oz + lz);
      UV.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  });
  const px = g.getImageData(0, 0, cv.width, TH).data, data = new Uint8Array(cv.width * TH * 2);
  for (let i = 0, j = 0; i < px.length; i += 4, j += 2) { data[j] = px[i]; data[j + 1] = px[i]; }
  const tex = new THREE.DataTexture(data, cv.width, TH, THREE.RGFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  cv.width = cv.height = 0;
  const sg = boxes(parts), posts = new THREE.Mesh(sg, mat); posts.name = 'home-signs'; posts.receiveShadow = true; root.add(posts);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); lg.setIndex(I);
  const letters = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#f6f1e4', alphaMap: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); letters.name = 'home-sign-letters'; root.add(letters);
  DRAW.signs = posts; DRAW.letters = letters;
}
// the lawn signs drawn again (one came or went). Signs come and go in runs (a batch of landmarks streamed in settles door
// after door, a landmark every half second for some 15 s on a computer), and each drawing reads back an atlas of up to
// 8 MB (some 20 ms on a computer, several times that on a phone): draw them once the run goes quiet (1.2 s), and at the
// latest 12 s after its first change. (What is near the player is built before the title.)
let signTimer = 0, signSince = 0;
export function redrawSigns() {
  if (!DRAW) return;
  const now = performance.now();
  if (signTimer) clearTimeout(signTimer); else signSince = now;
  signTimer = setTimeout(() => { signTimer = 0; if (DRAW) buildSigns(); }, Math.max(0, Math.min(1200, signSince + 12000 - now)));
}
