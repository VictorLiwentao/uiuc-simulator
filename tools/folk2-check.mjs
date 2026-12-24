// Plays the rules of five of the campus characters' requests (src/folk/folk2-rules.js) without a browser: a patient player wins
// each, a careless one can still come back, and nobody wins by standing still. npm run folk2
import { Drum, BEATS, NEED, BEAT, beatAt, WINDOW, TUNE, SONG, Cup, Shaker, SIPS, ENOUGH, STOPS, Book, BOOK, daysLate, fine, Regatta, RACE } from '../src/folk/folk2-rules.js';
import { M } from '../src/moves.js';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok    ' : 'WRONG ') + t); };
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;

// ---- Tilly: a clumsy phone player (0.12 s off either way, one beat in six slept through) passes; no jumps, or jumps at random, do not
{
  const play = (touch, press) => { const d = new Drum(touch); while (!d.over) { if (press(d.t)) d.hit(); d.step(1 / 60); } return d; };
  const clumsy = (seed, touch) => { const r = rng(seed), at = []; for (let i = 0; i < BEATS; i++) if (r() > 1 / 6) at.push(beatAt(i) + (touch ? 0.09 : 0) + (r() - 0.5) * 0.24); return (t) => at.length && t >= at[0] ? (at.shift(), true) : false; };
  let w = 0; for (let s = 1; s <= 200; s++) w += play(s % 2, clumsy(s, s % 2)).won; ok(w > 170, `Tilly: ${w} of 200 clumsy players keep the beat`);
  ok(!play(false, () => false).won, 'Tilly: silence does not pass');
  ok(2 * BEAT > 2 * M.jump[0] / M.g + 0.1, `Tilly: a jump (${(2 * M.jump[0] / M.g).toFixed(2)} s) lands before the next beat (${(2 * BEAT).toFixed(2)} s)`);
  ok(WINDOW < BEAT / 1.8, 'Tilly: the off beats are not beats'); ok(TUNE.every(([a, n, l], i) => a + l <= (TUNE[i + 1] ? TUNE[i + 1][0] : SONG) + 1e-9), 'Tilly: one tuba, one note at a time');
  ok(NEED < BEATS * 0.7, `Tilly: ${NEED} of ${BEATS} is enough`);
}
// ---- Ollie: what is left of a full cup after ways of getting there
{
  // path: legs [metres, turn at the end in radians]; speed; jumps: one every so many metres
  const go = (v, { jumps = 0, turn = 6, acc = 26, wild = 0, land = 6.8, roll = false, len = 150, dt = 1 / 60 } = {}) => {
    const cup = new Cup(), sh = new Shaker(); let x = 0, z = 0, f = 0, sp = 0, s = 0, want = 0, t = 0, nj = jumps, leg = 28, side = 1;
    while (s < len && t < 200 && cup.fill > 0) {
      sp += Math.max(-30 * dt, Math.min(acc * dt, v - sp)); if (s > leg) { leg += 28; want += side * 0.8; side = -side; }
      const w = want + (wild ? Math.sin(t * 5) * wild : 0); f += (w - f) * Math.min(1, dt * turn);
      const dx = Math.sin(f) * sp * dt, dz = -Math.cos(f) * sp * dt; x += dx; z += dz; s += sp * dt; t += dt; sh.step(dx, dz, dt, f); cup.step(dt, sh.ax, sh.ay, roll ? 0 : sp);
      if (jumps && s > nj) { nj += jumps; cup.bump(land); }
    }
    return cup;
  };
  const walk = go(3), run = go(7), hop = go(7, { jumps: 9 }), bike = go(9, { acc: 5, turn: 3, roll: true }), wild = go(7, { wild: 0.8 }), board = go(20, { acc: 14, turn: 3, roll: true, len: 170 });
  const n = (c) => c.sips + ' of ' + SIPS;
  ok(walk.sips >= 8 && walk.sips < SIPS, `Ollie: a walk leaves ${n(walk)} sips`); ok(run.sips >= 3 && run.sips < walk.sips, `Ollie: a run leaves ${n(run)}`);
  ok(bike.sips >= 3 && bike.sips <= walk.sips, `Ollie: a careful bike leaves ${n(bike)}`); ok(board.sips >= 1 && board.sips < walk.sips, `Ollie: a board leaves ${n(board)}`);
  ok(hop.sips < ENOUGH, `Ollie: running and jumping all the way leaves ${n(hop)}`); ok(wild.sips < run.sips, `Ollie: weaving about leaves ${n(wild)}`);
  const slow = go(3, { dt: 1 / 20 }), fast = go(3, { dt: 1 / 120 }); ok(Math.abs(slow.sips - fast.sips) <= 2, `Ollie: the same at 20 and 120 frames a second (${slow.sips}, ${fast.sips})`);
  const s = new Shaker(); for (let i = 0; i < 9; i++) s.step(0.05, 0, 1 / 60, 0); ok(s.step(60, 0, 1 / 60, 0) === true, 'Ollie: a teleport is noticed'); ok(!s.step(28 / 20, 0, 1 / 20, 0), 'Ollie: a boosted board is not one');
}
// ---- Bram: one true fact at each stop, not always in the same place, and short enough to read on a phone
{
  ok(STOPS.length === 3 && STOPS.every(s => s.facts.length === 3 && s.facts.filter(f => f.ok).length === 1), 'Bram: three stops, one true fact each');
  ok(new Set(STOPS.map(s => s.facts.findIndex(f => f.ok))).size === 3, 'Bram: the true one is somewhere else every time');
  ok(STOPS.every(s => s.facts.every(f => f.t.length <= 42 && f.say.length <= 110)), 'Bram: short lines');
}
// ---- the book: a runner who hops now and then never loses it; one who only walks loses it and always gets it back with a plain jump
{
  const single = M.jump[0] ** 2 / (2 * M.g); ok(BOOK.floatMax <= single + BOOK.hand + BOOK.up, `the book: never out of reach of a jump (${BOOK.floatMax} m, a hand gets to ${(single + BOOK.hand + BOOK.up).toFixed(2)})`);
  ok(BOOK.floatMax > BOOK.hand + BOOK.up, 'the book: when it has risen, standing under it is not enough');
  const trip = (hop, riding) => { const b = new Book(0, 0), P = { x: 0, y: 0, z: 0 }; let t = 0, air = 0, vy = 0, last = 0; b.slips = 0;
    while (P.z < 285 && t < 400) {
      const dt = 1 / 60; t += dt; const tx = 0, tz = 286;
      if (b.held) P.z += 6 * dt; else { const d = b.z - P.z; P.z += Math.sign(d) * Math.min(Math.abs(d), 6 * dt); P.x += (b.x - P.x) * 0.2; if (Math.abs(d) < 0.5 && P.y <= 0 && b.loose > 0.6) vy = M.jump[0]; }
      if (b.held && hop && P.y <= 0 && t - last > hop) { vy = M.jump[0]; last = t; }
      if (vy || P.y > 0) { P.y += vy * dt; vy -= M.g * b.gravity * dt; if (P.y <= 0) { P.y = 0; vy = 0; b.land(false); } }
      b.step(dt, P, riding, tx, tz);
    } return { t, b }; };
  const h = trip(3.5), w = trip(0), r = trip(0, true);
  ok(h.b.slips === 0 && h.t < 60, `the book: a hop every 3.5 s keeps hold of it (${h.t.toFixed(0)} s, ${h.b.slips} slips)`);
  ok(w.b.slips >= 3 && w.t < 90, `the book: without hopping it gets away ${w.b.slips} times and still arrives (${w.t.toFixed(0)} s)`); ok(r.b.slips > w.b.slips && r.t < 150, `the book: worse on wheels (${r.b.slips} times, ${r.t.toFixed(0)} s)`);
  ok(daysLate(new Date(1912, 4, 5)) === 1 && /^\$[\d,]+\.\d\d$/.test(fine(new Date(2026, 11, 23))), `the book: the fine is ${fine(new Date(2026, 11, 23))}`);
}
// ---- the regatta: nobody at the bank loses, a splash now and then from behind wins most races, in about a minute
{
  const race = (seed, wait, back, slack = 0) => { const r = new Regatta(seed), q = rng(1 + seed * 1e6 | 0); let next = RACE.start + wait; while (!r.over && r.t < 200) { if (wait && r.t > next) { r.splash(-back + (q() - 0.5) * slack, 9.5 + q() * 2); next = r.t + wait * (0.8 + q() * 0.5); } r.step(1 / 60); } return r; };
  const many = (...a) => { let w = 0, t = 0; for (let i = 0; i < 100; i++) { const r = race(i / 100, ...a); w += r.won; t += r.t; } return [w, t / 100]; };
  const [w0] = many(0, 0), [w1, t1] = many(3.2, 3.5, 5), [w2, t2] = many(1.6, 4.5, 3), [w3] = many(2.2, 0, 2);
  ok(w0 < 5, `the regatta: a duck left alone wins ${w0} of 100`); ok(w1 >= 55, `the regatta: a splash every three seconds or so wins ${w1} of 100 (${t1.toFixed(0)} s)`);
  ok(w2 >= 90, `the regatta: a keen splasher wins ${w2} of 100 (${t2.toFixed(0)} s)`); ok(t2 > 35 && t1 < 75, 'the regatta: about a minute'); ok(w3 < w2, `the regatta: splashing from beside it only pushes it across (${w3} of 100)`);
}
console.log(bad ? `${bad} wrong` : 'folk2: all good'); process.exit(bad ? 1 : 0);
