// npm run tower: the bell tower's game (src/tower/play.js) played with no pictures by made-up players, from one who
// thinks to one who hardly looks. A round has to last for the first and end soon for the last, nobody may be stuck, and the
// songs must fit the seven bells. --log plays one round and tells what happens; --n 40 plays more rounds.
import { TowerPlay, W, H, P, KINDS, SHAPES, inside, FOOT } from '../src/tower/play.js';
import { SONGS, BELLS } from '../src/tower/songs.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : +(process.argv[i + 1] ?? 1); }, DT = 1 / 60;

// A player looks at every place the piece can go, likes some better, and gets there one press at a time.
// think: seconds before the first press; key: seconds between presses; slip: how badly they judge; song: how much the
// tune is worth to them; pull: how many holes until they reach for the rope; ahead: looks at the next piece too
export const PLAYERS = {
  careful: { think: 0.35, key: 0.1, slip: 0.25, song: 1.6, pull: 6, ahead: true },
  usual: { think: 0.6, key: 0.15, slip: 4, song: 1.6, pull: 5 },
  singer: { think: 0.6, key: 0.15, slip: 4, song: 4, pull: 4 },
  new: { think: 1, key: 0.26, slip: 8, song: 1, pull: 9 },
  careless: { think: 0.3, key: 0.15, slip: 22, song: 0, pull: 99 },
};
function judge(G, g, k, t, x) {
  if (!g.fits(k, t, x, H)) return null; let y = H; while (g.fits(k, t, x, y - 1)) y--;
  const S = SHAPES[k][t], add = S.map(([a, b]) => (y + b) * W + x + a), has = (c, r) => !inside(c, r) || !!G[r][c] || add.includes(r * W + c);
  let holes = 0, rows = 0, sum = 0, bump = 0, prev = -1, over = 0, wells = 0;
  const hs = []; for (let c = 0; c < W; c++) { let top = 0, seen = false; for (let r = H + 3; r >= 0; r--) { if (!inside(c, r)) continue; const f = !!G[r][c] || add.includes(r * W + c); if (f) { if (!seen) { top = r + 1; seen = true; } } else if (seen) holes++; } if (!seen) top = c > 1 && c < 5 ? 0 : c > 0 && c < 6 ? 1 : 2; hs.push(top); sum += top; if (prev >= 0) bump += Math.abs(top - prev); prev = top; if (top > H) over++; }
  for (let c = 0; c < W; c++) { const l = c ? hs[c - 1] : 99, r = c < W - 1 ? hs[c + 1] : 99, d = Math.min(l, r) - hs[c]; if (d > 2) wells += d - 2; }
  for (const r of new Set(add.map(v => Math.floor(v / W)))) { let f = true; for (let c = 0; c < W && f; c++) f = has(c, r); if (f) rows++; }
  return { y, v: rows * 3.2 - holes * 4.2 - sum * 0.36 - bump * 0.42 - wells * 1.2 - over * 40 - Math.max(0, Math.max(...hs) - 10) * 1.5 };
}
export function player(g, o, rnd) {
  let plan = null, wait = 0, seen = null;
  const places = (k) => { const out = []; for (let t = 0; t < 4; t++) for (let x = -2; x < W; x++) { const j = judge(g.grid, g, k, t, x); if (j) out.push({ t, x, y: j.y, v: j.v }); } return out; };
  return (dt) => {
    if (g.phase !== 'fall' || !g.p) return;
    if (seen !== g.landed + ':' + g.pulled) {
      seen = g.landed + ':' + g.pulled; wait = o.think; let best = null, holes = 0;
      for (let c = 0; c < W; c++) { let s = false; for (let r = H; r >= 0; r--) if (inside(c, r)) { if (g.grid[r][c]) s = true; else if (s) holes++; } }
      if (g.ropes && (holes >= o.pull || (g.top > 11 && holes > 1 && o.pull < 50))) { g.pull(); return; }
      const all = places(g.p.k).map(q => { const [a] = SHAPES[g.p.k][q.t][0]; q.v += (q.x + a === g.ask.c ? o.song : 0) + (rnd() + rnd() + rnd() - 1.5) * o.slip; return q; }).sort((a, b) => b.v - a.v);
      best = all[0];
      if (o.ahead) { let bv = -1e9; for (const q of all.slice(0, 6)) { const S = SHAPES[g.p.k][q.t].map(([a, b]) => [q.x + a, q.y + b]); for (const [c, r] of S) g.grid[r][c] = { }; const n = places(g.next[0]).reduce((m, z) => Math.max(m, z.v), -99); for (const [c, r] of S) g.grid[r][c] = null; if (q.v + n * 0.8 > bv) { bv = q.v + n * 0.8; best = q; } } }
      plan = best;
    }
    if ((wait -= dt) > 0 || !plan) return; wait = o.key;
    const p = g.p; if (p.turn !== plan.t) { const d = (plan.t - p.turn + 4) % 4; if (g.turn(d === 3 ? -1 : 1)) return; }
    else if (p.x !== plan.x) { if (g.move(Math.sign(plan.x - p.x))) return; }
    g.drop();
  };
}
export function round(o, seed, { max = 1500, log = false } = {}) {
  let s = seed * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, g = new TowerPlay(seed), act = player(g, o, rnd), seenRow = new Set(); let chords = 0, big = 0;
  g.on['*'] = (d, k) => { if (k === 'rows') { if (d.n > 1) chords++; big = Math.max(big, d.n); if (g.t < 90) seenRow.add(1); } if (log && ['rows', 'pull', 'line', 'over'].includes(k)) console.log(g.t.toFixed(1).padStart(6), k, JSON.stringify(k === 'rows' ? { n: d.n, pts: d.pts, pulled: d.pulled } : d || {}), 'top', g.top, 'rows', g.rows, 'every', g.every.toFixed(2)); };
  while (!g.over && g.t < max) { act(DT); g.step(DT); sane(g); }
  return { t: g.t, rows: g.rows, score: g.score, notes: g.notes, lines: g.lines, pulls: g.pulled, saves: g.saves, pieces: g.landed, chords, big, stuck: !g.over, early: seenRow.size };
}
// nothing may ever stand in the stone, and every brick knows where it is
function sane(g) { for (let r = 0; r < g.grid.length; r++) for (let c = 0; c < W; c++) { const x = g.grid[r][c]; if (x && (!inside(c, r) || x.r !== r || x.c !== c)) throw new Error(`a brick at ${c},${r} thinks it is at ${x.c},${x.r}`); } }
const mid = (a, f) => { const b = a.map(f).sort((x, y) => x - y); return b[b.length >> 1]; };
if (import.meta.url === 'file://' + process.argv[1]) {
  let bad = 0; const no = (t) => { console.log('  NO:', t); bad++; }, N = arg('--n', 24);
  if (process.argv.includes('--log')) { console.log(round(PLAYERS[process.argv[process.argv.indexOf('--log') + 1]] || PLAYERS.usual, arg('--seed', 1), { log: true })); process.exit(0); }
  for (const S of SONGS) for (const L of S.lines) { if (L.some(n => !(n.c >= 0 && n.c < BELLS.length) || !(n.n > 0) || !n.s)) no(`a note of ${S.name} has no bell`); if (L.length < 4 || L.length > 8) no(`a line of ${S.name} has ${L.length} notes`); }
  for (const [i, k] of KINDS.entries()) for (const t of SHAPES[i]) if (t.some(([x, y]) => x < 0 || y < 0 || x >= k.n || y >= k.n)) no(`${k.id} leaves its box when it turns`);
  const R = {}; for (const [name, o] of Object.entries(PLAYERS)) {
    const a = []; for (let i = 0; i < N; i++) a.push(round(o, i + 1)); R[name] = a; const m = (k) => mid(a, r => r[k]);
    console.log(`${name.padEnd(9)} ${(m('t') / 60).toFixed(1)} min (${(Math.min(...a.map(r => r.t)) / 60).toFixed(1)} to ${(Math.max(...a.map(r => r.t)) / 60).toFixed(1)})  rows ${m('rows')}  score ${m('score')}  pieces ${m('pieces')}  notes ${m('notes')}  lines ${m('lines')}  pulls ${m('pulls')} (saved ${m('saves')})  chords ${m('chords')}  biggest ${m('big')}  first row within 90 s: ${a.filter(r => r.early).length}/${N}`);
  }
  const T = (n) => mid(R[n], r => r.t);
  if (T('careful') < 240 || T('careful') > 1200) no('a careful round should last 4 to 20 minutes'); if (T('usual') < 120) no('a usual round should last 2 minutes'); if (T('careless') > 100 || T('careless') < 20) no('a careless round should be over in 20 to 100 seconds');
  if (!(T('careful') > T('usual') && T('usual') > T('new') && T('new') > T('careless'))) no('better players should last longer');
  const deaf = []; for (let i = 0; i < N; i++) deaf.push(round({ ...PLAYERS.singer, song: 0 }, i + 1)); const a = mid(R.singer, r => r.score / r.rows), d = mid(deaf, r => r.score / r.rows);
  console.log(`a row is worth ${a.toFixed(0)} to one who follows the songs, ${d.toFixed(0)} to one who does not`); if (a < d * 1.15) no('following the songs should pay'); if (T('singer') < 120) no('following the songs should not be the end of you');
  if (Math.min(...R.careful.map(r => r.t)) < 90) no('a careful player was out within 90 seconds'); if (R.usual.some(r => !r.early)) no('a usual player saw no row in 90 seconds');
  if (Object.values(R).flat().some(r => r.stuck)) no('a round never ended');
  console.log(bad ? `FAILED (${bad})` : 'ok'); process.exit(bad ? 1 : 0);
}
