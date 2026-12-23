// The big worlds in the campus sky: beat a world's king and that world hangs over campus from then on, like one more moon
// (faint by day, bright at night, behind the clouds of an overcast day). One small mesh for all of them: a quad for each
// world, placed on the sky's sphere round the camera, with the pictures tools/world-pictures.mjs took (cut out, `<id>Sky`).
// Nothing is made or loaded until the first world has been won.
import * as THREE from 'three';
import { U } from '../env.js';
import { bus } from '../bus.js';
import { WORLDS } from './world/list.js';

const FAR = 8200, D = Math.PI / 180;
const AT = { quad: [-24, 24, 5.4], corn: [21, 30, 4.4], bell: [-3, 37, 3.6], winter: [47, 21, 4.0] };   // degrees east of north, up, across
const won = (s) => WORLDS.filter(w => (((s.worlds || {})[w.id] || {}).king));

export class SkyWorlds {
  constructor(fun) { this.fun = fun; this.mesh = null; this.key = ''; this.fade = 1; bus.on('space', (e) => { if (!e.on) this.look(true); }); this.look(false); }
  // which worlds are won now? A new one rises while you watch
  look(rise) { const L = won(this.fun.s), key = L.map(w => w.id).join(); if (key === this.key) return; const old = this.key.split(','); this.key = key; this.make(L, rise ? L.filter(w => !old.includes(w.id)).map(w => w.id) : []); }
  async make(L, fresh) {
    let pic; try { pic = (await import('./world/pictures.js')).default; } catch { this.key = ''; return; }
    const S = 192, cv = document.createElement('canvas'); cv.width = S * L.length; cv.height = S; const x = cv.getContext('2d');
    await Promise.all(L.map(async (w, i) => { if (!pic[w.id + 'Sky']) return; const im = new Image(); im.src = pic[w.id + 'Sky']; try { await im.decode(); x.drawImage(im, i * S, 0, S, S); } catch { /* (that one stays away) */ } }));
    if (this.key !== L.map(w => w.id).join()) return; this.gone();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter;
    const P = [], T = [], N = [], I = [], c = new THREE.Vector3(), e = new THREE.Vector3(), u = new THREE.Vector3(), n = L.length;
    L.forEach((w, i) => { const [az, el, big] = AT[w.id], r = FAR * Math.tan(big * D / 2) / 0.78; c.set(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)); e.set(Math.cos(az * D), 0, Math.sin(az * D)); u.crossVectors(e, c).normalize(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(c.x * FAR + (e.x * a + u.x * b) * r, c.y * FAR + (e.y * a + u.y * b) * r, c.z * FAR + (e.z * a + u.z * b) * r); T.push((i + 0.5 + a * 0.495) / n, 0.5 + b * 0.495); N.push(fresh.includes(w.id) ? 1 : 0); } const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setAttribute('fresh', new THREE.Float32BufferAttribute(N, 1)); G.setIndex(I); this.fade = fresh.length ? 0 : 1;
    const M = new THREE.ShaderMaterial({ uniforms: { map: { value: tx }, uNight: U.uNight, uCover: U.uCover, uFade: { value: this.fade } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // (the sky's own alpha, 0 for the post pass, stays)
      vertexShader: 'attribute float fresh; varying vec2 vU; varying float vF; uniform float uFade; void main() { vU = uv; vF = mix(1.0, uFade, fresh); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position + vec3(0.0, (vF - 1.0) * 2600.0, 0.0), 1.0); gl_Position = p; }',
      fragmentShader: `uniform sampler2D map; uniform float uNight, uCover; varying vec2 vU; varying float vF; void main() { vec4 t = texture2D(map, vU); float a = t.a * vF * mix(0.62, 1.0, uNight) * (1.0 - smoothstep(0.55, 0.95, uCover)); if (a < 0.004) discard; gl_FragColor = vec4(t.rgb * mix(1.12, 0.86, uNight), a);
        #include <colorspace_fragment>
      }` });
    const m = this.mesh = new THREE.Mesh(G, M); m.name = 'sky-worlds'; m.frustumCulled = false; m.renderOrder = -9; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; this.fun.g.scene.add(m);
    if (fresh.length) setTimeout(() => this.fun.g.hud.toast('Look up, to the north', `${WORLDS.find(w => w.id === fresh[0]).name} hangs over campus now. For good.`, 6000), 1800);
  }
  gone() { const m = this.mesh; if (!m) return; m.removeFromParent(); m.geometry.dispose(); m.material.uniforms.map.value.dispose(); m.material.dispose(); this.mesh = null; }
  update(dt) { if (this.mesh && this.fade < 1) { this.fade = Math.min(1, this.fade + dt / 4); const k = this.fade; this.mesh.material.uniforms.uFade.value = k * k * (3 - 2 * k); } }
}
