// Tennis and basketball courts. The map gives each court as a bare rectangle; here it gets what a player looks for: a
// paved surround, its lines, a net or hoops, and (tennis) a chain-link fence with a gate round each group.
//
// The paving of a group is one sheet cut into tiles, one tile per court, and the shader paints court, lines and surround
// from the place within the tile (aCourt: metres along and across from the court's middle, half its length and width).
// Lines are laid on by the share of the pixel they cover, so they thin out into the paint with distance. Two draw calls
// for every court in the world: the solid parts, and the see-through ones (fence fabric, nets).
// The surrounds, fences and colours are inferred: the map has only the playing rectangles.
import * as THREE from 'three';
import { U, fogify } from './env.js';
import { GLSL_NOISE, GLSL_ROOF, GLSL_WEATHER } from './materials.js';
import { ring } from './data.js';
import { drape, gridH } from './ground.js';
import { GROUND } from './layers.js';

const TENNIS = [23.77 / 2, 10.97 / 2], Y = GROUND.on(GROUND.under), FENCE = 3.05, BAY = 3;   // (a step above the other areas: some lie on a mapped lot or pitch)
const DRAWN = [[-772, -556]];                                   // Scott Park's (green-street-edge.js)
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// A court's rectangle: middle, half length and width, direction along it.
function rectOf(r) {
  let best = null;
  r.forEach((p, k) => {
    const q = r[(k + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.5) return;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, s = r.map(v => v[0] * ux + v[1] * uz), t = r.map(v => v[1] * ux - v[0] * uz);
    const a0 = Math.min(...s), a1 = Math.max(...s), b0 = Math.min(...t), b1 = Math.max(...t), A = (a1 - a0) * (b1 - b0);
    if (best && A >= best.A) return;
    const c = (a0 + a1) / 2, d = (b0 + b1) / 2; best = { A, x: c * ux - d * uz, z: c * uz + d * ux, hl: (a1 - a0) / 2, hw: (b1 - b0) / 2, ux, uz };
  });
  if (best && best.hl < best.hw) best = { ...best, hl: best.hw, hw: best.hl, ux: -best.uz, uz: best.ux };
  if (best && (best.ux < -0.01 || (Math.abs(best.ux) <= 0.01 && best.uz < 0))) { best.ux *= -1; best.uz *= -1; }
  return best;
}

// The groups of courts with their surrounds. Adds each surround to the map's areas, so the lawn, the grass and the map
// treat it as paved. Call before the ground is built.
export function planCourts(world) {
  const all = [], groups = [];
  world.areas.forEach((a, i) => {
    if (a[0] !== 'court') return;
    const r = ring(a[1]), c = rectOf(r); if (!c || c.A < 90 || r.length > 6 || DRAWN.some(d => Math.hypot(c.x - d[0], c.z - d[1]) < 8)) return;
    if (all.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 4)) return;                                  // (a small court marked inside another)
    const near = world.b.filter(b => Math.hypot(b[0][0] / 10 - c.x, b[0][1] / 10 - c.z) < 160).map(b => ring(b[0]));
    if (near.some(o => inRing(c.x, c.z, o))) return;                                                       // a gym's floor
    const tennis = Math.abs(c.hl - TENNIS[0]) < 0.5 && Math.abs(c.hw - TENNIS[1]) < 0.6;
    if (tennis) [c.hl, c.hw] = TENNIS;
    all.push({ ...c, i, tennis, full: !tennis && c.hl > 10.5 && c.hw > 6.4, near });
  });
  for (const c of all) {
    c.segs = []; c.trees = [];
    for (const [, w, f] of world.roads) for (let k = 2; k < f.length; k += 2) {
      const s = [f[k - 2] / 10, f[k - 1] / 10, f[k] / 10, f[k + 1] / 10, w / 20];
      if (Math.min(s[0], s[2]) < c.x + 45 && Math.max(s[0], s[2]) > c.x - 45 && Math.min(s[1], s[3]) < c.z + 45 && Math.max(s[1], s[3]) > c.z - 45) c.segs.push(s);
    }
  }
  const T = world.trees;
  for (let k = 0; k < T.length; k += 4) for (const c of all) { const x = T[k] / 10, z = T[k + 1] / 10; if (Math.abs(x - c.x) < 25 && Math.abs(z - c.z) < 25) c.trees.push([x, z]); }
  const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) - s[4]; };
  const clear = (c, x, z) => !c.segs.some(s => segD(x, z, s) < 0.35) && !c.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 0.8) && !c.near.some(o => inRing(x, z, o));
  // how far court c's strip from (u, v0) outward can go: rows of points half a metre apart
  const room = (c, along, sign, want) => {
    let m = 0;
    for (let d = 0.5; d <= want + 0.01; d += 0.5) {
      const n = Math.ceil(2 * (along ? c.hw : c.hl));
      for (let k = 0; k <= n; k++) { const s = (k / n - 0.5) * 2, u = along ? sign * (c.hl + d) : s * c.hl, v = along ? s * c.hw : sign * (c.hw + d); if (!clear(c, c.x + c.ux * u - c.uz * v, c.z + c.uz * u + c.ux * v)) return m; }
      m = d;
    }
    return m;
  };
  const left = new Set(all);
  for (const c of all) {
    if (!left.delete(c)) continue;
    // neighbours side by side, nothing between them
    const row = [c]; c.v = 0;
    for (let grew = true; grew;) {
      grew = false;
      for (const o of left) {
        const dx = o.x - c.x, dz = o.z - c.z, u = dx * c.ux + dz * c.uz, v = dz * c.ux - dx * c.uz;
        if (o.tennis !== c.tennis || o.full !== c.full || Math.abs(o.ux * c.uz - o.uz * c.ux) > 0.06 || Math.abs(u) > 1.5) continue;
        const nb = row.find(r => { const gap = Math.abs(r.v - v) - r.hw - o.hw; return gap > 0 && gap < 8 && room(r, false, Math.sign(v - r.v), Math.floor(gap * 2) / 2) >= gap - 0.6; });
        if (nb) { o.v = v; row.push(o); left.delete(o); grew = true; }
      }
    }
    row.sort((a, b) => a.v - b.v);
    const end = c.tennis ? 6 : c.full ? 1.5 : 1, side = c.tennis ? 3.5 : 1, hl = Math.max(...row.map(r => r.hl));
    const g = { x: c.x, z: c.z, ux: c.ux, uz: c.uz, row, tennis: c.tennis, full: c.full,
      u1: hl + Math.min(...row.map(r => room(r, true, 1, end))), u0: -hl - Math.min(...row.map(r => room(r, true, -1, end))),
      v1: row[row.length - 1].v + c.hw + room(row[row.length - 1], false, 1, side), v0: row[0].v - c.hw - room(row[0], false, -1, side) };
    g.at = (u, v) => [g.x + g.ux * u - g.uz * v, g.z + g.uz * u + g.ux * v];
    g.fence = g.tennis && g.u1 - hl >= 2 && -hl - g.u0 >= 2 && g.v1 - row[row.length - 1].v - c.hw >= 1 && row[0].v - c.hw - g.v0 >= 1;
    // the gate faces the nearest path
    const mids = [[g.u1, (g.v0 + g.v1) / 2], [g.u0, (g.v0 + g.v1) / 2], [0, g.v1], [0, g.v0]].map(([u, v]) => { const [x, z] = g.at(u, v); return Math.min(...c.segs.map(s => segD(x, z, s)), 1e9); });
    g.gate = mids.indexOf(Math.min(...mids));
    groups.push(g);
  }
  const drawn = new Set(all.map(c => c.i));
  // what the map has within a group (service boxes, mini courts) goes with it
  world.areas.forEach((a, i) => { const f = a[1], x = f[0] / 10, z = f[1] / 10; for (const g of groups) if (Math.abs(x - g.x) < 90 && Math.abs(z - g.z) < 90) { let all = true; for (let k = 0; k < f.length && all; k += 2) { const dx = f[k] / 10 - g.x, dz = f[k + 1] / 10 - g.z, u = dx * g.ux + dz * g.uz, v = dz * g.ux - dx * g.uz; all = u > g.u0 && u < g.u1 && v > g.v0 && v < g.v1; } if (all) drawn.add(i); } });
  for (const g of groups) world.areas.push(['court', [[g.u0, g.v0], [g.u1, g.v0], [g.u1, g.v1], [g.u0, g.v1]].flatMap(([u, v]) => g.at(u, v).map(k => Math.round(k * 10))), [], -1]), drawn.add(world.areas.length - 1);
  return { groups, drawn };
}

// a hoop's pole stands 60 cm behind the end line, or as far as the paving goes (not on a path)
const poleAt = (g, c, s) => Math.min(c.hl + 0.6, (s > 0 ? g.u1 : -g.u0) - 0.12);

export function buildCourts({ groups }, scene, terrain) {
  const TR = terrain && terrain.on && terrain.k ? terrain : null;
  const P = [], N = [], C = [], A = [];               // solid parts: position, normal, colour, aCourt (0 0 0 0 = plain paint)
  const VP = [], VA = [];                                     // see-through: position; along, up, kind (0 fence, 1 net)
  const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const STEEL = lin('#2c3230'), WHITE = lin('#e8e8e2'), ORANGE = lin('#c9502a');
  const quad = (a, b, c, d, n, col) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); N.push(...n); C.push(...col); A.push(0, 0, 0, 0); } };
  // a box between two points, w wide and h high, along the ground direction (dx, dz)
  const bar = (x, y, z, dx, dz, L, w, h, col) => {
    const at = (i, j, k) => [x + dx * L * i / 2 - dz * w * k / 2, y + h * j, z + dz * L * i / 2 + dx * w * k / 2];
    for (const k of [-1, 1]) quad(at(-k, 0, k), at(k, 0, k), at(k, 1, k), at(-k, 1, k), [-dz * k, 0, dx * k], col);
    for (const i of [-1, 1]) quad(at(i, 0, i), at(i, 0, -i), at(i, 1, -i), at(i, 1, i), [dx * i, 0, dz * i], col);
    quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), [0, 1, 0], col);
  };
  const veil = (x0, z0, x1, z1, yA0, yA1, yB0, yB1, s0, s1, kind) => {
    const v = [[x0, yA0, z0, s0], [x1, yB0, z1, s1], [x1, yB1, z1, s1], [x0, yA1, z0, s0]];
    for (const i of [0, 1, 2, 0, 2, 3]) { VP.push(v[i][0], v[i][1], v[i][2]); VA.push(v[i][3], v[i][1], kind); }
  };
  for (const g of groups) {
    const { row, at, ux, uz } = g;
    row.forEach((c, k) => {
      const v0 = k ? (row[k - 1].v + c.v) / 2 : g.v0, v1 = k < row.length - 1 ? (row[k + 1].v + c.v) / 2 : g.v1;
      const nu = TR ? 1 : 8, nv = TR ? 1 : 5, hl = c.tennis || c.full ? c.hl : -c.hl;
      // (on the drawn land, as the other paved areas)
      const put = (x, z) => { const dx = x - g.x, dz = z - g.z; P.push(x, Y + (TR ? Math.max(0, gridH(TR, x, z) - TR.height(x, z)) : 0), z); N.push(0, 1, 0); C.push(1, 1, 1); A.push(dx * ux + dz * uz, dz * ux - dx * uz - c.v, hl, c.hw); };
      const emit = (q) => { for (let i = 2; i < q.length / 2; i++) { put(q[0], q[1]); put(q[2 * i - 2], q[2 * i - 1]); put(q[2 * i], q[2 * i + 1]); } };
      const p = (i, j) => at(g.u0 + (g.u1 - g.u0) * i / nu, v0 + (v1 - v0) * j / nv);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const q of [[p(i, j), p(i, j + 1), p(i + 1, j + 1)], [p(i, j), p(i + 1, j + 1), p(i + 1, j)]]) if (TR) drape(TR, ...q.flat(), emit); else emit(q.flat());
      if (c.tennis) {      // the net: posts a metre outside the court, 1.07 m high there and 0.91 m in the middle
        const w = Math.min(6.4, c.v - v0 - 0.2, v1 - c.v - 0.2), h = (s) => 0.914 + 0.156 * Math.abs(s);
        for (const s of [-1, 1]) { const [x, z] = at(0, c.v + s * w); bar(x, Y, z, ux, uz, 0.08, 0.08, 1.07, STEEL); }
        for (let k2 = -2; k2 < 2; k2++) {
          const a = at(0, c.v + w * k2 / 2), b = at(0, c.v + w * (k2 + 1) / 2), ya = Y + h(k2 / 2), yb = Y + h((k2 + 1) / 2);
          veil(a[0], a[1], b[0], b[1], Y + 0.03, ya - 0.05, Y + 0.03, yb - 0.05, w * k2 / 2, w * (k2 + 1) / 2, 1);
          for (const k3 of [-1, 1]) { const o = [ux * 0.012 * k3, uz * 0.012 * k3], q = [[a[0] + o[0], ya - 0.06, a[1] + o[1]], [b[0] + o[0], yb - 0.06, b[1] + o[1]], [b[0] + o[0], yb, b[1] + o[1]], [a[0] + o[0], ya, a[1] + o[1]]]; quad(...(k3 < 0 ? q : q.reverse()), [ux * k3, 0, uz * k3], WHITE); }
        }
      } else for (const s of c.full ? [-1, 1] : [1]) {     // a hoop: pole behind the line, an arm, the board, the rim
        const q = (u) => at(s * u, c.v), L = c.hl, [px, pz] = q(poleAt(g, c, s)), [ax, az] = q(L - 0.15), [bx, bz] = q(L - 1.1);
        bar(px, Y, pz, ux, uz, 0.14, 0.14, 3.3, STEEL); bar(ax, 3.1, az, ux, uz, 1.6, 0.1, 0.1, STEEL);
        bar(bx, 2.9, bz, -uz, ux, 1.8, 0.04, 1.05, WHITE);
        for (const [du, dv, l, along] of [[1.35, 0.225, 0.45, 1], [1.35, -0.225, 0.45, 1], [1.575, 0, 0.45, 0], [1.13, 0, 0.45, 0]]) { const [rx, rz] = at(s * (L - du), c.v + dv); bar(rx, 3.03, rz, along ? ux : -uz, along ? uz : ux, l, 0.03, 0.03, ORANGE); }
      }
    });
    if (!g.fence) continue;
    const m = 0.15, K = [[g.u1 - m, g.v0 + m, g.u1 - m, g.v1 - m], [g.u0 + m, g.v0 + m, g.u0 + m, g.v1 - m], [g.u0 + m, g.v1 - m, g.u1 - m, g.v1 - m], [g.u0 + m, g.v0 + m, g.u1 - m, g.v0 + m]];
    g.walls = [];
    K.forEach(([ua, va, ub, vb], k) => {
      const L = Math.hypot(ub - ua, vb - va), n = Math.max(3, Math.round(L / BAY)), P0 = at(ua, va), P1 = at(ub, vb), dx = (P1[0] - P0[0]) / L, dz = (P1[1] - P0[1]) / L;
      const run = (s0, s1) => {
        const w = s1 - s0, x = P0[0] + dx * (s0 + s1) / 2, z = P0[1] + dz * (s0 + s1) / 2;
        for (const y of [FENCE - 0.05, 0.08]) bar(x, y, z, dx, dz, w, 0.045, 0.045, STEEL);
        for (let s = s0; s < s1 - 0.01; s += BAY) { const e = Math.min(s1, s + BAY); veil(P0[0] + dx * s, P0[1] + dz * s, P0[0] + dx * e, P0[1] + dz * e, 0.08, FENCE, 0.08, FENCE, s, e, 0); }
        g.walls.push([x, z, w, Math.atan2(dz, dx)]);
      };
      const G0 = L / 2 - 0.65, G1 = L / 2 + 0.65, posts = [];
      if (k === g.gate) { run(0, G0); run(G1, L); posts.push(G0, G1); } else run(0, L);
      for (let i = k < 2 ? 0 : 1; i <= (k < 2 ? n : n - 1); i++) { const s = L * i / n; if (k !== g.gate || Math.abs(s - L / 2) > 0.9) posts.push(s); }
      for (const s of posts) bar(P0[0] + dx * s, Y, P0[1] + dz * s, dx, dz, 0.07, 0.07, FENCE + 0.03, STEEL);
    });
  }
  const geo = (o) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of o) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; };
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -0.06, polygonOffsetUnits: -2 });
  fogify(solid, (shader) => {
    shader.uniforms.uNoise = U.uNoise;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCourt; varying vec4 vCourt; varying vec3 vPW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vCourt = aCourt; vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying vec4 vCourt; varying vec3 vPW; ${GLSL_NOISE} ${GLSL_ROOF} ${GLSL_WEATHER}
      float to(float x, float e, float w) { return clamp((e - x) / w + 0.5, 0.0, 1.0); }      // the share of the pixel short of e
      vec3 court(vec2 p, float hl, float hw) {
        vec2 w = max(fwidth(p), 1e-4), a = abs(p); float ww = max(w.x, w.y), L = 0.0, half_ = step(hl, 0.0); hl = abs(hl);
        float inU = to(a.x, hl, w.x), inV = to(a.y, hw, w.y);
        float edge = max(lineOf(a.x - hl + 0.05, 0.05, w.x) * inV, lineOf(a.y - hw + 0.025, 0.025, w.y) * inU);
        if (hw < 5.6 && hl > 11.0) {                                              // tennis
          L = max(edge, lineOf(a.y - 4.115, 0.025, w.y) * inU);
          L = max(L, max(lineOf(a.x - 6.4, 0.025, w.x) * to(a.y, 4.115, w.y), lineOf(a.y, 0.025, w.y) * to(a.x, 6.4, w.x)));
          return mix(mix(vec3(0.05, 0.125, 0.075), vec3(0.045, 0.1, 0.2), inU * inV), vec3(0.72), L);
        }
        vec2 q = vec2(half_ > 0.5 ? hl - p.x : hl - a.x, a.y);                    // basketball, from the end line
        float r = length(q - vec2(1.575, 0.0)), f = length(q - vec2(5.8, 0.0));
        L = max(edge, max(lineOf(q.y - 2.44, 0.025, w.y) * to(q.x, 5.8, w.x), lineOf(q.x - 5.8, 0.025, w.x) * to(q.y, 2.44, w.y)));
        L = max(L, max(lineOf(f - 1.8, 0.025, ww) * step(5.8, q.x), lineOf(r - 6.02, 0.025, ww) * step(1.2, q.x) * inV));
        if (half_ < 0.5) L = max(L, max(lineOf(p.x, 0.025, w.x) * inV, lineOf(length(p) - 1.8, 0.025, ww)));
        return mix(vec3(0.2, 0.2, 0.195), vec3(0.72), L * inU);
      }`)
      .replace('#include <color_fragment>', `
        float rr = roughness; vec3 c = vColor;
        if (vCourt.w > 0.0) {
          c = court(vCourt.xy, vCourt.z, vCourt.w) * (0.92 + 0.12 * fbm3(vPW.xz * 0.2)) * (0.97 + 0.06 * nzs(vPW.xz * 7.0));
          c = weatherSurface(c, rr, vPW.xz, 1.0, 0.8);
        }
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rr;');
  });
  // wire fabric and netting: strands close up, an even veil once they are finer than the pixels
  const cloth = new THREE.MeshStandardMaterial({ color: '#39423e', roughness: 0.6, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  fogify(cloth, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aVeil; varying vec3 vVeil;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vVeil = aVeil;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVeil;').replace('#include <color_fragment>', `
        vec2 q = vVeil.z > 0.5 ? vVeil.xy / 0.045 : vec2(vVeil.x + vVeil.y, vVeil.x - vVeil.y) / 0.076; vec2 w = max(fwidth(q), 1e-4);
        vec2 d = abs(fract(q) - 0.5) - 0.5 + (vVeil.z > 0.5 ? 0.07 : 0.045), h = clamp(d / w + 0.5, 0.0, 1.0);
        float avg = vVeil.z > 0.5 ? 0.3 : 0.15;
        diffuseColor.a *= mix(max(h.x, h.y), avg, smoothstep(0.25, 0.7, max(w.x, w.y)));`);
  });
  if (P.length) mesh(geo([['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aCourt', A, 4]]), solid, 'courts');
  if (VP.length) { const g = geo([['position', VP, 3], ['aVeil', VA, 3]]); g.computeVertexNormals(); const o = mesh(g, cloth, 'courts-wire'); o.renderOrder = 3; o.receiveShadow = false; }
}

// fences, nets and hoop poles are solid
export function solidCourts({ groups }, collision) {
  for (const g of groups) {
    for (const [x, z, w, a] of g.walls || []) collision.addBox(x, z, w, 0.12, a, FENCE);
    for (const c of g.row) {
      const a = Math.atan2(g.uz, g.ux);
      if (c.tennis) { const [x, z] = g.at(0, c.v); collision.addBox(x, z, 0.1, 12.6, a, 1); }
      else for (const s of c.full ? [-1, 1] : [1]) { const [x, z] = g.at(s * poleAt(g, c, s), c.v); collision.addCircle(x, z, 0.12, 3.3, 6); }
    }
  }
}
