// The campus of Quad World: small brick halls round the lawn with red ivy up their backs, roofs to run over and a copper cupola to come
// out on, and raked heaps of leaves. Rules and places only; how they look is in quad-dress.js.
import { dir, V } from './land.js';
// [lat, lon, which brick]
export const HALLS = [[46, 333, 0], [51, 22, 1], [50, 118, 2], [33, 141, 0], [47, 212, 1], [27, 226, 2]].map(([a, b, k]) => ({ n: dir(a, b), k }));
export const LEAVES = ['#d9691c', '#e8a02a', '#b8421a', '#f0c23c', '#c8501c'];
export function town(w) {
  const S = w.S, B = w.bed; S.halls = HALLS.map(({ n, k }, i) => {
    // (they turn their backs to the lawn: the ivy is what you see from there)
    const s = w.siteOn(n, V(0, -1, 0)), old = i === 1, H = old ? 8.6 : 5.2; s.box(0, 0, 10, 6, H, { look: 'hall', hue: k, lo: -2, slick: true }); s.box(0, 4, 3.4, 2, 2.5, { look: 'porch', lo: -2 }); s.box(3.4, 3.7, 1.7, 1.4, 3.9, { look: 'balcony', lo: 3.4 }); s.cyl(0, 0, 1.15, H + (old ? 5.4 : 2.4), { lo: H - 0.2, look: 'cupola', tall: old });
    const w0 = B.wall(s, old ? 0 : -1.5, -3, 180, old ? 7.4 : 5.4, 0.1, H, { seed: i }); for (const x of old ? [-3.2, 3.2] : [3]) B.on(s.box(x, 0, 2.6, 4, H + 0.35, { lo: H - 0.1, look: 'planter' }), { h: 0.35, seed: i }); for (let j = 1; j < 4; j++) w.leaf(s.p(old ? 0 : -1.5, j * H / 4, -4)); w.leaf(s.p(0, H + (old ? 8 : 4.8), 0));
    if (old) { S.old = { s, wall: w0, H }; for (let j = 0; j < 4; j++) w.leaf(s.p(3.2 - j * 0.8, H + 2 + j * 1.3, 0)); w.goal({ id: 'house', name: 'Red to the Roof', hint: 'The old hall by the lawn. Straight up the ivy, and out on top of its little tower.', p: s.p(0, H + 6.9, 0), at: (W) => (W.body.h > s.y0 + 3 ? s.p(0, H + 6.9, 0) : s.p(0, 1.2, -3.6)) }); } return s;
  });
  // the piles: [site, x, z]
  const E = S.elms, at = [[E, -4, -8], [E, 8, 6.5], [E, -3, 20]]; for (const i of [0, 2, 3, 4]) at.push([S.halls[i], i % 2 ? 7.6 : -7.6, 2.4]);
  S.piles = at.map(([s, x, z], i) => { const q = s.at(x, z); B.disc(s, x, z, 2, { h: 1.05, heap: true, seed: i + 60 }); return q; }); for (const q of S.piles) for (const h of [2.8, 4.2]) w.leaf(q.p(0, h, 0));
}
