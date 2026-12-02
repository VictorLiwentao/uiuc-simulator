// Post-processing on High quality: multisampled HDR render, soft bloom (sun, lamps, lit windows), then one final pass
// that tone maps (ACES), grades gently, adds a vignette and dithers. The sky is authored in display colours and was never
// tone mapped, so it writes alpha 0 and the final pass leaves it as authored (same look as the direct path).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { U } from './env.js';

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uExposure: { value: 0.95 }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uVignette: { value: 0.18 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uExposure, uTime, uVignette; uniform vec2 uRes; varying vec2 vUv;
    vec3 pfxRRT(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
    vec3 pfxAces(vec3 color) {
      const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      color *= uExposure / 0.6; color = I * color; color = pfxRRT(color); color = O * color; return clamp(color, 0.0, 1.0);
    }
    vec3 pfxSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    float pfxHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main() {
      vec4 s = texture2D(tDiffuse, vUv);
      vec3 c = mix(clamp(s.rgb, 0.0, 1.0), pfxAces(s.rgb), clamp(s.a, 0.0, 1.0));
      // gentle grade: a touch more colour, warm mids, slightly lifted blacks
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.07);
      c *= vec3(1.012, 1.0, 0.982);
      c = c * 0.985 + 0.006;
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      c *= 1.0 - uVignette * smoothstep(0.35, 0.95, length(q));
      c = pfxSRGB(clamp(c, 0.0, 1.0));
      c += (pfxHash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class PostFX {
  constructor(renderer, scene, camera, quality) {
    this.r = renderer; this.scene = scene; this.camera = camera;
    this.available = quality.key === 'high';
    this.enabled = this.available && localStorage.getItem('uiuc.fx') !== '0';
    if (!this.available) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: renderer.getContext().getParameter(renderer.getContext().MAX_SAMPLES) >= 4 ? 4 : 0 });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.6, 1.05);
    // add bloom to colour only: alpha marks the sky and must survive
    const bm = this.bloom.blendMaterial;
    bm.blending = THREE.CustomBlending; bm.blendEquation = THREE.AddEquation;
    bm.blendSrc = THREE.OneFactor; bm.blendDst = THREE.OneFactor; bm.blendSrcAlpha = THREE.ZeroFactor; bm.blendDstAlpha = THREE.OneFactor;
    this.composer.addPass(this.bloom);
    this.final = new ShaderPass(FinalShader); this.composer.addPass(this.final);
  }
  setEnabled(on) { this.enabled = this.available && on; localStorage.setItem('uiuc.fx', on ? '1' : '0'); }
  setSize(w, h) {
    if (!this.available) return;
    this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h);
    this.final.uniforms.uRes.value.set(w, h);
  }
  render(dt = 0) {
    U.uSkyAlpha.value = this.enabled ? 0 : 1;
    if (!this.enabled) { this.r.render(this.scene, this.camera); return; }
    this.final.uniforms.uExposure.value = this.r.toneMappingExposure;
    this.final.uniforms.uTime.value += dt;
    this.composer.render(dt);
  }
}
