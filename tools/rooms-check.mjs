// npm run rooms [-- --log]: the small games in rooms, played thousands of times in node by three robots with human hands
// (src/interiors/room-rules.js): the Dean's putting strip, ping-pong in the basements, first to seven at air hockey.
import { PUTT, HOLES, puttQ, putt, stepPutt, puttPath, PONG, Rally, FirstTo } from '../src/interiors/room-rules.js';

const LOG = process.argv.includes('--log'); let bad = 0, n = 0; const ok = (c, ...a) => { n++; if (!c) { bad++; console.log('  FAIL', ...a); } };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
const med = (L) => [...L].sort((a, b) => a - b)[L.length >> 1], share = (L, f) => L.filter(f).length / L.length, pct = (x) => Math.round(x * 100) + '%';

// ---- putting: hands are [aim off by, degrees], [lets go this late, seconds: middle, spread]
const roll = (H, a, q) => { const b = putt(H, a, q); let r, k = 0; while (b.live && k++ < 9000) r = stepPutt(b, 1 / 240); return b; };
const line = HOLES.map((H) => { let run = [], L = []; for (let i = -150; i <= 151; i++) { if (i < 151 && roll(H, i / 500, puttQ(H.d)).in) run.push(i / 500); else { if (run.length > L.length) L = run; run = []; } } return (L[0] + L[L.length - 1]) / 2; });   // (the middle of the widest way in)
for (const [i, H] of HOLES.entries()) {
  const q = puttQ(H.d); ok(roll(H, line[i], q).in, 'hole', i + 1, 'cannot be made at the mark'); ok(q > 0.2 && q < 0.95, 'the mark of hole', i + 1, 'is off the easy part of the meter', q);
  ok(!roll(H, line[i], q - 0.12).in, 'hole', i + 1, 'goes in however soft'); { let c = 0; for (let k = -10; k <= 10; k++) if (roll(H, line[i] + k / 500, 1).in) c++; ok(i === 2 || c < 6, 'hole', i + 1, 'goes in at full power', c); } ok(i === 0 ? Math.abs(line[i]) < 0.02 : Math.abs(line[i] - Math.atan2(-H.z, H.d)) > 0.012, 'hole', i + 1, 'bends the wrong amount', line[i], Math.atan2(-H.z, H.d));
  const out = new Float32Array(40), k = puttPath(H, line[i], q, 0.7, 14, out); ok(k >= 12 && out[(k - 1) * 2] < -0.2, 'the dots of hole', i + 1, 'show too little or give it away', k);
}
const HANDS = { beginner: [1.3, 0.06, 0.15], steady: [0.7, 0.02, 0.09], good: [0.3, 0, 0.045] }, sunk = {};
for (const [who, [da, late, sd]] of Object.entries(HANDS)) { const L = []; for (let k = 0; k < 4000; k++) L.push(HOLES.reduce((s, H, i) => s + (roll(H, line[i] + gauss() * da * Math.PI / 180, puttQ(H.d) + (late + gauss() * sd) / PUTT.fill).in ? 1 : 0), 0)); sunk[who] = L.reduce((a, b) => a + b) / L.length; console.log(`putting    ${who.padEnd(9)} ${sunk[who].toFixed(2)} of 3 in, at least one ${pct(share(L, x => x > 0))}, all three ${pct(share(L, x => x === 3))}`); if (who === 'beginner') ok(share(L, x => x > 0) > 0.85, 'a beginner makes nothing'); if (who === 'good') ok(share(L, x => x === 3) > 0.5 && share(L, x => x === 3) < 0.98, 'three of three is out of reach, or a gift'); }
ok(sunk.beginner < sunk.steady && sunk.steady < sunk.good, 'better hands do not putt better');
{ let c = 0; for (let k = 0; k < 3000; k++) { const H = HOLES[k % 3]; if (roll(H, (rnd() - 0.5) * 0.5, rnd()).in) c++; } console.log(`putting    anyhow    ${pct(c / 3000)} of balls in`); ok(c / 3000 < 0.3, 'it does not matter how you putt'); }

// ---- ping-pong: hands are [off by, seconds: middle, spread]
const play = (hands, mash = 0) => { const R = new Rally(); let plan = null, t = 0, m = 0; while (!R.over && t < 900) { const dt = 1 / 60; t += dt; const e = R.step(dt); if (e === 'serve' || e === 'back' || e === 'lob') plan = R.T + hands[0] + gauss() * hands[1]; if (mash) { m += dt; if (m >= mash) { m = 0; R.swing(); } plan = null; } else if (R.ph === 'in' && plan !== null && R.t >= plan) { plan = null; R.swing(); } } R.sec = t; return R; };
const got = {}; for (const [who, h] of Object.entries({ beginner: [0.03, 0.085], steady: [0.01, 0.05], good: [0, 0.03] })) { const L = Array.from({ length: 1500 }, () => play(h)), B = L.map(r => r.best); got[who] = med(B); console.log(`ping-pong  ${who.padEnd(9)} longest rally ${med(B)} (middle), five or more ${pct(share(B, x => x >= PONG.goals[0]))}, twelve ${pct(share(B, x => x >= PONG.goals[1]))}, twenty-five ${pct(share(B, x => x >= PONG.goals[2]))}; smashes ${(L.reduce((a, r) => a + r.smashes, 0) / L.length).toFixed(1)}, a game lasts ${Math.round(med(L.map(r => r.sec)))} s`); if (who === 'beginner') ok(share(B, x => x >= 5) > 0.9, 'a beginner cannot keep it going'); if (who === 'good') { ok(share(B, x => x >= 25) > 0.6, 'good hands do not reach twenty-five'); ok(med(L.map(r => r.sec)) < 420, 'a good game never ends'); } }
ok(got.beginner < got.steady && got.steady <= got.good, 'better hands do not rally longer');
for (const m of [0.09, 0.15, 0.25]) { const B = Array.from({ length: 300 }, () => play([0, 0], m).best); if (LOG || med(B) > 4) console.log(`ping-pong  hitting every ${m} s: longest rally ${med(B)}`); ok(med(B) <= 4, 'hammering the button works'); }
{ const R = new Rally(); let t = 0, L = []; while (!R.over && t < 60) { t += 1 / 60; const e = R.step(1 / 60); if (e) L.push(e); } ok(R.over && L.filter(e => e === 'serve').length === PONG.balls + 1 && L.includes('free'), 'three balls and one free slip', L.join(' ')); }

// ---- first to seven: the house wins too, and it starts again
{ const F = new FirstTo(7); let r = null; for (let i = 0; i < 7; i++) { ok(!r, 'over too soon'); r = F.point(false); } ok(r === 'lost' && F.me === 0 && F.them === 0 && F.was[1] === 7, 'the house wins at seven and the score goes back'); ok(F.ease < 1, 'easier after a loss'); for (let i = 0; i < 7; i++) r = F.point(true); ok(r === 'won' && F.ease === 1, 'you win at seven'); }
console.log(bad ? `${bad} of ${n} checks FAILED` : `all ${n} checks passed`); process.exit(bad ? 1 : 0);
