// Lamp posts along campus paths and streets, and the light every lamp throws after dark.
//
// OSM maps only 168 lamps, none of them along the Main Quad's paths, so the rest are placed here: acorn-globe posts
// every ~26 m beside footpaths, pedestrian streets and cycleways, and cobra-head street lights along major and
// residential streets, wherever there are buildings within ~150 m (trails through parks and farmland stay dark).
// A spot is skipped if it is on a road or path, inside a building, in water, or too close to another lamp.
//
// Drawing: instanced posts in 320 m cells, a detailed model near the player and a plain one further out (each lamp
// picks its model by its own distance, in the vertex shader, so it is drawn exactly once), plus a soft glow dot for
// every lamp at night, all the way to the horizon, in one draw.
//
// Light: the lamps around the player are drawn on the GPU into a light map, 768 m across, centred on the player
// (half-float RGBA: ground illuminance, × head height, × the direction to the lamps). env.js adds it to every lit
// material after dark, so each lamp lights its pool on the path and the lawn, nearby walls and passers-by, for one
// texture read per pixel instead of a real light per lamp.
//
// Entrances: every door the player can use has a light over it as well (doorLights), and so have the doors landmark
// modules draw (kit.entrance); the lanterns and globes they hang on their buildings (kit.lamp) glow and light what is
// round them, and their free-standing signs have a ground light (kit.signLight), all in the same draws and map.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, fogify } from './env.js';
import { storefrontAprons } from './ground.js';
import { onLandmarks } from './lmwatch.js';
import { geometryView } from './pool.js';
import { lmLamps } from './landmarks/kit.js';

const ACORN = 0, COBRA = 1, OSM = 2, DECO = 3;
const TALL = [4.3, 8.1, 4.5, 5.4];   // how tall each kind stands (m), by type
// candela at the head, head height (m), reach (m), glow size (m)
const LIGHT = { [ACORN]: [50, 3.86, 15, 1.2], [COBRA]: [190, 7.75, 26, 1.8], [OSM]: [55, 4.1, 15, 1.2], [DECO]: [110, 5.0, 19, 1.4] };
// a door's light by its kind: candela, height, reach, how far out from the wall, metres of front each covers (m). All hang
// lower than any street lamp: that is how the glass of a lobby knows it stands behind an entrance (materials.js).
const DOOR = { hero: [27, 3, 11, 1.4, 8], hall: [23, 3, 10, 1.4, 8], shop: [15, 2.8, 8, 1.8, 5], home: [8, 2.5, 6.5, 1.1, 99] };
const HUNG = 1400, DOORS = 2500;   // room for the landmarks' own lamps and for the lights over the doors one can use
const CELL = 320, WIN = 768, WIN_N = 512, SNAP = 24;
const RANGE = { low: [140, 450], medium: [200, 700], high: [260, 1000] };   // detailed model within, any model within (m)
const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- where the lamps go
function placeLamps(game) {
  const { world, collision, surface, buildings } = game;
  // where people live and work: 50 m cells with a building corner in them
  const BC = 50, B = new Set();
  for (const r of buildings.records) for (const [x, z] of r.outer) B.add(Math.floor(x / BC) * 8192 + Math.floor(z / BC));
  const nearB = (x, z) => {
    const gx = Math.floor(x / BC), gz = Math.floor(z / BC);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (B.has((gx + i) * 8192 + gz + j)) return true;
    return false;
  };
  // lamps placed so far, in a 12 m grid
  const LC = 12, G = new Map(), lamps = [];
  const free = (x, z, d) => {
    const r = Math.ceil(d / LC), gx = Math.floor(x / LC), gz = Math.floor(z / LC);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const a = G.get((gx + i) * 8192 + gz + j); if (!a) continue;
      for (const L of a) if ((L.x - x) ** 2 + (L.z - z) ** 2 < d * d) return false;
    }
    return true;
  };
  const add = (L) => { lamps.push(L); const k = Math.floor(L.x / LC) * 8192 + Math.floor(L.z / LC); const a = G.get(k); if (a) a.push(L); else G.set(k, [L]); };
  const ok = (x, z) => surface.road(x, z) < 0 && !collision.inside(x, z);
  // every `spacing` metres along a polyline, starting `phase` in
  const walk = (f, spacing, phase, fn) => {
    let s = phase;
    for (let i = 0; i + 3 < f.length; i += 2) {
      const ax = f[i] / 10, az = f[i + 1] / 10, bx = f[i + 2] / 10, bz = f[i + 3] / 10, len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-3) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      let t = s; for (; t <= len; t += spacing) fn(ax + dx * t, az + dz * t, dx, dz);
      s = t - len;
    }
  };
  const lengthOf = (f) => { let l = 0; for (let i = 0; i + 3 < f.length; i += 2) l += Math.hypot(f[i + 2] - f[i], f[i + 3] - f[i + 1]) / 10; return l; };

  for (const p of world.props.lamp) add({ x: p[0] / 10, z: p[1] / 10, type: OSM, yaw: 0, lx: p[0] / 10, lz: p[1] / 10 });
  // shopping streets (paved out to the kerb, see ground.js) get ornamental black posts with banners, on both sides
  const AG = 24, AP = new Map();
  for (const ap of storefrontAprons(world)) {
    const xs = ap.flat.filter((_, i) => i % 2 === 0), zs = ap.flat.filter((_, i) => i % 2 === 1);
    for (let gx = Math.floor(Math.min(...xs) / 10 / AG); gx <= Math.floor(Math.max(...xs) / 10 / AG); gx++)
      for (let gz = Math.floor(Math.min(...zs) / 10 / AG); gz <= Math.floor(Math.max(...zs) / 10 / AG); gz++) { const k = gx * 8192 + gz; (AP.get(k) || AP.set(k, []).get(k)).push(ap); }
  }
  const onApron = (x, z) => {
    const l = AP.get(Math.floor(x / AG) * 8192 + Math.floor(z / AG)); if (!l) return false;
    for (const ap of l) {
      const ux = ap.b[0] - ap.a[0], uz = ap.b[1] - ap.a[1], L = Math.hypot(ux, uz), u = ((x - ap.a[0]) * ux + (z - ap.a[1]) * uz) / L, v = (x - ap.a[0]) * ap.nx + (z - ap.a[1]) * ap.nz;
      if (u > 0 && u < L && v > 0 && v < ap.d) return true;
    }
    return false;
  };
  // street lights: one side of the street, the arm reaching over the road (both sides on shopping streets)
  world.roads.forEach(([cls, wdm, f], ri) => {
    if (cls > 1) return;
    const spacing = cls === 0 ? 36 : 48, hw = wdm / 20, total = lengthOf(f), side = hash(ri) < 0.5 ? 1 : -1;
    walk(f, 24, total < 24 ? total / 2 : 24 * (0.3 + 0.4 * hash(ri + 0.5)), (x, z, dx, dz) => {
      if (!nearB(x, z)) return;
      for (const sd of [side, -side]) {
        const nx = -dz * sd, nz = dx * sd, px = x + nx * (hw + 0.55), pz = z + nz * (hw + 0.55);
        if (!onApron(px, pz) || !free(px, pz, 16) || !ok(px, pz)) continue;
        add({ x: px, z: pz, type: DECO, yaw: Math.atan2(nz, -nx), lx: px - nx * 0.75, lz: pz - nz * 0.75 });
      }
    });
    walk(f, spacing, total < spacing ? total / 2 : spacing * (0.3 + 0.4 * hash(ri + 0.5)), (x, z, dx, dz) => {
      if (!nearB(x, z)) return;
      for (const sd of [side, -side]) for (const off of [hw + 0.9, hw + 2.4]) {
        const nx = -dz * sd, nz = dx * sd, px = x + nx * off, pz = z + nz * off;
        if (!free(px, pz, 20)) return;
        if (!ok(px, pz) || onApron(px, pz)) continue;
        add({ x: px, z: pz, type: COBRA, yaw: Math.atan2(nz, -nx), lx: px - nx * 2.05, lz: pz - nz * 2.05 });   // light under the head
        return;
      }
    });
  });
  // path lamps: acorn globes beside footpaths (not sidewalks), pedestrian streets and cycleways
  world.roads.forEach(([cls, wdm, f], ri) => {
    if (!(cls === 3 || cls === 5 || (cls === 4 && wdm >= 20))) return;
    const spacing = 26, hw = wdm / 20, total = lengthOf(f), side = hash(ri * 1.7) < 0.5 ? 1 : -1;
    walk(f, spacing, total < spacing ? total / 2 : spacing * (0.3 + 0.4 * hash(ri + 0.25)), (x, z, dx, dz) => {
      if (!nearB(x, z) || !free(x, z, 15)) return;
      for (const sd of [side, -side]) for (const off of [hw + 0.6, hw + 1.4]) {
        const px = x - dz * sd * off, pz = z + dx * sd * off;
        if (!free(px, pz, 15)) return;
        if (!ok(px, pz)) continue;
        add({ x: px, z: pz, type: ACORN, yaw: 0, lx: px, lz: pz });
        return;
      }
    });
  });
  for (const L of lamps) if (L.type !== OSM) L.cid = collision.addCircle(L.x, L.z, L.type === COBRA ? 0.17 : 0.15, L.type === COBRA ? 8 : L.type === DECO ? 5.5 : 4.5, 6);
  return lamps;
}

// The entrances of the plain buildings (buildings.js), as [x, z, candela, height, reach] each: the lamp drawn by the
// door of a house or a hall lights its step, and shop windows light the pavement in front of them, wherever a street or
// a path runs past.
function townLights({ buildings, surface }) {
  const out = [], put = (D, x, z) => out.push([x, z, D[0], D[1], D[2]]), way = (x, z) => surface.road(x, z) >= 0;
  for (const r of buildings.records) {
    if (r.lantern) { const D = r.lantern === 2 ? DOOR.hall : DOOR.home, [x, z, nx, nz] = r.door; put(D, x + nx * D[3], z + nz * D[3]); }
    if (!r.shops) continue;
    const [, , , off, per] = DOOR.shop, o = r.outer, n = o.length;
    let A = 0; for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    for (let i = 0; i < n; i++) {
      const p = o[i], q = o[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 5) continue;
      const s = (A > 0 ? 1 : -1) / L, nx = (q[1] - p[1]) * s, nz = -(q[0] - p[0]) * s, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (!way(mx + nx * 3, mz + nz * 3) && !way(mx + nx * 6, mz + nz * 6) && !way(mx + nx * 9, mz + nz * 9)) continue;
      for (let k = 0, m = Math.max(1, Math.round(L / per)); k < m; k++) { const t = (k + 0.5) / m; put(DOOR.shop, p[0] + (q[0] - p[0]) * t + nx * off, p[1] + (q[1] - p[1]) * t + nz * off); }
    }
  }
  return out;
}

// ---------------------------------------------------------------- models
function colored(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const cyl = (r0, r1, h, x, y, z, hex, s = 8) => colored(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y, z), hex);
const box = (w, h, d, x, y, z, hex) => colored(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const POST = '#1b1d20', GLOBE = '#fff4dc', POLE = '#7b8085', HEAD = '#8c9196';   // GLOBE marks what glows at night
function acornGeo(far) {
  if (far) return mergeGeometries([cyl(0.07, 0.1, 3.62, 0, 1.81, 0, POST, 4), colored(new THREE.OctahedronGeometry(0.25).scale(1, 1.25, 1).translate(0, 3.86, 0), GLOBE)]);
  return mergeGeometries([
    cyl(0.13, 0.17, 0.45, 0, 0.225, 0, POST, 8), cyl(0.055, 0.075, 3.0, 0, 1.95, 0, POST, 7), cyl(0.11, 0.07, 0.14, 0, 3.52, 0, POST, 8),
    colored(new THREE.SphereGeometry(0.23, 10, 8).scale(1, 1.25, 1).translate(0, 3.86, 0), GLOBE), cyl(0.035, 0.11, 0.13, 0, 4.21, 0, POST, 7),
  ]);
}
// a cobra-head street light; the arm points along +x
function cobraGeo(far) {
  if (far) return mergeGeometries([cyl(0.09, 0.14, 8.0, 0, 4.0, 0, POLE, 4), box(2.0, 0.1, 0.1, 1.0, 7.92, 0, POLE), box(0.62, 0.16, 0.3, 2.05, 7.88, 0, HEAD), box(0.5, 0.03, 0.22, 2.05, 7.79, 0, GLOBE)]);
  return mergeGeometries([
    cyl(0.2, 0.24, 0.45, 0, 0.225, 0, POLE, 8), cyl(0.085, 0.13, 7.6, 0, 4.2, 0, POLE, 8),
    box(1.9, 0.09, 0.09, 0.95, 7.92, 0, POLE), colored(new THREE.BoxGeometry(0.94, 0.05, 0.05).rotateZ(0.56).translate(0.5, 7.62, 0), POLE),
    box(0.66, 0.16, 0.32, 2.05, 7.9, 0, HEAD), box(0.52, 0.03, 0.24, 2.05, 7.81, 0, GLOBE),
  ]);
}

// a shopping-street lamp: black fluted post, a scrolled arm with a hanging lantern over the kerb (+x), and a pair of
// banners (orange and navy) on brackets facing along the street
const BAN_O = '#e0562c', BAN_N = '#1c2c4c';
function decoGeo(far) {
  if (far) return mergeGeometries([cyl(0.07, 0.11, 5.2, 0, 2.6, 0, POST, 4), box(0.75, 0.06, 0.06, 0.38, 5.15, 0, POST), colored(new THREE.OctahedronGeometry(0.2).scale(1, 1.3, 1).translate(0.75, 4.92, 0), GLOBE),
    box(0.55, 1.2, 0.02, -0.33, 3.5, 0, BAN_O)]);
  const parts = [
    cyl(0.17, 0.2, 0.55, 0, 0.275, 0, POST, 10), cyl(0.12, 0.15, 0.16, 0, 0.62, 0, POST, 10), cyl(0.065, 0.085, 4.5, 0, 2.95, 0, POST, 10),
    cyl(0.1, 0.075, 0.1, 0, 5.2, 0, POST, 8), colored(new THREE.SphereGeometry(0.07, 8, 6).translate(0, 5.3, 0), POST),
    // arm with a scroll brace, the lantern hanging from its tip
    box(0.82, 0.05, 0.05, 0.41, 5.18, 0, POST), colored(new THREE.TorusGeometry(0.16, 0.018, 4, 10, Math.PI * 1.5).translate(0.22, 4.98, 0), POST),
    cyl(0.012, 0.012, 0.12, 0.78, 5.1, 0, POST, 4), colored(new THREE.ConeGeometry(0.24, 0.2, 10).translate(0.78, 4.98, 0), POST),
    cyl(0.17, 0.11, 0.3, 0.78, 4.73, 0, GLOBE, 10), cyl(0.06, 0.03, 0.08, 0.78, 4.54, 0, POST, 8),
    // banner brackets and the two banners (one each side of the post, in the plane across the street)
    box(0.62, 0.035, 0.035, -0.31, 4.3, 0, POST), box(0.62, 0.035, 0.035, -0.31, 2.82, 0, POST),
    box(0.56, 1.42, 0.018, -0.34, 3.56, 0.0, BAN_O), box(0.56, 0.12, 0.02, -0.34, 4.15, 0.0, BAN_N), box(0.56, 0.12, 0.02, -0.34, 2.97, 0.0, BAN_N),
  ];
  return mergeGeometries(parts);
}

// the posts' material: each instance hides itself when it belongs to the other model (by its distance to the player)
const LOD = { value: new THREE.Vector4(0, 0, 200, 700) };
function lampMaterial(side) {
  const uSide = { value: side };
  return fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 }), (shader) => {
    shader.uniforms.uNight = U.uNight; shader.uniforms.uLod = LOD; shader.uniforms.uLodSide = uSide;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; uniform vec4 uLod; uniform float uLodSide;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = step(0.95, color.r) * step(0.9, color.g);
        { float ld = distance(instanceMatrix[3].xz, uLod.xy);
          if (uLodSide > 0.0 ? ld > uLod.z : (ld <= uLod.z || ld > uLod.w)) transformed = vec3(0.0); }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.78, 0.5) * vGlow * (0.15 + uNight * 3.5);');
  });
}

// add colour, keep the destination alpha (it marks the sky for the post-processing pass)
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

export class Lamps {
  static TALL = TALL;
  constructor(game) {
    this.g = game;
    const t0 = performance.now();
    const lamps = this.lamps = placeLamps(game);
    this.placeMs = performance.now() - t0;
    const q = game.quality.key; this.range = RANGE[q] || RANGE.high;
    const group = this.group = new THREE.Group(); group.name = 'lamps';

    // ---- posts, in cells
    const cells = new Map();
    for (const L of lamps) {
      if (L.type === OSM) continue;   // props.js draws the OSM lamps
      const k = Math.floor(L.x / CELL) * 8192 + Math.floor(L.z / CELL);
      let c = cells.get(k); if (!c) cells.set(k, c = { x: (Math.floor(L.x / CELL) + 0.5) * CELL, z: (Math.floor(L.z / CELL) + 0.5) * CELL, l: [[], [], [], []] });
      c.l[L.type].push(L);
    }
    const geo = [[acornGeo(false), acornGeo(true)], [cobraGeo(false), cobraGeo(true)], null, [decoGeo(false), decoGeo(true)]];
    const matNear = lampMaterial(1), matFar = lampMaterial(-1), o = new THREE.Object3D();
    this.cells = [];
    for (const c of cells.values()) {
      for (const type of [ACORN, COBRA, DECO]) {
        const ls = c.l[type]; if (!ls.length) continue;
        // (a view of the shared post models each: pool.js geometryView)
        const near = new THREE.InstancedMesh(geometryView(THREE, geo[type][0]), matNear, ls.length), far = new THREE.InstancedMesh(geometryView(THREE, geo[type][1]), matFar, ls.length);
        ls.forEach((L, i) => { o.position.set(L.x, 0, L.z); o.rotation.y = L.yaw; o.updateMatrix(); near.setMatrixAt(i, o.matrix); L.mesh = near; L.inst = i; });
        far.instanceMatrix = near.instanceMatrix;   // one buffer for both models
        for (const m of [near, far]) { m.computeBoundingSphere(); m.boundingSphere.radius += 12; m.receiveShadow = true; m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; group.add(m); }   // static, at the origin: skip the per-frame matrix work (a thousand of them)
        near.castShadow = true; far.castShadow = false;
        this.cells.push({ x: c.x, z: c.z, near, far });
      }
    }

    // ---- a glow dot for every lamp at night
    const n = this.n = lamps.length, pos = new Float32Array((n + HUNG) * 3), size = new Float32Array(n + HUNG);
    lamps.forEach((L, i) => { const [, h, , s] = LIGHT[L.type]; pos.set([L.lx, h, L.lz], i * 3); size[i] = s; });
    const pg = this.glowGeo = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    pg.setDrawRange(0, n);
    this.glowU = { uK: { value: 0 }, uScale: { value: 400 }, uFogP: U.uFogP, uCamPos: U.uCamPos };
    this.glow = new THREE.Points(pg, new THREE.ShaderMaterial({
      uniforms: this.glowU, transparent: true, depthWrite: false, ...ADD,
      vertexShader: /* glsl */`
        #include <common>
        attribute float aSize; uniform float uScale; uniform vec4 uFogP; uniform vec3 uCamPos; varying float vA; varying float vOwn;
        void main() {
          // a lamp a landmark hangs (size below 0) is dark glass in the building's own mesh: its dot also draws the lit
          // glass, a step nearer the camera than the lamp, so that the wall behind does not cut the glow in half
          vOwn = step(aSize, 0.0);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec4 mv = viewMatrix * ${THREE.ShaderChunk.common.includes('terrainLift') ? 'terrainLift(wp)' : 'wp'};
          mv.xyz *= 1.0 - vOwn * min(0.35, 0.5 * abs(aSize)) / max(length(mv.xyz), 1.0);
          gl_Position = aSize == 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;   // (0: a sign's ground light, not seen)
          float px = uScale * abs(aSize) / max(-mv.z, 0.1), d = length(wp.xyz - uCamPos);
          gl_PointSize = clamp(px, 2.5, mix(40.0, 200.0, vOwn));
          // tiny dots fade rather than shrink below a few pixels; fog swallows far ones; near ones leave it to the globe
          vA = clamp(px / 2.5, 0.35, 1.0) * exp(-max(uFogP.x, 0.0004) * d * 1.4) * mix(0.55, 1.0, smoothstep(30.0, 120.0, d));
        }`,
      fragmentShader: /* glsl */`
        uniform float uK; varying float vA; varying float vOwn;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard;
          vec3 c = vec3(1.0, 0.8, 0.56) * exp(-r * 4.0) * 1.4;
          if (vOwn > 0.5) c = vec3(1.0, 0.82, 0.58) * (2.6 * exp(-r * 22.0) + 0.3 * exp(-r * 4.0) * (1.0 - r));
          gl_FragColor = vec4(c * uK * vA, 1.0);
        }`,
    }));
    this.glow.frustumCulled = false; this.glow.visible = false; this.glow.renderOrder = 2;
    group.add(this.glow);

    // ---- the light map: one quad per lamp, splatted additively into a half-float target around the player
    this.rt = new THREE.WebGLRenderTarget(WIN_N, WIN_N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
    const sg = this.splatGeo = new THREE.InstancedBufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    sg.setIndex([0, 1, 2, 0, 2, 3]);
    // (the lamps first, then the plain buildings' entrances, room for the lamps landmarks hang and for the other doors)
    const town = townLights(game), nt = this.nt = n + town.length;
    const aL = new Float32Array((nt + HUNG + DOORS) * 4), aR = new Float32Array(nt + HUNG + DOORS);
    town.forEach(([x, z, I, h, R], i) => { aL.set([x, z, I, h], (n + i) * 4); aR[n + i] = R; });
    lamps.forEach((L, i) => { const [I, h, R] = LIGHT[L.type]; aL.set([L.lx, L.lz, I, h], i * 4); aR[i] = R; });
    sg.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 4)); sg.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 1));
    sg.instanceCount = nt;
    this.splatU = { uWin: { value: new THREE.Vector3() } };
    const splat = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      uniforms: this.splatU, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`
        attribute vec4 aL; attribute float aR; uniform vec3 uWin; varying vec2 vD; varying vec3 vL;
        void main() {
          vD = position.xy * aR; vL = vec3(aL.z, aL.w, aR);
          gl_Position = vec4((aL.xy + vD - uWin.xy) * uWin.z * 2.0, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */`
        varying vec2 vD; varying vec3 vL;
        void main() {
          float d2 = dot(vD, vD), h = vL.y, d = sqrt(d2);
          float E = vL.x * h / pow(h * h + d2, 1.5) * (1.0 - smoothstep(0.5, 1.0, d / vL.z));
          vec2 dir = d > 0.05 ? -vD / d : vec2(0.0);
          gl_FragColor = vec4(E, E * h, E * dir);
        }`,
    }));
    splat.frustumCulled = false;
    this.splatScene = new THREE.Scene(); this.splatScene.add(splat);
    this.splatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.win = null; this._c = new THREE.Color();
    U.uLampMap.value = this.rt.texture;
    // drawing into a half-float target needs one of these; without them the lamps still glow but throw no light
    const ext = game.renderer.extensions;
    this.mapOK = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');

    game.scene.add(group);

    // A landmark built after the lamps were placed (streaming.js) can put its steps, plaza or walls where a lamp
    // stands: placed with it already there, no lamp would have gone on that spot, so that lamp goes.
    const LG = this.LG = new Map();   // lamps by 16 m cell
    lamps.forEach((L, i) => { if (L.type === OSM) return; const k = Math.floor(L.x / 16) * 65536 + Math.floor(L.z / 16); const a = LG.get(k); if (a) a.push(i); else LG.set(k, [i]); });
    this.hung = 0; this.nDoors = -1; this.doorT = 0;
    this.hang();
    onLandmarks(game, (b, ch) => { this.caughtUp(ch); this.hang(); }, 1);
  }

  // does one of the landmarks' own lamps hang within r metres? (all: or a light over a door they draw)
  lampBy(x, z, r, all = true) { for (const l of lmLamps(this.g.world)) if (l[4] > 9 && (all || !l[5]) && Math.abs(l[0] - x) < r && Math.abs(l[2] - z) < r) return true; return false; }

  // the lamps landmark modules hung since the last look (kit.lamp, kit.entrance, kit.signLight): a glow each, and its
  // light in the map, where it counts as an entrance's (see DOOR) however high it hangs
  hang() {
    const l = lmLamps(this.g.world), to = Math.min(l.length, HUNG); if (to <= this.hung) return;
    const pos = this.glowGeo.getAttribute('position'), size = this.glowGeo.getAttribute('aSize'), aL = this.splatGeo.getAttribute('aL'), aR = this.splatGeo.getAttribute('aR');
    for (; this.hung < to; this.hung++) {
      const [x, y, z, d, I0, door] = l[this.hung], i = this.n + this.hung, k = this.nt + this.hung;
      const h = Math.min(3.1, Math.max(1.6, y)), I = door && this.lampBy(x, z, 5, false) ? 0 : I0 * (h / Math.max(h, y)) ** 2;
      pos.setXYZ(i, x, y, z); size.setX(i, -4 * d);
      aL.setXYZW(k, x, z, I, h); aR.setX(k, I > 0 ? Math.max(8, 2.6 * y) : 0);
    }
    pos.needsUpdate = size.needsUpdate = aL.needsUpdate = aR.needsUpdate = true;
    this.glowGeo.setDrawRange(0, this.n + this.hung); this.splatGeo.instanceCount = this.nt + HUNG + Math.max(0, this.nDoors);
    this.win = null;
  }

  // Entrances: every other door the player can use (interiors/index.js: the landmarks' own, halls, shops, homes) has a
  // light a step out from its wall, so after dark the steps, the path up to it and the wall round it are lit; a shop has them
  // along its whole front, over the pavement. Doors come and go as landmarks are built, so this runs again when their
  // number changes (only after dark: by day the lights are out anyway).
  doorLights(I) {
    const aL = this.splatGeo.getAttribute('aL'), aR = this.splatGeo.getAttribute('aR'), i0 = this.nt + HUNG; let k = 0;
    for (const d of I.doors) {
      const D = DOOR[d.kind], bi = d.shop ? this.g.world.street.shops[d.shop.i][9] : I.bOf(d), x = d.ox ?? d.x, z = d.oz ?? d.z;
      if (!D || (d.kind === 'hero' && bi === undefined)) continue;   // (a hatch in the ground has none)
      const r = bi === undefined ? null : this.g.buildings.records[bi];
      if (d.own || (r && (d.shop ? r.shops : r.lantern && Math.abs(r.door[0] - x) + Math.abs(r.door[1] - z) < 3))) continue;   // a plain building's own: in townLights
      if (!d.shop && this.lampBy(x, z, 5)) continue;   // the landmark hung its own
      const [cd, h, R, out, per] = D, m = d.kind === 'shop' ? Math.max(1, Math.round(2 * d.half / per)) : 1;
      for (let j = 0; j < m && k < DOORS; j++, k++) {
        const s = ((j + 0.5) / m - 0.5) * 2 * d.half;
        aL.setXYZW(i0 + k, x + d.nx * out - d.nz * s, z + d.nz * out + d.nx * s, cd, h); aR.setX(i0 + k, R);
      }
    }
    aL.needsUpdate = aR.needsUpdate = true;
    this.nDoors = k; this.splatGeo.instanceCount = i0 + k; this.win = null;
  }

  // take out the posts (and their glow and light) standing within r m of these spots, e.g. right in front of a
  // building's entrance; OSM lamps are props.js's and stay
  clearAround(pts, r = 6) {
    const hit = new Set();
    for (const [x, z] of pts) for (let gx = Math.floor((x - r) / 16); gx <= Math.floor((x + r) / 16); gx++) for (let gz = Math.floor((z - r) / 16); gz <= Math.floor((z + r) / 16); gz++)
      for (const i of this.LG.get(gx * 65536 + gz) || []) { const L = this.lamps[i]; if (L.mesh && (L.x - x) ** 2 + (L.z - z) ** 2 < r * r) hit.add(i); }
    return this.takeOut([...hit]);
  }
  // lamps (by index) taken out: post, glow, light and the post's blocker
  takeOut(hit) {
    if (!hit.length) return 0;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), size = this.glowGeo.getAttribute('aSize'), aL = this.splatGeo.getAttribute('aL'), C = this.g.collision;
    for (const i of hit) {
      const L = this.lamps[i]; if (!L.mesh) continue;
      L.mesh.setMatrixAt(L.inst, zero); L.mesh.instanceMatrix.needsUpdate = true; L.mesh = null; size.setX(i, 0); aL.setZ(i, 0);
      if (L.cid != null && C) { C.remove(L.cid); L.cid = null; }
    }
    size.needsUpdate = true; aL.needsUpdate = true;
    this.win = null;   // (the light map is drawn again)
    return hit.length;
  }
  // Out of the way for a while: every lamp out(x, z, how tall) says yes to loses post, glow and light until hide(null) (a
  // game whose course runs through them: lane/index.js). OSM lamps are props.js's: it is asked as well.
  hide(out) {
    const size = this.glowGeo.getAttribute('aSize'), aL = this.splatGeo.getAttribute('aL'), put = (L, m) => { L.mesh.setMatrixAt(L.inst, m); L.mesh.instanceMatrix.needsUpdate = true; };
    for (const [i, m, s, l] of this.away || []) { const L = this.lamps[i]; if (L.type !== OSM) { if (!L.mesh) continue; put(L, m); } size.setX(i, s); aL.setZ(i, l); }   // (one taken out for good meanwhile stays out)
    this.away = [];
    if (out) this.lamps.forEach((L, i) => {
      if ((L.type !== OSM && !L.mesh) || !(out(L.x, L.z, TALL[L.type]) || out(L.lx, L.lz, TALL[L.type]))) return; let m = null;
      if (L.mesh) { L.mesh.getMatrixAt(L.inst, m = new THREE.Matrix4()); put(L, new THREE.Matrix4().makeScale(0, 0, 0)); } this.away.push([i, m, size.getX(i), aL.getZ(i)]); size.setX(i, 0); aL.setZ(i, 0);
    });
    const P = this.g.props; if (P && P.hideLamps) P.hideLamps(out && ((x, z) => out(x, z, TALL[OSM])));
    size.needsUpdate = aL.needsUpdate = true; this.win = null; return this.away.length;
  }
  // the lamps standing inside blockers a batch of landmarks put up (as placeLamps: a spot inside any blocker is skipped)
  caughtUp(ch) {
    const C = this.g.collision, hit = new Set();
    for (const p of ch.added) {
      for (let gx = Math.floor(p.minx / 16); gx <= Math.floor(p.maxx / 16); gx++) for (let gz = Math.floor(p.minz / 16); gz <= Math.floor(p.maxz / 16); gz++) {
        for (const i of this.LG.get(gx * 65536 + gz) || []) {
          const L = this.lamps[i];
          if (!L.mesh || hit.has(i) || L.x < p.minx || L.x > p.maxx || L.z < p.minz || L.z > p.maxz) continue;
          if (C.constructor.pip(L.x, L.z, p.outer) && !p.holes.some(h => C.constructor.pip(L.x, L.z, h)) && C.blocks(p, L.x, L.z)) hit.add(i);
        }
      }
    }
    return this.takeOut([...hit]);
  }

  update(dt, focus) {
    const g = this.g, [nearR, farR] = this.range;
    LOD.value.set(focus.x, focus.z, nearR, farR);
    for (const c of this.cells) {
      const dx = c.x - focus.x, dz = c.z - focus.z, dc = Math.sqrt(dx * dx + dz * dz);   // (not Math.hypot: it allocates)
      const d = Math.max(0, dc - CELL * 0.7072);   // to the cell's nearest corner (about)
      c.near.visible = d < nearR; c.far.visible = d < farR && dc + CELL * 0.7072 > nearR;
    }
    const k = ss(U.uNight.value, 0.3, 0.7);
    U.uLampK.value = this.mapOK ? k : 0;
    this.glowU.uK.value = k; this.glow.visible = k > 0.01;
    if (this.glow.visible) {
      const r = g.renderer, P = g.camera.projectionMatrix.elements;
      this.glowU.uScale.value = r.domElement.height * P[5] * 0.5;
    }
    if (k <= 0 || !this.mapOK) return;
    const I = g.interiors;
    if (I && I.doors.length !== this.doorN && (this.doorT -= dt) <= 0) { this.doorN = I.doors.length; this.doorT = 2; this.doorLights(I); }
    // the light map follows the player in 24 m steps (whole texels, so nothing shimmers)
    const cx = Math.round(focus.x / SNAP) * SNAP, cz = Math.round(focus.z / SNAP) * SNAP;
    if (this.win && this.win[0] === cx && this.win[1] === cz) return;
    this.win = [cx, cz];
    this.splatU.uWin.value.set(cx, cz, 1 / WIN);
    U.uLampWin.value.set(cx, cz, 1 / WIN);
    const r = g.renderer, sm = r.shadowMap, prevRT = r.getRenderTarget(), prevA = r.getClearAlpha(), au = sm.autoUpdate, nu = sm.needsUpdate;
    r.getClearColor(this._c);
    sm.autoUpdate = false; sm.needsUpdate = false;   // (no shadows here, and the scene's own update must not be used up)
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(true, false, false);
    r.render(this.splatScene, this.splatCam);
    r.setRenderTarget(prevRT); r.setClearColor(this._c, prevA);
    sm.autoUpdate = au; sm.needsUpdate = nu;
  }
}
