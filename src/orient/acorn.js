// The golden acorn on the edge of a roof: the first thing in the game you climb for. Turning slowly, a soft column of light
// over it so it can be found from the street by day and by night. Two draw calls, there only during that one step.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from '../env.js';

const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
function acornGeo() {   // nut, cap and stem in one, coloured by vertex
  const nut = lathe([[0, -0.62], [0.05, -0.56], [0.16, -0.47], [0.31, -0.3], [0.4, -0.1], [0.42, 0.08], [0.38, 0.14]]), cap = lathe([[0.47, 0.06], [0.52, 0.12], [0.5, 0.22], [0.4, 0.36], [0.22, 0.45], [0.07, 0.48], [0.055, 0.6], [0.07, 0.68], [0, 0.69]]);
  const P = [], C = [], c = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
  for (const [g, hex] of [[nut, '#ffcf4a'], [cap, '#c9761c']]) { const q = g.toNonIndexed(), a = q.attributes.position; c.set(hex); for (let i = 0; i < a.count; i += 3) { A.fromBufferAttribute(a, i); B.fromBufferAttribute(a, i + 1); D.fromBufferAttribute(a, i + 2); if (A.distanceTo(B) < 1e-5 || B.distanceTo(D) < 1e-5 || D.distanceTo(A) < 1e-5) continue; for (const q of [A, B, D]) { P.push(q.x, q.y, q.z); C.push(c.r, c.g, c.b); } } }   // (no triangles without an area: they have no normal, and one bad pixel blacks out half the picture)
  let G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G = mergeVertices(G, 1e-3); G.computeVertexNormals(); return G;
}
export class GoldAcorn {
  constructor(fun) { this.fun = fun; this.g = fun.g; this.obj = null; this.on = false; this.t = 0; this.fly = 0; this.to = new THREE.Vector3(); }
  build() {
    const G = this.obj = new THREE.Group(); G.name = 'gold-acorn'; G.visible = false;
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.28, emissive: '#ff9a1e', emissiveIntensity: 0.42 });   // (no haze on it: it has to be found)
    M.fog = false; this.nut = new THREE.Mesh(acornGeo(), M); this.nut.castShadow = true; G.add(this.nut);
    // the light: a tall strip that turns to face you, brightest at the acorn
    const S = new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 }, uT: { value: 0 }, uNight: U.uNight }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; vec4 transformed4 = vec4(position, 1.0); vec4 w = modelMatrix * transformed4; gl_Position = projectionMatrix * viewMatrix * terrainLift(w); }',
      fragmentShader: 'uniform float uK, uT, uNight; varying vec2 vU; void main() { float s = min(1.0, abs(vU.x * 2.0 - 1.0)), a = pow(max(0.0, 1.0 - s), 2.2) * pow(max(0.0, 1.0 - vU.y), 1.5) * smoothstep(0.0, 0.03, vU.y); a *= (0.62 + 0.06 * sin(uT * 2.0 - vU.y * 9.0)) * mix(1.0, 0.75, uNight) * uK; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.2), vec3(1.0, 0.93, 0.7), pow(1.0 - s, 4.0)), a);\n#include <colorspace_fragment>\n}' });
    S.vertexShader = '#include <common>\n' + S.vertexShader;
    this.ray = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 26).translate(0, 13, 0), S); this.ray.renderOrder = 5; G.add(this.ray); this.g.scene.add(G);
  }
  show(p) { if (!this.obj) this.build(); this.on = true; this.fly = 0; this.p = p; this.obj.position.set(p.x, p.y + 1.15, p.z); this.obj.scale.setScalar(1); this.obj.visible = true; this.ray.material.uniforms.uK.value = 1; }
  hide() { this.on = false; this.fly = 0; if (this.obj) this.obj.visible = false; }
  // got: it flies to you and bursts (from wherever it was: any roof will do)
  take() { if (!this.on) return; this.on = false; this.fly = 1e-3; this.from = this.obj.position.clone(); }
  update(dt) {
    if (!this.obj || !this.obj.visible) return;
    this.t += dt; const P = this.g.player.pos, C = this.g.camera.position, O = this.obj; this.nut.rotation.y = this.t * 1.5; this.nut.position.y = Math.sin(this.t * 2.2) * 0.09;
    this.ray.rotation.y = Math.atan2(C.x - O.position.x, C.z - O.position.z); this.ray.material.uniforms.uT.value = this.t;
    if (this.on && Math.random() < dt * 5) this.fun.fx.emit('spark', O.position.x + (Math.random() - 0.5) * 1.1, O.position.y + (Math.random() - 0.3), O.position.z + (Math.random() - 0.5) * 1.1, { speed: 0.4, up: 1, size: 0.35, life: 1.2 });
    if (this.fly) {
      this.fly = Math.min(1, this.fly + dt / 0.75); const k = this.fly, e = k * k * (3 - 2 * k); O.position.copy(this.from).lerp(this.to.set(P.x, P.y + 1.6, P.z), e); O.position.y += Math.sin(e * Math.PI) * 2; O.scale.setScalar(1 - 0.7 * e); this.ray.material.uniforms.uK.value = 1 - e;
      if (k >= 1) { this.hide(); this.fun.fx.burst('star', P.x, P.y + 1.6, P.z, 26, { speed: 4 }); this.fun.fx.burst('spark', P.x, P.y + 1.6, P.z, 26, { speed: 3 }); }
    }
  }
}
