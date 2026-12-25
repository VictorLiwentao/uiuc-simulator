// npm run tag: Quad Tag without a browser. Whole rounds played by robots with human hands: they see late, decide now and then and
// steer with a wobble. A beginner catches people often and usually gets bronze; gold takes long chains and never comes by accident.
//   --log: every round; --one <kind> <seed>: what happens in one
import { TagPlay, ARENA, PILE, BENCHES, HEAPS, MEDALS, TIME, LAST, CAST, RUN, worth, lift, toBench } from '../src/tag/play.js';
const LOG = process.argv.includes('--log'), DT = 1 / 60; let bad = 0; const ok = (c, s) => { console.log(`${c ? 'ok ' : 'BAD'} ${s}`); if (!c) bad++; };
const hyp = Math.hypot, rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, need = Object.fromEntries(MEDALS);

// late: s behind what happens; every: s between two decisions; wob: rad the stick wanders; keys: eight directions only; bank: how long
// a chain they take home; hold: whether they wait for the ring before they dive; lead: how well they run to where somebody will be
export const HANDS = {
  beginner: { late: 0.3, every: 0.55, wob: 0.6, keys: true, bank: 2, hold: 0.25, lead: 0, dive: 0.5 },
  steady: { late: 0.24, every: 0.35, wob: 0.28, keys: true, bank: 4, hold: 0.7, lead: 0.4, dive: 0.75 },
  good: { late: 0.17, every: 0.16, wob: 0.1, keys: false, bank: 8, hold: 1, lead: 0.8, dive: 1, brave: true },
};
export function round(H, seed, watch) {
  const g = new TagPlay(seed), R = rng(seed * 7919 + 13), seen = []; for (let i = 0; i < 40; i++) R(); let next = 0, ax = 0, az = -1, w = 0, wv = 0, cool = 0, goal = null, i = 0; const ev = {}; for (const k of ['take', 'in', 'bank', 'snap', 'wind', 'dive', 'miss', 'puff', 'hide', 'step', 'past', 'taunt', 'join', 'bell', 'late', 'plough', 'vault', 'over']) g.on[k] = (d) => { ev[k] = (ev[k] || 0) + 1; if (k === 'take') { ev[d.how] = (ev[d.how] || 0) + 1; (ev.at || (ev.at = [])).push(g.t); ev.run = Math.max(ev.run || 0, d.run); } if (watch) watch(g, k, d); };
  for (; i < 60 * 120 && !g.over; i++) {
    seen.push({ me: { x: g.me.x, z: g.me.z }, n: g.n, left: g.left, wind: !!g.charge, aim: g.aim && { i: g.aim.i, sure: g.sure(g.aim), d: hyp(g.aim.x - g.me.x, g.aim.z - g.me.z) }, P: g.folk.map(p => ({ s: p.s, x: p.x, z: p.z, vx: p.vx, vz: p.vz, safe: p.safe, kind: p.kind, puff: p.puff > 0 })) }); if (seen.length > H.late * 60 + 1) seen.shift(); const S = seen[0], m = g.me;
    if (H.move) { const q = H.move(g, i); g.step(DT, q); continue; }
    if ((next -= DT) <= 0) {
      next = H.every * (0.7 + R() * 0.6); const time = S.left, enough = S.n >= H.bank || (S.n > 0 && (time < 7 || g.last)) || (S.n >= 4 && S.wind && H.brave && hyp(m.x, m.z) < 8);
      if (enough) goal = 'pile'; else { let b = -1, bd = 1e9; S.P.forEach((p, j) => { if (!['run', 'wind', 'dizzy'].includes(p.s) && !(p.s === 'hid' && H.lead > 0.3) && p.s !== 'charge') return; const d = hyp(p.x - m.x, p.z - m.z) + (p.kind === 'sprint' && !p.puff ? H.lead * 6 : 0) - (p.puff ? H.lead * 3 : 0) - (p.kind === 'champ' ? H.lead * 4 : 0) - (H.brave && (p.s === 'wind' || p.s === 'charge') ? 5 : 0) + (j === goal ? -1.5 : 0); if (d < bd) { bd = d; b = j; } }); goal = b; }
      if (goal === 'pile') { ax = -m.x; az = -m.z; } else if (goal >= 0) { const p = S.P[goal], d = hyp(p.x - m.x, p.z - m.z), q = H.lead * Math.min(1, d / RUN); ax = p.x + p.vx * q - m.x; az = p.z + p.vz * q - m.z; } else { ax = -m.x; az = -m.z; }
    }
    wv += (R() - 0.5) * 0.9 - wv * 0.06; w += (wv * 0.35 - w) * 0.12; let a = Math.atan2(az, ax) + clamp(w, 1.6) * H.wob; if (H.keys) a = Math.round(a / (Math.PI / 4)) * Math.PI / 4;
    cool -= DT; let dive = false; if (S.aim && cool <= 0 && goal !== 'pile') { const want = R() < H.hold ? S.aim.sure : S.aim.d < 6.5; if (want && R() < H.dive * 0.2) { dive = true; cool = 0.5; } }
    g.step(DT, { x: Math.cos(a), z: Math.sin(a), dive });
    for (const p of g.folk) if (p.s !== 'away' && hyp(p.x, p.z) > ARENA.r + 1.2 && p.safe < 0) ev.out = (ev.out || 0) + 1; for (let k = 0; k < g.chain.length; k++) { const a = k ? g.chain[k - 1] : g.me, b = g.chain[k]; ev.gap = Math.max(ev.gap || 0, hyp(a.x - b.x, a.z - b.z)); }
  }
  return { g, ev, score: g.score, secs: i / 60 };
}
const clamp = (v, k) => Math.max(-k, Math.min(k, v)), med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)], pct = (a, f) => Math.round(a.filter(f).length / a.length * 100);
const one = process.argv.indexOf('--one'); if (one > 0) { const r = round(HANDS[process.argv[one + 1]], +process.argv[one + 2], (g, k, d) => { if (!['taunt', 'vault'].includes(k)) console.log(g.t.toFixed(1).padStart(5), k.padEnd(7), d && d.p ? d.p.kind : '', d && d.how || '', `chain ${g.n} score ${g.score}`); }); console.log(r.score); process.exit(0); }

ok(worth(4) === 100 && worth(8) === 360, 'four in one chain are worth 100, eight 360'); ok(CAST.filter(c => !c[1]).length >= 3 && CAST.at(-1)[1] < TIME - 15, 'enough to chase from the start, and time to catch the last one');
for (const o of [...BENCHES, ...HEAPS]) ok(hyp(o.x, o.z) + 1.6 < ARENA.r && hyp(o.x, o.z) > PILE.r + 3, `something stands at ${o.x}, ${o.z}, clear of the edge and the pile`); ok(BENCHES.every(b => lift(b.x, b.z) > 0.8 && toBench(b, b.x, b.z) === 0) && lift(0, 0) === 0, 'benches are jumped, the pile is not');
const N = 60, out = {};
for (const [name, H] of Object.entries(HANDS)) {
  const R = Array.from({ length: N }, (_, i) => round(H, i + 1)), s = R.map(r => r.score); out[name] = R; const av = (f) => (R.reduce((x, r) => x + (f(r) || 0), 0) / N).toFixed(1); let wait = 0, first = 0; for (const r of R) { let last = 0; for (const t of r.ev.at || []) { wait = Math.max(wait, t - last); last = t; } first += (r.ev.at || [99])[0] / N; }
  console.log(`   ${name.padEnd(9)} ${med(s)} in the middle (${Math.min(...s)} to ${Math.max(...s)}; ${med(s, 0.25)}, ${med(s, 0.75)}), bronze ${pct(s, x => x >= need.bronze)}% silver ${pct(s, x => x >= need.silver)}% gold ${pct(s, x => x >= need.gold)}% | caught ${av(r => r.g.caught)}, first after ${first.toFixed(1)} s, longest wait ${wait.toFixed(0)} s, piles ${av(r => r.g.piles)}, longest chain ${av(r => r.g.long)}, by the chain ${av(r => (r.ev.net || 0) + (r.ev.whip || 0))}, whips ${av(r => r.ev.whip)}, streak ${av(r => r.ev.run)}, snaps ${av(r => r.ev.snap)} of ${av(r => r.ev.wind)}, stopped ${av(r => r.g.denied)}, dives ${av(r => r.ev.dive)} missed ${av(r => r.ev.miss)}, all ${av(r => r.g.all)}, ${Math.max(...R.map(r => r.ev.gap || 0)).toFixed(2)} m between hands, ${med(R.map(r => r.secs)).toFixed(0)} s`);
  if (LOG) console.log('    ', s.join(' ')); ok(R.every(r => r.g.over && r.secs <= TIME + LAST + 6), `${name}: every round ends`); ok(R.every(r => !r.ev.out), `${name}: nobody leaves the lawn`);
}
const S = (k) => out[k].map(r => r.score); ok(pct(S('beginner'), x => x >= need.bronze) >= 70, 'a beginner usually gets bronze'); ok(pct(S('beginner'), x => x >= need.gold) === 0 && pct(S('beginner'), x => x >= need.silver) < 25, 'silver now and then, never gold'); ok(med(out.beginner.map(r => r.g.caught)) >= 10, 'a beginner catches somebody every few seconds');
ok(pct(S('steady'), x => x >= need.silver) >= 50 && pct(S('steady'), x => x >= need.gold) <= 25, 'steady hands: silver, and gold on a good day'); ok(pct(S('good'), x => x >= need.gold) >= 45, 'good hands: gold'); ok(pct(S('good'), x => x >= need.gold) < 97, 'but not every time');
for (const [name, move] of [['nobody at the keys', () => ({ x: 0, z: 0 })], ['round and round', (g, i) => ({ x: Math.cos(i / 90), z: Math.sin(i / 90), dive: i % 30 === 0 })], ['round and round the pile', (g, i) => ({ x: Math.cos(i / 40), z: Math.sin(i / 40), dive: i % 45 === 0 })], ['up and down', (g, i) => ({ x: 0, z: Math.floor(i / 160) % 2 ? 1 : -1, dive: i % 40 === 0 })]]) { const s = Array.from({ length: 30 }, (_, i) => round({ late: 0, move }, i + 1).score); ok(med(s) < need.silver && Math.max(...s) < need.gold, `${name}: ${med(s)} in the middle, ${Math.max(...s)} at best`); }
console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
