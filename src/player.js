// The student: a procedural character with distance-driven walk, sprint and jump; a bike as the second verb and a
// hoverboard as the third (flies, hovers over the ground or a roof, banks into turns).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify, U } from './env.js';
import { Character, loadLook } from './people.js';
import { makeBike } from './vehicles.js';
import { bus } from './bus.js';
import { plantFeet } from './footing.js';
import { OnFoot } from './onfoot.js';
import { BikeMoves } from './bike-moves.js';
// The people themselves (looks, the Character rig, the crowd) live in people.js; re-exported for older imports.
export { Character, LOOKS, loadLook, saveLook } from './people.js';

function mat(hex, rough = 0.8, metal = 0) { return fogify(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: rough, metalness: metal })); }

// A lamp's lens: an HDR-bright disc facing +z, so bloom gives it a glow. The local player drives it (userData.lamp 0..1,
// see nightlight.js); on other players' bikes and boards it is left at -1 and simply lights up after dark.
const LENS_COL = new THREE.Color('#fff2df');
export function lampLens(r) {
  const m = new THREE.MeshBasicMaterial({ color: LENS_COL.clone(), fog: false });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 14), m);
  lens.name = 'lamp-lens'; lens.userData.lamp = -1;
  lens.onBeforeRender = () => {
    const n = U.uNight.value, k = lens.userData.lamp >= 0 ? lens.userData.lamp : Math.min(1, Math.max(0, (n - 0.45) * 4));
    m.color.copy(LENS_COL).multiplyScalar(0.18 + 9 * k);
  };
  return lens;
}
// the small black housing behind a lens: a short cylinder along z
function lampHousing(r, len, m) { const g = new THREE.CylinderGeometry(r, r * 1.08, len, 12); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); }

// Raise the right arm and wave (t counts down from 2 s)
const _wq = new THREE.Quaternion(), _we = new THREE.Euler();
export function waveArm(char, t) {
  const a = char.arms.find(x => x.s > 0); if (!a) return;
  const up = Math.min(1, t * 4, (2 - t) * 6);
  // (blend from whatever the arm was doing: a motion-captured arm has twist the old x/z wave never set)
  a.sh.quaternion.slerp(_wq.setFromEuler(_we.set(-2.7, 0, 0.35 + Math.sin(t * 14) * 0.35)), up); a.el.quaternion.slerp(_wq.setFromEuler(_we.set(-0.4, 0, 0)), up);
}

// Lean into turns like a real rider (tan(lean) = v * yawRate / g) and steer the front wheel. Also used for remote players.
const sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export class Leaner {
  constructor() { this.a = 0; this.steer = 0; this.prev = null; this.rate = 0; }
  update(dt, facing, speed, riding, group, frontWheel) {
    if (this.prev === null) this.prev = facing;
    let d = facing - this.prev; d = Math.atan2(Math.sin(d), Math.cos(d)); this.prev = facing;
    const w = d / Math.max(dt, 1e-3);
    this.rate += (w - this.rate) * Math.min(1, dt * 10);
    const v = Math.max(0, speed);
    let target = Math.atan(v * this.rate / 9.81);
    target = riding ? Math.max(-0.6, Math.min(0.6, target)) : Math.max(-0.16, Math.min(0.16, target * 0.4));
    this.a += (target - this.a) * Math.min(1, dt * (riding ? 6 : 8));
    group.rotation.z = this.a;
    if (frontWheel) {
      const st = Math.max(-0.45, Math.min(0.45, Math.atan(1.04 * this.rate / Math.max(v, 1.5))));
      this.steer += (st - this.steer) * Math.min(1, dt * 8);
      frontWheel.rotation.y = -this.steer;
    }
  }
}

// An arm's two bones, so that its wrist comes to (x, y, z) in the space the character sits in, the elbow out and down
// (pole: which way it points in the chest's space, outward, up and ahead)
const POLE = [0.5, -1, -0.1];
const _rA = new THREE.Vector3(), _rN = new THREE.Vector3(), _rX = new THREE.Vector3(), _rY = new THREE.Vector3(), _rZ = new THREE.Vector3(), _rM = new THREE.Matrix4();
export function reach(char, a, x, y, z, pole = POLE) {
  const C = char.chest, up = char.root.parent, l1 = -a.el.position.y, l2 = a.fore; C.updateWorldMatrix(true, false);
  _rA.set(x, y, z); if (up) _rA.applyMatrix4(up.matrixWorld);
  _rA.applyMatrix4(_rM.copy(C.matrixWorld).invert()).sub(a.sh.position);
  const d = clamp(_rA.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); _rA.normalize();
  _rN.set(a.s * pole[0], pole[1], pole[2]); _rN.addScaledVector(_rA, -_rN.dot(_rA)).normalize();
  _rY.copy(_rA).multiplyScalar(c).addScaledVector(_rN, Math.sqrt(1 - c * c));                     // the upper arm's way
  _rZ.copy(_rA).addScaledVector(_rY, -_rA.dot(_rY)); if (_rZ.lengthSq() < 1e-6) _rZ.set(0, 0, 1);   // the side it bends to
  _rZ.normalize(); _rY.negate(); _rX.crossVectors(_rY, _rZ);
  a.sh.quaternion.setFromRotationMatrix(_rM.makeBasis(_rX, _rY, _rZ));
  a.el.rotation.set(Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)) - Math.PI, 0, 0);
}

// Sit the character on the bike: hips on the saddle (y 0.86, z -0.22), hands on the bars (y 0.98, z 0.34), each foot on
// its pedal by two-bone IK. The cranks turn once for every two turns of the wheels, forwards: a pedal goes over the top
// towards the front wheel and back along the bottom. ridePhase is the wheels' roll angle. Shared by the player and other
// players; the bike is found beside the character (both sit in the same lean group).
const CRANK = { r: 0.165, y: 0.3, z: -0.05, x: 0.115 };
// standing: 0 on the saddle .. 1 up on the pedals
export function poseRider(char, ridePhase, t, standing = 0) {
  const R = char.root; standing = +standing;
  R.position.set(0, 0.24 + 0.12 * standing, -0.1 - 0.08 * standing);
  R.rotation.set(0.22 * standing, 0, 0);
  char.pose(ridePhase * 0.5, 0, t, 0, 0.62);
  if (char.isAvatar) char.hips.quaternion.identity();   // the sit clip leans back as in a chair: on a saddle the hips stay level
  char.chest.rotation.set(0.42, 0, 0); char.head.rotation.set(-0.3, 0, 0);
  // the wrists just behind and above the grips (vehicles.js: 0.3 out, y 0.985, z 0.466), however long the arms are
  for (let i = 0; i < 2; i++) reach(char, char.arms[i], char.arms[i].s * 0.285, 1.025, 0.4);
  const c = ridePhase * 0.5;
  if (char._bike === undefined && R.parent) char._bike = R.parent.children.find(o => o.name === 'bike') || null;
  const bk = char._bike && char._bike.userData;
  if (bk && bk.crank) { bk.crank.rotation.x = c; for (const p of bk.pedals) p.rotation.x = -c; }
  const { drop, fwd } = footDims(char);
  const H = char.hips, cr = Math.cos(R.rotation.x), sr = Math.sin(R.rotation.x);
  for (const g of char.legs) {
    const a = c + (g.s < 0 ? 0 : Math.PI);                       // -x pedal leads (its crank points up at c = 0)
    const pitch = 0.1 - 0.12 * Math.cos(a);                       // ankling: level over the top, toes down at the bottom
    // the ankle above the pedal, the ball of the foot over the spindle; into the root's (tilted) space
    const by = CRANK.y + Math.cos(a) * CRANK.r + 0.011 + drop - R.position.y;
    const bz = CRANK.z + Math.sin(a) * CRANK.r - fwd - 0.03 - R.position.z;
    const ty = by * cr + bz * sr, tz = -by * sr + bz * cr;
    const dy = ty - (H.position.y + g.hip.position.y), dz = tz - (H.position.z + g.hip.position.z);
    const L1 = g.knee.position.length(), L2 = g.foot.position.length();
    const d = clamp(Math.hypot(dy, dz), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
    const alpha = Math.atan2(dz, -dy);
    const beta = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const phi = alpha + beta, kappa = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    g.hip.rotation.set(-phi, 0, 0); g.knee.rotation.set(kappa, 0, 0); g.foot.rotation.set(phi - kappa + pitch, 0, 0);
  }
}

// The bike model lives in vehicles.js (shared with the street bikes in traffic); the rider's contact points (CRANK,
// saddle, bars) and the lamp stay here with poseRider. userData: wheels [rear, front] (roll on x, the front steers on
// y), crank and pedals, lens (the headlamp), paintMats (the frame paint the shop recolours), steer.
// opts.lite: fewer segments (the street bikes).
export function buildBike(opts = {}) {
  return makeBike({ lite: !!opts.lite, mat, lampLens, lampHousing, CRANK });
}

// ------------------------------------------------------------------------------------------- hoverboard
// Tuning (metres, seconds). Deck top is the board's origin; the rider's feet stand on it.
export const BOARD = { hover: 0.6, ge: 2.5, cruise: 16, boost: 28, climb: 6, ceiling: 150, radius: 0.5, roof: 1.2 };
const BOARD_GLOW = new THREE.Color(0.42, 0.86, 1.0);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Deck texture: graphite grip on top (with a bump/roughness/metal map in a second canvas), Illini orange rails,
// navy belly, navy tips with orange chevrons. u runs nose to tail along the deck, v around its cross-section.
function deckTextures() {
  const W = 512, H = 256;
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const orm = document.createElement('canvas'); orm.width = W; orm.height = H; // r: bump, g: roughness, b: metalness
  const c = col.getContext('2d'), o = orm.getContext('2d');
  const Y = (v) => (1 - v) * H; // CanvasTexture flips y
  const band = (ctx, v0, v1, fill) => { ctx.fillStyle = fill; ctx.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); };
  band(c, 0, 1, '#14284a'); band(o, 0, 1, 'rgb(128,70,150)');                     // navy belly, glossy metal
  for (const [v0, v1] of [[0.155, 0.315], [0.685, 0.845]]) { band(c, v0, v1, '#ff5f05'); band(o, v0, v1, 'rgb(128,95,40)'); }
  band(c, 0.315, 0.685, '#202328'); band(o, 0.315, 0.685, 'rgb(128,240,0)');       // grip: rough, not metal
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {                                                  // grip grit
    const x = rnd() * W, y = Y(0.32 + rnd() * 0.36), r = 0.6 + rnd() * 1.1, k = rnd();
    c.fillStyle = k < 0.5 ? 'rgba(70,74,82,0.55)' : 'rgba(8,9,11,0.6)'; c.fillRect(x, y, r, r);
    o.fillStyle = `rgb(${k < 0.5 ? 255 : 0},240,0)`; o.fillRect(x, y, r, r);
  }
  // tips: navy panels with orange chevrons pointing at the nose (u = 1)
  for (const [u0, u1, dir] of [[0.83, 1.0, 1], [0.0, 0.15, -1]]) {
    c.fillStyle = '#13294b'; c.fillRect(u0 * W, Y(0.685), (u1 - u0) * W, Y(0.315) - Y(0.685));
    o.fillStyle = 'rgb(128,120,90)'; o.fillRect(u0 * W, Y(0.685), (u1 - u0) * W, Y(0.315) - Y(0.685));
    c.strokeStyle = '#ff5f05'; c.lineWidth = 5; c.lineJoin = 'miter';
    for (let k = 0; k < 2; k++) {
      const x0 = (dir > 0 ? u0 + 0.025 + k * 0.035 : u1 - 0.07 - k * 0.035) * W;
      c.beginPath(); c.moveTo(x0, Y(0.4)); c.lineTo(x0 + dir * 0.035 * W, Y(0.5)); c.lineTo(x0, Y(0.6)); c.stroke();
    }
  }
  // thin orange pinstripes framing the grip
  c.fillStyle = '#ff7a2a'; c.fillRect(0, Y(0.335), W, 2); c.fillRect(0, Y(0.667), W, 2);
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const rm = new THREE.CanvasTexture(orm); rm.anisotropy = 4;
  map.userData.shared = rm.userData.shared = true; // every board uses these; don't dispose with one of them
  return { map, rm };
}
let _deckTex = null;

// A sleek ~1.6 m deck: a loft of pill-shaped cross-sections along a rounded outline with raised nose and tail,
// two thruster nacelles underneath with glowing pads, glowing side rails and soft light beams.
// About 3.5k triangles in 4 draw calls (deck, hardware, glow parts, beams).
export function buildBoard() {
  const g = new THREE.Group(); g.name = 'board';
  const b = 0.81, Wd = 0.25, T = 0.024, n = 2.6;
  const halfW = (z) => Wd * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / b), n)), 1 / n);
  const lift = (z) => { const u = Math.max(0, (Math.abs(z) - 0.44) / (b - 0.44)); return u * u * (z > 0 ? 0.12 : 0.09); };
  // --- deck loft
  const N = 46, ring = [];
  const segs = [[3, 'bot0'], [8, 'arcR'], [6, 'top'], [8, 'arcL'], [3, 'bot1']];
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const z = -b * Math.cos(Math.PI * i / N);
    const w = halfW(z), t = Math.min(T, w * 0.85), f = Math.max(0, w - t), yc = lift(z) - T;
    ring.length = 0;
    ring.push([0, -t, 0]);
    for (let k = 1; k <= 3; k++) ring.push([f * k / 3, -t, 0.155 * k / 3]);
    for (let k = 1; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * k / 8; ring.push([f + t * Math.cos(a), t * Math.sin(a), 0.155 + 0.16 * k / 8]); }
    for (let k = 1; k <= 6; k++) ring.push([f - 2 * f * k / 6, t, 0.315 + 0.37 * k / 6]);
    for (let k = 1; k <= 8; k++) { const a = Math.PI / 2 + Math.PI * k / 8; ring.push([-f + t * Math.cos(a), t * Math.sin(a), 0.685 + 0.16 * k / 8]); }
    for (let k = 1; k <= 3; k++) ring.push([-f + f * k / 3, -t, 0.845 + 0.155 * k / 3]);
    for (const [x, y, v] of ring) { pos.push(x, yc + y, z); uv.push((z + b) / (2 * b), v); }
  }
  const M = 29;
  for (let i = 0; i < N; i++) for (let k = 0; k < M - 1; k++) {
    const a = i * M + k, c = a + 1, a2 = a + M, c2 = a2 + 1;
    idx.push(a, c, a2, c, c2, a2);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  dg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  dg.setIndex(idx); dg.computeVertexNormals();
  const { map, rm } = _deckTex || (_deckTex = deckTextures());
  const deckM = fogify(new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, bumpMap: rm, bumpScale: 0.6, roughness: 1, metalness: 1, envMapIntensity: 1.1 }));
  const deck = new THREE.Mesh(dg, deckM); deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
  // --- hardware: two thruster nacelles and a keel (graphite navy metal)
  const prof = [[0.0, -0.132], [0.1, -0.132], [0.128, -0.124], [0.148, -0.1], [0.156, -0.07], [0.152, -0.042], [0.14, -0.03]].map(([r, y]) => new THREE.Vector2(r, y));
  const parts = [];
  for (const z of [-0.47, 0.47]) { const l = new THREE.LatheGeometry(prof, 20); l.translate(0, 0, z); parts.push(l); }
  const keel = new THREE.CapsuleGeometry(0.04, 0.62, 3, 8); keel.rotateX(Math.PI / 2); keel.scale(1, 0.75, 1); keel.translate(0, -0.07, 0); parts.push(keel);
  const hwG = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p).map(p => { p.deleteAttribute('uv'); return p; }));
  const hwM = fogify(new THREE.MeshStandardMaterial({ color: '#1c2738', roughness: 0.32, metalness: 0.75 }));
  const hw = new THREE.Mesh(hwG, hwM); hw.castShadow = true; g.add(hw);
  // --- glow: pad discs and side rails (HDR so bloom picks them up on High)
  const gl = [];
  for (const z of [-0.47, 0.47]) {
    const d = new THREE.CircleGeometry(0.1, 24); d.rotateX(Math.PI / 2); d.translate(0, -0.1335, z); gl.push(d);
    const r = new THREE.TorusGeometry(0.128, 0.007, 4, 28); r.rotateX(Math.PI / 2); r.translate(0, -0.126, z); gl.push(r);
  }
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const z = -0.7 + 1.4 * i / 24, w = halfW(z), t = Math.min(T, w * 0.85);
      pts.push(new THREE.Vector3(s * (w - t + t * 0.86), lift(z) - T - t * 0.5, z));
    }
    gl.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0055, 5, false));
  }
  const glG = mergeGeometries(gl.map(p => (p.index ? p.toNonIndexed() : p)).map(p => { p.deleteAttribute('uv'); if (p.attributes.normal) p.deleteAttribute('normal'); return p; }));
  const emisM = fogify(new THREE.MeshBasicMaterial({ color: BOARD_GLOW.clone().multiplyScalar(4) }));
  const emis = new THREE.Mesh(glG, emisM); g.add(emis);
  // --- beams: soft additive cones under the pads (vertex alpha fades downward); length set per frame
  const bparts = [];
  for (const z of [-0.47, 0.47]) {
    const c = new THREE.CylinderGeometry(0.095, 0.16, 1, 20, 1, true); c.translate(0, -0.5, z);
    const p = c.attributes.position, colA = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const a = Math.max(0, 1 + p.getY(i)); const k = a * a; colA[i * 3] = BOARD_GLOW.r * k; colA[i * 3 + 1] = BOARD_GLOW.g * k; colA[i * 3 + 2] = BOARD_GLOW.b * k; }
    c.setAttribute('color', new THREE.BufferAttribute(colA, 3)); c.deleteAttribute('uv'); c.deleteAttribute('normal');
    bparts.push(c);
  }
  const beamM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = new THREE.Mesh(mergeGeometries(bparts), beamM); beams.position.y = -0.134; beams.renderOrder = 3; g.add(beams);
  // headlight pod under the nose
  const pod = lampHousing(0.03, 0.06, hwM); pod.position.set(0, -0.022, 0.7); g.add(pod);
  const lens = lampLens(0.025); lens.position.set(0, -0.022, 0.731); g.add(lens);
  g.userData = { deck, emis, emisM, beams, beamM, halfW, lift, lens };
  return g;
}

// Per-frame shimmer: pads and rails brighten with speed, beams stretch toward the floor.
export function animateBoard(board, t, o = {}) {
  const u = board.userData; if (!u.emisM) return;
  const p = o.power ?? 1, sp = o.speed01 || 0;
  const fl = 0.9 + 0.1 * Math.sin(t * 41) * Math.sin(t * 27.3);
  u.emisM.color.copy(BOARD_GLOW).multiplyScalar((2.6 + 2.4 * sp) * fl * p);
  const reach = clamp((o.alt ?? BOARD.hover) - 0.13, 0.25, 0.85);
  u.beams.scale.set(1, reach * (0.92 + 0.08 * fl), 1);
  const night = U.uNight.value || 0; // soft by day, vivid after dark
  u.beamM.opacity = (0.16 + 0.12 * sp + 0.3 * night) * fl * p * (o.alt > 3 ? 0.6 : 1);
}

// A soft additive glow disc for the floor under the board (radial gradient), facing up.
let _glowTex = null;
export function makeGlowDisc() {
  if (!_glowTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    _glowTex = new THREE.CanvasTexture(cv); _glowTex.userData.shared = true;
  }
  const m = new THREE.MeshBasicMaterial({ map: _glowTex, color: BOARD_GLOW, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); d.rotation.x = -Math.PI / 2; d.name = 'board-glow'; d.renderOrder = 2;
  return d;
}

// Two thin light ribbons streaming from the tail at speed (world space, camera facing, fades with age).
class BoardTrail {
  constructor(n = 14, life = 0.18) {
    this.n = n; this.life = life; this.pts = [[], []];
    const g = new THREE.BufferGeometry();
    this.P = new Float32Array(2 * n * 2 * 3); this.C = new Float32Array(2 * n * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.C, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i < n - 1; i++) { const a = (s * n + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'board-trail'; this.mesh.renderOrder = 3;
    this.tan = new THREE.Vector3(); this.view = new THREE.Vector3(); this.side = new THREE.Vector3();
  }
  reset() { this.pts[0].length = this.pts[1].length = 0; this.mesh.visible = false; }
  update(dt, emit, k) {
    let any = false;
    for (let s = 0; s < 2; s++) {
      const L = this.pts[s];
      const pool = this.pool || (this.pool = []);
      for (const q of L) q.age += dt;
      while (L.length && L[L.length - 1].age > this.life) pool.push(L.pop());
      if (L.length && L[0].p.distanceTo(emit[s]) > 12) { pool.push(...L); L.length = 0; } // teleported
      if (k > 0.02) { const q = pool.pop() || { p: new THREE.Vector3() }; q.p.copy(emit[s]); q.age = 0; q.k = k; L.unshift(q); }
      while (L.length > this.n) pool.push(L.pop());
      if (L.length > 1) any = true;
    }
    this.mesh.visible = any; if (!any) return;
    const cam = U.uCamPos.value, P = this.P, C = this.C;
    for (let s = 0; s < 2; s++) {
      const L = this.pts[s];
      for (let i = 0; i < this.n; i++) {
        const o = ((s * this.n + i) * 2) * 3;
        if (i >= L.length) { const q = L.length ? L[L.length - 1].p : emit[s]; for (let j = 0; j < 6; j++) { P[o + j] = q.getComponent(j % 3); C[o + j] = 0; } continue; }
        const q = L[i], a = L[Math.max(0, i - 1)].p, b = L[Math.min(L.length - 1, i + 1)].p;
        this.tan.subVectors(a, b); this.view.subVectors(cam, q.p);
        this.side.crossVectors(this.tan, this.view); const sl = this.side.length() || 1;
        const u = q.age / this.life, w = 0.02 * (1 - 0.7 * u);
        this.side.multiplyScalar(w / sl);
        P[o] = q.p.x + this.side.x; P[o + 1] = q.p.y + this.side.y; P[o + 2] = q.p.z + this.side.z;
        P[o + 3] = q.p.x - this.side.x; P[o + 4] = q.p.y - this.side.y; P[o + 5] = q.p.z - this.side.z;
        const al = q.k * Math.pow(1 - u, 2.4) * (i === 0 ? 0.5 : 1);
        for (const j of [0, 3]) { C[o + j] = BOARD_GLOW.r * al * 1.6; C[o + j + 1] = BOARD_GLOW.g * al * 1.6; C[o + j + 2] = BOARD_GLOW.b * al * 1.6; }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}

// Foot measurements of whatever character model is in use: how far the sole sits below the foot pivot and where the
// shoe is centred along the foot (cached per foot handle, so a rebuilt body is measured again).
const _footDims = new WeakMap();
export function footDims(char) {
  if (char.footDims) return char.footDims;   // a realistic person measures its own shoes
  const f = char.legs[0].foot; let d = _footDims.get(f);
  if (!d) {
    let minY = 0, z0 = Infinity, z1 = -Infinity; const bb = new THREE.Box3();
    f.traverse(o => {
      if (!o.isMesh || o === f) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrix);
      minY = Math.min(minY, bb.min.y); z0 = Math.min(z0, bb.min.z); z1 = Math.max(z1, bb.max.z);
    });
    d = { drop: -minY || 0.055, fwd: Number.isFinite(z0) ? (z0 + z1) / 2 : 0.05 };
    _footDims.set(f, d);
  }
  return d;
}

// Stance on the deck: regular (left foot forward), body turned to the right of travel, knees bent, arms out.
// Legs are solved with two-bone IK so the soles sit flat on the deck whatever the crouch. Uses only the shared handles.
const STANCE = -1.2;
export function poseBoard(char, o = {}) {
  const t = o.t || 0, lean = o.lean || 0, boost = o.boost || 0, accel = o.accel || 0;
  const crouch = clamp(o.crouch ?? 0.3, 0, 1);
  const R = char.root; R.position.set(0, 0, 0); R.rotation.set(0, STANCE, 0);
  const cs = Math.cos(STANCE), sn = Math.sin(STANCE);
  const { drop, fwd } = footDims(char);
  const H = char.hips; H.rotation.set(0, 0, 0);
  H.position.y = 0.95 - 0.06 - 0.21 * crouch + Math.sin(t * 2.1 + 1.2) * 0.01;
  for (const g of char.legs) {
    const front = g.s > 0;
    const bz = front ? 0.32 : -0.3, fy = front ? 0.12 : -0.28;
    let lx = -bz * sn, lz = bz * cs;                    // board (0, bz) in character space
    lx -= Math.sin(fy) * fwd; lz -= Math.cos(fy) * fwd;  // the pivot sits behind the shoe's centre
    const ay = drop + 0.004;
    const hx = H.position.x + g.hip.position.x, hy = H.position.y + g.hip.position.y, hz = H.position.z + g.hip.position.z;
    const dx = lx - hx, dy = ay - hy, dz = lz - hz;
    const a = g.knee.position.length(), b = g.foot.position.length();
    const psi = Math.atan2(dx, -dy), p = Math.hypot(dx, dy);
    const d = clamp(Math.hypot(p, dz), Math.abs(a - b) + 1e-3, a + b - 1e-3);
    const alpha = Math.atan2(dz, p);
    const beta = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const phi = alpha + beta, kappa = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
    g.hip.rotation.order = 'ZXY'; g.hip.rotation.set(-phi, 0, psi);
    g.knee.rotation.order = 'XYZ'; g.knee.rotation.set(kappa, 0, 0);
    g.foot.rotation.order = 'XZY'; g.foot.rotation.set(phi - kappa, fy, -psi);
  }
  const C = char.chest;
  C.rotation.set(0.12 + 0.14 * boost - clamp(lean, -0.6, 0.6) * 0.15, 0.42 - 0.12 * boost, -clamp(accel * 0.01, -0.1, 0.1));
  for (const A of char.arms) {
    const s = A.s, sway = Math.sin(t * 1.6 + s) * 0.05;
    const out = 1.05 - 0.45 * boost + sway + s * clamp(lean, -0.6, 0.6) * 0.3;
    A.sh.rotation.set(-0.2 - 0.35 * boost + (s > 0 ? -0.15 : 0.1), 0, s * out);
    A.el.rotation.set(-0.45 - 0.35 * boost, 0, 0);
  }
  char.head.rotation.set(-C.rotation.x * 0.7 - 0.05, -STANCE - C.rotation.y + clamp(lean, -0.6, 0.6) * 0.3, 0);
}

// Undo everything poseBoard sets that the walking/bike poses don't reset themselves.
export function resetBoardPose(char) {
  for (const g of char.legs) {
    g.hip.rotation.order = 'XYZ'; g.hip.rotation.set(0, 0, 0); g.knee.rotation.set(0, 0, 0);
    g.foot.rotation.order = 'XYZ'; g.foot.rotation.set(0, 0, 0);
  }
  for (const a of char.arms) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); }
  char.chest.rotation.set(0, 0, 0); char.head.rotation.set(0, 0, 0); char.hips.rotation.set(0, 0, 0);
  char.root.rotation.set(0, 0, 0); char.root.position.set(0, 0, 0);
}

export class Player {
  constructor(scene, collision) {
    this.char = new Character(loadLook(), { hi: true });
    this.char.onBuild = (c) => this.fitChestLamp(c); this.fitChestLamp(this.char);
    this.obj = new THREE.Group(); scene.add(this.obj);
    this.leanG = new THREE.Group(); this.obj.add(this.leanG); this.leanG.add(this.char.root);
    this.bike = buildBike(); this.bike.visible = false; this.leanG.add(this.bike);
    this.leaner = new Leaner(); this.onBell = null; this.bm = new BikeMoves();
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.facing = 0;
    this.phase = 0; this.vy = 0; this.onGround = true; this.collision = collision;
    this.riding = false; this.speed = 0; this.t = 0; this.stun = 0; this.sitting = false;
    this.radius = 0.35; this.boost = 1; this.foot = new OnFoot(this);   // (the moves outdoors)
    // hoverboard
    this.scene = scene;
    this.board = buildBoard(); this.board.visible = false; this.leanG.add(this.board);
    this.glow = makeGlowDisc(); this.glow.visible = false; this.obj.add(this.glow);
    this.trail = new BoardTrail(); scene.add(this.trail.mesh);
    this.boarding = false; this.landTo = null; this.notice = null;
    this.bvel = new THREE.Vector3(); this.floorY = 0; this.surfY = 0; this.alt = 0;
    this.pitchA = 0; this.accelS = 0;
    this._rays = new Map(); this._rayT = null; this._rc = new THREE.Raycaster(); this._rayBudget = 0;
    this._emit = [new THREE.Vector3(), new THREE.Vector3()];
    try { scene.updateMatrixWorld(); this.rayTargets(); } catch (e) { this._rayT = null; }
  }
  // a small clip-on light on the chest (the night light's lens on foot)
  fitChestLamp(c) {
    if (!this._lampM) this._lampM = mat('#1b1c1f', 0.45, 0.5);
    const p = c.lampAt || { x: 0.075, y: 0.37, z: 0.112 };   // on the chest, left of centre
    const h = lampHousing(0.026, 0.036, this._lampM); h.position.set(p.x, p.y, p.z + 0.018); c.chest.add(h);
    const l = lampLens(0.021); l.position.set(p.x, p.y, p.z + 0.0365); c.chest.add(l);
    this.chestLens = l; this.chestLamp = h;
  }
  // Returns false when the switch has to wait (still on the board up in the air: it lands first, then swaps).
  setBike(on) {
    if (on && this.boarding) {
      const r = this.setBoard(false);
      if (r === 'landing') { this.landTo = 'bike'; return false; }
      if (r === 'roof') return false;
    }
    if (!!this.riding !== !!on) bus.emit('ride', { what: 'bike', on: !!on });
    this.riding = on; this.bike.visible = on; this.sitting = false; this.bm.reset();
    return true;
  }
  // Board on/off. Returns 'on', 'off' (stepped off), 'landing' (high up: the board comes down first, then you step off)
  // or 'roof' (refused: nothing solid to stand on right here, such as a roof's thin edge).
  setBoard(on, snap = false) {
    if (on) {
      if (this.boarding) { this.landTo = null; return 'on'; }
      if (this.riding) this.setBike(false);
      resetBoardPose(this.char);
      bus.emit('ride', { what: 'board', on: true });
      this.boarding = true; this.board.visible = true; this.glow.visible = true; this.sitting = false; this.landTo = null;
      if (this._last) this._last.copy(this.pos);
      this.onGround = false; this.vy = Math.max(this.vy, 0.6); this.accelS = 0;
      this.bvel.set(Math.sin(this.facing) * this.speed, 0, -Math.cos(this.facing) * this.speed);
      const [f] = this.floorAt(this.pos.x, this.pos.z, this.pos.y); this.floorY = this.surfY = f;
      return 'on';
    }
    if (!this.boarding) return 'off';
    if (!this.canStep()) return 'roof';
    if (this.pos.y - this.floorY > BOARD.ge + 0.3) { this.landTo = 'foot'; return 'landing'; }
    this.dismount(snap); return 'off';
  }
  // the walking moves find the same roof under us as the board does (within a step)
  canStep() { return this.floorY <= BOARD.roof || Math.abs(this.foot.floor(this.pos.x, this.pos.z, this.floorY, 0.6) - this.floorY) < 0.6; }
  // snap: straight onto the ground (stepping off to interact with something); otherwise a little hop down
  dismount(snap = false) {
    if (this.boarding) bus.emit('ride', { what: 'board', on: false });
    this.boarding = false; this.board.visible = false; this.glow.visible = false; this.landTo = null;
    this.leanG.rotation.x = 0; resetBoardPose(this.char); this.trail.reset();
    this.vy = 1.0; this.onGround = false; this.speed = Math.min(this.speed, 6);
    if (snap) { this.pos.y = this.floorY > BOARD.roof ? this.foot.floor(this.pos.x, this.pos.z, this.floorY, 0.6) : 0; this.vy = 0; this.onGround = true; this.speed = 0; this.obj.position.copy(this.pos); }
  }
  // Highest top under (x, z) that something at height y is above: the ground (0) or a roof / plinth.
  floorAt(x, z, y) { const f = this.collision.floorAt(x, z, y); return typeof f === 'number' ? [f, null] : f; }   // [height, block]; a building's inside knows only the height
  // The real rendered top at (x, z) (domes, hipped roofs and landmark roofs rise above the footprint height): a cached
  // top-down ray against building chunks and landmark meshes, 1.5 m cells, at most one new ray per frame (~1 ms).
  surfaceAt(x, z) {
    const ix = Math.round(x / 1.5) * 1.5, iz = Math.round(z / 1.5) * 1.5, k = Math.round(x / 1.5) * 100003 + Math.round(z / 1.5);
    const v = this._rays.get(k); if (v !== undefined) return v;
    if (this._rayBudget <= 0 || this.noRays) return null;
    this._rayBudget--;
    if (!this._rayT) this.rayTargets();
    const rc = this._rc; rc.ray.origin.set(ix, 400, iz); rc.ray.direction.set(0, -1, 0); rc.near = 0; rc.far = 420;
    let best = -1e9; const hits = [];
    if (this.roof) { const r = this.roof.at(Math.round(x / 1.5), Math.round(z / 1.5)); if (r !== null) best = r; }
    for (const t of this._rayT) {
      if (ix < t.x0 || ix > t.x1 || iz < t.z0 || iz > t.z1) continue;
      hits.length = 0; t.m.raycast(rc, hits);
      for (const h of hits) if (h.point.y > best) best = h.point.y;
    }
    if (this._rays.size > 8000) this._rays.clear();
    this._rays.set(k, best);
    return best;
  }
  // what the roof rays test: building chunks and landmark meshes with their ground-plane bounds (built once, at load)
  rayTargets() {
    this._rayT = []; const bb = new THREE.Box3();
    const add = (o) => o.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh) return;
      bb.setFromObject(m); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      this._rayT.push({ m, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z });
    });
    const bg = this.scene.getObjectByName('buildings'); if (bg) add(bg);
    if (!this.roof) for (const o of this.scene.children) if (o.name && o.name.startsWith('landmark:')) add(o);
  }
  // the landmarks' roofs as a baked height map (roofmap.js): their meshes leave the ray list
  landmarkRayTargets() {
    const keep = this._rayT || []; this._rayT = null; const roof = this.roof; this.roof = null;
    this.rayTargets(); const all = this._rayT; this._rayT = keep; this.roof = roof;
    const bg = this.scene.getObjectByName('buildings'), inB = new Set(); if (bg) bg.traverse(o => inB.add(o));
    return all.filter(t => !inB.has(t.m));
  }
  // the plain city's building chunks, for its own roof bake
  cityRayTargets() {
    const keep = this._rayT; this._rayT = null; const roof = this.roof; this.roof = {};
    this.rayTargets(); const all = this._rayT; this._rayT = keep; this.roof = roof;
    return all;
  }
  useRoofMap(map) { this.roof = map; this._rays.clear(); this.rayTargets(); }
  // floor (for physics: never below a footprint's height) and surface (what you see) at a point
  boardFloor(x, z, y) {
    const [f, poly] = this.floorAt(x, z, y);
    let floor = f, surf = f;
    if (poly && !(poly.rec && poly.rec.hf) && y - f < 14) { const s = this.surfaceAt(x, z); if (s !== null && s > -1e8) { surf = s; floor = Math.max(f, s); } }
    return [floor, surf];
  }
  updateBoard(dt, input, camYaw, extForce) {
    const B = BOARD;
    this._rayBudget = 1;
    if (input.setBoarding) input.setBoarding(true);
    // teleported (travel, stadium tunnel, debug): drop the old momentum and trail
    if (this._last && this._last.distanceToSquared(this.pos) > 400) { this.bvel.set(0, 0, 0); this.speed = 0; this.vy = 0; this.trail.reset(); }
    (this._last || (this._last = new THREE.Vector3())).copy(this.pos);
    const [ax, ay] = this.stun > 0 ? [0, 0] : input.axis();
    const boostKey = input.isSprint(), mag = Math.hypot(ax, ay);
    const fx = Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = Math.sin(camYaw);
    let dx = fx * ay + rx * ax, dz = fz * ay + rz * ax;
    const want = mag > 0.02 ? (boostKey ? B.boost : B.cruise) * this.boost * Math.min(1, mag) : 0;
    const prev = this.speed;
    const acc = want > this.speed ? (boostKey ? 10 : 7) : (mag > 0.02 ? 8 : 4.5);
    this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), acc * dt);
    if (mag > 0.02) {
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      let d = Math.atan2(dx, -dz) - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * (3.4 - Math.min(1.3, this.speed * 0.05)));
    }
    // velocity follows the nose with a little slip, like something that isn't touching the ground
    const grip = 1 - Math.exp(-dt * 4.5);
    this.bvel.x += (Math.sin(this.facing) * this.speed - this.bvel.x) * grip;
    this.bvel.z += (-Math.cos(this.facing) * this.speed - this.bvel.z) * grip;
    // ---- vertical: Space climbs, C / Ctrl drops, otherwise hold altitude; near the floor, settle to a hover
    const TR = this.toys; if (TR && TR.slide.on && TR.ride(dt, input)) { this._last.copy(this.pos); return this.speed; }
    const up = TR ? TR.tap(dt, input, ax, ay) : input.keys.has('Space'), down = input.keys.has('KeyC') || input.keys.has('ControlLeft') || input.keys.has('ControlRight');
    if (up && this.landTo) this.landTo = null;
    const [floor, surf] = this.boardFloor(this.pos.x, this.pos.z, this.pos.y);
    const la = 0.4, [ahead] = this.boardFloor(this.pos.x + this.bvel.x * la, this.pos.z + this.bvel.z * la, this.pos.y);
    const base = Math.max(floor, ahead), alt = this.pos.y - floor;
    const hoverY = base + B.hover + Math.sin(this.t * 2.1) * 0.045;
    const ramp = (target, a) => { this.vy += clamp(target - this.vy, -a * dt, a * dt); };
    if (TR && TR.popped(dt, hoverY)) { /* thrown up by a trick: falls back by itself */ }
    else if (up) ramp(B.climb, 16);
    else if (down) ramp(-B.climb, 16);
    else if (this.landTo && alt > B.ge) ramp(-Math.min(12, 3 + (alt - B.ge) * 0.9), 14);
    else if (this.pos.y - base > B.ge) ramp(Math.cos(this.t * 1.9) * 0.09, 9); // hold altitude, with a gentle bob
    else this.vy += ((hoverY - this.pos.y) * 38 - this.vy * 11.5) * Math.min(dt, 0.05);
    this.vy = clamp(this.vy, -14, 16);
    this.pos.y += this.vy * dt;
    if (this.pos.y < floor + 0.16) { this.pos.y = floor + 0.16; if (this.vy < 0) this.vy = 0; }        // never through the floor
    else if (down && this.pos.y < base + 0.3) { this.pos.y += (base + 0.3 - this.pos.y) * Math.min(1, dt * 10); this.vy = Math.max(this.vy, 0); }
    if (this.pos.y > B.ceiling) { this.pos.y = B.ceiling; if (this.vy > 0) this.vy = 0; }
    // ---- horizontal: sub-stepped so fast flight can't tunnel through a thin building; walls block below roof height
    const ex = extForce ? extForce.x : 0, ez = extForce ? extForce.z : 0;
    const mx = (this.bvel.x + ex) * dt, mz = (this.bvel.z + ez) * dt;
    const steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.3));
    let cx = this.pos.x, cz = this.pos.z, hit = false;
    for (let i = 0; i < steps; i++) { const r = this.collision.resolve(cx + mx / steps, cz + mz / steps, B.radius, this.pos.y); cx = r[0]; cz = r[1]; hit = hit || r[2]; }
    const moved = Math.hypot(cx - this.pos.x, cz - this.pos.z);
    if (hit) {
      const was = Math.hypot(this.bvel.x, this.bvel.z);
      this.bvel.x = (cx - this.pos.x) / dt - ex; this.bvel.z = (cz - this.pos.z) / dt - ez;
      this.speed = Math.min(this.speed, Math.hypot(this.bvel.x, this.bvel.z) + 2.5);
      if (was > 12 && was - Math.hypot(this.bvel.x, this.bvel.z) > 9) bus.emit('move', { k: 'crash', hard: was, x: this.pos.x, y: this.pos.y, z: this.pos.z });
    }
    this.pos.x = cx; this.pos.z = cz;
    this.floorY = floor; this.surfY = surf; this.alt = this.pos.y - floor;
    this.onGround = false; this.sitting = false;
    if (this.stun > 0) this.stun -= dt;
    // ---- auto-landing (V or B up in the air) finishes once settled
    if (this.landTo && this.alt < B.hover + 0.35 && Math.abs(this.vy) < 1.5) {
      if (!this.canStep()) { this.landTo = null; this.notice = ['Rooftop', 'Nothing to stand on right here. Move in from the edge.']; }
      else {
        const to = this.landTo; this.dismount();
        if (to === 'bike') this.setBike(true);
        this.obj.position.copy(this.pos);
        return moved / Math.max(dt, 1e-4);
      }
    }
    // ---- look
    this.obj.position.copy(this.pos);
    this.obj.rotation.y = Math.PI - this.facing; this.obj.rotation.z = 0;
    this.leaner.update(dt, this.facing, this.speed, true, this.leanG, null);
    this.leaner.a = clamp(this.leaner.a, -0.45, 0.45); this.leanG.rotation.z = this.leaner.a;
    const accel = (this.speed - prev) / Math.max(dt, 1e-3);
    this.accelS += (accel - this.accelS) * Math.min(1, dt * 4);
    const pitchT = clamp(this.accelS * 0.016 - this.vy * 0.02, -0.18, 0.18) + Math.sin(this.t * 1.7) * 0.012;
    this.pitchA += (pitchT - this.pitchA) * Math.min(1, dt * 5);
    this.leanG.rotation.x = this.pitchA;
    const sp01 = clamp(this.speed / B.boost, 0, 1), boost01 = clamp((this.speed - B.cruise - 1) / (B.boost - B.cruise - 1), 0, 1);
    const absorb = this.alt < 1.6 ? clamp(-this.vy * 0.06, 0, 0.3) : 0;
    poseBoard(this.char, { t: this.t, crouch: 0.3 + 0.4 * boost01 + Math.min(0.3, Math.abs(this.leaner.a) * 0.6) + absorb + (down ? 0.1 : 0), lean: this.leaner.a, accel: this.accelS, boost: boost01 });
    if (TR) TR.flips(this);
    if (this.waveT > 0) { this.waveT -= dt; waveArm(this.char, Math.max(0, this.waveT)); }
    animateBoard(this.board, this.t, { speed01: sp01, alt: this.pos.y - surf });
    // glow on whatever is underneath, fading with height
    const h = this.pos.y - surf, gk = clamp(1 - (h - 0.4) / 5.5, 0, 1);
    this.glow.visible = gk > 0.01;
    this.glow.position.set(0, surf - this.pos.y + 0.05, 0);
    this.glow.scale.setScalar(1.25 + h * 0.45);
    this.glow.material.opacity = gk * (0.26 + 0.06 * Math.sin(this.t * 9.3) + 0.45 * (U.uNight.value || 0)) * (0.85 + 0.3 * sp01);
    // light trails at speed, from the tail corners
    this.obj.updateMatrixWorld(true);
    this._emit[0].set(0.15, -0.04, -0.66).applyMatrix4(this.board.matrixWorld);
    this._emit[1].set(-0.15, -0.04, -0.66).applyMatrix4(this.board.matrixWorld);
    this.trail.update(dt, this._emit, clamp((this.speed - 14) / 12, 0, 1) * 0.6);
    this._last.copy(this.pos);
    return Math.hypot(moved / Math.max(dt, 1e-4), this.vy);
  }
  waveArm(t) { waveArm(this.char, t); }
  update(dt, input, camYaw, extForce) {
    this.t += dt;
    if (this.boarding) { this.foot.away = true; this.camY = undefined; return this.updateBoard(dt, input, camYaw, extForce); }
    if (input.setBoarding) input.setBoarding(false);
    if (!this.riding && this.surface && !this.surface.solid) return this.foot.update(dt, input, camYaw, extForce);
    this.foot.away = true; this.camY = undefined;
    let [ax, ay] = this.stun > 0 ? [0, 0] : input.axis(); const bars = this.steerBy && this.riding ? ax : null;
    if (this.steerBy && this.riding) { ay = this.steerBy(dt, ax, ay); ax = 0; camYaw = this.facing; }   // (over the handlebars: handlebar.js)
    const sprint = input.isSprint();
    const walk = 3.0 * this.boost, run = 7.0 * this.boost, ride = 11 * this.boost;
    let target = this.riding ? ride * (sprint ? 1.35 : 1) : sprint ? run : walk;
    const mag = Math.hypot(ax, ay);
    if (mag > 0.02) this.sitting = false;
    // camera-relative direction
    const fx = Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = Math.sin(camYaw);
    let dx = fx * ay + rx * ax, dz = fz * ay + rz * ax;
    const want = mag > 0.02 ? target * Math.min(1, mag) : 0;
    if (mag > 0.02) { const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
    // accelerate
    if (this.riding) this.bm.step(dt, this, ride, Math.min(1, mag > 0.02 ? mag : 0), mag > 0.02 ? Math.atan2(dx, -dz) : this.facing, sprint, this.stun <= 0 && input.keys.has('Space'), this.stun <= 0 && input.wasPressed('Space'), bars);   // (the bike's own rules, hop and skid and all: bike-moves.js)
    else this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), 14 * dt);
    if (mag > 0.02 && !this.riding) {
      const targetFacing = Math.atan2(dx, -dz);
      let d = targetFacing - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 10);
    }
    const mvx = Math.sin(this.facing) * this.speed, mvz = -Math.cos(this.facing) * this.speed;
    let nx = this.pos.x + (mvx + (extForce ? extForce.x : 0)) * dt;
    let nz = this.pos.z + (mvz + (extForce ? extForce.z : 0)) * dt;
    // jump / gravity
    if (input.wasPressed('Space') && this.onGround && !this.riding) { this.vy = 4.6; this.onGround = false; }
    const wasAir = !this.onGround;
    this.vy -= 12 * dt; this.pos.y += this.vy * dt;
    // indoors the floor has real heights (stairs, a mezzanine): stand on it, and stay on it walking down steps
    const solid = this.surface && this.surface.solid, fl = solid ? this.surface.height(this.pos.x, this.pos.z) : this.pos.y > 0.3 ? this.foot.floor(this.pos.x, this.pos.z, this.pos.y) : 0;   // (a bike taken out on a roof stays up there)
    const vyHit = this.vy;
    if (this.pos.y <= fl || (solid && this.onGround && this.vy <= 0 && this.pos.y - fl < 0.4)) { this.pos.y = fl; this.vy = 0; this.onGround = true; }
    else if (solid) this.onGround = false;
    // a landing bends the knees: a hop a little, a fall from a roof a lot
    if (wasAir && this.onGround && !this.riding && -vyHit > 2.5) { this.landA = Math.min(1, (-vyHit - 1.5) / 7); this.landT = 0; }
    const [cx, cz] = this.collision.resolve(nx, nz, this.riding ? 0.5 : this.radius, this.pos.y);
    const moved = Math.hypot(cx - this.pos.x, cz - this.pos.z);
    if (this.riding) this.bm.bump(dt, this, cx - this.pos.x, cz - this.pos.z, this.speed * dt);
    this.pos.x = cx; this.pos.z = cz;
    if (this.stun > 0) this.stun -= dt;
    // distance-driven step phase: stride ~1.4 m walking, ~2.2 m running
    const stride = this.speed > 3.5 ? 2.3 : 1.45;
    this.phase += moved / stride * Math.PI * 2 * (this.riding ? 0 : 1);
    this.obj.position.copy(this.pos);
    this.obj.rotation.y = Math.PI - this.facing - (this.riding ? this.bm.out : 0); // model is built facing +z; facing 0 means travelling -z (in a skid the bike points into the corner)
    // stand on the drawn ground (paths float a few cm, kerbs 15 cm, the terrain mesh folds a little); on the bike each
    // wheel finds its own height and the bike pitches as one climbs a kerb before the other
    if (this.surface && !this.surface.solid) {
      let h = 0, pitch = 0;
      if (this.riding) {
        const fx = Math.sin(this.facing) * 0.52, fz = -Math.cos(this.facing) * 0.52;
        const hf = this.surface.height(this.pos.x + fx, this.pos.z + fz), hr = this.surface.height(this.pos.x - fx, this.pos.z - fz);
        h = (hf + hr) / 2; pitch = this.onGround ? -Math.atan2(hf - hr, 1.04) : -0.07 * this.vy;   // (a hop: the front wheel first)
      } else {
        h = this.surface.stand(this.pos.x, this.pos.z, Math.sin(this.facing), -Math.cos(this.facing));
        // (standing still: at the height of the lower foot's ground; the other leg bends, below)
        if (this.speed < 0.3 && this.feet) for (let i = 0; i < 2; i++) if (this.feet[i] < h) h = Math.max(this.feet[i], h - 0.2);
      }
      this.gy = this.gy === undefined ? h : this.gy + (h - this.gy) * Math.min(1, dt * (h > this.gy ? 24 : 12));
      this.gp = (this.gp || 0) + (pitch - (this.gp || 0)) * Math.min(1, dt * 16);
      this.obj.position.y += this.gy; this.leanG.rotation.x = this.gp;
    }
    this.leaner.update(dt, this.facing, this.speed, this.riding, this.leanG, this.riding ? this.bike.userData.wheels[1] : null);
    const s01 = this.riding ? 0 : Math.min(2, this.speed / walk > 1 ? 1 + (this.speed - walk) / (run - walk) : this.speed / walk);
    if (this.riding) {
      this.ridePhase = (this.ridePhase || 0) + moved / 0.34;
      for (const w of this.bike.userData.wheels) w.rotation.x = this.ridePhase;
      this.standK = clamp((this.standK || 0) + (this.speed > 11.5 ? dt : -dt) * 4, 0, 1);
      poseRider(this.char, this.ridePhase, this.t, sm(this.standK) * (this.steerBy ? 0.2 : 1)); // lean in, standing on the pedals when sprinting (hardly, seen from their own eyes: the shoulders would be in the picture)
      this.obj.rotation.z = 0;
    } else {
      this.char.root.position.set(0, 0, 0); this.char.root.rotation.x = 0;
      // landing crouch: down in 0.07 s, back up over 0.3 s
      let land = 0;
      if (this.landA > 0 && this.onGround) {
        this.landT += dt; const u = this.landT;
        land = this.landA * (u < 0.07 ? sm(u / 0.07) : 1 - sm((u - 0.07) / 0.3));
        if (u > 0.37) this.landA = 0;
      } else if (!this.onGround) this.landA = 0;
      // the body tips into a sprint start and leans back pulling up from a run
      const acc = (this.speed - (this._spd0 ?? this.speed)) / Math.max(dt, 1e-3); this._spd0 = this.speed;
      const leanT = !this.onGround || this.sitting ? 0 : acc > 4 ? 0.09 : acc < -4 && this.speed > 1.2 ? -0.13 : 0;
      this.leanB = (this.leanB || 0) + (leanT - (this.leanB || 0)) * Math.min(1, dt * (leanT ? 9 : 5));
      this.char.pose(this.phase, s01, this.t, this.onGround ? 0 : 1, this.sitting ? 1 : 0, land, this.leanB);
      if (this.waveT > 0) { this.waveT -= dt; waveArm(this.char, Math.max(0, this.waveT)); }
      // shoes on top of what is drawn, whichever side of a path's edge they are (footing.js)
      if (this.surface && !this.surface.solid) plantFeet(this.char, footDims(this.char), this.surface, this.feet || (this.feet = new Float32Array(2)));
    }
    return moved / Math.max(dt, 1e-4);
  }
}
