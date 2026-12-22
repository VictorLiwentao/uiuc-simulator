// Street life: storefronts (display windows with lit interiors, doors, awnings, name boards), raised curbs and parking
// lanes with parked cars, traffic signals that cycle, stop signs, street-name blades, MTD stops and shelters, hydrants,
// bins, news boxes, parking meters, utility poles with sagging wires and cafe tables.
// Data: the baked "street" key (tools/build_world.py). Everything near the focus is rebuilt as it moves (time-sliced),
// in five meshes: one BatchedMesh of props, one merged dressing mesh, display windows, flat curb strips and wires.
import * as THREE from 'three';
import { raisedStrip, segsNear } from './surface.js';
import { fixKerbParking, gridH } from './ground.js';
import { GLSL_TEX, texUniforms } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_WEATHER } from './materials.js';
import { GLSL_EDGES } from './edges-glsl.js';
import { LANDMARK_IDS } from './landmarks/index.js';
import { onLandmarks } from './lmwatch.js';
import { isHallsOwnShop } from './interiors/hall-doors.js';
import { GLSL_TERRAIN, TU, lieFlat } from './terrain.js';
import { carParts, CAR_KINDS, CAR_SIZE, carPaint } from './vehicles.js';

// ---------------------------------------------------------------- small helpers
function hi(n) { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
const h2 = (a, b) => hi((a | 0) * 7919 + (b | 0) * 104729 + 17);
const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const yawTo = (dx, dz) => Math.atan2(dx, dz);   // rotation.y that turns local +z towards (dx, dz)

// ---------------------------------------------------------------- template geometry (position, normal, uv, color, aFx)
// aFx.x: 0 plain 1 car paint (tinted) 2 glass 3 warm lamp 4/5/6 signal red/amber/green 7/8 walk/hand 9 metal 10 rubber
//        11 STOP decal 12 bus plate 13 lit poster 14 tail light 15 head light 16 tinted matte 17 chalk menu
// aFx.y: roughness override (0 = default)
function paint(geo, hex, fx = 0, rough = 0) {
  if (!geo.index) { const n = geo.attributes.position.count, idx = []; for (let i = 0; i < n; i++) idx.push(i); geo.setIndex(idx); }
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
  const n = geo.attributes.position.count, c = new THREE.Color(hex);
  const col = new Float32Array(n * 3), f = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; f[i * 2] = fx; f[i * 2 + 1] = rough; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aFx', new THREE.BufferAttribute(f, 2));
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return geo;
}
const B = (w, h, d, x, y, z, hex, fx, r) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, fx, r);
const C = (r0, r1, h, x, y, z, hex, seg = 8, fx, r) => paint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z), hex, fx, r);
const merge = (parts) => mergeGeometries(parts.filter(Boolean));

const GALV = '#ffffff'; // tinted per instance (fx 16)
// cars (vehicles.js): each part role drawn with its own colour and fx; the paint is white, tinted per car
const CAR_FX = { paint: ['#ffffff', 1], glass: ['#1b2329', 2], trim: ['#17181a', 0, 0.55], dark: ['#0b0c0d', 0, 0.9], chrome: ['#d4d8dc', 9, 0.2],
  rim: ['#b9bec4', 9, 0.3], rubber: ['#151617', 10], head: ['#e8eef2', 15], tail: ['#8e1010', 14], amber: ['#c26a12', 0, 0.3], plate: ['#e9e6dc', 0, 0.5] };
function carGeo(kind, low = false) {
  return merge(carParts(CAR_KINDS[kind], low).map(({ g, role }) => { const [hex, fx, r] = CAR_FX[role]; return paint(g, hex, fx, r || 0); }));
}

function buildTemplates() {
  const T = {};
  const HY = '#b72f22', POST = '#8f9496';
  T.hydrant = merge([
    C(0.19, 0.21, 0.08, 0, 0.04, 0, '#8d877c', 9),
    C(0.13, 0.14, 0.56, 0, 0.36, 0, HY, 9, 0, 0.5),
    C(0.165, 0.165, 0.06, 0, 0.64, 0, HY, 9, 0, 0.5),
    C(0.09, 0.14, 0.15, 0, 0.74, 0, HY, 9, 0, 0.5),
    C(0.035, 0.045, 0.06, 0, 0.84, 0, '#d9d5cb', 5),
    paint(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 8).rotateZ(Math.PI / 2).translate(0, 0.47, 0), HY, 0, 0.5),
    paint(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10).rotateX(Math.PI / 2).translate(0, 0.45, 0.16), '#e4e0d6', 9),
    paint(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8).rotateZ(Math.PI / 2).translate(0.21, 0.47, 0), '#e4e0d6', 9),
    paint(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8).rotateZ(Math.PI / 2).translate(-0.21, 0.47, 0), '#e4e0d6', 9),
  ]);
  T.can = merge([
    C(0.3, 0.27, 0.86, 0, 0.45, 0, '#1d2421', 12, 9, 0.5),
    C(0.32, 0.32, 0.05, 0, 0.88, 0, '#2a302d', 12, 9),
    paint(new THREE.SphereGeometry(0.3, 12, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(0, 0.9, 0), '#232a27', 9),
    B(0.2, 0.12, 0.05, 0, 0.98, 0.25, '#0b0c0c'),
    C(0.28, 0.3, 0.03, 0, 0.015, 0, '#1a1d1c', 10),
  ]);
  T.box = merge([
    B(0.46, 0.6, 0.42, 0, 0.75, 0, '#ffffff', 16, 0.45),
    B(0.36, 0.22, 0.012, 0, 0.84, 0.216, '#20262b', 2),
    B(0.47, 0.06, 0.44, 0, 1.08, 0.0, '#ffffff', 16, 0.45),
    B(0.1, 0.08, 0.02, 0.12, 0.63, 0.215, '#c9ccce', 9),
    ...[[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].map(([x, z]) => B(0.035, 0.45, 0.035, x, 0.225, z, '#2b2d2f', 9)),
  ]);
  T.meter = merge([
    C(0.035, 0.04, 1.12, 0, 0.56, 0, '#3a3e42', 8, 9),
    B(0.19, 0.3, 0.13, 0, 1.27, 0, '#50565b', 9, 0.4),
    paint(new THREE.SphereGeometry(0.085, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 1.33, 0.06), '#202a30', 2),
    B(0.21, 0.04, 0.15, 0, 1.44, 0, '#3a3e42', 9),
    B(0.08, 0.05, 0.02, 0, 1.18, 0.07, '#d0b040', 9),
  ]);
  T.stop = merge([
    B(0.06, 2.3, 0.04, 0, 1.15, -0.035, POST, 9),
    paint(new THREE.CircleGeometry(0.38, 8, Math.PI / 8).translate(0, 2.1, 0), '#ffffff', 11),
    paint(new THREE.CircleGeometry(0.38, 8, Math.PI / 8).rotateY(Math.PI).translate(0, 2.1, -0.012), '#a7abad', 9),
  ]);
  T.bladePost = merge([C(0.04, 0.045, 3.15, 0, 1.575, 0, POST, 8, 9), C(0.05, 0.03, 0.06, 0, 3.17, 0, POST, 8, 9)]);
  T.busSign = merge([
    C(0.04, 0.04, 2.95, 0, 1.475, 0, POST, 8, 9),
    paint(new THREE.PlaneGeometry(0.46, 0.62).translate(0, 2.45, 0.03), '#ffffff', 12),
    paint(new THREE.PlaneGeometry(0.46, 0.62).rotateY(Math.PI).translate(0, 2.45, 0.025), '#b8bcbe', 9),
    B(0.08, 0.3, 0.06, 0, 1.35, 0.04, '#2d3a5a'),
  ]);
  const shelter = [];
  const FR = '#2d3236';
  for (const [x, z] of [[-1.75, -0.7], [1.75, -0.7], [-1.75, 0.55], [1.75, 0.55]]) shelter.push(B(0.07, 2.4, 0.07, x, 1.2, z, FR, 9));
  shelter.push(paint(new THREE.BoxGeometry(3.9, 0.09, 1.75).rotateX(0.05).translate(0, 2.45, -0.05), FR, 9));
  shelter.push(B(3.5, 1.75, 0.02, 0, 1.2, -0.7, '#1e282d', 2));
  shelter.push(B(0.02, 1.75, 1.1, -1.75, 1.2, -0.12, '#1e282d', 2));
  shelter.push(B(0.05, 1.72, 1.17, 1.76, 1.15, -0.12, FR, 9));
  shelter.push(B(0.09, 1.6, 1.05, 1.76, 1.15, -0.12, '#ffffff', 13));
  shelter.push(B(2.1, 0.05, 0.38, -0.2, 0.47, -0.45, '#7a5a3c'), B(0.05, 0.45, 0.3, -1.1, 0.23, -0.45, FR, 9), B(0.05, 0.45, 0.3, 0.7, 0.23, -0.45, FR, 9));
  shelter.push(B(3.7, 0.12, 0.05, 0, 2.3, 0.82, '#13294b'));
  T.shelter = merge(shelter);
  T.bench = merge([
    B(1.9, 0.06, 0.42, 0, 0.46, 0, '#7a5a3c'), B(1.9, 0.32, 0.05, 0, 0.72, -0.2, '#7a5a3c'),
    B(0.08, 0.46, 0.42, -0.8, 0.23, 0, '#2b2e30', 9), B(0.08, 0.46, 0.42, 0.8, 0.23, 0, '#2b2e30', 9),
  ]);
  // traffic signals
  T.sigPole = merge([C(0.15, 0.2, 7.0, 0, 3.5, 0, GALV, 12, 16, 0.45), B(0.6, 0.12, 0.6, 0, 0.06, 0, '#8d877c'), C(0.17, 0.17, 0.25, 0, 6.2, 0, GALV, 12, 16), C(0.06, 0.12, 0.2, 0, 7.1, 0, GALV, 8, 16)]);
  T.sigArm = merge([paint(new THREE.CylinderGeometry(0.075, 0.11, 1.0, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), GALV, 16, 0.45)]);
  T.sigPed = merge([C(0.09, 0.11, 3.5, 0, 1.75, 0, GALV, 10, 16, 0.45), B(0.4, 0.1, 0.4, 0, 0.05, 0, '#8d877c')]);
  const head = [B(0.06, 0.12, 0.06, 0, -0.06, 0, '#1a1b1c'), B(0.34, 1.0, 0.24, 0, -0.62, 0, '#2c2d22', 0, 0.5), B(0.58, 1.22, 0.02, 0, -0.62, -0.13, '#101010', 0, 0.7)];
  [[-0.3, 4, '#3a0806'], [-0.62, 5, '#3a2504'], [-0.94, 6, '#06301a']].forEach(([y, fx, c]) => {
    head.push(paint(new THREE.CircleGeometry(0.115, 16).translate(0, y, 0.122), c, fx));
    head.push(B(0.28, 0.02, 0.22, 0, y + 0.13, 0.22, '#141414'), B(0.02, 0.14, 0.2, -0.13, y + 0.06, 0.22, '#141414'), B(0.02, 0.14, 0.2, 0.13, y + 0.06, 0.22, '#141414'));
  });
  T.sigHead = merge(head);
  T.pedHead = merge([
    B(0.34, 0.36, 0.2, 0, -0.2, 0, '#2c2d22', 0, 0.5),
    paint(new THREE.PlaneGeometry(0.26, 0.28).translate(0, -0.2, 0.101), '#050505', 7),
    paint(new THREE.PlaneGeometry(0.26, 0.28).translate(0, -0.2, 0.1015), '#050505', 8),
    B(0.36, 0.02, 0.16, 0, -0.01, 0.15, '#141414'),
  ]);
  // utility poles
  const WOOD = '#6e5c48';
  const util = [C(0.12, 0.17, 11, 0, 5.5, 0, WOOD, 8, 0, 0.95), B(2.4, 0.11, 0.11, 0, 10.2, 0, '#5d4b39', 0, 0.95),
    paint(new THREE.BoxGeometry(0.05, 0.05, 1.0).rotateX(0.0).rotateZ(0.75).translate(-0.4, 9.85, 0), '#4a4d50', 9),
    paint(new THREE.BoxGeometry(0.05, 0.05, 1.0).rotateZ(-0.75).translate(0.4, 9.85, 0), '#4a4d50', 9)];
  for (const x of [-1.05, 0.0, 1.05]) util.push(C(0.045, 0.055, 0.18, x, 10.35, 0, '#cfd3d4', 8, 0, 0.3));
  util.push(B(0.18, 0.12, 0.12, 0, 8.6, 0.16, '#3d4042', 9));
  T.util = merge(util);
  T.utilTx = merge([...util.map(g => g.clone()), C(0.26, 0.26, 0.8, 0.0, 8.0, 0.36, '#8d9397', 12, 9, 0.5), C(0.28, 0.28, 0.05, 0, 8.42, 0.36, '#7b8185', 12, 9)]);
  const tower = [C(0.28, 0.5, 22, 0, 11, 0, '#8a9095', 10, 9, 0.6)];
  for (const [y, s] of [[20, 1], [17.5, -1], [15, 1]]) tower.push(B(2.4, 0.18, 0.18, s * 1.2, y, 0, '#8a9095', 9), C(0.06, 0.06, 0.9, s * 2.3, y - 0.45, 0, '#c7ccce', 8));
  T.tower = merge(tower);
  // cars
  // car0 sedan, car1 SUV, car2 hatchback, car3 pickup, car4 minivan; L: the far version
  CAR_KINDS.forEach((k, i) => { T['car' + i] = carGeo(i); T['car' + i + 'L'] = carGeo(i, true); });
  // cafe furniture and menu board
  const chair = (x, z, a) => {
    const g = merge([B(0.4, 0.04, 0.4, 0, 0.45, 0, '#2b2e30', 9), B(0.4, 0.4, 0.03, 0, 0.67, -0.19, '#2b2e30', 9),
      B(0.03, 0.45, 0.03, -0.17, 0.225, -0.17, '#2b2e30', 9), B(0.03, 0.45, 0.03, 0.17, 0.225, -0.17, '#2b2e30', 9),
      B(0.03, 0.45, 0.03, -0.17, 0.225, 0.17, '#2b2e30', 9), B(0.03, 0.45, 0.03, 0.17, 0.225, 0.17, '#2b2e30', 9)]);
    g.rotateY(a); g.translate(x, 0, z); return g;
  };
  const table = [C(0.36, 0.36, 0.03, 0, 0.74, 0, '#d9d4c8', 12, 0, 0.4), C(0.03, 0.03, 0.72, 0, 0.36, 0, '#2b2e30', 6, 9), C(0.22, 0.24, 0.03, 0, 0.015, 0, '#2b2e30', 8, 9), chair(0, -0.62, 0), chair(0, 0.62, Math.PI)];
  T.cafe = merge(table.map(g => g.clone()));
  T.cafeUmb = merge([...table.map(g => g.clone()), C(0.025, 0.025, 2.2, 0, 1.1, 0, '#d8d8d4', 6, 9), C(0.02, 1.25, 0.42, 0, 2.15, 0, '#ffffff', 10, 16, 0.85), C(1.25, 1.22, 0.12, 0, 1.88, 0, '#ffffff', 10, 16, 0.85)]);
  const af = (s) => paint(new THREE.BoxGeometry(0.58, 0.92, 0.03).translate(0, 0.46, 0).rotateX(-0.2 * s).translate(0, 0, 0.18 * s), '#ffffff', 17, 0.8);
  T.aframe = merge([af(1), af(-1)]);
  return T;
}

// ---------------------------------------------------------------- the text atlas (signs, blades, decals)
// One round (everything around the player) needs at most some 20 cells on High and 7 on Low, on the busiest corners; the
// rest keeps the signs you walked past, so coming back draws nothing. When cells are drawn the whole sheet goes to the
// graphics card again, so it is no bigger than that: 24 cells on Low, 56 above (it was 120: 22 MB, and 17 MB a time).
const ATLAS = 2048, SW = 512, SH = 64, TOP = 128, COLS = ATLAS / SW;
const sheetH = (quality) => (quality === 'low' ? 512 : 1024);
// special regions in canvas pixels [x, y, w, h]
const REG = { stop: [0, 0, 128, 128], bus: [128, 0, 96, 128], poster: [224, 0, 96, 128], menu: [320, 0, 96, 128], walk: [416, 0, 64, 64], hand: [416, 64, 64, 64], open: [480, 0, 256, 64], poster2: [736, 0, 96, 128] };
const regUV = ([x, y, w, h], H) => new THREE.Vector4(x / ATLAS, 1 - (y + h) / H, w / ATLAS, h / H);
const FONT = {
  serif: (s) => `600 ${s}px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`,
  sans: (s) => `700 ${s}px "Avenir Next", "Helvetica Neue", "Segoe UI", Arial, sans-serif`,
  cond: (s) => `700 ${s}px "Avenir Next Condensed", "DIN Condensed", "Arial Narrow", "Roboto Condensed", sans-serif`,
  slab: (s) => `700 ${s}px Rockwell, "Roboto Slab", "Courier New", serif`,
  script: (s) => `italic 700 ${s}px "Snell Roundhand", "Brush Script MT", "Segoe Script", "Apple Chancery", cursive`,
  geo: (s) => `500 ${s}px Futura, "Century Gothic", "Trebuchet MS", sans-serif`,
  didot: (s) => `400 ${s}px Didot, "Bodoni 72", "Bodoni MT", "Times New Roman", serif`,
  type: (s) => `400 ${s}px "American Typewriter", "Courier New", monospace`,
  road: (s) => `600 ${s}px "Highway Gothic", "DIN Alternate", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`,
};
// sign styles per category: 0 cafe 1 restaurant 2 fast food 3 bar 4 retail 5 grocery/pharmacy 6 service 7 venue
const STY = [
  [{ bg: '#1f3b2d', fg: '#efe6cf', f: 'script' }, { bg: '#f2ead8', fg: '#3b2a1e', f: 'serif' }, { bg: '#3b2a1e', fg: '#f2d9a6', f: 'geo', up: 1 }, { bg: '#d9cdb4', fg: '#1d2a36', f: 'type' }, { bg: '#7b2d26', fg: '#fbefd9', f: 'script' }],
  [{ bg: '#1b1b1b', fg: '#e8c77a', f: 'serif', up: 1 }, { bg: '#6d1f1f', fg: '#f4ead8', f: 'serif' }, { bg: '#f4ede0', fg: '#7a1f1a', f: 'slab' }, { bg: '#20343f', fg: '#f6efe0', f: 'geo', up: 1 }, { bg: '#2c4a32', fg: '#f3e7c9', f: 'slab', up: 1 }],
  [{ bg: '#c8281e', fg: '#ffffff', f: 'sans', lit: 1 }, { bg: '#f6c21a', fg: '#7a1410', f: 'sans', lit: 1 }, { bg: '#ffffff', fg: '#d0201b', f: 'sans', lit: 1 }, { bg: '#1c5d2e', fg: '#ffffff', f: 'cond', lit: 1, up: 1 }, { bg: '#2b2b2b', fg: '#ffcf3f', f: 'cond', lit: 1, up: 1 }],
  [{ bg: '#101512', fg: '#d9b45a', f: 'serif', up: 1 }, { bg: '#2b4a2f', fg: '#efe2c0', f: 'slab' }, { bg: '#3a1414', fg: '#f0d8a8', f: 'type', up: 1 }, { bg: '#16233a', fg: '#f2c14e', f: 'geo', up: 1, lit: 1 }],
  [{ bg: '#ffffff', fg: '#111111', f: 'didot', up: 1 }, { bg: '#111111', fg: '#ffffff', f: 'geo', up: 1 }, { bg: '#26425e', fg: '#ffffff', f: 'sans' }, { bg: '#e8e2d4', fg: '#283a2c', f: 'serif' }, { bg: '#13294b', fg: '#ff7a2f', f: 'sans', up: 1 }],
  [{ bg: '#ffffff', fg: '#c8102e', f: 'sans', lit: 1 }, { bg: '#0f5e9c', fg: '#ffffff', f: 'sans', lit: 1 }, { bg: '#1f7a3a', fg: '#ffffff', f: 'sans', lit: 1 }],
  [{ bg: '#1e2b3c', fg: '#f2f2f2', f: 'sans' }, { bg: '#f5f3ee', fg: '#203040', f: 'geo' }, { bg: '#5a2040', fg: '#ffffff', f: 'serif' }, { bg: '#2f3b33', fg: '#e9e3d3', f: 'cond', up: 1 }],
  [{ bg: '#5b1a1a', fg: '#ffe7b0', f: 'geo', lit: 1, up: 1 }, { bg: '#14213d', fg: '#f5e6c8', f: 'serif', lit: 1 }],
];
const AWN = ['#1f4d34', '#6b1c23', '#1c2c4a', '#202020', '#c45a1a', '#2a6d6a', '#8a7a5a', '#b3261e', '#3b5d2a', '#5a3b6b', '#13294b'];
const FRAME = ['#1c1d1f', '#3a3a36', '#8d9196', '#e9e6de', '#244233', '#5a1f1f', '#1c1d1f', '#3a3a36'];
const carColor = carPaint;   // the shared car colours (vehicles.js)
// which body parks here: sedans most, then SUVs, hatchbacks, minivans and pickups
const carKindAt = (r) => r < 0.42 ? 0 : r < 0.64 ? 1 : r < 0.8 ? 2 : r < 0.92 ? 4 : 3;

class Atlas {
  constructor(renderer, H) {
    this.H = H; this.n = COLS * (H - TOP) / SH;
    this.cv = document.createElement('canvas'); this.cv.width = ATLAS; this.cv.height = H;
    this.g = this.cv.getContext('2d');
    this.g.fillStyle = '#808080'; this.g.fillRect(0, 0, ATLAS, H);
    this.drawSpecial();
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.generateMipmaps = true;
    this.key = new Array(this.n).fill(null); this.slot = new Map(); this.dirty = false;
    this.used = new Int32Array(this.n).fill(-1); this.round = 0;
  }
  slotRect(i) { return [(i % COLS) * SW, TOP + Math.floor(i / COLS) * SH, SW, SH]; }
  // UV rectangle for the used part of a slot
  uv(i, w) { const [x, y] = this.slotRect(i); return [x / ATLAS, 1 - (y + SH) / this.H, w / ATLAS, SH / this.H]; }
  // Returns the slot for key (drawing it if new); null when the atlas is full this round.
  // A new key takes the least recently used slot that this round has not claimed.
  get(key, draw, keep) {
    if (!keep.round) keep.round = ++this.round;
    let i = this.slot.get(key);
    if (i !== undefined) { keep.add(i); this.used[i] = keep.round; return i; }
    let k = -1, best = Infinity;
    for (let j = 0; j < this.n; j++) if (!keep.has(j) && this.used[j] < best) { best = this.used[j]; k = j; }
    if (k >= 0) {
      this.used[k] = keep.round;
      if (this.key[k] !== null) this.slot.delete(this.key[k]);
      this.key[k] = key; this.slot.set(key, k); keep.add(k);
      const [x, y] = this.slotRect(k);
      const g = this.g; g.save(); g.beginPath(); g.rect(x, y, SW, SH); g.clip(); draw(g, x, y); g.restore();
      this.dirty = true;
      return k;
    }
    return null;
  }
  // Fit text into a w x h box: shrink, then condense.
  text(g, s, font, cx, cy, w, h, color, opt = {}) {
    let size = Math.floor(h * (opt.scale || 0.72));
    g.font = font(size); let tw = g.measureText(s).width;
    while (tw > w && size > h * 0.42) { size -= 1; g.font = font(size); tw = g.measureText(s).width; }
    const sx = tw > w ? w / tw : 1;
    g.save(); g.translate(cx, cy); g.scale(sx, 1);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (opt.glow) { g.shadowColor = opt.glow; g.shadowBlur = opt.blur || 10; }
    if (opt.stroke) { g.lineWidth = opt.stroke[1]; g.strokeStyle = opt.stroke[0]; g.strokeText(s, 0, size * 0.04); }
    g.fillStyle = color; g.fillText(s, 0, size * 0.04);
    if (opt.glow) g.fillText(s, 0, size * 0.04);
    g.restore();
  }
  drawSign(label, st, pw) {
    return (g, x, y) => {
      g.fillStyle = st.bg; g.fillRect(x, y, pw, SH);
      // inner rule + subtle vertical gradient so boards do not look flat
      const gr = g.createLinearGradient(0, y, 0, y + SH); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
      g.fillStyle = gr; g.fillRect(x, y, pw, SH);
      if (!st.plain) { g.strokeStyle = st.fg; g.globalAlpha = 0.45; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, pw - 10, SH - 10); g.globalAlpha = 1; }
      const s = st.up ? label.toUpperCase() : label;
      if (st.up) g.letterSpacing = '2px';
      this.text(g, s, FONT[st.f], x + pw / 2, y + SH / 2, pw - 30, SH - 14, st.fg, { scale: st.f === 'script' ? 0.8 : 0.66 });
      g.letterSpacing = '0px';
    };
  }
  drawBlade(label, pw) {
    return (g, x, y) => {
      g.fillStyle = '#0d6b3c'; g.fillRect(x, y, pw, SH);
      g.strokeStyle = '#f4f6f2'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, pw - 8, SH - 8);
      this.text(g, label, FONT.road, x + pw / 2, y + SH / 2 + 1, pw - 24, SH - 16, '#f6f8f4', { scale: 0.8 });
    };
  }
  drawSpecial() {
    const g = this.g;
    // STOP octagon (fills the 128 px square; the template's uv covers the circle that holds it)
    { const [x, y, w] = REG.stop; const cx = x + w / 2, cy = y + w / 2;
      g.fillStyle = '#e8e8e4'; g.fillRect(x, y, w, w);
      const oct = (r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); };
      oct(64); g.fillStyle = '#f2f2ee'; g.fill(); oct(59); g.fillStyle = '#b8161b'; g.fill();
      this.text(g, 'STOP', FONT.road, cx, cy + 2, 100, 46, '#f6f6f2', { scale: 0.92 }); }
    // bus stop plate (generic, no operator logo)
    { const [x, y, w, h] = REG.bus;
      g.fillStyle = '#f3f3ef'; g.fillRect(x, y, w, h); g.fillStyle = '#1f3e8c'; g.fillRect(x, y, w, 34); g.fillRect(x, y + h - 14, w, 14);
      this.text(g, 'BUS', FONT.road, x + w / 2, y + 17, w - 12, 30, '#ffffff', { scale: 0.85 });
      // bus pictogram
      g.fillStyle = '#1b1b1b'; const bx = x + 18, by = y + 48; g.beginPath(); g.roundRect(bx, by, 60, 42, 6); g.fill();
      g.fillStyle = '#f3f3ef'; g.fillRect(bx + 6, by + 6, 48, 16); g.fillRect(bx + 8, by + 26, 10, 6); g.fillRect(bx + 42, by + 26, 10, 6);
      g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(bx + 14, by + 44, 6, 0, 7); g.arc(bx + 46, by + 44, 6, 0, 7); g.fill();
      this.text(g, 'STOP', FONT.road, x + w / 2, y + h - 24, w - 16, 18, '#1f3e8c', { scale: 0.9 }); }
    // shelter posters (abstract, no brands)
    const poster = (r, a, b, words) => { const [x, y, w, h] = r;
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x + w * 0.62, y + h * 0.36, w * 0.28, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h * 0.7, w, h * 0.3);
      this.text(g, words[0], FONT.geo, x + w / 2, y + h * 0.78, w - 10, 20, '#ffffff', { scale: 0.8 });
      this.text(g, words[1], FONT.sans, x + w / 2, y + h * 0.9, w - 10, 14, '#ffe9c4', { scale: 0.8 }); };
    poster(REG.poster, '#ff7a2f', '#7a1e4a', ['CU FALL', 'Arts fest']);
    poster(REG.poster2, '#2a6fb0', '#0c2140', ['Ride more', 'Bus every 10 min']);
    // chalk menu board
    { const [x, y, w, h] = REG.menu; g.fillStyle = '#1e2422'; g.fillRect(x, y, w, h); g.strokeStyle = '#6b4f35'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
      this.text(g, 'Today', FONT.script, x + w / 2, y + 22, w - 20, 26, '#f4f0e6', { scale: 0.9 });
      g.strokeStyle = 'rgba(240,236,226,0.75)'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const yy = y + 46 + i * 15; g.beginPath(); g.moveTo(x + 12, yy); g.lineTo(x + 30 + ((i * 37) % 40), yy); g.stroke(); g.beginPath(); g.moveTo(x + w - 26, yy); g.lineTo(x + w - 12, yy); g.stroke(); }
      g.fillStyle = '#e9a23b'; g.fillRect(x + 12, y + h - 18, 30, 4); g.fillStyle = '#7fc1d6'; g.fillRect(x + 48, y + h - 18, 30, 4); }
    // pedestrian signal symbols (white on black; the shader colours them)
    { const [x, y] = REG.walk; g.fillStyle = '#000'; g.fillRect(x, y, 64, 128); g.fillStyle = '#fff';
      g.beginPath(); g.arc(x + 32, y + 12, 6, 0, 7); g.fill(); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#fff';
      g.beginPath(); g.moveTo(x + 32, y + 22); g.lineTo(x + 30, y + 40); g.lineTo(x + 20, y + 56); g.moveTo(x + 30, y + 40); g.lineTo(x + 42, y + 56); g.moveTo(x + 32, y + 26); g.lineTo(x + 20, y + 36); g.moveTo(x + 32, y + 26); g.lineTo(x + 43, y + 34); g.stroke();
      const hy = y + 64; g.beginPath(); g.roundRect(x + 20, hy + 26, 26, 30, 8); g.fill();
      for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(x + 20 + i * 6.5, hy + 8 + (i === 0 || i === 3 ? 6 : 0), 5, 24, 3); g.fill(); }
      g.beginPath(); g.roundRect(x + 10, hy + 30, 14, 6, 3); g.fill(); }
    // OPEN neon
    { const [x, y, w, h] = REG.open; g.fillStyle = '#000'; g.fillRect(x, y, w, h);
      g.strokeStyle = '#ff2a3a'; g.lineWidth = 4; g.shadowColor = '#ff2a3a'; g.shadowBlur = 8; g.beginPath(); g.roundRect(x + 30, y + 6, w - 60, h - 12, 18); g.stroke(); g.shadowBlur = 0;
      this.text(g, 'OPEN', FONT.sans, x + w / 2, y + h / 2, w - 90, h - 22, '#ff5060', { glow: '#ff2030', blur: 10, scale: 0.9 }); }
  }
}

// ---------------------------------------------------------------- dynamic mesh builder
class MB {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.u = []; this.i = []; this.extra = null; }
  get nv() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, col, fx, fy, u, w) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); this.f.push(fx, fy); this.u.push(u, w); }
  // quad a b c d (any winding); normal decides the facing; uv per corner
  quad(a, b, c, d, nrm, col, fx = 0, fy = 0, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const k = this.nv;
    this.v(a[0], a[1], a[2], nrm[0], nrm[1], nrm[2], col, fx, fy, uv[0], uv[1]);
    this.v(b[0], b[1], b[2], nrm[0], nrm[1], nrm[2], col, fx, fy, uv[2], uv[3]);
    this.v(c[0], c[1], c[2], nrm[0], nrm[1], nrm[2], col, fx, fy, uv[4], uv[5]);
    this.v(d[0], d[1], d[2], nrm[0], nrm[1], nrm[2], col, fx, fy, uv[6], uv[7]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * nrm[0] + cy * nrm[1] + cz * nrm[2] >= 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  // box in a local frame: origin o, unit axes t (along), n (out), up = y. u0..u1 along t, w0..w1 along n, y0..y1
  box(o, t, n, u0, u1, w0, w1, y0, y1, col, fx = 0, fy = 0, front = null, sides = true) {
    const P = (u, w, y) => [o[0] + t[0] * u + n[0] * w, y, o[1] + t[1] * u + n[1] * w];
    const N = [n[0], 0, n[1]], S = [-n[0], 0, -n[1]], E = [t[0], 0, t[1]], Wv = [-t[0], 0, -t[1]];
    const f = front || { col, fx, fy };
    this.quad(P(u0, w1, y0), P(u1, w1, y0), P(u1, w1, y1), P(u0, w1, y1), N, f.col, f.fx, f.fy, f.uv);
    this.quad(P(u0, w0, y1), P(u1, w0, y1), P(u1, w1, y1), P(u0, w1, y1), [0, 1, 0], col, fx, fy);
    this.quad(P(u0, w0, y0), P(u1, w0, y0), P(u1, w1, y0), P(u0, w1, y0), [0, -1, 0], col, fx, fy);
    if (sides) {
      this.quad(P(u1, w0, y0), P(u1, w1, y0), P(u1, w1, y1), P(u1, w0, y1), E, col, fx, fy);
      this.quad(P(u0, w0, y0), P(u0, w1, y0), P(u0, w1, y1), P(u0, w0, y1), Wv, col, fx, fy);
      this.quad(P(u0, w0, y0), P(u1, w0, y0), P(u1, w0, y1), P(u0, w0, y1), S, col, fx, fy);
    }
  }
  geometry(old) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.f, 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    if (this.extra) for (const [k, arr, n] of this.extra) g.setAttribute(k, new THREE.Float32BufferAttribute(arr, n));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    if (old) old.dispose();
    return g;
  }
}
const col3 = (hex) => new THREE.Color(hex);

// ---------------------------------------------------------------- materials
function patchCommon(sh, atlas, regions) {
  sh.uniforms.uNight = U.uNight; sh.uniforms.uTime = U.uTime; sh.uniforms.uNoise = U.uNoise;
  sh.uniforms.uAtlas = { value: atlas }; sh.uniforms.uR = { value: regions };
}
const FRAG_HEAD = `
  uniform float uNight; uniform float uTime; uniform sampler2D uNoise; uniform sampler2D uAtlas; uniform vec4 uR[8];
  varying vec2 vFx; varying vec3 vSig; varying vec2 vUvA; varying vec3 vPW; varying vec3 vPN;
  ${GLSL_NOISE}
  ${GLSL_WEATHER}`;
const FRAG_FX = `
  int fx = int(vFx.x + 0.5);
  float pR = vFx.y > 0.001 ? vFx.y : 0.62, pM = 0.04; vec3 pE = vec3(0.0); float cover = 1.0;
  if (fx == 1) { pR = 0.2; pM = 0.4; cover = 0.8; }
  else if (fx == 2) { diffuseColor.rgb = vec3(0.012, 0.015, 0.018); pR = 0.05; pM = 0.15; }
  else if (fx == 3) { pE = vec3(1.0, 0.78, 0.5) * (0.04 + uNight * 3.2); }
  else if (fx >= 4 && fx <= 8) {
    float cyc = 34.0, tt = mod(uTime + vSig.x * cyc, cyc), st, rem;
    if (vSig.y < 0.5) { st = tt < 13.0 ? 2.0 : tt < 16.0 ? 1.0 : 0.0; rem = 13.0 - tt; }
    else { st = tt < 17.0 ? 0.0 : tt < 30.0 ? 2.0 : tt < 33.0 ? 1.0 : 0.0; rem = 30.0 - tt; }
    vec3 lc = vec3(1.0, 0.05, 0.02); float on = 0.0;
    if (fx == 4) on = step(st, 0.5);
    else if (fx == 5) { lc = vec3(1.0, 0.42, 0.02); on = step(abs(st - 1.0), 0.5); }
    else if (fx == 6) { lc = vec3(0.06, 1.0, 0.5); on = step(1.5, st); }
    else {
      float walk = step(1.5, st) * step(4.0, rem);
      float hand = 1.0 - walk;
      if (st > 1.5 && rem < 4.0) hand *= step(0.5, fract(tt));
      vec4 r = uR[fx == 7 ? 4 : 5];
      float shape = texture2D(uAtlas, r.xy + vUvA * r.zw).r;
      if (fx == 7) { lc = vec3(0.85, 0.92, 1.0); on = walk * shape; } else { lc = vec3(1.0, 0.4, 0.04); on = hand * shape; }
      if (fx == 7 && walk < 0.5) discard; if (fx == 8 && walk > 0.5) discard;
    }
    diffuseColor.rgb = lc * 0.03 + 0.008; pR = 0.18;
#ifdef TONE_MAPPING
    pE = lc * on * 1.4;        // drawn straight to the screen (phones): brighter would bleach to white, and red, amber and green look alike
#else
    pE = lc * on * 7.0;
#endif
    cover = 0.0;
  }
  else if (fx == 9) { pM = 0.7; pR = vFx.y > 0.001 ? vFx.y : 0.38; }
  else if (fx == 10) { pR = 0.92; }
  else if (fx == 11 || fx == 12 || fx == 13 || fx == 17) {
    vec4 r = uR[fx == 11 ? 0 : fx == 12 ? 1 : fx == 13 ? (vSig.z > 0.5 ? 6 : 2) : 3];
    vec3 t = texture2D(uAtlas, r.xy + clamp(vUvA, 0.0, 1.0) * r.zw).rgb;
    diffuseColor.rgb = t; pR = fx == 17 ? 0.9 : 0.4;
    if (fx == 13) pE = t * (0.15 + uNight * 1.4);
    if (fx == 11) pE = t * uNight * 0.18;
    cover = 0.0;
  }
  else if (fx == 14) { pE = vec3(0.6, 0.02, 0.01) * 0.15; pR = 0.2; }
  else if (fx == 15) { pR = 0.08; pM = 0.4; }
  else if (fx == 16) { pR = vFx.y > 0.001 ? vFx.y : 0.5; pM = 0.25; }
  diffuseColor.rgb = weatherSurface(diffuseColor.rgb, pR, vPW.xz, vPN.y, cover);`;

function propsMaterial(atlas, regions) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
  return fogify(m, (sh) => {
    patchCommon(sh, atlas, regions);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying vec2 vFx; varying vec3 vSig; varying vec2 vUvA; varying vec3 vPW; varying vec3 vPN;')
      .replace('#include <color_vertex>', `
        vColor = vec3(1.0);
        #ifdef USE_COLOR
          vColor *= color;
        #endif
        vSig = vec3(0.0);
        #ifdef USE_BATCHING_COLOR
          vSig = getBatchingColor( getIndirectIndex( gl_DrawID ) );
          if (abs(aFx.x - 1.0) < 0.5 || abs(aFx.x - 16.0) < 0.5) vColor *= vSig;
        #endif
        vFx = aFx; vUvA = uv;`)
      .replace('#include <fog_vertex>', `
        vec4 pw4 = vec4(transformed, 1.0); vec3 pn3 = objectNormal;
        #ifdef USE_BATCHING
          pw4 = batchingMatrix * pw4; pn3 = mat3(batchingMatrix) * pn3;
        #endif
        pw4 = modelMatrix * pw4; vPW = pw4.xyz; vPN = normalize(mat3(modelMatrix) * pn3);
        #ifdef USE_FOG
          vFogDepth = - mvPosition.z; vFogWorld = pw4.xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_FX)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pM;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += pE;');
  });
}

// merged dressing: sign boards (atlas uv), awnings, cornices, blades, curbs
function dressMaterial(atlas, regions) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.0 });
  return fogify(m, (sh) => {
    patchCommon(sh, atlas, regions);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying vec2 vFx; varying vec3 vSig; varying vec2 vUvA; varying vec3 vPW; varying vec3 vPN;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vFx = aFx; vUvA = uv; vSig = vec3(0.0); vPW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int fx = int(vFx.x + 0.5);
        float pR = 0.7, pM = 0.0; vec3 pE = vec3(0.0); float cover = 1.0;
        if (fx == 20 || fx == 21 || fx == 26) {
          vec3 t = texture2D(uAtlas, vUvA).rgb;
          diffuseColor.rgb = t; pR = fx == 26 ? 0.35 : 0.5; cover = 0.0;
          pE = fx == 21 ? t * (0.06 + uNight * 1.7) : fx == 26 ? t * uNight * 0.22 : t * uNight * 0.42;
        } else if (fx == 22) {
          float per = vFx.y;
          if (per > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.78), step(0.5, fract(vUvA.x / per)));
          diffuseColor.rgb *= 0.92 + 0.08 * nz(vPW.xz * 40.0 + vPW.y * 40.0);
          pR = 0.88;
        } else if (fx == 23) {
          diffuseColor.rgb *= 0.56 + 0.18 * fbm3(vPW.xz * 1.3);
          float j = 1.0 - smoothstep(0.006, 0.012 + fwidth(vUvA.x), abs(fract(vUvA.x / 3.0) - 0.5) * 3.0);   // a joint every 3 m
          diffuseColor.rgb *= 1.0 - 0.45 * j * (1.0 - smoothstep(0.03, 0.12, fwidth(vUvA.x)));
          pR = 0.88;
        } else if (fx == 3) { pE = vec3(1.0, 0.8, 0.55) * (0.03 + uNight * 2.6); }
        else if (fx == 9) { pM = 0.6; pR = 0.4; }
        diffuseColor.rgb = weatherSurface(diffuseColor.rgb, pR, vPW.xz, vPN.y, cover);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pM;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += pE;');
  });
}

// flat strips over the road ribbons: parking lanes (asphalt + white line + stall ticks) and concrete gutters
function stripMaterial() {
  const m = lieFlat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), -7);
  return fogify(m, (sh) => {
    sh.uniforms.uNoise = U.uNoise; texUniforms(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying vec2 vFx; varying vec2 vUvA; varying vec3 vPW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vFx = aFx; vUvA = uv; vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying vec2 vFx; varying vec2 vUvA; varying vec3 vPW;
        ${GLSL_NOISE}
        ${GLSL_WEATHER}
        ${GLSL_TEX}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int fx = int(vFx.x + 0.5); float pR = 0.9; float cover = 0.9;
        float fw = fwidth(vUvA.x); float aa = 1.0 - smoothstep(0.05, 0.25, fw);
        if (fx == 24) {
          vec3 c = vec3(0.064, 0.064, 0.068);
          c *= 0.85 + 0.3 * fbm3(vPW.xz * 0.4);
          c *= 0.92 + 0.1 * nzs(vPW.xz * 9.0);
          float line = step(abs(vUvA.y - 0.06), 0.055);
          float tick = step(fract(vUvA.x / 6.3), 0.016) * step(vUvA.y, 0.55);
          c = mix(c, vec3(0.62, 0.62, 0.6), max(line, tick) * aa * 0.85);
          diffuseColor.rgb = c; cover = 0.6;
        } else {
          vec3 c = vec3(0.3, 0.288, 0.262) * (0.85 + 0.25 * fbm3(vPW.xz * 1.1));
          float j = 1.0 - smoothstep(0.006, 0.012 + fw, abs(fract(vUvA.x / 3.0) - 0.5) * 3.0);
          c *= 1.0 - 0.45 * j * (1.0 - smoothstep(0.03, 0.12, fw));
          diffuseColor.rgb = c; pR = 0.85; cover = 1.0;
        }
        if (uTexOn > 0.001) { vec3 d = texDetail(vPW.xz, fx == 24 ? 5 : 4); diffuseColor.rgb *= mix(vec3(1.0), d, uTexOn * (fx == 24 && dot(diffuseColor.rgb, vec3(0.33)) < 0.2 ? 1.0 : 0.5)); }   // the streets' photo grain
        diffuseColor.rgb = weatherSurface(diffuseColor.rgb, pR, vPW.xz, 1.0, cover);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pR;');
  });
}

// display windows: frames, door, bulkhead, and an interior seen through the glass (interior mapping), warm at night
// (the rooms' wall colours as a uniform: a list written out in the shader itself, vec3[8](...), is refused by the compiler of
// Mali graphics, so many Android phones drew no shop windows at all; npm run check looks for it)
const ROOM_WALLS = [[0.78, 0.74, 0.66], [0.55, 0.27, 0.2], [0.24, 0.36, 0.33], [0.82, 0.8, 0.77], [0.36, 0.25, 0.17], [0.62, 0.66, 0.58], [0.18, 0.19, 0.21], [0.75, 0.6, 0.42]].map((c) => new THREE.Vector3(...c));
function glassMaterial(atlas, regions) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.0 });
  return fogify(m, (sh) => {
    sh.uniforms.uNight = U.uNight; sh.uniforms.uNoise = U.uNoise; sh.uniforms.uAtlas = { value: atlas }; sh.uniforms.uR = { value: regions }; sh.uniforms.uWalls = { value: ROOM_WALLS };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aShop; attribute vec3 aTan; attribute vec3 aFrame; varying vec4 vShop; varying vec3 vTan; varying vec3 vFrame; varying vec2 vLP; varying vec3 vGW; varying vec3 vGN;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vShop = aShop; vTan = aTan; vFrame = aFrame; vLP = uv; vGW = (modelMatrix * vec4(transformed, 1.0)).xyz; vGN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uNight; uniform sampler2D uNoise; uniform sampler2D uAtlas; uniform vec4 uR[8];
        varying vec4 vShop; varying vec3 vTan; varying vec3 vFrame; varying vec2 vLP; varying vec3 vGW; varying vec3 vGN;
        ${GLSL_NOISE}
        ${GLSL_WEATHER}
        ${GLSL_EDGES}
        // interior seen through the glass at local point p (u along the front, y up), looking along d (z into the room)
        uniform vec3 uWalls[8];
        vec3 h3(vec2 c, float seed) { return vec3(hash12(c + seed * 7.0), hash12(c * 1.7 + seed), hash12(c * 2.3 + seed * 3.0)); }
        // store shelving face on: rows of goods in brand blocks (runs of the same pack), a shadow above each row, a shelf
        // lip with its price strip; sv: how colourful the packaging is
        vec3 goods(vec2 q, float seed, float sv) {
          float row = floor(q.y / 0.4), ly = fract(q.y / 0.4) * 0.4;
          if (ly < 0.035) return ly > 0.022 ? vec3(0.82, 0.82, 0.78) : vec3(0.5, 0.51, 0.52);
          float sx = q.x + row * 0.37, bw = 0.3 + 0.5 * hash12(vec2(row, seed * 9.0));
          vec3 bc = h3(vec2(floor(sx / bw), row), seed);
          float iw = 0.06 + 0.09 * bc.z, fx = fract(sx / iw), ih = 0.035 + 0.17 + 0.14 * bc.x;
          if (ly > ih) return vec3(0.035, 0.032, 0.03) * (1.0 + 2.0 * step(0.36, ly));
          vec3 col = mix(vec3(0.72, 0.7, 0.64), bc * bc * 1.3, sv) * (0.6 + 0.4 * bc.y);
          if (fx < 0.07 || fx > 0.93) col *= 0.5;
          if (abs(ly - 0.035 - (ih - 0.035) * 0.5) < 0.025) col = mix(col, vec3(0.9, 0.88, 0.82), 0.45);
          return col;
        }
        // a rail of hanging clothes: garments in runs of a colour, some long, a little sheen between them
        vec3 garments(float x, float y, float y0, float y1, float seed, vec3 bg) {
          float gx = x / 0.065; vec3 gc = h3(vec2(floor(x / 0.6), 4.0), seed), gi = h3(vec2(floor(gx), 5.0), seed);
          float bot = y0 + (y1 - y0) * 0.45 * step(0.55, gi.x);
          if (abs(y - y1 - 0.02) < 0.012) return vec3(0.6);
          if (y < bot || y > y1 || fract(gx) < 0.1) return bg;
          return mix(vec3(0.14), gc * 0.8 + 0.1, 0.25 + 0.5 * gc.z) * (0.72 + 0.28 * fract(gx)) * (0.9 + 0.2 * gi.y);
        }
        // interior seen through the glass at local point p (u along the front, y up), looking along d (z into the room)
        vec3 room(vec2 p, vec3 d, float W, float cat, float seed, out float lightK) {
          float D = 3.4 + 3.2 * fract(seed * 7.31), RH = 3.15;
          float tX = d.x > 0.0 ? (W + 0.4 - p.x) / d.x : (-0.4 - p.x) / min(d.x, -1e-4);
          float tY = d.y > 0.0 ? (RH - p.y) / d.y : (-p.y) / min(d.y, -1e-4);
          float tZ = D / d.z;
          float t = min(tX, min(tY, tZ));
          vec3 h = vec3(p, 0.0) + d * t;
          bool food = cat < 3.5, shop = cat > 3.5 && cat < 5.5, bright = cat > 4.5 && cat < 5.5;
          int wi = int(fract(seed * 11.3) * 8.0);
          vec3 wallC = bright ? vec3(0.74, 0.75, 0.74) : uWalls[wi];
          if (cat > 2.5 && cat < 3.5) wallC = mix(uWalls[wi], vec3(0.2, 0.13, 0.09), 0.6);
          vec3 accent = uWalls[(wi + 3) % 8];
          vec3 c; lightK = 0.0;
          if (t == tZ) {
            c = wallC;
            if (shop) {                                // wall shelving with goods (or hanging clothes)
              if (fract(seed * 5.1) < 0.5 || bright) {
                if (h.y > 0.1 && h.y < 2.1) c = goods(vec2(h.x, h.y - 0.1), seed, bright ? 0.75 : 0.4);
                else if (h.y <= 0.1) c = vec3(0.08);
              } else {
                if (fract(h.x / 2.0) < 0.85) c = garments(h.x, h.y, 0.75, 1.78, seed, c);
              }
            } else if (food) {                         // menu boards, a counter, an accent wall
              c = fract(h.x / 4.0 + seed) < 0.5 ? accent : wallC;
              if (h.y > 1.85 && h.y < 2.55 && fract(h.x / 2.2) < 0.8) {
                float row = floor(h.y * 13.0);
                float seg = step(0.3, hash12(vec2(floor(h.x * 3.0), row)));
                c = vec3(0.06, 0.06, 0.055) + vec3(0.42, 0.4, 0.36) * step(0.55, fract(h.y * 13.0)) * seg * step(fract(h.x / 2.2), 0.72) * step(0.08, fract(h.x / 2.2));
              }
              if (h.y < 1.05) c = mix(vec3(0.3, 0.19, 0.11), vec3(0.78, 0.74, 0.66), step(0.96, h.y));
              if (h.y > 1.1 && h.y < 1.5 && fract(h.x / 0.5) < 0.3) c = vec3(0.7, 0.68, 0.62); // machines, cups
            } else {                                   // offices and services: framed art
              vec2 fr = fract(h.xy / vec2(2.4, 3.0)); if (abs(fr.x - 0.5) < 0.22 && abs(h.y - 1.65) < 0.35) c = accent;
            }
          } else if (t == tY) {
            if (d.y < 0.0) {
              if (food) c = mix(vec3(0.32, 0.21, 0.13), vec3(0.42, 0.3, 0.2), hash12(floor(vec2(h.x / 0.16, h.z * 0.5 + floor(h.x / 0.16) * 0.37))));
              else if (bright) { vec2 tl = floor(h.xz / 0.5); c = mix(vec3(0.72, 0.72, 0.7), vec3(0.6, 0.6, 0.58), mod(tl.x + tl.y, 2.0)); }
              else c = vec3(0.46, 0.45, 0.43) * (0.9 + 0.2 * hash12(floor(h.xz * 0.7)));
            } else {
              c = vec3(0.78);
              vec2 q = fract(h.xz / vec2(1.6, 1.4));
              float lp = bright ? step(abs(q.y - 0.5), 0.05) : step(abs(q.x - 0.5), 0.2) * step(abs(q.y - 0.5), 0.12);
              if (food && !bright) lp = step(length((q - 0.5) * vec2(1.6, 1.4)), 0.1);
              c = mix(c, vec3(4.0), lp); lightK = lp;
            }
          } else c = (fract(seed * 3.3) < 0.5 ? accent : wallC) * 0.85;
          // furniture layer between the glass and the back wall
          float Dm = D * 0.42, tm = Dm / d.z;
          if (tm < t) {
            vec2 q = p + d.xy * tm;
            if (shop) {
              float u = fract(q.x / 2.3);
              if (u > 0.15 && u < 0.85 && q.y < 1.5) {
                if (bright || fract(seed * 5.1) < 0.5) { c = q.y < 0.1 ? vec3(0.08) : q.y > 1.45 ? vec3(0.6) : goods(vec2(q.x, q.y - 0.1), seed + 3.0, bright ? 0.75 : 0.4); t = tm; }
                else { vec3 g = garments(q.x, q.y, 0.55, 1.38, seed + 3.0, vec3(-1.0)); if (g.x >= 0.0) { c = g; t = tm; } }
              }
            } else if (food) {
              float u = fract(q.x / 1.7);
              bool top = abs(q.y - 0.75) < 0.035 && u > 0.2 && u < 0.8;
              bool leg = abs(u - 0.5) < 0.025 && q.y < 0.75;
              float cu = min(abs(u - 0.1), abs(u - 0.9));
              bool chair = cu < 0.07 && (abs(q.y - 0.46) < 0.025 || (q.y < 0.46 && abs(cu - 0.055) < 0.012) || (q.y < 0.95 && abs(u - 0.5) > 0.42 && abs(cu - 0.065) < 0.012));
              if (top) { c = vec3(0.55, 0.42, 0.3); t = tm; } else if (leg || chair) { c = vec3(0.12, 0.1, 0.09); t = tm; }
              vec2 pl = vec2(fract(q.x / 1.7) - 0.5, q.y - 2.55);
              if (length(pl * vec2(1.0, 1.6)) < 0.12) { c = vec3(5.0, 3.8, 2.4); lightK = 1.0; t = tm; }
              if (abs(pl.x) < 0.006 && q.y > 2.6) { c = vec3(0.1); t = tm; }
            } else if (cat > 5.5 && cat < 6.5) {
              if (q.y < 1.0 && abs(fract(q.x / 3.0) - 0.5) < 0.3) { c = vec3(0.6, 0.58, 0.55); t = tm; }
              if (q.y < 1.6 && abs(fract(q.x / 3.0 + 0.5) - 0.5) < 0.06) { c = vec3(0.16, 0.32, 0.16); t = tm; }  // a plant
            }
          }
          c *= 0.78 + 0.3 * smoothstep(0.0, RH, h.y);
          c *= 1.0 - 0.3 * clamp(t * d.z / D, 0.0, 1.0);
          return c;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float W = vShop.x, H = vShop.y, doorU = vShop.z, cat = floor(vShop.w), seed = fract(vShop.w);
        float u = vLP.x, y = vLP.y;
        vec3 T = normalize(vTan), N = normalize(vGN);
        vec3 V = normalize(vGW - cameraPosition);
        vec3 gE = vec3(0.0); float gR = 0.05, gM = 0.0;
        float ff = 0.055, transom = min(H - 0.42, 2.42);
        // shares of the pixel (see edges-glsl.js): the metal frame (kF) and the bulkhead under the window (kB); the rest is glass
        vec4 pd = vec4(dFdx(vLP), dFdy(vLP)); float wx = max(length(pd.xz), 1e-4), wy = max(length(pd.yw), 1e-4);
        float pw = W / max(1.0, floor(W / 2.1 + 0.5)), rail = span(y - transom, wy, -0.035, 0.035);
        float open = 1.0 - (1.0 - bars(u, wx, pw, 0.03)) * (1.0 - rail), kB = span(y, wy, -1.0, 0.46), cap = span(y, wy, 0.4, 0.46);
        if (doorU >= 0.0) {
          float du = u - doorU - 0.5, inU = span(du, wx, -0.5, 0.5), kD = inU * span(y, wy, -1.0, 2.24);
          float leaf = 1.0 - span(du, wx, -0.41, 0.41) * span(y, wy, 0.1, 2.16) * (1.0 - span(y, wy, 0.998, 1.042) * span(du, wx, -0.32, 0.32));   // stiles, rails and the push bar
          float jamb = max(span(abs(du) - 0.5, wx, -0.06, 0.06) * span(y, wy, -1.0, transom), rail);
          open = max(mix(open, leaf, kD), jamb); kB *= 1.0 - kD;
        }
        float kF = max(open, 1.0 - span(u, wx, ff, W - ff) * span(y, wy, -1.0, H - 0.08));
        kF *= 1.0 - kB;
        float kG = 1.0 - kF - kB;
        vec3 base = mix(vFrame, vec3(0.34, 0.31, 0.28), 0.55) * (0.9 + 0.1 * nz(vec2(u, y) * 8.0));
        diffuseColor.rgb = mix(base, vFrame, min(cap / max(kB, 1e-3), 1.0)) * kB + vFrame * kF + vec3(0.006) * kG;
        gR = 0.6 * kB + 0.4 * kF + 0.05 * kG; gM = 0.5 * kF;
        if (kG > 0.004) {
          // glass: interior radiance (transmitted) plus the standard sky / sun reflection
          vec3 d = vec3(dot(V, T), V.y, -dot(V, N)); d.z = max(d.z, 0.04);
          float lk; vec3 ic = room(vec2(u, y), d, W, cat, seed, lk);
          bool closed = (cat > 3.5 && cat < 4.5 || cat > 5.5 && cat < 6.5) && fract(seed * 13.7) > 0.55;
          vec3 tint = cat < 3.5 ? vec3(1.0, 0.8, 0.58) : cat > 4.5 && cat < 5.5 ? vec3(0.92, 0.98, 1.05) : vec3(1.0, 0.9, 0.78);
          float lvl = mix(0.24, closed ? 0.1 : 1.05, uNight);
          float cosT = clamp(dot(-V, N), 0.0, 1.0);
          float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
          gE = ic * tint * lvl * (1.0 - F);
          // neon OPEN sign in the pane next to the door
          if (fract(seed * 5.3) < 0.45 && cat < 5.5 && doorU >= 0.0) {
            float ox = doorU + 1.25; vec2 q = (vec2(u, y) - vec2(ox, 1.45)) / vec2(0.8, 0.2);
            if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 && ox + 0.8 < W - 0.1) {
              vec4 r = uR[7]; vec3 n = texture2D(uAtlas, r.xy + q * r.zw).rgb;
              gE += n * (0.5 + 3.5 * uNight) * (closed ? 0.0 : 1.0);
            }
          }
          gE *= kG;
        }
        diffuseColor.rgb = weatherSurface(diffuseColor.rgb, gR, vGW.xz, 0.0, 0.0);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gE;');
  });
}

// light spilling from lit shop windows onto the pavement at night (additive ground pools)
function glowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, ...TU },
    vertexShader: GLSL_TERRAIN + `attribute vec3 color; varying vec2 vU; varying vec3 vC;
      void main() { vU = uv; vC = color; gl_Position = projectionMatrix * viewMatrix * terrainLift(modelMatrix * vec4(position, 1.0)); }`,
    fragmentShader: `uniform float uNight; varying vec2 vU; varying vec3 vC;
      void main() {
        float a = 1.0 - vU.y; a *= a;
        float e = smoothstep(0.0, 0.3, vU.x) * smoothstep(1.0, 0.7, vU.x);
        gl_FragColor = vec4(vC * a * e * smoothstep(0.25, 0.8, uNight), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  });
}

// ---------------------------------------------------------------- spatial index
class Grid {
  constructor(cell = 64) { this.c = cell; this.m = new Map(); }
  add(x, z, v) { const k = Math.floor(x / this.c) * 65536 + Math.floor(z / this.c); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v); }
  addBox(x0, z0, x1, z1, v) {
    for (let gx = Math.floor(x0 / this.c); gx <= Math.floor(x1 / this.c); gx++)
      for (let gz = Math.floor(z0 / this.c); gz <= Math.floor(z1 / this.c); gz++) { const k = gx * 65536 + gz; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v); }
  }
  query(x, z, r, out = new Set()) {
    for (let gx = Math.floor((x - r) / this.c); gx <= Math.floor((x + r) / this.c); gx++)
      for (let gz = Math.floor((z - r) / this.c); gz <= Math.floor((z + r) / this.c); gz++) { const a = this.m.get(gx * 65536 + gz); if (a) for (const v of a) out.add(v); }
    return out;
  }
}

// ---------------------------------------------------------------- StreetLife
export class StreetLife {
  constructor(game) {
    this.g = game;
    const S = game.world.street;
    if (!S) { this.off = true; return; }
    fixKerbParking(game.world);
    this.S = S;
    const q = game.quality.key;
    this.R = q === 'high' ? 230 : q === 'medium' ? 180 : 130;
    this.maxShops = q === 'high' ? 100 : q === 'medium' ? 70 : 45;
    this.cars = true;
    this.atlas = new Atlas(game.renderer, sheetH(q));
    const regions = [REG.stop, REG.bus, REG.poster, REG.menu, REG.walk, REG.hand, REG.poster2, REG.open].map(r => regUV(r, this.atlas.H));

    // props: one BatchedMesh with every template
    const T = buildTemplates();
    let nv = 0, ni = 0; for (const g of Object.values(T)) { nv += g.attributes.position.count; ni += g.index.count; }
    this.cap = 4000;
    this.bm = new THREE.BatchedMesh(this.cap, nv, ni, propsMaterial(this.atlas.tex, regions));
    this.gid = {}; for (const [k, g] of Object.entries(T)) this.gid[k] = this.bm.addGeometry(g);
    this.bm.perObjectFrustumCulled = false; this.bm.sortObjects = false; this.bm.frustumCulled = false;
    this.bm.castShadow = true; this.bm.receiveShadow = true; this.bm.name = 'street:props';
    this.nInst = 0;

    this.dressMat = dressMaterial(this.atlas.tex, regions);
    this.dress = new THREE.Mesh(new THREE.BufferGeometry(), this.dressMat);
    this.dress.castShadow = true; this.dress.receiveShadow = true; this.dress.name = 'street:dressing'; this.dress.frustumCulled = false;
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), glassMaterial(this.atlas.tex, regions));
    this.glass.receiveShadow = true; this.glass.name = 'street:windows'; this.glass.frustumCulled = false;
    this.strips = new THREE.Mesh(new THREE.BufferGeometry(), stripMaterial());
    this.strips.receiveShadow = true; this.strips.name = 'street:strips'; this.strips.frustumCulled = false;
    this.glow = new THREE.Mesh(new THREE.BufferGeometry(), glowMaterial());
    this.glow.name = 'street:glow'; this.glow.frustumCulled = false; this.glow.renderOrder = 2;
    this.wires = new THREE.LineSegments(new THREE.BufferGeometry(), wireMaterial(this.R));
    this.wires.name = 'street:wires'; this.wires.frustumCulled = false;
    const grp = this.group = new THREE.Group(); grp.name = 'street';
    grp.add(this.bm, this.dress, this.glass, this.strips, this.glow, this.wires);
    game.scene.add(grp);

    this.index();
    this.colliders = new Set(); this.colIds = new Map();   // keys of the blockers put up, and their ids (to move them)
    this.center = null; this.job = null; this.stale = false;
    onLandmarks(game, (b, ch) => this.caughtUp(ch), 1);
    this.tmpM = new THREE.Matrix4(); this.tmpQ = new THREE.Quaternion(); this.tmpP = new THREE.Vector3(); this.tmpS = new THREE.Vector3(); this.tmpC = new THREE.Color();
    // first build at the current focus, synchronously
    const f = game.state === 'title' ? game.camera.position : game.player.pos;
    this.runJob(this.build(f.x, f.z), Infinity);
  }

  // ---------------------------------------------------------------- data decoding + spatial grids
  index() {
    const S = this.S, W = this.g.world;
    this.gShops = new Grid(64); S.shops.forEach((s, i) => this.gShops.add((s[0] + s[2]) / 20, (s[1] + s[3]) / 20, i));
    this.gSig = new Grid(64); S.signals.forEach((s, i) => this.gSig.add(s[0] / 10, s[1] / 10, i));
    const flat = (arr, n, name) => { const gr = new Grid(64); for (let i = 0; i < arr.length; i += n) gr.add(arr[i] / 10, arr[i + 1] / 10, i); this[name] = gr; };
    flat(S.stops, 4, 'gStops'); flat(S.blades, 6, 'gBlades'); flat(S.bus, 5, 'gBus');
    flat(S.hydrants, 3, 'gHyd'); flat(S.cans, 3, 'gCans'); flat(S.boxes, 3, 'gBoxes'); flat(S.meters, 3, 'gMeters');
    this.gCurb = new Grid(96);
    this.lines = new Map();
    for (let i = 0; i < S.curbs.length; i += 5) {
      const L = this.line(S.curbs[i]);
      const a = this.at(L, S.curbs[i + 2] / 10), b = this.at(L, S.curbs[i + 3] / 10);
      let x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
      for (let k = a.k; k <= b.k; k++) { const p = L.p[k + 1] || L.p[k]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      this.gCurb.addBox(x0, z0, x1, z1, i);
    }
    this.gPow = new Grid(96);
    S.power.forEach((ln, i) => {
      for (let k = 1; k < ln.length; k += 2) {
        const x = ln[k] / 10, z = ln[k + 1] / 10; this.gPow.add(x, z, i);
        if (k + 3 >= ln.length) continue;   // and along long spans, which get poles in between (powerLine)
        const bx = ln[k + 2] / 10, bz = ln[k + 3] / 10, n = Math.floor(Math.hypot(bx - x, bz - z) / 48);
        for (let j = 1; j <= n; j++) this.gPow.add(x + (bx - x) * j / (n + 1), z + (bz - z) * j / (n + 1), i);
      }
    });
    // building rings for snapping shop frontages exactly onto the wall
    this.hidden = new Set(LANDMARK_IDS);
    this.W = W;
  }
  line(ri) { return roadLine(this.g.world, this.lines, ri); }
  at(L, s) { return roadAt(L, s); }
  run(L, s0, s1) { return roadRun(L, s0, s1); }

  // ---------------------------------------------------------------- signal phases for traffic
  // True when a vehicle at (x, z) heading (hx, hz) is waiting at a red or amber light (before the stop line).
  // Same 34 s cycle as the lamp shader: group 0 green 0-13, amber 13-16; group 1 green 17-30, amber 30-33.
  redAt(x, z, hx, hz) {
    if (this.off) return false;
    if (!this.sigLegs) {
      this.sigLegs = this.S.signals.map(s => {
        const L = s[3].map(([a, hw]) => ({ dx: Math.cos(a / 1000), dz: Math.sin(a / 1000), hw: hw / 10 }));
        L.forEach(l => { l.g = Math.abs(l.dx * L[0].dx + l.dz * L[0].dz) > 0.7 ? 0 : 1; let f = 0; for (const m of L) if (Math.abs(l.dx * m.dz - l.dz * m.dx) > 0.5) f = Math.max(f, m.hw); l.stop = (f || 3.5) + 0.8; });
        return { x: s[0] / 10, z: s[1] / 10, ph: s[2] / 1000, L };
      });
    }
    for (const i of this.gSig.query(x, z, 20)) {
      const S = this.sigLegs[i], px = x - S.x, pz = z - S.z;
      for (const l of S.L) {
        if (l.dx * -hx + l.dz * -hz < 0.75) continue;            // not arriving along this leg
        const along = px * l.dx + pz * l.dz, side = Math.abs(px * l.dz - pz * l.dx);
        if (along < l.stop || along > l.stop + 4 || side > l.hw + 1) continue;
        const tt = ((U.uTime.value + S.ph * 34) % 34 + 34) % 34;
        const green = l.g === 0 ? tt < 13 : tt >= 17 && tt < 30;
        return !green;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- per-frame
  update(dt, focus) {
    if (this.off) return;
    this.glow.visible = this.glowN > 0 && U.uNight.value > 0.25;   // the pools are black by day: skip the draw
    if (this.job) { this.runJob(this.job, 2.5); return; }
    const c = this.center;
    if (!c || this.stale || Math.hypot(focus.x - c[0], focus.z - c[1]) > this.R * 0.28) {
      if (focus.y > 160) return;   // high aerial views: keep what is built
      this.stale = false;
      this.job = this.build(focus.x, focus.z);
      this.runJob(this.job, 2.5);
    }
  }
  runJob(job, budgetMs) {
    const t0 = performance.now();
    for (;;) {
      const r = job.next();
      if (r.done) { this.job = null; return; }
      if (performance.now() - t0 > budgetMs) { this.job = job; return; }
    }
  }

  // ---------------------------------------------------------------- the build (a generator: yields between pieces)
  *build(fx, fz) {
    const S = this.S, R = this.R, names = S.names;
    this.bx = fx; this.bz = fz;
    const inst = [];            // [gid, x, y, z, yaw, r, g, b, sx, sy, sz]
    const put = (k, x, y, z, yaw, col = null, sz = 1) => { const c = col || WHITE; inst.push(this.gid[k], x, y, z, yaw, c.r, c.g, c.b, sz); };
    const D = new MB(), G = new MB(), ST = new MB(), GL = new MB(); this.GL = GL;
    G.extra = [['aShop', [], 4], ['aTan', [], 3], ['aFrame', [], 3]];
    const wires = [];
    const keep = new Set();
    const col = this.g.collision, sf = this.g.surface;
    const coll = (key, fn) => this.collidersOnce(key, fn);
    const near = (x, z, r = R) => (x - fx) * (x - fx) + (z - fz) * (z - fz) < r * r;
    const onStreet = (x, z) => { const k = sf.road(x, z); return k >= 0 && k <= 2; };

    // ---- storefronts (nearest first, capped)
    const shopIds = [...this.gShops.query(fx, fz, R)].map(i => [i, S.shops[i]]).filter(([, s]) => near((s[0] + s[2]) / 20, (s[1] + s[3]) / 20))
      .sort((a, b) => Math.hypot((a[1][0] + a[1][2]) / 20 - fx, (a[1][1] + a[1][3]) / 20 - fz) - Math.hypot((b[1][0] + b[1][2]) / 20 - fx, (b[1][1] + b[1][3]) / 20 - fz))
      .slice(0, this.maxShops);
    let n = 0;
    for (const [i, s] of shopIds) {
      this.shop(i, s, D, G, put, keep, onStreet);
      if (++n % 12 === 0) yield;
    }
    yield;
    // ---- signals
    for (const i of this.gSig.query(fx, fz, R)) {
      const s = S.signals[i]; if (!near(s[0] / 10, s[1] / 10)) continue;
      this.signal(i, s, D, put, keep, onStreet);
    }
    // ---- stop signs, blades, bus stops, small furniture
    for (const i of this.gStops.query(fx, fz, R)) {
      if (!near(S.stops[i] / 10, S.stops[i + 1] / 10)) continue;
      const q = this.signSpot(i); if (!q) continue;
      const x = q[0], z = q[1], a = S.stops[i + 2] / 1000;
      put('stop', x, 0, z, yawTo(Math.cos(a), Math.sin(a)));
      coll('st' + i, () => col.addCircle(x, z, 0.06, 2.4, 6));
    }
    for (const i of this.gBlades.query(fx, fz, R)) {
      const B = S.blades; const x = B[i] / 10, z = B[i + 1] / 10; if (!near(x, z)) continue;
      put('bladePost', x, 0, z, 0);
      coll('bl' + i, () => col.addCircle(x, z, 0.06, 3, 6));
      for (const [ai, ni, y] of [[2, 3, 3.02], [4, 5, 2.8]]) {
        const nm = B[i + ni]; if (nm < 0) continue;
        const a = B[i + ai] / 1000, tx = Math.cos(a), tz = Math.sin(a);
        this.blade(D, keep, names[nm], x, z, tx, tz, y, 0.92, 0.165, 0);
      }
    }
    yield;
    let nb = 0;
    for (const i of this.gBus.query(fx, fz, R)) {
      const Bs = S.bus; let x = Bs[i] / 10, z = Bs[i + 1] / 10; if (!near(x, z)) continue;
      if (++nb % 3 === 0) yield;   // fitting a stop the first time takes a moment
      const a = Bs[i + 2] / 1000, ux = Math.cos(a), uz = Math.sin(a), flags = Bs[i + 3];
      // sign at the kerb side, shelter behind it facing the street
      const ax = -uz, az = ux;   // along the street
      let shelter = flags & 1 || (flags === 0 && h2(i, 5) < 0.25);
      // the whole stop slides across the sidewalk until it is clear of the street, its kerb and parking lane, any cycle
      // track and crosswalk, and buildings (or, with no room for a shelter, keeps just the sign and a bench)
      let fit = this.stopFit(i, x, z, ux, uz, shelter);
      if (fit === null && shelter) { shelter = false; fit = this.stopFit(i, x, z, ux, uz, false); }
      if (fit !== null) { x += ux * fit[0] + ax * fit[1]; z += uz * fit[0] + az * fit[1]; }
      const furniture = fit !== null;   // no clear spot for a shelter or a bench: the stop is just its sign
      const sg = this.stopFit(i, x + ax * 2.2 + ux * 0.4, z + az * 2.2 + uz * 0.4, ux, uz, -1) || [0, 0];   // the sign post, by the rest
      const gx = x + ax * (2.2 + sg[1]) + ux * (0.4 + sg[0]), gz = z + az * (2.2 + sg[1]) + uz * (0.4 + sg[0]);
      put('busSign', gx, 0, gz, yawTo(ax, az));
      coll('bs' + i, () => col.addCircle(gx, gz, 0.07, 3, 6));
      if (!furniture) continue;
      if (shelter) {
        const sx = x - ux * 0.7, sz = z - uz * 0.7, th = yawTo(ux, uz);
        put('shelter', sx, 0, sz, th, this.tmpC.setRGB(0, 0, h2(i, 6) < 0.5 ? 1 : 0).clone());
        coll('sh' + i, () => col.addBox(sx - ux * 0.1, sz - uz * 0.1, 3.8, 1.6, -th, 2.5));
      } else if (flags & 2 || h2(i, 7) < 0.4) put('bench', x - ux * 0.5, 0, z - uz * 0.5, yawTo(ux, uz));
      const ca = shelter ? 2.5 : 1.6;   // the bin stands beside the shelter, not inside it
      if (h2(i, 8) < 0.7) put('can', x - ax * ca - ux * 0.3, 0, z - az * ca - uz * 0.3, h2(i, 9) * 6);
    }
    const pts = (gr, arr, k, fn) => { for (const i of gr.query(fx, fz, R)) { const x = arr[i] / 10, z = arr[i + 1] / 10; if (near(x, z, k)) fn(x, z, arr[i + 2] / 1000, i); } };
    pts(this.gHyd, S.hydrants, R * 0.8, (x, z, a) => put('hydrant', x, 0, z, a));
    pts(this.gCans, S.cans, R * 0.8, (x, z, a, i) => put('can', x, 0, z, a));
    pts(this.gBoxes, S.boxes, R * 0.7, (x, z, a, i) => put('box', x, 0, z, Math.PI / 2 - a + Math.PI, col3(pick(['#1f4f9c', '#c42a22', '#e8b81e', '#2f7a3d', '#f1f1ee', '#3a6fc0', '#111111'], h2(i, 3)))));
    pts(this.gMeters, S.meters, R * 0.8, (x, z, a) => put('meter', x, 0, z, Math.PI / 2 - a + Math.PI));
    yield;
    // ---- curbs, parking lanes and parked cars
    let nc = 0;
    for (const i of this.gCurb.query(fx, fz, R)) {
      this.curb(i, D, ST, put);
      if (++nc % 60 === 0) yield;
    }
    yield;
    // ---- utility poles and wires
    for (const li of this.gPow.query(fx, fz, R)) {
      const fresh = !(this.powC && this.powC.has(li));
      this.power(li, put, wires, near);
      if (fresh) yield;   // a line's first clean-up (powerLine) can take a few ms
    }
    yield;

    // ---- commit
    this.commit(inst, D, G, ST, wires, GL);
    this.center = [fx, fz];
  }

  commit(inst, D, G, ST, wires, GL) {
    const bm = this.bm, n = inst.length / 9;
    const cnt = Math.min(n, this.cap);
    const M = this.tmpM, Q = this.tmpQ, P = this.tmpP, Sc = this.tmpS, Cc = this.tmpC;
    for (let k = 0; k < cnt; k++) {
      const o = k * 9;
      let id = k;
      if (k >= this.nInst) { id = bm.addInstance(inst[o]); this.nInst++; }
      else { bm.setGeometryIdAt(k, inst[o]); bm.setVisibleAt(k, true); }
      Q.setFromAxisAngle(Y, inst[o + 4]); P.set(inst[o + 1], inst[o + 2], inst[o + 3]); Sc.set(1, 1, inst[o + 8]);
      M.compose(P, Q, Sc); bm.setMatrixAt(id, M);
      bm.setColorAt(id, Cc.setRGB(inst[o + 5], inst[o + 6], inst[o + 7]));
    }
    for (let k = cnt; k < this.nInst; k++) bm.setVisibleAt(k, false);
    bm._visibilityChanged = true;
    // what stands where (piece, x, y, z, yaw), for the shade at its foot (contact.js)
    const at = this.stood = new Float32Array(cnt * 5); for (let k = 0; k < cnt; k++) for (let j = 0; j < 5; j++) at[k * 5 + j] = inst[k * 9 + j];
    this.dress.geometry = D.geometry(this.dress.geometry);
    this.glass.geometry = G.geometry(this.glass.geometry);
    this.strips.geometry = ST.geometry(this.strips.geometry);
    this.glow.geometry = GL.geometry(this.glow.geometry); this.glowN = GL.nv;
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
    this.wires.geometry.dispose(); this.wires.geometry = wg;
    if (this.atlas.dirty) { this.atlas.tex.needsUpdate = true; this.atlas.dirty = false; }
    this.stats = { props: cnt, dressVerts: D.nv, windowVerts: G.nv, stripVerts: ST.nv, wireVerts: wires.length / 3 };
  }

  // ---------------------------------------------------------------- a whole building the shop list holds (a library, a clinic)
  // has no shopfront: its name stands over its own entrance (buildings.js says where: rec.sign)
  hallName(rec, D, keep) {
    if (!rec || !rec.sign || !rec.door) return;
    const { name, at: [y, h, w, off], bg } = rec.sign, [x, z, nx, nz] = rec.door, light = bg !== '#2a2f33';
    const pw = Math.min(w, h * 8 * 0.98), px = Math.round(SH * pw / h), t = [nz, -nx], o = [x - t[0] * w / 2, z - t[1] * w / 2], c = col3(bg);
    const slot = this.atlas.get('n' + name + bg, this.atlas.drawSign(name, { bg, fg: light ? '#2b2620' : '#f2f0ea', f: 'serif', up: 1, plain: 1 }, px), keep);
    if (slot === null) return;
    const [U0, V0, DU, DV] = this.atlas.uv(slot, px), u0 = (w - pw) / 2;
    D.box(o, t, [nx, nz], u0, u0 + pw, off - 0.02, off + 0.04, y, y + h, c, 0, 0, { col: c, fx: 20, fy: 0, uv: [U0, V0, U0 + DU, V0, U0 + DU, V0 + DV, U0, V0 + DV] }, true);
  }

  // ---------------------------------------------------------------- one storefront
  shop(i, s, D, G, put, keep, onStreet) {
    const W0 = this.g.world;
    const bi = s[9], brec = W0.b[bi];
    if (brec && this.hidden.has(brec[7])) return;
    if (brec && isHallsOwnShop(brec[7], S_names(this.S, s[5]))) { this.hallName(this.g.buildings.records[bi], D, keep); return; }
    let ax = s[0] / 10, az = s[1] / 10, bx = s[2] / 10, bz = s[3] / 10;
    // snap onto the actual wall line (rings are decimetre-rounded)
    if (brec) {
      const f = brec[0]; let best = 1e9, A = null, Bq = null;
      for (let k = 0; k < f.length; k += 2) {
        const p0 = [f[k] / 10, f[k + 1] / 10], p1 = [f[(k + 2) % f.length] / 10, f[(k + 3) % f.length] / 10];
        const d = segD(ax, az, p0, p1) + segD(bx, bz, p0, p1);
        if (d < best) { best = d; A = p0; Bq = p1; }
      }
      if (A && best < 1.5) {
        const dx = Bq[0] - A[0], dz = Bq[1] - A[1], L2 = dx * dx + dz * dz || 1;
        const ta = ((ax - A[0]) * dx + (az - A[1]) * dz) / L2, tb = ((bx - A[0]) * dx + (bz - A[1]) * dz) / L2;
        ax = A[0] + dx * ta; az = A[1] + dz * ta; bx = A[0] + dx * tb; bz = A[1] + dz * tb;
      }
    }
    const Wd = Math.hypot(bx - ax, bz - az); if (Wd < 2) return;
    // local frame: u runs left to right for someone facing the shop (origin at b), w outwards, y up
    const t = [(ax - bx) / Wd, (az - bz) / Wd], nrm = [-t[1], t[0]], o = [bx, bz];
    const cat = s[4], label = S_names(this.S, s[5]), flags = s[6], bh = s[7] / 10, front = s[8] / 10;
    const r1 = h2(s[5] + 1, 11), r2 = h2(s[5] + 1, 12), r3 = h2(i, 13), r4 = h2(i, 14);
    const styles = STY[cat] || STY[4];
    const st = styles[Math.floor(r1 * styles.length)];
    // heights
    const H = bh >= 6 ? 3.0 : clamp(bh - 1.35, 2.3, 3.0);
    const sb = H + 0.1, sh = bh >= 6 ? 0.72 : clamp(bh - H - 0.4, 0.38, 0.66), stp = sb + sh;
    const corn = Math.min(stp + 0.14, bh - 0.02);
    const frameC = pick(FRAME, r2), trimC = col3(pick(['#2a2a28', '#d9d0bd', '#5a5048', '#1d2023', '#7a6a58'], r3));
    // pilasters, cornice
    D.box(o, t, nrm, -0.02, 0.26, -0.05, 0.16, 0, corn, trimC);
    D.box(o, t, nrm, Wd - 0.26, Wd + 0.02, -0.05, 0.16, 0, corn, trimC);
    D.box(o, t, nrm, -0.06, Wd + 0.06, -0.05, 0.22, stp, Math.min(stp + 0.13, bh), trimC);
    // sign fascia: textured panel (max 8:1) on a band of the board colour
    const bg = col3(st.bg);
    const u0 = 0.26, u1 = Wd - 0.26, bandW = u1 - u0;
    const pw = Math.min(bandW, sh * 8 * 0.98), pu0 = u0 + (bandW - pw) / 2;
    const px = Math.round(clamp(SH * pw / sh, 64, SW));
    const slot = this.atlas.get('s' + s[5] + ':' + Math.floor(r1 * 97), this.atlas.drawSign(label, st, px), keep);
    D.box(o, t, nrm, u0, u1, -0.05, 0.1, sb, stp, bg);
    if (slot !== null) {
      const [U0, V0, DU, DV] = this.atlas.uv(slot, px);
      D.box(o, t, nrm, pu0, pu0 + pw, 0.1, 0.125, sb + 0.02, stp - 0.02, bg, 0, 0,
        { col: bg, fx: st.lit ? 21 : 20, fy: 0, uv: [U0, V0, U0 + DU, V0, U0 + DU, V0 + DV, U0, V0 + DV] }, true);
    }
    // gooseneck lamps over unlit boards
    if (!st.lit && pw > 1.5) for (const k of [0.25, 0.75]) {
      const uu = pu0 + pw * k;
      D.box(o, t, nrm, uu - 0.02, uu + 0.02, 0.1, 0.45, stp + 0.02, stp + 0.06, col3('#1c1d1f'), 9);
      D.box(o, t, nrm, uu - 0.09, uu + 0.09, 0.38, 0.52, stp - 0.05, stp + 0.04, col3('#1c1d1f'), 9);
      D.box(o, t, nrm, uu - 0.07, uu + 0.07, 0.4, 0.5, stp - 0.055, stp - 0.045, col3('#ffe2b0'), 3);
    }
    // awning (fabric, sometimes striped) or a flat metal canopy
    const kind = cat === 5 || cat === 6 && r4 < 0.6 ? (r4 < 0.5 ? 2 : 0) : r4 < 0.62 ? 1 : r4 < 0.82 ? 2 : 0;
    const aw0 = 0.3, aw1 = Wd - 0.3;
    if (kind === 1 && aw1 - aw0 > 1.2) {
      const ac = col3(pick(AWN, h2(s[5] + 7, 15))), per = h2(i, 16) < 0.3 ? 0.32 : 0;
      const depth = clamp(front * 0.6, 0.9, 1.5), drop = 0.55, yTop = H + 0.02, yLow = yTop - drop, val = 0.26;
      const P = (u, w, y) => [o[0] + t[0] * u + nrm[0] * w, y, o[1] + t[1] * u + nrm[1] * w];
      const sl = Math.hypot(depth, drop), ny = depth / sl, nn = drop / sl;
      const up = [nrm[0] * nn, ny, nrm[1] * nn], dn = [-up[0], -up[1], -up[2]];
      const uvA = [aw0, 0, aw1, 0, aw1, 1, aw0, 1];
      D.quad(P(aw0, 0.05, yTop), P(aw1, 0.05, yTop), P(aw1, depth, yLow), P(aw0, depth, yLow), up, ac, 22, per, uvA);
      D.quad(P(aw0, 0.05, yTop - 0.01), P(aw1, 0.05, yTop - 0.01), P(aw1, depth, yLow - 0.01), P(aw0, depth, yLow - 0.01), dn, ac.clone().multiplyScalar(0.55), 22, per, uvA);
      const N = [nrm[0], 0, nrm[1]], Nb = [-nrm[0], 0, -nrm[1]];
      D.quad(P(aw0, depth, yLow), P(aw1, depth, yLow), P(aw1, depth, yLow - val), P(aw0, depth, yLow - val), N, ac, 22, per, uvA);
      D.quad(P(aw0, depth - 0.01, yLow), P(aw1, depth - 0.01, yLow), P(aw1, depth - 0.01, yLow - val), P(aw0, depth - 0.01, yLow - val), Nb, ac.clone().multiplyScalar(0.5), 22, per, uvA);
      for (const [uu, sg] of [[aw0, -1], [aw1, 1]]) {
        const E = [t[0] * sg, 0, t[1] * sg];
        const a1 = P(uu, 0.05, yTop), a2 = P(uu, depth, yLow), a3 = P(uu, depth, yLow - val), a4 = P(uu, 0.05, yLow - val);
        D.quad(a1, a2, a3, a3, E, ac.clone().multiplyScalar(0.8), 22, 0);
        D.quad(a1, a2, a3, a3, [-E[0], 0, -E[2]], ac.clone().multiplyScalar(0.5), 22, 0);
      }
    } else if (kind === 2) {
      const depth = clamp(front * 0.55, 0.8, 1.3), y0 = H + 0.0;
      const cc = col3(pick(['#1c1d1f', '#3a3d40', '#d6d2c8', '#2d3a30'], r3));
      D.box(o, t, nrm, aw0, aw1, 0.0, depth, y0, y0 + 0.14, cc, 9);
      for (let k = 0, nL = Math.max(2, Math.round((aw1 - aw0) / 1.6)); k < nL; k++) {
        const uu = aw0 + (aw1 - aw0) * (k + 0.5) / nL;
        D.box(o, t, nrm, uu - 0.12, uu + 0.12, depth * 0.45, depth * 0.45 + 0.24, y0 - 0.005, y0, col3('#fff1d6'), 3);
      }
      for (const uu of [aw0 + 0.3, aw1 - 0.3]) D.box(o, t, nrm, uu - 0.02, uu + 0.02, 0.0, depth - 0.05, y0 + 0.6 - 0.02, y0 + 0.6 + 0.02, cc, 9);
    }
    // display window + door (interior shader)
    const g0 = 0.26, g1 = Wd - 0.26, gw = g1 - g0;
    const doorU = gw < 2.4 ? -1 : (flags & 4 && r3 < 0.5 ? (r3 < 0.25 ? 0.25 : gw - 1.25) : clamp(gw * (0.25 + 0.5 * r3) - 0.5, 0.2, gw - 1.2));
    const fc = col3(frameC);
    const P = (u, y) => [o[0] + t[0] * u + nrm[0] * 0.09, y, o[1] + t[1] * u + nrm[1] * 0.09];
    const k0 = G.nv;
    G.quad(P(g0, 0), P(g1, 0), P(g1, H), P(g0, H), [nrm[0], 0, nrm[1]], fc, 0, 0, [0, 0, gw, 0, gw, H, 0, H]);
    const seed = h2(i, 17) * 0.98;
    for (let k = 0; k < 4; k++) { G.extra[0][1].push(gw, H, doorU, cat + seed); G.extra[1][1].push(t[0], 0, t[1]); G.extra[2][1].push(fc.r, fc.g, fc.b); }
    // night light pool on the pavement right in front of the window (the shop's light in the lamp map reaches further
    // out and up: lamps.js)
    {
      const closed = (cat === 4 || cat === 6) && (seed * 13.7) % 1 > 0.55;
      const k = closed ? 0.04 : cat <= 3 ? 0.28 : 0.24;
      const gc = cat === 5 ? new THREE.Color(0.75, 0.85, 1.0).multiplyScalar(k) : new THREE.Color(1.0, 0.68, 0.38).multiplyScalar(k);
      const depth = clamp(front, 1.5, 4.5);
      const Q = (u, w) => [o[0] + t[0] * u + nrm[0] * w, 0.085, o[1] + t[1] * u + nrm[1] * w];
      this.GL.quad(Q(g0 - 0.6, 0.1), Q(g1 + 0.6, 0.1), Q(g1 + 0.6, depth), Q(g0 - 0.6, depth), [0, 1, 0], gc, 0, 0, [0, 0, 1, 0, 1, 1, 0, 1]);
    }
    // step / threshold
    D.box(o, t, nrm, g0 + Math.max(doorU, 0) - 0.1, g0 + Math.max(doorU, 0) + 1.1, 0.0, 0.35, 0, 0.06, col3('#8f897e'), 23);
    // outdoor seating and A-frame boards
    const free = front - 0.6;
    if (flags & 1 && free > 2.6) {
      const nT = clamp(Math.floor(gw / 2.4), 1, 4);
      for (let k = 0; k < nT; k++) {
        const uu = g0 + gw * (k + 0.5) / nT;
        if (doorU >= 0 && Math.abs(uu - (g0 + doorU + 0.5)) < 1.0) continue;
        const w = Math.min(1.45, free * 0.45);
        const x = o[0] + t[0] * uu + nrm[0] * w, z = o[1] + t[1] * uu + nrm[1] * w;
        if (onStreet(x, z)) continue;
        const umb = h2(i, 20 + k) < 0.55;
        put(umb ? 'cafeUmb' : 'cafe', x, 0, z, yawTo(t[0], t[1]) + (h2(i, 30 + k) - 0.5) * 0.5, umb ? col3(pick(AWN, h2(s[5] + 3, 18))) : null);
      }
    }
    if (cat <= 3 && h2(i, 19) < 0.55 && free > 1.6 && doorU >= 0) {
      const uu = g0 + doorU + (h2(i, 21) < 0.5 ? -0.55 : 1.55), w = Math.min(1.1, free * 0.5);
      const x = o[0] + t[0] * uu + nrm[0] * w, z = o[1] + t[1] * uu + nrm[1] * w;
      if (!onStreet(x, z)) put('aframe', x, 0, z, yawTo(t[0], t[1]) + (h2(i, 22) - 0.5) * 0.6);
    }
  }

  // ---------------------------------------------------------------- street-name blade (merged, text both sides)
  blade(D, keep, label, x, z, tx, tz, y, len, ht, offset) {
    const px = Math.round(clamp(SH * len / ht, 64, SW));
    const slot = this.atlas.get('b' + label, this.atlas.drawBlade(label, px), keep);
    const c = col3('#0d6b3c');
    const nx = -tz, nz = tx;
    const o = [x + tx * (offset - len / 2) - nx * 0.012, z + tz * (offset - len / 2) - nz * 0.012];
    if (slot === null) { D.box(o, [tx, tz], [nx, nz], 0, len, 0, 0.024, y - ht / 2, y + ht / 2, c); return; }
    const [U0, V0, DU, DV] = this.atlas.uv(slot, px);
    const front = { col: c, fx: 26, fy: 0, uv: [U0, V0, U0 + DU, V0, U0 + DU, V0 + DV, U0, V0 + DV] };
    D.box(o, [tx, tz], [nx, nz], 0, len, 0, 0.024, y - ht / 2, y + ht / 2, c, 0, 0, front);
    // back face, mirrored so it reads correctly from the other side
    const P = (u, w, yy) => [o[0] + tx * u + nx * w, yy, o[1] + tz * u + nz * w];
    D.quad(P(len, -0.001, y - ht / 2), P(0, -0.001, y - ht / 2), P(0, -0.001, y + ht / 2), P(len, -0.001, y + ht / 2), [-nx, 0, -nz], c, 26, 0, front.uv);
  }

  // ---------------------------------------------------------------- one signalised intersection
  signal(i, s, D, put, keep, onStreet) {
    const cx = s[0] / 10, cz = s[1] / 10, ph = s[2] / 1000;
    const L = s[3].map(([a, hw, cls, nm]) => ({ dx: Math.cos(a / 1000), dz: Math.sin(a / 1000), hw: hw / 10, cls, nm }));
    if (L.length < 2) return;
    const d0 = L[0];
    for (const l of L) l.g = Math.abs(l.dx * d0.dx + l.dz * d0.dz) > 0.7 ? 0 : 1;
    const dark = h2(i, 1) < 0.45;
    const poleC = col3(dark ? '#1d2023' : '#8a9096');
    const sig = (g) => new THREE.Color().setRGB(ph, g, 0);
    const col = this.g.collision;
    L.forEach((l, k) => {
      const tx = -l.dx, tz = -l.dz, rx = -tz, rz = tx;   // travel direction of traffic arriving on this leg, and its right
      let far = 0; for (const m of L) if (m !== l && Math.abs(l.dx * m.dz - l.dz * m.dx) > 0.5) far = Math.max(far, m.hw);
      far = (far || 3.5) + 1.5;
      const opp = L.find(m => m.dx * tx + m.dz * tz > 0.85);
      const hwF = opp ? opp.hw : l.hw;
      let px = cx + tx * far + rx * (hwF + 1.2), pz = cz + tz * far + rz * (hwF + 1.2);
      for (let j = 0; j < 4 && onStreet(px, pz); j++) { px += rx * 0.8; pz += rz * 0.8; }
      const face = yawTo(-tx, -tz);
      const cross = L.find(m => m !== l && Math.abs(l.dx * m.dz - l.dz * m.dx) > 0.5 && m.nm >= 0);
      if (l.cls === 0 || hwF >= 4.5) {
        put('sigPole', px, 0, pz, 0, poleC);
        const len = clamp(hwF * 0.95 + 1.0, 3.2, 12), ax = -rx, az = -rz;
        put('sigArm', px, 6.35, pz, yawTo(ax, az), poleC, len);
        const heads = hwF >= 5 ? [len - 0.5, len * 0.45 + 0.6] : [len - 0.5];
        for (const dA of heads) put('sigHead', px + ax * dA, 6.27, pz + az * dA, face, sig(l.g));
        put('sigHead', px - tx * 0.25, 4.3, pz - tz * 0.25, face, sig(l.g));
        // the name sign hangs from the arm (its top against the arm's underside, 6.35 m less its radius)
        if (cross) this.blade(D, keep, this.S.names[cross.nm], px + ax * 1.3, pz + az * 1.3, ax, az, 6.11, 1.7, 0.3, 0.85);
      } else {
        put('sigPed', px, 0, pz, 0, poleC);
        put('sigHead', px, 4.6, pz, face, sig(l.g));
        // the name blade sticks out from the post below the head (3.48-4.6 m) and above the walk heads (to 3.05 m): it
        // was centred on the post at 3.8 m, through the signal head and floating over the 3.5 m post's top
        if (cross) this.blade(D, keep, this.S.names[cross.nm], px, pz, -rx, -rz, 3.27, 0.95, 0.17, 0.95 / 2 + 0.07);
      }
      // pedestrian heads on the pole: one for crossing this leg's road (walk with the cross street phase)
      put('pedHead', px - rx * 0.18, 3.05, pz - rz * 0.18, yawTo(rx, rz) + Math.PI, sig(1 - l.g));
      put('pedHead', px - tx * 0.18, 3.05, pz - tz * 0.18, yawTo(-tx, -tz), sig(l.g));
      this.collidersOnce('sg' + i + ':' + k, () => col.addCircle(px, pz, 0.2, 7, 8));
    });
  }
  collidersOnce(key, fn) { if (!this.colliders.has(key)) { this.colliders.add(key); const id = fn(); if (id != null) this.colIds.set(key, id); } }
  // take blockers out again (to be put up where the piece now stands): the key, or every key starting with it
  dropColliders(key, exact = false) {
    const C = this.g.collision;
    for (const k of exact ? [key] : [...this.colliders].filter(k => k.startsWith(key))) {
      if (!this.colliders.delete(k)) continue;
      const id = this.colIds.get(k); this.colIds.delete(k);
      if (id != null && C) C.remove(id);
    }
  }
  // A landmark built after the start (streaming.js) puts up walls and trees (or takes a footprint away) where pole lines
  // and bus stops were fitted: those near it are fitted again (their blockers moved with them), as a full build at load
  // fits them, and what is built around you is built again (in slices, from the next frame).
  caughtUp(ch) {
    if (this.off) return;
    const c = this.center, R = this.R + 40;
    let redo = false;
    const touch = (x, z) => { if (!c || (x - c[0]) ** 2 + (z - c[1]) ** 2 < R * R) redo = true; };
    if (this.powC) for (const [li, L] of [...this.powC]) {
      let hit = false;
      for (let k = 0; k < L.P.length && !hit; k++) {
        const a = L.P[k], b = L.P[k + 1] || a, len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 15));
        for (let j = 0; j <= n && !hit; j++) hit = ch.near(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 12);
      }
      if (!hit) continue;
      this.powC.delete(li); this.dropColliders('p' + li + ':');
      for (const p of L.P) touch(p[0], p[1]);
    }
    // bus stops: only footprint walls count (stopBlocked), so only one taken away moves a stop
    if (this.fits && ch.removed.length) for (const key of [...this.fits.keys()]) {
      const i = key >> 2, x = this.S.bus[i] / 10, z = this.S.bus[i + 1] / 10;
      if (!ch.near(x, z, 10, ch.REMOVED)) continue;
      this.fits.delete(key); this.dropColliders('bs' + i, true); this.dropColliders('sh' + i, true); touch(x, z);
    }
    if (redo) this.stale = true;
  }

  // ---------------------------------------------------------------- bus stop placement
  // How far (metres along u, the unit vector from the stop towards the street; negative = back from it) the stop at
  // (x, z) has to move so that its shelter (or bench) and bin, and separately its sign, stand clear of: the carriageway, the kerb and parking
  // lane StreetLife draws, cycle tracks (class 5) and crosswalks (class 8), and building walls. The nearest clear
  // spot wins (ties go back from the street), from 1.5 m towards the street (an island between a cycle track and the
  // kerb) to 5 m back; null if there is none. Cached per stop: it never changes.
  // shelter: true (the shelter and a bin), false (a bench and a bin), -1 (the sign post at (x, z) alone, once the rest
  // has moved). Returns [across, along] (along: -uz, ux) or null.
  stopFit(i, x, z, ux, uz, shelter) {
    const key = i * 4 + (shelter === -1 ? 2 : shelter ? 1 : 0);
    const memo = this.fits || (this.fits = new Map());
    if (memo.has(key)) return memo.get(key);
    const ax = -uz, az = ux, pts = [];
    if (shelter === -1) pts.push([0, 0], [0, 0.12], [0, -0.12]);
    else if (shelter) {
      // the outline is enough: every obstacle is longer than the shelter is deep, so it crosses the outline
      for (let lx = -1.95; lx <= 1.951; lx += 0.39) pts.push([lx, 0.13], [lx, -1.63]);
      for (let lz = -1.278; lz < 0; lz += 0.352) pts.push([-1.95, lz], [1.95, lz]);
      pts.push([-2.5, -0.3]);
    }
    else { for (let lx = -0.95; lx <= 0.951; lx += 0.38) for (const lz of [-0.85, -0.55, -0.25]) pts.push([lx, lz]); pts.push([-1.6, -0.3]); }
    const free = (sh, al) => {
      for (const [lx, lz] of pts) if (this.stopBlocked(x + ax * (lx + al) + ux * (lz + sh), z + az * (lx + al) + uz * (lz + sh), true)) return false;
      return true;
    };
    let fit = null;
    for (const c of STOP_MOVES) if (free(c[0], c[1])) { fit = c; break; }
    memo.set(key, fit);
    return fit;
  }
  // Where a stop sign stands: the mapped point is where drivers stop, often on the street's own middle or in its parking
  // lane. The nearest clear spot beside it wins, on the driver's right if there is one; none within 7 m: no sign.
  signSpot(i) {
    const memo = this.signAt || (this.signAt = new Map()); if (memo.has(i)) return memo.get(i);
    const S = this.S, x = S.stops[i] / 10, z = S.stops[i + 1] / 10, a = S.stops[i + 2] / 1000, c = Math.cos(a), s = Math.sin(a);
    let q = null;
    for (const [d, l] of SIGN_MOVES) { const X = x + s * d + c * l, Z = z - c * d + s * l; if (!this.stopBlocked(X, Z)) { q = [X, Z]; break; } }
    memo.set(i, q); return q;
  }
  // foot: also keep off mapped sidewalks and paths (footways, steps, gravel paths: classes 4, 6, 7). A shelter on the
  // sidewalk left walkers no way past (one was wedged against a wall, 1.3 m from it), and a sign post mid-walk stopped them.
  stopBlocked(x, z, foot = false) {
    const sf = this.g.surface;
    const ids = sf && segsNear(sf.index, x, z);
    if (ids) for (const id of ids) {
      const [ax, az, bx, bz, hw, cls] = sf.index.segs.subarray(id * 6, id * 6 + 6);
      if (cls > 2 && cls !== 5 && cls !== 8 && !(foot && (cls === 4 || cls === 6 || cls === 7))) continue;
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw) return true;   // hw carries the surface index's 0.2 m margin
    }
    if (this.parkLane(x, z)) return true;
    let wall = false;
    this.g.collision.near(x, z, (p) => {
      if (wall || !p.rec || p.removed || p.water || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
      if (pipRing(x, z, p.outer)) wall = true;
    });
    return wall;
  }
  // on a drawn kerb, or in the parking lane inside it
  parkLane(x, z) {
    const S = this.S; if (!S || !this.gCurb) return false;
    for (const ci of this.gCurb.query(x, z, 0)) {
      const L = this.line(S.curbs[ci]), side = S.curbs[ci + 1], s0 = S.curbs[ci + 2] / 10, s1 = S.curbs[ci + 3] / 10;
      const top = L.hw + (S.curbs[ci + 4] ? 2.57 : 0.17) + 0.1;
      for (let k = 0; k + 1 < L.p.length; k++) {
        const [px, pz] = L.p[k], [qx, qz] = L.p[k + 1], dx = qx - px, dz = qz - pz, l = Math.hypot(dx, dz) || 1e-6;
        const t = ((x - px) * dx + (z - pz) * dz) / (l * l); if (t < -0.02 || t > 1.02) continue;
        const s = L.cum[k] + t * l; if (s < s0 || s > s1) continue;
        const off = ((x - px) * -dz + (z - pz) * dx) / l * side;
        if (off > 0 && off < top) return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- one curb run (+ parking lane and cars)
  // A kerb run's samples, with extra points wherever the land between two road vertices is not straight. Each vertex is
  // raised by the terrain on the GPU, so on a long straight block the kerb, gutter and parking strip were straight
  // chords under a bulging lawn (grass and asphalt poking through, parked cars on the grass). A segment is halved while
  // the ground at its midpoint or quarter points, along the kerb line or the strip's inner edge, is over 3 cm off the
  // chord (to 6 levels, pieces of at least 1.5 m). New points take the segment's plain normal; road vertices keep their
  // mitred ones. Cached per run.
  curbRun(i, L, s0, s1, side, o, oIn) {
    const C = this.curbSmp || (this.curbSmp = new Map());
    let out = C.get(i); if (out) return out;
    const smp = this.run(L, s0, s1), TR = this.TR;
    if (!TR) { C.set(i, smp); return smp; }
    const H = (x, z) => Math.max(gridH(TR, x, z), TR.height(x, z));
    out = [smp[0]];
    const off = [o * side, oIn * side];
    const split = (a, b, d) => {
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      if (d >= 6 || l < 3) return;
      const nx = -dz / l, nz = dx / l;
      let bad = false;
      for (const w of off) {
        const ax = a.x + nx * w, az = a.z + nz * w, bx = b.x + nx * w, bz = b.z + nz * w, ha = H(ax, az), hb = H(bx, bz);
        for (const f of [0.25, 0.5, 0.75]) if (Math.abs(H(ax + (bx - ax) * f, az + (bz - az) * f) - (ha + (hb - ha) * f)) > 0.03) { bad = true; break; }
        if (bad) break;
      }
      if (!bad) return;
      const m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, nx, nz, tx: dx / l, tz: dz / l, s: (a.s + b.s) / 2 };
      split(a, m, d + 1); out.push(m); split(m, b, d + 1);
    };
    for (let k = 1; k < smp.length; k++) { split(smp[k - 1], smp[k], 0); out.push(smp[k]); }
    C.set(i, out);
    return out;
  }
  // raise the vertices a kerb run just added (from vertex v0 of mesh M) to the ground grid's own surface, which sits
  // above the bilinear height the GPU lifts them by inside its cells
  liftFrom(M, v0) {
    const TR = this.TR; if (!TR) return;
    const P = M.p, k = TR.k;
    for (let j = v0 * 3; j < P.length; j += 3) P[j + 1] += Math.max(0, gridH(TR, P[j], P[j + 2]) - TR.height(P[j], P[j + 2])) * k;
  }
  curb(i, D, ST, put) {
    const S = this.S, ri = S.curbs[i], side = S.curbs[i + 1], s0 = S.curbs[i + 2] / 10, s1 = S.curbs[i + 3] / 10, park = S.curbs[i + 4];
    const L = this.line(ri), hw = L.hw;
    const o = park ? hw + 2.4 : hw;
    const tr = this.g.terrain; this.TR = tr && tr.on && tr.k ? tr : null;
    const smp = this.curbRun(i, L, s0, s1, side, o, park ? hw - 0.12 : o - 0.4);
    const dv = D.nv, sv = ST.nv;
    const cC = col3('#9d978b');
    for (let k = 0; k + 1 < smp.length; k++) {
      const a = smp[k], b = smp[k + 1];
      const nx = -a.tz * side, nz = a.tx * side;   // outward (away from the road centre), segment normal
      const A = (off) => [a.x + a.nx * side * off, a.z + a.nz * side * off], Bp = (off) => [b.x + b.nx * side * off, b.z + b.nz * side * off];
      const a0 = A(o), b0 = Bp(o), a1 = A(o + 0.17), b1 = Bp(o + 0.17);
      const uvs = [a.s, 0, b.s, 0, b.s, 1, a.s, 1];
      // kerb: road face, top, back face
      D.quad([a0[0], 0.0, a0[1]], [b0[0], 0.0, b0[1]], [b0[0], 0.15, b0[1]], [a0[0], 0.15, a0[1]], [-nx, 0, -nz], cC, 23, 0, uvs);
      D.quad([a0[0], 0.15, a0[1]], [b0[0], 0.15, b0[1]], [b1[0], 0.15, b1[1]], [a1[0], 0.15, a1[1]], [0, 1, 0], cC, 23, 0, uvs);
      D.quad([a1[0], 0.15, a1[1]], [b1[0], 0.15, b1[1]], [b1[0], 0.0, b1[1]], [a1[0], 0.0, a1[1]], [nx, 0, nz], cC, 23, 0, uvs);
      raisedStrip((a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, 0.1, 0.15);   // wheels ride up onto it
      // gutter pan and parking lane
      const g0a = A(o - 0.4), g0b = Bp(o - 0.4);
      ST.quad([g0a[0], 0.036, g0a[1]], [g0b[0], 0.036, g0b[1]], [b0[0], 0.036, b0[1]], [a0[0], 0.036, a0[1]], [0, 1, 0], cC, 25, 0, [a.s, 0, b.s, 0, b.s, 0.4, a.s, 0.4]);
      if (park) {
        const pa = A(hw - 0.12), pb = Bp(hw - 0.12);
        ST.quad([pa[0], 0.036, pa[1]], [pb[0], 0.036, pb[1]], [g0b[0], 0.036, g0b[1]], [g0a[0], 0.036, g0a[1]], [0, 1, 0], cC, 24, 0, [a.s, -0.12, b.s, -0.12, b.s, 2.0, a.s, 2.0]);
      }
    }
    // the two ends closed (one looked into a hollow kerb, at the lawn), and the gutter taken round a street corner
    for (const e of [smp[0], smp[smp.length - 1]]) {
      const at = (off, y) => [e.x + e.nx * side * off, y, e.z + e.nz * side * off], d = e === smp[0] ? -1 : 1;
      D.quad(at(o, 0), at(o + 0.17, 0), at(o + 0.17, 0.15), at(o, 0.15), [e.tx * d, 0, e.tz * d], cC, 23, 0, [0.3, 0, 0.47, 0, 0.47, 1, 0.3, 1]);
    }
    const T = S.turns && S.turns.get(i);
    if (T) {
      const q = (j) => [T[j * 2], 0.036, T[j * 2 + 1]], up = [0, 1, 0], uv = [0.3, 0, 0.7, 0, 0.7, 0.4, 0.3, 0.4];
      ST.quad(q(0), q(1), q(2), q(3), up, cC, 25, 0, uv); ST.quad(q(0), q(3), q(4), q(4), up, cC, 25, 0, uv);
    }
    this.liftFrom(D, dv); this.liftFrom(ST, sv);
    if (!park) return;
    // kerb returns at both ends of the parking bay
    const dr = D.nv;
    for (const e of [smp[0], smp[smp.length - 1]]) {
      const nx = -e.tz * side, nz = e.tx * side;
      const ctr = [e.x + nx * (hw + 1.2), e.z + nz * (hw + 1.2)];
      D.box([ctr[0] - nx * 1.2, ctr[1] - nz * 1.2], [nx, nz], [e.tx, e.tz], 0, 2.45, -0.085, 0.085, 0, 0.15, cC, 23);
    }
    this.liftFrom(D, dr);
    // parked cars
    if (!this.cars) return;
    const occ = park / 9, ow = (this.W.roads[ri][4] || 0) & 3;
    for (let s = s0 + 3.6, k = 0; s < s1 - 3.2; s += 6.3, k++) {
      if (h2(i * 13 + k, 31) > occ) continue;
      const r = h2(i * 13 + k, 32);
      const p = this.at(L, s + (h2(i, k) - 0.5) * 0.8);
      const nx = -p.tz * side, nz = p.tx * side;
      const off = hw + 1.22 + (r - 0.5) * 0.12;
      const x = p.x + nx * off, z = p.z + nz * off;
      // US parking: a car faces the flow of the lane beside it. (-tz, tx) is the right of t, so the side > 0 kerb faces +t;
      // on a one-way street both kerbs face the way it runs (+t along the points, -t against them)
      const f = ow === 1 ? 1 : ow === 2 ? -1 : side > 0 ? 1 : -1, dirx = p.tx * f, dirz = p.tz * f;
      const yaw = yawTo(dirx, dirz) + (h2(i, k + 50) - 0.5) * 0.04;
      const far = (x - this.bx) * (x - this.bx) + (z - this.bz) * (z - this.bz) > 95 * 95;
      const ki = carKindAt(r), sz = CAR_SIZE[CAR_KINDS[ki]];
      put('car' + ki + (far ? 'L' : ''), x, 0.035, z, yaw, col3(carColor(h2(i * 7 + k, 33))));
      this.collidersOnce('c' + i + ':' + k, () => this.g.collision.addBox(x, z, sz[0], sz[1], -yaw, Math.min(1.6, sz[2])));
    }
  }

  // ---------------------------------------------------------------- utility poles and wires
  // A pole line as drawn, worked out once: the map's distribution lines often skip poles (spans of 80 to 360 m that
  // sagged into rooftops and ran diagonally across blocks), so those spans get wood poles about every 42 m where the
  // ground is clear; a pole inside a building is dropped, and a span that would pass through a building (or is still
  // over 90 m) is not strung. Returns { P: [[x, z, keep]], ok: [strung span k -> k+1] }.
  powerLine(li) {
    const C = this.powC || (this.powC = new Map());
    let L = C.get(li); if (L) return L;
    const ln = this.S.power[li], kind = ln[0], col = this.g.collision, sf = this.g.surface, trees = this.g.trees;
    const inBld = (x, z, minH) => {
      let hit = false;
      col.near(x, z, (p) => {
        if (hit || p.removed || p.water || !(p.rec || p.src) || p.h < minH || x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return;
        if (pipRing(x, z, p.outer) && !(p.holes && p.holes.some(h => pipRing(x, z, h)))) hit = true;
      });
      return hit;
    };
    const clear = (x, z) => {
      if (inBld(x, z, 0) || inBld(x + 0.6, z, 0) || inBld(x - 0.6, z, 0) || inBld(x, z + 0.6, 0) || inBld(x, z - 0.6, 0)) return false;
      if (sf && sf.road(x, z, -0.6) >= 0) return false;   // off streets, paths and their verges' edges
      let tree = false; if (trees) trees.forEachNear(x, z, 2, (tx, tz) => { if (Math.hypot(tx - x, tz - z) < 1.8) tree = true; });
      return !tree;
    };
    const raw = []; for (let k = 1; k < ln.length; k += 2) raw.push([ln[k] / 10, ln[k + 1] / 10]);
    const P = [];
    for (let k = 0; k < raw.length; k++) {
      P.push(raw[k]);
      if (kind || k + 1 >= raw.length) continue;
      const [ax, az] = raw[k], [bx, bz] = raw[k + 1], len = Math.hypot(bx - ax, bz - az);
      if (len <= 80) continue;
      const n = Math.ceil(len / 42);
      for (let j = 1; j < n; j++) for (const d of [0, 4, -4, 8, -8]) {
        const t = j / n + d / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        if (clear(x, z)) { P.push([x, z]); break; }
      }
    }
    const keep = P.map(([x, z]) => !inBld(x, z, 0));
    const offs = kind ? [-2.3, 0, 2.3] : [-1.05, 0, 1.05], minH = kind ? 12 : 2.5;
    const ok = [];
    for (let k = 0; k + 1 < P.length; k++) {
      const [ax, az] = P[k], [bx, bz] = P[k + 1], len = Math.hypot(bx - ax, bz - az) || 1e-6;
      let good = keep[k] && keep[k + 1] && len <= (kind ? 400 : 90);
      const px = (bz - az) / len, pz = -(bx - ax) / len, n = Math.ceil(len / 0.8);
      for (let j = 1; good && j < n; j++) {
        const t = j / n; if (t * len < 0.6 || (1 - t) * len < 0.6) continue;
        for (const o of offs) if (inBld(ax + (bx - ax) * t + px * o, az + (bz - az) * t + pz * o, minH)) { good = false; break; }
      }
      ok.push(good);
    }
    L = { P: P.map((p, k) => [p[0], p[1], keep[k]]), ok };
    C.set(li, L); return L;
  }
  power(li, put, wires, near) {
    const kind = this.S.power[li][0], line = this.powerLine(li), P = line.P;
    const cond = kind ? [[-2.3, 19.55], [2.3, 17.05], [-2.3, 14.55], [0, 22]] : [[-1.05, 10.45], [0, 10.45], [1.05, 10.45], [0.0, 8.6]];
    const frames = P.map((p, k) => {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      return { x: p[0], z: p[1], dx, dz, px: dz, pz: -dx };
    });
    frames.forEach((f, k) => {
      if (!near(f.x, f.z, this.R + 40)) return;
      if (near(f.x, f.z) && P[k][2]) {
        put(kind ? 'tower' : (h2(li, k) < 0.22 ? 'utilTx' : 'util'), f.x, 0, f.z, yawTo(f.dx, f.dz));
        this.collidersOnce('p' + li + ':' + k, () => this.g.collision.addCircle(f.x, f.z, kind ? 0.45 : 0.18, 11, 8));
      }
      const g = frames[k + 1]; if (!g || !line.ok[k]) return;
      const span = Math.hypot(g.x - f.x, g.z - f.z); if (span > 400) return;
      const sag = 0.25 + span * (kind ? 0.02 : 0.012);
      for (const [ox, oy] of cond) {
        const ax = f.x + f.px * ox, az = f.z + f.pz * ox, bx = g.x + g.px * ox, bz = g.z + g.pz * ox;
        const nS = 8;
        for (let j = 0; j < nS; j++) {
          const u0 = j / nS, u1 = (j + 1) / nS;
          wires.push(ax + (bx - ax) * u0, oy - sag * 4 * u0 * (1 - u0), az + (bz - az) * u0,
            ax + (bx - ax) * u1, oy - sag * 4 * u1 * (1 - u1), az + (bz - az) * u1);
        }
      }
    });
  }
}

// Overhead wires, 2.5 cm thick. A line is never drawn thinner than a pixel, so past a few steps it is laid on by the share
// of the pixel a wire that thick covers; it is gone before the poles are (they stand within R of the player).
function wireMaterial(R) {
  const m = new THREE.LineBasicMaterial({ color: 0x17191b, transparent: true, depthWrite: false });
  return fogify(m, (shader) => {
    shader.uniforms.uReach = { value: R };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uReach; varying float vThin;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vThin = min(1.0, 0.025 / (0.0026 * length(mvPosition.xyz) / projectionMatrix[1][1])) * (1.0 - smoothstep(0.6, 0.93, length((modelMatrix * vec4(position, 1.0)).xz - cameraPosition.xz) / uReach));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vThin; if (diffuseColor.a < 0.02) discard;');
  });
}

// ---------------------------------------------------------------- road polyline helpers (decimetre world roads)
function roadLine(world, cache, ri) {
  let L = cache.get(ri);
  if (L) return L;
  const r = world.roads[ri], f = r[2], p = [];
  for (let i = 0; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]);
  const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  L = { p, cum, hw: r[1] / 20, cls: r[0] };
  cache.set(ri, L); return L;
}
function roadAt(L, s) {
  const { p, cum } = L;
  let k = 0; while (k < p.length - 2 && cum[k + 1] < s) k++;
  const seg = (cum[k + 1] - cum[k]) || 1e-6, t = clamp((s - cum[k]) / seg, 0, 1);
  const tx = (p[k + 1][0] - p[k][0]) / seg, tz = (p[k + 1][1] - p[k][1]) / seg;
  return { x: p[k][0] + (p[k + 1][0] - p[k][0]) * t, z: p[k][1] + (p[k + 1][1] - p[k][1]) * t, tx, tz, k };
}
// samples between s0 and s1: [{x, z, nx, nz (left normal, miter-scaled), tx, tz, s}]
function roadRun(L, s0, s1) {
  const out = [];
  const a = roadAt(L, s0);
  out.push({ x: a.x, z: a.z, nx: -a.tz, nz: a.tx, tx: a.tx, tz: a.tz, s: s0 });
  for (let k = a.k + 1; k < L.p.length - 1 && L.cum[k] < s1; k++) {
    const p = L.p[k], pa = L.p[k - 1], pb = L.p[k + 1];
    let d0x = p[0] - pa[0], d0z = p[1] - pa[1], d1x = pb[0] - p[0], d1z = pb[1] - p[1];
    const l0 = Math.hypot(d0x, d0z) || 1, l1 = Math.hypot(d1x, d1z) || 1; d0x /= l0; d0z /= l0; d1x /= l1; d1z /= l1;
    let mx = -d0z - d1z, mz = d0x + d1x; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const sc = 1 / Math.max(0.4, mx * -d1z + mz * d1x);
    out.push({ x: p[0], z: p[1], nx: mx * sc, nz: mz * sc, tx: d1x, tz: d1z, s: L.cum[k] });
  }
  const b = roadAt(L, s1);
  out.push({ x: b.x, z: b.z, nx: -b.tz, nz: b.tx, tx: b.tx, tz: b.tz, s: s1 });
  return out;
}

// Candidate moves for a bus stop, [across, along] in metres, cheapest first: across from 1.5 m towards the street to
// 5.5 m back (back wins a tie), along the kerb up to 3 m either way (costing a little more than across, so a stop
// first steps back off a cycle track, then sideways off a crosswalk).
const STOP_MOVES = (() => {
  const out = [];
  for (let k = -12; k <= 44; k++) for (let j = -4; j <= 4; j++) out.push([-k * 0.125, j * 0.75]);
  const cost = ([d, a]) => Math.abs(d) + 1.2 * Math.abs(a) + (d > 0 ? 0.01 : 0);
  return out.sort((p, q) => cost(p) - cost(q));
})();

// ... and for a stop sign, [to the driver's right, back towards the driver]: right before left, aside before back
const SIGN_MOVES = (() => {
  const out = [];
  for (let k = -28; k <= 28; k++) for (let j = -4; j <= 8; j++) out.push([k * 0.25, j * 0.75]);
  const cost = ([d, l]) => (d < 0 ? 1.5 - 1.6 * d : d) + 0.9 * Math.abs(l) + (l < 0 ? 0.4 : 0);
  return out.sort((p, q) => cost(p) - cost(q));
})();

function pipRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

const WHITE = new THREE.Color(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);
const S_names = (S, i) => (i >= 0 && S.names[i]) || 'Shop';
function segD(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
