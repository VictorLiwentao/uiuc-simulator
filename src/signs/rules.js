// The signs over the games: where each one hangs, how big, how high, and when it is there. Numbers and rules only, no
// three.js and no DOM, so `npm run signs` (tools/signs-check.mjs) can look at every sign from every corner of campus.
//
// What makes a sign easy to find from anywhere, in one rule each:
//   size    it grows with the distance, though slower than it would have to to look the same: far ones look further away
//   foot    it hangs over its roof; far away it also climbs, so that it stands over the skyline between you and it, and it
//           comes down to its place as you come near (you never see it do so: it stays at about the same height in the picture)
//   shown   1 there, 0 not: gone when you are at the place (the mark at the door takes over), and signs of games you have
//           won are only seen from nearby
//   turn    it faces you, sways, and now and then goes round once: a sign seen from its edge says nothing

// Each game: over: metres [east, south] from the place it starts to the spot its sign hangs above (the middle of a roof);
// lift: from afar it hangs at least this much x the distance high; each its own, so that far ones are strewn over the sky
// and not strung up in a row;
// say: what it promises, in one line; mark: what stands at the place itself: 'door' (a standing sign beside the door and a
// medallion in the paving), 'spot' (the same, beside something that is already there), 'pad' (the standing sign only: the
// start pad is on the ground already), 'own' (nothing: the wall has a medallion of its own, larger than a man).
export const SIGNS = {
  golf: { over: [-16, 6], lift: 0.1, say: 'Nine baskets among the elms', mark: 'pad' },
  tag: { over: [10, 0], lift: 0.14, say: '75 seconds. Don\'t be IT.', mark: 'pad' },
  board: { over: [0, 0], lift: 0.125, say: 'Through the rings, over the domes', mark: 'pad' },
  bike: { over: [0, 0], lift: 0.095, say: 'Round Campustown, wheel to wheel', mark: 'pad' },
  suit: { over: [0, 0], lift: 0.12, say: 'Swing from ring to ring', mark: 'pad' },
  wall: { over: [-21, -10], lift: 0.11, say: 'Jump into the wall and run', mark: 'own' },
  bowl: { over: [0, -25], lift: 0.15, say: 'Be the ball. The Quad is the lane.', mark: 'pad' },
  slap: { over: [0, -17], lift: 0.13, say: 'Shoot the ice to bits', mark: 'door' },
  climb: { over: [0, 20], lift: 0.105, say: 'Leap up the wall, ahead of the pool', mark: 'pad' },
  planet: { over: [25, 0], lift: 0.12, say: 'Four round worlds to run on', mark: 'pad' },
  tower: { over: [0, -8], lift: 0.135, say: 'Fill the rows, ring the bells', mark: 'spot' },
  bell: { over: [0, 0], lift: 0.165, say: 'Play the bells over campus', mark: 'spot' },
};
export const DEFAULT = { over: [0, 0], lift: 0.12, say: '', mark: 'pad' };   // (a game added later has a sign at once)

export const SIZE = { base: 6.2, from: 100, grow: 0.55, cap: 0.088 };   // m high up to 100 m away, then with distance ^ grow; never more than 5 degrees of the view
export const HANG = { clear: 3, open: 24, rise: 0.16 };     // m over the roof; over open ground as high as the trees from afar, and lower as you come (rise x distance)
export const FOLD = [36, 52];                                           // m from its place: gone, whole
export const MARK = { in: 62, out: 78, r: 2.7 };                        // the standing sign comes up this near; how far from the start it stands
export const FAR = { open: [1420, 1560], won: [430, 520] };             // m: whole to here, gone from there
export const LABEL = { near: 60, far: 500, aim: 0.13, keep: 0.22, wait: 0.35 };   // m; how near to the middle of the picture (in its height) to show the name, and to keep it; s you have to look
export const APART = 40;                                                // m between any two
const T = Math.PI * 2;

const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// wide: how much wider than on a laptop the picture is taken in (a phone held upright: everything in it is smaller)
export const wideOf = (fov) => Math.min(1.45, Math.max(1, Math.tan(fov * Math.PI / 360) / Math.tan(55 * Math.PI / 360)));
export const size = (d, wide = 1) => Math.min(SIZE.cap * d, SIZE.base * Math.max(1, d / SIZE.from) ** SIZE.grow) * wide;
export const foot = (d, roof, lift = DEFAULT.lift) => Math.max(roof + HANG.clear, Math.min(HANG.rise * d, HANG.open), lift * d);
// d: metres to the nearer of its place and its sign; won: 0, 1, 2 (game.degree.game); news: something new there
export function shown(d, won = 0, news = false) { const F = won && !news ? FAR.won : FAR.open; return sm(FOLD[0], FOLD[1], d) * (1 - sm(F[0], F[1], d)); }
// the angle it is turned away from you: a slow sway, and every ROUND s once all the way round. i: which sign (they don't move together)
export const ROUND = 13, SPIN = 2.8;
export function turn(t, i) {
  const u = t + i * 4.7, c = (u % ROUND) / SPIN, s = c < 1 ? c * c * c * (c * (c * 6 - 15) + 10) : 0;
  return 0.42 * Math.sin(u * 0.55) + s * T;
}

// Where a game starts, of several places the best: the first one (games.js puts the course without a gold medal first)
export const spotOf = (spots) => (spots && spots.length ? spots[0] : null);
export function anchor(id, spot) { const s = SIGNS[id] || DEFAULT; return [spot[0] + s.over[0], spot[1] + s.over[1]]; }

// Where the standing sign goes: round the start, first to the sides of the way in (n: which way the door faces), then
// further round and further out. free(x, z): nothing solid, no street there
export function standAt(spot, n, free) {
  const a0 = n ? Math.atan2(n[1], n[0]) : Math.PI / 2;
  for (const r of [MARK.r, MARK.r + 0.9, MARK.r + 2]) for (const a of [Math.PI / 2, -Math.PI / 2, 1.1, -1.1, 2.1, -2.1, 0.5, -0.5, Math.PI]) { const x = spot[0] + Math.cos(a0 + a) * r, z = spot[1] + Math.sin(a0 + a) * r; if (free(x, z)) return [x, z]; }
  return null;
}

// Worlds in the telescope: one is news when it has opened (needs pieces you now have) and you have not been there. The
// first world is no news: the sign itself invites you to that one.
export const news = (worlds, saves, pieces) => worlds.find(w => w.need > 0 && pieces >= w.need && !(saves && saves[w.id])) || null;

// Can (x, y, z) be seen from the eye, over everything in between? ground(x, z): the land's height, top(x, z): roofs on
// top of it. Heights are real ones (metres over the Main Quad)
export function clear(eye, at, ground, top, step = 4, last = 20) {
  const dx = at[0] - eye[0], dz = at[2] - eye[2], d = Math.sqrt(dx * dx + dz * dz), k = (at[1] - eye[1]) / d;
  for (let t = 3; t < d - last; t += step) { const x = eye[0] + dx * t / d, z = eye[2] + dz * t / d, h = top(x, z); if (h > 2 && ground(x, z) + h > eye[1] + k * t) return false; }
  return true;
}
