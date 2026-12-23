// The sky of Harvest World: the sun stands still over one side and a harvest moon over the other, so where you are says what
// time it is. From the edge between them you see both. And the light that goes with it.
import * as THREE from 'three';
import { U } from '../../env.js';
import { HAZE } from './draw.js';
import { SUN, MOON, day } from './corn.js';
const C = (c) => new THREE.Color(c), LOW = { mix: 1 };
export const DAY = { top: '#1f6fb4', mid: '#f3c584', low: '#ffab5e', cloud: '#fff2d8', haze: '#f7b46c', sun: '#ffd28a', above: '#cfe0f0', below: '#8a5a28' }, NIGHT = { top: '#040920', mid: '#13296b', low: '#3558a8', cloud: '#6f8fd0', haze: '#1d3472', sun: '#86a8ff', above: '#4a72f0', below: '#23306a' };
export function dressSky(view) {
  const u = view.sky.material.uniforms, own = { up: u.up, sun: u.sun, t: u.t, uSkyAlpha: U.uSkyAlpha, S: { value: SUN.clone() }, M: { value: MOON.clone() } }, c = (k, o) => { const q = C(o); return `const vec3 ${k} = vec3(${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)});`; };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: own, vertexShader: view.sky.material.vertexShader,
    fragmentShader: `varying vec3 d; uniform vec3 up, sun, S, M; uniform float uSkyAlpha, t; ${c('T0', DAY.top)} ${c('M0', DAY.mid)} ${c('L0', DAY.low)} ${c('K0', DAY.cloud)} ${c('T1', NIGHT.top)} ${c('M1', NIGHT.mid)} ${c('L1', NIGHT.low)} ${c('K1', NIGHT.cloud)} ${c('SC', DAY.sun)} ${c('U0', '#58b2d6')} ${c('B0', '#ffd49a')} ${c('B1', '#1a2f74')}
      float h(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float f4(vec3 p) { return 0.5 * n(p) + 0.25 * n(p * 2.03 + 3.1) + 0.125 * n(p * 4.1 + 7.7) + 0.0625 * n(p * 8.3 + 1.3); }
      vec3 stars(vec3 v, float s, float cut) { vec3 p = v * s, i = floor(p), q = fract(p) - 0.5; float r = h(i); if (r < cut) return vec3(0.0); vec3 o = (vec3(h(i + 3.0), h(i + 5.0), h(i + 9.0)) - 0.5) * 0.6; float l = length(q - o), b = (r - cut) / (1.0 - cut); return mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.86, 1.0), h(i + 1.0)) * ((1.0 - smoothstep(0.0, 0.13, l)) * (0.35 + 1.4 * b * b) * (0.75 + 0.25 * sin(t * (1.5 + 3.0 * b) + r * 90.0))); }
      void main() { vec3 v = normalize(d); float y = dot(v, up), a = clamp(y * 1.05 + 0.22, 0.0, 1.0), e = dot(up, S), D = smoothstep(-0.42, 0.40, e * 1.7 + dot(v, S) * 0.55);
        vec3 lo = mix(L1, L0, D), mi = mix(M1, M0, D), to = mix(T1, T0, smoothstep(0.2, 1.0, D)), clC = mix(K1, K0, D); float dusk = 4.0 * D * (1.0 - D);
        vec3 c = mix(L1, M1, smoothstep(0.0, 0.30, a)); c = mix(c, T1, smoothstep(0.24, 0.86, a)); { float Y = y + 0.30; vec3 k = mix(L0, M0, smoothstep(-0.06, 0.08, Y)); k = mix(k, U0, smoothstep(0.05, 0.30, Y)); k = mix(k, T0, smoothstep(0.24, 0.95, Y)); c = mix(c, k, D); }
        c = mix(c, vec3(0.86, 0.20, 0.32), dusk * 0.55 * smoothstep(0.62, 0.12, a)); c = mix(c, vec3(0.30, 0.13, 0.42), dusk * 0.5 * smoothstep(0.15, 0.6, a) * (1.0 - smoothstep(0.6, 1.0, a)));
        // the sun: big and low
        float s = max(0.0, dot(v, S)); c += SC * (pow(s, 7.0) * 0.13 + pow(s, 60.0) * 0.40) * D; c = mix(c, vec3(1.0, 0.93, 0.70) * 3.2, smoothstep(0.9958, 0.9966, s) * smoothstep(-0.05, 0.1, D));
        // stars and the great moon
        float nt = 1.0 - D; if (nt > 0.02) { c += (stars(v, 62.0, 0.93) + stars(v, 118.0, 0.9) * 0.7 + stars(v, 24.0, 0.975) * 1.6) * nt * smoothstep(0.05, 0.4, a) * 1.5; float w = n(v * 3.0 + 4.0) * n(v * 7.0); c += vec3(0.10, 0.10, 0.26) * nt * smoothstep(0.25, 0.0, abs(dot(v, normalize(vec3(0.5, 0.35, -0.8))))) * (0.4 + 1.4 * w); }
        float ml = dot(v, M), mo = smoothstep(0.9808, 0.9814, ml); c += vec3(0.95, 0.68, 0.36) * (pow(max(0.0, ml), 26.0) * 0.42 + pow(max(0.0, ml), 5.0) * 0.07) * nt; if (mo > 0.0) { vec3 mx = normalize(cross(vec3(0.0, 0.0, 1.0), M)), my = cross(M, mx); vec2 q = vec2(dot(v, mx), dot(v, my)) / 0.193; float z = sqrt(max(0.0, 1.0 - dot(q, q))); vec3 k = vec3(q, z); float cr = f4(k * 2.2 + 3.0), c2 = f4(k * 6.0 + 9.0); vec3 mc = mix(vec3(0.86, 0.60, 0.34), vec3(1.0, 0.90, 0.68), smoothstep(0.34, 0.60, cr)) * (0.84 + 0.4 * c2) * (0.72 + 0.34 * z); c = mix(c, mc * 1.5, mo * smoothstep(0.35, 0.8, nt)); }
        if (y < 0.06) { float q = smoothstep(0.05, -0.45, y); c = mix(c, mix(mix(L1, B1, q), mix(L0, B0, smoothstep(-0.34, -0.60, y)), D), mix(smoothstep(0.03, -0.05, y), smoothstep(-0.30, -0.40, y), D)); }
        { vec3 L2 = normalize(mix(M, S, D)), p = v * 3.4 + vec3(t * 0.004, 0.0, t * 0.003); if (y > -0.1) { float f = f4(p), g = f4(p + L2 * 0.16), q = smoothstep(0.50, 0.68, f + 0.10 * (1.0 - a)) * smoothstep(0.10, 0.30, a) * (1.0 - smoothstep(0.65, 0.98, a)); c = mix(c, clC * mix(0.55, 1.0, D) * (0.72 + 0.5 * clamp((f - g) * 5.0 + 0.5, 0.0, 1.0)) * mix(vec3(1.0), lo * 1.6 + 0.2, 0.3), q * mix(0.34, 0.85, D) * (1.0 - 0.7 * mo)); }
          if (y < 0.06) { vec3 p2 = v * 4.6 + vec3(t * 0.006, 0.0, t * 0.004); float f2 = f4(p2) + 0.35 * f4(p2 * 0.45 + 9.0), g2 = f4(p2 + L2 * 0.2 + up * 0.1) + 0.35 * f4(p2 * 0.45 + 9.0), a2 = smoothstep(0.56, 0.70, f2) * smoothstep(0.02, -0.12, y), li = clamp((f2 - g2) * 6.0 + 0.5, 0.0, 1.0); c = mix(c, mix(mix(mi, clC, 0.45) * 0.92, clC * mix(vec3(1.0), lo * 1.1 + 0.1, 0.35) * mix(0.62, 1.05, D), li), a2 * 0.92); } }
        gl_FragColor = vec4(c, uSkyAlpha);
        #include <colorspace_fragment>
      }` });
  view.sky.material.dispose(); view.sky.material = m; void LOW;
}
const A = {}, B = {}; for (const k of ['haze', 'sun', 'above', 'below']) { A[k] = C(DAY[k]); B[k] = C(NIGHT[k]); }
// where the light comes from: the sun, or the moon; never flatter than the shadows can bear
export function lightAt(b, want) { const k = day(b.up); if (k > 0.5) want.copy(SUN).addScaledVector(b.up, 0.28 + 0.5 * Math.max(0, 0.35 - b.up.dot(SUN))); else want.copy(MOON).multiplyScalar(0.7).addScaledVector(b.up, 0.75); }
export function lightDraw(view, dt, def) {
  const up = view.w.body.up, k0 = day(up), k = view.dayK = view.dayK === undefined ? k0 : view.dayK + (k0 - view.dayK) * (1 - Math.exp(-dt * 2.5)), dip = 0.4 + 0.6 * Math.min(1, Math.abs(k - 0.5) * 3.2), P = view.key; P.color.copy(B.sun).lerp(A.sun, k); P.intensity = (2.9 + 0.5 * k) * dip; view.hemi.color.copy(B.above).lerp(A.above, k); view.hemi.groundColor.copy(B.below).lerp(A.below, k); view.hemi.intensity = 1.75 - 1.0 * k; view.scene.environmentIntensity = 0.16 + 0.26 * k; HAZE.c.value.copy(B.haze).lerp(A.haze, k); { const up = view.g.camera.position.length() - view.R; HAZE.k.value = (def.haze ?? 0.004) * Math.min(1, 34 / Math.max(34, up)); } def.exposure = 1.16 - 0.20 * k;
}
