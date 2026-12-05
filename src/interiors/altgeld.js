// Altgeld Hall, inside (1897 library, then the College of Law, home of Mathematics since 1955).
//
// What it models (local frame as in kit.js: origin = the north entrance arch on Green St's side of the Quad, +z runs
// south into the building, +x is east, the chime tower's side):
//  - The north entrance hall: mint-green walls over a marble wainscot, a dark green coffered ceiling with brown beams,
//    brass tulip chandeliers, and the Roman mosaic floor (cream tesserae on a green lattice, terracotta bands, roundels
//    with a yellow disc, a terracotta four-point star and a black trident). The grand marble stair rises straight
//    ahead to the library landing; beside it a plain stair drops to the basement.
//  - The landing outside Room 216 with more mosaic, the arched oak door with its fanlight and the gilt-on-wood
//    "MATHEMATICS LIBRARY" transom, the department directory board and the new-books case.
//  - The Mathematics Library, the showpiece: the square domed rotunda by Newton A. Wells (1897). Olive-green columns
//    with gilt capitals carry blind arcades whose archivolts and spandrels are covered in polychrome stencilling,
//    under a deep red frieze of gilt portrait medallions; above, the gallery with its iron balustrade and a triple
//    arcade on each side, the four lunette murals (north "Arcadia", south "The Sacred Wood of the Muses", west "The
//    Laboratory of Minerva", east "The Forge of Vulcan"), allegorical figures in the corners, and the ring of chief
//    justices' names (a relic of the Law years) round the oculus, plastered over since the stained glass came down in
//    1942. Round oak circulation desk just inside the door, a reading table with oak chairs, the brown leather sofa
//    under the new-journals rack, a portrait. The west arcade opens into the reading room: long oak tables with
//    bronze lamp bars, tall windows with honey-coloured blinds, white globe pendants under a beamed ceiling, journals.
//  - The math corridor down the east side and into the south wing: the Main Office (273, from the directory), a
//    classroom with chalkboards (Calc III on the board, of course), a faculty office with its own chalkboard, closed
//    offices and the Graduate Office (257).
//  - The base of the chime tower: plastered stone, a timber stair to a landing and the gated flight that keeps
//    climbing to the Altgeld Chimes (installed 1920).
//  - The BASEMENT (the one extra level): a long dim corridor of painted brick with steam pipes, valves and caged bulbs,
//    a mechanical room, storage, a steel steam-tunnel hatch, and at its end an unremarkable locked door... which, once
//    ctx.flags['altgeld-dq'] is set, opens onto the legend's secret Dairy Queen: red, white and blue, a soft-serve
//    machine, a dipping well, a glowing freezer, a Blizzard spindle and a menu board (the Illini Union Board ran a real
//    pop-up Dairy Queen on Altgeld's second floor on 22 April 2024, handing out Dilly Bars; the Daily Illini).
//    The room sits under the south wing right behind the real "mysterious basement door" on the courtyard side.
//
// Compromises: the real library is one storey up (Room 216); here the grand stair is a single flight of 9 steps so
// the library, corridor and offices share one main level, leaving the basement as the extra level. The gallery is
// seen but not walkable. Classroom and office numbers are left off (only the directory's are certain).
//
// Photo sources (Wikimedia Commons): "Front of Math Library (8712827404).jpg", "Front of Mathematics Library
// (8711698623).jpg", "Enterance to the Mathematics Library (8711708165).jpg", "Looking into the Math Library
// (8711708491).jpg", "Ceiling Mural in the Mathematics Library (11056031313).jpg", "Desk and Entrance in the Mathematics
// Library (11055955946).jpg", "Stuidents Studying in the Mathematics Library (11055987884).jpg", "Tile Floor Outside
// Mathematics Library (8712826594).jpg", "Altgeld Entry Way.JPG", "Altgeld Bell Tower.JPG". Text: Wikipedia "Altgeld
// Hall" (mural titles and positions, Dairy Queen legend), EverGreene "Altgeld Hall" (Wells's stencilling and four
// lunettes), LAS news "Recreating a lost masterpiece" (dome plastered over in 1942), math.illinois.edu "History of
// Altgeld Hall" (chimes 1920), Daily Illini 2024-04-22 (the pop-up Dairy Queen).
//
// Mission hooks (spots): 'altgeld-dq-door' (the locked basement door, visible), 'altgeld-dq' (the counter; only built
// when ctx.flags['altgeld-dq']), 'altgeld-library' (flavour), 'altgeld-tunnel' (hidden: the steam-tunnel hatch;
// shown once the flag 'spot:altgeld-tunnel' is set), 'altgeld-tower' (flavour: the gated tower stair).
import * as THREE from 'three';

export const meta = { id: 'altgeld', name: 'Altgeld Hall', osm: 'w220347991', doors: [{ at: [-100.9, -245.2] }] };

const H = 1.53;            // the main (library) level: nine risers up from the entrance hall
const B = -3.06;           // the basement: eighteen risers down
const HALL_TOP = 6.4;      // the entrance hall's coffered ceiling
const ROT = { x0: -5.5, x1: 5.5, z0: 10.8, z1: 21.8 };   // the rotunda (inner faces)
const RTOP = 13.4;         // rotunda: painted ceiling above the main level

function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const glowC = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// A plane carrying a canvas (or a texture shared between planes). o: ry, rx (floor -PI/2, ceiling PI/2), cut (alpha
// holes, alpha-tested so it sorts like a wall), glow (unlit), rough
function cplane(ik, src, x, y, z, w, h, o = {}) {
  let tex = src;
  if (!(src && src.isTexture)) { tex = new THREE.CanvasTexture(src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; }
  const mat = o.glow ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow), alphaTest: o.cut ? 0.5 : 0 })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.8, alphaTest: o.cut ? 0.5 : 0 });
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
function lowerBand(door) {
  const W = 2048, Hh = 512, s = W / 11, [c, g] = mk(W, Hh), P = patterns(g);
  const V = (v) => Hh - v * s;
  g.fillStyle = P.olive; g.fillRect(0, 0, W, Hh);
  // frieze
  g.fillStyle = '#7a2a21'; g.fillRect(0, V(2.5), W, (2.5 - 1.78) * s);
  g.fillStyle = '#d4b04f'; g.fillRect(0, V(2.55), W, 0.05 * s); g.fillRect(0, V(1.78), W, 0.04 * s);
  for (let k = 0; k <= 5; k++) rosette(g, k * 2.2 * s, V(2.14), 0.2 * s);
  for (let k = 0; k < 5; k++) medallion(g, (1.1 + 2.2 * k) * s, V(2.14), 0.3 * s, 17 + k * 31 + (door ? 7 : 0));
  // cornice with dentils
  g.fillStyle = '#4b5a36'; g.fillRect(0, 0, W, V(2.55)); g.fillStyle = '#d4b04f'; for (let x = 0; x < W; x += 14) g.fillRect(x, V(2.66), 7, 0.06 * s);
  g.fillStyle = '#2f3a24'; g.fillRect(0, V(2.75) , W, 0.03 * s);
  // archivolts
  for (let k = 0; k < 5; k++) archivolt(g, (1.1 + 2.2 * k) * s, Hh, 0.92 * s, 1.12 * s);
  // holes
  g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 5; k++) { g.beginPath(); g.arc((1.1 + 2.2 * k) * s, Hh, 0.92 * s, Math.PI, 2 * Math.PI); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  if (door) {   // the library door's oak fanlight
    const cx = 5.5 * s;
    g.fillStyle = '#6b3f1f'; g.beginPath(); g.arc(cx, Hh, 0.92 * s, Math.PI, 2 * Math.PI); g.fill();
    const gr = g.createRadialGradient(cx, Hh, 0, cx, Hh, 0.78 * s); gr.addColorStop(0, '#f1e2b8'); gr.addColorStop(1, '#a99877');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, Hh, 0.78 * s, Math.PI, 2 * Math.PI); g.fill();
    g.strokeStyle = '#6b3f1f'; g.lineWidth = 5; for (let i = 1; i < 4; i++) { const a = Math.PI + Math.PI * i / 4; g.beginPath(); g.moveTo(cx, Hh); g.lineTo(cx + Math.cos(a) * 0.8 * s, Hh + Math.sin(a) * 0.8 * s); g.stroke(); }
  }
  return c;
}

// the upper wall of a rotunda side: the gallery's iron balustrade and triple arcade, stencilled pilasters, a lunette
// mural (kind) with corner figures. 11 m x 7.2 m.
function upperWall(kind, seed) {
  const W = 1024, Hh = 670, s = W / 11, [c, g] = mk(W, Hh), P = patterns(g), R = rng(seed);
  const V = (v) => Hh - v * s, U = (u) => u * s;
  g.fillStyle = P.ochre; g.fillRect(0, 0, W, Hh);
  // pilaster panels either side of the gallery arcade, blue and red diamonds
  g.fillStyle = P.blue; g.fillRect(0, V(3.4), U(1.6), 3.4 * s); g.fillRect(U(9.4), V(3.4), U(1.6), 3.4 * s);
  g.strokeStyle = '#d4b04f'; g.lineWidth = 4; g.strokeRect(U(0.15), V(3.3), U(1.3), 3.2 * s); g.strokeRect(U(9.55), V(3.3), U(1.3), 3.2 * s);
  // band under the lunette
  g.fillStyle = '#7a2a21'; g.fillRect(0, V(3.62), W, 0.22 * s); g.fillStyle = '#d4b04f'; g.fillRect(0, V(3.64), W, 0.03 * s); g.fillRect(0, V(3.42), W, 0.03 * s);
  // gallery arcade: 3 arches centred 3.0, 5.5, 8.0 m, spring 2.0 m, radius 1.12
  const ac = [3.0, 5.5, 8.0], rs = 1.12, sp = 2.0;
  for (const u of ac) archivolt(g, U(u), V(sp), (rs) * s, (rs + 0.26) * s, ['#3c5677', '#c9a44a', '#a2392b']);
  g.globalCompositeOperation = 'destination-out';
  for (const u of ac) { g.beginPath(); g.moveTo(U(u - rs), V(0)); g.lineTo(U(u - rs), V(sp)); g.arc(U(u), V(sp), rs * s, Math.PI, 2 * Math.PI); g.lineTo(U(u + rs), V(0)); g.closePath(); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  // gallery columns (grey-cream shafts, gilt capitals)
  for (const u of [1.75, 4.25, 6.75, 9.25]) {
    g.fillStyle = '#d8d2bf'; g.fillRect(U(u - 0.11), V(sp - 0.25), 0.22 * s, (sp - 0.25) * s);
    g.fillStyle = '#b08d45'; g.beginPath(); g.moveTo(U(u - 0.12), V(sp - 0.25)); g.lineTo(U(u + 0.12), V(sp - 0.25)); g.lineTo(U(u + 0.24), V(sp)); g.lineTo(U(u - 0.24), V(sp)); g.fill();
    g.fillStyle = '#8f8a78'; g.fillRect(U(u - 0.15), V(0.12), 0.3 * s, 0.12 * s);
  }
  // iron balustrade across the gallery front
  g.strokeStyle = '#2a2522'; g.fillStyle = '#2a2522';
  g.fillRect(0, V(0.98), W, 0.06 * s); g.fillRect(0, V(0.1), W, 0.08 * s);
  g.lineWidth = 2.2;
  for (let u = 1.6; u < 9.4; u += 0.32) {
    g.beginPath(); g.moveTo(U(u), V(0.1)); g.lineTo(U(u), V(0.95)); g.stroke();
    g.beginPath(); g.arc(U(u + 0.16), V(0.55), 0.1 * s, 0, 7); g.stroke();
    g.beginPath(); g.arc(U(u + 0.16), V(0.78), 0.05 * s, 0, 7); g.stroke();
  }
  // the lunette: border then the mural inside
  const cx = U(5.5), cy = V(3.66), r0 = 3.32 * s, r1 = 3.54 * s;
  archivolt(g, cx, cy, r0, r1, ['#55703f', '#c9a44a', '#9c3b2b']);
  g.save(); g.beginPath(); g.arc(cx, cy, r0, Math.PI, 2 * Math.PI); g.closePath(); g.clip();
  mural(g, kind, cx - r0, cy - r0, 2 * r0, r0, R);
  g.restore();
  // corner figures (allegories in white robes) on pale grounds
  for (const sd of [-1, 1]) {
    const fx = sd < 0 ? U(0.85) : U(10.15), fy = V(5.3);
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
function domeCeiling() {
  const N = 1024, [c, g] = mk(N, N), P = patterns(g), R = rng(7);
  g.fillStyle = P.olive; g.fillRect(0, 0, N, N);
  const cx = N / 2, cy = N / 2;
  for (const [x, y] of [[0, 0], [N, 0], [0, N], [N, N]]) {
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
export function build(ik, ctx) {
  const flags = (ctx && ctx.flags) || {};
  const dq = !!flags['altgeld-dq'];
  const toast = (g, t, s, ms = 4600) => { if (g && g.hud) g.hud.toast(t, s, ms); };
  ik.ambient = { sky: '#fff2de', ground: '#5d5242', k: 0.5, env: 0.45 };
  ik.keyK = 0.55;

  const IRON = { preset: 'metal', color: '#2c2a27' };
  const MINT = '#a9cdb5', CREAM = '#e7ddbd', MARB = '#cfc3b2', OAK = '#8a5a32', DOAK = '#5e3a1e', OLIVE = '#7b8b58', GILT = '#b08a3e';

  // ============================================================== entrance hall (y = 0) and the grand stair
  ik.entrance({ w: 2.4, h: 3.3, frame: 'wood', frameColor: DOAK, door: 'wood', mat: '#3a2f28' });
  // south (entrance) wall with the two windows of the pavilion
  ik.wall('plaster', 5.3, -0.125, -5.8, -0.125, 0, HALL_TOP, { thick: 0.25, color: MINT, window: 'window', openings: [
    { at: 1.3, w: 1.0, y0: 1.9, y1: 4.1 }, { at: 4.1, w: 2.4, y0: 0, y1: 3.3 }, { at: 8.75, w: 1.2, y0: 2.0, y1: 4.6 }] });
  ik.wall('plaster', -5.7, 0, -5.7, 10.7, 0, HALL_TOP, { color: MINT });                                  // west
  ik.wall('plaster', 5.3, 0, 5.3, 8.6, 0, HALL_TOP, { color: MINT, openings: [{ at: 2.4, w: 1.2, y1: 2.45 }] });   // east, door to the tower
  ik.wall('plaster', 5.3, 8.6, 5.3, 10.7, H + 3.6, HALL_TOP, { color: MINT });                           // lintel over the corridor mouth
  ik.wall('plaster', 5.2, 8.7, 8.4, 8.7, H, H + 3.6, { color: MINT });                                    // landing extension, north side
  // floors: the mosaic hall, the strip in front of the basement stair, the raised landing
  ik.floorZone([[-3.6, 0], [5.3, 0], [5.3, 5.9], [-3.6, 5.9]], 0);
  ik.floor('marble', -5.7, 0, -3.6, 1.0, 0, { color: MARB });
  const hallMos = mosaic(8.9, 5.9, [[3.6, 3.0, 1.35], [1.0, 3.2, 0.62], [6.9, 3.0, 0.8]]);
  cplane(ik, hallMos, (-3.6 + 5.3) / 2, 0.006, 2.95, 8.9, 5.9, { rx: -Math.PI / 2, name: 'mosaic hall', rough: 0.45 });
  // the landing: solid marble platforms either side of the stair and across its head
  const plat = (x0, z0, x1, z1) => { ik.box('marble', x0, 0, z0, x1, H, z1, { color: '#d9d1c4', skip: 't', collide: [0, H] }); ik.floorZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H); };
  plat(-5.6, 5.9, -2.2, 10.6); plat(2.2, 5.9, 5.3, 10.6); plat(-2.2, 8.6, 2.2, 10.6); plat(5.3, 8.6, 8.3, 10.8);
  ik.floor('terrazzo', -5.6, 5.9, -2.2, 8.6, H, { color: '#d9cdb3', walk: false });
  ik.floor('terrazzo', 2.2, 5.9, 5.3, 8.6, H, { color: '#d9cdb3', walk: false });
  ik.floor('terrazzo', 5.3, 8.6, 8.3, 10.8, H, { color: '#d9cdb3', walk: false });
  const landMos = mosaic(11.2, 2.0, [[5.6, 1.0, 0.82], [2.3, 1.0, 0.6], [8.9, 1.0, 0.6]], 150);
  cplane(ik, landMos, 0, H + 0.006, 9.6, 11.2, 2.0, { rx: -Math.PI / 2, name: 'mosaic landing', rough: 0.45 });
  ik.stairs(-2.2, 5.9, 2.2, 8.6, 0, H, '+z', { mat: 'marble', color: '#ddd6ca', rail: false });
  // cast-iron nosings
  for (let i = 0; i < 9; i++) ik.box('metal', -2.2, (i + 1) * H / 9 - 0.03, 5.9 + 2.7 * i / 9 - 0.01, 2.2, (i + 1) * H / 9 - 0.005, 5.9 + 2.7 * i / 9 + 0.03, { color: '#2c2a27' });
  // marble parapets: the stair's sides and the landing's front
  const parapet = (x0, z0, x1, z1) => ik.box('marble', x0, H, z0, x1, H + 0.95, z1, { color: '#d3c8b7', collide: [H - 0.3, H + 0.95] });
  parapet(-2.4, 5.9, -2.2, 8.6); parapet(2.2, 5.9, 2.4, 8.6); parapet(-3.6, 5.9, -2.2, 6.1); parapet(2.2, 5.9, 5.3, 6.1);
  for (const x of [-2.3, 2.3]) { ik.box('marble', x - 0.17, 0, 5.75, x + 0.17, H + 1.2, 6.1, { color: '#cbbfae', collide: true }); ik.geo('marble', new THREE.SphereGeometry(0.16, 12, 8), x, H + 1.32, 5.92, { color: '#cbbfae' }); }   // newels
  // the landing's front over the basement stairwell gets an iron rail instead
  ik.railing(-5.6, 6.0, -3.6, 6.0, H, { glass: false, mat: IRON, h: 0.95 });
  // marble wainscot and a dark base around the hall
  const wains = (x0, z0, x1, z1, y = 0, hh = 1.15) => ik.box('marble', x0, y, z0, x1, y + hh, z1, { color: '#cdbfab' });
  wains(-5.6, 1.0, -5.56, 5.9, 0); wains(5.16, 0.1, 5.2, 2.4, 0); wains(5.16, 3.6, 5.2, 8.6, 0); wains(-5.6, 0.0, -1.2, 0.04); wains(1.2, 0.0, 5.2, 0.04);
  wains(-5.6, 5.9, -5.56, 10.6, H); wains(5.16, 6.1, 5.2, 8.6, H); wains(-5.6, 10.56, -1.05, 10.6, H); wains(1.05, 10.56, 5.3, 10.6, H);
  // coffered dark green ceiling with brown beams, and the brass tulip chandeliers
  ik.ceiling('paint', -5.7, 0, 5.3, 10.7, HALL_TOP, { color: '#3d5a49' });
  for (let x = -5.7; x <= 5.31; x += 1.83) ik.box('wood', x - 0.12, HALL_TOP - 0.32, 0, x + 0.12, HALL_TOP, 10.7, { color: '#5a3b22' });
  for (let z = 0; z <= 10.71; z += 1.78) ik.box('wood', -5.7, HALL_TOP - 0.32, z - 0.12, 5.3, HALL_TOP, z + 0.12, { color: '#5a3b22' });
  ik.box('wood', -5.7, HALL_TOP - 0.62, 0.05, 5.3, HALL_TOP - 0.32, 0.25, { color: '#6b4a2c' });
  const chandelier = (x, y, z) => {
    ik.tube('metal', [x, HALL_TOP - 0.3, z], [x, y + 0.15, z], 0.012, 6);
    ik.geo('metal', new THREE.SphereGeometry(0.09, 10, 8), x, y + 0.1, z, { color: GILT });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4, ax = x + Math.cos(a) * 0.42, az = z + Math.sin(a) * 0.42;
      ik.tube('metal', [x, y + 0.1, z], [ax, y + 0.05, az], 0.012, 5);
      ik.geo('glow', new THREE.CylinderGeometry(0.075, 0.035, 0.13, 10, 1), ax, y - 0.02, az, { color: glowC('#ffe0a8', 3.2) });
    }
  };
  chandelier(0, 4.6, 3.0); chandelier(0, H + 3.4, 9.4);
  ik.light(0, 4.4, 3.8, { color: '#ffe4bd', k: 7, dist: 13 });
  // notices: the department directory (as photographed) and the new-books case
  ik.text('', -2.7, H + 1.85, 10.585, { w: 0.8, h: 0.72, ry: Math.PI, bg: '#4a1f1c', lines: [''], draw: (g, W, Hh) => {
    g.fillStyle = '#efe6d6'; g.textBaseline = 'middle';
    g.font = `700 ${Hh * 0.07}px system-ui, Helvetica, sans-serif`; g.textAlign = 'left'; g.fillText('DEPARTMENT OF MATHEMATICS', W * 0.07, Hh * 0.1);
    [['Business Office', '321'], ['Graduate Office', '257'], ['Main Office', '273'], ['Mathematics Library', '216'], ['Post Office (West Entrance)', 'M-179'], ['Undergraduate Office', '313']].forEach(([n, r], i) => {
      g.font = `500 ${Hh * 0.062}px system-ui, Helvetica, sans-serif`; g.textAlign = 'left'; g.fillText(n, W * 0.08, Hh * (0.25 + i * 0.13)); g.textAlign = 'right'; g.fillText(r, W * 0.93, Hh * (0.25 + i * 0.13));
    });
  } });
  ik.box('wood', 1.75, H + 1.15, 10.5, 3.65, H + 2.35, 10.6, { color: '#6b3f1f' });
  ik.text('', 2.7, H + 1.75, 10.49, { w: 1.7, h: 1.05, ry: Math.PI, bg: '#233428', lines: [''], draw: (g, W, Hh) => {
    const R = rng(5), cols = ['#c8392b', '#e8d27a', '#2d5b8a', '#f2efe6', '#7a3f7a', '#3f7a4a'];
    for (let i = 0; i < 9; i++) { const x = W * (0.05 + (i % 5) * 0.19), y = Hh * (0.08 + Math.floor(i / 5) * 0.48); g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(x, y, W * 0.15, Hh * 0.38); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + W * 0.02, y + Hh * 0.05, W * 0.1, Hh * 0.04); }
    g.fillStyle = '#9fc3e8'; g.fillRect(W * 0.43, Hh * 0.56, W * 0.14, Hh * 0.32); g.fillStyle = '#13294b'; g.font = `700 ${Hh * 0.07}px system-ui`; g.textAlign = 'center'; g.fillText('New Books', W * 0.5, Hh * 0.66); g.fillText('in the', W * 0.5, Hh * 0.74); g.fillText('Math Library', W * 0.5, Hh * 0.82);
  } });
  ik.bin(4.6, 10.2, { y: H, color: '#7d8c86' });
  ik.box('plaster', -5.6, H, 10.58, -1.18, HALL_TOP, 10.6, { color: MINT }); ik.box('plaster', 1.18, H, 10.58, 5.3, HALL_TOP, 10.6, { color: MINT });
  ik.box('plaster', -1.18, H + 4.64, 10.58, 1.18, HALL_TOP, 10.6, { color: MINT });

  // ============================================================== the Mathematics Library door (Room 216)
  {
    const z = 10.7, y = H;
    ik.box('wood', -1.18, y, z - 0.2, -1.0, y + 3.45, z + 0.12, { color: OAK });
    ik.box('wood', 1.0, y, z - 0.2, 1.18, y + 3.45, z + 0.12, { color: OAK });
    ik.box('wood', -1.18, y + 3.0, z - 0.2, 1.18, y + 3.45, z + 0.12, { color: OAK });
    // the arched head and fanlight on the landing side
    const ring = new THREE.RingGeometry(0.86, 1.18, 24, 1, 0, Math.PI);
    ik.geo('wood', ring, 0, y + 3.45, z - 0.205, { ry: Math.PI, color: OAK });
    ik.geo('glow', new THREE.CircleGeometry(0.86, 24, 0, Math.PI), 0, y + 3.45, z - 0.2, { ry: Math.PI, color: glowC('#f4dfae', 1.15) });
    ik.text('MATHEMATICS LIBRARY', 0, y + 3.22, z - 0.215, { w: 2.0, h: 0.4, ry: Math.PI, bg: '#7a4a26', fg: '#15100c', font: '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', weight: 800, size: 0.55 });
    // the two glazed oak leaves, folded back into the library
    for (const sd of [-1, 1]) {
      const hx = sd * 0.98;
      ik.box('wood', hx - 0.03, y, z + 0.12, hx + 0.03, y + 2.95, z + 1.08, { color: OAK });
      ik.box('glass', hx - 0.035, y + 0.85, z + 0.25, hx + 0.035, y + 2.7, z + 0.95, {});
      ik.box('metal', hx - sd * 0.05, y + 0.95, z + 0.9, hx - sd * 0.03, y + 1.25, z + 0.98, { color: '#b07a3a' });
    }
  }

  // ============================================================== the rotunda
  const { x0: rx0, x1: rx1, z0: rz0, z1: rz1 } = ROT, rcx = (rx0 + rx1) / 2, rcz = (rz0 + rz1) / 2;
  ik.floor('tile', rx0, rz0, rx1, rz1, H, { color: '#c3b8a4' });
  // walls to the gallery level: north (library door), south (blind), east (blind; the corridor is behind), west (open
  // to the reading room in four bays)
  const bayOpen = (n0, n1) => { const o = []; for (let k = n0; k <= n1; k++) o.push({ at: 0.1 + 1.1 + 2.2 * k - 0.94, w: 1.88, y0: 0, y1: H + 4.38 }); return o; };
  ik.wall('plaster', rx0 - 0.1, rz0 - 0.1, rx1 + 0.1, rz0 - 0.1, H, H + 6.2, { color: CREAM, openings: [{ at: 4.6, w: 2.0, y0: 0, y1: H + 3.0 }] });
  ik.wall('plaster', rx1 + 0.1, rz1 + 0.1, rx0 - 0.1, rz1 + 0.1, H, H + 6.2, { color: CREAM });
  ik.wall('plaster', rx1 + 0.1, rz0 - 0.1, rx1 + 0.1, rz1 + 0.1, H, H + 6.2, { color: CREAM });
  ik.wall('plaster', rx0 - 0.1, rz0 - 0.1, rx0 - 0.1, rz1 + 0.1, H, H + 6.2, { color: CREAM, openings: bayOpen(0, 3) });
  // the gallery: recessed behind the upper arcades (floor, back wall, ceiling), then the walls up to the painted ceiling
  const gy0 = H + 6.2, gy1 = H + 9.5, gd = 1.5;
  const sides = [
    { k: 'n', u0: [rx1, rz0], dir: [-1, 0], n: [0, 1], ry: 0, kind: 'arcadia' },
    { k: 's', u0: [rx0, rz1], dir: [1, 0], n: [0, -1], ry: Math.PI, kind: 'muses' },
    { k: 'e', u0: [rx1, rz1], dir: [0, -1], n: [-1, 0], ry: -Math.PI / 2, kind: 'vulcan' },
    { k: 'w', u0: [rx0, rz0], dir: [0, 1], n: [1, 0], ry: Math.PI / 2, kind: 'minerva' },
  ];
  // shared lower band textures: the north side carries the door's fanlight
  const lowN = lowerBand(true), lowO = lowerBand(false);
  let lowOTex = null;
  sides.forEach((S, i) => {
    const P = (u, off = 0) => [S.u0[0] + S.dir[0] * u + S.n[0] * off, S.u0[1] + S.dir[1] * u + S.n[1] * off];
    const [mx, mz] = P(5.5, 0.012);
    // lower band
    const lb = cplane(ik, S.k === 'n' ? lowN : (lowOTex || lowO), mx, H + 3.45 + 1.375, mz, 11, 2.75, { ry: S.ry, cut: true, name: 'band ' + S.k });
    if (S.k !== 'n' && !lowOTex) lowOTex = lb.tex;
    // upper wall with the lunette
    cplane(ik, upperWall(S.kind, 101 + i * 17), ...((p) => [p[0], H + 6.2 + 3.6, p[1]])(P(5.5, 0.012)), 11, 7.2, { ry: S.ry, cut: true, name: 'lunette ' + S.kind });
    // gallery recess behind
    const [ax, az] = P(1.4, 0), [bx, bz] = P(9.6, 0), [cx2, cz2] = P(1.4, -gd), [dx, dz] = P(9.6, -gd);
    const xs = [ax, bx, cx2, dx], zs = [az, bz, cz2, dz];
    const X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs);
    ik.box('wood', X0, gy0 - 0.25, Z0, X1, gy0, Z1, { color: '#6a4a2e' });
    ik.box('paint', X0, gy1, Z0, X1, gy1 + 0.1, Z1, { color: '#b9ab86' });
    const [bkx, bkz] = P(5.5, -gd - 0.05);
    if (S.dir[0]) ik.box('plaster', X0, gy0, bkz - 0.05, X1, gy1, bkz + 0.05, { color: '#c8b98f' });
    else ik.box('plaster', bkx - 0.05, gy0, Z0, bkx + 0.05, gy1, Z1, { color: '#c8b98f' });
    // dim bookcases in the gallery
    for (const u of [2.4, 4.4, 6.6, 8.6]) { const [qx, qz] = P(u, -gd + 0.25); ik.boxC('wood', qx, gy0, qz, S.dir[0] ? 1.4 : 0.35, 2.0, S.dir[0] ? 0.35 : 1.4, { color: '#3a2414' }); }
    const [lx, lz] = P(5.5, -gd * 0.5); ik.geo('glow', new THREE.SphereGeometry(0.16, 12, 8), lx, gy1 - 0.35, lz, { color: glowC('#ffe2b0', 2.4) });
    // face walls beside and above the gallery (behind the opaque canvas)
    const fw = (u0, u1, y0, y1) => { const [p0x, p0z] = P(u0, -0.1), [p1x, p1z] = P(u1, -0.1); ik.wall('plaster', p0x, p0z, p1x, p1z, y0, y1, { color: CREAM, collide: false }); };
    fw(-0.1, 1.4, gy0, gy1); fw(9.6, 11.1, gy0, gy1); fw(-0.1, 11.1, gy1, H + RTOP);
    // cornice ledge at the gallery floor
    const [e0x, e0z] = P(0, 0), [e1x, e1z] = P(11, 0.28);
    ik.box('wood', Math.min(e0x, e1x), gy0 - 0.12, Math.min(e0z, e1z), Math.max(e0x, e1x), gy0 + 0.06, Math.max(e0z, e1z), { color: '#5c4a2a' });
    // engaged columns: olive shafts, gilt capitals, at every pier
    for (let k = 0; k <= 5; k++) {
      if (k === 0) continue;                       // corners are placed once, by the side that ends there
      const [cx3, cz3] = P(2.2 * k, k === 5 ? 0.2 : 0.18);
      column(cx3 + (k === 5 ? S.dir[0] * -0.2 : 0), cz3 + (k === 5 ? S.dir[1] * -0.2 : 0));
    }
  });
  function column(x, z, y = H) {
    ik.boxC('marble', x, y, z, 0.42, 0.32, 0.42, { color: '#8e8a78' });
    ik.cyl('paint', x, y + 0.32, z, 0.15, 0.17, 2.68, { color: OLIVE, seg: 12 });
    ik.cyl('metal', x, y + 0.34, z, 0.19, 0.19, 0.08, { color: GILT, seg: 12 });
    ik.cyl('metal', x, y + 2.98, z, 0.27, 0.16, 0.38, { color: GILT, seg: 12 });
    ik.boxC('paint', x, y + 3.36, z, 0.56, 0.1, 0.56, { color: '#6b5530' });
  }
  // the west arcade seen from the reading room: columns and the same stencilled band
  for (let k = 0; k <= 4; k++) column(rx0 - 0.38, rz0 + 2.2 * k);
  cplane(ik, lowOTex, rx0 - 0.212, H + 3.45 + 1.375, rcz, 11, 2.75, { ry: -Math.PI / 2, cut: true, name: 'band w back' });
  // the painted ceiling
  cplane(ik, domeCeiling(), rcx, H + RTOP, rcz, 11.2, 11.2, { rx: Math.PI / 2, name: 'dome' });
  ik.ceilZone([[rx0, rz0], [rx1, rz0], [rx1, rz1], [rx0, rz1]], H + RTOP);
  ik.light(rcx, H + 3.6, rcz + 0.8, { color: '#ffe6c4', k: 8, dist: 14 });
  ik.light(rcx, H + 10.5, rcz, { color: '#fff0d8', k: 9, dist: 13 });
  // a hanging globe or two under the gallery
  for (const [x, z] of [[-3.3, 13], [3.3, 13], [-3.3, 19.6], [3.3, 19.6]]) { ik.tube('metal', [x, gy0 - 0.1, z], [x, H + 4.2, z], 0.01, 4); ik.geo('glow', new THREE.SphereGeometry(0.2, 14, 10), x, H + 4.0, z, { color: glowC('#fff0d6', 2.2) }); }

  // the round oak circulation desk just inside the door, its back to the room
  {
    const cx = 0, cz = 14.6, r0 = 1.55, r1 = 2.15, a0 = -Math.PI * 0.86, a1 = -Math.PI * 0.14;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (i + 0.5) / n, rm = (r0 + r1) / 2, len = rm * (a1 - a0) / n + 0.04;
      ik.boxC('wood', cx + Math.cos(a) * rm, H, cz + Math.sin(a) * rm, len, 1.02, r1 - r0, { ry: -a + Math.PI / 2, color: '#6e4424' });
      ik.boxC('wood', cx + Math.cos(a) * rm, H + 1.02, cz + Math.sin(a) * rm, len + 0.02, 0.05, r1 - r0 + 0.1, { ry: -a + Math.PI / 2, color: '#4e2e17' });
    }
    const ring = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; ring.push([cx + Math.cos(a) * (r1 + 0.05), cz + Math.sin(a) * (r1 + 0.05)]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; ring.push([cx + Math.cos(a) * (r0 - 0.05), cz + Math.sin(a) * (r0 - 0.05)]); }
    ik.solid(ring, H, H + 1.1);
    // a monitor, books and a lamp on the desk
    ik.boxC('plastic', -0.5, H + 1.07, cz - 1.75, 0.5, 0.32, 0.04, { color: '#151618' });
    ik.screen('web', -0.5, H + 1.24, cz - 1.775, 0.46, 0.27, { ry: 0, seed: 3 });
    for (let i = 0; i < 5; i++) ik.boxC('plastic', 0.6 + i * 0.07, H + 1.07, cz - 1.9, 0.05, 0.24, 0.17, { color: ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57'][i] });
    ik.npc(0, cz - 1.2, { y: H, ry: Math.PI, pose: 'serve', name: 'Librarian', seed: 41, say: ['Welcome to the Math Library. No food, please. Drinks with lids only.', 'The murals? Newton Wells, 1897. Look up: the old law-school chief justices are still round the dome.', 'Reference is through the arches on the right. The stacks are downstairs, mostly.'] });
    ik.spot('altgeld-library', 0, cz - 2.6, 'Look around the Math Library', (g) => toast(g, 'Mathematics Library, Room 216', 'Newton A. Wells\'s four lunettes (1897) ring the dome: Arcadia, The Sacred Wood of the Muses, The Laboratory of Minerva, The Forge of Vulcan. The stained-glass dome above them was plastered over in 1942.', 6500), { y: H, r: 1.8 });
    ik.text('STACKS', 2.3, H + 1.25, cz - 0.55, { w: 0.55, h: 0.36, ry: Math.PI / 2 + 0.3, bg: '#f2efe8', fg: '#1c1c1c', weight: 700 });
  }
  // reading table, oak chairs, the leather sofa under the new-journals rack, a portrait
  {
    const tz = 18.6, tx = -1.4;
    ik.table(tx, tz, 2.6, 1.15, { y: H, top: 'wood', topColor: '#a87a48', leg: 'wood', legColor: '#7a5230' });
    for (const [dx, dz, ry] of [[-0.8, -0.85, 0], [0, -0.85, 0], [0.8, -0.85, 0], [-0.8, 0.85, Math.PI], [0, 0.85, Math.PI], [0.8, 0.85, Math.PI], [-1.6, 0, Math.PI / 2], [1.6, 0, -Math.PI / 2]])
      ik.chair(tx + dx, tz + dz, ry, { y: H, mat: 'wood', color: '#9a6a3c', leg: 'wood', legColor: '#7a5230' });
    ik.boxC('plastic', tx - 0.3, H + 0.74, tz, 0.5, 0.04, 0.36, { color: '#f4f0e6' });
    ik.npc(tx + 0.8, tz - 0.85, { y: H, ry: 0, pose: 'read', seed: 77 });
    ik.sofa(1.8, 21.3, 2.1, Math.PI, { y: H, mat: 'leather', color: '#8a4630', d: 0.8 });
    ik.shelf(-1.9, 21.5, 1.6, Math.PI, { y: H, h: 1.9, d: 0.38, kind: 'books', frame: '#6e4424', levels: 5 });
    ik.text('', -1.9, H + 1.97, 21.28, { w: 1.6, h: 0.14, ry: Math.PI, bg: '#6e4424', lines: [''], draw: (g, W, Hh) => {
      g.font = `700 ${Hh * 0.55}px system-ui`; g.textBaseline = 'middle'; g.textAlign = 'center';
      [['THIS WEEK', 0.17], ['NEW JOURNALS', 0.5], ['LAST WEEK', 0.83]].forEach(([t, u]) => { g.fillStyle = '#f0b48a'; g.fillRect(W * (u - 0.14), Hh * 0.12, W * 0.28, Hh * 0.76); g.fillStyle = '#3a1e10'; g.fillText(t, W * u, Hh * 0.52); });
    } });
    ik.box('wood', 1.35, H + 2.05, 21.62, 2.15, H + 3.0, 21.7, { color: '#3a2a1a' });
    ik.text('', 1.75, H + 2.52, 21.615, { w: 0.68, h: 0.84, ry: Math.PI, bg: '#3b3a36', lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = '#2a2a2c'; g.beginPath(); g.ellipse(W * 0.5, Hh * 0.95, W * 0.42, Hh * 0.35, 0, 0, 7); g.fill();
      g.fillStyle = '#c8a488'; g.beginPath(); g.ellipse(W * 0.5, Hh * 0.45, W * 0.2, Hh * 0.19, 0, 0, 7); g.fill();
      g.fillStyle = '#cfcac0'; g.beginPath(); g.ellipse(W * 0.5, Hh * 0.33, W * 0.21, Hh * 0.1, 0, Math.PI, 2 * Math.PI); g.fill();
      g.fillStyle = '#e8e4da'; g.fillRect(W * 0.42, Hh * 0.62, W * 0.16, Hh * 0.1);
    } });
    // the framed foil replica of the lost stained-glass dome (east wall)
    ik.box('wood', rx1 - 0.08, H + 1.0, 16.9, rx1, H + 2.42, 19.0, { color: '#4a2f1c' });
    ik.text('', rx1 - 0.085, H + 1.71, 17.95, { w: 1.95, h: 1.3, ry: -Math.PI / 2, bg: '#1d2a3a', lines: [''], draw: (g, W, Hh) => {
      const R = rng(9), cx = W * 0.02, cy = Hh * 0.98;
      for (let ring = 7; ring >= 1; ring--) for (let i = 0; i < 8 + ring * 3; i++) {
        const a0 = -Math.PI / 2 * i / (8 + ring * 3), a1 = -Math.PI / 2 * (i + 1) / (8 + ring * 3);
        g.fillStyle = ['#c9a44a', '#3c6f9a', '#a2392b', '#6f9a4a', '#e6d7a6', '#7c5a9a'][Math.floor(R() * 6)];
        g.beginPath(); g.arc(cx, cy, W * 0.135 * ring, a1, a0); g.arc(cx, cy, W * 0.135 * (ring - 1), a0, a1, true); g.fill();
        g.strokeStyle = '#2a2420'; g.lineWidth = 3; g.stroke();
      }
    } });
  }

  // ============================================================== the west reading room
  {
    const x0 = -17.0, x1 = -5.8, z0 = 5.8, z1 = 19.6, top = H + 5.4;
    ik.floor('tile', x0, z0, x1, z1, H, { color: '#c8b89a' });
    // north wall: four tall windows onto the Quad; south wall: three onto the courtyard
    const wn = []; for (let i = 0; i < 4; i++) wn.push({ at: 1.0 + i * 2.75, w: 1.35, y0: H + 1.0, y1: H + 4.6 });
    ik.wall('plaster', x1 - 0.0, z0 - 0.1, x0 - 0.1, z0 - 0.1, H, top, { color: '#ecdcb0', openings: wn, window: 'window' });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, H, top, { color: '#ecdcb0', openings: [0, 1, 2].map(i => ({ at: 1.0 + i * 2.6, w: 1.35, y0: H + 1.0, y1: H + 4.6 })), window: 'window' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, H, top, { color: '#ecdcb0' });
    ik.box('plaster', -5.82, H, z0, -5.8, top, 10.6, { color: '#ecdcb0' });
    // honey-coloured blinds half down in each window, and dark sash bars
    for (let i = 0; i < 4; i++) { const cx = x1 - (1.0 + i * 2.75 + 0.675); ik.box('glow', cx - 0.66, H + 2.7, z0 - 0.02, cx + 0.66, H + 4.58, z0 + 0.0, { color: glowC('#f4c86a', 1.35) }); ik.box('wood', cx - 0.68, H + 2.62, z0 - 0.05, cx + 0.68, H + 2.7, z0 + 0.02, { color: '#6b4a2c' }); }
    for (let i = 0; i < 3; i++) { const cx = x0 + 1.0 + i * 2.6 + 0.675; ik.box('glow', cx - 0.66, H + 2.7, z1, cx + 0.66, H + 4.58, z1 + 0.02, { color: glowC('#f4c86a', 1.35) }); ik.box('wood', cx - 0.68, H + 2.62, z1 - 0.02, cx + 0.68, H + 2.7, z1 + 0.05, { color: '#6b4a2c' }); }
    // beamed ceiling with white globe pendants
    ik.ceiling('paint', x0, z0, x1, z1, top, { color: '#eee6cf' });
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) ik.box('paint', x - 0.18, top - 0.38, z0, x + 0.18, top, z1, { color: '#e4dbc2' });
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) ik.box('paint', x0, top - 0.3, z - 0.15, x1, top, z + 0.15, { color: '#e4dbc2' });
    for (const x of [-15.1, -11.4, -7.7]) for (const z of [8.6, 12.7, 16.8]) { ik.tube('metal', [x, top, z], [x, top - 1.3, z], 0.01, 4); ik.geo('glow', new THREE.SphereGeometry(0.17, 14, 10), x, top - 1.45, z, { color: glowC('#fff4e0', 2.6), scale: [1, 1.15, 1] }); }
    ik.light(-11.4, top - 1.2, 12.7, { color: '#fff0da', k: 9, dist: 15 });
    // long oak tables with bronze lamp bars
    for (const [tz, people] of [[8.9, 1], [12.7, 2], [16.5, 0]]) {
      const tx = -11.6, L = 6.4;
      ik.table(tx, tz, L, 1.25, { y: H, top: 'wood', topColor: '#c49a62', leg: 'wood', legColor: '#8a6038' });
      for (const px of [-2.6, 0, 2.6]) ik.boxC('metal', tx + px, H + 0.74, tz, 0.05, 0.5, 0.05, { color: '#5a5640' });
      ik.boxC('metal', tx, H + 1.22, tz, L - 0.6, 0.06, 0.5, { color: '#55553c' });
      ik.box('glow', tx - L / 2 + 0.35, H + 1.205, tz - 0.2, tx + L / 2 - 0.35, H + 1.215, tz + 0.2, { color: glowC('#fff1d0', 1.8), skip: 't' });
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) ik.chair(tx - 2.7 + i * 1.08, tz + sd * 0.85, sd < 0 ? 0 : Math.PI, { y: H, mat: 'wood', color: '#a07040', leg: 'wood', legColor: '#7a5230' });
      for (let p = 0; p < people; p++) {
        const px = tx - 2.7 + (p * 3 + (tz > 10 ? 1 : 4)) * 1.08, sd = p % 2 ? 1 : -1;
        ik.npc(px, tz + sd * 0.82, { y: H, ry: sd < 0 ? 0 : Math.PI, pose: p ? 'type' : 'read', seed: 300 + Math.round(tz * 10) + p });
        if (!p) ik.boxC('plastic', px, H + 0.74, tz + sd * 0.35, 0.42, 0.03, 0.3, { color: '#f3efe3' });
        else { ik.boxC('plastic', px, H + 0.74, tz + sd * 0.35, 0.34, 0.02, 0.24, { color: '#2b2d31' }); ik.boxC('plastic', px, H + 0.75, tz + sd * 0.47, 0.34, 0.22, 0.015, { ry: 0, color: '#2b2d31' }); }
      }
    }
    // journals: low display shelving along the west wall, tall bookcases of bound volumes, a long counter of new issues
    ik.shelf(-16.6, 10.5, 2.4, Math.PI / 2, { y: H, h: 2.2, d: 0.4, kind: 'books', frame: '#4a2f1c', levels: 6 });
    ik.shelf(-16.6, 14.0, 2.4, Math.PI / 2, { y: H, h: 2.2, d: 0.4, kind: 'books', frame: '#4a2f1c', levels: 6 });
    ik.shelf(-16.6, 17.5, 2.4, Math.PI / 2, { y: H, h: 2.2, d: 0.4, kind: 'books', frame: '#4a2f1c', levels: 6 });
    ik.box('wood', -15.6, H, 18.75, -10.4, H + 1.05, 19.45, { color: '#7a5230', collide: true });
    for (let i = 0; i < 16; i++) ik.box('plastic', -15.45 + i * 0.32, H + 1.05, 18.95, -15.2 + i * 0.32, H + 1.07, 19.3, { color: ['#f3efe3', '#d8e2ea', '#f0e2c2', '#e8d0d0'][i % 4] });
    ik.box('wood', -9.6, H + 2.6, 5.72, -8.9, H + 3.1, 5.82, { color: '#3a2a1a' });
  }

  // ============================================================== the math corridor and its rooms (main level)
  const cx0 = 5.8, cx1 = 8.2, cz1 = 46.0, CH = 3.6;
  ik.floor('terrazzo', cx0, 10.8, cx1, cz1, H, { color: '#bfb7a4' });
  ik.ceiling('paint', 5.3, 8.6, 8.3, cz1, H + CH, { color: '#ece8dc' });
  for (let z = 12; z < cz1; z += 3.2) ik.lightPanel(7.0, H + CH, z, 0.5, 1.2, { k: 2.6 });
  ik.light(7.0, H + 2.9, 24, { color: '#f6f2e6', k: 5, dist: 16 });
  // west side: the rotunda wall to z 21.8 (built above), then offices; east side: main office and classrooms
  ik.wall('plaster', 5.7, 21.9, 5.7, cz1, H, H + CH, { color: '#d6dccb', openings: [{ at: 1.2, w: 1.0, y0: 0, y1: H + 2.3 }] });
  ik.wall('plaster', 8.3, 8.6, 8.3, cz1, H, H + CH, { color: '#d6dccb', openings: [{ at: 3.4, w: 1.2, y0: 0, y1: H + 2.35 }, { at: 14.2, w: 1.0, y0: 0, y1: H + 2.3 }] });
  ik.wall('plaster', 5.7, cz1 + 0.1, 8.3, cz1 + 0.1, H, H + CH, { color: '#d6dccb' });
  // dado rail and a dark skirting
  for (const x of [5.76, 8.24]) { ik.box('wood', x - 0.03, H + 1.0, 10.8, x + 0.03, H + 1.06, cz1, { color: '#7a5a3a' }); ik.box('paint', x - 0.03, H, 10.8, x + 0.03, H + 0.12, cz1, { color: '#3d3a35' }); }
  // a closed office door on a wall (x = wall face, facing +1 toward +x / -1 toward -x), z centre
  const door = (x, z, face, o = {}) => {
    const t = face * 0.035;
    ik.box('wood', x, H, z - 0.58, x + t * 2, H + 2.42, z + 0.58, { color: '#5a3a20' });                 // frame
    ik.box('wood', x + t, H + 0.02, z - 0.48, x + t * 2.3, H + 2.25, z + 0.48, { color: o.color || OAK });   // leaf
    ik.box('glass', x + t * 2.3, H + 1.25, z - 0.3, x + t * 2.6, H + 2.0, z + 0.3, { color: '#dfe6e2' });     // frosted light
    ik.box('glow', x + t * 0.5, H + 2.48, z - 0.48, x + t * 1.2, H + 2.95, z + 0.48, { color: glowC('#efe8d2', 0.9) });   // transom
    ik.box('chrome', x + t * 2.3, H + 1.0, z + face * 0 - 0.36, x + t * 3.4, H + 1.06, z - 0.3, { color: '#c8a060' });
    ik.box('plastic', x + t * 2.3, H + 1.62, z + 0.62, x + t * 2.7, H + 1.82, z + 0.9, { color: '#2b2d31' });  // name plate
  };
  for (const z of [33.5, 38.0, 42.5]) door(5.8, z, 1);
  for (const z of [36.0, 41.5]) door(8.2, z, -1);
  door(8.2, 33.2, -1); door(5.8, 28.9, 1);
  ik.text('GRADUATE OFFICE  257', 5.86, H + 2.62, 28.9, { w: 1.1, h: 0.2, ry: Math.PI / 2, bg: '#2b2d31', fg: '#efe9dc', weight: 600 });
  // corridor bulletin board, a bench and a drinking fountain
  ik.box('wood', 8.18, H + 1.1, 25.6, 8.24, H + 2.2, 28.0, { color: '#6b4a2c' });
  ik.text('', 8.17, H + 1.65, 26.8, { w: 2.3, h: 1.0, ry: -Math.PI / 2, bg: '#b78f5e', lines: [''], draw: (g, W, Hh) => {
    const R = rng(23);
    const items = [['Colloquium', 'Thursday 4 pm'], ['Algebra Seminar', ''], ['Putnam practice', 'Saturdays'], ['Math Club', 'Pi Day pie'], ['Grad Student Seminar', ''], ['Number Theory', 'Seminar']];
    items.forEach(([a, b], i) => {
      const x = W * (0.04 + (i % 3) * 0.32), y = Hh * (0.06 + Math.floor(i / 3) * 0.48), w = W * 0.28, h = Hh * 0.42;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((R() - 0.5) * 0.08);
      g.fillStyle = ['#f6f3ea', '#fbe7a1', '#d7e8f4', '#f4d6d6', '#e3f0d8', '#ffffff'][i]; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#13294b'; g.font = `700 ${Hh * 0.07}px system-ui`; g.textAlign = 'center'; g.fillText(a, 0, -h * 0.12);
      g.fillStyle = '#c8452c'; g.font = `500 ${Hh * 0.055}px system-ui`; g.fillText(b, 0, h * 0.12);
      g.fillStyle = '#9aa0a6'; for (let k = 0; k < 3; k++) g.fillRect(-w * 0.35, h * (0.25 + k * 0.07), w * 0.7 * (0.6 + R() * 0.4), 2);
      g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -h / 2 + 6, 5, 0, 7); g.fill(); g.restore();
    });
  } });
  ik.sofa(6.3, 31.0, 1.6, Math.PI / 2, { y: H, mat: 'wood', color: '#7a5230', d: 0.5 });
  ik.boxC('steel', 8.0, H + 0.6, 30.0, 0.35, 0.5, 0.38, { color: '#b8bcbf' });
  ik.npc(7.0, 14, { y: H, pose: 'walk', path: [[7.0, 12], [7.0, 44], [7.2, 44.2], [6.8, 12.2]], speed: 1.15, seed: 501 });
  // EXIT over the far door
  ik.box('wood', 6.4, H, cz1 - 0.06, 7.6, H + 2.3, cz1 - 0.01, { color: OAK });
  ik.box('glow', 6.75, H + 2.55, cz1 - 0.08, 7.25, H + 2.75, cz1 - 0.05, { color: glowC('#ff3a2a', 2.2) });

  // ---- the Main Office (273)
  {
    const x0 = 8.4, x1 = 15.6, z0 = 10.8, z1 = 19.8;
    ik.floor('tile', x0, z0, x1, z1, H, { color: '#b9b4a6' });
    ik.ceiling('ceiling', x0, z0, x1, z1, H + 3.2, {});
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x1 + 0.1, z0 - 0.1, H, H + CH, { color: '#e6e2d4' });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, H, H + CH, { color: '#e6e2d4' });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, H, H + CH, { color: '#e6e2d4' });
    ik.text('MAIN OFFICE  273', 8.17, H + 2.62, 12.6, { w: 1.2, h: 0.22, ry: -Math.PI / 2, bg: '#13294b', fg: '#ffffff', weight: 600 });
    ik.text('DEPARTMENT OF MATHEMATICS', 15.48, H + 2.4, 15.3, { w: 3.6, h: 0.36, ry: -Math.PI / 2, bg: '#13294b', fg: '#ffffff', weight: 700 });
    ik.box('glow', 15.47, H + 2.1, 13.5, 15.49, H + 2.16, 17.1, { color: glowC('#ff5f05', 1.4) });
    ik.counter(10.6, 15.2, 3.4, Math.PI / 2, { y: H, body: 'wood', bodyColor: '#7a5230', top: 'wood', topColor: '#a77b4c' });
    ik.npc(11.3, 15.4, { y: H, ry: -Math.PI / 2, pose: 'serve', name: 'Office staff', seed: 612, say: ['Main office. Forms for add/drop are in the tray.', 'Looking for a professor? The directory is by the library door.', 'Mailboxes are for faculty and grad students, sorry.'] });
    // pigeonhole mailboxes along the north wall
    ik.box('wood', 9.0, H + 0.9, z0, 14.2, H + 2.6, z0 + 0.38, { color: '#8a6038' });
    for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) {
      ik.box('wood', 9.06 + i * 0.32, H + 0.95 + j * 0.33, z0 + 0.3, 9.33 + i * 0.32, H + 1.22 + j * 0.33, z0 + 0.385, { color: '#4a2f1c' });
      if ((i * 7 + j * 3) % 4 === 0) ik.box('plastic', 9.1 + i * 0.32, H + 0.97 + j * 0.33, z0 + 0.32, 9.28 + i * 0.32, H + 1.08 + j * 0.33, z0 + 0.39, { color: '#f4f1ea' });
    }
    ik.desk(13.6, 13.2, Math.PI / 2, { y: H, screen: 'web' });
    ik.plant(15.0, 19.2, { y: H });
    ik.shelf(9.6, 19.45, 1.8, Math.PI, { y: H, h: 1.2, kind: 'boxes', levels: 3 });
    for (const [x, z] of [[11, 13], [11, 17.5], [14, 15.3]]) ik.lightPanel(x, H + 3.2, z, 1.2, 0.6, { k: 2.6 });
  }

  // ---- a classroom with chalkboards (south wing, east side)
  {
    const x0 = 8.4, x1 = 19.0, z0 = 21.9, z1 = 32.0, top = H + 3.9;
    ik.floor('tile', x0, z0, x1, z1, H, { color: '#b5ad9c' });
    ik.ceiling('ceiling', x0, z0, x1, z1, top, {});
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x1 + 0.1, z0 - 0.1, H, top, { color: '#ddd9c6' });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, H, top, { color: '#ddd9c6', window: 'window', openings: [0, 1, 2].map(i => ({ at: 1.3 + i * 3.1, w: 1.5, y0: H + 0.9, y1: H + 3.4 })) });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, H, top, { color: '#ddd9c6' });
    for (let i = 0; i < 3; i++) { const z = z0 + 1.3 + i * 3.1 + 0.75; ik.box('wood', x1 - 0.06, H + 2.1, z - 0.75, x1, H + 2.16, z + 0.75, { color: '#e8e4da' }); }
    // the boards: slate, oak frames, chalk trays
    const boards = [
      { x: 11.1, lines: (g, W, Hh, f) => {
        g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.1, 600); g.textAlign = 'left'; g.fillText('MATH 241  Calc III', W * 0.04, Hh * 0.14);
        g.font = f(Hh * 0.085); g.fillText('Stokes’ Theorem', W * 0.04, Hh * 0.32);
        g.fillText('∬ₛ (∇ × F) · dS  =  ∮ᶜ F · dr', W * 0.06, Hh * 0.5);
        g.fillStyle = '#ffe58a'; g.fillText('∇ × F = ⟨ R_y − Q_z ,  P_z − R_x ,  Q_x − P_y ⟩', W * 0.06, Hh * 0.68);
        g.fillStyle = '#f4f2ea'; g.fillText('ex: F = ⟨−y, x, z⟩ on z = 4 − x² − y²', W * 0.06, Hh * 0.86);
      } },
      { x: 15.5, lines: (g, W, Hh, f) => {
        g.strokeStyle = '#f4f2ea'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.1, Hh * 0.85); g.lineTo(W * 0.1, Hh * 0.12); g.moveTo(W * 0.1, Hh * 0.85); g.lineTo(W * 0.55, Hh * 0.85); g.moveTo(W * 0.1, Hh * 0.85); g.lineTo(W * 0.0, Hh * 0.98); g.stroke();
        g.strokeStyle = '#9fd3ff'; g.beginPath(); g.ellipse(W * 0.3, Hh * 0.45, W * 0.16, Hh * 0.08, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(W * 0.14, Hh * 0.45); g.quadraticCurveTo(W * 0.3, Hh * 1.15, W * 0.46, Hh * 0.45); g.stroke();
        g.strokeStyle = '#ffe58a'; g.beginPath(); g.moveTo(W * 0.3, Hh * 0.45); g.lineTo(W * 0.3, Hh * 0.18); g.lineTo(W * 0.28, Hh * 0.22); g.moveTo(W * 0.3, Hh * 0.18); g.lineTo(W * 0.32, Hh * 0.22); g.stroke();
        g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.085); g.textAlign = 'left';
        g.fillText('n = ⟨2x, 2y, 1⟩', W * 0.58, Hh * 0.25); g.fillText('∮ F·dr = 8π', W * 0.58, Hh * 0.45);
        g.fillStyle = '#ffb3b3'; g.fillText('Exam 2: Thu', W * 0.58, Hh * 0.72); g.fillText('(no calculators)', W * 0.58, Hh * 0.86);
      } },
    ];
    for (const b of boards) {
      ik.box('wood', b.x - 2.15, H + 0.85, z0, b.x + 2.15, H + 2.45, z0 + 0.06, { color: '#7a5a3a' });
      cplane(ik, chalkboard(4.1, 1.45, b.lines), b.x, H + 1.65, z0 + 0.065, 4.1, 1.45, { name: 'chalkboard', rough: 0.9 });
      ik.box('wood', b.x - 2.1, H + 0.86, z0 + 0.06, b.x + 2.1, H + 0.9, z0 + 0.16, { color: '#6b4a2c' });
      for (let i = 0; i < 4; i++) ik.boxC('matte', b.x - 1.5 + i * 0.9, H + 0.9, z0 + 0.11, 0.08, 0.02, 0.02, { color: ['#f4f2ea', '#ffe58a', '#9fd3ff', '#f4f2ea'][i] });
    }
    ik.table(13.3, 23.4, 1.6, 0.7, { y: H, top: 'wood', topColor: '#8a6038', leg: 'metal' });
    ik.npc(14.6, 22.75, { y: H, ry: -0.3, pose: 'stand', name: 'Professor', seed: 707, say: ['...and that is why the boundary of a boundary is empty. Questions?', 'Office hours are after class, in my office down the hall. Bring your chalk.', 'Yes, this will be on the exam.'] });
    // tablet-arm chairs in rows, facing the boards
    let si = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const x = 10.0 + c * 1.5, z = 25.5 + r * 1.5;
      ik.chair(x, z, Math.PI, { y: H, color: '#5a5f66', leg: 'metal' });
      ik.box('wood', x - 0.32, H + 0.68, z - 0.42, x + 0.1, H + 0.71, z - 0.1, { color: '#b08a5a' });
      ik.solidCircle(x, z, 0.32, H, H + 0.8);
      if ((r === 0 && c === 2) || (r === 2 && c === 4)) ik.npc(x, z, { y: H, ry: Math.PI, pose: 'sit', seed: 720 + si++ });
    }
    ik.box('plastic', 18.3, H + 2.6, 31.9, 18.7, H + 3.0, 31.95, { color: '#f2f2f2' });
    for (const x of [10.5, 13.7, 16.9]) for (const z of [24, 27.5, 31]) ik.lightPanel(x, top, z, 1.2, 0.3, { k: 2.8 });
    ik.light(13.7, top - 0.6, 26.5, { color: '#f4f6ff', k: 6, dist: 12 });
  }

  // ---- a faculty office (west side) with its own chalkboard
  {
    const x0 = 1.6, x1 = 5.6, z0 = 22.2, z1 = 26.2, top = H + 3.4;
    ik.floor('carpet', x0, z0, x1, z1, H, { color: '#7a7466' });
    ik.ceiling('paint', x0, z0, x1, z1, top, { color: '#efeadb' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x1 + 0.0, z0 - 0.1, H, top, { color: '#e3dcc6' });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.0, z1 + 0.1, H, top, { color: '#e3dcc6' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, H, top, { color: '#e3dcc6' });
    ik.box('wood', 1.55, H + 0.9, 22.5, 1.62, H + 2.3, 25.7, { color: '#6b4a2c' });
    cplane(ik, chalkboard(3.0, 1.25, (g, W, Hh, f) => {
      g.fillStyle = '#f4f2ea'; g.font = f(Hh * 0.1); g.textAlign = 'left';
      g.fillText('Let G be a finite group, H ≤ G.', W * 0.05, Hh * 0.16);
      g.fillText('|G| = [G : H] · |H|', W * 0.1, Hh * 0.36);
      g.strokeStyle = '#f4f2ea'; g.lineWidth = 3;
      const nodes = [[0.62, 0.55, 'A'], [0.86, 0.55, 'B'], [0.62, 0.85, 'C'], [0.86, 0.85, 'D']];
      for (const [u, v, t] of nodes) g.fillText(t, W * u, Hh * v);
      for (const [a, b, c2, d] of [[0.66, 0.53, 0.84, 0.53], [0.63, 0.6, 0.63, 0.78], [0.87, 0.6, 0.87, 0.78], [0.66, 0.83, 0.84, 0.83]]) { g.beginPath(); g.moveTo(W * a, Hh * b); g.lineTo(W * c2, Hh * d); g.stroke(); }
      g.fillStyle = '#ffe58a'; g.fillText('∴ commutes?', W * 0.1, Hh * 0.7); g.fillStyle = '#f4f2ea'; g.fillText('DO NOT ERASE', W * 0.1, Hh * 0.9);
    }), 1.63, H + 1.6, 24.1, 3.0, 1.25, { ry: Math.PI / 2, name: 'office chalkboard', rough: 0.9 });
    ik.desk(4.2, 25.5, Math.PI, { y: H, screen: 'code', top: 'wood', topColor: '#8a6038' });
    ik.npc(4.2, 25.7, { y: H, ry: Math.PI, pose: 'type', seed: 801, name: 'Professor', say: ['Come in, come in. Is this about the homework or about the universe?', 'Chalk is better than slides. Fight me.'] });
    ik.shelf(5.35, 22.9, 1.4, -Math.PI / 2, { y: H, h: 2.1, kind: 'books', levels: 6 });
    for (let i = 0; i < 6; i++) ik.box('plastic', 2.3 + i * 0.12, H, 22.2, 2.4 + i * 0.12, H + 0.3 + (i % 3) * 0.08, 22.6, { color: '#f4f1ea' });
    ik.lightPanel(3.6, top, 24.1, 0.6, 1.2, { k: 2.4 });
  }

  // ============================================================== the base of the chime tower (y = 0)
  {
    const x0 = 6.6, x1 = 13.9, z0 = 0.7, z1 = 7.9, top = 5.2, ST = '#a8998a';
    ik.floor('terrazzo', x0, z0, x1, z1, 0, { color: '#a59c8e' });
    // passage through the thick wall from the hall
    ik.floor('marble', 5.3, 2.4, x0, 3.6, 0, { color: MARB });
    ik.box('plaster', 5.4, 0, 2.2, x0, 2.6, 2.4, { color: ST, collide: true }); ik.box('plaster', 5.4, 0, 3.6, x0, 2.6, 3.8, { color: ST, collide: true });
    ik.box('plaster', 5.4, 2.45, 2.2, x0, 2.6, 3.8, { color: ST });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, 0, top, { color: ST, thick: 0.2, openings: [{ at: 1.8, w: 1.2, y1: 2.45 }] });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x0 - 0.1, z0 - 0.1, 0, top, { color: ST, window: 'window', openings: [{ at: x1 + 0.1 - 10.75, w: 1.1, y0: 1.8, y1: 4.1 }] });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, 0, top, { color: ST });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, 0, top, { color: ST });
    // a timber stair up the east wall to a landing, then the gated flight that climbs on into the dark
    ik.stairs(12.6, 1.0, 13.85, 5.6, 0, 2.55, '+z', { mat: 'wood', color: '#5a3c22', rail: 'left', railMat: IRON });
    ik.floor('wood', 10.9, 5.6, 13.85, 7.85, 2.55, { thick: 0.22, color: '#5a3c22' });
    ik.railing(10.9, 5.6, 12.6, 5.6, 2.55, { glass: false, mat: IRON, h: 0.95 });
    ik.railing(10.9, 5.6, 10.9, 6.5, 2.55, { glass: false, mat: IRON, h: 0.95 });
    for (const [x, z] of [[11.0, 5.7], [12.5, 5.7]]) ik.box('wood', x - 0.07, 0, z - 0.07, x + 0.07, 2.35, z + 0.07, { color: '#4a301b', collide: true });
    ik.stairs(7.2, 6.55, 10.9, 7.85, 2.55, 4.73, '-x', { mat: 'wood', color: '#5a3c22', rail: 'left', railMat: IRON });
    // the gate
    for (let i = 0; i <= 8; i++) ik.tube(IRON, [10.85, 2.55, 6.55 + i * 0.16], [10.85, 3.6, 6.55 + i * 0.16], 0.012, 5);
    ik.tube(IRON, [10.85, 3.6, 6.55], [10.85, 3.6, 7.85], 0.02, 6); ik.tube(IRON, [10.85, 2.7, 6.55], [10.85, 2.7, 7.85], 0.02, 6);
    ik.solidBox(10.75, 6.5, 10.95, 7.9, 2.3, 4.0);
    // ceiling with the stair's shaft open above it
    ik.ceiling('paint', x0, z0, x1, 6.5, top, { color: '#8f8577' });
    ik.ceiling('paint', x0, 6.5, 7.2, z1, top, { color: '#8f8577' });
    ik.ceiling('paint', 10.95, 6.5, x1, z1, top, { color: '#8f8577' });
    ik.box('paint', 7.2, top, 6.5, 10.95, top + 4, 6.55, { color: '#5b544b' }); ik.box('paint', 7.2, top, 7.85, 10.95, top + 4, 7.9, { color: '#5b544b' });
    ik.ceiling('paint', 7.2, 6.5, 10.95, z1, top + 3.5, { color: '#2a2724' });
    for (const [a0, b0, a1, b1] of [[x0, z0, x0 + 0.04, 2.4], [x0, 3.6, x0 + 0.04, z1], [x0, z0, x1, z0 + 0.04], [x0, z1 - 0.04, x1, z1]]) ik.box('brick', a0, 0, b0, a1, 1.05, b1, { color: '#7a6450' });
    ik.box('wood', 7.0, 0, 4.4, 7.45, 0.46, 6.2, { color: '#5a3c22', collide: true });
    // a caged bulb and the plaque
    ik.geo('glow', new THREE.SphereGeometry(0.09, 10, 8), 9.8, top - 0.25, 3.0, { color: glowC('#ffd9a0', 4) });
    ik.tube('metal', [9.8, top, 3.0], [9.8, top - 0.16, 3.0], 0.02, 6);
    ik.text('', 11.8, 4.05, 7.88, { w: 0.9, h: 0.6, ry: Math.PI, bg: '#5d4a2a', lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = '#e3c77a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Hh * 0.115}px Georgia, serif`; g.fillText('THE ALTGELD CHIMES', W / 2, Hh * 0.28);
      g.font = `500 ${Hh * 0.085}px Georgia, serif`; g.fillText('installed 1920', W / 2, Hh * 0.52); g.fillText('gift of the classes of 1914–1921', W / 2, Hh * 0.72);
      g.strokeStyle = '#e3c77a'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, Hh - 16);
    } });
    ik.spot('altgeld-tower', 11.6, 7.0, 'The chime tower stair', (g) => toast(g, 'Altgeld Chimes', 'The stair winds on up the tower to the bells. Chimesmasters only past the gate; the climb starts at the tower door outside, on the east side.'), { y: 2.55, r: 1.4 });
    ik.npc(4.2, 1.6, { y: 0, ry: -Math.PI * 0.6, pose: 'stand', seed: 901, name: 'Student', say: ['Fun fact: they play the chimes most days. You can hear them all over the Quad.', 'Heard there’s a Dairy Queen in the basement. Nobody I know has found it.'] });
  }

  // ============================================================== the basement
  {
    const x0 = -5.6, x1 = -3.6, z0 = 6.0, zEnd = 36.4, bt = -0.3, PAINT = '#a59b83', DADO = '#4f5a4f';
    // the stair down from the hall, and its well
    ik.stairs(x0, 1.0, x1, z0, B, 0, '-z', { mat: 'concrete', color: '#8a867e', rail: 'right', railMat: IRON });
    ik.railing(x1, 1.0, x1, 5.9, 0, { glass: false, mat: IRON, h: 0.95 });
    ik.wall('brick', -5.7, 0.9, -5.7, zEnd + 0.1, B, 0, { color: PAINT, thick: 0.2 });
    ik.wall('brick', -3.5, 0.9, -3.5, zEnd + 0.1, B, 0, { color: PAINT, thick: 0.2 });
    ik.box('brick', -5.7, B, 0.8, -3.5, -0.01, 1.0, { color: PAINT });
    ik.floor('concrete', x0, z0, x1, zEnd, B, { color: '#5e5a52' });
    ik.ceiling('paint', x0, z0, x1, zEnd, bt, { color: '#6f6a5e' });
    ik.box('paint', -6.0, bt + 0.05, 0.6, -1.2, bt + 0.12, 43.4, { color: '#3a3833' });   // a slab over the basement (keeps the sun out)
    ik.box('paint', -9.6, bt + 0.05, 36.2, -6.0, bt + 0.12, 43.4, { color: '#3a3833' });
    // two-tone paint: dark dado
    ik.box('paint', x0 - 0.0, B, z0, x0 + 0.02, B + 1.2, zEnd, { color: DADO });
    ik.box('paint', x1 - 0.02, B, z0, x1, B + 1.2, zEnd, { color: DADO });
    // steam pipes along the ceiling: an insulated main, two bare lines, a conduit, valves
    ik.geo('paint', new THREE.CylinderGeometry(0.13, 0.13, zEnd - 1.6, 12, 1, true), -5.2, bt - 0.3, (1.6 + zEnd) / 2, { rx: Math.PI / 2, color: '#e3ddcf' });
    for (let z = 3; z < zEnd; z += 1.6) ik.geo('metal', new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12, 1, true), -5.2, bt - 0.3, z, { rx: Math.PI / 2, color: '#8a8276' });
    ik.tube('metal', [-4.75, bt - 0.18, 1.6], [-4.75, bt - 0.18, zEnd], 0.05, 8); ik.tube('metal', [-4.45, bt - 0.22, 1.6], [-4.45, bt - 0.22, zEnd], 0.035, 8);
    ik.tube('metal', [-3.75, bt - 0.12, z0], [-3.75, bt - 0.12, zEnd], 0.02, 6);
    for (const z of [9.5, 19.0, 30.5]) {
      ik.tube('metal', [-4.75, bt - 0.18, z], [-4.75, bt - 0.48, z], 0.03, 6);
      ik.geo('metal', new THREE.TorusGeometry(0.13, 0.018, 6, 16), -4.75, bt - 0.5, z, { rx: Math.PI / 2, color: '#a3332a' });
    }
    ik.tube('metal', [-3.75, bt - 0.12, 14.6], [-3.75, B + 1.6, 14.6], 0.02, 6);
    ik.boxC('metal', -3.72, B + 1.3, 14.6, 0.12, 0.45, 0.35, { color: '#7d837f' });
    // caged bulbs (one flickers, see below)
    const bulbs = [8.5, 14.0, 20.0, 26.0, 32.0];
    for (const z of bulbs) { ik.tube('metal', [-4.1, bt, z], [-4.1, bt - 0.15, z], 0.015, 5); if (z !== 26.0) ik.geo('glow', new THREE.SphereGeometry(0.06, 10, 8), -4.1, bt - 0.21, z, { color: glowC('#ffcf88', 4.2) }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ik.tube('metal', [-4.1, bt - 0.13, z], [-4.1 + Math.cos(a) * 0.08, bt - 0.26, z + Math.sin(a) * 0.08], 0.006, 4); } }
    ik.light(-4.6, B + 2.3, 15.0, { color: '#ffd29a', k: 3.6, dist: 13 });
    // doors along the way (closed): mechanical room, storage
    const bdoor = (x, z, face, col, label) => {
      const t = face * 0.04;
      ik.box('metal', x, B, z - 0.55, x + t * 2, B + 2.25, z + 0.55, { color: '#4a4c48' });
      ik.box('metal', x + t, B + 0.02, z - 0.47, x + t * 2.2, B + 2.12, z + 0.47, { color: col });
      ik.box('chrome', x + t * 2.2, B + 1.0, z - 0.38, x + t * 3.2, B + 1.06, z - 0.28, { color: '#9a9a9a' });
      if (label) ik.text(label, x + t * 2.4, B + 1.75, z, { w: 0.7, h: 0.16, ry: face > 0 ? Math.PI / 2 : -Math.PI / 2, bg: '#c9b84a', fg: '#1b1b1b', weight: 800 });
    };
    bdoor(-3.6, 12.4, -1, '#6f7b6a', 'MECHANICAL');
    bdoor(-5.6, 21.5, 1, '#7a7466', 'STORAGE');
    // junk: an old chalkboard leaning, stacked chairs, a mop bucket, a filing cabinet
    ik.box('wood', -5.55, B, 16.4, -5.35, B + 1.25, 18.4, { color: '#5a4630', ry: 0 });
    ik.box('matte', -5.5, B + 0.08, 16.5, -5.33, B + 1.17, 18.3, { color: '#2b3a32' });
    for (let i = 0; i < 4; i++) ik.chair(-4.2, 18.3, Math.PI / 2, { y: B + i * 0.12, color: '#5a5f66' });
    ik.cyl('plastic', -3.95, B, 23.8, 0.22, 0.2, 0.36, { color: '#d6b23a', seg: 12 });
    ik.box('metal', -5.55, B, 27.6, -5.05, B + 1.35, 28.3, { color: '#7d8178', collide: true });
    // the steam-tunnel hatch: a low steel door with a wheel, half hidden behind the cabinet
    {
      const z = 29.6, x = -5.6;
      ik.box('metal', x, B, z - 0.6, x + 0.06, B + 1.45, z + 0.6, { color: '#3d403c' });
      ik.box('metal', x + 0.06, B + 0.05, z - 0.5, x + 0.1, B + 1.35, z + 0.5, { color: '#5b605a' });
      ik.geo('metal', new THREE.TorusGeometry(0.2, 0.025, 6, 18), x + 0.16, B + 0.75, z, { ry: Math.PI / 2, color: '#8a3a2a' });
      for (let i = 0; i < 3; i++) ik.tube('metal', [x + 0.16, B + 0.75 + Math.sin(i * 2.09) * 0.2, z + Math.cos(i * 2.09) * 0.2], [x + 0.16, B + 0.75, z], 0.012, 4);
      for (const zz of [z - 0.45, z + 0.45]) ik.box('metal', x + 0.08, B + 0.2, zz - 0.04, x + 0.14, B + 1.25, zz + 0.04, { color: '#2e302d' });
      ik.text('NO ENTRY', x + 0.11, B + 1.22, z, { w: 0.5, h: 0.12, ry: Math.PI / 2, bg: '#c9b84a', fg: '#1b1b1b', weight: 800 });
      ik.spot('altgeld-tunnel', -4.7, z, 'A steam-tunnel hatch', (g) => toast(g, 'Steam tunnel', 'The wheel turns a quarter, then sticks. Warm air breathes through the seam. Somewhere beyond, the tunnels run under the whole campus.'), { y: B, r: 1.3, hidden: true });
    }
    // the end of the corridor: an unremarkable door... or the Dairy Queen
    const dx = -4.6;
    ik.wall('brick', -5.7, zEnd + 0.1, -3.5, zEnd + 0.1, B, bt, { color: PAINT, thick: 0.2, openings: dq ? [{ at: 0.6, w: 1.0, y0: B, y1: B + 2.1 }] : [] });
    for (const sd of [-1, 1]) ik.box('metal', dx + sd * 0.5, B, zEnd - 0.04, dx + sd * 0.58, B + 2.22, zEnd, { color: '#4a4c48' });
    ik.box('metal', dx - 0.58, B + 2.12, zEnd - 0.04, dx + 0.58, B + 2.22, zEnd, { color: '#4a4c48' });
    if (!dq) ik.box('metal', dx - 0.5, B, zEnd - 0.03, dx + 0.5, B + 2.12, zEnd, { color: '#4a4c48' });
    if (!dq) {
      ik.box('metal', dx - 0.48, B + 0.02, zEnd - 0.07, dx + 0.48, B + 2.12, zEnd - 0.03, { color: '#6c6e66' });
      ik.box('chrome', dx + 0.3, B + 1.0, zEnd - 0.12, dx + 0.4, B + 1.06, zEnd - 0.07, { color: '#9a9a9a' });
      ik.box('glow', dx - 0.46, B + 0.004, zEnd - 0.09, dx + 0.46, B + 0.014, zEnd - 0.0, { color: glowC('#ffe9c8', 2.4) });   // light under the door
      ik.light(-4.6, B + 2.2, 32.5, { color: '#ffcf96', k: 2.2, dist: 8 });
      ik.spot('altgeld-dq-door', dx, zEnd - 0.9, 'A locked door', (g) => toast(g, 'Locked', 'A faint hum, and... is that vanilla?'), { y: B, r: 1.4 });
    } else {
      // the door stands open against the corridor wall
      ik.box('metal', dx - 0.5, B + 0.02, zEnd - 0.95, dx - 0.46, B + 2.12, zEnd - 0.05, { color: '#6c6e66' });
      dairyQueen();
    }
    // the flickering bulb (its own small mesh, so it can blink)
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: glowC('#ffcf88', 4.2) }));
    fl.position.set(-4.1, bt - 0.21, 26.0); ik.root.add(fl); ik.textMeshes.push(fl);
    let ph = 0;
    ik.onUpdate((dt, t) => { ph += dt; const on = Math.sin(t * 13.0) + Math.sin(t * 3.7) > -0.6 || (ph % 4.7) > 0.4; fl.material.color.copy(glowC('#ffcf88', on ? 4.2 : 0.4)); });
  }

  // ============================================================== the secret Dairy Queen (only when revealed)
  function dairyQueen() {
    const x0 = -9.2, x1 = -1.6, z0 = 36.6, z1 = 43.0, top = B + 2.8, RED = '#c8102e', BLUE = '#1e4fa3';
    ik.floor('checker', x0, z0, x1, z1, B, { color: '#f0e7e4' });
    ik.ceiling('ceiling', x0, z0, x1, z1, top, {});
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, -5.6, z0 - 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', -3.6, z0 - 0.1, x1 + 0.1, z0 - 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x0 - 0.1, z0 - 0.1, x0 - 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x1 + 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    ik.wall('plaster', x0 - 0.1, z1 + 0.1, x1 + 0.1, z1 + 0.1, B, top, { color: '#f5f2ee' });
    // red wainscot and a blue stripe all round
    const band = (y0, y1, col) => { ik.box('paint', x0, y0, z0, x0 + 0.02, y1, z1, { color: col }); ik.box('paint', x1 - 0.02, y0, z0, x1, y1, z1, { color: col }); ik.box('paint', x0, y0, z1 - 0.02, x1, y1, z1, { color: col }); ik.box('paint', x0, y0, z0, -5.65, y1, z0 + 0.02, { color: col }); ik.box('paint', -3.55, y0, z0, x1, y1, z0 + 0.02, { color: col }); };
    band(B, B + 1.0, RED); band(B + 1.08, B + 1.2, BLUE);
    // the counter, red with a white top, the soft-serve machine and the rest behind it
    ik.counter(-5.0, 41.4, 5.0, 0, { y: B, body: 'paint', bodyColor: RED, top: 'plastic', topColor: '#f4f4f2', register: true });
    ik.box('paint', -7.5, B + 0.75, 41.06, -2.5, B + 0.86, 41.08, { color: BLUE });
    const sx = -4.2, sz = 42.55;
    ik.boxC('chrome', sx, B + 0.9, sz, 0.75, 0.95, 0.6, { color: '#d9dcde' });
    ik.boxC('metal', sx, B + 1.85, sz, 0.75, 0.06, 0.6, { color: '#3a3b3e' });
    for (const d of [-0.2, 0, 0.2]) { ik.cyl('chrome', sx + d, B + 1.25, sz - 0.33, 0.035, 0.05, 0.12, { color: '#cfd3d6', seg: 10 }); ik.tube('metal', [sx + d, B + 1.52, sz - 0.31], [sx + d, B + 1.7, sz - 0.45], 0.015, 5); }
    ik.box('glow', sx - 0.3, B + 1.55, sz - 0.305, sx + 0.3, B + 1.7, sz - 0.3, { color: glowC('#8fd0ff', 1.6) });
    ik.box('steel', sx - 0.35, B + 1.06, sz - 0.42, sx + 0.35, B + 1.08, sz - 0.25, {});
    // Blizzard spindle mixer, the dipping well, a cone dispenser, cups
    ik.boxC('steel', -6.3, B + 1.08, 42.5, 0.35, 0.7, 0.35, { color: '#c9ccce' });
    ik.tube('chrome', [-6.3, B + 1.55, 42.38], [-6.3, B + 1.25, 42.38], 0.012, 6);
    ik.cyl('plastic', -6.3, B + 1.08, 42.38, 0.06, 0.07, 0.15, { color: '#f2f2f0', seg: 10 });
    ik.boxC('steel', -2.9, B + 1.05, 42.5, 0.6, 0.12, 0.4, { color: '#b9bdbf' });
    ik.box('matte', -3.15, B + 1.17, 42.35, -2.65, B + 1.18, 42.65, { color: '#3a1f12' });
    for (let i = 0; i < 4; i++) ik.cyl('plastic', -7.6 + i * 0.12, B + 1.06, 42.75, 0.045, 0.02, 0.12 + i * 0.0, { color: '#e9c48a', seg: 8 });
    ik.boxC('chrome', -7.1, B + 1.06, 42.75, 0.12, 0.5, 0.12, { color: '#c9ccce' });
    for (let i = 0; i < 6; i++) ik.cyl('plastic', -7.9 + (i % 3) * 0.1, B + 1.06 + Math.floor(i / 3) * 0.12, 42.5, 0.045, 0.04, 0.11, { color: i % 2 ? RED : '#ffffff', seg: 8 });
    // the freezer: a glass-lidded chest glowing cold, and the novelty case with Dilly Bars
    { const fx = -8.45, fz = 41.4, fl = 1.4;
      ik.boxC('paint', fx, B, fz, 0.9, 0.85, fl, { color: '#f2f2f2', collide: true });
      ik.box('glow', fx - 0.4, B + 0.85, fz - fl / 2 + 0.05, fx + 0.4, B + 0.86, fz + fl / 2 - 0.05, { color: glowC('#cfeaff', 1.8) });
      ik.box('glass', fx - 0.42, B + 0.86, fz - fl / 2, fx + 0.42, B + 0.9, fz + fl / 2, {});
      for (let i = 0; i < 8; i++) ik.box('plastic', fx - 0.35 + (i % 2) * 0.38, B + 0.86, fz - 0.6 + Math.floor(i / 2) * 0.3, fx - 0.03 + (i % 2) * 0.38, B + 0.88, fz - 0.42 + Math.floor(i / 2) * 0.3, { color: i % 3 ? '#5a2a18' : '#e1c07a' }); }
    ik.fridge(-2.1, 37.6, 0.9, -Math.PI / 2, { y: B });
    // two little tables and stools
    for (const [x, z] of [[-6.9, 38.0], [-2.8, 39.4]]) { ik.roundTable(x, z, 0.4, { y: B, top: 'plastic', topColor: '#f4f4f2', leg: 'chrome' }); ik.stool(x - 0.6, z, { y: B, h: 0.5, color: RED }); ik.stool(x + 0.6, z, { y: B, h: 0.5, color: BLUE }); }
    // signs: the logo, the menu, a framed clipping, the OPEN neon
    ik.text('', -5.0, B + 2.42, z1 - 0.03, { w: 1.3, h: 0.62, ry: Math.PI, bg: null, glow: 1.25, lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = RED; g.beginPath(); g.ellipse(W / 2, Hh / 2, W * 0.47, Hh * 0.44, 0, 0, 7); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = Hh * 0.04; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 italic ${Hh * 0.55}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DQ', W / 2, Hh * 0.54);
    } });
    ik.text('', -6.85, B + 1.95, z1 - 0.03, { w: 2.2, h: 1.0, ry: Math.PI, bg: '#ffffff', glow: 1.15, lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = BLUE; g.fillRect(0, 0, W, Hh * 0.2); g.fillStyle = '#ffffff'; g.font = `900 ${Hh * 0.13}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BLIZZARD® TREATS', W / 2, Hh * 0.11);
      const it = [['Oreo® Cookie', '4.99'], ['Cookie Dough', '4.99'], ['M&M’s®', '4.99'], ['Reese’s®', '4.99'], ['Choco Brownie', '5.29'], ['π Cheesecake', '3.14']];
      g.font = `700 ${Hh * 0.085}px Arial, sans-serif`;
      it.forEach(([n, p], i) => { const y = Hh * (0.31 + i * 0.12); g.textAlign = 'left'; g.fillStyle = i === 5 ? RED : '#1b1b1b'; g.fillText(n, W * 0.06, y); g.textAlign = 'right'; g.fillStyle = RED; g.fillText(p, W * 0.94, y); });
    } });
    ik.text('', -3.15, B + 1.95, z1 - 0.03, { w: 2.2, h: 1.0, ry: Math.PI, bg: '#ffffff', glow: 1.15, lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = RED; g.fillRect(0, 0, W, Hh * 0.2); g.fillStyle = '#ffffff'; g.font = `900 ${Hh * 0.13}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CONES & NOVELTIES', W / 2, Hh * 0.11);
      const it = [['Vanilla cone', '2.49'], ['Dipped cone', '2.99'], ['Twist cone', '2.49'], ['Dilly® Bar', '1.99'], ['Hot fudge sundae', '3.79'], ['Shake', '4.49']];
      g.font = `700 ${Hh * 0.085}px Arial, sans-serif`;
      it.forEach(([n, p], i) => { const y = Hh * (0.31 + i * 0.12); g.textAlign = 'left'; g.fillStyle = '#1b1b1b'; g.fillText(n, W * 0.06, y); g.textAlign = 'right'; g.fillStyle = BLUE; g.fillText(p, W * 0.94, y); });
    } });
    ik.text('', x1 - 0.045, B + 1.75, 40.2, { w: 0.6, h: 0.75, ry: -Math.PI / 2, bg: '#f1ead8', lines: [''], draw: (g, W, Hh) => {
      g.fillStyle = '#1b1b1b'; g.font = `900 ${Hh * 0.055}px Georgia, serif`; g.textAlign = 'center'; g.fillText('THE DAILY ILLINI', W / 2, Hh * 0.08);
      g.fillRect(W * 0.05, Hh * 0.1, W * 0.9, 2);
      g.font = `700 ${Hh * 0.05}px Georgia, serif`; g.fillText('Pop-up Dairy Queen', W / 2, Hh * 0.18); g.fillText('at Altgeld Hall', W / 2, Hh * 0.24);
      g.font = `500 ${Hh * 0.035}px Georgia, serif`; g.fillText('April 22, 2024', W / 2, Hh * 0.3);
      g.fillStyle = '#a7a59c'; g.fillRect(W * 0.1, Hh * 0.34, W * 0.8, Hh * 0.28);
      g.fillStyle = '#6f6d66'; for (let i = 0; i < 9; i++) g.fillRect(W * 0.1, Hh * (0.67 + i * 0.033), W * (0.5 + (i % 3) * 0.13), 3);
    } });
    ik.box('wood', x1 - 0.04, B + 1.33, 39.85, x1, B + 2.17, 40.55, { color: '#2a2a2a' });
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.32), new THREE.MeshBasicMaterial({ transparent: true, map: (() => { const [c, g] = mk(256, 92); g.strokeStyle = '#ff2a3a'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeRect(10, 10, 236, 72); g.fillStyle = '#ff3b4b'; g.font = '900 54px "Arial Rounded MT Bold", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 128, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), color: new THREE.Color(2.2, 2.2, 2.2) }));
    neon.position.set(x0 + 0.03, B + 1.85, 38.6); neon.rotation.y = Math.PI / 2; ik.root.add(neon); ik.textMeshes.push(neon);
    ik.onUpdate((dt, t) => { const k = 2.0 + Math.sin(t * 50) * 0.08 + (Math.sin(t * 0.9) > 0.97 ? -1.2 : 0); neon.material.color.setScalar(k); });
    // the courtyard door from inside (the "mysterious basement door" in the west wall)
    ik.box('wood', x0, B, 38.7, x0 + 0.06, B + 2.05, 39.7, { color: '#3a2c22' });
    ik.box('glow', x0 + 0.065, B + 1.45, 38.95, x0 + 0.07, B + 1.85, 39.45, { color: glowC('#dfeaf5', 1.4) });
    ik.light(-5.2, top - 0.35, 39.8, { color: '#f2f6ff', k: 6, dist: 10 });
    for (const [x, z] of [[-7, 38.5], [-3.2, 38.5], [-5.1, 40.3]]) ik.lightPanel(x, top, z, 1.2, 0.6, { k: 3.0 });
    ik.npc(-5.0, 42.15, { y: B, ry: Math.PI, pose: 'serve', name: 'DQ crew', seed: 999, say: ['Welcome to Dairy Queen. Yes, the one in Altgeld. No, you didn’t see us.', 'Blizzard? We flip it upside down. If it falls out, it’s free.', 'The π Cheesecake is 3.14. Obviously.'] });
    ik.spot('altgeld-dq', -5.0, 40.4, 'Order at the counter', (g) => toast(g, 'Dairy Queen (Altgeld basement)', 'One Blizzard, handed over upside down to prove it. The freezers hum. The legend was real all along.', 5200), { y: B, r: 1.6 });
    let told = false;
    ik.onUpdate((dt, t, g, it) => {
      if (told || !g || !g.player || !it || !it.T) return;
      const [wx, wz] = it.T([-5.2, 38.4]); const P = g.player.pos;
      if (P.y < -1.5 && Math.hypot(P.x - wx, P.z - wz) < 2.2) { told = true; toast(g, 'Dairy Queen', 'Freezers hum. Vanilla in the air. It was here all along.', 3800); }
    });
  }
}
