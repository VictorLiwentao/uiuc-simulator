// The streets and paths of campus as the people, bikes, cars and buses in traffic use them: which ways each may take,
// where a line leads on to, which lines run indoors, and how much path there is near a point. OSM ways, joined where
// they share a node. (No three.js in here: the crowd can be tried out without a browser.)

// which road classes each kind takes: 0 major and 1 minor streets, 3 pedestrian streets, 4 footways, 5 cycleways, 6 steps,
// 8 crossings (tools/build_world.py ROAD)
export const WAYS = { ped: [3, 4, 6, 8], bike: [5, 4, 1, 3], car: [0, 1], bus: [0] };
// Where the people and bikes start out, and how much of the crowd a metre of it takes next to an ordinary walk: a wide
// pedestrian street takes two walks' worth, nobody starts on a flight of steps (they pass over them), and riders are
// mostly on bike paths and side streets, some on the wider walks, hardly any on a pavement
const HOLDS = { ped: (L) => (L.cls === 3 ? 2 : L.cls === 6 ? 0 : 1), bike: (L) => (L.cls === 5 ? 1 : L.cls === 1 ? 0.6 : L.cls === 3 ? 0.6 : L.w >= 2 ? 0.4 : 0.1) };
const CELL = 80, STEP = 8, ROOMY = 150;
const BUSY = 2, SQ = 10;   // (markBusy)

// what the lines of a map come down to, worked out once (tools/lay.mjs): where side paths join, which run indoors
export const planNet = (W) => { const N = new Network(W); return { joins: N.joins, indoor: N.lines.flatMap((l, i) => (l.indoor ? [i] : [])) }; };

// is (x, z) inside the outline r (x, z, x, z ...)?
const inRing = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};

export class Network {
  constructor(W) {
    // ow: a one-way street (lane code bits 0-1): 1 traffic runs along the points, 2 against them. Cars and buses keep to
    // it; bikes may ride either way.
    this.lines = W.roads.map(([cls, w, flat, , code]) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i] / 10, flat[i + 1] / 10]); const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { cls, w: w / 10, p, L, len: L[L.length - 1], ow: cls <= 1 ? (code || 0) & 3 : 0 }; });
    if (W._net) this.join(W._net.joins); else this.joinUp();   // (the built game's map says both: tools/lay.mjs)
    // the streets by the 80 m square they start in (where cars and buses start out: traffic.js pickLine), and the ways people
    // and bikes take by every square they pass through
    this.C = CELL; this.streets = new Map(); this.cells = new Map();
    const put = (m, k, i) => { let a = m.get(k); if (!a) m.set(k, a = []); if (a[a.length - 1] !== i) a.push(i); };
    this.lines.forEach((l, i) => {
      if (l.cls <= 1) put(this.streets, this.cell(l.p[0][0], l.p[0][1]), i);
      if (l.cls === 0 || l.cls === 2 || l.cls === 7) return;
      for (let j = 1; j < l.p.length; j++) {
        const [ax, az] = l.p[j - 1], [bx, bz] = l.p[j], n = Math.ceil((l.L[j] - l.L[j - 1]) / 20) || 1;
        for (let h = 0; h <= n; h++) put(this.cells, this.cell(ax + (bx - ax) * h / n, az + (bz - az) * h / n), i);
      }
    });
    // every vertex, so a path that ends on the middle of another (OSM ways share nodes mid-line) joins it there; a 3 m
    // square as one small integer (string keys cost ~40 bytes each, over ~100,000 vertices)
    this.nodes = new Map();
    this.lines.forEach((l, i) => l.p.forEach((q, vi) => { const k = this.key3(q); let a = this.nodes.get(k); if (!a) this.nodes.set(k, a = []); a.push(i, vi); }));
    this.forks = this.lines.map(() => null);   // (forksOf)
    this.inside(W);
    if (W._net) { for (const l of this.lines) l.indoor = false; for (const i of W._net.indoor) this.lines[i].indoor = true; } else this.markIndoor();
    this.markBusy(W);
    this.open = { ped: new Int8Array(this.lines.length), bike: new Int8Array(this.lines.length) }; this.stamp = 0;
  }
  // The bake straightens lines to 0.4 m, and drops the corners where a side path joins the middle of a straight one: two
  // thousand path ends had no way on, and the paths beyond them saw nobody. An end that touches the middle of another path
  // gives that path its corner back.
  joinUp() {
    const G = 16, at = (x, z) => (Math.floor(x / G) + 2048) * 4096 + Math.floor(z / G) + 2048;
    const path = (l) => l.cls >= 3 && l.cls !== 7, here = new Map(), ends = new Map(); 
    for (const l of this.lines) if (path(l)) for (const q of l.p) { const k = this.key3(q); here.set(k, (here.get(k) || 0) + 1); }
    this.lines.forEach((l, i) => {
      if (path(l)) for (const q of [l.p[0], l.p[l.p.length - 1]]) if (here.get(this.key3(q)) === 1) {
        // (by the squares it is within half a metre of, so a line passing next door finds it)
        const e = { i, q, d: 0.5, li: -1, j: 0 };
        for (const k of new Set([at(q[0] - 0.5, q[1] - 0.5), at(q[0] + 0.5, q[1] - 0.5), at(q[0] - 0.5, q[1] + 0.5), at(q[0] + 0.5, q[1] + 0.5)])) { let a = ends.get(k); if (!a) ends.set(k, a = []); a.push(e); }
      }
    });
    const found = new Set();
    this.lines.forEach((l, i) => {
      if (!path(l)) return;
      for (let j = 1; j < l.p.length; j++) {
        const [ax, az] = l.p[j - 1], dx = l.p[j][0] - ax, dz = l.p[j][1] - az, L2 = dx * dx + dz * dz, n = Math.ceil(Math.sqrt(L2) / 8) || 1; let was = -1;
        for (let k = 0; k <= n; k++) {
          const c = at(ax + dx * k / n, az + dz * k / n); if (c === was) continue; was = c;
          const a = ends.get(c); if (a) for (const e of a) {
            if (e.i === i) continue; const t = ((e.q[0] - ax) * dx + (e.q[1] - az) * dz) / (L2 || 1); if (t <= 0 || t >= 1) continue;
            const d = Math.hypot(e.q[0] - ax - dx * t, e.q[1] - az - dz * t); if (d < e.d) { e.d = d; e.li = i; e.j = j; e.t = t; found.add(e); }
          }
        }
      }
    });
    // line, corner, whose end it is, which end (0 or 1): four numbers each, from the far end of each line, so the places before it still count
    const by = new Map(); for (const e of found) { let a = by.get(e.li); if (!a) by.set(e.li, a = []); a.push(e); }
    this.join([...by.keys()].sort((a, b) => a - b).flatMap((k) => by.get(k).sort((b, c) => c.j - b.j || c.t - b.t).flatMap((e) => [e.li, e.j, e.i, e.q === this.lines[e.i].p[0] ? 0 : 1])));
  }
  join(joins) {
    this.joins = joins; this.joined = joins.length / 4; const at = [], hit = new Set();
    for (let k = 0; k < joins.length; k += 4) { const p = this.lines[joins[k + 2]].p; at.push(p[joins[k + 3] ? p.length - 1 : 0]); }
    at.forEach((q, k) => { const l = this.lines[joins[k * 4]]; l.p.splice(joins[k * 4 + 1], 0, [q[0], q[1]]); hit.add(l); });
    for (const l of hit) { l.L = [0]; for (let k = 1; k < l.p.length; k++) l.L.push(l.L[k - 1] + Math.hypot(l.p[k][0] - l.p[k - 1][0], l.p[k][1] - l.p[k - 1][1])); l.len = l.L[l.L.length - 1]; }
  }
  // at which of line i's points another way joins it: 1 for walkers, 2 for bikes, 3 for both (worked out when first asked)
  forksOf(i) {
    if (this.forks[i]) return this.forks[i];
    const p = this.lines[i].p, f = new Uint8Array(p.length);
    for (let v = 0; v < p.length; v++) f[v] = (this.exitsAt('ped', p[v], i).length ? 1 : 0) + (this.exitsAt('bike', p[v], i).length ? 2 : 0);
    return this.forks[i] = f;
  }
  // Where a walk takes BUSY times the people an ordinary one does: along shopfronts (Campustown, downtown) and across the
  // quads, kept as 10 m squares.
  markBusy(W) {
    const B = this.busy = new Set();
    for (const [x0, z0, x1, z1] of (W.street && W.street.shops) || []) for (let k = 0; k < 9; k++) B.add(this.sq((x0 + x1) / 20 + (k % 3 - 1) * SQ * 0.8, (z0 + z1) / 20 + (Math.floor(k / 3) - 1) * SQ * 0.8));
    for (const q of W.places || []) {
      if (!q.poly || !/\bquad/i.test(q.n)) continue;
      const r = q.poly.map(v => v / 10), X = r.filter((_, i) => i % 2 === 0), Z = r.filter((_, i) => i % 2);
      for (let x = Math.min(...X); x < Math.max(...X) + SQ; x += SQ) for (let z = Math.min(...Z); z < Math.max(...Z) + SQ; z += SQ) if (inRing(r, x, z)) B.add(this.sq(x, z));
    }
  }
  sq(x, z) { return (Math.floor(x / SQ) + 4096) * 8192 + Math.floor(z / SQ) + 4096; }
  cell(x, z) { return (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512; }
  key3(p) { return (Math.round(p[0] / 3) + 8192) * 16384 + Math.round(p[1] / 3) + 8192; }
  // is there a building at (x, z)? (its outlines are sorted into squares when first asked)
  inside(W) {
    const G = 24, at = (x, z) => (Math.floor(x / G) + 2048) * 4096 + Math.floor(z / G) + 2048, polys = []; let bg = null;
    const sort = () => {
      bg = new Map(); W.b.forEach((b, bi) => {
        const r = Float32Array.from(b[0], v => v / 10); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;   // (kept: a typed array is a third of a plain one)
        for (let i = 0; i < r.length; i += 2) { if (r[i] < x0) x0 = r[i]; if (r[i] > x1) x1 = r[i]; if (r[i + 1] < z0) z0 = r[i + 1]; if (r[i + 1] > z1) z1 = r[i + 1]; }
        polys.push(r);
        for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let z = Math.floor(z0 / G); z <= Math.floor(z1 / G); z++) { const k = at(x * G + 1, z * G + 1), a = bg.get(k); if (a) a.push(bi); else bg.set(k, [bi]); }
      });
    };
    this.insideB = (x, z) => { if (!bg) sort(); const ids = bg.get(at(x, z)); if (ids) for (const bi of ids) if (inRing(polys[bi], x, z)) return true; return false; };
  }
  // Paths that run through a building (OSM corridors, arcades, a footway drawn into a shop) are not walked or ridden:
  // agents would pass through walls. A line is indoor when any point more than 1.5 m from its ends lies inside a
  // building footprint.
  markIndoor() {
    for (const L of this.lines) {
      L.indoor = false; if (L.cls <= 2 || L.cls === 7 || L.len < 3) continue;   // (streets and drives never are)
      for (let s = 1.5, i = 1; s <= L.len - 1.5; s += 2) {
        while (i < L.L.length - 1 && L.L[i] < s) i++;
        const p = L.p[i - 1], q = L.p[i], t = (s - L.L[i - 1]) / (L.L[i] - L.L[i - 1] || 1e-6);
        if (this.insideB(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) { L.indoor = true; break; }
      }
    }
  }
  // may a vehicle of this kind enter line i at vertex vi? Cars and buses never go the wrong way up a one-way street:
  // not in at the far end of a one-way-along line (vertex last), nor at the start of a one-way-against one (vertex 0).
  // A mid-line join takes the legal direction.
  canEnter(kind, i, vi) {
    if (kind !== 'car' && kind !== 'bus') return true;
    const N = this.lines[i];
    return !(N.ow === 1 && vi === N.p.length - 1 || N.ow === 2 && vi === 0);
  }
  // ways out of point p for a kind, other than line `not`: [line, vertex] pairs (vertex 0 or last = its end)
  exitsAt(kind, p, not) {
    const ways = WAYS[kind], a = this.nodes.get(this.key3(p)) || [], out = [];
    for (let j = 0; j < a.length; j += 2) { const i = a[j], L = this.lines[i]; if (i !== not && !L.indoor && ways.includes(L.cls) && this.canEnter(kind, i, a[j + 1])) out.push([i, a[j + 1]]); }
    return out;
  }
  linesAt(kind, p, not) { return this.exitsAt(kind, p, not).map(e => e[0]); }
  // the direction a car or bus must take on line i (one-way streets), 0 when either is fine
  owDir(kind, i) { const ow = kind === 'car' || kind === 'bus' ? this.lines[i].ow : 0; return ow === 1 ? 1 : ow === 2 ? -1 : 0; }
  // does entering line i at vertex vi lead anywhere beyond it? (a mid-line join always does on a two-way line: two
  // directions; on a one-way street only the end it runs to counts)
  leadsOn(kind, i, vi) {
    const N = this.lines[i], last = N.p.length - 1, od = this.owDir(kind, i);
    if (vi > 0 && vi < last && !od) return true;
    const out = od ? (od > 0 ? N.p[last] : N.p[0]) : vi === 0 ? N.p[last] : N.p[0];
    return this.linesAt(kind, out, i).length > 0;
  }
  // is line i part of a network this kind can get about on (ROOMY metres of it), not a scrap to pace up and down?
  // Worked out as places are visited, a whole scrap or a good stretch of network at a time.
  roomy(kind, i) {
    const known = this.open[kind]; if (known[i]) return known[i] === 1;
    const seen = [i]; let m = this.lines[i].len;
    for (let k = 0; k < seen.length && m < ROOMY; k++) for (const p of this.lines[seen[k]].p) for (const [j] of this.exitsAt(kind, p, seen[k])) {
      if (known[j] === 1) m = ROOMY; else if (!seen.includes(j)) { seen.push(j); m += this.lines[j].len; }
    }
    for (const j of seen) known[j] = m >= ROOMY ? 1 : 2;
    return m >= ROOMY;
  }
  // The path near (x, z) that people or bikes may start out on, as short stretches: S.li line, S.s where it starts along
  // it, S.len how long, S.cum the running total of what they hold (a metre of ordinary walk at distance r counts
  // reach(r)); S.n stretches holding S.sum in all, S.close of it within `close` metres.
  stretches(kind, x, z, R, close, reach, S) {
    const q = ++this.stamp, holds = HOLDS[kind], ways = WAYS[kind], c0 = Math.floor((x - R) / CELL), c1 = Math.floor((x + R) / CELL), d0 = Math.floor((z - R) / CELL), d1 = Math.floor((z + R) / CELL);
    let n = 0, sum = 0, by = 0;
    for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) {
      const a = this.cells.get((cx + 512) * 1024 + cz + 512); if (!a) continue;
      for (const i of a) {
        const L = this.lines[i]; if (L.q === q) continue; L.q = q;
        const h = L.indoor || !ways.includes(L.cls) ? 0 : holds(L); if (!h || !this.roomy(kind, i)) continue;
        for (let j = 1; j < L.p.length; j++) {
          const p0 = L.p[j - 1], p1 = L.p[j], d = L.L[j] - L.L[j - 1], m = Math.max(1, Math.round(d / STEP));
          for (let k = 0; k < m; k++) {
            const t = (k + 0.5) / m, px = p0[0] + (p1[0] - p0[0]) * t, pz = p0[1] + (p1[1] - p0[1]) * t, r = Math.sqrt((px - x) ** 2 + (pz - z) ** 2);
            if (r > R || n >= S.li.length) continue;
            const w = h * reach(r) * d / m * (kind === 'ped' && this.busy.has(this.sq(px, pz)) ? BUSY : 1); sum += w; if (r < close) by += w;
            S.li[n] = i; S.s[n] = L.L[j - 1] + d * k / m; S.len[n] = d / m; S.cum[n] = sum; n++;
          }
        }
      }
    }
    S.n = n; S.sum = sum; S.close = by; return S;
  }
}
