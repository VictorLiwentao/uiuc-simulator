// People: the Character that is you, the quest NPCs and other players. It is one of the realistic people of avatars.js
// (Microsoft Rocketbox, driven by motion capture); in the Illini Suit, or if the people data can't be had, it is the
// stylised student built here (a jointed figure of a handful of merged meshes, faces painted once into a shared atlas,
// colours from vertex colours). The looks below are kept for both and for other players. The walking crowd is crowd.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify, U } from './env.js';
import { peopleIndex, peopleNow, loadAvatar, avatarNow, AvatarRig, personFor, outfitOf, loadMix, mixNow, holdPerson, dropPerson } from './avatars.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------------------------------------ looks
// Append only: other players send indices, so an entry's meaning never changes.
export const LOOKS = {
  skin: ['#f1c9a5', '#e0ac85', '#c68b62', '#9a6643', '#6e4630', '#4a2f22', '#f6d9c4', '#b47a52'],
  hair: ['#1d1611', '#3b2618', '#6b4426', '#a8763f', '#d8b779', '#8c2f1c', '#e8e2d8', '#2b2d3a', '#b5562a', '#f0dcb0', '#d9789c', '#8f7ad0', '#3f8d8a', '#3c5db0'],
  top: ['#ff5f05', '#13294b', '#f4ead8', '#2f5d3a', '#7a1f2b', '#4a4f57', '#c9a35c', '#e7a3b6', '#9cc4e4', '#a89ad6', '#f1d16a', '#1f1f23', '#6f8f5e'],
  bottom: ['#2c3a55', '#1c1c1f', '#6b5b45', '#4a4f57', '#a89b80', '#5a7aa6', '#7a2e3a', '#454d36', '#ddd5c4', '#2d2b45'],
  style: ['hoodie', 'tee', 'blazer', 'jacket', 'sweater', 'dress'],
  hairStyle: ['short', 'long', 'bun', 'cap', 'ponytail', 'bob', 'curly', 'braids', 'pixie', 'buzz', 'wavy', 'quiff'],
  body: ['a', 'b'],
  face: ['bright', 'calm', 'lashes', 'grin', 'freckles', 'soft', 'sly', 'sunny'],
  lower: ['jeans', 'shorts', 'skirt', 'long skirt', 'leggings'],
  shoes: ['#ece8e0', '#1f1f22', '#7a4a2c', '#ff5f05', '#9fb3c8', '#c9a35c'],
  extra: ['none', 'glasses', 'shades', 'headphones', 'scarf'],
  bag: ['none', 'backpack', 'crossbody'],
};
// Menu labels for the chip rows (same order as LOOKS)
export const LOOK_NAMES = {
  style: ['Hoodie', 'Tee', 'Blazer', 'Varsity', 'Sweater', 'Dress'],
  hairStyle: ['Short', 'Long', 'Bun', 'Cap', 'Ponytail', 'Bob', 'Curly', 'Braids', 'Pixie', 'Buzz', 'Wavy', 'Swept'],
  body: ['Type A', 'Type B'],
  face: ['Bright', 'Calm', 'Lashes', 'Grin', 'Freckles', 'Soft', 'Sly', 'Sunny'],
  lower: ['Jeans', 'Shorts', 'Skirt', 'Midi skirt', 'Leggings'],
  extra: ['None', 'Glasses', 'Shades', 'Headphones', 'Scarf'],
  bag: ['None', 'Backpack', 'Crossbody'],
};
export const DEFAULT_LOOK = { skin: 1, hair: 1, top: 0, bottom: 0, style: 0, hairStyle: 0, backpack: true, body: 1, face: 0, lower: 0, shoes: 0, extra: 0, bag: 1 };

// Fill in and range-check a look (from storage, the network or a quest definition).
export function cleanLook(l) {
  const out = { ...DEFAULT_LOOK };
  if (!l || typeof l !== 'object') return out;
  for (const k of Object.keys(LOOKS)) { const v = l[k]; if (Number.isInteger(v) && v >= 0 && v < LOOKS[k].length) out[k] = v; }
  // older saves and clients only know the backpack switch
  if (!Number.isInteger(l.bag) || l.bag < 0 || l.bag >= LOOKS.bag.length) out.bag = l.backpack === false ? 0 : 1;
  out.backpack = out.bag === 1;
  if (!Number.isInteger(l.body)) out.body = [1, 4, 2, 5, 7, 8, 10].includes(out.hairStyle) ? 0 : 1; // a guess for old looks
  // the realistic person picked in the menu (avatars.js); a look without one gets a matching person
  if (typeof l.av === 'string' && /^[a-z]\d\d$/.test(l.av)) out.av = l.av;
  // ... and the clothes of another person put on that face (avatars.js outfitFor)
  if (typeof l.ot === 'string' && /^[a-z]\d\d$/.test(l.ot)) out.ot = l.ot;
  return out;
}
export function loadLook() {
  try { return cleanLook(JSON.parse(localStorage.getItem('uiuc.look') || '{}')); } catch { return { ...DEFAULT_LOOK }; }
}
export function saveLook(l) { localStorage.setItem('uiuc.look', JSON.stringify(l)); }

// A seeded random look that hangs together (palettes weighted toward real-world hair and clothes).
export function randomLook(seed = Math.random() * 1e9) {
  let s = (seed >>> 0) || 1; const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const body = r() < 0.5 ? 0 : 1;
  const hairStyle = body === 0 ? pick([1, 1, 4, 4, 5, 2, 6, 7, 8, 10, 10, 3]) : pick([0, 0, 11, 9, 6, 3, 0, 8, 11]);
  const lower = body === 0 ? pick([0, 0, 2, 3, 4, 1, 4]) : pick([0, 0, 0, 1, 0]);
  const style = body === 0 ? pick([0, 1, 1, 3, 4, 5, 2, 4]) : pick([0, 0, 1, 1, 3, 4, 2]);
  const natural = [0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 7, 8, 9];
  return {
    body, hairStyle, lower, style,
    skin: Math.floor(r() * LOOKS.skin.length), hair: r() < 0.88 ? pick(natural) : pick([10, 11, 12, 13, 6]),
    top: Math.floor(r() * LOOKS.top.length), bottom: Math.floor(r() * LOOKS.bottom.length),
    face: Math.floor(r() * LOOKS.face.length), shoes: pick([0, 0, 0, 1, 1, 2, 3, 4, 5]),
    extra: r() < 0.62 ? 0 : pick([1, 1, 2, 3, 4]), bag: pick([0, 1, 1, 1, 2]),
  };
}

// ------------------------------------------------------------------------------------------------ face atlas
// 4 x 4 cells of 256 px; each cell is the front of a head (see headGeo for the mapping). Transparent where the skin
// shows through: the shader mixes the painted features over the vertex colour by alpha.
const CELL = 256, GRID = 4;
// Face presets: eyes, brows, mouth, extras. The first eight are the menu's; the rest add variety to the crowd.
const FACE_DEFS = [
  { eye: 'round', brow: 'soft', mouth: 'smile' },                       // bright
  { eye: 'almond', brow: 'straight', mouth: 'small' },                  // calm
  { eye: 'lash', brow: 'arched', mouth: 'smile', lips: 1 },              // lashes
  { eye: 'round', brow: 'soft', mouth: 'grin' },                        // grin
  { eye: 'round', brow: 'soft', mouth: 'smile', freckles: 1 },          // freckles
  { eye: 'happy', brow: 'soft', mouth: 'smile', blush: 0.5 },           // soft
  { eye: 'almond', brow: 'arched', mouth: 'smirk' },                    // sly
  { eye: 'lash', brow: 'soft', mouth: 'grin', blush: 0.45, lips: 1 },   // sunny
  { eye: 'lash', brow: 'straight', mouth: 'small', lips: 1 },
  { eye: 'almond', brow: 'thick', mouth: 'smile' },
  { eye: 'round', brow: 'thick', mouth: 'small' },
  { eye: 'lash', brow: 'soft', mouth: 'smile', freckles: 1, lips: 1 },
  { eye: 'happy', brow: 'arched', mouth: 'grin' },
  { eye: 'round', brow: 'straight', mouth: 'smirk', freckles: 1 },
  { eye: 'lash', brow: 'arched', mouth: 'small', blush: 0.35, lips: 1 },
  { eye: 'almond', brow: 'soft', mouth: 'grin' },
];
// where the features sit, in head-local metres (shared with headGeo's UVs)
const FACE_PHI = 0.95, FACE_Y0 = -0.112, FACE_Y1 = 0.072;
let _atlas = null;
function faceAtlas() {
  if (_atlas) return _atlas;
  const cv = document.createElement('canvas'); cv.width = cv.height = CELL * GRID;
  const c = cv.getContext('2d');
  FACE_DEFS.forEach((d, i) => { c.save(); c.translate((i % GRID) * CELL, Math.floor(i / GRID) * CELL); paintFace(c, d); c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.shared = true;
  return (_atlas = t);
}
// head-local (x, y) on the face → pixel in a cell (the inverse of headGeo's mapping)
function fpx(phi, y) { return [CELL * (0.5 + phi / (2 * FACE_PHI)), CELL * (1 - (y - FACE_Y0) / (FACE_Y1 - FACE_Y0))]; }
function paintFace(c, d) {
  const S = CELL / 256;
  const EYE_PHI = 0.335, EYE_Y = -0.014;
  // blush
  const blush = d.blush ?? 0.16;
  for (const s of [-1, 1]) {
    const [x, y] = fpx(s * 0.5, -0.05);
    const g = c.createRadialGradient(x, y, 0, x, y, 20 * S);
    g.addColorStop(0, `rgba(222,104,98,${blush})`); g.addColorStop(1, 'rgba(222,104,98,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 22 * S, 15 * S, 0, 0, TAU); c.fill();
  }
  if (d.freckles) {
    c.fillStyle = 'rgba(120,62,36,0.5)';
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
      const [x, y] = fpx(s * (0.3 + 0.17 * ((k * 37) % 7) / 7), -0.04 - 0.012 * ((k * 3) % 4) / 3);
      c.beginPath(); c.arc(x, y, (1.3 + (k % 3) * 0.45) * S, 0, TAU); c.fill();
    }
  }
  // eyes
  for (const s of [-1, 1]) {
    const [x, y] = fpx(s * EYE_PHI, EYE_Y);
    if (d.eye === 'happy') {
      c.strokeStyle = '#24160f'; c.lineWidth = 4.2 * S; c.lineCap = 'round';
      c.beginPath(); c.arc(x, y + 5 * S, 9 * S, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
      continue;
    }
    const w = (d.eye === 'almond' ? 11.5 : 10) * S, h = (d.eye === 'almond' ? 12.5 : 15) * S;
    // a white that shows around the iris (so eyes read on every skin tone), then the iris filling most of the eye
    c.fillStyle = '#fdfaf4'; c.beginPath(); c.ellipse(x, y, w + 3 * S, h + 1.8 * S, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(x, y - h, x, y + h);
    g.addColorStop(0, '#1a100b'); g.addColorStop(0.55, '#3b2416'); g.addColorStop(1, '#6a4228');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 0.6 * S, w, h, 0, 0, TAU); c.fill();
    c.fillStyle = '#0e0806'; c.beginPath(); c.ellipse(x, y + 1.2 * S, w * 0.48, h * 0.5, 0, 0, TAU); c.fill();
    // highlights (always on the same side: the light's)
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + 3.2 * S, y - 4.5 * S, 3.4 * S, 3.9 * S, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(x - 3.4 * S, y + 5.2 * S, 1.6 * S, 0, TAU); c.fill();
    // upper lid line; lashes flick outward
    c.strokeStyle = '#1b110c'; c.lineCap = 'round';
    c.lineWidth = (d.eye === 'lash' ? 4.2 : 3) * S;
    c.beginPath(); c.ellipse(x, y + 0.5 * S, w + 2.6 * S, h + 1.6 * S, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    if (d.eye === 'lash') {
      c.lineWidth = 2.8 * S; const ox = x + s * (w + 2.2 * S), oy = y - h * 0.42;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + s * 5 * S, oy - 4.5 * S); c.stroke();
      c.beginPath(); c.moveTo(ox - s * 2.5 * S, oy - 3.5 * S); c.lineTo(ox + s * 1.5 * S, oy - 8.5 * S); c.stroke();
    }
    if (d.eye === 'almond') { c.lineWidth = 2.2 * S; c.beginPath(); c.ellipse(x, y + 1.2 * S, w + 1 * S, h + 0.4 * S, 0, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = 'rgba(40,24,16,0.35)'; c.stroke(); }
  }
  // brows: a soft stroke, darker than the skin it sits on
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    const [x, y] = fpx(s * 0.34, 0.019);
    const thick = d.brow === 'thick' ? 5.8 : d.brow === 'straight' ? 4.4 : 4;
    c.strokeStyle = 'rgba(48,30,20,0.82)'; c.lineWidth = thick * S;
    c.beginPath();
    if (d.brow === 'arched') { c.moveTo(x - s * 9 * S, y + 3 * S); c.quadraticCurveTo(x + s * 1 * S, y - 6 * S, x + s * 11 * S, y + 1 * S); }
    else if (d.brow === 'straight' || d.brow === 'thick') { c.moveTo(x - s * 9 * S, y + 1 * S); c.quadraticCurveTo(x, y - 2.5 * S, x + s * 10 * S, y + 0.5 * S); }
    else { c.moveTo(x - s * 9 * S, y + 2 * S); c.quadraticCurveTo(x, y - 4 * S, x + s * 10 * S, y + 1.5 * S); }
    c.stroke();
  }
  // mouth
  const [mx, my] = fpx(0, -0.071);
  const lip = d.lips ? '#b4475a' : '#7d3a33';
  c.lineCap = 'round'; c.strokeStyle = lip; c.fillStyle = lip;
  if (d.mouth === 'smile') { c.lineWidth = 3.4 * S; c.beginPath(); c.arc(mx, my - 9 * S, 11 * S, Math.PI * 0.28, Math.PI * 0.72); c.stroke(); }
  else if (d.mouth === 'small') { c.lineWidth = 3.2 * S; c.beginPath(); c.arc(mx, my - 6 * S, 7 * S, Math.PI * 0.3, Math.PI * 0.7); c.stroke(); }
  else if (d.mouth === 'smirk') { c.lineWidth = 3.2 * S; c.beginPath(); c.moveTo(mx - 7 * S, my); c.quadraticCurveTo(mx + 2 * S, my + 3 * S, mx + 9 * S, my - 3 * S); c.stroke(); }
  else if (d.mouth === 'grin') {
    c.fillStyle = '#5a2524'; c.beginPath(); c.moveTo(mx - 11 * S, my - 3 * S); c.quadraticCurveTo(mx, my + 13 * S, mx + 11 * S, my - 3 * S); c.closePath(); c.fill();
    c.fillStyle = '#fbf7f2'; c.beginPath(); c.moveTo(mx - 9.5 * S, my - 2.4 * S); c.quadraticCurveTo(mx, my + 1.5 * S, mx + 9.5 * S, my - 2.4 * S); c.lineTo(mx + 8 * S, my - 0.2 * S); c.quadraticCurveTo(mx, my + 3 * S, mx - 8 * S, my - 0.2 * S); c.closePath(); c.fill();
    c.fillStyle = 'rgba(214,96,104,0.9)'; c.beginPath(); c.ellipse(mx, my + 5.2 * S, 5 * S, 2.4 * S, 0, 0, TAU); c.fill();
  }
  if (d.lips && d.mouth !== 'grin') { c.fillStyle = 'rgba(190,80,98,0.32)'; c.beginPath(); c.ellipse(mx, my - 0.5 * S, 8 * S, 3.4 * S, 0, 0, TAU); c.fill(); }
}

// ------------------------------------------------------------------------------------------------ materials
// Characters: vertex colours + the face atlas mixed over by alpha + a soft rim so people read against the campus.
function patchPerson(shader) {
  shader.uniforms.uNight = U.uNight;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uNight;')
    .replace('#include <map_fragment>', '#ifdef USE_MAP\n  vec4 faceT = texture2D( map, vMapUv );\n#endif')
    .replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\n  diffuseColor.rgb = mix( diffuseColor.rgb, faceT.rgb, faceT.a );\n#endif')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rimF = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
      totalEmissiveRadiance += diffuseColor.rgb * ( pow( rimF, 3.0 ) * 0.32 + 0.05 ) * ( 1.0 - 0.75 * uNight );`);
}
// hair gets a soft sheen band (a highlight from a light just above the viewer), the stylised "angel ring"
function patchHair(shader) {
  patchPerson(shader);
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
    float ring = pow( saturate( dot( normal, normalize( normalize( vViewPosition ) + upV * 0.9 ) ) ), 16.0 );
    totalEmissiveRadiance += diffuseColor.rgb * ring * 0.55 * ( 1.0 - 0.8 * uNight ) + ring * 0.03 * ( 1.0 - uNight );`);
}
let _mats = null;
export function personMaterials() {
  if (_mats) return _mats;
  const atlas = faceAtlas();
  const cloth = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas, roughness: 0.78, metalness: 0 }), patchPerson);
  const hair = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas, roughness: 0.55, metalness: 0 }), patchHair);
  cloth.userData.shared = hair.userData.shared = true;
  return (_mats = { cloth, hair });
}

// ------------------------------------------------------------------------------------------------ geometry helpers
// Every part is indexed with position / normal / uv / tone. uv points into a face cell (cell-local 0..1); everything
// but the face uses a transparent corner of the cell. tone darkens a vertex (grooves, the underside of hair).
const BORDER = 0.015;
function finish(geo, { keepUV = false, tone = 1 } = {}) {
  if (!geo.index) { const n = geo.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; geo.setIndex(new THREE.BufferAttribute(ix, 1)); }
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'tone'].includes(k)) geo.deleteAttribute(k);
  const n = geo.attributes.position.count;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!keepUV || !geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(BORDER), 2));
  if (!geo.attributes.tone) geo.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(n).fill(tone), 1));
  return geo;
}
function fromArrays(pos, idx, tone) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (tone) g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return finish(g);
}
// Loft through horizontal rings listed top to bottom: [y, rx, rzFront, rzBack = rzFront, cz = 0, x0 = 0].
// p: superellipse exponent (2 round, higher boxier). Closed at both ends.
function loft(rings, segs = 16, p = 2, caps = [true, true]) {
  const pos = [], idx = [], e = 2 / p, sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const r of rings) {
    const [y, rx, rzF, rzB = rzF, cz = 0, x0 = 0] = r;
    for (let j = 0; j < segs; j++) { const a = TAU * j / segs, s = Math.sin(a), c = Math.cos(a); pos.push(x0 + rx * sp(s), y, cz + (c >= 0 ? rzF : rzB) * sp(c)); }
  }
  const R = rings.length;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * segs + j, b = i * segs + (j + 1) % segs, c = a + segs, d = b + segs;
    idx.push(a, c, b, b, c, d);
  }
  if (caps[0]) { const r = rings[0], t = pos.length / 3; pos.push(r[5] || 0, r[0] + Math.min(r[1], r[2]) * 0.12, r[4] || 0); for (let j = 0; j < segs; j++) idx.push(t, j, (j + 1) % segs); }
  if (caps[1]) { const r = rings[R - 1], t = pos.length / 3, o = (R - 1) * segs; pos.push(r[5] || 0, r[0] - Math.min(r[1], r[2]) * 0.12, r[4] || 0); for (let j = 0; j < segs; j++) idx.push(t, o + (j + 1) % segs, o + j); }
  return fromArrays(pos, idx);
}
// A round limb hanging down -y: [y, r] rings, domed ends.
function limb(rs, segs = 12, sx = 1, sz = 1) { return loft(rs.map(([y, r, dz = 0]) => [y, r * sx, r * sz, r * sz, dz]), segs); }
// Sweep a circle of varying radius along a polyline (parallel-transport frames). rad(t, angle) gives the radius.
function sweep(pts, rad, segs = 10, closeEnds = true) {
  const P = pts.map(p => new THREE.Vector3(...p)), n = P.length;
  const T = P.map((p, i) => new THREE.Vector3().subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize());
  let N0 = new THREE.Vector3(1, 0, 0); if (Math.abs(T[0].x) > 0.9) N0.set(0, 0, 1);
  N0.sub(T[0].clone().multiplyScalar(N0.dot(T[0]))).normalize();
  const Ns = [N0], Bs = [new THREE.Vector3().crossVectors(T[0], N0)];
  for (let i = 1; i < n; i++) {
    const Nn = Ns[i - 1].clone().sub(T[i].clone().multiplyScalar(Ns[i - 1].dot(T[i]))).normalize();
    Ns.push(Nn); Bs.push(new THREE.Vector3().crossVectors(T[i], Nn));
  }
  const pos = [], idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < segs; j++) {
    const a = TAU * j / segs, r = rad(i / (n - 1), a);
    const v = P[i].clone().addScaledVector(Ns[i], Math.cos(a) * r).addScaledVector(Bs[i], Math.sin(a) * r);
    pos.push(v.x, v.y, v.z);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + (j + 1) % segs; idx.push(a, b, a + segs, b, b + segs, a + segs); }
  if (closeEnds) {
    const t0 = pos.length / 3; pos.push(...P[0].clone().addScaledVector(T[0], -rad(0, 0) * 0.5).toArray()); for (let j = 0; j < segs; j++) idx.push(t0, (j + 1) % segs, j);
    const t1 = pos.length / 3, o = (n - 1) * segs; pos.push(...P[n - 1].clone().addScaledVector(T[n - 1], rad(1, 0) * 0.4).toArray()); for (let j = 0; j < segs; j++) idx.push(t1, o + j, o + (j + 1) % segs);
  }
  return orient(fromArrays(pos, idx), (i, p) => p.clone().sub(P[nearestIdx(P, p)]));
}
function nearestIdx(P, p) { let b = 0, bd = Infinity; for (let i = 0; i < P.length; i++) { const d = P[i].distanceToSquared(p); if (d < bd) { bd = d; b = i; } } return b; }
// Flip all triangles if most face away from `out(i, centroid)` (an outward direction).
function orient(geo, out) {
  const p = geo.attributes.position, ix = geo.index.array; let vote = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) {
    a.fromBufferAttribute(p, ix[t]); b.fromBufferAttribute(p, ix[t + 1]); c.fromBufferAttribute(p, ix[t + 2]);
    n.subVectors(b, a).cross(c.clone().sub(a)); m.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    vote += Math.sign(n.dot(out(t, m)));
  }
  if (vote < 0) { for (let t = 0; t < ix.length; t += 3) { const k = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = k; } geo.index.needsUpdate = true; geo.computeVertexNormals(); }
  return geo;
}
function ellip(r, w = 12, h = 9) { return finish(new THREE.SphereGeometry(r, w, h)); }

// ------------------------------------------------------------------------------------------------ body shapes
// The rig is the same for everyone (the pose code and the bike / board fits depend on it):
//   hips y 0.95 · chest +0.08 · head +0.70 · shoulders (±sw, +0.47) · elbow -0.29 · hand -0.27
//   hip joints (±0.09, -0.04) · knee -0.45 · ankle -0.42
export const RIG = { hips: 0.95, chest: 0.08, head: 0.71, shY: 0.47, elbow: -0.29, hipX: 0.09, hipY: -0.04, knee: -0.45, foot: -0.42 };
const SPLIT = 0.0; // chest-local height where a top's chest part hands over to its hip band (the chest's pivot)
const BODY = {
  // a: narrower shoulders and waist, fuller hips; b: broad shoulders, straighter waist
  a: { sw: 0.178, arm: 0.9, leg: 0.95, neck: 0.042,
    torso: [[0.54, 0.044, 0.044], [0.52, 0.1, 0.066], [0.495, 0.148, 0.082], [0.455, 0.165, 0.096, 0.094], [0.38, 0.158, 0.118, 0.098], [0.29, 0.148, 0.124, 0.096], [0.2, 0.132, 0.102, 0.09], [0.09, 0.121, 0.09, 0.086], [0.0, 0.13, 0.094, 0.09], [-0.07, 0.148, 0.1, 0.1]],
    pelvis: [[0.07, 0.135, 0.095], [0.0, 0.158, 0.102], [-0.06, 0.168, 0.104, 0.106], [-0.1, 0.14, 0.088], [-0.125, 0.07, 0.06]] },
  b: { sw: 0.2, arm: 1, leg: 1, neck: 0.049,
    torso: [[0.54, 0.05, 0.05], [0.52, 0.115, 0.076], [0.495, 0.172, 0.094], [0.45, 0.19, 0.108, 0.104], [0.36, 0.186, 0.12, 0.11], [0.26, 0.176, 0.118, 0.107], [0.16, 0.164, 0.11, 0.103], [0.06, 0.157, 0.105, 0.1], [-0.07, 0.157, 0.104, 0.1]],
    pelvis: [[0.07, 0.15, 0.1], [0.0, 0.155, 0.1], [-0.06, 0.152, 0.098], [-0.1, 0.128, 0.084], [-0.125, 0.065, 0.06]] },
};
// torso surface point at chest-local height y and angle a (0 = front, +x at pi/2), pushed out by `out`
function torsoAt(B, y, a, out = 0) {
  const R = B.torso; let i = 0; while (i < R.length - 2 && R[i + 1][0] > y) i++;
  const r0 = R[i], r1 = R[i + 1], t = clamp((r0[0] - y) / (r0[0] - r1[0]), 0, 1);
  const rx = lerp(r0[1], r1[1], t), rzF = lerp(r0[2], r1[2], t), rzB = lerp(r0[3] ?? r0[2], r1[3] ?? r1[2], t);
  const s = Math.sin(a), c = Math.cos(a);
  return [(rx + out) * s, y, ((c >= 0 ? rzF : rzB) + out) * c];
}
// how far out (from the head's vertical axis) hair has to sit at head-local height y, azimuth phi
function bodyClear(B) {
  return (y, phi) => {
    const cy = y * HS + RIG.head; // chest-local (hair is built at unit head size, then scaled by HS)
    const s = Math.sin(phi), c = Math.cos(phi);
    // a hoodie's hood bunched behind the neck: hair hangs over it, not through it
    let hood = 0;
    const H = B.hood && B.hood[0][0] >= cy && B.hood[B.hood.length - 1][0] <= cy ? B.hood : null;
    if (H) {
      let j = 0; while (j < H.length - 2 && H[j + 1][0] > cy) j++;
      const h0 = H[j], h1 = H[j + 1], u = clamp((h0[0] - cy) / (h0[0] - h1[0]), 0, 1);
      const hx = lerp(h0[1], h1[1], u), hz = c >= 0 ? lerp(h0[2], h1[2], u) : lerp(h0[3], h1[3], u), cz = lerp(h0[4], h1[4], u);
      // where the ray from the head's axis toward phi leaves the hood's ellipse (centre pushed back by cz)
      const qa = (s / hx) ** 2 + (c / hz) ** 2, qb = -2 * c * cz / hz ** 2, qc = (cz / hz) ** 2 - 1, disc = qb * qb - 4 * qa * qc;
      if (disc > 0) hood = Math.max(0, (-qb + Math.sqrt(disc)) / (2 * qa) + 0.01) / HS;
    }
    if (cy > 0.56) return hood;
    const R = B.torso; let i = 0; while (i < R.length - 2 && R[i + 1][0] > cy) i++;
    const r0 = R[i], r1 = R[i + 1], t = clamp((r0[0] - cy) / (r0[0] - r1[0]), 0, 1);
    let rx = lerp(r0[1], r1[1], t), rzF = lerp(r0[2], r1[2], t), rzB = lerp(r0[3] ?? r0[2], r1[3] ?? r1[2], t);
    // shoulder caps and the tops of the arms
    const sh = Math.exp(-(((cy - 0.46) / 0.07) ** 2)); rx = Math.max(rx, (B.sw + 0.05) * sh + rx * (1 - sh) * 1);
    const rz = c >= 0 ? rzF : rzB;
    return Math.max(hood, 1 / Math.sqrt((s / rx) ** 2 + (c / rz) ** 2) / HS);
  };
}

// ------------------------------------------------------------------------------------------------ head
const SK = { rx: 0.104, ry: 0.122, rz: 0.11 };
export const HS = 1.06; // head scale (stylised: a slightly big head reads better from a distance)
const PONY = [0, 0.07 * HS, -0.098 * HS];
function headGeo(q) {
  const g = new THREE.SphereGeometry(1, q.headW, q.headH);
  const P = g.attributes.position, n = P.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    let X = x * SK.rx, Y = y * SK.ry, Z = z * SK.rz;
    if (y < 0) { const k = Math.pow(-y, 1.5); X *= 1 - 0.2 * k; Z *= 1 - 0.07 * k; if (z > 0) Z += 0.012 * k * z; Y *= 1 - 0.04 * k; }
    // cheeks, a small soft nose, the back of the skull a touch fuller
    const front = Math.max(0, z);
    Z += 0.006 * front * Math.exp(-((y + 0.35) ** 2) / 0.05) * Math.exp(-(x * x) / 0.25);
    Z += 0.014 * Math.exp(-(x * x) / 0.012 - ((y + 0.22) ** 2) / 0.018) * front * front;
    if (z < 0) Z *= 1 + 0.05 * Math.max(0, y + 0.3);
    P.setXYZ(i, X, Y, Z);
    const phi = Math.atan2(X, Z);
    uv[i * 2] = clamp(0.5 + phi / (2 * FACE_PHI), BORDER, 1 - BORDER);
    uv[i * 2 + 1] = clamp((Y - FACE_Y0) / (FACE_Y1 - FACE_Y0), BORDER, 1 - BORDER);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return finish(g, { keepUV: true });
}
// The skull's horizontal radius at height y along azimuth phi (0 = front)
function ellR(phi, a, b) { const s = Math.sin(phi), c = Math.cos(phi); return 1 / Math.sqrt((s / a) ** 2 + (c / b) ** 2); }

// ------------------------------------------------------------------------------------------------ hair
// A hair style is a closed shell around the skull: for each azimuth phi a profile runs from the crown down the outside
// (hugging the skull, then hanging straight once below its widest point), turns under at the tips and climbs back up
// inside. Length, volume, flare, lock grooves and pointed tips vary with phi, so one function draws fringes, bobs and
// long hair. Plus extras (ponytail, bun, braids) and the cap.
const wrapPhi = (p) => Math.atan2(Math.sin(p), Math.cos(p));
// piecewise-smooth table over |phi| in [0, pi]
function table(rows) {
  return (phi) => {
    const a = Math.abs(wrapPhi(phi));
    if (a <= rows[0][0]) return rows[0][1];
    for (let i = 1; i < rows.length; i++) if (a <= rows[i][0]) { const t = sm(rows[i - 1][0], rows[i][0], a); return lerp(rows[i - 1][1], rows[i][1], t); }
    return rows[rows.length - 1][1];
  };
}
const tri = (x) => { const f = x - Math.floor(x); return 1 - Math.abs(f - 0.5) * 2; }; // 0..1..0 peaks at .5
const STYLES = {
  short: { top: 0.026, vol: table([[0, 0.026], [0.6, 0.018], [1.3, 0.009], [2.2, 0.009], [3.2, 0.011]]),
    len: table([[0, 0.07], [0.5, 0.064], [1.1, 0.035], [1.5, 0.008], [2.2, -0.035], [3.2, -0.062]]), lift: 0.006,
    tips: { n: 18, amp: 0.008 }, grooves: { n: 22, d: 0.05 }, edge: 0.35 },
  buzz: { top: 0.007, vol: () => 0.005, len: table([[0, 0.074], [0.7, 0.066], [1.4, 0.014], [2.3, -0.04], [3.2, -0.055]]), edge: 0.5, tone: 0.92 },
  quiff: { top: 0.042, vol: table([[0, 0.03], [0.45, 0.024], [1.0, 0.011], [1.5, 0.007], [3.2, 0.009]]),
    len: table([[0, 0.078], [0.6, 0.07], [1.2, 0.03], [1.55, 0.006], [2.3, -0.04], [3.2, -0.062]]),
    part: { phi: 0.42, w: 0.12, d: 0.016 }, grooves: { n: 16, d: 0.06, twist: 0.6 }, tips: { n: 14, amp: 0.006 }, edge: 0.35, lift: 0.02 },
  pixie: { top: 0.026, vol: table([[0, 0.022], [0.8, 0.016], [1.6, 0.013], [3.2, 0.016]]),
    len: table([[0, 0.032], [1.0, 0.0], [1.5, -0.02], [2.4, -0.06], [3.2, -0.08]]),
    fringe: (phi) => 0.065 - 0.05 * sm(-0.55, 0.6, phi), part: { phi: -0.45, w: 0.1, d: 0.01 },
    tips: { n: 16, amp: 0.016 }, grooves: { n: 20, d: 0.06, twist: 0.5 }, edge: 0.6 },
  long: { top: 0.03, vol: table([[0, 0.02], [1.0, 0.024], [2.0, 0.026], [3.2, 0.028]]), hang: true, flare: 0.09, thick: 0.026,
    len: table([[0, 0.03], [0.62, 0.0], [0.82, -0.27], [1.15, -0.33], [1.5, -0.22], [1.95, -0.3], [2.4, -0.4], [3.2, -0.43]]),
    fringe: (phi) => 0.068 - 0.055 * sm(-0.5, 0.55, phi), part: { phi: -0.42, w: 0.1, d: 0.012 },
    tips: { n: 22, amp: 0.022 }, grooves: { n: 26, d: 0.07 }, edge: 0.8 },
  wavy: { top: 0.022, vol: table([[0, 0.02], [1.2, 0.026], [3.2, 0.028]]), hang: true, flare: 0.22, thick: 0.03, waves: 0.009,
    len: table([[0, 0.07], [0.5, 0.06], [0.68, -0.2], [1.2, -0.27], [1.6, -0.2], [2.2, -0.3], [3.2, -0.33]]),
    part: { phi: 0, w: 0.09, d: 0.012 }, tips: { n: 20, amp: 0.02 }, grooves: { n: 22, d: 0.06 }, edge: 0.7 },
  bob: { top: 0.022, vol: table([[0, 0.016], [1.0, 0.022], [3.2, 0.022]]), hang: true, flare: 0.28, thick: 0.03, curl: 1,
    len: table([[0, 0.022], [0.7, 0.022], [0.8, -0.098], [1.6, -0.09], [3.2, -0.07]]),
    tips: { n: 26, amp: 0.006 }, grooves: { n: 30, d: 0.04 }, edge: 1 },
  curly: { top: 0.052, vol: table([[0, 0.04], [0.8, 0.048], [3.2, 0.052]]), hang: true, flare: 0.35, thick: 0.045,
    len: table([[0, 0.05], [0.6, 0.035], [0.85, -0.05], [1.6, -0.07], [3.2, -0.11]]),
    bumps: 0.013, tips: { n: 13, amp: 0.018 }, edge: 1, tone: 0.95 },
  bangs: { top: 0.014, vol: table([[0, 0.013], [1.6, 0.009], [3.2, 0.012]]),
    len: table([[0, 0.058], [0.62, 0.012], [0.9, -0.022], [1.12, 0.03], [1.45, 0.028], [1.75, 0.0], [2.4, -0.05], [3.2, -0.07]]),
    fringe: (phi) => 0.068 - 0.05 * sm(0.08, 0.6, Math.abs(phi)), tips: { n: 26, amp: 0.008 },
    grooves: { n: 30, d: 0.035 }, edge: 0.6, part: { phi: 0, w: 0.08, d: 0.008 } },
  sleek: { top: 0.012, vol: table([[0, 0.01], [1.6, 0.008], [3.2, 0.011]]),
    len: table([[0, 0.068], [0.6, 0.062], [1.15, 0.04], [1.45, 0.03], [1.75, 0.0], [2.4, -0.05], [3.2, -0.07]]),
    grooves: { n: 30, d: 0.03 }, edge: 0.4, part: { phi: 0, w: 0.08, d: 0.006 } },
  cap: { top: 0.012, vol: () => 0.012, len: table([[0, 0.04], [1.3, 0.02], [1.55, -0.005], [2.3, -0.04], [3.2, -0.06]]), tips: { n: 18, amp: 0.008 }, edge: 0.4 },
};
// which shell each hair style uses, and its extras
const HAIR = {
  short: { shell: 'short' }, long: { shell: 'long' }, bun: { shell: 'bangs', bun: 1 }, cap: { shell: 'cap', cap: 1 },
  ponytail: { shell: 'bangs', pony: 1 }, bob: { shell: 'bob' }, curly: { shell: 'curly' }, braids: { shell: 'sleek', braids: 1 },
  pixie: { shell: 'pixie' }, buzz: { shell: 'buzz' }, wavy: { shell: 'wavy' }, quiff: { shell: 'quiff' },
};

function hairShell(st, clear, q) {
  const N = q.hairN, M = q.hairM;
  const cols = [];
  for (let j = 0; j < N; j++) cols.push(hairProfile(st, TAU * j / N, M, clear));
  const R = cols[0].length;
  const pos = [], tone = [], idx = [];
  // the outer crown and the inner crown are single shared vertices
  const yTop = SK.ry + st.top;
  pos.push(0, yTop + (st.lift || 0), 0.0); tone.push(1.04);
  for (let j = 0; j < N; j++) for (const [rho, y, t, phi] of cols[j]) { pos.push(Math.sin(phi) * rho, y, Math.cos(phi) * rho); tone.push(t); }
  const inner = pos.length / 3; pos.push(0, SK.ry * 0.82, 0); tone.push(0.5);
  const v = (j, k) => 1 + (j % N) * R + k;
  for (let j = 0; j < N; j++) {
    idx.push(0, v(j, 0), v(j + 1, 0));
    for (let k = 0; k < R - 1; k++) idx.push(v(j, k), v(j, k + 1), v(j + 1, k), v(j + 1, k), v(j, k + 1), v(j + 1, k + 1));
    idx.push(inner, v(j + 1, R - 1), v(j, R - 1));
  }
  return fromArrays(pos, idx, tone);
}
function hairProfile(st, phi, M, clear) {
  const v0 = st.vol(phi), vt = st.top;
  let yEnd = st.len(phi);
  if (st.fringe && Math.abs(wrapPhi(phi)) < 0.75) {
    const k = sm(0.75, 0.55, Math.abs(wrapPhi(phi)));
    yEnd = lerp(yEnd, Math.max(st.fringe(wrapPhi(phi)), yEnd), k);
  }
  if (st.tips) yEnd -= st.tips.amp * Math.pow(tri(phi * st.tips.n / TAU + (st.tips.off || 0.25)), 1.6);
  const hang = !!st.hang && yEnd < 0;
  // arc lengths: the dome (crown to the widest point) and the hanging length below it
  const ry = SK.ry + v0;
  const thEnd = yEnd >= 0 || !hang ? Math.acos(clamp(yEnd / (yEnd >= 0 ? ry : SK.ry * 0.92 + v0), -1, 1)) : Math.PI / 2;
  const L1 = thEnd * 0.13, L2 = hang ? -yEnd : 0, Lt = L1 + L2;
  const out = [], inn = [];
  const g = st.grooves, gp = g ? Math.pow(0.5 - 0.5 * Math.cos(phi * g.n), 6) : 0;
  for (let k = 1; k <= M; k++) {
    const s = k / M, fd = hang ? 0.5 : 1, t = s <= fd ? (s / fd) * L1 : L1 + (s - fd) / (1 - fd) * L2;
    let rho, y, v = lerp(vt, v0, sm(0, 0.8, Math.min(1, t / Math.max(L1, 1e-4))));
    // tapering at an on-skull end (hairlines), a full rounded tip on hanging ends
    if (!hang) v *= lerp(1, st.edge ?? 0.5, sm(0.7, 1, s));
    if (st.part) { const dp = wrapPhi(phi - st.part.phi); v -= st.part.d * Math.exp(-((dp / st.part.w) ** 2)) * sm(0.02, 0.1, t) * sm(0.75, 0.3, s); }
    if (t <= L1) {
      const th = (t / Math.max(L1, 1e-4)) * thEnd, below = th > Math.PI / 2;
      const ryy = below ? SK.ry * 0.92 : SK.ry;
      rho = Math.sin(th) * ellR(phi, SK.rx + v, SK.rz + v) * (below ? 1 - 0.12 * Math.sin(th - Math.PI / 2) : 1);
      y = Math.cos(th) * (ryy + v);
    } else {
      const d = t - L1; y = -d;
      rho = ellR(phi, SK.rx + v, SK.rz + v) * (1 + (st.flare || 0) * d / 0.3);
      if (st.curl) rho -= 0.03 * sm(0.55, 1, s) * sm(0.03, 0.08, -yEnd); // bobs tuck under
      if (st.waves) rho += st.waves * Math.sin(d * 42 + phi * 2) * sm(0.02, 0.08, d);
      const c = clear(y, phi); if (c > 0) rho = Math.max(rho, smax(rho, c + 0.016, 0.03));
    }
    let tone = 1;
    if (g) { const depth = g.d * gp * sm(0.05, 0.5, s); rho *= 1 - depth; y -= depth * 0.2 * Math.abs(y); tone -= 3.2 * depth; }
    if (st.bumps) { const b = Math.sin(phi * 11 + y * 41) * Math.sin(phi * 7 - y * 57 + 1.7); rho += st.bumps * b * sm(0, 0.12, t); y += st.bumps * 0.5 * b * Math.sin(phi * 5 + y * 30) * (y > 0 ? 1 : 0.4); tone += 0.12 * b; }
    tone *= (st.tone || 1) * (1 + 0.06 * sm(0.35, 0.05, s) * (y > 0.04 ? 1 : 0));
    out.push([rho, y, tone, phi]);
    // inside: the skull itself up top (hidden), a curtain's thickness below
    const thick = lerp(st.thick || 0.02, 0.011, s);
    let ri;
    if (!hang || y >= 0) { const yy = clamp(y / (y >= 0 ? SK.ry : SK.ry * 0.92), -1, 1); ri = Math.min(rho - thick, Math.sqrt(1 - yy * yy) * ellR(phi, SK.rx, SK.rz) * 0.94); }
    else ri = rho - thick;
    inn.push([Math.max(0.002, ri), y, 0.55, phi]);
  }
  // round the tip between the outer and inner ends
  const [ro, ye] = out[out.length - 1], ri = inn[inn.length - 1][0], w = ro - ri;
  const tips = [[ro - w * 0.18, ye - w * 0.42, 0.85, phi], [ri + w * 0.3, ye - w * 0.42, 0.62, phi]];
  return [...out, ...tips, ...inn.reverse()];
}
function smax(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(a, b, h) + k * h * (1 - h); }

function ponytail(q) {
  // from a scrunchie high on the back of the head, out and down, swelling then tapering to a soft point
  const pts = [[0, 0, 0], [0, 0.005, -0.045], [0, -0.03, -0.085], [0, -0.09, -0.11], [0, -0.16, -0.115], [0, -0.23, -0.105], [0, -0.29, -0.09], [0, -0.33, -0.075]];
  const geo = sweep(pts, (t, a) => (0.034 + 0.02 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.8) * (1 - t * 0.6)) * (1 - Math.pow(t, 3) * 0.85) * (1 - 0.1 * Math.pow(0.5 + 0.5 * Math.cos(a * 5), 4)), q.lockSegs);
  return geo;
}
function bunGeo(q) {
  const g = new THREE.SphereGeometry(0.05, q.lockSegs + 4, q.lockSegs);
  const P = g.attributes.position, tone = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), lat = y / 0.05;
    const gr = Math.pow(0.5 + 0.5 * Math.cos(a * 3 + lat * 5), 3);
    const k = 1 - 0.1 * gr; P.setXYZ(i, x * k * 1.08, y * k * 0.82, z * k);
    tone[i] = 1 - 0.3 * gr;
  }
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 1)); g.computeVertexNormals();
  return finish(g);
}
function braidGeo(s, clear, q) {
  // a chain of plaited lobes from behind the ear, over the front of the shoulder
  const parts = [], n = 14;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = lerp(-0.05, -0.4, t);
    const phi = s * lerp(1.75, 1.0, sm(0, 0.55, t));
    let rho = lerp(0.112, 0.118, t); const c = clear(y, phi); rho = Math.max(rho, c + 0.022);
    const r = lerp(0.022, 0.014, t);
    const e = new THREE.SphereGeometry(r, q.lockSegs, q.far ? 3 : Math.max(6, q.lockSegs - 2)); e.scale(1, 1.6, 0.8);
    e.rotateZ((i % 2 ? 1 : -1) * 0.4); e.rotateY(phi);
    e.translate(Math.sin(phi) * rho + (i % 2 ? 0.006 : -0.006) * Math.cos(phi), y, Math.cos(phi) * rho);
    parts.push(finish(e, { tone: i % 2 ? 0.88 : 1 }));
  }
  // a little tuft below the tie
  const yE = -0.425, phiE = s * 1.0, rE = Math.max(0.118, clear(yE, phiE) + 0.022);
  const tuft = new THREE.ConeGeometry(0.016, 0.05, q.lockSegs); tuft.rotateX(Math.PI); tuft.translate(Math.sin(phiE) * rE, yE - 0.03, Math.cos(phiE) * rE);
  parts.push(finish(tuft));
  return { lobes: mergeGeometries(parts), tie: finish(new THREE.TorusGeometry(0.012, 0.005, 6, 12).rotateX(Math.PI / 2).translate(Math.sin(phiE) * rE, yE + 0.005, Math.cos(phiE) * rE)) };
}

// ------------------------------------------------------------------------------------------------ assembling a person
// Quality: segment counts for the stylised figure.
const Q_HI = { headW: 32, headH: 24, hairN: 56, hairM: 16, limb: 14, torso: 22, lockSegs: 10 };
// colour slots (resolved per person; the crowd resolves them per instance in the shader)
const SLOT = { fixed: 0, skin: 1, hair: 2, top: 3, bottom: 4, shoe: 5, bag: 6 };

// Build all parts of a look: [{ geo, bone, slot, col (fixed hex or shade), hair }]
function assemble(L, q) {
  const parts = [], add = (geo, bone, slot, col = 1, hair = false) => { parts.push({ geo, bone, slot, col, hair }); return geo; };
  const B = BODY[LOOKS.body[L.body] || 'b'], style = LOOKS.style[L.style] || 'tee', lower = LOOKS.lower[L.lower] || 'jeans';
  const hairKind = LOOKS.hairStyle[L.hairStyle] || 'short', H = HAIR[hairKind], bag = L.bag ?? (L.backpack ? 1 : 0), extra = LOOKS.extra[L.extra] || 'none';
  const dress = style === 'dress', skirt = dress || lower === 'skirt' || lower === 'long skirt', long = lower === 'long skirt';
  const baggy = style === 'hoodie' ? 0.012 : style === 'jacket' || style === 'blazer' ? 0.01 : style === 'sweater' ? 0.006 : 0;
  // ---- torso (chest), neck
  const hem = style === 'blazer' ? -0.15 : style === 'hoodie' || style === 'jacket' ? -0.11 : dress ? -0.04 : -0.08;
  const rings = B.torso.map(r => [r[0], r[1] + baggy * sm(0.53, 0.45, r[0]), r[2] + baggy, (r[3] ?? r[2]) + baggy]);
  // what's under the top's lower edge, by height (hips space): the hips, a skirt, the tops of the thighs (which also
  // swing forward and back); the shirt stands clear of all of it, more so lower down where leaning moves it most
  const lw = B.leg, jeans = lower === 'jeans' && !skirt, shorts = lower === 'shorts' && !skirt;
  const thighR = [[0.02, 0.05], [-0.03, 0.08], [-0.12, 0.082], [-0.3, 0.067], [-0.43, 0.056], [-0.48, 0.042]].map(([y, r]) => [y, r * lw]);
  const shortsR = [[0.02, 0.058], [-0.03, 0.088], [-0.12, 0.094], [-0.22, 0.09], [-0.23, 0.075]].map(([y, r]) => [y, r * lw]);
  const hy = lower === 'long skirt' ? -0.5 : -0.34, fl = lower === 'long skirt' ? 0.07 : 0.05, sw0 = B === BODY.a ? 0 : 0.005;
  const skirtRings = [[0.085, 0.138 + sw0, 0.1, 0.098], [0.0, 0.168 + sw0, 0.112, 0.114], [-0.1, 0.19 + sw0, 0.135, 0.13], [hy * 0.6, 0.205 + fl + sw0, 0.16 + fl, 0.155 + fl], [hy, 0.215 + fl * 1.5 + sw0, 0.18 + fl * 1.4, 0.175 + fl * 1.4], [hy - 0.01, 0.19 + fl * 1.4 + sw0, 0.15 + fl * 1.2, 0.15 + fl * 1.2]];
  const at = (R, y) => { for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1]; if (y <= a[0] && y >= b[0]) { const t = (a[0] - y) / ((a[0] - b[0]) || 1); return [lerp(a[1], b[1], t), lerp(a[2] ?? a[1], b[2] ?? b[1], t), lerp(a[3] ?? a[2] ?? a[1], b[3] ?? b[2] ?? b[1], t)]; } } return null; };
  const under = (yh) => {
    const u = [0, 0, 0], grow = (r, dx = 0, dz = 0) => { if (r) { u[0] = Math.max(u[0], r[0] + dx); u[1] = Math.max(u[1], r[1] + dz); u[2] = Math.max(u[2], r[2] + dz); } };
    grow(at(B.pelvis, yh)); if (skirt) grow(at(skirtRings, yh));
    const tr = at(shorts ? shortsR : thighR, yh - RIG.hipY); if (tr) { const r = tr[0] + (jeans ? 0.008 : 0); grow([r, r, r], RIG.hipX, 0.012); }
    return u;
  };
  for (const r of rings) {
    if (r[0] > -0.03) continue;
    const u = under(r[0] + RIG.chest); r[1] = Math.max(r[1], u[0] + 0.006); r[2] = Math.max(r[2], u[1] + 0.008); r[3] = Math.max(r[3], u[2] + 0.008);
  }
  const last = rings[rings.length - 1], hemY = Math.min(hem, last[0] - 0.012), hu = under(hemY + RIG.chest), zm = 0.008 + 0.1 * Math.abs(hemY);
  rings.push([hemY, Math.max(last[1] + 0.008, hu[0] + 0.014), Math.max(last[2] + 0.006, hu[1] + zm), Math.max(last[3] + 0.006, hu[2] + zm)]);
  // the top in two: a chest part down to just below the chest's pivot, and a lower band that rides the hips, so a
  // lean (sprinting, cycling) or a twist never pushes the hem into the hips. Same cloth, so their overlap can't show.
  const tp = style === 'blazer' ? 2.3 : 2.05, ring = (y, d = 0) => { const r = at(rings, y); return [y, r[0] + d, r[1] + d, r[2] + d]; };
  const toHips = (r) => [r[0] + RIG.chest, r[1], r[2], r[3]];
  add(loft([...rings.filter(r => r[0] > SPLIT + 0.012), ring(SPLIT + 0.012), ring(SPLIT - 0.03, -0.006)], q.torso, tp), 'chest', SLOT.top);
  add(loft([ring(SPLIT + 0.004, 0.002), ...rings.filter(r => r[0] < SPLIT - 0.012)].map(toHips), q.torso, tp), 'hips', SLOT.top);
  const HOOD = [[0.6, 0.06, 0.03, 0.05, -0.07], [0.56, 0.12, 0.06, 0.08, -0.07], [0.5, 0.14, 0.08, 0.075, -0.075], [0.45, 0.11, 0.05, 0.06, -0.085]];
  const T = { torso: rings, sw: B.sw, hood: style === 'hoodie' ? HOOD : null }; // the clothed torso: details, straps and hair sit on this
  add(limb([[0.7, B.neck * 0.9], [0.62, B.neck], [0.5, B.neck * 1.1]], q.far ? q.limb : Math.max(8, q.limb - 2)), 'chest', SLOT.skin);
  // ---- style details
  const ringAt = (y, out, tone, slot = SLOT.top, h = 0.022) => {
    const r0 = torsoAt(T, y, Math.PI / 2, out)[0], f = torsoAt(T, y, 0, out)[2], bk = -torsoAt(T, y, Math.PI, out)[2];
    const band = y < SPLIT, dy = band ? RIG.chest : 0; // trims below the split go with the hips
    return add(loft([[y + h / 2 + dy, r0, f, bk], [y - h / 2 + dy, r0, f, bk]], q.torso), band ? 'hips' : 'chest', slot, tone);
  };
  if (style === 'hoodie') {
    // the hood bunched behind the neck, drawstrings, a pouch pocket, ribbed hem
    const hood = loft(HOOD, q.torso);
    add(hood, 'chest', SLOT.top, 0.92);
    if (!q.far) for (const s of [-1, 1]) add(limb([[0.47, 0.0045], [0.385, 0.004]], 5).translate(s * 0.03, 0, torsoAt(T, 0.43, 0, 0)[2] + 0.006), 'chest', SLOT.fixed, '#d9d2c4');
    const pz = torsoAt(T, 0.06, 0, 0)[2];
    if (!q.far) add(loft([[0.13, 0.085, 0.012, 0.01, pz - 0.004], [0.0, 0.11, 0.016, 0.01, pz - 0.002]], q.torso, 3), 'chest', SLOT.top, 0.86);
    ringAt(hem + 0.012, 0.004, 0.84);
  } else if (style === 'tee') {
    ringAt(0.527, 0.004, 0.8, SLOT.top, 0.016);
  } else if (style === 'sweater') {
    ringAt(0.522, 0.007, 0.8, SLOT.top, 0.03);
    ringAt(0.3, 0.003, 0.82, SLOT.top, 0.05); ringAt(0.22, 0.003, 1.12, SLOT.top, 0.03);
    ringAt(hem + 0.014, 0.004, 0.82);
  } else if (style === 'blazer' || style === 'jacket') {
    // an open front: a shirt (or tee) panel, lapels or a rib collar, a placket line
    const f = (y) => torsoAt(T, y, 0, 0)[2];
    const vw = style === 'blazer' ? 0.05 : 0.04;
    const shirt = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-vw, 0.505), new THREE.Vector2(vw, 0.505), new THREE.Vector2(0.0, style === 'blazer' ? 0.24 : 0.4)]));
    const sp = shirt.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, f(sp.getY(i)) + 0.003);
    add(finish(shirt), 'chest', SLOT.fixed, style === 'blazer' ? '#f3f0ea' : '#e6e1d8');
    if (style === 'blazer') {
      for (const s of [-1, 1]) {
        const lap = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0.05 * s, 0.51), new THREE.Vector2(0.11 * s, 0.47), new THREE.Vector2(0.065 * s, 0.4), new THREE.Vector2(0.0, 0.24)]));
        const lp = lap.attributes.position; for (let i = 0; i < lp.count; i++) lp.setZ(i, f(lp.getY(i)) + 0.007 - Math.abs(lp.getX(i)) * 0.15);
        add(finish(orient(lap, () => new THREE.Vector3(0, 0, 1))), 'chest', SLOT.top, 0.8);
      }
      if (!q.far) for (const y of [0.17, 0.08]) add(ellip(0.008, 6, 4).translate(0, y, f(y) + 0.004), 'chest', SLOT.fixed, '#2a2420');
    } else {
      ringAt(0.52, 0.009, 1, SLOT.fixed, 0.036); parts[parts.length - 1].col = '#13294b';
      for (const [y0, y1] of [[0.4, SPLIT], [SPLIT + 0.004, hem]]) {
        const zip = new THREE.BoxGeometry(0.01, y0 - y1, 0.006); zip.translate(0, (y0 + y1) / 2, 0);
        const zp = zip.attributes.position; for (let i = 0; i < zp.count; i++) zp.setZ(i, zp.getZ(i) + f(zp.getY(i)) + 0.002);
        if (y1 < SPLIT) add(finish(zip).translate(0, RIG.chest, 0), 'hips', SLOT.fixed, '#1b2233'); else add(finish(zip), 'chest', SLOT.fixed, '#1b2233');
      }
      ringAt(hem + 0.014, 0.005, 1, SLOT.fixed, 0.03); parts[parts.length - 1].col = '#13294b';
      // a chenille letter on the chest
      const ly = 0.36, lz = torsoAt(T, ly, 0.55, 0);
      add(finish(new THREE.BoxGeometry(0.056, 0.07, 0.01).rotateY(0.5).translate(lz[0], ly, lz[2] - 0.002)), 'chest', SLOT.fixed, '#efe6d2');
      add(finish(new THREE.BoxGeometry(0.018, 0.052, 0.01).rotateY(0.5).translate(lz[0] + 0.002, ly, lz[2] + 0.003)), 'chest', SLOT.fixed, '#ff5f05');
    }
  }
  if (dress) ringAt(0.07, 0.006, 0.75, SLOT.top, 0.025); // a waist seam / belt
  // ---- pelvis, skirt
  const pel = B.pelvis.map(r => [...r]);
  add(loft(pel, q.torso), 'hips', skirt ? SLOT.skin : SLOT.bottom, skirt ? 0.9 : 1);
  if (skirt) {
    const sk = loft(skirtRings, q.torso);
    parts.push({ geo: sk, bone: 'hips', slot: dress ? SLOT.top : SLOT.bottom, col: 1, skirt: true });
  }
  // ---- arms: shoulder-local, hanging down
  const longSleeve = style !== 'tee' && style !== 'dress', aw = B.arm;
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'R' : 'L';
    const up = [[0.022, 0.028 * aw], [0.008, 0.045 * aw], [-0.01, 0.05 * aw], [-0.07, 0.047 * aw], [-0.17, 0.042 * aw], [-0.27, 0.037 * aw], [-0.31, 0.027 * aw]];
    if (longSleeve) add(limb(up.map(([y, r]) => [y, r + baggy * 0.5]), q.limb), 'sh' + side, style === 'jacket' ? SLOT.fixed : SLOT.top, style === 'jacket' ? '#efe6d2' : 1);
    else {
      add(limb(up, q.limb), 'sh' + side, SLOT.skin);
      const sl = dress ? [[0.035, 0.036], [0.02, 0.054], [-0.01, 0.058], [-0.06, 0.056], [-0.085, 0.054]] : [[0.035, 0.036], [0.02, 0.055], [-0.01, 0.06], [-0.08, 0.057], [-0.13, 0.055], [-0.135, 0.044]];
      add(limb(sl.map(([y, r]) => [y, r * aw]), q.limb), 'sh' + side, SLOT.top);
    }
    const fo = [[0.025, 0.03 * aw], [0.0, 0.037 * aw], [-0.08, 0.038 * aw], [-0.19, 0.029 * aw], [-0.235, 0.026 * aw]];
    add(limb(longSleeve ? fo.map(([y, r]) => [y, r + baggy * 0.4]) : fo, q.limb), 'el' + side, longSleeve ? (style === 'jacket' ? SLOT.fixed : SLOT.top) : SLOT.skin, style === 'jacket' ? '#efe6d2' : 1);
    if (longSleeve && style !== 'blazer') add(limb([[-0.195, 0.033 * aw + baggy * 0.4], [-0.235, 0.031 * aw + baggy * 0.4]], q.limb), 'el' + side, style === 'jacket' ? SLOT.fixed : SLOT.top, style === 'jacket' ? '#13294b' : 0.82);
    // a mitten hand with a thumb
    const hand = new THREE.SphereGeometry(1, q.far ? 5 : Math.max(8, q.limb - 2), q.far ? 4 : 8); hand.scale(0.03 * aw, 0.052 * aw, 0.024 * aw); hand.rotateZ(-s * 0.08); hand.translate(0, -0.275, 0.004);
    add(finish(hand), 'el' + side, SLOT.skin);
    if (!q.far) add(ellip(0.015 * aw, 7, 5).scale(1, 1.4, 1).rotateX(0.5).translate(-s * 0.012, -0.255, 0.024), 'el' + side, SLOT.skin);
  }
  // ---- legs: hip-local thigh, knee-local shin, foot-local shoe
  const shinR = [[0.035, 0.042], [0.0, 0.054], [-0.1, 0.057], [-0.22, 0.048], [-0.36, 0.037], [-0.42, 0.036], [-0.44, 0.03]].map(([y, r]) => [y, r * lw]);
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'R' : 'L';
    if (lower === 'jeans' && !skirt) {
      add(limb(thighR.map(([y, r]) => [y, r + 0.008]), q.limb), 'hip' + side, SLOT.bottom);
      add(limb(shinR.map(([y, r]) => [y, Math.max(r + 0.008, y < -0.15 ? 0.05 * lw : 0)]), q.limb), 'knee' + side, SLOT.bottom);
    } else if (lower === 'leggings' && !skirt) {
      add(limb(thighR, q.limb), 'hip' + side, SLOT.bottom); add(limb(shinR, q.limb), 'knee' + side, SLOT.bottom);
    } else if (lower === 'shorts' && !skirt) {
      add(limb(thighR, q.limb), 'hip' + side, SLOT.skin);
      add(limb(shortsR, q.limb), 'hip' + side, SLOT.bottom);
      add(limb(shinR, q.limb), 'knee' + side, SLOT.skin);
    } else {
      add(limb(thighR, q.limb), 'hip' + side, SLOT.skin); add(limb(shinR, q.limb), 'knee' + side, SLOT.skin);
    }
    // socks peeking out of sneakers (not under trousers)
    if (!q.far && (lower !== 'jeans' && lower !== 'leggings' || skirt)) add(limb([[-0.37, 0.039 * lw], [-0.43, 0.037 * lw]], q.limb), 'knee' + side, SLOT.fixed, '#f2efe8');
    // sneaker: upper, a contrasting sole, a toe cap
    const up = new THREE.CapsuleGeometry(0.043, 0.13, q.far ? 2 : 4, q.limb); up.rotateX(Math.PI / 2); up.scale(1.05, 0.82, 1); up.translate(0, -0.024, 0.05);
    add(finish(up), 'foot' + side, SLOT.shoe);
    const so = new THREE.CapsuleGeometry(0.046, 0.14, 2, q.limb); so.rotateX(Math.PI / 2); so.scale(1.08, 0.26, 1.03); so.translate(0, -0.046, 0.05);
    add(finish(so), 'foot' + side, SLOT.fixed, L.shoes === 0 ? '#c9c1b2' : '#f1eee8');
  }
  // ---- head: skull with the face, ears, hair
  add(headGeo(q), 'head', SLOT.skin);
  if (!q.far) for (const s of [-1, 1]) add(ellip(1, 8, 6).scale(0.012, 0.026, 0.019).translate(s * 0.103, -0.012, -0.006), 'head', SLOT.skin, 0.94);
  const clear = bodyClear(T);
  let shell = STYLES[H.shell];
  // long hair over a backpack would have to tent over it: let it end on the bag's top instead
  if (bag === 1 && shell.hang) { const len0 = shell.len; shell = { ...shell, len: (phi) => Math.max(len0(phi), lerp(-1, -0.235, sm(1.75, 2.25, Math.abs(wrapPhi(phi))))) }; }
  add(hairShell(shell, clear, q), 'head', SLOT.hair, 1, true);
  if (H.pony) {
    parts.push({ geo: ponytail(q), bone: 'pony', slot: SLOT.hair, col: 1, hair: true });
    parts.push({ geo: finish(new THREE.TorusGeometry(0.03, 0.009, 6, 12)), bone: 'pony', slot: SLOT.fixed, col: '#ff5f05' });
  }
  if (H.bun) { add(bunGeo(q).translate(0, 0.118, -0.045), 'head', SLOT.hair, 1, true); add(finish(new THREE.TorusGeometry(0.038, 0.007, 6, 12).rotateX(Math.PI / 2 - 0.5).translate(0, 0.093, -0.035)), 'head', SLOT.fixed, '#13294b'); }
  if (H.braids) for (const s of [-1, 1]) { const b = braidGeo(s, clear, q); add(b.lobes, 'head', SLOT.hair, 1, true); add(b.tie, 'head', SLOT.fixed, '#ff5f05'); }
  if (H.wisps) for (const s of [-1, 1]) {
    // two loose strands framing the face
    const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6, phi = s * lerp(0.82, 0.92, t); const r = lerp(SK.rz + 0.008, 0.118, t); pts.push([Math.sin(phi) * r, lerp(0.045, -0.075, t), Math.cos(phi) * r]); }
    add(sweep(pts, (t) => lerp(0.009, 0.003, t), 6), 'head', SLOT.hair, 1, true);
  }
  if (H.cap) {
    add(finish(new THREE.SphereGeometry(SK.rx + 0.024, q.headW, q.headH / 2, 0, TAU, 0, Math.PI * 0.5).scale(1, 0.9, 1.07).translate(0, 0.025, 0)), 'head', SLOT.fixed, '#13294b');
    const brim = new THREE.CylinderGeometry(0.105, 0.105, 0.012, q.headW, 1, false, -Math.PI / 2, Math.PI); brim.scale(1, 1, 1.25); brim.rotateX(0.12); brim.translate(0, 0.03, 0.075);
    add(finish(brim), 'head', SLOT.fixed, '#13294b');
    add(finish(new THREE.CircleGeometry(0.028, 14).rotateX(-0.42).translate(0, 0.072, 0.118)), 'head', SLOT.fixed, '#ff5f05');
    add(ellip(0.012, 6, 4).translate(0, 0.137, 0), 'head', SLOT.fixed, '#13294b');
  }
  // ---- extras
  if (extra === 'glasses' || extra === 'shades') {
    const fr = extra === 'shades' ? '#151619' : '#2a2320';
    for (const s of [-1, 1]) {
      const cx = s * 0.037, cz = 0.118;
      add(finish(new THREE.TorusGeometry(0.022, 0.0032, 5, 18).scale(1, 0.86, 1).translate(cx, -0.012, cz)), 'head', SLOT.fixed, fr);
      if (extra === 'shades') add(finish(new THREE.CircleGeometry(0.021, 16).scale(1, 0.86, 1).translate(cx, -0.012, cz + 0.001)), 'head', SLOT.fixed, '#101216');
      add(finish(new THREE.BoxGeometry(0.004, 0.004, 0.11).translate(s * 0.106, -0.004, 0.06)), 'head', SLOT.fixed, fr);
    }
    add(finish(new THREE.BoxGeometry(0.03, 0.004, 0.004).translate(0, -0.004, 0.124)), 'head', SLOT.fixed, fr);
  } else if (extra === 'headphones') {
    const top = SK.ry + (shell.top || 0.015) + 0.006;
    const band = new THREE.TorusGeometry(0.13, 0.011, 6, 24, Math.PI); band.scale(1, top / 0.13, 1); band.translate(0, 0, -0.01);
    add(finish(band), 'head', SLOT.fixed, '#1e2024');
    for (const s of [-1, 1]) {
      add(finish(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 16).rotateZ(Math.PI / 2).translate(s * 0.128, -0.005, -0.01)), 'head', SLOT.fixed, '#1e2024');
      add(finish(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 16).rotateZ(Math.PI / 2).translate(s * 0.142, -0.005, -0.01)), 'head', SLOT.fixed, '#ff5f05');
    }
  } else if (extra === 'scarf') {
    const sc = new THREE.TorusGeometry(B.neck + 0.03, 0.026, 8, q.torso); sc.rotateX(Math.PI / 2); sc.scale(1.05, 1.2, 1); sc.translate(0, 0.535, 0.005);
    add(finish(sc), 'chest', SLOT.fixed, '#ff5f05');
    const tail = new THREE.BoxGeometry(0.07, 0.2, 0.018); tail.rotateZ(0.12); tail.translate(0.05, 0.42, torsoAt(T, 0.42, 0.3, 0)[2] + 0.012);
    add(finish(tail), 'chest', SLOT.fixed, '#ff5f05');
    add(finish(new THREE.BoxGeometry(0.072, 0.02, 0.02).rotateZ(0.12).translate(0.058, 0.36, torsoAt(T, 0.36, 0.3, 0)[2] + 0.014)), 'chest', SLOT.fixed, '#13294b');
  }
  // ---- bags
  if (bag === 1) {
    const bz = -torsoAt(T, 0.3, Math.PI, 0)[2] + 0.075;
    add(loft([[0.45, 0.1, 0.05, 0.05, -bz], [0.43, 0.14, 0.068, 0.068, -bz], [0.3, 0.15, 0.075, 0.072, -bz], [0.14, 0.148, 0.074, 0.07, -bz], [0.09, 0.13, 0.065, 0.06, -bz]], q.torso, 3), 'chest', SLOT.bag);
    add(loft([[0.27, 0.1, 0.03, 0.03, -bz - 0.07], [0.13, 0.11, 0.035, 0.03, -bz - 0.07], [0.11, 0.09, 0.025, 0.025, -bz - 0.07]], q.torso, 3), 'chest', SLOT.bag, 0.82);
    for (const s of [-1, 1]) {
      const st = [[s * 2.75, 0.44], [s * 2.0, 0.515], [s * 1.25, 0.52], [s * 0.62, 0.45], [s * 0.55, 0.32], [s * 0.85, 0.2], [s * 1.5, 0.14], [s * 2.3, 0.12]];
      const pts = st.map(([a, y]) => torsoAt(T, y, a, 0.008));
      add(sweep(pts, () => 0.011, 5), 'chest', SLOT.bag, 0.7);
    }
  } else if (bag === 2) {
    const st = [[-1.9, 0.0], [-1.0, 0.1], [-0.3, 0.24], [0.4, 0.39], [1.0, 0.5], [1.6, 0.525], [2.3, 0.44], [2.9, 0.3], [-2.7, 0.14], [-2.2, 0.03]];
    const pts = st.map(([a, y]) => torsoAt(T, y, a, 0.008)); pts.push(pts[0]);
    add(sweep(pts, () => 0.01, 5, false), 'chest', SLOT.bag, 0.72);
    const p = torsoAt(T, -0.02, -1.95, 0.04);
    add(loft([[0.04, 0.09, 0.03], [-0.1, 0.095, 0.034], [-0.115, 0.08, 0.025]], q.torso, 3).rotateY(-1.95 + Math.PI / 2).translate(p[0], 0, p[2]), 'chest', SLOT.bag);
  }
  for (const p of parts) if (p.bone === 'head' || p.bone === 'pony') p.geo.scale(HS, HS, HS);
  return { parts, B, hairKind, H, skirt: skirt ? parts.find(p => p.skirt) : null };
}

// shade multipliers / fixed colours → vertex colours (linear)
const _c = new THREE.Color();
function paint(geo, rgb, crowdSlot = -1) {
  const n = geo.attributes.position.count, col = new Float32Array(n * 3), tone = geo.attributes.tone.array;
  for (let i = 0; i < n; i++) { col[i * 3] = rgb.r * tone[i]; col[i * 3 + 1] = rgb.g * tone[i]; col[i * 3 + 2] = rgb.b * tone[i]; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (crowdSlot >= 0) geo.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(crowdSlot), 1));
  return geo;
}
function slotColor(L, slot) {
  switch (slot) {
    case SLOT.skin: return LOOKS.skin[L.skin]; case SLOT.hair: return LOOKS.hair[L.hair]; case SLOT.top: return LOOKS.top[L.top];
    case SLOT.bottom: return LOOKS.bottom[L.bottom]; case SLOT.shoe: return LOOKS.shoes[L.shoes ?? 0];
    case SLOT.bag: return L.top === 1 ? '#ff5f05' : '#13294b';
  }
  return '#ffffff';
}

// cell-local uvs → the atlas cell of face preset i (rows count down from the top of the canvas)
function bakeCell(geo, i = 0) {
  const uv = geo.attributes.uv, cx = i % GRID, cy = GRID - 1 - Math.floor(i / GRID);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (cx + uv.getX(k)) / GRID, (cy + uv.getY(k)) / GRID);
  geo.deleteAttribute('tone');
  return geo;
}

// ------------------------------------------------------------------------------------------------ the Character
// Hats from the shop sit on the head group: lift and widen them for big hair.
export function fitHat(ch, hat) {
  const f = ch.hatFit || { y: 0, s: 1 };
  hat.position.y += f.y; if (f.z) hat.position.z += f.z; hat.scale.setScalar(f.s);
}
const HAT_FIT = { cap: { y: 0.045, s: 1.06 }, curly: { y: 0.04, s: 1.3 }, long: { y: 0.016, s: 1.13 }, wavy: { y: 0.018, s: 1.17 }, bob: { y: 0.016, s: 1.15 }, quiff: { y: 0.024, s: 1.1 }, pixie: { y: 0.016, s: 1.12 }, bun: { y: 0.008, s: 1.08 }, ponytail: { y: 0.008, s: 1.08 }, braids: { y: 0.008, s: 1.08 }, buzz: { y: 0.006, s: 1.06 }, short: { y: 0.014, s: 1.1 } };

export class Character {
  // opts.hi: the sharper textures (the player); opts.seed: which idle and walk style this person uses
  constructor(look = loadLook(), opts = {}) {
    this.root = new THREE.Group(); this.root.name = 'player';
    this.look = cleanLook(look); this.hi = !!opts.hi; this.seed = opts.seed ?? Math.random();
    this.rig = null; this.isAvatar = false;
    // the skinned body follows the handles: set its bones just before the scene's matrices are updated
    const R = this.root; let last = performance.now();
    R.updateMatrixWorld = (force) => {
      if (this.rig && R.visible) { const now = performance.now(); this.rig.drive(Math.min(0.1, (now - last) / 1000)); last = now; }
      THREE.Object3D.prototype.updateMatrixWorld.call(R, force);
    };
    this.build();
  }
  // Who this is: a realistic person (avatars.js) unless the people data can't be had (then the stylised figure below).
  // While a person is still loading the handles are there but the body is empty.
  build() {
    if (this.body) { this.root.remove(this.body); this.body.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); }
    if (this.held) { dropPerson(this.held); this.held = null; }
    if (this.rig) this.rig.release();
    this.rig = null; this.isAvatar = false; this.footDims = null; this.lampAt = null;
    if (!this.look.suit && !Character.stylised) {
      const ix = peopleNow(), w = ix && personFor(this.look, ix), d = w && (w.body ? mixNow(w.id, w.body) : avatarNow(w.id));
      if (d) return this.buildAvatar(d);
      const want = this.wanting = w ? w.id + '~' + w.body : '?';
      this.buildHandles(null);
      const retry = () => { if (this.wanting === want) this.build(); };
      // someone else's clothes that can't be put together: the face's own (outfitFor won't ask for them again)
      const load = (w2) => w2.body ? loadMix(w2.id, w2.body).catch((e) => { console.warn('outfit ' + w2.body + ' on ' + w2.id, e); return loadAvatar(w2.id); }) : loadAvatar(w2.id);
      peopleIndex().then(ix2 => load(personFor(this.look, ix2))).then(retry, (e) => { console.warn('people data unavailable, using stylised figures', e); Character.stylised = true; retry(); });
      return;
    }
    this.wanting = null;
    this.buildStylised();
  }
  // the handle rig: hips, chest (+ head, shoulders, elbows), hips -> knees -> feet; joint positions from a person (d) or
  // the stylised figure's proportions
  buildHandles(d, sw = 0.2) {
    const B = this.body = new THREE.Group();
    const r = d && d.rig;
    this.hips = new THREE.Group(); if (r) this.hips.position.copy(r.hips); else this.hips.position.y = RIG.hips; B.add(this.hips);
    this.chest = new THREE.Group(); if (r) this.chest.position.copy(r.chest); else this.chest.position.y = RIG.chest; this.hips.add(this.chest);
    this.head = new THREE.Group(); if (r) this.head.position.copy(r.head); else this.head.position.y = RIG.head; this.chest.add(this.head);
    const bones = { hips: this.hips, chest: this.chest, head: this.head };
    this.arms = [];
    [-1, 1].forEach((s, i) => {
      const sh = new THREE.Group(); if (r) sh.position.copy(r.sh[i]); else sh.position.set(sw * s, RIG.shY, 0); this.chest.add(sh);
      const el = new THREE.Group(); el.position.y = r ? -r.upper[i] : RIG.elbow; sh.add(el);
      bones['sh' + (s > 0 ? 'R' : 'L')] = sh; bones['el' + (s > 0 ? 'R' : 'L')] = el;
      this.arms.push({ sh, el, s, fore: r ? r.fore[i] : 0.27 });   // (fore: elbow to wrist)
    });
    this.legs = [];
    [-1, 1].forEach((s, i) => {
      const hip = new THREE.Group(); if (r) hip.position.copy(r.hip[i]); else hip.position.set(RIG.hipX * s, RIG.hipY, 0); this.hips.add(hip);
      const knee = new THREE.Group(); knee.position.y = r ? -r.thigh[i] : RIG.knee; hip.add(knee);
      const foot = new THREE.Group(); foot.position.y = r ? -r.shin[i] : RIG.foot; knee.add(foot);
      const k = s > 0 ? 'R' : 'L'; bones['hip' + k] = hip; bones['knee' + k] = knee; bones['foot' + k] = foot;
      this.legs.push({ hip, knee, foot, s });
    });
    this.pony = null; this.skirt = null;
    this.hatFit = d ? d.hat : { y: 0.008, s: 1.06 };
    this.root.add(B);
    return bones;
  }
  buildAvatar(d) {
    this.wanting = null;
    this.buildHandles(d);
    this.rig = new AvatarRig(this, d, { hi: this.hi, seed: this.seed });
    this.body.add(this.rig.mesh);
    holdPerson(d); this.held = d;
    // avatar: whose face (and the person picked in the menu); outfit: whose clothes
    this.isAvatar = true; this.avatar = d.face || d.id; this.outfit = d.outfit || outfitOf(d.id); this.footDims = d.foot; this.lampAt = d.lamp;
    if (this.act) this.rig.act = this.act;
    this.pose(0, 0, 0);
    if (this.onBuild) this.onBuild(this);
  }
  setLod(l) { if (this.rig) this.rig.setLod(l); }
  // an action while standing still: 'phone', 'talk', 'listen', 'music', 'cheer', 'clap', 'dance', 'wave', 'umbrella' (or null)
  setAct(a) { this.act = a || null; if (this.rig) this.rig.act = this.act; }
  buildStylised() {
    const L = this.look, { cloth, hair } = personMaterials();
    const A = assemble(L, Q_HI);
    const bones = this.buildHandles(null, A.B.sw), B = this.body;
    if (A.H.pony) { this.pony = new THREE.Group(); this.pony.position.set(...PONY); this.pony.rotation.x = 0.15; this.head.add(this.pony); bones.pony = this.pony; }
    // merge per bone and material
    const groups = new Map();
    for (const p of A.parts) {
      const key = p.bone + (p.hair ? ':h' : '') + (p.skirt ? ':s' : '');
      if (!groups.has(key)) groups.set(key, []);
      const rgb = _c.set(p.slot === SLOT.fixed ? p.col : slotColor(L, p.slot)).clone();
      if (p.slot !== SLOT.fixed && typeof p.col === 'number') rgb.multiplyScalar(p.col);
      groups.get(key).push(bakeCell(paint(p.geo, rgb), L.face));
    }
    this.skirt = null;
    for (const [key, geos] of groups) {
      const [bone, flag] = key.split(':');
      const g = geos.length > 1 ? mergeGeometries(geos) : geos[0];
      for (const x of geos) if (x !== g) x.dispose();
      const m = new THREE.Mesh(g, flag === 'h' ? hair : cloth); m.castShadow = true; m.receiveShadow = true; m.name = 'person-' + bone;
      bones[bone].add(m);
      if (flag === 's') { this.skirt = m; m.userData.rest = g.attributes.position.array.slice(); m.userData.restN = g.attributes.normal.array.slice(); m.userData.lw = A.B.leg; }
    }
    this.hatFit = HAT_FIT[A.hairKind] || { y: 0.008, s: 1.06 };
    if (this.onBuild) this.onBuild(this);
  }
  setLook(l) { this.look = cleanLook(l); this.build(); }
  // done with this character for good (lets a face-on-other-clothes mix be freed)
  release() { if (this.held) { dropPerson(this.held); this.held = null; } }
  // phase: step phase in radians (advanced by distance); speed01: 0 idle .. 1 walk .. 2 sprint
  // (a realistic person uses motion capture and keeps its own stride-locked phase)
  // land: 0..1, the knee bend that soaks up a landing; lean: forward (+) / back (-) tilt from speeding up or braking
  pose(phase, speed01, t, air = 0, sit = 0, land = 0, lean = 0) {
    if (this.rig) return this.rig.pose(phase, speed01, t, air, sit, land, lean);
    const w = Math.min(speed01, 1), run = Math.max(0, speed01 - 1);
    const swing = (0.55 + 0.35 * run) * w;
    for (const g of this.legs) {
      const p = phase + (g.s > 0 ? Math.PI : 0);
      g.hip.rotation.x = -Math.sin(p) * swing - air * 0.5 - sit * 1.5 - land * 0.5;
      g.knee.rotation.x = Math.max(0, Math.cos(p + 0.6)) * (0.9 + 0.6 * run) * w + air * 0.9 + sit * 1.5 + land * 1.0;
      g.foot.rotation.x = -0.2 * w * Math.sin(p) - land * 0.5;
    }
    for (const a of this.arms) {
      const p = phase + (a.s > 0 ? 0 : Math.PI);
      a.sh.rotation.x = -Math.sin(p) * swing * 0.8 + air * -0.6;
      a.sh.rotation.z = a.s * (0.08 + 0.05 * run);
      a.el.rotation.x = -(0.25 + 0.9 * run) * w - 0.1;
    }
    const bob = Math.abs(Math.cos(phase)) * 0.035 * w * (1 + run);
    const breathe = Math.sin(t * 1.6) * 0.008 * (1 - w);
    this.hips.position.y = 0.95 + bob - 0.02 * w + breathe - sit * 0.5 - 0.11 * land;
    this.chest.rotation.x = 0.08 * run + 0.03 * w + 0.22 * land + lean;
    this.chest.rotation.y = Math.sin(phase) * 0.1 * w;
    this.head.rotation.x = -0.06 * run;
    this.sway(phase, w, run, t, air);
  }
  // secondary motion: the ponytail swings with the steps, a skirt follows the thighs
  sway(phase, w = 0, run = 0, t = 0, air = 0) {
    if (this.rig) return;
    if (this.pony) {
      this.pony.rotation.x = 0.12 + 0.28 * run + 0.1 * w + Math.sin(phase * 2 + 0.6) * 0.1 * w + Math.sin(t * 1.3) * 0.02 - air * 0.4;
      this.pony.rotation.z = Math.sin(phase + 0.5) * (0.16 + 0.1 * run) * w;
    }
    if (this.skirt) deformSkirt(this.skirt, this.legs);
  }
}
// rotate the skirt's lower vertices toward each thigh (left half follows the left leg), then push any vertex that a
// thigh would still poke through back out to just clear it (a long stride, a sprint, the saddle)
const _qd = new THREE.Vector3();
function deformSkirt(m, legs) {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, R = m.userData.rest, RN = m.userData.restN;
  const aL = legs[0].hip.rotation.x, aR = legs[1].hip.rotation.x;
  const key = legs.map(l => l.hip.quaternion.toArray().join(',')).join(';');
  if (m.userData.key === key) return;
  m.userData.key = key;
  const py = RIG.hipY, lw = m.userData.lw || 1;
  // each thigh as a line from its hip joint, and how thick it is along the way (plus a little room)
  const th = legs.map(l => { _qd.set(0, -1, 0).applyQuaternion(l.hip.quaternion); return { x: l.hip.position.x, y: l.hip.position.y, dx: _qd.x, dy: _qd.y, dz: _qd.z }; });
  const rad = (t) => (t < 0.06 ? lerp(0.055, 0.084, t / 0.06) : t < 0.32 ? 0.084 : lerp(0.084, 0.06, Math.min(1, (t - 0.32) / 0.1))) * lw + 0.014;
  for (let i = 0; i < P.count; i++) {
    const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2];
    const k = sm(0.0, -0.3, y), side = sm(-0.07, 0.07, x);
    const a = lerp(aL, aR, side) * k * 0.85 + Math.min(0, Math.min(aL, aR)) * 0.25 * k;
    const c = Math.cos(a), s = Math.sin(a), yy = y - py;
    let px = x, qy = py + yy * c - z * s, qz = yy * s + z * c;
    for (const T of th) {
      const rx = px - T.x, ry = qy - T.y, rz = qz, t = clamp(rx * T.dx + ry * T.dy + rz * T.dz, 0, 0.44);
      const ox = rx - T.dx * t, oy = ry - T.dy * t, oz = rz - T.dz * t, r = rad(t), need = r * r - ox * ox, yz = oy * oy + oz * oz;
      if (need > 0 && yz < need && yz > 1e-8) { const f = Math.sqrt(need / yz); qy = T.y + T.dy * t + oy * f; qz = T.dz * t + oz * f; }
    }
    P.setXYZ(i, px, qy, qz);
    const ny = RN[i * 3 + 1], nz = RN[i * 3 + 2];
    N.setXYZ(i, RN[i * 3], ny * c - nz * s, ny * s + nz * c);
  }
  P.needsUpdate = true; N.needsUpdate = true;
}
