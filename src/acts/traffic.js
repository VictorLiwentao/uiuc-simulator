// Campus life: students walking the sidewalks, bikes and scooters, cars and MTD-style buses on the streets.
// Agents follow the real OSM polylines and hop to connected ones at their ends. Instanced, near the player only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from '../env.js';
import { TU, GLSL_TERRAIN } from '../terrain.js';
import { Crowd } from '../crowd.js';
import { buildBike } from '../player.js';
import { carParts, CAR_KINDS, CAR_SIZE, carPaint } from '../vehicles.js';
import { rhythm } from '../rhythm.js';

// glow: what of a bus lights up after dark (agentMaterial): 1 the body (its lamps are painted on) 2 side windows
// 3 windscreen 4 destination sign; 0 nothing
function colored(g, hex, glow = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.attributes.position.count;
  const a = new Float32Array(n * 3), l = new Float32Array(n);
  for (let i = 0; i < n; i++) { a.set([c.r, c.g, c.b], i * 3); l[i] = glow; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(l, 1));
  return g;
}
// a street bike: the player's bike model in one vertex-coloured mesh (its paint white, so each bike takes its own colour);
// the rider is one of the people (crowd.js), posed on its saddle, bars and pedals
function bikeGeo() {
  const g = buildBike({ lite: true }); g.updateMatrixWorld(true);
  const parts = [];
  g.traverse(o => {
    if (!o.isMesh || o.name === 'lamp-lens') return;
    const c = o.material.color, paint = c.r > 0.9 && c.g < 0.25 && c.b < 0.05, hex = paint ? '#ffffff' : '#' + c.getHexString();
    parts.push(colored(o.geometry.clone().applyMatrix4(o.matrixWorld), hex));
  });
  return mergeGeometries(parts);
}
// Cars (vehicles.js): five body types, near and far versions, all in one BatchedMesh (one draw call). Each vertex
// carries its part's colour and an fx code: 1 paint (tinted per car) 2 glass 3 head lamp 4 tail lamp 5 metal 6 rubber
// 7 amber; lamps light up after dark, the tail lamps brighter while braking.
const CAR_FX = { paint: ['#ffffff', 1], glass: ['#0d1114', 2], head: ['#eef1f4', 3], tail: ['#8c0c0c', 4], chrome: ['#d4d8dc', 5], rim: ['#b9bec4', 5],
  rubber: ['#161718', 6], trim: ['#17181a', 0], dark: ['#0b0c0d', 0], plate: ['#e6e3da', 0], amber: ['#c26a12', 7] };
function carGeo(kind, low) {
  const parts = carParts(kind, low).map(({ g, role }) => {
    const [hex, fx] = CAR_FX[role], q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count, c = new THREE.Color(hex);
    q.deleteAttribute('uv');
    const col = new Float32Array(n * 3), f = new Float32Array(n);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; f[i] = fx; }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('aFx', new THREE.BufferAttribute(f, 1));
    return q;
  });
  const g = mergeGeometries(parts), n = g.attributes.position.count, idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function carMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
  return fogify(m, (sh) => {
    sh.uniforms.uNight = U.uNight;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFx; varying float vFx; varying float vBrake;')
      .replace('#include <color_vertex>', `
        vColor = vec3(1.0);
        #ifdef USE_COLOR
          vColor *= color;
        #endif
        vFx = aFx; vBrake = 0.0;
        #ifdef USE_BATCHING_COLOR
          vec3 bc = getBatchingColor( getIndirectIndex( gl_DrawID ) );
          if (bc.r > 1.5) { bc.r -= 2.0; vBrake = 1.0; }   // braking: flagged in the colour
          if (abs(aFx - 1.0) < 0.5) vColor *= bc;
        #endif`)
      .replace('#include <fog_vertex>', `
        #ifdef USE_FOG
          vFogDepth = - mvPosition.z;
          vec4 fogWP = vec4(transformed, 1.0);
          #ifdef USE_BATCHING
            fogWP = batchingMatrix * fogWP;
          #endif
          fogWP = modelMatrix * fogWP; vFogWorld = fogWP.xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; varying float vFx; varying float vBrake;')
      .replace('#include <roughnessmap_fragment>', `
        int fx = int(vFx + 0.5); float roughnessFactor = roughness; float pM = metalness; vec3 pE = vec3(0.0);
        float lampsOn = smoothstep(0.3, 0.65, uNight);
        if (fx == 1) { roughnessFactor = 0.2; pM = 0.45; }
        else if (fx == 2) { roughnessFactor = 0.05; pM = 0.3; }
        else if (fx == 3) { roughnessFactor = 0.08; pM = 0.25; pE = vec3(1.0, 0.93, 0.8) * lampsOn * 3.2; }
        else if (fx == 4) { roughnessFactor = 0.22; pE = vec3(1.0, 0.012, 0.006) * (0.04 + lampsOn * 0.42 + vBrake * (0.4 + lampsOn * 0.22)); }   // (brighter than ~1.1 and the tone mapping turns red brake lights orange)
        else if (fx == 5) { roughnessFactor = 0.22; pM = 0.92; }
        else if (fx == 6) { roughnessFactor = 0.9; }
        else if (fx == 7) { roughnessFactor = 0.3; pE = vec3(1.0, 0.45, 0.05) * lampsOn * 0.25; }`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pM;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += pE;');
  });
}
// The light a car's or a bus's head lamps throw on the road ahead: two beams on the ground, added like the shop windows'
// light (streetlife.js); one instanced draw for the whole of the traffic, and none by day.
const POOLS = 48;
function poolMesh() {
  const g = new THREE.PlaneGeometry(9, 19, 1, 1).rotateX(-Math.PI / 2).translate(0, 0.09, 11.2);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, uFogP: U.uFogP, uCamPos: U.uCamPos, ...TU },
    vertexShader: GLSL_TERRAIN + `varying vec2 vP; varying float vD; uniform vec3 uCamPos;
      void main() { vP = position.xz; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vD = distance(w.xyz, uCamPos); gl_Position = projectionMatrix * viewMatrix * terrainLift(w); }`,
    fragmentShader: `uniform float uNight; uniform vec4 uFogP; varying vec2 vP; varying float vD;
      void main() {
        float z = max(vP.y - 1.9, 0.0), w = 0.42 + 0.17 * z, a = (abs(vP.x) - 0.62) / w, b = (abs(vP.x) + 0.62) / w;
        float e = (exp(-a * a) + exp(-b * b)) * smoothstep(0.0, 2.2, z) * exp(-z * 0.17) * (1.0 - smoothstep(12.0, 18.0, z));
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * e * 0.2 * smoothstep(0.3, 0.65, uNight) * exp(-uFogP.x * vD), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    // (alpha marks the sky for the post pass and stays as it is)
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  }), POOLS);
  m.frustumCulled = false; m.renderOrder = 2; m.count = 0; m.visible = false; m.name = 'traffic:headlight-pools';
  return m;
}
const CAR_NEAR = 70;   // the full car nearer than this (metres), the light one past it
function busGeo() {
  return mergeGeometries([
    colored(new THREE.BoxGeometry(2.55, 2.6, 12).translate(0, 1.65, 0), '#f2f2ee', 1),
    colored(new THREE.BoxGeometry(2.57, 0.9, 10.6).translate(0, 2.2, 0.3), '#1b2228', 2),
    colored(new THREE.BoxGeometry(2.4, 1.3, 0.06).translate(0, 2.0, 6.01), '#1b2228', 3),
    colored(new THREE.BoxGeometry(2.58, 0.28, 12.02).translate(0, 1.15, 0), '#13294b'),
    colored(new THREE.BoxGeometry(2.0, 0.3, 0.07).translate(0, 3.05, 6.02), '#ffb000', 4),
    ...[[-1.15, 3.8], [1.15, 3.8], [-1.15, -3.6], [1.15, -3.6]].map(([x, z]) => colored(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2).translate(x, 0.5, z), '#141414')),
  ]);
}

// A walker's umbrella, built along +y with the grip at the origin; each frame it is placed in the walker's hand (from
// their baked umbrella walk) and leant so the canopy sits over their head. Eight panels, alternate ones a shade darker
// so the ribs read; tinted per instance.
const ULEN = 0.86;
function umbrellaGeo() {
  const parts = [], len = ULEN;
  const canopy = new THREE.ConeGeometry(0.58, 0.24, 8, 1, true).toNonIndexed();
  const n = canopy.attributes.position.count, col = new Float32Array(n * 3), leg = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.floor(i / 3) % 2 ? 0.8 : 1; col.set([k, k, k], i * 3); }
  canopy.setAttribute('color', new THREE.BufferAttribute(col, 3)); canopy.setAttribute('aGlow', new THREE.BufferAttribute(leg, 1)); canopy.deleteAttribute('uv');
  canopy.translate(0, len - 0.06, 0);
  parts.push(canopy);
  parts.push(colored(new THREE.CylinderGeometry(0.011, 0.011, len + 0.08, 5).translate(0, (len + 0.08) / 2 - 0.06, 0), '#1a1a1a'));
  parts.push(colored(new THREE.TorusGeometry(0.035, 0.012, 4, 8, Math.PI).rotateY(Math.PI / 2).translate(0, -0.06, 0.035), '#2a1d14'));
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
}
const UMBRELLAS = ['#1b1c20', '#13294b', '#ff5f05', '#2c2f36', '#7a1f2b', '#2f5d3a', '#3b5f8c', '#e8e4da', '#5a3d6b', '#c9a35c'];

function agentMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 });
  fogify(m, (shader) => {
    shader.uniforms.uNight = U.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; varying vec3 vLoc;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          // instance colour tints only white parts (shirts, car bodies)
          vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, step(0.97, color.r) * step(0.97, color.g) * step(0.97, color.b));
        #endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow; vLoc = position;');
    // a bus after dark: head and tail lamps, the lit saloon behind its windows (seat backs, some of them taken), its sign
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow; varying vec3 vLoc;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vGlow > 0.5 && uNight > 0.3) {
          int gk = int(vGlow + 0.5); vec3 p = vLoc, e = vec3(0.0);
          if (gk == 1) {
            if (p.z > 5.98) e = vec3(1.0, 0.93, 0.8) * 3.2 * (1.0 - smoothstep(0.11, 0.15, length(vec2(abs(p.x) - 0.92, p.y - 0.74))));
            else if (p.z < -5.98 && abs(abs(p.x) - 1.04) < 0.09 && abs(p.y - 1.0) < 0.24) { e = vec3(1.0, 0.012, 0.006) * 0.75; diffuseColor.rgb *= vec3(0.3, 0.0, 0.0); }   // (red glass, not a red light on the white body)
          } else if (gk == 2) {
            float seat = p.z / 0.82, f = fract(seat) - 0.5, taken = step(0.62, fract(sin(floor(seat) * 12.99) * 43758.5));
            float dark = max(step(p.y, 2.02) * step(abs(f), 0.34), taken * step(length(vec2(f * 0.82, p.y - 2.1)), 0.13));
            e = vec3(0.94, 0.97, 1.0) * (0.2 + 0.34 * smoothstep(1.85, 2.6, p.y)) * (1.0 - 0.75 * dark) * step(0.035, 0.5 - abs(fract(p.z / 1.64) - 0.5));
          } else if (gk == 3) e = vec3(0.8, 0.88, 1.0) * 0.02;
          else e = vec3(1.0, 0.52, 0.05) * 0.5;
          totalEmissiveRadiance += e * smoothstep(0.3, 0.65, uNight);
        }`);
  });
  return m;
}

const SHIRTS = ['#ff5f05', '#13294b', '#e8e2d6', '#3f6b4b', '#8a2b33', '#5c6470', '#c9a35c', '#2f4f7a', '#f0c8a0', '#222428'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const PED_NEAR = 10, PED_MID = 32; // the full mesh nearer than PED_NEAR metres, the lightest past PED_MID
const WALKS = ['walk', 'walk', 'walk2', 'fast'];   // how each walker walks (baked clips, see bakeCrowd)
// which body a car in traffic has: mostly sedans and SUVs
const carKind = () => { const r = Math.random(); return r < 0.4 ? 0 : r < 0.65 ? 1 : r < 0.8 ? 2 : r < 0.9 ? 4 : 3; };

export class Traffic {
  constructor(game, acts) {
    this.g = game; this.acts = acts;
    const W = game.world;
    // ow: a one-way street (lane code bits 0-1): 1 traffic runs along the points, 2 against them. Cars and buses keep to
    // it; bikes may ride either way.
    this.lines = W.roads.map(([cls, w, flat, , code]) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i] / 10, flat[i + 1] / 10]); const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { cls, w: w / 10, p, L, len: L[L.length - 1], ow: cls <= 1 ? (code || 0) & 3 : 0 }; });
    // endpoints → lines for continuation; spatial grid of line ids by class group
    this.grid = new Map(); const C = 80;
    // a 3 m cell as one small integer (string keys cost ~40 bytes each, over ~100,000 vertices)
    const key3 = (p) => (Math.round(p[0] / 3) + 8192) * 16384 + Math.round(p[1] / 3) + 8192;
    this.lines.forEach((l, i) => {
      // node-level junctions too (OSM ways share nodes mid-line)
      const g = Math.floor(l.p[0][0] / C) + ',' + Math.floor(l.p[0][1] / C); let a = this.grid.get(g); if (!a) this.grid.set(g, a = []); a.push(i);
    });
    this.key3 = key3; this.C = C;
    // every vertex, so a path that ends on the middle of another (OSM ways share nodes mid-line) joins it there
    this.nodes = new Map();
    this.lines.forEach((l, i) => l.p.forEach((q, vi) => { const k = key3(q); let a = this.nodes.get(k); if (!a) this.nodes.set(k, a = []); a.push(i, vi); }));
    this.markIndoor(W);
    this.mat = agentMaterial();
    const make = (geo, cap, shadow) => {
      const ph = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); geo.setAttribute('aPhase', ph);
      const m = new THREE.InstancedMesh(geo, this.mat, cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; game.scene.add(m); return { m, ph, cap, agents: [] };
    };
    const q = game.quality.props;
    // walkers: realistic people (crowd.js), the full mesh near you, lighter ones past PED_NEAR and PED_MID metres
    const pedCap = 160; this.crowd = game.crowd = new Crowd(game.scene, game.quality); if (game.warmCompile) { this.crowd.warm = (o, shadow) => game.warmCompile(o, game.scene, shadow); this.crowd.warmTex = (t) => game.renderer.initTexture(t); } this.pedNear = q < 0.6 ? 7 : PED_NEAR; this.pedMid = q < 0.6 ? 24 : PED_MID;
    this.kinds = {
      ped: { crowd: true, cap: pedCap, agents: [], cls: [3, 4, 6, 8], speed: [1.1, 1.6], n: Math.round(120 * q), radius: 220, offset: 0.5 },
      bike: { ...make(bikeGeo(), 50, true), cls: [5, 4, 1, 3], speed: [4.5, 6.5], n: Math.round(26 * q), radius: 260, offset: 0.6 },
      car: { ...this.makeCars(60), cls: [0, 1], speed: [8, 12], n: Math.round(36 * q), radius: 420, offset: 1.0 },
      bus: { ...make(busGeo(), 10, true), cls: [0], speed: [7, 9], n: Math.max(2, Math.round(6 * q)), radius: 600, offset: 1.0 },
    };
    // umbrellas over the walkers who have one open (only drawn in rain)
    const uGeo = umbrellaGeo(), um = new THREE.InstancedMesh(uGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0, side: THREE.DoubleSide }), pedCap);
    um.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pedCap * 3), 3);
    um.castShadow = true; um.receiveShadow = true; um.frustumCulled = false; um.count = 0; um.visible = false; um.name = 'walker-umbrellas';
    game.scene.add(um); this.umb = um;
    this.pools = poolMesh(); game.scene.add(this.pools);
    this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.fwd = new THREE.Vector3();
    this.um4 = new THREE.Matrix4(); this.uq = new THREE.Quaternion(); this.uh = new THREE.Vector3(); this.ua = new THREE.Vector3(); this.us = new THREE.Vector3(); this.UP = new THREE.Vector3(0, 1, 0);
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 1.5);
    this.sphC = new THREE.Sphere(new THREE.Vector3(), 5); // a person and their shadow, with room for a quick turn
    this.dropT = 0;
    this.boost = 0;
  }
  // the cars: one BatchedMesh holding every body type near and far, an instance per car slot
  makeCars(cap) {
    const geos = [...CAR_KINDS.map(k => carGeo(k, false)), ...CAR_KINDS.map(k => carGeo(k, true))];
    let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
    const bm = new THREE.BatchedMesh(cap, nv, ni, carMaterial());
    const ids = geos.map(g => bm.addGeometry(g)), white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < cap; i++) { bm.addInstance(ids[0]); bm.setColorAt(i, white); bm.setVisibleAt(i, false); }
    bm.castShadow = true; bm.receiveShadow = true; bm.frustumCulled = false; bm.name = 'traffic:cars';
    this.g.scene.add(bm);
    return { batch: { bm, near: ids.slice(0, CAR_KINDS.length), far: ids.slice(CAR_KINDS.length), shown: 0, c: new THREE.Color() }, cap, agents: [] };
  }
  carAt(B, i, a, d) {
    const bm = B.bm;
    bm.setGeometryIdAt(i, (d < CAR_NEAR ? B.near : B.far)[a.body || 0]);
    bm.setMatrixAt(i, this.o.matrix);
    B.c.copy(a.col); if (a.stop > 0) B.c.r += 2;   // brake lamps (see carMaterial)
    bm.setColorAt(i, B.c);
    if (i >= B.shown) bm.setVisibleAt(i, true);
  }
  carsShown(B, n) { for (let i = n; i < B.shown; i++) B.bm.setVisibleAt(i, false); B.shown = n; }
  // Paths that run through a building (OSM corridors, arcades, a footway drawn into a shop) are not walked or ridden:
  // agents would pass through walls. A line is indoor when any point more than 1.5 m from its ends lies inside a
  // building footprint.
  markIndoor(W) {
    const t0 = performance.now(), G = 24, bg = new Map(), polys = [];
    W.b.forEach((b, bi) => {
      const f = b[0]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const r = [];
      for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; r.push(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      polys.push(Float32Array.from(r));   // kept for insideB below: a typed array is a third of a plain one
      for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
        const k = gx + ',' + gz; let a = bg.get(k); if (!a) bg.set(k, a = []); a.push(bi);
      }
    });
    const inside = (x, z) => {
      const ids = bg.get(Math.floor(x / G) + ',' + Math.floor(z / G)); if (!ids) return false;
      for (const bi of ids) {
        const r = polys[bi]; let c = false;
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
        if (c) return true;
      }
      return false;
    };
    let n = 0;
    for (const L of this.lines) {
      L.indoor = false;
      if (L.cls === 0 || L.cls === 1 || L.len < 3) continue;          // streets never run indoors
      for (let s = 1.5; s <= L.len - 1.5 && !L.indoor; s += 2) {
        let i = 1; while (i < L.L.length - 1 && L.L[i] < s) i++;
        const t = (s - L.L[i - 1]) / Math.max(1e-6, L.L[i] - L.L[i - 1]), p0 = L.p[i - 1], p1 = L.p[i];
        if (inside(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)) L.indoor = true;
      }
      if (L.indoor) n++;
    }
    this.indoorN = n; this.indoorMs = performance.now() - t0; this.insideB = inside;
  }
  // may a vehicle of this kind enter line i at vertex vi? Cars and buses never go the wrong way up a one-way street:
  // not in at the far end of a one-way-along line (vertex last), nor at the start of a one-way-against one (vertex 0).
  // A mid-line join takes the legal direction.
  canEnter(kind, i, vi) {
    if (kind !== 'car' && kind !== 'bus') return true;
    const N = this.lines[i];
    return !(N.ow === 1 && vi === N.p.length - 1 || N.ow === 2 && vi === 0);
  }
  // ways out of point p for a kind, other than line `not`: [line, vertex] pairs (vertex 0 or last = its end)
  exitsAt(kind, p, not) {
    const K = this.kinds[kind], a = this.nodes.get(this.key3(p)) || [], out = [];
    for (let j = 0; j < a.length; j += 2) { const i = a[j], L = this.lines[i]; if (i !== not && !L.indoor && K.cls.includes(L.cls) && this.canEnter(kind, i, a[j + 1])) out.push([i, a[j + 1]]); }
    return out;
  }
  linesAt(kind, p, not) { return this.exitsAt(kind, p, not).map(e => e[0]); }
  // the direction a car or bus must take on line i (one-way streets), 0 when either is fine
  owDir(kind, i) { const ow = kind === 'car' || kind === 'bus' ? this.lines[i].ow : 0; return ow === 1 ? 1 : ow === 2 ? -1 : 0; }
  // does entering line i at vertex vi lead anywhere beyond it? (a mid-line join always does on a two-way line: two
  // directions; on a one-way street only the end it runs to counts)
  leadsOn(kind, i, vi) {
    const N = this.lines[i], last = N.p.length - 1, od = this.owDir(kind, i);
    if (vi > 0 && vi < last && !od) return true;
    const out = od ? (od > 0 ? N.p[last] : N.p[0]) : vi === 0 ? N.p[last] : N.p[0];
    return this.linesAt(kind, out, i).length > 0;
  }
  pickLine(kind, near, minD = 40, maxD = 0) {
    const K = this.kinds[kind]; const C = this.C, cam = this.g.camera;
    // a close spawn has to be out of sight: behind the camera
    if (maxD) cam.getWorldDirection(this.fwd);
    for (let tries = 0; tries < 30; tries++) {
      const a = Math.random() * 6.28, r = minD + Math.random() * ((maxD || K.radius) - minD);
      const x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r;
      if (maxD && (x - cam.position.x) * this.fwd.x + (z - cam.position.z) * this.fwd.z > -6) continue;
      const ids = this.grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!ids) continue;
      // start on lines that go somewhere: outdoors, and joined to the network at both ends (no dead-end stubs)
      // (a one-way street needs a legal way on only at the end it runs to)
      const cand = ids.filter(i => {
        const l = this.lines[i]; if (!K.cls.includes(l.cls) || l.len <= 15 || l.indoor) return false;
        const od = this.owDir(kind, i);
        return (od > 0 || this.linesAt(kind, l.p[0], i).length) && (od < 0 || this.linesAt(kind, l.p[l.p.length - 1], i).length);
      });
      if (!cand.length) continue;
      return cand[Math.floor(Math.random() * cand.length)];
    }
    return -1;
  }
  spawn(kind, near, minD, maxD) {
    const av = kind === 'ped' || kind === 'bike' ? this.crowd.pick() : null;
    if ((kind === 'ped' || kind === 'bike') && !av) return null;   // nobody loaded yet
    const li = this.pickLine(kind, near, minD, maxD); if (li < 0) return null;
    const K = this.kinds[kind], L = this.lines[li];
    const shirt = kind === 'car' ? carPaint(Math.random()) : kind === 'bus' ? '#f2f2ee' : SHIRTS[Math.floor(Math.random() * SHIRTS.length)];
    const a = { kind, li, s: Math.random() * L.len, dir: this.owDir(kind, li) || (Math.random() < 0.5 ? 1 : -1), v: K.speed[0] + Math.random() * (K.speed[1] - K.speed[0]), phase: Math.random() * 6, col: new THREE.Color(shirt), lane: (Math.random() - 0.5) * 0.8, x: 0, z: 0, yaw: 0, stop: 0 };
    if (kind === 'bike') { a.av = av; a.cr = Math.random(); }
    if (kind === 'car') a.body = carKind();
    if (kind === 'ped') {
      // who they are, how they walk, where in their stride and idle they are; a touch of height either way
      a.av = av; a.style = pick(WALKS); a.cyc = Math.random(); a.it = Math.random() * 30; a.mv = 1;
      a.h = 0.97 + Math.random() * 0.06;
      // rain: who carries an umbrella (ur below the share that do), how open it is, how much they hurry
      a.ur = Math.random(); a.uo = 0; a.hk = 0.7 + Math.random() * 0.6; a.uc = new THREE.Color(pick(UMBRELLAS));
      const R = rhythm(this.g); if (a.ur < R.umbrella) a.uo = 1;
    }
    return a;
  }
  posOn(a) {
    const L = this.lines[a.li]; const s = Math.max(0, Math.min(L.len, a.s));
    let i = 1; while (i < L.L.length - 1 && L.L[i] < s) i++;
    const t = (s - L.L[i - 1]) / Math.max(1e-6, L.L[i] - L.L[i - 1]);
    const p0 = L.p[i - 1], p1 = L.p[i];
    const dx = (p1[0] - p0[0]) * a.dir, dz = (p1[1] - p0[1]) * a.dir; const d = Math.hypot(dx, dz) || 1;
    const K = this.kinds[a.kind];
    // keep right: offset to the right of travel direction. x is east and z is south, so (-dz, dx) is the right-hand
    // normal (heading north (0, -1) gives east (1, 0)); it was subtracted, which kept everyone left.
    const side = a.kind === 'ped' ? a.lane * L.w * 0.4 : (L.w * 0.25 + 0.0) * (a.kind === 'bike' && L.cls >= 3 ? 0.5 : 1);
    const rx = -dz / d, rz = dx / d;
    a.x = p0[0] + (p1[0] - p0[0]) * t + rx * side; a.z = p0[1] + (p1[1] - p0[1]) * t + rz * side;
    a.yaw = Math.atan2(dx, dz);
  }
  advance(a, dt) {
    const L = this.lines[a.li];
    if (a.parked) return;
    a.s += a.v * dt * a.dir * (a.stop > 0 ? 0 : 1);
    if (a.s < 0 || a.s > L.len) {
      const endP = a.s < 0 ? L.p[0] : L.p[L.p.length - 1];
      let cands = this.exitsAt(a.kind, endP, a.li);
      // avoid turning into a dead-end stub (a path to one door) when the network goes on elsewhere
      const onward = cands.filter(([i, vi]) => this.leadsOn(a.kind, i, vi) || this.lines[i].len > 60);
      if (onward.length) cands = onward;
      if (cands.length) {
        const [ni, vi] = cands[Math.floor(Math.random() * cands.length)], N = this.lines[ni], last = N.p.length - 1;
        a.li = ni; a.s = N.L[vi];
        // at its start go forward, at its end go back, mid-line either way (but not straight into a dead-end stub); a car
        // or bus on a one-way street goes its way
        const od = this.owDir(a.kind, ni);
        if (od) a.dir = od;
        else if (vi === 0) a.dir = 1; else if (vi === last) a.dir = -1;
        else {
          const fw = this.linesAt(a.kind, N.p[last], ni).length > 0 || N.len - N.L[vi] > 60, bk = this.linesAt(a.kind, N.p[0], ni).length > 0 || N.L[vi] > 60;
          a.dir = fw && !bk ? 1 : bk && !fw ? -1 : Math.random() < 0.5 ? 1 : -1;
        }
      } else {
        // a dead end (a door, the end of a drive): turn back once; at the next one this agent is done and leaves
        // (recycled out of sight) instead of pacing back and forth
        a.ends = (a.ends || 0) + 1;
        a.s = Math.max(0, Math.min(L.len, a.s));
        // no U-turn on a one-way street: a car or bus with no legal way on is done there and leaves unseen
        if (this.owDir(a.kind, a.li)) a.ends = 2;
        if (a.ends >= 2) { a.done = true; a.parked = true; }   // waits there (no pacing) until it can leave unseen
        else a.dir *= -1;
        // a walker whose path ends at a building has arrived: in through the door
        if (a.kind === 'ped' && [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([ox, oz]) => this.insideB(endP[0] + ox, endP[1] + oz))) { a.done = true; a.atDoor = true; a.dir *= -1; a.s = a.s < 1 ? 0 : L.len; }
      }
    }
  }
  // How many of each kind should be out now: the campus rhythm (hour, season, weather) times the full-day number.
  wantOf(kind, K, R) {
    const f = kind === 'ped' ? R.walk : kind === 'bike' ? R.bike : R.car;
    const base = kind === 'bus' ? Math.max(1, Math.round(K.n * Math.min(1, 0.4 + 0.6 * f))) : Math.round(K.n * f);
    return Math.min(K.cap, base + (kind === 'bike' ? this.boost * 20 : kind === 'bus' ? this.boost * 2 : 0));
  }
  lodAt(d) { return d < this.pedNear ? 0 : d < this.pedMid ? 1 : 2; }
  // people are skinned on the graphics card, every one sent to it costs as much on screen or off: send only those in view
  seen(x, z, d) { if (d < 12) return true; this.sphC.center.set(x, 1, z); return this.fr.intersectsSphere(this.sphC); }
  // One walker this frame: their stride (locked to how fast they go), the umbrella arm coming up in rain, an idle when
  // they wait; then their instance, and their umbrella in their hand. Returns the umbrella count.
  walker(a, dt, dp, wantU, nu) {
    const B = this.crowd.bank(a.av); if (!B) return nu;
    const C = B.bake.clips, moving = !(a.stop > 0 || a.parked);
    a.mv = Math.max(0, Math.min(1, a.mv + (moving ? dt : -dt) * 3));
    const loco = C[a.style], umb = C.umb;
    a.cyc = (a.cyc + dt * a.mv * a.v / (loco.stride * a.h)) % 1; a.it += dt;
    // umbrellas open (and fold) over half a second; the arm comes up to hold it
    const uT = a.ur < wantU ? 1 : 0; a.uo += Math.sign(uT - a.uo) * Math.min(Math.abs(uT - a.uo), dt * 2.2);
    const uw = a.uo * a.uo * (3 - 2 * a.uo);
    if (!this.seen(a.x, a.z, dp)) return nu;
    let A = loco, fa = a.cyc * loco.n, Bc = umb, fb = a.cyc * umb.n, w = uw;
    if (a.mv < 1 && uw < 0.5) { A = C.idle; fa = a.it * C.idle.fps; Bc = loco; fb = a.cyc * loco.n; w = a.mv; }
    this.crowd.put(B, this.lodAt(dp), this.o.matrix, A.row, A.n, fa, Bc.row, Bc.n, fb, w);
    if (a.uo > 0.01 && nu < this.kinds.ped.cap) {
      // the grip: where the hand is in this frame of the clip(s); the shaft leans to put the canopy over the head
      const H = B.bake.handAt, h = this.uh, hb = this.ua;
      const at = (c, f, v) => { const r = (c.row + (Math.floor(f) % c.n)) * 3; return v.set(H[r], H[r + 1], H[r + 2]); };
      at(A, fa, h); at(Bc, fb, hb); h.lerp(hb, w);
      const top = B.bake.h + 0.1, ax = this.ua.set(-h.x * 0.85, top - h.y, 0.05 - h.z * 0.6).normalize();
      const len = Math.min(1.5, Math.max(0.7, (top - h.y) / (ULEN * Math.max(0.3, ax.y))));
      const o = 0.12 + 0.88 * uw; // canopy spreads as it opens
      this.um4.compose(h, this.uq.setFromUnitVectors(this.UP, ax), this.us.set(o, len, o));
      this.um4.premultiply(this.o.matrix);
      this.umb.setMatrixAt(nu, this.um4); this.umb.setColorAt(nu, a.uc); nu++;
    }
    return nu;
  }
  // Push the player out of a standing vehicle's footprint (its body box grown by the player's radius), along the
  // shallower side, unless that would put them inside a wall. Allocates nothing.
  block(a, kind) {
    const pl = this.g.player, P = pl.pos, r = (pl.radius || 0.35) + (pl.riding ? 0.15 : 0);
    let hw, hl;
    if (kind === 'bus') { hw = 1.29; hl = 6.0; } else { const sz = CAR_SIZE[CAR_KINDS[a.body || 0]]; hw = sz[0] / 2; hl = sz[1] / 2; }
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), dx = P.x - a.x, dz = P.z - a.z;
    let u = dx * fx + dz * fz, v = dx * fz - dz * fx;
    const eu = hl + r, ev = hw + r;
    if (Math.abs(u) >= eu || Math.abs(v) >= ev) return;
    if (ev - Math.abs(v) < eu - Math.abs(u)) v = v < 0 ? -ev : ev; else u = u < 0 ? -eu : eu;
    const nx = a.x + u * fx + v * fz, nz = a.z + u * fz - v * fx;
    if (this.g.collision.inside(nx, nz, P.y)) return;   // pinned against a wall: let it be rather than push through
    P.x = nx; P.z = nz;
    if (pl.speed > 1.5) pl.speed = 1.5;
  }
  update(dt) {
    const P = this.g.player.pos, low = P.y < 1.5; // traffic ignores you overhead (the board, the suit, a roof)
    const R = rhythm(this.g), cam = this.g.camera;
    cam.updateMatrixWorld(); this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm);
    // when fewer should be out, the extras leave only where nobody sees it (out of frame, or far off), a few a second
    this.dropT += dt; const drops = Math.floor(this.dropT / 0.15); this.dropT -= drops * 0.15;
    let nu = 0; const um = this.umb, wantU = R.umbrella;
    let np = 0; const pools = this.pools, lamps = U.uNight.value > 0.3;
    this.crowd.begin();
    for (const kind in this.kinds) {
      const K = this.kinds[kind];
      const want = this.wantOf(kind, K, R);
      // recycle far agents (in place: no per-frame arrays)
      let n = 0, extra = K.agents.length - want - (want > 8 ? 1 : 0), dropped = 0; // a little slack so a count on the edge doesn't churn
      for (let k = 0; k < K.agents.length; k++) {
        const a = K.agents[k], d = Math.hypot(a.x - P.x, a.z - P.z);
        if (d >= K.radius * 1.25) { extra--; continue; }
        // finished agents (stuck between dead ends) leave where nobody sees it; a walker at a door just goes in
        if (a.done && (d > 60 || !this.fr.intersectsSphere((this.sph.center.set(a.x, 1, a.z), this.sph)) || (kind === 'ped' && a.atDoor))) { extra--; continue; }
        if (extra > 0 && dropped < drops && (d > 170 || !this.fr.intersectsSphere((this.sph.center.set(a.x, 1, a.z), this.sph)))) { extra--; dropped++; continue; }
        K.agents[n++] = a;
      }
      K.agents.length = n;
      let guard = 0;
      while (K.agents.length < want && guard++ < 6) {
        // walkers often turn up nearby (behind you), so the paths around you feel busy
        const close = kind === 'ped' && Math.random() < 0.45;
        const a = this.spawn(kind, P, close ? 14 : K.agents.length < 3 ? 15 : 60, close ? 70 : 0); if (a) { this.posOn(a); K.agents.push(a); }
      }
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
        const sp = kind === 'ped' ? 1 + (R.hurry - 1) * a.hk : 1; // brisk in the rain
        this.advance(a, dt * sp); this.posOn(a);
        if (low && dp < (kind === 'ped' ? 0.6 : kind === 'bike' ? 1.0 : kind === 'car' ? 2.2 : 3.2) && a.stop <= 0 && !a.parked && kind !== 'ped') this.acts.hitBy(kind, a);
        // a car or bus standing still (at a light, braking for you, or parked at the end of a drive) is solid
        if (low && (kind === 'car' || kind === 'bus') && (a.stop > 0 || a.parked) && dp < (kind === 'bus' ? 7.5 : 3.8)) this.block(a, kind);
        this.o.position.set(a.x, 0, a.z); this.o.rotation.set(0, a.yaw, 0); this.o.scale.setScalar(a.h || 1); this.o.updateMatrix();
        if (lamps && np < POOLS && (kind === 'car' || kind === 'bus') && !a.parked && dp < 240) {   // (the bus's nose is 3.8 m further out)
          const M = this.um4.copy(this.o.matrix), k = kind === 'bus' ? 3.8 : 0; M.elements[12] += Math.sin(a.yaw) * k; M.elements[14] += Math.cos(a.yaw) * k;
          pools.setMatrixAt(np++, M);
        }
        if (K.crowd) { nu = this.walker(a, dt * sp, dp, wantU, nu); continue; }
        if (K.batch) this.carAt(K.batch, i, a, dp);
        else { K.m.setMatrixAt(i, this.o.matrix); K.m.setColorAt(i, a.col); K.ph.setX(i, a.phase); }
        i++;
        if (kind === 'bike') {
          // the rider: one turn of the cranks for every two of the wheels (0.32 m)
          const B = this.crowd.bank(a.av), ride = B && B.bake.clips.ride;
          if (ride) { a.cr = (a.cr + dt * a.v / (4 * Math.PI * 0.32)) % 1; if (this.seen(a.x, a.z, dp)) this.crowd.put(B, this.lodAt(dp), this.o.matrix, ride.row, ride.n, a.cr * ride.n, ride.row, ride.n, 0, 0); }
        }
      }
      if (K.crowd) {
        um.count = nu; um.visible = nu > 0; if (nu) { um.instanceMatrix.needsUpdate = true; um.instanceColor.needsUpdate = true; }
        continue;
      }
      if (K.batch) { this.carsShown(K.batch, i); continue; }
      K.m.count = i; K.m.instanceMatrix.needsUpdate = true; if (K.m.instanceColor) K.m.instanceColor.needsUpdate = true; K.ph.needsUpdate = true;
    }
    this.crowd.end();
    pools.count = np; pools.visible = np > 0; if (np) pools.instanceMatrix.needsUpdate = true;
  }
}
