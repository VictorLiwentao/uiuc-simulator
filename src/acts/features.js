// World features that activities hang off: Morrow Plots corn, Japan House koi, the Eternal Flame, the frisbee,
// the passing-period rings, and confetti caps for the Alma Mater photo.
import * as THREE from 'three';
import { cutoutCanvas } from '../foliage.js';
import { GROUND } from '../layers.js';
import { layOnGround } from '../landmarks/lay.js';
import { U, fogify } from '../env.js';
import { Collision } from '../collision.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial } from '../materials.js';
import { lmLamps } from '../landmarks/kit.js';
import { GLSL_TEX, texUniforms } from '../textures.js';

const ringOf = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
function bbox(poly) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; }

// ------------------------------------------------------------------------------------------- corn
function cornTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const g = cv.getContext('2d');
  let h = 11; const r = () => (h = (h * 16807) % 2147483647) / 2147483647;
  g.clearRect(0, 0, 128, 512);
  // stalk
  g.fillStyle = '#b39a5a'; g.fillRect(60, 40, 8, 472);
  // drying late-September leaves: gold/tan with a few green
  for (let i = 0; i < 16; i++) {
    const y = 470 - i * 27, s = i % 2 ? 1 : -1, len = 50 + r() * 20;
    g.strokeStyle = r() < 0.25 ? '#8c9a4a' : (r() < 0.5 ? '#c8ae6a' : '#b5975a'); g.lineWidth = 7;
    g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.6, y - 30, 64 + s * len, y + 10 + r() * 20); g.stroke();
  }
  // tassel and ear
  g.strokeStyle = '#d8c28a'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(64, 45); g.lineTo(50 + i * 5, 5 + r() * 10); g.stroke(); }
  g.fillStyle = '#c9a65c'; g.beginPath(); g.ellipse(76, 260, 9, 30, 0.3, 0, 6.28); g.fill();
  return cutoutCanvas(cv);
}
// The Morrow Plots (round 15: laid out as they are, instead of one uniform field). Three plots survive, stacked north
// to south inside a lawn border (the satellite view, Esri World Imagery: the cultivated block is about 44 x 72 m in the
// west part of the fenced lawn, its north two thirds standing corn in late September, the south third darker):
// Plot 3 to the north, continuous corn since 1876; Plot 4 in the middle, corn and soybeans in rotation (corn this
// year); Plot 5 to the south, the three-year rotation (soybeans this year). Each plot is split into subplots for its
// fertility treatments (the University's Morrow Plots pages: each plot quartered and halved; untreated, manured,
// fertilised), so the crop stands at different heights and colours from subplot to subplot, with mown grass alleys
// between the plots and narrow grass paths between the subplots. The exact subplot grid is inferred.
function soyTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  let h = 7; const r = () => (h = (h * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = '#7a6236'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(64, 128); g.quadraticCurveTo(64 + (i - 2) * 10, 80, 40 + i * 12, 30 + r() * 30); g.stroke(); }
  // turning leaves (gold, tan, a few late green) and hairy brown pods
  const LEAF = ['#c9a74a', '#b8913a', '#d4b65c', '#a7863a', '#9a9a48', '#c0a050'];
  for (let i = 0; i < 70; i++) {
    const x = 18 + r() * 92, y = 14 + r() * 92 * (0.4 + 0.6 * (Math.abs(x - 64) / 46 < 0.8 ? 1 : 0.7));
    g.fillStyle = LEAF[Math.floor(r() * LEAF.length)]; g.beginPath(); g.ellipse(x, y, 5 + r() * 4, 3 + r() * 3, r() * 3, 0, 6.28); g.fill();
  }
  g.fillStyle = '#6e5430'; for (let i = 0; i < 26; i++) { const x = 34 + r() * 60, y = 40 + r() * 70; g.beginPath(); g.ellipse(x, y, 1.6, 4, r() * 3, 0, 6.28); g.fill(); }
  return cutoutCanvas(cv);
}
function crossPlanes(w, hgt, segY) {
  const plane = new THREE.PlaneGeometry(w, hgt, 1, segY); plane.translate(0, hgt / 2, 0);
  const merged = [plane, plane.clone().rotateY(Math.PI / 2)].map(g => g.toNonIndexed());
  const geo = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 3], ['uv', 2]]) {
    const a = new Float32Array(merged.reduce((n, g) => n + g.attributes[name].array.length, 0)); let o = 0;
    for (const g of merged) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    geo.setAttribute(name, new THREE.BufferAttribute(a, k));
  }
  const nrm = new Float32Array(geo.attributes.position.array.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return geo;
}
function swayMaterial(map) {   // (one program for both crops: the sway grows with height, so the beans barely move)
  return fogify(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), (shader) => {
    shader.uniforms.uTime = U.uTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float h = position.y / 2.5;
        transformed.x += sin(uTime * 1.7 + ip.x * 0.4 + ip.z * 0.3) * 0.06 * h * h;
        #endif`);
  });
}
// (a chore: chores.js. done gets { poly, mesh })
export function* buildCorn(game, done) {
  const p = game.world.places.find(q => q.n === 'Morrow Plots'); if (!p || !p.poly) return;
  const poly = ringOf(p.poly);
  const b = bbox(poly);
  let hs = 1876; const rnd = () => (hs = (hs * 16807) % 2147483647) / 2147483647;
  // the cultivated block (west part of the fenced lawn, a lawn border all round), three plots with alleys between
  const C = { x0: b.x0 + 4.3, x1: Math.min(b.x1 - 4, b.x0 + 48.3), z0: b.z0 + 7.7, z1: b.z1 - 1.6 };
  const ALLEY = 2.2, PATH = 0.9, NCOL = 4;
  const plotH = (C.z1 - C.z0 - 2 * ALLEY) / 3, colW = (C.x1 - C.x0 - (NCOL - 1) * PATH) / NCOL;
  // per plot: crop and, per subplot (north half then south half, west to east), height and tint (1 = a well-fed stand)
  const PLOTS = [
    { crop: 'corn', h: [[0.6, 1.0, 0.92, 1.04], [0.66, 0.98, 1.06, 0.88]] },     // Plot 3: continuous corn
    { crop: 'corn', h: [[0.78, 1.06, 0.95, 1.0], [0.72, 0.9, 1.08, 1.02]] },     // Plot 4: corn after soybeans
    { crop: 'soy', h: [[0.8, 1.0, 1.1, 0.95], [0.85, 1.05, 0.9, 1.0]] },         // Plot 5: soybeans this year
  ];
  const subs = [];
  PLOTS.forEach((pl, k) => {
    const pz0 = C.z0 + k * (plotH + ALLEY), halfH = (plotH - PATH) / 2;
    for (let row = 0; row < 2; row++) for (let col = 0; col < NCOL; col++) {
      const x0 = C.x0 + col * (colW + PATH), z0 = pz0 + row * (halfH + PATH);
      subs.push({ x0, x1: x0 + colW, z0, z1: z0 + halfH, crop: pl.crop, h: pl.h[row][col] });
    }
  });
  const cornPts = [], soyPts = [];
  for (const sp of subs) {
    const thin = sp.h < 0.75 ? 0.82 : 1;                    // the starved subplots stand thinner as well as shorter
    if (sp.crop === 'corn') {
      // rows run north-south, 0.76 m apart; plants every 0.3 m (thinned for the budget)
      for (let x = sp.x0 + 0.38; x < sp.x1 - 0.2; x += 0.76) for (let z = sp.z0 + 0.3; z < sp.z1 - 0.2; z += 0.42) {
        if (rnd() > thin) continue;
        cornPts.push([x + (rnd() - 0.5) * 0.08, z + (rnd() - 0.5) * 0.15, sp.h]);
      }
    } else {
      for (let x = sp.x0 + 0.38; x < sp.x1 - 0.2; x += 0.76) for (let z = sp.z0 + 0.25; z < sp.z1 - 0.2; z += 0.36) soyPts.push([x + (rnd() - 0.5) * 0.1, z + (rnd() - 0.5) * 0.12, sp.h]);
    }
  }
  yield;
  const ob = new THREE.Object3D(), col = new THREE.Color();
  // corn: the same plant as before; height and a little colour per subplot (starved stands paler and yellower)
  const m = new THREE.InstancedMesh(crossPlanes(0.9, 2.5, 3), swayMaterial(cornTexture()), cornPts.length);
  cornPts.forEach(([x, z, h], i) => {
    ob.position.set(x, 0, z); ob.rotation.y = rnd() * 6.28; const sy = h * (0.88 + rnd() * 0.24); ob.scale.set(0.85 + 0.15 * h, sy, 0.85 + 0.15 * h); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix);
    const pale = Math.max(0, Math.min(1, (1.0 - h) * 2.4));
    m.setColorAt(i, col.setRGB(1.0 + 0.06 * pale, 1.0 - 0.02 * pale, 1.0 - 0.28 * pale).multiplyScalar(0.96 + rnd() * 0.08));
  });
  m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'corn';
  game.scene.add(m);
  yield;
  // soybeans: knee-high bushes turning gold
  if (soyPts.length) {
    const sm = new THREE.InstancedMesh(crossPlanes(0.8, 0.85, 1), swayMaterial(soyTexture()), soyPts.length);
    soyPts.forEach(([x, z, h], i) => { ob.position.set(x, 0, z); ob.rotation.y = rnd() * 6.28; ob.scale.set(1, h * (0.85 + rnd() * 0.3), 1); ob.updateMatrix(); sm.setMatrixAt(i, ob.matrix);
      sm.setColorAt(i, col.setRGB(1, 1, 1).multiplyScalar(0.9 + rnd() * 0.15)); });
    sm.castShadow = true; sm.receiveShadow = true; sm.computeBoundingSphere(); sm.name = 'soybeans';
    game.scene.add(sm);
  }
  yield;
  // the ground: mown grass on the border, the alleys and the paths; tilled soil a shade apart per subplot; and the low
  // rail fence on the outline: one vertex-coloured mesh (flat pieces at most 4 m across, so they follow the land)
  const P = [], N = [], Cc = [];
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const flat = (x0, z0, x1, z1, y, c) => {
    const nx = Math.max(1, Math.ceil((x1 - x0) / 4)), nz = Math.max(1, Math.ceil((z1 - z0) / 4));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
      for (const [x, z] of [[a0, b0], [a0, b1], [a1, b1], [a0, b0], [a1, b1], [a1, b0]]) { P.push(x, y, z); N.push(0, 1, 0); Cc.push(...c); }
    }
  };
  const GR = rgb('#789a45');   // the map's lawn green (the shader cools it as the ground's lawns are)
  // grass: the border round the block, the alleys between plots, the paths between subplots
  flat(b.x0, b.z0, b.x1, C.z0, 0.042, GR); flat(b.x0, C.z1, b.x1, b.z1, 0.042, GR);
  flat(b.x0, C.z0, C.x0, C.z1, 0.042, GR); flat(C.x1, C.z0, b.x1, C.z1, 0.042, GR);
  for (let k = 1; k < 3; k++) { const z = C.z0 + k * plotH + (k - 1) * ALLEY; flat(C.x0, z, C.x1, z + ALLEY, 0.042, GR); }
  for (let k = 0; k < 3; k++) {
    const pz0 = C.z0 + k * (plotH + ALLEY), halfH = (plotH - PATH) / 2;
    flat(C.x0, pz0 + halfH, C.x1, pz0 + halfH + PATH, 0.042, mul3(GR, 1.06));
    for (let c = 1; c < NCOL; c++) { const x = C.x0 + c * colW + (c - 1) * PATH; flat(x, pz0, x + PATH, pz0 + halfH, 0.042, mul3(GR, 1.06)); flat(x, pz0 + halfH + PATH, x + PATH, pz0 + plotH, 0.042, mul3(GR, 1.06)); }
  }
  // under the corn the ground is strewn with dry leaves (tan from the air, paler under the starved stands); under the
  // soybeans it is dark tilled soil, as in the satellite view
  const LITTER = [rgb('#7a6646'), rgb('#857050'), rgb('#6e5b3e')], SOIL = [rgb('#4a3b28'), rgb('#54432e'), rgb('#433524')];
  for (const sp of subs) {
    const c = sp.crop === 'soy' ? SOIL[Math.floor(rnd() * 3)] : mul3(LITTER[Math.floor(rnd() * 3)], 1 + 0.25 * Math.max(0, 0.9 - sp.h));
    flat(sp.x0, sp.z0, sp.x1, sp.z1, 0.03, c);
  }
  // low rail fence and posts on the outline
  const STEEL = rgb('#2a2b2d');
  const addGeo = (g) => { g = g.toNonIndexed(); const a = g.attributes.position.array, nn = g.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { P.push(a[i], a[i + 1], a[i + 2]); N.push(nn[i], nn[i + 1], nn[i + 2]); Cc.push(...STEEL); } };
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], c = poly[(i + 1) % poly.length]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]); const ang = Math.atan2(c[0] - a[0], c[1] - a[1]);
    addGeo(new THREE.BoxGeometry(0.04, 0.04, L).rotateY(ang).translate((a[0] + c[0]) / 2, 0.75, (a[1] + c[1]) / 2));
    for (let s = 0; s < L; s += 3) addGeo(new THREE.BoxGeometry(0.06, 0.8, 0.06).translate(a[0] + (c[0] - a[0]) * s / L, 0.4, a[1] + (c[1] - a[1]) * s / L));
  }
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  g.computeBoundingSphere();
  const fence = new THREE.Mesh(g, plotMaterial()); fence.receiveShadow = true; fence.castShadow = false; fence.name = 'morrow-fence';
  layOnGround(THREE, fence, game.terrain);   // (or the bare field under it came through the lawn)
  game.scene.add(fence);
  done({ poly, mesh: m });
}
const mul3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// vertex-coloured, mottled in world space: mown grass shows fine blades and clumps, the tilled soil clods and furrows
// along the rows, the steel stays plain
function plotMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, vertexColors: true });
  return fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise; texUniforms(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vMW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying vec3 vMW;
        float pnz(vec2 p){ return texture2D(uNoise, p / 256.0).r; }
        ${GLSL_TEX}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 dc = diffuseColor.rgb;
        if (vMW.y < 0.2) {
          float green = smoothstep(0.02, 0.08, dc.g - max(dc.r, dc.b));
          float big = pnz(vMW.xz * 0.4), fine = pnz(vMW.xz * 11.0), mid = pnz(vMW.xz * 2.3 + 17.0);
          vec3 lawn = dc * (0.78 + 0.4 * big) * (0.82 + 0.34 * fine);
          lawn = mix(lawn, lawn * vec3(1.12, 1.05, 0.8), smoothstep(0.6, 0.9, mid) * 0.45) * vec3(0.86, 0.94, 0.9);
          float near = uTexOn * (1.0 - smoothstep(60.0, 160.0, length(vMW.xz - cameraPosition.xz)));
          if (near > 0.001) lawn *= mix(vec3(1.0), texDetail(vMW.xz, 6), near);   // the ground's photo lawn up close
          float furrow = 0.82 + 0.18 * smoothstep(0.15, 0.5, abs(fract(vMW.x / 0.76) - 0.5));
          vec3 soil = dc * furrow * (0.85 + 0.3 * pnz(vMW.xz * 6.0)) * (0.9 + 0.2 * big);
          diffuseColor.rgb = mix(soil, lawn, green);
        }`);
  });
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
// The Eternal Flame, gift of the Class of 1912, at the north end of the Main Quad by Lincoln Hall: a limestone
// exedra (a half-round bench with a high solid back, scroll-topped arm blocks and console brackets under the seat)
// open to the east on two shallow steps, and in the middle of its open side a fluted column on a square base, its
// top block cut CLASS 1912, carrying a green-patinated ribbed globe lamp (the gas flame is now an electric light).
// Returns { x, z, group, flame }: activities glow `flame` (the globe) through its emissiveIntensity.
export function buildFlame(game) {
  const p = game.world.places.find(q => q.n === 'Eternal Flame'); if (!p) return null;
  // the place point sits on the lawn in front: the column (the centre of the exedra's half circle) is 1.5 m west
  const x = p.c[0] / 10 - 1.5, z = p.c[1] / 10;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.name = 'eternal-flame';
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const tint = (geo, hex) => { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const box = (w, h, d, bx, by, bz, ry = 0) => { const q = new THREE.BoxGeometry(w, h, d); if (ry) q.rotateY(ry); return q.translate(bx, by + h / 2, bz); };
  const beam = (a, b, w, d, up = V(0, 1, 0)) => {
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
    const side = new THREE.Vector3().crossVectors(up, dir).normalize(), u2 = new THREE.Vector3().crossVectors(dir, side).normalize();
    return new THREE.BoxGeometry(len, d, w).applyMatrix4(new THREE.Matrix4().makeBasis(dir, u2, side).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
  };
  // a plan shape (x east, z south) extruded from y0 to y1
  const slab = (pts, y0, y1) => { const sh = new THREE.Shape(pts.map(([px, pz]) => new THREE.Vector2(px, -pz))); return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0, 0); };
  const arc = (r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  const H0 = Math.PI / 2, H1 = Math.PI * 1.5;                       // the west half circle
  const band = (r0, r1, y0, y1, n = 20) => slab([...arc(r1, H0, H1, n), ...arc(r0, H1, H0, n)], y0, y1);
  const dee = (r, xe, y0, y1, n = 20) => slab([[xe, r], ...arc(r, H0, H1, n), [xe, -r]], y0, y1);
  const S = [], LS = '#d8cfba', LS2 = '#cdc3ab', LS3 = '#c2b89f', MUL = '#8a6a50';
  // ground: a mulched bed round the back and sides, the pale apron in front, two steps up to the floor
  S.push(tint(dee(3.7, 1.0, 0, 0.035, 24), MUL));
  S.push(tint(dee(2.55, 0.95, 0, 0.05, 24), '#b9b3a6'));
  S.push(tint(box(0.42, 0.12, 3.9, 0.63, 0, 0), LS2));
  S.push(tint(dee(1.98, 0.42, 0, 0.24, 24), LS2));
  for (let i = 0; i < 6; i++) S.push(tint(beam(V(-1.9 + i * 0.38, 0.242, -1.9), V(-1.9 + i * 0.38, 0.242, 1.9), 0.012, 0.004), '#a9a18d'));
  // the high back: a half-round wall with a slightly projecting coping, straight returns to the end piers
  S.push(tint(band(1.98, 2.25, 0, 1.2, 24), LS));
  S.push(tint(band(1.94, 2.3, 1.2, 1.27, 24), LS2));
  for (const s of [-1, 1]) S.push(tint(box(0.42, 1.27, 0.3, 0.21, 0, s * 2.1), LS));
  // the curved seat: a thick slab on a recessed front, with console brackets under it
  S.push(tint(band(1.5, 1.99, 0.24, 0.6, 22), LS3));
  S.push(tint(band(1.4, 1.99, 0.6, 0.7, 22), LS));
  for (let k = 0; k < 7; k++) {
    if (k === 3) continue;
    const a = H0 + (H1 - H0) * (k + 0.5) / 7, cx = Math.cos(a), cz = Math.sin(a);
    const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.14, 0); q.quadraticCurveTo(0.12, 0.14, 0.02, 0.2); q.lineTo(0.0, 0.36); q.lineTo(-0.02, 0.36); q.lineTo(-0.02, 0);
    const br = new THREE.ExtrudeGeometry(q, { depth: 0.09, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.045);
    br.rotateY(Math.atan2(cz, -cx) + Math.PI); br.translate(cx * 1.48, 0.24, cz * 1.48);
    S.push(tint(br, LS2));
  }
  // arm blocks at the ends of the seat, each topped with a carved scroll, and the tall end piers
  for (const s of [-1, 1]) {
    S.push(tint(box(0.5, 0.58, 0.42, 0.1, 0.24, s * 1.74), LS));
    const sc = new THREE.CylinderGeometry(0.11, 0.11, 0.4, 10, 1).rotateZ(Math.PI / 2).translate(0.1, 0.86, s * 1.74);
    S.push(tint(sc, LS2), tint(box(0.5, 0.06, 0.44, 0.1, 0.82, s * 1.74), LS));
    S.push(tint(new THREE.TorusGeometry(0.07, 0.025, 5, 10, Math.PI * 1.5).rotateY(Math.PI / 2).translate(0.32, 0.88, s * 1.74), '#a8a08b'));
    S.push(tint(box(0.46, 0.06, 0.36, 0.21, 1.27, s * 2.1), LS2));
  }
  // the column: square two-step base with a torus, a fluted shaft with a little entasis, a moulded neck, the
  // top block lettered CLASS 1912, then the lamp's small round base
  S.push(tint(box(0.74, 0.08, 0.74, 0, 0.24, 0), LS2), tint(box(0.64, 0.12, 0.64, 0, 0.32, 0), LS));
  S.push(tint(new THREE.TorusGeometry(0.285, 0.04, 6, 20).rotateX(Math.PI / 2).translate(0, 0.48, 0), LS));
  {
    const n = 16, segs = 5, y0 = 0.46, y1 = 3.36, pos = [], idx = [];
    for (let j = 0; j <= segs; j++) {
      const t = j / segs, y = y0 + (y1 - y0) * t, r = 0.27 - 0.035 * t * t;
      for (let i = 0; i <= n * 4; i++) {
        const a = i / (n * 4) * Math.PI * 2, f = i % 4, dr = (f === 1 || f === 3) ? -0.018 : (f === 2 ? -0.026 : 0);
        pos.push(Math.cos(a) * (r + dr), y, Math.sin(a) * (r + dr));
      }
    }
    const w = n * 4 + 1;
    for (let j = 0; j < segs; j++) for (let i = 0; i < n * 4; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
    const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sh.setIndex(idx); sh.computeVertexNormals();
    S.push(tint(sh.toNonIndexed(), LS));
  }
  S.push(tint(new THREE.CylinderGeometry(0.27, 0.25, 0.08, 20).translate(0, 3.4, 0), LS2), tint(box(0.58, 0.05, 0.58, 0, 3.44, 0), LS));
  S.push(tint(box(0.64, 0.22, 0.64, 0, 3.49, 0), LS), tint(box(0.7, 0.06, 0.7, 0, 3.71, 0), LS2));
  {
    // CLASS 1912, cut shallow into the top block's faces (strokes of a plain capital, 7 cm high)
    const F = {
      C: [[[0.5, 0.85], [0.3, 1], [0.1, 0.85], [0, 0.5], [0.1, 0.15], [0.3, 0], [0.5, 0.15]]], L: [[[0, 1], [0, 0], [0.45, 0]]],
      A: [[[0, 0], [0.28, 1], [0.56, 0]], [[0.1, 0.36], [0.46, 0.36]]],
      S: [[[0.5, 0.85], [0.3, 1], [0.08, 0.9], [0.05, 0.65], [0.45, 0.4], [0.52, 0.15], [0.3, 0], [0.05, 0.12]]],
      1: [[[0.02, 0.8], [0.2, 1], [0.2, 0]]], 9: [[[0.5, 0.6], [0.25, 0.45], [0.02, 0.65], [0.15, 1], [0.45, 0.95], [0.5, 0.6], [0.4, 0.1], [0.08, 0.05]]],
      2: [[[0.02, 0.8], [0.25, 1], [0.48, 0.82], [0.45, 0.55], [0, 0], [0.5, 0]]], ' ': [],
    };
    const wd = { C: 0.5, L: 0.45, A: 0.56, S: 0.52, 1: 0.22, 9: 0.5, 2: 0.5, ' ': 0.4 };
    const h = 0.07, gap = 0.025, str = 'CLASS 1912';
    const total = [...str].reduce((t, ch) => t + wd[ch] * h + gap, -gap);
    for (const [nx, nz] of [[1, 0], [-1, 0]]) {
      const n = V(nx, 0, nz), r = V(-nz, 0, nx), o = n.clone().multiplyScalar(0.322).setY(3.56);
      let u = -total / 2;
      for (const ch of str) {
        for (const st of F[ch]) for (let i = 0; i < st.length - 1; i++) {
          const a = o.clone().addScaledVector(r, u + st[i][0] * h).setY(3.56 + st[i][1] * h), b = o.clone().addScaledVector(r, u + st[i + 1][0] * h).setY(3.56 + st[i + 1][1] * h);
          S.push(tint(beam(a, b, 0.011, 0.006, n), '#8f8670'));
        }
        u += wd[ch] * h + gap;
      }
    }
  }
  // after dark the lamp shines down its own column: a warm light worked into the stone's shader, strongest on the top
  // block and gone a few metres down (its light on the ground is in the lamps' map: lmLamps below)
  const plain = landmarkMaterial({ color: '#ffffff', kind: 2, rough: 0.86, vertexColors: true }), stone = plain.clone(), key = plain.customProgramCacheKey();
  stone.onBeforeCompile = (sh, r) => {
    plain.onBeforeCompile(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.27) * uNight * (0.6 * exp(min(0.0, vLW.y - 3.6) * 0.75) + 0.07);`);
  };
  stone.customProgramCacheKey = () => key + ':flame';
  const gs = S.map(q => { const q2 = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(q2.attributes)) if (!['position', 'normal', 'color'].includes(k)) q2.deleteAttribute(k); return q2; });
  for (const q of gs) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
  const body = new THREE.Mesh(mergeGeometries(gs), stone);
  // the lamp: a bronze cup and a ribbed, acorn-shaped globe of green patina, a little knop on top
  const bronze = landmarkMaterial({ color: '#56705f', kind: 5, rough: 0.5, metal: 0.55 });
  const lb = [new THREE.LatheGeometry([[0.001, 3.77], [0.15, 3.77], [0.16, 3.8], [0.1, 3.84], [0.08, 3.9], [0.13, 3.93], [0.14, 3.95]].map(([r, y]) => new THREE.Vector2(r, y)), 16)];
  lb.push(new THREE.SphereGeometry(0.035, 8, 5).translate(0, 4.42, 0), new THREE.CylinderGeometry(0.02, 0.03, 0.05, 8).translate(0, 4.38, 0));
  const cup = new THREE.Mesh(mergeGeometries(lb.map(q => q.index ? q.toNonIndexed() : q)), bronze);
  const globe = new THREE.LatheGeometry([[0.001, 3.93], [0.13, 3.95], [0.19, 4.02], [0.2, 4.1], [0.18, 4.2], [0.13, 4.29], [0.06, 4.35], [0.001, 4.37]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  { const q = globe.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + 0.06 * Math.abs(Math.cos(a * 6)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } globe.computeVertexNormals(); }
  const lampM = fogify(new THREE.MeshStandardMaterial({ color: '#6f9080', roughness: 0.35, metalness: 0.25, emissive: new THREE.Color('#9a6a30'), emissiveIntensity: 0.25 }));
  const flame = new THREE.Mesh(globe, lampM);
  for (const m of [body, cup, flame]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  game.scene.add(g);
  // the back wall and seat in short straight pieces, the end piers and arm blocks, the column
  for (let k = 0; k < 8; k++) {
    const a = H0 + (H1 - H0) * (k + 0.5) / 8, ch = 2 * Math.sin((H1 - H0) / 16), tang = Math.atan2(Math.cos(a), -Math.sin(a));
    game.collision.addBox(x + Math.cos(a) * 2.12, z + Math.sin(a) * 2.12, ch * 2.25, 0.3, tang, 1.3);
    game.collision.addBox(x + Math.cos(a) * 1.72, z + Math.sin(a) * 1.72, ch * 1.75, 0.5, tang, 0.7);
  }
  for (const s of [-1, 1]) { game.collision.addBox(x + 0.21, z + s * 2.1, 0.42, 0.3, 0, 1.3); game.collision.addBox(x + 0.1, z + s * 1.74, 0.5, 0.42, 0, 0.9); }
  game.collision.addCircle(x, z, 0.36, 4.4);
  lmLamps(game.world).push([x, 4.15, z, 0.42, 30]);
  return { x, z, group: g, flame };
}

// ------------------------------------------------------------------------------------------- rings and markers
export function marker(game, x, z, color = '#ff5f05', label) {
  const g = new THREE.Group(); g.position.set(x, GROUND.mark, z);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 48), m); ring.rotation.x = -Math.PI / 2; g.add(ring);
  // a slim beacon that fades toward the top, so it reads from across the quad without walling off the view
  const beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 24, 12, 1, true);
  const cols = new Float32Array(beamGeo.attributes.position.count * 4); const c = new THREE.Color(color);
  for (let i = 0; i < beamGeo.attributes.position.count; i++) { const t = (beamGeo.attributes.position.getY(i) + 12) / 24; cols.set([c.r, c.g, c.b, 0.55 * (1 - t)], i * 4); }
  beamGeo.setAttribute('color', new THREE.BufferAttribute(cols, 4));
  const beamM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, forceSinglePass: true });   // one colour: back/front order can't show, so one draw (three otherwise draws it twice and relinks its program twice a frame)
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
