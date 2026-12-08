// English Building (608 S Wright St), the former Woman's Building: hero interior.
//
// Laid out from the university's facility floor plans (Facilities & Services, building 0044, floors 00-03), fitted to
// the building's own frame: everything below is written in the exterior landmark's local metres (X east toward the
// Main Quad, Z south; see src/landmarks/english-building.js) and turned into the kit's frame by rotKit() at the end.
// Levels: the first floor ("01") 0 (the exterior's water table, 1.2 m above the lawn), "02" 3.8, "03" 7.6, the
// basement ("00", Floor G on the stair signs) -3.2.
//
// Entrances (the plans' entrance-exit marks), in meta.doors order:
//  0. the north tower's arched door on the Quad front (C0180), into the tower vestibule and the north hall (C0179);
//  1. the south tower's arched door (C0170), into the oak-floored stair hall of Stairwell 2 (C0171);
//  2. the south porch (1905 portico), through the small vestibule C0173 into the 0136 suite;
//  3. the Wright Street door south of the 1905 pavilion (0174), at the far end of the long south corridor;
//  4. the Wright Street accessible entrance north of the pavilion (C0177: automatic doors, a ramp outside).
//
//  - 01: the ring of corridors round the old courtyard (C0179/C0178/C0176 north with fire doors, C0176 west past
//    STAIR3 and ELEV1, C0172 south, C0182 east between Stairwells 1 and 2) with the plans' room numbers; the stair hall
//    of Stairwell 2 ("UIUC English Stairs" photo: oak floor, switchback stair with cream turned balusters, globe
//    pendants, radiator, wooden armchairs, the two EXIT doorways into the south corridor, the STAIRWELL 2 sign); the
//    atrium gallery C0181 in the old courtyard ("UIUC English Atrium" photo: moulded taupe balustrade with glass round
//    the light well, blue carpet border, clerestory office windows, riveted steel trusses, white cylinder pendants,
//    ridge skylight); theatre-style classroom 160; seminar room 113; the graduate assistants' office 0107B; the 0136
//    suite behind the south porch.
//  - 00 (basement, down Stairwells 1 and 2): the atrium's lower floor (room 0025, seen from the gallery through the
//    well: yellow chairs, white tables, blue and brown carpet), the C0026 corridors with ramps and pipes, the Room 8
//    computer lab (0008), and the room where the Woman's Building's swimming pool was (the empty tiled basin is this
//    game's reading of it: where the pool was and what is left of it is not documented).
//  - 02: the corridor ring (C0276 north, C0274-C0272 west, C0271 south with windows onto the courtyard roofs,
//    C0278-C0270 east) with room numbers; classroom 259 (Technology Services' "English Building 259" photo).
//  - 03: the east corridor C0370 under the roof (rooms 0300-0317), where the stairs end.
// Compromises: rooms that are not modelled stay behind closed doors; STAIR3 and the lift are drawn, you take
// Stairwells 1 and 2; floor heights are rounded so the stairs fit; the corridor ramps in the basement are flat.
//
// History used (University of Illinois Archives "UIHistories" virtual tour; Wikipedia "English Building (University
// of Illinois Urbana-Champaign)"): dedicated 16 Oct 1905 as the Woman's Building (McKim, Mead & White; the same day
// Edmund J. James was installed as president); a pool and locker rooms on the lower level, a 92 x 50 ft gymnasium on
// the second storey; 1913 addition (east colonnade); renamed Bevier Hall 1947, English Building 1956; the atrium is
// the former courtyard. Legend (Daily Illini "Beware of these CU, University haunted hot spots" 2021; LAS News
// "Campus myth hunters" 2010; Michael Kleen "University of Illinois suicidal specters" 2018, citing Troy Taylor;
// Wikipedia): a young woman is said to haunt the building, most often said to have drowned in the pool; reports of
// footsteps, doors opening and closing on their own, flickering lights; one telling puts her room where the rhetoric
// office (now graduate assistants' offices) is. Archive researchers found no record of a drowning: legend only.
//
// Photo sources (viewed, not shipped): Wikimedia Commons "UIUC English Atrium.jpg", "UIUC English Stairs.jpg",
// "UIUC English Computer Lab.jpg", "UIUC English Building.jpg", "English Building University of Illinois at
// Urbana-Champaign from south.jpg"; Illinois Technology Services "Technology Enhanced Classrooms, English Building
// 160 / 113 / 259". Room 8 (basement computer lab) from Technology Services' lab list.
//
// Mission hooks (folklore missions come later; everything is normal unless the flag is set):
//  - ctx.flags['english-haunt'] (read every frame, so it reacts without a rebuild): the pool-room lamp and a basement
//    corridor bulb flicker, the closed office door across from the graduate office (0105) creaks open a little and
//    shuts, and the graduate office turns cold blue.
//  - hidden spots (shown with flag 'spot:<id>'): 'english-ghost-pool' (deep end of the old pool, basement),
//    'english-ghost-stair' (Stairwell 2's first landing), 'english-ghost-room' (the graduate office of the legend).
//  - visible spots: 'english-plaque' (the Woman's Building history plaque in the Stairwell 2 hall), 'english-atrium'
//    (the gallery rail over the light well), 'english-160' (classroom 160).
import * as THREE from 'three';
import { mergeGeometries, PRESETS } from './kit.js';

// building frame (the landmark's local metres) -> world, and -> the kit's local frame (origin: door 0)
const PHI = 0.0185, cP = Math.cos(PHI), sP = Math.sin(PHI);
const W = (x, z) => [-80 + x * cP + z * sP, -25 - x * sP + z * cP];
const XD = 24.5, ZD = -16.6;                      // door 0: the north tower's arch on the Quad front
const LOC = (x, z) => [z - ZD, XD - x];
const nE = [cP, -sP], nW = [-cP, sP], nS = [sP, cP];
const dr = (x, z, n, o = {}) => ({ at: W(x, z), pin: true, n, ...o });

export const meta = {
  id: 'english', name: 'English Building', osm: 'w137490832',
  doors: [
    dr(24.5, -16.6, nE),                                                                                       // north tower (Quad)
    dr(24.5, 16.2, nE, { label: 'Enter English Building (south tower)', local: [...LOC(23.2, 16.2), 0] }),
    dr(-14.97, 32.07, nS, { label: 'Enter English Building (south porch)', local: [...LOC(-14.97, 30.8), -Math.PI / 2] }),
    dr(-27.3, 16.5, nW, { label: 'Enter English Building (Wright St)', local: [...LOC(-25.8, 16.5), Math.PI] }),
    dr(-27.3, -16.75, nW, { label: 'Enter English Building (Wright St, accessible)', local: [...LOC(-25.8, -16.75), Math.PI] }),
  ],
};

const F1 = 0, F2 = 3.8, F3 = 7.6, FB = -3.2;    // floor levels
const CB = -0.4;                                 // basement ceiling
const C = {
  cream: '#f6f2e8', cream2: '#f1ebdd', trim: '#faf7f0', taupe: '#b9a78b', taupeD: '#9c8a70', wain: '#4a3222',
  tread: '#2b211b', oak: '#c99a5e', brass: '#b8913f', red: '#e2262e', terr: '#ddd6c8', vinyl: '#e6e2d8', blue: '#2c4f95',
};

// One atlas for the painted planes: every sign, board and mural plane built above (ik.text, ik.screen and canvas planes)
// is drawn into shared pages and merged: one mesh per page for the lit ones (two-sided ones apart) and one for the unlit. Planes that animate
// (keep) stay as they are. Their colour multipliers ride in vertex colours.
function atlasPlanes(ik, keep = new Set()) {
  const S = 4096, PAD = 6, items = [], slot = new Map();
  const ok = (m) => m.isMesh && m.parent === ik.root && !keep.has(m) && !m.userData.keep && m.geometry && m.geometry.type === 'PlaneGeometry' && m.material && m.material.map && m.material.map.image;
  for (const m of ik.textMeshes) if (ok(m)) items.push(m);
  if (items.length < 2) return;
  // shelf-pack the distinct images, tallest first
  const imgs = [...new Set(items.map(m => m.material.map.image))].map(im => {
    const k = Math.min(1, (S - 2 * PAD) / im.width, (S - 2 * PAD) / im.height);
    return { im, w: Math.round(im.width * k), h: Math.round(im.height * k) };
  }).sort((a, b) => b.h - a.h);
  const pages = []; let pg = null, x = 0, y = 0, rowH = 0;
  for (const it of imgs) {
    if (!pg || x + it.w + 2 * PAD > S) { x = 0; y += rowH; rowH = 0; }
    if (!pg || y + it.h + 2 * PAD > S) { pg = { list: [], h: 0 }; pages.push(pg); x = 0; y = 0; rowH = 0; }
    it.x = x + PAD; it.y = y + PAD; it.pg = pages.length - 1; pg.list.push(it); pg.h = Math.max(pg.h, y + it.h + 2 * PAD);
    x += it.w + 2 * PAD; rowH = Math.max(rowH, it.h + 2 * PAD); slot.set(it.im, it);
  }
  const tex = pages.map(p => {
    const H = Math.ceil(p.h / 4) * 4, c = document.createElement('canvas'); c.width = S; c.height = H; const g = c.getContext('2d');
    for (const it of p.list) {
      g.drawImage(it.im, it.x, it.y, it.w, it.h);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.H = H; return t;
  });
  const groups = new Map();
  for (const m of items) {
    const mat = m.material, it = slot.get(mat.map.image), H = tex[it.pg].userData.H, lit = !mat.isMeshBasicMaterial, dbl = mat.side === THREE.DoubleSide;
    m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix), uv = g.attributes.uv, n = uv.count;
    for (let i = 0; i < n; i++) uv.setXY(i, (it.x + uv.getX(i) * it.w) / S, 1 - (it.y + (1 - uv.getY(i)) * it.h) / H);
    const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([mat.color.r, mat.color.g, mat.color.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const key = it.pg + (lit ? 'L' : 'U') + (dbl ? 'D' : ''); if (!groups.has(key)) groups.set(key, { lit, dbl, pg: it.pg, gs: [] }); groups.get(key).gs.push(g);
    ik.root.remove(m); m.geometry.dispose(); if (!mat.map.userData.shared) mat.map.dispose(); mat.dispose();
  }
  ik.textMeshes = ik.textMeshes.filter(m => !items.includes(m));
  for (const [, G] of groups) {
    const mat = G.lit ? new THREE.MeshStandardMaterial({ map: tex[G.pg], vertexColors: true, roughness: 0.7, alphaTest: 0.5, side: G.dbl ? THREE.DoubleSide : THREE.FrontSide })
      : new THREE.MeshBasicMaterial({ map: tex[G.pg], vertexColors: true, alphaTest: 0.5 });
    const me = new THREE.Mesh(mergeGeometries(G.gs), mat); me.name = 'atlas:' + (G.lit ? 'lit' : 'glow') + G.pg;
    for (const g of G.gs) g.dispose();
    ik.root.add(me); ik.textMeshes.push(me);
  }
}

// Fewer materials: plain finishes share three roughness classes and one metal, and a few textures used on a handful of
// faces borrow a neighbour's (TEXMAP). Colour stays per vertex, so the look holds while the draw calls drop.
function shareMaterials(ik, TEXMAP = {}) {
  const mat0 = ik.material.bind(ik), byTex = (t) => Object.values(PRESETS).find(q => q.tex === t);
  ik.material = (m) => {
    let s = typeof m === 'string' ? { ...PRESETS[m] } : m && m.preset ? { ...PRESETS[m.preset], ...m } : { ...(m || {}) };
    if (s.glow || s.clear !== undefined || s.window || s.map) return mat0(s);
    if (s.noShadow) s.tex = undefined;                                             // all ceilings: one smooth painted finish
    if (s.tex && TEXMAP[s.tex]) s.tex = TEXMAP[s.tex];
    if (s.tex) { const t = byTex(s.tex); if (t) { s.rough = t.rough; s.ns = t.ns; } }
    else if (s.metal) { s.rough = 0.3; s.metal = 0.85; }
    else { s.rough = (s.rough ?? 0.8) >= 0.7 ? 0.85 : 0.5; s.metal = undefined; }
    return mat0(s);
  };
}

export function build(ik, ctx) {
  shareMaterials(ik, { marble: 'terrazzo', terrazzo2: 'terrazzo' });
  const K = rotKit(ik);
  const flags = ctx.flags || {};
  ik.ambient = { sky: '#fff6ea', ground: '#8a7c68', k: 1.0, env: 0.42 };   // the upper floors'; the basement's are
  ik.keyK = 0.85;                                                           // blended in by the update below
  const PI = Math.PI;
  const L = {};                               // light indices (for the haunt effects)
  const light = (key, x, y, z, o) => { L[key] = ik.lights.length; K.light(x, y, z, o); };

  // ------------------------------------------------------------------ one atlas for door plates and small signs
  const AW = 1024, acv = document.createElement('canvas'), cells = [], later = [];
  function cell(w, h, draw) { const c = { w, h, draw }; cells.push(c); return c; }
  function packAtlas() {
    let x = 0, y = 0, row = 0;
    for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (x + c.w > AW) { x = 0; y += row + 4; row = 0; } c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h); }
    const AH = Math.ceil((y + row) / 4) * 4; acv.width = AW; acv.height = AH;
    const g = acv.getContext('2d');
    for (const c of cells) {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); c.draw(g, c.w, c.h); g.restore();
      c.u0 = (c.x + 1) / AW; c.u1 = (c.x + c.w - 1) / AW; c.v0 = 1 - (c.y + c.h - 1) / AH; c.v1 = 1 - (c.y + 1) / AH;
    }
  }
  const atex = new THREE.CanvasTexture(acv); atex.colorSpace = THREE.SRGBColorSpace; atex.anisotropy = 8;
  const SIGN = { map: atex, rough: 0.55 }, GLOW = { glow: true, map: atex };
  const SANS = 'system-ui, -apple-system, Helvetica, Arial, sans-serif';
  const TX = (g, s, x, y, px, color, weight = 700, align = 'center', maxW = 0) => {
    g.font = `${weight} ${px}px ${SANS}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${SANS}`; } }
    g.fillText(s, x, y);
  };
  // a textured quad facing ry (building frame: 0 faces +Z, PI/2 faces +X), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    K.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), undefined, () => U[k++]);
  }
  const PLQ = new Map();
  const plaque = (num) => {
    if (PLQ.has(num)) return PLQ.get(num);
    const c = cell(112, 46, (g, w, h) => {
      g.fillStyle = '#2b2b2b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8c8c8c'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6);
      TX(g, num, w / 2, h / 2 + 1, /^[A-Z]/.test(num) ? 17 : 25, '#f2efe6', 700, 'center', w - 14);
    });
    PLQ.set(num, c); return c;
  };
  const C_EXIT = cell(110, 44, (g, w, h) => { g.fillStyle = '#ece6de'; g.fillRect(0, 0, w, h); TX(g, 'EXIT', w / 2, h / 2 + 2, 30, '#e2262e', 800); });
  const C_STAIR = (n) => cell(112, 44, (g, w, h) => { g.fillStyle = '#1d1916'; g.fillRect(0, 0, w, h); TX(g, 'STAIR ' + n, w / 2, h / 2 + 1, 20, '#f1ece2', 700); });
  const C_ACC = cell(64, 64, (g, w, h) => {
    g.fillStyle = '#1d4f91'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    g.beginPath(); g.arc(30, 14, 6, 0, 7); g.fill(); g.fillRect(26, 21, 8, 18); g.fillRect(26, 34, 18, 6);
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(31, 42, 13, 0.3, 3.7); g.stroke();
  });
  const sign = (c, x, y, z, w, h, ry, glow) => later.push(() => panel(glow ? GLOW : SIGN, c, x, y, z, w, h, ry));

  // ------------------------------------------------------------------ helpers (building frame)
  // walls along x (constant z) or along z (constant x); doors: [[a, b, h]] in absolute coordinates along the wall
  const wz = (m, z, xa, xb, y0, y1, doors = [], o = {}) => K.wall(m, xa, z, xb, z, y0, y1, { thick: o.thick ?? 0.2, color: o.color ?? C.cream, openings: doors.map(([a, b, h]) => ({ at: a - xa, w: b - a, y0, y1: y0 + h })), collide: o.collide });
  const wx = (m, x, za, zb, y0, y1, doors = [], o = {}) => K.wall(m, x, za, x, zb, y0, y1, { thick: o.thick ?? 0.2, color: o.color ?? C.cream, openings: doors.map(([a, b, h]) => ({ at: a - za, w: b - a, y0, y1: y0 + h })), collide: o.collide });
  // a box on a wall face. axis 'z': the wall is at z = f, u runs along x; axis 'x': wall at x = f, u along z.
  // v is the distance out from the face along n (+1 / -1).
  const B = (m, axis, f, n, u0, u1, y0, y1, v0, v1, color) => {
    if (axis === 'z') K.box(m, u0, y0, f + n * v0, u1, y1, f + n * v1, { color });
    else K.box(m, f + n * v0, y0, u0, f + n * v1, y1, u1, { color });
  };
  const faceRy = (axis, n) => axis === 'z' ? (n > 0 ? 0 : PI) : (n > 0 ? PI / 2 : -PI / 2);
  const onFace = (axis, f, n, u, v) => axis === 'z' ? [u, f + n * v] : [f + n * v, u];
  const glowC = (c, k) => new THREE.Color(c).multiplyScalar(k);
  // a closed panelled door drawn on a wall face (centre u = c), with frame, knob, optional glass, transom and plate
  function door(axis, f, n, c, y, o = {}) {
    const w = o.w ?? 0.95, h = o.h ?? 2.25, fc = o.frame ?? '#3b2618', lc = o.color ?? '#6a4428';
    B('wood', axis, f, n, c - w / 2 - 0.09, c - w / 2, y, y + h + 0.09, 0, 0.035, fc);
    B('wood', axis, f, n, c + w / 2, c + w / 2 + 0.09, y, y + h + 0.09, 0, 0.035, fc);
    B('wood', axis, f, n, c - w / 2 - 0.09, c + w / 2 + 0.09, y + h, y + h + 0.1, 0, 0.04, fc);
    if (o.leaf !== false) {
      B('wood', axis, f, n, c - w / 2, c + w / 2, y, y + h, 0, 0.03, lc);
      for (const [a, b] of o.glass ? [[0.12, 0.95]] : [[0.12, 0.95], [1.1, h - 0.15]]) B('wood', axis, f, n, c - w / 2 + 0.12, c + w / 2 - 0.12, y + a, y + b, 0.03, 0.045, o.panel ?? lc);
      if (o.glass) B('glow', axis, f, n, c - w / 2 + 0.16, c + w / 2 - 0.16, y + 1.15, y + h - 0.2, 0.03, 0.04, o.glassC ?? glowC('#c9cfcc', 0.55));
      const k = o.hinge === 'l' ? c + w / 2 - 0.1 : c - w / 2 + 0.1;
      B('chrome', axis, f, n, k - 0.025, k + 0.025, y + 0.98, y + 1.04, 0.03, 0.09, '#c9b27a');
    }
    if (o.transom) { B('glow', axis, f, n, c - w / 2, c + w / 2, y + h + 0.14, y + h + 0.5, 0.0, 0.02, glowC(o.transom, o.tk ?? 0.7)); B('wood', axis, f, n, c - w / 2 - 0.09, c + w / 2 + 0.09, y + h + 0.5, y + h + 0.58, 0, 0.04, fc); }
    if (o.plate) { const [px, pz] = onFace(axis, f, n, c + (o.hinge === 'l' ? -1 : 1) * (w / 2 + 0.3), 0.03); sign(plaque(o.plate), px, y + 1.55, pz, 0.24, 0.1, faceRy(axis, n)); }
  }
  // a run of numbered doors on one wall face: list [[u, plate, opts?], ...]
  const doors = (axis, f, n, y, list, base = {}) => { for (const [u, p, o] of list) door(axis, f, n, u, y, { plate: p, transom: '#d6dcda', tk: 0.32, ...base, ...(o || {}) }); };
  // an open doorway's casing and a leaf swung back into the room (the opening itself is in the wall)
  function openDoor(axis, f, n, c, y, w, o = {}) {
    const h = o.h ?? 2.25, fc = o.frame ?? '#3b2618';
    for (const s of [-1, 1]) B('wood', axis, f, n, c + s * (w / 2 + 0.045) - 0.045, c + s * (w / 2 + 0.045) + 0.045, y, y + h + 0.09, -0.12, 0.04, fc);
    B('wood', axis, f, n, c - w / 2 - 0.09, c + w / 2 + 0.09, y + h, y + h + 0.1, -0.12, 0.04, fc);
    // the leaf: hinged at c - w/2 on the far side, swung 100 degrees into the room
    if (o.leaf !== false) B('wood', axis, f, n, c - w / 2 - 0.02, c - w / 2 + 0.03, y, y + h - 0.02, -0.15, -0.15 - (w - 0.06), o.color ?? '#6a4428');
    if (o.plate) { const [px, pz] = onFace(axis, f, n, c + w / 2 + 0.3, 0.03); sign(plaque(o.plate), px, y + 1.55, pz, 0.24, 0.1, faceRy(axis, n)); }
  }
  // dark wood wainscot (or a painted band) along a wall face from a to b, skipping gaps [[a, b]]
  function wains(axis, f, n, a, b, y, h, gaps = [], o = {}) {
    const m = o.m ?? 'wood', col = o.color ?? C.wain;
    let u = a; const runs = [];
    for (const [ga, gb] of [...gaps].sort((p, q) => p[0] - q[0])) { if (ga > u) runs.push([u, ga]); u = Math.max(u, gb); }
    if (b > u) runs.push([u, b]);
    for (const [ra, rb] of runs) {
      B(m, axis, f, n, ra, rb, y, y + h, 0, o.d ?? 0.025, col);
      if (o.cap !== false) B(m, axis, f, n, ra, rb, y + h, y + h + 0.05, 0, (o.d ?? 0.025) + 0.025, o.capColor ?? col);
      if (o.base !== false) B('paint', axis, f, n, ra, rb, y, y + 0.14, 0, (o.d ?? 0.025) + 0.015, o.baseColor ?? '#2a1f18');
      if (o.panels) for (let p = ra + 0.15; p + 0.9 < rb - 0.1; p += 1.05) B(m, axis, f, n, p, p + 0.9, y + 0.25, y + h - 0.15, o.d ?? 0.025, (o.d ?? 0.025) + 0.012, o.panelColor ?? col);
    }
  }
  // gaps for wains() from a door list
  const gapsOf = (list, w = 1.15) => list.map(([u]) => [u - w / 2 - 0.05, u + w / 2 + 0.05]);
  // quad with a chosen facing (flip the winding if needed)
  function quadF(m, a, b, c, d, want, color) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (nn[0] * want[0] + nn[1] * want[1] + nn[2] * want[2] < 0) K.quad(m, a, d, c, b, color); else K.quad(m, a, b, c, d, color);
  }
  // a beam in the x-y plane from (x0, y0) to (x1, y1) at z, cross-section h (in-plane) x w (along z)
  function beamXY(m, x0, y0, x1, y1, z, h, w, color) {
    const L2 = Math.hypot(x1 - x0, y1 - y0); if (L2 < 1e-3) return;
    K.geo(m, new THREE.BoxGeometry(L2, h, w), (x0 + x1) / 2, (y0 + y1) / 2, z, { rz: Math.atan2(y1 - y0, x1 - x0), color });
  }
  // crown moulding along a wall face
  const crown = (axis, f, n, a, b, y, col = C.trim) => { B('paint', axis, f, n, a, b, y - 0.12, y, 0, 0.06, col); B('paint', axis, f, n, a, b, y - 0.05, y, 0.06, 0.12, col); };
  // a globe pendant like the stair hall's: rods, brass ring, a glowing bowl
  function globe(x, y, z) {
    K.tube('metal', [x, y, z], [x, y - 0.55, z], 0.01, 4);
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; K.tube('metal', [x, y - 0.55, z], [x + Math.cos(a) * 0.27, y - 0.8, z + Math.sin(a) * 0.27], 0.007, 4); }
    K.geo('metal', new THREE.TorusGeometry(0.29, 0.015, 5, 22), x, y - 0.8, z, { rx: PI / 2, color: C.brass });
    K.geo('glow', new THREE.SphereGeometry(0.3, 18, 8, 0, PI * 2, PI / 2, PI / 2), x, y - 0.8, z, { color: glowC('#fff2dc', 2.6) });
  }
  // a caged bulb (basement)
  function cagedBulb(x, y, z, on = true) {
    K.cyl('metal', x, y - 0.06, z, 0.07, 0.07, 0.06, { color: '#3a3d3a', seg: 10 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; K.tube('metal', [x + Math.cos(a) * 0.06, y - 0.06, z + Math.sin(a) * 0.06], [x + Math.cos(a) * 0.09, y - 0.3, z + Math.sin(a) * 0.09], 0.005, 3); }
    if (on) K.geo('glow', new THREE.SphereGeometry(0.06, 10, 6), x, y - 0.18, z, { color: glowC('#ffcf8a', 4) });
  }
  // an iMac on a desk top at height y, facing ry (the screen faces +z of its own frame turned by ry)
  function imac(x, y, z, ry, on) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc];
    K.boxC('steel', x, y, z, 0.2, 0.012, 0.17, { ry, color: '#c9ccd0' });
    let [px, pz] = P(0, 0.03); K.boxC('steel', px, y, pz, 0.05, 0.16, 0.025, { ry, color: '#c9ccd0' });
    [px, pz] = P(0, 0.0); K.boxC('steel', px, y + 0.1, pz, 0.56, 0.43, 0.03, { ry, color: '#c9ccd0' });
    [px, pz] = P(0, -0.017); K.boxC(on ? 'glow' : 'plastic', px, y + 0.2, pz, 0.52, 0.3, 0.005, { ry, color: on ? glowC(on, 1.0) : '#0f1013' });
    [px, pz] = P(0, -0.3); K.boxC('plastic', px, y, pz, 0.42, 0.012, 0.13, { ry, color: '#e8e8ea' });
  }
  // the brown theatre seat of classroom 160 (faces ry)
  function tseat(x, y, z, ry) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc];
    K.boxC('plastic', x, y + 0.4, z, 0.48, 0.05, 0.4, { ry, color: '#5a3427' });
    let [px, pz] = P(0, -0.24); K.boxC('plastic', px, y + 0.42, pz, 0.5, 0.62, 0.05, { ry, color: '#5a3427' });
    for (const sd of [-1, 1]) {
      [px, pz] = P(sd * 0.27, -0.02); K.boxC('wood', px, y + 0.62, pz, 0.05, 0.035, 0.36, { ry, color: '#c98a3a' });
      [px, pz] = P(sd * 0.27, -0.12); K.boxC('metal', px, y, pz, 0.04, 0.62, 0.08, { ry, color: '#3a2b24' });
    }
  }
  // a wooden captain's armchair (stair hall)
  function armchair(x, z, ry, y = 0) {
    const Cc = Math.cos(ry), S = Math.sin(ry), P = (lx, lz) => [x + lx * Cc + lz * S, z - lx * S + lz * Cc], col = '#6a3f22';
    K.boxC('wood', x, y + 0.42, z, 0.5, 0.05, 0.46, { ry, color: col });
    for (const [lx, lz] of [[-0.22, -0.2], [0.22, -0.2], [0.22, 0.2], [-0.22, 0.2]]) { const [px, pz] = P(lx, lz); K.boxC('wood', px, y, pz, 0.04, 0.42, 0.04, { ry, color: col }); }
    let [px, pz] = P(0, -0.22); K.boxC('wood', px, y + 0.72, pz, 0.5, 0.12, 0.04, { ry, color: col });
    for (const lx of [-0.15, 0, 0.15]) { [px, pz] = P(lx, -0.22); K.boxC('wood', px, y + 0.47, pz, 0.03, 0.25, 0.025, { ry, color: col }); }
    for (const sd of [-1, 1]) { [px, pz] = P(sd * 0.25, -0.02); K.boxC('wood', px, y + 0.64, pz, 0.05, 0.03, 0.44, { ry, color: col }); [px, pz] = P(sd * 0.25, 0.17); K.boxC('wood', px, y + 0.45, pz, 0.03, 0.2, 0.03, { ry, color: col }); }
  }
  // a cast-iron radiator along x or z
  function radiator(x, z, len, alongX, y = 0) {
    const n = Math.round(len / 0.07);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * len / n;
      if (alongX) K.boxC('paint', x + u, y + 0.08, z, 0.045, 0.72, 0.2, { color: '#e9e7e1' }); else K.boxC('paint', x, y + 0.08, z + u, 0.2, 0.72, 0.045, { color: '#e9e7e1' });
    }
    if (alongX) K.solidBox(x - len / 2, z - 0.12, x + len / 2, z + 0.12, y, y + 0.8); else K.solidBox(x - 0.12, z - len / 2, x + 0.12, z + len / 2, y, y + 0.8);
  }
  // an EXIT sign (red letters on a white housing), facing ry
  const exitSign = (x, y, z, ry) => {
    const dx = Math.sin(ry) * 0.05, dz = Math.cos(ry) * 0.05;
    K.boxC('plastic', x - dx, y - 0.09, z - dz, Math.abs(Math.cos(ry)) * 0.36 + 0.06, 0.18, Math.abs(Math.sin(ry)) * 0.36 + 0.06, { color: '#ece6de' });
    sign(C_EXIT, x + dx * 0.25, y, z + dz * 0.25, 0.34, 0.14, ry, true);
  };
  // a ceiling slab with flush light panels in a row
  const panels = (x0, x1, z, y, alongX = true, step = 4.2, k = 2.6) => { for (let u = x0; u <= x1 + 0.01; u += step) alongX ? K.lightPanel(u, y, z, 1.25, 0.32, { k }) : K.lightPanel(z, y, u, 0.32, 1.25, { k }); };
  // the way out through any door but the first: frame, the leaves swung out, daylight beyond, a mat, and the exit
  function outDoor(X, Z, nx, nz, di, o = {}) {
    const w = o.w ?? 1.8, h = o.h ?? 2.5, t = o.t ?? 0.3, tx = nz, tz = -nx;
    const at = (u, v) => [X + tx * u + nx * v, Z + tz * u + nz * v];
    const bx = (m, u0, u1, y0, y1, v0, v1, col) => { const [a, b] = at(u0, v0), [c, d] = at(u1, v1); K.box(m, a, y0, b, c, y1, d, { color: col }); };
    const fc = o.frameColor ?? '#efeae0', fm = o.frame ?? 'paint';
    bx(fm, -w / 2 - 0.1, -w / 2, 0, h + 0.1, -0.03, t); bx(fm, w / 2, w / 2 + 0.1, 0, h + 0.1, -0.03, t);
    bx(fm, -w / 2 - 0.1, w / 2 + 0.1, h, h + 0.12, -0.03, t);
    if (o.slide) for (const s of [-1, 1]) bx('glass', s * (w / 2 - 0.2), s * (w - 0.1), 0.02, h - 0.04, t * 0.5 - 0.02, t * 0.5 + 0.02);
    else for (const s of [-1, 1]) bx(o.leaf ?? 'paint', s * (w / 2 - 0.03) - 0.025, s * (w / 2 - 0.03) + 0.025, 0.02, h - 0.04, t + 0.02, t + 0.02 + w / 2 - 0.05, o.leafColor ?? '#f2efe6');
    bx('window', -w / 2 - 0.3, w / 2 + 0.3, -0.1, h + 0.3, t + 0.62, t + 0.64);
    bx('concrete', -w / 2 - 0.3, w / 2 + 0.3, -0.06, 0, -0.02, t + 0.64, '#a39d92');
    bx('matte', -w / 2 + 0.05, w / 2 - 0.05, 0, 0.012, -1.1, -0.04, o.mat ?? '#2a2b2e');
    K.floorZone([at(-w / 2, -0.2), at(w / 2, -0.2), at(w / 2, t + 0.6), at(-w / 2, t + 0.6)], 0);
    K.solid([at(-w / 2 - 0.5, t + 0.5), at(w / 2 + 0.5, t + 0.5), at(w / 2 + 0.5, t + 1.1), at(-w / 2 - 0.5, t + 1.1)], -1, 3);
    const [ex, ez] = at(0, t * 0.5 + 0.1); K.exit(ex, ez, { door: di, r: o.r ?? Math.max(0.9, w * 0.5) });
  }
  // a semicircular fanlight (glow) with radiating white muntins on a wall face, centred u at spring height ys
  function fanlight(axis, f, n, u, ys, r) {
    const g = new THREE.CircleGeometry(r, 16, 0, PI);
    const [px, pz] = onFace(axis, f, n, u, 0.02), ry = faceRy(axis, n);
    K.geo('glow', g, px, ys, pz, { ry, color: glowC('#f1f3ef', 1.3) });
    for (let i = 1; i < 6; i++) { const a = i / 6 * PI, [qx, qz] = onFace(axis, f, n, u + Math.cos(a) * r, 0.03); K.tube('paint', [px, ys, pz], [qx, ys + Math.sin(a) * r, qz], 0.018, 4); }
    const ring = new THREE.RingGeometry(r, r + 0.12, 16, 1, 0, PI);
    const [rx, rz] = onFace(axis, f, n, u, 0.035);
    K.geo('paint', ring, rx, ys, rz, { ry, color: C.trim });
    B('paint', axis, f, n, u - r - 0.12, u + r + 0.12, ys - 0.1, ys, 0, 0.05, C.trim);
  }

  // ================================================================== FIRST FLOOR (01)
  // ---- the north tower's vestibule (C0180) and its arched door (door 0)
  K.floor('marble', 21.3, -18.5, 24.5, -14.7, F1, { color: '#d8d2c5' });
  K.ceiling('paint', 21.3, -18.5, 24.5, -14.7, 4.45, { color: C.trim });
  wx('plaster', 24.62, -18.7, -14.5, F1, 4.6, [[-17.5, -15.7, 2.5]], { thick: 0.25 });
  wz('plaster', -18.6, 21.1, 24.75, F1, 4.6); wz('plaster', -14.6, 21.1, 24.75, F1, 4.6);
  ik.entrance({ w: 1.8, h: 2.5, frame: 'paint', frameColor: '#efeae0', door: 'paint', mat: '#3a2d24' });
  B('glow', 'x', 24.5, -1, -17.4, -15.8, 2.62, 3.22, 0, 0.02, glowC('#eef1ec', 1.2));          // transom
  B('paint', 'x', 24.5, -1, -17.5, -15.7, 2.5, 2.62, 0, 0.05, C.trim); B('paint', 'x', 24.5, -1, -16.62, -16.58, 2.62, 3.22, 0.02, 0.04, C.trim);
  fanlight('x', 24.5, -1, -16.6, 3.32, 0.82);
  for (const [z, n] of [[-18.5, 1], [-14.7, -1]]) wains('z', z, n, 21.3, 24.5, F1, 1.0, [], { m: 'paint', color: C.cream2, d: 0.02, capColor: C.trim, panels: true, panelColor: '#ece5d6' });
  K.geo('glow', new THREE.SphereGeometry(0.22, 16, 6, 0, PI * 2, PI / 2, PI / 2), 22.9, 4.45, -16.6, { color: glowC('#fff2dc', 2.4) });
  K.geo('metal', new THREE.TorusGeometry(0.22, 0.012, 5, 20), 22.9, 4.44, -16.6, { rx: PI / 2, color: C.brass });
  // inner doors into the hall, held open
  wx('plaster', 21.2, -19.0, -14.4, F1, 4.6, [[-18.0, -15.2, 2.9]]);
  for (const z of [-18.0, -15.2]) B('paint', 'x', 21.2, 1, z - 0.05, z + 0.05, F1, 3.0, -0.1, 0.12, '#efeae0');
  B('paint', 'x', 21.2, 1, -18.05, -15.15, 2.9, 3.02, -0.1, 0.12, '#efeae0');
  for (const [z, s] of [[-17.97, 1], [-15.23, -1]]) K.box('paint', 21.32, F1 + 0.02, z, 22.7, 2.85, z + s * 0.05, { color: '#efeae0' });

  // ---- the north hall and corridor (C0179 oak, C0178 / C0176 polished vinyl), fire doors at X -15.75
  K.floor('terrazzo', -24.25, -18.9, 5.6, -14.75, F1, { color: C.terr });
  K.floor('oak', 5.6, -18.9, 21.2, -14.75, F1, { color: C.oak });
  K.floor('terrazzo', -20.3, -19.42, -18.37, -18.9, F1, { color: C.terr });                     // into the north lobby
  K.floor('carpet', 3.0, -19.42, 4.0, -18.9, F1, { color: '#8a7f6c' });                          // into 160
  K.ceiling('paint', -24.25, -18.9, 21.2, -14.75, 3.6, { color: '#f1ece2' });
  const nNorth = [[-22.6], [10.4, '0111'], [17.1, '0109']];
  wz('plaster', -19.15, -24.45, 21.1, F1, F2, [[-20.3, -18.37, 3.0], [3.0, 4.0, 2.3]], { thick: 0.5 });
  doors('z', -18.9, 1, F1, [[10.4, '0111'], [17.1, '0109']]);
  openDoor('z', -18.9, 1, 3.5, F1, 1.0, { plate: '160', color: '#7a4e2c' });
  wz('plaster', -14.65, -24.45, 5.6, F1, F2, [[-22.7, -20.75, 3.0], [-6.62, -4.22, 3.0]]);
  wz('plaster', -14.65, 12.56, 21.1, F1, F2);
  doors('z', -14.75, -1, F1, [[-11.0, '0125'], [1.6, '0123'], [16.8, '0107']]);
  wains('z', -18.9, 1, -24.2, 21.1, F1, 1.15, [[-20.35, -18.32], [2.9, 4.1], ...gapsOf(nNorth.slice(1))], { panels: true, panelColor: '#563a27' });
  wains('z', -14.75, -1, -24.2, 21.1, F1, 1.15, [[-22.75, -20.7], [-6.67, -4.17], [5.6, 12.6], ...gapsOf([[-11.0], [1.6], [16.8]])], { panels: true, panelColor: '#563a27' });
  crown('z', -18.9, 1, -24.2, 21.1, 3.6); crown('z', -14.75, -1, -24.2, 21.1, 3.6);
  // the fire doors (held open on magnets)
  for (const z of [-18.85, -14.8]) B('wood', 'x', -15.75, 1, z - 0.06, z + 0.06, F1, 2.85, -0.12, 0.12, '#5a3a22');
  B('wood', 'x', -15.75, 1, -18.9, -14.75, 2.72, 2.85, -0.12, 0.12, '#5a3a22');
  for (const [z, s] of [[-18.85, 1], [-14.8, -1]]) K.box('wood', -15.7, F1 + 0.02, z + s * 0.04, -13.65, 2.68, z + s * 0.09, { color: '#7a4e2c' });
  exitSign(-15.75, 3.1, -16.8, PI / 2); exitSign(-15.75, 3.1, -16.8, -PI / 2);
  panels(-22.5, 19.5, -16.8, 3.6, true, 4.6, 2.6);
  globe(8.5, 3.6, -16.8); globe(16.5, 3.6, -16.8);
  light('north', 12.0, 3.0, -16.8, { color: '#fff0dc', k: 7, dist: 15 });
  for (const [x, seed] of [[-9.0, 3], [-2.6, 7]]) {
    K.box('wood', x - 0.75, 1.35, -18.9, x + 0.75, 2.35, -18.86, { color: '#5a3a22' });
    K.text('', x, 1.85, -18.85, { w: 1.4, h: 0.9, bg: '#b88b5c', lines: [''], px: 256, draw: (g, Wd, H) => {
      let s = seed * 977 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 9; i++) { const w = Wd * (0.14 + r() * 0.12), h = H * (0.22 + r() * 0.2), x0 = r() * (Wd - w), y0 = r() * (H - h);
        g.fillStyle = ['#f5f1e6', '#13294b', '#e84a27', '#f3d36b', '#ffffff', '#9cc4e4'][Math.floor(r() * 6)]; g.fillRect(x0, y0, w, h);
        g.fillStyle = 'rgba(30,30,30,0.55)'; for (let k = 0; k < 4; k++) g.fillRect(x0 + w * 0.1, y0 + h * (0.2 + k * 0.17), w * (0.5 + r() * 0.3), h * 0.05);
        g.fillStyle = '#c62828'; g.beginPath(); g.arc(x0 + w / 2, y0 + 6, 4, 0, PI * 2); g.fill(); }
    } });
  }
  K.box('wood', -13.0, 0.42, -18.88, -11.4, 0.47, -18.45, { color: '#6a3f22' });
  for (const x of [-12.9, -11.56]) K.box('wood', x, 0, -18.83, x + 0.06, 0.42, -18.5, { color: '#4a2c18' });
  K.solidBox(-13.0, -18.9, -11.4, -18.4, F1, 0.5);
  armchair(19.6, -18.3, 0); armchair(20.3, -18.3, -0.2);
  // the north lobby (C0176 spur) to 0151 / 0156 / 0158
  K.floor('terrazzo', -20.95, -22.16, -9.03, -19.42, F1, { color: C.terr });
  K.ceiling('paint', -20.95, -22.16, -9.03, -19.42, 3.3, { color: '#f1ece2' });
  wz('plaster', -22.26, -21.05, -8.93, F1, F2); wx('plaster', -21.05, -22.36, -19.4, F1, F2); wx('plaster', -8.93, -22.36, -19.4, F1, F2);
  doors('z', -22.16, 1, F1, [[-18.6, '0151'], [-13.6, '0156'], [-10.4, '0158']]);
  doors('x', -20.95, 1, F1, [[-20.8, '0153']]); doors('x', -9.03, -1, F1, [[-20.8, '0145']]);
  K.lightPanel(-15.0, 3.3, -20.8, 1.25, 0.32, { k: 2.4 });

  // ---- the Wright Street accessible entrance (C0177, door 4): automatic doors both ends
  K.floor('tile', -26.95, -18.45, -24.45, -15.05, F1, { color: '#cfcac0' });
  K.ceiling('paint', -26.95, -18.45, -24.45, -15.05, 3.0, { color: '#f1ece2' });
  wx('plaster', -27.12, -18.65, -14.85, F1, F2, [[-17.6, -15.9, 2.5]], { thick: 0.35 });
  wz('plaster', -18.55, -27.3, -24.25, F1, F2); wz('plaster', -14.95, -27.3, -24.25, F1, F2);
  wx('plaster', -24.35, -19.4, -14.55, F1, F2, [[-17.6, -15.9, 2.6]]);
  outDoor(-26.95, -16.75, -1, 0, 4, { w: 1.7, h: 2.5, t: 0.35, slide: true, frame: 'metal', frameColor: '#3a3d40' });
  for (const s of [-1, 1]) K.box('glass', -24.37, F1 + 0.02, -16.75 + s * 0.65, -24.33, 2.5, -16.75 + s * 1.55, {});
  B('metal', 'x', -24.35, 1, -17.7, -15.8, 2.5, 2.65, -0.12, 0.12, '#3a3d40');
  K.boxC('metal', -25.0, F1, -18.2, 0.1, 1.0, 0.06, { color: '#9aa0a6' }); sign(C_ACC, -25.0, 0.9, -18.16, 0.1, 0.1, 0);
  K.lightPanel(-25.7, 3.0, -16.75, 0.6, 0.6, { k: 2.4 });

  // ---- the west corridor (C0176 / C0175 / C0172): STAIR3, the lift
  K.floor('terrazzo', -22.7, -14.75, -20.75, 14.34, F1, { color: C.terr });
  K.ceiling('paint', -22.7, -14.75, -20.75, 14.34, 3.4, { color: '#f1ece2' });
  wx('plaster', -22.8, -14.55, 14.24, F1, F2, [[2.85, 4.94, 2.4]]);
  wx('plaster', -20.65, -14.55, 14.24, F1, F2);
  const fW = [[-10.5, '0150'], [7.6, '0144'], [10.8, '0142']], fE = [[-9.9, '0149'], [-5.6, '0149B'], [3.4, '0143A'], [9.0, '0143']];
  doors('x', -22.7, 1, F1, fW); doors('x', -20.75, -1, F1, fE);
  for (const s of [-1, 1]) door('x', -22.7, 1, -4.0 + s * 0.5, F1, { w: 0.95, color: '#5e4430', glass: true, hinge: s < 0 ? 'r' : 'l' });
  door('x', -20.75, -1, 0.2, F1, { w: 1.1, glass: true, color: '#7b5a3a' }); sign(C_STAIR(3), -20.72, 2.62, 0.2, 0.34, 0.13, -PI / 2);
  // the lift in its niche (drawn; you take the stairs)
  K.box('plaster', -23.58, F1, 2.85, -23.38, 3.4, 4.94, { color: C.cream });
  for (const z of [2.85, 4.94]) K.box('plaster', -23.38, F1, z - 0.1, -22.8, 3.4, z + 0.1, { color: C.cream });
  K.box('steel', -23.38, F1, 3.35, -23.34, 2.2, 4.45, { color: '#b9bdc2' }); K.box('steel', -23.37, F1, 3.89, -23.33, 2.2, 3.91, { color: '#7d8186' });
  K.box('steel', -23.38, 2.2, 3.25, -23.32, 2.32, 4.55, { color: '#9aa0a6' });
  K.boxC('steel', -22.75, 1.0, 5.25, 0.04, 0.22, 0.1, { color: '#b9bdc2' });
  wains('x', -22.7, 1, -14.6, 14.3, F1, 1.15, [[-4.65, -3.35], [2.8, 5.0], ...gapsOf(fW)], { panels: true, panelColor: '#563a27' });
  wains('x', -20.75, -1, -14.6, 14.3, F1, 1.15, [[-0.5, 0.9], ...gapsOf(fE)], { panels: true, panelColor: '#563a27' });
  panels(-12.5, 12.5, -21.72, 3.4, false, 5.0, 2.4);

  // ---- the south corridor (C0172) from the Wright Street door to the Stairwell 2 hall
  K.floor('terrazzo', -27.0, 14.34, 5.5, 18.6, F1, { color: '#e3ddd0' });
  K.ceiling('paint', -24.45, 14.34, 5.5, 18.6, 3.4, { color: '#f1ece2' });
  K.ceiling('paint', -27.0, 14.34, -24.45, 18.6, 3.0, { color: '#f1ece2' });
  wz('plaster', 14.24, -27.3, 5.6, F1, F2, [[-22.7, -20.75, 3.0], [-6.62, -4.22, 3.0]]);
  wz('plaster', 18.7, -27.3, 5.6, F1, F2, [[-14.25, -12.87, 2.6]]);
  const gN = [[-18.6, '0143'], [-11.5, '0135'], [2.2, '0113']], gS = [[-21.8, '0140A'], [-7.2, '0134'], [-0.2, '0108']];
  doors('z', 14.34, 1, F1, gN); doors('z', 18.6, -1, F1, gS);
  openDoor('z', 18.6, -1, -13.56, F1, 1.38, { leaf: false });
  wains('z', 14.34, 1, -24.4, 5.5, F1, 1.15, [[-22.75, -20.7], [-6.67, -4.17], ...gapsOf(gN)], { panels: true, panelColor: '#563a27' });
  wains('z', 18.6, -1, -24.4, 5.5, F1, 1.15, [[-14.35, -12.77], ...gapsOf(gS)], { panels: true, panelColor: '#563a27' });
  crown('z', 14.34, 1, -24.4, 5.5, 3.4); crown('z', 18.6, -1, -24.4, 5.5, 3.4);
  for (let x = -22.0; x < 4; x += 4.2) K.lightPanel(x, 3.4, 16.47, 1.25, 0.32, { k: 3.0 });
  K.tube('paint', [-24.3, 3.18, 18.45], [5.4, 3.18, 18.45], 0.05, 8);
  K.box('steel', -3.5, 0.0, 18.15, -2.95, 0.95, 18.6, { color: '#b9bdc2', collide: true });
  K.bin(4.6, 15.0, { color: '#2e5a3a' });
  // the Wright Street end: double doors with sidelights and a transom (seen down the corridor in the stair photo)
  wx('plaster', -24.55, 14.14, 18.8, F1, F2, [[15.6, 17.4, 2.4]]);
  for (const s of [-1, 1]) B('wood', 'x', -24.55, 1, 16.5 + s * 0.87 - 0.025, 16.5 + s * 0.87 + 0.025, F1, 2.3, 0.1, 0.98, '#7a4e2c');   // the inner doors, held open
  for (const s of [-1, 1]) B('glow', 'x', -24.55, 1, 16.5 + s * 1.12 - 0.15, 16.5 + s * 1.12 + 0.15, 0.4, 2.1, 0.0, 0.02, glowC('#e6efe9', 1.1));
  B('glow', 'x', -24.55, 1, 15.25, 17.75, 2.45, 2.95, 0, 0.02, glowC('#e6efe9', 1.0));
  for (const u of [15.22, 15.55, 17.45, 17.78]) B('wood', 'x', -24.55, 1, u - 0.04, u + 0.04, F1, 2.95, 0, 0.06, '#5a3a22');
  B('wood', 'x', -24.55, 1, 15.18, 17.82, 2.3, 2.45, 0, 0.06, '#5a3a22'); B('wood', 'x', -24.55, 1, 15.18, 17.82, 2.95, 3.05, 0, 0.06, '#5a3a22');
  exitSign(-24.5, 3.25, 16.5, PI / 2);
  // its vestibule (0174) and the outer door (door 3)
  wx('plaster', -27.12, 14.14, 18.8, F1, F2, [[15.65, 17.35, 2.5]], { thick: 0.35 });
  outDoor(-26.95, 16.5, -1, 0, 3, { w: 1.7, h: 2.5, t: 0.35, leaf: 'wood', leafColor: '#8a5a34' });
  K.lightPanel(-25.8, 3.0, 16.5, 0.6, 0.6, { k: 2.4 });
  // the two doorways into the Stairwell 2 hall, doors held open (EXIT over both)
  wx('plaster', 5.55, 14.14, 18.8, F1, F2, [[14.6, 16.4, 2.75], [16.8, 18.6, 2.75]]);
  for (const [a, b] of [[14.6, 16.4], [16.8, 18.6]]) {
    for (const s of [1, -1]) { B('paint', 'x', 5.55, s, a - 0.16, a, F1, 2.95, -0.1, 0.12, '#d9d0bd'); B('paint', 'x', 5.55, s, b, b + 0.16, F1, 2.95, -0.1, 0.12, '#d9d0bd'); B('paint', 'x', 5.55, s, a - 0.16, b + 0.16, 2.75, 2.95, -0.1, 0.13, '#d9d0bd'); }
    for (const z of [a + 0.03, b - 0.07]) K.box('wood', 4.7, F1, z, 5.45, 2.7, z + 0.04, { color: '#2e2b30' });
    exitSign(5.69, 3.25, (a + b) / 2, PI / 2);
  }

  // ---- the Stairwell 2 hall (C0171; "UIUC English Stairs"): oak floor, globes, radiator, armchairs
  K.floor('oak', 5.6, 14.5, 21.2, 18.6, F1, { color: C.oak });
  K.ceiling('paint', 5.6, 14.5, 21.2, 18.6, 3.7, { color: C.trim });
  wz('plaster', 14.4, 12.56, 21.1, F1, F2); wz('plaster', 18.7, 5.45, 21.1, F1, F2);
  const iS = [[7.6, '0106'], [12.3, '0104'], [18.6, '0100']];
  doors('z', 18.6, -1, F1, iS); doors('z', 14.5, 1, F1, [[18.6, '0102']]);
  wains('z', 18.6, -1, 5.6, 21.1, F1, 0.16, gapsOf(iS), { m: 'paint', color: '#e3dccb', cap: false, base: false });
  crown('z', 18.6, -1, 5.6, 21.1, 3.7); crown('z', 14.5, 1, 12.56, 21.1, 3.7);
  for (const [z, r] of [[18.25, 0.05], [18.0, 0.035]]) K.tube('paint', [5.7, 3.45, z], [21.0, 3.45, z], r, 8);
  K.tube('paint', [5.8, 3.4, 18.4], [5.8, 3.4, 14.6], 0.06, 8);
  globe(9.0, 3.7, 16.6); globe(15.5, 3.7, 16.6);
  light('hall', 11.5, 3.2, 16.6, { color: '#fff0dc', k: 10, dist: 16 });
  radiator(10.6, 14.78, 1.2, true);
  armchair(11.8, 15.05, 0.3); armchair(6.15, 17.6, PI / 2 + 0.2); armchair(6.15, 15.4, PI / 2);
  K.box('metal', 20.9, 1.0, 14.6, 21.05, 2.0, 15.4, { color: '#3c3f44' });
  // the STAIRWELL 2 sign (read from the photo) and the arrow placard beside it
  K.text('', 13.05, 1.55, 14.53, { w: 0.34, h: 0.46, ry: 0, bg: '#1d1916', lines: [''], px: 256, draw: (g, Wd, H) => {
    g.fillStyle = '#f1ece2'; g.textAlign = 'center';
    const ln = (s, y, sz, wt = 700) => { g.font = `${wt} ${H * sz}px system-ui, sans-serif`; g.fillText(s, Wd / 2, H * y); };
    ln('STAIRWELL 2', 0.09, 0.07); ln('NO ROOF ACCESS', 0.16, 0.045, 600); ln('FLOOR', 0.25, 0.08); ln('1', 0.5, 0.34, 800);
    ln('EXIT DISCHARGE', 0.74, 0.05, 600); ln('THIS LEVEL', 0.8, 0.05, 600); ln('FLOOR G TO 3', 0.92, 0.07);
  } });
  // the history plaque (visible spot)
  K.box('metal', 16.45, 1.17, 14.5, 17.55, 1.93, 14.53, { color: '#6a4f24' });
  K.text('', 17.0, 1.55, 14.535, { w: 1.0, h: 0.7, bg: '#7a5c2a', lines: [''], px: 512, draw: (g, Wd, H) => {
    g.strokeStyle = '#d9c07a'; g.lineWidth = 6; g.strokeRect(10, 10, Wd - 20, H - 20);
    g.fillStyle = '#f0dc9a'; g.textAlign = 'center';
    g.font = `700 ${H * 0.1}px Georgia, "Times New Roman", serif`; g.fillText("THE WOMAN'S BUILDING", Wd / 2, H * 0.17);
    g.font = `600 ${H * 0.058}px Georgia, serif`; g.fillText('Dedicated October 16, 1905', Wd / 2, H * 0.29);
    g.font = `500 ${H * 0.05}px Georgia, serif`;
    ['McKim, Mead & White, architects', 'Household science, social rooms for women students,', 'a gymnasium on the second floor', 'and a swimming pool on the lower level.', 'Bevier Hall 1947  ·  English Building 1956']
      .forEach((s, i) => g.fillText(s, Wd / 2, H * (0.42 + i * 0.1)));
  } });
  K.spot('english-plaque', 17.0, 15.3, 'Read the plaque', (g) => g.hud && g.hud.toast("The Woman's Building, 1905",
    "Dedicated on 16 October 1905, the day Edmund J. James was installed as president, McKim, Mead & White's Georgian Revival building was the women students' own: household science, social rooms, a 92 by 50 ft gymnasium upstairs and a pool on the lower level. Bevier Hall from 1947; the English Building since 1956.", 9000));
  K.npc(19.0, 16.4, { pose: 'walk', path: [[19.0, 16.4], [-23.0, 16.4]], speed: 1.0, seed: 5 });
  K.npc(12.2, 16.9, { ry: -PI / 2, pose: 'stand', seed: 23, name: 'Student', say: ['Creative writing readings are on the board upstairs. Free pizza, it says.', 'Have you heard the stories about this building? Everyone has.'] });

  // ---- the south tower's vestibule (C0170) and its arched door (door 1)
  K.floor('marble', 21.3, 14.1, 24.5, 18.3, F1, { color: '#d8d2c5' });
  K.ceiling('paint', 21.3, 14.1, 24.5, 18.3, 4.45, { color: C.trim });
  wx('plaster', 24.62, 13.9, 18.5, F1, 4.6, [[15.35, 17.05, 2.5]], { thick: 0.25 });
  wz('plaster', 14.0, 21.1, 24.75, F1, 4.6); wz('plaster', 18.4, 21.1, 24.75, F1, 4.6);
  wx('plaster', 21.2, 13.9, 18.9, F1, 4.6, [[14.9, 17.5, 2.9]]);
  for (const z of [14.9, 17.5]) B('paint', 'x', 21.2, 1, z - 0.05, z + 0.05, F1, 3.0, -0.1, 0.12, '#efeae0');
  B('paint', 'x', 21.2, 1, 14.85, 17.55, 2.9, 3.02, -0.1, 0.12, '#efeae0');
  outDoor(24.5, 16.2, 1, 0, 1, { w: 1.7, h: 2.5, t: 0.25 });
  B('glow', 'x', 24.5, -1, 15.45, 16.95, 2.62, 3.22, 0, 0.02, glowC('#eef1ec', 1.2));
  B('paint', 'x', 24.5, -1, 15.35, 17.05, 2.5, 2.62, 0, 0.05, C.trim);
  fanlight('x', 24.5, -1, 16.2, 3.32, 0.8);
  for (const [z, n] of [[14.1, 1], [18.3, -1]]) wains('z', z, n, 21.3, 24.5, F1, 1.0, [], { m: 'paint', color: C.cream2, d: 0.02, capColor: C.trim, panels: true, panelColor: '#ece5d6' });
  K.geo('glow', new THREE.SphereGeometry(0.22, 16, 6, 0, PI * 2, PI / 2, PI / 2), 22.9, 4.45, 16.2, { color: glowC('#fff2dc', 2.4) });

  // ---- the east corridor (C0182) between the stairwells: restrooms, offices, the creaking door, the grad office
  K.floor('terrazzo', 9.94, -14.75, 12.56, 14.5, F1, { color: C.terr });
  K.ceiling('paint', 9.94, -14.75, 12.56, 14.5, 3.5, { color: '#f1ece2' });
  wx('plaster', 9.84, -10.76, 10.4, F1, F2, [[-9.48, -8.52, 2.25]]);
  wx('plaster', 12.66, -14.55, 14.4, F1, F2, [[-8.5, -7.5, 2.3]]);
  const kW = [[-5.6, 'MEN'], [-1.6, 'WOMEN'], [1.7, '0101B'], [5.8, '0101']], kE = [[-12.4, '0107'], [-3.6, '0107D'], [0.0, '0102D'], [3.6, '0102C'], [7.4, '0102B'], [11.6, '0102A']];
  doors('x', 9.94, 1, F1, kW); doors('x', 12.56, -1, F1, kE);
  door('x', 9.94, 1, -9.0, F1, { leaf: false, w: 0.96, plate: '0105', transom: '#cfd8da', tk: 0.3 });
  openDoor('x', 12.56, -1, -8.0, F1, 1.0, { plate: '0107B' });
  wains('x', 9.94, 1, -10.7, 10.4, F1, 1.15, [[-9.6, -8.4], ...gapsOf(kW)], { panels: true, panelColor: '#563a27' });
  wains('x', 12.56, -1, -14.6, 14.4, F1, 1.15, [[-8.62, -7.38], ...gapsOf(kE)], { panels: true, panelColor: '#563a27' });
  panels(-12.0, 12.0, 11.25, 3.5, false, 4.0, 2.6);
  // the creaking door (animated, its own mesh): hinged on the corridor wall at Z -9.48, swings into the dark office
  const creak = new THREE.Group(); { const [lx, lz] = LOC(9.9, -9.48); creak.position.set(lx, F1, lz); }
  const leafM = new THREE.MeshStandardMaterial({ color: '#6a4428', roughness: 0.6 });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.25, 0.045), leafM); leaf.position.set(0.48, 1.125, 0); creak.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#c9b27a', metalness: 0.8, roughness: 0.3 })); knob.position.set(0.86, 1.0, -0.05); creak.add(knob);
  ik.root.add(creak);
  K.box('matte', 7.6, F1, -10.6, 9.72, 2.5, -7.6, { color: '#08090b' });           // darkness behind it
  K.solidBox(9.74, -9.5, 9.94, -8.5, F1, 3);

  // ---- the graduate assistants' office (0107B; the legend's room), its door open
  K.floor('carpet', 12.66, -9.7, 20.7, -6.2, F1, { color: '#6f6a60' });
  K.floor('carpet', 12.56, -8.5, 12.76, -7.5, F1, { color: '#6f6a60' });
  K.ceiling('paint', 12.66, -9.7, 20.7, -6.2, 3.4, { color: '#efe9dd' });
  wz('plaster', -9.8, 12.56, 20.8, F1, F2, [], { color: '#e6ddc8' }); wz('plaster', -6.1, 12.56, 20.8, F1, F2, [], { color: '#e6ddc8' });
  K.wall('plaster', 20.8, -9.9, 20.8, -6.0, F1, F2, { thick: 0.2, color: '#e6ddc8', openings: [{ at: 1.3, w: 1.3, y0: 1.2, y1: 2.75 }], window: 'window' });
  K.desk(13.6, -9.0, PI, { monitors: 1, topColor: '#9a7a54' });
  K.desk(16.2, -9.0, PI, { monitors: 1, topColor: '#9a7a54' });
  K.desk(18.0, -6.85, 0, { monitors: 1, topColor: '#9a7a54' });
  K.shelf(14.3, -6.45, 1.4, PI, { kind: 'books', h: 2.0, frame: '#5a3a22' });
  K.boxC('metal', 20.2, F1, -8.9, 0.6, 1.3, 0.5, { color: '#7d8186', collide: true });
  radiator(20.55, -7.95, 1.2, false);
  K.lightPanel(16.7, 3.4, -7.95, 1.2, 0.6, { k: 2.2 });
  K.text('', 12.79, 1.9, -6.8, { w: 0.5, h: 0.66, ry: PI / 2, bg: '#f1ead8', lines: [''], draw: (g, Wd, H) => { g.fillStyle = '#7a1f2b'; g.font = `700 ${H * 0.08}px Georgia, serif`; g.textAlign = 'center'; g.fillText('Office hours', Wd / 2, H * 0.14); g.fillStyle = '#333'; for (let i = 0; i < 6; i++) g.fillRect(Wd * 0.12, H * (0.28 + i * 0.1), Wd * (0.5 + (i % 3) * 0.1), H * 0.03); } });
  light('office', 16.7, 3.0, -7.95, { color: '#ffe8c8', k: 4, dist: 9 });
  K.npc(16.2, -9.55, { ry: 0, pose: 'type', seed: 97, name: 'Grad assistant', say: ['Office hours are Tuesdays, two to four.', 'Late nights in here? The pipes knock. It\'s the pipes.', 'Some people say this was her room. I just grade papers here.'] });
  K.spot('english-ghost-room', 16.7, -7.95, 'Feel the cold', (g) => g.hud && g.hud.toast('The rhetoric room',
    'One telling of the legend puts her old room where the rhetoric office was; it holds graduate assistants\' offices now. Doors are said to open and close on their own.', 7000), { hidden: true });
  // cold blue haze (its own mesh; only shown in the haunt)
  const haze = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.3, 7.9), new THREE.MeshBasicMaterial({ color: '#4f7fe0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
  { const [lx, lz] = LOC(16.7, -7.95); haze.position.set(lx, 1.68, lz); } haze.visible = false; haze.renderOrder = 4; ik.root.add(haze);

  // ---- classroom 160 (theatre-style; "English Building 160" photo): front on the east wall, tiers rise west
  K.floor('carpet', 3.2, -29.55, 9.07, -19.42, F1, { color: '#b4a589' });
  K.ceiling('ceiling', -1.74, -29.55, 9.07, -19.42, 3.7);
  K.wall('plaster', -1.84, -29.7, 9.17, -29.7, F1, F2, { thick: 0.3, color: '#ece3cd', window: 'window', openings: [[1.7], [5.5]].map(([x]) => ({ at: x + 1.84 - 0.65, w: 1.3, y0: 1.4, y1: 3.55 })) });
  wx('plaster', -1.84, -29.55, -19.4, F1, F2, [], { color: '#ece3cd' }); wx('plaster', 9.17, -29.55, -19.4, F1, F2, [], { color: '#ece3cd' });
  for (let k = 1; k <= 5; k++) {
    const xa = 3.2 - 0.98 * (k - 1), xb = k === 5 ? -1.74 : 3.2 - 0.98 * k, y = 0.22 * k;
    K.box('carpet', xb, F1, -29.55, xa, y, -19.42, { color: k % 2 ? '#b0a083' : '#a99a7e', skip: 'b' });
    K.floorZone([[xb, -29.55], [xa, -29.55], [xa, -19.42], [xb, -19.42]], y);
    K.box('metal', xa - 0.01, y - 0.03, -20.6, xa + 0.01, y + 0.005, -19.42, { color: '#c9a64a' });
  }
  for (let k = 0; k <= 5; k++) {
    const y = 0.22 * k, x = (k === 0 ? 4.0 : 3.2 - 0.98 * k + 0.5);
    for (let i = 0; i < 12; i++) if (k > 0 || i < 10) tseat(x, y, -28.9 + i * 0.66, PI / 2);
    K.solidBox(x - 0.32, -29.4, x + 0.3, k === 0 ? -22.3 : -21.0, y, y + 1.0);
  }
  // front: two chalkboards, the screen, lectern, a table with blue chairs, the projector
  for (const [a, b] of [[-28.6, -26.0], [-25.6, -22.4]]) { K.box('matte', 9.04, 0.95, a, 9.07, 2.25, b, { color: '#22282a' }); K.box('metal', 8.97, 0.92, a, 9.07, 0.95, b, { color: '#b5a37e' }); K.box('wood', 9.03, 2.25, a - 0.04, 9.07, 2.3, b + 0.04, { color: '#a07a48' }); }
  K.box('matte', 9.07, 3.32, -27.1, 8.92, 3.46, -24.0, { color: '#e8e8e6' });
  K.text('', 9.02, 2.45, -25.55, { w: 2.7, h: 1.7, ry: -PI / 2, bg: '#a9c6e8', glow: 1.1, lines: [''], draw: (g, Wd, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5f8fd0'); gr.addColorStop(0.6, '#bcd3ec'); gr.addColorStop(1, '#8a9a6a'); g.fillStyle = gr; g.fillRect(0, 0, Wd, H);
    g.fillStyle = '#7a3a2a'; g.fillRect(Wd * 0.5, H * 0.32, Wd * 0.42, H * 0.5); g.fillStyle = '#e8e2d6'; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.fillRect(Wd * (0.53 + i * 0.065), H * (0.38 + r * 0.14), Wd * 0.025, H * 0.07);
    g.fillStyle = '#4b3a2e'; for (let i = 0; i < 6; i++) { g.fillRect(Wd * (0.06 + i * 0.07), H * 0.35, Wd * 0.012, H * 0.5); }
    g.fillStyle = 'rgba(160,190,160,0.5)'; g.beginPath(); g.arc(Wd * 0.22, H * 0.35, Wd * 0.2, 0, PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = `300 ${H * 0.15}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText('12:32', Wd * 0.05, H * 0.62);
    g.font = `400 ${H * 0.05}px system-ui`; g.fillText('Monday, September', Wd * 0.05, H * 0.7);
  } });
  K.boxC('wood', 8.2, F1, -21.2, 0.62, 1.12, 0.75, { color: '#b07a3e', collide: true }); K.boxC('wood', 8.2, 1.12, -21.2, 0.72, 0.04, 0.85, { color: '#8a5a2c' });
  K.boxC('plastic', 8.0, 1.16, -21.2, 0.03, 0.28, 0.4, { color: '#151618' });
  K.table(7.9, -26.3, 2.0, 0.7, { top: 'plastic', topColor: '#d9d6cf', leg: 'metal', legColor: '#5a5d62' });
  K.chair(7.3, -26.8, PI / 2, { color: '#24468f', mat: 'plastic' }); K.chair(7.3, -25.8, PI / 2, { color: '#24468f', mat: 'plastic' });
  K.boxC('plastic', 4.2, 3.38, -25.5, 0.42, 0.18, 0.5, { color: '#f0f0ee' }); K.tube('metal', [4.2, 3.56, -25.5], [4.2, 3.7, -25.5], 0.02, 6);
  for (const z of [-29.2, -20.0]) K.boxC('matte', 8.8, 3.2, z, 0.3, 0.4, 0.3, { color: '#111214' });
  for (const [x, z] of [[7.0, -27.5], [7.0, -22.5], [3.0, -27.5], [3.0, -22.5], [0.0, -25.0]]) K.lightPanel(x, 3.7, z, 0.3, 1.2, { k: 2.4 });
  radiator(1.7, -29.3, 1.3, true); radiator(5.5, -29.3, 1.3, true);
  light('c160', 4.0, 3.2, -24.5, { color: '#fff4e4', k: 5, dist: 12 });
  K.npc(8.0, -24.6, { ry: -PI / 2, pose: 'stand', seed: 61, name: 'Lecturer', say: ['RHET 105 starts in five. Sit anywhere.', 'Thesis first, then evidence. Always in that order.', 'Old room, good acoustics. Nobody falls asleep in 160. Officially.'] });
  K.npc(3.2 - 0.98 + 0.5, -26.92, { ry: PI / 2, y: 0.22, pose: 'sit', seed: 71 });
  K.npc(3.2 - 0.98 * 3 + 0.5, -23.62, { ry: PI / 2, y: 0.66, pose: 'read', seed: 83 });
  K.spot('english-160', 5.5, -21.0, 'Classroom 160', (g) => g.hud && g.hud.toast('English Building 160',
    'The theatre-style classroom off the north hall: tiered seats with wooden arms, chalkboards and a projection screen. Rhetoric and English sections meet here all day.', 6000));

  // ---- seminar room 113 ("English Building 113" photo): U of beige tables, cream caster chairs, taupe dado band
  K.floor('tile', -1.62, 8.27, 4.94, 14.14, F1, { color: '#e6e2d6' });
  K.floor('tile', -4.02, 10.82, -1.62, 14.14, F1, { color: '#e6e2d6' });
  K.floor('tile', -3.47, 10.62, -2.47, 10.82, F1, { color: '#e6e2d6' });
  K.ceiling('ceiling', -4.02, 8.27, 4.94, 14.14, 3.3);
  wz('plaster', 8.17, -1.72, 5.04, F1, F2, [], { color: '#f4f0e5' }); wx('plaster', 5.04, 8.07, 14.24, F1, F2, [], { color: '#f4f0e5' });
  for (const [axis, f, n, a, b, gaps] of [['z', 8.27, 1, -1.62, 4.94, []], ['x', 4.94, -1, 8.27, 14.14, []], ['z', 14.14, -1, -4.02, 4.94, []], ['x', -1.62, 1, 8.27, 10.62, []], ['x', -4.02, 1, 10.82, 14.14, []]])
    wains(axis, f, n, a, b, 0.62, 0.32, gaps, { m: 'paint', color: '#d9cdb3', cap: false, base: false, d: 0.012 });
  B('paint', 'x', 4.94, -1, 9.3, 12.5, 1.0, 2.2, 0, 0.04, '#8a4a2c'); B('metal', 'x', 4.94, -1, 9.3, 12.5, 0.94, 0.97, 0, 0.1, '#a7abb0');
  K.box('matte', 0.2, 2.55, 14.04, 2.4, 2.7, 14.14, { color: '#1a1a1c' });
  K.text('', 1.3, 1.85, 14.11, { w: 2.1, h: 1.3, ry: PI, bg: '#5d7fd6', lines: [''], glow: 1.15, draw: (g, Wd, H) => {
    const gr = g.createLinearGradient(0, 0, Wd, H); gr.addColorStop(0, '#6f8fe0'); gr.addColorStop(1, '#4f6cc4'); g.fillStyle = gr; g.fillRect(0, 0, Wd, H);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `500 ${H * 0.045}px system-ui, sans-serif`; g.fillText('Room Name : English 113', Wd * 0.02, H * 0.06);
    g.fillStyle = '#e7ecf7'; g.fillRect(0, H * 0.86, Wd, H * 0.14); g.fillStyle = '#13294b'; g.font = `800 ${H * 0.05}px system-ui`; g.fillText('I  ILLINOIS', Wd * 0.03, H * 0.94);
    g.fillStyle = '#e84a27'; g.font = `700 ${H * 0.035}px system-ui`; g.fillText('FIRST TIME CONNECTING?', Wd * 0.36, H * 0.91);
  } });
  K.boxC('plastic', 1.3, 3.08, 11.0, 0.36, 0.14, 0.42, { color: '#f2f2f0' }); K.tube('metal', [1.3, 3.22, 11.0], [1.3, 3.3, 11.0], 0.02, 6);
  K.boxC('wood', 4.3, F1, 13.5, 0.55, 1.1, 0.6, { color: '#b5803f', collide: true });
  const tb = { top: 'plastic', topColor: '#cdbfa3', leg: 'metal', legColor: '#9aa0a6' }, ch = { color: '#e4ddcf', mat: 'plastic', legColor: '#9aa0a6' };
  for (const x of [0.1, 1.3, 2.5]) { K.table(x, 9.1, 1.2, 0.62, tb); K.chair(x, 8.6, 0, ch); }
  for (const z of [10.2, 11.4, 12.6]) { K.table(-0.6, z, 0.62, 1.2, tb); K.chair(-1.15, z, PI / 2, ch); K.table(3.3, z, 0.62, 1.2, tb); K.chair(3.85, z, -PI / 2, ch); }
  for (const x of [0.3, 2.6]) { K.lightPanel(x, 3.3, 9.6, 1.2, 0.3, { k: 3.4 }); K.lightPanel(x, 3.3, 12.6, 1.2, 0.3, { k: 3.4 }); }
  K.npc(-1.15, 11.4, { ry: PI / 2, pose: 'sit', seed: 17, name: 'Student', say: ['Discussion section for ENGL 101. We\'re doing close reading today.', 'Did you do the reading? Me neither.'] });

  // ---- the 0136 suite and the south porch vestibule (C0173, door 2)
  K.floor('terrazzo', -14.25, 18.6, -12.87, 24.65, F1, { color: C.terr });
  K.floor('carpet', -17.53, 24.65, -6.6, 25.85, F1, { color: '#6d6a74' });
  K.floor('carpet', -17.53, 25.85, -11.23, 29.3, F1, { color: '#6d6a74' });
  K.floor('tile', -15.9, 29.3, -14.04, 32.07, F1, { color: '#cfcac0' });
  K.ceiling('paint', -14.25, 18.6, -12.87, 24.65, 3.0, { color: '#f1ece2' });
  K.ceiling('ceiling', -17.53, 24.65, -6.6, 25.85, 3.0); K.ceiling('ceiling', -17.53, 25.85, -11.23, 29.3, 3.0);
  K.ceiling('paint', -15.9, 29.3, -14.04, 32.07, 3.0, { color: '#f1ece2' });
  wx('plaster', -14.35, 18.8, 24.55, F1, F2); wx('plaster', -12.77, 18.8, 24.55, F1, F2);
  wz('plaster', 24.55, -17.63, -14.35, F1, F2); wz('plaster', 24.55, -12.77, -6.5, F1, F2);
  wz('plaster', 25.95, -11.13, -6.5, F1, F2); wx('plaster', -6.5, 24.55, 25.95, F1, F2);
  wx('plaster', -17.63, 24.55, 29.4, F1, F2); wx('plaster', -11.13, 25.95, 29.4, F1, F2);
  wz('plaster', 29.6, -17.63, -11.13, F1, F2, [[-15.9, -14.04, 2.6]], { thick: 0.6 });
  wx('plaster', -16.0, 29.3, 32.17, F1, 3.2); wx('plaster', -13.94, 29.3, 32.17, F1, 3.2);
  doors('z', 24.65, 1, F1, [[-16.0, '0136D'], [-10.4, '0136F'], [-8.4, '0136G']]);
  doors('x', -17.53, 1, F1, [[27.6, '0140C']]); doors('x', -11.23, -1, F1, [[27.6, '0136C']]);
  doors('z', 25.85, -1, F1, [[-8.2, '0136B']]); doors('x', -6.6, -1, F1, [[25.25, '0136A']], { w: 0.85, h: 2.1, transom: null });
  K.lightPanel(-13.56, 3.0, 21.6, 0.3, 1.2, { k: 2.4 }); K.lightPanel(-14.4, 3.0, 27.5, 0.6, 0.6, { k: 2.6 }); K.lightPanel(-9.0, 3.0, 25.25, 0.6, 0.6, { k: 2.4 });
  K.sofa(-16.9, 27.6, 1.8, PI / 2, { color: '#59606b', mat: 'fabric' }); K.plant(-11.7, 28.8, { s: 1.0 });
  for (const s of [-1, 1]) K.box('wood', -14.97 + s * 0.9 - 0.025, F1, 29.92, -14.97 + s * 0.9 + 0.025, 2.3, 30.8, { color: '#7a4e2c' });   // the inner doors, held open against the vestibule walls
  outDoor(-14.97, 32.07, 0, 1, 2, { w: 1.5, h: 2.4, t: 0.2, leafColor: '#f2efe6' });
  exitSign(-14.97, 2.75, 29.3, PI);

  // ================================================================== THE ATRIUM (C0181, the old courtyard) and room 0025 below
  // "UIUC English Atrium": a gallery round a light well, a deep taupe balustrade with glass, a blue band at its foot and
  // along the walls, cream walls with taupe rails and a ribbon of office windows, painted steel trusses, a ridge skylight
  // and white cylinder pendants; below, room 0025 with white tables, yellow chairs, blue and brown carpet.
  const GX0 = -9.05, GX1 = -1.82, GZ0 = -11.24, GZ1 = 10.62, WX0 = -7.13, WX1 = -3.5, WZ0 = -8.7, WZ1 = 7.73, WT = 4.6, RX = (GX0 + GX1) / 2, RY = 6.6;
  const taupe = C.taupe, gFloor = '#e3e1db';
  for (const [x0, z0, x1, z1] of [[GX0, GZ0, GX1, WZ0], [GX0, WZ1, GX1, GZ1], [GX0, WZ0, WX0, WZ1], [WX1, WZ0, GX1, WZ1]]) {
    K.floor('tile', x0, z0, x1, z1, F1, { thick: 0.35, color: gFloor });
    K.ceilZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.35);
  }
  // blue band round the balustrade and along the walls
  const band = (x0, z0, x1, z1) => K.box('carpet', x0, F1, z0, x1, F1 + 0.008, z1, { color: '#2a4a8e', skip: 'b' });
  band(WX0 - 0.95, WZ0 - 0.95, WX1 + 0.95, WZ0 - 0.36); band(WX0 - 0.95, WZ1 + 0.36, WX1 + 0.95, WZ1 + 0.95);
  band(WX0 - 0.95, WZ0 - 0.36, WX0 - 0.36, WZ1 + 0.36); band(WX1 + 0.36, WZ0 - 0.36, WX1 + 0.95, WZ1 + 0.36);
  band(GX0, GZ0 + 0.1, GX0 + 0.3, GZ1 - 0.1); band(GX1 - 0.3, GZ0 + 0.1, GX1, GZ1 - 0.1);
  // the balustrade (as photographed): a stepped base of painted tan wood, a tall run of clear green-edged glass, a
  // thick tan cap with a moulded fascia (solid all round)
  const WOOD = '#b8a07e', WOODD = '#97805f', GREEN = '#5f9c86';
  const balu = (x0, z0, x1, z1) => {
    K.box('paint', x0 - 0.06, F1, z0 - 0.06, x1 + 0.06, F1 + 0.12, z1 + 0.06, { color: WOODD });
    K.box('paint', x0, F1 + 0.12, z0, x1, F1 + 0.34, z1, { color: WOOD });
    K.box('paint', x0 - 0.03, F1 + 0.3, z0 - 0.03, x1 + 0.03, F1 + 0.36, z1 + 0.03, { color: WOODD });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0 > z1 - z0, a = lx ? x0 : z0, b = lx ? x1 : z1, y0 = F1 + 0.36, y1 = F1 + 1.02;
    const G = (p0, p1, q0, q1, m, c) => lx ? K.box(m, p0, q0, cz - 0.025, p1, q1, cz + 0.025, { color: c }) : K.box(m, cx - 0.025, q0, p0, cx + 0.025, q1, p1, { color: c });
    G(a + 0.02, b - 0.02, y0, y1, 'glass', '#bfe8d6');
    // the panes' edges read green: their joints, the corners, a line at the foot and under the cap
    const n = Math.max(1, Math.round((b - a) / 1.6));
    for (let i = 0; i <= n; i++) { const p = a + 0.02 + (b - a - 0.04) * i / n; G(p - 0.012, p + 0.012, y0, y1, 'plastic', GREEN); }
    G(a + 0.02, b - 0.02, y0, y0 + 0.02, 'plastic', GREEN); G(a + 0.02, b - 0.02, y1 - 0.02, y1, 'plastic', GREEN);
    K.box('paint', x0 - 0.02, F1 + 0.98, z0 - 0.02, x1 + 0.02, F1 + 1.02, z1 + 0.02, { color: WOODD });
    K.box('paint', x0 - 0.07, F1 + 1.02, z0 - 0.07, x1 + 0.07, F1 + 1.27, z1 + 0.07, { color: WOOD });
    K.box('paint', x0 - 0.1, F1 + 1.09, z0 - 0.1, x1 + 0.1, F1 + 1.17, z1 + 0.1, { color: WOODD });
    K.solidBox(x0, z0, x1, z1, -0.3, F1 + 1.2);
  };
  balu(WX0 - 0.3, WZ0 - 0.3, WX1 + 0.3, WZ0); balu(WX0 - 0.3, WZ1, WX1 + 0.3, WZ1 + 0.3);
  balu(WX0 - 0.3, WZ0, WX0, WZ1); balu(WX1, WZ0, WX1 + 0.3, WZ1);
  // the well's panelled sides, down into 0025
  for (const [axis, f, n, a, b] of [['z', WZ0, 1, WX0, WX1], ['z', WZ1, -1, WX0, WX1], ['x', WX0, 1, WZ0, WZ1], ['x', WX1, -1, WZ0, WZ1]]) {
    B('paint', axis, f, n, a, b, -1.15, -0.35, -0.02, 0.0, '#e7e0d0');
    for (let p = a + 0.2; p + 1.0 < b; p += 1.25) B('paint', axis, f, n, p, p + 1.05, -1.0, -0.5, 0.0, 0.015, '#d5cab4');
    B('paint', axis, f, n, a, b, -1.2, -1.12, 0.0, 0.03, taupe);
  }
  // walls: cream, taupe rails and dado panels, a ribbon of office windows high up on the long sides
  wx('plaster', GX0 - 0.1, GZ0 - 0.2, GZ1 + 0.2, F1, WT, [], { color: '#d9cdbd' });
  wx('plaster', GX1 + 0.1, GZ0 - 0.2, GZ1 + 0.2, F1, WT, [], { color: '#d9cdbd' });
  wz('plaster', GZ0 - 0.1, GX0 - 0.2, GX1 + 0.2, F1, WT, [[-6.62, -4.22, 3.0]], { color: '#d9cdbd' });
  wz('plaster', GZ1 + 0.1, GX0 - 0.2, GX1 + 0.2, F1, WT, [[-6.62, -4.22, 3.0], [-3.47, -2.47, 2.25]], { color: '#d9cdbd' });
  const gW = [[-7.85, '0127'], [7.35, '0131']], gE = [[-7.85, '0119'], [7.35, '0115']], gNf = [[-7.85, '0125'], [-2.97, '0123']];
  doors('x', GX0, 1, F1, gW, { color: '#8a4f2c', transom: null }); doors('x', GX1, -1, F1, gE, { color: '#8a4f2c', transom: null });
  doors('z', GZ0, 1, F1, gNf, { color: '#8a4f2c', transom: null }); doors('z', GZ1, -1, F1, [[-7.85, '0135']], { color: '#8a4f2c', transom: null });
  openDoor('z', GZ1, -1, -2.97, F1, 1.0, { plate: '0113', color: '#8a4f2c' });
  for (const [axis, f, n, a, b, gaps] of [['x', GX0, 1, GZ0, GZ1, gapsOf(gW)], ['x', GX1, -1, GZ0, GZ1, gapsOf(gE)], ['z', GZ0, 1, GX0, GX1, [[-6.67, -4.17], ...gapsOf(gNf)]], ['z', GZ1, -1, GX0, GX1, [[-6.67, -4.17], [-3.6, -2.35], ...gapsOf([[-7.85]])]]]) {
    wains(axis, f, n, a, b, F1, 0.95, gaps, { m: 'paint', color: '#ddd2c2', d: 0.02, capColor: taupe, panels: true, panelColor: '#d2c6b3', baseColor: taupe });
    wains(axis, f, n, a, b, F1 + 1.28, 0.06, gaps, { m: 'paint', color: taupe, cap: false, base: false, d: 0.035 });
    crown(axis, f, n, a, b, WT, '#dfd6c7');
  }
  for (const [f, n] of [[GX0, 1], [GX1, -1]]) for (let z = GZ0 + 0.9; z + 1.9 < GZ1; z += 2.45) {
    B('glow', 'x', f, n, z, z + 1.95, 2.55, 3.55, 0, 0.01, glowC('#a9adab', 0.6));
    for (const u of [z - 0.08, z + 1.95]) B('paint', 'x', f, n, u, u + 0.08, 2.5, 3.6, 0, 0.06, '#e7dfcf');
    B('paint', 'x', f, n, z - 0.08, z + 2.03, 2.47, 2.55, 0, 0.1, taupe); B('paint', 'x', f, n, z - 0.08, z + 2.03, 3.55, 3.62, 0, 0.06, '#e7dfcf');
  }
  exitSign(-5.42, 3.3, GZ0 + 0.02, 0); exitSign(-5.42, 3.3, GZ1 - 0.02, PI);
  // connectors north and south (to the north hall and the south corridor)
  for (const [z0, z1] of [[-14.75, GZ0], [GZ1, 14.34]]) {
    K.floor('terrazzo', -6.62, z0, -4.22, z1, F1, { color: C.terr });
    K.ceiling('paint', -6.62, z0, -4.22, z1, 3.0, { color: '#f1ece2' });
    wx('plaster', -6.72, z0 + 0.1, z1 - 0.1, F1, F2); wx('plaster', -4.12, z0 + 0.1, z1 - 0.1, F1, F2);
    K.lightPanel(-5.42, 3.0, (z0 + z1) / 2, 0.6, 0.6, { k: 2.6 });
  }
  // the roof: pitched, painted steel trusses, a glazed ridge
  const slope = (xa, xe) => {
    const ye = WT + (RY - WT) * (xe - xa) / (RX - xa);
    quadF('paint', [xa, WT, GZ0 - 0.2], [xe, ye, GZ0 - 0.2], [xe, ye, GZ1 + 0.2], [xa, WT, GZ1 + 0.2], [0, -1, 0], '#e2dbcd');
    return ye;
  };
  const yS = slope(GX0 - 0.2, RX - 0.85); slope(GX1 + 0.2, RX + 0.85);
  quadF('window', [RX - 0.85, yS, GZ0 - 0.2], [RX, RY, GZ0 - 0.2], [RX, RY, GZ1 + 0.2], [RX - 0.85, yS, GZ1 + 0.2], [0, -1, 0]);
  quadF('window', [RX + 0.85, yS, GZ0 - 0.2], [RX, RY, GZ0 - 0.2], [RX, RY, GZ1 + 0.2], [RX + 0.85, yS, GZ1 + 0.2], [0, -1, 0]);
  for (const [z, w] of [[GZ0 - 0.2, 1], [GZ1 + 0.2, -1]]) quadF('paint', [GX0 - 0.2, WT, z], [GX1 + 0.2, WT, z], [RX, RY, z], [RX, RY, z], [0, 0, w], '#ece6da');
  const TC = '#d8cfbf';
  for (let z = GZ0 + 1.6; z < GZ1 - 1.0; z += 3.6) {
    beamXY('steel', GX0, WT - 0.2, GX1, WT - 0.2, z, 0.34, 0.2, TC);
    beamXY('steel', GX0, WT - 0.05, RX, RY - 0.1, z, 0.2, 0.16, TC); beamXY('steel', GX1, WT - 0.05, RX, RY - 0.1, z, 0.2, 0.16, TC);
    beamXY('steel', RX, WT - 0.1, RX, RY - 0.1, z, 0.12, 0.12, TC);
    for (const s of [-1, 1]) { const xm = RX + s * (RX - GX0) * 0.5, ym = WT + (RY - WT) * 0.5; beamXY('steel', xm, WT - 0.1, xm, ym - 0.05, z, 0.09, 0.1, TC); beamXY('steel', RX, WT - 0.1, xm, ym - 0.05, z, 0.08, 0.1, TC); beamXY('steel', xm, WT - 0.1, RX + s * (RX - GX0) * 0.9, WT + (RY - WT) * 0.1, z, 0.08, 0.1, TC); }
    for (const x of [-7.6, -3.3]) {
      const yb = WT - 0.37, drop = 0.9 + ((Math.round(z * 3) % 3) + 3) % 3 * 0.35;
      K.tube('metal', [x, yb, z], [x, yb - drop, z], 0.006, 4);
      K.cyl('paint', x, yb - drop - 0.42, z, 0.15, 0.15, 0.42, { color: '#f4f4f2', seg: 14 });
      K.cyl('glow', x, yb - drop - 0.43, z, 0.13, 0.13, 0.01, { color: glowC('#fff6e8', 2.4), seg: 14 });
    }
  }
  for (const s of [-1, 1]) K.box('steel', RX + s * 1.0 - 0.07, RY - 0.72, GZ0 - 0.1, RX + s * 1.0 + 0.07, RY - 0.6, GZ1 + 0.1, { color: TC });
  for (const x of [GX0, GX1]) K.box('steel', x - 0.12, WT - 0.36, GZ0 - 0.1, x + 0.12, WT - 0.04, GZ1 + 0.1, { color: TC });
  K.ceilZone([[GX0, GZ0], [GX1, GZ0], [GX1, GZ1], [GX0, GZ1]], WT - 0.45);
  light('atrium', RX, 3.6, -1.0, { color: '#fff1de', k: 5, dist: 18 });
  K.box('wood', GX0 + 0.05, 0.45, -3.2, GX0 + 0.5, 0.5, -1.4, { color: '#8a6a44' }); K.solidBox(GX0, -3.2, GX0 + 0.5, -1.4, F1, 0.5);
  for (const z of [-3.1, -1.5]) K.box('metal', GX0 + 0.1, F1, z - 0.03, GX0 + 0.45, 0.45, z + 0.03, { color: '#3a3d40' });
  K.npc(-2.7, 2.4, { ry: -PI / 2, pose: 'stand', seed: 131, name: 'Student', say: ['You can see the whole of 0025 from up here. Good spot to find your study group.', 'This was an open courtyard when it was the Woman\'s Building. They roofed it over.'] });
  K.spot('english-atrium', -5.3, -9.9, 'Look over the rail', (g) => g.hud && g.hud.toast('The atrium',
    'The Woman\'s Building was built round an open courtyard. It is roofed over now with steel trusses and a glazed ridge, and the floor below, room 0025, is a study space you can see from this gallery.', 7000));

  // ---- 0025, the atrium's lower floor (basement level)
  const AX0 = -8.65, AX1 = -1.7, AZ0 = -12.0, AZ1 = 12.5;
  K.floor('tile', AX0, AZ0, AX1, AZ1, FB, { color: '#d2cdc2' });
  K.box('carpet', -7.2, FB, -8.6, -3.4, FB + 0.008, 7.6, { color: '#2d4f93', skip: 'b' });
  K.box('carpet', -6.75, FB, -8.15, -3.85, FB + 0.012, 7.15, { color: '#6b4d36', skip: 'b' });
  K.ceiling('paint', AX0, AZ0, AX1, GZ0, CB, { color: '#efe9dc' }); K.ceiling('paint', AX0, GZ1, AX1, AZ1, CB, { color: '#efe9dc' });
  wx('plaster', AX0 - 0.1, AZ0 - 0.2, AZ1 + 0.2, FB, -0.35, [], { color: '#ece5d5' }); wx('plaster', AX1 + 0.1, AZ0 - 0.2, AZ1 + 0.2, FB, -0.35, [], { color: '#ece5d5' });
  wz('plaster', AZ0 - 0.1, AX0 - 0.2, AX1 + 0.2, FB, CB, [[-6.6, -4.4, 2.4]], { color: '#ece5d5' }); wz('plaster', AZ1 + 0.1, AX0 - 0.2, AX1 + 0.2, FB, CB, [[-6.6, -4.4, 2.4]], { color: '#ece5d5' });
  for (const [axis, f, n, a, b, gaps] of [['x', AX0, 1, AZ0, AZ1, []], ['x', AX1, -1, AZ0, AZ1, []], ['z', AZ0, 1, AX0, AX1, [[-6.65, -4.35]]], ['z', AZ1, -1, AX0, AX1, [[-6.65, -4.35]]]])
    wains(axis, f, n, a, b, FB, 1.0, gaps, { m: 'paint', color: '#e4dccb', d: 0.02, capColor: taupe, panels: true, panelColor: '#d9cfba', baseColor: taupe });
  const tblW = { top: 'plastic', topColor: '#f1f1ee', leg: 'metal', legColor: '#bfc3c7', y: FB }, chY = { color: '#e9b726', mat: 'plastic', y: FB, legColor: '#9aa0a6' };
  for (const [x, z] of [[-5.9, -5.6], [-4.6, -2.0], [-6.1, 1.6], [-4.7, 5.0]]) {
    K.table(x, z, 1.3, 0.75, tblW); K.chair(x - 0.35, z - 0.6, 0, chY); K.chair(x + 0.35, z + 0.6, PI, chY); K.chair(x + 0.35, z - 0.6, 0, chY);
  }
  for (const z of [-10.0, 10.0]) { K.table(-5.2, z, 2.4, 0.9, tblW); for (const x of [-6.0, -5.2, -4.4]) K.chair(x, z + (z < 0 ? 0.65 : -0.65), z < 0 ? PI : 0, chY); }
  K.sofa(-8.1, -1.0, 2.0, PI / 2, { color: '#2d4f93', y: FB }); K.sofa(-2.25, 2.5, 2.0, -PI / 2, { color: '#2d4f93', y: FB });
  K.bin(-2.1, -11.5, { y: FB, color: '#2e5a3a' }); K.bin(-8.2, 12.0, { y: FB });
  for (const z of [-10.0, 10.0]) K.lightPanel(-5.2, CB, z, 1.25, 0.32, { k: 3.2 });
  light('atrLow', -5.4, FB + 2.2, -1.5, { color: '#fff4e4', k: 6, dist: 14 });
  K.npc(-6.45, 1.0, { y: FB, ry: 0, pose: 'read', seed: 141 });
  K.npc(-4.35, 5.6, { y: FB, ry: PI, pose: 'type', seed: 149, name: 'Student', say: ['0025 is the quiet floor. Mostly.', 'The tables under the skylight go first. Get here before ten.'] });
  // its connectors to the basement corridors
  for (const [z0, z1] of [[-15.2, AZ0], [AZ1, 15.2]]) {
    K.floor('tile', -6.6, z0, -4.4, z1, FB, { color: '#cfc9bd' });
    K.ceiling('paint', -6.6, z0, -4.4, z1, CB, { color: '#ece6da' });
    wx('plaster', -6.7, z0, z1, FB, CB, [], { color: '#e6dfcd' }); wx('plaster', -4.3, z0, z1, FB, CB, [], { color: '#e6dfcd' });
  }

  // ================================================================== STAIRWELLS 1 AND 2 (switchbacks: floor G to 3)
  // Two flights a storey with a landing at the west wall; dark treads with pale nosings, cream stringers, turned cream
  // balusters, a dark rail. You come onto them from the east (the north / south halls and the east corridors).
  const SX0 = 5.6, SXM = 6.8, SXE = 9.6;
  const lathe = () => new THREE.LatheGeometry([[0.022, 0], [0.032, 0.03], [0.032, 0.09], [0.018, 0.14], [0.03, 0.32], [0.022, 0.46], [0.016, 0.66], [0.028, 0.74], [0.018, 0.82], [0.026, 0.86], [0.026, 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 6);
  const RAILC = '#3a271b', BALC = '#ece4cf', STRC = '#e6dcc4';
  function flight(za, zb, ya, yb, west, inner, outerRail) {
    // west: climbing toward -X (from SXE at ya to SXM at yb) or toward +X (from SXM at ya to SXE at yb)
    const rise = yb - ya, n = Math.max(2, Math.round(rise / 0.172)), tr = (SXE - SXM) / n, h = rise / n;
    for (let i = 0; i < n; i++) {
      const xa = west ? SXE - tr * (i + 1) : SXM + tr * i, xb = xa + tr, top = ya + h * (i + 1);
      K.box('paint', xa, top - h, za, xb, top - 0.025, zb, { color: '#2f2e30' });
      K.box('matte', xa - 0.015, top - 0.025, za, xb, top, zb, { color: '#2a2a2c' });
      const xn = west ? xb - 0.06 : xa - 0.015; K.box('matte', xn, top - 0.004, za + 0.05, xn + 0.075, top + 0.002, zb - 0.05, { color: '#d9d8d2' });
      if (inner !== null) for (const k of [0.25, 0.75]) K.geo('paint', lathe(), xa + tr * k, top, inner, { color: BALC });
      if (outerRail !== undefined && outerRail !== null) for (const k of [0.25, 0.75]) K.geo('paint', lathe(), xa + tr * k, top, outerRail, { color: BALC });
    }
    const x0 = west ? SXE : SXM, x1 = west ? SXM : SXE, ang = Math.atan2(rise, SXE - SXM), dv = 0.13 / Math.cos(ang);
    const zc = (za + zb) / 2;
    beamXY('paint', x0, ya - dv, x1, yb - dv, zc, 0.24, zb - za, STRC);                                     // soffit
    for (const z of [za, zb]) beamXY('paint', x0, ya - 0.02, x1, yb - 0.02, z, 0.36, 0.06, STRC);           // stringers
    for (const z of [inner, outerRail]) if (z !== null && z !== undefined) beamXY('wood', x0, ya + 0.93, x1, yb + 0.93, z, 0.07, 0.08, RAILC);
    K.ramp(SXM, za, SXE, zb, ya, yb, west ? '-X' : '+X');
  }
  function stairwell(Z0, Z1, aSide, name) {
    // aSide: which half takes the first flight of each storey ('N' = the low-Z half)
    const zc = (Z0 + Z1) / 2, hA = aSide === 'N' ? [Z0 + 0.05, zc - 0.05] : [zc + 0.05, Z1 - 0.05], hB = aSide === 'N' ? [zc + 0.05, Z1 - 0.05] : [Z0 + 0.05, zc - 0.05];
    const innerA = aSide === 'N' ? hA[1] - 0.04 : hA[0] + 0.04, innerB = aSide === 'N' ? hB[0] + 0.04 : hB[1] - 0.04;
    const hallEdge = aSide === 'N' ? Z0 : Z1, hallIn = aSide === 'N' ? Z0 + 0.09 : Z1 - 0.09;
    for (const [ya, yb] of [[FB, F1], [F1, F2], [F2, F3]]) {
      const ym = (ya + yb) / 2;
      flight(hA[0], hA[1], ya, ym, true, innerA, ya === F1 ? hallIn : null);
      flight(hB[0], hB[1], ym, yb, false, innerB, null);
      K.floor('terrazzo', SX0, Z0, SXM, Z1, ym, { thick: 0.22, color: '#3a3836', ceilBelow: false });
      for (const z of [innerA, innerB]) { K.boxC('paint', SXM, ym, z, 0.12, 1.08, 0.12, { color: BALC }); K.boxC('paint', SXE, z === innerA ? ya : yb, z, 0.13, 1.12, 0.13, { color: BALC }); }
      K.box('paint', SXM - 0.05, ym + 0.9, Math.min(innerA, innerB), SXM + 0.05, ym + 0.98, Math.max(innerA, innerB), { color: RAILC });
      if (ya === F1) {                      // the landing's edge over the hall
        for (let x = SX0 + 0.12; x < SXM; x += 0.13) K.geo('paint', lathe(), x, ym, hallIn, { color: BALC });
        beamXY('wood', SX0, ym + 0.93, SXM, ym + 0.93, hallIn, 0.07, 0.08, RAILC);
        K.boxC('paint', SXE, F1, hallIn, 0.16, 1.15, 0.16, { color: BALC }); K.cyl('wood', SXE, F1 + 1.15, hallIn, 0.07, 0.05, 0.08, { color: RAILC, seg: 10 });
      }
    }
    K.solidBox(SXM, zc - 0.05, SXE, zc + 0.05, FB - 0.5, F3 + 1.2);                                                // between the flights
    K.solidBox(SX0, hallEdge - 0.08, SXE, hallEdge + 0.08, FB, F1 + 2.9);                                             // the hall-side edge
    K.solidBox(SX0, Math.min(...hB), SXE, Math.max(...hB), FB, FB + 1.4); K.solidBox(SX0, Math.min(...hA), SXM, Math.max(...hA), FB, FB + 1.4);   // under the first flights
    K.box('plaster', SXE - 0.05, FB, hB[0], SXE + 0.05, F1 - 0.3, hB[1], { color: '#e3dac6' });
    K.box('plaster', SX0, FB, Math.min(...hA), SXM, FB + 1.35, Math.max(...hA), { color: '#e3dac6' });
    K.railing(SXE, hA[0], SXE, hA[1], F3, { h: 1.0, glass: false, mat: 'paint' });                                    // the top landing over the last flight
    // landings at the east end
    K.floor('terrazzo', SXE, Z0, 9.94, Z1, F1, { color: C.terr });
    K.floor('terrazzo', SXE, Z0, 10.21, Z1, F2, { thick: 0.08, color: C.terr });
    K.floor('terrazzo', SXE, Z0, 10.77, Z1, F3, { thick: 0.25, color: C.terr });
    // the shaft
    const zW = aSide === 'N' ? Z1 + 0.1 : Z0 - 0.1, zH = aSide === 'N' ? Z0 - 0.1 : Z1 + 0.1;
    wx('plaster', SX0 - 0.1, Z0 - 0.2, Z1 + 0.2, FB, 10.6, [], { color: C.cream });
    wz('plaster', zW, SX0 - 0.2, 9.84, FB, 10.6, [], { color: C.cream });
    wz('plaster', zH, SX0 - 0.2, SXE, FB, F1 - 0.05, [], { color: '#e6dfcd' });
    wz('plaster', zH, SX0 - 0.2, 10.04, aSide === 'N' ? 3.5 : 3.6, 10.6, [], { color: C.cream });
    K.ceiling('paint', SX0, Z0, 10.77, Z1, 10.6, { color: C.trim });
    globe(7.7, 10.6, zc); K.lightPanel(9.9, F2 - 0.25, zc, 0.5, 0.5, { k: 2.4 }); K.lightPanel(9.9, F3 - 0.25, zc, 0.5, 0.5, { k: 2.4 });
    // floor signs on each landing
    const zS = aSide === 'N' ? Z1 - 0.01 : Z0 + 0.01;
    for (const [y, lab] of [[FB, 'G'], [F1, '1'], [F2, '2'], [F3, '3']]) K.text('', 9.35, y + 1.6, zS, { w: 0.3, h: 0.4, ry: aSide === 'N' ? PI : 0, bg: '#1d1916', lines: [''], px: 128, draw: (g, Wd, H) => {
      g.fillStyle = '#f1ece2'; g.textAlign = 'center'; g.font = `700 ${H * 0.08}px system-ui`; g.fillText(name, Wd / 2, H * 0.12); g.font = `800 ${H * 0.45}px system-ui`; g.fillText(lab, Wd / 2, H * 0.62);
    } });
  }
  stairwell(-14.55, -10.76, 'N', 'STAIRWELL 1');
  stairwell(10.4, 14.4, 'S', 'STAIRWELL 2');
  K.spot('english-ghost-stair', 6.3, 12.5, 'Listen on the landing', (g) => g.hud && g.hud.toast('Stairwell 2',
    'People working late say they hear footsteps on these stairs when nobody else is in the building.', 6000), { hidden: true, y: 1.9 });

  // ================================================================== BASEMENT (00, "Floor G"): corridors, the old pool, Room 8
  const bw = '#ddd5c0', bwD = '#cfc6ae', bf = '#9c968b';
  const bcorr = (x0, z0, x1, z1, fc = bf) => { K.floor('terrazzo2', x0, z0, x1, z1, FB, { color: fc }); K.ceiling('paint', x0, z0, x1, z1, CB, { color: '#e3dccb' }); };
  const bdoor = (axis, f, n, list) => doors(axis, f, n, FB, list, { color: '#5e4b38', panel: '#665240', frame: '#3a2e22', transom: null, w: 0.9 });
  const pipes = (a, b, c, alongX, list) => { for (const [o, r] of list) alongX ? K.tube('paint', [a, CB - 0.14 - r, c + o], [b, CB - 0.14 - r, c + o], r, 8) : K.tube('paint', [c + o, CB - 0.14 - r, a], [c + o, CB - 0.14 - r, b], r, 8); };
  // C0026: north, west and south runs round the old courtyard
  bcorr(-23.7, -18.5, 4.8, -15.2); bcorr(-23.7, -15.2, -21.0, 15.2); bcorr(-23.7, 15.2, 4.8, 18.6);
  wz('plaster', -18.6, -23.9, 4.9, FB, CB, [], { color: bw });
  wz('plaster', -15.1, -21.0, 4.9, FB, CB, [[-6.6, -4.4, 2.4]], { color: bw });
  wx('plaster', -23.8, -18.6, 18.7, FB, CB, [], { color: bw });
  wx('plaster', -20.9, -15.1, 15.1, FB, CB, [], { color: bw });
  wz('plaster', 15.1, -21.0, 4.9, FB, CB, [[-6.6, -4.4, 2.4]], { color: bw });
  wz('plaster', 18.7, -23.9, 4.9, FB, CB, [[-21.5, -20.3, 2.3]], { color: bw });
  wx('plaster', 4.9, -18.6, -15.1, FB, CB, [[-17.6, -16.0, 2.4]], { color: bw });
  wx('plaster', 4.9, 15.1, 18.7, FB, CB, [[16.2, 17.6, 2.4]], { color: bw });
  for (const [axis, f, n, a, b, gaps] of [['z', -18.5, 1, -23.7, 4.8, []], ['z', -15.2, -1, -21.0, 4.8, [[-6.65, -4.35]]], ['x', -23.7, 1, -18.5, 18.6, []], ['x', -21.0, -1, -15.2, 15.2, []], ['z', 15.2, 1, -21.0, 4.8, [[-6.65, -4.35]]], ['z', 18.6, -1, -23.7, 4.8, [[-21.55, -20.25]]]])
    wains(axis, f, n, a, b, FB, 1.1, gaps, { m: 'paint', color: bwD, cap: false, base: true, d: 0.01, baseColor: '#3a3430' });
  bdoor('z', -18.5, 1, [[-17.0, '0021'], [-10.5, '0019'], [-1.5, '0015']]); bdoor('z', -15.2, -1, [[-14.0, '0023'], [1.5, '0013']]);
  bdoor('x', -23.7, 1, [[-11.0, '0028'], [-2.0, '0030'], [9.0, '0034']]); bdoor('x', -21.0, -1, [[-8.0, '0027'], [6.0, '0029']]);
  bdoor('z', 18.6, -1, [[-14.0, '0036'], [-4.0, '0038'], [2.0, '0040']]); bdoor('z', 15.2, 1, [[-15.0, '0031'], [1.0, '0033']]);
  pipes(-23.6, 4.7, -16.85, true, [[-1.2, 0.07], [-0.85, 0.045], [1.3, 0.05]]);
  pipes(-15.1, 15.1, -22.35, false, [[-1.0, 0.06], [-0.7, 0.04]]);
  pipes(-23.6, 4.7, 16.9, true, [[1.3, 0.07], [1.0, 0.045], [-1.3, 0.05]]);
  for (const [x, z] of [[-18.0, -16.85], [-2.0, -16.85], [-22.35, -6.0], [-22.35, 6.0], [-15.0, 16.9], [0.0, 16.9]]) { cagedBulb(x, CB, z); }
  for (const [x, z] of [[-10.0, -16.85], [-22.35, 0.0]]) K.lightPanel(x, CB, z, 1.25, 0.32, { k: 2.6 });
  exitSign(-22.35, CB - 0.15, -15.3, 0); K.bin(4.3, -15.6, { y: FB, color: '#4a4f57' });
  // the bulb in the south corridor that flickers in the haunt (its own mesh)
  K.cyl('metal', -9.0, CB - 0.06, 16.9, 0.07, 0.07, 0.06, { color: '#3a3d3a', seg: 10 });
  const bulbHall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), new THREE.MeshBasicMaterial({ color: glowC('#ffcf8a', 4) }));
  { const [lx, lz] = LOC(-9.0, 16.9); bulbHall.position.set(lx, CB - 0.18, lz); } ik.root.add(bulbHall);
  light('bhall', -9.0, CB - 0.4, 16.9, { color: '#ffd29a', k: 3, dist: 10 });
  // the links east to the stair corridors (C0007 under Stairwell 1, C0004 under Stairwell 2)
  bcorr(4.8, -17.6, 5.6, -16.0); bcorr(4.8, 16.2, 5.6, 17.6);
  bcorr(5.6, -18.77, 12.47, -10.76); bcorr(5.6, 10.4, 12.47, 19.75);
  wz('plaster', -18.87, 5.4, 12.57, FB, CB, [], { color: bw }); wx('plaster', 12.57, -18.87, -10.56, FB, CB, [], { color: bw });
  wx('plaster', 5.5, -18.87, -14.55, FB, CB, [[-17.6, -16.0, 2.4]], { color: bw }); wz('plaster', -10.66, 9.84, 12.57, FB, CB, [], { color: bw });
  wz('plaster', 10.3, 9.84, 12.57, FB, CB, [], { color: bw }); wx('plaster', 12.57, 10.3, 19.85, FB, CB, [], { color: bw });
  wx('plaster', 5.5, 14.4, 19.85, FB, CB, [[16.2, 17.6, 2.4]], { color: bw });
  wz('plaster', 19.85, 5.4, 20.2, FB, CB, [[7.5, 8.7, 2.3]], { color: '#e9e7e2' });
  bdoor('x', 12.47, -1, [[-17.0, '0005'], [-12.6, '0003'], [12.5, '0002'], [16.8, '0006']]);
  pipes(5.7, 12.4, -17.6, true, [[0.0, 0.06], [0.3, 0.04]]); pipes(10.5, 19.7, 11.6, false, [[0.0, 0.06], [-0.3, 0.04]]);
  cagedBulb(9.0, CB, -17.0); cagedBulb(11.2, CB, 17.5); K.lightPanel(11.2, CB, -13.0, 0.32, 1.25, { k: 2.6 });
  door('z', 19.85, -1, 8.1, FB, { leaf: false, w: 1.2, plate: '8' }); K.floor('carpet', 7.5, 19.7, 8.7, 20.0, FB, { color: '#9a98a0' });

  // ---- the old pool room (lower level of the 1905 block, under the south porch)
  const PX0 = -26.9, PX1 = -9.6, PZ0 = 22.1, PZ1 = 29.3, BX0 = -24.5, BX1 = -11.5, BZ0 = 23.8, BZ1 = 27.6, BY = FB - 1.5;
  bcorr(-21.5, 18.6, -20.3, PZ0, '#8f8a80');
  wx('plaster', -21.6, 18.7, PZ0 - 0.1, FB, CB, [], { color: bw }); wx('plaster', -20.2, 18.7, PZ0 - 0.1, FB, CB, [], { color: bw });
  wz('plaster', PZ0 - 0.1, PX0 - 0.2, PX1 + 0.2, FB, CB, [[-21.5, -20.3, 2.3]], { color: '#cfc6ae' });
  wz('plaster', PZ1 + 0.1, PX0 - 0.2, PX1 + 0.2, FB, CB, [], { color: '#cfc6ae' });
  wx('plaster', PX0 - 0.1, PZ0, PZ1, FB, CB, [], { color: '#cfc6ae' }); wx('plaster', PX1 + 0.1, PZ0, PZ1, FB, CB, [], { color: '#cfc6ae' });
  K.ceiling('paint', PX0, PZ0, PX1, PZ1, CB, { color: '#b9b29f' });
  for (const [axis, f, n, a, b, gaps] of [['z', PZ0, 1, PX0, PX1, [[-21.55, -20.25]]], ['z', PZ1, -1, PX0, PX1, []], ['x', PX0, 1, PZ0, PZ1, []], ['x', PX1, -1, PZ0, PZ1, []]]) {
    wains(axis, f, n, a, b, FB, 1.8, gaps, { m: 'tile', color: '#ebeee6', capColor: '#24443a', base: false, d: 0.02 });
    wains(axis, f, n, a, b, FB, 0.15, gaps, { m: 'tile', color: '#24443a', cap: false, base: false, d: 0.03 });
  }
  for (const x of [-23.5, -19.5, -15.5, -11.8]) { B('paint', 'z', PZ1, -1, x - 0.66, x + 0.66, FB + 1.95, CB - 0.12, 0, 0.1, '#8f8a7c'); B('glow', 'z', PZ1, -1, x - 0.6, x + 0.6, FB + 2.0, CB - 0.17, 0.1, 0.11, glowC('#a9b8c4', 0.75)); for (const u of [-0.2, 0.2]) B('paint', 'z', PZ1, -1, x + u - 0.02, x + u + 0.02, FB + 2.0, CB - 0.17, 0.11, 0.13, '#8f8a7c'); }
  for (const [x0, z0, x1, z1] of [[PX0, PZ0, PX1, BZ0], [PX0, BZ1, PX1, PZ1], [PX0, BZ0, BX0, BZ1], [BX1, BZ0, PX1, BZ1]]) K.floor('tile', x0, z0, x1, z1, FB, { color: '#cdc6b2' });
  K.floor('tile', BX0, BZ0, BX1 - 1.4, BZ1, BY, { color: '#d3e2de' });
  K.stairs(BX1 - 1.4, BZ0, BX1, BZ1, BY, FB, '+x', { mat: 'tile', color: '#e2ebe7', rail: false });
  K.box('tile', BX0, BY, BZ0 - 0.25, BX1, FB, BZ0, { color: '#dfe9e5', skip: 't' }); K.box('tile', BX0, BY, BZ1, BX1, FB, BZ1 + 0.25, { color: '#dfe9e5', skip: 't' });
  K.box('tile', BX0 - 0.25, BY, BZ0 - 0.25, BX0, FB, BZ1 + 0.25, { color: '#dfe9e5', skip: 't' });
  for (const z of [24.75, 25.7, 26.65]) { K.box('matte', BX0 + 0.6, BY, z - 0.12, BX1 - 2.0, BY + 0.006, z + 0.12, { color: '#25333d' }); K.box('matte', BX0 + 0.6, BY, z - 0.35, BX0 + 0.84, BY + 0.006, z + 0.35, { color: '#25333d' }); K.box('matte', BX0, BY + 0.5, z - 0.12, BX0 + 0.006, FB - 0.2, z + 0.12, { color: '#25333d' }); }
  for (const [x0, z0, x1, z1] of [[BX0 - 0.32, BZ0 - 0.32, BX1 + 0.05, BZ0], [BX0 - 0.32, BZ1, BX1 + 0.05, BZ1 + 0.32], [BX0 - 0.32, BZ0, BX0, BZ1]]) K.box('concrete', x0, FB, z0, x1, FB + 0.03, z1, { color: '#e6e1d4' });
  K.solid([[BX0 - 0.3, BZ0 - 0.3], [BX1 + 0.05, BZ0 - 0.3], [BX1 + 0.05, BZ0], [BX0 - 0.3, BZ0]], BY - 0.1, FB - 0.05);
  K.solid([[BX0 - 0.3, BZ1], [BX1 + 0.05, BZ1], [BX1 + 0.05, BZ1 + 0.3], [BX0 - 0.3, BZ1 + 0.3]], BY - 0.1, FB - 0.05);
  K.solid([[BX0 - 0.3, BZ0], [BX0, BZ0], [BX0, BZ1], [BX0 - 0.3, BZ1]], BY - 0.1, FB - 0.05);
  for (const z of [25.4, 26.0]) { K.tube('chrome', [BX0 + 0.12, BY + 0.2, z], [BX0 + 0.12, FB + 0.75, z], 0.022, 8); K.tube('chrome', [BX0 + 0.12, FB + 0.75, z], [BX0 - 0.25, FB + 0.75, z], 0.022, 8); K.tube('chrome', [BX0 - 0.25, FB + 0.75, z], [BX0 - 0.25, FB, z], 0.022, 8); }
  for (let k = 0; k < 4; k++) K.tube('chrome', [BX0 + 0.12, BY + 0.4 + k * 0.32, 25.4], [BX0 + 0.12, BY + 0.4 + k * 0.32, 26.0], 0.014, 6);
  // what's kept here now: stacked chairs, boxes, rolled mats, an old bench, a tall wooden guard's chair
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) K.boxC('plastic', -18.5 + i * 0.65, FB + 0.05 + k * 0.1, 28.8, 0.46, 0.06, 0.46, { color: k ? '#6a6f75' : '#55595e' });
  K.solidBox(-18.8, 28.5, -16.2, 29.1, FB, FB + 0.8);
  K.shelf(-24.6, 28.95, 2.0, PI, { y: FB, kind: 'boxes', h: 2.0, levels: 4, frame: '#7d7a70' });
  for (let i = 0; i < 3; i++) K.cyl('fabric', -12.3 + i * 0.62, FB - 0.27, 28.7, 0.28, 0.28, 1.1, { color: ['#2f4f7a', '#6d6f73', '#2f4f7a'][i], rx: PI / 2, seg: 12 });
  K.solidBox(-12.7, 28.1, -10.6, 29.2, FB, FB + 0.7);
  K.box('wood', -18.0, FB + 0.42, 22.3, -13.0, FB + 0.47, 22.7, { color: '#7a5a3a' });
  for (const x of [-17.9, -15.55, -13.1]) K.box('wood', x, FB, 22.35, x + 0.08, FB + 0.42, 22.65, { color: '#5a3a22' });
  K.solidBox(-18.0, 22.2, -13.0, 22.75, FB, FB + 0.5);
  { const gx = -25.9, gz = 23.0; for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) K.tube('wood', [gx + dx, FB, gz + dz], [gx + dx * 0.6, FB + 1.6, gz + dz * 0.6], 0.035, 6);
    K.boxC('wood', gx, FB + 1.6, gz, 0.5, 0.06, 0.5, { color: '#8a6a44' }); K.boxC('wood', gx - 0.24, FB + 1.66, gz, 0.04, 0.5, 0.5, { color: '#8a6a44' });
    for (let k = 0; k < 4; k++) K.box('wood', gx + 0.2, FB + 0.3 + k * 0.33, gz - 0.2, gx + 0.25, FB + 0.33 + k * 0.33, gz + 0.2, { color: '#8a6a44' });
    K.solidCircle(gx, gz, 0.4, FB, FB + 2.2); }
  // two old enamel pendants; the near one is wired to flicker in the haunt
  const pend = (x, z, on) => { K.tube('metal', [x, CB, z], [x, CB - 0.6, z], 0.008, 4); K.geo('metal', new THREE.CylinderGeometry(0.08, 0.36, 0.26, 18, 1, true), x, CB - 0.73, z, { color: '#26453a' }); if (on) K.geo('glow', new THREE.SphereGeometry(0.08, 10, 6), x, CB - 0.84, z, { color: glowC('#ffd9a0', 4) }); };
  pend(-20.5, 25.7, true); pend(-14.5, 25.7, false);
  const bulbPool = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), new THREE.MeshBasicMaterial({ color: glowC('#ffd9a0', 4) }));
  { const [lx, lz] = LOC(-14.5, 25.7); bulbPool.position.set(lx, CB - 0.84, lz); } ik.root.add(bulbPool);
  light('pool', -14.5, CB - 1.1, 25.7, { color: '#ffd9a8', k: 4, dist: 13 });
  K.spot('english-ghost-pool', -25.3, 25.7, 'Look into the old pool', (g) => g.hud && g.hud.toast('The old pool',
    'The Woman\'s Building had its pool down here. The campus legend says a young woman drowned in it and never left. The archives hold no record of any drowning, but the story keeps being told.', 8000), { hidden: true, y: FB, r: 1.5 });

  // ---- the Room 8 computer lab ("UIUC English Computer Lab": iMacs on yellow desks, a blue and yellow wall band)
  const LX0 = 6.0, LX1 = 20.0, LZ0 = 19.95, LZ1 = 29.3, BH = CB - FB;
  K.floor('carpet', LX0, LZ0, LX1, LZ1, FB, { color: '#9a98a0' });
  K.ceiling('ceiling', LX0, LZ0, LX1, LZ1, CB, { color: '#eeeeec' });
  wz('plaster', LZ1 + 0.1, LX0 - 0.2, LX1 + 0.2, FB, CB, [], { color: '#f0f0ed' });
  wx('plaster', LX0 - 0.1, LZ0, LZ1, FB, CB, [], { color: '#f0f0ed' }); wx('plaster', LX1 + 0.1, LZ0, LZ1, FB, CB, [], { color: '#f0f0ed' });
  for (const [axis, f, n, a, b, gaps] of [['z', LZ0, 1, LX0, LX1, [[7.45, 8.75]]], ['z', LZ1, -1, LX0, LX1, []], ['x', LX0, 1, LZ0, LZ1, []], ['x', LX1, -1, LZ0, LZ1, []]]) {
    wains(axis, f, n, a, b, FB + 0.62, 0.3, gaps, { m: 'paint', color: '#22479a', capColor: '#f3c316', base: false, d: 0.012 });
    wains(axis, f, n, a, b, FB, 0.1, gaps, { m: 'paint', color: '#2b2b30', cap: false, base: false, d: 0.015 });
  }
  for (const x of [8.5, 13.0, 17.5]) { B('paint', 'z', LZ1, -1, x - 0.7, x + 0.7, FB + 1.75, FB + 2.55, 0, 0.14, '#e8eef2'); B('glow', 'z', LZ1, -1, x - 0.62, x + 0.62, FB + 1.82, FB + 2.48, 0.14, 0.15, glowC('#eef4f8', 1.4)); for (const u of [-0.2, 0.2]) B('paint', 'z', LZ1, -1, x + u - 0.02, x + u + 0.02, FB + 1.82, FB + 2.48, 0.15, 0.16, '#f4f4f2'); }
  K.text('', 11.0, FB + 1.75, LZ0 + 0.03, { w: 1.5, h: 1.2, ry: 0, bg: '#f7f7f4', lines: [''], px: 384, draw: (g, Wd, H) => {
    g.fillStyle = '#13294b'; g.font = `800 ${H * 0.09}px system-ui`; g.textAlign = 'center'; g.fillText('ROOM 8', Wd / 2, H * 0.13);
    g.font = `600 ${H * 0.05}px system-ui`; g.fillStyle = '#333'; ['Technology Services computer lab', 'Print release at the front desk', 'Log in with your NetID', 'No food or drink, please'].forEach((s, i) => g.fillText(s, Wd / 2, H * (0.32 + i * 0.13)));
  } });
  for (const [x, z] of [[10.5, 23.6], [15.5, 23.6], [15.5, 26.6]]) K.cyl('paint', x, FB, z, 0.1, 0.1, BH, { color: '#f2f2f0', seg: 10, collide: true });
  for (const [z, r] of [[21.0, 0.06], [25.0, 0.045], [28.6, 0.06]]) K.tube('paint', [LX0 + 0.1, CB - 0.15, z], [LX1 - 0.1, CB - 0.15, z], r, 8);
  for (const x of [8.5, 13.0, 17.5]) for (const z of [22.0, 25.2, 28.0]) K.lightPanel(x, CB - 0.05, z, 1.25, 0.32, { k: 4.0 });
  const ldesk = (x, z, w, d, ry = 0) => K.table(x, z, w, d, { y: FB, ry, top: 'plastic', topColor: '#ecc94a', leg: 'matte', legColor: '#1d1e20', h: 0.74 });
  const on = ['#2f5f9e', null, '#3d6a8a', null, '#5577a8'];
  let q = 0;
  for (let x = LX0 + 1.0; x < LX1 - 0.6; x += 1.45) { ldesk(x, LZ1 - 0.45, 1.4, 0.75); imac(x, FB + 0.74, LZ1 - 0.35, 0, on[q++ % 5]); K.officeChair(x, LZ1 - 1.25, 0, { y: FB, color: '#8d9a2e' }); }
  for (let z = LZ0 + 2.0; z < LZ1 - 1.6; z += 1.45) { ldesk(LX1 - 0.45, z, 1.4, 0.75, PI / 2); imac(LX1 - 0.35, FB + 0.74, z, PI / 2, on[q++ % 5]); K.officeChair(LX1 - 1.25, z, PI / 2, { y: FB, color: '#8d9a2e' }); }
  for (const [cx, cz] of [[10.5, 22.2], [13.0, 25.3]]) for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const x = cx + k * 0.75, z = cz + s * 0.4;
    ldesk(x, z, 1.45, 0.78); imac(x, FB + 0.74, z - s * 0.1, s > 0 ? PI : 0, on[q++ % 5]); K.officeChair(x, z + s * 0.75, s > 0 ? PI : 0, { y: FB, color: '#8d9a2e' });
  }
  light('lab', 13.0, CB - 0.5, 24.8, { color: '#f2f6ff', k: 11, dist: 16 });
  K.npc(LX0 + 1.0 + 1.45 * 2, LZ1 - 1.25, { y: FB, ry: 0, pose: 'type', seed: 151 });
  K.npc(13.75, 26.45, { y: FB, ry: PI, pose: 'type', seed: 163, name: 'Student', say: ['Room 8 is open till ten on weeknights.', 'Nobody stays down here past midnight. Something about the old pool down the hall.'] });

  // ================================================================== SECOND FLOOR (02)
  const C2 = 6.8, uw = '#f3efe4';
  const ucorr = (x0, z0, x1, z1, y, ch, fc = '#e2ddd2') => { K.floor('terrazzo', x0, z0, x1, z1, y, { thick: y < 5 ? 0.08 : 0.3, color: fc }); K.ceiling('paint', x0, z0, x1, z1, ch, { color: '#f4f0e7' }); };
  const udoors = (axis, f, n, list, o = {}) => doors(axis, f, n, F2, list, { color: '#7a5034', transom: '#d6dcda', tk: 0.3, ...o });
  ucorr(-19.44, -29.19, -17.3, -17.31, F2, C2);                 // V, from the north wing
  ucorr(-17.3, -24.58, 13.67, -22.68, F2, C2);                  // C0276 north
  ucorr(-22.6, -18.83, -19.44, -17.31, F2, C2);                 // link to the west corridor
  ucorr(-22.6, -17.31, -20.6, 19.87, F2, C2);                   // C0274 - C0272 west
  ucorr(-22.6, 19.87, 10.21, 21.04, F2, C2);                    // C0271 south
  ucorr(10.21, -22.68, 12.65, 26.09, F2, C2);                   // C0278 - C0270 east
  // walls
  wx('plaster', -19.64, -29.39, -18.83, F2, F3, [[-28.0, -27.0, 2.3]], { thick: 0.4, color: uw });
  wx('plaster', -17.2, -29.39, -24.58, F2, F3, [], { color: uw }); wx('plaster', -17.2, -22.68, -17.21, F2, F3, [], { color: uw });
  K.wall('plaster', -19.64, -29.39, -17.1, -29.39, F2, F3, { thick: 0.4, color: uw, window: 'window', openings: [{ at: 0.6, w: 1.3, y0: F2 + 0.9, y1: F2 + 2.9 }] });
  wz('plaster', -24.73, -17.3, 13.77, F2, F3, [], { color: uw }); wx('plaster', 13.77, -24.83, -22.73, F2, F3, [], { color: uw });
  wz('plaster', -22.83, 12.65, 13.77, F2, F3, [], { color: uw });
  wz('plaster', -22.53, -17.3, 10.21, F2, F3, [], { color: uw });
  wz('plaster', -18.98, -22.8, -19.44, F2, F3, [], { color: uw }); wz('plaster', -17.16, -20.6, -17.3, F2, F3, [], { color: uw });
  wx('plaster', -22.75, -18.98, 21.19, F2, F3, [], { color: uw }); wx('plaster', -20.45, -17.16, 19.72, F2, F3, [], { color: uw });
  K.wall('plaster', -20.45, 19.72, 10.21, 19.72, F2, F3, { thick: 0.3, color: uw, window: 'window', openings: [-14.6, -11.0, -7.4, -3.8, -0.2, 3.4].map((x) => ({ at: x + 20.45, w: 1.6, y0: F2 + 1.0, y1: F2 + 2.6 })) });
  wz('plaster', 21.19, -22.8, 10.21, F2, F3, [], { color: uw });
  wx('plaster', 10.11, -22.68, 19.87, F2, F3, [[-14.55, -10.76, 3.0], [10.4, 14.4, 3.0]], { color: uw });
  wx('plaster', 10.11, 21.04, 26.09, F2, F3, [], { color: uw });
  wx('plaster', 12.75, -22.83, 26.19, F2, F3, [], { color: uw }); wz('plaster', 26.19, 10.0, 12.85, F2, F3, [], { color: uw });
  // doors (numbers from the plan)
  const n2N = [[-14.6, '0262'], [-11.2, '0264'], [-7.8, '0266'], [-4.2, '0268'], [3.7, '0288'], [10.8, '0290']];
  const n2S = [[-14.5, '0257'], [-10.9, '0261'], [-5.8, '0263'], [-0.1, '0267'], [2.1, '0269'], [5.5, '0275'], [8.8, '0277']];
  const w2W = [[-15.5, '0250'], [-8.0, '0248'], [0.0, '0246'], [6.35, '0244'], [8.1, '0242'], [11.5, '0240'], [17.0, '0238']];
  const w2E = [[-12.2, '0253'], [-9.1, '0251'], [-6.0, '0249'], [-3.0, '0247'], [3.3, '0245'], [6.4, '0243'], [9.5, '0241'], [12.6, '0239'], [17.0, '0237']];
  const e2W = [[-16.8, '0201'], [-8.5, '0203'], [-4.4, '0205'], [2.0, '0211'], [7.6, '0213'], [23.5, '0220']];
  const e2E = [[-21.0, '0296'], [-17.3, '0200A'], [-12.3, '0200'], [-7.0, '0200D'], [-1.0, '0204'], [9.0, '0208'], [17.2, '0208A'], [21.8, '0210A'], [25.06, '0210']];
  const s2S = [[-19.5, '0234'], [-15.2, '0232'], [-7.5, '0228'], [-0.5, '0220A'], [5.0, '0220']];
  udoors('z', -24.58, 1, n2N); udoors('z', -22.68, -1, n2S); udoors('x', -22.6, 1, w2W); udoors('x', -20.6, -1, w2E);
  udoors('x', 10.21, 1, e2W); udoors('x', 12.65, -1, e2E); udoors('z', 21.04, -1, s2S); udoors('z', 19.87, 1, [[7.8, '0215']]);
  udoors('z', -17.31, -1, [[-18.6, '0255']]); udoors('x', -22.6, 1, [[20.45, '0236']], { w: 0.85, transom: null });
  door('x', -20.6, -1, 0.15, F2, { w: 1.1, glass: true, color: '#7b5a3a' }); sign(C_STAIR(3), -20.63, F2 + 2.62, 0.15, 0.34, 0.13, -PI / 2);
  K.box('steel', -22.62, F2, 3.35, -22.58, F2 + 2.2, 4.45, { color: '#b9bdc2' }); K.box('steel', -22.61, F2, 3.89, -22.57, F2 + 2.2, 3.91, { color: '#7d8186' });
  openDoor('x', -19.44, 1, -27.5, F2, 1.0, { plate: '0259', color: '#7a5034' }); K.floor('tile', -19.9, -28.0, -19.4, -27.0, F2, { color: '#d8d2c4' });
  for (const [axis, f, n, a, b, list] of [['z', -24.58, 1, -17.3, 13.67, n2N], ['z', -22.68, -1, -17.3, 10.21, n2S], ['x', -22.6, 1, -17.31, 19.87, [...w2W, [4.0]]], ['x', -20.6, -1, -17.16, 19.87, [...w2E, [0.15]]], ['x', 10.21, 1, -22.68, 19.87, e2W.slice(0, 5)], ['x', 12.65, -1, -22.83, 26.09, e2E], ['z', 21.04, -1, -22.6, 10.21, s2S]])
    wains(axis, f, n, a, b, F2, 0.14, gapsOf(list), { m: 'paint', color: '#4a3a2c', cap: false, base: false, d: 0.015 });
  for (let z = -21.0; z < 25; z += 4.0) K.lightPanel(11.43, C2, z, 0.32, 1.25, { k: 2.8 });
  for (let x = -15.0; x < 12; x += 4.2) K.lightPanel(x, C2, -23.63, 1.25, 0.32, { k: 2.8 });
  for (let z = -15.0; z < 19; z += 4.2) K.lightPanel(-21.6, C2, z, 0.32, 1.25, { k: 2.8 });
  for (let x = -20.0; x < 9; x += 4.4) K.lightPanel(x, C2, 20.45, 1.25, 0.3, { k: 2.6 });
  K.lightPanel(-18.37, C2, -27.5, 0.32, 1.25, { k: 2.8 });
  exitSign(11.43, C2 - 0.2, -22.6, PI); exitSign(-21.6, C2 - 0.2, 19.8, PI);
  K.text('', 12.62, F2 + 1.65, 1.0, { w: 1.2, h: 0.8, ry: -PI / 2, bg: '#c49a62', lines: [''], px: 256, draw: (g, Wd, H) => {
    let s = 41; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 8; i++) { const w = Wd * (0.16 + r() * 0.12), h = H * (0.24 + r() * 0.2), x0 = r() * (Wd - w), y0 = r() * (H - h); g.fillStyle = ['#f5f1e6', '#13294b', '#e84a27', '#f3d36b', '#ffffff'][Math.floor(r() * 5)]; g.fillRect(x0, y0, w, h); g.fillStyle = 'rgba(30,30,30,0.5)'; for (let k = 0; k < 3; k++) g.fillRect(x0 + w * 0.1, y0 + h * (0.25 + k * 0.2), w * 0.6, h * 0.06); }
  } });
  K.npc(11.4, -19.0, { y: F2, pose: 'walk', path: [[11.4, -19.0], [11.4, 22.0], [11.4, -19.0], [-15.0, -23.6]], speed: 1.0, seed: 211 });

  // ---- classroom 259 (Technology Services' photo: navy tablet-arm chairs, chalkboards and a screen, three tall windows)
  const QX0 = -27.25, QX1 = -19.84, QZ0 = -29.19, QZ1 = -19.44;
  K.floor('tile', QX0, QZ0, QX1, QZ1, F2, { thick: 0.08, color: '#d8d2c4' });
  K.ceiling('ceiling', QX0, QZ0, QX1, QZ1, 7.0, { color: '#f2efe8' });
  K.wall('plaster', QX0 - 0.2, QZ0 - 0.2, QX0 - 0.2, QZ1 + 0.3, F2, F3, { thick: 0.4, color: '#efe9da', window: 'window', openings: [-27.8, -24.3, -20.8].map((z) => ({ at: z - (QZ0 - 0.2) - 0.65, w: 1.3, y0: F2 + 0.85, y1: F2 + 3.0 })) });
  wz('plaster', QZ0 - 0.2, QX0 - 0.4, QX1, F2, F3, [], { thick: 0.4, color: '#efe9da' });
  wz('plaster', QZ1 + 0.3, QX0 - 0.4, QX1, F2, F3, [], { thick: 0.6, color: '#efe9da' });
  for (const [axis, f, n, a, b, gaps] of [['z', QZ0, 1, QX0, QX1, []], ['z', QZ1, -1, QX0, QX1, []], ['x', QX1, -1, QZ0, QZ1, [[-28.1, -26.9]]], ['x', QX0, 1, QZ0, QZ1, []]])
    wains(axis, f, n, a, b, F2, 0.14, gaps, { m: 'paint', color: '#4a3a2c', cap: false, base: false, d: 0.015 });
  for (const z of [-27.8, -24.3, -20.8]) { radiator(QX0 + 0.15, z, 1.1, false, F2); K.box('paint', QX0 - 0.03, F2 + 0.85, z - 0.02, QX0 + 0.01, F2 + 3.0, z + 0.02, { color: '#f4f2ec' }); K.box('paint', QX0 - 0.03, F2 + 1.9, z - 0.65, QX0 + 0.01, F2 + 1.95, z + 0.65, { color: '#f4f2ec' }); }
  for (const [a, b] of [[-26.8, -24.2], [-22.9, -20.3]]) { K.box('matte', a, F2 + 0.9, QZ1 - 0.03, b, F2 + 2.15, QZ1, { color: '#25292a' }); K.box('metal', a, F2 + 0.87, QZ1 - 0.1, b, F2 + 0.9, QZ1, { color: '#b5a37e' }); }
  K.box('matte', -25.0, F2 + 2.95, QZ1 - 0.15, -22.1, F2 + 3.08, QZ1 - 0.02, { color: '#e8e8e6' });
  K.text('', -23.55, F2 + 2.05, QZ1 - 0.06, { w: 2.6, h: 1.6, ry: PI, bg: '#3f6fb5', glow: 1.1, lines: [''], draw: (g, Wd, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2e5aa0'); gr.addColorStop(1, '#5d8fd0'); g.fillStyle = gr; g.fillRect(0, 0, Wd, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.1}px system-ui`; g.fillText('ENGL 200', Wd / 2, H * 0.32);
    g.font = `500 ${H * 0.06}px system-ui`; g.fillText('Introduction to the Study of Literature', Wd / 2, H * 0.46); g.fillText('Week 6 - The sonnet', Wd / 2, H * 0.58);
  } });
  K.boxC('wood', -20.6, F2, -20.4, 0.62, 1.1, 0.6, { color: '#b5803f', collide: true });
  const navy = '#1f2b55';
  const tab = (x, z) => { K.chair(x, z, 0, { color: navy, mat: 'plastic', y: F2 }); K.boxC('plastic', x - 0.28, F2 + 0.68, z + 0.08, 0.3, 0.025, 0.42, { color: '#2a2622' }); };
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) if (!(r === 4 && i > 4)) tab(-26.2 + i * 0.85, -28.2 + r * 1.15);
  K.solidBox(-26.6, -28.6, -20.6, -23.2, F2, F2 + 0.9);
  for (const x of [-25.6, -23.0, -21.0]) for (const z of [-27.5, -24.3, -21.4]) K.lightPanel(x, 7.0, z, 1.25, 0.32, { k: 3.4 });
  light('f2', -23.5, F2 + 2.6, -24.5, { color: '#fff3e2', k: 6, dist: 12 });
  K.npc(-26.2 + 2 * 0.85, -28.2 + 1.15 * 3, { y: F2, ry: 0, pose: 'read', seed: 223, name: 'Student', say: ['ENGL 200 meets here. Bring the anthology, she checks.', 'Best windows in the building, these. You can see all the way down Wright.'] });

  // ================================================================== THIRD FLOOR (03): the east corridor under the roof
  const C3 = 10.3;
  ucorr(10.77, -22.05, 12.62, 18.34, F3, C3, '#dcd6ca');
  wx('plaster', 10.67, -22.2, 18.49, F3, 10.6, [[-14.55, -10.76, 3.0], [10.4, 14.4, 3.0]], { color: uw });
  wx('plaster', 12.72, -22.2, 18.49, F3, 10.6, [], { color: uw });
  wz('plaster', -22.15, 10.57, 12.82, F3, 10.6, [], { color: uw }); wz('plaster', 18.44, 10.57, 12.82, F3, 10.6, [], { color: uw });
  const f3W = [[-20.4, '0313A'], [-16.7, '0313'], [-7.7, '0311'], [-1.8, '0309'], [3.5, '0307'], [8.1, '0305'], [16.4, '0300']];
  const f3E = [[-20.9, 'WOMEN'], [-15.6, 'MEN'], [-6.0, '0315'], [5.5, '0303'], [11.9, '0301'], [16.9, '0302']];
  doors('x', 10.77, 1, F3, f3W, { color: '#7a5034', transom: null }); doors('x', 12.62, -1, F3, f3E, { color: '#7a5034', transom: null });
  for (const [z, n] of [[-22.05, 1], [18.34, -1]]) for (const s of [-1, 1]) door('z', z, n, 11.695 + s * 0.44, F3, { w: 0.86, glass: true, color: '#6a4428', hinge: s < 0 ? 'r' : 'l' });
  wains('x', 10.77, 1, -22.0, 18.3, F3, 0.14, [[-14.6, -10.7], [10.35, 14.45], ...gapsOf(f3W)], { m: 'paint', color: '#4a3a2c', cap: false, base: false, d: 0.015 });
  wains('x', 12.62, -1, -22.0, 18.3, F3, 0.14, gapsOf(f3E), { m: 'paint', color: '#4a3a2c', cap: false, base: false, d: 0.015 });
  for (let z = -19.5; z < 17; z += 4.2) K.lightPanel(11.7, C3, z, 0.32, 1.25, { k: 2.8 });
  for (let z = -18.0; z < 17; z += 8.4) K.tube('paint', [10.8, C3 - 0.25, z], [12.6, C3 - 0.25, z], 0.05, 8);
  exitSign(11.7, C3 - 0.25, -22.0, 0); exitSign(11.7, C3 - 0.25, 18.3, PI);

  // ================================================================== things to do
  // Clues a curious visitor can find (the plaque, the notice board, wet footprints by the old pool, a haiku at the open
  // mic): any three wake the legend (they set 'english-haunt' and reveal the three ghost spots); visit all three and the
  // building lets you put it to rest. Also: the open mic in 160, a dry lap of the old pool, paper planes in the atrium.
  {
    const IN = ctx.interiors, FL = (k) => !!(IN && IN.flags[k]);
    const toast = (g, a, b, ms = 5200) => { if (g && g.hud) g.hud.toast(a, b, ms); };
    const snd = (g, fn) => { try { const a = g && g.activities && g.activities.audio; if (a) fn(a); } catch { /* silent */ } };
    const give = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* no points */ } };
    const once = (g, key, n, why) => { if (!IN || IN.flags[key]) return false; IN.setFlag(key, true); give(g, n, why); return true; };
    const timers = new Set();
    const after = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    if (IN && IN.on) IN.on('exit', () => { for (const t of timers) clearTimeout(t); timers.clear(); });
    const spotOf = (id) => ik.spots.find(q => q.id === id);
    const CL = ['plaque', 'board', 'prints', 'poem'];
    const clues = () => CL.filter(c => FL('english-clue-' + c)).length;
    const clue = (g, k) => {
      if (!IN || FL('english-clue-' + k)) return '';
      IN.setFlag('english-clue-' + k, true);
      const n = clues();
      if (n >= 3 && !FL('english-haunt-found')) {
        IN.setFlag('english-haunt-found', true); IN.setFlag('english-haunt', true);
        for (const s of ['pool', 'stair', 'room']) IN.setFlag('spot:english-ghost-' + s, true);
        after(3200, () => { snd(g, a => a.thud()); toast(g, 'The lights dip', 'A pool nobody uses. A cap nobody claims. Footsteps nobody makes. Somewhere below, a door that was shut is open. The stories name three places: the old pool, the first landing of Stairwell 2, and the office across from 0105. Go and look.', 11000); give(g, 10, 'Woke the English Building legend'); });
        return ' That is the third odd thing about this building.';
      }
      return n < 3 ? ` (Odd thing ${n} of 3 about this building.)` : '';
    };

    // ---- clue: the plaque (same spot as before, now it counts)
    spotOf('english-plaque').onInteract = (g) => toast(g, "The Woman's Building, 1905",
      "Dedicated on 16 October 1905, the day Edmund J. James was installed as president. McKim, Mead and White's Georgian Revival building was the women students' own: social rooms, a 92 by 50 ft gymnasium upstairs and a swimming pool on the lower level. Bevier Hall from 1947; the English Building since 1956. Nobody mentions the pool any more." + clue(g, 'plaque'), 9500);

    // ---- clue: the notice board in the north hall
    K.box('wood', 12.8, 1.3, -18.9, 14.6, 2.4, -18.86, { color: '#5a3a22' });
    K.text('', 13.7, 1.85, -18.85, { w: 1.7, h: 1.0, ry: 0, bg: '#b58a5a', lines: [''], px: 300, draw: (g, w, h) => {
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${60 + Math.random() * 40},30,0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
      const sheet = (x, y, sw, sh, rot, col, lines, pin = '#c62828') => { g.save(); g.translate(x * w, y * h); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-sw * w / 2 + 4, -sh * h / 2 + 5, sw * w, sh * h); g.fillStyle = col; g.fillRect(-sw * w / 2, -sh * h / 2, sw * w, sh * h);
        g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([t, px, c, wt], i) => { g.fillStyle = c || '#1b1b1b'; g.font = `${wt || 600} ${px * h}px Georgia, serif`; g.fillText(t, 0, (-sh / 2 + 0.16 * sh + i * (sh * 0.72 / Math.max(1, lines.length - 1 || 1))) * h, sw * w * 0.92); });
        g.fillStyle = pin; g.beginPath(); g.arc(0, -sh * h / 2 + 9, 6, 0, 7); g.fill(); g.restore(); };
      sheet(0.2, 0.3, 0.33, 0.48, -0.04, '#f6f1e2', [['OPEN MIC', 0.085, '#13294b', 800], ['Room 160, every day', 0.05], ['Original poems only', 0.05], ['Snaps, not claps', 0.045, '#7a1f2b']]);
      sheet(0.56, 0.36, 0.34, 0.6, 0.03, '#fff7c9', [['LOST', 0.1, '#7a1f2b', 800], ['one wool bathing cap', 0.05], ['c. 1908, initials inside', 0.045], ['If found, do NOT return', 0.045], ['it to the lower level.', 0.045], ['- Custodial', 0.04, '#555']], '#1f63c6');
      sheet(0.87, 0.3, 0.22, 0.44, -0.02, '#e9f1f6', [['Night class', 0.05], ['in 259', 0.05], ['CANCELLED', 0.058, '#7a1f2b', 800], ['(lights again)', 0.04, '#555']], '#2e9e5b');
      sheet(0.2, 0.8, 0.34, 0.26, 0.02, '#f1e4ef', [['Ghost tours?', 0.055, '#13294b', 800], ['There is no ghost.', 0.045], ['- The Department', 0.04, '#555']], '#f2b134');
      sheet(0.8, 0.8, 0.34, 0.26, -0.03, '#f6f1e2', [['DRY LAPS', 0.06, '#13294b', 800], ['old pool, lower level', 0.045], ['bring your own water', 0.04, '#555']]);
    } });
    K.spot('english-clue-board', 13.7, -17.75, 'Read the notice board', (g) => toast(g, 'Notice board',
      'OPEN MIC in Room 160. DRY LAPS at the old pool, lower level. And a yellow card: "LOST: one wool bathing cap, c. 1908, initials inside. If found, do NOT return it to the lower level. Custodial."' + clue(g, 'board'), 9000), { r: 1.3 });

    // ---- clue: wet footprints on the dry tile of the pool room, from the door to the edge
    [[-20.75, 22.45], [-21.05, 22.8], [-20.75, 23.15], [-21.05, 23.45], [-20.78, 23.7]].forEach(([x, z]) => { K.box('matte', x - 0.05, FB + 0.002, z - 0.12, x + 0.05, FB + 0.006, z + 0.08, { color: '#7d8a86' }); K.box('matte', x - 0.04, FB + 0.002, z + 0.1, x + 0.04, FB + 0.006, z + 0.15, { color: '#7d8a86' }); });
    K.spot('english-clue-prints', -20.9, 22.95, 'Look at the wet footprints', (g) => toast(g, 'Wet footprints',
      'Bare feet, small, still wet. They cross the tile from the door to the edge of a pool that has been dry for decades. They do not come back.' + clue(g, 'prints'), 8000), { y: FB, r: 1.0 });
    K.text('DRY LAPS ONLY  ·  NO DIVING  ·  NO RUNNING (EXCEPT LAPS)', -9.63, FB + 2.2, 25.7, { w: 3.4, h: 0.3, ry: -PI / 2, bg: '#24443a', fg: '#ebeee6', px: 72 });

    // ---- the open mic in 160: read a poem a line at a time
    K.tube('metal', [7.45, F1, -20.3], [7.45, 1.42, -20.3], 0.012, 6); K.cyl('metal', 7.45, F1, -20.3, 0.16, 0.18, 0.025, { seg: 14, color: '#2a2b2e' });
    K.geo('matte', new THREE.SphereGeometry(0.035, 10, 8), 7.42, 1.45, -20.3, { color: '#1b1b1d' }); K.tube('metal', [7.45, 1.42, -20.3], [7.4, 1.45, -20.3], 0.01, 5);
    K.text('', 6.3, 1.75, -19.43, { w: 0.85, h: 1.15, ry: PI, bg: '#13294b', lines: [''], px: 320, draw: (g, w, h) => {
      g.textAlign = 'center'; g.fillStyle = '#ff5f05'; g.font = `800 ${h * 0.12}px Georgia, serif`; g.fillText('OPEN', w / 2, h * 0.16); g.fillText('MIC', w / 2, h * 0.29);
      g.strokeStyle = '#f4ead8'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h * 0.62); g.lineTo(w / 2, h * 0.78); g.stroke(); g.fillStyle = '#f4ead8'; g.beginPath(); g.ellipse(w / 2, h * 0.5, w * 0.1, h * 0.11, 0, 0, 7); g.fill(); g.fillRect(w * 0.36, h * 0.78, w * 0.28, 6);
      g.font = `600 ${h * 0.055}px Georgia, serif`; g.fillText('Stand at the mic. Read.', w / 2, h * 0.88); g.fillText('Snaps, not claps.', w / 2, h * 0.95);
    } });
    K.npc(3.2 - 0.98 + 0.5, -24.94, { ry: PI / 2, y: 0.22, pose: 'sit', seed: 301 });
    K.npc(3.2 - 0.98 * 2 + 0.5, -22.3, { ry: PI / 2, y: 0.44, pose: 'sit', seed: 317, name: 'Poet', say: ['I am reading after you. It is forty stanzas about the Six Pack dining hall. Be gentle.', 'Snaps mean yes. Silence means also yes, but quieter.'] });
    K.npc(3.2 - 0.98 * 2 + 0.5, -26.26, { ry: PI / 2, y: 0.44, pose: 'sit', seed: 331 });
    const POEMS = [
      ['Ode to the 22 Illini', ['O 22, you come in threes or not at all,', 'a caravan of headlights down Green Street in the rain.', 'I ran for you. You saw me run.', 'You closed your doors like a book I had not finished.'], 'Snaps all round. Somebody in the back whispers: "too real."'],
      ['Quad Squirrel, 4 p.m.', ['He holds my granola bar the way I hold my GPA:', 'with both hands, and no intention of sharing.', 'We regard each other across the diagonal walk.', 'Only one of us has a plan for winter.'], 'Snaps. The lecturer wipes away a tear, or possibly chalk.'],
      ['Haiku for This Building', ['Footsteps overhead.', 'The third floor is locked tonight.', 'Who is turning pages?'], 'Nobody snaps. Somewhere below, a door closes by itself.'],
    ];
    let poem = 0, line = 0;
    K.spot('english-poetry', 7.9, -20.3, 'Step up to the open mic', (g, s) => {
      const [title, lines, end] = POEMS[poem];
      toast(g, title, lines[line], 3600); snd(g, a => a.blip(660 - line * 40, 0.12, 'sine', 0.05));
      line++; s.label = line < lines.length ? 'Read the next line' : 'Finish the poem';
      if (line < lines.length) return;
      line = 0; s.label = 'Read another poem';
      const pi = poem, extra = pi === 2 ? clue(g, 'poem') : '';
      after(2600, () => { toast(g, 'Open mic', end + extra, 6000); if (pi !== 2) for (let i = 0; i < 10; i++) after(i * 110 + Math.random() * 80, () => snd(g, a => a.blip(2300 + Math.random() * 900, 0.02, 'square', 0.04))); });
      once(g, 'english-poem-' + poem, 5, 'Read at the open mic'); poem = (poem + 1) % POEMS.length;
    }, { r: 1.0 });

    // ---- the atrium rail: paper planes into the light well
    const plane = new THREE.Mesh((() => { const c = new THREE.ConeGeometry(0.11, 0.36, 3); c.rotateX(PI / 2); c.scale(1, 0.22, 1); return c; })(), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#555555', roughness: 0.8 }));
    plane.visible = false; plane.name = 'paper-plane'; ik.root.add(plane);
    const toKit = (x, y, z) => new THREE.Vector3(z - ZD, y, XD - x);
    let fly = null;
    const LAND = [[-5.9, -5.6, FB + 0.76, 'A perfect landing on a white table, right on top of somebody\'s problem set. They add it to the pile.'], [-4.6, -2.0, FB + 0.76, 'It lands in an open backpack. Its owner will find it in three weeks.'], [-5.2, 3.2, FB + 0.02, 'Nose first into the blue carpet. The design needs work; fold the wings wider.'], [-6.1, 1.6, FB + 0.76, 'It skids across a table and stops against a coffee cup. A thumbs-up from below.'], [-4.2, 6.6, FB + 0.5, 'A student catches it without looking up from their laptop. Legendary.']];
    const atr = spotOf('english-atrium'); atr.label = 'Throw a paper plane into the atrium';
    atr.onInteract = (g) => {
      if (fly) return;
      const L = LAND[Math.floor(Math.random() * LAND.length)];
      fly = { t: 0, L, a: toKit(-5.3, 1.35, -9.4), b: toKit(L[0], L[2], L[1]), sw: (Math.random() - 0.5) * 3 }; plane.visible = true;
      snd(g, a => a.blip(900, 0.08, 'sine', 0.04));
      if (!FL('english-plane')) toast(g, 'The atrium', 'The Woman\'s Building was built round an open courtyard; it is roofed with steel trusses and glass now, and room 0025 is the study floor below. It is also the best paper-plane range on campus.', 6500);
    };

    // ---- the old pool: a dry lap (from the shallow-end steps to the deep-end wall and back), and who is waiting there
    const ghost = new THREE.Group(), gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.78, 1.2), transparent: true, opacity: 0, depthWrite: false });
    { const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.36, 1.2, 14, 1, true), gm); dress.position.y = 0.6; const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), gm); top.scale.set(1, 1.25, 0.75); top.position.y = 1.28;
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gm); hd.position.y = 1.58; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 6, 0, PI * 2, 0, PI * 0.5), gm); cap.position.y = 1.6; ghost.add(dress, top, hd, cap); }
    { const p = toKit(-23.4, BY, 25.7); ghost.position.copy(p); } ghost.visible = false; ghost.name = 'english-ghost'; ik.root.add(ghost);
    let lap = null;
    K.spot('english-pool-lap', -13.7, 25.7, 'Swim a dry lap', (g) => {
      if (lap) return;
      lap = { t: 0, turned: false }; snd(g, a => { a.blip(880, 0.1, 'square', 0.08); });
      toast(g, 'Dry lap', 'Take your mark . . . GO! Touch the deep-end wall and come back to the steps. Running is allowed; it is 1908 rules.', 4200);
    }, { y: BY, r: 1.3 });
    K.spot('english-rest', -25.4, 27.9, 'Leave the bathing cap by the pool', (g, s) => {
      if (!IN) return;
      const on = !FL('english-haunt'); IN.setFlag('english-haunt', on);
      s.label = on ? 'Leave the bathing cap by the pool' : 'Pick the cap up again';
      toast(g, 'The old pool', on ? 'You pick the cap up again. The pendant lamp shivers. She has noticed.' : 'You set the old wool cap on the tile at the deep end. The lamp steadies. The cold goes out of the room like a held breath let go. Pick it up again if you miss her.', 7000);
      snd(g, a => on ? a.thud() : a.success());
    }, { y: FB, r: 1.1, hidden: true });
    // the ghost spots keep their words; seeing all three ends the story
    for (const k of ['pool', 'stair', 'room']) {
      const s = spotOf('english-ghost-' + k), f0 = s && s.onInteract; if (!s) continue;
      s.onInteract = (g, sp, I3) => {
        if (f0) f0(g, sp, I3);
        if (!IN || FL('english-seen-' + k)) return;
        IN.setFlag('english-seen-' + k, true); snd(g, a => a.blip(220, 0.5, 'sine', 0.06));
        const n = ['pool', 'stair', 'room'].filter(q => FL('english-seen-' + q)).length;
        if (n < 3) { after(900, () => toast(g, 'The legend', `${n} of 3 places. The air is a little colder than it was.`, 3600)); return; }
        IN.setFlag('spot:english-rest', true);
        after(5200, () => { toast(g, 'She only wanted to be noticed', 'Three places, three stories, and no record that any of it happened. On the pool deck, in the corner past the deep end, lies a small wool bathing cap that was not there before. You could leave it by the water.', 10000); give(g, 25, 'Followed the English Building legend'); snd(g, a => a.success()); });
      };
    }
    const pv = new THREE.Vector3();
    ik.onUpdate((dt, t, g, it) => {
      if (!g || !it) return;
      it.root.worldToLocal(pv.copy(g.player.pos));
      const X = XD - pv.z, Z = pv.x + ZD, inPool = X > PX0 && X < PX1 && Z > PZ0 && Z < PZ1 && pv.y < -2;
      // the figure in the deep end: there while you keep your distance, gone when you come close
      const d = Math.hypot(X + 23.4, Z - 25.7), want = FL('english-haunt') && inPool ? Math.max(0, Math.min(1, (d - 2.4) / 2.5)) * 0.4 : 0;
      gm.opacity += (want - gm.opacity) * Math.min(1, dt * 2.5); ghost.visible = gm.opacity > 0.01;
      if (ghost.visible) { ghost.position.y = BY + 0.06 + Math.sin(t * 1.3) * 0.04; ghost.rotation.y = Math.sin(t * 0.5) * 0.3; }
      if (lap) {
        lap.t += dt;
        if (!lap.turned && X < BX0 + 0.75 && inPool) { lap.turned = true; snd(g, a => a.blip(1320, 0.08, 'square', 0.08)); toast(g, 'Turn!', FL('english-haunt') ? 'Something cold brushes your ankle. Swim faster.' : 'Halfway. Back to the steps!', 2200); }
        else if (lap.turned && X > -14.2) {
          const s = lap.t, best = IN && IN.flags['english-lap-best']; lap = null;
          if (IN && (!best || s < best)) IN.setFlag('english-lap-best', +s.toFixed(2));
          toast(g, 'Dry lap: ' + s.toFixed(1) + ' s', (best && s >= best ? `Your best is still ${(+best).toFixed(1)} s. ` : 'A new personal best. ') + (s < 6.5 ? 'Varsity pace. The 1908 team would have taken you.' : s < 10 ? 'Respectable, for someone swimming in air.' : 'A leisurely length. The water would have helped.'), 6000);
          snd(g, a => a.success()); once(g, 'english-lap', 10, 'Swam a dry lap of the old pool'); if (s < 6.5) once(g, 'english-lap-fast', 10, 'Varsity dry lap');
        } else if (lap.t > 1.5 && pv.y > FB - 0.4) { lap = null; toast(g, 'Dry lap', 'You climbed out. Disqualified. Start again from the bottom of the steps.', 3600); }
        else if (lap.t > 60) lap = null;
      }
      if (fly) {
        fly.t += dt / 3.4; const u = Math.min(1, fly.t), e = u * u * (3 - 2 * u), side = Math.sin(u * PI * 2.2) * (1 - u) * 1.6 + fly.sw * Math.sin(u * PI) * 0.4;
        const p = pv.copy(fly.a).lerp(fly.b, e); p.z += side; p.y += Math.sin(u * PI) * 0.9 * (1 - u);
        plane.lookAt(p); plane.position.copy(p); plane.rotation.z += Math.sin(u * 20) * 0.1;
        if (u >= 1) { const msg = fly.L[3]; fly = null; plane.visible = true; toast(g, 'Paper plane', msg, 5200); once(g, 'english-plane', 3, 'Paper plane in the atrium'); }
      }
    });
    // ---- below ground the shared camera rig keeps itself above world y 0.3 (fine outdoors, wrong in a basement: it
    //      would float over the ceiling and look down through it), so down here the camera is placed again after the
    //      rig has run: same shoulder view, same march against the walls and ceiling of this interior
    { let bc = 0, on = false;
      ik.onUpdate((dt, t, g, it) => {
        const rig = g && g.rig, P = g && g.player; if (!rig || !P || !it || !rig.headS || !rig.cam) return;
        if (g.state !== 'play' || P.pos.y > -1.0) { on = false; return; }
        const pitch = rig.pitch, yaw = rig.yaw, h = rig.headS, sh = rig.shS || 0, rx = Math.cos(yaw), rz = Math.sin(yaw);
        const fx = Math.sin(yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
        const want = Math.min(rig.targetDist || 3.2, rig.maxDist || 3.6); let d = want;
        for (let s = 0.6; s <= want; s += 0.15) {
          const x = h.x + rx * sh - fx * s, y = h.y - fy * s, z = h.z + rz * sh - fz * s;
          if (it.coll.inside(x, z, y)) { d = Math.max(0.8, s - 0.4); break; }
          if (y < P.pos.y + 0.25) { d = Math.max(0.8, s - 0.1); break; }
        }
        if (!on) { on = true; bc = Math.min(d, rig.cur || d); }
        bc += (d - bc) * Math.min(1, dt * (d < bc ? 18 : 3));
        rig.cam.position.set(h.x + rx * sh - fx * bc, Math.max(P.pos.y + 0.3, h.y - fy * bc), h.z + rz * sh - fz * bc);
        rig.cam.lookAt(h.x + rx * sh + fx * 10, h.y - Math.sin(pitch) * 10, h.z + rz * sh + fz * 10);
      });
    }
  }

  // ================================================================== atlas signs: pack, then lay the panels
  packAtlas();
  for (const f of later) f();
  atlasPlanes(ik);

  // ================================================================== light by level
  // The floors above ground are the photos' bright cream building; the basement corridors stay dim, the fluorescent lab
  // and the skylit atrium floor (0025) are bright. Blended by where the camera is, so nothing pops.
  const LV = {
    up: { exp: 1.32, hemi: 1.0, env: 0.42, key: 0.85 },
    lab: { exp: 1.18, hemi: 0.72, env: 0.22, key: 0.4 },
    gal: { exp: 0.95, hemi: 0.62, env: 0.26, key: 0.55 },             // the skylit gallery round the atrium
    down: { exp: 1.0, hemi: 0.5, env: 0.12, key: 0.4 },
  };
  ik.exposure = LV.up.exp;
  const cam = new THREE.Vector3();
  const sm = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const inR = (v, a, b, m = 0.5) => sm(v, a - m, a + m) * sm(v, b + m, b - m);
  ik.onUpdate((dt, t, g, it) => {
    const I = ctx.interiors; if (!g || !it || !I) return;
    it.root.worldToLocal(cam.copy(g.camera.position));
    const X = XD - cam.z, Z = cam.x + ZD;                                             // back to the building frame
    const atr = inR(X, -8.65, -1.7) * inR(Z, -12.0, 12.5);
    const up = Math.max(sm(cam.y, FB + 1.6, -0.2), atr);
    const lab = inR(X, 6.0, 20.0) * inR(Z, 19.95, 29.3);
    const gal = inR(X, -9.05, -1.82, 0.8) * inR(Z, -11.24, 10.62, 0.8) * sm(cam.y, -0.4, 0.4) * sm(cam.y, 4.4, 3.6);
    const v = (k) => { const d = LV.down[k] + (LV.lab[k] - LV.down[k]) * lab, u = d + (LV.up[k] - d) * up; return u + (LV.gal[k] - u) * gal; };
    ik.exposure = v('exp'); g.renderer.toneMappingExposure = ik.exposure;
    if (I.hemi) I.hemi.intensity = v('hemi');
    if (I.scene) I.scene.environmentIntensity = v('env');
    if (I.key) I.key.intensity = v('key');
  });

  // ================================================================== the haunt (only with ctx.flags['english-haunt'])
  const base = ik.lights.map(l => ({ k: l.k, color: new THREE.Color(l.color) }));
  const cold = new THREE.Color('#7ea6ff'), tmp = new THREE.Color();
  const bulbCol = glowC('#ffd9a0', 4), bulbHallCol = glowC('#ffcf8a', 4);
  let dirty = false, open = 0;
  const flick = (t, s) => {                       // mostly on, with bursts of stutter and short blackouts
    const burst = Math.sin(t * 0.61 + s) + Math.sin(t * 0.23 + s * 2.1) > 0.9;
    if (!burst) return 0.92 + 0.08 * Math.sin(t * 50 + s);
    const n = Math.sin(t * 37 + s) + Math.sin(t * 23.3 + s * 1.7);
    return n > 0.6 ? 1 : n > -0.4 ? 0.35 : 0.04;
  };
  ik.onUpdate((dt, t) => {
    const haunted = !!(ctx.flags && ctx.flags['english-haunt']);
    const pool = ctx.interiors && ctx.interiors.pool;
    const P = (i) => (pool && i < pool.length && pool[i].visible ? pool[i] : null);
    // the door across from the graduate office: shut when all is normal; creaks a hand's width open and shuts in the haunt
    let target = 0;
    if (haunted) { const p = t % 12; target = p < 3 ? 0 : p < 6.5 ? 0.3 * Math.min(1, (p - 3) / 3.2) * (1 + 0.06 * Math.sin(t * 29)) : p < 9.5 ? 0.3 : p < 10.2 ? 0.3 * (1 - (p - 9.5) / 0.7) : 0; }
    open += (target - open) * Math.min(1, dt * (haunted ? 4 : 2));
    creak.rotation.y = -open;
    if (haunted) {
      dirty = true;
      const fp = flick(t, 1.3), fh = flick(t + 3.7, 4.1);
      bulbPool.material.color.copy(bulbCol).multiplyScalar(fp); bulbHall.material.color.copy(bulbHallCol).multiplyScalar(fh);
      let l = P(L.pool); if (l) { l.intensity = base[L.pool].k * fp; l.color.copy(base[L.pool].color); }
      l = P(L.bhall); if (l) l.intensity = base[L.bhall].k * fh;
      const c = 0.75 + 0.25 * Math.sin(t * 0.8);
      haze.visible = true; haze.material.opacity = 0.05 + 0.025 * c;
      l = P(L.office); if (l) { l.color.copy(tmp.copy(base[L.office].color).lerp(cold, 0.85)); l.intensity = base[L.office].k * (0.7 + 0.1 * c); }
    } else if (dirty) {
      dirty = false; haze.visible = false;
      bulbPool.material.color.copy(bulbCol); bulbHall.material.color.copy(bulbHallCol);
      for (const k of ['pool', 'bhall', 'office']) { const l = P(L[k]); if (l) { l.intensity = base[L[k]].k; l.color.copy(base[L[k]].color); } }
    }
  });
}

// Everything above is written in the exterior landmark's frame (X east, Z south; metres). K is the kit seen through
// that frame: a quarter turn and a shift put door 0 at the kit's origin with +z running in (local = [Z - ZD, XD - X]).
// Facings (ry) follow the building frame too: 0 faces +Z (south), PI / 2 faces +X (east, toward the Quad).
function rotKit(ik) {
  const P = (x, z) => [z - ZD, XD - x];
  const p3 = (p) => [p[2] - ZD, p[1], XD - p[0]];
  const ring = (r) => r.map(([x, z]) => P(x, z));
  const SK = { n: 'w', s: 'e', w: 's', e: 'n', t: 't', b: 'b' };
  const sk = (o) => (o && o.skip ? { ...o, skip: o.skip.replace(/[nswetb]/g, (c) => SK[c]) } : o || {});
  const rect = (x0, z0, x1, z1) => { const [a, b] = P(x0, z0), [c, d] = P(x1, z1); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };
  const R = (o = {}) => ({ ...o, ry: (o.ry || 0) + Math.PI / 2 });
  const DIR = { '+x': '-z', '-x': '+z', '+z': '+x', '-z': '-x' };
  const K = {
    box(m, x0, y0, z0, x1, y1, z1, o = {}) {
      if (!o.ry) { const [a, b, c, d] = rect(x0, z0, x1, z1); return ik.box(m, a, y0, b, c, y1, d, sk(o)); }
      const [cx, cz] = P((x0 + x1) / 2, (z0 + z1) / 2), hx = Math.abs(z1 - z0) / 2, hz = Math.abs(x1 - x0) / 2;
      ik.box(m, cx - hx, y0, cz - hz, cx + hx, y1, cz + hz, sk(o));
    },
    boxC(m, x, y, z, w, h, d, o) { K.box(m, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o); },
    quad(m, a, b, c, d, color, uv) { ik.quad(m, p3(a), p3(b), p3(c), p3(d), color, uv); },
    geo(m, g, x = 0, y = 0, z = 0, o = {}) {
      g = g.index ? g.toNonIndexed() : g;
      if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
      if (o.scale) g.scale(...(Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale]));
      g.translate(x, y, z); g.rotateY(Math.PI / 2); g.translate(-ZD, 0, XD);
      ik.geo(m, g, 0, 0, 0, { color: o.color, uvScale: o.uvScale });
    },
    cyl(m, x, y, z, r0, r1, h, o = {}) {
      K.geo(m, new THREE.CylinderGeometry(r0, r1, h, o.seg || 16, 1, !!o.open), x, y + h / 2, z, { ...o, uvScale: 2 * Math.PI * Math.max(r0, r1) });
      if (o.collide) K.solidCircle(x, z, Math.max(r0, r1), ...(o.collide === true ? [y, y + h] : o.collide));
    },
    tube(m, a, b, r, seg) { ik.tube(m, p3(a), p3(b), r, seg); },
    floor(m, x0, z0, x1, z1, y, o) { const [a, b, c, d] = rect(x0, z0, x1, z1); ik.floor(m, a, b, c, d, y, sk(o)); },
    ceiling(m, x0, z0, x1, z1, y, o) { const [a, b, c, d] = rect(x0, z0, x1, z1); ik.ceiling(m, a, b, c, d, y, o); },
    wall(m, x0, z0, x1, z1, y0, y1, o) { ik.wall(m, ...P(x0, z0), ...P(x1, z1), y0, y1, o); },
    stairs(x0, z0, x1, z1, y0, y1, dir, o) { const [a, b, c, d] = rect(x0, z0, x1, z1); ik.stairs(a, b, c, d, y0, y1, DIR[dir.toLowerCase()], o); },
    ramp(x0, z0, x1, z1, y0, y1, dir) {
      const [a, b, c, d] = rect(x0, z0, x1, z1), dl = DIR[dir.toLowerCase()];
      ik.ramps.push({ x0: a, z0: b, x1: c, z1: d, axis: dl[1], neg: dl[0] === '-', y0, y1 });
    },
    railing(x0, z0, x1, z1, y, o) { ik.railing(...P(x0, z0), ...P(x1, z1), y, o); },
    solid(r, y0, y1, cam) { ik.solid(ring(r), y0, y1, cam); },
    solidBox(x0, z0, x1, z1, y0, y1) { const [a, b, c, d] = rect(x0, z0, x1, z1); ik.solidBox(a, b, c, d, y0, y1); },
    solidCircle(x, z, r, y0, y1) { ik.solidCircle(...P(x, z), r, y0, y1); },
    floorZone(r, y) { ik.floorZone(ring(r), y); },
    ceilZone(r, y) { ik.ceilZone(ring(r), y); },
    light(x, y, z, o) { const [a, b] = P(x, z); ik.light(a, y, b, o); },
    lightPanel(x, y, z, w, d, o) { const [a, b] = P(x, z); ik.lightPanel(a, y, b, d, w, o); },
    text(str, x, y, z, o = {}) { const [a, b] = P(x, z); return ik.text(str, a, y, b, R(o)); },
    npc(x, z, o = {}) { const [a, b] = P(x, z); ik.npc(a, b, { ...R(o), path: o.path && o.path.map(([u, v]) => P(u, v)) }); },
    spot(id, x, z, label, fn, o) { const [a, b] = P(x, z); return ik.spot(id, a, b, label, fn, o); },
    exit(x, z, o) { const [a, b] = P(x, z); ik.exit(a, b, o); },
    table(x, z, w, d, o) { const [a, b] = P(x, z); ik.table(a, b, w, d, R(o)); },
    roundTable(x, z, r, o) { const [a, b] = P(x, z); ik.roundTable(a, b, r, o); },
    chair(x, z, ry = 0, o) { const [a, b] = P(x, z); ik.chair(a, b, ry + Math.PI / 2, o); },
    officeChair(x, z, ry = 0, o) { const [a, b] = P(x, z); ik.officeChair(a, b, ry + Math.PI / 2, o); },
    sofa(x, z, w, ry = 0, o) { const [a, b] = P(x, z); ik.sofa(a, b, w, ry + Math.PI / 2, o); },
    desk(x, z, ry = 0, o) { const [a, b] = P(x, z); ik.desk(a, b, ry + Math.PI / 2, o); },
    shelf(x, z, w, ry = 0, o) { const [a, b] = P(x, z); ik.shelf(a, b, w, ry + Math.PI / 2, o); },
    plant(x, z, o) { const [a, b] = P(x, z); ik.plant(a, b, o); },
    bin(x, z, o) { const [a, b] = P(x, z); ik.bin(a, b, o); },
  };
  return K;
}
