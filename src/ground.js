// Ground: a painted land-cover canvas under everything, crisp polygon meshes for paved and water areas,
// and ribbon meshes for every road and path.
import { pieces, cutUp, LAST } from './pieces.js';
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_WEATHER } from './materials.js';
import { creekMask, creekCutMask } from './creek.js';
import { lieFlat, underAll } from './terrain.js';
import { GLSL_TEX, texUniforms } from './textures.js';
import { GLSL_BLK, GLSL_BLK_ROAD, blkUniforms } from './block-tex.js';
import { prepareGround, layGround, layRibbons, settle, packStreet, storefrontAprons, sandKind, roadSurface, CONCRETE_LOTS } from './groundlay.js';
import { order, bounds } from './cut.js';
export * from './groundlay.js';

// Lane paint from the baked OSM lane code (see lanePieces and tools/build_world.py): double yellow or a centre turn lane
// between the directions, dashed white between lanes of one direction (solid for the last 15 m before a stop bar),
// bike lanes with their line and a stencilled bike and arrow, parking edge lines, stop bars. Lines are box-filtered so
// they stay crisp up close and fade to an even tint far away instead of shimmering.
const GLSL_LANES = `
  float lcov(float d, float hw) { float fw = max(fwidth(d), 1e-4), h = 0.5 * fw; return (clamp(d + hw, -h, h) - clamp(d - hw, -h, h)) / fw; }
  float dashCov(float a, float period, float on) {
    float fw = max(fwidth(a), 1e-4);
    float sharp = step(fract(a / period), on / period);
    return mix(sharp, on / period, smoothstep(period * 0.15, period * 0.6, fw));
  }
  float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  // a stencilled bike symbol and arrow, in lane-local metres (u along travel, v across), 0..1 coverage
  float bikeGlyph(vec2 q) {
    float d = 1e3;
    d = min(d, abs(length(q - vec2(-0.55, 0.0)) - 0.34));
    d = min(d, abs(length(q - vec2(0.55, 0.0)) - 0.34));
    d = min(d, segD(q, vec2(-0.55, 0.0), vec2(0.0, 0.0)));
    d = min(d, segD(q, vec2(0.0, 0.0), vec2(0.4, 0.42)));
    d = min(d, segD(q, vec2(-0.55, 0.0), vec2(-0.2, 0.42)));
    d = min(d, segD(q, vec2(-0.2, 0.42), vec2(0.4, 0.42)));
    d = min(d, segD(q, vec2(0.4, 0.42), vec2(0.55, 0.0)));
    d = min(d, segD(q, vec2(0.4, 0.42), vec2(0.35, 0.62)));
    d = min(d, segD(q, vec2(-0.2, 0.42), vec2(-0.3, 0.55)));
    d = min(d, length(q - vec2(-0.05, 0.98)) - 0.13);
    d = min(d, segD(q, vec2(-0.05, 0.85), vec2(-0.15, 0.55)));
    float fw = max(fwidth(q.x), 1e-4);
    return 1.0 - smoothstep(0.045 - fw, 0.045 + fw, d);
  }
  float arrowGlyph(vec2 q) {   // straight-ahead arrow, pointing +u
    float d = segD(q, vec2(-1.1, 0.0), vec2(0.6, 0.0)) - 0.07;
    float head = max(0.55 - q.x, (abs(q.y) - 0.36 * (1.15 - q.x) / 0.6) * 0.86);
    d = min(d, head);
    float fw = max(fwidth(q.x), 1e-4);
    return 1.0 - smoothstep(-fw, fw, d);
  }
  vec3 paintLanes(vec3 c, float along, float across, float w, vec3 ln, vec2 wp) {
    int code = int(ln.x + 0.5); float L = ln.y; int fl = int(ln.z + 0.5);
    int ow = code & 3, lf = (code >> 2) & 7, lb = (code >> 5) & 7;
    bool ctr = ((code >> 8) & 1) == 1, bR = ((code >> 9) & 1) == 1, bL = ((code >> 10) & 1) == 1;
    bool pR = ((code >> 11) & 1) == 1, pL = ((code >> 12) & 1) == 1;
    bool sS = (fl & 1) != 0, sE = (fl & 2) != 0;
    float dr = across * w * 0.5 + w * 0.5;   // metres from the right kerb (of travel along the points)
    float al = along;
    if (ow == 2) { dr = w - dr; al = L - along; bool t = sS; sS = sE; sE = t; }
    if (ow != 0) lb = 0;
    float n = float(max(1, lf + lb));
    float wp_R = pR ? 2.4 : 0.0, wp_L = pL ? 2.4 : 0.0, wb_R = bR ? 1.6 : 0.0, wb_L = bL ? 1.6 : 0.0, wc = ctr ? 3.3 : 0.0;
    float lw = (w - wp_R - wp_L - wb_R - wb_L - wc) / n;
    if (lw < 2.8) { wp_R = 0.0; wp_L = 0.0; lw = (w - wb_R - wb_L - wc) / n; }
    if (lw < 2.6) { wb_R = 0.0; wb_L = 0.0; lw = (w - wc) / n; }
    float x1 = wp_R + wb_R;                    // right edge of the forward lanes
    float xc = x1 + float(lf) * lw;            // centre (start of the turn lane)
    float xb = xc + wc;                        // left edge of the backward lanes (their right, travelling back)
    float xe = w - wp_L - wb_L;
    vec3 Y = vec3(0.66, 0.46, 0.07), Wt = vec3(0.74, 0.74, 0.72);
    float wear = 0.82 + 0.18 * nz(wp * 3.1);
    float paintY = 0.0, paintW = 0.0;
    float toEnd = L - al, toStart = al;
    // centre
    if (ow == 0) {
      if (ctr) {
        paintY += lcov(dr - (xc + 0.12), 0.055) + lcov(dr - (xc + 0.38), 0.055) * dashCov(al, 4.0, 1.5);
        paintY += lcov(dr - (xb - 0.12), 0.055) + lcov(dr - (xb - 0.38), 0.055) * dashCov(al + 2.0, 4.0, 1.5);
      } else {
        paintY += lcov(dr - (xc - 0.13), 0.055) + lcov(dr - (xc + 0.13), 0.055);
      }
    }
    // lane lines: dashed, solid for the last 15 m before a stop bar
    for (int i = 1; i < 7; i++) {
      if (i < lf) { float solid = sE && toEnd < 15.0 ? 1.0 : dashCov(al, 12.0, 3.0); paintW += lcov(dr - (x1 + float(i) * lw), 0.06) * solid; }
      if (i < lb) { float solid = sS && toStart < 15.0 ? 1.0 : dashCov(-al, 12.0, 3.0); paintW += lcov(dr - (xb + float(i) * lw), 0.06) * solid; }
    }
    // bike lanes and parking lines
    if (wb_R > 0.0) paintW += lcov(dr - x1, 0.08);
    if (wb_L > 0.0) paintW += lcov(dr - xe, 0.08);
    if (wp_R > 0.0) paintW += lcov(dr - wp_R, 0.05) * 0.8;
    if (wp_L > 0.0) paintW += lcov(dr - (w - wp_L), 0.05) * 0.8;
    // stencils in the bike lanes, every 55 m (and soon after each intersection)
    if (wb_R > 0.0 && dr > wp_R && dr < x1) {
      float u = mod(al - 9.0, 55.0) - 2.0; vec2 q = vec2(u, (dr - wp_R - wb_R * 0.5));
      if (u > -1.5 && u < 6.0 && al > 6.0 && toEnd > 8.0) paintW += max(bikeGlyph(vec2(q.x, -q.y) * 1.25), arrowGlyph(vec2(q.x - 3.6, q.y) * 1.3));
    }
    if (wb_L > 0.0 && dr > xe && dr < w - wp_L) {
      float u = mod(toEnd - 9.0, 55.0) - 2.0; vec2 q = vec2(u, (w - wp_L - wb_L * 0.5) - dr);
      if (u > -1.5 && u < 6.0 && toStart > 8.0 && toEnd > 6.0) paintW += max(bikeGlyph(vec2(q.x, -q.y) * 1.25), arrowGlyph(vec2(q.x - 3.6, q.y) * 1.3));
    }
    // stop bars across the approach lanes
    float bar = 0.0;
    if (sE) bar += lcov(toEnd - 0.75, 0.3) * step(wp_R, dr) * step(dr, ow == 0 ? xc : xe);
    if (sS && ow == 0) bar += lcov(toStart - 0.75, 0.3) * step(xb, dr) * step(dr, w - wp_L);
    paintW += bar;
    c = mix(c, Y * wear, clamp(paintY, 0.0, 1.0) * 0.92);
    c = mix(c, Wt * wear, clamp(paintW, 0.0, 1.0) * 0.9);
    return c;
  }
`;

const AREA_COL = {
  urban: '#9d988c', rail: '#7d7468', farm: '#5e4e34', grass: '#789a45', wood: '#5a7834', sand: '#b8a27a',
  parking: '#55565a', plaza: '#bdb5a5', playground: '#a88f6a', pitch: '#6ea544', court: '#3f6e5a', track: '#9a4b38',
  stadium: '#6a9a3f', water: '#2f4c52',
};
const LAWN = '#7b9d47';
const SITE_COL = '#6e6255';   // packed brown-grey dirt of a construction site

// The land is there when this returns; its streets, walks and paving come with take(part), as layGround (groundlay.js)
// hands them out: on this page, or in a background thread (groundwork.js).
export function buildGround(world, scene, quality, terrain = null) {
  prepareGround(world);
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
  for (const a of world.areas) {
    const [cls, oFlat, holes] = a, sk = sandKind(world, a);
    if (sk === 'lawn') continue;
    g.fillStyle = sk === 'site' ? SITE_COL : cls === 'parking' && CONCRETE_LOTS.has(world.names[a[3]]) ? '#a9a497' : AREA_COL[cls] || LAWN;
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
  for (const [cls, wdm, flat, nmi] of world.roads) {
    // only streets, painted narrower than the ribbon so the blurry canvas never shows around crisp ribbons
    if (cls > 2) continue;
    const sf = roadSurface(world, cls, nmi, flat);
    g.strokeStyle = sf === 1 ? '#6b4334' : sf === 2 ? '#a9a497' : RC[cls]; g.lineWidth = Math.max(1, (wdm / 10) * sx * 0.7);
    g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const x = tx(flat[i] / 10), y = tz(flat[i + 1] / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  // storefront aprons: paved out to the kerb
  g.fillStyle = '#b4ad9f';
  for (const ap of storefrontAprons(world)) { pathPoly(ap.flat); g.fill(); }
  // building footprints darker (ground at the wall base)
  g.fillStyle = 'rgba(40,36,30,0.55)';
  for (const b of world.b) pathPoly(b[0]), g.fill();

  const tex = new THREE.CanvasTexture(cv);
  // canvas row 0 is the north edge (z0) and the shaders sample v = (z - z0) / H, so no flip (flipY would mirror the map)
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = quality.aniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;

  // Ground mesh: land cover from the canvas inside the bounds, farmland outside.
  const cut = creekMask(world, THREE), cut2 = creekCutMask(world, THREE);
  // (solid: for the pieces nothing is cut from. The graphics cards of Macs and phones skip whatever ends up behind something
  // else, but not under a material that may leave holes: that one is worked out in full)
  const groundMat = (hole = null, solid = false) => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 });
  mat.defines = { ...mat.defines, ...(TR ? { TERRAIN_NORMAL: '' } : {}), ...(solid ? { GROUND_SOLID: '' } : {}) };
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; shader.uniforms.uLand = { value: tex }; texUniforms(shader);
    shader.uniforms.uBounds = { value: new THREE.Vector4(bx0, bz0, W, H) };
    shader.uniforms.uHole = hole || { value: new THREE.Vector4(0, 0, -1, 0) };
    shader.uniforms.uCut = { value: cut ? cut.texture : null }; shader.uniforms.uCutBox = { value: cut ? cut.box : new THREE.Vector4(0, 0, 0, 0) };
    shader.uniforms.uCut2 = { value: cut2 ? cut2.texture : null }; shader.uniforms.uCutBox2 = { value: cut2 ? cut2.box : new THREE.Vector4(0, 0, 0, 0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vGW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; uniform sampler2D uLand; uniform vec4 uBounds; uniform vec4 uHole; varying vec3 vGW;
        uniform sampler2D uCut; uniform vec4 uCutBox; uniform sampler2D uCut2; uniform vec4 uCutBox2;
        ${GLSL_TEX}
        ${GLSL_NOISE}
        ${GLSL_WEATHER}`)
      .replace('#include <map_fragment>', `
        #ifndef GROUND_SOLID
        // terrain grids: a finer grid covers this square (z > 0), or (z < -1.5) this mesh is only for outside the map box
        if (uHole.z > 0.0 && all(lessThan(abs(vGW.xz - uHole.xy), vec2(uHole.z)))) discard;
        // Boneyard Creek's sunken channel (the creek landmark fills it)
        vec2 cuv = (vGW.xz - uCutBox.xy) / max(uCutBox.zw, vec2(1e-3));
        if (uCutBox.z > 0.0 && all(greaterThan(cuv, vec2(0.0))) && all(lessThan(cuv, vec2(1.0))) && texture2D(uCut, cuv).r > 0.5) discard;
        // and its walled stretches east of Goodwin (creek.js creekCuts)
        vec2 cuv2 = (vGW.xz - uCutBox2.xy) / max(uCutBox2.zw, vec2(1e-3));
        if (uCutBox2.z > 0.0 && all(greaterThan(cuv2, vec2(0.0))) && all(lessThan(cuv2, vec2(1.0))) && texture2D(uCut2, cuv2).r > 0.5) discard;
        if (uHole.z < -1.5 && all(greaterThan(vGW.xz, uBounds.xy + 30.0)) && all(lessThan(vGW.xz, uBounds.xy + uBounds.zw - 30.0))) discard;
        #endif
        vec2 luv = (vGW.xz - uBounds.xy) / uBounds.zw;
        vec3 land = texture2D(uLand, luv).rgb;
        // paved town blocks (AREA_COL.urban) against lawn: over a metre a texel, that edge was a smear; up close it is cut
        // sharp halfway, and the paving gets the walks' slabs and grain
        const vec3 PAVE = vec3(0.337, 0.314, 0.262), TURF = vec3(0.198, 0.337, 0.063);
        float tG = clamp(dot(land - PAVE, TURF - PAVE) / dot(TURF - PAVE, TURF - PAVE), 0.0, 1.0);
        float camG = length(vGW.xz - cameraPosition.xz), onIt = (1.0 - smoothstep(0.03, 0.06, length(land - mix(PAVE, TURF, tG)))) * (1.0 - smoothstep(60.0, 140.0, camG));
        float aaG = clamp(fwidth(tG), 0.01, 0.4), cutG = smoothstep(0.5 - aaG, 0.5 + aaG, tG), paved = onIt * (1.0 - cutG);
        land = mix(land, mix(PAVE, TURF, cutG), onIt);
        if (paved > 0.01) {
          vec2 jG = abs(fract(vGW.xz / 3.0) - 0.5) * 3.0, fwG = fwidth(vGW.xz) + 1e-4;
          land *= mix(vec3(1.0), mix(vec3(1.0), texDetail(vGW.xz, 4), 0.75 * uTexOn) * (1.0 - 0.4 * max(clamp((0.008 + 0.5 * fwG.x - jG.x) / fwG.x, 0.0, 1.0) * min(1.0, 0.016 / fwG.x), clamp((0.008 + 0.5 * fwG.y - jG.y) / fwG.y, 0.0, 1.0) * min(1.0, 0.016 / fwG.y))), paved);
        }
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
    const hole = { value: new THREE.Vector4(0, 0, -1, 0) }, isCut = cutsIn([cut, cut2]), inset = S0 / 2 - D * 3, BLOCK = 40;      // (samples along a piece)
    const solid = underAll(groundMat(null, true)), holed = underAll(groundMat());
    const grid = (name, g, size, y) => {
      const o = new THREE.Group(); o.name = name; o.position.y = y;
      o.pieces = pieces(g, size).map((p) => { const m = new THREE.Mesh(p.geo, solid); m.receiveShadow = true; m.name = name; m.matrixAutoUpdate = false; m.renderOrder = LAST.ground; o.add(m); return Object.assign(p, { m }); });
      return o;
    };
    const g0 = new THREE.PlaneGeometry(S0, S0, N0, N0); g0.rotateX(-Math.PI / 2);
    ground = grid('ground', g0, BLOCK * D, 0);
    const D1 = D * 4, n1x = Math.ceil(W / D1) + 2, n1z = Math.ceil(H / D1) + 2;
    const g1 = new THREE.PlaneGeometry(n1x * D1, n1z * D1, n1x, n1z); g1.rotateX(-Math.PI / 2);
    const mid = grid('ground-mid', g1, 32 * D1, -0.08), midSolid = underAll(groundMat(null, true), 3, 6), midHoled = underAll(groundMat(hole), 3, 6);
    mid.position.x = TR.x0 + D / 2 + Math.round((W / 2) / D1) * D1; mid.position.z = TR.z0 + D / 2 + Math.round((H / 2) / D1) * D1;
    for (const p of mid.pieces) { p.x0 += mid.position.x; p.x1 += mid.position.x; p.z0 += mid.position.z; p.z1 += mid.position.z; p.cut = isCut(p.x0, p.z0, p.x1, p.z1); }
    const g2 = new THREE.PlaneGeometry(40000, 40000, 160, 160); g2.rotateX(-Math.PI / 2);
    const far = grid('ground-far', g2, 10000, -0.6), farHoled = underAll(groundMat({ value: new THREE.Vector4(0, 0, -2, 0) })), IN = 30;
    for (const p of [...far.pieces]) {      // (only for outside the map's box)
      if (p.x0 > bx0 + IN && p.x1 < bx0 + W - IN && p.z0 > bz0 + IN && p.z1 < bz0 + H - IN) far.remove(p.m);
      else if (p.x1 > bx0 && p.x0 < bx0 + W && p.z1 > bz0 && p.z0 < bz0 + H) p.m.material = farHoled;
    }
    scene.add(mid, far);
    let cx = NaN, cz = NaN;
    grids = {
      update(x, z) {
        // snap to elevation samples (texel centres), in steps of 4 samples so the grid rarely moves
        const sx = TR.x0 + D / 2 + Math.round((x - TR.x0 - D / 2) / (D * 4)) * D * 4, sz = TR.z0 + D / 2 + Math.round((z - TR.z0 - D / 2) / (D * 4)) * D * 4;
        if (sx === cx && sz === cz) return;
        cx = sx; cz = sz; ground.position.set(sx, 0, sz); hole.value.set(sx, sz, inset, 0);
        for (const p of ground.pieces) p.m.material = isCut(p.x0 + sx, p.z0 + sz, p.x1 + sx, p.z1 + sz) ? holed : solid;
        for (const p of mid.pieces) {
          p.m.visible = !(p.x0 > sx - inset && p.x1 < sx + inset && p.z0 > sz - inset && p.z1 < sz + inset);      // (all of it under the fine grid)
          p.m.material = p.cut || (p.x1 > sx - inset - 1 && p.x0 < sx + inset + 1 && p.z1 > sz - inset - 1 && p.z0 < sz + inset + 1) ? midHoled : midSolid;
        }
      },
    };
  }
  ground.name = 'ground'; if (ground.isMesh) ground.receiveShadow = true;
  scene.add(ground);

  const roads = new THREE.Group(); roads.name = 'roads'; scene.add(roads);
  const out = { ground, canvas: cv, texture: tex, areas: {}, roads, update: grids ? grids.update : () => {} };
  let mats = null;
  out.take = (part) => {
    if (part.areas) out.areas = drawAreas(part.areas, scene);
    else if (part.road) return drawRoad(part, roads, mats || (mats = { road: roadMaterial(), water: waterMaterial() }));
    else if ('paved' in part) world._paved = part.paved;   // (the grass keeps off it)
    return null;
  };
  return out;
}

// is anything cut out of the land in this box (creekMask, creekCutMask)? By squares: those the outlines pass, and those
// whose middle lies inside one.
function cutsIn(masks) {
  const Q = 12, hit = new Set(), k = (i, j) => i * 65536 + j; let any = false, X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9;
  for (const m of masks) for (const r of m ? m.rings : []) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
      const [ax, az] = r[a], [bx, bz] = r[b], n = Math.ceil(Math.hypot(bx - ax, bz - az)) + 1; any = true;
      for (let s = 0; s <= n; s++) { const x = bx + (ax - bx) * s / n, z = bz + (az - bz) * s / n; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); for (const dx of [-1, 1]) for (const dz of [-1, 1]) hit.add(k(Math.floor((x + dx) / Q), Math.floor((z + dz) / Q))); }
    }
    for (let i = Math.floor(x0 / Q); i <= x1 / Q; i++) for (let j = Math.floor(z0 / Q); j <= z1 / Q; j++) {
      const x = (i + 0.5) * Q, z = (j + 0.5) * Q; let c = false;
      for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > z) !== (r[b][1] > z) && x < (r[b][0] - r[a][0]) * (z - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) c = !c;
      if (c) hit.add(k(i, j));
    }
    X0 = Math.min(X0, x0); X1 = Math.max(X1, x1); Z0 = Math.min(Z0, z0); Z1 = Math.max(Z1, z1);
  }
  return (x0, z0, x1, z1) => {
    if (!any || x1 < X0 - 1 || x0 > X1 + 1 || z1 < Z0 - 1 || z0 > Z1 + 1) return false;
    for (let i = Math.floor(Math.max(x0, X0 - Q) / Q); i <= Math.min(x1, X1 + Q) / Q; i++) for (let j = Math.floor(Math.max(z0, Z0 - Q) / Q); j <= Math.min(z1, Z1 + Q) / Q; j++) if (hit.has(k(i, j))) return true;
    return false;
  };
}

// ---------------------------------------------------------------- polygon areas (paved / water / courts)
// a shape's flat arrays (groundlay.js) as a geometry: { name: [array, numbers a corner, normalized] }
function geoOf(index, box, attrs) {
  const g = new THREE.BufferGeometry();
  for (const [k, [a, n, norm]] of Object.entries(attrs)) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(box[0], box[1], box[2]), new THREE.Vector3(box[3], box[4], box[5]));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(box[6], box[7], box[8]), box[9]);
  return g;
}
const allUp = (n) => { const a = new Int8Array(n * 4); for (let i = 1; i < a.length; i += 4) a[i] = 127; return [a, 4, true]; };   // (for materials that ask for normals)
function drawAreas({ paved, water }, scene) {
  const out = {};
  if (paved) {
    const geo = geoOf(paved.index, paved.bounds, { position: [paved.position, 3], aCls: [paved.aCls, 1], normal: allUp(paved.aCls.length) });
    const mat = underAll(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 1.94, 2);
    // (barely nearer than the land it is cut to fit; a whole pixel, 30 cm at 230 m, hid every bay line laid on it from the air)
    fogify(mat, (shader) => {
      shader.uniforms.uNoise = U.uNoise; texUniforms(shader);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCls; varying float vCls; varying vec3 vAW;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n vCls = aCls; vAW = (modelMatrix * vec4(transformed,1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uNoise; varying float vCls; varying vec3 vAW; ${GLSL_NOISE} ${GLSL_WEATHER} ${GLSL_TEX}`)
        .replace('#include <map_fragment>', `
          vec3 c; float rr = 0.9;
          int k = int(vCls + 0.5);
          if (k == 0) c = vec3(0.075, 0.077, 0.082);
          else if (k == 1) { c = vec3(0.42, 0.394, 0.35); vec2 pv = fract(vAW.xz / vec2(0.6, 0.3)); float j = max(1.0 - smoothstep(0.0, 0.06, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y)); c *= 1.0 - 0.18 * j * (1.0 - smoothstep(0.01, 0.04, fwidth(vAW.x))); }
          else if (k == 2) { c = vec3(0.09, 0.22, 0.17); }
          else if (k == 3) { c = vec3(0.36, 0.11, 0.07); }
          else if (k == 5) { c = vec3(0.35, 0.26, 0.16); }
          else if (k == 9) {
            // a concrete surface lot: pale weathered slabs on a 4.6 m saw-cut grid, darker oil drips down the stalls
            c = vec3(0.4, 0.385, 0.35) * (0.92 + 0.12 * fbm3(vAW.xz * 0.35));
            float fwC = fwidth(vAW.x);
            vec2 jq = abs(fract(vAW.xz / 4.6) - 0.5);
            float jc = 1.0 - smoothstep(0.485, 0.495, max(jq.x, jq.y));
            c *= 1.0 - 0.28 * (1.0 - jc) * (1.0 - smoothstep(0.02, 0.08, fwC));
            c *= 1.0 - 0.22 * smoothstep(0.62, 0.8, fbm3(vAW.xz * 0.5 + 13.0));
            rr = 0.86;
          }
          else if (k == 6) { c = vec3(0.5, 0.42, 0.28); }
          else if (k == 8) {
            // construction site: packed brown-grey dirt, gravel speckle, faint tyre ruts in patches
            c = vec3(0.2, 0.16, 0.12) * (0.86 + 0.24 * fbm3(vAW.xz * 0.06));
            float fwS = fwidth(vAW.x), nearS = 1.0 - smoothstep(0.03, 0.12, fwS);
            float gr = nzs(vAW.xz * 9.0) * 0.6 + nzs(vAW.xz * 23.0) * 0.4;
            c *= mix(1.0, 0.72 + 0.56 * gr, nearS);
            vec2 dirR = normalize(vec2(0.8, 0.6) + 0.5 * vec2(fbm3(vAW.xz * 0.01) - 0.5, 0.0));
            float u = dot(vAW.xz, vec2(-dirR.y, dirR.x)) + 5.0 * fbm3(vAW.xz * 0.025), r = mod(u, 11.0);
            float rut = (1.0 - smoothstep(0.12, 0.3, abs(r - 2.0))) + (1.0 - smoothstep(0.12, 0.3, abs(r - 3.8)));
            c *= 1.0 - 0.13 * rut * smoothstep(0.45, 0.7, fbm3(vAW.xz * 0.04 + 7.0));
            rr = 0.97;
          }
          else { c = vec3(0.12, 0.25, 0.06); float s = step(0.5, fract(vAW.x / 9.0)); c *= 0.9 + 0.12 * s; }
          c *= 0.85 + 0.25 * fbm3(vAW.xz * 0.15);
          c *= 0.92 + 0.12 * nzs(vAW.xz * 3.0);
          // the streets' and walks' own photo grain (asphalt lots, concrete)
          vec3 rN = vec3(0.0);
          if (uTexOn > 0.001 && (k == 0 || k == 1 || k == 8 || k == 9)) {
            int L = k == 0 ? 5 : k == 8 ? 7 : 4; float tk = uTexOn * (k == 0 ? 1.0 : 0.75); vec4 nr = texNR(vAW.xz, L);
            c *= mix(vec3(1.0), texDetail(vAW.xz, L), tk); rr = mix(rr, 0.6 + 0.4 * nr.w, tk);
            rN = vec3(nr.x, 0.0, -nr.y) * tk * (k == 0 ? 0.9 : 0.6);
          }
          c = weatherSurface(c, rr, vAW.xz, 1.0, k == 0 ? 0.55 : k == 1 ? 0.6 : 1.0);
          diffuseColor.rgb = c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * rN);');
    });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'areas'; m.renderOrder = LAST.areas; scene.add(m); out.paved = m;
  }
  if (water) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(water, 3));
    geo.computeVertexNormals(); fixWinding(geo);
    const m = new THREE.Mesh(geo, waterMaterial()); m.receiveShadow = true; m.name = 'water'; scene.add(m); out.water = m;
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
      uniform sampler2D uNoise; uniform float uTime; varying vec3 vWW; ${GLSL_NOISE}
      vec2 ripple(vec2 p) {          // the slope of smooth noise (rounded between its corners: straight blends glint in squares)
        vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
        float a = nz(i), b = nz(i + vec2(1.0, 0.0)), c = nz(i + vec2(0.0, 1.0)), d = nz(i + vec2(1.0));
        return du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // three drifting sets of ripples, 3 m, 70 and 32 cm, under gusts that ruffle one patch and leave the next smooth. Each
        // lies down before it is finer than the pixels, and what the surface loses in slope it gains in roughness: far water
        // is dark, streaked by the wind, with a soft sheen of sun, neither a field of white specks nor a grey sheet.
        vec2 q = vWW.xz * 0.35, dq = fwidth(vWW.xz); float fw = max(dq.x, dq.y);
        float gust = nzs(vWW.xz * vec2(0.05, 0.11) + uTime * 0.03), k0 = 1.0 - smoothstep(0.5, 1.6, fw), k1 = 1.0 - smoothstep(0.1, 0.35, fw), k2 = 1.0 - smoothstep(0.045, 0.16, fw);
        vec2 sl = (0.03 + 0.06 * gust) * k0 * ripple(q * vec2(0.8, 1.3) + uTime * 0.25) + 0.12 * k1 * ripple(q * 4.0 + uTime * 0.6) + 0.135 * k2 * ripple(q * 9.0 - uTime * 0.9);
        vec3 wn = normalize(vec3(-sl.x, 1.0, -sl.y)), nx = dFdx(wn), ny = dFdy(wn);
        float var = (0.01 * (1.0 - k1 * k1) + 0.013 * (1.0 - k2 * k2)) * (0.5 + gust) + min(0.25 * (dot(nx, nx) + dot(ny, ny)), 0.02);
        roughnessFactor = sqrt(sqrt(pow(roughnessFactor, 4.0) + 2.0 * var));
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
      // the sun's sheen levels off well under white (a whole pond of mirrored sun burnt out and bloomed); single ripples near by may sparkle
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular /= 1.0 + dot(reflectedLight.directSpecular, vec3(0.333)) / (0.03 + 0.07 * gust + 1.3 * k2 * k2);');
  });
  return m;
}

// ---------------------------------------------------------------- road and path ribbons
// One 500 m square of streets and walks into the scene. Returns its meshes.
function drawRoad({ road, shape, cut, bounds: box }, group, mats) {
  const water = road === 'water', attrs = { position: [shape.position, 3], aRun: [shape.aRun, 2], aSide: [shape.aSide, 4], aKerb: [shape.aKerb, 4, true] };
  if (water) attrs.normal = allUp(shape.position.length / 3);
  const geo = geoOf(shape.index, box, attrs), made = [];
  // (pieces of the same kilometre in a group, which can sit out a frame as one: occlude.js)
  for (const p of water ? [{ geo }] : cutUp(geo, cut)) {
    const m = new THREE.Mesh(p.geo, water ? mats.water : mats.road); made.push(m);
    m.receiveShadow = true; m.name = 'roads:' + road; if (!water) m.renderOrder = LAST.roads;
    if (water) { group.add(m); continue; }
    const s = 'km:' + Math.floor((p.x0 + p.x1) / 2000) + ',' + Math.floor((p.z0 + p.z1) / 2000);
    let k = group.children.find(o => o.userData.km === s); if (!k) { k = new THREE.Group(); k.name = 'roads'; k.userData.km = s; group.add(k); }
    k.add(m);
  }
  return made;
}
// every square of them at once, for tools/ground-check.mjs
export function buildRoads(world, scene, TR) {
  prepareGround(world);
  const group = new THREE.Group(), mats = { road: roadMaterial(), water: waterMaterial() }, chunks = layRibbons(world, TR); group.name = 'roads';
  for (const [road, c] of chunks) { if (TR) settle(c, TR); const shape = packStreet(c); drawRoad({ road, shape, cut: order(shape.position, shape.index, 250, 12000), bounds: bounds(shape.position) }, group, mats); }
  scene.add(group); return group;
}

const STREET_IN = /* glsl */`attribute vec2 aRun; attribute vec4 aSide; attribute vec4 aKerb; varying vec4 vRoad; varying vec3 vLane; varying vec2 vKerb;
void streetIn() { float f = floor(aSide.w / 64.0); vRoad = vec4(aRun.x, aSide.x / 8192.0, aSide.w - f * 64.0, aSide.y / 256.0); vLane = vec3(aSide.z, aRun.y, f); vKerb = aKerb.xy; }`;

function roadMaterial() {
  const mat = lieFlat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }));
  mat.defines = { ...mat.defines, SUN_CLOSE: '' };   // (not in the sun's map itself: asked half a metre up, a car's shadow lay beside its place and missed the bay lines)
  fogify(mat, (shader) => {
    shader.uniforms.uNoise = U.uNoise; texUniforms(shader); blkUniforms(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${STREET_IN} varying vec3 vRW;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n streetIn(); vRW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying vec4 vRoad; varying vec3 vLane; varying vec2 vKerb; varying vec3 vRW; ${GLSL_NOISE} ${GLSL_WEATHER} ${GLSL_TEX}
      ${GLSL_LANES} ${GLSL_BLK} ${GLSL_BLK_ROAD}
      const vec3 CONC = vec3(0.385, 0.362, 0.324);   // a concrete walk
      float cut(float a, float period) { return lcov((fract(a / period) - 0.5) * period, 0.008); }   // joints halfway between multiples of period`)
      .replace('#include <map_fragment>', `
        float along = vRoad.x, across = vRoad.y, w = vRoad.w; int kk = int(vRoad.z + 0.5);
        int sf = kk / 16, k = kk - sf * 16;     // class, and the street's surface (0 asphalt, 1 brick, 2 concrete)
        float ax = abs(across) * w * 0.5;      // metres from centre line
        float edge = w * 0.5 - ax;             // metres from edge
        bool kerbOn = (across < 0.0 ? vKerb.x : vKerb.y) > 0.0;   // off where this edge lies on another street
        vec3 c, c0 = vec3(0.0), pC = vec3(0.7, 0.7, 0.67); float rr = 0.9, pM = 0.0;
        float fw = fwidth(along);
        float aa = 1.0 - smoothstep(0.05, 0.25, fw);
        if (k <= 2 && (sf == 1 || sf == 3)) {
          // brick pavers in running bond, each course laid across the street (0.1 x 0.21 m), in sand joints: a muted
          // red-brown with darker purple and paler orange bricks among them, fading to their mean colour with distance
          float u = along / 0.1, cu = floor(u);
          float v = across * w * 0.5 / 0.21 + 0.5 * mod(cu, 2.0), cv = floor(v);
          float h = hash12(vec2(cu, cv) + 0.37);
          vec3 bc = h < 0.62 ? mix(vec3(0.17, 0.062, 0.04), vec3(0.25, 0.098, 0.058), h / 0.62) : mix(vec3(0.25, 0.098, 0.058), vec3(0.115, 0.05, 0.042), (h - 0.62) / 0.38);
          vec2 f = abs(fract(vec2(u, v)) - 0.5);
          float jt = max(smoothstep(0.38, 0.47, f.x), smoothstep(0.44, 0.485, f.y));
          float pat = 1.0 - smoothstep(0.012, 0.05, fw);
          c = mix(vec3(0.175, 0.07, 0.047), mix(bc, vec3(0.07, 0.058, 0.05), jt * 0.85), pat);
          c *= 0.84 + 0.28 * fbm3(vRW.xz * 0.3);
          // worn wheel tracks: smoother and greyer
          if (sf == 1) {
            float trk = 1.0 - smoothstep(0.35, 0.8, abs(abs(ax - w * 0.25) - 0.9));
            c = mix(c, c * vec3(1.06, 0.96, 0.92), 0.35 * trk);
            if (k <= 1 && edge < 0.18 && kerbOn) { c = vec3(0.42, 0.40, 0.36); }   // curb
          }
          rr = 0.82;
        } else if (k <= 2 && sf == 2) {
          // concrete drive: pale slabs, a joint down the middle and across every 4.5 m
          c = vec3(0.4, 0.385, 0.35) * (0.9 + 0.14 * fbm3(vRW.xz * 0.4));
          c *= 1.0 - 0.4 * max(cut(along, 4.5), lcov(ax, 0.012));
          c *= 1.0 - 0.2 * smoothstep(0.62, 0.8, fbm3(vRW.xz * 0.5 + 13.0));
          rr = 0.86;
        } else if (k <= 2) {
          c = k == 2 ? vec3(0.085, 0.085, 0.088) : vec3(0.062, 0.062, 0.066);
          c *= 0.85 + 0.3 * fbm3(vRW.xz * 0.4);
          c *= 0.9 + 0.15 * nz(vRW.xz * 9.0);
          // patched cracks / tar seams
          float seam = smoothstep(0.92, 0.97, nzs(vRW.xz * 0.9)); c *= 1.0 - 0.25 * seam;
          c0 = c; if (vLane.x > 0.5) c = paintLanes(c, along, across, w, vLane, vRW.xz); pM = clamp((c.r - c0.r) / 0.5, 0.0, 1.0); if (c.b < c.r * 0.6) pC = vec3(0.68, 0.43, 0.05);
          if (k <= 1 && edge < 0.18 && kerbOn) { c = vec3(0.42, 0.40, 0.36); }   // curb
          rr = 0.92;
        } else if (k == 13) {
          // a lot's stall row: a white line every 2.7 m across its depth (ends 0.25 m short); the lot shows between
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          float paint = clamp(lcov((fract(along / 2.7 + 0.5) - 0.5) * 2.7, 0.05) * step(0.25, edge), 0.0, 1.0);
          if (paint < (sf == 0 ? 0.01 : 0.06)) discard;
          c = mix(sf == 0 ? vec3(0.4, 0.385, 0.35) : vec3(0.1), vec3(0.74, 0.74, 0.72) * wear, paint * 0.9);
          rr = 0.8;
        } else if (k == 15) {
          c = CONC * (0.92 + 0.15 * fbm3(vRW.xz * 1.5)) * (1.0 - 0.45 * cut(along, 3.0));   // the rim of an asphalt lot or drive
        } else if (k == 14) {
          // a street tree's pit: bark mulch in a steel edge
          float e = min(edge, w * 0.5 - abs(along));
          c = e < 0.05 ? vec3(0.1, 0.1, 0.1) : mix(vec3(0.075, 0.045, 0.028), vec3(0.17, 0.105, 0.065), hash12(floor(vRW.xz / vec2(0.055, 0.03)) + floor(nz(vRW.xz * 4.0) * 6.0))) * (0.8 + 0.4 * nz(vRW.xz * 6.0));
          rr = 0.95;
        } else if (k == 3) {
          c = vec3(0.44, 0.40, 0.35);
          vec2 pv = fract(vRW.xz / vec2(0.5, 0.25)); float j = max(1.0 - smoothstep(0.0, 0.07, pv.x), 1.0 - smoothstep(0.0, 0.1, pv.y));
          c *= 1.0 - 0.2 * j * aa;
        } else if (k == 4 || k == 6) {
          // concrete slabs 1.5 m long, each poured a shade apart, a sawn joint between them and one along the edge (which
          // is also the seam where another walk meets this one); a wide walk has joints lengthwise too
          float slab = hash12(vec2(floor(along / 1.5 + 0.5), vLane.y * 91.0)), n = max(1.0, floor(w / 1.7));
          c = CONC * (0.95 + 0.1 * slab) * (0.9 + 0.15 * fbm3(vRW.xz * 1.5));
          c *= 1.0 - 0.42 * max(cut(along, 1.5), max(lcov(edge, 0.014), n > 1.5 ? cut(across * w * 0.5 + w * 0.5 * (n - 1.0) / n + w, w / n) * step(0.1, edge) : 0.0));
        } else if (k == 11) {
          // storefront apron: scored concrete squares, a band of brick pavers along the kerb with the street trees in it
          float ke = across > 0.0 ? edge : w - edge;   // from the kerb
          c = CONC * (0.95 + 0.1 * hash12(floor(vec2(along, ke - 1.1) / 1.5 + 0.5) + 7.0)) * (0.9 + 0.15 * fbm3(vRW.xz * 1.5));
          c *= 1.0 - 0.42 * max(cut(along, 1.5), cut(ke - 1.1, 1.5));
          if (across > 0.0 && ke < 1.1 && w > 3.2) {
            vec2 pv = fract(vec2(along / 0.2, ke / 0.1)); float j = max(1.0 - smoothstep(0.0, 0.08, pv.x), 1.0 - smoothstep(0.0, 0.12, pv.y));
            c = vec3(0.34, 0.17, 0.12) * (0.85 + 0.3 * hash12(floor(vec2(along / 0.2, ke / 0.1)))) * (1.0 - 0.3 * j * aa);
            if (ke > 1.0 || ke < 0.15) c = vec3(0.45, 0.43, 0.4);
          }
        } else if (k == 5) {
          // a street's cycle track: asphalt, white edge lines and a stencilled bike and arrow every 40 m (each way on a
          // two-way track, with its dashed yellow centre line)
          c = vec3(0.075, 0.075, 0.078) * (0.9 + 0.2 * fbm3(vRW.xz * 0.5));
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          bool two = w > 1.9;
          float pW = lcov(edge - 0.12, 0.05);
          float pY = two ? lcov(ax, 0.05) * dashCov(along, 4.0, 2.0) : 0.0;
          float lw = two ? w * 0.5 : w, sc = clamp(lw / 1.5, 0.55, 1.0);
          float v = two ? (across > 0.0 ? ax - lw * 0.5 : lw * 0.5 - ax) : across * w * 0.5;
          float u = mod(along - (two && across > 0.0 ? 20.0 : 0.0), 40.0) - 4.0;
          float dir = two && across > 0.0 ? -1.0 : 1.0;
          if (abs(u) < 4.0) pW += max(bikeGlyph(vec2(u * dir + 1.0, -v * dir) / (0.8 * sc) + vec2(0.0, -0.38)), arrowGlyph(vec2(u * dir - 1.8, v * dir) / (0.8 * sc)));
          c = mix(c, vec3(0.66, 0.46, 0.07) * wear, clamp(pY, 0.0, 1.0) * 0.9 * aa);
          c = mix(c, vec3(0.74, 0.74, 0.72) * wear, clamp(pW, 0.0, 1.0) * 0.88 * aa);
          pM = clamp(max(pW, pY), 0.0, 1.0); if (pY > pW) pC = vec3(0.68, 0.43, 0.05);
        } else if (k == 12) {
          // a bike path across campus: weathered, lighter asphalt with soft worn edges, no road paint
          c = vec3(0.17, 0.168, 0.162) * (0.88 + 0.22 * fbm3(vRW.xz * 0.35));
          c *= 0.94 + 0.1 * nz(vRW.xz * 6.0);
          c *= 0.82 + 0.18 * smoothstep(0.0, 0.35, edge);
          float seam = smoothstep(0.93, 0.98, nzs(vRW.xz * 0.7)); c *= 1.0 - 0.18 * seam;
        } else if (k == 7) {
          c = vec3(0.36, 0.31, 0.24) * (0.85 + 0.3 * nz(vRW.xz * 7.0));
        } else if (k == 8) {
          // crosswalk: ladder bars (parallel to traffic), or two transverse lines along its edges; no ribbon colour of
          // its own, so it lies on whatever asphalt is under it
          c = vec3(0.07) * (0.85 + 0.3 * fbm3(vRW.xz * 0.4));
          float wear = 0.82 + 0.18 * nz(vRW.xz * 3.1);
          // (style 3: a bike path's crossing, dashed edge lines)
          float paint = vLane.z > 2.5 ? lcov(edge - 0.12, 0.07) * dashCov(along, 1.2, 0.6)
                      : vLane.z > 1.5 ? lcov(edge - 0.22, 0.15)
                                      : lcov((fract(ax / 0.9) - 0.5) * 0.9, 0.22) * step(0.3, edge);
          if ((vLane.z > 1.5 || vLane.y > 0.5) && paint < 0.01) discard;   // two-line style, or on bricks: the street shows through
          c = mix(c, vec3(0.74, 0.74, 0.72) * wear, paint * 0.9); pM = paint;
        } else {
          // rail bed: ballast with two steel rails
          c = vec3(0.24, 0.22, 0.2) * (0.8 + 0.4 * nz(vRW.xz * 12.0));
          float tie = step(0.6, fract(along / 0.6));
          if (ax < 1.3) c = mix(c, vec3(0.2, 0.15, 0.1), tie * 0.8 * aa);
          if (abs(ax - 0.72) < 0.05) { c = vec3(0.35, 0.33, 0.32); rr = 0.4; }
        }
        // photo grain and relief: asphalt on streets and drives, cast concrete on walks
        vec3 rN = vec3(0.0);
        if (uTexOn > 0.001 && sf != 1 && sf != 3 && (k <= 2 || k == 5 || k == 12 || k == 4 || k == 6 || k == 11 || k == 15)) {
          bool asph = (k <= 2 && sf == 0) || k == 5 || k == 12;
          int L = asph ? 5 : 4;
          float tk = uTexOn * (asph ? 1.0 : 0.75);
          vec3 d = texDetail(vRW.xz, L);
          vec4 nr = texNR(vRW.xz, L);
          bool paint = asph && dot(c, vec3(0.33)) > 0.2;      // lane paint and curbs keep their colour, gain the grain
          c *= mix(vec3(1.0), paint ? mix(vec3(1.0), d, 0.4) : d, tk);
          rr = mix(rr, 0.6 + 0.4 * nr.w, tk);
          rN = vec3(nr.x, 0.0, -nr.y) * tk * (asph ? 0.9 : 0.6);
        }
        #ifdef RICH
        float rich = richAt(vRW.xz) * uBlkOn;
        if (rich > 0.001) {
          vec3 qc = c, qn = rN; float qr = rr, s = across * w * 0.5; bool curb = k <= 1 && edge < 0.18 && kerbOn;
          float jl = abs(fract(along / 1.5) - 0.5) * 1.5;
          if ((k <= 2 && sf == 0 || k == 5 || k == 8) && !curb) richAsphalt(vRW.xz, along, k == 8 ? edge : s, k <= 1 && kerbOn ? edge - 0.18 : 9.0, pM, pC, qc, qr, qn);
          else if (k == 4 || k == 6 || k == 15 || curb) {
            float n = max(1.0, floor(w / 1.7)), wj = w / n; float jc = curb ? 9.0 : min(edge, n > 1.5 ? abs(fract((s + w * 0.5 * (n - 1.0) / n + w) / wj) - 0.5) * wj : 9.0);
            qc = CONC * (curb ? 1.12 : 1.0); richWalk(vRW.xz, min(jl, jc), floor(along / 1.5 + 0.5) + 17.0 * floor((s + w) / wj) + vLane.y * 91.0, 9.0, qc, qr, qn);
          } else if (k == 11) {
            float ke = across > 0.0 ? edge : w - edge; qc = CONC;
            if (across > 0.0 && ke < 1.1 && w > 3.2 && ke > 0.15 && ke < 1.0) richPavers(vec2(along, ke), vRW.xz, qc, qr, qn);
            else richWalk(vRW.xz, min(jl, min(abs(fract((ke - 1.1) / 1.5) - 0.5) * 1.5, ke < 1.1 ? min(abs(ke - 1.05), 1.0) + 0.05 : 9.0)), floor(along / 1.5 + 0.5) + 17.0 * floor((ke - 1.1) / 1.5 + 0.5), w - ke, qc, qr, qn);
          }
          c = mix(c, qc, rich); rr = mix(rr, qr, rich); rN = mix(rN, qn, rich);
        }
        #endif
        // plowed streets keep snow at the curbs; sidewalks are shovelled down the middle
        float cover = k <= 2 ? 0.25 + 0.7 * (1.0 - smoothstep(0.0, 1.4, edge)) : (k == 4 || k == 6 || k == 11 || k == 12) ? 0.35 + 0.5 * (1.0 - smoothstep(0.0, 0.5, edge)) : k == 8 ? 0.3 : 0.9;
        c = weatherSurface(c, rr, vRW.xz, 1.0, cover);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * rN);');
  });
  return mat;
}
