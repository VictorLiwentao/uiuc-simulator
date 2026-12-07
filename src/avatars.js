// Realistic people: Microsoft Rocketbox avatars (MIT licence, data/people/LICENSE.txt) with the library's own motion
// capture. tools/people/ turns the downloaded FBX files into data/people/: one small file per person (bind skeleton and
// two levels of detail, quantised and meshopt-compressed), every clip in anims.bin, and per person a texture atlas
// (crowd, other players, NPCs) plus a sharper set for the player.
//
// A Character keeps the game's handle rig (hips, chest, head, arms, legs as plain groups). The skinned body follows the
// handles every frame, so everything that poses handles (pedalling IK, the board stance, the suit's poser, waves, quest
// NPCs looking around) keeps working. pose() fills the handles from motion capture: idle, walk, jog, run and sprint
// blended by speed and locked to the stride, plus sitting and a few actions (phone, talk, music...).
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { fogify } from './env.js';

const base = () => window.__PEOPLE || './data/people/';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------------------------------------ files
function readBin(ab) {
  const hl = new DataView(ab).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl)));
  const at = 4 + hl, chunk = (i) => new Uint8Array(ab, at + header.chunks[i].off, header.chunks[i].len);
  return { header, chunk };
}
let IX = null, IXP = null;
// people.json + anims.bin (once)
export function peopleIndex() {
  if (!IXP) IXP = (async () => {
    const [ix, ab] = await Promise.all([
      fetch(base() + 'people.json').then(r => { if (!r.ok) throw new Error('people.json ' + r.status); return r.json(); }),
      fetch(base() + 'anims.bin').then(r => { if (!r.ok) throw new Error('anims.bin ' + r.status); return r.arrayBuffer(); }),
      MeshoptDecoder.ready]);
    ix.byId = new Map(ix.avatars.map(a => [a.id, a]));
    ix.bi = new Map(ix.bones.map((n, i) => [n, i]));
    ix.parents = null;
    decodeAnims(ab, ix);
    IX = ix; return ix;
  })();
  return IXP;
}
export const peopleNow = () => IX;

function decodeAnims(ab, ix) {
  const { header, chunk } = readBin(ab);
  const nc = header.core.length;
  ix.clip = new Map();
  for (const c of header.clips) {
    const raw = new Uint8Array(c.n * nc * 8);
    MeshoptDecoder.decodeVertexBuffer(raw, c.n * nc, 8, chunk(c.qChunk));
    const bm = new Int16Array(raw.buffer), q = new Float32Array(c.n * nc * 4);
    // bone-major on disk -> frame-major, unit length
    for (let b = 0; b < nc; b++) for (let j = 0; j < c.n; j++) {
      const s = (b * c.n + j) * 4, d = (j * nc + b) * 4;
      const x = bm[s], y = bm[s + 1], z = bm[s + 2], w = bm[s + 3], l = Math.hypot(x, y, z, w) || 1;
      q[d] = x / l; q[d + 1] = y / l; q[d + 2] = z / l; q[d + 3] = w / l;
    }
    const rc = chunk(c.rChunk), r = new Float32Array(rc.buffer.slice(rc.byteOffset, rc.byteOffset + rc.byteLength));
    ix.clip.set(c.id, { ...c, dur: c.n / c.fps, q, r });
  }
  ix.core = header.core;
  // standing pelvis height of each actor (scales clip root motion to a body)
  ix.refY = { f: ix.clip.get('f_idle').y, m: ix.clip.get('m_idle').y };
}

// ------------------------------------------------------------------------------------------------ one person's data
const DATA = new Map(), READY = new Map();
export const avatarNow = (id) => READY.get(id) || null;
export function loadAvatar(id) {
  let p = DATA.get(id); if (p) return p;
  p = (async () => {
    const ix = await peopleIndex();
    if (!ix.byId.has(id)) throw new Error('no such person ' + id);
    const ab = await fetch(base() + id + '.bin').then(r => { if (!r.ok) throw new Error(id + '.bin ' + r.status); return r.arrayBuffer(); });
    const d = buildData(ix, id, ab); READY.set(id, d); return d;
  })();
  DATA.set(id, p); return p;
}

// bone names the handles map to (index 0 is the -x side: the avatar's right)
const NM = {
  root: 'Bip01', pelvis: 'Bip01_Pelvis', spine: 'Bip01_Spine', spine1: 'Bip01_Spine1', spine2: 'Bip01_Spine2', neck: 'Bip01_Neck', head: 'Bip01_Head',
  ua: ['Bip01_R_UpperArm', 'Bip01_L_UpperArm'], fa: ['Bip01_R_Forearm', 'Bip01_L_Forearm'], hand: ['Bip01_R_Hand', 'Bip01_L_Hand'],
  th: ['Bip01_R_Thigh', 'Bip01_L_Thigh'], ca: ['Bip01_R_Calf', 'Bip01_L_Calf'], ft: ['Bip01_R_Foot', 'Bip01_L_Foot'], toe: ['Bip01_R_Toe0', 'Bip01_L_Toe0'],
  blink: ['Bip01_REyeBlinkTop', 'Bip01_LEyeBlinkTop', 'Bip01_REyeBlinkBottom', 'Bip01_LEyeBlinkBottom'],
};
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), _ax = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

function buildData(ix, id, ab) {
  const { header, chunk } = readBin(ab);
  const meta = ix.byId.get(id), nb = header.bones.length, B = (n) => ix.bi.get(n);
  const parent = new Int16Array(nb), T = [], Q = [], WP = [], WQ = [];
  header.bones.forEach((b, i) => {
    parent[i] = b.p; T.push(new THREE.Vector3(...b.t)); Q.push(new THREE.Quaternion(...b.q).normalize());
    if (b.p < 0) { WP.push(T[i].clone()); WQ.push(Q[i].clone()); }
    else { WQ.push(WQ[b.p].clone().multiply(Q[i])); WP.push(T[i].clone().applyQuaternion(WQ[b.p]).add(WP[b.p])); }
  });
  const inv = WP.map((p, i) => new THREE.Matrix4().compose(p, WQ[i], new THREE.Vector3(1, 1, 1)).invert());
  // geometry
  const bb = header.bb, ext = [0, 1, 2].map(k => Math.max(1e-6, bb[1][k] - bb[0][k]));
  const lods = header.lods.map(L => {
    const vb = new Uint8Array(L.vc * L.stride), ib = new Uint8Array(L.ic * 4);
    MeshoptDecoder.decodeVertexBuffer(vb, L.vc, L.stride, chunk(L.vChunk));
    MeshoptDecoder.decodeIndexBuffer(ib, L.ic, 4, chunk(L.iChunk));
    const dv = new DataView(vb.buffer), n = L.vc;
    const pos = new Float32Array(n * 3), nrm = new Int8Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let v = 0; v < n; v++) {
      const o = v * L.stride;
      for (let k = 0; k < 3; k++) { pos[v * 3 + k] = bb[0][k] + dv.getUint16(o + k * 2, true) / 65535 * ext[k]; nrm[v * 3 + k] = dv.getInt8(o + 8 + k); }
      uv[v * 2] = dv.getUint16(o + 12, true) / 65535; uv[v * 2 + 1] = dv.getUint16(o + 14, true) / 65535;
      for (let k = 0; k < 4; k++) { si[v * 4 + k] = vb[o + 16 + k]; sw[v * 4 + k] = vb[o + 20 + k]; }
    }
    return { n, pos, nrm, uv, si, sw, idx: new Uint32Array(ib.buffer), groups: L.groups };
  });
  const d = { id, meta, sex: meta.sex, nb, parent, T, Q, WP, WQ, inv, lods, B };
  // four geometries: the sharp one (separate textures), atlas LOD0, LOD1, LOD2. Never disposed (shared by everyone).
  if (!lods[2]) lods[2] = lods[1];
  d.geo = { hi: makeGeo(lods[0], false), a0: makeGeo(lods[0], true), a1: makeGeo(lods[1], true), a2: lods[2] === lods[1] ? null : makeGeo(lods[2], true) };
  d.geo.a2 = d.geo.a2 || d.geo.a1;
  // handle rig measurements
  const P = (n) => WP[B(n)];
  const ix0 = { pelvis: B(NM.pelvis), spine: B(NM.spine), spine1: B(NM.spine1), spine2: B(NM.spine2), neck: B(NM.neck), head: B(NM.head), root: B(NM.root) };
  for (const k of ['ua', 'fa', 'hand', 'th', 'ca', 'ft', 'toe', 'blink']) ix0[k] = NM[k].map(B);
  d.ix = ix0;
  // neutral orientation of each mapped bone (its world orientation when its handle is at rest): limbs hang straight down
  const N = new Array(nb).fill(null);
  for (const k of ['pelvis', 'spine', 'spine1', 'spine2', 'head']) N[ix0[k]] = WQ[ix0[k]].clone();
  const hang = (b, c) => { const dir = _v.subVectors(WP[c], WP[b]).normalize(); return new THREE.Quaternion().setFromUnitVectors(dir, DOWN).multiply(WQ[b]); };
  for (let s = 0; s < 2; s++) {
    N[ix0.ua[s]] = hang(ix0.ua[s], ix0.fa[s]); N[ix0.fa[s]] = hang(ix0.fa[s], ix0.hand[s]);
    N[ix0.th[s]] = hang(ix0.th[s], ix0.ca[s]); N[ix0.ca[s]] = hang(ix0.ca[s], ix0.ft[s]);
    N[ix0.ft[s]] = WQ[ix0.ft[s]].clone();
  }
  d.N = N; d.Ninv = N.map(q => q && q.clone().invert());
  const len = (a, b) => WP[a].distanceTo(WP[b]);
  d.rig = {
    hips: P(NM.pelvis).clone(), chest: P(NM.spine1).clone().sub(P(NM.pelvis)), head: P(NM.head).clone().sub(P(NM.spine1)),
    sh: [0, 1].map(s => WP[ix0.ua[s]].clone().sub(P(NM.spine1))), upper: [0, 1].map(s => len(ix0.ua[s], ix0.fa[s])), fore: [0, 1].map(s => len(ix0.fa[s], ix0.hand[s])),
    hip: [0, 1].map(s => WP[ix0.th[s]].clone().sub(P(NM.pelvis))), thigh: [0, 1].map(s => len(ix0.th[s], ix0.ca[s])), shin: [0, 1].map(s => len(ix0.ca[s], ix0.ft[s])),
  };
  d.ratio = d.rig.hips.y / ix.refY[d.sex];
  measure(d);
  return d;
}
function makeGeo(L, atlas) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(L.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(L.nrm, 3, true));
  let uv = L.uv;
  if (atlas) {
    // atlas 768x512: body 512 on the left; head over hair on the right (256 each); a 2 px inset keeps mips apart
    uv = new Float32Array(L.uv.length);
    const box = { body: [0, 0, 512, 512], head: [512, 256, 256, 256], hair: [512, 0, 256, 256] };
    for (const gr of L.groups) {
      const [x0, y0, w, h] = box[gr.mat], seen = new Set();
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const v = L.idx[i]; if (seen.has(v)) continue; seen.add(v);
        uv[v * 2] = (x0 + 2 + L.uv[v * 2] * (w - 4)) / 768; uv[v * 2 + 1] = (y0 + 2 + L.uv[v * 2 + 1] * (h - 4)) / 512;
      }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(L.si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(L.sw, 4, true));
  g.setIndex(new THREE.BufferAttribute(L.idx, 1));
  for (const gr of L.groups) g.addGroup(gr.start, gr.count, atlas ? (gr.mat === 'hair' ? 1 : 0) : ['body', 'head', 'hair'].indexOf(gr.mat));
  // generous bounds for any pose (the mesh is never culled away while it is on screen)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.2, -1), new THREE.Vector3(1, 2.1, 1));
  g.userData.shared = true; g.dispose = () => {}; // shared by every copy of this person: never freed by a copy
  return g;
}
// Where the shoes, head and chest are (for the bike/board IK, hats and the chest lamp)
function measure(d) {
  const L = d.lods[0], ix0 = d.ix, n = L.n;
  const dom = (v) => { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) if (L.sw[v * 4 + k] > bw) { bw = L.sw[v * 4 + k]; bi = L.si[v * 4 + k]; } return bi; };
  const ft = ix0.ft[1], toe = ix0.toe[1], fp = d.WP[ft];
  let minY = 0, z0 = 1e9, z1 = -1e9;
  const head = ix0.head, hp = d.WP[head]; let hx0 = 1e9, hx1 = -1e9, hy1 = -1e9, hz0 = 1e9, hz1 = -1e9;
  const groupOf = new Uint8Array(n); for (const gr of L.groups) for (let i = gr.start; i < gr.start + gr.count; i++) groupOf[L.idx[i]] = ['body', 'head', 'hair'].indexOf(gr.mat);
  const shY = d.WP[ix0.ua[1]].y, lampY = shY - 0.13; let lampZ = -1e9;
  for (let v = 0; v < n; v++) {
    const b = dom(v), x = L.pos[v * 3], y = L.pos[v * 3 + 1], z = L.pos[v * 3 + 2];
    if (b === ft || b === toe) { if (x > 0) { minY = Math.min(minY, y - fp.y); z0 = Math.min(z0, z - fp.z); z1 = Math.max(z1, z - fp.z); } }
    if (groupOf[v] !== 0 && y > hp.y + 0.03) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy1 = Math.max(hy1, y); hz0 = Math.min(hz0, z); hz1 = Math.max(hz1, z); }
    if (groupOf[v] === 0 && Math.abs(x - 0.075) < 0.04 && Math.abs(y - lampY) < 0.04) lampZ = Math.max(lampZ, z);
  }
  d.foot = { drop: -minY || 0.08, fwd: Number.isFinite(z0) ? (z0 + z1) / 2 : 0.05 };
  // hats are made for a head centred on the head group, about 0.12 m in radius: put the group's centre where this head's
  // is and scale for hair
  const r = Math.max(0.1, (hx1 - hx0) / 2);
  d.hat = { y: hy1 - 0.125 * (r / 0.115) - hp.y, z: (hz0 + hz1) / 2 - hp.z + 0.01, s: clamp(r / 0.115, 0.95, 1.4) };
  const sp1 = d.WP[ix0.spine1];
  d.lamp = { x: 0.075, y: lampY - sp1.y, z: (Number.isFinite(lampZ) && lampZ > -1 ? lampZ : sp1.z + 0.12) - sp1.z + 0.012 };
}

// ------------------------------------------------------------------------------------------------ materials
let QUALITY = { low: false, aa: true, aniso: 4 };
export function setPeopleQuality(q) { QUALITY = { low: q.props < 0.6, aa: !!q.aa, aniso: q.aniso || 4 }; }
const TEXC = new Map(), TEXP = new Map();
function tex(url, srgb = true) {
  let t = TEXC.get(url); if (t) return t;
  let done; TEXP.set(url, new Promise(r => { done = r; }));
  t = new THREE.TextureLoader().load(url, () => done(), undefined, () => done());
  t.userData.url = url; t.userData.shared = true; // one per file, for everyone who looks like this person
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = QUALITY.aniso;
  TEXC.set(url, t); return t;
}
const MATS = new Map();
// The sun's shadow map has ~10 cm texels, far coarser than a person: their own body would shade their sides in
// jagged steps. Reading the shadow half a metre nearer the sun skips that self-shadow; trees and buildings still shade.
const noSelfShadow = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ].z -= 0.5 * length( vec3( directionalShadowMatrix[ 0 ][ 0 ][ 2 ], directionalShadowMatrix[ 0 ][ 1 ][ 2 ], directionalShadowMatrix[ 0 ][ 2 ][ 2 ] ) );
#endif`);
};
const personMat = (o) => fogify(new THREE.MeshStandardMaterial(o), noSelfShadow);
function hairMat(m) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; m.alphaToCoverage = QUALITY.aa; return m; }
// the player's own sharper materials: body, head, hair (+ normal maps)
export function hiMaterials(id) {
  const k = 'hi:' + id; let m = MATS.get(k); if (m) return m;
  const u = base() + id;
  const body = personMat({ map: tex(u + '_b.webp'), normalMap: tex(u + '_bn.webp', false), roughness: 0.82, metalness: 0 });
  const head = personMat({ map: tex(u + '_h.webp'), normalMap: tex(u + '_hn.webp', false), roughness: 0.58, metalness: 0 });
  const hair = hairMat(personMat({ map: tex(u + '_r.webp'), roughness: 0.62, metalness: 0 }));
  m = [body, head, hair]; m.forEach(x => x.userData.shared = true); MATS.set(k, m); return m;
}
// one atlas, two materials (opaque body, alpha-tested hair)
export function atlasMaterials(id) {
  const k = 'a:' + id; let m = MATS.get(k); if (m) return m;
  const t = tex(base() + id + (QUALITY.low ? '_s.webp' : '_c.webp'));
  const body = personMat({ map: t, roughness: 0.75, metalness: 0 });
  const hair = hairMat(personMat({ map: t, roughness: 0.65, metalness: 0 }));
  m = [body, hair]; m.forEach(x => x.userData.shared = true); MATS.set(k, m); return m;
}

// a person ready to show: their data and their textures (so a new look appears whole, never untextured for a moment)
export function preparePerson(id, hi = false) {
  return loadAvatar(id).then(() => {
    const m = hi ? hiMaterials(id) : atlasMaterials(id);
    return Promise.all(m.flatMap(x => [x.map, x.normalMap]).filter(Boolean).map(t => TEXP.get(t.userData.url)));
  });
}

// ------------------------------------------------------------------------------------------------ picking a person
// An avatar for any look: the chosen one (look.av), else one that matches an older look's body type and skin tone.
const TONE = { f03: 1, f11: 1, f22: 1, m09: 1, m10: 1, m17: 1, m22: 1, f21: 2, m04: 2, m12: 2, m18: 2 };
export function avatarFor(look, ix = IX) {
  if (look && typeof look.av === 'string' && (!ix || ix.byId.has(look.av))) return look.av;
  const sex = look && look.body === 0 ? 'f' : 'm';
  const tone = look ? ([4, 5].includes(look.skin) ? 2 : [3, 7, 2].includes(look.skin) ? 1 : 0) : 0;
  const all = ix ? ix.avatars.filter(a => a.sex === sex && a.tags.includes('student')).map(a => a.id) : [sex === 'f' ? 'f12' : 'm16'];
  let c = all.filter(id => (TONE[id] || 0) === tone); if (!c.length) c = all;
  let h = 7; if (look) for (const k of ['hairStyle', 'hair', 'top', 'style', 'face', 'lower']) h = (h * 31 + (look[k] | 0)) >>> 0;
  return c[h % c.length];
}
export function avatarTone(id) { return TONE[id] || 0; }

// ------------------------------------------------------------------------------------------------ the rig
// Clip sampling: local rotations of the core bones (frame-major), nlerp between frames
function sample(ix, clip, time, out, outR, w, first) {
  const nc = ix.core.length, n = clip.n, f = ((time * clip.fps) % n + n) % n, f0 = Math.floor(f), a = f - f0;
  const f1 = clip.loop ? (f0 + 1) % n : Math.min(n - 1, f0 + 1);
  const q = clip.q, o0 = f0 * nc * 4, o1 = f1 * nc * 4;
  for (let b = 0; b < nc; b++) {
    const i = b * 4;
    let x = q[o0 + i], y = q[o0 + i + 1], z = q[o0 + i + 2], ww = q[o0 + i + 3];
    let x1 = q[o1 + i], y1 = q[o1 + i + 1], z1 = q[o1 + i + 2], w1 = q[o1 + i + 3];
    if (x * x1 + y * y1 + z * z1 + ww * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    x += (x1 - x) * a; y += (y1 - y) * a; z += (z1 - z) * a; ww += (w1 - ww) * a;
    if (first) { out[i] = x * w; out[i + 1] = y * w; out[i + 2] = z * w; out[i + 3] = ww * w; }
    else {
      const s = (out[i] * x + out[i + 1] * y + out[i + 2] * z + out[i + 3] * ww) < 0 ? -w : w;
      out[i] += x * s; out[i + 1] += y * s; out[i + 2] += z * s; out[i + 3] += ww * s;
    }
  }
  const r = clip.r;
  for (let k = 0; k < 3; k++) { const v = r[f0 * 3 + k] + (r[f1 * 3 + k] - r[f0 * 3 + k]) * a; outR[k] = first ? v * w : outR[k] + v * w; }
}
// locomotion clips per sex, by speed (m/s)
function locoSet(ix, sex, style) {
  const k = sex + ':' + style; ix.loco = ix.loco || new Map();
  let L = ix.loco.get(k); if (L) return L;
  const c = (id) => ix.clip.get(sex + '_' + id);
  L = [c(style || 'walk'), c('jog'), c('run'), c('sprint')].filter(Boolean).sort((a, b) => a.speed - b.speed);
  ix.loco.set(k, L); return L;
}
const WALK_STYLES = ['walk', 'walk2', 'walk3', 'walk', 'fast'];
const IDLES = ['idle', 'idle2', 'idle', 'look', 'wait'];

export class AvatarRig {
  // ch: the Character (handles already built from this data); hi: the player's sharp textures
  constructor(ch, d, { hi = false, seed = Math.random() } = {}) {
    this.ch = ch; this.d = d; this.hi = hi;
    const ix = IX; this.ix = ix;
    const nb = d.nb;
    this.bones = []; for (let i = 0; i < nb; i++) { const b = new THREE.Bone(); b.position.copy(d.T[i]); b.quaternion.copy(d.Q[i]); this.bones.push(b); if (d.parent[i] >= 0) this.bones[d.parent[i]].add(b); }
    this.skel = new THREE.Skeleton(this.bones, d.inv);
    const mats = hi ? hiMaterials(d.id) : atlasMaterials(d.id);
    this.mesh = new THREE.SkinnedMesh(hi ? d.geo.hi : d.geo.a0, mats);
    this.mesh.name = 'person-' + d.id; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.add(this.bones[0]);
    this.mesh.bind(this.skel, new THREE.Matrix4());
    this.lod = 0;
    // pose state
    this.W = Array.from({ length: nb }, () => new THREE.Quaternion());
    this.extra = d.Q.map(q => q.clone());           // local rotation for bones no handle drives
    const nc = ix.core.length; this.L = new Float32Array(nc * 4); this.R = new Float32Array(3); this.L2 = new Float32Array(nc * 4); this.R2 = new Float32Array(3);
    this.core = ix.core; this.coreOf = new Int16Array(nb).fill(-1); ix.core.forEach((b, i) => this.coreOf[b] = i);
    this.Wm = Array.from({ length: nb }, () => new THREE.Quaternion());
    const r = (k) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * k); };
    seed = Math.floor(seed * 233280);
    this.walkStyle = WALK_STYLES[r(WALK_STYLES.length)];
    this.idle = IDLES[r(IDLES.length)]; this.idleOff = r(1000) / 100;
    this.u = r(100) / 100; this.lastT = null; this.posed = false;
    this.blinkT = 1 + r(300) / 100; this.blink = 0;
    this.act = null; this.actW = 0; this.actT = 0;
    // mapped bones: index -> which handle (resolved in drive)
    const ix0 = d.ix; this.map = new Int8Array(nb).fill(-1);
    // handle slots: 0 hips, 1 spine(1/3), 2 spine1(2/3), 3 spine2, 4 head, 5/6 upper arms, 7/8 forearms, 9/10 thighs, 11/12 calves, 13/14 feet
    const slot = [[ix0.pelvis, 0], [ix0.spine, 1], [ix0.spine1, 2], [ix0.spine2, 3], [ix0.head, 4]];
    for (let s = 0; s < 2; s++) slot.push([ix0.ua[s], 5 + s], [ix0.fa[s], 7 + s], [ix0.th[s], 9 + s], [ix0.ca[s], 11 + s], [ix0.ft[s], 13 + s]);
    for (const [b, k] of slot) this.map[b] = k;
    this.H = Array.from({ length: 15 }, () => new THREE.Quaternion());
  }
  setLod(l) { if (l === this.lod || this.hi) return; this.lod = l; this.mesh.geometry = this.d.geo['a' + l] || this.d.geo.a1; }
  // ---- motion capture -> handles
  pose(phase, speed01, t, air = 0, sit = 0, land = 0, lean = 0) {
    const ix = this.ix, d = this.d, ch = this.ch, sex = d.sex;
    let dt = this.lastT === null ? 0 : t - this.lastT; this.lastT = t; if (!(dt > 0 && dt < 0.25)) dt = dt > 0 ? 0.033 : 0;
    // the game's speed scale (walk 3 m/s at 1, sprint 7 m/s at 2) in metres a second
    const v = speed01 <= 1 ? speed01 * 3 : 3 + (speed01 - 1) * 4;
    const L = locoSet(ix, sex, this.walkStyle);
    let i = 0; while (i < L.length - 2 && v > L[i + 1].speed) i++;
    const a = L[i], b = L[i + 1], w = clamp((v - a.speed) / (b.speed - a.speed), 0, 1);
    let stride = a.stride + (b.stride - a.stride) * w;
    if (v > b.speed) stride *= Math.sqrt(v / b.speed);   // faster than the sprint clip: longer strides as well as quicker
    this.u = (this.u + dt * Math.max(v, 0.25) / stride) % 1;
    const wl = sstep(0.05, 0.9, v);                       // standing -> moving
    const out = this.L, R = this.R;
    // idle / action
    const act = this.act && ix.clip.get(sex + '_' + this.act);
    this.actW = clamp(this.actW + (act ? dt : -dt) * 2.5, 0, 1);
    if (act) this.actClip = act; else if (this.actW <= 0) this.actClip = null;
    const idle = ix.clip.get(sex + '_' + this.idle) || ix.clip.get(sex + '_idle');
    const it = t + this.idleOff;
    let first = true;
    const add = (clip, time, ww) => { if (ww <= 1e-3) return; sample(ix, clip, time, out, R, ww, first); first = false; };
    const still = (1 - wl);
    if (this.actClip && this.actW > 0) { this.actT += dt; add(idle, it, still * (1 - this.actW)); add(this.actClip, this.actT, still * this.actW); }
    else { this.actT = 0; add(idle, it, still); }
    add(a, this.u * a.dur, wl * (1 - w)); add(b, this.u * b.dur, wl * w);
    if (sit > 0) {
      const sc = ix.clip.get(sex + '_sit');
      const o2 = this.L2, r2 = this.R2; sample(ix, sc, it, o2, r2, 1, true);
      const k = sstep(0, 1, sit);
      for (let j = 0; j < out.length; j += 4) {
        const s = (out[j] * o2[j] + out[j + 1] * o2[j + 1] + out[j + 2] * o2[j + 2] + out[j + 3] * o2[j + 3]) < 0 ? -1 : 1;
        for (let c = 0; c < 4; c++) out[j + c] = out[j + c] * (1 - k) + o2[j + c] * s * k;
      }
      // the clip sits on a chair; the game's seats are lower (benches) and the rider sits on a saddle: sink the pelvis
      for (let c = 0; c < 3; c++) R[c] = R[c] * (1 - k) + r2[c] * k;
      R[1] -= 0.12 * k;
    }
    this.toHandles(out, R, air, land, lean);
    this.posed = true;
  }
  // forward kinematics of the sampled pose, then each handle takes its bone's orientation (relative to its parent handle)
  toHandles(out, R, air, land = 0, lean = 0) {
    const d = this.d, ch = this.ch, core = this.core, P = d.parent, Wm = this.Wm, ex = this.extra;
    for (let c = 0; c < core.length; c++) {
      const b = core[c], j = c * 4;
      _q.set(out[j], out[j + 1], out[j + 2], out[j + 3]).normalize();
      if (P[b] < 0) Wm[b].copy(_q); else Wm[b].copy(Wm[P[b]]).multiply(_q);
      if (this.map[b] < 0) ex[b].copy(_q);
    }
    const ix0 = d.ix, Ni = d.Ninv, H = this.H;
    const W = (b) => _q2.copy(Wm[b]).multiply(Ni[b]);            // a mapped bone's handle orientation (avatar space)
    H[0].copy(W(ix0.pelvis)); ch.hips.quaternion.copy(H[0]);
    H[3].copy(W(ix0.spine2)); ch.chest.quaternion.copy(H[0]).invert().multiply(H[3]);
    ch.head.quaternion.copy(H[3]).invert().multiply(W(ix0.head));
    for (let s = 0; s < 2; s++) {
      const A = ch.arms[s], G = ch.legs[s];
      H[5 + s].copy(W(ix0.ua[s])); A.sh.quaternion.copy(H[3]).invert().multiply(H[5 + s]);
      A.el.quaternion.copy(H[5 + s]).invert().multiply(W(ix0.fa[s]));
      H[9 + s].copy(W(ix0.th[s])); G.hip.quaternion.copy(H[0]).invert().multiply(H[9 + s]);
      H[11 + s].copy(W(ix0.ca[s])); G.knee.quaternion.copy(H[9 + s]).invert().multiply(H[11 + s]);
      G.foot.quaternion.copy(H[11 + s]).invert().multiply(W(ix0.ft[s]));
    }
    const k = this.d.ratio;
    ch.hips.position.set(R[0] * k, R[1] * k, R[2] * k);
    if (air > 0) {
      // airborne: tuck the legs, lift the arms (on top of whatever the clip was doing). The bends turn about the body's
      // own side-to-side axis: a mocap thigh is a little twisted, and bending about its local axis threw the feet outward
      for (let s = 0; s < 2; s++) {
        const G = ch.legs[s];
        _q3.copy(H[0]).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);                    // body x in the pelvis frame
        G.hip.quaternion.premultiply(_q4.setFromAxisAngle(_ax, -0.45 * air));
        _q3.copy(H[0]).multiply(G.hip.quaternion).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);   // ... in the thigh frame
        G.knee.quaternion.premultiply(_q4.setFromAxisAngle(_ax, 0.8 * air));
      }
      for (const A of ch.arms) A.sh.rotateX(-0.5 * air);
    }
    if (land > 0 || lean !== 0) {
      // landing: thighs forward, knees bent twice as far, ankles back, so the feet stay flat while the hips sink; the
      // chest folds forward over the knees. lean tips the chest forward when you sprint off, back when you pull up.
      const th = 0.5 * land;
      if (land > 0) for (let s = 0; s < 2; s++) {
        const G = ch.legs[s];
        _q3.copy(H[0]).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);
        G.hip.quaternion.premultiply(_q4.setFromAxisAngle(_ax, -th));
        _q3.copy(H[0]).multiply(G.hip.quaternion).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);
        G.knee.quaternion.premultiply(_q4.setFromAxisAngle(_ax, 2 * th));
        _q3.copy(H[0]).multiply(G.hip.quaternion).multiply(G.knee.quaternion).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);
        G.foot.quaternion.premultiply(_q4.setFromAxisAngle(_ax, -th));
      }
      ch.hips.position.y -= 0.9 * (1 - Math.cos(th)) + 0.02 * land;
      _q3.copy(H[0]).invert(); _ax.set(1, 0, 0).applyQuaternion(_q3);
      ch.chest.quaternion.premultiply(_q4.setFromAxisAngle(_ax, 0.3 * land + lean));
    }
  }
  // ---- handles -> bones (every frame, just before the scene's matrices are updated)
  drive(dt) {
    const d = this.d, ch = this.ch, P = d.parent, N = d.N, W = this.W, bones = this.bones, ex = this.extra, map = this.map;
    const H = this.H, hq = ch.hips.quaternion, cq = ch.chest.quaternion;
    H[0].copy(hq);
    H[3].copy(hq).multiply(cq);
    H[1].copy(hq).multiply(_q.identity().slerp(cq, 1 / 3));
    H[2].copy(hq).multiply(_q.identity().slerp(cq, 2 / 3));
    H[4].copy(H[3]).multiply(ch.head.quaternion);
    for (let s = 0; s < 2; s++) {
      const A = ch.arms[s], G = ch.legs[s];
      H[5 + s].copy(H[3]).multiply(A.sh.quaternion); H[7 + s].copy(H[5 + s]).multiply(A.el.quaternion);
      H[9 + s].copy(H[0]).multiply(G.hip.quaternion); H[11 + s].copy(H[9 + s]).multiply(G.knee.quaternion); H[13 + s].copy(H[11 + s]).multiply(G.foot.quaternion);
    }
    for (let b = 0; b < bones.length; b++) {
      const p = P[b], k = map[b], bone = bones[b];
      if (p < 0) { W[b].copy(d.WQ[b]); bone.quaternion.copy(d.Q[b]); bone.position.copy(ch.hips.position); continue; }
      if (k >= 0) { W[b].copy(H[k]).multiply(N[b]); bone.quaternion.copy(W[p]).invert().multiply(W[b]); }
      else { bone.quaternion.copy(ex[b]); W[b].copy(W[p]).multiply(ex[b]); }
    }
    // blinks: every few seconds the lids close for a moment (the lid bones drop a few millimetres)
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = 0.16; this.blinkT = 1.5 + Math.random() * 4.5; }
    const was = this.blink > 0; this.blink = Math.max(0, this.blink - dt);
    if (was || this.blinkOn) {
      const c = this.blink > 0 ? Math.sin(Math.PI * (1 - this.blink / 0.16)) : 0, ix0 = d.ix; this.blinkOn = c > 0;
      for (let s = 0; s < 4; s++) {
        const b = ix0.blink[s]; if (b === undefined) continue;
        // move in head space: the top lid down, the bottom lid a touch up
        _v.set(0, (s < 2 ? -0.0085 : 0.002) * c, 0.001 * c).applyQuaternion(_q.copy(d.WQ[ix0.head]).invert().multiply(d.WQ[ix0.head]));
        bones[b].position.copy(d.T[b]).add(_v.applyQuaternion(_q.copy(d.WQ[P[b]]).invert()));
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------ the crowd's baked motion
// The crowd (crowd.js) doesn't run skeletons: each person's walks, an umbrella walk and a standing idle are baked once
// into a texture, one row a frame, three texels a bone (the top rows of bone world x inverse bind, half floats). A walker
// is then one instance that names its rows. Also kept per row: where the umbrella hand is (the umbrella is drawn there).
const CROWD_WALKS = ['walk', 'walk2', 'fast'];
// ride: frames posed elsewhere (crowd.js bakes riding from the player's own bike pose), skin matrices 12 floats a bone
export function bakeCrowd(d, ride = null) {
  if (d.bake) return d.bake;
  const ix = IX, nb = d.nb, sex = d.sex, nc = ix.core.length, P = d.parent, k = d.ratio;
  const coreOf = new Int16Array(nb).fill(-1); ix.core.forEach((b, i) => coreOf[b] = i);
  const WQ = Array.from({ length: nb }, () => new THREE.Quaternion()), WP = Array.from({ length: nb }, () => new THREE.Vector3());
  const out = new Float32Array(nc * 4), R = new Float32Array(3), arm = new Float32Array(nc * 4), Ra = new Float32Array(3);
  const fk = () => {
    for (let b = 0; b < nb; b++) {
      const c = coreOf[b], q = c >= 0 ? _q.set(out[c * 4], out[c * 4 + 1], out[c * 4 + 2], out[c * 4 + 3]).normalize() : d.Q[b];
      if (P[b] < 0) { WQ[b].copy(q); WP[b].set(R[0] * k, R[1] * k, R[2] * k); }
      else { WQ[b].copy(WQ[P[b]]).multiply(q); WP[b].copy(d.T[b]).applyQuaternion(WQ[P[b]]).add(WP[P[b]]); }
    }
  };
  // the umbrella clip: which hand is up, and that arm's bones (from the clavicle down) to lay over a walk
  const uc = ix.clip.get(sex + '_umbrella'), ut = uc.dur * 0.5;
  sample(ix, uc, ut, out, R, 1, true); fk();
  const side = WP[d.ix.hand[0]].y > WP[d.ix.hand[1]].y ? 0 : 1, hand = d.ix.hand[side];
  sample(ix, uc, ut, arm, Ra, 1, true);
  const clav = ix.bi.get(side ? 'Bip01_L_Clavicle' : 'Bip01_R_Clavicle'), armSet = [];
  for (let b = 0; b < nb; b++) { let p = b; while (p >= 0 && p !== clav) p = P[p]; if (p === clav && coreOf[b] >= 0) armSet.push(coreOf[b]); }
  const plan = CROWD_WALKS.map(id => ({ id, c: ix.clip.get(sex + '_' + id) }));
  plan.push({ id: 'umb', c: ix.clip.get(sex + '_walk'), arm: true });
  plan.push({ id: 'idle', c: ix.clip.get(sex + '_idle'), fps: 8 });
  if (ride) plan.push({ id: 'ride', n: ride.n, fps: 1, data: ride.rows });
  let rows = 0;
  for (const p of plan) {
    if (p.data) { p.row = rows; rows += p.n; p.stride = 0; continue; }
    p.fps = p.fps || p.c.fps; p.n = p.fps === p.c.fps ? p.c.n : Math.max(2, Math.round(p.c.dur * p.fps)); p.row = rows; rows += p.n; p.stride = p.c.stride * k; }
  const W = nb * 3, data = new Uint16Array(W * rows * 4), handAt = new Float32Array(rows * 3), H = THREE.DataUtils.toHalfFloat;
  for (const p of plan) for (let j = 0; j < p.n; j++) {
    if (p.data) { const o = (p.row + j) * W * 4, src = j * nb * 12; for (let k = 0; k < nb * 12; k++) data[o + k] = H(p.data[src + k]); continue; }
    sample(ix, p.c, j / p.fps, out, R, 1, true);
    if (p.arm) for (const c of armSet) for (let e = 0; e < 4; e++) out[c * 4 + e] = arm[c * 4 + e];
    fk();
    const row = p.row + j;
    for (let b = 0; b < nb; b++) {
      _m.compose(WP[b], WQ[b], _one).multiply(d.inv[b]);
      const e = _m.elements, o = (row * W + b * 3) * 4;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[o + r * 4 + c] = H(e[c * 4 + r]);
    }
    // the grip: a little past the wrist, towards the fingers
    _v.set(0.07, 0, 0).applyQuaternion(WQ[hand]).add(WP[hand]);
    handAt[row * 3] = _v.x; handAt[row * 3 + 1] = _v.y; handAt[row * 3 + 2] = _v.z;
  }
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const clips = {}; for (const p of plan) clips[p.id] = { row: p.row, n: p.n, fps: p.fps, stride: p.stride };
  return (d.bake = { tex, clips, handAt, side, rows, h: d.meta.h });
}
const _one = new THREE.Vector3(1, 1, 1);
// the crowd's index for a level of detail: hair drawn from both sides by repeating its triangles turned round
export function crowdIndex(d, lod) {
  d.cIdx = d.cIdx || [];
  if (d.cIdx[lod]) return d.cIdx[lod];
  const L = d.lods[lod], hair = L.groups.filter(g => g.mat === 'hair'), extra = hair.reduce((s, g) => s + g.count, 0);
  const idx = new Uint32Array(L.idx.length + extra); idx.set(L.idx);
  let o = L.idx.length;
  for (const g of hair) for (let i = g.start; i < g.start + g.count; i += 3) { idx[o++] = L.idx[i]; idx[o++] = L.idx[i + 2]; idx[o++] = L.idx[i + 1]; }
  return (d.cIdx[lod] = new THREE.BufferAttribute(idx, 1));
}
export const crowdTexture = (id) => tex(base() + id + (QUALITY.low ? '_s.webp' : '_c.webp'));
export { noSelfShadow, QUALITY as peopleQuality };
