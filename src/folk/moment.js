// A scene of somebody's that plays itself (Ollie wakes up, Tilly's parade sets off): the camera is the scene's until it is over. It
// stands where nothing is in its way (sight.js), glides from one place to the next, and whoever walks through the picture is not
// drawn (crowd.js). You can still walk: "ahead" is where the camera looks.
//   const M = new Moment(g);   M.at(x, y, z, far, high, from)   every frame: M.hold(dt, x, y, z)   M.end()
import * as THREE from 'three';
import { sightOf, pickShot } from '../sight.js';

const TURNS = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, Math.PI], a = new THREE.Vector3();
export class Moment {
  constructor(g) { this.g = g; this.on = false; this.o = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }; this.to = new THREE.Vector3(); }
  // look at (x, y, z) from `far` metres off and `high` above it, from the side `from` (radians: 0 is +z) or the nearest one that is clear
  at(x, y, z, far, high, from) {
    const g = this.g, o = this.o, k = innerHeight > innerWidth ? 1.45 : 1, cams = []; for (const d of [1, 0.75]) for (const t of TURNS) cams.push([x + Math.sin(from + t) * far * k * d, y + high * d, z + Math.cos(from + t) * far * k * d]);
    this.to.set(...cams[pickShot(sightOf(g, x, z, far * k + 6), [x, y, z], cams)]); if (this.on) return; this.on = true; o.pos.copy(g.camera.position); g.camera.getWorldDirection(a); o.look.copy(o.pos).addScaledVector(a, Math.hypot(x - o.pos.x, z - o.pos.z)); o.fov = g.camera.fov;
  }
  hold(dt, x, y, z, k = 3.2) {
    if (!this.on) return; const o = this.o, R = this.g.rig, f = 1 - Math.exp(-dt * k); o.pos.lerp(this.to, f); o.look.lerp(a.set(x, y, z), 1 - Math.exp(-dt * k * 1.5)); o.fov += (50 - o.fov) * f; (R.ext || (R.ext = {})).override = o; R.yaw = Math.atan2(o.look.x - o.pos.x, -(o.look.z - o.pos.z)); R.pitch = 0.15;
  }
  end() { if (!this.on) return; this.on = false; const R = this.g.rig; if (R.ext && R.ext.override === this.o) R.ext.override = null; R.hasHead = false; }
}
