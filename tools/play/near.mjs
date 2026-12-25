// how far the nearest door, and the nearest person or game or token, is
const grid = (pts, c = 20) => { const m = new Map(); for (const p of pts) { const k = Math.floor(p[0] / c) + ',' + Math.floor(p[1] / c); (m.get(k) || m.set(k, []).get(k)).push(p); }
  return (x, z) => { let b = 99; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of m.get(Math.floor(x / c) + i + ',' + (Math.floor(z / c) + j)) || []) b = Math.min(b, Math.hypot(p[0] - x, p[1] - z)); return b; }; };
export const doorsNear = (W) => ({ doors: grid(W.doors.map(d => [d[1], d[2]])), folk: grid([...W.people, ...W.games.map(g => [g[1], g[2]]), ...W.blocki]) });
