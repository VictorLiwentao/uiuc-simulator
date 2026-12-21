// A race run for tests (as ghosts.test.mjs makes them): along the straight lines from the pad through every ring at
// v m/s, sampled like the game (10 Hz, plus the finish frame). skip: leave out that ring; wait: seconds on the pad first
import DATA from '../src/courses.json' with { type: 'json' };

export const C = DATA.courses;
export function makeRun(course, v, { skip = -1, wait = 0, id = 'abcdefghij0123456789' } = {}) {
  const c = C[course], flat = c.mode === 'bike';
  const pts = [[c.pad[0], c.mode === 'board' ? 0.75 : 0, c.pad[1]], ...c.rings.filter((_, i) => i !== skip).map(r => [r[0], flat ? 0 : r[1], r[2]])];
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((x, k) => x - pts[i - 1][k])));
  const L = cum[cum.length - 1], T = wait + L / v, rec = [];
  const at = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const u = Math.min(1, (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return pts[i - 1].map((a, k) => a + (pts[i][k] - a) * u); };
  const push = (p) => rec.push(Math.round(p[0] * 10) || 0, Math.round(p[1] * 10) || 0, Math.round(p[2] * 10) || 0, 157);
  for (let i = 0; i * 0.1 <= T; i++) push(at(Math.max(0, i * 0.1 - wait) * v));
  push(pts[pts.length - 1]);
  return { id, mode: c.mode, t: +T.toFixed(2), rec };
}
