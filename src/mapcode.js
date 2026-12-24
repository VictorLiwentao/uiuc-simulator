// The campus map in fewer bytes. Places are written as steps from the one before (most neighbours are a few metres apart,
// so the numbers are short and alike, which gzip likes), and lists of records column by column. shut() when the game is built
// (tools/lay.mjs), open() on the page and in the ground's thread (data.js, ground-worker.js); a map that was never shut
// goes through open() as it is. Both work in place, and give back exactly what went in (tools/lay.mjs checks).
const near = (v) => Math.round(v * 1000) / 1000;

// every outline and line of the map, and how many of its numbers are places, in the order they are written
function* lines(w) {
  for (const r of w.roads) yield [r[2], r[2].length];
  for (const a of w.areas) { yield [a[1], a[1].length]; for (const h of a[2] || []) yield [h, h.length]; }
  for (const b of w.b) { if (typeof b[0][0] === 'number') yield [b[0], b[0].length]; if (Array.isArray(b[8])) yield [b[8], 2]; }   // (b[8]: the rectangle round it, middle first)
  for (const l of w.water) yield [l[1], l[1].length];
  for (const l of w.rail) yield [l, l.length];
  if (w.street) for (const p of Object.values(w.street.turns || {})) yield [p, p.length];
  for (const a of w._aprons || []) yield [a.flat, a.flat.length];
}
// the long lists of records: [whose, name, numbers a record, which of them each is written as a step from: 0 none (written
// as it is), 1 the same number one record back, 2 the number before it in the record, 3 that number one record back]
const LISTS = [
  [(w) => w, 'trees', [1, 1, 1, 0]], [(w) => w, '_corners', [1, 0, 3, 2, 0]], [(w) => w.street, 'curbs', [1, 0, 3, 2, 0]],
  [(w) => w._net, 'joins', [1, 0, 1, 0]], [(w) => w._net, 'indoor', [1]],
  [(w) => w.street, 'hydrants', [1, 1, 1]], [(w) => w.street, 'meters', [1, 1, 1]], [(w) => w.street, 'stops', [1, 1, 1, 0]],
];
const from = (a, i, n, how) => (how === 1 ? (i >= n ? a[i - n] : 0) : how === 2 ? a[i - 1] : how === 3 ? (i >= n ? a[i - n + 1] : 0) : 0);

export function shut(w) {
  let x = 0, z = 0;
  for (const [f, n] of lines(w)) {
    const x0 = f[0], z0 = f[1];
    for (let i = n - 2; i >= 2; i -= 2) { f[i] = near(f[i] - f[i - 2]); f[i + 1] = near(f[i + 1] - f[i - 1]); }
    f[0] = near(x0 - x); f[1] = near(z0 - z); x = x0; z = z0;
  }
  for (const [whose, name, hows] of LISTS) {
    const o = whose(w), a = o && o[name], n = hows.length; if (!a) continue;
    o[name] = { n, cols: hows.map((how, c) => { const l = []; for (let i = c; i < a.length; i += n) l.push(near(a[i] - from(a, i, n, how))); return l; }) };
  }
  w._shut = 1; return w;
}
export function open(w) {
  if (!w._shut) return w;
  let x = 0, z = 0;
  for (const [f, n] of lines(w)) {
    f[0] = x = near(f[0] + x); f[1] = z = near(f[1] + z);
    for (let i = 2; i < n; i += 2) { f[i] = near(f[i] + f[i - 2]); f[i + 1] = near(f[i + 1] + f[i - 1]); }
  }
  for (const [whose, name, hows] of LISTS) {
    const o = whose(w), s = o && o[name], n = hows.length; if (!s || !s.cols) continue;
    const a = o[name] = new Array(s.cols[0].length * n);
    for (let i = 0, r = 0; i < a.length; i += n, r++) for (let c = 0; c < n; c++) a[i + c] = near(s.cols[c][r] + from(a, i + c, n, hows[c]));
  }
  delete w._shut; return w;
}
