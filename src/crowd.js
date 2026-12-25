// The walking crowd, drawn with the realistic people of avatars.js. Each person's motion is baked into a texture once
// (bakeCrowd); a walker is one instance of that person's mesh that names its frames, and the vertex shader skins it
// from the texture. Per person: three levels of detail (the full mesh near you, about a quarter of the triangles further
// off, a tenth far away) and one material (their atlas, hair cut out by alpha test). Only the people someone is walking
// as get drawn. Some of the cast are a face in someone else's clothes (avatars.js loadMix), drawn the same way.
import * as THREE from 'three';
import { fogify } from './env.js';
import { peopleIndex, loadAvatar, loadMix, holdPerson, dropPerson, personFor, outfitOf, misfit, hooded, mixSteps, bakeCrowd, crowdIndex, crowdTexture, mixCrowdGeo, mixUniforms, MIX_GLSL, noSelfShadow, peopleQuality } from './avatars.js';
import { isTouch } from './config.js';
import { Character } from './people.js';
import { poseRider } from './player.js';
import { SHOT } from './sight.js';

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
// Hair is drawn from both sides by a second, turned-round copy of its triangles (crowdIndex), which keeps the first one's
// normals: seen from behind, a lock lit from the far side glowed. Hair (the atlas's lower right) faces whoever looks.
function hairSides(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHair;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vHair = step(0.6667, fract(uv.x)) * step(uv.y, 0.5);');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHair;')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  if (vHair > 0.5 && dot(normal, vViewPosition) < 0.0) { normal = -normal; nonPerturbedNormal = normal; }');
}
// Someone the camera stands in is not drawn (it saw the inside of their head): the whole person goes at once, by how near
// their feet are to a point under it, through a fine grain like the trees' leaves. So does whoever walks through a scripted shot.
function nearGone(shader) {
  shader.uniforms.uShot = SHOT;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNear; uniform vec4 uShot;')
    .replace('#include <uv_vertex>', `#include <uv_vertex>
  { vec3 foot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz - cameraPosition;
    vNear = foot.y < 0.2 && foot.y > -2.3 ? smoothstep(0.95, 0.5, length(foot.xz)) : 0.0;
    if (uShot.z > 0.0) { vec2 w = uShot.xy - cameraPosition.xz; float q = dot(foot.xz, w) / max(dot(w, w), 0.01); if (q > 0.0 && q < 0.85) vNear = max(vNear, smoothstep(1.15, 0.75, length(foot.xz - w * q))); } }`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNear;')
    .replace('#include <map_fragment>', `if (vNear > 0.0 && vNear > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard;
  #include <map_fragment>`);
}
// A mix in one material: the face's parts (head, hair) have u past 1 (avatars.js mixCrowdGeo) and take the face's atlas
// (uFace), the outfit's take its own (map). The outfit's skin moves to the face's colour and the face's neck fades in
// above the cut, as on the player (avatars.js ownShift, neckLift): with alpha to coverage and the alpha test that fade
// is a cut halfway up it, over the outfit's own neck (drawn up to the top of the fade), which is fine at crowd size.
function mixPatch(shader, u) {
  const G = MIX_GLSL; Object.assign(shader.uniforms, u);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float neckH;\nattribute float neckL;\nvarying float vNeckH;\nvarying float vNeckL;\nvarying float vFace;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vNeckH = neckH; vNeckL = neckL; vFace = step(1.0, uv.x); vMapUv.x -= vFace;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNeckH;\nvarying float vNeckL;\nvarying float vFace;\nuniform sampler2D uFace;' + G.ownUni + G.liftUni + G.lab)
    .replace('#include <map_fragment>', `diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uFace, vMapUv), vFace);
  if (vFace < 0.5) ${G.own} else ${G.lift}`);
}
// Its shadow, cut out by the same atlases (the face's hair). three.js gives a depth material the drawn material's map
// every shadow pass, so map is the outfit's there too and the face's atlas comes as a uniform of its own.
function mixDepth(shader, uFace) {
  shader.uniforms.uFace = uFace;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vFace = step(1.0, uv.x); vMapUv.x -= vFace;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFace;\nuniform sampler2D uFace;')
    .replace('#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uFace, vMapUv), vFace);');
}

// Riding, for the cyclists in traffic: the player's own bike pose (saddle, bars, pedals by IK) on this person, one turn
// of the cranks in n frames, as skin matrices in the bike's space. (A mix: the same face on the same clothes, which
// loadMix has ready; the bank holds it, the rider only borrows it.)
function rideFrames(d, n = 24) {
  const ch = new Character(d.mix ? { av: d.face, ot: d.outfit } : { av: d.id });
  if (!ch.rig || ch.rig.d !== d) { ch.release(); return null; }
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
  ch.release();
  return { n, rows: out };
}

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// whose face a person of people.json has (a baked mix: its head's; a merch person: its face's)
const faceOf = (a) => a.head || a.face || a.id;
// Clothes found not to take another face (avatars.js misfit), remembered from visit to visit so they are not fetched
// again just to be turned down: with the person's file size, so one rebuilt since is looked at afresh (and the key's
// number goes up when misfit's rule changes)
const MISFITS = 'uiuc.misfits:1', HOODS = 'uiuc.hoods:1';   // (HOODS: faces only a face, under a hood: avatars.js hooded)
const misfitsKnown = (ix, key = MISFITS) => { try { const m = JSON.parse(localStorage.getItem(key) || '{}'); return new Set(Object.keys(m).filter(id => ix.byId.has(id) && ix.byId.get(id).size === m[id])); } catch (e) { return new Set(); } };
const misfitNoted = (ix, id, key = MISFITS) => { try { const m = JSON.parse(localStorage.getItem(key) || '{}'); m[id] = ix.byId.get(id).size; localStorage.setItem(key, JSON.stringify(m)); } catch (e) { /* private mode: looked at again next time */ } };

// the side three.js's shadow pass gives a depth material, from the drawn material's (WebGLShadowMap)
const SHADOW_SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };

class Bank {
  // id: the person's, or face~outfit for a mix (d.mix), which is the crowd's to keep from here on (holdPerson: avatars.js
  // frees a mix nobody holds)
  constructor(crowd, id, d) {
    this.id = id; this.d = d; holdPerson(d); this.bake = bakeCrowd(d, rideFrames(d));
    const uAnim = { value: this.bake.tex }, mix = !!d.mix, map = crowdTexture(mix ? d.outfit : id), face = mix ? crowdTexture(d.face) : map;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0, alphaTest: 0.5 });
    m.alphaToCoverage = peopleQuality.aa;
    const u = mix ? { uFace: { value: face }, ...mixUniforms(d) } : null;
    fogify(m, mix ? (shader) => { patch(shader, uAnim); noSelfShadow(shader); hairSides(shader); nearGone(shader); mixPatch(shader, u); } : (shader) => { patch(shader, uAnim); noSelfShadow(shader); hairSides(shader); nearGone(shader); });
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    dm.onBeforeCompile = mix ? (shader) => { patch(shader, uAnim); mixDepth(shader, u.uFace); } : (shader) => patch(shader, uAnim);
    const dk = mix ? 'crowd-mix-depth' : 'crowd-people-depth'; dm.customProgramCacheKey = () => dk;
    this.mats = [m, dm]; this.texs = [map, face, this.bake.tex];   // (face: map again unless a mix)
    this.lods = [0, 1, 2].map(l => this.mesh(crowd, d, l, m, dm));
  }
  mesh(crowd, d, l, m, dm) {
    const src = d.mix ? mixCrowdGeo(d, l) : d.geo['a' + l], cap = crowd.per, g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'neckH', 'neckL']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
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
    // ... of whom this many are a face in someone else's clothes (each one atlas more than a person as they are, so fewer
    // on phones, none on Low)
    this.mixMax = q >= 0.9 ? (isTouch ? 6 : 10) : q >= 0.6 ? 4 : 0;
    this.per = 24; this.farShadow = q >= 0.7;
    this.banks = new Map(); this.cast = []; this.queue = null; this.spare = null; this.worn = new Set(); this.faces = new Set(); this.misfits = new Set(); this.hoods = new Set(); this.bakeMs = 0; this.bakeMax = 0; this.mixMs = 0;
    peopleIndex().then(ix => {
      this.ix = ix; this.misfits = misfitsKnown(ix); this.hoods = misfitsKnown(ix, HOODS); this.queue = this.plan(ix);
      for (let i = 0; i < 3; i++) this.loadNext();
    }, (e) => console.warn('crowd: no people', e));
  }
  // Who walks about: as many women as men, in a different order each visit, never one face twice (a baked mix or a
  // merch person is someone else's face). Every so often (never first) a face in someone else's clothes (clothes()).
  // Returns the queue (ids, face~outfit for a mix); the people left over stand in for any that can't be had.
  plan(ix) {
    const half = this.castMax / 2, k = Math.floor(this.mixMax / 2), A = ix.avatars, pick = (a) => a[Math.floor(Math.random() * a.length)];
    const used = new Set(), faces = this.faces = new Set(); this.worn = new Set();
    const take = (a) => { used.add(a.id); faces.add(faceOf(a)); this.worn.add(outfitOf(a.id, ix)); return a.id; };
    this.spare = {};
    const lists = ['f', 'm'].map((s) => {
      const all = shuffle(A.filter(a => a.sex === s)), plain = [], mixes = [];
      for (const a of all) if (plain.length < half - k && !faces.has(faceOf(a))) plain.push(take(a));
      for (let n = 0; n < k; n++) {
        const fc = A.filter(a => a.sex === s && !a.face && !faces.has(faceOf(a)) && !this.hoods.has(a.id));
        for (let t = 0; t < 8 && fc.length; t++) {
          const f = pick(fc), o = this.clothes(f, ix); if (!o) continue;
          mixes.push(f.id + '~' + o.id); used.add(f.id); faces.add(faceOf(f)); this.worn.add(o.id); break;
        }
      }
      this.spare[s] = all.filter(a => !used.has(a.id)).map(a => a.id);
      // the mixes spread through the second and later places
      const out = [];
      for (let j = 0; j < half; j++) {
        const mx = j > 0 && Math.floor(j * k / (half - 1)) > Math.floor((j - 1) * k / (half - 1));
        const id = (mx && mixes.shift()) || plain.shift() || mixes.shift() || this.spareFor(s);
        if (id) out.push(id);
      }
      return out;
    });
    const qu = []; for (let j = 0; j < half; j++) for (const l of lists) if (l[j]) qu.push(l[j]);
    return qu;
  }
  // Clothes for face f (an entry of people.json): someone of the same sex's own (not those of a baked mix), that no one
  // in the cast wears, not f's own (nor a merch person's with f's face, nor someone's with f's head), not baked with f
  // already, and not known to leave a face looking wrong (avatars.js misfit). Illini merch (tags 'merch') one time in
  // three when there is any, as campus is full of it. An entry, or null.
  clothes(f, ix) {
    const oc = ix.avatars.filter(o => o.sex === f.sex && !o.outfit && !this.worn.has(o.id) && !this.misfits.has(o.id) && faceOf(o) !== faceOf(f)
      && outfitOf(f.id, ix) !== o.id && personFor({ av: f.id, ot: o.id }, ix).body === o.id);
    const isM = (a) => a.tags && a.tags.includes('merch'), merch = oc.filter(isM), rest = oc.filter(a => !isM(a));
    const from = merch.length && (Math.random() < 1 / 3 || !rest.length) ? merch : rest;
    return from.length ? from[Math.floor(Math.random() * from.length)] : null;
  }
  // One of the people left over, of sex s, now in the cast: a face not in it yet, in clothes no one wears (else a face
  // again, but never clothes twice). An id, or null.
  spareFor(s) {
    const L = this.spare[s] || [], ix = this.ix, free = (id) => !this.worn.has(outfitOf(id, ix));
    let i = L.findIndex(id => free(id) && !this.faces.has(faceOf(ix.byId.get(id)))); if (i < 0) i = L.findIndex(free);
    if (i < 0) return null;
    const id = L.splice(i, 1)[0]; this.faces.add(faceOf(ix.byId.get(id))); this.worn.add(outfitOf(id, ix)); return id;
  }
  loadNext() {
    const id = this.queue && this.queue.shift(); if (!id) return;
    const [face, body] = id.split('~');
    // someone who can't be had (or a face that won't go on those clothes): one of the people left over instead
    const instead = (e) => {
      console.warn('crowd: person ' + id, e);
      const p = this.ix && this.ix.byId.get(face), s = p && this.spare && this.spareFor(p.sex);
      if (s) this.queue.unshift(s);
      this.loadNext();
    };
    // a mix: first whether the face is more than a face under a hood, then whether the clothes take a face at all (each
    // outfit is looked at once); if not, other clothes
    const fit = body ? Promise.all([loadAvatar(face), loadAvatar(body)]).then(([F, B]) => hooded(F) ? 'face' : misfit(B).then(f => f.why)) : Promise.resolve(null);
    fit.then((why) => {
      if (why === 'face') {
        // (that face walks in its own clothes instead, if no one wears them, else someone left over; the mix's are free)
        this.hoods.add(face); misfitNoted(this.ix, face, HOODS); this.worn.delete(body);
        const own = outfitOf(face, this.ix), s = this.worn.has(own) ? this.spareFor(this.ix.byId.get(face).sex) : (this.worn.add(own), face);
        if (s) this.queue.unshift(s);
        return this.loadNext();
      }
      if (why) {
        this.misfits.add(body); misfitNoted(this.ix, body);
        if (why === 'a hood up') { this.hoods.add(body); misfitNoted(this.ix, body, HOODS); }   // (as a face, too)
        const o = this.clothes(this.ix.byId.get(face), this.ix); if (!o) throw new Error('no clothes for ' + face);
        this.worn.add(o.id); this.queue.unshift(face + '~' + o.id); return this.loadNext();
      }
      return (body ? loadMix(face, body, true) : loadAvatar(id)).then((d) => {
        // a person is baked between frames, one at a time
        const go = () => {
          const t0 = performance.now(); let b;
          try { b = new Bank(this, id, d); } catch (e) { if (d.users) dropPerson(d); return instead(e); }
          const ms = performance.now() - t0; this.bakeMs += ms; this.bakeMax = Math.max(this.bakeMax, ms); if (body) this.mixMs += ms;
          const ready = () => { this.banks.set(id, b); this.cast.push(id); this.loadNext(); };
          if (this.warm) this.warmBank(b).then(ready, ready); else ready();
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 500 }); else setTimeout(go, 0);
      });
    }).catch(instead);
  }
  // Compile a newly baked person's shaders, and its shadow's, before anyone wears it. People load in play, a few at a
  // time, and the first mix of faces and clothes to walk into view used to stall that frame (~50-85 ms) compiling
  // them. The browser compiles them in the background; ones already compiled come back at once. (warm, warmTex: set
  // by traffic.js)
  warmBank(b) {
    const [m, dm] = b.mats, mesh = b.lods[0].mesh;
    dm.side = m.shadowSide !== null ? m.shadowSide : SHADOW_SIDE[m.side];   // as three.js's shadow pass sets it
    const twin = new THREE.InstancedMesh(mesh.geometry, dm, 1);             // the shadow pass draws dm on this mesh
    // and its textures (clothes, face, moves) up to the GPU now, not in the frame it first walks into view
    if (this.warmTex) for (const t of new Set(b.texs)) if (t) try { this.warmTex(t); } catch (e) { /* uploads when drawn */ }
    return Promise.all([this.warm(mesh), this.warm(twin, true)]);
  }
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
    // (mixPrep: putting mixes together before their bake, in steps between pauses: all of it and the longest step, for
    // every mix made so far, the menu's too)
    const mp = mixSteps();
    return { cast: this.cast.length, mixes: this.cast.filter(id => id.includes('~')).length, near, mid, far, draws, bakeMs: Math.round(this.bakeMs), bakeMax: Math.round(this.bakeMax), mixMs: Math.round(this.mixMs), mixPrepMs: Math.round(mp.ms), mixPrepMax: Math.round(mp.max) };
  }
}
