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
import { fetchRetry, fetchJSON, fetchBuffer, loadImage } from './net.js';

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
      fetchJSON(base() + 'people.json'),
      fetchBuffer(base() + 'anims.bin'),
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
    const ab = await fetchBuffer(base() + id + '.bin');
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
  const meta = ix.byId.get(id), nb = header.bones.length;
  const parent = new Int16Array(nb), T = [], Q = [];
  header.bones.forEach((b, i) => { parent[i] = b.p; T.push(new THREE.Vector3(...b.t)); Q.push(new THREE.Quaternion(...b.q).normalize()); });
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
  if (!lods[2]) lods[2] = lods[1];
  const d = rigData(ix, { id, meta, sex: meta.sex, nb, parent, T, Q, lods });
  smoothHair(d);
  // four geometries: the sharp one (separate textures), atlas LOD0, LOD1, LOD2. Never disposed (shared by everyone).
  d.geo = { hi: makeGeo(lods[0], false), a0: makeGeo(lods[0], true), a1: makeGeo(lods[1], true), a2: lods[2] === lods[1] ? null : makeGeo(lods[2], true) };
  d.geo.a2 = d.geo.a2 || d.geo.a1;
  return d;
}
// Hair is made of cards laid over one another, each with a normal of its own: with the sun ahead every card's edge lit up
// as a pale ridge, and black hair looked like a cracked helmet. It is lit as the one round shape it is: out from the
// middle of the head, and for long hair from the line down through the neck. (hairMat: seen from either side)
function smoothHair(d) {
  const h = d.WP[d.ix.head], cy = h.y + 0.1, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (const L of new Set(d.lods)) {
    const of = new Set(); for (const g of L.groups) if (g.mat === 'hair') for (let i = g.start; i < g.start + g.count; i++) of.add(L.idx[i]);
    for (const i of of) {
      const a = i * 3, x = L.pos[a], y = L.pos[a + 1], z = L.pos[a + 2];
      v.set(x - h.x, y - Math.min(y, cy), z - h.z - 0.02).normalize(); o.set(L.nrm[a], L.nrm[a + 1], L.nrm[a + 2]).normalize();
      v.lerp(o, v.dot(o) > 0 ? 0.2 : 0).normalize();   // (a little of the card's own, where it faces out)
      L.nrm[a] = Math.round(v.x * 127); L.nrm[a + 1] = Math.round(v.y * 127); L.nrm[a + 2] = Math.round(v.z * 127);
    }
  }
}
// the bind pose in world space, and what the handle rig needs from it (d: parent, T, Q, lods)
function rigData(ix, d) {
  const { nb, parent, T, Q } = d, B = (n) => ix.bi.get(n), WP = [], WQ = [];
  for (let i = 0; i < nb; i++) {
    const p = parent[i];
    if (p < 0) { WP.push(T[i].clone()); WQ.push(Q[i].clone()); }
    else { WQ.push(WQ[p].clone().multiply(Q[i])); WP.push(T[i].clone().applyQuaternion(WQ[p]).add(WP[p])); }
  }
  const inv = WP.map((p, i) => new THREE.Matrix4().compose(p, WQ[i], new THREE.Vector3(1, 1, 1)).invert());
  Object.assign(d, { WP, WQ, inv, B });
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
// split: a face on someone else's clothes (mixData), whose head has a texture of its own (atlas materials: body, hair, head)
// faceU: added to the u of the face's parts (head, hair), so one material can tell the face's atlas from the outfit's
function makeGeo(L, atlas, split = false, faceU = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(L.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(L.nrm, 3, true));
  let uv = L.uv;
  if (atlas) {
    // atlas 768x512: body 512 on the left; head over hair on the right (256 each); a 2 px inset keeps mips apart
    uv = new Float32Array(L.uv.length);
    const box = { body: [0, 0, 512, 512], head: [512, 256, 256, 256], hair: [512, 0, 256, 256], own: [512, 256, 256, 256] };
    for (const gr of L.groups) {
      const [x0, y0, w, h] = box[gr.mat], seen = new Set(), du = gr.mat === 'head' || gr.mat === 'hair' ? faceU : 0;
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const v = L.idx[i]; if (seen.has(v)) continue; seen.add(v);
        uv[v * 2] = (x0 + 2 + L.uv[v * 2] * (w - 4)) / 768 + du; uv[v * 2 + 1] = (y0 + 2 + L.uv[v * 2 + 1] * (h - 4)) / 512;
      }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(L.si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(L.sw, 4, true));
  g.setIndex(new THREE.BufferAttribute(L.idx, 1));
  if (L.nh) { g.setAttribute('neckH', new THREE.BufferAttribute(L.nh, 1)); g.setAttribute('neckL', new THREE.BufferAttribute(L.nl, 1)); }
  // (a mix's 'own': the body's own neck, a fourth material)
  for (const gr of L.groups) g.addGroup(gr.start, gr.count, atlas ? (gr.mat === 'hair' ? 1 : split && gr.mat === 'head' ? 2 : gr.mat === 'own' ? 3 : 0) : ['body', 'head', 'hair', 'own'].indexOf(gr.mat));
  // generous bounds for any pose (the mesh is never culled away while it is on screen)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.2, -1), new THREE.Vector3(1, 2.1, 1));
  g.userData.shared = true; g.free = g.dispose; g.dispose = () => {}; // shared by every copy of this person: never freed by a copy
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
  for (let v = 0; v < n; v++) {
    const b = dom(v), x = L.pos[v * 3], y = L.pos[v * 3 + 1], z = L.pos[v * 3 + 2];
    if (b === ft || b === toe) { if (x > 0) { minY = Math.min(minY, y - fp.y); z0 = Math.min(z0, z - fp.z); z1 = Math.max(z1, z - fp.z); } }
    if (groupOf[v] !== 0 && y > hp.y + 0.03) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy1 = Math.max(hy1, y); hz0 = Math.min(hz0, z); hz1 = Math.max(hz1, z); }
  }
  // the chest lamp clips on high on the left of the chest, under the collarbone, 11.5 cm under the neck bone: above any
  // print on a top (tools/people/merch.py starts theirs 14 cm or more under the neck bone), where it used to sit on the
  // print's edge. Across, 4 cm in from where the chest turns away to the side (7-10.5 cm out: a woman's chest is
  // narrower), on the body's front there (rays from in front onto the triangles at that height).
  const lampY = d.WP[ix0.neck].y - 0.115, P = L.pos, band = [];
  for (const gr of L.groups) if (gr.mat === 'body') for (let t = gr.start; t < gr.start + gr.count; t += 3) {
    const a = L.idx[t] * 3, b = L.idx[t + 1] * 3, c = L.idx[t + 2] * 3;
    if (Math.min(P[a + 1], P[b + 1], P[c + 1]) <= lampY && Math.max(P[a + 1], P[b + 1], P[c + 1]) >= lampY && Math.max(P[a + 2], P[b + 2], P[c + 2]) > 0) band.push(a, b, c);
  }
  const front = (x) => {
    let z = -1e9;
    for (let i = 0; i < band.length; i += 3) {
      const a = band[i], b = band[i + 1], c = band[i + 2];
      const den = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(den) < 1e-12) continue;
      const l1 = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (lampY - P[c + 1])) / den;
      const l2 = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (lampY - P[c + 1])) / den;
      if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) z = Math.max(z, l1 * P[a + 2] + l2 * P[b + 2] + (1 - l1 - l2) * P[c + 2]);
    }
    return z;
  };
  const z5 = front(0.05); let edge = 0.2;
  for (let x = 0.06; x < 0.2; x += 0.01) if (front(x) < z5 - 0.03) { edge = x; break; }
  const lampX = clamp(edge - 0.04, 0.07, 0.105), lampZ = front(lampX);
  d.foot = { drop: -minY || 0.08, fwd: Number.isFinite(z0) ? (z0 + z1) / 2 : 0.05 };
  // hats are made for a head centred on the head group, about 0.12 m in radius: put the group's centre where this head's
  // is and scale for hair
  const r = Math.max(0.1, (hx1 - hx0) / 2);
  d.hat = { y: hy1 - 0.125 * (r / 0.115) - hp.y, z: (hz0 + hz1) / 2 - hp.z + 0.01, s: clamp(r / 0.115, 0.95, 1.4) };
  const sp1 = d.WP[ix0.spine1];
  d.lamp = { x: lampX, y: lampY - sp1.y, z: (Number.isFinite(lampZ) && lampZ > -1 ? lampZ : sp1.z + 0.12) - sp1.z + 0.012 };
}

// ------------------------------------------------------------------------------------------------ materials
let QUALITY = { low: false, aa: true, aniso: 4 };
export function setPeopleQuality(q) { QUALITY = { low: q.props < 0.6, aa: !!q.aa, aniso: q.aniso || 4 }; }
const TEXC = new Map(), TEXP = new Map();
function tex(url, srgb = true) {
  let t = TEXC.get(url); if (t) { t.userData.at = performance.now(); return t; }
  let done; TEXP.set(url, new Promise(r => { done = r; }));
  t = new THREE.Texture(); loadImage(url).then(im => { t.image = im; t.needsUpdate = true; done(); }, () => done());
  t.userData.url = url; t.userData.shared = true; t.userData.at = performance.now(); // one per file, for everyone who looks like this person
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = QUALITY.aniso;
  TEXC.set(url, t); return t;
}
const MATS = new Map();
// The sharp textures (_b, _h, _r and their normal maps: about 16 MB on the GPU a look) are only for whoever wears
// them sharp (the player, HIRIGS). Each look tried on in the person picker loaded its own and kept them for good, so a
// few minutes of trying on looks there could take hundreds of MB, more than a phone has. A while after someone takes
// a look off (sweepHi), the sharp textures and materials no one wears are let go; worn again, they load again.
const HIRIGS = new Set(), HI_URL = /_(b|h|r|bn|hn)\.webp$/;
let hiSweep = 0;
function sweepHi() {
  const keep = new Set(), now = performance.now();
  // (what each was made with: the Illini Suit swaps some for a while)
  for (const r of HIRIGS) for (const m of [].concat(r.mats, r.mesh.material)) keep.add(m);
  for (const [k, ms] of MATS) {
    if (!/^(hi|hair|mh):/.test(k) || [].concat(ms).some(m => keep.has(m))) continue;
    // (of a mix's, its own: its hair is the face's sharp hair, under hair:)
    [].concat(ms).forEach(m => { if (!k.startsWith('mh:') || m.userData.mine) m.dispose(); }); MATS.delete(k);
  }
  const used = new Set(); for (const m of keep) for (const t of [m.map, m.normalMap]) if (t) used.add(t);
  for (const [url, t] of TEXC) if (HI_URL.test(url) && !used.has(t) && now - (t.userData.at || 0) > 15000) { t.dispose(); TEXC.delete(url); TEXP.delete(url); }
}
const laterSweepHi = () => { clearTimeout(hiSweep); hiSweep = setTimeout(sweepHi, 25000); };
// The sun's shadow map has ~10 cm texels, far coarser than a person: their own body would shade their sides in
// jagged steps. Reading the shadow half a metre nearer the sun skips that self-shadow; trees and buildings still shade.
const noSelfShadow = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ].z -= 0.5 * length( vec3( directionalShadowMatrix[ 0 ][ 0 ][ 2 ], directionalShadowMatrix[ 0 ][ 1 ][ 2 ], directionalShadowMatrix[ 0 ][ 2 ][ 2 ] ) );
#endif`);
};
export const personMat = (o, extra = noSelfShadow) => fogify(new THREE.MeshStandardMaterial(o), extra);
// (a card's back has the same normal as its front: smoothHair; and hair does not shine like a hard shell)
export const hairShade = (shader) => {
  noSelfShadow(shader);
  shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal ); nonPerturbedNormal = normal;')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor *= 0.5; material.specularF90 = 0.35;');
};
function hairMat(m) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; m.alphaToCoverage = QUALITY.aa; return m; }
// the player's own sharper materials: body, head, hair (+ normal maps)
export function hiMaterials(id) {
  const k = 'hi:' + id; let m = MATS.get(k); if (m) return m;
  const u = base() + id;
  const body = personMat({ map: tex(u + '_b.webp'), normalMap: tex(u + '_bn.webp', false), roughness: 0.82, metalness: 0 });
  const head = personMat({ map: tex(u + '_h.webp'), normalMap: tex(u + '_hn.webp', false), roughness: 0.58, metalness: 0 });
  m = [body, head, hiHair(id)]; m.forEach(x => x.userData.shared = true); MATS.set(k, m); return m;
}
function hiHair(id) {
  const k = 'hair:' + id; let m = MATS.get(k); if (m) return m;
  m = hairMat(personMat({ map: tex(base() + id + '_r.webp'), roughness: 0.62, metalness: 0 }, hairShade)); m.userData.shared = true; MATS.set(k, m); return m;
}
// one atlas, two materials (opaque body, alpha-tested hair)
export function atlasMaterials(id) {
  const k = 'a:' + id; let m = MATS.get(k); if (m) return m;
  const t = tex(base() + id + (QUALITY.low ? '_s.webp' : '_c.webp'));
  const body = personMat({ map: t, roughness: 0.75, metalness: 0 });
  const hair = hairMat(personMat({ map: t, roughness: 0.65, metalness: 0 }, hairShade));
  m = [body, hair]; m.forEach(x => x.userData.shared = true); MATS.set(k, m); return m;
}

// a person ready to show: their data and their textures (so a new look appears whole, never untextured for a moment)
export function preparePerson(id, hi = false) {
  return loadAvatar(id).then(() => {
    const m = hi ? hiMaterials(id) : atlasMaterials(id);
    return Promise.all(m.flatMap(x => [x.map, x.normalMap]).filter(Boolean).map(t => TEXP.get(t.userData.url)));
  });
}

// ------------------------------------------------------------------------------------------------ a face on other clothes
// Anyone's head and hair on someone else's clothes, put together here so every face goes with every outfit of the
// same sex (people of one sex share one bind pose, so the head sits where the body's own did, and the face bones come
// with the head). As tools/people/mix.py does for the mixed people baked into data/people, three things hide the join:
//  - the body's skin (hands, arms, a neckline) moves to the face's colour, in CIE Lab, in the body's shader;
//  - below a cut round the middle of the neck the body keeps its own neck and chest skin (its own head texture, moved
//    to the face's neck colour), shaped into the face's neck where the face's fades in over it (mixLod);
//  - an old collar's shade painted on the face's neck near the cut is lifted toward its clean skin, in the head's shader.
const FACE_BONE = /Eye|Brow|Lip|Mouth|Cheek|Caninus|Masseter|Nose|Jaw|Tongue|Eyebrow/;
// A pause between the steps of putting a mix together, so frames go on being drawn: the next step waits for idle time
// after a frame (or 100 ms). Not for a look someone asked for (the player's, the menu's: its tens of ms in one go beat
// a wait at every step): hurry(ids, p) skips the pauses of the steps with those ids (id: the mix's, or a person's for
// refsOf and misfit, which the crowd may have begun) until p is settled. STEPS: how long the steps took between pauses
// (all of them, and the longest).
const WAITING = new Map(), HURRY = new Map();
const idle = (id) => HURRY.has(id) ? null : new Promise(r => {
  const go = () => { if (WAITING.delete(go)) r(); };
  WAITING.set(go, id); if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 100 }); else setTimeout(go, 0);
});
function hurry(ids, p) {
  for (const id of ids) HURRY.set(id, (HURRY.get(id) || 0) + 1);
  for (const [go, id] of WAITING) if (ids.includes(id)) go();
  const done = () => { for (const id of ids) { const n = HURRY.get(id) - 1; if (n) HURRY.set(id, n); else HURRY.delete(id); } };
  p.then(done, done); return p;
}
const STEPS = { ms: 0, max: 0 };
const step = (t0) => { const ms = performance.now() - t0; STEPS.ms += ms; STEPS.max = Math.max(STEPS.max, ms); };
const pause = async (t0, id) => { if (HURRY.has(id)) return t0; step(t0); await idle(id); return performance.now(); };
export const mixSteps = () => ({ ...STEPS });
// whose clothes a person wears (a mixed person of tools/people wears its body's)
export const outfitOf = (id, ix = IX) => (ix && ix.byId.get(id) && ix.byId.get(id).outfit) || id;
const MIX = new Map(), MIXREADY = new Map(), MIXBAD = new Set(), HOODED = new Set();
// whether a person's face is only a face (hooded: under a hood up), so it wears its own clothes only
export const faceOnly = (id) => HOODED.has(id);
// The clothes a look puts on its face: look.ot's, someone of the same sex whose clothes aren't the face's own (or null)
export function outfitFor(look, face, ix = IX) {
  const o = ix && look && typeof look.ot === 'string' && ix.byId.get(look.ot), f = ix && ix.byId.get(face);
  if (!o || !f || o.sex !== f.sex) return null;
  const b = outfitOf(o.id, ix);
  return b === outfitOf(face, ix) || HOODED.has(f.face || face) || MIXBAD.has((f.face || face) + '~' + b) ? null : b;
}
// Who a look shows: the person (id) and, in someone else's clothes, whose (body). A face and outfit that data/people
// already has baked together is that person: a mixed one, or a merch one (tools/people/merch.py: someone's own face in
// new clothes, so as a face it is that someone's). A mixed face's head is its head's (f24 on f14's clothes is f25).
export function personFor(look, ix = IX) {
  const id = avatarFor(look, ix), body = outfitFor(look, id, ix);
  if (!body) return { id, body: null };
  const P = ix.byId.get(id), face = P.face || id, hd = P.head || face;
  if (body === outfitOf(face, ix)) return { id: face, body: null };
  if (body === outfitOf(hd, ix)) return { id: hd, body: null };
  const B = ix.byId.get(body), baked = B.face === face ? B : ix.avatars.find(a => a.head === hd && a.outfit === body);
  return baked ? { id: baked.id, body: null } : { id: face, body };
}
export const mixNow = (face, body) => MIXREADY.get(face + '~' + body) || null;
// (slow: the crowd's, put together between frames; any other look is wanted now, even one the crowd has begun)
export function loadMix(face, body, slow = false) {
  const k = face + '~' + body; let p = MIX.get(k);
  if (!p) {
    p = (async () => {
      const [F, B] = await Promise.all([loadAvatar(face), loadAvatar(body)]);
      if (F.sex !== B.sex) throw new Error('outfit of the other sex ' + k);
      if (hooded(F)) throw new Error('a face under a hood ' + k);
      const [rf, rb] = await Promise.all([refsOf(F), refsOf(B)]);
      const d = await mixData(F, B, rf, rb); MIXREADY.set(k, d); laterFree(d); return d;
    })();
    p.catch(() => { MIXBAD.add(k); MIX.delete(k); });
    MIX.set(k, p);
  }
  return slow ? p : hurry([k, face, body], p);
}
// A mix is freed (geometry, its own materials) a little after the last person wearing it goes, so flicking through
// outfits in the menu doesn't keep every one
export function holdPerson(d) { if (d && d.mix) { d.users = (d.users || 0) + 1; clearTimeout(d.tm); } }
export function dropPerson(d) { if (d && d.mix && --d.users <= 0) laterFree(d); }
function laterFree(d) {
  clearTimeout(d.tm);
  d.tm = setTimeout(() => {
    if (d.users > 0) return;
    for (const g of Object.values(d.built)) g.free();
    for (const k of ['mh:', 'ma:']) { const m = MATS.get(k + d.id); if (m) { m.forEach(x => { if (x.userData.mine) x.dispose(); }); MATS.delete(k + d.id); } }
    MIX.delete(d.id); MIXREADY.delete(d.id);
  }, 20000);
}

// colour: sRGB bytes -> CIE Lab (D65), and Lab -> linear sRGB
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const labF = (t) => t > 0.008856 ? Math.cbrt(t) : t / 0.1284185 + 4 / 29;
function toLab(r, g, b, out, o) {
  const R = LIN[r], G = LIN[g], B = LIN[b];
  const fx = labF((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047), fy = labF(0.2126729 * R + 0.7151522 * G + 0.072175 * B), fz = labF((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  out[o] = 116 * fy - 16; out[o + 1] = 500 * (fx - fy); out[o + 2] = 200 * (fy - fz);
}
function labToLin([L, a, b]) {
  const fy = (L + 16) / 116, f = [fy + a / 500, fy, fy - b / 200].map(v => v > 6 / 29 ? v ** 3 : 0.1284185 * (v - 4 / 29));
  const x = f[0] * 0.95047, y = f[1], z = f[2] * 1.08883;
  return [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.969266 * x + 1.8760108 * y + 0.041556 * z, 0.0556434 * x - 0.2040259 * y + 1.0572252 * z].map(v => Math.max(0, v));
}
// skin hues (tools/people/mix.py skin_mask)
function skinish(L, o) {
  const l = L[o], ch = Math.hypot(L[o + 1], L[o + 2]), hue = Math.atan2(L[o + 2], L[o + 1]) * 180 / Math.PI;
  return l > 25 && l < 90 && hue > 20 && hue < 75 && ch > 10 && ch < 45;
}
const median = (a) => { const s = Float32Array.from(a).sort(); return s[s.length >> 1]; };

// one material's triangles of a level of detail, with vertex arrays of their own (from: each one's index in L)
function partOf(L, mat) {
  const at = new Map(), vs = [], idx = [];
  for (const gr of L.groups) if (gr.mat === mat) for (let i = gr.start; i < gr.start + gr.count; i++) {
    const v = L.idx[i]; let j = at.get(v);
    if (j === undefined) { j = vs.length; at.set(v, j); vs.push(v); }
    idx.push(j);
  }
  const n = vs.length, o = { n, pos: new Float32Array(n * 3), nrm: new Int8Array(n * 3), uv: new Float32Array(n * 2), si: new Uint8Array(n * 4), sw: new Uint8Array(n * 4), idx: Uint32Array.from(idx), from: Uint32Array.from(vs) };
  vs.forEach((v, j) => {
    o.pos.set(L.pos.subarray(v * 3, v * 3 + 3), j * 3); o.nrm.set(L.nrm.subarray(v * 3, v * 3 + 3), j * 3); o.uv.set(L.uv.subarray(v * 2, v * 2 + 2), j * 2);
    o.si.set(L.si.subarray(v * 4, v * 4 + 4), j * 4); o.sw.set(L.sw.subarray(v * 4, v * 4 + 4), j * 4);
  });
  return o;
}
// A head's neck edge: its lowest open edge loop, welded by position (uv seams aren't edges of the surface). Gives the
// loop's centre and top, its height all round as a function of the angle about that centre, and how far points are
// from it (a low neckline's edge can dip down the chest, where heights by angle say little).
function neckEdge(H, minVerts, axis = null) {
  const key = new Map(), weld = new Int32Array(H.n), wp = [];
  for (let v = 0; v < H.n; v++) {
    const x = H.pos[v * 3], y = H.pos[v * 3 + 1], z = H.pos[v * 3 + 2], k = Math.round(x * 1e5) + ',' + Math.round(y * 1e5) + ',' + Math.round(z * 1e5);
    let w = key.get(k); if (w === undefined) { w = wp.length / 3; key.set(k, w); wp.push(x, y, z); }
    weld[v] = w;
  }
  const nw = wp.length / 3, edges = new Map();
  for (let t = 0; t < H.idx.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = weld[H.idx[t + e]], b = weld[H.idx[t + (e + 1) % 3]]; if (a === b) continue;
    const k = a < b ? a * 1048576 + b : b * 1048576 + a; edges.set(k, (edges.get(k) || 0) + 1);
  }
  const up = Int32Array.from({ length: nw }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const onEdge = new Uint8Array(nw);
  for (const [k, c] of edges) if (c === 1) { const a = Math.floor(k / 1048576), b = k % 1048576; onEdge[a] = onEdge[b] = 1; up[find(a)] = find(b); }
  const loops = new Map();
  for (let w = 0; w < nw; w++) if (onEdge[w]) { const r = find(w); if (!loops.has(r)) loops.set(r, []); loops.get(r).push(w); }
  let best = null, by = Infinity;
  for (const l of loops.values()) {
    if (l.length < minVerts) continue;
    const y = l.reduce((s, w) => s + wp[w * 3 + 1], 0) / l.length; if (y < by) { by = y; best = l; }
  }
  if (!best) return null;
  const root = find(best[0]), seg = [];
  for (const [k, c] of edges) if (c === 1) { const a = Math.floor(k / 1048576), b = k % 1048576; if (find(a) === root) seg.push(a, b); }
  const dist = (x, y, z) => {
    let b2 = Infinity;
    for (let i = 0; i < seg.length; i += 2) {
      const a = seg[i] * 3, b = seg[i + 1] * 3, ex = wp[b] - wp[a], ey = wp[b + 1] - wp[a + 1], ez = wp[b + 2] - wp[a + 2];
      const px = x - wp[a], py = y - wp[a + 1], pz = z - wp[a + 2], l2 = ex * ex + ey * ey + ez * ez;
      const t = l2 > 0 ? Math.min(1, Math.max(0, (px * ex + py * ey + pz * ez) / l2)) : 0;
      const dx = px - t * ex, dy = py - t * ey, dz = pz - t * ez; b2 = Math.min(b2, dx * dx + dy * dy + dz * dz);
    }
    return Math.sqrt(b2);
  };
  let cx = 0, cz = 0, ymax = -Infinity; for (const w of best) { cx += wp[w * 3]; cz += wp[w * 3 + 2]; ymax = Math.max(ymax, wp[w * 3 + 1]); }
  cx /= best.length; cz /= best.length;
  if (axis) { cx = axis[0]; cz = axis[1]; }   // the neck bone: a low neckline's edge can dip far forward
  const pts = best.map(w => [Math.atan2(wp[w * 3 + 2] - cz, wp[w * 3] - cx), wp[w * 3 + 1]]).sort((p, q) => p[0] - q[0]);
  const A = pts.map(p => p[0]), Y = pts.map(p => p[1]), m = A.length;
  // the edge's height at (x, z), interpolated round the loop
  const at = (x, z) => {
    let t = Math.atan2(z - cz, x - cx); if (t < A[0]) t += 2 * Math.PI;
    let lo = 0, hi = m; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (A[mid] <= t) lo = mid; else hi = mid; }
    const a0 = A[lo], a1 = lo + 1 < m ? A[lo + 1] : A[0] + 2 * Math.PI, y0 = Y[lo], y1 = Y[(lo + 1) % m];
    return a1 > a0 ? y0 + (y1 - y0) * (t - a0) / (a1 - a0) : y0;
  };
  // a smooth ring above the edge, never below floor: the edge's highest point in each 15° of the way round (empty ones
  // from their neighbours), the most of it and its neighbours, smoothed (so never under the edge), + lift
  const ring = (lift, floor = -Infinity) => {
    const N = 24, hb = new Float32Array(N).fill(-Infinity);
    for (const w of best) { const b = Math.floor(((Math.atan2(wp[w * 3 + 2] - cz, wp[w * 3] - cx) / (2 * Math.PI) + 1) % 1) * N) % N; hb[b] = Math.max(hb[b], wp[w * 3 + 1]); }
    for (let i = 0; i < N; i++) if (hb[i] === -Infinity) { let a = 1; while (a < N && hb[(i - a + N) % N] === -Infinity && hb[(i + a) % N] === -Infinity) a++; hb[i] = Math.max(hb[(i - a + N) % N], hb[(i + a) % N]); }
    const mx = hb.map((_, i) => Math.max(hb[(i + N - 1) % N], hb[i], hb[(i + 1) % N]));
    const sm = mx.map((_, i) => Math.max(floor, 0.25 * mx[(i + N - 1) % N] + 0.5 * mx[i] + 0.25 * mx[(i + 1) % N] + lift));
    return (x, z) => {
      const f = ((Math.atan2(z - cz, x - cx) / (2 * Math.PI) + 1) % 1) * N - 0.5, i = Math.floor(f), t = f - i;
      return sm[(i + N) % N] * (1 - t) + sm[(i + 1 + N) % N] * t;
    };
  };
  return { cx, cz, ymax, at, dist, ring };
}
// A neck's surface as rings round its axis (P: positions in the neck's frame, x and z across it, y up it; I: triangles;
// N: normals): where a ray from the axis, at height h, out along (ca, cz), meets it nearest to radius r0, and the normal
// there (or null)
function neckSurface(P, I, N) {
  const C = 0.01, bins = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const ys = [0, 1, 2].map(k => P[I[t + k] * 3 + 1]);
    for (let k = Math.floor(Math.min(...ys) / C); k <= Math.floor(Math.max(...ys) / C); k++) { let l = bins.get(k); if (!l) bins.set(k, l = []); l.push(t); }
  }
  const nrm = [0, 0, 0];
  return (h, ca, cz, r0) => {
    const l = bins.get(Math.floor(h / C)); if (!l) return null;
    let best = Infinity, out = null;
    for (const t of l) {
      // the triangle's crossing of the height h: a segment
      const e = [];
      for (let k = 0; k < 3; k++) {
        const i = I[t + k], j = I[t + (k + 1) % 3], hi = P[i * 3 + 1], hj = P[j * 3 + 1];
        if ((hi <= h) === (hj <= h)) continue;
        const s = (h - hi) / (hj - hi); e.push(P[i * 3] + s * (P[j * 3] - P[i * 3]), P[i * 3 + 2] + s * (P[j * 3 + 2] - P[i * 3 + 2]), i, j, s);
      }
      if (e.length < 10) continue;
      const da = e[5] - e[0], dz = e[6] - e[1], den = da * cz - dz * ca; if (Math.abs(den) < 1e-12) continue;
      const u = (e[1] * ca - e[0] * cz) / den; if (u < 0 || u > 1) continue;
      const r = (e[0] + u * da) * ca + (e[1] + u * dz) * cz; if (r <= 0 || Math.abs(r - r0) >= best) continue;
      best = Math.abs(r - r0);
      for (let k = 0; k < 3; k++) {
        const n0 = N[e[2] * 3 + k] + e[4] * (N[e[3] * 3 + k] - N[e[2] * 3 + k]), n1 = N[e[7] * 3 + k] + e[9] * (N[e[8] * 3 + k] - N[e[7] * 3 + k]);
        nrm[k] = n0 + u * (n1 - n0);
      }
      out = { r, n: nrm };
    }
    return out;
  };
}
// What a mix needs from a person's own textures (read from their atlas): their face's skin colour, and their clean neck
// skin (the texel closest to the neck's typical colour, up to 6 cm above its edge; lower down is the old collar's shade)
const REFS = new Map();
function refsOf(d) {
  let p = REFS.get(d.id); if (p) return p;
  p = (async () => {
    const r = await fetchRetry(base() + d.id + (QUALITY.low ? '_s.webp' : '_c.webp'));
    const img = await createImageBitmap(await r.blob());
    let t0 = performance.now();
    const s = img.width / 768, W = Math.max(16, Math.round(252 * s));   // the head's square of the atlas (see makeGeo)
    const c = document.createElement('canvas'); c.width = c.height = W;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 514 * s, 2 * s, 252 * s, 252 * s, 0, 0, W, W);
    const px = g.getImageData(0, 0, W, W).data, lab = new Float32Array(W * W * 3);
    // (and their hair's colour: the median of its square's solid texels, for someone else's hair left on their clothes)
    g.clearRect(0, 0, W, W); g.drawImage(img, 514 * s, 258 * s, 252 * s, 252 * s, 0, 0, W, W); if (img.close) img.close();
    t0 = await pause(t0, d.id);
    const hp = g.getImageData(0, 0, W, W).data, hl = [[], [], []], t3 = new Float32Array(3);
    for (let i = 0; i < W * W; i += 2) if (hp[i * 4 + 3] > 220) { toLab(hp[i * 4], hp[i * 4 + 1], hp[i * 4 + 2], t3, 0); for (let k = 0; k < 3; k++) hl[k].push(t3[k]); }
    t0 = await pause(t0, d.id);
    let hair = hl[0].length > 40 ? hl.map(median) : null;
    t0 = await pause(t0, d.id);
    for (let i = 0; i < W * W; i++) toLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2], lab, i * 3);
    t0 = await pause(t0, d.id);
    // (every other texel is plenty for a median, and half the time)
    const sk = [0, 1, 2].map(() => new Float32Array((W * W + 1) >> 1)); let ns = 0;
    for (let i = 0; i < W * W; i += 2) if (skinish(lab, i * 3)) { for (let k = 0; k < 3; k++) sk[k][ns] = lab[i * 3 + k]; ns++; }
    const skin = ns > 25 ? sk.map(a => median(a.subarray(0, ns))) : [62, 14, 20];
    t0 = await pause(t0, d.id);
    const texel = (u, v) => (Math.min(W - 1, Math.max(0, Math.floor((1 - v) * W))) * W + Math.min(W - 1, Math.max(0, Math.floor(u * W)))) * 3;
    const H = partOf(d.lods[0], 'head'), E = neckEdge(H, 20);
    t0 = await pause(t0, d.id);
    let neck = null;
    if (E) {
      const cand = [];
      for (let v = 0; v < H.n; v++) {
        const x = H.pos[v * 3], y = H.pos[v * 3 + 1], z = H.pos[v * 3 + 2], h = y > E.ymax + 0.07 ? 1 : E.dist(x, y, z);
        if (h > 0.003 && h < 0.06 && Math.hypot(x - E.cx, z - E.cz) < 0.12 && skinish(lab, texel(H.uv[v * 2], H.uv[v * 2 + 1]))) cand.push(v);
      }
      if (cand.length >= 8) {
        const col = cand.map(v => texel(H.uv[v * 2], H.uv[v * 2 + 1])), med = [0, 1, 2].map(k => median(col.map(o => lab[o + k])));
        let bi = 0, bd = Infinity;
        col.forEach((o, i) => { const dd = Math.hypot(lab[o] - med[0], lab[o + 1] - med[1], lab[o + 2] - med[2]); if (dd < bd) { bd = dd; bi = i; } });
        const v = cand[bi], u0 = H.uv[v * 2], v0 = H.uv[v * 2 + 1], near = [[], [], []];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = texel(u0 + dx / W, v0 + dy / W); for (let k = 0; k < 3; k++) near[k].push(lab[o + k]); }
        neck = { clean: near.map(median) };
      }
    }
    // (short hair painted on the head, no hair texture of its own: the back of the crown's colour, unless that is
    // the face's skin, bald)
    if (!hair) {
      let y1 = -Infinity; for (let v = 0; v < H.n; v++) y1 = Math.max(y1, H.pos[v * 3 + 1]);
      const cr = [[], [], []]; let z0 = Infinity, z1 = -Infinity;
      for (let v = 0; v < H.n; v++) if (H.pos[v * 3 + 1] > y1 - 0.06) { z0 = Math.min(z0, H.pos[v * 3 + 2]); z1 = Math.max(z1, H.pos[v * 3 + 2]); }
      for (let v = 0; v < H.n; v++) if (H.pos[v * 3 + 1] > y1 - 0.06 && H.pos[v * 3 + 2] < (z0 + z1) / 2) {
        const o = texel(H.uv[v * 2], H.uv[v * 2 + 1]); for (let k = 0; k < 3; k++) cr[k].push(lab[o + k]);
      }
      const m = cr[0].length >= 12 ? cr.map(median) : null;
      if (m && Math.hypot((m[0] - skin[0]) / 2, m[1] - skin[1], m[2] - skin[2]) > 5) hair = m;   // (blond hair is near pale skin but less red)
    }
    const rgb = new Uint8Array(W * W * 3); for (let i = 0; i < W * W; i++) { rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2]; }
    step(t0);
    return { skin, neck, hair, W, rgb };
  })();
  REFS.set(d.id, p); p.catch(() => REFS.delete(d.id)); return p;
}
// Some head meshes carry hair that hangs down the back (a ponytail, long hair): whatever is joined to a point under the
// cut (CUT up the neck) 7.5 cm or more behind the neck, through points over 6 cm behind (no one's nape is that far
// back). Q: one part of a level of detail, P: its points in the neck's frame (mixLod). A flag a vertex.
// (spot: point v of P to a tenth of a millimetre as one number, to find the same point twice; P is within 1.6 m of the neck)
const spot = (P, v) => (Math.round(P[v * 3] * 1e4) + 16384) * 1073741824 + (Math.round(P[v * 3 + 1] * 1e4) + 16384) * 32768 + Math.round(P[v * 3 + 2] * 1e4) + 16384;
function hangingHair(Q, P) {
  const n = Q.n, up = Int32Array.from({ length: n }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const back = (v) => P[v * 3 + 2] < -0.06, at = new Map();
  for (let v = 0; v < n; v++) if (back(v)) {   // (one point on both sides of a uv seam)
    const k = spot(P, v), w = at.get(k);
    if (w === undefined) at.set(k, v); else up[find(v)] = find(w);
  }
  for (let t = 0; t < Q.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = Q.idx[t + e], b = Q.idx[t + (e + 1) % 3]; if (back(a) && back(b)) up[find(a)] = find(b); }
  // (and that reaches up past the cut: a panel all below it, such as the skin f24's head brings for its open back, is
  // no one's hair)
  const hangs = new Set(), out = new Uint8Array(n), tall = new Set();
  for (let v = 0; v < n; v++) if (back(v) && P[v * 3 + 1] > CUT) tall.add(find(v));
  for (let v = 0; v < n; v++) if (P[v * 3 + 1] < CUT && P[v * 3 + 2] < -0.075 && tall.has(find(v))) hangs.add(find(v));
  if (hangs.size) for (let v = 0; v < n; v++) if (back(v) && hangs.has(find(v))) out[v] = 1;
  return out;
}
// A head mesh's own locks and strands (Rocketbox models long hair onto the head): its uv islands other than the skin's
// (the island with most of the neck just under the cut) that are joined to that skin (a necklace's beads are pieces of
// their own, and stay). Q, P as hangingHair. Gives lock (a flag a vertex), isl (each vertex's uv island) and skin (the
// skin's island, or -1).
function headHair(Q, P) {
  const n = Q.n, uu = Int32Array.from({ length: n }, (_, i) => i), gu = uu.slice(), at = new Map();
  const find = (up, i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < Q.idx.length; t += 3) for (let e = 0; e < 2; e++) {
    const a = Q.idx[t + e], b = Q.idx[t + e + 1]; uu[find(uu, a)] = find(uu, b); gu[find(gu, a)] = find(gu, b);
  }
  for (let v = 0; v < n; v++) {
    const k = spot(P, v), w = at.get(k);
    if (w === undefined) at.set(k, v); else gu[find(gu, v)] = find(gu, w);
  }
  const ring = new Map(); let skin = -1, most = 0;
  for (let v = 0; v < n; v++) if (P[v * 3 + 1] > -0.02 && P[v * 3 + 1] < CUT && Math.hypot(P[v * 3], P[v * 3 + 2]) < 0.07) {
    const r = find(uu, v), c = (ring.get(r) || 0) + 1; ring.set(r, c); if (c > most) { most = c; skin = r; }
  }
  const lock = new Uint8Array(n), isl = Int32Array.from({ length: n }, (_, v) => find(uu, v));
  let g = -1; for (let v = 0; v < n && g < 0 && skin >= 0; v++) if (isl[v] === skin) g = find(gu, v);
  if (g >= 0) for (let v = 0; v < n; v++) if (isl[v] !== skin && find(gu, v) === g) lock[v] = 1;
  return { lock, isl, skin };
}
// How much of the upper back shows a hole from behind: rays forward through it (4 cm either side of the spine, from 10
// cm under the neck bone up to 4 cm over it, where the face's neck is still half faded) that meet nothing drawn facing
// back (faces facing forward are culled) among the clothes (body, PO: its points in the neck's frame) and the head
// mesh's triangles (own, PB) in tris. (A nape with no skin of its own under a ponytail is open just under the face's.)
function backHoles(body, PO, own, PB, tris, fr) {
  const T = [], f2 = fr.m[2];
  const take = (P, N, a, b, c) => {
    const xs = [P[a * 3], P[b * 3], P[c * 3]], ys = [P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]];
    if (Math.max(...ys) < -0.105 || Math.min(...ys) > 0.045 || Math.max(...xs) < -0.045 || Math.min(...xs) > 0.045) return;
    let nz = 0; for (const v of [a, b, c]) nz += N[v * 3] * f2[0] + N[v * 3 + 1] * f2[1] + N[v * 3 + 2] * f2[2];
    if (nz < 0) T.push(xs[0], ys[0], xs[1], ys[1], xs[2], ys[2]);
  };
  for (let t = 0; t < body.idx.length; t += 3) take(PO, body.nrm, body.idx[t], body.idx[t + 1], body.idx[t + 2]);
  for (let t = 0; t < tris.length; t += 3) take(PB, own.nrm, tris[t], tris[t + 1], tris[t + 2]);
  let open = 0;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 15; j++) {
    const x = -0.04 + i * 0.01, y = -0.1 + j * 0.01; let hit = false;
    for (let t = 0; t < T.length && !hit; t += 6) {
      const ax = T[t], ay = T[t + 1], bx = T[t + 2], by = T[t + 3], cx = T[t + 4], cy = T[t + 5], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      hit = l1 >= 0 && l2 >= 0 && l1 + l2 <= 1;
    }
    if (!hit) open++;
  }
  return open;
}
// The body's own head mesh that goes on under the face's (up to the top of its fade; h: each point's height over the
// cut), less its hair under the cut, so the face's is the only hair there: what hangs down the back, the locks modelled
// onto the head (headHair), and what that leaves of a piece it took some of, unless that is its uv island's biggest
// piece (some long hair is partly in the skin's island: strands of it were left at the sides of the neck). Some clothes
// are left open where long hair hung over them (what the hair hid was cut away): if taking the hair opens a hole in the
// back (bare; or as given), all of it stays, as on its owner. skin: a flag a vertex, the skin's island but not hanging
// hair (where OWN_GLSL lifts a hairline); hair: a flag a vertex, its hair (what stays of it takes the face's hair colour
// and fades out at its edges, mixLod).
function ownKeep(body, PO, own, PB, h, fr, bare = null) {
  const n = own.n, hg = hangingHair(own, PB), { lock, isl, skin } = headHair(own, PB), J = own.idx, all = [], cut = [], keep = [];
  const off = (v) => hg[v] || (lock[v] && h[v] < 0);
  for (let t = 0; t < J.length; t += 3) if (Math.min(h[J[t]], h[J[t + 1]], h[J[t + 2]]) < FADE + 0.005) {
    all.push(J[t], J[t + 1], J[t + 2]); if (!(off(J[t]) || off(J[t + 1]) || off(J[t + 2]))) cut.push(J[t], J[t + 1], J[t + 2]);
  }
  const pieces = (L) => {
    const up = Int32Array.from({ length: n }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < L.length; t += 3) { up[find(L[t])] = find(L[t + 1]); up[find(L[t + 1])] = find(L[t + 2]); }
    return find;
  };
  const pa = pieces(all), pc = pieces(cut), lost = new Map(), size = new Map(), big = new Map();
  for (let t = 0; t < all.length; t += 3) { const c = pa(all[t]); lost.set(c, (lost.get(c) || 0) + 1); }
  for (let t = 0; t < cut.length; t += 3) { const p = pc(cut[t]); size.set(p, (size.get(p) || 0) + 1); lost.set(pa(p), lost.get(pa(p)) - 1); }
  for (const [p, c] of size) { const b = big.get(isl[p]); if (b === undefined || c > size.get(b)) big.set(isl[p], p); }
  for (let t = 0; t < cut.length; t += 3) { const p = pc(cut[t]); if (big.get(isl[p]) === p || !lost.get(pa(p))) keep.push(cut[t], cut[t + 1], cut[t + 2]); }
  if (bare === null) bare = keep.length < all.length && backHoles(body, PO, own, PB, keep, fr) >= backHoles(body, PO, own, PB, all, fr) + 4;
  return { keep: bare ? all : keep, bare, skin: Uint8Array.from(isl, (r, v) => r === skin && !hg[v]), hair: Uint8Array.from(hg, (g, v) => g | lock[v]) };
}
// the neck's frame of a bind pose: from the neck bone, up toward the head bone (y), across (x; z forward)
function neckFrame(B) {
  const nk = B.WP[B.ix.neck], ax = B.WP[B.ix.head].clone().sub(nk).normalize(), e1 = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize();
  return { o: nk.toArray(), m: [e1.toArray(), ax.toArray(), new THREE.Vector3().crossVectors(e1, ax).toArray()] };
}
// a part's points in that frame
function toNeck(Q, fr) {
  const o = new Float32Array(Q.n * 3);
  for (let v = 0; v < Q.n; v++) {
    const dx = Q.pos[v * 3] - fr.o[0], dy = Q.pos[v * 3 + 1] - fr.o[1], dz = Q.pos[v * 3 + 2] - fr.o[2];
    for (let k = 0; k < 3; k++) o[v * 3 + k] = dx * fr.m[k][0] + dy * fr.m[k][1] + dz * fr.m[k][2];
  }
  return o;
}
// Clothes up round the head (a collar stops by the jaw): a hood up. Under it its wearer's head mesh is only a face, with
// no top or back, so that face goes on no one else's clothes either (outfitFor, prepareLook, the crowd). B: a person, as
// loaded (its nearest two levels of detail, a ms or two).
export function hooded(B) {
  if (B.hoodUp === undefined) {
    const fr = neckFrame(B); B.hoodUp = false;
    for (const L of B.lods.slice(0, 2)) { const body = partOf(L, 'body'), P = toNeck(body, fr); let up = 0; for (let v = 0; v < body.n; v++) if (P[v * 3 + 1] > 0.18) up++; B.hoodUp ||= up >= 10; }
    if (B.hoodUp) HOODED.add(B.id);
  }
  return B.hoodUp;
}
// Clothes no other face goes on cleanly (the crowd leaves them out; the menu still has them, as worn they look as they
// did): a hood up (the face's hair and head come through it), or a back left open under long hair (ownKeep: that hair
// has to stay, on someone else's head). B: the outfit's person (its nearest two levels of detail, one at a time with a
// pause between). Promises { hood, bare, why: a reason, or null }.
export function misfit(B) {
  return B.fit || (B.fit = (async () => {
    const fr = neckFrame(B), f = { hood: hooded(B), bare: false };
    for (const L of B.lods.slice(0, 2)) {
      await idle(B.id); const t0 = performance.now();
      const body = partOf(L, 'body'), PO = toNeck(body, fr); step(t0); await idle(B.id); const t1 = performance.now();
      const own = partOf(L, 'head'), PB = toNeck(own, fr);
      f.bare ||= ownKeep(body, PO, own, PB, PB.filter((_, i) => i % 3 === 1).map(y => y - CUT), fr).bare;
      step(t1);
    }
    f.why = f.hood ? 'a hood up' : f.bare ? 'open under long hair' : null;
    return f;
  })());
}
// The body's own hair that stays on a mix (its back is open under it, or a strand at the side of the neck): solid
// pieces of the head mesh, which ended in the hard outline of their polygons. How far each of its points (own: the
// part as kept, hair: a flag a point, PB, hb: the head's points in the neck's frame and their height over the cut, by
// own.from) fades out: over 1.2 cm in from its open edges below the cut (along the hair; a uv seam is no edge). 0 for
// the rest.
function keptHair(own, hair, PB, hb) {
  const n = own.n, out = new Float32Array(n); if (!hair.some(Boolean)) return out;
  const id = new Map(), at = Int32Array.from(own.from, (s) => { const k = spot(PB, s); let i = id.get(k); if (i === undefined) id.set(k, i = id.size); return i; });
  const P = new Float32Array(id.size * 3); own.from.forEach((s, v) => P.set(PB.subarray(s * 3, s * 3 + 3), at[v] * 3));
  // edges of the kept triangles by point (so both sides of a seam are one), how many triangles have each
  const E = new Map(), key = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a, J = own.idx;
  for (let t = 0; t < J.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(at[J[t + e]], at[J[t + (e + 1) % 3]]); E.set(k, (E.get(k) || 0) + 1); }
  const isHair = new Uint8Array(id.size); for (let v = 0; v < n; v++) if (hair[v]) isHair[at[v]] = 1;
  const nb = Array.from({ length: id.size }, () => []), dist = new Float32Array(id.size).fill(Infinity), q = [];
  for (const [k, c] of E) {
    const a = Math.floor(k / 1048576), b = k % 1048576; if (!isHair[a] || !isHair[b]) continue;
    const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    nb[a].push(b, l); nb[b].push(a, l);
    if (c === 1) { dist[a] = dist[b] = 0; q.push(a, b); }
  }
  // (out from the edges along the hair, nearest first: a small Dijkstra, the edges are few)
  const EDGE = 0.012, seen = new Uint8Array(id.size);
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i;
    const a = q[bi]; q[bi] = q[q.length - 1]; q.pop(); if (seen[a]) continue; seen[a] = 1; if (dist[a] > EDGE) continue;
    for (let i = 0; i < nb[a].length; i += 2) { const b = nb[a][i], d = dist[a] + nb[a][i + 1]; if (d < dist[b]) { dist[b] = d; q.push(b); } }
  }
  // (its top, where the mix cuts it, stays: the back of the neck may be open under it, as under f08's and f05's long
  // hair, and the face's neck fades in over it there)
  for (let v = 0; v < n; v++) if (hair[v] && hb[own.from[v]] < 0) out[v] = 1 - sstep(0, EDGE, dist[at[v]]);
  return out;
}
// One level of detail of a mix: the body's clothes, the face's head and hair, joined at a cut round the neck 3 cm up it
// from the neck bone (between the collarbones and the jaw), or 1.2 cm above the face's own neck edge where that is
// higher (a high collar). Above the cut is the face's head, fading in over its first 2.2 cm (alpha to coverage,
// mixMaterials); below it the body's own neck and chest (its own head mesh), so a low neckline shows the body's own skin,
// as its arms do. The body's neck goes on to the top of that fade, and from 3 cm under the cut it takes the shape of the
// face's, a little inside it (fr: the neck's frame), so where the face's fades in only the colour changes. neckH: height above the cut (the face's: its fade, and the collar shade it lifts) or depth below it
// (the body's, which takes the face's neck colour near the cut).
const CUT = 0.03, FADE = 0.022;
// (in three steps with pauses between, as the crowd puts mixes together while you play)
async function mixLod(LF, LB, li, fr, bare, k) {
  let t0 = performance.now();
  const body = partOf(LB, 'body'); t0 = await pause(t0, k); const hair = partOf(LF, 'hair'); t0 = await pause(t0, k); const own0 = partOf(LB, 'head'); t0 = await pause(t0, k); const head0 = partOf(LF, 'head'); t0 = await pause(t0, k);
  const PF = toNeck(head0, fr), PB = toNeck(own0, fr);
  const E = neckEdge({ ...head0, pos: PF }, li ? 8 : 20, [0, 0]), cut = E ? E.ring(0.012, CUT) : () => CUT, edge = E ? E.ring(0) : () => -1; t0 = await pause(t0, k);
  const hf = Float32Array.from({ length: head0.n }, (_, v) => PF[v * 3 + 1] - cut(PF[v * 3], PF[v * 3 + 2]));
  const hb = Float32Array.from({ length: own0.n }, (_, v) => PB[v * 3 + 1] - cut(PB[v * 3], PB[v * 3 + 2]));
  // (hair that hangs below the cut: the face's all goes on)
  const top = [], hang = [], I = head0.idx, hgF = hangingHair(head0, PF);
  for (let t = 0; t < I.length; t += 3) {
    if (Math.max(hf[I[t]], hf[I[t + 1]], hf[I[t + 2]]) > -0.003) top.push(I[t], I[t + 1], I[t + 2]);
    else if (hgF[I[t]] & hgF[I[t + 1]] & hgF[I[t + 2]]) hang.push(I[t], I[t + 1], I[t + 2]);
  }
  t0 = await pause(t0, k);
  const { keep, skin, hair: hairB } = ownKeep(body, toNeck(body, fr), own0, PB, hb, fr, bare);
  t0 = await pause(t0, k);
  const surf = neckSurface(PF, top, head0.nrm), TOP = FADE + 0.003; t0 = await pause(t0, k);
  const head = partOf({ ...head0, groups: [{ mat: 'head', start: 0, count: top.length + hang.length }], idx: Uint32Array.from(top.concat(hang)) }, 'head');
  const own = partOf({ ...own0, groups: [{ mat: 'own', start: 0, count: keep.length }], idx: Uint32Array.from(keep) }, 'own');
  t0 = await pause(t0, k);
  // the body's neck onto the face's, just inside it (out from the axis to the face's surface; below the cut, the
  // surface at the cut), and never past where the face's is opaque (a point on its jaw would make a triangle across
  // the hollow under the chin)
  for (let v = 0; v < own.n; v++) {
    const s = own.from[v], h = hb[s]; if (h < -0.03) continue;
    const a = PB[s * 3], z = PB[s * 3 + 2], r = Math.hypot(a, z); if (r < 1e-4) continue;
    const yc = PB[s * 3 + 1] - h, y = Math.min(PB[s * 3 + 1], yc + TOP);
    const ca = a / r, cz = z / r, hit = surf(Math.max(y, yc), ca, cz, r); if (!hit) continue;
    const w = sstep(-0.03, 0, h), R = r + w * (hit.r - 0.0015 - 0.1 * clamp(h, 0, TOP) - r);
    for (let k = 0; k < 3; k++) own.pos[v * 3 + k] = fr.o[k] + fr.m[0][k] * ca * R + fr.m[1][k] * y + fr.m[2][k] * cz * R;
    const n = [0, 1, 2].map(k => own.nrm[v * 3 + k] + w * (hit.n[k] - own.nrm[v * 3 + k])), l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) own.nrm[v * 3 + k] = Math.round(n[k] / l * 127);
  }
  t0 = await pause(t0, k);
  const nhF = Float32Array.from(head.from, s => hgF[s] ? 1 : hf[s]), nhB = Float32Array.from(own.from, s => Math.max(0, -hb[s]));
  // (the body's: which of it is skin, so only that takes the face's neck colour where it is far darker, OWN_GLSL; and
  // which is its own hair that stays, as minus how far it has faded out, from -0.001 to -1: keptHair)
  const fadeB = keptHair(own, own.from.map(s => hairB[s]), PB, hb);
  const nlB = Float32Array.from(own.from, (s, v) => hairB[s] ? -0.001 - 0.999 * fadeB[v] : skin[s]);
  t0 = await pause(t0, k);
  // how much an old collar's shade is lifted: fully within 1.5 cm of the face's own neck edge, none past 4.5 cm (hair, none)
  const nlF = Float32Array.from(head.from, s => hgF[s] ? 0 : clamp((0.045 - (PF[s * 3 + 1] - edge(PF[s * 3], PF[s * 3 + 2]))) / 0.03, 0, 1));
  t0 = await pause(t0, k);
  const n = body.n + head.n + own.n + hair.n;
  const L = { n, pos: new Float32Array(n * 3), nrm: new Int8Array(n * 3), uv: new Float32Array(n * 2), si: new Uint8Array(n * 4), sw: new Uint8Array(n * 4), nh: new Float32Array(n).fill(1), nl: new Float32Array(n), idx: new Uint32Array(body.idx.length + head.idx.length + own.idx.length + hair.idx.length), groups: [] };
  let vo = 0, io = 0;
  const put = (Q, mat, h, l) => {
    if (!Q.idx.length) return;
    L.pos.set(Q.pos, vo * 3); L.nrm.set(Q.nrm, vo * 3); L.uv.set(Q.uv, vo * 2); L.si.set(Q.si, vo * 4); L.sw.set(Q.sw, vo * 4); if (h) L.nh.set(h, vo); if (l) L.nl.set(l, vo);
    for (let i = 0; i < Q.idx.length; i++) L.idx[io + i] = Q.idx[i] + vo;
    L.groups.push({ mat, start: io, count: Q.idx.length });
    vo += Q.n; io += Q.idx.length;
  };
  put(body, 'body'); put(own, 'own', nhB, nlB); put(head, 'head', nhF, nlF); put(hair, 'hair');
  // where the two necks meet (for their colours): the face's first 3 cm, the body's last 2.5 cm
  L.seamF = []; L.seamB = [];
  for (let v = 0; v < head.n; v++) if (nhF[v] >= 0 && nhF[v] < 0.03) L.seamF.push(head.uv[v * 2], head.uv[v * 2 + 1], nlF[v]);
  for (let v = 0; v < own.n; v++) { const h = hb[own.from[v]]; if (h > -0.025 && h <= 0.005) L.seamB.push(own.uv[v * 2], own.uv[v * 2 + 1]); }
  step(t0);
  return L;
}
// [the body's own neck colour, the face's] at the seam (medians of the skin-hued texels there), or null
function seamColours(L, rf, rb, clean) {
  if (!L.seamF || L.seamF.length < 24 || L.seamB.length < 16) return null;
  const at = (r, u, v, out, o) => { const W = r.W, i = (Math.min(W - 1, Math.max(0, Math.floor((1 - v) * W))) * W + Math.min(W - 1, Math.max(0, Math.floor(u * W)))) * 3; toLab(r.rgb[i], r.rgb[i + 1], r.rgb[i + 2], out, o); };
  const col = (r, S, k, lift) => {
    const c = [[], [], []], t = new Float32Array(3);
    for (let i = 0; i < S.length; i += k) {
      at(r, S[i], S[i + 1], t, 0); if (!skinish(t, 0)) continue;
      if (lift && clean) { const w = S[i + 2] * Math.min(0.8, Math.max(0, (clean[0] - t[0] - 3) / 8)); for (let j = 0; j < 3; j++) t[j] += w * (clean[j] - t[j]); }
      for (let j = 0; j < 3; j++) c[j].push(t[j]);
    }
    return c[0].length >= 6 ? c.map(median) : null;
  };
  const f = col(rf, L.seamF, 3, true), b = col(rb, L.seamB, 2, false);
  return f && b ? [b, f] : null;
}
// the colour (Lab, a median) of the body's own hair that stays on a mix, from its texels (rb: its refsOf), or null
function keptColour(L, rb) {
  const g = L.groups.find(x => x.mat === 'own'); if (!g) return null;
  const c = [[], [], []], t = new Float32Array(3), seen = new Set(), W = rb.W;
  for (let i = g.start; i < g.start + g.count; i++) {
    const v = L.idx[i]; if (seen.has(v) || !(L.nl[v] < -0.0005)) continue; seen.add(v);
    const o = (Math.min(W - 1, Math.max(0, Math.floor((1 - L.uv[v * 2 + 1]) * W))) * W + Math.min(W - 1, Math.max(0, Math.floor(L.uv[v * 2] * W)))) * 3;
    toLab(rb.rgb[o], rb.rgb[o + 1], rb.rgb[o + 2], t, 0); for (let k = 0; k < 3; k++) c[k].push(t[k]);
  }
  return c[0].length >= 6 ? c.map(median) : null;
}
// (a level of detail at a time, with pauses between: the crowd puts mixes together while you play)
async function mixData(F, B, rf, rb) {
  const ix = IX, face = (i) => FACE_BONE.test(ix.bones[i]), fr = neckFrame(B), k = F.id + '~' + B.id;
  // (whether the body keeps its own hair is settled once for all three levels, so it does not come and go with distance)
  const { bare } = await misfit(B);
  await idle(k); const l0 = await mixLod(F.lods[0], B.lods[0], 0, fr, bare, k);
  await idle(k); const l1 = await mixLod(F.lods[1], B.lods[1], 1, fr, bare, k);
  await idle(k); const lods = [l0, l1, F.lods[2] === F.lods[1] && B.lods[2] === B.lods[1] ? l1 : await mixLod(F.lods[2], B.lods[2], 2, fr, bare, k)];
  await idle(k); const t0 = performance.now();
  const T = B.T.map((t, i) => (face(i) ? F.T[i] : t).clone()), Q = B.Q.map((q, i) => (face(i) ? F.Q[i] : q).clone());
  const d = rigData(ix, { id: k, face: F.id, outfit: B.id, mix: true, meta: F.meta, sex: B.sex, nb: B.nb, parent: B.parent, T, Q, lods });
  d.skinRef = rb.skin; d.skinShift = rf.skin.map((x, k) => x - rb.skin[k]); d.clean = rf.neck && rf.neck.clean;
  // the body's own neck takes the face's neck colour where the two meet (the face's as the head shader leaves it)
  const seam = seamColours(lods[0], rf, rb, d.clean), nr = seam || (rf.neck && rb.neck ? [rb.neck.clean, rf.neck.clean] : [rb.skin, rf.skin]);
  d.neckRef = nr[0]; d.neckShift = nr[1].map((x, k) => x - nr[0][k]);
  // the body's own hair that stays (keptHair) takes the face's hair colour: its own is the median of its texels
  d.hairRef = keptColour(lods[0], rb); d.hairTo = rf.hair;
  // geometry made when first worn: the player's sharp one, or the atlas levels for someone else
  const built = d.built = {};
  d.geo = {
    get hi() { return built.hi || (built.hi = makeGeo(lods[0], false)); },
    get a0() { return built.a0 || (built.a0 = makeGeo(lods[0], true, true)); },
    get a1() { return built.a1 || (built.a1 = makeGeo(lods[1], true, true)); },
    get a2() { return lods[2] === lods[1] ? this.a1 : built.a2 || (built.a2 = makeGeo(lods[2], true, true)); },
  };
  d.mats = (hi) => mixMaterials(d, hi);
  step(t0);
  return d;
}
// GLSL: CIE Lab from and to linear sRGB (D65)
const LAB_GLSL = `
vec3 linToLab(vec3 c) {
  vec3 t = vec3(dot(vec3(0.4124564, 0.3575761, 0.1804375), c), dot(vec3(0.2126729, 0.7151522, 0.0721750), c), dot(vec3(0.0193339, 0.1191920, 0.9503041), c)) / vec3(0.95047, 1.0, 1.08883);
  vec3 f = mix(t / 0.1284185 + 0.1379310, pow(max(t, vec3(1e-7)), vec3(1.0 / 3.0)), step(vec3(0.008856), t));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 labToLin(vec3 L) {
  float fy = (L.x + 16.0) / 116.0; vec3 f = vec3(fy + L.y / 500.0, fy, fy - L.z / 200.0);
  vec3 t = mix(0.1284185 * (f - 0.1379310), f * f * f, step(vec3(0.2068966), f)) * vec3(0.95047, 1.0, 1.08883);
  return max(vec3(dot(vec3(3.2404542, -1.5371385, -0.4985314), t), dot(vec3(-0.9692660, 1.8760108, 0.0415560), t), dot(vec3(0.0556434, -0.2040259, 1.0572252), t)), vec3(0.0));
}
`;
// How much a texel is the body's skin, to move (ref: the body's own face colour, Lab): skin hues near ref (clothes in
// skin hues barely move). A dark skin's creases and shading go far darker than its face's median, so for one the
// lightness floor follows ref down and lightness counts half in the distance (else its hands keep dark blotches).
const SKIN_GLSL = `
float skinW(vec3 lab, vec3 ref) {
  float ch = length(lab.yz), hue = degrees(atan(lab.z, lab.y)), lo = min(22.0, ref.x - 16.0), dk = 1.0 - smoothstep(26.0, 38.0, ref.x);
  float m = smoothstep(lo, lo + 6.0, lab.x) * (1.0 - smoothstep(87.0, 93.0, lab.x)) * smoothstep(16.0, 24.0, hue) * (1.0 - smoothstep(71.0, 79.0, hue))
    * smoothstep(8.0 - 4.0 * dk, 12.0 - 4.0 * dk, ch) * (1.0 - smoothstep(42.0, 48.0, ch));
  vec3 d = lab - ref; d.x *= 1.0 - 0.5 * dk;
  return clamp(1.4 - length(d) / 18.0, 0.0, 1.0) * m;
}
`;
// the body's skin to the face's colour: skin texels move by the difference
function skinShift(u) {
  return (shader) => {
    noSelfShadow(shader); Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkinRef;\nuniform vec3 uSkinShift;' + LAB_GLSL + SKIN_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 lab = linToLab(diffuseColor.rgb);
    float w = skinW(lab, uSkinRef);
    if (w > 0.0) diffuseColor.rgb = labToLin(lab + w * uSkinShift);
  }`);
  };
}
// the body's own neck and chest: as its arms, but near the cut (fading by 5 cm below it) from its own neck colour to
// the face's (vNeckH: how far below the cut; 1 on the rest of the body, where this is skinShift). Within 1.5-3 cm of the
// cut, texels of its skin (vNeckL > 0; not its hair, mixLod) far darker than the face's neck (a hairline painted low on
// the body's nape, which would show as a dark fringe under someone else's short hair) take the face's neck colour. Its
// own hair that stays (vNeckL < 0, keptHair) takes the face's hair colour (uHairRef: its own, Lab; uHairTo: the face's;
// lightness scaled, hue moved) and fades out at its edges as the face's neck fades in (alpha to coverage, or a dither:
// uOwnDither).
const OWN_UNI = '\nuniform vec3 uSkinRef;\nuniform vec3 uSkinShift;\nuniform vec3 uNeckRef;\nuniform vec3 uNeckShift;\nuniform vec3 uHairRef;\nuniform vec3 uHairTo;\nuniform float uOwnDither;';
const OWN_GLSL = `
  {
    float k = smoothstep(0.0, 0.05, vNeckH), hr = clamp(-vNeckL * 1000.0, 0.0, 1.0);
    vec3 ref = mix(uNeckRef, uSkinRef, k), shift = mix(uNeckShift, uSkinShift, k);
    vec3 lab = linToLab(diffuseColor.rgb);
    float w = skinW(lab, ref) * (1.0 - hr);
    if (w > 0.0) diffuseColor.rgb = labToLin(lab + w * shift);
    vec3 nk = uNeckRef + uNeckShift;
    float hw = max(vNeckL, 0.0) * (1.0 - smoothstep(0.015, 0.03, vNeckH)) * clamp((nk.x - lab.x - 8.0) / 10.0, 0.0, 1.0) * (1.0 - w);
    if (hw > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, labToLin(nk), hw);
    if (hr > 0.0) {
      vec3 to = vec3(uHairTo.x + (lab.x - uHairRef.x) * clamp(uHairTo.x / max(uHairRef.x, 8.0), 0.6, 1.6), lab.yz + uHairTo.yz - uHairRef.yz);
      diffuseColor.rgb = mix(diffuseColor.rgb, labToLin(vec3(clamp(to.x, 2.0, 96.0), to.yz)), hr);
      float a = 1.0 - clamp((-vNeckL - 0.001) / 0.999, 0.0, 1.0);
      if (uOwnDither > 0.5) {
        vec2 p = floor(gl_FragCoord.xy), q = floor(p * 0.5);
        if (a < fract(q.x * 0.5 + q.y * q.y * 0.75) * 0.25 + fract(p.x * 0.5 + p.y * p.y * 0.75) + 0.03125) discard;
      } else diffuseColor.a *= a;
    }
  }`;
function ownShift(u) {
  return (shader) => {
    noSelfShadow(shader); Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float neckH;\nattribute float neckL;\nvarying float vNeckH;\nvarying float vNeckL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vNeckH = neckH; vNeckL = neckL;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNeckH;\nvarying float vNeckL;' + OWN_UNI + LAB_GLSL + SKIN_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>' + OWN_GLSL);
  };
}
// an old collar's shade on the face's neck (near its own neck edge, neckL): texels well darker than the clean neck skin
// lift toward it; and the neck fades in over its first 2.2 cm above the cut (neckH), by alpha to coverage or, without
// antialiasing, an ordered dither (uDither) rather than one hard line
const LIFT_UNI = '\nuniform vec3 uClean;\nuniform vec3 uCleanLin;\nuniform float uDither;';
const LIFT_GLSL = `
  {
    if (vNeckL > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, uCleanLin, vNeckL * clamp((uClean.x - linToLab(diffuseColor.rgb).x - 3.0) / 8.0, 0.0, 0.8));
    float a = smoothstep(0.0, ${FADE}, vNeckH);
    if (uDither > 0.5) {
      vec2 p = floor(gl_FragCoord.xy), q = floor(p * 0.5);
      float t = fract(q.x * 0.5 + q.y * q.y * 0.75) * 0.25 + fract(p.x * 0.5 + p.y * p.y * 0.75) + 0.03125;
      if (a < t) discard;
    } else diffuseColor.a *= a;
  }`;
function neckLift(u) {
  return (shader) => {
    noSelfShadow(shader); Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float neckH;\nattribute float neckL;\nvarying float vNeckH;\nvarying float vNeckL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vNeckH = neckH; vNeckL = neckL;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNeckH;\nvarying float vNeckL;' + LIFT_UNI + LAB_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>' + LIFT_GLSL);
  };
}
// the same moves for one material over a whole mix (the crowd's walkers, crowd.js): GLSL (the moves need vNeckH, vNeckL
// and diffuseColor; lab: the Lab helpers and skinW) and uniforms
export const MIX_GLSL = { lab: LAB_GLSL + SKIN_GLSL, ownUni: OWN_UNI, own: OWN_GLSL, liftUni: LIFT_UNI, lift: LIFT_GLSL };
export function mixUniforms(d) {
  const v = (a) => ({ value: new THREE.Vector3(...a) });
  // (no clean neck colour found: nothing is lifted, the neck still fades in)
  // (no hair colour for the body's own or for the face's: its own stays as it is)
  const hr = d.hairRef && d.hairTo ? d.hairRef : [50, 0, 0], ht = d.hairRef && d.hairTo ? d.hairTo : hr;
  return { uSkinRef: v(d.skinRef), uSkinShift: v(d.skinShift), uNeckRef: v(d.neckRef), uNeckShift: v(d.neckShift),
    uHairRef: v(hr), uHairTo: v(ht), uOwnDither: { value: QUALITY.aa ? 0 : 1 },
    uClean: v(d.clean || [-100, 0, 0]), uCleanLin: v(d.clean ? labToLin(d.clean) : [0, 0, 0]), uDither: { value: QUALITY.aa ? 0 : 1 } };
}
function mixMaterials(d, hi) {
  const k = (hi ? 'mh:' : 'ma:') + d.id; let m = MATS.get(k); if (m) return m;
  const u = mixUniforms(d), su = { uSkinRef: u.uSkinRef, uSkinShift: u.uSkinShift };
  const ou = { ...su, uNeckRef: u.uNeckRef, uNeckShift: u.uNeckShift, uHairRef: u.uHairRef, uHairTo: u.uHairTo, uOwnDither: u.uOwnDither };
  const nu = { uClean: u.uClean, uCleanLin: u.uCleanLin, uDither: u.uDither };
  const skinned = (o) => fogify(new THREE.MeshStandardMaterial(o), skinShift(su));
  const owned = (o) => fogify(new THREE.MeshStandardMaterial(o), ownShift(ou));
  const necked = (o) => fogify(new THREE.MeshStandardMaterial(o), neckLift(nu));
  let body, head, own;
  if (hi) {
    const ub = base() + d.outfit, uh = base() + d.face;
    body = skinned({ map: tex(ub + '_b.webp'), normalMap: tex(ub + '_bn.webp', false), roughness: 0.82, metalness: 0 });
    head = necked({ map: tex(uh + '_h.webp'), normalMap: tex(uh + '_hn.webp', false), roughness: 0.58, metalness: 0 });
    own = owned({ map: tex(ub + '_h.webp'), normalMap: tex(ub + '_hn.webp', false), roughness: 0.58, metalness: 0 });
    m = [body, head, hiHair(d.face), own];
  } else {
    body = skinned({ map: crowdTexture(d.outfit), roughness: 0.75, metalness: 0 });
    head = necked({ map: crowdTexture(d.face), roughness: 0.75, metalness: 0 });
    own = owned({ map: crowdTexture(d.outfit), roughness: 0.75, metalness: 0 });
    m = [body, atlasMaterials(d.face)[1], head, own];
  }
  own.polygonOffset = true; own.polygonOffsetFactor = 1; own.polygonOffsetUnits = 2;
  head.alphaToCoverage = own.alphaToCoverage = QUALITY.aa;
  body.userData.mine = head.userData.mine = own.userData.mine = true;
  m.forEach(x => x.userData.shared = true); MATS.set(k, m); return m;
}
// a face in someone else's clothes, ready to show (as preparePerson)
export function prepareMix(face, body, hi = false) {
  return loadMix(face, body).then((d) => Promise.all(mixMaterials(d, hi).flatMap(x => [x.map, x.normalMap]).filter(Boolean).map(t => TEXP.get(t.userData.url))));
}
// whoever a look shows, ready to show
export function prepareLook(look, hi = false) {
  // (a face only a face, under a hood, in its own clothes: outfitFor knows that once it is loaded)
  return peopleIndex().then((ix) => { const w = personFor(look, ix); return w.body ? loadAvatar(w.id).then(F => hooded(F) ? preparePerson(w.id, hi) : prepareMix(w.id, w.body, hi)) : preparePerson(w.id, hi); });
}

// ------------------------------------------------------------------------------------------------ picking a person
// An avatar for any look: the chosen one (look.av), else one that matches an older look's body type and skin tone (never
// a merch person: its face is someone else's, who is in the running already). A merch person's tone is its face's.
const TONE = { f03: 1, f11: 1, f22: 1, f23: 1, f24: 1, f25: 1, f26: 1, f27: 1, m09: 1, m10: 1, m17: 1, m22: 1, m23: 1, m24: 1, m25: 1, m26: 1, m27: 1, f21: 2, m04: 2, m12: 2, m18: 2 };
export function avatarFor(look, ix = IX) {
  if (look && typeof look.av === 'string' && (!ix || ix.byId.has(look.av))) return look.av;
  const sex = look && look.body === 0 ? 'f' : 'm';
  const tone = look ? ([4, 5].includes(look.skin) ? 2 : [3, 7, 2].includes(look.skin) ? 1 : 0) : 0;
  const all = ix ? ix.avatars.filter(a => a.sex === sex && a.tags.includes('student') && !a.face).map(a => a.id) : [sex === 'f' ? 'f12' : 'm16'];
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
    const mats = d.mats ? d.mats(hi) : hi ? hiMaterials(d.id) : atlasMaterials(d.id);
    this.mesh = new THREE.SkinnedMesh(hi ? d.geo.hi : d.geo.a0, mats);
    if (hi) { this.mats = mats; HIRIGS.add(this); }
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
  // taken off (people.js Character.build): its sharp textures may go if no one else wears them (sweepHi)
  release() { if (HIRIGS.delete(this)) laterSweepHi(); }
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
    const H = this.H, hq = ch.hips.quaternion, cq = ch.chest.quaternion, fix = this.fix;   // (fix: bones held in a pose of their own, by bone, in the person's space: hands on the handlebars)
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
      else if (fix && fix[b]) { W[b].copy(fix[b]); bone.quaternion.copy(W[p]).invert().multiply(W[b]); }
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
  // a hand held up (the moment of a wave when it is highest, and back: a high five waits for you) and a cheer (src/play/people.js)
  for (const [id, clip, span] of [['up', '_wave', 0.7], ['cheer', '_cheer', 1.5]]) {
    const c = ix.clip.get(sex + clip); if (!c) continue; let hi = -1, at = c.dur / 2;
    for (let i = 2; i <= 22; i++) { sample(ix, c, c.dur * i / 24, out, R, 1, true); fk(); const y = Math.max(WP[d.ix.hand[0]].y, WP[d.ix.hand[1]].y); if (y > hi) { hi = y; at = c.dur * i / 24; } }
    const t0 = Math.max(0, Math.min(c.dur - span, at - span / 2)); plan.push({ id, c, fps: 8, n: id === 'up' ? 12 : 24, times: (j, n) => t0 + span * (1 - Math.cos(j / n * Math.PI * 2)) / 2 });
  }
  if (ride) plan.push({ id: 'ride', n: ride.n, fps: 1, data: ride.rows });
  let rows = 0;
  for (const p of plan) {
    if (p.data) { p.row = rows; rows += p.n; p.stride = 0; continue; }
    p.fps = p.fps || p.c.fps; p.n = p.times ? p.n : p.fps === p.c.fps ? p.c.n : Math.max(2, Math.round(p.c.dur * p.fps)); p.row = rows; rows += p.n; p.stride = p.c.stride * k; }
  const W = nb * 3, data = new Uint16Array(W * rows * 4), handAt = new Float32Array(rows * 3), feetAt = new Float32Array(rows * 6), H = THREE.DataUtils.toHalfFloat;
  for (const p of plan) for (let j = 0; j < p.n; j++) {
    if (p.data) { const o = (p.row + j) * W * 4, src = j * nb * 12; for (let k = 0; k < nb * 12; k++) data[o + k] = H(p.data[src + k]); continue; }
    sample(ix, p.c, p.times ? p.times(j, p.n) : j / p.fps, out, R, 1, true);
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
    // the middle of each sole (contact.js), about as far ahead of the ankle as when standing
    for (let i = 0; i < 2; i++) { const a = WP[d.ix.ft[i]], o = row * 6 + i * 3; feetAt[o] = a.x; feetAt[o + 1] = a.y - d.foot.drop; feetAt[o + 2] = a.z + d.foot.fwd; }
  }
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const clips = {}; for (const p of plan) clips[p.id] = { row: p.row, n: p.n, fps: p.fps, stride: p.stride };
  return (d.bake = { tex, clips, handAt, feetAt, side, rows, h: d.meta.h });
}
const _one = new THREE.Vector3(1, 1, 1);
// one still of a clip, as skin matrices (12 floats a bone, in the person's space): for people who never move out of a pose or
// two and are built into one mesh (src/commence). drop: how far the pelvis sinks (a seat lower than the clip's chair)
export function stillOf(d, clip, time, drop = 0) {
  const ix = IX, nb = d.nb, P = d.parent, k = d.ratio, nc = ix.core.length, out = new Float32Array(nc * 4), R = new Float32Array(3), M = new Float32Array(nb * 12);
  sample(ix, ix.clip.get(d.sex + '_' + clip), time, out, R, 1, true); const at = new Int16Array(nb).fill(-1), WQ = [], WP = []; ix.core.forEach((b, i) => at[b] = i);
  for (let b = 0; b < nb; b++) {
    const c = at[b] * 4, q = c >= 0 ? new THREE.Quaternion(out[c], out[c + 1], out[c + 2], out[c + 3]).normalize() : d.Q[b], p = P[b];
    WQ.push(p < 0 ? q.clone() : WQ[p].clone().multiply(q)); WP.push(p < 0 ? new THREE.Vector3(R[0] * k, R[1] * k - drop, R[2] * k) : d.T[b].clone().applyQuaternion(WQ[p]).add(WP[p]));
    const e = _m.compose(WP[b], WQ[b], _one).multiply(d.inv[b]).elements; for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) M[b * 12 + r * 4 + j] = e[j * 4 + r];
  }
  return M;
}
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
// The crowd's levels of detail of a mix, for one material: the outfit's atlas for u in 0..1 (body, its own neck), the
// face's for u in 1..2 (head, hair). Kept on the mix, which the crowd holds.
export function mixCrowdGeo(d, lod) {
  const c = d.cGeo || (d.cGeo = []);
  return c[lod] || (c[lod] = lod === 2 && d.lods[2] === d.lods[1] ? mixCrowdGeo(d, 1) : makeGeo(d.lods[lod], true, true, 1));
}
export const crowdTexture = (id) => tex(base() + id + (QUALITY.low ? '_s.webp' : '_c.webp'));
export { noSelfShadow, QUALITY as peopleQuality };
