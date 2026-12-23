// the four people the suit's bodies are shaped on, out of data/people into plain arrays: raw/<id>.*
import fs from 'node:fs'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; import * as THREE from 'three';
await MeshoptDecoder.ready; const D = new URL('../../../data/people/', import.meta.url);
const IX = JSON.parse(fs.readFileSync(new URL('people.json', D)));
function load(id) {
  const ab = fs.readFileSync(new URL(id + '.bin', D)), buf = ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.byteLength);
  const hl = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl;
  const chunk = (i) => new Uint8Array(buf, at + H.chunks[i].off, H.chunks[i].len), L = H.lods[0], vb = new Uint8Array(L.vc * L.stride), ib = new Uint8Array(L.ic * 4);
  MeshoptDecoder.decodeVertexBuffer(vb, L.vc, L.stride, chunk(L.vChunk)); MeshoptDecoder.decodeIndexBuffer(ib, L.ic, 4, chunk(L.iChunk));
  const dv = new DataView(vb.buffer), bb = H.bb, ext = [0, 1, 2].map(k => bb[1][k] - bb[0][k]), n = L.vc, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { const o = v * L.stride; for (let k = 0; k < 3; k++) { pos[v * 3 + k] = bb[0][k] + dv.getUint16(o + k * 2, true) / 65535 * ext[k]; nrm[v * 3 + k] = dv.getInt8(o + 8 + k) / 127; } uv[v * 2] = dv.getUint16(o + 12, true) / 65535; uv[v * 2 + 1] = dv.getUint16(o + 14, true) / 65535; for (let k = 0; k < 4; k++) { si[v * 4 + k] = vb[o + 16 + k]; sw[v * 4 + k] = vb[o + 20 + k] / 255; } }
  const WP = [], WQ = []; H.bones.forEach((b) => { const t = new THREE.Vector3(...b.t), q = new THREE.Quaternion(...b.q).normalize(); if (b.p < 0) { WP.push(t); WQ.push(q); } else { WQ.push(WQ[b.p].clone().multiply(q)); WP.push(t.applyQuaternion(WQ[b.p]).add(WP[b.p])); } });
  return { id, H, n, pos, nrm, uv, si, sw, idx: new Uint32Array(ib.buffer), groups: L.groups, WP, WQ, bone: (s) => IX.bones.indexOf('Bip01_' + s) };
}
fs.mkdirSync('raw', { recursive: true });
for (const id of ['m22', 'm29', 'f22', 'f17']) {
  const m = load(id); const w = (n, a) => fs.writeFileSync(`raw/${id}.${n}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  w('pos', m.pos); w('si', m.si); w('sw', m.sw); w('idx', m.idx);
  fs.writeFileSync(`raw/${id}.json`, JSON.stringify({ groups: m.groups, WP: m.WP.map(p => p.toArray()), bones: IX.bones.slice(0, m.H.bones.length), parents: m.H.bones.map(b => b.p) }));
}
