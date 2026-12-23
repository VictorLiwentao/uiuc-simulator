// Plays a planet by itself (tools/planet-check.mjs, and the clips): walks round the ball to what is wanted next, jumps what
// is in the way, climbs, stomps, rides. Not part of the game.
import * as THREE from 'three';
const V = () => new THREE.Vector3();
export function planetBot(play, { skill = 1, leaves = false } = {}) {
  const b = play.body, L = play.L, to = V(), want = V(); let hold = 0, duck = 0, stuck = 0, still = 0, side = 1, T = 0, was = V(), detour = 0, jumped = 0, runup = 0;
  const target = () => {
    const [q, r, s] = play.thieves, D = L.disc, B = b.ball;
    if (leaves && B !== D && !b.m.airborne) { let m = null, md = 9; for (const l of play.leaves) if (!l.got) { const d = l.p.distanceTo(b.pos); if (d < md && Math.abs(L.balls.indexOf(B)) >= 0) { md = d; m = l; } } if (m && T % 40 < 18) return { p: m.p, hop: true }; }
    if (B === L.A) return !q.caught ? { p: q.pos, chase: q } : { p: sol(L.A, L.A.solids.find(o => o.look === 'plinth' && o.h > 1)), up: L.B };
    if (B === L.B) { const pl = L.B.plates.find(p => !p.lit); if (!q.caught) return { p: sol(L.B, L.B.solids.find(o => o.look === 'plinth')), up: L.A }; if (!r.caught) return { p: r.pos, chase: r }; if (pl) return { p: at(L.B, pl.d), stomp: true }; return { p: sol(L.B, L.B.solids.find(o => o.drum)), on: true }; }
    if (B === L.C) { if (!r.caught) return { p: sol(L.C, L.C.solids.find(o => o.drum)), on: true }; if (!s.caught) return { p: b.h > 4.2 ? s.pos : at(L.C, L.C.top), chase: b.h > 4.2 ? s : null, climb: true }; return { p: D.home, climb: true, wait: D.at !== 0, up: b.h > 4.2 ? D : null }; }
    if (B === L.E) return play.pieces < 3 ? { p: D.c, up: D } : { p: sol(L.E, L.E.solids[0]), on: true };
    if (B === D) return D.go || (!D.at && play.pieces === 3) ? null : D.at ? { p: sol(L.E, L.E.solids[0]), hop: true, off: true } : { p: L.C.c, off: true };
    return null;
  }, at = (B, d) => B.c.clone().addScaledVector(d, B.R), sol = (B, s) => at(B, s.d);
  return (dt) => {
    T += dt; const inp = { dir: null, mag: 0, press: false, held: false, duckPress: false, duck: false, sprint: true }, g = target(); hold -= dt; duck -= dt; detour -= dt; jumped -= dt;
    if (hold > 0) inp.held = true; if (!g) return inp; to.subVectors(g.p, b.pos); to.addScaledVector(b.up, -to.dot(b.up)); const d = to.length(); if (d > 1e-4) to.normalize(); want.copy(to);
    if (g.wait && d < 3) return inp;
    if (detour > 0) want.addScaledVector(V().crossVectors(b.up, to), 1.4 * side).normalize();
    inp.dir = want; inp.mag = g.chase ? 1 : Math.min(1, d / 0.9 + 0.12); const press = (t) => { inp.press = true; inp.held = true; hold = t; jumped = 0.5; };
    const moved = b.pos.distanceTo(was) / dt; was.copy(b.pos); if (!b.m.airborne && b.m.mode !== 'slide' && moved < 1.5 && inp.mag > 0.4) still += dt; else still = Math.max(0, still - dt * 0.5);
    if (b.m.airborne) { if (g.stomp && d < 0.5 && b.m.mode === 'jump' && b.m.vy < 1) { inp.mag = 0; inp.dir = null; inp.duckPress = inp.duck = true; } if (g.on && d < 0.4) inp.mag = 0; return inp; }
    if (g.stomp && d < 0.35) { inp.mag = 0; press(0.2); return inp; }
    if (g.up && !g.up.slab) { if (b.h > 1 && d < 0.9) { press(0.6); return inp; } if (b.h < 1 && d < 2.6 && d > 1.4 && jumped <= 0) press(0.6); }
    if (g.up && g.up.slab && d < 3.2 && jumped <= 0) press(0.6);
    if (g.on && d < 2.6 && jumped <= 0) press(0.4);
    if (g.off && jumped <= 0) press(0.5);
    if (g.hop && d < 1.2 && jumped <= 0) press(0.5);
    if (g.climb && b.wall && jumped <= 0) press(0.6);
    if (g.chase && d < 5 && d > 2.2 && g.chase.pos.distanceTo(b.pos) < 5.5 && b.speed > 6 && skill > 0.6 && Math.random() < dt * 0.8) { inp.duckPress = inp.duck = true; }
    if (still > 0.35 && jumped <= 0) { stuck++; still = 0; press(0.6); if (stuck % 2 === 0) { side = -side; detour = 0.7; } }
    void runup; return inp;
  };
}
