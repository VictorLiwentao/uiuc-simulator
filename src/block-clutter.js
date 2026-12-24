// The rich street's things (block.js, started by block-green.js): potted plants and chalk boards by the shop doors, low
// iron hoops round some of the trees, iron covers and grates set in the road, a bag or box put out by the bins, and
// pigeons that peck about the walks and fly up when you come. Everything is placed by rule from what the game knows (doors,
// kerbs, pits, bins), clear of doors, walks' middles, crossings and whatever stands there already, so the zone can grow.
// Words on the boards are made up and name no business.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from './env.js';
import { RICH_ZONE, inRich } from './block.js';
import { GROUND } from './layers.js';
import { plantGeo, PLANT, richMat, richDepth } from './block-trees.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hashOf = (x, z) => rng((Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663));
const C = new THREE.Color();
// a part in one colour, its picture in the boards' atlas (uv, or the atlas's white corner)
function tint(g, hex, rect = null) {
  if (g.index) g = g.toNonIndexed(); C.set(hex); const n = g.attributes.position.count, c = new Float32Array(n * 3), u = g.attributes.uv; for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!u) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (let i = 0; i < n; i++) if (rect) g.attributes.uv.setXY(i, rect[0] + u.getX(i) * (rect[2] - rect[0]), rect[1] + (1 - u.getY(i)) * (rect[3] - rect[1])); else g.attributes.uv.setXY(i, 0.004, 0.004);
  return g;
}
const box = (w, h, d, x, y, z, hex) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const cyl = (r0, r1, h, x, y, z, hex, s = 10) => tint(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y, z), hex);
const rod = (a, b, r, hex, s = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); return tint(new THREE.CylinderGeometry(r, r, L, s, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), hex); };
const facets = (g) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };

// ---------------------------------------------------------------- pots
// a profile (radius, height) turned round n sides; n = 4: square, its flats towards the axes
const turned = (P, n, hex) => { let g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * (n === 4 ? Math.SQRT2 : 1), y)), n); if (n === 4) g = facets(g.rotateY(Math.PI / 4)); return tint(g, hex); };
const SOIL = '#3a2c21';
const pots = {
  square: (hex) => [turned([[0.17, 0], [0.24, 0.5], [0.255, 0.5], [0.255, 0.56], [0.215, 0.56], [0.205, 0.5]], 4, hex), box(0.42, 0.01, 0.42, 0, 0.51, 0, SOIL)],
  bowl: (hex) => [turned([[0.15, 0], [0.16, 0.03], [0.27, 0.36], [0.3, 0.4], [0.3, 0.45], [0.262, 0.45], [0.25, 0.4]], 22, hex), cyl(0.255, 0.255, 0.01, 0, 0.405, 0, SOIL, 18)],
  barrel: (hex) => [turned([[0.23, 0], [0.285, 0.14], [0.3, 0.24], [0.285, 0.34], [0.25, 0.46], [0.225, 0.46], [0.225, 0.42]], 16, hex), tint(new THREE.TorusGeometry(0.29, 0.012, 5, 20).rotateX(Math.PI / 2).translate(0, 0.14, 0), '#2a2723'), tint(new THREE.TorusGeometry(0.288, 0.012, 5, 20).rotateX(Math.PI / 2).translate(0, 0.33, 0), '#2a2723'), cyl(0.235, 0.235, 0.01, 0, 0.42, 0, SOIL, 16)],
};
const POTS = [['square', '#3b3d3e', 0.51, 0.62], ['bowl', '#9a5236', 0.4, 0.68], ['square', '#8c8a83', 0.51, 0.62], ['barrel', '#6e4a2c', 0.42, 0.64], ['bowl', '#4a4f50', 0.4, 0.68]];   // kind, colour, soil height, plant's width

// ---------------------------------------------------------------- chalk boards
const BOARDS = [['LUNCH', 'SPECIAL', 'soup + half sandwich', '11 to 3'], ['OPEN', 'LATE', 'every night', 'till 2 am'], ['HOT', 'CIDER', 'fresh donuts', 'come get warm'], ['COFFEE', '& STUDY', 'free refills', 'plenty of outlets'], ['TODAY', 'chili bowl', 'corn bread', 'pumpkin pie'], ['STUDENTS', '10% OFF', 'just show', 'your ID']];
const BW = 170, BH = 300;
const CHALK = '"Chalkduster", "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
// (the first word in a font the page has not used yet has the browser look for it: 70 ms, so behind the loading screen)
export function warmChalk() { drawn = drawn || boardsTexture(); }
let drawn = null;
export function boardsTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320; const c = cv.getContext('2d'), r = rng(12); c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 320);
  BOARDS.forEach((T, i) => {
    const x = i * BW + 4, y = 14; c.save(); c.beginPath(); c.rect(x, y, BW - 6, BH); c.clip(); c.fillStyle = '#23282a'; c.fillRect(x, y, BW, BH);
    for (let k = 0; k < 26; k++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(205,212,205,${0.03 + 0.05 * r()})`); g.addColorStop(1, 'rgba(205,212,205,0)'); c.save(); c.translate(x + r() * BW, y + r() * BH); c.rotate(-0.5 + r() * 0.4); c.scale(30 + r() * 70, 8 + r() * 16); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }   // wiped chalk
    const F = CHALK, cols = ['#f2efe4', '#f3cf66', '#f0a58a', '#a9d8c8'], hot = cols[1 + i % 3], cx = x + BW / 2 - 3;
    const write = (t, yy, size, col, tilt = 0) => { c.save(); c.translate(cx, yy); c.rotate(tilt); c.textAlign = 'center'; c.fillStyle = col; let s = size; do { c.font = `${s--}px ${F}`; } while (c.measureText(t).width > BW - 24); c.globalAlpha = 0.92; c.fillText(t, 0, 0); c.restore(); };
    write(T[0], y + 62, 36, i % 2 ? hot : cols[0], -0.03); write(T[1], y + 108, 34, i % 2 ? cols[0] : hot, 0.02);
    c.strokeStyle = hot; c.lineWidth = 2.5; c.globalAlpha = 0.8; c.beginPath(); for (let k = 0; k <= 20; k++) c.lineTo(x + 24 + k * (BW - 54) / 20, y + 132 + Math.sin(k * 1.3) * 3); c.stroke(); c.globalAlpha = 1;
    write(T[2], y + 172, 19, cols[0]); write(T[3], y + 202, 19, cols[0]);
    c.strokeStyle = cols[0]; c.lineWidth = 2; c.globalAlpha = 0.75;   // a leaf or a cup at the foot
    c.beginPath(); if (i % 2) { c.ellipse(cx, y + 250, 26, 6, 0, 0, 6.3); c.moveTo(cx - 26, y + 250); c.quadraticCurveTo(cx - 20, y + 280, cx, y + 280); c.quadraticCurveTo(cx + 20, y + 280, cx + 26, y + 250); c.moveTo(cx + 25, y + 256); c.ellipse(cx + 28, y + 262, 9, 8, 0, -1.4, 1.6); } else { c.moveTo(cx, y + 285); c.lineTo(cx, y + 232); c.moveTo(cx, y + 278); c.quadraticCurveTo(cx - 34, y + 262, cx, y + 232); c.quadraticCurveTo(cx + 34, y + 262, cx, y + 278); } c.stroke(); c.globalAlpha = 1;
    for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(35,40,42,${0.5 * r()})`; c.fillRect(x + r() * BW, y + r() * BH, 1.5, 1.5); }   // the grain of the slate
    c.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true; return t;
}
const rectOf = (i) => [(i * BW + 5) / 1024, 15 / 320, (i * BW + BW - 3) / 1024, (14 + BH - 1) / 320];
function aframe(i, wood) {
  const P = [], tilt = 0.2, H = 1.0, W = 0.58;
  for (const s of [1, -1]) {
    const q = [tint(new THREE.PlaneGeometry(W - 0.09, H - 0.2).translate(0, H / 2 + 0.05, 0.013), '#ffffff', rectOf((i + (s < 0 ? 2 : 0)) % BOARDS.length)), box(W - 0.07, H - 0.18, 0.012, 0, H / 2 + 0.05, 0, '#1d2123'),
      box(0.045, H + 0.02, 0.03, -W / 2 + 0.02, H / 2, 0, wood), box(0.045, H + 0.02, 0.03, W / 2 - 0.02, H / 2, 0, wood), box(W, 0.05, 0.032, 0, H - 0.025, 0, wood), box(W - 0.05, 0.05, 0.03, 0, 0.13, 0, wood)];
    for (const g of q) { g.translate(0, -H, 0).rotateX(-tilt); if (s < 0) g.rotateY(Math.PI); g.translate(0, H * Math.cos(tilt) + 0.012, s * 0.014); P.push(g); }
  }
  for (const x of [-1, 1]) P.push(rod([x * (W / 2 - 0.01), 0.32, -0.15], [x * (W / 2 - 0.01), 0.32, 0.15], 0.005, '#8d9092', 4));
  return P;
}
// a menu in a frame on a post
function stand(i) {
  const k = '#1b1d1f', P = [cyl(0.19, 0.21, 0.035, 0, 0.018, 0, k, 18), cyl(0.018, 0.018, 1.05, 0, 0.55, 0, k, 8)], q = [box(0.36, 0.5, 0.03, 0, 0, -0.018, k), tint(new THREE.PlaneGeometry(0.31, 0.45).translate(0, 0, 0.002), '#efe7d2', [0.004, 0.004, 0.005, 0.005]), tint(new THREE.PlaneGeometry(0.25, 0.38).translate(0, 0, 0.0095), '#ffffff', rectOf(i % BOARDS.length))];
  for (const g of q) P.push(g.rotateX(-0.5).translate(0, 1.2, 0.03)); return P;
}
// low hoops round a pit, W x D metres
function hoops(W, D) {
  const P = [], k = '#17191a', H = 0.36, r = 0.011;
  const side = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 0.36)), tx = (bx - ax) / L, tz = (bz - az) / L; P.push(rod([ax, 0.12, az], [bx, 0.12, bz], 0.008, k, 5));
    for (let i = 0; i < n; i++) { const w = L / n, x = ax + tx * (i + 0.5) * w, z = az + tz * (i + 0.5) * w, R = w * 0.5 - 0.004; P.push(tint(new THREE.TorusGeometry(R, r, 5, 9, Math.PI).rotateY(Math.atan2(-tz, tx)).translate(x, H - R, z), k)); for (const s of [-1, 1]) P.push(rod([x + tx * s * R, 0, z + tz * s * R], [x + tx * s * R, H - R, z + tz * s * R], r, k, 5)); }
  };
  const a = W / 2, b = D / 2; side(-a, -b, a, -b); side(a, -b, a, b); side(a, b, -a, b); side(-a, b, -a, -b);
  for (const x of [-a, a]) for (const z of [-b, b]) P.push(cyl(0.02, 0.02, 0.44, x, 0.22, z, k, 7), tint(new THREE.SphereGeometry(0.032, 8, 6).translate(x, 0.455, z), k));
  return P;
}
// a tied bin bag, a box folded flat against it
function bag(r, hex, s) {
  const g = new THREE.SphereGeometry(0.3 * s, 14, 10), p = g.attributes.position, o = r() * 9, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), h = v.y / (0.3 * s), f = 1 + 0.07 * Math.sin(a * 5 + o + h * 3) + 0.05 * Math.sin(a * 9 + o * 2) + 0.05 * Math.sin(h * 11 + a * 3), top = h > 0.55 ? 1 - (h - 0.55) * 1.35 : 1; p.setXYZ(i, v.x * f * top * 1.05, h < -0.55 ? -0.165 * s : v.y * (h > 0.8 ? 1.3 : 0.95), v.z * f * top); }
  g.translate(0, 0.165 * s, 0); g.computeVertexNormals(); return tint(g, hex);
}
function carton(w, h, d, hex) { return [box(w, h, d, 0, h / 2, 0, hex), box(w * 0.1, 0.002, d + 0.004, 0, h, 0, '#c2a878'), tint(new THREE.PlaneGeometry(w * 0.98, d * 0.45).rotateX(-Math.PI / 2 + 0.5).translate(0, h + 0.03, d * 0.62), hex)]; }

// ---------------------------------------------------------------- pigeons
export const HUES = ['#6f757e', '#5c626c', '#868b92', '#7a716c', '#4b4f57'];
export function pigeon(flying) {
  const P = [], put = (g, hex, part = 0) => { g = tint(g, hex); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); P.push(g); };
  const ell = (rx, ry, rz, x, y, z, tilt, hex, n = 10, part = 0) => put(new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(rx, ry, rz).rotateX(tilt).translate(x, y, z), hex, part);
  const b = '#ffffff';   // (white: the bird's own grey comes from its instance colour)
  ell(0.066, 0.064, 0.125, 0, 0.155, 0, -0.32, b, 12); ell(0.045, 0.06, 0.047, 0, 0.215, 0.085, 0.45, '#6d8f86', 10, 1); ell(0.029, 0.029, 0.034, 0, 0.272, 0.112, 0, '#8d949d', 9, 1);
  put(new THREE.ConeGeometry(0.009, 0.032, 5).rotateX(Math.PI / 2).translate(0, 0.266, 0.155), '#2b2b2b', 1); for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.0065, 5, 4).translate(s * 0.026, 0.278, 0.122), '#d8662a', 1);
  put(new THREE.BoxGeometry(0.07, 0.01, 0.12).rotateX(-0.22).translate(0, 0.108, -0.155), '#c9ccd2'); put(new THREE.BoxGeometry(0.072, 0.011, 0.03).rotateX(-0.22).translate(0, 0.092, -0.224), '#3b3d42');
  if (!flying) {
    for (const s of [-1, 1]) { ell(0.02, 0.05, 0.115, s * 0.058, 0.158, -0.02, -0.26, '#dfe2e6', 9); put(new THREE.BoxGeometry(0.012, 0.055, 0.016).rotateX(-0.26).translate(s * 0.074, 0.15, -0.045), '#33353a'); put(new THREE.BoxGeometry(0.012, 0.05, 0.016).rotateX(-0.26).translate(s * 0.07, 0.138, -0.085), '#33353a');
      put(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 5).translate(s * 0.03, 0.05, 0.01), '#c1523f', 2 + (s > 0)); put(new THREE.BoxGeometry(0.03, 0.006, 0.05).translate(s * 0.03, 0.005, 0.022), '#c1523f', 2 + (s > 0)); }
  } else for (const s of [-1, 1]) {   // a wing: arm and hand, the shader beats it about its root
    const w = new THREE.BufferGeometry(); const q = [[0.045, 0.07], [0.045, -0.09], [0.2, 0.085], [0.2, -0.1], [0.36, -0.02], [0.33, -0.11]]; const at = (i, y = 0) => [s * q[i][0], 0.185 + y, q[i][1]];
    const T = [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5]], pos = []; for (const t of T) for (const i of s > 0 ? t : [t[0], t[2], t[1]]) pos.push(...at(i));
    w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.computeVertexNormals(); put(w, '#d3d7dc', s > 0 ? 5 : 4);
  }
  return mergeGeometries(P);
}
export function birdMaterial(flying) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, side: flying ? THREE.DoubleSide : THREE.FrontSide }); if (flying) m.defines.BIRD_FLY = '';
  return fogify(m, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart; attribute vec3 aPose;   // how far the head is down, the step or the beat, how far it is walking')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef BIRD_FLY
  if (aPart > 3.5) { float x = abs(transformed.x) - 0.045, a = sin(aPose.y) * aPose.z + 0.12, e = clamp((x - 0.155) / 0.155, 0.0, 1.0), b = a + sin(aPose.y - 0.9) * 0.6 * e * aPose.z; float g = sign(transformed.x);
    float r1 = min(x, 0.155), r2 = max(0.0, x - 0.155); transformed.x = g * (0.045 + cos(a) * r1 + cos(b) * r2); transformed.y += sin(a) * r1 + sin(b) * r2; }
  #else
  if (aPart > 0.5 && aPart < 1.5) { float a = aPose.x * 1.55; vec2 q = transformed.yz - vec2(0.17, 0.05); transformed.yz = vec2(0.17, 0.05) + vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); transformed.y -= aPose.x * 0.045; transformed.z += sin(aPose.y * 2.0) * 0.014 * aPose.z; }
  else if (aPart > 1.5) { float a = sin(aPose.y + (aPart > 2.5 ? 3.1416 : 0.0)) * 0.55 * aPose.z; float y = transformed.y - 0.09; transformed.z += -sin(a) * y; }
  #endif`);
  });
}
// The flock. Each bird is on the ground (pecking, looking, walking a few steps) or in the air (up, round, and down at
// another of the spots, or the same one once you have gone).
class Pigeons {
  constructor(g, own, spots) {
    this.g = g; this.own = own; this.spots = spots; const r = this.r = rng(77), N = this.N = Math.min(26, spots.length * 7); this.B = [];
    const make = (fly) => { const m = new THREE.InstancedMesh(pigeon(fly), birdMaterial(fly), N); m.geometry.setAttribute('aPose', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, C.set('#fff')); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.name = 'block-pigeons'; own.group.add(m); return m; };
    this.ground = make(false); this.air = make(true);
    for (let i = 0; i < N; i++) { const s = i % spots.length, [x, z] = this.place(s); this.B.push({ s, x, z, y: 0, yaw: r() * 6.283, air: 0, wait: 0, peck: 0, step: 0, walk: 0, t: r() * 3, mode: 0, hue: HUES[Math.floor(r() * HUES.length)], size: 0.92 + r() * 0.18, ph: r() * 6 }); }
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.sc = new THREE.Vector3();
  }
  place(s) { const [X, Z] = this.spots[s]; for (let k = 0; k < 12; k++) { const a = this.r() * 6.283, d = Math.sqrt(this.r()) * 2.4, x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d * 0.55; if (this.own.free(x, z)) return [x, z]; } return [X, Z]; }
  update(dt) {
    const g = this.g, P = g.player.pos, r = this.r, S = g.surface, fast = Math.min(3.5, (g.player.speed || 0) * 0.45), dark = U.uNight.value > 0.6 || U.uSnow.value > 0.3 || U.uWet.value > 0.6; let a = 0, b = 0; if (dt > 0.1) dt = 0.1;
    this.ground.visible = this.air.visible = !dark; if (dark) return;
    for (const o of this.B) {
      const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz);
      if (o.mode < 2) {
        if (d < 2.6 + fast && !o.scare) o.scare = 0.02 + r() * 0.35 + d * 0.05;
        if (o.scare && (o.scare -= dt) <= 0) {   // up and away from you, then round to a spot you are not at
          o.scare = 0; const far = this.spots.map((s, i) => i).filter(i => Math.hypot(this.spots[i][0] - P.x, this.spots[i][1] - P.z) > 14 && Math.hypot(this.spots[i][0] - o.x, this.spots[i][1] - o.z) < 130); o.s = far.length ? far[Math.floor(r() * far.length)] : o.s;
          const l = Math.max(0.3, d), [tx, tz] = this.place(o.s); o.mode = 2; o.air = 0; o.hold = far.length ? 0 : 9; o.x0 = o.x; o.z0 = o.z; o.x1 = tx; o.z1 = tz; o.ux = dx / l + (r() - 0.5) * 0.8; o.uz = dz / l * 0.4 + (r() - 0.5) * 0.5; o.top = 5.5 + r() * 5; o.T = 5 + Math.hypot(tx - o.x, tz - o.z) / 9 + r() * 1.5;
        }
      }
      if (o.mode === 2) {
        o.air += dt; const u = Math.min(1, o.air / o.T), e = u * u * (3 - 2 * u), away = Math.sin(u * Math.PI) * 9, px = o.x, pz = o.z, py = o.y;
        o.x = o.x0 + (o.x1 - o.x0) * e + o.ux * away; o.z = o.z0 + (o.z1 - o.z0) * e + o.uz * away; const up = 1 - Math.exp(-o.air * 1.1), dn = Math.min(1, (o.T - o.air) / 2.6); o.y = o.top * up * dn * dn * (3 - 2 * dn);
        const vx = o.x - px, vz = o.z - pz; if (vx * vx + vz * vz > 1e-7) o.yaw = Math.atan2(vx, vz); o.pitch = Math.max(-0.7, Math.min(0.5, (py - o.y) / Math.max(0.02, Math.hypot(vx, vz)) * 0.6)); o.ph += dt * (o.y > py ? 46 : 24);
        if (u >= 1) { o.mode = 0; o.y = 0; o.t = 0.5 + r(); o.peck = 0; }
      } else if (d < 60) {
        o.t -= dt; if (o.t <= 0) { const k = r(); o.act = k < 0.5 ? 'peck' : k < 0.75 ? 'look' : 'walk'; o.t = o.act === 'walk' ? 0.8 + r() * 1.6 : 0.7 + r() * 1.8; if (o.act === 'walk') { const [X, Z] = this.spots[o.s]; o.to = Math.hypot(o.x - X, o.z - Z) > 2.2 ? Math.atan2(X - o.x, Z - o.z) : o.yaw + (r() - 0.5) * 2.6; } }
        const go = o.act === 'walk' ? 1 : 0; o.walk += (go - o.walk) * Math.min(1, dt * 8); o.peck += ((o.act === 'peck' ? 0.5 + 0.5 * Math.sin(o.ph * 1.7) : 0) - o.peck) * Math.min(1, dt * 12); o.ph += dt * (go ? 13 : 6);
        if (go) { let q = o.to - o.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); o.yaw += q * Math.min(1, dt * 5); const nx = o.x + Math.sin(o.yaw) * 0.32 * dt, nz = o.z + Math.cos(o.yaw) * 0.32 * dt; if (this.own.free(nx, nz)) { o.x = nx; o.z = nz; } else o.t = 0; }
      }
      const fly = o.mode === 2, m = fly ? this.air : this.ground, i = fly ? b++ : a++, w = fly ? 0.3 + 0.7 * (o.y > 0.3 ? 1 : 0.6) : o.walk;
      this.q.setFromEuler(this.e.set(fly ? o.pitch : 0, o.yaw, fly ? Math.sin(o.air * 1.3 + o.ph * 0.01) * 0.2 : 0, 'YXZ')); this.m.compose(this.p.set(o.x, S.height(o.x, o.z) + o.y, o.z), this.q, this.sc.setScalar(o.size)); m.setMatrixAt(i, this.m); m.setColorAt(i, C.set(o.hue)); m.geometry.attributes.aPose.setXYZ(i, o.peck, o.ph, w);
    }
    for (const [m, n] of [[this.ground, a], [this.air, b]]) { m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.aPose.needsUpdate = true; }
  }
}

// on grass only when all of these are: the lawn map is a drawn picture, and its edge can fall either way from start to start
const LAWN = [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]];
export class Clutter {
  constructor(game, own, tex) {
    this.g = game; this.own = own; this.items = []; this.plants = { box: [], mums: [] }; this.said = [];
    // (made a part a frame: chores.js)
    const me = this; game.chores.add(function* () { me.byDoors(); yield; me.hoops(); yield; me.binBags(); yield; me.solid(drawn || boardsTexture()); drawn = null; yield; me.green(); yield; me.iron(tex); yield; me.pigeons = new Pigeons(game, own, me.flocks()); });
  }
  update(dt) { if (this.pigeons) this.pigeons.update(dt); }
  // may something r metres round stand here: on a walk or paving, off its middle, clear of doors and of all that stands
  clear(x, z, r, door = null, walk = 0.3) {
    const g = this.g, S = g.surface; if (!inRich(x, z)) return false; const k = S.road(x, z, 0); if (k >= 0 && k !== 4 && k !== 3) return false; if (S.road(x, z, walk) === 4 || LAWN.every(([u, v]) => S.lawn(x + u, z + v))) return false;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (g.collision.inside(px, pz)) return false; const q = S.road(px, pz, -0.25); if (q >= 0 && q <= 2) return false; }
    if (g.collision.inside(x, z)) return false;
    for (const d of g.interiors.doors) { const dx = x - d.x, dz = z - d.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const out = dx * d.nx + dz * d.nz, side = Math.abs(dx * d.nz - dz * d.nx); if (out > -0.5 && out < 3.5 && side < (d.half || 1) + r + (door === d ? 0.1 : 0.25)) return false; }
    for (const t of this.own.trees) if (Math.hypot(t.x - x, t.z - z) < 1.05 + r) return false;
    for (const o of this.said) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r + 0.25) return false;
    return true;
  }
  put(parts, x, z, yaw, r, h, solid = true) { this.said.push([x, z, r]); const g = parts.length > 1 ? mergeGeometries(parts) : parts[0]; g.rotateY(yaw).translate(x, 0, z); this.items.push({ g, x, z }); if (solid) this.g.collision.addCircle(x, z, r * 0.92, h, 8); }
  byDoors() {
    const W = [], g = this.g; let boards = 0;
    for (const d of g.interiors.doors) if (inRich(d.x, d.z)) W.push(d);
    W.sort((a, b) => a.x - b.x || a.z - b.z);
    for (const d of W) {
      const r = hashOf(d.x, d.z), tx = d.nz, tz = -d.nx, half = d.half || 1, home = d.kind !== 'shop'; r(); r(); const roll = r();
      const at = (u, v) => [d.x + tx * u + d.nx * v, d.z + tz * u + d.nz * v];
      if (home || roll < 0.62) {   // a pair of pots by the door (one, where there is no room for the other)
        const K = POTS[Math.floor(r() * POTS.length)], what = r() < 0.45 ? 'mums' : 'box';
        for (const s of [-1, 1]) for (const [u, v] of [[half + 0.45, 0.42], [half + 0.8, 0.42], [half + 1.2, 0.4], [half + 0.5, 0.75], [half + 1.6, 0.4]]) { const [x, z] = at(s * u, v); if (!this.clear(x, z, 0.32, d, 0.1)) continue; this.pot(K, what, x, z, Math.atan2(d.nx, d.nz), r); break; }
      }
      if (!home && (roll > 0.5 || boards < 2)) {
        // beside the door towards the kerb, its faces along the street for those who come
        let done = false; for (const [u, v] of [[half + 1.0, 1.35], [-half - 1.0, 1.35], [half + 1.3, 0.75], [-half - 1.3, 0.75], [half + 2, 0.7], [-half - 2, 0.7], [half + 1.2, 2.6], [-half - 1.2, 2.6]]) { const [x, z] = at(u, v); if (done || !this.clear(x, z, 0.42, d, 0.15)) continue; const yaw = Math.atan2(tx, tz) + (r() - 0.5) * 0.4; if (r() < 0.78) this.put(aframe(boards, r() < 0.5 ? '#6b4a2f' : '#2b2622'), x, z, yaw, 0.36, 1); else this.put(stand(boards), x, z, Math.atan2(d.nx, d.nz) + (r() - 0.5) * 0.3, 0.22, 1.3); boards++; done = true; }
      }
    }
  }
  pot(K, what, x, z, yaw, r) { const s = 0.92 + r() * 0.16; this.put(pots[K[0]](K[1]).map(g => g.scale(s, s, s)), x, z, yaw, 0.3 * s, 0.9); this.plants[what].push([x, z, K[2] * s, K[3] * s * (0.95 + r() * 0.2), r() * 6.283]); }
  hoops() {
    for (const t of this.own.trees) {
      const r = hashOf(t.x, t.z), k = r(); if (k > 0.55) continue; let ok = true; const p = (this.g.world._pits || []).find(p => Math.hypot(p[0] - t.x, p[1] - t.z) < 0.5); if (!p) continue;
      const q = 0.78; for (let i = 0; i < 12 && ok; i++) { const a = i / 12 * 6.283; const c = this.g.collision.inside(t.x + Math.cos(a) * 1.1, t.z + Math.sin(a) * 1.1); if (c) ok = false; } if (!ok) continue;
      const g = mergeGeometries(hoops(q * 2, q * 2)); g.rotateY(Math.atan2(-p[3], p[2])).translate(t.x, 0, t.z); this.items.push({ g, x: t.x + 0.7, z: t.z }); this.g.collision.addBox(t.x, t.z, q * 2, q * 2, Math.atan2(p[3], p[2]), 0.45);
      if (k < 0.3) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + r(); this.plants[r() < 0.6 ? 'mums' : 'box'].push([t.x + Math.cos(a) * 0.48, t.z + Math.sin(a) * 0.48, 0, 0.36 + r() * 0.1, r() * 6.283]); }
    }
  }
  // put out by some of the bins: bags, a carton
  binBags() {
    let n = 0; for (const p of [...this.g.collision.polys]) {
      const w = p.maxx - p.minx, d = p.maxz - p.minz, x = (p.minx + p.maxx) / 2, z = (p.minz + p.maxz) / 2; if (p.removed || !inRich(x, z) || !(p.h > 0.95 && p.h < 1.1 && w > 0.5 && w < 0.7 && d > 0.5 && d < 0.65)) continue;   // (a corner bin's outline)
      const r = hashOf(x, z); r(); if (r() > 0.34 || n > 7) continue; n++;
      for (let i = 0, k = 1 + Math.floor(r() * 2.4); i < k; i++) { const a = r() * 6.283, q = 0.72 + 0.25 * r(), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q * 0.7; if (this.clear(X, Z, 0.24, null, -0.2)) this.put(r() < 0.7 ? [bag(r, r() < 0.75 ? '#17181a' : '#23282b', 0.8 + r() * 0.3)] : carton(0.42, 0.28, 0.32, '#9c7a4f'), X, Z, r() * 6.283, 0.26, 0.5, false); }
    }
  }
  solid(boards) {
    const off = [], g = mergeGeometries(this.items.map(i => i.g)); let o = 0; for (const it of this.items) { const n = it.g.attributes.position.count; off.push([o, n]); o += n; it.g.dispose(); }
    const attr = g.attributes.position, base = this.items.map(() => 0), S = this.g.surface, lift = (i, y) => { const [a, n] = off[i], d = y - base[i]; base[i] = y; for (let k = a; k < a + n; k++) attr.array[k * 3 + 1] += d; };
    this.items.forEach((it, i) => lift(i, S.guess(it.x, it.z))); g.computeBoundingSphere();
    const m = this.mesh = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ map: boards, vertexColors: true, roughness: 0.68, metalness: 0.08 }))); m.castShadow = m.receiveShadow = true; m.name = 'block-clutter'; this.own.group.add(m);
    this.own.later(this.items.map((it, i) => ({ x: it.x, z: it.z, of: attr, put: (y) => lift(i, y) }))); this.count = this.items.length; this.items = null;
  }
  // what grows in the pots and pits: the trees' own leaf material
  green() {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), s3 = new THREE.Vector3();
    for (const what of ['box', 'mums']) {
      const L = this.plants[what]; if (!L.length) continue; const g = plantGeo(PLANT[what], what === 'box' ? 1 : 2, what === 'box' ? 18 : 16), m = new THREE.InstancedMesh(g, richMat, L.length), at = new Float32Array(L.length * 4).fill(1); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(at, 4));
      L.forEach(([x, z, y, s, yaw], i) => { M.compose(V.set(x, this.g.surface.guess(x, z) + y, z), Q.setFromAxisAngle(Y, yaw), s3.set(s, s * 1.05, s)); m.setMatrixAt(i, M); });
      m.customDepthMaterial = richDepth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2; m.name = 'block-plants-' + what; this.own.group.add(m);
      this.own.later(L.map(([x, z, y], i) => ({ x: x + 0.01, z, of: m.instanceMatrix, put: (h) => { m.instanceMatrix.array[i * 16 + 13] = h + y; } })));
    }
  }
  // covers down the lanes, valve caps, grates in the gutters: flat pictures one step over the road, following it
  iron(tex) {
    const pos = [], uv = [], idx = [], list = [], S = this.g.surface, r = rng(31), streets = this.own.streets, N = 4; let attr = null, n = 0;
    const lay = (x, z, w, d, yaw, u0) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), first = pos.length / 3; n++;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * w, b = (j / N - 0.5) * d, X = x + a * c + b * s, Z = z - a * s + b * c, k = pos.length / 3; pos.push(X, S.guess(X, Z) + GROUND.step, Z); uv.push(u0 + i / N * 0.5, j / N); list.push({ x: X, z: Z, put: (y) => { attr.array[k * 3 + 1] = y + GROUND.step; } }); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = first + j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    };
    const open = (x, z) => inRich(x, z) && S.road(x, z, 0.6) >= 0 && S.road(x, z, 0.6) <= 1 && S.road(x, z, 0) !== 8 && !this.g.collision.inside(x, z);
    for (const s of streets) for (let u = 9 + r() * 8, k = 0; u < s.L; u += 21 + r() * 17, k++) {
      const v = (k % 2 ? 1 : -1) * (s.hw > 4.5 ? 1.65 : 1.8) + (r() - 0.5) * 0.5, x = s.ax + s.tx * u - s.tz * v, z = s.az + s.tz * u + s.tx * v; if (open(x, z)) lay(x, z, 0.78, 0.78, r() * 6.283, 0);
      const q = u + 2 + r() * 6, w = v * 0.4 + (r() - 0.5) * 4, X = s.ax + s.tx * q - s.tz * w, Z = s.az + s.tz * q + s.tx * w; if (r() < 0.75 && q < s.L && open(X, Z)) lay(X, Z, 0.24, 0.24, r() * 6.283, 0);
    }
    for (const K of this.own.kerbs) { if (K.L < 9) continue; for (let u = Math.min(4.5, K.L * 0.3); u < K.L - 2; u += 46) lay(K.x + K.tx * u - K.nx * 0.3, K.z + K.tz * u - K.nz * 0.3, 0.74, 0.74, Math.atan2(-K.tz, K.tx), 0.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', attr = new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ map: tex.iron, normalMap: tex.ironN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.5, metalness: 0.45, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
    m.receiveShadow = true; m.name = 'block-iron'; this.own.group.add(m); this.covers = n; this.own.later(list.map(l => ({ ...l, of: attr })));
  }
  // where pigeons gather: open bits of walk near the bins and benches
  flocks() {
    const out = [], r = rng(5), Z = RICH_ZONE; for (let k = 0; k < 900 && out.length < 4; k++) { const s = this.own.streets[Math.floor(r() * this.own.streets.length)], u = r() * s.L, v = (r() < 0.5 ? -1 : 1) * (s.hw + 1.4 + r() * 1.6), x = s.ax + s.tx * u - s.tz * v, z = s.az + s.tz * u + s.tx * v; if (x < Z[0] + 20 || x > Z[2] - 20 || s.cls !== 0) continue; if (out.some(o => Math.hypot(o[0] - x, o[1] - z) < 45)) continue; let ok = true; for (let i = 0; i < 6 && ok; i++) if (!this.own.free(x + Math.cos(i) * 1.6, z + Math.sin(i) * 0.9)) ok = false; if (ok) out.push([x, z]); }
    return out.length ? out : [[(Z[0] + Z[2]) / 2, (Z[1] + Z[3]) / 2]];
  }
}
