// The present: a small navy box with an orange ribbon goes from June's hands up over your head, holds there a moment, and
// opens in a burst of light. Then the suit is on you. One mesh, built when it is needed and let go right after.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from '../env.js';

const part = (geo, hex) => { const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function build() {
  const NAVY = '#1d3f73', OR = '#ff6a12', loop = (s) => new THREE.TorusGeometry(0.075, 0.02, 8, 20).scale(1, 0.72, 1.5).rotateZ(s * 0.5).translate(s * 0.075, 0.245, 0);
  const g = mergeGeometries([part(box(0.36, 0.26, 0.36), NAVY), part(box(0.395, 0.08, 0.395, 0, 0.13, 0), '#24508f'), part(box(0.07, 0.345, 0.405, 0, 0.0, 0), OR), part(box(0.405, 0.345, 0.07, 0, 0.0, 0), OR), part(loop(1), OR), part(loop(-1), OR), part(new THREE.SphereGeometry(0.032, 10, 8).translate(0, 0.21, 0), OR)]);
  const m = new THREE.Mesh(g, fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.05 }))); m.castShadow = true; m.name = 'gift'; return m;
}
const HOLD = 0.65, OPEN = 1.1;   // s: over your head, and open
export class Gift {
  constructor(fun) { this.fun = fun; this.m = null; }
  // from June to over the player's head; then() when it opens
  give(from, then) {
    if (this.m) this.gone(); const m = this.m = build(); this.t = 0; this.then = then; this.a = new THREE.Vector3(from.x, 1.25, from.z); this.b = new THREE.Vector3(); this.fun.g.scene.add(m); m.position.copy(this.a); this.fun.sfx.whoosh();
  }
  gone() { const m = this.m; this.m = null; if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
  update(dt) {
    const m = this.m; if (!m) return; const P = this.fun.g.player.pos, fx = this.fun.fx; this.t += dt; const t = this.t, k = Math.min(1, t / 0.55), e = 1 - Math.pow(1 - k, 3);
    this.b.set(P.x, P.y + 2.28, P.z); m.position.lerpVectors(this.a, this.b, e); m.position.y += Math.sin(k * Math.PI) * 0.55; m.rotation.y = e * 6.4 + t * 0.8;
    const w = t > HOLD ? Math.sin((t - HOLD) * 46) * 0.09 * Math.min(1, (t - HOLD) * 3) : 0; m.rotation.z = w; m.scale.setScalar(0.5 + 0.5 * e + (t > HOLD ? (t - HOLD) * 0.35 : 0));   // (it can hardly wait)
    if (Math.random() < dt * 22) fx.emit('spark', m.position.x, m.position.y, m.position.z, { speed: 1, size: 0.3 });
    if (t < OPEN) return;
    fx.burst('star', m.position.x, m.position.y, m.position.z, 30, { speed: 4 }); fx.burst('confetti', m.position.x, m.position.y, m.position.z, 36, { speed: 4, up: 1 }); this.gone(); const f = this.then; this.then = null; f && f();
  }
}
