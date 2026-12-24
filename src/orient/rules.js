// Orientation (UIUC 100, 15 credit hours): the rules of the first ten minutes. No three.js, no DOM, no imports, so
// tools/guide-check.mjs can hold them in node. guide.js runs them; june.js, gift.js, acorn.js and beam.js show them.
//   facts: what the player has done since Orientation began, kept in the save: { met, suit, swung, roof, won, glass }
//   (swung: the first swing. It is no step of its own: the roof's card asks for it before it talks about a roof)
export const V = 2;   // the save's shape ('uiuc.guide'); without a v: the old five-step guided start
// The five steps. The stats worker counts steps by number (g1-show, g1-done ...), so these keep the numbers 1 to 5.
export const STEPS = [
  { id: 'hello', reward: 10 },   // walk to June
  { id: 'suit', reward: 15 },    // put on what she gives you
  { id: 'roof', reward: 25 },    // stand on a roof
  { id: 'game', reward: 25 },    // win one game, any game
  { id: 'glass', reward: 25 },   // the telescope, and a first piece of glass
];
export const FINISH = 150;       // acorns for the whole of it
// A step is over when its thing is done, whichever way you did it. Whoever is up on a roof or has won something needs no
// walking lesson; whoever is on a roof needs no word about the suit.
const DONE = {
  hello: (f) => f.met || f.roof || f.won || f.glass,
  suit: (f) => f.suit || f.roof,
  roof: (f) => f.roof,
  game: (f) => f.won || f.glass,
  glass: (f) => f.glass,
};
export const stepDone = (i, facts) => !!(STEPS[i] && DONE[STEPS[i].id](facts || {}));
export const allDone = (facts) => STEPS.every((s, i) => stepDone(i, facts));

// What a bus event is worth: 'won', 'glass' or nothing. Any game counts, with any medal; finishing is winning today.
export function fact(ev, d) {
  d = d || {};
  if (ev === 'planet') return d.what === 'piece' ? 'glass' : d.what === 'done' && !String(d.level).startsWith('w-') ? 'glass' : null;
  if (ev === 'wall') return d.what === 'done' ? 'won' : null;
  if (ev === 'race') return d.phase === 'finish' ? 'won' : null;
  if (ev === 'golf') return d.phase === 'hole' || d.phase === 'round' ? 'won' : null;
  if (ev === 'tag') return d.phase === 'end' && d.place === 1 ? 'won' : null;
  if (ev === 'tower') return d.phase === 'done' && d.rows > 0 ? 'won' : null;
  if (ev === 'chime') return 'won';
  if (ev === 'class') return /^g\+?:/.test(d.id || '') ? 'won' : null;
  return null;
}
export const EVENTS = ['planet', 'wall', 'race', 'golf', 'tag', 'tower', 'chime', 'class'];

// The save, whatever wrote it. Finished or skipped stays so. Someone half way through the old guided start goes on at the
// step that teaches what they hadn't done yet: walk 0, suit 1, swing 2 (now: a roof), cannon and pick your fun (now: a game).
const FROM = [0, 1, 2, 3, 3];
export function migrate(raw) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {};
  if (s.st !== 'run' && s.st !== 'done' && s.st !== 'skip') delete s.st;
  const n = Number.isFinite(s.step) ? s.step | 0 : 0;
  if (s.v !== V) {
    if (s.st === 'run') { s.step = FROM[Math.max(0, Math.min(FROM.length - 1, n))]; s.f = s.step > 0 ? { met: 1 } : {}; if (s.step > 1) s.f.suit = 1; if (s.step > 2) s.f.roof = 1; }
    delete s.dest; s.v = V;
  } else if (s.st === 'run') s.step = Math.max(0, Math.min(STEPS.length, n));
  if (!s.f || typeof s.f !== 'object') s.f = {};
  return s;
}

// ------------------------------------------------------------------ places
export const MEET = 7;   // m: near enough to be talking to her four seconds after you start
// Where June waits: a few steps ahead of you, a little to the side at most, on a walk, in plain sight. Yaw: 0 is north
// (toward -z). can(x, z): free to stand and off the street; under(x, z): what is underfoot, a walk 0 to a lawn 5; clear(x,
// z): nothing between you and there. -> { x, z, off, d } or null
export function juneSpot(P, yaw, { can, under, clear }) {
  let best = null, bs = 1e9;
  for (let k = 0; k <= 40; k++) {   // 0, 9, -9, 18 ... degrees off straight ahead, all the way round if need be
    const deg = (k + 1 >> 1) * 9 * (k % 2 ? 1 : -1), a = yaw + deg * Math.PI / 180, turn = Math.abs(deg);
    if (best && turn * 0.12 > bs) break;
    for (const d of [MEET, 6.2, 8, 5.4, 9.2, 10.6, 12.5]) {
      const s = turn * 0.12 + Math.abs(d - MEET) * 0.8; if (s >= bs) continue;
      const x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (!can(x, z) || !clear(x, z)) continue;
      const t = s + Math.min(6, under(x, z)) * 0.7; if (t < bs) { bs = t; best = { x, z, off: deg, d }; }
    }
  }
  return best;
}
// How good a roof edge is for a first climb, or -1. h: its height, d: how far away, off: degrees off your view, seen: in
// plain sight, foot: you can stand at the wall below it, flat: metres the roof changes just behind the edge
// ROOF: what a first climb should be. WIDE: what will do where there is nothing like it about (Japan House, the State Farm Center)
export const ROOF = { lo: 6, hi: 24, near: 16, far: 120 }, WIDE = { lo: 3.4, hi: 48, near: 12, far: 420 };
export function roofScore({ h, d, off, seen, foot, flat }, L = ROOF) {
  if (!foot || flat > 0.6 || h < L.lo || h > L.hi || d < L.near || d > L.far) return -1;
  return (L === WIDE ? 300 : 100) - Math.abs(h - 13) * 2.2 - Math.abs(d - 42) * 0.6 - Math.abs(off) * 0.12 - (seen ? 0 : 38);
}
export const FAR = 220;     // m: further than this and the card offers a flight
export const STUCK = 40;    // s on a step before June says how, once more, another way
