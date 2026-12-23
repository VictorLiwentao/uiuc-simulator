// The light from the Observatory: a slim beam out of the telescope into the sky, seen from the Main Quad by day and by night.
// On only while Orientation sends you there. One ribbon that always turns its flat side to you: one draw call.
import * as THREE from 'three';
import { U } from '../env.js';
import { SPOT } from '../planets/index.js';

const LONG = 620;
export class Beam {
  constructor(fun) { this.fun = fun; this.g = fun.g; this.m = null; this.k = 0; this.want = 0; this.t = 0; }
  // out of the glass of the telescope, the way it points (it looks higher while the light is on: a beam to steer by)
  aim(on) { const T = this.fun.planets.tube; if (this.rest === undefined) this.rest = T.rotation.x; T.rotation.x = on ? 1.02 : this.rest; T.updateWorldMatrix(true, true); return T; }
  build() {
    const T = this.aim(true), d = new THREE.Vector3(0, 0, -1), o = new THREE.Vector3(); d.transformDirection(T.matrixWorld); T.getWorldPosition(o); o.addScaledVector(d, 0.87);
    const N = 24, P = [], S = [], I = []; for (let i = 0; i <= N; i++) { const t = Math.pow(i / N, 1.6); P.push(t, 0, 0, t, 0, 0); S.push(-1, 1); if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('side', new THREE.Float32BufferAttribute(S, 1)); G.setIndex(I);
    this.u = { uO: { value: o }, uD: { value: d }, uK: { value: 0 }, uT: { value: 0 }, uNight: U.uNight }; this.y0 = o.y;
    const M = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute float side; uniform vec3 uO, uD; uniform float uK; varying vec2 vU; void main() { float t = position.x * uK; vec3 p = uO + uD * (t * ${LONG.toFixed(1)}), v = cameraPosition - p, s = normalize(cross(uD, v)); float far = length(v);
        p += s * side * max(0.13 + t * 13.0, far * 0.0035); vU = vec2(side, position.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uK, uT, uNight; varying vec2 vU; void main() { float s = min(1.0, abs(vU.x)), core = pow(1.0 - s, 5.0), a = (pow(1.0 - s, 1.6) * 0.42 + core * 0.5) * pow(max(0.0, 1.0 - vU.y), 1.25) * smoothstep(0.0, 0.002, vU.y); a *= mix(0.95, 0.72, uNight) * (0.94 + 0.06 * sin(uT * 1.7 - vU.y * 26.0)) * smoothstep(0.0, 0.15, uK);
        if (a < 0.003) discard; gl_FragColor = vec4(mix(vec3(0.62, 0.9, 1.0), vec3(1.0), 0.35 + core * 0.65), a);
        #include <colorspace_fragment>
      }` });
    const m = this.m = new THREE.Mesh(G, M); m.name = 'telescope-beam'; m.frustumCulled = false; m.renderOrder = 5; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; this.g.scene.add(m);
  }
  set(on) { this.want = on ? 1 : 0; if (on && !this.m) this.build(); }
  update(dt) {
    const m = this.m; if (!m) return; if (this.k !== this.want) this.k = Math.max(0, Math.min(1, this.k + Math.sign(this.want - this.k) * dt / 1.6)); if (Math.abs(this.want - this.k) < 0.001) this.k = this.want;
    if (!this.k && !this.want) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); this.m = null; this.aim(false); return; }
    this.t += dt; const e = this.k * this.k * (3 - 2 * this.k), T = this.g.terrain; this.u.uK.value = e; this.u.uT.value = this.t; this.u.uO.value.y = this.y0 + (T && T.k ? T.warp(SPOT.x, SPOT.z) : 0); m.visible = !this.g.indoors;
  }
}
