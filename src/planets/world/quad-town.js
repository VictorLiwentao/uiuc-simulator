// The campus of Quad Kingdom: small brick halls round the lawn, with roofs to walk on and a copper cupola to climb, and raked piles of
// leaves that throw you up. Rules and places only; how they look is in quad-dress.js.
import { dir, V } from './land.js';
// [lat, lon, which brick]
export const HALLS = [[46, 333, 0], [51, 22, 1], [50, 118, 2], [33, 141, 0], [47, 212, 1], [27, 226, 2]].map(([a, b, k]) => ({ n: dir(a, b), k }));
export const LEAVES = ['#d9691c', '#e8a02a', '#b8421a', '#f0c23c', '#c8501c'];
export function town(w) {
  const S = w.S; S.halls = HALLS.map(({ n, k }) => {
    const s = w.siteOn(n, V(0, 1, 0)); s.box(0, 0, 10, 6, 5.2, { look: 'hall', hue: k, lo: -2 }); s.box(0, 4, 3.4, 2, 2.5, { look: 'porch', lo: -2 }); s.box(3.4, 3.7, 1.7, 1.4, 3.9, { look: 'balcony', lo: 3.4 }); s.cyl(0, 0, 1.15, 7.6, { lo: 5, look: 'cupola' });
    for (let i = 0; i < 4; i++) w.leaf(s.p(i < 2 ? -3.6 + i * 1.6 : 0.6 + i * 1, 6.1, 0)); w.leaf(s.p(0, 10.6, 0)); return s;
  });
  // the piles: [site, x, z]
  const E = S.elms, L = S.lawn, at = [[E, -6, -14], [E, 8, 4], [E, -8, 3], [E, -3, 17], [L, 11, -11], [L, -12, 11], [L, 11, 12]]; for (const i of [0, 1, 3, 4]) at.push([S.halls[i], i % 2 ? 7.2 : -7.2, 2.4]);
  S.piles = at.map(([s, x, z], i) => { const q = s.at(x, z, i * 50); q.cyl(0, 0, 1.45, 0.7, { look: 'none', bounce: 13.5, nosafe: true, onland(W, o) { W.fx('burst', q.p(0, 1, 0), { n: 34, c: LEAVES, sp: 5 }); void o; } }); return q; });
  for (const q of S.piles) for (const h of [2.8, 4.2]) w.leaf(q.p(0, h, 0));
}
