// Robots that race the Illini Suit course by the game's own rules: the real flight code (src/gadgets/air.js) over the dumped
// campus (tools/finds/dump.mjs), the balloons (src/fun/swing-rules.js) and the gates (src/fun/race-rules.js), with a person's
// hands: they see late (lag), let go early or late (slip), look a little off (wander) and now and then forget the button (nap).
import * as THREE from 'three';
import { suited } from '../finds/robot.mjs';
import { Hooks } from '../../src/fun/swing-rules.js';
import { GateRun, ringNormals, MISS } from '../../src/fun/race-rules.js';

// how each kind of player flies. hold: never lets go (the line does it); aim: the climb (rad) they mean to let go at, slip: how far off (rad)
export const PLAYERS = {
  holder: { hold: true, lag: 0.3, wander: 0.2, nap: 0.05, start: 0.9 },
  beginner: { aim: 0.62, slip: 0.42, lag: 0.3, wander: 0.22, nap: 0.13, start: 0.7 },
  steady: { aim: 0.6, slip: 0.2, lag: 0.2, wander: 0.1, nap: 0.03, start: 0.3 },
  eager: { aim: 0.44, slip: 0.03, lag: 0.09, wander: 0.04, nap: 0, start: 0.1 },   // lets go the moment the arrows turn gold
  hands: { aim: 0.45, slip: 0.05, lag: 0.12, wander: 0.04, nap: 0, start: 0.1, off: true },   // the same, never touching the way to go
  good: { aim: 0.66, slip: 0.09, lag: 0.1, wander: 0.05, nap: 0, start: 0.1 },
};
export function race(W, c, who, { seed = 1, fps = 60, secs = 150, trace = 0, R0 = 7, each = null } = {}) {
  let sd = (seed * 7919 + 13) % 2147483647; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1;
  const { P, A } = suited(W), K = PLAYERS[who], dt = 1 / fps, from = c.from, fin = c.rings[c.rings.length - 1], H = new Hooks(c.hooks, { x: fin[0], y: fin[1], z: fin[2] }), G = new GateRun(c.rings, ringNormals(from, c.rings), R0), wish = new THREE.Vector3();
  const C = { wish, camFwd: new THREE.Vector3(), ax: 0, ay: 1, camYaw: 0, sprint: true, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
  A.H.hooks = H; const st = { perfect: 0, good: 0, auto: 0, catches: 0, falls: 0, gold: 0, top: 0, vmax: 0, walls: 0, row: 0, bestRow: 0 };
  H.onCatch = () => { st.catches++; aim = K.aim + bell() * K.slip; }; H.onLet = (i, how) => { st[how > 1 ? 'perfect' : how ? 'good' : 'auto']++; st.row = how > 1 ? st.row + 1 : 0; st.bestRow = Math.max(st.bestRow, st.row); };
  const aimAt = { x: 0, z: 0 }; let aim = 0.6, t = 0, pen = 0, prev = false, off = 0, offT = 0, nap = 0, ground = 0, wall = 0; const wants = [], path = [], gold = (c.gold || []).map(() => false);
  const g0 = c.rings[0], yaw0 = Math.atan2(g0[0] - from[0], -(g0[2] - from[2])); P.pos.set(from[0], from[1], from[2]); P.facing = yaw0; A.take(); A.facing = yaw0; const lp = who === 'good' ? c.leap[1] : c.leap[0]; A.vel.set(Math.sin(yaw0) * lp[0], lp[1], -Math.cos(yaw0) * lp[0]); A.setMode('air');
  const a = new THREE.Vector3(), b = new THREE.Vector3().copy(A.com);
  for (let i = 0; i * dt < secs; i++) {
    t = i * dt; const m = A.mode, x = P.pos.x, y = P.pos.y + 1, z = P.pos.z, q = c.rings[Math.min(G.next, c.rings.length - 1)];
    // looks at the next gate, a little off, and holds forward
    if ((offT -= dt) <= 0) { offT = 0.5 + rnd(); off = bell() * K.wander; } const to = Math.atan2(q[0] - x, -(q[2] - z)) + off; C.camYaw = to; wish.set(Math.sin(to), 0, -Math.cos(to)); C.camFwd.set(wish.x, -0.1, wish.z).normalize(); C.ax = 0; C.ay = K.off ? 0 : 1; aimAt.x = q[0]; aimAt.z = q[2]; H.aim = aimAt; H.steer(C, A.com, A.vel);
    let h; const v = A.vel, climb = Math.atan2(v.y, Math.hypot(v.x, v.z));
    if (m === 'swing') h = K.hold || !(A.mt > 0.25 && climb > aim && v.x * (x - A.pivot.x) + v.z * (z - A.pivot.z) > 0); else h = t > K.start && (m !== 'air' || K.hold || (v.y < 5 && A.mt > 0.12));
    if (nap > 0) { nap -= dt; h = false; } else if (rnd() < K.nap * dt * 2) nap = 0.3 + rnd() * 0.8;
    wants.push(h); h = wants[Math.max(0, wants.length - 1 - Math.round(K.lag / dt))]; C.jump = false;
    void wall;
    C.swingHeld = h; C.swingPress = h && !prev; prev = h; a.copy(b); A.easeCam(dt);
    if (!m) { ground += dt; const sp = P.speed = Math.min(10.9, P.speed + 16 * dt); P.pos.y = 0; P.facing = to; let nx = x + wish.x * sp * dt, nz = z + wish.z * sp * dt; const r = W.C.resolve(nx, nz, 0.36, 0); P.pos.x = r[0]; P.pos.z = r[1]; if ((C.swingPress || h) && ground > 0.1) { ground = 0; A.swingFromGround(C); A.update(dt, C); } }
    else { A.update(dt, C); A.lateUpdate(dt); }
    if (!A.mode && m) st.falls++; if (A.mode === 'wall' && m !== 'wall') st.walls++;
    b.set(P.pos.x, P.pos.y + 1, P.pos.z); st.top = Math.max(st.top, b.y); st.vmax = Math.max(st.vmax, A.vel.length());
    path.push([t, b.x, b.y, b.z, A.mode || 'ground', H.on]);
    for (const e of G.step(dt, a, b)) { if (e.k === 'miss') pen += MISS.cost; if (trace) console.log(`   ${t.toFixed(2)} ${e.k} ${e.i} off ${(e.off || 0).toFixed(2)}`); }
    if (H.on > G.next) for (const e of G.skipTo(H.on)) { pen += MISS.cost; if (trace) console.log(`   ${t.toFixed(2)} skipped ${e.i}`); }
    H.step(dt, G.next);
    (c.gold || []).forEach((s, k) => { if (!gold[k] && Math.hypot(b.x - s[0], b.y - s[1], b.z - s[2]) < s[3]) { gold[k] = true; st.gold++; } });
    if (each) each(dt, b, A, G, H);
    if (trace && i % trace === 0) console.log(t.toFixed(2), (A.mode || 'ground').padEnd(6), 'x', b.x.toFixed(0), 'y', b.y.toFixed(1), 'z', b.z.toFixed(0), 'v', Math.hypot(A.vel.x, A.vel.z).toFixed(0), A.vel.y.toFixed(0), 'gate', G.next, 'hook', H.on, A.mode === 'swing' ? `L ${A.L.toFixed(0)} d ${A.com.distanceTo(A.anchor).toFixed(0)} climb ${Math.atan2(A.vel.y, Math.hypot(A.vel.x, A.vel.z)).toFixed(2)}` : '');
    if (G.done) break;
  }
  return { who, t: +(t + pen).toFixed(2), raw: t, missed: G.missed.length, done: G.done, golds: st.gold, ...st, path };
}
