// Pack converter output (raw/) into the game's people data (out/):
//   <id>.bin   one avatar: bones, inverse binds, LOD0 + LOD1 + LOD2 meshes (quantised, meshopt-compressed)
//   anims.bin  every clip: core-bone local rotations (int16), root offsets, speed, stride
//   people.json index
// node tools/people/pack.mjs <rawDir> <outDir> tools/people/spec.json
import fs from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; // npm i --no-save meshoptimizer@0.22
const [RAW, OUT, SPEC] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
fs.mkdirSync(OUT, { recursive: true });
const rd = (f, T) => { const b = fs.readFileSync(`${RAW}/${f}`); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };
const FACE = /Eye|Brow|Lip|Mouth|Cheek|Caninus|Masseter|Nose|Jaw|Tongue|Eyebrow/;

// ------------------------------------------------------------------ quaternion helpers
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qy = (t) => [0, Math.sin(t / 2), 0, Math.cos(t / 2)];
const rotY = (v, t) => [v[0] * Math.cos(t) + v[2] * Math.sin(t), v[1], -v[0] * Math.sin(t) + v[2] * Math.cos(t)];
const qdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

// ------------------------------------------------------------------ avatars
let refBones = null, refParents = null;
const index = { version: 1, avatars: [], clips: [] };
function writeBin(file, header, chunks) {
  // [u32 headerBytes][header json, padded to 4][chunks...] ; header.chunks gives offsets relative to the data start
  let off = 0; header.chunks = chunks.map(c => { const o = { off, len: c.byteLength }; off += c.byteLength; off = (off + 3) & ~3; return o; });
  const hj = Buffer.from(JSON.stringify(header)); const hl = (hj.length + 3) & ~3;
  const buf = Buffer.alloc(4 + hl + off); buf.writeUInt32LE(hl, 0); hj.copy(buf, 4); buf.fill(32, 4 + hj.length, 4 + hl);
  chunks.forEach((c, i) => Buffer.from(c.buffer, c.byteOffset, c.byteLength).copy(buf, 4 + hl + header.chunks[i].off));
  fs.writeFileSync(file, buf); return buf.length;
}
function quantMesh(P, N, U, SI, SW, I, vcount, bb) {
  // 24 bytes a vertex: pos u16x3 + pad, normal i8x3 + pad, uv u16x2, skin index u8x4, skin weight u8x4
  const stride = 24, vb = new Uint8Array(vcount * stride), dv = new DataView(vb.buffer);
  const ext = [0, 1, 2].map(k => Math.max(1e-6, bb[1][k] - bb[0][k]));
  for (let v = 0; v < vcount; v++) {
    const o = v * stride;
    for (let k = 0; k < 3; k++) dv.setUint16(o + k * 2, Math.round((P[v * 3 + k] - bb[0][k]) / ext[k] * 65535), true);
    const nl = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
    for (let k = 0; k < 3; k++) dv.setInt8(o + 8 + k, Math.round(N[v * 3 + k] / nl * 127));
    dv.setUint16(o + 12, Math.round(Math.min(1, Math.max(0, U[v * 2])) * 65535), true); dv.setUint16(o + 14, Math.round(Math.min(1, Math.max(0, U[v * 2 + 1])) * 65535), true);
    // weights: renormalise to 255 total, largest absorbs rounding
    const w = [0, 1, 2, 3].map(k => SW[v * 4 + k]); const sum = w.reduce((a, b) => a + b, 0) || 1;
    const q = w.map(x => Math.round(x / sum * 255)); const d = 255 - q.reduce((a, b) => a + b, 0); q[q.indexOf(Math.max(...q))] += d;
    for (let k = 0; k < 4; k++) { dv.setUint8(o + 16 + k, q[k] > 0 ? SI[v * 4 + k] : 0); dv.setUint8(o + 20 + k, q[k]); }
  }
  return { vb, stride };
}
for (const A of spec.avatars) {
  const meta = JSON.parse(fs.readFileSync(`${RAW}/${A.src}.json`, 'utf8'));
  const names = meta.bones.map(b => b.n);
  if (!refBones) { refBones = names; refParents = meta.bones.map(b => b.p < 0 ? '' : names[b.p]); }
  // same bones in every avatar, maybe listed in another order: bring them to the reference order
  if ([...names].sort().join() !== [...refBones].sort().join()) throw new Error(`${A.src}: different bones`);
  const toRef = names.map(n => refBones.indexOf(n));
  meta.bones = refBones.map(n => { const b = meta.bones[names.indexOf(n)]; return { ...b, p: b.p < 0 ? -1 : refBones.indexOf(names[b.p]) }; });
  meta.bones.forEach((b, i) => { const pn = b.p < 0 ? '' : refBones[b.p]; if (pn !== refParents[i]) console.warn(A.src, refBones[i], 'parent', pn, 'vs', refParents[i]); });
  const P = rd(`${A.src}.pos.f32`, Float32Array), N = rd(`${A.src}.nrm.f32`, Float32Array), U = rd(`${A.src}.uv.f32`, Float32Array);
  const SI = rd(`${A.src}.si.u8`, Uint8Array).map(i => toRef[i]), SW = rd(`${A.src}.sw.f32`, Float32Array), I = rd(`${A.src}.idx.u32`, Uint32Array);
  const bb = meta.bbox;
  const lods = [], chunks = [];
  // LOD2, for people far off: body and head simplified as one (their meeting at the neck stays closed), hair alone
  const far = new Map();
  {
    const gOf = new Int8Array(P.length / 3).fill(-1); meta.groups.forEach((g, gi) => { for (let i = g.start; i < g.start + g.count; i++) gOf[I[i]] = gi; });
    const skin = meta.groups.map((g, gi) => g.mat === 'hair' ? -1 : gi).filter(gi => gi >= 0);
    const joint = new Uint32Array(skin.reduce((s, gi) => s + meta.groups[gi].count, 0)); let o = 0;
    for (const gi of skin) { const g = meta.groups[gi]; joint.set(I.subarray(g.start, g.start + g.count), o); o += g.count; }
    const [res] = MeshoptSimplifier.simplify(joint, P, 3, Math.floor(joint.length * (A.lod2 || 0.07) / 3) * 3, 0.03, []);
    const split = new Map(skin.map(gi => [gi, []]));
    for (let i = 0; i < res.length; i += 3) split.get(gOf[res[i]]).push(res[i], res[i + 1], res[i + 2]);
    for (const [gi, a] of split) far.set(gi, new Uint32Array(a));
    meta.groups.forEach((g, gi) => {
      if (g.mat !== 'hair') return;
      const idx = I.slice(g.start, g.start + g.count);
      far.set(gi, MeshoptSimplifier.simplify(idx, P, 3, Math.max(3, Math.floor(idx.length * 0.3 / 3) * 3), 0.03, [])[0]);
    });
  }
  for (const [li, ratio] of [[0, 1], [1, A.lod1 || 0.28], [2, 0]]) {
    // per material: simplify (LOD1; LOD2 above), then gather the used vertices into a compact buffer
    const groups = []; let allIdx = [], used = new Map(), order = [];
    for (const [gi, g] of meta.groups.entries()) {
      let idx = I.slice(g.start, g.start + g.count);
      if (li === 2) idx = far.get(gi);
      else if (ratio < 1) {
        const target = Math.max(3, Math.floor(idx.length * ratio / 3) * 3);
        const [res] = MeshoptSimplifier.simplify(idx, P, 3, target, 0.02, ['LockBorder']);
        idx = res;
      }
      const start = allIdx.length;
      for (const v of idx) { if (!used.has(v)) { used.set(v, order.length); order.push(v); } allIdx.push(used.get(v)); }
      groups.push({ mat: g.mat, start, count: idx.length });
    }
    const vc = order.length, p = new Float32Array(vc * 3), n = new Float32Array(vc * 3), u = new Float32Array(vc * 2), si = new Uint8Array(vc * 4), sw = new Float32Array(vc * 4);
    order.forEach((v, j) => { p.set(P.subarray(v * 3, v * 3 + 3), j * 3); n.set(N.subarray(v * 3, v * 3 + 3), j * 3); u.set(U.subarray(v * 2, v * 2 + 2), j * 2); si.set(SI.subarray(v * 4, v * 4 + 4), j * 4); sw.set(SW.subarray(v * 4, v * 4 + 4), j * 4); });
    let idx = new Uint32Array(allIdx);
    // vertex cache order inside each group, then fetch order
    const { vb, stride } = quantMesh(p, n, u, si, sw, idx, vc, bb);
    const evb = MeshoptEncoder.encodeVertexBuffer(vb, vc, stride);
    const eib = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
    lods.push({ vc, ic: idx.length, stride, groups, vChunk: chunks.length, iChunk: chunks.length + 1 });
    chunks.push(evb, eib);
  }
  // inverse bind matrices are rebuilt at load from the rest pose (bones are in bind pose)
  const bones = meta.bones.map(b => ({ p: b.p, t: b.t.map(x => +x.toFixed(6)), q: b.q.map(x => +x.toFixed(7)) }));
  const header = { id: A.id, bb, bones, lods };
  const size = writeBin(`${OUT}/${A.id}.bin`, header, chunks);
  // a mixed person (spec.py): whose clothes (outfit) and whose face (head) it wears, for the game's outfit picker; a merch
  // person (merch.py) wears clothes of its own, new ones, on someone else whose face it is (face), so it isn't a face itself
  const by = (src) => src && spec.avatars.find(b => b.src === src), body = A.mix && by(A.mix.body), head = A.mix && by(A.mix.head), merch = A.mix && A.mix.merch;
  index.avatars.push({ id: A.id, name: A.name, sex: A.sex, h: +bb[1][1].toFixed(3), tags: A.tags || [], size, ...(body && !merch ? { outfit: body.id } : {}), ...(head ? { head: head.id } : {}), ...(merch ? { face: body.id } : {}) });
  console.log(A.id, A.src, 'lod0', lods[0].ic / 3, 'tris', lods[0].vc, 'v; lod1', lods[1].ic / 3, 'tris', lods[1].vc, 'v; lod2', lods[2].ic / 3, 'tris', lods[2].groups.map(g => g.mat[0] + g.count / 3).join(' '), ';', (size / 1024).toFixed(0), 'KB');
}
index.bones = refBones;
index.face = refBones.map((n, i) => FACE.test(n) ? i : -1).filter(i => i >= 0);

// ------------------------------------------------------------------ clips
// core bones: everything but the face; rotations int16 (x32767), root position float32 (m)
const core = refBones.map((n, i) => i).filter(i => !FACE.test(refBones[i]));
index.core = core;
const clipChunks = [], clipMeta = [];
for (const C of spec.clips) {
  const m = JSON.parse(fs.readFileSync(`${RAW}/clip_${C.src}.json`, 'utf8'));
  const Q = rd(`clip_${C.src}.q.f32`, Float32Array), R = rd(`clip_${C.src}.r.f32`, Float32Array);
  const nb = m.core.length, col = core.map(i => m.core.indexOf(refBones[i]));
  if (col.some(c => c < 0)) throw new Error(`${C.src}: missing core bones`);
  let nf = m.nf; // frames 0..nf (inclusive end)
  const fq = (f, b) => [0, 1, 2, 3].map(k => Q[(f * nb + col[b]) * 4 + k]);
  // loop: drop the duplicate end frame when it matches the start
  let loopErr = 0; for (let b = 0; b < core.length; b++) loopErr = Math.max(loopErr, 1 - Math.abs(qdot(fq(0, b), fq(nf, b))));
  const a0 = C.from ? Math.round(C.from * m.fps) : 0, a1 = C.to ? Math.min(nf, Math.round(C.to * m.fps)) : nf;
  let frames = []; for (let f = a0; f <= a1; f++) frames.push(f);
  const closed = loopErr < 2e-4 && a0 === 0 && a1 === nf;
  if (closed) frames.pop();
  // root drift (root motion), facing
  const drift = [(R[a1 * 3] - R[a0 * 3]), (R[a1 * 3 + 2] - R[a0 * 3 + 2])];
  // some loops key their last frame back at the start: the travel is then the last real frame plus one more step
  if (a1 === nf && a1 > 2) {
    const pz = [R[(a1 - 1) * 3] - R[a0 * 3], R[(a1 - 1) * 3 + 2] - R[a0 * 3 + 2]], pp = [R[(a1 - 2) * 3] - R[a0 * 3], R[(a1 - 2) * 3 + 2] - R[a0 * 3 + 2]];
    if (Math.hypot(...pz) > Math.hypot(...drift) + 0.3) { drift[0] = pz[0] * 2 - pp[0]; drift[1] = pz[1] * 2 - pp[1]; }
  }
  const durS = (a1 - a0) / m.fps;
  let speed = Math.hypot(...drift) / durS;
  // in-place clips: stance foot speed relative to the pelvis
  if (C.loco && speed < 0.2) {
    const vs = [];
    for (let f = a0 + 1; f <= a1; f++) {
      const A0 = m.foot[f - 1], A1 = m.foot[f];
      const low = A1[1] < A1[4] ? 0 : 3; // the lower foot is planted
      vs.push(-((A1[low + 2] - A1[8]) - (A0[low + 2] - A0[8])) * m.fps);
    }
    vs.sort((a, b) => a - b); speed = vs[Math.floor(vs.length * 0.5)];
  }
  const yaw = m.yaw;
  // left heel strike = left foot furthest ahead of the right (pelvis frame, drift removed)
  let start = 0;
  if (C.loco) { let best = -1e9; frames.forEach((f, j) => { const F = m.foot[f]; const d = (F[2] - F[5]); if (d > best) { best = d; start = j; } }); }
  frames = frames.slice(start).concat(frames.slice(0, start));
  const step = C.step || 1, fps = m.fps / step;
  if (step > 1) frames = frames.filter((_, j) => j % step === 0);
  const n = frames.length, qa = new Int16Array(n * core.length * 4), ra = new Float32Array(n * 3);
  let ysum = 0;
  frames.forEach((f, j) => {
    const t = (f - a0) / Math.max(1, a1 - a0);
    for (let b = 0; b < core.length; b++) {
      let qq = fq(f, b);
      if (refBones[core[b]] === 'Bip01') qq = qmul(qy(-yaw), qq);
      if (j > 0) { const pq = [0, 1, 2, 3].map(k => qa[((j - 1) * core.length + b) * 4 + k] / 32767); if (qdot(pq, qq) < 0) qq = qq.map(x => -x); }
      for (let k = 0; k < 4; k++) qa[(j * core.length + b) * 4 + k] = Math.round(qq[k] * 32767);
    }
    let p = [R[f * 3] - R[a0 * 3] - drift[0] * t, R[f * 3 + 1], R[f * 3 + 2] - R[a0 * 3 + 2] - drift[1] * t];
    p = rotY(p, -yaw); ra.set(p, j * 3); ysum += p[1];
  });
  // centre the root's horizontal offset over the cycle
  let cx = 0, cz = 0; for (let j = 0; j < n; j++) { cx += ra[j * 3]; cz += ra[j * 3 + 2]; } cx /= n; cz /= n;
  for (let j = 0; j < n; j++) { ra[j * 3] -= cx; ra[j * 3 + 2] -= cz; }
  // non-looping source used as a loop: cross-fade the last 0.4 s into the start
  if (!closed && C.loop !== false) {
    const k = Math.min(Math.floor(n / 3), Math.round(0.4 * fps));
    for (let j = 0; j < k; j++) {
      const w = (j + 1) / (k + 1), jj = n - k + j; // blend tail frame jj toward frame j-k (wrapping)
      for (let b = 0; b < core.length; b++) {
        const a = [0, 1, 2, 3].map(x => qa[(jj * core.length + b) * 4 + x] / 32767), c = [0, 1, 2, 3].map(x => qa[(0 * core.length + b) * 4 + x] / 32767);
        const s = qdot(a, c) < 0 ? -1 : 1; const q = a.map((x, i) => x * (1 - w) + c[i] * s * w); const l = Math.hypot(...q);
        for (let x = 0; x < 4; x++) qa[(jj * core.length + b) * 4 + x] = Math.round(q[x] / l * 32767);
      }
      for (let x = 0; x < 3; x++) ra[jj * 3 + x] = ra[jj * 3 + x] * (1 - w) + ra[x] * w;
    }
  }
  // bone-major order (every frame of one bone, then the next) so the codec sees smooth runs; meshopt-encoded
  const nbc = core.length, bm = new Int16Array(qa.length);
  for (let j = 0; j < n; j++) for (let b = 0; b < nbc; b++) for (let k = 0; k < 4; k++) bm[(b * n + j) * 4 + k] = qa[(j * nbc + b) * 4 + k];
  const eq = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(bm.buffer), n * nbc, 8);
  clipMeta.push({ id: C.id, sex: C.sex, kind: C.kind, n, fps, speed: +speed.toFixed(3), stride: +(speed * n / fps).toFixed(3), y: +(ysum / n).toFixed(4), loco: !!C.loco, loop: C.loop !== false, qChunk: clipChunks.length, rChunk: clipChunks.length + 1 });
  clipChunks.push(eq, ra);
  console.log('clip', C.id, C.src, 'frames', n, 'dur', (n / fps).toFixed(2), 'speed', speed.toFixed(2), 'stride', (speed * n / fps).toFixed(2), 'KB', (eq.length / 1024).toFixed(0), 'loopErr', loopErr.toExponential(1), 'yaw', (yaw * 57.3).toFixed(1), 'y', (ysum / n).toFixed(3));
}
const asz = writeBin(`${OUT}/anims.bin`, { core, clips: clipMeta }, clipChunks);
index.clips = clipMeta.map(c => ({ id: c.id, sex: c.sex, kind: c.kind, speed: c.speed, stride: c.stride, dur: +(c.n / c.fps).toFixed(3) }));
index.animsSize = asz;
fs.writeFileSync(`${OUT}/people.json`, JSON.stringify(index));
console.log('anims.bin', (asz / 1024).toFixed(0), 'KB');
