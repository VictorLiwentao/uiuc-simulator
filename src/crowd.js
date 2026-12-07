// The walking crowd, drawn with the realistic people of avatars.js. Each person's motion is baked into a texture once
// (bakeCrowd); a walker is one instance of that person's mesh that names its frames, and the vertex shader skins it
// from the texture. Per person: three levels of detail (the full mesh near you, about a quarter of the triangles further
// off, a tenth far away) and one material (their atlas, hair cut out by alpha test). Only the people someone is walking
// as get drawn.
import * as THREE from 'three';
import { fogify } from './env.js';
import { peopleIndex, loadAvatar, bakeCrowd, crowdIndex, crowdTexture, noSelfShadow, peopleQuality } from './avatars.js';
import { Character } from './people.js';
import { poseRider } from './player.js';

// aAnimA: first row, frames, frame (fractional), share of B. aAnimB: first row, frames, frame. Two frames of each clip
// are mixed, so a cycle plays smoothly at any speed.
const SKIN_PARS = `
attribute vec4 skinIndex; attribute vec4 skinWeight;
attribute vec4 aAnimA; attribute vec4 aAnimB;
uniform highp sampler2D uAnim;
vec4 cR0, cR1, cR2;
void cAcc(float bone, float row, float w) {
  ivec2 p = ivec2(int(bone) * 3, int(row));
  cR0 += w * texelFetch(uAnim, p, 0); cR1 += w * texelFetch(uAnim, p + ivec2(1, 0), 0); cR2 += w * texelFetch(uAnim, p + ivec2(2, 0), 0);
}
void cClip(vec4 a, float w) {
  float f0 = floor(a.z), t = a.z - f0;
  float r0 = a.x + mod(f0, a.y), r1 = a.x + mod(f0 + 1.0, a.y);
  for (int k = 0; k < 4; k++) {
    float sw = skinWeight[k] * w;
    if (sw > 0.0) { cAcc(skinIndex[k], r0, sw * (1.0 - t)); if (t > 0.0) cAcc(skinIndex[k], r1, sw * t); }
  }
}`;
const SKIN_BASE = `
  cR0 = vec4(0.0); cR1 = vec4(0.0); cR2 = vec4(0.0);
  cClip(aAnimA, 1.0 - aAnimA.w);
  if (aAnimA.w > 0.001) cClip(aAnimB, aAnimA.w);`;
function patch(shader, uAnim) {
  shader.uniforms.uAnim = uAnim;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + SKIN_PARS)
    .replace('#include <skinbase_vertex>', SKIN_BASE)
    .replace('#include <skinnormal_vertex>', 'objectNormal = vec3(dot(cR0.xyz, objectNormal), dot(cR1.xyz, objectNormal), dot(cR2.xyz, objectNormal));')
    .replace('#include <skinning_vertex>', 'transformed = vec3(dot(cR0, vec4(transformed, 1.0)), dot(cR1, vec4(transformed, 1.0)), dot(cR2, vec4(transformed, 1.0)));');
}

// Riding, for the cyclists in traffic: the player's own bike pose (saddle, bars, pedals by IK) on this person, one turn
// of the cranks in n frames, as skin matrices in the bike's space.
function rideFrames(d, n = 24) {
  const ch = new Character({ av: d.id }); if (!ch.rig) return null;
  const out = new Float32Array(n * d.nb * 12), bones = ch.rig.bones, m = new THREE.Matrix4();
  for (let j = 0; j < n; j++) {
    poseRider(ch, j / n * Math.PI * 4, 1);
    ch.root.updateMatrixWorld(true);
    for (let b = 0; b < d.nb; b++) {
      m.multiplyMatrices(bones[b].matrixWorld, d.inv[b]);
      const e = m.elements, o = (j * d.nb + b) * 12;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[o + r * 4 + c] = e[c * 4 + r];
    }
  }
  return { n, rows: out };
}

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Bank {
  constructor(crowd, id, d) {
    this.id = id; this.d = d; this.bake = bakeCrowd(d, rideFrames(d));
    const uAnim = { value: this.bake.tex }, map = crowdTexture(id);
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0, alphaTest: 0.5 });
    m.alphaToCoverage = peopleQuality.aa;
    fogify(m, (shader) => { patch(shader, uAnim); noSelfShadow(shader); });
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    dm.onBeforeCompile = (shader) => patch(shader, uAnim);
    dm.customProgramCacheKey = () => 'crowd-people-depth';
    this.mats = [m, dm];
    this.lods = [0, 1, 2].map(l => this.mesh(crowd, d, l, m, dm));
  }
  mesh(crowd, d, l, m, dm) {
    const src = d.geo['a' + l], cap = crowd.per, g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, src.attributes[k]);
    g.setIndex(crowdIndex(d, l));
    const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAnimA', A); g.setAttribute('aAnimB', B);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
    const mesh = new THREE.InstancedMesh(g, m, cap); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.customDepthMaterial = dm; mesh.castShadow = l === 0 || crowd.farShadow; mesh.receiveShadow = true;
    mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.name = 'crowd-' + this.id + ['', '-mid', '-far'][l];
    crowd.scene.add(mesh);
    return { mesh, A, B, n: 0 };
  }
}

export class Crowd {
  constructor(scene, quality) {
    this.scene = scene; const q = quality.props;
    // how many different people walk about (each is a texture and a draw or two)
    this.castMax = q >= 0.9 ? 24 : q >= 0.6 ? 16 : 8;
    this.per = 24; this.farShadow = q >= 0.7;
    this.banks = new Map(); this.cast = []; this.queue = null; this.bakeMs = 0;
    peopleIndex().then(ix => {
      // as many women as men, in a different order each visit
      const f = shuffle(ix.avatars.filter(a => a.sex === 'f').map(a => a.id)), m = shuffle(ix.avatars.filter(a => a.sex === 'm').map(a => a.id));
      const qu = []; while (qu.length < this.castMax && (f.length || m.length)) { if (f.length) qu.push(f.pop()); if (m.length && qu.length < this.castMax) qu.push(m.pop()); }
      this.queue = qu;
      for (let i = 0; i < 3; i++) this.loadNext();
    }, (e) => console.warn('crowd: no people', e));
  }
  loadNext() {
    const id = this.queue && this.queue.shift(); if (!id) return;
    loadAvatar(id).then((d) => {
      // a person is baked between frames, one at a time
      const go = () => { const t0 = performance.now(); this.banks.set(id, new Bank(this, id, d)); this.bakeMs += performance.now() - t0; this.cast.push(id); this.loadNext(); };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 500 }); else setTimeout(go, 0);
    }, (e) => { console.warn('crowd: person ' + id, e); this.loadNext(); });
  }
  pick() { return this.cast.length ? this.cast[Math.floor(Math.random() * this.cast.length)] : null; }
  bank(id) { return this.banks.get(id); }
  begin() { for (const b of this.banks.values()) for (const L of b.lods) L.n = 0; }
  // one walker this frame. lod 0 near, 2 far; clip A (first row, frames, frame) and clip B mixed in by w
  put(b, lod, matrix, ra, na, fa, rb, nb, fb, w) {
    const L = b.lods[lod]; if (L.n >= this.per) return false;
    const j = L.n++; L.mesh.setMatrixAt(j, matrix); L.A.setXYZW(j, ra, na, fa, w); L.B.setXYZW(j, rb, nb, fb, 0);
    return true;
  }
  end() {
    for (const b of this.banks.values()) for (const L of b.lods) {
      const m = L.mesh; m.count = L.n; m.visible = L.n > 0;
      if (L.n) { m.instanceMatrix.needsUpdate = true; L.A.needsUpdate = true; L.B.needsUpdate = true; }
    }
  }
  stats() {
    let near = 0, mid = 0, far = 0, draws = 0;
    for (const b of this.banks.values()) { near += b.lods[0].n; mid += b.lods[1].n; far += b.lods[2].n; for (const L of b.lods) draws += L.n > 0; }
    return { cast: this.cast.length, near, mid, far, draws, bakeMs: Math.round(this.bakeMs) };
  }
}
