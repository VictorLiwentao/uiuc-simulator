// South campus streets and grounds (round 10): the everyday ground level south of the Main Quad, from Gregory Drive
// and the South Quad down to Florida Avenue, Sixth Street's side of the South Quad east to the Lincoln Avenue
// residence halls; plus six buildings that were still procedural boxes.
// References (nothing ships): Street View May 2018 (the South Quad looking south to the bell tower from Gregory
// Drive: an open middle lawn between dense tree belts in front of Mumford and Kinley), Street View Jul 2019 (Mt. Hope
// Mausoleum and the funeral home on Pennsylvania Avenue), Street View May 2026 (the Martin Softball Training Center
// and the softball clubhouse from Kirby / Florida), Facilities & Services' baseball / softball training centre page,
// satellite imagery for lots, islands and tree belts. The walks are the map's (ground.js), lamps are lamps.js, bus
// stop flags and the shelters the map marks are streetlife.js, bike racks are bike-racks.js, the art is south-art.js
// and quad-details.js. Checked against all of those, this module adds:
//  - the South Quad: tree belts of elms, oaks and maples in the strips in front of Mumford and Kinley, keeping the
//    middle lawn open toward the bell tower; park benches along the two long walks and round the bell tower plaza,
//    drum bins; picnic tables on the lawn west of the Funk ACES Library;
//  - surface lots laid out from the map (the drive aisles are the service roads that run through them): striped
//    stalls with wheel stops, curbed islands with a tree or a shoebox light pole, accessible stalls, a pay-by-plate
//    station and a navy University parking sign at the entrance, and stylised parked cars (car-kit, one draw);
//  - MTD shelters (glass, navy fascia, route panel) at the stops the map leaves bare: Gregory at Mumford Hall, Goodwin
//    and Gregory, Goodwin and Nevada, the Plant Sciences Laboratory, Pennsylvania at PAR / Maryland / Dorner, Florida
//    and Lincoln;
//  - campus wayfinding posts (navy, orange header, arrows pointing at the real buildings) at the South Quad, on
//    Gregory Drive, Lincoln Avenue and Pennsylvania Avenue; brick and limestone monument signs for the residence
//    halls and McKinley Health Center; benches beside the walks round the halls;
//  - buildings, fitted to their outlines: Mt. Hope Mausoleum with the Mittendorf-Calvert Funeral Home (buff rock-faced
//    limestone, the stepped entrance pavilion lettered MT. HOPE MAUSOLEUM, the grey two-storey funeral home block and
//    its maroon canopy, the court entrance); the Rex and Alice A. Martin Softball Training Center (dark grey metal
//    box under a low gable, a clerestory in the north gable, a red brick front wing with limestone bands, silver
//    lettering, the glass entrance on the west); the softball clubhouse (red brick, ILLINOIS in orange); the
//    softball grandstand / press building on its curved outline (brick base, press-box glass, flat roof); Wood
//    Engineering Laboratory and Art Annex Studio 2 (no photos found: inferred from their age and neighbours, red brick
//    under a slate hip and a metal gable, the Art Annex's studio windows and east door).
// Meshes: hall-kit's brick / trim / glass / metal / roof, one ashlar mesh, ground decals, painted furniture, shelter
// glass, one sign atlas (lit after dark) and the parked cars: 11 draw calls.
import { fogify, U } from '../env.js';
import { parkedCars } from './car-kit.js';
import { makeHall } from './hall-kit.js';

const IDS = { funeral: 'w339174372', softball: 'w1127856718', wood: 'w137480086', stand: 'w856838418', annex: 'w137480082', club: 'w856838421' };
export const meta = { name: 'South campus streets and grounds', osm: Object.values(IDS), detail: true };

export function* build(kit) {
  const { THREE, world } = kit;
  const TAU = Math.PI * 2;
  const object = new THREE.Group(); object.name = 'streets-south-campus';
  const log = []; object.userData.rejects = log;
  const stats = { benches: 0, bins: 0, tables: 0, stalls: 0, islands: 0, trees: 0, shrubs: 0, shelters: 0, signs: 0, cars: 0 };
  let seed = 4127;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------- area and data lookups
  const AX0 = -150, AX1 = 730, AZ0 = 150, AZ1 = 1150;
  const ROADS = [];
  world.roads.forEach((r, i) => {
    const f = r[2]; let hit = false;
    for (let k = 0; k < f.length; k += 2) if (f[k] / 10 > AX0 - 30 && f[k] / 10 < AX1 + 30 && f[k + 1] / 10 > AZ0 - 30 && f[k + 1] / 10 < AZ1 + 30) { hit = true; break; }
    if (!hit) return;
    const P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    ROADS.push({ i, cls: r[0], hw: r[1] / 20, nm: r[3], P, x0, x1, z0, z1 });
  });
  yield;
  const segD = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const roadD = (x, z, R) => { let d = 1e9; for (let k = 0; k + 1 < R.P.length; k++) d = Math.min(d, segD(x, z, R.P[k], R.P[k + 1])); return d - R.hw; };
  const near = (R, x, z, m) => x > R.x0 - R.hw - m && x < R.x1 + R.hw + m && z > R.z0 - R.hw - m && z < R.z1 + R.hw + m;
  const clearOfRoads = (x, z, m, skip, maxCls = 99) => { for (const R of ROADS) { if (R.cls > maxCls || (skip && skip.has(R)) || !near(R, x, z, m + 1)) continue; if (roadD(x, z, R) < m) return false; } return true; };
  const pathD = (x, z, filt) => { let d = 1e9; for (const R of ROADS) { if (filt && !filt(R)) continue; if (!near(R, x, z, 30)) continue; d = Math.min(d, roadD(x, z, R)); } return d; };
  const pip = (x, z, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const ringD = (x, z, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) d = Math.min(d, segD(x, z, ring[i], ring[(i + 1) % ring.length])); return d; };
  const BLD = [];
  for (const b of world.b) {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { x0 = Math.min(x0, f[k] / 10); x1 = Math.max(x1, f[k] / 10); z0 = Math.min(z0, f[k + 1] / 10); z1 = Math.max(z1, f[k + 1] / 10); }
    if (x1 < AX0 - 20 || x0 > AX1 + 20 || z1 < AZ0 - 20 || z0 > AZ1 + 20) continue;
    const ring = []; for (let k = 0; k < f.length; k += 2) ring.push([f[k] / 10, f[k + 1] / 10]);
    BLD.push({ ring, x0, x1, z0, z1 });
  }
  const nearBuilding = (x, z, m) => { for (const B of BLD) { if (x < B.x0 - m || x > B.x1 + m || z < B.z0 - m || z > B.z1 + m) continue; if (pip(x, z, B.ring) || ringD(x, z, B.ring) < m) return true; } return false; };
  const AREAS = [];
  for (const a of world.areas) {
    if (a[0] !== 'parking' && a[0] !== 'plaza' && a[0] !== 'pitch' && a[0] !== 'court' && a[0] !== 'playground') continue;
    const f = a[1], r = []; let inb = false;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; r.push([x, z]); if (x > AX0 && x < AX1 && z > AZ0 && z < AZ1) inb = true; }
    if (inb) AREAS.push({ cls: a[0], r });
  }
  yield;
  const inArea = (x, z, cls) => AREAS.some(a => (!cls || a.cls === cls) && pip(x, z, a.r));
  const findArea = (cls, x, z) => {
    const a = AREAS.find(q => q.cls === cls && pip(x, z, q.r)); if (a) return a.r;
    // the centroid of a concave lot can fall outside it: take the lot whose edge passes nearest
    let best = null, bd = 12; for (const q of AREAS) { if (q.cls !== cls) continue; const d = ringD(x, z, q.r); if (d < bd) { bd = d; best = q.r; } }
    return best;
  };

  // point obstacles on a hash grid: map trees, landmark trees so far, map props, street furniture, lamp spots
  const CELL = 8, GRID = new Map();
  const gk = (i, j) => i * 100003 + j;
  const addPt = (x, z, r) => {
    if (x < AX0 - 10 || x > AX1 + 10 || z < AZ0 - 10 || z > AZ1 + 10) return;
    const k = gk(Math.floor(x / CELL), Math.floor(z / CELL)); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push([x, z, r]);
  };
  const clearOfPts = (x, z, r) => {
    const i0 = Math.floor((x - r - 5) / CELL), i1 = Math.floor((x + r + 5) / CELL), j0 = Math.floor((z - r - 5) / CELL), j1 = Math.floor((z + r + 5) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = GRID.get(gk(i, j)); if (a) for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; }
    return true;
  };
  const claim = addPt;
  const TREES = [];
  { const T = world.trees; for (let i = 0; i + 3 < T.length; i += 4) { const x = T[i] / 10, z = T[i + 1] / 10; addPt(x, z, 1.6); if (x > AX0 && x < AX1 && z > AZ0 && z < AZ1) TREES.push([x, z]); } }
  yield;
  for (const t of world._lmTrees || []) { addPt(t.x, t.z, t.kind === 'shrub' ? 0.6 : 1.4); if (t.kind !== 'shrub') TREES.push([t.x, t.z]); }
  yield;
  for (const k of Object.keys(world.props || {})) for (const p of world.props[k]) addPt(p[0] / 10, p[1] / 10, k === 'bench' ? 2.5 : k === 'bike' ? 3.5 : 1.2);
  yield;
  const S = world.street || {};
  const flatPts = (arr, n, r) => { if (arr) for (let i = 0; i + 1 < arr.length; i += n) addPt(arr[i] / 10, arr[i + 1] / 10, r); };
  flatPts(S.stops, 4, 0.8); flatPts(S.hydrants, 3, 0.9); flatPts(S.cans, 3, 0.9); flatPts(S.blades, 6, 0.8); flatPts(S.bus, 5, 4.2); flatPts(S.boxes, 3, 0.8); flatPts(S.meters, 3, 0.6);
  yield;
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
    for (const p of (world.props && world.props.lamp) || []) addPt(p[0] / 10, p[1] / 10, 1.2);
  }
  yield;
  // doors (the game's shop and hero doors are picked later; keep the known ones and a margin clear)
  const DOORS = [[-90.7, 290.9], [-90.7, 284.2], [-90.7, 297.6], [-135.1, 336.9], [448.8, 332.9], [-30.8, 300.6], [150.7, 240.9], [360.9, 879.5], [361.1, 903.9],
    [77.5, 1093.6], [176.2, 519.5], [217.7, 584], [156.6, 629.2], [53.7, 784.5], [619.9, 516], [565.6, 378.3]];
  for (const [x, z] of DOORS) addPt(x, z, 4.5);

  function spotOK(x, z, r, { road = 0.35, bld = 1.2, pts = true, skip = null, tag = '', area = true } = {}) {
    if (nearBuilding(x, z, bld + r)) { log.push(tag + ' bld ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (road !== null && !clearOfRoads(x, z, road + r, skip)) { log.push(tag + ' road ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (pts && !clearOfPts(x, z, r)) { log.push(tag + ' pts ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (area && inArea(x, z)) { log.push(tag + ' area ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    return true;
  }
  const findSpot = (x, z, ok, reach = 6) => {
    if (ok(x, z)) return [x, z];
    for (let r = 0.75; r <= reach; r += 0.75) { const n = Math.max(6, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k / n * TAU + r; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; } }
    return null;
  };
  // the shared vegetation budget (landmark trees are capped across all modules)
  let vegLeft = 390;
  const tree = (x, z, h, kind, r = 1.6, y = 0) => { if (vegLeft <= 0 || !clearOfPts(x, z, r)) return false; kit.tree(x, y, z, h, kind); claim(x, z, r); TREES.push([x, z]); vegLeft--; stats.trees++; return true; };
  const shrub = (x, y, z, h, w, tint) => { if (vegLeft <= 0) return; kit.shrub(x, y, z, h, w, tint); vegLeft--; stats.shrubs++; };

  // ---------------------------------------------------------------- buckets and geometry helpers
  const H = makeHall(kit);
  const ST = { g: [], t: {}, col: '#cdbf9f' };   // rock-faced ashlar (the mausoleum)
  const G = { pave: [], paint: [], glass: [], sign: [] };
  const M4 = new THREE.Matrix4();
  const put = (bucket, g, col) => {
    if (col) kit.tint(g, col);
    if (bucket === 'stone') H.TR.g.push(g); else if (bucket === 'brick') H.BR.g.push(g); else G[bucket].push(g);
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

  // ---------------------------------------------------------------- colours
  const C = {
    conc: '#bdb7aa', concDk: '#a39d91', concLt: '#cdc8bc', paint: '#eeeeea', blue: '#2b5cab', curb: '#c2bcb0',
    mulch: '#4a3a2c', soil: '#3f3328', steel: '#2d3134', steelLt: '#5d6468', wood: '#8a5d3a', woodDk: '#6e4a2f',
    navy: '#13294b', orange: '#e84a27', galv: '#9aa0a3', bin: '#2f3a33', recy: '#2a5ca8', glass: '#9fb4bd',
    brick: '#8a4b3d', stoneCap: '#d3c9b4',
  };

  // ---------------------------------------------------------------- the sign atlas (one 2048 canvas)
  const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const cx2 = cv.getContext('2d');
  const R_ = { lot: [0, 0, 512, 320], bus: [512, 0, 768, 256], ada: [768, 0, 896, 128], adaG: [768, 128, 896, 256], pay: [896, 0, 1024, 128], pay2: [896, 128, 1024, 256],
    route: [1024, 0, 1280, 480], glow: [1280, 0, 1344, 64], map: [1344, 0, 2048, 512], ad: [0, 320, 256, 512], ad2: [256, 320, 512, 512] };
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
    txt('Permit or pay by plate', (x + X) / 2, y + 196, 36, '#ffffff', '600');
    txt('Enforced Mon-Fri  7 am - 6 pm', (x + X) / 2, y + 248, 30, '#c9d3e6', '500');
    txt('Visitors: pay station inside', (x + X) / 2, y + 286, 24, '#c9d3e6', '500');
    [x, y, X, Y] = R_.bus;
    cx2.fillStyle = '#ffffff'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x + 8, y + 8, X - x - 16, Y - y - 16);
    cx2.fillStyle = '#ffffff'; cx2.fillRect(x + 72, y + 34, 112, 70); cx2.fillStyle = C.navy; cx2.fillRect(x + 82, y + 44, 40, 26); cx2.fillRect(x + 134, y + 44, 40, 26);
    cx2.fillStyle = '#ffffff'; cx2.beginPath(); cx2.arc(x + 96, y + 108, 10, 0, TAU); cx2.arc(x + 160, y + 108, 10, 0, TAU); cx2.fill();
    txt('BUS', (x + X) / 2, y + 160, 54, '#ffffff'); txt('STOP', (x + X) / 2, y + 212, 54, '#ffffff');
    wheelchair(...R_.ada.slice(0, 2), 128, '#ffffff', C.blue);
    wheelchair(...R_.adaG.slice(0, 2), 128, '#ffffff', C.blue);
    [x, y] = R_.pay; cx2.fillStyle = C.navy; cx2.fillRect(x, y, 128, 128); txt('PAY', x + 64, y + 40, 40, '#ffffff'); txt('HERE', x + 64, y + 86, 40, '#ffffff');
    [x, y] = R_.pay2; cx2.fillStyle = '#10171c'; cx2.fillRect(x, y, 128, 128);
    cx2.fillStyle = '#5fb0e8'; cx2.fillRect(x + 10, y + 10, 108, 70); txt('Enter plate', x + 64, y + 34, 18, '#0b2238'); txt('ABC 123', x + 64, y + 60, 22, '#0b2238', '600');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { cx2.fillStyle = '#9aa3a8'; cx2.fillRect(x + 20 + i * 32, y + 88 + j * 18, 24, 12); }
    // shelter route panel
    [x, y, X, Y] = R_.route;
    cx2.fillStyle = '#f4f2ec'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, 70); txt('Bus routes', (x + X) / 2, y + 36, 38, '#ffffff');
    const routes = [['22', 'Illini', '#5a2d82'], ['12', 'Teal', '#0f8e8e'], ['13', 'Silver', '#8e979c'], ['9', 'Brown', '#7b4a2c'], ['5', 'Green', '#2f8f3c'], ['220', 'Illini', '#5a2d82']];
    routes.forEach(([n, nm, c], k) => { const yy = y + 110 + k * 54; cx2.fillStyle = c; cx2.fillRect(x + 24, yy - 21, 86, 42); txt(n, x + 67, yy, 30, '#ffffff'); txt(nm, x + 130, yy, 28, '#1b2430', '600', 'left'); });
    txt('Every 10 min on weekdays', (x + X) / 2, Y - 46, 22, '#3b4652', '500');
    // shelter end posters (abstract campus events, no brands)
    for (const [r, bg, ink, l1, l2, l3] of [[R_.ad, '#13294b', '#ffffff', 'KRANNERT', 'CENTER', 'Fall season'], [R_.ad2, '#e84a27', '#ffffff', 'ILLINI', 'SOFTBALL', 'Home opener']]) {
      [x, y, X, Y] = r; cx2.fillStyle = bg; cx2.fillRect(x, y, X - x, Y - y);
      cx2.fillStyle = 'rgba(255,255,255,0.15)'; cx2.beginPath(); cx2.arc(x + 180, y + 60, 70, 0, TAU); cx2.fill();
      txt(l1, (x + X) / 2, y + 70, 36, ink, '900'); txt(l2, (x + X) / 2, y + 110, 36, ink, '900'); txt(l3, (x + X) / 2, y + 160, 20, ink, '600');
    }
    // the glow patch (lot lenses, shelter strip lights)
    [x, y, X, Y] = R_.glow; cx2.fillStyle = '#fff4dc'; cx2.fillRect(x, y, X - x, Y - y);
  }
  yield;
  const atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 8;
  // a sign face: plane w x h facing local +z, showing atlas rect r
  function face(r, w, h, x, y, z, ry, ground = false) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / AT, 1 - (r[1] + (1 - uv.getY(i)) * (r[3] - r[1])) / AT);
    if (ground) g.rotateX(-Math.PI / 2);
    xf(g, x, y, z, ry); G.sign.push(g); return g;
  }
  // a glowing box face set (uses the atlas glow patch): a thin slab of lit lens, any orientation
  function glowBox(w, h, d, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, r = R_.glow;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + 8 + uv.getX(i) * (r[2] - r[0] - 16)) / AT, 1 - (r[1] + 8 + (1 - uv.getY(i)) * (r[3] - r[1] - 16)) / AT);
    G.sign.push(xf(g.translate(0, h / 2, 0), x, y, z, ry));
  }

  // wayfinding faces (256 x 512 cells, two rows of eight from y = 512) and monument panels (512 x 128, from y = 1536)
  const NAVY = C.navy, ORANGE = C.orange;
  const DEST = [
    ['Main Library', -91, 291], ['McFarland Memorial Bell Tower', 1, 500], ['Mumford Hall', 91, 411], ['Funk ACES Library', 176, 499], ['Turner Hall', 262, 488],
    ['Bevier Hall', 240, 277], ['Freer Hall', 374, 257], ['Campus Recreation Center East', 449, 333], ['Lincoln Avenue Residence Hall', 618, 311], ['Allen Hall', 520, 356],
    ['McKinley Health Center', 625, 511], ['Pennsylvania Avenue Residence Halls', 600, 830], ['Florida Avenue Residence Halls', 551, 951], ['Stock Pavilion', -1, 697],
    ['Temple Hoyne Buell Hall', -75, 579], ['David Kinley Hall', -99, 413], ['Institute for Genomic Biology', 200, 289], ['Plant Sciences Laboratory', 377, 579],
    ['Morrow Plots', 91, 300], ['Agricultural Engineering Sciences', 72, 625], ['Softball Training Center', 95, 1093],
  ];
  const arrow = (x, y, s, ang, colr) => {
    cx2.save(); cx2.translate(x, y); cx2.rotate(ang); cx2.fillStyle = colr;
    cx2.beginPath(); cx2.moveTo(0, -s); cx2.lineTo(s * 0.78, -s * 0.12); cx2.lineTo(s * 0.28, -s * 0.12); cx2.lineTo(s * 0.28, s);
    cx2.lineTo(-s * 0.28, s); cx2.lineTo(-s * 0.28, -s * 0.12); cx2.lineTo(-s * 0.78, -s * 0.12); cx2.closePath(); cx2.fill(); cx2.restore();
  };
  let faceN = 0;
  const signFace = (title, x, z, nx, nz) => {
    if (faceN >= 16) return null;
    const fx = -nx, fz = -nz, rx = -fz, rz = fx;   // the viewer looks along -n; their right is (-fz, fx)
    const list = DEST.map(([n, dx, dz]) => { const vx = dx - x, vz = dz - z, d = Math.hypot(vx, vz); return { n, d, a: Math.atan2(vx * rx + vz * rz, vx * fx + vz * fz) }; }).filter(e => e.d > 35 && e.d < 520);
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
    return b;
  };
  let panelN = 0;
  const panel = (l1, l2) => {
    if (panelN >= 16) return null;
    const b = { x: (panelN % 4) * 512, y: 1536 + Math.floor(panelN / 4) * 128, w: 512, h: 128 }; panelN++;
    cx2.fillStyle = '#e9e3d4'; cx2.fillRect(b.x, b.y, b.w, b.h);
    cx2.strokeStyle = '#b3a98f'; cx2.lineWidth = 4; cx2.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
    if (l2) { txt(l1, b.x + b.w / 2, b.y + 50, 40, '#1d2b45', '700', 'center', b.w - 30); txt(l2, b.x + b.w / 2, b.y + 94, 26, '#5a4a3a', '600', 'center', b.w - 30); }
    else txt(l1, b.x + b.w / 2, b.y + b.h / 2 + 2, 44, '#1d2b45', '700', 'center', b.w - 30);
    return [b.x, b.y, b.x + b.w, b.y + b.h];
  };
  const rectOf = (b) => [b.x, b.y, b.x + b.w, b.y + b.h];

  // ---------------------------------------------------------------- prefabs (local: front = +z, origin at the foot)
  const PRE = {};
  const pre = (name, fn) => { const L = []; fn((bucket, g, col) => { if (col) kit.tint(g, col); L.push([bucket, g]); }); PRE[name] = L; };
  function place(name, x, z, ry, y = 0) { M4.makeRotationY(ry).setPosition(x, y, z); for (const [b, g] of PRE[name]) put(b, g.clone().applyMatrix4(M4)); }
  // campus park bench: cast iron ends, wood slats, backrest (1.85 m)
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
  // concrete drum bin with a blue recycling bin beside it
  pre('bins', (A) => {
    A('stone', cy(0.33, 0.31, 0.84, -0.36, 0, 0, 10), '#b7b0a3'); A('stone', cy(0.34, 0.34, 0.05, -0.36, 0.82, 0, 10), '#a39d91'); A('stone', cy(0.27, 0.27, 0.02, -0.36, 0.86, 0, 10), '#2c2c2b');
    A('paint', bx(0.5, 0.9, 0.46, 0.3, 0, 0), '#1f56a8'); A('paint', bx(0.54, 0.06, 0.5, 0.3, 0.9, 0), '#e9e9e4'); A('paint', bx(0.34, 0.24, 0.01, 0.3, 0.5, 0.235), '#f2f2ee');
  });
  // picnic table: wood top and seats on galvanised A-frames
  pre('picnic', (A) => {
    for (let k = 0; k < 5; k++) A('paint', bx(1.9, 0.045, 0.14, 0, 0.74, -0.32 + k * 0.16), C.wood);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) A('paint', bx(1.9, 0.04, 0.14, 0, 0.44, s * (0.62 + k * 0.15)), C.woodDk);
    for (const sx of [-0.7, 0.7]) {
      for (const s of [-1, 1]) A('paint', beamG([sx, 0.02, s * 0.78], [sx, 0.74, s * 0.12], 0.05, 0.05), C.galv);
      A('paint', bx(0.05, 0.05, 1.7, sx, 0.4, 0), C.galv);
    }
  });
  pre('planter', (A) => { A('stone', cy(0.78, 0.7, 0.55, 0, 0, 0, 12), C.concLt); A('stone', cy(0.7, 0.7, 0.03, 0, 0.53, 0, 12), C.soil); });
  pre('pay', (A) => {
    A('stone', bx(0.62, 0.12, 0.5, 0, 0, 0), C.conc);
    A('paint', bx(0.36, 1.1, 0.3, 0, 0.12, 0), '#2a3238'); A('paint', bx(0.46, 0.5, 0.36, 0, 1.2, 0), '#2a3238');
    A('paint', bx(0.5, 0.03, 0.42, 0, 1.7, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.3).setPosition(0, 0.52, 0.05)), '#1c2a4a');
  });
  // shoebox light pole (9 m)
  pre('pole', (A) => {
    A('stone', cy(0.28, 0.3, 0.55, 0, 0, 0, 8), C.concLt);
    A('paint', cy(0.07, 0.11, 8.6, 0, 0.55, 0, 7), C.steelLt);
    for (const s of [-1, 1]) { A('paint', bx(0.08, 0.08, 1.1, 0, 8.9, s * 0.6), C.steelLt); A('paint', bx(0.5, 0.16, 0.7, 0, 8.84, s * 1.35), '#3b4045'); }
  });
  // MTD shelter: 3.9 m wide, 1.6 deep, open to +z
  pre('shelter', (A) => {
    const FR = '#2c3338';
    for (const [x, z] of [[-1.85, -0.7], [1.85, -0.7], [-1.85, 0.62], [1.85, 0.62]]) A('paint', bx(0.08, 2.42, 0.08, x, 0, z), FR);
    A('paint', bx(4.05, 0.1, 1.85, 0, 2.42, -0.04), FR);
    A('paint', bx(4.1, 0.2, 0.06, 0, 2.36, 0.88), C.navy);
    A('glass', bx(3.6, 1.9, 0.02, 0, 0.3, -0.7)); A('glass', bx(0.02, 1.9, 1.1, -1.85, 0.3, -0.12));
    A('paint', bx(3.7, 0.06, 0.06, 0, 0.3, -0.7), FR); A('paint', bx(3.7, 0.06, 0.06, 0, 2.2, -0.7), FR);
    A('paint', bx(0.1, 1.9, 1.16, 1.85, 0.3, -0.12), FR);
    A('paint', bx(2.2, 0.05, 0.36, -0.3, 0.46, -0.45), C.galv); A('paint', bx(0.05, 0.46, 0.3, -1.3, 0, -0.45), FR); A('paint', bx(0.05, 0.46, 0.3, 0.7, 0, -0.45), FR);
  });
  pre('lotsign', (A) => { for (const sx of [-0.62, 0.62]) A('paint', bx(0.07, 2.1, 0.07, sx, 0, -0.04), C.galv); A('paint', bx(1.56, 1.0, 0.04, 0, 1.02, -0.06), '#20262b'); });
  // wayfinding post: two dark posts carrying a navy panel 0.74 x 1.26
  pre('wayfind', (A) => {
    for (const s of [-1, 1]) { A('paint', bx(0.07, 2.35, 0.07, s * 0.33, 0, 0), '#2a2d31'); A('paint', bx(0.11, 0.06, 0.11, s * 0.33, 2.35, 0), '#2a2d31'); }
    A('paint', bx(0.74, 1.26, 0.05, 0, 0.98, 0), NAVY); A('paint', bx(0.78, 0.04, 0.07, 0, 2.24, 0), '#2a2d31');
    A('stone', bx(0.95, 0.05, 0.3, 0, 0, 0), '#a29c90');
  });
  // monument sign: brick base and piers, limestone cap, a light stone panel (the lettering is an atlas face)
  pre('monument', (A) => {
    A('stone', bx(3.4, 0.2, 0.9, 0, 0, 0), C.concDk);
    A('brick', bx(3.1, 1.15, 0.6, 0, 0.2, 0), C.brick);
    for (const s of [-1, 1]) { A('brick', bx(0.55, 1.5, 0.72, s * 1.55, 0.2, 0), C.brick); A('stone', bx(0.68, 0.12, 0.84, s * 1.55, 1.7, 0), C.stoneCap); }
    A('stone', bx(2.6, 0.1, 0.7, 0, 1.35, 0), C.stoneCap);
    A('stone', bx(2.5, 0.72, 0.05, 0, 0.5, 0.31), '#ddd5c2');
  });
  yield;

  // ---------------------------------------------------------------- placement wrappers (validate, draw, collide)
  const carSpots = [];
  const SEATS = [];
  function bench(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.05, { ...opt, tag: 'bench' })) return false;
    place('bench', x, z, ry);
    kit.collideBox(x - Math.sin(ry) * 0.3, z - Math.cos(ry) * 0.3, 1.85, 0.16, -ry, 0.95);
    SEATS.push([x - Math.sin(ry) * 0.04, z - Math.cos(ry) * 0.04]);
    claim(x, z, 1.1); stats.benches++; return true;
  }
  function bins(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.65, { ...opt, tag: 'bins' })) return false;
    place('bins', x, z, ry); kit.collideBox(x - Math.cos(ry) * 0.03, z + Math.sin(ry) * 0.03, 1.3, 0.66, -ry, 0.95); claim(x, z, 0.75); stats.bins++; return true;
  }
  function picnic(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.3, { ...opt, tag: 'picnic' })) return false;
    place('picnic', x, z, ry); kit.collideBox(x, z, 1.95, 1.7, -ry, 0.78); claim(x, z, 1.5); stats.tables++; return true;
  }
  function planter(x, z, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.8, { ...opt, tag: 'planter' })) return false;
    place('planter', x, z, 0); shrub(x, 0.53, z, 0.8, 1.15); kit.collideCircle(x, z, 0.8, 0.55); claim(x, z, 0.85); return true;
  }
  const pad = (x, z, w, d, ry, col = C.conc, y = 0.03) => flat('pave', x, z, w, d, -ry, y, col);
  const faceTo = (dx, dz) => Math.atan2(dx, dz);

  // ---------------------------------------------------------------- 1. surface lots
  const LOTS = [
    { at: [206, 658], tree: 'locust' }, { at: [282, 695], tree: 'maple' }, { at: [-61, 705], tree: 'orn' }, { at: [-89, 719], tree: 'orn' },
    { at: [108, 698], tree: 'locust' }, { at: [395, 697], tree: 'maple' }, { at: [417, 617], tree: 'orn' }, { at: [403, 809], tree: 'locust' },
    { at: [473, 840], tree: 'maple' }, { at: [387, 848], tree: 'orn' }, { at: [341, 917], tree: 'locust' }, { at: [57, 1090], tree: 'orn' },
    { at: [481, 383], tree: 'locust' }, { at: [352, 404], tree: 'orn' }, { at: [619, 218], tree: 'maple' }, { at: [576, 486], tree: 'locust' },
    { at: [172, 550], tree: 'orn' }, { at: [238, 338], tree: 'orn' }, { at: [328, 278], tree: 'locust' }, { at: [455, 1095], tree: 'maple' }, { at: [340, 504], tree: 'locust' },
    { at: [-297, 614], tree: 'orn' }, { at: [-140, 566], tree: 'orn' }, { at: [-404, 336], tree: 'orn' }, { at: [-301, 328], tree: 'orn' },
  ];
  const STALL_W = 2.7, STALL_D = 5.4;
  const stallSpots = [];
  let lotVeg = 95;   // island trees (the rest of the shared tree budget goes to the South Quad and the halls)
  const lotSignAt = [];
  for (const L of LOTS) {
    yield;
    const ring = findArea('parking', L.at[0], L.at[1]);
    if (!ring) { log.push('lot missing ' + L.at); continue; }
    const inLot = (x, z, m) => pip(x, z, ring) && ringD(x, z, ring) >= m;
    const aisles = [];
    let nR = 0;
    for (const R of ROADS) {
      if (R.cls !== 2) continue;
      if (++nR % 32 === 0) yield;
      let any = false;
      for (let k = 0; k + 1 < R.P.length && !any; k++) for (let t = 0; t <= 1; t += 0.1) { const x = R.P[k][0] + (R.P[k + 1][0] - R.P[k][0]) * t, z = R.P[k][1] + (R.P[k + 1][1] - R.P[k][1]) * t; if (pip(x, z, ring) || ringD(x, z, ring) < R.hw + 1.5) { any = true; break; } }
      if (!any) continue;
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k].slice(), b = R.P[k + 1].slice(); const Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 2) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        if (k === 0 && pip(a[0], a[1], ring)) { let n = 0; while (pip(a[0] - dx, a[1] - dz, ring) && n++ < 400) { a[0] -= dx; a[1] -= dz; } }
        if (k === R.P.length - 2 && pip(b[0], b[1], ring)) { let n = 0; while (pip(b[0] + dx, b[1] + dz, ring) && n++ < 400) { b[0] += dx; b[1] += dz; } }
        aisles.push({ a, b, dx, dz, hw: R.hw, L: Math.hypot(b[0] - a[0], b[1] - a[1]), R });
      }
    }
    aisles.sort((p, q) => q.L - p.L);
    const occ = new Set(), key = (x, z) => Math.round(x * 4) * 1000003 + Math.round(z * 4), ok_ = (x, z) => !occ.has(key(x, z)), mark = (x, z) => occ.add(key(x, z));
    const aisleClear = (x, z, self) => { for (const A of aisles) { const d = segD(x, z, A.a, A.b) - A.hw; if (A === self ? d < -0.05 : d < 0.25) return false; } return true; };
    // other roads and paths crossing the lot (not its own aisles) and buildings standing in it stay clear
    const aisleRoads = new Set(aisles.map(A => A.R));
    const rows = [];
    for (const A of aisles) for (const side of [1, -1]) {
      const nx = -A.dz * side, nz = A.dx * side;
      let row = null;
      for (let s = 0.6 + STALL_W / 2; s <= A.L - STALL_W / 2 - 0.3; s += STALL_W) {
        const px = A.a[0] + A.dx * s, pz = A.a[1] + A.dz * s;
        const o0 = A.hw + 0.05, o1 = o0 + STALL_D;
        const samp = [];
        for (const u of [-1.25, 0, 1.25]) for (const o of [o0 + 0.2, o0 + 1.5, (o0 + o1) / 2, o1 - 1.4, o1 - 0.1]) samp.push([px + A.dx * u + nx * o, pz + A.dz * u + nz * o]);
        const [mx, mz] = [px + nx * (o0 + o1) / 2, pz + nz * (o0 + o1) / 2];
        const good = samp.every(([x, z]) => inLot(x, z, 0.15) && ok_(x, z) && aisleClear(x, z, A)) && !nearBuilding(mx, mz, 3.4) && clearOfRoads(mx, mz, 2.6, aisleRoads) && clearOfPts(mx, mz, 1.2);
        if (!good) { if (row) { rows.push(row); row = null; } continue; }
        for (let u = -0.95; u <= 0.95 + 1e-6; u += 0.19) for (let o = o0 + 0.15; o <= o1 - 0.15 + 1e-6; o += 0.2) mark(px + A.dx * u + nx * o, pz + A.dz * u + nz * o);
        if (!row) row = { A, nx, nz, o0, o1, st: [] };
        row.st.push(s);
      }
      if (row) rows.push(row);
      yield;
    }
    let firstIsland = true, isl = 0, adaLeft = 2, adaRow = true;
    rows.sort((p, q) => q.st.length - p.st.length);
    for (const row of rows) {
      const { A, nx, nz, o0, o1, st } = row;
      const ang = Math.atan2(nz, nx);
      const isIsland = new Set();
      if (st.length >= 6) { isIsland.add(0); isIsland.add(st.length - 1); }
      if (st.length >= 20) isIsland.add(Math.floor(st.length / 2));
      const P = (s, o) => [A.a[0] + A.dx * s + nx * o, A.a[1] + A.dz * s + nz * o];
      const linesAt = new Set();
      const adaHere = adaRow; adaRow = false; const adaK0 = st.length >= 6 ? 1 : 0;
      st.forEach((s, k) => {
        if (isIsland.has(k)) {
          const [cx, cz] = P(s, (o0 + o1) / 2 + 0.1);
          put('stone', kit.box(STALL_W - 0.3, 0.15, STALL_D - 0.3, cx, 0, cz, -ang + Math.PI / 2), C.curb);
          flat('pave', cx, cz, STALL_D - 0.6, STALL_W - 0.6, ang, 0.155, C.mulch);
          kit.collideBox(cx, cz, STALL_D - 0.3, STALL_W - 0.3, ang, 0.15);
          let treed = false;
          if ((isl % 2 === 0 || st.length < 10) && lotVeg-- > 0) treed = tree(cx, cz, L.tree === 'orn' ? 6 : 8.5, L.tree, 1.0, 0.15);
          if (treed) { if (isl % 4 === 0) { const [a, b] = P(s - 0.5, o0 + 1.0); shrub(a, 0.15, b, 0.6, 0.9); } }
          else { const [qx, qz] = P(s, o0 + 1.8); place('pole', qx, qz, Math.atan2(A.dx, A.dz), 0.15); glowBox(0.42, 0.02, 0.6, qx + A.dx * 1.35, 8.82, qz + A.dz * 1.35, Math.atan2(A.dx, A.dz)); glowBox(0.42, 0.02, 0.6, qx - A.dx * 1.35, 8.82, qz - A.dz * 1.35, Math.atan2(A.dx, A.dz)); kit.collideCircle(qx, qz, 0.3, 8); }
          if (firstIsland) {
            const [qx, qz] = P(s, o0 + 0.75), ry = Math.atan2(-nx, -nz);
            place('pay', qx, qz, ry, 0.15);
            face(R_.pay2, 0.26, 0.26, qx - nx * 0.185, 1.70, qz - nz * 0.185, ry);
            face(R_.pay, 0.15, 0.15, qx - nx * 0.185, 1.45, qz - nz * 0.185, ry);
            kit.collideBox(qx, qz, 0.5, 0.4, -ry, 1.7);
            firstIsland = false;
          }
          isl++; stats.islands++;
          linesAt.add(Math.round((s - STALL_W / 2) * 10)); linesAt.add(Math.round((s + STALL_W / 2) * 10));
          return;
        }
        stats.stalls++;
        const [scx, scz] = P(s, (o0 + o1) / 2 + 0.15);
        stallSpots.push({ x: scx, z: scz, ang, lot: L.at[0] });
        linesAt.add(Math.round((s - STALL_W / 2) * 10)); linesAt.add(Math.round((s + STALL_W / 2) * 10));
        const [wx, wz] = P(s, o1 - 0.55);
        put('stone', kit.box(1.8, 0.13, 0.22, wx, 0.02, wz, -ang + Math.PI / 2), C.concLt);
        if (adaHere && adaLeft > 0 && k >= adaK0) {
          const [cx, cz] = P(s, (o0 + o1) / 2);
          flat('pave', cx, cz, STALL_D - 0.2, STALL_W - 0.15, ang, 0.034, C.blue);
          face(R_.adaG, 1.3, 1.3, cx - nx * 0.6, 0.056, cz - nz * 0.6, Math.atan2(nx, nz) + Math.PI, true);
          const [sx, sz] = P(s, o1 + 0.25);
          put('paint', cy(0.03, 0.03, 2.0, sx, 0, sz, 6), C.galv);
          face(R_.ada, 0.3, 0.3, sx - nx * 0.04, 1.8, sz - nz * 0.04, Math.atan2(-nx, -nz));
          kit.collideCircle(sx, sz, 0.08, 2);
          stallSpots[stallSpots.length - 1].empty = true;
          adaLeft--;
        }
      });
      for (const sk of linesAt) { const s = sk / 10, [cx, cz] = P(s, (o0 + 0.35 + o1) / 2); flat('pave', cx, cz, o1 - o0 - 0.35, 0.1, ang, 0.036, C.paint); }
      yield;
    }
    // the lot sign at the aisle end nearest a street
    if (rows.length) {
      let best = null;
      for (const A of aisles) for (const [p, s] of [[A.a, -1], [A.b, 1]]) {
        const d = pathD(p[0], p[1], R => R.cls <= 1);
        if (d < 14 && (!best || d < best.d)) best = { d, p, A, s };
      }
      if (best) lotSignAt.push(best);
    }
  }
  // fill about 70% of the stalls (fewer in the big outlying lots), keep the total modest
  {
    // the core lots by the halls and labs fill up; the big outlying lot by Florida Avenue stays thin
    const pool = stallSpots.filter(s => !s.empty);
    const wt = (s) => (s.lot === 455 ? 0.25 : s.lot === 340 ? 0.6 : 1);
    let W = 0; for (const s of pool) W += wt(s);
    const p = Math.min(0.68, 232 / Math.max(1, W));   // about 230 cars: each is ~320 triangles
    for (const s of pool) { let h = Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453; h -= Math.floor(h); if (h < p * wt(s)) carSpots.push({ x: s.x, z: s.z, ang: s.ang }); }
  }
  yield;
  for (const { p, A, s } of lotSignAt) {
    // beside the drive, a step into the lot, panel facing the street
    for (const side of [1, -1]) {
      const ex = p[0] - A.dx * s * 4.0 + (-A.dz) * side * (A.hw + 1.3), ez = p[1] - A.dz * s * 4.0 + A.dx * side * (A.hw + 1.3);
      const ry = Math.atan2(A.dx * s, A.dz * s);
      if (!spotOK(ex, ez, 0.9, { tag: 'lotsign', road: 0.15, skip: new Set([A.R]), area: false }) || roadD(ex, ez, A.R) < 0.4) continue;
      place('lotsign', ex, ez, ry);
      face(R_.lot, 1.5, 0.94, ex + Math.sin(ry) * 0.0, 1.52, ez + Math.cos(ry) * 0.0, ry);
      kit.collideBox(ex, ez, 1.4, 0.2, -ry, 2.1); claim(ex, ez, 1.0); stats.signs++;
      break;
    }
  }
  yield;

  // ---------------------------------------------------------------- 2. MTD shelters at the stops the map leaves bare
  {
    const WANT = ['Gregory at Mumford Hall', 'Goodwin & Gregory', 'Goodwin & Nevada', 'Plant Sciences Lab', 'Pennsylvania at PAR', 'Pennsylvania & Maryland Dr.', 'Pennsylvania & Dorner', 'Florida & Lincoln'];
    const hiH = (n) => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
    const h2 = (a, b) => hiH((a | 0) * 7919 + (b | 0) * 104729 + 17);
    const B = S.bus || [], names = S.names || [];
    for (let i = 0; i + 4 < B.length; i += 5) {
      const x = B[i] / 10, z = B[i + 1] / 10; if (x < AX0 || x > AX1 || z < AZ0 - 20 || z > AZ1) continue;
      const flags = B[i + 3], nm = names[B[i + 4]] || '';
      if (!WANT.includes(nm)) continue;
      const hasShelter = (flags & 1) || (flags === 0 && h2(i, 5) < 0.25), hasBench = !hasShelter && ((flags & 2) || h2(i, 7) < 0.4);
      if (hasShelter || hasBench) continue;
      yield;
      const a = B[i + 2] / 1000, ux = Math.cos(a), uz = Math.sin(a), ry = faceTo(ux, uz);
      // stand it behind the sidewalk: back off from the stop until the shelter clears the street and the walk
      let ok = null;
      // the street the stop serves; any other street (a cross street at the corner) keeps a 3.5 m walk clear
      let face0 = null, fd = 1e9;
      for (const R of ROADS) { if (R.cls > 1 || !near(R, x, z, 12)) continue; const d = roadD(x, z, R); if (d < fd) { fd = d; face0 = R; } }
      const own = new Set(ROADS.filter(R => R.cls <= 1 && face0 && (R === face0 || (R.nm >= 0 && R.nm === face0.nm)) && near(R, x, z, 12)));
      // (if the sidewalk or a path is in the way it goes further back, or slides a little along the street)
      let vx = x, vz = z;
      for (let back = 0.7; back <= 9.1 && !ok; back += 0.3) for (const side of [0, 1.5, -1.5, 3, -3]) {
        const sx = x - ux * back - uz * side, sz = z - uz * back + ux * side;
        const corners = [[-2.05, -0.95], [2.05, -0.95], [-2.05, 0.95], [2.05, 0.95], [0, 0], [-1, -0.95], [1, -0.95], [-1, 0.95], [1, 0.95]].map(([u, v]) => [sx + Math.cos(ry) * u + Math.sin(ry) * v, sz - Math.sin(ry) * u + Math.cos(ry) * v]);
        // and off every path and sidewalk (the walk out to the kerb is paving, not a wall)
        if (corners.every(([cx, cz]) => clearOfRoads(cx, cz, 0.3, null, 2) && clearOfRoads(cx, cz, 3.5, own, 1) && clearOfRoads(cx, cz, 0.2, null, 5) && !nearBuilding(cx, cz, 0.8))) { ok = [sx, sz]; vx = x - uz * side; vz = z + ux * side; break; }
      }
      if (!ok) { log.push('shelter ' + nm + ' ' + x + ',' + z); continue; }
      const [sx, sz] = ok;
      pad(sx, sz + 0, 4.6, 2.4, ry, C.concLt, 0.032);
      // a concrete walk from the shelter out to the stop at the kerb
      { const L = Math.hypot(vx - sx, vz - sz); if (L > 1.3) flat('pave', (vx + sx) / 2 + ux * 0.6, (vz + sz) / 2 + uz * 0.6, L - 0.2, 2.2, Math.atan2(uz, ux), 0.031, C.concLt); }
      place('shelter', sx, sz, ry);
      // route panel on the open end, posters on the back
      const ex = Math.cos(ry), ez = -Math.sin(ry);   // local +x in world
      face(R_.route, 1.0, 1.25, sx + ex * 1.79 - Math.sin(ry) * 0.12, 1.35, sz + ez * 1.79 - Math.cos(ry) * 0.12, ry - Math.PI / 2);
      face(R_.route, 1.0, 1.25, sx + ex * 1.91 - Math.sin(ry) * 0.12, 1.35, sz + ez * 1.91 - Math.cos(ry) * 0.12, ry + Math.PI / 2);
      face(stats.shelters % 2 ? R_.ad2 : R_.ad, 1.0, 1.4, sx + ex * 0.9 - Math.sin(ry) * 0.74, 1.25, sz + ez * 0.9 - Math.cos(ry) * 0.74, ry + Math.PI);
      glowBox(3.4, 0.02, 0.12, sx - Math.sin(ry) * 0.1, 2.40, sz - Math.cos(ry) * 0.1, ry);
      const L2 = (u, v) => [sx + ex * u + Math.sin(ry) * v, sz + ez * u + Math.cos(ry) * v];
      { const [qx, qz] = L2(0, -0.7); kit.collideBox(qx, qz, 3.8, 0.12, -ry, 2.5); }
      { const [qx, qz] = L2(-1.85, -0.1); kit.collideBox(qx, qz, 1.3, 0.12, Math.PI / 2 - ry, 2.5); }
      { const [qx, qz] = L2(1.85, -0.1); kit.collideBox(qx, qz, 1.3, 0.16, Math.PI / 2 - ry, 2.5); }
      { const [qx, qz] = L2(-0.3, -0.45); kit.collideBox(qx, qz, 2.2, 0.4, -ry, 0.5); SEATS.push([qx, qz]); }
      claim(sx, sz, 2.6); stats.shelters++; (object.userData.shelters || (object.userData.shelters = [])).push([nm, +sx.toFixed(1), +sz.toFixed(1)]);
    }
  }
  yield;

  // ---------------------------------------------------------------- 3. the South Quad
  const walkFilt = (R) => R.cls >= 3 && R.cls !== 8;
  {
    // benches along the two long walks, facing into the middle lawn, and round the bell tower
    const LINES = [{ pts: [[-63, 362], [-63, 476]], inward: [1, 0] }, { pts: [[65, 362], [65, 522]], inward: [-1, 0] }, { pts: [[-62, 535], [40, 534]], inward: [0, -1] }, { pts: [[-59, 360], [65, 468]], inward: [0.66, -0.75] }];
    let n = 0;
    for (const ln of LINES) {
      const [[ax, az], [bx2, bz2]] = ln.pts, len = Math.hypot(bx2 - ax, bz2 - az), dx = (bx2 - ax) / len, dz = (bz2 - az) / len;
      let ox = -ln.inward[0], oz = -ln.inward[1];   // benches stand on the far side of the walk, facing the lawn
      if (ln === LINES[3]) { ox = -dz; oz = dx; }
      for (let t = 12; t < len - 8; t += 21) {
        const x = ax + dx * t + ox * 2.15, z = az + dz * t + oz * 2.15, ry = faceTo(-ox, -oz);
        const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.05, { tag: 'sqbench', road: 0.3, bld: 2.0 }), 1.5);
        if (!p) continue;
        pad(p[0] - ox * 0.05, p[1] - oz * 0.05, 2.4, 1.3, ry, '#aaa59b', 0.031);
        bench(p[0], p[1], ry, { force: true });
        if (n++ % 2 === 1) { const qx = p[0] + dx * 2.0, qz = p[1] + dz * 2.0; bins(qx, qz, ry, { road: 0.25, bld: 1.5 }); }
      }
    }
    // the bell tower plaza (paved disc ~10.5 m): four benches on its rim, between the radial walks
    const BT = [1, 500];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, x = BT[0] + Math.cos(a) * 13.5, z = BT[1] + Math.sin(a) * 13.5;
      const ry = faceTo(BT[0] - x, BT[1] - z);
      const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.05, { tag: 'btbench', road: 0.3, bld: 1.5, area: false }), 2.0);
      if (p) { pad(p[0], p[1], 2.4, 1.3, ry, '#aaa59b', 0.031); bench(p[0], p[1], ry, { force: true }); }
    }
  }
  yield;
  {
    // tree belts: the strips between the long walks and Kinley / Mumford, and both sides of the bell tower's cross walk
    const treeOK = (x, z) => pathD(x, z, walkFilt) > 2.2 && clearOfRoads(x, z, 4, null, 2) && !nearBuilding(x, z, 4.8) && !inArea(x, z) && clearOfPts(x, z, 2.6) && TREES.every(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 > 49);
    const belts = [[-84, -69, 364, 466, 10.5], [68, 87, 362, 468, 8.5], [-58, -48, 368, 462, 14], [50, 60, 368, 462, 14], [-110, -70, 476, 516, 11], [72, 126, 478, 520, 12], [-33, -12, 545, 650, 13], [22, 44, 545, 650, 13], [-60, -40, 540, 655, 12]];
    const kinds = ['elm', 'elm', 'oak', 'maple', 'elm', 'oak', 'locust'];
    let k = 0;
    for (const [x0, x1, z0, z1, sp] of belts) {
      for (let z = z0; z <= z1; z += sp) for (let x = x0 + (Math.round((z - z0) / sp) % 2) * sp / 2; x <= x1; x += sp) {
        const px = x + (rnd() - 0.5) * 2.6, pz = z + (rnd() - 0.5) * 2.6;
        if (!treeOK(px, pz)) continue;
        const kind = kinds[k++ % kinds.length];
        tree(px, pz, kind === 'elm' ? 15 + rnd() * 3 : kind === 'oak' ? 13 + rnd() * 3 : 11 + rnd() * 3, kind, 2.4);
      }
    }
  }
  yield;
  // picnic tables on the lawn west of the Funk ACES Library, and a pair north of it
  for (const [x, z, ry] of [[143, 490, 0.2], [143, 502, -0.15], [146, 513, 0.1], [150, 478, 1.4], [165, 470, 1.3]]) {
    const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.3, { tag: 'picnic', road: 0.6, bld: 2.5 }), 4);
    if (p) picnic(p[0], p[1], ry, { force: true });
  }
  yield;

  // ---------------------------------------------------------------- 4. wayfinding posts
  function wayfind(title, x, z, nx, nz) {
    const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 0.6, { tag: 'way', road: 0.5, bld: 2.0, area: false }) && pathD(px, pz) < 3.5, 5);
    if (!p) return false;
    const [px, pz] = p, ry = faceTo(nx, nz);
    const fb = signFace(title, px, pz, nx, nz), bb = signFace(title, px, pz, -nx, -nz);
    if (!fb || !bb) return false;
    place('wayfind', px, pz, ry);
    face(rectOf(fb), 0.7, 1.22, px + nx * 0.027, 1.61, pz + nz * 0.027, ry);
    face(rectOf(bb), 0.7, 1.22, px - nx * 0.027, 1.61, pz - nz * 0.027, ry + Math.PI);
    kit.collideBox(px, pz, 0.8, 0.18, -ry, 2.4); claim(px, pz, 1.2); stats.signs++;
    return true;
  }
  wayfind('SOUTH QUAD', 10, 364.5, 0, -1);
  wayfind('SOUTH QUAD', -30, 478.5, 0, -1);
  wayfind('SOUTH CAMPUS', 137, 495, -1, 0);
  wayfind('GREGORY DRIVE', 291, 362, 0, -1);
  wayfind('LINCOLN AVENUE', 676, 372, 1, 0);
  wayfind('PENNSYLVANIA AVENUE', 262, 757, 0, -1);
  wayfind('PENNSYLVANIA AVENUE', 600, 757, 0, -1);
  wayfind('SOUTH CAMPUS', 75, 760, 0, -1);
  yield;

  // ---------------------------------------------------------------- 5. monument signs for the halls on Lincoln Ave
  function monument(l1, l2, x, z, ry) {
    const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.9, { tag: 'mon', road: 0.6, bld: 2.5, area: false }), 6);
    if (!p) return false;
    const pr = panel(l1, l2); if (!pr) return false;
    const [px, pz] = p;
    place('monument', px, pz, ry);
    face(pr, 2.4, 0.6, px + Math.sin(ry) * 0.34, 0.86, pz + Math.cos(ry) * 0.34, ry);
    pad(px - Math.sin(ry) * 0.2, pz - Math.cos(ry) * 0.2, 5.0, 2.4, ry, C.mulch, 0.035);
    shrub(px + Math.cos(ry) * 2.3, 0.04, pz - Math.sin(ry) * 2.3, 0.75, 1.0); shrub(px - Math.cos(ry) * 2.3, 0.04, pz + Math.sin(ry) * 2.3, 0.75, 1.0);
    kit.collideBox(px, pz, 3.4, 0.9, -ry, 1.8); claim(px, pz, 2.6); stats.signs++;
    return true;
  }
  monument('Lincoln Avenue Residence Hall', 'University Housing', 670, 300, Math.PI / 2);
  monument('Allen Hall', 'University Housing', 670, 395, Math.PI / 2);
  monument('McKinley Health Center', 'Student health services', 672, 502, Math.PI / 2);
  monument('Pennsylvania Avenue Residence Halls', 'Babcock - Blaisdell - Carr - Saunders', 672, 790, Math.PI / 2);
  monument('Florida Avenue Residence Halls', 'Oglesby - Trelease', 672, 965, Math.PI / 2);
  monument('Mt. Hope Mausoleum', 'Mittendorf-Calvert Funeral Home', 30, 756, Math.PI);
  yield;

  // ---------------------------------------------------------------- 6. benches beside the walks round the halls
  {
    const zones = [[500, 680, 285, 425], [440, 680, 755, 1008], [590, 680, 470, 560], [130, 230, 455, 530]];
    const inZ = (x, z) => zones.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
    const walks = ROADS.filter(R => R.cls === 4 && R.hw * 2 >= 1.7 && R.P.some(p => inZ(p[0], p[1])));
    yield;
    let n = 0;
    const hsh = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
    for (const R of walks) {
      let total = 0; for (let k = 0; k + 1 < R.P.length; k++) total += Math.hypot(R.P[k + 1][0] - R.P[k][0], R.P[k + 1][1] - R.P[k][1]);
      if (total < 18) continue;
      let acc = 0, next = 8 + hsh(R.i) * 8, side = hsh(R.i + 7) < 0.5 ? 1 : -1;
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 1e-3) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        while (next <= acc + Ls) {
          const t = next - acc; next += 28;
          if (next - 28 < 6 || total - (next - 28) < 6) continue;
          const px = a[0] + dx * t, pz = a[1] + dz * t;
          if (!inZ(px, pz)) continue;
          for (const sd of [side, -side]) {
            const nx = -dz * sd, nz = dx * sd, off = R.hw + 1.05, x = px + nx * off, z = pz + nz * off, ry = Math.atan2(-nx, -nz);
            if (!spotOK(x, z, 1.05, { tag: 'walk', road: 0.25, bld: 2.0, skip: new Set([R]) }) || roadD(x, z, R) < 0.6) continue;
            pad(px + nx * (R.hw + 0.8), pz + nz * (R.hw + 0.8), 2.3, 1.6, ry, C.conc, 0.03);
            bench(x, z, ry, { force: true });
            if (n % 3 === 1) bins(x + dx * 1.9, z + dz * 1.9, ry, { road: 0.25, bld: 1.5, skip: new Set([R]) });
            n++; side = -sd; break;
          }
        }
        acc += Ls;
      }
      yield;
    }
    // picnic tables on the lawn south of the Lincoln / Allen dining hall and by the Florida Avenue halls
    for (const [x, z, ry] of [[585, 420, 0.3], [596, 424, -0.2], [520, 912, 0.1], [532, 918, 1.2], [605, 965, 0.4]]) {
      const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.3, { tag: 'picnic2', road: 0.6, bld: 3.0 }), 6);
      if (p) picnic(p[0], p[1], ry, { force: true });
    }
  }
  yield;

  // ---------------------------------------------------------------- 7. buildings
  const fp = (id) => { try { return kit.footprint(id); } catch (e) { return null; } };
  const ringOf = (f) => f && f.outer && f.outer.length > 2 ? f.outer : null;
  const ccw = (r) => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A; };

  // 7a. Mt. Hope Mausoleum and the Mittendorf-Calvert Funeral Home
  try {
    const f = fp(IDS.funeral), ring = ringOf(f);
    if (ring) {
      const buff = '#cdbf9f', joint = '#b4a687', grey = '#9a9a96', greyDk = '#7f807d', cap = '#ddd3bb';
      const yM = 5.6;
      // the mausoleum: every edge a rock-faced ashlar wall with a smooth cap, coursing lines every 0.6 m
      for (const e of H.ringFrames(ring)) {
        const { F, L } = e;
        H.wall(ST, buff, F, 0, L, 0, yM, 0);
        H.slab(H.TR, cap, F, -0.08, L + 0.08, yM, yM + 0.42, -0.1, 0.3);
        H.slab(H.TR, '#bfb397', F, -0.02, L + 0.02, 0, 0.45, -0.05, 0);
        for (let y = 1.05; y < yM - 0.3; y += 1.2) H.fq(ST, joint, F, 0, L, y, y + 0.03, -0.004);
      }
      H.ext(H.RF, '#77777a', kit.offset(ring, -0.15), yM - 0.4, yM + 0.12);
      // the funeral home block at the north end: two storeys, grey stone panels, tall narrow windows
      let x0 = 1e9, x1 = -1e9, z0 = 1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); }
      const bx0 = x0 + 0.0, bx1 = Math.min(x1, x0 + 21.5), bz0 = z0, bz1 = z0 + 9.1, yF = 8.4;
      const RF4 = H.rectFrames(bx0 - 0.15, bx1 + 0.15, bz0 - 0.15, bz1);
      for (const k of ['N', 'W', 'E', 'S']) {
        const [F, L] = RF4[k];
        const holes = [];
        if (k !== 'S') for (let u = 2.2; u < L - 1.5; u += 3.4) holes.push({ u0: u - 0.45, u1: u + 0.45, y0: yM + 0.6, y1: yF - 0.5, D: 0.18, g: '#1d262b', rc: greyDk });
        H.wall(H.TR, grey, F, 0, L, k === 'S' ? yM : 0, yF, 0, holes);
        if (k !== 'S') for (let u = 2.2; u < L - 1.5; u += 3.4) H.fq(H.TR, greyDk, F, u - 0.05, u + 0.05, 0.4, yM + 0.3, -0.02);   // panel joints
        H.slab(H.TR, cap, F, -0.1, L + 0.1, yF, yF + 0.35, -0.12, 0.3);
      }
      H.ext(H.RF, '#6e6f72', [[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1]], yF - 0.3, yF + 0.1);
      H.rtu((bx0 + bx1) / 2, bz0 + 4.5, 2.4, 1.6, yF + 0.1, 1.2);
      // the maroon canopy on the funeral home's west side, on slim posts, over the walk from the drive
      {
        const W = H.frame(x0 - 0.15, bz0 + 1.0, -1, 0);   // west face of the block, u runs south
        H.fbx(H.MT, '#6d1a22', W, 0.4, 5.2, 2.75, 3.05, -3.6, 0);
        const p0 = W.P(0.4, 3.05, -3.6), p1 = W.P(5.2, 3.05, -3.6), q0 = W.P(0.4, 3.6, -0.0), q1 = W.P(5.2, 3.6, -0.0);
        H.quad(H.MT, '#7b1f28', p0, p1, q1, q0, [-1, 1, 0]);
        for (const u of [0.55, 5.05]) { H.fcyl(H.MT, '#2a2a2a', W, u, -3.45, 0.05, 0, 2.75, 6); const q = W.P(u, 0, -3.45); kit.collideCircle(q[0], q[2], 0.1, 2.8); }
        H.fq(H.GL, '#24343f', W, 1.8, 3.8, 0, 2.6, -0.02);
        H.hq(H.TR, '#c4beb2', W, -0.5, 6.0, 0.06, -4.2, 0, 1);
      }
      // the stepped entrance pavilion on the west face, lettered over the glass doors
      {
        const zc = 790.5, W = H.frame(x0, zc - 5.5, -1, 0), u0 = 0, u1 = 11;
        H.slab(ST, buff, W, u0, u1, 0, 7.4, -1.6, 0.02, true);
        H.slab(ST, buff, W, u0 + 1.4, u1 - 1.4, 7.4, 8.3, -1.3, 0.02, true);
        H.slab(H.TR, cap, W, u0 - 0.06, u1 + 0.06, 7.4, 7.6, -1.72, 0.04, true);
        H.slab(H.TR, cap, W, u0 + 1.34, u1 - 1.34, 8.3, 8.5, -1.42, 0);
        for (const u of [u0 + 0.0, u0 + 1.0, u1 - 2.0, u1 - 1.0]) H.slab(ST, '#c6b896', W, u, u + 1.0, 0, 7.0, -1.85, -1.6);   // stepped piers
        H.fq(H.GL, '#2a3a44', W, 3.3, 7.7, 0.2, 4.6, -1.62);
        for (const u of [3.3, 4.75, 5.5, 6.25, 7.7]) H.fbx(H.MT, '#c7c9c8', W, u - 0.05, u + 0.05, 0.2, 4.6, -1.7, -1.6);
        H.fbx(H.MT, '#c7c9c8', W, 3.3, 7.7, 2.55, 2.65, -1.7, -1.6);
        H.slab(H.TR, cap, W, 2.6, 8.4, 4.75, 6.75, -1.66, -1.6);
        H.letters(H.MT, '#6e624a', W, 'MT. HOPE', 5.5, 5.95, 0.55, -1.66, 0.04);
        H.letters(H.MT, '#6e624a', W, 'MAUSOLEUM', 5.5, 5.0, 0.55, -1.66, 0.04);
        H.hq(H.TR, '#c4beb2', W, 2.6, 8.4, 0.12, -4.0, -1.6, 1);
        const c = W.P(5.5, 0, -0.8); kit.collideBox(c[0], c[2], 1.8, 11.2, 0, 7.4);
      }
      // the funeral home entrance in the east court (the game's door): glass doors under a maroon flat canopy
      {
        const dz = 784.5, E = H.frame(53.75, dz + 2.0, 1, 0);   // east-facing wall, u runs north (-z)
        H.fq(H.GL, '#24343f', E, 0.6, 3.4, 0, 2.7, -0.03);
        H.sash(H.MT, '#3a2a2a', E, { u0: 0.6, u1: 3.4, y0: 0, y1: 2.7 }, -0.05, 0.08, [2.0], [2.2], 0.06);
        H.slab(H.MT, '#6d1a22', E, -0.4, 4.4, 3.0, 3.3, -3.2, 0);
        H.slab(H.TR, cap, E, -0.6, 4.6, 2.95, 3.0, -3.25, 0);
        for (const u of [-0.25, 4.25]) { H.fcyl(H.MT, '#2a2a2a', E, u, -3.0, 0.06, 0, 3.0, 6); const q = E.P(u, 0, -3.0); kit.collideCircle(q[0], q[2], 0.1, 3); }
        H.hq(H.TR, '#c4beb2', E, -0.8, 4.8, 0.06, -3.6, 0, 1);
        H.letters(H.MT, '#e9e2cf', E, 'FUNERAL HOME', 2.0, 3.06, 0.16, -3.2, 0.02);
      }
      // the court east of the funeral home: asphalt, a row of stalls against the mausoleum's north wall, the walk to the door
      {
        const cx0 = 54.0, cx1 = 71.5, cz0 = 771.6, cz1 = 797.6;
        flatPoly('pave', [[cx0, cz0], [cx1, cz0], [cx1, cz1], [cx0, cz1]], 0.03, '#4f4f52');
        flatPoly('pave', [[cx0, 781.2], [cx0 + 3.6, 781.2], [cx0 + 3.6, 787.8], [cx0, 787.8]], 0.036, '#c4beb2');
        for (let k = 0; k <= 4; k++) { const x = 57.6 + k * 2.7; flat('pave', x, cz1 - 2.7, 5.2, 0.1, Math.PI / 2, 0.038, C.paint); }
        for (let k = 0; k < 4; k++) {
          const x = 57.6 + (k + 0.5) * 2.7;
          put('stone', kit.box(1.8, 0.13, 0.22, x, 0.03, cz1 - 0.6), C.concLt);
          if (k !== 2) carSpots.push({ x, z: cz1 - 2.8, ang: Math.PI / 2 });
        }
        for (const [x, z] of [[46.5, 818.6], [43, 818.6], [39.6, 812], [39.6, 806], [39.6, 776]]) shrub(x - (x < 40 ? 0.9 : 0), 0.03, z + (x < 40 ? 0 : 0.4), 0.95, 1.3, [0.82, 0.9, 0.82]);
      }
      // brick gate piers at the cemetery drive (Street View)
      for (const [px, pz] of [[33.2, 758.5], [24.0, 758.5]]) {
        if (!spotOK(px, pz, 0.6, { tag: 'pier', road: 0.1, bld: 0.5, area: false })) continue;
        put('brick', bx(0.75, 2.2, 0.75, px, 0, pz), '#7d4436'); put('stone', bx(0.9, 0.18, 0.9, px, 2.2, pz), cap);
        kit.collideBox(px, pz, 0.8, 0.8, 0, 2.4); claim(px, pz, 0.8);
      }
    }
  } catch (e) { console.warn('south campus: mausoleum', e); }
  yield;

  // 7b. Rex and Alice A. Martin Softball Training Center
  try {
    const f = fp(IDS.softball), ring = ringOf(f);
    if (ring) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const grey = '#565b60', greyLt = '#52575c', seam = '#45494d', yE = 10.2, pitch = 0.16, roof = '#b9bcbd';
      const RF4 = H.rectFrames(x0, x1, z0, z1);
      for (const k of ['N', 'E', 'S', 'W']) {
        const [F, L] = RF4[k];
        H.wall(H.TR, k === 'N' || k === 'S' ? grey : greyLt, F, 0, L, 0, yE, 0);
        for (let u = 1.2; u < L - 0.5; u += 1.2) H.fq(H.TR, seam, F, u - 0.03, u + 0.03, 0.4, yE, -0.012);   // panel seams
        H.slab(H.TR, '#3e4246', F, -0.05, L + 0.05, yE - 0.3, yE, -0.12, 0);
        H.slab(H.TR, '#a9a49a', F, -0.02, L + 0.02, 0, 0.4, -0.06, 0);
      }
      // gable roof, ridge north-south; the gable triangles in grey panel, a clerestory band in the north gable
      const xm = (x0 + x1) / 2, yt = yE + pitch * (x1 - x0) / 2;
      H.quad(H.RF, roof, [x0 - 0.4, yE - 0.06, z0 - 0.4], [x0 - 0.4, yE - 0.06, z1 + 0.4], [xm, yt, z1 + 0.4], [xm, yt, z0 - 0.4], [-1, 6, 0]);
      H.quad(H.RF, roof, [x1 + 0.4, yE - 0.06, z1 + 0.4], [x1 + 0.4, yE - 0.06, z0 - 0.4], [xm, yt, z0 - 0.4], [xm, yt, z1 + 0.4], [1, 6, 0]);
      for (const [z, s] of [[z0, -1], [z1, 1]]) H.tri(H.TR, grey, [x0, yE, z], [x1, yE, z], [xm, yt, z], [0, 0, s]);
      {
        const [F, L] = RF4.N;
        H.fq(H.GL, '#33505f', F, L * 0.12, L * 0.88, 7.0, yE - 0.4, -0.03);
        for (let u = L * 0.12; u <= L * 0.88 + 0.01; u += (L * 0.76) / 10) H.fbx(H.MT, '#c3c6c7', F, u - 0.06, u + 0.06, 7.0, yE - 0.4, -0.1, 0);
        H.fbx(H.MT, '#c3c6c7', F, L * 0.12, L * 0.88, 8.5, 8.6, -0.1, 0);
        // the red brick front wing (west 58% of the north front), limestone bands, a flat coping
        const bw = L * 0.58, Lb = L - bw;   // F runs east to west along the north face: u = 0 at the east end
        H.slab(H.BR, '#8b3f30', F, Lb, L + 0.3, 0, 4.9, -0.45, 0);
        H.slab(H.TR, '#d8cfb9', F, Lb - 0.05, L + 0.35, 4.9, 5.2, -0.55, 0);
        H.slab(H.TR, '#d8cfb9', F, Lb, L + 0.3, 3.3, 3.48, -0.5, -0.45);
        H.slab(H.TR, '#c9c2b0', F, Lb, L + 0.3, 0, 0.5, -0.5, -0.45);
        // silver lettering on the grey panels at the east end
        H.letters(H.MT, '#d9dcdc', F, 'REX AND ALICE A. MARTIN', Lb / 2, 4.15, 0.6, -0.02, 0.05);
        H.letters(H.MT, '#d9dcdc', F, 'SOFTBALL TRAINING CENTER', Lb / 2, 3.2, 0.6, -0.02, 0.05);
      }
      {
        // the entrance on the west face (the game's door): glass storefront under a deep flat grey canopy, brick wing wraps round
        const [F, L] = RF4.W;   // u = 0 at the north end, runs south
        const du = 1093.6 - z0;
        H.slab(H.BR, '#8b3f30', F, -0.3, du - 2.6, 0, 4.9, -0.45, 0);
        H.slab(H.TR, '#d8cfb9', F, -0.35, du - 2.55, 4.9, 5.2, -0.55, 0);
        H.slab(H.TR, '#d8cfb9', F, -0.3, du - 2.6, 3.3, 3.48, -0.5, -0.45);
        H.fq(H.GL, '#2b3b45', F, du - 2.4, du + 2.4, 0, 3.6, -0.04);
        for (const u of [du - 2.4, du - 1.2, du, du + 1.2, du + 2.4]) H.fbx(H.MT, '#a9adae', F, u - 0.05, u + 0.05, 0, 3.6, -0.1, 0);
        H.fbx(H.MT, '#a9adae', F, du - 2.4, du + 2.4, 2.5, 2.6, -0.1, 0);
        H.slab(H.TR, '#5a5f63', F, du - 3.4, du + 3.4, 3.7, 4.15, -3.0, 0);
        H.hq(H.TR, '#c4beb2', F, du - 3.6, du + 3.6, 0.06, -4.0, 0, 1);
        // a few high windows down the long walls
        for (const k of ['E', 'S']) { const [F2, L2] = RF4[k]; for (let u = 3; u < L2 - 2; u += 6) H.fq(H.GL, '#2b3b45', F2, u - 1.2, u + 1.2, 6.8, 8.2, -0.03); }
      }
    }
  } catch (e) { console.warn('south campus: softball', e); }
  yield;

  // 7c. the softball clubhouse (red brick, ILLINOIS in orange)
  try {
    const f = fp(IDS.club), ring = ringOf(f);
    if (ring) {
      H.hall(ring, { floors: [0], top: 4.6, base: 0.5, brick: '#8b4232', bay: 3.6, ww: 1.4, gSill: 0.95, C: { stone: '#cdc3ac' }, rtus: [] });
      let x0 = 1e9, x1 = -1e9, z0 = 1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); }
      // the north wall faces Florida Avenue; the long frame of the 134 m edge
      const F = H.frame(x1, z0 + 3.9, 0, -1);
      H.letters(H.MT, ORANGE, F, 'ILLINOIS', 3.9, 2.4, 0.8, -0.02, 0.06);
    }
  } catch (e) { console.warn('south campus: clubhouse', e); }
  yield;

  // 7d. the softball grandstand / press building on its curved outline
  try {
    const f = fp(IDS.stand), ring = ringOf(f);
    if (ring) {
      const r = ccw(ring) < 0 ? ring.slice().reverse() : ring;
      for (const e of H.ringFrames(r)) {
        const { F, L } = e;
        const holes = L > 4 ? [{ u0: 0.6, u1: L - 0.6, y0: 4.2, y1: 6.2, D: 0.25, g: '#22323c', rc: '#cfc8b7' }] : [];
        H.wall(H.BR, '#8b4232', F, 0, L, 0, 3.8, 0);
        H.wall(H.TR, '#d4cdbc', F, 0, L, 3.8, 6.8, 0, holes);
        if (L > 6) for (let u = 3; u < L - 2; u += 5) H.fq(H.GL, '#22323c', F, u - 0.8, u + 0.8, 0.9, 2.6, -0.02);
      }
      H.ext(H.TR, '#d9d4c8', kit.offset(r, 0.8), 6.8, 7.15);
      H.ext(H.RF, '#77777a', kit.offset(r, 0.6), 7.15, 7.2);
    }
  } catch (e) { console.warn('south campus: grandstand', e); }
  yield;

  // 7e. Wood Engineering Laboratory: two storeys of red brick under a slate hip (inferred)
  try {
    const f = fp(IDS.wood), ring = ringOf(f);
    if (ring) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      H.hall(ring, { floors: [0, 4.0], top: 8.2, base: 0.9, brick: '#86432f', bands: true, heads: true, muntins: true, bay: 3.4, ww: 1.25, noCope: true, noRoof: true, doors: [[x1, (z0 + z1) / 2]], doorStyle: 'classic', C: { stone: '#cfc3a6' } });
      H.hip(H.RF, '#56595d', x0, x1, z0, z1, 8.2, 3.2, 0.45, '#e9e7e1', '#dcd8cf');
      for (const zc of [z0 + 12, z1 - 12]) { H.bx(H.BR, '#7e3e2c', x0 + 3, x0 + 4.4, 8, 12.6, zc - 0.7, zc + 0.7); H.bx(H.TR, '#cfc3a6', x0 + 2.9, x0 + 4.5, 12.6, 12.85, zc - 0.8, zc + 0.8); }
    }
  } catch (e) { console.warn('south campus: wood lab', e); }
  yield;

  // 7f. Art Annex Studio 2: a one-storey brick studio under a metal gable, studio windows, the east door (inferred)
  try {
    const f = fp(IDS.annex), ring = ringOf(f);
    if (ring) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      H.hall(ring, { floors: [0], top: 5.2, base: 0.6, brick: '#8e4a36', bay: 3.6, ww: 2.4, gSill: 1.0, noCope: true, noRoof: true, doors: [[x1, 584.0]], C: { stone: '#cfc6b2' } });
      H.gable(x0, x1, z0, z1, 5.2, 0.42, true, '#8f9497', '#8e4a36', '#d8d0bd', 0.45);
      H.letters(H.MT, '#f0ece2', H.frame(x1, z1, 1, 0), 'ART ANNEX 2', (z1 - z0) / 2, 4.25, 0.32, -0.02, 0.03);
    }
  } catch (e) { console.warn('south campus: art annex', e); }
  yield;

  // ---------------------------------------------------------------- materials and meshes
  const fin = (gs) => gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; });
  // hall-kit buckets plus the ashlar: our own finish so the ashlar gets the stone-course material
  {
    const finM = function* (M) {
      for (const [c, T] of Object.entries(M.t)) {
        if (!T.length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
        kit.tint(g, c); M.g.push(g);
        yield;
      }
      M.t = {};
      return fin(M.g);
    };
    const mats = {
      BR: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
      TR: kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true }),
      GL: kit.material({ color: '#ffffff', kind: 4, vertexColors: true }),
      MT: kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true }),
      RF: kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true }),
      ST: kit.material({ color: '#ffffff', kind: 1, rough: 0.9, vertexColors: true }),
    };
    for (const [k, M] of Object.entries({ BR: H.BR, TR: H.TR, GL: H.GL, MT: H.MT, RF: H.RF, ST })) {
      const gs = yield* finM(M); if (!gs.length) continue;
      const mesh = yield* kit.mergeSteps(gs, mats[k], { shadow: k !== 'GL' }); mesh.name = 'sc-' + k; object.add(mesh);
      yield;
    }
  }
  yield;
  if (G.pave.length) {
    const m = kit.material({ color: '#fefefd', kind: 2, rough: 0.94, vertexColors: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const mesh = yield* kit.mergeSteps(fin(G.pave), m, { shadow: false }); mesh.name = 'sc-pave'; object.add(mesh);
  }
  yield;
  if (G.paint.length) {
    const m = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.15, vertexColors: true, side: THREE.DoubleSide }));
    const mesh = yield* kit.mergeSteps(fin(G.paint), m); mesh.name = 'sc-paint'; object.add(mesh);
  }
  yield;
  if (G.glass.length) {
    const m = fogify(new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false }));
    const mesh = yield* kit.mergeSteps(fin(G.glass), m, { shadow: false }); mesh.name = 'sc-glass'; object.add(mesh);
  }
  yield;
  let signMat = null;
  if (G.sign.length) {
    signMat = fogify(new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const mesh = yield* kit.mergeSteps(fin(G.sign.map(g => g.index ? g.toNonIndexed() : g)), signMat, { shadow: false }); mesh.name = 'sc-signs'; object.add(mesh);
  }
  yield;
  { const pc = parkedCars(kit, carSpots, { seed: 53 }); if (pc) { object.add(pc.mesh); stats.cars = pc.n; } }
  yield;
  // the new benches and shelter seats are sittable
  if (world.props && Array.isArray(world.props.bench)) for (const [x, z] of SEATS) world.props.bench.push([Math.round(x * 10), Math.round(z * 10)]);
  let tris = 0; object.traverse(o => { if (o.isMesh) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; tris += o.isInstancedMesh ? n * o.count : n; } });
  stats.tris = Math.round(tris); stats.meshes = object.children.length; stats.vegLeft = vegLeft;
  object.userData.stats = stats;
  const update = () => { if (signMat) signMat.emissiveIntensity = 0.02 + 0.55 * (U.uNight ? U.uNight.value : 0); };
  return { object, update };
}
