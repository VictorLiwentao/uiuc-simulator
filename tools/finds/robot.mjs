// Robots that fly the real Illini Suit (src/gadgets/air.js) over the dumped campus, in node: fly() follows a way and
// says where it went; with a line of acorns it goes after them as a player does and says how many it took. (What the
// suit needs of the game round it is stood in for as in tools/suit-check.mjs.)
import './dom.mjs';
import * as THREE from 'three';
import { Air, COM } from '../../src/gadgets/air.js';
import { LINE } from '../../src/finds/rules.js';

const noop = () => {};
function person() {
  const G = () => new THREE.Group(), root = G(), hips = G(), chest = G(), head = G(); hips.position.y = 0.95; chest.position.y = 0.25; head.position.y = 0.42; root.add(hips); hips.add(chest); chest.add(head);
  const arms = [-1, 1].map(s => { const sh = G(), el = G(); sh.position.set(0.2 * s, 0.3, 0); el.position.y = -0.28; chest.add(sh); sh.add(el); return { sh, el, s, fore: 0.27 }; });
  const legs = [-1, 1].map(s => { const hip = G(), knee = G(), foot = G(); hip.position.x = 0.09 * s; knee.position.y = -0.4; foot.position.y = -0.4; hips.add(hip); hip.add(knee); knee.add(foot); return { hip, knee, foot, s }; });
  return { root, hips, chest, head, arms, legs, pose: noop };
}
export function suited(W) {
  const P = { pos: new THREE.Vector3(), obj: new THREE.Group(), leanG: new THREE.Group(), char: person(), facing: 0, speed: 0, vy: 0, t: 0, onGround: true }; P.obj.add(P.leanG); P.leanG.add(P.char.root);
  const any = new Proxy({}, { get: () => noop }), H = { g: { player: P, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), collision: W.C, trees: W.trees }, sky: W.sky, suit: { on: true, boosted: false }, audio: any, ui: any, fx: any, target: null };
  return { P, A: new Air(H) };
}
// from [x, y, z] (feet; on the ground: a run of `hop` metres and a jump), along way [[x, z], ...]; how 'swing' (let go when climbing at `go` radians) or 'dive' (head down for
// `dive` seconds, then glide); late: how slow the hands are, s; off: metres beside the start; line: acorns [x, y, z, ...]
// -> { path: [[t, x, y, z, mode]] (y: the body's middle), got, taken: [..] }
export function fly(W, { from, way, how = 'swing', secs = 14, fps = 60, go = 0.35, late = 0, off = 0, dive = 1.6, line = null, run = 9, hop = 6 }) {
  const { P, A } = suited(W), dt = 1 / fps, wish = new THREE.Vector3(), C = { wish, camFwd: new THREE.Vector3(), ax: 0, ay: 1, camYaw: 0, sprint: true, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
  const w0 = way[0], hx0 = w0[0] - from[0], hz0 = w0[1] - from[2], l0 = Math.hypot(hx0, hz0) || 1; P.pos.set(from[0] - hz0 / l0 * off, from[1], from[2] + hx0 / l0 * off); P.facing = Math.atan2(hx0, -hz0); A.take(); A.facing = P.facing; A.vel.set(hx0 / l0 * run, 0, hz0 / l0 * run); A.setMode('roof'); const low = from[1] < 0.5; if (low) A.toGround();
  const path = [], n = line ? line.length / 3 : 0, taken = new Uint8Array(n), q = new THREE.Vector3().copy(P.pos), wants = []; let k = 0, next = 0, prev = false, t0 = 0, left = 0; q.y += 1;
  for (let i = 0; i * dt < secs; i++) {
    const t = i * dt, x = P.pos.x, z = P.pos.z; while (k < way.length - 1 && Math.hypot(way[k][0] - x, way[k][1] - z) < 16) k++; let tx = way[k][0], tz = way[k][1];
    if (line) {   // a player looks at the acorn after the one he is about to take
      for (let j = next; j < Math.min(n, next + 5); j++) if ((line[j * 3] - x) * wish.x + (line[j * 3 + 2] - z) * wish.z < 1.5 && j === next) next++; const j = Math.min(n - 1, next); if (next < n) { const d = Math.hypot(line[j * 3] - x, line[j * 3 + 2] - z), m = d < 9 ? Math.min(n - 1, j + 1) : j; tx = line[m * 3]; tz = line[m * 3 + 2]; }
    }
    const l = Math.hypot(tx - x, tz - z) || 1; wish.set((tx - x) / l, 0, (tz - z) / l); C.camFwd.set(wish.x, -0.08, wish.z).normalize(); C.camYaw = Math.atan2(wish.x, -wish.z);
    let hold = false; C.dive = false; C.jump = false; const vy = A.vel.y, hs = Math.hypot(A.vel.x, A.vel.z);
    if (how === 'swing') hold = A.mode === 'swing' ? !(A.mt > 0.3 && Math.atan2(vy, hs) > go) : A.mode === 'air' ? A.mt > 0.2 && vy < 6 : A.mode === 'glide';
    else { if (A.mode === 'air' && !left) left = t; const a = left ? t - left : 0; C.dive = !!left && a > 0.25 && a < 0.25 + dive; hold = !!left && a >= 0.3 + dive; }
    if (A.mode === 'roof' && t > t0 + 0.05 && W.sky.floor(x + wish.x * 3.2, z + wish.z * 3.2, P.pos.y, 0.5)[0] < P.pos.y - 2.5) C.jump = true;   // (jumps at the edge)
    if (A.mode === 'swing' && !C.swingHeld && hold && prev) hold = true;
    wants.push(hold); const lag = Math.round(late / dt), h = wants[Math.max(0, wants.length - 1 - lag)]; C.swingHeld = h; C.swingPress = h && !prev; prev = h;
    A.easeCam(dt); if (!A.mode) {   // on your own feet: at the start a run and a jump; later the flight is over
      if (path.length && !low || left) break; const sp = 10.9; P.pos.x += wish.x * sp * dt; P.pos.z += wish.z * sp * dt; P.speed = sp; P.facing = C.camYaw; if ((P.pos.x - from[0]) ** 2 + (P.pos.z - from[2]) ** 2 > hop * hop) { left = t || 1e-6; A.jump(10.5); A.vel.x = wish.x * sp; A.vel.z = wish.z * sp; }
    } else { A.update(dt, C); A.lateUpdate(dt); }
    const bx = P.pos.x, by = P.pos.y + 1, bz = P.pos.z; path.push([t, bx, by, bz, A.mode || 'ground']);
    if (line) { const vx = q.x - bx, vy = q.y - by, vz = q.z - bz, vl = vx * vx + vy * vy + vz * vz; for (let j = 0; j < n; j++) { if (taken[j]) continue; const ax = line[j * 3] - bx, ay = line[j * 3 + 1] - by, az = line[j * 3 + 2] - bz, u = vl > 1e-6 ? Math.min(1, Math.max(0, (ax * vx + ay * vy + az * vz) / vl)) : 0; if ((ax - vx * u) ** 2 + (az - vz * u) ** 2 < LINE.reach.suit ** 2 && Math.abs(ay - vy * u) < LINE.reach.suit) taken[j] = 1; } }
    q.set(bx, by, bz);
  }
  return { path, taken: [...taken], got: taken.reduce((a, b) => a + b, 0), end: A.mode };
}
export { COM };
