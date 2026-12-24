// Fireworks over the dome: one draw for all of them. Each shell is a rocket that climbs, bursts and falls away in sparks with
// tails; where every spark is follows from its shell's clock alone (in the shader), so nothing is computed per spark here.
import * as THREE from 'three';

const SHELLS = 12, UP = 0.95, LIFE = 3.1, TAIL = 4;   // at once; seconds of climb, of burst; points in each spark's tail
export class Fireworks {
  // o: { low, warp(x, z), heard(kind, late, size) }: the sound is the caller's
  constructor(o) {
    this.o = o; const n = o.low ? 60 : 130, N = SHELLS * n * TAIL, D = new Float32Array(N * 3), S = new Float32Array(N * 3), rnd = (i) => { const s = Math.sin(i * 78.233 + 3.7) * 43758.5; return s - Math.floor(s); };
    for (let s = 0, k = 0; s < SHELLS; s++) for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + s, v = 0.82 + rnd(i + s * n) * 0.26, inner = i % 5 === 0 ? 0.45 : 1;   // (even over a ball, one in five in a ball inside it)
      for (let t = 0; t < TAIL; t++, k++) { D.set([Math.cos(a) * r * v * inner, y * v * inner, Math.sin(a) * r * v * inner], k * 3); S.set([s, t, rnd(i * 3.1 + s)], k * 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 3));
    this.p = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, -1)); this.q = Array.from({ length: SHELLS }, () => new THREE.Vector4()); this.a = Array.from({ length: SHELLS }, () => new THREE.Color()); this.b = Array.from({ length: SHELLS }, () => new THREE.Color());
    const m = new THREE.ShaderMaterial({
      uniforms: { uP: { value: this.p }, uQ: { value: this.q }, uA: { value: this.a }, uB: { value: this.b }, uH: { value: 900 } },
      vertexShader: `uniform vec4 uP[${SHELLS}]; uniform vec4 uQ[${SHELLS}]; uniform vec3 uA[${SHELLS}]; uniform vec3 uB[${SHELLS}]; uniform float uH; attribute vec3 aS; varying vec3 vC;
        void main() {
          int s = int(aS.x + 0.5); vec4 P = uP[s], Q = uQ[s]; float t = P.w - aS.y * (Q.y > 1.5 ? 0.10 : 0.045), size = 0.0, f = 0.0; vec3 p = P.xyz; vC = vec3(0.0);
          if (P.w >= 0.0 && P.w < ${UP}) {   // climbing: a few of the sparks are its trail
            float u = clamp((P.w - aS.z * 0.22) / ${UP}, 0.0, 1.0); p.y = mix(14.0, P.y, 1.0 - (1.0 - u) * (1.0 - u)); p.x += sin(u * 9.0 + P.x) * 0.35 + (aS.z - 0.5) * 0.3; if (abs(position.y) < 0.12 && aS.y < 0.5) { size = 0.55 * (1.0 - aS.z * 0.7); f = 0.9; vC = vec3(1.0, 0.72, 0.36) * f; }
          } else if (P.w >= ${UP}) {
            float b = max(0.0, t - ${UP}), k = b / ${LIFE}; float out1 = (1.0 - exp(-b * 2.1)) / 2.1; vec3 d = position; if (Q.y > 0.5 && Q.y < 1.5) d *= vec3(1.15, 0.28, 1.15);   // (0 a ball, 1 a ring, 2 a willow)
            p += d * Q.x * out1 * 2.0; p.y -= (Q.y > 1.5 ? 2.6 : 1.5) * b * b * (Q.y > 1.5 ? 0.9 : 0.7);
            f = (1.0 - smoothstep(0.5, 1.0, k + aS.z * 0.2)) * (1.0 - aS.y * 0.23); f *= mix(1.0, 0.35 + 0.65 * step(0.45, fract(P.w * 7.0 + aS.z * 13.0)), smoothstep(0.35, 0.6, k));   // (they twinkle as they go out)
            float hot = exp(-b * 5.0); vC = mix(length(position) < 0.6 ? uB[s] : uA[s], vec3(1.0, 0.95, 0.85), hot) * f * mix(1.0, 0.55, hot); size = (0.62 - aS.y * 0.1) * mix(1.0, 0.75, hot);
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = f <= 0.004 ? 0.0 : clamp(size * uH * projectionMatrix[1][1] / max(1.0, -mv.z), 1.5, 40.0); if (f <= 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float a = pow(1.0 - r, 2.0); gl_FragColor = vec4(vC * a * 1.5 + a * a * a * vC, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // (light only: alpha marks the sky for the finishing passes)
    });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.name = 'commence-fireworks'; this.mesh.visible = false; this.i = 0; this.n = 0; this.flash = 0;
  }
  shell(x, y, z, size = 1, a = '#ffb000', b = '#fff0c8') { const i = this.i = (this.i + 1) % SHELLS; this.p[i].set(x, y + this.o.warp(x, z), z, 0); this.q[i].set(17 * size, this.n++ % 4 === 1 ? 1 : this.n % 4 === 0 ? 2 : 0, size, 0); this.a[i].set(a); this.b[i].set(b); this.o.heard('up', 0, size); }
  update(dt, h) {
    let any = false; this.flash *= Math.exp(-dt * 4); this.mesh.material.uniforms.uH.value = h * 0.5;
    for (let i = 0; i < SHELLS; i++) { const p = this.p[i]; if (p.w < 0) continue; any = true; const was = p.w; p.w += dt; if (was < UP && p.w >= UP) { this.flash = Math.min(1.4, this.flash + 0.8 * this.q[i].z); this.o.heard('burst', this.q[i].y, this.q[i].z); } if (p.w > UP + LIFE + 0.4) p.w = -1; }
    this.mesh.visible = any;
  }
  clear() { for (const p of this.p) p.w = -1; this.mesh.visible = false; this.flash = 0; }
  free() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
