// Your eyes get used to the shade. The picture was exposed for the sun whatever you looked at, so a street in the shadow
// of its own buildings came out like dusk at one in the afternoon (in December that is most of campus, most of the day).
// Fifteen points of the view are looked up one after the other, one a frame: what is there (a wall, a roof, the ground:
// gadgets/skyline.js), and does a building stand between it and the sun? The more of them lie in the shade, the more the
// exposure is raised, slowly, as eyes do it; stepping back into the sun is quicker. env.js applies it (exposure and haze:
// the sky keeps its brightness). Nothing changes from high up, indoors, at night, or as far as clouds dim the sun.
import * as THREE from 'three';

const MOST = 0.55;                     // the lift for a view that lies wholly in the shade
const NEAR = 15, HIGH = 45;            // metres above the ground: full effect up to here, none from there
const SEE = 160, SUN = 260;            // how far to look, and how far off a building can still throw its shadow here
const UP = 1.6, DOWN = 0.5;            // seconds to get used to more shade, and to more sun
const JUMP = 40;                       // the camera moved this far in a frame: a trip; the new place looks right at once
const AT = []; for (const y of [0.42, -0.1, -0.62]) for (const x of [-0.75, -0.38, 0, 0.38, 0.75]) AT.push([x, y]);

export class Eyes {
  constructor(game) {
    this.g = game; this.k = 0;         // k: the lift now (exposure times 1 + k)
    this.dark = new Float32Array(AT.length).fill(-1); this.i = 0;   // per point: 1 shade, 0 sun, -1 sky
    this.p = new THREE.Vector3(1e9, 0, 0); this.d = new THREE.Vector3(); this.o = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.hit = {}; this.hit2 = {};
  }
  look(n) {
    const cam = this.g.camera, sky = this.g.gadgets.sky, sun = this.g.env.shadowDir, [x, y] = AT[n], { d, o, s } = this;
    d.set(x, y, 0.5).unproject(cam).sub(cam.position).normalize();
    const ground = d.y < -1e-3 ? cam.position.y / -d.y : Infinity, far = Math.min(ground, SEE);
    const h = far > 0.5 ? sky.ray(cam.position, d, far, this.hit) : null;
    if (h) { if (h.n.dot(sun) < 0.02) return 1; o.copy(h.p).addScaledVector(h.n, 0.25); }
    else if (ground <= SEE) o.copy(cam.position).addScaledVector(d, ground).setY(0.3);
    else return -1;
    return sky.ray(o, s.copy(sun), SUN, this.hit2) ? 1 : 0;
  }
  update(dt) {
    const g = this.g, cam = g.camera.position, e = g.env;
    if (g.indoors || !g.gadgets) { this.k = 0; this.p.setX(1e9); return; }
    const jump = this.p.distanceToSquared(cam) > JUMP * JUMP; this.p.copy(cam);
    // how much the sun matters now (nothing at night or under a closed sky, less while it is still low and golden)
    const sun = Math.min(1, e.sun.intensity / 4) * (1 - THREE.MathUtils.smoothstep(cam.y, NEAR, HIGH)) * (0.6 + 0.4 * THREE.MathUtils.smoothstep(e.state.el, 6, 16));
    if (sun <= 0.01) { this.k += (0 - this.k) * (jump ? 1 : Math.min(1, dt / DOWN)); return; }
    if (jump) for (let i = 0; i < AT.length; i++) this.dark[i] = this.look(i);
    else { this.i = (this.i + 7) % AT.length; this.dark[this.i] = this.look(this.i); }   // (7: neighbours in turn come from all over the view)
    let a = 0, n = 0; for (const v of this.dark) if (v >= 0) { a += v; n++; }
    const want = n ? MOST * sun * a / n : 0;
    this.k += (want - this.k) * (jump ? 1 : 1 - Math.exp(-dt / (want > this.k ? UP : DOWN)));
  }
}
