// Break the Ice: the people. The balconies on both sides and the glass behind the net, full for the night: two draw calls, and all the
// moving (jumping, arms in the air, pounding on the glass) is done by the graphics card.
import * as THREE from 'three';
import { dye, weld, LOOK } from './ice.js';
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
const VS = `#include <common>
  attribute vec3 aC, iShirt, iSkin, iHair; attribute float aK; attribute vec2 iPh; uniform float uT, uCheer; varying vec3 vC, vN; varying float vY;
  void main() {
    vec3 p = position, n = normal; float who = aK, up = uCheer * step(iPh.y, 0.35 + uCheer), hop = up * abs(sin(uT * (6.0 + iPh.x) + iPh.x * 6.283)) * 0.24;
    // arms: 3 the left, 4 the right, round the shoulder
    if (who > 2.5) { float s = who > 3.5 ? 1.0 : -1.0, a = (0.25 + up * (2.35 + 0.35 * sin(uT * 13.0 + iPh.x * 9.0 + s))) * s; vec2 o = vec2(s * 0.2, 0.62), d = p.xy - o; float c = cos(a), q = sin(a); p.xy = o + vec2(d.x * c - d.y * q, d.x * q + d.y * c); }
    p.y += hop + sin(uT * 1.6 + iPh.x * 6.283) * 0.012; p.x += sin(uT * 0.9 + iPh.x * 20.0) * 0.02;
    vC = who < 0.5 ? iShirt : who < 1.5 ? iSkin : who < 2.5 ? iHair : iShirt; if (who > 2.5 && aC.x < 0.5) vC = iSkin; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * mat3(instanceMatrix) * n; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FS = `uniform float uSiren, uLit; uniform vec3 uL1; varying vec3 vC, vN; varying float vY;
  void main() { vec3 n = normalize(vN); float l = 0.42 + 0.5 * max(dot(n, uL1), 0.0) + 0.2 * n.y; gl_FragColor = vec4(vC * l * uLit * (0.6 + 0.5 * vY) + uSiren * vec3(0.5, 0.04, 0.02) * (0.4 + 0.6 * vY), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export class Stands {
  constructor(rows, low) {
    const S = low ? 6 : 10, cap = (r, h) => new THREE.CapsuleGeometry(r, h, low ? 2 : 3, S), geo = weld([dye(cap(0.21, 0.36).translate(0, 0.36, 0), '#fff', 0), dye(new THREE.SphereGeometry(0.135, S, low ? 5 : 8).translate(0, 0.94, 0.02), '#fff', 1), dye(new THREE.SphereGeometry(0.15, S, 4, 0, 6.2832, 0, 1.45).rotateX(-0.45).translate(0, 0.97, -0.015), '#fff', 2), ...[-1, 1].flatMap(s => [dye(cap(0.06, 0.3).translate(s * 0.24, 0.42, 0.05), '#fff', s > 0 ? 4 : 3), dye(new THREE.SphereGeometry(0.065, 6, 4).translate(s * 0.24, 0.2, 0.06), '#000', s > 0 ? 4 : 3)])]);
    const N = rows.length, at = { iShirt: new Float32Array(N * 3), iSkin: new Float32Array(N * 3), iHair: new Float32Array(N * 3), iPh: new Float32Array(N * 2) }, c = new THREE.Color(), SHIRT = ['#ff5f05', '#ff5f05', '#ff7a2a', '#1d3f86', '#1d3f86', '#13294b', '#f2f4f8', '#f2f4f8', '#ffb347', '#7fa8d8'], SKIN = ['#f2c9a4', '#e0a97c', '#c68657', '#8d5a3a', '#5e3b26', '#f5d5b8', '#d99f73'], HAIR = ['#1b1410', '#2b1a10', '#4a2c17', '#7a4a22', '#c08a45', '#15120f', '#8a8a8c'];
    const m = this.mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...LOOK, uCheer: { value: 0 }, uLit: { value: 1 } } }), N), o = new THREE.Object3D(); m.name = 'rink-crowd'; m.frustumCulled = false;
    rows.forEach(([x, y, z, ry, k = 1], i) => { o.position.set(x + (rnd(i) - 0.5) * 0.12, y, z + (rnd(i + 999) - 0.5) * 0.16); o.rotation.y = ry + (rnd(i + 77) - 0.5) * 0.4; o.scale.setScalar(k * (0.9 + rnd(i + 5) * 0.2)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); for (const [n, L] of [['iShirt', SHIRT], ['iSkin', SKIN], ['iHair', HAIR]]) { c.set(L[Math.floor(rnd(i * 3 + n.length * 17) * L.length)]); at[n].set([c.r, c.g, c.b], i * 3); } at.iPh.set([rnd(i + 31), rnd(i + 63)], i * 2); });
    for (const k in at) geo.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], k === 'iPh' ? 2 : 3)); this.u = m.material.uniforms; this.cheer = 0;
  }
  // how loud they are goes up at once and settles slowly
  up(k) { this.cheer = Math.max(this.cheer, k); }
  update(dt) { this.cheer = Math.max(0, this.cheer - dt * 0.42); this.u.uCheer.value += (Math.min(1, this.cheer) - this.u.uCheer.value) * (1 - Math.exp(-8 * dt)); }
}
