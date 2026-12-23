// The Full Peal: the rules, with no pictures (npm run tower plays them with made-up players). The gap in the bell tower
// is seven bells wide, one column under each bell, and round at the foot, so its two lowest rows are narrower.
//  - Pieces of 2, 3 and 5 bricks come down; a full row rings and goes. Several at once: a chord.
//  - Every piece carries one little gold bell. The tower asks for a song, one big bell at a time: land the gold bell under
//    the bell that glows and the song goes on. A whole line of it readies the rope.
//  - Pull the rope and the pile shakes down into its gaps: rows that were full of holes ring all at once.
//  - The round foot turns to gold when it is filled and stays, until a pull shakes it loose.
//  - When the pile touches the bells the round is over, unless the rope is ready: then it saves you.
import { SONGS } from './songs.js';

export const W = 7, H = 15, FOOT = 2;                                   // columns, rows, and how many of them are the round foot
export const inside = (c, r) => r >= 0 && c >= 0 && c < W && (r > 1 || (r === 1 ? c > 0 && c < 6 : c > 1 && c < 5));
const floorOf = (c) => (c > 1 && c < 5 ? 0 : c > 0 && c < 6 ? 1 : 2);
export const P = { ring: 0.46, pull: 1.15, lock: 0.5, slides: 12, soft: 0.045, ropes: 2, fall: 0.8, faster: 0.87, every: 8, least: 0.045 };
// the castings: cells in an n x n box (x right, y up), the first is the gold bell. how: how many are in every bag of ten
export const KINDS = [
  { id: 'clapper', n: 2, how: 1, cells: [[0, 0], [1, 0]] },
  { id: 'beam', n: 3, how: 2, cells: [[0, 1], [1, 1], [2, 1]] },
  { id: 'elbow', n: 2, how: 2, cells: [[0, 1], [0, 0], [1, 0]] },
  { id: 'cup', n: 3, how: 1, cells: [[0, 1], [0, 0], [1, 0], [2, 0], [2, 1]] },
  { id: 'jug', n: 3, how: 1, cells: [[0, 2], [0, 0], [1, 0], [0, 1], [1, 1]] },
  { id: 'jugL', n: 3, how: 1, cells: [[1, 2], [0, 0], [1, 0], [0, 1], [1, 1]] },
  { id: 'bracket', n: 3, how: 1, cells: [[2, 0], [0, 0], [1, 0], [0, 1], [0, 2]] },
  { id: 'girder', n: 5, how: 1, cells: [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]] },
];
// every kind, turned 0..3 quarters clockwise
export const SHAPES = KINDS.map(k => { const out = [k.cells]; for (let i = 1; i < 4; i++) out.push(out[i - 1].map(([x, y]) => [y, k.n - 1 - x])); return out; });
// which of its neighbours belong to the same casting: right 1, up 2, left 4, down 8
export const joins = (cells) => cells.map(([x, y]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].reduce((m, [a, b], i) => m | (cells.some(c => c[0] === x + a && c[1] === y + b) ? 1 << i : 0), 0));
const JOINS = SHAPES.map(t => t.map(joins));
const mulberry = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]];

export class TowerPlay {
  constructor(seed = Math.random() * 1e9 | 0) { this.on = {}; this.seed = seed; this.reset(seed); }
  say(k, d) { const f = this.on[k]; if (f) f(d); const a = this.on['*']; if (a) a(d, k); }
  reset(seed = this.seed) {
    this.rnd = mulberry(seed); this.bag = []; this.grid = Array.from({ length: H + 6 }, () => new Array(W).fill(null)); this.ids = 0;
    this.t = 0; this.rows = 0; this.score = 0; this.landed = 0; this.best = 0; this.notes = 0; this.lines = 0; this.pulled = 0; this.saves = 0; this.streak = 0; this.over = false; this.want = false; this.foot = [false, false];
    this.song = 0; this.line = 0; this.note = 0; this.ropes = 1; this.phase = 'fall'; this.pt = 0; this.soft = false; this.p = null; this.last = null;
    this.next = [this.draw(), this.draw(), this.draw()]; this.spawn();
  }
  draw() { if (!this.bag.length) { KINDS.forEach((k, i) => { for (let n = 0; n < k.how; n++) this.bag.push(i); }); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop(); }
  get level() { return Math.floor(this.rows / P.every); }
  get every() { return Math.max(P.least, P.fall * Math.pow(P.faster, this.level)); }      // seconds a row
  get ask() { return SONGS[this.song].lines[this.line][this.note]; }                         // the note the tower waits for: { s, c, n }
  // ---- the falling piece
  cells(p = this.p) { return SHAPES[p.k][p.turn]; }
  fits(k, turn, x, y) { for (const [a, b] of SHAPES[k][turn]) { const c = x + a, r = y + b; if (!inside(c, r) || r >= H + 6 || this.grid[r][c]) return false; } return true; }
  spawn() {
    const k = this.next.shift(); this.next.push(this.draw()); const K = KINDS[k], low = Math.min(...K.cells.map(c => c[1])), wide = Math.max(...K.cells.map(c => c[0])) + 1;
    this.p = { k, turn: 0, x: Math.floor((W - wide) / 2), y: H - 1 - low }; this.ft = 0; this.lt = 0; this.slides = 0; this.phase = 'fall';
    if (!this.fits(k, 0, this.p.x, this.p.y)) { if (this.ropes) this.save(); else return this.end(); }
    this.say('spawn', this.p);
  }
  try(dx, dy, dt = 0) {
    const p = this.p, t = (p.turn + dt + 4) % 4; if (!this.fits(p.k, t, p.x + dx, p.y + dy)) return false;
    p.x += dx; p.y += dy; p.turn = t; return true;
  }
  touch() { if (this.lt > 0 && this.slides < P.slides) { this.lt = 0; this.slides++; } }
  move(d) { if (this.phase !== 'fall' || this.over) return false; const ok = this.try(d, 0); if (ok) { this.touch(); this.say('move', d); } return ok; }
  turn(d = 1) {
    if (this.phase !== 'fall' || this.over) return false;
    for (const [x, y] of KICKS) if (this.try(x, y, d)) { this.touch(); this.say('turn', d); return true; }
    return false;
  }
  under(p = this.p) { let y = p.y; while (this.fits(p.k, p.turn, p.x, y - 1)) y--; return y; }     // the row it would come to rest on
  drop() { if (this.phase !== 'fall' || this.over) return; const y = this.under(), n = this.p.y - y; this.p.y = y; this.lock(n, true); }
  lock(fell = 0, hard = false) {
    const p = this.p, S = this.cells(), J = JOINS[p.k][p.turn], id = ++this.ids, put = [];
    S.forEach(([a, b], i) => { const c = { id, k: p.k, gold: i === 0, j: J[i], c: p.x + a, r: p.y + b, was: p.y + b }; this.grid[c.r][c.c] = c; put.push(c); });
    this.p = null; this.last = put; this.landed++;
    // the little gold bell rings the big one above it; the right one, and the song goes on
    const g = put[0], hit = g.c === this.ask.c, note = this.ask; let whole = null;
    if (hit) {
      this.notes++; this.streak++; this.score += Math.min(200, 25 + this.streak * 25); const L = SONGS[this.song].lines;
      if (++this.note >= L[this.line].length) {
        whole = { song: this.song, line: this.line }; this.note = 0; this.lines++; this.ropes = Math.min(P.ropes, this.ropes + 1); this.score += 600;
        if (++this.line >= L.length) { this.line = 0; this.song = (this.song + 1) % SONGS.length; }
      }
    } else this.streak = 0;
    this.say('land', { cells: put, fell, hard, hit, note, c: g.c });
    if (whole) this.say('line', whole);
    if (!this.check() && !this.high()) this.spawn();
  }
  high() { if (!this.grid.slice(H).some(r => r.some(Boolean))) return false; if (this.ropes) this.save(); else this.end(); return true; }
  end() { this.over = true; this.phase = 'over'; this.p = null; this.say('over'); }
  // ---- full rows
  full(r) { for (let c = 0; c < W; c++) if (inside(c, r) && !this.grid[r][c]) return false; return true; }
  check(pulled = false) {
    const rows = []; for (let r = 0; r < H + 6; r++) if (this.full(r) && !(r < FOOT && this.foot[r])) rows.push(r);
    if (!rows.length) return false;
    // each row as it will sound: every casting in it is one note, as long as it is wide; its gold bell rings out
    const tune = rows.map(r => { const o = []; for (let c = 0; c < W; c++) { const x = this.grid[r][c]; if (!x) continue; const l = o[o.length - 1]; if (l && l.id === x.id && l.c + l.n === c) { l.n++; if (x.gold) { l.gold = true; l.b = c; } } else o.push({ id: x.id, c, b: c, n: 1, gold: x.gold }); } return o; });
    const n = rows.length, gold = tune.reduce((s, t) => s + t.filter(x => x.gold).length, 0), pts = 100 * n * (n + 1) / 2 + gold * 25;
    this.rows += n; this.score += pts; this.best = Math.max(this.best, n); this.ringing = rows; this.phase = 'ring'; this.pt = P.ring + (n > 1 ? 0.12 : 0) + (pulled ? 0.25 : 0);
    this.say('rows', { rows, tune, n, pts, gold, pulled }); return true;
  }
  clear() {
    const rows = this.ringing; this.ringing = null; let to = FOOT;
    for (const r of rows) if (r < FOOT) { this.foot[r] = true; for (const x of this.grid[r]) if (x) x.foot = true; }
    for (let r = FOOT; r < H + 6; r++) {
      if (rows.includes(r)) continue;
      if (to !== r) { this.grid[to] = this.grid[r]; for (const x of this.grid[to]) if (x) x.r = to; } to++;
    }
    while (to < H + 6) this.grid[to++] = new Array(W).fill(null);
    // a casting that has lost a row is two castings: they no longer hold on to what has gone
    this.rejoin(); this.say('cleared', rows);
  }
  rejoin() {
    const at = (c, r) => (inside(c, r) && r < H + 6 ? this.grid[r][c] : null);
    for (const row of this.grid) for (const x of row) if (x) { let m = 0; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b], i) => { const o = at(x.c + a, x.r + b); if (o && o.id === x.id && (x.j >> i & 1) && !x.foot === !o.foot) m |= 1 << i; }); x.j = m; }
  }
  // ---- the rope
  // (asked for while a row is still ringing, it comes right after)
  pull() { if (this.over || !this.ropes) return false; if (this.phase === 'fall') this.shake(); else if (this.phase === 'ring') this.want = true; else return false; return true; }
  save() { this.saves++; this.shake(true); }
  shake(saved = false) {
    this.ropes--; this.pulled++; this.phase = 'pull'; this.pt = P.pull; this.foot = [false, false]; let moved = 0;
    for (let c = 0; c < W; c++) {
      let to = floorOf(c);
      for (let r = to; r < H + 6; r++) { const x = this.grid[r][c]; if (!x) continue; x.foot = false; if (to !== r) { this.grid[to][c] = x; this.grid[r][c] = null; x.r = to; moved++; } to++; }
    }
    this.rejoin(); this.say('pull', { saved, moved });
  }
  // ---- time
  step(dt) {
    if (this.over) return; this.t += dt;
    if (this.phase === 'fall') {
      const p = this.p; if (this.fits(p.k, p.turn, p.x, p.y - 1)) {
        this.lt = 0; this.ft += dt; const e = this.soft ? Math.min(P.soft, this.every) : this.every;
        if (this.ft >= e) { this.ft = Math.min(this.ft - e, e); p.y--; this.say('fall', this.soft); if (!this.fits(p.k, p.turn, p.x, p.y - 1)) { this.ft = 0; this.say('rest'); } }
      } else { this.lt += dt; if (this.lt >= (this.soft ? 0.12 : P.lock)) this.lock(); }
      return;
    }
    if ((this.pt -= dt) > 0) return;
    if (this.phase === 'pull') { if (!this.check(true)) this.resume(); } else if (this.phase === 'ring') { this.clear(); this.resume(); }
  }
  resume() { if (this.high()) return; if (this.p) this.phase = 'fall'; else this.spawn(); if (this.want) { this.want = false; this.pull(); } }
  // how high the pile stands (rows)
  get top() { for (let r = H + 5; r >= 0; r--) if (this.grid[r].some(Boolean)) return r + 1; return 0; }
}
