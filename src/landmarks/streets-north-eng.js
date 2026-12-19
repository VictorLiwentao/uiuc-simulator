// North engineering campus grounds (round 9): the ground-level life between Springfield Avenue and University
// Avenue, Wright Street and Goodwin Avenue (DCL, Newmark, Siebel Center for Computer Science, NCSA, ECEB, Holonyak
// MNTL, CSL, Beckman). The buildings, their entrance courts and the art are other modules; this one dresses the
// open ground between them:
//  - the four surface lots (Kenney Gym / Wright St, Uni High / Goodwin, Beckman's circle drive island and the lot east
//    of Beckman), laid out from the map: their drive aisles come from the service roads that run through them, and
//    stalls (2.7 m x 5.4 m, white lines, concrete wheel stops) fill both sides of every aisle wherever they fit
//    inside the lot outline. Long rows end in curbed islands planted with a tree and shrubs (or carrying a shoebox
//    light pole), parallel aisles get a planted median between the back-to-back rows, two blue accessible stalls by
//    each lot's first island, a pay-by-plate station and a navy "University parking" sign at every entrance.
//  - Springfield Avenue: a bus shelter on the north sidewalk at the head of the Bardeen Quad walk, a paved landing
//    there with round planters and a campus map ("You are here"), and paired landfill / recycling bins at the
//    crossings.
//  - The Bardeen-to-north walk and every campus walk in the area (not the street sidewalks): slatted benches on
//    small concrete pads off the walk, about every 24 m on alternating sides, with a bin beside every third one.
//  - The Siebel Center for Computer Science's north lawn: benches round the circular walk, a café terrace with
//    tables and Illini orange and navy umbrellas by the north doors.
//  - The ECEB south lawn: a paver café terrace under the solar canopy's edge, facing the walk.
//  - The NCSA south plaza: brick pavers with a concrete border, planter benches either side of the doors.
//  - Beckman: a low brick monument sign at the circle drive off Mathews Avenue.
// Every spot is checked at load against buildings, roads and paths, the map's trees, benches and street furniture,
// and the lamp spots lamps.js can pick, so nothing lands on a walk, a lamp post or a doorway; parked cars are not
// drawn (streetlife.js keeps its car models to itself).
// Meshes: concrete decals, brick decals, concrete solids, painted metal / wood / fabric, shelter glass, signs (one
// canvas atlas, lit after dark) and lamp glow: 7 draw calls.
import { fogify, U } from '../env.js';
import { parkedCars } from './car-kit.js';

export const meta = { name: 'North engineering campus grounds', osm: [], detail: true };

export function* build(kit) {
  const { THREE, world } = kit;
  const TAU = Math.PI * 2;
  const object = new THREE.Group(); object.name = 'streets-north-eng';
  const log = []; object.userData.rejects = log;

  // ---------------------------------------------------------------- area and data lookups
  const AX0 = -160, AX1 = 290, AZ0 = -1012, AZ1 = -585;
  const inArea = (x, z) => x > -136 && x < 268 && z > -998 && z < -588;
  const ROADS = [];
  world.roads.forEach((r, i) => {
    const f = r[2]; let hit = false;
    for (let k = 0; k < f.length; k += 2) if (f[k] / 10 > AX0 - 30 && f[k] / 10 < AX1 + 30 && f[k + 1] / 10 > AZ0 - 30 && f[k + 1] / 10 < AZ1 + 30) { hit = true; break; }
    if (!hit) return;
    const P = []; for (let k = 0; k < f.length; k += 2) P.push([f[k] / 10, f[k + 1] / 10]);
    ROADS.push({ i, cls: r[0], hw: r[1] / 20, P });
  });
  const segD = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const roadD = (x, z, R) => { let d = 1e9; for (let k = 0; k + 1 < R.P.length; k++) d = Math.min(d, segD(x, z, R.P[k], R.P[k + 1])); return d - R.hw; };
  // clear of every road and path by m metres (except the ones in `skip`)
  const clearOfRoads = (x, z, m, skip) => { for (const R of ROADS) { if (skip && skip.has(R)) continue; if (roadD(x, z, R) < m) return false; } return true; };

  const pip = (x, z, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const ringD = (x, z, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) d = Math.min(d, segD(x, z, ring[i], ring[(i + 1) % ring.length])); return d; };
  const BLD = [];
  yield;
  for (const b of world.b) {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < f.length; k += 2) { x0 = Math.min(x0, f[k] / 10); x1 = Math.max(x1, f[k] / 10); z0 = Math.min(z0, f[k + 1] / 10); z1 = Math.max(z1, f[k + 1] / 10); }
    if (x1 < AX0 - 20 || x0 > AX1 + 20 || z1 < AZ0 - 20 || z0 > AZ1 + 20) continue;
    const ring = []; for (let k = 0; k < f.length; k += 2) ring.push([f[k] / 10, f[k + 1] / 10]);
    BLD.push({ ring, x0, x1, z0, z1 });
  }
  const nearBuilding = (x, z, m) => { for (const B of BLD) { if (x < B.x0 - m || x > B.x1 + m || z < B.z0 - m || z > B.z1 + m) continue; if (pip(x, z, B.ring) || ringD(x, z, B.ring) < m) return true; } return false; };

  // point obstacles: map trees, landmark trees so far, map benches, street furniture, possible lamp spots
  const PTS = [];
  const addPt = (x, z, r) => { if (x > AX0 - 10 && x < AX1 + 10 && z > AZ0 - 10 && z < AZ1 + 10) PTS.push([x, z, r]); };
  { const T = world.trees; for (let i = 0; i + 3 < T.length; i += 4) addPt(T[i] / 10, T[i + 1] / 10, 1.6); }
  for (const t of world._lmTrees || []) addPt(t.x, t.z, t.kind === 'shrub' ? 0.6 : 1.4);
  for (const k of Object.keys(world.props || {})) for (const p of world.props[k]) addPt(p[0] / 10, p[1] / 10, k === 'bench' ? 2.5 : 1.2);
  const S = world.street || {};
  const flatPts = (arr, n, r) => { if (arr) for (let i = 0; i + 1 < arr.length; i += n) addPt(arr[i] / 10, arr[i + 1] / 10, r); };
  yield;
  flatPts(S.stops, 4, 0.8); flatPts(S.hydrants, 3, 0.9); flatPts(S.cans, 3, 0.9); flatPts(S.blades, 6, 0.8); flatPts(S.bus, 5, 4.2);
  // lamps.js candidate spots (acorn posts beside paths, cobra heads beside streets): avoid all of them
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
  const placed = [];   // what this module put down: [x, z, r]
  const clearOfPts = (x, z, r) => { for (const p of PTS) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; for (const p of placed) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return false; return true; };
  const claim = (x, z, r) => placed.push([x, z, r]);
  // a spot for street furniture of radius r: on open ground, off roads and paths, clear of everything
  function spotOK(x, z, r, { road = 0.35, bld = 1.2, pts = true, skip = null, tag = '' } = {}) {
    if (nearBuilding(x, z, bld + r)) { log.push(tag + ' bld ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (road !== null && !clearOfRoads(x, z, road + r, skip)) { log.push(tag + ' road ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    if (pts && !clearOfPts(x, z, r)) { log.push(tag + ' pts ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; }
    return true;
  }
  const findArea = (cls, x, z) => { for (const a of world.areas) { if (a[0] !== cls) continue; const f = a[1], r = []; for (let k = 0; k < f.length; k += 2) r.push([f[k] / 10, f[k + 1] / 10]); if (pip(x, z, r)) return r; } return null; };

  // ---------------------------------------------------------------- buckets and geometry helpers
  const G = { pave: [], brick: [], stone: [], paint: [], glass: [], glow: [], sign: [] };
  const M4 = new THREE.Matrix4();
  const put = (bucket, g, col) => { if (col) kit.tint(g, col); G[bucket].push(g); return g; };
  // transform: rotation ry about y, then translate (x, y, z); local +z faces (sin ry, cos ry)
  const xf = (g, x, y, z, ry) => { if (ry) g.rotateY(ry); return g.translate(x, y, z); };
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const cy = (r0, r1, h, x, y, z, seg = 8) => new THREE.CylinderGeometry(r0, r1, h, seg, 1).translate(x, y + h / 2, z);
  // a flat quad on the ground: centre, length along (cos a, sin a) in x/z, width across, height y
  function flat(bucket, cx, cz, len, wid, ang, y, col) {
    const c = Math.cos(ang), s = Math.sin(ang), hl = len / 2, hw = wid / 2;
    const P = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]);
    const pos = [];
    for (const k of [0, 2, 1, 0, 3, 2]) pos.push(P[k][0], y, P[k][1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // keep the face up whichever way the corners wind
    const a = P[0], b = P[2], d = P[1]; if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0) { const arr = g.attributes.position.array; for (let i = 0; i < arr.length; i += 9) for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t; } }
    g.computeVertexNormals();
    return put(bucket, g, col);
  }
  // a flat polygon on the ground ([[x, z]]), height y
  function flatPoly(bucket, ring, y, col) {
    const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    return put(bucket, g, col);
  }

  // ---------------------------------------------------------------- colours
  const C = {
    conc: '#bdb7aa', concDk: '#a39d91', concLt: '#cdc8bc', paint: '#eeeeea', yellow: '#e2b531', blue: '#2b5cab', curb: '#c2bcb0',
    mulch: '#4a3a2c', soil: '#3f3328', steel: '#2d3134', steelLt: '#5d6468', wood: '#8a5d3a', woodDk: '#6e4a2f',
    navy: '#13294b', orange: '#e84a27', white: '#f2f0ea', galv: '#9aa0a3', bin: '#2f3a33', recy: '#2a5ca8', glass: '#9fb4bd',
    paver: '#8e5a48', paverLt: '#a06a52', brick: '#8a4b3d', granite: '#3b3a3a', stoneCap: '#cfc6b2', fabricN: '#1d3557', fabricO: '#e2622c', fabricW: '#ece6d8',
  };

  // ---------------------------------------------------------------- the sign atlas (one canvas)
  const AT = 1024, cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const cx2 = cv.getContext('2d');
  const R_ = { lot: [0, 0, 512, 320], bus: [512, 0, 768, 256], ada: [768, 0, 896, 128], pay: [896, 0, 1024, 128], adaG: [768, 128, 896, 256], pay2: [896, 128, 1024, 256],
    map: [0, 320, 640, 800], route: [640, 320, 1024, 800], beck: [0, 800, 1024, 1024] };
  const font = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  function txt(s, x, y, px, col, w = 'bold', align = 'center') { cx2.font = font(w, px); cx2.fillStyle = col; cx2.textAlign = align; cx2.textBaseline = 'middle'; cx2.fillText(s, x, y); }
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
    // lot sign: navy field, white border, orange band
    let [x, y, X, Y] = R_.lot;
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, Y - y);
    cx2.strokeStyle = '#ffffff'; cx2.lineWidth = 8; cx2.strokeRect(x + 12, y + 12, X - x - 24, Y - y - 24);
    cx2.fillStyle = C.orange; cx2.fillRect(x + 16, y + 16, X - x - 32, 46);
    txt('UNIVERSITY OF ILLINOIS', (x + X) / 2, y + 40, 28, '#ffffff');
    txt('PARKING', (x + X) / 2, y + 118, 92, '#ffffff');
    txt('Permit or pay by plate', (x + X) / 2, y + 196, 36, '#ffffff', '600');
    txt('Enforced Mon-Fri  7 am - 6 pm', (x + X) / 2, y + 248, 30, '#c9d3e6', '500');
    txt('Visitors: pay station inside', (x + X) / 2, y + 286, 24, '#c9d3e6', '500');
    // bus stop flag
    [x, y, X, Y] = R_.bus;
    cx2.fillStyle = '#ffffff'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x + 8, y + 8, X - x - 16, Y - y - 16);
    cx2.fillStyle = '#ffffff';
    cx2.fillRect(x + 72, y + 34, 112, 70); cx2.fillStyle = C.navy; cx2.fillRect(x + 82, y + 44, 40, 26); cx2.fillRect(x + 134, y + 44, 40, 26);
    cx2.fillStyle = '#ffffff'; cx2.beginPath(); cx2.arc(x + 96, y + 108, 10, 0, TAU); cx2.arc(x + 160, y + 108, 10, 0, TAU); cx2.fill();
    txt('BUS', (x + X) / 2, y + 160, 54, '#ffffff'); txt('STOP', (x + X) / 2, y + 212, 54, '#ffffff');
    // accessible stall symbol (sign and ground)
    wheelchair(...R_.ada.slice(0, 2), 128, '#ffffff', C.blue);
    wheelchair(...R_.adaG.slice(0, 2), 128, '#ffffff', C.blue);
    // pay station labels
    [x, y, X, Y] = R_.pay; cx2.fillStyle = C.navy; cx2.fillRect(x, y, 128, 128);
    txt('PAY', x + 64, y + 40, 40, '#ffffff'); txt('HERE', x + 64, y + 86, 40, '#ffffff');
    [x, y, X, Y] = R_.pay2; cx2.fillStyle = '#10171c'; cx2.fillRect(x, y, 128, 128);
    cx2.fillStyle = '#5fb0e8'; cx2.fillRect(x + 10, y + 10, 108, 70); txt('Enter plate', x + 64, y + 34, 18, '#0b2238'); txt('ABC 123', x + 64, y + 60, 22, '#0b2238', '600');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { cx2.fillStyle = '#9aa3a8'; cx2.fillRect(x + 20 + i * 32, y + 88 + j * 18, 24, 12); }
    // campus map
    [x, y, X, Y] = R_.map;
    cx2.fillStyle = '#f3efe4'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, 60);
    txt('North Engineering Campus', (x + X) / 2, y + 31, 34, '#ffffff');
    const mx0 = -162, mx1 = 288, mz0 = -1008, mz1 = -594, W = X - x - 30, H = Y - y - 100, sc = Math.min(W / (mx1 - mx0), H / (mz1 - mz0));
    const ox = x + 15 + (W - (mx1 - mx0) * sc) / 2, oz = y + 72 + (H - (mz1 - mz0) * sc) / 2;
    const P = (px, pz) => [ox + (px - mx0) * sc, oz + (pz - mz0) * sc];
    cx2.save(); cx2.beginPath(); cx2.rect(x + 8, y + 66, X - x - 16, Y - y - 100); cx2.clip();
    cx2.fillStyle = '#cfdcb4'; cx2.fillRect(x, y + 60, X - x, Y - y - 60);
    for (const a of world.areas) { if (a[0] !== 'parking') continue; const f = a[1]; cx2.beginPath(); for (let k = 0; k < f.length; k += 2) { const [u, v] = P(f[k] / 10, f[k + 1] / 10); k ? cx2.lineTo(u, v) : cx2.moveTo(u, v); } cx2.closePath(); cx2.fillStyle = '#b9b6ad'; cx2.fill(); }
    for (const R of ROADS) {
      if (R.cls > 5) continue;
      cx2.strokeStyle = R.cls <= 1 ? '#ffffff' : R.cls === 2 ? '#e9e6de' : '#f7f4ec'; cx2.lineWidth = R.cls <= 1 ? Math.max(5, R.hw * 2 * sc) : R.cls === 2 ? 3 : 2;
      cx2.beginPath(); R.P.forEach(([px, pz], k) => { const [u, v] = P(px, pz); k ? cx2.lineTo(u, v) : cx2.moveTo(u, v); }); cx2.stroke();
    }
    for (const B of BLD) { cx2.beginPath(); B.ring.forEach(([px, pz], k) => { const [u, v] = P(px, pz); k ? cx2.lineTo(u, v) : cx2.moveTo(u, v); }); cx2.closePath(); cx2.fillStyle = '#9b5a45'; cx2.fill(); }
    const lab = [['ECEB', -90, -838], ['Beckman Institute', -30, -930], ['CSL', 37, -840], ['NCSA', 190, -834], ['Newmark', 55, -735], ['DCL', 64, -640], ['Holonyak MNTL', -72, -745], ['Kenney Gym', -93, -632]];
    for (const [s, px, pz] of lab) { const [u, v] = P(px, pz); txt(s, u, v, 15, '#ffffff', 'bold'); }
    { const [u, v] = P(203, -738); txt('Siebel Center', u, v - 9, 14, '#ffffff'); txt('for Computer Science', u, v + 8, 12, '#ffffff'); }
    cx2.restore();
    const [hu, hv] = P(-12, -609);
    cx2.fillStyle = C.orange; cx2.beginPath(); cx2.arc(hu, hv, 9, 0, TAU); cx2.fill(); cx2.strokeStyle = '#ffffff'; cx2.lineWidth = 3; cx2.stroke();
    txt('You are here', hu + 14, hv - 14, 16, C.orange, 'bold', 'left');
    cx2.fillStyle = C.navy; cx2.fillRect(x, Y - 34, X - x, 34);
    txt('Springfield Avenue', (x + X) / 2, Y - 17, 18, '#ffffff', '600');
    // shelter route panel
    [x, y, X, Y] = R_.route;
    cx2.fillStyle = '#f4f2ec'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.fillStyle = C.navy; cx2.fillRect(x, y, X - x, 70); txt('Bus routes', (x + X) / 2, y + 36, 38, '#ffffff');
    const routes = [['22', 'Illini', '#5a2d82'], ['12', 'Teal', '#0f8e8e'], ['13', 'Silver', '#8e979c'], ['21', 'Raven', '#2b2b2b'], ['5', 'Green', '#2f8f3c'], ['100', 'Yellow', '#e6b81e']];
    routes.forEach(([n, nm, c], k) => { const yy = y + 110 + k * 58; cx2.fillStyle = c; cx2.fillRect(x + 24, yy - 22, 86, 44); txt(n, x + 67, yy, 30, '#ffffff'); txt(nm, x + 130, yy, 28, '#1b2430', '600', 'left'); });
    txt('Every 10 min on weekdays', (x + X) / 2, Y - 60, 22, '#3b4652', '500');
    // Beckman monument lettering: bronze on dark granite
    [x, y, X, Y] = R_.beck;
    cx2.fillStyle = '#2f2d2c'; cx2.fillRect(x, y, X - x, Y - y);
    cx2.strokeStyle = '#8a7650'; cx2.lineWidth = 4; cx2.strokeRect(x + 14, y + 14, X - x - 28, Y - y - 28);
    txt('BECKMAN INSTITUTE', (x + X) / 2, y + 86, 84, '#c9ad72');
    txt('for Advanced Science and Technology', (x + X) / 2, y + 160, 46, '#c9ad72', '600');
  }
  const atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = 8;
  // a sign face: plane w x h facing local +z, showing atlas rect r
  function face(r, w, h, x, y, z, ry, ground = false) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / AT, 1 - (r[1] + (1 - uv.getY(i)) * (r[3] - r[1])) / AT);
    if (ground) g.rotateX(-Math.PI / 2);
    xf(g, x, y, z, ry); G.sign.push(g); return g;
  }

  // ---------------------------------------------------------------- prefabs (local: front = +z, origin at the foot)
  const PRE = {};
  const pre = (name, fn) => { const L = []; fn((bucket, g, col) => { if (col) kit.tint(g, col); L.push([bucket, g]); }); PRE[name] = L; };
  function place(name, x, z, ry, y = 0) { M4.makeRotationY(ry).setPosition(x, y, z); for (const [b, g] of PRE[name]) G[b].push(g.clone().applyMatrix4(M4)); }

  // campus bench: dark steel ends, wood slats, backrest (1.8 m)
  pre('bench', (A) => {
    for (const sx of [-0.8, 0.8]) {
      A('paint', bx(0.06, 0.44, 0.06, sx, 0, 0.2), C.steel);
      A('paint', bx(0.06, 0.82, 0.06, sx, 0, -0.24).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, 0, -0.12)), C.steel);
      A('paint', bx(0.06, 0.05, 0.56, sx, 0.42, -0.02), C.steel);
      A('paint', bx(0.06, 0.04, 0.48, sx, 0.64, 0.02), C.steel);
      A('paint', bx(0.07, 0.24, 0.05, sx, 0.42, 0.24), C.steel);
    }
    for (let k = 0; k < 4; k++) A('paint', bx(1.76, 0.035, 0.1, 0, 0.45, 0.2 - k * 0.13), C.wood);
    for (let k = 0; k < 3; k++) A('paint', bx(1.76, 0.09, 0.03, 0, 0.56 + k * 0.12, -0.27 - k * 0.03), C.wood);
  });
  // landfill + recycling pair on a small plate
  pre('bins', (A) => {
    for (const [sx, lid, body] of [[-0.34, '#26302a', C.bin], [0.34, C.recy, '#2d3d55']]) {
      A('paint', cy(0.27, 0.25, 0.86, sx, 0, 0, 10), body);
      A('paint', cy(0.3, 0.3, 0.06, sx, 0.86, 0, 10), lid);
      A('paint', cy(0.16, 0.16, 0.05, sx, 0.92, 0, 8), '#14181a');
      A('paint', bx(0.24, 0.07, 0.01, sx, 0.6, 0.27), sx < 0 ? '#c9c9c4' : '#e9eef6');
    }
  });
  // café table, four chairs and an umbrella; three colourways
  for (const [nm, fab] of [['cafeO', C.fabricO], ['cafeN', C.fabricN], ['cafeW', C.fabricW]]) pre(nm, (A) => {
    A('paint', cy(0.46, 0.46, 0.04, 0, 0.72, 0, 12), '#3a4044');
    A('paint', cy(0.04, 0.05, 0.72, 0, 0, 0, 6), C.steel);
    A('paint', cy(0.28, 0.3, 0.03, 0, 0, 0, 10), C.steel);
    for (let k = 0; k < 4; k++) {
      const a = k * TAU / 4 + 0.4, r = 0.78, m = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(Math.cos(a) * r, 0, Math.sin(a) * r);
      const parts = [bx(0.44, 0.04, 0.42, 0, 0.44, 0), bx(0.44, 0.42, 0.04, 0, 0.46, 0.22)];
      for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.19], [0.19, 0.19]]) parts.push(bx(0.03, 0.44, 0.03, lx, 0, lz));
      for (const p of parts) A('paint', p.applyMatrix4(m), '#4d5559');
    }
    A('paint', cy(0.02, 0.02, 2.35, 0, 0.74, 0, 5), '#d8d6d0');
    A('paint', new THREE.ConeGeometry(1.25, 0.45, 8, 1, true).translate(0, 2.62, 0), fab);
    A('paint', cy(0.06, 0.04, 0.12, 0, 2.84, 0, 6), fab);
  });
  // round concrete planter (shrub added at placement)
  pre('planter', (A) => { A('stone', cy(0.78, 0.7, 0.55, 0, 0, 0, 12), C.concLt); A('stone', cy(0.7, 0.7, 0.03, 0, 0.53, 0, 12), C.soil); });
  // pay-by-plate station: pedestal, head with screen, small solar panel
  pre('pay', (A) => {
    A('stone', bx(0.62, 0.12, 0.5, 0, 0, 0), C.conc);
    A('paint', bx(0.36, 1.1, 0.3, 0, 0.12, 0), '#2a3238');
    A('paint', bx(0.46, 0.5, 0.36, 0, 1.2, 0), '#2a3238');
    A('paint', bx(0.5, 0.03, 0.42, 0, 1.7, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.3).setPosition(0, 0.52, 0.05)), '#1c2a4a');
  });
  // shoebox light pole for the lots (9 m), glowing lens underneath
  pre('pole', (A) => {
    A('stone', cy(0.28, 0.3, 0.55, 0, 0, 0, 8), C.concLt);
    A('paint', cy(0.07, 0.11, 8.6, 0, 0.55, 0, 7), C.steelLt);
    for (const s of [-1, 1]) {
      A('paint', bx(0.08, 0.08, 1.1, 0, 8.9, s * 0.6), C.steelLt);
      A('paint', bx(0.5, 0.16, 0.7, 0, 8.84, s * 1.35), '#3b4045');
      A('glow', bx(0.42, 0.02, 0.6, 0, 8.82, s * 1.35));
    }
  });
  // bus shelter: 3.9 m wide, 1.6 deep, open to +z
  pre('shelter', (A) => {
    const FR = '#2c3338';
    for (const [x, z] of [[-1.85, -0.7], [1.85, -0.7], [-1.85, 0.62], [1.85, 0.62]]) A('paint', bx(0.08, 2.42, 0.08, x, 0, z), FR);
    A('paint', bx(4.05, 0.1, 1.85, 0, 2.42, -0.04), FR);
    A('paint', bx(4.1, 0.2, 0.06, 0, 2.36, 0.88), C.navy);
    A('glass', bx(3.6, 1.9, 0.02, 0, 0.3, -0.7));
    A('glass', bx(0.02, 1.9, 1.1, -1.85, 0.3, -0.12));
    A('paint', bx(3.7, 0.06, 0.06, 0, 0.3, -0.7), FR); A('paint', bx(3.7, 0.06, 0.06, 0, 2.2, -0.7), FR);
    A('paint', bx(0.1, 1.9, 1.16, 1.85, 0.3, -0.12), FR);
    A('paint', bx(2.2, 0.05, 0.36, -0.3, 0.46, -0.45), C.galv); A('paint', bx(0.05, 0.46, 0.3, -1.3, 0, -0.45), FR); A('paint', bx(0.05, 0.46, 0.3, 0.7, 0, -0.45), FR);
    A('glow', bx(3.4, 0.02, 0.12, 0, 2.4, -0.1));
  });
  // two-post sign frame (lot sign), panel 1.5 x 0.94 at 1.05..2.0
  pre('lotsign', (A) => {
    for (const sx of [-0.62, 0.62]) A('paint', bx(0.07, 2.1, 0.07, sx, 0, -0.04), C.galv);
    A('paint', bx(1.56, 1.0, 0.04, 0, 1.02, -0.04), '#20262b');
  });
  // campus map kiosk: a navy frame on a concrete foot
  pre('kiosk', (A) => {
    A('stone', bx(1.5, 0.15, 0.5, 0, 0, 0), C.conc);
    for (const sx of [-0.66, 0.66]) A('paint', bx(0.1, 2.15, 0.12, sx, 0.15, 0), C.navy);
    A('paint', bx(1.42, 1.15, 0.08, 0, 0.82, -0.02), C.navy);
    A('paint', bx(1.5, 0.12, 0.2, 0, 2.3, 0), C.navy);
  });

  // ---------------------------------------------------------------- placement wrappers (validate, draw, collide)
  const carSpots = [];
  const stats = { benches: 0, bins: 0, tables: 0, stalls: 0, islands: 0, trees: 0 };
  function bench(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.0, { ...opt, tag: 'bench' })) return false;
    place('bench', x, z, ry);
    kit.collideBox(x - Math.sin(ry) * 0.05, z - Math.cos(ry) * 0.05, 1.75, 0.62, -ry, 0.9);
    claim(x, z, 1.1); stats.benches++; return true;
  }
  function bins(x, z, ry, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.65, { ...opt, tag: 'bins' })) return false;
    place('bins', x, z, ry); kit.collideBox(x, z, 1.25, 0.6, -ry, 1.0); claim(x, z, 0.7); stats.bins++; return true;
  }
  function planter(x, z, opt = {}) {
    if (!opt.force && !spotOK(x, z, 0.8, { ...opt, tag: 'planter' })) return false;
    place('planter', x, z, 0); kit.shrub(x, 0.53, z, 0.8, 1.15); kit.collideCircle(x, z, 0.8, 0.55); claim(x, z, 0.85); return true;
  }
  function cafe(x, z, k, opt = {}) {
    if (!opt.force && !spotOK(x, z, 1.25, { ...opt, tag: 'cafe' })) return false;
    place(['cafeO', 'cafeN', 'cafeW'][k % 3], x, z, k * 0.7); kit.collideCircle(x, z, 0.55, 0.8); claim(x, z, 1.3); stats.tables++; return true;
  }
  function tree(x, z, h, kind, r = 1.6) { if (!clearOfPts(x, z, r)) { log.push('tree pts ' + x.toFixed(1) + ',' + z.toFixed(1)); return false; } kit.tree(x, 0, z, h, kind); claim(x, z, r); stats.trees++; return true; }
  // concrete pad (decal) centred at (x, z), w along the local x of rotation ry, d along local z
  const pad = (x, z, w, d, ry, col = C.conc, y = 0.03) => flat('pave', x, z, w, d, -ry, y, col);

  // ---------------------------------------------------------------- 1. surface lots
  const LOTS = [
    { at: [240, -650], tree: 'locust' },
    { at: [-90, -660], tree: 'maple' },
    { at: [75, -915], tree: 'orn' },
    { at: [60, -946], tree: 'locust' },
  ];
  const STALL_W = 2.7, STALL_D = 5.4;
  let lotIdx = 0;
  yield;
  for (const L of LOTS) {
    const ring = findArea('parking', L.at[0], L.at[1]);
    if (!ring) { log.push('lot missing ' + L.at); continue; }
    lotIdx++;
    const inLot = (x, z, m) => pip(x, z, ring) && ringD(x, z, ring) >= m;
    // aisles: service roads (cls 2) crossing the lot, their ends inside the lot pushed out to its edge
    const aisles = [];
    let nR = 0;
    for (const R of ROADS) {
      if (R.cls !== 2) continue;
      if (++nR % 32 === 0) yield;
      let any = false;
      for (let k = 0; k + 1 < R.P.length && !any; k++) for (let t = 0; t <= 1; t += 0.1) { const x = R.P[k][0] + (R.P[k + 1][0] - R.P[k][0]) * t, z = R.P[k][1] + (R.P[k + 1][1] - R.P[k][1]) * t; if (pip(x, z, ring) || ringD(x, z, ring) < R.hw + 1.5) { any = true; break; } }
      if (!any) continue;
      for (let k = 0; k + 1 < R.P.length; k++) {
        let a = R.P[k].slice(), b = R.P[k + 1].slice(); const Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 2) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        if (k === 0 && pip(a[0], a[1], ring)) while (pip(a[0] - dx, a[1] - dz, ring)) { a[0] -= dx; a[1] -= dz; }
        if (k === R.P.length - 2 && pip(b[0], b[1], ring)) while (pip(b[0] + dx, b[1] + dz, ring)) { b[0] += dx; b[1] += dz; }
        aisles.push({ a, b, dx, dz, hw: R.hw, L: Math.hypot(b[0] - a[0], b[1] - a[1]), R });
      }
    }
    yield;
    aisles.sort((p, q) => q.L - p.L);
    // occupancy raster, 0.5 m
    const occ = new Set(), key = (x, z) => Math.round(x * 4) * 1000003 + Math.round(z * 4), ok_ = (x, z) => !occ.has(key(x, z)), mark = (x, z) => occ.add(key(x, z));
    const aisleClear = (x, z, self) => { for (const A of aisles) { const d = segD(x, z, A.a, A.b) - A.hw; if (A === self ? d < -0.05 : d < 0.25) return false; } return true; };
    const rows = [];
    for (const A of aisles) for (const side of [1, -1]) {
      const nx = -A.dz * side, nz = A.dx * side;
      let row = null;
      for (let s = 0.6 + STALL_W / 2; s <= A.L - STALL_W / 2 - 0.3; s += STALL_W) {
        const px = A.a[0] + A.dx * s, pz = A.a[1] + A.dz * s;
        const o0 = A.hw + 0.05, o1 = o0 + STALL_D;
        const samp = [];
        for (const u of [-1.25, 0, 1.25]) for (const o of [o0 + 0.2, o0 + 1.5, (o0 + o1) / 2, o1 - 1.4, o1 - 0.1]) samp.push([px + A.dx * u + nx * o, pz + A.dz * u + nz * o]);
        const good = samp.every(([x, z]) => inLot(x, z, 0.15) && ok_(x, z) && aisleClear(x, z, A));
        if (!good) { if (row) { rows.push(row); row = null; } continue; }
        for (let u = -0.95; u <= 0.95 + 1e-6; u += 0.19) for (let o = o0 + 0.15; o <= o1 - 0.15 + 1e-6; o += 0.2) mark(px + A.dx * u + nx * o, pz + A.dz * u + nz * o);
        if (!row) row = { A, nx, nz, o0, o1, st: [] };
        row.st.push(s);
      }
      if (row) rows.push(row);
      yield;
    }
    // draw rows: lines, wheel stops, islands at the ends of long rows, accessible stalls, pay station, poles
    let firstIsland = true, isl = 0, adaLeft = 2, adaRow = true;
    rows.sort((p, q) => q.st.length - p.st.length);
    for (const row of rows) {
      const { A, nx, nz, o0, o1, st } = row;
      const ang = Math.atan2(nz, nx);   // stall depth direction
      const isIsland = new Set();
      if (st.length >= 6) { isIsland.add(0); isIsland.add(st.length - 1); }
      if (st.length >= 20) isIsland.add(Math.floor(st.length / 2));
      const P = (s, o) => [A.a[0] + A.dx * s + nx * o, A.a[1] + A.dz * s + nz * o];
      const linesAt = new Set();
      const adaHere = adaRow; adaRow = false; const adaK0 = st.length >= 6 ? 1 : 0;
      st.forEach((s, k) => {
        if (isIsland.has(k)) {
          // curbed island: concrete curb, mulch, a tree or a light pole
          const [cx, cz] = P(s, (o0 + o1) / 2 + 0.1);
          const g = kit.box(STALL_W - 0.3, 0.15, STALL_D - 0.3, cx, 0, cz, -ang + Math.PI / 2); put('stone', g, C.curb);
          flat('pave', cx, cz, STALL_D - 0.6, STALL_W - 0.6, ang, 0.155, C.mulch);
          kit.collideBox(cx, cz, STALL_D - 0.3, STALL_W - 0.3, ang, 0.15);
          if (isl % 2 === 0 || st.length < 10) { kit.tree(cx, 0.15, cz, L.tree === 'orn' ? 6 : 8.5, L.tree); claim(cx, cz, 2); stats.trees++; { const [a, b] = P(s - 0.5, o0 + 1.0); kit.shrub(a, 0.15, b, 0.6, 0.9); } }
          else { const [qx, qz] = P(s, o0 + 1.8); place('pole', qx, qz, Math.atan2(A.dx, A.dz), 0.15); kit.collideCircle(qx, qz, 0.3, 8); kit.shrub(...(() => { const [a, b] = P(s, o1 - 1.4); return [a, 0.15, b]; })(), 0.7, 1.0); }
          if (firstIsland) {
            // pay station on the island's aisle end, facing the aisle
            const [qx, qz] = P(s, o0 + 0.75);
            const ry = Math.atan2(-nx, -nz);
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
        { let h = Math.sin(s * 12.9898 + o0 * 78.233 + A.a[0] * 3.7) * 43758.5453; h -= Math.floor(h); if (h < 0.7) { const [cx, cz] = P(s, (o0 + o1) / 2 + 0.15); carSpots.push({ x: cx, z: cz, ang }); } }
        linesAt.add(Math.round((s - STALL_W / 2) * 10)); linesAt.add(Math.round((s + STALL_W / 2) * 10));
        // wheel stop near the head of the stall
        const [wx, wz] = P(s, o1 - 0.55);
        put('stone', kit.box(1.8, 0.13, 0.22, wx, 0.02, wz, -ang + Math.PI / 2), C.concLt);
        if (adaHere && adaLeft > 0 && k >= adaK0) {
          const [cx, cz] = P(s, (o0 + o1) / 2);
          flat('pave', cx, cz, STALL_D - 0.2, STALL_W - 0.15, ang, 0.034, C.blue);
          const ry = Math.atan2(nx, nz);
          face(R_.adaG, 1.3, 1.3, cx - nx * 0.6, 0.056, cz - nz * 0.6, ry + Math.PI, true);
          // the reserved sign on a post at the head
          const [sx, sz] = P(s, o1 + 0.25);
          if (inLot(sx, sz, -0.6) || true) {
            put('paint', cy(0.03, 0.03, 2.0, sx, 0, sz, 6), C.galv);
            face(R_.ada, 0.3, 0.3, sx - nx * 0.04, 1.8, sz - nz * 0.04, Math.atan2(-nx, -nz));
            kit.collideCircle(sx, sz, 0.08, 2);
          }
          adaLeft--;
        }
      });
      for (const sk of linesAt) {
        const s = sk / 10, [cx, cz] = P(s, (o0 + 0.35 + o1) / 2);
        flat('pave', cx, cz, o1 - o0 - 0.35, 0.1, ang, 0.036, C.paint);
      }
      yield;
    }
    // planted medians between back-to-back rows of parallel aisles
    for (let i = 0; i < aisles.length; i++) for (let j = i + 1; j < aisles.length; j++) {
      const A = aisles[i], B = aisles[j];
      if (Math.abs(A.dx * B.dz - A.dz * B.dx) > 0.06) continue;
      const nx = -A.dz, nz = A.dx;
      const sep = (B.a[0] - A.a[0]) * nx + (B.a[1] - A.a[1]) * nz, side = Math.sign(sep), gap = Math.abs(sep) - A.hw - B.hw - 2 * (STALL_D + 0.05);
      if (gap < 1.4 || gap > 7) continue;
      const off = side * (A.hw + STALL_D + 0.05 + gap / 2);
      let run = null; const runs = [];
      for (let s = 0; s <= A.L; s += 0.5) {
        const x = A.a[0] + A.dx * s + nx * off, z = A.a[1] + A.dz * s + nz * off;
        const okk = inLot(x, z, 0.3) && aisleClear(x, z, null) && aisles.every(Q => segD(x, z, Q.a, Q.b) - Q.hw > 1.0);
        if (okk) { if (!run) run = [s, s]; else run[1] = s; } else if (run) { runs.push(run); run = null; }
      }
      if (run) runs.push(run);
      for (const [s0, s1] of runs) {
        if (s1 - s0 < 4) continue;
        const sm = (s0 + s1) / 2, cx = A.a[0] + A.dx * sm + nx * off, cz = A.a[1] + A.dz * sm + nz * off, ang = Math.atan2(A.dz, A.dx);
        put('stone', kit.box(s1 - s0, 0.15, gap - 0.1, cx, 0, cz, -ang), C.curb);
        flat('pave', cx, cz, s1 - s0 - 0.3, gap - 0.4, ang, 0.155, C.mulch);
        kit.collideBox(cx, cz, s1 - s0, gap - 0.1, ang, 0.15);
        const n = Math.max(1, Math.floor((s1 - s0) / 9));
        for (let k = 0; k < n; k++) {
          const s = s0 + (s1 - s0) * (k + 0.5) / n, x = A.a[0] + A.dx * s + nx * off, z = A.a[1] + A.dz * s + nz * off;
          if (k % 3 === 1) { place('pole', x, z, ang, 0.15); kit.collideCircle(x, z, 0.3, 8); }
          else { kit.tree(x, 0.15, z, 8, L.tree); claim(x, z, 2); stats.trees++; }
          kit.shrub(x + A.dx * 2.2, 0.15, z + A.dz * 2.2, 0.65, 1.0, [0.85, 0.95, 0.85]);
        }
      }
    }
    yield;
  }

  // ---------------------------------------------------------------- 2. lot entrance signs and the Beckman monument
  function lotSign(x, z, ry) {
    if (!spotOK(x, z, 0.9, { tag: 'lotsign', road: 0.3 })) return;
    place('lotsign', x, z, ry);
    face(R_.lot, 1.5, 0.94, x + Math.sin(ry) * 0.0, 1.05 + 0.47, z + Math.cos(ry) * 0.0, ry);
    kit.collideBox(x, z, 1.4, 0.2, -ry, 2.1); claim(x, z, 1.0);
  }
  lotSign(262.2, -645.0, Math.PI / 2);     // Uni High lot, from Goodwin
  lotSign(247.0, -678.0, Math.PI);         // Uni High lot, from Stoughton
  lotSign(-127.5, -653.6, -Math.PI / 2);   // Kenney lot, from Wright
  lotSign(116.5, -920.6, Math.PI / 2);     // Beckman circle, from Mathews
  lotSign(116.0, -943.4, Math.PI / 2);     // Beckman east lot, from Mathews
  {
    // Beckman monument: a low brick wall with a stone cap, bronze letters on a granite panel, on the circle drive
    const x = 115.6, z = -910.0, ry = Math.PI / 2;
    if (spotOK(x, z, 1.4, { tag: 'beck', road: 0.4 })) {
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
      put('stone', bx(3.6, 0.25, 0.9, 0, 0, 0).applyMatrix4(m), C.concDk);
      put('brick', bx(3.4, 1.0, 0.6, 0, 0.25, 0).applyMatrix4(m), C.brick);
      put('stone', bx(3.6, 0.12, 0.72, 0, 1.25, 0).applyMatrix4(m), C.stoneCap);
      face(R_.beck, 3.0, 0.66, x + Math.sin(ry) * 0.31, 0.78, z + Math.cos(ry) * 0.31, ry);
      kit.shrub(x - 0.9, 0.04, z - 2.6, 0.7, 1.1); kit.shrub(x - 0.9, 0.04, z + 2.6, 0.7, 1.1);
      flat('pave', x - 0.2, z, 6.4, 2.4, Math.PI / 2, 0.03, C.mulch);
      kit.collideBox(x, z, 3.6, 0.9, -ry, 1.4); claim(x, z, 2.2);
    }
  }

  // ---------------------------------------------------------------- 3. Springfield Avenue
  {
    // bus shelter on the north sidewalk at the head of the Bardeen walk, open to the street
    const sx = -21.5, sz = -608.9;
    if (spotOK(sx, sz, 1.6, { tag: 'shelter', road: 0.2 })) {
      pad(sx, sz + 0.1, 4.8, 2.6, 0, C.concLt, 0.032);
      place('shelter', sx, sz, 0);
      face(R_.route, 1.0, 1.25, sx + 1.79, 1.35, sz - 0.12, -Math.PI / 2);
      face(R_.route, 1.0, 1.25, sx + 1.91, 1.35, sz - 0.12, Math.PI / 2);
      kit.collideBox(sx, sz - 0.7, 3.8, 0.12, 0, 2.5); kit.collideBox(sx - 1.85, sz - 0.1, 0.12, 1.3, 0, 2.5); kit.collideBox(sx + 1.85, sz - 0.1, 0.16, 1.3, 0, 2.5);
      kit.collideBox(sx - 0.3, sz - 0.45, 2.2, 0.4, 0, 0.5);
      claim(sx, sz, 2.4);
      // the stop flag on its pole by the kerb end
      const fx = sx + 3.0, fz = -606.6;
      put('paint', cy(0.04, 0.04, 3.0, fx, 0, fz, 6), C.galv);
      face(R_.bus, 0.45, 0.45, fx, 2.55, fz + 0.03, 0); face(R_.bus, 0.45, 0.45, fx, 2.55, fz - 0.03, Math.PI);
      kit.collideCircle(fx, fz, 0.08, 3); claim(fx, fz, 0.5);
    }
    // the landing at the head of the walk: concrete apron, two planters, the campus map and bins
    pad(-8.5, -608.2, 13, 4.0, 0, C.concLt, 0.03);
    planter(-14.4, -608.6, { road: 0.2 }); planter(-2.8, -608.6, { road: 0.2 });
    {
      const kx = -17.7, kz = -609.6;
      if (spotOK(kx, kz, 0.8, { tag: 'kiosk', road: 0.2 })) {
        place('kiosk', kx, kz, 0);
        face(R_.map, 1.3, 0.98, kx, 1.4, kz + 0.025, 0);
        face(R_.map, 1.3, 0.98, kx, 1.4, kz - 0.065, Math.PI);
        kit.collideBox(kx, kz, 1.5, 0.4, 0, 2.4); claim(kx, kz, 1.0);
      }
    }
    bins(0.8, -610.0, 0, { road: 0.2 });
    // crossings and corners along Springfield
    for (const [x, z, ry] of [[-131.0, -609.2, Math.PI / 2], [117.5, -609.6, 0], [146.5, -612.0, 0], [-128.5, -583.6, Math.PI], [119.5, -584.0, Math.PI], [146.5, -584.2, Math.PI], [-12.5, -583.6, Math.PI]]) bins(x, z, ry, { road: 0.3 });
    // benches facing the street in front of Grainger's lawn and the DCL lawn
    for (const xs of [[92, 86, 98], [40, 34, 46, 28], [-52, -56, -42], [190, 184, 196]]) xs.some(x => bench(x, xs[0] > 140 ? -611.5 : -610.2, 0, { road: 0.4 }));
  }

  // ---------------------------------------------------------------- 4. hero spots: café terraces and the NCSA plaza
  function terrace(x0, x1, z0, z1, bucket, col, border, tables) {
    const bw = 0.35;   // the fill stops at the border (they overlapped 4 mm apart)
    flatPoly(bucket, [[x0 + bw, z0 + bw], [x1 - bw, z0 + bw], [x1 - bw, z1 - bw], [x0 + bw, z1 - bw]], 0.034, col);
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + bw], [x0, x1, z1 - bw, z1], [x0, x0 + bw, z0, z1], [x1 - bw, x1, z0, z1]]) flatPoly('pave', [[a, c], [b, c], [b, d], [a, d]], 0.038, border);
    tables.forEach(([x, z], k) => cafe(x, z, k, { road: 0.3, bld: 0.8 }));
  }
  // ECEB south lawn, by the south doors, facing the walk
  terrace(-122.0, -103.0, -799.6, -790.2, 'brick', C.paver, C.concLt, [[-118.4, -796.6], [-113.0, -793.2], [-107.6, -796.6], [-113.0, -797.3], [-118.4, -792.9], [-107.6, -792.9]]);
  yield;
  planter(-101.4, -797.8, { road: 0.2, bld: 0.8 });
  // ECEB's Wright Street forecourt: pavers from the sidewalk round the Diss-Connections planter to the south-west
  // doors, joining the terrace; benches face the sculpture from the east
  terrace(-137.4, -122.0, -804.6, -789.6, 'brick', C.paverLt, C.concLt, []);
  for (const z of [-793.4, -800.0]) { flat('pave', -125.9, z, 2.4, 1.2, Math.PI / 2, 0.04, C.conc); bench(-125.9, z, -Math.PI / 2, { force: true }); }
  // Siebel north lawn, by the north doors, between the two walks
  terrace(153.4, 165.4, -784.4, -774.4, 'brick', C.paverLt, C.concLt, [[156.4, -781.4], [162.4, -781.4], [155.9, -776.6], [163.0, -776.6]]);
  // NCSA south plaza: pavers out from the doors to the circle, planter benches either side of the main door
  {
    const z0 = -818.4, z1 = -811.6, x0 = 171.0, x1 = 225.5;
    flatPoly('brick', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.034, C.paver);
    flatPoly('pave', [[x0, z1 - 0.4], [x1, z1 - 0.4], [x1, z1], [x0, z1]], 0.038, C.concLt);
    for (const [xa, xb] of [[181.0, 190.0], [209.5, 218.5]]) {
      const cx = (xa + xb) / 2, cz = -815.6;
      put('stone', bx(xb - xa, 0.46, 1.7, cx, 0, cz), C.concLt);
      put('stone', bx(xb - xa - 0.2, 0.03, 1.0, cx, 0.46, cz - 0.25), C.soil);
      for (let k = 0; k < 7; k++) put('paint', bx((xb - xa - 0.5) / 7 - 0.04, 0.06, 0.5, xa + 0.25 + (k + 0.5) * (xb - xa - 0.5) / 7, 0.46, cz + 0.55), C.wood);
      for (let k = 0; k < 4; k++) kit.shrub(xa + 1.2 + k * (xb - xa - 2.4) / 3, 0.48, cz - 0.25, 0.75, 1.2, [0.86, 0.95, 0.86]);
      kit.collideBox(cx, cz, xb - xa, 1.7, 0, 0.5); claim(cx, cz, 2.5);
    }
    bins(195.2, -813.0, 0, { road: 0.1, bld: 0.6 });
  }

  // ---------------------------------------------------------------- 5. benches round the Siebel circle
  // The oval walk north of Siebel is one path that runs round the oval and back to where it started, then on south
  // to the building: benches go on its outer side every ~11 m, and planting beds in the quarters inside it.
  const skipWalks = new Set();
  {
    let circ = null, nLoop = 0;
    for (const R of ROADS) {
      if (R.cls !== 4 || R.P.length < 12 || Math.hypot(R.P[0][0] - 191, R.P[0][1] + 772) > 4) continue;
      for (let k = 6; k < R.P.length; k++) if (Math.hypot(R.P[k][0] - R.P[0][0], R.P[k][1] - R.P[0][1]) < 1.5) { circ = R; nLoop = k; break; }
      if (circ) break;
    }
    if (circ) {
      skipWalks.add(circ);
      const loop = circ.P.slice(0, nLoop + 1);
      let cx = 0, cz = 0; for (const p of loop.slice(0, -1)) { cx += p[0]; cz += p[1]; } cx /= nLoop; cz /= nLoop;
      let acc = 0, next = 5;
      for (let k = 0; k + 1 < loop.length; k++) {
        const a = loop[k], b = loop[k + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 1e-3) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        while (next <= acc + Ls) {
          const t = next - acc; next += 11;
          const px = a[0] + dx * t, pz = a[1] + dz * t;
          let nx = -dz, nz = dx; if ((px - cx) * nx + (pz - cz) * nz < 0) { nx = -nx; nz = -nz; }   // outward
          const off = circ.hw + 1.05, x = px + nx * off, z = pz + nz * off, ry = Math.atan2(-nx, -nz);
          if (!spotOK(x, z, 1.05, { tag: 'circle', road: 0.25, bld: 1.5, skip: new Set([circ]) })) continue;
          pad(px + nx * (circ.hw + 0.8), pz + nz * (circ.hw + 0.8), 2.3, 1.6, ry, C.conc, 0.03);
          bench(x, z, ry, { force: true });
        }
        acc += Ls;
      }
      // planting beds in the lawn quarters between the oval and the walk through it
      for (const a of [0.8, 2.35, 3.9, 5.5]) {
        const x = cx + Math.cos(a) * 8.5, z = cz + Math.sin(a) * 7.5;
        if (!spotOK(x, z, 1.8, { tag: 'bed', road: 0.6 })) continue;
        flat('pave', x, z, 3.4, 3.0, a, 0.035, C.mulch);
        kit.shrub(x - 0.7, 0.04, z, 0.8, 1.3); kit.shrub(x + 0.8, 0.04, z + 0.4, 0.65, 1.1, [1.08, 1.06, 0.85]); kit.shrub(x + 0.1, 0.04, z - 0.8, 0.7, 1.1);
        claim(x, z, 1.9);
      }
    } else log.push('siebel oval not found');
  }
  yield;

  // ---------------------------------------------------------------- 6. benches along every campus walk
  {
    let n = 0;
    const PRI = { 5: 0, 3: 1, 4: 2, 7: 3 };
    const walks = ROADS.filter(R => !skipWalks.has(R) && (R.cls === 3 || R.cls === 5 || R.cls === 7 || (R.cls === 4 && R.hw * 2 >= 2.1)) && R.P.some(p => inArea(p[0], p[1])));
    walks.sort((a, b) => PRI[a.cls] - PRI[b.cls] || b.hw - a.hw);
    const hsh = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
    for (const R of walks) {
      let total = 0; for (let k = 0; k + 1 < R.P.length; k++) total += Math.hypot(R.P[k + 1][0] - R.P[k][0], R.P[k + 1][1] - R.P[k][1]);
      if (total < 18) continue;
      yield;
      const sp = R.cls === 5 || R.cls === 3 ? 22 : 26;
      let acc = 0, next = 8 + hsh(R.i) * 8, side = hsh(R.i + 7) < 0.5 ? 1 : -1;
      for (let k = 0; k + 1 < R.P.length; k++) {
        const a = R.P[k], b = R.P[k + 1], Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ls < 1e-3) continue;
        const dx = (b[0] - a[0]) / Ls, dz = (b[1] - a[1]) / Ls;
        while (next <= acc + Ls) {
          const t = next - acc; next += sp;
          if (next - sp < 6 || total - (next - sp) < 6) continue;
          const px = a[0] + dx * t, pz = a[1] + dz * t;
          if (!inArea(px, pz)) continue;
          for (const sd of [side, -side]) {
            const nx = -dz * sd, nz = dx * sd, off = R.hw + 1.05, x = px + nx * off, z = pz + nz * off;
            const ry = Math.atan2(-nx, -nz);
            if (!spotOK(x, z, 1.05, { tag: 'walk', road: 0.25, bld: 2.0, skip: new Set([R]) }) || roadD(x, z, R) < 0.6) continue;
            // the bench pad reaches back to the walk edge; every third bench gets bins beside it
            const bxp = x + dx * 1.75 + nx * 0.1, bzp = z + dz * 1.75 + nz * 0.1;
            const withBins = n % 3 === 1 && spotOK(bxp, bzp, 0.65, { tag: 'walkbins', road: 0.25, bld: 1.5, skip: new Set([R]) }) && roadD(bxp, bzp, R) > 0.3;
            pad(px + nx * (R.hw + 0.8) + (withBins ? dx * 0.65 : 0), pz + nz * (R.hw + 0.8) + (withBins ? dz * 0.65 : 0), withBins ? 3.6 : 2.3, 1.6, ry, C.conc, 0.03);
            bench(x, z, ry, { force: true });
            if (withBins) bins(bxp, bzp, ry, { force: true });
            n++; side = -sd; break;
          }
        }
        acc += Ls;
      }
    }
  }
  yield;

  // ---------------------------------------------------------------- 7. ornamental trees on the open lawns
  {
    // a light scatter where the lawn is wide and empty (Siebel's north-east corner, CSL's west lawn, Beckman's quad)
    const cand = [[230, -775], [252, -775], [238, -800], [120, -765], [-30, -862], [-20, -840], [0, -855], [-60, -890], [70, -895], [-110, -955], [-60, -962], [20, -968], [95, -965], [160, -870], [240, -872], [-60, -598.5 - 12]];
    const kinds = ['orn', 'maple', 'orn', 'locust'];
    cand.forEach(([x, z], k) => { if (spotOK(x, z, 3.0, { tag: 'lawntree', road: 1.0, bld: 3.0 })) tree(x, z, k % 2 ? 9 : 6.5, kinds[k % 4], 3.0); });
  }

  // ---------------------------------------------------------------- materials and meshes
  const fin = (gs) => gs.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; });
  const mats = [];
  if (G.pave.length) {
    const m = kit.material({ color: '#fefefd', kind: 2, rough: 0.94, vertexColors: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const mesh = yield* kit.mergeSteps(fin(G.pave), m, { shadow: false }); mesh.name = 'ne-pave'; object.add(mesh);
  }
  if (G.brick.length) {
    const m = kit.material({ color: '#fefefd', kind: 0, rough: 0.9, vertexColors: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const mesh = yield* kit.mergeSteps(fin(G.brick), m, { shadow: false }); mesh.name = 'ne-brick'; object.add(mesh);
  }
  if (G.stone.length) { const mesh = yield* kit.mergeSteps(fin(G.stone), kit.material({ color: '#fdfefe', kind: 2, rough: 0.9, vertexColors: true })); mesh.name = 'ne-stone'; object.add(mesh); }
  yield;
  if (G.paint.length) {
    const m = fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.15, vertexColors: true, side: THREE.DoubleSide }));
    const mesh = yield* kit.mergeSteps(fin(G.paint), m); mesh.name = 'ne-paint'; object.add(mesh); mats.push(m);
  }
  yield;
  if (G.glass.length) {
    const m = fogify(new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false }));
    const mesh = yield* kit.mergeSteps(fin(G.glass), m, { shadow: false }); mesh.name = 'ne-glass'; object.add(mesh);
  }
  let glowMat = null, signMat = null;
  if (G.glow.length) {
    glowMat = fogify(new THREE.MeshStandardMaterial({ color: '#2a2a28', emissive: new THREE.Color('#ffefd2'), emissiveIntensity: 0.05, roughness: 0.5 }));
    const mesh = yield* kit.mergeSteps(fin(G.glow), glowMat, { shadow: false }); mesh.name = 'ne-glow'; object.add(mesh);
  }
  if (G.sign.length) {
    signMat = fogify(new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.02, roughness: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const gs = G.sign.map(g => { const q = g.index ? g.toNonIndexed() : g; return q; });
    const mesh = yield* kit.mergeSteps(gs, signMat, { shadow: false }); mesh.name = 'ne-signs'; object.add(mesh);
  }
  { const pc = parkedCars(kit, carSpots, { seed: 31 }); if (pc) { object.add(pc.mesh); stats.cars = pc.n; } }
  object.userData.stats = stats;
  const update = () => {
    const n = U.uNight ? U.uNight.value : 0;
    if (glowMat) glowMat.emissiveIntensity = 0.05 + 2.4 * n;
    if (signMat) signMat.emissiveIntensity = 0.02 + 0.5 * n;
  };
  return { object, update };
}
