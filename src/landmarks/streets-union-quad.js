// Main Quad and Illini Union grounds (round 9): the furniture, planting and everyday life of the Quad at eye level,
// between the building fronts (Altgeld / Henry / English / Lincoln on the west, Natural History / Noyes / Davenport /
// Smith on the east), from the Green Street sidewalk in front of the Union down to Foellinger's plaza.
// References (nothing ships): Wikimedia Commons "Main Quad - UIUC - DSC09116 / DSC09118" (concrete drum bins, the
// flyer-plastered concrete kiosk by the Union, mature elms and oaks in the outer strips, the open middle lawn),
// "UIUC Illini Union and Main Quad", "UIUC main quad", "Foellinger Auditorium ... from mid-quad" (hedge and red
// flower bed along the balustrade), satellite imagery (tree belts in the outer strips, the paved apron in front of
// the Union's Quad terrace, the open central lawn with its diagonal walks).
// The walks themselves are the map's footpaths (ground.js), lamps are global (lamps.js), the Union's terrace,
// patio, planters and north forecourt are in illini-union.js, the fountains and memorials in quad-details.js, the
// bike racks in bike-racks.js. This module adds, checked against all of those:
//  - a paved concrete apron in front of the Union's Quad terrace (panelled, with the walks drawn over it);
//  - elms and the odd bur oak filling the two outer strips and the Union's north lawns, the middle lawn left open;
//  - slatted park benches on concrete pads along the two long walks, round the Union apron and Foellinger's plaza
//    and in the Union's north forecourt (each one sittable: they join the map's bench list);
//  - concrete drum litter bins with blue recycling bins beside them; flyer-plastered concrete kiosks;
//  - campus wayfinding posts in Illini blue and orange whose arrows point at the real buildings;
//  - Quad Day: three pop-up canopies with student-organisation tables, A-frame signs, sidewalk chalk;
//  - orange and blue Adirondack chairs in groups under the trees, two hammocks slung between elms, picnic blankets;
//  - granite bollards where the Union's forecourt meets the Green Street sidewalk; shrub beds along the Union's
//    north front; a clipped hedge and red flower bed along Foellinger's balustrade.
// Five meshes: stone and concrete (vertex colours), painted metal (vertex colours), wood (vertex colours), fabric
// (vertex colours, two-sided) and one canvas atlas (signs, flyers, banners, posters, chalk). Trees and shrubs through
// kit.tree / kit.shrub.
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';

// (treesIn: the area this module looks at, X0 Z0 X1 Z1 below)
export const meta = { name: 'Main Quad and Illini Union grounds', osm: [], detail: true, treesIn: [-170, -360, 170, 200] };

export function* build(kit) {
  const { THREE } = kit;
  const W = kit.world;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;
  let seed = 9091;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const L = { stone: [], metal: [], wood: [], cloth: [] };
  const col = (g, hex) => kit.tint(g, hex);
  const items = [];   // what was placed, for debugging: [kind, x, z]
  const object = new THREE.Group(); object.name = 'union-quad-grounds';

  // ---------------------------------------------------------------- the map around us: walks, buildings, trees
  const [X0, Z0, X1, Z1] = meta.treesIn;
  const SEG = [];                 // [ax, az, bx, bz, hw]
  for (const r of W.roads || []) {
    const [cls, wdm, f] = r; let hit = false;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (x > X0 && x < X1 && z > Z0 && z < Z1) { hit = true; break; } }
    if (!hit) continue;
    for (let i = 0; i + 3 < f.length; i += 2) SEG.push([f[i] / 10, f[i + 1] / 10, f[i + 2] / 10, f[i + 3] / 10, cls <= 2 ? wdm / 20 + 1.5 : wdm / 20]);
  }
  const segNear = (x, z, s) => {
    const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    return [Math.hypot(x - ax - dx * t, z - az - dz * t), dx, dz, ax + dx * t, az + dz * t];
  };
  // distance from (x, z) to the nearest edge of a walk or road (negative: on it)
  const pathD = (x, z) => { let d = 1e9; for (const s of SEG) { if (Math.abs(x - s[0]) > 40 && Math.abs(x - s[2]) > 40) continue; const q = segNear(x, z, s)[0] - s[4]; if (q < d) d = q; } return d; };
  // direction of the nearest walk and the nearest point on its centre line
  const pathAt = (x, z) => {
    let best = 1e9, out = null;
    for (const s of SEG) { const q = segNear(x, z, s); if (q[0] - s[4] < best) { best = q[0] - s[4]; const l = Math.hypot(q[1], q[2]) || 1; out = { d: best, dx: q[1] / l, dz: q[2] / l, px: q[3], pz: q[4], hw: s[4] }; } }
    return out;
  };
  const BL = [];
  for (const b of W.b || []) {
    const f = b[0]; const x = f[0] / 10, z = f[1] / 10;
    if (x < X0 - 60 || x > X1 + 60 || z < Z0 - 60 || z > Z1 + 60) continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]); BL.push(r);
  }
  const pip = (x, z, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
  const bldD = (x, z) => {
    let d = 1e9;
    for (const r of BL) {
      if (pip(x, z, r)) return -1;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const q = segNear(x, z, [r[j][0], r[j][1], r[i][0], r[i][1]])[0]; if (q < d) d = q; }
    }
    return d;
  };
  const AREAS = [];   // parking and plazas: no trees, no lawn furniture
  yield;
  for (const [cls, f] of W.areas || []) {
    if (cls !== 'parking' && cls !== 'plaza') continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]);
    if (r.some(([x, z]) => x > X0 && x < X1 && z > Z0 && z < Z1)) AREAS.push({ cls, r });
  }
  const inArea = (x, z, cls) => AREAS.some(a => (!cls || a.cls === cls) && pip(x, z, a.r));
  const TREES = [];
  { const T = W.trees || []; for (let i = 0; i + 3 < T.length; i += 4) { const x = T[i] / 10, z = T[i + 1] / 10; if (x > X0 && x < X1 && z > Z0 && z < Z1) TREES.push([x, z]); } }
  for (const t of W._lmTrees || []) if (t.kind !== 'shrub' && t.x > X0 && t.x < X1 && t.z > Z0 && t.z < Z1) TREES.push([t.x, t.z]);
  const treeD = (x, z) => { let d = 1e9; for (const [tx, tz] of TREES) { const q = Math.hypot(x - tx, z - tz); if (q < d) d = q; } return d; };
  // spots other systems use: disc golf tees and baskets, quest items, NPCs, cannons, the Eternal Flame, markers,
  // the map's own benches and bike racks
  const AV = [];
  for (const [x, z] of [[0, -152], [-14, -100], [-8, -92], [14, -40], [8, -30], [-14, 22], [-8, 30], [12, 82], [6, 90], [-32, 112], [-34, 100], [-36, 20], [-36, 8], [-38, -62], [-30, -72], [36, -100], [30, -112], [4, -162]]) AV.push([x, z, 4.2]);
  for (const [x, z] of [[-12, 60], [14, 74], [-4, 96], [22, 102], [-18, 108], [8, 44]]) AV.push([x, z, 2.2]);
  for (const [x, z] of [[11, -150], [-16, -28], [27, 123], [-55, -306], [-79.5, -249], [-112.3, -295.7]]) AV.push([x, z, 3]);
  AV.push([-21, -165, 4], [10, 104, 4], [-47.5, 30.9, 5], [48.2, 55.7, 2], [-43, -223.3, 8], [61.1, -179, 5], [-52.6, -209.1, 3], [-112.7, -164.2, 4]);
  for (const p of (W.props && W.props.bench) || []) AV.push([p[0] / 10, p[1] / 10, 2.4]);
  for (const p of (W.props && W.props.bike) || []) AV.push([p[0] / 10, p[1] / 10, 4]);
  const avD = (x, z) => { let d = 1e9; for (const [ax, az, r] of AV) { const q = Math.hypot(x - ax, z - az) - r; if (q < d) d = q; } return d; };
  const claim = (x, z, r) => AV.push([x, z, r]);
  // search outward from a preferred spot for one that passes `ok`
  const findSpot = (x, z, ok, reach = 9) => {
    if (ok(x, z)) return [x, z];
    for (let r = 0.75; r <= reach; r += 0.75) {
      const n = Math.max(6, Math.round(r * 5));
      for (let k = 0; k < n; k++) { const a = k / n * TAU + r; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; }
    }
    return null;
  };
  // the open middle lawn between the two long walks: kept clear of trees and furniture
  const midLawn = (x, z) => z > -158 && z < 117 && Math.abs(x) < 27;

  // ---------------------------------------------------------------- geometry helpers
  const beam = (a, b, w, d, up = V(0, 1, 0)) => {
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
    let side = new THREE.Vector3().crossVectors(up, dir); if (side.lengthSq() < 1e-6) side = new THREE.Vector3().crossVectors(V(1, 0, 0), dir);
    side.normalize(); const u2 = new THREE.Vector3().crossVectors(dir, side).normalize();
    const g = new THREE.BoxGeometry(len, d, w);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(dir, u2, side).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    return g;
  };
  const M4 = (x, y, z, ry) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  const place = (geos, m) => { for (const g of geos) g.applyMatrix4(m); return geos; };
  const lp = (m, x, y, z) => V(x, y, z).applyMatrix4(m);   // local point to world
  const faceTo = (dx, dz) => Math.atan2(dx, dz);           // rotation.y turning local +z toward (dx, dz)
  const cyl = (rt, rb, h, x, y, z, seg = 8) => kit.cyl(rt, rb, h, x, y, z, seg);

  // ---------------------------------------------------------------- the atlas (signs, flyers, banners, chalk)
  const AW = 2048, AH = 1024, U0 = 256;
  const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const FONT = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const rect = (c, r, wc, hc) => ({ x: c * U0, y: r * U0, w: wc * U0, h: hc * U0 });
  // uv rectangle of a pixel box (canvas y down; the texture is flipped)
  const uvOf = (b) => [b.x / AW, 1 - (b.y + b.h) / AH, (b.x + b.w) / AW, 1 - b.y / AH];
  const A = { pos: [], uv: [] };
  // a textured quad: centre c, unit right r and up u, size w x h, uv rect q = [u0, v0, u1, v1]
  const tquad = (c, r, u, w, h, q) => {
    const p = (sx, sy) => c.clone().addScaledVector(r, sx * w / 2).addScaledVector(u, sy * h / 2);
    const a = p(-1, -1), b = p(1, -1), d = p(1, 1), e = p(-1, 1);
    A.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z, a.x, a.y, a.z, d.x, d.y, d.z, e.x, e.y, e.z);
    A.uv.push(q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[1], q[2], q[3], q[0], q[3]);
  };
  const subUV = (q, a0, b0, a1, b1) => [q[0] + (q[2] - q[0]) * a0, q[1] + (q[3] - q[1]) * b0, q[0] + (q[2] - q[0]) * a1, q[1] + (q[3] - q[1]) * b1];
  const wrapText = (text, maxW) => {
    const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  };
  const arrow = (x, y, s, ang, colr) => {
    cx.save(); cx.translate(x, y); cx.rotate(ang); cx.fillStyle = colr;
    cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(s * 0.78, -s * 0.12); cx.lineTo(s * 0.28, -s * 0.12); cx.lineTo(s * 0.28, s);
    cx.lineTo(-s * 0.28, s); cx.lineTo(-s * 0.28, -s * 0.12); cx.lineTo(-s * 0.78, -s * 0.12); cx.closePath(); cx.fill(); cx.restore();
  };
  const NAVY = '#13294b', ORANGE = '#e84a27';

  // wayfinding faces: 256 x 512 cells, two rows of four at the top of the atlas
  const DEST = [
    ['Illini Union', -1, -182], ['Foellinger Auditorium', -2, 121], ['Altgeld Hall', -100, -205], ['Henry Administration Building', -64, -122],
    ['English Building', -62, -18], ['Lincoln Hall', -62, 82], ['Noyes Laboratory', 60, -120], ['Natural History Building', 70, -230],
    ['Davenport Hall', 58, 35], ['Smith Memorial Hall', 92, 168], ['Gregory Hall', -77, 165], ['Main Library', -120, 270], ['Green Street', 0, -325],
  ];
  let faceN = 0;
  const signFace = (x, z, nx, nz) => {
    // the viewer looks along -n; their right is (-fz, fx)
    const fx = -nx, fz = -nz, rx = -fz, rz = fx;
    const list = DEST.map(([n, dx, dz]) => { const vx = dx - x, vz = dz - z, d = Math.hypot(vx, vz); return { n, d, a: Math.atan2(vx * rx + vz * rz, vx * fx + vz * fz) }; }).filter(e => e.d > 30);
    const key = list.filter(e => e.n === 'Illini Union' || e.n === 'Foellinger Auditorium');
    const rest = list.filter(e => !key.includes(e)).sort((a, b) => a.d - b.d).slice(0, 4 - key.length);
    const rows = [...key, ...rest].sort((a, b) => a.a - b.a);
    const b = { x: (faceN % 8) * U0, y: 0, w: U0, h: 2 * U0 }; faceN++;
    cx.fillStyle = NAVY; cx.fillRect(b.x, b.y, b.w, b.h);
    cx.fillStyle = ORANGE; cx.fillRect(b.x, b.y, b.w, 78);
    cx.fillStyle = '#ffffff'; cx.font = FONT(800, 34); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('MAIN QUAD', b.x + b.w / 2, b.y + 41);
    let y = b.y + 112;
    for (const e of rows) {
      const ang = Math.round(e.a / (Math.PI / 4)) * (Math.PI / 4);
      arrow(b.x + 34, y + 12, 17, ang, ORANGE);
      cx.fillStyle = '#ffffff'; cx.font = FONT(700, 25); cx.textAlign = 'left';
      const lines = wrapText(e.n, 178);
      lines.forEach((t, i) => cx.fillText(t, b.x + 64, y + i * 28 + (lines.length === 1 ? 12 : 0)));
      y += Math.max(64, lines.length * 28 + 30);
      cx.fillStyle = 'rgba(255,255,255,0.18)'; cx.fillRect(b.x + 18, y - 18, b.w - 36, 2);
    }
    cx.fillStyle = ORANGE; cx.fillRect(b.x + 18, b.y + b.h - 58, b.w - 36, 4);
    cx.fillStyle = '#c9d2e3'; cx.font = FONT(600, 15); cx.textAlign = 'center';
    cx.fillText('University of Illinois', b.x + b.w / 2, b.y + b.h - 36);
    cx.fillText('Urbana-Champaign', b.x + b.w / 2, b.y + b.h - 17);
    return uvOf(b);
  };

  // flyer collage (512 x 256) for the kiosks
  const FLY = rect(0, 2, 2, 1);
  yield;
  {
    const b = FLY; cx.fillStyle = '#8f8a80'; cx.fillRect(b.x, b.y, b.w, b.h);
    const papers = ['#f4f1e8', '#ffe066', '#ff9f68', '#9ad0f5', '#f7b6d2', '#b8e994', '#ffffff', '#ffd6a5', '#e84a27', '#cfe8ff'];
    const heads = ['OPEN MIC', 'TUTORING', 'FREE PIZZA', 'CLUB FAIR', 'AUDITIONS', 'SUBLET', 'LOST CAT', 'HACKATHON', 'SWING DANCE', 'VOLUNTEER', 'CONCERT', 'BAKE SALE', 'IMPROV', 'STUDY ABROAD', 'CHESS CLUB', 'RIDE SHARE'];
    for (let i = 0; i < 46; i++) {
      const w = 54 + rnd() * 60, h = 66 + rnd() * 54, px = b.x + rnd() * (b.w - 30) - 20, py = b.y + rnd() * (b.h - 30) - 20;
      cx.save(); cx.beginPath(); cx.rect(b.x, b.y, b.w, b.h); cx.clip();
      cx.translate(px + w / 2, py + h / 2); cx.rotate((rnd() - 0.5) * 0.35);
      const pc = papers[Math.floor(rnd() * papers.length)];
      cx.fillStyle = 'rgba(0,0,0,0.25)'; cx.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
      cx.fillStyle = pc; cx.fillRect(-w / 2, -h / 2, w, h);
      const ink = pc === '#e84a27' ? '#ffffff' : ['#13294b', '#1d1d1d', '#a3162d', '#2e5e2e'][Math.floor(rnd() * 4)];
      cx.fillStyle = ink; cx.font = FONT(800, 11); cx.textAlign = 'center'; cx.textBaseline = 'top';
      cx.fillText(heads[Math.floor(rnd() * heads.length)], 0, -h / 2 + 6, w - 6);
      for (let k = 0; k < 5; k++) cx.fillRect(-w / 2 + 6, -h / 2 + 24 + k * 8, (w - 12) * (0.5 + rnd() * 0.5), 3);
      if (rnd() < 0.5) for (let k = 0; k < 6; k++) { cx.fillRect(-w / 2 + 4 + k * (w - 8) / 6, h / 2 - 16, 2, 14); }   // tear-off tabs
      cx.fillStyle = '#d8d8d8'; cx.fillRect(-2, -h / 2 + 1, 4, 3);   // staple
      cx.restore();
    }
  }
  // chalk (alpha): three 512 x 256 panels
  const CH = [rect(2, 2, 2, 1), rect(4, 2, 2, 1), rect(2, 3, 2, 1)];
  yield;
  {
    const pastel = ['#fff3a8', '#ffb3c8', '#a8e6ff', '#c8ffb0', '#ffd0a0', '#e0c8ff', '#ffffff'];
    const pick = () => pastel[Math.floor(rnd() * pastel.length)];
    const chalkText = (t, x, y, px, c, rot = 0) => { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.font = FONT(800, px); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = px * 0.11; cx.strokeStyle = c; cx.strokeText(t, 0, 0); cx.fillStyle = c; cx.globalAlpha = 0.85; cx.fillText(t, 0, 0); cx.restore(); };
    const heart = (x, y, s, c) => { cx.save(); cx.translate(x, y); cx.strokeStyle = c; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(0, s * 0.35); cx.bezierCurveTo(-s, -s * 0.3, -s * 0.4, -s, 0, -s * 0.45); cx.bezierCurveTo(s * 0.4, -s, s, -s * 0.3, 0, s * 0.35); cx.stroke(); cx.restore(); };
    const star = (x, y, s, c) => { cx.save(); cx.translate(x, y); cx.strokeStyle = c; cx.lineWidth = 5; cx.beginPath(); for (let k = 0; k <= 5; k++) { const a = k * 4 * Math.PI / 5 - Math.PI / 2; k ? cx.lineTo(Math.cos(a) * s, Math.sin(a) * s) : cx.moveTo(Math.cos(a) * s, Math.sin(a) * s); } cx.stroke(); cx.restore(); };
    const flower = (x, y, s, c) => { cx.save(); cx.translate(x, y); cx.strokeStyle = c; cx.lineWidth = 5; for (let k = 0; k < 6; k++) { cx.beginPath(); cx.ellipse(Math.cos(k * 1.047) * s * 0.55, Math.sin(k * 1.047) * s * 0.55, s * 0.4, s * 0.22, k * 1.047, 0, TAU); cx.stroke(); } cx.fillStyle = '#ffe066'; cx.beginPath(); cx.arc(0, 0, s * 0.25, 0, TAU); cx.fill(); cx.restore(); };
    for (const b of CH) { cx.clearRect(b.x, b.y, b.w, b.h); }
    // panel 0: QUAD DAY with stars and an arrow to the Union
    { const b = CH[0]; chalkText('QUAD DAY!', b.x + 256, b.y + 92, 82, '#ffb3c8', -0.04); chalkText('join an RSO', b.x + 236, b.y + 170, 44, '#a8e6ff', 0.03);
      star(b.x + 60, b.y + 60, 30, '#fff3a8'); star(b.x + 455, b.y + 190, 26, '#c8ffb0'); heart(b.x + 440, b.y + 70, 34, '#ffd0a0');
      cx.save(); cx.strokeStyle = '#ffffff'; cx.lineWidth = 7; cx.beginPath(); cx.moveTo(b.x + 60, b.y + 215); cx.lineTo(b.x + 150, b.y + 215); cx.moveTo(b.x + 130, b.y + 198); cx.lineTo(b.x + 152, b.y + 215); cx.lineTo(b.x + 130, b.y + 232); cx.stroke(); cx.restore(); }
    yield;
    // panel 1: hopscotch
    { const b = CH[1]; cx.save(); cx.strokeStyle = '#fff3a8'; cx.lineWidth = 7;
      const cells = [[0, 0], [1, 0], [2, -0.5], [2, 0.5], [3, 0], [4, -0.5], [4, 0.5], [5, 0]];
      cells.forEach(([i, j], k) => { const x = b.x + 30 + i * 72, y = b.y + 128 + j * 72 - 36; cx.strokeRect(x, y, 70, 70); chalkText(String(k + 1), x + 35, y + 37, 40, pick()); });
      cx.restore(); flower(b.x + 470, b.y + 128, 40, '#ffb3c8'); }
    yield;
    // panel 2: GO ILLINI, a club notice, hearts
    { const b = CH[2]; chalkText('GO ILLINI', b.x + 250, b.y + 70, 70, '#ffd0a0', 0.02); chalkText('chess club thurs 7pm', b.x + 250, b.y + 150, 38, '#a8e6ff', -0.02);
      chalkText('at the Union', b.x + 250, b.y + 200, 34, '#e0c8ff', 0.01); heart(b.x + 50, b.y + 170, 30, '#ffb3c8'); flower(b.x + 462, b.y + 190, 34, '#c8ffb0'); }
    yield;
    // chalk grain: knock out a share of the pixels so the strokes read as chalk on concrete
    for (const b of CH) {
      const im = cx.getImageData(b.x, b.y, b.w, b.h), d = im.data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { const n = rnd(); if (n < 0.3) d[i + 3] = 0; else d[i + 3] = 255; }
      cx.putImageData(im, b.x, b.y);
      yield;
    }
  }
  yield;
  // A-frame posters (256 x 256 each) and table banners / canopy valances (512 x 64 strips)
  const POST = [rect(6, 2, 1, 1), rect(7, 2, 1, 1)];
  {
    const poster = (b, bg, ink, lines) => {
      cx.fillStyle = bg; cx.fillRect(b.x, b.y, b.w, b.h);
      cx.fillStyle = ink; cx.fillRect(b.x + 10, b.y + 10, b.w - 20, 6); cx.fillRect(b.x + 10, b.y + b.h - 16, b.w - 20, 6);
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      lines.forEach(([t, px], i) => { cx.font = FONT(900, px); cx.fillText(t, b.x + b.w / 2, b.y + 52 + i * (b.h - 90) / Math.max(1, lines.length - 1), b.w - 24); });
    };
    poster(POST[0], '#ffffff', NAVY, [['RSO FAIR', 44], ['TODAY', 40], ['ON THE QUAD', 30], ['11 AM - 3 PM', 26]]);
    poster(POST[1], ORANGE, '#ffffff', [['FREE', 52], ['COOKIES', 46], ['SIGN UP', 34], ['HERE!', 34]]);
  }
  const BAN = rect(0, 3, 2, 1), VAL = rect(4, 3, 2, 1);
  const strips = (b, specs) => specs.map(([bg, ink, t], i) => {
    const s = { x: b.x, y: b.y + i * 64, w: b.w, h: 64 };
    cx.fillStyle = bg; cx.fillRect(s.x, s.y, s.w, s.h);
    cx.fillStyle = ink; cx.font = FONT(900, 38); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, s.x + s.w / 2, s.y + 34, s.w - 30);
    return uvOf(s);
  });
  const BANNERS = strips(BAN, [[NAVY, '#ffffff', 'ASTRONOMY CLUB'], [ORANGE, '#ffffff', 'ROBOTICS TEAM'], ['#2f6f4f', '#ffffff', 'GARDEN COLLECTIVE'], ['#ffffff', NAVY, 'FILM SOCIETY']]);
  const VALS = strips(VAL, [[NAVY, '#ffffff', 'QUAD DAY  -  JOIN US'], [ORANGE, '#ffffff', 'STUDENT ORGANIZATIONS'], ['#f3f1ea', NAVY, 'MEET THE CLUBS'], [NAVY, '#ffb27a', 'SIGN UP TODAY']]);

  // ---------------------------------------------------------------- 1. the paved apron in front of the Union's Quad terrace
  {
    const xa = -46, xb = 24, za = -174.3, zb = -161.4;
    const nx = 20, nz = 4, w = (xb - xa) / nx, d = (zb - za) / nz;
    const shades = ['#b9b5ac', '#b3afa6', '#bdb9b0', '#aeaaa1', '#b6b2a8'];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const g = kit.box(w - 0.03, GROUND.on(GROUND.over), d - 0.03, xa + (i + 0.5) * w, 0, za + (j + 0.5) * d);
      L.stone.push(col(g, shades[Math.floor(rnd() * shades.length)]));
    }
    // joints: a darker underlay that shows in the hairline gaps between the panels
    L.stone.push(col(kit.box(xb - xa, GROUND.over, zb - za, (xa + xb) / 2, 0, (za + zb) / 2), '#7f7b74'));
    items.push(['apron', (xa + xb) / 2, (za + zb) / 2]);
  }

  // ---------------------------------------------------------------- benches
  const SEATS = [];   // sittable points (joined to the map's bench list at the end)
  const parkBench = (x, z, ry, len = 1.85) => {
    const m = M4(x, 0, z, ry), Wd = [], Ir = [], St = [];
    const WOOD = ['#8a5a36', '#7d5232', '#93613b'][Math.floor(rnd() * 3)], IRON = '#232629';
    St.push(col(kit.box(len + 0.55, 0.036, 1.25, 0, 0, -0.08), '#aaa59b'));
    for (let i = 0; i < 4; i++) Wd.push(col(kit.box(len, 0.035, 0.095, 0, 0.42, 0.17 - i * 0.12), WOOD));
    for (let i = 0; i < 3; i++) Wd.push(col(kit.box(len, 0.09, 0.03, 0, 0.55 + i * 0.12, -0.29 - i * 0.025), WOOD));
    for (const sx of [-len / 2 + 0.15, len / 2 - 0.15, 0]) {
      if (sx === 0 && len < 1.6) continue;
      Ir.push(col(kit.box(0.05, 0.42, 0.05, sx, 0, 0.16), IRON), col(kit.box(0.05, 0.42, 0.05, sx, 0, -0.25), IRON));
      Ir.push(col(beam(V(sx, 0.42, -0.26), V(sx, 0.92, -0.35), 0.05, 0.05), IRON));
      Ir.push(col(kit.box(0.05, 0.04, 0.5, sx, 0.38, -0.04), IRON));
      if (sx !== 0) Ir.push(col(beam(V(sx, 0.64, -0.29), V(sx, 0.66, 0.2), 0.055, 0.04), IRON), col(kit.box(0.05, 0.22, 0.04, sx, 0.43, 0.2), IRON));
    }
    L.wood.push(...place(Wd, m)); L.metal.push(...place(Ir, m)); L.stone.push(...place(St, m));
    // block only along the back rest, so sitting (on the seat) is not pushed off it
    const c = lp(m, 0, 0, -0.3); kit.collideBox(c.x, c.z, len, 0.16, -ry, 0.95);
    const s = lp(m, 0, 0, -0.04); SEATS.push([s.x, s.z]);
    claim(x, z, 1.4); items.push(['bench', x, z]);
  };
  // a bench beside a walk at (x, z), facing the walk; returns false if it does not fit
  const benchOK = (x, z, ry, len = 1.85) => {
    const m = M4(x, 0, z, ry);
    for (const [u, v] of [[-len / 2 - 0.2, 0.45], [len / 2 + 0.2, 0.45], [-len / 2 - 0.2, -0.6], [len / 2 + 0.2, -0.6], [0, -0.6]]) {
      const p = lp(m, u, 0, v); if (pathD(p.x, p.z) < 0.15 || bldD(p.x, p.z) < 1.5) return false;
    }
    return avD(x, z) > 0.5 && treeD(x, z) > 1.3;
  };
  // benches along the two long walks: outer side, facing the middle lawn, about every 24 m
  const LINES = [
    { pts: [[-35.2, -160.9], [-33.1, -75.5], [-32.9, -68.5], [-30.8, 46.9]], side: -1 },
    { pts: [[31.8, -154.3], [31.4, -71.9], [30.7, 42.2]], side: 1 },
  ];
  const benchLine = [];
  yield;
  for (const ln of LINES) {
    let last = -1e9, acc = 0;
    for (let i = 0; i + 1 < ln.pts.length; i++) {
      const [ax, az] = ln.pts[i], [bx, bz] = ln.pts[i + 1], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let t = 0; t < len; t += 1.0, acc += 1.0) {
        if (acc - last < 23) continue;
        // outward normal (away from the middle lawn)
        let ox = -dz, oz = dx; if (Math.sign(ox) !== ln.side) { ox = -ox; oz = -oz; }
        const x = ax + dx * t + ox * 2.05, z = az + dz * t + oz * 2.05, ry = faceTo(-ox, -oz);
        if (z < -150 || z > 40) continue;
        if (!benchOK(x, z, ry)) continue;
        parkBench(x, z, ry); benchLine.push([x, z, ry, dx, dz]); last = acc;
      }
    }
    yield;
  }
  // hand-set benches: the Union apron (facing the lawn), Foellinger's plaza (facing the Quad), the Union's north forecourt
  const toWU = (u, v) => [-2.0 + u * Math.cos(0.018) + v * Math.sin(0.018), -228.0 - u * Math.sin(0.018) + v * Math.cos(0.018)];
  const handBenches = [[-28.5, -163.4, 0], [6.5, -163.4, 0], [-15, 112.5, Math.PI], [14.5, 112.5, Math.PI], [-21.5, 108.5, Math.PI], [21, 108.5, Math.PI]];
  for (const v of [-71, -58]) for (const s of [-1, 1]) { const [x, z] = toWU(0.63 + s * 3.25, v); handBenches.push([x, z, faceTo(-s, 0)]); }
  yield;
  for (const [x, z, ry] of handBenches) {
    const p = findSpot(x, z, (px, pz) => benchOK(px, pz, ry), 2.5);
    if (p) parkBench(p[0], p[1], ry);
    yield;
  }

  // ---------------------------------------------------------------- litter and recycling bins
  const binPair = (x, z, ry) => {
    const m = M4(x, 0, z, ry), S = [], Mt = [];
    S.push(col(cyl(0.33, 0.31, 0.84, -0.42, 0, 0, 10), '#b7b0a3'));
    S.push(col(cyl(0.34, 0.34, 0.05, -0.42, 0.82, 0, 10), '#a39d91'));
    S.push(col(cyl(0.27, 0.27, 0.02, -0.42, 0.86, 0, 10), '#2c2c2b'));
    // aggregate speckle bands
    for (let k = 0; k < 3; k++) S.push(col(cyl(0.334, 0.33, 0.035, -0.42, 0.2 + k * 0.22, 0, 10), '#a49d90'));
    Mt.push(col(kit.box(0.5, 0.9, 0.46, 0.2, 0, 0), '#1f56a8'));
    Mt.push(col(kit.box(0.54, 0.06, 0.5, 0.2, 0.9, 0), '#e9e9e4'));
    Mt.push(col(kit.box(0.26, 0.02, 0.1, 0.2, 0.961, 0.08), '#1b1b1b'));       // slot in the lid
    Mt.push(col(kit.box(0.34, 0.24, 0.01, 0.2, 0.5, 0.235), '#f2f2ee'));      // recycling label
    Mt.push(col(kit.box(0.2, 0.03, 0.012, 0.2, 0.66, 0.237), '#2e7d32'));
    L.stone.push(...place(S, m)); L.metal.push(...place(Mt, m));
    const a = lp(m, -0.42, 0, 0), b = lp(m, 0.2, 0, 0);
    kit.collideCircle(a.x, a.z, 0.36, 0.9); kit.collideCircle(b.x, b.z, 0.32, 0.95);
    claim(x, z, 1.2); items.push(['bin', x, z]);
  };
  const binOK = (x, z) => pathD(x, z) > 0.35 && pathD(x, z) < 1.6 && bldD(x, z) > 1.5 && avD(x, z) > 0.3 && treeD(x, z) > 1.0;
  // beside every other long-walk bench, a step along the walk
  benchLine.forEach(([x, z, ry, dx, dz], i) => {
    if (i % 2) return;
    for (const s of [1, -1]) { const px = x + dx * 1.9 * s, pz = z + dz * 1.9 * s; if (binOK(px, pz)) { binPair(px, pz, ry); break; } }
  });
  for (const [x, z, ry] of [[-33.0, -163.2, 0], [21.5, -163.3, 0], [-1.6, -163.2, 0], [-18.5, 113, Math.PI], [18.5, 113, Math.PI], [-4.4, -306, Math.PI / 2], [-31.5, 120.3 - 2.5, 0], [33, 116, 0]]) {
    const p = findSpot(x, z, (px, pz) => pathD(px, pz) > 0.3 && bldD(px, pz) > 1.5 && avD(px, pz) > 0.2, 3);
    if (p) binPair(p[0], p[1], ry);
  }

  // ---------------------------------------------------------------- flyer kiosks (concrete columns)
  const kiosk = (x, z) => {
    const S = [];
    S.push(col(cyl(0.6, 0.62, 0.12, x, 0, z, 12), '#9c968a'));
    S.push(col(cyl(0.54, 0.54, 2.0, x, 0.1, z, 12), '#b2ac9f'));
    S.push(col(cyl(0.63, 0.6, 0.12, x, 2.1, z, 12), '#a7a194'));
    S.push(col(cyl(0.4, 0.6, 0.14, x, 2.22, z, 12), '#9f998c'));
    L.stone.push(...S);
    // the flyer band, mapped round the column (two halves of the collage)
    const n = 14, r = 0.556, y0 = 0.95, y1 = 1.95;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, am = (a0 + a1) / 2;
      const c = V(x + Math.cos(am) * r, (y0 + y1) / 2, z + Math.sin(am) * r), rr = V(-Math.sin(am), 0, Math.cos(am));
      const t0 = (k % 7) / 7, t1 = (k % 7 + 1) / 7, q = uvOf(FLY);
      tquad(c, rr.negate(), V(0, 1, 0), 2 * r * Math.sin(Math.PI / n) + 0.004, y1 - y0, subUV(q, k < 7 ? t0 : 1 - t1, 0, k < 7 ? t1 : 1 - t0, 1));
    }
    kit.collideCircle(x, z, 0.62, 2.3); claim(x, z, 1.8); items.push(['kiosk', x, z]);
  };
  for (const [x, z] of [[-14.5, -163.6], [-37.0, -73.2], [35.5, -66]]) {
    const p = findSpot(x, z, (px, pz) => pathD(px, pz) > 0.7 && bldD(px, pz) > 2 && avD(px, pz) > 0.4 && treeD(px, pz) > 1.5, 4);
    if (p) kiosk(p[0], p[1]);
  }

  // ---------------------------------------------------------------- wayfinding posts
  const signPost = (x, z, nx, nz) => {
    const ry = faceTo(nx, nz), m = M4(x, 0, z, ry), Mt = [];
    for (const s of [-1, 1]) Mt.push(col(kit.box(0.07, 2.35, 0.07, s * 0.33, 0, 0), '#2a2d31'), col(kit.box(0.11, 0.06, 0.11, s * 0.33, 2.35, 0), '#2a2d31'));
    Mt.push(col(kit.box(0.74, 1.26, 0.05, 0, 0.98, 0), NAVY));
    Mt.push(col(kit.box(0.78, 0.04, 0.07, 0, 2.24, 0), '#2a2d31'));
    L.metal.push(...place(Mt, m));
    L.stone.push(...place([col(kit.box(0.95, 0.05, 0.3, 0, 0, 0), '#a29c90')], m));
    const front = signFace(x, z, nx, nz), back = signFace(x, z, -nx, -nz);
    // each face seen from its own side: its right is the viewer's right
    const c = V(x, 1.61, z);
    tquad(c.clone().add(V(nx, 0, nz).multiplyScalar(0.027)), V(nz, 0, -nx), V(0, 1, 0), 0.7, 1.22, front);
    tquad(c.clone().add(V(-nx, 0, -nz).multiplyScalar(0.027)), V(-nz, 0, nx), V(0, 1, 0), 0.7, 1.22, back);
    kit.collideBox(x, z, 0.8, 0.18, -ry, 2.4); claim(x, z, 1.2); items.push(['sign', x, z]);
  };
  for (const [x, z, nx, nz] of [[13.5, -164.1, 0, 1], [-36.6, -58.5, 0, 1], [34.8, -51, 0, 1], [32.6, 114, 0, -1]]) {
    const p = findSpot(x, z, (px, pz) => pathD(px, pz) > 0.5 && pathD(px, pz) < 2.5 && bldD(px, pz) > 2 && avD(px, pz) > 0.3 && treeD(px, pz) > 1.5, 4);
    if (p) signPost(p[0], p[1], nx, nz);
  }

  // ---------------------------------------------------------------- Quad Day: canopies, tables, A-frames
  const aFrame = (x, z, ry, poster) => {
    const m = M4(x, 0, z, ry), Mt = [];
    const tilt = 0.27, h = 0.95, pw = 0.6;
    for (const s of [-1, 1]) {
      const top = V(0, h, 0), foot = V(0, 0, s * h * Math.tan(tilt));
      for (const e of [-1, 1]) Mt.push(col(beam(V(e * pw / 2, top.y, 0), V(e * pw / 2, 0, foot.z), 0.035, 0.035), '#1e1f21'));
      Mt.push(col(beam(V(-pw / 2, h - 0.02, s * 0.005), V(pw / 2, h - 0.02, s * 0.005), 0.035, 0.035), '#1e1f21'));
      // the panel and its poster
      const n = V(0, Math.sin(tilt), s * Math.cos(tilt)).normalize(), mid = V(0, h * 0.52, s * h * 0.48 * Math.tan(tilt));
      const up = V(0, 1, -s * Math.tan(tilt)).normalize();
      Mt.push(col(beam(mid.clone().addScaledVector(up, -0.4), mid.clone().addScaledVector(up, 0.4), pw - 0.02, 0.018, n), '#2b2c2e'));
      const cw = lp(m, mid.x, mid.y, mid.z).addScaledVector(V(0, n.y, n.z).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)), 0.012);
      const rw = V(s, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)), uw = up.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(ry));
      tquad(cw, rw, uw, pw - 0.08, 0.72, uvOf(POST[poster]));
    }
    L.metal.push(...place(Mt, m));
    kit.collideBox(x, z, pw + 0.1, 0.55, -ry, 1.0); items.push(['aframe', x, z]);
  };
  const folding = (m, u, v, ry2) => {   // a grey folding chair at local (u, v) of m, facing ry2 (local)
    const mm = m.clone().multiply(M4(u, 0, v, ry2)), Mt = [];
    Mt.push(col(kit.box(0.42, 0.03, 0.4, 0, 0.45, 0), '#4a4d52'), col(kit.box(0.42, 0.32, 0.03, 0, 0.6, -0.21), '#4a4d52'));
    for (const s of [-1, 1]) { Mt.push(col(beam(V(s * 0.19, 0, 0.2), V(s * 0.19, 0.92, -0.22), 0.025, 0.025), '#303236'), col(beam(V(s * 0.19, 0, -0.22), V(s * 0.19, 0.45, 0.12), 0.025, 0.025), '#303236')); }
    L.metal.push(...place(Mt, mm));
  };
  const orgTable = (m, banner, cloth) => {
    const Cl = [], Mt = [], St = [];
    Mt.push(col(kit.box(1.8, 0.04, 0.75, 0, 0.72, 0), '#f1f0ec'));
    Cl.push(col(kit.box(1.84, 0.7, 0.79, 0, 0.03, 0), cloth));
    for (const [u, w, h, c] of [[-0.55, 0.24, 0.05, '#ffe066'], [-0.25, 0.22, 0.03, '#f4f1e8'], [0.62, 0.3, 0.02, '#ffffff']]) St.push(col(kit.box(w, h, 0.3, u, 0.76, 0.05), c));
    St.push(col(cyl(0.11, 0.09, 0.13, 0.2, 0.76, -0.05, 8), '#d8e6ee'), col(cyl(0.1, 0.1, 0.02, 0.2, 0.88, -0.05, 8), '#e84a27'));
    L.cloth.push(...place(Cl, m)); L.metal.push(...place(Mt, m)); L.stone.push(...place(St, m));
    const c = lp(m, 0, 0.47, 0.401), r = V(1, 0, 0).transformDirection(m), up = V(0, 1, 0);
    tquad(c, r, up, 1.6, 0.2, banner);
    folding(m, -0.45, -0.85, 0); folding(m, 0.45, -0.85, 0.15);
    const w = lp(m, 0, 0, 0); kit.collideBox(w.x, w.z, 1.9, 0.85, Math.atan2(r.z, r.x), 0.8);
  };
  const canopy = (x, z, ry, fab, banner, valance) => {
    const m = M4(x, 0, z, ry), Mt = [], Cl = [];
    const S = 1.48, H = 2.2, AP = 2.85;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      Mt.push(col(kit.box(0.045, H, 0.045, sx * S, 0, sz * S), '#cfd2d4'));
      Mt.push(col(kit.box(0.14, 0.03, 0.14, sx * S, 0, sz * S), '#9a9ea2'));
      Cl.push(col(kit.box(0.22, 0.12, 0.3, sx * (S - 0.05), 0, sz * (S + 0.2)), '#3a3d40'));   // weight bag
      const p = lp(m, sx * S, 0, sz * S); kit.collideCircle(p.x, p.z, 0.12, 2.2);
    }
    // scissor truss along each side under the roof
    for (const [a, b] of [[[-S, -S], [S, -S]], [[S, -S], [S, S]], [[S, S], [-S, S]], [[-S, S], [-S, -S]]]) {
      Mt.push(col(beam(V(a[0], H - 0.3, a[1]), V(b[0], H, b[1]), 0.025, 0.025), '#bfc3c6'), col(beam(V(a[0], H, a[1]), V(b[0], H - 0.3, b[1]), 0.025, 0.025), '#bfc3c6'));
      Mt.push(col(beam(V(a[0], H, a[1]), V(0, AP - 0.05, 0), 0.025, 0.025), '#bfc3c6'));
    }
    // roof: four sloped panels to the peak, a little overhang; valances round the edge
    const o = S + 0.06, pk = V(0, AP, 0), cn = [V(-o, H + 0.02, -o), V(o, H + 0.02, -o), V(o, H + 0.02, o), V(-o, H + 0.02, o)];
    const pos = []; for (let k = 0; k < 4; k++) { const a = cn[k], b = cn[(k + 1) % 4]; pos.push(a.x, a.y, a.z, pk.x, pk.y, pk.z, b.x, b.y, b.z); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals();
    Cl.push(col(rg, fab));
    for (const [cxl, czl, w, rot] of [[0, -o, 2 * o, 0], [0, o, 2 * o, 0], [-o, 0, 2 * o, Math.PI / 2], [o, 0, 2 * o, Math.PI / 2]]) Cl.push(col(kit.box(w, 0.26, 0.01, cxl, H - 0.24, czl, rot), fab));
    L.metal.push(...place(Mt, m)); L.cloth.push(...place(Cl, m));
    // valance lettering, front and back
    const rw = V(1, 0, 0).transformDirection(m);
    tquad(lp(m, 0, H - 0.11, o + 0.008), rw, V(0, 1, 0), 2 * o - 0.1, 0.24, valance);
    tquad(lp(m, 0, H - 0.11, -o - 0.008), rw.clone().negate(), V(0, 1, 0), 2 * o - 0.1, 0.24, valance);
    orgTable(m.clone().multiply(M4(0, 0, 0.25, 0)), banner, ['#13294b', '#e84a27', '#2f6f4f', '#f3f1ea'][BANNERS.indexOf(banner)] || '#13294b');
    claim(x, z, 3.0); items.push(['canopy', x, z]);
  };
  const canopyOK = (x, z) => {
    for (const [u, v] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7], [0, 0]]) if (pathD(x + u, z + v) < 0.2 || bldD(x + u, z + v) < 1) return false;
    return avD(x, z) > 0 && treeD(x, z) > 2.5;
  };
  const CAN = [[-42.6, -166.0, NAVY, 0, 0], [-37.6, -166.0, ORANGE, 1, 1], [22.6, -166.4, '#f3f1ea', 3, 2]];
  yield;
  for (const [x, z, fab, bi, vi] of CAN) {
    const p = findSpot(x, z, canopyOK, 2);
    if (!p) continue;
    canopy(p[0], p[1], 0, fab, BANNERS[bi], VALS[vi]);
    for (const [du, dv] of [[0.9, 2.55], [-0.9, 2.55], [0.9, 2.15], [-0.9, 2.15]]) {
      const ax = p[0] + du, az = p[1] + dv;
      if (pathD(ax, az) > 0.2 && pathD(ax - 0.35, az + 0.3) > 0.05 && pathD(ax + 0.35, az + 0.3) > 0.05 && avD(ax, az) > -3.2) { aFrame(ax, az, 0, bi % 2); break; }
    }
  }
  // a fourth table without a canopy by the west walk, under the trees (the Astronomy Club's telescope poster)
  {
    const p = findSpot(-39.5, -132, (px, pz) => pathD(px, pz) > 1.3 && pathD(px, pz) < 3 && avD(px, pz) > 0.5 && treeD(px, pz) > 2.2 && bldD(px, pz) > 3, 6);
    if (p) { const at = pathAt(p[0], p[1]); const ry = faceTo(at.px - p[0], at.pz - p[1]); orgTable(M4(p[0], 0, p[1], ry), BANNERS[2], '#2f6f4f'); claim(p[0], p[1], 2.5); items.push(['table', p[0], p[1]]); }
  }

  // ---------------------------------------------------------------- sidewalk chalk on the walks
  const chalk = (x, z, panel, w = 2.0, len = 4.0, flip = false) => {
    const at = pathAt(x, z); if (!at || at.d > 0.2) return;
    // lying flat along the walk, read from the middle of the Quad: the text's "up" points away from it
    const c = V(at.px, z < -150 ? GROUND.on(GROUND.over, 2) : 0.072, at.pz);   // (on the Union's forecourt, or on the walks)
    let u = V(-at.dz, 0, at.dx); if (u.x * (at.px - 0) + u.z * (at.pz + 20) < 0) u.negate();
    if (flip) u.negate();
    const r = new THREE.Vector3().crossVectors(u, V(0, 1, 0));   // so that r x u points up
    tquad(c, r, u, len, Math.min(w, at.hw * 2 - 0.15), uvOf(CH[panel]));
    items.push(['chalk', at.px, at.pz]);
  };
  chalk(-7.5, -160.9, 0); chalk(-25.5, -161.0, 1); chalk(-2.4, -109.4, 2); chalk(-33.1, -40, 0); chalk(31.2, -30, 2);

  // ---------------------------------------------------------------- trees: the outer strips and the Union's north lawns
  const treeOK = (x, z) => pathD(x, z) > 2.4 && bldD(x, z) > 6 && treeD(x, z) > 8.5 && avD(x, z) > 1.5 && !midLawn(x, z) && !inArea(x, z) && Math.abs(x) < 118;
  const planted = [];
  const plant = (x, z, h, kind) => { kit.tree(x, 0, z, h, kind); TREES.push([x, z]); planted.push([x, z]); items.push(['tree', x, z]); };
  yield;
  {
    const rows = [[-41.5, -150, 112], [-52, -144, 116], [42.5, -150, 112], [51.5, -144, 104]];
    for (const [x0, z0, z1] of rows) {
      for (let z = z0; z <= z1; z += 11) {
        const x = x0 + (rnd() - 0.5) * 2.4, zz = z + (rnd() - 0.5) * 3;
        if (!treeOK(x, zz)) continue;
        plant(x, zz, 13.5 + rnd() * 3.5, rnd() < 0.8 ? 'elm' : 'oak');
      }
    }
    // the Union's north lawns, either side of the forecourt
    for (const [x, z] of [[-24, -302], [-36, -290], [-18, -284], [16, -303], [29, -291], [14, -283], [-40, -308], [38, -305]]) {
      const p = findSpot(x, z, treeOK, 4); if (p) plant(p[0], p[1], 12 + rnd() * 3, rnd() < 0.7 ? 'elm' : 'oak');
    }
  }

  // ---------------------------------------------------------------- hammocks between two elms
  const hammock = (ax, az, bx, bz, fab) => {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, sx = -dz, sz = dx;
    const A0 = V(ax + dx * 0.4, 1.62, az + dz * 0.4), B0 = V(bx - dx * 0.4, 1.62, bz - dz * 0.4);
    const inset = 0.75, NU = 12, NV = 5, Lb = len - 0.8 - 2 * inset;
    const yEnd = 1.18, sag = 0.5;
    const P = (t, v) => {
      const hw = 0.06 + 0.5 * Math.pow(Math.sin(Math.PI * t), 0.55), s = (v * 2 - 1);
      const along = 0.4 + inset + t * Lb, y = yEnd - sag * 4 * t * (1 - t) - 0.13 * (1 - s * s) * Math.sin(Math.PI * t);
      return V(ax + dx * along + sx * s * hw, y, az + dz * along + sz * s * hw);
    };
    const pos = [], cl = [], c1 = new THREE.Color(fab), c2 = c1.clone().multiplyScalar(0.8);
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = P(i / NU, j / NV), b = P((i + 1) / NU, j / NV), c = P((i + 1) / NU, (j + 1) / NV), d = P(i / NU, (j + 1) / NV);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      const k = (j % 2) ? c2 : c1; for (let q = 0; q < 6; q++) cl.push(k.r, k.g, k.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    L.cloth.push(g);
    // suspension: a fan of cords from each gathered end to the strap, and the tree straps
    for (const [anchor, t] of [[A0, 0], [B0, 1]]) {
      for (let j = 0; j <= 4; j++) L.cloth.push(col(beam(anchor, P(t, j / 4), 0.012, 0.012), '#d9cfb8'));
      const tc = t ? V(bx, 1.62, bz) : V(ax, 1.62, az);
      L.cloth.push(col(new THREE.CylinderGeometry(0.43, 0.43, 0.05, 10, 1, true).translate(tc.x, 1.62, tc.z), '#2d2f33'));
    }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2; kit.collideBox(mx, mz, len - 1.6, 0.7, Math.atan2(dz, dx), 1.2);
    claim(mx, mz, 2.5); items.push(['hammock', mx, mz]);
  };
  yield;
  {
    let made = 0;
    const tries = [[-46, -100], [47, -128], [-47, 60], [46, -20], [-46, 95]];
    for (const [x0, z0] of tries) {
      if (made >= 2) break;
      const ok = (x, z) => {
        const a = [x, z - 2.25], b = [x, z + 2.25];
        if (!treeOK(a[0], a[1]) || !treeOK(b[0], b[1])) return false;
        for (let t = 0; t <= 1; t += 0.2) { const px = x, pz = z - 2.25 + 4.5 * t; if (pathD(px, pz) < 1.2 || bldD(px, pz) < 3) return false; }
        return true;
      };
      const p = findSpot(x0, z0, ok, 8);
      if (!p) continue;
      const [x, z] = p;
      plant(x, z - 2.25, 12.5 + rnd() * 2, 'elm'); plant(x, z + 2.25, 13 + rnd() * 2, 'elm');
      hammock(x, z - 2.25, x, z + 2.25, made ? '#2f6db5' : '#e8742a');
      made++;
      yield;
    }
  }
  yield;

  // ---------------------------------------------------------------- Adirondack chairs in groups under the trees
  const adirondack = (x, z, ry, paint) => {
    const m = M4(x, 0, z, ry), Wd = [];
    const c = (g) => Wd.push(col(g, paint));
    // seat slats sloping back, the fanned back, the wide flat arms, legs
    for (let k = 0; k < 5; k++) { const u = -0.24 + k * 0.12; c(beam(V(u, 0.38, 0.28), V(u, 0.3, -0.22), 0.09, 0.025)); }
    for (let k = 0; k < 5; k++) { const u = -0.22 + k * 0.11, top = V(u * 1.25, 0.98, -0.62), bot = V(u, 0.3, -0.22); c(beam(bot, top, 0.085, 0.022)); }
    c(beam(V(-0.3, 0.62, -0.42), V(0.3, 0.62, -0.42), 0.04, 0.05));
    for (const s of [-1, 1]) {
      c(kit.box(0.15, 0.025, 0.72, s * 0.37, 0.58, 0.02));
      c(kit.box(0.06, 0.58, 0.07, s * 0.36, 0, 0.3));
      c(beam(V(s * 0.31, 0.02, -0.5), V(s * 0.31, 0.4, 0.36), 0.05, 0.08));
      c(beam(V(s * 0.36, 0.58, -0.32), V(s * 0.33, 0.4, -0.3), 0.05, 0.05));
    }
    L.wood.push(...place(Wd, m));
    const p = lp(m, 0, 0, -0.08); kit.collideCircle(p.x, p.z, 0.42, 0.9);
    items.push(['chair', x, z]);
  };
  {
    const groups = [[-45, -112, 4], [44, -78, 3], [-44, 40, 3], [41, 70, 4], [-28, -296, 3]];
    const PAINT = ['#e8742a', '#2a4f8f', '#e8742a', '#f2efe6', '#2a4f8f'];
    for (const [x0, z0, n] of groups) {
      const ok = (x, z) => pathD(x, z) > 3.0 && bldD(x, z) > 4 && avD(x, z) > 2.2 && treeD(x, z) > 2.2 && !inArea(x, z) && !midLawn(x, z);
      const p = findSpot(x0, z0, ok, 9);
      if (!p) continue;
      const a0 = rnd() * TAU;
      for (let k = 0; k < n; k++) {
        const a = a0 + k * TAU / n + (rnd() - 0.5) * 0.3, r = 1.55 + rnd() * 0.25;
        const x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r;
        adirondack(x, z, faceTo(p[0] - x, p[1] - z) + (rnd() - 0.5) * 0.5, PAINT[(k + Math.floor(x0)) % PAINT.length]);
      }
      // a low side table in the middle
      L.wood.push(col(kit.box(0.5, 0.04, 0.5, p[0], 0.42, p[1], a0), '#8a5a36'), col(kit.box(0.4, 0.42, 0.04, p[0], 0, p[1], a0), '#7d5232'));
      claim(p[0], p[1], 3.2);
    }
  }

  // ---------------------------------------------------------------- picnic blankets on the lawn
  const blanket = (x, z, ry, c1, c2) => {
    const m = M4(x, 0, z, ry), n = 8, w = 1.7, d = 1.35, pos = [], cl = [];
    const A1 = new THREE.Color(c1), A2 = new THREE.Color(c2), Wh = new THREE.Color('#f4f1e8');
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
      const x0 = -w / 2 + i * w / n, x1 = x0 + w / n, z0 = -d / 2 + j * d / 6, z1 = z0 + d / 6, y = 0.028 + 0.004 * Math.sin(i * 1.7 + j);
      pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
      const k = (i % 2 === 0 && j % 2 === 0) ? Wh : (i % 2 === 0 || j % 2 === 0) ? A1 : A2;
      for (let q = 0; q < 6; q++) cl.push(k.r, k.g, k.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    L.cloth.push(g.applyMatrix4(m));
    const S = [col(kit.box(0.24, 0.035, 0.17, 0.42, 0.03, 0.2, 0.3), '#a3162d'), col(kit.box(0.22, 0.03, 0.16, 0.45, 0.065, 0.18, 0.1), '#1f4e9a'),
      col(cyl(0.035, 0.035, 0.22, -0.5, 0.03, -0.35, 8), '#e84a27'), col(kit.box(0.34, 0.36, 0.2, -0.62, 0.03, 0.4, 0.5), '#3b4a5c')];
    L.stone.push(...place(S, m)); items.push(['blanket', x, z]);
  };
  for (const [x, z, c1, c2] of [[-9, -45, '#c8102e', '#7a0a1c'], [14, 8, '#2a4f8f', '#13294b'], [-45, -60 + 30, '#e8742a', '#b5531b']]) {
    const p = findSpot(x, z, (px, pz) => pathD(px, pz) > 2 && avD(px, pz) > 1 && treeD(px, pz) > 2, 7);
    if (p) { blanket(p[0], p[1], rnd() * TAU, c1, c2); claim(p[0], p[1], 1.8); }
  }

  // ---------------------------------------------------------------- the Union's north forecourt: shrub beds, bollards
  {
    // beds along the north front, clear of the portico, doors and walks
    for (const [u0, u1, v] of [[-42.0, -26.2, -52.6], [-24.2, -8.6, -45.5], [9.6, 24.8, -45.3], [26.6, 42.8, -52.5]]) {
      const [cxw, czw] = toWU((u0 + u1) / 2, v), len = u1 - u0;
      L.stone.push(col(kit.box(len, 0.07, 1.6, cxw, 0, czw, 0.018), '#4c3a2b'));
      L.stone.push(col(kit.box(len + 0.12, 0.11, 0.1, ...[toWU((u0 + u1) / 2, v - 0.85)].flatMap(([a, b]) => [a, 0, b]), 0.018), '#a9a59d'));
      for (let u = u0 + 0.6; u < u1 - 0.3; u += 1.15) {
        const [x, z] = toWU(u + (rnd() - 0.5) * 0.2, v + (rnd() - 0.5) * 0.2);
        if (pathD(x, z) < 0.9) continue;
        kit.shrub(x, 0.07, z, 0.95 + rnd() * 0.2, 1.25, [0.84, 0.92, 0.84]);
      }
    }
    // granite bollards where the forecourt walk meets the Green Street sidewalk
    const S = [];
    for (const du of [-2.1, -0.7, 0.7, 2.1]) {
      const [x, z] = toWU(0.63 + du, -91.2);
      S.push(col(cyl(0.16, 0.17, 0.78, x, 0, z, 10), '#b3aea5'), col(new THREE.SphereGeometry(0.16, 10, 5, 0, TAU, 0, Math.PI / 2).translate(x, 0.78, z), '#bdb8af'));
      S.push(col(cyl(0.175, 0.175, 0.04, x, 0.6, z, 10), '#8f8a82'));
      kit.collideCircle(x, z, 0.18, 0.9); items.push(['bollard', x, z]);
    }
    L.stone.push(...S);
  }
  yield;

  // ---------------------------------------------------------------- Foellinger: hedge and red flower bed along the balustrade
  {
    const blooms = (x, y, z, h, w, n, cols, s = 0.045) => {
      const pos = [], cl = [], C = cols.map(c => new THREE.Color(c));
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, rr = Math.sqrt(rnd()) * w * 0.5, cx2 = x + Math.cos(a) * rr, cz2 = z + Math.sin(a) * rr, cy = y + h * (0.75 + rnd() * 0.3), r = s * (0.7 + rnd() * 0.6);
        const c = C[Math.floor(rnd() * C.length)], b = rnd() * TAU;
        const T = [cx2, cy + r * 0.5, cz2], D = [cx2, cy - r * 0.3, cz2], E = [0, 1, 2, 3].map(j => [cx2 + Math.cos(b + j * 1.571) * r, cy, cz2 + Math.sin(b + j * 1.571) * r]);
        for (let j = 0; j < 4; j++) { const P1 = E[j], P2 = E[(j + 1) % 4]; pos.push(...T, ...P2, ...P1, ...D, ...P1, ...P2); for (let q = 0; q < 6; q++) cl.push(c.r, c.g, c.b); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return g;
    };
    const ZB = 120.62, DEP = 1.0;
    for (const [xa, xb] of [[-27.4, -25.7], [-21.9, 21.4], [25.2, 26.4]]) {
      const len = xb - xa, xm = (xa + xb) / 2;
      L.stone.push(col(kit.box(len, 0.1, DEP, xm, 0, ZB - DEP / 2), '#4a3626'));
      // clipped box behind (against the balustrade), red begonias in front
      for (let x = xa + 0.4; x < xb - 0.2; x += 0.75) kit.shrub(x + (rnd() - 0.5) * 0.1, 0.1, ZB - 0.3, 0.72 + rnd() * 0.06, 0.82, [0.82, 0.9, 0.82]);
      for (let x = xa + 0.3; x < xb - 0.1; x += 0.55) L.stone.push(blooms(x, 0.1, ZB - 0.78, 0.16, 0.42, 7, ['#c8102e', '#d6243a', '#b00d24', '#e0405a'], 0.05));
    }
  }

  // ---------------------------------------------------------------- materials and meshes
  const mats = {
    stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true }),
    metal: kit.material({ color: '#ffffff', kind: 5, rough: 0.55, metal: 0.35, vertexColors: true }),
    wood: kit.material({ color: '#ffffff', kind: 3, rough: 0.78, metal: 0.0, vertexColors: true }),
    cloth: kit.material({ color: '#ffffff', kind: 2, rough: 0.95, metal: 0.0, vertexColors: true, side: THREE.DoubleSide }),
  };
  yield;
  for (const k of ['stone', 'metal', 'wood', 'cloth']) if (L[k].length) { const ms = yield* kit.mergeSteps(L[k], mats[k]); ms.name = 'uq-' + k; object.add(ms); }
  if (A.pos.length) {
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const am = fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, am); mesh.name = 'uq-atlas'; mesh.receiveShadow = true; mesh.castShadow = false; object.add(mesh);
  }
  // the new benches are sittable: they join the map's bench list (activities.js reads it after the landmarks)
  if (W.props && Array.isArray(W.props.bench)) for (const [x, z] of SEATS) W.props.bench.push([Math.round(x * 10), Math.round(z * 10)]);
  object.userData.items = items;
  return { object };
}
