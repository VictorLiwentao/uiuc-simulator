// Kernel, attorney for the corn: a man in a cob from the knees up, a tie, and a briefcase. His client has stood on the Morrow
// Plots since 1876, and a whole library was once built under the ground so as not to shade it (that part is true). Today three
// party balloons shade it. The request: pop them. Each one throws you at the next; land on the client and he objects.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { Folk } from './person.js';
import { reach } from '../player.js';
import { say as K } from '../input.js';
import { fogify } from '../env.js';
import { G, whole, mat, picture, footlight, lantern, clamp, ease } from './craft.js';
import { BALLOONS, BALLOON_R, POP_UP, SPARE, pops } from './rules.js';

const AT = { x: 57.9, z: 290.5, yaw: -1.9 }, N = BALLOONS.length, SKY = ['#e2452f', '#2f6fd0', '#f0a51e'];
const CORN = [64.6, 266.6, 109.6, 339.4];   // the rows themselves: x0, z0, x1, z1
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Color();

// ---------------------------------------------------------------- the defendants
class Balloons {
  constructor(g) {
    this.g = g; const P = [[0.001, -1.0], [0.05, -1.03], [0.075, -1.09], [0.03, -1.03], [0.045, -0.99], [0.2, -0.93], [0.42, -0.79], [0.66, -0.53], [0.86, -0.2], [0.95, 0.14], [0.93, 0.42], [0.79, 0.7], [0.55, 0.89], [0.28, 0.985], [0.001, 1.01]], ge = G.lathe(P, 36), U = ge.attributes.uv, V = ge.attributes.position; for (let i = 0; i < U.count; i++) U.setY(i, (V.getY(i) + 1.1) / 2.11);
    const map = picture(1024, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2240'; c.textAlign = 'center'; for (const x of [0.25, 0.75]) { c.font = '900 47px "Trebuchet MS", sans-serif'; c.fillText('HAPPY', x * w, h * 0.41); c.fillText('BIRTHDAY', x * w, h * 0.51); c.font = '900 30px "Trebuchet MS", sans-serif'; c.fillText('★   ★   ★', x * w, h * 0.6); } });
    const B = this.b = new THREE.InstancedMesh(ge, fogify(new THREE.MeshPhysicalMaterial({ map, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.2 })), N); B.name = 'npc-balloons'; B.castShadow = true; B.frustumCulled = false; for (let i = 0; i < N; i++) B.setColorAt(i, _c.set(SKY[i]));
    const S = this.s = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 5, 1).translate(0, 0.5, 0), fogify(new THREE.MeshStandardMaterial({ color: '#f3efe4', roughness: 0.8 })), N); S.name = 'npc-strings'; S.frustumCulled = false;
    // each is tied to a present
    const gifts = []; BALLOONS.forEach(([x, , z], i) => { const y = this.y = (g.surface && g.surface.height(x, z)) || 0, a = i * 0.7, put = (q) => q.rotateY(a).translate(x, y, z), r = SKY[(i + 1) % 3]; gifts.push([put(G.box(0.46, 0.36, 0.46).translate(0, 0.18, 0)), ['#f4ead2', '#3c8f6a', '#d9d4ee'][i]], [put(G.box(0.5, 0.09, 0.5).translate(0, 0.39, 0)), ['#fbf5e4', '#4aa37b', '#e8e4f7'][i]], [put(G.box(0.51, 0.445, 0.075).translate(0, 0.222, 0)), r], [put(G.box(0.075, 0.446, 0.51).translate(0, 0.223, 0)), r]); for (const s of [-1, 1]) gifts.push([put(G.ring(0.075, 0.017, 18, 8).scale(1.25, 0.8, 1).rotateZ(s * 0.5).translate(s * 0.085, 0.49, 0)), r]); gifts.push([put(G.ball(0.035, 10).translate(0, 0.455, 0)), r]); });
    this.gifts = whole(gifts, mat('gloss'), 'npc-gifts'); this.gifts.receiveShadow = true;
    this.k = new Float32Array(N).fill(1); this.wait = new Float32Array(N); this.at = BALLOONS.map(([x, y, z]) => new THREE.Vector3(x, y, z)); this.t = 0; g.scene.add(B, S, this.gifts);
  }
  up(i) { return this.k[i] > 0.6; }
  update(dt) {
    const t = this.t += dt; for (let i = 0; i < N; i++) {
      if (this.wait[i] > 0) { this.wait[i] -= dt; this.k[i] = 0; } else if (this.k[i] < 1) this.k[i] = Math.min(1, this.k[i] + dt / 1.6);
      const [x, y, z] = BALLOONS[i], k = Math.max(1e-3, ease(this.k[i])), A = this.at[i].set(x + 0.22 * Math.sin(t * 0.7 + i * 2), this.y + y * (0.35 + 0.65 * k) + 0.12 * Math.sin(t * 1.1 + i), z + 0.22 * Math.cos(t * 0.6 + i * 1.7));
      this.b.setMatrixAt(i, _m.compose(A, _q.setFromEuler(_e.set(0.08 * Math.sin(t * 0.9 + i), i * 1.1 + 0.25 * Math.sin(t * 0.3 + i) - 1.57, 0.08 * Math.cos(t * 0.8 + i))), _s.setScalar(k * BALLOON_R / 0.95)));
      const y0 = this.y + 0.47, dx = A.x - x, dy = A.y - 1.06 * k - y0, dz = A.z - z, l = Math.hypot(dx, dy, dz) || 1; this.s.setMatrixAt(i, _m.compose(_p.set(x, y0, z), _q.setFromUnitVectors(_s.set(0, 1, 0), _d.set(dx / l, dy / l, dz / l)), _s.set(1, this.k[i] > 0 ? l : 1e-3, 1)));
    }
    this.b.instanceMatrix.needsUpdate = this.s.instanceMatrix.needsUpdate = true;
  }
}
// the shade on the client: the stalks behind a balloon go dull while it is up
class Shade {
  constructor(mesh) {
    this.m = mesh; const A = mesh.instanceMatrix.array; this.L = BALLOONS.map(([, , z], i) => { const cx = 67.4 + i * 1.4, out = []; for (let j = 0; j < mesh.count; j++) { const d = Math.hypot(A[j * 16 + 12] - cx, A[j * 16 + 14] - z); if (d < 3.2) out.push(j, clamp(1.25 - d / 3.2)); } return out; }); this.c0 = mesh.instanceColor ? mesh.instanceColor.array.slice() : null; this.k = new Float32Array(N);
  }
  set(i, k) {
    if (!this.c0 || Math.abs(this.k[i] - k) < 0.04 && k !== 0 && k !== 1 || this.k[i] === k) return; this.k[i] = k; const C = this.m.instanceColor, a = C.array, L = this.L[i];
    for (let n = 0; n < L.length; n += 2) { const j = L[n] * 3, q = 1 - 0.68 * k * L[n + 1]; a[j] = this.c0[j] * q; a[j + 1] = this.c0[j + 1] * q; a[j + 2] = this.c0[j + 2] * (q * 0.85 + 0.15); } C.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the attorney
class Kernel extends Folk {
  build() { super.build(); this.obj.add(lantern(0.62, 0.3)); this.B = new Balloons(this.fun.g); this.own = [this.B.b, this.B.s, this.B.gifts]; }
  things() { return (!this.over && this.own) || super.things(); }
  dress(ch) {
    const cy = ch.hips.position.y + ch.chest.position.y, Y0 = 0.6 - cy, F = ch.head.position.y + 0.005, H = F + 0.62 - Y0, low = this.fun.g.quality && this.fun.g.quality.props < 0.6;   // (in the chest's space: the cob's foot, his face, its height)
    const R = (t) => 0.33 * Math.pow(Math.sin(Math.PI * clamp(0.17 + t * 0.83, 0, 0.9995)), 0.52), Z = (t) => -0.015 - 0.095 * ease((t - 0.36) / 0.24), y = (t) => Y0 + t * H, tF = (F - Y0) / H;
    const face = (th, t) => Math.abs(th) < 1.2 && ((R(t) * Math.sin(th)) / 0.128) ** 2 + ((y(t) - F) / 0.158) ** 2 < 1;
    // under the kernels, a skin with a window for his face
    const nu = 48, nv = 52, P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, a = (i / nu - 0.5) * 6.2832; P.push(Math.sin(a) * R(t) * 0.965, y(t), Math.cos(a) * R(t) * 0.965 + Z(t)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (face(((i + 0.5) / nu - 0.5) * 6.2832, (j + 0.5) / nv)) continue; const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); skin.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); skin.setIndex(I); skin.computeVertexNormals(); const parts = [[skin, '#a9761a']];
    // the kernels, in rows; plumper in the middle, a few of them odd
    const cols = 22, rows = 30, kg = new THREE.SphereGeometry(1, low ? 5 : 8, low ? 4 : 6), GOLD = ['#f3c32f', '#f7d155', '#eab127', '#f0bb2b', '#f9dc78'].map(c => new THREE.Color(c)); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, big = { p: [], n: [], c: [], i: [] }, v = new THREE.Vector3(), nn = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), c = new THREE.Color();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t = (j + 0.5) / rows * 0.985, a = ((i + 0.5) / cols - 0.5) * 6.2832 + 0.03 * Math.sin(j * 0.7), r = R(t); if (face(a, t)) continue; const w = Math.PI * r / cols * 1.02, h = H / rows * 0.52, dr = (R(t + 0.01) - R(t - 0.01)) / (0.02 * H); nn.set(Math.sin(a), -dr, Math.cos(a)).normalize(); q.setFromUnitVectors(up, nn);
      const col = GOLD[Math.floor(rnd() * 5)], s0 = 0.93 + rnd() * 0.12, base = big.p.length / 3, KP = kg.attributes.position; for (let k = 0; k < KP.count; k++) { const kx = KP.getX(k), ky = KP.getY(k), kz = KP.getZ(k), e = (u) => Math.sign(u) * Math.pow(Math.abs(u), 0.72); v.set(e(kx) * w * s0, e(ky) * h * s0, kz * 0.03 * s0).applyQuaternion(q); big.p.push(v.x + Math.sin(a) * r * 0.965, v.y + y(t), v.z + Math.cos(a) * r * 0.965 + Z(t)); v.set(kx / w, ky / h, kz / 0.03).normalize().applyQuaternion(q); big.n.push(v.x, v.y, v.z); c.copy(col).multiplyScalar(0.62 + 0.42 * clamp(kz + 0.25)); big.c.push(c.r, c.g, c.b); }
      const X = kg.index.array; for (let k = 0; k < X.length; k++) big.i.push(base + X[k]);
    }
    const kn = new THREE.BufferGeometry(); kn.setAttribute('position', new THREE.Float32BufferAttribute(big.p, 3)); kn.setAttribute('normal', new THREE.Float32BufferAttribute(big.n, 3)); kn.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(big.p.length / 3 * 2), 2)); kn.setAttribute('color', new THREE.Float32BufferAttribute(big.c, 3)); kn.setIndex(big.i);
    ch.chest.add(whole([kn], mat('gloss'), 'npc-cob'));
    // a padded rim round the window, the husk peeled down, the silk on top
    const rim = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, x = 0.13 * Math.cos(a), yy = F + 0.16 * Math.sin(a), t = (yy - Y0) / H, r = R(t); rim.push([x, yy, Math.sqrt(Math.max(0, r * r - x * x)) + Z(t) + 0.004]); } parts.push([G.tube(rim, 0.017, 80, 9), '#8fae4a']);
    const GR = ['#7fa03e', '#94b352', '#6b8c33', '#a5bf66']; for (const [a, len, out, k] of [[0.95, 0.62, 0.3, 0], [-0.95, 0.6, 0.32, 1], [2.05, 0.72, 0.34, 2], [-2.05, 0.7, 0.3, 3], [3.14, 0.8, 0.34, 0], [0.45, 0.36, 0.16, 3], [-0.45, 0.34, 0.17, 2], [1.5, 0.4, 0.24, 1], [-1.5, 0.42, 0.22, 0], [2.6, 0.5, 0.24, 1], [-2.6, 0.48, 0.24, 2]]) {
      const s = Math.sin(a), co = Math.cos(a), at = (r, yy) => [s * r, yy, co * r + Z(0)], g = G.strip([at(0.16, Y0 - 0.06), at(0.3, Y0 + 0.03), at(0.365, Y0 + len * 0.36), at(0.41 + out * 0.25, Y0 + len * 0.72), at(0.42 + out * 0.8, Y0 + len * 0.86), at(0.42 + out * 1.25, Y0 + len * 0.66)], (u) => 0.15 * Math.pow(Math.sin(Math.PI * clamp(0.2 + u * 0.79)), 0.8), { n: 26, m: 6, side: [co, 0, -s], cup: -0.45 }); parts.push([g, (x, yy, z) => _c.set(GR[k]).multiplyScalar(0.82 + 0.3 * (0.5 + 0.5 * Math.sin((x * co - z * s) * 170)) * 0.6 + 0.1)]);
    }
    for (let i = 0; i < 30; i++) { const a = i * 2.4, l = 0.16 + 0.12 * ((i * 5) % 7) / 6, r = 0.02 + 0.04 * ((i * 3) % 5) / 4, zt = Z(1); parts.push([G.tube([[Math.sin(a) * r * 0.5, y(0.97), Math.cos(a) * r * 0.5 + zt], [Math.sin(a) * r * 1.6, y(1) + 0.09, Math.cos(a) * r * 1.6 + zt], [Math.sin(a) * (r + l * 0.55), y(1) + 0.08 + 0.03 * (i % 3), Math.cos(a) * (r + l * 0.55) + zt], [Math.sin(a) * (r + l), y(1) - 0.06 - 0.05 * (i % 4), Math.cos(a) * (r + l) + zt]], 0.0042, 9, 4), i % 3 ? '#d9a55a' : '#8e4f24']); }
    // collar and tie
    const fz = (yy) => { const t = (yy - Y0) / H; return R(t) + Z(t) + 0.034; }, T0 = F - 0.205; for (const s of [-1, 1]) parts.push([G.strip([[s * 0.008, T0 + 0.012, fz(T0) + 0.006], [s * 0.05, T0 + 0.022, fz(T0) + 0.004], [s * 0.092, T0 + 0.012, fz(T0) - 0.016]], (u) => 0.03 * (1 - 0.75 * u), { side: [0, 1, 0], n: 6 }), '#fbfaf5']);
    const tie = []; for (let i = 0; i <= 6; i++) { const yy = T0 - 0.012 - i * 0.072; tie.push([0, yy, fz(yy) + 0.008]); } parts.push([G.strip(tie, (u) => (u > 0.88 ? 0.052 * (1 - (u - 0.88) / 0.12) + 0.001 : 0.019 + 0.037 * u), { n: 34, side: [1, 0, 0], cup: 0.12 }), (x, yy) => (yy > T0 - 0.4 ? '#d4512a' : '#b8421f')], [G.lathe([[0.001, -0.022], [0.016, -0.022], [0.027, 0.018], [0.001, 0.02]], 10).scale(1, 1, 0.6).translate(0, T0, fz(T0) + 0.012), '#b8421f']);
    const wrapM = whole(parts, mat('sheet'), 'npc-husk'); ch.chest.add(wrapM);
    // the briefcase
    const sh = new THREE.Shape(), bw = 0.19, bh = 0.13, br = 0.03; sh.moveTo(-bw + br, -bh); sh.lineTo(bw - br, -bh); sh.quadraticCurveTo(bw, -bh, bw, -bh + br); sh.lineTo(bw, bh - br); sh.quadraticCurveTo(bw, bh, bw - br, bh); sh.lineTo(-bw + br, bh); sh.quadraticCurveTo(-bw, bh, -bw, bh - br); sh.lineTo(-bw, -bh + br); sh.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
    const bc = [[new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -0.035), '#6d3f1f'], [G.box(0.405, 0.012, 0.1).translate(0, 0.045, 0), '#4b2912'], [G.tube([[-0.06, 0.14, 0], [-0.05, 0.175, 0], [0.05, 0.175, 0], [0.06, 0.14, 0]], 0.0105, 14, 8), '#4b2912']]; for (const s of [-1, 1]) bc.push([G.box(0.038, 0.045, 0.012).translate(s * 0.11, 0.045, 0.052), '#d9a441'], [G.box(0.03, 0.02, 0.012).translate(s * 0.06, 0.142, 0), '#d9a441']);
    const L = ch.arms[1], bag = this.bag = new THREE.Group(); bag.add(whole(bc, mat('gloss'), 'npc-briefcase')); bag.children[0].position.y = -0.18; bag.position.set(0, -(L.fore || 0.26) - 0.06, 0); L.el.add(bag);
    footlight(ch.root, this.yaw0, 0.5);
  }
  animate(dt, d, P, doneHere) {
    super.animate(dt, d, P, doneHere); const ch = this.char, g = this.fun.g, Q = this.fun.quests, on = Q.active && Q.active.def.giver === this.id, B = this.B; if (!B) return;
    const party = !doneHere || on; this.over = !party; if (party) B.update(dt); else B.b.visible = B.s.visible = B.gifts.visible = false; const co = g.activities && g.activities.corn; if (!this.shade && co && co.mesh && co.mesh.instanceColor) this.shade = new Shade(co.mesh); if (this.shade) for (let i = 0; i < N; i++) this.shade.set(i, party ? B.k[i] : 0);
    if (!ch.isAvatar) return;
    // one hand for the bag, one for the argument
    const arg = d < 9 ? 0.5 + 0.5 * Math.sin(this.t * 2.6) : 0, L = ch.arms[1], R = ch.arms[0]; if (this.waveT <= 0) reach(ch, L, 0.52, 0.93, 0.06, [1, -0.1, -0.5]); reach(ch, R, -0.48 - 0.05 * arg, 1.12 + 0.24 * arg, 0.27, [1, -0.5, -0.4]);
    this.bag.quaternion.copy(L.el.getWorldQuaternion(_q)).invert(); this.bag.quaternion.multiply(this.obj.quaternion); this.bag.rotateY(1.2); this.bag.visible = this.waveT <= 0;
  }
  pop(i) {
    const B = this.B, A = B.at[i], f = this.fun, P = f.g.player; B.wait[i] = SPARE; B.k[i] = 0; f.fx.burst('confetti', A.x, A.y, A.z, 46, { speed: 7, up: 0.7, size: 0.13, colors: [SKY[i], '#ffffff'], life: 1.8 }); f.sfx.noise(0, 0.09, 1900, 600, 0.5, 'bandpass', 0.5); f.sfx.tone(300, 0, 0.12, 'triangle', 0.16, 0.002, undefined, 90); f.sfx.thud();
    if (!P.boarding && !P.riding && !(f.g.gadgets && f.g.gadgets.suit.on)) P.foot.m.launch(POP_UP, 2);
  }
}

export default {
  id: 'kernel',
  cast: {
    name: 'Kernel', role: 'Attorney for the corn', place: 'the Morrow Plots', ...AT, voice: 3, r: 0.42, tall: 2.5,
    look: look(1, 1, 2, 2, 2, 0, false, { av: 'm23', body: 1 }),
    make: (fun, d) => { const n = new Kernel(fun, { ...d, prop: (ch) => n.dress(ch) }); return n; },
  },
  def: (Q) => {
    const fun = Q.fun, g = fun.g, me = () => Q.npcs.kernel;
    return {
      title: 'Counsel for the Corn', where: 'Morrow Plots', reward: 250,
      brief: 'Pop the three balloons that shade the corn, without stepping on it',
      intro: ['I represent the corn. My client has stood here since <em>1876</em> and is suing three balloons.',
        'The charge is <em>shade</em>. This campus once built a whole library <em>underground</em> so as not to shade my client. And now somebody throws a party.',
        'Kindly pop the defendants, all three, before a fresh one is blown up. And do <em>not</em> step on my client.'],
      accept: 'Jump at the low one. It will throw you at the next. That is not legal advice.',
      later: 'My client has waited since 1876. It is very good at it.',
      remind: ['The defendants are still afloat. That is contempt.', K('Jump at the red one and keep running along the fence. Or fly at them (<kbd>V</kbd>). The court is flexible.', 'Jump at the red one and keep running along the fence. Or take your hoverboard. The court is flexible.')],
      done: ['Three loud noises. The prosecution rests.', 'My client is deeply moved. You can\'t tell. It is corn. But I can tell.', 'One moment, I\'ve been handed a note. The balloons were... for the corn. It was the corn\'s <em>birthday</em>. ...Nobody tells the corn.'],
      after: ['My client sends its regards, and an ear.', 'I have taken on two soybeans. Difficult people.', { when: 'night', t: 'The corn is asleep. I bill for that.' }, { when: 'rain', t: 'My client would like to thank the rain, and to know what it wants.' }, { when: 'snow', t: 'Court is in recess until spring. I live in this now.' }, { when: 'gold', t: 'A gold medal. My client is also golden. No relation.' }],
      begin(st) { const B = me().B; st.n = 0; st.on = 0; if (B) { B.wait.fill(0); } },
      tick(st, dt) {
        const n = me(), B = n.B, P = g.player; if (!B || g.indoors) return;
        if (st.won) { st.w += dt; if ((st.p = (st.p || 0) - dt) < 0 && st.w < 1.7) { st.p = 0.09; fun.fx.burst('confetti', 66 + Math.random() * 8, 2 + Math.random(), 294 + Math.random() * 14, 7, { speed: 4.5, up: 1.5, size: 0.11, colors: ['#fff6d8', '#ffe9a8', '#ffffff'], life: 1.6 }); fun.sfx.tone(700 + Math.random() * 700, 0, 0.05, 'triangle', 0.08, 0.002, undefined, 300); } if (st.w > 2.1 && (P.onGround || P.boarding || st.w > 5)) Q.finish(); return; }
        for (let i = 0; i < N; i++) { if (!B.up(i)) continue; const A = B.at[i]; if (!pops(A.x - P.pos.x, A.y - P.pos.y, A.z - P.pos.z)) continue; n.pop(i); fun.ui.callout(['POP!', 'BANG!', 'GUILTY!'][Math.min(2, down(B) - 1)], SKY[i]); break; }
        st.n = down(B); if (st.n === N) { st.won = true; st.w = 0; B.wait.fill(1e9); fun.ui.callout('CASE CLOSED!', '#ffd84a'); fun.sfx.fanfare && fun.sfx.sparkle && fun.sfx.sparkle(); return; }
        // standing on the client
        const X = P.pos, inC = X.x > CORN[0] && X.x < CORN[2] && X.z > CORN[1] && X.z < CORN[3] && X.y < 0.6 && !P.boarding; st.on = inC ? st.on + dt : 0;
        if (st.on > 0.45 && !(st.obj > fun.t)) { st.obj = fun.t + 5; let k = 0; for (let i = 0; i < N; i++) if (B.wait[i] > 0) { B.wait[i] = 0; k++; } fun.ui.callout('OBJECTION!', '#ff7a5c'); fun.sfx.wrong(); g.hud.toast('Kernel', k ? 'You are standing on my client! For that, a fresh balloon.' : 'You are standing on my client! Off! It bruises!', 3200); }
      },
      objective(st) { const B = me().B; let j = 0; if (B) while (j < N - 1 && !B.up(j)) j++; const [x, , z] = BALLOONS[j]; let left = 0; if (B) for (let i = 0; i < N; i++) left = Math.max(left, B.wait[i]); return { label: 'Pop all three balloons', x, z, progress: `${st.n || 0} of ${N}${st.n && !st.won && left > 0 && left < 100 ? ` · new one in ${Math.ceil(minWait(B))} s` : ''}`, frac: (st.n || 0) / N }; },
      cleanup() { const B = me().B; if (B) B.wait.fill(0); },
    };
  },
};
const down = (B) => { let k = 0; for (let i = 0; i < N; i++) if (!B.up(i)) k++; return k; };
const minWait = (B) => { let k = SPARE; for (let i = 0; i < N; i++) if (B.wait[i] > 0) k = Math.min(k, B.wait[i]); return k; };
