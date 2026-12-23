// The Illini Suit on the realistic people: a close-fitting body of its own (one per sex, data/people/suit_*.bin, made by
// tools/people/suit), skinned to the same skeleton as every person of that sex. Putting the suit on swaps the person's
// mesh for it, so it moves exactly as they do, and nothing of their clothes, hair or hat can show through; taking it off
// swaps them back.
//
// The file holds the left half (x >= 0) without texture coordinates: the other half is mirrored here, and the shader
// paints the suit from where each point is on the resting body (panels, stripes, seams, weave, lenses, the acorn on the
// chest, the block I on the back). So every line is sharp at any distance, and meets itself across every join.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { fetchBuffer } from '../net.js';
import { peopleNow, noSelfShadow } from '../avatars.js';

const base = () => window.__PEOPLE || './data/people/';
const BODY = new Map(), READY = new Map();
export const suitBodyNow = (sex) => READY.get(sex) || null;
export function loadSuitBody(sex) {
  let p = BODY.get(sex); if (p) return p;
  p = fetchBuffer(`${base()}suit_${sex}.bin`).then((ab) => { const b = build(ab); READY.set(sex, b); return b; });
  p.catch(() => BODY.delete(sex));   // (asked for again next time)
  BODY.set(sex, p); return p;
}
export function build(ab, names = peopleNow().bones) {
  const hl = new DataView(ab).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl))), n = H.n;
  let at = 4 + hl; const take = (T, k) => { const a = new T(ab.slice(at, at + k * T.BYTES_PER_ELEMENT)); at += k * T.BYTES_PER_ELEMENT; return a; };
  const qp = take(Uint16Array, n * 3), qn = take(Int8Array, n * 3), ao = take(Uint8Array, n), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4); at += at & 1;
  const qi = take(Uint16Array, H.t * 3), other = names.map((b) => { const m = b.includes('_L_') ? b.replace('_L_', '_R_') : b.includes('_R_') ? b.replace('_R_', '_L_') : b; return names.indexOf(m); });
  // the other half: points on the middle line are shared
  const twin = new Uint16Array(n); let N = n; for (let i = 0; i < n; i++) twin[i] = qp[i * 3] === 0 ? i : N++;
  const pos = new Float32Array(N * 3), nrm = new Int8Array(N * 3), AO = new Uint8Array(N), SI = new Uint8Array(N * 4), SW = new Uint8Array(N * 4), idx = new Uint16Array(H.t * 6);
  for (let i = 0; i < n; i++) for (const s of [1, -1]) {
    const o = s > 0 ? i : twin[i]; if (s < 0 && o === i) continue;
    for (let k = 0; k < 3; k++) { pos[o * 3 + k] = (H.bb[0][k] + qp[i * 3 + k] / 65535 * (H.bb[1][k] - H.bb[0][k])) * (k ? 1 : s); nrm[o * 3 + k] = qn[i * 3 + k] * (k ? 1 : s); }
    AO[o] = ao[i]; for (let k = 0; k < 4; k++) { SI[o * 4 + k] = s > 0 ? si[i * 4 + k] : other[si[i * 4 + k]]; SW[o * 4 + k] = sw[i * 4 + k]; }
  }
  for (let t = 0, m = H.t * 3; t < m; t += 3) { idx[t] = qi[t]; idx[t + 1] = qi[t + 1]; idx[t + 2] = qi[t + 2]; idx[m + t] = twin[qi[t]]; idx[m + t + 1] = twin[qi[t + 2]]; idx[m + t + 2] = twin[qi[t + 1]]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true)); g.setAttribute('aAO', new THREE.BufferAttribute(AO, 1, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.2, -1), new THREE.Vector3(1, 2.1, 1));
  g.userData.shared = true;
  return { geo: g, j: H.j, belt: H.belt, sex: H.sex };
}

// ------------------------------------------------------------------------------------------------ the paint
// The acorn in its ring and the block I, side by side (drawn once, sharp enough for a close-up)
let _marks = null;
function marks() {
  if (_marks) return _marks;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const e = c.getContext('2d');
  // left: the acorn (512 = the ring's width)
  const S = 4; e.save(); e.scale(S, S);
  e.fillStyle = '#ff6a10'; e.beginPath(); e.arc(64, 64, 62, 0, 6.2832); e.fill();
  e.fillStyle = '#0e1c3a'; e.beginPath(); e.arc(64, 64, 53, 0, 6.2832); e.fill();
  e.fillStyle = '#f7efdf'; e.beginPath(); e.moveTo(40, 58); e.bezierCurveTo(40, 82, 54, 94, 64, 103); e.bezierCurveTo(74, 94, 88, 82, 88, 58); e.closePath(); e.fill();
  e.fillStyle = 'rgba(14,28,58,0.16)'; e.beginPath(); e.moveTo(70, 58); e.bezierCurveTo(74, 80, 70, 92, 64, 103); e.bezierCurveTo(74, 94, 88, 82, 88, 58); e.closePath(); e.fill();
  e.fillStyle = '#ff6a10'; e.beginPath(); e.moveTo(34, 56); e.bezierCurveTo(34, 38, 52, 32, 64, 32); e.bezierCurveTo(76, 32, 94, 38, 94, 56); e.bezierCurveTo(84, 63, 44, 63, 34, 56); e.closePath(); e.fill();
  e.strokeStyle = '#0e1c3a'; e.lineWidth = 1.7; e.save(); e.clip(); for (let k = -60; k < 130; k += 9) { e.beginPath(); e.moveTo(k, 28); e.lineTo(k + 36, 64); e.moveTo(k + 36, 28); e.lineTo(k, 64); e.stroke(); } e.restore();
  e.strokeStyle = '#ff6a10'; e.lineWidth = 6; e.lineCap = 'round'; e.beginPath(); e.moveTo(64, 34); e.quadraticCurveTo(65, 25, 70, 21); e.stroke();
  e.restore();
  // right: a slab-serif I, orange on a cream edge with a navy line between
  const I = (k) => { const X = 768, w = 150 + k, st = 62 + k, h = 226 + k, s = 74, r = [[-w, -h], [w, -h], [w, -h + s + 2 * k], [st, -h + s + 2 * k], [st, h - s - 2 * k], [w, h - s - 2 * k], [w, h], [-w, h], [-w, h - s - 2 * k], [-st, h - s - 2 * k], [-st, -h + s + 2 * k], [-w, -h + s + 2 * k]]; e.beginPath(); r.forEach(([x, y], i) => i ? e.lineTo(X + x, 256 + y) : e.moveTo(X + x, 256 + y)); e.closePath(); };
  e.fillStyle = '#f7efdf'; I(24); e.fill(); e.fillStyle = '#0e1c3a'; I(11); e.fill(); e.fillStyle = '#ff6a10'; I(0); e.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (_marks = t);
}
// where the joints of the body being worn are (set by wear())
const J = {}; for (const k of ['sh', 'el', 'ha', 'hip', 'kn', 'an', 'neck', 'head', 'eye']) J[k] = { value: new THREE.Vector3() };
const FIG = { uSBelt: { value: 0.95 }, uSF: { value: 0 }, tMarks: { value: null } };
export function wear(b) { for (const k in J) if (b.j[k]) J[k].value.fromArray(b.j[k]); FIG.uSBelt.value = b.belt; FIG.uSF.value = b.sex === 'f' ? 1 : 0; }

const PAINT_PARS = `
varying vec3 vSB, vSN; varying float vSAO;
uniform vec3 uJsh, uJel, uJha, uJhip, uJkn, uJan, uJneck, uJhead, uJeye; uniform float uSBelt, uSF; uniform sampler2D tMarks;
float sPx;                                                                    // how much of the body a pixel covers (m)
// (d in metres; the width of an edge comes from sPx, not from d itself, which jumps where one part meets the next)
float sIn(float d) { return 1.0 - smoothstep(-0.6, 0.6, d / sPx); }           // inside where d < 0
float sLine(float d, float w) { return (1.0 - smoothstep(w, w + sPx, abs(d))) * min(1.0, 2.0 * w / sPx + 0.35); }
float sPl(float x, vec4 k, vec4 v) { return x < k.y ? mix(v.x, v.y, clamp((x - k.x) / (k.y - k.x), 0.0, 1.0)) : x < k.z ? mix(v.y, v.z, (x - k.y) / (k.z - k.y)) : mix(v.z, v.w, clamp((x - k.z) / (k.w - k.z), 0.0, 1.0)); }
struct SuitPaint { vec3 col; float rough, metal, h, lens, glow, shot, sky, org; };
SuitPaint suitPaint(vec3 b, vec3 n) {
  SuitPaint o; vec3 p = vec3(abs(b.x), b.yz);
  vec3 NAVY = vec3(NAVY_C), DEEP = vec3(DEEP_C), ORANGE = vec3(ORANGE_C), CREAM = vec3(0.90, 0.85, 0.74), DARK = vec3(0.010, 0.013, 0.028);
  o.col = NAVY; o.rough = 0.56; o.metal = 0.05; o.h = 0.0; o.lens = 0.0; o.glow = 0.0; o.shot = 0.0; o.sky = 0.0; float hex = 1.0, fk2 = 0.0;
  float seam = 0.0, pipe = 0.0, deep = 0.0, org = 0.0;
  bool head = p.y > uJneck.y + 0.035, arm = p.x > uJsh.x - 0.02 && p.y > uJha.y - 0.35 && p.x + (p.y - uJsh.y) * 0.6 > uJsh.x - 0.045;
  float front = step(0.0, n.z);
  vec3 fd = uJha - uJel; float ft = dot(p - uJel, fd) / dot(fd, fd);
  vec3 ud = uJel - uJsh; float ut = dot(p - uJsh, ud) / dot(ud, ud);
  if (head) {
    // ---- the mask
    float top = smoothstep(uJeye.y + 0.02, uJeye.y + 0.10, p.y), back = smoothstep(0.03, -0.05, p.z - uJhead.z);
    float w = mix(-0.004, 0.021, max(top, back)), d = p.x - w;
    float brow = uJeye.y + 0.028 - p.y; d = max(d, front * step(uJhead.z, p.z) * brow);
    org = sIn(d); pipe = sLine(d - 0.004, 0.0013);
    // the visor: one swept band of pale glass from temple to temple, in a dark rim
    float vx = p.x / 0.071, vh = 0.0165 * sqrt(max(0.0, 1.0 - vx * vx * vx * vx)) - 0.0060 * exp(-p.x * p.x / 0.00012), vy = uJeye.y + 0.001 + 0.20 * p.x;
    float lens = max(abs(p.y - vy) - vh, p.x - 0.071) + 8.0 * step(p.z, uJhead.z + 0.012), rim = lens - 0.0055; o.lens = sIn(lens); o.sky = clamp((p.y - vy) / 0.033 + 0.5, 0.0, 1.0);
    float muzzle = p.y - (uJeye.y - 0.030 - 0.35 * p.x) ; muzzle = max(muzzle, -(p.z - uJhead.z - 0.012 + 0.0 * p.x));
    seam = max(seam, sLine(muzzle, 0.0011)); deep = sIn(muzzle) * 0.75;
    seam = max(seam, sLine(p.y - uJneck.y - 0.062 + 0.35 * (p.z - uJneck.z), 0.0011) * step(p.z, uJhead.z + 0.05));
    float rm = sIn(rim); o.col = mix(o.col, DARK, rm); org *= 1.0 - rm; pipe *= 1.0 - rm; deep *= 1.0 - rm; seam *= 1.0 - rm; o.h += 0.0012 * smoothstep(0.003, -0.003, rim) - 0.0008 * o.lens; o.rough = mix(o.rough, 0.32, rm);
  } else {
    // ---- the stripe from the neck over the shoulder and down the outside of the arm
    vec4 kx = vec4(uJneck.x + 0.05, uJsh.x, uJel.x, uJha.x);
    float zc = sPl(p.x, kx, vec4(uJneck.z - 0.004, uJsh.z, uJel.z, uJha.z)), yc = sPl(p.x, kx, vec4(uJneck.y - 0.09, uJsh.y, uJel.y, uJha.y)), sw = sPl(p.x, kx, vec4(0.016, 0.040, 0.021, 0.010));
    sw *= 1.0 - 0.27 * uSF; float st = (abs(p.z - zc) - sw) / max(0.2, sqrt(max(0.0, 1.0 - n.z * n.z)));   // (along the cloth: where it faces front, z hardly changes)
    st = max(st, yc - p.y - 0.012 + (arm ? 0.0 : 0.03)); st = max(st, uJneck.x + 0.035 - p.x);
    if (p.y < uJha.y - 0.02 && p.x < uJsh.x) st = 1.0;
    org = sIn(st); pipe = sLine(st - 0.0045, 0.0014);
    if (arm) {
      // ---- arms: a ribbed elbow and inner side, gloves
      float inner = p.y - yc + 0.010 + 0.022 * cos(clamp((ut - 0.5) * 3.0, -1.5, 1.5)); inner = max(inner + 0.16 * max(0.0, 0.62 - ut), (ft - 0.42) * 0.27);   // (it runs to a point under the arm)
     
      deep = sIn(inner); seam = sLine(inner, 0.0010);
      float g = (0.42 - ft) * length(fd); float gl = sIn(g); org = mix(org, 1.0, gl); deep *= 1.0 - gl; pipe *= 1.0 - gl; pipe = max(pipe, sLine(g + 0.0035, 0.0016));
      float fl = length(fd); float cuff = abs((ft - 0.52) * fl) - 0.0016; seam = max(seam, sIn(cuff) * 0.8);
      vec3 fu = fd / fl, back = vec3(0.69, 0.72, 0.0); back = normalize(back - fu * dot(back, fu)); deep = max(deep, sIn(max((0.93 - ft) * fl, dot(p - uJha, back) + 0.009)) * gl);   // (the palm)
      org *= 1.0 - deep * gl;
      // the web shooter: a steel band with a lit line round it
      float bd = abs((ft - 0.80) * fl), band = sIn(bd - 0.0125); o.col = mix(o.col, vec3(0.42, 0.45, 0.50), band); o.metal = mix(o.metal, 0.85, band); o.rough = mix(o.rough, 0.30, band); org *= 1.0 - band; deep *= 1.0 - band; seam *= 1.0 - band; seam = max(seam, sLine(bd - 0.0085, 0.0008) * band); o.h += 0.0016 * band; o.shot = sLine(bd, 0.0024);
    } else if (p.y > uJhip.y - 0.10 * step(p.x, 0.0) && p.y > uSBelt - 0.0175) {
      // ---- the torso: dark ribbed flanks behind a swept line, front and back
      float y0 = uSBelt, y1 = uJsh.y - 0.055, t = clamp((p.y - y0) / (y1 - y0), 0.0, 1.0);
      float line = mix(0.125 - 0.012 * uSF, 0.150 - 0.022 * uSF, t) - (0.040 - 0.004 * uSF) * sin(3.1416 * pow(t, 0.8)) + 0.075 * smoothstep(0.78, 1.0, t);
      line -= (1.0 - front) * 0.012 * sin(3.1416 * t);
      float fk = line - p.x; deep = sIn(fk) * (1.0 - org); pipe = max(pipe, sLine(fk, 0.0016) * (1.0 - org));
      // breastplate seam (front), yoke seam (back), the middle line below the emblem
      float cy = uJsh.y - 0.170 + 0.45 * abs(p.x - 0.05) * 1.0 - 0.02 * uSF; float s1 = p.y - cy;
      seam = max(seam, sLine(s1, 0.0010) * front * step(p.x, line)); seam = max(seam, sLine(p.x, 0.0009) * step(p.y, cy) * front);
      seam = max(seam, sLine(p.y - uJsh.y + 0.005 + 0.25 * p.x, 0.0010) * (1.0 - front) * step(p.x, line) * (1.0 - org));
      seam = max(seam, sLine(p.x, 0.0009) * step(p.y, uJsh.y - 0.29) * (1.0 - front));
      float by = abs(p.y - uSBelt) - 0.017; float bl = sIn(by); o.col = mix(o.col, DARK, bl); deep *= 1.0 - bl; seam *= 1.0 - bl; pipe *= 1.0 - bl; org = mix(org, sLine(abs(p.y - uSBelt) - 0.013, 0.0022), bl);
      // the buckle
      float bk = max(p.x * 0.87 + abs(p.y - uSBelt) * 0.5, abs(p.y - uSBelt)) - 0.021; float bb = sIn(bk) * front; o.col = mix(o.col, vec3(0.62, 0.65, 0.70), bb); o.metal = mix(o.metal, 0.9, bb); o.rough = mix(o.rough, 0.28, bb); org *= 1.0 - bb; o.h += 0.0015 * bb;
      // marks: the acorn on the chest, the block I across the shoulder blades
      vec2 m = (b.xy - vec2(0.0, uJsh.y - 0.105 - 0.012 * uSF)) / (0.128 - 0.014 * uSF) + 0.5; vec2 k = (vec2(-b.x, b.y) - vec2(0.0, uJsh.y - 0.125)) / (0.250 - 0.030 * uSF) + 0.5;
      vec2 mu = front > 0.5 ? m : k; vec2 du = dFdx(front > 0.5 ? m : k), dv = dFdy(front > 0.5 ? m : k);
      vec4 mk = textureGrad(tMarks, vec2(clamp(mu.x, 0.003, 0.997) * 0.5 + (front > 0.5 ? 0.0 : 0.5), clamp(mu.y, 0.003, 0.997)), du * vec2(0.5, 1.0), dv * vec2(0.5, 1.0)); float in1 = step(0.0, mu.x) * step(mu.x, 1.0) * step(0.0, mu.y) * step(mu.y, 1.0) * step(0.3, abs(n.z));
      float ma = mk.a * in1; vec3 mc = mk.rgb / max(mk.a, 0.02); o.col = mix(o.col, mc, ma); o.rough = mix(o.rough, 0.40, ma); org *= 1.0 - ma; deep *= 1.0 - ma; seam *= 1.0 - ma; pipe *= 1.0 - ma; o.h += 0.0011 * ma; o.glow += ma * smoothstep(0.25, 0.6, mc.r - mc.b);
    } else {
      // ---- legs: a stripe down the outside, dark inside, boots
      float lt = (uJhip.y - p.y) / (uJhip.y - uJan.y), lz = mix(uJhip.z, uJkn.z, clamp(lt * 1.95, 0.0, 1.0)), ax = mix(uJhip.x, uJan.x, clamp(lt, 0.0, 1.0)); lz = mix(lz, uJan.z, clamp(lt * 1.95 - 1.0, 0.0, 1.0)); lz += 0.018 * (1.0 - clamp(lt, 0.0, 1.0));
      float lw = mix(0.034, 0.012, clamp(lt * 1.9, 0.0, 1.0)); float ls = max(abs(p.z - lz) - lw, ax + 0.01 - p.x); org = max(org * step(p.y, 0.0), sIn(ls)); pipe = sLine(ls - 0.0045, 0.0014);
      float inl = p.x - (ax - mix(0.026, 0.070, smoothstep(0.0, 0.52, lt)) - 0.008 * front) + 0.9 * max(0.0, p.y - uJhip.y + 0.12);   // (and to a point below the belt)
      deep = sIn(inl) * (1.0 - org); seam = sLine(inl, 0.0010) * (1.0 - org);
      float kn = p.y - uJkn.y - 0.035; seam = max(seam, max(sLine(kn - 0.35 * abs(p.x - ax) , 0.0009), sLine(kn + 0.055 + 0.35 * abs(p.x - ax), 0.0009)) * front * (1.0 - org));   // (above and below the knee)
      float bt = p.y - 0.335 - 0.02 * clamp(-(p.z - uJan.z) / 0.06, -1.0, 1.0), bo = sIn(bt); org = mix(org, 1.0, bo); deep *= 1.0 - bo; seam *= 1.0 - bo; pipe = mix(pipe, 0.0, bo); pipe = max(pipe, sLine(bt + 0.009, 0.0016));
      seam = max(seam, sLine(p.y - uJan.y - 0.030 - 0.25 * (p.z - uJan.z), 0.0010) * bo); seam = max(seam, sLine(bt + 0.030, 0.0009) * bo);
      float shin = max(abs(p.z - uJan.z - 0.02) - 0.006 - 0.10 * max(0.0, p.y - 0.15), max(0.15 - p.y, bt + 0.045)); deep = max(deep, sIn(shin) * bo * step(uJan.x, p.x)); org *= 1.0 - deep * bo;
      float sole = sIn(p.y - 0.020); o.col = mix(o.col, DARK, sole); org *= 1.0 - sole; deep *= 1.0 - sole; pipe = max(pipe * (1.0 - sole), sLine(p.y - 0.0225, 0.0012)); o.rough = mix(o.rough, 0.8, sole);
    }
  }
  // cloth: a fine twill all over, a raised honeycomb on the dark panels (both gone before they would shimmer)
  vec3 an = abs(n); vec2 c = an.z > max(an.x, an.y) ? p.xy : an.x > an.y ? p.zy : p.xz;
  float fk1 = smoothstep(0.0016, 0.0006, sPx); fk2 = smoothstep(0.0050, 0.0022, sPx);
  float tw = 0.5 + 0.5 * sin((c.x + c.y) * 2200.0) * (0.6 + 0.4 * sin((c.x - c.y) * 2200.0));
  vec2 hx = c / 0.0085; const vec2 R = vec2(1.0, 1.732); vec2 ha = mod(hx, R) - R * 0.5, hb = mod(hx - R * 0.5, R) - R * 0.5, hc = abs(dot(ha, ha) < dot(hb, hb) ? ha : hb); hex = smoothstep(0.50, 0.40, max(hc.x, dot(hc, vec2(0.5, 0.866))));
  o.col = mix(o.col, DEEP, deep); o.rough = mix(o.rough, 0.66, deep);
  o.h += deep * hex * 0.0007 * fk2; o.col *= 1.0 - deep * (1.0 - hex) * 0.45 * fk2;
  o.col = mix(o.col, ORANGE, org); o.rough = mix(o.rough, 0.44, org); o.col *= 1.0 + (tw - 0.5) * 0.16 * fk1 * (1.0 - o.lens); o.h += tw * 0.00016 * fk1 * (1.0 - deep) * (1.0 - o.lens);
  o.col = mix(o.col, CREAM, pipe * PIPE_K); o.h += 0.0009 * pipe - 0.0010 * seam; o.col *= 1.0 - 0.62 * seam; o.rough = mix(o.rough, 0.5, pipe);
  o.glow = GLOW_E;
  o.col = mix(o.col, mix(vec3(0.42, 0.60, 0.78), vec3(0.93, 0.96, 1.0), smoothstep(0.15, 0.8, o.sky)), o.lens); o.rough = mix(o.rough, 0.10, o.lens); o.org = org;
  return o;
}
vec3 suitBump(vec3 pos, vec3 N, float h, float face) {
  vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face;
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - g);
}`;

export const suitUniforms = () => { const u = { ...FIG }; for (const k in J) u['uJ' + k] = J[k]; u.tMarks.value = marks(); return u; };
export function suitMaterial(boost, BOOST) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.05 });
  const col = boost ? { NAVY_C: '0.0070, 0.0120, 0.034', DEEP_C: '0.0045, 0.0060, 0.014', ORANGE_C: '0.98, 0.16, 0.012', PIPE_K: '0.0', GLOW_E: 'o.glow * 0.45 + pipe * 3.0 + deep * (1.0 - hex) * 0.55 * fk2 + org * 0.16 + seam * 0.5' }
    : { NAVY_C: '0.0125, 0.0260, 0.0800', DEEP_C: '0.0058, 0.0090, 0.0220', ORANGE_C: '0.95, 0.150, 0.012', PIPE_K: '0.9', GLOW_E: '0.0' };
  let pars = PAINT_PARS; for (const k in col) pars = pars.replaceAll(k, col[k]);
  fogify(m, noSelfShadow);
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r); Object.assign(sh.uniforms, suitUniforms()); if (boost) Object.assign(sh.uniforms, BOOST);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAO; varying vec3 vSB, vSN; varying float vSAO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSB = position; vSN = normal; vSAO = aAO;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + pars + (boost ? '\nuniform float uBT, uBK; uniform vec3 uBCol;' : ''))
      .replace('#include <map_fragment>', `#include <map_fragment>
  sPx = max(length(dFdx(vSB)), length(dFdy(vSB)));
  SuitPaint SP = suitPaint(vSB, normalize(vSN)); diffuseColor.rgb = SP.col * mix(0.45, 1.0, vSAO);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = SP.rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = SP.metal;' )
      .replace('#include <normal_fragment_maps>', `normal = suitBump(-vViewPosition, normal, SP.h, faceDirection);
  { float sf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb += (1.0 - SP.lens) * (diffuseColor.rgb * 1.6 + vec3(0.010, 0.014, 0.028)) * sf * sf * sf * (1.0 - 0.85 * SP.org); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor *= mix(mix(0.8, 0.35, SP.org), 1.0, max(SP.lens, SP.metal));')
      .replace('#include <emissivemap_fragment>', boost ? `
  { float bf = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ring = smoothstep(0.965, 1.0, sin(vSB.y * 5.0 - uBT * 5.0));
    totalEmissiveRadiance += uBCol * ((0.25 + 0.75 * uBK) * SP.glow * (1.0 + 0.7 * ring * uBK + 0.12 * uBK * sin(uBT * 9.0)) + uBK * (0.55 * pow(1.0 - bf, 3.5) + 0.20 * ring * (1.0 - SP.lens)) + 2.0 * SP.shot);
    totalEmissiveRadiance += vec3(1.0, 0.72, 0.34) * SP.lens * 2.2; }` : '  totalEmissiveRadiance += vec3(0.62, 0.80, 1.0) * SP.lens * (0.10 + 0.22 * SP.sky) + vec3(0.10, 0.75, 1.0) * SP.shot * 1.6;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.55, 1.0, vSAO); reflectedLight.indirectSpecular *= mix(0.35, 1.0, vSAO);');
  };
  m.customProgramCacheKey = () => key + '|illini' + (boost ? 'B' : '');
  return m;
}
