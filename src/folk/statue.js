// The Man Who Won't Move: a street performer painted bronze from head to toe, on a plinth by the Alma Mater, three days into
// a world record of standing still. He talks without moving his lips. Pigeons do not respect any of this.
// The request: forty seconds without a pigeon tickling him. They come in from all sides, land on the grass and walk up; you
// frighten them off by running at them, jumping, and most of all by stomping. And then he sneezes anyway.
import * as THREE from 'three';
import { NPC, look } from '../fun/npc.js';
import { reach } from '../player.js';
import { say as K } from '../input.js';
import { bus } from '../bus.js';
import { U, fogify } from '../env.js';
import { pigeon, birdMaterial } from '../block-clutter.js';
import { G, whole, mat, picture, sheet, repaint, footlight, clamp, ease, wrap } from './craft.js';
import { HOLD, Tickle, fright } from './rules.js';

const UP = 0.86, BRONZE = '#a8743c', DARK = '#5c3a1c', N = 12;
const HUES = ['#8f97a3', '#e9e7e2', '#a9b0ba', '#b7a08c', '#f4f2ee', '#7f8893'];   // (plump and pale, to be seen on a lawn)
const AT = { x: -91, z: -301, yaw: -2.45 };   // (yaw: he looks over the walk towards the Alma Mater's plaza and Green Street)
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// ---------------------------------------------------------------- the birds: on the grass, on him, or in the air
class Birds {
  constructor(n) {
    const g = this.g = n.fun.g; this.n = n; this.B = []; this.group = new THREE.Group(); this.group.name = 'npc-birds'; g.scene.add(this.group);
    const make = (fly) => { const m = new THREE.InstancedMesh(pigeon(fly), birdMaterial(fly), N); m.geometry.setAttribute('aPose', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); m.setColorAt(0, _c.set('#fff')); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.name = 'npc-birds'; this.group.add(m); return m; };
    this.ground = make(false); this.air = make(true);
    for (let i = 0; i < N; i++) this.B.push({ i, mode: 'away', t: i * 0.7, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ph: i * 1.7, peck: 0, walk: 0, hue: HUES[i % HUES.length], size: 1.62 + (i % 3) * 0.12, spot: null });
    this.near = 0;
  }
  // where they sit on him: hat, arm, shoulder (n.perch, worked out from the pose)
  free() { const L = this.n.perch.filter(p => !this.B.some(b => b.spot === p)); return L[Math.floor(Math.random() * L.length)] || null; }
  sitting() { let k = 0; for (const b of this.B) if (b.mode === 'sit') k++; return k; }
  floor(x, z) { const S = this.g.surface; return (S && S.height(x, z)) || 0; }   // (every height here is the world's)
  // from (x, y, z) to there, in T seconds, rising `top` on the way
  fly(b, x, y, z, T, top, then) { Object.assign(b, { mode: 'fly', x0: b.x, y0: b.y, z0: b.z, x1: x, y1: y, z1: z, u: 0, T, top, then }); }
  arrive(b, a) { const r = 26 + Math.random() * 8, R = 7.6 + Math.random() * 1.6; b.x = AT.x + Math.sin(a) * r; b.z = AT.z + Math.cos(a) * r; b.y = 7 + Math.random() * 4; const x = AT.x + Math.sin(a) * R, z = AT.z + Math.cos(a) * R; this.fly(b, x, this.floor(x, z), z, 2.1, 0, 'walk'); }
  scare(b, px, pz) { let dx = b.x - px, dz = b.z - pz; const l = Math.hypot(dx, dz) || 1, r = 24; b.spot = null; b.wait = 0; this.fly(b, b.x + dx / l * r + (Math.random() - 0.5) * 12, 8 + Math.random() * 5, b.z + dz / l * r + (Math.random() - 0.5) * 12, 2.3, 1.5, 'away'); b.t = 1.2 + Math.random() * 1.4; flap(this.n.fun, b, this.g); }
  // busy: the request is on (they keep coming: want of them at a time); else a few hang about by day
  update(dt, want, busy) {
    const g = this.g, P = g.player, act = P.foot.m.mode, on = !P.boarding && !P.riding, R = fright(P.speed || 0, on && P.pos.y > 0.25, on && (act === 'dive' || act === 'slide')), low = P.pos.y < 4; let out = 0;
    const boom = this.boom; this.boom = null;
    for (const b of this.B) if (b.mode !== 'away') out++;
    for (const b of this.B) {
      const dx = b.x - P.pos.x, dz = b.z - P.pos.z, d = Math.hypot(dx, dz), sat = b.mode === 'sit';
      if ((b.mode === 'walk' || sat || b.mode === 'stay') && !g.indoors) { if ((low && d < R - (sat ? 0.2 : 0)) || (boom && Math.hypot(b.x - boom.x, b.z - boom.z) < boom.r)) { this.scare(b, P.pos.x, P.pos.z); if (busy && this.onScare) this.onScare(b); continue; } }
      if (b.mode === 'away') { b.t -= dt; if (b.t <= 0 && out < want) { this.a = (this.a === undefined ? Math.random() * 6.28 : this.a + 2.4 + (Math.random() - 0.5) * 0.9); this.arrive(b, this.a); out++; } continue; }
      if (b.mode === 'fly') {
        b.u = Math.min(1, b.u + dt / b.T); const e = ease(b.u), ox = b.x, oy = b.y, oz = b.z; b.x = b.x0 + (b.x1 - b.x0) * e; b.z = b.z0 + (b.z1 - b.z0) * e; b.y = b.y0 + (b.y1 - b.y0) * e + Math.sin(e * Math.PI) * b.top;
        const vx = b.x - ox, vz = b.z - oz; if (vx * vx + vz * vz > 1e-7) { b.yaw += wrap(Math.atan2(vx, vz) - b.yaw) * Math.min(1, dt * 12); b.pitch = clamp((oy - b.y) / Math.max(0.02, Math.hypot(vx, vz)) * 0.6, -0.7, 0.5); } b.ph += dt * (b.y > oy || b.u > 0.8 ? 46 : 26);
        if (b.u >= 1) { b.mode = b.then; b.pitch = 0; if (b.mode === 'walk') b.t = 0.3 + Math.random() * 0.5; if (b.mode === 'sit') { b.t = 0; if (busy) { coo(this.n.fun); if (this.onSit) this.onSit(b.spot); } } }
      } else if (b.mode === 'walk') {   // a few steps, a look, a few steps; and up
        const tx = AT.x - b.x, tz = AT.z - b.z, l = Math.hypot(tx, tz); b.t -= dt; const go = b.t < 0; if (b.t < -1.5) b.t = 0.25 + Math.random() * 0.4; b.yaw += wrap(Math.atan2(tx, tz) - b.yaw) * Math.min(1, dt * 7); b.walk += ((go ? 1 : 0) - b.walk) * Math.min(1, dt * 9); b.peck += ((go ? 0 : 0.6 + 0.4 * Math.sin(b.ph * 2)) - b.peck) * Math.min(1, dt * 10); b.ph += dt * (go ? 15 : 6);
        if (go) { const v = busy ? 2.1 : 0.7; b.x += tx / l * v * dt; b.z += tz / l * v * dt; } b.y = this.floor(b.x, b.z);
        if (l < 1.75) { const p = this.free(); if (p) { b.spot = p; b.walk = b.peck = 0; this.fly(b, p.x, p.y, p.z, 0.75, 0.5, 'sit'); flap(this.n.fun, b, g, 0.5); } else b.mode = 'stay'; }
      } else { b.ph += dt * 5; b.walk = 0; b.peck += ((Math.sin(b.ph * 0.35 + b.i * 2) > 0.45 ? 0.7 + 0.3 * Math.sin(b.ph * 2.4) : 0) - b.peck) * Math.min(1, dt * 9); if (sat) b.yaw += Math.sin(b.ph * 0.4) * dt * 0.4; if (!busy && Math.random() < dt * 0.012) this.scare(b, b.x + 1, b.z); }
    }
    // drawn
    let a = 0, f = 0; for (const b of this.B) {
      if (b.mode === 'away') continue; const fly = b.mode === 'fly', m = fly ? this.air : this.ground, i = fly ? f++ : a++;
      _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.pitch, b.yaw, 0, 'YXZ')), _s.setScalar(b.size * (b.then === 'away' && fly ? 1 - ease((b.u - 0.75) * 4) : fly && b.then === 'walk' ? ease(b.u * 6) : 1))); m.setMatrixAt(i, _m); m.setColorAt(i, _c.set(b.hue)); m.geometry.attributes.aPose.setXYZ(i, b.peck, b.ph, fly ? 1 : b.walk);
    }
    for (const [m, k] of [[this.ground, a], [this.air, f]]) { m.count = k; m.visible = k > 0; if (k) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.aPose.needsUpdate = true; }
  }
  allOff() { for (const b of this.B) if (b.mode === 'walk' || b.mode === 'sit' || b.mode === 'stay') this.scare(b, AT.x + (Math.random() - 0.5), AT.z + (Math.random() - 0.5)); }
}
function flap(fun, b, g, k = 1) { const d = Math.hypot(b.x - g.player.pos.x, b.z - g.player.pos.z); if (d > 22) return; for (let i = 0; i < 4; i++) fun.sfx.noise(i * 0.07, 0.05, 900, 500, 0.05 * k * (1 - d / 24), 'bandpass', 1.2); }
function coo(fun) { fun.sfx.tone(420, 0, 0.16, 'sine', 0.03, 0.03, undefined, 520); fun.sfx.tone(500, 0.18, 0.32, 'sine', 0.035, 0.05, undefined, 400); }

// ---------------------------------------------------------------- the man
class Statue extends NPC {
  build() { this.stand(); super.build(); this.birds = new Birds(this); this.perch = this.perch || []; }
  dress(ch) {
    // everything he has on is paint: bronze where the light catches it, nearly black in the folds, a little green in between
    repaint(ch, 'bronze', `{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 lo = vec3(0.21, 0.1, 0.036), hi = vec3(0.6, 0.33, 0.115); diffuseColor.rgb = mix(lo, hi, sqrt(clamp(l * 1.5, 0.0, 1.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.27, 0.2), 0.3 * smoothstep(0.02, 0.006, l)); }`,
      `diffuseColor.rgb = vec3(0.2, 0.095, 0.034) * (0.5 + dot(diffuseColor.rgb, vec3(0.33)));`, { roughness: 0.42, metalness: 0.5 });
    const h = ch.hatFit || { y: 0, s: 1 }, hat = this.hat = new THREE.Group(); hat.position.set(0, (h.y || 0) + 0.035, h.z || 0); hat.scale.setScalar(h.s || 1);
    hat.add(whole([[G.lathe([[0.001, 0.15], [0.05, 0.148], [0.085, 0.13], [0.108, 0.095], [0.118, 0.045], [0.12, 0.012], [0.128, 0.004], [0.168, 0.012], [0.184, 0.026], [0.188, 0.03], [0.184, 0.02], [0.166, 0.002], [0.12, -0.006], [0.001, -0.006]]), BRONZE], [G.lathe([[0.121, 0.012], [0.1225, 0.014], [0.121, 0.044], [0.1195, 0.045]]), DARK], [G.box(0.05, 0.03, 0.01).translate(0.121, 0.03, 0).rotateY(0), DARK]], mat('metal'), 'npc-hat')); ch.head.add(hat);
    // a bow tie, and a chain across the waistcoat
    const tie = []; for (const s of [-1, 1]) tie.push([G.cone(0.03, 0.055, 4).rotateY(Math.PI / 4).scale(1, 1, 0.45).rotateZ(s * Math.PI / 2).translate(s * 0.03, 0, 0), BRONZE]); tie.push([G.ball(0.013, 8), DARK]);
    const L = ch.lampAt || { y: 0.2, z: 0.14 }, t = whole(tie, mat('metal'), 'npc-tie'); t.position.set(0, L.y + 0.055, L.z + 0.012); t.rotation.x = -0.25; ch.chest.add(t);
    this.posed = false; this.hatAt = null; this.s = undefined; footlight(ch.root, this.yaw0);
  }
  // the plinth, its brass plate, and the hat on the ground for your coins
  stand() {
    const P = [[G.lathe([[0.001, UP], [0.52, UP], [0.545, UP - 0.02], [0.545, UP - 0.075], [0.5, UP - 0.1], [0.455, UP - 0.13], [0.44, UP - 0.17], [0.44, 0.24], [0.47, 0.2], [0.53, 0.17], [0.555, 0.13], [0.555, 0.09], [0.6, 0.085], [0.6, -0.1]], 40), (x, y) => (y > UP - 0.1 || y < 0.2 ? '#b9b0a0' : '#a59c8c')]];
    const st = whole(P, mat('cloth'), 'npc-plinth'); this.obj.add(st);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.4445, 0.4445, 0.4, 28, 1, true, -0.85, 1.7), sheet(picture(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d9b36a'); g.addColorStop(0.5, '#b98a3e'); g.addColorStop(1, '#d9b36a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#6d4a17'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#3a240a'; c.textAlign = 'center'; c.font = '700 50px Georgia, serif'; c.fillText('THE MAN', w / 2, 76); c.fillText('WHO WON\'T MOVE', w / 2, 132); c.font = 'italic 33px Georgia, serif'; c.fillText('day 3. do not tickle.', w / 2, 200);
    }), { metalness: 0.5, roughness: 0.42 })); plate.position.y = 0.48; plate.name = 'npc-plate'; this.obj.add(plate);
    const cap = [[G.lathe([[0.001, 0.01], [0.105, 0.01], [0.12, 0.1], [0.128, 0.104], [0.19, 0.098], [0.19, 0.106], [0.125, 0.114], [0.112, 0.1], [0.098, 0.022], [0.001, 0.02]]), '#3a3128'], [G.lathe([[0.122, 0.07], [0.1255, 0.072], [0.129, 0.1], [0.126, 0.1]]), '#8a2f22']];
    for (let i = 0; i < 9; i++) cap.push([G.cyl(0.017, 0.017, 0.004, 10).rotateX(Math.sin(i * 7) * 0.5).translate(Math.cos(i * 2.4) * 0.06, 0.028 + (i % 3) * 0.006, Math.sin(i * 2.4) * 0.06), i % 3 ? '#d9a441' : '#c9ccd2']);
    // two little lanterns for the evening show
    const lan = [], glow = []; for (const x of [-0.36, 0.42]) { lan.push([G.cyl(0.05, 0.062, 0.03, 12).translate(x, 0.015, 0.74), DARK], [G.cone(0.062, 0.05, 12).translate(x, 0.155, 0.74), DARK], [G.ring(0.028, 0.005, 14, 6).translate(x, 0.2, 0.74), DARK]); for (let i = 0; i < 4; i++) lan.push([G.cyl(0.004, 0.004, 0.11, 6).translate(x + Math.cos(i * 1.571 + 0.8) * 0.045, 0.08, 0.74 + Math.sin(i * 1.571 + 0.8) * 0.045), DARK]); glow.push([G.cyl(0.032, 0.036, 0.1, 12).translate(x, 0.08, 0.74), '#ffe2b0']); }
    this.obj.add(whole(lan, mat('metal'), 'npc-lantern')); const gl = this.glow = whole(glow, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffb45e', emissiveIntensity: 0, roughness: 0.5 })), 'npc-lantern-glass'); gl.castShadow = false; this.obj.add(gl);
    const cp = whole(cap, mat('gloss'), 'npc-coins'); cp.position.set(0.02, 0.02, 1.0); this.obj.add(cp); footlight(this.obj, this.yaw0, 0.8);
  }
  // the pose: one hand on his lapel, the other pointing out the future, chin up. Struck once; after that nothing moves
  strike() {
    const ch = this.char, R = ch.arms[0], L = ch.arms[1]; ch.pose(0, 0, 0); ch.pose(0, 0, 0);
    this.obj.updateMatrixWorld(true);
    reach(ch, R, -0.5, UP + 1.5, 0.44, [0.7, -1, -0.1]); reach(ch, L, 0.06, UP + 1.2, 0.2, [1, -0.7, -0.2]);
    ch.head.rotation.x -= 0.14; ch.head.rotation.y += 0.12;
    this.rest = [ch.hips, ch.chest, ch.head, R.sh, R.el, L.sh, L.el].map(o => [o, o.quaternion.clone()]);
    this.obj.updateMatrixWorld(true);
    const at = (o, x, y, z) => { const v = o.localToWorld(new THREE.Vector3(x, y, z)); return { x: v.x, y: v.y, z: v.z }; }, up = (p, k) => ({ x: p.x, y: p.y + k, z: p.z });
    const el = at(R.el, 0, 0, 0), wr = at(R.el, 0, -R.fore, 0), sh = at(R.sh, 0, 0, 0), sl = at(L.sh, 0, 0, 0), mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
    this.perch = [at(this.hat, 0, 0.15, 0), up(mix(el, wr, 0.35), 0.045), up(wr, 0.05), up(mix(sh, el, 0.55), 0.055), up(sl, 0.055)]; this.nose = at(ch.head, 0, 0.005, 0.12);
    this.posed = true;
  }
  animate(dt, d, P, doneHere) {
    const ch = this.char, g = this.fun.g, S = g.surface; this.yaw = this.yaw0; this.obj.rotation.y = this.yaw0; this.waveT = 0;   // (he does not wave. He has thought about it)
    if (S) this.obj.position.y = S.height(this.x, this.z) || 0; ch.root.position.y = UP;
    this.glow.material.emissiveIntensity = U.uNight.value * 2.2;
    if (!ch.isAvatar) ch.pose(0, 0, 0); else if (!this.posed) this.strike();
    const Q = this.fun.quests, a = Q.active, on = a && a.def.giver === this.id && !a.st.have, dark = U.uNight.value > 0.6 || U.uSnow.value > 0.3 || U.uWet.value > 0.6;
    if (this.posed) this.act(dt);
    if (this.perch.length) this.birds.update(dt, on ? a.st.want || 0 : this.hush > 0 || dark ? 0 : doneHere ? 2 : 4, !!on); if (this.hush > 0) this.hush -= dt;
  }
  // the sneeze: s counts from the moment it starts
  sneeze() { this.s = 0; const f = this.fun; f.sfx.noise(0, 0.5, 500, 1500, 0.06, 'bandpass', 1.2); }
  act(dt) {
    const F = this.feather; if (F) { F.t += dt; const k = Math.min(1, F.t / 3.2), n = this.nose, sw = (1 - k) * 0.5; F.m.position.set(n.x + Math.sin(F.t * 2.6) * sw, n.y + 1.5 * (1 - k) + 0.01, n.z + Math.cos(F.t * 2.1) * sw * 0.6); F.m.rotation.set(Math.sin(F.t * 2.6) * 0.8 * (1 - k * 0.7), F.t, Math.cos(F.t * 2.2) * 0.7 * (1 - k * 0.7)); if (this.s > 0.75) this.dropFeather(true); }
    if (this.s === undefined) return; const s0 = this.s, s = this.s += dt, [hips, chest, head, rs, re, ls, le] = this.rest;
    const back = ease(s / 0.65) * (1 - ease((s - 0.68) / 0.1)), out = ease((s - 0.68) / 0.09) * (1 - ease((s - 1.15) / 0.75));
    const bend = (r, x, y = 0, z = 0) => { r[0].quaternion.copy(r[1]).multiply(_q.setFromEuler(_e.set(x, y, z, 'XYZ'))); };
    bend(chest, -0.26 * back + 0.75 * out); bend(head, -0.42 * back + 0.45 * out); bend(hips, -0.05 * back + 0.16 * out); bend(rs, 0.35 * back - 0.5 * out, 0, -0.4 * out); bend(re, 0); bend(ls, 0.2 * back - 0.4 * out, 0, 0.5 * out); bend(le, -0.2 * out);
    if (s0 < 0.72 && s >= 0.72) this.choo();
    // the hat goes up, and comes down not quite where it was
    const u = clamp((s - 0.72) / 1.25), H = this.hat, h = this.hatAt || (this.hatAt = H.position.clone()); H.position.set(h.x, h.y + Math.sin(u * Math.PI) * 1.15, h.z); H.rotation.set(u * Math.PI * 2 * (u < 1 ? 1 : 0), 0, 0.2 * ease(u * 1.2)); if (s0 < 1.97 && s >= 1.97) this.fun.sfx.tok();
    if (s > 2.4) { for (const r of this.rest) r[0].quaternion.copy(r[1]); this.s = undefined; }
  }
  choo() {
    const f = this.fun, n = this.nose, g = f.g, y = this.obj.position.y; this.birds.allOff(); this.hush = 14; f.sfx.noise(0, 0.28, 2600, 700, 0.4, 'bandpass', 0.7); f.sfx.tone(520, 0, 0.22, 'sawtooth', 0.09, 0.004, undefined, 150); f.sfx.thud();
    const dx = Math.sin(this.yaw0), dz = Math.cos(this.yaw0); f.fx.burst('confetti', n.x + dx * 0.1, n.y + y, n.z + dz * 0.1, 44, { speed: 5, size: 0.055, up: 0.2, vel: new THREE.Vector3(dx * 5, 0.6, dz * 5), colors: ['#c98d45', '#8a5a26', '#e2b36a'], life: 1.4 });
    const F = g.gadgets && g.gadgets.fx; if (F) F.dust(this.x, 0, this.z, 1, '#c9a066');
    const P = g.player, d = Math.hypot(P.pos.x - this.x, P.pos.z - this.z); if (d < 7 && !P.boarding && !P.riding && P.onGround) P.foot.m.launch(4.5);
  }
  dropFeather(off) {
    const g = this.fun.g; if (this.feather) { g.scene.remove(this.feather.m); this.feather = null; } if (off) return;
    const m = this.featherM || (this.featherM = whole([[G.strip([[0, 0, -0.07], [0, 0.012, 0], [0, 0, 0.08]], (u) => 0.018 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), { cup: 0.3 }), '#e6e8ec'], [G.tube([[0, 0.002, -0.1], [0, 0.014, 0], [0, 0.002, 0.08]], 0.0016, 8, 5), '#9aa0a8']], mat('sheet'), 'npc-feather')); m.scale.setScalar(1.7); g.scene.add(m); this.feather = { m, t: 0 };
  }
}

export default {
  id: 'statue',
  cast: {
    name: 'The Statue', role: 'Has not moved in three days', place: 'the Alma Mater', ...AT, voice: 4, up: UP, r: 0.62,
    look: look(1, 0, 0, 0, 2, 0, false, { av: 'm21', body: 1 }),
    make: (fun, d) => { const n = new Statue(fun, { ...d, prop: (ch) => n.dress(ch) }); return n; },
  },
  def: (Q) => {
    const fun = Q.fun, g = fun.g, me = () => Q.npcs.statue;
    return {
      title: 'The Man Who Won\'t Move', where: 'Alma Mater', reward: 200, timed: true,
      brief: 'Keep the pigeons off the statue for 40 seconds',
      intro: ['Don\'t look at me. Act natural. I have not moved in three days and I am <em>not</em> starting now.',
        'You are wondering how I talk without moving my lips. So am I. It is not going to last.',
        `The record is mine in <em>40 seconds</em>. But the pigeons think I am furniture, and my nose is ticklish. Run at them. Jump at them. ${K('A stomp', 'A <em>Stomp</em>')} clears the whole lawn.`],
      accept: `Here they come. ${K('Jump, then <kbd>C</kbd> without steering, is a stomp.', 'Tap Jump, let go of the stick, tap Stomp.')} Be terrible to them.`,
      remind: ['Why are you talking to a statue? PIGEONS.'],
      done: (st) => [
        { text: `Forty seconds! A world record! ${st.scared || 'No'} pigeons, and I felt nothing. I am marble. I am...`, on: () => { me().birds.allOff(); me().hush = 20; me().dropFeather(); } },
        { text: '...ah.' }, { text: '...aaAAH...', on: () => fun.sfx.noise(0, 0.7, 400, 1300, 0.05, 'bandpass', 1.4) },
        { text: '<em>CHOO!</em>', on: () => me().sneeze() },
        { text: 'You saw nothing. Nobody saw anything. Day one starts now. Here, take the coins.' }],
      after: ['Still not moving. Ask me how I feel. Bronze.', 'Do the pigeons ask about me?', { when: 'rain', t: 'If it rains much longer I am going to be a man in a wet suit.' }, { when: 'night', t: 'Nobody has come by for six hours and I have still not moved. That is called art.' }, { when: 'hat', t: 'A pigeon would love that hat. Speaking from experience.' }],
      fail: 'He twitched. Everybody saw. Talk to him to go again.',
      shot: () => { const y = me().obj.position.y, a = AT.yaw + 0.42; const wide = innerWidth > innerHeight; const D = wide ? 3.1 : 4.6; return [AT.x + Math.sin(a) * D, y + UP + 1.35, AT.z + Math.cos(a) * D, AT.x, y + UP + (wide ? 1.35 : 1.1), AT.z]; },
      begin(st) {
        st.t = HOLD; st.tk = new Tickle(); st.want = 0; st.scared = 0; const B = me().birds; if (B) { B.allOff(); B.onScare = () => { st.scared++; }; B.onSit = (s) => { fun.ui.callout(['On his hat!', 'On his arm!', 'On his hand!', 'On his arm!', 'On his shoulder!'][me().perch.indexOf(s)] || 'On him!', '#ff9a7a'); }; }
        st.off = bus.on('move', (e) => { if (e.planet || g.indoors) return; const B = me().birds; if (!B) return; if (e.k === 'stompland') { B.boom = { x: e.x, z: e.z, r: 7 }; } else if (e.k === 'land' && e.hard > 6) B.boom = { x: e.x, z: e.z, r: 3.4 }; });
      },
      tick(st, dt) {
        const n = me(), P = g.player.pos, d = Math.hypot(P.x - n.x, P.z - n.z);
        if (d > 45 || g.indoors) { Q.fail('You left, and the pigeons called their friends. Talk to him to go again.'); return; }
        st.t -= dt; const el = HOLD - st.t, on = n.birds ? n.birds.sitting() : 0; st.want = el < 1 ? 1 : Math.min(N - 1, 4 + Math.floor(el / 4)); st.on = on;
        const was = st.tk.v; st.tk.step(dt, on); if (was < 0.6 && st.tk.v >= 0.6) { fun.ui.callout('His nose is twitching!', '#ff9a7a'); fun.sfx.wrong(); }
        if (st.tk.v >= 1) { n.sneeze(); Q.fail(); return; }
        const s = Math.ceil(st.t); if (s <= 5 && s !== st.s && s > 0) fun.sfx.beep(); st.s = s;
        if (st.t <= 0) Q.finish();
      },
      objective: (st) => ({ label: 'Keep the pigeons off him', x: AT.x, z: AT.z, progress: `${Math.max(0, Math.ceil(st.t))} s · ${st.on ? `${st.on} on him! Tickle ${Math.round((st.tk ? st.tk.v : 0) * 100)}%` : `Tickle ${Math.round((st.tk ? st.tk.v : 0) * 100)}%`}`, frac: st.t / HOLD }),
      cleanup(st) { if (st.off) st.off(); const B = me().birds; if (B) B.onScare = B.onSit = null; },
    };
  },
};
