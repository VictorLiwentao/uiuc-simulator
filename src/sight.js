// Is anything standing between a camera and what it looks at? One rule for every shot that places the camera itself (people
// talking: fun/ui.js, the basket: fun/discgolf.js, the small scenes of folk/): no wall and no trunk on the way, and room
// round the lens. No pictures here, so the checks ask it too (npm run games, npm run folk2).
//   sightOf(game, x, z, r)          what stands within r metres: { inside(x, z, y), trunks: [[x, z, height] ...] }
//   wayFree(S, target, camera)      metres of the way from the target to the camera that are free (all of it: Infinity)
//   pickShot(S, target, cameras)    the first camera with nothing in its way, or the one that sees furthest (its number)
// target and camera are [x, y, z]
// While a shot is scripted, passers-by between the lens and what it looks at are not drawn (crowd.js): what it looks at (x, z), 1 while it runs
export const SHOT = { value: new Float32Array(4) };
const TRUNK = 0.03;   // half a trunk's thickness, as a share of the tree's height

export function sightOf(g, x, z, r = 14) {
  if (g.indoors || g.space) return { inside: () => false, trunks: [] };   // (rooms have cameras of their own: interiors)
  const T = [], C = g.collision, add = (tx, tz, h) => { if (Math.abs(tx - x) < r && Math.abs(tz - z) < r) T.push([tx, tz, h]); };
  if (g.trees) { g.trees.forEachNear(x, z, r, add); for (const e of g.trees.extra) if (e.h > 3) add(e.x, e.z, e.h); }
  return { inside: (a, b, y) => !!C.inside(a, b, y), trunks: T };
}
export function wayFree(S, t, c) {
  const dx = c[0] - t[0], dy = c[1] - t[1], dz = c[2] - t[2], D = Math.hypot(dx, dy, dz) || 1, H = dx * dx + dz * dz; let free = Infinity, out = false;
  // (what you look at may stand in something itself, a plinth: that does not count. 0.45: the lens does not lean on a wall behind it)
  for (let s = 0.4; s <= D + 0.45; s += 0.2) { const k = s / D; if (!S.inside(t[0] + dx * k, t[2] + dz * k, t[1] + dy * k)) out = true; else if (out || s > D - 0.3) { free = Math.max(0, s - 0.4); break; } }
  for (const [x, z, h] of S.trunks) {
    const k = H > 1e-6 ? Math.max(0, Math.min(1, ((x - t[0]) * dx + (z - t[2]) * dz) / H)) : 0, d = Math.hypot(x - t[0] - dx * k, z - t[2] - dz * k);
    if (d < h * TRUNK + 0.12 + 0.75 * k * k) free = Math.min(free, k * D);   // (beside what you look at a trunk may stand, not beside the lens)
  }
  return free;
}
export function pickShot(S, target, cams) {
  let best = 0, most = -1;
  for (let i = 0; i < cams.length; i++) { const f = wayFree(S, target, cams[i]); if (f === Infinity) return i; if (f > most) { most = f; best = i; } }
  return best;
}
// a camera turned about what it looks at: a radians round, k times as far
export const swung = (t, c, a, k = 1) => { const dx = (c[0] - t[0]) * k, dz = (c[2] - t[2]) * k, s = Math.sin(a), q = Math.cos(a); return [t[0] + dx * q - dz * s, c[1], t[2] + dx * s + dz * q]; };
