// World features that activities hang off: Morrow Plots corn, Japan House koi, the Eternal Flame, the frisbee,
// the passing-period rings, and confetti caps for the Alma Mater photo.
import * as THREE from 'three';
import { U, fogify } from '../env.js';
import { Collision } from '../collision.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ringOf = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
function bbox(poly) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; }

// ------------------------------------------------------------------------------------------- corn
function cornTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const g = cv.getContext('2d');
  g.clearRect(0, 0, 128, 512);
  // stalk
  g.fillStyle = '#b39a5a'; g.fillRect(60, 40, 8, 472);
  // drying late-September leaves: gold/tan with a few green
  for (let i = 0; i < 16; i++) {
    const y = 470 - i * 27, s = i % 2 ? 1 : -1, len = 50 + Math.random() * 20;
    g.strokeStyle = Math.random() < 0.25 ? '#8c9a4a' : (Math.random() < 0.5 ? '#c8ae6a' : '#b5975a'); g.lineWidth = 7;
    g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.6, y - 30, 64 + s * len, y + 10 + Math.random() * 20); g.stroke();
  }
  // tassel and ear
  g.strokeStyle = '#d8c28a'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(64, 45); g.lineTo(50 + i * 5, 5 + Math.random() * 10); g.stroke(); }
  g.fillStyle = '#c9a65c'; g.beginPath(); g.ellipse(76, 260, 9, 30, 0.3, 0, 6.28); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildCorn(game) {
  const p = game.world.places.find(q => q.n === 'Morrow Plots'); if (!p || !p.poly) return null;
  const poly = ringOf(p.poly);
  const inner = poly; const b = bbox(inner);
  const pts = [];
  // rows run north-south, 0.76 m apart; plants every 0.3 m (thinned for the budget)
  for (let x = b.x0 + 0.5; x < b.x1; x += 0.76) for (let z = b.z0 + 0.4; z < b.z1; z += 0.42) {
    const jx = x + (Math.random() - 0.5) * 0.08, jz = z + (Math.random() - 0.5) * 0.15;
    if (Collision.pip(jx, jz, inner)) pts.push([jx, jz]);
  }
  const plane = new THREE.PlaneGeometry(0.9, 2.5, 1, 3); plane.translate(0, 1.25, 0);
  const cross = plane.clone().rotateY(Math.PI / 2);
  const geo = new THREE.BufferGeometry();
  const merged = [plane, cross].map(g => g.toNonIndexed());
  const pos = new Float32Array(merged.reduce((a, g) => a + g.attributes.position.array.length, 0)); let o = 0; for (const g of merged) { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; }
  const uv = new Float32Array(merged.reduce((a, g) => a + g.attributes.uv.array.length, 0)); o = 0; for (const g of merged) { uv.set(g.attributes.uv.array, o); o += g.attributes.uv.array.length; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  const mat = fogify(new THREE.MeshStandardMaterial({ map: cornTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), (shader) => {
    shader.uniforms.uTime = U.uTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float h = position.y / 2.5;
        transformed.x += sin(uTime * 1.7 + ip.x * 0.4 + ip.z * 0.3) * 0.06 * h * h;
        #endif`);
  });
  const m = new THREE.InstancedMesh(geo, mat, pts.length);
  const ob = new THREE.Object3D();
  pts.forEach(([x, z], i) => { ob.position.set(x, 0, z); ob.rotation.y = Math.random() * 6.28; ob.scale.set(1, 0.85 + Math.random() * 0.3, 1); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); });
  m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'corn';
  game.scene.add(m);
  // low rail fence and a historic marker on the outline
  const fenceM = fogify(new THREE.MeshStandardMaterial({ color: '#2a2b2d', roughness: 0.6, metalness: 0.5 }));
  const parts = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], c = poly[(i + 1) % poly.length]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]); const ang = Math.atan2(c[0] - a[0], c[1] - a[1]);
    const rail = new THREE.BoxGeometry(0.04, 0.04, L).rotateY(ang); rail.translate((a[0] + c[0]) / 2, 0.75, (a[1] + c[1]) / 2); parts.push(rail);
    for (let s = 0; s < L; s += 3) { const post = new THREE.BoxGeometry(0.06, 0.8, 0.06); post.translate(a[0] + (c[0] - a[0]) * s / L, 0.4, a[1] + (c[1] - a[1]) * s / L); parts.push(post); }
  }
  const fence = new THREE.Mesh(mergeGeometries(parts.map(g => g.toNonIndexed())), fenceM); fence.castShadow = true; fence.name = 'morrow-fence';
  game.scene.add(fence);
  return { poly, mesh: m };
}

// ------------------------------------------------------------------------------------------- koi
export function buildKoi(game) {
  const jh = game.world.places.find(q => q.n === 'Japan House'); if (!jh) return null;
  const cx = jh.c[0] / 10, cz = jh.c[1] / 10;
  let pond = null, bd = 160;
  for (const [cls, f] of game.world.areas) {
    if (cls !== 'water') continue; const r = ringOf(f); const b = bbox(r); const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
    const d = Math.hypot(mx - cx, mz - cz); if (d < bd) { bd = d; pond = r; }
  }
  if (!pond) return null;
  const b = bbox(pond);
  const fishGeo = new THREE.SphereGeometry(0.12, 8, 6).scale(0.55, 0.4, 1.6);
  const tail = new THREE.ConeGeometry(0.08, 0.16, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.24);
  const geo = (() => { const a = fishGeo.toNonIndexed(), t = tail.toNonIndexed(); const g = new THREE.BufferGeometry(); const p = new Float32Array(a.attributes.position.array.length + t.attributes.position.array.length); p.set(a.attributes.position.array); p.set(t.attributes.position.array, a.attributes.position.array.length); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();
  const mat = fogify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  const N = 22; const m = new THREE.InstancedMesh(geo, mat, N);
  const cols = ['#ff6a1a', '#f4f0e8', '#ffb347', '#e8442a', '#f9e9c8'];
  const fish = [];
  for (let i = 0; i < N; i++) {
    let x, z, k = 0; do { x = b.x0 + Math.random() * (b.x1 - b.x0); z = b.z0 + Math.random() * (b.z1 - b.z0); } while (!Collision.pip(x, z, pond) && k++ < 50);
    fish.push({ x, z, a: Math.random() * 6.28, v: 0.4 + Math.random() * 0.4, t: Math.random() * 10 });
    m.setColorAt(i, new THREE.Color(cols[i % cols.length]));
  }
  m.name = 'koi'; game.scene.add(m);
  const o = new THREE.Object3D();
  return {
    pond, mesh: m, food: null,
    feed(x, z) { this.food = { x, z, t: 8 }; },
    update(dt, t) {
      for (let i = 0; i < N; i++) {
        const f = fish[i];
        let tx, tz;
        if (this.food) { tx = this.food.x; tz = this.food.z; }
        else { f.t += dt; if (f.t > 3) { f.t = 0; f.a += (Math.random() - 0.5) * 2; } tx = f.x + Math.sin(f.a) * 2; tz = f.z + Math.cos(f.a) * 2; }
        const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz) || 1;
        const want = Math.atan2(dx, dz); let da = want - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); f.a += da * Math.min(1, dt * 2);
        const sp = this.food ? 1.2 : f.v;
        const nx = f.x + Math.sin(f.a) * sp * dt, nz = f.z + Math.cos(f.a) * sp * dt;
        if (Collision.pip(nx, nz, pond) && (d > 0.5 || !this.food)) { f.x = nx; f.z = nz; } else if (!Collision.pip(nx, nz, pond)) f.a += Math.PI * 0.7;
        o.position.set(f.x, 0.0, f.z); o.rotation.set(0, f.a + Math.sin(t * 6 + i) * 0.15, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      if (this.food) { this.food.t -= dt; if (this.food.t <= 0) this.food = null; }
    },
  };
}

// ------------------------------------------------------------------------------------------- eternal flame
export function buildFlame(game) {
  const p = game.world.places.find(q => q.n === 'Eternal Flame'); if (!p) return null;
  const x = p.c[0] / 10, z = p.c[1] / 10;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.name = 'eternal-flame';
  const stone = fogify(new THREE.MeshStandardMaterial({ color: '#cfc4ab', roughness: 0.85 }));
  const bronze = fogify(new THREE.MeshStandardMaterial({ color: '#7a5a34', roughness: 0.35, metalness: 0.85, emissive: new THREE.Color('#ff8a2a'), emissiveIntensity: 0.15 }));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 16), stone); base.position.y = 0.25;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.3, 12), stone); shaft.position.y = 1.15;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 0.3, 14), stone); bowl.position.y = 1.95;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 10, 4), bronze); flame.position.y = 2.6;
  const pos = flame.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); const a = y * 4; pos.setX(i, pos.getX(i) + Math.sin(a) * 0.08 * (0.55 - y)); }
  flame.geometry.computeVertexNormals();
  for (const m of [base, shaft, bowl, flame]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  game.scene.add(g);
  game.collision.addCircle(x, z, 1.1, 2.5);
  return { x, z, group: g, flame };
}

// ------------------------------------------------------------------------------------------- rings and markers
export function marker(game, x, z, color = '#ff5f05', label) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 48), m); ring.rotation.x = -Math.PI / 2; g.add(ring);
  // a slim beacon that fades toward the top, so it reads from across the quad without walling off the view
  const beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 24, 12, 1, true);
  const cols = new Float32Array(beamGeo.attributes.position.count * 4); const c = new THREE.Color(color);
  for (let i = 0; i < beamGeo.attributes.position.count; i++) { const t = (beamGeo.attributes.position.getY(i) + 12) / 24; cols.set([c.r, c.g, c.b, 0.55 * (1 - t)], i * 4); }
  beamGeo.setAttribute('color', new THREE.BufferAttribute(cols, 4));
  const beamM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(beamGeo, beamM); beam.position.y = 12; g.add(beam);
  game.scene.add(g);
  return g;
}

// ------------------------------------------------------------------------------------------- frisbee
export class Frisbee {
  constructor(game) {
    this.g = game;
    const m = fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.4 }));
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.03, 20), m); this.mesh.castShadow = true; this.mesh.visible = false;
    game.scene.add(this.mesh);
    this.state = 'held'; this.v = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.t = 0;
  }
  throw(from, yaw, pitch) {
    this.state = 'fly'; this.t = 0;
    this.pos.set(from.x + Math.sin(yaw) * 0.6, 1.3, from.z - Math.cos(yaw) * 0.6);
    const sp = 13; this.v.set(Math.sin(yaw) * sp, 3.2 - pitch * 4, -Math.cos(yaw) * sp);
    this.mesh.visible = true;
  }
  update(dt) {
    if (this.state !== 'fly') return null;
    this.t += dt;
    // lift keeps it gliding, drag slows it, a gentle hyzer curve to the left
    const sp = Math.hypot(this.v.x, this.v.z);
    this.v.y += (-9.8 + Math.min(8.5, sp * 0.62)) * dt;
    this.v.x *= 1 - 0.18 * dt; this.v.z *= 1 - 0.18 * dt;
    const cx = -this.v.z, cz = this.v.x; const cl = Math.hypot(cx, cz) || 1; this.v.x += cx / cl * 0.8 * dt; this.v.z += cz / cl * 0.8 * dt;
    this.pos.addScaledVector(this.v, dt);
    if (this.g.collision.inside(this.pos.x, this.pos.z, this.pos.y)) { this.v.x *= -0.3; this.v.z *= -0.3; }
    if (this.pos.y <= 0.03) { this.pos.y = 0.03; this.state = 'ground'; }
    this.mesh.position.copy(this.pos); this.mesh.rotation.set(0.1, this.t * 20, 0.05);
    return this.state === 'ground' ? this.pos : null;
  }
}

// ------------------------------------------------------------------------------------------- graduation caps
export class Caps {
  constructor(game) {
    this.g = game;
    const geo = new THREE.BoxGeometry(0.34, 0.02, 0.34); geo.translate(0, 0.06, 0);
    const base = new THREE.CylinderGeometry(0.1, 0.11, 0.08, 10);
    const pos = new Float32Array(geo.toNonIndexed().attributes.position.array.length + base.toNonIndexed().attributes.position.array.length);
    pos.set(geo.toNonIndexed().attributes.position.array); pos.set(base.toNonIndexed().attributes.position.array, geo.toNonIndexed().attributes.position.array.length);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, fogify(new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.6 })), 40);
    this.mesh.count = 0; this.mesh.frustumCulled = false; game.scene.add(this.mesh);
    this.caps = []; this.o = new THREE.Object3D();
  }
  toss(x, z) {
    for (let i = 0; i < 40; i++) this.caps.push({ x: x + (Math.random() - 0.5) * 6, y: 1.5 + Math.random(), z: z + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 2, vy: 6 + Math.random() * 4, vz: (Math.random() - 0.5) * 2, r: Math.random() * 6, w: (Math.random() - 0.5) * 10 });
    this.caps = this.caps.slice(-40);
  }
  update(dt) {
    let i = 0;
    for (const c of this.caps) {
      if (c.y > 0.05) { c.vy -= 9.8 * dt * 0.6; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.w * dt; }
      else c.y = 0.05;
      this.o.position.set(c.x, c.y, c.z); this.o.rotation.set(Math.sin(c.r) * 0.6, c.r, Math.cos(c.r) * 0.4); this.o.updateMatrix();
      this.mesh.setMatrixAt(i++, this.o.matrix);
    }
    this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
