// Foellinger Auditorium (709 S Mathews Ave, Clarence H. Blackall, 1907; restored 1985): the round lecture hall at the
// south end of the Main Quad where many first-years sit their big intro lectures.
//
// How it is laid out: everything is written in PLAN metres (x east, z south, from the university's facility access
// floor plans: x = 0 on the building axis, z = 0 on the front face of the end bays; world x = plan x - 0.5, world z =
// plan z + 128.6) and moved into the kit's local frame at the end of build() (a pure translation: the building faces
// due north, so the local frame is not turned). Floor 01 (lobby, hall, stage) is y = 0; the hall floor rakes down to
// the stage (-0.9 at the pit); floor 02 (upper lobby, corridors, top of the balcony) is y = 5.8.
//
// What it models:
//  - The Main Quad (north) front: the three arched doorways (three bronze-tan doors each under a radiating fanlight,
//    decorative grilles in the glass) into the lobby 0105 that runs the width of the front range; a bronze memorial
//    tablet on the vestibule's north face (UIHistories: the tablet to Mrs. James); the all-gender restrooms 0110 and
//    0104 behind it; three pairs of doors into the hall.
//  - The bowed north-west and north-east ends (0113 / 0101): the pedimented side doors and the stairs (STAIR4 /
//    STAIR3) up to floor 02, three flights round a spine wall and a landing bridge into the corridors 0216 / 0204.
//  - The hall 0106 (724 seats on the ground level): curved rows in four sections round the stage, black upholstered
//    seats on wooden standards, grey carpet, the gentle rake down to the stage; the ring of slender cream columns under
//    the balcony edge and the walkway behind them; the side walls with the openings to the ambulatory corridors
//    0114 / 0102 inside the drum wall, the west and east side doors with their vestibules, the windows.
//  - The balcony 0211 (645 seats): the horseshoe from the deep centre section to the arms beside the stage, stepped
//    rows, the cream parapet with blue-grey panels and the brass rail, aisles, the back aisle under the rooms 0210,
//    0207, 0205 and STAIR5, the centre aisle up into the upper lobby 0209.
//  - The ceiling: four great arches (north, east, west and the stage arch) on a square, the white up-lit half domes
//    (lunettes) behind the north, east and west arches, the four pendentives with their gold lattice panels and
//    roundels, the shallow central dome with its coffered ring and the big ring chandelier on rods.
//  - The stage 0109: the curved apron with its dark grille fascia and corner steps, the stage arch with its coffered
//    bands telescoping back to the proscenium, the angled flank walls with the stage doors and tall panels, the
//    lighting truss, the projection screen and the black stage house; the lectern.
//  - The south-west and south-east doors (0115 / 0103; the south-east one is the automatic accessible entrance by the
//    loading drive) at the stage-end corners, and the stairs STAIR2 / STAIR1 from there up to the balcony arms.
//  The basement (0B11 lower lobby, restrooms 0B03 / 0B27, storage) is not modelled; the doors to it are drawn closed.
//
// Entrances (meta.doors, in this order; door k has an exit { door: k } at its real doorway):
//  0 front centre arch (main), 1 front west arch, 2 front east arch, 3 north-west bow door, 4 north-east bow door,
//  5 west side (drum) door, 6 east side (drum) door, 7 south-west door, 8 south-east automatic door.
//  The trigger points are snapped onto the OSM outline (which sits about a metre east of the real building); the
//  interior doorways are where the facility plan draws them, and the exterior landmark draws the same doorways.
//
// Sources (by page title):
//  - University of Illinois Facilities & Services, "Facility Access Maps": Foellinger Auditorium [0007], floors 00-02
//    (rooms, walls, doors, stairs, entrances, "GROUND LEVEL 724 SEATS", "BALCONY 645 SEATS", all-gender restrooms 0104 /
//    0110, the south-east automatic doors).
//  - Wikimedia Commons: "Spring American Comeback Tour 2025" 339, 346, 376-382, 405 and "Charlie Kirk (54507174483)",
//    "(54507257025)" (wide photos of the hall: columns, balcony parapet, arches, lunettes, pendentive lattice, chandelier,
//    stage arch, apron, stage doors; only the architecture is used), "Foellinger Auditorium entrance Champaign-Urbana
//    area IMG 1141" and "Foellinger Auditorium University of Illinois at Urbana-Champaign closer" (the doorways).
//  - "Foellinger Auditorium" (UIHistories Project virtual tour, University Archives): the view from the balcony centre
//    and from the arm (reference only), the vestibule tablet, the 1985 restoration.
//
// Mission hooks (ik.spot ids, all visible): 'foellinger-stage' (the lectern), 'foellinger-seat' (a seat in the middle
// of the hall), 'foellinger-balcony' (front of the balcony centre), 'foellinger-dome' (under the chandelier),
// 'foellinger-lobby' (the bronze tablet), 'foellinger-upper-lobby' (0209). Missions listen for 'spot:<id>'.
import * as THREE from 'three';

export const meta = {
  id: 'foellinger', name: 'Foellinger Auditorium', osm: 'w49898803',
  doors: [
    { at: [-0.5, 128.7], half: 1.35, n: [0, -1] },
    { at: [-6.6, 128.7], half: 1.35, n: [0, -1], label: 'Enter Foellinger Auditorium (west arch)' },
    { at: [5.6, 128.7], half: 1.35, n: [0, -1], label: 'Enter Foellinger Auditorium (east arch)' },
    { at: [-22.7, 135.5], half: 1.2, n: [-1, 0], label: 'Enter Foellinger Auditorium (north-west door)' },
    { at: [20.4, 135.5], half: 1.2, n: [1, 0], label: 'Enter Foellinger Auditorium (north-east door)' },
    { at: [-19.1, 154.7], half: 1.3, n: [-1, 0], label: 'Enter Foellinger Auditorium (west side)' },
    { at: [18.1, 154.7], half: 1.3, n: [1, 0], label: 'Enter Foellinger Auditorium (east side)' },
    { at: [-14.9, 167.4], half: 1.2, n: [-1, 0], label: 'Enter Foellinger Auditorium (south-west door)' },
    { at: [13.9, 167.4], half: 1.2, n: [1, 0], label: 'Enter Foellinger Auditorium (south-east, automatic doors)' },
  ],
};

const AXX = -0.5, ZF = 128.6;            // world x of plan x = 0, world z of plan z = 0
const Y2 = 5.8;                          // floor 02
const YF = 3.6;                          // balcony front (row 0)
const RISE = 0.22, ROW = 0.9, NROW = 10; // balcony rows
const CX = 0, CZ = 25;                   // centre of the drum, the arches and the dome
const RD = 17.5;                         // inner face of the drum wall
const S = 10.5, YS = 8.4, HS = S + YS;   // half side of the arch square, springing, crown / dome base
const VZ = 31, VR = 11;                  // the balcony void: an arc round (0, VZ) with radius VR, then straight arms
const ZPIT = 33, ZSTG = 35.5;            // the rake ends at ZPIT; the stage arch plane
const YST = 0.1, YPIT = -0.9;            // stage floor, pit floor
const ZPR = 40.8;                        // the proscenium wall

export function build(ik, ctx) {
  const PI = Math.PI;
  const I = ctx && ctx.interiors;
  const hc = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  const D0 = I && I.doors ? I.doors.find(d => d.key === meta.id && d.door === 0) : null;
  const OX = D0 ? D0.x : -0.5, OZ = D0 ? D0.z : 128.7;
  const TX = AXX - OX, TZ = ZF - OZ;                         // plan -> local
  ik.ambient = { sky: '#ffe6c4', ground: '#a68a66', k: 0.66, env: 0.45 };
  ik.keyK = 0.25;

  const C = {
    cream: '#eed7ad', creamL: '#f3e3c3', trim: '#e6cc9c', gold: '#c99a3c', goldD: '#9c7330', wall: '#e3d8c0',
    seat: '#26262b', seatB: '#232733', std: '#6a4a30', carpet: '#5a5652', carpetB: '#4d5058', oak: '#c48a52',
    black: '#141416', door: '#7a5232', bronze: '#9a7b52', panel: '#b9c3c9', terr: '#d8d0c0', brass: '#c9a24c',
  };
  const PL = { preset: 'plaster', color: C.cream }, TRIM = { preset: 'paint', color: C.trim };
  const hRake = (z) => z <= 15 ? 0 : z >= ZPIT ? YPIT : YPIT * (z - 15) / (ZPIT - 15);
  const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(12345);

  // ------------------------------------------------------------------ one texture atlas for every sign, panel and screen
  const AW = 2048, cv = document.createElement('canvas'), cells = [];
  function cell(w, h, draw) { const c = { w, h, draw, u0: 0, u1: 0, v0: 0, v1: 0 }; cells.push(c); return c; }
  function packAtlas() {
    let x = 0, y = 0, row = 0;
    for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (x + c.w > AW) { x = 0; y += row + 4; row = 0; } c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h); }
    const AH = Math.ceil((y + row) / 4) * 4; cv.width = AW; cv.height = AH;
    const g = cv.getContext('2d');
    for (const c of cells) {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); c.draw(g, c.w, c.h); g.restore();
      c.u0 = (c.x + 1) / AW; c.u1 = (c.x + c.w - 1) / AW; c.v0 = 1 - (c.y + c.h - 1) / AH; c.v1 = 1 - (c.y + 1) / AH;
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const SIGN = { map: tex, rough: 0.6 }, GLOW = { glow: true, map: tex };
  const F = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
  function T(g, s, x, y, px, color = '#fff', weight = 700, align = 'left', font = F, maxW = 0) {
    g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${font}`; } }
    g.fillText(s, x, y);
  }
  // a textured quad facing ry (0: faces +z, PI/2: +x), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0, color) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    ik.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), color, () => U[k++]);
  }
  // a quad with atlas coordinates given per corner as fractions of a cell
  function quadUV(mat, c, a, b, cc, d, uvs, color) {
    const U = uvs.map(([u, v]) => [c.u0 + (c.u1 - c.u0) * u, c.v0 + (c.v1 - c.v0) * v]); let k = 0;
    ik.quad(mat, a, b, cc, d, color, () => U[k++]);
  }
  const A = {};
  // gold lattice with a roundel (pendentives, the stage arch band)
  const lattice = (g, w, h, ground, line, roundel) => {
    g.fillStyle = ground; g.fillRect(0, 0, w, h);
    g.strokeStyle = line; g.lineWidth = Math.max(2, w / 55);
    const st = w / 14;
    for (let i = -h; i < w + h; i += st) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
    if (roundel) {
      const cx = w / 2, cy = h * 0.36, r = Math.min(w, h) * 0.14;
      g.fillStyle = '#e9dcbc'; g.beginPath(); g.arc(cx, cy, r * 1.15, 0, PI * 2); g.fill();
      g.strokeStyle = '#a8812f'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.stroke();
      g.lineWidth = r * 0.05; g.beginPath(); g.arc(cx, cy, r * 0.75, 0, PI * 2); g.stroke();
      for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3); g.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); g.stroke(); }
      g.fillStyle = '#b8902e'; g.beginPath(); g.arc(cx, cy, r * 0.28, 0, PI * 2); g.fill();
    }
    g.strokeStyle = '#a8812f'; g.lineWidth = w / 40; g.strokeRect(w / 80, h / 80, w - w / 40, h - h / 40);
  };
  A.pend = cell(256, 256, (g, w, h) => lattice(g, w, h, '#ead2a2', '#a8781f', true));
  // the two pendentives over the balcony: plain cream with a gold inset outline and the same roundel
  A.pendN = cell(256, 256, (g, w, h) => {
    lattice(g, w, h, '#efdab2', '#efdab2', true);
    const tri = (m) => { g.beginPath(); g.moveTo(w * (0.08 + m), h * (0.05 + m * 0.6)); g.lineTo(w * (0.92 - m), h * (0.05 + m * 0.6)); g.lineTo(w * 0.5, h * (0.86 - m * 1.4)); g.closePath(); g.stroke(); };
    g.strokeStyle = '#a8781f'; g.lineWidth = w / 36; tri(0); g.lineWidth = w / 90; tri(0.05);
  });
  A.band = cell(128, 64, (g, w, h) => { lattice(g, w, h, '#e9cf9c', '#a8781f', false); g.fillStyle = '#c9a04a'; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 10, h / 2); g.lineTo(w / 2, h - 6); g.lineTo(10, h / 2); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; });
  A.coffer = cell(96, 96, (g, w, h) => {
    g.fillStyle = '#ecd5a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b39468'; g.fillRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#d2b586'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#e7cf9f'; g.fillRect(20, 20, w - 40, h - 40);
    g.strokeStyle = '#a8781f'; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#b8862c'; g.beginPath(); g.arc(w / 2, h / 2, 7, 0, PI * 2); g.fill();
  });
  A.wash = cell(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a120c'); gr.addColorStop(0.55, '#6a3c22'); gr.addColorStop(1, '#c87a44'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  A.ring = cell(256, 64, (g, w, h) => {   // dome coffer ring (unrolled)
    g.fillStyle = '#e6d8b8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const x = i * w / 8; g.fillStyle = '#5a4a32'; g.fillRect(x + 5, 8, w / 8 - 10, h - 16); g.strokeStyle = '#c9a04a'; g.lineWidth = 2; g.strokeRect(x + 5, 8, w / 8 - 10, h - 16); g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(x + w / 16, h / 2, 6, 0, PI * 2); g.fill(); }
  });
  A.grille = cell(256, 48, (g, w, h) => {   // the stage apron fascia
    g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4a4e'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.arc(x + 8, h / 2, 7, 0, PI * 2); g.stroke(); g.beginPath(); g.moveTo(x + 8, 4); g.lineTo(x + 8, h - 4); g.stroke(); }
    g.fillStyle = '#2c2c30'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  });
  A.doorglass = cell(64, 160, (g, w, h) => {   // the front doors' glazed panels with their diamond grille (lit from outside)
    g.fillStyle = '#dfe8ee'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3a2c1c'; g.lineWidth = 3;
    for (let y = -w; y < h + w; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + w); g.stroke(); g.beginPath(); g.moveTo(0, y + w); g.lineTo(w, y); g.stroke(); }
    g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  A.fan = cell(160, 80, (g, w, h) => {   // fanlight: radiating muntins
    g.fillStyle = '#3a2c1c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e4ecf1'; g.beginPath(); g.arc(w / 2, h, h - 4, PI, 0); g.fill();
    g.strokeStyle = '#3a2c1c'; g.lineWidth = 4;
    for (let k = 1; k < 8; k++) { const a = PI + k / 8 * PI; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2 + Math.cos(a) * h, h + Math.sin(a) * h); g.stroke(); }
    g.beginPath(); g.arc(w / 2, h, h * 0.45, PI, 0); g.stroke();
  });
  A.tablet = cell(160, 200, (g, w, h) => {   // the bronze memorial tablet (its wording is not reproduced: raised lines only)
    g.fillStyle = '#6d5534'; g.fillRect(0, 0, w, h); g.fillStyle = '#86683e'; g.fillRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#b39058'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#b39058'; for (let i = 0; i < 9; i++) { const lw = (i === 0 ? 0.7 : i === 1 ? 0.55 : 0.4 + (i % 3) * 0.12) * (w - 50); g.fillRect((w - lw) / 2, 34 + i * 16, lw, i < 2 ? 6 : 4); }
    g.beginPath(); g.arc(w / 2, h - 34, 10, 0, PI * 2); g.fill();
  });
  A.exit = cell(96, 36, (g, w, h) => { g.fillStyle = '#1b1414'; g.fillRect(0, 0, w, h); T(g, 'EXIT', w / 2, h / 2 + 1, 26, '#ff3b30', 800, 'center'); });
  A.allg = cell(80, 110, (g, w, h) => {
    g.fillStyle = '#20345a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    const fig = (x, dress) => { g.beginPath(); g.arc(x, 22, 6, 0, PI * 2); g.fill(); if (dress) { g.beginPath(); g.moveTo(x - 3, 30); g.lineTo(x + 3, 30); g.lineTo(x + 10, 54); g.lineTo(x - 10, 54); g.fill(); g.fillRect(x - 5, 54, 3, 12); g.fillRect(x + 2, 54, 3, 12); } else { g.fillRect(x - 6, 30, 12, 24); g.fillRect(x - 6, 54, 5, 14); g.fillRect(x + 1, 54, 5, 14); } };
    fig(22, false); fig(58, true); T(g, 'ALL-GENDER', w / 2, 82, 11, '#fff', 800, 'center', F, w - 8); T(g, 'RESTROOM', w / 2, 96, 11, '#fff', 800, 'center', F, w - 8);
  });
  const PLQ = new Map();
  const plaque = (num) => { if (!PLQ.has(num)) PLQ.set(num, cell(96, 40, (g, w, h) => { g.fillStyle = '#1f2f4f'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9c38a'; g.fillRect(3, 3, w - 6, 2); T(g, num, w / 2, h / 2 + 2, 22, '#f2ead6', 800, 'center', F, w - 12); })); return PLQ.get(num); };
  A.slide = cell(512, 300, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, 56); g.fillStyle = '#ff5f05'; g.fillRect(0, 56, w, 6);
    T(g, 'Lecture 12: Recursion', 22, 30, 30, '#fff', 800, 'left', F, w - 40);
    g.fillStyle = '#222'; ['A function that calls itself', 'Base case: stop the calls', 'Recursive case: a smaller problem', 'Every call gets its own frame'].forEach((t, i) => T(g, '•  ' + t, 34, 102 + i * 40, 21, '#222', 500, 'left', F, w - 215));
    g.fillStyle = '#e8eef6'; g.fillRect(w - 170, 98, 150, 150); g.strokeStyle = '#13294b'; g.lineWidth = 3;
    const nd = (x, y) => { g.beginPath(); g.arc(x, y, 12, 0, PI * 2); g.stroke(); };
    nd(w - 95, 118); nd(w - 135, 170); nd(w - 55, 170); nd(w - 155, 222); nd(w - 115, 222);
    g.beginPath(); g.moveTo(w - 101, 128); g.lineTo(w - 129, 160); g.moveTo(w - 89, 128); g.lineTo(w - 61, 160); g.moveTo(w - 140, 181); g.lineTo(w - 151, 211); g.moveTo(w - 130, 181); g.lineTo(w - 119, 211); g.stroke();
  });
  A.panelLine = cell(64, 192, (g, w, h) => { g.fillStyle = '#ecd3a6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8781f'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28); });
  A.parapet = cell(128, 48, (g, w, h) => { g.fillStyle = '#ece4d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9c3c9'; g.fillRect(10, 10, w - 20, h - 20); g.strokeStyle = '#f6f0e2'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); });
  // every atlas cell exists by now (the room plaques too): pack once, before any quad reads its coordinates
  for (const n of ['0210', '0207', '0205']) plaque(n);
  packAtlas();

  // ------------------------------------------------------------------ helpers
  const obox = (m, cx, cz, len, dep, y0, y1, ry, color, skip) => ik.box(m, cx - len / 2, y0, cz - dep / 2, cx + len / 2, y1, cz + dep / 2, { ry, color, skip });
  const beam = (m, x0, z0, x1, z1, y0, y1, wd, color, skip) => obox(m, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), wd, y0, y1, Math.atan2(-(z1 - z0), x1 - x0), color, skip);
  const wall = (x0, z0, x1, z1, y0, y1, o = {}) => ik.wall(o.m || PL, x0, z0, x1, z1, y0, y1, { thick: o.t ?? 0.25, openings: o.op, color: o.color, collide: o.collide });
  const zoneR = (x0, z0, x1, z1, y) => ik.floorZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y);
  const flat = (m, xa, za, xb, zb, y, color, walk = true) => { const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = Math.min(za, zb), z1 = Math.max(za, zb); ik.quad(m, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], color); if (walk) zoneR(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y); };
  const ceil = (m, x0, z0, x1, z1, y, color) => ik.ceiling(m, x0, z0, x1, z1, y, { color });
  const glowK = (k) => hc('#ffffff', k);
  const circ = (r, a) => [CX + Math.cos(a) * r, CZ + Math.sin(a) * r];
  const exitSign = (x, y, z, ry) => panel(GLOW, A.exit, x, y, z, 0.42, 0.16, ry, glowK(1.6));
  // a door leaf set drawn on a wall face: frame, leaves (open: swung back), an optional plaque beside it
  const doorSet = (x, z, ry, w, y, o = {}) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (u, off) => [x + u * c + off * s, z - u * s + off * c];
    const h = o.h || 2.3, fc = o.frame || '#5b3d24';
    for (const sd of [-1, 1]) { const [px, pz] = at(sd * (w / 2 + 0.05), 0.02); obox('wood', px, pz, 0.1, 0.16, y, y + h + 0.1, ry, fc); }
    let [px, pz] = at(0, 0.02); obox('wood', px, pz, w + 0.2, 0.16, y + h, y + h + 0.12, ry, fc);
    if (o.open) {
      for (const sd of [-1, 1]) { const [qx, qz] = at(sd * (w / 2 - 0.03), 0.04 + w / 4); obox('wood', qx, qz, 0.05, w / 2 - 0.04, y, y + h - 0.02, ry, o.leaf || C.door); }
    } else {
      [px, pz] = at(0, 0.01); obox('wood', px, pz, w, 0.05, y, y + h, ry, o.leaf || C.door);
      if (w > 1.3) { [px, pz] = at(0, 0.04); obox('matte', px, pz, 0.02, 0.01, y, y + h, ry, '#2a1c12'); }
      for (const sd of (w > 1.3 ? [-1, 1] : [1])) { const [qx, qz] = at(sd * 0.12 * (w > 1.3 ? 1 : -3), 0.06); obox('metal', qx, qz, 0.03, 0.04, y + 0.95, y + 1.05, ry, C.brass); }
      if (o.window) for (const sd of (w > 1.3 ? [-1, 1] : [0])) { const [qx, qz] = at(sd * w / 4, 0.04); obox('glass', qx, qz, 0.18, 0.01, y + 1.3, y + 1.9, ry); }
    }
    if (o.plaque) { const [qx, qz] = at(w / 2 + 0.38, 0.03); panel(SIGN, plaque(o.plaque), qx, y + 1.55, qz, 0.24, 0.1, ry); }
    if (o.sign) { const [qx, qz] = at(w / 2 + 0.32, 0.03); panel(SIGN, o.sign, qx, y + 1.5, qz, 0.18, 0.25, ry); }
    if (o.exit) { const [qx, qz] = at(0, 0.05); exitSign(qx, y + h + 0.35, qz, ry); }
  };
  // a glowing "outside" plane behind an exterior doorway, and a stop behind it
  const outside = (x, z, ry, w, y, h) => {
    const c = Math.cos(ry), s = Math.sin(ry), P = (u, yy, off) => [x + u * c + off * s, yy, z - u * s + off * c];
    ik.quad('window', P(-w / 2 - 0.2, y, -0.55), P(w / 2 + 0.2, y, -0.55), P(w / 2 + 0.2, y + h + 0.2, -0.55), P(-w / 2 - 0.2, y + h + 0.2, -0.55));
    const a = P(-w / 2 - 0.4, 0, -1.2), b = P(w / 2 + 0.4, 0, -1.2), cc = P(w / 2 + 0.4, 0, -0.6), d = P(-w / 2 - 0.4, 0, -0.6);
    ik.solid([[a[0], a[2]], [b[0], b[2]], [cc[0], cc[2]], [d[0], d[2]]], y - 1, y + 3);
    const f0 = P(-w / 2, 0, -0.6), f1 = P(w / 2, 0, -0.6), f2 = P(w / 2, 0, 0.2), f3 = P(-w / 2, 0, 0.2);
    ik.floorZone([[f0[0], f0[2]], [f1[0], f1[2]], [f2[0], f2[2]], [f3[0], f3[2]]], y);
  };
  const EXITS = [];   // [door, x, z, y, inward ry]
  const LOCAL = [];
  const doorway = (k, x, z, ry, y, inset = 1.4) => {   // exit at (x, z) on the inner side of an exterior doorway; inward = (sin ry, cos ry)
    EXITS.push([k, x - Math.sin(ry) * 0.05, z - Math.cos(ry) * 0.05, y]);
    LOCAL[k] = [x + Math.sin(ry) * inset, z + Math.cos(ry) * inset, ry];
    // the camera stays indoors: a stop across the doorway that only the camera feels (so you never arrive looking at the back of a door leaf)
    const sx = Math.sin(ry), sz = Math.cos(ry), A = (u, v) => [x + sz * u + sx * v, z - sx * u + sz * v];
    ik.solid([A(-1.7, -1.0), A(1.7, -1.0), A(1.7, 0.14), A(-1.7, 0.14)], y - 0.5, y + 4.5, true);
  };

  // ------------------------------------------------------------------ the lobby 0105 (front range, floor 01)
  {
    const z0 = 2.3, z1 = 10.0, xw = 14.4, H = 5.2;
    flat({ preset: 'terrazzo', color: C.terr }, -xw, z0, xw, z1, 0);
    // border bands in the terrazzo
    for (const z of [z0 + 0.35, z1 - 0.35]) flat({ preset: 'marble', color: '#8f7d64' }, -xw + 0.35, z - 0.08, xw - 0.35, z + 0.08, 0.004, undefined, false);
    // the front wall: brick-thick, three arched doorways (inner face at z0)
    const ARCH = [-6.1, 0, 6.1], DW = 2.3, DSP = 3.45, DR2 = DW / 2;
    {
      const sh = new THREE.Shape();
      sh.moveTo(-xw, 0); sh.lineTo(xw, 0); sh.lineTo(xw, H); sh.lineTo(-xw, H); sh.lineTo(-xw, 0);
      for (const u of ARCH) { const p = new THREE.Path(); p.moveTo(u - DR2, 0); p.lineTo(u + DR2, 0); p.lineTo(u + DR2, DSP); p.absarc(u, DSP, DR2, 0, PI, false); p.lineTo(u - DR2, 0); sh.holes.push(p); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false, curveSegments: 12 });
      g.translate(0, 0, z0 - 0.7); ik.geo(PL, g, 0, 0, 0, { uvScale: 1 });
      const runs = [[-xw, ARCH[0] - DR2], [ARCH[0] + DR2, ARCH[1] - DR2], [ARCH[1] + DR2, ARCH[2] - DR2], [ARCH[2] + DR2, xw]];
      for (const [a, b] of runs) ik.solidBox(a, z0 - 0.7, b, z0, -1, H);
      for (const u of ARCH) ik.solidBox(u - DR2, z0 - 0.7, u + DR2, z0, DSP + 0.4, H);
    }
    ARCH.forEach((u, i) => {
      const k = [1, 0, 2][i], zg = z0 - 0.42;
      // three doors under a fanlight, bronze-tan frames, the glass lit from outside with its diamond grille
      for (let j = 0; j < 3; j++) {
        const x = u - DW / 2 + DW / 6 + j * DW / 3;
        panel(GLOW, A.doorglass, x, 1.45, zg + 0.03, DW / 3 - 0.24, 1.75, 0, glowK(1.25));
        obox('wood', x, zg, DW / 3, 0.06, 0, 0.4, 0, C.bronze);
        obox('wood', x, zg, DW / 3, 0.06, 2.33, 2.62, 0, C.bronze);
        for (const sd of [-1, 1]) obox('wood', x + sd * (DW / 6 - 0.06), zg, 0.12, 0.06, 0.4, 2.33, 0, C.bronze);
        obox('metal', x + (j === 1 ? 0.25 : j === 0 ? 0.25 : -0.25), zg + 0.07, 0.03, 0.05, 0.9, 1.25, 0, C.brass);
      }
      panel(GLOW, A.doorglass, u, 3.0, zg + 0.03, DW - 0.1, 0.75, 0, glowK(1.2));
      obox('wood', u, zg, DW, 0.07, 3.38, 3.5, 0, C.bronze);
      panel(GLOW, A.fan, u, DSP + DR2 / 2 + 0.02, zg + 0.02, DW, DR2 + 0.04, 0, glowK(1.25));
      outside(u, z0 - 0.7, 0, DW, 0, 3.4);
      ik.box('wood', u - DW / 2 - 0.08, 0, z0 - 0.06, u - DW / 2, 3.5, z0 + 0.02, { color: C.bronze });
      ik.box('wood', u + DW / 2, 0, z0 - 0.06, u + DW / 2 + 0.08, 3.5, z0 + 0.02, { color: C.bronze });
      flat('matte', u - DW / 2, z0 - 0.7, u + DW / 2, z0 + 1.0, 0.012, '#3a2a22', false);
      doorway(k, u, z0 - 0.38, 0, 0, 2.9);
      exitSign(u, DSP + DR2 + 0.35, z0 + 0.02, 0);
    });
    // the bronze tablet on the north face, over the centre doorway
    panel(SIGN, A.tablet, 0, 4.72, z0 + 0.03, 0.5, 0.62, 0);
    ik.spot('foellinger-lobby', 0, z0 + 1.6, 'Read the bronze tablet', null);
    // side walls with the doors into the bows
    wall(-xw - 0.1, z0, -xw - 0.1, z1, 0, H, { op: [{ at: 3.8, w: 1.5, y1: 2.6 }] });
    wall(xw + 0.1, z1, xw + 0.1, z0, 0, H, { op: [{ at: 7.7 - 3.8 - 1.5, w: 1.5, y1: 2.6 }] });
    doorSet(-xw + 0.02, 6.85, PI / 2, 1.5, 0, { open: true, h: 2.6 }); doorSet(xw - 0.02, 6.85, -PI / 2, 1.5, 0, { open: true, h: 2.6 });
    // the rear wall: restroom blocks, wedge walls, three pairs of doors into the hall, open ends to the passages
    for (const sd of [-1, 1]) {
      const xa = sd * 10.1, xb = sd * 7.0;
      ik.box(PL, Math.min(xa, xb), 0, z1, Math.max(xa, xb), H, 13.3, { collide: [0, H], color: C.cream });
      const xd = sd * 8.97;
      doorSet(xd, z1 - 0.01, PI, 1.0, 0, { sign: A.allg, plaque: sd < 0 ? '0110' : '0104' });
      ik.box(PL, sd < 0 ? -5.3 : 0.9, 0, z1, sd < 0 ? -0.9 : 5.3, H, 10.6, { collide: [0, H], color: C.cream });
      doorSet(sd * 6.15, z1 + 0.3, PI, 1.6, 0, { open: true, h: 2.5, window: true, exit: false });
    }
    doorSet(0, z1 + 0.3, PI, 1.7, 0, { open: true, h: 2.5 });
    // the lobby ceiling (the underside of floor 02) with plaster beams and pendant globes
    ik.floor(PL, -xw - 0.2, 1.6, xw + 0.2, 10.6, Y2 - 0.015, { thick: 0.6, walk: false, color: C.creamL });
    for (const x of [-9.8, -3.05, 3.05, 9.8]) ik.box(TRIM, x - 0.25, H - 0.45, z0, x + 0.25, H, z1, { color: C.trim });
    ik.box(TRIM, -xw, H - 0.35, 6.0, xw, H, 6.4, { color: C.trim });
    for (const x of [-12.1, -6.4, 0, 6.4, 12.1]) for (const z of [4.2, 8.2]) {
      ik.tube('metal', [x, H, z], [x, H - 1.1, z], 0.01, 4);
      ik.geo('glow', new THREE.SphereGeometry(0.22, 12, 8), x, H - 1.32, z, { color: hc('#fff1d6', 2.4) });
      ik.geo('metal', new THREE.CylinderGeometry(0.05, 0.1, 0.12, 10), x, H - 1.1, z, { color: C.brass });
    }
    // pilasters on the front wall between the doorways and at the ends
    for (const x of [-12.6, -3.05, 3.05, 12.6]) { ik.box(TRIM, x - 0.35, 0, z0, x + 0.35, H - 0.45, z0 + 0.18, { color: C.trim }); ik.box(TRIM, x - 0.45, 0, z0, x + 0.45, 0.3, z0 + 0.24, { color: '#cdbf9f' }); }
    // benches
    for (const x of [-10.5, 10.5]) { ik.box('wood', x - 1.0, 0.42, 3.0, x + 1.0, 0.48, 3.45, { color: '#5e3f27' }); for (const sd of [-0.85, 0.85]) ik.box('metal', x + sd - 0.04, 0, 3.05, x + sd + 0.04, 0.42, 3.4, { color: '#2b2b2e' }); ik.solidBox(x - 1, 3.0, x + 1, 3.45, 0, 0.5); }
    ik.light(0, 4.3, 6.2, { k: 9, dist: 16, color: '#ffe9c8' });
  }

  // ------------------------------------------------------------------ the bows (0113 / 0101): side doors and the stairs to floor 02
  for (const sd of [-1, 1]) {
    const X = (u) => sd * u, xw = 14.4, cu = 14.83, cz = 6.9, r = 6.0;
    // floor (clipped by the bow) and ceiling
    const bow = []; for (let i = 0; i <= 12; i++) { const a = -0.85 + 1.7 * i / 12; bow.push([X(cu + r * Math.cos(a)), cz + r * Math.sin(a)]); }
    flat({ preset: 'terrazzo', color: C.terr }, X(xw), 2.3, X(21.0), 10.3, 0, undefined, true);
    ik.ceiling(PL, Math.min(X(xw), X(21)), 2.3, Math.max(X(xw), X(21)), 10.3, 7.0, { color: C.creamL });
    // bow wall with the door at its apex
    for (let i = 0; i < 12; i++) {
      const [ax, az] = bow[i], [bx, bz] = bow[i + 1];
      if (i === 5 || i === 6) {   // the door (between z 6.2 and 7.6)
        const za = i === 5 ? az : 7.6, zb = i === 5 ? 6.2 : bz;
        const xa = X(cu + Math.sqrt(r * r - (za - cz) ** 2)), xb = X(cu + Math.sqrt(r * r - (zb - cz) ** 2));
        wall(sd < 0 ? xa : xb, sd < 0 ? za : zb, sd < 0 ? xb : xa, sd < 0 ? zb : za, 0, 7.2, { t: 0.4 });
        continue;
      }
      wall(ax, az, bx, bz, 0, 7.2, { t: 0.4 });
    }
    const xD = X(cu + r - 0.1);
    ik.box(PL, xD - 0.3, 2.6, 6.2, xD + 0.3, 7.2, 7.6, { color: C.cream });
    ik.solidBox(xD - 0.3, 6.2, xD + 0.3, 7.6, 2.6, 7.2);
    doorSet(xD - sd * 0.18, 6.9, sd < 0 ? PI / 2 : -PI / 2, 1.4, 0, { h: 2.6, open: false, exit: true });
    // the doors themselves are glass with daylight behind
    panel(GLOW, A.doorglass, xD - sd * 0.15, 1.4, 6.55, 0.55, 1.6, sd < 0 ? PI / 2 : -PI / 2, glowK(1.2));
    panel(GLOW, A.doorglass, xD - sd * 0.15, 1.4, 7.25, 0.55, 1.6, sd < 0 ? PI / 2 : -PI / 2, glowK(1.2));
    outside(xD + sd * 0.25, 6.9, sd < 0 ? PI / 2 : -PI / 2, 1.4, 0, 2.6);
    doorway(sd < 0 ? 3 : 4, xD + sd * 0.05, 6.9, sd < 0 ? PI / 2 : -PI / 2, 0, 2.3);
    // the stairs: three flights round a spine wall (A: west along z 4.4-5.9, B: back east along z 2.4-3.9, C: west over A)
    const xe = 15.4, xwl = 18.2, y1 = Y2 / 3, y2 = 2 * Y2 / 3;
    const fl = (za, zb, ya, yb, climbWest) => ik.stairs(Math.min(X(xe), X(xwl)), za, Math.max(X(xe), X(xwl)), zb, ya, yb, (climbWest ? sd < 0 : sd > 0) ? '-x' : '+x', { mat: { preset: 'terrazzo', color: '#cfc5b2' }, rail: false });
    fl(4.4, 5.9, 0, y1, true); fl(2.4, 3.9, y1, y2, false); fl(4.4, 5.9, y2, Y2, true);
    // landings: west (y1), east (y2), top-west (Y2) and the bridge east to the corridor
    const box = (x0, z0, x1, z1, y, t = 0.3) => { ik.box({ preset: 'terrazzo', color: '#cfc5b2' }, Math.min(X(x0), X(x1)), y - t, z0, Math.max(X(x0), X(x1)), y, z1, { color: '#cfc5b2' }); zoneR(Math.min(X(x0), X(x1)), z0, Math.max(X(x0), X(x1)), z1, y); ik.ceilZone([[Math.min(X(x0), X(x1)), z0], [Math.max(X(x0), X(x1)), z0], [Math.max(X(x0), X(x1)), z1], [Math.min(X(x0), X(x1)), z1]], y - t); };
    box(xwl, 2.4, 19.9, 5.9, y1); box(xw, 2.4, xe, 5.9, y2); box(xwl, 4.4, 19.9, 7.4, Y2); box(14.2, 5.9, xwl, 7.4, Y2);
    wall(X(xe), 4.15, X(xwl), 4.15, 0, Y2 + 1.1, { t: 0.5 });                  // spine
    wall(X(xe), 2.25, X(xwl), 2.25, 0, 7.2, { t: 0.3 });
    ik.solidBox(Math.min(X(xe), X(xwl)), 5.92, Math.max(X(xe), X(xwl)), 6.12, -0.5, y1 + 1.0);   // A's open side
    const rail = (x0, z0, x1, z1, y, ya, yb) => { ik.tube('metal', [x0, (ya ?? y) + 0.95, z0], [x1, (yb ?? y) + 0.95, z1], 0.03, 6); const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.14)); for (let i = 0; i <= n; i++) { const f = i / n, yy = (ya ?? y) + ((yb ?? y) - (ya ?? y)) * f; ik.tube('metal', [x0 + (x1 - x0) * f, yy, z0 + (z1 - z0) * f], [x0 + (x1 - x0) * f, yy + 0.95, z0 + (z1 - z0) * f], 0.009, 4); } };
    rail(X(xe), 6.02, X(xwl), 6.02, 0, 0, y1);
    rail(X(xe), 5.95, X(xwl), 5.95, Y2); ik.solidBox(Math.min(X(xe), X(xwl)), 5.85, Math.max(X(xe), X(xwl)), 6.05, Y2 - 0.3, Y2 + 1.1);
    rail(X(14.2), 7.42, X(19.9), 7.42, Y2); ik.solidBox(Math.min(X(14.2), X(19.9)), 7.35, Math.max(X(14.2), X(19.9)), 7.55, Y2 - 0.3, Y2 + 1.1);
    rail(X(xe), 4.4, X(xwl), 4.4, 0, y2, Y2);
    ik.box('wood', Math.min(X(xe), X(xwl)), y1 - 0.02, 5.9, Math.max(X(xe), X(xwl)), y1, 5.93, { color: '#5e3f27' });
    // the wall between the bow and the corridor (floor 02 level) with the opening from the bridge
    wall(X(14.3), 0.5, X(14.3), 10.4, Y2, 9.8, { op: [{ at: 5.4, w: 1.5, y1: Y2 + 2.5 }], t: 0.2 });
    // the closed door to the lower level
    doorSet(X(17.6), 10.18, PI, 1.0, 0, { h: 2.2 });
    wall(X(14.3), 10.3, X(21), 10.3, 0, 7.2, { t: 0.3 });
    ik.light(X(17.2), 6.3, 6.6, { k: 3.2, dist: 9, color: '#ffe9c8' });
    for (const [y, z] of [[2.5, 6.9], [Y2 + 0.2, 2.6]]) { ik.geo('glow', new THREE.SphereGeometry(0.18, 10, 8), X(17.0), y + 3.0 - (y > 3 ? 1.5 : 0), z, { color: hc('#fff1d6', 2.2) }); }
  }

  // ------------------------------------------------------------------ passages from the lobby ends to the ambulatories (floor 01)
  for (const sd of [-1, 1]) {
    const X = (u) => sd * u;
    flat({ preset: 'terrazzo', color: C.terr }, X(10.1), 10.0, X(14.4), 15.0, 0);
    wall(X(14.4), 10.0, X(14.4), 14.8, 0, YS, { t: 0.3 });
    ik.ceiling(PL, Math.min(X(10.1), X(14.4)), 10.0, Math.max(X(10.1), X(14.4)), 15.0, 4.6, { color: C.creamL });
  }
  // the hall's rear zone under the balcony (floor 01, z 10-15): floor, the four balcony columns
  flat({ preset: 'carpet', color: C.carpet }, -10.1, 10.0, 10.1, 15.0, 0);
  const column = (x, z, y0, y1, r = 0.17) => {
    ik.cyl(TRIM, x, y0, z, r + 0.08, r + 0.1, 0.22, { seg: 14, color: '#e3d6b8' });
    ik.cyl(TRIM, x, y0 + 0.22, z, r, r + 0.02, y1 - y0 - 0.5, { seg: 14, color: C.creamL });
    ik.cyl(TRIM, x, y1 - 0.3, z, r + 0.02, r + 0.09, 0.22, { seg: 14, color: '#e8dcc0' });
    ik.box(TRIM, x - r - 0.13, y1 - 0.08, z - r - 0.13, x + r + 0.13, y1, z + r + 0.13, { color: '#efe4cc' });
    ik.solidCircle(x, z, r + 0.08, y0, y1);
  };
  for (const [x, z] of [[-4.5, 13.0], [-2.0, 12.6], [2.0, 12.6], [4.5, 13.0]]) column(x, z, 0, 4.4);

  // ------------------------------------------------------------------ the balcony geometry (shared by the hall below)
  const L0 = 4.4, LA = VR * PI, LTOT = 2 * L0 + LA;
  const ZEND = VZ + L0;                                       // the arms end here (35.4)
  // a point on the void boundary at arc length s, offset d outward, and the outward normal
  const vb = (s, d) => {
    if (s < L0) return { x: -(VR + d), z: ZEND - s, nx: -1, nz: 0 };
    if (s > L0 + LA) return { x: VR + d, z: VZ + (s - L0 - LA), nx: 1, nz: 0 };
    const a = PI + (s - L0) / VR; return { x: Math.cos(a) * (VR + d), z: VZ + Math.sin(a) * (VR + d), nx: Math.cos(a), nz: Math.sin(a) };
  };
  const insideBal = (x, z) => z >= 10.45 && Math.hypot(x - CX, z - CZ) <= RD - 0.1 && z <= ZEND && !(Math.abs(x) > 14.15 && z < 14.8);
  // the largest offset <= d1 still inside the balcony footprint along the normal at s
  const clipD = (s, d0, d1) => { if (insideBal(vb(s, d1).x, vb(s, d1).z)) return d1; let lo = d0, hi = d1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const p = vb(s, m); if (insideBal(p.x, p.z)) lo = m; else hi = m; } return lo; };
  const rowY = (k) => YF + RISE * k;
  const rowD = (k) => k === 0 ? [0, 0.35 + ROW] : [0.35 + ROW * k, 0.35 + ROW * (k + 1)];
  const BACKD = 0.35 + ROW * NROW;
  const NS = Math.ceil(LTOT / 0.55);
  const sAt = (i) => LTOT * i / NS;
  const balY = (d) => d < 0 ? null : d >= BACKD ? Y2 : rowY(Math.min(NROW - 1, Math.max(0, Math.floor((d - 0.35) / ROW))));
  // rows: top, riser, underside step; floor zones and ceilings merged per 4 samples
  const CARB = { preset: 'carpet', color: C.carpetB };
  for (let k = 0; k <= NROW; k++) {
    const [da, db] = k < NROW ? rowD(k) : [BACKD, 40];
    const y = k < NROW ? rowY(k) : Y2, yPrev = k === 0 ? YF - 0.05 : k < NROW ? rowY(k - 1) : rowY(NROW - 1), ySoff = y - 0.55;
    let ring = [], ringO = [];
    const flushZone = () => { if (ring.length > 1) { const R = ring.concat(ringO.reverse()); ik.floorZone(R, y); ik.ceilZone(R, ySoff); } ring = []; ringO = []; };
    for (let i = 0; i < NS; i++) {
      const s0 = sAt(i), s1 = sAt(i + 1);
      const p0 = vb(s0, da), p1 = vb(s1, da);
      if (!insideBal(p0.x, p0.z) || !insideBal(p1.x, p1.z)) { flushZone(); continue; }
      const e0 = clipD(s0, da, db), e1 = clipD(s1, da, db);
      const q0 = vb(s0, e0), q1 = vb(s1, e1);
      ik.quad(CARB, [p0.x, y, p0.z], [p1.x, y, p1.z], [q1.x, y, q1.z], [q0.x, y, q0.z]);
      if (k > 0) ik.quad({ preset: 'paint', color: '#3b3d44' }, [p1.x, yPrev, p1.z], [p1.x, y, p1.z], [p0.x, y, p0.z], [p0.x, yPrev, p0.z]);
      ik.quad({ preset: 'paint', color: C.creamL }, [p0.x, ySoff, p0.z], [q0.x, ySoff, q0.z], [q1.x, ySoff, q1.z], [p1.x, ySoff, p1.z]);
      if (k < NROW) { const yn = k + 1 < NROW ? rowY(k + 1) - 0.55 : Y2 - 0.55; if (e0 > db - 0.01 && e1 > db - 0.01) ik.quad({ preset: 'paint', color: C.creamL }, [q0.x, ySoff, q0.z], [q1.x, ySoff, q1.z], [q1.x, yn, q1.z], [q0.x, yn, q0.z]); }
      if (!ring.length) { ring.push([p0.x, p0.z]); ringO.push([q0.x, q0.z]); }
      ring.push([p1.x, p1.z]); ringO.push([q1.x, q1.z]);
      if (ring.length >= 5) { const lp = ring[ring.length - 1], lq = ringO[ringO.length - 1]; flushZone(); ring.push(lp); ringO.push(lq); }
    }
    flushZone();
  }
  // the back aisle in front of the rooms (Y2) where the rows stop short of z = 10.4
  for (let x = -14.2; x < 14.19; x += 0.71) {
    const xa = x, xb = Math.min(14.2, x + 0.71), xm = (xa + xb) / 2;
    const zb = Math.min(VZ - Math.sqrt(Math.max(0, (VR + BACKD) ** 2 - xm * xm)), 14.8);
    if (zb > 10.45) { flat(CARB, xa, 10.4, xb, zb + 0.05, Y2); ik.quad({ preset: 'paint', color: C.creamL }, [xa, Y2 - 0.55, 10.4], [xb, Y2 - 0.55, 10.4], [xb, Y2 - 0.55, zb], [xa, Y2 - 0.55, zb]); ik.ceilZone([[xa, 10.4], [xb, 10.4], [xb, zb], [xa, zb]], Y2 - 0.55); }
  }
  // the parapet: cream with blue-grey panels, a brass rail on top; and its collision
  for (let i = 0; i < NS; i++) {
    const s0 = sAt(i), s1 = sAt(i + 1), a = vb(s0, -0.12), b = vb(s1, -0.12), a2 = vb(s0, 0.08), b2 = vb(s1, 0.08);
    if (a.z > ZEND - 0.01 && b.z > ZEND - 0.01) continue;
    const y0 = YF - 0.75, y1 = YF + 0.82;
    quadUV(SIGN, A.parapet, [a.x, YF - 0.62, a.z], [b.x, YF - 0.62, b.z], [b.x, YF - 0.02, b.z], [a.x, YF - 0.02, a.z], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    quadUV(SIGN, A.parapet, [a.x, YF + 0.05, a.z], [b.x, YF + 0.05, b.z], [b.x, YF + 0.7, b.z], [a.x, YF + 0.7, a.z], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    ik.quad(TRIM, [a.x, y0, a.z], [a2.x, y0, a2.z], [b2.x, y0, b2.z], [b.x, y0, b.z], C.trim);
    ik.quad(TRIM, [a.x, y1, a.z], [b.x, y1, b.z], [b2.x, y1, b2.z], [a2.x, y1, a2.z], C.creamL);
    ik.quad(TRIM, [a2.x, y1, a2.z], [b2.x, y1, b2.z], [b2.x, YF, b2.z], [a2.x, YF, a2.z], C.cream);
    ik.quad(TRIM, [a.x, y0, a.z], [b.x, y0, b.z], [b.x, YF - 0.62, b.z], [a.x, YF - 0.62, a.z], '#d9cba8');
    ik.quad(TRIM, [a.x, YF - 0.02, a.z], [b.x, YF - 0.02, b.z], [b.x, YF + 0.05, b.z], [a.x, YF + 0.05, a.z], '#d9cba8');
    ik.quad(TRIM, [a.x, YF + 0.7, a.z], [b.x, YF + 0.7, b.z], [b.x, y1, b.z], [a.x, y1, a.z], '#e3d6b8');
    const r0 = vb(s0, -0.02), r1 = vb(s1, -0.02); ik.tube('metal', [r0.x, y1 + 0.18, r0.z], [r1.x, y1 + 0.18, r1.z], 0.025, 6);
    if (i % 3 === 0) ik.tube('metal', [r0.x, y1, r0.z], [r0.x, y1 + 0.18, r0.z], 0.012, 4);
    ik.solid([[a.x, a.z], [b.x, b.z], [b2.x, b2.z], [a2.x, a2.z]], YF - 0.3, YF + 1.2);
  }
  // columns under the balcony edge, from the raked floor to the soffit
  for (let s = 1.6; s < LTOT - 1.4; s += 2.55) { const p = vb(s, 0.6); column(p.x, p.z, hRake(p.z), YF - 0.55); }

  // ------------------------------------------------------------------ seats (balcony and hall): pan, tilted back, standard
  const SEATS = [];
  const seat = (x, z, y, fx, fz, color) => {
    const ry = Math.atan2(fx, fz), c = Math.cos(ry), s = Math.sin(ry), L = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    let [px, pz] = L(0, 0.04); obox('fabric', px, pz, 0.47, 0.44, y + 0.38, y + 0.47, ry, color, 'b');
    [px, pz] = L(0, -0.21); ik.geo('fabric', new THREE.BoxGeometry(0.47, 0.56, 0.08), px, y + 0.74, pz, { rx: -0.18, ry, color });
    [px, pz] = L(0.26, -0.02); obox('wood', px, pz, 0.05, 0.5, y, y + 0.64, ry, C.std, 'b');
    SEATS.push([x, z, y, ry]);
  };
  // balcony seats: along the middle of each row, facing the void; aisles at the centre, at +-52 degrees, across the arms
  const aisleBal = (s, x, z) => {
    if (s > L0 && s < L0 + LA) { const a = (s - L0) / VR; return Math.abs(a - PI / 2) < 0.055 || Math.abs(a - PI / 2 + 0.92) < 0.05 || Math.abs(a - PI / 2 - 0.92) < 0.05; }
    return (z > 29.0 && z < 30.0) || z > ZEND - 1.2;
  };
  const balSol = [];
  for (let k = 0; k < NROW; k++) {
    const [da, db] = rowD(k), dm = k === 0 ? 0.35 + 0.42 : da + 0.42, y = rowY(k);
    const Lrow = LTOT + (dm) * PI; let run = [];
    const flush = () => { if (run.length > 1) { const inner = run.map(p => [p.x - p.nx * 0.33, p.z - p.nz * 0.33]), outer = run.map(p => [p.x + p.nx * 0.3, p.z + p.nz * 0.3]).reverse(); ik.solid(inner.concat(outer), y, y + 0.9); } run = []; };
    const n = Math.floor(Lrow / 0.53);
    for (let i = 0; i <= n; i++) {
      const s = LTOT * i / n, p = vb(s, dm), q = vb(s, dm + 0.35);
      if (!insideBal(q.x, q.z) || !insideBal(p.x, p.z) || aisleBal(s, p.x, p.z) || (Math.abs(p.x) < 1.3 && p.z < 12.2)) { flush(); continue; }
      seat(p.x, p.z, y, -p.nx, -p.nz, C.seatB); run.push(p);
    }
    flush();
  }
  const nBal = SEATS.length;
  // the hall: rows on arcs round (0, 46), four sections, rake; not where the columns stand
  const hallIn = (x, z) => {
    if (z < 13.4 || z > 31.4) return false;
    const ax = Math.abs(x);
    if (z < 15.6) return ax < 9.4;
    // the side walls A-B and C-D, kept 1.2 m clear for the walkway behind the columns
    const xw = z < 24.2 ? 10.9 + (14.3 - 10.9) * (z - 15.7) / 8.5 : z < 27.4 ? 14.3 : 14.3 - (14.3 - 10.9) * (z - 27.4) / 7.6;
    return ax < xw - 2.2;
  };
  const colPts = []; for (let s = 1.6; s < LTOT - 1.4; s += 2.55) colPts.push(vb(s, 0.6));
  for (let j = 0; j < 20; j++) {
    const r = 15.0 + 0.95 * j; let run = [], ry0 = null;
    const flush = () => { if (run.length > 1) { const z0 = run[0], z1 = run[run.length - 1]; const R = []; const nn = run.length; for (const p of run) R.push([p[0] * (r - 0.33) / r, 46 + (p[1] - 46) * (r - 0.33) / r]); for (let m = nn - 1; m >= 0; m--) { const p = run[m]; R.push([p[0] * (r + 0.32) / r, 46 + (p[1] - 46) * (r + 0.32) / r]); } ik.solid(R, hRake((z0[1] + z1[1]) / 2) - 0.2, hRake((z0[1] + z1[1]) / 2) + 0.9); } run = []; void ry0; };
    const n = Math.floor(r * 1.3 / 0.53);
    for (let i = -n; i <= n; i++) {
      const th = i * 0.53 / r, x = Math.sin(th) * r, z = 46 - Math.cos(th) * r;
      const aisle = Math.abs(x) < 0.6 || Math.abs(Math.abs(th) - 0.33) < 0.024 * 22 / r;
      const nearCol = colPts.some(p => Math.hypot(p.x - x, p.z - z) < 0.55);
      if (!hallIn(x, z) || aisle || nearCol) { flush(); continue; }
      seat(x, z, hRake(z), -Math.sin(th), Math.cos(th), C.seat); run.push([x, z]);
    }
    flush();
  }
  const nHall = SEATS.length - nBal;
  void nHall; void balSol;

  // ------------------------------------------------------------------ the hall floor, walls and ambulatories (floor 01)
  ik.ramps.push({ x0: -18.2, z0: 15, x1: 18.2, z1: ZPIT, axis: 'z', neg: true, y0: YPIT, y1: 0 });
  {
    // the raked floor: strips across, carpet
    for (let z = 15; z < ZPIT - 0.01; z += 1.5) { const z1 = Math.min(ZPIT, z + 1.5); ik.quad({ preset: 'carpet', color: C.carpet }, [-17.6, hRake(z), z], [-17.6, hRake(z1), z1], [17.6, hRake(z1), z1], [17.6, hRake(z), z]); }
    flat({ preset: 'carpet', color: C.carpet }, -14.3, ZPIT, 14.3, 36.2, YPIT);
    // side walls between the hall and the ambulatories, up to the balcony soffit
    for (const sd of [-1, 1]) {
      const X = (u) => sd * u;
      const H1 = 3.8;
      wall(X(10.9), 15.7, X(14.3), 24.2, -1, H1, { t: 0.25 });
      wall(X(14.3), 27.4, X(10.9), 35.0, -1, H1, { t: 0.25 });
      ik.box(TRIM, Math.min(X(14.2), X(14.4)), H1 - 0.6, 24.2, Math.max(X(14.2), X(14.4)), H1, 27.4, { color: C.trim });
      // doors in the side walls to the ambulatory (drawn, kept closed) and exit signs at the openings
      doorSet(X(12.2), 19.0, sd < 0 ? Math.atan2(8.5, 3.4) : -Math.atan2(8.5, 3.4), 1.5, hRake(19.0) + 0.0, { h: 2.4, window: true });
      exitSign(X(14.15), 3.0, 25.8, sd < 0 ? PI / 2 : -PI / 2);
      // the ambulatory: between the side wall and the drum, ceiling 3.2 above the lobby level
      for (let z = 15.0; z < 34.9; z += 1.0) {
        const z1 = Math.min(34.9, z + 1.0);
        const xin = (zz) => zz < 24.2 ? 10.9 + (14.3 - 10.9) * Math.max(0, zz - 15.7) / 8.5 : zz < 27.4 ? 14.3 : 14.3 - (14.3 - 10.9) * (zz - 27.4) / 7.6;
        const xout = (zz) => Math.sqrt(Math.max(0, RD * RD - (zz - CZ) ** 2));
        const a0 = X(xin(z)), a1 = X(xin(z1)), b0 = X(xout(z)), b1 = X(xout(z1));
        const yc = 3.2;
        if (sd < 0) ik.quad(PL, [a0, yc, z], [a1, yc, z1], [b1, yc, z1], [b0, yc, z], C.creamL);
        else ik.quad(PL, [a0, yc, z], [b0, yc, z], [b1, yc, z1], [a1, yc, z1], C.creamL);
        ik.ceilZone([[a0, z], [b0, z], [b1, z1], [a1, z1]], yc);
        if (Math.round(z) % 4 === 1) ik.lightPanel((a0 + b0) / 2, yc, z + 0.5, 0.5, 0.5, { k: 2.4 });
      }
    }
    // the drum wall (both levels) round the east and west, with the side doors and the windows
    const aN = Math.asin((14.8 - CZ) / RD), aS = Math.asin((ZSTG - CZ) / RD);
    const NSEG = 40;
    const sideDoor = [25.2, 27.0];
    for (const sd of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= NSEG; i++) { const a = aN + (aS - aN) * i / NSEG; pts.push([sd * Math.cos(a) * RD, CZ + Math.sin(a) * RD]); }
      for (let i = 0; i < NSEG; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const zm = (az + bz) / 2;
        if (zm > sideDoor[0] - 0.2 && zm < sideDoor[1] + 0.2) continue;
        const y0 = -1.2;
        const win = (zm > 17.5 && zm < 21.0) || (zm > 29.0 && zm < 32.5);
        if (sd < 0) wall(bx, bz, ax, az, y0, YS, { t: 0.4 }); else wall(ax, az, bx, bz, y0, YS, { t: 0.4 });
        if (win) { const xi = (ax + bx) / 2 - sd * 0.21, nx = -sd; ik.quad('window', [xi, hRake(zm) + 1.5, az], [xi, hRake(zm) + 1.5, bz], [xi, hRake(zm) + 3.0, bz], [xi, hRake(zm) + 3.0, az].map((v, j) => v), undefined); void nx; }
      }
      // window frames
      for (const zc of [19.25, 30.75]) {
        const xw = sd * (Math.sqrt(RD * RD - (zc - CZ) ** 2) - 0.22), yb = hRake(zc);
        ik.box(TRIM, xw - 0.06, yb + 1.38, zc - 1.75, xw + 0.06, yb + 1.5, zc + 1.75, { color: C.trim });
        ik.box(TRIM, xw - 0.06, yb + 3.0, zc - 1.75, xw + 0.06, yb + 3.12, zc + 1.75, { color: C.trim });
        for (const dz of [-1.75, -0.6, 0.6, 1.75]) ik.box(TRIM, xw - 0.05, yb + 1.5, zc + dz - 0.04, xw + 0.05, yb + 3.0, zc + dz + 0.04, { color: '#e3d6b8' });
      }
      // the side entrance: an opening in the drum, a vestibule with inner doors, the outer doors
      const xo = sd * Math.sqrt(RD * RD - 0.01), xv = sd * 15.9, yd = hRake(26.1);
      const [za, zb] = sideDoor;
      ik.box(PL, Math.min(xo, xo + sd * 0.4), yd + 2.6, za - 0.2, Math.max(xo, xo + sd * 0.4), YS, zb + 0.2, { color: C.cream });
      wall(xv, za, xo, za, -1.2, 3.2, { t: 0.2 }); wall(xo, zb, xv, zb, -1.2, 3.2, { t: 0.2 });
      ik.solidBox(Math.min(xo - sd * 0.2, xo + sd * 0.4), za - 0.6, Math.max(xo - sd * 0.2, xo + sd * 0.4), za, -1.2, YS);
      ik.solidBox(Math.min(xo - sd * 0.2, xo + sd * 0.4), zb, Math.max(xo - sd * 0.2, xo + sd * 0.4), zb + 0.6, -1.2, YS);
      doorSet(xv, 26.1, sd < 0 ? PI / 2 : -PI / 2, 1.6, yd, { open: true, h: 2.4 });
      ik.box('wood', Math.min(xv, xv + sd * 0.05), yd + 2.5, za, Math.max(xv, xv + sd * 0.05), 3.2, zb, { color: '#5b3d24' });
      const ry = sd < 0 ? PI / 2 : -PI / 2;
      doorSet(xo - sd * 0.02, 26.1, ry, 1.6, yd, { h: 2.5, exit: true });
      panel(GLOW, A.doorglass, xo - sd * 0.06, yd + 1.35, 25.7, 0.55, 1.5, ry, glowK(1.2));
      panel(GLOW, A.doorglass, xo - sd * 0.06, yd + 1.35, 26.5, 0.55, 1.5, ry, glowK(1.2));
      outside(xo + sd * 0.3, 26.1, ry, 1.6, yd, 2.5);
      doorway(sd < 0 ? 5 : 6, xo + sd * 0.05, 26.1, ry, yd);
      ik.ceiling(PL, Math.min(xv, xo), za, Math.max(xv, xo), zb, yd + 2.7, { color: C.creamL });
    }
    // the wall closing the stage-end corners (plane of the stage arch), both levels
    for (const sd of [-1, 1]) wall(sd * 10.5, ZSTG, sd * Math.sqrt(RD * RD - (ZSTG - CZ) ** 2), ZSTG, 3.0, YS, { t: 0.3 });
    // passages' end walls toward the ambulatory are open; the north walls of the balcony level
    for (const sd of [-1, 1]) wall(sd * 14.3, 10.4, sd * 14.3, 14.8, Y2 - 2.4, YS, { t: 0.3 });
    // main-floor lights
    ik.light(0, 9.0, 24.0, { k: 26, dist: 30, color: '#ffe0b4' });
    ik.light(-9.0, 2.6, 21.0, { k: 4, dist: 10, color: '#ffd29c' });
    ik.light(9.0, 2.6, 21.0, { k: 4, dist: 10, color: '#ffd29c' });
    for (const sd of [-1, 1]) ik.light(sd * 11.0, 6.8, 31.5, { k: 5, dist: 13, color: '#ffc98c' });   // warm light on the drum and stage-flank walls
    // downlights in the balcony soffit
    for (let s = 3; s < LTOT - 2; s += 2.4) for (const d of [2.0, 5.0]) { const p = vb(s, d); const y = balY(d) - 0.555; if (!insideBal(p.x, p.z)) continue; ik.geo('glow', new THREE.CircleGeometry(0.1, 10), p.x, y, p.z, { rx: PI / 2, color: hc('#ffe7c4', 3.0) }); }
  }

  // ------------------------------------------------------------------ the stage: apron, steps, flank walls, proscenium, stage house
  {
    const YC = 63.56, RC = 30.26;                              // the apron front: an arc through (0, 33.3) and (+-10, 35)
    const apZ = (x) => YC - Math.sqrt(RC * RC - x * x);
    const N = 24, P = []; for (let i = 0; i <= N; i++) { const x = -10.5 + 21 * i / N; P.push([x, apZ(x)]); }
    // floor: strips from the apron edge back to the proscenium and into the stage house
    for (let i = 0; i < N; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      ik.quad({ preset: 'oak', color: C.oak, rough: 0.72 }, [ax, YST, az], [ax, YST, ZPR], [bx, YST, ZPR], [bx, YST, bz]);
      ik.floorZone([[ax, az], [bx, bz], [bx, ZPR], [ax, ZPR]], YST);
      quadUV(SIGN, A.grille, [ax, YPIT, az], [bx, YPIT, bz], [bx, YST - 0.04, bz], [ax, YST - 0.04, az], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      ik.box('wood', Math.min(ax, bx), YST - 0.05, Math.min(az, bz) - 0.03, Math.max(ax, bx), YST + 0.01, Math.max(az, bz) + 0.03, { color: '#4a3020' });
    }
    ik.solid(P.concat([[10.5, ZPR], [-10.5, ZPR]]), YPIT - 0.2, YST);
    // steps up at the front corners
    for (const sd of [-1, 1]) {
      const x0 = sd * 8.3, x1 = sd * 9.7, za = 33.2, zb = apZ(sd * 9.0) - 0.02;
      ik.stairs(Math.min(x0, x1), za, Math.max(x0, x1), zb, YPIT, YST, '+z', { mat: { preset: 'carpet', color: '#3c3a38' }, railMat: 'metal' });
    }
    flat({ preset: 'oak', color: C.oak, rough: 0.72 }, -7.2, ZPR, 7.2, 46.0, YST);
    // flank walls (diagonal, stage level to the springing) with the stage doors and tall panels
    for (const sd of [-1, 1]) {
      const ax = sd * 10.5, az = ZSTG, bx = sd * 7.2, bz = ZPR, L = Math.hypot(bx - ax, bz - az);
      if (sd < 0) wall(bx, bz, ax, az, YPIT, YS, { t: 0.3, op: [{ at: L / 2 - 0.55, w: 1.1, y0: YST, y1: YST + 2.3 }] });
      else wall(ax, az, bx, bz, YPIT, YS, { t: 0.3, op: [{ at: L / 2 - 0.55, w: 1.1, y0: YST, y1: YST + 2.3 }] });
      const ry = Math.atan2(-(bz - az), bx - ax) + (sd < 0 ? 0 : PI) + PI, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const nx = Math.sin(ry), nz = Math.cos(ry);
      doorSet(mx + nx * 0.16, mz + nz * 0.16, ry, 1.1, YST, { h: 2.3, leaf: '#6b4a2e' });
      for (const f of [0.18, 0.82]) { const px = ax + (bx - ax) * f + nx * 0.17, pz = az + (bz - az) * f + nz * 0.17; panel(SIGN, A.panelLine, px, YST + 3.9, pz, 0.9, 5.6, ry); }
      exitSign(mx + nx * 0.2, YST + 2.75, mz + nz * 0.2, ry);
    }
    // the proscenium wall and its opening
    wall(-7.2, ZPR, 7.2, ZPR, YST, YS, { t: 0.3, op: [{ at: 0.8, w: 12.8, y0: YST, y1: 7.4 }] });
    ik.box('matte', -6.4, YST, ZPR - 0.17, -6.25, 7.4, ZPR + 0.3, { color: C.black });
    ik.box('matte', 6.25, YST, ZPR - 0.17, 6.4, 7.4, ZPR + 0.3, { color: C.black });
    ik.box('matte', -6.4, 6.9, ZPR - 0.17, 6.4, 7.4, ZPR + 0.3, { color: C.black });
    ik.box(TRIM, -7.2, YS - 0.5, ZPR - 0.4, 7.2, YS, ZPR - 0.15, { color: C.trim });
    // the stage house: black box, legs, the projection screen
    ik.box('matte', -7.6, YST, 46.0, 7.6, 11, 46.3, { color: C.black });
    for (const sd of [-1, 1]) { ik.box('matte', sd * 7.3, YST, ZPR, sd * 7.6, 11, 46.0, { color: C.black, collide: [YST, 11] }); ik.box('fabric', sd * 6.0 - 0.6, YST, 42.6, sd * 6.0 + 0.6, 7.6, 42.75, { color: '#151517' }); }
    ik.box('matte', -7.6, 10.7, ZPR, 7.6, 11, 46.0, { color: C.black });
    ik.box('fabric', -6.4, 6.6, 41.2, 6.4, 7.5, 41.35, { color: '#1b1b1d' });
    panel(GLOW, A.slide, 0, 3.75, 43.6, 9.4, 5.5, PI, glowK(0.95));
    panel(GLOW, A.wash, 0, YST + 3.6, 45.95, 12.6, 7.2, PI, glowK(0.55));   // warm wash on the back wall around the screen
    ik.box('matte', -4.9, 0.95, 43.62, 4.9, 1.0, 43.66, { color: '#101012' });
    ik.solidBox(-7.6, 43.5, 7.6, 46, YST, 11);
    ceil('matte', -7.6, ZPR, 7.6, 46, 10.7, C.black);
    // the lectern and a table
    ik.box('wood', 2.9, YST, 37.7, 3.6, YST + 1.12, 38.25, { color: '#5a3a24', collide: [YST, YST + 1.2] });
    ik.box('wood', 2.85, YST + 1.12, 37.62, 3.65, YST + 1.16, 38.3, { color: '#3f2818' });
    panel(GLOW, { u0: A.slide.u0, u1: A.slide.u1, v0: A.slide.v0, v1: A.slide.v1 }, 3.25, YST + 1.24, 38.27, 0.32, 0.2, 0, glowK(0.9));
    ik.table(-3.6, 38.5, 1.8, 0.75, { y: YST, top: 'wood', topColor: '#4a3020', leg: 'metal' });
    ik.spot('foellinger-stage', 3.25, 38.9, 'Step up to the lectern', null, { y: YST });
    // the lighting truss under the stage arch
    const ty = 8.9, tz = 37.4;
    for (const dz of [-0.2, 0.2]) for (const dy of [0, 0.4]) ik.tube('metal', [-6.5, ty + dy, tz + dz], [6.5, ty + dy, tz + dz], 0.03, 6);
    for (let x = -6.5; x <= 6.51; x += 0.8) { ik.tube('metal', [x, ty, tz - 0.2], [x, ty + 0.4, tz + 0.2], 0.012, 4); ik.tube('metal', [x, ty, tz + 0.2], [x, ty + 0.4, tz - 0.2], 0.012, 4); }
    for (const sd of [-1, 1]) ik.tube('metal', [sd * 5.5, ty + 0.4, tz], [sd * 5.5, HS - 1, tz], 0.008, 4);
    for (let i = 0; i < 12; i++) {
      const x = -6.0 + i * 12 / 11;
      ik.geo('matte', new THREE.CylinderGeometry(0.12, 0.15, 0.4, 10), x, ty - 0.3, tz + 0.1, { rx: 0.6, color: '#1c1c1e' });
      ik.geo('glow', new THREE.CircleGeometry(0.1, 10), x, ty - 0.46, tz + 0.21, { rx: 0.6 + PI / 2, color: hc(i % 3 === 0 ? '#c9d8ff' : '#fff0d0', 3.2) });
    }
    ik.light(0, 9.4, 35.6, { k: 18, dist: 17, color: '#ffc890' });   // warm stage wash
  }

  // ------------------------------------------------------------------ 0115 / 0103 and the stairs to the balcony arms
  for (const sd of [-1, 1]) {
    const X = (u) => sd * u, xo = 14.3;
    flat({ preset: 'terrazzo', color: C.terr }, X(10.6), 34.4, X(xo), 41.4, YPIT);
    // outer wall with the door; south and east walls
    wall(X(xo), 34.9, X(xo), 41.4, YPIT, Y2, { t: 0.3, op: [{ at: 37.8 - 34.9, w: 1.6, y0: YPIT, y1: YPIT + 2.5 }] });
    wall(X(xo), 41.4, X(10.6), 41.4, YPIT, Y2, { t: 0.3 });
    wall(X(10.6), 41.4, X(10.6), 36.0, YPIT, Y2, { t: 0.3 });
    const ry = sd < 0 ? PI / 2 : -PI / 2;
    doorSet(X(xo - 0.17), 38.6, ry, 1.6, YPIT, { h: 2.5, exit: true, leaf: sd > 0 ? '#8a8f94' : undefined });
    panel(GLOW, A.doorglass, X(xo - 0.2), YPIT + 1.35, 38.2, 0.6, 1.6, ry, glowK(1.2));
    panel(GLOW, A.doorglass, X(xo - 0.2), YPIT + 1.35, 39.0, 0.6, 1.6, ry, glowK(1.2));
    if (sd > 0) ik.box('plastic', X(xo - 0.18) - 0.05, YPIT + 0.9, 37.3, X(xo - 0.18) + 0.05, YPIT + 1.05, 37.45, { color: '#2a5bd7' });   // the automatic-door push plate
    outside(X(xo + 0.15), 38.6, ry, 1.6, YPIT, 2.5);
    doorway(sd < 0 ? 7 : 8, X(xo + 0.05), 38.6, ry, YPIT);
    LOCAL[sd < 0 ? 7 : 8] = [X(13.8), 37.4, PI];   // appear in the clear strip beside the stair, facing the way into the hall
    // flights: 1 climbs south (x 10.7-11.9), landing, 2 climbs north (x 12.1-13.3) to the top landing at YF
    const yM = (YPIT + YF) / 2;
    ik.stairs(Math.min(X(10.7), X(11.9)), 35.6, Math.max(X(10.7), X(11.9)), 39.6, YPIT, yM, '+z', { mat: { preset: 'terrazzo', color: '#cfc5b2' }, rail: false });
    ik.stairs(Math.min(X(12.1), X(13.3)), 35.6, Math.max(X(12.1), X(13.3)), 39.6, yM, YF, '-z', { mat: { preset: 'terrazzo', color: '#cfc5b2' }, rail: false });
    const land = (x0, z0, x1, z1, y) => { ik.box({ preset: 'terrazzo', color: '#cfc5b2' }, Math.min(X(x0), X(x1)), y - 0.3, z0, Math.max(X(x0), X(x1)), y, z1, { color: '#cfc5b2' }); zoneR(Math.min(X(x0), X(x1)), z0, Math.max(X(x0), X(x1)), z1, y); ik.ceilZone([[Math.min(X(x0), X(x1)), z0], [Math.max(X(x0), X(x1)), z0], [Math.max(X(x0), X(x1)), z1], [Math.min(X(x0), X(x1)), z1]], y - 0.3); };
    land(10.7, 39.6, 13.3, 41.2, yM); land(10.7, 34.4, 13.3, 35.6, YF);
    ik.solidBox(Math.min(X(12.1), X(13.3)), 35.6, Math.max(X(12.1), X(13.3)), 39.6, YPIT - 0.2, yM - 0.15);
    ik.box(PL, Math.min(X(11.9), X(12.1)), YPIT, 35.6, Math.max(X(11.9), X(12.1)), YF + 1.0, 39.6, { color: C.cream, collide: [YPIT, YF + 1] });
    ik.solidBox(Math.min(X(13.3), X(13.5)), 35.6, Math.max(X(13.3), X(13.5)), 41.2, YPIT, YF + 1.2);
    for (const [x, za, zb, ya, yb] of [[13.35, 35.6, 39.6, YF, yM]]) { ik.tube('metal', [X(x), ya + 0.95, za], [X(x), yb + 0.95, zb], 0.03, 6); for (let i = 0; i <= 12; i++) { const f = i / 12, yy = ya + (yb - ya) * f; ik.tube('metal', [X(x), yy, za + (zb - za) * f], [X(x), yy + 0.95, za + (zb - za) * f], 0.009, 4); } }
    ik.ceiling(PL, Math.min(X(10.6), X(xo)), 34.4, Math.max(X(10.6), X(xo)), 41.4, Y2, { color: C.creamL });
  }

  // ------------------------------------------------------------------ floor 02: upper lobby 0209, corridors 0216 / 0204, rooms
  {
    const z0 = 2.3, zr = 6.88, H2 = 9.8;
    flat({ preset: 'carpet', color: '#6a5a4c' }, -9.6, z0, 9.6, zr, Y2);
    flat({ preset: 'carpet', color: '#6a5a4c' }, -1.29, zr, 1.29, 10.45, Y2);
    ceil(PL, -14.3, 0.4, 14.3, 10.4, H2, C.creamL);
    wall(-9.7, z0 - 0.15, 9.7, z0 - 0.15, Y2, H2, { t: 0.3 });
    ik.spot('foellinger-upper-lobby', 0, 4.6, 'Look around the upper lobby', null, { y: Y2 });
    for (const sd of [-1, 1]) {
      const X = (u) => sd * u;
      flat({ preset: 'carpet', color: '#6a5a4c' }, X(9.6), 0.5, X(14.2), 10.45, Y2);
      wall(X(9.7), z0 - 0.15, X(9.7), 0.35, Y2, H2, { t: 0.3 });
      wall(X(9.7), 0.35, X(14.3), 0.35, Y2, H2, { t: 0.3, op: [{ at: sd < 0 ? 4.6 - 2.55 - 0.9 : 2.55 - 0.9, w: 1.8, y0: Y2 + 0.85, y1: Y2 + 3.25 }] });
      // the wall between 0209 and the corridor, with an opening
      wall(X(9.7), z0 - 0.15, X(9.7), zr, Y2, H2, { t: 0.25, op: [{ at: 1.7, w: 1.6, y1: Y2 + 2.5 }] });
      // rooms block (0210 / STAIR5 west, 0207 / 0205 east): closed, doors on 0209 and the corridor
      if (sd < 0) { ik.box(PL, -9.7, Y2, zr, -1.29, H2, 10.4, { color: C.cream, collide: [Y2, H2] }); doorSet(-2.9, zr - 0.01, PI, 0.95, Y2, { plaque: '0210' }); doorSet(-7.3, zr - 0.01, PI, 0.95, Y2, {}); }
      else {
        // 0207 is the projection booth (its door stands open); the rest of the block stays closed
        ik.box(PL, 6.2, Y2, zr, 9.7, H2, 10.4, { color: C.cream, collide: [Y2, H2] });
        wall(1.29, zr + 0.1, 6.2, zr + 0.1, Y2, H2, { t: 0.2, op: [{ at: 3.2 - 0.5 - 1.29, w: 1.0, y0: Y2, y1: Y2 + 2.3 }] });
        wall(1.4, zr + 0.2, 1.4, 10.3, Y2, H2, { t: 0.22 });
        flat({ preset: 'carpet', color: '#34343a' }, 1.5, zr, 6.2, 10.3, Y2);
        doorSet(3.2, zr - 0.01, PI, 0.95, Y2, { plaque: '0207', open: true }); doorSet(9.69, 8.6, PI / 2, 0.95, Y2, { plaque: '0205' });
      }
      // the opening from the corridor end onto the balcony
      for (const z of [2.5, 6.0, 9.0]) ik.lightPanel(X(11.9), H2, z, 0.6, 0.6, { k: 2.6 });
    }
    // the back wall of the balcony (south faces of the rooms) up to the north lunette
    wall(-14.3, 10.4, 14.3, 10.4, Y2, YS + 1.0, { t: 0.25, op: [{ at: 1.4, w: 2.4, y0: Y2, y1: Y2 + 2.6 }, { at: 14.3 - 1.29, w: 2.58, y0: Y2, y1: Y2 + 2.6 }, { at: 14.3 + 3.0, w: 1.7, y0: Y2 + 1.2, y1: Y2 + 1.95 }, { at: 28.6 - 1.4 - 2.4, w: 2.4, y0: Y2, y1: Y2 + 2.6 }] });
    for (const x of [-12.9, 0, 12.9]) exitSign(x, Y2 + 2.95, 10.54, 0);
    for (const x of [-4.5, 4.5]) ik.lightPanel(x, H2, 4.6, 1.2, 0.6, { k: 2.6 });
    // a couple of benches in 0209
    for (const x of [-6, 6]) { ik.box('wood', x - 1.0, Y2 + 0.42, z0 + 0.2, x + 1.0, Y2 + 0.48, z0 + 0.62, { color: '#5e3f27' }); ik.solidBox(x - 1, z0 + 0.2, x + 1, z0 + 0.62, Y2, Y2 + 0.5); }
  }

  // ------------------------------------------------------------------ the ceiling: lunettes, arches, pendentives, dome, chandelier
  {
    const SEGA = 24, SEGB = 8, LA = 36, LB = 14;
    // the up-lit half domes behind the north, east and west arches: quarter ellipsoids (radius S along the arch, D out)
    const lun = (ox, oz, ux, uz, nx, nz, D, inset) => {
      const R = S - 0.02, P = (al, be) => { const a = R * Math.cos(al), b = R * Math.sin(al) * Math.sin(be), c = inset + D * Math.sin(al) * Math.cos(be); return [ox + ux * a + nx * c, YS + b, oz + uz * a + nz * c]; };
      for (let i = 0; i < LA; i++) for (let j = 0; j < LB; j++) {
        const a0 = PI * i / LA, a1 = PI * (i + 1) / LA, b0 = PI / 2 * j / LB, b1 = PI / 2 * (j + 1) / LB;
        const am = (a0 + a1) / 2, bm = (b0 + b1) / 2, yk = Math.sin(am) * Math.sin(bm), side = Math.cos(am) ** 2;
        const k = 0.6 - 0.34 * Math.pow(yk, 0.75) - 0.16 * side * Math.sin(bm), col = new THREE.Color('#f0e2cc').lerp(new THREE.Color('#aeaaa6'), Math.pow(yk, 0.8)).multiplyScalar(k);
        ik.quad('glow', P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1), col);
      }
      // the cove (hidden uplights) along the base
      for (let i = 0; i < SEGA; i++) { const a = P(PI * i / SEGA, 0), b = P(PI * (i + 1) / SEGA, 0); ik.quad(TRIM, [a[0], YS - 0.02, a[2]], [b[0], YS - 0.02, b[2]], [b[0] - nx * 0.5, YS - 0.02, b[2] - nz * 0.5], [a[0] - nx * 0.5, YS - 0.02, a[2] - nz * 0.5], C.trim); }
    };
    const AD = 1.5;   // the arch soffits are deep, pale grey-blue, with round downlights (photos 376 / 378)
    lun(10.5, CZ, 0, -1, 1, 0, RD - S - AD, AD);            // east
    lun(-10.5, CZ, 0, 1, -1, 0, RD - S - AD, AD);           // west
    lun(0, CZ - S, -1, 0, 0, -1, (CZ - S) - 10.4 - AD, AD);  // north
    // the dark booth windows in a row across each lunette (photos 376 / 378)
    for (const [ox, oz, ux, uz, nx, nz, D, xs] of [[10.5, CZ, 0, 1, 1, 0, RD - S - AD, [-2.6, 0, 2.6]], [-10.5, CZ, 0, 1, -1, 0, RD - S - AD, [-2.6, 0, 2.6]], [0, CZ - S, 1, 0, 0, -1, (CZ - S) - 10.4 - AD, [-2.9, 0, 2.9]]]) {
      for (const a of xs) {
        const yb = 3.1, be = Math.asin(yb / S), al = Math.acos(a / S), c = AD + D * Math.sin(al) * Math.cos(be) - 0.12;
        const cx = ox + ux * a + nx * c, cz = oz + uz * a + nz * c, hw = 0.72, hd = 0.03;
        ik.box('matte', cx - (ux ? 0 : hd) - Math.abs(ux) * hw, YS + yb - 0.24, cz - (uz ? 0 : hd) - Math.abs(uz) * hw, cx + (ux ? 0 : hd) + Math.abs(ux) * hw, YS + yb + 0.24, cz + (uz ? 0 : hd) + Math.abs(uz) * hw, { color: '#1d1e22' });
      }
    }
    // arch soffit bands (0.9 deep) and mouldings
    const arch = (ox, oz, ux, uz, nx, nz, deep, mat, c, uvCell) => {
      for (let i = 0; i < SEGA; i++) {
        const a0 = PI * i / SEGA, a1 = PI * (i + 1) / SEGA, R = S;
        const p = (a, o) => [ox + ux * R * Math.cos(a) + nx * o, YS + R * Math.sin(a), oz + uz * R * Math.cos(a) + nz * o];
        if (uvCell) quadUV(mat, uvCell, p(a0, 0), p(a0, deep), p(a1, deep), p(a1, 0), [[0, 0], [1, 0], [1, 1], [0, 1]]);
        else ik.quad(mat, p(a0, 0), p(a0, deep), p(a1, deep), p(a1, 0), c);
        const q = (a) => [ox + ux * (R + 0.05) * Math.cos(a) - nx * 0.04, YS + (R + 0.05) * Math.sin(a), oz + uz * (R + 0.05) * Math.cos(a) - nz * 0.04];
        ik.tube(TRIM, q(a0), q(a1), 0.14, 8);
        if (!uvCell && i % 4 === 2) { const L = p(a1, deep / 2), k = 0.05; ik.geo('glow', new THREE.SphereGeometry(0.11, 8, 6), L[0] - ux * Math.cos(a1) * k, L[1] - Math.sin(a1) * k, L[2] - uz * Math.cos(a1) * k, { color: hc('#fff4e0', 3.0) }); }
      }
      // pilaster under each springing
      for (const sd of [-1, 1]) { const px = ox + ux * sd * S, pz = oz + uz * sd * S; ik.box(TRIM, px - 0.45, YS - 0.6, pz - 0.45, px + 0.45, YS, pz + 0.45, { color: C.trim }); }
    };
    arch(10.5, CZ, 0, -1, 1, 0, AD, TRIM, '#dde0de');
    arch(-10.5, CZ, 0, 1, -1, 0, AD, TRIM, '#dde0de');
    arch(0, CZ - S, -1, 0, 0, -1, AD, TRIM, '#dde0de');
    arch(0, ZSTG, 1, 0, 0, 1, 1.0, SIGN, null, A.band);
    // the stage arch telescoping back to the proscenium: bands with coffers, faces between them, the back lunette
    {
      const steps = [[S, ZSTG + 1.0], [9.4, ZSTG + 2.3], [8.3, ZSTG + 3.6], [7.2, ZPR - 0.15]];
      let Rp = S, zp = ZSTG + 1.0;
      steps.forEach(([R, z1], si) => {
        const z0 = si === 0 ? ZSTG + 1.0 : steps[si - 1][1];
        if (si > 0) for (let i = 0; i < SEGA; i++) {   // the face between the bands
          const a0 = PI * i / SEGA, a1 = PI * (i + 1) / SEGA;
          quadUV(SIGN, A.coffer, [Rp * Math.cos(a0), YS + Rp * Math.sin(a0), z0], [R * Math.cos(a0), YS + R * Math.sin(a0), z0], [R * Math.cos(a1), YS + R * Math.sin(a1), z0], [Rp * Math.cos(a1), YS + Rp * Math.sin(a1), z0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
        }
        if (si > 0) for (let i = 0; i < SEGA; i++) {
          const a0 = PI * i / SEGA, a1 = PI * (i + 1) / SEGA;
          quadUV(SIGN, A.coffer, [R * Math.cos(a0), YS + R * Math.sin(a0), z0], [R * Math.cos(a0), YS + R * Math.sin(a0), z1], [R * Math.cos(a1), YS + R * Math.sin(a1), z1], [R * Math.cos(a1), YS + R * Math.sin(a1), z0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
        Rp = R; zp = z1;
      });
      for (let i = 0; i < SEGA; i++) {
        const a0 = PI * i / SEGA, a1 = PI * (i + 1) / SEGA;
        ik.quad(PL, [Rp * Math.cos(a1), YS + Rp * Math.sin(a1), zp], [Rp * Math.cos(a0), YS + Rp * Math.sin(a0), zp], [0, YS, zp], [0, YS, zp], C.cream);
      }
      // the band between the first arch and the second (the gap from z 35.5+1.0 handled by the first step's face)
      for (let i = 0; i < SEGA; i++) {
        const a0 = PI * i / SEGA, a1 = PI * (i + 1) / SEGA;
        ik.quad(TRIM, [S * Math.cos(a0), YS + S * Math.sin(a0), ZSTG + 1.0], [S * Math.cos(a0), YS + S * Math.sin(a0), ZSTG + 1.3], [S * Math.cos(a1), YS + S * Math.sin(a1), ZSTG + 1.3], [S * Math.cos(a1), YS + S * Math.sin(a1), ZSTG + 1.0], C.creamL);
      }
      // cornice at the springing across the stage end
      for (const sd of [-1, 1]) ik.box(TRIM, Math.min(sd * 7.0, sd * 10.9), YS - 0.35, ZSTG, Math.max(sd * 7.0, sd * 10.9), YS, ZPR, { color: C.trim });
    }
    // pendentives: the sphere through the four springing corners, between the arches, gold lattice with a roundel
    {
      const RP = S * Math.SQRT2, NI = 12, NJ = 8;
      for (let k = 0; k < 4; k++) {
        const p0 = k * PI / 2;
        const pt = (u, v) => {
          const ps = p0 + u * PI / 2, rmax = S / Math.max(Math.abs(Math.cos(ps)), Math.abs(Math.sin(ps)));
          const rho = S + (rmax - S) * v, y = YS + Math.sqrt(Math.max(0, RP * RP - rho * rho));
          return [CX + Math.cos(ps) * rho, y, CZ + Math.sin(ps) * rho];
        };
        // texture projected flat, seen from the hall: across the pendentive and up it (so the lattice stays straight)
        const pc = p0 + PI / 4, TW = S * Math.SQRT1_2;
        const uvP = (q) => [0.5 + ((q[0] - CX) * -Math.sin(pc) + (q[2] - CZ) * Math.cos(pc)) / (2 * TW), (q[1] - YS) / S];
        for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
          const u0 = i / NI, u1 = (i + 1) / NI, v0 = j / NJ, v1 = (j + 1) / NJ;
          const q = [pt(u0, v0), pt(u0, v1), pt(u1, v1), pt(u1, v0)]; quadUV(SIGN, k < 2 ? A.pend : A.pendN, ...q, q.map(uvP));
        }
      }
    }
    // the dome: base cornice, shallow cap, coffered ring, the bright oculus
    {
      const NR = 48, cap = (rho) => HS + 0.35 + 2.6 * (1 - (rho / S) ** 2);
      for (let i = 0; i < NR; i++) {
        const a0 = 2 * PI * i / NR, a1 = 2 * PI * (i + 1) / NR;
        const P = (r, a, y) => [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r];
        ik.quad(TRIM, P(S, a0, HS), P(S, a1, HS), P(S - 0.35, a1, HS + 0.35), P(S - 0.35, a0, HS + 0.35), C.trim);
        const rs = [S - 0.35, 8.0, 6.0, 4.6, 3.0];
        for (let j = 0; j < rs.length - 1; j++) {
          const ra = rs[j], rb = rs[j + 1];
          if (j === 2) quadUV(SIGN, A.ring, P(ra, a0, cap(ra)), P(ra, a1, cap(ra)), P(rb, a1, cap(rb)), P(rb, a0, cap(rb)), [[(i % 6) / 6, 0], [((i % 6) + 1) / 6, 0], [((i % 6) + 1) / 6, 1], [(i % 6) / 6, 1]]);
          else ik.quad(PL, P(ra, a0, cap(ra)), P(ra, a1, cap(ra)), P(rb, a1, cap(rb)), P(rb, a0, cap(rb)), j === 0 ? C.cream : C.creamL);
        }
        ik.quad(TRIM, P(3.0, a0, cap(3.0)), P(3.0, a1, cap(3.0)), P(3.0, a1, cap(3.0) + 0.5), P(3.0, a0, cap(3.0) + 0.5), C.gold);
        ik.quad(PL, P(3.0, a0, cap(3.0) + 0.5), P(3.0, a1, cap(3.0) + 0.5), P(1.0, a1, cap(3.0) + 0.6), P(1.0, a0, cap(3.0) + 0.6), C.creamL);
        ik.quad(TRIM, P(1.0, a0, cap(3.0) + 0.6), P(1.0, a1, cap(3.0) + 0.6), P(0, a1, cap(3.0) + 0.45), P(0, a0, cap(3.0) + 0.45), C.gold);
      }
      // springing ledge: from the arches / lunettes out to the walls (not over the stage)
      const inU = (x, z) => {
        const lx = x - CX, lz = z - CZ;
        if (Math.abs(lx) <= S && Math.abs(lz) <= S) return true;
        if (lx > S && (lz / S) ** 2 + ((lx - S) / (RD - S)) ** 2 <= 1) return true;
        if (lx < -S && (lz / S) ** 2 + ((-lx - S) / (RD - S)) ** 2 <= 1) return true;
        if (lz < -S && (lx / S) ** 2 + ((-lz - S) / (CZ - S - 10.4)) ** 2 <= 1) return true;
        return false;
      };
      const rOut = (ps) => { let r = RD; const c = Math.cos(ps), s = Math.sin(ps); if (s < -1e-3) r = Math.min(r, (CZ - 10.4) / -s); if (s > 1e-3) r = Math.min(r, (ZSTG - CZ) / s); if (Math.abs(c) > 1e-3 && CZ + s * 14.3 / Math.abs(c) < 14.8) r = Math.min(r, 14.3 / Math.abs(c)); return r; };
      const rIn = (ps) => { let r = 0; while (r < 20 && inU(CX + Math.cos(ps) * r, CZ + Math.sin(ps) * r)) r += 0.05; return r; };
      const NL = 96;
      for (let i = 0; i < NL; i++) {
        const a0 = -PI + 2 * PI * i / NL, a1 = -PI + 2 * PI * (i + 1) / NL, am = (a0 + a1) / 2;
        if (am > PI / 4 - 0.01 && am < 3 * PI / 4 + 0.01) continue;
        const ri0 = rIn(a0), ri1 = rIn(a1), ro0 = rOut(a0), ro1 = rOut(a1);
        if (ro0 <= ri0 && ro1 <= ri1) continue;
        const P = (r, a) => [CX + Math.cos(a) * r, YS, CZ + Math.sin(a) * r];
        const A0 = P(ri0, a0), A1 = P(ri1, a1), B0 = P(Math.max(ri0, ro0), a0), B1 = P(Math.max(ri1, ro1), a1);
        ik.quad(TRIM, A0, A1, B1, B0, C.trim);
        ik.quad(TRIM, [A0[0], YS - 0.25, A0[2]], [B0[0], YS - 0.25, B0[2]], [B1[0], YS - 0.25, B1[2]], [A1[0], YS - 0.25, A1[2]], '#e6dabf');
        ik.quad(TRIM, [A0[0], YS - 0.25, A0[2]], [A1[0], YS - 0.25, A1[2]], [A1[0], YS, A1[2]], [A0[0], YS, A0[2]], C.trim);
      }
    }
    // the ring chandelier on rods
    {
      const yc = 14.2, R = 2.5;
      ik.geo(TRIM, new THREE.CylinderGeometry(R, R, 0.55, 40, 1, true), CX, yc, CZ, { color: C.creamL });
      ik.geo(TRIM, new THREE.CylinderGeometry(R - 0.12, R - 0.12, 0.55, 40, 1, true), CX, yc, CZ, { color: '#d9ccae' });
      ik.geo('metal', new THREE.TorusGeometry(R + 0.03, 0.06, 6, 40), CX, yc + 0.28, CZ, { rx: PI / 2, color: C.brass });
      ik.geo('metal', new THREE.TorusGeometry(R + 0.03, 0.06, 6, 40), CX, yc - 0.28, CZ, { rx: PI / 2, color: C.brass });
      ik.geo('glow', new THREE.RingGeometry(R * 0.78, R - 0.12, 40, 1), CX, yc - 0.2, CZ, { rx: -PI / 2, color: hc('#fff2d8', 1.15) });
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; ik.tube('metal', [CX, yc - 0.18, CZ], [CX + Math.cos(a) * (R - 0.1), yc - 0.18, CZ + Math.sin(a) * (R - 0.1)], 0.035, 5); ik.geo('glow', new THREE.SphereGeometry(0.13, 10, 8), CX + Math.cos(a) * (R * 0.62), yc - 0.34, CZ + Math.sin(a) * (R * 0.62), { color: hc('#fff6e4', 4.2) }); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.2; ik.geo('glow', new THREE.SphereGeometry(0.11, 10, 8), CX + Math.cos(a) * 1.0, yc - 0.32, CZ + Math.sin(a) * 1.0, { color: hc('#fff6e4', 4.0) }); }
      ik.geo('glow', new THREE.SphereGeometry(0.2, 12, 8), CX, yc - 0.32, CZ, { color: hc('#fff6e4', 4.0) });
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; ik.tube('metal', [CX + Math.cos(a) * R * 0.9, yc + 0.28, CZ + Math.sin(a) * R * 0.9], [CX + Math.cos(a) * 1.2, HS + 3.0, CZ + Math.sin(a) * 1.2], 0.025, 5); }
      ik.spot('foellinger-dome', CX, CZ, 'Look up at the dome', null, { y: hRake(CZ) });
    }
    ik.light(0, 15.5, 25, { k: 14, dist: 22, color: '#fff1d8' });
  }

  // ------------------------------------------------------------------ people and spots
  {
    const sAt2 = (x, z) => SEATS.reduce((b, s) => (Math.hypot(s[0] - x, s[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? s : b), SEATS[0]);
    const sit = (x, z, o = {}) => { const s = sAt2(x, z); ik.npc(s[0], s[1], { pose: o.pose || 'sit', ry: s[3], y: s[2], name: o.name, say: o.say, seed: o.seed }); s.taken = true; return s; };
    const mid = sit(1.5, 24.0, { name: 'Maya', say: ['Foellinger fits a whole intro class. Get here early or it is the balcony for you.', 'The dome is better than the slides. Do not tell the professor.'] });
    ik.spot('foellinger-seat', 0, mid[1] + 0.3, 'Take a seat', null, { y: mid[2], r: 1.0 });   // in the centre aisle beside her row
    sit(-4.2, 21.5); sit(5.6, 27.3, { pose: 'read' }); sit(-7.8, 26.0); sit(2.4, 18.5, { pose: 'read' }); sit(-1.8, 29.8);
    sit(0.8, 15.2, { name: 'Dev', say: ['Back row of the floor. Close to the door for the 10:50 sprint.', 'They say the balcony was added because the first acoustics were that bad. I just like the view.'] });
    // the balcony
    const bp = vb(L0 + LA / 2 + 0.6, 1.6);
    sit(bp.x, bp.z); sit(-6.4, 14.4, { pose: 'read' }); sit(13.5, 24.0);
    ik.spot('foellinger-balcony', 0, VZ - VR - 0.75, 'Lean on the balcony rail', null, { y: YF });
    // the stage and lobby
    ik.npc(0.4, 40.1, { pose: 'stand', ry: PI, y: YST, name: 'Professor', say: ['You want to guest-lecture? The lectern is yours. Seven hundred people, no pressure.', 'Recursion: to understand it, you first have to understand recursion.', 'The piano is tuned. The audience is not. Play something anyway.'] });
    ik.npc(-3.0, 6.0, { pose: 'walk', path: [[-11.5, 5.2], [11.5, 5.2], [11.5, 7.6], [-11.5, 7.6]], speed: 1.15 });
    ik.npc(3.3, 3.5, { pose: 'stand', ry: -2.3, name: 'Usher', say: ['Doors to the floor are straight ahead. Balcony is up the stairs at either end.', 'No food in the hall, please. The seats are older than your grandparents.', 'The projection booth is upstairs, room 0207. If the door happens to be open, I did not see you.', 'Stand under the middle of the dome and clap once. Go on. Everybody does.'] });
    ik.npc(-12.0, 23.0, { pose: 'walk', path: [[-12.6, 17.5], [-15.8, 26.0], [-12.6, 33.5], [-15.8, 26.0]], speed: 1.0, y: -0.4 });
  }

  // ------------------------------------------------------------------ things to do: lecture to a full hall, the piano, the dome's echo,
  // the wave from the balcony, a nap in the middle of the hall, movie night from the projection booth (0207)
  {
    const FX = new THREE.Group(); FX.name = 'foellinger-fx'; FX.position.set(TX, 0, TZ); ik.root.add(FX);
    const toast = (g, a, b, ms = 5200) => { if (g && g.hud) g.hud.toast(a, b, ms); };
    const snd = (g, fn) => { try { const a = g && g.activities && g.activities.audio; if (a) fn(a); } catch { /* silent */ } };
    const once = (g, key, n, why) => { if (!I || I.flags[key]) return false; I.setFlag(key, true); try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* no points */ } return true; };
    const SP = (id) => ik.spots.find(s => s.id === id);
    const timers = new Set();
    const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const applause = (g, n = 26, ms = 2200) => { for (let i = 0; i < n; i++) later(Math.random() * ms, () => snd(g, a => a.blip(1400 + Math.random() * 2600, 0.03, 'square', 0.025))); };
    const laugh = (g) => { for (let i = 0; i < 9; i++) later(i * 70 + Math.random() * 60, () => snd(g, a => a.blip(420 + Math.random() * 380, 0.07, 'triangle', 0.035))); };

    // ---- the audience: most seats taken (instanced: three draw calls for the whole hall)
    const seatSpot = SP('foellinger-seat');
    const people = SEATS.filter((s, i) => !s.taken && rnd() < (i < nBal ? 0.42 : 0.6) && Math.hypot(s[0] - seatSpot.x, s[1] - seatSpot.z) > 1.5);
    const N = people.length, dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
    const inst = (geo, rough) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: rough }), N); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.name = 'audience'; FX.add(m); return m; };
    const gT = new THREE.SphereGeometry(0.25, 8, 5); gT.scale(0.92, 1.22, 0.6); gT.translate(0, 0.8, 0);
    const gH = new THREE.SphereGeometry(0.105, 8, 6); gH.translate(0, 1.225, 0.02);
    const gR = new THREE.SphereGeometry(0.114, 8, 4, 0, PI * 2, 0, PI * 0.56); gR.translate(0, 1.24, -0.006);
    const torso = inst(gT, 0.9), head = inst(gH, 0.7), hair = inst(gR, 0.85);
    const SHIRT = ['#1f2a44', '#d8d4ca', '#7a1f2b', '#2f5d3a', '#4a4f57', '#c9732e', '#31456b', '#8a8f94', '#e35205', '#13294b', '#b9a37a', '#5b3a5e'];
    const SKIN = ['#f1c9a5', '#e0ac7e', '#c68b5e', '#a26a42', '#7a4a2c', '#f6d7bd'], HAIR = ['#1b1512', '#2e2018', '#5a3a22', '#8a6a3a', '#111111', '#3a2a1c'];
    const col = new THREE.Color(), pick = (a) => a[Math.floor(rnd() * a.length)];
    people.forEach((s, i) => { torso.setColorAt(i, col.set(pick(SHIRT))); head.setColorAt(i, col.set(pick(SKIN))); hair.setColorAt(i, col.set(pick(HAIR))); s.ph = rnd() * 6.283; s.ang = Math.atan2(s[1] - CZ, s[0] - CX); s.sc = 0.93 + rnd() * 0.12; });
    let anim = null;                                   // { mode: 'bob' | 'wave' | 'ovation', t, dur }
    const pose = () => {
      const t = anim ? anim.t : 0, env = anim ? Math.max(0, Math.min(1, t * 3, (anim.dur - t) * 2)) : 0, mode = anim && anim.mode;
      for (let i = 0; i < N; i++) {
        const s = people[i]; let dy = 0, lean = 0;
        if (mode === 'bob') { dy = 0.03 * Math.abs(Math.sin(t * 10 + s.ph)) * env; lean = 0.12 * Math.sin(t * 5 + s.ph) * env; }
        else if (mode === 'wave') { const c = Math.cos(t * 3.4 - s.ang * 2); dy = 0.4 * Math.pow(Math.max(0, c), 3) * env; }
        else if (mode === 'ovation') dy = (0.34 + 0.035 * Math.sin(t * 9 + s.ph)) * env;
        dummy.position.set(s[0], s[2] + dy, s[1]); dummy.rotation.set(lean, s[3], 0); dummy.scale.setScalar(s.sc); dummy.updateMatrix();
        torso.setMatrixAt(i, dummy.matrix); head.setMatrixAt(i, dummy.matrix); hair.setMatrixAt(i, dummy.matrix);
      }
      torso.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = hair.instanceMatrix.needsUpdate = true;
    };
    pose();
    const react = (mode, dur) => { anim = { mode, t: 0, dur }; };

    // ---- the big screen: your slides, or the film from the booth
    const cvS = document.createElement('canvas'); cvS.width = 768; cvS.height = 450; const gs = cvS.getContext('2d');
    const txS = new THREE.CanvasTexture(cvS); txS.colorSpace = THREE.SRGBColorSpace; txS.anisotropy = 4;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 5.5), new THREE.MeshBasicMaterial({ map: txS, color: hc('#ffffff', 0.95) }));
    scr.position.set(0, 3.75, 43.56); scr.rotation.y = PI; scr.visible = false; scr.name = 'foellinger-screen'; FX.add(scr);
    const SL = [
      ['ILLINI 101', ['Guest lecturer: you', 'Press E for the next slide', 'Relax. They can only smell a little fear.']],
      ['Rule 1: The squirrels were here first', ['They own the Quad. You are a guest.', 'An acorn is a binding contract.', 'Never negotiate with the big one by the Union.']],
      ['Rule 2: The wind is a required course', ['South Quad in February: 3 credit hours', 'Umbrellas are single-use items here', 'Attendance is mandatory and involuntary']],
      ['Rule 3: Green Street at 11:50', ['Everyone is late to the same lunch', 'The crosswalk is a suggestion with paint on it', 'Walk fast. Order faster.']],
      ['Rule 4: Find your room before day one', ['There are two Siebel Centers. Guess which.', 'Altgeld room numbers are a logic puzzle', 'Foellinger has 1,369 seats and one good one']],
      ['Any questions?', ['No?', 'Class dismissed.', 'I-L-L . . .']],
    ];
    const REACT = ['Seven hundred people look up from their laptops. Terrifying.', 'A ripple of laughter. Somebody in row ten writes it down.', 'Knowing groans from everyone who has crossed the South Quad in February.', 'Applause from the people who were late today.', 'The first-years take notes. The seniors nod slowly.', 'The whole hall answers: ". . . I-N-I!" Then a standing ovation.'];
    const drawSlide = (i) => {
      const [title, lines] = SL[i], w = cvS.width, h = cvS.height;
      gs.fillStyle = '#ffffff'; gs.fillRect(0, 0, w, h); gs.fillStyle = '#13294b'; gs.fillRect(0, 0, w, 86); gs.fillStyle = '#ff5f05'; gs.fillRect(0, 86, w, 9);
      T(gs, title, 30, 46, 44, '#fff', 800, 'left', F, w - 60);
      lines.forEach((ln, k) => T(gs, '•  ' + ln, 48, 160 + k * 78, i === SL.length - 1 ? 46 : 34, '#1b1b1b', i === SL.length - 1 ? 800 : 500, 'left', F, w - 96));
      T(gs, `${i + 1} / ${SL.length}`, w - 24, h - 24, 20, '#8a8f94', 600, 'right');
      txS.needsUpdate = true;
    };
    const drawFilm = (t) => {
      const w = cvS.width, h = cvS.height, cx = w / 2, cy = h / 2;
      if (t < 5) {                                                    // the countdown leader
        gs.fillStyle = '#d9d2bf'; gs.fillRect(0, 0, w, h); gs.strokeStyle = '#2a2622'; gs.lineWidth = 4;
        gs.beginPath(); gs.moveTo(cx, 0); gs.lineTo(cx, h); gs.moveTo(0, cy); gs.lineTo(w, cy); gs.stroke();
        for (const r of [150, 185]) { gs.beginPath(); gs.arc(cx, cy, r, 0, PI * 2); gs.stroke(); }
        gs.fillStyle = 'rgba(40,36,30,0.28)'; gs.beginPath(); gs.moveTo(cx, cy); gs.arc(cx, cy, 185, -PI / 2, -PI / 2 + (t % 1) * PI * 2); gs.fill();
        T(gs, String(5 - Math.floor(t)), cx, cy + 8, 230, '#1b1814', 800, 'center');
      } else {
        const u = (t - 5) % 16;
        gs.fillStyle = '#12100e'; gs.fillRect(0, 0, w, h);
        if (u < 3.5) { T(gs, 'ILLINI MOVIE NIGHT', cx, cy - 30, 62, '#efe6cf', 800, 'center', 'Georgia, serif', w - 80); T(gs, 'presents', cx, cy + 50, 34, '#c9bfa6', 500, 'center', 'Georgia, serif'); }
        else if (u < 7.5) { T(gs, 'THE SQUIRREL WHO', cx, cy - 46, 58, '#efe6cf', 800, 'center', 'Georgia, serif', w - 80); T(gs, 'STOLE HOMECOMING', cx, cy + 30, 58, '#efe6cf', 800, 'center', 'Georgia, serif', w - 80); T(gs, 'a silent picture in one reel', cx, cy + 110, 24, '#c9bfa6', 500, 'center', 'Georgia, serif'); }
        else {                                                        // the chase across the Quad
          const k = (u - 7.5) / 8.5, gy = h * 0.78;
          gs.fillStyle = '#bdb6a2'; gs.fillRect(0, 0, w, gy); gs.fillStyle = '#6f6a5c'; gs.fillRect(0, gy, w, h - gy);
          gs.fillStyle = '#8f8976'; for (let i = 0; i < 5; i++) { const x = ((i * 190 - k * 520) % (w + 200) + w + 200) % (w + 200) - 100; gs.fillRect(x - 6, gy - 150, 12, 150); gs.beginPath(); gs.arc(x, gy - 170, 62, 0, PI * 2); gs.fill(); }
          const sx = w * (0.15 + 0.6 * k), hop = Math.abs(Math.sin(t * 9)) * 26, sy = gy - 26 - hop;
          gs.fillStyle = '#2a2622'; gs.beginPath(); gs.ellipse(sx, sy, 34, 20, 0, 0, PI * 2); gs.fill(); gs.beginPath(); gs.arc(sx + 34, sy - 14, 14, 0, PI * 2); gs.fill();
          gs.beginPath(); gs.ellipse(sx - 40, sy - 26, 16, 34, -0.5, 0, PI * 2); gs.fill();
          gs.fillStyle = '#efe6cf'; gs.beginPath(); gs.arc(sx + 54, sy - 4, 9, 0, PI * 2); gs.fill();
          const px = sx - 210 - 30 * Math.sin(t * 2);                 // the marching band, in pursuit
          gs.fillStyle = '#2a2622'; for (let i = 0; i < 3; i++) { const bx = px - i * 46, by = gy - 4 - Math.abs(Math.sin(t * 8 + i)) * 8; gs.fillRect(bx - 9, by - 70, 18, 46); gs.beginPath(); gs.arc(bx, by - 82, 11, 0, PI * 2); gs.fill(); gs.fillRect(bx - 8, by - 26, 6, 26); gs.fillRect(bx + 2, by - 26, 6, 26); gs.fillRect(bx - 6, by - 106, 12, 14); }
        }
        for (let i = 0; i < 5; i++) { gs.fillStyle = `rgba(255,250,235,${0.05 + Math.random() * 0.1})`; gs.fillRect(Math.random() * w, 0, 1.5, h); }
      }
      txS.needsUpdate = true;
    };

    // ---- the stage: guest lecture (E = next slide; the hall reacts)
    let lec = -1, movie = false, filmT = 0, filmAcc = 0;
    const stage = SP('foellinger-stage');
    stage.onInteract = (g, s) => {
      if (movie) { toast(g, 'Foellinger Auditorium', 'A film is running. Lecturing over it would be rude, even here.', 3200); return; }
      lec++;
      if (lec >= SL.length) { lec = -1; scr.visible = false; s.label = 'Step up to the lectern'; toast(g, 'Foellinger Auditorium', 'You gather your notes. The next class is already filing in.', 3200); return; }
      scr.visible = true; drawSlide(lec); s.label = lec < SL.length - 1 ? 'Next slide' : 'Take a bow';
      toast(g, SL[lec][0], REACT[lec], 4600);
      if (lec === SL.length - 1) { react('ovation', 6); applause(g, 60, 4500); snd(g, a => a.success()); if (!once(g, 'foellinger-lecture', 15, 'Guest lecture at Foellinger')) try { g.fun.award(2, 'Encore lecture', { quiet: true }); } catch { /* no points */ } }
      else if (lec === 0) react('bob', 1.6);
      else { react(lec % 2 ? 'bob' : 'wave', lec % 2 ? 2.4 : 3.2); if (lec % 2) laugh(g); else applause(g, 16, 1500); }
    };

    // ---- the grand piano, stage left (E = the next note; finish the phrase for applause)
    {
      const xk = -4.2, zs = 41.5, top = YST + 1.0, BLK = { preset: 'plastic', rough: 0.18, color: '#0d0d10' };
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(2.1, 0); sh.lineTo(2.1, 0.5); sh.bezierCurveTo(2.1, 0.95, 1.25, 0.72, 0.98, 1.1); sh.bezierCurveTo(0.8, 1.32, 0.45, 1.45, 0, 1.45); sh.closePath();
      const body = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }); body.rotateX(PI / 2); body.rotateY(PI);
      ik.geo(BLK, body, xk, top, zs);
      const lid = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 8 }); lid.rotateX(PI / 2); lid.rotateY(PI); lid.rotateX(0.42);
      ik.geo(BLK, lid, xk, top + 0.035, zs);
      ik.tube('metal', [xk - 0.9, top, zs - 1.2], [xk - 0.9, top + 0.5, zs - 1.18], 0.012, 5);
      ik.box(BLK, xk, YST + 0.62, zs - 1.43, xk + 0.24, YST + 0.72, zs - 0.02, { color: '#0d0d10' });
      ik.box('plastic', xk + 0.02, YST + 0.72, zs - 1.39, xk + 0.2, YST + 0.735, zs - 0.06, { color: '#f4f1e8' });
      for (let k = 0; k < 30; k++) if (![2, 6].includes(k % 7)) ik.box('plastic', xk + 0.02, YST + 0.735, zs - 1.37 + k * 0.0443, xk + 0.13, YST + 0.75, zs - 1.37 + k * 0.0443 + 0.022, { color: '#101012' });
      ik.box(BLK, xk - 0.02, top - 0.02, zs - 1.2, xk + 0.02, top + 0.28, zs - 0.25, { color: '#0d0d10' });
      for (const [x, z] of [[xk - 0.12, zs - 0.12], [xk - 0.12, zs - 1.33], [xk - 1.9, zs - 0.3]]) { ik.cyl(BLK, x, YST + 0.06, z, 0.055, 0.04, 0.64, { seg: 10, color: '#0d0d10' }); ik.cyl('metal', x, YST, z, 0.03, 0.03, 0.06, { seg: 8, color: C.brass }); }
      ik.box(BLK, xk - 0.25, YST + 0.02, zs - 0.82, xk - 0.15, YST + 0.7, zs - 0.62, { color: '#0d0d10' });
      ik.box('leather', xk + 0.42, YST + 0.42, zs - 1.1, xk + 0.82, YST + 0.5, zs - 0.34, { color: '#1a1a1c' });
      for (const z of [zs - 1.05, zs - 0.39]) ik.box(BLK, xk + 0.46, YST, z - 0.03, xk + 0.78, YST + 0.42, z + 0.03, { color: '#0d0d10' });
      ik.solidBox(xk - 2.12, zs - 1.47, xk + 0.26, zs + 0.02, YST, YST + 1.2); ik.solidBox(xk + 0.42, zs - 1.1, xk + 0.82, zs - 0.34, YST, YST + 0.5);
      const NOTE = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0 }, TUNE = 'EEFGGFEDCCDEEDD'.split(''), TUNE2 = 'EEFGGFEDCCDEDCC'.split('');
      let pn = 0, half = 0;
      ik.spot('foellinger-piano', xk + 1.15, zs - 0.72, 'Play the piano', (g, s) => {
        const tune = half ? TUNE2 : TUNE, f = NOTE[tune[pn]];
        snd(g, a => { a.blip(f, 0.7, 'triangle', 0.2); a.blip(f * 2, 0.35, 'sine', 0.05); });
        pn++; s.label = `Play the next note (${pn}/${tune.length})`;
        if (pn >= tune.length) {
          pn = 0; half = 1 - half; s.label = 'Play the piano';
          if (half) toast(g, 'Ode to Joy', 'The first phrase rings round the dome. A few heads turn. Keep going: the answer is eight bars away.', 4200);
          else { toast(g, 'Ode to Joy', 'Beethoven, on a Steinway-sized budget. The hall applauds; someone shouts for the fight song.', 5200); react('ovation', 4); applause(g, 40, 3000); once(g, 'foellinger-piano', 10, 'Played the Foellinger piano'); }
        }
      }, { y: YST, r: 1.05 });
    }

    // ---- the dome: clap once under the middle of it
    SP('foellinger-dome').label = 'Clap under the dome';
    SP('foellinger-dome').onInteract = (g) => {
      if (g.rig) g.rig.pitch = -0.48;
      [0, 330, 640, 930, 1200].forEach((ms, k) => later(ms, () => snd(g, a => { a.blip(2100 - k * 90, 0.035, 'square', 0.16 / (1 + k * 1.4)); a.blip(900, 0.05, 'triangle', 0.1 / (1 + k * 1.4)); })));
      toast(g, 'The dome', 'Clap . . . clap . . . clap. When the Auditorium opened in 1907 the echo was so bad that physics professor F. R. Watson spent years studying it. The hall got better. The echo never quite left.', 7500);
      react('bob', 1.8); once(g, 'foellinger-echo', 5, 'Woke the echo in Foellinger');
    };
    // ---- the balcony rail: start the wave
    SP('foellinger-balcony').label = 'Start the wave from the balcony';
    SP('foellinger-balcony').onInteract = (g) => {
      if (anim && anim.mode === 'wave') return;
      react('wave', 7.4); applause(g, 30, 6000);
      toast(g, 'The wave', 'You throw your arms up. Row by row the whole horseshoe follows, twice round under the dome. The professor waits it out.', 5600);
      once(g, 'foellinger-wave', 5, 'Started the wave in Foellinger');
    };
    // ---- a seat in the middle of the hall: the 9 am lecture nap
    let nap = 0;
    seatSpot.onInteract = (g) => { if (nap > 0) return; nap = 4.2; toast(g, 'Take a seat', 'The seat is older than the state highway system and twice as comfortable. Your eyes close for one second . . .', 3600);
      later(4300, () => { toast(g, 'Good morning', movie ? 'You wake up as the squirrel gets away. You will never know how it started.' : 'You wake up 50 minutes later. The slide number went from 4 to 31. Everyone is packing up.', 5000); once(g, 'foellinger-nap', 3, 'Napped through a Foellinger lecture'); }); };
    SP('foellinger-lobby').onInteract = (g) => toast(g, 'The Auditorium', 'Designed by Clarence H. Blackall, class of 1877, and opened in 1907. Rebuilt inside and renamed in 1985 for Helene Foellinger, whose gift paid for it. The tablet over the door is older than both names.', 7500);
    SP('foellinger-upper-lobby').onInteract = (g) => toast(g, 'Upper lobby', 'Balcony straight ahead: 645 seats and the best look at the dome. Room 0207, on the left, is the projection booth. Its door is open today.', 6000);

    // ---- the projection booth (0207): movie night
    {
      const px = 3.85, pz = 9.45, y = Y2;
      ik.box('metal', px - 0.28, y, pz - 0.28, px + 0.28, y + 1.22, pz + 0.28, { color: '#2e3136', collide: [y, y + 1.3] });
      ik.box('metal', px - 0.24, y + 1.22, pz - 0.5, px + 0.24, y + 1.82, pz + 0.5, { color: '#4a4f57' });
      ik.geo('metal', new THREE.CylinderGeometry(0.1, 0.12, 0.34, 14), px, y + 1.56, pz + 0.66, { rx: PI / 2, color: '#1c1d20' });
      ik.geo('glow', new THREE.CircleGeometry(0.085, 14), px, y + 1.56, pz + 0.835, { color: hc('#dfe9ff', 2.6) });
      ik.box('glow', px - 0.245, y + 1.4, pz - 0.2, px - 0.24, y + 1.5, pz + 0.1, { color: hc('#ff5f05', 1.6) });
      ik.table(2.25, 9.75, 1.2, 0.6, { y, top: 'wood', topColor: '#3a2c20', leg: 'metal' });
      ik.box('plastic', 1.8, y + 0.74, 9.55, 2.7, y + 0.8, 9.95, { color: '#1b1c1f' });
      for (let k = 0; k < 6; k++) ik.box('glow', 1.86 + k * 0.14, y + 0.8, 9.62, 1.94 + k * 0.14, y + 0.815, 9.7, { color: hc(['#ff5f05', '#7fd0ff', '#ffe58a'][k % 3], 1.5) });
      ik.stool(2.25, 9.1, { y, h: 0.6 });
      for (let k = 0; k < 5; k++) ik.cyl('metal', 5.6, y + k * 0.06, 7.6 + (k % 2) * 0.05, 0.3, 0.3, 0.05, { seg: 16, color: k % 2 ? '#8a8f94' : '#6d7278' });
      ik.solidBox(5.25, 7.25, 5.95, 7.95, y, y + 0.4);
      ik.lightPanel(3.7, 9.8, 8.6, 1.2, 0.6, { k: 2.4 });
      ik.text('PROJECTION BOOTH', 3.2, y + 2.6, 6.86, { w: 1.3, h: 0.17, ry: PI, bg: '#1f2f4f', fg: '#f2ead6', px: 64 });
      ik.text('', 1.53, y + 1.65, 8.5, { w: 1.0, h: 1.35, ry: PI / 2, bg: '#efe6cf', lines: [''], px: 384, draw: (g, w, h) => {
        g.fillStyle = '#12100e'; g.fillRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92); g.textAlign = 'center';
        g.fillStyle = '#efe6cf'; g.font = `800 ${h * 0.07}px Georgia, serif`; g.fillText('ILLINI MOVIE NIGHT', w / 2, h * 0.14);
        g.fillStyle = '#ff5f05'; g.font = `800 ${h * 0.085}px Georgia, serif`; g.fillText('THE SQUIRREL', w / 2, h * 0.3); g.fillText('WHO STOLE', w / 2, h * 0.39); g.fillText('HOMECOMING', w / 2, h * 0.48);
        g.fillStyle = '#efe6cf'; g.beginPath(); g.ellipse(w * 0.46, h * 0.68, w * 0.16, h * 0.07, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.64, h * 0.63, w * 0.07, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.28, h * 0.6, w * 0.07, h * 0.12, -0.5, 0, 7); g.fill();
        g.font = `500 ${h * 0.045}px Georgia, serif`; g.fillText('One reel. No refunds. Free.', w / 2, h * 0.88);
      } });
      // the reels (they turn while the film runs) and the beam through the port
      const reelM = new THREE.MeshStandardMaterial({ color: '#8f949a', metalness: 0.7, roughness: 0.4 }), reels = [];
      for (const dz of [-0.36, 0.36]) {
        const r = new THREE.Group(); r.position.set(px, y + 2.12, pz + dz);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 6, 20), reelM); rim.rotation.y = PI / 2; r.add(rim);
        for (let k = 0; k < 3; k++) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.04), reelM); sp2.rotation.x = k * PI / 3; r.add(sp2); }
        const film = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 16), new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.5 })); film.rotation.z = PI / 2; r.add(film);
        FX.add(r); reels.push(r);
      }
      ik.box('metal', px - 0.03, y + 1.82, pz - 0.4, px + 0.03, y + 2.14, pz - 0.32, { color: '#4a4f57' }); ik.box('metal', px - 0.03, y + 1.82, pz + 0.32, px + 0.03, y + 2.14, pz + 0.4, { color: '#4a4f57' });
      const ap = [px, y + 1.56, 10.3], cs = [[-4.7, 1.0, 43.5], [4.7, 1.0, 43.5], [4.7, 6.5, 43.5], [-4.7, 6.5, 43.5]], v = [];
      for (let k = 0; k < 4; k++) v.push(...ap, ...cs[k], ...cs[(k + 1) % 4]);
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 4; FX.add(beam);
      ik.spot('foellinger-booth', px - 0.2, 8.55, 'Run the projector', (g, s) => {
        movie = !movie; beam.visible = movie; filmT = 0; filmAcc = 1;
        snd(g, a => { a.thud(); a.blip(movie ? 520 : 300, 0.2, 'triangle', 0.12); });
        if (movie) { lec = -1; stage.label = 'Step up to the lectern'; const ss = I && I.inside && I.inside.it.spotsW.find(q => q.id === 'foellinger-stage'); if (ss) ss.label = stage.label; scr.visible = true; s.label = 'Stop the film (house lights up)'; react('bob', 2.4); applause(g, 30, 2200);
          toast(g, 'Movie night', 'The house lights sink, the reels catch, and a beam of dust and light crosses the whole hall. Go and watch from the balcony.', 6000); once(g, 'foellinger-movie', 10, 'Ran the Foellinger projector'); }
        else { scr.visible = false; s.label = 'Run the projector'; toast(g, 'Projection booth', 'House lights up. Somewhere below, seven hundred people remember they have homework.', 4200); }
      }, { y, r: 1.3 });
      ik.onUpdate((dt) => { if (movie) for (const r of reels) r.rotation.x += dt * 4.2; });
    }

    // ---- per frame: the crowd, the film, the house lights
    let houseK = 1;
    ik.onUpdate((dt, t, g) => {
      if (anim) { anim.t += dt; if (anim.t >= anim.dur) anim = null; pose(); }
      if (movie) { filmT += dt; filmAcc += dt; if (filmAcc > 0.11) { filmAcc = 0; drawFilm(filmT); } }
      if (nap > 0) nap -= dt;
      const napK = nap > 0 ? 0.12 + 0.88 * Math.min(1, Math.abs(nap - 2.1) / 2.1) ** 2 : 1;
      houseK += ((movie ? 0.5 : 1) - houseK) * Math.min(1, dt * 1.6);
      ik.exposure = houseK * napK; if (g && g.renderer) g.renderer.toneMappingExposure = ik.exposure;
      scr.material.color.setScalar(Math.min(2.2, 0.95 / houseK));
    });
    if (I && I.on) I.on('exit', () => { for (const t of timers) clearTimeout(t); timers.clear(); });
  }

  // ------------------------------------------------------------------ exits, door locals, atlas, then into the kit's local frame
  // the game lights the first 8 point lights (3 on low quality): the hall, the lobby and the stage first
  { const pri = [26, 9, 18, 14, 4, 5, 3.2]; ik.lights.sort((a, b) => pri.indexOf(a.k) - pri.indexOf(b.k)); }
  for (const [k, x, z, y] of EXITS) ik.exit(x, z, { r: 1.5, door: k, y });
  const local = LOCAL.map(l => l && [l[0] + TX, l[1] + TZ, l[2]]);
  meta.doors.forEach((d, k) => { if (local[k]) d.local = local[k]; });
  if (I && I.doors) for (const d of I.doors) if (d.key === meta.id && local[d.door]) d.local = local[d.door];
  {
    for (const B of ik.buckets.values()) { const p = B.p; for (let i = 0; i < p.length; i += 3) { p[i] += TX; p[i + 2] += TZ; } }
    for (const m of ik.textMeshes) { m.position.x += TX; m.position.z += TZ; }
    ik.bounds.translate(new THREE.Vector3(TX, 0, TZ));
    const P2 = ([x, z]) => [x + TX, z + TZ];
    for (const s2 of ik.solids) s2.ring = s2.ring.map(P2);
    for (const f of ik.floors) f.ring = f.ring.map(P2);
    for (const c of ik.ceilings) c.ring = c.ring.map(P2);
    for (const r of ik.ramps) { r.x0 += TX; r.x1 += TX; r.z0 += TZ; r.z1 += TZ; }
    for (const L of ik.lights) { L.x += TX; L.z += TZ; }
    for (const s2 of ik.spots) { s2.x += TX; s2.z += TZ; }
    for (const e of ik.exits) { e.x += TX; e.z += TZ; }
    for (const n of ik.npcs) { n.x += TX; n.z += TZ; if (n.path) n.path = n.path.map(P2); }
  }
}
