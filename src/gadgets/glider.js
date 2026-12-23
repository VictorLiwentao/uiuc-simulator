// Gliding gear.
//   Wings: the Illini Suit's glide panels: ribbed navy cloth with an orange edge, stretched from each arm to the side of
//     the body and the leg when you glide with nothing in reach to swing from. Laid between the body's joints every frame
//     so they follow the pose, and filled by the air.
//   Canopy: the cannon's paraglider: a ram-air wing of eleven cells (navy tips and centre, Illini orange, white
//     accents) on fine lines to the pilot's hands. It bursts open with an overshoot, banks into turns and folds away
//     on landing. Used for the last stretch of a cannon trip, or opened yourself in a free-aimed shot.
import * as THREE from 'three';
import { fogify } from '../env.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const back = (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

// one wing panel: u from the body (0) to the arm (1), v from the armpit (0) out to the trailing edge (1)
const WU = 9, WV = 9;
function wingTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const e = c.getContext('2d');
  e.fillStyle = '#14234a'; e.fillRect(0, 0, N, N);
  const w = (v) => (1 - v) * N;                                  // (v runs up the picture)
  e.fillStyle = '#ff6a10'; e.beginPath(); e.moveTo(0, w(0.80)); e.quadraticCurveTo(N / 2, w(0.70), N, w(0.80)); e.lineTo(N, 0); e.lineTo(0, 0); e.closePath(); e.fill();
  e.strokeStyle = '#f4ead8'; e.lineWidth = 5; e.beginPath(); e.moveTo(0, w(0.79)); e.quadraticCurveTo(N / 2, w(0.69), N, w(0.79)); e.stroke();
  e.strokeStyle = 'rgba(6,11,28,0.85)'; e.lineWidth = 4; for (const u of [0.25, 0.5, 0.75]) { e.beginPath(); e.moveTo(u * N, N); e.lineTo(u * N, 0); e.stroke(); }   // the ribs
  e.fillStyle = '#0c1733'; e.fillRect(0, 0, N, 7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class Wings {
  constructor(scene) {
    const n = 2 * WU * WV; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3);
    const uv = [], idx = [];
    for (let s = 0; s < 2; s++) for (let j = 0; j < WV; j++) for (let i = 0; i < WU; i++) {
      uv.push(i / (WU - 1), j / (WV - 1)); if (i === WU - 1 || j === WV - 1) continue;
      const a = s * WU * WV + j * WU + i; idx.push(a, a + 1, a + WU, a + 1, a + WU + 1, a + WU);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.tex = wingTexture();
    this.mat = fogify(new THREE.MeshStandardMaterial({ map: this.tex, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.02, emissive: '#000000', emissiveMap: this.tex }));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.castShadow = true; this.mesh.name = 'suit-wings';
    scene.add(this.mesh);
    this.k = 0; this.want = 0; this.t = 0;
    this.pt = Array.from({ length: 7 }, () => new THREE.Vector3());   // armpit, elbow, wrist, hip, knee, ankle, up
  }
  set boosted(b) { this.mat.emissive.set(b ? '#ff7a30' : '#000000'); this.mat.emissiveIntensity = b ? 0.8 : 0; }
  open() { this.want = 1; }
  close() { this.want = 0; }
  // the step from one point of the grid to another (held to its edges)
  diff(o, x1, y1, x0, y0, out) {
    const P = this.P, a = o + (Math.min(WV - 1, y1) * WU + Math.min(WU - 1, x1)) * 3, b = o + (Math.max(0, y0) * WU + Math.max(0, x0)) * 3;
    return out.set(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
  }
  // a point part-way along armpit -> b -> c
  along(a, b, c, v, out) { return v < 0.5 ? out.lerpVectors(a, b, v * 2) : out.lerpVectors(b, c, v * 2 - 1); }
  update(dt, char, poser) {
    this.k += (this.want - this.k) * Math.min(1, dt * (this.want ? 9 : 12)); this.t += dt;
    if (this.k < 0.02 || !char) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const { P, N, k, t } = this, [A, E, W, H, K, F, UP] = this.pt;
    for (let q = 0; q < 2; q++) {
      const a = char.arms[q], leg = char.legs[Math.sign(char.legs[0].s) === Math.sign(a.s) ? 0 : 1], s = a.s, o = q * WU * WV * 3;
      a.sh.updateWorldMatrix(true, true); leg.hip.updateWorldMatrix(true, true);
      A.set(-s * 0.035, -0.075, -0.01).applyMatrix4(a.sh.matrixWorld); E.set(0, 0, -0.02).applyMatrix4(a.el.matrixWorld); W.set(0, -a.fore * 0.86, -0.01).applyMatrix4(a.el.matrixWorld);
      H.set(s * 0.055, 0.02, -0.02).applyMatrix4(leg.hip.matrixWorld); K.set(s * 0.045, 0, -0.01).applyMatrix4(leg.knee.matrixWorld); F.set(s * 0.03, 0.10, -0.02).applyMatrix4(leg.foot.matrixWorld);
      UP.set(0, 0, -1).transformDirection(char.chest.matrixWorld);   // out of the back: where the air pushes the cloth
      for (let j = 0; j < WV; j++) for (let i = 0; i < WU; i++) {
        const u = i / (WU - 1), v0 = j / (WV - 1), bow = Math.sin(Math.PI * u), v = v0 * (1 - 0.30 * bow);
        this.along(A, H, _c.lerpVectors(K, F, 0.35), v, _a);          // the body's side
        this.along(A, E, W, v, _b);                                   // the arm's
        _a.lerp(_b, u * k + (1 - k) * u * 0.12);                      // (folded: lies along the body)
        _a.addScaledVector(UP, bow * v0 * k * (0.075 + 0.014 * Math.sin(t * 17 + v0 * 6 + u * 3) * v0));
        _a.toArray(P, o + (j * WU + i) * 3);
      }
      for (let j = 0; j < WV; j++) for (let i = 0; i < WU; i++) {   // normals from the neighbours
        this.diff(o, i + 1, j, i - 1, j, _b); if (j === 0) this.diff(o, i, 2, i, 0, _d); else this.diff(o, i, j + 1, i, j - 1, _d);
        _a.crossVectors(_b, _d); if (_a.lengthSq() < 1e-12) _a.copy(UP); _a.normalize().toArray(N, o + (j * WU + i) * 3);
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    void poser;
  }
  hide() { this.k = this.want = 0; this.mesh.visible = false; }
}

// ---------------------------------------------------------------------------------------------------------- canopy
const NC = 11, SUB = 3, NS = NC * SUB + 1, NCH = 9, R = 3.3, TH = 1.15, TOP = 4.7;
function buildCanopy() {
  const yc = TOP - R;
  const pos = [], col = [], idx = [];
  const N = new THREE.Color('#13294b'), O = new THREE.Color('#ff5f05'), W = new THREE.Color('#f4ead8');
  const pattern = [N, O, W, O, O, N, O, O, W, O, N];
  const thick = (u) => 0.3 * Math.sin(Math.PI * Math.pow(u, 0.55)) * (1 - 0.35 * u);
  for (const side of [1, -1]) {   // top then bottom surface
    const base = pos.length / 3;
    for (let i = 0; i < NS; i++) {
      const th = -TH + 2 * TH * i / (NS - 1), nx = Math.sin(th), ny = Math.cos(th);
      const cell = Math.min(NC - 1, Math.floor(i / SUB)), seam = i % SUB === 0;
      const c = pattern[cell].clone().multiplyScalar(seam ? 0.8 : side < 0 ? 0.82 : 1);
      for (let j = 0; j < NCH; j++) {
        const u = j / (NCH - 1), z = 1.05 - 2.0 * u, t = thick(u) * side * 0.5;
        pos.push(R * nx + nx * t, yc + R * ny + ny * t, z); col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NCH - 1; j++) {
      const a = base + i * NCH + j, b = a + NCH;
      if (side > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // line attachment points on the bottom surface: every seam, two rows along the chord
  const att = [];
  for (let i = 0; i < NS; i += SUB) for (const u of [0.18, 0.58]) {
    const th = -TH + 2 * TH * i / (NS - 1), nx = Math.sin(th), ny = Math.cos(th), t = -thick(u) * 0.5;
    att.push(new THREE.Vector3(R * nx + nx * t, yc + R * ny + ny * t, 1.05 - 2.0 * u));
  }
  return { g, att };
}

export class Canopy {
  constructor(scene) {
    const { g, att } = buildCanopy();
    this.att = att;
    this.group = new THREE.Group(); this.group.visible = false; this.group.name = 'paraglider'; scene.add(this.group);
    this.wing = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 })));
    this.wing.castShadow = true; this.group.add(this.wing);
    this.lineP = new Float32Array(att.length * 2 * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(this.lineP, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#e9e3d6', transparent: true, opacity: 0.6 }));
    this.lines.frustumCulled = false; this.lines.visible = false; scene.add(this.lines);
    this.state = 'off'; this.t = 0; this.bank = 0; this.pitch = 0;
  }
  get on() { return this.state === 'open' || this.state === 'opening'; }
  open() { if (this.on) return; this.state = 'opening'; this.t = 0; this.group.visible = this.lines.visible = true; }
  close() { if (!this.on) return; this.state = 'closing'; this.t = 0; }
  hide() { this.state = 'off'; this.group.visible = this.lines.visible = false; }
  // com: the pilot; facing: heading; turn: -1..1 (banks the wing); hands: [world, world]
  update(dt, com, facing, turn, hands) {
    if (this.state === 'off') return;
    this.t += dt;
    let sx = 1, sy = 1, lift = 0, fade = 1;
    if (this.state === 'opening') { const u = clamp(this.t / 0.5, 0, 1); sx = 0.12 + 0.88 * back(u); sy = 0.35 + 0.65 * back(Math.min(1, u * 1.3)); lift = -1.6 * (1 - u); if (u >= 1) this.state = 'open'; }
    else if (this.state === 'closing') { const u = clamp(this.t / 0.45, 0, 1); sx = 1 - 0.8 * u; sy = 1 - 0.75 * u; lift = -2.2 * u * u; fade = 1 - u; if (u >= 1) { this.hide(); return; } }
    this.bank += (turn * 0.42 - this.bank) * Math.min(1, dt * 3);
    this.pitch = 0.05 * Math.sin(this.t * 1.3);
    const G = this.group;
    G.position.set(com.x, com.y + 0.35 + lift, com.z);
    _e.set(this.pitch, Math.PI - facing, this.bank, 'YXZ'); G.quaternion.setFromEuler(_e);
    G.scale.set(sx, sy, 1);
    this.lines.material.opacity = 0.6 * fade;
    G.updateMatrixWorld(true);
    const L = this.lineP;
    this.att.forEach((p, i) => {
      const w = _a.copy(p).applyMatrix4(G.matrixWorld);
      const h = hands && hands.length > 1 ? (w.distanceToSquared(hands[0]) < w.distanceToSquared(hands[1]) ? hands[0] : hands[1]) : _b.copy(com).setY(com.y + 0.6);
      w.toArray(L, i * 6); h.toArray(L, i * 6 + 3);
    });
    this.lines.geometry.attributes.position.needsUpdate = true;
  }
}
