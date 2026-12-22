// Photographs squeezed to BC1 (S3TC) as they load, in a worker: 0.67 bytes a texel with its smaller copies, against 5.3
// uncompressed, so a street's worth of 1024 px surfaces takes the graphics card ~20 MB instead of ~170. JPEGs stay what
// is downloaded. The functions below are sent to the worker as text: they may use nothing from outside themselves.
export function bc1Mips(px, S) {            // RGBA bytes, S x S (a power of two) -> [level 0, level 1, ... 1 x 1]
  const out = [], W = new Float32Array(48);
  for (;;) {
    const B = Math.max(1, S >> 2), d = new Uint8Array(B * B * 8);
    for (let by = 0, o = 0; by < B; by++) for (let bx = 0; bx < B; bx++, o += 8) {
      let mr = 0, mg = 0, mb = 0;
      for (let i = 0; i < 16; i++) {
        const x = Math.min(S - 1, bx * 4 + (i & 3)), y = Math.min(S - 1, by * 4 + (i >> 2)), p = (y * S + x) * 4;
        mr += W[i * 3] = px[p]; mg += W[i * 3 + 1] = px[p + 1]; mb += W[i * 3 + 2] = px[p + 2];
      }
      mr /= 16; mg /= 16; mb /= 16;
      let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0;
      for (let i = 0; i < 48; i += 3) { const r = W[i] - mr, g = W[i + 1] - mg, b = W[i + 2] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; }
      let vr = 0.5, vg = 1, vb = 0.3;       // the block's main direction of colour
      for (let k = 0; k < 4; k++) { const a = rr * vr + rg * vg + rb * vb, b = rg * vr + gg * vg + gb * vb, c = rb * vr + gb * vg + bb * vb, m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) || 1; vr = a / m; vg = b / m; vb = c / m; }
      const L = vr * vr + vg * vg + vb * vb || 1; let lo = 1e9, hi = -1e9;
      for (let i = 0; i < 48; i += 3) { const t = ((W[i] - mr) * vr + (W[i + 1] - mg) * vg + (W[i + 2] - mb) * vb) / L; if (t < lo) lo = t; if (t > hi) hi = t; }
      const ins = (hi - lo) / 24; lo += ins; hi -= ins;
      const q = (v, n) => { v = Math.round(v * n / 255); return v < 0 ? 0 : v > n ? n : v; };
      let c0 = q(mr + vr * hi, 31) << 11 | q(mg + vg * hi, 63) << 5 | q(mb + vb * hi, 31), c1 = q(mr + vr * lo, 31) << 11 | q(mg + vg * lo, 63) << 5 | q(mb + vb * lo, 31);
      if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
      let bits = 0;
      if (c0 !== c1) {
        const r0 = (c0 >> 11) * 255 / 31, g0 = (c0 >> 5 & 63) * 255 / 63, b0 = (c0 & 31) * 255 / 31, r1 = (c1 >> 11) * 255 / 31, g1 = (c1 >> 5 & 63) * 255 / 63, b1 = (c1 & 31) * 255 / 31;
        const dr = r1 - r0, dg = g1 - g0, db = b1 - b0, l2 = dr * dr + dg * dg + db * db;
        for (let i = 15; i >= 0; i--) { const t = ((W[i * 3] - r0) * dr + (W[i * 3 + 1] - g0) * dg + (W[i * 3 + 2] - b0) * db) / l2; bits = (bits << 2 | (t < 1 / 6 ? 0 : t < 0.5 ? 2 : t < 5 / 6 ? 3 : 1)) >>> 0; }
      }
      d[o] = c0 & 255; d[o + 1] = c0 >> 8; d[o + 2] = c1 & 255; d[o + 3] = c1 >> 8; d[o + 4] = bits & 255; d[o + 5] = bits >>> 8 & 255; d[o + 6] = bits >>> 16 & 255; d[o + 7] = bits >>> 24;
    }
    out.push(d); if (S === 1) return out;
    const H = S >> 1, n = new Uint8ClampedArray(H * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) for (let c = 0, a = (y * 2 * S + x * 2) * 4, o = (y * H + x) * 4; c < 3; c++) n[o + c] = (px[a + c] + px[a + 4 + c] + px[a + S * 4 + c] + px[a + S * 4 + 4 + c]) / 4;
    px = n; S = H;
  }
}
// one file -> its square tiles side by side (a 2:1 panorama makes two), each squeezed
export async function bc1File(blob, S, mips) {
  const bm = await createImageBitmap(blob), n = Math.round(bm.width / bm.height), out = [];
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S }), g = cv.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) { g.drawImage(bm, i * bm.width / n, 0, bm.width / n, bm.height, 0, 0, S, S); out.push(mips(g.getImageData(0, 0, S, S).data, S)); }
  bm.close && bm.close(); return out;
}
// squeeze many blobs, a few at a time in workers (on this thread where a browser has none); calls got(i, tiles) for each
export async function bc1All(blobs, S, got) {
  const local = async (i) => { got(i, await bc1File(await blobs[i], S, bc1Mips)); await new Promise(r => setTimeout(r)); };
  let next = 0; const n = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1), blobs.length), url = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
    ? URL.createObjectURL(new Blob([`const mips = ${bc1Mips}; const file = ${bc1File}; onmessage = async (e) => { try { const t = await file(e.data.b, e.data.S, mips); postMessage({ t }, t.flat().map(a => a.buffer)); } catch (err) { postMessage({ error: String(err) }); } };`], { type: 'text/javascript' })) : null;
  await Promise.all(Array.from({ length: n }, async () => {
    let w = null; if (url) try { w = new Worker(url); } catch (e) { w = null; }
    while (next < blobs.length) {
      const i = next++; let t = null;
      if (w) { const b = await blobs[i]; t = await new Promise((r) => { const to = setTimeout(() => r(null), 15000), end = (v) => { clearTimeout(to); r(v); }; w.onmessage = (e) => end(e.data.t || null); w.onerror = () => end(null); w.postMessage({ b, S }); }); if (!t) { w.terminate(); w = null; } }
      if (t) got(i, t); else await local(i);
    }
    if (w) w.terminate();
  }));
  if (url) URL.revokeObjectURL(url);
}
