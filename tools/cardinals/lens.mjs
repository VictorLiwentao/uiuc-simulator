// How the camera does while the robots fly the suit along the cardinals' ways: how much of the time a wall behind you
// squeezes it right up to your back, and how much of the time it looks out of the inside of something.
//   lens(W, hands) -> { near: share of frames closer than 1.8 m, inside: share of frames in a wall, turn: the fastest it turns by itself (rad/s) }
import * as THREE from 'three';
import { play } from './robot.mjs';
import { Chase, along } from '../../src/cardinals/rules.js';
import { ROUTES } from '../../src/cardinals/routes.js';
export async function lens(W, hands) {
  globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.innerHeight ??= 720; globalThis.innerWidth ??= 1280; const { CameraRig } = await import('../../src/camera.js');
  const T = { near: 0, inside: 0, n: 0, turn: 0, worst: '' }, by = {};
  for (const r of ROUTES) for (const h of hands) {
    const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.25, 4000), rig = new CameraRig(cam, W.C), I = { sens: 1, look: { dx: 0, dy: 0 }, zoom: 0, lastLook: 1e12, invert: false }, c = new Chase(r), p = [0, 0, 0]; let first = true, near = 0, n = 0, py = 0;
    const aim = (x, y, z) => { if (c.state === 'caught') return null; if (c.state === 'fly' || c.state === 'wait') for (let i = 0; i < c.F.length; i++) if (c.fx[i] === 1 && c.F[i] > c.at + 3) { along(c.T, c.F[i], p); if (Math.hypot(p[0] - x, p[2] - z) < 5) continue; return [p[0], p[2]]; } return [c.pos[0], c.pos[2]]; };
    play(W, { ...h, fps: 60, from: r.from.map(v => v / 10), aim, secs: 75, each: (dt, x, y, z, P, A) => { c.update(dt, x, y, z, true); const a = aim(x, y, z) || [x, z - 1], want = Math.atan2(a[0] - x, -(a[1] - z)); if (first) { rig.yaw = want; first = false; } rig.yaw += Math.atan2(Math.sin(want - rig.yaw), Math.cos(want - rig.yaw)) * 0.06; rig.ext = A.cam; rig.update(dt, I, P, true); if (!A.mode) return; const q = cam.position; n++; T.n++; if (rig.cur < 1.8) { near++; T.near++; } if (W.C.inside(q.x, q.z, q.y)) T.inside++; const s = rig.swerve || 0; T.turn = Math.max(T.turn, Math.abs(s - py) / dt); py = s; } });
    by[r.id] = Math.max(by[r.id] || 0, near / Math.max(1, n));
  }
  return { near: T.near / T.n, inside: T.inside / T.n, turn: T.turn, by };
}
if (process.argv[1].endsWith('lens.mjs')) { const { load } = await import('../finds/campus.mjs'), t0 = Date.now(), r = await lens(load(), [{ go: 0.22 }, { go: 0.35, late: 0.1 }, { go: 0.5, off: 1.5 }]); console.log(`near ${(r.near * 100).toFixed(2)}%  inside ${(r.inside * 100).toFixed(2)}%  turn ${r.turn.toFixed(1)}`, Object.entries(r.by).map(([k, v]) => k + ' ' + (v * 100).toFixed(1)).join(', '), Date.now() - t0, 'ms'); process.exit(0); }
