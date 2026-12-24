// The ground as you see it, underfoot: how far the top of what is drawn (lawn, path, paving, kerb, a low step) lies
// above the flat plane the game is played on, in a square around the player.
//
// Gameplay is flat. The road map (surface.js) knew the paths' few centimetres, but not the paving that the landmarks lay
// (two centimetres to two steps high, set in a hundred modules), and the crowd, its bikes and the parked bikes were put
// at 0: shoes and tyres sank in. So the ground is asked what it looks like: everything that lies low is drawn once from
// straight above into a small picture whose colour is the height, which is read back a few frames later, without
// waiting for the graphics card. It is made anew when the player has walked on some metres and when a landmark is
// finished; surface.js height() answers from it. Whatever stands there (a new plaza, a moved kerb) is found by itself.
//
// Heights are measured from the plane as terrain.js lifts it, so they go straight into an object's y.
import * as THREE from 'three';
import { TU } from './terrain.js';
import { RIBBON } from './layers.js';
import { Readback } from './readback.js';

const TEXEL = 0.125;              // metres
const LO = -0.3, HI = 0.34;       // the lowest and highest thing to stand on: from here up it is something to walk round
const STEP = 0.2;                 // what one steps up: next to something higher (a bench's foot, a planter's rim) one stays down
const MOVE = 0.19;                // made anew when the player is this share of the square away from its middle
const NO_FLOOR = new Set([4, 6]);  // (materials.js's kinds: glass, roof tiles)

const VS = /* glsl */`
#include <common>
uniform vec4 uWin; varying vec3 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0); float y = w.y;
  w = terrainLift(w); vP = w.xyz;
  // from above, x across and z up the picture; what is far too high or too low is cut off here
  gl_Position = vec4((w.xz - uWin.xy) * uWin.z, 1.0 - (y + 1.5) / 1.75, 1.0);
}`;
const FS = /* glsl */`
#include <common>
varying vec3 vP;
void main() {
  // (the height of the drawn triangle over the land's own height at this very spot: a long triangle's middle lies off it)
  float h = (vP.y - terrainWarp(vP.xz) - ${LO.toFixed(2)}) / ${(HI - LO).toFixed(2)};
  if (h < 0.0 || h > 1.0) discard;
  gl_FragDepth = 1.0 - h;                              // the highest wins
  float q = floor(h * 65534.0 + 0.5) + 1.0;            // 16 bits in two colours; 0: nothing drawn here
  gl_FragColor = vec4(floor(q / 256.0) / 255.0, mod(q, 256.0) / 255.0, 0.0, 1.0);
}`;

// the higher of two heights, either of which may be unknown (NaN)
const top = (a, b) => (a !== a ? b : b !== b ? a : a > b ? a : b);
// Asked some thousand times a frame, and a number handed to a function may be put on the heap: so for the crowd the
// questions and answers go through these. Q: x, z, and the height there. B: x, z, the way (x, z), half the stride's width,
// and the height for a body going there; the last: how far inside the square it is.
const Q = new Float64Array(3), B = new Float64Array(7), H = new Float64Array(5);

export class Footing {
  constructor(game) {
    this.q = Q;
    this.g = game; this.r = game.renderer; this.scene = game.scene;
    const low = game.quality.key === 'low';
    this.N = low ? 384 : 512; this.W = this.N * TEXEL; this.tris = low ? 120000 : 400000;   // (triangles drawn in one frame)
    this.ok = false; this.version = 0; this.x0 = this.z0 = 0; this.cx = this.cz = 1e9;       // the picture in use
    this.data = new Uint8Array(this.N * this.N * 4); this.next = null;
    this.rt = new THREE.WebGLRenderTarget(this.N, this.N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, stencilBuffer: false });
    this.uWin = { value: new THREE.Vector4() };
    this.mat = new THREE.ShaderMaterial({ uniforms: { ...TU, uWin: this.uWin }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, toneMapped: false });
    this.cam = new THREE.Camera(); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false;
    this.fake = new THREE.Scene(); this.fake.matrixAutoUpdate = false; this.fake.matrixWorldAutoUpdate = false; this.fake.overrideMaterial = this.mat;
    this.boxes = new WeakMap(); this.job = null; this.sync = null; this.pbo = null; this.waited = 0; this.t = 0; this.built = -1; this.street = null;
    this._v = new THREE.Vector3(); this._c = new THREE.Color(); this._m = new THREE.Matrix4();
    this._seat = (b) => { const ride = b.bake.clips.ride; for (const L of b.lods) if (L.n) this.seat(L.mesh.instanceMatrix.array, L.n, ride ? L.A.array : null, ride ? ride.row : 0); };
    this.stats = { made: 0, meshes: 0, tris: 0, frames: 0 };
    this.prime();
  }
  // its program, made now, behind the loading screen, with a triangle of no size
  prime() {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), m = new THREE.Mesh(g); m.frustumCulled = false;
    this.draw([m], 0, 1, true); g.dispose();
  }

  // ---------------------------------------------------------------- asking
  // The drawn ground's height at (x, z), or NaN where it is not known (outside the square, or nothing low is drawn there)
  at(x, z) { Q[0] = x; Q[1] = z; this.peek(); return Q[2]; }
  peek() {
    Q[2] = NaN; if (!this.ok) return;
    const N = this.N, u = (Q[0] - this.x0) / TEXEL - 0.5, v = (Q[1] - this.z0) / TEXEL - 0.5;
    if (!(u >= 0 && v >= 0 && u < N - 1 && v < N - 1)) return;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, D = this.data, o = (j * N + i) * 4, p = o + N * 4;
    let w = 0, s = 0, q;
    q = D[o] * 256 + D[o + 1]; if (q) { const k = (1 - fu) * (1 - fv); w += k; s += k * q; }
    q = D[o + 4] * 256 + D[o + 5]; if (q) { const k = fu * (1 - fv); w += k; s += k * q; }
    q = D[p] * 256 + D[p + 1]; if (q) { const k = (1 - fu) * fv; w += k; s += k * q; }
    q = D[p + 4] * 256 + D[p + 5]; if (q) { const k = fu * fv; w += k; s += k * q; }
    if (w > 0.01) Q[2] = LO + (s / w - 1) / 65534 * (HI - LO);
  }
  // The height for a body going along (fx, fz) with its feet w to each side: the higher of both sides, and up and down a
  // step on a ramp that starts before it and ends after, so nobody sinks in and nobody hops.
  walk(x, z, fx, fz, w = 0.1) { B[0] = x; B[1] = z; B[2] = fx; B[3] = fz; B[4] = w; this.pace(); return B[5]; }
  pace() {
    const x = B[0], z = B[1], fx = B[2], fz = B[3], w = B[4];
    Q[0] = x; Q[1] = z; this.peek(); const o = Q[2], up = o === o ? o + STEP : HI;
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) * 0.2; let h = i === 2 ? o : NaN;
      for (let s = w > 0 ? -1 : 1; s < 2; s += 2) { Q[0] = x + t * fx - s * w * fz; Q[1] = z + t * fz + s * w * fx; this.peek(); const q = Q[2]; if (q <= up && !(h >= q)) h = q; }
      H[i] = h;
    }
    const m = top(H[2], H[1]), n = top(H[2], H[3]); B[5] = (top(H[0], m) + top(m, H[3]) + top(n, H[4])) / 3;
  }
  // 1 well inside the square, 0 at its edge: a height from here eases into what it most likely is out there (settle)
  inside(x, z) { B[0] = x; B[1] = z; this.rim(); return B[6]; }
  rim() {
    const h = this.W / 2, dx = Math.abs(B[0] - this.x0 - h), dz = Math.abs(B[1] - this.z0 - h), d = this.ok ? (h - 1 - (dx > dz ? dx : dz)) / 5 : 0;
    B[6] = d <= 0 ? 0 : d >= 1 ? 1 : d;
  }

  // ---------------------------------------------------------------- everyone traffic.js moved this frame
  // It puts people, bikes, cars and buses on the flat plane; here they are set on the ground drawn under them, and those too
  // far off for the picture at the height of a path or a street. Called after it, before anything is drawn.
  settle() {
    const T = this.g.activities && this.g.activities.traffic; if (!this.ok || !T || this.g.indoors) return;
    if (T.crowd) T.crowd.banks.forEach(this._seat);
    const K = T.kinds, bike = K.bike.m, bus = K.bus.m, um = T.umb, C = K.car.batch, M = this._m;
    if (bike.count) this.seat(bike.instanceMatrix.array, bike.count, null, -1);
    if (um) for (let i = 0, e = um.instanceMatrix.array; i < um.count; i++) { const o = i * 16; B[0] = e[o + 12]; B[1] = e[o + 14]; B[2] = 0; B[3] = 1; this.tread(); e[o + 13] += B[5]; }
    for (let i = 0, e = bus.instanceMatrix.array; i < bus.count; i++) { this.track(e, i * 16, 5.4, 1.05); e[i * 16 + 13] = B[5]; }
    for (let i = 0; i < C.shown; i++) { C.bm.getMatrixAt(i, M); this.track(M.elements, 0, 2.2, 0.8); M.elements[13] = B[5]; C.bm.setMatrixAt(i, M); }
  }
  // n instance matrices in e; those with a row (rows: 4 numbers each, the first is the row of the moves they are drawn
  // with) from `ride` on sit on a bike (ride < 0: they are all bikes)
  seat(e, n, rows, ride) {
    for (let j = 0, o = 0; j < n; j++, o += 16) {
      const l = Math.sqrt(e[o + 8] * e[o + 8] + e[o + 10] * e[o + 10] + 1e-12); B[0] = e[o + 12]; B[1] = e[o + 14]; B[2] = e[o + 8] / l; B[3] = e[o + 10] / l;
      if (!(ride < 0 || (rows && rows[j * 4] >= ride))) { this.tread(); e[o + 13] = B[5]; continue; }
      e[o + 13] = 0; for (let s = -0.52; s < 1; s += 1.04) { B[0] = e[o + 12] + s * B[2]; B[1] = e[o + 14] + s * B[3]; this.tread(0.4); e[o + 13] += B[5] / 2; }   // (halfway between its wheels)
    }
  }
  // a walker's height (r: 1), or a tyre's (its ramp's length to a walker's), from B's place and way; beyond the picture a path's
  tread(r = 1) {
    this.rim(); if (B[6] > 0) { B[2] *= r; B[3] *= r; B[4] = r < 1 ? 0 : 0.1; this.pace(); B[2] /= r; B[3] /= r; }
    if (B[6] > 0 && B[5] === B[5]) B[5] = B[5] * B[6] + RIBBON.footway * (1 - B[6]); else B[5] = RIBBON.footway;
  }
  // a car's: the mean under both its sides (b out) all along it (a each way), so it rides over a crossing's few
  // centimetres without a jolt. Its matrix is in e from o on.
  track(e, o, a, b) {
    const x = e[o + 12], z = e[o + 14], fx = e[o + 8], fz = e[o + 10]; B[0] = x; B[1] = z; this.rim(); const k = B[6]; let h = 0, n = 0;
    if (k > 0) for (let i = -3; i <= 3; i++) for (let s = -1; s < 2; s += 2) { Q[0] = x + fx * a * i / 3 - fz * s * b; Q[1] = z + fz * a * i / 3 + fx * s * b; this.peek(); if (Q[2] === Q[2]) { h += Q[2]; n++; } }
    B[5] = n ? h / n * k + RIBBON.road * (1 - k) : RIBBON.road;
  }

  // ---------------------------------------------------------------- making the picture
  // Once a frame, before the scene is drawn. (x, z): the player.
  update(dt, x, z) {
    this.t -= dt;
    if (this.sync && !this.early) this.fetch();   // (early: main.js loop has asked at the start of the frame)
    const P = this.g.player, away = Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz));
    if (this.job) { const J = this.job; if (Math.max(Math.abs(x - J.x), Math.abs(z - J.z)) > this.W * 0.3) this.job = null; else { this.slice(); return; } }
    if (this.sync || this.away || this.g.indoors || this.t > 0 || P.pos.y > 12) return;
    const st = this.g.street, c = st && st.center;
    if (away < this.W * MOVE && c === this.street && this.count(this.cx, this.cz) === this.built) return;
    // a little ahead of someone moving fast
    const v = Math.min(this.W * 0.16, (P.speed || 0) * 0.6), px = x + Math.sin(P.facing) * v, pz = z - Math.cos(P.facing) * v;
    this.street = c; this.t = 0.4;
    this.job = { x: Math.round(px / TEXEL) * TEXEL, z: Math.round(pz / TEXEL) * TEXEL, list: null, i: 0 };
    this.built = this.count(this.job.x, this.job.z); this.job.list = this.gather(this.job.x, this.job.z); this.slice();
  }
  // how many landmarks reach into the square around (x, z): one more, and it is looked at anew
  count(x, z) { let n = 0; for (const o of this.scene.children) if (o.visible && o.name.startsWith('landmark:') && this.touches(o, x, z)) n++; return n; }
  touches(o, x, z) { const b = this.box(o), R = this.W / 2; return x + R > b[0] && x - R < b[1] && z + R > b[2] && z - R < b[3]; }
  // what may lie on the ground in the square around (x, z)
  gather(x, z) {
    const out = [], R = this.W / 2;
    for (const o of this.scene.children) {
      if (!o.visible) continue;
      if (o.name === 'ground') { o.updateWorldMatrix(false, true); if (o.isMesh) out.push(o); else this.see(o, x, z, R, out); }
      else if (o.name === 'areas' || o.name === 'courts') { o.updateWorldMatrix(false, false); out.push(o); }   // (the lawn's fine grid has only just followed the player: three.js works out where it is as it draws)
      else if (o.name === 'roads' || o.name === 'street') this.see(o, x, z, R, out);
      else if (o.name.startsWith('landmark:') && this.touches(o, x, z)) this.see(o, x, z, R, out);
    }
    return out;
  }
  see(o, x, z, R, out) {
    if (!o.visible) return;
    if (this.flat(o)) { const s = this.ball(o); if (Math.abs(s.x - x) < R + s.w && Math.abs(s.z - z) < R + s.w) out.push(o); }
    for (const k of o.children) this.see(k, x, z, R, out);
  }
  // can there be ground in this mesh: plain, solid ones only (instanced ones are things that stand on it; leaves and water
  // are no footing, but a cut-out that leans towards the camera is a pad or a grate laid on the ground)
  flat(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    return !m.transparent && !(m.alphaTest > 0 && !m.polygonOffset) && m.depthWrite !== false && !(m.userData && NO_FLOOR.has(m.userData.kind));
  }
  ball(o) {
    const g = o.geometry, s = this._s || (this._s = new THREE.Vector4()); if (g.boundingSphere === null) g.computeBoundingSphere();
    if (!g.boundingSphere || o.frustumCulled === false) return s.set(0, 0, 0, 1e9);
    const v = this._v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); return s.set(v.x, v.y, v.z, g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis());
  }
  // the square of map a landmark's meshes lie in (kept: they do not move)
  box(o) {
    let b = this.boxes.get(o); if (b) return b;
    b = [1e9, -1e9, 1e9, -1e9]; this.boxes.set(o, b);
    o.traverse((c) => { if (!this.flat(c)) return; const s = this.ball(c); b[0] = Math.min(b[0], s.x - s.w); b[1] = Math.max(b[1], s.x + s.w); b[2] = Math.min(b[2], s.z - s.w); b[3] = Math.max(b[3], s.z + s.w); });
    return b;
  }
  // the next part of the picture; the last one asks for it to be read back
  slice() {
    const J = this.job, first = J.i === 0; let n = J.i, left = this.tris;
    while (n < J.list.length && left > 0 && n - J.i < 90) { const g = J.list[n++].geometry; left -= Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3; }
    this.stats.tris += this.tris - left; this.stats.meshes += n - J.i; this.stats.frames++;
    const k = 2 / this.W; this.uWin.value.set(J.x, J.z, k, 0);
    this.cam.projectionMatrix.set(k, 0, 0, -J.x * k, 0, 0, k, -J.z * k, 0, -0.005, 0, 0.5, 0, 0, 0, 1);   // (the shader finds its own way: this is for leaving out what lies outside)
    try { this.draw(J.list, J.i, n, first, n >= J.list.length); } catch (e) { console.warn('footing: not drawn', e); this.job = null; this.t = 1e9; return; }
    J.i = n;
    if (n >= J.list.length) { this.next = J; this.job = null; this.waited = 0; }
  }
  draw(list, a, b, clear, read = false) {
    const r = this.r, kids = this.fake.children, prev = r.getRenderTarget(), auto = r.autoClear, held = [], al = r.getClearAlpha(); r.getClearColor(this._c);
    kids.length = 0; for (let i = a; i < b; i++) { const o = list[i]; kids.push(o); if (o.children.length) { held.push(o, o.children); o.children = []; } }   // (their own children are in the list themselves)
    r.autoClear = false; r.setRenderTarget(this.rt);
    try {
      if (clear) { r.setClearColor(0x000000, 0); r.clear(true, true, false); r.setClearColor(this._c, al); }
      r.render(this.fake, this.cam);
      if (read) this.ask();
    } finally { kids.length = 0; for (let i = 0; i < held.length; i += 2) held[i].children = held[i + 1]; r.setRenderTarget(prev); r.autoClear = auto; }
  }
  // read back into a buffer on the graphics card's side, and fetched once it says that is done
  ask() {
    if (this.early) {      // (the game running by itself: a worker does the waiting, readback.js)
      const J = this.job, p = (this.reader = this.reader || new Readback(this.r)).read(this.rt, this.N);
      if (p) { this.away = J; p.then((o) => { if (this.away !== J) return; this.away = null; if (o) this.take(J, o); else { this.cx = 1e9; this.t = 0; } }); return; }
    }
    const gl = this.r.getContext(), n = this.data.length;
    if (!this.pbo) { this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ); } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.readPixels(0, 0, this.N, this.N, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  fetch() {
    const gl = this.r.getContext();
    // (Chrome keeps a copy ready on this side once this says so, and only then; any other way the read waits for the card)
    const said = this.early && gl.getSyncParameter(this.sync, gl.SYNC_STATUS) === gl.SIGNALED; if (this.early && !said && ++this.waited < 40) return;
    const s = said ? gl.ALREADY_SIGNALED : gl.clientWaitSync(this.sync, 0, 0);
    if (s === gl.TIMEOUT_EXPIRED && ++this.waited < 12) return;   // (a dozen frames on it has long been done: a test's frames, run in one go, never hear so)
    gl.deleteSync(this.sync); this.sync = null;
    if (!this.next || s === gl.WAIT_FAILED) return;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.data); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const J = this.next; this.next = null; this.take(J, this.data);
  }
  // in use from now on
  take(J, data) {
    this.data = data; this.cx = J.x; this.cz = J.z; this.x0 = this.cx - this.W / 2; this.z0 = this.cz - this.W / 2;
    this.ok = true; this.version++; this.stats.made++;
  }
}

// ------------------------------------------------------------------ shoes
// A shoe's sole: where its middle is (x, y, z) and the way it points (x, z), written to out from o on. dims: how far the
// sole lies below the ankle and its middle ahead of it (player.js footDims).
export function sole(foot, dims, out, o) {
  foot.updateWorldMatrix(true, false); const e = foot.matrixWorld.elements, y = -dims.drop, z = dims.fwd;
  out[o] = e[4] * y + e[8] * z + e[12]; out[o + 1] = e[5] * y + e[9] * z + e[13]; out[o + 2] = e[6] * y + e[10] * z + e[14]; out[o + 3] = e[8]; out[o + 4] = e[10];
}
const HEEL = 0.11, _H = new THREE.Vector3(), _K = new THREE.Vector3(), _A = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _m = new THREE.Matrix4(), _qp = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _qk = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const turnOf = (o, q) => q.setFromRotationMatrix(_m.extractRotation(o.matrixWorld));
// Keep the shoes out of the ground: where a sole lies below the surface drawn under it (one foot on a path's raised edge,
// on a kerb, a toe over a step), that leg bends until it rests on top; the body stays where it is, so nobody bobs.
// Call it once the body is posed and stands where it is drawn. S: surface.js. Returns (in out) each foot's ground height.
export function plantFeet(char, dims, S, out) {
  for (let i = 0; i < 2; i++) {
    const g = char.legs[i], f = g.foot; f.updateWorldMatrix(true, false);
    const e = f.matrixWorld.elements; let need = 0, hi = -1e9;
    for (let k = -1; k <= 1; k += 2) {   // heel, ball
      const y = -dims.drop, z = dims.fwd + k * HEEL, px = e[4] * y + e[8] * z + e[12], py = e[5] * y + e[9] * z + e[13], pz = e[6] * y + e[10] * z + e[14];
      const h = S.height(px, pz); if (h - py > STEP) continue; if (h > hi) hi = h; if (h - py > need) need = h - py;
    }
    out[i] = hi > -1e9 ? hi : NaN;
    if (need > 0.006 && need < STEP) raise(char, g, need);
  }
  return out;
}
// lift an ankle by dy (metres) with the two bones above it; the shoe keeps its turn, the knee the side it bends to
function raise(char, g, dy) {
  _H.setFromMatrixPosition(g.hip.matrixWorld); _K.setFromMatrixPosition(g.knee.matrixWorld); _A.setFromMatrixPosition(g.foot.matrixWorld);
  const a = _H.distanceTo(_K), b = _K.distanceTo(_A); if (!(a > 0.05 && b > 0.05)) return;
  turnOf(g.hip.parent, _qp); turnOf(g.hip, _qh); turnOf(g.knee, _qk); turnOf(g.foot, _qf);
  _u.copy(_A); _u.y += dy; _u.sub(_H); const d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, _u.length())); _u.normalize();
  _n.copy(_K).sub(_H); _n.addScaledVector(_u, -_n.dot(_u));                // the way the knee points, square to hip-ankle
  if (_n.lengthSq() < 1e-4) { _n.setFromMatrixColumn(char.root.matrixWorld, 2); _n.addScaledVector(_u, -_n.dot(_u)); }
  _n.normalize();
  const c = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), s = Math.sqrt(1 - c * c);
  _a.copy(_K).sub(_H).normalize(); _b.copy(_u).multiplyScalar(c).addScaledVector(_n, s); _q1.setFromUnitVectors(_a, _b);   // the thigh's turn
  _a.copy(_A).sub(_K).normalize().applyQuaternion(_q1);
  _b.multiplyScalar(-a).addScaledVector(_u, d).normalize(); _q2.setFromUnitVectors(_a, _b).multiply(_q1);                   // the shin's
  _qh.premultiply(_q1); _qk.premultiply(_q2);
  g.hip.quaternion.copy(_qp.invert()).multiply(_qh); g.knee.quaternion.copy(_qh.invert()).multiply(_qk); g.foot.quaternion.copy(_qk.invert()).multiply(_qf);
}
