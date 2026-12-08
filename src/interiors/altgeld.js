// Altgeld Hall, inside (1897 library, then the College of Law, home of Mathematics since 1955).
//
// Laid out from the university's facility floor plans (Facilities & Services building 0026, floors 00-04), fitted to
// the OSM footprint. Local frame as in kit.js: origin = the north entrance on Green Street's side, +z runs south into
// the building, +x is east (the chime tower's side). Levels (metres, local): the entrance vestibule 0; the ground
// floor ("01") -1.5, partly below grade; the library floor ("02") 2.9; the gallery floor ("03") 7.3; the basement -4.2.
//
//  - North entrance (door 0): the oak doors under the "MATHEMATICS" fanlight into the vestibule and STAIR1, the grand
//    marble stair: the centre flight climbs to the library floor, the two side flights drop to the ground floor.
//  - 02: C0210, the mosaic hall in front of the library, with STAIR2 (the imperial stair: a flight each way, landings,
//    and return flights up to the gallery). Room 216, the Mathematics Library: Newton A. Wells's olive columns,
//    stencilled arcades and medallion frieze, a long oak circulation desk, the west aisle opening into the big west
//    reading room (long oak tables, bronze lamp bars, honey blinds). The light well rises two storeys to the painted
//    ceiling with the ring of chief justices. C0220 runs south past 0241/0243 to 0245 (chalkboards, Calc III) and
//    STAIR3; C0220A with the Main Office 273 and the Graduate Office 257 (both from the department directory), 0259-
//    0269, the restroom 0266. The tower room off C0210 holds the timber stair to the Altgeld Chimes.
//  - 03: the gallery corridor all round the light well, looking in through Wells's triple arcades at the four lunettes
//    (north "Arcadia", south "The Sacred Wood of the Muses", west "The Laboratory of Minerva", east "The Forge of
//    Vulcan"); lecture hall 314 (tiered) off its south side; office doors 313 and 321 (numbers from the directory,
//    their positions on the floor are approximate).
//  - 01: corridor C0111 below the library, the restrooms 0115/0119, the northwest entrance (door 1: the accessible
//    entrance with automatic doors in the stair turret; per the plan's note you go "down the ramp and continue east",
//    18 ft), C0140 past classrooms 0141-0147, the south corridor (0150-0178), STAIR3 and the east entrance on the
//    Quad side (door 2: steps up from outside to STAIR3's half landing).
//  - Basement: the stair down to a dim corridor of painted brick with steam pipes, a mechanical room (the fan room is
//    0170B on the plan), storage, a steel steam-tunnel hatch, and at its end an unremarkable locked door... which, once
//    ctx.flags['altgeld-dq'] is set, opens onto the legend's secret Dairy Queen (the Illini Union Board ran a real pop-up
//    Dairy Queen in Altgeld on 22 April 2024; the Daily Illini). It sits right behind the real "mysterious basement
//    door" in the west wall.
//
// The renovation: the Altgeld Hall and Illini Hall project closed the building to classes from fall 2023; Facilities &
// Services (July 2026) report the exterior restoration done and the interior phase (Phase 4) under way from 1 July 2026,
// with a restored library, back-lit glass dome, new reading room and elevators planned but not finished. No source shows
// the finished interior yet, so this is the layout students knew (the facility plans), with the library as photographed.
//
// Compromises: rooms whose use is unknown stay behind closed doors; the gallery's corridor ring is simplified; heights
// are rounded so stairs fit; the stair turrets' spiral stairs (STAIR4/STAIR5) are left out.
//
// Photo sources (Wikimedia Commons): "Front of Math Library (8712827404).jpg", "Front of Mathematics Library
// (8711698623).jpg", "Enterance to the Mathematics Library (8711708165).jpg", "Looking into the Math Library
// (8711708491).jpg", "Ceiling Mural in the Mathematics Library (11056031313).jpg", "Desk and Entrance in the Mathematics
// Library (11055955946).jpg", "Stuidents Studying in the Mathematics Library (11055987884).jpg", "Tile Floor Outside
// Mathematics Library (8712826594).jpg", "Altgeld Entry Way.JPG", "Altgeld Bell Tower.JPG". Text: Wikipedia "Altgeld
// Hall", EverGreene "Altgeld Hall", LAS news "Recreating a lost masterpiece", math.illinois.edu "History of Altgeld
// Hall" (chimes 1920), Daily Illini 2024-04-22, F&S project news (2026).
//
// Mission hooks (spots): 'altgeld-dq-door' (the locked basement door, visible), 'altgeld-dq' (the counter; only built
// when ctx.flags['altgeld-dq']), 'altgeld-library' (flavour), 'altgeld-tunnel' (hidden: the steam-tunnel hatch;
// shown once the flag 'spot:altgeld-tunnel' is set), 'altgeld-tower' (flavour: the gated tower stair), 'altgeld-314'
// (flavour: the lecture hall).
import * as THREE from 'three';
import { mergeGeometries, PRESETS } from './kit.js';

export const meta = {
  id: 'altgeld', name: 'Altgeld Hall', osm: 'w220347991',
  doors: [
    { at: [-100.9, -245.2] },                                                                              // Green St (north, main)
    { at: [-110.4, -223.6], n: [-1, 0], label: 'Enter Altgeld Hall (northwest, accessible)', local: [-8.2, 21.6, Math.PI / 2] },
    { at: [-81.55, -201.0], n: [1, 0], label: 'Enter Altgeld Hall (east)', local: [17.9, 44.2, -Math.PI / 2] },
  ],
};

const L1 = -1.5;           // the ground floor ("01")
const L2 = 2.9;            // the library floor ("02")
const L3 = 7.3;            // the gallery floor ("03")
const B = -4.2;            // the basement
const GR = -1.0;           // grade outside (the northwest entrance)
const PR = { x0: -5.9, x1: 6.2, z0: 11.9, z1: 19.5 };   // the library's pier ring: the light well under the dome
const DOME = 14.5;

function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const glowC = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// A plane carrying a canvas (or a texture shared between planes). o: ry, rx (floor -PI/2, ceiling PI/2), cut (alpha
// holes, alpha-tested so it sorts like a wall), glow (unlit), rough
function cplane(ik, src, x, y, z, w, h, o = {}) {
  let tex = src;
  if (!(src && src.isTexture)) { tex = new THREE.CanvasTexture(src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; }
  const mat = o.glow ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow), alphaTest: o.cut ? 0.5 : 0 })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.8, alphaTest: o.cut ? 0.5 : 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  me.position.set(x, y, z);
  if (o.rx) { me.rotation.order = 'YXZ'; me.rotation.set(o.rx, o.ry || 0, 0); } else me.rotation.y = o.ry || 0;
  me.name = 'canvas:' + (o.name || '');
  ik.root.add(me); ik.textMeshes.push(me);
  return { me, tex };
}

// ------------------------------------------------------------------------------------------- Wells's stencilling
function tile(n, draw) { const [c, g] = mk(n, n); draw(g, n); return c; }
let TILES = null;
function patterns(g) {
  if (TILES) return { olive: g.createPattern(TILES[0], 'repeat'), blue: g.createPattern(TILES[1], 'repeat'), ochre: g.createPattern(TILES[2], 'repeat') };
  const olive = tile(64, (t, n) => {
    t.fillStyle = '#5d6a3e'; t.fillRect(0, 0, n, n);
    t.strokeStyle = '#b8933f'; t.lineWidth = 3; t.beginPath(); t.arc(n / 2, n / 2, 25, 0, 7); t.stroke();
    t.strokeStyle = '#9a3a2a'; t.lineWidth = 3; t.beginPath(); t.arc(n / 2, n / 2, 13, 0, 7); t.stroke();
    t.fillStyle = '#d1ad52'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; t.beginPath(); t.arc(n / 2 + Math.cos(a) * 19, n / 2 + Math.sin(a) * 19, 3, 0, 7); t.fill(); }
    t.fillStyle = '#8a3426'; t.beginPath(); t.arc(n / 2, n / 2, 5, 0, 7); t.fill();
    t.strokeStyle = '#3d4d2c'; t.lineWidth = 2; for (const [cx, cy] of [[0, 0], [n, 0], [0, n], [n, n]]) { t.beginPath(); t.arc(cx, cy, 8, 0, 7); t.stroke(); }
  });
  const blue = tile(48, (t, n) => {
    t.fillStyle = '#3c5677'; t.fillRect(0, 0, n, n);
    t.fillStyle = '#a2392b'; t.beginPath(); t.moveTo(n / 2, 4); t.lineTo(n - 4, n / 2); t.lineTo(n / 2, n - 4); t.lineTo(4, n / 2); t.fill();
    t.fillStyle = '#d5b25a'; t.beginPath(); t.moveTo(n / 2, 14); t.lineTo(n - 14, n / 2); t.lineTo(n / 2, n - 14); t.lineTo(14, n / 2); t.fill();
    t.fillStyle = '#e9dfc6'; t.fillRect(n / 2 - 2, n / 2 - 2, 4, 4);
  });
  const ochre = tile(64, (t, n) => {
    t.fillStyle = '#c4a465'; t.fillRect(0, 0, n, n);
    t.strokeStyle = '#7f6a3c'; t.lineWidth = 2; t.beginPath(); t.arc(n / 2, n / 2, 22, 0, 7); t.stroke();
    t.strokeStyle = '#5e7a48'; t.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; t.beginPath(); t.moveTo(n / 2, n / 2); t.lineTo(n / 2 + Math.cos(a) * 18, n / 2 + Math.sin(a) * 18); t.stroke(); }
    t.fillStyle = '#9b3b2a'; t.beginPath(); t.arc(n / 2, n / 2, 4, 0, 7); t.fill();
  });
  TILES = [olive, blue, ochre];
  return { olive: g.createPattern(olive, 'repeat'), blue: g.createPattern(blue, 'repeat'), ochre: g.createPattern(ochre, 'repeat') };
}
// a stencilled archivolt (half annulus) centred (cx, cy), radii r0 < r1 (px)
function archivolt(g, cx, cy, r0, r1, pal = ['#c9a44a', '#55703f', '#9c3b2b']) {
  const n = Math.max(9, Math.round(r1 / 9));
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + Math.PI * i / n, a1 = Math.PI + Math.PI * (i + 1) / n;
    g.fillStyle = pal[i % 2]; g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); g.fill();
    const am = (a0 + a1) / 2; g.fillStyle = pal[2];
    g.beginPath(); g.arc(cx + Math.cos(am) * (r0 + r1) / 2, cy + Math.sin(am) * (r0 + r1) / 2, (r1 - r0) * 0.18, 0, 7); g.fill();
  }
  g.lineWidth = Math.max(2, (r1 - r0) * 0.12);
  g.strokeStyle = '#e2c46a'; g.beginPath(); g.arc(cx, cy, r1 - g.lineWidth / 2, Math.PI, 2 * Math.PI); g.stroke();
  g.strokeStyle = '#7d2a20'; g.beginPath(); g.arc(cx, cy, r0 + g.lineWidth / 2, Math.PI, 2 * Math.PI); g.stroke();
}
function medallion(g, cx, cy, r, seed) {
  const R = rng(seed);
  g.fillStyle = '#c7a246'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#e8d8ac'; g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.clip();
  g.fillStyle = '#7d6040'; g.beginPath(); g.ellipse(cx, cy + r * 0.95, r * 0.62, r * 0.5, 0, 0, 7); g.fill();       // shoulders
  g.fillStyle = '#a7835a'; g.beginPath(); g.ellipse(cx + (R() - 0.5) * r * 0.1, cy - r * 0.08, r * 0.3, r * 0.38, 0, 0, 7); g.fill();
  g.fillStyle = R() < 0.6 ? '#5a4330' : '#d9d2c2'; g.beginPath(); g.ellipse(cx, cy - r * 0.32, r * 0.31, r * 0.17, 0, Math.PI, 2 * Math.PI); g.fill();  // hair
  if (R() < 0.5) { g.fillStyle = '#d8cfbf'; g.beginPath(); g.ellipse(cx, cy + r * 0.12, r * 0.2, r * 0.16, 0, 0, Math.PI); g.fill(); }        // beard
  g.restore();
  g.strokeStyle = '#8a6a2a'; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.stroke();
}
function rosette(g, cx, cy, r) {
  g.fillStyle = '#4f7a44'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.5, r * 0.32, a, 0, 7); g.fill(); }
  g.fillStyle = '#d4b04f'; g.beginPath(); g.arc(cx, cy, r * 0.3, 0, 7); g.fill();
  g.fillStyle = '#9c3b2b'; g.beginPath(); g.arc(cx, cy, r * 0.13, 0, 7); g.fill();
}

// the lower band of a rotunda side: archivolts over five blind arches, stencilled spandrels, the medallion frieze.
// 11 m x 2.75 m; arch holes cut out (they show the wall or the room behind). door: paint the library's fanlight in
// the middle arch.
function lowerBand(door, L = 11, n = 5) {
  const W = 2048, s = W / L, Hh = Math.round(2.75 * s), [c, g] = mk(W, Hh), P = patterns(g), sp = L / n, r0 = 0.42 * sp, r1 = 0.51 * sp;
  const V = (v) => Hh - v * s;
  g.fillStyle = P.olive; g.fillRect(0, 0, W, Hh);
  // frieze
  g.fillStyle = '#7a2a21'; g.fillRect(0, V(2.5), W, (2.5 - 1.78) * s);
  g.fillStyle = '#d4b04f'; g.fillRect(0, V(2.55), W, 0.05 * s); g.fillRect(0, V(1.78), W, 0.04 * s);
  for (let k = 0; k <= n; k++) rosette(g, k * sp * s, V(2.14), 0.2 * s);
  for (let k = 0; k < n; k++) medallion(g, (k + 0.5) * sp * s, V(2.14), 0.3 * s, 17 + k * 31 + (door ? 7 : 0));
  // cornice with dentils
  g.fillStyle = '#4b5a36'; g.fillRect(0, 0, W, V(2.55)); g.fillStyle = '#d4b04f'; for (let x = 0; x < W; x += 14) g.fillRect(x, V(2.66), 7, 0.06 * s);
  g.fillStyle = '#2f3a24'; g.fillRect(0, V(2.75) , W, 0.03 * s);
  // archivolts
  for (let k = 0; k < n; k++) archivolt(g, (k + 0.5) * sp * s, Hh, r0 * s, r1 * s);
  // holes
  g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < n; k++) { g.beginPath(); g.arc((k + 0.5) * sp * s, Hh, r0 * s, Math.PI, 2 * Math.PI); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  if (door) {   // the library door's oak fanlight
    const cx = L / 2 * s;
    g.fillStyle = '#6b3f1f'; g.beginPath(); g.arc(cx, Hh, r0 * s, Math.PI, 2 * Math.PI); g.fill();
    const gr = g.createRadialGradient(cx, Hh, 0, cx, Hh, r0 * 0.85 * s); gr.addColorStop(0, '#f1e2b8'); gr.addColorStop(1, '#a99877');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, Hh, r0 * 0.85 * s, Math.PI, 2 * Math.PI); g.fill();
    g.strokeStyle = '#6b3f1f'; g.lineWidth = 5; for (let i = 1; i < 4; i++) { const a = Math.PI + Math.PI * i / 4; g.beginPath(); g.moveTo(cx, Hh); g.lineTo(cx + Math.cos(a) * r0 * 0.87 * s, Hh + Math.sin(a) * r0 * 0.87 * s); g.stroke(); }
  }
  return c;
}

// the upper wall of a rotunda side: the gallery's iron balustrade and triple arcade, stencilled pilasters, a lunette
// mural (kind) with corner figures. 11 m x 7.2 m.
function upperWall(kind, seed, L = 11) {
  const s = 1024 / 11, W = Math.round(L * s), Hh = 670, [c, g] = mk(W, Hh), P = patterns(g), R = rng(seed);
  const V = (v) => Hh - v * s, U = (u) => u * s;
  g.fillStyle = P.ochre; g.fillRect(0, 0, W, Hh);
  // pilaster panels either side of the gallery arcade, blue and red diamonds
  g.fillStyle = P.blue; g.fillRect(0, V(3.4), U(1.6), 3.4 * s); g.fillRect(U(L - 1.6), V(3.4), U(1.6), 3.4 * s);
  g.strokeStyle = '#d4b04f'; g.lineWidth = 4; g.strokeRect(U(0.15), V(3.3), U(1.3), 3.2 * s); g.strokeRect(U(L - 1.45), V(3.3), U(1.3), 3.2 * s);
  // band under the lunette
  g.fillStyle = '#7a2a21'; g.fillRect(0, V(3.62), W, 0.22 * s); g.fillStyle = '#d4b04f'; g.fillRect(0, V(3.64), W, 0.03 * s); g.fillRect(0, V(3.42), W, 0.03 * s);
  // gallery arcade: 3 arches centred 3.0, 5.5, 8.0 m, spring 2.0 m, radius 1.12
  const big = L >= 10, ac = big ? [L / 2 - 2.5, L / 2, L / 2 + 2.5] : [L / 2 - 1.2, L / 2 + 1.2], rs = big ? 1.12 : 1.0, sp = 2.0;
  for (const u of ac) archivolt(g, U(u), V(sp), (rs) * s, (rs + 0.26) * s, ['#3c5677', '#c9a44a', '#a2392b']);
  g.globalCompositeOperation = 'destination-out';
  for (const u of ac) { g.beginPath(); g.moveTo(U(u - rs), V(0)); g.lineTo(U(u - rs), V(sp)); g.arc(U(u), V(sp), rs * s, Math.PI, 2 * Math.PI); g.lineTo(U(u + rs), V(0)); g.closePath(); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  // gallery columns (grey-cream shafts, gilt capitals)
  for (const u of [ac[0] - 1.25, ...ac.map(a => a + 1.25)]) {
    g.fillStyle = '#d8d2bf'; g.fillRect(U(u - 0.11), V(sp - 0.25), 0.22 * s, (sp - 0.25) * s);
    g.fillStyle = '#b08d45'; g.beginPath(); g.moveTo(U(u - 0.12), V(sp - 0.25)); g.lineTo(U(u + 0.12), V(sp - 0.25)); g.lineTo(U(u + 0.24), V(sp)); g.lineTo(U(u - 0.24), V(sp)); g.fill();
    g.fillStyle = '#8f8a78'; g.fillRect(U(u - 0.15), V(0.12), 0.3 * s, 0.12 * s);
  }
  // iron balustrade across the gallery front
  g.strokeStyle = '#2a2522'; g.fillStyle = '#2a2522';
  g.fillRect(0, V(0.98), W, 0.06 * s); g.fillRect(0, V(0.1), W, 0.08 * s);
  g.lineWidth = 2.2;
  for (let u = 1.6; u < L - 1.6; u += 0.32) {
    g.beginPath(); g.moveTo(U(u), V(0.1)); g.lineTo(U(u), V(0.95)); g.stroke();
    g.beginPath(); g.arc(U(u + 0.16), V(0.55), 0.1 * s, 0, 7); g.stroke();
    g.beginPath(); g.arc(U(u + 0.16), V(0.78), 0.05 * s, 0, 7); g.stroke();
  }
  // the lunette: border then the mural inside
  const cx = U(L / 2), cy = V(3.66), r0 = 3.32 * s, r1 = 3.54 * s;
  archivolt(g, cx, cy, r0, r1, ['#55703f', '#c9a44a', '#9c3b2b']);
  g.save(); g.beginPath(); g.arc(cx, cy, r0, Math.PI, 2 * Math.PI); g.closePath(); g.clip();
  mural(g, kind, cx - r0, cy - r0, 2 * r0, r0, R);
  g.restore();
  // corner figures (allegories in white robes) on pale grounds
  if (big) for (const sd of [-1, 1]) {
    const fx = sd < 0 ? U(0.85) : U(L - 0.85), fy = V(5.3);
    g.fillStyle = '#e2d6b4'; g.beginPath(); g.ellipse(fx, fy, 0.75 * s, 1.5 * s, 0, 0, 7); g.fill();
    g.strokeStyle = '#d4b04f'; g.lineWidth = 3; g.stroke();
    figure(g, fx, fy + 1.0 * s, 0.9 * s, '#f3eee2', true, R);
  }
  return c;
}
// a robed figure standing at (x, footY) of height h (px): shaded robe, a mantle over one shoulder, arms, head
function shade(g, x, y0, y1, w, col) {
  const c = new THREE.Color(col), lo = '#' + c.clone().multiplyScalar(0.72).getHexString(), hi = '#' + c.clone().lerp(new THREE.Color('#ffffff'), 0.25).getHexString();
  const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, lo); gr.addColorStop(0.45, hi); gr.addColorStop(1, lo); void y0; void y1; return gr;
}
function figure(g, x, footY, h, robe, armUp, R) {
  const mant = ['#7a3a2a', '#3f5a7a', '#a88a3a', '#6a7a4a', '#8a5a7a'][Math.floor(R() * 5)];
  g.fillStyle = shade(g, x, footY - h, footY, h * 0.16, robe); g.beginPath();
  g.moveTo(x - h * 0.17, footY); g.quadraticCurveTo(x - h * 0.15, footY - h * 0.55, x - h * 0.08, footY - h * 0.78);
  g.lineTo(x + h * 0.08, footY - h * 0.78); g.quadraticCurveTo(x + h * 0.14, footY - h * 0.55, x + h * 0.18, footY); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,40,25,0.28)'; g.lineWidth = Math.max(1, h * 0.012);
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * h * 0.03, footY - h * 0.62); g.quadraticCurveTo(x + i * h * 0.05, footY - h * 0.3, x + i * h * 0.07, footY - 2); g.stroke(); }
  // mantle: a diagonal drape from the shoulder to the hip
  g.fillStyle = shade(g, x, 0, 0, h * 0.14, mant); g.beginPath();
  g.moveTo(x - h * 0.09, footY - h * 0.78); g.quadraticCurveTo(x + h * 0.02, footY - h * 0.55, x + h * 0.17, footY - h * 0.32);
  g.lineTo(x + h * 0.15, footY - h * 0.2); g.quadraticCurveTo(x - h * 0.05, footY - h * 0.4, x - h * 0.13, footY - h * 0.6); g.closePath(); g.fill();
  // arms
  g.strokeStyle = shade(g, x, 0, 0, h * 0.1, robe); g.lineWidth = h * 0.055; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - h * 0.08, footY - h * 0.74); g.quadraticCurveTo(x - h * 0.15, footY - h * 0.6, x - h * 0.1, footY - h * 0.5); g.stroke();
  g.beginPath(); g.moveTo(x + h * 0.08, footY - h * 0.74);
  if (armUp) g.quadraticCurveTo(x + h * 0.18, footY - h * 0.85, x + h * 0.2, footY - h * 1.0); else g.quadraticCurveTo(x + h * 0.16, footY - h * 0.62, x + h * 0.06, footY - h * 0.55);
  g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#e0b48c'; g.beginPath(); g.arc(armUp ? x + h * 0.2 : x + h * 0.06, footY - h * (armUp ? 1.02 : 0.55), h * 0.03, 0, 7); g.fill();
  // head, neck, hair
  g.fillStyle = '#e3b98f'; g.fillRect(x - h * 0.025, footY - h * 0.83, h * 0.05, h * 0.06);
  g.beginPath(); g.ellipse(x, footY - h * 0.875, h * 0.065, h * 0.078, 0, 0, 7); g.fill();
  g.fillStyle = R() < 0.5 ? '#5b3b22' : '#9a6a3a'; g.beginPath(); g.ellipse(x, footY - h * 0.9, h * 0.07, h * 0.06, 0, Math.PI, 2 * Math.PI); g.fill();
  g.beginPath(); g.arc(x - h * 0.03, footY - h * 0.94, h * 0.035, 0, 7); g.fill();
}
function seated(g, x, seatY, h, robe, R) {
  const mant = ['#7a3a2a', '#3f5a7a', '#a88a3a', '#6a7a4a'][Math.floor(R() * 4)];
  g.fillStyle = shade(g, x, 0, 0, h * 0.22, robe); g.beginPath();
  g.moveTo(x - h * 0.2, seatY + h * 0.28); g.lineTo(x + h * 0.27, seatY + h * 0.28); g.quadraticCurveTo(x + h * 0.3, seatY + h * 0.05, x + h * 0.14, seatY);
  g.quadraticCurveTo(x + h * 0.1, seatY - h * 0.42, x + h * 0.03, seatY - h * 0.52); g.lineTo(x - h * 0.1, seatY - h * 0.5);
  g.quadraticCurveTo(x - h * 0.17, seatY - h * 0.2, x - h * 0.2, seatY + h * 0.28); g.fill();
  g.fillStyle = shade(g, x, 0, 0, h * 0.2, mant); g.beginPath(); g.moveTo(x - h * 0.16, seatY + h * 0.28); g.quadraticCurveTo(x, seatY - h * 0.05, x + h * 0.26, seatY + h * 0.1); g.lineTo(x + h * 0.27, seatY + h * 0.28); g.closePath(); g.fill();
  g.strokeStyle = shade(g, x, 0, 0, h * 0.1, robe); g.lineWidth = h * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + h * 0.02, seatY - h * 0.42); g.quadraticCurveTo(x + h * 0.16, seatY - h * 0.25, x + h * 0.08, seatY - h * 0.12); g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#e3b98f'; g.beginPath(); g.ellipse(x - h * 0.03, seatY - h * 0.6, h * 0.07, h * 0.085, 0, 0, 7); g.fill();
  g.fillStyle = R() < 0.5 ? '#5b3b22' : '#3a2a1c'; g.beginPath(); g.ellipse(x - h * 0.03, seatY - h * 0.63, h * 0.075, h * 0.065, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.beginPath(); g.arc(x - h * 0.07, seatY - h * 0.66, h * 0.035, 0, 7); g.fill();
}
// Wells's lunettes, painted loosely after the photos: a pale sky, a grove, robed figures on a marble terrace
function mural(g, kind, x, y, w, h, R) {
  const forge = kind === 'vulcan';
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, forge ? '#8d7a63' : '#c9d6d3'); sky.addColorStop(0.7, forge ? '#c08a5a' : '#ebe2c4'); sky.addColorStop(1, forge ? '#6a4a33' : '#d8caa0');
  g.fillStyle = sky; g.fillRect(x, y, w, h);
  const base = y + h, cx = x + w / 2;
  // distant hills
  g.fillStyle = forge ? '#6d5a48' : '#9aa784'; g.beginPath(); g.moveTo(x, base - h * 0.32);
  for (let i = 0; i <= 12; i++) g.lineTo(x + w * i / 12, base - h * (0.3 + 0.08 * Math.sin(i * 1.7 + R() * 2)));
  g.lineTo(x + w, base); g.lineTo(x, base); g.fill();
  // trees: umbrella pines and cypresses
  for (let i = 0; i < 9; i++) {
    const tx = x + w * (0.06 + 0.88 * R()), th = h * (0.35 + R() * 0.35);
    if (R() < 0.5) { g.fillStyle = forge ? '#3c3326' : '#3f5a36'; g.beginPath(); g.ellipse(tx, base - h * 0.2 - th * 0.5, w * 0.012, th * 0.5, 0, 0, 7); g.fill(); }
    else { g.fillStyle = '#5a4630'; g.fillRect(tx - 2, base - h * 0.2 - th * 0.75, 4, th * 0.75); g.fillStyle = forge ? '#4a3f2e' : '#4d6a3d'; g.beginPath(); g.ellipse(tx, base - h * 0.2 - th * 0.8, w * 0.06, h * 0.06, 0, 0, 7); g.fill(); }
  }
  // terrace and bench
  g.fillStyle = forge ? '#5e4a3a' : '#d6cdb6'; g.fillRect(x, base - h * 0.2, w, h * 0.2);
  g.fillStyle = forge ? '#4a3b2e' : '#c2b89e'; g.fillRect(x + w * 0.12, base - h * 0.3, w * 0.76, h * 0.06);
  const robes = forge ? ['#7a4a2a', '#8a6a4a', '#5a3a2a', '#9a7a5a'] : ['#c9a25a', '#b77a7a', '#7c6a9a', '#e2d8c0', '#a8a46a', '#c98a6a'];
  const fh = h * 0.42;
  if (kind === 'vulcan') {
    // the forge's glow, an anvil, smiths with hammers
    const gl = g.createRadialGradient(cx, base - h * 0.25, 2, cx, base - h * 0.25, w * 0.25); gl.addColorStop(0, 'rgba(255,190,90,0.95)'); gl.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.fillStyle = '#2a2420'; g.fillRect(cx - w * 0.05, base - h * 0.27, w * 0.1, h * 0.05); g.fillRect(cx - w * 0.02, base - h * 0.22, w * 0.04, h * 0.05);
    for (const f of [-0.28, -0.16, 0.16, 0.3]) figure(g, cx + w * f, base - h * 0.04, fh, robes[Math.floor(R() * robes.length)], true, R);
    figure(g, cx - w * 0.06, base - h * 0.04, fh * 1.05, '#b0503a', true, R);
  } else if (kind === 'minerva') {
    // Minerva helmeted with her spear in the middle, students with a globe and instruments
    figure(g, cx, base - h * 0.04, fh * 1.1, '#e7dfcc', false, R);
    g.fillStyle = '#8a7a5a'; g.beginPath(); g.arc(cx, base - h * 0.04 - fh * 1.1 * 0.9, fh * 0.1, Math.PI, 2 * Math.PI); g.fill();
    g.strokeStyle = '#5a4a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + fh * 0.22, base - h * 0.02); g.lineTo(cx + fh * 0.22, base - h * 0.04 - fh * 1.25); g.stroke();
    g.fillStyle = '#6f8fa8'; g.beginPath(); g.arc(cx - w * 0.2, base - h * 0.36, h * 0.07, 0, 7); g.fill();
    g.strokeStyle = '#c9a44a'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx - w * 0.2, base - h * 0.36, h * 0.075, h * 0.025, 0.3, 0, 7); g.stroke();
    for (const f of [-0.32, -0.12, 0.13, 0.3]) seated(g, cx + w * f, base - h * 0.27, fh * 0.9, robes[Math.floor(R() * robes.length)], R);
  } else if (kind === 'arcadia') {
    // shepherds, sheep and sheaves
    for (let i = 0; i < 7; i++) { const sx = x + w * (0.15 + R() * 0.7), sy = base - h * (0.05 + R() * 0.1); g.fillStyle = '#efe9dc'; g.beginPath(); g.ellipse(sx, sy, w * 0.022, h * 0.03, 0, 0, 7); g.fill(); g.fillStyle = '#3a3028'; g.beginPath(); g.arc(sx + w * 0.02, sy - h * 0.01, h * 0.012, 0, 7); g.fill(); }
    g.fillStyle = '#d8b44a'; for (const f of [-0.36, 0.36]) { g.beginPath(); g.moveTo(cx + w * f, base - h * 0.04); g.lineTo(cx + w * f - w * 0.02, base - h * 0.3); g.lineTo(cx + w * f + w * 0.02, base - h * 0.3); g.fill(); }
    for (const f of [-0.22, -0.08, 0.1, 0.24]) figure(g, cx + w * f, base - h * 0.06, fh, robes[Math.floor(R() * robes.length)], R() < 0.4, R);
  } else {
    // the Muses in their grove: seated on the bench, one standing with a book, a lyre
    for (const f of [-0.3, -0.18, 0.12, 0.24, 0.34]) seated(g, cx + w * f, base - h * 0.27, fh * 0.9, robes[Math.floor(R() * robes.length)], R);
    figure(g, cx - w * 0.02, base - h * 0.06, fh * 1.08, '#ece4d0', false, R);
    g.fillStyle = '#f6f1e4'; g.fillRect(cx - w * 0.05, base - h * 0.06 - fh * 0.8, w * 0.06, h * 0.05);
    g.strokeStyle = '#a88a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + w * 0.2, base - h * 0.28); g.quadraticCurveTo(cx + w * 0.22, base - h * 0.45, cx + w * 0.26, base - h * 0.3); g.stroke();
  }
  // a little softening haze
  g.fillStyle = 'rgba(240,230,205,0.08)'; g.fillRect(x, y, w, h);
}
// the painted ceiling: corners with figures, the ring of chief justices, the plastered oculus
function domeCeiling(CW = 1024, CH = 1024) {
  const N = Math.min(CW, CH), [c, g] = mk(CW, CH), P = patterns(g), R = rng(7);
  g.fillStyle = P.olive; g.fillRect(0, 0, CW, CH);
  const cx = CW / 2, cy = CH / 2;
  for (const [x, y] of [[0, 0], [CW, 0], [0, CH], [CW, CH]]) {
    g.fillStyle = '#ddcfa8'; g.beginPath(); g.arc(x, y, N * 0.36, 0, 7); g.fill();
    g.save(); g.translate(x + (x ? -1 : 1) * N * 0.13, y + (y ? -1 : 1) * N * 0.13); g.rotate(Math.atan2(cy - y, cx - x) - Math.PI / 2 + Math.PI);
    figure(g, 0, N * 0.08, N * 0.18, '#f3eee2', true, R); g.restore();
  }
  // leaf band
  g.fillStyle = '#c9a44a'; g.beginPath(); g.arc(cx, cy, N * 0.45, 0, 7); g.fill();
  g.fillStyle = '#55703f'; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * N * 0.43, cy + Math.sin(a) * N * 0.43, N * 0.016, N * 0.007, a + 0.6, 0, 7); g.fill(); }
  g.fillStyle = '#9c3b2b'; g.beginPath(); g.arc(cx, cy, N * 0.41, 0, 7); g.fill();
  g.fillStyle = '#efe3c4'; g.beginPath(); g.arc(cx, cy, N * 0.40, 0, 7); g.fill();
  // the names, tops toward the centre
  const names = ['1789', 'JAY', '1795', 'RUTLEDGE', '1796', 'ELLSWORTH', '1801', 'MARSHALL', '1836', 'TANEY', '1864', 'CHASE', '1874', 'WAITE', '1888', 'FULLER'];
  const text = names.join('  •  ') + '  •  ';
  g.font = `700 ${N * 0.032}px Georgia, "Times New Roman", serif`; g.fillStyle = '#a3301f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rr = N * 0.365, tw = g.measureText(text).width, k = (Math.PI * 2 * rr) / tw;
  let a = -Math.PI / 2;
  for (const ch of text) {
    const cw = g.measureText(ch).width * k; a += cw / rr / 2;
    g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a + Math.PI / 2); g.scale(k, 1); g.fillText(ch, 0, 0); g.restore();
    a += cw / rr / 2;
  }
  g.strokeStyle = '#c9a44a'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, N * 0.33, 0, 7); g.stroke();
  g.fillStyle = '#5d6a3e'; g.beginPath(); g.arc(cx, cy, N * 0.325, 0, 7); g.fill();
  for (let i = 0; i < 48; i++) { const a2 = i / 48 * Math.PI * 2; g.fillStyle = i % 2 ? '#d4b04f' : '#9c3b2b'; g.beginPath(); g.arc(cx + Math.cos(a2) * N * 0.31, cy + Math.sin(a2) * N * 0.31, N * 0.008, 0, 7); g.fill(); }
  const og = g.createRadialGradient(cx, cy, 0, cx, cy, N * 0.3); og.addColorStop(0, '#f4ead2'); og.addColorStop(1, '#dccbaa');
  g.fillStyle = og; g.beginPath(); g.arc(cx, cy, N * 0.295, 0, 7); g.fill();
  g.strokeStyle = 'rgba(120,100,70,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - N * 0.2, cy - N * 0.1); g.lineTo(cx - N * 0.08, cy - N * 0.02); g.lineTo(cx + N * 0.05, cy - N * 0.06); g.stroke();
  return c;
}

// ------------------------------------------------------------------------------------------- the Roman mosaic floor
// w x h metres; roundels: [[x, y, r]] in metres from the canvas top-left; px per metre
function mosaic(w, h, roundels, ppm = 116) {
  const W = Math.min(2048, Math.round(w * ppm)), Hh = Math.round(h * W / w), s = W / w, [c, g] = mk(W, Hh), R = rng(11);
  const lat = tile(Math.round(0.32 * s), (t, n) => {
    t.fillStyle = '#e7ddc6'; t.fillRect(0, 0, n, n);
    t.fillStyle = '#7f9a6a'; t.fillRect(0, 0, n, Math.max(2, n * 0.08)); t.fillRect(0, 0, Math.max(2, n * 0.08), n);
    t.fillStyle = '#b9ad92'; t.fillRect(n * 0.42, n * 0.42, n * 0.16, n * 0.16);
  });
  g.fillStyle = g.createPattern(lat, 'repeat'); g.fillRect(0, 0, W, Hh);
  const band = (x0, y0, x1, y1, wd, col) => { g.strokeStyle = col; g.lineWidth = wd * s; g.strokeRect(x0 * s, y0 * s, (x1 - x0) * s, (y1 - y0) * s); };
  const bd = 0.22;
  band(bd, bd, w - bd, h - bd, 0.035, '#262321'); band(bd + 0.1, bd + 0.1, w - bd - 0.1, h - bd - 0.1, 0.15, '#c4674a'); band(bd + 0.2, bd + 0.2, w - bd - 0.2, h - bd - 0.2, 0.03, '#262321');
  // zigzag guilloche band inside the border
  g.strokeStyle = '#a7a7a0'; g.lineWidth = 0.035 * s; const zz = bd + 0.36;
  for (const [ax, ay, bx, by] of [[zz, zz, w - zz, zz], [zz, h - zz, w - zz, h - zz]]) { g.beginPath(); for (let x = ax, i = 0; x <= bx; x += 0.14, i++) g.lineTo(x * s, (ay + (i % 2 ? 0.07 : -0.07)) * s); g.stroke(); void by; }
  g.strokeStyle = '#d4b04f'; g.lineWidth = 0.02 * s; band(zz + 0.12, zz + 0.12, w - zz - 0.12, h - zz - 0.12, 0.02, '#d4b04f');
  for (const [x, y, r] of roundels) {
    const X = x * s, Y = y * s, S = r * s;
    g.fillStyle = '#e7ddc6'; g.beginPath(); g.arc(X, Y, S, 0, 7); g.fill();
    g.lineWidth = 0.14 * s; g.strokeStyle = '#c4674a'; g.beginPath(); g.arc(X, Y, S - 0.08 * s, 0, 7); g.stroke();
    g.lineWidth = 0.03 * s; g.strokeStyle = '#262321'; for (const rr of [S, S - 0.17 * s, S * 0.66]) { g.beginPath(); g.arc(X, Y, rr, 0, 7); g.stroke(); }
    g.strokeStyle = '#9fa39a'; g.lineWidth = 0.025 * s; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = S * (0.74 + (i % 2 ? 0.05 : -0.05)); g.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } g.stroke();
    g.fillStyle = '#d8b04c'; g.beginPath(); g.arc(X, Y, S * 0.62, 0, 7); g.fill();
    // the concave four-point star
    const q = S * 0.62; g.fillStyle = '#c4674a'; g.beginPath(); g.moveTo(X, Y - q);
    g.quadraticCurveTo(X, Y, X + q, Y); g.quadraticCurveTo(X, Y, X, Y + q); g.quadraticCurveTo(X, Y, X - q, Y); g.quadraticCurveTo(X, Y, X, Y - q); g.fill();
    g.strokeStyle = '#262321'; g.lineWidth = 0.025 * s; g.stroke();
    // the trident
    g.save(); g.translate(X, Y); g.rotate(-0.6); g.strokeStyle = '#211d1b'; g.lineWidth = 0.05 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-S * 0.3, 0); g.lineTo(S * 0.18, 0); g.stroke();
    g.beginPath(); g.moveTo(S * 0.3, -S * 0.16); g.quadraticCurveTo(S * 0.08, -S * 0.16, S * 0.08, 0); g.quadraticCurveTo(S * 0.08, S * 0.16, S * 0.3, S * 0.16); g.stroke();
    g.beginPath(); g.moveTo(S * 0.08, 0); g.lineTo(S * 0.33, 0); g.stroke(); g.restore();
  }
  // tesserae: speckle and a faint grid
  for (let i = 0; i < W * Hh / 260; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.08)'; const z = 0.022 * s; g.fillRect(Math.floor(R() * W / z) * z, Math.floor(R() * Hh / z) * z, z - 1, z - 1); }
  return c;
}

// ------------------------------------------------------------------------------------------- chalk
function chalkboard(w, h, draw) {
  const W = Math.min(2048, Math.round(w * 220)), Hh = Math.round(W * h / w), [c, g] = mk(W, Hh), R = rng(W + Hh);
  g.fillStyle = '#26332c'; g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(230,235,225,${0.025 + R() * 0.04})`; g.beginPath(); g.ellipse(R() * W, R() * Hh, W * (0.05 + R() * 0.15), Hh * (0.05 + R() * 0.12), R() * 3, 0, 7); g.fill(); }
  const font = (px, w8 = 500) => `${w8} ${px}px "Chalkboard SE", "Chalkboard", "Comic Sans MS", "Marker Felt", cursive`;
  draw(g, W, Hh, font);
  return c;
}

// ======================================================================================================== build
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
  shareMaterials(ik, { leather: 'fabric' });
  const flags = (ctx && ctx.flags) || {};
  const dq = !!flags['altgeld-dq'];
  const toast = (g, t, s, ms = 4600) => { if (g && g.hud) g.hud.toast(t, s, ms); };
  ik.ambient = { sky: '#fff2de', ground: '#5d5242', k: 0.5, env: 0.45 };
  ik.keyK = 0.55;
  const PI = Math.PI;
  const IRON = { preset: 'metal', color: '#2c2a27' };
  const MINT = '#a9cdb5', CREAM = '#e7ddbd', MARB = '#cfc3b2', OAK = '#8a5a32', DOAK = '#5e3a1e', OLIVE = '#7b8b58', GILT = '#b08a3e';
  const CORR = '#d6dccb', TERR = '#bfb7a4';
  const W = (m, x0, z0, x1, z1, y0, y1, color, openings, o = {}) => ik.wall(m, x0, z0, x1, z1, y0, y1, { color, openings, ...o });
  const F = (m, x0, z0, x1, z1, y, color, o = {}) => ik.floor(m, x0, z0, x1, z1, y, { color, ...o });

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
  const TX = (g, s, x, y, px, color, weight = 700, align = 'center', font = SANS, maxW = 0) => {
    g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${font}`; } }
    g.fillText(s, x, y);
  };
  // a textured quad facing ry (0: faces +z, PI/2: +x), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    ik.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), undefined, () => U[k++]);
  }
  const PLQ = new Map();
  const plaque = (num) => {
    if (PLQ.has(num)) return PLQ.get(num);
    const c = cell(120, 40, (g, w, h) => {
      g.fillStyle = '#6a4a26'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a85a'; g.fillRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#2a2016'; g.fillRect(6, 6, w - 12, h - 12);
      TX(g, num, w / 2, h / 2 + 1, /^[A-Z]/.test(num) ? 17 : 22, '#efe2bd', 700, 'center', SANS, w - 16);
    });
    PLQ.set(num, c); return c;
  };
  const C_EXIT = cell(100, 36, (g, w, h) => { g.fillStyle = '#1a0503'; g.fillRect(0, 0, w, h); TX(g, 'EXIT', w / 2, h / 2 + 1, 26, '#ff3a26', 900); });
  const C_STAIR = (n) => cell(110, 40, (g, w, h) => { g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h); TX(g, 'STAIR ' + n, w / 2, h / 2 + 1, 19, '#ffffff', 700); });
  const C_ACC = cell(150, 60, (g, w, h) => {
    g.fillStyle = '#1d4f91'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    g.beginPath(); g.arc(24, 14, 5, 0, 7); g.fill(); g.fillRect(21, 20, 6, 16); g.fillRect(21, 32, 16, 5);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(25, 40, 12, 0.3, 3.6); g.stroke();
    TX(g, 'AUTOMATIC', 96, 22, 15, '#fff', 800); TX(g, 'DOOR', 96, 40, 15, '#fff', 800);
  });

  // a closed door on a wall face. (x, z) on the face; ax: the wall runs along 'x' or 'z'; face: +1/-1 the side it is
  // seen from (the normal, along z for ax 'x', along x for ax 'z'); y floor; num: the plate beside it
  const onWall = (x, z, ax, face) => (u, n) => ax === 'x' ? [x + u, z + n * face] : [x + n * face, z + u];
  const wbox = (m, M, u0, y0, n0, u1, y1, n1, o) => { const [a, b] = M(u0, n0), [c, d] = M(u1, n1); ik.box(m, a, y0, b, c, y1, d, o); };
  const faceRy = (ax, face) => ax === 'x' ? (face > 0 ? 0 : PI) : (face > 0 ? PI / 2 : -PI / 2);
  const door = (x, z, ax, face, y, num, o = {}) => {
    const M = onWall(x, z, ax, face), w = o.w || 1.0, h = o.h || 2.2;
    wbox('wood', M, -w / 2 - 0.1, y, 0, w / 2 + 0.1, y + h + 0.1, 0.04, { color: '#4e3019' });
    wbox('wood', M, -w / 2, y + 0.01, 0.04, w / 2, y + h, 0.075, { color: o.color || OAK });
    if (o.glass !== false) wbox('glass', M, -w * 0.28, y + 1.25, 0.075, w * 0.28, y + 1.95, 0.085, {});
    wbox('metal', M, w / 2 - 0.17, y + 0.98, 0.075, w / 2 - 0.09, y + 1.04, 0.13, { color: '#c8a060' });
    if (o.transom) wbox('glow', M, -w / 2, y + h + 0.14, 0.02, w / 2, y + h + 0.5, 0.03, { color: glowC('#efe8d2', 0.8) });
    if (num) { const [px, pz] = M(w / 2 + 0.3, 0.05); const c = plaque(num); later.push(() => panel(SIGN, c, px, y + 1.6, pz, 0.36, 0.12, faceRy(ax, face))); }
  };
  const sign = (c, x, y, z, w, h, ry, glow) => later.push(() => panel(glow ? GLOW : SIGN, c, x, y, z, w, h, ry));

  // run fn, then move everything it built by (dx, dy)
  function shifted(dx, dy, fn) {
    const nb = new Map([...ik.buckets].map(([k, b]) => [k, b.p.length]));
    const c0 = { s: ik.solids.length, f: ik.floors.length, c: ik.ceilings.length, r: ik.ramps.length, l: ik.lights.length, sp: ik.spots.length, n: ik.npcs.length, t: ik.textMeshes.length, e: ik.exits.length };
    fn();
    for (const [k, b] of ik.buckets) for (let i = nb.get(k) || 0; i < b.p.length; i += 3) { b.p[i] += dx; b.p[i + 1] += dy; }
    const R = (r) => r.map(([x, z]) => [x + dx, z]);
    for (const s of ik.solids.slice(c0.s)) { s.ring = R(s.ring); s.y0 += dy; s.y1 += dy; }
    for (const f of ik.floors.slice(c0.f)) { f.ring = R(f.ring); f.y += dy; }
    for (const c of ik.ceilings.slice(c0.c)) { c.ring = R(c.ring); c.y += dy; }
    for (const r of ik.ramps.slice(c0.r)) { r.x0 += dx; r.x1 += dx; r.y0 += dy; r.y1 += dy; }
    for (const L of ik.lights.slice(c0.l)) { L.x += dx; L.y += dy; }
    for (const s of ik.spots.slice(c0.sp)) { s.x += dx; s.y += dy; }
    for (const e of ik.exits.slice(c0.e)) { e.x += dx; e.y += dy; }
    for (const n of ik.npcs.slice(c0.n)) { n.x += dx; n.y += dy; if (n.path) n.path = n.path.map(([x, z]) => [x + dx, z]); }
    for (const m of ik.textMeshes.slice(c0.t)) { m.position.x += dx; m.position.y += dy; }
  }

  // ============================================================== north entrance, vestibule, STAIR1 (the grand stair)
  const HALL = 10.6;   // the stair hall and C0210 rise to the gallery's ceiling
  ik.entrance({ w: 2.4, h: 3.3, frame: 'wood', frameColor: DOAK, door: 'wood', mat: '#3a2f28' });
  W('plaster', 3.4, -0.125, -3.4, -0.125, 0, HALL, MINT, [{ at: 2.2, w: 2.4, y0: 0, y1: 3.3 }, { at: 2.6, w: 1.6, y0: 6.2, y1: 9.2 }], { thick: 0.25, window: 'window' });
  // the fanlight over the doors (the outside carries the gilt MATHEMATICS)
  ik.geo('wood', new THREE.RingGeometry(1.02, 1.22, 24, 1, 0, PI), 0, 3.3, 0.01, { color: DOAK });
  ik.geo('glow', new THREE.CircleGeometry(1.02, 24, 0, PI), 0, 3.3, 0.0, { color: glowC('#f2e2b8', 1.3) });
  ik.box('plaster', -1.25, 3.3, -0.05, 1.25, 4.6, -0.02, { color: MINT, skip: 'n' });
  for (const sx of [-1, 1]) W('plaster', sx * 3.3, 0, sx * 3.3, 8.0, L1, HALL, MINT);
  // floors: the vestibule, the side landings
  F('marble', -3.2, 0, 3.2, 3.0, 0, MARB);
  cplane(ik, mosaic(6.4, 3.0, [[3.2, 1.5, 0.95], [1.0, 1.5, 0.45], [5.4, 1.5, 0.45]]), 0, 0.006, 1.5, 6.4, 3.0, { rx: -PI / 2, name: 'mosaic vestibule', rough: 0.45 });
  for (const sx of [-1, 1]) {
    const a = sx * 1.45, b = sx * 3.2;
    F('marble', Math.min(a, b), 3.0, Math.max(a, b), 4.9, 0, '#d9d1c4');
    ik.stairs(Math.min(a, b), 4.9, Math.max(a, b), 8.0, L1, 0, '-z', { mat: 'marble', color: '#ddd6ca', rail: false });
    // marble parapets between the flights, stepped with the centre flight
    const p0 = sx * 1.25, p1 = sx * 1.45, X0 = Math.min(p0, p1), X1 = Math.max(p0, p1);
    ik.box('marble', X0, L1, 3.0, X1, 1.0, 4.9, { color: '#d3c8b7' });
    ik.box('marble', X0, L1, 4.9, X1, 2.0, 6.45, { color: '#d3c8b7' });
    ik.box('marble', X0, L1, 6.45, X1, 3.85, 8.0, { color: '#d3c8b7' });
    ik.solidBox(X0 - 0.05, 3.0, X1 + 0.05, 8.0, L1, 3.9);
    ik.box('marble', sx * 1.35 - 0.17, 0, 2.85, sx * 1.35 + 0.17, 1.25, 3.2, { color: '#cbbfae', collide: true });
    ik.geo('marble', new THREE.SphereGeometry(0.16, 12, 8), sx * 1.35, 1.37, 3.02, { color: '#cbbfae' });
    ik.railing(Math.min(sx * 1.45, sx * 3.25), 8.0, Math.max(sx * 1.45, sx * 3.25), 8.0, L2, { glass: false, mat: IRON, h: 0.95 });
  }
  ik.stairs(-1.25, 3.0, 1.25, 8.0, 0, L2, '+z', { mat: 'marble', color: '#ddd6ca', rail: false });
  for (let i = 0; i < 17; i++) ik.box('metal', -1.25, (i + 1) * L2 / 17 - 0.03, 3.0 + 5.0 * i / 17 - 0.01, 1.25, (i + 1) * L2 / 17 - 0.005, 3.0 + 5.0 * i / 17 + 0.03, { color: '#2c2a27' });
  // marble wainscot
  for (const sx of [-1, 1]) { ik.box('marble', sx * 3.2 - 0.02, 0, 0.1, sx * 3.2 + 0.02, 1.15, 4.9, { color: '#cdbfab' }); ik.box('marble', sx * 3.2 - 0.02, L1, 4.9, sx * 3.2 + 0.02, -0.35, 8.0, { color: '#cdbfab' }); }
  // the room under the centre flight closes the view from the ground floor
  W('plaster', -1.25, 7.95, 1.25, 7.95, L1, 2.6, CORR);
  // coffered dark green ceiling with brown beams, over the stair hall and C0210
  ik.ceiling('paint', -3.3, 0, 3.3, 8.0, HALL, { color: '#3d5a49' });
  ik.ceiling('paint', -8.9, 8.0, 8.0, 9.85, HALL, { color: '#3d5a49' });
  for (let x = -3.3; x <= 3.31; x += 1.65) ik.box('wood', x - 0.12, HALL - 0.32, 0, x + 0.12, HALL, 8.0, { color: '#5a3b22' });
  for (let z = 0; z <= 8.01; z += 1.6) ik.box('wood', -3.3, HALL - 0.32, z - 0.12, 3.3, HALL, z + 0.12, { color: '#5a3b22' });
  const chandelier = (x, y, z, top) => {
    ik.tube('metal', [x, top - 0.3, z], [x, y + 0.15, z], 0.012, 6);
    ik.geo('metal', new THREE.SphereGeometry(0.09, 10, 8), x, y + 0.1, z, { color: GILT });
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + 0.4, ax = x + Math.cos(a) * 0.42, az = z + Math.sin(a) * 0.42;
      ik.tube('metal', [x, y + 0.1, z], [ax, y + 0.05, az], 0.012, 5);
      ik.geo('glow', new THREE.CylinderGeometry(0.075, 0.035, 0.13, 10, 1), ax, y - 0.02, az, { color: glowC('#ffe0a8', 3.2) });
    }
  };
  chandelier(0, 4.4, 1.6, HALL); chandelier(0, 7.6, 5.4, HALL);
  ik.light(0, 6.2, 4.2, { color: '#ffe4bd', k: 8, dist: 16 });
  ik.npc(-2.4, 2.2, { y: 0, ry: PI * 0.75, pose: 'stand', seed: 901, name: 'Student', say: ['Up the stairs for the Math Library, down for the classrooms. Everybody gets lost once.', 'The chime tower is off the hall upstairs: climb the timber stair and you can ring the bells yourself.', 'Heard there’s a Dairy Queen in the basement. Nobody I know has found it.', 'They play the chimes most days. You can hear them all over the Quad.'] });

  // ============================================================== 01: the ground floor (-1.5)
  const C1 = 2.6;                              // its ceiling (under the library floor's slab)
  F('terrazzo', -8.0, 8.0, 8.0, 11.7, L1, TERR);
  F('terrazzo', -8.0, 11.7, -6.1, 18.6, L1, TERR);
  F('terrazzo', 6.3, 11.7, 8.0, 19.6, L1, TERR);
  ik.stairs(-8.0, 18.6, -6.1, 19.6, L1, GR, '+z', { mat: 'terrazzo', color: '#c4bca8', rail: false });
  F('terrazzo', -9.4, 19.6, -6.0, 22.4, GR, TERR);                     // the northwest entrance lobby, at grade
  // the ramp east (18 ft, as the plan notes)
  ik.ramps.push({ x0: -6.0, z0: 19.6, x1: -0.5, z1: 22.4, axis: 'x', neg: true, y0: L1, y1: GR });
  ik.quad('terrazzo', [-6.0, GR, 19.6], [-6.0, GR, 22.4], [-0.5, L1, 22.4], [-0.5, L1, 19.6], '#b9b29f');
  ik.box('metal', -6.0, GR + 0.85, 19.66, -0.5, GR + 0.89, 19.7, { color: '#8a8a86' });
  F('terrazzo', -0.5, 19.6, 10.2, 22.4, L1, TERR);
  F('terrazzo', 8.0, 22.4, 10.2, 46.3, L1, TERR);
  F('terrazzo', -13.5, 46.3, 14.6, 49.0, L1, TERR);
  for (const [a, b, c, d] of [[-8.0, 8.0, 8.0, 11.7], [-8.0, 11.7, -6.1, 19.6], [6.3, 11.7, 8.0, 19.6], [-9.4, 19.6, 10.2, 22.4], [8.0, 22.4, 10.2, 46.3], [-13.5, 46.3, 14.6, 49.0]]) ik.ceiling('ceiling', a, b, c, d, C1, {});
  // walls
  W('plaster', -8.1, 7.9, -3.3, 7.9, L1, C1, CORR); W('plaster', 3.3, 7.9, 8.1, 7.9, L1, C1, CORR);
  W('plaster', -8.1, 7.9, -8.1, 19.6, L1, C1, CORR);
  W('plaster', 8.1, 7.9, 8.1, 19.5, L1, C1, CORR);
  W('plaster', -6.0, 11.7, -6.0, 19.6, L1, C1, CORR); W('plaster', -6.0, 11.8, 6.2, 11.8, L1, C1, CORR);
  W('plaster', 6.2, 11.7, 6.2, 19.6, L1, C1, CORR); W('plaster', -6.0, 19.6, 6.2, 19.6, L1, C1, CORR);
  W('plaster', -9.5, 19.5, -8.0, 19.5, L1, C1, CORR); W('plaster', 8.0, 19.5, 10.3, 19.5, L1, C1, CORR);
  W('plaster', -9.5, 19.5, -9.5, 22.5, L1, C1, '#cfd6c4', [{ at: 1.3, w: 1.6, y0: L1, y1: GR + 2.4 }]);   // the northwest doors
  W('plaster', -9.5, 22.5, 8.0, 22.5, L1, C1, CORR, [{ at: 9.7, w: 2.0, y0: L1, y1: L1 + 2.4 }]);       // stacks; the basement stair
  W('plaster', 7.9, 22.4, 7.9, 46.3, L1, C1, CORR);
  W('plaster', 10.3, 19.5, 10.3, 46.3, L1, C1, CORR, [{ at: 23.1, w: 1.1, y0: L1, y1: L1 + 2.4 }]);    // STAIR3's lower flight
  W('plaster', -13.5, 46.2, 7.9, 46.2, L1, C1, CORR); W('plaster', 10.3, 46.2, 14.7, 46.2, L1, C1, CORR);
  W('plaster', -13.6, 46.2, -13.6, 49.1, L1, C1, CORR); W('plaster', 14.7, 46.2, 14.7, 49.1, L1, C1, CORR);
  W('plaster', -13.6, 49.1, 14.7, 49.1, L1, C1, CORR);
  // dado and skirting along the long corridors
  for (const x of [8.04, 10.16]) ik.box('wood', x - 0.03, L1 + 1.0, 22.4, x + 0.03, L1 + 1.06, 46.3, { color: '#7a5a3a' });
  ik.box('wood', -13.5, L1 + 1.0, 48.94, 14.6, L1 + 1.06, 49.0, { color: '#7a5a3a' });
  // doors: restrooms off C0111, the rooms under the library, the classrooms, the south rooms
  door(-4.6, 8.0, 'x', 1, L1, 'WOMEN'); door(5.2, 8.0, 'x', 1, L1, 'MEN');
  door(-6.1, 15.4, 'z', -1, L1, '0112'); door(6.3, 15.4, 'z', 1, L1, '0118'); door(0.2, 19.7, 'x', 1, L1, '0116');
  for (const [z, n] of [[22.9, '0141'], [28.3, '0143'], [33.7, '0145'], [39.3, '0147']]) door(10.2, z, 'z', -1, L1, n, { transom: true });
  door(5.0, 46.3, 'x', 1, L1, '0170M');
  for (const [x, n] of [[-11.2, '0173'], [-6.1, '0169'], [-0.8, '0165'], [3.1, '0163'], [7.0, '0159'], [12.0, '0155']]) door(x, 49.0, 'x', -1, L1, n, { transom: true });
  door(-13.5, 47.6, 'z', 1, L1, '0178'); door(14.6, 47.6, 'z', -1, L1, '0150');
  sign(plaque('MEN'), 3.85, L1 + 1.6, 48.94, 0.36, 0.12, PI);
  // panels, the bulletin board, a fountain, the light, people
  for (let z = 24; z < 46; z += 3.4) ik.lightPanel(9.1, C1, z, 0.5, 1.2, { k: 2.4 });
  for (let x = -12; x < 14; x += 3.4) ik.lightPanel(x, C1, 47.65, 1.2, 0.5, { k: 2.4 });
  for (let x = -7; x < 8; x += 3.0) ik.lightPanel(x, C1, 9.85, 1.2, 0.5, { k: 2.4 });
  for (let x = -5.5; x < 9.5; x += 3.6) ik.lightPanel(x, C1, 21.0, 1.2, 0.5, { k: 2.4 });
  ik.light(8.6, 1.2, 22.0, { color: '#f6f2e6', k: 5, dist: 18 });
  ik.boxC('steel', 8.2, L1 + 0.6, 31.0, 0.35, 0.5, 0.38, { color: '#b8bcbf' });
  ik.box('wood', 8.0, L1 + 1.1, 25.6, 8.06, L1 + 2.2, 28.0, { color: '#6b4a2c' });
  ik.text('', 8.07, L1 + 1.65, 26.8, { w: 2.3, h: 1.0, ry: PI / 2, bg: '#b78f5e', lines: [''], draw: (g, Wd, Hh) => {
    const R = rng(23);
    const items = [['Colloquium', 'Thursday 4 pm'], ['Algebra Seminar', ''], ['Putnam practice', 'Saturdays'], ['Math Club', 'Pi Day pie'], ['Grad Student Seminar', ''], ['Number Theory', 'Seminar']];
    items.forEach(([a, b], i) => {
      const x = Wd * (0.04 + (i % 3) * 0.32), y = Hh * (0.06 + Math.floor(i / 3) * 0.48), w = Wd * 0.28, h = Hh * 0.42;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((R() - 0.5) * 0.08);
      g.fillStyle = ['#f6f3ea', '#fbe7a1', '#d7e8f4', '#f4d6d6', '#e3f0d8', '#ffffff'][i]; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#13294b'; g.font = `700 ${Hh * 0.07}px system-ui`; g.textAlign = 'center'; g.fillText(a, 0, -h * 0.12);
      g.fillStyle = '#c8452c'; g.font = `500 ${Hh * 0.055}px system-ui`; g.fillText(b, 0, h * 0.12);
      g.fillStyle = '#9aa0a6'; for (let k = 0; k < 3; k++) g.fillRect(-w * 0.35, h * (0.25 + k * 0.07), w * 0.7 * (0.6 + R() * 0.4), 2);
      g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -h / 2 + 6, 5, 0, 7); g.fill(); g.restore();
    });
  } });
  ik.npc(9.1, 30, { y: L1, pose: 'walk', path: [[9.1, 23.5], [9.1, 45.5], [3.0, 47.6], [-10, 47.6], [3.0, 47.8], [9.3, 45.0], [9.3, 23.5], [2.0, 21.0], [9.0, 21.2]], speed: 1.15, seed: 501 });
  // the northwest entrance: automatic glass doors (slid open), daylight beyond, the turret's curved wall
  {
    const x = -9.5, z0 = 20.8, z1 = 22.4, y = GR;
    ik.box('metal', x - 0.15, y, z0 - 0.08, x + 0.1, y + 2.5, z0, { color: '#3a3c3e' });
    ik.box('metal', x - 0.15, y, z1, x + 0.1, y + 2.5, z1 + 0.08, { color: '#3a3c3e' });
    ik.box('metal', x - 0.15, y + 2.4, z0 - 0.08, x + 0.1, y + 2.62, z1 + 0.08, { color: '#3a3c3e' });
    for (const zz of [z0 - 0.75, z1 + 0.05]) ik.box('glass', x - 0.06, y + 0.02, zz, x - 0.02, y + 2.38, zz + 0.7, {});
    ik.quad('window', [x - 0.7, y, z1 + 0.3], [x - 0.7, y, z0 - 0.3], [x - 0.7, y + 2.7, z0 - 0.3], [x - 0.7, y + 2.7, z1 + 0.3]);
    ik.box('concrete', x - 0.7, y - 0.05, z0 - 0.3, x, y, z1 + 0.3, { color: '#8d8a84' });
    ik.floorZone([[x - 0.7, z0], [x + 0.1, z0], [x + 0.1, z1], [x - 0.7, z1]], y);
    ik.solidBox(x - 1.3, z0 - 0.6, x - 0.6, z1 + 0.6, y, y + 3);
    ik.box('matte', x + 0.05, y, z0 + 0.05, x + 1.4, y + 0.012, z1 - 0.05, { color: '#2a2b2e' });
    sign(C_ACC, x + 0.11, y + 2.85, (z0 + z1) / 2, 0.75, 0.3, PI / 2);
    ik.exit(x - 0.1, (z0 + z1) / 2, { r: 1.4, door: 1, y });
    ik.lightPanel(-7.7, C1, 21.0, 0.6, 0.6, { k: 2.6 });
  }

  // ============================================================== STAIR3 and the east entrance (the Quad side)
  {
    const YL = 0.4;   // the half landing, at the east doors
    F('terrazzo', 15.6, 42.6, 19.2, 45.4, YL, '#b5ad9b');
    ik.stairs(12.0, 42.6, 15.6, 43.7, L1, YL, '+x', { mat: 'terrazzo', color: '#c4bca8', rail: 'left', railMat: IRON });
    ik.stairs(12.0, 43.8, 15.6, 45.4, YL, L2, '-x', { mat: 'terrazzo', color: '#c4bca8', rail: 'right', railMat: IRON });
    F('terrazzo', 10.2, 42.6, 12.0, 43.7, L1, TERR);
    F('terrazzo', 10.3, 43.8, 12.0, 45.4, L2, TERR, { thick: 0.3 });
    ik.box('plaster', 10.2, L1, 43.7, 15.6, L2 + 1.0, 43.8, { color: '#e1ddd0', collide: true });
    W('plaster', 10.2, 42.5, 19.3, 42.5, L1, 6.2, '#e1ddd0'); W('plaster', 10.2, 45.5, 19.3, 45.5, L1, 6.2, '#e1ddd0');
    W('plaster', 19.3, 42.5, 19.3, 45.5, YL, 6.2, '#e1ddd0', [{ at: 0.9, w: 1.6, y0: YL, y1: YL + 2.5 }], { window: 'window' });
    ik.ceiling('paint', 10.2, 42.5, 19.3, 45.5, 6.2, { color: '#efeadb' });
    // the oak doors, opened outward-in, daylight beyond, the mat, the exit
    const x = 19.3, z0 = 43.4, z1 = 45.0;
    ik.box('wood', x - 0.12, YL, z0 - 0.1, x + 0.12, YL + 2.6, z0, { color: DOAK }); ik.box('wood', x - 0.12, YL, z1, x + 0.12, YL + 2.6, z1 + 0.1, { color: DOAK });
    ik.box('wood', x - 0.12, YL + 2.5, z0 - 0.1, x + 0.12, YL + 2.62, z1 + 0.1, { color: DOAK });
    ik.box('wood', x - 0.85, YL + 0.02, z0 + 0.02, x - 0.12, YL + 2.45, z0 + 0.06, { color: OAK });
    ik.box('wood', x - 0.85, YL + 0.02, z1 - 0.06, x - 0.12, YL + 2.45, z1 - 0.02, { color: OAK });
    ik.quad('window', [x + 0.6, YL, z0 - 0.3], [x + 0.6, YL, z1 + 0.3], [x + 0.6, YL + 2.8, z1 + 0.3], [x + 0.6, YL + 2.8, z0 - 0.3]);
    ik.box('concrete', x, YL - 0.05, z0 - 0.3, x + 0.6, YL, z1 + 0.3, { color: '#8d8a84' });
    ik.floorZone([[x - 0.1, z0], [x + 0.6, z0], [x + 0.6, z1], [x - 0.1, z1]], YL);
    ik.solidBox(x + 0.55, z0 - 0.6, x + 1.2, z1 + 0.6, YL, YL + 3);
    ik.box('matte', x - 1.4, YL, z0 + 0.05, x - 0.1, YL + 0.012, z1 - 0.05, { color: '#2a2b2e' });
    ik.exit(x + 0.05, (z0 + z1) / 2, { r: 1.4, door: 2, y: YL });
    sign(C_EXIT, x - 0.13, YL + 2.85, (z0 + z1) / 2, 0.34, 0.12, -PI / 2, true);
    sign(C_STAIR(3), 15.0, L1 + 1.9, 42.62, 0.4, 0.15, 0);
    ik.lightPanel(17.0, 6.2, 44.0, 0.6, 0.6, { k: 3.0 }); ik.lightPanel(13.5, 6.2, 44.0, 0.6, 1.2, { k: 3.0 });
  }

  // ============================================================== the basement
  {
    const bt = -1.8, PAINT = '#a59b83', DADO = '#4f5a4f', x0 = -5.8, x1 = -3.8, zEnd = 36.6;
    ik.stairs(0.2, 22.5, 2.2, 26.1, B, L1, '-z', { mat: 'concrete', color: '#8a867e', rail: 'right', railMat: IRON });
    W('brick', 0.1, 22.5, 0.1, 26.0, B, C1, PAINT); W('brick', 2.3, 22.5, 2.3, 28.2, B, C1, PAINT);
    ik.ceiling('paint', 0.2, 22.5, 2.2, 26.1, C1, { color: '#6f6a5e' });
    F('concrete', x0, 26.1, 2.2, 28.1, B, '#5e5a52'); F('concrete', x0, 28.1, x1, zEnd, B, '#5e5a52');
    ik.ceiling('paint', x0, 26.1, 2.2, 28.1, bt, { color: '#6f6a5e' }); ik.ceiling('paint', x0, 28.1, x1, zEnd, bt, { color: '#6f6a5e' });
    W('brick', -5.9, 26.0, 0.1, 26.0, B, bt, PAINT); W('brick', x1 + 0.1, 28.2, 2.3, 28.2, B, bt, PAINT);
    W('brick', -5.9, 26.0, -5.9, zEnd + 0.1, B, bt, PAINT); W('brick', -3.7, 28.2, -3.7, zEnd + 0.1, B, bt, PAINT);
    ik.box('paint', x0, B, 26.1, x0 + 0.02, B + 1.2, zEnd, { color: DADO }); ik.box('paint', x1 - 0.02, B, 28.2, x1, B + 1.2, zEnd, { color: DADO });
    ik.box('paint', x0, B, 26.1, 2.2, B + 1.2, 26.12, { color: DADO });
    // steam pipes: an insulated main, two bare lines, a conduit, valves
    ik.geo('paint', new THREE.CylinderGeometry(0.13, 0.13, zEnd - 26.3, 12, 1, true), -5.4, bt - 0.3, (26.3 + zEnd) / 2, { rx: PI / 2, color: '#e3ddcf' });
    ik.geo('paint', new THREE.CylinderGeometry(0.13, 0.13, 7.8, 12, 1, true), -1.6, bt - 0.3, 26.45, { rz: PI / 2, color: '#e3ddcf' });
    for (let z = 27.5; z < zEnd; z += 1.6) ik.geo('metal', new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12, 1, true), -5.4, bt - 0.3, z, { rx: PI / 2, color: '#8a8276' });
    ik.tube('metal', [-4.95, bt - 0.18, 26.3], [-4.95, bt - 0.18, zEnd], 0.05, 8); ik.tube('metal', [-4.65, bt - 0.22, 26.3], [-4.65, bt - 0.22, zEnd], 0.035, 8);
    ik.tube('metal', [-3.95, bt - 0.12, 28.2], [-3.95, bt - 0.12, zEnd], 0.02, 6);
    for (const z of [29.0, 33.8]) { ik.tube('metal', [-4.95, bt - 0.18, z], [-4.95, bt - 0.48, z], 0.03, 6); ik.geo('metal', new THREE.TorusGeometry(0.13, 0.018, 6, 16), -4.95, bt - 0.5, z, { rx: PI / 2, color: '#a3332a' }); }
    ik.tube('metal', [-3.95, bt - 0.12, 31.2], [-3.95, B + 1.6, 31.2], 0.02, 6);
    ik.boxC('metal', -3.92, B + 1.3, 31.2, 0.12, 0.45, 0.35, { color: '#7d837f' });
    // caged bulbs (one flickers, see below)
    for (const [x, z] of [[-1.0, 27.1], [-4.3, 29.2], [-4.3, 32.4], [-4.3, 35.4]]) {
      ik.tube('metal', [x, bt, z], [x, bt - 0.15, z], 0.015, 5);
      if (z !== 32.4) ik.geo('glow', new THREE.SphereGeometry(0.06, 10, 8), x, bt - 0.21, z, { color: glowC('#ffcf88', 4.2) });
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; ik.tube('metal', [x, bt - 0.13, z], [x + Math.cos(a) * 0.08, bt - 0.26, z + Math.sin(a) * 0.08], 0.006, 4); }
    }
    ik.light(-4.6, B + 2.0, 30.5, { color: '#ffd29a', k: 3.6, dist: 13 });
    const bdoor = (x, z, face, col, label) => {
      const t = face * 0.04;
      ik.box('metal', x, B, z - 0.55, x + t * 2, B + 2.25, z + 0.55, { color: '#4a4c48' });
      ik.box('metal', x + t, B + 0.02, z - 0.47, x + t * 2.2, B + 2.12, z + 0.47, { color: col });
      ik.box('chrome', x + t * 2.2, B + 1.0, z - 0.38, x + t * 3.2, B + 1.06, z - 0.28, { color: '#9a9a9a' });
      if (label) ik.text(label, x + t * 2.4, B + 1.75, z, { w: 0.7, h: 0.16, ry: face > 0 ? PI / 2 : -PI / 2, bg: '#c9b84a', fg: '#1b1b1b', weight: 800 });
    };
    bdoor(x1, 30.0, -1, '#6f7b6a', 'MECHANICAL');
    bdoor(x0, 34.8, 1, '#7a7466', 'STORAGE');
    // junk: an old chalkboard leaning, stacked chairs, a mop bucket, a filing cabinet
    ik.box('wood', -5.75, B, 27.0, -5.55, B + 1.25, 29.0, { color: '#5a4630' }); ik.box('matte', -5.7, B + 0.08, 27.1, -5.53, B + 1.17, 28.9, { color: '#2b3a32' });
    for (let i = 0; i < 4; i++) ik.chair(-1.0, 27.3, PI / 2, { y: B + i * 0.12, color: '#5a5f66' });
    ik.cyl('plastic', -4.15, B, 33.0, 0.22, 0.2, 0.36, { color: '#d6b23a', seg: 12 });
    ik.box('metal', -5.75, B, 30.0, -5.25, B + 1.35, 30.7, { color: '#7d8178', collide: true });
    // the steam-tunnel hatch: a low steel door with a wheel, half hidden behind the cabinet
    {
      const z = 31.8, x = x0;
      ik.box('metal', x, B, z - 0.6, x + 0.06, B + 1.45, z + 0.6, { color: '#3d403c' });
      ik.box('metal', x + 0.06, B + 0.05, z - 0.5, x + 0.1, B + 1.35, z + 0.5, { color: '#5b605a' });
      ik.geo('metal', new THREE.TorusGeometry(0.2, 0.025, 6, 18), x + 0.16, B + 0.75, z, { ry: PI / 2, color: '#8a3a2a' });
      for (let i = 0; i < 3; i++) ik.tube('metal', [x + 0.16, B + 0.75 + Math.sin(i * 2.09) * 0.2, z + Math.cos(i * 2.09) * 0.2], [x + 0.16, B + 0.75, z], 0.012, 4);
      for (const zz of [z - 0.45, z + 0.45]) ik.box('metal', x + 0.08, B + 0.2, zz - 0.04, x + 0.14, B + 1.25, zz + 0.04, { color: '#2e302d' });
      ik.text('NO ENTRY', x + 0.11, B + 1.22, z, { w: 0.5, h: 0.12, ry: PI / 2, bg: '#c9b84a', fg: '#1b1b1b', weight: 800 });
      ik.spot('altgeld-tunnel', -4.9, z, 'A steam-tunnel hatch', (g) => toast(g, 'Steam tunnel', 'The wheel turns a quarter, then sticks. Warm air breathes through the seam. Somewhere beyond, the tunnels run under the whole campus.'), { y: B, r: 1.3, hidden: true });
    }
    // the end of the corridor: an unremarkable door... or the Dairy Queen
    const dx = -4.8;
    W('brick', -5.9, zEnd + 0.1, -3.7, zEnd + 0.1, B, bt, PAINT, [{ at: 0.6, w: 1.0, y0: B, y1: B + 2.1 }], { thick: 0.2 });
    for (const sd of [-1, 1]) ik.box('metal', dx + sd * 0.5, B, zEnd - 0.04, dx + sd * 0.58, B + 2.22, zEnd, { color: '#4a4c48' });
    ik.box('metal', dx - 0.58, B + 2.12, zEnd - 0.04, dx + 0.58, B + 2.22, zEnd, { color: '#4a4c48' });
    // The door itself: shut and locked until the flag 'altgeld-dq' is set (by a mission, or by the right knock: three,
    // one, four; the hollow book on the gallery ladder says so). It opens at once, without a rebuild.
    {
      const hinge = new THREE.Group(); hinge.position.set(dx - 0.5, B, zEnd - 0.03); hinge.name = 'dq-door';
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.05), new THREE.MeshStandardMaterial({ color: '#6c6e66', metalness: 0.5, roughness: 0.55 })); leaf.position.set(0.5, 1.06, 0); hinge.add(leaf);
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.12), new THREE.MeshStandardMaterial({ color: '#9a9a9a', metalness: 0.9, roughness: 0.3 })); knob.position.set(0.85, 1.03, -0.05); hinge.add(knob);
      ik.root.add(hinge);
      const solidAt = ik.solids.length; ik.solidBox(dx - 0.6, zEnd - 0.22, dx + 0.6, zEnd + 0.3, B, B + 2.2);
      ik.box('glow', dx - 0.46, B + 0.004, zEnd - 0.09, dx + 0.46, B + 0.014, zEnd - 0.0, { color: glowC('#ffe9c8', 2.4) });   // light under the door
      ik.light(dx, B + 2.0, 34.6, { color: '#ffcf96', k: 2.2, dist: 8 });
      const IN = ctx.interiors, snd = (g, fn) => { try { const a = g && g.activities && g.activities.audio; if (a) fn(a); } catch { /* silent */ } };
      const HINT = ['From inside, muffled: "Wrong number."', 'A voice through the door: "Not even close. Think irrational."', 'The voice again: "It goes on forever, and it is delicious."', 'A sigh from inside. "The library keeps the answer on its top shelf. Bring a ladder."'];
      let knocks = [], shake = 0, tries = 0, sp = null, ang = flags['altgeld-dq'] ? 1.55 : 0;
      ik.spot('altgeld-dq-door', dx, zEnd - 0.9, 'A locked door', (g, s) => {
        if (flags['altgeld-dq']) { toast(g, 'Dairy Queen', 'The door stands open. Vanilla, hot fudge, and a faint smell of chalk.'); return; }
        if (!knocks.length && !tries) toast(g, 'Locked', 'A faint hum, and . . . is that vanilla? You knock. It sounds as if it wants a particular knock.', 4200);
        knocks.push(performance.now()); shake = 1; sp = s; s.label = 'Knock again'; snd(g, a => a.thud());
      }, { y: B, r: 1.4 });
      ik.onUpdate((dt, t, g, it) => {
        const open = !!flags['altgeld-dq'];
        ang += ((open ? 1.55 : 0) - ang) * Math.min(1, dt * 3); shake *= Math.exp(-dt * 9); hinge.rotation.y = ang + shake * 0.025 * Math.sin(t * 70);
        const p = it && it.coll && it.coll.polys[solidAt]; if (p) { if (p.h0 === undefined) p.h0 = p.h; p.h = open ? -99 : p.h0; }
        if (!knocks.length || performance.now() - knocks[knocks.length - 1] < 2100) return;
        const groups = [1]; for (let i = 1; i < knocks.length; i++) { if (knocks[i] - knocks[i - 1] > 800) groups.push(1); else groups[groups.length - 1]++; }
        knocks = []; if (sp) sp.label = 'Knock on the locked door';
        if (groups.join() === '3,1,4') {
          if (IN) IN.setFlag('altgeld-dq', true); snd(g, a => a.success());
          toast(g, 'Three. One. Four.', 'A bolt slides. The door swings open on red vinyl, soft-serve machines and a neon OPEN sign. The legend was real all along.', 7000);
          try { if (g.fun && g.fun.award) g.fun.award(20, 'Found the Altgeld Dairy Queen'); } catch { /* no points */ }
        } else { toast(g, 'Knock, knock', `You knocked ${groups.join(', then ')}. ` + HINT[tries++ % HINT.length], 4600); }
      });
    }
    shifted(-0.2, 0, dairyQueen);
    // the flickering bulb (its own small mesh, so it can blink)
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: glowC('#ffcf88', 4.2) }));
    fl.position.set(-4.3, bt - 0.21, 32.4); ik.root.add(fl); ik.textMeshes.push(fl);
    let ph = 0;
    ik.onUpdate((dt, t) => { ph += dt; const on = Math.sin(t * 13.0) + Math.sin(t * 3.7) > -0.6 || (ph % 4.7) > 0.4; fl.material.color.copy(glowC('#ffcf88', on ? 4.2 : 0.4)); });
  }

  // ============================================================== 02: C0210, STAIR2 (the imperial stair)
  F('terrazzo', -8.9, 8.0, 8.0, 9.85, L2, '#d9cdb3', { thick: 0.3 });
  cplane(ik, mosaic(16.0, 1.85, [[8.0, 0.92, 0.7], [4.0, 0.92, 0.55], [12.0, 0.92, 0.55]], 128), 0, L2 + 0.006, 8.925, 16.0, 1.85, { rx: -PI / 2, name: 'mosaic C0210', rough: 0.45 });
  F('terrazzo', -2.2, 9.85, 2.2, 11.9, L2, '#d9cdb3', { thick: 0.3 });
  cplane(ik, mosaic(4.4, 1.85, [[2.2, 0.95, 0.72]], 150), 0, L2 + 0.006, 10.775, 4.4, 1.85, { rx: -PI / 2, name: 'mosaic landing', rough: 0.45 });
  ik.stairs(-5.6, 9.95, -2.2, 11.7, L2, 5.1, '-x', { mat: 'marble', color: '#ddd6ca', rail: false });
  ik.stairs(2.2, 9.95, 5.6, 11.7, L2, 5.1, '+x', { mat: 'marble', color: '#ddd6ca', rail: false });
  F('marble', -8.0, 8.0, -5.6, 11.7, 5.1, '#d9d1c4', { thick: 0.3 });
  F('marble', 5.6, 8.0, 8.0, 11.7, 5.1, '#d9d1c4', { thick: 0.3 });
  ik.stairs(-5.6, 8.0, -2.0, 9.75, 5.1, L3, '+x', { mat: 'marble', color: '#ddd6ca', rail: false });
  ik.stairs(2.0, 8.0, 5.6, 9.75, 5.1, L3, '-x', { mat: 'marble', color: '#ddd6ca', rail: false });
  F('marble', -2.0, 8.0, 2.0, 9.75, L3, '#d9d1c4', { thick: 0.3 });
  // walls round it: C0210's north wall (the stair hall is open between), the enclosure between the flights
  W('plaster', -8.9, 7.95, -3.3, 7.95, L2, HALL, MINT); W('plaster', 3.3, 7.95, 6.5, 7.95, L2, HALL, MINT); W('plaster', 6.5, 7.95, 8.0, 7.95, 8.1, HALL, MINT);
  W('plaster', -8.0, 9.85, -5.6, 9.85, L2, 4.8, MINT); W('plaster', -5.6, 9.85, -2.2, 9.85, L2, 7.0, MINT);
  W('plaster', 2.2, 9.85, 5.6, 9.85, L2, 7.0, MINT); W('plaster', 5.6, 9.85, 6.2, 9.85, L2, 4.8, MINT);
  W('plaster', 6.15, 9.85, 6.15, 11.9, L2, 4.8, CORR);
  W('plaster', -8.1, 9.85, -8.1, 11.9, L2, L3, MINT);
  W('plaster', 8.1, 7.9, 8.1, 20.1, L2, HALL, CORR);
  W('plaster', -8.95, 7.9, -8.95, 8.0, L2, HALL, MINT);
  // parapets and rails on the open edges of the upper flights and landings
  for (const sx of [-1, 1]) {
    ik.box('marble', Math.min(sx * 2.0, sx * 3.3), 6.3, 8.0, Math.max(sx * 2.0, sx * 3.3), L3, 8.1, { color: '#d3c8b7' });
    ik.railing(sx * 8.0 - sx * 0.1, 8.05, sx * 8.0 - sx * 0.1, 9.85, 5.1, { glass: false, mat: IRON, h: 0.95 });
  }
  ik.railing(-3.3, 8.05, 3.3, 8.05, L3, { glass: false, mat: IRON, h: 0.95 });
  ik.railing(6.2, 11.75, 8.0, 11.75, 5.1, { glass: false, mat: IRON, h: 0.95 });
  ik.railing(-8.0, 9.85, -5.6, 9.85, 5.1, { glass: false, mat: IRON, h: 0.95 });
  for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) {
    const f = (i + 1) / 13, xa = sx * (2.2 + 3.4 * i / 13), ya = L2 + (5.1 - L2) * f;
    ik.box('metal', Math.min(xa, xa + sx * 0.04), ya - 0.03, 9.95, Math.max(xa, xa + sx * 0.04), ya - 0.005, 11.7, { color: '#2c2a27' });
  }
  // sconces on C0210 and the stair hall
  for (const [x, z, ry] of [[-6.5, 8.06, 0], [6.0, 8.06, 0], [-3.24, 2.0, PI / 2], [3.24, 2.0, -PI / 2]]) {
    const y = z > 8 ? L2 + 2.3 : 2.4;
    ik.geo('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), x, y - 0.05, z, { rz: PI / 2, ry, color: GILT });
    ik.geo('glow', new THREE.SphereGeometry(0.13, 12, 8), x + Math.sin(ry) * 0.2, y + 0.1, z + Math.cos(ry) * 0.2, { color: glowC('#ffe2b0', 2.6) });
  }
  // the department directory (as photographed) and the new-books case, either side of the library door
  ik.text('', -3.6, L2 + 1.85, 11.79, { w: 0.8, h: 0.72, ry: PI, bg: '#4a1f1c', lines: [''], draw: (g, Wd, Hh) => {
    g.fillStyle = '#efe6d6'; g.textBaseline = 'middle';
    g.font = `700 ${Hh * 0.07}px system-ui, Helvetica, sans-serif`; g.textAlign = 'left'; g.fillText('DEPARTMENT OF MATHEMATICS', Wd * 0.07, Hh * 0.1);
    [['Business Office', '321'], ['Graduate Office', '257'], ['Main Office', '273'], ['Mathematics Library', '216'], ['Post Office (West Entrance)', 'M-179'], ['Undergraduate Office', '313']].forEach(([n, r], i) => {
      g.font = `500 ${Hh * 0.062}px system-ui, Helvetica, sans-serif`; g.textAlign = 'left'; g.fillText(n, Wd * 0.08, Hh * (0.25 + i * 0.13)); g.textAlign = 'right'; g.fillText(r, Wd * 0.93, Hh * (0.25 + i * 0.13));
    });
  } });
  ik.box('wood', 2.6, L2 + 1.15, 11.72, 4.5, L2 + 2.35, 11.8, { color: '#6b3f1f' });
  ik.text('', 3.55, L2 + 1.75, 11.71, { w: 1.7, h: 1.05, ry: PI, bg: '#233428', lines: [''], draw: (g, Wd, Hh) => {
    const R = rng(5), cols = ['#c8392b', '#e8d27a', '#2d5b8a', '#f2efe6', '#7a3f7a', '#3f7a4a'];
    for (let i = 0; i < 9; i++) { const x = Wd * (0.05 + (i % 5) * 0.19), y = Hh * (0.08 + Math.floor(i / 5) * 0.48); g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(x, y, Wd * 0.15, Hh * 0.38); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + Wd * 0.02, y + Hh * 0.05, Wd * 0.1, Hh * 0.04); }
    g.fillStyle = '#9fc3e8'; g.fillRect(Wd * 0.43, Hh * 0.56, Wd * 0.14, Hh * 0.32); g.fillStyle = '#13294b'; g.font = `700 ${Hh * 0.07}px system-ui`; g.textAlign = 'center'; g.fillText('New Books', Wd * 0.5, Hh * 0.66); g.fillText('in the', Wd * 0.5, Hh * 0.74); g.fillText('Math Library', Wd * 0.5, Hh * 0.82);
  } });
  sign(C_STAIR(2), -1.6, L2 + 2.6, 11.79, 0.4, 0.15, PI);

  // ============================================================== the Mathematics Library (Room 216)
  const { x0: px0, x1: px1, z0: pz0, z1: pz1 } = PR, pcx = (px0 + px1) / 2, pcz = (pz0 + pz1) / 2, LN = px1 - px0, LE = pz1 - pz0;
  F('tile', -8.9, pz0, px1, pz1, L2, '#c3b8a4', { thick: 0.3 });
  W('plaster', -8.9, pz0, px1, pz0, L2, L3, CREAM, [{ at: 8.1, w: 1.6, y0: L2, y1: L2 + 3.0 }]);
  W('plaster', -8.9, pz1, px1, pz1, L2, L3, CREAM);
  W('plaster', px1, pz0, px1, pz1, L2, L3, CREAM);
  W('plaster', -8.95, pz0, -8.95, pz1, L2, HALL, '#ecdcb0', [0, 1, 2].map(i => ({ at: 0.5 + i * 2.3, w: 1.8, y0: L2, y1: L2 + 3.4 })));
  // the door: oak frame, the arched head and fanlight on the landing side, the gilt-on-wood transom, leaves folded in
  {
    const z = pz0, y = L2;
    ik.box('wood', -0.98, y, z - 0.2, -0.8, y + 3.0, z + 0.12, { color: OAK }); ik.box('wood', 0.8, y, z - 0.2, 0.98, y + 3.0, z + 0.12, { color: OAK });
    ik.box('wood', -0.98, y + 2.6, z - 0.2, 0.98, y + 3.0, z + 0.12, { color: OAK });
    ik.geo('wood', new THREE.RingGeometry(0.72, 0.98, 24, 1, 0, PI), 0, y + 3.0, z - 0.205, { ry: PI, color: OAK });
    ik.geo('glow', new THREE.CircleGeometry(0.72, 24, 0, PI), 0, y + 3.0, z - 0.2, { ry: PI, color: glowC('#f4dfae', 1.15) });
    ik.text('MATHEMATICS LIBRARY', 0, y + 2.8, z - 0.215, { w: 1.6, h: 0.34, ry: PI, bg: '#7a4a26', fg: '#15100c', font: '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', weight: 800, size: 0.55 });
    for (const sd of [-1, 1]) {
      const hx = sd * 0.78;
      ik.box('wood', hx - 0.03, y, z + 0.12, hx + 0.03, y + 2.55, z + 0.9, { color: OAK });
      ik.box('glass', hx - 0.035, y + 0.85, z + 0.22, hx + 0.035, y + 2.35, z + 0.8, {});
    }
  }
  // the lower bands: blind arcades on three sides, the west side open on columns to the aisle
  const BY0 = 5.2, BH = 2.0;
  const lowN = lowerBand(true, LN, 5), lowS = lowerBand(false, LN, 5), lowE = lowerBand(false, LE, 3);
  cplane(ik, lowN, pcx, BY0 + BH / 2, pz0 + 0.11, LN, BH, { ry: 0, cut: true, name: 'band n' });
  cplane(ik, lowS, pcx, BY0 + BH / 2, pz1 - 0.11, LN, BH, { ry: PI, cut: true, name: 'band s' });
  const bE = cplane(ik, lowE, px1 - 0.11, BY0 + BH / 2, pcz, LE, BH, { ry: -PI / 2, cut: true, name: 'band e' });
  cplane(ik, bE.tex, px0, BY0 + BH / 2, pcz, LE, BH, { ry: PI / 2, cut: true, double: true, name: 'band w' });
  ik.box('plaster', px0 - 0.12, BY0 + BH, pz0, px0 + 0.12, L3, pz1, { color: '#6b5530' });
  function column(x, z, y = L2) {
    ik.boxC('marble', x, y, z, 0.4, 0.26, 0.4, { color: '#8e8a78' });
    ik.cyl('paint', x, y + 0.26, z, 0.14, 0.16, 1.66, { color: OLIVE, seg: 12 });
    ik.cyl('metal', x, y + 0.28, z, 0.18, 0.18, 0.07, { color: GILT, seg: 12 });
    ik.cyl('metal', x, y + 1.92, z, 0.25, 0.15, 0.2, { color: GILT, seg: 12 });
    ik.boxC('paint', x, y + 2.12, z, 0.5, 0.18, 0.5, { color: '#6b5530' });
  }
  for (let k = 1; k < 5; k++) { column(px0 + LN * k / 5, pz0 + 0.3); column(px0 + LN * k / 5, pz1 - 0.3); }
  for (let k = 1; k < 3; k++) { column(px1 - 0.3, pz0 + LE * k / 3); column(px0, pz0 + LE * k / 3); ik.solidCircle(px0, pz0 + LE * k / 3, 0.25, L2, L3); }
  for (const [x, z] of [[px0 + 0.25, pz0 + 0.3], [px1 - 0.3, pz0 + 0.3], [px0 + 0.25, pz1 - 0.3], [px1 - 0.3, pz1 - 0.3]]) column(x, z);
  // the upper walls round the light well: the gallery arcades and the lunettes, seen from both sides
  const uw = [
    { k: 'n', x: pcx, z: pz0, ry: 0, L: LN, kind: 'arcadia' }, { k: 's', x: pcx, z: pz1, ry: PI, L: LN, kind: 'muses' },
    { k: 'e', x: px1, z: pcz, ry: -PI / 2, L: LE, kind: 'vulcan' }, { k: 'w', x: px0, z: pcz, ry: PI / 2, L: LE, kind: 'minerva' },
  ];
  uw.forEach((S, i) => {
    cplane(ik, upperWall(S.kind, 101 + i * 17, S.L), S.x, L3 + 3.6, S.z, S.L, 7.2, { ry: S.ry, cut: true, double: true, name: 'lunette ' + S.kind });
    const hx = S.k === 'n' || S.k === 's' ? S.L / 2 : 0.06, hz = S.k === 'n' || S.k === 's' ? 0.06 : S.L / 2;
    ik.solidBox(S.x - hx, S.z - hz, S.x + hx, S.z + hz, L3 - 0.3, DOME);
  });
  ik.box('wood', px0, L3 - 0.12, pz0 - 0.06, px1, L3 + 0.05, pz0 + 0.22, { color: '#5c4a2a' });
  ik.box('wood', px0, L3 - 0.12, pz1 - 0.22, px1, L3 + 0.05, pz1 + 0.06, { color: '#5c4a2a' });
  ik.box('wood', px1 - 0.22, L3 - 0.12, pz0, px1 + 0.06, L3 + 0.05, pz1, { color: '#5c4a2a' });
  cplane(ik, domeCeiling(1024, Math.round(1024 * LE / LN)), pcx, DOME, pcz, LN, LE, { rx: PI / 2, name: 'dome' });
  ik.ceilZone([[px0, pz0], [px1, pz0], [px1, pz1], [px0, pz1]], DOME);
  ik.light(pcx, 5.4, pcz, { color: '#ffe6c4', k: 8, dist: 14 });
  ik.light(pcx, 11.5, pcz, { color: '#fff0d8', k: 8, dist: 13 });
  for (const [x, z] of [[-3.0, 13.6], [3.3, 13.6], [-3.0, 17.9], [3.3, 17.9]]) { ik.tube('metal', [x, L3 - 0.2, z], [x, 5.6, z], 0.01, 4); ik.geo('glow', new THREE.SphereGeometry(0.2, 14, 10), x, 5.4, z, { color: glowC('#fff0d6', 2.2) }); }
  // the long oak circulation desk with its bow in the middle
  {
    const y = L2, top = '#4e2e17', body = '#6e4424';
    ik.box('wood', -4.9, y, 16.0, -1.0, y + 1.02, 16.7, { color: body, collide: true }); ik.box('wood', 1.0, y, 16.0, 5.9, y + 1.02, 16.7, { color: body, collide: true });
    ik.box('wood', -1.0, y, 15.5, 1.0, y + 1.02, 16.7, { color: body, collide: true });
    ik.box('wood', -4.95, y + 1.02, 15.95, -1.0, y + 1.07, 16.8, { color: top }); ik.box('wood', 1.0, y + 1.02, 15.95, 5.95, y + 1.07, 16.8, { color: top });
    ik.box('wood', -1.05, y + 1.02, 15.45, 1.05, y + 1.07, 16.8, { color: top });
    ik.box('wood', -4.9, y, 16.7, -4.6, y + 1.02, 17.4, { color: body, collide: true }); ik.box('wood', 5.6, y, 16.7, 5.9, y + 1.02, 17.4, { color: body, collide: true });
    ik.boxC('plastic', -0.5, y + 1.07, 16.4, 0.5, 0.32, 0.04, { color: '#151618' });
    ik.screen('web', -0.5, y + 1.24, 16.375, 0.46, 0.27, { ry: PI, seed: 3 });
    for (let i = 0; i < 5; i++) ik.boxC('plastic', 2.6 + i * 0.07, y + 1.07, 16.3, 0.05, 0.24, 0.17, { color: ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57'][i] });
    ik.npc(0, 17.3, { y, ry: PI, pose: 'serve', name: 'Librarian', seed: 41, say: ['Welcome to the Math Library. No food, please. Drinks with lids only.', 'The murals? Newton Wells, 1897. Look up: the old law-school chief justices are still round the dome.', 'Reference is through the arches on the left. The big reading room is beyond.'] });
    ik.spot('altgeld-library', 0, 14.4, 'Look around the Math Library', (g) => toast(g, 'Mathematics Library, Room 216', 'Newton A. Wells\'s four lunettes (1897) ring the light well: Arcadia, The Sacred Wood of the Muses, The Laboratory of Minerva, The Forge of Vulcan. The stained-glass dome above them was plastered over in 1942.', 6500), { y, r: 1.8 });
    // shelves behind the desk, the reading tables in front
    for (const x of [1.6, 4.1]) ik.shelf(x, 19.25, 2.2, PI, { y, h: 2.0, d: 0.38, kind: 'books', frame: '#6e4424', levels: 5 });
    for (const tx of [-3.3, 3.5]) {
      ik.table(tx, 13.9, 2.6, 1.1, { y, top: 'wood', topColor: '#a87a48', leg: 'wood', legColor: '#7a5230' });
      for (const [dx2, dz, ry] of [[-0.8, -0.8, 0], [0, -0.8, 0], [0.8, -0.8, 0], [-0.8, 0.8, PI], [0, 0.8, PI], [0.8, 0.8, PI]]) ik.chair(tx + dx2, 13.9 + dz, ry, { y, mat: 'wood', color: '#9a6a3c', leg: 'wood', legColor: '#7a5230' });
    }
    ik.boxC('plastic', -3.6, y + 0.74, 13.9, 0.5, 0.04, 0.36, { color: '#f4f0e6' });
    ik.npc(-2.5, 13.1, { y, ry: 0, pose: 'read', seed: 77 });
  }
  // between the south columns (as photographed from the gallery): the new-journals rack, the brown leather sofa, a
  // portrait; on the east wall the foil replica of the lost dome
  {
    const y = L2;
    ik.sofa(-2.6, 19.0, 2.0, PI, { y, mat: 'leather', color: '#8a4630', d: 0.8 });
    ik.shelf(-4.6, 19.25, 1.6, PI, { y, h: 1.9, d: 0.38, kind: 'books', frame: '#6e4424', levels: 5 });
    ik.text('', -4.6, y + 1.97, 19.04, { w: 1.6, h: 0.14, ry: PI, bg: '#6e4424', lines: [''], draw: (g, Wd, Hh) => {
      g.font = `700 ${Hh * 0.55}px system-ui`; g.textBaseline = 'middle'; g.textAlign = 'center';
      [['THIS WEEK', 0.17], ['NEW JOURNALS', 0.5], ['LAST WEEK', 0.83]].forEach(([t, u]) => { g.fillStyle = '#f0b48a'; g.fillRect(Wd * (u - 0.14), Hh * 0.12, Wd * 0.28, Hh * 0.76); g.fillStyle = '#3a1e10'; g.fillText(t, Wd * u, Hh * 0.52); });
    } });
    ik.box('wood', -1.3, y + 1.45, pz1 - 0.18, -0.5, y + 2.4, pz1 - 0.1, { color: '#3a2a1a' });
    ik.text('', -0.9, y + 1.92, pz1 - 0.185, { w: 0.68, h: 0.84, ry: PI, bg: '#3b3a36', lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = '#2a2a2c'; g.beginPath(); g.ellipse(Wd * 0.5, Hh * 0.95, Wd * 0.42, Hh * 0.35, 0, 0, 7); g.fill();
      g.fillStyle = '#c8a488'; g.beginPath(); g.ellipse(Wd * 0.5, Hh * 0.45, Wd * 0.2, Hh * 0.19, 0, 0, 7); g.fill();
      g.fillStyle = '#cfcac0'; g.beginPath(); g.ellipse(Wd * 0.5, Hh * 0.33, Wd * 0.21, Hh * 0.1, 0, PI, 2 * PI); g.fill();
      g.fillStyle = '#e8e4da'; g.fillRect(Wd * 0.42, Hh * 0.62, Wd * 0.16, Hh * 0.1);
    } });
    ik.box('wood', px1 - 0.08, y + 1.0, 12.6, px1 - 0.02, y + 2.42, 14.7, { color: '#4a2f1c' });
    ik.text('', px1 - 0.085, y + 1.71, 13.65, { w: 1.95, h: 1.3, ry: -PI / 2, bg: '#1d2a3a', lines: [''], draw: (g, Wd, Hh) => {
      const R = rng(9), cx = Wd * 0.02, cy = Hh * 0.98;
      for (let ring = 7; ring >= 1; ring--) for (let i = 0; i < 8 + ring * 3; i++) {
        const a0 = -PI / 2 * i / (8 + ring * 3), a1 = -PI / 2 * (i + 1) / (8 + ring * 3);
        g.fillStyle = ['#c9a44a', '#3c6f9a', '#a2392b', '#6f9a4a', '#e6d7a6', '#7c5a9a'][Math.floor(R() * 6)];
        g.beginPath(); g.arc(cx, cy, Wd * 0.135 * ring, a1, a0); g.arc(cx, cy, Wd * 0.135 * (ring - 1), a0, a1, true); g.fill();
        g.strokeStyle = '#2a2420'; g.lineWidth = 3; g.stroke();
      }
    } });
  }

  // ============================================================== the west reading room
  {
    const x0 = -24.6, x1 = -8.9, z0 = 5.8, z1 = 19.5, top = 8.4, y = L2, WALLC = '#ffebb4';
    // as photographed: honey oak tables and chairs, warm cream walls, honey blinds drawn, warm light from the globes
    const OAK = new THREE.Color('#ffd488').multiplyScalar(1.85), OAKL = new THREE.Color('#e8aa66').multiplyScalar(1.4);
    F('tile', x0, z0, x1, z1, y, '#d2b98e', { thick: 0.3 });
    F('tile', -8.95, 8.1, -8.85, 9.75, y, '#c8b89a');
    const wn = []; for (let i = 0; i < 5; i++) wn.push({ at: 1.2 + i * 2.95, w: 1.35, y0: y + 1.0, y1: y + 4.6 });
    W('plaster', x1, z0, x0, z0, y, top, WALLC, wn, { window: 'window' });
    W('plaster', x0, z1, x1, z1, y, top, WALLC, wn, { window: 'window' });
    W('plaster', x0, z0, x0, z1, y, top, WALLC, [{ at: 4.5, w: 1.35, y0: y + 1.0, y1: y + 4.6 }, { at: 8.0, w: 1.35, y0: y + 1.0, y1: y + 4.6 }], { window: 'window' });
    W('plaster', -8.95, z0, -8.95, 8.0, y, top, WALLC); W('plaster', -8.95, 9.85, -8.95, pz0, y, top, WALLC);
    ik.box('plaster', -8.95 - 0.1, y + 2.6, 8.0, -8.95 + 0.1, top, 9.85, { color: WALLC });
    for (let i = 0; i < 5; i++) {
      const cxn = x1 - (1.2 + i * 2.95 + 0.675), cxs = x0 + 1.2 + i * 2.95 + 0.675;
      ik.box('glow', cxn - 0.66, y + 1.02, z0 + 0.1, cxn + 0.66, y + 4.58, z0 + 0.12, { color: glowC('#f2b84e', 1.2) });
      ik.box('glow', cxs - 0.66, y + 1.02, z1 - 0.12, cxs + 0.66, y + 4.58, z1 - 0.1, { color: glowC('#f2b84e', 1.2) });
      ik.box('wood', cxn - 0.68, y + 2.62, z0 + 0.08, cxn + 0.68, y + 2.7, z0 + 0.15, { color: '#6b4a2c' });
      ik.box('wood', cxs - 0.68, y + 2.62, z1 - 0.15, cxs + 0.68, y + 2.7, z1 - 0.08, { color: '#6b4a2c' });
    }
    ik.ceiling('paint', x0, z0, x1, z1, top, { color: '#f4e4c0' });
    for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4; ik.box('paint', x - 0.18, top - 0.38, z0, x + 0.18, top, z1, { color: '#ecdcb8' }); }
    for (let k = 0; k <= 4; k++) { const z = z0 + (z1 - z0) * k / 4; ik.box('paint', x0, top - 0.3, z - 0.15, x1, top, z + 0.15, { color: '#ecdcb8' }); }
    for (const x of [-22.6, -18.7, -14.8, -10.9]) for (const z of [8.5, 12.65, 16.8]) { ik.tube('metal', [x, top, z], [x, top - 1.5, z], 0.01, 4); ik.geo('glow', new THREE.SphereGeometry(0.17, 14, 10), x, top - 1.65, z, { color: glowC('#ffe2b0', 2.6), scale: [1, 1.15, 1] }); }
    ik.light(-16.8, top - 1.4, 12.6, { color: '#ffd394', k: 15, dist: 22 });
    for (const [tz, people] of [[8.6, 1], [11.6, 0], [14.6, 1], [17.4, 0]]) {
      const tx = -17.4, L = 8.0;
      ik.table(tx, tz, L, 1.2, { y, top: 'wood', topColor: OAK, leg: 'wood', legColor: OAKL });
      ik.boxC('metal', tx, y + 1.22, tz, L - 0.6, 0.06, 0.46, { color: '#55553c' });
      for (const px of [-3.2, 0, 3.2]) ik.boxC('metal', tx + px, y + 0.74, tz, 0.05, 0.5, 0.05, { color: '#5a5640' });
      ik.box('glow', tx - L / 2 + 0.35, y + 1.205, tz - 0.18, tx + L / 2 - 0.35, y + 1.215, tz + 0.18, { color: glowC('#fff1d0', 1.8), skip: 't' });
      for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) ik.chair(tx - 3.3 + i * 1.1, tz + sd * 0.8, sd < 0 ? 0 : PI, { y, mat: 'wood', color: OAK, leg: 'wood', legColor: OAKL });
      if (people) {
        const px = tx - 3.3 + (tz > 10 ? 4 : 1) * 1.1, sd = tz > 10 ? 1 : -1;
        ik.npc(px, tz + sd * 0.78, { y, ry: sd < 0 ? 0 : PI, pose: tz > 10 ? 'type' : 'read', seed: 300 + Math.round(tz * 10) });
        ik.boxC('plastic', px, y + 0.74, tz + sd * 0.33, 0.4, 0.03, 0.3, { color: tz > 10 ? '#2b2d31' : '#f3efe3' });
      }
    }
    for (const z of [8.0, 11.4, 14.8]) ik.shelf(x0 + 0.3, z, 2.4, PI / 2, { y, h: 2.2, d: 0.4, kind: 'books', frame: '#4a2f1c', levels: 6 });
    ik.box('wood', -15.6, y, 18.8, -10.4, y + 1.05, 19.35, { color: OAKL, collide: true });
    for (let i = 0; i < 16; i++) ik.box('plastic', -15.45 + i * 0.32, y + 1.05, 18.95, -15.2 + i * 0.32, y + 1.07, 19.25, { color: ['#f3efe3', '#d8e2ea', '#f0e2c2', '#e8d0d0'][i % 4] });
  }

  // ============================================================== C0220, its rooms, C0220A and the Main Office
  const C2 = 6.0;   // the dropped ceilings of the south wing's second floor
  F('terrazzo', 6.25, 9.85, 8.0, 22.4, L2, TERR, { thick: 0.3 });
  F('terrazzo', 8.0, 20.2, 10.3, 51.2, L2, TERR, { thick: 0.3 });
  F('terrazzo', -8.4, 46.3, -1.0, 51.2, L2, TERR, { thick: 0.3 });
  F('terrazzo', -1.0, 49.2, 8.0, 51.2, L2, TERR, { thick: 0.3 });
  for (const [a, b, c, d] of [[6.25, 11.75, 8.0, 22.4], [8.0, 20.2, 10.3, 51.2], [-8.4, 46.3, -1.0, 51.2], [-1.0, 49.2, 8.0, 51.2]]) ik.ceiling('ceiling', a, b, c, d, C2, {});
  W('plaster', 6.15, pz1, 6.15, 22.45, L2, C2, CORR); W('plaster', 6.15, 22.45, 8.0, 22.45, L2, C2, CORR);
  W('plaster', 7.9, 22.4, 7.9, 49.3, L2, C2, CORR);
  W('plaster', 8.0, 20.1, 10.4, 20.1, L2, C2, CORR);
  W('plaster', 10.4, 20.1, 10.4, 51.3, L2, C2, CORR, [{ at: 11.6, w: 1.1, y0: L2, y1: L2 + 2.3 }, { at: 20.0, w: 1.1, y0: L2, y1: L2 + 2.3 }, { at: 23.7, w: 1.6, y0: L2, y1: L2 + 2.5 }]);
  W('plaster', -8.4, 46.2, -1.0, 46.2, L2, C2, CORR); W('plaster', -1.0, 46.2, -1.0, 49.2, L2, C2, CORR);
  W('plaster', -1.0, 49.2, 7.9, 49.2, L2, C2, CORR);
  W('plaster', -8.5, 46.2, -8.5, 51.3, L2, C2, CORR, [{ at: 0.9, w: 1.4, y0: L2, y1: L2 + 2.3 }]);
  W('plaster', -8.5, 51.3, 10.4, 51.3, L2, C2, CORR);
  for (const x of [8.04, 10.26]) ik.box('wood', x - 0.03, L2 + 1.0, 20.2, x + 0.03, L2 + 1.06, 49.2, { color: '#7a5a3a' });
  door(8.0, 14.2, 'z', -1, L2, null, { w: 1.2 });
  for (const [z, n] of [[22.9, '0241'], [28.3, '0243']]) door(10.3, z, 'z', -1, L2, n, { transom: true });
  door(10.3, 47.6, 'z', -1, L2, '0250');
  door(2.0, 49.2, 'x', 1, L2, 'WOMEN'); door(6.6, 49.2, 'x', 1, L2, '0262');
  for (const [x, n] of [[-7.0, '0269A'], [-4.4, '0269'], [-1.5, '0267'], [1.1, '0265'], [3.5, '0263'], [7.0, '0259'], [9.4, '0257']]) door(x, 51.2, 'x', -1, L2, n, { transom: true });
  sign(plaque('0245'), 10.24, L2 + 1.6, 30.9, 0.36, 0.12, -PI / 2);
  ik.text('GRADUATE OFFICE  257', 9.4, L2 + 2.62, 51.19, { w: 1.1, h: 0.2, ry: PI, bg: '#2b2d31', fg: '#efe9dc', weight: 600 });
  for (let z = 22; z < 50; z += 3.2) ik.lightPanel(9.15, C2, z, 0.5, 1.2, { k: 2.6 });
  for (let z = 12.5; z < 22; z += 3.2) ik.lightPanel(7.1, C2, z, 0.5, 1.2, { k: 2.6 });
  for (const [x, z] of [[-6.5, 48.0], [-3.0, 48.0], [-4.5, 50.2], [0.5, 50.2], [4.0, 50.2], [7.0, 50.2]]) ik.lightPanel(x, C2, z, 1.2, 0.5, { k: 2.6 });
  ik.light(9.15, C2 - 0.6, 34.0, { color: '#f6f2e6', k: 5, dist: 18 });
  ik.sofa(-7.9, 49.3, 1.6, PI / 2, { y: L2, mat: 'wood', color: '#7a5230', d: 0.5 });
  ik.npc(9.2, 25, { y: L2, pose: 'walk', path: [[9.2, 21.5], [9.2, 50.2], [-6.0, 50.3], [9.0, 50.4], [9.0, 21.5], [7.1, 12.0], [7.1, 21.0]], speed: 1.1, seed: 515 });

  // ---- 0245: the classroom with chalkboards
  {
    const x0 = 10.5, x1 = 18.9, z0 = 31.2, z1 = 41.9, y = L2, top = C2;
    F('tile', x0, z0, x1, z1, y, '#b5ad9c', { thick: 0.3 });
    ik.ceiling('ceiling', x0, z0, x1, z1, top, {});
    W('plaster', x0, z0 - 0.1, x1 + 0.1, z0 - 0.1, y, top, '#ddd9c6');
    W('plaster', x0, z1 + 0.1, x1 + 0.1, z1 + 0.1, y, top, '#ddd9c6');
    W('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, y, top, '#ddd9c6', [0, 1, 2].map(i => ({ at: 1.2 + i * 3.4, w: 1.6, y0: y + 0.9, y1: y + 2.9 })), { window: 'window' });
    for (let i = 0; i < 3; i++) { const z = z0 + 1.2 + i * 3.4 + 0.8; ik.box('glow', x1 - 0.02, y + 2.0, z - 0.8, x1, y + 2.88, z + 0.8, { color: glowC('#f2e8c8', 1.2) }); }
    const boards = [
      { x: 12.8, lines: (g, Wd, Hh, f) => {
        g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.1, 600); g.textAlign = 'left'; g.fillText('MATH 241  Calc III', Wd * 0.04, Hh * 0.14);
        g.font = f(Hh * 0.085); g.fillText('Stokes’ Theorem', Wd * 0.04, Hh * 0.32);
        g.fillText('∬ₛ (∇ × F) · dS  =  ∮ᶜ F · dr', Wd * 0.06, Hh * 0.5);
        g.fillStyle = '#ffe58a'; g.fillText('∇ × F = ⟨ R_y − Q_z ,  P_z − R_x ,  Q_x − P_y ⟩', Wd * 0.06, Hh * 0.68);
        g.fillStyle = '#f4f2ea'; g.fillText('ex: F = ⟨−y, x, z⟩ on z = 4 − x² − y²', Wd * 0.06, Hh * 0.86);
      } },
      { x: 16.9, lines: (g, Wd, Hh, f) => {
        g.strokeStyle = '#f4f2ea'; g.lineWidth = 4; g.beginPath(); g.moveTo(Wd * 0.1, Hh * 0.85); g.lineTo(Wd * 0.1, Hh * 0.12); g.moveTo(Wd * 0.1, Hh * 0.85); g.lineTo(Wd * 0.55, Hh * 0.85); g.moveTo(Wd * 0.1, Hh * 0.85); g.lineTo(Wd * 0.0, Hh * 0.98); g.stroke();
        g.strokeStyle = '#9fd3ff'; g.beginPath(); g.ellipse(Wd * 0.3, Hh * 0.45, Wd * 0.16, Hh * 0.08, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(Wd * 0.14, Hh * 0.45); g.quadraticCurveTo(Wd * 0.3, Hh * 1.15, Wd * 0.46, Hh * 0.45); g.stroke();
        g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.085); g.textAlign = 'left';
        g.fillText('n = ⟨2x, 2y, 1⟩', Wd * 0.58, Hh * 0.25); g.fillText('∮ F·dr = 8π', Wd * 0.58, Hh * 0.45);
        g.fillStyle = '#ffb3b3'; g.fillText('Exam 2: Thu', Wd * 0.58, Hh * 0.72); g.fillText('(no calculators)', Wd * 0.58, Hh * 0.86);
      } },
    ];
    for (const b of boards) {
      ik.box('wood', b.x - 1.95, y + 0.85, z0, b.x + 1.95, y + 2.45, z0 + 0.06, { color: '#7a5a3a' });
      cplane(ik, chalkboard(3.7, 1.45, b.lines), b.x, y + 1.65, z0 + 0.065, 3.7, 1.45, { name: 'chalkboard', rough: 0.9 });
      ik.box('wood', b.x - 1.9, y + 0.86, z0 + 0.06, b.x + 1.9, y + 0.9, z0 + 0.16, { color: '#6b4a2c' });
    }
    ik.table(14.8, 32.6, 1.6, 0.7, { y, top: 'wood', topColor: '#8a6038', leg: 'metal' });
    ik.npc(16.2, 32.2, { y, ry: -0.3, pose: 'stand', name: 'Professor', seed: 707, say: ['...and that is why the boundary of a boundary is empty. Questions?', 'Office hours are after class, in my office down the hall. Bring your chalk.', 'Yes, this will be on the exam.'] });
    let si = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const x = 11.8 + c * 1.25, z = 34.2 + r * 1.5;
      ik.chair(x, z, PI, { y, color: '#5a5f66', leg: 'metal' });
      ik.box('wood', x - 0.32, y + 0.68, z - 0.42, x + 0.1, y + 0.71, z - 0.1, { color: '#b08a5a' });
      ik.solidCircle(x, z, 0.3, y, y + 0.8);
      if ((r === 0 && c === 2) || (r === 2 && c === 4)) ik.npc(x, z, { y, ry: PI, pose: 'sit', seed: 720 + si++ });
    }
    for (const x of [12.3, 15.9]) for (const z of [33.5, 37, 40.5]) ik.lightPanel(x, top, z, 1.2, 0.3, { k: 2.8 });
    ik.light(14.7, top - 0.6, 36.5, { color: '#f4f6ff', k: 6, dist: 12 });
  }

  // ---- the Main Office (273)
  {
    const x0 = -14.0, x1 = -8.6, z0 = 46.4, z1 = 56.9, y = L2;
    F('tile', x0, z0, x1, z1, y, '#b9b4a6', { thick: 0.3 });
    ik.ceiling('ceiling', x0, z0, x1, z1, C2 - 0.4, {});
    W('plaster', x0 - 0.1, z0 - 0.1, x1 + 0.1, z0 - 0.1, y, C2, '#e6e2d4');
    W('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, y, C2, '#e6e2d4');
    W('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, y, C2, '#e6e2d4', [0, 1].map(i => ({ at: 1.0 + i * 2.4, w: 1.3, y0: y + 0.9, y1: y + 2.7 })), { window: 'window' });
    W('plaster', x1 + 0.05, 51.3, x1 + 0.05, z1 + 0.1, y, C2, '#e6e2d4');
    ik.text('MAIN OFFICE  273', -8.42, y + 2.62, 47.6, { w: 1.2, h: 0.22, ry: PI / 2, bg: '#13294b', fg: '#ffffff', weight: 600 });
    ik.text('DEPARTMENT OF MATHEMATICS', x0 + 0.02, y + 2.4, 50.5, { w: 3.6, h: 0.36, ry: PI / 2, bg: '#13294b', fg: '#ffffff', weight: 700 });
    ik.box('glow', x0 + 0.01, y + 2.1, 48.7, x0 + 0.03, y + 2.16, 52.3, { color: glowC('#ff5f05', 1.4) });
    ik.counter(-11.0, 50.0, 3.4, 0, { y, body: 'wood', bodyColor: '#7a5230', top: 'wood', topColor: '#a77b4c' });
    ik.npc(-11.2, 50.7, { y, ry: PI, pose: 'serve', name: 'Office staff', seed: 612, say: ['Main office. Forms for add/drop are in the tray.', 'Looking for a professor? The directory is by the library door.', 'Mailboxes are for faculty and grad students, sorry.'] });
    ik.box('wood', x0 + 0.05, y + 0.9, 52.0, x0 + 0.43, y + 2.6, 56.2, { color: '#8a6038' });
    for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) {
      ik.box('wood', x0 + 0.35, y + 0.95 + j * 0.33, 52.06 + i * 0.32, x0 + 0.435, y + 1.22 + j * 0.33, 52.33 + i * 0.32, { color: '#4a2f1c' });
      if ((i * 7 + j * 3) % 4 === 0) ik.box('plastic', x0 + 0.37, y + 0.97 + j * 0.33, 52.1 + i * 0.32, x0 + 0.44, y + 1.08 + j * 0.33, 52.28 + i * 0.32, { color: '#f4f1ea' });
    }
    ik.desk(-10.0, 54.5, PI, { y, screen: 'web' });
    ik.plant(-9.1, 56.4, { y });
    ik.shelf(-9.0, 52.4, 1.6, -PI / 2, { y, h: 1.2, kind: 'boxes', levels: 3 });
    for (const [x, z] of [[-11.3, 48.0], [-11.3, 52.0], [-11.3, 55.5]]) ik.lightPanel(x, C2 - 0.4, z, 1.2, 0.6, { k: 2.6 });
  }

  // ---- the chime tower room, off C0210 (built at its own floor, then lifted to the library floor)
  shifted(0, L2, () => {
    const x0 = 6.6, x1 = 13.9, z0 = 0.7, z1 = 7.9, top = 5.2, ST = '#a8998a';
    ik.floor('terrazzo', x0, z0, x1, z1, 0, { color: '#a59c8e' });
    ik.floor('terrazzo', 6.8, z1, 7.9, 8.0, 0, { color: '#a59c8e' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, 0, top, { color: ST, thick: 0.2 });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x0 - 0.1, z0 - 0.1, 0, top, { color: ST, window: 'window', openings: [{ at: 3.6, w: 1.1, y0: 1.8, y1: 4.1 }] });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, 0, top, { color: ST, window: 'window', openings: [{ at: 1.0, w: 1.0, y0: 1.8, y1: 4.0 }] });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, 0, top, { color: ST, openings: [{ at: 0.3, w: 1.1, y1: 2.45 }] });
    ik.stairs(12.6, 1.0, 13.85, 5.6, 0, 2.55, '+z', { mat: 'wood', color: '#5a3c22', rail: 'left', railMat: IRON });
    ik.floor('wood', 10.9, 5.6, 13.85, 7.85, 2.55, { thick: 0.22, color: '#5a3c22' });
    ik.railing(10.9, 5.6, 12.6, 5.6, 2.55, { glass: false, mat: IRON, h: 0.95 });
    ik.railing(10.9, 5.6, 10.9, 6.5, 2.55, { glass: false, mat: IRON, h: 0.95 });
    for (const [x, z] of [[11.0, 5.7], [12.5, 5.7]]) ik.box('wood', x - 0.07, 0, z - 0.07, x + 0.07, 2.35, z + 0.07, { color: '#4a301b', collide: true });
    ik.stairs(7.2, 6.55, 10.9, 7.85, 2.55, 4.73, '-x', { mat: 'wood', color: '#5a3c22', rail: 'left', railMat: IRON });
    for (let i = 0; i <= 8; i++) ik.tube(IRON, [10.85, 2.55, 6.55 + i * 0.16], [10.85, 3.6, 6.55 + i * 0.16], 0.012, 5);
    ik.tube(IRON, [10.85, 3.6, 6.55], [10.85, 3.6, 7.85], 0.02, 6); ik.tube(IRON, [10.85, 2.7, 6.55], [10.85, 2.7, 7.85], 0.02, 6);
    ik.solidBox(10.75, 6.5, 10.95, 7.9, 2.3, 4.0);
    ik.ceiling('paint', x0, z0, x1, 6.5, top, { color: '#8f8577' });
    ik.ceiling('paint', x0, 6.5, 7.2, z1, top, { color: '#8f8577' });
    ik.ceiling('paint', 10.95, 6.5, x1, z1, top, { color: '#8f8577' });
    ik.box('paint', 7.2, top, 6.5, 10.95, top + 4, 6.55, { color: '#5b544b' }); ik.box('paint', 7.2, top, 7.85, 10.95, top + 4, 7.9, { color: '#5b544b' });
    ik.ceiling('paint', 7.2, 6.5, 10.95, z1, top + 3.5, { color: '#2a2724' });
    for (const [a0, b0, a1, b1] of [[x0, z0, x0 + 0.04, z1], [x0, z0, x1, z0 + 0.04], [7.9, z1 - 0.04, x1, z1]]) ik.box('brick', a0, 0, b0, a1, 1.05, b1, { color: '#7a6450' });
    ik.box('wood', 7.0, 0, 3.4, 7.45, 0.46, 5.2, { color: '#5a3c22', collide: true });
    ik.geo('glow', new THREE.SphereGeometry(0.09, 10, 8), 9.8, top - 0.25, 3.0, { color: glowC('#ffd9a0', 4) });
    ik.tube('metal', [9.8, top, 3.0], [9.8, top - 0.16, 3.0], 0.02, 6);
    ik.text('', 11.8, 4.05, 7.79, { w: 0.9, h: 0.6, ry: PI, bg: '#5d4a2a', lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = '#e3c77a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Hh * 0.115}px Georgia, serif`; g.fillText('THE ALTGELD CHIMES', Wd / 2, Hh * 0.28);
      g.font = `500 ${Hh * 0.085}px Georgia, serif`; g.fillText('installed 1920', Wd / 2, Hh * 0.52); g.fillText('gift of the classes of 1914–1921', Wd / 2, Hh * 0.72);
      g.strokeStyle = '#e3c77a'; g.lineWidth = 4; g.strokeRect(8, 8, Wd - 16, Hh - 16);
    } });
    ik.spot('altgeld-tower', 11.6, 7.0, 'The chime tower stair', (g) => toast(g, 'Altgeld Chimes', 'The stair winds on up the tower to the bells. Chimesmasters only past the gate; the climb starts at the tower door outside, on the east side.'), { y: 2.55, r: 1.4 });
  });

  // ============================================================== 03: the gallery round the light well, lecture hall 314
  {
    const y = L3, top = HALL, GC = '#e8dcc0';
    F('wood', -8.9, 9.75, 8.0, pz0, y, '#7a5636', { thick: 0.3 });
    F('wood', -8.9, pz0, px0, pz1, y, '#7a5636', { thick: 0.3 });
    F('wood', px1, pz0, 8.0, pz1, y, '#7a5636', { thick: 0.3 });
    F('wood', -8.9, pz1, 8.0, 22.4, y, '#7a5636', { thick: 0.3 });
    for (const [a, b, c, d] of [[-8.9, 9.75, 8.0, pz0], [-8.9, pz1, 8.0, 22.4], [-8.9, pz0, px0, pz1], [px1, pz0, 8.0, pz1]]) ik.ceiling('paint', a, b, c, d, top, { color: '#b9ab86' });
    W('plaster', -8.9, 9.7, 8.0, 9.7, y, top, GC, [{ at: 6.9, w: 4.0, y0: y, y1: top }]);
    W('plaster', -8.95, 9.7, -8.95, 22.5, y, top, GC);
    W('plaster', 8.05, 9.7, 8.05, 22.5, y, top, GC);
    W('plaster', -8.9, 22.5, 8.0, 22.5, 6.2, 11.2, GC, [{ at: 8.3, w: 1.2, y0: 6.2, y1: y + 2.4 }]);
    // dim bookcases along the gallery's outer walls, globe lamps
    for (const [x, z, w, d] of [[-8.6, 15.7, 0.35, 5.0], [7.7, 15.7, 0.35, 5.0], [-5.0, 22.15, 5.0, 0.35], [4.6, 22.15, 4.4, 0.35], [-5.6, 10.05, 4.0, 0.35], [5.4, 10.05, 4.0, 0.35]]) ik.boxC('wood', x, y, z, w, 2.1, d, { color: '#3a2414' });
    for (const [x, z] of [[-7.4, 10.8], [7.1, 10.8], [-7.4, 20.9], [7.1, 20.9]]) ik.geo('glow', new THREE.SphereGeometry(0.18, 12, 8), x, top - 0.45, z, { color: glowC('#ffe2b0', 2.4) });
    door(-8.9, 15.0, 'z', 1, y, '313'); door(8.0, 15.0, 'z', -1, y, '321');
    sign(plaque('314'), 1.0, y + 1.6, 22.44, 0.36, 0.12, PI);
    ik.npc(-1.5, 21.3, { y, ry: PI, pose: 'stand', seed: 933, name: 'Student', say: ['Best view of the murals is from up here. Arcadia is the one over the door.', 'There used to be stained glass in that ceiling. They plastered it over in 1942.'] });
  }
  // ---- 314, the tiered lecture hall over the stacks
  {
    const x0 = -7.9, x1 = 7.5, z0 = 22.6, z1 = 39.3, ys = 6.2, yt = 8.6, top = 11.2;
    F('wood', x0, z0, -4.5, z1, ys, '#7a5636', { thick: 0.3 });
    ik.stairs(-4.5, z0, x1, z1, ys, yt, '+x', { mat: 'wood', color: '#8a6440', rail: false });
    ik.ceiling('paint', x0, z0, x1, z1, top, { color: '#ece6d6' });
    W('plaster', x0 - 0.1, z0, x0 - 0.1, z1 + 0.1, ys, top, '#e3dcc8', [0, 1, 2, 3].map(i => ({ at: 1.6 + i * 3.8, w: 1.5, y0: ys + 2.7, y1: ys + 4.3 })), { window: 'window' });
    W('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, ys, top, '#e3dcc8');
    W('plaster', x1 + 0.1, z0, x1 + 0.1, z1 + 0.1, ys, top, '#e3dcc8');
    ik.box('wood', x0 - 0.0, ys + 0.75, 25.2, x0 + 0.06, ys + 2.45, 36.8, { color: '#7a5a3a' });
    cplane(ik, chalkboard(11.4, 1.6, (g, Wd, Hh, f) => {
      const EQ = ['Let  a = b', 'a² = ab', 'a² − b² = ab − b²', '(a + b)(a − b) = b(a − b)', 'a + b = b', '2b = b,  so  2 = 1  ∎'], WHY = ['(given)', '(multiply by a)', '(subtract b²)', '(factor both sides)', '(divide by a − b)', '(because a = b)'], pw = Wd / 6;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k < 6; k++) {
        const cx = (k + 0.5) * pw;
        if (k) { g.strokeStyle = 'rgba(244,242,234,0.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(k * pw, Hh * 0.08); g.lineTo(k * pw, Hh * 0.8); g.stroke(); }
        g.fillStyle = '#ffe58a'; g.font = f(Hh * 0.12, 700); g.fillText('Step ' + (k + 1), cx, Hh * 0.13);
        g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.15, 600); g.fillText(EQ[k], cx, Hh * 0.42, pw * 0.9);
        g.fillStyle = '#9fd3ff'; g.font = f(Hh * 0.1); g.fillText(WHY[k], cx, Hh * 0.66, pw * 0.9);
      }
      g.fillStyle = '#ffb3b3'; g.font = f(Hh * 0.1, 600); g.textAlign = 'left'; g.fillText('MATH 347   Theorem: 1 = 2.   One of these steps is illegal. Walk up to it and circle it.', Wd * 0.01, Hh * 0.9, Wd * 0.98);
    }), x0 + 0.065, ys + 1.6, 31.0, 11.4, 1.6, { ry: PI / 2, name: 'chalkboard 314', rough: 0.9 });
    ik.box('wood', x0 + 0.06, ys + 0.76, 25.3, x0 + 0.16, ys + 0.8, 36.7, { color: '#6b4a2c' });
    ik.box('wood', -6.0, ys, 29.8, -5.2, ys + 1.1, 31.2, { color: '#6b4a2c', collide: true });
    ik.npc(-6.5, 23.9, { y: ys, ry: PI / 2, pose: 'stand', name: 'Lecturer', seed: 744, say: ['Theorem: one equals two. The proof is on the board. One step is illegal: walk up to it and circle it.', 'A hint: always check what you are dividing by.', 'If you can’t see the board from the back, sit closer. The back row is for napping.'] });
    // rows of fixed seats and writing desks on the tiers
    const run = x1 + 4.5, step = run / 14;
    for (let r = 0; r < 7; r++) {
      const xs = -4.5 + step * (2 * r + 1.5), h = ys + (yt - ys) * (2 * r + 2) / 14;
      ik.box('wood', xs - 0.75, h + 0.68, 24.0, xs - 0.35, h + 0.73, 38.0, { color: '#a77b4c' });
      ik.box('wood', xs - 0.4, h, 24.0, xs - 0.36, h + 0.68, 38.0, { color: '#6b4a2c' });
      ik.box('fabric', xs - 0.3, h + 0.42, 24.0, xs + 0.1, h + 0.48, 38.0, { color: '#7a2a2a' });
      ik.box('fabric', xs + 0.05, h + 0.42, 24.0, xs + 0.12, h + 0.95, 38.0, { color: '#7a2a2a' });
      ik.solidBox(xs - 0.75, 24.0, xs + 0.15, 38.0, h, h + 0.8);
    }
    for (const x of [-5.5, -1.0, 3.5]) for (const z of [25.5, 31, 36.5]) ik.lightPanel(x, top, z, 1.2, 1.2, { k: 2.6 });
    ik.light(-1.0, top - 1.0, 31.0, { color: '#f6f4ec', k: 8, dist: 18 });
    ik.spot('altgeld-314', 0.0, 23.6, 'Lecture hall 314', (g) => toast(g, 'Altgeld 314', 'A steep lecture hall over the old library stacks. The chalk dust never quite settles.'), { y: 7.1, r: 1.4 });
  }

  // ============================================================== things to do
  // The belfry (ring the chimes a note at a time, or open the Chime Hero songbook up here), the rolling ladder on the
  // gallery's west bookcase (three books; the third tells you how to knock on the basement door), the flawed proof on
  // the board in 314, the model collection on the east gallery.
  {
    const IN = ctx.interiors, FL = (k) => !!(IN && IN.flags[k]);
    const snd = (g, fn) => { try { const a = g && g.activities && g.activities.audio; if (a) fn(a); } catch { /* silent */ } };
    const give = (g, n, why) => { try { if (g.fun && g.fun.award) g.fun.award(n, why); } catch { /* no points */ } };
    const once = (g, key, n, why) => { if (!IN || IN.flags[key]) return false; IN.setFlag(key, true); give(g, n, why); return true; };
    const spotOf = (id) => ik.spots.find(q => q.id === id);
    // move the player to a local point on another level, through a quick fade
    const climb = (g, I2, x, y, z) => {
      const it = I2 && I2.inside && I2.inside.it; if (!it || I2.busy) return;
      const go = () => { const [wx, wz] = it.T([x, z]); const P = g.player; P.pos.set(wx, y, wz); P.vy = 0; P.speed = 0; it.coll.cur = y; };
      if (!I2.fadeTo) { go(); return; }
      I2.busy = true; I2.fadeTo(1).then(() => { go(); return I2.fadeTo(0); }).then(() => { I2.busy = false; }, () => { I2.busy = false; });
    };

    // ---- the belfry, over the tower room
    const YB = 12.6, bx0 = 6.6, bx1 = 13.9, bz0 = 0.7, bz1 = 7.9, BT = YB + 4.4, ST = '#8f8574';
    F('wood', bx0, bz0, bx1, bz1, YB, '#5a4630', { thick: 0.25 });
    ik.ceiling('paint', bx0, bz0, bx1, bz1, BT, { color: '#3a332b' });
    const louvre = { window: 'window' }, op = (L) => [{ at: (L - 3.4) / 2, w: 3.4, y0: YB + 1.05, y1: YB + 3.35 }];
    W('plaster', bx1 + 0.1, bz0 - 0.1, bx0 - 0.1, bz0 - 0.1, YB, BT, ST, op(7.5), louvre);
    W('plaster', bx0 - 0.1, bz1 + 0.1, bx1 + 0.1, bz1 + 0.1, YB, BT, ST, op(7.5), louvre);
    W('plaster', bx0 - 0.1, bz0 - 0.1, bx0 - 0.1, bz1 + 0.1, YB, BT, ST, op(7.4), louvre);
    W('plaster', bx1 + 0.1, bz1 + 0.1, bx1 + 0.1, bz0 - 0.1, YB, BT, ST, op(7.4), louvre);
    for (let k = 0; k < 8; k++) { const y = YB + 1.15 + k * 0.29;                                    // the louvre slats
      ik.box('wood', 8.5, y, bz0 - 0.02, 12.0, y + 0.05, bz0 + 0.16, { color: '#3d3024' }); ik.box('wood', 8.5, y, bz1 - 0.16, 12.0, y + 0.05, bz1 + 0.02, { color: '#3d3024' });
      ik.box('wood', bx0 - 0.02, y, 2.6, bx0 + 0.16, y + 0.05, 6.0, { color: '#3d3024' }); ik.box('wood', bx1 - 0.16, y, 2.6, bx1 + 0.02, y + 0.05, 6.0, { color: '#3d3024' }); }
    for (const z of [3.0, 5.4]) { ik.box('wood', bx0, YB + 2.95, z - 0.1, bx1, YB + 3.17, z + 0.1, { color: '#4a3420' }); for (const x of [bx0 + 0.12, bx1 - 0.12]) ik.box('wood', x - 0.1, YB, z - 0.1, x + 0.1, YB + 2.95, z + 0.1, { color: '#4a3420' }); }
    for (const x of [8.4, 10.25, 12.1]) ik.box('wood', x - 0.07, YB + 3.17, 2.9, x + 0.07, YB + 3.3, 5.5, { color: '#4a3420' });
    const bellG = new THREE.LatheGeometry([[0.001, 1.15], [0.25, 1.14], [0.45, 1.05], [0.55, 0.8], [0.6, 0.5], [0.72, 0.22], [1.0, 0.0], [0.93, -0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
    const bellM = new THREE.MeshStandardMaterial({ color: '#b08a4a', metalness: 0.75, roughness: 0.38, emissive: '#2a1c08', side: THREE.DoubleSide });
    const bells = [], BELLF = [392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 740.0, 784.0, 880.0, 987.8, 1046.5, 1174.7, 1318.5, 1480.0, 1568.0];
    for (let i = 0; i < 15; i++) {
      const r = 0.36 - i * 0.012, row = i % 2, x = 7.5 + (i >> 1) * 0.82 + row * 0.41, piv = new THREE.Group(); piv.position.set(x, YB + 2.95, row ? 5.4 : 3.0);
      const m = new THREE.Mesh(bellG, bellM); m.scale.setScalar(r); m.position.y = -0.1 - 1.15 * r; piv.add(m);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.07), bellM); yoke.position.y = -0.05; piv.add(yoke);
      ik.root.add(piv); bells.push({ piv, sw: 0, ph: 0 });
    }
    // the playing stand: a row of fifteen wooden pump handles
    ik.box('wood', 9.3, YB, 6.55, 11.2, YB + 0.95, 7.05, { color: '#5a3c22', collide: true });
    ik.box('wood', 9.25, YB + 0.95, 6.5, 11.25, YB + 1.0, 7.1, { color: '#3f2818' });
    for (let i = 0; i < 15; i++) { ik.box('wood', 9.38 + i * 0.123, YB + 1.0, 6.42, 9.44 + i * 0.123, YB + 1.05, 6.95, { color: i % 2 ? '#c9a35c' : '#8a5a2c' }); ik.tube('metal', [9.41 + i * 0.123, YB + 1.05, 6.9], [9.41 + i * 0.123, YB + 2.9, 6.3 - (i % 2) * 0.6], 0.004, 3); }
    ik.text('', 12.95, YB + 1.75, bz1 - 0.03, { w: 1.5, h: 0.55, ry: PI, bg: '#5d4a2a', lines: [''], px: 220, draw: (g, Wd, Hh) => {
      g.fillStyle = '#e3c77a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Hh * 0.2}px Georgia, serif`; g.fillText('THE ALTGELD CHIMES', Wd / 2, Hh * 0.24);
      g.font = `500 ${Hh * 0.13}px Georgia, serif`; g.fillText('Fifteen bells, 1920. One handle, one bell.', Wd / 2, Hh * 0.52); g.fillText('Chimesmasters: mind your head.', Wd / 2, Hh * 0.76);
      g.strokeStyle = '#e3c77a'; g.lineWidth = 4; g.strokeRect(8, 8, Wd - 16, Hh - 16);
    } });
    // the songbook stand and the hatch back down
    ik.tube('metal', [12.6, YB, 6.5], [12.6, YB + 1.05, 6.5], 0.02, 6); ik.cyl('metal', 12.6, YB, 6.5, 0.2, 0.22, 0.03, { seg: 12, color: '#2a2b2e' });
    ik.geo('wood', new THREE.BoxGeometry(0.6, 0.4, 0.03), 12.6, YB + 1.18, 6.5, { rx: 0.5, ry: PI, color: '#3f2818' });
    ik.geo('paint', new THREE.BoxGeometry(0.5, 0.32, 0.012), 12.6, YB + 1.19, 6.48, { rx: 0.5, ry: PI, color: '#f4ecd6' });
    ik.box('wood', 6.9, YB, 0.95, 8.1, YB + 0.06, 2.15, { color: '#2a1f15' }); ik.box('matte', 7.0, YB + 0.06, 1.05, 8.0, YB + 0.065, 2.05, { color: '#0d0b09' });
    for (const x of [7.15, 7.85]) ik.tube('wood', [x, YB, 1.1], [x, YB + 1.1, 1.1], 0.03, 6);
    const tower = spotOf('altgeld-tower');
    if (tower) { tower.label = 'Climb to the bells'; tower.onInteract = (g, s, I2) => { climb(g, I2, 8.6, YB, 2.4); setTimeout(() => toast(g, 'The belfry', 'Fifteen bells and a row of wooden handles. The Quad is a long way down. Ring one, or open the songbook.', 5200), 600); once(g, 'altgeld-belfry', 5, 'Climbed the Altgeld chime tower'); }; }
    ik.spot('altgeld-tower-down', 7.5, 1.9, 'Climb back down', (g, s, I2) => climb(g, I2, 11.9, L2 + 2.55, 6.7), { y: YB, r: 1.1 });
    const WEST = [9, 8, 7, 4, 7, 9, 8, 4, 7, 8, 9, 7, 9, 7, 8, 4], ROUNDS = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    let tune = 0, note = 0;
    ik.spot('altgeld-chimes', 10.25, 5.95, 'Ring the chimes', (g, s) => {
      const seq = tune ? ROUNDS : WEST, i = seq[note];
      snd(g, a => a.bell(BELLF[i], 0.5)); bells[i].sw = 1; bells[i].ph = 0;
      note++; s.label = `Ring the next bell (${note}/${seq.length})`;
      if (note === 1 && !tune) toast(g, 'Westminster Quarters', 'One press, one bell: sixteen notes in four phrases. The whole Quad can hear you, so no pressure.', 4200);
      if (note < seq.length) return;
      note = 0; s.label = 'Ring the chimes';
      if (!tune) { toast(g, 'Westminster Quarters', 'The sixteen notes the tower rings before the hour. Down on the Quad a few hundred people just checked the time, and it is wrong.', 6000); once(g, 'altgeld-chimes-rung', 10, 'Rang the Altgeld chimes by hand'); }
      else toast(g, 'Rounds', 'All fifteen bells, top to bottom, the way ringers warm up. The pigeons file a complaint.', 4600);
      tune = 1 - tune; for (const b of bells) { b.sw = Math.max(b.sw, 0.5); }
    }, { y: YB, r: 1.2 });
    let savedBell = null;
    ik.spot('altgeld-chimes-book', 12.6, 5.8, 'Open the songbook (Chime Hero)', (g, s, I2) => {
      const ch = g.fun && g.fun.chime, it = I2 && I2.inside && I2.inside.it;
      if (!ch || !ch.open || !it) { toast(g, 'Songbook', 'The songbook is out on loan. Ring the handles instead.'); return; }
      const [wx, wz] = it.T([10.4, 4.2]), [cx, cz] = it.T([10.4, 7.3]);
      if (!savedBell) savedBell = ch.bellPos; ch.bellPos = [wx, YB + 0.8, wz];
      ch.open(); if (ch.on && ch.cam) ch.cam.set(cx, YB + 1.55, cz); else { ch.bellPos = savedBell; savedBell = null; }
    }, { y: YB, r: 1.0 });
    const restoreBell = (g) => { const ch = g && g.fun && g.fun.chime; if (savedBell && ch && !ch.on) { ch.bellPos = savedBell; savedBell = null; } };
    if (IN && IN.on) IN.on('exit', () => restoreBell(ctx.game));

    // ---- the rolling ladder on the gallery's west bookcase
    const lz = [13.9, 15.7, 17.5];
    ik.shelf(-8.28, 15.7, 4.9, PI / 2, { y: L3, h: 2.1, d: 0.26, kind: 'books', frame: '#3a2414', levels: 5 });
    ik.tube('metal', [-8.1, L3 + 2.18, 13.2], [-8.1, L3 + 2.18, 18.2], 0.016, 6, { color: '#c9a24c' });
    const ladder = (() => {
      const gs = [], a = Math.atan2(0.5, 2.2), len = Math.hypot(0.5, 2.2);
      for (const dz of [-0.2, 0.2]) { const b = new THREE.BoxGeometry(0.045, len, 0.045); b.rotateZ(a); b.translate(-7.85, 1.1, dz); gs.push(b); }
      for (let k = 1; k <= 7; k++) { const f = k / 8, b = new THREE.BoxGeometry(0.03, 0.03, 0.4); b.translate(-7.6 - 0.5 * f, 2.2 * f, 0); gs.push(b); }
      for (const dz of [-0.2, 0.2]) { const w = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10); w.rotateX(PI / 2); w.translate(-7.6, 0.05, dz); gs.push(w); }
      const m = new THREE.Mesh(mergeGeometries(gs.map(q => q.toNonIndexed())), new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.6 }));
      m.position.set(0, L3, lz[0]); m.name = 'library-ladder'; ik.root.add(m); return m;
    })();
    const BOOKS = [
      ['A book from the top shelf', '"A Treatise on the Calculus of Finite Differences", 1860. Last stamped out in 1911. The fine by now is a number Altgeld has no symbol for.'],
      ['A book from the top shelf', '"Flatland". Somebody has pencilled in the margin: "A Square would find this ladder terrifying."'],
      ['A hollowed-out book', '"Advanced Dairy Topology", with a square cut out of the pages and a note inside: "Basement, the door at the end of the corridor. Knock like pi: three. Wait a breath. One. Wait a breath. Four."'],
    ];
    let station = 0, ride = null, lastW = null, lsp = null;
    ik.spot('altgeld-ladder', -7.3, lz[0], 'Ride the library ladder', (g) => {
      if (ride) return;
      const to = (station + 1) % 3; ride = { a: lz[station], b: lz[to], t: 0, to };
      for (let i = 0; i < 8; i++) setTimeout(() => snd(g, a => a.tick()), i * 150);
    }, { y: L3, r: 1.1 });

    // ---- the proof on the board in 314: six steps, one of them illegal
    const PZ = (k) => 36.7 - 0.95 - 1.9 * k, WRONG = ['Step 1 is only the assumption. Assumptions are allowed to be silly.', 'Multiplying both sides by a is legal, even when a is this boring.', 'Subtracting the same thing from both sides: fine.', 'A difference of squares on the left, a common factor on the right. Clean work.', '', 'Given step 5, step 6 follows. The damage was done earlier.'];
    const ring = new THREE.Mesh((() => { const r = new THREE.RingGeometry(0.86, 0.9, 48); r.scale(1, 0.36, 1); return r; })(), new THREE.MeshBasicMaterial({ color: '#ff6b5a', side: THREE.DoubleSide }));
    ring.position.set(-7.9 + 0.075, 6.2 + 1.6 + 0.13, PZ(4)); ring.rotation.y = PI / 2; ring.visible = FL('altgeld-proof'); ik.root.add(ring);
    for (let k = 0; k < 6; k++) ik.spot('altgeld-proof-' + (k + 1), -6.75, PZ(k), 'Circle step ' + (k + 1), (g) => {
      if (FL('altgeld-proof')) { toast(g, 'Theorem: 1 = 2', 'Already caught: step 5 divides by a − b, and a = b makes that zero.', 3600); return; }
      if (k !== 4) { snd(g, a => a.blip(180, 0.18, 'square', 0.06)); toast(g, 'Not that one', WRONG[k], 3800); return; }
      ring.visible = true; snd(g, a => a.success());
      toast(g, 'Q.E.D. (denied)', 'Step 5 divides both sides by a − b. But a = b, so that is dividing by zero, and after that you can prove anything. You circle it in red chalk. The lecturer nods.', 7000);
      once(g, 'altgeld-proof', 15, 'Found the flaw in the proof');
    }, { y: 6.2, r: 0.9 });

    // ---- the model collection, in cases along the east gallery
    const MODELS = [
      ['Trefoil knot', 'The simplest knot that is really knotted. It cannot be untied; mathematicians have checked. Your earbuds agree.'],
      ['Hyperboloid in thread', 'Every thread is perfectly straight, and the surface they make is curved. Cooling towers and this cabinet share a secret.'],
      ['Möbius band', 'One side, one edge. An ant could walk the whole thing and come back upside down, still late for class.'],
      ['Icosahedron in a dodecahedron', 'Twenty faces inside twelve. Each is the other turned inside out: they are duals, and they are inseparable.'],
      ['Pseudosphere', 'Constant negative curvature: a trumpet on which triangles come up short of 180 degrees. Plaster models like this have been shown to Altgeld students for over a century.'],
    ];
    const plaster = new THREE.MeshStandardMaterial({ color: '#ece5d2', roughness: 0.55, side: THREE.DoubleSide }), brass = new THREE.LineBasicMaterial({ color: '#d9b25a' });
    const mk3 = [
      () => new THREE.Mesh(new THREE.TorusKnotGeometry(0.105, 0.032, 72, 8, 2, 3), plaster),
      () => { const v = []; for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, b = a + 1.9; v.push(Math.cos(a) * 0.14, -0.17, Math.sin(a) * 0.14, Math.cos(b) * 0.14, 0.17, Math.sin(b) * 0.14); }
        for (let i = 0; i < 30; i++) for (const y of [-0.17, 0.17]) { const a = i / 30 * PI * 2, b = (i + 1) / 30 * PI * 2; v.push(Math.cos(a) * 0.14, y, Math.sin(a) * 0.14, Math.cos(b) * 0.14, y, Math.sin(b) * 0.14); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return new THREE.LineSegments(g, brass); },
      () => { const v = [], ix = [], n = 60; for (let i = 0; i <= n; i++) { const u = i / n * PI * 2; for (const s of [-0.055, 0.055]) { const r = 0.13 + s * Math.cos(u / 2); v.push(r * Math.cos(u), s * Math.sin(u / 2), r * Math.sin(u)); } }
        for (let i = 0; i < n; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, plaster); m.rotation.x = 0.5; return m; },
      () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.1), new THREE.MeshStandardMaterial({ color: '#ece5d2', roughness: 0.55, flatShading: true }))); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(0.155)), brass)); return g; },
      () => { const p = []; for (let i = 0; i <= 40; i++) { const u = -2.5 + 5 * i / 40; p.push(new THREE.Vector2(0.15 / Math.cosh(u) + 0.004, 0.085 * (u - Math.tanh(u)))); } return new THREE.Mesh(new THREE.LatheGeometry(p, 24), plaster); },
    ];
    const models = [];
    ik.solidBox(7.14, 13.3, 7.9, 18.1, L3, L3 + 1.9);
    MODELS.forEach(([name, text], k) => {
      const z = 13.7 + k, x = 7.33;
      ik.boxC('wood', x, L3, z, 0.38, 0.98, 0.62, { color: '#3a2414' }); ik.boxC('wood', x, L3 + 0.98, z, 0.42, 0.03, 0.66, { color: '#5a3c22' });
      ik.boxC('glass', x, L3 + 1.01, z, 0.36, 0.62, 0.6, {}); ik.boxC('wood', x, L3 + 1.63, z, 0.42, 0.03, 0.66, { color: '#5a3c22' });
      ik.box('metal', x - 0.2, L3 + 0.8, z - 0.14, x - 0.19, L3 + 0.88, z + 0.14, { color: '#c9a24c' });
      const m = mk3[k](); m.position.set(x, L3 + 1.32, z); ik.root.add(m); models.push({ m, v: 0 });
      ik.spot('altgeld-model-' + (k + 1), 6.72, z, 'Study the model', (g) => {
        models[k].v = 11; snd(g, a => a.blip(1200 + k * 160, 0.1, 'sine', 0.05)); toast(g, name, text, 6000);
        if (IN && !FL('altgeld-model-seen-' + k)) { IN.setFlag('altgeld-model-seen-' + k, true); if (MODELS.every((q, j) => FL('altgeld-model-seen-' + j))) setTimeout(() => { toast(g, 'Model student', 'All five models studied. Somewhere a topologist feels appreciated.', 4200); once(g, 'altgeld-models', 15, 'Studied the model collection'); }, 1500); }
      }, { y: L3, r: 0.62 });
    });
    ik.text('MATHEMATICAL MODELS', 7.5, L3 + 2.28, 15.7, { w: 2.6, h: 0.2, ry: -PI / 2, bg: '#3a2414', fg: '#e3c77a', px: 64, font: 'Georgia, serif' });

    ik.onUpdate((dt, t, g, it) => {
      if (!g || !it) return;
      for (const b of bells) if (b.sw > 0.002) { b.ph += dt; b.sw *= Math.exp(-dt * 0.9); b.piv.rotation.x = Math.sin(b.ph * 7.5) * 0.3 * b.sw; }
      restoreBell(g);
      for (const q of models) { q.v = 0.35 + (q.v - 0.35) * Math.exp(-dt * 1.3); q.m.rotation.y += q.v * dt; }
      if (it.spotsW !== lastW) { lastW = it.spotsW; lsp = it.spotsW.find(q => q.id === 'altgeld-ladder'); if (lsp && it.T) [lsp.x, lsp.z] = it.T([-7.3, ladder.position.z]); }
      if (ride) {
        ride.t = Math.min(1, ride.t + dt / (0.9 + Math.abs(ride.b - ride.a) * 0.35)); const e = ride.t * ride.t * (3 - 2 * ride.t), z = ride.a + (ride.b - ride.a) * e;
        ladder.position.z = z;
        const [wx, wz] = it.T([-7.3, z]); if (lsp) { lsp.x = wx; lsp.z = wz; }
        const P = g.player; if (Math.abs(P.pos.y - L3) < 0.6) { P.pos.x = wx; P.pos.z = wz; }
        if (ride.t >= 1) {
          station = ride.to; ride = null; const [bt2, bx] = BOOKS[(station + 2) % 3]; toast(g, bt2, bx, 8000); snd(g, a => a.thud());
          if (IN) { IN.setFlag('altgeld-book-' + station, true); if ([0, 1, 2].every(q => FL('altgeld-book-' + q))) once(g, 'altgeld-ladder', 15, 'Read the whole top shelf'); }
        }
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

  // ============================================================== atlas signs: pack, then lay the panels
  packAtlas();
  for (const f of later) f();

  // ============================================================== the secret Dairy Queen (only when revealed)
  function dairyQueen() {
    const x0 = -9.2, x1 = -1.6, z0 = 36.6, z1 = 43.0, top = B + 2.4, RED = '#c8102e', BLUE = '#1e4fa3';
    ik.floor('checker', x0, z0, x1, z1, B, { color: '#f0e7e4' });
    ik.ceiling('ceiling', x0, z0, x1, z1, top, {});
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, -5.6, z0 - 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', -3.6, z0 - 0.1, x1 + 0.1, z0 - 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    const band = (y0, y1, col) => { ik.box('paint', x0, y0, z0, x0 + 0.02, y1, z1, { color: col }); ik.box('paint', x1 - 0.02, y0, z0, x1, y1, z1, { color: col }); ik.box('paint', x0, y0, z1 - 0.02, x1, y1, z1, { color: col }); ik.box('paint', x0, y0, z0, -5.65, y1, z0 + 0.02, { color: col }); ik.box('paint', -3.55, y0, z0, x1, y1, z0 + 0.02, { color: col }); };
    band(B, B + 1.0, RED); band(B + 1.08, B + 1.2, BLUE);
    ik.counter(-5.0, 41.4, 5.0, 0, { y: B, body: 'paint', bodyColor: RED, top: 'plastic', topColor: '#f4f4f2', register: true });
    ik.box('paint', -7.5, B + 0.75, 41.06, -2.5, B + 0.86, 41.08, { color: BLUE });
    const sx = -4.2, sz = 42.55;
    ik.boxC('chrome', sx, B + 0.9, sz, 0.75, 0.95, 0.6, { color: '#d9dcde' });
    ik.boxC('metal', sx, B + 1.85, sz, 0.75, 0.06, 0.6, { color: '#3a3b3e' });
    for (const d of [-0.2, 0, 0.2]) { ik.cyl('chrome', sx + d, B + 1.25, sz - 0.33, 0.035, 0.05, 0.12, { color: '#cfd3d6', seg: 10 }); ik.tube('metal', [sx + d, B + 1.52, sz - 0.31], [sx + d, B + 1.7, sz - 0.45], 0.015, 5); }
    ik.box('glow', sx - 0.3, B + 1.55, sz - 0.305, sx + 0.3, B + 1.7, sz - 0.3, { color: glowC('#8fd0ff', 1.6) });
    ik.box('steel', sx - 0.35, B + 1.06, sz - 0.42, sx + 0.35, B + 1.08, sz - 0.25, {});
    ik.boxC('steel', -6.3, B + 1.08, 42.5, 0.35, 0.7, 0.35, { color: '#c9ccce' });
    ik.tube('chrome', [-6.3, B + 1.55, 42.38], [-6.3, B + 1.25, 42.38], 0.012, 6);
    ik.cyl('plastic', -6.3, B + 1.08, 42.38, 0.06, 0.07, 0.15, { color: '#f2f2f0', seg: 10 });
    ik.boxC('steel', -2.9, B + 1.05, 42.5, 0.6, 0.12, 0.4, { color: '#b9bdbf' });
    ik.box('matte', -3.15, B + 1.17, 42.35, -2.65, B + 1.18, 42.65, { color: '#3a1f12' });
    for (let i = 0; i < 4; i++) ik.cyl('plastic', -7.6 + i * 0.12, B + 1.06, 42.75, 0.045, 0.02, 0.12, { color: '#e9c48a', seg: 8 });
    ik.boxC('chrome', -7.1, B + 1.06, 42.75, 0.12, 0.5, 0.12, { color: '#c9ccce' });
    for (let i = 0; i < 6; i++) ik.cyl('plastic', -7.9 + (i % 3) * 0.1, B + 1.06 + Math.floor(i / 3) * 0.12, 42.5, 0.045, 0.04, 0.11, { color: i % 2 ? RED : '#ffffff', seg: 8 });
    { const fx = -8.45, fz = 41.4, fl = 1.4;
      ik.boxC('paint', fx, B, fz, 0.9, 0.85, fl, { color: '#f2f2f2', collide: true });
      ik.box('glow', fx - 0.4, B + 0.85, fz - fl / 2 + 0.05, fx + 0.4, B + 0.86, fz + fl / 2 - 0.05, { color: glowC('#cfeaff', 1.8) });
      ik.box('glass', fx - 0.42, B + 0.86, fz - fl / 2, fx + 0.42, B + 0.9, fz + fl / 2, {});
      for (let i = 0; i < 8; i++) ik.box('plastic', fx - 0.35 + (i % 2) * 0.38, B + 0.86, fz - 0.6 + Math.floor(i / 2) * 0.3, fx - 0.03 + (i % 2) * 0.38, B + 0.88, fz - 0.42 + Math.floor(i / 2) * 0.3, { color: i % 3 ? '#5a2a18' : '#e1c07a' }); }
    ik.fridge(-2.1, 37.6, 0.9, -PI / 2, { y: B });
    for (const [x, z] of [[-6.9, 38.0], [-2.8, 39.4]]) { ik.roundTable(x, z, 0.4, { y: B, top: 'plastic', topColor: '#f4f4f2', leg: 'chrome' }); ik.stool(x - 0.6, z, { y: B, h: 0.5, color: RED }); ik.stool(x + 0.6, z, { y: B, h: 0.5, color: BLUE }); }
    ik.text('', -5.0, B + 2.05, z1 - 0.03, { w: 1.1, h: 0.5, ry: PI, bg: null, glow: 1.25, lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = RED; g.beginPath(); g.ellipse(Wd / 2, Hh / 2, Wd * 0.47, Hh * 0.44, 0, 0, 7); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = Hh * 0.04; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 italic ${Hh * 0.55}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DQ', Wd / 2, Hh * 0.54);
    } });
    ik.text('', -6.85, B + 1.75, z1 - 0.03, { w: 2.0, h: 0.9, ry: PI, bg: '#ffffff', glow: 1.15, lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, Wd, Hh * 0.2); g.fillStyle = '#ffffff'; g.font = `900 ${Hh * 0.13}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BLIZZARD® TREATS', Wd / 2, Hh * 0.11);
      const it = [['Oreo® Cookie', '4.99'], ['Cookie Dough', '4.99'], ['M&M’s®', '4.99'], ['Reese’s®', '4.99'], ['Choco Brownie', '5.29'], ['π Cheesecake', '3.14']];
      g.font = `700 ${Hh * 0.085}px Arial, sans-serif`;
      it.forEach(([n, p], i) => { const y = Hh * (0.31 + i * 0.12); g.textAlign = 'left'; g.fillStyle = i === 5 ? RED : '#1b1b1b'; g.fillText(n, Wd * 0.06, y); g.textAlign = 'right'; g.fillStyle = RED; g.fillText(p, Wd * 0.94, y); });
    } });
    ik.text('', -3.15, B + 1.75, z1 - 0.03, { w: 2.0, h: 0.9, ry: PI, bg: '#ffffff', glow: 1.15, lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = RED; g.fillRect(0, 0, Wd, Hh * 0.2); g.fillStyle = '#ffffff'; g.font = `900 ${Hh * 0.13}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CONES & NOVELTIES', Wd / 2, Hh * 0.11);
      const it = [['Vanilla cone', '2.49'], ['Dipped cone', '2.99'], ['Twist cone', '2.49'], ['Dilly® Bar', '1.99'], ['Hot fudge sundae', '3.79'], ['Shake', '4.49']];
      g.font = `700 ${Hh * 0.085}px Arial, sans-serif`;
      it.forEach(([n, p], i) => { const y = Hh * (0.31 + i * 0.12); g.textAlign = 'left'; g.fillStyle = '#1b1b1b'; g.fillText(n, Wd * 0.06, y); g.textAlign = 'right'; g.fillStyle = BLUE; g.fillText(p, Wd * 0.94, y); });
    } });
    ik.text('', x1 - 0.045, B + 1.6, 40.2, { w: 0.6, h: 0.75, ry: -PI / 2, bg: '#f1ead8', lines: [''], draw: (g, Wd, Hh) => {
      g.fillStyle = '#1b1b1b'; g.font = `900 ${Hh * 0.055}px Georgia, serif`; g.textAlign = 'center'; g.fillText('THE DAILY ILLINI', Wd / 2, Hh * 0.08);
      g.fillRect(Wd * 0.05, Hh * 0.1, Wd * 0.9, 2);
      g.font = `700 ${Hh * 0.05}px Georgia, serif`; g.fillText('Pop-up Dairy Queen', Wd / 2, Hh * 0.18); g.fillText('at Altgeld Hall', Wd / 2, Hh * 0.24);
      g.font = `500 ${Hh * 0.035}px Georgia, serif`; g.fillText('April 22, 2024', Wd / 2, Hh * 0.3);
      g.fillStyle = '#a7a59c'; g.fillRect(Wd * 0.1, Hh * 0.34, Wd * 0.8, Hh * 0.28);
      g.fillStyle = '#6f6d66'; for (let i = 0; i < 9; i++) g.fillRect(Wd * 0.1, Hh * (0.67 + i * 0.033), Wd * (0.5 + (i % 3) * 0.13), 3);
    } });
    ik.box('wood', x1 - 0.04, B + 1.18, 39.85, x1, B + 2.02, 40.55, { color: '#2a2a2a' });
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshBasicMaterial({ transparent: true, map: (() => { const [c, g] = mk(256, 92); g.strokeStyle = '#ff2a3a'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeRect(10, 10, 236, 72); g.fillStyle = '#ff3b4b'; g.font = '900 54px "Arial Rounded MT Bold", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 128, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), color: new THREE.Color(2.2, 2.2, 2.2) }));
    neon.position.set(x0 + 0.03, B + 1.7, 38.6); neon.rotation.y = PI / 2; neon.userData.keep = true; ik.root.add(neon); ik.textMeshes.push(neon);
    ik.onUpdate((dt, t) => { const k = 2.0 + Math.sin(t * 50) * 0.08 + (Math.sin(t * 0.9) > 0.97 ? -1.2 : 0); neon.material.color.setScalar(k); });
    // the courtyard door from inside (the "mysterious basement door" in the west wall)
    ik.box('wood', x0, B, 38.7, x0 + 0.06, B + 2.05, 39.7, { color: '#3a2c22' });
    ik.box('glow', x0 + 0.065, B + 1.45, 38.95, x0 + 0.07, B + 1.85, 39.45, { color: glowC('#dfeaf5', 1.4) });
    ik.light(-5.2, top - 0.35, 39.8, { color: '#f2f6ff', k: 6, dist: 10 });
    for (const [x, z] of [[-7, 38.5], [-3.2, 38.5], [-5.1, 40.3]]) ik.lightPanel(x, top, z, 1.2, 0.6, { k: 3.0 });
    ik.npc(-5.0, 42.15, { y: B, ry: PI, pose: 'serve', name: 'DQ crew', seed: 999, say: ['Welcome to Dairy Queen. Yes, the one in Altgeld. No, you didn’t see us.', 'Blizzard? We flip it upside down. If it falls out, it’s free.', 'The π Cheesecake is 3.14. Obviously.'] });
    let order = 0;
    ik.spot('altgeld-dq', -5.0, 40.4, 'Order at the counter', (g) => {
      const O = ['One Blizzard, handed over upside down to prove it. It stays in the cup. The freezers hum.', 'One slice of π Cheesecake: $3.14, and they will not round it. You pay in exact change out of principle.', 'A dipped cone. The shell cracks the way a good proof does: all at once, and then it is obvious.'];
      toast(g, 'Dairy Queen (Altgeld basement)', O[order++ % O.length], 5200);
      const I2 = ctx.interiors; if (I2 && !I2.flags['altgeld-dq-order']) { I2.setFlag('altgeld-dq-order', true); try { g.fun.award(10, 'Ordered at the secret Dairy Queen'); } catch { /* no points */ } }
    }, { y: B, r: 1.6 });
    let told = false;
    ik.onUpdate((dt, t, g, it) => {
      if (told || !g || !g.player || !it || !it.T) return;
      const [wx, wz] = it.T([-5.4, 38.4]); const P = g.player.pos;
      if (P.y < -3 && Math.hypot(P.x - wx, P.z - wz) < 2.2) { told = true; toast(g, 'Dairy Queen', 'Freezers hum. Vanilla in the air. It was here all along.', 3800); }
    });
  }

  atlasPlanes(ik);
}
