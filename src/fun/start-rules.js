// Where a game may start: what a start pad, a tee or the tag ring needs round it. Rules only, no imports: tools/games-check.mjs holds
// every start to them, with what stands there from tools/games/starts.json (tools/games/dump-starts.mjs writes it).
export const CLEAR = 2;                       // m from the middle to the nearest tree, lamp, bench or wall
export const VIEW = { back: 6.5, half: 1.2 };  // the camera stands behind you: nothing within half a pace of its way back
export const GRID = [-2.9, 2.9, -5.2];        // where the computer racers stand, m to your right
export const GRID_CLEAR = 0.8;
export const WAY = 30;                        // m of the straight way to the first ring a bike must find free (it can't go over anything)
// s: { x, z, to: [x, z] the first thing you go for, trees, walls: [dx, dz] from (x, z), way: how far along the straight way to it a bike meets something, last: the same from the last ring but one to the finish } -> what is wrong there, in words ([] when it's fine).
// (px, pz): as if the start were moved that far
export function startFaults(s, racers = 0, px = 0, pz = 0) {
  const bad = [], tx = s.to[0] - s.x - px, tz = s.to[1] - s.z - pz, l = Math.hypot(tx, tz) || 1, ux = tx / l, uz = tz / l; let near = 99, view = 99; const grid = GRID.slice(0, racers).map(() => 99);
  for (const q of [...s.trees, ...s.walls]) {
    const x = q[0] - px, z = q[1] - pz, on = x * ux + z * uz, off = -x * uz + z * ux; near = Math.min(near, Math.hypot(x, z)); if (on < 0 && on > -VIEW.back) view = Math.min(view, Math.abs(off));
    for (let i = 0; i < grid.length; i++) grid[i] = Math.min(grid[i], Math.hypot(on, off - GRID[i]));
  }
  if (near < CLEAR) bad.push(`something ${near.toFixed(1)} m from the middle`); if (view < VIEW.half) bad.push(`something in the camera's way (${view.toFixed(1)} m off its line)`);
  if (s.way && s.way.length) bad.push(`something on the way to the first ring, ${s.way[0]} m out`);
  if (s.last && s.last.length) bad.push(`something on the straight way to the finish, ${s.last[0]} m after the ring before it`);
  grid.forEach((d, i) => { if (d < GRID_CLEAR) bad.push(`racer ${i + 1} starts ${d.toFixed(1)} m from something`); }); return bad;
}
