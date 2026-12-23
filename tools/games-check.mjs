// npm run games: the rules of the outdoor and indoor games, checked in node with no browser. (tools/games/quad.json is the
// Main Quad's trees and walls, written by tools/games/dump-quad.mjs when they change.)
import fs from 'node:fs';
const Q = JSON.parse(fs.readFileSync(new URL('./games/quad.json', import.meta.url))), SOLID = new Set();
for (const [z, a, b] of Q.solid) for (let x = a; x <= b; x++) SOLID.add(x * 1000 + z);
const solid = (x, z) => SOLID.has(Math.round(x) * 1000 + Math.round(z));
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const only = process.argv.slice(2).find(a => a[0] !== '-'), part = async (name, fn) => { if (only && only !== name) return; const t = Date.now(), b = bad; await fn(); console.log(`${bad > b ? 'x' : 'ok'} ${name} (${Date.now() - t} ms)`); };

// ---- disc golf: every hole can be played to par by someone who just aims at the basket, can be aced, and isn't aced by
// letting go on the tick; the same throw always ends in the same place
await part('disc golf', async () => {
  const F = await import('../src/fun/disc-flight.js');
  ok(F.HOLES.length === 9 && F.PAR === 27, 'nine holes, par 27 (records depend on it)');
  for (const [i, h] of F.HOLES.entries()) {
    const T0 = 1.5, env = { trees: Q.trees, wall: (x, z, y) => solid(x, z) && y < 12 ? 12 : 0, hoop: h.hoop, basket: (t) => F.basketAt(h, T0 + t) };
    const at = `hole ${i + 1} (${h.name})`, throwIt = (x, z, a, p, c = 0, l = 0) => { const b = env.basket(0), y = Math.atan2(b[0] - x, -(b[2] - z)); return F.fly(F.launch(x, z, y + a, Math.min(1, p), c, l), env); };
    for (const [x, z] of [h.tee, h.bk]) { ok(!solid(x, z), `${at}: tee and basket stand clear of walls`); ok(!Q.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.5), `${at}: ... and of trees`); }
    ok(h.len < F.FAR, `${at}: within reach (${h.len.toFixed(0)} of ${F.FAR.toFixed(0)} m)`);
    const a1 = throwIt(...h.tee, 0, F.powerFor(h.len)), a2 = throwIt(...h.tee, 0, F.powerFor(h.len));
    ok(a1.x === a2.x && a1.z === a2.z, `${at}: the same throw lands in the same place`);
    ok(a1.state !== 'in', `${at}: straight at the basket on the tick is no ace`);
    // someone who aims a little right for the fade (and ahead of a basket that rolls), looks up as far as the line on the
    // screen tells them to, lets go about on the tick, and slips a little each time
    let x = h.tee[0], z = h.tee[1], s = 0, done = false; const slip = [0.02, -0.03, 0.015, -0.01, 0.02, 0];
    while (s < 9 && !done) {
      const b0 = env.basket(0), d0 = Math.hypot(b0[0] - x, b0[2] - z), b = env.basket(d0 / 17 + 0.3).slice(), d = Math.hypot(b[0] - x, b[2] - z), a = Math.atan2(b[0] - x, -(b[2] - z)) - Math.atan2(b0[0] - x, -(b0[2] - z)) + 0.055;
      let l = 0, v = 99; for (const u of h.y ? [0, 0.1, 0.2, 0.3, 0.45] : [0]) { const e = throwIt(x, z, a, F.powerFor(d), 0, u), w = e.state === 'in' ? 0 : e.near; if (w < v) { v = w; l = u; } }
      const e = throwIt(x, z, a + slip[s % 6] * (d > 20 ? 1 : 0.5), F.powerFor(d) * (1 + slip[(s + 2) % 6]), 0, l); s++;
      if (e.state === 'in') done = true; else if (e.state === 'roof') s++; else { x = e.x; z = e.z; const c = env.basket(0); if (Math.hypot(x - c[0], z - c[2]) < 1.8) { s++; done = true; } }
    }
    // an ace is there to be found: feel towards it from the best of a few hundred throws
    let best = null; const tryIt = (a, p, c, l) => { const e = throwIt(...h.tee, a, p, c, l), v = e.state === 'in' ? -1 : e.near; if (!best || v < best.v) best = { v, a, p, c, l }; };
    const p0 = F.powerFor(h.len); for (const c of [0, 0.5, -0.5]) for (const l of h.y ? [0.1, 0.25] : [0, 0.1]) for (let a = -0.3; a <= 0.3; a += 0.03) for (let q = 0.85; q < 1.2; q += 0.05) if (best === null || best.v > 0) tryIt(a, p0 * q, c, l);
    for (let k = 0.5, r = 0; best.v > 0 && r < 7; k *= 0.6, r++) { const { a, p, c, l } = best; for (const da of [-0.03, 0, 0.03]) for (const dp of [-0.05, 0, 0.05]) if (best.v > 0) tryIt(a + da * k, p + p0 * dp * k, c, l); }
    ok(best.v < 0, `${at}: can be aced (closest ${best.v.toFixed(2)} m)`);
    if (process.argv.includes('--log')) console.log(`   ${at} ${h.len.toFixed(0)} m: beginner ${s}, straight ends ${Math.hypot(a1.x - h.bk[0], a1.z - h.bk[1]).toFixed(1)} m off`);
  }
});

console.log(bad ? `${bad} of ${n} checks failed` : `all ${n} checks passed`); process.exit(bad ? 1 : 0);
