// Grainger Engineering Library Information Center (1301 W Springfield Ave): the hero interior, every public floor
// walkable (the exterior is src/landmarks/grainger.js).
//
// Layout: the library's own floor maps (library.illinois.edu/enx, "Floor Maps": Lower Level, First, Second, Third,
// Fourth Floor) give every space below; the crescent is concentric with the quad lawn and the two end pavilions are
// the brick blocks with the hipped roofs. Levels: lower level -4.2, first 0, second 4.0 (the Grand Gallery rises
// through the third floor to 11.2), third 7.6, fourth 11.6 (under the roofs, lit by the skylight band).
//  - Lower level: the open study area of the crescent (tables between two curved rows of columns), the closed staff
//    and mechanical rooms along the north side, restrooms, vending and the microwave at the east end; the IDEA Lab
//    in the west pavilion (glass front, makerspace benches, 3D printers) and, in the east pavilion, the 3D Printing
//    Lab, the SCIM Lab and the Computer-Based Testing Facility (CBTF) off a corridor.
//  - First floor: the south (quad) entrance through the columned porch: vestibule and security gates, the
//    Circulation desk (curving along the west side, with the lowered section and the cash printer) and the Reference
//    desk, Reserves behind them, the Printers island with the scanners, the public computers to the east, group-study
//    tables, Espresso Royale along the north wall, the elevators and restrooms; the west pavilion's open study room
//    (tables in a grid round its columns, Math Periodicals by the freight lift); the North Entrance from Springfield
//    Avenue: a round recess under the middle arch of the west pavilion, its doors on the east side of the curve, the
//    vestibule behind them and the north-west stair hall; the Staff Area (library staff only) fills the east pavilion.
//  - Second floor: the Grand Gallery (pale oak floor, long cherry tables with brass-and-cream lamps, teal and burgundy
//    chairs, tall paired windows, ENGINEERING alumni banners, ring chandeliers, coffered ceiling, colonnade and the
//    third-floor walkway, the semicircular end balconies), Respite Room 229 and The Commons 233/235 on the north side;
//    the West Gallery and East Gallery (quiet study: rows of tables round the columns, cherry carrels, red diamond
//    carpet) through the doorways at each end.
//  - Third floor: the walkway along the north side (carrels on the patterned carpet, the oval-loop balustrade over
//    the gallery, seminar room 329), and the stacks in both pavilions: call numbers 621-999 with Engineering
//    Documents / Standards (west), 001-620 (east).
//  - Fourth floor: CARE (Center for Academic Resources in Engineering) rooms 429 and 433, the Family Study Room 435,
//    restrooms, the open study area under the sloping roof with the skylight band, the EWS computer lab (engineering
//    students only), Lactation Room 442; in the west pavilion CARE 401-404, the Tutoring & Peer Advising Center and
//    the open group-study rooms 405-415 round an open study room; in the east pavilion Undergraduate Engineering
//    Advising and the second EWS lab.
//  - Stairs: the two stair halls at the ends of the crescent's north side (lime-green ornamental railings, from the
//    "Bright Stairs" photo) run from the lower level to the fourth floor; the lifts are drawn, you take the stairs.
//
// Entrances (meta.doors; both are on the floor maps as "South Entrance" and "North Entrance", and the library's
// pages say the north entrance was added later for people coming from Springfield Avenue):
//  0 the south porch on the quad (main), 1 the North Entrance on Springfield Avenue (middle arch of the west pavilion's
//  north front; Google Street View, May 2026: an open segmental arch, a cream-painted round recess, oak-and-glass doors
//  on its east side). Each exit leads out of its own door.
//
// Photo sources (Wikimedia Commons, "Category:Grainger Engineering Library", University of Illinois Library Flickr set,
// CC BY 2.0, 2013): "Big Windows (8712859076)", "2nd Floor View (8712859600)", "Grainger Engineering Library
// (8712860750)" (chandeliers, ceiling), "(8712859878)", "(8712860140)", "(8711732125)", "Study Space (8712860466)",
// "Lamps on Tables (8711735091)", "Lamp on Table (8712861916)", "Study Spaces (8712856596)", "(8711730853)",
// "GraingerEngineering 14 (8712858378)", "GraingerEngineering 35 (8712852314)", "Study Cubicle (8711730021)",
// "Comfy Chair (8712862070)", "Rock and Read (8712857552)", "Bright Stairs (8711733563)", "Group Workstation",
// "Collaboration Space"; "GraingerEngineeringLibrary.jpg" (the gallery from the walkway). UIHistories Project virtual
// tour, "Grainger Engineering Library" (third-floor walkway carrels and carpet, "Seminar / Conference Rooms 329, 331"
// sign). Google Street View (May 2026) for the north entrance.
// The lower-level and fourth-floor finishes are inferred in the style of the photographed floors.
//
// Mission hooks: spots 'grainger-desk' (Circulation desk), 'grainger-stacks' (West Gallery stacks, second floor),
// the hidden 'grainger-tunnel' (a steel service door in an alcove off the first-floor north wall, between the cafe
// and the restrooms: shown once the flag 'spot:grainger-tunnel' is set; the door stands ajar with warm light and
// steam behind it when ctx.flags['grainger-tunnel-open'] is set); also 'grainger-gallery' (Grand Gallery),
// 'grainger-idea-lab' (IDEA Lab), 'grainger-cbtf' (CBTF door), 'grainger-third-stacks' (third-floor stacks),
// 'grainger-care' (CARE, fourth floor), 'grainger-north' (North Entrance vestibule).
import * as THREE from 'three';

export const meta = {
  id: 'grainger', name: 'Grainger Engineering Library', osm: 'w137624140',
  doors: [
    { at: [29.15, -556.6], half: 1.5, n: [0, 1] },                     // south porch on the quad (main); frame square to the quad axis
    { at: [-7.3, -576.2], half: 1.8, n: [0, -1], label: 'Enter Grainger Library (North Entrance)', local: [36.3, 18.6, Math.PI] },
  ],
};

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
const F0 = -4.2, CEIL0 = -0.45, F2 = 4.0, CEIL1 = 3.4, CEIL2 = 11.2, F3 = 7.6, F4 = 11.6;
const XW = 23.5;                               // the crescent's ends (the pavilion walls), |x|
const ZB = 3.0;                                // the end balconies and the doorways under them, z

// palette (from the photos)
const CC = {
  cream: '#ffe3b6', cream2: '#f6d7a8', trim: '#fff6e6', wall1: '#f3e9d8', cherry: '#cf7446', cherry2: '#de8a50', cherryDk: '#9c4f2c',
  teal: '#4f9d94', burg: '#ad4152', oak: '#e7c48f', carpet: '#51605f', red: '#7d2b36', lime: '#c9d93b', steel: '#9aa0a6',
  stairWall: '#f1ece2', blue: '#7f9fcf', bronze: '#4b3a2a', navy: '#13294b', orange: '#ff5f05',
};

const C = CC;

export function build(ik, ctx) {
  const flags = (ctx && ctx.flags) || {};
  const ACT = {};                                 // handlers filled in by the THINGS TO DO section at the end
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
    sign(str, x, y, z, { w, h, ry, bg: o.bg || C.navy, fg: o.fg || '#ffffff', size: o.size, weight: o.weight, lines: o.lines });
    const ux = Math.cos(ry), uz = -Math.sin(ry);
    for (const s of [-1, 1]) { const px = x + ux * s * w * 0.4, pz = z + uz * s * w * 0.4; ik.tube('steel', [px, y + h / 2, pz], [px, ceil, pz], 0.008, 4); }
  }

  // canvas text shrunk to fit a width
  const fit = (g, str, maxW, size, font = 'system-ui, sans-serif', weight = 700) => { let s = size; g.font = `${weight} ${s}px ${font}`; while (g.measureText(str).width > maxW && s > 6) { s *= 0.93; g.font = `${weight} ${s}px ${font}`; } return s; };
  // ------------------------------------------------------------------------------------------ signs: one canvas atlas
  // Every sign, plaque and room number goes into one atlas and one mesh (the kit's text() makes a canvas and a draw
  // call per sign). Same options as ik.text: { w, h, ry, bg (null: transparent), fg, size, weight, lines, font, align,
  // draw(g, W, H) }.
  const SG = [];
  const sign = (str, x, y, z, o = {}) => { SG.push({ str, x, y, z, ...o }); };
  function finishSigns() {
    if (!SG.length) return;
    const AW = 2048;
    let ppm = 300, rows, H;
    const lay = () => {
      rows = []; let x = 0, y = 0, rh = 0;
      for (const it of SG) {
        const w = it.w || 1.2, h = it.h || 0.3;
        it.ph = Math.max(20, Math.min(320, Math.round(h * ppm * (it.res || 1)))); it.pw = Math.max(16, Math.min(AW, Math.round(it.ph * w / h)));
        if (it.pw > AW) { it.ph = Math.round(it.ph * AW / it.pw); it.pw = AW; }
        if (x + it.pw > AW) { y += rh + 2; x = 0; rh = 0; }
        it.px = x; it.py = y; x += it.pw + 2; rh = Math.max(rh, it.ph);
      }
      H = y + rh;
    };
    lay(); while (H > 2048 && ppm > 120) { ppm *= 0.85; lay(); }
    const AH = H <= 1024 ? 1024 : 2048;
    const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const g = cv.getContext('2d');
    const P3 = [], UV = [], N3 = [];
    for (const o of SG) {
      const W = o.pw, Hh = o.ph;
      g.save(); g.translate(o.px, o.py); g.beginPath(); g.rect(0, 0, W, Hh); g.clip();
      if (o.bg !== null) { g.fillStyle = o.bg || '#13294b'; g.fillRect(0, 0, W, Hh); }
      g.fillStyle = o.fg || '#ffffff'; g.textBaseline = 'middle';
      const lines = o.lines || [o.str], font = o.font || 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
      const fs = (o.size || (0.7 / lines.length)) * Hh;
      g.textAlign = o.align || 'center';
      const tx = o.align === 'left' ? (o.pad ?? 0.06) * W : o.align === 'right' ? W * (1 - (o.pad ?? 0.06)) : W / 2;
      lines.forEach((ln, i) => {
        if (!ln) return;
        let f = fs; g.font = `${o.weight || 700} ${f}px ${font}`;
        const mw = g.measureText(ln).width; if (mw > W * 0.92) { f = Math.max(6, f * W * 0.92 / mw); g.font = `${o.weight || 700} ${f}px ${font}`; }
        g.fillText(ln, tx, Hh * (i + 0.5) / lines.length);
      });
      if (o.draw) o.draw(g, W, Hh);
      g.restore();
      const w = o.w || 1.2, h = o.h || 0.3, ry = o.ry || 0, c = Math.cos(ry), sn = Math.sin(ry);
      const L = (lx, ly) => [o.x + lx * c, o.y + ly, o.z - lx * sn];
      const u0 = (o.px + 0.5) / AW, u1 = (o.px + W - 0.5) / AW, v1 = 1 - (o.py + 0.5) / AH, v0 = 1 - (o.py + Hh - 0.5) / AH;
      const A = L(-w / 2, -h / 2), B = L(w / 2, -h / 2), Cc = L(w / 2, h / 2), D = L(-w / 2, h / 2);
      P3.push(...A, ...B, ...Cc, ...A, ...Cc, ...D); UV.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      for (let k = 0; k < 6; k++) N3.push(sn, 0, c);
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3));
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, alphaTest: 0.5 }));
    me.name = 'interior:signs'; me.receiveShadow = true;
    ik.root.add(me);
  }

  // ------------------------------------------------------------------------------------------ books: one spine texture
  // A bookcase face is one quad with a painted texture of six shelves of spines (u in metres, repeating), so a whole
  // range of stacks costs a few triangles.
  const BOOKS = ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57', '#a8763f', '#e7dcc4', '#2d6f8f', '#b04a2a', '#e0b84a', '#5b3a6e', '#f2efe6'];
  const SP = { p: [], u: [], n: [] };
  function spineQuad(F, l0, l1, y0, y1, d) {         // F: frame (u along, n toward the reader), on the plane n = d
    const A = pt(F, l0, d), B = pt(F, l1, d), ul = Math.abs(l1 - l0);
    SP.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
    const o = ((F.cx * 0.37 + F.cz * 0.61) % 1 + 1) % 1;
    SP.u.push(o, 0, o + ul, 0, o + ul, 1, o, 0, o + ul, 1, o, 1);
    for (let k = 0; k < 6; k++) SP.n.push(F.nx, 0, F.nz);
  }
  // ------------------------------------------------------------------------------------------ the third-floor carpet
  // UIHistories photo of the walkway carrels: a teal-green carpet with round coral-and-green medallions. One tiling
  // canvas, one mesh; quads get planar UVs from their (x, z) so the pattern runs on across the curved walkway.
  const TC = [];
  const tealQuad = (a, b, c, d) => TC.push(a, b, c, d);
  function finishTeal() {
    if (!TC.length) return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#2f5a52'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#3a665d'; g.lineWidth = 3; for (let k = -256; k < 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
    const medal = (cx, cy, r) => {
      g.fillStyle = '#4b7a70'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f5a52'; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.fillStyle = '#2b4f47'; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.26, r * 0.12, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#a8695a'; g.beginPath(); g.arc(cx, cy, r * 0.28, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c98f7a'; g.beginPath(); g.arc(cx, cy, r * 0.12, 0, Math.PI * 2); g.fill();
    };
    for (const [cx, cy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) medal(cx, cy, 64);
    medal(128, 128, 64);
    for (const [cx, cy] of [[128, 0], [0, 128], [256, 128], [128, 256]]) { g.fillStyle = '#a8695a'; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    const P3 = [], UV = [], S = 1.5;
    for (let i = 0; i < TC.length; i += 4) for (const k of [0, 1, 2, 0, 2, 3]) { const q = TC[i + k]; P3.push(q[0], q[1], q[2]); UV.push(q[0] / S, q[2] / S); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); me.name = 'interior:carpet3'; me.receiveShadow = true; ik.root.add(me);
  }

  function finishSpines() {
    if (!SP.p.length) return;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024; const g = cv.getContext('2d');
    let sd = 977; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, 512, 1024);
    const nR = 6, rh = 1024 / nR;
    for (let r = 0; r < nR; r++) {
      const y0 = r * rh, base = y0 + rh - 10;
      g.fillStyle = '#26170f'; g.fillRect(0, y0, 512, rh);
      let x = 0;
      while (x < 512) {
        const w = 9 + rnd() * 22, h = rh * (0.55 + rnd() * 0.35);
        if (rnd() < 0.05) { x += 14; continue; }
        const c = new THREE.Color(BOOKS[Math.floor(rnd() * BOOKS.length)]).multiplyScalar(0.75 + rnd() * 0.4);
        g.fillStyle = '#' + c.getHexString(); g.fillRect(x, base - h, w - 1.5, h);
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 1, base - h, 2, h);
        if (rnd() < 0.6) { g.fillStyle = 'rgba(240,220,160,0.55)'; g.fillRect(x + 2, base - h * 0.85, w - 5, 3); g.fillRect(x + 2, base - h * 0.25, w - 5, 2); }
        x += w;
      }
      g.fillStyle = '#b07a4e'; g.fillRect(0, y0 + rh - 10, 512, 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y0 + rh - 2, 512, 2);
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(SP.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(SP.u, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(SP.n, 3));
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
    me.name = 'interior:books'; me.receiveShadow = true;
    ik.root.add(me);
  }
  // a bookcase: frame and back in wood (or painted steel), the books one textured quad; readers on +z at ry.
  // o.both: a double-faced range (books on both sides).
  function bookcase(x, z, w, ry, o = {}) {
    const y = o.y || 0, h = o.h ?? 2.0, d = o.d ?? 0.45, fr = o.frame || C.cherryDk, m = o.frameMat || 'wood';
    const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
    if (!o.both) fbox(F, -w / 2, w / 2, y, y + h, -d / 2, -d / 2 + 0.03, m, fr);
    else fbox(F, -w / 2, w / 2, y + 0.06, y + h - 0.03, -0.02, 0.02, m, fr);
    for (const sd of [-1, 1]) fbox(F, sd * w / 2 - 0.02, sd * w / 2 + 0.02, y, y + h, -d / 2, d / 2, m, fr);
    fbox(F, -w / 2, w / 2, y + h - 0.03, y + h, -d / 2, d / 2, m, fr, { skip: 'b' });
    fbox(F, -w / 2, w / 2, y, y + 0.08, -d / 2, d / 2, m, fr, { skip: 'b' });
    spineQuad(F, -w / 2 + 0.02, w / 2 - 0.02, y + 0.08, y + h - 0.03, d / 2 - 0.06);
    if (o.both) { const G = { ...F, ux: -F.ux, uz: -F.uz, nx: -F.nx, nz: -F.nz }; spineQuad(G, -w / 2 + 0.02, w / 2 - 0.02, y + 0.08, y + h - 0.03, d / 2 - 0.06); }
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
  // floors and ceilings leave the two stair halls (|x| 17.5 .. 23.5, z 13.6 .. 19.6) open
  const XS = 17.5, ZC = 13.6;
  const crescentRects = [[-XS, -4.7, -1.45, 22.6], [1.45, -4.7, XS, 22.6], [-1.45, 0, 1.45, 22.6], [XS, -4.7, XW, ZC], [-XW, -4.7, -XS, ZC]];
  for (const [x0, z0, x1, z1] of crescentRects) {
    ik.floor('carpet', x0, z0, x1, z1, 0, { color: C.carpet });
    ik.ceiling('ceiling', x0, Math.max(z0, -4.7), x1, z1, CEIL1, { color: '#f4f1ea' });
    ik.ceiling('ceiling', x0, Math.max(z0, -4.7), x1, z1, CEIL0, { color: '#eeeae2' });       // the lower level's ceiling
  }
  ik.ceiling('ceiling', -1.45, -4.7, 1.45, 0, CEIL0, { color: '#eeeae2' });
  ik.floor('terrazzo', -3.7, 0.0, 3.7, 6.6, 0.004, { color: '#d8d0c2', walk: false });
  for (const [x0, z0, x1, z1] of [[-XS, -4.7, XS, 17.3], [XS, -4.7, XW, ZC], [-XW, -4.7, -XS, ZC]]) ik.floor(noSh('oak'), x0, z0, x1, z1, F2, { thick: 0.3, color: C.oak });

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
  sign('', 2.4, 1.45, 3.88, { w: 0.62, h: 0.82, ry: Math.PI, bg: C.navy, lines: [''], draw: (g, W, H) => {
    g.fillStyle = C.orange; g.fillRect(0, H * 0.2, W, H * 0.025);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.075}px system-ui, sans-serif`;
    g.fillText('GRAINGER', W / 2, H * 0.09); g.font = `600 ${H * 0.05}px system-ui, sans-serif`; g.fillText('ENGINEERING LIBRARY', W / 2, H * 0.16);
    g.font = `700 ${H * 0.065}px system-ui, sans-serif`; g.fillText('Weekdays', W / 2, H * 0.34); g.fillStyle = C.orange; g.font = `800 ${H * 0.09}px system-ui, sans-serif`; g.fillText('OPEN 24 HOURS', W / 2, H * 0.45);
    g.fillStyle = '#fff'; g.font = `600 ${H * 0.05}px system-ui, sans-serif`; g.fillText('Hours change for breaks', W / 2, H * 0.6); g.fillText('and finals: see', W / 2, H * 0.67); g.fillText('library.illinois.edu/enx', W / 2, H * 0.74);
    g.font = `500 ${H * 0.045}px system-ui, sans-serif`; g.fillText('2nd + 3rd floors: quiet study', W / 2, H * 0.88);
  } });

  // the staff door at the east end (the walls at both ends are the party walls with the pavilions: built further on)
  doorPanel(along([-23.5, 10.2], [-23.5, 8.0]), 0, 2.2, 0, 2.3, { double: true, color: '#b9a88e', mat: 'paint' });
  sign('STAFF AREA', -23.44, 2.62, 9.1, { w: 1.3, h: 0.2, ry: Math.PI / 2, bg: '#4a4f57', size: 0.6, lines: ['STAFF AREA  ·  Library staff only'] });

  // ---- the north side of the first floor: the cafe (open, along the north wall), the elevator core, then a wall with
  // the service alcove, the restrooms and the north-east stair door
  const aN0 = aX(-5.5, RN - 0.2), aN1 = aX(17.5, RN - 0.2);
  const northHoles = [];
  for (const pc of [10, -10, 19.6]) for (const s of [-1, 1]) { const u = pc + s * 1.22; northHoles.push({ s0: (u - 1) / RN, s1: (u + 1) / RN, y0: 0.95, y1: 2.8, glass: true, nv: 1, nh: 2 }); }
  for (const u of [-1.22, 1.22]) northHoles.push({ s0: (u - 1) / RN, s1: (u + 1) / RN, y0: 0.95, y1: 2.8, glass: true, nv: 1, nh: 2 });
  arcWall('plaster', RN - 0.05, aN0, aN1, 0, F2, northHoles, { t: 0.3, side: -1, color: C.wall1 });
  lineWall('plaster', [-5.5, P(85.9, aX(-5.5, 85.9))[1]], [-5.5, 22.6], 0, CEIL1 + 0.6, [], { color: C.wall1, t: 0.25 });
  const aR0 = aX(-XS, 86), aR1 = aX(-5.5, 86);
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
    sign('', sx, 1.75, sz, { w: 0.6, h: 0.24, ry: F.ry, bg: '#b3221b', lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.36}px system-ui, sans-serif`; g.fillText('MECHANICAL', W / 2, H * 0.36); g.font = `600 ${H * 0.2}px system-ui, sans-serif`; g.fillText('AUTHORIZED PERSONNEL ONLY', W / 2, H * 0.76); } });
    const [hx, hz] = pt(F, L / 2, 0.8);
    ik.spot('grainger-tunnel', hx, hz, 'Try the service door', (g) => g.hud.toast('Service door', open ? 'Warm air and the hiss of steam come up the stairs behind it. The tunnels run under the whole campus.' : 'Locked, and warm to the touch. Somewhere below, a pipe knocks.', 4200), { hidden: true, r: 1.3 });
  }
  { // restrooms and the north-east stair door on the first-floor wall
    for (const [x, w, lab] of [[-13.7, 1.0, 'MEN'], [-16.85, 1.0, 'WOMEN']]) {
      const a = aX(x, 85.85), F = at(85.85, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI;
      doorPanel(F, -w / 2, w / 2, 0, 2.2, { color: lab ? '#c2b49a' : '#9ea3a8', mat: 'paint', lite: !lab });
      if (lab) { const [tx, tz] = pt(F, w / 2 + 0.3, 0.07); sign(lab, tx, 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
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
    sign('', mx, 2.82, mz, { w: 4.6, h: 0.46, ry: Fm.ry + Math.PI, bg: '#5a3a22', lines: [''], draw: (g, W, H) => {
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

  // ---- the two stair halls at the ends of the crescent's north side, lower level to fourth floor (lime-green oval-loop
  // balustrades and wooden handrails, from the "Bright Stairs" photo). Each storey: a flight up along +z on the outer
  // side, a half landing at the north wall, a flight back along -z on the inner side; the floor landings run along
  // the south wall, where the door to each floor is.
  const LV = [F0, 0, F2, F3, F4];
  function stairHall(sd) {
    const X = (v) => sd * v, SW = C.stairWall, zS = ZC, zN = 19.4, zL = 15.3, zM = 17.9, zT = 19.27;
    const xB0 = 17.75, xB1 = 20.05, xA0 = 20.85, xA1 = 23.4;
    const hTop = F4 + 3.6;
    // walls: south (doors on every level), inner side, north; the outer side is the party wall with the pavilion
    lineWall('plaster', [X(XS - 0.12), zS], [X(XW), zS], F0, hTop, LV.map(y => ({ s0: 0.5, s1: 2.7, y0: y, y1: y + 2.3, door: true })), { color: SW, t: 0.25 });
    lineWall('plaster', [X(XS), zS], [X(XS), 21.0], F0, hTop, [], { color: SW, t: 0.25 });
    lineWall('plaster', [X(XS), zN], [X(XW), zN], F0, hTop, [], { color: SW, t: 0.25 });
    // the party wall's face on the stair side, cream like the rest of the hall (around the vestibule door on the first floor)
    { const xf = X(XW - 0.012), n = [-sd, 0, 0], pq = (z0, z1, y0, y1) => face(noSh('plaster'), [xf, y0, z0], [xf, y0, z1], [xf, y1, z1], [xf, y1, z0], n, SW);
      pq(zS, zN, F0, 0); if (sd > 0) { pq(zS, 13.85, 0, 2.3); pq(15.2, zN, 0, 2.3); pq(zS, zN, 2.3, hTop); } else pq(zS, zN, 0, hTop); }
    ik.floor('terrazzo', X(XS), zS, X(XW), zN, F0, { color: '#cfcac2' });
    ik.ceiling('paint', X(XS), zS, X(XW), zN, hTop, { color: '#f1f0f4' });
    for (let k = 0; k < 4; k++) {
      const y0 = LV[k], y1 = LV[k + 1], ym = (y0 + y1) / 2;
      ik.stairs(X(xA0), zL, X(xA1), zM, y0, ym, '+z', { mat: 'paint', color: '#d9d3c8', rail: false });
      ik.floor('paint', X(xB0), zM, X(xA1), zT, ym, { thick: 0.22, color: '#ece7dd' });
      ik.box(LIME, Math.min(X(xB1), X(xA0)), ym - 0.22, zM - 0.03, Math.max(X(xB1), X(xA0)), ym + 0.01, zM + 0.005, { color: C.lime });   // lime fascia over the well
      ik.stairs(X(xB0), zL, X(xB1), zM, ym, y1, '-z', { mat: 'paint', color: '#d9d3c8', rail: false });
      // lime stringers along the well, the oval-loop balustrade and the handrails
      for (const [xx, ya, yb] of [[xA0, y0, ym], [xB1, y1, ym]]) {
        const L = zM - zL, ang = Math.atan2(yb - ya, L);
        ik.geo(LIME, new THREE.BoxGeometry(0.06, 0.3, Math.hypot(L, yb - ya)), X(xx), (ya + yb) / 2 - 0.12, (zL + zM) / 2, { rx: -ang });
        ornRail([[X(xx), ya + 0.05, zL], [X(xx), yb + 0.05, zM]], 0.95, C.lime);
        ik.tube('wood', [X(xx), ya + 1.0, zL], [X(xx), yb + 1.0, zM], 0.03, 8);
      }
      ornRail([[X(xB1), ym, zM], [X(xA0), ym, zM]], 0.95, C.lime);
      ik.lightPanel(X(21.6), y1 - 0.33, 18.6, 1.2, 0.5, { k: 2.8 });
      ik.lightPanel(X(20.4), y1 - 0.33, 14.5, 1.2, 0.5, { k: 2.6 });
    }
    // the floor landings along the south wall, and the top floor over the last flight up
    for (let k = 1; k < 5; k++) {
      ik.floor('paint', X(XS), zS, X(XW), zL, LV[k], { thick: 0.25, color: '#ece7dd' });
      ik.box(LIME, Math.min(X(xB1), X(xA0)), LV[k] - 0.25, zL - 0.005, Math.max(X(xB1), X(xA0)), LV[k] + 0.01, zL + 0.03, { color: C.lime });
    }
    ik.floor('paint', X(xB1), zL, X(XW), zT, F4, { thick: 0.25, color: '#ece7dd' });
    ornRail([[X(xB1), F4, zL], [X(xB1), F4, zT]], 0.95, C.lime); ik.tube('wood', [X(xB1), F4 + 1.0, zL], [X(xB1), F4 + 1.0, zT], 0.03, 8);
    // the well: a solid you cannot fall through, the full height
    ik.solid([[X(xB1 - 0.04), zL], [X(xA0 + 0.04), zL], [X(xA0 + 0.04), zM], [X(xB1 - 0.04), zM]], F0 - 1, hTop);
    // a STAIRS sign beside the door on each floor
    const names = ['Lower Level', '1  Main floor', '2  Grand Gallery', '3  Stacks', '4  CARE · study'];
    LV.forEach((y, k) => sign('', X(21.4), y + 1.75, zS - 0.14, { w: 1.2, h: 0.34, ry: Math.PI, bg: C.navy, lines: [''], draw: (g, W, H) => {
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 ${H * 0.34}px system-ui, sans-serif`; g.fillText('STAIRS', W * 0.06, H * 0.36);
      g.font = `500 ${H * 0.2}px system-ui, sans-serif`; g.fillText(names[k], W * 0.06, H * 0.76);
    } }));
  }
  stairHall(1); stairHall(-1);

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
    { const F = at(74.1, aX(10.2, 74.1)); sign('Reserves', F.cx, 2.28, F.cz, { w: 1.4, h: 0.3, ry: F.ry, bg: '#2f5d8a' }); }
    // librarian, and the help-desk hook
    { const F = at(r - 0.75, aX(10.0, r)); ik.npc(F.cx, F.cz, { ry: F.ry, pose: 'serve', name: 'Librarian', seed: 4021, look: { style: 4, top: 2, extra: 1 }, say: [
      'Welcome to Grainger! Chargers, IOLabs and whiteboard markers check out right here.',
      'Finals week? We are open 24 hours on weekdays. Bring water, not soup.',
      'The cash printer is at this desk. The others print from the cloud.',
    ] }); }
    const Fd = at(r + 1.1, aX(8.4, r));
    ik.spot('grainger-desk', Fd.cx, Fd.cz, 'Check out a book', (g, sp, I2) => ACT.desk(g, sp, I2), { r: 1.6 });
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
  ik.light(6.0, 2.9, 7.0, { k: 6, dist: 16 });
  ik.light(-10.0, 2.9, 7.5, { k: 6, dist: 16, color: '#f3f1ff' });

  // ============================================================================================ SECOND FLOOR: GRAND GALLERY
  ik.ceiling(noSh('paint'), -XW, -4.7, XW, 17.3, CEIL2, { color: '#f6e9d2' });
  // the north side: wall at r = 86 with the room doors, the third-floor walkway over the north aisle, the colonnade
  const aNw0 = aX(-XS, 86), aNw1 = aX(XS, 86);
  arcWall('plaster', 86.1, aNw0, aNw1, F2, CEIL2, [], { color: C.cream, t: 0.25 });
  const northDoor = (x, w, y, opt) => { const a = aX(x, 85.95), F = at(85.95, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI; doorPanel(F, -w / 2, w / 2, y, 2.3, opt); return F; };
  const roomSign = (F, l, y, str, lines, bg) => { const [tx, tz] = pt(F, l, 0.06); sign(str, tx, y, tz, { w: 1.1, h: 0.36, ry: F.ry, bg: bg || '#3d4f63', lines, size: lines ? 0.34 : 0.5 }); };
  { const F = northDoor(16.2, 1.0, F2, { lite: true }); roomSign(F, 1.0, F2 + 1.6, 'Respite Room', ['229', 'Respite Room'], '#8e4f7a'); }
  northDoor(11.0, 1.0, F2, { color: '#b9a88e', mat: 'paint' });
  for (const x of [4.75, 7.25]) { const F = northDoor(x, 1.2, F2, { color: '#8d9196', mat: 'steel', frame: '#6c7075' }); void F; }
  { const F = northDoor(1.0, 1.8, F2, { double: true, lite: true }); roomSign(F, 1.4, F2 + 1.6, 'The Commons', ['233 / 235', 'The Commons'], '#c4642c'); }
  northDoor(-8.0, 1.8, F2, { double: true, lite: true });
  for (const [x, lab] of [[-13.7, 'MEN'], [-16.85, 'WOMEN']]) { const F = northDoor(x, 1.0, F2, { color: '#c2b49a', mat: 'paint' }); const [tx, tz] = pt(F, 0.8, 0.07); sign(lab, tx, F2 + 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
  // the walkway (third floor) over the north aisle: slab, white ornamental rail, and the doors along it
  {
    const r0 = 81.2, r1 = 86.0, a0 = aX(-XS, r0), a1 = aX(XS, r0), A = steps(a0, a1, r0, 2.0);
    for (let k = 0; k < A.length - 1; k++) {
      const b0 = A[k], b1 = A[k + 1];
      const p = (r, a, y) => { const [x, z] = P(r, a); return [x, y, z]; };
      face(noSh('paint'), p(r0, b0, F3 - 0.45), p(r1, b0, F3 - 0.45), p(r1, b1, F3 - 0.45), p(r0, b1, F3 - 0.45), [0, -1, 0], '#efe7d4');
      { const q = [p(r0, b0, F3), p(r1, b0, F3), p(r1, b1, F3), p(r0, b1, F3)], e1 = [q[1][0] - q[0][0], q[1][2] - q[0][2]], e2 = [q[3][0] - q[0][0], q[3][2] - q[0][2]];
        if (e1[1] * e2[0] - e1[0] * e2[1] > 0) tealQuad(...q); else tealQuad(q[0], q[3], q[2], q[1]); }
      const mb = (b0 + b1) / 2; face('plaster', p(r0, b0, F3 - 0.45), p(r0, b1, F3 - 0.45), p(r0, b1, F3 + 0.06), p(r0, b0, F3 + 0.06), [-Math.sin(mb), 0, -Math.cos(mb)], C.trim);
    }
    const rail = A.map(a => { const [x, z] = P(r0 + 0.05, a); return [x, F3 + 0.06, z]; });
    ornRail(rail, 0.95, '#f6f3ec');
    for (let k = 0; k < rail.length - 1; k++) ik.tube('wood', [rail[k][0], F3 + 1.03, rail[k][2]], [rail[k + 1][0], F3 + 1.03, rail[k + 1][2]], 0.035, 6);
    const ringW = A.map(a => P(r0, a)).concat(A.slice().reverse().map(a => P(r1, a)));
    ik.ceilZone(ringW, F3 - 0.45); ik.floorZone(ringW, F3);
    for (let k = 0; k < rail.length - 1; k++) solidLine([rail[k][0], rail[k][2]], [rail[k + 1][0], rail[k + 1][2]], 0.12, F3 - 0.3, F3 + 1.05);
    // the end landings at the stair halls, with the doors into the pavilions' stacks
    for (const sd of [1, -1]) {
      const x0 = sd * XS, x1 = sd * XW;
      ik.floor('carpet', Math.min(x0, x1), 10.3, Math.max(x0, x1), ZC, F3, { thick: 0.45, color: '#4f6a63' });
      { const xa = Math.min(x0, x1), xb = Math.max(x0, x1), yy = F3 + 0.004; tealQuad([xa, yy, 10.3], [xa, yy, ZC], [xb, yy, ZC], [xb, yy, 10.3]); }
      ornRail([[x0, F3, 10.3], [x1, F3, 10.3]], 0.95, '#f6f3ec'); ik.tube('wood', [x0, F3 + 1.03, 10.3], [x1, F3 + 1.03, 10.3], 0.035, 6);
      solidLine([x0, 10.3], [x1, 10.3], 0.12, F3 - 0.3, F3 + 1.05);
    }
    { const F = northDoor(12.0, 1.0, F3, { lite: true }); roomSign(F, 0.95, F3 + 1.6, '329', ['329', 'Seminar Room'], '#2f6b4f'); }
    for (const x of [3.0, -6.0, -14.0]) northDoor(x, 1.0, F3, { lite: true });
    // the green directional sign hung over the walkway (UIHistories photo)
    { const F = at(83.6, aX(14.5, 83.6)); hangSign('', F.cx, F3 + 2.55, F.cz, 1.5, 0.26, F.ry + Math.PI / 2, CEIL2, { bg: '#1f6a43', lines: ['Seminar / Conference Rooms  329, 331  →'], size: 0.5 }); }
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
    sign('', 16.2, F2 + 1.45, 12.23, { w: 0.62, h: 0.8, ry: 0, bg: '#f4efe4', lines: [''], draw: (g, W, H) => {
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
    ]) { const [x, z, ry] = seat(r, T(r, k), side, l); ik.npc(x, z, { y: F2, ry, pose, seed, look, say, name: say ? 'Reader' : undefined }); }
    const A = [-0.18, -0.05, 0.08, 0.17].map(a => P(83.6, a));
    ik.npc(A[0][0], A[0][1], { y: F2, pose: 'walk', seed: 3401, speed: 0.9, path: [...A, ...A.slice(1, -1).reverse()] });
  }
  // the end balconies (third-floor level) with the oval-loop balustrade, over the doorways: walkable from the stacks
  {
    for (const s of [1, -1]) {
      const cx = s * XW, cz = ZB, R = 1.9;
      ik.geo('plaster', new THREE.CylinderGeometry(R, R, 0.65, 24, 1, false, s > 0 ? Math.PI : 0, Math.PI), cx, F3 - 0.325, cz, { color: C.trim });
      ik.geo('plaster', new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.1, 24, 1, false, s > 0 ? Math.PI : 0, Math.PI), cx, F3 - 0.7, cz, { color: C.cream2 });
      const arcPts = []; for (let k = 0; k <= 16; k++) { const q = (s > 0 ? Math.PI : 0) + Math.PI * k / 16; arcPts.push([cx + Math.sin(q) * (R - 0.06), F3, cz + Math.cos(q) * (R - 0.06)]); }
      ornRail(arcPts, 1.0, '#f6f3ec');
      for (let k = 0; k < arcPts.length - 1; k++) {
        ik.tube('paint', [arcPts[k][0], F3 + 1.0, arcPts[k][2]], [arcPts[k + 1][0], F3 + 1.0, arcPts[k + 1][2]], 0.03, 6);
        solidLine([arcPts[k][0], arcPts[k][2]], [arcPts[k + 1][0], arcPts[k + 1][2]], 0.12, F3 - 0.3, F3 + 1.05);
      }
      ik.floorZone([...arcPts.map(p => [p[0], p[2]]), [cx + s * 0.9, cz + R], [cx + s * 0.9, cz - R]], F3);
    }
    // doorways into the West Gallery and the East Gallery (both open; the floor maps show both galleries open)
    for (const s of [1, -1]) {
      const Fw = along([s * XW, ZB - 1.2], [s * XW, ZB + 1.2]);
      fbox(Fw, -0.12, 0, F2, F2 + 3.1, -0.06, 0.06, 'wood', C.cherryDk); fbox(Fw, Fw.L, Fw.L + 0.12, F2, F2 + 3.1, -0.06, 0.06, 'wood', C.cherryDk); fbox(Fw, -0.12, Fw.L + 0.12, F2 + 3.0, F2 + 3.12, -0.06, 0.06, 'wood', C.cherryDk);
      ik.floor('oak', Math.min(s * XW, s * 24.4), ZB - 1.2, Math.max(s * XW, s * 24.4), ZB + 1.2, F2, { color: C.oak });
    }
    sign('West Gallery', XW - 0.05, F2 + 2.0, ZB + 2.2, { w: 1.4, h: 0.28, ry: -Math.PI / 2, bg: '#3d4f63', size: 0.55 });
    sign('East Gallery', -XW + 0.05, F2 + 2.0, ZB - 2.2, { w: 1.4, h: 0.28, ry: Math.PI / 2, bg: '#3d4f63', size: 0.55 });
  }

  // ============================================================================================ THE PAVILIONS AND THE PARTY WALLS
  // West pavilion (sd +1) and east pavilion (sd -1), in this frame; outer wall lines from the exterior model.
  // zs1: south wall of the lower level and first floor (the back of the loggia), zsU: the upper floors' south wall
  // (over the loggia). Windows at the exterior's positions: arches on the first floor, paired windows (2nd: 5.0-6.8,
  // 3rd: 8.0-11.3), single windows, the lunette in the roof.
  const PV = {
    1: { xi: 24.35, xo: 48.55, wo: 48.7, zs1: -6.5, ws1: -6.67, zsU: -11.7, wsU: -11.87, zn: 19.2, wn: 19.33, wr: 24.2, uc: 36.45, ar: [28.98, 36.45, 43.92], sk: [-0.51, 7.97, 16.45], sp: [-0.51, 7.97], ss: [-8.02, 15.48], oc: -9.02 },
    [-1]: { xi: -24.4, xo: -48.25, wo: -48.4, zs1: -5.7, ws1: -5.87, zsU: -10.9, wsU: -11.07, zn: 20.1, wn: 20.23, wr: -24.25, uc: -36.33, ar: [-28.98, -36.33, -43.68], sk: [0.33, 8.83, 17.34], sp: [0.33, 8.83], ss: [-7.22, 16.38], oc: -8.22 },
  };
  const KNEE = 13.4, FLAT4 = 14.8, CEIL4 = 15.2;
  // a straight wall run from A to B with holes given by their coordinate along the run's main axis (a, b absolute)
  const run = (m, A, B, y0, y1, holes, o = {}) => {
    const ax = Math.abs(B[0] - A[0]) > Math.abs(B[1] - A[1]) ? 0 : 1, sgn = Math.sign(B[ax] - A[ax]) || 1;
    lineWall(m, A, B, y0, y1, holes.map(h => ({ ...h, s0: (h.a - A[ax]) * sgn, s1: (h.b - A[ax]) * sgn })), o);
  };
  const gw = (c, w, y0, y1, nv = 2, nh = 3) => ({ a: c - w / 2, b: c + w / 2, y0, y1, glass: true, nv, nh });
  function pavilionShell(sd) {
    const Q = PV[sd], X0 = Math.min(Q.xi, Q.xo), X1 = Math.max(Q.xi, Q.xo), WALL = '#efe7d8';
    // floors and ceilings
    ik.floor('carpet', X0, Q.zs1, X1, Q.zn, F0, { color: '#5b6466' });
    ik.ceiling('ceiling', X0, Q.zs1, X1, Q.zn, CEIL0, { color: '#eeeae2' });
    ik.floor('carpet', X0, Q.zs1, X1, Q.zn, 0, { color: C.carpet });
    ik.ceiling('ceiling', X0, Q.zs1, X1, Q.zn, CEIL1, { color: '#f4f1ea' });
    for (const [y, ce] of [[F2, F3 - 0.33], [F3, F4 - 0.33]]) { ik.floor(noSh('carpet'), X0, Q.zsU, X1, Q.zn, y, { thick: 0.3, color: '#5b6466' }); ik.ceiling('ceiling', X0, Q.zsU, X1, Q.zn, ce, { color: '#f4f1ea' }); }
    ik.floor(noSh('carpet'), X0, Q.zsU, X1, Q.zn, F4, { thick: 0.3, color: '#6d6a74' });
    // outer walls. Lower part (lower level + first floor) and upper part (2nd-4th) are separate runs
    const sideHolesLo = Q.sk.map(z => gw(z, 3.2, 0.55, 2.7, 3, 1));
    const sideHolesUp = [...Q.sp.flatMap(z => [gw(z - 1.25, 2.0, 5.0, 6.8, 2, 1), gw(z + 1.25, 2.0, 5.0, 6.8, 2, 1), gw(z - 1.25, 2.0, 8.0, 11.3, 2, 4), gw(z + 1.25, 2.0, 8.0, 11.3, 2, 4)]), ...Q.ss.map(z => gw(z, 1.0, 5.0, 6.8, 1, 2))];
    run('plaster', [Q.wo, Q.zs1 - 0.15], [Q.wo, Q.zn + 0.15], F0, F2 - 0.3, sideHolesLo, { color: WALL, side: sd });
    run('plaster', [Q.wo, Q.zsU - 0.15], [Q.wo, Q.zn + 0.15], F2 - 0.3, KNEE, sideHolesUp, { color: WALL, side: sd });
    const frontUp = [gw(Q.uc - 1.25, 2.0, 5.0, 6.8, 2, 1), gw(Q.uc + 1.25, 2.0, 5.0, 6.8, 2, 1), gw(Q.uc - 6.3, 1.0, 5.0, 6.8, 1, 2), gw(Q.uc + 6.3, 1.0, 5.0, 6.8, 1, 2), gw(Q.uc - 1.25, 2.0, 8.0, 11.3, 2, 4), gw(Q.uc + 1.25, 2.0, 8.0, 11.3, 2, 4)];
    // south: the loggia's back wall (three glazed openings) below, the quad front above
    run('plaster', [Q.xi, Q.ws1], [Q.xo, Q.ws1], F0, F2 - 0.3, Q.ar.map(x => gw(x, 3.8, 0.1, 2.75, 3, 1)), { color: WALL, side: sd });
    run('plaster', [Q.wr, Q.wsU], [Q.xo, Q.wsU], F2 - 0.3, KNEE, frontUp, { color: WALL, side: sd });
    // north: the arches (the middle one of the west pavilion is the North Entrance) and the same windows above
    const nArch = Q.ar.filter(x => !(sd > 0 && x === Q.uc)).map(x => gw(x, 3.6, 0.55, 2.75, 3, 1));
    if (sd > 0) nArch.push({ a: Q.uc - 2.0, b: Q.uc + 2.0, y0: 0, y1: 3.0, door: true });
    run('plaster', [Q.xi, Q.wn], [Q.xo, Q.wn], F0, F2 - 0.3, nArch, { color: WALL, side: -sd });
    run('plaster', [Q.xi, Q.wn], [Q.xo, Q.wn], F2 - 0.3, KNEE, frontUp, { color: WALL, side: -sd });
    // the return toward the crescent's south lawn (south of the crescent wall): oculus on the third floor
    run('plaster', [Q.wr, Q.ws1], [Q.wr, -4.3], F0, F2 - 0.3, [], { color: WALL });
    run('plaster', [Q.wr, Q.wsU], [Q.wr, -4.3], F2 - 0.3, KNEE, [gw(Q.oc, 1.3, 8.65, 9.95, 1, 1)], { color: WALL, side: -sd });
    // fourth floor under the hipped roof: knee walls, sloping ceilings, the flat middle, and the lunette's vault
    const zS = Q.zsU, zN = Q.zn, D = 2.4, yk = KNEE, yf = FLAT4;
    const pt3 = (x, y, z) => [x, y, z];
    const slope = (a, b, c, d) => face(noSh('plaster'), a, b, c, d, [0, -1, 0], '#f3ecdf');
    const xa = Q.xi, xb = Q.xo, s2 = sd;            // xa: crescent side, xb: outer side
    // outer side and north / south (the crescent side is open to the party wall)
    slope(pt3(xb, yk, zS), pt3(xb, yk, zN), pt3(xb - s2 * D, yf, zN - D), pt3(xb - s2 * D, yf, zS + D));
    const u0 = Q.uc - 3.1, u1 = Q.uc + 3.1;
    for (const [c0, c1] of [[X0, Math.min(u0, u1) - 0.05], [Math.max(u0, u1) + 0.05, X1]]) ik.ceiling(noSh('ceiling'), c0, zS, c1, zN, CEIL4, { color: '#f4f1ea', stop: false });   // open over the lunette vault and the dormer
    const near = sd > 0 ? u0 : u1, far = sd > 0 ? u1 : u0;
    // Springfield side: the slope is cut for the glazed triangular gable dormer (photo "Study Spaces")
    slope(pt3(xa, yk, zN), pt3(near, yk, zN), pt3(near, yf, zN - D), pt3(xa, yf, zN - D));
    slope(pt3(far, yk, zN), pt3(xb, yk, zN), pt3(xb - s2 * D, yf, zN - D), pt3(far, yf, zN - D));
    {
      const GB = 13.52, gw = 3.15, ga = 2.93, zF = zN - 0.16, zB = zN - D, ap = GB + ga + 0.15;
      ik.quad('window', [Q.uc - gw, GB, zF], [Q.uc + gw, GB, zF], [Q.uc + gw, GB, zF], [Q.uc, GB + ga, zF]);
      ik.quad('window', [Q.uc + gw, GB, zF], [Q.uc - gw, GB, zF], [Q.uc, GB + ga, zF], [Q.uc, GB + ga, zF]);
      for (const sg of [-1, 1]) {      // the dormer's two sloping soffits, and the gable end where they meet the flat ceiling
        const e = [Q.uc + sg * 3.1, yk], t = [Q.uc, ap];
        face(noSh('plaster'), [e[0], e[1], zF], [t[0], t[1], zF], [t[0], t[1], zB], [e[0], e[1], zB], [-sg, -1, 0], '#f3ecdf');
        const k = (yf - yk) / (ap - yk), xm = e[0] + (t[0] - e[0]) * k;
        face(noSh('plaster'), [xm, yf, zB], [t[0], ap, zB], [t[0], ap, zB], [Q.uc, yf, zB], [0, 0, 1], '#f3ecdf');
      }
      for (const [x, n] of [[u0, 1], [u1, -1]]) face(noSh('plaster'), [x, yk, zN], [x, yf, zB], [x, yk, zB], [x, yk, zB], [n, 0, 0], '#f3ecdf');
      { const kx = 3.1 * (yf - yk) / (ap - yk); for (const [c0, c1] of [[u0 - 0.05, u0 + kx], [u1 - kx, u1 + 0.05]]) ik.ceiling(noSh('ceiling'), c0, zB, c1, zN, yf, { color: '#f4f1ea', stop: false }); }   // the flat ceiling carried over the dormer's low corners
      for (const du of [-2.1, -1.05, 0, 1.05, 2.1]) { const top = GB + ga * (1 - Math.abs(du) / gw); ik.box('metal', Q.uc + du - 0.035, GB, zF - 0.03, Q.uc + du + 0.035, top, zF + 0.01, { color: '#4a4038' }); }
      for (const dy of [0.95, 1.9]) { const hw = gw * (1 - dy / ga); ik.box('metal', Q.uc - hw, GB + dy - 0.035, zF - 0.03, Q.uc + hw, GB + dy + 0.035, zF + 0.01, { color: '#4a4038' }); }
      ik.box('paint', Q.uc - gw - 0.1, GB - 0.12, zF - 0.25, Q.uc + gw + 0.1, GB, zF + 0.02, { color: C.trim });
      face(noSh('plaster'), [Q.uc - 3.1, yk, zF], [Q.uc + 3.1, yk, zF], [Q.uc + gw, GB, zF], [Q.uc - gw, GB, zF], [0, 0, -1], '#f3ecdf');
    }
    slope(pt3(xa, yk, zS), pt3(near, yk, zS), pt3(near, yf, zS + D), pt3(xa, yf, zS + D));
    slope(pt3(far, yk, zS), pt3(xb, yk, zS), pt3(xb - s2 * D, yf, zS + D), pt3(far, yf, zS + D));
    ik.ceiling(noSh('ceiling'), Math.min(xa, xb - s2 * D), zS + D, Math.max(xa, xb - s2 * D), zN - D, yf, { color: '#f4f1ea' });

    // the lunette: half-round window, glazing bars, and a short barrel vault back into the roof
    {
      const LB = 13.52, LR = 3.0, zF = zS + 0.16, len = D + 0.2;
      ik.geo({ preset: 'plaster', side: 'double' }, new THREE.CylinderGeometry(LR + 0.05, LR + 0.05, len, 20, 1, true, -Math.PI / 2, Math.PI), Q.uc, LB, zF + len / 2, { rx: -Math.PI / 2, color: '#f3ecdf' });
      const half = []; for (let k = 0; k <= 16; k++) { const q = Math.PI * k / 16; half.push([Q.uc + LR * Math.cos(q), LB + LR * Math.sin(q)]); }
      for (let k = 0; k < 16; k++) ik.quad('window', [Q.uc, LB, zF - 0.02], [half[k][0], half[k][1], zF - 0.02], [half[k + 1][0], half[k + 1][1], zF - 0.02], [Q.uc, LB, zF - 0.02]);
      for (const du of [-2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25]) { const top = LB + Math.sqrt(LR * LR - du * du); ik.box('paint', Q.uc + du - 0.03, LB, zF - 0.01, Q.uc + du + 0.03, top, zF + 0.03, { color: C.trim }); }
      for (const dy of [1.05, 2.1]) { const hw = Math.sqrt(LR * LR - dy * dy); ik.box('paint', Q.uc - hw, LB + dy - 0.03, zF - 0.01, Q.uc + hw, LB + dy + 0.03, zF + 0.03, { color: C.trim }); }
      ik.box('paint', Q.uc - LR - 0.1, LB - 0.12, zF - 0.02, Q.uc + LR + 0.1, LB, zF + 0.25, { color: C.trim });
      // the end of the vault where it meets the flat ceiling
      const cap = []; for (let k = 0; k <= 16; k++) { const q = Math.PI * k / 16, y = LB + LR * Math.sin(q); cap.push([Q.uc + LR * Math.cos(q), Math.max(y, yf)]); }
      for (let k = 0; k < 16; k++) if (cap[k][1] > yf + 0.01 || cap[k + 1][1] > yf + 0.01) face(noSh('plaster'), [cap[k][0], yf, zF + len], [cap[k + 1][0], yf, zF + len], [cap[k + 1][0], cap[k + 1][1], zF + len], [cap[k][0], cap[k][1], zF + len], [0, 0, -1], '#f3ecdf');
    }
    // the columns: first floor and lower level 3 rows, upper floors 4 (one over the loggia)
    const cx = [sd * 32.2, sd * 40.45], czs = sd > 0 ? [13.3, 7.0, 0.7, -5.4] : [14.1, 7.8, 1.5, -4.6];
    for (const x of cx) for (const z of czs) {
      for (const [y0, y1] of [[F0, CEIL0], [0, CEIL1], [F2, F3 - 0.3], [F3, F4 - 0.3], [F4, FLAT4]]) {
        if (z < Q.zs1 + 0.5 && y0 < F2) continue;
        ik.cyl('plaster', x, y0, z, 0.27, 0.27, y1 - y0, { seg: 12, color: C.cream });
        ik.solidCircle(x, z, 0.32, y0, y1);
      }
    }
  }
  pavilionShell(1); pavilionShell(-1);

  // the party walls between the crescent and the pavilions (one thick wall per end, lower level to the roof), with the
  // passages on every floor
  {
    const holesW = [
      { a: 8.4, b: 10.4, y0: F0, y1: F0 + 2.4, door: true }, { a: 5.6, b: 8.0, y0: F0 + 0.9, y1: F0 + 2.4, glass: true, nv: 1, nh: 1 }, { a: 10.8, b: 13.0, y0: F0 + 0.9, y1: F0 + 2.4, glass: true, nv: 1, nh: 1 },
      { a: 7.4, b: 12.2, y0: 0, y1: 3.0, door: true }, { a: 13.85, b: 15.2, y0: 0, y1: 2.3, door: true },
      { a: ZB - 1.2, b: ZB + 1.2, y0: F2, y1: F2 + 3.0, door: true },
      { a: ZB - 0.9, b: ZB + 0.9, y0: F3, y1: F3 + 2.3, door: true }, { a: 10.6, b: 13.2, y0: F3, y1: F3 + 2.4, door: true },
      { a: 7.4, b: 11.8, y0: F4, y1: F4 + 2.6, door: true },
    ];
    const holesE = [
      { a: 7.4, b: 10.6, y0: F0, y1: F0 + 2.6, door: true }, { a: -1.4, b: 0.4, y0: F0, y1: F0 + 2.4, door: true },
      { a: ZB - 1.2, b: ZB + 1.2, y0: F2, y1: F2 + 3.0, door: true },
      { a: ZB - 0.9, b: ZB + 0.9, y0: F3, y1: F3 + 2.3, door: true }, { a: 10.6, b: 13.2, y0: F3, y1: F3 + 2.4, door: true },
      { a: 7.6, b: 11.4, y0: F4, y1: F4 + 2.6, door: true },
    ];
    run('plaster', [23.925, -4.75], [23.925, 19.6], F0, CEIL4, holesW, { color: C.cream, t: 0.85 });
    run('plaster', [-23.95, -4.75], [-23.95, 19.6], F0, CEIL4, holesE, { color: C.cream, t: 0.9 });
    // the pavilions' first-floor passage floors, the gallery and stack thresholds
    ik.floor('carpet', 23.5, 7.4, 24.35, 12.2, 0, { color: C.carpet });
    for (const sd of [1, -1]) {
      const a = Math.min(sd * XW, sd * 24.4), b = Math.max(sd * XW, sd * 24.4);
      ik.floor('carpet', a, 10.6, b, 13.2, F3, { color: '#4f6a63' });
      ik.floor('carpet', a, ZB - 0.9, b, ZB + 0.9, F3, { color: '#4f6a63' });
      ik.floor('carpet', a, sd > 0 ? 7.4 : 7.6, b, sd > 0 ? 11.8 : 11.4, F4, { color: '#6d6a74' });
    }
    ik.floor('carpet', 23.5, 8.4, 24.35, 10.4, F0, { color: '#5b6466' });
    ik.floor('carpet', -24.4, -1.4, -23.5, 10.6, F0, { color: '#5b6466' });
    ik.floor('terrazzo', 23.5, 13.85, 24.35, 15.2, 0, { color: '#d6d0c6' });
  }

  // ============================================================================================ LOWER LEVEL
  {
    const y = F0;
    // the crescent: floor, south wall (below grade), north side rooms, the two rows of columns, study tables
    for (const [x0, z0, x1, z1] of crescentRects) ik.floor('carpet', x0, z0, x1, z1, y, { color: '#5b6466' });
    ik.floor('carpet', -1.45, -4.7, 1.45, 0, y, { color: '#5b6466' });
    arcWall('plaster', RS - 0.15, -aS, aS, y, 0, [], { t: 0.3, color: '#ece5d6' });
    const aB0 = aX(-XS, 86.1), aB1 = aX(XS, 86.1);
    const llDoors = [];
    const dAt = (x, w) => { const a = aX(x, 86.1); return { s0: a - w / 2 / 86.1, s1: a + w / 2 / 86.1, y0: y, y1: y + 2.25, door: true }; };
    arcWall('plaster', 86.1, aB0, aB1, y, CEIL0 + 0.45, llDoors, { color: '#e8e2d4', t: 0.25 });
    const llNorth = (x, w, opt) => { const a = aX(x, 85.95), F = at(85.95, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI; doorPanel(F, -w / 2, w / 2, y, 2.2, opt); return F; };
    for (const x of [15.0, 11.2, -0.5, -5.5]) llNorth(x, 1.0, { color: '#b9a88e', mat: 'paint' });
    for (const x of [4.75, 7.25]) llNorth(x, 1.2, { color: '#8d9196', mat: 'steel', frame: '#6c7075' });
    for (const [x, lab] of [[-12.6, 'MEN'], [-15.3, 'WOMEN']]) { const F = llNorth(x, 1.0, { color: '#c2b49a', mat: 'paint' }); const [tx, tz] = pt(F, 0.8, 0.07); sign(lab, tx, y + 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
    void dAt;
    for (const r of [75.5, 82.0]) {
      const st = 3.7 / r;
      for (let k = -8; k < 8; k++) { const a = (k + 0.5) * st, [x, z] = P(r, a); if (Math.abs(x) > XW - 1.2) continue; ik.cyl('plaster', x, y, z, 0.27, 0.27, CEIL0 - y, { seg: 12, color: C.cream }); ik.solidCircle(x, z, 0.32, y, CEIL0); }
    }
    // study tables in curved rows (the floor map's lower-level study area)
    const llTable = (x, r, seats) => {
      const a = aX(x, r), F = at(r, a);
      ik.table(F.cx, F.cz, 1.6, 0.8, { y, ry: a, top: 'plastic', topColor: '#e3dccd', leg: 'metal', legColor: '#3a3c40' });
      for (const side of [-1, 1]) for (const l of seats > 2 ? [-0.4, 0.4] : [0]) { const [cx, cz] = pt(F, l, side * 0.66); ik.chair(cx, cz, side < 0 ? a : a + Math.PI, { y, mat: 'fabric', color: side < 0 ? '#3f6f8f' : '#7a3b48', leg: 'metal', legColor: '#2b2d30' }); }
      return F;
    };
    const LT = [];
    for (const [r, xs] of [[72.0, [-16, -11.5, -7, -2.5, 2.5, 7, 11.5, 16]], [78.8, [-17, -12.5, -8, -3.2, 3.2, 8, 12.5, 17]], [84.0, [-9, -3, 3, 9]]]) for (const x of xs) LT.push(llTable(x, r, 4));
    // vending machines and the microwave at the east end, a printer at the west end
    for (const [k, col] of [[0, '#b3221b'], [1, '#1d3c7a']]) { const z = 4.2 + k * 1.0; ik.box('plastic', -23.4, y, z, -22.6, y + 1.85, z + 0.92, { color: col }); ik.box('glow', -22.59, y + 0.6, z + 0.1, -22.585, y + 1.7, z + 0.6, { color: new THREE.Color('#cfe8ff').multiplyScalar(1.1) }); ik.solidBox(-23.4, z, -22.6, z + 0.92, y, y + 1.9); }
    sign('Vending', -22.55, y + 2.2, 4.95, { w: 0.9, h: 0.22, ry: -Math.PI / 2, bg: '#4a4f57', size: 0.6 });
    { const [mx, mz] = P(69.4, aX(-19.0, 69.4)); ik.box('wood', mx - 0.7, y, mz - 0.25, mx + 0.7, y + 0.9, mz + 0.35, { color: '#cdbfa8', collide: [y, y + 0.9] }); ik.box('metal', mx - 0.25, y + 0.9, mz - 0.15, mx + 0.25, y + 1.2, mz + 0.2, { color: '#d8d8d8' }); sign('Microwave', mx, y + 1.6, mz + 0.4, { w: 0.8, h: 0.16, bg: '#4a4f57', size: 0.6 }); }
    { const [px, pz] = P(70.0, aX(17.8, 70.0)); ik.box('plastic', px - 0.45, y, pz - 0.35, px + 0.45, y + 1.0, pz + 0.35, { color: '#e1b93a', collide: [y, y + 1.0] }); }
    // the IDEA Lab front on the west party wall (glass both sides of its doors) and the lab inside the west pavilion
    sign('', 23.45, y + 2.65, 9.4, { w: 2.2, h: 0.42, ry: -Math.PI / 2, bg: '#e8742a', lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.55}px system-ui, sans-serif`; g.fillText('IDEA Lab', W / 2, H * 0.52); } });
    {
      const x0 = 24.35, x1 = 37.0, z0 = -1.2, z1 = 13.2;
      run('plaster', [x1, z0 - 0.1], [x1, z1 + 0.1], y, CEIL0 + 0.45, [], { color: '#f2e2c8' });
      for (const z of [3.0, 9.5]) doorPanel(along([x1 - 0.16, z - 0.55], [x1 - 0.16, z + 0.55]), 0, 1.1, y, 2.2, { color: '#d9a066', lite: true });
      run('plaster', [x0, z1], [x1, z1], y, CEIL0 + 0.45, [], { color: '#f2e2c8' });
      run('plaster', [x0, z0], [x1, z0], y, CEIL0 + 0.45, [], { color: '#f2e2c8' });
      doorPanel(along([29.0, z1 - 0.16], [27.9, z1 - 0.16]), 0, 1.1, y, 2.2, { color: '#d9a066' });
      doorPanel(along([31.0, z0 + 0.16], [32.1, z0 + 0.16]), 0, 1.1, y, 2.2, { color: '#d9a066' });
      ik.floor('concrete', x0, z0, x1, z1, y + 0.004, { color: '#9da0a2', walk: false });
      // maker benches, stools, 3D printers on a bench along the north wall, a laser cutter, a pegboard wall
      for (const [bx, bz] of [[27.8, 2.2], [27.8, 5.5], [32.6, 2.2], [32.6, 5.5]]) {   // (clear of the column at 32.2, 7.0)
        ik.box('wood', bx - 1.5, y + 0.86, bz - 0.7, bx + 1.5, y + 0.92, bz + 0.7, { color: '#d8b98a' });
        ik.box('metal', bx - 1.4, y, bz - 0.6, bx + 1.4, y + 0.86, bz + 0.6, { color: '#4a4f57', skip: 'tb' });
        ik.solidBox(bx - 1.5, bz - 0.7, bx + 1.5, bz + 0.7, y, y + 0.92);
        for (const [sx, sz] of [[-0.9, -1.05], [0.9, -1.05], [-0.9, 1.05], [0.9, 1.05]]) ik.stool(bx + sx, bz + sz, { y, h: 0.68, color: '#2f3d4f' });
      }
      ik.box('wood', 25.0, y + 0.9, 11.9, 35.8, y + 0.95, 12.9, { color: '#d8b98a' }); ik.box('metal', 25.0, y, 11.95, 35.8, y + 0.9, 12.85, { color: '#4a4f57', skip: 'tb' }); ik.solidBox(25.0, 11.9, 35.8, 12.9, y, y + 1.0);
      for (let i = 0; i < 7; i++) { const px = 25.8 + i * 1.45; ik.box('plastic', px - 0.24, y + 0.95, 12.1, px + 0.24, y + 1.5, 12.7, { color: i % 2 ? '#2b2d30' : '#e6e6e2' }); ik.box('glow', px - 0.12, y + 1.08, 12.09, px + 0.12, y + 1.22, 12.095, { color: new THREE.Color(i % 3 ? '#ffb347' : '#7fd0ff').multiplyScalar(1.2) }); }
      ik.box('plastic', 35.0, y, 0.2, 36.7, y + 1.05, 1.6, { color: '#3b3d42', collide: [y, y + 1.05] }); ik.box('glass', 35.1, y + 1.05, 0.3, 36.6, y + 1.1, 1.5);
      ik.box('wood', 36.85, y + 0.9, 3.8, 36.9, y + 2.3, 8.4, { color: '#c9a77a' });
      sign('', 36.82, y + 1.6, 6.1, { w: 4.4, h: 1.3, ry: -Math.PI / 2, bg: null, lines: [''], draw: (g, W, H) => {
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) for (let j = 0; j < 12; j++) g.fillRect(W * (i + 0.5) / 40, H * (j + 0.5) / 12, 2, 2);
        const tools = ['#c0392b', '#2c3e50', '#f39c12', '#7f8c8d', '#27ae60', '#2980b9'];
        for (let i = 0; i < 18; i++) { g.fillStyle = tools[i % tools.length]; const x = W * (0.04 + i * 0.053), hh = H * (0.25 + (i * 37 % 30) / 100); g.fillRect(x, H * 0.12, W * 0.018, hh); }
      } });
      ik.light(30.5, y + 3.0, 6.0, { k: 6, dist: 13, color: '#fff3e0' });
      for (const [lx, lz] of [[26.5, 0.8], [30.5, 0.8], [34.5, 0.8], [26.5, 4.3], [30.5, 4.3], [34.5, 4.3], [26.5, 8.0], [30.5, 8.0], [34.5, 8.0], [26.5, 11.0], [30.5, 11.0], [34.5, 11.0]]) ik.lightPanel(lx, CEIL0, lz, 0.6, 1.2, { k: 3.0 });
      ik.npc(27.8 - 0.9, 2.2 - 1.05, { y, ry: 0, pose: 'sit', seed: 5101, look: { extra: 2, style: 1 }, name: 'IDEA Lab maker', say: ['Third try on this bracket. The first two printed beautifully, in the wrong units.', 'The IDEA Lab is open to every student. Bring an idea; the laser cutter is booked through Friday.'] });
      ik.spot('grainger-idea-lab', 30.2, 4.3, 'Look round the IDEA Lab', (g) => g.hud.toast('IDEA Lab', 'The makerspace under Grainger: 3D printers, a laser cutter, soldering benches and tools, open to students.', 4200), { y, r: 2.2 });
    }
    // the east pavilion: corridor to the CBTF, the SCIM Lab and the 3D Printing Lab (closed rooms, doors and signs)
    {
      const X = -24.4, XC = -37.7;
      ik.floor('carpet', XC, -1.6, X, 10.9, y + 0.004, { color: '#5b6466', walk: false });
      run('plaster', [X, 10.9], [XC - 0.1, 10.9], y, CEIL0 + 0.45, [], { color: '#e8e2d4' });
      run('plaster', [X, -1.6], [XC - 0.1, -1.6], y, CEIL0 + 0.45, [], { color: '#e8e2d4' });
      run('plaster', [XC, -1.7], [XC, 11.0], y, CEIL0 + 0.45, [{ a: 8.85, b: 10.55, y0: y, y1: y + 2.25, door: true }], { color: '#e8e2d4' });
      // SCIM Lab block
      run('plaster', [X - 0.3, 0.4], [-36.0, 0.4], y, CEIL0 + 0.45, [], { color: '#d6eadc' });
      run('plaster', [X - 0.3, 7.2], [-36.0, 7.2], y, CEIL0 + 0.45, [gw(-30.0, 3.6, y + 0.9, y + 2.2, 3, 1)], { color: '#d6eadc', side: -1 });
      run('plaster', [-36.0, 0.3], [-36.0, 7.3], y, CEIL0 + 0.45, [], { color: '#d6eadc' });
      run('plaster', [X - 0.3, 0.3], [X - 0.3, 7.3], y, CEIL0 + 0.45, [], { color: '#d6eadc' });
      doorPanel(along([-26.6, 7.36], [-25.5, 7.36]), 0, 1.1, y, 2.2, { color: '#cfd8d2', mat: 'paint', lite: true });
      sign('SCIM Lab', -28.6, y + 2.45, 7.37, { w: 1.6, h: 0.28, bg: '#2f8a5a', size: 0.6 });
      for (let i = 0; i < 4; i++) computer(-28.0 - i * 1.3, 6.1, 0, y, i);
      // 3D Printing Lab (window onto the corridor)
      doorPanel(along([-30.4, 10.74], [-31.5, 10.74]), 0, 1.1, y, 2.2, { color: '#d9a066', lite: true });
      sign('3D Printing Lab', -27.7, y + 2.45, 10.75, { w: 2.0, h: 0.28, ry: Math.PI, bg: '#e8742a', size: 0.55 });
      // the CBTF door and its signs
      sign('', XC + 0.08, y + 2.6, 9.7, { w: 2.2, h: 0.5, ry: Math.PI / 2, bg: '#6b5fb0', lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.42}px system-ui, sans-serif`; g.fillText('CBTF', W / 2, H * 0.36); g.font = `600 ${H * 0.22}px system-ui, sans-serif`; g.fillText('Computer-Based Testing Facility', W / 2, H * 0.76); } });
      sign('QUIET PLEASE · exams in progress', XC + 0.08, y + 1.45, 11.0, { w: 0.6, h: 0.42, ry: Math.PI / 2, bg: '#f4efe4', fg: '#b3221b', lines: ['QUIET', 'PLEASE', 'exams in progress'], size: 0.26 });
      ik.spot('grainger-cbtf', XC + 1.0, 9.7, 'Check in at the CBTF', (g) => g.hud.toast('Computer-Based Testing Facility', 'Exams on locked-down computers, booked in your own time slot. Phones in the locker, ID out, and breathe.', 4400), { y, r: 1.5 });
      for (const [lx, lz] of [[-27, 9.2], [-31, 9.2], [-35, 9.2], [-27, -0.6], [-31, -0.6], [-35, -0.6]]) ik.lightPanel(lx, CEIL0, lz, 1.2, 0.6, { k: 2.8 });
    }
    // light: troffers over the crescent, one point light; a student reading
    for (let x = -21.6; x <= 21.7; x += 3.6) for (let z = -2.8; z <= 15; z += 3.6) { const r = rOf(x, z); if (r < 70.2 || r > 85.5) continue; ik.lightPanel(x, CEIL0, z, 0.6, 1.2, { k: 2.8, color: '#fff4e2' }); }
    ik.light(0, y + 3.0, 8.5, { k: 6, dist: 16 });
    { const F = LT[3], [nx, nz] = pt(F, -0.4, -0.66); ik.npc(nx, nz, { y, ry: F.ry, pose: 'type', seed: 5207, look: { extra: 3, style: 0 }, name: 'Night owl', say: ['Down here nobody can see me eat. Do not tell the second floor.', 'CBTF exam in an hour. I am "reviewing", which means panicking near the testing center.'] }); }
  }

  // ============================================================================================ FIRST FLOOR, WEST PAVILION
  // the open study room (tables round the columns), Math Periodicals by the freight lift, and the North Entrance:
  // round recess, doors on its east side, vestibule, then the north-west stair hall's floor landing
  {
    const ux = 36.45, uz = 19.48, R = 2.6, RH = 3.2;      // the same radius and soffit height as the landmark's recess
    const rp = (q) => [ux + R * Math.sin(q), uz - R * Math.cos(q)];
    const d2r = Math.PI / 180;
    // the recess: cream curved wall with the doors at -72..-28 degrees (east side), concrete floor, cream ceiling
    strip('plaster', rp, -90 * d2r, 90 * d2r, 0, CEIL1, [{ s0: -72 * d2r, s1: -28 * d2r, y0: 0, y1: 2.35, door: true }], { color: '#f3dfb0', metric: (p, q) => Math.abs(q - p) * R, step: 0.5, t: 0.2 });
    { const A = rp(-72 * d2r), B = rp(-28 * d2r), F = along(A, B);
      fbox(F, 0, F.L, 2.35, 2.45, -0.1, 0.1, 'metal', C.bronze);
      for (const l of [0.02, F.L - 0.02]) fbox(F, l - 0.03, l + 0.03, 0, 2.4, -0.1, 0.1, 'metal', C.bronze);
      // the oak-and-glass doors, held open into the vestibule
      for (const [l, sg] of [[0.05, 1], [F.L - 0.05, -1]]) { const [hx, hz] = pt(F, l, -0.1); const ry = F.ry + sg * 1.2; ik.boxC('wood', hx + Math.cos(ry) * sg * 0.36, 0.02, hz - Math.sin(ry) * sg * 0.36, 0.72, 2.28, 0.05, { ry, color: '#c98f4e' }); }
    }
    const ring = []; for (let k = 0; k <= 12; k++) ring.push(rp((-90 + 15 * k) * d2r));
    ik.floorZone(ring, 0); ik.floorZone([[ux - R, uz], [ux + R, uz], [ux + R, uz + 1.2], [ux - R, uz + 1.2]], 0);
    for (let k = 0; k < 12; k++) { ik.quad('concrete', [ux, 0.006, uz], [ring[k + 1][0], 0.006, ring[k + 1][1]], [ring[k][0], 0.006, ring[k][1]], [ux, 0.006, uz], '#b9a68e'); ik.quad('paint', [ux, RH, uz], [ring[k][0], RH, ring[k][1]], [ring[k + 1][0], RH, ring[k + 1][1]], [ux, RH, uz], '#f3dfb0'); }
    ik.ceilZone(ring, RH);
    // outside the arch: the brick walk and the daylight of Springfield Avenue; the exit to the North Entrance
    ik.box('concrete', ux - R, -0.05, uz, ux + R, 0, uz + 1.3, { color: '#a5654c' });
    ik.quad('window', [ux + R + 0.6, 0, uz + 1.3], [ux - R - 0.6, 0, uz + 1.3], [ux - R - 0.6, 3.6, uz + 1.3], [ux + R + 0.6, 3.6, uz + 1.3]);
    ik.solidBox(ux - R - 0.6, uz + 1.15, ux + R + 0.6, uz + 1.6, 0, 3.5);
    ik.solidBox(ux - R - 0.6, uz - 0.1, ux - R + 0.02, uz + 1.6, 0, 3.5); ik.solidBox(ux + R - 0.02, uz - 0.1, ux + R + 0.6, uz + 1.6, 0, 3.5);
    ik.exit(ux, uz + 0.55, { r: 1.7, door: 1 });
    ik.spot('grainger-north', 33.2, 16.4, 'North Entrance', (g) => g.hud.toast('North Entrance', 'Added after the library opened, for everyone coming from Springfield Avenue and the north side of campus.', 4000), { r: 1.4 });
    // the vestibule: terrazzo, the angled wall, the doors into the stair hall
    { // terrazzo up to the angled wall and the curve of the recess (a fan from inside the vestibule)
      const qz = Math.acos((uz - 19.2) / R), poly = [[24.35, 13.45], [32.3, 13.45], [34.3, 15.6]];
      for (let k = 0; k <= 8; k++) poly.push(rp((-20 - (qz * 180 / Math.PI - 20) * k / 8) * d2r));
      poly.push([24.35, 19.2]);
      const c = [28.5, 0.005, 16.3];
      for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length]; face('terrazzo', c, [a[0], 0.005, a[1]], [b[0], 0.005, b[1]], [b[0], 0.005, b[1]], [0, 1, 0], '#d8d0c2'); }
    }
    run('plaster', [24.35, 13.45], [32.3, 13.45], 0, CEIL1, [], { color: C.wall1, t: 0.2 });
    lineWall('plaster', [32.3, 13.45], [34.3, 15.6], 0, CEIL1, [], { color: C.wall1, t: 0.2 });
    lineWall('plaster', [34.3, 15.6], rp(-20 * d2r), 0, CEIL1, [], { color: C.wall1, t: 0.2 });
    ik.box('matte', 31.0, 0.005, 15.2, 33.6, 0.015, 17.6, { color: '#2a2b2e' });
    sign('', 24.42, 2.55, 16.6, { w: 3.6, h: 0.5, ry: Math.PI / 2, bg: '#5a3a22', lines: [''], draw: (g, W, H) => { g.fillStyle = '#e9cf8f'; g.textAlign = 'center'; fit(g, 'Grainger Engineering Library', W * 0.92, H * 0.42, 'Georgia, "Times New Roman", serif', 600); g.fillText('Grainger Engineering Library', W / 2, H * 0.42); g.font = `500 ${H * 0.22}px Georgia, serif`; g.fillText('INFORMATION CENTER', W / 2, H * 0.8); } });
    ik.boxC('metal', 30.0, 0, 18.3, 0.05, 1.2, 0.05, { color: '#2b2d30' }); ik.boxC('metal', 30.0, 0, 18.3, 0.4, 0.03, 0.3, { color: '#2b2d30' });
    sign('', 30.0, 1.45, 18.27, { w: 0.62, h: 0.8, ry: Math.PI, bg: C.navy, lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.09}px system-ui, sans-serif`; g.fillText('WELCOME', W / 2, H * 0.12); g.fillStyle = C.orange; g.fillRect(W * 0.1, H * 0.2, W * 0.8, H * 0.02); g.fillStyle = '#fff'; g.font = `600 ${H * 0.062}px system-ui, sans-serif`; ['Circulation  →', 'Stairs to all floors  →', 'Espresso Royale  →', 'Study room  ↓'].forEach((t, i) => g.fillText(t, W / 2, H * (0.36 + i * 0.13))); } });
    for (const [lx, lz] of [[26.5, 16.3], [29.5, 16.3], [32.5, 17.6]]) ik.lightPanel(lx, CEIL1, lz, 1.2, 0.6, { k: 3.0 });
    // the study room
    const tbl = (x, z, ry) => {
      ik.table(x, z, 1.8, 0.9, { ry, top: 'wood', topColor: C.cherry2, leg: 'wood', legColor: C.cherryDk });
      const c = Math.cos(ry), s = Math.sin(ry);
      for (const sdz of [-1, 1]) for (const l of [-0.45, 0.45]) ik.chair(x + l * c + sdz * 0.72 * s, z - l * s + sdz * 0.72 * c, sdz < 0 ? ry : ry + Math.PI, { mat: 'wood', color: C.cherry, leg: 'wood', legColor: C.cherryDk });
    };
    for (const x of [27.6, 30.6, 34.0, 38.6, 42.4, 45.6]) for (const z of [-4.5, -1.3, 2.4, 5.4, 9.2]) { if (x < 29 && z > 8) continue; tbl(x, z, Math.PI / 2); }
    for (const z of [11.6, 16.3]) for (const x of [41.0, 45.0]) tbl(x, z, 0);
    // Math Periodicals by the freight lift on the crescent side of the party wall
    bookcase(23.2, 3.9, 2.2, -Math.PI / 2, { h: 1.9 });
    sign('Math Periodicals', 23.25, 2.15, 3.9, { w: 1.5, h: 0.22, ry: -Math.PI / 2, bg: '#6fc3d1', fg: '#13294b', size: 0.6 });
    for (let x = 26.0; x < 48; x += 3.6) for (let z = -5.0; z < 13; z += 3.4) ik.lightPanel(x, CEIL1, z, 0.6, 1.2, { k: 2.8, color: '#fff4e2' });
    ik.light(36.5, 2.9, 4.0, { k: 5, dist: 14 });
  }

  // ============================================================================================ SECOND FLOOR: WEST AND EAST GALLERIES
  // quiet study: the red diamond carpet, rows of cherry tables with brass lamps round the columns, carrels on the
  // walls, a pair of reference ranges in the West Gallery (the 'grainger-stacks' hook)
  {
    const y = F2;
    const lamp = (x, z) => { ik.cyl('chrome', x, y + 0.75, z, 0.06, 0.07, 0.02, { seg: 8, color: '#d9d4c4' }); ik.cyl('chrome', x, y + 0.77, z, 0.01, 0.01, 0.3, { seg: 4, color: '#d9d4c4' }); ik.cyl('glow', x, y + 1.0, z, 0.09, 0.15, 0.17, { seg: 10, open: true, color: new THREE.Color('#f6e2b8').multiplyScalar(1.25) }); };
    const gTable = (x, z, ry, seed) => {
      const F = { cx: x, cz: z, ux: Math.cos(ry), uz: -Math.sin(ry), nx: Math.sin(ry), nz: Math.cos(ry), ry };
      fbox(F, -1.25, 1.25, y + 0.7, y + 0.75, -0.55, 0.55, 'wood', C.cherry2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) fbox(F, sx * 1.12 - 0.04, sx * 1.12 + 0.04, y, y + 0.7, sz * 0.42 - 0.04, sz * 0.42 + 0.04, 'wood', C.cherry, { skip: 'tb' });
      ik.solid([pt(F, -1.25, -0.55), pt(F, 1.25, -0.55), pt(F, 1.25, 0.55), pt(F, -1.25, 0.55)], y, y + 0.75);
      let k = seed;
      for (const sd of [-1, 1]) for (const l of [-0.6, 0.6]) { k = (k * 16807) % 2147483647; const [cx, cz] = pt(F, l, sd * 0.8); ik.chair(cx, cz, sd < 0 ? ry : ry + Math.PI, { y, mat: 'fabric', color: k % 2 ? C.teal : C.burg, leg: 'wood', legColor: C.cherry }); }
      const [lx, lz] = pt(F, 0, 0); lamp(lx, lz);
    };
    for (const sd of [1, -1]) {
      const Q = PV[sd], X0 = Math.min(Q.xi, Q.xo), X1 = Math.max(Q.xi, Q.xo);
      const rug = ik.text('', (X0 + X1) / 2, y + 0.008, (Q.zsU + Q.zn) / 2, { w: X1 - X0, h: Q.zn - Q.zsU, bg: C.red, lines: [''], px: 128, draw: (g, W, H) => {
        g.strokeStyle = '#d9c4b0'; g.lineWidth = Math.max(2, W * 0.035);
        g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W, H / 2); g.lineTo(W / 2, H); g.lineTo(0, H / 2); g.closePath(); g.stroke();
        g.lineWidth = Math.max(1, W * 0.012); g.beginPath(); g.moveTo(W / 2, H * 0.12); g.lineTo(W * 0.88, H / 2); g.lineTo(W / 2, H * 0.88); g.lineTo(W * 0.12, H / 2); g.closePath(); g.stroke();
      } });
      rug.rotation.set(-Math.PI / 2, 0, 0); rug.material.roughness = 1;
      const map = rug.material.map; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set((X1 - X0) / 1.1, (Q.zn - Q.zsU) / 1.1); map.needsUpdate = true;
      // carrels along the outer wall, between the windows
      for (const z of (sd > 0 ? [-10.4, -6.0, -3.6, 3.7, 5.2, 11.3, 12.8, 17.6] : [-9.6, -5.2, -2.8, 4.6, 6.1, 12.2, 13.7, 18.5])) carrel(Q.xo - sd * 0.42, z, sd > 0 ? Math.PI / 2 : -Math.PI / 2, y, (Math.abs(Math.round(z * 3)) % 2) ? C.burg : '#3d5f9a');
      // two columns of tables between the column rows
      for (const x of [sd * 28.6, sd * 36.3, sd * 44.0]) for (const z of (sd > 0 ? [-9.2, -2.3, 4.0, 10.4, 16.2] : [-8.4, -1.5, 4.8, 11.2, 17.0])) {
        if (sd > 0 && Math.abs(x - 28.6) < 0.1 && z > 6 && z < 12) continue;            // the reference ranges stand here
        if (sd > 0 && Math.abs(x - 28.6) < 0.1 && Math.abs(z - 4.0) < 0.1) continue;      // the doorway
        if (sd < 0 && Math.abs(x + 28.6) < 0.1 && Math.abs(z - 4.8) < 0.1) continue;
        gTable(x, z, Math.PI / 2, Math.round(Math.abs(x * 7 + z * 13)) + 3);
      }
      for (let x = X0 + 2.0; x < X1 - 1; x += 3.6) for (let z = Q.zsU + 1.6; z < Q.zn - 1; z += 3.6) ik.lightPanel(x, F3 - 0.3, z, 0.6, 1.2, { k: 2.8, color: '#fff4e2' });
    }
    // the West Gallery's reference ranges (the 'grainger-stacks' hook stays where it was)
    for (const zc of [7.3, 9.6]) bookcase(29.9, zc, 4.4, 0, { y, h: 2.1, both: true, d: 0.5 });
    for (const zc of [7.3, 9.6]) for (const xe of [27.62, 32.18]) { ik.box('wood', xe - 0.06, y, zc - 0.3, xe + 0.06, y + 2.2, zc + 0.3, { color: C.cherry2 }); }
    ik.npc(PV[1].xo - 0.42 - 0.55, 11.3, { y, ry: Math.PI / 2, pose: 'type', seed: 4103, look: { extra: 3, style: 4 }, name: 'Carrel regular', say: ['This carrel has been mine since August. The library does not know that.'] });
    ik.spot('grainger-stacks', 29.9, 8.45, 'Browse the stacks', (g) => g.hud.toast('The stacks', 'Engineering standards, handbooks and proceedings. Most of the print collection lives upstairs on the third floor.', 4200), { y, r: 1.8 });
    ik.spot('grainger-gallery', 0.4, 6.8, 'Take in the Grand Gallery', (g) => g.hud.toast('Grand Gallery', 'Quiet study under the chandeliers: the most beautiful room to cram in on campus, and the quietest.', 4200), { y, r: 2.0 });
  }

  // ============================================================================================ THIRD FLOOR: STACKS
  {
    const y = F3;
    for (const sd of [1, -1]) {
      const Q = PV[sd], X0 = Math.min(Q.xi, Q.xo), X1 = Math.max(Q.xi, Q.xo);
      ik.floor('carpet', X0, Q.zsU, X1, Q.zn, y + 0.004, { color: '#4f6a63', walk: false });
      // ranges running east-west, a cross aisle, compact shelving along the outer wall
      const xr0 = sd > 0 ? 27.4 : -27.0, xr1 = sd > 0 ? 39.6 : -39.4;
      const zs = sd > 0 ? [-9.4, -7.6, -5.8, -4.0, -2.2, -0.4, 1.4, 3.2, 5.0, 6.8] : [-8.6, -6.8, -5.0, -3.2, -1.4, 0.4, 2.2, 4.0, 5.8, 7.6, 9.4, 11.2, 13.0, 14.8];
      for (const z of zs) {
        for (const [a, b] of [[xr0, sd * 31.6], [sd * 32.8, xr1]]) bookcase((a + b) / 2, z, Math.abs(b - a), 0, { y, h: 2.2, both: true, d: 0.5, frame: '#c9c4b8', frameMat: 'matte' });
      }
      // compact (mobile) shelving: closed ranges in beige steel on rails along the outer wall
      const xc0 = sd > 0 ? 42.8 : -41.2, xc1 = sd > 0 ? 48.3 : -48.0;
      for (let z = Q.zsU + 0.6; z < Q.zn - 2.4; z += 1.05) { ik.box('matte', Math.min(xc0, xc1), y, z, Math.max(xc0, xc1), y + 2.25, z + 0.95, { color: '#d9d2c2' }); ik.box('steel', (sd > 0 ? xc0 - 0.05 : xc0), y + 1.0, z + 0.4, (sd > 0 ? xc0 : xc0 + 0.05), y + 1.15, z + 0.55, { color: '#4a4f57' }); }
      ik.solidBox(Math.min(xc0, xc1), Q.zsU + 0.6, Math.max(xc0, xc1), Q.zn - 2.4, y, y + 2.3);
      sign('', (xr0 + xr1) / 2, y + 2.6, zs[zs.length - 1] + 1.0, { w: 2.4, h: 0.5, bg: C.navy, lines: [''], draw: (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `600 ${H * 0.26}px system-ui, sans-serif`; g.fillText('Call Numbers', W / 2, H * 0.3); g.font = `800 ${H * 0.4}px system-ui, sans-serif`; g.fillText(sd > 0 ? '621 – 999' : '001 – 620', W / 2, H * 0.72); } });
      for (let x = X0 + 2.0; x < X1 - 1; x += 3.6) for (let z = Q.zsU + 1.6; z < Q.zn - 1; z += 3.6) ik.lightPanel(x, F4 - 0.3, z, 0.6, 1.2, { k: 2.6, color: '#fff4e2' });
    }
    // west: Engineering Documents / Standards (a reading area with low shelving and two tables)
    for (const x of [30.0, 34.6]) { bookcase(x, 15.6, 4.0, 0, { y, h: 1.4, both: true, d: 0.5 }); }
    for (const x of [29.6, 34.6]) { ik.table(x, 11.4, 1.8, 0.9, { y, top: 'wood', topColor: C.cherry2, leg: 'wood', legColor: C.cherryDk }); for (const sz of [-1, 1]) for (const l of [-0.45, 0.45]) ik.chair(x + l, 11.4 + sz * 0.72, sz < 0 ? 0 : Math.PI, { y, mat: 'fabric', color: sz < 0 ? C.teal : C.burg, leg: 'wood', legColor: C.cherry }); }
    sign('', 32.3, y + 2.6, 17.2, { w: 2.6, h: 0.56, ry: Math.PI, bg: '#e8742a', lines: ['Engineering Documents', 'Standards'], size: 0.36 });
    ik.spot('grainger-third-stacks', 33.6, 2.3, 'Browse the third-floor stacks', (g) => g.hud.toast('Third-floor stacks', 'Call numbers 621 to 999 on this side, 001 to 620 across the gallery. Somewhere in here is the textbook you did not buy.', 4400), { y, r: 2.0 });
    // the walkway's carrels along the north wall (UIHistories photo: cherry carrels, burgundy chairs, patterned carpet)
    for (const x of [15.2, 9.0, 6.0, 0.6, -3.6, -8.4, -11.4, -16.6]) { const a = aX(x, 85.3), F = at(85.3, a); carrel(F.cx, F.cz, a, y, C.burg); }
    { const a = aX(-3.6, 85.3), F = at(84.75, a); ik.npc(F.cx, F.cz, { y, ry: a, pose: 'type', seed: 6113, look: { extra: 1, style: 3 }, name: 'Thesis writer', say: ['Third floor, third year, chapter three. The balcony is where I go to stare at the chandeliers.'] }); }
  }

  // ============================================================================================ FOURTH FLOOR
  {
    const y = F4, COL4 = '#6d6a74';
    // the crescent floor (not over the stair halls), the band wall with its rooms, the closed blocks at the ends
    for (const [x0, z0, x1, z1] of [[-XS, -4.7, XS, 22.6], [XS, -4.7, XW, ZC], [-XW, -4.7, -XS, ZC]]) { ik.floor(noSh('carpet'), x0, z0, x1, z1, y, { thick: 0.3, color: COL4 }); ik.ceiling('ceiling', x0, z0, x1, z1, CEIL4, { color: '#f4f1ea' }); }
    arcWall('plaster', 86.1, aX(-XS, 86.1), aX(XS, 86.1), y, CEIL4, [], { color: C.cream, t: 0.25 });
    const n4 = (x, w, opt) => { const a = aX(x, 85.95), F = at(85.95, a); F.ux = -F.ux; F.uz = -F.uz; F.nx = -F.nx; F.nz = -F.nz; F.ry += Math.PI; doorPanel(F, -w / 2, w / 2, y, 2.3, opt); return F; };
    const plate = (F, l, str, lines, bg) => { const [tx, tz] = pt(F, l, 0.06); sign(str, tx, y + 1.6, tz, { w: 1.1, h: 0.36, ry: F.ry, bg, lines, size: 0.34 }); };
    { const F = n4(13.0, 1.8, { double: true, lite: true }); plate(F, 1.45, '429', ['429', 'CARE'], '#2f8a5a'); }
    for (const x of [4.75, 7.25]) n4(x, 1.2, { color: '#8d9196', mat: 'steel', frame: '#6c7075' });
    { const F = n4(-2.0, 1.8, { double: true, lite: true }); plate(F, 1.45, '433', ['433', 'CARE'], '#2f8a5a'); }
    { const F = n4(-9.0, 1.0, { lite: true }); plate(F, 1.05, '435', ['435', 'Family Study Room'], '#c2477a'); }
    for (const [x, lab] of [[-11.6, 'WOMEN'], [-14.2, 'MEN']]) { const F = n4(x, 1.0, { color: '#c2b49a', mat: 'paint' }); const [tx, tz] = pt(F, 0.8, 0.07); sign(lab, tx, y + 1.6, tz, { w: 0.42, h: 0.16, ry: F.ry, bg: '#2b2d30', size: 0.6 }); }
    for (const sd of [1, -1]) {
      const a = sd * 19.6, b = sd * XW;
      run('plaster', [a, -0.2], [a, 6.6], y, CEIL4, [], { color: '#cfc8bb', t: 0.25 });
      run('plaster', [a, 6.6], [b, 6.6], y, CEIL4, [], { color: '#cfc8bb', t: 0.25 });
      lineWall('plaster', [a, -0.2], [b, -0.2 - 0.2], y, CEIL4, [], { color: '#cfc8bb', t: 0.25 });
    }
    // Lactation Room 442 by the south wall at the east end
    { const xa = -16.6, xb = -19.4, za = P(69.0, aX(xa, 69.0))[1], zb = 1.4;
      run('plaster', [xa, za], [xa, zb], y, CEIL4, [], { color: '#f0d8de', t: 0.15 }); run('plaster', [xa, zb], [xb, zb], y, CEIL4, [], { color: '#f0d8de', t: 0.15 });
      doorPanel(along([xa - 1.4, zb + 0.1], [xa - 0.4, zb + 0.1]), 0, 1.0, y, 2.2, { color: '#e8c9d0', mat: 'paint' });
      sign('442', xa - 1.7, y + 1.6, zb + 0.09, { w: 0.6, h: 0.3, bg: '#d16a8a', lines: ['442', 'Lactation Room'], size: 0.36 }); }
    // the south knee wall, the skylight band in the roof slope (bronze bars), and the slope up to the flat ceiling
    arcWall('plaster', RS - 0.15, -aS, aS, y, KNEE + 0.1, [], { t: 0.3, color: C.cream });
    {
      const A = steps(-aS, aS, RS, 1.25), r1 = RS - 0.15, r2 = 71.2, r3 = 72.4, y1 = KNEE + 0.1, y2 = 14.6;
      const p3 = (r, a, yy) => { const [x, z] = P(r, a); return [x, yy, z]; };
      for (let k = 0; k < A.length - 1; k++) {
        const a0 = A[k], a1 = A[k + 1];
        face('window', p3(r1, a0, y1), p3(r1, a1, y1), p3(r2, a1, y2), p3(r2, a0, y2), [0, -1, 0]);
        face(noSh('plaster'), p3(r2, a0, y2), p3(r2, a1, y2), p3(r3, a1, CEIL4), p3(r3, a0, CEIL4), [0, -1, 0], '#f3ecdf');
        const q0 = p3(r1 + 0.02, a0, y1 - 0.02), q1 = p3(r2 + 0.02, a0, y2 - 0.02);
        ik.tube('metal', q0, q1, 0.03, 4);
      }
      for (const [rr, yy] of [[r1, y1], [r2, y2]]) for (let k = 0; k < A.length - 1; k++) { const p = P(rr, A[k]), q = P(rr, A[k + 1]); ik.tube('metal', [p[0], yy - 0.03, p[1]], [q[0], yy - 0.03, q[1]], 0.04, 4); }
    }
    // columns (the gallery's beam lines carried up), tables in curved rows, the EWS lab in the east half
    for (const r of [75.2, 81.3]) { const st = 3.7 / r; for (let k = -8; k < 8; k++) { const a = (k + 0.5) * st, [x, z] = P(r, a); if (Math.abs(x) > 18.8) continue; ik.cyl('plaster', x, y, z, 0.26, 0.26, CEIL4 - y, { seg: 12, color: C.cream }); ik.solidCircle(x, z, 0.31, y, CEIL4); } }
    const t4 = (x, r) => { const a = aX(x, r), F = at(r, a); ik.table(F.cx, F.cz, 1.6, 0.8, { y, ry: a, top: 'wood', topColor: '#d9b98a', leg: 'metal', legColor: '#3a3c40' }); for (const sdz of [-1, 1]) for (const l of [-0.4, 0.4]) { const [cx, cz] = pt(F, l, sdz * 0.66); ik.chair(cx, cz, sdz < 0 ? a : a + Math.PI, { y, mat: 'fabric', color: sdz < 0 ? '#e8742a' : '#3f6f8f', leg: 'metal', legColor: '#2b2d30' }); } return F; };
    const T4 = [];
    for (const [r, xs] of [[71.9, [-14.5, -10, -5.5, -1, 3.5, 8, 12.5, 16.5]], [78.2, [1.2, 5.8, 10.4, 15.0]], [84.0, [-4, 1, 6, 11, 15.5]]]) for (const x of xs) T4.push(t4(x, r));
    {
      // EWS: glass walls on the arc (r 74 .. 80.4), x -3.4 .. -18.4
      const rA = 74.0, rB = 80.4, aA = aX(-3.4, rA), aB = aX(-18.4, rA), aA2 = aX(-3.4, rB), aB2 = aX(-18.4, rB);
      arcWall('glass', rA, aB, aA, y, y + 2.6, [{ s0: aX(-6.2, rA), s1: aX(-4.8, rA), y0: y, y1: y + 2.3, door: true }], { t: 0.04 });
      arcWall('glass', rB, aB2, aA2, y, y + 2.6, [], { t: 0.04 });
      lineWall('glass', P(rA, aA), P(rB, aA2), y, y + 2.6, [], { t: 0.04 });
      lineWall('glass', P(rA, aB), P(rB, aB2), y, y + 2.6, [], { t: 0.04 });
      for (const rr of [rA, rB]) { const A = steps(rr === rA ? aB : aB2, rr === rA ? aA : aA2, rr, 2.0); for (let k = 0; k < A.length - 1; k++) { const p = P(rr, A[k]), q = P(rr, A[k + 1]); ik.tube('metal', [p[0], y + 2.6, p[1]], [q[0], y + 2.6, q[1]], 0.035, 4); ik.tube('metal', [p[0], y, p[1]], [p[0], y + 2.6, p[1]], 0.025, 4); } }
      let i = 0;
      for (const r of [75.6, 78.8]) for (let x = -8.0; x > -18; x -= 1.62) { const a = aX(x, r), [cx, cz] = P(r, a); computer(cx, cz, a, y, i, i % 5 === 2); i++; }
      { const F = at(rA - 0.06, aX(-9.0, rA)); sign('', F.cx, y + 2.25, F.cz, { w: 2.4, h: 0.5, ry: F.ry + Math.PI, bg: '#3b78c4', lines: ['EWS Computer Lab', 'Engineering Students Only'], size: 0.36 }); }
    }
    for (let x = -21.6; x <= 21.7; x += 3.6) for (let z = -1.0; z <= 13; z += 3.6) { const r = rOf(x, z); if (r < 72.8 || r > 85.4) continue; ik.lightPanel(x, CEIL4, z, 0.6, 1.2, { k: 2.8, color: '#fff4e2' }); }
    ik.light(4.0, y + 2.8, 9.5, { k: 6, dist: 16 });
    // the west pavilion: CARE 401-404, the Tutoring & Peer Advising Center, group study 405-415, open study
    {
      const room = (x0, z0, x1, z1, door, label, lines, bg) => {      // door: [side 'n'|'s'|'e'|'w', at]; drawn on the outside face
        for (const [p, q] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) run('plaster', p, q, y, KNEE + 0.4, [], { color: '#efe7d8', t: 0.15 });
        if (!door) return;
        const [k, c] = door, e = 0.08;
        const F = k === 's' ? along([c + 0.5, z0 - e], [c - 0.5, z0 - e]) : k === 'n' ? along([c - 0.5, z1 + e], [c + 0.5, z1 + e]) : k === 'w' ? along([x0 - e, c - 0.5], [x0 - e, c + 0.5]) : along([x1 + e, c + 0.5], [x1 + e, c - 0.5]);
        doorPanel(F, 0, 1.0, y, 2.2, { lite: true, color: '#d6b48a' });
        const [tx, tz] = pt(F, 1.45, 0.06); sign(label, tx, y + 1.6, tz, { w: 0.62, h: 0.34, ry: F.ry, bg, lines, size: lines ? 0.34 : 0.5 });
      };
      const W = PV[1], care = '#2f8a5a', grp = '#c9962a';
      room(40.35, 13.5, 47.4, W.zn, ['s', 43.9], '401', ['401', 'CARE'], care);
      room(28.5, 13.5, 32.1, W.zn, ['s', 30.3], '402', ['402', 'CARE'], care);
      room(44.1, 9.3, W.xo, 13.5, ['w', 11.4], '403', ['403', 'CARE'], care);
      room(W.xi, 11.9, 28.4, W.zn, ['e', 12.8], '404', ['404', 'CARE'], care);
      room(44.1, 7.2, W.xo, 9.3, ['w', 8.25], '405', ['405'], grp);
      room(44.1, 4.0, W.xo, 7.0, ['w', 5.5], '407', ['407'], grp);
      room(44.1, 1.0, W.xo, 3.8, ['w', 2.4], '409', ['409'], grp);
      room(44.1, -4.0, W.xo, 0.8, ['w', -1.6], '411', ['411'], grp);
      room(44.1, -9.4, W.xo, -4.2, ['w', -6.8], '413', ['413'], grp);
      room(40.35, W.zsU, 44.0, -5.7, ['n', 42.2], '415', ['415'], grp);
      room(W.xi, 3.9, 28.4, 7.0, ['e', 5.45], '408', ['408'], grp);
      room(W.xi, 0.8, 28.4, 3.8, ['e', 2.3], '410', ['410'], grp);
      room(W.xi, W.zsU, 28.4, -1.3, ['e', -4.2], '412', ['412'], grp);
      room(28.5, W.zsU, 32.1, -5.7, ['n', 30.3], '414', ['414'], grp);
      // the Tutoring & Peer Advising Center: glass front
      run('glass', [32.2, 13.5], [40.3, 13.5], y, y + 2.6, [{ a: 35.6, b: 37.0, y0: y, y1: y + 2.3, door: true }], { t: 0.04 });
      sign('', 36.3, y + 2.85, 13.44, { w: 3.0, h: 0.42, ry: Math.PI, bg: '#3b78c4', lines: ['Tutoring & Peer Advising Center'], size: 0.5 });
      { const x = 33.3, z = 15.4; ik.table(x, z, 1.6, 0.9, { y, top: 'wood', topColor: '#d9b98a' }); for (const sz of [-1, 1]) for (const l of [-0.4, 0.4]) ik.chair(x + l, z + sz * 0.7, sz < 0 ? 0 : Math.PI, { y, mat: 'fabric', color: '#3f6f8f' }); }
      // under the gable window (photo "Study Spaces"): a long cherry study table running toward the glass, a tall
      // panelled divider down its middle, Windsor chairs on both sides
      {
        const x = 36.45, z0 = 14.7, z1 = 18.5, zc = (z0 + z1) / 2;
        ik.table(x, zc, 1.3, z1 - z0, { y, top: 'wood', topColor: C.cherry2, leg: 'wood', legColor: C.cherryDk });
        ik.box('wood', x - 0.03, y + 0.76, z0 + 0.15, x + 0.03, y + 1.62, z1 - 0.15, { color: C.cherry });
        for (let zz = z0 + 0.15; zz < z1 - 0.2; zz += 0.9) for (const sx of [-1, 1]) ik.box('wood', sx > 0 ? x + 0.03 : x - 0.045, y + 0.86, zz + 0.08, sx > 0 ? x + 0.045 : x - 0.03, y + 1.52, zz + 0.82, { color: C.cherryDk });
        ik.box('wood', x - 0.06, y + 1.62, z0 + 0.12, x + 0.06, y + 1.66, z1 - 0.12, { color: C.cherryDk });
        for (const zz of [15.3, 16.6, 17.9]) for (const sx of [-1, 1]) ik.chair(x + sx * 1.05, zz, sx > 0 ? -Math.PI / 2 : Math.PI / 2, { y, mat: 'wood', color: C.cherry, leg: 'wood', legColor: C.cherry });
      }
      // open study in the middle
      for (const x of [34.0, 38.6]) for (const z of [9.6, 4.2, -1.6, -8.4]) { ik.table(x, z, 1.6, 0.8, { y, top: 'wood', topColor: '#d9b98a', leg: 'metal', legColor: '#3a3c40' }); for (const sz of [-1, 1]) for (const l of [-0.4, 0.4]) ik.chair(x + l, z + sz * 0.66, sz < 0 ? 0 : Math.PI, { y, mat: 'fabric', color: sz < 0 ? '#e8742a' : '#3f6f8f' }); }
      { ik.npc(34.0 - 0.4, 9.6 - 0.66, { y, ry: 0, pose: 'type', seed: 7211, look: { extra: 0, style: 2 }, name: 'CARE tutor', say: ['CARE drop-in tutoring: physics, math, chemistry, CS. Pull up a chair, show me where it went wrong.', 'Office hours are full? We are not. Fourth floor, every weekday.'] }); }
      ik.spot('grainger-care', 36.3, 12.6, 'CARE: drop-in tutoring', (g) => g.hud.toast('CARE', 'The Center for Academic Resources in Engineering: free drop-in tutoring and study groups on Grainger\'s fourth floor.', 4400), { y, r: 1.8 });
      for (const [lx, lz] of [[34, 7], [38.6, 7], [34, 1.2], [38.6, 1.2], [34, -5], [38.6, -5], [36.3, 11.2]]) ik.lightPanel(lx, FLAT4, lz, 0.6, 1.2, { k: 2.8 });
    }
    // the east pavilion: EWS lab (glass front) and Undergraduate Engineering Advising
    {
      const E = PV[-1];
      run('plaster', [E.xi, 12.6], [-41.4, 12.6], y, KNEE + 0.4, [{ a: -33.4, b: -31.6, y0: y + 0.3, y1: y + 2.4, glass: true, nv: 1, nh: 1 }], { color: '#e6dcef', t: 0.15, side: 1 });
      doorPanel(along([-33.95, 12.5], [-35.85, 12.5]), 0, 1.9, y, 2.25, { double: true, lite: true, color: '#d6b48a' });
      sign('', -33.0, y + 2.75, 12.5, { w: 3.6, h: 0.42, ry: Math.PI, bg: '#7d4fb0', lines: ['Undergraduate Engineering Advising'], size: 0.5 });
      run('plaster', [-41.4, 12.6], [-41.4, E.zsU], y, KNEE + 0.4, [], { color: '#e6dcef', t: 0.15 });
      doorPanel(along([-41.3, 10.0], [-41.3, 9.0]), 0, 1.0, y, 2.2, { color: '#d6b48a', lite: true });
      run('glass', [-26.4, 7.3], [-41.3, 7.3], y, y + 2.6, [{ a: -29.6, b: -28.2, y0: y, y1: y + 2.3, door: true }], { t: 0.04 });
      run('glass', [-26.4, 7.3], [-26.4, E.zsU], y, y + 2.6, [], { t: 0.04 });
      sign('', -33.8, y + 2.85, 7.26, { w: 2.6, h: 0.5, ry: Math.PI, bg: '#3b78c4', lines: ['EWS Computer Lab', 'Engineering Students Only'], size: 0.36 });
      for (const [px, pz] of [[-30.4, 2.0], [-36.0, -3.6]]) for (let k = 0; k < 4; k++) { const ry = k * Math.PI / 2; computer(px + Math.sin(ry) * 0.75, pz + Math.cos(ry) * 0.75, ry + Math.PI, y, k + Math.round(px)); }
      for (const [lx, lz] of [[-30, 10], [-36, 10], [-30, 3], [-36, 3], [-30, -3.4], [-36, -3.4]]) ik.lightPanel(lx, FLAT4, lz, 0.6, 1.2, { k: 2.8 });
    }
  }

  // ============================================================================================ THINGS TO DO
  // Everything here works with walking and E. State lives in this closure (it lasts while the interior is cached);
  // one-off rewards are remembered in interiors.flags. Prompts are changed through the placed copies of the spots
  // (it.spotsW), which index.js rebuilds on every entry, so the updater re-applies them each frame.
  {
    const yL = F0;
    const say = (g, a, b, ms = 4600) => g.hud.toast(a, b, ms);
    const give = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* no points system */ } };
    const once = (g, I2, key, n, why) => { if (!I2 || I2.flags[key]) return false; I2.setFlag(key, true); give(g, n, why); return true; };
    const pay = (g, n) => { const s = g.fun && g.fun.s; if (!s || !(s.pts >= n)) return false; s.pts -= n; try { g.fun.save(); } catch { /* not saved */ } return true; };
    let SW = null, SWm = null;
    const sw = (it, id) => { if (SW !== it.spotsW) { SW = it.spotsW; SWm = new Map(); for (const s of SW) if (!SWm.has(s.id)) SWm.set(s.id, s); } return SWm.get(id); };
    const setSpot = (it, id, o) => {
      const s = sw(it, id); if (!s) return;
      if (s.y0 === undefined) s.y0 = s.y;
      if (o.label) s.label = o.label;
      if (o.on !== undefined) s.y = o.on ? s.y0 : -999;
      if (o.at) { const [wx, wz] = it.T(o.at); s.x = wx; s.z = wz; }
    };
    const localOf = (it, g) => { const p = g.player.pos, dx = p.x - it.root.position.x, dz = p.z - it.root.position.z, c = Math.cos(it.ry), s = Math.sin(it.ry); return [dx * c - dz * s, dx * s + dz * c]; };
    const live = (x, y, z, w, h, ry, pw = 512) => {
      const cv = document.createElement('canvas'); cv.width = pw; cv.height = Math.round(pw * h / w);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      me.position.set(x, y, z); me.rotation.y = ry; me.name = 'screen:live'; ik.root.add(me);
      const g = cv.getContext('2d');
      return { me, paint(fn) { fn(g, cv.width, cv.height); tex.needsUpdate = true; } };
    };
    const dyn = (geo, color, x, y, z, basic = true) => { const me = new THREE.Mesh(geo, basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); me.position.set(x, y, z); ik.root.add(me); return me; };
    const wrap = (g, s, x, y, maxW, lh) => { let ln = ''; for (const w of s.split(' ')) { if (ln && g.measureText(ln + w).width > maxW) { g.fillText(ln.trim(), x, y); y += lh; ln = ''; } ln += w + ' '; } g.fillText(ln.trim(), x, y); return y + lh; };

    // ---- 1. check out a book: it is due back in 75 seconds, and you reshelve it yourself on the third floor
    const TITLES = ['Introduction to Algorithms (the heavy one)', 'Signals and Systems, 2nd edition', 'The Art of Electronics', 'Mechanics of Materials', 'Numerical Recipes', 'A Field Guide to Campus Squirrels'];
    const bk = { cur: null, n: 0 };
    ACT.desk = (g, s, I2) => {
      if (bk.cur) { say(g, 'Circulation Desk', `"${bk.cur.title}" is still checked out to you. Reshelve it in the third-floor stacks, west side: ${Math.max(0, Math.ceil(bk.cur.left))} s until it is overdue.`); return; }
      const title = TITLES[bk.n++ % TITLES.length];
      bk.cur = { title, left: 75 };
      say(g, 'Checked out', `"${title}". Due back in 75 seconds: finals-week loan period. Reshelve it yourself: third floor, west stacks, the aisle marked RETURNS.`, 6500);
      once(g, I2, 'grainger-checkout', 5, 'Library card, activated');
    };
    ik.spot('grainger-reshelve', 32.2, -4.9, 'Reshelve your book', (g, s, I2) => {
      const b = bk.cur; if (!b) return; bk.cur = null;
      if (b.left > 0) {
        say(g, 'Reshelved', `"${b.title}" is back on its shelf with ${Math.ceil(b.left)} s to spare. Call number correct to three decimal places.`);
        if (!once(g, I2, 'grainger-reshelved', 12, 'Returned a library book on time')) give(g, 3, 'Book returned on time');
      } else {
        const fine = pay(g, 1);
        say(g, 'Overdue', `"${b.title}" came back ${Math.ceil(-b.left)} s late. ${fine ? 'Fine: 1 acorn.' : 'Fine: 1 acorn, waived, because you have none.'} Two floors down, the librarian sighs.`);
      }
    }, { y: F3, r: 1.5 });
    sign('RETURNS', 32.2, F3 + 2.42, -3.05, { w: 1.1, h: 0.26, ry: 0, bg: C.orange, size: 0.62 });
    sign('RETURNS', 32.2, F3 + 2.42, -3.07, { w: 1.1, h: 0.26, ry: Math.PI, bg: C.orange, size: 0.62 });
    { const Fd = at(77.98, aX(9.2, 77.98)); sign('', Fd.cx, 1.24, Fd.cz, { w: 0.5, h: 0.34, ry: Fd.ry, bg: '#f4efe4', fg: C.navy, lines: ['FINALS WEEK', 'loan period:', '75 seconds'], size: 0.24 }); }

    // ---- 2. the quiet floor: say something in the Grand Gallery and get shushed
    const gT = (r, k) => { const aE = aX(19.0, r); return -aE + 2 * aE * k / 7 + (r === 75.7 ? 0.012 : 0); };
    const gSeat = (r, k, side, l) => { const a = gT(r, k), Fq = at(r, a), [x, z] = pt(Fq, l, side * (1.15 / 2 + 0.28)); return [x, z, side < 0 ? a : a + Math.PI]; };
    const shh = [];
    [[72.5, 2, 1, 0.95, 'read'], [72.5, 5, -1, -0.95, 'type'], [75.7, 4, 1, 0, 'read'], [78.9, 3, -1, 0.95, 'type'], [78.9, 5, 1, -0.95, 'read'], [75.7, 1, -1, 0.95, 'read'], [72.5, 6, 1, 0, 'type']].forEach(([r, k, side, l, pose], i) => {
      const [x, z, ry] = gSeat(r, k, side, l);
      ik.npc(x, z, { y: F2, ry, pose, seed: 8100 + i * 37 });
      const me = ik.text('SHHH!', x, F2 + 1.74, z, { w: 0.62, h: 0.24, bg: '#fffdf5', fg: '#b3221b', glow: 1.15, px: 96 }); me.visible = false;
      shh.push({ me, x, z, t: -1, d: 0.13 * i });
    });
    const SH = [['Shhh!', 'Every head in the Grand Gallery turns. You have never been so thoroughly perceived.'], ['SHHH!', 'A highlighter is levelled at you like a sword.'], ['(a long, tired sigh)', 'A note slides across the table: "The first floor is for talking. This is not the first floor."'], ['The librarian appears', '"Quiet floor." She was not there a second ago. She is not there now.']];
    let shN = 0;
    {
      const [qx, qz] = P(77.3, aX(4.2, 77.3));
      ik.spot('grainger-quiet', qx, qz, 'Say something out loud', (g, s, I2) => {
        const m = SH[Math.min(shN, SH.length - 1)]; shN++;
        say(g, m[0], m[1], 3800);
        for (const b of shh) b.t = 0;
        if (shN === 1) once(g, I2, 'grainger-shushed', 5, 'Shushed in the Grand Gallery');
        if (shN >= SH.length) { once(g, I2, 'grainger-librarian', 8, 'Summoned the librarian'); shN = 0; }
      }, { y: F2, r: 1.4 });
    }

    // ---- 3. finals week on the lower level: one seat is free, and it does not stay free
    const LLT = [];
    for (const [r, xs] of [[72.0, [-16, -11.5, -7, -2.5, 2.5, 7, 11.5, 16]], [78.8, [-17, -12.5, -8, -3.2, 3.2, 8, 12.5, 17]], [84.0, [-9, -3, 3, 9]]]) for (const x of xs) { const Fq = at(r, aX(x, r)); LLT.push([Fq.cx, Fq.cz]); }
    const seat = { on: false, left: 0, hop: 0, i: -1, n: 0 };
    const TAKEN = ['Somebody dropped a backpack on it.', 'Claimed by a jacket. The jacket has been here since Tuesday.', 'A laptop charger now lives there.', 'Gone. A water bottle is holding it "for a friend".'];
    const seatTag = ik.text('FREE SEAT', 0, -60, 0, { w: 1.0, h: 0.3, bg: '#1f9d55', fg: '#ffffff', glow: 1.5, px: 96 }); seatTag.visible = false;
    ik.boxC('metal', 0, yL, 6.2, 0.06, 1.1, 0.06, { color: '#2b2d30' }); ik.boxC('metal', 0, yL, 6.2, 0.45, 0.03, 0.35, { color: '#2b2d30' });
    for (const ry of [0, Math.PI]) sign('', 0, yL + 1.5, 6.2 + (ry ? -0.035 : 0.035), { w: 0.7, h: 0.86, ry, bg: '#f4efe4', lines: [''], draw: (g, W, H) => {
      g.fillStyle = '#b3221b'; g.fillRect(0, 0, W, H * 0.26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${H * 0.11}px system-ui, sans-serif`; g.fillText('FINALS WEEK', W / 2, H * 0.14);
      g.fillStyle = C.navy; g.font = `800 ${H * 0.1}px system-ui, sans-serif`; g.fillText('Seats left:', W / 2, H * 0.42); g.font = `800 ${H * 0.22}px system-ui, sans-serif`; g.fillText('1', W / 2, H * 0.62);
      g.fillStyle = '#444'; g.font = `600 ${H * 0.06}px system-ui, sans-serif`; g.fillText('Press E to start the hunt', W / 2, H * 0.86);
    } });
    ik.solidCircle(0, 6.2, 0.2, yL, yL + 1.9);
    ik.spot('grainger-seat', 0, 6.2, 'Hunt for a free seat', (g) => {
      if (seat.on) { say(g, 'Seat hunt', `Still looking: ${Math.ceil(seat.left)} s left. Follow the green sign.`, 2200); return; }
      seat.on = true; seat.left = 45; seat.hop = 0; seat.n = 0; seat.i = -1;
      say(g, 'Finals week seat hunt', 'One seat on this floor is free. It will not stay free: reach the green sign and grab it before somebody drops a backpack on it. 45 seconds.', 5200);
    }, { y: yL, r: 1.5 });
    ik.spot('grainger-seat-grab', 0, 3.0, 'Grab the free seat', (g, s, I2) => {
      if (!seat.on) return; seat.on = false;
      const used = 45 - seat.left;
      say(g, 'A seat!', `Yours after ${used.toFixed(1)} s and ${Math.max(0, seat.n - 1)} near misses. It even has an outlet. The outlet does not work.`);
      const best = I2.flags['grainger-seat-best']; if (!best || used < best) I2.setFlag('grainger-seat-best', +used.toFixed(1));
      if (!once(g, I2, 'grainger-seat', 10, 'Found a seat during finals')) give(g, 2, 'Seat found');
    }, { y: yL, r: 1.7 });

    // ---- 4. the printer that jams (the island on the first floor)
    const pr = { st: 0, t: 0 };
    const PRL = ['Print your lab report', 'Wait for the printer', 'Open tray 2 and pull', 'Open the back panel', 'Press OK and hope', 'Collect your pages'];
    let beacon, pages;
    {
      const Fp = at(77.3, aX(-0.6, 77.3)), [sx, sz] = pt(Fp, -2.0, 0), [bx, bz] = pt(Fp, -0.6, -0.5), [px0, pz0] = pt(Fp, -1.1, 0);
      beacon = dyn(new THREE.BoxGeometry(0.1, 0.07, 0.1), '#3ddc6a', bx, 1.495, bz);
      pages = dyn(new THREE.BoxGeometry(0.22, 0.06, 0.3), '#fdfdf8', px0, 0.945, pz0, false); pages.rotation.y = Fp.ry; pages.visible = false;
      ik.spot('grainger-printer', sx, sz, PRL[0], (g, s, I2) => {
        if (pr.st === 0) { pr.st = 1; pr.t = 0; say(g, 'Printing', 'Twelve pages of ECE 110 lab report, sent. You are number nine in the queue.', 2600); }
        else if (pr.st === 1) say(g, 'Printing', 'It is thinking. Do not rush it. It can tell.', 1800);
        else if (pr.st === 2) { pr.st = 3; say(g, 'Almost', 'One page comes out. It is page 7. New message: jam in the duplexer.', 3600); }
        else if (pr.st === 3) { pr.st = 4; say(g, 'Out of cyan', 'It is a black-and-white printer. It wants cyan anyway.', 3600); }
        else if (pr.st === 4) {
          pr.st = 5; pr.t = 0;
          say(g, 'It printed!', 'Twelve pages, double-sided, stapled in the wrong corner. Ninety-six cents of quota well spent.');
          if (!once(g, I2, 'grainger-printer', 8, 'Beat the Grainger printer')) give(g, 1, 'Printed');
        } else { pr.st = 0; pages.visible = false; say(g, 'Warm paper', 'Still warm. The best smell in Grainger after the espresso.', 2600); }
      }, { r: 1.3 });
    }

    // ---- 5. Espresso Royale: a barista and an order
    {
      const aC = (x) => aX(x, 89.9), Fb = at(90.3, aC(12.9)), Fc = at(88.6, aC(12.9));
      ik.npc(Fb.cx, Fb.cz, { ry: Fb.ry + Math.PI, pose: 'serve', seed: 8801, name: 'Barista', say: ['The finals special is the "all-nighter": four shots, no questions asked.', 'No, we cannot put it on your print quota.'] });
      const ORD = [['Drip coffee', 'Hot, black, and exactly as strong as your resolve at 9 a.m.'], ['Iced latte', 'In December. The barista does not judge. The barista has seen worse.'], ['The "all-nighter"', 'Four shots. Your handwriting will be different for the next three hours.'], ['Chai', 'Something warm to hold while staring at the same paragraph.']];
      let on = 0;
      ik.spot('grainger-coffee', Fc.cx, Fc.cz, 'Order a coffee (2 acorns)', (g, s, I2) => {
        if (!pay(g, 2)) { say(g, 'Espresso Royale', 'Two acorns a cup, and you are short. The barista slides you a cup of water with great kindness.', 3600); return; }
        const m = ORD[on++ % ORD.length]; say(g, m[0], m[1] + ' (2 acorns)', 4200);
        once(g, I2, 'grainger-coffee', 6, 'Coffee under the library');
      }, { r: 1.2 });
    }

    // ---- 6. the vending machines on the lower level
    {
      const VEND = [['Clunk', 'A bag of pretzels: the official food group of the lower level.'], ['Stuck', 'The granola bar hangs on the spiral, taunting you. The machine keeps your acorns.'], ['Double drop', 'Yours AND the stuck granola bar fall together. Justice exists.'], ['Clunk', 'Sour gummies at 2 a.m. A decision you will defend to no one.']];
      let vn = 0;
      ik.spot('grainger-vending', -21.9, 5.15, 'Buy a snack (2 acorns)', (g, s, I2) => {
        if (!pay(g, 2)) { say(g, 'Vending', 'Two acorns for a snack, and you have fewer than two. The machine hums, unbothered.', 3200); return; }
        const m = VEND[vn++ % VEND.length]; say(g, m[0], m[1] + ' (2 acorns)', 4200);
        if (m[0] === 'Double drop') give(g, 4, 'Vending machine justice');
        once(g, I2, 'grainger-vending', 4, 'Late-night snack run');
      }, { y: yL, r: 1.3 });
    }

    // ---- 7. the IDEA Lab's demo 3D printer (on the north-west maker bench): watch something print, collect all three
    const tp = { st: 0, t: 0, k: 0, n: 0, fail: false };
    const ITEMS = ['a small orange Block I', 'a gear for a robot that does not exist yet', 'an ear of Illinois corn'];
    const TPX = 32.6, TPZ = 5.5, TPY = yL + 0.92;
    const tpHead = dyn(new THREE.BoxGeometry(0.08, 0.07, 0.08), '#ff7a1a', TPX, TPY + 0.13, TPZ);
    const tpBar = dyn(new THREE.BoxGeometry(0.6, 0.025, 0.025), '#9aa0a6', TPX, TPY + 0.18, TPZ, false);
    const tpGroup = new THREE.Group(); tpGroup.position.set(TPX, TPY + 0.075, TPZ); ik.root.add(tpGroup);
    const tpModels = [];
    {
      ik.box('metal', TPX - 0.33, TPY, TPZ - 0.33, TPX + 0.33, TPY + 0.05, TPZ + 0.33, { color: '#1d1f22' });
      ik.box('metal', TPX - 0.22, TPY + 0.05, TPZ - 0.22, TPX + 0.22, TPY + 0.075, TPZ + 0.22, { color: '#4a4d52' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ik.box('paint', TPX + sx * 0.31 - 0.018, TPY + 0.05, TPZ + sz * 0.31 - 0.018, TPX + sx * 0.31 + 0.018, TPY + 0.8, TPZ + sz * 0.31 + 0.018, { color: '#e8742a' });
      for (const sz of [-1, 1]) ik.box('paint', TPX - 0.33, TPY + 0.78, TPZ + sz * 0.31 - 0.018, TPX + 0.33, TPY + 0.815, TPZ + sz * 0.31 + 0.018, { color: '#e8742a' });
      for (const sx of [-1, 1]) ik.box('paint', TPX + sx * 0.31 - 0.018, TPY + 0.78, TPZ - 0.33, TPX + sx * 0.31 + 0.018, TPY + 0.815, TPZ + 0.33, { color: '#e8742a' });
      ik.cyl('plastic', TPX + 0.42, TPY, TPZ - 0.2, 0.09, 0.09, 0.07, { seg: 14, color: '#ff7a1a' });        // the filament spool
      const mk = (parts) => { const G = new THREE.Group(); for (const [geo, color, x, y, z, rz] of parts) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55 })); m.position.set(x, y, z); if (rz) m.rotation.z = rz; G.add(m); } G.visible = false; tpGroup.add(G); tpModels.push(G); };
      mk([[new THREE.BoxGeometry(0.2, 0.055, 0.07), '#ff5f05', 0, 0.0275, 0], [new THREE.BoxGeometry(0.085, 0.17, 0.07), '#ff5f05', 0, 0.14, 0], [new THREE.BoxGeometry(0.2, 0.055, 0.07), '#ff5f05', 0, 0.2525, 0]]);
      mk([[new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), '#2f7fd1', 0, 0.025, 0], ...Array.from({ length: 8 }, (_, i) => [new THREE.BoxGeometry(0.04, 0.05, 0.04), '#2f7fd1', Math.cos(i * Math.PI / 4) * 0.115, 0.025, Math.sin(i * Math.PI / 4) * 0.115]), [new THREE.CylinderGeometry(0.03, 0.03, 0.09, 10), '#1d4f8a', 0, 0.045, 0]]);
      mk([[new THREE.CylinderGeometry(0.03, 0.05, 0.22, 10), '#f2c230', 0, 0.11, 0], [new THREE.SphereGeometry(0.031, 10, 8), '#f2c230', 0, 0.22, 0], [new THREE.BoxGeometry(0.02, 0.14, 0.07), '#4f8f3a', -0.055, 0.07, 0, 0.3], [new THREE.BoxGeometry(0.02, 0.14, 0.07), '#4f8f3a', 0.055, 0.07, 0, -0.3]]);
      mk([[new THREE.TorusKnotGeometry(0.07, 0.005, 90, 5, 3, 7), '#ff7a1a', 0, 0.09, 0], [new THREE.TorusKnotGeometry(0.05, 0.005, 70, 5, 2, 5), '#ff7a1a', 0.03, 0.07, 0.02, 0.9]]);
      sign('', TPX, TPY + 0.92, TPZ, { w: 0.6, h: 0.16, ry: Math.PI, bg: '#e8742a', lines: ['DEMO PRINTER · press E'], size: 0.5 });
      sign('', TPX, TPY + 0.92, TPZ + 0.002, { w: 0.6, h: 0.16, ry: 0, bg: '#e8742a', lines: ['DEMO PRINTER · press E'], size: 0.5 });
      ik.spot('grainger-3dprint', TPX, TPZ, 'Start a 3D print', (g) => {
        if (tp.st === 1) { say(g, 'Printing', `Layer ${Math.round(tp.t / 9 * 140)} of 140. Watching does not make it faster. Everyone watches anyway.`, 2200); return; }
        tp.fail = (tp.n % 4) === 2; tp.k = tp.fail ? tp.k : (tp.n - Math.floor((tp.n + 1) / 4)) % ITEMS.length; tp.n++;
        tp.st = 1; tp.t = 0;
        tpModels.forEach((m, i) => { m.visible = i === (tp.fail ? 3 : tp.k); }); tpGroup.scale.y = 0.001;
        say(g, 'Slicing…', `Printing ${ITEMS[tp.k]}. Estimated time: 14 hours. Simulator time: 9 seconds.`, 3600);
      }, { y: yL, r: 1.9 });
    }

    // ---- 8. the Computer-Based Testing Facility behind its doors: a proctor, test-takers, and Station 13
    const QS = [
      ['PHYS 211', 'A squirrel drops an acorn from the roof of the Illini Union. Ignoring air resistance, the acorn:', ['floats, out of school spirit', 'accelerates at 9.8 m/s²', 'is caught by a second squirrel'], 1],
      ['CS 124', 'What does  0.1 + 0.2 == 0.3  evaluate to?', ['true', 'false', 'it depends on the curve'], 1],
      ['MATH 241', 'The gradient of f points in the direction of:', ['steepest ascent', 'the nearest exit', 'Green Street'], 0],
      ['ECE 110', 'Ohm\'s law says:', ['V = I + R', 'it is more of a guideline', 'V = I R'], 2],
      ['CHEM 102', 'Water is:', ['mostly coffee by week twelve', 'HO₂', 'H₂O'], 2],
      ['RHET 105', '"Their going to they\'re library." How many errors?', ['two', 'none', 'one'], 0],
    ];
    const ex = { st: 'idle', q: 0, hi: 0, tick: 0, score: 0, base: 0, wait: 0, pick: -1, runs: 0 };
    let exScr = null;
    const paintExam = () => exScr && exScr.paint((g, W, H) => {
      g.fillStyle = '#10131c'; g.fillRect(0, 0, W, H); g.fillStyle = '#6b5fb0'; g.fillRect(0, 0, W, H * 0.14);
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 ${H * 0.075}px system-ui, sans-serif`; g.fillText('CBTF · Station 13', W * 0.04, H * 0.075);
      g.textAlign = 'right'; g.font = `600 ${H * 0.06}px system-ui, sans-serif`;
      if (ex.st === 'idle') {
        g.fillText('ready', W * 0.96, H * 0.075); g.textAlign = 'center'; g.fillStyle = '#e8ecff'; g.font = `800 ${H * 0.13}px system-ui, sans-serif`; g.fillText('Press E to begin', W / 2, H * 0.42);
        g.font = `500 ${H * 0.062}px system-ui, sans-serif`; g.fillStyle = '#aab0cc'; g.fillText('3 questions. The highlight steps through', W / 2, H * 0.64); g.fillText('the answers: press E when it is on yours.', W / 2, H * 0.74);
        return;
      }
      if (ex.st === 'done') {
        g.fillText('submitted', W * 0.96, H * 0.075); g.textAlign = 'center'; g.fillStyle = ex.score === 3 ? '#63e08a' : ex.score === 2 ? '#ffd166' : '#ff7b7b'; g.font = `800 ${H * 0.3}px system-ui, sans-serif`; g.fillText(`${ex.score} / 3`, W / 2, H * 0.46);
        g.fillStyle = '#aab0cc'; g.font = `500 ${H * 0.065}px system-ui, sans-serif`; g.fillText(ex.score === 3 ? 'The curve thanks you for nothing.' : 'A second-chance exam is available. Press E.', W / 2, H * 0.8);
        return;
      }
      const Q = QS[(ex.base + ex.q) % QS.length];
      g.fillText(`${Q[0]} · question ${ex.q + 1} of 3`, W * 0.96, H * 0.075);
      g.textAlign = 'left'; g.fillStyle = '#e8ecff'; g.font = `600 ${H * 0.066}px system-ui, sans-serif`;
      wrap(g, Q[1], W * 0.05, H * 0.24, W * 0.9, H * 0.085);
      Q[2].forEach((opt, i) => {
        const y = H * (0.5 + i * 0.16), marking = ex.st === 'mark';
        g.fillStyle = marking ? (i === Q[3] ? '#1f7a43' : i === ex.pick ? '#8a2b2b' : '#1b2030') : (i === ex.hi ? '#ffd166' : '#1b2030');
        g.fillRect(W * 0.05, y - H * 0.065, W * 0.9, H * 0.13);
        g.fillStyle = !marking && i === ex.hi ? '#10131c' : '#e8ecff'; g.font = `700 ${H * 0.07}px system-ui, sans-serif`; g.fillText(`${'ABC'[i]}.  ${opt}`, W * 0.08, y);
      });
    });
    {
      const y = F0, XC = -37.7, XO = -47.9, ZS0 = -1.6, ZN0 = 10.9, top = CEIL0 + 0.45, PURP = '#6b5fb0';
      ik.floor('carpet', XO, ZS0, XC, ZN0, y + 0.006, { color: '#4b4f66', walk: false });
      run('plaster', [XC - 0.1, ZN0], [XO - 0.1, ZN0], y, top, [], { color: '#e8e2d4' });
      run('plaster', [XC - 0.1, ZS0], [XO - 0.1, ZS0], y, top, [], { color: '#e8e2d4' });
      run('plaster', [XO, ZS0 - 0.1], [XO, ZN0 + 0.1], y, top, [], { color: '#cfc9e6' });
      for (const z of [8.86, 10.54]) ik.box('paint', XC - 0.95, y, z - 0.025, XC - 0.12, y + 2.2, z + 0.025, { color: '#9aa3c7' });   // the doors stand open
      // three rows of locked-down computers between purple privacy screens, a few people mid-exam
      let i = 0; const takers = new Set([1, 4, 8, 9, 14, 16]);
      for (const z of [-0.5, 1.75, 4.0]) for (let k = 0; k < 6; k++) {
        const x = -46.9 + k * 1.34;
        computer(x, z, 0, y, i);
        ik.box('matte', x + 0.645, y + 0.3, z - 0.42, x + 0.675, y + 1.4, z + 0.38, { color: PURP });
        if (takers.has(i)) ik.npc(x, z - 0.55, { y, ry: 0, pose: 'type', seed: 9300 + i * 13 });
        i++;
      }
      // the proctor's desk and the phone lockers
      ik.box('wood', -41.4, y, 6.3, -39.2, y + 1.0, 7.0, { color: C.cherry2 }); ik.box('plastic', -41.45, y + 1.0, 6.25, -39.15, y + 1.04, 7.05, { color: '#ebe6db' }); ik.solidBox(-41.45, 6.25, -39.15, 7.05, y, y + 1.04);
      ik.npc(-40.3, 5.7, { y, ry: 0, pose: 'stand', seed: 9411, name: 'Proctor', say: ['iCard on the desk. Phone in the locker. Hopes and dreams in the hallway.', 'Station 13 is free. It is always free. Nobody asks why.', 'You may begin whenever you are ready. The timer began earlier.'] });
      sign('PROCTOR', -40.3, y + 0.62, 7.06, { w: 1.2, h: 0.22, ry: 0, bg: PURP, size: 0.6 });
      ik.box('metal', XC - 0.6, y, 1.0, XC - 0.14, y + 1.9, 7.6, { color: '#55607a' }); ik.solidBox(XC - 0.6, 1.0, XC - 0.14, 7.6, y, y + 1.9);
      for (let z = 1.0; z < 7.61; z += 0.44) ik.box('metal', XC - 0.612, y + 0.04, z - 0.008, XC - 0.6, y + 1.86, z + 0.008, { color: '#39415a' });
      for (const yy of [0.66, 1.28]) ik.box('metal', XC - 0.612, y + yy - 0.008, 1.0, XC - 0.6, y + yy + 0.008, 7.6, { color: '#39415a' });
      sign('PHONES AND WATCHES IN THE LOCKERS', XC - 0.615, y + 2.2, 4.3, { w: 3.0, h: 0.24, ry: -Math.PI / 2, bg: '#f4efe4', fg: '#b3221b', size: 0.58 });
      sign('', XO + 0.17, y + 2.0, 4.6, { w: 3.4, h: 0.7, ry: Math.PI / 2, bg: '#0c0d10', lines: [''], draw: (g, W, H) => { g.textAlign = 'center'; g.fillStyle = '#8a8f9a'; g.font = `600 ${H * 0.2}px system-ui, sans-serif`; g.fillText('TIME REMAINING', W / 2, H * 0.24); g.fillStyle = '#ff4136'; g.font = `800 ${H * 0.5}px Menlo, Consolas, monospace`; g.fillText('00:00:07', W / 2, H * 0.66); } });
      // Station 13: a standing desk between screens on the north wall, with the exam on its monitor
      const EX = -43.4;
      ik.box('wood', EX - 0.9, y + 0.98, 10.05, EX + 0.9, y + 1.03, 10.74, { color: '#e3dccd' });
      ik.box('metal', EX - 0.85, y, 10.1, EX + 0.85, y + 0.98, 10.7, { color: '#3a3c40', skip: 'tb' }); ik.solidBox(EX - 0.9, 10.05, EX + 0.9, 10.75, y, y + 1.03);
      for (const s of [-1, 1]) ik.box('matte', EX + s * 0.93 - 0.02, y, 9.75, EX + s * 0.93 + 0.02, y + 1.9, 10.74, { color: PURP });
      ik.box('plastic', EX - 0.74, y + 1.18, 10.66, EX + 0.74, y + 2.08, 10.72, { color: '#141518' });
      exScr = live(EX, y + 1.63, 10.652, 1.4, 0.82, Math.PI, 512);
      sign('Station 13', EX, y + 2.27, 10.73, { w: 0.9, h: 0.2, ry: Math.PI, bg: PURP, size: 0.6 });
      for (const [lx, lz] of [[-40.2, 0.8], [-44.6, 0.8], [-40.2, 4.6], [-44.6, 4.6], [-40.2, 9.2], [-44.6, 9.2]]) ik.lightPanel(lx, CEIL0, lz, 0.6, 1.2, { k: 3.0 });
      ik.spot('grainger-exam', EX, 9.45, 'Sit the exam (Station 13)', (g) => {
        if (ex.st === 'idle' || ex.st === 'done') {
          ex.st = 'ask'; ex.q = 0; ex.score = 0; ex.hi = 0; ex.tick = 0; ex.base = (ex.runs++ * 3) % QS.length; paintExam();
          say(g, 'Exam started', 'Three questions. The highlight steps through the answers: press E when it is on yours.', 4200);
        } else if (ex.st === 'ask') {
          const Q = QS[(ex.base + ex.q) % QS.length], ok = ex.hi === Q[3];
          ex.pick = ex.hi; if (ok) ex.score++; ex.st = 'mark'; ex.wait = 1.9; paintExam();
          say(g, ok ? 'Correct' : 'Incorrect', ok ? 'The box turns green. Briefly, so do you.' : `The answer was: ${Q[2][Q[3]]}.`, 1700);
        }
      }, { y, r: 1.4 });
      paintExam();
    }
    const finishExam = (g) => {
      const I2 = g.interiors;
      if (ex.score === 3) { say(g, '3 / 3', 'One hundred percent. You have ruined the curve for everyone in the room.'); once(g, I2, 'grainger-cbtf-ace', 12, 'Aced the CBTF'); }
      else if (ex.score === 2) say(g, '2 / 3', 'Sixty-seven percent. With the curve, that is an A minus. Without it, it is Tuesday.');
      else say(g, `${ex.score} / 3`, 'The second-chance exam exists for a reason. Station 13 will wait.');
      once(g, I2, 'grainger-cbtf-done', 5, 'Survived a CBTF exam');
    };

    // ---- the camera below ground. The game's camera never goes under y = 0.3 (outdoors that is the ground), which
    // on the lower level left it stuck in the first floor's carpet. The rig has already run when the updaters do, so
    // below ground the camera is placed again here, the same way but against this interior's floors and ceilings.
    let camD = null;
    const fixCam = (g, it, dt) => {
      const rig = g.rig, Pp = g.player.pos;
      if (!rig || !rig.cam || !rig.headS || Pp.y > -0.6 || g.state !== 'play') { camD = null; return; }   // (other camera modes are left alone)
      const pitch = Math.min(1.35, (rig.pitch || 0) + (rig.pitchBias || 0)), yaw = rig.yaw, head = rig.headS, sh = rig.shS || 0;
      const rx = Math.cos(yaw), rz = Math.sin(yaw), fx = Math.sin(yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
      const want = Math.min(rig.targetDist || 3.2, rig.maxDist || 3.6); let d = want;
      for (let q = 0.6; q <= want; q += 0.15) if (it.coll.inside(head.x + rx * sh - fx * q, head.z + rz * sh - fz * q, head.y - fy * q)) { d = Math.max(0.8, q - 0.4); break; }
      camD = camD === null ? Math.min(d, Math.max(0.8, rig.cur || d)) : camD + (d - camD) * Math.min(1, dt * (d < camD ? 18 : 3));
      rig.cam.position.set(head.x + rx * sh - fx * camD, head.y - fy * camD, head.z + rz * sh - fz * camD);
      rig.cam.lookAt(head.x + rx * sh + fx * 10, head.y - Math.sin(pitch) * 10, head.z + rz * sh + fz * 10);
    };

    // ---- per frame: timers, prompts, the moving bits
    ik.onUpdate((dt, t, g, it) => {
      fixCam(g, it, dt);
      const [lx, lz] = localOf(it, g);
      // the book
      if (bk.cur) {
        const b = bk.cur, was = b.left; b.left -= dt;
        for (const m of [30, 10, 0]) if (was > m && b.left <= m) say(g, m ? 'Due soon' : 'OVERDUE', m ? `"${b.title}" is due in ${m} seconds. Third floor, west stacks.` : `"${b.title}" is now overdue. The fine grows. Slowly, but it grows.`, 3000);
      }
      setSpot(it, 'grainger-reshelve', { on: !!bk.cur });
      setSpot(it, 'grainger-desk', { label: bk.cur ? 'Ask about your book' : 'Check out a book' });
      // shush bubbles
      for (const b of shh) {
        if (b.t < 0) continue;
        b.t += dt; const u = b.t - b.d;
        b.me.visible = u > 0 && u < 2.8;
        if (b.me.visible) { const k = Math.min(1, u * 9) * (1 + 0.08 * Math.sin(t * 22)) * 1.5; b.me.scale.set(k, k, k); b.me.rotation.y = Math.atan2(lx - b.x, lz - b.z); b.me.position.y = F2 + 1.9 + Math.min(0.14, u * 0.4); }
        if (u >= 2.8) b.t = -1;
      }
      // seat hunt
      if (seat.on) {
        seat.left -= dt; seat.hop -= dt;
        if (seat.left <= 0) { seat.on = false; say(g, 'No seat', 'Forty-five seconds, zero chairs. You study standing up, like an intern.'); }
        else {
          if (seat.hop <= 0) {
            const c = LLT.map((p, i) => [Math.hypot(p[0] - lx, p[1] - lz), i]).filter(([d, i]) => d > 6 && d < 15 && i !== seat.i);
            if (seat.i >= 0) say(g, 'Taken!', TAKEN[seat.n % TAKEN.length], 1900);
            seat.i = c.length ? c[(Math.random() * c.length) | 0][1] : (Math.random() * LLT.length) | 0; seat.hop = 7.5; seat.n++;
          }
          const p = LLT[seat.i];
          seatTag.visible = true; seatTag.position.set(p[0], yL + 1.8 + Math.sin(t * 3) * 0.06, p[1]); seatTag.rotation.y = Math.atan2(lx - p[0], lz - p[1]);
          setSpot(it, 'grainger-seat-grab', { on: true, at: p });
        }
      }
      if (!seat.on) { seatTag.visible = false; setSpot(it, 'grainger-seat-grab', { on: false }); }
      // the printer
      if (pr.st === 1) { pr.t += dt; if (pr.t > 2.4) { pr.st = 2; say(g, 'PAPER JAM', 'Tray 2. The printer makes a noise like a sad goose.', 3600); } }
      if (pr.st === 5) { pr.t += dt; pages.visible = true; pages.scale.y = Math.max(0.05, Math.min(1, pr.t / 2)); pages.position.y = 0.945 + 0.03 * pages.scale.y; if (pr.t > 25) { pr.st = 0; pages.visible = false; } }
      beacon.material.color.set(pr.st === 0 ? '#3ddc6a' : pr.st === 1 ? (Math.sin(t * 10) > 0 ? '#ffb020' : '#5a3d00') : pr.st === 5 ? '#3ddc6a' : (Math.sin(t * 14) > 0 ? '#ff2a2a' : '#4a0606'));
      setSpot(it, 'grainger-printer', { label: PRL[pr.st] });
      // the 3D printer
      if (tp.st === 1) {
        tp.t += dt; const u = Math.min(1, tp.t / 9);
        tpGroup.scale.y = Math.max(0.001, u);
        const hy = TPY + 0.11 + u * (tp.fail ? 0.2 : 0.3);
        tpHead.position.set(TPX + Math.sin(t * 7) * 0.12, hy, TPZ + Math.cos(t * 5.3) * 0.09); tpBar.position.set(TPX, hy + 0.05, tpHead.position.z);
        if (u >= 1) {
          tp.st = 0; const I2 = g.interiors;
          if (tp.fail) say(g, 'Spaghetti', 'The print let go of the bed at 97%. The IDEA Lab calls this "a learning experience".');
          else {
            say(g, 'Print complete', `${ITEMS[tp.k][0].toUpperCase() + ITEMS[tp.k].slice(1)}. Warm, slightly stringy, yours.`);
            once(g, I2, 'grainger-print-' + tp.k, 6, 'IDEA Lab print');
            if ([0, 1, 2].every(k => I2.flags['grainger-print-' + k])) once(g, I2, 'grainger-print-all', 12, 'Printed the whole IDEA Lab set');
          }
        }
      }
      setSpot(it, 'grainger-3dprint', { label: tp.st === 1 ? 'Watch the print' : 'Start a 3D print' });
      // the exam
      if (ex.st === 'ask') { ex.tick += dt; if (ex.tick > 1.05) { ex.tick = 0; ex.hi = (ex.hi + 1) % 3; paintExam(); } }
      else if (ex.st === 'mark') { ex.wait -= dt; if (ex.wait <= 0) { ex.q++; if (ex.q >= 3) { ex.st = 'done'; finishExam(g); } else { ex.st = 'ask'; ex.hi = 0; ex.tick = 0; } paintExam(); } }
      setSpot(it, 'grainger-exam', { label: ex.st === 'ask' ? 'Lock in the highlighted answer' : ex.st === 'mark' ? 'Marking…' : ex.st === 'done' ? 'Retake the exam' : 'Sit the exam (Station 13)' });
    });
  }

  finishOrn(); finishSigns(); finishSpines(); finishTeal();
}
