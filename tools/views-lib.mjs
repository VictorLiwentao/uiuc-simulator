// What the title's camera shows at each of its stops (src/landmarks/views.js): which landmark modules can be seen from
// the stop's path, so the game builds those before the title and the rest of the surroundings right after it, out of
// sight. tools/title-views.mjs writes the table and checks it.
//
// Every module is drawn in a flat colour of its own from points along the path, and its pixels are counted: walls and
// roofs hide what is behind them, trees and glass do not (so a module is seen rather too often than not often enough).
// The trees a module plants count as part of it. measureViews runs in the page, with every module built (game.landmarks
// .buildAll()) and the page opened with ?areas&keepcpu; `blocks` is what holdBlocks() returned before that.

// the plain blocks standing for modules not built yet (streaming.js drops each once its module is built): keep them
export function holdBlocks() { window.__blocks = [...window.game.buildings.standIns].map(([k, m]) => ({ names: k.split(' | '), m })); return window.__blocks.length; }

// opt: { H (picture height), samples (points along a stop's path), min (pixels of a 1000-pixel-high picture that count
// as seen), only (names of stops) }. Returns { modules: [names], stops: [{ name, at: [x, z, r, h, y, a0], sees: [[i, a]] }] }:
// a: how wide the window must be for its height before module i can be seen, two decimals.
export function measureViews(opt = {}) {
  const H = opt.H || 600, WIDE = 2.4, W = Math.round(H * WIDE), N = opt.samples || 21, MIN = (opt.min || 25) * (H / 1000) ** 2;
  const g = window.game, T = g.THREE, R = g.renderer, L = g.landmarks, scene = g.scene;
  const cam = new T.PerspectiveCamera(50, W / H, 0.25, 12000);
  const list = L.list.slice().sort((a, b) => a.i - b.i), modules = list.map(l => l.meta.name), idOf = new Map(modules.map((n, i) => [n, i + 1]));
  const rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), LS = T.LinearSRGBColorSpace;
  const mats = new Map(), mat = (id, side, kind) => {
    const k = id * 16 + side * 4 + kind; let m = mats.get(k);
    if (!m) { const color = new T.Color().setRGB((id & 255) / 255, (id >> 8) / 255, 0, LS), o = { color, fog: false, toneMapped: false }; mats.set(k, m = kind ? new T.LineBasicMaterial(o) : new T.MeshBasicMaterial({ ...o, side })); }
    return m;
  };
  // what is drawn: solid things in one pass; glass, cut-outs and wires on top in a second one
  const solid = [], thin = [], keep = [], hide = (o) => { keep.push([o, o.material, o.visible]); o.visible = false; };
  const paint = (o, id) => {
    if (o.isPoints || o.isSprite) hide(o);
    else if (o.isMesh || o.isLine) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material; keep.push([o, o.material, o.visible]);
      (o.isLine || m.transparent || m.alphaTest > 0 || m.alphaToCoverage ? thin : solid).push(o); o.material = mat(id, m.side, o.isLine ? 1 : 0);
    }
    for (const c of o.children) paint(c, id);
  };
  for (const c of L.cull) { keep.push([c.m, c.m.material, c.m.visible]); c.m.visible = true; }   // (hidden far from the camera of the moment)
  const root = new Map(list.map(l => [l.object, idOf.get(l.meta.name)]));
  for (const o of scene.children) {
    if (o.isLight || !o.visible) continue;
    if (/^(ground|areas|roads|buildings|standins)/.test(o.name)) paint(o, 0);
    else if (root.has(o)) paint(o, root.get(o));
    else hide(o);   // (sky, trees, people, street furniture)
  }
  // the trees each module plants, as solid crowns
  const crown = new T.SphereGeometry(1, 8, 6), M = new T.Matrix4(), added = [];
  for (const l of list) {
    const ts = (l.planted || []).filter(t => t[4] > 0); if (!ts.length) continue;
    const m = new T.InstancedMesh(crown, mat(idOf.get(l.meta.name), T.FrontSide, 0), ts.length);
    ts.forEach(([x, z, shrub, y, h], i) => m.setMatrixAt(i, M.makeScale(h * (shrub ? 0.6 : 0.33), h * (shrub ? 0.5 : 0.36), h * (shrub ? 0.6 : 0.33)).setPosition(x, y + h * (shrub ? 0.5 : 0.62), z)));
    m.frustumCulled = false; scene.add(m); added.push(m); l.__crowns = m;
  }
  // the plain blocks, each in its modules' colour
  const blocks = (window.__blocks || []).filter(b => b.names.some(n => idOf.has(n))), bg = new T.Group(); scene.add(bg); added.push(bg);
  for (const b of blocks) { const m = new T.Mesh(b.m.geometry, mat(idOf.get(b.names.find(n => idOf.has(n))), T.DoubleSide, 0)); m.visible = false; bg.add(m); b.o = m; }
  const fogWas = scene.fog; scene.fog = null; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
  const clear = R.getClearColor(new T.Color()), alpha = R.getClearAlpha(), ref = g.terrain.ref;
  const place = (f, u) => {
    const a = (f.a0 ?? 0) + u * 0.9;
    cam.position.set(f.x + Math.sin(a) * f.r, f.h, f.z + Math.cos(a) * f.r); cam.lookAt(f.x, f.y ?? 8, f.z);
    g.terrain.update(cam.position.x, cam.position.z);
    if (g.terrain.k) { const w = g.terrain.warp(cam.position.x, cam.position.z) + 0.45; if (cam.position.y < w) cam.position.y = w; }
    cam.updateMatrixWorld();
  };
  // one picture: for each id with at least MIN pixels, the narrowest window (width / height) that shows that many
  const half = W >> 1, look = (into, onlyThin) => {
    const thinIds = new Set(); if (onlyThin) for (const o of thin) { const c = o.material.color; thinIds.add(Math.round(c.r * 255) + 256 * Math.round(c.g * 255)); }
    for (const o of thin) o.layers.mask = onlyThin ? 1 : 2;
    R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null);
    const col = new Map();   // id -> pixels by distance from the middle column
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const id = px[i] + 256 * px[i + 1]; if (!id || (onlyThin && !thinIds.has(id))) continue;
      let c = col.get(id); if (!c) col.set(id, c = new Uint32Array(half + 1)); c[Math.min(half, Math.abs(x - half))]++;
    }
    for (const [id, c] of col) { let n = 0; for (let d = 0; d <= half; d++) { n += c[d]; if (n >= MIN) { const a = 2 * (d + 1) / H; if (!(into.get(id) <= a)) into.set(id, a); break; } } }
  };
  const masks = thin.map(o => o.layers.mask), stops = [];
  try {
    for (const f of L.flyover) {
      if (opt.only && !opt.only.includes(f.name)) continue;
      const seen = new Map();
      for (let k = 0; k < N; k++) { place(f, k / (N - 1)); look(seen, false); look(seen, true); }
      // as the title has it: the modules not seen stand as plain blocks, or not at all. A block that shows (it may be
      // taller than the real building) would change in view when its module is built: that module counts as seen too
      for (let again = true; again;) {
        again = false; const off = list.filter(l => !seen.has(idOf.get(l.meta.name)));
        for (const l of off) { l.object.visible = false; if (l.__crowns) l.__crowns.visible = false; }
        for (const b of blocks) b.o.visible = !b.names.some(n => seen.has(idOf.get(n)));
        const now = new Map(); for (let k = 0; k < N; k += 2) { place(f, k / (N - 1)); look(now, false); }
        for (const l of off) { l.object.visible = true; if (l.__crowns) l.__crowns.visible = true; }
        for (const b of blocks) if (b.o.visible) { b.o.visible = false; for (const n of b.names) { const id = idOf.get(n); if (id && now.has(id) && !seen.has(id)) { seen.set(id, now.get(id)); again = true; } } }
      }
      stops.push({ name: f.name, at: [f.x, f.z, f.r, f.h, f.y ?? 8, f.a0 ?? 0].map(v => +(+v).toFixed(3)), sees: [...seen].map(([id, a]) => [id - 1, Math.ceil(a * 100) / 100]).sort((a, b) => a[0] - b[0]) });
    }
  } finally {
    thin.forEach((o, i) => { o.layers.mask = masks[i]; });
    for (const m of added) m.removeFromParent();
    for (let i = keep.length - 1; i >= 0; i--) { const [o, m, v] = keep[i]; o.material = m; o.visible = v; }
    for (const m of mats.values()) m.dispose();
    scene.fog = fogWas; R.setClearColor(clear, alpha); rt.dispose(); g.terrain.ref = ref;
  }
  return { modules, stops };
}

// compare a measurement with the recorded table: a stop or module it does not have, a module in view that it calls hidden
export function compareViews(now, table, { only = null } = {}) {
  const problems = [], known = new Set(table.modules);
  for (const n of now.modules) if (!known.has(n)) problems.push(`landmark module "${n}" is not in src/landmarks/views.js, so it is built before every title`);
  for (const s of now.stops) {
    const t = table.stops.find(q => q.name === s.name);
    if (!t) { problems.push(`the title camera's stop "${s.name}" is not in src/landmarks/views.js`); continue; }
    if (t.at.some((v, i) => Math.abs(v - s.at[i]) > 0.01)) problems.push(`the title camera's stop "${s.name}" has moved`);
    const was = new Map(t.sees.map(([i, a]) => [table.modules[i], a]));
    // (a tenth of the picture's height of slack: a few pixels more or less at an edge are no reason to measure again)
    for (const [i, a] of s.sees) { const n = now.modules[i], b = was.get(n); if (b === undefined || b > a + 0.2) problems.push(`"${n}" can be seen from the title camera's stop "${s.name}" (window ${a} wide for its height), but src/landmarks/views.js has it ${b === undefined ? 'hidden' : 'only from ' + b}`); }
  }
  if (!only) for (const t of table.stops) if (!now.stops.some(s => s.name === t.name)) problems.push(`src/landmarks/views.js has a stop "${t.name}" that the title camera no longer makes`);
  if (problems.length) problems.push('(refresh the table: npm run views)');
  return problems;
}
