// A robot that plays the way a person does in the Illini Suit (the real src/gadgets/air.js over the dumped campus): it
// looks where aim() says and swings, runs up walls it meets, and starts again from the ground.
//   play(W, { from: [x, y, z] (feet), aim(x, y, z) -> [x, z] | null (null: done), each(dt, x, y, z) every frame, secs,
//             fps, go (radians: how steep it lets go), late (s: how slow the hands are), off (m beside the start) })
//   -> { path: [[t, x, y, z, mode]] (y: the body's middle), t, end }
import * as THREE from 'three';
import { suited } from '../finds/robot.mjs';

export function play(W, { from, aim, each = null, secs = 40, fps = 60, go = 0.35, late = 0, off = 0, stopOnWall = false }) {
  const { P, A } = suited(W), dt = 1 / fps, wish = new THREE.Vector3(0, 0, -1), C = { wish, camFwd: new THREE.Vector3(), ax: 0, ay: 1, camYaw: 0, sprint: true, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
  P.pos.set(from[0], from[1], from[2]); let t0 = aim(from[0], from[1] + 1, from[2]); const l0 = Math.hypot(t0[0] - from[0], t0[1] - from[2]) || 1, hx = (t0[0] - from[0]) / l0, hz = (t0[1] - from[2]) / l0;
  P.pos.x -= hz * off; P.pos.z += hx * off; P.facing = Math.atan2(hx, -hz); const path = [], wants = []; let prev = false, foot = 0, swings = 0, wm = null, wt = 0;
  for (let i = 0; i * dt < secs; i++) {
    const t = i * dt, x = P.pos.x, y = P.pos.y + 1, z = P.pos.z, to = aim(x, y, z); if (!to) return { path, t, end: 'there', swings };
    const l = Math.hypot(to[0] - x, to[1] - z) || 1; wish.set((to[0] - x) / l, 0, (to[1] - z) / l); C.camFwd.set(wish.x, -0.08, wish.z).normalize(); C.camYaw = Math.atan2(wish.x, -wish.z);
    let hold = false; C.jump = false; const vy = A.vel.y, hs = Math.hypot(A.vel.x, A.vel.z), m = A.mode;
    hold = m === 'swing' ? !(A.mt > 0.3 && Math.atan2(vy, hs) > go) : m === 'air' ? A.mt > 0.2 && vy < 6 && l > 9 : m === 'glide' && l > 9;
    if (m === 'roof' && l > 12 && W.sky.floor(x + wish.x * 3.2, z + wish.z * 3.2, P.pos.y, 0.5)[0] < P.pos.y - 2.5) C.jump = true;
    if (m === 'wall') { if (stopOnWall) return { path, t, end: 'wall', swings }; wt += dt; if (wt > 9) { C.jump = true; wt = 0; } } else wt = 0;
    wants.push(hold); const lag = Math.round(late / dt), h = wants[Math.max(0, wants.length - 1 - lag)]; C.swingHeld = h; C.swingPress = h && !prev; prev = h; C.launch = false;
    if (m === 'swing' && wm !== 'swing') swings++; wm = m;
    A.easeCam(dt); if (!m) {
      const sp = P.speed = Math.min(10.9, P.speed + 16 * dt); foot += dt; P.pos.y = 0; P.facing = C.camYaw; let nx = x + wish.x * sp * dt, nz = z + wish.z * sp * dt; const r = W.C.resolve(nx, nz, 0.36, 0); nx = r[0]; nz = r[1]; P.pos.x = nx; P.pos.z = nz;
      const d = new THREE.Vector3(wish.x, 0, wish.z), hit = sp > 5 && W.sky.ray(new THREE.Vector3(nx, 1, nz), d, 0.95); if (hit && Math.abs(hit.n.y) < 0.3 && hit.top > 3.5) { A.wallRun([hit.n.x, hit.n.z], hit.top, sp + 4); foot = 0; }
      else if (foot > 0.55) { foot = 0; A.jump(10.5); A.vel.x = wish.x * sp; A.vel.z = wish.z * sp; }
    } else { A.update(dt, C); A.lateUpdate(dt); }
    path.push([t, P.pos.x, P.pos.y + 1, P.pos.z, A.mode || 'ground']); if (each) each(dt, P.pos.x, P.pos.y + 1, P.pos.z, P, A);
  }
  return { path, t: secs, end: 'late', swings };
}
// after the bird: the next feather on the way, or the bird itself. -> { caught, t, got, of, row, waits, path }
export function chase(W, Chase, route, o = {}) {
  const c = new Chase(route), T = c.T; let waits = 0, tc = 0, best = 0, max = 0;
  const from = o.from || route.from.map(v => v / 10);
  const aim = (x, y, z) => {
    if (c.state === 'caught') return null; if (c.state === 'sit' || c.state === 'roost') return [c.pos[0], c.pos[2]];
    for (let i = 0; i < c.F.length; i++) if (c.fx[i] === 1 && c.F[i] > c.at + 3) { const p = [0, 0, 0]; pt(T, c.F[i], p); const d = Math.hypot(p[0] - x, p[2] - z); if (d < 5) continue; return [p[0], p[2]]; }
    return [c.pos[0], c.pos[2]];
  };
  const r = play(W, { ...o, from, aim, secs: o.secs || 75, each: (dt, x, y, z) => { const ev = c.update(dt, x, y, z, true); if (c.state === 'fly' || c.state === 'wait') max = Math.max(max, Math.hypot(c.pos[0] - x, c.pos[2] - z)); if (ev === 'wait') waits++; if (ev === 'roost' && !tc) tc = c.t; best = Math.max(best, c.row); } });
  return { caught: c.state === 'caught', t: r.t, roostT: tc, got: c.got, of: c.F.length, row: best, waits, max, swings: r.swings, path: r.path };
}
let pt; export const useAlong = (f) => { pt = f; };
// quick and slow hands, early and late releases, 30, 60 and 120 frames a second
export const HANDS = []; for (const fps of [30, 60, 120]) for (const go of [0.22, 0.35, 0.5]) for (const late of [0, 0.1]) HANDS.push({ fps, go, late, off: (HANDS.length % 3 - 1) * 1.5 });
