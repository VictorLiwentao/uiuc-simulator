// Quad World: the first big world. Autumn, golden hour, and you are a squirrel. Everything here is one idea, leaves you can dive into
// (leaves.js), shown where nothing can go wrong, then higher, then turned round (docs/quad-world.md has the plan).
//   top      the Great Lawn, where you start: everything can be seen from it or over its edge. In its middle a dry fountain
//   south    the Giant Elms (lat 20, lon 0)       east  the Brick Canyon (lon 85)     north  the Copper Dome (lat 12, lon 185)
//   west     the Goose Pond (lon 290)             below the Creek goes all the way round; the Book Stacks (lat -50, lon 240)
//   bottom   the Squirrel King's bell tower
// Rules and places only; quad-look.js has how it looks.
import * as THREE from 'three';
import { dir, V, smooth, noise, Line } from './land.js';
import { QuadKing } from './quad-king.js';
import { town, HALLS, LEAVES } from './quad-town.js';
import { toys } from './toys.js';
const R = 64, D = Math.PI / 180, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const away = (d, c) => Math.acos(cl(d.dot(c), -1, 1)) * R;

// ---- the lie of the land
export const AT = { lawn: dir(90, 0), elms: dir(20, 0), dome: dir(12, 185), pond: dir(0, 290), books: dir(-50, 240), tower: dir(-84, 20), shop: dir(66, 250), mast: dir(47, 247) };
export const canyon = new Line([dir(47, 80), dir(36, 88), dir(24, 80), dir(10, 90), dir(-3, 84), dir(-13, 92)], R), creek = new Line([[-24, 0], [-31, 35], [-25, 75], [-33, 110], [-24, 150], [-30, 190], [-22, 225], [-27, 262], [-20, 295], [-29, 330]].map(a => dir(...a)), R, true);
const walks = [new Line([dir(70, 0), dir(48, 4), dir(34, 0)], R), new Line([dir(70, 90), dir(57, 84), dir(49, 80)], R), new Line([dir(70, 185), dir(48, 182), dir(30, 185)], R), new Line([dir(70, 285), dir(45, 280), dir(20, 290)], R), new Line([dir(-7, 185), dir(-24, 178), dir(-45, 200), dir(-50, 224)], R), new Line([dir(0, 14), dir(-20, 30), dir(-45, 40), dir(-68, 30)], R), new Line([dir(-60, 262), dir(-70, 300), dir(-74, 350)], R),
  new Line([dir(21, 15), dir(14, 34), dir(17, 54), dir(20, 66)], R), new Line([dir(14, 163), dir(4, 142), dir(2, 120), dir(-6, 104)], R), new Line([dir(20, -16), dir(13, -36), dir(5, -58)], R), new Line([dir(17, 205), dir(22, 226), dir(36, 240)], R)];
const plaza = [[AT.lawn, 8.2], [AT.dome, 19], [AT.shop, 3.4], [AT.tower, 12]];
export function height(d) {
  let h = (noise(d.x * 3.1 + 5, d.y * 3.1, d.z * 3.1) - 0.5) * 5 + (noise(d.x * 7 + 1, d.y * 7 + 9, d.z * 7) - 0.5) * 1.8; const calm = (c, r, e, y = 0) => { const a = away(d, c); if (a < r + e) h = y + (h - y) * smooth(r, r + e, a); };
  calm(AT.lawn, 24, 12); calm(AT.elms, 23, 9); calm(AT.books, 15, 8, 0.5); calm(AT.shop, 4, 5); calm(AT.mast, 5, 6, 1); for (const q of HALLS) calm(q.n, 9, 6, 0.6); calm(AT.pond, 16, 8, 0.4);
  { const a = away(d, AT.pond); h -= 2.6 * smooth(8.5, 5, a); }
  { const a = away(d, AT.dome); if (a < 30) h = 4 + (h - 4) * smooth(19.5, 25.5, a); }
  { const [a] = creek.near(d); if (a < 16) { h = -0.2 + (h + 0.2) * smooth(5, 15, a); h -= 3 * smooth(4.4, 2.2, a); } }
  { const [a, u] = canyon.near(d); if (a < 17) { const rim = 2.6, w = 5.2 + 1.2 * Math.sin(u * 17), deep = 12 * smooth(0, 0.16, u) * (1 - 0.35 * smooth(0.86, 1, u)); h = rim + (h - rim) * smooth(9, 16, a); h -= deep * smooth(w + 2.9, w, a); } }
  { const a = away(d, AT.tower); if (a < 26) h = 7 + (h - 7) * smooth(12, 24, a); }
  return h;
}
export function paint(d) { let e = 9; for (const w of walks) e = Math.min(e, w.near(d)[0] - 1.25); const a = away(d, AT.lawn); if (a < 26) { e = Math.min(e, Math.abs(a - 19.5) - 1.0); for (const n of [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]]) e = Math.min(e, a < 21 ? Math.abs(d.x * n[0] + d.z * n[1]) * R - 1.0 : 9); } for (const [c, r] of plaza) e = Math.min(e, away(d, c) - r); const [c, u] = canyon.near(d); let s = c - 5.3 - 1.2 * Math.sin(u * 17); s = Math.min(s, creek.near(d)[0] - 4.1, away(d, AT.pond) - 8.2); const cw = 5.2 + 1.2 * Math.sin(u * 17), open = smooth(0.0, 0.05, u); return [Math.min(9, e), Math.min(9, s), open > 0 ? c - cw - 2.7 * open : 9]; }
export const water = (d) => { if (creek.near(d)[0] < 5.5) return -1.15; return away(d, AT.pond) < 9 ? -0.75 : -1e9; };

export const rules = {
  id: 'quad', picture: { lat: 34, lon: 112, d: 3.5, fov: 52 }, name: 'Quad World', hero: 'hero', leaves: true, R, bpm: 104, drop: 9, height, paint, water, ground: { base: { kind: 'grass' }, path: { kind: 'brick' }, second: { kind: 'dirt' } },
  // in this order the arrow leads you: every place shows its idea where nothing can go wrong, then higher, then with a twist
  order: ['morning', 'loose', 'class', 'house', 'first', 'shop', 'nest', 'pads', 'vines', 'race', 'dome', 'organ', 'alley', 'chimney', 'wind', 'geese', 'rails', 'books', 'shelf', 'king'],
  // thrown out of the leaves right under a goose: that goose has had enough
  burst(w) { const b = w.body; for (const g of w.geese) if (!g.out && g.w.pos.distanceTo(b.pos) < 2.4) w.gooseOut(g); if (w.king) w.king.under(w); },
  build(w) {
    const land = w.land, B = w.bed, pt = (d, h = 0) => d.clone().multiplyScalar(R + land.gd(d) + h), line = (s, pts) => new Line(pts.map(([x, z]) => s.d(x, z)), R);
    // a platform whose whole top is leaves: a treetop, a basin, a shelf
    const leafy = (s, o = {}) => B.on(s, o);
    // golden leaves along the flight from a to b, `high` over the straight line
    const flightLeaves = (a, b, high, n) => w.leaves(a, b, n, high);
    // ================================================================ the Great Lawn
    const lawn = w.siteOn(AT.lawn, V(0, 0, 1)); w.start = lawn.at(0, -20, 0); w.S = { lawn };
    // you come down in a heap, and before it a drift of leaves lies all the way to the fountain
    w.S.bed0 = B.disc(lawn, 0, -20, 3.4, { h: 1.15, heap: true }); w.S.drift = B.strip(line(lawn, [[0, -18.4], [1.9, -15.4], [-1.6, -11.6], [0, -8.2]]), 0, 1, 3.6);
    w.leafLine(line(lawn, [[0, -17.6], [1.9, -15.4], [-1.6, -11.6], [0, -8.6]]), 7, 0.95, 0.05, 0.98);
    // the fountain: three basins, one over the other, dry and full of leaves. Out of one, into the next, each time higher
    { const bowl = (r, h, lo, i) => leafy(lawn.cyl(0, 0, r, h, { lo, look: 'basin', i, soft: i > 0 }), { h: 0.4, over: 0.25 }); w.S.bowls = [bowl(7.2, 0.75, -0.6, 0), bowl(4.0, 4.1, 3.2, 1), bowl(2.5, 8.3, 7.5, 2)]; lawn.cyl(0, 0, 1.25, 12.6, { lo: 11.9, look: 'finial', soft: true }); w.S.finial = w.solids.at(-1);
      flightLeaves(lawn.p(0, 1.6, -6), lawn.p(0, 5, -3), 1.4, 4); flightLeaves(lawn.p(1.6, 5, -2.8), lawn.p(0.6, 9.4, -1.6), 1.6, 4); flightLeaves(lawn.p(-0.6, 9.4, -1.6), lawn.p(-0.2, 13.4, -0.6), 1.2, 4); w.goal({ id: 'morning', name: 'Top of the Morning', hint: 'Into the leaves, and jump. The fountain has three basins: out of one, into the next.', p: lawn.p(0, 14.2, 0), at: (W) => (W.body.h > 0.6 || W.body.pos.distanceTo(lawn.p(0, 0, 0)) < 9 ? lawn.p(0, 14.2, 0) : lawn.p(0, 1.4, -7)) }); }
    // four big heaps in a ring, a burst apart
    { const at = [[10.5, 5], [6.8, 14.2], [-6.8, 14.2], [-10.5, 5]], spots = at.map(([x, z], i) => { const q = lawn.at(x, z), o = B.disc(lawn, x, z, 2.5, { h: 1.35, heap: true, seed: i }), S = { p: q.p(0, 0.5, 0), s: {} }; o.onin = (W) => { if (S.s.spot) W.spot(...S.s.spot); }; return S; }); for (let i = 0; i < 3; i++) flightLeaves(spots[i].p.clone().setLength(R + 2.4), spots[i + 1].p.clone().setLength(R + 2.4), 3.6, 5); w.heaps = spots; w.goal({ id: 'loose', kind: 'touch', spots, name: 'Loose Leaves', hint: 'Four great heaps on the lawn. Out of one and into the next.', p: lawn.p(0, 1.8, 11), tune: 'heaps' }); }
    // eight lamps round the lawn, each with the next note of a scale, and a ring of leaves that runs past them all
    { const spots = [], ring = (a) => lawn.d(Math.sin(a * D) * 16.2, Math.cos(a * D) * 16.2); for (let i = 0; i < 8; i++) { const a = (180 - 40 - i * 40) * D, r = 18.1, q = lawn.at(Math.sin(a) * r, Math.cos(a) * r); q.cyl(0, 0, 0.14, 3.2, { look: 'lamp8', thin: true }); spots.push({ p: q.p(0, 0, 0), top: q.p(0, 3.4, 0), r: 3 }); }
      for (let i = 0; i < 4; i++) { const a0 = 150 - i * 80, l = []; for (let k = 0; k <= 8; k++) l.push(ring(a0 - k * 8.4)); const L = new Line(l, R); B.strip(L, 0, 1, 2.8, { seed: i }); w.leafLine(L, 4, 0.95, 0.12, 0.9); } w.lamps = spots; w.goal({ id: 'class', kind: 'touch', spots, name: 'Lights On for Class', hint: 'Eight lamps round the lawn have gone out. The leaves run past them all.' }); }
    w.goal({ id: 'first', kind: 'chase', name: 'First Come, First Squirrel', hint: 'Somebody on the lawn has a piece and will not share. They tire. You don\'t.', from: lawn.d(13, 9).multiplyScalar(R + 0.1), fast: 6.4, slips: 1, keep: { p: lawn.p(0, 0, 0), r: 21 } });
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * D, s = lawn.at(Math.sin(a) * 23, Math.cos(a) * 23, i * 60 + 30); s.box(0, 0, 0.64, 1.9, 0.47, { look: 'bench', turn: 90 }); s.cyl(2.2, 0.4, 0.13, 3.4, { look: 'lamp', thin: true }); }
    // four whirls on the edge throw you to the four quarters
    const gust = (s, to, name, high, o = {}) => { s.cyl(0, 0, 1.4, 0.3, { launch: { to, high }, look: 'gust', same: 'gust', ...o }); if (name) w.sign(s.at(2.6, 0).p(0, 0, 0), `Into the whirl: ${name}`); return s; }, post = (lon, to, name, high) => gust(w.site(63.5, lon + 9), to, name, high);
    // the leaf shop
    const shop = w.siteOn(AT.shop, V(0, 1, 0)); shop.box(0, 1.2, 3.2, 1.2, 1.05, { look: 'stall' }); w.goal({ id: 'shop', kind: 'bank', cost: 30, name: 'Thirty Leaves, No Refunds', hint: 'The little shop at the edge of the lawn takes golden leaves.', p: shop.p(0, 1.9, 0.2) }); w.shopkeeper = { pos: shop.p(0, 0.2, 2.1), up: shop.n.clone(), fwd: shop.e2.clone().negate(), speed: 0, critter: 'keeper', anim: 'sit' }; w.actors = [w.shopkeeper];
    // a small telescope that looks at the Four Moons
    const scope = w.site(66, 120); scope.cyl(0, 0, 1.5, 0.35, { look: 'scope' }); w.goal({ id: 'moons', kind: 'custom', name: 'Four Moons, One Evening', hint: 'Finish the Four Moons (on the star map), and look here again.', p: scope.p(1.9, 1.4, -0.6) }); w.moons = scope;

    // ================================================================ the Giant Elms
    const E = w.siteOn(AT.elms, V(0, 1, 0)); w.S.elms = E; w.giants = []; const giant = (x, z, r, h, o = {}) => { const s = E.at(x, z); s.cyl(0, 0, r, h, { look: 'trunk', thin: false, slick: true }); w.giants.push({ s, r, h, ...o }); return s; };
    // the tallest: round and round it goes the ivy. Halfway a shelf of leaves, and on top a nest
    const T = giant(0, 0, 2.3, 27, { tall: true }); B.round(T, 2.3, 0, 360, 0.2, 7.9); w.S.shelf = leafy(T.cyl(0, 0, 4.5, 8, { lo: 7.4, look: 'crown', soft: true, flat: true }), { look: 'crown', h: 0.5, drop: 1.3 });
    w.S.ivyT = [B.round(T, 2.3, 100, 260, 10.2, 16.4), B.round(T, 2.3, 220, 380, 14.2, 21), B.round(T, 2.3, 340, 520, 18.8, 26.4)]; w.S.nestS = T.cyl(0, 0, 3.4, 26.6, { lo: 25.8, look: 'nest', soft: true }); T.cyl(0, 0, 1.2, 34, { lo: 26.7, look: 'none', slick: true });
    { const c = (a, y) => T.p(Math.sin(a * D) * 3.1, y, Math.cos(a * D) * 3.1); for (const [a, y] of [[180, 2], [180, 4], [180, 6], [180, 11.5], [180, 13.2], [215, 15], [250, 16.4], [290, 17.8], [325, 19.4], [360, 20.6], [395, 22], [430, 23.6], [460, 25.2]]) w.leaf(c(a, y)); }
    w.goal({ id: 'nest', name: 'The Long Way Up', hint: 'The tallest elm. Ivy is leaves, too: go right up it.', p: T.p(0, 28, -2.3), at: (W) => (W.body.h > E.y0 + 1 ? T.p(0, 28, -2.3) : T.p(0, 1.5, -3.2)) });
    // and down again: a plank out of the nest, and thirty metres below it a heap. Who falls far is thrown far
    { const P = T.at(0, 0, 180); P.box(0, 4.6, 0.8, 4, 26.7, { lo: 26.5, look: 'plank', soft: true }); w.S.deep = B.disc(E, 0, -13.5, 3.9, { h: 1.6, heap: true, seed: 7, look: 'leaf' }); const g = E.at(0, -13.5); for (let i = 0; i < 9; i++) { const u = i / 8; w.leaf(T.p(0, 26.2 - 23 * u * u, -7.4 - 6 * u)); } w.goal({ id: 'pads', name: 'The Long Way Down', hint: 'From the nest there is a plank. Under it, far under it, a heap of leaves. Then jump.', p: g.p(0, 12.6, 0), at: (W) => (W.body.h > E.y0 + 20 || (W.bed.in === w.S.deep || W.body.h > E.y0 + 3 && W.body.pos.distanceTo(g.p(0, 6, 0)) < 9) ? g.p(0, W.body.h > E.y0 + 20 ? 1 : 12.6, 0) : T.p(0, W.body.h > E.y0 + 1 ? 28 : 1.5, -3)) }); }
    // four more in a ring, and their crowns are leaves as well: up the first, and then from treetop to treetop
    { const at = [[-11, -5, 11], [-9.5, 7.6, 13], [3, 11.6, 15.2], [12.2, 3.4, 17.4]], C = w.S.crowns = at.map(([x, z, h], i) => { const r = 1.55 + 0.08 * i, s = giant(x, z, r, h - 0.6, { crown: h }); return leafy(s.cyl(0, 0, 4.9, h, { lo: h - 0.8, look: 'crown', soft: true, seed: i }), { look: 'crown', h: 0.9, drop: 2.6 }); }); const top = (i, up, dx = 0, dz = 0) => E.at(at[i][0] + dx, at[i][1] + dz).p(0, at[i][2] + up, 0); w.S.ivyA = B.round(w.giants[1].s, 1.55, 0, 360, 0.2, 10.4); for (let i = 1; i < 6; i++) w.leaf(w.giants[1].s.p(-Math.sin(0.9) * 2.4, i * 1.8, -Math.cos(0.9) * 2.4)); for (let i = 0; i < 3; i++) flightLeaves(top(i, 2), top(i + 1, 2), 2.6, 5); w.goal({ id: 'vines', name: 'Vine and Dandy', hint: 'Four elms in a ring. Up the ivy of the first, then from treetop to treetop.', p: top(3, 5), at: (W) => (W.body.h > E.y0 + 9 ? top(3, 5) : w.giants[1].s.p(-2.2, 1, -1.6)) }); void C; }
    // the race: from the elms, up over the lawn and down to the dome, most of it under leaves
    { const l = new Line([dir(35, 24), dir(48, 40), dir(60, 70), dir(64, 120), dir(52, 155), dir(38, 172), dir(33, 185)], R), path = []; for (let i = 0; i <= 14; i++) path.push(pt(l.at(i / 14), 0.05)); w.goal({ id: 'race', kind: 'race', name: 'Bushy versus Everybody', hint: 'By the elms somebody wants to race. Under the leaves you are quicker than on foot.', path, speed: 9.3, near: 3.6, talk: 'To the dome! Leaves are quicker than legs' }); w.S.race = l; for (let i = 0; i < 6; i++) { const u = 0.035 + i * 0.156; B.strip(l, u, u + 0.118, 3.4, { seed: i, side: 0 }); w.leafLine(l, 3, 0.95, u + 0.02, u + 0.1); } }

    // ================================================================ the Brick Canyon
    const cs0 = (u, x = 0, turn = 0) => { const d = canyon.at(u), t = canyon.at(Math.min(1, u + 0.02)).sub(canyon.at(Math.max(0, u - 0.02))); const s = w.siteOn(d, t); return x || turn ? s.at(x, 0, turn) : s; }; w.S.canyon = cs0;
    // giant acorns roll down it. Under the leaves they roll right over you
    { const l = []; for (let i = 0; i <= 16; i++) l.push(pt(canyon.at(0.2 + 0.42 * i / 16), 0)); w.roller(l, { r: 1.25, v: 8, every: 5.6 }); w.roller(l, { r: 1.0, v: 8, every: 5.6, phase: 2.8 }); w.S.hides = [0.575, 0.5, 0.425, 0.35, 0.275].map((u, i) => { const o = B.disc(cs0(u), i % 2 ? 1 : -1, 0, 2.3, { h: 0.95, heap: true, seed: i + 9 }); w.leaf(cs0(u).p(i % 2 ? 1 : -1, 2.2, 0)); return { u, x: i % 2 ? 1 : -1, o }; }); for (let i = 0; i < 4; i++) cs0(0.31 + i * 0.075, i % 2 ? 4.6 : -4.6).cyl(0, 0, 1.4, 1.5, { look: 'rubble' }); }
    w.goal({ id: 'alley', name: 'Acorn Alley', hint: 'At the high end of the canyon, where the acorns come from. Under the leaves they cannot touch you.', p: cs0(0.175).p(0, 1.3, 0) }); w.leafLine(new Line([canyon.at(0.6), canyon.at(0.45), canyon.at(0.3), canyon.at(0.22)], R), 9, 1);
    // a chimney: two walls with ivy, first one, then the other
    { const s = cs0(0.72, -2.9, 90); w.S.chimney = s; s.box(-2.9, 0, 1.4, 5, 14.2, { look: 'brick', slick: true }); s.box(2.9, 0, 1.4, 5, 13.2, { look: 'brick', slick: true }); s.box(0, 2.9, 7.2, 0.9, 15.6, { look: 'brick', slick: true }); s.box(5.8, 0, 4.6, 5, 13.2, { lo: 12.6, look: 'plank' }); w.S.chim = [B.wall(s, -2.2, 0, 90, 4.4, 0.2, 5.4), B.wall(s, 2.2, 0, -90, 4.4, 3.6, 9.2), B.wall(s, -2.2, 0, 90, 4.4, 7.4, 12, { over: false }), B.wall(s, 2.2, 0, -90, 4.4, 10.4, 13.2)]; for (const [x, y] of [[-1.5, 2], [-1.5, 4.2], [0, 6], [1.5, 7.4], [0, 9.8], [-1.5, 11], [0, 12.6]]) w.leaf(s.p(x, y, 0)); w.goal({ id: 'chimney', name: 'Chimney Sweep', hint: 'Two walls of ivy, face to face. Up one, and over to the other.', p: s.p(6.2, 14.6, 0) }); }
    // whirls: from column to column over the deep end
    { const f = [0.785, 0.885].map((u, i) => cs0(u, [0, 0.6][i])), isl = (s, H, o) => { const h = H - s.y0; return leafy(s.box(0, 0, 4, 3.8, h, { lo: h - 0.6, look: 'loose', soft: true, ...o }), { h: 0.4 }); }, end = cs0(0.975, 0); w.wind(f[0], 2.7, 0, 7 - f[0].y0, 7); w.S.isl = [isl(cs0(0.837, 0.3), 2.2, {}), isl(cs0(0.935, 0.2), 6.4, {}), isl(end, 7.4, {})]; w.wind(f[1], 2.7, 0, 11 - f[1].y0, 7); w.goal({ id: 'wind', name: 'The Wind Knows', hint: 'At the low end of the canyon. Step into the whirl, and lean to where you want to go.', p: end.p(0, 9.4 - end.y0, 0), at: (W) => (W.body.h > 0 ? end.p(0, 9.4 - end.y0, 0) : f[0].p(0, 1, 0)) }); for (const h of [2, 5, 8, 10]) w.leaf(f[0].p(0, h, 0)); for (const h of [3, 5.5, 8]) w.leaf(f[1].p(0, h - f[1].y0, 0)); w.S.wind = f; }
    // two bridges over it, rim to rim
    for (const u of [0.38, 0.56]) { const q = cs0(u, 0, 90), h = [-1, 1].map(k => land.gd(q.d(0, k * 11.5)) - q.y0 + 0.08 - 11.5 * 11.5 / 2 / R); q.ramp(0, 0, 2.6, 23, h[0], h[1], { thick: 0.35, look: 'bridge', surf: 'wood' }); w.leaves(q.p(0, (h[0] + h[1]) / 2 + 1, -7), q.p(0, (h[0] + h[1]) / 2 + 1, 7), 5); }

    // ================================================================ the Copper Dome
    const Dm = w.siteOn(AT.dome, V(0, 1, 0)); w.S.dome = Dm; const HR = 11.2, HH = 11; for (let i = 1; i < 18; i++) Dm.put('box', Math.sin(i * 20 * D) * HR, Math.cos(i * 20 * D) * HR, { w: 2.02, l: 0.45, h: HH, lo: -2, turn: i * 20, look: 'wall', i, see: false, slick: true });
    Dm.put('box', 0, HR, { w: 2.02, l: 0.45, h: HH, lo: 4.6, turn: 0, look: 'wall', i: 0, slick: true });
    // up the ivy, into the gutter that goes round it, and over the copper to the little lantern
    w.S.gutter = leafy(Dm.cyl(0, 0, 12.1, HH + 0.7, { lo: HH, look: 'roof' }), { h: 0.35, r0: 9.8, ring: true }); w.S.tiers = [[9.6, 13.3], [7.6, 15.0], [5.4, 16.6]].map(([r, h], i) => Dm.cyl(0, 0, r, h, { lo: i ? h - 1.9 : HH + 0.6, look: 'tier', i })); w.S.cap = leafy(Dm.cyl(0, 0, 3.4, 18, { lo: 16.4, look: 'tier', i: 3 }), { h: 0.35, r0: 1.4, ring: true }); Dm.cyl(0, 0, 1.4, 22, { lo: 17.6, look: 'lantern' });
    w.S.ivyD = [32, 212].map(a => B.round(Dm, 11.75, a, a + 36, 0, 11.7, { in: 1.6, up1: 6.5 })); for (const a of [50, 230]) for (const y of [2, 5, 8]) w.leaf(Dm.p(Math.sin(a * D) * 12.9, y, Math.cos(a * D) * 12.9)); for (let i = 0; i < 9; i++) { const a = (70 + i * 16) * D; w.leaf(Dm.p(Math.sin(a) * 10.9, HH + 1.7, Math.cos(a) * 10.9)); } flightLeaves(Dm.p(Math.sin(210 * D) * 10.8, 13, Math.cos(210 * D) * 10.8), Dm.p(Math.sin(210 * D) * 5, 17.6, Math.cos(210 * D) * 5), 1.6, 5);
    w.goal({ id: 'dome', name: 'Over the Dome', hint: 'Up the ivy, into the gutter, and over the copper to the little lantern.', p: Dm.p(0, 23.4, 0), at: (W) => (W.body.h > 6 ? Dm.p(0, 23.4, 0) : Dm.p(Math.sin(50 * D) * 13, 5.5, Math.cos(50 * D) * 13)) });
    // inside: heaps on the floor, and trays of leaves that go round over them, one storey over the other
    { Dm.cyl(0, 0, 2.1, 8.2, { look: 'pillar' }); for (let i = 0; i < 3; i++) B.disc(Dm, Math.sin((i * 120 + 60) * D) * 5.4, Math.cos((i * 120 + 60) * D) * 5.4, 2.0, { h: 1.1, heap: true, seed: i + 20 }); w.S.trays = []; for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) w.S.trays.push(leafy(Dm.cyl(0, 0, 2.0, 2.7 + i * 2.9, { lo: 2.3 + i * 2.9, look: 'tray', soft: true, arm: 5.4, same: 'tray', move(s, T0) { turnTo(s, T0.t * (i ? -0.2 : 0.2) + k * 2.094 + i, 5.4); } }), { h: 0.3 })); w.goal({ id: 'organ', name: 'Under the Dome', hint: 'Inside. Out of a heap, into a tray as it comes by, and up again.', p: Dm.p(0, 9.7, 0), at: (W) => (W.body.pos.distanceTo(Dm.p(0, 0, 0)) < 12 ? Dm.p(0, 9.7, 0) : Dm.p(0, 1, 9)) }); for (let i = 0; i < 6; i++) { const a = i * 60 * D; w.leaf(Dm.p(Math.sin(a) * 5.4, 2 + (i % 2) * 2.9, Math.cos(a) * 5.4)); } }

    // ================================================================ the Goose Pond
    // leaves lie all round it. Come up under a goose
    { const P = w.siteOn(AT.pond, V(0, 1, 0), 0); w.S.pond = P; for (let i = 0; i < 6; i++) { const a = i * 60 * D + 0.4; w.goose(P.d(Math.sin(a) * 13, Math.cos(a) * 13).multiplyScalar(R + 0.6), { flock: 'pond', r: 9, fast: 5 }); } for (let i = 0; i < 3; i++) { const l = []; for (let k = 0; k <= 8; k++) { const a = (i * 120 + 6 + k * 13.5) * D; l.push(P.d(Math.sin(a) * 13, Math.cos(a) * 13)); } B.strip(new Line(l, R), 0, 1, 4.2, { seed: i + 3 }); } P.cyl(0, 0, 2.2, 0.35, { look: 'islet', lo: -3 }); w.goal({ id: 'geese', kind: 'flock', flock: 'pond', name: 'Mother Goose Was Right', hint: 'Six geese at the pond think it is theirs. Come up under them, or down on them.', p: P.p(0, 1.8, 0) }); for (const [x, z] of [[0, -6.3], [5.5, 3.1], [-5.5, 3.1]]) P.cyl(x, z, 1.15, -0.45, { look: 'pad', lo: -2.6 }); }

    // ================================================================ the mast: up the ivy, and then nothing but air, through rings, down to the pond
    { const M = w.siteOn(AT.mast, V(0, -1, 0)); w.S.mast = M; M.cyl(0, 0, 1.1, 24, { look: 'mast', slick: true }); M.cyl(0, 0, 2.6, 24.4, { lo: 23.8, look: 'deck', soft: true }); w.S.ivyM = B.round(M, 1.0, 0, 360, 0.2, 24.2); for (let i = 0; i < 6; i++) w.leaf(M.p(0, 2.4 + i * 3.6, -1.9));
      const l = new Line([AT.mast, dir(39, 252), dir(29, 266), dir(18, 274), dir(9.5, 281)], R), hh = (u) => 25.4 - 23.2 * u, nt = []; for (let i = 0; i < 9; i++) { const u = 0.11 + i * 0.099; nt.push(l.at(u).multiplyScalar(R + 1 + hh(u))); } w.S.glide = { l, nt }; const top = M.p(0, 24.4, 0); w.goal({ id: 'rails', kind: 'trail', name: 'Fall Break', hint: 'Up the ivy on the mast. Then jump off and hold: your tail is a good sail.', from: top, notes: nt, rings: true, enough: 6, time: 16, p: pt(dir(8.6, 281.8), 1.6), at: (W) => (W.body.h > 8 ? top : M.p(0, 1, -1.5)) }); }

    // ================================================================ the Creek: lily pads that go round, and stones over it
    { const pads = []; for (let i = 0; i < 14; i++) pads.push(land.add({ k: 'cyl', n: creek.at(i / 14), r: 1.5, h: -0.75, lo: -1.6, look: 'lily', same: 'lily', y0: -0.75, move(s, T0) { const u = (i / 14 + T0.t * 0.0072) % 1; s.n.copy(creek.at(u)); const t = creek.at((u + 0.004) % 1).sub(s.n); s.e2.copy(t).addScaledVector(s.n, -t.dot(s.n)).normalize(); s.e1.crossVectors(s.e2, s.n).normalize(); } })); w.S.pads = pads; w.S.creek = creek; for (const u of [0.43, 0.445, 0.77]) { const s = w.siteOn(creek.at(u), creek.at(u + 0.01).sub(creek.at(u)), 0); s.log(0, 0, 0.35, 11, 0.55, { turn: 90, look: 'log' }); } }

    // ================================================================ the Book Stacks: pages are leaves, too
    { const K = w.siteOn(AT.books, V(0, 1, 0)); w.S.books = K; const book = (x, z, wd, l, h, th, o = {}) => K.box(x, z, wd, l, h, { lo: h - th, look: 'book', ...o }), open = (x, z, h, o = {}) => leafy(K.box(x, z, 6.4, 4.6, h, { lo: h - 0.9, look: 'open', ...o }), { look: 'page', h: 0.2 });
      const slide = (i, x, z, h, a, ph) => open(x, z, h, { hue: i + 3, soft: true, range: 4, move(s, T0) { s.oz0 = s.oz0 ?? s.oz; s.oz = s.oz0 + a * Math.sin(T0.t * 0.7 + ph); } });
      w.S.pages = [open(-6, 7, 1.0, { hue: 2, lo: -1 }), slide(0, 3, 7.5, 4.6, 1.5, 0), slide(1, 6.5, -1, 8.6, 1.6, 2)]; book(-1.5, -6.5, 6, 6, 14, 14.4, { hue: 1, turn: 16 }); book(-8, -2, 5, 7, 2.9, 4, { hue: 1, turn: -14 }); book(9, 8, 5, 4, 1.8, 3, { hue: 4, turn: 24 });
      flightLeaves(K.p(-5, 2.4, 7), K.p(2, 6, 7.5), 2, 4); flightLeaves(K.p(3, 6, 7), K.p(6, 10, 0), 2.2, 4); flightLeaves(K.p(6, 10, -2), K.p(0, 15.4, -6), 2.4, 4); w.goal({ id: 'books', name: 'Turn Over a New Leaf', hint: 'Pages are leaves, too. From open book to open book, up to the tallest pile.', p: K.p(-1.5, 15.4, -6.5), at: (W) => (W.body.h > 1.2 ? K.p(-1.5, 15.4, -6.5) : K.p(-6, 1.4, 7)) });
      const L4 = K.at(-13, -12, 30); w.S.abc = L4; const hs = [1.6, 0.6, 2.1, 1.1], bells = hs.map((h, i) => { const x = -5.4 + i * 3.6; L4.box(x, 0, 2.9, 2.6, h - 0.12, { look: 'book', hue: i, lo: -1 }); return L4.cyl(x, 0, 1.2, h, { plate: true, lo: h - 0.13, mark: false }); }); w.goal({ id: 'shelf', kind: 'order', bells, tune: [1, 3, 0, 2], name: 'Smallest First', hint: 'Four books in a row, out of order. Land on the lowest, then the next, up to the tallest.', p: L4.p(0, 1.6, -3.4) }); }

    // ================================================================ the King's bell tower, at the bottom of the world
    // everything you have learnt, once, one after the other: ivy, two bursts, ivy, a whirl, and a last burst over the edge
    { const t = w.siteOn(AT.tower, V(1, 0, 0)); w.S.tower = t; const TH = 30; t.cyl(0, 0, 6, TH - 1, { look: 'keep', slick: true }); w.S.roof = t.cyl(0, 0, 9.5, TH, { lo: TH - 1.2, look: 'top' }); const P = (a, r, y) => t.p(Math.sin(a * D) * r, y, Math.cos(a * D) * r), st = (a, y, rr = 7.9, o = {}) => leafy(t.put('box', Math.sin(a * D) * rr, Math.cos(a * D) * rr, { w: 2.2, l: 2.0, h: y, lo: y - 0.7, turn: a, look: 'ledge', soft: true, ...o }), { h: 0.35 }), wait = [];
      w.S.ivyK = [B.round(t, 6.25, -36, 36, 0.2, 7.2), B.round(t, 6.25, 114, 204, 14.2, 22)]; for (const y of [2, 4.4, 6.6]) w.leaf(P(0, 7.35, y)); const S = w.S.climb = [st(30, 7.6), st(66, 10.4), st(100, 14.4), st(196, 22.4), st(296, 26.6, 11.7)]; wait.push(P(30, 7.8, 7.6), P(100, 7.8, 14.4), P(196, 7.8, 22.4), P(296, 11.7, 26.6)); flightLeaves(P(38, 8.2, 9), P(62, 8.2, 11.6), 1.4, 3); flightLeaves(P(70, 8.2, 12), P(96, 8.2, 15.8), 1.6, 3); flightLeaves(P(150, 7.1, 17), P(186, 7.1, 21), 0.4, 4);
      w.S.wind2 = w.wind({ ...siteAt(t, 246, 9.4) }, 3.0, 14, 32.5, 7); for (const h of [20, 22.5, 25, 27]) w.leaf(siteAt(t, 246, 9.4).p(0, h, 0)); void S;
      // on the roof: four beds of leaves. He cannot find you in them
      w.S.beds = [45, 135, 225, 315].map((a, i) => leafy(t.cyl(Math.sin(a * D) * 5.9, Math.cos(a * D) * 5.9, 2.35, TH + 0.1, { lo: TH - 0.3, look: 'none', soft: true }), { h: 0.85, heap: true, seed: i + 40 }));
      new QuadKing(w, { goal: 'king', site: t, y: TH, r: 9.2, beds: w.S.beds, run: wait, hello: ['There he is. After him, up the tower', null, 4] }); w.goal({ id: 'king', kind: 'boss', name: 'The King\'s Last Nut', hint: 'At the bottom of the world stands a bell tower. He lives on top.', at: (W) => (W.body.h > 9 || W.body.pos.distanceTo(t.p(0, 0, 0)) > 30 ? w.king.pos : P(0, 7, 1.5)) }); }

    // the whirls on the lawn, now that everything has its place
    post(0, E.at(-3, -19).p(0, 0.2, 0), 'the Giant Elms', 14); post(90, pt(canyon.at(0.2).applyAxisAngle(V(0, 1, 0), -9.5 / 45), 0.2), 'the Brick Canyon', 14); post(178, Dm.at(0, 18).p(0, 0.2, 0), 'the Copper Dome', 16); post(290, pt(dir(17, 290), 0.2), 'the Goose Pond', 16);
    gust(Dm.at(15, -10), pt(dir(-38, 226), 0.2), 'the Book Stacks', 16); gust(E.at(8, -21), pt(dir(-66, 30), 0.2), 'the King\'s Tower', 22); for (const q of [w.site(-68, 45), w.S.books.at(12, 12), w.S.pond.at(-18, 8), cs0(0.3, -13), Dm.at(-16, 8)]) gust(q, lawn.d(0, -12).multiplyScalar(R + 0.2), '', 20, { home: true });
    town(w);
    // golden leaves along the walks, and on every walk something to run through
    for (const l of walks.slice(0, 4)) w.leafLine(l, 6); w.leafLine(walks[4], 8); w.leafLine(walks[5], 9);
    const Q = toys(w, { heap: { r: 1.1, size: [0.8, 1.25], gold: 1, fx: LEAVES, n: 26, sp: 5, back: 45, snd: 'heap', geo: () => w.def.toyLooks.heap() }, pumpkin: { r: 0.85, size: [0.75, 1.3], gold: 2, up: 9, fx: ['#f08a24', '#ffb04a', '#d9641a', '#7a9a3c'], n: 26, sp: 6, back: 60, snd: 'pop', geo: () => w.def.toyLooks.pumpkin() } }), clear = (d, m = 1.2) => !B.beds.some(b => (b.k === 'disc' ? b.n.distanceTo(d) * R < b.r + m : b.k === 'strip' && b.line.near(d)[0] < b.r + m)); { const room = Q.room; Q.room = (d, r) => clear(d) && room(d, r); }
    for (const l of walks) Q.row(['pumpkin', 'heap', 'pumpkin'], l, Math.max(3, Math.round(l.len / 5.5)), 0.06, 0.94, 2.2);
    Q.ring(E, 19, 16, ['pumpkin', 'heap']); Q.ring(Dm, 16.6, 14, ['pumpkin', 'heap']); Q.ring(w.S.books, 13, 12, ['heap', 'pumpkin']); Q.ring(w.S.tower, 13.5, 14, ['pumpkin']); for (const h of w.S.halls) Q.ring(h, 8.4, 5, ['pumpkin', 'heap'], 0.5);
    Q.strew(120, (d, r) => (canyon.near(d)[0] < 10 ? null : r < 0.45 ? 'pumpkin' : 'heap'));
  },
  // you come down out of the sky into the heap, as whoever you are on campus. The first time the King stands on the fountain and laughs
  begin(w, st) { const f = w.fun; if (st) { const b = w.body, first = st.first = !!st.swoop; b.place(w.start.n, w.start.e2, first ? 24 : 13); st.asPerson = true; w.still = true; if (first && w.king) { w.king.intro(w.S.lawn.p(0, 4.5, -2.6), w.start.p(0, 1, 0)); w.king.t = -99; st.askT = 99; } } if (f && f.s.planets && f.s.planets.quad && f.s.planets.quad.done) w.show('moons'); },
};
// a solid that goes round its site's middle: its axes turn, and it stands oz away
function turnTo(s, a, oz) { const b = s.base || (s.base = { e1: s.e1.clone(), e2: s.e2.clone() }), c = Math.cos(a), k = Math.sin(a); s.ox = 0; s.oz = oz; s.e1.copy(b.e1).multiplyScalar(c).addScaledVector(b.e2, -k); s.e2.copy(b.e2).multiplyScalar(c).addScaledVector(b.e1, k); }
// a place beside a round tower: the tower's own up, r from its middle, at angle a. (Site.at stands upright on the ground instead)
function siteAt(t, a, r) { const n = t.p(Math.sin(a * D) * r, 22, Math.cos(a * D) * r).normalize(); return { n, y0: t.y0, land: t.land, e1: t.e1, e2: t.e2, p: (x, y, z) => n.clone().multiplyScalar(R + t.y0 + y).addScaledVector(t.e1, x).addScaledVector(t.e2, z) }; }
void THREE;
