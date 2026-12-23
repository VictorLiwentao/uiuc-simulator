// Quad Kingdom: the first big world. Autumn, golden hour. What is new here: vines to swing on, and wind to hang in.
//   top      the Great Lawn, where you start: everything can be seen from it or over its edge
//   south    the Giant Elms (lat 20, lon 0)       east  the Brick Canyon (lon 85)     north  the Copper Dome (lat 12, lon 185)
//   west     the Goose Pond (lon 290)             below the Creek goes all the way round; the Book Stacks (lat -50, lon 240)
//   bottom   the Squirrel King's bell tower
// Rules and places only; quad-look.js has how it looks.
import * as THREE from 'three';
import { dir, V, smooth, noise, Line } from './land.js';
import { King } from './king.js';
import { town, HALLS } from './quad-town.js';
const R = 64, D = Math.PI / 180, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const away = (d, c) => Math.acos(cl(d.dot(c), -1, 1)) * R;

// ---- the lie of the land
export const AT = { lawn: dir(90, 0), elms: dir(20, 0), dome: dir(12, 185), pond: dir(0, 290), books: dir(-50, 240), tower: dir(-84, 20), shop: dir(66, 250), mast: dir(47, 247) };
export const canyon = new Line([dir(47, 80), dir(36, 88), dir(24, 80), dir(10, 90), dir(-3, 84), dir(-13, 92)], R), creek = new Line([[-24, 0], [-31, 35], [-25, 75], [-33, 110], [-24, 150], [-30, 190], [-22, 225], [-27, 262], [-20, 295], [-29, 330]].map(a => dir(...a)), R, true);
const walks = [new Line([dir(70, 0), dir(48, 4), dir(34, 0)], R), new Line([dir(70, 90), dir(57, 84), dir(49, 80)], R), new Line([dir(70, 185), dir(48, 182), dir(30, 185)], R), new Line([dir(70, 285), dir(45, 280), dir(20, 290)], R), new Line([dir(-7, 185), dir(-24, 178), dir(-45, 200), dir(-50, 224)], R), new Line([dir(0, 14), dir(-20, 30), dir(-45, 40), dir(-68, 30)], R), new Line([dir(-60, 262), dir(-70, 300), dir(-74, 350)], R),
  new Line([dir(21, 15), dir(14, 34), dir(17, 54), dir(20, 66)], R), new Line([dir(14, 163), dir(4, 142), dir(2, 120), dir(-6, 104)], R), new Line([dir(20, -16), dir(13, -36), dir(5, -58)], R), new Line([dir(17, 205), dir(22, 226), dir(36, 240)], R)];
const plaza = [[AT.lawn, 5.4], [AT.dome, 19], [AT.shop, 3.4], [AT.tower, 12]];
export function height(d) {
  let h = (noise(d.x * 3.1 + 5, d.y * 3.1, d.z * 3.1) - 0.5) * 5 + (noise(d.x * 7 + 1, d.y * 7 + 9, d.z * 7) - 0.5) * 1.8; const calm = (c, r, e, y = 0) => { const a = away(d, c); if (a < r + e) h = y + (h - y) * smooth(r, r + e, a); };
  calm(AT.lawn, 24, 12); calm(AT.elms, 23, 9); calm(AT.books, 15, 8, 0.5); calm(AT.shop, 4, 5); calm(AT.mast, 5, 6, 1); for (const q of HALLS) calm(q.n, 9, 6, 0.6); calm(AT.pond, 13, 8, 0.4);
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
  id: 'quad', picture: { lat: 34, lon: 112, d: 3.5, fov: 52 }, name: 'Quad Kingdom', R, bpm: 104, drop: 9, height, paint, water, ground: { base: { kind: 'grass' }, path: { kind: 'brick' }, second: { kind: 'dirt' } },
  build(w) {
    const land = w.land, pt = (d, h = 0) => d.clone().multiplyScalar(R + land.gd(d) + h);
    // ================================================================ the Great Lawn
    const lawn = w.siteOn(AT.lawn, V(0, 0, 1)); w.start = lawn.at(0, -16, 0); w.S = { lawn };
    lawn.cyl(0, 0, 4.2, 1.1, { look: 'rose', step: 0 }); lawn.cyl(0, 0, 2.7, 2.7, { look: 'rose', step: 1, lo: 1 }); lawn.cyl(0, 0, 1.3, 4.6, { look: 'rose', step: 2, lo: 2.6 });
    w.goal({ id: 'morning', name: 'Top of the Morning', hint: 'The stone in the middle of the lawn. Your hands find an edge by themselves.', p: lawn.p(0, 6, 0) });
    w.leaves(lawn.p(0, 0.9, -13), lawn.p(0, 0.9, -6), 5); w.leaves(lawn.p(0, 2, -4), lawn.p(0, 5.3, -1), 4, 0.4);
    w.goal({ id: 'first', kind: 'chase', name: 'First Come, First Squirrel', hint: 'Somebody on the lawn has a piece and will not share. Dive!', from: lawn.d(13, 9).multiplyScalar(R + 0.1), fast: 6.1, slips: 1, keep: { p: lawn.p(0, 0, 0), r: 21 } });
    // hedges all round, and eight notes over them
    const notes = []; for (let i = 0; i < 8; i++) { const a = (i * 38 - 150) * D, s = lawn.at(Math.sin(a) * 15.5, Math.cos(a) * 15.5, i * 38 - 150 + 90); if (i % 2) { s.box(0, 0, 3.4, 1.1, 1.0, { look: 'hedge' }); notes.push(s.p(0, 2.3, 0)); } else notes.push(s.p(0, 1, 0)); }
    w.goal({ id: 'class', kind: 'trail', name: 'Eight Steps to Class', hint: 'Touch the blue ring on the lawn, then eight notes before the bell.', from: lawn.d(Math.sin(-165 * D) * 15.5, Math.cos(-165 * D) * 15.5).multiplyScalar(R + 0.02), notes, time: 15, p: lawn.d(-3, 15).multiplyScalar(R + 1.3) });
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * D, s = lawn.at(Math.sin(a) * 23, Math.cos(a) * 23, i * 60 + 30); s.box(0, 0, 0.64, 1.9, 0.47, { look: 'bench', turn: 90 }); s.cyl(2.2, 0.4, 0.13, 3.4, { look: 'lamp', thin: true }); }
    // four drums on the edge throw you to the four quarters
    const post = (lon, to, name, high) => { const s = w.site(63.5, lon + 9); s.cyl(0, 0, 1.4, 0.5, { launch: { to, high } }); w.sign(s.at(2.6, 0).p(0, 0, 0), `Stand on the drum: ${name}`); return s; };
    // the leaf shop
    const shop = w.siteOn(AT.shop, V(0, 1, 0)); shop.box(0, 1.2, 3.2, 1.2, 1.05, { look: 'stall' }); w.goal({ id: 'shop', kind: 'bank', cost: 60, name: 'Sixty Leaves, No Refunds', hint: 'The little shop at the edge of the lawn takes golden leaves.', p: shop.p(0, 1.9, 0.2) }); w.shopkeeper = { pos: shop.p(0, 1.05, 1.2), up: shop.n.clone(), fwd: shop.e2.clone().negate(), speed: 0, scale: 3.6 }; w.actors = [w.shopkeeper];
    // a small telescope that looks at the Four Moons
    const scope = w.site(66, 120); scope.cyl(0, 0, 1.5, 0.35, { look: 'scope' }); w.goal({ id: 'moons', kind: 'custom', name: 'Four Moons, One Evening', hint: 'Finish the Four Moons (on the star map), and look here again.', p: scope.p(1.9, 1.4, -0.6) }); w.moons = scope;

    // ================================================================ the Giant Elms
    const E = w.siteOn(AT.elms, V(0, 1, 0)); w.S.elms = E; w.giants = []; const giant = (x, z, r, h, o = {}) => { const s = E.at(x, z), t = s.cyl(0, 0, r, h, { look: 'trunk', thin: false, slick: false, ...o }); w.giants.push({ s, r, h, ...o }); return s; };
    // the tallest: a stair of boughs right round it, some of them rotten
    const T = giant(0, 0, 2.3, 27); let ang = 180; const bough = (s, a, d, y, o = {}) => s.at(0, 0, a).cyl(0, d, o.r || 1.5, y, { lo: y - 0.35, look: 'bough', d, ...o });
    for (let i = 0; i < 11; i++) { bough(T, ang, 3.5, 2.1 + i * 2.35, { ...(i === 4 || i === 7 || i === 8 ? { falls: 0.9 } : {}), seed: i }); const s = T.at(0, 0, ang + 25); if (i % 2 === 0) w.leaf(s.p(0, 4.4 + i * 2.35, 3.6)); ang += 50; }
    T.cyl(0, 0, 3.1, 28.3, { lo: 27.5, look: 'nest' }); w.goal({ id: 'nest', name: 'The Long Way Up', hint: 'The tallest elm. Some boughs are not what they were.', p: T.p(0, 29.6, 0) });
    // three more in a ring: a ladder of boughs, then vine to vine to vine
    const A = giant(-13, -9, 1.7, 17), B = giant(17, -8, 1.8, 21), C = giant(15, 14, 1.7, 19), F = giant(-15, 12, 1.9, 22), q0 = 50; for (let i = 0; i < 4; i++) bough(A, 250 - i * 65, 3, 2.2 + i * 2.3, { seed: i + 20 });
    A.at(0, 0, q0).box(0, 4.2, 3, 4.4, 9.3, { lo: 8.9, look: 'plank' }); const a0 = E.d(-13, -9), b0 = E.d(17, -8), along = (u, h, side = 0) => { const n = a0.clone().lerp(b0, u).normalize(); return n.addScaledVector(E.e2, side / R).normalize().multiplyScalar(R + E.y0 + h); };
    { const up = 19.5; w.vine(along(0.3, up), 8.4); w.vine(along(0.55, up + 0.4), 8.4); } const bs = B.at(0, 0, -88); bs.box(0, 3.8, 3.4, 3.8, 9.6, { lo: 9.2, look: 'plank' }); B.at(0, 0, -5).box(0, 3.8, 3, 3.8, 9.9, { lo: 9.5, look: 'plank' });
    w.goal({ id: 'vines', name: 'Vine and Dandy', hint: 'Between the elms. Jump off at the front of the swing.', p: bs.p(0, 10.9, 4) }); for (const u of [0.3, 0.5, 0.7]) w.leaf(along(u, 11.8));
    // from there, on: vines over to the treehouse
    const c0 = E.d(15, 14); { const n = b0.clone().lerp(c0, 0.39).normalize(); w.vine(n.multiplyScalar(R + E.y0 + 22), 10.7); } const cs = C.at(0, 0, 175); cs.box(0, 3.6, 3.6, 3.6, 12, { lo: 11.6, look: 'plank' }); C.cyl(0, 0, 4.6, 12, { lo: 11.5, look: 'deck' }); C.at(0, 0, 40).box(0, 2.9, 3.4, 2.2, 14.6, { lo: 12, look: 'hut' });
    w.goal({ id: 'house', name: 'Nobody Home', hint: 'A treehouse with no stairs. The vines go there.', p: C.at(0, 0, 40).p(0, 15.8, 2.9) });
    // the race: from the elms, up over the lawn and down to the dome
    { const l = new Line([dir(35, 24), dir(48, 40), dir(60, 70), dir(64, 120), dir(52, 155), dir(38, 172), dir(33, 185)], R), path = []; for (let i = 0; i <= 14; i++) path.push(pt(l.at(i / 14), 0.05)); w.goal({ id: 'race', kind: 'race', name: 'Bushy versus Everybody', hint: 'By the elms somebody wants to race. A leap is faster than a run.', path, speed: 7.25, talk: 'To the dome! First one there gets the glass' }); w.S.race = l; }

    // ================================================================ the Brick Canyon
    const cs0 = (u, x = 0, turn = 0) => { const d = canyon.at(u), t = canyon.at(Math.min(1, u + 0.02)).sub(canyon.at(Math.max(0, u - 0.02))); const s = w.siteOn(d, t); return x || turn ? s.at(x, 0, turn) : s; }; w.S.canyon = cs0;
    { const l = []; for (let i = 0; i <= 16; i++) l.push(pt(canyon.at(0.2 + 0.42 * i / 16), 0)); w.roller(l, { r: 1.15, v: 9.5, every: 3.4 }); w.roller(l, { r: 0.9, v: 9.5, every: 3.4, phase: 1.7 }); for (let i = 0; i < 4; i++) cs0(0.27 + i * 0.095, i % 2 ? 4.4 : -4.4).cyl(0, 0, 1.5, 1.5, { look: 'rubble' }); }
    w.goal({ id: 'alley', name: 'Acorn Alley', hint: 'At the high end of the canyon, where the acorns come from.', p: cs0(0.175).p(0, 1.3, 0) }); w.leafLine(new Line([canyon.at(0.6), canyon.at(0.45), canyon.at(0.3), canyon.at(0.22)], R), 9, 1);
    // a chimney: two walls to jump between
    { const s = cs0(0.72, -3.4, 90); s.box(-1.9, 0, 1, 4.4, 15.5, { look: 'brick' }); s.box(1.9, 0, 1, 4.4, 13.2, { look: 'brick' }); s.box(0, 2.6, 4.8, 0.9, 16.5, { look: 'brick' }); s.box(4.2, 0, 3.6, 4.4, 13.2, { lo: 12.6, look: 'plank' }); w.goal({ id: 'chimney', name: 'Chimney Sweep', hint: 'Two walls close together in the canyon. Up is between them.', p: s.p(4.8, 14.6, 0) }); for (let i = 0; i < 4; i++) w.leaf(s.p(0, 2.6 + i * 3, -0.4)); w.S.chimney = s; }
    // wind: from column to column over the deep end
    { const f = [0.80, 0.86, 0.92].map((u, i) => cs0(u, [0, 1.5, -1][i])), y = -f[0].y0; void y; const isl = (s, H, o) => { const h = H - s.y0; return s.box(0, 0, 2.8, 2.8, h, { lo: h - 0.6, look: 'loose', ...o }); }, end = cs0(0.955, -1); w.wind(f[0], 2.3, 0, 6 - f[0].y0, 7.5); isl(cs0(0.83, 0.6), 1.6, { falls: 0.8 }); w.wind(f[1], 2.2, -4 - f[1].y0, 10.5 - f[1].y0, 7.5); isl(cs0(0.895, -0.4), 5.8, { falls: 0.8 }); isl(end, 8, {}); w.goal({ id: 'wind', name: 'The Wind Knows', hint: 'At the low end of the canyon. Step into the wind and lean.', p: end.p(0, 9.4 - end.y0, 0) }); for (const h of [4, 7, 10]) w.leaf(f[0].p(0, h, 0)); w.leaf(f[1].p(0, 5 - f[1].y0, 0)); w.S.wind = f; }
    // four loose stones on the two rims
    { const s = [[0.34, 10.5], [0.45, -10.5], [0.52, 10.5], [0.6, -10.5]].map(([u, x]) => cs0(u, x).cyl(0, 0, 1.15, 0.16, { plate: true })); for (const u of [0.38, 0.56]) { const q = cs0(u, 0, 90), h = [-1, 1].map(k => land.gd(q.d(0, k * 11.5)) - q.y0 + 0.08 - 11.5 * 11.5 / 2 / R); q.ramp(0, 0, 1.9, 23, h[0], h[1], { thick: 0.35, look: 'bridge', surf: 'wood' }); } w.S.plates = s; w.goal({ id: 'loose', kind: 'plates', plates: s, within: 32, name: 'Four Loose Bricks', hint: 'Round stones on both rims of the canyon. Stomp them all before they pop up again.', p: cs0(0.47, 10.5).p(0, 1.4, 0) }); }

    // ================================================================ the Copper Dome
    const Dm = w.siteOn(AT.dome, V(0, 1, 0)); w.S.dome = Dm; const HR = 11.2, HH = 11; for (let i = 0; i < 18; i++) { if (i === 0) continue; const s = Dm.at(0, 0, i * 20); void s; Dm.put('box', Math.sin(i * 20 * D) * HR, Math.cos(i * 20 * D) * HR, { w: 2.02, l: 0.45, h: HH, lo: -2, turn: i * 20, look: 'wall', i, see: false }); }
    Dm.put('box', 0, HR, { w: 2.02, l: 0.45, h: HH, lo: 4.6, turn: 0, look: 'wall', i: 0 }); Dm.cyl(0, 0, 13, HH + 0.7, { lo: HH, look: 'roof' }); [[10.2, 13.6], [8.3, 15.6], [6.0, 17.5], [3.5, 19.3]].forEach(([r, h], i) => Dm.cyl(0, 0, r, h, { lo: i ? h - 2.1 : HH + 0.6, look: 'tier', i })); Dm.cyl(0, 0, 1.5, 22, { lo: 19, look: 'lantern' });
    w.goal({ id: 'dome', name: 'Over the Dome', hint: 'All the way up the outside, to the little lantern.', p: Dm.p(0, 23.4, 0) });
    // up the outside: buttresses, a window cleaner's lift, a gap
    { const st = (a, r, y, o = {}) => Dm.put('box', Math.sin(a * D) * r, Math.cos(a * D) * r, { w: 1.3, l: 1.1, h: y, lo: y - 0.7, turn: a, look: 'ledge', ...o }); st(40, 13, 2.2, { lo: -2 }); st(56, 13, 4.3, { lo: -2 }); const lift = Dm.put('box', Math.sin(76 * D) * 13.2, Math.cos(76 * D) * 13.2, { w: 1.5, l: 1.2, h: 4.4, lo: 4, turn: 76, look: 'lift', range: 1, move(s, T0) { const y = this.y0 + 6.6 + 2.4 * Math.sin(T0.t * 1.35); s.h = y; s.lo = y - 0.4; } }); w.S.lift = lift; st(98, 13, 9.2); st(116, 13.4, 10.2, { falls: 0.8 }); st(134, 13.4, 11.2, {}); for (const [r, y, a] of [[11.7, 12.9, 134], [9.4, 14.7, 150], [7.2, 16.7, 170], [4.9, 18.6, 190]]) w.leaf(Dm.p(Math.sin(a * D) * r, y, Math.cos(a * D) * r)); }
    // inside: a great clockwork chandelier, three arms going round a pillar
    { Dm.cyl(0, 0, 1.7, 7.6, { look: 'pillar' }); for (let i = 0; i < 3; i++) for (const k of [0, 1]) Dm.box(0, 0, 2.3, 2.3, 1.9 + i * 2, { lo: 1.5 + i * 2, look: 'arm', arm: 5.2, same: 'arm' + i, move(s, T0) { const a = (T0.t * (i % 2 ? -0.3 : 0.3) + i * 2.1 + k * Math.PI); s.arm0 = a; s.ox = 0; s.oz = 5.2; turnTo(s, a); } }); w.goal({ id: 'organ', name: 'Under the Dome', hint: 'Inside, on top of the pillar. The floor goes round.', p: Dm.p(0, 9, 0) }); for (let i = 0; i < 6; i++) { const a = i * 60 * D; w.leaf(Dm.p(Math.sin(a) * 5.2, 3.4 + (i % 3) * 2, Math.cos(a) * 5.2)); } }

    // ================================================================ the Goose Pond
    { const P = w.siteOn(AT.pond, V(0, 1, 0), 0); w.S.pond = P; for (let i = 0; i < 6; i++) { const a = i * 60 * D + 0.4; w.goose(P.d(Math.sin(a) * 13, Math.cos(a) * 13).multiplyScalar(R + 0.6), { flock: 'pond', r: 9 }); } P.cyl(0, 0, 2.2, 0.35, { look: 'islet', lo: -3 }); w.goal({ id: 'geese', kind: 'flock', flock: 'pond', name: 'Mother Goose Was Right', hint: 'Six geese at the pond think it is theirs. Land on them.', p: P.p(0, 1.8, 0) }); for (const [x, z] of [[0, -6.3], [5.5, 3.1], [-5.5, 3.1]]) P.cyl(x, z, 1.15, -0.45, { look: 'pad', lo: -2.6 }); }

    // ================================================================ the mast and the two rails down to the pond
    { const M = w.siteOn(AT.mast, V(0, -1, 0)); w.S.mast = M; M.cyl(0, 0, 1.1, 24, { look: 'mast' }); M.cyl(0, 0, 2.6, 24.4, { lo: 23.8, look: 'deck' }); const foot = M.at(-5, -2); foot.cyl(0, 0, 1.4, 0.5, { launch: { to: M.p(0, 24.6, 0), high: 9, out: 0 } });
      const l = new Line([AT.mast, dir(36, 254), dir(27, 268), dir(14, 270), dir(6, 278)], R), side = (u) => { const a = l.at(u), b = l.at(Math.min(1, u + 0.02)), c = l.at(Math.max(0, u - 0.02)); return b.sub(c).cross(a).normalize(); }, hh = (u) => 22.3 * (1 - u) ** 1.15 + 2.2 + 2.2 * Math.sin(u * 15) * Math.sin(u * Math.PI), P = (u, x) => { const d = l.at(u), s = side(u); return d.multiplyScalar(R + 1 + hh(u)).addScaledVector(s, x); }, A1 = [], B1 = []; for (let i = 0; i <= 20; i++) { const u = 0.078 + 0.922 * i / 20; A1.push(P(u, 1.7)); B1.push(P(u, -1.7)); } w.rail(A1, { speed: 12 }); w.rail(B1, { speed: 12 }); const nt = []; for (let i = 0; i < 9; i++) nt.push(P(0.14 + i * 0.092, (i / 3 | 0) % 2 ? -1.7 : 1.7).addScaledVector(l.at(0.14 + i * 0.092), 1.1)); w.S.rails = { P }; w.goal({ id: 'rails', kind: 'trail', name: 'Off the Rails', hint: 'Up the mast by the drum, then down two rails. Change over when the notes do.', from: M.p(0, 24.4, 0), notes: nt, time: 17, p: pt(dir(0, 278), 1.6) }); }

    // ================================================================ the Creek: lily pads that go round, and an islet
    { const pads = []; for (let i = 0; i < 14; i++) pads.push(land.add({ k: 'cyl', n: creek.at(i / 14), r: 1.5, h: -0.75, lo: -1.6, look: 'lily', same: 'lily', y0: -0.75, move(s, T0) { const u = (i / 14 + T0.t * 0.0072) % 1; s.n.copy(creek.at(u)); const t = creek.at((u + 0.004) % 1).sub(s.n); s.e2.copy(t).addScaledVector(s.n, -t.dot(s.n)).normalize(); s.e1.crossVectors(s.e2, s.n).normalize(); } })); w.S.pads = pads; w.S.creek = creek;
      const I = w.siteOn(creek.at(0.415), creek.at(0.42).sub(creek.at(0.41)), -0.2); w.S.islet = I; I.cyl(0, 0, 1.6, 2.5, { look: 'islet', lo: -4 }); w.goal({ id: 'pads', name: 'Row, Row, Row', hint: 'A tall rock in the Creek. The lily pads pass it; stand on one and jump late.', p: I.p(0, 3.9, 0) }); for (let i = 0; i < 12; i++) { const d = creek.at(0.36 + i * 0.0085); w.leaf(d.multiplyScalar(R + 0.6 + (i % 4 === 2 ? 1.5 : 0))); } for (const u of [0.385, 0.4]) { const s = w.siteOn(creek.at(u), creek.at(u + 0.01).sub(creek.at(u)), 0); s.log(0, 0, 0.35, 11, 0.55, { turn: 90, look: 'log' }); } }

    // ================================================================ the Book Stacks
    { const K = w.siteOn(AT.books, V(0, 1, 0)); w.S.books = K; const book = (x, z, wd, l, h, th, o = {}) => K.box(x, z, wd, l, h, { lo: h - th, look: 'book', ...o }); book(-6, -4, 5, 7, 1.6, 2, { hue: 0, turn: 8 }); book(-7, 2.5, 5, 7, 3.4, 4, { hue: 1, turn: -14 }); book(-3, 7, 7, 5, 5.4, 6, { hue: 2, turn: 6 });
      const slide = (i, x, z, h, a, ph) => K.box(x, z, 5, 3.2, h, { lo: h - 0.9, look: 'book', hue: i + 3, range: 4, move(s, T0) { s.oz0 = s.oz0 ?? s.oz; s.oz = s.oz0 + a * Math.sin(T0.t * 1.1 + ph); } }); slide(0, 3.5, 5, 7.2, 2.6, 0); slide(1, 7, 0.5, 9.2, 2.6, 2); slide(2, 4, -5, 11.2, 2.4, 4); book(-1, -7, 5, 5, 13.2, 14, { hue: 1, turn: 20 }); book(-1, -7, 4, 4, 14.4, 1.2, { hue: 4, turn: -12 }); w.goal({ id: 'books', name: 'Overdue', hint: 'The tallest pile in the Book Stacks. Some of it is still being shelved.', p: K.p(-1, 15.8, -7) }); w.leaves(K.p(-6, 2.6, -4), K.p(-3, 6.4, 7), 5, 0.6); w.leaves(K.p(3.5, 8.6, 5), K.p(4, 12.6, -5), 5);
      const L4 = K.at(-13, -12, 30); w.S.abc = L4; const hs = [2.6, 1.0, 3.4, 1.8], bells = hs.map((h, i) => { const x = -5.4 + i * 3.6; L4.box(x, 0, 2.6, 2.2, h - 0.12, { look: 'book', hue: i, lo: -1 }); return L4.cyl(x, 0, 0.95, h, { plate: true, lo: h - 0.13, mark: false }); }); w.goal({ id: 'shelf', kind: 'order', bells, tune: [1, 3, 0, 2], name: 'Smallest First', hint: 'Four books in a row, out of order. Stomp them into it.', p: L4.p(0, 1.6, -3.4) }); }

    // ================================================================ the King's bell tower, at the bottom of the world
    { const t = w.siteOn(AT.tower, V(1, 0, 0)); w.S.tower = t; const TH = 30; t.cyl(0, 0, 6, TH - 1, { look: 'keep' }); t.cyl(0, 0, 9.5, TH, { lo: TH - 1.2, look: 'top' }); const st = (a, y, o = {}, rr = 7.3) => t.put('box', Math.sin(a * D) * rr, Math.cos(a * D) * rr, { w: 1.7, l: 1.5, h: y, lo: y - 0.7, turn: a, look: 'ledge', ...o }); const wait = [];
      let a = 0, y = 2; for (let i = 0; i < 5; i++) { st(a, y, i === 3 ? { falls: 0.9 } : {}); a += 29; y += 1.9; } wait.push(t.p(Math.sin(60 * D) * 7.4, 7.0, Math.cos(60 * D) * 7.4)); const l1 = a; t.put('box', Math.sin(a * D) * 7.5, Math.cos(a * D) * 7.5, { w: 1.6, l: 1.5, h: 10, lo: 9.4, turn: a, look: 'lift', range: 2, move(s, T0) { const h = this.y0 + 12.4 + 2.6 * Math.sin(T0.t * 0.8); s.h = h; s.lo = h - 0.5; } }); w.S.lift2 = t.land.solids.at(-1); void l1; a += 31; y = 15.2; for (let i = 0; i < 3; i++) { st(a, y, i === 1 ? { falls: 0.9 } : {}); if (i === 0) wait.push(t.p(Math.sin(a * D) * 7.4, y, Math.cos(a * D) * 7.4)); a += 29; y += 1.8; } y = 19.6; const wa = a + 4, ws = t.at(Math.sin(wa * D) * 8, Math.cos(wa * D) * 8, wa); void ws; const col = t.at(0, 0, wa); const wd = w.wind({ ...siteAt(t, wa, 8.3), }, 1.9, 17, 27.5, 7); w.S.wind2 = wd; w.S.top0 = a; a += 34; st(a, 24.6, {}, 7.5); wait.push(t.p(Math.sin(a * D) * 7.6, 24.6, Math.cos(a * D) * 7.6)); st(a + 25, 26.4, {}, 10.5); st(a + 50, 28.3, {}, 11); void col;
      w.S.way = a; new King(w, { goal: 'king', site: t, y: TH, r: 9.2, run: wait, hello: ['The Squirrel King! After him, up the tower', null, 5] }); w.goal({ id: 'king', kind: 'boss', name: 'The King\'s Last Nut', hint: 'At the bottom of the world stands a bell tower. He lives on top.' }); for (let i = 0; i < 4; i++) w.leaf(t.p(Math.sin(i * 29 * D) * 7.3, 3.6 + i * 1.9, Math.cos(i * 29 * D) * 7.3)); for (const h of [19.5, 22, 24.5]) w.leaf(siteAt(t, wa, 8.3).p(0, h, 0)); }

    // the drums on the lawn, now that everything has its place
    post(0, E.at(-3, -17).p(0, 0.2, 0), 'the Giant Elms', 14); post(90, pt(canyon.at(0.2).applyAxisAngle(V(0, 1, 0), -9.5 / 45), 0.2), 'the Brick Canyon', 14); post(178, Dm.at(0, 18).p(0, 0.2, 0), 'the Copper Dome', 16); post(290, pt(dir(16, 290), 0.2), 'the Goose Pond', 16);
    { const s = w.site(5, 200); void s; const b = Dm.at(15, -10); b.cyl(0, 0, 1.4, 0.5, { launch: { to: pt(dir(-38, 226), 0.2), high: 16 } }); w.sign(b.at(2.4, 0).p(0, 0, 0), 'Stand on the drum: the Book Stacks'); const e = E.at(8, -20); e.cyl(0, 0, 1.4, 0.5, { launch: { to: pt(dir(-66, 30), 0.2), high: 22 } }); w.sign(e.at(2.4, 0).p(0, 0, 0), 'Stand on the drum: the King\'s Tower'); const back = [w.site(-68, 45), w.S.books.at(12, 12), w.S.pond.at(-15, 8), cs0(0.3, -13), Dm.at(-16, 8)]; for (const q of back) { q.cyl(0, 0, 1.4, 0.5, { launch: { to: lawn.d(0, -12).multiplyScalar(R + 0.2), high: 20 }, home: true }); } }
    town(w);
    // golden leaves along the walks
    for (const l of walks.slice(0, 4)) w.leafLine(l, 6); w.leafLine(walks[4], 8); w.leafLine(walks[5], 9);
  },
  begin(w) { const f = w.fun; if (f && f.s.planets && f.s.planets.quad && f.s.planets.quad.done) w.show('moons'); },
};
// a solid that goes round its site's middle: its axes turn, and it stands oz away
function turnTo(s, a) { const b = s.base || (s.base = { e1: s.e1.clone(), e2: s.e2.clone() }), c = Math.cos(a), k = Math.sin(a); s.e1.copy(b.e1).multiplyScalar(c).addScaledVector(b.e2, -k); s.e2.copy(b.e2).multiplyScalar(c).addScaledVector(b.e1, k); }
// a place beside a round tower: the tower's own up, r from its middle, at angle a. (Site.at stands upright on the ground instead)
function siteAt(t, a, r) { const n = t.p(Math.sin(a * D) * r, 22, Math.cos(a * D) * r).normalize(); return { n, y0: t.y0, land: t.land, e1: t.e1, e2: t.e2, p: (x, y, z) => n.clone().multiplyScalar(R + t.y0 + y).addScaledVector(t.e1, x).addScaledVector(t.e2, z) }; }
void THREE; void turnTo;
