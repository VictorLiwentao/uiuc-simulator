// Winter World: the last to open. What is new here: a snowball (winter-ball.js). It grows, it is a step, a hammer, a raft, a
// weight, a cork, and you can stand on it and ride.
//   top      the village green, where you start: a crescent of little houses, and a hoop to measure snowballs with
//   north    Mount Prairie (lat 45, lon 180), the only mountain in Illinois: chair lift, observatory, ten pins, the sled run
//   east     the warm springs (lat 20, lon 95)        south   the frozen creek, and the lake it runs to (lat -20, lon 345)
//   west     the big icicle (lat 50, lon 272) and the blue canyon under it, with the crystal cave at its end
//   below    the lantern wood (lat -42, lon 70); on the night side, under the northern lights, the King's ice palace
// The sun stands over lat 35, lon 50 and never goes up or down: a rosy evening on top, day at the springs, night at the palace.
// Rules and places only; winter-look.js has how it looks.
import * as THREE from 'three';
import { dir, V, smooth, noise, Line } from './land.js';
import { Balls } from './winter-ball.js';
import { Sled } from './winter-sled.js';
import { IceKing } from './winter-king.js';
import { Snowman, Pins, Lift, Avalanche, Vents, Balance, Crystals, wall, FatGeese, Thaw, Village } from './winter-things.js';
export const R = 62, D = Math.PI / 180;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), away = (d, c) => Math.acos(cl(d.dot(c), -1, 1)) * R, S = (a) => Math.sin(a * D), Co = (a) => Math.cos(a * D);

// ---- the lie of the land
export const AT = { green: dir(90, 0), mount: dir(45, 180), springs: dir(20, 95), lake: dir(-20, 345), icicle: dir(50, 272), cave: dir(-15, 262), wood: dir(-42, 70), palace: dir(-52, 185), scale: dir(-4, 100) };
export const SUN = dir(35, 50);
export const creek = new Line([[60, 326], [47, 338], [36, 354], [36, 14], [25, 33], [11, 40], [-1, 31], [-7, 14], [-13, 2], [-18, 350]].map(a => dir(...a)), R), FROZEN = 0.56;   // (frozen hard down to there; then water with loose ice)
export const canyon = new Line([dir(43, 270), dir(33, 260), dir(20, 266), dir(7, 260), dir(-7, 263), dir(-15, 262)], R);
export const ridge = new Line([dir(44, 163), dir(39, 146), dir(34, 130), dir(29, 117), dir(25, 107)], R), RH = (u) => 17.5 * (1 - smooth(0, 1, u) * 0.35 - 0.55 * u) + 0.6;
export const gully = new Line([dir(37, 181), dir(26, 187), dir(14, 178), dir(2, 185), dir(-9, 179), dir(-20, 184)], R), GH = (u) => 15.5 * (1 - u) ** 1.2 + 1.2;
export const lane = new Line([dir(55, 188), dir(62, 188.5), dir(70, 190)], R), LH = (u) => 11.5 * (1 - smooth(0.05, 0.78, u)) + 0.35;
const MH = 25, MR = 30, walks = [new Line([dir(73, 0), dir(60, 350), dir(56, 336)], R), new Line([dir(70, 92), dir(52, 90), dir(34, 95)], R), new Line([dir(68, 268), dir(58, 272)], R), new Line([dir(6, 97), dir(-14, 92), dir(-34, 76)], R), new Line([dir(-50, 88), dir(-58, 120), dir(-52, 160)], R)];
export function height(d) {
  let h = (noise(d.x * 3 + 2, d.y * 3 + 7, d.z * 3) - 0.5) * 5 + (noise(d.x * 7.5 + 1, d.y * 7.5, d.z * 7.5 + 4) - 0.5) * 1.6; const calm = (c, r, e, y = 0) => { const a = away(d, c); if (a < r + e) h = y + (h - y) * smooth(r, r + e, a); };
  calm(AT.green, 21, 9); calm(AT.springs, 15, 9, 0.3); calm(AT.scale, 21, 7, 0.2); calm(AT.icicle, 8, 6, 0.5); calm(AT.wood, 13, 8, 0.4);
  // the mountain: a flat top, one slope a person can just walk up, crags on it
  { const a = away(d, AT.mount); if (a < MR + 4) { const t = cl((MR - a) / (MR - 7), 0, 1), craggy = Math.abs(noise(d.x * 13, d.y * 13 + 3, d.z * 13) - 0.5) * 2, q = MH * (t < 0.12 ? t * t / 0.24 : t > 0.94 ? 1 - (1 - t) * (1 - t) / 0.12 - 0.03 : t - 0.06) / 0.97; h = Math.max(0, h) * (1 - t) + q + (2.6 * craggy - 0.8) * Math.sin(Math.PI * t) ** 1.5; } }
  // a flat shoulder and a shallow trough down from it, to roll things: lane, ridge, gully
  const cut = (l, H, w, e, deep, ends = 3) => { const [a, u] = l.near(d); if (a > w + e) return; const y = H(u) - deep * (1 - Math.min(1, (a / w) ** 2)), k = smooth(w + e, w, a); h += (y - h) * k; };
  cut(lane, LH, 3.6, 4.5, 0.55);
  { const [a, u] = ridge.near(d); if (a < 16) { const y = RH(u) - 0.35 * (1 - Math.min(1, (a / 1.9) ** 2)) - Math.max(0, a - 1.9) * 1.55; if (y > h || a < 1.9) h = y; } }
  { const [a, u] = gully.near(d), w = 4.4, y = GH(u) - 0.3 * (1 - Math.min(1, (a / w) ** 2)); if (a < 15) { const bank = y + 4.6 * smooth(w, w + 3.2, a); h = a < w + 3.2 ? bank : bank + (h - bank) * smooth(w + 3.2, 15, a); } }
  calm(dir(-16, 326), 5.5, 6, 0.1);
  // water and ice
  { const a = away(d, AT.lake); if (a < 27) { h = 0.2 + (h - 0.2) * smooth(18, 27, a); h -= 3.4 * smooth(17.6, 14.5, a); } }
  { const [a, u] = creek.near(d); if (a < 15) { h = (h) * smooth(4.6, 13, a) + 0; const deep = 0.55 + 2.4 * smooth(FROZEN, FROZEN + 0.012, u); h -= deep * smooth(4.9, 3.7, a); } }
  // the blue canyon, and the round cave at its end
  { const [a, u] = canyon.near(d); if (a < 15) { const w = 4 + 0.7 * Math.sin(u * 15), deep = 8.5 * smooth(0, 0.2, u); h = 1.6 + (h - 1.6) * smooth(8, 15, a); h -= deep * smooth(w + 2.3, w, a); } }
  { const a = away(d, AT.cave); if (a < 22) { const [q, u] = canyon.near(d), mouth = q < 7 && u < 0.97, rim = 1.6 + (h - 1.6) * smooth(14, 22, a); h = mouth ? Math.min(h, rim) : rim; if (!mouth || a < 11.5) h = Math.min(h, 1.6 - 8.5 * smooth(13.2, 11.6, a)); } }
  // the palace stands on a hill, with a moat
  { const a = away(d, AT.palace); if (a < 32) { h = 3 + (h - 3) * smooth(21, 32, a); h -= 3.6 * smooth(12.2, 13.6, a) * smooth(19.6, 18.2, a); } }
  return h;
}
// painted: [metres outside the ice, metres outside bare stone, shade]
const stone = [[AT.springs, 9.5], [AT.scale, 7.5], [AT.palace, 11.8]];
export function paint(d) {
  let ice = 9, st = 9, sh = 0; const [c, u] = creek.near(d); if (u < FROZEN + 0.02) ice = Math.min(ice, Math.max(c - 3.7, (0.05 - u) * creek.len));
  for (const w of walks) st = Math.min(st, w.near(d)[0] - 1.05); for (const [p, r] of stone) st = Math.min(st, away(d, p) - r);
  const g = away(d, AT.green); st = Math.min(st, Math.abs(g - 14.2) - 0.9, g - 3.3);
  { const [a, u2] = canyon.near(d); if (a < 5.5 && u2 > 0.05) { sh = 0.12; for (const k of [0.47, 0.66]) st = Math.min(st, Math.max(a - 6, Math.abs(u2 - k) * canyon.len - 1.1)); } } { const a = away(d, AT.cave); if (a < 13) { ice = Math.min(ice, 3.2 - a > 0 ? a - 3.2 : 9); sh = 0.25; } }
  return [cl(ice, -9, 9), cl(st, -9, 9), sh];
}
export const water = (d) => { const [c, u] = creek.near(d); if (u > FROZEN && c < 5.4 && away(d, AT.lake) > 14) return -0.9; if (away(d, AT.lake) < 17.8) return -0.9; const p = away(d, AT.palace); return p > 11.8 && p < 20 ? 1.4 : -1e9; };

export const rules = {
  id: 'winter', name: 'Winter World', R, bpm: 96, drop: 9, height, paint, water, ground: { base: { kind: 'snow' }, path: { kind: 'ice' }, second: { kind: 'stone' } },
  build(w) {
    const land = w.land, pt = (d, h = 0) => d.clone().multiplyScalar(R + land.gd(d) + h), B = new Balls(w), along = (l, u, x = 0, turn = 0) => { const s = w.siteOn(l.at(u), l.at(Math.min(1, u + 0.01)).sub(l.at(Math.max(0, u - 0.01)))); return x || turn ? s.at(x, 0, turn) : s; }; w.S = { along, creekL: creek, canyonL: canyon }; const X = w.S, P = X.press = {};
    const press = (k, site, o) => { site.cyl(1.5, 0.3, 0.15, 4.8, { look: 'press', thin: true, see: true }); return (P[k] = B.press(site, o)); };

    // ================================================================ the village green. (x: right, east; z: ahead, north)
    const G = X.green = w.siteOn(AT.green, V(0, 0, -1)); w.start = G.at(0, -17.5, 0); press('green', G.at(0, -10.5));
    G.cyl(0, 0, 1.95, 4.85, { look: 'fountain' });
    w.goal({ id: 'leg', name: 'A Leg Up', hint: 'The frozen fountain on the green is just too high. Push the snowball to it, then jump on.', p: G.p(0, 6.3, 0) }); w.leaves(G.p(0, 0.9, -15.5), G.p(0, 0.9, -12), 3); w.leaves(G.p(0, 1, -8.5), G.p(0, 1, -3.4), 4);
    w.sign(G.p(2.2, 0, -12.5), 'Run into the snowball: it rolls, and grows. <b>Space</b> onto it: you ride', 'Run into the snowball: it rolls, and grows. Jump onto it: you ride');
    X.man = new Snowman(w, G.at(9.5, -3.5, 0), { goal: 'man' }); w.goal({ id: 'man', kind: 'custom', name: 'Some Assembly Required', hint: 'A hat, a carrot and no man. Bring him three snowballs, the big one first.', p: X.man.site.p(0, 1.5, -3.4) });
    // five little houses in a crescent
    X.homes = []; const EAVE = [2.9, 3.5, 3.1, 3.7, 3.9]; for (let i = 0; i < 5; i++) { const a = -152 + i * 28.5, s = G.at(S(a) * 18.6, Co(a) * 18.6, a), e = EAVE[i]; X.homes.push(s); s.e = e; s.i = i; const hollow = i === 4; if (!hollow) s.box(0, 0, 6, 5, e, { look: 'house', i, e }); const open = hollow ? { own: true, off: false, see: true } : {}; s.ramp(0, -1.45, 6.5, 2.9, e, e + 2.1, { lo: e - 0.25, belt: -1.6, nosafe: true, look: 'roofA', home: i, ...open }); s.ramp(0, 1.45, 6.5, 2.9, e + 2.1, e, { lo: e - 0.25, belt: 1.6, nosafe: true, look: 'roofB', home: i, ...open }); s.box(0, 0, 6.6, 1, e + 2.14, { lo: e + 1.6, look: 'crest', home: i, ...open }); if (!hollow) s.box(1.9, 1.75, 0.9, 0.9, e + 2.7, { lo: e, look: 'stack' }); }
    { const s = X.homes[0]; s.box(-4.1, 0.4, 1.7, 2.4, 1.0, { look: 'logs' }); s.box(-4.0, 1.0, 1.4, 1.2, 2.0, { look: 'logs', lo: 0.9 }); const notes = [s.p(-4, 3.4, 1)]; X.homes.forEach((h, i) => { notes.push(h.p(i % 2 ? 0.4 : -0.4, h.e + 3.2, 0)); if (i < 4) { const a = h.p(4.4, h.e + 3.6, 0), b = X.homes[i + 1].p(-4.4, X.homes[i + 1].e + 3.6, 0); notes.push(a.lerp(b, 0.5)); } }); w.goal({ id: 'roofs', kind: 'trail', name: 'Rooftop Delivery', hint: 'Touch the blue ring by the woodpile, then over all five roofs. They are slippery, like any good roof.', from: s.p(-5.7, 0.02, 2.8), notes, enough: notes.length - 1, time: 30, p: G.at(-8, 3).p(0, 1.4, 0) }); }
    // the last one is hollow: down its cold chimney
    X.village = new Village(w, X.homes[4], X.homes); w.goal({ id: 'flue', name: 'Down the Hatch', hint: 'Five houses, four of them with smoke. Nobody has lit the fifth.', p: X.homes[4].p(-1.4, 1.3, 0.4) }); w.leaves(X.homes[4].p(4.35, 2.5, 0), X.homes[4].p(4.35, 6.4, 0), 4);
    { const s = G.at(-9.5, -9, -130); s.box(0, 1.2, 3.4, 1.3, 1.05, { look: 'stall' }); w.goal({ id: 'cocoa', kind: 'bank', cost: 70, name: 'Cocoa, Seventy a Cup', hint: 'The striped stall on the green takes golden leaves. The cup is extra.', p: s.p(0, 1.9, 0.2) }); w.actors = [{ pos: s.p(0, 1.05, 1.2), up: s.n.clone(), fwd: s.e2.clone().negate(), speed: 0, scale: 3.6 }]; X.stall = s; }

    // ================================================================ Mount Prairie
    const M = X.mount = w.siteOn(AT.mount, V(0, 1, 0)); M.cyl(0, 0, 4.3, 3.6, { look: 'drum' }); M.ball(0, 0, 4.3, 3.6, { look: 'dome' });     // (x: east, z: towards the village)
    X.lift = new Lift(w, { from: G.at(9.5, 14.5), over: M }); w.goal({ id: 'dome', name: 'Do Not Get Off Here', hint: 'Take the chair lift. Its last stop is not the interesting one.', p: M.p(0, 9.4, 0) });
    // ten pins at the foot of the lane
    press('lane', along(lane, 0.02)); X.pins = new Pins(w, along(lane, 0.93), { goal: 'pins' }); w.goal({ id: 'pins', kind: 'custom', name: 'Ten Pins, One Idea', hint: 'Halfway up the mountain a lane begins. All ten at once; bigger is better.', p: along(lane, 0.93).p(-5.2, 1.4, 0) }); w.leafLine(new Line([lane.at(0.75), lane.at(0.4), lane.at(0.1)], R), 6, 1.2);
    // the sled run
    X.sled = new Sled(w, { goal: 'sled', top: M.at(5.6, 1.5) }); w.goal({ id: 'sled', kind: 'custom', name: 'The Long Way Down', hint: 'Sleds wait on top of the mountain. Lean, and go through all eight hoops.', p: X.sled.finish(3.2) });
    // the ridge, on a ball
    press('ridge', along(ridge, 0.0)); { const n = []; for (let i = 0; i < 9; i++) { const u = 0.16 + i * 0.098, d = ridge.at(u); n.push(d.clone().multiplyScalar(R + RH(u) + 2.7)); } w.goal({ id: 'ridge', kind: 'trail', name: 'Keep Your Feet Moving', hint: 'East of the mountain top runs a narrow ridge. On foot you are too slow, and too short.', from: along(ridge, 0.055).p(0, 0.02, 0), notes: n, time: 9.5, p: pt(ridge.at(1), 1.5) }); }
    // the avalanche
    X.snow = new Avalanche(w, gully, { goal: 'quiet' }); w.goal({ id: 'quiet', kind: 'custom', name: 'Please Whisper', hint: 'The gully behind the mountain. Whatever you do, do not look back.', p: along(gully, 0.985).p(0, 1.4, 0) });

    // ================================================================ the warm springs
    const H = X.springs = w.siteOn(AT.springs, V(0, 1, 0)); press('springs', H.at(-15, 6)); H.cyl(0, 0, 2.1, 17, { look: 'sinter' }); X.vents = new Vents(w, [0, 120, 240].map(a => H.at(S(a) * 5.4, Co(a) * 5.4)), { goal: 'steam' });
    w.goal({ id: 'steam', name: 'Under Pressure', hint: 'Three steam holes, one tall rock. Put a cork in two of them.', p: H.p(0, 18.5, 0) }); for (let i = 0; i < 6; i++) { const a = i * 60 + 30; H.at(S(a) * 9.6, Co(a) * 9.6).cyl(0, 0, 1.5, 0.35 + (i % 3) * 0.35, { look: 'terrace' }); }
    // the big scale
    const W = X.scale = w.siteOn(AT.scale, V(0.2, 0, 1)); X.balance = new Balance(w, W, { need: 0.95 }); press('scale', W.at(-19, 7)); for (const [x, z] of [[-9.8, -5.2], [-9.8, 5.2], [-4, 6.2]]) { const f = W.at(x, z); f.cyl(0, 0, 0.45, 1.2, { look: 'brazier' }); B.fire(f.p(0, 0.6, 0), 2.4); }
    w.goal({ id: 'scale', name: 'The Tipping Point', hint: 'A scale the size of a barn. The stone round it is warm, so bring more snow than you need.', p: X.balance.goalP });

    // ================================================================ the frozen creek and the lake
    { const path = [], talk = 'Skates are for the slow. To the orange flag!'; for (let i = 0; i <= 14; i++) path.push(pt(creek.at(0.03 + (FROZEN - 0.13) * i / 14), 0.04)); w.goal({ id: 'race', kind: 'race', name: 'Figure Eight to Ten', hint: 'Where the creek begins, a squirrel is warming up. Leap; ice remembers speed.', path, speed: 7.8, talk, near: 5 }); }
    X.thaw = new Thaw(w, creek, FROZEN); { const e = along(creek, 0.955, 0); e.y0 = -0.9; e.cyl(0, 0, 2, 0.55, { lo: -3, look: 'rock' }); w.find('thin').p.copy(e.p(0, 1.8, 0)); X.thinEnd = e; }
    const K = X.lake = w.siteOn(AT.lake, V(0, 1, 0), 0); K.cyl(0, 0, 3, 0.7, { lo: -4, look: 'isle' }); K.cyl(0.4, 0.6, 1.4, 2.6, { lo: 0, look: 'rock' }); press('lake', K.at(-8, 18)); w.goal({ id: 'raft', name: 'Meltwater', hint: 'An island in the lake, and no boat. Something round floats very well. For a while.', p: K.p(0.4, 4, 0.6) }); w.leaves(K.p(-13, 1.6, 2.6), K.p(-5, 1.6, 1), 5);

    // ================================================================ the big icicle
    { const I = X.icicle = w.siteOn(AT.icicle, V(0, 1, 0)); I.cyl(0, 0, 2.6, 13.6, { look: 'spire', r1: 2.1 }); I.cyl(0, 0, 1.5, 23, { lo: 12, look: 'spire', r1: 0.9 }); const st = (a, r, y, o = {}) => I.at(0, 0, a).put('box', 0, r, { w: 1.25, l: 1.15, h: y, lo: y - 0.6, look: 'icestep', ...o }); X.ice = [st(0, 3.7, 1.9), st(42, 3.8, 3.9), st(84, 3.8, 5.8)];
      // glass slides: they carry you off, so keep going
      const sl = (a, y, dirn) => I.at(0, 0, a).put('ramp', 0, 4.1, { w: 1.3, l: 2.1, h0: y - 0.5 * dirn, h1: y + 0.5 * dirn, turn: 90, lo: y - 1.1, belt: -3.2 * dirn, nosafe: true, look: 'glide' }); X.ice.push(sl(130, 7.7, 1), sl(182, 9.5, 1)); X.ice.push(st(226, 4.3, 11.6)); I.cyl(0, 0, 3.3, 14, { lo: 13.4, look: 'collar' });
      // two fins to jump between
      const F = I.at(0, 0, 300); X.fins = F; F.box(-1.75, 2.5, 0.7, 2.4, 20.2, { lo: 16.3, look: 'fin' }); F.box(1.75, 2.5, 0.7, 2.4, 19.4, { lo: 13.6, look: 'fin' }); for (const [a, y] of [[0, 21.0], [58, 22.4]]) X.ice.push(st(a, 2.7, y, { w: 1, l: 1, falls: 0.8 })); I.cyl(0, 0, 1.7, 23.6, { lo: 22.9, look: 'collar' }); w.goal({ id: 'icicle', name: 'It Grew the Wrong Way Up', hint: 'The tallest icicle in the world. Some steps let go of you; some you let go of.', p: I.p(0, 25, 0) }); for (const [a, r, y] of [[20, 4, 4.3], [106, 4.1, 8.4], [156, 4.2, 10.2]]) w.leaf(I.at(0, 0, a).p(0, y, r)); for (const y of [15.4, 17.4, 19.2]) w.leaf(F.p(0, y, 2.6)); }

    // ================================================================ the blue canyon: three doors of ice, then the cave
    press('canyon', along(canyon, 0.2)); X.doors = [[0.4, 0.8], [0.585, 1.05], [0.77, 1.3]].map(([u, r], i) => wall(w, along(canyon, u), { w: 11.5, h: 8.2, l: 0.7 + i * 0.35, need: r, i })); { const s = along(canyon, 0.86, -3.1); X.vault = s; w.goal({ id: 'knock', name: 'Knock, Then Knock Harder', hint: 'Three doors of ice in the blue canyon. The snowball has to grow up on the way.', p: along(canyon, 0.86).p(0, 1.3, 0) }); }
    const Cv = X.cave = w.siteOn(AT.cave, V(0, 1, 0)); X.crystals = new Crystals(w, Cv, { goal: 'crystals' }); w.goal({ id: 'crystals', kind: 'custom', name: 'One Good Tone After Another', hint: 'In the cave at the end of the canyon one crystal shines. Touch it, and see who answers.', p: Cv.p(0, 7.5, 0) });

    // ================================================================ the lantern wood
    const N = X.wood = w.siteOn(AT.wood, V(0, 1, 0)); X.geese = new FatGeese(w); press('wood', N.at(0, -2)); for (let i = 0; i < 5; i++) { const a = i * 72 + 20, r = 9 + (i % 2) * 3; w.goose(N.d(S(a) * r, Co(a) * r).multiplyScalar(R + 0.9), { flock: 'snow', r: 8, look: 'fat', scale: 1.15, fast: 5.6 }); } w.goal({ id: 'geese', kind: 'flock', flock: 'snow', name: 'Five of These Are Not Snowballs', hint: 'In the lantern wood lie round white things. Five of them bite.', p: N.p(0, 1.6, 2) });
    for (let i = 0; i < 9; i++) { const a = i * 40 + 5, r = 6 + (i % 3) * 3.4, s = N.at(S(a) * r, Co(a) * r); s.cyl(0, 0, 0.12, 2.9, { look: 'lantern', thin: true }); } X.mounds = [30, 75, 160, 200, 250, 310].map((a, i) => N.at(S(a) * (6 + i % 2 * 5), Co(a) * (6 + i % 2 * 5)));

    // ================================================================ the ice palace, on the night side
    const Q = X.palace = w.siteOn(AT.palace, V(0, 1, 0), 3); X.king = new IceKing(w, Q, { goal: 'king' }); w.goal({ id: 'king', kind: 'boss', name: 'The Snowball Effect', hint: 'He lives in the ice palace under the northern lights, and he has plenty of snow up there.' });

    // ================================================================ drums, trees, leaves
    const post = (s, to, name, high) => { s.cyl(0, 0, 1.4, 0.5, { launch: { to, high } }); w.sign(s.at(2.5, 0).p(0, 0, 0), `Stand on the drum: ${name}`); };
    post(G.at(16.5, -5), H.at(-11, 11).p(0, 0.2, 0), 'the Warm Springs', 16); post(G.at(15.5, 3.5), pt(dir(62, 280).lerp(AT.icicle, 0.45).normalize(), 0.2), 'the Blue Canyon', 15); post(G.at(6.5, -16.5), K.at(-11.5, 18.5).p(0, 0.2, 0), 'the Lake', 20); post(G.at(3.2, 16.8), M.at(-5, 4.5).p(0, 0.2, 0), 'the Mountain Top', 9);
    post(H.at(11, -13), N.at(-3, 13).p(0, 0.2, 0), 'the Lantern Wood', 16); post(N.at(-13, -6), Q.at(0, 24).p(0, 0.2, 0), 'the Ice Palace', 18); post(along(gully, 0.985, 5.5).at(3, 0), Q.at(3, 24).p(0, 0.2, 0), 'the Ice Palace', 12);
    X.home = [H.at(-10, -12), N.at(12, 6), K.at(-4, 20.5), w.site(-13, 247), Q.at(-6, 25), X.sled.end.at(4.5, 3)]; for (const q of X.home) q.cyl(0, 0, 1.4, 0.5, { launch: { to: G.p(0, 0.2, -14), high: 20 }, home: true }); { const s = X.sled.end.at(-4.5, 3); s.cyl(0, 0, 1.4, 0.5, { launch: { to: M.at(-5, 4.5).p(0, 0.2, 0), high: 16 } }); w.sign(s.at(2.5, 0).p(0, 0, 0), 'Stand on the drum: up again'); }
    for (const l of walks) w.leafLine(l, 6); w.leafLine(new Line([creek.at(0.08), creek.at(0.25), creek.at(0.45)], R), 9);
    // firs: a list for the picture, and a trunk each to bump into
    let q = 90210; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647), firs = X.firs = [], clear = [[AT.green, 22.5], [AT.springs, 19], [AT.scale, 14], [AT.lake, 21], [AT.icicle, 10], [AT.cave, 15.5], [AT.palace, 25]], d = V(); for (let n = 0; n < 4000 && firs.length < 185; n++) { d.set(r() - 0.5, r() - 0.5, r() - 0.5); if (d.lengthSq() > 0.25) continue; d.normalize(); if (clear.some(([c, a]) => away(d, c) < a)) continue; const m = away(d, AT.mount); if (m < 12 || (m < 28 && r() < 0.45)) continue; if (canyon.near(d)[0] < 8.8 || creek.near(d)[0] < 6 || ridge.near(d)[0] < 6 || gully.near(d)[0] < 9.5 || lane.near(d)[0] < 7.5) continue; if (paint(d)[1] < 1.5 || X.sled.near(d) < 5.5 || X.lift.near(d) < 4 || land.slope(pt(d), V()).length() > 1.2) continue; const p = pt(d); if (firs.some(t => t.p.distanceTo(p) < 4.2) || !w.free(d, 2.2)) continue; firs.push({ p, d: d.clone(), s: 3.6 + r() * r() * 5, turn: r() * 6.3, lean: r() }); }
    for (const t of firs) land.add({ k: 'cyl', n: t.d, r: 0.16 + t.s * 0.03, h: land.gd(t.d) + t.s * 0.8, lo: land.gd(t.d) - 1, y0: land.gd(t.d), thin: true, see: true, fir: t });
  },
};
void THREE;
