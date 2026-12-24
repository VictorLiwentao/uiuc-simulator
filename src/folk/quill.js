// Professor Quill, emeritus: very small, very dignified, and lately without a hat. The hat blew off, he says; the hat says it
// left. It hops from lamp post to roof when you come near, waits up there for company, gets bored, teases, and in the end
// goes home on your head.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { Folk } from './person.js';
import { reach } from '../player.js';
import { say as K } from '../input.js';
import { G, whole, mat, repaint, footlight, lantern, clamp, ease, wrap } from './craft.js';
import { Chase, PERCHES } from './rules.js';

const AT = { x: -90, z: 29, yaw: -2.4 };
const HAT = '#6d7a3f', BAND = '#7c2436';

// ---------------------------------------------------------------- the hat: felt, a wine-red band, and a feather that says how it feels
class Hat {
  constructor(n) {
    this.n = n; this.g = n.fun.g; const m = this.m = new THREE.Group(); m.name = 'npc-quillhat'; const w = this.w = new THREE.Group(); m.add(w);
    const N = 40, crown = G.lathe([[0.001, 0.098], [0.03, 0.1], [0.062, 0.116], [0.085, 0.122], [0.098, 0.112], [0.106, 0.075], [0.114, 0.03], [0.118, 0.004], [0.112, 0.0]], N), P = crown.attributes.position;   // (a crease along the top, pinched in front)
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = clamp((y - 0.05) / 0.07); P.setXYZ(i, x * (1 - 0.32 * t * clamp(z / 0.1)), y - 0.03 * t * Math.exp(-((x / 0.028) ** 2)) + 0.012 * t * clamp(-z / 0.1), z * 1.13); } crown.computeVertexNormals();
    const brim = G.lathe([[0.112, 0.006], [0.15, 0.002], [0.185, 0.006], [0.197, 0.012], [0.198, 0.006], [0.185, -0.002], [0.15, -0.006], [0.112, -0.003]], N), B = brim.attributes.position; for (let i = 0; i < B.count; i++) { const x = B.getX(i), z = B.getZ(i), r = Math.hypot(x, z), k = clamp((r - 0.115) / 0.08), a = Math.atan2(z, x); B.setXYZ(i, x, B.getY(i) + k * (0.034 * Math.cos(a) ** 2 - 0.03 * clamp(Math.sin(a))), z * 1.1); } brim.computeVertexNormals();
    w.add(whole([[crown, HAT], [brim, (x, y, z) => (Math.hypot(x, z / 1.1) > 0.19 ? '#56612f' : HAT)], [G.lathe([[0.1155, 0.004], [0.1185, 0.006], [0.1125, 0.036], [0.11, 0.036]], N).scale(1, 1, 1.13), BAND], [G.box(0.03, 0.026, 0.02).translate(0.113, 0.02, -0.03), BAND]], mat('sheet'), 'npc-quillhat'));
    const F = this.f = new THREE.Group(); F.position.set(0.118, 0.018, -0.03); F.add(whole([[G.strip([[0, 0, 0], [0.012, 0.09, -0.02], [0.004, 0.18, -0.07]], (u) => 0.021 * Math.sin(Math.PI * clamp(0.12 + u * 0.9)), { side: [0, 0.2, 1], cup: 0.2 }), (x, y) => (y > 0.135 ? '#f7ecd2' : y > 0.115 ? '#23315e' : '#e2552b')], [G.tube([[0, -0.02, 0.004], [0.012, 0.09, -0.02], [0.004, 0.18, -0.07]], 0.0018, 10, 5), '#f7ecd2']], mat('sheet'), 'npc-feather')); w.add(F);
    this.size = 1; this.pos = new THREE.Vector3(); this.yaw = 0; this.mode = 'home'; this.u = 0; this.t = 0; this.g.scene.add(m);
    // (seen from the ground: a badge over it, as over everybody who wants something)
    const mk = this.badge = n.fun.fx.marker('!'), cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#0d1a30'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.lineWidth = 7; c.strokeStyle = '#ffc857'; c.stroke(); c.fillStyle = '#ffc857'; c.beginPath(); c.ellipse(64, 82, 40, 10, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(40, 40, 52, 42); c.quadraticCurveTo(64, 50, 76, 42); c.quadraticCurveTo(88, 40, 88, 80); c.fill(); c.strokeStyle = '#ff7a3c'; c.lineWidth = 6; c.beginPath(); c.moveTo(86, 74); c.quadraticCurveTo(100, 50, 92, 28); c.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; mk.material.map = t; mk.visible = false; this.g.scene.add(mk);
  }
  top(p) { return p.roof ? this.n.fun.quests.roofY(p.x, p.z) + 0.03 : (p.y || 0) + ((this.g.surface && this.g.surface.height(p.x, p.z)) || 0); }
  sit(p) { this.post(p); this.p = p; this.mode = 'sit'; this.free(); this.pos.set(p.x, this.top(p), p.z); this.size = 1.9; }
  free() { if (this.m.parent !== this.g.scene) { this.m.updateWorldMatrix(true, false); this.m.getWorldPosition(this.pos); this.g.scene.add(this.m); this.m.quaternion.identity(); } }
  // a lamp post that stands a step further along than it did: the hat sits on the post
  post(p) { const L = p.on === 'lamp' && !p.found && this.g.lamps && this.g.lamps.lamps; if (!L || !L.length) return p; let b = null, bd = 3; for (const l of L) { const d = Math.hypot(l.x - p.x, l.z - p.z); if (d < bd) { bd = d; b = l; } } if (b) { p.x = b.x; p.z = b.z; } p.found = true; return p; }
  // off to p; from where it is now
  hop(p, then = 'sit') { this.free(); this.post(p); this.p = p; this.mode = 'fly'; this.u = 0; this.then = then; this.a = this.pos.clone(); this.s0 = this.size; const y = this.top(p), d = Math.hypot(p.x - this.a.x, p.z - this.a.z); this.b = new THREE.Vector3(p.x, y, p.z); this.T = Math.max(0.9, 0.7 + d / 22); this.h = Math.max(3, d * 0.16) + Math.max(0, y - this.a.y) * 0.18; this.n.fun.sfx.whoosh(); }
  // onto somebody's head (a Character): it follows it there, however it moves
  jump(ch, then) { this.free(); this.ch = ch; this.mode = 'jump'; this.u = 0; this.a = this.pos.clone(); this.s0 = this.size; this.then = then; this.n.fun.sfx.whoosh(); }
  headAt(ch, v) { const h = ch.hatFit || {}; return ch.head.localToWorld(v.set(0, (h.y || 0) + 0.05 + (this.over(ch) ? 0.12 : 0), h.z || 0)); }
  over(ch) { return ch !== this.n.char && this.n.fun.s.eq && this.n.fun.s.eq.hat && this.n.fun.s.eq.hat !== 'nohat'; }   // (on top of the one you wear)
  wear(ch) { const h = ch.hatFit || {}; ch.head.add(this.m); this.m.position.set(0, (h.y || 0) + 0.05 + (this.over(ch) ? 0.12 : 0), h.z || 0); this.m.rotation.set(-0.06, 0, 0.05); this.m.scale.setScalar((h.s || 1) * 0.98); this.w.position.set(0, 0, 0); this.w.rotation.set(0, 0, 0); this.w.scale.set(1, 1, 1); this.ch = ch; this.mode = 'worn'; }
  update(dt, P) {
    const m = this.m, w = this.w, t = this.t += dt; this.badge.visible = this.mode === 'sit' && !!this.loose;
    if (this.mode === 'worn') { this.f.rotation.set(0, 0, -0.15 + 0.12 * Math.sin(t * 2.3)); if (!m.parent || !this.ch.head.parent) { if (this.ch === this.n.char) this.wear(this.n.char); } this.tip = Math.max(0, (this.tip || 0) - dt); w.position.y = 0.1 * Math.sin(Math.PI * clamp(this.tip / 0.9)); w.rotation.x = 0.5 * Math.sin(Math.PI * clamp(this.tip / 0.9)); return; }
    if (this.mode === 'fly' || this.mode === 'jump') {
      const J = this.mode === 'jump'; this.u = Math.min(1, this.u + dt / (J ? 0.75 : this.T)); const u = this.u, e = J ? u : ease(u) * 0.6 + u * 0.4; if (J) this.headAt(this.ch, this.b || (this.b = new THREE.Vector3()));
      this.pos.lerpVectors(this.a, this.b, e); this.pos.y += Math.sin(Math.PI * e) * (J ? 1.5 : this.h); this.size = this.s0 + ((J ? 1 : this.p.last ? 1.25 : 1.9) - this.s0) * u; w.rotation.set(0.35 * Math.sin(u * 9), u * Math.PI * (J ? 2 : 2 * Math.round(this.T * 1.6)), 0.3 * Math.sin(u * 7)); w.scale.set(1, 1, 1); w.position.y = 0;
      this.sp = (this.sp || 0) - dt; if (this.sp < 0) { this.sp = 0.05; this.n.fun.fx.emit('spark', this.pos.x, this.pos.y + 0.1, this.pos.z, { speed: 0.5, size: 0.16, life: 0.8, colors: ['#ffd98a', '#ffb347'] }); }
      if (u >= 1) { if (J) { this.wear(this.ch); this.n.fun.sfx.tok(); if (this.then) this.then(); return; } this.mode = 'sit'; this.land = 0.5; this.n.fun.sfx.tok(); }
    } else {   // sitting: it looks round for you, leans out, and trembles when you are nearly there
      const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz, P.y - this.pos.y), near = clamp(1 - (d - 3.5) / 9), peek = Math.sin(t * 0.7) > 0.3 ? 1 : 0; this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 5); this.pk = (this.pk || 0) + (peek - (this.pk || 0)) * Math.min(1, dt * 6); this.land = Math.max(0, (this.land || 0) - dt);
      const sq = 1 - 0.32 * Math.sin(Math.PI * clamp(this.land / 0.5)) - near * 0.07 * (1 + Math.sin(t * 17)) * 0.5, tired = this.p.last ? 1 : 0; w.rotation.set(0.3 * this.pk * (1 - tired) + near * 0.12, this.yaw, (0.16 * Math.sin(t * 2.1) + near * 0.06 * Math.sin(t * 31)) * (1 - tired * 0.7)); w.scale.set(2 - sq, sq * (1 - tired * 0.12 * (1 + Math.sin(t * 5))), 2 - sq); w.position.y = 0.05 * Math.abs(Math.sin(t * 4.2)) * (1 - tired);
      this.f.rotation.set(0, 0, -0.5 * tired + 0.3 * Math.sin(t * 3) + near * 0.4 * Math.sin(t * 23));
    }
    m.position.copy(this.pos); m.scale.setScalar(this.size); this.badge.position.set(this.pos.x, this.pos.y + 0.55 + 0.12 * Math.abs(Math.sin(t * 3)), this.pos.z);
  }
}

// ---------------------------------------------------------------- the professor
class Quill extends Folk {
  build() { super.build(); this.obj.add(lantern(0.42, 0.16)); }
  dress(ch) {
    ch.root.scale.setScalar(0.84); repaint(ch, 'emeritus', null, 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), vec3(1.0), 0.82);');
    const h = ch.hatFit || { y: 0, z: 0, s: 1 }, H = new THREE.Group(); H.position.set(0, h.y || 0, h.z || 0); H.scale.setScalar(h.s || 1);
    // white hair that has had no hat over it, two eyebrows with tenure, gold spectacles and a small beard
    const W = ['#cfccc4', '#bdb9b0', '#dedbd3', '#c6c2b8'], hr = []; let k = 0; const lock = (P, w, o) => hr.push([G.strip(P, (u) => w * (0.55 + 0.45 * Math.sin(Math.PI * clamp(u * 1.3))) * (1 - u * u * 0.92), { n: 8, m: 2, cup: 0.5, ...o }), W[k++ % 4]]);
    for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const a = (i * 0.618) % 1, b = (i * 0.383) % 1, y = -0.012 + a * 0.062, z = 0.022 - b * 0.085, l = 0.045 + 0.05 * ((i * 7) % 11) / 10, up = 0.004 + 0.034 * ((i * 5) % 7) / 6 + a * 0.016; lock([[s * 0.077, y, z], [s * (0.081 + l * 0.55), y + up, z - 0.008 - b * 0.012], [s * (0.08 + l), y + up * 0.8 - 0.012 * (i % 3), z - 0.02 - b * 0.03]], 0.0072, { side: [0, 1, 0.4 - b] }); }
    for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2.2; lock([[Math.sin(a) * 0.076, -0.01 + 0.012 * (i % 3), -0.05 - Math.cos(a) * 0.036], [Math.sin(a) * 0.092, -0.028, -0.052 - Math.cos(a) * 0.055], [Math.sin(a) * 0.1, -0.062 - 0.01 * (i % 2), -0.05 - Math.cos(a) * 0.056]], 0.0095, { side: [Math.cos(a), 0, Math.sin(a)] }); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) lock([[s * (0.013 + i * 0.0045), -0.009 + 0.004 * Math.sin(i * 0.35), 0.105 - i * 0.0016], [s * (0.02 + i * 0.0055), 0.001 + 0.002 * (i % 2), 0.114 - i * 0.003], [s * (0.031 + i * 0.0058), 0.001 - i * 0.0014, 0.114 - i * 0.0048]], 0.0034, { side: [0, 1, 0] });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const x = (i - (8 - r) / 2) * 0.0066, z = 0.088 - Math.abs(x) * 0.55 - r * 0.007; lock([[x, -0.108 - r * 0.005, z], [x * 0.95, -0.128 - r * 0.005, z + 0.007], [x * 0.35, -0.156 + Math.abs(x) * 0.7, z + 0.004]], 0.0046, { side: [1, 0, 0] }); }
    H.add(whole(hr, mat('sheet'), 'npc-whitehair'));
    const gl = []; for (const s of [-1, 1]) gl.push([G.ring(0.0215, 0.0017, 24, 6).translate(s * 0.031, 0.0, 0.112), '#d9a441'], [G.tube([[s * 0.052, 0.003, 0.11], [s * 0.076, 0.004, 0.07], [s * 0.08, 0.0, 0.0]], 0.0014, 8, 5), '#d9a441']); gl.push([G.tube([[-0.0095, 0.002, 0.113], [0, 0.007, 0.117], [0.0095, 0.002, 0.113]], 0.0015, 6, 5), '#d9a441']); { const m = whole(gl, mat('metal'), 'npc-spectacles'); m.position.y = -0.034; H.add(m); } ch.head.add(H);
    // a scarf in the colours, wound once and forgotten; a cane with a brass collar
    const O = '#e2602a', B = '#1f2f5c', bars = (v) => (Math.floor(v * 11) % 2 ? O : B), sc = [], L = ch.lampAt || { y: 0.3, z: 0.12 }, Y = L.y + 0.095;
    const ring = new THREE.TorusGeometry(0.093, 0.036, 12, 44).rotateX(Math.PI / 2).scale(1.05, 0.95, 1.0), R = ring.attributes.position; for (let i = 0; i < R.count; i++) { const a = Math.atan2(R.getX(i), R.getZ(i)); R.setY(i, R.getY(i) - 0.045 * clamp(Math.cos(a)) + 0.006 * Math.sin(a * 9)); } ring.computeVertexNormals(); sc.push([ring.translate(0, Y, 0.0), (x, y, z) => bars((Math.atan2(x, z) + 3.2) / 4)]);
    const tail = (x, len, z0) => G.strip([[x * 0.5, Y - 0.05, z0], [x, Y - 0.12, z0 + 0.035], [x * 1.1, Y - 0.12 - len * 0.5, z0 + 0.045], [x * 1.25, Y - 0.12 - len, z0 + 0.03]], () => 0.052, { side: [1, 0, 0.15], cup: 0.16, n: 40, m: 4 });
    sc.push([tail(0.055, 0.5, L.z + 0.012), (x, y) => bars(y * 1.6 + 4)], [tail(-0.05, 0.34, L.z + 0.02), (x, y) => bars(y * 1.6 + 4.05)]);
    for (const [x, len] of [[0.055, 0.5], [-0.05, 0.34]]) for (let i = 0; i < 9; i++) sc.push([G.cyl(0.0035, 0.002, 0.05, 5).translate(x * 1.25 + (i - 4) * 0.0115, Y - 0.142 - len, L.z + (x > 0 ? 0 : 0.008) + 0.044), i % 2 ? O : B]);
    ch.chest.add(whole(sc, mat('sheet'), 'npc-scarf'));
    const cn = this.cane = whole([[G.tube([[0, -0.86, 0], [0, -0.4, 0], [0, -0.02, 0], [0, 0.05, 0.015], [0, 0.075, 0.055], [0, 0.05, 0.095], [0, 0.015, 0.1]], 0.0115, 34, 10), '#5a3219'], [G.cyl(0.0145, 0.0145, 0.03, 14).translate(0, -0.08, 0), '#d9a441'], [G.cyl(0.0125, 0.011, 0.04, 12).translate(0, -0.86, 0), '#1d1d1f']], mat('gloss'), 'npc-cane'); this.obj.add(cn);
    if (!this.hat) this.hat = new Hat(this); if (this.fun.quests && this.fun.quests.isDone('quill')) this.hat.wear(ch); else if (this.hat.mode === 'home') this.hat.sit(PERCHES[0]);
    footlight(ch.root, this.yaw0, 0.5);
  }
  animate(dt, d, P, doneHere) {
    super.animate(dt, d, P, doneHere); const ch = this.char, H = this.hat; if (!H) return; const Q = this.fun.quests, on = Q.active && Q.active.def.giver === this.id;
    // the hat lives with the request; without one it sits on its lamp, or on his head
    if (!on && !doneHere && H.mode !== 'jump' && !(H.mode === 'sit' && H.p === PERCHES[0]) && !(H.mode === 'fly' && H.p === PERCHES[0])) H.hop(PERCHES[0]);
    if (!on && doneHere && H.mode !== 'jump' && !(H.mode === 'worn' && H.ch === ch)) H.wear(ch);
    H.loose = on; if (doneHere && this.waveT > 1.95) H.tip = 0.9;   // (it greets you too)
    if (!ch.isAvatar) return;
    // both hands on the cane; when he waves, one
    const y = 0.8; this.cane.position.set(-0.05, y + 0.02, 0.27); this.cane.rotation.y = 0.5; if (this.waveT <= 0) reach(ch, ch.arms[1], 0.0, y + 0.075, 0.27, [1, -0.6, -0.4]); reach(ch, ch.arms[0], -0.07, y + 0.055, 0.27, [1, -0.6, -0.4]); if (this.waveT <= 0) ch.head.rotateX(-0.08);
  }
  update(dt, P, doneHere) { const d = super.update(dt, P, doneHere); if (this.hat) { this.hat.update(dt, P); } return d; }
  things() { const H = this.hat; if (!H) return super.things(); if (H.mode === 'worn') { H.m.visible = true; return super.things(); } return this.own || (this.own = [H.m]); }
}

const SAYS = [['The hat', 'waves. Then it leaves.'], ['The hat', 'pretends to be a chimney. It is quite good at it.'], ['The hat', 'tips itself. Politely. At YOU.'], ['The hat', 'has seen the view and would like another.'], ['The hat', 'is out of breath. Hats have breath?']];
const BORES = ['got bored and went on without you.', 'yawned. You wouldn\'t think it could.', 'has a schedule, apparently.', 'gave up on you and moved to a nicer roof.'];
export default {
  id: 'quill',
  cast: {
    name: 'Professor Quill', role: 'Emeritus, hatless', place: 'Lincoln Hall', ...AT, voice: 6, tall: 1.8,
    look: look(1, 0, 3, 2, 2, 0, false, { av: 'm13', body: 1 }),
    make: (fun, d) => { const n = new Quill(fun, { ...d, prop: (ch) => n.dress(ch) }); return n; },
  },
  def: (Q) => {
    const fun = Q.fun, g = fun.g, me = () => Q.npcs.quill;
    return {
      title: 'A Hat in the Wind', where: 'Lincoln Hall', reward: 250,
      brief: 'Chase Professor Quill\'s hat over the roofs until it gives up',
      intro: ['Do not look up. If it sees you looking it gets <em>ideas</em>. My hat is on that lamp post.',
        'It says the wind took it. There was no wind. After fifty-one years one knows when one is being <em>left</em>.',
        'It hops when you come near. It likes roofs, and company. Would you go up and fetch it? I am emeritus. I no longer climb.'],
      accept: K('Your hoverboard (<kbd>V</kbd>) will do for the roofs, or that Illini Suit (<kbd>R</kbd>). Be firm. It respects nobody, but it does get tired.', 'Your hoverboard will do for the roofs, or that Illini Suit. Be firm. It respects nobody, but it does get tired.'),
      later: 'Quite so. One does not hurry a hat.',
      remind: ['Still up there? Do not run at it. Well. Run at it.', 'It is not a bad hat. It fell in with some kites.'],
      done: ['You have it! Is it hurt? ...Is it <em>laughing</em>?', 'Fifty-one years I taught people to think. That hat only ever learned to <em>leave</em>.', { text: 'We shall say no more about it. Good day.', on: () => { me().hat.tip = 0.9; } }],
      after: ['We are not speaking, the hat and I. It started it.', 'It has asked after you. I said you were busy.', { when: 'night', t: 'It goes out at night. I pretend to be asleep.' }, { when: 'hat', t: 'My hat would like to know where your hat went to school.' }, { when: 'king', t: 'You met a king? Did he keep his hat on? One would like to know it is possible.' }, { when: 'rain', t: 'It likes the rain. It is only pretending to protect me.' }],
      begin(st) { st.c = new Chase(); const n = me(); st.t = 0; if (n.hat) { n.hat.hop(PERCHES[0]); } },
      tick(st, dt) {
        const n = me(), H = n.hat; if (!H || g.indoors || st.have) return; st.t += dt; const P = g.player.pos, p = st.c.at;
        if (st.head) return; if (H.mode !== 'sit' || H.p !== p) { if (H.mode === 'sit') H.hop(p); return; }
        if (p.roof && Math.abs(H.top(p) - H.pos.y) > 0.3) H.pos.y = H.top(p);   // (the roof as it is drawn now)
        const flat = Math.hypot(P.x - H.pos.x, P.z - H.pos.z), k = st.c.step(dt, Math.hypot(flat, P.y + 1 - H.pos.y), flat); if (!k) return;
        if (k === 'head') { st.head = true; H.jump(g.player.char, () => { fun.sfx.itemGet && fun.sfx.itemGet(); Q.ready(st, 'It chose you', 'A hat, on your head', 'It says it was never lost. Bring it home to Professor Quill.'); }); return; }
        const i = st.c.i - 1, S = SAYS[i % SAYS.length]; H.hop(st.c.at); if (k === 'hop') { fun.ui.callout(['Hop!', 'Off it goes!', 'So close!', 'Again!', 'It\'s getting tired!'][i % 5], '#ffd28a'); fun.sfx.coin(); g.hud.toast(...S, 3200); } else g.hud.toast('The hat', BORES[i % BORES.length], 3200);
      },
      objective(st) { const p = st.c.at; return { label: p.last ? 'The hat has sat down. Go up to it' : `Get close to the hat${p.roof ? ' on ' + p.on : ' on the lamp post'}`, x: p.x, z: p.z, progress: `Hop ${Math.min(st.c.i + 1, PERCHES.length)} of ${PERCHES.length}`, frac: st.c.i / (PERCHES.length - 1) }; },
      cleanup(st) { const n = me(), H = n.hat; if (H && st.head && H.mode === 'worn') H.jump(n.char); },   // (off your head and onto his; if you gave up, it is gone again a second later)
    };
  },
};
