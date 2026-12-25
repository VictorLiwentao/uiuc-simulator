// A short camera move while June talks (the campus is paused and nobody can be hurt): the view from a roof, or a look at
// something in the distance. Under four seconds; it ends the moment her words do (any press), and the view flows back to the
// player's own camera. With reduced motion asked for there is no move at all, only the words.
import * as THREE from 'three';
import { sightOf, wayFree } from '../sight.js';

const ease = (k) => k * k * (3 - 2 * k), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Shot {
  constructor(game) { this.g = game; this.on = false; this.back = 0; this.t = 0; this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.v = new THREE.Vector3(); this.from = new THREE.Vector3(); this.eye = new THREE.Vector3(); this.still = () => matchMedia('(prefers-reduced-motion: reduce)').matches; }
  start(kind, sec) { const g = this.g, C = g.camera; if (this.still()) return false; this.on = true; this.kind = kind; this.t = 0; this.sec = sec; this.back = 0; this.from.copy(C.position); C.getWorldDirection(this.v); this.yaw = Math.atan2(this.v.x, -this.v.z); this.pitch = Math.asin(this.v.y); this.fov = C.fov; return true; }
  // over the roofs: up and back a little, and round to the Main Quad
  view(at) { if (!this.start('view', 3.6)) return; const P = this.g.player.pos, y = at ? Math.atan2(at.x - P.x, -(at.z - P.z)) : this.yaw + 2; this.to = y; let d = turn(y - this.yaw); this.d = Math.abs(d) < 0.02 ? 0.02 : d; this.bow = Math.max(0, 1.1 - Math.abs(d)) * -Math.sign(d); }
  // at a point { x, y, z, zoom }: closer the further it is
  look(p) {
    const P = this.g.player.pos, l = Math.hypot(p.x - P.x, p.z - P.z) || 1, ux = (p.x - P.x) / l, uz = (p.z - P.z) / l; let C = null;
    // (nothing in the way: the first of a few places, higher and to the sides, with a free line to it; none: no picture at all)
    if (p.lift) C = [P.x + ux * 0.7, P.y + 2 + p.lift, P.z + uz * 0.7]; else { const S = sightOf(this.g, P.x, P.z, Math.min(70, l + 4)), t = [p.x, p.y + 0.6, p.z]; for (const [side, up] of [[0, 2], [2.5, 2.4], [-2.5, 2.4], [0, 5], [5, 4], [-5, 4], [0, 9], [0, 13]]) { const c = [P.x + ux * 0.7 - uz * side, P.y + up, P.z + uz * 0.7 + ux * side]; if (wayFree(S, t, c) === Infinity) { C = c; break; } } }
    if (!C || !this.start('look', 1.5)) return; C = this.eye.set(...C); this.at = p;   // (from your own eyes, or a lamp post would be all there is to see; lift: up over the trees first)
    this.to = Math.atan2(p.x - C.x, -(p.z - C.z)); this.d = turn(this.to - this.yaw); this.up = Math.atan2(p.y - C.y, Math.hypot(p.x - C.x, p.z - C.z)); }
  // her last word: the player looks where the shot looked
  end() { if (!this.on) return; this.on = false; this.back = this.len = this.kind === 'look' && this.at.lift ? 0.8 : 0.45; const r = this.g.rig; r.yaw = this.yaw + this.d * ease(Math.min(1, this.t / this.sec)); r.pitch = 0.1; r.hasHead = false; }
  update(dt) {
    const g = this.g, C = g.camera;
    if (this.on) {
      if (g.state !== 'paused') { this.end(); return; }
      this.t += dt; const k = Math.min(1, this.t / this.sec), e = ease(k), P = g.player.pos;
      let yaw = this.yaw + this.d * e, pitch, fov = this.fov;
      if (this.kind === 'view') {
        yaw += Math.sin(e * Math.PI) * this.bow; pitch = this.pitch + (-0.16 - this.pitch) * e; fov = this.fov + 5 * e; const b = this.room(P, yaw, 5.6); this.b = this.b === undefined || this.t === dt ? b : this.b + (b - this.b) * Math.min(1, dt * 5);
        this.p.set(P.x - Math.sin(yaw) * this.b, P.y + 2.9, P.z + Math.cos(yaw) * this.b); C.position.copy(this.from).lerp(this.p, ease(Math.min(1, this.t / 1.1)));
      } else { pitch = this.pitch + (this.up - this.pitch) * e; fov = this.fov * (1 + (this.at.zoom - 1) * e); C.position.copy(this.from).lerp(this.eye, ease(Math.min(1, this.t / (this.at.lift ? 1.5 : 0.8)))); }
      this.v.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).add(C.position); C.lookAt(this.v); if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
      this.p.copy(C.position); this.q.copy(C.quaternion); this.lastFov = C.fov;
    } else if (this.back > 0) {   // flow back to the player's camera, which has just been placed
      if (g.state !== 'play') { this.back = 0; return; }
      this.back -= dt; const e = ease(Math.max(0, this.back / this.len)); C.position.lerp(this.p, e); C.quaternion.slerp(this.q, e); C.fov += (this.lastFov - C.fov) * e; C.updateProjectionMatrix();
    }
  }
  // how far back the camera can stand behind the player before something is in its way
  room(P, yaw, want) { const c = this.g.collision; for (let d = 0.8; d <= want; d += 0.4) if (c.inside(P.x - Math.sin(yaw) * d, P.z + Math.cos(yaw) * d, P.y + 2.6)) return Math.max(0.4, d - 0.8); return want; }
}
