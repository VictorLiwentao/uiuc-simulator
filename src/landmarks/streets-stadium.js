// The athletics district's grounds (round 12): the ground level around Gies Memorial Stadium and State Farm Center,
// from Peabody Drive down to St. Mary's Road, South First Street east to Fourth Street, and the service buildings on
// Oak Street. The stadium, State Farm Center, Irwin / Smith Center and the ARC are their own modules; the Red Grange
// and Dick Butkus statues are south-art.js; walks, crosswalks and lamps are ground.js / lamps.js; bus flags and the
// shelters the map marks are streetlife.js. Checked against all of those, this module adds:
//  - the west promenade (Commons: "Memorial Stadium Champaign West Exterior 2013", the Red Grange statue photo and the
//    suites-side view): a broad concrete walk along the brick wall, a black steel picket fence between it and Grange
//    Grove with gaps at the walks, a gravel strip outside the fence, globe-top lamp posts, white drum bins with the
//    orange block I, a bank of orange portable toilets, white pop-up tents by the fence;
//  - Grange Grove (the tailgating lawn between First Street and the stadium): tree clumps on the edges keeping the
//    middle open for tents, picnic tables, a brick monument sign at First Street; the seasonal white hospitality tent
//    on the Stadium Terrace field (OSM building=tent, football season), soccer goals and lines on that field;
//  - surface lots laid out from the map's aisles (2016 drone photo: the State Farm Center lots have long tree-lined
//    islands between the angled rows; Lot E-14 west of First Street is a wide open striped field of cars with tall
//    light poles): stall stripes, islands with a tree or a light pole, wheel stops in the small lots, accessible
//    stalls, pay-by-plate stations, navy University lot signs naming the lot, about 200 stylised parked cars;
//  - the fenced practice field east of the stadium along Fourth Street: navy windscreen on black posts, yellow goal
//    posts, yard lines;
//  - MTD shelters at the stops the map leaves bare (Lot E-14, Kirby and First, First and St. Mary's, Fourth and Kirby);
//  - ticket booths at the stadium's west and south gates, campus wayfinding posts, a STATE FARM CENTER monument at the
//    First Street and Kirby Avenue drives, benches and bins on the State Farm Center approaches, street trees along the
//    open frontages of First Street, Kirby Avenue and Fourth Street;
//  - buildings, fitted to their outlines (no usable photos: ENR's description of NPCF and the satellite view): the NCSA
//    National Petascale Computing Facility (two tall storeys of buff precast with red brick inlay, a glass entrance
//    under a canopy toward Oak Street), the Physical Plant Service Building, Housing Food Stores and the Facilities
//    garage / car pool (low brick and ribbed-metal service buildings with dock and overhead doors).
// Meshes: hall-kit's brick / trim / glass / metal / roof, ground decals, one sign atlas (lit after dark) and two
// parked-car groups (west and east of First Street, four instanced draws): 11 draw calls.
import { fogify, U } from '../env.js';
import { parkedCars } from './car-kit.js';
import { makeHall } from './hall-kit.js';

const IDS = { npcf: 'w138260136', plant: 'w332088964', food: 'w559791922', tent: 'w1554514344', garage: 'r8043824' };
export const meta = { name: 'Stadium, State Farm Center and Kirby Avenue grounds', osm: Object.values(IDS), detail: true };

export function* build(kit) {
  const { THREE, world } = kit;
  const TAU = Math.PI * 2;
  const object = new THREE.Group(); object.name = 'streets-stadium';
  const log = []; object.userData.rejects = log;
  const stats = { benches: 0, bins: 0, tables: 0, stalls: 0, islands: 0, trees: 0, shrubs: 0, shelters: 0, signs: 0, cars: 0, poles: 0 };
  let seed = 9173;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------- area and data lookups
  const AX0 = -1300, AX1 = -480, AZ0 = 660, AZ1 = 1420;
  const inBox = (x, z, m = 0) => x > AX0 + m && x < AX1 - m && z > AZ0 + m && z < AZ1 - m;
  const ROADS = [];
  world.roads.forEach((r, i) => {
    const f = r[2]; let hit = false;
    for (let k = 0; k < f.length; k += 2) if (f[k] / 10 > AX0 - 40 && f[k] / 10 < AX1 + 40 && f[k + 1] / 10 > AZ0 - 40 && f[k + 1] / 10 < AZ1 + 40) { hit = true; break; }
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
    if (x1 < AX0 - 30 || x0 > AX1 + 30 || z1 < AZ0 - 30 || z0 > AZ1 + 30) continue;
    const ring = []; for (let k = 0; k < f.length; k += 2) ring.push([f[k] / 10, f[k + 1] / 10]);
    BLD.push({ ring, x0, x1, z0, z1, id: b[7] });
  }
  const nearBuilding = (x, z, m) => { for (const B of BLD) { if (x < B.x0 - m || x > B.x1 + m || z < B.z0 - m || z > B.z1 + m) continue; if (pip(x, z, B.ring) || ringD(x, z, B.ring) < m) return true; } return false; };
  const AREAS = [];
  for (const a of world.areas) {
    if (!['parking', 'plaza', 'pitch', 'court', 'playground', 'stadium', 'water'].includes(a[0])) continue;
    const f = a[1], r = []; let inb = false;
    for (let k = 0; k < f.length; k += 2) { const x = f[k] / 10, z = f[k + 1] / 10; r.push([x, z]); if (x > AX0 - 60 && x < AX1 + 60 && z > AZ0 - 60 && z < AZ1 + 60) inb = true; }
    if (inb) AREAS.push({ cls: a[0], r });
  }
  yield;
  const inArea = (x, z, cls) => AREAS.some(a => (!cls || a.cls === cls) && pip(x, z, a.r));
  const findArea = (cls, x, z) => {
    const a = AREAS.find(q => q.cls === cls && pip(x, z, q.r)); if (a) return a.r;
    let best = null, bd = 14; for (const q of AREAS) { if (q.cls !== cls) continue; const d = ringD(x, z, q.r); if (d < bd) { bd = d; best = q.r; } }
    return best;
  };

  // point obstacles on a hash grid: map trees, landmark trees so far, map props, street furniture, lamp spots
  const CELL = 8, GRID = new Map();
  const gk = (i, j) => i * 100003 + j;
  const addPt = (x, z, r) => {
    if (x < AX0 - 12 || x > AX1 + 12 || z < AZ0 - 12 || z > AZ1 + 12) return;
    const k = gk(Math.floor(x / CELL), Math.floor(z / CELL)); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push([x, z, r]);
  };
  const clearOfPts = (x, z, r) => {
    const i0 = Math.floor((x - r - 5) / CELL), i1 = Math.floor((x + r + 5) / CELL), j0 = Math.floor((z - r - 5) / CELL), j1 = Math.floor((z + r + 5) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = GRID.get(gk(i, j)); if (a) for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; }
    return true;
  };
  const claim = addPt;
  const TREES = [];
  { const T = world.trees; for (let i = 0; i + 3 < T.length; i += 4) { const x = T[i] / 10, z = T[i + 1] / 10; addPt(x, z, 1.6); if (inBox(x, z, -20)) TREES.push([x, z]); } }
  for (const t of world._lmTrees || []) { addPt(t.x, t.z, t.kind === 'shrub' ? 0.6 : 1.4); if (t.kind !== 'shrub' && inBox(t.x, t.z, -20)) TREES.push([t.x, t.z]); }
  for (const k of Object.keys(world.props || {})) for (const p of world.props[k]) addPt(p[0] / 10, p[1] / 10, k === 'bench' ? 2.5 : k === 'bike' ? 3.5 : 1.2);
  yield;
  const S = world.street || {};
  const flatPts = (arr, n, r) => { if (arr) for (let i = 0; i + 1 < arr.length; i += n) addPt(arr[i] / 10, arr[i + 1] / 10, r); };
  flatPts(S.stops, 4, 0.8); flatPts(S.hydrants, 3, 0.9); flatPts(S.cans, 3, 0.9); flatPts(S.blades, 6, 0.8); flatPts(S.bus, 5, 4.2); flatPts(S.boxes, 3, 0.8); flatPts(S.meters, 3, 0.6);
  if (S.signals) for (const g of S.signals) addPt(g[0] / 10, g[1] / 10, 12);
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
  // doors: ARC's hero door, Irwin's door, the stadium's west gates and the State Farm Center entries stay clear
  for (const [x, z, r] of [[-750.8, 672, 6], [-626.8, 741.6, 5], [-751.4, 1145, 8], [-751.4, 1300, 8], [-676, 1222, 8], [-826, 1222, 8], [-538.5, 789.4, 5]]) addPt(x, z, r);

  function spotOK(x, z, r, { road = 0.35, bld = 1.2, pts = true, skip = null, tag = '', area = true, box = true } = {}) {
    if (box && !inBox(x, z, r)) { log.push(tag + ' box'); return false; }
    if (nearBuilding(x, z, bld + r)) { log.push(tag + ' bld ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (road !== null && !clearOfRoads(x, z, road + r, skip)) { log.push(tag + ' road ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (pts && !clearOfPts(x, z, r)) { log.push(tag + ' pts ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (area && inArea(x, z)) { log.push(tag + ' area ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    return true;
  }
  yield;
  const findSpot = (x, z, ok, reach = 6) => {
    if (ok(x, z)) return [x, z];
    for (let r = 0.75; r <= reach; r += 0.75) { const n = Math.max(6, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k / n * TAU + r; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; } }
    return null;
  };
  // the shared vegetation budget (landmark trees are capped across all modules)
  let vegLeft = 390;
  const tree = (x, z, h, kind, r = 1.6, y = 0) => { if (vegLeft <= 0 || !inBox(x, z) || !clearOfPts(x, z, r)) return false; kit.tree(x, y, z, h, kind); claim(x, z, r); TREES.push([x, z]); vegLeft--; stats.trees++; return true; };
  const shrub = (x, y, z, h, w, tint) => { if (vegLeft <= 0 || !inBox(x, z)) return; kit.shrub(x, y, z, h, w, tint); vegLeft--; stats.shrubs++; };

  // ---------------------------------------------------------------- buckets and geometry helpers
  const H = makeHall(kit);
  const G = { pave: [], sign: [] };
  const M4 = new THREE.Matrix4();
  // furniture goes in hall-kit's trim (painted, matte) and metal buckets; glass in its glass bucket
  const put = (bucket, g, col) => {
    if (col) kit.tint(g, col);
    if (bucket === 'stone' || bucket === 'paint') H.TR.g.push(g); else if (bucket === 'metal') H.MT.g.push(g); else if (bucket === 'brick') H.BR.g.push(g); else if (bucket === 'glass') H.GL.g.push(g); else G[bucket].push(g);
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
  const faceTo = (dx, dz) => Math.atan2(dx, dz);

  // ---------------------------------------------------------------- colours
  const C = {
    conc: '#bdb7aa', concDk: '#a39d91', concLt: '#cdc8bc', paint: '#eeeeea', blue: '#2b5cab', curb: '#c2bcb0', gravel: '#a49a8a',
    mulch: '#4a3a2c', soil: '#3f3328', steel: '#2d3134', steelLt: '#5d6468', wood: '#8a5d3a', woodDk: '#6e4a2f', black: '#1c1d1f',
    navy: '#13294b', orange: '#e84a27', galv: '#9aa0a3', glass: '#9fb4bd', brick: '#8a4b3d', stoneCap: '#d3c9b4', white: '#f1f0ec', yellow: '#e8c628',
  };

  // ---------------------------------------------------------------- the sign atlas (one 2048 canvas)
  const AT = 2048, cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const cx2 = cv.getContext('2d');
  const R_ = { bus: [512, 0, 768, 256], ada: [768, 0, 896, 128], adaG: [768, 128, 896, 256], pay: [896, 0, 1024, 128], pay2: [896, 128, 1024, 256],
    route: [1024, 0, 1280, 480], glow: [1280, 0, 1344, 64], tix: [1344, 0, 1856, 128], tixS: [1344, 128, 1600, 256], drumI: [1600, 128, 1728, 256],
    ad: [1856, 0, 2048, 256], ad2: [1856, 256, 2048, 512], banner: [1728, 128, 1792, 384], banner2: [1792, 128, 1856, 384], toilet: [1280, 64, 1344, 128] };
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
  const blockI = (x, y, h, col) => {   // the block I in a box h tall, centred at x
    const u = h / 12; cx2.fillStyle = col;
    cx2.fillRect(x - 4 * u, y, 8 * u, 3 * u); cx2.fillRect(x - 2 * u, y, 4 * u, 12 * u); cx2.fillRect(x - 4 * u, y + 9 * u, 8 * u, 3 * u);
  };
  {
    let [x, y, X, Y] = R_.bus;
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
    // shelter route panel (routes that serve First, Kirby and Fourth)
    [x, y, X, Y] = R_.route;
    cx2.fillStyle = '#f4f2ec'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, 70); txt('Bus routes', (x + X) / 2, y + 36, 38, '#ffffff');
    const routes = [['22', 'Illini', '#5a2d82'], ['9', 'Brown', '#7b4a2c'], ['10', 'Gold', '#c99a1c'], ['1', 'Yellow', '#e2c11f'], ['21', 'Raven', '#2b2b2b'], ['220', 'Illini', '#5a2d82']];
    routes.forEach(([n, nm, c], k) => { const yy = y + 110 + k * 54; cx2.fillStyle = c; cx2.fillRect(x + 24, yy - 21, 86, 42); txt(n, x + 67, yy, 30, '#ffffff'); txt(nm, x + 130, yy, 28, '#1b2430', '600', 'left'); });
    txt('Game days: extra service', (x + X) / 2, Y - 46, 22, '#3b4652', '500');
    for (const [r, bg, ink, l1, l2, l3] of [[R_.ad, '#13294b', '#ffffff', 'ILLINI', 'FOOTBALL', 'Saturday at noon'], [R_.ad2, '#e84a27', '#ffffff', 'ILLINI', 'HOOPS', 'Season tickets']]) {
      [x, y, X, Y] = r; cx2.fillStyle = bg; cx2.fillRect(x, y, X - x, Y - y);
      cx2.fillStyle = 'rgba(255,255,255,0.15)'; cx2.beginPath(); cx2.arc(x + 140, y + 60, 60, 0, TAU); cx2.fill();
      txt(l1, (x + X) / 2, y + 80, 34, ink, '900', 'center', 180); txt(l2, (x + X) / 2, y + 120, 32, ink, '900', 'center', 180); txt(l3, (x + X) / 2, y + 170, 18, ink, '600', 'center', 180);
    }
    [x, y, X, Y] = R_.glow; cx2.fillStyle = '#fff4dc'; cx2.fillRect(x, y, X - x, Y - y);
    // ticket booth fascia and the small window sign
    [x, y, X, Y] = R_.tix; cx2.fillStyle = C.orange; cx2.fillRect(x, y, X - x, Y - y); cx2.fillStyle = C.navy; cx2.fillRect(x, Y - 18, X - x, 18);
    txt('TICKETS', (x + X) / 2, y + 56, 70, '#ffffff', '900');
    [x, y, X, Y] = R_.tixS; cx2.fillStyle = '#f4f2ec'; cx2.fillRect(x, y, X - x, Y - y);
    txt('WILL CALL', (x + X) / 2, y + 40, 34, C.navy, '800'); txt('Window opens', (x + X) / 2, y + 80, 22, '#3b4652', '600'); txt('2 hours before kickoff', (x + X) / 2, y + 106, 20, '#3b4652', '600');
    // the white drum bin's orange block I
    [x, y, X, Y] = R_.drumI; cx2.fillStyle = '#f2f1ec'; cx2.fillRect(x, y, X - x, Y - y); blockI((x + X) / 2, y + 22, 84, C.orange);
    // light-pole banners
    for (const [r, bg, fg] of [[R_.banner, C.orange, '#ffffff'], [R_.banner2, C.navy, C.orange]]) {
      [x, y, X, Y] = r; cx2.fillStyle = bg; cx2.fillRect(x, y, X - x, Y - y);
      blockI((x + X) / 2, y + 30, 54, fg);
      cx2.save(); cx2.translate((x + X) / 2, y + 170); cx2.rotate(-Math.PI / 2); txt('ILLINOIS', 0, 0, 30, fg === C.orange ? '#ffffff' : fg, '900'); cx2.restore();
    }
    // portable toilet door
    [x, y, X, Y] = R_.toilet; cx2.fillStyle = '#e46a1c'; cx2.fillRect(x, y, X - x, Y - y); cx2.fillStyle = '#ffffff'; cx2.fillRect(x + 10, y + 8, 44, 10); cx2.fillStyle = '#2a8a3a'; cx2.fillRect(x + 40, y + 34, 12, 6);
  }
  yield;
  const atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 8;
  function face(r, w, h, x, y, z, ry, ground = false) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / AT, 1 - (r[1] + (1 - uv.getY(i)) * (r[3] - r[1])) / AT);
    if (ground) g.rotateX(-Math.PI / 2);
    xf(g, x, y, z, ry); G.sign.push(g); return g;
  }
  function glowBox(w, h, d, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, r = R_.glow;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + 8 + uv.getX(i) * (r[2] - r[0] - 16)) / AT, 1 - (r[1] + 8 + (1 - uv.getY(i)) * (r[3] - r[1] - 16)) / AT);
    G.sign.push(xf(g.translate(0, h / 2, 0), x, y, z, ry));
  }
  function glowBall(r, x, y, z) {
    const g = new THREE.SphereGeometry(r, 8, 6), uv = g.attributes.uv, q = R_.glow;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (q[0] + 8 + uv.getX(i) * (q[2] - q[0] - 16)) / AT, 1 - (q[1] + 8 + (1 - uv.getY(i)) * (q[3] - q[1] - 16)) / AT);
    G.sign.push(g.translate(x, y, z));
  }
  // lot signs (512 x 320 cells from y = 256), wayfinding faces (256 x 512, from y = 896), monument panels (512 x 128, from y = 1920)
  let lotN = 0;
  const lotFace = (name, l2) => {
    if (lotN >= 4) return null;
    const x = lotN * 512, y = 256; lotN++;
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, 512, 320);
    cx2.strokeStyle = '#ffffff'; cx2.lineWidth = 8; cx2.strokeRect(x + 12, y + 12, 488, 296);
    cx2.fillStyle = C.orange; cx2.fillRect(x + 16, y + 16, 480, 46);
    txt('UNIVERSITY OF ILLINOIS PARKING', x + 256, y + 40, 26, '#ffffff', 'bold', 'center', 470);
    txt(name, x + 256, y + 122, 84, '#ffffff', 'bold', 'center', 470);
    txt(l2, x + 256, y + 200, 32, '#ffffff', '600', 'center', 470);
    txt('Permit or pay by plate  -  Event parking rules apply', x + 256, y + 250, 21, '#c9d3e6', '500', 'center', 470);
    txt('Towing enforced', x + 256, y + 284, 21, '#c9d3e6', '500');
    return [x, y, x + 512, y + 320];
  };
  const NAVY = C.navy, ORANGE = C.orange;
  const DEST = [
    ['Memorial Stadium', -745, 895], ['State Farm Center', -751, 1222], ['Activities and Recreation Center', -750, 700], ['Grange Grove', -905, 915],
    ['Irwin Indoor Practice Facility', -594, 710], ['Smith Football Center', -580, 822], ['Lot E-14', -1091, 1200], ['Ubben Basketball Complex', -355, 1300],
    ['Atkins Tennis Center', -20, 1220], ['NCSA Petascale Computing Facility', -1263, 1337], ['Ikenberry Commons', -600, 520], ['Research Park', -1000, 1700],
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
    const list = DEST.map(([n, dx, dz]) => { const vx = dx - x, vz = dz - z, d = Math.hypot(vx, vz); return { n, d, a: Math.atan2(vx * rx + vz * rz, vx * fx + vz * fz) }; }).filter(e => e.d > 45 && e.d < 900);
    const rows = list.sort((a, b) => a.d - b.d).slice(0, 4).sort((a, b) => a.a - b.a);
    const b = { x: (faceN % 8) * 256, y: 896 + Math.floor(faceN / 8) * 512, w: 256, h: 512 }; faceN++;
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
  const panel = (l1, l2, dark = false) => {
    if (panelN >= 4) return null;
    const b = { x: panelN * 512, y: 1920, w: 512, h: 128 }; panelN++;
    cx2.fillStyle = dark ? NAVY : '#e9e3d4'; cx2.fillRect(b.x, b.y, b.w, b.h);
    cx2.strokeStyle = dark ? ORANGE : '#b3a98f'; cx2.lineWidth = 4; cx2.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
    const ink = dark ? '#ffffff' : '#1d2b45', ink2 = dark ? '#f0b49c' : '#5a4a3a';
    if (l2) { txt(l1, b.x + b.w / 2, b.y + 50, 42, ink, '800', 'center', b.w - 30); txt(l2, b.x + b.w / 2, b.y + 96, 24, ink2, '600', 'center', b.w - 30); }
    else txt(l1, b.x + b.w / 2, b.y + b.h / 2 + 2, 46, ink, '800', 'center', b.w - 30);
    return [b.x, b.y, b.x + b.w, b.y + b.h];
  };

  // ---------------------------------------------------------------- prefabs (local: front = +z, origin at the foot)
  const PRE = {};
  const pre = (name, fn) => { const L = []; fn((bucket, g, col) => { if (col) kit.tint(g, col); L.push([bucket, g]); }); PRE[name] = L; };
  function place(name, x, z, ry, y = 0) { M4.makeRotationY(ry).setPosition(x, y, z); for (const [b, g] of PRE[name]) put(b, g.clone().applyMatrix4(M4)); }
  pre('bench', (A) => {
    for (const sx of [-0.78, 0, 0.78]) {
      A('metal', bx(0.05, 0.42, 0.05, sx, 0, 0.16), '#232629'); A('metal', bx(0.05, 0.42, 0.05, sx, 0, -0.25), '#232629');
      A('metal', beamG([sx, 0.42, -0.26], [sx, 0.92, -0.35], 0.05, 0.05), '#232629');
      A('metal', bx(0.05, 0.04, 0.5, sx, 0.38, -0.04), '#232629');
    }
    for (let i = 0; i < 4; i++) A('paint', bx(1.85, 0.035, 0.095, 0, 0.42, 0.17 - i * 0.12), C.wood);
    for (let i = 0; i < 3; i++) A('paint', bx(1.85, 0.09, 0.03, 0, 0.55 + i * 0.12, -0.29 - i * 0.025), C.wood);
  });
  // the white Illini drum bin (55-gallon drum, block I on the face) with a black lid
  pre('drum', (A) => { A('paint', cy(0.3, 0.3, 0.88, 0, 0, 0, 10), '#f2f1ec'); A('paint', cy(0.31, 0.31, 0.04, 0, 0.3, 0, 10), '#dcdad3'); A('paint', cy(0.32, 0.32, 0.05, 0, 0.88, 0, 10), '#222426'); });
  pre('picnic', (A) => {
    for (let k = 0; k < 5; k++) A('paint', bx(1.9, 0.045, 0.14, 0, 0.74, -0.32 + k * 0.16), C.wood);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) A('paint', bx(1.9, 0.04, 0.14, 0, 0.44, s * (0.62 + k * 0.15)), C.woodDk);
    for (const sx of [-0.7, 0.7]) { for (const s of [-1, 1]) A('metal', beamG([sx, 0.02, s * 0.78], [sx, 0.74, s * 0.12], 0.05, 0.05), C.galv); A('metal', bx(0.05, 0.05, 1.7, sx, 0.4, 0), C.galv); }
  });
  pre('pay', (A) => {
    A('stone', bx(0.62, 0.12, 0.5, 0, 0, 0), C.conc);
    A('paint', bx(0.36, 1.1, 0.3, 0, 0.12, 0), '#2a3238'); A('paint', bx(0.46, 0.5, 0.36, 0, 1.2, 0), '#2a3238');
    A('metal', bx(0.5, 0.03, 0.42, 0, 1.7, 0), '#1c2a4a');
  });
  // tall lot light pole (11 m) with two shoebox heads
  pre('pole', (A) => {
    A('stone', cy(0.3, 0.32, 0.6, 0, 0, 0, 8), C.concLt);
    A('metal', cy(0.08, 0.12, 10.6, 0, 0.6, 0, 6), C.steelLt);
    for (const s of [-1, 1]) { A('metal', bx(0.08, 0.08, 1.1, 0, 10.9, s * 0.6), C.steelLt); A('metal', bx(0.5, 0.16, 0.7, 0, 10.84, s * 1.35), '#3b4045'); }
  });
  // globe-top lamp post (the promenade's): black fluted post, white globe (the globe itself is a glow ball)
  pre('globe', (A) => { A('metal', cy(0.14, 0.16, 0.5, 0, 0, 0, 8), C.black); A('metal', cy(0.06, 0.08, 3.4, 0, 0.5, 0, 6), C.black); A('metal', cy(0.12, 0.08, 0.18, 0, 3.9, 0, 8), C.black); });
  // MTD shelter: 3.9 m wide, 1.6 deep, open to +z
  pre('shelter', (A) => {
    const FR = '#2c3338';
    for (const [x, z] of [[-1.85, -0.7], [1.85, -0.7], [-1.85, 0.62], [1.85, 0.62]]) A('metal', bx(0.08, 2.42, 0.08, x, 0, z), FR);
    A('metal', bx(4.05, 0.1, 1.85, 0, 2.42, -0.04), FR);
    A('metal', bx(4.1, 0.2, 0.06, 0, 2.36, 0.88), C.navy);
    A('glass', bx(3.6, 1.9, 0.02, 0, 0.3, -0.7), '#4f6670'); A('glass', bx(0.02, 1.9, 1.1, -1.85, 0.3, -0.12), '#4f6670');
    A('metal', bx(3.7, 0.06, 0.06, 0, 0.3, -0.7), FR); A('metal', bx(3.7, 0.06, 0.06, 0, 2.2, -0.7), FR);
    A('metal', bx(0.1, 1.9, 1.16, 1.85, 0.3, -0.12), FR);
    A('metal', bx(2.2, 0.05, 0.36, -0.3, 0.46, -0.45), C.galv); A('metal', bx(0.05, 0.46, 0.3, -1.3, 0, -0.45), FR); A('metal', bx(0.05, 0.46, 0.3, 0.7, 0, -0.45), FR);
  });
  pre('lotsign', (A) => { for (const sx of [-0.62, 0.62]) A('metal', bx(0.07, 2.1, 0.07, sx, 0, -0.04), C.galv); A('metal', bx(1.56, 1.0, 0.04, 0, 1.02, -0.06), '#20262b'); });
  pre('wayfind', (A) => {
    for (const s of [-1, 1]) { A('metal', bx(0.07, 2.35, 0.07, s * 0.33, 0, 0), '#2a2d31'); A('metal', bx(0.11, 0.06, 0.11, s * 0.33, 2.35, 0), '#2a2d31'); }
    A('metal', bx(0.74, 1.26, 0.05, 0, 0.98, 0), NAVY); A('metal', bx(0.78, 0.04, 0.07, 0, 2.24, 0), '#2a2d31');
    A('stone', bx(0.95, 0.05, 0.3, 0, 0, 0), '#a29c90');
  });
  // monument sign: brick base and piers, limestone cap, a panel face (atlas)
  pre('monument', (A) => {
    A('stone', bx(4.4, 0.2, 0.9, 0, 0, 0), C.concDk);
    A('brick', bx(4.1, 1.25, 0.6, 0, 0.2, 0), '#7a3a2b');
    for (const s of [-1, 1]) { A('brick', bx(0.6, 1.7, 0.72, s * 2.05, 0.2, 0), '#7a3a2b'); A('stone', bx(0.74, 0.14, 0.86, s * 2.05, 1.9, 0), C.stoneCap); }
    A('stone', bx(3.6, 0.1, 0.7, 0, 1.45, 0), C.stoneCap);
    A('stone', bx(3.3, 0.86, 0.05, 0, 0.5, 0.31), '#ddd5c2');
  });
  // ticket booth: 2.6 x 1.8 white kiosk, windows on the front, flat roof with an orange fascia (atlas)
  pre('booth', (A) => {
    A('stone', bx(3.0, 0.12, 2.2, 0, 0, 0), C.concLt);
    A('paint', bx(2.6, 1.0, 1.8, 0, 0.12, 0), C.white);
    A('paint', bx(0.12, 1.3, 1.8, -1.24, 1.12, 0), C.white); A('paint', bx(0.12, 1.3, 1.8, 1.24, 1.12, 0), C.white); A('paint', bx(2.6, 1.3, 0.12, 0, 1.12, -0.84), C.white);
    A('glass', bx(2.36, 1.2, 0.03, 0, 1.15, 0.86), '#3b5260'); A('metal', bx(0.06, 1.3, 0.06, 0, 1.12, 0.88), '#8f9497');
    A('paint', bx(2.4, 0.06, 0.32, 0, 1.12, 1.0), '#dcdad3');
    A('paint', bx(3.0, 0.42, 2.2, 0, 2.42, 0), C.orange); A('paint', bx(3.04, 0.06, 2.24, 0, 2.84, 0), C.navy);
  });
  // a bank of portable toilets (one unit; placed in rows)
  pre('toilet', (A) => {
    A('paint', bx(1.1, 2.15, 1.15, 0, 0, 0), '#e46a1c'); A('paint', bx(1.16, 0.12, 1.2, 0, 2.15, 0), '#f2f1ec'); A('paint', cy(0.32, 0.4, 0.14, 0, 2.27, 0, 8), '#f2f1ec');
    A('paint', bx(0.9, 1.9, 0.03, 0, 0.1, 0.58), '#cf5c14');
  });
  // white pop-up tent (3 x 3 m, peaked roof, legs)
  pre('tent', (A) => {
    for (const [x, z] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]) A('metal', bx(0.05, 2.2, 0.05, x, 0, z), '#c9cccd');
    A('paint', bx(3.0, 0.22, 0.02, 0, 2.0, 1.5), C.white); A('paint', bx(3.0, 0.22, 0.02, 0, 2.0, -1.5), C.white); A('paint', bx(0.02, 0.22, 3.0, 1.5, 2.0, 0), C.white); A('paint', bx(0.02, 0.22, 3.0, -1.5, 2.0, 0), C.white);
    const g = new THREE.ConeGeometry(2.13, 0.8, 4, 1, true); g.rotateY(Math.PI / 4); g.translate(0, 2.62, 0); A('paint', g, '#f4f3ef');
    const u = new THREE.ConeGeometry(2.1, 0.78, 4, 1, true); u.rotateY(Math.PI / 4); u.rotateX(Math.PI); u.translate(0, 2.61, 0); u.scale(1, 1, 1); A('paint', u, '#d9d8d2');
  });
  pre('bollard', (A) => { A('paint', cy(0.11, 0.11, 0.95, 0, 0, 0, 8), '#2b2d30'); A('paint', cy(0.115, 0.115, 0.06, 0, 0.72, 0, 8), '#d8d6cf'); });
  yield;

  // ---------------------------------------------------------------- placement wrappers (validate, draw, collide)
  const carSpots = [];
  const SEATS = [];
  function bench(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.05, { ...opt, tag: 'bench' })) return false;
    place('bench', x, z, ry);
    kit.collideBox(x - Math.sin(ry) * 0.05, z - Math.cos(ry) * 0.05, 1.85, 0.6, -ry, 0.95);
    SEATS.push([x - Math.sin(ry) * 0.04, z - Math.cos(ry) * 0.04]);
    claim(x, z, 1.1); stats.benches++; return true;
  }
  function drum(x, z, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.4, { ...opt, tag: 'drum' })) return false;
    place('drum', x, z, 0);
    const ry = opt.ry || 0;
    face(R_.drumI, 0.36, 0.36, x + Math.sin(ry) * 0.305, 0.5, z + Math.cos(ry) * 0.305, ry);
    kit.collideCircle(x, z, 0.32, 0.95); claim(x, z, 0.45); stats.bins++; return true;
  }
  function picnic(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.3, { ...opt, tag: 'picnic' })) return false;
    place('picnic', x, z, ry); kit.collideBox(x, z, 1.95, 1.7, -ry, 0.78); claim(x, z, 1.5); stats.tables++; return true;
  }
  function pole(x, z, ry, y = 0, banner = 0) {
    place('pole', x, z, ry, y);
    const dx = Math.sin(ry), dz = Math.cos(ry);
    glowBox(0.46, 0.03, 0.66, x + dx * 1.35, y + 10.8, z + dz * 1.35, ry); glowBox(0.46, 0.03, 0.66, x - dx * 1.35, y + 10.8, z - dz * 1.35, ry);
    if (banner) {   // a pair of vertical banners on arms, one each side of the pole
      const r = banner === 1 ? R_.banner : R_.banner2, ex = Math.cos(ry), ez = -Math.sin(ry);
      put('metal', beamG([x, y + 7.6, z], [x + ex * 0.75, y + 7.6, z + ez * 0.75], 0.04, 0.04), C.steelLt);
      put('metal', beamG([x, y + 4.4, z], [x + ex * 0.75, y + 4.4, z + ez * 0.75], 0.04, 0.04), C.steelLt);
      face(r, 0.6, 3.1, x + ex * 0.45, y + 6.0, z + ez * 0.45, ry); face(r, 0.6, 3.1, x + ex * 0.45, y + 6.0, z + ez * 0.45, ry + Math.PI);
    }
    kit.collideCircle(x, z, 0.32, y + 10); claim(x, z, 1.0); stats.poles++;
  }
  const pad = (x, z, w, d, ry, col = C.conc, y = 0.03) => flat('pave', x, z, w, d, -ry, y, col);

  // ---------------------------------------------------------------- 1. surface lots
  // kind: big (open commuter field, light poles, no wheel stops), sfc (event lots, tree-lined islands), small
  const LOTS = [
    { at: [-1091, 1168], kind: 'big', name: 'LOT E-14', l2: 'Commuter and event parking', fill: 0.42, tree: 'locust', key: 'e14n' },
    { at: [-1090, 1351], kind: 'big', name: 'LOT E-14', l2: 'Commuter and event parking', fill: 0.22, tree: 'locust', key: 'e14s' },
    { at: [-842, 1106], kind: 'sfc', name: 'LOT C', l2: 'State Farm Center  -  Northwest', fill: 0.14, tree: 'maple', key: 'nw' },
    { at: [-602, 1108], kind: 'sfc', name: 'LOT D', l2: 'State Farm Center  -  Northeast', fill: 0.12, tree: 'oak', key: 'ne' },
    { at: [-857, 1347], kind: 'sfc', name: '', fill: 0.08, tree: 'locust', key: 'sw' },
    { at: [-612, 1355], kind: 'sfc', name: '', fill: 0.07, tree: 'maple', key: 'se' },
    { at: [-910, 752], kind: 'small', fill: 0.62, tree: 'orn', key: 'arcw' },
    { at: [-902, 810], kind: 'small', fill: 0.55, tree: 'orn', key: 'arcs' },
    { at: [-547, 715], kind: 'small', fill: 0.5, tree: 'orn', key: 'irwin' },
    { at: [-741, 1131], kind: 'small', fill: 0.3, tree: 'orn', key: 'sfcn' },
    { at: [-823, 999], kind: 'small', fill: 0.45, tree: 'orn', key: 'e36' },
    { at: [-667, 998], kind: 'small', fill: 0.45, tree: 'orn', key: 'e35' },
    { at: [-1113, 971], kind: 'small', fill: 0.35, tree: 'orn', key: 'terr' },
  ];
  const STALL_W = 2.7, STALL_D = 5.3;
  const stallSpots = [];
  let lotVeg = 230;
  const lotSignAt = [];
  for (const L of LOTS) {
    const ring = findArea('parking', L.at[0], L.at[1]);
    if (!ring) { log.push('lot missing ' + L.at); continue; }
    yield;
    const big = L.kind === 'big', sfc = L.kind === 'sfc';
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
    const occ = new Set(), key = (x, z) => Math.round(x * 2) * 1000003 + Math.round(z * 2), ok_ = (x, z) => !occ.has(key(x, z)), mark = (x, z) => occ.add(key(x, z));
    const aisleClear = (x, z, self) => { for (const A of aisles) { const d = segD(x, z, A.a, A.b) - A.hw; if (A === self ? d < -0.05 : d < 0.25) return false; } return true; };
    const aisleRoads = new Set(aisles.map(A => A.R));
    const rows = [];
    for (const A of aisles) for (const side of [1, -1]) {
      const nx = -A.dz * side, nz = A.dx * side;
      let row = null;
      for (let s = 0.6 + STALL_W / 2; s <= A.L - STALL_W / 2 - 0.3; s += STALL_W) {
        const px = A.a[0] + A.dx * s, pz = A.a[1] + A.dz * s;
        const o0 = A.hw + 0.05, o1 = o0 + STALL_D;
        const samp = [];
        for (const u of [-1.25, 0, 1.25]) for (const o of [o0 + 0.2, (o0 + o1) / 2, o1 - 0.1]) samp.push([px + A.dx * u + nx * o, pz + A.dz * u + nz * o]);
        const [mx, mz] = [px + nx * (o0 + o1) / 2, pz + nz * (o0 + o1) / 2];
        const good = samp.every(([x, z]) => inLot(x, z, 0.15) && ok_(x, z) && aisleClear(x, z, A)) && inBox(mx, mz, 3) && !nearBuilding(mx, mz, 3.4) && clearOfRoads(mx, mz, 2.6, aisleRoads) && clearOfPts(mx, mz, 1.2);
        if (!good) { if (row) { rows.push(row); row = null; } continue; }
        for (let u = -1.0; u <= 1.0 + 1e-6; u += 0.5) for (let o = o0 + 0.25; o <= o1 - 0.2 + 1e-6; o += 0.5) mark(px + A.dx * u + nx * o, pz + A.dz * u + nz * o);
        if (!row) row = { A, nx, nz, o0, o1, st: [] };
        row.st.push(s);
      }
      if (row) rows.push(row);
      yield;
    }
    let firstIsland = true, isl = 0, adaLeft = big ? 4 : 2, adaRow = true;
    rows.sort((p, q) => q.st.length - p.st.length);
    for (const row of rows) {
      const { A, nx, nz, o0, o1, st } = row;
      const ang = Math.atan2(nz, nx);
      const isIsland = new Set();
      if (st.length >= 6) { isIsland.add(0); isIsland.add(st.length - 1); }
      if (sfc) { for (let k = 9; k < st.length - 4; k += 9) isIsland.add(k); }
      else if (st.length >= 24) isIsland.add(Math.floor(st.length / 2));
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
          const wantTree = sfc ? true : big ? (isl % 3 === 0) : (isl % 2 === 0 || st.length < 10);
          if (wantTree && lotVeg-- > 0) treed = tree(cx, cz, L.tree === 'orn' ? 6.5 : 9 + (isl % 3), L.tree, 1.0, 0.15);
          if (!treed && (!sfc || isl % 2 === 0)) { const [qx, qz] = P(s, o0 + 1.8); pole(qx, qz, Math.atan2(A.dx, A.dz), 0.15, sfc ? 1 + (isl % 2) : 0); }
          else if (treed && isl % 3 === 1) { const [a, b] = P(s - 0.5, o0 + 1.0); shrub(a, 0.15, b, 0.6, 0.9); }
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
        // in the big lots the cars cluster toward the bus stop and the street (people park nearest the shelter first)
        stallSpots.push({ x: scx, z: scz, ang, lot: L });
        linesAt.add(Math.round((s - STALL_W / 2) * 10)); linesAt.add(Math.round((s + STALL_W / 2) * 10));
        if (L.kind === 'small') { const [wx, wz] = P(s, o1 - 0.55); put('stone', kit.box(1.8, 0.13, 0.22, wx, 0.02, wz, -ang + Math.PI / 2), C.concLt); }
        if (adaHere && adaLeft > 0 && k >= adaK0) {
          const [cx, cz] = P(s, (o0 + o1) / 2);
          flat('pave', cx, cz, STALL_D - 0.2, STALL_W - 0.15, ang, 0.034, C.blue);
          face(R_.adaG, 1.3, 1.3, cx - nx * 0.6, 0.056, cz - nz * 0.6, Math.atan2(nx, nz) + Math.PI, true);
          const [sx, sz] = P(s, o1 + 0.25);
          put('metal', cy(0.03, 0.03, 2.0, sx, 0, sz, 6), C.galv);
          face(R_.ada, 0.3, 0.3, sx - nx * 0.04, 1.8, sz - nz * 0.04, Math.atan2(-nx, -nz));
          kit.collideCircle(sx, sz, 0.08, 2);
          stallSpots[stallSpots.length - 1].empty = true;
          adaLeft--;
        }
      });
      for (const sk of linesAt) { const s = sk / 10, [cx, cz] = P(s, (o0 + 0.35 + o1) / 2); flat('pave', cx, cz, o1 - o0 - 0.35, 0.1, ang, 0.036, C.paint); }
      // light poles along the long rows of the open lots (the head of the stall row, every ~16 stalls)
      if (big && st.length > 20 && (A.dz > 0.5 || A.dz < -0.5) && nx < 0) {
        for (let k = 8; k < st.length - 6; k += 16) { const [qx, qz] = P(st[k] + STALL_W / 2, o1 + 1.0); if (inLot(qx, qz, 0.5) && clearOfPts(qx, qz, 1.5) && aisleClear(qx, qz, null)) pole(qx, qz, Math.atan2(A.dx, A.dz), 0, 0); }
      }
      yield;
    }
    if (rows.length && L.name) {
      let best = null;
      for (const A of aisles) for (const [p, s] of [[A.a, -1], [A.b, 1]]) {
        const d = pathD(p[0], p[1], R => R.cls <= 1);
        if (d < 16 && (!best || d < best.d)) best = { d, p, A, s };
      }
      if (best) lotSignAt.push({ ...best, L });
    }
  }
  yield;
  // fill the stalls: E-14 fills from the bus-stop end, the State Farm Center lots stay thin on a weekday
  {
    const pool = stallSpots.filter(s => !s.empty);
    const hsh = (s) => { let h = Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453; return h - Math.floor(h); };
    const want = (s) => {
      let p = s.lot.fill;
      if (s.lot.key === 'e14n') p *= 0.3 + 1.6 * Math.max(0, 1 - Math.hypot(s.x + 1138, s.z - 1290) / 260);
      if (s.lot.kind === 'sfc') p *= 0.4 + 1.2 * Math.max(0, 1 - Math.hypot(s.x + 751, s.z - 1222) / 170);
      return p;
    };
    let W = 0; for (const s of pool) W += want(s);
    const scale = Math.min(1, 170 / Math.max(1, W));   // about 170 cars in all (each is ~450 triangles)
    for (const s of pool) if (hsh(s) < want(s) * scale) carSpots.push({ x: s.x, z: s.z, ang: s.ang });
  }
  yield;
  for (const { p, A, s, L } of lotSignAt) {
    for (const side of [1, -1]) {
      const ex = p[0] - A.dx * s * 4.0 + (-A.dz) * side * (A.hw + 1.3), ez = p[1] - A.dz * s * 4.0 + A.dx * side * (A.hw + 1.3);
      const ry = Math.atan2(A.dx * s, A.dz * s);
      if (!spotOK(ex, ez, 0.9, { tag: 'lotsign', road: 0.15, skip: new Set([A.R]), area: false }) || roadD(ex, ez, A.R) < 0.4) continue;
      const fr = lotFace(L.name, L.l2); if (!fr) break;
      place('lotsign', ex, ez, ry);
      face(fr, 1.5, 0.94, ex, 1.52, ez, ry);
      kit.collideBox(ex, ez, 1.4, 0.2, -ry, 2.1); claim(ex, ez, 1.0); stats.signs++;
      break;
    }
  }
  yield;

  // ---------------------------------------------------------------- 2. MTD shelters at the stops the map leaves bare
  {
    const WANT = ['Lot E-14', 'Kirby & First', 'First & St. Mary\'s Rd.', 'Fourth & Kirby', 'Kirby & Oak'];
    const hiH = (n) => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
    const h2 = (a, b) => hiH((a | 0) * 7919 + (b | 0) * 104729 + 17);
    const B = S.bus || [], names = S.names || [];
    const done = new Set();
    for (let i = 0; i + 4 < B.length; i += 5) {
      const x = B[i] / 10, z = B[i + 1] / 10; if (!inBox(x, z, 4)) continue;
      const flags = B[i + 3], nm = names[B[i + 4]] || '';
      if (!WANT.includes(nm)) continue;
      const hasShelter = (flags & 1) || (flags === 0 && h2(i, 5) < 0.25), hasBench = !hasShelter && ((flags & 2) || h2(i, 7) < 0.4);
      if (hasShelter || hasBench) continue;
      // one shelter per side of a street at a stop name (First & St. Mary's has three flags)
      const a = B[i + 2] / 1000, ux = Math.cos(a), uz = Math.sin(a), ry = faceTo(ux, uz);
      const dkey = nm + Math.round(ux) + ',' + Math.round(uz); if (done.has(dkey)) continue;
      let face0 = null, fd = 1e9;
      for (const R of ROADS) { if (R.cls > 1 || !near(R, x, z, 12)) continue; const d = roadD(x, z, R); if (d < fd) { fd = d; face0 = R; } }
      const own = new Set(ROADS.filter(R => R.cls <= 1 && face0 && (R === face0 || (R.nm >= 0 && R.nm === face0.nm)) && near(R, x, z, 12)));
      let ok = null, vx = x, vz = z;
      for (let back = 0.7; back <= 9.1 && !ok; back += 0.3) for (const side of [0, 1.5, -1.5, 3, -3]) {
        const sx = x - ux * back - uz * side, sz = z - uz * back + ux * side;
        const corners = [[-2.05, -0.95], [2.05, -0.95], [-2.05, 0.95], [2.05, 0.95], [0, 0], [-1, -0.95], [1, -0.95], [-1, 0.95], [1, 0.95]].map(([u, v]) => [sx + Math.cos(ry) * u + Math.sin(ry) * v, sz - Math.sin(ry) * u + Math.cos(ry) * v]);
        if (corners.every(([cx, cz]) => clearOfRoads(cx, cz, 0.3, null, 2) && clearOfRoads(cx, cz, 3.5, own, 1) && clearOfRoads(cx, cz, 0.2, null, 5) && !nearBuilding(cx, cz, 0.8) && !inArea(cx, cz, 'parking'))) { ok = [sx, sz]; vx = x - uz * side; vz = z + ux * side; break; }
      }
      if (!ok || (S.signals || []).some(g => Math.hypot(g[0] / 10 - ok[0], g[1] / 10 - ok[1]) < 16)) { log.push('shelter ' + nm + ' ' + x + ',' + z); continue; }
      done.add(dkey);
      const [sx, sz] = ok;
      pad(sx, sz, 4.6, 2.4, ry, C.concLt, 0.032);
      { const L = Math.hypot(vx - sx, vz - sz); if (L > 1.3) flat('pave', (vx + sx) / 2 + ux * 0.6, (vz + sz) / 2 + uz * 0.6, L - 0.2, 2.2, Math.atan2(uz, ux), 0.031, C.concLt); }
      place('shelter', sx, sz, ry);
      const ex = Math.cos(ry), ez = -Math.sin(ry);
      face(R_.route, 1.0, 1.25, sx + ex * 1.79 - Math.sin(ry) * 0.12, 1.35, sz + ez * 1.79 - Math.cos(ry) * 0.12, ry - Math.PI / 2);
      face(R_.route, 1.0, 1.25, sx + ex * 1.91 - Math.sin(ry) * 0.12, 1.35, sz + ez * 1.91 - Math.cos(ry) * 0.12, ry + Math.PI / 2);
      face(stats.shelters % 2 ? R_.ad2 : R_.ad, 1.0, 1.35, sx + ex * 0.9 - Math.sin(ry) * 0.74, 1.25, sz + ez * 0.9 - Math.cos(ry) * 0.74, ry + Math.PI);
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

  // ---------------------------------------------------------------- 3. the stadium's west promenade and Grange Grove
  // the promenade: concrete from the terrace stairs at the wall (x -853) out to the fence line; scored every 3 m
  const PX0 = -868.5, PX1 = -853.2, PZ0 = 812, PZ1 = 973, FX = -869.6;
  {
    flatPoly('pave', [[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ1]], 0.034, '#b3ada2');
    for (let z = PZ0 + 3; z < PZ1 - 1; z += 3) flat('pave', (PX0 + PX1) / 2, z, PX1 - PX0, 0.05, 0, 0.037, '#97928a');
    flat('pave', (PX0 + PX1) / 2, (PZ0 + PZ1) / 2, 0.05, PZ1 - PZ0, 0, 0.037, '#a9a49a');
    // gravel strip outside the fence
    flatPoly('pave', [[FX - 3.2, PZ0 + 2], [FX - 0.1, PZ0 + 2], [FX - 0.1, PZ1 - 2], [FX - 3.2, PZ1 - 2]], 0.032, C.gravel);
    // the fence: black steel pickets on posts, gaps where walks cross and at the Grange statue's axis
    const gaps = [[889.5, 895.5], [PZ0, PZ0 + 6], [PZ1 - 6, PZ1]];
    for (const R of ROADS) { if (R.cls < 3 || R.cls === 6) continue; for (let z = PZ0; z < PZ1; z += 1) if (roadD(FX, z, R) < 0.6) gaps.push([z - 2.2, z + 2.2]); }
    yield;
    for (let z = PZ0 + 34; z < PZ1 - 20; z += 38) gaps.push([z, z + 4.5]);   // gates opposite the stadium doors
    const open = (z) => gaps.some(([a, b]) => z > a && z < b);
    let z = PZ0 + 6;
    while (z < PZ1 - 6) {
      if (open(z + 0.5)) { z += 0.5; continue; }
      let e = z; while (e < PZ1 - 6 && !open(e + 0.5) && e - z < 2.4) e += 0.5;
      if (e - z < 0.9) { z = e + 0.5; continue; }
      put('metal', bx(0.07, 1.45, 0.07, FX, 0, z), C.black); put('metal', bx(0.07, 1.45, 0.07, FX, 0, e), C.black);
      for (const y of [0.15, 1.3]) put('metal', bx(0.04, 0.05, e - z, FX, y, (z + e) / 2), C.black);
      for (let q = z + 0.15; q < e - 0.05; q += 0.15) put('metal', new THREE.CylinderGeometry(0.016, 0.016, 1.3, 4, 1, true).translate(FX, 0.75, q), C.black);
      kit.collideBox(FX, (z + e) / 2, 0.12, e - z, 0, 1.45);
      z = e;
      yield;
    }
    // globe lamps along the outside of the fence (every 24 m), white I drums and a bank of portable toilets
    for (let zz = PZ0 + 14; zz < PZ1 - 8; zz += 24) { const lx = FX - 1.6; if (!clearOfPts(lx, zz, 0.6)) continue; place('globe', lx, zz, 0); glowBall(0.3, lx, 4.32, zz); kit.collideCircle(lx, zz, 0.18, 4); claim(lx, zz, 0.8); }
    for (const zz of [826, 852, 878, 906, 931, 958]) drum(PX0 + 1.0, zz, { ry: -Math.PI / 2, force: true });
    for (const zz of [844, 869, 918, 946]) drum(PX1 - 1.2, zz, { ry: Math.PI / 2, force: true });
    for (let k = 0; k < 5; k++) { const tz = 956 + k * 1.25; place('toilet', PX1 - 3.0, tz, Math.PI / 2 * -1); face(R_.toilet, 0.5, 0.5, PX1 - 3.0 - 0.6, 1.95, tz, -Math.PI / 2); }
    kit.collideBox(PX1 - 3.0, 956 + 2.5, 1.2, 6.4, 0, 2.3);
    // pop-up tents and their tables on the grove side of the fence (the photo: two white canopies by the fence)
    for (const [tx, tz] of [[FX - 7, 838], [FX - 7, 862], [FX - 7, 921], [FX - 7, 948]]) {
      if (!spotOK(tx, tz, 2.0, { tag: 'tent', road: 0.4, area: false })) continue;
      place('tent', tx, tz, 0); for (const [lx, lz] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]) kit.collideCircle(tx + lx, tz + lz, 0.06, 2.2);
      put('paint', bx(1.8, 0.05, 0.75, tx, 0.72, tz), C.white); put('metal', bx(1.7, 0.7, 0.05, tx, 0.02, tz), '#7d8184');
      claim(tx, tz, 2.4);
    }
    // ticket booth at the north-west gate
    {
      const tx = -876, tz = 818; if (spotOK(tx, tz, 1.8, { tag: 'booth', road: 0.4, area: false })) {
        place('booth', tx, tz, Math.PI / 2 * -1); face(R_.tix, 2.9, 0.4, tx - 1.11, 2.63, tz, -Math.PI / 2);
        face(R_.tixS, 0.9, 0.45, tx - 0.92, 1.95, tz + 0.72, -Math.PI / 2);
        kit.collideBox(tx, tz, 2.0, 2.8, 0, 2.9); claim(tx, tz, 2.2);
      }
    }
  }
  yield;
  // Grange Grove: tree clumps along First Street and the north and south edges (the middle lawn stays open)
  const walkFilt = (R) => R.cls >= 3 && R.cls !== 8;
  {
    const treeOK = (x, z, sp) => pathD(x, z, walkFilt) > 2.4 && clearOfRoads(x, z, 4, null, 2) && !nearBuilding(x, z, 4.8) && !inArea(x, z) && clearOfPts(x, z, 2.6) && TREES.every(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 > sp * sp);
    const belts = [
      [-952, -942, 826, 1008, 11, ['oak', 'maple', 'elm']],     // First Street side of the grove
      [-935, -878, 826, 840, 13, ['maple', 'locust']],          // north edge
      [-935, -878, 995, 1008, 12, ['oak', 'locust']],           // south edge, toward Kirby
      [-905, -888, 860, 880, 9, ['maple']],                     // a shade clump north of the axis walk
      [-912, -894, 912, 932, 9, ['oak']],                       // and one south of it
    ];
    for (const [x0, x1, z0, z1, sp, kinds] of belts) {
      let k = 0;
      for (let z = z0; z <= z1; z += sp) for (let x = x0 + (Math.round((z - z0) / sp) % 2) * sp / 2; x <= x1; x += sp) {
        const px = x + (rnd() - 0.5) * 2.4, pz = z + (rnd() - 0.5) * 2.4;
        if (!treeOK(px, pz, sp * 0.75)) continue;
        const kind = kinds[k++ % kinds.length];
        tree(px, pz, kind === 'oak' ? 14 + rnd() * 3 : kind === 'elm' ? 15 + rnd() * 2 : 11 + rnd() * 3, kind, 2.4);
      }
    }
    // picnic tables under the clumps and bins by the axis walk
    for (const [x, z, ry] of [[-896, 868, 0.3], [-899, 876, -0.2], [-903, 920, 0.1], [-898, 927, 1.2], [-930, 1000, 0.4], [-918, 1002, -0.3]]) {
      const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.3, { tag: 'picnic', road: 0.6, bld: 2.5 }), 4);
      if (p) picnic(p[0], p[1], ry, { force: true });
    }
    for (const [x, z] of [[-920, 889.4], [-900, 895.0], [-940, 895.0]]) drum(x, z, { road: 0.2, ry: x < -930 ? Math.PI : 0 });
  }
  yield;

  // ---------------------------------------------------------------- 4. monuments, wayfinding, ticket booth on Kirby
  function monument(l1, l2, x, z, ry, dark) {
    const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 2.2, { tag: 'mon ' + l1, road: 0.25, bld: 2.5, area: false }), 9);
    if (!p) return false;
    const pr = panel(l1, l2, dark); if (!pr) return false;
    const [px, pz] = p;
    place('monument', px, pz, ry);
    face(pr, 3.2, 0.8, px + Math.sin(ry) * 0.34, 0.93, pz + Math.cos(ry) * 0.34, ry);
    pad(px - Math.sin(ry) * 0.2, pz - Math.cos(ry) * 0.2, 6.0, 2.6, ry, C.mulch, 0.035);
    shrub(px + Math.cos(ry) * 2.8, 0.04, pz - Math.sin(ry) * 2.8, 0.75, 1.0); shrub(px - Math.cos(ry) * 2.8, 0.04, pz + Math.sin(ry) * 2.8, 0.75, 1.0);
    kit.collideBox(px, pz, 4.4, 0.9, -ry, 2.0); claim(px, pz, 3.0); stats.signs++;
    return true;
  }
  monument('GRANGE GROVE', 'Memorial Stadium tailgating', -953, 870, -Math.PI / 2);
  monument('STATE FARM CENTER', 'University of Illinois', -950, 1150, -Math.PI / 2, true);
  monument('STATE FARM CENTER', 'University of Illinois', -770, 1040, Math.PI, true);
  monument('MEMORIAL STADIUM', 'Gies Memorial Stadium  -  1923', -870, 1008, Math.PI);
  yield;

  function wayfind(title, x, z, nx, nz) {
    const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 0.6, { tag: 'way', road: 0.5, bld: 2.0, area: false }) && pathD(px, pz) < 3.5, 6);
    if (!p) return false;
    const [px, pz] = p, ry = faceTo(nx, nz);
    const fb = signFace(title, px, pz, nx, nz), bb = signFace(title, px, pz, -nx, -nz);
    if (!fb || !bb) return false;
    place('wayfind', px, pz, ry);
    face(fb, 0.7, 1.22, px + nx * 0.027, 1.61, pz + nz * 0.027, ry);
    face(bb, 0.7, 1.22, px - nx * 0.027, 1.61, pz - nz * 0.027, ry + Math.PI);
    kit.collideBox(px, pz, 0.8, 0.18, -ry, 2.4); claim(px, pz, 1.2); stats.signs++;
    return true;
  }
  wayfind('GRANGE GROVE', -957, 900, -1, 0);
  wayfind('KIRBY AVENUE', -935, 1014, 0, 1);
  wayfind('STATE FARM CENTER', -790, 1040, 0, -1);
  wayfind('STATE FARM CENTER', -955, 1180, -1, 0);
  wayfind('LOT E-14', -980, 1300, 1, 0);
  wayfind('FOURTH STREET', -536, 1000, 1, 0);
  yield;
  // the south gate: a ticket booth on the walk by the video board, benches and drums along Kirby's north walk
  {
    const tx = -760, tz = 1009;
    if (spotOK(tx, tz, 1.8, { tag: 'booth2', road: 0.3, area: false })) {
      place('booth', tx, tz, 0); face(R_.tix, 2.9, 0.4, tx, 2.63, tz + 1.11, 0);
      face(R_.tixS, 0.9, 0.45, tx + 0.72, 1.95, tz + 0.92, 0);
      kit.collideBox(tx, tz, 2.8, 2.0, 0, 2.9); claim(tx, tz, 2.2);
    }
    for (const [x, z] of [[-720, 1012.5], [-700, 1012], [-800, 1013.5], [-660, 1011]]) { const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.05, { tag: 'kb', road: 0.3, bld: 2 }), 2); if (p) { bench(p[0], p[1], 0, { force: true }); drum(p[0] + 1.6, p[1] - 0.1, { road: 0.2 }); } }
  }
  yield;

  // ---------------------------------------------------------------- 5. the State Farm Center approaches
  {
    const CX = -751.4, CZ = 1222.6;
    // benches facing the building on the plaza rim (radius ~70 m, where the plaza paving ends), bollards at the drop-offs
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU + 0.2, x = CX + Math.cos(a) * 86, z = CZ + Math.sin(a) * 86, ry = faceTo(CX - x, CZ - z);
      const p = findSpot(x, z, (px, pz) => spotOK(px, pz, 1.05, { tag: 'sfcb', road: 0.5, bld: 3, area: false }) && !inArea(px, pz, 'parking'), 3);
      if (p) { bench(p[0], p[1], ry, { force: true }); if (k % 2) drum(p[0] + Math.cos(a + Math.PI / 2) * 1.6, p[1] + Math.sin(a + Math.PI / 2) * 1.6, { road: 0.2, area: false }); }
    }
    yield;
    // a ring of trees on the lawns round the building (the drone photo: a dense ring between the lots and the plaza)
    let n = 0;
    for (let k = 0; k < 40 && n < 30; k++) {
      const a = k / 40 * TAU, r = 93 + (k % 3) * 4, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      const p = findSpot(x, z, (px, pz) => pathD(px, pz, walkFilt) > 2.5 && clearOfRoads(px, pz, 3.5, null, 2) && !inArea(px, pz) && !nearBuilding(px, pz, 4) && clearOfPts(px, pz, 2.5), 4);
      if (p && tree(p[0], p[1], 11 + rnd() * 4, k % 2 ? 'maple' : 'oak', 3.0)) n++;
    }
    yield;
    // clipped shrub beds along the lawn edges by the drives (Commons photos: low hedges in mulch beds on the curves)
    let beds = 0;
    for (let k = 0; k < 24 && beds < 8; k++) {
      const a0 = k / 24 * TAU + 0.13, r = 88;
      const pts = []; for (let j = 0; j < 5; j++) { const a = a0 + j * 0.035; pts.push([CX + Math.cos(a) * r, CZ + Math.sin(a) * r]); }
      if (!pts.every(([x, z]) => inBox(x, z, 2) && pathD(x, z, walkFilt) > 1.6 && clearOfRoads(x, z, 1.8, null, 2) && !inArea(x, z) && !nearBuilding(x, z, 2) && clearOfPts(x, z, 1.4))) continue;
      for (let j = 0; j + 1 < pts.length; j++) { const [ax, az] = pts[j], [bx2, bz2] = pts[j + 1]; flat('pave', (ax + bx2) / 2, (az + bz2) / 2, Math.hypot(bx2 - ax, bz2 - az) + 0.4, 1.6, Math.atan2(bz2 - az, bx2 - ax), 0.035, C.mulch); }
      for (const [x, z] of pts) { shrub(x, 0.03, z, 0.85, 1.5, [0.85, 0.95, 0.85]); claim(x, z, 1.2); }
      beds++;
    }
  }
  yield;

  // ---------------------------------------------------------------- 6. the practice field east of the stadium
  {
    const fr = findArea('pitch', -592, 938);
    if (fr) {
      // windscreen fence round the field's outline, a gate gap in the middle of each long side
      const rr = kit.offset(fr, 1.6);
      for (let i = 0; i < rr.length; i++) {
        const a = rr[i], b = rr[(i + 1) % rr.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
        const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ang = Math.atan2(dz, dx);
        const gapAt = L > 60 ? L / 2 : -99;
        let u = 0;
        while (u < L - 0.3) {
          let e = Math.min(L, u + 3.0);
          if (u < gapAt + 2.5 && e > gapAt - 2.5) { u = gapAt + 2.5; continue; }
          if (e > gapAt - 2.5 && u < gapAt - 2.5) e = gapAt - 2.5;
          const mx = a[0] + dx * (u + e) / 2, mz = a[1] + dz * (u + e) / 2;
          if (!inBox(mx, mz, 1)) { u = e; continue; }
          const g1 = kit.box(e - u, 1.8, 0.03, mx, 0.05, mz, -ang); put('paint', g1, '#1e2c47');
          put('metal', cy(0.04, 0.04, 2.6, a[0] + dx * u, 0, a[1] + dz * u, 6), C.black);
          put('metal', beamG([a[0] + dx * u, 2.55, a[1] + dz * u], [a[0] + dx * e, 2.55, a[1] + dz * e], 0.04, 0.04), C.black);
          kit.collideBox(mx, mz, e - u, 0.12, ang, 2.6);
          u = e;
        }
      }
      // yellow goal posts at both ends and white yard lines (field 48.8 x 109.7 m, long axis north-south)
      const FXc = -588, FZc = 942.5;
      for (const s of [-1, 1]) {
        const gz = FZc + s * 54.4;
        put('paint', cy(0.11, 0.11, 3.05, FXc, 0, gz + s * 1.5, 8), C.yellow);
        put('paint', beamG([FXc, 3.0, gz + s * 1.5], [FXc, 3.0, gz], 0.2, 0.2), C.yellow);
        put('paint', bx(5.64, 0.14, 0.14, FXc, 2.98, gz), C.yellow);
        for (const sx of [-1, 1]) put('paint', cy(0.06, 0.06, 6.1, FXc + sx * 2.82, 3.0, gz, 6), C.yellow);
        kit.collideCircle(FXc, gz + s * 1.5, 0.2, 3.1);
      }
      for (let k = -10; k <= 10; k++) flat('pave', FXc, FZc + k * 4.572, 48.8, 0.12, 0, 0.04, '#f0f0ea');
      for (const sx of [-1, 1]) flat('pave', FXc + sx * 24.4, FZc, 109.7, 0.14, Math.PI / 2, 0.04, '#f0f0ea');
      for (const s of [-1, 1]) flatPoly('pave', [[FXc - 24.3, FZc + s * 45.72], [FXc + 24.3, FZc + s * 45.72], [FXc + 24.3, FZc + s * 54.8], [FXc - 24.3, FZc + s * 54.8]], 0.038, '#c9541f');
    }
  }
  yield;

  // ---------------------------------------------------------------- 7. the Stadium Terrace field: soccer goals and lines
  {
    // the open lawn between the drive at z 826 and the trees by the tent (a 70 x 50 m pitch fits there)
    const cx = -1060, cz = 873;
    const ok = !nearBuilding(cx, cz, 30) && !inArea(cx, cz) && clearOfRoads(cx, cz, 30, null, 2);
    if (ok) {
      const hl = 35, hw = 25;
      for (const [a, b] of [[[-hw, -hl], [hw, -hl]], [[-hw, hl], [hw, hl]], [[-hw, -hl], [-hw, hl]], [[hw, -hl], [hw, hl]], [[-hw, 0], [hw, 0]]]) {
        const mx = cx + (a[0] + b[0]) / 2, mz = cz + (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        flat('pave', mx, mz, L, 0.12, Math.atan2(b[1] - a[1], b[0] - a[0]), 0.04, '#eeeee8');
      }
      for (const s of [-1, 1]) {
        const gz = cz + s * hl;
        for (const sx of [-1, 1]) put('paint', cy(0.06, 0.06, 2.44, cx + sx * 3.66, 0, gz, 6), C.white);
        put('paint', bx(7.44, 0.12, 0.12, cx, 2.38, gz), C.white);
        put('paint', beamG([cx - 3.66, 2.44, gz], [cx - 3.66, 0.05, gz + s * 1.8], 0.05, 0.05), '#d8d8d4'); put('paint', beamG([cx + 3.66, 2.44, gz], [cx + 3.66, 0.05, gz + s * 1.8], 0.05, 0.05), '#d8d8d4');
        for (const sx of [-1, 1]) kit.collideCircle(cx + sx * 3.66, gz, 0.1, 2.44);
        // penalty box
        for (const [a, b] of [[[-20.15, 0], [-20.15, 16.5]], [[20.15, 0], [20.15, 16.5]], [[-20.15, 16.5], [20.15, 16.5]]]) {
          const mx = cx + (a[0] + b[0]) / 2, mz = gz - s * (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          flat('pave', mx, mz, L, 0.12, Math.atan2(-s * (b[1] - a[1]), b[0] - a[0]), 0.04, '#eeeee8');
        }
      }
      // the circle
      for (let k = 0; k < 24; k++) { const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU, p = [cx + Math.cos(a0) * 9.15, cz + Math.sin(a0) * 9.15], q = [cx + Math.cos(a1) * 9.15, cz + Math.sin(a1) * 9.15]; flat('pave', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.05, 0.12, Math.atan2(q[1] - p[1], q[0] - p[0]), 0.04, '#eeeee8'); }
    } else log.push('terrace field blocked');
  }
  yield;

  // ---------------------------------------------------------------- 8. street trees on the open frontages
  {
    const treeOK = (x, z) => clearOfRoads(x, z, 2.2, null, 3) && pathD(x, z, walkFilt) > 1.4 && !nearBuilding(x, z, 5) && !inArea(x, z) && clearOfPts(x, z, 2.4) && TREES.every(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 > 64);
    // [ax, az, bx, bz, side offset from the centreline (signed, + = right of a->b), spacing, kinds]
    const RUNS = [
      [-969, 1040, -967, 1150, 12.5, 11, ['maple', 'locust']],     // First St, east side, Kirby to the SFC drive
      [-967, 1170, -967, 1285, 12.5, 11, ['maple', 'oak']],        // and on to the south drive
      [-967, 1040, -967, 1280, -12.5, 12, ['locust']],             // west side, by Lot E-14
      [-950, 1016, -790, 1016, 0, 11, ['oak', 'maple']],           // Kirby, north walk's outer lawn by the grove
      [-940, 1044, -800, 1044, 0, 12, ['locust', 'maple']],        // Kirby, south side along the NW lot
      [-700, 1044, -560, 1044, 0, 12, ['locust', 'maple']],        // and along the NE lot
      [-531, 870, -531, 1012, 0, 11, ['oak', 'maple']],            // Fourth St, west side by the practice field
      [-1205, 1040, -1205, 1280, 0, 12, ['maple', 'locust']],      // Oak St, east side by Lot E-14
    ];
    for (const [ax, az, bx2, bz2, off, sp, kinds] of RUNS) {
      const L = Math.hypot(bx2 - ax, bz2 - az), dx = (bx2 - ax) / L, dz = (bz2 - az) / L;
      let k = 0;
      for (let t = sp / 2; t < L; t += sp) {
        const x = ax + dx * t - dz * off, z = az + dz * t + dx * off;
        const p = findSpot(x, z, treeOK, 2.2);
        if (!p) continue;
        const kind = kinds[k++ % kinds.length];
        tree(p[0], p[1], kind === 'oak' ? 13 + rnd() * 3 : 10 + rnd() * 3, kind, 2.2);
      }
      yield;
    }
  }
  yield;

  // ---------------------------------------------------------------- 9. buildings
  const fp = (id) => { try { return kit.footprint(id); } catch (e) { return null; } };
  const ringOf = (f) => f && f.outer && f.outer.length > 2 ? f.outer : null;
  const bbox = (ring) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; };
  // ribbed metal on face F
  const ribbed = (F, u0, u1, y0, y1, c, cd, st = 0.9) => { H.fq(H.MT, c, F, u0, u1, y0, y1, 0); for (let u = u0 + st / 2; u < u1; u += st) H.fq(H.MT, cd, F, u - 0.035, u + 0.035, y0, y1, -0.025); };
  // an overhead door: grey sectional panel in a dark frame, a small concrete apron
  const ohDoor = (F, u, w, h, col = '#9ea3a6') => {
    H.fq(H.MT, col, F, u - w / 2, u + w / 2, 0, h, -0.03); for (let y = 0.55; y < h; y += 0.55) H.fq(H.MT, '#83888b', F, u - w / 2, u + w / 2, y, y + 0.04, -0.04);
    H.fbx(H.MT, '#3a3d40', F, u - w / 2 - 0.12, u + w / 2 + 0.12, h, h + 0.15, -0.1, 0); H.hq(H.TR, '#bdb7aa', F, u - w / 2 - 0.6, u + w / 2 + 0.6, 0.05, -3.5, 0, 1);
  };
  // a dock: raised concrete apron with bumpers, a door, a metal canopy
  const dock = (F, u, w = 3.0) => {
    H.slab(H.TR, '#b9b3a6', F, u - w / 2 - 0.6, u + w / 2 + 0.6, 0, 1.2, -1.0, 0);
    ohDoor(F, u, w, 3.4); for (const s of [-1, 1]) H.fbx(H.MT, '#202224', F, u + s * (w / 2 + 0.25) - 0.15, u + s * (w / 2 + 0.25) + 0.15, 0.3, 1.1, -1.12, -1.0);
    H.slab(H.MT, '#7d8285', F, u - w / 2 - 0.9, u + w / 2 + 0.9, 4.2, 4.35, -2.2, 0);
  };

  // 9a. NCSA National Petascale Computing Facility: two tall storeys of buff precast with red brick inlay panels,
  //     slit windows, the glass entrance under a white canopy at the north end of the east (Oak Street) front
  try {
    const ring = ringOf(fp(IDS.npcf));
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring), top = 14.5, RF4 = H.rectFrames(x0, x1, z0, z1);
      for (const k of ['N', 'E', 'S', 'W']) {
        const [F, L] = RF4[k];
        H.wall(H.TR, '#d6ccb6', F, 0, L, 0, top, 0, []);
        // precast panel joints every 6 m, a reveal band at the floor line, brick inlay fields between the joints
        for (let u = 6; u < L - 0.5; u += 6) H.fq(H.TR, '#b9af9a', F, u - 0.04, u + 0.04, 0, top, -0.01);
        H.slab(H.TR, '#c9bfa8', F, 0, L, 6.9, 7.25, -0.08, 0);
        for (let u = 0.9; u + 4.2 < L - 0.5; u += 6) { H.slab(H.BR, '#8e4733', F, u, u + 4.2, 3.4, 5.9, -0.05, 0); H.slab(H.BR, '#8e4733', F, u, u + 4.2, 10.2, 12.7, -0.05, 0); H.slab(H.TR, '#c3b9a2', F, u - 0.1, u + 4.3, 3.25, 3.4, -0.09, 0); H.slab(H.TR, '#c3b9a2', F, u - 0.1, u + 4.3, 10.05, 10.2, -0.09, 0); }
        // slit windows in some fields (offices along the east and north)
        if (k === 'E' || k === 'N') for (let u = 3.0; u < L - 2; u += 12) { H.fq(H.GL, '#26343e', F, u - 0.35, u + 0.35, 1.4, 6.0, -0.06); H.fq(H.GL, '#26343e', F, u - 0.35, u + 0.35, 8.2, 13.0, -0.06); }
        H.slab(H.TR, '#e2dac7', F, -0.1, L + 0.1, top, top + 0.45, -0.12, 0.35);
      }
      H.ext(H.RF, '#b9bab6', kit.offset(ring, -0.15), top - 0.4, top + 0.1);
      for (const [x, z, w, d] of [[-1262, 1300, 8, 5], [-1262, 1325, 8, 5], [-1262, 1350, 8, 5], [-1262, 1375, 8, 5]]) H.rtu(x, z, w, d, top + 0.1, 2.2, '#c3c5c3');
      // entrance at the north end of the east front: a two-storey glass box, a deep white canopy, the name in letters
      const [F, L] = RF4.E;   // u runs north from the south-east corner
      const ue = L - 14;
      H.slab(H.GL, '#2a3c48', F, ue - 6, ue + 6, 0, 11.5, -1.2, 0);
      for (let u = ue - 6; u <= ue + 6.01; u += 1.5) H.fbx(H.MT, '#c8ccce', F, u - 0.05, u + 0.05, u === ue ? 3.4 : 0, 11.5, -1.3, -1.15);
      H.door(F, ue, -1.215, { w: 2.9, h: 3.35, y0: 0.05, frame: '#c8ccce', door: '#9aa1a4', pullC: '#3c4246', pull: 'bar', glass: '#2a3c48' });
      for (const y of [3.4, 7.2, 11.4]) H.fbx(H.MT, '#c8ccce', F, ue - 6, ue + 6, y, y + 0.12, -1.3, -1.15);
      H.slab(H.MT, '#eeeeea', F, ue - 7.5, ue + 7.5, 3.9, 4.3, -5.0, 0);
      for (const u of [ue - 7, ue + 7]) H.fcyl(H.MT, '#d6d8d8', F, u, -4.6, 0.12, 0, 3.9, 8);
      H.hq(H.TR, '#c4beb2', F, ue - 9, ue + 9, 0.05, -7, 0, 1);
      H.letters(H.MT, '#2b2f33', F, 'NATIONAL PETASCALE', ue - 20, 11.2, 0.85, -0.02, 0.06);
      H.letters(H.MT, '#2b2f33', F, 'COMPUTING FACILITY', ue - 20, 9.8, 0.85, -0.02, 0.06);
      { const p = F.P(ue - 7, 0, -4.6), q = F.P(ue + 7, 0, -4.6); kit.collideCircle(p[0], p[2], 0.2, 4); kit.collideCircle(q[0], q[2], 0.2, 4); }
      // a mechanical yard on the west: chillers behind a screen wall
      { const [Fw, Lw] = RF4.W; H.slab(H.TR, '#cfc5ae', Fw, 10, Lw - 10, 0, 4.2, -9, -8.7); for (let u = 14; u < Lw - 14; u += 11) H.fbx(H.MT, '#b2b6b6', Fw, u - 4, u + 4, 0, 3.2, -7.8, -1.5); const c = Fw.P(Lw / 2, 0, -8.85); kit.collideBox(c[0], c[2], 0.4, Lw - 20, 0, 4.2); }
    }
  } catch (e) { console.warn('stadium grounds: npcf', e); }
  yield;

  // 9b. Physical Plant Service Building: one tall storey of tan brick with a band of high windows, overhead doors and docks
  try {
    const ring = ringOf(fp(IDS.plant));
    if (ring) {
      const top = 7.2;
      H.hall(ring, { floors: [0], top, base: 0.7, gSill: 3.4, brick: '#a8835f', bay: 4.6, ww: 2.8, C: { stone: '#cfc4ab', frame: '#7f8487' }, cope: '#cfc4ab', roofCol: '#9c9e9b', seed: 61,
        rtus: [[-1290, 950, 4, 3], [-1340, 955, 4, 3], [-1280, 860, 4, 3], [-1300, 900, 3, 3]] });
      // docks and overhead doors on the east (Oak Street side, x -1237) and the north yard
      const E = H.frame(-1237.35, 976.4, 1, 0);   // u runs north from the south-east corner
      for (const u of [12, 20, 28]) ohDoor(E, u, 3.6, 4.0);
      dock(E, 44); dock(E, 52);
      const N = H.frame(-1250.5, 824.85, 0, -1);   // north face of the east wing, u runs west
      for (const u of [12, 26, 40]) ohDoor(N, u, 4.2, 4.6);
      H.letters(H.MT, '#1d2b45', E, 'PHYSICAL PLANT SERVICES', 20, 5.95, 0.5, -0.02, 0.05);
    }
  } catch (e) { console.warn('stadium grounds: plant', e); }
  yield;

  // 9c. Housing Food Stores: a warehouse of buff split-face block, docks on the south yard, a small office door east
  try {
    const ring = ringOf(fp(IDS.food));
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring), top = 8.0, RF4 = H.rectFrames(x0, x1, z0, z1);
      for (const k of ['N', 'E', 'S', 'W']) {
        const [F, L] = RF4[k];
        H.wall(H.TR, '#cbbf9f', F, 0, L, 0, top, 0, []);
        for (let y = 0.4; y < top - 0.3; y += 0.4) H.fq(H.TR, '#b9ad8e', F, 0, L, y, y + 0.02, -0.005);
        H.slab(H.TR, '#8f5a3e', F, 0, L, 0, 0.9, -0.03, 0);
        H.slab(H.MT, '#7c3f2c', F, -0.1, L + 0.1, top - 0.6, top + 0.1, -0.1, 0.2);
      }
      H.ext(H.RF, '#a3a5a2', kit.offset(ring, -0.1), top - 0.4, top);
      const [S, LS] = RF4.S; for (let u = 10; u < LS - 8; u += 9) dock(S, u, 2.8);
      const [E, LE] = RF4.E; H.fq(H.GL, '#26343e', E, LE / 2 - 1.0, LE / 2 + 1.0, 0, 2.4, -0.04); H.slab(H.MT, '#7c3f2c', E, LE / 2 - 1.8, LE / 2 + 1.8, 2.7, 2.9, -1.5, 0);
      H.letters(H.MT, '#1d2b45', E, 'HOUSING FOOD STORES', LE / 2, 4.2, 0.5, -0.02, 0.05);
      H.rtu((x0 + x1) / 2, (z0 + z1) / 2, 6, 4, top, 2.0);
    }
  } catch (e) { console.warn('stadium grounds: food stores', e); }
  yield;

  // 9d. Facilities garage / car pool: ribbed metal over a brick wainscot, a row of overhead doors on the east bays
  try {
    const ring = ringOf(fp(IDS.garage));
    if (ring) {
      const top = 6.0;
      for (const e of H.ringFrames(ring)) {
        const { F, L } = e;
        H.wall(H.BR, '#8a4a36', F, 0, L, 0, 1.5, 0, []);
        ribbed(F, 0, L, 1.5, top, '#c9ccc9', '#adb1ae');
        H.slab(H.MT, '#e3e4e0', F, -0.1, L + 0.1, top, top + 0.3, -0.1, 0.2);
        if (L > 15) for (let u = 4; u < L - 3; u += 6.5) ohDoor(F, u, 3.6, 4.0, '#e2e3df');
      }
      H.ext(H.RF, '#a9aba8', kit.offset(ring, -0.1), top - 0.3, top + 0.05);
      // a fuel island in the yard east of the garage
      put('stone', bx(6.4, 0.2, 1.4, -1236, 0, 1180), C.concLt);
      for (const sx of [-1.6, 1.6]) { put('paint', bx(0.7, 1.6, 0.5, -1236 + sx, 0.2, 1180), '#e9e8e3'); put('paint', bx(0.72, 0.25, 0.52, -1236 + sx, 1.5, 1180), C.navy); }
      put('metal', bx(7.6, 0.4, 5.0, -1236, 4.6, 1180), '#e6e7e3'); for (const sx of [-3, 3]) put('metal', cy(0.12, 0.12, 4.6, -1236 + sx, 0, 1180, 8), '#c9cccd');
      kit.collideBox(-1236, 1180, 6.4, 1.4, 0, 1.8); kit.collideCircle(-1239, 1180, 0.2, 4.6); kit.collideCircle(-1233, 1180, 0.2, 4.6);
    }
  } catch (e) { console.warn('stadium grounds: garage', e); }
  yield;

  // 9e. the seasonal hospitality tent on the Stadium Terrace field: white PVC walls and a peaked roof on aluminium bays
  try {
    const ring = ringOf(fp(IDS.tent));
    if (ring) {
      const { x0, x1, z0, z1 } = bbox(ring), EY = 3.2, RY = 7.4, zm = (z0 + z1) / 2, RF4 = H.rectFrames(x0, x1, z0, z1);
      for (const k of ['N', 'S', 'E', 'W']) {
        const [F, L] = RF4[k];
        H.fq(H.TR, '#f3f2ee', F, 0, L, 0, EY, 0);
        const bay = k === 'N' || k === 'S' ? 5.0 : L / 4;
        for (let u = 0; u <= L + 0.01; u += bay) H.fbx(H.MT, '#c8cbcc', F, u - 0.07, u + 0.07, 0, EY, -0.08, 0.05);
        if (k === 'N' || k === 'S') for (let u = bay / 2; u < L - 1; u += bay * 2) H.fq(H.GL, '#9fb0b8', F, u - 1.4, u + 1.4, 0.9, 2.5, -0.02);
      }
      // the gable roof along x, gable ends filled
      H.quad(H.RF, '#f6f5f1', [x0 - 0.2, EY, z0 - 0.2], [x1 + 0.2, EY, z0 - 0.2], [x1 + 0.2, RY, zm], [x0 - 0.2, RY, zm], [0, 1, -1]);
      H.quad(H.RF, '#ecebe6', [x0 - 0.2, EY, z1 + 0.2], [x1 + 0.2, EY, z1 + 0.2], [x1 + 0.2, RY, zm], [x0 - 0.2, RY, zm], [0, 1, 1]);
      H.tri(H.TR, '#f3f2ee', [x0, EY, z0], [x0, EY, z1], [x0, RY, zm], [-1, 0, 0]); H.tri(H.TR, '#f3f2ee', [x1, EY, z0], [x1, EY, z1], [x1, RY, zm], [1, 0, 0]);
      for (let x = x0; x <= x1 + 0.01; x += 5) { H.beam(H.MT, '#c8cbcc', [x, EY, z0 - 0.15], [x, RY + 0.05, zm], 0.12, 0.12); H.beam(H.MT, '#c8cbcc', [x, EY, z1 + 0.15], [x, RY + 0.05, zm], 0.12, 0.12); }
      // the open doorway on the north side, with a navy entry canopy
      const [Fn, Ln] = RF4.N; H.fq(H.MT, '#3a3d40', Fn, Ln / 2 - 2, Ln / 2 + 2, 0, 2.6, -0.03); H.slab(H.MT, C.navy, Fn, Ln / 2 - 2.6, Ln / 2 + 2.6, 2.7, 2.85, -2.2, 0);
    }
  } catch (e) { console.warn('stadium grounds: tent', e); }
  yield;

  // ---------------------------------------------------------------- materials and meshes
  const fin = (gs) => gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; });
  {
    const grp = yield* H.finishSteps({ roofKind: 2 });
    for (const m of [...grp.children]) { m.name = 'st-' + m.name; object.add(m); }
  }
  yield;
  if (G.pave.length) {
    const m = kit.material({ color: '#fefefd', kind: 2, rough: 0.94, vertexColors: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const mesh = kit.merge(fin(G.pave), m, { shadow: false }); mesh.name = 'st-pave'; mesh.castShadow = false; object.add(mesh);
  }
  yield;
  let signMat = null;
  if (G.sign.length) {
    signMat = fogify(new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.6, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const mesh = kit.merge(fin(G.sign.map(g => g.index ? g.toNonIndexed() : g)), signMat, { shadow: false }); mesh.name = 'st-signs'; object.add(mesh);
  }
  yield;
  // parked cars in two groups (Lot E-14 west of First Street, everything else) so each culls on its own
  {
    const W = carSpots.filter(s => s.x < -975), E = carSpots.filter(s => s.x >= -975);
    for (const [arr, sd] of [[W, 71], [E, 73]]) { const pc = parkedCars(kit, arr, { seed: sd }); if (pc) { object.add(pc.mesh); stats.cars += pc.n; } }
  }
  if (world.props && Array.isArray(world.props.bench)) for (const [x, z] of SEATS) world.props.bench.push([Math.round(x * 10), Math.round(z * 10)]);
  let tris = 0, calls = 0; object.traverse(o => { if (o.isMesh) { calls++; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; tris += o.isInstancedMesh ? n * o.count : n; } });
  stats.tris = Math.round(tris); stats.calls = calls; stats.vegLeft = vegLeft;
  object.userData.stats = stats;
  const update = signNight(signMat);
  return { object, update };
}

// (module level, so the closure holds only the material, not the build-time scope)
function signNight(m) { return () => { if (m) m.emissiveIntensity = 0.02 + 0.55 * (U.uNight ? U.uNight.value : 0); }; }
