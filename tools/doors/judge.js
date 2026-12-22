// Second half of tools/doors-check.mjs (runs in the page, and in node on a saved gather): __doorJudge(door, meshes)
// looks straight at one entrance and says what is wrong with it. door is one of __doorGather's: door.t holds its
// triangles, 13 numbers each (three corners as u, y, w; mesh, colour, source line, door kind of a generated wall).
//
// It rasters the triangles twice in 5 cm cells: the front view (every surface over each cell, so it can look from any
// distance) and the plan (to walk up to the door: steps of 0.4 m at most). f is the floor in front of the door, D the
// plane where most looks at the opening stop (0 = where the game says the door is). Then:
//   a  something crosses the opening between 0.1 and 2.0 m above f: a band of the wall, a bar, a post, a railing
//   b  no door there: the wall, a window over a wall, or nothing at all
//   c  the door hangs above its step, or the step hides its foot (under 1.9 m left of it)
//   d  open leaves, and a closed wall between them
//   e  a bare pane from the floor up: no leaf, no handle
globalThis.__doorJudge = function (d, meshes) {
  const C = 0.05, U0 = -3.6, NU = 144, Y0 = -0.5, NY = 110, FAR = 6;
  const PU = -1.5, NPU = 60, PW = -2.5, NPW = 210;               // the plan: u -1.5..1.5, w -2.5..8
  const t = d.t, n = t.length / 13;
  // ---------------------------------------------------------------- every surface over each cell of the front view and the plan
  const head = new Int32Array(NU * NY).fill(-1), ph = new Int32Array(NPU * NPW).fill(-1), next = [], hw = [], ht = [], pn = [], py = [];
  const nrm = (o) => {
    const ax = t[o + 3] - t[o], ay = t[o + 4] - t[o + 1], aw = t[o + 5] - t[o + 2], bx = t[o + 6] - t[o], by = t[o + 7] - t[o + 1], bw = t[o + 8] - t[o + 2];
    const x = ay * bw - aw * by, y = aw * bx - ax * bw, w = ax * by - ay * bx, L = Math.hypot(x, y, w) || 1; return [x / L, y / L, w / L];
  };
  const bare = d.own || d.kind === 'shop', SIDE = d.kind === 'shop' ? 3.5 : bare ? 0.5 : 2.7, MID = bare ? 0.4 : 0.65;   // (only what stands before it matters there: see below)
  const raster = (x1, y1, x2, y2, x3, y3, z1, z2, z3, X0, Y0_, NX, NYY, R, put) => {
    const a = Math.min(x1, x2, x3), b = Math.max(x1, x2, x3); if (a > R || b < -R) return;
    const ar = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1); if (Math.abs(ar) < 1e-7) return;
    const i0 = Math.max(0, Math.ceil((Math.max(a, -R) - X0) / C - 0.5)), i1 = Math.min(NX - 1, Math.floor((Math.min(b, R) - X0) / C - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(y1, y2, y3) - Y0_) / C - 0.5)), j1 = Math.min(NYY - 1, Math.floor((Math.max(y1, y2, y3) - Y0_) / C - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + 0.5) * C, y = Y0_ + (j + 0.5) * C;
      const b2 = ((x - x1) * (y3 - y1) - (y - y1) * (x3 - x1)) / ar, b3 = ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / ar;
      if (b2 < -1e-4 || b3 < -1e-4 || b2 + b3 > 1.0001) continue;
      put(j * NX + i, z1 + (z2 - z1) * b2 + (z3 - z1) * b3);
    }
  };
  for (let k = 0; k < n; k++) {
    const o = k * 13, N = nrm(o);
    if (Math.abs(N[2]) > 0.02) raster(t[o], t[o + 1], t[o + 3], t[o + 4], t[o + 6], t[o + 7], t[o + 2], t[o + 5], t[o + 8], U0, Y0, NU, NY, SIDE, (q, w) => { next.push(head[q]); hw.push(w); ht.push(k); head[q] = hw.length - 1; });
    if (Math.abs(N[1]) > 0.6) raster(t[o], t[o + 2], t[o + 3], t[o + 5], t[o + 6], t[o + 8], t[o + 1], t[o + 4], t[o + 7], PU, PW, NPU, NPW, MID, (q, y) => { pn.push(ph[q]); py.push(y); ph[q] = py.length - 1; });
  }
  const mesh = (k) => meshes[t[k * 13 + 9]], kind = (k) => mesh(k).kind, rgb = (k) => t[k * 13 + 10];
  const iu = (u) => Math.floor((u - U0) / C), jy = (y) => Math.floor((y - Y0) / C), yOf = (j) => Y0 + (j + 0.5) * C;
  // the first surface a look from w = from meets in cell (i, j), or null
  const first = (i, j, from = FAR) => { let b = -1, bw = -1e9; for (let q = head[j * NU + i]; q >= 0; q = next[q]) if (hw[q] <= from && hw[q] > bw) { bw = hw[q]; b = q; } return b < 0 ? null : b; };
  const alike = (p, q) => { if (kind(p) !== kind(q)) return false; const A = rgb(p), B = rgb(q); return Math.abs((A >> 16) - (B >> 16)) < 16 && Math.abs((A >> 8 & 255) - (B >> 8 & 255)) < 16 && Math.abs((A & 255) - (B & 255)) < 16; };
  const same = (a, b, dw = 0.03) => Math.abs(hw[a] - hw[b]) <= dw && alike(ht[a], ht[b]);   // the same stuff in the same plane
  const what = (k) => { const m = mesh(k); return m.name.replace(/^landmark:/, '').slice(0, 40) + ' ' + (['brick', 'stone', 'smooth', 'siding', 'glass', 'metal', 'tiles', 'rock'][m.kind] || '') + ' #' + rgb(k).toString(16).padStart(6, '0'); };
  const out = { D: 0, f: 0, wall: 0, glass: 0, faults: [] };
  const bad = (code, text, k, share) => out.faults.push({ code, text: k === undefined ? text : text.replace('*', what(k)), src: k === undefined ? -1 : t[k * 13 + 11], share });
  // ---------------------------------------------------------------- walk up to it
  const STEP = 0.4, lane = (u) => {
    let h = 0; const f = new Float32Array(NPW), i = Math.floor((u - PU) / C);
    for (let j = NPW - 1; j >= 0; j--) { let m = 0; for (let q = ph[j * NPU + i]; q >= 0; q = pn[q]) { const y = py[q]; if (y <= h + STEP && y > m) m = y; } f[j] = h = m; }
    return f;
  };
  const lanes = [lane(-0.3), lane(0), lane(0.3)], floor = new Float32Array(NPW);
  for (let j = 0; j < NPW; j++) floor[j] = [lanes[0][j], lanes[1][j], lanes[2][j]].sort((a, b) => a - b)[1];
  const fl = (w) => floor[Math.max(0, Math.min(NPW - 1, Math.floor((w - PW) / C)))];
  // ---------------------------------------------------------------- the plane of the door: where most looks stop
  const I0 = iu(-0.45), I1 = iu(0.45 - 1e-6), zone = (f, fn) => { for (let j = jy(f + 0.15); j <= jy(f + 1.95); j++) for (let i = I0; i <= I1; i++) fn(i, j, first(i, j)); };
  let D = 0;
  if (!d.own) for (let it = 0; it < 3; it++) { const ws = []; let tot = 0; zone(fl(D + 0.2), (i, j, q) => { tot++; if (q !== null) ws.push(hw[q]); }); ws.sort((a, b) => b - a); if (!ws.length) { D = -9; break; } D = ws[Math.min(ws.length - 1, Math.floor(tot * 0.6))]; }
  out.D = +D.toFixed(2); out.f = +fl(D + 0.2).toFixed(2);
  if (D < -3) {                               // doors at the back of an arcade or a loggia, or nothing at all?
    let g = 0, m = 0; if (D > -8) zone(fl(PW), (i, j, q) => { m++; if (q !== null && kind(ht[q]) === 4 && Math.abs(hw[q] - D) < 0.6) g++; });
    if (g < m * 0.3 || !m) bad('b', 'nothing there: you look through to what is behind');
    return out;
  }
  const f = fl(D + 0.2);
  // ---------------------------------------------------------------- a: things standing in front of it (not the house across a passage)
  const near = d.kind === 'shop' ? 0.6 : 0.2;
  {
    const by = new Map(); let tot = 0;
    zone(f, (i, j, q) => {
      tot++; if (q === null) return; const y = yOf(j), w = hw[q];
      if (w < D + near || y < fl(w) + 0.25 || y > fl(w) + 1.95) return;
      const key = what(ht[q]) + '|' + Math.round(w / 0.5); let e = by.get(key); if (!e) by.set(key, e = { n: 0, j0: 1e9, j1: -1, w, q }); e.n++; e.j0 = Math.min(e.j0, j); e.j1 = Math.max(e.j1, j);
    });
    for (const e of by.values()) if (e.n / tot > 0.04 && !(e.n / tot > 0.35 && e.w - D > 3.4)) bad('a', `* stands ${(e.w - D).toFixed(1)} m in front of it (${Math.round(e.n / tot * 100)}% of the opening, ${(Y0 + e.j0 * C).toFixed(1)} to ${(Y0 + (e.j1 + 1) * C).toFixed(1)} m up)`, ht[e.q], +(e.n / tot).toFixed(2));
    for (const [u, w, h, k] of d.trees || []) if (Math.abs(u) < 0.45 && w > D + 0.3 && w < D + 5) bad('a', `a ${k === 3 ? 'shrub' : 'tree'} (${h} m) stands ${(w - D).toFixed(1)} m in front of it`);
    // a trunk or a post the triangles leave out: from the walls people bump into
    for (const c of d.cols || []) { const us = c.r.map(p => p[0]), ws = c.r.map(p => p[1]), a = Math.min(...us), b = Math.max(...us), g = Math.min(...ws), h = Math.max(...ws); if (c.n >= 8 && b - a < 1.3 && h - g < 1.3 && a < 0.4 && b > -0.4 && g > D + 0.4 && g < D + 5) bad('a', `a post or a trunk stands ${(g - D).toFixed(1)} m in front of it`); }
  }
  // a shop's door on a hand-built wall (its prompt takes the whole frontage): is there any glass or door leaf from the
  // knee up, or does one wall run along all of it?
  if (d.kind === 'shop') {
    const H = Math.min(3.5, d.half || 1.3), R = [], n = new Map(); let gen = 0;
    for (let i = iu(-H); i <= iu(H - 1e-6); i++) { const q = first(i, jy(f + 0.7), D + 0.6); const k = q === null ? '' : what(ht[q]); if (/buildings/.test(k)) gen++; R.push(q !== null && kind(ht[q]) !== 4 ? k : ''); }
    for (const k of R) if (k) n.set(k, (n.get(k) || 0) + 1);
    const wall = [...n].sort((x, y) => y[1] - x[1])[0]; let run = 0, best = 0;
    for (const k of R) { run = wall && k === wall[0] ? 0 : run + 1; best = Math.max(best, run); }
    let turns = 0; for (let i = 1; i < R.length; i++) if (!R[i] !== !R[i - 1] || R[i] !== R[i - 1]) turns++;      // (six and more: the mullions of a shop window whose panes are painted)
    if (wall && !gen && turns < 6 && best * C < 0.7) bad('b', `no door drawn: ${wall[0]} runs along the whole front`);
  }
  if (bare) return out;                      // (drawn by the wall's shader, or a shop window: nothing more to see in triangles)
  // ---------------------------------------------------------------- row by row: does the wall (or a band on it) run on across the door?
  const lim = D + near, rows = [];
  const side = (a, b, j) => { const r = []; for (let i = iu(a); i <= iu(b - 1e-6); i++) r.push(first(i, j, lim)); return r; };
  for (let j = jy(f + 0.1); j <= jy(f + 2.0); j++) {
    const L = side(-2.6, -1.3, j), R = side(1.3, 2.6, j); let run = 0, gl = 0, tot = 0, q0 = null;
    for (let i = I0; i <= I1; i++) {
      const q = first(i, j, lim); tot++; if (q === null) continue;
      if (kind(ht[q]) === 4) { gl++; continue; }
      const on = (S) => { let c = 0; for (const s of S) if (s !== null && same(q, s)) c++; return c >= S.length * 0.4; };
      if (on(L) || on(R)) { run++; q0 = q; }
    }
    rows.push({ y: yOf(j), run: run / tot, gl: gl / tot, q: q0 });
  }
  const hit = rows.map(r => r.run >= 0.6), all = hit.filter(Boolean).length / rows.length, wallAt = () => ht[rows.find(r => r.q !== null && r.run >= 0.6).q];
  out.wall = +all.toFixed(2); out.glass = +(rows.reduce((s, r) => s + r.gl, 0) / rows.length).toFixed(2);
  if (all > 0.75) { bad('b', 'no door: the wall runs on (*)', wallAt()); return out; }
  let shut = false;
  for (let a = 0; a < rows.length; a++) if (hit[a]) {
    let b = a; while (b + 1 < rows.length && hit[b + 1]) b++;
    const h = (b - a + 1) * C, k = ht[rows[a].q];
    if (a === 0) { if (h >= 0.2) { shut = true; bad(h > 0.5 ? 'b' : 'c', `* closes the foot of the opening, ${h.toFixed(2)} m high`, k); } }
    else if (b === rows.length - 1 && rows[a].y - f > 1.75) { /* the head of a door */ }
    else bad('a', `* runs across it at ${(rows[a].y - f).toFixed(2)} m (${h.toFixed(2)} m high)`, k);
    a = b;
  }
  // ---------------------------------------------------------------- a member right across, past the jambs: a sill or a rail, no door leaf's
  if (!shut) for (let j = jy(f + 0.22); j <= jy(f + 1.75); j++) {   // (lower down it is a threshold or a leaf's foot rail)
    let q0 = null, c = 0, m = 0; for (let i = iu(-1.7); i <= iu(1.7 - 1e-6); i++) { const q = first(i, j, lim); m++; if (q === null || kind(ht[q]) === 4) continue; if (q0 === null) q0 = q; if (same(q, q0)) c++; }
    if (c / m > 0.92 && rows.some(r => r.gl > 0.5)) { bad('a', `* runs across the glass at ${(yOf(j) - f).toFixed(2)} m, from ${'jamb to jamb and on'}`, ht[q0]); break; }
  }
  // ---------------------------------------------------------------- a shelf across it, seen only from above: the underside or the top of a wall cut at the door
  if (!shut) {
    const i0 = Math.floor((-0.6 - PU) / C), i1 = Math.floor((0.6 - PU) / C) - 1; let best = null;
    for (let j = Math.floor((D + 0.04 - PW) / C); j <= Math.floor((D + 1.4 - PW) / C); j++) {
      const at = new Map(); for (let i = i0; i <= i1; i++) { const seen = new Set(); for (let q = ph[j * NPU + i]; q >= 0; q = pn[q]) { const y = py[q]; if (y > f + 0.45 && y < f + 1.7) seen.add(Math.round(y * 25)); } for (const k of seen) at.set(k, (at.get(k) || 0) + 1); }
      for (const [k, c] of at) if (c >= (i1 - i0 + 1) * 0.92 && (!best || j > best.j)) best = { j, y: k / 25 };
    }
    if (best && !out.faults.length) bad('a', `a level edge runs across the opening ${(best.y - f).toFixed(2)} m up, ${(PW + best.j * C - D).toFixed(1)} m in front of it`);
  }
  // ---------------------------------------------------------------- how much of the door is left above its step
  { let top = null; for (let j = jy(f + 1.0); j <= jy(f + 2.4); j++) { let c = 0; for (let i = I0; i <= I1; i++) { const q = first(i, j, D + 0.6); if (q === null || hw[q] < D - 0.12 || hw[q] > D + 0.035) c++; } if (c > (I1 - I0 + 1) * 0.6) { top = yOf(j) - f; break; } } out.top = top; if (top !== null && top < 1.85 && top > 1.0) bad('c', `the door is only ${top.toFixed(2)} m high above its step`); }
  // ---------------------------------------------------------------- d and e, from the triangles themselves
  let handle = false, leaves = 0, op = 0;
  for (let k = 0; k < n; k++) {
    const o = k * 13, u0 = Math.min(t[o], t[o + 3], t[o + 6]), u1 = Math.max(t[o], t[o + 3], t[o + 6]), y0 = Math.min(t[o + 1], t[o + 4], t[o + 7]) - f, y1 = Math.max(t[o + 1], t[o + 4], t[o + 7]) - f, w0 = Math.min(t[o + 2], t[o + 5], t[o + 8]), w1 = Math.max(t[o + 2], t[o + 5], t[o + 8]);
    if (u0 > -1.3 && u1 < 1.3 && w1 > D + 0.004 && w1 < D + 0.4 && w0 > D - 0.05 && kind(k) !== 4) {
      if (y0 > 0.5 && y1 < 1.75 && y1 - y0 < 1.1 && y1 - y0 + u1 - u0 > 0.08) handle = true;                                     // a pull, a push bar, a knob
      if (y0 < 0.35 && y1 > 1.75 && y1 < 2.7 && u1 - u0 < 0.25 && u1 - u0 > 0.02) leaves++;                                                   // a stile or a frame that stops at door height
    }
    if (y1 - y0 > 1.7 && y1 < 2.75 && y0 < 0.4 && u1 - u0 < 0.12 && w1 - w0 > 0.5 && w1 - w0 < 1.3 && w0 < D + 0.2 && Math.max(Math.abs(u0), Math.abs(u1)) < 1.7) op++;
  }
  out.handle = handle; out.leaves = leaves;
  if (out.glass > 0.9 && !handle && leaves < 2) bad('e', 'a bare pane of glass: no leaf, no frame, no handle');
  if (op >= 4 && (all > 0.4 || (out.glass > 0.9 && !handle && leaves < 2))) bad('d', 'open leaves on both sides of a closed wall');
  return out;
};
