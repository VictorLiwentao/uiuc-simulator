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
import { TU } from './terrain.js';
import { params } from './config.js';

const AO_FADE = 60, AO_FAR = 140;   // metres: contact shading fades out here, so far ground does not grey over

// Ambient occlusion (screen space, half resolution): contact shading where walls meet the ground, under eaves and
// benches, between steps and in corners, which flat sky light alone never gives. Worked out from the scene's depth
// after the main render, smoothed along each surface, then applied to the HDR colour in the final pass.
//
// It must never draw on a plain surface. Three rules keep lawns, paving, walls and shop windows clean:
//  - positions come from exact depth texels (texelFetch at their own centres). Read between texels, a flat lawn seen at
//    a low angle came out as small steps, and the steps as dark stripes.
//  - the surface's slope is taken from the side where the depth runs on in a straight line (the depth buffer is linear
//    along any plane), so an edge next to a texel does not tilt it, and the smoothing follows the plane as well.
//  - it only dims light that throws no shadow of its own: the sky's, and in part the lamps'. Every lit surface writes the
//    share of it into alpha (env.js, opaque_fragment), so sunlit walls keep their sun, and glass, leaves and glowing
//    things, which write 1, take none of it.
const AO_DEPTH = `
  uniform highp sampler2D tDepth; uniform vec2 uZ;             // uZ: eye distance = x / (y - depth)
  ivec2 SZ;
  float dep(ivec2 t) { return texelFetch(tDepth, clamp(t, ivec2(0), SZ - 1), 0).x; }
  float dist(float d) { return uZ.x / (uZ.y - d); }`;
const AO_FS = `${AO_DEPTH}
  uniform vec4 uProj; uniform float uRadius, uScale, uIntensity;   // uProj: ndc to eye rays (scale xy, offset zw)
  vec3 pos(ivec2 t, float d) { float z = dist(d); return vec3(((vec2(t) + 0.5) / vec2(SZ) * 2.0 - 1.0 + uProj.zw) * uProj.xy * z, -z); }
  void main() {
    SZ = textureSize(tDepth, 0);
    ivec2 c = ivec2(gl_FragCoord.xy) * 2;
    float d = dep(c), z = dist(d);
    gl_FragColor = vec4(1.0, 1.0 / z, 0.0, 1.0);
    float ssR = uRadius * uScale / z;                          // the reach in depth texels
    if (z > ${AO_FAR}.0 || ssR < 3.0) return;                        // (the sky too)
    vec3 P = pos(c, d);
    float l1 = dep(c - ivec2(1, 0)), r1 = dep(c + ivec2(1, 0)), l2 = dep(c - ivec2(2, 0)), r2 = dep(c + ivec2(2, 0));
    float b1 = dep(c - ivec2(0, 1)), t1 = dep(c + ivec2(0, 1)), b2 = dep(c - ivec2(0, 2)), t2 = dep(c + ivec2(0, 2));
    vec3 dx = abs(2.0 * l1 - l2 - d) < abs(2.0 * r1 - r2 - d) ? P - pos(c - ivec2(1, 0), l1) : pos(c + ivec2(1, 0), r1) - P;
    vec3 dy = abs(2.0 * b1 - b2 - d) < abs(2.0 * t1 - t2 - d) ? P - pos(c - ivec2(0, 1), b1) : pos(c + ivec2(0, 1), t1) - P;
    vec3 N = normalize(cross(dx, dy));
    ssR = min(ssR, 180.0);
    float rnd = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float k = 1.0 / (uRadius * uRadius), sum = 0.0;
    const int NS = 12;
    for (int i = 0; i < NS; i++) {
      float a = (float(i) + 0.5) / float(NS), ang = a * 43.98 + rnd;      // 7 turns of a spiral
      a *= sqrt(a);                                                     // (closer together near the middle)
      ivec2 t = c + ivec2(vec2(cos(ang), sin(ang)) * a * ssR);
      if (any(lessThan(t, ivec2(0))) || any(greaterThanEqual(t, SZ))) continue;   // off screen: no data, not a wall
      vec3 v = pos(t, texelFetch(tDepth, t, 0).x) - P;
      float vv = dot(v, v), up = (dot(v, N) - 0.03) * inversesqrt(vv + 1e-5) - 0.1;   // how far it rises over the surface
      sum += max(up, 0.0) * max(1.0 - vv * k, 0.0) * (0.5 + 0.28 / (sqrt(vv) + 0.1));   // (steps of 3 cm and slopes under 6 degrees do not count; what is close counts most)
    }
    float ao = clamp(1.0 - uIntensity * sum / float(NS), 0.0, 1.0);
    gl_FragColor.r = mix(ao, 1.0, smoothstep(${AO_FADE}.0, ${AO_FAR}.0, z));
  }`;
// 7 taps along each axis in turn. 1 / distance runs straight along a plane on screen, so a neighbour counts when it lies
// where this surface goes on: a lawn or a pavement running off into the distance is smoothed as well as a wall.
const AO_BLUR = `
  uniform sampler2D tAO; uniform ivec2 uDir;
  void main() {
    ivec2 c = ivec2(gl_FragCoord.xy), hi = textureSize(tAO, 0) - 1;
    vec4 v[7]; for (int i = 0; i < 7; i++) v[i] = texelFetch(tAO, clamp(c + uDir * (i - 3), ivec2(0), hi), 0);
    float q = v[3].g, dl = q - v[2].g, dr = v[4].g - q, g = abs(dl) < abs(dr) ? dl : dr;
    float tol = 1.0 / (0.03 * q + 0.05 * q * q), s = v[3].r, w = 1.0;    // (3 % of the distance + 5 cm)
    for (int i = 0; i < 7; i++) {
      float o = float(i - 3); if (i == 3) continue;
      float k = exp(-o * o / 8.0) * max(0.0, 1.0 - abs(v[i].g - q - g * o) * tol);
      s += v[i].r * k; w += k;
    }
    gl_FragColor = vec4(s / w, q, 0.0, 1.0);
  }`;
const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

class AOPass extends Pass {
  constructor(camera, final) {
    super();
    this.needsSwap = false; this.camera = camera; this.final = final;
    const mk = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false });
    this.a = mk(); this.b = mk();
    const mat = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, uniforms });
    this.ao = mat(AO_FS, { tDepth: { value: null }, uZ: { value: new THREE.Vector2() }, uProj: { value: new THREE.Vector4() }, uRadius: { value: 1.4 }, uScale: { value: 1 }, uIntensity: { value: 3 } });
    this.blur = mat(AO_BLUR, { tAO: { value: null }, uDir: { value: new THREE.Vector2(1, 0) } });
    this.quad = new FullScreenQuad(this.ao);
  }
  setSize(w, h) {
    const W = Math.max(1, Math.ceil(w / 2)), H = Math.max(1, Math.ceil(h / 2));
    this.a.setSize(W, H); this.b.setSize(W, H);
  }
  render(renderer, writeBuffer, readBuffer) {
    const cam = this.camera, depth = readBuffer.depthTexture, e = cam.projectionMatrix.elements, n = cam.near, f = cam.far;
    const u = this.ao.uniforms, b = this.blur.uniforms;
    u.tDepth.value = depth; u.uZ.value.set(n * f / (f - n), f / (f - n)); u.uProj.value.set(1 / e[0], 1 / e[5], e[8], e[9]);
    u.uScale.value = e[5] * 0.5 * readBuffer.height;
    this.quad.material = this.ao; renderer.setRenderTarget(this.a); this.quad.render(renderer);
    this.quad.material = this.blur;
    b.tAO.value = this.a.texture; b.uDir.value.set(1, 0); renderer.setRenderTarget(this.b); this.quad.render(renderer);
    b.tAO.value = this.b.texture; b.uDir.value.set(0, 1); renderer.setRenderTarget(this.a); this.quad.render(renderer);
    this.final.uniforms.tAO.value = this.a.texture;
  }
}

// Bloom (sun, lamps, lit windows): three.js's own, but the glow goes to the final pass as a picture of its own. Stock, it
// is added onto the scene's 4-sample HDR target, which the graphics card has to load, blend and resolve all over again:
// the dearest step of the whole chain (2 ms a frame on an M1 Pro at 2160 x 1350), for the same picture.
class BloomPass extends UnrealBloomPass {
  constructor(final, ...a) {
    super(...a);
    this.final = final;
    for (const rt of [this.renderTargetBright, ...this.renderTargetsHorizontal, ...this.renderTargetsVertical]) rt.depthBuffer = false;
  }
  render(renderer, writeBuffer, readBuffer) {
    const Q = this.fsQuad, H = this.renderTargetsHorizontal, V = this.renderTargetsVertical, B = this.separableBlurMaterials, C = this.compositeMaterial;
    const draw = (m, rt) => { Q.material = m; renderer.setRenderTarget(rt); Q.render(renderer); };
    this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold;
    draw(this.materialHighPassFilter, this.renderTargetBright);
    let src = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const u = B[i].uniforms;
      u.colorTexture.value = src.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(B[i], H[i]);
      u.colorTexture.value = H[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(B[i], V[i]);
      src = V[i];
    }
    C.uniforms.bloomStrength.value = this.strength; C.uniforms.bloomRadius.value = this.radius; draw(C, H[0]);
    this.final.uniforms.tBloom.value = H[0].texture;
  }
}

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, tAO: { value: null }, tBloom: { value: null }, uAO: { value: 1 }, uBloom: { value: 1 }, uGrade: { value: 1 }, uExposure: { value: 0.95 }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uVignette: { value: 0.18 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tAO, tBloom; uniform float uAO, uBloom, uGrade; uniform float uExposure, uTime, uVignette; uniform vec2 uRes; varying vec2 vUv;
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
      // alpha: 0 the sky, 0.5 a surface lit by shadowless light alone ... 1 none of it (see AO above)
      float scene = clamp(s.a * 2.0, 0.0, 1.0);
      s.rgb *= mix(1.0, texture2D(tAO, vUv).r, uAO * scene * clamp(2.0 - 2.0 * s.a, 0.0, 1.0));   // (scene: not onto the sky beside an edge)
      s.rgb += uBloom * texture2D(tBloom, vUv).rgb;
      vec3 c = mix(clamp(s.rgb, 0.0, 1.0), pfxAces(s.rgb), scene);
      vec3 plain = c;
      // gentle filmic grade: natural saturation (greens held back a little), warm mids, slightly lifted blacks
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float gx = clamp((c.g - max(c.r, c.b)) * 4.0, 0.0, 1.0);
      c = mix(vec3(l), c, 1.02 - 0.1 * gx);
      c *= vec3(1.012, 1.0, 0.982);
      c = c * 0.985 + 0.006;
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      c *= 1.0 - uVignette * smoothstep(0.35, 0.95, length(q));
      c = mix(plain, c, uGrade);
      c = pfxSRGB(clamp(c, 0.0, 1.0));
      c += (pfxHash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class PostFX {
  constructor(renderer, scene, camera, quality) {
    this.r = renderer; this.scene = scene; this.camera = camera;
    this.available = quality.key === 'high';
    if (this.available) THREE.ShaderChunk.common += '#define SKY_SHARE\n';   // (env.js; before anything is compiled)
    // On High the picture is always made here, with the effects on or off (fx): so the canvas itself needs no smoothing of its
    // own (main.js), which cost memory and a pass over all of it each frame for nothing.
    this.enabled = this.available; this.fx = localStorage.getItem('uiuc.fx') !== '0';
    if (!this.available) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality.aa && renderer.getContext().getParameter(renderer.getContext().MAX_SAMPLES) >= 4 ? 4 : 0 });
    rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType;
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.final = new ShaderPass(FinalShader);
    this.aoPass = new AOPass(camera, this.final);
    this.aoOn = !params.has('noao') && localStorage.getItem('uiuc.ao') !== '0';
    this.aoPass.enabled = this.aoOn; this.final.uniforms.uAO.value = this.aoOn ? 1 : 0;
    this.composer.addPass(this.aoPass);
    this.bloom = new BloomPass(this.final, new THREE.Vector2(256, 256), 0.32, 0.6, 1.05);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.final); this.setBloom(true);
  }
  setEnabled(on) { if (!this.available) return; this.fx = !!on; localStorage.setItem('uiuc.fx', on ? '1' : '0'); this.setBloom(this.glow); }
  setBloom(on) { this.glow = on; this.bloom.enabled = on && this.fx; this.final.uniforms.uBloom.value = on && this.fx ? 1 : 0; this.final.uniforms.uGrade.value = this.fx ? 1 : 0; }
  // AO reach in metres: 1.4 suits buildings and trees outside; rooms and corridors need a short one, or walls a metre
  // apart darken each other (interiors/index.js sets it on the way in and back out)
  setAORadius(r) { if (this.aoPass) this.aoPass.ao.uniforms.uRadius.value = r; }
  // ambient occlusion on or off (the auto graphics ladder drops it first on slow GPUs)
  setAO(on, save = true) {
    if (!this.available) return;
    this.aoOn = on; this.aoPass.enabled = on; this.final.uniforms.uAO.value = on ? 1 : 0;
    if (save) localStorage.setItem('uiuc.ao', on ? '1' : '0');
  }
  // pr: pixels of the picture per pixel of the page (the canvas may have more: the last pass stretches it)
  setSize(w, h, pr = this.r.getPixelRatio()) {
    if (!this.available) return;
    this.composer._pixelRatio = pr; this.composer.setSize(w, h);
    this.final.uniforms.uRes.value.set(w, h);
  }
  // draw another scene (an interior) instead of the campus
  setScene(s) { this.scene = s; if (this.composer) for (const p of this.composer.passes) if (p.scene !== undefined && p.camera === this.camera) p.scene = s; }
  render(dt = 0) {
    U.uSkyAlpha.value = this.enabled ? 0 : 1; TU.uSkyShare.value = this.enabled ? 1 : 0; TU.uFogHdr.value = this.enabled ? 1 / (this.env ? this.env.lift || 1 : 1) : 0;   // (alpha as the final pass reads it; the haze as env.js says)
    if (!this.enabled) { this.r.render(this.scene, this.camera); return; }
    this.final.uniforms.uExposure.value = this.r.toneMappingExposure;
    this.final.uniforms.uTime.value += dt;
    this.bloom.threshold = 1.25 - 0.2 * U.uNight.value;   // (by day white trim in full sun must not glow over its windows; by night lamps and lit windows should)
    this.composer.readBuffer.resolveDepthBuffer = this.composer.writeBuffer.resolveDepthBuffer = this.aoOn;   // (only AO reads the depth)
    this.composer.render(dt);
    U.uSkyAlpha.value = 1; TU.uSkyShare.value = 0; TU.uFogHdr.value = 0;   // (whatever else draws the scene, the shop's previews among them, draws it straight)
  }
}
