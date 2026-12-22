// Ikenberry Commons and the residence-hall grounds south-west of campus (round 12): the everyday ground level between
// Gregory Drive, South First Street, Peabody Drive and South Fourth Street, plus the few buildings that were still
// procedural boxes (those are in streets-ikenberry-parts.js).
// References (nothing ships; scratchpad r12/ik/refs, NOTES.md): Street View May 2026 (Gregory Dr in front of Nugent:
// the entrance with its long concrete seat-planter and the bike row; the Ikenberry Dining Center's loading dock cut
// into its Gregory front with a round flower bowl at the drive; Wassaja's corner at First and Gregory with its low
// limestone name block, young street trees and the wooden benches by the hall; 102 E. Gregory; Arbor Apartments),
// the AMD 360 campus tour May 2021 (the Commons walks: wide broom-finished concrete, a low concrete retaining-wall
// planter of perennials on the walk to the dining centre, slim round lamp posts), Wikimedia Commons (Scott Hall's
// south front: a concrete lot right up to the pilotis, a long galvanised grid bike rack on a gravel strip behind a
// concrete kerb, concrete planter bowls; Lundgren and Barton: black posts and chain along the walks, mulch beds,
// Housing's white utility carts), and the satellite view gridded to game metres (bldB/sat/iken_n, iken_s: the paved
// court south of Nugent with its tree planters and garden beds, the Commons lawn, the dining centre's east patio,
// the service drive between Wassaja and Nugent, the lots east of Weston and Scott and along Peabody).
// The walks are the map's (ground.js), lamps are lamps.js, the MTD signs and shelters the map marks are streetlife.js,
// the mapped bike racks are bike-racks.js, the Long Way Home vessels are south-art.js, and the dining centre's terrace,
// prairie planting and monument sign are ikenberry.js. Checked against all of those, this module adds:
//  - the court south of Nugent: buff concrete-paver plaza with square raised tree planters (honeylocusts), bistro
//    sets, a concrete ping-pong table, garden beds along the hall, benches facing the Commons lawn, a crowded bike row;
//  - the Commons lawn: groups of Adirondack chairs in Illinois orange, navy and white, hammocks slung between real
//    tree pairs, cornhole sets, benches round the lawn walk;
//  - the dining centre: umbrella tables on the east patio, the Gregory loading dock (roll-up doors, dock bumpers,
//    yellow bollards, a concrete apron, the flower bowl, dumpsters and a compactor), a bike row by the west doors;
//  - hall entries: concrete aprons with benches, bins, planters and crowded bike rows at Wassaja, Bousfield, Hopkins,
//    Scott, Snyder and Weston; brick and limestone name monuments; Wassaja's limestone corner block and corner benches;
//    Nugent's Gregory seat-planter and a loading-zone sign;
//  - surface lots laid out from the map: striped stalls, wheel stops, curbed islands with a tree or a shoebox light
//    pole, accessible stalls, permit signs and pay stations, parked cars; brick dumpster enclosures at the lot ends;
//  - Scott's south-front grid bike rack on its gravel strip; post-and-chain edging along the walks of the Fourth St
//    halls; Housing's utility carts; campus wayfinding posts at the Commons hub, Gregory, First and Peabody.
// Meshes: hall-kit brick / trim / glass / metal / roof (the parts file has its own), ground decals, painted
// furniture, a sign atlas (lit after dark) and the parked cars: 10 draw calls.
import { fogify, U } from '../env.js';
import { parkedCars, parkedBike } from './car-kit.js';
import { makeHall } from './hall-kit.js';
import { buildParts, PART_IDS } from './streets-ikenberry-parts.js';

export const meta = { name: 'Ikenberry Commons and First Street grounds', osm: PART_IDS, detail: true };

export function* build(kit) {
  const { THREE, world } = kit;
  const TAU = Math.PI * 2;
  const object = new THREE.Group(); object.name = 'streets-ikenberry';
  const log = []; object.userData.rejects = log;
  const stats = { benches: 0, bins: 0, tables: 0, chairs: 0, hammocks: 0, stalls: 0, cars: 0, islands: 0, trees: 0, shrubs: 0, signs: 0, racks: 0, bikes: 0, dumpsters: 0, posts: 0 };
  let seed = 9173;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------- area and data lookups
  const AX0 = -1000, AX1 = -400, AZ0 = 330, AZ1 = 660;
  const inBox = (x, z, m = 0) => x > AX0 + m && x < AX1 - m && z > AZ0 + m && z < AZ1 - m;
  const ROADS = [];
  world.roads.forEach((r, i) => {
    const f = r[2]; let hit = false;
    for (let k = 0; k < f.length; k += 2) if (f[k] / 10 > AX0 - 30 && f[k] / 10 < AX1 + 30 && f[k + 1] / 10 > AZ0 - 30 && f[k + 1] / 10 < AZ1 + 30) { hit = true; break; }
    if (!hit) return;
    const P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    ROADS.push({ i, cls: r[0], hw: r[1] / 20, nm: r[3], P, x0, x1, z0, z1 });
  });
  const segD = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const roadD = (x, z, R) => { let d = 1e9; for (let k = 0; k + 1 < R.P.length; k++) d = Math.min(d, segD(x, z, R.P[k], R.P[k + 1])); return d - R.hw; };
  const near = (R, x, z, m) => x > R.x0 - R.hw - m && x < R.x1 + R.hw + m && z > R.z0 - R.hw - m && z < R.z1 + R.hw + m;
  // streets get a wider berth (their kerbs, parking lanes and sidewalks are drawn wider than the centreline width)
  const clearOfRoads = (x, z, m, skip, maxCls = 99) => {
    for (const R of ROADS) {
      if (R.cls > maxCls || (skip && skip.has(R))) continue;
      const mm = m + (R.cls <= 1 ? 1.6 : 0);
      if (!near(R, x, z, mm + 1)) continue;
      if (roadD(x, z, R) < mm) return false;
    }
    return true;
  };
  const pip = (x, z, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const ringD = (x, z, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) d = Math.min(d, segD(x, z, ring[i], ring[(i + 1) % ring.length])); return d; };
  const BLD = [];
  yield;
  for (const b of world.b) {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { x0 = Math.min(x0, f[k] / 10); x1 = Math.max(x1, f[k] / 10); z0 = Math.min(z0, f[k + 1] / 10); z1 = Math.max(z1, f[k + 1] / 10); }
    if (x1 < AX0 - 20 || x0 > AX1 + 20 || z1 < AZ0 - 20 || z0 > AZ1 + 20) continue;
    // the vacant lot at 201 E. Gregory (the parts file removes that house) is open ground
    if (b[7] === 'w562917848') continue;
    const ring = []; for (let k = 0; k < f.length; k += 2) ring.push([f[k] / 10, f[k + 1] / 10]);
    BLD.push({ ring, x0, x1, z0, z1, id: b[7] });
  }
  const nearBuilding = (x, z, m) => { for (const B of BLD) { if (x < B.x0 - m || x > B.x1 + m || z < B.z0 - m || z > B.z1 + m) continue; if (pip(x, z, B.ring) || ringD(x, z, B.ring) < m) return true; } return false; };
  const AREAS = [];
  yield;
  for (const a of world.areas) {
    const f = a[1], r = []; let inb = false;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; r.push([x, z]); if (inBox(x, z, -20)) inb = true; }
    if (inb) AREAS.push({ cls: a[0], r });
  }
  const inArea = (x, z, cls) => AREAS.some(a => (!cls || a.cls === cls) && pip(x, z, a.r));
  const findArea = (cls, x, z) => {
    const a = AREAS.find(q => q.cls === cls && pip(x, z, q.r)); if (a) return a.r;
    let best = null, bd = 12; for (const q of AREAS) { if (q.cls !== cls) continue; const d = ringD(x, z, q.r); if (d < bd) { bd = d; best = q.r; } }
    return best;
  };

  // point obstacles on a hash grid: map trees, landmark trees so far, map props, street furniture, lamp spots
  const CELL = 8, GRID = new Map();
  const gk = (i, j) => i * 100003 + j;
  const addPt = (x, z, r) => {
    if (!inBox(x, z, -12)) return;
    const k = gk(Math.floor(x / CELL), Math.floor(z / CELL)); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push([x, z, r]);
  };
  const clearOfPts = (x, z, r) => {
    const i0 = Math.floor((x - r - 5) / CELL), i1 = Math.floor((x + r + 5) / CELL), j0 = Math.floor((z - r - 5) / CELL), j1 = Math.floor((z + r + 5) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = GRID.get(gk(i, j)); if (a) for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; }
    return true;
  };
  const claim = addPt;
  const TREES = [];
  yield;
  { const T = world.trees; for (let i = 0; i + 3 < T.length; i += 4) { const x = T[i] / 10, z = T[i + 1] / 10; addPt(x, z, 1.6); if (inBox(x, z, -10)) TREES.push([x, z, T[i + 2] / 10]); } }
  for (const t of world._lmTrees || []) { addPt(t.x, t.z, t.kind === 'shrub' ? 0.6 : 1.4); if (t.kind !== 'shrub' && inBox(t.x, t.z, -10)) TREES.push([t.x, t.z, t.h]); }
  for (const k of Object.keys(world.props || {})) for (const p of world.props[k]) addPt(p[0] / 10, p[1] / 10, k === 'bench' ? 2.5 : k === 'bike' ? 4.5 : 1.2);
  const S = world.street || {};
  const flatPts = (arr, n, r) => { if (arr) for (let i = 0; i + 1 < arr.length; i += n) addPt(arr[i] / 10, arr[i + 1] / 10, r); };
  flatPts(S.stops, 4, 0.8); flatPts(S.hydrants, 3, 0.9); flatPts(S.cans, 3, 0.9); flatPts(S.blades, 6, 0.8); flatPts(S.bus, 5, 5.5); flatPts(S.boxes, 3, 0.8); flatPts(S.meters, 3, 0.6);
  // lamps.js candidate spots (acorn posts beside paths, cobra heads beside streets)
  {
    const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
    for (const R of ROADS) {
      const path = R.cls === 3 || R.cls === 5 || (R.cls === 4 && R.hw * 2 >= 2.0), street = R.cls <= 1;
      if (!path && !street) continue;
      const sp = street ? (R.cls === 0 ? 36 : 48) : 26;
      let total = 0; for (let k = 0; k + 1 < R.P.length; k++) total += Math.hypot(R.P[k + 1][0] - R.P[k][0], R.P[k + 1][1] - R.P[k][1]);
      let s = total < sp ? total / 2 : sp * (0.3 + 0.4 * hash(R.i + (street ? 0.5 : 0.25)));
      const offs = street ? [R.hw + 0.9, R.hw + 2.4] : [R.hw + 0.6, R.hw + 1.4];
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        let t = s; for (; t <= L; t += sp) { const x = a[0] + dx * t, z = a[1] + dz * t; for (const o of offs) { addPt(x - dz * o, z + dx * o, 1.3); addPt(x + dz * o, z - dx * o, 1.3); } }
        s = t - L;
      }
    }
  }
  // (other modules' colliders are not read here: they may not be built yet, and what this module draws must not
  // depend on the order modules are built in. The shipped game never saw them either: window.game was not set yet.)
  // hall doors (ikenberry.js, six-pack.js pilotis, campus-fill porches): keep their fronts clear
  const DOORS = [[-812, 393.9], [-850, 425], [-773, 389.2], [-929.3, 388], [-928.4, 466], [-899, 416], [-905, 606], [-928.3, 575], [-870, 622.9],
    [-675.6, 545.6], [-675.6, 588.6], [-806.2, 563], [-806.0, 607], [-899, 509.5], [-899, 553.8], [-689.5, 460], [-689.5, 504.5],
    [-583, 370], [-564.2, 416.8], [-582.6, 446.2], [-574.6, 516], [-587.1, 556], [-546.6, 578], [-577.9, 635.7]];
  for (const [x, z] of DOORS) addPt(x, z, 3.6);

  function spotOK(x, z, r, { road = 0.35, bld = 1.0, pts = true, skip = null, tag = '', area = true, box = 1 } = {}) {
    if (!inBox(x, z, box)) { log.push(tag + ' box'); return false; }
    if (bld !== null && nearBuilding(x, z, bld + r)) { log.push(tag + ' bld ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (road !== null && !clearOfRoads(x, z, road + r, skip)) { log.push(tag + ' road ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (pts && !clearOfPts(x, z, r)) { log.push(tag + ' pts ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (area && (inArea(x, z, 'parking') || inArea(x, z, 'pitch'))) { log.push(tag + ' area ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    return true;
  }
  const findSpot = (x, z, ok, reach = 6) => {
    if (ok(x, z)) return [x, z];
    for (let r = 0.6; r <= reach; r += 0.6) { const n = Math.max(6, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k / n * TAU + r; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; } }
    return null;
  };
  // the shared vegetation budget (landmark trees are capped across all modules)
  let vegLeft = 380;
  const tree = (x, z, h, kind, r = 1.6, y = 0) => { if (vegLeft <= 0 || !clearOfPts(x, z, r)) return false; kit.tree(x, y, z, h, kind); claim(x, z, r); TREES.push([x, z, h]); vegLeft--; stats.trees++; return true; };
  const shrub = (x, y, z, h, w, tint) => { if (vegLeft <= 0) return; kit.shrub(x, y, z, h, w, tint); vegLeft--; stats.shrubs++; };

  // ---------------------------------------------------------------- buckets and geometry helpers
  const H = makeHall(kit);
  const G = { pave: [], paint: [], sign: [] };
  const M4 = new THREE.Matrix4();
  const put = (bucket, g, col) => {
    if (col) kit.tint(g, col);
    if (bucket === 'stone') H.TR.g.push(g); else if (bucket === 'brick') H.BR.g.push(g); else if (bucket === 'glass') H.GL.g.push(g); else if (bucket === 'metal') H.MT.g.push(g); else G[bucket].push(g);
    return g;
  };
  const xf = (g, x, y, z, ry) => { if (ry) g.rotateY(ry); return g.translate(x, y, z); };
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const cy = (r0, r1, h, x, y, z, seg = 8) => new THREE.CylinderGeometry(r0, r1, h, seg, 1).translate(x, y + h / 2, z);
  const beamG = (a, b, w, d) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const g = new THREE.BoxGeometry(w, d, L); g.applyMatrix4(new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(0, 1, 0)));
    return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // a flat quad on the ground: centre, length along (cos a, sin a), width across, height y
  function flat(bucket, cx, cz, len, wid, ang, y, col) {
    const c = Math.cos(ang), s = Math.sin(ang), hl = len / 2, hw = wid / 2;
    const P = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]);
    const pos = [];
    for (const k of [0, 2, 1, 0, 3, 2]) pos.push(P[k][0], y, P[k][1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const a = P[0], b = P[2], d = P[1]; if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0) { const arr = g.attributes.position.array; for (let i = 0; i < arr.length; i += 9) for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t; } }
    g.computeVertexNormals();
    return put(bucket, g, col);
  }
  function flatPoly(bucket, ring, y, col) {
    const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    return put(bucket, g, col);
  }
  // world-space collider for a local box (w along local x, d along local z, centred at local ox, oz) of a prefab at x, z, ry
  const coll = (x, z, ry, ox, oz, w, d, h) => { const c = Math.cos(ry), s = Math.sin(ry); kit.collideBox(x + ox * c + oz * s, z - ox * s + oz * c, w, d, -ry, h); };
  const L2W = (x, z, ry, ox, oz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + ox * c + oz * s, z - ox * s + oz * c]; };

  // ---------------------------------------------------------------- colours
  const C = {
    conc: '#bdb7aa', concDk: '#a39d91', concLt: '#cdc8bc', paver: '#c9bca2', paverB: '#bfb197', paint: '#eeeeea', yellow: '#e8c22a', blue: '#2b5cab',
    mulch: '#4a3a2c', soil: '#3f3328', gravel: '#9c968b', steel: '#2d3134', steelLt: '#5d6468', wood: '#8a5d3a', woodDk: '#6e4a2f',
    navy: '#13294b', orange: '#e84a27', galv: '#9aa0a3', bin: '#2f3a33', brick: '#7a3e2f', brickD: '#6a3428', stoneCap: '#d3c9b4', lime: '#d8ccb0',
    green: '#2f4a3a', black: '#222426',
  };

  // ---------------------------------------------------------------- the sign atlas (one 2048 canvas)
  const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const cx2 = cv.getContext('2d');
  const R_ = { lot: [0, 0, 512, 320], ada: [768, 0, 896, 128], adaG: [768, 128, 896, 256], pay: [896, 0, 1024, 128], pay2: [896, 128, 1024, 256],
    glow: [1280, 0, 1344, 64], load: [512, 0, 768, 256], dock: [1024, 0, 1280, 128], hole: [1344, 0, 1472, 128], board: [1472, 0, 1600, 256],
    housing: [1024, 128, 1280, 256], permit: [512, 256, 768, 448], cart: [1600, 0, 1728, 64] };
  const font = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  function txt(s, x, y, px, col, w = 'bold', align = 'center', maxW) { cx2.font = font(w, px); cx2.fillStyle = col; cx2.textAlign = align; cx2.textBaseline = 'middle'; cx2.fillText(s, x, y, maxW); }
  const wrap = (text, maxW) => { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cx2.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; };
  function wheelchair(x0, y0, sz, col, bg) {
    cx2.fillStyle = bg; cx2.fillRect(x0, y0, sz, sz);
    const k = sz / 128; cx2.save(); cx2.translate(x0, y0); cx2.scale(k, k);
    cx2.strokeStyle = col; cx2.fillStyle = col; cx2.lineCap = 'round'; cx2.lineJoin = 'round';
    cx2.beginPath(); cx2.arc(58, 26, 9, 0, TAU); cx2.fill();
    cx2.lineWidth = 9; cx2.beginPath(); cx2.moveTo(55, 40); cx2.lineTo(58, 72); cx2.lineTo(84, 72); cx2.lineTo(94, 98); cx2.stroke();
    cx2.beginPath(); cx2.moveTo(57, 55); cx2.lineTo(78, 55); cx2.stroke();
    cx2.lineWidth = 7; cx2.beginPath(); cx2.arc(58, 82, 24, -1.2, 3.6); cx2.stroke();
    cx2.restore();
  }
  {
    let [x, y, X, Y] = R_.lot;
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, Y - y);
    cx2.strokeStyle = '#ffffff'; cx2.lineWidth = 8; cx2.strokeRect(x + 12, y + 12, X - x - 24, Y - y - 24);
    cx2.fillStyle = C.orange; cx2.fillRect(x + 16, y + 16, X - x - 32, 46);
    txt('UNIVERSITY OF ILLINOIS', (x + X) / 2, y + 40, 28, '#ffffff');
    txt('PARKING', (x + X) / 2, y + 118, 92, '#ffffff');
    txt('Residence hall permits', (x + X) / 2, y + 196, 36, '#ffffff', '600');
    txt('Enforced 24 hours', (x + X) / 2, y + 248, 30, '#c9d3e6', '500');
    txt('Visitors: pay by plate', (x + X) / 2, y + 286, 24, '#c9d3e6', '500');
    wheelchair(...R_.ada.slice(0, 2), 128, '#ffffff', C.blue);
    wheelchair(...R_.adaG.slice(0, 2), 128, '#ffffff', C.blue);
    [x, y] = R_.pay; cx2.fillStyle = C.navy; cx2.fillRect(x, y, 128, 128); txt('PAY', x + 64, y + 40, 40, '#ffffff'); txt('HERE', x + 64, y + 86, 40, '#ffffff');
    [x, y] = R_.pay2; cx2.fillStyle = '#10171c'; cx2.fillRect(x, y, 128, 128);
    cx2.fillStyle = '#5fb0e8'; cx2.fillRect(x + 10, y + 10, 108, 70); txt('Enter plate', x + 64, y + 34, 18, '#0b2238'); txt('ABC 123', x + 64, y + 60, 22, '#0b2238', '600');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { cx2.fillStyle = '#9aa3a8'; cx2.fillRect(x + 20 + i * 32, y + 88 + j * 18, 24, 12); }
    // loading zone sign (white, red text)
    [x, y, X, Y] = R_.load; cx2.fillStyle = '#f6f6f2'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.strokeStyle = '#b3261e'; cx2.lineWidth = 6; cx2.strokeRect(x + 8, y + 8, X - x - 16, Y - y - 16);
    txt('LOADING', (x + X) / 2, y + 56, 44, '#b3261e'); txt('ZONE', (x + X) / 2, y + 104, 44, '#b3261e');
    txt('15 MIN', (x + X) / 2, y + 160, 40, '#1b1b1b'); txt('Move-in / deliveries', (x + X) / 2, y + 208, 20, '#1b1b1b', '600');
    // dock door label strip
    [x, y, X, Y] = R_.dock; cx2.fillStyle = '#e8c22a'; cx2.fillRect(x, y, X - x, Y - y);
    for (let k = -4; k < 16; k++) { cx2.fillStyle = '#1b1b1b'; cx2.beginPath(); cx2.moveTo(x + k * 32, y + 128); cx2.lineTo(x + k * 32 + 16, y + 128); cx2.lineTo(x + k * 32 + 80, y); cx2.lineTo(x + k * 32 + 64, y); cx2.fill(); }
    // cornhole board top: hole ring (navy and orange halves) and the hole
    [x, y, X, Y] = R_.board;
    cx2.fillStyle = '#e8e0cc'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x, y + 128, 128, 128); cx2.fillStyle = C.orange; cx2.fillRect(x, y + 120, 128, 12);
    cx2.fillStyle = '#ffffff'; cx2.fillRect(x + 8, y + 8, 112, 4);
    cx2.fillStyle = '#121212'; cx2.beginPath(); cx2.arc(x + 64, y + 52, 22, 0, TAU); cx2.fill();
    cx2.strokeStyle = C.orange; cx2.lineWidth = 6; cx2.beginPath(); cx2.arc(x + 64, y + 52, 28, 0, TAU); cx2.stroke();
    // University Housing small sign (entry posts)
    [x, y, X, Y] = R_.housing; cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, Y - y); cx2.fillStyle = C.orange; cx2.fillRect(x, y + 100, X - x, 28);
    txt('University Housing', (x + X) / 2, y + 40, 30, '#ffffff', '700'); txt('Residents and guests', (x + X) / 2, y + 78, 22, '#c9d2e3', '600');
    // permit-only stall sign
    [x, y, X, Y] = R_.permit; cx2.fillStyle = '#ffffff'; cx2.fillRect(x, y, X - x, Y - y); cx2.strokeStyle = '#13294b'; cx2.lineWidth = 6; cx2.strokeRect(x + 6, y + 6, X - x - 12, Y - y - 12);
    txt('PERMIT', (x + X) / 2, y + 46, 44, C.navy); txt('PARKING', (x + X) / 2, y + 92, 40, C.navy); txt('ONLY', (x + X) / 2, y + 134, 40, C.navy);
    txt('Tow-away zone', (x + X) / 2, y + 172, 20, '#b3261e', '700');
    [x, y, X, Y] = R_.cart; cx2.fillStyle = '#2f6b3b'; cx2.fillRect(x, y, X - x, Y - y); txt('HOUSING', (x + X) / 2, y + 32, 22, '#ffffff');
    [x, y, X, Y] = R_.glow; cx2.fillStyle = '#fff4dc'; cx2.fillRect(x, y, X - x, Y - y);
  }
  const atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 8;
  const uvRect = (g, r, inset = 0) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + inset + uv.getX(i) * (r[2] - r[0] - 2 * inset)) / AT, 1 - (r[1] + inset + (1 - uv.getY(i)) * (r[3] - r[1] - 2 * inset)) / AT); return g; };
  function face(r, w, h, x, y, z, ry, ground = false) {
    const g = uvRect(new THREE.PlaneGeometry(w, h), r);
    if (ground) g.rotateX(-Math.PI / 2);
    xf(g, x, y, z, ry); G.sign.push(g); return g;
  }
  function glowBox(w, h, d, x, y, z, ry = 0) {
    const g = uvRect(new THREE.BoxGeometry(w, h, d), R_.glow, 8);
    G.sign.push(xf(g.translate(0, h / 2, 0), x, y, z, ry));
  }

  // wayfinding faces (256 x 512 cells, two rows of eight from y = 512) and monument panels (512 x 128, from y = 1536)
  const NAVY = C.navy, ORANGE = C.orange;
  const DEST = [
    ['Ikenberry Dining Center', -690, 418], ['Nugent Hall', -824, 399], ['Wassaja Hall', -930, 427], ['Bousfield Hall', -922, 604], ['Hopkins Hall', -899, 532],
    ['Scott Hall', -806, 585], ['Snyder Hall', -676, 567], ['Weston Hall', -690, 482], ['Huff Hall', -473, 429], ['Siebel Center for Design', -460, 515],
    ['Activities and Recreation Center', -745, 718], ['Memorial Stadium', -752, 900], ['Armory', -405, 289], ['Krannert Art Museum', -314, 569],
    ['Business Instructional Facility', -327, 427], ['Clark Hall', -580, 417], ['Taft and Van Doren Halls', -560, 600], ['Illini Union', -15, -246],
  ];
  const arrow = (x, y, s, ang, colr) => {
    cx2.save(); cx2.translate(x, y); cx2.rotate(ang); cx2.fillStyle = colr;
    cx2.beginPath(); cx2.moveTo(0, -s); cx2.lineTo(s * 0.78, -s * 0.12); cx2.lineTo(s * 0.28, -s * 0.12); cx2.lineTo(s * 0.28, s);
    cx2.lineTo(-s * 0.28, s); cx2.lineTo(-s * 0.28, -s * 0.12); cx2.lineTo(-s * 0.78, -s * 0.12); cx2.closePath(); cx2.fill(); cx2.restore();
  };
  let faceN = 0;
  const signFace = (title, x, z, nx, nz) => {
    if (faceN >= 16) return null;
    const fx = -nx, fz = -nz, rx = -fz, rz = fx;
    const list = DEST.map(([n, dx, dz]) => { const vx = dx - x, vz = dz - z, d = Math.hypot(vx, vz); return { n, d, a: Math.atan2(vx * rx + vz * rz, vx * fx + vz * fz) }; }).filter(e => e.d > 35 && (e.d < 600 || e.n === 'Illini Union'));
    const rows = list.sort((a, b) => a.d - b.d).slice(0, 4).sort((a, b) => a.a - b.a);
    const b = { x: (faceN % 8) * 256, y: 512 + Math.floor(faceN / 8) * 512, w: 256, h: 512 }; faceN++;
    cx2.fillStyle = NAVY; cx2.fillRect(b.x, b.y, b.w, b.h);
    cx2.fillStyle = ORANGE; cx2.fillRect(b.x, b.y, b.w, 78);
    cx2.font = font(800, 30); const tl = wrap(title, 230);
    tl.forEach((t, i) => txt(t, b.x + b.w / 2, b.y + 41 + (i - (tl.length - 1) / 2) * 30, tl.length > 1 ? 26 : 32, '#ffffff', '800', 'center', 240));
    let y = b.y + 112;
    for (const e of rows) {
      const ang = Math.round(e.a / (Math.PI / 4)) * (Math.PI / 4);
      arrow(b.x + 34, y + 12, 17, ang, ORANGE);
      cx2.font = font(700, 24); const lines = wrap(e.n, 180);
      lines.forEach((t, i) => txt(t, b.x + 64, y + i * 27 + (lines.length === 1 ? 12 : 0), 24, '#ffffff', '700', 'left'));
      y += Math.max(64, lines.length * 27 + 30);
      cx2.fillStyle = 'rgba(255,255,255,0.18)'; cx2.fillRect(b.x + 18, y - 18, b.w - 36, 2);
    }
    cx2.fillStyle = ORANGE; cx2.fillRect(b.x + 18, b.y + b.h - 58, b.w - 36, 4);
    txt('University of Illinois', b.x + b.w / 2, b.y + b.h - 36, 15, '#c9d2e3', '600');
    txt('Urbana-Champaign', b.x + b.w / 2, b.y + b.h - 17, 15, '#c9d2e3', '600');
    return [b.x, b.y, b.x + b.w, b.y + b.h];
  };
  let panelN = 0;
  // a monument panel: dark letters on limestone (style 'lime') or bronze-gold letters on dark granite ('dark')
  const panel = (l1, l2, style = 'lime') => {
    if (panelN >= 16) return null;
    const b = { x: (panelN % 4) * 512, y: 1536 + Math.floor(panelN / 4) * 128, w: 512, h: 128 }; panelN++;
    const bg = style === 'dark' ? '#2a2b2d' : '#e3dac6', ink = style === 'dark' ? '#d8c08a' : '#1d2b45', ink2 = style === 'dark' ? '#bfb3a0' : '#5a4a3a';
    cx2.fillStyle = bg; cx2.fillRect(b.x, b.y, b.w, b.h);
    if (style !== 'dark') { cx2.strokeStyle = '#b3a98f'; cx2.lineWidth = 3; cx2.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12); }
    if (l2) { txt(l1, b.x + b.w / 2, b.y + 50, 44, ink, '700', 'center', b.w - 30); txt(l2, b.x + b.w / 2, b.y + 96, 24, ink2, '600', 'center', b.w - 30); }
    else txt(l1, b.x + b.w / 2, b.y + b.h / 2 + 2, 50, ink, '700', 'center', b.w - 30);
    return [b.x, b.y, b.x + b.w, b.y + b.h];
  };

  // ---------------------------------------------------------------- prefabs (local: front = +z, origin at the foot)
  const PRE = {};
  const pre = (name, fn) => { const L = []; fn((bucket, g, col) => { if (col) kit.tint(g, col); L.push([bucket, g]); }); PRE[name] = L; };
  function place(name, x, z, ry, y = 0) { M4.makeRotationY(ry).setPosition(x, y, z); for (const [b, g] of PRE[name]) put(b, g.clone().applyMatrix4(M4)); }
  pre('bench', (A) => {
    for (const sx of [-0.78, 0, 0.78]) {
      A('paint', bx(0.05, 0.42, 0.05, sx, 0, 0.16), '#232629'); A('paint', bx(0.05, 0.42, 0.05, sx, 0, -0.25), '#232629');
      A('paint', beamG([sx, 0.42, -0.26], [sx, 0.92, -0.35], 0.05, 0.05), '#232629');
      A('paint', bx(0.05, 0.04, 0.5, sx, 0.38, -0.04), '#232629');
      if (sx) A('paint', beamG([sx, 0.64, -0.29], [sx, 0.66, 0.2], 0.055, 0.04), '#232629');
    }
    for (let i = 0; i < 4; i++) A('paint', bx(1.85, 0.035, 0.095, 0, 0.42, 0.17 - i * 0.12), C.wood);
    for (let i = 0; i < 3; i++) A('paint', bx(1.85, 0.09, 0.03, 0, 0.55 + i * 0.12, -0.29 - i * 0.025), C.wood);
  });
  // backless wooden slab bench on concrete feet (Wassaja's corner, the court)
  pre('slab', (A) => {
    A('stone', bx(0.32, 0.4, 0.42, -0.75, 0, 0), C.concLt); A('stone', bx(0.32, 0.4, 0.42, 0.75, 0, 0), C.concLt);
    for (let i = 0; i < 5; i++) A('paint', bx(2.1, 0.06, 0.085, 0, 0.4, -0.2 + i * 0.1), i % 2 ? C.wood : '#94653f');
  });
  pre('bins', (A) => {
    A('paint', cy(0.3, 0.28, 0.92, -0.36, 0, 0, 10), '#2c2f31'); A('paint', cy(0.32, 0.32, 0.08, -0.36, 0.9, 0, 10), '#232628'); A('paint', cy(0.14, 0.14, 0.02, -0.36, 0.98, 0, 8), '#111111');
    A('paint', bx(0.5, 0.9, 0.46, 0.3, 0, 0), '#1f56a8'); A('paint', bx(0.54, 0.06, 0.5, 0.3, 0.9, 0), '#e9e9e4'); A('paint', bx(0.34, 0.24, 0.01, 0.3, 0.5, 0.235), '#f2f2ee');
  });
  pre('planter', (A) => { A('stone', cy(0.78, 0.62, 0.62, 0, 0, 0, 12), C.concLt); A('stone', cy(0.7, 0.7, 0.03, 0, 0.6, 0, 12), C.soil); });
  pre('pay', (A) => {
    A('stone', bx(0.62, 0.12, 0.5, 0, 0, 0), C.conc);
    A('paint', bx(0.36, 1.1, 0.3, 0, 0.12, 0), '#2a3238'); A('paint', bx(0.46, 0.5, 0.36, 0, 1.2, 0), '#2a3238');
    A('paint', bx(0.5, 0.03, 0.42, 0, 1.7, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.3).setPosition(0, 0.52, 0.05)), '#1c2a4a');
  });
  pre('pole', (A) => {
    A('stone', cy(0.28, 0.3, 0.55, 0, 0, 0, 8), C.concLt);
    A('paint', cy(0.07, 0.11, 8.6, 0, 0.55, 0, 7), C.steelLt);
    for (const s of [-1, 1]) { A('paint', bx(0.08, 0.08, 1.1, 0, 8.9, s * 0.6), C.steelLt); A('paint', bx(0.5, 0.16, 0.7, 0, 8.84, s * 1.35), '#3b4045'); }
  });
  pre('lotsign', (A) => { for (const sx of [-0.62, 0.62]) A('paint', bx(0.07, 2.1, 0.07, sx, 0, -0.04), C.galv); A('paint', bx(1.56, 1.0, 0.04, 0, 1.02, -0.06), '#20262b'); });
  pre('post', (A) => { A('paint', bx(0.06, 2.3, 0.06, 0, 0, -0.04), C.galv); A('paint', bx(0.62, 0.62, 0.02, 0, 1.6, -0.08), '#d9d9d6'); });
  pre('wayfind', (A) => {
    for (const s of [-1, 1]) { A('paint', bx(0.07, 2.35, 0.07, s * 0.33, 0, 0), '#2a2d31'); A('paint', bx(0.11, 0.06, 0.11, s * 0.33, 2.35, 0), '#2a2d31'); }
    A('paint', bx(0.74, 1.26, 0.05, 0, 0.98, 0), NAVY); A('paint', bx(0.78, 0.04, 0.07, 0, 2.24, 0), '#2a2d31');
    A('stone', bx(0.95, 0.05, 0.3, 0, 0, 0), '#a29c90');
  });
  // housing monument: dark red brick base and end piers, limestone cap, the name on a limestone panel (atlas)
  pre('monument', (A) => {
    A('stone', bx(3.6, 0.18, 0.95, 0, 0, 0), C.concDk);
    A('brick', bx(3.2, 1.0, 0.62, 0, 0.18, 0), C.brick);
    for (const s of [-1, 1]) { A('brick', bx(0.55, 1.42, 0.74, s * 1.6, 0.18, 0), C.brick); A('stone', bx(0.7, 0.12, 0.88, s * 1.6, 1.6, 0), C.stoneCap); }
    A('stone', bx(2.7, 0.1, 0.72, 0, 1.18, 0), C.stoneCap);
    A('stone', bx(2.6, 0.62, 0.05, 0, 0.4, 0.32), '#ddd5c2'); A('stone', bx(2.6, 0.62, 0.05, 0, 0.4, -0.32), '#ddd5c2');
  });
  // a low rock-faced limestone name block (Wassaja's corner at First and Gregory)
  pre('limeblock', (A) => {
    A('stone', bx(3.4, 0.86, 0.9, 0, 0, 0), C.lime); A('stone', bx(3.5, 0.1, 1.0, 0, 0.86, 0), '#cfc2a5');
    A('stone', bx(2.9, 0.42, 0.04, 0, 0.26, 0.45), '#2c2d2e');
  });
  // Adirondack chair: sloped slat seat, fanned back, broad arms (0.78 wide)
  for (const [nm, col] of [['adiO', '#e05a2a'], ['adiN', '#20365e'], ['adiW', '#ece9e1'], ['adiG', '#3f6b4a']]) pre(nm, (A) => {
    for (let i = 0; i < 5; i++) { const x = -0.28 + i * 0.14; A('paint', beamG([x, 0.4, 0.34], [x, 0.3, -0.16], 0.11, 0.025), col); }
    for (let i = 0; i < 5; i++) { const x = -0.24 + i * 0.12; A('paint', beamG([x * 0.9, 0.3, -0.16], [x * 1.25, 1.02, -0.5], 0.1, 0.025), col); }
    A('paint', beamG([-0.33, 0.66, -0.36], [0.33, 0.68, -0.36], 0.05, 0.04), col);
    for (const s of [-1, 1]) {
      A('paint', bx(0.13, 0.025, 0.78, s * 0.38, 0.62, 0.0), col);
      A('paint', bx(0.05, 0.62, 0.06, s * 0.36, 0, 0.3), col);
      A('paint', beamG([s * 0.33, 0.02, -0.38], [s * 0.33, 0.42, 0.36], 0.04, 0.1), col);
    }
  });
  // bistro set: round mesh-top table on a pedestal, three chairs (dark green powder coat)
  pre('bistro', (A) => {
    const K = C.green;
    A('paint', cy(0.25, 0.27, 0.03, 0, 0, 0, 8), K); A('paint', cy(0.035, 0.035, 0.72, 0, 0.02, 0, 6), K); A('paint', cy(0.4, 0.4, 0.035, 0, 0.72, 0, 10), K);
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3 + 0.4, cxp = Math.sin(a) * 0.72, czp = Math.cos(a) * 0.72;
      const m = new THREE.Matrix4().makeRotationY(a + Math.PI).setPosition(cxp, 0, czp);
      const parts = [bx(0.42, 0.03, 0.42, 0, 0.44, 0), bx(0.42, 0.36, 0.03, 0, 0.5, -0.2), bx(0.03, 0.44, 0.03, -0.19, 0, 0.19), bx(0.03, 0.44, 0.03, 0.19, 0, 0.19), bx(0.03, 0.86, 0.03, -0.19, 0, -0.19), bx(0.03, 0.86, 0.03, 0.19, 0, -0.19)];
      for (const g of parts) A('paint', g.applyMatrix4(m), K);
    }
  });
  // umbrella table: the same table under a market umbrella (canopy colour per variant)
  for (const [nm, col] of [['umbO', '#e84a27'], ['umbN', '#1d3461']]) pre(nm, (A) => {
    for (const [b, g] of PRE.bistro) A(b, g.clone());
    A('paint', cy(0.022, 0.022, 2.35, 0, 0.7, 0, 6), '#d6d6d2');
    const can = new THREE.CylinderGeometry(0.04, 1.35, 0.42, 8, 1, true).translate(0, 2.36, 0); A('paint', can, col);
    A('paint', cy(0.05, 0.05, 0.12, 0, 2.55, 0, 6), '#d6d6d2');
  });
  // cornhole board: 0.61 x 1.22, front 0.08 high, back 0.3 (the top face is an atlas face added at placement)
  pre('cornhole', (A) => {
    const t = Math.atan2(0.22, 1.2);
    const top = new THREE.BoxGeometry(0.61, 0.03, 1.22).applyMatrix4(new THREE.Matrix4().makeRotationX(t).setPosition(0, 0.19, 0)); A('paint', top, '#d9cfb8');
    for (const s of [-1, 1]) A('paint', bx(0.03, 0.3, 0.06, s * 0.28, 0, -0.56), '#b9ab8e');
  });
  // timber picnic table on a steel A-frame (the dining lawns)
  pre('picnic', (A) => {
    for (let i = 0; i < 5; i++) A('paint', bx(1.85, 0.05, 0.145, 0, 0.74, -0.31 + i * 0.155), i % 2 ? C.wood : '#94653f');
    for (const sz of [-0.68, 0.68]) for (let i = 0; i < 2; i++) A('paint', bx(1.85, 0.05, 0.14, 0, 0.44, sz + (i - 0.5) * 0.15), i % 2 ? C.wood : '#94653f');
    for (const sx of [-0.7, 0.7]) {
      A('paint', beamG([sx, 0, -0.62], [sx, 0.72, 0.0], 0.05, 0.05), '#2a3238'); A('paint', beamG([sx, 0, 0.62], [sx, 0.72, 0.0], 0.05, 0.05), '#2a3238');
      A('paint', bx(0.05, 0.05, 1.6, sx, 0.4, 0), '#2a3238');
    }
  });
  yield;
  // spikeball ring: yellow rim on five black legs, the net
  pre('spike', (A) => {
    A('paint', cy(0.46, 0.46, 0.06, 0, 0.16, 0, 16), '#e7d21f'); A('paint', cy(0.43, 0.43, 0.012, 0, 0.19, 0, 16), '#1b1b1b');
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5; A('paint', bx(0.04, 0.17, 0.04, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4), '#1b1b1b'); }
  });
  // concrete ping-pong table (outdoor), steel net
  pre('pingpong', (A) => {
    A('stone', bx(2.74, 0.08, 1.525, 0, 0.68, 0), '#4e6a5d'); A('stone', bx(0.28, 0.68, 1.0, -0.9, 0, 0), C.concDk); A('stone', bx(0.28, 0.68, 1.0, 0.9, 0, 0), C.concDk);
    A('paint', bx(2.74, 0.006, 0.03, 0, 0.761, 0.74), '#f2f2ee'); A('paint', bx(2.74, 0.006, 0.03, 0, 0.761, -0.74), '#f2f2ee');
    A('paint', bx(0.03, 0.006, 1.525, -1.355, 0.761, 0), '#f2f2ee'); A('paint', bx(0.03, 0.006, 1.525, 1.355, 0.761, 0), '#f2f2ee');
    A('paint', bx(0.03, 0.15, 1.6, 0, 0.76, 0), '#3a3e40');
  });
  // front-load dumpster (2 yd-ish), body tinted per variant, black lids
  for (const [nm, col] of [['dumpG', '#2f5a3c'], ['dumpB', '#2a4d86'], ['dumpK', '#4a4d50']]) pre(nm, (A) => {
    A('paint', bx(1.9, 1.05, 1.15, 0, 0.12, 0), col);
    A('paint', beamG([-0.95, 1.17, 0.58], [0.95, 1.17, 0.58], 0.06, 0.08), col);
    A('paint', bx(0.94, 0.06, 1.25, -0.48, 1.18, -0.02).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.08)), '#1d1f20');
    A('paint', bx(0.94, 0.06, 1.25, 0.48, 1.18, -0.02).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.08)), '#1d1f20');
    for (const s of [-1, 1]) A('paint', bx(0.1, 0.16, 1.0, s * 1.0, 0.7, 0), col);
    for (const [x, z] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) A('paint', cy(0.07, 0.07, 0.12, x, 0, z, 6), '#111111');
  });
  // trash compactor with its chute
  pre('compactor', (A) => {
    A('paint', bx(2.3, 1.6, 4.2, 0, 0, 0), '#3b5f86'); A('paint', bx(2.32, 0.2, 4.22, 0, 1.6, 0), '#2a3b52');
    A('paint', bx(1.6, 0.9, 0.6, 0, 0.9, 2.4), '#56595c'); A('paint', bx(0.5, 0.6, 0.3, 0.7, 0.5, 2.25), '#222426');
  });
  // brick dumpster enclosure: three walls 1.9 high, 6.4 x 3.6 outside, open front (+z) with a pair of steel gates
  pre('enclosure', (A) => {
    A('stone', bx(6.4, 0.08, 3.6, 0, 0, 0), C.conc);
    A('brick', bx(6.4, 1.9, 0.3, 0, 0, -1.65), C.brickD); A('brick', bx(0.3, 1.9, 3.6, -3.05, 0, 0), C.brickD); A('brick', bx(0.3, 1.9, 3.6, 3.05, 0, 0), C.brickD);
    A('stone', bx(6.5, 0.08, 0.38, 0, 1.9, -1.65), C.stoneCap); A('stone', bx(0.38, 0.08, 3.7, -3.05, 1.9, 0), C.stoneCap); A('stone', bx(0.38, 0.08, 3.7, 3.05, 1.9, 0), C.stoneCap);
    // gates swung half open
    for (const s of [-1, 1]) {
      const m = new THREE.Matrix4().makeRotationY(s * 0.9).setPosition(s * 2.9, 0, 1.8);
      A('paint', bx(2.8, 1.6, 0.05, -s * 1.4, 0.15, 0).applyMatrix4(m), '#3b3e40');
      for (let k = 0; k < 7; k++) A('paint', bx(0.04, 1.5, 0.07, -s * (0.2 + k * 0.4), 0.2, 0).applyMatrix4(m), '#2a2c2e');
    }
  });
  pre('bollardY', (A) => { A('paint', cy(0.11, 0.11, 1.0, 0, 0, 0, 8), C.yellow); A('paint', cy(0.06, 0.11, 0.08, 0, 1.0, 0, 8), C.yellow); A('paint', cy(0.115, 0.115, 0.05, 0, 0.82, 0, 8), '#1b1b1b'); });
  // Housing utility cart: white body and roof, black seat, small green dump bed
  pre('cart', (A) => {
    A('paint', bx(1.2, 0.5, 2.6, 0, 0.25, 0), '#ecece8'); A('paint', bx(1.22, 0.06, 1.0, 0, 0.75, 0.8), '#e4e4df');
    A('paint', bx(1.1, 0.22, 0.5, 0, 0.75, -0.05), '#1f2122'); A('paint', bx(1.1, 0.5, 0.1, 0, 0.95, -0.3), '#1f2122');
    A('paint', bx(1.2, 0.35, 1.0, 0, 0.75, -0.85), '#2f6b3b');
    for (const [x, z] of [[-0.55, 1.15], [0.55, 1.15], [-0.55, -0.35], [0.55, -0.35]]) A('paint', cy(0.03, 0.03, 1.2, x, 0.75, z, 5), '#d6d6d2');
    A('paint', bx(1.3, 0.06, 1.75, 0, 1.95, 0.4), '#f2f2ee');
    A('glass', bx(1.05, 0.7, 0.03, 0, 1.15, 1.2));
    for (const [x, z] of [[-0.6, 0.85], [0.6, 0.85], [-0.6, -0.85], [0.6, -0.85]]) A('paint', new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10).rotateZ(Math.PI / 2).translate(x, 0.24, z), '#141414');
  });
  // dock bumper pair and a roll-up door panel (front = +z out of the wall)
  pre('dockdoor', (A) => {
    A('metal', bx(3.2, 3.4, 0.08, 0, 0.9, 0.04), '#c9ccce');
    for (let k = 0; k < 17; k++) A('metal', bx(3.2, 0.02, 0.1, 0, 0.95 + k * 0.2, 0.05), '#aeb2b4');
    A('paint', bx(3.4, 0.14, 0.16, 0, 4.3, 0.08), '#5a5e60');
    for (const s of [-1, 1]) A('paint', bx(0.25, 0.45, 0.25, s * 1.3, 0.55, 0.15), '#1b1b1b');
    A('stone', bx(3.6, 0.9, 0.4, 0, 0, 0.2), C.concDk);
    for (const s of [-1, 1]) A('paint', bx(0.08, 4.4, 0.12, s * 1.66, 0, 0.06), C.yellow);
  });

  // ---------------------------------------------------------------- placement wrappers (validate, draw, collide)
  const carSpots = [];
  const SEATS = [];
  function bench(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.05, { ...opt, tag: 'bench' })) return false;
    place('bench', x, z, ry);
    kit.collideBox(x - Math.sin(ry) * 0.05, z - Math.cos(ry) * 0.05, 1.9, 0.62, -ry, 0.95);
    SEATS.push([x - Math.sin(ry) * 0.04, z - Math.cos(ry) * 0.04]);
    claim(x, z, 1.1); stats.benches++; return true;
  }
  function slabBench(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.1, { ...opt, tag: 'slab' })) return false;
    place('slab', x, z, ry); kit.collideBox(x, z, 2.1, 0.5, -ry, 0.46); SEATS.push([x, z]); claim(x, z, 1.15); stats.benches++; return true;
  }
  function bins(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.65, { ...opt, tag: 'bins' })) return false;
    place('bins', x, z, ry); coll(x, z, ry, 0, 0, 1.3, 0.62, 1.0); claim(x, z, 0.75); stats.bins++; return true;
  }
  function planter(x, z, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.8, { ...opt, tag: 'planter' })) return false;
    place('planter', x, z, 0);
    shrub(x, 0.6, z, 0.7, 1.1, [1.08, 1.0, 0.8]);
    kit.collideCircle(x, z, 0.78, 0.62); claim(x, z, 0.85); return true;
  }
  function chair(kind, x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.5, { ...opt, tag: 'chair' })) return false;
    place(kind, x, z, ry); coll(x, z, ry, 0, 0, 0.8, 0.85, 0.7); SEATS.push([x, z]); claim(x, z, 0.55); stats.chairs++; return true;
  }
  function bistro(kind, x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.15, { ...opt, tag: 'bistro' })) return false;
    place(kind, x, z, ry); kit.collideCircle(x, z, 0.42, 0.75);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4 + ry; const px = x + Math.sin(a) * 0.72, pz = z + Math.cos(a) * 0.72; kit.collideCircle(px, pz, 0.24, 0.5); SEATS.push([px, pz]); }
    claim(x, z, 1.2); stats.tables++; return true;
  }
  function dumpster(kind, x, z, ry) { place(kind, x, z, ry); coll(x, z, ry, 0, 0, 2.0, 1.3, 1.3); claim(x, z, 1.3); stats.dumpsters++; }
  function enclosure(x, z, ry, n = 2, opt = {}) {
    if (!opt.force && !spotOK(x, z, 3.4, { ...opt, area: false, tag: 'encl' })) return false;
    place('enclosure', x, z, ry);
    coll(x, z, ry, 0, -1.65, 6.4, 0.3, 1.95); coll(x, z, ry, -3.05, 0, 0.3, 3.6, 1.95); coll(x, z, ry, 3.05, 0, 0.3, 3.6, 1.95);
    const kinds = ['dumpG', 'dumpB', 'dumpK'];
    for (let k = 0; k < n; k++) { const [px, pz] = L2W(x, z, ry, n === 1 ? 0 : (k ? 1.45 : -1.45), -0.75); dumpster(kinds[(k + Math.floor(rnd() * 3)) % 3], px, pz, ry); }
    claim(x, z, 3.6); return true;
  }
  function cart(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.4, { ...opt, area: false, tag: 'cart' })) return false;
    place('cart', x, z, ry); coll(x, z, ry, 0, 0.1, 1.3, 2.7, 1.9); claim(x, z, 1.5); return true;
  }
  const faceTo = (dx, dz) => Math.atan2(dx, dz);
  // monument sign with a panel facing ry
  function monument(x, z, ry, l1, l2, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.9, { ...opt, tag: 'monument' })) return false;
    place('monument', x, z, ry);
    const r = panel(l1, l2);
    if (r) { const [px, pz] = L2W(x, z, ry, 0, 0.36); face(r, 2.5, 0.6, px, 0.71, pz, ry); const [qx, qz] = L2W(x, z, ry, 0, -0.36); face(r, 2.5, 0.6, qx, 0.71, qz, ry + Math.PI); }
    kit.collideBox(x, z, 3.6, 0.95, -ry, 1.7); claim(x, z, 2.0); stats.signs++; return true;
  }
  function wayfind(x, z, ry, title, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.6, { ...opt, tag: 'wayfind' })) return false;
    place('wayfind', x, z, ry);
    const nx = Math.sin(ry), nz = Math.cos(ry);
    const f1 = signFace(title, x, z, nx, nz); if (f1) face(f1, 0.7, 1.22, x + nx * 0.03, 1.6, z + nz * 0.03, ry);
    const f2 = signFace(title, x, z, -nx, -nz); if (f2) face(f2, 0.7, 1.22, x - nx * 0.03, 1.6, z - nz * 0.03, ry + Math.PI);
    kit.collideBox(x, z, 0.8, 0.2, -ry, 2.4); claim(x, z, 0.7); stats.signs++; return true;
  }
  function signPost(r, x, z, ry, w = 0.6, h = 0.6, y = 1.9, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.3, { ...opt, area: false, tag: 'post' })) return false;
    put('paint', xf(bx(0.06, y + h / 2, 0.06, 0, 0, 0), x, 0, z, 0), C.galv);
    const [px, pz] = L2W(x, z, ry, 0, 0.04); face(r, w, h, px, y, pz, ry);
    put('paint', xf(bx(w + 0.02, h + 0.02, 0.02, 0, y - h / 2 - 0.01, 0.02), x, 0, z, ry), '#c9c9c6');
    kit.collideCircle(x, z, 0.08, 2.5); claim(x, z, 0.4); stats.signs++; return true;
  }
  const pad = (x, z, w, d, ry, col = C.conc, y = 0.032) => flat('pave', x, z, w, d, -ry, y, col);

  // a row of galvanised campus hoops on two rails with parked bikes (bike-racks.js style, merged here)
  const BIKE_COLS = ['#1f1f22', '#7a1d1d', '#1f3558', '#d9d9d6', '#3c6e47', '#8a8f94', '#c45a1d', '#2c6f8f', '#5a3a6e', '#b8b23a'];
  const wheelG = new THREE.CylinderGeometry(0.33, 0.33, 0.035, 10).rotateX(Math.PI / 2);
  function bike(x, y, z, ang, col, lean = 0) {
    // ang: heading of the bike's long axis; built along local +x, then rotated; y: the pad it stands on
    parkedBike(x, y, z, ang);
    const parts = [];
    parts.push([wheelG.clone().translate(-0.52, 0.33, 0), '#151515'], [wheelG.clone().translate(0.52, 0.33, 0), '#151515']);
    parts.push([beamG([-0.52, 0.33, 0], [-0.12, 0.33, 0], 0.035, 0.035), col], [beamG([-0.12, 0.33, 0], [0.4, 0.78, 0], 0.04, 0.04), col], [beamG([-0.12, 0.33, 0], [-0.2, 0.82, 0], 0.04, 0.04), col]);
    parts.push([beamG([-0.2, 0.82, 0], [0.4, 0.78, 0], 0.04, 0.04), col], [beamG([-0.52, 0.33, 0], [-0.2, 0.82, 0], 0.03, 0.03), col], [beamG([0.52, 0.33, 0], [0.4, 0.86, 0], 0.035, 0.035), col]);
    parts.push([bx(0.06, 0.03, 0.5, 0.38, 0.9, 0), '#1b1b1b'], [bx(0.24, 0.05, 0.1, -0.22, 0.86, 0), '#1b1b1b']);
    const m = new THREE.Matrix4().makeRotationX(lean).premultiply(new THREE.Matrix4().makeRotationY(-ang)).setPosition(x, y, z);
    for (const [g, c] of parts) put('paint', g.applyMatrix4(m), c);
    stats.bikes++;
  }
  // n hoops along direction ang from (x, z); bikes cross the row (fill = share of slots taken)
  function rackRow(x, z, ang, n, fill = 0.7, opt = {}) {
    const dx = Math.cos(ang), dz = Math.sin(ang), L = (n - 1) * 0.9;
    const c0x = x + dx * L / 2, c0z = z + dz * L / 2;
    if (!opt.force) {
      for (let s = 0; s <= L + 0.01; s += 0.9) if (!spotOK(x + dx * s, z + dz * s, 1.0, { ...opt, tag: 'rack', pts: false })) return false;
      for (let s = 0; s <= L + 0.01; s += 0.9) if (!clearOfPts(x + dx * s, z + dz * s, 0.5)) { log.push('rack pts ' + (x + dx * s).toFixed(1) + ',' + (z + dz * s).toFixed(1)); return false; }
    }
    const PAD = 0.03; pad(c0x, c0z, L + 1.6, 2.6, -ang, C.concLt, PAD);
    for (const o of [-0.25, 0.25]) put('paint', xf(bx(L + 0.4, 0.04, 0.05, 0, 0.02, o), c0x, 0, c0z, -ang), C.galv);
    for (let k = 0; k < n; k++) {
      const s = k * 0.9, px = x + dx * s, pz = z + dz * s;
      const m = new THREE.Matrix4().makeRotationY(-ang).setPosition(px, 0, pz);
      // hoop: two legs (set in the pad) and a rounded top, across the row
      put('paint', bx(0.045, 0.82, 0.045, 0, 0, -0.25).applyMatrix4(m), C.galv);
      put('paint', bx(0.045, 0.82, 0.045, 0, 0, 0.25).applyMatrix4(m), C.galv);
      put('paint', beamG([0, 0.82, -0.25], [0, 0.9, -0.12], 0.045, 0.045).applyMatrix4(m), C.galv);
      put('paint', beamG([0, 0.9, -0.12], [0, 0.9, 0.12], 0.045, 0.045).applyMatrix4(m), C.galv);
      put('paint', beamG([0, 0.9, 0.12], [0, 0.82, 0.25], 0.045, 0.045).applyMatrix4(m), C.galv);
      for (const side of [-1, 1]) if (rnd() < fill) {
        const bxp = px + dx * side * 0.2, bzp = pz + dz * side * 0.2;
        const flip = rnd() < 0.5 ? 0 : Math.PI;
        bike(bxp, PAD, bzp, ang + Math.PI / 2 + flip + (rnd() - 0.5) * 0.12, BIKE_COLS[Math.floor(rnd() * BIKE_COLS.length)], (rnd() - 0.5) * 0.08);
      }
    }
    kit.bare(kit.collideBox(c0x, c0z, L + 0.6, 2.0, ang, 1.0));
    claim(c0x, c0z, L / 2 + 0.8); stats.racks++;
    return true;
  }

  // =============================================================== 1. SURFACE LOTS
  // Every map lot in the box: stalls head-in along the long edges, a centre aisle, curbed islands at the row ends
  // (a tree or a light pole), wheel stops, accessible stalls by the entrance, the permit sign, a pay station.
  const STALL_W = 2.7, STALL_D = 5.3;
  const LOTS = [
    { at: [-761, 626], tree: 'maple', encl: [[-822.5, 627, Math.PI / 2], [-636, 621, -Math.PI / 2]] },
    { at: [-634, 505], tree: 'locust', encl: [[-635, 520.8, Math.PI]] },
    { at: [-755, 597], tree: 'orn', encl: [[-748.6, 604.8, -Math.PI / 2]] },
    { at: [-883, 502], tree: 'orn', encl: [[-874.2, 502.5, -Math.PI / 2]] },
    { at: [-476, 470], tree: 'locust' },
    { at: [-439, 588], tree: 'maple' },
  ];
  let lotVeg = 40;
  yield;
  for (const L of LOTS) {
    try {
      const ring = findArea('parking', L.at[0], L.at[1]);
      if (!ring) { log.push('lot missing ' + L.at); continue; }
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const alongX = x1 - x0 >= z1 - z0;
      const U0 = alongX ? x0 : z0, U1 = alongX ? x1 : z1, V0 = alongX ? z0 : x0, V1 = alongX ? z1 : x1, depth = V1 - V0;
      const W = (u, v) => (alongX ? [u, v] : [v, u]);
      const reserve = [];
      for (const e of L.encl || []) { reserve.push([e[0], e[1], 4.4]); }
      const inLot = (x, z, m) => pip(x, z, ring) && ringD(x, z, ring) >= m;
      // the lot's own aisle roads are drivable; other paths and streets crossing it are kept clear
      const rows = [];
      if (depth >= 2 * STALL_D + 5.5) rows.push({ v: V0 + 0.35, dir: 1 }, { v: V1 - 0.35, dir: -1 });
      else if (depth >= STALL_D + 5.0) rows.push({ v: V0 + 0.35, dir: 1 });
      let adaLeft = 2, entrance = null;
      // the entrance: the lot edge point nearest a street
      { let bd = 1e9; for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; for (let t = 0; t <= 1; t += 0.1) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; for (const R of ROADS) { if (R.cls > 3 || !near(R, x, z, 25)) continue; const d = roadD(x, z, R); if (d < bd) { bd = d; entrance = [x, z]; } } } } }
      for (const row of rows) {
        const stalls = [];
        for (let u = U0 + 0.6 + STALL_W / 2; u <= U1 - 0.6 - STALL_W / 2; u += STALL_W) {
          const samp = []; for (const du of [-1.2, 0, 1.2]) for (const dv of [0.2, 1.6, 3.2, 5.0]) samp.push(W(u + du, row.v + row.dir * dv));
          const [mx, mz] = W(u, row.v + row.dir * STALL_D / 2);
          const ok = samp.every(([x, z]) => inLot(x, z, 0.1)) && !nearBuilding(mx, mz, 3.0) && clearOfRoads(mx, mz, 2.4, null, 1) &&
            ROADS.every(R => R.cls < 4 || !near(R, mx, mz, 4) || roadD(mx, mz, R) > 2.0) && !reserve.some(([rx, rz, rr]) => Math.hypot(rx - mx, rz - mz) < rr) && clearOfPts(mx, mz, 1.1) && inBox(mx, mz, 1);
          stalls.push(ok ? u : null);
        }
        // runs of good stalls
        const runs = []; let cur = null;
        for (const s of stalls) { if (s === null) { if (cur) { runs.push(cur); cur = null; } continue; } if (!cur) cur = []; cur.push(s); }
        if (cur) runs.push(cur);
        for (const run of runs) {
          if (run.length < 2) continue;
          const isl = new Set(); if (run.length >= 7) { isl.add(0); isl.add(run.length - 1); } if (run.length >= 22) isl.add(Math.floor(run.length / 2));
          const ang = alongX ? (row.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (row.dir > 0 ? 0 : Math.PI);   // car heading: into the stall
          run.forEach((u, k) => {
            const [hx, hz] = W(u, row.v + row.dir * 0.25), [mx, mz] = W(u, row.v + row.dir * STALL_D / 2);
            if (isl.has(k)) {
              // curbed island the size of a stall, mulch, a tree (or a light pole)
              const ring2 = [[-1.15, 0.25], [1.15, 0.25], [1.15, STALL_D - 0.35], [-1.15, STALL_D - 0.35]].map(([du, dv]) => W(u + du, row.v + row.dir * dv));
              const g = kit.extrude(ring2, 0, 0.15); put('stone', g, C.concLt);
              flatPoly('pave', kit.offset(ring2, -0.18), 0.155, C.mulch);
              kit.collidePoly(ring2, 0.15);
              const pole = (k === Math.floor(run.length / 2) && run.length >= 22) || (k === 0 && rnd() < 0.35);
              if (pole) { place('pole', mx, mz, alongX ? 0 : Math.PI / 2); kit.collideCircle(mx, mz, 0.32, 9); glowBox(0.4, 0.04, 0.6, mx + (alongX ? 0 : 1.35), 8.8, mz + (alongX ? 1.35 : 0)); glowBox(0.4, 0.04, 0.6, mx - (alongX ? 0 : 1.35), 8.8, mz - (alongX ? 1.35 : 0)); }
              else if (lotVeg > 0 && tree(mx, mz, 6 + rnd() * 2, L.tree, 4.5, 0.15)) lotVeg--;
              else shrub(mx, 0.15, mz, 0.9, 1.4, [0.9, 1.0, 0.85]);
              claim(mx, mz, 1.4); stats.islands++;
              return;
            }
            // stripes on both sides, a wheel stop, a car most of the time
            for (const du of [-STALL_W / 2, STALL_W / 2]) { const [sx, sz] = W(u + du, row.v + row.dir * STALL_D / 2); flat('pave', sx, sz, alongX ? 0.1 : STALL_D - 0.2, alongX ? STALL_D - 0.2 : 0.1, 0, 0.034, C.paint); }
            const [wx, wz] = W(u, row.v + row.dir * 0.75);
            put('stone', xf(bx(1.8, 0.12, 0.16, 0, 0, 0), wx, 0, wz, alongX ? 0 : Math.PI / 2), '#cfcac0');
            const ada = adaLeft > 0 && entrance && Math.hypot(mx - entrance[0], mz - entrance[1]) < 30;
            if (ada) {
              adaLeft--;
              const [px, pz] = W(u, row.v + row.dir * STALL_D * 0.55);
              face(R_.adaG, 1.4, 1.4, px, 0.036, pz, alongX ? (row.dir > 0 ? Math.PI : 0) : (row.dir > 0 ? -Math.PI / 2 : Math.PI / 2), true);
              signPost(R_.ada, hx, hz, faceTo(...(alongX ? [0, row.dir] : [row.dir, 0])), 0.45, 0.45, 1.8, { force: true });
              if (rnd() < 0.4) carSpots.push({ x: mx, y: 0, z: mz, ang: ang + (rnd() - 0.5) * 0.04 });
            } else if (rnd() < 0.68) carSpots.push({ x: mx + (rnd() - 0.5) * 0.25 * (alongX ? 1 : 0), y: 0, z: mz + (rnd() - 0.5) * 0.25 * (alongX ? 0 : 1), ang: ang + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.05 });
            claim(mx, mz, 1.3); stats.stalls++;
          });
        }
      }
      // dumpster enclosures at the lot ends
      for (const e of L.encl || []) enclosure(e[0], e[1], e[2], 2, { force: true });
      // permit sign and pay station at the entrance (just inside the lot edge)
      if (entrance) {
        const cxl = (x0 + x1) / 2, czl = (z0 + z1) / 2, vx = cxl - entrance[0], vz = czl - entrance[1], vl = Math.hypot(vx, vz) || 1;
        const sp = findSpot(entrance[0] - vx / vl * 1.4, entrance[1] - vz / vl * 1.4, (x, z) => spotOK(x, z, 0.9, { area: false, road: 0.4, tag: 'lotsign' }), 4);
        if (sp) {
          const ry = faceTo(-vx, -vz);
          place('lotsign', sp[0], sp[1], ry); const [fx, fz] = L2W(sp[0], sp[1], ry, 0, -0.03); face(R_.lot, 1.5, 0.94, fx, 1.52, fz, ry);
          kit.collideBox(sp[0], sp[1], 1.6, 0.2, -ry, 2.3); claim(sp[0], sp[1], 1.0); stats.signs++;
          const pp = findSpot(sp[0] + Math.cos(ry) * 2.0, sp[1] - Math.sin(ry) * 2.0, (x, z) => spotOK(x, z, 0.5, { area: false, road: 0.4, tag: 'pay' }), 3);
          if (pp) { place('pay', pp[0], pp[1], ry); const [qx, qz] = L2W(pp[0], pp[1], ry, 0, 0.19); face(R_.pay2, 0.3, 0.3, qx, 1.42, qz, ry); face(R_.pay, 0.34, 0.34, pp[0] + Math.sin(ry) * 0.19, 1.82, pp[1] + Math.cos(ry) * 0.19, ry); kit.collideBox(pp[0], pp[1], 0.6, 0.5, -ry, 1.8); claim(pp[0], pp[1], 0.6); }
        }
      }
    } catch (e) { console.warn('ikenberry lots', e); }
    yield;
  }

  // =============================================================== 2. THE COURT SOUTH OF NUGENT
  try {
    // buff concrete-paver plaza between the hall's faces and the lawn (two tones in 1.2 m courses)
    const zS = 414.5;
    const plaza = [[-849.2, 399.2], [-838.4, 399.2], [-838.4, 399.0], [-824.4, 399.0], [-824.4, 394.5], [-800.3, 394.5], [-800.3, 398.1], [-788.2, 398.1], [-788.2, 400.5], [-779, 400.5], [-779, zS], [-849.2, zS]];
    flatPoly('pave', plaza, 0.04, C.paver);
    for (let z = 400.4; z < zS - 0.6; z += 2.4) flat('pave', -814, z + 0.6, 69.6, 1.2, 0, 0.052, C.paverB);   // 12 mm over the plaza
    // edge band of darker pavers along the lawn
    flat('pave', -814.1, zS - 0.3, 70.2, 0.6, 0, 0.045, '#a99c82');
    // four raised square planters with honeylocusts (seat-height concrete walls)
    for (const [x, z] of [[-842.5, 408.5], [-828.5, 408.5], [-797, 408.5], [-785.5, 407.5]]) {
      const r2 = [[x - 1.3, z - 1.3], [x + 1.3, z - 1.3], [x + 1.3, z + 1.3], [x - 1.3, z + 1.3]];
      put('stone', kit.extrude(r2, 0, 0.46, [kit.offset(r2, -0.28)]), '#c8c1b2');
      flatPoly('pave', kit.offset(r2, -0.28), 0.4, C.mulch);
      kit.collideBox(x, z, 2.6, 2.6, 0, 0.46);
      kit.tree(x, 0.4, z, 8.5 + rnd() * 1.5, 'locust'); vegLeft--; stats.trees++;
      for (let k = 0; k < 3; k++) shrub(x + (k - 1) * 0.7, 0.4, z + 0.75, 0.45, 0.6, [1.0, 1.05, 0.8]);
      claim(x, z, 1.8); SEATS.push([x - 1.15, z], [x + 1.15, z]);
    }
    // bistro sets between the planters (keep the door at -812 clear)
    const bs = [[-835.5, 403.5], [-835.5, 411.2], [-821.5, 405.5], [-791.2, 403.5], [-845.2, 403.2]];
    const inPlaza = (x, z) => pip(x, z, plaza) && z < zS - 1.3 && z > 401;
    bs.forEach(([x, z], i) => { const sp = findSpot(x, z, (px, pz) => inPlaza(px, pz) && spotOK(px, pz, 1.15, { tag: 'bistro', area: false, bld: 0.6, road: null }), 3.6); if (sp) bistro('bistro', sp[0], sp[1], rnd() * TAU, { force: true }); });
    // concrete ping-pong table on the east side
    { const sp = findSpot(-806, 408.5, (px, pz) => inPlaza(px, pz) && spotOK(px, pz, 1.6, { tag: 'pingpong', area: false, bld: 0.6, road: null }), 6); if (sp) { const [x, z] = sp; place('pingpong', x, z, 0); kit.collideBox(x, z, 2.8, 1.6, 0, 0.8); claim(x, z, 2.2); } }
    // benches on the lawn edge, facing the Commons
    for (const x of [-846, -832, -818, -790]) bench(x, zS + 0.9, 0, { area: false, bld: 0.4, road: 0.1 });
    bins(-825.0, zS - 0.9, 0, { area: false, bld: 0.4, road: null });
    // a crowded bike row along Nugent's west wing (the hall's court door is at z 425)
    rackRow(-847.6, 401.2, Math.PI / 2, 8, 0.85, { area: false, bld: 0.2, road: 0.1 });
    // garden beds along the east bar (mulch strips, shrubs and grasses), leaving the door at -773 clear
    for (const [xa, xb] of [[-786.8, -777], [-769, -738]]) {
      const zb = 389.8, zc = 395.6;
      flatPoly('pave', [[xa, zb], [xb, zb], [xb, zc], [xa, zc]], 0.035, C.mulch);
      put('stone', kit.extrude([[xa, zc], [xb, zc], [xb, zc + 0.25], [xa, zc + 0.25]], 0, 0.18), C.concLt);
      for (let x = xa + 0.9; x < xb - 0.5; x += 1.7 + rnd() * 0.6) shrub(x, 0, zb + 1.2 + rnd() * 3.2, 0.5 + rnd() * 0.6, 0.9 + rnd() * 0.5, rnd() < 0.4 ? [1.1, 1.05, 0.75] : [0.9, 1.02, 0.85]);
    }
  } catch (e) { console.warn('ikenberry court', e); }
  yield;

  // =============================================================== 3. THE COMMONS LAWN AND THE LAWNS ROUND THE HUB
  try {
    const lawn = findArea('grass', -794, 451);
    const inCore = (x, z) => x > -930 && x < -650 && z > 410 && z < 600;
    const lawnOK = (x, z, r) => inArea(x, z, 'grass') && spotOK(x, z, r, { area: false, road: 0.9, tag: 'lawn' });
    // Adirondack chair groups: 3-4 chairs in an arc facing a point (some with a chair pulled away)
    const KINDS = ['adiO', 'adiN', 'adiW', 'adiO', 'adiG'];
    const groups = [[-812, 432], [-773, 474], [-808, 478], [-760, 445], [-878, 470], [-905, 590], [-735, 520], [-840, 520], [-812, 545],
      [-790, 458], [-826, 458], [-845, 440], [-748, 490], [-785, 500], [-862, 500], [-715, 470]];
    for (const [gx, gz] of groups) {
      yield;
      const sp = findSpot(gx, gz, (x, z) => lawnOK(x, z, 2.4), 7); if (!sp) continue;
      const n = 3 + (rnd() < 0.5 ? 1 : 0), a0 = rnd() * TAU, kind = KINDS[Math.floor(rnd() * KINDS.length)];
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - (n - 1) / 2) * 0.9, px = sp[0] + Math.cos(a) * 1.7, pz = sp[1] + Math.sin(a) * 1.7;
        chair(rnd() < 0.75 ? kind : KINDS[Math.floor(rnd() * KINDS.length)], px, pz, faceTo(sp[0] - px, sp[1] - pz) + (rnd() - 0.5) * 0.4, { area: false, road: 0.6 });
      }
    }
    yield;
    // hammocks between real tree pairs on the lawns (3.4 - 5.2 m apart, nothing in between)
    const HCOL = ['#e05a2a', '#2a7f8f', '#1f3a6e', '#c43a3a', '#5a8a3a', '#e3b23c'];
    const pairs = [];
    for (let i = 0; i < TREES.length; i++) for (let j = i + 1; j < TREES.length; j++) {
      const a = TREES[i], b = TREES[j], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d < 3.6 || d > 5.4) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (!inCore(mx, mz) || !inArea(mx, mz, 'grass')) continue;
      if (!clearOfRoads(mx, mz, 1.6) || nearBuilding(mx, mz, 4)) continue;
      pairs.push([a, b, mx, mz]);
    }
    yield;
    const used = [];
    let nh = 0;
    for (const [a, b, mx, mz] of pairs.sort(() => rnd() - 0.5)) {
      if (nh >= 7) break;
      if (used.some(([ux, uz]) => Math.hypot(ux - mx, uz - mz) < 22)) continue;
      used.push([mx, mz]); nh++;
      const col = HCOL[nh % HCOL.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      const A0 = [a[0] + ux * 0.3, 1.75, a[1] + uz * 0.3], B0 = [b[0] - ux * 0.3, 1.75, b[1] - uz * 0.3];
      // ropes to the ends of the cloth, then the cloth sagging in 6 segments
      const e0 = 0.9, e1 = d - 0.6 - 0.9, N = 6, P = [];
      for (let k = 0; k <= N; k++) { const t = k / N, s = 0.3 + e0 + (e1 - e0) * t; P.push([a[0] + ux * s, 1.0 - 0.42 * Math.sin(Math.PI * t), a[1] + uz * s]); }
      put('paint', beamG(A0, P[0], 0.02, 0.02), '#d8d2c0'); put('paint', beamG(B0, P[N], 0.02, 0.02), '#d8d2c0');
      for (let k = 0; k < N; k++) put('paint', beamG(P[k], P[k + 1], 0.85 - 0.35 * Math.abs(k + 0.5 - N / 2) / (N / 2), 0.02), col);
      // straps round the trunks
      put('paint', cy(0.2, 0.2, 0.06, a[0], 1.72, a[1], 8), '#3a3a3a'); put('paint', cy(0.2, 0.2, 0.06, b[0], 1.72, b[1], 8), '#3a3a3a');
      // a backpack and shoes under some
      if (rnd() < 0.7) put('paint', xf(bx(0.32, 0.42, 0.2, 0, 0, 0), P[2][0] + uz * 0.9, 0, P[2][2] - ux * 0.9, rnd() * 3), ['#1f3558', '#2b2b2b', '#7a1d1d'][nh % 3]);
      kit.collideBox(mx, mz, d - 0.8, 0.9, Math.atan2(dz, dx), 1.0);
      claim(mx, mz, d / 2); stats.hammocks++;
    }
    yield;
    // cornhole sets on the lawns: two boards 8.2 m apart, bags on and around them
    for (const [gx, gz, ang] of [[-790, 440, 0.3], [-860, 468, 1.2], [-800, 520, 2.6]]) {
      const ux = Math.cos(ang), uz = Math.sin(ang);
      const sp = findSpot(gx, gz, (x, z) => lawnOK(x, z, 1.2) && lawnOK(x + ux * 4.1, z + uz * 4.1, 1.0) && lawnOK(x - ux * 4.1, z - uz * 4.1, 1.0), 8); if (!sp) continue;
      for (const s of [-1, 1]) {
        const x = sp[0] + ux * 4.1 * s, z = sp[1] + uz * 4.1 * s, ry = faceTo(-ux * s, -uz * s);
        place('cornhole', x, z, ry);
        // top face: atlas board
        const g = uvRect(new THREE.PlaneGeometry(0.6, 1.2), R_.board); g.rotateX(-Math.PI / 2 + Math.atan2(0.22, 1.2)); g.translate(0, 0.21, 0); g.rotateY(ry); g.translate(x, 0, z); G.sign.push(g);
        kit.collideBox(x, z, 0.62, 1.24, -ry, 0.32);
        for (let k = 0; k < 4; k++) { const bxp = x + (rnd() - 0.5) * 1.4 + ux * s * 0.8, bzp = z + (rnd() - 0.5) * 1.4 + uz * s * 0.8; put('paint', xf(bx(0.15, 0.04, 0.15, 0, 0, 0), bxp, 0, bzp, rnd() * 3), k % 2 ? '#c4312a' : '#1f3a7a'); }
        claim(x, z, 1.0);
      }
    }
    yield;
    // picnic tables in pairs on the lawn east of the court and beside the dining centre's west doors
    for (const [gx, gz, ry] of [[-772, 418, 0.1], [-764, 424, -0.15], [-752, 432, 1.5], [-735, 455, 0.4], [-728, 448, 0.2]]) {
      const sp = findSpot(gx, gz, (x, z) => lawnOK(x, z, 1.5), 5); if (!sp) continue;
      place('picnic', sp[0], sp[1], ry); coll(sp[0], sp[1], ry, 0, 0, 1.9, 1.7, 0.78);
      for (const sz of [-0.68, 0.68]) { const [px, pz] = L2W(sp[0], sp[1], ry, 0, sz); SEATS.push([px, pz]); }
      claim(sp[0], sp[1], 1.6); stats.tables++;
    }
    yield;
    // a spikeball ring and a couple of frisbees out on the open lawn
    { const sp = findSpot(-800, 462, (x, z) => lawnOK(x, z, 1.4), 8); if (sp) { place('spike', sp[0], sp[1], 0); claim(sp[0], sp[1], 1.4); } }
    for (const [fx, fz, col] of [[-806, 470, '#f2f2ee'], [-779, 452, '#e05a2a'], [-834, 486, '#2a7f8f']]) {
      const sp = findSpot(fx, fz, (x, z) => lawnOK(x, z, 0.4), 4); if (sp) put('paint', cy(0.135, 0.12, 0.025, sp[0], 0.01, sp[1], 12), col);
    }
    yield;
    // benches round the lawn walk (the circle path), on the lawn side, facing in
    const circ = ROADS.find(R => R.i === 1184 || (R.cls === 5 && R.P.length > 15 && R.x0 < -830 && R.x1 > -760));
    if (circ && lawn) {
      let acc = 0, nextAt = 9;
      for (let k = 0; k + 1 < circ.P.length; k++) {
        const a = circ.P[k], b = circ.P[k + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 0.1) continue;
        const tx = (b[0] - a[0]) / Ls, tz = (b[1] - a[1]) / Ls;
        for (let s = 0; s < Ls; s += 1) {
          acc += 1; if (acc < nextAt) continue;
          const x = a[0] + tx * s, z = a[1] + tz * s;
          for (const sd of [1, -1]) {
            const nx = -tz * sd, nz = tx * sd, px = x + nx * (circ.hw + 1.1), pz = z + nz * (circ.hw + 1.1);
            if (!pip(px, pz, lawn)) continue;
            if (bench(px, pz, faceTo(nx, nz), { area: false, road: 0.2, bld: 2 })) { acc = 0; nextAt = 16 + rnd() * 8; }
            break;
          }
        }
      }
    }
  } catch (e) { console.warn('ikenberry lawn', e); }
  yield;

  // =============================================================== 4. THE DINING CENTRE: EAST PATIO, WEST DOORS, GREGORY DOCK
  try {
    // east patio (between the drum and the east wing): umbrella tables on pavers
    flatPoly('pave', [[-662.5, 421.2], [-650.5, 421.2], [-650.5, 416.2], [-647.2, 416.2], [-647.2, 443.8], [-668.5, 443.6], [-671.5, 437.5], [-668, 428]], 0.04, C.paver);
    for (let z = 423; z < 443; z += 2.4) flat('pave', -657.5, z, 19, 1.2, 0, 0.043, C.paverB);
    [[-660.5, 425.5, 'umbO'], [-654, 427.8, 'umbN'], [-661.5, 433, 'umbN'], [-654.5, 435.8, 'umbO'], [-662.5, 440.2, 'umbO'], [-652, 441.2, 'umbN']].forEach(([x, z, k]) => bistro(k, x, z, rnd() * TAU, { area: false, bld: 0.3, road: null }));
    for (const z of [425, 431, 437]) planter(-649.0, z, { area: false, bld: 0.1, road: null });
    // west doors (facing Nugent's court): bike row and a bin
    rackRow(-745.5, 409.5, Math.PI / 2, 9, 0.8, { area: false, bld: 0.2, road: 0.1 });
    bins(-744.0, 403.0, Math.PI / 2, { area: false, bld: 0.3 });
    // Gregory loading dock: two roll-up doors in the north wall, concrete apron to the street, yellow bollards
    const zW = 373.5;
    const DX = [-679.5, -673.5];
    for (const x of DX) place('dockdoor', x, zW - 0.02, Math.PI);
    flat('pave', -676.5, (zW + 362.5) / 2, 15.5, zW - 362.5, 0, 0.075, '#c6c1b6');   // over the service road and its paint, not 3 mm off them
    for (const x of [-681.7, -676.5, -671.3]) { place('bollardY', x, zW - 1.0, 0); kit.collideCircle(x, zW - 1.0, 0.13, 1.1); }
    for (const x of DX) kit.collideBox(x, zW - 0.25, 3.6, 0.5, 0, 0.9);
    // the round flower bowl at the drive's west edge (Street View)
    { const x = -686.8, z = 366.6; put('stone', cy(1.0, 0.75, 0.6, x, 0, z, 12), C.concLt); put('stone', cy(0.92, 0.92, 0.04, x, 0.58, z, 12), C.soil); for (let k = 0; k < 5; k++) shrub(x + Math.cos(k * 1.26) * 0.5, 0.58, z + Math.sin(k * 1.26) * 0.5, 0.35, 0.45, [1.25, 1.0, 0.6]); kit.collideCircle(x, z, 1.0, 0.6); claim(x, z, 1.2); }
    // dumpsters and a compactor west of the dock
    { place('compactor', -697.0, 369.5, Math.PI / 2); kit.collideBox(-697.4, 369.5, 4.6, 2.4, 0, 1.8); claim(-697, 369.5, 2.6); }
    dumpster('dumpG', -690.6, 371.7, Math.PI); dumpster('dumpB', -702.6, 371.7, Math.PI);
    // a parked delivery van on the apron
    carSpots.push({ x: -676.5, y: 0, z: 367.0, ang: Math.PI / 2 + 0.03 });
  } catch (e) { console.warn('ikenberry dining', e); }
  yield;

  // =============================================================== 5. HALL ENTRIES, MONUMENTS, GREGORY AND FIRST STREET
  try {
    // entry aprons at the six-pack pilotis and the new halls' doors: concrete pad, benches each side, bins, planters
    const ENTRIES = [
      // [x, z, outward nx, nz, pad w, pad d, rack?]
      [-806.2, 607.2, 0, 1, 12, 3.0, false], [-806.2, 563.0, 0, -1, 12, 3.4, true],
      [-675.6, 545.4, 0, -1, 12, 3.4, false], [-675.6, 588.8, 0, 1, 12, 3.6, true],
      [-899.0, 509.5, 0, -1, 12, 3.4, true], [-899.0, 553.8, 0, 1, 12, 3.4, false],
      [-689.5, 460.0, 0, -1, 12, 3.2, false], [-689.5, 504.5, 0, 1, 12, 3.4, true],
      [-905.0, 606.0, 0, -1, 7, 3.4, true], [-928.3, 575.0, 1, 0, 7, 3.4, false], [-870.0, 623.3, 0, 1, 7, 3.4, true],   // Bousfield: the first two open onto the court
      [-929.3, 388.0, 1, 0, 6, 3.4, true], [-928.4, 466.0, 1, 0, 6, 3.4, true], [-899.0, 416.0, 0, -1, 6, 3.0, false],
    ];
    for (const [x, z, nx, nz, w, d, rack] of ENTRIES) {
      const ry = faceTo(nx, nz), cxp = x + nx * d / 2, czp = z + nz * d / 2;
      pad(cxp, czp, w, d, ry, '#c4beb2', 0.036);
      // benches face out, flanking the pad
      for (const s of [-1, 1]) {
        const ax = -nz, az = nx, bxp = x + nx * (d * 0.55) + ax * s * (w / 2 + 1.3), bzp = z + nz * (d * 0.55) + az * s * (w / 2 + 1.3);
        bench(bxp, bzp, ry, { area: false, bld: 0.5, road: 0.2 });
      }
      bins(x + nx * (d - 0.4) - nz * (w / 2 - 0.6), z + nz * (d - 0.4) + nx * (w / 2 - 0.6), ry, { area: false, bld: 0.3, road: 0.1 });
      planter(x + nx * (d - 0.6) + nz * (w / 2 - 0.9), z + nz * (d - 0.6) - nx * (w / 2 - 0.9), { area: false, bld: 0.3, road: 0.1 });
      if (rack) {
        // a crowded row beside the pad, along the wall, 1.5 m out
        const ax = -nz, az = nx;   // along the wall
        for (const s of [1, -1]) {
          const sx = x + nx * 1.6 + ax * s * (w / 2 + 3.6), sz = z + nz * 1.6 + az * s * (w / 2 + 3.6);
          const ang = Math.atan2(az * s, ax * s);
          if (rackRow(sx, sz, ang, 7, 0.9, { area: false, bld: 0.2, road: 0.2 })) break;
        }
      }
      yield;
    }
    // Scott's south front: the long galvanised grid rack on a gravel strip behind a concrete kerb (Commons photo)
    {
      const z = 612.6, xa = -818, xb = -795;
      flatPoly('pave', [[xa, z - 1.1], [xb, z - 1.1], [xb, z + 1.1], [xa, z + 1.1]], 0.038, C.gravel);
      put('stone', kit.extrude([[xa, z + 1.1], [xb, z + 1.1], [xb, z + 1.35], [xa, z + 1.35]], 0, 0.16), C.concLt);
      put('paint', bx(xb - xa - 0.6, 0.05, 0.05, (xa + xb) / 2, 0.85, z), C.galv); put('paint', bx(xb - xa - 0.6, 0.05, 0.05, (xa + xb) / 2, 0.15, z), C.galv);
      for (let x = xa + 0.4; x <= xb - 0.3; x += 0.38) put('paint', bx(0.03, 0.72, 0.03, x, 0.15, z), C.galv);
      for (let x = xa + 1; x < xb - 0.5; x += 0.76) if (rnd() < 0.45) bike(x, 0.038, z + (rnd() < 0.5 ? 0.7 : -0.7), Math.PI / 2 + (rnd() - 0.5) * 0.1, BIKE_COLS[Math.floor(rnd() * BIKE_COLS.length)]);
      kit.collideBox((xa + xb) / 2, z, xb - xa, 2.2, 0, 0.9); claim((xa + xb) / 2, z, 3);
      for (const x of [-822, -790]) planter(x, 610.5, { force: true });
    }
    // name monuments (University Housing style: brick, limestone cap, limestone panel)
    const MON = [
      [-842, 366.5, Math.PI, 'NUGENT HALL', 'University Housing'], [-967.2, 446, -Math.PI / 2, 'WASSAJA HALL', 'University Housing'],
      [-946, 641, Math.PI, 'BOUSFIELD HALL', 'University Housing'], [-799.2, 645.0, Math.PI, 'SCOTT HALL', 'University Housing'],
      [-668.6, 612.6, Math.PI, 'SNYDER HALL', 'University Housing'], [-892, 496.5, Math.PI, 'HOPKINS HALL', 'University Housing'],
      [-682.5, 452.5, Math.PI, 'WESTON HALL', 'University Housing'], [-800, 503.5, 0.6, 'IKENBERRY COMMONS', 'University Housing'],
    ];
    for (const [x, z, ry, l1, l2] of MON) { const sp = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.9, { tag: 'mon', road: 0.8, bld: 1.5 }), 6); if (sp) monument(sp[0], sp[1], ry, l1, l2, { force: true }); }
    yield;
    // Wassaja's corner at First and Gregory: the low rock-faced limestone block, slab benches and planting (Street View)
    {
      const ry = faceTo(-0.6, -0.8), sp = findSpot(-963.4, 371.6, (px, pz) => spotOK(px, pz, 1.9, { tag: 'lime', road: 0.3 }), 5);
      if (sp) { const [x, z] = sp;
        place('limeblock', x, z, ry);
        const r = panel('WASSAJA HALL', null, 'dark');
        if (r) { const [px, pz] = L2W(x, z, ry, 0, 0.475); face(r, 2.8, 0.38, px, 0.47, pz, ry); }
        kit.collideBox(x, z, 3.5, 1.0, -ry, 0.95); claim(x, z, 2.2);
        for (let k = 0; k < 7; k++) shrub(x + Math.cos(k) * 2.6, 0, z + 2.0 + Math.sin(k) * 1.1, 0.5 + rnd() * 0.4, 0.9, [1.05, 1.0, 0.75]);
      }
      for (const [bx0, bz0, a] of [[-944, 384.5, Math.PI / 2], [-944, 390.0, Math.PI / 2], [-939.5, 395.5, 0]]) slabBench(bx0, bz0, a, { area: false, bld: 0.5 });
    }
    yield;
    // Nugent's Gregory entrance: the long concrete seat-planter in front of the door and the loading-zone sign
    {
      const z = 371.0, xa = -806.5, xb = -790.5;
      const r2 = [[xa, z - 0.9], [xb, z - 0.9], [xb, z + 0.9], [xa, z + 0.9]];
      if (clearOfPts((xa + xb) / 2, z, 0.5)) {
        put('stone', kit.extrude(r2, 0, 0.55, [kit.offset(r2, -0.22)]), '#cbc5b8');
        flatPoly('pave', kit.offset(r2, -0.22), 0.5, C.mulch);
        for (let x = xa + 0.8; x < xb - 0.5; x += 1.1) shrub(x, 0.5, z + (rnd() - 0.5) * 0.6, 0.55, 0.8, [0.9, 1.0, 0.85]);
        kit.collideBox((xa + xb) / 2, z, xb - xa, 1.8, 0, 0.55); claim((xa + xb) / 2, z, 2.5);
        for (let x = xa + 1; x < xb; x += 3) SEATS.push([x, z - 0.95]);
      }
      pad(-812, 369.5, 7, 9.5, 0, '#c8c2b6', 0.036);
      signPost(R_.load, -823.5, 365.4, Math.PI, 0.6, 0.6, 1.9, { area: false, road: 0.0 });
      signPost(R_.load, -800.5, 365.4, Math.PI, 0.6, 0.6, 1.9, { area: false, road: 0.0 });
    }
    // Wassaja / Nugent service drive: dumpster enclosure and a parked Housing cart
    enclosure(-889.0, 404.0, Math.PI / 2, 2, { area: false, bld: 0.4, road: 0.3 });
    cart(-886.0, 397.0, 0.1, {}); cart(-584.0, 491.8, Math.PI / 2, {}); cart(-643.5, 528.0, 0, {});
    yield;
    // housing info posts at the service drives
    signPost(R_.housing, -878.3, 380.5, Math.PI, 0.9, 0.45, 1.8, { road: 0.2 });
    signPost(R_.permit, -641.2, 482.2, Math.PI, 0.5, 0.36, 1.8, { area: false, road: 0.2 });
    signPost(R_.permit, -826.0, 615.5, Math.PI, 0.5, 0.36, 1.8, { area: false, road: 0.2 });
  } catch (e) { console.warn('ikenberry entries', e); }
  yield;

  // =============================================================== 6. POST-AND-CHAIN EDGING (the Fourth St halls' walks, Lundgren / Barton)
  try {
    const PATHS = ROADS.filter(R => (R.cls === 4 || R.cls === 5) && R.x1 > -612 && R.x0 < -536 && R.z1 > 360 && R.z0 < 645);
    const postG = [], chainG = [];
    let nPost = 0;
    for (const R of PATHS) {
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 6) continue;
        const tx = (b[0] - a[0]) / Ls, tz = (b[1] - a[1]) / Ls;
        for (const sd of [1, -1]) {
          const nx = -tz * sd, nz = tx * sd, off = R.hw + 0.35;
          let prev = null;
          for (let s = 1.5; s <= Ls - 1.5; s += 2.4) {
            const x = a[0] + tx * s + nx * off, z = a[1] + tz * s + nz * off;
            const ok = !inArea(x, z, 'parking') && !inArea(x, z, 'plaza') && !nearBuilding(x, z, 1.2) && clearOfRoads(x, z, 0.25, new Set([R])) && clearOfPts(x, z, 0.3) && inBox(x, z, 1) && nPost < 260;
            if (!ok) { prev = null; continue; }
            postG.push(bx(0.08, 0.86, 0.08, x, 0, z), bx(0.11, 0.04, 0.11, x, 0.86, z)); nPost++;
            if (prev) { const mx = (prev[0] + x) / 2, mz = (prev[1] + z) / 2; chainG.push(beamG([prev[0], 0.72, prev[1]], [mx, 0.56, mz], 0.025, 0.025), beamG([mx, 0.56, mz], [x, 0.72, z], 0.025, 0.025)); }
            prev = [x, z];
            kit.collideCircle(x, z, 0.07, 0.9);
          }
        }
      }
      yield;
    }
    for (const g of postG) put('paint', g, '#1e1f21');
    for (const g of chainG) put('paint', g, '#2a2b2d');
    yield;
    stats.posts = nPost;
  } catch (e) { console.warn('ikenberry chain', e); }
  yield;

  // =============================================================== 7. WAYFINDING
  try {
    const WF = [[-806, 497, 0.6, 'Ikenberry Commons'], [-712, 366.2, Math.PI, 'Gregory Drive'], [-965.6, 500, -Math.PI / 2, 'First Street'],
      [-640, 645.5, Math.PI, 'Peabody Drive'], [-612.5, 452, -Math.PI / 2, 'Euclid Street'], [-915, 372.5, Math.PI, 'Gregory Drive']];
    for (const [x, z, ry, t] of WF) { const sp = findSpot(x, z, (px, pz) => spotOK(px, pz, 0.6, { tag: 'wf', road: 0.5 }), 5); if (sp) wayfind(sp[0], sp[1], ry, t, { force: true }); }
  } catch (e) { console.warn('ikenberry wayfinding', e); }
  yield;

  // =============================================================== 8. BUILDINGS (parts file)
  try { const parts = yield* buildParts(kit, { claim, clearOfPts }); if (parts) object.add(parts); } catch (e) { console.warn('ikenberry parts', e); }
  yield;

  // ---------------------------------------------------------------- materials and meshes
  const fin = (gs) => gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; });
  {
    const hk = yield* H.finishSteps();
    hk.children.forEach((m, i) => { m.name = 'ik-hall-' + i; });
    while (hk.children.length) object.add(hk.children[0]);
  }
  if (G.pave.length) {
    const m = kit.material({ color: '#fefefd', kind: 2, rough: 0.94, vertexColors: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const mesh = yield* kit.mergeSteps(fin(G.pave), m, { shadow: false }); mesh.name = 'ik-pave'; object.add(mesh);
  }
  yield;
  if (G.paint.length) {
    const m = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.12, vertexColors: true, side: THREE.DoubleSide }));
    const mesh = yield* kit.mergeSteps(fin(G.paint), m); mesh.name = 'ik-paint'; object.add(mesh);
  }
  yield;
  let signMat = null;
  if (G.sign.length) {
    signMat = fogify(new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const mesh = yield* kit.mergeSteps(fin(G.sign.map(g => g.index ? g.toNonIndexed() : g)), signMat, { shadow: false }); mesh.name = 'ik-signs'; object.add(mesh);
  }
  { const pc = parkedCars(kit, carSpots, { seed: 71 }); if (pc) { object.add(pc.mesh); stats.cars = pc.n; } }
  if (world.props && Array.isArray(world.props.bench)) for (const [x, z] of SEATS) world.props.bench.push([Math.round(x * 10), Math.round(z * 10)]);
  let tris = 0, draws = 0; object.traverse(o => { if (o.isMesh) { draws++; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; tris += o.isInstancedMesh ? n * o.count : n; } });
  stats.tris = Math.round(tris); stats.draws = draws; stats.vegLeft = vegLeft;
  object.userData.stats = stats;
  const update = signNight(signMat);
  return { object, update };
}

// (module level, so the closure holds only the material, not the build-time scope)
function signNight(m) { return () => { if (m) m.emissiveIntensity = 0.02 + 0.55 * (U.uNight ? U.uNight.value : 0); }; }
