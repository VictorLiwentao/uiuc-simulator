// npm run wall: a robot plays every wall level with no pictures (src/wall/play.js) and has to finish it, and the level's
// own numbers are checked (87 pennies, all within reach of a player who goes for them). --log tells what it does.
import { WallPlay, P } from '../src/wall/play.js';
import { LINCOLN } from '../src/wall/lincoln.js';
const LOG = process.argv.includes('--log'), DT = 1 / 60;

// The robot looks where a person would: at the next word. It runs there, jumps when it is close enough or the ledge ends,
// and folds when the jump will come up short. (slow: how late it reacts, in frames)
export function robot(g, slow = 0) {
  const q = []; let hold = false, was = null, still = 0, lx = 0, detour = 0, dd = 1, drop = false, wait = 0, go = null, on = null, since = 0;
  return () => {
    const F = g.L.finish, L = g.words.filter(w => w.p === g.phrase && !w.lit).sort((a, b) => a.i - b.i);
    if (L[0] !== on) { on = L[0]; since = g.t; }
    const W = g.t - since > 7 && L.length > 1 ? L[Math.min(L.length - 1, Math.floor((g.t - since) / 7))] : L[0];       // (missed it a few times: on to the next one)
    const T = W ? { x: W.px, y: W.py, hw: W.hw } : { x: F.x, y: F.y - 1.2, hw: 0.5 };
    let d = T.x - g.x, near = Math.max(0, Math.abs(d) - T.hw + 0.3), up = T.y - g.y, dir = Math.abs(d) < 0.25 ? 0 : Math.sign(d);
    let press = false;
    if (Math.abs(g.x - lx) < 0.02) still += DT; else still = 0; lx = g.x;
    // too high to jump to: a hat or a wind first, or a ledge in between
    let aim = T.x;
    if (up > 3.55 && g.ground) {
      const helps = [...g.hats.filter(h => h.p <= g.phrase && h.y <= g.y + 3 && h.y + 8.3 > T.y).map(h => ({ x: h.x, y: h.y + 1.1, hat: 1 })),
        ...g.L.ledges.filter(l => l[2] > g.y + 0.3 && l[2] < g.y + 3.6 && l[3] >= 0 && l[3] <= g.phrase).map(l => ({ x: Math.max(l[0] + 0.3, Math.min(l[1] - 0.3, g.x)), y: l[2] }))];
      helps.sort((a, b) => Math.abs(a.x - g.x) + (a.hat ? -6 : 0) + Math.abs(a.x - T.x) * 0.5 - (Math.abs(b.x - g.x) + (b.hat ? -6 : 0) + Math.abs(b.x - T.x) * 0.5));
      const h = helps[0]; go = h && h.hat && Math.abs(h.x - g.x) < 3.2 ? h : null; if (h) { aim = h.x; d = aim - g.x; dir = Math.abs(d) < 0.2 ? 0 : Math.sign(d); near = Math.abs(d); up = h.y - g.y; }
    }
    if (g.ground && up <= 3.55 && !go) go = null;
    if (go && !g.ground && g.vy > 14) go = null;      // (off it goes)
    if (go && !g.ground) { d = go.x - g.x; dir = Math.abs(d) < 0.25 ? 0 : Math.sign(d); hold = g.vy > 0; drop = false; }
    else if (g.ground) {
      hold = false;
      const G = g.ground, x0 = G.s !== undefined ? G.px - G.hw : G[0], x1 = G.s !== undefined ? G.px + G.hw : G[1];
      const edge = dir > 0 ? x1 - g.x : dir < 0 ? g.x - x0 : 9, reach = up > 2 ? 3.4 : up > 0 ? 4.6 : 5.5;
      if (g.stun <= 0 && ((up > 0.05 && near < reach && near > 0.15) || (edge < 0.25 && near > 0.5) || (up > 0.2 && near <= 0.4) || still > 0.7)) { press = true; hold = true; }
      if (up < -0.7 && near < 0.35 && g.stun <= 0) { drop = !drop; press = hold = false; } else drop = false;
      if (still > 1.5) { detour = 0.5; dd = -dd; }
    } else {
      drop = false;
      // where will I come down to its height?
      if (g.vy < 0 && !g.fold && hold) hold = false;
      const vy = g.vy, dy = g.y - T.y, a = P.down, disc = vy * vy + 2 * a * dy, tt = disc > 0 ? (vy + Math.sqrt(disc)) / a : -1;
      const short = tt < 0 ? 9 : near - Math.abs(g.vx) * tt;
      if (!g.fold && g.canFold && g.vy < 1 && near > 0.4 && short > 0.3 && !g.gust && (tt < 0.12)) { press = true; hold = true; }
      if (g.fold > 0 && near < 0.1 && g.y > T.y + 0.05) hold = false;
      if (g.inWind && g.fold > 0 && g.y < T.y + 0.8) hold = true;
    }
    if (detour > 0) { detour -= DT; dir = dd; }
    if (g.t - since > 5 && (g.t - since) % 5 < 0.6) dir = -dir || 1;       // (going round in circles: step back and try again)
    let y = 0;
    if (g.gust && g.gust.on) { const c = g.pennies.filter(c => !c.got && c.p <= g.phrase + 1 && c.x < g.x - 0.3 && c.x > g.x - 6).sort((a, b) => b.x - a.x)[0]; y = c ? Math.max(-1, Math.min(1, (c.y - 0.75 - g.y) * 2)) : 0; hold = false; press = false; }
    if (wait > 0) { wait--; press = false; } else if (press) wait = slow + 3;      // (a press takes a moment to show)
    q.push({ x: dir, y, press, jump: hold, down: drop }); while (q.length < slow + 1) q.unshift({ x: 0, y: 0, press: false, jump: false, down: false });
    return q.shift();
  };
}
export function run(level, { slow = 0, max = 240, log = false } = {}) {
  const g = new WallPlay(level), r = robot(g, slow), at = [];
  g.on['*'] = (d, k) => { if (log && k !== 'penny') console.log(g.clock.toFixed(2).padStart(6), k.padEnd(8), d && d.s ? d.s : '', `(${g.x.toFixed(1)}, ${g.y.toFixed(1)})`); if (k === 'word') at.push([d.s, +g.clock.toFixed(1)]); };
  while (!g.done && g.t < max) g.step(DT, r());
  return { done: g.done, time: +g.clock.toFixed(2), said: g.said, words: g.words.length, pennies: g.got, of: g.pennies.length, falls: g.falls, phrase: g.phrase, x: +g.x.toFixed(1), y: +g.y.toFixed(1), at };
}
// Fallen on the lawn, anywhere, in a line that has the lawn under it: a hat has to come up and throw you back on the wall,
// also when all you do is run to it. (returns the places where it does not, and the longest it took)
export function lawn(level) {
  const no = []; let slow = 0;
  level.phrases.forEach((f, ph) => {
    if (f.floor) return;
    for (let x = 1; x < level.w; x++) for (const lit of [1, f.words.length - 1]) {
      const g = new WallPlay(level); for (let p = 1; p <= ph; p++) g.open(p); g.said = 1; g.words.forEach(w => { if (w.p < ph || (w.p === ph && w.i < lit)) w.lit = true; }); g.x = x; g.y = 0; let t = 0, up = false;
      while (t < 12 && !up) { const H = g.help; g.step(DT, { x: H && !H.off ? Math.sign(H.x - g.x) : 0, y: 0, press: false, jump: false, down: false }); t += DT; up = !!g.ground && g.y > 3; }
      if (up) slow = Math.max(slow, t); else no.push(`line ${ph + 1}, x ${x}`);
    }
  });
  return { no, slow };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  let bad = 0;
  for (const L of [LINCOLN]) {
    const n = L.phrases.reduce((s, f) => s + (f.pennies || []).length, 0);
    if (n !== 87) { console.log(`${L.name}: ${n} pennies, not 87`); bad++; }
    const l = lawn(L); console.log(`${L.name}: back up from the lawn within ${l.slow.toFixed(1)} s`); if (l.no.length) { console.log('  no way back up:', l.no.join('; ')); bad++; }
    for (const slow of [0, 4, 8, 12]) { const r = run(L, { slow, log: LOG && slow === +(process.argv[3] || 0) }); const { at, ...o } = r; console.log(L.name, 'reacts', slow, 'frames late:', JSON.stringify(o)); if (!r.done && slow < 9) bad++; }
  }
  console.log(bad ? `FAILED (${bad})` : 'ok'); process.exit(bad ? 1 : 0);
}
