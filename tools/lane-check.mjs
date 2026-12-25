// npm run lane: The Long Lane rolled down without a browser. Is the lane where it should be (over the lawns, clear of the
// elms, never too sharp a bend), can all ten racks be cleared, what does somebody make of it who only just gets there in
// time, and what does it score if you do nothing at all.
import fs from 'node:fs';
import { PATH, LEN, STEP, RAMP, LAND, IN, GUT, air, EDGE, wide, at, frame, pokes } from '../src/lane/track.js';
import { LanePlay, FRAMES, MEDALS, total, aim, P } from '../src/lane/play.js';
const Q = JSON.parse(fs.readFileSync(new URL('./games/quad.json', import.meta.url))); let bad = 0; const ok = (c, s) => { console.log(`${c ? 'ok ' : 'BAD'} ${s}`); if (!c) bad++; };
let bend = 0, seam = 0, where = 0; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i]; if (!b.air && !a.air) { const k = Math.acos(Math.min(1, a.t[0] * b.t[0] + a.t[1] * b.t[1] + a.t[2] * b.t[2])) / STEP; if (k > bend) { bend = k; where = i * STEP; } } seam = Math.max(seam, Math.acos(Math.min(1, a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2])) / STEP); }
ok(bend < 0.1, `sharpest bend: ${(1 / bend).toFixed(1)} m round, at ${where}`); ok(seam < 0.16, `it never twists faster than ${(seam * 57.3).toFixed(1)} degrees a metre`);
let near = 99; for (const q of PATH) for (const [x, z, h] of Q.trees) if (q.p[1] < h) near = Math.min(near, Math.hypot(x - q.p[0], z - q.p[2]) - EDGE); ok(near > 5, `the nearest trunk is ${near.toFixed(1)} m from the edge`);
ok(Math.min(...PATH.map(q => q.p[1])) > 1.8, `lowest point ${Math.min(...PATH.map(q => q.p[1])).toFixed(1)} m up`); console.log(`    ${LEN.toFixed(0)} m, the loop at ${IN}, in the air ${RAMP} to ${LAND}, racks at ${FRAMES.map(f => f.at.toFixed(0)).join(' ')}`);
// the campus lamps: the game puts away those that pokes() names. Of the ones left, does any come near the boards, the gutters or the room you roll in?
{
  const L = Q.lamps || [], gone = L.filter(([x, z, h, lx, lz]) => pokes(x, z, h) || pokes(lx, lz, h)), left = L.filter(l => !gone.includes(l)), p = [0, 0, 0]; let clear = 99, who = null;
  for (let s = 0; s <= LEN; s += 0.5) { if (air(s)) continue; const w = wide(s) + GUT; for (let u = -w; u <= w; u += 0.5) for (const h of [-0.5, 0, 1, 2, 3]) { at(s, u, h, p); for (const [x, z, H, lx, lz] of left) { if (p[1] > H + 0.2) continue; const d = Math.min(Math.hypot(x - p[0], z - p[2]), p[1] > H - 1 ? Math.hypot(lx - p[0], lz - p[2]) : 99); if (d < clear) { clear = d; who = [x, z]; } } } }
  ok(L.length > 60 && gone.length >= 3, `${gone.length} of ${L.length} campus lamps stand in the lane and are put away while it is up`); ok(clear > 0.4, `the nearest lamp left standing is ${clear.toFixed(2)} m from it (${who})`);
}
ok(FRAMES.every((f, i) => i === 0 || f.at - FRAMES[i - 1].at > 24), 'room between the racks'); ok(FRAMES.every(f => { const p = new LanePlay().frames.find(x => x.name === f.name).pins; return p.length === 10 && p.every(q => Math.abs(q.u) < wide(q.s) && (f.up || !air(q.s))); }), 'ten pins each, all on the boards');
ok(total(Array(10).fill(10)) === 300, 'ten strikes are 300'); ok(total([9, 9, 9, 9, 9, 9, 9, 9, 9, 9]) === 90, 'ten nines are 90');
// players: how late they see things (s), how crooked they aim (m), how often they forget to hop
const run = (late, off, forget, idle) => { const p = new LanePlay(), hist = []; let t = 0, seen = {}, err = 0, f0 = -1, no = 0; while (!p.over && t < 120) { const a = aim(p); hist.push(a); if (p.f !== f0) { f0 = p.f; err = (Math.random() + Math.random() - 1) * off * 1.6; no = Math.random() < forget; } const o = hist[Math.max(0, hist.length - 1 - Math.round(late * 60))]; if (!idle) { p.x = Math.max(-1, Math.min(1, (o.u + err - p.b.u) * 1.3)); if (o.hop && !no && !seen[p.f]) { seen[p.f] = 1; p.jump(); } } p.step(1 / 60); t += 1 / 60; } return { t, s: p.score, r: p.rolls }; };
for (const [name, n, late, off, forget, idle, lo, hi] of [['steady hands', 60, 0, 0.12, 0, 0, 220, 300], ['a good player', 200, 0.15, 0.8, 0.1, 0, 150, 290], ['a beginner', 200, 0.3, 1.7, 0.4, 0, 60, 200], ['nobody', 40, 0, 0, 0, 1, 5, 75]]) {
  const R = Array.from({ length: n }, () => run(late, off, forget, idle)), s = R.map(r => r.s).sort((a, b) => a - b), m = s[n >> 1], per = FRAMES.map((_, i) => (R.reduce((x, r) => x + (r.r[i] || 0), 0) / n).toFixed(1)), st = FRAMES.map((_, i) => Math.round(R.filter(r => r.r[i] === 10).length / n * 100));
  ok(m >= lo && m <= hi, `${name.padEnd(14)} ${String(m).padStart(3)} in the middle (${s[0]} to ${s[n - 1]}), ${(R.reduce((x, r) => x + r.t, 0) / n).toFixed(0)} s, ${MEDALS.map(([k, v]) => `${k} ${Math.round(s.filter(x => x >= v).length / n * 100)}%`).join(' ')}\n      pins ${per.join(' ')}\n      strikes % ${st.join(' ')}`);
}
void at; void frame; void P; console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
