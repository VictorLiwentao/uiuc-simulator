// quadric edge collapse of the half body (its cut at x = 0 stays on the plane), to a target number of triangles
import fs from 'node:fs';
export function simplify(P, I, target, weightAt) {
  const n = P.length / 3, Q = new Float64Array(n * 10), p = Float64Array.from(P), alive = new Uint8Array(n).fill(1), ver = new Uint32Array(n), mid = new Uint8Array(n);
  for (let i = 0; i < n; i++) mid[i] = p[i * 3] === 0 ? 1 : 0;
  let F = []; const VF = Array.from({ length: n }, () => new Set());
  const addQ = (v, a, b, c, d, w) => { const o = v * 10; Q[o] += a * a * w; Q[o + 1] += a * b * w; Q[o + 2] += a * c * w; Q[o + 3] += a * d * w; Q[o + 4] += b * b * w; Q[o + 5] += b * c * w; Q[o + 6] += b * d * w; Q[o + 7] += c * c * w; Q[o + 8] += c * d * w; Q[o + 9] += d * d * w; };
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], A = a * 3, B = b * 3, C = c * 3; if (a === b || b === c || a === c) continue;
    const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); const k = F.length; F.push([a, b, c]); VF[a].add(k); VF[b].add(k); VF[c].add(k);
    if (l < 1e-14) continue; nx /= l; ny /= l; nz /= l; const d = -(nx * p[A] + ny * p[A + 1] + nz * p[A + 2]);
    for (const v of [a, b, c]) addQ(v, nx, ny, nz, d, l * 0.5 * weightAt(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]));
  }
  let faces = F.length; const heap = []; // binary heap of [cost, a, b, va, vb, x, y, z]
  const up = (i) => { const h = heap[i]; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= h[0]) break; heap[i] = heap[q]; i = q; } heap[i] = h; };
  const push = (h) => { heap.push(h); up(heap.length - 1); };
  const pop = () => { const r = heap[0], h = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= h[0]) break; heap[i] = heap[c]; i = c; } heap[i] = h; } return r; };
  const err = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const edge = (a, b) => {
    const q = new Float64Array(10); for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k];
    const A = a * 3, B = b * 3, L2 = (p[A] - p[B]) ** 2 + (p[A + 1] - p[B + 1]) ** 2 + (p[A + 2] - p[B + 2]) ** 2; let x, y, z, best = 1e18;
    const tryAt = (X, Y, Z) => { const e = err(q, X, Y, Z); if (e < best) { best = e; x = X; y = Y; z = Z; } };
    const cut = mid[a] || mid[b];
    if (mid[a] && !mid[b]) tryAt(p[A], p[A + 1], p[A + 2]); else if (mid[b] && !mid[a]) tryAt(p[B], p[B + 1], p[B + 2]);
    else {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) tryAt(p[A] + (p[B] - p[A]) * t, p[A + 1] + (p[B + 1] - p[A + 1]) * t, p[A + 2] + (p[B + 2] - p[A + 2]) * t);
      if (!cut) { const [a0, a1, a2, a3, b1, b2, b3, c2, c3] = q, det = a0 * (b1 * c2 - b2 * b2) - a1 * (a1 * c2 - b2 * a2) + a2 * (a1 * b2 - b1 * a2);
        if (Math.abs(det) > 1e-22) { const X = -(a3 * (b1 * c2 - b2 * b2) - a1 * (b3 * c2 - b2 * c3) + a2 * (b3 * b2 - b1 * c3)) / det, Y = -(a0 * (b3 * c2 - c3 * b2) - a3 * (a1 * c2 - b2 * a2) + a2 * (a1 * c3 - b3 * a2)) / det, Z = -(a0 * (b1 * c3 - b2 * b3) - a1 * (a1 * c3 - b3 * a2) + a3 * (a1 * b2 - b1 * a2)) / det;
          if ((X - (p[A] + p[B]) / 2) ** 2 + (Y - (p[A + 1] + p[B + 1]) / 2) ** 2 + (Z - (p[A + 2] + p[B + 2]) / 2) ** 2 < L2) tryAt(X, Y, Z); } }
    }
    const w = weightAt((p[A] + p[B]) / 2, (p[A + 1] + p[B + 1]) / 2, (p[A + 2] + p[B + 2]) / 2);
    push([Math.max(0, best) + 2.2e-6 * w * L2 * L2 / 1e-3 + 1e-9 * L2, a, b, ver[a], ver[b], x, y, z]);
  };
  const seen = new Set(); for (const f of F) for (const [a, b] of [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]]) { const k = a < b ? a * n + b : b * n + a; if (!seen.has(k)) { seen.add(k); edge(Math.min(a, b), Math.max(a, b)); } }
  const nb = (v) => { const s = new Set(); for (const f of VF[v]) for (const w of F[f]) if (w !== v) s.add(w); return s; };
  while (faces > target && heap.length) {
    const [, a, b, va, vb, x, y, z] = pop(); if (!alive[a] || !alive[b] || ver[a] !== va || ver[b] !== vb) continue;
    const na = nb(a), nbb = nb(b); let sh = 0; for (const w of na) if (nbb.has(w)) sh++; const both = [...VF[a]].filter(f => VF[b].has(f)).length;
    if (sh !== both || (mid[a] && mid[b] && both !== 1)) continue;
    // no triangle may turn over
    let bad = false;
    for (const v of [a, b]) for (const f of VF[v]) { const T = F[f]; if (T.includes(a) && T.includes(b)) continue; const o = T.map(w => [p[w * 3], p[w * 3 + 1], p[w * 3 + 2]]), m = T.map((w, i) => w === v ? [x, y, z] : o[i]);
      const N = (t) => { const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], w = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]]; return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
      const n0 = N(o), n1 = N(m), d = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]; if (d < 0.35 * Math.hypot(...n0) * Math.hypot(...n1)) { bad = true; break; } }
    if (bad) continue;
    p[a * 3] = x; p[a * 3 + 1] = y; p[a * 3 + 2] = z; for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]; mid[a] |= mid[b]; alive[b] = 0; ver[a]++;
    for (const f of VF[b]) { const T = F[f]; if (T.includes(a)) { for (const w of T) if (w !== b) VF[w].delete(f); faces--; } else { T[T.indexOf(b)] = a; VF[a].add(f); } } VF[b].clear();
    for (const w of nb(a)) edge(Math.min(a, w), Math.max(a, w));
  }
  const map = new Int32Array(n).fill(-1), op = [], oi = []; const live = new Set(); for (let v = 0; v < n; v++) if (alive[v]) for (const f of VF[v]) live.add(f);
  for (const f of live) for (const v of F[f]) { if (map[v] < 0) { map[v] = op.length / 3; op.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } oi.push(map[v]); }
  return { pos: Float32Array.from(op), idx: Uint32Array.from(oi) };
}
if (process.argv[2]) {
  const s = process.argv[2], P = new Float32Array(fs.readFileSync(`raw/suit_${s}.pos`).buffer.slice(0)), I = new Uint32Array(fs.readFileSync(`raw/suit_${s}.idx`).buffer.slice(0));
  const J = JSON.parse(fs.readFileSync(s === 'm' ? 'raw/m29.json' : 'raw/f22.json')), W = (b) => J.WP[J.bones.indexOf('Bip01_' + b)], hand = W('L_Finger2'), el = W('L_Forearm'), kn = W('L_Calf'), hd = W('Head');
  const g = (c, r) => (x, y, z) => Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (r * r)); const H = g(hand, 0.09), E = g(el, 0.06), K = g(kn, 0.08), D = g([0, hd[1] + 0.08, hd[2] + 0.06], 0.1);
  const t0 = Date.now(), r = simplify(P, I, +(process.argv[3] || 5600), (x, y, z) => 1 + 2.5 * H(x, y, z) + 2 * E(x, y, z) + 1.5 * K(x, y, z) + 2 * D(x, y, z));
  fs.writeFileSync(`raw/suit_${s}_s.pos`, Buffer.from(r.pos.buffer)); fs.writeFileSync(`raw/suit_${s}_s.idx`, Buffer.from(r.idx.buffer)); console.log(s, I.length / 3, '->', r.idx.length / 3, 'tris', r.pos.length / 3, 'verts', Date.now() - t0, 'ms');
}
