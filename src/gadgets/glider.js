// Gliding gear.
//   Wings: the Illini Suit's glide panels: orange-and-navy membranes that open between each wrist and hip when you
//     glide with nothing in reach to swing from. Rebuilt from the body's joints every frame so they follow the pose.
//   Canopy: the cannon's paraglider: a ram-air wing of eleven cells (navy tips and centre, Illini orange, white
//     accents) on fine lines to the pilot's hands. It bursts open with an overshoot, banks into turns and folds away
//     on landing. Used for the last stretch of a cannon trip, or opened yourself in a free-aimed shot.
import * as THREE from 'three';
import { fogify } from '../env.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const back = (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

export class Wings {
  constructor(scene) {
    // per side: shoulder, wrist, sagging mid, hip, knee -> 3 triangles
    this.P = new Float32Array(2 * 5 * 3); this.C = new Float32Array(2 * 5 * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.C, 3));
    const idx = []; for (let s = 0; s < 2; s++) { const o = s * 5; idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4); }
    g.setIndex(idx);
    const orange = new THREE.Color('#ff6a10'), navy = new THREE.Color('#1a2c58');
    for (let s = 0; s < 2; s++) [navy, orange, orange, navy, navy].forEach((c, i) => c.toArray(this.C, (s * 5 + i) * 3));
    this.mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.94, emissive: '#000000' }));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.castShadow = true; this.mesh.name = 'suit-wings';
    scene.add(this.mesh);
    this.k = 0; this.want = 0;
  }
  set boosted(b) { this.mat.emissive.set(b ? '#ff5a00' : '#000000'); this.mat.emissiveIntensity = b ? 0.55 : 0; }
  open() { this.want = 1; }
  close() { this.want = 0; }
  update(dt, char, poser) {
    this.k += (this.want - this.k) * Math.min(1, dt * (this.want ? 9 : 12));
    if (this.k < 0.02 || !char) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const P = this.P;
    char.arms.forEach((a, i) => {
      const s = a.s > 0 ? 0 : 1, o = s * 5 * 3;
      const leg = char.legs.find(l => Math.sign(l.s) === Math.sign(a.s)) || char.legs[s];
      const sh = a.sh.getWorldPosition(_a), hip = leg.hip.getWorldPosition(_b), knee = leg.knee.getWorldPosition(_c);
      const wr = poser.hand(i, _d);
      // folded: the wrist point sits down by the hip
      wr.lerp(_c.copy(sh).lerp(hip, 0.6), 1 - this.k);
      knee.copy(leg.knee.getWorldPosition(new THREE.Vector3())).lerp(hip, 1 - this.k);
      const mid = new THREE.Vector3().copy(wr).lerp(knee, 0.5).lerp(_a.clone().lerp(hip, 0.5), 0.16);
      sh.toArray(P, o); wr.toArray(P, o + 3); mid.toArray(P, o + 6); hip.toArray(P, o + 9); knee.toArray(P, o + 12);
    });
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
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
