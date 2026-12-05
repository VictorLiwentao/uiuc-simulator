// Grainger Engineering Library Information Center: the hero interior (the exterior is src/landmarks/grainger.js).
//
// What it models (laid out from the library's own floor maps, ENX_01_plan and ENX_02_plan / ENX_03_plan, and photos):
//  - First floor of the crescent, entered from the quad through the south porch: a glass vestibule and security gates,
//    the Circulation desk (curving along the west side, with a lowered wheelchair section and the cash printer) and the
//    Reference desk at its east end, the Reserves shelving behind them, the Printers island straight ahead with the
//    scanners behind it, rows of public computers to the east, group-study tables with rolling whiteboards, and the
//    cafe along the north wall (named Espresso Royale on the 2025 map), with the two elevators and the restrooms;
//    two curved rows of round cream columns under a dropped acoustic ceiling; Staff Area door at the east end.
//  - The north-west stair (lime-green ornamental railings, from the "Bright Stairs" photo) up to the second floor.
//  - Second floor: the Grand Gallery, the double-height quiet reading room under the crescent roof: pale oak floor,
//    long cherry tables with brass-and-cream table lamps and cherry chairs upholstered teal or burgundy, tall paired
//    windows with white glazing bars and pilasters between them, the small windows with the "ENGINEERING at Illinois"
//    alumni banners above, ring chandeliers of spotlights hung on cables, a coffered beamed ceiling, the colonnade and
//    third-floor walkway along the north side, and the semicircular balconies with oval-loop railings over the
//    doorways at each end. Through the west doorway, a slice of the West Gallery: cherry-panelled carrels on the red
//    diamond carpet and a pair of stack ranges.
//
// Photo sources (Wikimedia Commons, "Category:Grainger Engineering Library", University of Illinois Library Flickr set,
// CC BY 2.0, 2013): "Big Windows (8712859076)", "2nd Floor View (8712859600)", "Grainger Engineering Library
// (8712860750)" (chandeliers, ceiling), "(8712859878)", "(8712860140)", "(8711732125)", "Study Space (8712860466)",
// "Lamps on Tables (8711735091)", "Lamp on Table (8712861916)", "Study Spaces (8712856596)", "(8711730853)",
// "GraingerEngineering 14 (8712858378)", "GraingerEngineering 35 (8712852314)", "Study Cubicle (8711730021)",
// "Comfy Chair (8712862070)", "Rock and Read (8712857552)", "Bright Stairs (8711733563)".
// Layout and names: library.illinois.edu/enx floor maps (lower level, first, second, third floor; 2025) and the
// "first floor" page (circulation + reference desks, reserves, computers, cash printer at the circulation desk,
// lowered desk section); second floor = quiet study, no food; weekday 24-hour opening (library hours page).
// The first-floor finishes (carpet, terrazzo lobby) are inferred in the style of the photographed upper floors.
//
// Mission hooks: spots 'grainger-desk' (Circulation desk, flavour toast), 'grainger-stacks' (West Gallery stacks,
// second floor) and the hidden 'grainger-tunnel' (a steel service door in an alcove off the first-floor north wall,
// between the cafe and the restrooms: shown once the flag 'spot:grainger-tunnel' is set; the door stands ajar with
// warm light and steam behind it when ctx.flags['grainger-tunnel-open'] is set).
import * as THREE from 'three';

export const meta = { id: 'grainger', name: 'Grainger Engineering Library', osm: 'w137624140', doors: [{ at: [29.15, -556.6] }] };

// ---------------------------------------------------------------------------------------------- geometry of the crescent
// The building is a crescent concentric with the quad lawn: in this local frame the circle's centre is 69 m behind
// the door (0, -69); the quad (south) wall is radius 69 (its inner face passes through the door), the Springfield
// (north) wall radius 91.6. Angle a = 0 on the entrance axis, positive toward +x (west, on your left walking in).
const CZ = -69, RS = 69, RN = 91.6;
const P = (r, a) => [r * Math.sin(a), r * Math.cos(a) + CZ];
const aX = (x, r) => Math.asin(Math.max(-1, Math.min(1, x / r)));
const aU = (u) => -u / RS;                     // the exterior's facade coordinate (metres along the south wall, + east)
const rOf = (x, z) => Math.hypot(x, z - CZ);
// a frame on the arc at (r, a): u along the arc (toward +a), n radially outward (+r), ry for boxes and text
const at = (r, a) => { const [x, z] = P(r, a); return { cx: x, cz: z, ux: Math.cos(a), uz: -Math.sin(a), nx: Math.sin(a), nz: Math.cos(a), ry: a }; };
// a frame on a straight line from A to B (u along it, n to its left)
const along = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; return { cx: A[0], cz: A[1], ux, uz, nx: -uz, nz: ux, ry: Math.atan2(-uz, ux), L }; };
const pt = (F, l, d = 0) => [F.cx + F.ux * l + F.nx * d, F.cz + F.uz * l + F.nz * d];

// levels
const F2 = 4.0, CEIL1 = 3.4, CEIL2 = 12.2, F3 = 7.6;
const XW = 23.5;                               // the crescent's ends (the pavilion walls), |x|
const ZB = 3.0;                                // the end balconies and the doorways under them, z

// palette (from the photos)
const CC = {
  cream: '#ffe3b6', cream2: '#f6d7a8', trim: '#fff6e6', wall1: '#f3e9d8', cherry: '#cf7446', cherry2: '#de8a50', cherryDk: '#9c4f2c',
  teal: '#4f9d94', burg: '#ad4152', oak: '#e7c48f', carpet: '#51605f', red: '#7d2b36', lime: '#c9d93b', steel: '#9aa0a6',
  stairWall: '#e6e4ea', blue: '#7f9fcf', bronze: '#4b3a2a', navy: '#13294b', orange: '#ff5f05',
};

const C = CC;

export function build(ik, ctx) {
  const flags = (ctx && ctx.flags) || {};
  ik.ambient = { sky: '#ffe6c2', ground: '#8f7a5e', k: 0.68, env: 0.48 };
  ik.keyK = 0.55;
  ik.exposure = 1.0;
  const noSh = (preset) => ({ preset, noShadow: true });
  const LIME = { preset: 'paint', color: C.lime };

  // ------------------------------------------------------------------------------------------ small builders
  const fbox = (F, l0, l1, y0, y1, d0, d1, m, color, o = {}) => {
    const l = (l0 + l1) / 2, d = (d0 + d1) / 2, [x, z] = pt(F, l, d);
    ik.box(m, x - (l1 - l0) / 2, y0, z - (d1 - d0) / 2, x + (l1 - l0) / 2, y1, z + (d1 - d0) / 2, { color, ry: F.ry, skip: o.skip });
    if (o.collide) { const r = [pt(F, l0, d0), pt(F, l1, d0), pt(F, l1, d1), pt(F, l0, d1)]; ik.solid(r, ...(o.collide === true ? [y0, y1] : o.collide)); }
  };
  const solidLine = (A, B, t, y0, y1) => { const F = along(A, B); ik.solid([pt(F, 0, -t / 2), pt(F, F.L, -t / 2), pt(F, F.L, t / 2), pt(F, 0, t / 2)], y0, y1); };
  // a quad facing `want` whatever order its corners come in
  const face = (m, a, b, c, d, want, color) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) ik.quad(m, a, d, c, b, color); else ik.quad(m, a, b, c, d, color);
  };
  const steps = (a0, a1, r, len = 2.5) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r / len)); return Array.from({ length: n + 1 }, (_, k) => a0 + (a1 - a0) * k / n); };

  // A wall strip along a path pos(s) (s from s0 to s1), y0..y1, thickness t, with holes { s0, s1, y0, y1, door, glass,
  // nv, nh }: doors are open and walkable, glass holes get window glazing with white bars on the room side (side: +1
  // the room is on the frame's n side), plain holes stay open to look through but are solid.
  function strip(m, pos, s0, s1, y0, y1, holes = [], o = {}) {
    const t = o.t ?? 0.3, side = o.side ?? 1, maxStep = o.step ?? 3;
    if (s0 > s1) [s0, s1] = [s1, s0];
    const hs = holes.map(h => ({ ...h, s0: Math.min(h.s0, h.s1), s1: Math.max(h.s0, h.s1) })).filter(h => h.s1 > s0 && h.s0 < s1);
    let br = [s0, s1]; for (const h of hs) br.push(Math.max(s0, h.s0), Math.min(s1, h.s1));
    br = [...new Set(br.map(v => Math.round(v * 1e6) / 1e6))].sort((p, q) => p - q);
    for (let i = 0; i < br.length - 1; i++) {
      const b0 = br[i], b1 = br[i + 1]; if (b1 - b0 < 1e-6) continue;
      const mid = (b0 + b1) / 2, here = hs.filter(h => mid > h.s0 && mid < h.s1).sort((p, q) => p.y0 - q.y0);
      const n = here.length ? 1 : Math.max(1, Math.ceil(o.metric ? o.metric(b0, b1) / maxStep : 1));
      for (let k = 0; k < n; k++) {
        const c0 = b0 + (b1 - b0) * k / n, c1 = b0 + (b1 - b0) * (k + 1) / n, A = pos(c0), B = pos(c1), F = along(A, B);
        let y = y0;
        for (const h of here) { if (h.y0 > y) fbox(F, -0.012, F.L + 0.012, y, h.y0, -t / 2, t / 2, m, o.color); y = Math.max(y, h.y1); }
        if (y < y1) fbox(F, -0.012, F.L + 0.012, y, y1, -t / 2, t / 2, m, o.color);
        // collision: everything but the doors
        let cy = y0;
        for (const h of here.filter(h => h.door)) { if (h.y0 > cy) solidLine(A, B, Math.max(t, 0.3), cy, h.y0); cy = Math.max(cy, h.y1); }
        if (cy < y1) solidLine(A, B, Math.max(t, 0.3), cy, y1);
      }
    }
    for (const h of hs) if (h.glass) glazing(pos(h.s0), pos(h.s1), h, t, side);
  }
  const arcWall = (m, R, a0, a1, y0, y1, holes, o = {}) => strip(m, (a) => P(R, a), a0, a1, y0, y1, holes, { ...o, metric: (p, q) => Math.abs(q - p) * R });
  const lineWall = (m, A, B, y0, y1, holes, o = {}) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); strip(m, (s) => [A[0] + (B[0] - A[0]) * s / L, A[1] + (B[1] - A[1]) * s / L], 0, L, y0, y1, holes, { ...o, metric: (p, q) => q - p }); };
  // window glass (daylight) with white glazing bars, a frame and a sill on the room side
  function glazing(A, B, h, t, side) {
    const F = along(A, B), L = F.L, y0 = h.y0, y1 = h.y1, d = side * (t / 2 + 0.02), dd = side * 0.05;
    fbox(F, 0, L, y0, y1, -0.01, 0.01, 'window');
    const nv = h.nv ?? 3, nh = h.nh ?? 4, w = 0.05;
    for (let i = 1; i <= nv; i++) { const l = L * i / (nv + 1); fbox(F, l - w / 2, l + w / 2, y0, y1, Math.min(0, d * 0.2), Math.max(0, d * 0.2), 'paint', C.trim); }
    for (let j = 1; j <= nh; j++) { const y = y0 + (y1 - y0) * j / (nh + 1); fbox(F, 0, L, y - w / 2, y + w / 2, Math.min(0, d * 0.2), Math.max(0, d * 0.2), 'paint', C.trim); }
    // frame round the opening on the room face, a sill
    fbox(F, -0.09, 0, y0, y1, Math.min(d, d + dd), Math.max(d, d + dd), 'paint', C.trim); fbox(F, L, L + 0.09, y0, y1, Math.min(d, d + dd), Math.max(d, d + dd), 'paint', C.trim);
    fbox(F, -0.09, L + 0.09, y1, y1 + 0.09, Math.min(d, d + dd), Math.max(d, d + dd), 'paint', C.trim);
    fbox(F, -0.12, L + 0.12, y0 - 0.06, y0, Math.min(0, side * (t / 2 + 0.16)), Math.max(0, side * (t / 2 + 0.16)), 'paint', C.trim);
  }
  // a closed door drawn on a wall face (F: frame on the wall's face, room side = +n), l0..l1 along, y floor
  function doorPanel(F, l0, l1, y, h = 2.2, o = {}) {
    const fc = o.frame || C.cherryDk, dc = o.color || C.cherry2, m = o.mat || 'wood';
    fbox(F, l0 - 0.08, l1 + 0.08, y, y + h + 0.08, 0, 0.05, 'wood', fc);
    if (o.double) { const mid = (l0 + l1) / 2; fbox(F, l0, mid - 0.01, y, y + h, 0.04, 0.08, m, dc); fbox(F, mid + 0.01, l1, y, y + h, 0.04, 0.08, m, dc); }
    else fbox(F, l0, l1, y, y + h, 0.04, 0.08, m, dc);
    if (o.lite) fbox(F, (l0 + l1) / 2 - 0.12, (l0 + l1) / 2 + 0.12, y + 1.3, y + 1.9, 0.075, 0.085, 'glass');
    const hx = o.double ? (l0 + l1) / 2 : l1 - 0.12;
    fbox(F, hx - 0.15, hx + 0.15, y + 1.0, y + 1.04, 0.08, 0.12, 'chrome', '#c9c9c9');
  }
  // a hanging sign (ry: the way it faces) on two rods from the ceiling
  function hangSign(str, x, y, z, w, h, ry, ceil, o = {}) {
    ik.text(str, x, y, z, { w, h, ry, bg: o.bg || C.navy, fg: o.fg || '#ffffff', size: o.size, weight: o.weight, lines: o.lines });
    const ux = Math.cos(ry), uz = -Math.sin(ry);
    for (const s of [-1, 1]) { const px = x + ux * s * w * 0.4, pz = z + uz * s * w * 0.4; ik.tube('steel', [px, y + h / 2, pz], [px, ceil, pz], 0.008, 4); }
  }

  // canvas text shrunk to fit a width
  const fit = (g, str, maxW, size, font = 'system-ui, sans-serif', weight = 700) => { let s = size; g.font = `${weight} ${s}px ${font}`; while (g.measureText(str).width > maxW && s > 6) { s *= 0.93; g.font = `${weight} ${s}px ${font}`; } return s; };
  // a bookcase (like the kit's shelf, but the books leave out their hidden bottom and back faces): shoppers on +z at ry
  const BOOKS = ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57', '#a8763f', '#e7dcc4', '#2d6f8f', '#b04a2a', '#e0b84a'];
  function bookcase(x, z, w, ry, o = {}) {
    const y = o.y || 0, h = o.h ?? 2.0, d = o.d ?? 0.45, n = o.levels ?? 5, fr = o.frame || C.cherryDk, m = o.frameMat || 'wood';
    const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
    fbox(F, -w / 2, w / 2, y, y + h, -d / 2, -d / 2 + 0.03, m, fr);
    for (const sd of [-1, 1]) fbox(F, sd * w / 2 - 0.02, sd * w / 2 + 0.02, y, y + h, -d / 2, d / 2, m, fr);
    fbox(F, -w / 2, w / 2, y + h - 0.03, y + h, -d / 2, d / 2, m, fr);
    let sd = Math.abs(Math.round(x * 131 + z * 71)) + 1; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const sy = y + 0.1 + (h - 0.16) * i / n, top = (h - 0.16) / n - 0.05;
      fbox(F, -w / 2, w / 2, sy - 0.025, sy, -d / 2, d / 2, m, fr);
      let u = -w / 2 + 0.03;
      while (u < w / 2 - 0.06) {
        const pw = 0.03 + rnd() * 0.045, ph = Math.min(top, 0.18 + rnd() * 0.12); if (u + pw > w / 2 - 0.025) break;
        if (rnd() < 0.04) { u += 0.08; continue; }                                       // a gap where a book is out
        const [bx, bz] = pt(F, u + pw / 2, 0.02), dd = d * (0.62 + rnd() * 0.12);
        ik.boxC('plastic', bx, sy, bz, pw - 0.006, ph, dd, { ry, color: BOOKS[Math.floor(rnd() * BOOKS.length)], skip: 'bs' });
        u += pw + 0.002;
      }
    }
    if (o.collide !== false) ik.solid([pt(F, -w / 2, -d / 2), pt(F, w / 2, -d / 2), pt(F, w / 2, d / 2), pt(F, -w / 2, d / 2)], y, y + h);
  }

  // ------------------------------------------------------------------------------------------ custom ornamental rail mesh
  // The white oval-loop balustrade of the balconies and walkway and the lime-green one of the stair (one texture with
  // alpha, one mesh). rails: [{ pts: [[x, y, z], ...] (along the bottom), h, color }]
  const orn = { p: [], u: [], c: [], i: [] };
  function ornRail(pts, h, color) {
    const col = new THREE.Color(color); let s = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), base = orn.p.length / 3;
      const u0 = s / 0.42, u1 = (s + L) / 0.42; s += L;
      orn.p.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] + h, b[2], a[0], a[1] + h, a[2]);
      orn.u.push(u0, 0, u1, 0, u1, 1, u0, 1);
      for (let q = 0; q < 4; q++) orn.c.push(col.r, col.g, col.b);
      orn.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  function finishOrn() {
    if (!orn.p.length) return;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 6;
    g.fillRect(0, 0, 64, 9); g.fillRect(0, 247, 64, 9);                               // top and bottom bars
    const stad = (x0, y0, x1, y1) => { const r = (x1 - x0) / 2; g.beginPath(); g.arc(x0 + r, y0 + r, r, Math.PI, 0); g.lineTo(x1, y1 - r); g.arc(x0 + r, y1 - r, r, 0, Math.PI); g.closePath(); g.stroke(); };
    stad(12, 34, 52, 222);
    for (const cx of [0, 64]) for (const cy of [22, 234]) { g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.stroke(); }
    g.fillRect(29, 9, 6, 25); g.fillRect(29, 222, 6, 25);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(orn.p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(orn.u, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(orn.c, 3));
    geo.setIndex(orn.i); geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.55 }));
    me.name = 'interior:ornament'; me.castShadow = ik.quality.key !== 'low';
    ik.root.add(me);
  }

  // ------------------------------------------------------------------------------------------ furniture
  // reading-room chair: cherry frame, upholstered seat and back panel (teal or burgundy), sitter faces ry
  function readChair(x, z, ry, y, up) {
    const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
    fbox(F, -0.23, 0.23, y + 0.4, y + 0.45, -0.21, 0.21, 'wood', C.cherry);
    fbox(F, -0.21, 0.21, y + 0.45, y + 0.5, -0.19, 0.2, 'fabric', up);
    fbox(F, -0.2, 0.2, y + 0.55, y + 0.88, -0.23, -0.19, 'fabric', up);
    for (const s of [-1, 1]) {
      fbox(F, s * 0.21 - 0.02, s * 0.21 + 0.02, y, y + 0.92, -0.23, -0.19, 'wood', C.cherry);      // back legs and posts
      fbox(F, s * 0.21 - 0.02, s * 0.21 + 0.02, y, y + 0.4, 0.16, 0.2, 'wood', C.cherry);         // front legs
    }
    fbox(F, -0.23, 0.23, y + 0.88, y + 0.93, -0.24, -0.18, 'wood', C.cherry);
  }
  // table lamp: chrome stem on a round base, a cream drum shade (lit)
  function tableLamp(x, z, y) {
    ik.cyl('chrome', x, y, z, 0.08, 0.09, 0.025, { seg: 12, color: '#d9d4c4' });
    ik.cyl('chrome', x, y + 0.025, z, 0.012, 0.012, 0.36, { seg: 6, color: '#d9d4c4' });
    ik.cyl('glow', x, y + 0.3, z, 0.11, 0.18, 0.2, { seg: 14, open: true, color: new THREE.Color('#f6e2b8').multiplyScalar(1.25) });
    ik.cyl('glow', x, y + 0.497, z, 0.0, 0.11, 0.003, { seg: 14, color: new THREE.Color('#fff1d0').multiplyScalar(1.6) });
  }
  // long cherry reading table, 6 chairs and two lamps, along the arc at (r, a)
  function readingTable(r, a, y, seed) {
    const F = at(r, a), L = 3.0, D = 1.15;
    fbox(F, -L / 2, L / 2, y + 0.7, y + 0.75, -D / 2, D / 2, 'wood', C.cherry2);
    fbox(F, -L / 2 + 0.05, L / 2 - 0.05, y + 0.6, y + 0.7, -D / 2 + 0.05, D / 2 - 0.05, 'wood', C.cherry);   // apron
    for (const s of [-1, 1]) for (const t of [-1, 1]) fbox(F, s * (L / 2 - 0.12) - 0.04, s * (L / 2 - 0.12) + 0.04, y, y + 0.6, t * (D / 2 - 0.12) - 0.04, t * (D / 2 - 0.12) + 0.04, 'wood', C.cherry);
    fbox(F, -L / 2 + 0.12, L / 2 - 0.12, y + 0.12, y + 0.17, -0.03, 0.03, 'wood', C.cherry);       // stretcher
    ik.solid([pt(F, -L / 2, -D / 2), pt(F, L / 2, -D / 2), pt(F, L / 2, D / 2), pt(F, -L / 2, D / 2)], y, y + 0.75);
    let k = seed;
    for (const side of [-1, 1]) for (const l of [-0.95, 0, 0.95]) {
      if (((k = (k * 16807) % 2147483647) % 7) === 0) continue;                        // the odd empty place
      const [cx, cz] = pt(F, l + (k % 3 - 1) * 0.05, side * (D / 2 + 0.28));
      readChair(cx, cz, side < 0 ? a : a + Math.PI, y, (k % 2) ? C.teal : C.burg);
    }
    for (const l of [-0.75, 0.75]) { const [lx, lz] = pt(F, l, 0); tableLamp(lx, lz, y + 0.75); }
    return F;
  }
  // a public computer: white-topped sit/stand desk, monitor, keyboard, office chair; the user faces ry
  const screenCols = ['#9fc4ff', '#cfe0ff', '#ffffff', '#a9e0c0'];
  function computer(x, z, ry, y = 0, i = 0, real = false) {
    const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
    fbox(F, -0.6, 0.6, y + 0.71, y + 0.745, -0.35, 0.35, 'plastic', '#e4e1da');
    for (const s of [-1, 1]) fbox(F, s * 0.55 - 0.03, s * 0.55 + 0.03, y, y + 0.71, -0.3, 0.3, 'metal', '#3a3c40');
    fbox(F, -0.55, 0.55, y + 0.3, y + 0.71, 0.3, 0.33, 'metal', '#3a3c40');                     // modesty panel
    fbox(F, -0.1, 0.1, y + 0.745, y + 0.76, 0.08, 0.24, 'plastic', '#1b1c1f');
    fbox(F, -0.02, 0.02, y + 0.76, y + 0.95, 0.18, 0.21, 'plastic', '#1b1c1f');
    fbox(F, -0.29, 0.29, y + 0.88, y + 1.24, 0.13, 0.17, 'plastic', '#141518');
    if (real) { const [sx, sz] = pt(F, 0, 0.125); ik.screen(['code', 'terminal', 'web'][i % 3], sx, y + 1.06, sz, 0.54, 0.32, { ry: ry + Math.PI, seed: i }); }
    else {
      const c = new THREE.Color(screenCols[i % screenCols.length]).multiplyScalar(0.95);
      fbox(F, -0.27, 0.27, y + 0.9, y + 1.22, 0.124, 0.128, 'glow', c);
      fbox(F, -0.25, 0.25, y + 1.17, y + 1.2, 0.12, 0.123, 'glow', new THREE.Color(C.navy).multiplyScalar(1.4));
    }
    fbox(F, -0.22, 0.22, y + 0.745, y + 0.765, -0.12, 0.02, 'plastic', '#26272b');
    const [cx, cz] = pt(F, 0, -0.58); ik.officeChair(cx, cz, ry, { y });
    ik.solid([pt(F, -0.6, -0.35), pt(F, 0.6, -0.35), pt(F, 0.6, 0.35), pt(F, -0.6, 0.35)], y, y + 0.75);
  }
  // a cherry-panelled study carrel with a white top and a hutch (photos), the sitter faces ry
  function carrel(x, z, ry, y, up) {
    const C = { ...CC, cherry: '#e08a50', cherry2: '#ec9d5e', cherryDk: '#b8683a' };
    const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
    fbox(F, -0.5, 0.5, y + 0.72, y + 0.75, -0.32, 0.32, 'plastic', '#efede6');
    for (const s of [-1, 1]) { fbox(F, s * 0.52 - 0.025, s * 0.52 + 0.025, y, y + 1.3, -0.36, 0.36, 'wood', C.cherry2); fbox(F, s * 0.52 - 0.03, s * 0.52 + 0.03, y + 0.2, y + 1.1, -0.37, 0.37, 'wood', C.cherry); }
    fbox(F, -0.55, 0.55, y, y + 1.3, 0.32, 0.37, 'wood', C.cherry2);
    fbox(F, -0.5, 0.5, y + 1.06, y + 1.09, 0.08, 0.32, 'wood', C.cherry);                       // hutch shelf
    fbox(F, -0.56, 0.56, y + 1.3, y + 1.34, -0.37, 0.38, 'wood', C.cherryDk);
    fbox(F, 0.2, 0.32, y + 0.8, y + 0.9, 0.3, 0.32, 'plastic', '#f2efe6');                      // power outlet plate
    const [cx, cz] = pt(F, 0, -0.55); readChair(cx, cz, ry, y, up);
    ik.solid([pt(F, -0.57, -0.38), pt(F, 0.57, -0.38), pt(F, 0.57, 0.38), pt(F, -0.57, 0.38)], y, y + 1.35);
  }
  // a round cream column with base and capital (y0..y1)
  function column(x, z, y0, y1, r = 0.3) {
    ik.cyl('plaster', x, y0, z, r + 0.08, r + 0.08, 0.22, { seg: 18, color: C.cream2 });
    ik.cyl('plaster', x, y0 + 0.22, z, r, r, y1 - y0 - 0.62, { seg: 18, color: C.cream });
    ik.cyl('plaster', x, y1 - 0.4, z, r, r + 0.12, 0.2, { seg: 18, color: C.cream2 });
    ik.boxC('plaster', x, y1 - 0.2, z, 2 * r + 0.34, 0.2, 2 * r + 0.34, { color: C.trim });
    ik.solidCircle(x, z, r + 0.05, y0, y1);
  }
  function leatherChair(x, z, ry, y = 0) {
    ik.sofa(x, z, 0.95, ry, { y, mat: 'leather', color: '#a4683a', d: 0.9 });
  }
  function floorLamp(x, z, y = 0) {
    ik.cyl('metal', x, y, z, 0.16, 0.16, 0.03, { seg: 12, color: '#3b3226' });
    ik.cyl('metal', x, y, z, 0.015, 0.015, 1.4, { seg: 6, color: '#3b3226' });
    ik.cyl('glow', x, y + 1.3, z, 0.2, 0.22, 0.34, { seg: 14, open: true, color: new THREE.Color('#fff0d2').multiplyScalar(1.35) });
  }

  // ============================================================================================ FIRST FLOOR
  // ---- shell: floor, dropped ceiling, the quad wall (with the porch door, the side light and the paired windows of both
  // floors: one masonry wall up to the eaves), the ends, the north side
  ik.floor('carpet', -XW, -4.7, -1.45, 22.6, 0, { color: C.carpet }); ik.floor('carpet', 1.45, -4.7, XW, 22.6, 0, { color: C.carpet }); ik.floor('carpet', -1.45, 0, 1.45, 22.6, 0, { color: C.carpet });
  ik.floor('terrazzo', -3.7, 0.0, 3.7, 6.6, 0.004, { color: '#d8d0c2', walk: false });
  ik.ceiling('ceiling', -XW, -4.7, 17.4, 22.6, CEIL1, { color: '#f4f1ea' });
  ik.ceiling('ceiling', 17.4, -4.7, XW, 14.0, CEIL1, { color: '#f4f1ea' });
  ik.floor(noSh('oak'), -XW, -4.7, 17.4, 17.3, F2, { thick: 0.3, color: C.oak });
  ik.floor(noSh('oak'), 17.4, -4.7, XW, 14.0, F2, { thick: 0.3, color: C.oak });

  const southHoles = [];
  const win = (u, w, y0, y1, nv, nh) => southHoles.push({ s0: aU(u + w / 2), s1: aU(u - w / 2), y0, y1, glass: true, nv, nh });
  for (const pc of [0, -10, 10, -19.6, 19.6]) {
    for (const s of [-1, 1]) {
      win(pc + s * 1.22, 2.0, 5.0, 10.4, 3, 7);
      if (pc !== 0) win(pc + s * 1.22, 2.0, 0.95, 2.8, 1, 2);
    }
  }
  for (const u of [-5, 5, -14.8, 14.8]) win(u, 1.0, 5.0, 6.4, 1, 2);
  win(4.7, 1.15, 0.6, 3.1, 1, 3);                                                     // side light by the porch door
  southHoles.push({ s0: aU(1.3), s1: aU(-1.3), y0: 0, y1: 3.3, door: true });
  const aS = aX(XW + 0.2, RS - 0.15);
  arcWall('plaster', RS - 0.15, -aS, aS, 0, CEIL2, southHoles, { t: 0.3, side: 1, color: C.cream });
  ik.entrance({ w: 2.6, h: 3.3, frame: 'metal', frameColor: C.bronze, mat: '#2d2a27' });

  // vestibule: glass side screens and a second pair of doors, then the security gates
  for (const s of [-1, 1]) {
    ik.box('glass', s * 1.55 - 0.02, 0, 0.05, s * 1.55 + 0.02, 3.0, 2.6);
    ik.box('metal', s * 1.55 - 0.04, 0, 2.55, s * 1.55 + 0.04, 3.05, 2.65, { color: C.bronze });
    ik.box('metal', s * 1.55 - 0.04, 2.95, 0.05, s * 1.55 + 0.04, 3.05, 2.6, { color: C.bronze });
    ik.solidBox(s * 1.55 - 0.08, 0, s * 1.55 + 0.08, 2.65, 0, 3);
    ik.box('metal', s * 1.25 - 0.04, 0, 2.55, s * 1.25 + 0.04, 2.4, 2.65, { color: C.bronze });
    ik.box('glass', s * 1.25 - 0.02, 0.02, 2.65, s * 1.25 + 0.02, 2.35, 3.2);           // inner doors, held open
  }
  ik.box('metal', -1.6, 2.35, 2.55, 1.6, 2.45, 2.65, { color: C.bronze });
  ik.box('glass', -1.55, 2.45, 2.58, 1.55, 3.0, 2.62);
  ik.box('paint', -1.6, 3.0, 0.0, 1.6, CEIL1, 2.65, { color: '#efebe2' });
  for (const gx of [-1.25, -0.42, 0.42, 1.25]) {
    ik.box('plastic', gx - 0.05, 0, 3.7, gx + 0.05, 1.45, 4.3, { color: '#c9ccd0' });
    ik.box('glow', gx - 0.051, 1.25, 3.85, gx + 0.051, 1.3, 4.15, { color: new THREE.Color('#7fd0ff').multiplyScalar(1.2) });
  }
  // hours sign by the gates
  ik.boxC('metal', 2.4, 0, 3.92, 0.05, 1.2, 0.05, { color: '#2b2d30' });
  ik.boxC('metal', 2.4, 0, 3.92, 0.4, 0.03, 0.3, { color: '#2b2d30' });
  ik.text('', 2.4, 1.45, 3.88, { w: 0.62, h: 0.82, ry: Math.PI, bg: C.navy, lines: [''], draw: (g, W, H) => {
    g.fillStyle = C.orange; g.fillRect(0, H * 0.2, W, H * 0.025);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.075}px system-ui, sans-serif`;
    g.fillText('GRAINGER', W / 2, H * 0.09); g.font = `600 ${H * 0.05}px system-ui, sans-serif`; g.fillText('ENGINEERING LIBRARY', W / 2, H * 0.16);
    g.font = `700 ${H * 0.065}px system-ui, sans-serif`; g.fillText('Weekdays', W / 2, H * 0.34); g.fillStyle = C.orange; g.font = `800 ${H * 0.09}px system-ui, sans-serif`; g.fillText('OPEN 24 HOURS', W / 2, H * 0.45);
    g.fillStyle = '#fff'; g.font = `600 ${H * 0.05}px system-ui, sans-serif`; g.fillText('Hours change for breaks', W / 2, H * 0.6); g.fillText('and finals: see', W / 2, H * 0.67); g.fillText('library.illinois.edu/enx', W / 2, H * 0.74);
    g.font = `500 ${H * 0.045}px system-ui, sans-serif`; g.fillText('2nd + 3rd floors: quiet study', W / 2, H * 0.88);
  } });

  // the ends of the crescent (the pavilion walls); the west one carries the second-floor doorway and balcony opening
  const zs = (z) => z + 4.7;
  const wEndHoles = [{ s0: zs(ZB - 1.2), s1: zs(ZB + 1.2), y0: F2, y1: F2 + 3.0, door: true }, { s0: zs(ZB - 0.9), s1: zs(ZB + 0.9), y0: F3, y1: F3 + 2.3 }];
  lineWall('plaster', [XW + 0.15, -4.7], [XW + 0.15, 14.0], 0, CEIL2, wEndHoles, { color: C.cream });
  lineWall('plaster', [-XW - 0.15, -4.7], [-XW - 0.15, 14.0], 0, CEIL2, [{ s0: zs(ZB - 0.9), s1: zs(ZB + 0.9), y0: F3, y1: F3 + 2.3 }], { color: C.cream });
  // first floor: closed doors at both ends (west study area; library staff area to the east)
  doorPanel(along([XW, 4.8], [XW, 7.2]), 0, 2.4, 0, 2.3, { double: true, lite: true });
  doorPanel(along([-XW, 5.6], [-XW, 3.2]), 0, 1.0, 0, 2.2, { color: '#b9a88e', mat: 'paint' });
  ik.text('STAFF AREA · Library staff only', -XW + 0.06, 2.55, 4.4, { w: 1.6, h: 0.22, ry: Math.PI / 2, bg: '#4a4f57', size: 0.5 });

  // ---- the north side of the first floor: the cafe (open, along the north wall), the elevator core, then a wall with
  // the service alcove, the restrooms and the north-east stair door
  const aN0 = aX(-5.5, RN - 0.2), aN1 = aX(17.5, RN - 0.2);
  const northHoles = [];
  for (const pc of [10, -10, 19.6]) for (const s of [-1, 1]) { const u = pc + s * 1.22; northHoles.push({ s0: (u - 1) / RN, s1: (u + 1) / RN, y0: 0.95, y1: 2.8, glass: true, nv: 1, nh: 2 }); }
  northHoles.push({ s0: -1.2 / RN, s1: 1.2 / RN, y0: 0, y1: 3.0, glass: true, nv: 1, nh: 1 });           // the Springfield doors (kept shut)
  arcWall('plaster', RN - 0.05, aN0, aN1, 0, F2, northHoles, { t: 0.3, side: -1, color: C.wall1 });
  { const F = at(RN - 0.22, 0); fbox(F, -1.25, 1.25, 0, 3.06, -0.06, 0, 'metal', C.bronze, { skip: '' }); fbox(F, -0.03, 0.03, 0, 3.0, -0.1, 0, 'metal', C.bronze); fbox(F, -1.25, 1.25, 2.3, 2.38, -0.1, 0, 'metal', C.bronze); }
  lineWall('plaster', [-5.5, P(85.9, aX(-5.5, 85.9))[1]], [-5.5, 22.6], 0, CEIL1 + 0.6, [], { color: C.wall1, t: 0.25 });
  const aR0 = aX(-XW - 0.2, 86), aR1 = aX(-5.5, 86);
  const aAl0 = aX(-10.1, 86), aAl1 = aX(-8.7, 86);
  arcWall('plaster', 86, aR0, aR1, 0, F2, [{ s0: aAl0, s1: aAl1, y0: 0, y1: 2.6, door: true }], { color: C.wall1, t: 0.25 });
  // service alcove with the steel door (the steam-tunnel hook)
  for (const a of [aAl0, aAl1]) lineWall('plaster', P(86.1, a), P(87.9, a), 0, CEIL1, [], { t: 0.15, color: '#d9d6cf' });
  { const F = at(87.9, aAl1); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI;    // facing the room (-r)
    const L = (aAl1 - aAl0) * 87.9;
    lineWall('plaster', P(88.0, aAl0), P(88.0, aAl1), 0, CEIL1, [], { t: 0.2, color: '#d9d6cf' });
    const open = !!flags['grainger-tunnel-open'];
    fbox(F, 0.2, L - 0.2, 0, 2.15, 0.1, 0.14, 'metal', '#5d6166');                            // frame
    if (open) {
      fbox(F, 0.25, L - 0.25, 0, 2.1, 0.11, 0.115, 'glow', new THREE.Color('#ffae5a').multiplyScalar(1.6));
      const [dx, dz] = pt(F, 0.28, 0.62); ik.box('metal', dx - 0.03, 0.01, dz - 0.45, dx + 0.03, 2.08, dz + 0.45, { color: '#7c8288', ry: F.ry + 1.0 });
      const [gx, gz] = pt(F, L / 2, 0.5); ik.cyl('glow', gx, 0.02, gz, 0.5, 0.7, 0.01, { seg: 12, color: new THREE.Color('#ff9a4a').multiplyScalar(0.6) });
    } else fbox(F, 0.25, L - 0.25, 0.01, 2.1, 0.14, 0.18, 'metal', '#7c8288');
    fbox(F, 0.45, L - 0.45, 0.25, 0.65, 0.18, 0.19, 'matte', '#3c4045');                       // louvre grille
    fbox(F, 0.35, L - 0.35, 1.0, 1.05, 0.19, 0.24, 'steel', '#b9bec4');                         // push bar
    const [sx, sz] = pt(F, L / 2, 0.2);
    ik.text('', sx, 1.75, sz, { w: 0.6, h: 0.24, ry: F.ry, bg: '#b3221b', lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.36}px system-ui, sans-serif`; g.fillText('MECHANICAL', W / 2, H * 0.36); g.font = `600 ${H * 0.2}px system-ui, sans-serif`; g.fillText('AUTHORIZED PERSONNEL ONLY', W / 2, H * 0.76); } });
    const [hx, hz] = pt(F, L / 2, 0.8);
    ik.spot('grainger-tunnel', hx, hz, 'Try the service door', (g) => g.hud.toast('Service door', open ? 'Warm air and the hiss of steam come up the stairs behind it. The tunnels run under the whole campus.' : 'Locked, and warm to the touch. Somewhere below, a pipe knocks.', 4200), { hidden: true, r: 1.3 });
  }
  { // restrooms and the north-east stair door on the first-floor wall
    for (const [x, w, lab] of [[-13.7, 1.0, 'MEN'], [-16.85, 1.0, 'WOMEN'], [-20.6, 1.1, null]]) {
      const a = aX(x, 85.85), F = at(85.85, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI;
      doorPanel(F, -w / 2, w / 2, 0, 2.2, { color: lab ? '#c2b49a' : '#9ea3a8', mat: 'paint', lite: !lab });
      if (lab) { const [tx, tz] = pt(F, w / 2 + 0.3, 0.07); ik.text(lab, tx, 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
    }
  }
  // elevator core (two cars) in front of the cafe
  {
    const e0 = aX(3.4, 84.2), e1 = aX(8.6, 84.2), r0 = 84.2, r1 = 87.6;
    arcWall('plaster', r0, e0, e1, 0, CEIL1, [], { color: '#d6cdbb', t: 0.25 });
    lineWall('plaster', P(r0, e0), P(r1, e0), 0, CEIL1, [], { color: '#d6cdbb', t: 0.25 });
    lineWall('plaster', P(r0, e1), P(r1, e1), 0, CEIL1, [], { color: '#d6cdbb', t: 0.25 });
    arcWall('plaster', r1, e0, e1, 0, CEIL1, [], { color: '#d6cdbb', t: 0.25 });
    for (const x of [4.75, 7.25]) {
      const F = at(r0 - 0.13, aX(x, r0)); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI;
      fbox(F, -0.62, 0.62, 0, 2.32, 0, 0.04, 'steel', '#8d9196');
      fbox(F, -0.55, -0.005, 0, 2.2, 0.04, 0.06, 'chrome', '#c4c8cc'); fbox(F, 0.005, 0.55, 0, 2.2, 0.04, 0.06, 'chrome', '#c4c8cc');
      fbox(F, 0.72, 0.82, 1.0, 1.25, 0.03, 0.05, 'steel', '#9aa0a6');
    }
    const Fm = at(r0 - 0.2, aX(6.0, r0));
    const [mx, mz] = pt(Fm, 0, -0.01);
    ik.text('', mx, 2.82, mz, { w: 4.6, h: 0.46, ry: Fm.ry + Math.PI, bg: '#5a3a22', lines: [''], draw: (g, W, H) => {
      g.fillStyle = '#e9cf8f'; g.textAlign = 'center'; fit(g, 'Grainger Engineering Library', W * 0.92, H * 0.42, 'Georgia, "Times New Roman", serif', 600); g.fillText('Grainger Engineering Library', W / 2, H * 0.42);
      g.font = `500 ${H * 0.22}px Georgia, serif`; g.fillText('INFORMATION CENTER', W / 2, H * 0.8);
    } });
  }
  // ---- the cafe
  {
    const aC = (x) => aX(x, 89.9);
    for (const x0 of [10.2, 12.0, 13.8]) { const F = at(89.6, aC(x0 + 0.9)); ik.counter(F.cx, F.cz, 1.8, F.ry, { body: 'wood', bodyColor: '#4a2f22', top: 'plastic', topColor: '#e8e4dc', register: x0 === 12.0, d: 0.7 }); }
    { const F = at(90.95, aC(12.9)); fbox(F, -2.9, 2.9, 0, 0.95, -0.3, 0.3, 'wood', '#4a2f22', { collide: true }); }
    { const F = at(90.6, aC(12.3)); fbox(F, -0.4, 0.4, 1.05, 1.55, -0.2, 0.2, 'steel', '#b8bcc0'); fbox(F, 0.6, 1.5, 0.0, 1.05, -0.3, 0.3, 'glass'); fbox(F, -1.6, -0.9, 1.05, 1.45, -0.2, 0.2, 'metal', '#2a2b2e'); }
    const Fw = at(91.18, aC(12.0));
    ik.text('Espresso Royale', Fw.cx, 2.75, Fw.cz, { w: 3.0, h: 0.42, ry: Fw.ry + Math.PI, bg: '#2a1a14', fg: '#f2d9a8', font: 'Georgia, "Times New Roman", serif', weight: 600, glow: 1.4 });
    const Fm2 = at(91.18, aC(15.6));
    ik.menuBoard(Fm2.cx, 2.1, Fm2.cz, 1.6, 1.0, 'COFFEE', [['Drip coffee', ''], ['Latte', ''], ['Cappuccino', ''], ['Mocha', ''], ['Chai', ''], ['Cold brew', ''], ['Bagels', ''], ['Muffins', '']], Fm2.ry + Math.PI, { accent: '#e9b872' });
    // popular fiction shelves against the stair core, cafe tables, the leather armchairs
    for (const z of [15.4, 17.3]) bookcase(17.1, z, 1.8, -Math.PI / 2, { h: 1.9, levels: 5, frame: '#6b3d24' });
    for (const [x, r] of [[-3.2, 88.2], [-0.8, 89.4], [1.6, 88.0], [11.2, 87.3], [14.4, 87.4]]) {
      const [cx, cz] = P(r, aX(x, r)); ik.roundTable(cx, cz, 0.42, { top: 'wood', topColor: '#6b3d24' });
      for (let k = 0; k < 3; k++) { const q = k / 3 * Math.PI * 2 + 0.4; ik.chair(cx + Math.sin(q) * 0.72, cz + Math.cos(q) * 0.72, q + Math.PI, { mat: 'wood', color: C.cherry }); }
    }
    for (const [x, r, d] of [[-4.4, 90.3, 0.6], [-2.8, 90.4, -0.6]]) { const a = aX(x, r); leatherChair(...P(r, a), a + Math.PI + d); }
    floorLamp(...P(90.6, aX(-3.6, 90.6)));
    ik.light(5.5, 3.0, 19.5, { color: '#ffdcae', k: 5, dist: 13 });
  }

  // ---- the stair core in the north-west corner (both floors)
  {
    const x0 = 17.5, x1 = 23.45, z0 = 14.0, z1 = 19.6, SW = C.stairWall;
    lineWall('plaster', [x0 - 0.1, z0], [x1, z0], 0, F2 + 3.9, [{ s0: 0.4, s1: 1.8, y0: 0, y1: 2.3, door: true }, { s0: 0.4, s1: 1.8, y0: F2, y1: F2 + 2.3, door: true }], { color: SW, t: 0.25 });
    lineWall('plaster', [x0, z0], [x0, 21.0], 0, F2 + 3.9, [], { color: SW, t: 0.25 });
    lineWall('plaster', [x0, z1 + 0.12], [x1, z1 + 0.12], 0, F2 + 3.9, [], { color: C.blue, t: 0.25 });
    lineWall('plaster', [x1, z0], [x1, z1 + 0.12], 0, F2 + 3.9, [], { color: SW, t: 0.25 });
    ik.ceiling('paint', x0, z0, x1, z1, F2 + 3.9, { color: '#f1f0f4' });
    ik.floor('terrazzo', x0 + 0.1, z0 + 0.1, x1 - 0.1, z1, 0.004, { color: '#cfcac2', walk: false });
    const xa = 19.4, xb = 22.0;
    ik.stairs(xa, 17.9, xb, z1, 0, 2.0, '+x', { mat: 'paint', color: '#d9d3c8', rail: false });
    ik.floor('terrazzo', xb, z0 + 0.1, x1, z1, 2.0, { thick: 0.25, color: '#d6d0c6' });
    ik.stairs(xa, z0 + 0.1, xb, 15.7, 2.0, F2, '-x', { mat: 'paint', color: '#d9d3c8', rail: false });
    ik.floor('terrazzo', x0 + 0.1, 13.85, xa, z1, F2, { thick: 0.3, color: '#d6d0c6' });
    // lime stringers and the oval-loop balustrades on the well side, wooden handrails
    ik.geo(LIME, new THREE.BoxGeometry(Math.hypot(xb - xa, 2.0), 0.3, 0.06), (xa + xb) / 2, 1.0 - 0.1, 17.88, { rz: Math.atan2(2.0, xb - xa) });
    ik.geo(LIME, new THREE.BoxGeometry(Math.hypot(xb - xa, 2.0), 0.3, 0.06), (xa + xb) / 2, 3.0 - 0.1, 15.72, { rz: -Math.atan2(2.0, xb - xa) });
    ornRail([[xa, 0.05, 17.9], [xb, 2.05, 17.9]], 0.95, C.lime);
    ornRail([[xb, 2.05, 15.7], [xa, 4.05, 15.7]], 0.95, C.lime);
    ornRail([[xb, 2.0, 15.7], [xb, 2.0, 17.9]], 0.95, C.lime);
    ornRail([[xa, F2, 15.7], [xa, F2, z1]], 0.95, C.lime);
    ik.box(LIME, xb - 0.03, 1.75, 15.7, xb + 0.03, 2.0, 17.9);
    ik.box(LIME, xa - 0.03, F2 - 0.3, 15.7, xa + 0.03, F2, z1);
    for (const [A, B] of [[[xa, 1.0, 17.9], [xb, 3.0, 17.9]], [[xb, 3.0, 15.7], [xa, 5.0, 15.7]], [[xb, 3.0, 15.7], [xb, 3.0, 17.9]], [[xa, 5.0, 15.7], [xa, 5.0, z1]]]) ik.tube('wood', A, B, 0.03, 8);
    ik.solid([[xa, 17.85], [xb, 17.85], [xb, 17.95], [xa, 17.95]], -0.5, 2.9);
    ik.solid([[xa, 15.65], [xb, 15.65], [xb, 15.75], [xa, 15.75]], 1.0, F2 + 1);
    ik.solid([[xb - 0.05, 15.7], [xb + 0.05, 15.7], [xb + 0.05, 17.9], [xb - 0.05, 17.9]], 1.6, 3.0);
    ik.solid([[xa - 0.05, 15.7], [xa + 0.05, 15.7], [xa + 0.05, z1], [xa - 0.05, z1]], F2 - 0.3, F2 + 1.0);
    ik.lightPanel(20.5, F2 + 3.88, 16.8, 1.2, 0.6, { k: 3 });
    ik.lightPanel(18.5, F2 - 0.31, 17.0, 0.6, 1.2, { k: 2.6 });
    ik.lightPanel(22.6, 2.0 - 0.26, 16.8, 0.6, 1.2, { k: 2.4 });
    // "to the Grand Gallery" sign by the stair door
    ik.text('', 20.9, 1.7, z0 - 0.14, { w: 1.3, h: 0.36, ry: Math.PI, bg: C.navy, lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 ${H * 0.36}px system-ui, sans-serif`; g.fillText('STAIRS', W * 0.06, H * 0.38); g.font = `500 ${H * 0.22}px system-ui, sans-serif`; g.fillText('2  Grand Gallery · quiet', W * 0.06, H * 0.78); } });
  }

  // ---- columns: two curved rows (first floor), the colonnade of the gallery above
  const colsF1 = [];
  for (const r of [75.5, 82.0]) {
    const st = 3.7 / r;
    for (let k = -8; k < 8; k++) {
      const a = (k + 0.5) * st, [x, z] = P(r, a);
      if (Math.abs(x) > XW - 1.2) continue;
      if (r > 80 && x > 3.0 && x < 9.0) continue;                                    // the elevator core stands here
      if (r > 80 && x > 16.8) continue;                                              // the stair core
      column(x, z, 0, CEIL1, 0.28); colsF1.push([x, z]);
    }
  }
  const clearOf = (x, z, d) => colsF1.every(([cx, cz]) => Math.hypot(cx - x, cz - z) > d);

  // ---- Circulation desk (curving along the west side, facing north), Reference desk at its east end
  {
    const r = 77.7, xs = [5.9, 7.55, 9.2, 10.85, 12.5, 14.15];
    xs.forEach((x, i) => {
      const a = aX(x + 0.8, r), F = at(r, a);
      const low = i === 0;                                                            // the lowered section
      ik.counter(F.cx, F.cz, 1.66, a + Math.PI, { body: 'wood', bodyColor: C.cherry2, top: 'plastic', topColor: '#ebe6db', h: low ? 0.82 : 1.05, d: 0.75, register: false });
      if (!low && i % 2) { const [mx, mz] = pt(F, 0, -0.1); ik.boxC('plastic', mx, 1.05, mz, 0.5, 0.33, 0.04, { ry: a, color: '#151619' }); ik.boxC('glow', ...pt(F, 0, -0.08).slice(0, 1), 1.09, pt(F, 0, -0.078)[1], 0.46, 0.26, 0.005, { ry: a, color: new THREE.Color('#cfe0ff').multiplyScalar(0.9) }); }
    });
    // cash printer and the large-format printer behind the desk
    { const F = at(76.4, aX(12.0, 76.4)); fbox(F, -0.35, 0.35, 0, 1.0, -0.3, 0.3, 'plastic', '#d9d9d6', { collide: true }); fbox(F, -0.3, 0.3, 1.0, 1.12, -0.25, 0.25, 'plastic', '#bfbfbc'); }
    { const F = at(76.4, aX(9.0, 76.4)); fbox(F, -0.7, 0.7, 0, 0.95, -0.35, 0.35, 'plastic', '#cfd0cc', { collide: true }); }
    // the Reference desk at the east end, facing the entrance axis
    ik.counter(5.0, 6.55, 3.2, Math.PI / 2, { body: 'wood', bodyColor: C.cherry2, top: 'plastic', topColor: '#ebe6db', register: false, d: 0.75 });
    ik.boxC('plastic', 5.15, 1.05, 6.2, 0.04, 0.33, 0.5, { color: '#151619' }); ik.boxC('glow', 5.12, 1.09, 6.2, 0.005, 0.26, 0.46, { color: new THREE.Color('#cfe0ff').multiplyScalar(0.9) });
    // close the staff side: a low partition from the reference desk to the quad wall, and one at the west end
    lineWall('wood', [5.0, 4.9], [5.0, 0.2], 0, 1.1, [], { t: 0.08, color: C.cherry });
    { const a = aX(15.9, r), [x, z] = P(r, a), [x2, z2] = P(69.2, aX(15.9, 69.2)); lineWall('wood', [x, z], [x2, z2], 0, 1.1, [], { t: 0.08, color: C.cherry }); }
    // Reserves shelving behind the desk
    for (const rr of [71.6, 73.8]) for (const x of [7.2, 9.2, 11.2, 13.2]) { const a = aX(x, rr); const [sx, sz] = P(rr, a); bookcase(sx, sz, 1.9, a, { h: 2.0, levels: 5, frame: '#e9e6df', frameMat: 'matte' }); }
    hangSign('Circulation', ...(() => { const F = at(r + 0.1, aX(10.5, r)); return [F.cx, 2.75, F.cz]; })(), 2.0, 0.36, aX(10.5, r), CEIL1);
    hangSign('Reference', 4.85, 2.75, 6.55, 1.6, 0.34, -Math.PI / 2, CEIL1);
    { const F = at(74.1, aX(10.2, 74.1)); ik.text('Reserves', F.cx, 2.28, F.cz, { w: 1.4, h: 0.3, ry: F.ry, bg: '#2f5d8a' }); }
    // librarian, and the help-desk hook
    { const F = at(r - 0.75, aX(10.0, r)); ik.npc(F.cx, F.cz, { ry: F.ry, pose: 'serve', name: 'Librarian', seed: 4021, look: { style: 4, top: 2, extra: 1 }, say: [
      'Welcome to Grainger! Chargers, IOLabs and whiteboard markers check out right here.',
      'Finals week? We are open 24 hours on weekdays. Bring water, not soup.',
      'The cash printer is at this desk. The others print from the cloud.',
    ] }); }
    const Fd = at(r + 1.1, aX(8.4, r));
    ik.spot('grainger-desk', Fd.cx, Fd.cz, 'Ask at the Circulation Desk', (g) => g.hud.toast('Circulation & Reference', 'Course reserves, loanable tech, study-room keys, and a librarian who has seen every kind of all-nighter.', 4200), { r: 1.6 });
  }

  // ---- Printers island straight ahead, scanners behind it
  {
    const cx = -0.6, r = 77.3, F = at(r, aX(cx, r));
    fbox(F, -1.25, 1.25, 0, 0.9, -1.0, 1.0, 'wood', '#cdbfa8', { collide: true });
    fbox(F, -1.3, 1.3, 0.9, 0.94, -1.05, 1.05, 'plastic', '#e9e5dc');
    for (const [l, d] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) {
      fbox(F, l - 0.32, l + 0.32, 0.94, 1.42, d - 0.25, d + 0.25, 'plastic', '#dcdcd8');
      fbox(F, l - 0.28, l + 0.28, 1.42, 1.46, d - 0.2, d + 0.2, 'plastic', '#a9aaa6');
      fbox(F, l - 0.1, l + 0.1, 1.2, 1.3, d < 0 ? d - 0.255 : d + 0.25, d < 0 ? d - 0.25 : d + 0.255, 'glow', new THREE.Color('#8fd1ff').multiplyScalar(1.1));
    }
    const [hx, hz] = pt(F, 0, -0.1); hangSign('Printers', hx, 2.75, hz, 1.4, 0.32, Math.PI, CEIL1, { bg: '#b5367c' });
    for (const l of [-1.0, 0.6]) { const G = at(80.3, aX(cx + l, 80.3)); fbox(G, -0.45, 0.45, 0, 0.9, -0.3, 0.3, 'wood', '#cdbfa8', { collide: true }); fbox(G, -0.32, 0.32, 0.9, 1.0, -0.22, 0.22, 'plastic', '#2a2b2e'); fbox(G, -0.28, 0.28, 1.0, 1.005, -0.18, 0.18, 'glass'); }
    const G = at(80.7, aX(cx - 0.2, 80.7)); hangSign('Scanners', G.cx, 2.45, G.cz, 1.2, 0.26, G.ry + Math.PI, CEIL1, { bg: '#5b4a9a' });
    // a student at the printer, quota worries
    const [px, pz] = pt(F, -0.2, -1.55);
    ik.npc(px, pz, { ry: F.ry, pose: 'stand', name: 'Student at the printer', seed: 777, look: { extra: 0, style: 0, top: 1 }, say: [
      'Forty pages of lecture slides. There goes my print quota, and it is only week three.',
      'Pro tip: send it to the cloud printer before you walk over. Saves the line during finals.',
    ] });
  }

  // ---- public computers to the east: three rows facing north
  {
    let i = 0;
    for (const r of [71.6, 74.0, 78.6]) {
      for (let x = -8.6; x > -21.2; x -= 1.28) {
        const a = aX(x, r), [cx, cz] = P(r, a);
        if (!clearOf(cx, cz, 1.0)) continue;
        computer(cx, cz, a, 0, i, (r === 78.6 && (i % 4 === 1)));
        i++;
      }
    }
    hangSign('Computers', -14.5, 2.75, P(76.6, aX(-14.5, 76.6))[1], 1.9, 0.34, Math.PI / 2, CEIL1, { bg: '#6a5bb0' });
    // students at work, one with headphones
    for (const [x, r, seed, look, say] of [
      [-9.9, 74.0, 311, { extra: 3, style: 0 }, ['If my code compiles before 2 a.m., Insomnia Cookies are on me.', 'Shh, I am on my last submission. Autograder, be kind.']],
      [-15.0, 71.6, 512, { extra: 1 }, null],
      [-17.6, 78.6, 913, { extra: 0, style: 3 }, null],
    ]) { const a = aX(x, r), F = at(r, a), [cx, cz] = pt(F, 0, -0.55); ik.npc(cx, cz, { ry: a, pose: 'type', seed, look, say, name: say ? 'Engineering student' : undefined }); }
  }

  // ---- group-study tables, rolling whiteboards
  {
    const tbl = (x, r, seats = 4) => {
      const a = aX(x, r), F = at(r, a);
      ik.table(F.cx, F.cz, 1.8, 0.9, { ry: a, top: 'wood', topColor: C.cherry2, leg: 'metal', legColor: '#2b2d30' });
      for (const side of [-1, 1]) for (const l of (seats > 4 ? [-0.6, 0, 0.6] : [-0.45, 0.45])) { const [cx, cz] = pt(F, l, side * 0.72); ik.chair(cx, cz, side < 0 ? a : a + Math.PI, { mat: 'wood', color: C.cherry, leg: 'wood', legColor: C.cherry }); }
      return F;
    };
    const tables = [[7.4, 80.0], [11.2, 80.0], [15.0, 80.2], [-1.0, 84.4], [11.6, 84.3], [15.2, 84.4], [-3.8, 79.6, 6], [3.0, 79.8], [-6.8, 72.6], [-4.0, 84.2]];
    const Fs = tables.map(([x, r, s]) => tbl(x, r, s || 4));
    // laptops on a couple of tables
    for (const [F, l, d] of [[Fs[0], -0.45, -0.18], [Fs[0], 0.45, 0.18], [Fs[6], 0, -0.18], [Fs[6], 0.6, 0.2], [Fs[4], -0.45, -0.18]]) {
      const ry = F.ry + (d < 0 ? 0 : Math.PI), G = { ...F, ry, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry) }, [lx, lz] = pt(F, l, d);
      G.cx = lx; G.cz = lz;
      fbox(G, -0.17, 0.17, 0.74, 0.755, -0.12, 0.12, 'metal', '#b9bcc0'); fbox(G, -0.17, 0.17, 0.755, 0.98, 0.12, 0.13, 'metal', '#b9bcc0');
      fbox(G, -0.15, 0.15, 0.775, 0.96, 0.118, 0.12, 'glow', new THREE.Color('#d6e4ff').multiplyScalar(0.85));
    }
    // whiteboards on wheels
    for (const [x, r, ry, lines] of [[11.1, 82.0, 0, ['F = ma', 'σ = My / I', 'ΔT ≈ q / (h·A)']], [-3.7, 82.0, 0, ['MP7 due Fri!', 'dp[i] = max(dp[i-1], …)', 'O(n log n)']]]) {
      const a = aX(x, r), [cx, cz] = P(r, a);
      ik.whiteboard(cx, 1.45, cz, 1.8, 1.0, a + Math.PI + ry, { lines });
      const F = at(r, a); for (const s of [-1, 1]) { fbox(F, s * 0.92 - 0.03, s * 0.92 + 0.03, 0, 2.0, -0.03, 0.03, 'steel'); fbox(F, s * 0.92 - 0.04, s * 0.92 + 0.04, 0, 0.05, -0.3, 0.3, 'steel'); }
    }
    // study group: two at the six-seat table (one in headphones), one at the west tables
    { const F = Fs[6], [ax, az] = pt(F, 0, -0.72), [bx, bz] = pt(F, 0.6, 0.72); ik.npc(ax, az, { ry: F.ry, pose: 'type', seed: 1201, look: { extra: 3, style: 1 }, name: 'Study group', say: ['Finals week schedule: sleep is optional, the group chat is not.', 'We booked a study room on the fourth floor, but this table is closer to the coffee.'] }); ik.npc(bx, bz, { ry: F.ry + Math.PI, pose: 'read', seed: 1307, look: { style: 4 } }); }
    { const F = Fs[0], [ax, az] = pt(F, -0.45, -0.72); ik.npc(ax, az, { ry: F.ry, pose: 'type', seed: 1409, look: { extra: 1, style: 2 } }); }
  }
  // the person walking in from the porch
  ik.npc(0.7, 1.4, { pose: 'walk', seed: 2203, speed: 1.0, path: [[0.7, 1.4], [0.7, 5.0], [1.6, 9.8], [1.6, 14.0], [1.6, 9.8], [0.7, 5.0]] });

  // ---- light for the first floor: troffers on a grid, a few point lights
  for (let x = -21.6; x <= 21.7; x += 3.6) for (let z = -2.8; z <= 21.5; z += 3.6) {
    const r = rOf(x, z);
    if (r < 70.2) continue;
    if (r > 85.4 && (x < -5.3 || x > 17.2)) continue;
    if (x > 17.0 && z > 13.6) continue;
    if (Math.abs(x) < 1.7 && z < 2.8) continue;
    ik.lightPanel(x, CEIL1, z, 0.6, 1.2, { k: 2.8, color: '#fff4e2' });
  }
  ik.light(0, 2.9, 5.5, { k: 5, dist: 13 });
  ik.light(10.5, 2.9, 9.0, { k: 5, dist: 13 });
  ik.light(-14.5, 2.9, 7.5, { k: 5, dist: 14, color: '#f3f1ff' });

  // ============================================================================================ SECOND FLOOR: GRAND GALLERY
  ik.ceiling(noSh('paint'), -XW, -4.7, XW, 17.3, CEIL2, { color: '#f6e9d2' });
  // the north side: wall at r = 86 with the room doors, the third-floor walkway over the north aisle, the colonnade
  const aNw0 = aX(-XW - 0.2, 86), aNw1 = aX(17.45, 86);
  arcWall('plaster', 86.1, aNw0, aNw1, F2, CEIL2, [], { color: C.cream, t: 0.25 });
  lineWall('plaster', P(86.1, aNw1), [17.45, 14.0], F2, CEIL2, [], { color: C.cream, t: 0.25 });
  const northDoor = (x, w, y, opt) => { const a = aX(x, 85.95), F = at(85.95, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI; doorPanel(F, -w / 2, w / 2, y, 2.3, opt); return F; };
  const roomSign = (F, l, y, str, lines, bg) => { const [tx, tz] = pt(F, l, 0.06); ik.text(str, tx, y, tz, { w: 1.1, h: 0.36, ry: F.ry, bg: bg || '#3d4f63', lines, size: lines ? 0.34 : 0.5 }); };
  { const F = northDoor(16.2, 1.0, F2, { lite: true }); roomSign(F, 1.0, F2 + 1.6, 'Respite Room', ['229', 'Respite Room'], '#8e4f7a'); }
  northDoor(11.0, 1.0, F2, { color: '#b9a88e', mat: 'paint' });
  for (const x of [4.75, 7.25]) { const F = northDoor(x, 1.2, F2, { color: '#8d9196', mat: 'steel', frame: '#6c7075' }); void F; }
  { const F = northDoor(1.0, 1.8, F2, { double: true, lite: true }); roomSign(F, 1.4, F2 + 1.6, 'The Commons', ['233 / 235', 'The Commons'], '#c4642c'); }
  northDoor(-8.0, 1.8, F2, { double: true, lite: true });
  for (const [x, lab] of [[-13.7, 'MEN'], [-16.85, 'WOMEN']]) { const F = northDoor(x, 1.0, F2, { color: '#c2b49a', mat: 'paint' }); const [tx, tz] = pt(F, 0.8, 0.07); ik.text(lab, tx, F2 + 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
  northDoor(-20.6, 1.1, F2, { color: '#9ea3a8', mat: 'paint', lite: true });
  // the walkway (third floor) over the north aisle: slab, white ornamental rail, and the doors along it
  {
    const r0 = 81.2, r1 = 86.0, a0 = aX(-XW + 0.15, r0), a1 = aX(17.4, r0), A = steps(a0, a1, r0, 2.0);
    for (let k = 0; k < A.length - 1; k++) {
      const b0 = A[k], b1 = A[k + 1];
      const p = (r, a, y) => { const [x, z] = P(r, a); return [x, y, z]; };
      face(noSh('paint'), p(r0, b0, F3 - 0.45), p(r1, b0, F3 - 0.45), p(r1, b1, F3 - 0.45), p(r0, b1, F3 - 0.45), [0, -1, 0], '#efe7d4');
      face('oak', p(r0, b0, F3), p(r1, b0, F3), p(r1, b1, F3), p(r0, b1, F3), [0, 1, 0], C.oak);
      const mb = (b0 + b1) / 2; face('plaster', p(r0, b0, F3 - 0.45), p(r0, b1, F3 - 0.45), p(r0, b1, F3 + 0.06), p(r0, b0, F3 + 0.06), [-Math.sin(mb), 0, -Math.cos(mb)], C.trim);
    }
    const rail = A.map(a => { const [x, z] = P(r0 + 0.05, a); return [x, F3 + 0.06, z]; });
    ornRail(rail, 0.95, '#f6f3ec');
    for (let k = 0; k < rail.length - 1; k++) ik.tube('wood', [rail[k][0], F3 + 1.03, rail[k][2]], [rail[k + 1][0], F3 + 1.03, rail[k + 1][2]], 0.035, 6);
    ik.ceilZone(A.map(a => P(r0, a)).concat(A.slice().reverse().map(a => P(r1, a))), F3 - 0.45);
    for (const x of [12.0, 3.0, -6.0, -14.0]) northDoor(x, 1.0, F3, { lite: true });
  }
  // the colonnade (full height, carrying the walkway), with a frieze beam over it
  {
    const r = 81.3, st = 3.7 / r;
    for (let k = -8; k < 8; k++) { const a = (k + 0.5) * st, [x, z] = P(r, a); if (x < -XW + 1.0 || x > 17.0) continue; column(x, z, F2, CEIL2 - 0.6, 0.3); }
  }
  // the quad wall inside: pilasters between the bays, radiator covers under the tall windows, moulding, entablature
  {
    const R = RS, aEnd = aX(XW, R);
    for (const u of [-22.5, -16.7, -12.9, -7.1, -2.9, 2.9, 7.1, 12.9, 16.7, 22.5]) {
      const a = aU(u); if (Math.abs(a) > aEnd) continue; const F = at(R, a);
      fbox(F, -0.4, 0.4, F2, F2 + 0.35, 0, 0.3, 'plaster', C.cream2);
      fbox(F, -0.36, 0.36, F2 + 0.35, CEIL2 - 1.05, 0, 0.24, 'plaster', C.cream);
      fbox(F, -0.48, 0.48, CEIL2 - 1.05, CEIL2 - 0.75, 0, 0.34, 'plaster', C.trim);
    }
    for (const pc of [0, -10, 10, -19.6, 19.6]) { const F = at(R, aU(pc)); fbox(F, -2.3, 2.3, F2, F2 + 0.6, 0, 0.3, 'paint', '#ded3bd', { collide: [F2, F2 + 0.6] }); fbox(F, -2.32, 2.32, F2 + 0.6, F2 + 0.64, 0, 0.33, 'wood', C.cherry); }
    const A = steps(-aEnd, aEnd, R, 2.2);
    for (let k = 0; k < A.length - 1; k++) {
      const F = along(P(R, A[k]), P(R, A[k + 1]));
      fbox(F, -0.01, F.L + 0.01, CEIL2 - 0.75, CEIL2, -0.02, 0.28, 'plaster', C.trim);                    // entablature
      fbox(F, -0.01, F.L + 0.01, F2, F2 + 0.14, -0.02, 0.04, 'wood', C.cherryDk);                          // skirting
    }
    // the ENGINEERING alumni banners over the small windows (three to a bay; two names are legible in the photos)
    const banner = (g, x0, w, h, kind, name) => {
      const grd = g.createLinearGradient(x0, 0, x0 + w, h);
      if (kind) { grd.addColorStop(0, '#f6b24a'); grd.addColorStop(0.5, '#e8892c'); grd.addColorStop(1, '#c25a1d'); } else { grd.addColorStop(0, '#2b2f36'); grd.addColorStop(1, '#14171c'); }
      g.fillStyle = grd; g.fillRect(x0, 0, w, h);
      g.save(); g.translate(x0 + w * 0.2, h * 0.94); g.rotate(-Math.PI / 2); g.fillStyle = kind ? '#2a1a10' : '#e9b062'; fit(g, 'ENGINEERING', h * 0.86, w * 0.32, 'Impact, "Arial Narrow", sans-serif', 800); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('ENGINEERING', 0, 0); g.restore();
      g.fillStyle = kind ? 'rgba(60,30,10,0.85)' : '#cfc6b8'; g.beginPath(); g.ellipse(x0 + w * 0.66, h * 0.17, w * 0.16, w * 0.2, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x0 + w * 0.66, h * 0.33, w * 0.27, w * 0.17, 0, Math.PI, 0); g.fill();
      g.fillStyle = kind ? '#fff7e8' : '#f1e6d2'; fit(g, name || 'x', w * 0.6, w * 0.075, 'Georgia, serif', 600); g.textAlign = 'center'; if (name) g.fillText(name, x0 + w * 0.66, h * 0.42);
      g.fillStyle = kind ? 'rgba(40,20,8,0.55)' : 'rgba(240,230,210,0.5)'; for (let i = 0; i < 6; i++) g.fillRect(x0 + w * 0.42, h * (0.47 + i * 0.035), w * 0.48, h * 0.012);
      g.fillStyle = kind ? '#2a1a10' : '#e9b062'; g.font = `700 ${w * 0.08}px Georgia, serif`; g.fillText('ILLINOIS', x0 + w * 0.66, h * 0.88);
    };
    const bays = [[5, [[1, ''], [0, 'Donald L. Bitzer'], [1, 'George M.C. Fisher']]], [-5, [[0, ''], [1, ''], [1, '']]], [14.8, [[1, ''], [1, ''], [0, '']]], [-14.8, [[1, ''], [0, ''], [1, '']]]];
    for (const [u, three] of bays) {
      const a = aU(u), [x, z] = P(R + 0.06, a);
      ik.text('', x, F2 + 4.05, z, { w: 3.1, h: 2.5, ry: a, bg: null, px: 512, lines: [''], draw: (g, W, H) => { const bw = W * 0.29; three.forEach(([k, n], i) => banner(g, W * 0.02 + i * W * 0.34, bw, H, k, n)); } });
    }
  }
  // the coffered ceiling: deep beams across the gallery at each pilaster and along it over the colonnade
  {
    const beam = noSh('paint');
    for (const u of [-22.5, -16.7, -12.9, -7.1, -2.9, 2.9, 7.1, 12.9, 16.7, 22.5]) {
      const a = aU(u); if (Math.abs(P(86, a)[0]) > XW) continue;
      const F = along(P(RS + 0.2, a), P(86.0, a)); fbox(F, 0, F.L, CEIL2 - 0.75, CEIL2, -0.24, 0.24, beam, '#e9dfc8');
    }
    for (const r of [75.2, 81.3]) { const aE = aX(XW, r), A = steps(-aE, aE, r, 3.0); for (let k = 0; k < A.length - 1; k++) { const F = along(P(r, A[k]), P(r, A[k + 1])); fbox(F, -0.02, F.L + 0.02, CEIL2 - 0.6, CEIL2, -0.2, 0.2, beam, '#e9dfc8'); } }
  }
  // the ring chandeliers: a cream ring hung on cables, ringed with little spotlights
  {
    for (const x of [-12.5, 0.4, 12.5]) {
      const r = 75.4, [cx, cz] = P(r, aX(x, r)), yR = F2 + 5.0, R = 2.5, n = 20;
      for (let k = 0; k < n; k++) {
        const q0 = k / n * Math.PI * 2, q1 = (k + 1) / n * Math.PI * 2;
        const A = [cx + Math.cos(q0) * R, cz + Math.sin(q0) * R], B = [cx + Math.cos(q1) * R, cz + Math.sin(q1) * R], F = along(A, B);
        fbox(F, -0.02, F.L + 0.02, yR, yR + 0.18, -0.08, 0.08, 'paint', '#efe8da');
        const [sx, sz] = pt(F, F.L / 2, 0);
        ik.cyl('metal', sx, yR - 0.15, sz, 0.045, 0.055, 0.14, { seg: 8, color: '#d8d2c4' });
        ik.cyl('glow', sx, yR - 0.16, sz, 0.04, 0.04, 0.012, { seg: 8, color: new THREE.Color('#fff1d6').multiplyScalar(4) });
      }
      for (let k = 0; k < 8; k++) { const q = k / 8 * Math.PI * 2 + 0.2; ik.tube('steel', [cx + Math.cos(q) * R, yR + 0.18, cz + Math.sin(q) * R], [cx + Math.cos(q) * R * 0.55, CEIL2 - 0.6, cz + Math.sin(q) * R * 0.55], 0.006, 4); }
      ik.light(cx, yR - 0.6, cz, { color: '#ffdcae', k: 11, dist: 18 });
    }
  }
  // the reading tables, three rows along the arc
  {
    let seed = 7;
    for (const r of [72.5, 75.7, 78.9]) {
      const n = 8, aE = aX(19.0, r);
      for (let k = 0; k < n; k++) {
        const a = -aE + 2 * aE * k / (n - 1) + (r === 75.7 ? 0.012 : 0);
        readingTable(r, a, F2, (seed = seed * 31 + 17) % 2147483646 + 1);
      }
    }
    // leather armchairs and a rocking chair by the windows
    for (const [u, d] of [[-10, 0.3], [10, -0.3], [19.6, 0.2], [-19.6, -0.2]]) { const a = aU(u), [x, z] = P(70.4, a); leatherChair(x, z, a + d, F2); floorLamp(...P(70.0, a - 0.016), F2); }
    // rocking chair (Hans Wegner style, from "Rock and Read")
    { const a = aU(-3.6), F = at(70.6, a); const y = F2;
      fbox(F, -0.25, 0.25, y + 0.4, y + 0.45, -0.22, 0.22, 'wood', '#d9b98a');
      for (let i = -3; i <= 3; i++) fbox(F, i * 0.07 - 0.012, i * 0.07 + 0.012, y + 0.45, y + 1.1, -0.26, -0.23, 'wood', '#d9b98a');
      fbox(F, -0.26, 0.26, y + 1.08, y + 1.14, -0.28, -0.22, 'wood', '#d9b98a');
      for (const s of [-1, 1]) { fbox(F, s * 0.26 - 0.02, s * 0.26 + 0.02, y + 0.05, y + 0.42, -0.2, 0.2, 'wood', '#d9b98a'); fbox(F, s * 0.26 - 0.02, s * 0.26 + 0.02, y, y + 0.05, -0.45, 0.45, 'wood', '#d9b98a'); }
    }
    // the quiet-study sign at the top of the stairs
    ik.boxC('metal', 16.2, F2, 12.2, 0.05, 1.2, 0.05, { color: '#2b2d30' }); ik.boxC('metal', 16.2, F2, 12.2, 0.4, 0.03, 0.3, { color: '#2b2d30' });
    ik.text('', 16.2, F2 + 1.45, 12.23, { w: 0.62, h: 0.8, ry: 0, bg: '#f4efe4', lines: [''], draw: (g, W, H) => {
      g.fillStyle = C.navy; g.fillRect(0, 0, W, H * 0.24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.1}px system-ui, sans-serif`; g.fillText('GRAND GALLERY', W / 2, H * 0.15);
      g.fillStyle = C.navy; g.font = `800 ${H * 0.11}px system-ui, sans-serif`; g.fillText('QUIET', W / 2, H * 0.4); g.font = `600 ${H * 0.07}px system-ui, sans-serif`; g.fillText('study floor', W / 2, H * 0.5);
      g.fillStyle = '#b3221b'; g.fillText('No food', W / 2, H * 0.66); g.fillStyle = '#444'; g.font = `500 ${H * 0.055}px system-ui, sans-serif`; g.fillText('Covered drinks OK', W / 2, H * 0.76); g.fillText('Phones on silent', W / 2, H * 0.84);
    } });
    // readers (one with headphones), and someone crossing the north aisle
    const seat = (r, a, side, l) => { const F = at(r, a); const [x, z] = pt(F, l, side * (1.15 / 2 + 0.28)); return [x, z, side < 0 ? a : a + Math.PI]; };
    const aE = (r) => aX(19.0, r);
    const T = (r, k) => -aE(r) + 2 * aE(r) * k / 7 + (r === 75.7 ? 0.012 : 0);
    for (const [r, k, side, l, seed, pose, look, say] of [
      [75.7, 3, -1, 0, 3101, 'read', { extra: 0, style: 4 }, ['(whispering) Third coffee, second floor, first final at 8 a.m.', '(whispering) This room is the best place on campus to panic quietly.']],
      [72.5, 5, 1, -0.95, 3203, 'type', { extra: 3, style: 0 }, null],
      [78.9, 2, -1, 0.95, 3307, 'read', { extra: 1 }, null],
    ]) { const [x, z, ry] = seat(r, T(r, k), side, l); ik.npc(x, z, { y: F2, ry, pose, seed, look, say, name: say ? 'Reader' : undefined }); }
    const A = [-0.18, -0.05, 0.08, 0.17].map(a => P(83.6, a));
    ik.npc(A[0][0], A[0][1], { y: F2, pose: 'walk', seed: 3401, speed: 0.9, path: [...A, ...A.slice(1, -1).reverse()] });
  }
  // the end balconies (third-floor level) with the oval-loop balustrade, over the doorways
  {
    for (const s of [1, -1]) {
      const cx = s * XW, cz = ZB, R = 1.9;
      ik.geo('plaster', new THREE.CylinderGeometry(R, R, 0.65, 24, 1, false, s > 0 ? Math.PI : 0, Math.PI), cx, F3 - 0.325, cz, { color: C.trim });
      ik.geo('plaster', new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.1, 24, 1, false, s > 0 ? Math.PI : 0, Math.PI), cx, F3 - 0.7, cz, { color: C.cream2 });
      const arcPts = []; for (let k = 0; k <= 16; k++) { const q = (s > 0 ? Math.PI : 0) + Math.PI * k / 16; arcPts.push([cx + Math.sin(q) * (R - 0.06), F3, cz + Math.cos(q) * (R - 0.06)]); }
      ornRail(arcPts, 1.0, '#f6f3ec');
      for (let k = 0; k < arcPts.length - 1; k++) ik.tube('paint', [arcPts[k][0], F3 + 1.0, arcPts[k][2]], [arcPts[k + 1][0], F3 + 1.0, arcPts[k + 1][2]], 0.03, 6);
      // the stacks seen through the opening behind the balcony, and its dark reveal
      const bx0 = cx + s * 0.15, bx1 = cx + s * 1.5;
      ik.box('paint', cx + s * 1.4, F3, ZB - 1.2, bx1, F3 + 2.4, ZB + 1.2, { color: '#5c5247' });
      for (const zz of [ZB - 1.2, ZB + 1.2]) ik.box('paint', bx0, F3, zz - 0.05, bx1, F3 + 2.4, zz + 0.05, { color: '#5c5247' });
      ik.box('paint', bx0, F3 + 2.3, ZB - 1.2, bx1, F3 + 2.4, ZB + 1.2, { color: '#4d443b' });
      ik.box('paint', bx0, F3 - 0.05, ZB - 1.2, bx1, F3, ZB + 1.2, { color: '#4d443b' });
      bookcase(cx + s * 1.15, ZB, 1.7, s > 0 ? -Math.PI / 2 : Math.PI / 2, { y: F3, h: 2.1, levels: 5, collide: false });
    }
    // doorway into the West Gallery (open) and the East Gallery doors (shut)
    const Fw = along([XW, ZB - 1.2], [XW, ZB + 1.2]);
    fbox(Fw, -0.12, 0, F2, F2 + 3.1, 0, 0.06, 'wood', C.cherryDk); fbox(Fw, Fw.L, Fw.L + 0.12, F2, F2 + 3.1, 0, 0.06, 'wood', C.cherryDk); fbox(Fw, -0.12, Fw.L + 0.12, F2 + 3.0, F2 + 3.12, 0, 0.06, 'wood', C.cherryDk);
    ik.floor('oak', XW - 0.2, ZB - 1.2, XW + 0.3, ZB + 1.2, F2, { color: C.oak });
    const Fe = along([-XW, ZB + 1.2], [-XW, ZB - 1.2]); doorPanel(Fe, 0, 2.4, F2, 3.0, { double: true, lite: true });
    ik.text('West Gallery', XW - 0.05, F2 + 2.0, ZB + 2.2, { w: 1.4, h: 0.28, ry: -Math.PI / 2, bg: '#3d4f63', size: 0.55 });
    ik.text('East Gallery', -XW + 0.05, F2 + 2.0, ZB - 2.2, { w: 1.4, h: 0.28, ry: Math.PI / 2, bg: '#3d4f63', size: 0.55 });
  }

  // ---- the West Gallery slice: red diamond carpet, cherry carrels, a pair of stack ranges (the 'grainger-stacks' hook)
  {
    const x0 = XW + 0.3, x1 = 33.5, z0 = -2.6, z1 = 11.4, y = F2;
    ik.room(x0, z0, x1, z1, { y, h: 3.4, floor: 'carpet', floorColor: C.red, ceil: 'ceiling', ceilColor: '#f4f1ea', walls: 'plaster', wallColor: '#ece6d8', noWalls: 'e' });
    const rug = ik.text('', (x0 + x1) / 2, y + 0.008, (z0 + z1) / 2, { w: x1 - x0, h: z1 - z0, bg: C.red, lines: [''], px: 128, draw: (g, W, H) => {
      g.strokeStyle = '#d9c4b0'; g.lineWidth = Math.max(2, W * 0.035);
      g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W, H / 2); g.lineTo(W / 2, H); g.lineTo(0, H / 2); g.closePath(); g.stroke();
      g.lineWidth = Math.max(1, W * 0.012); g.beginPath(); g.moveTo(W / 2, H * 0.12); g.lineTo(W * 0.88, H / 2); g.lineTo(W / 2, H * 0.88); g.lineTo(W * 0.12, H / 2); g.closePath(); g.stroke();
    } });
    rug.rotation.set(-Math.PI / 2, 0, 0); rug.material.roughness = 1;
    const map = rug.material.map; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set((x1 - x0) / 1.1, (z1 - z0) / 1.1); map.needsUpdate = true;
    for (let i = 0; i < 6; i++) carrel(x0 + 1.0 + i * 1.18, z0 + 0.42, Math.PI, y, i % 2 ? C.burg : '#3d5f9a');
    for (const zc of [7.3, 9.6]) for (const s of [-1, 1]) bookcase(29.9, zc + s * 0.23, 4.4, s > 0 ? 0 : Math.PI, { y, h: 2.1, levels: 6 });
    // a long table with a raised cherry divider down the middle ("Study Spaces" photos)
    { const F = { cx: 31.3, cz: 3.4, ux: 1, uz: 0, nx: 0, nz: 1, ry: 0 };
      fbox(F, -1.6, 1.6, y + 0.7, y + 0.75, -0.6, 0.6, 'wood', C.cherry2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) fbox(F, sx * 1.48 - 0.04, sx * 1.48 + 0.04, y, y + 0.7, sz * 0.48 - 0.04, sz * 0.48 + 0.04, 'wood', C.cherry);
      fbox(F, -1.5, 1.5, y + 0.75, y + 1.2, -0.03, 0.03, 'wood', C.cherryDk);
      for (const l of [-1.05, 0, 1.05]) fbox(F, l - 0.48, l + 0.48, y + 0.8, y + 1.15, -0.035, 0.035, 'wood', C.cherry2);
      ik.solid([[29.7, 2.8], [32.9, 2.8], [32.9, 4.0], [29.7, 4.0]], y, y + 1.2);
      for (const l of [-1.0, 0, 1.0]) for (const sd of [-1, 1]) { if (l === 0 && sd > 0) continue; readChair(31.3 + l, 3.4 + sd * 0.88, sd < 0 ? 0 : Math.PI, y, sd < 0 ? C.teal : C.burg); }
      tableLamp(30.4, 3.25, y + 0.75); }
    for (const zc of [7.3, 9.6]) for (const xe of [27.62, 32.18]) { ik.box('wood', xe - 0.06, y, zc - 0.5, xe + 0.06, y + 2.2, zc + 0.5, { color: C.cherry2 }); ik.box('plastic', xe + (xe < 30 ? -0.065 : 0.06), y + 1.5, zc - 0.12, xe + (xe < 30 ? -0.06 : 0.065), y + 1.65, zc + 0.12, { color: '#f1ece0' }); }
    column(28.6, 5.6, y, y + 3.4, 0.3);
    for (const [x, z] of [[25.4, 1.0], [28.0, 1.0], [30.6, 1.0], [25.4, 7.6], [25.4, 10.2], [30.6, 4.6], [33.0, 7.6]]) ik.lightPanel(x, y + 3.4, z, 0.6, 1.2, { k: 2.8 });
    ik.light(28.2, y + 2.9, 1.2, { k: 7, dist: 12, color: '#fff0dc' });
    ik.npc(x0 + 1.0 + 2 * 1.18, z0 + 0.42 + 0.55, { y, ry: Math.PI, pose: 'type', seed: 4103, look: { extra: 3, style: 4 }, name: 'Carrel regular', say: ['This carrel has been mine since August. The library does not know that.'] });
    ik.spot('grainger-stacks', 29.9, 8.45, 'Browse the stacks', (g) => g.hud.toast('The stacks', 'Engineering standards, handbooks and proceedings. Most of the print collection lives upstairs on the third floor.', 4200), { y, r: 1.8 });
  }

  finishOrn();
}
