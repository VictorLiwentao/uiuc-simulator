// Shooting a basketball indoors, the same in every gym: while you aim you face the hoop, the camera swings round behind your
// shoulder with the hoop in the picture, and the ball is in your two hands and goes up as the meter does. After the release your
// arms follow through and the camera stays to watch; walk away, or wait a moment, and it is yours again.
//   const V = new ShotView();   aiming: V.aim(g, root, hoop, v, dt, ball)   ball in the air: V.watch(dt)   else: V.rest(dt)   V.end()
// `hoop` and the ball are in `root`'s space; v: the meter, 0..1.
import * as THREE from 'three';
import { reach } from '../player.js';

export const SHOT = { back: 2.8, side: 0.8, up: 2.0, fov: 48, turn: 5, rest: 1.6 };
const a = new THREE.Vector3(), b = new THREE.Vector3(), way = (d) => Math.atan2(Math.sin(d), Math.cos(d));
export class ShotView {
  constructor(side = 1) { this.side = side; this.on = false; this.hoop = new THREE.Vector3(); this.o = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 55 }; this.yaw = this.thru = this.t = 0; }
  aim(g, root, hoop, v, dt, ball) {
    const P = g.player, R = g.rig; root.localToWorld(this.hoop.set(hoop.x, hoop.y, hoop.z)); const f = Math.atan2(this.hoop.x - P.pos.x, -(this.hoop.z - P.pos.z));
    if (!this.on) { this.on = true; this.g = g; this.yaw = R.yaw; this.o.pos.copy(g.camera.position); g.camera.getWorldDirection(a); this.o.look.copy(this.o.pos).addScaledVector(a, 4); this.o.fov = g.camera.fov; }
    if (P.speed < 0.4) { P.facing = f; P.obj.rotation.set(0, Math.PI - f, 0); }
    this.want = f; this.thru = 1; this.t = 0; this.shot(dt); this.arms(1.42 + 0.76 * v, 0.33 - 0.06 * v);
    P.obj.updateMatrixWorld(); ball.visible = true; ball.position.copy(root.worldToLocal(P.obj.localToWorld(a.set(0, 1.5 + 0.68 * v, 0.38 - 0.08 * v))));
  }
  watch(dt) { if (!this.on) return; this.t = 0; this.shot(dt); this.thru = Math.max(0, this.thru - dt * 1.7); if (this.thru > 0.25) this.arms(2.1, 0.42); }
  rest(dt) { if (!this.on) return; this.t += dt; if (this.t > SHOT.rest || this.g.player.speed > 0.4) this.end(); else { const t = this.t; this.watch(dt); this.t = t; } }
  end() { if (!this.on) return; this.on = false; const R = this.g.rig; if (R.ext && R.ext.override === this.o) R.ext.override = null; R.yaw = this.yaw; R.pitch = 0.05; R.hasHead = false; }
  arms(y, z) { const c = this.g.player.char; if (c && c.arms) for (const m of c.arms) reach(c, m, m.s * 0.12, y, z); }
  shot(dt) {
    const g = this.g, P = g.player, R = g.rig, o = this.o, d = way(this.want - this.yaw); this.yaw += d * (1 - Math.exp(-dt * SHOT.turn)); R.yaw = this.yaw;
    const sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), far = Math.hypot(this.hoop.x - P.pos.x, this.hoop.z - P.pos.z), k = 1 - Math.exp(-dt * 11);   // (ahead: sin, -cos; to the right: cos, sin)
    o.pos.lerp(b.set(P.pos.x - sx * SHOT.back + cz * SHOT.side * this.side, P.pos.y + SHOT.up, P.pos.z + cz * SHOT.back + sx * SHOT.side * this.side), k);
    o.look.lerp(b.set(P.pos.x + sx * far * 0.6, P.pos.y + 1.7 + (this.hoop.y - P.pos.y - 1.7) * 0.6, P.pos.z - cz * far * 0.6), k); o.fov += (SHOT.fov + (innerHeight > innerWidth ? 16 : 0) - o.fov) * k;
    if (!R.ext) R.ext = {}; R.ext.override = o; const c = g.camera; c.position.copy(o.pos); c.lookAt(o.look); if (Math.abs(c.fov - o.fov) > 0.01) { c.fov = o.fov; c.updateProjectionMatrix(); }   // (this frame too: the rig has been already)
  }
}
