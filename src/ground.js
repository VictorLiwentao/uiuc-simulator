// Ground: a painted land-cover canvas under everything, crisp polygon meshes for paved and water areas,
// and ribbon meshes for every road and path.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_WEATHER } from './materials.js';
import { ring } from './data.js';
import { creekChannel, creekMask } from './creek.js';
import { GLSL_TEX, texUniforms } from './textures.js';

const AREA_COL = {
  urban: '#9d988c', rail: '#7d7468', farm: '#5e4e34', grass: '#789a45', wood: '#5a7834', sand: '#b8a27a',
  parking: '#55565a', plaza: '#bdb5a5', playground: '#a88f6a', pitch: '#6ea544', court: '#3f6e5a', track: '#9a4b38',
  stadium: '#6a9a3f', water: '#2f4c52',
};
const LAWN = '#7b9d47';

export function buildGround(world, scene, quality, terrain = null) {
  const TR = terrain && terrain.on && terrain.k ? terrain : null;
  const [bx0, bz0, bx1, bz1] = world.bounds.map(v => v / 10);
  const W = bx1 - bx0, H = bz1 - bz0;
  const size = quality.groundTex;           // 4096 desktop, 2048 phone
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const sx = size / W, sz = size / H;
  const tx = (x) => (x - bx0) * sx, tz = (z) => (z - bz0) * sz;
  g.fillStyle = LAWN; g.fillRect(0, 0, size, size);
  // macro patches of lawn variation
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = (10 + Math.random() * 60) * size / 4096;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(120,140,60,0.10)' : 'rgba(60,90,40,0.10)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const pathPoly = (flat) => { g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const x = tx(flat[i] / 10), y = tz(flat[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  for (const [cls, oFlat, holes] of world.areas) {
    g.fillStyle = AREA_COL[cls] || LAWN;
    pathPoly(oFlat);
    for (const h of holes) { for (let i = 0; i < h.length; i += 2) { const x = tx(h[i] / 10), y = tz(h[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
    g.fill('evenodd');
  }
  // soft shade under tree canopies (reads as ambient occlusion from a distance)
  const T = world.trees;
  g.fillStyle = 'rgba(25,40,15,0.16)';
  for (let i = 0; i < T.length; i += 4) {
    const r = Math.max(1.5, (T[i + 2] / 10) * 0.32) * sx;
    g.beginPath(); g.arc(tx(T[i] / 10), tz(T[i + 1] / 10), r, 0, Math.PI * 2); g.fill();
  }
  // roads painted for far distance (ribbons cover them near)
  g.lineCap = 'round'; g.lineJoin = 'round';
  const RC = ['#4b4b4d', '#4e4e50', '#5a5a5b', '#b9b1a1', '#c4bdae', '#4f4d4c', '#b0a999', '#a3926f', '#5a5a5a'];
  for (const [cls, wdm, flat] of world.roads) {
    // only streets, painted narrower than the ribbon so the blurry canvas never shows around crisp ribbons
    if (cls > 2) continue;
    g.strokeStyle = RC[cls]; g.lineWidth = Math.max(1, (wdm / 10) * sx * 0.7);
    g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const x = tx(flat[i] / 10), y = tz(flat[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  // building footprints darker (ground at the wall base)
  g.fillStyle = 'rgba(40,36,30,0.55)';
  for (const b of world.b) pathPoly(b[0]), g.fill();

  const tex = new THREE.CanvasTexture(cv);
  // canvas row 0 is the north edge (z0) and the shaders sample v = (z - z0) / H, so no flip (flipY would mirror the map)
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = quality.aniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;

  // Ground mesh: land cover from the canvas inside the bounds, farmland outside.
  const cut = creekMask(world, THREE);
  const groundMat = (hole = null) => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 });
  if (TR) mat.defines = { TERRAIN_NORMAL: '' };
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uLand = { value: tex }; texUniforms(shader);
    shader.uniforms.uBounds = { value: new THREE.Vector4(bx0, bz0, W, H) };
    shader.uniforms.uHole = hole || { value: new THREE.Vector4(0, 0, -1, 0) };
    shader.uniforms.uCut = { value: cut ? cut.texture : null }; shader.uniforms.uCutBox = { value: cut ? cut.box : new THREE.Vector4(0, 0, 0, 0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vGW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform sampler2D uLand; uniform vec4 uBounds; uniform vec4 uHole; varying vec3 vGW;
        uniform sampler2D uCut; uniform vec4 uCutBox;
        ${GLSL_TEX}
        ${GLSL_NOISE}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        // terrain grids: a finer grid covers this square (z > 0), or (z < -1.5) this mesh is only for outside the map box
        if (uHole.z > 0.0 && all(lessThan(abs(vGW.xz - uHole.xy), vec2(uHole.z)))) discard;
        // Boneyard Creek's sunken channel (the creek landmark fills it)
        vec2 cuv = (vGW.xz - uCutBox.xy) / max(uCutBox.zw, vec2(1e-3));
        if (uCutBox.z > 0.0 && all(greaterThan(cuv, vec2(0.0))) && all(lessThan(cuv, vec2(1.0))) && texture2D(uCut, cuv).r > 0.5) discard;
        if (uHole.z < -1.5 && all(greaterThan(vGW.xz, uBounds.xy + 30.0)) && all(lessThan(vGW.xz, uBounds.xy + uBounds.zw - 30.0))) discard;
        vec2 luv = (vGW.xz - uBounds.xy) / uBounds.zw;
        vec3 land = texture2D(uLand, luv).rgb;
        // outside the box: Champaign County farmland in late September (soy gold, corn tan, some green)
        float fx = floor(vGW.x / 402.0), fz = floor(vGW.z / 402.0);
        float field = hash12(vec2(fx, fz));
        vec3 farm = field < 0.45 ? vec3(0.42, 0.33, 0.12) : field < 0.8 ? vec3(0.36, 0.30, 0.15) : vec3(0.16, 0.24, 0.08);
        float rows = fract((field < 0.5 ? vGW.x : vGW.z) / 0.76);
        farm *= 0.9 + 0.1 * smoothstep(0.2, 0.5, rows);
        float inside = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0);
        vec3 c = mix(farm, land, inside);
        // three scales of variation
        float g1 = fbm3(vGW.xz * 0.02), g2 = nzs(vGW.xz * 0.6), g3 = nzs(vGW.xz * 5.0);
        float green = smoothstep(0.02, 0.12, c.g - max(c.r, c.b));
        c *= 0.86 + 0.22 * g1;
        c *= mix(1.0, 0.88 + 0.24 * g2, green);
        c *= mix(0.95 + 0.1 * g3, 0.86 + 0.28 * g3, green);
        // real turf is a deeper, cooler green than the painted map: pull lawns off lime
        c *= mix(vec3(1.0), vec3(0.86, 0.94, 0.9), green);
        // golden-hour lawn: slight warmth in the tips
        c = mix(c, c * vec3(1.08, 1.02, 0.86), green * 0.5 * g3);
        float gR = 0.96;
        // photo lawn up close: mown grass with patches of thinner turf and soil, fading out with distance
        vec3 gN = vec3(0.0);
        float camD = length(vGW.xz - cameraPosition.xz);
        float near = uTexOn * green * (1.0 - smoothstep(60.0, 160.0, camD));
        if (near > 0.001) {
          float patchy = smoothstep(0.55, 0.8, fbm3(vGW.xz * 0.08 + 31.0));
          vec3 gd = mix(texDetail(vGW.xz, 6), texDetail(vGW.xz * 0.8, 7), patchy * 0.7);
          c *= mix(vec3(1.0), gd, near);
          vec4 nr = texNR(vGW.xz, 6);
          gN = vec3(nr.x, 0.0, -nr.y) * near * 0.6;
        }
        c = weatherSurface(c, gR, vGW.xz, 1.0, 1.0);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * gN);');
  });
  return mat;
  };
  let ground, grids = null;
  if (!TR) {
    const geo = new THREE.PlaneGeometry(40000, 40000, 160, 160); geo.rotateX(-Math.PI / 2);  // subdivided: huge triangles lose shadow/varying precision
    ground = new THREE.Mesh(geo, groundMat());
  } else {
    // real relief: a fine grid at the elevation spacing that follows the camera, a coarser one over the whole map,
    // and the old plane for the farmland outside the box. Grid points sit on elevation samples, so the ground is
    // exactly the land the GPU warps everything else onto.
    const D = TR.dx, N0 = quality.groundTex >= 4096 ? 240 : 160, S0 = N0 * D;       // 1440 m or 960 m across
    const hole = { value: new THREE.Vector4(0, 0, -1, 0) };
    const g0 = new THREE.PlaneGeometry(S0, S0, N0, N0); g0.rotateX(-Math.PI / 2);
    ground = new THREE.Mesh(g0, groundMat()); ground.frustumCulled = false;
    const D1 = D * 4, n1x = Math.ceil(W / D1) + 2, n1z = Math.ceil(H / D1) + 2;
    const g1 = new THREE.PlaneGeometry(n1x * D1, n1z * D1, n1x, n1z); g1.rotateX(-Math.PI / 2);
    const mid = new THREE.Mesh(g1, groundMat(hole)); mid.receiveShadow = true; mid.name = 'ground-mid'; mid.frustumCulled = false;
    mid.position.set(TR.x0 + D / 2 + Math.round((W / 2) / D1) * D1, -0.08, TR.z0 + D / 2 + Math.round((H / 2) / D1) * D1);
    mid.material.polygonOffset = true; mid.material.polygonOffsetFactor = 1; mid.material.polygonOffsetUnits = 2;
    const g2 = new THREE.PlaneGeometry(40000, 40000, 160, 160); g2.rotateX(-Math.PI / 2);
    const far = new THREE.Mesh(g2, groundMat({ value: new THREE.Vector4(0, 0, -2, 0) })); far.receiveShadow = true; far.name = 'ground-far'; far.position.y = -0.6;
    scene.add(mid, far);
    let cx = NaN, cz = NaN;
    grids = {
      update(x, z) {
        // snap to elevation samples (texel centres), in steps of 4 samples so the grid rarely moves
        const sx = TR.x0 + D / 2 + Math.round((x - TR.x0 - D / 2) / (D * 4)) * D * 4, sz = TR.z0 + D / 2 + Math.round((z - TR.z0 - D / 2) / (D * 4)) * D * 4;
        if (sx === cx && sz === cz) return;
        cx = sx; cz = sz; ground.position.set(sx, 0, sz); hole.value.set(sx, sz, S0 / 2 - D * 3, 0);
      },
    };
  }
  ground.receiveShadow = true; ground.name = 'ground';
  scene.add(ground);

  const areas = buildAreaMeshes(world, scene, TR);
  const roads = buildRoads(world, scene, TR);
  return { ground, canvas: cv, texture: tex, areas, roads, update: grids ? grids.update : () => {} };
}

// ---------------------------------------------------------------- polygon areas (paved / water / courts)
function buildAreaMeshes(world, scene, TR) {
  const MESH = { parking: 0, plaza: 1, court: 2, track: 3, water: 4, playground: 5, sand: 6, pitch: 7 };
  const pos = [], aCls = [], wpos = [];
  const creek = creekChannel(world);
  for (const [ai, [cls, oFlat, holes]] of world.areas.entries()) {
    if (!(cls in MESH) || (creek && ai === creek.waterArea)) continue;
    const outer = ring(oFlat).map(p => new THREE.Vector2(p[0], p[1]));
    const hs = holes.map(h => ring(h).map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(outer, hs); } catch (e) { continue; }
    const all = outer.concat(...hs);
    const target = cls === 'water' ? wpos : pos;
    const y = cls === 'water' ? 0.025 : 0.02;
    for (const t of tris) {
      const a = all[t[2]], b = all[t[1]], c = all[t[0]];   // reversed: face up
      const emit = (ax, az, bx, bz, cx, cz) => { target.push(ax, y, az, bx, y, bz, cx, y, cz); if (target === pos) aCls.push(MESH[cls], MESH[cls], MESH[cls]); };
      if (TR && cls !== 'water') drape(TR, a.x, a.y, b.x, b.y, c.x, c.y, emit); else emit(a.x, a.y, b.x, b.y, c.x, c.y);   // ponds are level in the data
    }
  }
  const out = {};
  if (pos.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aCls', new THREE.Float32BufferAttribute(aCls, 1));
    const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    fixWinding(geo);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    fogify(mat, (shader) => {
      shader.uniforms.uNoise = U.uNoise;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCls; varying float vCls; varying vec3 vAW;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n vCls = aCls; vAW = (modelMatrix * vec4(transformed,1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying float vCls; varying vec3 vAW; ${GLSL_NOISE} ${GLSL_WEATHER}`)
        .replace('#include <map_fragment>', `
          vec3 c; float rr = 0.9;
          int k = int(vCls + 0.5);
          if (k == 0) { c = vec3(0.075, 0.077, 0.082); float st = fract(vAW.x / 2.7); c = mix(c, vec3(0.6), 0.0); }
          else if (k == 1) { c = vec3(0.47, 0.44, 0.39); vec2 pv = fract(vAW.xz / vec2(0.6, 0.3)); float j = max(1.0 - smoothstep(0.0, 0.06, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y)); c *= 1.0 - 0.18 * j * (1.0 - smoothstep(0.01, 0.04, fwidth(vAW.x))); }
          else if (k == 2) { c = vec3(0.09, 0.22, 0.17); }
          else if (k == 3) { c = vec3(0.36, 0.11, 0.07); }
          else if (k == 5) { c = vec3(0.35, 0.26, 0.16); }
          else if (k == 6) { c = vec3(0.5, 0.42, 0.28); }
          else { c = vec3(0.12, 0.25, 0.06); float s = step(0.5, fract(vAW.x / 9.0)); c *= 0.9 + 0.12 * s; }
          c *= 0.85 + 0.25 * fbm3(vAW.xz * 0.15);
          c *= 0.92 + 0.12 * nzs(vAW.xz * 3.0);
          c = weatherSurface(c, rr, vAW.xz, 1.0, k == 0 ? 0.55 : k == 1 ? 0.6 : 1.0);
          diffuseColor.rgb = c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;');
    });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'areas'; scene.add(m); out.paved = m;
  }
  if (wpos.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    geo.computeVertexNormals(); fixWinding(geo);
    const m = new THREE.Mesh(geo, waterMaterial()); m.receiveShadow = true; m.name = 'water'; scene.add(m); out.water = m;
  }
  return out;
}

// Split a flat triangle until it follows the land to within 5 cm (it is drawn raised by the same warp as the ground).
function drape(TR, ax, az, bx, bz, cx, cz, emit, depth = 0) {
  const h = (x, z) => TR.height(x, z);
  const ha = h(ax, az), hb = h(bx, bz), hc = h(cx, cz);
  const L = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz), Math.hypot(ax - cx, az - cz));
  const dev = (x, z, e) => Math.abs(h(x, z) - e);
  const flatEnough = L < TR.dx * 0.75 || depth > 7 || (L < 64 &&
    dev((ax + bx) / 2, (az + bz) / 2, (ha + hb) / 2) < 0.05 && dev((bx + cx) / 2, (bz + cz) / 2, (hb + hc) / 2) < 0.05 &&
    dev((cx + ax) / 2, (cz + az) / 2, (hc + ha) / 2) < 0.05 && dev((ax + bx + cx) / 3, (az + bz + cz) / 3, (ha + hb + hc) / 3) < 0.05);
  if (flatEnough) { emit(ax, az, bx, bz, cx, cz); return; }
  const abx = (ax + bx) / 2, abz = (az + bz) / 2, bcx = (bx + cx) / 2, bcz = (bz + cz) / 2, cax = (cx + ax) / 2, caz = (cz + az) / 2;
  drape(TR, ax, az, abx, abz, cax, caz, emit, depth + 1); drape(TR, abx, abz, bx, bz, bcx, bcz, emit, depth + 1);
  drape(TR, cax, caz, bcx, bcz, cx, cz, emit, depth + 1); drape(TR, abx, abz, bcx, bcz, cax, caz, emit, depth + 1);
}
// Extra points along a line wherever the land between two points is not straight (so ribbons don't cut into it):
// halve a segment while its midpoint or quarter points are more than 6 cm off the straight line.
function densify(TR, pts) {
  if (!TR) return pts;
  const H = (x, z) => TR.height(x, z), out = [pts[0]];
  const split = (ax, az, bx, bz, ha, hb, d) => {
    if (d > 6 || Math.hypot(bx - ax, bz - az) < 6) return;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, hm = H(mx, mz);
    if (Math.abs(hm - (ha + hb) / 2) < 0.06 && Math.abs(H(ax + (bx - ax) * 0.25, az + (bz - az) * 0.25) - (ha * 0.75 + hb * 0.25)) < 0.06 &&
        Math.abs(H(ax + (bx - ax) * 0.75, az + (bz - az) * 0.75) - (ha * 0.25 + hb * 0.75)) < 0.06) return;
    split(ax, az, mx, mz, ha, hm, d + 1); out.push([mx, mz]); split(mx, mz, bx, bz, hm, hb, d + 1);
  };
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    split(ax, az, bx, bz, H(ax, az), H(bx, bz), 0);
    out.push(pts[i]);
  }
  return out;
}

function fixWinding(geo) {
  // ensure every triangle faces +y
  const p = geo.attributes.position.array;
  const extra = Object.values(geo.attributes).filter(a => a !== geo.attributes.position && a.itemSize);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], az = p[i + 2], bx = p[i + 3], bz = p[i + 5], cx = p[i + 6], cz = p[i + 8];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny < 0) {
      for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
      const vi = i / 3;
      for (const a of extra) { if (a.name === 'normal') continue; const s = a.itemSize, arr = a.array; for (let k = 0; k < s; k++) { const t = arr[(vi + 1) * s + k]; arr[(vi + 1) * s + k] = arr[(vi + 2) * s + k]; arr[(vi + 2) * s + k] = t; } }
    }
  }
}

export function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#203a40'), roughness: 0.06, metalness: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
  fogify(m, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uTime = U.uTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vWW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; uniform float uTime; varying vec3 vWW; ${GLSL_NOISE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 q = vWW.xz * 0.35;
        float e = 0.6;
        float h0 = nzs(q * 4.0 + uTime * 0.6) + 0.5 * nzs(q * 9.0 - uTime * 0.9);
        float hx = nzs((q + vec2(0.05, 0.0)) * 4.0 + uTime * 0.6) + 0.5 * nzs((q + vec2(0.05, 0.0)) * 9.0 - uTime * 0.9);
        float hz = nzs((q + vec2(0.0, 0.05)) * 4.0 + uTime * 0.6) + 0.5 * nzs((q + vec2(0.0, 0.05)) * 9.0 - uTime * 0.9);
        vec3 wn = normalize(vec3((h0 - hx) * e, 1.0, (h0 - hz) * e));
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`);
  });
  return m;
}

// ---------------------------------------------------------------- road and path ribbons
// cls: 0 major, 1 residential, 2 service, 3 pedestrian, 4 footway, 5 cycleway, 6 steps, 7 gravel track, 8 crossing
function buildRoads(world, scene, TR) {
  const CH = 500;
  const chunks = new Map();
  const add = (key) => { let c = chunks.get(key); if (!c) { c = { pos: [], road: [], idx: [] }; chunks.set(key, c); } return c; };
  const LIFT = [0.03, 0.03, 0.035, 0.05, 0.06, 0.055, 0.06, 0.05, 0.07];
  for (const [cls, wdm, flat] of world.roads) {
    const pts = densify(TR, ring(flat));
    if (pts.length < 2) continue;
    const hw = wdm / 20;
    const mx = pts[0][0], mz = pts[0][1];
    const c = add(`${Math.floor(mx / CH)},${Math.floor(mz / CH)}`);
    ribbon(c, pts, hw, cls, LIFT[cls]);
  }
  const creek = creekChannel(world);
  for (const [wi, [wdm, flat]] of world.water.entries()) {
    if (creek && wi === creek.waterLine) continue;   // drawn sunken in its channel by the creek landmark
    const pts = densify(TR, ring(flat)); if (pts.length < 2) continue;
    const c = add('water'); ribbon(c, pts, Math.max(1.5, wdm / 20), 9, 0.026);
  }
  for (const flat of world.rail) {
    const pts = densify(TR, ring(flat)); if (pts.length < 2) continue;
    const c = add(`${Math.floor(pts[0][0] / CH)},${Math.floor(pts[0][1] / CH)}`); ribbon(c, pts, 1.6, 10, 0.04);
  }
  const mat = roadMaterial();
  const wmat = waterMaterial();
  const group = new THREE.Group(); group.name = 'roads';
  for (const [key, c] of chunks) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
    geo.setAttribute('aRoad', new THREE.Float32BufferAttribute(c.road, 4));
    const nrm = new Float32Array(c.pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setIndex(c.idx);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, key === 'water' ? wmat : mat);
    m.receiveShadow = true; m.name = 'roads:' + key;
    group.add(m);
  }
  scene.add(group);
  return group;
}

function ribbon(c, pts, hw, cls, lift) {
  const n = pts.length;
  const base = c.pos.length / 3;
  let along = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let d0x = p[0] - a[0], d0z = p[1] - a[1], d1x = b[0] - p[0], d1z = b[1] - p[1];
    const l0 = Math.hypot(d0x, d0z) || 1, l1 = Math.hypot(d1x, d1z) || 1;
    d0x /= l0; d0z /= l0; d1x /= l1; d1z /= l1;
    if (i === 0) { d0x = d1x; d0z = d1z; } if (i === n - 1) { d1x = d0x; d1z = d0z; }
    let tx = d0x + d1x, tz = d0z + d1z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx;
    const cosHalf = Math.max(0.35, nx * -d1z + nz * d1x);
    const m = hw / cosHalf;
    if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    c.pos.push(p[0] + nx * m, lift, p[1] + nz * m, p[0] - nx * m, lift, p[1] - nz * m);
    c.road.push(along, -1, cls, hw * 2, along, 1, cls, hw * 2);
    if (i > 0) {
      const v = base + i * 2;
      // winding so faces point up (+y)
      c.idx.push(v - 2, v, v - 1, v - 1, v, v + 1);
    }
  }
  // winding is up-facing by construction (left = tangent rotated +90 deg); the material is double-sided anyway
}

function roadMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; texUniforms(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoad; varying vec4 vRoad; varying vec3 vRW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vRoad = aRoad; vRW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying vec4 vRoad; varying vec3 vRW; ${GLSL_NOISE} ${GLSL_WEATHER} ${GLSL_TEX}`)
      .replace('#include <map_fragment>', `
        float along = vRoad.x, across = vRoad.y, w = vRoad.w; int k = int(vRoad.z + 0.5);
        float ax = abs(across) * w * 0.5;      // metres from centre line
        float edge = w * 0.5 - ax;             // metres from edge
        vec3 c; float rr = 0.9;
        float fw = fwidth(along);
        float aa = 1.0 - smoothstep(0.05, 0.25, fw);
        if (k <= 2) {
          c = k == 2 ? vec3(0.085, 0.085, 0.088) : vec3(0.062, 0.062, 0.066);
          c *= 0.85 + 0.3 * fbm3(vRW.xz * 0.4);
          c *= 0.9 + 0.15 * nz(vRW.xz * 9.0);
          // patched cracks / tar seams
          float seam = smoothstep(0.92, 0.97, nzs(vRW.xz * 0.9)); c *= 1.0 - 0.25 * seam;
          if (k == 0 && w > 7.0) {
            float dbl = step(abs(ax - 0.12), 0.06);
            c = mix(c, vec3(0.62, 0.45, 0.08), dbl * aa * 0.9);
            float lane = step(abs(ax - w * 0.25), 0.07) * step(0.55, fract(along / 9.0));
            if (w > 11.0) c = mix(c, vec3(0.7), lane * aa * 0.8);
          }
          if (k <= 1 && edge < 0.18) { c = vec3(0.42, 0.40, 0.36); }   // curb
          rr = 0.92;
        } else if (k == 3) {
          c = vec3(0.44, 0.40, 0.35);
          vec2 pv = fract(vRW.xz / vec2(0.5, 0.25)); float j = max(1.0 - smoothstep(0.0, 0.07, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y));
          c *= 1.0 - 0.2 * j * aa;
        } else if (k == 4 || k == 6) {
          c = vec3(0.50, 0.47, 0.42);
          float joint = 1.0 - smoothstep(0.0, 0.03, abs(fract(along / 1.5) - 0.5) - 0.48);
          c *= 1.0 - 0.25 * joint * aa;
          c *= 0.9 + 0.15 * fbm3(vRW.xz * 1.5);
          if (edge < 0.08) c *= 0.85;
          if (k == 6) { float st = fract(along / 0.33); c *= 0.8 + 0.25 * smoothstep(0.0, 0.2, st); }
        } else if (k == 5) {
          c = vec3(0.075, 0.075, 0.078) * (0.9 + 0.2 * fbm3(vRW.xz * 0.5));
          float mid = step(abs(ax), 0.06) * step(0.5, fract(along / 4.0)); c = mix(c, vec3(0.7, 0.6, 0.1), mid * aa);
        } else if (k == 7) {
          c = vec3(0.36, 0.31, 0.24) * (0.85 + 0.3 * nz(vRW.xz * 7.0));
        } else if (k == 8) {
          c = vec3(0.065);
          float bar = step(0.5, fract(ax / 0.6 + 0.25));
          c = mix(c, vec3(0.75), bar * aa * 0.9 * step(0.4, edge));
        } else {
          // rail bed: ballast with two steel rails
          c = vec3(0.24, 0.22, 0.2) * (0.8 + 0.4 * nz(vRW.xz * 12.0));
          float tie = step(0.6, fract(along / 0.6));
          if (ax < 1.3) c = mix(c, vec3(0.2, 0.15, 0.1), tie * 0.8 * aa);
          if (abs(ax - 0.72) < 0.05) { c = vec3(0.35, 0.33, 0.32); rr = 0.4; }
        }
        // photo grain and relief: asphalt on streets and drives, cast concrete on walks
        vec3 rN = vec3(0.0);
        if (uTexOn > 0.001 && (k <= 2 || k == 5 || k == 4 || k == 6)) {
          bool asph = k <= 2 || k == 5;
          int L = asph ? 5 : 4;
          float tk = uTexOn * (asph ? 1.0 : 0.75);
          vec3 d = texDetail(vRW.xz, L);
          vec4 nr = texNR(vRW.xz, L);
          bool paint = asph && dot(c, vec3(0.33)) > 0.2;      // lane paint and curbs keep their colour, gain the grain
          c *= mix(vec3(1.0), paint ? mix(vec3(1.0), d, 0.4) : d, tk);
          rr = mix(rr, 0.6 + 0.4 * nr.w, tk);
          rN = vec3(nr.x, 0.0, -nr.y) * tk * (asph ? 0.9 : 0.6);
        }
        // plowed streets keep snow at the curbs; sidewalks are shovelled down the middle
        float cover = k <= 2 ? 0.25 + 0.7 * (1.0 - smoothstep(0.0, 1.4, edge)) : (k == 4 || k == 6) ? 0.35 + 0.5 * (1.0 - smoothstep(0.0, 0.5, edge)) : k == 8 ? 0.3 : 0.9;
        c = weatherSurface(c, rr, vRW.xz, 1.0, cover);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * rN);');
  });
  return mat;
}
