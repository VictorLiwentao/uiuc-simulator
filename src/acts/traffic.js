// Campus life: students walking the sidewalks, bikes and scooters, cars and MTD-style buses on the streets.
// Agents follow the real OSM polylines and hop to connected ones at their ends. Instanced, near the player only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from '../env.js';

function colored(g, hex, leg = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.attributes.position.count;
  const a = new Float32Array(n * 3), l = new Float32Array(n);
  for (let i = 0; i < n; i++) { a.set([c.r, c.g, c.b], i * 3); l[i] = leg; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aLeg', new THREE.BufferAttribute(l, 1));
  return g;
}
// A pedestrian with legs tagged for vertex-shader walking. Colours come from instanceColor (shirt) + vertex colours.
function pedGeo() {
  const parts = [
    colored(new THREE.CapsuleGeometry(0.16, 0.42, 3, 8).scale(1.1, 1, 0.7).translate(0, 1.22, 0), '#ffffff'), // torso (tinted)
    colored(new THREE.SphereGeometry(0.11, 10, 8).translate(0, 1.66, 0), '#d9a982'),
    colored(new THREE.SphereGeometry(0.115, 10, 6, 0, Math.PI * 2, 0, 1.4).translate(0, 1.69, -0.01), '#2b1f17'),
    colored(new THREE.BoxGeometry(0.28, 0.34, 0.14).translate(0, 1.25, -0.17), '#2a3550'),
  ];
  for (const s of [-1, 1]) {
    parts.push(colored(new THREE.CapsuleGeometry(0.065, 0.62, 3, 6).translate(0.09 * s, 0.5, 0), '#2e3a52', s));
    parts.push(colored(new THREE.BoxGeometry(0.1, 0.07, 0.22).translate(0.09 * s, 0.04, 0.04), '#e8e4dc', s));
    parts.push(colored(new THREE.CapsuleGeometry(0.05, 0.42, 3, 6).translate(0.23 * s, 1.15, 0), '#ffffff', 2 * s));
  }
  return mergeGeometries(parts);
}
function bikeGeo() {
  const parts = [];
  for (const z of [-0.5, 0.5]) parts.push(colored(new THREE.TorusGeometry(0.32, 0.03, 6, 16).rotateY(Math.PI / 2).translate(0, 0.33, z), '#151515'));
  parts.push(colored(new THREE.BoxGeometry(0.05, 0.05, 1.0).rotateX(-0.25).translate(0, 0.62, 0), '#ffffff'));
  parts.push(colored(new THREE.BoxGeometry(0.5, 0.03, 0.03).translate(0, 0.98, 0.42), '#222222'));
  // rider
  parts.push(colored(new THREE.CapsuleGeometry(0.16, 0.38, 3, 8).scale(1.1, 1, 0.7).rotateX(0.35).translate(0, 1.22, 0.05), '#ffffff'));
  parts.push(colored(new THREE.SphereGeometry(0.11, 10, 8).translate(0, 1.62, 0.22), '#d9a982'));
  parts.push(colored(new THREE.SphereGeometry(0.125, 10, 6, 0, Math.PI * 2, 0, 1.5).translate(0, 1.66, 0.21), '#ff5f05'));
  for (const s of [-1, 1]) { parts.push(colored(new THREE.CapsuleGeometry(0.06, 0.5, 3, 6).rotateX(0.9).translate(0.1 * s, 0.75, 0.05), '#2e3a52', s)); parts.push(colored(new THREE.CapsuleGeometry(0.045, 0.45, 3, 6).rotateX(1.1).translate(0.22 * s, 1.2, 0.3), '#ffffff')); }
  return mergeGeometries(parts);
}
function carGeo() {
  return mergeGeometries([
    colored(new THREE.BoxGeometry(1.8, 0.7, 4.4).translate(0, 0.65, 0), '#ffffff'),
    colored(new THREE.BoxGeometry(1.6, 0.55, 2.3).translate(0, 1.27, -0.2), '#ffffff'),
    colored(new THREE.BoxGeometry(1.62, 0.42, 2.0).translate(0, 1.27, -0.2), '#1d2329'),
    ...[[-0.8, 1.4], [0.8, 1.4], [-0.8, -1.4], [0.8, -1.4]].map(([x, z]) => colored(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12).rotateZ(Math.PI / 2).translate(x, 0.33, z), '#141414')),
    colored(new THREE.BoxGeometry(1.5, 0.12, 0.05).translate(0, 0.7, 2.21), '#fff3d6'),
    colored(new THREE.BoxGeometry(1.5, 0.12, 0.05).translate(0, 0.75, -2.21), '#b01818'),
  ]);
}
function busGeo() {
  return mergeGeometries([
    colored(new THREE.BoxGeometry(2.55, 2.6, 12).translate(0, 1.65, 0), '#f2f2ee'),
    colored(new THREE.BoxGeometry(2.57, 0.9, 10.6).translate(0, 2.2, 0.3), '#1b2228'),
    colored(new THREE.BoxGeometry(2.4, 1.3, 0.06).translate(0, 2.0, 6.01), '#1b2228'),
    colored(new THREE.BoxGeometry(2.58, 0.28, 12.02).translate(0, 1.15, 0), '#13294b'),
    colored(new THREE.BoxGeometry(2.0, 0.3, 0.07).translate(0, 3.05, 6.02), '#ffb000'),
    ...[[-1.15, 3.8], [1.15, 3.8], [-1.15, -3.6], [1.15, -3.6]].map(([x, z]) => colored(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2).translate(x, 0.5, z), '#141414')),
  ]);
}

function agentMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 });
  fogify(m, (shader) => {
    shader.uniforms.uTime = U.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLeg; attribute float aPhase; uniform float uTime;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          // instance colour tints only white parts (shirts, car bodies)
          vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, step(0.97, color.r) * step(0.97, color.g) * step(0.97, color.b));
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (abs(aLeg) > 0.5) {
          float side = sign(aLeg);
          float sw = sin(aPhase) * side * (abs(aLeg) > 1.5 ? -0.5 : 0.55);
          float pivot = abs(aLeg) > 1.5 ? 1.4 : 0.85;
          float yy = transformed.y - pivot;
          float c = cos(sw), s = sin(sw);
          float zz = transformed.z;
          transformed.z = zz * c - yy * s;
          transformed.y = pivot + yy * c + zz * s;
        }`);
  });
  return m;
}

const SHIRTS = ['#ff5f05', '#13294b', '#e8e2d6', '#3f6b4b', '#8a2b33', '#5c6470', '#c9a35c', '#2f4f7a', '#f0c8a0', '#222428'];
const CARS = ['#e8e8e6', '#1c1e22', '#8c949c', '#7a1a1e', '#1f3c66', '#c9c3b5', '#2e4d3a', '#b0b4b8'];

export class Traffic {
  constructor(game, acts) {
    this.g = game; this.acts = acts;
    const W = game.world;
    this.lines = W.roads.map(([cls, w, flat]) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i] / 10, flat[i + 1] / 10]); const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { cls, w: w / 10, p, L, len: L[L.length - 1] }; });
    // endpoints → lines for continuation; spatial grid of line ids by class group
    this.ends = new Map(); this.grid = new Map(); const C = 80;
    const ek = (p) => Math.round(p[0]) + ',' + Math.round(p[1]);
    const key3 = (p) => Math.round(p[0] / 3) + ',' + Math.round(p[1] / 3);
    this.lines.forEach((l, i) => {
      for (const e of [l.p[0], l.p[l.p.length - 1]]) { const k = key3(e); let a = this.ends.get(k); if (!a) this.ends.set(k, a = []); a.push(i); }
      // node-level junctions too (OSM ways share nodes mid-line)
      const g = Math.floor(l.p[0][0] / C) + ',' + Math.floor(l.p[0][1] / C); let a = this.grid.get(g); if (!a) this.grid.set(g, a = []); a.push(i);
    });
    this.key3 = key3; this.C = C;
    this.mat = agentMaterial();
    const make = (geo, cap, shadow) => {
      const ph = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); geo.setAttribute('aPhase', ph);
      const m = new THREE.InstancedMesh(geo, this.mat, cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; game.scene.add(m); return { m, ph, cap, agents: [] };
    };
    const q = game.quality.props;
    this.kinds = {
      ped: { ...make(pedGeo(), 160, true), cls: [3, 4, 6, 8], speed: [1.1, 1.6], n: Math.round(120 * q), radius: 220, offset: 0.5 },
      bike: { ...make(bikeGeo(), 50, true), cls: [5, 4, 1, 3], speed: [4.5, 6.5], n: Math.round(26 * q), radius: 260, offset: 0.6 },
      car: { ...make(carGeo(), 60, true), cls: [0, 1], speed: [8, 12], n: Math.round(36 * q), radius: 420, offset: 1.0 },
      bus: { ...make(busGeo(), 10, true), cls: [0], speed: [7, 9], n: Math.max(2, Math.round(6 * q)), radius: 600, offset: 1.0 },
    };
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.boost = 0;
  }
  pickLine(kind, near, minD = 40) {
    const K = this.kinds[kind]; const C = this.C;
    for (let tries = 0; tries < 30; tries++) {
      const a = Math.random() * 6.28, r = minD + Math.random() * (K.radius - minD);
      const x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r;
      const ids = this.grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!ids) continue;
      const cand = ids.filter(i => K.cls.includes(this.lines[i].cls) && this.lines[i].len > 15);
      if (!cand.length) continue;
      return cand[Math.floor(Math.random() * cand.length)];
    }
    return -1;
  }
  spawn(kind, near, minD) {
    const li = this.pickLine(kind, near, minD); if (li < 0) return null;
    const K = this.kinds[kind], L = this.lines[li];
    const shirt = kind === 'car' ? CARS[Math.floor(Math.random() * CARS.length)] : kind === 'bus' ? '#f2f2ee' : SHIRTS[Math.floor(Math.random() * SHIRTS.length)];
    return { kind, li, s: Math.random() * L.len, dir: Math.random() < 0.5 ? 1 : -1, v: K.speed[0] + Math.random() * (K.speed[1] - K.speed[0]), phase: Math.random() * 6, col: new THREE.Color(shirt), lane: (Math.random() - 0.5) * 0.8, x: 0, z: 0, yaw: 0, stop: 0 };
  }
  posOn(a) {
    const L = this.lines[a.li]; const s = Math.max(0, Math.min(L.len, a.s));
    let i = 1; while (i < L.L.length - 1 && L.L[i] < s) i++;
    const t = (s - L.L[i - 1]) / Math.max(1e-6, L.L[i] - L.L[i - 1]);
    const p0 = L.p[i - 1], p1 = L.p[i];
    const dx = (p1[0] - p0[0]) * a.dir, dz = (p1[1] - p0[1]) * a.dir; const d = Math.hypot(dx, dz) || 1;
    const K = this.kinds[a.kind];
    // keep right: offset to the right of travel direction
    const side = a.kind === 'ped' ? a.lane * L.w * 0.4 : (L.w * 0.25 + 0.0) * (a.kind === 'bike' && L.cls >= 3 ? 0.5 : 1);
    const rx = -dz / d, rz = dx / d;
    a.x = p0[0] + (p1[0] - p0[0]) * t - rx * side; a.z = p0[1] + (p1[1] - p0[1]) * t - rz * side;
    a.yaw = Math.atan2(dx, dz);
  }
  advance(a, dt) {
    const L = this.lines[a.li];
    a.s += a.v * dt * a.dir * (a.stop > 0 ? 0 : 1);
    if (a.s < 0 || a.s > L.len) {
      const endP = a.s < 0 ? L.p[0] : L.p[L.p.length - 1];
      const cands = (this.ends.get(this.key3(endP)) || []).filter(i => i !== a.li && this.kinds[a.kind].cls.includes(this.lines[i].cls));
      if (cands.length) {
        const ni = cands[Math.floor(Math.random() * cands.length)], N = this.lines[ni];
        const d0 = Math.hypot(N.p[0][0] - endP[0], N.p[0][1] - endP[1]);
        a.li = ni; if (d0 < 4) { a.dir = 1; a.s = 0; } else { a.dir = -1; a.s = N.len; }
      } else { a.dir *= -1; a.s = Math.max(0, Math.min(L.len, a.s)); }
    }
  }
  update(dt) {
    const P = this.g.player.pos, low = !(this.g.player.boarding && P.y > 1.5); // traffic ignores you flying overhead
    for (const [kind, K] of Object.entries(this.kinds)) {
      const want = Math.min(K.cap, K.n + (kind === 'bike' ? this.boost * 20 : kind === 'bus' ? this.boost * 2 : 0));
      // recycle far agents
      K.agents = K.agents.filter(a => Math.hypot(a.x - P.x, a.z - P.z) < K.radius * 1.25);
      let guard = 0;
      while (K.agents.length < want && guard++ < 6) { const a = this.spawn(kind, P, K.agents.length < 3 ? 15 : 60); if (a) { this.posOn(a); K.agents.push(a); } }
      let i = 0;
      for (const a of K.agents) {
        // vehicles brake for the player
        const dpx = P.x - a.x, dpz = P.z - a.z, dp = Math.hypot(dpx, dpz);
        const ahead = (dpx * Math.sin(a.yaw) + dpz * Math.cos(a.yaw));
        a.stop = low && (kind === 'car' || kind === 'bus') && dp < 9 && ahead > 0 && ahead < 9 ? 0.5 : Math.max(0, a.stop - dt);
        if (kind === 'car' || kind === 'bus') {
          const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
          if (this.g.street && this.g.street.redAt && this.g.street.redAt(a.x, a.z, fx, fz)) a.stop = Math.max(a.stop, 0.1); // red light
          // keep a gap behind the vehicle ahead in the same lane
          for (const K2 of [this.kinds.car, this.kinds.bus]) for (const b of K2.agents) {
            if (b === a) continue; const dx = b.x - a.x, dz = b.z - a.z, fwd = dx * fx + dz * fz;
            if (fwd > 0 && fwd < (kind === 'bus' || b.kind === 'bus' ? 13 : 7.5) && Math.abs(dx * fz - dz * fx) < 1.6 && (fx * Math.sin(b.yaw) + fz * Math.cos(b.yaw)) > 0.7) { a.stop = Math.max(a.stop, 0.1); break; }
          }
        }
        this.advance(a, dt); this.posOn(a);
        a.phase += a.v * dt * (kind === 'ped' ? 4.2 : 0) * (a.stop > 0 ? 0 : 1);
        if (low && dp < (kind === 'ped' ? 0.6 : kind === 'bike' ? 1.0 : kind === 'car' ? 2.2 : 3.2) && a.stop <= 0 && kind !== 'ped') this.acts.hitBy(kind, a);
        this.o.position.set(a.x, 0, a.z); this.o.rotation.set(0, a.yaw, 0); this.o.updateMatrix();
        K.m.setMatrixAt(i, this.o.matrix); K.m.setColorAt(i, a.col); K.ph.setX(i, a.phase);
        i++;
      }
      K.m.count = i; K.m.instanceMatrix.needsUpdate = true; if (K.m.instanceColor) K.m.instanceColor.needsUpdate = true; K.ph.needsUpdate = true;
    }
  }
}
