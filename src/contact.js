// Contact shade: the soft dark patch right under a shoe, a tyre, a post or a trunk.
//
// The sun's shadow puts things on the ground, but only in the sun: in a building's shade, under a closed sky and at night
// nothing darkened the ground under anyone, so people, bikes, lamp posts and cars seemed to float (High's ambient
// occlusion is too coarse for a shoe, and Low and Medium have none). Here every one of them gets a flat ellipse on the
// ground, all in one draw call: two under a person near by (each follows its foot, and fades as the foot lifts), one
// long one under a person further off, a narrow one under a bike, a wide one under a car.
//
// The patch takes away sky light only, as real contact shade does: where the sun shines on the ground (the near shadow map
// says so, pixel by pixel) just the sky's part of the light is dimmed, so in full sun it is weak, inside the shadow a person
// throws it is whole, and nothing ever gets two shadows. It multiplies what is drawn and leaves alpha alone, so the canvas
// stays opaque and ambient occlusion keeps its share (env.js). Heights come from footing.js.
//
// What moves is gathered every frame. What stands still is gathered every few metres, and mostly from the collision map:
// whatever small thing you can bump into (a lamp post, a bollard, a landmark's bench, plinth or planter, a parked car)
// stands on the ground and has its outline there. Nothing here allocates in a frame.
import * as THREE from 'three';
import { TU } from './terrain.js';
import { U } from './env.js';
import { sunReadGLSL } from './sunshadow.js';
import { sole } from './footing.js';
import { SHADE } from './layers.js';
import { footDims } from './player.js';
import { PARKED } from './landmarks/car-kit.js';

// How many patches at once and how far out (metres), by preset; two under each person within `feet`.
const PRESETS = {
  low: { cap: 220, still: 90, far: 38, feet: 11 },
  medium: { cap: 320, still: 140, far: 46, feet: 14 },
  high: { cap: 480, still: 200, far: 56, feet: 17 },
};
// Under what: half the patch's length and half its width (metres), the share of the sky's light it takes away in the
// middle, and over how many metres it fades out towards its rim (1 on a small one: from the middle on).
const SHOE = [0.31, 0.215, 0.84, 1], BODY = [0.5, 0.3, 0.6, 1], BIKE = [0.98, 0.2, 0.58, 0.6], CAR = [2.62, 1.22, 0.72, 0.9], BUS = [6.6, 1.7, 0.74, 1.2];
// round a thing's own outline: how far the shade reaches out, its strength and its fade (half gone at the outline's end, so
// a wall in pieces has no dark joints); outlines up to REACH metres (half their length) are things, bigger ones buildings
const RIM = 0.25, THING = 0.62, FADE = 0.5, REACH = 3.2;
// street:props pieces (streetlife.js) one can walk through, which the collision map does not know: half their measure along
// the way they face and across it, with the shade round them
const STREET = { hydrant: [0.42, 0.42], can: [0.55, 0.55], box: [0.5, 0.45], meter: [0.24, 0.24], bench: [0.48, 1.15], aframe: [0.5, 0.42], cafe: [1, 1], cafeUmb: [1, 1] };

const VS = /* glsl */`
#include <common>
attribute vec4 aAt, aEl;                 // x, y, z, strength; half length along its way (x, z), half width, fade
uniform mat4 uSunM; uniform vec4 uSunP, uFogP; uniform vec4 uFarC;
varying vec2 vQ; varying vec3 vK, vSun;
void main() {
  vec2 a = aEl.xy; float l = length(a); vec2 n = vec2(-a.y, a.x) / l * aEl.z;
  vec4 w = terrainLift(vec4(aAt.x + a.x * position.x + n.x * position.y, aAt.y, aAt.z + a.y * position.x + n.y * position.y, 1.0));
  vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
  vQ = position.xy; vK = vec3(aAt.w * exp(-uFogP.x * length(mv.xyz)), max(vec2(0.0), 1.0 - aEl.w / vec2(l, aEl.z)));
  // asked a texel off the ground, like everything one-sided (sunshadow.js)
  vSun = (uSunM * vec4(w.x, w.y + uFarC.w, w.z, 1.0)).xyz; vSun.z += uSunP.y;
}`;
const FS = (sun) => /* glsl */`
#include <common>
${sun ? sunReadGLSL() : ''}
uniform vec4 uSunP;                      // the sun's share of the light on open ground, depth bias, map size
varying vec2 vQ; varying vec3 vK, vSun;
void main() {
  vec2 d = max(abs(vQ) - vK.yz, 0.0) / (1.0 - vK.yz); float r = dot(d, d), f = max(0.0, 1.0 - r); f *= f;
  #ifdef SUN_MAP
  if (uSunP.x > 0.0 && f > 0.0) {
    vec2 e = abs(vSun.xy - 0.5); float lit = max(e.x, e.y) < 0.495 ? max(0.0, shadowBox(uSunMap, uSunP.z, vSun) * 1.43 - 0.43) : 1.0;
    f *= 1.0 - uSunP.x * lit * smoothstep(0.1, 0.55, r);   // (right against the sole the sun does not reach either)
  }
  #endif
  float m = 1.0 - vK.x * f;
  if (uSkyShare < 0.5) m = pow(m, 0.4545);   // (no post-processing: what it multiplies are finished colours, not light)
  gl_FragColor = vec4(vec3(m), 1.0);
}`;

export class Contact {
  constructor(game) {
    this.g = game; const P = this.P = PRESETS[game.quality.key] || PRESETS.high;
    this.sunny = !!(game.renderer.shadowMap.enabled && TU.uSunMap && TU.uSunMap.value);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(P.cap * 8), 8, 1).setUsage(THREE.DynamicDrawUsage); this.a = this.buf.array;
    g.setAttribute('aAt', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); g.setAttribute('aEl', new THREE.InterleavedBufferAttribute(this.buf, 4, 4));
    g.instanceCount = 0;
    this.uSunM = { value: new THREE.Matrix4() }; this.uSunP = { value: new THREE.Vector4(0, 0, 1024, 0) };
    const m = new THREE.ShaderMaterial({
      uniforms: { ...TU, uSunM: this.uSunM, uSunP: this.uSunP, uFogP: U.uFogP }, vertexShader: VS, fragmentShader: FS(this.sunny), side: THREE.DoubleSide, toneMapped: false,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,   // (over the paths, which lean towards the camera themselves)
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'contact'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.matrixAutoUpdate = false;
    game.scene.add(this.mesh);
    this.n = this.nStill = 0; this.range = { start: 0, count: 0 }; this.on = true;
    this.sx = this.sz = 1e9; this.ver = -1; this.st = null; this.R = P.far;
    this.S = new Float32Array(5); this.v = new Float64Array(9); this.cx = this.cy = this.cz = this.vx = this.vy = this.vz = 0; this._d = new THREE.Vector3(); this._m = new THREE.Matrix4();
    this._near = (b) => { if (b.lods[0].n) this.crowd(b.bake, b.lods[0]); }; this._rest = (b) => { for (let l = 1; l < 3; l++) if (b.lods[l].n) this.crowd(b.bake, b.lods[l]); };
    this._peer = (r) => { if (r.obj.visible && !r.sitting) this.player(r.obj, r.char, r.riding && !r.boarding, r.boarding, r.pos.y, r.facing); };
    this._tree = (x, z, h) => { const r = 0.42 + 0.022 * h; this.stand(x, NaN, z, 1, 0, r, r, THING, r); };
    this._rack = (x, y, z, dx, dz) => this.stand(x, y, z, dx, dz, BIKE[0], BIKE[1], BIKE[2], BIKE[3]);
    this.q = 0; this.gid = null; this.list = PARKED;
  }

  // ---------------------------------------------------------------- one patch
  // The patch written in v goes in, if it can be seen: x, the ground's height there, z, strength, the way it lies (a unit
  // vector), half its length and width, its fade. (By way of v, not handed over: this runs hundreds of times a frame, and
  // numbers handed to a function may be put on the heap.) sill: on a floor or a roof, where no grass grows.
  lay(sill) {
    const v = this.v, w = v[3], far = this.P.far; if (this.n >= this.P.cap || !(w > 0.02)) return;
    const x = v[0], y = v[1], z = v[2], X = x - this.cx, Y = y - this.cy, Z = z - this.cz, d = Math.sqrt(X * X + Y * Y + Z * Z), a = v[6];
    if (d > far || X * this.vx + Y * this.vy + Z * this.vz < -a - 0.5) return;       // too far off to see, or behind the camera
    const o = this.n++ * 8, A = this.a;
    A[o] = x; A[o + 1] = sill ? y + SHADE.over : this.over(x, z, y); A[o + 2] = z;
    A[o + 3] = w * (d > far * 0.7 ? (far - d) / (far * 0.3) : 1); A[o + 4] = v[4] * a; A[o + 5] = v[5] * a; A[o + 6] = v[7]; A[o + 7] = v[8];
  }
  // a hair above the ground (amid the blades on a lawn, which hide what lies under them)
  over(x, z, h) { const G = this.g.grass; return h + (G && G.on && G.maskAt(x, z) > 127 ? SHADE.blades : SHADE.over); }
  // ... with the measures s = [half length, half width, strength, fade]; v[3] is the share of that strength
  as(s, sill) { const v = this.v; v[3] *= s[2]; v[6] = s[0]; v[7] = s[1]; v[8] = s[3]; this.lay(sill); }
  put(x, y, z, w, dx, dz, s, sill) { const v = this.v; v[0] = x; v[1] = y; v[2] = z; v[3] = w; v[4] = dx; v[5] = dz; this.as(s, sill); }

  // ---------------------------------------------------------------- people
  // One or two patches for whoever `char` is, whose feet are where its bones are. floor: the ground's height under it, or
  // NaN to ask for it foot by foot.
  person(char, floor, x, z) {
    const X = x - this.cx, Z = z - this.cz; if (X * X + Z * Z > this.P.far * this.P.far) return;
    const dims = footDims(char), S = this.S; let low = 1e9, y0 = 0;
    for (let i = 0; i < 2; i++) {
      sole(char.legs[i].foot, dims, S, 0);
      let y = floor === floor ? floor : this.g.surface.height(S[0], S[2]); if (y > S[1] + 0.1) y = S[1];   // (over a planter's rim)
      const up = Math.max(0, S[1] - y - 0.012), l = Math.sqrt(S[3] * S[3] + S[4] * S[4]) || 1;
      if (up < low) { low = up; y0 = y; }
      const k = 1 - up / 0.32; if (k > 0) this.put(S[0], y, S[2], k * k, S[3] / l, S[4] / l, SHOE, floor === floor);
    }
    // off the ground: the whole body's, softer and wider the higher it is
    if (low > 0.04 && low < 1.8) { const v = this.v; v[0] = x; v[1] = y0; v[2] = z; v[3] = 0.5 * Math.min(1, (low - 0.04) / 0.2) * (1 - low / 1.8); v[4] = 1; v[5] = 0; v[6] = v[7] = 0.42 + 0.25 * low; v[8] = 2; this.lay(floor === floor); }
  }
  // you, or another player, in whatever way you are getting about. y: how high above the flat plane
  player(obj, char, riding, boarding, y, facing, floor = NaN) {
    const p = obj.position, fx = Math.sin(facing), fz = -Math.cos(facing);
    if (riding) { this.put(p.x, this.g.surface.height(p.x, p.z), p.z, 1, fx, fz, BIKE); return; }
    if (boarding) {   // the board hovers: a soft one below it (floor: the roof or street under it)
      const h = floor === floor ? floor : this.g.surface.height(p.x, p.z), up = Math.max(0, y - h), v = this.v;
      v[0] = p.x; v[1] = h; v[2] = p.z; v[3] = 0.6 * Math.max(0, 1 - up / 3); v[4] = fx; v[5] = fz; v[6] = 0.75 + 0.15 * up; v[7] = 0.3 + 0.2 * up; v[8] = 2; this.lay(floor === floor); return;
    }
    this.person(char, floor, p.x, p.z);
  }
  you() {
    const g = this.g, P = g.player, air = g.gadgets && g.gadgets.air, m = air && air.mode;
    if (!P.obj.visible || P.sitting || m === 'hidden' || m === 'puppet' || m === 'wall' || !P.char.root.visible) return;
    const p = P.obj.position;
    if (g.indoors) this.person(P.char, P.onGround ? p.y : P.surface.height(p.x, p.z), p.x, p.z);
    else if (P.boarding) this.player(P.obj, P.char, false, true, P.pos.y, P.facing, P.surfY > 0.5 ? P.surfY : NaN);
    else if (m === 'roof' || (P.onGround && P.pos.y > 0.3 && !P.riding)) this.person(P.char, p.y, p.x, p.z);   // (up on something: it is right under the shoes)
    else if (P.pos.y < 3) this.player(P.obj, P.char, P.riding, false, P.pos.y, P.facing);
  }
  // the crowd: matrices and moves straight from what it is about to draw (crowd.js, avatars.js bakeCrowd feetAt)
  crowd(bake, L) {
    const E = L.mesh.instanceMatrix.array, A = L.A.array, B = L.B.array, F = bake.feetAt, ride = bake.clips.ride, near = this.P.feet, S = this.S, v = this.v, G = this.g.footing, Q = G.q;
    for (let j = 0, o = 0; j < L.n; j++, o += 16) {
      const a = j * 4; if (ride && A[a] >= ride.row) continue;                         // (on a bike: that has its own)
      const x = E[o + 12], y = E[o + 13], z = E[o + 14], X = x - this.cx, Z = z - this.cz, d = Math.sqrt(X * X + Z * Z);
      const s = E[o + 5], w = F ? Math.min(1, (near - d) / (near * 0.25)) : 0;           // (from one patch to two as they come near)
      v[4] = E[o + 8] / s; v[5] = E[o + 10] / s;
      if (w < 1) { v[0] = x; v[1] = y; v[2] = z; v[3] = w > 0 ? 1 - w : 1; this.as(BODY, false); }
      if (w <= 0) continue;
      for (let i = 0; i < 2; i++) {
        S[0] = S[1] = S[2] = 0; S[3] = 1 - A[a + 3]; this.foot(F, A, a, i); S[3] = A[a + 3]; if (S[3] > 0.001) this.foot(F, B, a, i);
        const k = 1 - Math.max(0, S[1] * s - 0.015) / 0.32; if (k <= 0) continue;
        Q[0] = v[0] = E[o] * S[0] + E[o + 8] * S[2] + x; Q[1] = v[2] = E[o + 2] * S[0] + E[o + 10] * S[2] + z; G.peek();
        v[1] = Q[2] < y + 0.1 ? Q[2] : y; v[3] = k * k * w; this.as(SHOE, false);
      }
    }
  }
  // where sole i is in the clip at a (first row, rows, row), added to S with the weight S[3]
  foot(F, A, a, i) {
    const n = A[a + 1], f = A[a + 2], f0 = Math.floor(f), t = f - f0, r = (A[a] + f0 % n) * 6 + i * 3, q = (A[a] + (f0 + 1) % n) * 6 + i * 3, S = this.S, u = S[3] * (1 - t), v = S[3] * t;
    S[0] += F[r] * u + F[q] * v; S[1] += F[r + 1] * u + F[q + 1] * v; S[2] += F[r + 2] * u + F[q + 2] * v;
  }
  // instances of something that lies along its own z axis, from number i on
  each(E, i, n, s) { const v = this.v; for (let o = i * 16; o < n * 16; o += 16) { v[0] = E[o + 12]; v[1] = E[o + 13]; v[2] = E[o + 14]; v[3] = 1; v[4] = E[o + 8]; v[5] = E[o + 10]; this.as(s, false); } }

  // ---------------------------------------------------------------- what stands still
  // y: the height it stands at, or NaN to ask for it
  stand(x, y, z, dx, dz, a, b, w, fade) {
    const X = x - this.sx, Z = z - this.sz, d = Math.sqrt(X * X + Z * Z), R = this.R; if (d > R) return;
    if (this.n >= this.P.still) { this.full = true; return; }
    const o = this.n++ * 8, A = this.a;
    A[o] = x; A[o + 1] = this.over(x, z, y === y ? y : this.beside(x, z, dx * a, dz * a, b / a)); A[o + 2] = z; A[o + 3] = w * Math.min(1, (R - d) / (R * 0.3)); A[o + 4] = dx * a; A[o + 5] = dz * a; A[o + 6] = b; A[o + 7] = fade;
  }
  // The ground beside a thing whose own foot may be what footing.js sees there: the second lowest of four spots at the
  // patch's rim. (ax, az): half its length, k: its width to its length.
  beside(x, z, ax, az, k) {
    const S = this.g.surface; if (!this.g.footing.inside(x, z)) return S.guess(x, z);
    const p = S.height(x + ax, z + az), q = S.height(x - ax, z - az), r = S.height(x - az * k, z + ax * k), s = S.height(x + az * k, z - ax * k);
    return Math.min(Math.max(Math.min(p, q), Math.min(r, s)), Math.max(p, q), Math.max(r, s));
  }
  // a collider's outline as a patch: [x, z, the way it lies (x, z), half length, half width], or null when it is a building,
  // water, or something that brings its own shade (bare)
  outline(p) {
    const w = (p.maxx - p.minx) / 2, d = (p.maxz - p.minz) / 2, P = p.outer; if (p.rec || p.water || p.bare || p.h < 0.2 || w > REACH || d > REACH) return null;
    let dx = 1, dz = 0, a = w, b = d;
    if (P.length === 4) { const ux = P[1][0] - P[0][0], uz = P[1][1] - P[0][1], vx = P[2][0] - P[1][0], vz = P[2][1] - P[1][1], u = Math.sqrt(ux * ux + uz * uz) || 1e-3; dx = ux / u; dz = uz / u; a = u / 2; b = Math.sqrt(vx * vx + vz * vz) / 2; }
    return [(p.minx + p.maxx) / 2, (p.minz + p.maxz) / 2, dx, dz, a + RIM, b + RIM];
  }
  things(x, z) {
    const C = this.g.collision, c = C.cell, R = this.R, q = ++this.q;
    for (let i = Math.floor((x - R) / c); i <= Math.floor((x + R) / c); i++) for (let j = Math.floor((z - R) / c); j <= Math.floor((z + R) / c); j++) {
      const ids = C.grid.get(i * 100003 + j); if (!ids) continue;
      for (let k = 0; k < ids.length; k++) {
        const p = C.polys[ids[k]]; if (p.shadeQ === q) continue; p.shadeQ = q;
        const f = p.shade === undefined ? (p.shade = this.outline(p)) : p.shade; if (f) this.stand(f[0], NaN, f[1], f[2], f[3], f[4], f[5], THING, FADE);
      }
    }
  }
  gather(x, z) {
    const g = this.g; this.sx = x; this.sz = z;
    for (let go = 0; go < 6; go++) {   // (more than fit: again, less far out)
      this.n = 0; this.full = false;
      this.things(x, z);
      const T = g.trees, E = T.extra; T.forEachNear(x, z, this.R, this._tree);
      for (let i = 0; i < E.length; i++) if (E[i].y > 0.5 && E[i].v !== 6) { const r = 0.4 + 0.02 * E[i].h; this.stand(E[i].x, E[i].y, E[i].z, 1, 0, r, r, THING, r); }   // (those on terraces and roofs; 6: a shrub)
      const st = g.street, D = st && st.stood; if (D) for (let i = 0; i < D.length; i += 5) { const s = this.kind(st, D[i]); if (s) this.stand(D[i + 1], NaN, D[i + 3], Math.sin(D[i + 4]), Math.cos(D[i + 4]), s[0], s[1], THING, FADE); }
      this.parked(PARKED.cars, CAR); this.parked(PARKED.bikes, BIKE);
      const b = g.props.benches; for (let i = 0; i < b.length; i += 4) this.stand(b[i], NaN, b[i + 1], b[i + 2], b[i + 3], 1.15, 0.5, THING, FADE);
      if (g.bikeRacks) g.bikeRacks.near(x, z, this.R, this._rack);
      if (!this.full) { this.R = Math.min(this.P.far, this.R * 1.1); break; }
      this.R *= 0.82;
    }
    this.nStill = this.n;
  }
  // (car-kit.js; on a deck: at its own height)
  parked(C, s) { for (let i = 0; i < C.length; i += 6) this.stand(C[i], C[i + 1] > 0.5 ? C[i + 1] : NaN, C[i + 2], C[i + 3], C[i + 4], s[0] * C[i + 5], s[1], s[2], s[3]); }
  // (streetlife.js names its pieces by number: once, which measure goes with each)
  kind(st, id) {
    if (!this.gid) { this.gid = []; for (const k in st.gid) this.gid[st.gid[k]] = STREET[k] || null; }
    return this.gid[id];
  }

  // ---------------------------------------------------------------- every frame, once everything has moved
  update(dt) {
    const g = this.g, inn = g.indoors, home = inn ? g.interiors.scene : g.scene; if (this.mesh.parent !== home) home.add(this.mesh);
    if (!this.on) { this.mesh.visible = false; return; }
    const c = g.camera.position, d = g.camera.getWorldDirection(this._d); this.cx = c.x; this.cy = c.y; this.cz = c.z; this.vx = d.x; this.vy = d.y; this.vz = d.z;
    const w = !inn && g.terrain ? g.terrain.warp(c.x, c.z) : 0; this.cy -= w;                 // (as high over the flat plane as over the land)
    let from = 0;
    if (inn) { this.n = 0; this.sx = 1e9; }   // (written over: gathered anew once out again)
    else {
      const F = g.footing, P = g.player.pos, X = P.x - this.sx, Z = P.z - this.sz, st = g.street && g.street.stood;
      if (this.cy > this.P.far) { this.n = this.nStill = 0; this.sx = 1e9; }                   // up in the air: none of it can be seen
      else if (X * X + Z * Z > 25 || this.ver !== F.version || this.st !== st) { this.ver = F.version; this.st = st; this.gather(P.x, P.z); from = -1; }
      this.n = this.nStill;
    }
    const s0 = from < 0 ? 0 : this.n;
    this.you();
    if (inn) this.folk(inn);
    else if (this.cy < this.P.far) {
      if (g.mp && g.mp.peers) g.mp.peers.forEach(this._peer);
      const N = g.fun && g.fun.quests && g.fun.quests.npcs; if (N) for (const k in N) { const n = N[k]; if (n.obj.visible && n.char && !n.def.thin) this.person(n.char, NaN, n.x, n.z); }
      const T = g.activities && g.activities.traffic;
      if (T) {
        if (T.crowd) { T.crowd.banks.forEach(this._near); T.crowd.banks.forEach(this._rest); }   // (those near you first)
        const K = T.kinds, B = K.car.batch, M = this._m;
        this.each(K.bike.m.instanceMatrix.array, 0, K.bike.m.count, BIKE); this.each(K.bus.m.instanceMatrix.array, 0, K.bus.m.count, BUS);
        for (let i = 0; i < B.shown; i++) { B.bm.getMatrixAt(i, M); this.each(M.elements, 0, 1, CAR); }
      }
    }
    // hand them over: what moved, and what stands when that was gathered anew
    const n = this.n, geo = this.mesh.geometry; geo.instanceCount = n; this.mesh.visible = n > 0; if (!n) return;
    if (n > s0) { this.range.start = s0 * 8; this.range.count = (n - s0) * 8; this.buf.updateRanges.length = 0; this.buf.updateRanges.push(this.range); this.buf.needsUpdate = true; }
    // the sun: what part of the light on open ground is its own (none at night, under a closed sky and indoors)
    const sun = g.env.sun, E = sun.intensity * g.env.shadowDir.y / Math.PI, sky = 0.42 * g.scene.environmentIntensity, sh = sun.shadow;
    this.uSunP.value.set(this.sunny && !inn && sh.map ? Math.min(0.85, E / (E + sky + 1e-3)) : 0, sh.bias, sh.mapSize.x, 0); this.uSunM.value = sh.matrix;   // (the light's own matrix, which it renews as it draws the map)
  }
  // indoors: whoever stands or walks there
  folk(it) {
    if (it.npcs) for (const n of it.npcs) { const p = n.def.pose; if (p === 'sit' || p === 'type' || p === 'read' || !n.holder.visible || !n.ch.root.visible) continue; const e = n.holder.matrixWorld.elements; this.person(n.ch, e[13], e[12], e[14]); }
  }
}
