// Mayor Chestnut: a squirrel in a top hat and a sash, on a soapbox on the Main Quad, up for re-election; and Priya, his intern,
// who translates, a little more politely than it was said. He needs three endorsements from people you have helped. The
// request runs along while you help somebody (def.side), so it is also the way to meet them. Turnout: eleven squirrels.
// Afterwards his poster stays up on the lamp posts of the Quad.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { Folk } from './person.js';
import { reach } from '../player.js';
import { G, whole, mat, picture, sheet, footlight, lantern, clamp, wrap } from './craft.js';
import { POSES } from '../acts/squirrels.js';
import { NEED, VOTES, canAsk } from './votes.js';

const STAGE = { x: 0, z: 0, yaw: 2.16 }, FX = Math.sin(STAGE.yaw), FZ = Math.cos(STAGE.yaw), RX = Math.cos(STAGE.yaw), RZ = -Math.sin(STAGE.yaw);
const at = (r, f) => [STAGE.x + RX * r + FX * f, STAGE.z + RZ * r + FZ * f];   // (r: to his left, f: in front of the box)
const [PX, PZ] = at(-1.05, 0.1), TOP = 0.76, VOTERS = 11, QUAD = [-48, -165, 48, 132];
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

// the poster: himself, by an artist who likes him. won: what it says once he has won
function poster(c, w, h, won) {
  const k = w / 256; c.save(); c.scale(k, k); const H = h / k; c.fillStyle = '#f6ecd3'; c.fillRect(0, 0, 256, H); c.fillStyle = '#17305f'; c.fillRect(0, 0, 256, 62); c.fillStyle = '#fff6dc'; c.textAlign = 'center'; c.font = '900 34px Georgia, serif'; c.fillText(won ? 'RE-ELECTED' : 'VOTE', 128, 43);
  c.save(); c.beginPath(); c.rect(0, 62, 256, H - 132); c.clip(); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#f3a05a' : '#f8c07a'; c.beginPath(); c.moveTo(128, 190); c.arc(128, 190, 300, i / 24 * 6.2832, (i + 1) / 24 * 6.2832); c.fill(); }
  const E = (x, y, a, b, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  E(196, 200, 30, 74, '#8c4a22', 0.25); E(204, 150, 26, 30, '#a55a2a', 0.5); E(128, 292, 66, 78, '#a55a2a'); E(128, 300, 38, 66, '#f1dcb6'); E(96, 146, 13, 22, '#a55a2a', -0.25); E(160, 146, 13, 22, '#a55a2a', 0.25); E(128, 188, 50, 45, '#b2642f'); E(128, 207, 31, 23, '#f1dcb6'); E(108, 180, 9, 11, '#1a1210'); E(148, 180, 9, 11, '#1a1210'); E(111, 176, 3, 3.4, '#fff'); E(151, 176, 3, 3.4, '#fff'); E(128, 197, 7, 5, '#3a2018');
  c.strokeStyle = '#3a2018'; c.lineWidth = 3; c.beginPath(); c.moveTo(116, 210); c.quadraticCurveTo(128, 219, 140, 210); c.stroke(); E(128, 148, 54, 10, '#1b1c22'); c.fillStyle = '#1b1c22'; c.fillRect(94, 84, 68, 64); E(128, 84, 34, 7, '#2b2d36'); c.fillStyle = '#e2602a'; c.fillRect(94, 126, 68, 13);
  c.save(); c.translate(128, 290); c.rotate(-0.75); c.fillStyle = '#e2602a'; c.fillRect(-120, -13, 240, 26); c.fillStyle = '#fff'; c.font = '800 17px "Trebuchet MS", sans-serif'; c.fillText('M A Y O R', 0, 6); c.restore(); c.restore();
  c.fillStyle = '#e2602a'; c.fillRect(0, H - 70, 256, 70); c.fillStyle = '#fff6dc'; c.font = '900 31px Georgia, serif'; c.fillText(won ? 'FOUR MORE' : 'CHESTNUT', 128, H - 39); c.font = '900 22px Georgia, serif'; c.fillText(won ? 'ACORNS' : 'A NUT YOU KNOW', 128, H - 13); c.restore();
}

class Mayor extends Folk {
  constructor(fun, d) { super(fun, d); const C = fun.g.collision, [x, z] = at(0, 0); if (C.addCircle) C.addCircle(x, z, 0.5, 0.8); this.g = fun.g; this.say = 0; this.posted = false; }
  // the platform, once somebody comes near
  build() {
    super.build(); const g = this.g, S = this.stage = new THREE.Group(), y = this.y = (g.surface && g.surface.height(STAGE.x, STAGE.z)) || 0; S.position.set(STAGE.x, y, STAGE.z); S.rotation.y = STAGE.yaw; S.name = 'npc-stage';
    // two soapboxes, honest planks, and bunting
    const W = ['#b98450', '#a9743f', '#c4925e', '#b07a45'], P = []; const crate = (w, h, d, y0, r) => { const put = (q) => q.rotateY(r).translate(0, y0, 0), n = Math.round(h / 0.115); for (let i = 0; i < n; i++) { const yy = (i + 0.5) / n * h; for (const s of [-1, 1]) P.push([put(G.box(w, h / n - 0.012, 0.022).translate(0, yy, s * (d / 2 - 0.011))), W[(i + (s > 0 ? 1 : 0)) % 4]], [put(G.box(0.022, h / n - 0.012, d - 0.044).translate(s * (w / 2 - 0.011), yy, 0)), W[(i + 2) % 4]]); } for (const a of [-1, 1]) for (const b of [-1, 1]) P.push([put(G.box(0.045, h - 0.01, 0.045).translate(a * (w / 2 - 0.034), h / 2, b * (d / 2 - 0.034))), '#8a5c30']); for (let i = 0; i < 5; i++) P.push([put(G.box(w + 0.02, 0.022, (d + 0.02) / 5 - 0.008).translate(0, h + 0.005, ((i + 0.5) / 5 - 0.5) * (d + 0.02))), W[i % 4]]); };
    crate(0.86, 0.42, 0.66, 0, 0); crate(0.6, 0.3, 0.48, 0.435, 0.12);
    const flag = ['#e2602a', '#fbf3df', '#20345f']; for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.285; for (let r = 0; r < 3; r++) P.push([new THREE.RingGeometry(0.045 + r * 0.032, 0.077 + r * 0.032, 22, 1, Math.PI, Math.PI).translate(x, 0.41, 0.342 + 0.002 * r), flag[(r + i) % 3]], [new THREE.RingGeometry(0.0, 0.045, 14, 1, Math.PI, Math.PI).translate(x, 0.41, 0.341), flag[(i + 2) % 3]]); }
    // a microphone, for the look of it
    P.push([G.tube([[0.2, TOP, 0.1], [0.2, TOP + 0.3, 0.12], [0.15, TOP + 0.43, 0.17], [0.09, TOP + 0.47, 0.2]], 0.006, 18, 6), '#2b2e33'], [G.cyl(0.05, 0.055, 0.015, 18).translate(0.2, TOP + 0.008, 0.1), '#2b2e33'], [G.ball(0.026, 12).translate(0.075, TOP + 0.475, 0.205), '#83898f'], [G.cyl(0.017, 0.013, 0.06, 12).rotateZ(1.2).rotateY(-0.7).translate(0.1, TOP + 0.468, 0.19), '#2b2e33']);
    // the poles of the banner
    for (const s of [-1, 1]) P.push([G.cyl(0.019, 0.022, 2.35, 10).translate(s * 0.95, 1.17, -0.55), '#d8cdb4'], [G.ball(0.036, 10).translate(s * 0.95, 2.37, -0.55), '#d9a441'], [G.cyl(0.16, 0.18, 0.05, 18).translate(s * 0.95, 0.025, -0.55), '#4b4f57']);
    const box = whole(P, mat('sheet'), 'npc-soapbox'); S.add(box);
    // banner and poster share one picture; it is painted again when he has won
    this.cv = document.createElement('canvas'); this.cv.width = 1024; this.cv.height = 512; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const cut = (q, u0, v0, u1, v1) => { const U = q.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u0 + U.getX(i) * (u1 - u0), v0 + U.getY(i) * (v1 - v0)); return q; };
    const ban = new THREE.PlaneGeometry(1.9, 0.5, 24, 4), B = ban.attributes.position; for (let i = 0; i < B.count; i++) { const x = B.getX(i), yy = B.getY(i); B.setXYZ(i, x, yy - 0.05 * Math.cos(x / 0.95 * 1.571) * (0.6 + yy), 0.035 * Math.sin(x * 5.2)); } ban.computeVertexNormals();
    this.paperM = sheet(this.tex, { side: THREE.DoubleSide }); S.add(whole([cut(ban.translate(0, 2.0, -0.55), 0, 0.5, 1, 1), cut(new THREE.PlaneGeometry(0.29, 0.4).rotateX(-0.06).translate(0, 0.22, 0.352), 0.0, 0, 0.36, 0.5)].map(q => { const n = q.attributes.position.count; q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return q; }), this.paperM, 'npc-banner')); this.paint(this.fun.quests.isDone('mayor'));
    S.add(lantern(0.62, 0.42), lantern(-0.55, 0.45)); footlight(S, STAGE.yaw, 0.7); g.scene.add(S); this.crowd();
  }
  paint(won) {
    const c = this.cv.getContext('2d'), w = 1024, h = 512; c.clearRect(0, 0, w, h); c.fillStyle = '#f6ecd3'; c.fillRect(0, 0, w, h); c.fillStyle = '#17305f'; c.fillRect(0, 0, w, 28); c.fillRect(0, 228, w, 28); c.fillStyle = '#e2602a'; c.textAlign = 'center'; c.font = '900 128px Georgia, serif'; c.fillText(won ? 'FOUR MORE ACORNS' : 'VOTE SQUIRREL', w / 2, 172, w - 60);
    c.save(); c.translate(0, 256); c.beginPath(); c.rect(0, 0, 368, 256); c.clip(); c.scale(368 / 256, 256 / 352); poster(c, 256, 352, won); c.restore(); this.tex.needsUpdate = true;
  }
  // himself and the voters: squirrels of the campus's own kind, drawn together
  crowd() {
    const sq = this.g.activities && this.g.activities.squirrels; if (!sq || !sq.troupe || this.T) return; this.sq = sq; const T = this.T = sq.troupe(VOTERS + 1, { surf: 'ground' }); this.g.scene.add(T.mesh); T.mesh.castShadow = false; this.V = T.list.slice(0, VOTERS); this.M = T.list[VOTERS];
    this.V.forEach((s, i) => { const row = i < 5 ? 0 : 1, k = row ? i - 5 : i, n = row ? 6 : 5, a = (k - (n - 1) / 2) * (row ? 0.4 : 0.44) + 0.28, r = row ? 3.0 : 2.15; s.home = at(Math.sin(a) * r, Math.cos(a) * r); s.far = at(Math.sin(a * 1.5) * 15, Math.cos(a * 1.5) * 15); s.scale = 1.12 + (i % 4) * 0.09; s.fan = i === 1 || i === 3 || i === 7; const p = s.fan ? s.home : s.far; s.wp.set(p[0], this.y, p[1]); s.hidden = !s.fan; s.tgt = Float32Array.from(POSES.SIT); s.wait = i * 0.13; });
    for (const k of ['iCoatA', 'iCoatB', 'iCoatC']) { const a = T.mesh.geometry.getAttribute(k); a.copyAt(VOTERS, a, 0); if (k === 'iCoatA') a.setXYZ(VOTERS, 0.36, 0.115, 0.035); a.needsUpdate = true; }   // (chestnut, as his name says)
    const M = this.M; M.scale = 2.75; M.tgt = Float32Array.from(POSES.SIT); M.wp.set(...[at(0.02, -0.03)].flatMap(([x, z]) => [x, this.y + TOP, z])); M.q.setFromAxisAngle(Y, STAGE.yaw); M.yaw = STAGE.yaw;
    // the hat and the sash of office, on his own bones
    const hat = whole([[G.lathe([[0.001, 0.046], [0.0215, 0.046], [0.0222, 0.044], [0.0195, 0.02], [0.0205, 0.002], [0.034, 0.0032], [0.036, 0.0045], [0.036, 0.0022], [0.034, 0.0], [0.001, -0.001]], 30), '#1c1d24'], [G.lathe([[0.0207, 0.0025], [0.0212, 0.003], [0.0206, 0.013], [0.0198, 0.013]], 30), '#e2602a'], [G.ball(0.0032, 8).translate(0.0205, 0.008, 0.004), '#d9a441']], mat('gloss'), 'npc-tophat');
    const pts = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.2832, z = 0.004 + 0.03 * Math.cos(a), r = 0.0455 - 0.0155 * clamp((z + 0.03) / 0.09); pts.push([r * Math.cos(a), 0.079 + 0.002 + (r + 0.0025) * Math.sin(a), z]); } const sash = G.strip(pts, () => 0.0085, { n: 60, side: [0.25, 0, 1], m: 4 });
    const ro = [[sash, '#f6eed8']]; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; ro.push([G.ball(0.0042, 6).scale(1, 0.45, 1).translate(0.02 + Math.cos(a) * 0.0082, 0.041, 0.018 + Math.sin(a) * 0.0082), i % 2 ? '#e2602a' : '#20345f']); } ro.push([G.ball(0.0065, 10).scale(1, 0.5, 1).translate(0.02, 0.0398, 0.018), '#f1c542']);
    this.hat = hat; this.sash = whole(ro, mat('sheet'), 'npc-sash'); for (const o of [hat, this.sash]) { o.matrixAutoUpdate = false; o.frustumCulled = false; this.g.scene.add(o); } footlight(hat, STAGE.yaw, 0.6); footlight(this.sash, STAGE.yaw, 0.6);
  }
  dress(ch) {   // Priya: a headset, a lanyard, a clipboard with rather a lot on it
    const h = ch.hatFit || { y: 0, z: 0, s: 1 }, H = new THREE.Group(); H.position.set(0, h.y || 0, h.z || 0); H.scale.setScalar(h.s || 1); const p = [[G.ring(0.122, 0.0065, 30, 8, Math.PI).scale(0.93, 1.12, 1).translate(0, 0.004, -0.005), '#22252c']]; for (const s of [-1, 1]) p.push([G.cyl(0.026, 0.03, 0.022, 16).rotateZ(Math.PI / 2).translate(s * 0.109, -0.012, 0), s > 0 ? '#e2602a' : '#22252c']); p.push([G.tube([[0.112, -0.02, 0.01], [0.112, -0.052, 0.06], [0.07, -0.066, 0.104], [0.028, -0.068, 0.118]], 0.003, 16, 6), '#22252c'], [G.ball(0.0085, 8).translate(0.024, -0.068, 0.118), '#22252c']); H.add(whole(p, mat('gloss'), 'npc-headset')); ch.head.add(H);
    const L = ch.lampAt || { y: 0.3, z: 0.12 }, ly = [[G.strip([[0.062, L.y + 0.14, L.z - 0.075], [0.05, L.y + 0.05, L.z + 0.004], [0.01, L.y - 0.1, L.z + 0.022]], () => 0.0065, { n: 14 }), '#e2602a'], [G.strip([[-0.062, L.y + 0.14, L.z - 0.075], [-0.05, L.y + 0.05, L.z + 0.004], [-0.004, L.y - 0.1, L.z + 0.022]], () => 0.0065, { n: 14 }), '#e2602a'], [G.box(0.062, 0.084, 0.004).translate(0.003, L.y - 0.146, L.z + 0.024), '#fbf6e8'], [G.box(0.062, 0.022, 0.0052).translate(0.003, L.y - 0.116, L.z + 0.0242), '#17305f'], [G.box(0.026, 0.03, 0.0052).translate(-0.01, L.y - 0.15, L.z + 0.0242), '#b2642f'], [G.box(0.016, 0.003, 0.0052).translate(0.018, L.y - 0.143, L.z + 0.0242), '#555'], [G.box(0.016, 0.003, 0.0052).translate(0.018, L.y - 0.152, L.z + 0.0242), '#555'], [G.cyl(0.022, 0.022, 0.006, 20).rotateX(Math.PI / 2).translate(-0.085, L.y + 0.02, L.z + 0.004), '#e2602a'], [G.ball(0.01, 8).scale(1, 1.1, 0.3).translate(-0.085, L.y + 0.02, L.z + 0.008), '#fbf6e8']]; ch.chest.add(whole(ly, mat('sheet'), 'npc-lanyard'));
    const cb = [[G.box(0.235, 0.32, 0.007), '#8a5c30'], [G.box(0.09, 0.026, 0.014).translate(0, 0.15, 0.006), '#b9bec4']]; for (let i = 0; i < 4; i++) cb.push([G.box(0.208, 0.274, 0.0015).rotateZ((i - 1.5) * 0.022).translate(0.002 * i, -0.01, 0.0045 + i * 0.0014), i % 2 ? '#fffdf5' : '#f1ead8']); for (let i = 0; i < 8; i++) cb.push([G.box(0.15 - (i * 37 % 5) * 0.014, 0.004, 0.001).translate(-0.008 * (i % 3), 0.095 - i * 0.027, 0.0105), i === 2 || i === 5 ? '#c8402a' : '#5a6172']); this.clip = whole(cb, mat('gloss'), 'npc-clipboard'); this.obj.add(this.clip); footlight(ch.root, STAGE.yaw, 0.5);
  }
  // talking: the two of them, from the front
  shot() { const wide = innerWidth > innerHeight, D = wide ? 3.0 : 4.7, c = at(-0.52, 0), a = STAGE.yaw + 0.12, y = this.y || 0; return [c[0] + Math.sin(a) * D, y + (wide ? 1.42 : 1.5), c[1] + Math.cos(a) * D, c[0], y + (wide ? 1.18 : 0.95), c[1]]; }
  speak(sec = 1.6, loud) { this.say = sec; const s = this.sq, f = this.fun; if (s && s.sfx) { s.sfxT.chatter = 0; s.sfx('chatter', this.M); } for (let i = 0; i < 5; i++) f.sfx.tone(1500 + Math.random() * 900, i * 0.09 + (i > 2 ? 0.08 : 0), 0.05, 'square', loud ? 0.035 : 0.02, 0.002, undefined, 900 + Math.random() * 500); }
  // everybody who votes comes running
  rally() { this.fest = 0; for (const s of this.V || []) { s.hidden = false; if (!s.fan) s.wp.set(s.far[0], this.y, s.far[1]); } }
  animate(dt, d, P, doneHere) {
    super.animate(dt, d, P, doneHere); const ch = this.char, on = this.fun.dlg.on; if (ch.isAvatar) { this.clip.visible = true; { reach(ch, ch.arms[0], -0.1, 1.06, 0.26, [1, -0.8, -0.3]); this.clip.position.set(-0.03, 1.17, 0.25); this.clip.rotation.set(-0.95, 0.12, 0.1); if (this.waveT <= 0) reach(ch, ch.arms[1], 0.09, 1.13 + 0.012 * Math.sin(this.t * 6) * (Math.sin(this.t * 0.8) > 0 ? 1 : 0), 0.29, [1, -0.7, -0.3]); if (d > 7 && !on) ch.head.rotateX(0.3); } }
    this.perform(dt, d, P);
  }
  perform(dt, d, P) {
    const T = this.T; if (!T) { this.crowd(); return; } const t = this.t, M = this.M;
    // he turns to whoever comes, and makes his points with both paws
    let w = d < 9 ? Math.atan2(P.x - M.wp.x, P.z - M.wp.z) : STAGE.yaw + 0.5 * Math.sin(t * 0.35); w = STAGE.yaw + clamp(wrap(w - STAGE.yaw), -1.1, 1.1); M.yaw += wrap(w - M.yaw) * Math.min(1, dt * 5); M.q.setFromAxisAngle(Y, M.yaw); this.say = Math.max(0, this.say - dt); if (this.say <= 0 && d < 16 && !this.fun.dlg.on && Math.sin(t * 0.5) > 0.985 && this.g.state === 'play') this.speak(1.2);
    const talk = this.say > 0, beat = Math.floor(t * 5.5) % 4; M.tgt.set(talk ? SPEECH[beat] : POSES.SIT); M.prate = talk ? 20 : 9; if (M.flick <= 0 && (talk || Math.random() < dt * 0.4)) { M.flick = 0.7; M.flickDur = 0.7; }
    // the voters
    const F = this.fest !== undefined; if (F) { this.fest += dt; if (this.fest > 26) this.fest = undefined; } const leave = F && this.fest > 20;
    this.V.forEach((s, i) => {
      const go = s.fan ? s.home : F && !leave ? s.home : s.far, dx = go[0] - s.wp.x, dz = go[1] - s.wp.z, l = Math.hypot(dx, dz), run = l > 0.12 && !s.hidden && (!F || this.fest > s.wait); s.moving = run; if (run) { const v = Math.min(5.2, 1.4 + l * 2); s.spd = v; s.wp.x += dx / l * Math.min(l, v * dt); s.wp.z += dz / l * Math.min(l, v * dt); s.yaw += wrap(Math.atan2(dx, dz) - s.yaw) * Math.min(1, dt * 12); s.tgt.set(POSES.MOVE); } else {
        if (!s.fan && !F) s.hidden = true; s.yaw += wrap(Math.atan2(M.wp.x - s.wp.x, M.wp.z - s.wp.z) - s.yaw) * Math.min(1, dt * 8); const hop = F && this.fest > 1.5 && this.fest < 19; s.wp.y = this.y + (hop ? 0.24 * Math.abs(Math.sin(t * 6.5 + i * 1.3)) : 0); s.tgt.set(hop || talk && (i + beat) % 3 === 0 ? POSES.STRETCH : POSES.SIT); }
      if (run) s.wp.y = this.y; s.q.setFromAxisAngle(Y, s.yaw); s.prate = 12; });
    if (F && this.fest > 1.4 && (this.cf = (this.cf || 0) - dt) < 0 && this.fest < 9) { this.cf = 0.5; const p = at((Math.random() - 0.5) * 2.4, 0.4 + Math.random()); this.fun.fx.burst('confetti', p[0], this.y + 2.3, p[1], 14, { speed: 3.4, up: 0.8, size: 0.09, colors: ['#e2602a', '#20345f', '#ffd84a', '#fbf3df'], life: 2.6 }); }
    T.draw(dt); this.worn(this.hat, 2, 0, 0.1345, 0.083, -0.1); this.worn(this.sash, 1, 0, 0, 0, 0);
  }
  // a thing on one of his bones (2 the head, 1 the chest): draw() has just posed him, the last of the list
  worn(o, b, x, y, z, rx) { const R = this.sq._R, V = this.sq._T, r = b * 9, M = this.M; _m.compose(M.wp, M.q, _s.setScalar(M.scale)); _m2.set(R[r], R[r + 1], R[r + 2], V[b * 3], R[r + 3], R[r + 4], R[r + 5], V[b * 3 + 1], R[r + 6], R[r + 7], R[r + 8], V[b * 3 + 2], 0, 0, 0, 1); _m.multiply(_m2); o.matrix.copy(_m.multiply(_m2.makeRotationX(rx).setPosition(x, y, z))); o.matrixWorldNeedsUpdate = true; }
  things() { return this.own || (this.own = this.stage && this.T ? [this.stage, this.T.mesh, this.hat, this.sash] : null) || (this.stage ? [this.stage] : super.things()); }
  update(dt, P, doneHere) {
    const d = super.update(dt, P, doneHere);
    if (doneHere && !this.posted && this.g.lamps && Math.hypot(P.x, P.z) < 400) this.post(); if (this.bills) this.bills.visible = Math.hypot(P.x, P.z - 0) < 330; return d;
  }
  // his face on every lamp post of the Quad, for good
  post() {
    this.posted = true; const g = this.g, L = g.lamps.lamps.filter(l => l.x > QUAD[0] && l.x < QUAD[2] && l.z > QUAD[1] && l.z < QUAD[3]); if (!L.length) return; if (this.stage) this.paint(true);
    const t = picture(256, 360, (c, w, h) => poster(c, w, h, true)), q = new THREE.CylinderGeometry(0.17, 0.17, 0.46, 8, 1, true, -0.9, 1.8), M = this.bills = new THREE.InstancedMesh(q, sheet(t, { side: THREE.DoubleSide }), L.length); M.name = 'npc-bills'; M.receiveShadow = true;
    L.forEach((l, i) => { const a = Math.atan2(-l.x, 0.001 + (i % 3 - 1) * 12) + ((i * 37) % 7 - 3) * 0.05; M.setMatrixAt(i, _m.compose(_p.set(l.x - Math.sin(a) * 0.085, ((g.surface && g.surface.height(l.x, l.z)) || 0) + 1.72 + ((i * 13) % 5) * 0.03, l.z - Math.cos(a) * 0.085), _q.setFromAxisAngle(Y, a), _s.set(1, 1, 1))); }); M.computeBoundingSphere(); g.scene.add(M);
  }
}

const INTERN = 'Priya, intern', SPEECH = [POSES.STRETCH, POSES.EAT, POSES.STRETCH, POSES.SIT];
export default {
  id: 'mayor',
  cast: {
    name: 'Mayor Chestnut', role: 'Squirrel. Incumbent.', place: 'the Main Quad', x: PX, z: PZ, yaw: STAGE.yaw, voice: 1,
    look: look(3, 0, 2, 2, 2, 1, false, { av: 'f21', ot: 'f13', body: 0 }),
    make: (fun, d) => { const n = new Mayor(fun, { ...d, prop: (ch) => n.dress(ch) }); return n; },
  },
  def: (Q) => {
    const fun = Q.fun, g = fun.g, me = () => Q.npcs.mayor, helped = (id) => Q.defs.some(d => d.giver === id && !d.hidden && Q.isDone(d.id)), ask = (id, st) => canAsk(id, helped, st.votes);
    const count = (st, n) => { st.votes.push(n.id); fun.s.votes = st.votes; fun.save(); fun.sfx.coin(); if (st.votes.length >= NEED) Q.ready(st, 'Endorsed', 'Three endorsements', 'Bring them to the Mayor on the Main Quad.'); else fun.ui.callout(`Endorsement ${st.votes.length} of ${NEED}`, '#ffd28a'); };
    return {
      title: 'Vote Squirrel', where: 'Main Quad', reward: 300, side: true,
      brief: 'Get the Mayor three endorsements from people you have helped',
      intro: [{ who: 'Mayor Chestnut', text: 'Chk! <em>CHK-CHK!</em> Krrrrk. Chk chk chk chk.', on: () => me().speak(2) },
        { who: INTERN, text: 'The Mayor says welcome. He also said something about your shoes. There is an <em>election</em>, and he needs three endorsements.' },
        { who: INTERN, text: 'From people you have helped. He thinks that will be a short list. He says it <em>warmly</em>.' }],
      accept: { who: INTERN, text: 'Anybody you have helped will do. If you need more friends, go and help somebody: this one will keep. He says take your time. He is tapping his foot.' },
      later: { who: INTERN, text: 'He says that is perfectly fine. That is not what he said.' },
      remind: (st) => [`Krrk? (Priya: "He asks how the list is going. I told him ${st.votes.length} of ${NEED}. He is chewing on the list.")`],
      done: [{ who: INTERN, text: 'The votes are in! Turnout: <em>eleven squirrels</em>. A record!', on: () => { me().rally(); me().paint(true); } },
        { who: 'Mayor Chestnut', text: '<em>CHK!</em> Krrrrk-chk-chk! CHK CHK!', on: () => me().speak(2.4, true) },
        { who: INTERN, text: 'Ten for him, none against, one ate the ballot. A <em>landslide</em>! He thanks you. The word he used was "friend". Well. "Useful friend."' }],
      after: ['Chk chk. (Priya: "He says hello. He also says you walk loudly.")', 'Krrrk! (Priya: "Your portrait is not on a lamp post, he points out. His is.")', { when: 'night', t: 'Krk... (Priya: "He is working late. He is asleep. He is working late.")' }, { when: 'king', t: 'CHK! (Priya: "You met the KING? They went to school together. It is complicated.")' }, { when: 'rain', t: 'Chk. (Priya: "He is against the rain. It polls well.")' }, { when: 'hat', t: 'Krrk! (Priya: "He likes the hat. He would like it to be smaller than his.")' }],
      begin(st) { st.votes = (fun.s.votes || []).filter(id => VOTES[id]); st.late = 0.5; },
      tick(st, dt) { if (st.votes.length >= NEED && !st.have && (st.late -= dt) < 0) Q.ready(st, 'Endorsed', 'Three endorsements', 'Bring them to the Mayor on the Main Quad.'); },
      // talk to somebody you have helped
      meet(st, n, sp) { if (st.have || n.id === 'mayor' || !ask(n.id, st)) return false; fun.dlg.open(sp, [VOTES[n.id]], () => count(st, n)); return true; },
      // you helped somebody new meanwhile: that is a yes as well
      helped(st, n) { if (!st.have && n && ask(n.id, st)) { count(st, n); setTimeout(() => g.hud.toast(n.name, VOTES[n.id], 6500), 2600); } },
      objective(st) {
        const P = g.player.pos; let b = null, bd = 1e9, y = false; for (const id in Q.npcs) { const n = Q.npcs[id]; if (id === 'mayor') continue; const a = ask(id, st); if (!a && (helped(id) || !Q.questFor(id) || !VOTES[id])) continue; const d = Math.hypot(n.x - P.x, n.z - P.z) + (a ? 0 : 4000); if (d < bd) { bd = d; b = n; y = a; } }
        return { label: b ? (y ? `Ask ${b.name} for an endorsement` : `Help ${b.name}, then ask for an endorsement`) : 'Find endorsements', x: b ? b.x : PX, z: b ? b.z : PZ, progress: `${st.votes.length} of ${NEED} endorsements`, frac: st.votes.length / NEED };
      },
    };
  },
};
