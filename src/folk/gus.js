// Gus: a big man with a leaf blower, at war with a lawn that refills. Eight piles that will not go into the bin; the only thing
// that has ever worked is somebody diving into them, which he is horrified by, and could watch all day.
// The leaves are one instanced mesh for all the piles: each knows where it lies in its pile and which way it will fly, and
// the shader does the rest from the moment its pile went up (nothing per leaf in update()).
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { Folk } from './person.js';
import { reach } from '../player.js';
import { say as K } from '../input.js';
import { bus } from '../bus.js';
import { fogify } from '../env.js';
import { G, whole, mat, picture, sheet, tint, lantern, footlight, clamp, ease } from './craft.js';
import { PILES, PILE_R, bursts } from './rules.js';

const AT = { x: 9.5, z: 53, yaw: -1.9 }, BIN = [11.2, 51.2], N = PILES.length;
const COLS = ['#c8641e', '#d98a24', '#e0ad35', '#a8401c', '#8f5a26', '#c24a1a', '#d9b04a', '#7e6a2c'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// ---------------------------------------------------------------- the piles
export class Leaves {
  constructor(g, low) {
    this.g = g; const per = low ? 90 : 190, S = g.surface, n = per * N; this.t = new Float32Array(N).fill(-1); this.full = new Float32Array(N).fill(1); this.back = new Float32Array(N);
    this.at = PILES.map(([x, z]) => ({ x, z, y: (S && S.height(x, z)) || 0 }));
    // a leaf: pointed at both ends, creased down the middle
    const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, -0.27, 0.07, -0.08, 0, 0, 0, 0.27, 0.07, -0.08, 0, 0.04, 0.5, 0.17, 0.06, 0.22, -0.17, 0.06, 0.22], 3)); leaf.setIndex([0, 1, 2, 0, 2, 3, 1, 6, 2, 2, 5, 3, 6, 4, 2, 2, 4, 5]); leaf.computeVertexNormals();
    const vel = new Float32Array(n * 4), rnd = new Float32Array(n * 4); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    this.uP = { value: PILES.map(() => new THREE.Vector4(-1, 0, 1, 1)) }; this.uBin = { value: new THREE.Vector4(BIN[0], 1.0, BIN[1], 0) };
    const mt = fogify(new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), (sh) => {
      sh.uniforms.uP = this.uP; sh.uniforms.uBin = this.uBin;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aV; attribute vec4 aR; uniform vec4 uP[${N}]; uniform vec4 uBin;   // aV: which way it flies, its pile; aR: chances. uP: seconds since it went up (below 0: lying there), the way it was hit, how full
mat3 lfTurn(float a, float b) { float c = cos(a), s = sin(a), d = cos(b), e = sin(b); return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(1., 0., 0., 0., d, e, 0., -e, d); }
vec3 lfOff; mat3 lfM; float lfS;
void lfGo() {
  vec4 P = uP[int(aV.w + .5)]; float t = max(P.x, 0.), k = 1.5, d = (1. - exp(-k * t)) / k; vec3 r0 = instanceMatrix[3].xyz, v = aV.xyz; v.xz += P.yz * (1.2 + 3.2 * aR.x);
  vec3 o = vec3(v.xz * d, 0.).xzy; o.y = v.y * d - (.75 + .5 * aR.y) * (t - d) * 1.15; float yg = .07 + .07 * aR.z, y = max(r0.y + o.y, P.x < 0. ? -1. : yg), up = smoothstep(yg, yg + .5, y) * step(0., P.x);
  o.xz += up * (.32 * vec2(sin(t * 2.6 + aR.x * 30.), cos(t * 2.1 + aR.y * 30.)) - .32 * vec2(sin(aR.x * 30.), cos(aR.y * 30.)) * exp(-3. * t)); o.y = y - r0.y;
  float a = aR.x * 6.283 + (aR.y - .5) * 14. * d, b = (aR.z - .5) * 1.5 * (P.x < 0. ? 1. : .35 + up) + up * sin(t * (3. + 4. * aR.x) + aR.w * 6.) * 1.1; lfS = P.w;
  float s = smoothstep(0., 1., clamp(uBin.w * 1.7 - .7 * aR.w, 0., 1.)); vec3 w = r0 + o; float an = s * 7. + aR.w * 6.283, rr = (1. - s) * s * 5.; w = mix(w, uBin.xyz, s * s) + vec3(cos(an) * rr, sin(3.1416 * s) * (1.4 + 1.6 * aR.z), sin(an) * rr); lfS *= 1. - smoothstep(.93, 1., s); a += s * 20.; b += s * 9. * (1. - s);
  lfOff = w - r0; lfM = lfTurn(a, b);
}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  lfGo(); objectNormal = lfM * objectNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  transformed = lfM * (transformed * (.17 + .1 * aR.y) * lfS) + lfOff;\n#endif');
    });
    const L = this.leaves = new THREE.InstancedMesh(leaf, mt, n); L.name = 'npc-leaves'; L.frustumCulled = false; L.receiveShadow = true;
    for (let i = 0; i < n; i++) {
      const p = i % N, a = R() * 6.283, r = Math.sqrt(R()) * 1.18, A = this.at[p], h = moundH(r) + 0.02 + R() * 0.08, out = 0.7 + R() * 1.9;
      L.setMatrixAt(i, _m.makeTranslation(A.x + Math.cos(a) * r, A.y + h, A.z + Math.sin(a) * r)); L.setColorAt(i, _c.set(COLS[Math.floor(R() * COLS.length)]).multiplyScalar(0.8 + R() * 0.4));
      vel.set([Math.cos(a) * out, 3.2 + R() * 6.2, Math.sin(a) * out, p], i * 4); rnd.set([R(), R(), R(), R()], i * 4);
    }
    leaf.setAttribute('aV', new THREE.InstancedBufferAttribute(vel, 4)); leaf.setAttribute('aR', new THREE.InstancedBufferAttribute(rnd, 4));
    // the heart of a pile, so that no lawn shows through it
    const hg = new THREE.LatheGeometry([1.12, 0.95, 0.74, 0.5, 0.26, 0.001].map(r => new THREE.Vector2(r, moundH(r) - 0.12)), 22), P = hg.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + 0.09 * Math.sin(a * 3) + 0.05 * Math.sin(a * 7 + 1); P.setXYZ(i, P.getX(i) * k, P.getY(i) * (1 + 0.1 * Math.sin(a * 5 + P.getY(i) * 9)), P.getZ(i) * k); } hg.computeVertexNormals();
    let q = 3; tint(hg, () => { q = (q * 16807) % 2147483647; return _c.set(COLS[q % COLS.length]).multiplyScalar(0.3); });
    const M = this.mounds = new THREE.InstancedMesh(hg, mat('cloth'), N); M.name = 'npc-mounds'; M.castShadow = M.receiveShadow = true; M.frustumCulled = false; this.draw();
    g.scene.add(M, L);
  }
  draw() { for (let i = 0; i < N; i++) { const A = this.at[i], k = this.t[i] < 0 ? this.full[i] : 0, e = Math.max(1e-3, k); this.mounds.setMatrixAt(i, _m.compose(_p.set(A.x, A.y - (1 - e) * 0.1, A.z), _q.setFromAxisAngle(_s.set(0, 1, 0), i * 1.3), _s.set(e, e, e))); this.uP.value[i].x = this.t[i]; this.uP.value[i].w = this.t[i] < 0 ? this.full[i] : 1; } this.mounds.instanceMatrix.needsUpdate = true; }
  up(i, dx, dz) { this.t[i] = 0; this.back[i] = 0; this.uP.value[i].y = dx; this.uP.value[i].z = dz; this.draw(); }
  fill(i) { if (this.t[i] >= 0) { this.t[i] = -1; this.full[i] = 0; } }
  // refill: a pile that went up grows back after so many seconds (0: it does not)
  update(dt, refill) {
    let ch = false;
    for (let i = 0; i < N; i++) { if (this.t[i] >= 0) { this.t[i] += dt; this.uP.value[i].x = this.t[i]; if (refill && this.t[i] > refill) { this.fill(i); ch = true; } } else if (this.full[i] < 1) { this.full[i] = Math.min(1, this.full[i] + dt * 1.4); ch = true; } }
    if (ch) this.draw();
  }
}
const moundH = (r) => 0.6 * Math.pow(Math.max(0, 1 - (r / 1.22) ** 2), 0.8) + 0.04;

// ---------------------------------------------------------------- the man
class Gus extends Folk {
  things() { return this.own || (this.own = this.can && this.L ? [this.L.leaves, this.L.mounds, this.can] : null) || super.things(); }
  build() { super.build(); const g = this.fun.g; this.L = new Leaves(g, !!(g.quality && g.quality.props < 0.6)); this.bin(); { const l = lantern(BIN[0] - 0.62, BIN[1] + 0.35, this.can.position.y); this.can.attach(l); } this.zeal = 0; this.shock = 0; }
  dress(ch) {
    ch.root.scale.set(1.13, 1.06, 1.13); const h = ch.hatFit || { y: 0, z: 0, s: 1 };
    // cap, ear defenders and the moustache
    const hat = this.hat = new THREE.Group(); hat.position.set(0, h.y || 0, h.z || 0); hat.scale.setScalar(h.s || 1);
    const cap = [[G.lathe([[0.112, 0.035], [0.114, 0.07], [0.105, 0.105], [0.078, 0.133], [0.04, 0.147], [0.001, 0.15]]).scale(1, 1, 1.1), '#2f5b3a'], [G.ball(0.011, 8).translate(0, 0.151, 0), '#234629'], [G.lathe([[0.1125, 0.03], [0.1155, 0.032], [0.1155, 0.05], [0.1135, 0.052]]).scale(1, 1, 1.1), '#234629']];
    const brim = new THREE.CylinderGeometry(0.108, 0.108, 0.009, 26, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.05); { const P = brim.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - 1.6 * P.getX(i) ** 2 - 0.12 * P.getZ(i)); brim.computeVertexNormals(); } cap.push([brim.translate(0, 0.046, 0.09), '#264c30']);
    for (const s of [-1, 1]) cap.push([G.cyl(0.036, 0.041, 0.034, 18).rotateZ(Math.PI / 2).translate(s * 0.118, -0.008, 0.0), '#e0562a'], [G.cyl(0.03, 0.03, 0.016, 18).rotateZ(Math.PI / 2).translate(s * 0.098, -0.008, 0), '#23262a']);
    cap.push([G.ring(0.129, 0.0075, 26, 6, Math.PI).scale(1, 1.18, 1).translate(0, 0.012, 0.0), '#2a2d31']);
    // (a badge with a leaf on it, crossed out)
    cap.push([G.cyl(0.021, 0.021, 0.005, 18).rotateX(Math.PI / 2 - 0.25).translate(0, 0.083, 0.119), '#f2eee2'], [G.ball(0.011, 8).scale(0.7, 1.1, 0.25).translate(0, 0.083, 0.122), '#c8641e'], [G.box(0.034, 0.0045, 0.003).rotateZ(0.8).translate(0, 0.083, 0.125), '#b3261e']);
    hat.add(whole(cap, mat('cloth'), 'npc-cap'));
    // (one shiny brown leaf to land on it, at the very end)
    this.kevin = whole([[G.strip([[0, 0, -0.06], [0, 0.012, 0], [0, 0.004, 0.07]], (u) => 0.036 * Math.sin(Math.PI * clamp(u * 1.02)), { cup: 0.35 }), '#d3601a'], [G.tube([[0, 0.004, 0.06], [0, 0.012, 0.1]], 0.0022, 4, 5), '#7a3d14']], mat('sheet'), 'npc-kevin'); this.kevin.position.set(0.03, 0.156, 0.03); this.kevin.rotation.set(0.1, 0.7, -0.22); this.kevin.visible = this.fun.quests.isDone && this.fun.quests.isDone('gus'); hat.add(this.kevin); ch.head.add(hat);
    const mo = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mo.push([G.tube([[0, -0.0, 0.002 * i], [s * 0.02, 0.004 - i * 0.005, 0.004], [s * 0.043, -0.008 - i * 0.006, -0.006], [s * (0.056 - i * 0.004), -0.026 - i * 0.003, -0.02]], 0.0085 - i * 0.0012, 10, 6).scale(1, 1, 0.8), ['#6d4a2a', '#7c5734', '#5d3e22'][i]]);
    const mu = whole(mo, mat('cloth'), 'npc-moustache'); mu.position.set(0, (h.y || 0) - 0.043, (h.z || 0) + 0.108); ch.head.add(mu);
    // the blower: engine on his back on two straps, a ribbed hose round his side, the long orange nozzle in his hand
    const B = [[G.box(0.32, 0.36, 0.13), '#e0682a'], [G.box(0.25, 0.1, 0.16).translate(0, -0.2, -0.01), '#2b2e33'], [G.cyl(0.115, 0.125, 0.07, 26).rotateX(Math.PI / 2).translate(0, 0.02, -0.095), '#2b2e33'], [G.cyl(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0.02, -0.14), '#e0682a'], [G.cyl(0.035, 0.035, 0.035, 14).translate(0.1, 0.195, 0), '#2b2e33'], [G.cyl(0.014, 0.014, 0.1, 10).rotateX(0.6).translate(-0.12, 0.2, -0.03), '#8d9298']];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.push([G.box(0.075, 0.009, 0.012).rotateZ(a).translate(Math.cos(a) * 0.067, 0.02 + Math.sin(a) * 0.067, -0.133), '#15171a']); }
    const pack = whole(B, mat('gloss'), 'npc-blower'); pack.position.set(0, 0.2, -0.235); ch.chest.add(pack);
    const st = []; for (const s of [-1, 1]) st.push([G.strip([[s * 0.115, 0.3, -0.17], [s * 0.115, 0.44, -0.13], [s * 0.112, 0.478, -0.04], [s * 0.11, 0.43, 0.07], [s * 0.11, 0.33, 0.135], [s * 0.112, 0.2, 0.158], [s * 0.114, 0.08, 0.155]], () => 0.022, { n: 26, side: [1, 0, 0] }), '#22252a'], [G.box(0.058, 0.036, 0.014).translate(s * 0.113, 0.21, 0.162), '#e0682a'], [G.box(0.05, 0.03, 0.016).translate(s * 0.114, 0.075, 0.156), '#15171a']); ch.chest.add(whole(st, mat('sheet'), 'npc-straps'));
    const noz = [[G.cyl(0.036, 0.046, 0.62, 18).translate(0, -0.42, 0), '#2b2e33'], [G.cyl(0.05, 0.037, 0.09, 18).translate(0, -0.76, 0).scale(1.25, 1, 0.8), '#e0682a'], [G.cyl(0.05, 0.05, 0.045, 18).translate(0, -0.12, 0), '#e0682a'], [G.tube([[0.0, -0.1, 0.05], [0, -0.06, 0.1], [0, 0.0, 0.1], [0, 0.03, 0.05]], 0.012, 12, 8), '#15171a']];
    for (let i = 0; i < 9; i++) noz.push([G.ring(0.041, 0.006, 16, 6).rotateX(Math.PI / 2).translate(0, -0.1 + i * 0.02, 0), '#15171a']);
    this.noz = whole(noz, mat('gloss'), 'npc-nozzle'); const R = ch.arms[0]; this.noz.position.set(0, -(R.fore || 0.26) - 0.03, 0.02); this.noz.rotation.x = -0.62; R.el.add(this.noz);
    this.strike(ch, 0); const el = R.el, w = ch.chest.worldToLocal(el.localToWorld(new THREE.Vector3(0, -(R.fore || 0.26) + 0.05, 0.03)));
    const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.1, 0.03, -0.27), new THREE.Vector3(-0.27, -0.03, -0.2), new THREE.Vector3(-0.34, -0.03, -0.02), new THREE.Vector3(w.x - 0.05, w.y - 0.05, w.z - 0.12), w]), hs = [[new THREE.TubeGeometry(hose, 30, 0.036, 10), '#23262a']]; const pt = new THREE.Vector3(), tn = new THREE.Vector3();
    for (let i = 1; i < 26; i++) { hose.getPoint(i / 26, pt); hose.getTangent(i / 26, tn); hs.push([G.ring(0.038, 0.005, 12, 5).applyQuaternion(_q.setFromUnitVectors(_p.set(0, 0, 1), tn)).translate(pt.x, pt.y, pt.z), '#34383e']); }
    ch.chest.add(whole(hs, mat('gloss'), 'npc-hose')); footlight(ch.root, this.yaw0, 0.55);
  }
  strike(ch, sw) { ch.pose(0, 0, 0); this.obj.updateMatrixWorld(true); reach(ch, ch.arms[0], -0.3 + sw * 0.1, 1.02, 0.3, [1, -0.8, -0.5]); ch.arms[0].el.updateWorldMatrix(true, false); }
  // the bin: a steel drum with a lid that has never been needed
  bin() {
    const g = this.fun.g, y = (g.surface && g.surface.height(...BIN)) || 0, B = this.can = new THREE.Group(); B.position.set(BIN[0], y, BIN[1]); B.name = 'npc-bin';
    const pr = [[0.001, 0.03], [0.36, 0.03], [0.375, 0.0], [0.385, 0.0], [0.39, 0.03]]; for (const h of [0.3, 0.6]) pr.push([0.39, h - 0.03], [0.41, h], [0.39, h + 0.03]); pr.push([0.39, 0.86], [0.405, 0.88], [0.395, 0.9], [0.37, 0.89], [0.365, 0.06], [0.001, 0.06]);
    const parts = [[G.lathe(pr, 36), (x, yy, z) => (Math.hypot(x, z) < 0.372 && yy > 0.04 ? '#1d2a21' : '#3f6b4a')]]; for (const s of [-1, 1]) parts.push([G.ring(0.06, 0.011, 16, 6, Math.PI).rotateY(Math.PI / 2).rotateZ(-s * 1.2).translate(s * 0.4, 0.72, 0), '#2c4a34']);
    B.add(whole(parts, mat('gloss'), 'npc-bin'));
    const L = this.lid = whole([[G.lathe([[0.001, 0.1], [0.2, 0.085], [0.36, 0.03], [0.42, 0.012], [0.42, -0.012], [0.405, -0.012], [0.35, 0.01], [0.001, 0.06]], 36), '#48785a'], [G.tube([[-0.07, 0.085, 0], [-0.05, 0.14, 0], [0.05, 0.14, 0], [0.07, 0.085, 0]], 0.012, 14, 8), '#2c4a34']], mat('gloss'), 'npc-lid'); this.lidAt(0); B.add(L);
    const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 24, 1, true, -0.75, 1.5), sheet(picture(512, 150, (c, w, h) => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c4a34'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#2c4a34'; c.textAlign = 'center'; c.font = '800 64px "Trebuchet MS", sans-serif'; c.fillText('LEAVES', w / 2, 74); c.font = '600 32px "Trebuchet MS", sans-serif'; c.fillText('(empty since 2007)', w / 2, 120); }))); sg.position.y = 0.45; sg.rotation.y = Math.atan2(PILES[1][0] - BIN[0], PILES[1][1] - BIN[1]); sg.name = 'npc-binsign'; B.add(sg);
    g.scene.add(B); g.collision.addCircle(BIN[0], BIN[1], 0.42, 0.95);
  }
  lidAt(k) { const L = this.lid; L.position.set(0.52 * (1 - k), 0.33 + 0.57 * k + Math.sin(k * Math.PI) * 0.8, 0.3 * (1 - k)); L.rotation.set(0, 0, -1.25 * (1 - ease(k)) + Math.sin(k * Math.PI) * 2); }   // (0: leaning on the drum, 1: on it)
  // the great tidying up: the leaves that lie about go in by themselves, once, in front of witnesses
  finale() { this.fin = 0; this.fun.sfx.noise(0, 2.6, 300, 1100, 0.14, 'bandpass', 0.8); }
  animate(dt, d, P, doneHere) {
    super.animate(dt, d, P, doneHere); const ch = this.char, f = this.fun, g = f.g, talk = f.dlg.on, L = this.L; if (!L) return; const Q = f.quests, on = Q.active && Q.active.def.giver === this.id;
    L.update(dt, on || this.fin !== undefined ? 0 : 16); if (!on && this.fin === undefined && !g.indoors) this.play();
    if (this.fin !== undefined) {
      const s0 = this.fin, s = this.fin += dt; L.uBin.value.w = clamp(s / 3.2); this.lidAt(clamp((s - 3) / 0.55)); if (s0 < 3.55 && s >= 3.55) { f.sfx.tone(210, 0, 0.5, 'square', 0.09, 0.002, undefined, 180); f.sfx.thud(); this.zeal = 2; }
      if (s > 3.9 && !this.kevin.visible) { this.kevin.visible = true; this.kv = 0; } if (this.kv !== undefined) { this.kv += dt; const k = Math.min(1, this.kv / 2); this.kevin.position.set(0.03 + Math.sin(k * 9) * 0.25 * (1 - k), 0.156 + 1.1 * (1 - k), 0.03 + Math.cos(k * 7) * 0.2 * (1 - k)); if (k >= 1) this.kv = undefined; }
      if (s > 24) { this.fin = undefined; L.uBin.value.w = 0; for (let i = 0; i < N; i++) L.fill(i); }   // (and the lawn refills)
      else if (s > 23) this.lidAt(clamp(24 - s));
    }
    if (!ch.isAvatar || this.waveT > 0) return;
    // hands on his head at what you did; then he can't help it
    if (this.shock > 0) { this.shock -= dt; const k = ease(Math.min(1, (1.5 - this.shock) * 5, this.shock * 4)); this.arms(ch, k); return; }
    if (this.zeal > 0) { this.zeal -= dt; ch.setAct('clap'); return; }
    if (d < 7 && !talk) ch.setAct(null);
    // blowing at one leaf, for hours
    const sw = Math.sin(this.t * 1.15); reach(ch, ch.arms[0], -0.3 + sw * 0.14, 1.02 + 0.02 * Math.sin(this.t * 31) * (d < 12 ? 0.3 : 0), 0.3, [1, -0.8, -0.5]);
    if (d < 26 && !talk && (this.puff = (this.puff || 0) - dt) < 0) { this.puff = 0.34; const v = this.noz.localToWorld(_p.set(0, -0.85, 0)), a = this.yaw + sw * 0.3; f.fx.emit('leaf', v.x, Math.max(0.12, v.y - 0.25), v.z, { vel: _s.set(Math.sin(a) * 4.2, 1.1, Math.cos(a) * 4.2), speed: 0.7, size: 0.09, life: 1.3, colors: COLS }); if (d < 13) f.sfx.noise(0, 0.36, 170, 210, 0.018 * (1 - d / 13), 'bandpass', 2); }
  }
  arms(ch, k) { for (const a of ch.arms) { const q0 = a.sh.quaternion.clone(), q1 = a.el.quaternion.clone(); reach(ch, a, a.s * 0.13, 1.83, 0.06, [1, 0.2, 0.3]); const s = a.sh.quaternion.clone(), e = a.el.quaternion.clone(); a.sh.quaternion.copy(q0).slerp(s, k); a.el.quaternion.copy(q1).slerp(e, k); } this.noz.visible = true; ch.head.rotateX(0.12 * k); }
  // does what you are doing now send a pile up? Its number, or -1. at: a stomp or a jump that came down there
  hit(at) {
    const P = this.fun.g.player, m = P.foot.m, X = at ? at.x : P.pos.x, Z = at ? at.z : P.pos.z; if (P.boarding || P.riding) return -1;
    for (let i = 0; i < N; i++) { if (this.L.t[i] >= 0 || this.L.full[i] < 1) continue; const A = this.L.at[i], d = Math.hypot(A.x - X, A.z - Z); if (at ? d < at.r : bursts(d, P.pos.y - A.y, m.mode, P.speed || 0)) return i; }
    return -1;
  }
  send(i, k) {
    const P = this.fun.g.player, f = this.fun, fw = [Math.sin(P.facing), -Math.cos(P.facing)], s = k === 'stomp' ? 0.15 : 1, A = this.L.at[i]; this.L.up(i, fw[0] * s, fw[1] * s);
    f.sfx.noise(0, 0.5, 1800, 500, 0.24, 'bandpass', 0.6); f.sfx.noise(0.08, 0.9, 3800, 1600, 0.09, 'highpass', 0.5); f.sfx.thud(); f.fx.burst('leaf', A.x, A.y + 0.4, A.z, 22, { speed: 5, up: 1.2, size: 0.12, life: 2.4, colors: COLS });
  }
  // when nobody asked you to: they are still leaf piles
  play() { const l = this.land; this.land = null; let i = this.hit(); if (i < 0 && l) i = this.hit(l); if (i >= 0) { this.send(i, l ? l.k : ''); this.shock = 1.5; } }
}

const SAYS = ['MY PILE! ...Do that again.', 'I raked that one by HAND! Beautiful form.', 'Barbarian! Point your toes!', 'Not that one! That one was my favorite! Was it fun?', 'My supervisor can see this! HI, LINDA!', 'Eight out of ten. I mean STOP!', 'They\'re panicking! LOOK at them!', 'That is the last one, you MONSTER. Come here. Quick.'];
export default {
  id: 'gus',
  cast: {
    name: 'Gus', role: 'Groundskeeper', place: 'the south end of the Main Quad', ...AT, voice: 5, r: 0.4,
    look: look(1, 2, 3, 2, 0, 0, false, { av: 'm05', body: 2 }),
    make: (fun, d) => { const n = new Gus(fun, { ...d, prop: (ch) => n.dress(ch) }); bus.on('move', (e) => { if (e.planet || (e.k !== 'stompland' && !(e.k === 'land' && e.hard > 4.5))) return; n.land = { x: e.x, z: e.z, r: e.k === 'stompland' ? 2.4 : 1.15, k: 'stomp' }; }); return n; },
  },
  def: (Q) => {
    const fun = Q.fun, g = fun.g, me = () => Q.npcs.gus;
    return {
      title: 'Leaf Management', where: 'Main Quad', reward: 200,
      brief: 'Break up Gus\'s eight leaf piles: dive, slide or stomp',
      intro: ['At six this morning this lawn was <em>perfect</em>. I cried a little. Then came the wind.',
        'Eight piles. I blow, they get up, they walk around me, they sit down again. I think they have a <em>leader</em>.',
        'Somebody has to break up the gang. No walking! They respect walking. <em>Dive. Slide. Stomp.</em> I will be over here, being furious.'],
      accept: K('Jump, then <kbd>C</kbd> while you run: that is a dive. <kbd>C</kbd> standing still in the air: a stomp. I can\'t watch. I\'ll watch.', 'Run, tap Jump, then tap Dive. Or stand, Jump, Stomp. I can\'t watch. I\'ll watch.'),
      later: 'Go on. Walk. That\'s what THEY want.',
      remind: ['They are LAUGHING at us. Dive!', 'Run, jump, dive. My knees did it for thirty years. Now it\'s your knees.'],
      done: [{ text: 'Barbaric. Disgusting. <em>Eight piles.</em> I have never been so...', on: () => me().finale() }, 'Wait. Look. LOOK! They\'re going IN! Nineteen years, and they have never gone in!', '...There\'s one on my hat, isn\'t there. Leave him. That one\'s <em>Kevin</em>.'],
      after: ['The piles are back. I\'m not saying anything. I\'m just saying: they\'re back.', 'Kevin says hello. He\'s shy.', { when: 'gold', t: 'A gold medal! In what? Because in piles you are a solid eight.' }, { when: 'rain', t: 'Wet leaves. You know what wet leaves are? Leaves with a plan.' }, { when: 'night', t: 'They move more at night. I sleep here now. It\'s fine.' }, { when: 'snow', t: 'Snow! It covers everything! It\'s the best day of my LIFE.' }],
      fail: 'The wind won this one. Talk to Gus to go again.',
      begin(st) { const n = me(); st.n = 0; if (n.fin !== undefined) { n.fin = undefined; n.lidAt(0); n.L.uBin.value.w = 0; } if (n.L) for (let i = 0; i < N; i++) n.L.fill(i); n.land = null; st.t = 0; },
      tick(st, dt) {
        const n = me(), P = g.player; if (!n.L || g.indoors) return; const l = n.land; n.land = null; st.t += dt;
        if (st.n >= N) { st.w += dt; if (st.w > 1.6) Q.finish(); return; }
        let i = n.hit(), k = P.foot.m.mode; if (i < 0 && l) { i = n.hit(l); k = l.k; }
        if (i < 0) {   // walking through one: it rustles, and lets you know
          for (let j = 0; j < N; j++) { const A = n.L.at[j]; if (n.L.t[j] < 0 && Math.hypot(A.x - P.pos.x, A.z - P.pos.z) < 1 && P.pos.y < 0.3 && !(st.r > st.t)) { st.r = st.t + 4; fun.sfx.noise(0, 0.3, 2600, 1400, 0.08, 'bandpass', 0.8); g.hud.toast('Gus', K('Don\'t WALK! Jump, then press C!', 'Don\'t WALK! Jump, then tap Dive!'), 2600); } }
          return;
        }
        n.send(i, k); st.n++; st.w = 0; n.shock = 1.5; n.zeal = 1.6; fun.ui.callout(st.n === N ? 'ALL EIGHT!' : ['FLUMP!', 'WHOOSH!', 'FWUMP!', 'KA-RUSTLE!'][st.n % 4], '#ffb347'); fun.sfx.coin(); if (!(st.sd > st.t) && st.n < N) { st.sd = st.t + 3.4; g.hud.toast('Gus', SAYS[st.n - 1], 2800); }   // (one thing at a time: a quick player would get a column of him)
      },
      objective(st) { const n = me(), P = g.player.pos; let b = null, bd = 1e9; if (n.L) for (let i = 0; i < N; i++) if (n.L.t[i] < 0) { const A = n.L.at[i], d = Math.hypot(A.x - P.x, A.z - P.z); if (d < bd) { bd = d; b = A; } } return { label: 'Dive into a leaf pile', x: b ? b.x : AT.x, z: b ? b.z : AT.z, progress: `${st.n} / ${N} piles`, frac: st.n / N }; },
      cleanup() { const n = me(); n.zeal = 0; n.land = null; },
    };
  },
};
