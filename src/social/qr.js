// A QR code for a short text (an invite link, up to 106 bytes): byte mode, error correction M, versions 1 to 6.
// qr(text) → { n, get(x, y) }; qrSVG(text) → the picture, quiet zone included. Checked by npm run friends (reads it back).
const V = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];   // data bytes, correction bytes a block, blocks
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
export function ecc(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, k) => { h[k] ^= c; h[k + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = new Array(n).fill(0); for (const d of data) { const f = d ^ r.shift(); r.push(0); for (let k = 0; k < n; k++) r[k] ^= mul(g[k + 1], f); } return r;
}
const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];

export function qr(text) {
  const b = [...new TextEncoder().encode(text)], v = V.findIndex((s, i) => i && s[0] - 2 >= b.length); if (v < 1) return null;
  const [nd, ne, nb] = V[v], n = 17 + 4 * v, bits = []; const put = (x, k) => { for (let i = k - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(b.length, 8); for (const c of b) put(c, 8); put(0, Math.min(4, nd * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let k = 0; data.length < nd; k++) data.push(k % 2 ? 0x11 : 0xec);
  const len = nd / nb, bl = Array.from({ length: nb }, (_, i) => data.slice(i * len, (i + 1) * len)), ec = bl.map((d) => ecc(d, ne)), all = [];
  for (let i = 0; i < len; i++) for (const d of bl) all.push(d[i]); for (let i = 0; i < ne; i++) for (const e of ec) all.push(e[i]);
  // the fixed parts: 2 = not set yet
  const M = Array.from({ length: n }, () => new Uint8Array(n).fill(2)), F = Array.from({ length: n }, () => new Uint8Array(n));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) { M[y][x] = c ? 1 : 0; F[y][x] = 1; } };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  for (let i = 8; i < n - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  if (v > 1) { const c = n - 7; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(c + x, c + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  const form = (mask) => {   // level M is 00; both copies
    let d = mask, r = d << 10; for (let i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0x537 << (i - 10); d = ((mask << 10) | r) ^ 0x5412; const q = (i) => d >> i & 1;
    for (let i = 0; i < 6; i++) set(8, i, q(i)); set(8, 7, q(6)); set(8, 8, q(7)); set(7, 8, q(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, q(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, q(i)); set(8, n - 8, 1);
  };
  form(0); let k = 0;
  { let up = true; for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let i = 0; i < n; i++) { const y = up ? n - 1 - i : i; for (const u of [x, x - 1]) if (!F[y][u]) { M[y][u] = k < all.length * 8 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0; k++; } } up = !up; } }
  // the mask with the fewest runs, blocks and false corners
  let best = 1e9, out = null; const at = (m, x, y) => (F[y][x] ? M[y][x] : M[y][x] ^ (MASK[m](x, y) ? 1 : 0));
  for (let m = 0; m < 8; m++) {
    form(m); const G = Array.from({ length: n }, (_, y) => Uint8Array.from({ length: n }, (_, x) => at(m, x, y))); let p = 0, dark = 0;
    for (let y = 0; y < n; y++) for (const row of [(i) => G[y][i], (i) => G[i][y]]) { let run = 1, s = ''; for (let i = 0; i < n; i++) { const c = row(i); s += c; if (i && c === row(i - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } for (const q of ['10111010000', '00001011101']) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) p += 40; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += G[y][x]; if (x && y && G[y][x] === G[y - 1][x] && G[y][x] === G[y][x - 1] && G[y][x] === G[y - 1][x - 1]) p += 3; }
    p += Math.floor(Math.abs(dark * 20 / (n * n) - 10)) * 10; if (p < best) { best = p; out = G; }
  }
  return { n, v, get: (x, y) => out[y][x] };
}
export function qrSVG(text, ink = '#0d1a30', paper = '#fffaf0') {
  const q = qr(text); if (!q) return ''; const s = q.n + 6; let d = ''; for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.get(x, y)) { let w = 1; while (x + w < q.n && q.get(x + w, y)) w++; d += `M${x + 3} ${y + 3}h${w}v1h-${w}z`; x += w - 1; }
  return `<svg viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="QR code of the invite link"><rect width="${s}" height="${s}" rx="2" fill="${paper}"/><path d="${d}" fill="${ink}"/></svg>`;
}
