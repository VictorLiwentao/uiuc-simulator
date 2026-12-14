// node tools/people/unpack.mjs <outDir> <id,id,...> : a person of data/people as the raw files the other tools read
// (<outDir>/<id>.json with groups and bones, <id>.pos.f32 / nrm.f32 / uv.f32 / idx.u32: the full level of detail in its
// bind pose), from its .bin, for touching up its textures (backs.py) without the Rocketbox downloads.
import fs from 'node:fs';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const [OUT, IDS] = process.argv.slice(2);
await MeshoptDecoder.ready;
fs.mkdirSync(OUT, { recursive: true });
const ix = JSON.parse(fs.readFileSync('data/people/people.json', 'utf8'));
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const [x, y, z, w] = q, ix_ = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix_ * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix_ * -z, iz * w + iw * -z + ix_ * -y - iy * -x]; };
for (const id of IDS.split(',')) {
  const ab = fs.readFileSync(`data/people/${id}.bin`); const buf = ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.byteLength);
  const hl = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl;
  const chunk = (i) => new Uint8Array(buf, at + H.chunks[i].off, H.chunks[i].len);
  const L = H.lods[0], vb = new Uint8Array(L.vc * L.stride), ib = new Uint8Array(L.ic * 4);
  MeshoptDecoder.decodeVertexBuffer(vb, L.vc, L.stride, chunk(L.vChunk)); MeshoptDecoder.decodeIndexBuffer(ib, L.ic, 4, chunk(L.iChunk));
  const dv = new DataView(vb.buffer), bb = H.bb, ext = [0, 1, 2].map(k => Math.max(1e-6, bb[1][k] - bb[0][k]));
  const pos = new Float32Array(L.vc * 3), nrm = new Float32Array(L.vc * 3), uv = new Float32Array(L.vc * 2);
  for (let v = 0; v < L.vc; v++) {
    const o = v * L.stride;
    for (let k = 0; k < 3; k++) { pos[v * 3 + k] = bb[0][k] + dv.getUint16(o + k * 2, true) / 65535 * ext[k]; nrm[v * 3 + k] = dv.getInt8(o + 8 + k) / 127; }
    uv[v * 2] = dv.getUint16(o + 12, true) / 65535; uv[v * 2 + 1] = dv.getUint16(o + 14, true) / 65535;
  }
  // the bones in world space (bind pose)
  const WP = [], WQ = [];
  H.bones.forEach((b, i) => { if (b.p < 0) { WP.push(b.t); WQ.push(b.q); } else { WQ.push(qmul(WQ[b.p], b.q)); const r = qrot(WQ[b.p], b.t); WP.push(r.map((x, k) => x + WP[b.p][k])); } });
  const bone = (n) => WP[ix.bones.indexOf(n)];
  fs.writeFileSync(`${OUT}/${id}.json`, JSON.stringify({ id, groups: L.groups, vc: L.vc, neck: bone('Bip01_Neck'), head: bone('Bip01_Head'), spine2: bone('Bip01_Spine2') }));
  for (const [k, a] of [['pos.f32', pos], ['nrm.f32', nrm], ['uv.f32', uv], ['idx.u32', new Uint32Array(ib.buffer)]]) fs.writeFileSync(`${OUT}/${id}.${k}`, Buffer.from(a.buffer));
  console.log(id, L.vc, 'verts', L.ic / 3, 'tris', L.groups.map(g => g.mat + ':' + g.count / 3).join(' '));
}
