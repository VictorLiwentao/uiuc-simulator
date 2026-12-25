// Robots that ride the bike race by the bike's own rules (src/bike-moves.js) over the dumped campus, with human hands: they see a
// little late, aim a little off, and press the button late. old: the bike as it was before it could skid (it turned on the spot)
import { BikeMoves, BIKE } from '../../src/bike-moves.js';
import { racingLine, bendLine, onLine, progress, GateRun, missCosts, newFlow, flowOn, flowHit, flowTick, MIDDLE } from '../../src/fun/race-rules.js';

export const RIDERS = {
  holder: { rocket: 0.3, sprint: 1, skid: 0, hop: 0, lag: 0.25, off: 0.12, look: 0.75 },             // pedals and sprints, always, and steers
  ace: { rocket: 1, sprint: 1, skid: 0, hop: 0, lag: 0.02, off: 0, look: 0.8 },                     // the same two keys, steered without a fault: still no gold
  beginner: { rocket: 0.2, sprint: 0.6, skid: 0.35, hop: 0.4, lag: 0.3, off: 0.14, look: 0.75, late: 0.35, brake: 0.3 },   // now and then a skid, often let go of too soon or too late
  steady: { rocket: 0.5, sprint: 0.85, skid: 0.8, hop: 0.75, lag: 0.22, off: 0.08, look: 0.8, late: 0.2, brake: 0.5 },
  thumb: { rocket: 0.3, sprint: 1, skid: 0.6, hop: 0.6, lag: 0.25, off: 0.1, look: 0.75, late: 0.25, brake: 0.3 },   // on a phone: the stick always pushed right out, so always sprinting
  good: { rocket: 0.9, sprint: 1, skid: 1, hop: 0.95, lag: 0.15, off: 0.04, look: 0.85, late: 0.08, brake: 1, wise: true, cut: 0.5 },   // keeps legs for the straights
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function ride(W, c, nn, who, { seed = 1, fps = 60, old = false, trace = 0 } = {}) {
  let sd = seed * 7919 + 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1, K = RIDERS[who], dt = 1 / fps;
  const cut = !!c.alt && (K.cut || 0) > rnd(), key = cut ? 'line2' : 'line', way0 = cut ? c.rings.map((r, i) => c.alt[i] || r) : c.rings, L = c[key] || (c[key] = (() => { const l = racingLine(c.pad, way0); bendLine(l, (x, z) => { W.trees.forEachNear(x, z, 1.5, (tx, tz) => { const dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz) || 0.01; if (d < 1.4) { x = tx + dx / d * 1.4; z = tz + dz / d * 1.4; } }); return W.C.resolve(x, z, 1.1, 0); }); return l; })());
  const M = new BikeMoves(); M.race = !old; const b = { facing: Math.atan2(c.rings[0][0] - c.pad[0], -(c.rings[0][2] - c.pad[1])), speed: 0, vy: 0, onGround: true }, st = { skid: [0, 0], hop: 0, crash: 0, over: 0, bonk: 0 }; M.onMove = (k, h) => { if (k === 'skid') st.skid[h]++; else st[k]++; };
  const G = new GateRun(c.rings, nn, 3.6, true, c.alt, c.ann), F = newFlow(), P = c.planks || [], down = P.map(() => false), costs = c.miss || missCosts([c.pad[0], 0, c.pad[1]], c.rings, 13); let x = c.pad[0], z = c.pad[1], y = 0, t = 0, pen = 0, S = 0, offT = 0, off = 0, q = [], hold = false, was = false, go = 1, plan = null, legsUp = true, v0 = 0, dodge = 0, veer = 1; const o = {}, o2 = {}, a = { x, y: 0, z }, e = { x, y: 0, z }, path = [];
  let shy = 0, last = -9, bumps = 0, flee = 0, away = 0, towAt = 5 + rnd() * 6; if (!old && rnd() < K.rocket) { b.speed = 17; flowOn(F, 'start'); }   // (a rocket start)
  for (let n = 0; n < fps * 150; n++) {
    t += dt; if ((offT -= dt) <= 0) { offT = 0.4 + rnd() * 0.6; off = bell() * K.off; }
    S = Math.max(S, progress(L, G.next, x, 1, z)); const see = b.speed < 6 ? 3 : Math.max(5, b.speed * K.look), p = onLine(L, S + see, o), far = onLine(L, S + 2.5 + b.speed * (M.side ? 0.45 : 0.36), o2), way = Math.atan2(far.dx, -far.dz), turn = wrap(way - b.facing); const rg = way0[G.next], dg = Math.hypot(rg[0] - x, rg[2] - z); let want = (dg < b.speed * 1.1 && dg > 2 && t > shy ? Math.atan2(rg[0] - x, -(rg[2] - z)) : Math.atan2(p.x - x, -(p.z - z))) + off;   // (near a ring they aim for its middle)
    // the button: down as the corner comes (looking where the street goes on), up when he is round
    let H = false; if (!old && !M.side && Math.abs(turn) > 0.6 && b.speed > 8 && !plan) plan = { go: rnd() < K.skid, at: 0.2 + bell() * (K.late || 0), t: 0 };
    if (plan) { plan.t += dt; if (Math.abs(turn) < 0.3 && !M.side) plan = null; else if (plan.go) { H = !(M.side && turn * M.side < plan.at) && !plan.up; if (!H) plan.up = true; else want = way + off; } }
    if (flee > 0) { flee -= dt; want = away; dodge = 0; H = false; }   // (twice in a row: turns round and takes another run at it)
    if (dodge > 0) { dodge -= dt; want += veer * 1.1; H = false; }   // (round what he ran into, one side and then the other)
    let press = false; if (!M.side) for (let i = 0; i < P.length; i++) { const k = P[i], ux = Math.sin(k[2]), uz = -Math.cos(k[2]), d = (k[0] - x) * ux + (k[1] - z) * uz, s = Math.abs((k[0] - x) * -uz + (k[1] - z) * ux); if (d > 0 && d < b.speed * (0.32 + (K.late || 0) * 0.3) && s < k[3] + 0.5 && Math.sin(b.facing) * ux - Math.cos(b.facing) * uz > 0.7 && down[i] !== 'no' && down[i] !== 'set') { down[i] = rnd() < K.hop ? 'set' : 'no'; if (down[i] === 'set') press = true; } }
    q.push([H || press, press]); const g = q[Math.max(0, q.length - 1 - Math.round(K.lag / dt))]; hold = g[0]; const down1 = hold && !was; was = hold;
    if (M.legs > 0.6) legsUp = true; if (M.legs < 0.2 && K.wise) legsUp = false; const sp = K.wise ? legsUp && Math.abs(turn) < 0.6 : (rnd(), Math.floor(t / 3 + seed) % 10 < K.sprint * 10); go = plan && !plan.go && b.speed > 9 && seed % 10 < (K.brake || 0) * 10 ? 0.6 : 1;
    // (the others are never far: every now and then he sits behind one)
    if (!old && t > towAt) { towAt = t + 7 + rnd() * 6; if (Math.abs(turn) < 0.3) { flowOn(F, 'slip'); M.give('slip'); } }
    const k = flowTick(F, dt); if (old) { const top = 11 * k * (K.sprint >= 1 || sp ? 1.35 : 1); b.speed += Math.sign(top * go - b.speed) * Math.min(6 * dt, Math.abs(top * go - b.speed)); b.facing += wrap(want - b.facing) * Math.min(1, dt * 4); } else M.step(dt, b, 11 * k, go, want, sp, hold, down1);
    b.vy -= 12 * dt; y += b.vy * dt; if (y <= 0) { y = 0; b.vy = 0; b.onGround = true; } const went = b.speed * dt, r = W.C.resolve(x + Math.sin(b.facing) * went, z - Math.cos(b.facing) * went, 0.5, y), moved = Math.hypot(r[0] - x, r[1] - z);
    a.x = x; a.z = z; if (!old && M.bump(dt, b, r[0] - x, r[1] - z, went)) { flowHit(F); dodge = 0.9; veer = -veer; shy = t + 3; bumps = t - last < 6 ? bumps + 1 : 1; last = t; if (bumps > 1) { flee = 1.6; away = b.facing + 2.6; bumps = 0; } if (trace) console.log(`  ${t.toFixed(2)} CRASH ${x.toFixed(1)} ${z.toFixed(1)} v ${v0.toFixed(1)}`); } else if (old && v0 > 12 && moved < went * 0.4) flowHit(F); v0 = b.speed;
    for (let i = 0; i < P.length; i++) { const p1 = P[i], ux = Math.sin(p1[2]), uz = -Math.cos(p1[2]), d0 = (x - p1[0]) * ux + (z - p1[1]) * uz, d1 = (r[0] - p1[0]) * ux + (r[1] - p1[1]) * uz; if (d0 < 0 && d1 >= 0 && Math.abs((r[0] - p1[0]) * -uz + (r[1] - p1[1]) * ux) < p1[3]) { if (y > 0.3) { st.over++; M.give('hop'); flowOn(F, 'close'); } else { st.bonk++; b.speed *= 0.55; flowHit(F); } } }
    x = r[0]; z = r[1]; e.x = x; e.z = z; path.push(x, y, z, b.facing);
    for (const E of G.step(dt, a, e)) { if (E.k === 'miss') pen += costs[E.i]; else flowOn(F, E.off < MIDDLE ? 'perfect' : 'ring'); if (trace) console.log(`  ${t.toFixed(2)} ${E.k} ${E.i} v ${b.speed.toFixed(1)} legs ${M.legs.toFixed(2)}`); }
    if (trace && n % trace === 0) console.log(t.toFixed(1), x.toFixed(0), z.toFixed(0), 'v', b.speed.toFixed(1), 'side', M.side, 'legs', M.legs.toFixed(2), 'gate', G.next, 'turn', turn.toFixed(2));
    if (G.done) return { t: t + pen, done: true, cut, missed: G.missed.length, path, ...st };
  }
  return { t: 150, done: false, cut, missed: G.missed.length, path, ...st };
}
