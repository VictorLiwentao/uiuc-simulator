// Campus life: students walking the sidewalks, bikes and scooters, cars and MTD-style buses on the streets.
// Agents follow the real OSM polylines and hop to connected ones at their ends (network.js). Instanced, near the player
// only. How many people and bikes there are, where, and how they keep out of each other's way: walkers.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from '../env.js';
import { TU, GLSL_TERRAIN } from '../terrain.js';
import { Crowd } from '../crowd.js';
import { outfitOf } from '../avatars.js';
import { buildBike } from '../player.js';
import { carParts, CAR_KINDS, CAR_SIZE, carPaint } from '../vehicles.js';
import { rhythm } from '../rhythm.js';
import { Network, WAYS } from './network.js';
import { Walkers } from './walkers.js';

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
        float e = (exp(-a * a) + exp(-b * b)) * smoothstep(0.0, 2.2, z) * exp(-z * 0.17) * (1.0 - smoothstep(12.0, 18.0, z)) * (1.0 - smoothstep(2.6, 4.4, abs(vP.x)));   // (gone before the sheet's edge)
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

const SLIDE = 6, BUMP = 5, SCRAPE = 8, BUS_HALF = [1.29, 6];   // a bike against a car, m/s: round its corner, head on, along its side; and half a bus, m
const HALF = [], ROOM = 3;   // (ROOM: from the middle of a car to the line of a race, m)
export class Traffic {
  constructor(game, acts) {
    this.g = game; this.acts = acts;
    this.net = new Network(game.world); this.lines = this.net.lines;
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
      ped: { crowd: true, cap: pedCap, agents: [], speed: [1.1, 1.6], n: Math.round(120 * q), radius: 220 },
      bike: { ...make(bikeGeo(), 50, true), speed: [4.5, 6.5], n: Math.round(26 * q), radius: 260 },
      car: { ...this.makeCars(60), speed: [8, 12], n: Math.round(36 * q), radius: 420 },
      bus: { ...make(busGeo(), 10, true), speed: [7, 9], n: Math.max(2, Math.round(6 * q)), radius: 600 },
    };
    // umbrellas over the walkers who have one open (only drawn in rain)
    const uGeo = umbrellaGeo(), um = new THREE.InstancedMesh(uGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0, side: THREE.DoubleSide }), pedCap);
    um.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pedCap * 3), 3);
    um.castShadow = true; um.receiveShadow = true; um.frustumCulled = false; um.count = 0; um.visible = false; um.name = 'walker-umbrellas';
    game.scene.add(um); this.umb = um;
    this.pools = poolMesh(); game.scene.add(this.pools);
    this.o = new THREE.Object3D();
    this.um4 = new THREE.Matrix4(); this.uq = new THREE.Quaternion(); this.uh = new THREE.Vector3(); this.ua = new THREE.Vector3(); this.us = new THREE.Vector3(); this.UP = new THREE.Vector3(0, 1, 0);
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 1.5);
    this.sphC = new THREE.Sphere(new THREE.Vector3(), 5); // a person and their shadow, with room for a quick turn
    this.dropT = 0;
    this.boost = 0;
    this.walkers = new Walkers(this.net, this.kinds, { cast: this.crowd.cast, dress: (a) => this.dress(a), sees: (x, z) => this.fr.intersectsSphere((this.sph.center.set(x, 1, z), this.sph)) });
    this.askFor = (kind) => this.wantOf(kind, this.kinds[kind], rhythm(game)); this.hurryOf = (a) => 1 + (rhythm(game).hurry - 1) * a.hk;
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
  // where a car or bus starts out: a street that begins some way off, in a random direction
  pickLine(kind, near, minD) {
    const K = this.kinds[kind], N = this.net;
    for (let tries = 0; tries < 30; tries++) {
      const a = Math.random() * 6.28, r = minD + Math.random() * (K.radius - minD);
      const ids = N.streets.get(N.cell(near.x + Math.cos(a) * r, near.z + Math.sin(a) * r)); if (!ids) continue;
      // start on lines that go somewhere: joined to the network at both ends (no dead-end stubs)
      // (a one-way street needs a legal way on only at the end it runs to)
      const cand = ids.filter(i => {
        const l = this.lines[i]; if (!WAYS[kind].includes(l.cls) || l.len <= 15) return false;
        const od = N.owDir(kind, i);
        return (od > 0 || N.linesAt(kind, l.p[0], i).length) && (od < 0 || N.linesAt(kind, l.p[l.p.length - 1], i).length);
      });
      if (!cand.length) continue;
      return cand[Math.floor(Math.random() * cand.length)];
    }
    return -1;
  }
  spawn(kind, near, minD) {
    const li = this.pickLine(kind, near, minD); if (li < 0) return null;
    const K = this.kinds[kind], L = this.lines[li];
    const a = { kind, li, s: Math.random() * L.len, dir: this.net.owDir(kind, li) || (Math.random() < 0.5 ? 1 : -1), v: K.speed[0] + Math.random() * (K.speed[1] - K.speed[0]), phase: 0, col: new THREE.Color(kind === 'car' ? carPaint(Math.random()) : '#f2f2ee'), x: 0, z: 0, yaw: 0, stop: 0 };
    if (kind === 'car') a.body = carKind();
    return a;
  }
  // a new walker's or rider's looks and ways (walkers.js says who they are and where)
  dress(a) {
    const K = this.kinds[a.kind]; a.v = K.speed[0] + Math.random() * (K.speed[1] - K.speed[0]); a.cyc = Math.random(); a.h = 1;
    a.col = new THREE.Color(pick(SHIRTS));   // (a bike's paint; the dot on a walker's speech bubble: chatter.js)
    if (a.bike) { a.cr = Math.random(); return; }
    // how they walk, where in their stride and idle they are; a touch of height either way
    a.style = pick(WALKS); a.it = Math.random() * 30; a.mv = 1; a.h = 0.97 + Math.random() * 0.06;
    // rain: who carries an umbrella (ur below the share that do), how open it is, how much they hurry
    a.ur = Math.random(); a.uo = a.ur < rhythm(this.g).umbrella ? 1 : 0; a.hk = 0.7 + Math.random() * 0.6; a.uc = new THREE.Color(pick(UMBRELLAS)); a.sp = this.hurryOf(a);
  }
  // a car or bus: where it is on its line, and on along it
  posOn(a) {
    const L = this.lines[a.li]; const s = Math.max(0, Math.min(L.len, a.s));
    let i = 1; while (i < L.L.length - 1 && L.L[i] < s) i++;
    const t = (s - L.L[i - 1]) / Math.max(1e-6, L.L[i] - L.L[i - 1]);
    const p0 = L.p[i - 1], p1 = L.p[i];
    const dx = (p1[0] - p0[0]) * a.dir, dz = (p1[1] - p0[1]) * a.dir; const d = Math.hypot(dx, dz) || 1;
    // keep right: offset to the right of travel direction. x is east and z is south, so (-dz, dx) is the right-hand
    // normal (heading north (0, -1) gives east (1, 0)); it was subtracted, which kept everyone left.
    const side = L.w * 0.25 + (a.pull || 0), rx = -dz / d, rz = dx / d;
    a.x = p0[0] + (p1[0] - p0[0]) * t + rx * side; a.z = p0[1] + (p1[1] - p0[1]) * t + rz * side;
    a.yaw = Math.atan2(dx, dz);
  }
  // a race is coming (this.race: the line it runs along, as race-rules.js has it, or null): whoever drives on it moves over, m
  // to the right of where they keep (at most to the edge of the street, clear of who is parked there), and back when it has gone by
  pullOver(a, dt, dp) {
    if (!this.race || a.parked || dp > 90) { a.over = 0; a.wait = false; } else if (!((a.overT = (a.overT || 0) - dt) > 0)) { a.overT = 0.4; a.over = this.besides(a, this.race); a.wait = this.crosses(a, this.race); }
    const d = a.over - (a.pull || 0); a.pull = Math.abs(d) < 0.01 ? a.over : (a.pull || 0) + Math.max(-2.4 * dt, Math.min(2.4 * dt, d));
  }
  // about to drive across (or turn into) the street the race runs along: it waits at the corner until the race has gone by
  crosses(a, R) {
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); let yes = false;
    for (let i = 1; i < R.n - 1; i++) {
      const dx = R.x[i] - a.x, dz = R.z[i] - a.z, d = dx * dx + dz * dz; if (d > 210) continue; const lx = R.x[i + 1] - R.x[i - 1], lz = R.z[i + 1] - R.z[i - 1], along = Math.abs(lx * fx + lz * fz) >= 0.7 * Math.hypot(lx, lz);
      if (along) { if (d < 49) return false; continue; }   // (already driving along it: pullOver)
      const u = dx * fx + dz * fz; if (u > 5 && u < 14 && Math.abs(dx * fz - dz * fx) < 3) yes = true;
    }
    return yes;
  }
  besides(a, R) {
    let best = 81, k = -1; for (let i = 1; i < R.n - 1; i += 2) { const d = (R.x[i] - a.x) ** 2 + (R.z[i] - a.z) ** 2; if (d < best) { best = d; k = i; } } if (k < 0) return 0;
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), lx = R.x[k + 1] - R.x[k - 1], lz = R.z[k + 1] - R.z[k - 1]; if (Math.abs(lx * fx + lz * fz) < 0.7 * Math.hypot(lx, lz)) return 0;   // (it only crosses their street)
    const w = this.lines[a.li].w, keep = w * 0.25, most = Math.max(keep, w / 2 - this.half(a, a.kind)[0] - 0.05), q = (R.x[k] - a.x) * -fz + (R.z[k] - a.z) * fx + keep + (a.pull || 0); if (Math.abs(keep - q) >= ROOM) return 0;
    const r = Math.min(most, q + ROOM), l = Math.max(0, q - ROOM);   // (never over the middle: somebody may be coming)
    return (Math.abs(r - q) >= Math.abs(l - q) - 0.3 ? r : l) - keep;
  }
  advance(a, dt) {
    const N = this.net, L = this.lines[a.li];
    if (a.parked) return;
    a.s += a.v * dt * a.dir * (a.stop > 0 ? 0 : 1);
    if (a.s < 0 || a.s > L.len) {
      const endP = a.s < 0 ? L.p[0] : L.p[L.p.length - 1];
      let cands = N.exitsAt(a.kind, endP, a.li);
      // avoid turning into a dead-end stub when the network goes on elsewhere
      const onward = cands.filter(([i, vi]) => N.leadsOn(a.kind, i, vi) || this.lines[i].len > 60);
      if (onward.length) cands = onward;
      if (cands.length) {
        const [ni, vi] = cands[Math.floor(Math.random() * cands.length)], M = this.lines[ni], last = M.p.length - 1;
        a.li = ni; a.s = M.L[vi];
        // at its start go forward, at its end go back, mid-line either way (but not straight into a dead-end stub); on a
        // one-way street, its way
        const od = N.owDir(a.kind, ni);
        if (od) a.dir = od;
        else if (vi === 0) a.dir = 1; else if (vi === last) a.dir = -1;
        else {
          const fw = N.linesAt(a.kind, M.p[last], ni).length > 0 || M.len - M.L[vi] > 60, bk = N.linesAt(a.kind, M.p[0], ni).length > 0 || M.L[vi] > 60;
          a.dir = fw && !bk ? 1 : bk && !fw ? -1 : Math.random() < 0.5 ? 1 : -1;
        }
      } else {
        // a dead end (the end of a drive): turn back once; at the next one this agent is done and leaves (recycled out of
        // sight) instead of pacing back and forth
        a.ends = (a.ends || 0) + 1;
        a.s = Math.max(0, Math.min(L.len, a.s));
        // no U-turn on a one-way street: a car or bus with no legal way on is done there and leaves unseen
        if (N.owDir(a.kind, a.li)) a.ends = 2;
        if (a.ends >= 2) { a.done = true; a.parked = true; }   // waits there (no pacing) until it can leave unseen
        else a.dir *= -1;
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
  // (hush: a place where something is set up for a while and nobody walks or rides through, src/commence)
  seen(x, z, d) { if (this.hush && this.hush(x, z)) return false; if (d < 12) return true; this.sphC.center.set(x, 1, z); return this.fr.intersectsSphere(this.sphC); }
  // the matrix of someone at (x, z) facing yaw, h as tall as they come
  pose(x, z, yaw, h) { const e = this.o.matrix.elements, c = Math.cos(yaw) * h, s = Math.sin(yaw) * h; e[0] = e[10] = c; e[2] = -s; e[8] = s; e[5] = h; e[12] = x; e[13] = 0; e[14] = z; }
  // One walker this frame: their stride (locked to how fast they really go), the umbrella arm coming up in rain, an idle
  // when they wait; then their instance, and their umbrella in their hand. Returns the umbrella count.
  walker(a, dt, dp, wantU, nu) {
    const B = this.crowd.bank(a.av); if (!B) return nu;
    const C = B.bake.clips;
    a.mv = Math.max(0, Math.min(1, a.mv + (a.go > 0.35 ? dt : -dt) * 3));
    const loco = C[a.style], umb = C.umb;
    a.cyc = (a.cyc + dt * a.mv * a.go / (loco.stride * a.h)) % 1; a.it += dt;
    // umbrellas open (and fold) over half a second; the arm comes up to hold it
    const uT = a.ur < wantU ? 1 : 0; a.uo += Math.sign(uT - a.uo) * Math.min(Math.abs(uT - a.uo), dt * 2.2);
    const uw = a.uo * a.uo * (3 - 2 * a.uo);
    if (!this.seen(a.x, a.z, dp)) return nu;
    this.pose(a.x, a.z, a.yaw, a.h);
    let A = loco, fa = a.cyc * loco.n, Bc = umb, fb = a.cyc * umb.n, w = uw;
    const H5 = a.five > 0 && (a.joy ? C.cheer : C.up);   // (a hand up for you, or both: src/play/people.js)
    if (H5) { if (a.mv < 0.5) { A = C.idle; fa = a.it * C.idle.fps; } Bc = H5; fb = a.it * H5.fps; w = a.five * a.five * (3 - 2 * a.five); }
    else if (a.mv < 1 && uw < 0.5) { A = C.idle; fa = a.it * C.idle.fps; Bc = loco; fb = a.cyc * loco.n; w = a.mv; }
    this.crowd.put(B, this.lodAt(dp), this.o.matrix, A.row, A.n, fa, Bc.row, Bc.n, fb, w);
    if (a.uo > 0.01 && !H5 && nu < this.kinds.ped.cap) {
      // the grip: where the hand is in this frame of the clip(s); the shaft leans to put the canopy over the head
      const H = B.bake.handAt, h = this.uh, hb = this.ua;
      const at = (c, f, v) => { const r = (c.row + (Math.floor(f) % c.n)) * 3; return v.set(H[r], H[r + 1], H[r + 2]); };
      at(A, fa, h); at(Bc, fb, hb); h.lerp(hb, w);
      const top = B.bake.h + 0.1, ax = this.ua.set(-h.x * 0.85, top - h.y, 0.05 - h.z * 0.6).normalize();
      const len = Math.min(1.5, Math.max(0.7, (top - h.y) / (ULEN * Math.max(0.3, ax.y))));
      const uo = a.uo * a.uo * (3 - 2 * a.uo), o = 0.12 + 0.88 * uo; // canopy spreads as it opens
      this.um4.compose(h, this.uq.setFromUnitVectors(this.UP, ax), this.us.set(o, len, o));
      this.um4.premultiply(this.o.matrix);
      this.umb.setMatrixAt(nu, this.um4); this.umb.setColorAt(nu, a.uc); nu++;
    }
    return nu;
  }
  // Push the player out of a standing vehicle's footprint (its body box grown by the player's radius), along the
  // shallower side, unless that would put them inside a wall. Allocates nothing.
  // half as wide and half as long as it is, and whether the player is within m metres of its outline
  half(a, kind) { if (kind === 'bus') return BUS_HALF; const k = a.body || 0; return HALF[k] || (HALF[k] = [CAR_SIZE[CAR_KINDS[k]][0] / 2, CAR_SIZE[CAR_KINDS[k]][1] / 2]); }
  touches(a, kind, m) { const P = this.g.player.pos, H = this.half(a, kind), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), dx = P.x - a.x, dz = P.z - a.z; return Math.abs(dx * fx + dz * fz) < H[1] + m && Math.abs(dx * fz - dz * fx) < H[0] + m; }
  block(a, kind, dt = 0) {
    const pl = this.g.player, P = pl.pos, r = (pl.radius || 0.35) + (pl.riding ? 0.15 : 0);
    const [hw, hl] = this.half(a, kind);
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), dx = P.x - a.x, dz = P.z - a.z;
    let u = dx * fx + dz * fz, v = dx * fz - dz * fx;
    const eu = hl + r, ev = hw + r;
    if (Math.abs(u) >= eu || Math.abs(v) >= ev) return;
    let most = pl.riding ? BUMP : 1.5; if (ev - Math.abs(v) < eu - Math.abs(u)) { v = v < 0 ? -ev : ev; if (pl.riding) most = SCRAPE; } else { u = u < 0 ? -eu : eu; if (pl.riding && pl.speed > 0.5) v += (v < 0 ? -1 : 1) * SLIDE * dt; }   // (on a bike you slip round its corner: nobody stays nose to nose with a car that waits for them to go)
    const nx = a.x + u * fx + v * fz, nz = a.z + u * fz - v * fx;
    if (this.g.collision.inside(nx, nz, P.y)) return;   // pinned against a wall: let it be rather than push through
    P.x = nx; P.z = nz;
    if (pl.speed > most) pl.speed = most;
  }
  update(dt) {
    const P = this.g.player.pos, low = Math.abs(P.y) < 1.5; // traffic ignores you overhead (the board, the suit, a roof) and underground
    const R = rhythm(this.g), cam = this.g.camera;
    cam.updateMatrixWorld(); this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm);
    // when fewer should be out, the extras leave only where nobody sees it (out of frame, or far off), a few a second
    this.dropT += dt; const drops = Math.floor(this.dropT / 0.15); this.dropT -= drops * 0.15;
    // (which of the people about is dressed like you, so that you don't run into yourself)
    const cast = this.crowd.cast, wear = this.g.player.char.outfit;
    if (wear !== this.wear || cast.length !== this.wearN) { this.wear = wear; this.wearN = cast.length; this.walkers.mine = cast.findIndex(id => outfitOf(id.split('~').pop()) === wear); }
    this.walkers.update(dt, P, this.askFor, { title: this.g.state === 'title' || this.g.state === 'pick', hurry: this.hurryOf });
    let nu = 0; const um = this.umb, wantU = R.umbrella;
    let np = 0; const pools = this.pools, lamps = U.uNight.value > 0.3;
    this.crowd.begin();
    for (const a of this.kinds.ped.agents) nu = this.walker(a, dt, Math.sqrt((a.x - P.x) ** 2 + (a.z - P.z) ** 2), wantU, nu);
    um.count = nu; um.visible = nu > 0; if (nu) { um.instanceMatrix.needsUpdate = true; um.instanceColor.needsUpdate = true; }
    this.riders(dt, P, low);
    for (const kind of ['car', 'bus']) {
      const K = this.kinds[kind], want = this.wantOf(kind, K, R);
      // recycle far agents (in place: no per-frame arrays)
      let n = 0, extra = K.agents.length - want - (want > 8 ? 1 : 0), dropped = 0; // a little slack so a count on the edge doesn't churn
      for (let k = 0; k < K.agents.length; k++) {
        const a = K.agents[k], d = Math.hypot(a.x - P.x, a.z - P.z);
        if (d >= K.radius * 1.25) { extra--; continue; }
        // finished agents (stuck between dead ends) leave where nobody sees it
        if (a.done && (d > 60 || !this.walkers.sees(a.x, a.z))) { extra--; continue; }
        if (extra > 0 && dropped < drops && (d > 170 || !this.walkers.sees(a.x, a.z))) { extra--; dropped++; continue; }
        K.agents[n++] = a;
      }
      K.agents.length = n;
      let guard = 0;
      while (K.agents.length < want && guard++ < 6) { const a = this.spawn(kind, P, K.agents.length < 3 ? 15 : 60); if (a) { this.posOn(a); K.agents.push(a); } }
      let i = 0;
      for (const a of K.agents) {
        // vehicles brake for the player
        const dpx = P.x - a.x, dpz = P.z - a.z, dp = Math.hypot(dpx, dpz), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), ahead = dpx * fx + dpz * fz;
        a.stop = low && dp < 9 && ahead > 0 && ahead < 9 ? 0.5 : Math.max(0, a.stop - dt);
        if (this.g.street && this.g.street.redAt && this.g.street.redAt(a.x, a.z, fx, fz)) a.stop = Math.max(a.stop, 0.1); // red light
        // keep a gap behind the vehicle ahead in the same lane
        for (const K2 of [this.kinds.car, this.kinds.bus]) for (const b of K2.agents) {
          if (b === a) continue; const dx = b.x - a.x, dz = b.z - a.z, fwd = dx * fx + dz * fz;
          if (fwd > 0 && fwd < (kind === 'bus' || b.kind === 'bus' ? 13 : 7.5) && Math.abs(dx * fz - dz * fx) < 1.6 && (fx * Math.sin(b.yaw) + fz * Math.cos(b.yaw)) > 0.7) { a.stop = Math.max(a.stop, 0.1); break; }
        }
        if (this.race || a.pull) { this.pullOver(a, dt, dp); if (a.wait) a.stop = Math.max(a.stop, 0.1); }
        this.advance(a, dt); this.posOn(a);
        if (low && a.stop <= 0 && !a.parked && (this.g.player.riding ? dp < 8 && this.touches(a, kind, 0.35) : dp < (kind === 'car' ? 2.2 : 3.2))) this.acts.hitBy(kind, a);   // (a bike can pass a hand's breadth from it)
        // a car or bus standing still (at a light, braking for you, or parked at the end of a drive) is solid
        if (low && (a.stop > 0 || a.parked) && dp < (kind === 'bus' ? 7.5 : 3.8)) this.block(a, kind, dt);
        this.pose(a.x, a.z, a.yaw, 1);
        if (lamps && np < POOLS && (kind === 'car' || kind === 'bus') && !a.parked && dp < 240) {   // (the bus's nose is 3.8 m further out)
          const M = this.um4.copy(this.o.matrix), k = kind === 'bus' ? 3.8 : 0; M.elements[12] += Math.sin(a.yaw) * k; M.elements[14] += Math.cos(a.yaw) * k;
          pools.setMatrixAt(np++, M);
        }
        if (K.batch) this.carAt(K.batch, i, a, dp);
        else { K.m.setMatrixAt(i, this.o.matrix); K.m.setColorAt(i, a.col); }
        i++;
      }
      if (K.batch) { this.carsShown(K.batch, i); continue; }
      K.m.count = i; K.m.instanceMatrix.needsUpdate = true; K.m.instanceColor.needsUpdate = true;
    }
    this.crowd.end();
    pools.count = np; pools.visible = np > 0; if (np) pools.instanceMatrix.needsUpdate = true;
  }
  // the bikes in the picture and their riders; one that runs into you knocks you back
  riders(dt, P, low) {
    const M = this.kinds.bike.m; let i = 0;
    for (const a of this.kinds.bike.agents) {
      const dx = P.x - a.x, dz = P.z - a.z, dp = Math.sqrt(dx * dx + dz * dz);
      if (low && dp < 1.1 && a.go > 1 && Math.abs(dx * a.fz - dz * a.fx) < 0.5) this.acts.hitBy('bike', a);
      a.cr = (a.cr + dt * a.go / (4 * Math.PI * 0.32)) % 1;   // (one turn of the cranks for every two of the wheels: 0.32 m)
      if (!this.seen(a.x, a.z, dp)) continue;
      this.pose(a.x, a.z, a.yaw, 1); M.setMatrixAt(i, this.o.matrix); M.setColorAt(i, a.col); i++;
      const B = this.crowd.bank(a.av), ride = B && B.bake.clips.ride;
      if (ride) this.crowd.put(B, this.lodAt(dp), this.o.matrix, ride.row, ride.n, a.cr * ride.n, ride.row, ride.n, 0, 0);
    }
    M.count = i; if (i) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
  }
}
