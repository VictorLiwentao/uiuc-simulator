// Trees: procedural prototypes (trunk, limbs, leaf-cluster cards), instanced. Near tier per species, one far tier.
import * as THREE from 'three';
import { U, fogify } from './env.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Leaf atlas: left half leaf clusters (alpha), right half bark.
function leafAtlas() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  const r = rng(99);
  g.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 1100; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.55) * 108;
    const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.92;
    const l = 0.55 + r() * 0.45 - d / 300;
    const gcol = Math.floor(150 + 90 * l), rcol = Math.floor(gcol * (0.62 + r() * 0.12)), bcol = Math.floor(gcol * (0.35 + r() * 0.1));
    g.fillStyle = `rgb(${rcol},${gcol},${bcol})`;
    g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
    g.beginPath(); g.ellipse(0, 0, 5 + r() * 4, 2.6 + r() * 1.8, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // twigs
  g.strokeStyle = 'rgba(80,60,40,0.9)'; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(128, 128); const a = r() * 6.28; g.lineTo(128 + Math.cos(a) * 55, 128 + Math.sin(a) * 55); g.stroke(); }
  // bark
  const grd = g.createLinearGradient(256, 0, 512, 0);
  grd.addColorStop(0, '#5b4c3e'); grd.addColorStop(0.5, '#6e5d4c'); grd.addColorStop(1, '#4e4136');
  g.fillStyle = grd; g.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(30,22,16,${0.15 + r() * 0.25})`; g.fillRect(256 + r() * 256, r() * 256, 1 + r() * 3, 8 + r() * 30); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}

// Geometry assembly helpers -----------------------------------------------------------
class Proto {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.face = []; }
  get n() { return this.pos.length / 3; }
  // tapered cylinder from a to b, radii r0 -> r1
  limb(a, b, r0, r1, sides = 6) {
    const base = this.n;
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length(); d.normalize();
    const t = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(d, t).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= sides; i++) {
      const th = i / sides * Math.PI * 2; const r = j ? r1 : r0; const c = j ? b : a;
      const nx = u.x * Math.cos(th) + v.x * Math.sin(th), ny = u.y * Math.cos(th) + v.y * Math.sin(th), nz = u.z * Math.cos(th) + v.z * Math.sin(th);
      this.pos.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); this.nor.push(nx, ny, nz);
      this.uv.push(0.52 + 0.46 * i / sides, j * len * 0.5); this.col.push(1, 1, 1); this.face.push(0, 0, 0);
    }
    for (let i = 0; i < sides; i++) { const a0 = base + i, a1 = base + i + 1, b0 = base + sides + 1 + i, b1 = b0 + 1; this.idx.push(a0, a1, b1, a0, b1, b0); }
  }
  // leaf card centred at c, size s, random orientation, normal bent outward from crown centre cc
  card(c, s, cc, r, tint, droop = 0) {
    const base = this.n;
    const nrm = new THREE.Vector3().subVectors(c, cc); nrm.y *= 0.7; nrm.y += 0.35; nrm.normalize();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28));
    const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(s * 0.5);
    const ay = new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(s * 0.5);
    ay.y -= droop * s * 0.3;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const fn = new THREE.Vector3().crossVectors(ax, ay).normalize();
    for (const [i, j] of corners) {
      this.face.push(fn.x, fn.y, fn.z);
      this.pos.push(c.x + ax.x * i + ay.x * j, c.y + ax.y * i + ay.y * j, c.z + ax.z * i + ay.z * j);
      this.nor.push(nrm.x, nrm.y, nrm.z);
      this.uv.push((i + 1) * 0.25, (j + 1) * 0.5);
      // darker toward the heart of the crown
      const depth = Math.min(1, c.distanceTo(cc) / Math.max(s * 2.2, 0.01));
      const k = (0.62 + 0.38 * depth) * tint;
      this.col.push(k, k, k);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFace', new THREE.Float32BufferAttribute(this.face, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// All prototypes are unit height (scaled by instance).
function broadleaf(seed, cards = 110) {
  const P = new Proto(), r = rng(seed);
  P.limb(V(0, 0, 0), V(0, 0.42, 0), 0.03, 0.022, 7);
  const cc = V(0, 0.63, 0);
  const tips = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.28 + r() * 0.6;
    const tip = V(Math.cos(a) * 0.22, 0.58 + r() * 0.16, Math.sin(a) * 0.22);
    P.limb(V(0, 0.38, 0), tip, 0.016, 0.006, 5); tips.push(tip);
  }
  for (let i = 0; i < cards; i++) {
    const t = tips[i % tips.length];
    const a = r() * 6.28, b = Math.acos(2 * r() - 1), d = 0.35 + 0.65 * Math.cbrt(r());
    const c = V(Math.cos(a) * Math.sin(b) * 0.31 * d, Math.cos(b) * 0.27 * d, Math.sin(a) * Math.sin(b) * 0.31 * d).add(cc);
    c.lerp(t, 0.18);
    P.card(c, 0.17 + r() * 0.07, cc, r, 0.92 + r() * 0.16);
  }
  return P.geometry();
}
function elm(seed, cards = 80) {
  const P = new Proto(), r = rng(seed);
  P.limb(V(0, 0, 0), V(0, 0.3, 0), 0.03, 0.024, 7);
  const cc = V(0, 0.72, 0); const tips = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.28 + r() * 0.5;
    const mid = V(Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13), tip = V(Math.cos(a) * 0.33, 0.8 + r() * 0.1, Math.sin(a) * 0.33);
    P.limb(V(0, 0.28, 0), mid, 0.018, 0.012, 5); P.limb(mid, tip, 0.012, 0.005, 4); tips.push(tip);
  }
  for (let i = 0; i < cards; i++) {
    const a = r() * 6.28, d = Math.sqrt(r());
    const c = V(Math.cos(a) * 0.42 * d, 0.76 + (r() - 0.4) * 0.22 * (1 - d * 0.5), Math.sin(a) * 0.42 * d);
    c.lerp(tips[i % tips.length], 0.15);
    P.card(c, 0.22 + r() * 0.08, cc, r, 0.92 + r() * 0.16, 0.5);
  }
  return P.geometry();
}
function conifer(seed, cards = 70) {
  const P = new Proto(), r = rng(seed);
  P.limb(V(0, 0, 0), V(0, 1, 0), 0.025, 0.004, 6);
  for (let i = 0; i < cards; i++) {
    const t = 0.12 + 0.88 * Math.pow(r(), 0.8);
    const rad = (1 - t) * 0.3 * (0.6 + 0.4 * r());
    const a = r() * 6.28;
    const c = V(Math.cos(a) * rad, t, Math.sin(a) * rad);
    P.card(c, 0.1 + (1 - t) * 0.14, V(0, t, 0), r, 0.7 + r() * 0.15, 1.0);
  }
  return P.geometry();
}
function ornamental(seed, cards = 45) {
  const P = new Proto(), r = rng(seed);
  P.limb(V(0, 0, 0), V(0, 0.35, 0), 0.04, 0.03, 6);
  const cc = V(0, 0.6, 0);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); P.limb(V(0, 0.32, 0), V(Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25), 0.02, 0.008, 4); }
  for (let i = 0; i < cards; i++) {
    const a = r() * 6.28, b = Math.acos(2 * r() - 1), d = 0.4 + 0.6 * Math.cbrt(r());
    P.card(V(Math.cos(a) * Math.sin(b) * 0.4 * d, Math.cos(b) * 0.3 * d, Math.sin(a) * Math.sin(b) * 0.4 * d).add(cc), 0.24 + r() * 0.08, cc, r, 0.95 + r() * 0.1);
  }
  return P.geometry();
}
function farProto() {
  const P = new Proto(), r = rng(5);
  P.limb(V(0, 0, 0), V(0, 0.5, 0), 0.03, 0.02, 4);
  const cc = V(0, 0.64, 0);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.28;
    const c = V(Math.cos(a) * 0.18, 0.56 + (i % 2) * 0.16, Math.sin(a) * 0.18);
    P.card(c, 0.42, cc, r, 1.0);
  }
  P.card(V(0, 0.8, 0), 0.4, cc, r, 1.05);
  return P.geometry();
}

function treeMaterial(atlas) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  fogify(m, (shader) => {
    shader.uniforms.uTime = U.uTime; shader.uniforms.uWind = U.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; attribute vec3 aFace; varying vec3 vFace;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          if (uv.x > 0.5) vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz * 2.2, 0.12);
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vFace = (modelViewMatrix * instanceMatrix * vec4(aFace, 0.0)).xyz;
        #else
          vFace = (modelViewMatrix * vec4(aFace, 0.0)).xyz;
        #endif
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          float ph = ip.x * 0.11 + ip.z * 0.07;
          float gust = 0.6 + 0.4 * sin(uTime * 0.35 + ip.x * 0.01);
          float sway = (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.25) * gust;
          float hgt = max(position.y - 0.35, 0.0);
          transformed.x += sway * 0.018 * hgt * uWind.x;
          transformed.z += sway * 0.018 * hgt * uWind.y;
          transformed += normal * sin(uTime * 4.0 + position.x * 40.0 + ph) * 0.003 * hgt;
        #endif`);
    // subsurface-ish: leaves lit from behind glow a little (backlit golden rim)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir2; uniform vec3 uSunCol2; varying vec3 vFace;')
      .replace('#include <alphatest_fragment>', `{ float fl = length(vFace); if (fl > 0.1) { float edge = abs(dot(vFace / fl, normalize(vViewPosition))); diffuseColor.a *= smoothstep(0.05, 0.32, edge) * 1.15; } }
        #include <alphatest_fragment>`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_MAP
        float leafy = step(vMapUv.x, 0.5);
        vec3 V = normalize(vViewPosition);
        vec3 Ls = normalize((viewMatrix * vec4(uSunDir2, 0.0)).xyz);
        float back = pow(max(dot(V, Ls), 0.0), 4.0);
        outgoingLight += diffuseColor.rgb * uSunCol2 * back * 0.7 * leafy;
        #endif
        #include <opaque_fragment>`);
    shader.uniforms.uSunDir2 = U.uSunDir; shader.uniforms.uSunCol2 = U.uSunCol;
  });
  return m;
}

export class Trees {
  constructor(world, scene, quality) {
    this.scene = scene; this.quality = quality;
    const T = world.trees;
    const n = T.length / 4;
    this.x = new Float32Array(n); this.z = new Float32Array(n); this.h = new Float32Array(n);
    this.k = new Uint8Array(n); this.rot = new Float32Array(n); this.col = new Float32Array(n * 3); this.sx = new Float32Array(n);
    const r = rng(42);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      this.x[i] = T[i * 4] / 10; this.z[i] = T[i * 4 + 1] / 10; this.h[i] = Math.max(4, T[i * 4 + 2] / 10); this.k[i] = T[i * 4 + 3];
      this.rot[i] = r() * 6.283; this.sx[i] = 0.85 + r() * 0.35;
      const sp = this.k[i];
      // late-September palette: mostly summer green, a few turning gold/amber/red
      const roll = r();
      if (sp === 2) c.setHSL(0.30 + r() * 0.05, 0.35 + r() * 0.1, 0.22 + r() * 0.06);
      else if (roll < 0.06) c.setHSL(0.11 + r() * 0.03, 0.75, 0.5);
      else if (roll < 0.09) c.setHSL(0.04 + r() * 0.03, 0.7, 0.42);
      else if (roll < 0.13) c.setHSL(0.17 + r() * 0.02, 0.6, 0.45);
      else c.setHSL(0.22 + r() * 0.06, 0.42 + r() * 0.15, 0.36 + r() * 0.1);
      this.col.set([c.r, c.g, c.b], i * 3);
    }
    // grid for queries
    this.cell = 50; this.grid = new Map();
    for (let i = 0; i < n; i++) {
      const key = Math.floor(this.x[i] / this.cell) + ',' + Math.floor(this.z[i] / this.cell);
      let a = this.grid.get(key); if (!a) this.grid.set(key, a = []); a.push(i);
    }
    const atlas = leafAtlas();
    this.mat = treeMaterial(atlas);
    const protos = [broadleaf(1), elm(2), conifer(3), ornamental(4)];
    const cap = quality.treeNearCap;
    this.near = protos.map((g, s) => {
      const m = new THREE.InstancedMesh(g, this.mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.name = 'trees-near-' + s;
      scene.add(m); return m;
    });
    this.far = new THREE.InstancedMesh(farProto(), this.mat, n);
    this.far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.far.count = 0; this.far.frustumCulled = false; this.far.receiveShadow = false; this.far.castShadow = false; this.far.name = 'trees-far';
    scene.add(this.far);
    this.last = new THREE.Vector2(1e9, 1e9);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
  }
  update(focus, force = false) {
    if (!force && Math.hypot(focus.x - this.last.x, focus.z - this.last.y) < 20) return;
    this.last.set(focus.x, focus.z);
    const nearR = this.quality.treeNear, farR = this.quality.treeFar;
    const nr2 = nearR * nearR, fr2 = farR * farR;
    const counts = [0, 0, 0, 0]; let fc = 0;
    const cap = this.quality.treeNearCap;
    const n = this.x.length;
    for (let i = 0; i < n; i++) {
      const dx = this.x[i] - focus.x, dz = this.z[i] - focus.z; const d2 = dx * dx + dz * dz;
      if (d2 > fr2) continue;
      const h = this.h[i];
      this.q.setFromAxisAngle(this.up, this.rot[i]);
      this.s.set(h * this.sx[i], h, h * this.sx[i]);
      this.p.set(this.x[i], 0, this.z[i]);
      this.m4.compose(this.p, this.q, this.s);
      const sp = this.k[i];
      if (d2 < nr2 && counts[sp] < cap) {
        const m = this.near[sp]; const j = counts[sp]++;
        m.setMatrixAt(j, this.m4); m.instanceColor.setXYZ(j, this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]);
      } else {
        this.far.setMatrixAt(fc, this.m4); this.far.instanceColor.setXYZ(fc, this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); fc++;
      }
    }
    this.near.forEach((m, s) => { m.count = counts[s]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
    this.far.count = fc; this.far.instanceMatrix.needsUpdate = true; this.far.instanceColor.needsUpdate = true;
  }
  // trunk collision: nearest trees within r
  forEachNear(x, z, r, fn) {
    const c = this.cell;
    for (let gx = Math.floor((x - r) / c); gx <= Math.floor((x + r) / c); gx++)
      for (let gz = Math.floor((z - r) / c); gz <= Math.floor((z + r) / c); gz++) {
        const a = this.grid.get(gx + ',' + gz); if (!a) continue;
        for (const i of a) fn(this.x[i], this.z[i], this.h[i], i);
      }
  }
}
