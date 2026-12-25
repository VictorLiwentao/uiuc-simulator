// The view over the handlebars: riding the bike as its rider sees it. The camera sits at the rider's eyes; their own
// arms, in whatever they are wearing, reach to a cockpit made to be looked at from close by (cockpit.js), and their legs
// turn the pedals below. C, or zooming in past the closest the camera gets, goes into it and zooming out leaves it.
//
// How it fits in: the camera rig (camera.js) asks take() for the camera while someone rides, and player.js asks
// steerBy how the bike is steered (A and D turn the bike and the eyes together; the mouse turns the eyes and the bike
// comes after them). Nothing here is made, posed or drawn before the view is used once.
//
// Two things make it work that close to the eyes:
//  · what belongs to the rider is drawn with a depth of its own (nearMat): squeezed in front of everything else and
//    clipped from 4 cm on, so neither the hands nor the bars are cut off, a wall never pokes through them, and the
//    camera's near plane stays where the rest of the campus needs it (camera.js fitNear);
//  · the body is the player's own person with its triangles in another order: arms and legs first, and only those are
//    drawn in the picture. The shadows still draw all of it, so the rider's shadow keeps its head.
import * as THREE from 'three';
import { noSelfShadow } from './avatars.js';
import { fogify, U } from './env.js';
import { buildCockpit, STEER, GRIP } from './cockpit.js';
import { reach } from './player.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const KEY = 'uiuc.handlebar', MPH = 2.23694;

// Where the eyes are (the bike's space, metres), how wide they see (degrees), and how the arms are held.
export const VIEW = {
  eye: [0, 1.37, -0.03], down: 0.19, fov: 62, fovFast: 11,          // down: how much lower they look than the ordinary camera
  bend: 0.915, elbow: [0.3, -1, -0.35],                          // how far the arms are stretched out (of their length); which way the elbows point (out, up, ahead)
  hand: 0.45, over: 0.0148, behind: 0.004,                           // the slope of the back of the hand; the knuckles' place over the grip
  portrait: { up: 0.05, back: 0.1, fov: 92 },
};

// ---- a material that draws in front of the world and right up to the eyes
const NEAR_GLSL = '\n  gl_Position.z = -0.98 * gl_Position.w - 0.02 * 0.04;';   // depth 4 cm..infinity in the first hundredth of the range
// (skin and cloth from half a metre away: their pictures are made for a whole person, so a fine grain is laid over them)
const GRAIN = `
float grH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float skinGrain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grH(i), grH(i + vec2(1, 0)), f.x), mix(grH(i + vec2(0, 1)), grH(i + vec2(1, 1)), f.x), f.y); }`;
const NEARS = new WeakMap();
function nearMat(m, grain) {
  let c = NEARS.get(m); if (c) return c;
  const u = m.userData; m.userData = {}; c = m.clone(); m.userData = u;
  if (m.color) c.color = m.color; if (m.emissive) c.emissive = m.emissive;   // (the shop's paint and the lamp's glow go on changing them)
  c.onBeforeCompile = (s, r) => {
    m.onBeforeCompile(s, r);
    // (their own shadow map texels are as wide as a hand: what the rider would throw on their own arms and bars is left out)
    if (!s.vertexShader.includes('vDirectionalShadowCoord[ 0 ].z -= 0.5')) noSelfShadow(s);
    s.vertexShader = s.vertexShader.replace('vDirectionalShadowCoord[ 0 ].z -= 0.5', 'vDirectionalShadowCoord[ 0 ].z -= 1.3');
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + NEAR_GLSL);
    if (grain) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GRAIN).replace('#include <map_fragment>', '#include <map_fragment>\n  float gK = skinGrain(vMapUv * 760.0) * 0.6 + skinGrain(vMapUv * 330.0) * 0.4; diffuseColor.rgb *= 0.95 + 0.1 * gK;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  { vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition), r1 = cross(gy, normal), r2 = cross(normal, gx); float gd = dot(gx, r1); normal = normalize(abs(gd) * normal - sign(gd) * 0.00016 * (dFdx(gK) * r1 + dFdy(gK) * r2)); }');
  };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + '|near' + (grain ? 'g' : '');
  c.userData.of = m; c.userData.v = m.version; NEARS.set(m, c); return c;
}
const follow = (c) => { const m = c.userData.of; if (!m) return; if (m.version !== c.userData.v) { c.userData.v = m.version; c.needsUpdate = true; } if (m.metalness !== undefined) { c.metalness = m.metalness; c.roughness = m.roughness; } };

// ---- the body: arms and legs first, and made for a closer look
// The person's own triangles, with those of the limbs cut finer: every edge gets a middle point on the curve the
// normals on both ends describe (a PN triangle), so a forearm that fills a corner of the picture has a round outline.
// And the forearm gets two twist bones: the wrist lies flat on the bar while the elbow points down, and with the whole
// quarter turn in one joint the skin there would be wrung like a towel.
const GEOS = new WeakMap(), TWIST = [0.5, 1];
function limbsFirst(d) {
  const src = d.geo.hi; let g = GEOS.get(src); if (g) return g;
  const ix = d.ix, nb = d.nb, arm = new Uint8Array(nb), leg = new Uint8Array(nb), top = new Uint8Array(nb);
  for (let s = 0; s < 2; s++) arm[ix.ua[s]] = leg[ix.th[s]] = 1; top[ix.neck] = top[ix.head] = leg[ix.pelvis] = 1;
  for (let b = 0; b < nb; b++) { const p = d.parent[b]; if (p < 0) continue; if (top[p] && p !== ix.neck) top[b] = 1; if (arm[p]) arm[b] = 1; if (leg[p] && p !== ix.pelvis) leg[b] = 1; }   // (parents come first)
  // every attribute as plain lists that can grow, bones and weights apart
  const names = Object.keys(src.attributes).filter(k => k !== 'skinIndex' && k !== 'skinWeight'), A = names.map(k => { const a = src.attributes[k], n = a.itemSize, l = new Array(a.count * n); for (let i = 0; i < l.length; i++) l[i] = a.normalized ? a.array[i] / 127 : a.array[i]; return { k, n, l }; });
  const pos = A.find(a => a.k === 'position').l, nrm = A.find(a => a.k === 'normal').l, si = src.attributes.skinIndex.array, sw = src.attributes.skinWeight.array, count = src.attributes.position.count;
  const skin = Array.from({ length: count }, (_, v) => { const m = []; for (let k = 0; k < 4; k++) if (sw[v * 4 + k]) m.push([si[v * 4 + k], sw[v * 4 + k] / 255]); return m; });
  const share = (v, of) => { let w = 0; for (const [b, x] of skin[v]) if (of[b]) w += x; return w; };
  // (corners in one place but with normals of their own, along a seam, move together: by the normal they share)
  const at = new Map(), soft = new Array(count); const key = (v) => `${pos[v * 3].toFixed(5)},${pos[v * 3 + 1].toFixed(5)},${pos[v * 3 + 2].toFixed(5)}`;
  for (let v = 0; v < count; v++) { const k = key(v); let n = at.get(k); if (!n) at.set(k, n = [0, 0, 0]); for (let c = 0; c < 3; c++) n[c] += nrm[v * 3 + c]; soft[v] = n; }
  for (const n of at.values()) { const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; }
  let mids; const middle = (a, b) => {
    const k = a < b ? a * 1e6 + b : b * 1e6 + a; let v = mids.get(k); if (v !== undefined) return v;
    v = skin.length; mids.set(k, v); const na = soft[a], nb2 = soft[b], e = [0, 1, 2].map(c => pos[b * 3 + c] - pos[a * 3 + c]);
    const wa = e[0] * na[0] + e[1] * na[1] + e[2] * na[2], wb = -(e[0] * nb2[0] + e[1] * nb2[1] + e[2] * nb2[2]);
    for (const { k: name, n, l } of A) for (let c = 0; c < n; c++) { let x = (l[a * n + c] + l[b * n + c]) / 2; if (name === 'position') x -= (wa * na[c] + wb * nb2[c]) / 8; l.push(x); }
    const q = [nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]], l = Math.hypot(...q) || 1; for (let c = 0; c < 3; c++) nrm[v * 3 + c] = q[c] / l;
    const n2 = [0, 1, 2].map(c => na[c] + nb2[c]), l2 = Math.hypot(...n2) || 1; soft.push(n2.map(x => x / l2));
    const m = new Map(); for (const s of [skin[a], skin[b]]) for (const [bn, w] of s) m.set(bn, (m.get(bn) || 0) + w / 2); skin.push([...m]);
    return v;
  };
  // (twice, and each time only the edges longer than min: both triangles on an edge decide alike, so nothing gapes)
  const finer = (tris, min) => {
    for (let r = 0; r < 2; r++) {
      mids = new Map(); const o = [], long = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) > min;
      for (let i = 0; i < tris.length; i += 3) {
        let a = tris[i], b = tris[i + 1], c = tris[i + 2], x = long(a, b), y = long(b, c), z = long(c, a); const n = x + y + z;
        for (let k = 0; k < 2 && (n === 1 ? !x : n === 2 ? z : false); k++) [a, b, c, x, y, z] = [b, c, a, y, z, x];
        if (n === 0) o.push(a, b, c); else if (n === 1) { const p = middle(a, b); o.push(a, p, c, p, b, c); }
        else if (n === 2) { const p = middle(a, b), q = middle(b, c); o.push(p, b, q, a, p, q, a, q, c); }
        else { const p = middle(a, b), q = middle(b, c), t = middle(c, a); o.push(a, p, t, p, b, q, t, q, c, p, q, t); }
      }
      tris = o;
    }
    return tris;
  };
  const ia = src.index.array, arms = [], legs = [], caps = [], rest = [], others = [];
  // the arm goes on over the shoulder, as far as the collar, for a glance to the side (caps); the chest and a hood stay
  // out: the eyes sit just over them
  const shX = Math.abs(d.WP[ix.ua[1]].x), shY = d.WP[ix.ua[1]].y, shoulder = (v) => Math.abs(pos[v * 3]) > shX * 0.7 && pos[v * 3 + 1] > shY - 0.15 && share(v, top) < 0.05;
  for (const gr of src.groups) {
    if (gr.materialIndex !== 0) { others.push(gr); continue; }
    for (let i = gr.start; i < gr.start + gr.count; i += 3) { const t = [ia[i], ia[i + 1], ia[i + 2]]; (t.every(v => share(v, arm) > 0.46) ? arms : t.every(v => share(v, leg) > 0.46) ? legs : t.every(v => share(v, arm) > 0.46 || shoulder(v)) ? caps : rest).push(...t); }
  }
  // (only what hangs together with the arm: a flap of a hood lying on the shoulder would float there)
  { const on = new Set(arms.map(key)); let left = caps.splice(0), n = -1;
    while (n !== left.length) { n = left.length; const next = []; for (let i = 0; i < left.length; i += 3) { const t = [left[i], left[i + 1], left[i + 2]], k = t.map(key); if (k.filter(x => on.has(x)).length > 1) { k.forEach(x => on.add(x)); caps.push(...t); } else next.push(...t); } left = next; }
    rest.push(...left); }
  // (and turned to the eyes from either side: over one's own shoulder one looks down into the collar)
  const A1 = finer(arms, 0.014), shown = [...A1, ...finer(legs, 0.03)], cap = finer(caps, 0.014);
  for (const l of [A1, cap.slice()]) for (let i = 0; i < l.length; i += 3) cap.push(l[i], l[i + 2], l[i + 1]);
  const idx = [...shown, ...cap, ...rest];
  g = new THREE.BufferGeometry(); g.addGroup(0, idx.length, 0);
  for (const gr of others) { g.addGroup(idx.length, gr.count, gr.materialIndex); for (let i = gr.start; i < gr.start + gr.count; i++) idx.push(ia[i]); }
  // the forearm's skin shared out over its twist bones, by how far down it lies
  const n = skin.length, I = new Uint8Array(n * 4), Wt = new Float32Array(n * 4);
  for (let s = 0; s < 2; s++) {
    const fa = ix.fa[s], E = d.WP[fa], X = d.WP[ix.hand[s]].clone().sub(E), L = X.length(); X.normalize();
    for (let v = 0; v < n; v++) { const m = skin[v].find(x => x[0] === fa); if (!m) continue;
      const t = clamp(((pos[v * 3] - E.x) * X.x + (pos[v * 3 + 1] - E.y) * X.y + (pos[v * 3 + 2] - E.z) * X.z) / L, 0, 1) * 2, w = m[1], b = nb + s * 2;
      if (t < 1) { m[1] = w * (1 - t); skin[v].push([b, w * t]); } else { m[1] = 0; skin[v].push([b, w * (2 - t)], [b + 1, w * (t - 1)]); } }
  }
  for (let v = 0; v < n; v++) { const m = skin[v].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = m.reduce((q, x) => q + x[1], 0) || 1; m.forEach((x, k) => { I[v * 4 + k] = x[0]; Wt[v * 4 + k] = x[1] / sum; }); }
  for (const { k, n: size, l } of A) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(l), size));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Wt, 4));
  g.setIndex(idx); g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox;
  g.userData.shared = true; g.userData.shown = shown.length; g.userData.caps = shown.length + cap.length; g.dispose = () => {};
  GEOS.set(src, g); return g;
}
// drawn in the shadows only: nothing of it in the picture
const NOTHING = { b() { this.geometry.setDrawRange(0, 0); }, a() { this.geometry.setDrawRange(0, Infinity); } };

// ---- hands closed round the grips. Worked out for each person from their own bones: the palm lies over the grip and
// every finger joint sits one finger's thickness off its surface, so long and short fingers wrap alike.
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
// the turn that takes the frame (along, across) to another one
function turnTo(b, x, d, y, out) {
  const ox = _a.copy(x).addScaledVector(b, -x.dot(b)).normalize(), oy = _b.copy(y).addScaledVector(d, -y.dot(d)).normalize();
  _m1.makeBasis(b, ox, _c.crossVectors(b, ox)); _m2.makeBasis(d, oy, _d.crossVectors(d, oy));
  return out.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
}
function handData(d) {
  if (d.grip) return d.grip;
  const P = d.WP, side = (s) => {
    const n = s ? 'L' : 'R', B = (k) => d.B(`Bip01_${n}_Finger${k}`), h = d.ix.hand[s], W = P[h];
    const f = P[B('2')].clone().sub(W), len = f.length(); f.normalize();
    const a = P[B('4')].clone().sub(P[B('1')]); a.addScaledVector(f, -a.dot(f)).normalize();
    const fingers = [1, 2, 3, 4].map(k => {
      const j = [B(k), B(k + '1'), B(k + '2')], l = [P[j[1]].distanceTo(P[j[0]]), P[j[2]].distanceTo(P[j[1]])]; l.push(l[1] * 0.86);
      const dir = [P[j[1]].clone().sub(P[j[0]]).normalize(), P[j[2]].clone().sub(P[j[1]]).normalize()]; dir.push(dir[1].clone());
      return { j, l, dir, off: P[j[0]].clone().sub(W), t: [0, 0.0098, 0.0098, 0.0092, 0.0082][k] };
    });
    const t = [B('0'), B('01'), B('02')], td = [P[t[1]].clone().sub(P[t[0]]).normalize(), P[t[2]].clone().sub(P[t[1]]).normalize()]; td.push(td[1].clone());
    return { h, f, a, len, fingers, thumb: { j: t, dir: td }, neutral: d.N[d.ix.fa[s]].clone().multiply(d.WQ[d.ix.fa[s]].clone().invert()).multiply(d.WQ[h]) };
  };
  return d.grip = [side(0), side(1)];
}

export class HandlebarView {
  constructor(game) {
    this.g = game; this.rig = game.rig; this.want = false; this.on = false; this.shown = false;
    try { this.want = localStorage.getItem(KEY) === '1'; } catch { /* none */ }
    this.t = 1; this.from = null; this.acc = 0; this.hold = 0; this.turn = 0; this.bob = 0; this.fovK = 0; this.rough = 0; this.roughT = 0; this.kindT = 0;
    this.eye = V3(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
    this.miles = 0; this.top = 0; this.V = VIEW; this.barQ = new THREE.Quaternion();
    this.steer = (dt, ax, ay) => this.steerBy(dt, ax, ay);
    this.rig.first = this; this.rig.setFirst = (on, instant = true) => this.set(on, instant);
  }
  // on or off: kept for the next ride too when it was the player's own choice (save)
  set(on, instant = false, save = false) {
    this.want = !!on; this.acc = 0;
    if (save) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* none */ } }
    const P = this.g.player;
    if (on && P.riding) { if (!this.on) this.enter(instant); } else if (!on && this.on) this.leave(instant);
  }
  toggle() { this.set(!this.want, false, true); if (this.g.travel) this.g.travel.learn('view'); }

  // ------------------------------------------------------------------ in and out
  enter(instant) {
    this.make();
    if (!instant && !this.ready) { if (!this.warming) this.warm(); return; }   // (its shaders first: take() comes back here)
    this.on = true; this.start(instant); this.turn = 0; this.miles = this.miles || 0;
    this.g.player.steerBy = this.steer;
  }
  leave(instant) {
    this.on = false; this.start(instant); this.g.player.steerBy = null;
    const R = this.rig; R.cur = 1; R.hasHead = false;
  }
  // the camera goes over from where it is now
  start(instant) {
    const c = this.rig.cam, P = this.g.player.obj.position; this.hold = 0.6; this.acc = 0;
    if (instant) { this.t = 1; return; }
    this.t = 0; this.from = { p: c.position.clone().sub(P), q: c.quaternion.clone(), fov: c.fov };
  }
  make() {
    if (this.cockpit) return;
    this.cockpit = buildCockpit((o) => nearMat(fogify(new THREE.MeshStandardMaterial(o))));
    this.cockpit.group.visible = false; this.g.player.bike.add(this.cockpit.group);
  }
  // compile what is new before it is looked at, off the main thread where the browser can
  warm() {
    this.warming = true; const done = () => { this.ready = true; };
    this.show(true); try { this.g.warmCompile(this.g.player.obj).then(done, done); } catch { done(); } this.show(false);
    setTimeout(done, 1500);
  }

  // ------------------------------------------------------------------ steering (player.js)
  // A and D turn bike and eyes together; what the mouse or a finger turned the eyes by, the bike comes round to. S
  // brakes. A phone's stick pedals with however far it is pushed, and sideways steers. Returns how hard to pedal.
  steerBy(dt, ax, ay) {
    const P = this.g.player, R = this.rig, I = this.g.input, stick = I.move.x !== 0 || I.move.y !== 0, v = P.speed;
    const sx = stick ? ax : Math.sign(ax), go = ay < -0.35 ? 0 : stick ? Math.hypot(ax, ay) : ay > 0 ? 1 : 0;
    this.turn += (sx - this.turn) * Math.min(1, dt * 7);
    const B = P.bm, m = B.most(v), w = clamp(this.turn * lerp(2.1, 1.75, clamp((v - 6) / 9, 0, 1)), -m, m) * dt;
    if (B.side) { R.yaw += wrap(P.facing + B.out * 0.5 - R.yaw) * Math.min(1, dt * 6); this.go = go; return go; }   // (in a skid the bike turns itself: bike-moves.js)
    P.facing += w; R.yaw += w; const d = wrap(R.yaw - P.facing);
    if (go > 0 || v > 0.5) P.facing += clamp(d * 4.5, -Math.min(2.6, m), Math.min(2.6, m)) * dt;
    else if (Math.abs(d) > 2) R.yaw = P.facing + Math.sign(d) * 2;   // (as far as a neck turns)
    this.go = go; return go;
  }

  // ------------------------------------------------------------------ the wheel and the pinch
  // zooming in at the closest the ordinary camera comes: a little further goes over the bars
  zoomIn(input, P) {
    const R = this.rig; if (!P.riding || P.boarding || R.targetDist > 5.81 || input.zoom >= 0) return false;
    if (this.hold <= 0) this.acc -= input.zoom;
    if (this.acc > 2.5) this.set(true, false, true);
    return true;
  }

  // ------------------------------------------------------------------ the camera (camera.js calls this each frame)
  take(dt, input, P) {
    this.hold -= dt; if (!input.zoom) this.acc = Math.max(0, this.acc - dt * 1.5);
    if (P.riding && !P.boarding && input.wasPressed('KeyC')) this.toggle();
    if (this.on && (!P.riding || P.boarding)) this.leave(false);
    if (!this.on && this.want && P.riding && !P.boarding) this.enter(false);
    if (!this.on) return false;
    if (input.zoom > 0 && this.hold <= 0) { this.acc += input.zoom; if (this.acc > 1.5) { this.set(false, false, true); if (this.g.travel) this.g.travel.learn('view'); return false; } }
    const R = this.rig, c = R.cam, s = 0.0024 * input.sens;
    R.yaw += input.look.dx * s; R.pitch = clamp(R.pitch + input.look.dy * s * (input.invert ? -1 : 1), -0.6, lerp(0.45, 0.3, this.glance || 0));
    this.pose(dt, P);
    const portrait = innerHeight > innerWidth, fov = this.fov(portrait);
    this.e.set(-(R.pitch + this.V.down + this.nod), -R.yaw, this.roll); this.q.setFromEuler(this.e);
    let k = 1;
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / 0.4); k = ss(0, 1, this.t); }
    if (k < 1) { const f = this.from; c.position.copy(f.p).add(P.obj.position).lerp(this.eye, k); c.quaternion.copy(f.q).slerp(this.q, k); } else { c.position.copy(this.eye); c.quaternion.copy(this.q); }
    const F = k < 1 ? lerp(this.from.fov, fov, k) : fov; if (Math.abs(c.fov - F) > 0.01) { c.fov = F; c.updateProjectionMatrix(); }
    // (people walk past close by: no further out than an arm's length off)
    if (R.maxDist) R.setNear(R.near0); else { (R._nearAt || (R._nearAt = V3())).copy(c.position); R.setNear(Math.min(R.clearance(c.position.x, c.position.y, c.position.z) * 0.45, 0.35)); }
    R.hasHead = false; R.fovKick = 0;
    this.meter(dt, P);
    return true;
  }
  fov(portrait) { const v = this.V; return portrait ? v.portrait.fov : v.fov + v.fovFast * this.fovK; }
  // back to the ordinary camera: from the eyes to where it is now
  ease(dt, P) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / 0.45); const k = ss(0, 1, this.t), c = this.rig.cam, f = this.from;
    if (P.riding) this.eyeAt(P);
    _a.copy(f.p).add(P.obj.position); c.position.lerpVectors(_a, _b.copy(c.position), k); c.quaternion.copy(_q.copy(f.q).slerp(c.quaternion, k));
    c.fov = lerp(f.fov, c.fov, k); c.updateProjectionMatrix(); this.rig.setNear(this.rig.near0);
  }

  // ------------------------------------------------------------------ the rider (after player.js sat them on the bike)
  eyeAt(P) {
    const v = this.V, up = innerHeight > innerWidth ? v.portrait : null, st = P.standK || 0;
    P.obj.updateWorldMatrix(true, false); P.leanG.updateMatrix(); P.leanG.matrixWorld.multiplyMatrices(P.obj.matrixWorld, P.leanG.matrix);
    // (looking to the side, the head comes up out of the shoulders)
    const side = this.glance = ss(0.5, 1.3, Math.abs(wrap(this.rig.yaw - P.facing)));
    return this.eye.set(v.eye[0] + (this.sway || 0), v.eye[1] + 0.03 * st + 0.15 * side + (up ? up.up : 0) + (this.lift || 0), v.eye[2] + 0.04 * st - (up ? up.back : 0)).applyMatrix4(P.leanG.matrixWorld);
  }
  pose(dt, P) {
    const v = P.speed, eff = clamp((this.go || 0) * v / 6, 0, 1), st = P.standK || 0, c = (P.ridePhase || 0) * 0.5, lean = clamp(P.leaner.a, -0.6, 0.6);
    this.bob += (eff - this.bob) * Math.min(1, dt * 3);
    // the body rocks from pedal to pedal, more when standing on them; the bike leans a little the other way
    const rock = Math.sin(c) * this.bob;
    P.leanG.rotation.z = lean * 0.5 + rock * (0.006 + 0.03 * st);
    // what the wheels run over comes up through the bars: a tremble on lawns, hardly any on a street
    if ((this.kindT -= dt) < 0) { this.kindT = 0.25; const s = this.g.surface; this.roughT = s && s.kind(P.pos.x, P.pos.z) === 'grass' ? 1 : 0.16; }
    this.rough += (this.roughT * clamp(v / 9, 0, 1) - this.rough) * Math.min(1, dt * 6);
    const T = P.t, sh = this.rough * 0.0032 * (Math.sin(T * 61) * 0.6 + Math.sin(T * 43 + 1) * 0.5);
    this.sway = rock * (0.006 + 0.012 * st); this.lift = Math.cos(2 * c) * 0.0035 * this.bob + sh;
    this.nod = Math.cos(2 * c + 0.6) * 0.0022 * this.bob + sh * 0.5 + 0.035 * st;
    this.fovK += (ss(4, 15, v) - this.fovK) * Math.min(1, dt * 2.5);
    const back = Math.cos(wrap(this.rig.yaw - P.facing));
    this.roll = -P.leanG.rotation.z * 0.55 * back - rock * 0.004;
    this.eyeAt(P);
    // the bars turn with the front wheel (a little more than it does, or it would not be seen at speed)
    const turn = -clamp(P.leaner.steer * 1.25 + this.turn * 0.03, -0.42, 0.42);
    this.barQ.setFromAxisAngle(STEER.up, turn); this.cockpit.group.quaternion.copy(this.barQ);
    this.arms(P);
  }
  arms(P) {
    const ch = P.char, V = this.V;
    ch.head.rotation.set(0, 0, 0);
    const rig = ch.rig, d = rig && rig.d, B = this.barQ, A = STEER.at;
    if (!d) { ch.chest.rotation.set(0.1, 0, 0); for (const a of ch.arms) reach(ch, a, a.s * 0.285, 1.025, 0.4); return; }
    const H = handData(d), fix = this.fix || (this.fix = []); fix.length = d.nb; fix.fill(null); rig.fix = fix;
    const inv = _q3.copy(ch.root.quaternion).invert(), put = (b, q) => { (this.pool || (this.pool = new Map())).has(b) || this.pool.set(b, new THREE.Quaternion()); fix[b] = this.pool.get(b).copy(inv).multiply(q); };
    const G = V3(), f = V3(), up = V3(), a = V3(), M = V3(), W = V3(), R = new THREE.Quaternion(), Q = new THREE.Quaternion(), J = V3(), D = V3(), t = V3();
    const dirs = (s) => {
      const sg = s ? 1 : -1;
      // the grip and the hand's own directions: a outward along the grip, f along the back of the hand, up off it
      a.set(sg, 0.03, -0.08).normalize().applyQuaternion(B);
      f.set(-sg * 0.06, -Math.sin(V.hand), Math.cos(V.hand)).applyQuaternion(B); f.addScaledVector(a, -f.dot(a)).normalize();
      up.crossVectors(f, a).multiplyScalar(sg);
      G.set(sg * GRIP.x, GRIP.y, GRIP.z).sub(A).applyQuaternion(B).add(A);
      // the knuckles over the grip, the wrist behind them
      M.copy(G).addScaledVector(up, GRIP.r + V.over).addScaledVector(f, -V.behind); W.copy(M).addScaledVector(f, -H[s].len);
    };
    // The back leans as far as it takes for these arms to reach the bars with a bend left in them (short arms, long
    // arms, up on the pedals), and the shoulders come round with the bars.
    const w0 = V3(), w1 = V3(), yaw = 2 * Math.atan2(B.y, B.w) * 0.55, C = ch.chest, base = V3().copy(C.position).applyQuaternion(ch.hips.quaternion).add(ch.hips.position); dirs(0); w0.copy(W); dirs(1); w1.copy(W);
    const far = (c) => { C.rotation.set(c, yaw, 0); let sum = 0, max = 0; for (let s = 0; s < 2; s++) { const l = t.copy(ch.arms[s].sh.position).applyQuaternion(C.quaternion).applyQuaternion(ch.hips.quaternion).add(base).applyQuaternion(ch.root.quaternion).add(ch.root.position).distanceTo(s ? w1 : w0) / (d.rig.upper[s] + d.rig.fore[s]); sum += l / 2; max = Math.max(max, l); } return Math.max(sum / V.bend, max / 0.965); };
    let lo = -0.6, hi = 0.9; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (far(m) > 1) lo = m; else hi = m; } far(this.leanB = hi);
    for (let s = 0; s < 2; s++) {
      const h = H[s]; dirs(s); turnTo(h.f, h.a, f, a, R);
      reach(ch, ch.arms[s], W.x, W.y, W.z, V.elbow);
      put(h.h, Q.copy(R).multiply(d.WQ[h.h]));
      // how far the hand is turned against the forearm: its twist bones share that out (limbsFirst)
      const F = _q.copy(ch.root.quaternion).multiply(ch.hips.quaternion).multiply(ch.chest.quaternion).multiply(ch.arms[s].sh.quaternion).multiply(ch.arms[s].el.quaternion);
      const D2 = _q2.copy(F).invert().multiply(Q).multiply(R.copy(h.neutral).invert()); const l = Math.hypot(D2.y, D2.w) || 1;
      let tw = 2 * Math.atan2(D2.y / l, D2.w / l); tw = wrap(tw);
      if (this.twist && this.rigShown === rig) { const N = d.N[d.ix.fa[s]]; TWIST.forEach((k, i) => this.twist[s * 2 + i].quaternion.copy(N).invert().multiply(_q.setFromAxisAngle(UPY, tw * k)).multiply(N)); }
      turnTo(h.f, h.a, f, a, R);
      // each finger in the plane across the grip: over the top, down the front and back underneath
      for (const n of h.fingers) {
        J.copy(n.off).applyQuaternion(R).add(W); let u = t.copy(J).sub(G).dot(f), w = t.dot(up); const rho = GRIP.r + n.t;
        for (let i = 0; i < 3; i++) {
          const L = n.l[i], r0 = Math.hypot(u, w), th = Math.atan2(w, u), c = clamp((r0 * r0 + rho * rho - L * L) / (2 * r0 * rho), -1, 1), t1 = th - Math.acos(c);
          const u1 = Math.cos(t1) * rho, w1 = Math.sin(t1) * rho; D.copy(f).multiplyScalar(u1 - u).addScaledVector(up, w1 - w).normalize();
          turnTo(n.dir[i], h.a, D, a, Q); put(n.j[i], Q.multiply(d.WQ[n.j[i]])); u = u1; w = w1;
        }
      }
      // the thumb goes round the other way, under the bar
      const T = h.thumb, way = this.thumb || THUMB;
      for (let i = 0; i < 3; i++) { D.copy(f).multiplyScalar(way[i][0]).addScaledVector(a, -way[i][1]).addScaledVector(up, way[i][2]).normalize(); t.copy(T.dir[i]).applyQuaternion(R); Q.setFromUnitVectors(t, D).multiply(R); put(T.j[i], Q.multiply(d.WQ[T.j[i]])); }
    }
  }

  // ------------------------------------------------------------------ the speed computer
  meter(dt, P) {
    const v = P.vNow === undefined ? P.speed : Math.min(P.vNow, P.speed + 1), mph = v < 0.15 ? 0 : v * MPH; this.miles += v * dt / 1609.34; this.top = Math.max(this.top, mph);
    const NL = this.g.nightLight;
    this.cockpit.screen.emissiveIntensity = lerp(1.15, 0.5, clamp(U.uNight.value, 0, 1));
    this.cockpit.draw({ mph, top: this.top, miles: this.miles, clock: this.g.env.timeLabel(), facing: P.facing, light: NL && NL.on });
    this.cockpit.update(dt);
  }
  bell() { if (this.on && this.cockpit) this.cockpit.ring(); }

  // ------------------------------------------------------------------ what is drawn (main.js, just before the picture)
  // The rider's own view of themselves only while the camera is at their eyes; anywhere else (a scripted shot, the menu's
  // dressing room, on the way in and out) they are whole.
  settle() {
    const P = this.g.player, near = (this.on || this.t < 1) && P.riding && P.obj.visible && this.rig.cam.position.distanceTo(this.eye) < 0.7;
    if (near !== this.shown || (near && this.rigShown !== P.char.rig)) { if (this.shown) this.show(false); if (near) { this.show(true); this.arms(P); } }
    if (!this.on && P.char.rig && P.char.rig.fix) P.char.rig.fix = null;
    if (this.shown) for (const c of this.live) follow(c);
  }
  show(on) {
    const P = this.g.player, bike = P.bike, ck = this.cockpit; if (!ck) return;
    this.shown = on; ck.group.visible = on;
    if (on) {
      const undo = this.undo = [], live = this.live = new Set(), swap = (o) => { const m = o.material, n = Array.isArray(m) ? [nearMat(m[0], true), ...m.slice(1)] : nearMat(m); o.material = n; live.add(Array.isArray(n) ? n[0] : n); undo.push(() => { o.material = m; }); };
      bike.traverse(o => { if (o.isMesh && !inside(o, ck.group)) swap(o); });
      for (const { mesh, start } of bike.userData.bars || []) { mesh.geometry.setDrawRange(0, start); undo.push(() => mesh.geometry.setDrawRange(0, Infinity)); }
      const rig = this.rigShown = P.char.rig;
      const ghost = (o) => { const b = o.onBeforeRender, a = o.onAfterRender; o.onBeforeRender = NOTHING.b; o.onAfterRender = NOTHING.a; undo.push(() => { o.onBeforeRender = b; o.onAfterRender = a; }); };
      if (rig) {
        const m = rig.mesh, g0 = m.geometry, g1 = limbsFirst(rig.d); m.geometry = g1; swap(m); undo.push(() => { m.geometry = g0; });
        // (the skeleton with the twist bones: a skeleton of its own, over the same bones)
        const sk = m.skeleton, tb = this.twist = [], inv = []; for (let s = 0; s < 2; s++) for (let i = 0; i < TWIST.length; i++) { const b = new THREE.Bone(), f = rig.d.ix.fa[s]; rig.bones[f].add(b); tb.push(b); inv.push(rig.d.inv[f]); }
        const k = m.skeleton = new THREE.Skeleton([...sk.bones, ...tb], [...sk.boneInverses, ...inv]);
        undo.push(() => { m.skeleton = sk; tb.forEach(b => b.removeFromParent()); this.twist = null; k.dispose(); });
        m.onBeforeRender = () => g1.setDrawRange(0, this.glance > 0.12 ? g1.userData.caps : g1.userData.shown); m.onAfterRender = () => g1.setDrawRange(0, Infinity);
        undo.push(() => { delete m.onBeforeRender; delete m.onAfterRender; g1.setDrawRange(0, Infinity); });
      }
      // hats, the clip-on light and the like (on a stylised figure the head and chest too)
      for (const top of [P.char.head, P.char.chest]) top.traverse(o => { if (o.isMesh && !P.char.arms.some(a => inside(o, a.sh))) { if (o.material.isMeshBasicMaterial) { const v = o.visible; o.visible = false; undo.push(() => { o.visible = v; }); } else if (o.onBeforeRender !== NOTHING.b) ghost(o); } });
    } else { for (const f of this.undo || []) f(); this.undo = null; this.rigShown = null; }
  }
}
const UPY = V3(0, 1, 0), inside = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
const THUMB = [[0.62, 0.66, -0.3], [0.62, 0.35, -0.7], [0.93, 0.1, -0.2]];   // (along the hand, inward, off its back) for its three bones
