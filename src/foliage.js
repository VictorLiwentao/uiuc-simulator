// Foliage atlas for trees.js, painted on a canvas at startup (no image files). 1024 x 1024:
//   x < 768: a 3 x 4 grid of 256 px leaf sprites (twig sprays with alpha), see CELL below
//   x >= 768: a bark strip (the fallback bark until / unless the photo bark arrives)
// Sprites are drawn "tips up": the twig base sits at the bottom of the cell, which trees.js puts toward the branch.
// The texture is a DataTexture whose transparent texels carry the cell's average leaf colour, so mipmaps never pull
// dark fringes into the leaves.
import * as THREE from 'three';

export const ATLAS = 1024;
export const CELL = { broad: 0, broad2: 1, elm: 2, elm2: 3, locust: 4, oak: 5, spruce: 6, pine: 7, orn: 8, far: 9, farCone: 10, maple: 11 };
// uv rectangle of a cell: [u0, v0, u1, v1] with v0 the top of the sprite (leaf tips)
export function cellUV(i) { const cx = i % 3, cy = Math.floor(i / 3); return [cx * 0.25, cy * 0.25, cx * 0.25 + 0.25, cy * 0.25 + 0.25]; }

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;

// leaf outlines, base at the origin pointing along +x, length L, half width W
function leafPath(g, L, W, kind, r) {
  g.beginPath(); g.moveTo(0, 0);
  if (kind === 'oak') {
    // 3-4 rounded lobes a side (white / bur oak)
    const n = 4;
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = (i + 0.5) / (n + 0.6), w = W * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
        pts.push([t * L, s * w * (i % 2 ? 0.55 : 1.0)]);
      }
      const seq = s < 0 ? pts : pts.slice().reverse();
      let px = s < 0 ? 0 : L, py = 0;
      for (const [x, y] of seq) { g.quadraticCurveTo((px + x) / 2 + y * 0.15, (py + y) / 2 * 1.5, x, y); px = x; py = y; }
      g.quadraticCurveTo((px + (s < 0 ? L : 0)) / 2, py * 0.6, s < 0 ? L : 0, 0);
    }
  } else if (kind === 'maple') {
    // palmate, five pointed lobes
    const pts = [[0.05, 0], [0.25, -0.35], [0.38, -0.95], [0.5, -0.55], [0.72, -0.8], [0.66, -0.3], [1, 0], [0.66, 0.3], [0.72, 0.8], [0.5, 0.55], [0.38, 0.95], [0.25, 0.35]];
    for (const [x, y] of pts) g.lineTo(x * L, y * W * (0.9 + r() * 0.2));
  } else {
    // ovate with a drawn-out tip; elm leaves are lopsided at the base
    const asym = kind === 'elm' ? 0.75 : 1.0, tip = kind === 'needle' ? 0.5 : 0.82;
    g.bezierCurveTo(L * 0.18, -W * 1.05, L * 0.62, -W * 0.95, L, 0);
    g.bezierCurveTo(L * tip, W * 0.9 * asym, L * 0.2, W * 1.05 * asym, 0, 0);
  }
  g.closePath();
}

// one leaf at (x, y), angle a; col = [h, s, l]; depth 0 (behind) .. 1 (front)
function leaf(g, x, y, a, L, W, kind, col, depth, r) {
  const [h, s, l0] = col;
  // leaves further back in the spray and those turned away read darker; a few show their pale undersides
  const under = r() < 0.14;
  const l = (under ? l0 + 9 : l0) * (0.72 + 0.28 * depth) * (0.9 + 0.2 * r());
  const ss = under ? s * 0.55 : s;
  g.save(); g.translate(x, y); g.rotate(a);
  leafPath(g, L, W, kind, r);
  const gr = g.createLinearGradient(0, -W, 0, W);
  const side = r() < 0.5 ? 1 : -1;
  gr.addColorStop(0, hsl(h - 2, ss, l * (side > 0 ? 1.18 : 0.88)));
  gr.addColorStop(0.5, hsl(h, ss, l));
  gr.addColorStop(1, hsl(h + 2, ss, l * (side > 0 ? 0.86 : 1.16)));
  g.fillStyle = gr; g.fill();
  if (kind !== 'needle' && L > 9) {
    g.strokeStyle = hsl(h - 6, ss * 0.7, Math.min(70, l * 1.45), 0.55); g.lineWidth = Math.max(0.6, L / 26);
    g.beginPath(); g.moveTo(L * 0.04, 0); g.lineTo(L * 0.9, 0); g.stroke();
    if (L > 16) {
      g.lineWidth *= 0.6; g.strokeStyle = hsl(h - 6, ss * 0.7, Math.min(70, l * 1.3), 0.3);
      for (let i = 1; i < 5; i++) { const t = i / 5.5; g.beginPath(); g.moveTo(L * t, 0); g.lineTo(L * (t + 0.12), -W * 0.6); g.moveTo(L * t, 0); g.lineTo(L * (t + 0.12), W * 0.6); g.stroke(); }
    }
  }
  g.restore();
}

function twig(g, pts, w0, w1, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    g.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1));
    g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke();
  }
}
// a gently curving polyline from (x, y) heading a (radians, 0 = up), n steps of len
function path(x, y, a, len, n, bend, r) {
  const out = [[x, y]];
  for (let i = 0; i < n; i++) { a += bend + (r() - 0.5) * 0.25; x += Math.sin(a) * len / n; y -= Math.cos(a) * len / n; out.push([x, y]); }
  return out;
}

// A broadleaf spray: a main twig with alternate side twigs, leaves along all of them.
function spray(g, X, Y, r, o) {
  const S = 256, cx = X + S / 2, by = Y + S - 8;
  const twigs = [];
  // a fan of shoots from the base (a whole leafy branchlet, so one card reads as a full clump), side twigs on each
  const fan = o.fan || 3;
  for (let f = 0; f < fan; f++) {
    const fa = fan === 1 ? 0 : (f / (fan - 1) - 0.5) * 1.1 + (r() - 0.5) * 0.15;
    const main = path(cx + (r() - 0.5) * 16, by, fa, S * (0.86 - Math.abs(fa) * 0.16), 7, -fa * 0.05 + (r() - 0.5) * 0.05, r);
    twigs.push({ p: main, w: 2.4 });
    const nSide = o.side || 5;
    for (let i = 0; i < nSide; i++) {
      const t = 0.22 + 0.68 * (i + r() * 0.5) / nSide, k = Math.min(main.length - 2, Math.floor(t * (main.length - 1)));
      const s = i % 2 ? 1 : -1, a0 = Math.atan2(main[k + 1][0] - main[k][0], main[k][1] - main[k + 1][1]);
      const len = S * (o.reach || 0.3) * (0.75 + r() * 0.45) * (1 - t * 0.45);
      twigs.push({ p: path(main[k][0], main[k][1], a0 + s * (0.6 + r() * 0.4), len, 3, -s * 0.06, r), w: 1.3 });
    }
  }
  for (const tw of twigs) twig(g, tw.p, tw.w, tw.w * 0.45, o.twigCol || 'rgba(78,62,46,1)');
  // leaves: collected first, drawn in a shuffled order with depth shading
  const L = [];
  for (const tw of twigs) {
    const p = tw.p;
    for (let k = 1; k < p.length; k++) {
      const per = o.perSeg || 1;
      for (let m = 0; m < per; m++) {
        const ax = Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]);
        const s = (k + m) % 2 ? 1 : -1, a = ax + s * (o.spread || 0.85) * (0.75 + r() * 0.5);
        const f = (m + 0.5) / per, x = p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f, y = p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f;
        const sc = 0.75 + r() * 0.5;
        L.push([x, y, a, o.len * sc, o.wid * sc]);
      }
    }
    const e = p[p.length - 1], q = p[p.length - 2];
    L.push([e[0], e[1], Math.atan2(e[1] - q[1], e[0] - q[0]) + (r() - 0.5) * 0.4, o.len * 1.05, o.wid * 1.05]);
  }
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  L.forEach((l, i) => {
    const pal = o.pal(r);
    // keep the clump inside a round outline (no leaves cut off at the card's edges)
    if (Math.hypot(l[0] - cx, l[1] - (Y + S / 2)) > 122 - l[3]) return;
    leaf(g, l[0], l[1], l[2], l[3], l[4], o.kind, pal, i / L.length, r);
  });
}

// Honey locust: twice-compound leaves, a rachis with many tiny paired leaflets. Airy, light yellow-green.
function locust(g, X, Y, r) {
  const S = 256, cx = X + S / 2, by = Y + S - 10;
  const items = [];
  for (const fa of [-0.5, 0, 0.5]) {
    const main = path(cx + (r() - 0.5) * 20, by, fa + (r() - 0.5) * 0.2, S * (0.8 - Math.abs(fa) * 0.15), 5, 0, r);
    twig(g, main, 2.2, 1.0, 'rgba(84,70,52,1)');
    for (let k = 1; k < main.length; k++) for (const s of [-1, 1]) {
      const a0 = Math.atan2(main[k][0] - main[k - 1][0], main[k - 1][1] - main[k][1]) + s * (0.7 + r() * 0.5);
      items.push(path(main[k][0], main[k][1], a0, 45 + r() * 25, 5, -s * 0.05, r));
    }
  }
  items.forEach((rach, n) => {
    g.strokeStyle = 'rgba(96,104,50,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(rach[0][0], rach[0][1]); for (const p of rach) g.lineTo(p[0], p[1]); g.stroke();
    for (let k = 1; k < rach.length; k++) {
      const ax = Math.atan2(rach[k][1] - rach[k - 1][1], rach[k][0] - rach[k - 1][0]);
      for (const s of [-1, 1]) for (const f of [0.3, 0.8]) {
        const x = rach[k - 1][0] + (rach[k][0] - rach[k - 1][0]) * f, y = rach[k - 1][1] + (rach[k][1] - rach[k - 1][1]) * f;
        leaf(g, x, y, ax + s * 1.05, 8 + r() * 3, 3 + r() * 0.8, 'ovate', [72 + r() * 10, 42 + r() * 10, 30 + r() * 8], 0.5 + 0.5 * n / items.length, r);
      }
    }
  });
}

// Conifer spray: a branchlet with side shoots, densely needled (spruce) or with long bundled needles (pine).
function needles(g, X, Y, r, pine) {
  const S = 256, cx = X + S / 2, by = Y + S - 10;
  const main = path(cx + (r() - 0.5) * 24, by, (r() - 0.5) * 0.25, S * 0.85, 8, 0, r);
  const shoots = [main];
  for (let i = 0; i < 10; i++) {
    const t = 0.1 + 0.8 * i / 10, k = Math.floor(t * (main.length - 1)), s = i % 2 ? 1 : -1;
    shoots.push(path(main[k][0], main[k][1], s * (0.75 + r() * 0.35), S * (0.36 + r() * 0.12) * (1 - t * 0.45), 4, -s * 0.08, r));
  }
  for (const p of shoots) twig(g, p, 2.2, 1, 'rgba(70,52,38,1)');
  shoots.forEach((p, n) => {
    for (let k = 1; k < p.length; k++) {
      const ax = Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]);
      const cnt = pine ? 9 : 24;
      for (let m = 0; m < cnt; m++) {
        const f = r(), x = p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f, y = p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f;
        const s = m % 2 ? 1 : -1, a = ax + s * (pine ? 0.45 + r() * 0.4 : 0.6 + r() * 0.7);
        const len = pine ? 28 + r() * 10 : 11 + r() * 5;
        const l = (pine ? 22 : 17) + r() * 9, d = 0.6 + 0.4 * (n === 0 ? 1 : r());
        g.strokeStyle = hsl(pine ? 100 + r() * 12 : 140 + r() * 18, 24 + r() * 10, l * d); g.lineWidth = pine ? 1.4 : 1.7;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      }
    }
  });
}

// Far-tier texture: a dense lumpy patch of tiny leaves with holes, as a crown looks from 200 m.
function crownPatch(g, X, Y, r, cone) {
  const S = 256, blobs = [];
  for (let i = 0; i < 10; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 62; blobs.push([X + S / 2 + Math.cos(a) * d, Y + S / 2 + Math.sin(a) * d, 30 + r() * 26]); }
  for (let i = 0; i < 3200; i++) {
    const b = blobs[i % blobs.length], a = r() * 6.283, d = Math.pow(r(), 0.6) * b[2];
    const x = b[0] + Math.cos(a) * d, y = b[1] + Math.sin(a) * d;
    if (Math.hypot(x - X - S / 2, y - Y - S / 2) > 112) continue;
    const up = 1 - (y - Y) / S, rim = d / b[2];
    const l = (cone ? 15 : 22) + 12 * up * (0.6 + 0.4 * rim) + r() * 8;
    leaf(g, x, y, r() * 6.283, 7 + r() * 5, 2.6 + r() * 1.6, 'ovate', [cone ? 135 + r() * 15 : 80 + r() * 14, cone ? 22 : 38 + r() * 10, l], 0.6 + 0.4 * rim, r);
  }
}

function bark(g, X, Y, W, H, r) {
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  g.fillStyle = '#6b6156'; g.fillRect(X, Y, W, H);
  // long vertical ridges and furrows (elm / oak bark), wrapping in x
  g.lineCap = 'round';
  for (let i = 0; i < 700; i++) {
    const x = X + r() * W, y = Y + r() * H, len = 40 + r() * 200, w = 1.5 + r() * 5, ph = r() * 6.283, amp = 2 + r() * 6;
    const dark = r() < 0.6;
    g.strokeStyle = dark ? `rgba(30,25,21,${0.3 + r() * 0.4})` : `rgba(${150 + r() * 40},${142 + r() * 34},${128 + r() * 30},${0.15 + r() * 0.2})`;
    g.lineWidth = dark ? w : w * 1.6;
    for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
      if (x + ox + 12 < X || x + ox - 12 > X + W) continue;
      g.beginPath(); for (let k = 0; k <= 8; k++) { const yy = y + oy - len / 2 + len * k / 8; g.lineTo(x + ox + Math.sin(ph + k * 0.8) * amp, yy); } g.stroke();
    }
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${90 + r() * 30},${100 + r() * 30},${60 + r() * 20},${0.08 + r() * 0.1})`; g.fillRect(X + r() * W, Y + r() * H, 6 + r() * 14, 10 + r() * 30); }
  g.restore();
}

// A cut-out picture as a texture whose smaller copies keep each cell's share of leaf. Plain mipmaps average the alpha
// away, so thin leaves and stalks shrink and then vanish with distance; here every level's alpha is scaled until as many
// of its texels pass the 0.5 cut as in the full picture. cells: [x, y, w, h] boxes; everything else is left as it is.
export function cutoutTexture(data, W, H, cells) {
  const levels = [{ data, width: W, height: H }], want = cells.map(([x, y, w, h]) => { let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) n += data[(j * W + i) * 4 + 3] > 127; return n / (w * h); });
  for (let k = 1, src = data, w0 = W, h0 = H; w0 > 1 || h0 > 1; k++) {
    const w = Math.max(1, w0 >> 1), h = Math.max(1, h0 >> 1), d = new Uint8Array(w * h * 4), out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      const x0 = Math.min(w0 - 1, x * 2), x1 = Math.min(w0 - 1, x * 2 + 1), y0 = Math.min(h0 - 1, y * 2) * w0, y1 = Math.min(h0 - 1, y * 2 + 1) * w0;
      const p = src[(y0 + x0) * 4 + c], q = src[(y0 + x1) * 4 + c], r = src[(y1 + x0) * 4 + c], s = src[(y1 + x1) * 4 + c];
      d[(y * w + x) * 4 + c] = c < 3 ? Math.sqrt((p * p + q * q + r * r + s * s) / 4) : (p + q + r + s + 2) >> 2;   // (colours averaged as light)
    }
    out.set(d);
    cells.forEach(([cx, cy, cw, ch], i) => {
      const x0 = cx >> k, y0 = cy >> k, x1 = Math.max(x0 + 1, (cx + cw) >> k), y1 = Math.max(y0 + 1, (cy + ch) >> k), hist = new Uint32Array(256);
      if (x1 > w || y1 > h) return;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hist[d[(y * w + x) * 4 + 3]]++;
      let t = 255, n = hist[255]; const goal = want[i] * (x1 - x0) * (y1 - y0); while (t > 24 && n < goal) n += hist[--t];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * w + x) * 4 + 3; out[o] = Math.min(255, d[o] * 128 / t); }
    });
    levels.push({ data: out, width: w, height: h }); src = d; w0 = w; h0 = h;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.mipmaps = levels; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
// the same from a canvas whose clear texels should take the plant's own mean colour (no dark fringes)
export function cutoutCanvas(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, m = [0, 0, 0]; let n = 0;
  for (let o = 0; o < d.length; o += 4) if (d[o + 3] > 200) { for (let c = 0; c < 3; c++) m[c] += d[o + c]; n++; }
  for (let o = 0; n && o < d.length; o += 4) { const a = d[o + 3] / 255; if (a < 1) for (let c = 0; c < 3; c++) d[o + c] = d[o + c] * a + m[c] / n * (1 - a); }
  const t = cutoutTexture(new Uint8Array(d.buffer), W, H, [[0, 0, W, H]]); t.flipY = true;
  return t;
}

export function paintAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = ATLAS;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, ATLAS, ATLAS);
  const at = (i) => [(i % 3) * 256, Math.floor(i / 3) * 256];
  // summer greens (HSL hue, sat, light), all far darker and greyer than a cartoon green
  const green = (h0, s0, l0) => (r) => r() < 0.06 ? [h0 - 22 + r() * 8, s0 + 12, l0 + 8] : [h0 + (r() - 0.5) * 14, s0 + (r() - 0.5) * 12, l0 + (r() - 0.5) * 9];
  const P = [
    [CELL.broad, { kind: 'ovate', len: 27, wid: 12, side: 4, perSeg: 2, reach: 0.3, pal: green(86, 40, 28) }],
    [CELL.broad2, { kind: 'ovate', len: 25, wid: 11, side: 5, perSeg: 2, reach: 0.28, spread: 0.95, pal: green(90, 38, 27) }],
    [CELL.elm, { kind: 'elm', len: 19, wid: 8.5, side: 5, perSeg: 3, reach: 0.3, spread: 1.15, pal: green(84, 38, 27) }],
    [CELL.elm2, { kind: 'elm', len: 18, wid: 8, side: 6, perSeg: 3, reach: 0.28, spread: 1.2, fan: 4, pal: green(88, 36, 26) }],
    [CELL.oak, { kind: 'oak', len: 30, wid: 13, side: 4, perSeg: 2, reach: 0.3, spread: 0.8, pal: green(92, 34, 25) }],
    [CELL.orn, { kind: 'ovate', len: 21, wid: 10, side: 5, perSeg: 2, reach: 0.28, pal: green(82, 42, 29) }],
    [CELL.maple, { kind: 'maple', len: 28, wid: 24, side: 4, perSeg: 2, reach: 0.3, spread: 0.9, pal: green(88, 40, 27) }],
  ];
  for (const [i, o] of P) {
    const [X, Y] = at(i), r = rng(1000 + i * 77);
    g.save(); g.beginPath(); g.rect(X + 5, Y + 5, 246, 246); g.clip();
    spray(g, X, Y, r, o);
    g.restore();
  }
  for (const [i, f] of [[CELL.locust, (X, Y, r) => locust(g, X, Y, r)], [CELL.spruce, (X, Y, r) => needles(g, X, Y, r, false)],
    [CELL.pine, (X, Y, r) => needles(g, X, Y, r, true)], [CELL.far, (X, Y, r) => crownPatch(g, X, Y, r, false)], [CELL.farCone, (X, Y, r) => crownPatch(g, X, Y, r, true)]]) {
    const [X, Y] = at(i), r = rng(2000 + i * 31);
    g.save(); g.beginPath(); g.rect(X + 5, Y + 5, 246, 246); g.clip(); f(X, Y, r); g.restore();
  }
  bark(g, 768, 0, 256, ATLAS, rng(7));

  // transparent texels take their cell's mean leaf colour (no dark fringes in the mips)
  const img = g.getImageData(0, 0, ATLAS, ATLAS), d = img.data;
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 3; cx++) {
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let y = cy * 256; y < cy * 256 + 256; y++) for (let x = cx * 256; x < cx * 256 + 256; x++) {
      const o = (y * ATLAS + x) * 4; if (d[o + 3] > 200) { sr += d[o]; sg += d[o + 1]; sb += d[o + 2]; n++; }
    }
    if (!n) continue; sr /= n; sg /= n; sb /= n;
    for (let y = cy * 256; y < cy * 256 + 256; y++) for (let x = cx * 256; x < cx * 256 + 256; x++) {
      const o = (y * ATLAS + x) * 4, a = d[o + 3] / 255;
      if (a < 1) { d[o] = d[o] * a + sr * (1 - a); d[o + 1] = d[o + 1] * a + sg * (1 - a); d[o + 2] = d[o + 2] * a + sb * (1 - a); }
    }
  }
  const cells = []; for (let i = 0; i < 12; i++) cells.push([...at(i), 256, 256]);
  return cutoutTexture(new Uint8Array(d.buffer.slice(0)), ATLAS, ATLAS, cells);
}
