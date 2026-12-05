// Post-processing on High quality: multisampled HDR render, soft bloom (sun, lamps, lit windows), then one final pass
// that tone maps (ACES), grades gently, adds a vignette and dithers. The sky is authored in display colours and was never
// tone mapped, so it writes alpha 0 and the final pass leaves it as authored (same look as the direct path).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './env.js';
import { params } from './config.js';

// Scalable ambient occlusion (screen space, half resolution): contact shading where walls meet the ground, under
// eaves and benches, between steps and in corners, which flat sky light alone never gives. Computed from the scene
// depth after the main render, blurred with a depth-aware filter, then applied to the HDR colour in the final pass.
const AO_FS = `
  uniform highp sampler2D tDepth; uniform mat4 uInvProj; uniform vec2 uRes; uniform float uRadius, uScale, uIntensity; varying vec2 vUv;
  vec3 vpos(vec2 uv) { float d = texture2D(tDepth, uv).x; vec4 p = uInvProj * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  void main() {
    float d = texture2D(tDepth, vUv).x;
    if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 P = vpos(vUv);
    vec2 px = 1.0 / uRes;
    vec3 pr = vpos(vUv + vec2(px.x, 0.0)), pl = vpos(vUv - vec2(px.x, 0.0)), pu = vpos(vUv + vec2(0.0, px.y)), pd = vpos(vUv - vec2(0.0, px.y));
    vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;
    vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
    vec3 N = normalize(cross(dx, dy));
    float ssR = uRadius * uScale / -P.z;                     // radius in AO pixels
    if (ssR < 1.5) { gl_FragColor = vec4(1.0); return; }
    ssR = min(ssR, 90.0);
    float rnd = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float r2 = uRadius * uRadius, sum = 0.0, bias = 0.035 + 0.0015 * -P.z;   // ignore steps of a few cm (door panels, trims)
    const int NS = 12;
    for (int i = 0; i < NS; i++) {
      float a = (float(i) + 0.5) / float(NS);
      float ang = a * 43.98 + rnd;                           // 7 turns of a spiral
      vec2 o = vec2(cos(ang), sin(ang)) * a * ssR * px, q = vUv + o;
      if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;   // off screen: no data, not a wall
      vec3 v = vpos(q) - P;
      float vv = dot(v, v), vn = dot(v, N);
      float f = max(r2 - vv, 0.0);
      sum += f * f * f * max((vn - bias) / (0.04 + vv), 0.0);
    }
    float ao = max(0.0, 1.0 - sum * uIntensity * 5.0 / (r2 * r2 * r2 * float(NS)));
    // fade out with distance so far terrain does not grey out
    ao = mix(ao, 1.0, smoothstep(60.0, 140.0, -P.z));
    gl_FragColor = vec4(ao, 1.0, 1.0, 1.0);
  }`;
const AO_BLUR = `
  uniform sampler2D tAO; uniform highp sampler2D tDepth; uniform vec2 uDir, uRes; uniform float uNear, uFar; varying vec2 vUv;
  float lin(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  void main() {
    float z0 = lin(texture2D(tDepth, vUv).x);
    float s = 0.0, w = 0.0;
    for (int i = -3; i <= 3; i++) {
      vec2 uv = vUv + uDir * float(i) / uRes;
      float z = lin(texture2D(tDepth, uv).x);
      float k = exp(-float(i * i) / 8.0) * max(0.0, 1.0 - abs(z - z0) / (0.04 * z0 + 0.05));
      s += texture2D(tAO, uv).r * k; w += k;
    }
    gl_FragColor = vec4(s / max(w, 1e-4), 1.0, 1.0, 1.0);
  }`;
const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

class AOPass extends Pass {
  constructor(camera, final) {
    super();
    this.needsSwap = false; this.camera = camera; this.final = final;
    const mk = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, depthBuffer: false });
    this.a = mk(); this.b = mk();
    this.ao = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: AO_FS, depthTest: false, depthWrite: false,
      uniforms: { tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(4, 4) }, uRadius: { value: 1.4 }, uScale: { value: 1 }, uIntensity: { value: 0.75 } } });
    this.blur = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: AO_BLUR, depthTest: false, depthWrite: false,
      uniforms: { tAO: { value: null }, tDepth: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uRes: { value: new THREE.Vector2(4, 4) }, uNear: { value: 0.25 }, uFar: { value: 1000 } } });
    this.quad = new FullScreenQuad(this.ao);
  }
  setSize(w, h) {
    const W = Math.max(1, Math.round(w / 2)), H = Math.max(1, Math.round(h / 2));
    this.a.setSize(W, H); this.b.setSize(W, H);
    this.ao.uniforms.uRes.value.set(W, H); this.blur.uniforms.uRes.value.set(W, H);
  }
  render(renderer, writeBuffer, readBuffer) {
    const cam = this.camera, depth = readBuffer.depthTexture;
    const u = this.ao.uniforms;
    u.tDepth.value = depth; u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uScale.value = cam.projectionMatrix.elements[5] * 0.5 * this.a.height;
    this.quad.material = this.ao; renderer.setRenderTarget(this.a); this.quad.render(renderer);
    const b = this.blur.uniforms; b.tDepth.value = depth; b.uNear.value = cam.near; b.uFar.value = cam.far;
    b.tAO.value = this.a.texture; b.uDir.value.set(1, 0); this.quad.material = this.blur; renderer.setRenderTarget(this.b); this.quad.render(renderer);
    b.tAO.value = this.b.texture; b.uDir.value.set(0, 1); renderer.setRenderTarget(this.a); this.quad.render(renderer);
    this.final.uniforms.tAO.value = this.a.texture;
  }
}

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, tAO: { value: null }, uAO: { value: 1 }, uExposure: { value: 0.95 }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uVignette: { value: 0.18 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tAO; uniform float uAO; uniform float uExposure, uTime, uVignette; uniform vec2 uRes; varying vec2 vUv;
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
      s.rgb *= mix(1.0, texture2D(tAO, vUv).r, uAO * clamp(s.a, 0.0, 1.0));
      vec3 c = mix(clamp(s.rgb, 0.0, 1.0), pfxAces(s.rgb), clamp(s.a, 0.0, 1.0));
      // gentle filmic grade: natural saturation (greens held back a little), warm mids, slightly lifted blacks
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float gx = clamp((c.g - max(c.r, c.b)) * 4.0, 0.0, 1.0);
      c = mix(vec3(l), c, 1.02 - 0.1 * gx);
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
    rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType;
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.final = new ShaderPass(FinalShader);
    this.aoPass = new AOPass(camera, this.final);
    this.aoOn = !params.has('noao') && localStorage.getItem('uiuc.ao') !== '0';
    this.aoPass.enabled = this.aoOn; this.final.uniforms.uAO.value = this.aoOn ? 1 : 0;
    this.composer.addPass(this.aoPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.6, 1.05);
    // add bloom to colour only: alpha marks the sky and must survive
    const bm = this.bloom.blendMaterial;
    bm.blending = THREE.CustomBlending; bm.blendEquation = THREE.AddEquation;
    bm.blendSrc = THREE.OneFactor; bm.blendDst = THREE.OneFactor; bm.blendSrcAlpha = THREE.ZeroFactor; bm.blendDstAlpha = THREE.OneFactor;
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.final);
  }
  setEnabled(on) { this.enabled = this.available && on; localStorage.setItem('uiuc.fx', on ? '1' : '0'); }
  // AO reach in metres: 1.4 suits buildings and trees outside; rooms and corridors need a short one, or walls a metre
  // apart darken each other (interiors/index.js sets it on the way in and back out)
  setAORadius(r) { if (this.aoPass) this.aoPass.ao.uniforms.uRadius.value = r; }
  // ambient occlusion on or off (the auto graphics ladder drops it first on slow GPUs)
  setAO(on, save = true) {
    if (!this.available) return;
    this.aoOn = on; this.aoPass.enabled = on; this.final.uniforms.uAO.value = on ? 1 : 0;
    if (save) localStorage.setItem('uiuc.ao', on ? '1' : '0');
  }
  setSize(w, h) {
    if (!this.available) return;
    this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h);
    this.final.uniforms.uRes.value.set(w, h);
  }
  // draw another scene (an interior) instead of the campus
  setScene(s) { this.scene = s; if (this.composer) for (const p of this.composer.passes) if (p.scene !== undefined && p.camera === this.camera) p.scene = s; }
  render(dt = 0) {
    U.uSkyAlpha.value = this.enabled ? 0 : 1;
    if (!this.enabled) { this.r.render(this.scene, this.camera); return; }
    this.final.uniforms.uExposure.value = this.r.toneMappingExposure;
    this.final.uniforms.uTime.value += dt;
    this.composer.render(dt);
  }
}
