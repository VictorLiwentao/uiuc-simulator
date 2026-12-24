// What is put up on the Main Quad for Commencement: the stage with its steps, drapes and lectern, the chairs, a runner down the
// aisle, a balloon arch, planters, poles with pennants, and strings of bulbs that come on as the sun goes. Three draws: the
// set (one mesh, coloured by vertex), the cloth that moves in the air (one mesh, one small atlas), the chairs (instanced).
// Plain and home-made on purpose, and no seals, crests or anyone's name but yours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from '../env.js';
import { AX, STAGE, ROWS, SEAT, MARK, DEAN, seats, clear } from './plan.js';
import { CLOTH } from './people.js';

const _c = new THREE.Color(), PI = Math.PI;
const NAVY = CLOTH.navy, DEEP = CLOTH.deep, ORANGE = CLOTH.orange, GOLD = '#d9a441', WOOD = '#a9794c', CREAM = CLOTH.cream, WHITE = '#e9e7e1';
// a piece: a geometry in one colour (glow: how much it shines after sunset)
function piece(g, col, glow = 0, shade = null) {
  if (g.index) { const h = g.toNonIndexed(); g.dispose(); g = h; } g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), e = new Float32Array(n).fill(glow), p = g.attributes.position.array; _c.set(col);
  for (let i = 0; i < n; i++) { const k = shade ? shade(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) : 1; a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aG', new THREE.BufferAttribute(e, 1)); return g;
}
const box = (x0, x1, y0, y1, z0, z1, col, glow, shade) => piece(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), col, glow, shade);
const rod = (a, b, r, col, seg = 5) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return piece(g, col); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ball = (x, y, z, r, col, glow = 0, d = 1) => piece(new THREE.IcosahedronGeometry(r, d).translate(x, y, z), col, glow);
// pleated cloth from x0 to x1, hanging (facing -z)
function drape(x0, x1, y0, y1, z, col, pleats, deep = 0.07) {
  const n = pleats * 4, g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, n, 1).rotateY(PI).translate((x0 + x1) / 2, (y0 + y1) / 2, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z + Math.sin((p.getX(i) - x0) / (x1 - x0) * pleats * PI * 2) * deep); g.computeVertexNormals(); return piece(g, col, 0, (x, y, zz) => 0.86 + (z - zz) / deep * 0.2);
}

const PW = 1024, PH = 1024;   // the cloth's atlas
const ACORN = (e, x, y, s, a, b) => { e.save(); e.translate(x, y); e.scale(s, s); e.fillStyle = a; e.beginPath(); e.moveTo(-10, -2); e.bezierCurveTo(-10, 12, -4, 18, 0, 23); e.bezierCurveTo(4, 18, 10, 12, 10, -2); e.closePath(); e.fill(); e.fillStyle = b; e.beginPath(); e.moveTo(-13, -2); e.bezierCurveTo(-13, -13, -5, -16, 0, -16); e.bezierCurveTo(5, -16, 13, -13, 13, -2); e.bezierCurveTo(8, 2, -8, 2, -13, -2); e.closePath(); e.fill(); e.strokeStyle = b; e.lineWidth = 2.6; e.lineCap = 'round'; e.beginPath(); e.moveTo(0, -15); e.quadraticCurveTo(0, -20, 3.5, -23); e.stroke(); e.restore(); };
function atlas(year, name) {
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const e = cv.getContext('2d'), font = (getComputedStyle(document.documentElement).getPropertyValue('--font') || 'Georgia').trim() || 'Georgia, serif';
  const text = (t, x, y, px, col, max, sp = 0) => { e.fillStyle = col; e.textAlign = 'center'; e.textBaseline = 'middle'; if ('letterSpacing' in e) e.letterSpacing = sp + 'px'; let s = px; do { e.font = `600 ${s}px ${font}`; s -= 2; } while (e.measureText(t).width > max && s > 10); e.fillText(t, x + sp / 2, y); };
  // 0..300: the words over the stage
  e.fillStyle = NAVY; e.fillRect(0, 0, PW, 300); e.strokeStyle = GOLD; e.lineWidth = 6; e.strokeRect(18, 18, PW - 36, 264); e.lineWidth = 2; e.strokeRect(30, 30, PW - 60, 240);
  text('COMMENCEMENT', PW / 2, 124, 104, '#fbe3a6', PW - 130, 8); text(`CLASS OF ${year}`, PW / 2, 220, 54, '#ffffff', PW - 300, 12); for (const s of [-1, 1]) ACORN(e, PW / 2 + s * 372, 216, 1.5, '#fbe3a6', '#ff8a3c');
  // 300..1000: two tall banners, 256 wide
  [['WELL', 'DONE', ORANGE, '#ffffff', CREAM, NAVY], ['YOU', 'DID IT', NAVY, '#ffffff', CREAM, ORANGE]].forEach(([a, b, bg, fg, x, y], i) => { const X = i * 256; e.fillStyle = bg; e.fillRect(X, 300, 256, 700); e.strokeStyle = 'rgba(255,255,255,.55)'; e.lineWidth = 4; e.strokeRect(X + 14, 314, 228, 672); ACORN(e, X + 128, 450, 4.1, x, y); text(a, X + 128, 660, 84, fg, 200, 2); text(b, X + 128, 750, 84, fg, 200, 2); text(String(year), X + 128, 900, 60, i ? '#ffb46b' : '#ffe2b8', 190, 4); });
  // the lectern's front, and the card on your chair
  e.fillStyle = ORANGE; e.fillRect(520, 308, 240, 300); ACORN(e, 640, 450, 5, CREAM, NAVY);
  e.fillStyle = '#fffdf6'; e.fillRect(772, 308, 244, 160); e.strokeStyle = NAVY; e.lineWidth = 5; e.strokeRect(780, 316, 228, 144); text('RESERVED', 894, 356, 34, ORANGE, 200, 3); text(name || 'You', 894, 414, 50, NAVY, 204);
  e.fillStyle = '#ffffff'; e.fillRect(772, 480, 244, 120);   // (white: plain cloth, coloured by vertex)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const R = { words: [0, 0, 1024, 300], b0: [0, 300, 256, 700], b1: [256, 300, 256, 700], front: [520, 308, 240, 300], card: [772, 308, 244, 160], white: [800, 500, 100, 80] };
// a sheet of cloth: w by h, its top middle at (x, y, z), facing yaw; wave: how much it moves at its foot
function sheet(x, y, z, w, h, yaw, r, wave, col = '#ffffff', nx = 6, ny = 8, tri = false) {
  const g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, -h / 2, 0), uv = g.attributes.uv, p = g.attributes.position, n = p.count, W = new Float32Array(n), C = new Float32Array(n * 3); _c.set(col);
  for (let i = 0; i < n; i++) { const u = uv.getX(i), v = uv.getY(i); if (tri) p.setX(i, p.getX(i) * v); W[i] = wave * (1 - v); uv.setXY(i, (r[0] + u * r[2]) / PW, 1 - (r[1] + (1 - v) * r[3]) / PH); C.set([_c.r, _c.g, _c.b], i * 3); }
  g.rotateY(yaw).translate(x, y, z); g.setAttribute('aW', new THREE.BufferAttribute(W, 1)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}

function chair() {
  const c = WHITE, L = [box(-0.21, 0.21, 0.435, 0.46, -0.2, 0.2, c), box(-0.21, 0.21, 0.62, 0.82, -0.235, -0.215, c)];
  for (const s of [-1, 1]) L.push(rod(V(s * 0.2, 0, 0.22), V(s * 0.2, 0.86, -0.235), 0.012, c, 4), rod(V(s * 0.185, 0, -0.26), V(s * 0.185, 0.45, 0.16), 0.012, c, 4)); return mergeGeometries(L);
}

export function buildSet({ year, name, low, collision }) {
  const L = [], S = STAGE, cols = low ? ROWS.cols.low : ROWS.cols.high, edge = ROWS.col0 + cols * ROWS.seat, tops = [];
  // ---- the stage: boards, a skirt, a runner up the steps
  const bn = 12, bd = (S.z1 - S.z0) / bn; for (let i = 0; i < bn; i++) L.push(box(S.x0, S.x1, S.h - 0.06, S.h, S.z0 + i * bd + 0.006, S.z0 + (i + 1) * bd, WOOD, 0, () => 0.92 + ((i * 7) % 5) * 0.045));
  L.push(box(S.x0 + 0.03, S.x1 - 0.03, 0, S.h - 0.06, S.z0 + 0.12, S.z1, DEEP)); for (const [a, b] of [[S.x0, AX - S.half], [AX + S.half, S.x1]]) L.push(drape(a, b, 0.02, S.h - 0.05, S.z0 + 0.05, NAVY, 13, 0.035), box(a, b, S.h - 0.16, S.h - 0.04, S.z0 - 0.012, S.z0 + 0.03, ORANGE));
  for (const [a, b, h] of S.steps) L.push(box(AX - S.half, AX + S.half, 0, h, a, S.z0 + 0.05, WOOD, 0, (x, y) => (y > h - 0.01 ? 1 : 0.62)), box(AX - 1.0, AX + 1.0, h - 0.02, h + 0.012, a - 0.008, b, ORANGE), box(AX - 1.0, AX + 1.0, h - 0.33, h, a - 0.008, a + 0.01, ORANGE, 0, () => 0.72));
  L.push(box(AX - 1.0, AX + 1.0, S.h - 0.33, S.h, S.z0 - 0.008, S.z0 + 0.01, ORANGE, 0, () => 0.72), box(AX - 1.0, AX + 1.0, S.h, S.h + 0.012, S.z0 - 0.008, S.z1 - 0.9, ORANGE));
  for (const s of [-1, 1]) { const x = AX + s * (S.half + 0.06); L.push(rod(V(x, 0, 108.25), V(x, 0.98, 108.25), 0.022, WHITE), rod(V(x, S.h, 109.4), V(x, S.h + 0.92, 109.4), 0.022, WHITE), rod(V(x, 0.95, 108.25), V(x, S.h + 0.9, 109.4), 0.025, GOLD), ball(x, 1.0, 108.25, 0.045, GOLD)); }
  // ---- behind it: drapes on a frame
  const bz = S.z1 + 0.12, H = 4.0, bw = 7.35; for (const [a, b, c, n] of [[-bw, -5.0, NAVY, 7], [-5.0, -3.7, ORANGE, 4], [-3.7, 3.7, NAVY, 20], [3.7, 5.0, ORANGE, 4], [5.0, bw, NAVY, 7]]) L.push(drape(AX + a, AX + b, S.h * 0.3, H, bz, c, n));
  L.push(box(AX - bw - 0.05, AX + bw + 0.05, H - 0.04, H + 0.08, bz - 0.1, bz + 0.1, GOLD), box(AX - bw, AX + bw, 0, H, bz + 0.1, bz + 0.16, DEEP)); for (const s of [-1, 1]) L.push(box(AX + s * bw - 0.07, AX + s * bw + 0.07, 0, H + 0.1, bz - 0.12, bz + 0.12, GOLD), ball(AX + s * bw, H + 0.24, bz, 0.16, GOLD));
  // ---- the lectern and its microphone, the table with the diplomas
  { const { x, z } = DEAN.lectern, h = S.h, z1 = z - 0.52; L.push(box(x - 0.34, x + 0.34, h, h + 0.08, z1 - 0.24, z1 + 0.24, DEEP), box(x - 0.29, x + 0.29, h + 0.08, h + 1.06, z1 - 0.17, z1 + 0.17, WOOD, 0, () => 0.62), piece(new THREE.BoxGeometry(0.74, 0.05, 0.5).rotateX(-0.28).translate(x, h + 1.1, z1 + 0.02), WOOD), rod(V(x + 0.12, h + 1.1, z1 - 0.12), V(x + 0.05, h + 1.36, z1 + 0.05), 0.008, '#22242a'), ball(x + 0.05, h + 1.37, z1 + 0.06, 0.03, '#15161a')); }
  { const x = AX + 1.95, z = MARK.z + 1.0, h = S.h; L.push(box(x - 0.55, x + 0.55, h + 0.7, h + 0.74, z - 0.3, z + 0.3, WHITE), drape(x - 0.55, x + 0.55, h + 0.02, h + 0.72, z - 0.3, ORANGE, 6, 0.02), box(x - 0.54, x + 0.54, h, h + 0.7, z - 0.27, z + 0.29, ORANGE, 0, () => 0.7)); for (let i = 0; i < 9; i++) { const k = i < 5 ? i : i - 4.5; L.push(piece(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 7).rotateX(PI / 2).translate(x - 0.3 + k * 0.15 * 0.95, h + (i < 5 ? 0.775 : 0.838), z), CREAM), piece(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 7).rotateX(PI / 2).translate(x - 0.3 + k * 0.15 * 0.95, h + (i < 5 ? 0.775 : 0.838), z), ORANGE)); } }
  // ---- planters along its foot
  const pot = (x, z, y, k) => { L.push(piece(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 9).translate(x, y + 0.18, z), k & 1 ? NAVY : CREAM)); for (let i = 0; i < 7; i++) { const a = i * 2.4 + k; L.push(ball(x + Math.cos(a) * 0.15, y + 0.44 + (i % 3) * 0.05, z + Math.sin(a) * 0.15, 0.13, i & 1 ? '#3f6a2c' : '#52803a', 0, 0)); } for (let i = 0; i < 9; i++) { const a = i * 2.1 + k * 1.7; L.push(ball(x + Math.cos(a) * 0.21, y + 0.52 + (i % 4) * 0.05, z + Math.sin(a) * 0.21, 0.05, ['#ff8a1f', '#ffb43c', '#fff3dc'][(i + k) % 3], 0, 0)); } };
  for (const dx of [2.6, 4.2, 5.8]) for (const s of [-1, 1]) pot(AX + s * dx, S.z0 - 0.42, 0, Math.round(dx) + (s > 0 ? 1 : 0)); for (const s of [-1, 1]) pot(AX + s * 6.6, S.z0 + 0.5, S.h, s > 0 ? 2 : 3);
  // ---- a runner down the aisle (in short lengths: it lies on the land)
  for (let z = 81; z < 108.3; z += 1.3) { const b = Math.min(108.4, z + 1.3); L.push(box(AX - 1.05, AX + 1.05, 0.0, 0.035, z, b, NAVY), box(AX - 0.93, AX + 0.93, 0.03, 0.045, z, b, ORANGE)); }
  // ---- the balloon arch you come in by
  { const W = 2.55, top = 3.35; for (let i = 0; i <= 34; i++) { const a = PI * i / 34, x = AX + Math.cos(a) * W, y = 0.2 + Math.pow(Math.sin(a), 0.72) * top; for (let k = 0; k < 3; k++) { const b = k / 3 * PI * 2 + i * 0.9, r = 0.17 + ((i * 7 + k * 3) % 4) * 0.018; L.push(ball(x + Math.cos(a) * Math.cos(b) * 0.16, y + Math.sin(a) * Math.cos(b) * 0.16, 80.6 + Math.sin(b) * 0.17, r, [ORANGE, '#2a4a86', '#f4ead6', '#ff8a2e'][(i + k * 2) % 4], 0, low ? 1 : 2)); } } }
  // ---- poles with pennants, and the strings of bulbs from one to the next, across the aisle and back
  const px = edge + 0.55, PZ = [82.4, 88.2, 94, 99.8, 105.6], cl = [], bulb = (a, b, sag) => { const n = Math.round(a.distanceTo(b) / 0.75); let w = null; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); if (w) L.push(rod(w, p, 0.006, '#23252b', 3)); if (i && i < n) L.push(piece(new THREE.OctahedronGeometry(0.036, 0).translate(p.x, p.y - 0.06, p.z), '#ffe2ae', 1)); w = p; } };
  for (const z of PZ) for (const s of [-1, 1]) { const x = AX + s * px; if (!clear(x, z, 0.2)) continue; const t = V(x, 4.3, z); L.push(rod(V(x, 0, z), t, 0.035, WHITE, 6), ball(x, 4.36, z, 0.07, GOLD), box(x - 0.16, x + 0.16, 0, 0.09, z - 0.16, z + 0.16, DEEP)); tops.push([s, t]); const k = PZ.indexOf(z) & 1; cl.push(sheet(x - s * 0.36, 4.05, z, 0.62, 1.75, PI, R.white, 0.16, (k ? s > 0 : s < 0) ? ORANGE : '#21407c', 3, 6)); }
  for (const s of [-1, 1]) tops.push([s, V(AX + s * bw, H + 0.2, bz)]);
  for (const s of [-1, 1]) { const T = tops.filter(t => t[0] === s).map(t => t[1]); for (let i = 1; i < T.length; i++) bulb(T[i - 1], T[i], 0.5); }
  { const A = tops.filter(t => t[0] < 0).map(t => t[1]), B = tops.filter(t => t[0] > 0).map(t => t[1]); for (let i = 0; i + 1 < Math.min(A.length, B.length); i++) bulb(i & 1 ? B[i] : A[i], i & 1 ? A[i + 1] : B[i + 1], 1.15); }
  // ---- the cloth
  cl.push(sheet(AX, H - 0.12, bz - 0.17, 5.9, 1.73, PI, R.words, 0.02, '#ffffff', 8, 2), sheet(DEAN.lectern.x, S.h + 1.0, DEAN.lectern.z - 0.70, 0.5, 0.62, PI, R.front, 0.015, '#ffffff', 2, 2), sheet(SEAT.x, 0.82, SEAT.z - 0.245, 0.4, 0.26, PI, R.card, 0, '#ffffff', 1, 1));
  for (const s of [-1, 1]) { const x = AX + s * 8.75, z = 110.2; L.push(rod(V(x, 0, z + 0.08), V(x, 5.6, z + 0.08), 0.05, WHITE, 7), ball(x, 5.7, z + 0.08, 0.1, GOLD), rod(V(x - 0.75, 5.4, z + 0.04), V(x + 0.75, 5.4, z + 0.04), 0.03, GOLD), box(x - 0.3, x + 0.3, 0, 0.14, z - 0.2, z + 0.36, DEEP)); cl.push(sheet(x, 5.38, z, 1.4, 3.83, PI, s > 0 ? R.b0 : R.b1, 0.14)); }

  const u = { uGlow: { value: 0 }, uT: { value: 0 } }, group = new THREE.Group(); group.name = 'commence-set';
  const warm = (sh) => { sh.uniforms.uGlow = u.uGlow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG = aG;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG; uniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vG > 0.5 ? vec3(5.0, 3.1, 1.25) * uGlow : diffuseColor.rgb * vec3(0.5, 0.35, 0.19) * uGlow;'); };
  const g = mergeGeometries(L), m = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), warm)); m.name = 'commence-set'; m.castShadow = m.receiveShadow = true; group.add(m); for (const x of L) x.dispose();
  const map = atlas(year, name), cg = mergeGeometries(cl); for (const x of cl) x.dispose();
  const cm = new THREE.Mesh(cg, fogify(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }), (sh) => { sh.uniforms.uGlow = u.uGlow; sh.uniforms.uWT = u.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW; uniform float uWT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.z += aW * (sin(uWT * 1.9 + position.x * 1.3 + position.y * 2.1) + 0.5 * sin(uWT * 3.1 + position.y * 3.7)) - aW * 0.5;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.55, 0.42, 0.28) * uGlow;'); })); cm.name = 'commence-cloth'; cm.castShadow = !low; cm.receiveShadow = true; group.add(cm);
  // ---- the chairs
  const all = seats(low), ch = chair(), ci = new THREE.InstancedMesh(ch, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), warm), all.length + 10); ci.name = 'commence-chairs'; ci.castShadow = !low; ci.receiveShadow = true; const M = new THREE.Matrix4(); all.forEach((s, i) => ci.setMatrixAt(i, M.makeTranslation(s.x, 0, s.z - 0.02))); ci.count = all.length; ci.boundingSphere = new THREE.Sphere(V(AX, 1, 95), 22); group.add(ci);
  const extra = (x, y, z, yaw) => { ci.setMatrixAt(ci.count++, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); ci.instanceMatrix.needsUpdate = true; };
  // ---- what one bumps into (bare: contact.js draws no shade round it and nobody can stand on it)
  const ids = [], solid = (x0, x1, z0, z1, h, stand = false) => { const id = collision.addBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h); collision.polys[id].bare = !stand; if (stand) collision.polys[id].rise = 0.34; ids.push(id); };
  solid(S.x0, S.x1, S.z0, S.z1, S.h, true); for (const [a, , h] of S.steps) solid(AX - S.half, AX + S.half, a, S.z0 + 0.3, h, true); solid(AX - bw, AX + bw, S.z1, S.z1 + 0.4, H); solid(DEAN.lectern.x - 0.36, DEAN.lectern.x + 0.36, DEAN.lectern.z - 0.76, DEAN.lectern.z - 0.28, S.h + 1.1); solid(AX + 1.4, AX + 2.5, MARK.z + 0.7, MARK.z + 1.3, S.h + 0.74);
  for (const s of [-1, 1]) { const a = AX + s * (ROWS.col0 - 0.3), b = AX + s * (edge - 0.3); solid(Math.min(a, b), Math.max(a, b), ROWS.z0 - 0.3, ROWS.z0 + (ROWS.n - 1) * ROWS.pitch + 0.3, 0.9); solid(AX + s * 2.55 - 0.2, AX + s * 2.55 + 0.2, 80.4, 80.8, 1.6); }
  return { group, u, tris: g.attributes.position.count / 3, extra, free() { for (const id of ids) collision.remove(id); g.dispose(); m.material.dispose(); cg.dispose(); cm.material.dispose(); map.dispose(); ch.dispose(); ci.material.dispose(); ci.dispose(); } };
}
