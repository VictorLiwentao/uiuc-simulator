// Captain Ducky, commander of the Boneyard fleet: a paper admiral's hat, a rubber ring, a telescope and no sense of humor. Your duck
// races three others down the creek by the Engineering Quad while you run along the north bank; the hand (or E) throws a wave that
// pushes it away from you: from behind it is a shove along, from beside it gets it off the bank and out of an eddy.
// (Who goes how fast, and the eddies: Regatta in folk2-rules.js; where the water runs: creek.js.)
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { creekChannel } from '../creek.js';
import { say as K } from '../input.js';
import { Folk, Sewn, lathe, tube, painted, paintedMat, mutter, trouble, quitBtn, hush, sound, hear, wrap, clamp, sm, UI_FONT } from './folk2-npc.js';
import { glow } from './ghost.js';
import { U } from '../env.js';
import { Regatta, RACE, RIVALS, EDDIES } from './folk2-rules.js';

const HOME = { x: -35.4, z: -446.2, yaw: 0.9 }, START = 98, BANK = 1.7, NEAR = 130, SIZE = 1.75;   // (START: where along the creek the line is; BANK: how far from the edge she runs)
const YELLOW = '#ffd21f', ORANGE = '#ff5f05', NAVY = '#13294b', CREAM = '#f4ead8', GOLD = '#ffd06a';
const PLACE = ['', '1st', '2nd', '3rd', '4th'];

// ---------------------------------------------------------------- the creek as a line you can ask for places on
class Water {
  constructor(world) { const C = creekChannel(world); this.p = C.pts; this.y = -C.depth + 0.02; }
  // s metres from the start line, u across (-1 .. 1; 1 is the north edge); out: x, y, z, and the way it flows (tx, tz)
  at(s, u, out) {
    const P = this.p, i = clamp(START + s, 0, P.length - 1.001), a = P[Math.floor(i)], b = P[Math.floor(i) + 1], k = i - Math.floor(i), L = (n) => a[n] + (b[n] - a[n]) * k, w = u > 0 ? L('wl') : L('wr');
    out.tx = L('tx'); out.tz = L('tz'); out.x = L('x') + out.tz * u * (w - 0.35); out.z = L('z') - out.tx * u * (w - 0.35); out.y = this.y; return out;
  }
  // where on the north bank: off metres from the edge of the cut
  bank(s, off) { const P = this.p, a = P[clamp(Math.round(START + s), 0, P.length - 1)]; return [a.x + a.tz * (a.ol + off), a.z - a.tx * (a.ol + off)]; }
  along(x, z) { let b = 0, bd = 1e9; const P = this.p; for (let i = START - 8; i < START + RACE.len + 10 && i < P.length; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } const q = P[b]; return b - START + (x - q.x) * q.tx + (z - q.z) * q.tz; }
}

// ---------------------------------------------------------------- how she looks
let NEWS = null;
const news = () => NEWS || (NEWS = paintedMat(painted(512, 256, (c, w, h) => {
  c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a2c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 50px Georgia, serif'; c.fillText('THE DAILY DUCK', w / 2, h - 34, w - 30); c.fillRect(20, h - 66, w - 40, 3);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 17; i++) { c.fillStyle = `rgba(40,40,44,${0.32 + ((i * 7 + k * 3) % 5) * 0.06})`; c.fillRect(22 + k * 80, h - 82 - i * 10, 66 - ((i * 13 + k * 5) % 4) * 9, 4); } c.fillStyle = '#8d8a80'; c.fillRect(182, h - 190, 146, 92); c.fillStyle = '#d8d3c4'; c.beginPath(); c.arc(255, h - 138, 26, 0, 7); c.arc(282, h - 158, 15, 0, 7); c.fill();
}), { side: THREE.DoubleSide, roughness: 0.95 }));
// a folded paper boat of a hat: two faces leaning together, w wide, h high
function paperHat(w, h, d) {
  const g = new THREE.BufferGeometry(), P = [], uv = [], q = (...v) => { for (const [x, y, z, a, b] of v) { P.push(x, y, z); uv.push(side < 0 ? 1 - a : a, b); } }; let side = 1;
  for (const s of [1, -1]) { side = s;   // the tall face, then the turned-up brim outside it
    const A = [-w * 0.36, 0, s * d, 0.12, 0.1], B = [w * 0.36, 0, s * d, 0.88, 0.1], C = [0, h, 0, 0.5, 1]; s > 0 ? q(A, B, C) : q(B, A, C);
    const L = [-w / 2, h * 0.3, s * 0.006, 0, 0.42], R = [w / 2, h * 0.3, s * 0.006, 1, 0.42], a = [-w * 0.4, -0.012, s * (d + 0.008), 0.08, 0], b = [w * 0.4, -0.012, s * (d + 0.008), 0.92, 0], l = [-w * 0.27, h * 0.36, s * (d * 0.62 + 0.012), 0.2, 0.42], r = [w * 0.27, h * 0.36, s * (d * 0.62 + 0.012), 0.8, 0.42];
    const T = [[a, b, r], [a, r, l], [a, l, L], [b, R, r]]; for (const t of T) s > 0 ? q(...t) : q(t[1], t[0], t[2]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const eyes = (s, x, y, z, r) => { for (const k of [-1, 1]) { s.add('gloss', '#ffffff', new THREE.SphereGeometry(r, 12, 10), k * x, y, z); s.add('gloss', '#101014', new THREE.SphereGeometry(r * 0.62, 10, 8), k * x * 1.14, y + r * 0.05, z + r * 0.58); } };
function dress(ch, T, me) {
  // the hat, the coat's gold, a chest full of medals (bottle caps, mostly)
  const hat = new THREE.Mesh(paperHat(0.5, 0.235, 0.118), news()); hat.castShadow = hat.receiveShadow = true; hat.position.set(0, 0.148, -0.006); hat.rotation.x = -0.07; ch.head.add(hat);
  const pin = new Sewn().add('cloth', ORANGE, new THREE.CylinderGeometry(0.036, 0.036, 0.012, 18).rotateX(Math.PI / 2), 0, 0.235, 0.104, -0.35).add('gloss', CREAM, new THREE.CylinderGeometry(0.018, 0.018, 0.016, 14).rotateX(Math.PI / 2), 0, 0.235, 0.106, -0.35); pin.into(ch.head);
  const s = new Sewn(); for (let i = 0; i < 4; i++) for (const x of [-0.055, 0.055]) s.add('shiny', GOLD, new THREE.SphereGeometry(0.0125, 10, 8), x, 0.17 - i * 0.062, 0.112 + Math.min(i, 2) * 0.011, 0, 0, 0, [1, 1, 0.6]);
  for (const x of [-1, 1]) { s.add('gloss', GOLD, new THREE.CylinderGeometry(0.056, 0.064, 0.018, 18), x * 0.158, 0.258, -0.055, 0, 0, -x * 0.3, [1.15, 1, 1]); for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; s.add('gloss', '#e8b040', new THREE.CylinderGeometry(0.007, 0.0045, 0.058, 5), x * (0.163 + Math.cos(a) * 0.062), 0.219 - Math.cos(a) * 0.018, -0.055 + Math.sin(a) * 0.056); } }
  ['#d43a2a', '#2c6fb8', '#3f9a4a', '#ff8a1f'].forEach((c, i) => { const x = 0.092 + (i % 2) * 0.034, y = 0.155 - Math.floor(i / 2) * 0.062; s.add('cloth', c, new THREE.BoxGeometry(0.018, 0.03, 0.004), x, y, 0.112 + (i > 1 ? 0.012 : 0), -0.1, 0.5); s.add('shiny', i % 2 ? '#d9dde2' : GOLD, new THREE.CylinderGeometry(0.0145, 0.0145, 0.005, 12).rotateX(Math.PI / 2), x, y - 0.024, 0.117 + (i > 1 ? 0.012 : 0), -0.1, 0.5); }); s.into(ch.chest);
  // the ring: her flagship
  const r = me.ring3 = new THREE.Group(), d = new Sewn(); ch.hips.add(r); r.position.set(0, 0.1, 0.005); r.rotation.x = 0.06;
  d.add('gloss', YELLOW, new THREE.TorusGeometry(0.262, 0.088, 16, 44).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, [1, 0.95, 1]); d.add('gloss', YELLOW, lathe([[0.085, 0], [0.066, 0.07], [0.062, 0.12], [0.075, 0.15]], 20), 0, 0.03, 0.31, 0.12); d.add('gloss', YELLOW, new THREE.SphereGeometry(0.098, 22, 16), 0, 0.235, 0.345); d.add('gloss', YELLOW, new THREE.ConeGeometry(0.075, 0.17, 14), 0, 0.075, -0.35, -0.75, 0, 0, [1.2, 1, 0.55]);
  d.add('gloss', '#ff7a1a', new THREE.SphereGeometry(0.05, 14, 10), 0, 0.222, 0.445, 0, 0, 0, [1.05, 0.34, 1]); eyes(d, 0.05, 0.27, 0.415, 0.024); for (const x of [-1, 1]) d.add('gloss', '#f2bd10', new THREE.SphereGeometry(0.09, 16, 12), x * 0.325, 0.03, -0.02, 0, 0, x * 0.3, [0.36, 0.62, 1.15]); d.into(r);
  // rubber boots
  for (const L of ch.legs) { new Sewn().add('gloss', YELLOW, lathe([[0.066, -0.41], [0.062, -0.36], [0.07, -0.25], [0.079, -0.13], [0.085, -0.125], [0.085, -0.108], [0.076, -0.106]], 20), 0, 0, -0.012).into(L.knee); new Sewn().add('gloss', YELLOW, new THREE.SphereGeometry(0.064, 18, 12), 0, -0.032, 0.07, 0, 0, 0, [0.92, 0.82, 1.75]).add('cloth', '#33343a', new THREE.BoxGeometry(0.112, 0.022, 0.262), 0, -0.085, 0.058).into(L.foot); }
  // the telescope
  if (!me.scope) { me.scope = new THREE.Group(); new Sewn().add('shiny', '#e2a94a', new THREE.CylinderGeometry(0.027, 0.027, 0.15, 16).rotateX(Math.PI / 2), 0, 0, 0.3).add('cloth', '#5a2d14', new THREE.CylinderGeometry(0.0225, 0.0225, 0.14, 16).rotateX(Math.PI / 2), 0, 0, 0.17).add('shiny', '#e2a94a', new THREE.CylinderGeometry(0.0175, 0.0175, 0.12, 16).rotateX(Math.PI / 2), 0, 0, 0.05).add('shiny', '#fff0c8', new THREE.TorusGeometry(0.027, 0.005, 8, 20), 0, 0, 0.375).into(me.scope); me.obj.add(me.scope); }
  me.fleet = me.fleet || new Fleet(me);
}
const _a = new THREE.Vector3(), _w = {};
function after(me, ch, dt) {
  // the telescope: at her eye while she keeps watch, under her arm when she talks to you or runs
  const F = me.fleet, look = me.v < 0.1 && me.dist > 6 && !me.shout ? 1 : 0; me.eye = (me.eye ?? look) + clamp(look - (me.eye ?? look), -dt * 3, dt * 3); const k = sm(me.eye);
  ch.head.updateWorldMatrix(true, false); _a.set(0.032, 0.1, 0.115).applyMatrix4(ch.head.matrixWorld); me.obj.worldToLocal(_a); const ex = _a.x, ey = _a.y, ez = _a.z;
  const lx = 0.3, ly = 1.02, lz = 0.16; me.scope.position.set(lx + (ex - lx) * k, ly + (ey - ly) * k, lz + (ez - lz) * k); me.scope.rotation.set((1 - k) * 1.1, 0, 0);
  const s = 0.13; _a.set(0, 0, s).applyEuler(me.scope.rotation).add(me.scope.position); const P = me.obj.localToWorld(_a.clone()); ch.chest.updateWorldMatrix(true, false); P.applyMatrix4(F.inv.copy(ch.chest.matrixWorld).invert()); me.hand(1, P.x + 0.02, P.y - 0.03, P.z, [0.9, -0.8, 0]);
  if (k > 0.5) { ch.head.rotateY(0.02); me.hand(0, -0.05, 0.12 + 0.25 * (k - 0.5), 0.32, [0.9, -0.9, 0]); } if (me.shout > 0) { me.shout -= dt; me.hand(0, -0.2, 0.34 + Math.sin(me.t * 16) * 0.05, 0.3, [0.8, -0.6, -0.3]); }
}

// ---------------------------------------------------------------- the ducks and the line they cross
const DUCKS = [{ col: YELLOW }, { col: '#4aa3ff', hat: 'top' }, { col: '#ff8fc0', hat: 'soap' }, { col: '#7ad05a', hat: 'cap' }];
function duckling(o) {
  const G = new THREE.Group(), s = new Sewn(), c = o.col, dk = new THREE.Color(c).multiplyScalar(0.82).getStyle();
  s.add('gloss', c, new THREE.SphereGeometry(0.2, 24, 16), 0, 0.09, -0.02, 0, 0, 0, [1.02, 0.72, 1.38]); s.add('gloss', c, new THREE.ConeGeometry(0.12, 0.2, 16), 0, 0.2, -0.27, -0.85, 0, 0, [1.1, 1, 0.5]); s.add('gloss', c, new THREE.SphereGeometry(0.135, 22, 16), 0, 0.325, 0.14); s.add('gloss', c, new THREE.CylinderGeometry(0.1, 0.13, 0.12, 18), 0, 0.22, 0.12);
  s.add('gloss', '#ff7a1a', new THREE.SphereGeometry(0.066, 14, 10), 0, 0.305, 0.275, 0, 0, 0, [1.1, 0.36, 1]); eyes(s, 0.066, 0.365, 0.235, 0.031); for (const x of [-1, 1]) s.add('gloss', dk, new THREE.SphereGeometry(0.11, 14, 10), x * 0.19, 0.12, -0.04, 0, 0, x * 0.25, [0.32, 0.62, 1.2]);
  if (o.hat === 'top') s.add('cloth', '#1b1c22', new THREE.CylinderGeometry(0.115, 0.115, 0.012, 20), 0, 0.445, 0.13).add('cloth', '#1b1c22', new THREE.CylinderGeometry(0.08, 0.075, 0.13, 20), 0, 0.51, 0.13).add('cloth', '#d43a2a', new THREE.CylinderGeometry(0.0775, 0.0775, 0.025, 20), 0, 0.462, 0.13);
  if (o.hat === 'soap') for (const [x, y, z, r] of [[0, 0.46, 0.13, 0.06], [0.055, 0.445, 0.1, 0.045], [-0.05, 0.45, 0.16, 0.05], [0.01, 0.52, 0.12, 0.036], [0.05, 0.48, 0.17, 0.03], [-0.035, 0.5, 0.09, 0.03]]) s.add('gloss', '#ffffff', new THREE.SphereGeometry(r, 12, 9), x, y, z);
  if (o.hat === 'cap') s.add('cloth', NAVY, new THREE.SphereGeometry(0.115, 18, 9, 0, 7, 0, 1.4), 0, 0.385, 0.125).add('cloth', NAVY, new THREE.CylinderGeometry(0.09, 0.09, 0.01, 18, 1, false, -1.2, 2.4), 0, 0.41, 0.17).add('shiny', GOLD, new THREE.SphereGeometry(0.02, 10, 8), 0, 0.44, 0.225);
  s.into(G); if (!o.hat) { const h = new THREE.Mesh(paperHat(0.36, 0.17, 0.085), news()); h.position.set(0, 0.43, 0.125); h.rotation.x = -0.08; h.castShadow = true; G.add(h); }
  return G;
}
class Fleet {
  constructor(me) {
    this.me = me; const g = this.g = me.fun.g; this.w = new Water(g.world); this.inv = new THREE.Matrix4(); this.t = 0; const G = this.grp = new THREE.Group(); G.name = 'folk-ducks'; g.scene.add(G);
    this.d = DUCKS.map((o) => { const m = duckling(o); m.scale.setScalar(SIZE); G.add(m); return m; });
    // yours: a pennant to find it by
    const f = this.flag = new THREE.Group(); new Sewn().add('gloss', '#ffffff', new THREE.CylinderGeometry(0.012, 0.012, 1.25, 8), 0, 0.72, -0.2).add('gloss', ORANGE, new THREE.ConeGeometry(0.17, 0.5, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.08), 0.26, 1.2, -0.2).into(f); this.d[0].add(f);
    this.lamp = glow('#ffd27a', 1.7); this.lamp.position.set(0, 0.7, 0); this.lamp.visible = false; this.d[0].add(this.lamp);   // (and a light by night)
    // the two buoys and the line between them, at either end
    this.lines = [0, RACE.len].map((s, k) => { const a = new Sewn(), L = this.w.at(s, 1, {}), R = this.w.at(s, -1, {}), B = new THREE.Group(); for (const q of [L, R]) { a.add('gloss', k ? '#d43a2a' : ORANGE, new THREE.SphereGeometry(0.24, 18, 12), q.x, q.y + 0.08, q.z).add('gloss', CREAM, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), q.x, q.y + 0.6, q.z).add('gloss', k ? '#d43a2a' : ORANGE, new THREE.SphereGeometry(0.06, 12, 8), q.x, q.y + 1.07, q.z); }
      const n = 14; for (let i = 1; i < n; i++) { const u = i / n, sag = Math.sin(u * Math.PI) * 0.16; a.add('cloth', k ? (i % 2 ? '#141418' : '#f8f8f4') : (i % 2 ? ORANGE : CREAM), new THREE.PlaneGeometry(0.2, 0.26), L.x + (R.x - L.x) * u, L.y + 0.86 - sag, L.z + (R.z - L.z) * u, 0, Math.atan2(L.tx, L.tz), 0); } a.into(B); G.add(B); return B; });
    // the eddies: slow white curls on the water
    const tex = painted(128, 128, (c) => { c.strokeStyle = 'rgba(235,250,255,.85)'; c.lineCap = 'round'; for (let a = 0; a < 3; a++) { c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, r = 10 + u * 48, th = a * 2.094 + u * 4.2; c.lineWidth = 6 * (1 - u) + 1; const x = 64 + Math.cos(th) * r, y = 64 + Math.sin(th) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } });
    const em = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.ed = EDDIES.map(([s, , side]) => { const q = this.w.at(s, side * 0.62, {}), m = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28).rotateX(-Math.PI / 2), em); m.position.set(q.x, q.y + 0.035, q.z); m.rotation.y = 0; m.userData.k = -side; m.renderOrder = 2; G.add(m); return m; });
    // the wave, and the ring it leaves
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40, 1, -1.15, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e9f8ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.wave.renderOrder = 3; this.wave.visible = false; G.add(this.wave); this.wt = 9;
    this.wake = new THREE.InstancedMesh(new THREE.RingGeometry(0.82, 1, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dff2fb', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 16); this.wake.frustumCulled = false; this.wake.renderOrder = 2; G.add(this.wake); this.o = new THREE.Object3D();
    this.rest(); g.warmCompile && g.warmCompile(G).catch(() => {});
  }
  // moored by the start line, waiting
  rest() { this.race = null; this.flag.visible = false; }
  draw(dt, R) {
    this.t += dt; const t = this.t; let n = 0;
    this.d.forEach((m, i) => {
      const d = R ? R.ducks[i] : null, s = d ? d.s : -1.2 - i * 0.15, u = d ? d.u : 0.62 - i * 0.4, q = this.w.at(s, u, _w), b = Math.sin(t * 2.6 + i * 1.7) * 0.028, v = d ? d.vu : 0;
      m.position.set(q.x, q.y + b, q.z); const yaw = Math.atan2(q.tx + q.tz * v * 0.5, q.tz - q.tx * v * 0.5) + Math.sin(t * 1.3 + i * 2) * 0.14; m.rotation.set(Math.sin(t * 2.1 + i) * 0.05, m.userData.y = (m.userData.y ?? yaw) + wrap(yaw - (m.userData.y ?? yaw)) * Math.min(1, dt * 5), Math.sin(t * 1.9 + i * 3) * 0.08);
      for (let k = 0; k < 2; k++) { const p = (t * 0.55 + k * 0.5 + i * 0.23) % 1, o = this.o; o.position.set(q.x - q.tx * p * 0.5, q.y + 0.02 + k * 0.004, q.z - q.tz * p * 0.5); o.rotation.set(0, 0, 0); o.scale.setScalar((0.24 + p * 0.55) * SIZE); if (p > 0.92) o.scale.setScalar(0.001); o.updateMatrix(); this.wake.setMatrixAt(n++, o.matrix); }
    }); this.wake.count = n; this.wake.instanceMatrix.needsUpdate = true;
    for (const e of this.ed) e.rotation.y += dt * 0.9 * e.userData.k; if (this.flag.visible) this.flag.rotation.y = Math.sin(t * 3) * 0.25; const N = U.uNight.value; this.lamp.visible = this.flag.visible && N > 0.1; this.lamp.material.opacity = 0.6 * N;
    this.wt += dt; const w = this.wave, k = this.wt / 0.75; w.visible = k < 1; if (k < 1) { w.scale.setScalar(0.4 + 2.4 * sm(k)); w.material.opacity = 0.85 * (1 - k); }
  }
  // a wave between you and the duck, running at it
  splash(P, d) {
    const q = this.w.at(d.s, d.u, {}), dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz) || 1, x = q.x - dx / l * 0.75, z = q.z - dz / l * 0.75; this.wave.position.set(x, q.y + 0.05, z); this.wave.rotation.y = Math.atan2(dx, dz) - Math.PI / 2; this.wt = 0;
    const F = this.me.fun.fx, V = new THREE.Vector3(dx / l * 1.6, 2.6, dz / l * 1.6); for (let i = 0; i < 20; i++) F.emit('confetti', x + (Math.random() - 0.5) * 0.5, q.y + 0.1, z + (Math.random() - 0.5) * 0.5, { colors: ['#ffffff', '#cfeeff', '#9fd8f5'], size: 0.13, speed: 1.8, up: 1.1, vel: V, life: 0.9, grav: 9, drag: 0.2 });
  }
}
function live(me, dt, P, done) {
  const F = me.fleet; if (!F) return; const q = me.fun.quests, mine = q && q.active && q.active.def.giver === 'duck', on = me.dist < NEAR || mine; F.grp.visible = on; if (!on) { if (me.x !== me.home.x) me.goHome(); return; }
  if (mine) return; F.draw(dt, null); if (me.away && me.dist > 40) { me.away = false; me.goHome(); }
}

// ---------------------------------------------------------------- the request
const def = (Q) => {
  const fun = Q.fun, g = Q.g, me = () => Q.npcs.duck, H = fun.gameHud, W = () => me().fleet.w, out = {};
  const calm = () => { const X = g.rig.ext; if (X) { X.dist = X.pitch = 0; X.follow = 1; } };
  const cry = (st, t) => { const n = me(); if (st.cry > 0) return; st.cry = 3.4; n.shout = 1.1; mutter(g, n, t); };
  // everyone to the start line
  const line = (st) => {
    const n = me(), F = n.fleet; st.R = new Regatta(); st.phase = 'line'; st.n = 0; st.cry = 2; st.splashes = 0; F.flag.visible = true; n.goHome(); const pts = []; for (let s = 0; s <= RACE.len - 1; s += 4) pts.push(W().bank(s, BANK)); st.path = pts; fun.track();
  };
  const D = {
    title: 'The Boneyard Regatta', where: 'Boneyard Creek', reward: 80, brief: 'Push your duck down the creek ahead of three others.', timed: true,
    intro: ['Halt. You are standing on naval property. It is also a lawn.', 'Three ducks have entered today\'s regatta. A fourth has no crew. It is yellow. It is brave. It is yours.', 'Run along the bank and make waves BEHIND it. Do not swim. The Admiral swam, and now I am the Admiral.'],
    accept: 'To the start, sailor. Salute the duck. The DUCK.', remind: ['Waves! From behind! This is the whole of naval strategy.'],
    done: ['First. The fleet is proud. The fleet is not crying, that is creek.', 'I hereby name you Commodore of everything that floats. Mostly leaves.'],
    after: ['At ease, Commodore. Gerald wants a rematch. Gerald always wants a rematch.', 'I wrote to the Navy. They wrote back "please stop".'],
    fail: 'The regatta sailed without you. Captain Ducky has noted it in the log.',
    canStart: () => (fun.busy() ? 'You are busy. The sea does not wait, but I do, until five.' : !me().fleet ? 'Stand by. The fleet is not dry yet.' : true),
    begin(st) { st.away = 0; st.tries = 0; line(st); H.open(st, [quitBtn(Q)]); },
    splash(st) {
      const n = me(), P = g.player.pos, d = st.R.mine, q = W().at(d.s, d.u, out), far = Math.hypot(q.x - P.x, q.z - P.z), ds = W().along(P.x, P.z) - d.s; if (!st.R.splash(ds, far, 1)) return;
      st.splashes++; n.fleet.splash(P, d); sound.splash(fun.sfx, 1); sound.squeak(fun.sfx, 1 + Math.random() * 0.12); g.player.waveT = Math.max(g.player.waveT || 0, 0.5); st.good = ds < -1.5;
    },
    tick(st, dt) {
      const n = me(), F = n.fleet, R = st.R, P = g.player, d = R.mine, q = W().at(d.s, d.u, out), far = Math.hypot(q.x - P.pos.x, q.z - P.pos.z), why = trouble(fun, q.x, q.z, 90); st.cry -= dt; st.away = why ? st.away + dt : 0; if (st.away > 25) { Q.fail(); return; }
      if (st.phase === 'line') {
        F.draw(dt, R); const [bx, bz] = W().bank(-1, BANK), near = Math.hypot(P.pos.x - bx, P.pos.z - bz) < 13; H.set('', near ? 'Ducks, ready' : 'Go to the start line by Captain Ducky', K('<kbd>E</kbd> makes a wave. Stay a little behind your duck', 'Tap the hand to make a wave. Stay a little behind your duck'), true);
        if (near && !why) { st.wait = (st.wait || 0) + dt; if (st.wait > 1.1) { st.phase = 'race'; st.wait = 0; } } return;
      }
      if (st.phase === 'race') {
        if (why === 'inside') { F.draw(dt, R); return; } const t0 = R.t; R.step(dt); F.draw(dt, R);
        if (R.t < RACE.start) { const c = Math.ceil(RACE.start - R.t), was = Math.ceil(RACE.start - t0); if (c !== was || !t0) if (c <= 3) { fun.ui.countdown(String(c)); fun.sfx.beep(false); } }
        else if (t0 < RACE.start) { fun.ui.countdown('GO', true); fun.sfx.beep(true); for (let i = 0; i < 4; i++) sound.squeak(fun.sfx, 0.8 + i * 0.14, 0.05); n.walk(st.path, 1.7, {}); }
        // she keeps level with your duck
        const ns = W().along(n.x, n.z); n.pace = clamp(1.55 + (d.s + 1 - ns) * 0.35, 0.4, 4.5); n.lock = !!n.path;
        // the camera hangs back and looks between you and the duck, so that both are on the screen (a phone held upright sees little to the sides)
        const X = g.rig.ext || (g.rig.ext = {}), tall = innerHeight > innerWidth; X.dist = tall ? 3.6 : 2.2; X.pitch = 0.16; X.follow = 0.001;
        if (performance.now() - g.input.lastLook > 1200 && !P.boarding && far < 26) {
          const y = g.rig.yaw, D = g.rig.targetDist + X.dist, cx = P.pos.x - Math.sin(y) * D, cz = P.pos.z + Math.cos(y) * D, ad = Math.atan2(q.x - cx, cz - q.z), ap = Math.atan2(P.pos.x - cx, cz - P.pos.z), al = Math.atan2(q.tx, -q.tz);
          const want = al + clamp(wrap(ap + wrap(ad - ap) * (tall ? 0.68 : 0.55) - al), -1.05, 1.05); g.rig.yaw += wrap(want - y) * Math.min(1, dt * 1.6);
        }
        const pl = R.place(), ds = W().along(P.pos.x, P.pos.z) - d.s, run = R.t >= RACE.start; if (pl !== st.pl && run && R.t > RACE.start + 3) { if (st.pl && pl < st.pl) { fun.ui.callout(pl === 1 ? 'Into the lead!' : `Past ${RIVALS[R.ducks.slice(1).filter(o => o.s < d.s).sort((a, b) => b.s - a.s)[0].i - 1]}!`, '#ffd06a'); fun.sfx.ring(6 - pl); } } st.pl = pl;
        const stuck = d.u > 0.72; H.set(run ? `${PLACE[pl]}<span style="font-size:.5em;opacity:.8"> of 4</span>` : '', run ? `${Math.max(0, Math.round(RACE.len - d.s))} m to go` : '', !run ? K('<kbd>E</kbd> makes a wave. Stay a little behind your duck', 'Tap the hand to make a wave. Stay a little behind your duck') : far > RACE.reach ? 'Closer! Run along the bank' : ds > 1.5 ? 'You are ahead of it. Drop back and push' : stuck ? 'It is stuck by the bank. Push it out' : st.splashes < 3 ? 'Now! Make a wave behind it' : '', true);
        if (run) { if (stuck) cry(st, 'It is RUN AGROUND, sailor!'); else if (pl > 1 && far > RACE.reach) cry(st, 'The duck is THAT way!'); else if (pl === 1) cry(st, ['Magnificent!', 'Look at it FLOAT!', 'History! Wet history!'][st.splashes % 3]); else cry(st, ['Waves! Bigger waves!', 'Gerald is LAUGHING at us!', 'From behind! From behind!'][st.splashes % 3]); if (Math.random() < dt * 0.35) sound.squeak(fun.sfx, 0.8 + Math.random() * 0.5, 0.05 * hear(far, 40)); }
        if (R.over) { calm(); st.phase = 'end'; st.t = 0; st.won = R.won; H.set(PLACE[R.mine.done], R.won ? 'by a beak' : '', '', true); const f = W().at(RACE.len, 0, {}); if (R.won) { fun.sfx.crowd(3); fun.fx.confetti(f.x, f.y + 1.2, f.z, 110); fun.ui.callout('Victory!', '#ffd06a'); for (let i = 0; i < 5; i++) sound.squeak(fun.sfx, 1 + i * 0.12, 0.05); } else { fun.sfx.wrong(); fun.ui.callout(`${PLACE[R.mine.done]} place`, '#9fb0c8'); } }
        return;
      }
      if (st.phase === 'back') return;   // (the picture is dark: back to the start)
      // over the line: they drift on a little; she comes to you
      st.t += dt; if (st.t < 6) for (const o of R.ducks) o.s = Math.min(RACE.len + 5 - o.i * 0.6, o.s + dt * 0.9); F.draw(dt, R);
      if (st.t > 0.6 && !st.come) { st.come = true; const l = Math.hypot(P.pos.x - n.x, P.pos.z - n.z), k = Math.max(0, l - 1.9) / (l || 1); n.lock = true; n.walk([[n.x + (P.pos.x - n.x) * k, n.z + (P.pos.z - n.z) * k]], 5.5, {}); }
      if (st.t > 1 && (!n.path || st.t > 7) && st.t > 1.6 && !why && !st.asked) {
        st.asked = true; n.lock = false; if (n.path) n.halt(); if (st.won) { st.fin = true; Q.complete(n.dist > 14); return; }
        st.tries++; fun.dlg.open({ name: n.name, role: n.role, voice: n.voice, npc: n }, [{ text: st.tries > 1 ? 'Again we are not first. The duck looked at me. I looked away.' : `${PLACE[R.mine.done]}. The navy has no word for "${PLACE[R.mine.done]}". We go again. Waves from BEHIND it this time.`, choices: [
          { label: 'Again, Captain!', fn: () => { st.asked = st.come = false; st.phase = 'back'; g.spawns.travel({ x: HOME.x + 1.6, z: HOME.z - 1.2, yaw: 2.2 }, () => { if (Q.active && Q.active.st === st) line(st); }); } }, { label: 'Permission to leave', fn: () => Q.abandon() }] }]);
      }
    },
    prompt(st, P) { if (st.phase !== 'race' || st.R.t < RACE.start - 0.1 || st.R.mine.done) return null; const d = st.R.mine, q = W().at(d.s, d.u, out); return Math.hypot(q.x - P.x, q.z - P.z) < RACE.reach ? { d: -9, label: 'Push a wave at your duck', onInteract: () => D.splash(st) } : null; },
    objective(st) { const F = me().fleet; if (!F || !st.R || st.phase === 'line') return { label: 'The start line', x: HOME.x, z: HOME.z }; const q = W().at(st.R.mine.s, st.R.mine.u, {}); return { label: 'Keep up with your duck', x: q.x, z: q.z }; },
    cleanup(st) { H.close(st); calm(); const n = me(), F = n.fleet; n.lock = false; n.shout = 0; if (F) F.rest(); if (st.fin) { n.away = true; if (n.path) n.halt(); } else n.goHome(); },
  };
  return D;
};
export default {
  id: 'duck',
  cast: { name: 'Captain Ducky', role: 'Commander, Boneyard fleet', place: 'Boneyard Creek', ...HOME, voice: 6, markUp: 0.3, look: look(0, 0, 0, 0, 0, 1, false, { av: 'f12', body: 0, face: 0 }), dress, after, live, make: (fun, d) => new Folk(fun, d) },
  def,
};
