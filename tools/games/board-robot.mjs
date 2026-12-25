// Robots that fly the hoverboard races by the board's own numbers (src/player.js: BOARD, updateBoard) over the dumped campus, with
// human hands: they see a little late, aim a little off, and hold the wrong height for a while. old: a ring you miss sends you back
import { racingLine, clearLine, onLine, progress, GateRun, aside, bends, heat, stars, STARS, newFlow, flowOn, flowHit, flowTick, MIDDLE } from '../../src/fun/race-rules.js';

const B = { cruise: 16, boost: 28, climb: 6 };
export const FLYERS = {
  holder: { boost: 1, ease: 0, lag: 0.28, off: 0.12, up: 2.2, look: 0.8, lead: 0.45 },              // boosts all the way round
  beginner: { boost: 0.55, ease: 0.2, lag: 0.3, off: 0.13, up: 2.2, look: 0.8, lead: 0.5 },
  steady: { boost: 0.9, ease: 0.6, lag: 0.22, off: 0.07, up: 1.4, look: 0.75, lead: 0.75 },
  good: { boost: 1, ease: 1, lag: 0.15, off: 0.03, up: 0.7, look: 0.7, lead: 1, star: true },   // (lead: how much of the sideways slide they steer against)
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => v < a ? a : v > b ? b : v;
export function fly(W, c, nn, who, { seed = 1, fps = 60, old = false, costs, trace = 0 } = {}) {
  let sd = seed * 7919 + 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1, K = FLYERS[who], dt = 1 / fps;
  const L = c.line || (c.line = (() => { const l = racingLine(c.pad, c.rings); clearLine(l, (x, z, y) => (W.C.inside(x, z, y - 0.4) ? y + 1 : 0)); bends(l); return l; })());
  const S0 = c.starry || (c.starry = stars(L, (x, y, z) => !W.C.inside(x, z, y - 0.5) && !W.C.inside(x + 2, z, y) && !W.C.inside(x - 2, z, y) && !W.C.inside(x, z + 2, y) && !W.C.inside(x, z - 2, y))), got = S0.map(() => false);
  const G = new GateRun(c.rings, nn, 3.6), F = newFlow(), o = {}, o2 = {}, q = [], a = {}, b = {}; let x = c.pad[0], z = c.pad[1], y = 0.75, vx = 0, vz = 0, vy = 0, v = 0, f = Math.atan2(c.rings[0][0] - x, -(c.rings[0][2] - z)), t = 0, pen = 0, S = 0, offT = 0, off = 0, oy = 0, back = 0, walls = 0, picked = 0, wasIn = false;
  for (let n = 0; n < fps * 260; n++) {
    t += dt; if ((offT -= dt) <= 0) { offT = 0.5 + rnd() * 0.8; off = bell() * K.off; oy = bell() * K.up; }
    S = old ? progress(L, G.next, x, y, z) : Math.max(S, progress(L, G.next, x, y, z)); const p = onLine(L, S + Math.max(6, v * K.look), o), r = c.rings[G.next], d = Math.hypot(r[0] - x, r[2] - z);
    let tx = p.x, ty = p.y, tz = p.z; if (d < v * 1.1) { tx = r[0]; ty = r[1]; tz = r[2]; } else if (K.star && !old) for (let i = 0; i < S0.length; i++) if (!got[i]) { const s = S0[i], ds = Math.hypot(s[0] - x, s[2] - z), ah = (s[0] - x) * Math.sin(f) - (s[2] - z) * Math.cos(f); if (ah > ds * 0.9 && ds > 2 && ds < v * 1.6 && ds < d - 25) { [tx, ty, tz] = s; break; } }
    let hot = 0; for (let s = 4; s < v * 1.1; s += 4) { onLine(L, S + s, o2); hot = Math.max(hot, heat('board', v, L.k[o2.i])); }
    const D = Math.atan2(tx - x, -(tz - z)), slide = v > 4 ? wrap(D - Math.atan2(vx, -vz)) : 0, lostIt = Math.abs(slide) > 1; onLine(L, S + v * 0.25, o2); const k1 = L.k[o2.i] * Math.sign(wrap(Math.atan2(o2.dx, -o2.dz) - Math.atan2(vx, -vz)) || 1);
    const ease = lostIt || (hot > 1.1 && (seed * 0.37 + G.next * 0.61) % 1 < K.ease), want0 = D + (lostIt ? 0 : cl(slide * 0.8, -0.7, 0.7) * K.lead) + (lostIt ? 0 : cl(k1 * v / 2.2, -0.7, 0.7) * K.lead * 0.7) + off, bo = !ease && (Math.floor(t / 4 + seed) % 20) / 20 < K.boost; q.push([want0, bo, ty + oy, lostIt ? 0.5 : 1]); const [want, boost, wy, mag] = q[Math.max(0, q.length - 1 - Math.round(K.lag / dt))];
    const top = (boost ? B.boost : B.cruise) * mag * flowTick(F, dt), acc = top > v ? (boost ? 10 : 7) : 8; v += Math.sign(top - v) * Math.min(Math.abs(top - v), acc * dt);
    f += wrap(want - f) * Math.min(1, dt * (3.4 - Math.min(1.3, v * 0.05))); const g = 1 - Math.exp(-dt * 4.5); vx += (Math.sin(f) * v - vx) * g; vz += (-Math.cos(f) * v - vz) * g;
    const key = wy - y > 0.9 ? 1 : wy - y < -0.9 ? -1 : 0, T = key * B.climb; vy += cl(T - vy, -(key ? 16 : 9) * dt, (key ? 16 : 9) * dt); y = Math.max(0.75, y + vy * dt);
    a.x = x; a.y = b.y ?? y; a.z = z; const k = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.3)); let hit = false, cx = x, cz = z; for (let i = 0; i < k; i++) { const r2 = W.C.resolve(cx + vx * dt / k, cz + vz * dt / k, 0.5, y); cx = r2[0]; cz = r2[1]; hit = hit || r2[2]; }
    if (hit) { const was = Math.hypot(vx, vz); vx = (cx - x) / dt; vz = (cz - z) / dt; v = Math.min(v, Math.hypot(vx, vz) + 2.5); if (!wasIn && was > 12 && v < was * 0.6) { walls++; flowHit(F); } if (y < 60) { vy = Math.max(vy, B.climb); } } wasIn = hit;
    x = cx; z = cz; b.x = x; b.y = y; b.z = z; if (!old) S0.forEach((s, i) => { if (!got[i] && Math.hypot(x - s[0], y - s[1], z - s[2]) < STARS.reach) { got[i] = true; picked++; flowOn(F, 'slip'); } });
    if (old) { const of = G.through(G.next, a, b), e = G.d1; if (of >= 0) { flowOn(F, aside(c.rings[G.next], nn[G.next], c.rings[G.next][3] || 3.6, x, y, z) < MIDDLE ? 'perfect' : 'ring'); G.next++; G.seen = false; } else if (e < 0) G.seen = true; else if (G.seen && e > 9 && !G.told) { G.told = true; back++; } if (e < 0) G.told = false; }
    else for (const E of G.step(dt, a, b)) { if (trace) console.log(`  ${t.toFixed(1)} ${E.k} ${E.i} v ${v.toFixed(0)}`); if (E.k === 'miss') pen += costs[E.i]; else flowOn(F, aside(c.rings[E.i], nn[E.i], c.rings[E.i][3] || 3.6, x, y, z) < MIDDLE ? 'perfect' : 'ring'); }
    if (trace > 1 && n % (fps / 2) === 0 && t < 22) console.log(t.toFixed(1), x.toFixed(0), y.toFixed(0), z.toFixed(0), 'v', v.toFixed(0), 'S', S.toFixed(0), 'gate', G.next + 1, 'to', tx.toFixed(0), ty.toFixed(0), tz.toFixed(0), hit ? 'HIT' : '', lostIt ? 'lost' : '');
    if (G.done) return { t: t + pen, done: true, missed: old ? back : G.missed.length, which: G.missed.slice(), walls, stars: picked };
  }
  return { t: 260, done: false, missed: old ? back : G.missed.length, which: G.missed.slice(), walls, stars: picked };
}
