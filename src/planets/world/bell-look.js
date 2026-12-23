// How the Clockwork World looks: a deep blue night, brass, copper, warm windows, and a moon that is a clock. The rules are bell.js.
// What stands still: bell-looks.js. What moves: bell-crew.js; it is put in its place here, every frame, from the beat alone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rules, AT, TRACK, trainAt } from './bell.js';
import { mod, tick, off } from './bell-beat.js';
import { dir, V } from './land.js';
import { piece, L } from './draw.js';
import { T, D, R, C, cyl, box, ball, torus, lathe, shine, M4, beam, gear, faceTexture, sheet, fine, windowsAround, Crew, topOf } from './bell-kit.js';
import { MAKE } from './bell-crew.js';
import { looks, glassBar, glassColumn } from './bell-looks.js';
const ENAMEL = Math.cos(15.5 / R);
const B = M4.brass, YUP = V(0, 1, 0), NOTE = ['#7fb4ff', '#6fd6c0', '#9fe07a', '#ffd25c', '#ff9a4d', '#ff6f6f'];

// ---------------------------------------------------------------- what stands still and belongs to no solid
function scenery(view, w) {
  fine(view.low);
  const S = w.S, low = view.low, none = new THREE.Matrix4();
  // the track, once round
  { const n = 72, len = T * R * Math.cos(TRACK * D) / n; for (let i = 0; i < n; i++) view.put(w.siteOn(dir(TRACK, (i + 0.5) / n * 360), V(0, 1, 0), 0.2), (add) => { for (const z of [-0.78, 0.78]) add(box(len + 0.03, 0.12, 0.1), C.steel, -1, 0, 0.03, z, B); for (let j = 0; j < 5; j++) add(box(0.34, 0.1, 2.3), C.wood2, L.bark, -len / 2 + (j + 0.5) * len / 5, -0.06, 0); }); }
  // the marble run: two rails on trestles
  { const U = S.run, p = V(), q = V(), u = V(), side = V(), n = low ? 70 : 110, rows = [], parts = []; for (let i = 0; i <= n; i++) { const d = i / n * U.len; U.at(d, p); U.tan(d, q); u.copy(p).normalize(); side.crossVectors(q, u).normalize(); rows.push([p.clone().addScaledVector(side, 0.95).addScaledVector(u, 0.24), p.clone().addScaledVector(side, -0.95).addScaledVector(u, 0.24), u.clone(), side.clone(), p.clone()]); }
    for (let i = 0; i < n; i++) { for (const k of [0, 1]) parts.push(piece(beam(rows[i][k], rows[i + 1][k], 0.12, 0.12, 6), C.gold, -1, null, B)); if (i % 2 === 0) parts.push(piece(beam(rows[i][0], rows[i][1], 0.06, 0.06, 5), C.copper, -1, null, B)); if (i % 9 === 4) { const g = rows[i][2].clone().multiplyScalar(R + w.land.gd(rows[i][2]) - 0.5); if (rows[i][4].length() - g.length() > 1.4) for (const k of [0, 1]) parts.push(piece(beam(g.clone().addScaledVector(rows[i][3], k ? -1.7 : 1.7), rows[i][k], 0.12, 0.09, 7), C.wood2, L.bark)); } } view.join(parts, none); }
  // the steel band of the Mainspring
  { const s = S.spring, rr = (t) => 2.7 + t * 4.15, end = 2.86, n = 170, pos = [], nor = [], quad = (a, b, c, d, m, m1 = m) => { for (const [v, k] of [[a, m], [b, m], [c, m1], [a, m], [c, m1], [d, m1]]) { pos.push(...v); nor.push(...k); } }, P = (i, k, y) => { const t = i / n * end, a = t * T, m = rr(t) + k * 0.31; return [Math.sin(a) * m, y, -Math.cos(a) * m]; };
    for (let i = 0; i < n; i++) { const O = (i, k) => { const a = i / n * end * T; return [Math.sin(a) * k, 0, -Math.cos(a) * k]; }; for (const k of [1, -1]) quad(P(i, k, -1), P(i, k, 2.98), P(i + 1, k, 2.98), P(i + 1, k, -1), O(i, k), O(i + 1, k)); quad(P(i, -1, 2.98), P(i + 1, -1, 2.98), P(i + 1, 1, 2.98), P(i, 1, 2.98), [0, 1, 0]); }
    // (each face turned the way its normal says)
    for (let i = 0; i < pos.length; i += 9) { const a = V(pos[i], pos[i + 1], pos[i + 2]), b = V(pos[i + 3], pos[i + 4], pos[i + 5]), c = V(pos[i + 6], pos[i + 7], pos[i + 8]); if (b.clone().sub(a).cross(c.clone().sub(a)).dot(V(nor[i], nor[i + 1], nor[i + 2])) < 0) { pos.splice(i + 3, 6, c.x, c.y, c.z, b.x, b.y, b.z); nor.splice(i + 3, 6, ...nor.slice(i + 6, i + 9), ...nor.slice(i + 3, i + 6)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); view.put(s, (add) => { add(g, '#7f96d8', -1, 0, 0, 0, { metal: 1, shade: (x, y) => (y > 2.9 ? 1.5 : 0.5 + 0.12 * y) }); const a = end * T, m = rr(end); add(cyl(0.45, 0.5, 4.4, 16), C.brass, -1, Math.sin(a) * m, 1.4, -Math.cos(a) * m, B); add(ball(0.55, 14), C.gold, -1, Math.sin(a) * m, 3.8, -Math.cos(a) * m, B); }); }
  // the hourglass: its caps, its neck and the sand that waits above
  view.put(S.glass, (add) => { add(cyl(5.9, 5.6, 0.7, 56), C.wood, L.bark, 0, 25.7, 0); add(torus(5.9, 0.12, 56, 6), C.brass, -1, 0, 25.9, 0, B); add(torus(4.45, 0.16, 56, 8), C.brass, -1, 0, 14.65, 0, B); add(torus(0.95, 0.16, 28, 8), C.brass, -1, 0, 18.4, 0, B); add(ball(0.9, 18), C.gold, -1, 0, 26.7, 0, B); add(lathe([[0.01, 18.3], [0.6, 18.4], [1.3, 19.2], [2.9, 21.2], [3.6, 22.6], [3.0, 23.1], [0.01, 23.4]], 36), '#ffc862', L.concrete, 0, 0, 0, shine(0.1)); });
  // the pawnshop's awning, and its three balls
  view.put(S.shop, (add) => { for (let i = 0; i < 9; i++) add(box(0.46, 0.06, 1.5).rotateX(0.35), i % 2 ? C.red : C.cream, -1, -1.86 + i * 0.465, 3.1, -1.5); for (const x of [-2, 2]) add(cyl(0.05, 0.05, 2.9, 8), C.brass, -1, x, 1.45, -2.1, B); add(box(0.08, 0.08, 1.6), C.iron, -1, 0, 5.9, -2.6); add(cyl(0.05, 0.05, 2, 8), C.iron, -1, 0, 4.95, -2.1); for (const [x, y] of [[-0.4, 5.35], [0.4, 5.35], [0, 4.75]]) add(ball(0.31, 16), C.gold, -1, x, y, -3.2, B); add(box(0.9, 0.06, 0.06), C.iron, -1, 0, 5.72, -3.2); });
  // the engine house: a boiler with two chimneys
  view.put(S.engine, (add) => { for (const [x, h, z] of [[-0.6, 15, -13.4], [-3, 12, -12.4]]) { add(cyl(0.7, 1.0, h, 20), '#8a4a3c', L.brick, x, h / 2, z); add(cyl(0.95, 0.8, 0.7, 20), C.cream, L.concrete, x, h, z); add(torus(0.95, 0.08, 20, 6), C.brass, -1, x, h * 0.6, z, B); } });
  // what holds the great wheel's axle
  view.put(S.gear, (add) => { const y = 8.6; for (const x of [-1, 1]) add(beam(V(x * 3.4, 0, 6.6), V(0, y, 6.2), 0.28, 0.24), C.iron, -1); add(cyl(0.4, 0.4, 2.2, 18).rotateX(Math.PI / 2), C.gold, -1, 0, y, 5.8, B); });
  // the Night Light holds the third pendulum
  view.put(S.islet, (add) => { add(box(0.5, 0.5, 9.4), C.iron, -1, 0.3, 14.9, 4.2); add(box(0.6, 0.12, 9.5), C.brass, -1, 0.3, 15.18, 4.2, B); add(beam(V(0.2, 12.6, 1.4), V(0.4, 14.8, 5.4), 0.13, 0.13), C.brass, -1, 0, 0, 0, B); });
}

// ---------------------------------------------------------------- everything that moves, and the light on the ground
function dress(view, w) {
  fine(view.low); const S = w.S, low = view.low, K = new Crew(view), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = V(), v2 = V(), v3 = V(), A = V(), up = V(), f = V(), col = new THREE.Color(), WHITE = new THREE.Color('#ffffff'), beat = () => w.land.T.beat, body = w.body;
  { const e = view.scene.environment; view.scene.environment = windowsAround(view.g.renderer); if (e) e.dispose(); }
  // the lake is quicksilver: a mirror that moves
  if (view.waterM) Object.assign(view.waterM, { metalness: 0.6, roughness: 0.3, envMapIntensity: 0.75, emissive: new THREE.Color('#1c3c8c'), emissiveIntensity: 0.55 });
  const face = faceTexture(low ? 512 : 1024), faceM = new THREE.MeshStandardMaterial({ map: face, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0.38, roughness: 0.55 });
  // the Dial itself: enamel, following the round of the ground
  { const e = new THREE.Mesh(sheet(S.dial, 1.1, 14.5, 0.03, { n: 96, m: 14 }), new THREE.MeshStandardMaterial({ map: face, roughness: 0.38, emissive: '#ffe9c0', emissiveMap: face, emissiveIntensity: 0.16, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); e.receiveShadow = true; e.name = 'bell-dial'; view.add(e); }
  // light on the ground under every lamp and door. It makes what is there brighter, so the stones show
  {
    // (a big pool has as many rings and corners as it takes to follow the round of the ground)
    const pos = [], cc = [], ix = [], c = new THREE.Color(), pool = (site, x, z, r, hue = '#ffb45a', k = 1) => { c.set(hue); const b0 = pos.length / 3, m = Math.max(3, Math.ceil(r / (low ? 2.6 : 1.8))), n = Math.max(low ? 9 : 14, Math.ceil(r * T / (low ? 4 : 2.6))); for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const u = j / m, f = (1 - u * u) ** 2 * k, a = i / n * T, d = site.d(x + Math.sin(a) * u * r, z + Math.cos(a) * u * r), h = R + w.land.gd(d) + 0.05; pos.push(d.x * h, d.y * h, d.z * h); cc.push(c.r * f, c.g * f, c.b * f); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = b0 + j * n + i, o = b0 + j * n + (i + 1) % n; ix.push(p, o, p + n, o, o + n, p + n); } };
    for (const s of w.lamps) pool(s, 0, 0, 7, '#ffb45a', 1.15); for (const s of w.town) pool(s, 0, s.size[1] / 2 + 0.8, 5, '#ff9d42', 1); pool(S.dial, 0, 0, 34, '#ffa850', 0.75);
    for (const [s, x, z, r, h, k] of [[S.shop, 0, -0.6, 4.5, '#ffb45a', 1], [S.organ, 0, 2, 9, '#ff9d42', 0.6], [S.box, 0, 6, 6, '#ff8f7a', 0.6], [S.glass, 0, 0, 9, '#ffc04a', 0.55], [S.cuckoo, 0, 4, 7, '#ff9d42', 0.8], [S.gear, 0, 10, 6, '#ffb45a', 0.5], [S.engine, 0, -8, 8, '#ff7a3a', 0.5], [S.engine, 5, 14, 6, '#ffb45a', 0.6], [S.fly, 0, 0, 7, '#8fb4ff', 0.5], [S.bells, 0, 0, 10, '#ffc86a', 0.55], [S.spire, 0, 0, 14, '#ff9d42', 0.6], [S.spring, 0, 0, 15, '#6f9cff', 0.5], [S.grand, 0, 3, 5, '#ffb45a', 0.7], [S.mtower, 0, 0, 5, '#9fb4ff', 0.5], [S.islet, 0, 0, 24, '#7f9cff', 0.8]]) pool(s, x, z, r, h, k);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(ix); const e = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); e.renderOrder = 1; e.name = 'bell-pools'; view.add(e);
  }
  // the moon: a clock too. It is drawn right after the sky, so everything stands in front of it
  const moon = new THREE.Group(); {
    const flat = (o) => new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...o }), put = (g, mt, o) => { const h = new THREE.Mesh(g, mt); h.renderOrder = o; h.frustumCulled = false; moon.add(h); return h; };
    put(new THREE.CircleGeometry(1, 64), flat({ map: face, color: '#fff3d2' }), -9); moon.hands = [[0.055, 0.62, '#1d2446'], [0.085, 0.42, '#8e3426']].map(([a, l, c]) => put(new THREE.PlaneGeometry(a, l + 0.12).translate(0, l / 2 - 0.06, 0), flat({ color: c }), -8));
    put(new THREE.CircleGeometry(2.6, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 q; void main() { q = position.xy / 2.6; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: 'varying vec2 q; void main() { float r = length(q), k = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * (k * k * k * 0.5) * smoothstep(0.36, 0.42, r), 1.0); }' }), 1); view.add(moon);
  }

  // ---- the crew: every solid that moves, and what else goes round, up or by
  const own = [], CAP = { pad: 48, blockA: 12, blockB: 12, bell: 8, step: 12, gear: 4 }, keyOf = (s) => [s.crew, s.r ? s.r.toFixed(1) : `${s.w.toFixed(2)}x${s.l.toFixed(2)}`, s.teeth, s.crew === 'marble' ? s.hue : s.crew === 'tooth' ? s.i : s.crew === 'rung' ? s.rod : ''].join('-');
  for (const s of w.solids) if (s.crew && MAKE[s.crew] && s.crew !== 'drum') { s.key = keyOf(s); K.kind(s.key, MAKE[s.crew](s), CAP[s.crew] || 10); if (s.on && s.col !== undefined) { s.ghost = 'ghost-' + s.w.toFixed(2); K.kind(s.ghost, MAKE.ghostA(s), 24, null, { shadow: false }); } own.push(s); }
  for (const [k, n] of [['drum', 1], ['goose', 7], ['foot', 14], ['windkey', 10], ['mouse', 1], ['cuckoo', 1], ['flap', 2], ['dancer', 1], ['bar', 90], ['crown', 480], ['clockhand', 40], ['greatwheel', 1], ['greatbell', 1]]) K.kind(k, MAKE[k]({}), n);
  K.kind('face', new THREE.CircleGeometry(1, 40), 20, faceM); const lampM = new THREE.MeshBasicMaterial(); K.kind('lampbox', new THREE.BoxGeometry(1, 1, 1), 90, lampM); K.kind('lampball', new THREE.SphereGeometry(1, 12, 8), 60, lampM);
  // a lamp in a solid's own axes, y from its top: k 0 dark, 1 bright
  const lampAt = (s, x, y, z, a, b, c, k, on = '#ffb52e') => { topOf(s, m2); m2.multiply(m3.makeScale(a, b, c).setPosition(x, y, z)); K.put('lampbox', m2, col.set(on).multiplyScalar(0.12 + 2.6 * k)); };
  const bar = (a, b, r, c) => K.rod('bar', a, b, r, c), P = (s, x, y, z) => s.p(x, y, z), basis = (s, x, y, z) => m.makeBasis(s.e1, s.n, v.copy(s.e2).negate()).setPosition(P(s, x, y, z)), kid = (key, base, x, y, z, turn) => { m2.copy(base).multiply(m3.makeTranslation(x, y, z)); if (turn) m2.multiply(turn); K.put(key, m2); };
  // clocks: some show what the time is where you are, the others go by the beat
  const clocks = [], clock = (s, x, y, z, turn, r, real, lean = 0) => { const M = new THREE.Matrix4().makeBasis(s.e1, s.n, s.e2.clone().negate()).setPosition(P(s, x, y, -z)).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationX(lean)); clocks.push({ n: s.n, M, r, real }); };
  for (const t of [1, -1]) clock(S.grand, t * 2.42, 9.0, 1, t * Math.PI / 2, 1.35, true); clock(S.grand, 0, 9.4, 2.78, 0, 1.4, true); clock(S.organ, 0, 5.0, 8.62, Math.PI, 0.95, true);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, b = i * Math.PI / 2 + 0.2; clock(S.spire, Math.sin(a) * 9.2, 42.6, Math.cos(a) * 9.2, a, 1.9, false, -0.75); clock(S.spire, Math.sin(b) * 5.62, 21.2, Math.cos(b) * 5.62, b, 1.7, false); }
  // the glass, and the sand in it. Its bars and columns: the ones between you and the lens thin out while you are inside
  const cage = w.solids.filter(s => s.look === 'pane' || s.look === 'column').map(s => { const bar = s.look === 'pane', lo = bar ? Math.max(0, s.lo - s.y0) : 0, x = s.ox - (bar ? s.w : 0) * 1; return { key: bar ? 'glassbar' : 'glasscolumn', s, k: 1, lo, len: bar ? (s.h - s.y0 - lo) / 14.6 : 1, p: s.n.clone().multiplyScalar(R + s.y0 + lo).addScaledVector(s.e1, x).addScaledVector(s.e2, s.oz) }; }); K.kind('glassbar', glassBar(14.6), 16); K.kind('glasscolumn', glassColumn, 4);
  const gl = new THREE.Mesh(mergeGeometries([cyl(4.34, 4.34, 14.4, 48, true).translate(0, 7.4, 0), lathe([[0.9, 18.4], [1.4, 19], [3.1, 21], [3.9, 22.6], [3.9, 23.8], [3.2, 25.2]], 40)]), new THREE.MeshStandardMaterial({ color: '#bfe0ff', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide })); gl.matrixAutoUpdate = false; gl.matrix.copy(basis(S.glass, 0, 0, 0)); gl.renderOrder = 5; view.add(gl);
  const sand = new THREE.Mesh(piece(lathe([[0.01, -14], [4.25, -14], [4.25, 0], [3.2, 0.02], [1.4, 0.16], [0.01, 0.25]], 40), '#ffc862', L.ground), view.mat); sand.matrixAutoUpdate = false; sand.receiveShadow = true; view.add(sand);
  // the two beams of the Night Light
  const ray = new THREE.Mesh(mergeGeometries([0, 1].map(i => cyl(0.55, 3.4, 26, 28, true).translate(0, -13, 0).rotateZ(Math.PI / 2).rotateY(i * Math.PI))), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying float u; varying vec3 n, e; void main() { u = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float u; varying vec3 n, e; void main() { float k = u * u * pow(abs(dot(n, e)), 1.4); gl_FragColor = vec4(vec3(1.0, 0.82, 0.48) * k * 0.4, 1.0); }' })); ray.renderOrder = 7; view.add(ray);
  const crownC = ['#3f9c86', '#d49a35', '#a8542f', '#4a78d8'].map(c => new THREE.Color(c)), copper = new THREE.Color(C.copper), steel = new THREE.Color('#8f9dc0'), sandC = new THREE.Color('#ffd98a').multiplyScalar(1.6);

  // one function a crew member that does more than stand where it is
  const ACT = {
    pad(s, b, hit) { if (hit < 0.5) m.multiply(m3.makeScale(1 + 0.08 * Math.sin(hit * 30) * (0.5 - hit), 1 - 1.1 * (0.5 - hit) * Math.cos(hit * 26), 1)); else { const k = 1 + 0.05 * Math.max(0, 1 - mod(b, 1) * 4); m.multiply(m3.makeScale(k, 1, k)); } },
    bell(s, b, hit, lit) { if (lit < 1.4) { const k = (1.4 - lit) / 1.4; m.multiply(m3.makeRotationX(Math.sin(lit * 17) * 0.16 * k * k)); return col.setScalar(1 + 1.6 * k * k); } return col.setScalar(1 + 0.45 * Math.max(0, 1 - Math.abs(off(b)) * 5)); },
    tooth(s, b) { const [i, x] = S.plays(b), k = Math.max(i === s.no ? Math.max(0, 1 - x) : 0, s.lit0 ? Math.max(0, 1 - (w.t - s.lit0) * 2) : 0, s.lit ? 0.7 : 0); lampAt(s, 0, 0.03, -s.l + 0.75, s.w * 1.3, 0.05, 0.8, k, NOTE[s.no]); if (k > 0.4) m.multiply(m3.makeRotationX(-0.03 * Math.sin(w.t * 60) * k)); },
    key(s, b, hit, lit) { if (lit < 0.5) m.multiply(m3.makeTranslation(0, -0.18 * (0.5 - lit), 0)); },
    stud(s, b) { lampAt(s, 0, -0.02, 0, 1.52, 0.045, 1.52, s.lit ? 1 : 0.18 + 0.18 * Math.max(0, 1 - mod(b, 1) * 3), s.lit ? '#ffc04a' : '#ff6a12'); },
    piston(s, b, hit, lit, dt) { s.heat = (s.heat || 0) + ((s.hot(b) ? 1 : 0) - (s.heat || 0)) * Math.min(1, dt * 6); if (s.heat > 0.03) lampAt(s, 0, 0.03, 0, s.w * 1.45, 0.05, s.l * 1.45, s.heat * 0.7, '#ff4a1a'); const k = s.lamp(b); for (const x of [-1, 1]) lampAt(s, x * (s.w - 0.25), 0.02, 0, 0.14, 0.05, s.l * 1.5, k); if (s.g > 0.2 && s.g < 0.9 && Math.random() < dt * 14) view.dust.put(v.setFromMatrixPosition(m).addScaledVector(s.e1, (Math.random() < 0.5 ? 1 : -1) * 1.9), { v: v2.copy(s.n).multiplyScalar(2.2), sp: 1.4, life: 1.1, s: 0.9, c: '#dfe6ff', a: 0.4, grow: 1.4 }); },
    grate(s, b) { lampAt(s, 0, 0.03, 0, 0.5, 0.05, 0.5, s.lamp(b), '#bfe4ff'); },
    blockA(s, b) { const k = s.lamp(b); if (k > 0) m.multiply(m3.makeScale(1 - 0.05 * k, 1, 1 - 0.05 * k)); return col.setScalar(1 + 1.1 * k); },
    lid(s, b) { lampAt(s, 0, 0.02, 0, 0.5, 0.06, 0.5, s.lamp(b)); },
    drawer(s, b) { if (s.lamp) lampAt(s, 0, 0.0, -s.l + 0.2, s.w * 1.5, 0.05, 0.14, s.lamp(b)); }, shutter(s, b) { ACT.drawer(s, b); }, step(s, b) { ACT.drawer(s, b); },
  }; ACT.blockB = ACT.blockA;

  w.thing({ draw(_, dt, t) {
    const b = beat(), cam = view.g.camera.position; K.begin(cam, body.pos); const see = (n, H, far) => K.see(n, H, far);
    { moon.position.copy(cam).addScaledVector(view.light, 300); moon.scale.setScalar(33); moon.up.copy(body.up); moon.lookAt(cam); const a = tick(b, 0.4) * 6 * D; moon.hands[0].rotation.z = -a; moon.hands[1].rotation.z = -a / 12 - 2; }
    for (const s of own) {
      const c = s.crew; if (!see(s.n, s.h + 3, c === 'gear' || c === 'flywheel' ? 120 : 78)) continue;
      if (s.off) { if (s.ghost) { const k = Math.max(0, 1 - mod(s.col * 4 - b, 8) * 1.2); K.put(s.ghost, topOf(s, m), s.col ? col.setRGB(0.4, 1, 2.6).multiplyScalar(0.4 + 1.4 * k) : col.setScalar(0.4 + 1.4 * k)); } continue; }
      if (c === 'marble') { m.makeBasis(s.e1, s.n, v3.copy(s.e2).negate()).setPosition(v.copy(s.n).multiplyScalar(R + s.y)).multiply(m3.makeRotationX(-s.d / s.r)); K.put(s.key, m); continue; }
      topOf(s, m); const act = ACT[c]; K.put(s.key, m, act ? act(s, b, s.hitT !== undefined ? w.t - s.hitT : 9, s.lit > 0 ? w.t - s.lit : 9, dt) : WHITE);
    }
    // the beam engine's rods, hung from two wheels
    if (see(AT.engine, 24, 90)) { const e = S.lifts; for (const [l, x] of [[S.rodA, -1], [S.rodB, 1]]) { const y0 = l[0].h - e.y0 - 1.6; for (const z of [-0.98, 0.98]) bar(P(e, x, y0, z), P(e, x, 22.6, z), 0.075, x < 0 ? copper : null); } const a = S.rodA[0].h - e.y0; for (const z of [-0.98, 0.98]) { basis(e, 0, 22.6, z).multiply(m3.makeRotationZ(-a)).multiply(m3.makeRotationX(Math.PI / 2)).multiply(m3.makeScale(1.02, 0.7, 1.02)); K.put('crown', m, crownC[1]); } bar(P(e, 0, 22.6, -1.7), P(e, 0, 22.6, 1.7), 0.16); for (const z of [-1.5, 1.5]) { bar(P(e, -2.25, 21.4, z), P(e, 2.25, 21.4, z), 0.1, steel); bar(P(e, 0, 21.4, z), P(e, 0, 22.6, z), 0.12, steel); }
      if (mod(b, 2) < dt * 2) view.dust.put(P(S.engine, -0.6, 15.4, 13.4), { v: v2.copy(S.engine.n).multiplyScalar(1.6), sp: 0.6, life: 3, s: 1.4, c: '#9aa6d8', a: 0.4, grow: 1.6 }); }
    // pendulums
    for (const s of S.pend) { const p = s.pend, a = p.s; if (!see(a.n, 17, 80)) continue; bar(A.setFromMatrixPosition(topOf(s, m)), P(a, 0, p.piv, 0), 0.09); bar(P(a, 0, p.piv, -0.5), P(a, 0, p.piv, 0.5), 0.2); }
    // the cuckoo house: the fir cones' chains; two little doors, and what comes out of them
    if (see(AT.cuckoo, 14, 80)) {
      const s = S.cuckoo; S.cones.forEach((c, i) => { const x = i ? 5.6 : -5.6; for (const j of [-0.12, 0.12]) bar(P(s, x + j, c.h - s.y0 - 0.05, 0.1), P(s, x + j, 9.6, 0.1), 0.045); bar(P(s, x, 9.6, 0.1), P(s, x * 0.66, 9.8, 0.1), 0.12, steel); });
      const o = S.bird.out(b), out = -0.3 + 4.2 * o, k = S.bird.lamp(b), open = Math.max(o, k > 0.75 ? (k - 0.75) * 2 : 0), h = 0.5; for (const x of [-1, 1]) { basis(s, x * 1.15, 8.3, 0.66).multiply(m3.makeRotationY(x > 0 ? Math.PI + open * 1.9 : -open * 1.9)); K.put('flap', m); basis(s, x * 1.5, 11.0, 0.8).multiply(m3.makeScale(0.17, 0.17, 0.17)); K.put('lampball', m, col.set('#ff4a2a').multiplyScalar(0.15 + 2.6 * k * (0.4 + 0.6 * (1 - mod(b, 1))))); }
      basis(s, 0, 9.42, 0.62).multiply(m3.makeScale(2.1, 2.2, 0.03)); K.put('lampbox', m, col.set('#1a0f0a')); if (o > 0.02) { for (let i = 0; i < 6; i++) { const z0 = 0.5 + (out - 0.9) * i / 6, z1 = 0.5 + (out - 0.9) * (i + 1) / 6; bar(P(s, 0.1, 9.25 - h, z0), P(s, 0.1, 9.25 + h, z1), 0.045); bar(P(s, -0.1, 9.25 + h, z0), P(s, -0.1, 9.25 - h, z1), 0.045); } m.makeBasis(v.copy(s.e1).negate(), s.n, s.e2).setPosition(P(s, 0, 9.1 + 0.12 * Math.sin(b * T) * o, out)); K.put('cuckoo', m); }
    }
    // the train: couplings, and a puff on every beat
    { const la = TRACK * D, at = (i, dz, h) => { const a = trainAt(b, i) + dz / (R * Math.cos(la)); return V(Math.cos(la) * Math.sin(a), Math.sin(la), Math.cos(la) * Math.cos(a)).multiplyScalar(R + h); }; for (let i = 0; i < 4; i++) { A.copy(at(i, -2.25, 0.95)); if (see(v.copy(A).normalize(), 4, 80)) bar(A, at(i + 1, 2.25, 0.95), 0.09, steel); } if (see(S.cab.n, 6, 80) && Math.floor(b) !== this.puff) { this.puff = Math.floor(b); A.copy(at(0, 2.1, 4.2)); for (let i = 0; i < 4; i++) view.dust.put(A, { v: v2.copy(S.cab.n).multiplyScalar(2.6), sp: 0.8, life: 1.7, s: 0.8, c: '#cfd8ff', a: 0.42, grow: 1.6 }); } }
    if (see(AT.gear, 18, 120)) { basis(S.gear, 0, 8.6, -5.35).multiply(m3.makeRotationZ(-S.wheel.ang(b))); K.put('greatwheel', m); }
    // the music box: the drum goes round once in four bars; the dancer turns a quarter on every beat
    if (see(AT.box, 10, 90)) { const s = S.box; m.makeBasis(v.copy(s.e2).negate(), s.n, v2.copy(s.e1).negate()).setPosition(P(s, 0, 2.9, -1.7)).multiply(m3.makeRotationZ(b / 16 * T)); K.put('drum', m); basis(s, 5.2, 3.42 + 0.1 * Math.abs(Math.sin(b * Math.PI)), -1.7).multiply(m3.makeRotationY(tick(b, 0.7, 0) * Math.PI / 2)); K.put('dancer', m); m.makeBasis(s.n, v.copy(s.e1).negate(), v2.copy(s.e2).negate()).setPosition(P(s, -5.6, 2.7, -1.7)).multiply(m3.makeRotationY(b / 16 * T)).multiply(m3.makeScale(3, 3, 3)); K.put('windkey', m); }
    // the parade, in step
    if (see(AT.dial, 3, 60)) { const G = S.parade, st = Math.sin(b * Math.PI), sw = Math.cos(b * Math.PI); for (let i = 0; i < G.n; i++) { const p = G.pos[i], sq = Math.max(0, 1 - (w.t - G.T[i]) * 3.4); up.copy(p).normalize(); f.copy(G.fwd[i]); m.makeBasis(v.crossVectors(up, f).normalize(), up, f).setPosition(v2.copy(p).addScaledVector(up, 0.1 + 0.07 * Math.abs(st))).multiply(m3.makeRotationZ(0.1 * st)).multiply(m3.makeScale(1 + 0.25 * sq, 1 - 0.4 * sq, 1 + 0.25 * sq)); K.put('goose', m, G.hit.has(i) ? col.setScalar(1.7) : WHITE); for (const x of [-1, 1]) kid('foot', m, x * 0.16, 0.44, 0.02, new THREE.Matrix4().makeRotationX(x * sw * 0.55)); kid('windkey', m, 0, 1.08, -0.1, new THREE.Matrix4().makeRotationY(b * Math.PI / 2)); } }
    { const M = S.mouse, e = M.w; if (!w.find('mouse').got && see(e.up, 2, 60)) { m.makeBasis(v.crossVectors(e.up, e.fwd).normalize(), e.up, e.fwd).setPosition(v2.copy(e.pos).addScaledVector(e.up, M.wind ? 0 : 0.05 * Math.abs(Math.sin(b * T)))).multiply(m3.makeRotationZ(M.wind ? 0.05 * Math.sin(t * 40) : 0)); K.put('mouse', m, M.wind ? col.setRGB(1.5, 1.3, 1) : WHITE); m.multiply(m3.makeTranslation(0, 0.72, -0.12)).multiply(m3.makeRotationY(M.wind ? t * 9 : b * 0.5)).multiply(m3.makeScale(1.3, 1.3, 1.3)); K.put('windkey', m); } }
    // the hourglass, and the thread of sand
    { const s = S.glass, on = see(AT.glass, 27, 120); gl.visible = sand.visible = on; if (on) { const mid = P(s, 0, 0, 0), into = v3.copy(body.pos).sub(mid), up1 = into.dot(s.n), inside = up1 > -0.5 && up1 < 16 && into.addScaledVector(s.n, -up1).lengthSq() < 20; A.copy(cam).sub(mid).addScaledVector(s.n, -A.dot(s.n)); const far = A.length(); A.normalize(); for (const c of cage) { v2.copy(c.p).sub(mid); v2.addScaledVector(s.n, -v2.dot(s.n)); const before = inside && v2.dot(A) > (c.key === 'glassbar' ? 1.2 : 0.4) && far > 2; c.k += ((before ? 0 : 1) - c.k) * Math.min(1, dt * 9); if (c.k < 0.03) continue; m.makeBasis(c.s.e1, c.s.n, v.copy(c.s.e2).negate()).setPosition(c.p).multiply(m3.makeScale(c.k, c.len, c.k)); K.put(c.key, m); } topOf(S.sandS, sand.matrix); sand.matrixWorldNeedsUpdate = true; A.setFromMatrixPosition(sand.matrix); if (S.sand.up || S.sand.y > 0.5) { bar(A, P(s, 0, 18.4, 0), 0.1 + 0.03 * Math.sin(t * 20), sandC); if (Math.random() < dt * 30) view.glow.put(A, { v: v2.copy(s.n).multiplyScalar(2.5), sp: 3, life: 0.5, s: 0.13, c: '#ffc862', up: s.n, g: 9 }); } } }
    // trees of gears: they turn on the beat, one this way, the next that way
    { const a = tick(b, 0.55, 0.06) * T / 12; for (const e of w.trees) { if (!see(e.s.n, 7, low ? 46 : 78)) continue; const k = e.k, s = e.s; for (let i = 0; i < 4; i++) { const r = k * (1.75 - 0.38 * i); basis(s, 0, k * (2.35 + 0.72 * i), 0).multiply(m3.makeRotationY((i % 2 ? -a : a) + e.a + i)).multiply(m3.makeScale(r, k * 1.1, r)); K.put('crown', m, crownC[(e.hue + (i === 3 ? 1 : 0)) % 4]); } } }
    { const d = new Date(), real = [(d.getMinutes() + d.getSeconds() / 60) * 6, ((d.getHours() % 12) + d.getMinutes() / 60) * 30], mine = [tick(b, 0.4) * 6, tick(b, 0.4) * 0.5 + 60]; for (const c of clocks) { if (!see(c.n, 46, 130)) continue; K.put('face', m.copy(c.M).multiply(m3.makeScale(c.r, c.r, c.r))); (c.real ? real : mine).forEach((g, i) => K.put('clockhand', m.copy(c.M).multiply(m3.makeTranslation(0, 0, 0.05 + i * 0.03)).multiply(m3.makeRotationZ(-g * D)).multiply(m3.makeScale(c.r * (i ? 1.2 : 0.85), c.r * (i ? 0.58 : 0.92), 1)))); } }
    // the great bell
    if (see(AT.spire, 40, 130)) { const g = w.king, k = g.bonkT !== undefined ? w.t - g.bonkT : 9, a = k < 3 ? Math.sin(k * 7) * 0.12 * (g.bonk || 1) * (1 - k / 3) : 0.015 * Math.sin(b * Math.PI / 2); basis(S.spire, 0, S.TH + 6.5 - 0.66 * (g.down || 0), 0).multiply(m3.makeRotationX(a)).multiply(m3.makeTranslation(0, -2, 0)); K.put('greatbell', m, col.setScalar(1 + (k < 1 ? 1.2 * (1 - k) : 0))); }
    { const s = S.islet, on = see(s.n, 20, 100); ray.visible = on; if (on) { ray.position.copy(P(s, 0, 12.7, 0)); ray.quaternion.setFromRotationMatrix(basis(s, 0, 0, 0)).multiply(q.setFromAxisAngle(YUP, tick(b, 0.7, 0) * Math.PI / 8)); } }
    if (see(AT.organ, 18, 90)) for (const p of S.pipes) { const k = Math.max(p.lamp(b), p.on(b) ? 1 : 0); for (let i = 0; i < 4; i++) { const a = i * T / 4 + 0.4; m.makeScale(0.13, 0.13, 0.13).setPosition(p.q.p(Math.sin(a) * 1.5, p.h + 0.02, Math.cos(a) * 1.5)); K.put('lampball', m, col.set(p.on(b) ? '#bfe8ff' : '#ffb52e').multiplyScalar(0.12 + 2.4 * k)); } }
    K.end();
  } });
  // ---- strewn about: cogs and screws, and bellflowers that glow a little
  const tm = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), J = (l) => mergeGeometries(l), flower = (c, x, z, h) => [piece(cyl(0.012, 0.016, h, 3, true), '#3c6a86', -1, tm(x, h / 2, z)), piece(lathe([[0.11, -0.16], [0.075, -0.11], [0.05, 0]], low ? 5 : 6), c, -1, tm(x + 0.03, h + 0.01, z), shine(0.42))];
  view.scatter({ geo: J([piece(gear(0.17, 8, 0.05, 0.035), C.brass, -1, tm(0, 0.01, 0), B), piece(gear(0.1, 7, 0.05, 0.025), C.copper, -1, tm(0.3, 0.01, 0.1), B), piece(cyl(0.05, 0.05, 0.03, 6), C.steel, -1, tm(-0.16, 0.03, 0.24), B)]), n: 0.09, s: [0.7, 1.5], far: 26, where: (d, p) => (p[0] < 0.4 || p[1] < 0.3 || d.dot(AT.dial) > ENAMEL ? 0 : 0.7) });
  view.scatter({ geo: J([...flower('#4f7fe8', 0, 0, 0.42), ...flower('#8a62e0', 0.2, 0.12, 0.33), ...flower('#3fa8d8', -0.17, 0.16, 0.37)]), n: 0.85, s: [0.9, 1.5], far: 30, where: (d, p) => (p[0] < 0.5 || p[1] < 0.5 || d.dot(AT.dial) > ENAMEL ? 0 : Math.max(0, Math.sin(d.x * 17 + 2) * Math.sin(d.y * 19) * Math.sin(d.z * 16 + 1)) * 2.4) });
}

// the moon stays on one side of the world, two hands above the horizon
const F = dir(9, 340), tan = V();
export default {
  ...rules, looks, scenery, dress,
  sky: { top: '#050a26', mid: '#16296a', low: '#4a57a8', sun: '#ffe6b0', stars: 1.15, clouds: 0.34, glow: 0.42, cloud: '#6f82cc', haze: '#2b3a80' }, haze: 0.0052,
  light: { sun: '#c9d8ff', power: 2.5, above: '#5872d8', below: '#6a4630', fill: 0.85, env: 0.9, at(b, want) { tan.copy(F).addScaledVector(b.up, -F.dot(b.up)); const l = tan.length(); if (l > 0.12) want.copy(tan).multiplyScalar(0.86 / l).addScaledVector(b.up, 0.5); return want; } },
  waterLook: { color: '#a9bcf0' }, exposure: 1.18, windSpeck: '#bfe4ff', picture: { lat: 48, lon: 20, d: 3.5, fov: 52 },
  ground: { base: { kind: 'moss', a: '#1c3448', b: '#2f5a62', layer: L.grass, rough: 0.95, detail: 0.7 }, path: { kind: 'stone', a: '#a08a72', b: '#bda488', layer: L.concrete, rim: '#e0a840' }, second: { kind: 'floor', a: '#5a4c52', b: '#75605a', layer: L.slate, soft: 0.05 }, cliff: { kind: 'copper', a: '#8a4a34', b: '#b5683f', layer: L.concrete }, grass: { a: '#234a58', b: '#5f9fa8', h: 0.2, n: 5 } },
};
