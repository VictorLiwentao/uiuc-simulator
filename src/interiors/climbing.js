// The climbing wall at the ARC, hold by hold (route and grip: climb-rules.js). Point at a hold, hold F and the reach grows; let go when
// it gets there. Ring the bell at the top. Best time: interiors.flags 'arc.wall.best'.
import * as THREE from 'three';
import { PlayMode } from './playmode.js';
import { ACORN } from '../fun/ui.js';
import { reach } from '../player.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { Climb, HOLDS, TOP, GOOD, JUG } from './climb-rules.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), fmt = (s) => s.toFixed(1) + ' s', COL = ['#2fd06b', '#ffc81f', '#ff3b4b'];
// k: { surf(a, y), A (the route's middle), rope(mesh, a, b), ropeM, flag, setFlag }
export function climbing(ik, k) {
  const A = k.A, M = new PlayMode(), root = ik.root, ang = (w) => A + w / 11.4, V = new THREE.Vector3();
  // a point on the rock (o: how far in front of it) and which way it faces there
  const wall = (w, y, o = 0) => { const a = ang(w), p = k.surf(a, Math.min(12.7, y)); return [p[0] - Math.cos(a) * o, y, p[2] - Math.sin(a) * o]; };
  // the wall bulges: the body hangs clear of the rock a metre up and down from it
  const body = (w, y) => { const a = ang(w); let r = 99; for (const d of [0.2, 1, 1.9]) for (const e of [-0.3, 0.3]) { const p = k.surf(ang(w + e), clamp(y + d, 0, 12.7)); r = Math.min(r, Math.hypot(p[0], p[2] - 88)); } return [(r - 0.36) * Math.cos(a), y, 88 + (r - 0.36) * Math.sin(a), r]; };
  const face = (w) => { const a = ang(w); return [Math.cos(a), Math.sin(a)]; }, o3 = new THREE.Object3D();
  const set3 = (o, w, y, off) => { const p = wall(w, y, off), f = face(w); o.position.set(p[0], p[1], p[2]); o.rotation.set(0, Math.atan2(-f[0], -f[1]), 0); return o; };
  const GEO = [new THREE.SphereGeometry(0.2, 14, 9).scale(1.25, 0.62, 0.75), new THREE.SphereGeometry(0.135, 10, 7).scale(1.2, 0.7, 0.85), new THREE.IcosahedronGeometry(0.085, 0).scale(1.2, 0.8, 0.8)];
  for (let t = 0; t < 3; t++) { const L = HOLDS.filter(h => h[2] === t), me = new THREE.InstancedMesh(GEO[t], new THREE.MeshStandardMaterial({ color: COL[t], roughness: 0.5, emissive: COL[t], emissiveIntensity: 0.25 }), L.length); L.forEach((h, i) => { set3(o3, h[0], h[1], 0.06); o3.scale.setScalar(1); o3.updateMatrix(); me.setMatrixAt(i, o3.matrix); }); me.name = 'climb-holds'; me.computeBoundingSphere(); root.add(me); }
  const glow = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide });
  const mk = (g, m, r) => { const me = new THREE.Mesh(g, m); me.visible = false; me.renderOrder = r; root.add(me); return me; };
  const ring = mk(new THREE.RingGeometry(0.965, 1, 64), glow('#ffffff', 0.9), 5), disc = mk(new THREE.CircleGeometry(1, 48), glow('#8fd8ff', 0.12), 4), pick = mk(new THREE.RingGeometry(0.27, 0.33, 36), glow('#ffffff', 1), 6);
  // the bell over the last hold
  const T = HOLDS[TOP], bell = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85, roughness: 0.28 }), bp = wall(T[0], 13.0, 0.35), bw = wall(T[0], 12.7, 0); bell.position.set(...bp);
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 0.3, 18), brass); bm.position.y = -0.18; const bc = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), brass); bc.position.y = -0.36; bell.add(bm, bc); root.add(bell); ik.tube('steel', [bw[0], 13.0, bw[2]], bp, 0.02, 6, { color: '#3a3d42' });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true), k.ropeM); rope.visible = false; root.add(rope);
  const G = { M, st: 'idle', t: 0, c: null, cx: 0, cy: 1, w: 0, y: 0, bell: 9 }; let g = null, it = null;
  const hide = () => { ring.visible = disc.visible = pick.visible = rope.visible = false; };
  const stop = () => { M.close(); if (G.st !== 'idle' && g && it) { const f = face(0), p = wall(0, 0, 2.1); if (g.indoors === it) M.stand(p[0], 0, p[2], f[0], f[1]); g.player.char.pose && g.player.char.pose(0, 0, 0); g.player.stun = 0; } G.st = 'idle'; hide(); };
  const start = () => { G.c = new Climb(); G.st = 'climb'; G.t = 0; G.cx = 0; G.cy = 1; G.w = 0; G.y = 0; G.tip = say('Point with the mouse or W A S D. Hold F to reach, let go on the hold', 'Point with the stick. Hold Reach, let go on the hold'); rope.visible = true; if (!M.on) M.open(g, it, { leave: stop, again: () => start(), act: 'Reach' }); M.cut = true; bus.emit('climb', { phase: 'start' }); };
  const top = () => {
    const c = G.c, s = c.t, F = g.fun, best = k.flag('arc.wall.best'), rec = !best || s < best, one = !k.flag('arc.climb.first'); G.bell = 0; G.st = 'top'; G.t = 0; hide(); rope.visible = true; const a = g.activities.audio; a.bell(1318, 0.5); a.bell(1760, 0.3, 0.16); F.sfx.fanfare('gold'); F.ui.countdown('DING!', true); M.world(bp[0], bp[1], bp[2], V); F.fx.confetti(V.x, V.y, V.z, 120);
    if (rec) k.setFlag('arc.wall.best', Math.round(s * 100) / 100); if (one) k.setFlag('arc.climb.first', 1); const quick = s < 20 && !k.flag('arc.climb.fast'); if (quick) k.setFlag('arc.climb.fast', 1);
    G.pts = 10 + (one ? 15 : 0) + (rec && best ? 10 : 0) + (quick ? 8 : 0) + Math.min(10, c.clean); G.res = { s, best, rec }; F.bump('bells'); bus.emit('climb', { phase: 'top', t: s, best: rec });
  };
  const card = () => {
    const c = G.c, R = G.res, prev = g.state; G.st = 'card'; g.state = 'paused';
    g.fun.ui.card(`<div class="k">ARC climbing wall</div><h2>You rang the bell!</h2><div class="big">${fmt(R.s)}</div>${R.rec && R.best ? `<div class="nb">New best (was ${fmt(R.best)})</div>` : ''}<div class="rows"><div><span>Clean reaches</span><b>${c.clean} of ${c.moves}</b></div><div><span>Falls</span><b>${c.falls}</b></div><div><span>Best time</span><b>${fmt(R.rec ? R.s : R.best)}</b></div></div><div class="k" style="opacity:.85;margin-top:8px">${c.falls ? 'Green holds give your grip back' : R.s > 16 ? 'The red way up is shorter' : 'That was the fast way up'}</div><div class="rew">${ACORN}+${G.pts}</div>`,
      [{ label: 'Climb again', key: 'R', code: 'KeyR', gold: true, fn: () => start() }, { label: 'Done', key: 'Esc', code: 'Escape' }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; stop(); });
    setTimeout(() => g.fun.award(G.pts, 'ARC climbing wall'), 500);
  };
  ik.spot('arc-climb', 0, 93.0, 'Climb the wall', (game) => { g = game; it = g.indoors; start(); }, { r: 2.6 });
  // hands and feet: L and R are [w, y] on the wall
  const pose = (t, L, R, dangle) => {
    const ch = g.player.char; if (!ch || !ch.arms) return; ch.pose(0, 0, t); const f = face(G.w); for (const m of ch.arms) { const h = m.s > 0 ? L : R; if (!h) continue; const p = wall(h[0], h[1], 0.12), dx = p[0] - G.p[0], dz = p[2] - G.p[2]; reach(ch, m, dx * f[1] - dz * f[0], h[1] - G.y, dx * f[0] + dz * f[1], [0.8, -1, -0.3]); }
    for (const l of ch.legs) { const q = dangle ? 0.25 + 0.15 * Math.sin(t * 5 + l.s) : 0.75 + 0.35 * Math.sin(G.y * 5 + (l.s > 0 ? 0 : PI)); l.hip.rotation.x = -q * 1.15; l.knee.rotation.x = q * 1.7; if (!dangle) l.hip.rotation.z = l.s * 0.3; }
  };
  ik.onUpdate((dt, t, game, house) => {
    if (G.bell < 4) { G.bell += dt; bell.rotation.z = Math.sin(G.bell * 15) * 0.7 * Math.exp(-G.bell * 1.6); }
    if (!M.on) { if (G.st !== 'idle') stop(); return; } g = game; it = house; if (!M.read() || G.st === 'card') return; dt = Math.min(dt, 0.05); G.t += dt; const c = G.c, F = g.fun;
    if (G.st === 'top') {   // hanging by the bell a moment, then down on the rope
      const u = clamp((G.t - 1.1) / 1.7, 0, 1); if (G.y0 === undefined) G.y0 = G.y; G.y = G.y0 * (1 - u * 0.55); G.p = body(G.w, G.y); const f = face(G.w); M.stand(G.p[0] - f[0] * u * 0.7, G.y, G.p[2] - f[1] * u * 0.7, f[0], f[1]); pose(t, u > 0 ? null : HOLDS[c.hand[0]], u > 0 ? null : HOLDS[c.hand[1]], u > 0); k.rope(rope, [bw[0], 13, bw[2]], [G.p[0], G.y + 1.05, G.p[2]]);
      M.shot(G.p[0] - f[0] * 3.6 + f[1] * 1.6, G.y + 1.6, G.p[2] - f[1] * 3.6 - f[0] * 1.6, G.p[0], G.y + 1.7, G.p[2], 58, 3, dt); if (G.t > 2.7) { G.y0 = undefined; card(); } return;
    }
    // where you point: the stick or keys, or a mark you push about with the mouse
    if (M.x || M.y) { G.cx = M.x; G.cy = M.y; } else if (M.lx || M.ly) { G.cx = clamp(G.cx + M.lx * 3.5, -1, 1); G.cy = clamp(G.cy - M.ly * 3.5, -1, 1); }
    const was = c.pick, ev = c.step(dt, G.cx, G.cy, M.held); if (c.pick !== was && c.pick >= 0 && !c.go) F.sfx.tick(); if (ev === 'grab' || ev === 'clean') { G.cx = 0; G.cy = 1; }
    if (ev === 'clean') { F.sfx.ring(Math.min(9, G.run = (G.run || 0) + 1)); F.ui.callout(G.run > 2 ? `Clean x${G.run}` : 'Clean!', '#ffd84d'); G.tip = ''; } else if (ev === 'grab') { G.run = 0; F.sfx.tok(); if (c.moves > 2) G.tip = ''; } else if (ev === 'miss') { G.run = 0; F.sfx.thunk(); M.shake = 0.06; F.ui.callout('Too short!', '#ffb27a'); }
    else if (ev === 'fall') { G.run = 0; F.sfx.whoosh(); F.ui.callout('Out of grip!', '#ff9a7a'); G.f0 = G.y; const s = HOLDS[c.safe]; G.f1 = [s[0], s[1] - 1.75]; } else if (ev === 'caught') { F.sfx.thud(); G.tip = 'Rest on the green holds: your grip comes back'; M.shake = 0.08; } else if (ev === 'top') { top(); return; }
    // the body hangs between the hands
    let L = HOLDS[c.hand[0]], R = HOLDS[c.hand[1]]; if (c.go) { const h = HOLDS[c.go.h], o = HOLDS[c.go.from], u = clamp(c.go.t, 0, 1), m = [o[0] + (h[0] - o[0]) * u, o[1] + (h[1] - o[1]) * u]; if (c.go.i === 0) L = m; else R = m; }
    const mid = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2], up = Math.max(L[1], R[1]); let ty = Math.max(0, mid[1] * 0.6 + up * 0.4 - 1.78), tw = mid[0];
    if (c.fall > 0) { const u = 1 - c.fall / 1.5, e = Math.min(1, u * 1.6); ty = G.f0 + (G.f1[1] - G.f0) * e * e + (e >= 1 ? Math.sin((u - 0.62) * 18) * 0.12 * (1 - u) : 0); tw = G.f1[0]; G.y = Math.max(0, ty); } else G.y += (ty - G.y) * (1 - Math.exp(-dt * 13)); G.w += (tw - G.w) * (1 - Math.exp(-dt * 12)); if (c.on) G.y -= Math.min(0.02, c.r * 0.02);
    G.p = body(G.w, G.y); const f = face(G.w), tired = c.grip < 0.3 && c.fall <= 0 ? (0.3 - c.grip) * 0.05 : 0; M.stand(G.p[0] + Math.sin(t * 40) * tired, G.y, G.p[2], f[0], f[1]); pose(t, c.fall > 0 ? null : L, c.fall > 0 ? null : R, c.fall > 0); k.rope(rope, [bw[0], 13, bw[2]], [G.p[0], G.y + 1.05, G.p[2]]);
    // the hold you point at, and the reach
    const P = c.pick >= 0 && !c.go && c.fall <= 0 ? HOLDS[c.pick] : null, d = P ? c.dist(c.pick) : 0, near = P && c.on && Math.abs(c.r - d) <= GOOD, S = P ? HOLDS[c.hand[c.stays(c.pick)]] : null; pick.visible = !!P;
    if (P) { set3(pick, P[0], P[1], 0.32); pick.scale.setScalar(near ? 1.25 : 1 + Math.sin(t * 6) * 0.07); pick.material.color.set(near ? '#7dff9a' : '#ffffff'); }
    ring.visible = disc.visible = !!(P && c.on); if (ring.visible) { set3(ring, S[0], S[1], 0.3); ring.scale.setScalar(c.r); disc.position.copy(ring.position); disc.rotation.copy(ring.rotation); disc.scale.copy(ring.scale); ring.material.color.set(near ? '#7dff9a' : c.r > d ? '#ffb27a' : '#ffffff'); }
    M.meter(c.grip < 0.3 ? 'Grip: find a green hold' : HOLDS[c.hand[0]][2] === JUG && HOLDS[c.hand[1]][2] === JUG ? 'Grip: resting' : 'Grip', clamp(c.grip, 0, 1));
    M.hud(`${Math.min(T[1], up).toFixed(1)} m`, `Bell at ${T[1].toFixed(0)} m · ${fmt(c.t)}`, G.tip);
    const back = 4.7, cy = G.y + 1.75; M.shot(G.p[0] - f[0] * back + f[1] * 0.9, cy + 0.15, G.p[2] - f[1] * back - f[0] * 0.9, G.p[0] + f[0] * 0.4, cy + 0.55, G.p[2] + f[1] * 0.4, 54, 6, dt);
  });
  return Object.assign(G, { start, stop, holds: HOLDS });
}
