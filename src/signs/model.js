// What a sign over a game is made of: a badge of brass and enamel as a big lapel pin would be, both faces the same: a rounded
// square (the shape the badges have on the maps) of coloured enamel, the game's drawing lying on it in cream enamel with a
// brass wire round it, a thick polished brass rim with a row of small bulbs, and a brass point below that says "here".
// Two twigs of laurel lie along the lower edge once the game is won with honors. The same badge on a post is the sign
// beside the door, and lying flat it is a medallion in the paving. All of them are one instanced mesh: one draw.
//
// Colours, drawings and states are per instance: aCol the enamel, aIs { cell of the atlas, state 0 1 2, what (0 sign,
// 1 on a post, 2 in the paving), lights: 0 steady, 1 running, 2 running fast, the enamel breathing: something is new }. Which part a vertex belongs to is in aK.x, and parts an instance does
// not have fold up into a point.
import * as THREE from 'three';
import { U, fogify } from '../env.js';
import { drawBadge } from '../fun/games.js';

export const HIGH = 2.92, POST = 2.35;   // the badge's height in its own units, point and all; how high the middle of a standing sign is (m)
export const UNIT_POST = 0.36, UNIT_FLAT = 0.62;   // m a unit: the badge on a post is 85 cm across, the medallion 1.45 m
const R = 0.571, RIM = 0.17;             // corner radius of the enamel (half a side is 1), the rim round it
const PART = { brass: 0, front: 1, back: 2, bulb: 3, laurel: 4, post: 5, tip: 6 };
const CELL = 128, COLS = 4;

export function badgeGeometry(low) {
  const P = [], N = [], K = [], I = [], seg = low ? 3 : 6, sharp = Math.PI / 180;
  const v = (p, n, part, u = 0, w = 0, ph = 0) => { P.push(...p); N.push(...n); K.push(part, u, w, ph); return P.length / 3 - 1; };
  // the outline: points and their outward normals, going round
  const O = []; for (let c = 0; c < 4; c++) { const a0 = c * Math.PI / 2, cx = (c === 0 || c === 3 ? 1 : -1) * (1 - R), cy = (c < 2 ? 1 : -1) * (1 - R); for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; O.push([cx, cy, Math.cos(a), Math.sin(a)]); } }
  const n = O.length, at = (o, off) => [o[0] + o[2] * (R + off), o[1] + o[3] * (R + off)];
  // the rim, once round: [how far out, forward], the way it faces; mirrored for the back
  const half = low ? [[0, 0.09, -30], [0.035, 0.2, 25], [0.125, 0.2, 60], [RIM, 0.09, 85]] : [[0, 0.09, -35], [0.012, 0.165, -20], [0.045, 0.21, 45], [0.12, 0.21, 60], [0.158, 0.165, 70], [RIM, 0.08, 88]];
  const prof = [...half.map(([o, z, a]) => [o, z, a * sharp]), ...[...half].reverse().map(([o, z, a]) => [o, -z, Math.PI - a * sharp])];
  const nor = (a) => (a > Math.PI / 2 ? [Math.sin(a), Math.cos(a)] : [Math.sin(a), Math.cos(a)]);
  const base = P.length / 3; for (const [off, z, a] of prof) { const [s, c] = nor(a); for (const o of O) { const [x, y] = at(o, off); v([x, y, z], [o[2] * s, o[3] * s, c], PART.brass); } }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * n + i, b = base + j * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  // the two fields of enamel, a little domed (the shader rounds their light)
  for (const f of [1, -1]) { const m = v([0, 0, f * 0.135], [0, 0, f], f > 0 ? PART.front : PART.back, 0, 0), r0 = P.length / 3; for (const k of [0.62, 1]) for (const o of O) { const [x, y] = at(o, 0.004), X = x * k, Y = y * k; v([X, Y, f * (k < 1 ? 0.122 : 0.09)], [0, 0, f], f > 0 ? PART.front : PART.back, X * f, Y); }
    for (let i = 0; i < n; i++) { const a = r0 + i, b = r0 + (i + 1) % n, c = a + n, d = b + n; if (f > 0) I.push(m, a, b, a, c, b, b, c, d); else I.push(m, b, a, a, b, c, b, d, c); } }
  // the bulbs, evenly round the rim on both faces
  const L = [0]; for (let i = 0; i < n; i++) { const a = at(O[i], 0.082), b = at(O[(i + 1) % n], 0.082); L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const nb = 24, br = 0.056; for (let b = 0; b < nb; b++) { const s = (b + 0.5) / nb * L[n]; let i = 0; while (L[i + 1] < s) i++; const a = at(O[i], 0.082), c = at(O[(i + 1) % n], 0.082), t = (s - L[i]) / (L[i + 1] - L[i]), x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t;
    for (const f of [1, -1]) { const k = low ? 4 : 6, top = v([x, y, f * (0.21 + br * 1.05)], [0, 0, f], PART.bulb, x, y, b / nb), rings = low ? [[1, 0]] : [[0.8, 0.72], [1, 0]], r0 = P.length / 3; for (const [q, h] of rings) for (let j = 0; j < k; j++) { const g = j / k * Math.PI * 2; v([x + Math.cos(g) * br * q, y + Math.sin(g) * br * q, f * (0.205 + br * h)], [Math.cos(g) * q, Math.sin(g) * q, f * (h + 0.1)], PART.bulb, x, y, b / nb); }
      for (let j = 0; j < k; j++) { const p = r0 + j, q = r0 + (j + 1) % k; if (f > 0) I.push(top, p, q); else I.push(top, q, p); if (rings.length > 1) { if (f > 0) I.push(p, p + k, q, q, p + k, q + k); else I.push(p, q, p + k, q, q + k, p + k); } } } }
  // the point below
  { const y0 = -1 - RIM + 0.015, w = 0.3, d = 0.075, y1 = y0 - 0.4, F = [[[-w, y0, d], [0, y1, 0], [w, y0, d], [0, y0, d + 0.02]], [[w, y0, -d], [0, y1, 0], [-w, y0, -d], [0, y0, -d - 0.02]]];
    for (const [a, b, c, m] of F) { const f = Math.sign(m[2]); for (const [p, q, r, nx] of [[a, b, m, -0.45], [m, b, c, 0.45]]) { const nn = [nx, -0.2, f]; I.push(v(p, nn, PART.tip), v(q, nn, PART.tip), v(r, nn, PART.tip)); } } }
  // laurel: two twigs of leaves, from under the badge up its sides
  { const leaves = low ? 6 : 8, r = 1 + RIM + 0.1; for (const s of [1, -1]) for (let i = 0; i < leaves; i++) for (const side of [1, -1]) {
    const a = -Math.PI / 2 + s * (0.3 + i / (leaves - 1) * 1.62), q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), rr = r * (1 + (1 / q - 1) * 0.52), cx = Math.cos(a) * rr, cy = Math.sin(a) * rr, dir = a + s * (Math.PI / 2 - side * 0.62), l = 0.33 * (1 - i / leaves * 0.35), w = l * 0.2, ux = Math.cos(dir), uy = Math.sin(dir), z = side * 0.015;
    const b = [cx, cy, z], t = [cx + ux * l, cy + uy * l, z * 0.4], m1 = [cx + ux * l * 0.45 - uy * w, cy + uy * l * 0.45 + ux * w, z], m2 = [cx + ux * l * 0.45 + uy * w, cy + uy * l * 0.45 - ux * w, z];
    for (const f of [1, -1]) { const rib = [cx + ux * l * 0.45, cy + uy * l * 0.45, z + f * 0.045], e = (p, k) => v(p, [-uy * k * 0.6, ux * k * 0.6, f], PART.laurel); for (const [p, k] of [[m1, 1], [m2, -1]]) { const A = e(b, k), B = e(rib, k), C = e(p, k), D = e(t, k), flip = (k > 0) !== (f > 0); if (flip) I.push(A, C, B, B, C, D); else I.push(A, B, C, B, D, C); } } } }
  // the post of a standing sign, and its foot
  { const k = low ? 6 : 10, y0 = -POST / UNIT_POST, rings = [[0.055, -1 - RIM + 0.05], [0.055, y0 + 0.16], [0.34, y0 + 0.1], [0.4, y0]], r0 = P.length / 3; rings.forEach(([q, y], j) => { for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, up = j > 1 ? 1.4 : 0; v([Math.cos(a) * q, y, Math.sin(a) * q], [Math.cos(a), up, Math.sin(a)], PART.post); } });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < k; i++) { const a = r0 + j * k + i, b = r0 + j * k + (i + 1) % k; I.push(a, b, a + k, b, b + k, a + k); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); G.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 4)); G.setIndex(I);
  G.normalizeNormals(); return G;
}

// The drawings of all the badges, small: red: the drawing itself, green: the same gone soft (its slopes and the wire
// round it). icons: what games.js draws them from
export function drawingAtlas(icons) {
  const rows = Math.ceil(icons.length / COLS), W = COLS * CELL, H = rows * CELL, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  icons.forEach((ic, i) => { const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL; c.save(); c.beginPath(); c.rect(x, y, CELL, CELL); c.clip(); drawBadge(c, ic, x + CELL / 2, y + CELL / 2, CELL / 25.4, '#000000'); c.restore(); });
  const px = c.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 2), a = new Float32Array(CELL * CELL), b = new Float32Array(CELL * CELL), r = 3; cv.width = cv.height = 1;
  for (let i = 0; i < icons.length; i++) {
    const X = (i % COLS) * CELL, Y = Math.floor(i / COLS) * CELL; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) a[y * CELL + x] = px[((Y + y) * W + X + x) * 4];
    for (let pass = 0; pass < 4; pass++) { const f = pass & 1 ? b : a, t = pass & 1 ? a : b, dx = pass & 1 ? CELL : 1, dy = pass & 1 ? 1 : CELL; for (let y = 0; y < CELL; y++) { let s = 0; for (let x = -r; x < CELL; x++) { if (x + r < CELL) s += f[y * dy + (x + r) * dx]; if (x - r - 1 >= 0) s -= f[y * dy + (x - r - 1) * dx]; if (x >= 0) t[y * dy + x * dx] = s / (2 * r + 1); } } }
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const o = ((H - 1 - Y - y) * W + X + x) * 2; out[o] = px[((Y + y) * W + X + x) * 4]; out[o + 1] = a[y * CELL + x]; }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGFormat, THREE.UnsignedByteType); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.userData = { rows };
  return t;
}

const PARS = /* glsl */`varying vec4 vK; varying vec4 vIs; varying vec3 vEn, vAx, vAy; varying float vPx;`;
export function badgeMaterial(atlas, uT) {
  const rows = atlas.userData.rows, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, envMapIntensity: 0.8 });
  return fogify(m, (sh) => {
    sh.uniforms.uDraw = { value: atlas }; sh.uniforms.uT = uT; sh.uniforms.uNight = U.uNight;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aK; attribute vec4 aIs; attribute vec3 aCol;\n${PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vK = aK; vIs = aIs; vEn = aCol;
        { float p = aK.x, k = aIs.z;
          if ((p == ${PART.bulb}.0 && k > 1.5) || (p == ${PART.laurel}.0 && (aIs.y < 1.5 || k > 0.5)) || (p == ${PART.post}.0 && (k < 0.5 || k > 1.5)) || (p == ${PART.tip}.0 && k > 0.5)) transformed = vec3(0.0); }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vAx = normalize((viewMatrix * modelMatrix * vec4(instanceMatrix[0].xyz, 0.0)).xyz); vAy = normalize((viewMatrix * modelMatrix * vec4(instanceMatrix[1].xyz, 0.0)).xyz);
        vPx = length(instanceMatrix[1].xyz) * projectionMatrix[1][1] / max(-mvPosition.z, 0.1);`);   // (half its size in half pictures)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D uDraw; uniform float uT, uNight;
      vec2 cellAt(vec2 q) { float i = vIs.x; q = clamp(q * 0.5 + 0.5, 0.012, 0.988); return vec2((mod(i, ${COLS}.0) + q.x) / ${COLS}.0, 1.0 - (floor(i / ${COLS}.0) + 1.0 - q.y) / ${rows}.0); }`)
      .replace('#include <color_fragment>', `
        float part = floor(vK.x + 0.5), won = step(0.5, vIs.y), field = step(0.5, part) * step(part, 2.5), rough = 0.24, metal = 1.0, draw = 0.0; vec2 slope = vec2(0.0); vec3 self = vec3(0.0);
        vec3 brass = vec3(0.72, 0.43, 0.13);
        diffuseColor.rgb = brass;
        if (field > 0.5) {
          vec2 q = vK.yz, uv = cellAt(q); vec2 d = texture2D(uDraw, uv).rg; float fw = max(fwidth(d.r) * 0.75, 0.04), px = fwidth(q.x) + fwidth(q.y);
          draw = smoothstep(0.5 - fw, 0.5 + fw, d.r);
          float near = 1.0 - smoothstep(0.02, 0.05, px), wire = smoothstep(0.13, 0.2, d.g) * (1.0 - draw) * near, e = max(abs(q.x), abs(q.y));
          if (near > 0.0) { vec2 h = vec2(1.5 / ${COLS * CELL}.0, 1.5 / (${CELL}.0 * ${rows}.0)); slope = near * vec2(texture2D(uDraw, uv + vec2(h.x, 0.0)).g - texture2D(uDraw, uv - vec2(h.x, 0.0)).g, texture2D(uDraw, uv + vec2(0.0, h.y)).g - texture2D(uDraw, uv - vec2(0.0, h.y)).g); }
          // engraved rays under the enamel, as on a good badge
          float rays = 1.0 + 0.07 * near * sin(atan(q.y, q.x) * 40.0) * smoothstep(0.1, 0.5, length(q));
          vec3 en = vEn * (0.35 + 0.65 * vEn / max(vEn.r, max(vEn.g, vEn.b))) * rays * mix(0.95, 0.5, smoothstep(0.45, 1.02, e));   // (deeper than on the maps: this one stands in the sun)
          vec3 cream = vec3(0.86, 0.79, 0.66);
          vec3 dark = vec3(0.17, 0.075, 0.016) * rays, gold = vec3(1.0, 0.72, 0.3);   // won: the enamel has turned to old gold, the drawing to bright
          diffuseColor.rgb = mix(mix(en, cream, draw), mix(dark, gold, draw), won);
          metal = mix(0.0, mix(0.75, 0.85, draw), won); rough = mix(mix(0.3, 0.42, draw), mix(0.46, 0.26, draw), won);
          diffuseColor.rgb = mix(diffuseColor.rgb, brass, wire); metal = mix(metal, 1.0, wire); rough = mix(rough, 0.26, wire);
        }
        if (part == ${PART.bulb}.0) { diffuseColor.rgb = vec3(0.95, 0.82, 0.6); metal = 0.0; rough = 0.12; }
        if (part == ${PART.laurel}.0) { diffuseColor.rgb = vec3(0.95, 0.66, 0.26); rough = 0.32; }
        if (part == ${PART.post}.0) { diffuseColor.rgb = vec3(0.045, 0.05, 0.055); metal = 0.5; rough = 0.42; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (field > 0.5) { vec2 lean = vK.yz * vK.yz * vK.yz * 0.22 - slope * 1.5; normal = normalize(normal + vAx * lean.x * (part < 1.5 ? 1.0 : -1.0) + vAy * lean.y); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { // by day a little light of its own, so the side in the shade still shows its colours; by night the bulbs light the enamel
          float night = uNight, on = min(vIs.w, 1.0), fresh = max(vIs.w - 1.0, 0.0), e = max(abs(vK.y), abs(vK.z));
          vec3 warm = vec3(1.0, 0.76, 0.45); float shade = 1.0 - smoothstep(-0.1, 0.5, dot(normal, normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz)));
          if (field > 0.5) self = diffuseColor.rgb * mix(vec3(mix(0.3 * shade, 0.12 + 0.2 * draw, won)), warm * (0.5 + 0.6 * smoothstep(0.2, 1.05, e) + 0.7 * draw), night);
          else if (part == ${PART.bulb}.0) {
            // the lights run round, three bulbs apart; too far away to tell them apart they shine evenly
            float run = smoothstep(0.0, 0.25, 0.5 - abs(fract(vK.w * 8.0 - uT * (0.5 + fresh)) - 0.5) - 0.12), far = smoothstep(0.1, 0.04, vPx), steady = mix(run, 0.62, max(far, 1.0 - on));
            float lit = mix(mix(0.25, 1.7, steady), mix(0.9, 3.4, steady), night) * mix(0.55, 1.0, on);
            self = vec3(1.0, 0.72, 0.36) * lit;
          }
          else if (part != ${PART.post}.0) self = diffuseColor.rgb * mix(vec3(0.1), warm * 0.42, night);
          if (field > 0.5) self += diffuseColor.rgb * fresh * (0.3 + 0.3 * sin(uT * 3.14159));
          totalEmissiveRadiance += self; }`);
  });
}

// the warm air round a sign after dark: one soft dot each, all in one draw, behind the badge
export function haloPoints(n) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
  const u = { uScale: { value: 400 }, uK: { value: 0 }, uFogP: U.uFogP, uCamPos: U.uCamPos };
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`
      #include <common>
      attribute vec2 aS; uniform float uScale; uniform vec4 uFogP; uniform vec3 uCamPos; varying float vA;
      void main() { vec4 w = terrainLift(modelMatrix * vec4(position, 1.0)), mv = viewMatrix * w; float d = length(mv.xyz); mv.xyz *= 1.0 + aS.x * 0.4 / max(d, 1.0);
        gl_Position = aS.x <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; gl_PointSize = clamp(uScale * aS.x * 2.5 / max(-mv.z, 0.1), 1.0, 500.0); vA = aS.y * exp(-uFogP.x * d * 0.8); }`,
    fragmentShader: /* glsl */`
      uniform float uK; varying float vA;
      void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.66, 0.32) * (exp(-r * 6.5) * (1.0 - r)) * uK * vA, 1.0); }` }));
  p.frustumCulled = false; p.renderOrder = 2; p.name = 'game-sign-glow'; p.visible = false; return p;
}
