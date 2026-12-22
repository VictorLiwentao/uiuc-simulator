// Is the crowd spread out? Every place you can arrive at is visited with the game's own paths and rule (src/acts/walkers.js),
// at class change and in the evening, with as many people as High and Low graphics ask for: where everyone stands just
// after you arrive, and some seconds later. The visits have a crowd of their own that nobody sees, so the running game
// goes on as it was, and all of them take a few seconds. Used by check.mjs (npm run check) and crowd-check.mjs (npm run
// crowd, which prints the worst places too).

export const VISITS = {
  counts: [{ name: 'High', share: 1, cast: 24 }, { name: 'Low', share: 0.45, cast: 8 }],
  hours: [{ name: 'class change', walk: 1 }, { name: '9 pm', walk: 0.26 }],   // (rhythm.js: the share of the busiest hour)
  secs: [0.5, 10],
  R: 80,          // metres around you that are looked at
  touch: 0.35,    // two people middle to middle, a bike as the line it is: nearer than this they stand inside each other
  twin: 6,        // the same person twice this near each other, both in the picture
};
// What the crowd may do. Measured over 60 runs when the rule was made (25,000 people looked at in each): nobody inside
// anybody as you arrive, 0 to 4 pairs brushing past each other some seconds later, 6 to 11 people at most in any 10 m
// circle, somebody twice in one corner of the picture 0 to 5 times. (Before: 625 of 3,500 people stood inside somebody at
// class change on High, up to 34 of them in a 10 m circle.) Someone who walks straight through you is inside you for 11
// steps.
const MAY = { touching: 0.0004, together: 2, circle: 13, twins: 0.012, through: 8 };
// and the busy places stay busy: at least this many people within R at class change on High (measured: 54 to 60, and never
// fewer than 42; before: 32 on the Quad)
const LIVELY = { 'Main Quad': 32, 'Green Street': 32, 'Illini Union': 32 };

// (in the page, with sim and game there: ?debug)
export function visitPlaces(o) {
  const g = window.game, T = g.activities.traffic, Walkers = T.walkers.constructor, HALF = 0.85, t0 = performance.now(), rows = [];
  const spots = g.hud.places.map((p) => ({ n: p.name, ...g.spawns.find(p.name) })).filter((s) => Number.isFinite(s.x));
  // how near two of them are: middle to middle, a bike as a line 1.7 m long
  const pt = (px, pz, b) => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), t = b.bike ? Math.max(-HALF, Math.min(HALF, (px - b.x) * s + (pz - b.z) * c)) : 0; return Math.hypot(px - b.x - s * t, pz - b.z - c * t); };
  const ends = (a) => (a.bike ? [-HALF, HALF].map((k) => [a.x + Math.sin(a.yaw) * k, a.z + Math.cos(a.yaw) * k]) : [[a.x, a.z]]);
  const crossed = (a, b) => { const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), [p, q] = ends(a), [r, s] = ends(b); return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0; };
  const gap = (a, b) => (a.bike && b.bike && crossed(a, b) ? 0 : Math.min(...ends(a).map((p) => pt(p[0], p[1], b)), ...ends(b).map((p) => pt(p[0], p[1], a))));
  for (const C of o.counts) for (const H of o.hours) {
    // the camera of a visit: behind you, looking where you look when you arrive (more: how far outside the picture still counts)
    const eye = { x: 0, z: 0, fx: 0, fz: 1 }, sees = (x, z, more = 1.9) => { const dx = x - eye.x, dz = z - eye.z, f = dx * eye.fx + dz * eye.fz; return f > -1.5 && Math.abs(dz * eye.fx - dx * eye.fz) < f * 0.8 + more; };
    const kinds = {}; for (const k of ['ped', 'bike']) kinds[k] = { ...T.kinds[k], agents: [], n: Math.round(T.kinds[k].n / g.quality.props * C.share) };
    const crowd = new Walkers(T.net, kinds, { cast: Array.from({ length: C.cast }, (_, i) => 'someone ' + i), dress: (a) => T.dress(a), sees });
    for (const s of spots) {
      const you = { x: s.x, y: 0, z: s.z }, ask = (k) => T.wantOf(k, kinds[k], { walk: H.walk, bike: H.walk, car: 1 }), was = new Map(); let t = 0, popped = 0, jumped = 0, through = 0;
      eye.fx = Math.sin(s.yaw); eye.fz = -Math.cos(s.yaw); eye.x = s.x - eye.fx * 5.5; eye.z = s.z - eye.fz * 5.5;
      crowd.px = 1e9;   // (an arrival, also where the place before is next door)
      for (const at of o.secs) {
        for (const dt = 1 / 20; t < at; t += dt) {
          crowd.update(dt, you, ask);
          // nobody turns up in the picture near you, skips along, or walks through you
          for (const k in kinds) for (const a of kinds[k].agents) {
            if (!a.bike && Math.hypot(a.x - s.x, a.z - s.z) < 0.35) through++;
            const w = was.get(a); if (w) { if (Math.hypot(a.x - w.x, a.z - w.z) > 0.25 + 9 * dt) jumped++; w.x = a.x; w.z = a.z; continue; }
            was.set(a, { x: a.x, z: a.z }); if (t > 0 && Math.hypot(a.x - s.x, a.z - s.z) < 100 && sees(a.x, a.z, 0)) popped++;
          }
        }
        const A = [...kinds.ped.agents, ...kinds.bike.agents].filter((a) => Math.hypot(a.x - s.x, a.z - s.z) < o.R), seen = A.map((a) => sees(a.x, a.z));
        const r = { place: s.n, count: C.name, hour: H.name, at, people: A.length, bikes: A.filter((a) => a.bike).length, view: seen.filter(Boolean).length, touching: 0, closest: 99, circle: 0, twins: 0, popped, jumped, through };
        for (let i = 0; i < A.length; i++) {
          let c = 1;
          for (let j = 0; j < A.length; j++) {
            if (j === i) continue; const a = A[i], b = A[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 5) c++; if (j > i) continue;
            const q = d < 3 ? gap(a, b) : d; if (q < o.touch) r.touching++; if (q < r.closest && a.g !== b.g) r.closest = q;
            if (a.ci === b.ci && (a.g === b.g || d < o.twin && seen[i] && seen[j])) r.twins++;
          }
          if (c > r.circle) r.circle = c;
        }
        rows.push(r); popped = jumped = through = 0;
      }
    }
  }
  return { rows, places: spots.length, ms: performance.now() - t0 };
}

// → what is wrong (nothing, when all is well), a line that sums it up, and the rows worst first
export function judge({ rows, places, ms }) {
  const bad = [], sum = (k, R = rows) => R.reduce((a, r) => a + r[k], 0), name = (r) => `${r.place} (${r.count}, ${r.hour}, ${r.at} s after arriving)`, first = Math.min(...rows.map((r) => r.at));
  const worst = rows.slice().sort((a, b) => b.touching - a.touching || b.circle - a.circle || a.closest - b.closest);
  for (const r of rows) {
    if (r.at === first ? r.touching : r.touching > MAY.together) bad.push(`${r.touching} pair(s) of people or bikes inside each other at ${name(r)}`);
    if (r.circle > MAY.circle) bad.push(`${r.circle} people within 5 m of each other at ${name(r)}`);
    if (r.at === first && r.twins) bad.push(`the same person twice in one group or side by side at ${name(r)}`);
    if (r.popped) bad.push(`${r.popped} turned up in the picture within 100 m of you at ${name(r)}`);
    if (r.jumped) bad.push(`${r.jumped} skipped along at ${name(r)}`);
    if (r.through > MAY.through) bad.push(`someone walked through you at ${name(r)}`);
    if (r.count === 'High' && r.hour === 'class change' && r.people < (LIVELY[r.place] || 0)) bad.push(`only ${r.people} people about at ${name(r)}`);
  }
  if (sum('touching') > MAY.touching * sum('people')) bad.push(`${sum('touching')} pairs inside each other among ${sum('people')} people`);
  if (sum('twins') > MAY.twins * rows.length) bad.push(`the same person twice within ${VISITS.twin} m in the picture ${sum('twins')} times in ${rows.length} looks`);
  const line = `crowd: ${places} places, ${rows.length} looks, ${sum('people')} people: ${sum('touching')} pair(s) inside each other, at most ${Math.max(...rows.map((r) => r.circle))} in a 10 m circle, ${sum('twins')} twins (${(ms / 1000).toFixed(1)} s)`;
  return { bad, line, worst, sum };
}
