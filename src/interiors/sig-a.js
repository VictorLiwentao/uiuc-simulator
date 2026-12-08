// Signature pack A: restaurants, fast food and bars students know, beyond the ones in signature.js (same spec shape;
// signature.js loads SPECS from here and tries them first). Each place has its own palette, layout and props, people
// with lines about the place, and things to DO with E: order the famous dish, a timing meter (darts, pool, a cheese
// pull, a spice dare), an eating challenge (press E fast), trivia with answer pads, a reflex test, a band to sit in with.
// No logos: names are plain lettering, art is generic and original.
// Local frame as in shop.js: door at x = 0 on the street wall (z = 0), +z into the shop, +x to the left as you walk in.
// A wall picture faces the room with ry = PI/2 on the x0 wall, -PI/2 on the x1 wall, PI on the back wall.
import * as THREE from 'three';

const G = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const srand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); };
const STAFF = (top = 4, bottom = 1) => ({ top, bottom, style: 1, hairStyle: 3, backpack: false });
const snd = (g, k, ...a) => { try { const A = g.acts && g.acts.audio; if (A && typeof A[k] === 'function') A[k](...a); } catch { /* silent */ } };
const toast = (g, a, b, ms = 4400) => g.hud.toast(a, b, ms);
const give = (g, n, why, quiet) => { try { if (g.fun && g.fun.award && n > 0) g.fun.award(n, why, quiet ? { quiet: true } : {}); } catch { /* no points system */ } };
// a one-off reward behind a flag (remembered across reloads); a small one for doing it again
function reward(g, I, flag, first, why, again = 0) {
  if (!I.flags[flag]) { I.setFlag(flag, 1); give(g, first, why); snd(g, 'success'); return true; }
  if (again > 0) give(g, again, why, true);
  return false;
}
const once = (ik, fn) => { let done = false; ik.onUpdate((dt, t, g) => { if (!done) { done = true; fn(g, g.interiors); } }); };

function neon(ik, str, x, y, z, ry, color, w, h, o = {}) { return ik.text(str, x, y, z, { w, h, ry, bg: null, fg: color, glow: o.glow ?? 3, weight: o.weight || 800, font: o.font, lines: o.lines }); }
// a framed picture or panel flat on a wall
function pic(ik, x, y, z, ry, w, h, o = {}) {
  const side = Math.abs(Math.sin(ry)) > 0.5, f = o.frame ?? 0.04, t = 0.02;
  if (f > 0) {
    if (side) ik.box('wood', x - t, y - h / 2 - f, z - w / 2 - f, x + t, y + h / 2 + f, z + w / 2 + f, { color: o.frameC || '#1c1a18' });
    else ik.box('wood', x - w / 2 - f, y - h / 2 - f, z - t, x + w / 2 + f, y + h / 2 + f, z + t, { color: o.frameC || '#1c1a18' });
  }
  return ik.text(o.str || '', x + Math.sin(ry) * 0.026, y, z + Math.cos(ry) * 0.026, { w, h, ry, bg: o.bg ?? '#f4ead8', fg: o.fg, lines: o.lines, size: o.size, draw: o.draw, glow: o.glow, px: o.px, font: o.font, weight: o.weight, align: o.align });
}
const sign = (ik, str, x, y, z, ry, w, h, bg, fg, o = {}) => pic(ik, x, y, z, ry, w, h, { frame: 0, bg, fg, str, weight: 800, ...o });
const flat = (me, y, rz = 0) => { me.rotation.set(-Math.PI / 2, 0, rz); me.position.y = y; return me; };
function tv(ik, x, y, z, ry, w, kind = 'scores', seed = 0) {
  const h = w * 0.5625, side = Math.abs(Math.sin(ry)) > 0.5;
  if (side) ik.box('matte', x - 0.03, y - h / 2 - 0.03, z - w / 2 - 0.03, x + 0.03, y + h / 2 + 0.03, z + w / 2 + 0.03, { color: '#111' });
  else ik.box('matte', x - w / 2 - 0.03, y - h / 2 - 0.03, z - 0.03, x + w / 2 + 0.03, y + h / 2 + 0.03, z + 0.03, { color: '#111' });
  ik.screen(kind, x + Math.sin(ry) * 0.035, y, z + Math.cos(ry) * 0.035, w, h, { ry, seed });
}

// ---------------------------------------------------------------------------------------------- props (merged)
function pint(ik, x, y, z, beer = '#c47a1c') {
  ik.cyl('glass', x, y, z, 0.04, 0.032, 0.15, { seg: 12 });
  ik.cyl('matte', x, y + 0.005, z, 0.036, 0.03, 0.12, { color: beer, seg: 10 });
  ik.cyl('matte', x, y + 0.125, z, 0.037, 0.036, 0.02, { color: '#f4ead8', seg: 10 });
}
function cup(ik, x, y, z, c = '#c8102e', h = 0.16) { ik.cyl('plastic', x, y, z, 0.045, 0.037, h, { color: c, seg: 10 }); ik.cyl('plastic', x, y + h, z, 0.047, 0.047, 0.012, { color: '#f4f1ea', seg: 10 }); }
function bowl(ik, x, y, z, soup = '#c9873a', o = {}) {
  const R = o.r || 0.11;
  ik.cyl('matte', x, y, z, R, R * 0.55, 0.075, { color: o.c || '#1c1c1f', seg: 14 });
  ik.cyl('matte', x, y + 0.064, z, R * 0.92, R * 0.92, 0.012, { color: soup, seg: 14 });
  for (const [dx, dz, c] of o.top || []) ik.cyl('matte', x + dx * R, y + 0.074, z + dz * R, R * 0.3, R * 0.3, 0.01, { color: c, seg: 8 });
}
function plate(ik, x, y, z, c1, c2, o = {}) {
  ik.cyl('matte', x, y, z, o.r || 0.13, (o.r || 0.13) - 0.01, 0.014, { color: o.plate || '#f4f1ea', seg: 16 });
  const g = new THREE.SphereGeometry(0.07, 10, 6); g.scale(1.25, 0.45, 1); ik.geo('matte', g, x, y + 0.03, z, { color: c1 });
  if (c2) ik.geo('matte', new THREE.SphereGeometry(0.035, 8, 5), x + 0.05, y + 0.035, z + 0.03, { color: c2 });
}
function basket(ik, x, y, z, r, c = '#c98f35', tray = '#c8102e') {
  ik.boxC('plastic', x, y, z, 0.26, 0.045, 0.18, { color: tray }); ik.boxC('matte', x, y + 0.045, z, 0.24, 0.004, 0.16, { color: '#f4f1ea' });
  for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(0.035, 7, 5); g.scale(1.3, 0.8, 1); ik.geo('matte', g, x - 0.08 + (i % 3) * 0.07 + (r() - 0.5) * 0.02, y + 0.07 + (i > 2 ? 0.03 : 0), z + (r() - 0.5) * 0.08, { color: c, ry: r() * 3 }); }
}
// a back bar on the x1 wall: lit shelves of bottles, a mirror
function backBar(ik, x1, za, zb, r, glowC = '#ffb46a') {
  ik.box('wood', x1 - 0.45, 0, za, x1 - 0.05, 0.95, zb, { color: '#2b1b12', collide: true });
  for (let k = 0; k < 3; k++) {
    const y = 1.25 + k * 0.42;
    ik.box('glow', x1 - 0.42, y - 0.02, za + 0.1, x1 - 0.1, y, zb - 0.1, { color: G(glowC, 1.5) });
    for (let z = za + 0.2; z < zb - 0.15; z += 0.12 + r() * 0.06) {
      const hb = 0.18 + r() * 0.08, c = ['#6a3d12', '#2f6b34', '#b9d6dc', '#7a1c12', '#c9a04a', '#3a2a1a'][Math.floor(r() * 6)];
      ik.cyl('plastic', x1 - 0.26, y, z, 0.036, 0.036, hb, { color: c, seg: 7 });
      ik.cyl('plastic', x1 - 0.26, y + hb, z, 0.012, 0.036, 0.1, { color: c, seg: 6 });
    }
    ik.box('chrome', x1 - 0.06, y - 0.02, za + 0.1, x1 - 0.04, y + 0.4, zb - 0.1, { color: '#8a8f94' });
  }
}
function taps(ik, x, y, z, n, r) {
  ik.boxC('chrome', x, y, z, 0.1, 0.32, n * 0.12 + 0.1, { color: '#c9c9c9' });
  for (let i = 0; i < n; i++) {
    const zz = z - n * 0.06 + 0.06 + i * 0.12;
    ik.tube('chrome', [x, y + 0.26, zz], [x - 0.07, y + 0.26, zz], 0.008, 6);
    ik.cyl('plastic', x - 0.04, y + 0.31, zz, 0.016, 0.022, 0.17 + (i % 3) * 0.02, { color: ['#1c1c1f', '#2f6b34', '#ff5f05', '#f4ead8', '#7a1f2b', '#c9a04a', '#13294b'][Math.floor(r() * 7)], seg: 8 });
  }
}
// a cook line on the x1 wall (diners, ramen bars): steel bench, a flat-top, stock pots, a hood; returns the pots
function cookLine(ik, x1, za, zb, r, o = {}) {
  ik.box('steel', x1 - 0.75, 0, za, x1 - 0.05, 0.92, zb, { color: '#a7acb1', collide: true });
  ik.box('matte', x1 - 0.7, 0.92, za + 0.3, x1 - 0.12, 0.94, za + 0.3 + Math.min(1.8, (zb - za) * 0.4), { color: '#26272b' });
  ik.box('steel', x1 - 0.9, 2.1, za, x1 - 0.02, 2.5, zb, { color: '#8e9398' });
  ik.box('glow', x1 - 0.8, 2.09, za + 0.2, x1 - 0.2, 2.1, zb - 0.2, { color: G(o.heat || '#ffb070', 1.2) });
  ik.box('tile', x1 - 0.04, 0.92, za, x1 - 0.02, 2.1, zb, { color: o.tileC || '#f4f1ea' });
  const pots = [];
  for (let z = za + 2.6; z < zb - 0.4; z += 0.75) { ik.cyl('steel', x1 - 0.4, 0.92, z, 0.2, 0.2, 0.3, { color: '#c8ccd0', seg: 14 }); ik.cyl('matte', x1 - 0.4, 1.2, z, 0.18, 0.18, 0.015, { color: o.potC || '#d8b98a', seg: 12 }); pots.push([x1 - 0.4, 1.3, z]); }
  return pots;
}

// ---------------------------------------------------------------------------------------------- moving parts
// a mesh of its own (not merged), for things that move, appear or change colour
function dyn(ik, geo, color, x, y, z, o = {}) {
  const m = o.glow ? new THREE.MeshBasicMaterial({ color: G(color, o.glow) }) : new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0 });
  if (o.clear) { m.transparent = true; m.opacity = o.clear; m.depthWrite = false; m.side = THREE.DoubleSide; }
  const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); (o.parent || ik.root).add(me); if (o.hide) me.visible = false; return me;
}
// a dish that appears when you order: parts are ['c', r0, r1, h, color, dx, dy, dz] | ['b', w, h, d, color, dx, dy, dz] | ['s', r, color, dx, dy, dz, sy]
function dish(ik, x, y, z, parts) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.visible = false; ik.root.add(grp);
  for (const p of parts) {
    if (p[0] === 'c') dyn(ik, new THREE.CylinderGeometry(p[1], p[2], p[3], 14), p[4], p[5] || 0, (p[6] || 0) + p[3] / 2, p[7] || 0, { parent: grp });
    else if (p[0] === 'b') dyn(ik, new THREE.BoxGeometry(p[1], p[2], p[3]), p[4], p[5] || 0, (p[6] || 0) + p[2] / 2, p[7] || 0, { parent: grp });
    else { const me = dyn(ik, new THREE.SphereGeometry(p[1], 10, 7), p[2], p[3] || 0, p[4] || 0, p[5] || 0, { parent: grp }); me.scale.y = p[6] || 1; }
  }
  return grp;
}
// little timed animations: go(seconds, k => ..., done)
function anim(ik) {
  const A = [];
  ik.onUpdate((dt) => { for (let i = A.length - 1; i >= 0; i--) { const a = A[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { A.splice(i, 1); if (a.done) a.done(); } } });
  return (d, f, done) => { A.push({ t: 0, d, f, done }); };
}
// a sign you can rewrite: set([line, line...])
function board(ik, x, y, z, ry, w, h, o = {}) {
  const px = o.px || 200, cv = document.createElement('canvas'); cv.width = Math.min(1024, Math.round(px * w / h)); cv.height = px;
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: G('#ffffff', o.k ?? 1.2) }));
  me.position.set(x, y, z); me.rotation.y = ry; me.name = 'board'; ik.root.add(me);
  const set = (lines, c = {}) => {
    const W = cv.width, H = cv.height; g.fillStyle = c.bg || o.bg || '#12151a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = o.edge || '#3a3f47'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.textBaseline = 'middle'; const al = c.align || o.align || 'center'; g.textAlign = al;
    lines.forEach((ln, i) => {
      let fs = H / lines.length * (i === 0 ? 0.6 : 0.52); const f = (s) => `${i === 0 ? 800 : 600} ${s}px system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif`;
      g.font = f(fs); while (g.measureText(ln).width > W * 0.9 && fs > 8) { fs *= 0.93; g.font = f(fs); }
      g.fillStyle = i === 0 ? (c.fg || o.fg || '#ffd27a') : (o.fg2 || '#f1efe9');
      g.fillText(ln, al === 'left' ? W * 0.05 : W / 2, H * (i + 0.5) / lines.length);
    });
    tex.needsUpdate = true;
  };
  set(o.lines || ['']);
  return { me, set };
}
// steam: a few soft puffs rising over hot pots
function steam(ik, pts) {
  if (!pts.length) return;
  const geo = new THREE.SphereGeometry(0.05, 12, 9), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false });
  const ps = pts.map(([x, y, z], i) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); ik.root.add(m); return { m, x, y, z, ph: i * 0.37 }; });
  ik.onUpdate((dt, t) => { for (const p of ps) { const k = (t * 0.4 + p.ph) % 1; p.m.position.set(p.x + Math.sin(k * 6 + p.ph * 9) * 0.03, p.y + k * 0.5, p.z); p.m.scale.setScalar(0.6 + k * 1.3); p.m.visible = k < 0.9; } });
}
// a vertical rotisserie that turns
function spit(ik, x, y, z, color, o = {}) {
  ik.cyl('chrome', x, y, z, 0.012, 0.012, 0.98, { seg: 6 }); ik.cyl('steel', x, y, z, 0.21, 0.23, 0.03, { seg: 14 });
  const g = new THREE.CylinderGeometry(0.1, 0.17, 0.6, 9, 5), P = g.attributes.position, R = srand(Math.round(x * 91 + z * 17) + 7);
  for (let i = 0; i < P.count; i++) { const k = 0.9 + R() * 0.2; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  g.computeVertexNormals();
  const me = dyn(ik, g, color, x, y + 0.36, z, { rough: 0.8 });
  if (o.cap) dyn(ik, new THREE.SphereGeometry(0.07, 8, 6), o.cap, 0, 0.36, 0, { parent: me });
  ik.onUpdate((dt) => { me.rotation.y += dt * 0.9; });
  return me;
}

// ---------------------------------------------------------------------------------------------- things to do
// A timing meter: a panel with a green sweet spot and a needle that sweeps. E starts it, E again stops it.
// o: { x, y, z, ry (the panel), w, title, zone, speed | (I) => speed, stop (label while running), can(g, I), onResult(grade 0..2, u, g, I) }
function meter(ik, id, sx, sz, label, o) {
  const w = o.w || 1.2, zone = o.zone ?? 0.2;
  const grp = new THREE.Group(); grp.position.set(o.x, o.y, o.z); grp.rotation.y = o.ry || 0; ik.root.add(grp);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#16181c'; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#f4ead8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 24; g.font = `800 ${fs}px system-ui, sans-serif`; while (g.measureText(o.title).width > 240 && fs > 9) { fs -= 1; g.font = `800 ${fs}px system-ui, sans-serif`; }
  g.fillText(o.title, 128, 22);
  g.fillStyle = '#a3261e'; g.fillRect(10, 44, 236, 40);
  g.fillStyle = '#e8b530'; g.fillRect(128 - 118 * zone * 2.6, 44, 236 * zone * 2.6, 40);
  g.fillStyle = '#35b862'; g.fillRect(128 - 118 * zone, 44, 236 * zone, 40);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const pw = w * 256 / 236, pH = pw * 96 / 256;
  const back = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.06, pH + 0.06, 0.04), new THREE.MeshStandardMaterial({ color: '#0e0f11', roughness: 0.6 })); back.position.z = -0.022;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(pw, pH), new THREE.MeshBasicMaterial({ map: tex, color: G('#ffffff', 1.15) }));
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.03, pH * 0.5, 0.02), new THREE.MeshBasicMaterial({ color: G('#ffffff', 2.4) })); needle.position.set(-w / 2, -pH * 0.167, 0.014);
  grp.add(back, panel, needle);
  let run = false, p = 0, tt = 0, sp = null, spd = 2.2;
  ik.onUpdate((dt, t, game) => {
    if (!run) return;
    tt += dt; p += dt * spd; needle.position.x = -Math.cos(p) * w / 2;
    if (tt > 12) { run = false; if (sp) sp.label = label; needle.position.x = -w / 2; toast(game, o.title, 'The moment passes. Press E to try again.', 2400); }
  });
  ik.spot(id, sx, sz, label, (game, s, I) => {
    sp = s;
    if (!run) { if (o.can && !o.can(game, I)) return; run = true; p = 0; tt = 0; spd = typeof o.speed === 'function' ? o.speed(I) : (o.speed || 2.2); s.label = o.stop || 'Stop the meter'; snd(game, 'tick'); return; }
    run = false; s.label = label;
    const u = needle.position.x / (w / 2), a = Math.abs(u), grade = a <= zone ? 2 : a <= zone * 2.6 ? 1 : 0;
    snd(game, grade === 2 ? 'success' : grade === 1 ? 'blip' : 'thud');
    o.onResult(grade, u, game, I);
  }, { r: o.r ?? 1.5 });
  return grp;
}
// An eating (or chugging, or mixing) challenge: E starts it, then press E n times before the clock runs out.
// o: { n, secs, title, go (label while running), board, onStart(g, I), onBite(k, g), onEnd(win, secs, g, I) }
function mash(ik, id, sx, sz, label, o) {
  let run = false, n = 0, t = 0, sp = null, shown = -1;
  const show = () => { if (o.board) o.board.set([o.title, `${n} / ${o.n}`, `${Math.max(0, t).toFixed(0)} s left`]); };
  ik.onUpdate((dt, _t, g) => {
    if (!run) return;
    t -= dt; const k = Math.ceil(t); if (k !== shown) { shown = k; show(); }
    if (t <= 0) { run = false; if (sp) sp.label = label; snd(g, 'thud'); o.onEnd(false, o.secs, g, g.interiors); }
  });
  ik.spot(id, sx, sz, label, (g, s, I) => {
    sp = s;
    if (!run) { run = true; n = 0; t = o.secs; shown = -1; s.label = o.go || 'Bite!'; if (o.onStart) o.onStart(g, I); show(); snd(g, 'tick'); return; }
    n++; snd(g, 'crunch'); if (o.onBite) o.onBite(n, g); show();
    if (n >= o.n) { run = false; s.label = label; o.onEnd(true, o.secs - t, g, I); }
  }, { r: o.r ?? 1.5 });
}
// A spice dare in levels, on a meter that gets faster each level. o: { x, y, z, ry, w, title, flag, levels, win, burn, board, stop }
function dare(ik, id, sx, sz, label, o) {
  const lvl = (I) => Math.min(o.levels.length, I.flags[o.flag] || 0);
  const show = (I) => { if (o.board) { const L = lvl(I); o.board.set([o.title, `Your level: ${L} / ${o.levels.length}`, L < o.levels.length ? `Next: ${o.levels[L]}` : 'Every level beaten!']); } };
  once(ik, (g, I) => show(I));
  meter(ik, id, sx, sz, label, { x: o.x, y: o.y, z: o.z, ry: o.ry, w: o.w, title: o.meter || o.title, zone: 0.22, speed: (I) => 1.7 + lvl(I) * 0.45, stop: o.stop || 'Take the bite', r: o.r,
    onResult: (grade, u, g, I) => {
      const L = lvl(I);
      if (L >= o.levels.length) { toast(g, o.title, o.maxed || 'You have beaten every level. The kitchen salutes you.'); if (grade === 2) give(g, 1, o.title, true); return; }
      if (grade === 2) { I.setFlag(o.flag, L + 1); give(g, 2 + L, o.title); toast(g, o.title, `${o.levels[L]}: ${o.win[L] || 'cleared.'}` + (L + 1 < o.levels.length ? ` Next up: ${o.levels[L + 1]}.` : ' That was the last level. Legend.')); show(I); }
      else if (grade === 1) toast(g, o.title, o.close || `So close on ${o.levels[L]}. Eyes watering, dignity intact. Try again.`);
      else toast(g, o.title, o.burn[Math.floor(Math.random() * o.burn.length)]);
    } });
}
// Order the famous dish: it appears, the staff say something, a few acorns the first time.
function order(ik, id, x, z, label, o) {
  let k = 0;
  ik.spot(id, x, z, label, (g, s, I) => {
    for (const m of o.show || []) m.visible = true;
    toast(g, o.title, o.lines[k++ % o.lines.length]);
    if (!reward(g, I, o.flag, o.pts ?? 8, o.title)) snd(g, 'blip', 660, 0.1);
    if (o.after) o.after(g, I, k);
  }, { r: o.r ?? 1.4 });
}
// Trivia: E at the host for a question (shown on the board), then walk to pad A, B or C and press E.
// o: { hx, hz, pads: [[x, z] * 3], board, title, qs: [[question, a, b, c, index of the right one]], label }
function trivia(ik, id, o) {
  let q = -1, k = 0, score = 0, asked = 0;
  o.board.set([o.title, 'Press E at the host for a question', 'then stand on A, B or C']);
  ik.spot(id, o.hx, o.hz, o.label || 'Play trivia', (g) => {
    if (q >= 0) { toast(g, o.title, 'Walk to A, B or C on the floor and press E to lock in your answer.', 3200); return; }
    q = k++ % o.qs.length; asked++; const Q = o.qs[q];
    o.board.set([Q[0], 'A   ' + Q[1], 'B   ' + Q[2], 'C   ' + Q[3]]); toast(g, o.title, Q[0], 5200); snd(g, 'blip', 520, 0.12);
  }, { r: 1.5 });
  o.pads.forEach(([x, z], i) => {
    ik.cyl('matte', x, 0, z, 0.42, 0.42, 0.02, { color: ['#c8102e', '#1f63c6', '#2e9e5b'][i], seg: 20 });
    flat(ik.text('ABC'[i], x, 0, z, { w: 0.6, h: 0.6, bg: null, fg: '#ffffff', glow: 1.6, weight: 900 }), 0.026, Math.PI);
    ik.spot(id + ':' + i, x, z, 'Answer ' + 'ABC'[i], (g, s, I) => {
      if (q < 0) { toast(g, o.title, 'No question yet. Ask the host for one first.', 2600); return; }
      const Q = o.qs[q], ok = Q[4] === i, fk = `sa.tq.${id}.${q}`; q = -1;
      if (ok) { score++; if (!reward(g, I, fk, 4, o.title)) { give(g, 1, o.title, true); snd(g, 'success'); } } else snd(g, 'thud');
      o.board.set([ok ? 'CORRECT!' : 'Not quite.', 'It was: ' + Q[1 + Q[4]], `Your score: ${score} of ${asked}`, 'E at the host for the next one']);
      toast(g, o.title, ok ? `Correct! ${score} of ${asked} tonight.` : `Not quite: it was ${Q[1 + Q[4]]}.`, 3600);
    }, { r: 0.8 });
  });
}
// A reflex test: E to get ready, wait for the light, E again as fast as you can. o: { lamp (mesh), title, onResult(seconds | -1 false start, g, I), go }
function reflex(ik, id, x, z, label, o) {
  let st = 0, t = 0, sp = null;                    // 0 idle, 1 waiting, 2 go
  const lit = (c, k) => o.lamp.material.color.copy(G(c, k));
  lit('#5a1512', 1);
  ik.onUpdate((dt, _t, g) => {
    if (st === 1) { t -= dt; if (t <= 0) { st = 2; t = 0; lit('#35ff6a', 3); if (sp) sp.label = o.go || 'NOW!'; snd(g, 'blip', 1200, 0.15); } }
    else if (st === 2) { t += dt; if (t > 3) { st = 0; lit('#5a1512', 1); if (sp) sp.label = label; toast(g, o.title, 'Hello? It has been sitting there for three seconds.', 2600); } }
  });
  ik.spot(id, x, z, label, (g, s, I) => {
    sp = s;
    if (st === 0) { st = 1; t = 1.4 + Math.random() * 2.6; lit('#ff3b30', 2.4); s.label = 'Wait for green...'; if (o.onStart) o.onStart(g, I); return; }
    const res = st === 1 ? -1 : t; st = 0; lit('#5a1512', 1); s.label = label; o.onResult(res, g, I);
  }, { r: o.r ?? 1.4 });
}
// A dartboard with a meter under it. The dart lands where the needle stopped.
function darts(ik, id, x, y, z, ry, sx, sz, o = {}) {
  pic(ik, x, y, z, ry, 0.6, 0.6, { frame: 0.06, frameC: '#1c1410', bg: '#111', draw: (g, Wc) => { const c = Wc / 2; [[0.46, '#111'], [0.4, '#c8102e'], [0.37, '#f2e6c8'], [0.25, '#2f6b34'], [0.22, '#f2e6c8'], [0.06, '#2f6b34'], [0.028, '#c8102e']].forEach(([k, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, Wc * k, 0, 7); g.fill(); }); g.strokeStyle = '#999'; g.lineWidth = 2; for (let a = 0; a < 20; a++) { g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a * Math.PI / 10) * Wc * 0.4, c + Math.sin(a * Math.PI / 10) * Wc * 0.4); g.stroke(); } } });
  const nx = Math.sin(ry), nz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
  const dart = dyn(ik, new THREE.SphereGeometry(0.022, 8, 6), '#ffe14a', x, y, z, { glow: 2.5, hide: true });
  let best = 0;
  meter(ik, id, sx, sz, o.label || 'Throw a dart', { x: x + nx * 0.05, y: y - 0.62, z: z + nz * 0.05, ry, w: 0.8, title: o.title || 'DARTS', stop: 'Throw!', zone: 0.18,
    onResult: (grade, u, g, I) => {
      dart.visible = true; dart.position.set(x + nx * 0.05 + rx * u * 0.25, y + (Math.random() - 0.5) * (grade === 2 ? 0.03 : 0.3), z + nz * 0.05 + rz * u * 0.25);
      if (grade === 2) { best++; toast(g, o.title || 'Darts', `Bullseye! ${o.bull || 'The bar cheers.'} (${best} tonight)`); if (!reward(g, I, 'sa.dart.' + id, 10, 'Bullseye')) give(g, 2, 'Bullseye', true); }
      else if (grade === 1) toast(g, o.title || 'Darts', 'Triple ring. Respectable. The bullseye is the green in the middle.', 3200);
      else toast(g, o.title || 'Darts', ['Off the board. Somebody moves their drink.', 'That one is in the wall now. It lives there.', 'A regular winces politely.'][Math.floor(Math.random() * 3)], 3200);
    } });
}
// A pool table along z. You shoot from the -z end; the meter stands at the far end. Sink the orange ball in the corner.
function pool(ik, id, cx, cz, o = {}) {
  const y = 0.8, hw = 0.65, hl = 1.2, go = o.go;
  ik.box('wood', cx - hw - 0.1, 0.5, cz - hl - 0.1, cx + hw + 0.1, y, cz + hl + 0.1, { color: '#3b2416', collide: [0, 0.95] });
  ik.box('fabric', cx - hw, y, cz - hl, cx + hw, y + 0.012, cz + hl, { color: o.felt || '#1f7a4a' });
  for (const [a, b, c, d] of [[cx - hw - 0.1, cz - hl - 0.1, cx + hw + 0.1, cz - hl], [cx - hw - 0.1, cz + hl, cx + hw + 0.1, cz + hl + 0.1], [cx - hw - 0.1, cz - hl, cx - hw, cz + hl], [cx + hw, cz - hl, cx + hw + 0.1, cz + hl]]) ik.box('wood', a, y, b, c, y + 0.05, d, { color: '#4a2e1b' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ik.boxC('wood', cx + sx * (hw - 0.05), 0, cz + sz * (hl - 0.05), 0.12, 0.5, 0.12, { color: '#2b1a10' });
  for (const sx of [-1, 1]) for (const kz of [-1, 0, 1]) ik.cyl('matte', cx + sx * (hw - 0.02), y + 0.01, cz + kz * (hl - 0.02), 0.06, 0.06, 0.006, { color: '#050505', seg: 10 });
  const R = srand(Math.round(cx * 31 + cz * 7) + 3);
  for (let i = 0; i < 6; i++) ik.geo('plastic', new THREE.SphereGeometry(0.028, 10, 7), cx + (R() - 0.5) * 0.9, y + 0.04, cz + (R() - 0.2) * 1.2, { color: ['#c8102e', '#1f63c6', '#f2b705', '#2e9e5b', '#5b3a7a', '#111'][i] });
  ik.pendant(cx, o.H || 3.4, cz, { drop: (o.H || 3.4) - 1.9, shade: '#1f5a3a', r: 0.3, k: 4 });
  const c0 = new THREE.Vector3(cx, y + 0.04, cz - hl * 0.6), o0 = new THREE.Vector3(cx + 0.2, y + 0.04, cz + hl * 0.45), pk = new THREE.Vector3(cx + hw - 0.04, y + 0.04, cz + hl - 0.04);
  const cue = dyn(ik, new THREE.SphereGeometry(0.028, 12, 8), '#f4f1ea', c0.x, c0.y, c0.z, { rough: 0.3 }), obj = dyn(ik, new THREE.SphereGeometry(0.028, 12, 8), '#ff5f05', o0.x, o0.y, o0.z, { rough: 0.3 });
  for (const sx of [-1, 1]) ik.tube('metal', [cx + sx * 0.55, 0, cz + hl + 0.3], [cx + sx * 0.55, 1.5, cz + hl + 0.3], 0.02, 6, { color: '#2b2d30' });
  let busy = false, sunk = 0;
  meter(ik, id, cx, cz - hl - 0.65, o.label || 'Shoot pool', { x: cx, y: 1.72, z: cz + hl + 0.3, ry: Math.PI, w: 1.0, title: o.title || 'CORNER POCKET', stop: 'Shoot!', can: () => !busy,
    onResult: (grade, u, g, I) => {
      busy = true; const miss = new THREE.Vector3(cx + u * 0.5, c0.y, cz + hl - 0.05), hit = o0.clone().add(new THREE.Vector3(-0.03, 0, -0.05));
      const end = grade === 2 ? pk : new THREE.Vector3(cx + hw - 0.05, o0.y, cz + hl * (0.5 + 0.3 * Math.abs(u)));
      const reset = () => go(1.4, () => {}, () => { cue.position.copy(c0); obj.position.copy(o0); obj.visible = true; busy = false; });
      go(0.4, (k) => cue.position.lerpVectors(c0, grade ? hit : miss, k), () => {
        snd(g, 'tick');
        if (!grade) { toast(g, o.title || 'Pool', 'A clean miss. The cue ball tours the table alone.', 3000); reset(); return; }
        go(0.55, (k) => obj.position.lerpVectors(o0, end, 1 - (1 - k) * (1 - k)), () => {
          if (grade === 2) { obj.visible = false; sunk++; snd(g, 'thud'); toast(g, o.title || 'Pool', `Corner pocket! ${o.cheer || 'Someone puts quarters on the rail for next game.'} (${sunk} sunk)`); if (!reward(g, I, 'sa.pool.' + id, 10, 'Corner pocket')) give(g, 2, 'Corner pocket', true); }
          else toast(g, o.title || 'Pool', 'It rattles in the jaws and stays out. So close.', 3000);
          reset();
        });
      });
    } });
}
// Sit in with the band (or sing): each E plays the next note of the tune; finish the phrase for applause.
function riff(ik, id, sx, sz, label, o) {
  let i = 0, done = 0;
  ik.spot(id, sx, sz, label, (g, s, I) => {
    const n = o.notes[i]; snd(g, 'blip', n, o.len || 0.28, o.wave || 'triangle', 0.14); if (o.onNote) o.onNote(i, g);
    i++; s.label = i < o.notes.length ? `${o.go || 'Next note'} (${i}/${o.notes.length})` : label;
    if (i >= o.notes.length) { i = 0; done++; toast(g, o.title, o.cheers[(done - 1) % o.cheers.length]); if (!reward(g, I, 'sa.riff.' + id, 10, o.title)) give(g, 1, o.title, true); if (o.onDone) o.onDone(g, done); }
  }, { r: o.r ?? 1.5 });
}

// ---------------------------------------------------------------------------------------------- room layouts
// shorten the public room: a full wall at z, the kitchen and stock room are behind it. Returns T for the front part.
function cut(ik, T, z, mat = 'plaster', color = '#e9e2d6') {
  if (z > T.z1 - 1.5) return T;
  ik.box(mat, T.x0, 0, z, T.x1, T.H, z + 0.14, { color, collide: true });
  return { ...T, z1: z, D: z };
}
// A bar (or a diner / ramen counter with o.kitchen) down the x1 wall with stools, booths or high-tops down the other
// wall, and a free zone at the back (from zBack) for the pool table, the stage, the mug wall...
function barRoom(ik, T, o = {}) {
  const { x0, x1, z1, W, r } = T;
  const bx = x1 - 1.7, za = o.za ?? 1.9, zb = Math.max(za + 2.5, z1 - (o.back ?? 5)), zc = (za + zb) / 2, len = zb - za;
  ik.counter(bx, zc, len, Math.PI / 2, { body: o.body || 'wood', bodyColor: o.bodyC || '#2b1a10', top: o.top || 'wood', topColor: o.topC || '#4a2e1b', h: 1.08, d: 0.72, register: false });
  ik.tube('chrome', [bx - 0.42, 0.2, za], [bx - 0.42, 0.2, zb], 0.024, 8, { color: o.railC || '#c9a04a' });
  const stools = []; for (let z = za + 0.45; z < zb - 0.25; z += 0.78) { ik.stool(bx - 0.75, z, { color: o.stoolC || '#1c1410', h: 0.78 }); stools.push(z); }
  let pots = [];
  if (o.kitchen) pots = cookLine(ik, x1, za - 0.1, zb + 0.1, r, o.kitchen);
  else { taps(ik, bx + 0.12, 1.08, zc, Math.min(o.taps ?? 10, Math.floor(len / 0.2)), r); backBar(ik, x1, za - 0.1, zb + 0.1, r, o.glow); }
  const td = o.tender || {};
  ik.npc(bx + 0.78, zc + 0.4, { ry: -Math.PI / 2, pose: 'serve', name: td.name || 'Bartender', say: td.say, look: STAFF(td.top ?? 3, td.bottom ?? 1) });
  if (len > 5) ik.npc(bx + 0.78, za + 0.9, { ry: o.kitchen ? Math.PI / 2 : -Math.PI / 2, pose: 'serve', look: STAFF(td.top ?? 3, 1) });
  let sat = 0;
  stools.forEach((z, i) => {
    const reg = !!o.regular && i === 1, occ = reg || (i % 2 === 0 && sat < (o.maxSat ?? 3) && r() < 0.7);
    if (occ) { if (!reg) sat++; ik.npc(bx - 0.75, z, { ry: Math.PI / 2, pose: 'sit', y: 0.3, name: reg ? (o.regularName || 'Regular') : undefined, say: reg ? o.regular : undefined }); }
    if (o.onSeat) o.onSeat(bx - 0.18, 1.08, z, occ); else if (occ) pint(ik, bx - 0.18, 1.08, z + 0.12, ['#c47a1c', '#1a0f08', '#e0a640'][i % 3]);
  });
  const tables = [], bo = { mat: o.boothM || 'leather', color: o.boothC || '#4a2e1b', frame: 'wood', frameColor: o.boothFC || '#2b1a10' };
  if (W >= 6.3 && o.seat !== 'none') for (let z = 2.4; z < (o.boothEnd ?? zb + 0.2); z += 2.15) {
    const x = x0 + 0.6;
    if (o.seat === 'hightop') { ik.roundTable(x + 0.4, z, 0.4, { h: 1.05, top: 'wood', topColor: o.tableC || '#4a2f1e', leg: 'metal', legColor: '#1c1c1f' }); ik.stool(x + 0.4, z - 0.62, { h: 0.78, color: o.stoolC }); ik.stool(x + 0.4, z + 0.62, { h: 0.78, color: o.stoolC }); tables.push({ x: x + 0.4, z, y: 1.05, high: true }); }
    else { ik.table(x, z, 0.8, 0.95, { top: 'wood', topColor: o.tableC || '#5a3a22', leg: 'wood', legColor: '#2b1a10' }); ik.booth(x, z - 0.76, 1.0, 0, bo); ik.booth(x, z + 0.76, 1.0, Math.PI, bo); tables.push({ x, z, y: 0.74 }); }
  }
  let seated = 0;
  tables.forEach((t) => {
    t.occ = seated < 3 && r() < 0.65; if (t.occ) { seated++; ik.npc(t.x, t.z - (t.high ? 0.62 : 0.72), { ry: 0, pose: 'sit', y: t.high ? 0.3 : 0 }); }
    if (o.dress) o.dress(t); else if (t.occ) pint(ik, t.x + 0.15, t.y, t.z - 0.2);
  });
  for (const z of o.tvs ?? [zc]) tv(ik, x1 - 0.04, 3.0, z, -Math.PI / 2, 1.0, 'scores', Math.round(z));
  ik.light(bx - 0.3, 2.4, zc, { color: o.lightC || '#ffc27a', k: 3.5, dist: 7 });
  return { bx, za, zb, zc, zBack: zb + 0.5, tables, pots };
}
// A counter-service line across the back with the kitchen behind it, a menu soffit over it, booths down the walls.
function serviceLine(ik, T, o = {}) {
  const { x0, x1, z1, W, H, r } = T;
  const cz = z1 - (o.kd ?? 2.7), cw = W - 0.9, payX = cw / 2 - 0.7, ordX = -cw / 2 + 0.9;
  ik.counter(0, cz, cw, 0, { body: o.body || 'steel', bodyColor: o.bodyC || '#b9bdc2', top: o.top || 'steel', topColor: o.topC || '#d5d8dc', register: false });
  ik.solidBox(x0, cz - 0.33, -cw / 2, cz + 0.33, 0, 1.05); ik.solidBox(cw / 2, cz - 0.33, x1, cz + 0.33, 0, 1.05);
  ik.boxC('plastic', payX, 1.05, cz, 0.3, 0.12, 0.3, { color: '#2b2c30' }); ik.boxC('glow', payX, 1.18, cz - 0.04, 0.26, 0.16, 0.02, { color: G('#7fd0ff', 1.4) });
  if (o.guard) {
    const ga = -cw / 2 + 0.25, gb = payX - 0.5;
    ik.box('glass', ga, 1.05, cz - 0.3, gb, 1.5, cz - 0.28, {}); ik.box('glass', ga, 1.48, cz - 0.3, gb, 1.5, cz + 0.05, {});
    ik.box('steel', ga, 1.0, cz - 0.24, gb, 1.06, cz + 0.26, { color: '#c8ccd0' });
    const pans = o.pans || ['#3c8d3a', '#c0392b', '#f2d16b', '#8a5a36', '#f4f1ea', '#5a3320'];
    let i = 0; for (let x = ga + 0.1; x < gb - 0.32; x += 0.36) ik.box('matte', x, 1.062, cz - 0.2, x + 0.3, 1.078, cz + 0.22, { color: pans[i++ % pans.length] });
  }
  ik.box('steel', x0 + 0.3, 0, z1 - 0.85, x1 - 0.3, 0.92, z1 - 0.15, { color: '#a7acb1', collide: true });
  if (o.hood !== false) { ik.box('steel', x0 + 0.5, 2.15, z1 - 1.0, x1 - 0.5, 2.6, z1 - 0.1, { color: '#8e9398' }); ik.box('glow', x0 + 0.7, 2.14, z1 - 0.8, x1 - 0.7, 2.15, z1 - 0.4, { color: G(o.heat || '#ffb070', 1.3) }); }
  const sy = Math.max(2.3, H - 1.3);
  ik.box('paint', x0, sy, cz - 0.1, x1, H, cz + 0.25, { color: o.soffitC || '#1d1f21' });
  if (o.menus) { const n = o.menus.length, mw = Math.min(2.7, cw / n - 0.2); o.menus.forEach((m, i) => { ik.menuBoard(cw / 2 - cw * (i + 0.5) / n, (sy + H) / 2, cz - 0.115, mw, H - sy - 0.16, m[0], m[1], Math.PI, { accent: o.menuC || '#ffb347', bg: o.menuBg }); }); }
  const st = o.staff || {};
  ik.npc(payX, cz + 0.75, { ry: Math.PI, pose: 'serve', name: st.name || 'Cashier', say: st.say, look: STAFF(st.top ?? 4, st.bottom ?? 1) });
  ik.npc(ordX + 0.5, z1 - 1.3, { ry: 0, pose: 'serve', look: STAFF(st.top ?? 4, 1) });
  if (o.queue !== false) { ik.npc(payX - 1.3, cz - 0.95, { ry: 0, pose: 'stand' }); if (r() < 0.7) ik.npc(payX - 1.4, cz - 1.85, { ry: 0.15, pose: 'stand' }); }
  const tables = [], bo = { color: o.boothC || T.accent, frame: o.boothF || 'wood', frameColor: o.boothFC || '#2b2d30' }, tt = { top: o.tableM || 'wood', topColor: o.tableC || '#c9a36d', leg: 'metal', legColor: '#2b2d30' };
  for (let z = o.seatFrom ?? 2.1; z < (o.seatEnd ?? cz - 2.5); z += 2.15) for (const sd of o.sides || (W > 5.2 ? [-1, 1] : [1])) {
    const bx = sd * (W / 2 - 0.55);
    ik.table(bx, z, 0.72, 0.95, tt); ik.booth(bx, z - 0.76, 1.0, 0, bo); ik.booth(bx, z + 0.76, 1.0, Math.PI, bo);
    tables.push({ x: bx, z, y: 0.74, seats: [[bx, z - 0.72, 0], [bx, z + 0.72, Math.PI]] });
  }
  if (W >= 8 && o.mid !== false) for (let z = 3.4; z < cz - 3.2; z += 2.3) for (const sd of [-1, 1]) {
    const x = sd * 1.6; ik.table(x, z, 0.7, 0.7, tt);
    ik.chair(x, z - 0.56, 0, { color: o.chairC || '#2b2d30', mat: 'plastic' }); ik.chair(x, z + 0.56, Math.PI, { color: o.chairC || '#2b2d30', mat: 'plastic' });
    tables.push({ x, z, y: 0.74, seats: [[x, z - 0.56, 0], [x, z + 0.56, Math.PI]] });
  }
  let people = 0;
  tables.forEach((t, i) => {
    const reg = !!o.regular && i === 0; t.occ = reg || (people < (o.maxPeople ?? 5) && r() < (o.fill ?? 0.5));
    if (t.occ) { people++; const [sx, sz, sry] = t.seats[0]; ik.npc(sx, sz, { ry: sry, pose: 'sit', name: reg ? (o.regularName || 'Regular') : undefined, say: reg ? o.regular : undefined }); }
    if (o.dress) o.dress(t, i);
  });
  ik.bin(x0 + 0.4, 0.5, { color: '#2b2d30' });
  return { cz, cw, payX, ordX, tables, fz: cz - 0.95 };
}
// A sit-down dining room: booths down the x0 wall, tables across the rest. o.dress(t, i) sets each table.
function dining(ik, T, o = {}) {
  const { x0, x1, W, r } = T, zEnd = o.zEnd ?? T.z1 - 1.4, tables = [];
  const tt = { top: o.top || 'wood', topColor: o.topC || '#6b4a2f', leg: 'metal', legColor: '#2b2d30' }, ch = { mat: 'wood', color: o.chairC || '#5b3a24', leg: 'wood', legColor: o.chairC || '#5b3a24' };
  const booths = W > 6.4 && o.booths !== false, bo = { color: o.boothC || '#7a1f2b', frame: 'wood', frameColor: o.boothFC || '#3b2416' };
  if (booths) for (let z = 2.5; z < (o.boothEnd ?? zEnd - 1.0); z += 2.15) {
    const x = x0 + 0.6; ik.table(x, z, 0.8, 0.95, tt); ik.booth(x, z - 0.76, 1.0, 0, bo); ik.booth(x, z + 0.76, 1.0, Math.PI, bo);
    tables.push({ x, z, y: 0.74, seats: [[x, z - 0.72, 0], [x, z + 0.72, Math.PI]] });
  }
  const xa = booths ? x0 + 2.5 : x0 + 1.1, xb = o.xMax ?? x1 - 1.0, n = Math.max(1, Math.floor((xb - xa) / (o.pitchX || 2.3)) + 1), step = n > 1 ? (xb - xa) / (n - 1) : 0;
  for (let z = o.zFrom ?? 3.0; z < zEnd - 0.7; z += o.pitchZ || 2.3) for (let i = 0; i < n; i++) {
    const x = n > 1 ? xa + i * step : (xa + xb) / 2;
    if (Math.abs(x) < 1.0 && z < 3.4) continue;
    if (o.skip && o.skip(x, z)) continue;
    if (o.round) {
      const R = o.round; ik.roundTable(x, z, R, { top: tt.top, topColor: tt.topColor, leg: 'metal', legColor: '#2b2d30' });
      for (const [dx, dz, ry] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) ik.chair(x + dx * (R + 0.26), z + dz * (R + 0.26), ry, ch);
      tables.push({ x, z, y: 0.74, seats: [[x, z - R - 0.26, 0], [x, z + R + 0.26, Math.PI]] });
    } else {
      ik.table(x, z, 0.85, 0.85, tt); ik.chair(x, z - 0.62, 0, ch); ik.chair(x, z + 0.62, Math.PI, ch);
      tables.push({ x, z, y: 0.74, seats: [[x, z - 0.62, 0], [x, z + 0.62, Math.PI]] });
    }
  }
  let people = 0; const cap = o.maxPeople ?? 8;
  tables.forEach((t, i) => {
    const reg = !!o.regular && i === 0; t.occ = reg || (people < cap && r() < (o.fill ?? 0.55));
    if (t.occ) {
      people++; const [sx, sz, sry] = t.seats[0]; ik.npc(sx, sz, { ry: sry, pose: 'sit', name: reg ? (o.regularName || 'Regular') : undefined, say: reg ? o.regular : undefined });
      if (people < cap && r() < 0.5) { people++; const [ux, uz, ury] = t.seats[1]; ik.npc(ux, uz, { ry: ury, pose: 'sit' }); }
    }
    if (o.dress) o.dress(t, i);
  });
  return tables;
}

// ---------------------------------------------------------------------------------------------- the places
const WARM = { sky: '#fff1dc', ground: '#5e4f40', k: 0.45, env: 0.42 }, DIM = { sky: '#ffc89a', ground: '#2a1c18', k: 0.3, env: 0.28 }, BRIGHT = { sky: '#fbfdff', ground: '#8a8a86', k: 0.55, env: 0.5 };
const base = (o) => ({ H: 3.6, floor: 'oak', wallC: '#efe6d6', accent: '#7a1f2b', ceil: 'open', ceilC: '#2b2a29', feat: 'plaster', featC: '#e9e2d6', wainscot: false, prints: false, lights: 'pendant', shade: '#1c1c1f', lightK: 3.0, sign: false, ambient: WARM, keyK: 0.28, ...o });

// ---- Illini Inn: home of the Mug Club. Dark wood, orange and blue, a wall of members' mugs, darts, the wall you sign
function illiniInn(ik, T) {
  const { x0, x1, z1, W, r } = T;
  pool(ik, 'inn-pool', x1 - 2.9, z1 - 3.4, { go: anim(ik), H: T.H, cheer: 'A Mug Club veteran taps the rail twice. High praise.' });
  barRoom(ik, T, { back: 5.8, stoolC: '#13294b', boothC: '#13294b', glow: '#ffa040',
    tender: { top: 0, say: ['First time? Chug the mug, sign the book, and you are in the Mug Club for life.', 'The card never expires. People come back at Homecoming with cards older than you.', 'The old Inn was a little shack. The mugs moved with us.', 'Darts are in the back. Mind the wall, it has seen enough.'] },
    regular: ['I joined the Mug Club in one go. My roommate needed three tries and a nap.', 'Find your year on the wall. Somebody from every class signed it.', 'Best seat is by the mug wall. You can watch the freshmen try.'] });
  // the mug wall
  const ma = x0 + 0.5, mb = Math.min(x1 - 2.4, x0 + W * 0.68), mc = (ma + mb) / 2;
  ik.box('wood', ma - 0.1, 0.95, z1 - 0.08, mb + 0.1, 2.8, z1 - 0.06, { color: '#24160e' });
  for (let k = 0; k < 4; k++) {
    const y = 1.1 + k * 0.4;
    ik.box('wood', ma, y - 0.03, z1 - 0.3, mb, y, z1 - 0.06, { color: '#3b2416' });
    for (let x = ma + 0.14; x < mb - 0.1; x += 0.21) {
      const c = r() < 0.35, col = c ? ['#f4ead8', '#13294b', '#ff5f05'][Math.floor(r() * 3)] : '#cfe3ea';
      ik.cyl(c ? 'matte' : 'glass', x, y, z1 - 0.18, 0.05, 0.045, 0.14, { color: col, seg: 9 });
      ik.boxC(c ? 'matte' : 'glass', x + 0.062, y + 0.03, z1 - 0.18, 0.018, 0.08, 0.02, { color: col });
    }
  }
  ik.box('glow', ma, 2.74, z1 - 0.3, mb, 2.76, z1 - 0.24, { color: G('#ffb46a', 1.5) });
  neon(ik, 'HOME OF THE MUG CLUB', mc, 3.14, z1 - 0.09, Math.PI, '#ff7a2a', Math.min(mb - ma, 3.8), 0.4, { glow: 3 });
  // the podium: the book, the mug you chug
  const px = mc, pz = z1 - 1.6;
  ik.boxC('wood', px, 0, pz, 1.0, 1.0, 0.5, { color: '#3b2416', collide: true });
  ik.boxC('matte', px - 0.25, 1.0, pz, 0.32, 0.03, 0.24, { color: '#f4ead8' }); ik.boxC('matte', px - 0.25, 1.03, pz, 0.3, 0.004, 0.22, { color: '#d9cdb4' });
  dyn(ik, new THREE.CylinderGeometry(0.075, 0.066, 0.21, 14, 1, true), '#cfe3ea', px + 0.2, 1.105, pz, { clear: 0.35 });
  const bg = new THREE.CylinderGeometry(0.068, 0.06, 0.18, 12); bg.translate(0, 0.09, 0);
  const beer = dyn(ik, bg, '#d9941c', px + 0.2, 1.005, pz, { rough: 0.3 });
  const mine = dyn(ik, new THREE.CylinderGeometry(0.055, 0.05, 0.15, 12), '#ff7a2a', mc + 0.105, 1.575, z1 - 0.18, { glow: 2.2, hide: true });
  const stat = board(ik, px, 0.6, pz - 0.26, Math.PI, 0.9, 0.55, { lines: ['MUG CLUB', 'Chug the mug', 'Join for life'] });
  once(ik, (g, I) => { if (I.flags['sa.mug']) { mine.visible = true; stat.set(['MUG CLUB', `Member #${I.flags['sa.mug']}`, 'Your mug is on the wall']); } });
  mash(ik, 'inn-mug', px, pz - 0.85, 'Join the Mug Club (chug the mug)', { n: 10, secs: 6, title: 'MUG CLUB', go: 'Chug!', board: stat,
    onStart: () => { beer.scale.y = 1; }, onBite: (k) => { beer.scale.y = Math.max(0.03, 1 - k / 10); },
    onEnd: (win, secs, g, I) => {
      if (!win) { beer.scale.y = 1; stat.set(['MUG CLUB', 'The mug wins this round', 'Press E to try again']); toast(g, 'Mug Club', 'Time! The mug wins this round. The bartender refills it without a word.'); return; }
      const no = I.flags['sa.mug'] || (10000 + Math.floor(Math.random() * 89999));
      if (!I.flags['sa.mug']) { I.setFlag('sa.mug', no); give(g, 15, 'Mug Club'); snd(g, 'success'); } else give(g, 1, 'Mug Club', true);
      mine.visible = true; stat.set(['MUG CLUB', `Member #${no}`, `${secs.toFixed(1)} s. Your mug is on the wall`]);
      toast(g, 'Mug Club', `Down in ${secs.toFixed(1)} seconds. You are Mug Club member #${no}, for life. Your mug goes up on the wall.`, 5200);
    } });
  // darts on the far wall, the wall everyone signs
  darts(ik, 'inn-darts', x0 + 0.03, 1.75, z1 - 3.3, Math.PI / 2, x0 + 2.0, z1 - 3.3, { bull: 'A regular buys you a round of applause.' });
  const sw = pic(ik, x1 - 0.03, 1.6, z1 - 1.4, -Math.PI / 2, 1.6, 1.3, { bg: '#5a3a22', frameC: '#24160e', draw: (g, Wc, Hc) => {
    const R = srand(19), words = ['CLASS OF 87', 'J + M', 'ILL-INI', 'MUG #4412', 'BETA 09', 'GO ILLINI', 'SARAH WAS HERE', '21 AT LAST', 'OSKEE WOW WOW', 'ECE 110 SURVIVOR', 'T.K. 1994', 'MOM + DAD MET HERE', 'UNOFFICIAL 12', 'ACES', 'I-L-L'];
    for (let i = 0; i < 26; i++) { g.save(); g.translate(Wc * (0.08 + R() * 0.84), Hc * (0.08 + R() * 0.84)); g.rotate((R() - 0.5) * 0.9); g.font = `700 ${Hc * (0.045 + R() * 0.04)}px "Comic Sans MS", "Marker Felt", cursive`; g.textAlign = 'center'; g.fillStyle = ['#f4ead8', '#ffb347', '#9cc4e4', '#f2d16b'][Math.floor(R() * 4)]; g.fillText(words[Math.floor(R() * words.length)], 0, 0); g.restore(); }
  } });
  void sw;
  const me = ik.text('YOU WERE HERE', x1 - 0.062, 1.62, z1 - 1.4, { w: 0.8, h: 0.16, ry: -Math.PI / 2, bg: null, fg: '#ff7a2a', glow: 2.4, weight: 900, font: '"Comic Sans MS", "Marker Felt", cursive' }); me.visible = false;
  once(ik, (g, I) => { me.visible = !!I.flags['sa.innsign']; });
  ik.spot('inn-sign', x1 - 1.1, z1 - 1.4, 'Sign the wall', (g, s, I) => { me.visible = true; if (reward(g, I, 'sa.innsign', 6, 'Signed the Illini Inn')) toast(g, 'Illini Inn', 'You find a gap between a "Class of \'87" and somebody\'s parents, and add your name in orange marker.'); else toast(g, 'Illini Inn', 'Your name is still there. You underline it. Twice.', 3000); }, { r: 1.3 });
}

// ---- Papa Del's: deep dish worth the forty-five minutes. Brick, red-check tables, the oven, the long wait, the cheese pull
function papaDels(ik, T) {
  const { x0, x1, z1, W, r } = T, kz = z1 - 3.0;
  const cloth = (g, Wc, Hc) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = 'rgba(190,30,35,0.55)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * Wc / 8, 0, Wc / 8, Hc); g.fillRect(0, i * Hc / 8, Wc, Hc / 8); } };
  dining(ik, T, { zEnd: kz - 1.5, boothC: '#7a1f2b', topC: '#5a3a22', maxPeople: 8,
    regular: ['We ordered when we sat down. That was two midterms ago. Worth it.', 'One slice is dinner. Two is a nap on the Quad.', 'My parents came here on their first date. Same booth, same forty-five minutes.'],
    dress: (t) => {
      flat(ik.text('', t.x, 0, t.z, { w: 0.78, h: 0.78, px: 64, draw: cloth }), t.y + 0.004);
      if (t.occ) { ik.cyl('metal', t.x, t.y + 0.006, t.z, 0.17, 0.16, 0.05, { color: '#2a2b2e', seg: 16 }); ik.cyl('matte', t.x, t.y + 0.05, t.z, 0.155, 0.155, 0.012, { color: '#b3261e', seg: 16 }); for (let i = 0; i < 5; i++) ik.cyl('matte', t.x + (r() - 0.5) * 0.2, t.y + 0.06, t.z + (r() - 0.5) * 0.2, 0.03, 0.03, 0.006, { color: '#f2d9a0', seg: 7 }); cup(ik, t.x + 0.28, t.y, t.z - 0.2, '#b01e23'); }
      else ik.cyl('glass', t.x + 0.25, t.y, t.z - 0.25, 0.03, 0.03, 0.12, { seg: 8 });
    } });
  // the pass and the oven
  ik.counter(0, kz, W - 1.4, 0, { body: 'brick', bodyColor: '#7a3e2c', top: 'wood', topColor: '#4a2e1b', register: false });
  ik.box('brick', x0 + 0.4, 0, z1 - 1.3, x0 + 3.2, 2.3, z1 - 0.1, { color: '#6e3a28', collide: true });
  ik.box('matte', x0 + 0.9, 0.95, z1 - 1.32, x0 + 2.7, 1.5, z1 - 1.3, { color: '#120a08' }); ik.box('glow', x0 + 1.0, 0.98, z1 - 1.325, x0 + 2.6, 1.2, z1 - 1.32, { color: G('#ff7a2a', 2.2) });
  for (let i = 0; i < 7; i++) ik.boxC('matte', x1 - 1.2, 0.95 + i * 0.045, z1 - 0.6, 0.45, 0.04, 0.45, { color: i % 2 ? '#f4f1ea' : '#b01e23', ry: r() * 0.2 });
  ik.box('steel', x1 - 1.7, 0, z1 - 0.9, x1 - 0.5, 0.95, z1 - 0.2, { color: '#a7acb1', collide: true });
  ik.npc(0.4, kz + 0.75, { ry: Math.PI, pose: 'serve', name: 'Server', look: STAFF(2, 1), say: ['Deep dish takes forty-five minutes. Order first, talk after.', 'Pan, stuffed or thin. Most people come for the pan.', 'Since 1970. The recipe has not moved an inch.', 'Take the leftovers. Cold deep dish is a legal breakfast in Champaign.'] });
  ik.npc(x0 + 1.8, z1 - 2.0, { ry: 0, pose: 'serve', look: STAFF(2, 1) });
  const stat = board(ik, 1.5, 2.6, z1 - 0.09, Math.PI, 2.6, 0.8, { lines: ['NOW BAKING', 'Deep dish: 45 minutes', 'Good things take time'], fg: '#ff9a52' });
  neon(ik, 'Papa Del\'s', 1.5, 3.35, z1 - 0.09, Math.PI, '#ff5a3a', 2.4, 0.5, { glow: 3, font: '"Brush Script MT", "Segoe Script", cursive' });
  const pie = dish(ik, -1.5, 1.05, kz, [['c', 0.2, 0.19, 0.06, '#2a2b2e'], ['c', 0.185, 0.185, 0.02, '#b3261e', 0, 0.05], ['c', 0.05, 0.05, 0.008, '#f2d9a0', 0.07, 0.068, 0.03], ['c', 0.045, 0.045, 0.008, '#f2d9a0', -0.06, 0.068, -0.05], ['c', 0.04, 0.04, 0.008, '#f2d9a0', -0.02, 0.068, 0.09]]);
  const pull = dyn(ik, new THREE.CylinderGeometry(0.006, 0.012, 1, 6), '#f2d9a0', -1.5, 1.12, kz, { hide: true }); pull.geometry.translate(0, 0.5, 0);
  art(ik, T, { side: 1, from: 2.6, to: kz - 0.5, step: 2.4, w: 0.9, h: 0.7, bg: ['#f4ead8', '#e8d9bd'], frameC: '#2b1b12', draw: (g, Wc, Hc, i) => { g.fillStyle = '#d9a85a'; g.beginPath(); g.moveTo(Wc * 0.5, Hc * 0.82); g.lineTo(Wc * 0.22, Hc * 0.2); g.quadraticCurveTo(Wc * 0.5, Hc * 0.06, Wc * 0.78, Hc * 0.2); g.closePath(); g.fill(); g.fillStyle = '#b3261e'; g.beginPath(); g.moveTo(Wc * 0.5, Hc * 0.74); g.lineTo(Wc * 0.28, Hc * 0.26); g.quadraticCurveTo(Wc * 0.5, Hc * 0.16, Wc * 0.72, Hc * 0.26); g.closePath(); g.fill(); g.fillStyle = '#f2d9a0'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(Wc * (0.4 + (k % 2) * 0.2), Hc * (0.3 + (k >> 1) * 0.16), Hc * 0.05, 0, 7); g.fill(); } g.fillStyle = '#2b1b12'; g.font = `700 ${Hc * 0.1}px Georgia, serif`; g.textAlign = 'center'; g.fillText(['SINCE 1970', 'PAN · STUFFED · THIN', 'WORTH THE WAIT', '45 MINUTES OF HOPE'][i % 4], Wc / 2, Hc * 0.95); } });
  let bake = 0, ready = false, shown = -1; const go = anim(ik);
  ik.onUpdate((dt, t, g) => {
    if (bake <= 0) return;
    bake -= dt; const m = Math.ceil(bake * 45 / 18);
    if (m !== shown) { shown = m; stat.set(['YOUR PIE IS IN THE OVEN', `${Math.max(0, m)} minutes to go`, 'Good things take time']); }
    if (bake <= 0) { ready = true; pie.visible = true; stat.set(['ORDER UP!', 'Your deep dish is on the pass', 'Grab a slice'], { fg: '#7ed39a' }); toast(g, 'Papa Del\'s', 'Order up! Your deep dish lands on the pass, two inches tall and still bubbling.'); snd(g, 'bell', 880, 0.3); }
  });
  ik.spot('pd-order', 0.4, kz - 0.9, 'Order a deep dish', (g, s, I) => {
    if (bake > 0) { toast(g, 'Papa Del\'s', ['Still baking. Good things take forty-five minutes.', 'The server points at the board. The board says wait.', 'You could walk to the Quad and back. Twice.'][Math.floor(Math.random() * 3)], 3000); return; }
    if (ready) { toast(g, 'Papa Del\'s', 'Your pie is right there on the pass. Go grab a slice before it sets.', 3000); return; }
    bake = 18; shown = -1; toast(g, 'Papa Del\'s', 'One pan pizza, sausage and extra cheese. "That will be forty-five minutes." (A Papa Del\'s minute is shorter in this game.)'); reward(g, I, 'sa.pd.order', 6, 'Ordered the deep dish');
  }, { r: 1.3 });
  for (const s of [-1, 1]) ik.tube('metal', [-1.5 + s * 0.5, 2.2, kz + 0.19], [-1.5 + s * 0.5, T.H, kz + 0.19], 0.012, 5, { color: '#2b2d30' });
  meter(ik, 'pd-pull', -1.5, kz - 0.9, 'Grab a slice (cheese pull)', { x: -1.5, y: 2.0, z: kz + 0.2, ry: Math.PI, w: 1.0, title: 'CHEESE PULL', stop: 'Lift!',
    can: (g) => { if (!ready) toast(g, 'Papa Del\'s', bake > 0 ? 'Nothing to pull yet. The pie is still in the oven.' : 'Order a deep dish first. Then wait. Then pull.', 2800); return ready; },
    onResult: (grade, u, g, I) => {
      const L = grade === 2 ? 0.95 : grade === 1 ? 0.5 : 0.15; pull.visible = true;
      go(0.7, (k) => { pull.scale.y = 0.02 + L * k; }, () => go(1.2, () => {}, () => { pull.visible = false; }));
      if (grade === 2) { toast(g, 'Papa Del\'s', 'A three-foot cheese pull. The next table applauds. Somebody films it.'); if (!reward(g, I, 'sa.pd.pull', 12, 'The perfect cheese pull')) give(g, 2, 'Cheese pull', true); }
      else if (grade === 1) toast(g, 'Papa Del\'s', 'A decent pull, then it snaps. Still the best bite on Neil Street.', 3200);
      else toast(g, 'Papa Del\'s', 'The slice collapses back into the pan. You eat it with a fork like a tourist.', 3200);
      ready = false; go(4, () => {}, () => { if (!ready && bake <= 0) { pie.visible = false; stat.set(['NOW BAKING', 'Deep dish: 45 minutes', 'Good things take time']); } });
    } });
  ik.light(x0 + 1.8, 1.6, z1 - 2.2, { color: '#ff8a3a', k: 4, dist: 6 });
}

// ---- Jimmy John's: white tile, black and red, the bread smell, sandwiches made before you finish ordering
function jimmyJohns(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 11.5), 'tile', '#f4f1ea'), { x0, x1, z1, W, r } = T;
  const S = serviceLine(ik, T, { guard: true, pans: ['#3c8d3a', '#c0392b', '#e8d9a0', '#d98a8a', '#f2e8c8', '#8a5a36', '#f4f1ea'], boothC: '#1c1c1f', tableM: 'plastic', tableC: '#f4f1ea', menuC: '#ff5a4a', hood: false,
    menus: [['SUBS', [['#1 Ham & cheese', '7.99'], ['#4 Turkey', '7.99'], ['#5 Italian', '8.49'], ['#6 Veggie', '7.99'], ['#9 Italian club', '10.49'], ['#12 Turkey avocado', '10.49']]], ['EXTRAS', [['Kettle chips', '1.99'], ['Giant pickle', '1.99'], ['Cookie', '1.79'], ['Day-old loaf', '0.50'], ['Unwich (lettuce wrap)', 'same']]]],
    staff: { top: 1, say: ['Welcome in! What can we make you?', 'Number nine is the one people dream about during lectures.', 'Day-old bread is fifty cents. Best deal in Champaign.', 'We deliver by bike. Yes, in February. Especially in February.'] },
    regular: ['I time them. Fastest was eleven seconds. I have a spreadsheet.', 'The whole block smells like bread at 10 am. It is unfair.', 'Order the pickle. Trust me.'],
    dress: (t) => { if (t.occ) { ik.boxC('matte', t.x, t.y, t.z - 0.2, 0.3, 0.06, 0.09, { color: '#f4f1ea', ry: 0.2 }); ik.boxC('matte', t.x, t.y + 0.02, t.z - 0.2, 0.31, 0.03, 0.07, { color: '#d9b06a', ry: 0.2 }); cup(ik, t.x + 0.22, t.y, t.z - 0.05, '#1c1c1f'); } } });
  // bread racks behind the line, tin signs with house wisdom
  for (let k = 0; k < 4; k++) { ik.box('steel', x0 + 0.5, 1.15 + k * 0.28, z1 - 0.7, x0 + 2.3, 1.17 + k * 0.28, z1 - 0.2, { color: '#c8ccd0' }); for (let x = x0 + 0.65; x < x0 + 2.2; x += 0.2) ik.boxC('matte', x, 1.17 + k * 0.28, z1 - 0.45, 0.11, 0.09, 0.42, { color: ['#d9a85a', '#c98f45', '#e0b56a'][Math.floor(r() * 3)] }); }
  const tins = [['BREAD: BAKED TODAY.', 'YESTERDAY\'S IS 50¢.'], ['YOUR MOM WANTS YOU', 'TO EAT A SANDWICH.'], ['FAST. LIKE,', 'BIKE-IN-FEBRUARY FAST.'], ['NO, WE WILL NOT', 'TOAST IT.'], ['THE PICKLE IS', 'A PERSONALITY TEST.']];
  tins.forEach((l, i) => { const sd = i % 2, z = 1.6 + Math.floor(i / 2) * 2.3 + sd * 1.1; if (z < S.cz - 1.5) pic(ik, sd ? x1 - 0.03 : x0 + 0.03, 2.05, z, sd ? -Math.PI / 2 : Math.PI / 2, 1.3, 0.5, { bg: i % 3 === 0 ? '#c8102e' : i % 3 === 1 ? '#1c1c1f' : '#f4f1ea', fg: i % 3 === 2 ? '#1c1c1f' : '#f4f1ea', lines: l, weight: 900, frameC: '#8a8f94' }); });
  neon(ik, 'SUBS  ·  FAST', 0, 2.75, 0.08, 0, '#ff3b30', 1.8, 0.34, { glow: 3 });
  // the order: a reflex race against the sandwich maker
  const sub = dish(ik, S.payX - 0.9, 1.05, S.cz - 0.1, [['b', 0.36, 0.07, 0.11, '#f4f1ea'], ['b', 0.37, 0.035, 0.09, '#d9b06a', 0, 0.02], ['b', 0.3, 0.015, 0.1, '#3c8d3a', 0, 0.056]]);
  const lamp = dyn(ik, new THREE.SphereGeometry(0.08, 12, 8), '#5a1512', S.payX - 0.9, 1.62, S.cz, { glow: 1 });
  ik.cyl('steel', S.payX - 0.9, 1.05, S.cz, 0.015, 0.015, 0.5, { seg: 6 });
  const stat = board(ik, x1 - 1.8, 1.7, z1 - 0.09, Math.PI, 1.7, 0.66, { lines: ['SANDWICH RACE', 'Order, wait for green', 'then grab it'], fg: '#ff5a4a' });
  let bestT = 9;
  reflex(ik, 'jj-race', S.payX - 0.9, S.cz - 0.85, 'Order a #9 (race the sandwich maker)', { lamp, title: 'Jimmy John\'s', go: 'Grab it!',
    onStart: (g) => { sub.visible = false; toast(g, 'Jimmy John\'s', '"Number nine, no tomato." Watch the light. When it turns green, grab your sandwich.', 3200); },
    onResult: (t, g, I) => {
      if (t < 0) { toast(g, 'Jimmy John\'s', 'False start! You grabbed at thin air. Even they are not THAT fast.', 3000); return; }
      sub.visible = true; bestT = Math.min(bestT, t); stat.set(['SANDWICH RACE', `Your grab: ${t.toFixed(2)} s`, `Best today: ${bestT.toFixed(2)} s`]);
      if (t < 0.45) { toast(g, 'Jimmy John\'s', `${t.toFixed(2)} seconds. You took it out of the air. The sandwich maker nods with respect.`); if (!reward(g, I, 'sa.jj.fast', 12, 'Faster than the sandwich maker')) give(g, 2, 'Sandwich race', true); }
      else if (t < 0.9) { toast(g, 'Jimmy John\'s', `${t.toFixed(2)} seconds. Quick, but it was already wrapped and waiting.`, 3400); reward(g, I, 'sa.jj.order', 5, 'A #9, no tomato'); }
      else toast(g, 'Jimmy John\'s', `${t.toFixed(2)} seconds. They made two more subs while you reached for it.`, 3400);
    } });
  // day-old bread
  ik.boxC('wood', x0 + 0.5, 0, S.cz - 1.0, 0.6, 0.7, 0.6, { color: '#8a6a48', collide: true });
  for (let i = 0; i < 5; i++) ik.boxC('matte', x0 + 0.5 + (r() - 0.5) * 0.1, 0.7 + i * 0.03, S.cz - 1.0, 0.12, 0.09, 0.5, { color: '#c98f45', ry: (r() - 0.5) * 1.2 });
  sign(ik, 'DAY-OLD BREAD 50¢', x0 + 0.03, 1.35, S.cz - 1.0, Math.PI / 2, 0.9, 0.22, '#1c1c1f', '#f4f1ea');
  let loaves = 0;
  ik.spot('jj-bread', x0 + 1.2, S.cz - 1.0, 'Buy a day-old loaf (1 acorn)', (g) => {
    const s = g.fun && g.fun.s; if (s && s.pts >= 1) { s.pts -= 1; if (g.fun.save) g.fun.save(); }
    loaves++; toast(g, 'Day-old bread', ['A whole loaf for the price of a gumball. Tomorrow\'s lunch is sorted.', 'Two loaves now. You are basically a bakery.', `Loaf number ${loaves}. Your roommates will ask questions.`, 'The squirrels on the Quad can smell it already. Guard it.'][Math.min(3, loaves - 1)], 3600); snd(g, 'crunch');
  }, { r: 1.2 });
}

// ---- Maize, Burrito King, Mo's: the taqueria. An open griddle, the trompo turning, a salsa bar that fights back
function taqueria(ik, T0) {
  const nm = T0.name.toLowerCase(), maize = /maize/.test(nm), king = /king/.test(nm);
  const T = cut(ik, T0, Math.min(T0.z1, maize ? 10.5 : 12.5), 'plaster', maize ? '#e8742c' : '#d9532b'), { x0, x1, z1, W, H, r } = T;
  const title = maize ? 'Maize' : king ? 'Burrito King' : 'Mo\'s Burritos';
  const S = serviceLine(ik, T, { guard: true, pans: ['#8a5a36', '#b5482a', '#f2e8c8', '#3c8d3a', '#c0392b', '#f2d16b', '#2f6b34', '#f4f1ea'], body: 'tile', bodyC: maize ? '#2f7d5a' : '#c8102e', top: 'wood', topC: '#8a5a36', boothC: maize ? '#2f7d5a' : '#c8102e', boothFC: '#8a5a36', menuC: '#ffd27a', menuBg: '#22160f', seatEnd: T.z1 - 2.7 - 3.6,
    menus: [[maize ? 'TACOS · TORTAS' : 'BURRITOS', maize ? [['Taco al pastor', '3.75'], ['Taco de asada', '3.95'], ['Torta', '10.50'], ['Huarache', '11.00'], ['Quesadilla', '9.50'], ['Sopes (2)', '8.50']] : [['Steak burrito', '10.99'], ['Al pastor burrito', '10.49'], ['Chicken burrito', '9.99'], ['Veggie burrito', '8.99'], [king ? 'The King (2 lb)' : 'The Big Mo', '13.99'], ['Nachos', '9.50']]], ['BEBIDAS', [['Horchata', '3.50'], ['Jamaica', '3.50'], ['Mexican cola', '3.25'], ['Chips & salsa', '3.00'], ['Guacamole', '4.50']]]],
    staff: { top: 3, say: maize ? ['Tortillas are pressed fresh, right here. You can watch.', 'Al pastor comes off the trompo. Pineapple on top, always.', 'The line goes out the door at noon. It moves fast.', 'Salsa bar is on the wall. The dark red one is not a joke.'] : ['Open late. Very late. We have seen things.', king ? 'The King weighs two pounds. Finish it and your picture goes up.' : 'The Big Mo is a commitment. Bring a friend.', 'Green salsa is friendly. Red salsa has opinions.', 'Extra rice is free. Extra guac is, as always, extra.'] },
    regular: maize ? ['I have walked here from the far side of the Quad in the snow for three tacos al pastor. No regrets.', 'It started in a tiny shack on Green and First. Same tortillas.', 'Order in Spanish and you get a smile. Order the huarache and you get a nap.'] : ['It is 1 am, I have a lab report due, and this burrito is my co-author.', 'Burrito first, decisions after. Campus rule.', 'I tried the hottest salsa once. I could hear colours.'],
    dress: (t) => { if (t.occ) { plate(ik, t.x, t.y, t.z - 0.2, '#d9b06a', '#3c8d3a', { plate: maize ? '#f4f1ea' : '#c8102e' }); cup(ik, t.x + 0.24, t.y, t.z - 0.05, '#f4f1ea'); } ik.cyl('plastic', t.x - 0.25, t.y, t.z + 0.3, 0.025, 0.03, 0.14, { color: '#c0392b', seg: 8 }); ik.cyl('plastic', t.x - 0.19, t.y, t.z + 0.3, 0.025, 0.03, 0.14, { color: '#3c8d3a', seg: 8 }); } });
  // papel picado across the ceiling
  const flags = ['#e8408a', '#f2b705', '#2fa0d8', '#3cae5a', '#f26a2a', '#8a4fd0'];
  for (let z = 1.2, k = 0; z < S.cz - 2.4; z += 1.5, k++) { ik.tube('matte', [x0, H - 0.5, z], [x1, H - 0.5, z], 0.006, 4, { color: '#f4f1ea' }); for (let x = x0 + 0.3, i = 0; x < x1 - 0.3; x += 0.42, i++) ik.box('paint', x, H - 0.82, z - 0.004, x + 0.34, H - 0.5, z + 0.004, { color: flags[(i + k) % flags.length] }); }
  // the trompo and the griddle on the back line
  ik.box('matte', x0 + 0.6, 0.92, z1 - 0.8, x0 + 2.4, 0.95, z1 - 0.2, { color: '#26272b' });
  ik.box('steel', x1 - 1.55, 0.92, z1 - 0.2, x1 - 0.65, 1.8, z1 - 0.17, { color: '#8e9398' }); ik.box('glow', x1 - 1.45, 1.0, z1 - 0.21, x1 - 0.75, 1.6, z1 - 0.2, { color: G('#ff3a1a', 1.5) });
  spit(ik, x1 - 1.1, 0.92, z1 - 0.5, '#7a3218', { cap: '#f2c94c' });
  for (let i = 0; i < 6; i++) ik.cyl('matte', x0 + 0.85 + (i % 3) * 0.3, 0.95, z1 - 0.65 + Math.floor(i / 3) * 0.3, 0.08, 0.08, 0.008, { color: '#f2e2b0', seg: 10 });
  neon(ik, title, 0, H - 0.75, 0.08, 0, maize ? '#ffd23a' : '#ff5a3a', Math.min(W - 2, 2.6), 0.42, { glow: 3 });
  const tacos = dish(ik, S.payX - 1.0, 1.05, S.cz - 0.1, king || !maize
    ? [['c', 0.16, 0.15, 0.012, '#f4f1ea'], ['c', 0.065, 0.065, 0.3, '#e8d9b0', 0, 0.012], ['c', 0.067, 0.067, 0.12, '#c8ccd0', 0, 0.012]]
    : [['c', 0.16, 0.15, 0.012, '#f4f1ea'], ['c', 0.07, 0.07, 0.012, '#f2e2b0', -0.07, 0.012, 0.02], ['c', 0.07, 0.07, 0.012, '#f2e2b0', 0.07, 0.012, 0.03], ['c', 0.07, 0.07, 0.012, '#f2e2b0', 0, 0.012, -0.07], ['s', 0.04, '#b5482a', -0.07, 0.035, 0.02, 0.5], ['s', 0.04, '#b5482a', 0.07, 0.035, 0.03, 0.5], ['s', 0.04, '#b5482a', 0, 0.035, -0.07, 0.5]]);
  if (king || !maize) { for (const m of tacos.children.slice(1)) { m.rotation.z = Math.PI / 2; m.position.y = 0.08; } tacos.children[2].position.x = -0.09; }
  order(ik, 'tq-order', S.payX - 1.0, S.cz - 0.85, maize ? 'Order three tacos al pastor' : king ? 'Order the King burrito' : 'Order the Big Mo', { title, flag: 'sa.tq.' + (maize ? 'm' : king ? 'k' : 'o'), show: [tacos],
    lines: maize ? ['Three al pastor, onion, cilantro, a wedge of lime. Carved off the trompo while you watched.', 'Another round. The tortillas are still warm from the press.', 'You are now on a first-name basis with the trompo.'] : ['It arrives wrapped in foil, the size of your forearm, and warm like a small sleeping animal.', 'Another one. Brave. The foil crinkles in approval.', 'The staff start making it when they see you walk in.'] });
  // the salsa bar on the right wall, with a dare
  const sx = x0 + 0.45, sz = S.cz - 1.4;
  ik.box('tile', x0 + 0.05, 0, sz - 0.9, x0 + 0.75, 0.9, sz + 0.9, { color: '#f2d16b', collide: true });
  ['#5aa83a', '#c0392b', '#e8742c', '#5a1512', '#f4f1ea'].forEach((c, i) => bowl(ik, sx, 0.9, sz - 0.7 + i * 0.35, c, { c: '#b5653a', r: 0.12 }));
  const sb = board(ik, x0 + 0.03, 2.0, sz, Math.PI / 2, 1.5, 0.7, { fg: '#ffd27a', bg: '#22160f' });
  dare(ik, 'tq-salsa', x0 + 1.45, sz, 'Take the salsa dare', { x: x0 + 0.04, y: 1.38, z: sz, ry: Math.PI / 2, w: 1.1, title: 'SALSA BAR', flag: 'sa.tq.salsa', board: sb, stop: 'Dip the chip',
    levels: ['Verde', 'Roja', 'Chile de arbol', 'Habanero', 'La del Diablo'],
    win: ['bright, friendly, a little lime.', 'a warm handshake of a salsa.', 'your forehead begins to glow.', 'you see the Alma Mater wave at you.', 'time stops. The trompo stops. You do not blink for a minute.'],
    burn: ['Wrong pipe. You cough until someone hands you a horchata.', 'You overloaded the chip. It snapped. The salsa wins.', 'Hiccups. Violent ones. Try again when they stop.'] });
  if (!maize) {
    const segs = []; const bx = -S.cw / 2 + 1.0;
    for (let i = 0; i < 7; i++) segs.push(dyn(ik, new THREE.CylinderGeometry(0.075, 0.075, 0.07, 12), i < 2 ? '#c8ccd0' : '#e8d9b0', bx - 0.21 + i * 0.07, 1.14, S.cz - 0.12));
    for (const m of segs) m.rotation.z = Math.PI / 2;
    ik.cyl('matte', bx, 1.05, S.cz - 0.12, 0.3, 0.28, 0.014, { color: '#c8102e', seg: 18 });
    const cb = board(ik, x1 - 0.03, 2.0, S.cz - 1.6, -Math.PI / 2, 1.5, 0.7, { lines: [king ? 'THE KING CHALLENGE' : 'THE BIG MO CHALLENGE', 'Two pounds. Twelve seconds.', 'Winners go on the wall'], fg: '#ffd27a', bg: '#22160f' });
    mash(ik, 'tq-king', bx, S.cz - 0.85, king ? 'Take the King challenge' : 'Take the Big Mo challenge', { n: 14, secs: 12, title: king ? 'THE KING CHALLENGE' : 'THE BIG MO', board: cb,
      onStart: () => { for (const m of segs) m.visible = true; }, onBite: (k) => { const n = Math.floor(k / 2); segs.forEach((m, i) => { m.visible = i < 7 - n; }); },
      onEnd: (win, secs, g, I) => {
        if (win) { toast(g, title, `Two pounds of burrito in ${secs.toFixed(1)} seconds. The line applauds. You need to sit down.`); if (!reward(g, I, 'sa.tq.king', 15, 'Burrito challenge')) give(g, 2, 'Burrito challenge', true); cb.set(['CHAMPION', `${secs.toFixed(1)} seconds`, 'Your photo goes on the wall']); }
        else { toast(g, title, 'Time. The burrito remains undefeated, mostly. They wrap up the rest for you.'); cb.set(['SO CLOSE', 'The burrito wins today', 'Press E to try again']); }
      } });
  }
}

// ---- Thai places: teak and gold, orchids, a gong, and the question every server asks: how spicy?
function thai(ik, T) {
  const { x0, x1, z1, W, H, r } = T, kz = z1 - 2.6, nm = T.name;
  const tables = dining(ik, T, { zEnd: kz - 0.6, boothEnd: kz - 3.6, skip: (x, z) => x < x0 + 2.3 && z > kz - 3.3, boothC: '#1f6f78', topC: '#5b3a24', chairC: '#3b2416', maxPeople: 8,
    regular: ['I said "medium" once. I meant American medium. I got Thai medium.', 'Pad see ew after a Friday exam. That is the whole tradition.', 'Ask for the Thai iced tea before the curry, not after. Learn from me.'],
    dress: (t) => { if (t.occ) { plate(ik, t.x - 0.12, t.y, t.z - 0.18, '#d9a85a', '#3c8d3a'); bowl(ik, t.x + 0.2, t.y, t.z - 0.2, '#d98a2a', { c: '#f4f1ea', r: 0.09 }); cup(ik, t.x + 0.25, t.y, t.z + 0.15, '#e8742c', 0.15); } else { ik.cyl('matte', t.x, t.y, t.z - 0.22, 0.12, 0.12, 0.012, { color: '#f4f1ea', seg: 14 }); ik.cyl('matte', t.x, t.y, t.z + 0.22, 0.12, 0.12, 0.012, { color: '#f4f1ea', seg: 14 }); } ik.cyl('matte', t.x - 0.3, t.y, t.z, 0.03, 0.035, 0.09, { color: '#7a3fa0', seg: 8 }); } });
  void tables;
  // the back: a carved teak screen, the pass, the host stand with a gong
  ik.box('wood', x0, 0, kz, x1, H, kz + 0.14, { color: '#4a2e1b', collide: true });
  for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.5) ik.box('wood', x, 1.2, kz - 0.03, x + 0.06, H - 0.3, kz, { color: '#6b4528' });
  ik.box('glow', x0 + 0.4, 1.15, kz - 0.015, x1 - 0.4, 1.19, kz - 0.005, { color: G('#ffcf7a', 1.6) });
  pic(ik, 0.2, 2.25, kz - 0.05, Math.PI, 2.2, 1.3, { bg: '#1f3f3a', frameC: '#c9952c', frame: 0.07, draw: (g, Wc, Hc) => {
    g.fillStyle = '#c9952c'; g.beginPath(); g.ellipse(Wc * 0.5, Hc * 0.55, Wc * 0.2, Hc * 0.22, 0, 0, 7); g.fill();                                   // an elephant, side on
    g.beginPath(); g.ellipse(Wc * 0.68, Hc * 0.42, Wc * 0.09, Hc * 0.14, 0, 0, 7); g.fill(); g.fillRect(Wc * 0.36, Hc * 0.6, Wc * 0.05, Hc * 0.26); g.fillRect(Wc * 0.44, Hc * 0.6, Wc * 0.05, Hc * 0.26); g.fillRect(Wc * 0.55, Hc * 0.6, Wc * 0.05, Hc * 0.26); g.fillRect(Wc * 0.62, Hc * 0.6, Wc * 0.05, Hc * 0.26);
    g.lineWidth = Wc * 0.035; g.strokeStyle = '#c9952c'; g.beginPath(); g.moveTo(Wc * 0.75, Hc * 0.46); g.quadraticCurveTo(Wc * 0.84, Hc * 0.6, Wc * 0.78, Hc * 0.78); g.stroke();
    g.fillStyle = '#e8c05a'; g.fillRect(Wc * 0.42, Hc * 0.34, Wc * 0.18, Hc * 0.05); g.fillStyle = '#f4ead8'; g.font = `700 ${Hc * 0.09}px Georgia, serif`; g.textAlign = 'center'; g.fillText('sawasdee', Wc / 2, Hc * 0.15);
  } });
  const hx = x1 - 1.1, hz = kz - 1.0;
  ik.boxC('wood', hx, 0, hz, 0.7, 1.05, 0.45, { color: '#3b2416', collide: true });
  ik.npc(hx, hz + 0.55, { ry: Math.PI, pose: 'stand', name: 'Host', look: STAFF(2, 1), say: ['Welcome! And how spicy would you like it, one to five?', 'Five is "Thai hot". We will ask you twice. That is your chance.', 'Thai iced tea puts the fire out. Water only spreads it.', `Thank you for coming to ${nm}. Ring the gong if you finish a five.`] });
  for (const x of [x0 + 0.5, x1 - 0.45]) ik.plant(x, 0.7, { pot: '#1f6f78' });
  art(ik, T, { side: 1, from: 2.6, to: kz - 2.4, step: 2.2, w: 0.7, h: 0.9, bg: ['#1f3f3a', '#5a1f2b', '#2a2a4a'], frameC: '#c9952c', draw: (g, Wc, Hc, i) => { g.fillStyle = '#c9952c'; const n = 3 + (i % 2); for (let k = 0; k < n; k++) { const w = Wc * (0.6 - k * 0.14), y = Hc * (0.78 - k * 0.16); g.beginPath(); g.moveTo(Wc / 2 - w / 2 - Wc * 0.06, y); g.lineTo(Wc / 2, y - Hc * 0.16); g.lineTo(Wc / 2 + w / 2 + Wc * 0.06, y); g.closePath(); g.fill(); g.fillRect(Wc / 2 - w / 2, y, w, Hc * 0.06); } g.fillRect(Wc * 0.49, Hc * 0.08, Wc * 0.02, Hc * 0.2); } });
  // the gong
  const gx = hx - 1.3, gz = kz - 0.45;
  for (const s of [-1, 1]) ik.tube('wood', [gx + s * 0.5, 0, gz], [gx + s * 0.5, 1.75, gz], 0.03, 6, { color: '#3b2416' });
  ik.tube('wood', [gx - 0.55, 1.75, gz], [gx + 0.55, 1.75, gz], 0.03, 6, { color: '#3b2416' });
  const gong = dyn(ik, new THREE.CylinderGeometry(0.36, 0.36, 0.03, 24), '#c9952c', gx, 1.75, gz, { metal: 0.9, rough: 0.35 }); gong.geometry.rotateX(Math.PI / 2); gong.geometry.translate(0, -0.5, 0);
  let swing = 0; ik.onUpdate((dt, t) => { if (swing > 0) { swing = Math.max(0, swing - dt * 0.5); gong.rotation.x = Math.sin(t * 9) * 0.35 * swing; } });
  let gongs = 0;
  ik.spot('thai-gong', gx, gz - 0.8, 'Ring the gong', (g, s, I) => { swing = 1; gongs++; snd(g, 'bell', 196, 0.6); snd(g, 'thud'); const five = (I.flags['sa.thai.' + T.r0] || 0) >= 5; toast(g, nm, five ? 'BONNNG. The kitchen cheers. You earned that one: a five, finished.' : ['BONNNG. Every table looks up. You have not finished a five. The host raises an eyebrow.', 'BONNNG. Again. The host gently moves the mallet out of reach.', 'bonnng. (They gave you a smaller mallet.)'][Math.min(2, gongs - 1)], 3600); if (five) reward(g, I, 'sa.thai.gong', 10, 'Rang the gong, honestly'); }, { r: 1.2 });
  // the spice dare at your table by the window
  const sb = board(ik, x0 + 0.03, 2.1, kz - 2.0, Math.PI / 2, 1.6, 0.75, { fg: '#ffcf7a', bg: '#1f2a26' });
  dare(ik, 'thai-spice', x0 + 1.7, kz - 2.0, 'Order it spicy (take the dare)', { x: x0 + 0.04, y: 1.45, z: kz - 2.0, ry: Math.PI / 2, w: 1.1, title: 'HOW SPICY?', flag: 'sa.thai.' + T.r0, board: sb, stop: 'Take a bite',
    levels: ['1: Mild', '2: Medium', '3: Hot', '4: Very hot', '5: Thai hot'],
    win: ['pleasant. You could do this all day.', 'a gentle glow. Your nose runs politely.', 'you start narrating your own bites.', 'tears, but the proud kind.', 'you ascend. The host bows. You may ring the gong.'],
    burn: ['Too much, too fast. You drink a whole Thai iced tea without breathing.', 'A bird chili ambushes you. You fan your mouth with the menu.', 'You ask for water. The server shakes their head and brings rice.'] });
  const curry = dish(ik, x0 + 1.15, 0.74, kz - 2.0, [['c', 0.14, 0.13, 0.014, '#f4f1ea'], ['s', 0.09, '#d9a85a', 0, 0.03, 0, 0.45], ['s', 0.03, '#3c8d3a', 0.05, 0.05, 0.03, 0.6], ['s', 0.025, '#c0392b', -0.04, 0.05, -0.02, 0.6]]);
  ik.table(x0 + 1.15, kz - 2.0, 0.7, 0.7, { top: 'wood', topColor: '#5b3a24', leg: 'metal', legColor: '#2b2d30' });
  order(ik, 'thai-order', x0 + 1.5, kz - 3.1, /pho/i.test(nm) ? 'Order pad thai (or the pho)' : 'Order the pad thai', { title: nm, flag: 'sa.thai.o' + T.r0, show: [curry], r: 1.0,
    lines: ['Pad thai, a wedge of lime, crushed peanuts on the side. It is on your table by the wall.', 'Pad see ew this time. Wide noodles, a little char. Good choice.', 'Mango sticky rice for dessert. You have earned nothing, but you deserve it.'] });
  ik.light(0, 2.4, kz - 1.5, { color: '#ffcf8a', k: 3, dist: 7 });
}

// ---- Hot pot and Szechuan: red lanterns, split pots steaming on every table, a sauce bar, and the numbing kind of heat
function hotpot(ik, T) {
  const { x0, x1, z1, W, H, r } = T, sz = /szechuan|sichuan/i.test(T.name), nm = T.name, pts = [];
  dining(ik, T, { zEnd: z1 - 2.2, boothC: '#5a1512', topC: '#2b1b12', chairC: '#1c1410', xMax: x1 - 2.2, round: sz ? 0.55 : 0, pitchX: sz ? 2.6 : 2.3, pitchZ: sz ? 2.7 : 2.3, maxPeople: 9,
    regular: sz ? ['The dry chili chicken is a treasure hunt. The chicken is in there. Somewhere.', 'Ma la means numbing and hot. Your lips will buzz. That is the point.', 'Order rice. Not for eating. For survival.'] : ['Split pot: spicy on one side, mushroom on the other. Diplomacy.', 'Beef needs eight seconds. Count it. Do not walk away from your beef.', 'Rule one of hot pot: whoever loses a fish ball buys the next plate.'],
    dress: (t, i) => {
      if (sz) { ik.cyl('glass', t.x, t.y, t.z, 0.32, 0.32, 0.012, { seg: 20 }); plate(ik, t.x - 0.13, t.y + 0.012, t.z - 0.1, '#b3261e', '#c98f35', { r: 0.14 }); plate(ik, t.x + 0.14, t.y + 0.012, t.z + 0.08, '#3c8d3a', '#f4f1ea', { r: 0.12 }); bowl(ik, t.x + 0.05, t.y + 0.012, t.z - 0.2, '#a3261e', { c: '#f4f1ea', r: 0.1 }); }
      else {
        ik.cyl('steel', t.x, t.y, t.z, 0.2, 0.19, 0.09, { color: '#c8ccd0', seg: 16 });
        const hg = new THREE.CylinderGeometry(0.185, 0.185, 0.01, 14, 1, false, 0, Math.PI);
        ik.geo('matte', hg, t.x, t.y + 0.09, t.z, { color: '#b3261e' }); ik.geo('matte', hg.clone(), t.x, t.y + 0.09, t.z, { color: '#e8dcc0', ry: Math.PI });
        ik.cyl('matte', t.x - 0.3, t.y, t.z - 0.25, 0.1, 0.1, 0.012, { color: '#f4f1ea', seg: 12 }); ik.boxC('matte', t.x - 0.3, t.y + 0.012, t.z - 0.25, 0.12, 0.012, 0.08, { color: '#d9777a', ry: 0.4 });
        ik.cyl('matte', t.x + 0.3, t.y, t.z + 0.25, 0.1, 0.1, 0.012, { color: '#f4f1ea', seg: 12 }); ik.geo('matte', new THREE.SphereGeometry(0.05, 7, 5), t.x + 0.3, t.y + 0.03, t.z + 0.25, { color: '#3c8d3a', scale: [1.3, 0.6, 1] });
        if (t.occ && pts.length < 8) pts.push([t.x, t.y + 0.14, t.z]);
      }
      void i;
    } });
  steam(ik, pts);
  // lanterns, the name in neon
  for (let z = 1.6; z < z1 - 1; z += 2.4) for (const x of [x0 + W * 0.3, x0 + W * 0.7]) { ik.tube('matte', [x, H, z], [x, H - 0.5, z], 0.006, 4, { color: '#111' }); ik.geo('glow', new THREE.SphereGeometry(0.2, 12, 8), x, H - 0.72, z, { color: G('#ff3a2a', 1.6), scale: [1, 0.85, 1] }); ik.cyl('matte', x, H - 0.56, z, 0.07, 0.07, 0.03, { color: '#c9952c', seg: 8 }); ik.cyl('matte', x, H - 0.92, z, 0.07, 0.07, 0.03, { color: '#c9952c', seg: 8 }); }
  neon(ik, sz ? 'SZECHUAN TASTE' : 'HOT POT', 0, H - 0.8, z1 - 0.09, Math.PI, '#ff4a3a', Math.min(W - 2, 3.4), 0.5, { glow: 3.2 });
  sign(ik, sz ? 'MA · LA  numbing + hot' : 'ALL YOU CAN EAT  ·  SPLIT POT', 0, H - 1.35, z1 - 0.09, Math.PI, Math.min(W - 2, 3.2), 0.24, '#1a0c0a', '#ffcf7a');
  // the sauce bar down the left wall
  const bz0 = 3.2, bz1 = Math.min(z1 - 3.4, 9);
  ik.box('wood', x1 - 0.8, 0, bz0, x1 - 0.1, 0.9, bz1, { color: '#2b1b12', collide: true }); ik.box('steel', x1 - 0.78, 0.9, bz0 + 0.05, x1 - 0.12, 0.92, bz1 - 0.05, { color: '#c8ccd0' });
  const sauces = ['#c9a36d', '#3c8d3a', '#a3261e', '#f2e8c8', '#2b1b12', '#e8742c', '#5aa83a', '#d9b06a'];
  for (let z = bz0 + 0.3, i = 0; z < bz1 - 0.2; z += 0.36, i++) bowl(ik, x1 - 0.45, 0.92, z, sauces[i % sauces.length], { c: '#f4f1ea', r: 0.12 });
  ik.box('glow', x1 - 0.06, 1.5, bz0, x1 - 0.04, 1.54, bz1, { color: G('#ffcf7a', 1.5) });
  sign(ik, 'SAUCE BAR', x1 - 0.03, 1.9, (bz0 + bz1) / 2, -Math.PI / 2, 1.6, 0.3, '#5a1512', '#ffcf7a');
  const A = ['sesame paste', 'garlic', 'cilantro', 'chili oil', 'soy', 'scallion', 'peanut', 'vinegar', 'sesame oil', 'fermented tofu', 'sugar', 'oyster sauce'], V = ['A classic. The table nods.', 'Bold. It should not work. It works.', 'The auntie at the next table approves.', 'That is just soup now, but it is YOUR soup.', 'A crime, technically. Delicious, though.', 'Your friends all copy it. You are the sauce person now.'];
  let mixes = 0;
  ik.spot('hp-sauce', x1 - 1.5, (bz0 + bz1) / 2, 'Mix a dipping sauce', (g, s, I) => {
    const p = A.slice().sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 2)); mixes++;
    toast(g, 'Sauce bar', `You mix ${p.slice(0, -1).join(', ')} and ${p[p.length - 1]}. ${V[Math.floor(Math.random() * V.length)]}`, 4600); snd(g, 'blip', 500 + mixes * 30, 0.1); reward(g, I, 'sa.hp.sauce', 5, 'Sauce bar');
  }, { r: 1.3 });
  // your table at the back: swish the beef, and the broth dare
  const tx = x0 + W * 0.42, tz = z1 - 1.5;
  ik.table(tx, tz, 1.1, 0.8, { top: 'wood', topColor: '#2b1b12', leg: 'metal', legColor: '#1c1c1f' });
  ik.cyl('steel', tx, 0.74, tz, 0.22, 0.21, 0.1, { color: '#c8ccd0', seg: 16 }); ik.cyl('matte', tx, 0.84, tz, 0.2, 0.2, 0.01, { color: '#a3261e', seg: 14 });
  for (let i = 0; i < 9; i++) ik.boxC('matte', tx + (r() - 0.5) * 0.3, 0.851, tz + (r() - 0.5) * 0.3, 0.03, 0.006, 0.012, { color: '#5a1512', ry: r() * 3 });
  ik.cyl('matte', tx - 0.38, 0.74, tz - 0.2, 0.11, 0.11, 0.012, { color: '#f4f1ea', seg: 12 });
  const beef = dyn(ik, new THREE.BoxGeometry(0.1, 0.008, 0.06), '#d9777a', tx, 0.95, tz, { hide: true });
  steam(ik, [[tx, 0.9, tz], [tx + 0.05, 0.9, tz + 0.04]]);
  const go = anim(ik);
  meter(ik, 'hp-swish', tx - 0.2, tz - 0.9, sz ? 'Fish the chicken out of the chilies' : 'Swish the beef (8 seconds)', { x: tx, y: 1.75, z: z1 - 0.1, ry: Math.PI, w: 1.0, title: sz ? 'CHOPSTICK AIM' : 'SWISH TIMER', stop: sz ? 'Grab!' : 'Lift it out',
    onResult: (grade, u, g, I) => {
      beef.visible = true; beef.material.color.set(grade === 2 ? '#a8705a' : grade === 1 ? '#8a5a48' : '#d9777a');
      go(0.5, (k) => { beef.position.y = 0.86 + k * 0.3; }, () => go(1.2, () => {}, () => { beef.visible = false; }));
      if (grade === 2) { toast(g, nm, sz ? 'Got it! One perfect piece of chicken from a mountain of chilies. Your lips are buzzing.' : 'Eight seconds exactly. Tender, pink in the middle, straight into the sauce. Perfect.'); if (!reward(g, I, 'sa.hp.swish' + (sz ? 's' : ''), 10, sz ? 'Chopstick aim' : 'The eight-second swish')) give(g, 2, nm, true); }
      else if (grade === 1) toast(g, nm, sz ? 'You got a peanut. It is a good peanut. But it is not chicken.' : 'A little long. Chewy, but honest. The broth forgives.', 3200);
      else toast(g, nm, sz ? 'That was a chili. A whole one. You eat it anyway, for honour.' : 'You let go. It is gone. A moment of silence for the beef at the bottom of the pot.', 3400);
    } });
  const sb = board(ik, x0 + 0.03, 2.05, z1 - 1.6, Math.PI / 2, 1.5, 0.72, { fg: '#ff9a7a', bg: '#1a0c0a' });
  dare(ik, 'hp-broth', x0 + 1.4, z1 - 1.6, sz ? 'Take the ma la dare' : 'Take the broth dare', { x: x0 + 0.04, y: 1.4, z: z1 - 1.6, ry: Math.PI / 2, w: 1.0, title: sz ? 'MA LA LEVEL' : 'BROTH LEVEL', flag: 'sa.hp.' + (sz ? 'sz' : 'b'), board: sb, stop: 'Sip',
    levels: ['Wei la (mild)', 'Zhong la (medium)', 'Te la (extra)', 'Chongqing style', 'The Regret'],
    win: ['a warm hello.', 'your ears are warm now.', 'your lips have left the building.', 'you can taste electricity.', 'you see through time. The whole room salutes.'],
    burn: ['A peppercorn goes off like a tiny firework. You need a minute.', 'You inhaled the steam. Rookie move. Cough it out.', 'Your tongue files a complaint. Soy milk, quickly.'] });
  ik.light(tx, 2.2, tz - 1, { color: '#ff7a5a', k: 3, dist: 7 });
}

// ---- Ramen bars: a counter facing the stock pots, a ticket machine by the door, and slurping as a compliment
function ramen(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 12.5), 'wood', '#6b4a2f'), { x0, x1, z1, W, H, r } = T, nm = T.name, maze = /kajiken/i.test(nm);
  const B = barRoom(ik, T, { back: 2.6, kitchen: { potC: '#e8dcc0' }, body: 'wood', bodyC: '#8a6a48', topC: '#c9a36d', stoolC: '#b3261e', boothC: '#b3261e', boothFC: '#6b4a2f', tableC: '#c9a36d', tvs: [], railC: '#2b2d30', lightC: '#ffd9a0',
    tender: { name: 'Chef', top: 5, say: maze ? ['Mazesoba: no broth. Mix it thirty times before the first bite.', 'Finished the noodles? Ask for rice to mop up the sauce. It is free.', 'A little vinegar halfway through. Changes everything.'] : ['Irasshaimase! Ticket machine is by the door.', 'The tonkotsu simmers for eighteen hours. I sleep next to it.', 'Slurp. Loudly. It is how I know you like it.', 'Kaedama means more noodles. Say it before your broth gets cold.'] },
    regular: maze ? ['Thirty stirs. I counted. The egg yolk has to disappear.', 'I come here after every exam. Good exam or bad exam.'] : ['Green Street has more ramen than classrooms now. I am not complaining.', 'Rainy day, a bowl of spicy miso, a seat at the counter. That is the whole plan.', 'I finished a kaedama once and had to be rolled home.'],
    onSeat: (x, y, z, occ) => { if (occ) { bowl(ik, x, y, z, maze ? '#d9b06a' : '#e8d3a8', { r: 0.12, c: '#1c1c1f', top: [[0.35, 0.2, '#f2c94c'], [-0.3, -0.25, '#3c8d3a'], [-0.2, 0.4, '#d98a8a']] }); } ik.cyl('matte', x - 0.05, y, z + 0.3, 0.012, 0.012, 0.12, { color: '#3b2416', seg: 5 }); },
    dress: (t) => { if (t.occ) bowl(ik, t.x, t.y, t.z - 0.22, '#e8d3a8', { r: 0.12, top: [[0.3, 0.2, '#f2c94c'], [-0.3, -0.2, '#3c8d3a']] }); ik.cyl('matte', t.x - 0.28, t.y, t.z, 0.035, 0.035, 0.1, { color: '#2b1b12', seg: 8 }); } });
  steam(ik, B.pots.slice(0, 5));
  if (W < 6.3) {   // a narrow room: a ledge along the other wall for people eating alone
    ik.box('wood', x0 + 0.02, 1.0, 2.6, x0 + 0.4, 1.05, z1 - 1.4, { color: '#c9a36d' }); ik.solidBox(x0, 2.6, x0 + 0.4, z1 - 1.4, 0, 1.05);
    for (let z = 3.0, i = 0; z < z1 - 1.6; z += 0.9, i++) { ik.stool(x0 + 0.72, z, { color: '#b3261e', h: 0.78 }); if (i % 3 === 1) { ik.npc(x0 + 0.72, z, { ry: -Math.PI / 2, pose: 'sit', y: 0.3 }); bowl(ik, x0 + 0.22, 1.05, z, '#e8d3a8', { r: 0.12, top: [[0.3, 0.2, '#f2c94c'], [-0.3, -0.2, '#3c8d3a']] }); } }
  }
  // noren over the counter, wooden menu plaques, lanterns
  for (let z = B.za + 0.2, i = 0; z < B.zb - 0.3; z += 0.62, i++) ik.box('fabric', B.bx - 0.38, 2.0, z, B.bx - 0.37, 2.55, z + 0.56, { color: i % 2 ? '#1f2d5c' : '#27376e' });
  ik.tube('wood', [B.bx - 0.375, 2.56, B.za], [B.bx - 0.375, 2.56, B.zb], 0.02, 6, { color: '#3b2416' });
  const items = maze ? ['MAZESOBA  14', 'SPICY MAZESOBA  15', 'CHASHU RICE  6', 'GYOZA  7', 'ONSEN EGG  2'] : ['TONKOTSU  14', 'SHOYU  13', 'SPICY MISO  15', 'TSUKEMEN  15', 'KAEDAMA  2', 'GYOZA  7'];
  items.forEach((s, i) => { const z = 2.6 + i * 1.6; if (z < z1 - 1.0) sign(ik, s, x0 + 0.03, 2.35, z, Math.PI / 2, 0.85, 0.24, '#c9a36d', '#2b1b12', { frame: 0.02, frameC: '#3b2416' }); });
  for (let z = 1.6; z < z1 - 0.8; z += 2.6) { ik.tube('matte', [-0.6, H, z], [-0.6, H - 0.6, z], 0.006, 4, { color: '#111' }); ik.geo('glow', new THREE.CylinderGeometry(0.16, 0.16, 0.42, 12), -0.6, H - 0.82, z, { color: G('#fff0d0', 1.5) }); ik.cyl('matte', -0.6, H - 0.61, z, 0.1, 0.1, 0.02, { color: '#111', seg: 8 }); ik.cyl('matte', -0.6, H - 1.05, z, 0.1, 0.1, 0.02, { color: '#111', seg: 8 }); }
  neon(ik, maze ? 'MAZESOBA' : 'RAMEN', -0.4, 2.6, z1 - 0.09, Math.PI, '#ff5a3a', 1.8, 0.45, { glow: 3 });
  // the ticket machine by the door
  const mx = x0 + 0.5, mz = 1.1;
  ik.boxC('steel', mx, 0, mz, 0.6, 1.6, 0.5, { color: '#d5d8dc', collide: true });
  pic(ik, mx + 0.31, 1.15, mz, Math.PI / 2, 0.42, 0.6, { frame: 0, bg: '#1c1c1f', draw: (g, Wc, Hc) => { for (let i = 0; i < 12; i++) { g.fillStyle = ['#c8102e', '#f2b705', '#2e9e5b', '#1f63c6'][i % 4]; g.fillRect(Wc * (0.08 + (i % 3) * 0.3), Hc * (0.06 + Math.floor(i / 3) * 0.22), Wc * 0.24, Hc * 0.16); } }, glow: 1.3 });
  // your seat at the counter: the bowl, the slurp, the refill
  const sx = B.bx - 0.75, sz = B.zb - 0.45, bx = B.bx - 0.18;
  const mine = dish(ik, bx, 1.08, sz, [['c', 0.13, 0.075, 0.08, '#1c1c1f'], ['c', 0.12, 0.12, 0.012, maze ? '#c98f45' : '#e8d3a8', 0, 0.07], ['c', 0.035, 0.035, 0.012, '#f2c94c', 0.04, 0.08, 0.03], ['c', 0.04, 0.04, 0.012, '#d98a8a', -0.04, 0.08, -0.03], ['b', 0.05, 0.012, 0.09, '#1f3a24', -0.07, 0.08, 0.05]]);
  const kinds = maze ? ['Mazesoba', 'Spicy mazesoba'] : ['Tonkotsu', 'Shoyu', 'Spicy miso', 'Tsukemen'];
  let have = false, full = 1, kk = 0;
  const noodles = () => { mine.children[1].position.y = 0.035 + 0.045 * full; };
  ik.spot('rm-ticket', mx + 1.0, mz, 'Buy a ticket at the machine', (g, s, I) => {
    const k = kinds[kk++ % kinds.length]; have = true; full = 1; noodles(); mine.visible = true; snd(g, 'blip', 880, 0.08); snd(g, 'tick');
    toast(g, nm, `Clunk. One ticket: ${k}. The chef takes it with both hands. Your bowl is waiting at the end of the counter.`); reward(g, I, 'sa.rm.t' + T.r0, 6, 'Ramen ticket');
  }, { r: 1.2 });
  const stat = board(ik, x1 - 2.3, 1.75, z1 - 0.09, Math.PI, 1.3, 0.62, { lines: [maze ? 'MIX AND EAT' : 'SLURP CHALLENGE', '12 slurps, 8 seconds', 'Seat at the end of the counter'], fg: '#ffd9a0' });
  mash(ik, 'rm-slurp', sx - 0.1, sz, maze ? 'Mix and eat the mazesoba' : 'Slurp challenge', { n: 12, secs: 8, title: maze ? 'MIX AND EAT' : 'SLURP CHALLENGE', go: maze ? 'Mix!' : 'Slurp!', board: stat,
    onStart: (g) => { if (!have) { have = true; mine.visible = true; toast(g, nm, 'The chef slides a bowl over anyway. "On the house. Now show me."', 2600); } full = 1; noodles(); },
    onBite: (k) => { full = Math.max(0, 1 - k / 12); noodles(); },
    onEnd: (win, secs, g, I) => {
      if (win) { toast(g, nm, `Bowl empty in ${secs.toFixed(1)} seconds. The chef bows. "Kaedama?"`); if (!reward(g, I, 'sa.rm.slurp', 12, 'Slurp challenge')) give(g, 2, 'Slurp challenge', true); stat.set(['EMPTY BOWL!', `${secs.toFixed(1)} seconds`, 'Ask for kaedama']); }
      else { toast(g, nm, 'The noodles went soft while you hesitated. The chef looks away, kindly.'); stat.set(['TOO SLOW', 'The noodles got soggy', 'Press E to try again']); }
    } });
  ik.spot('rm-kaedama', sx - 0.1, sz - 1.3, 'Ask for kaedama (more noodles)', (g, s, I) => {
    if (!have) { toast(g, nm, 'More noodles in what? Buy a ticket at the machine by the door first.', 2800); return; }
    if (full > 0.3) { toast(g, nm, 'You still have noodles. Finish those first. The chef is watching.', 2600); return; }
    full = 1; noodles(); snd(g, 'blip', 700, 0.1); toast(g, nm, '"Kaedama!" A fresh knot of noodles lands in your broth. You are not leaving hungry.', 3400); reward(g, I, 'sa.rm.kae', 5, 'Kaedama');
  }, { r: 0.9 });
}

// ---- Halal counters (Signature Grill, NYC Halal Bros): the flat-top, the yellow rice, white sauce and the red one
function halal(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 10.8), 'plaster', '#c8102e'), { x0, x1, z1, W, r } = T, nm = T.name;
  const S = serviceLine(ik, T, { guard: true, pans: ['#f2c94c', '#c98f45', '#8a5a36', '#3c8d3a', '#c0392b', '#f4f1ea', '#e8742c'], bodyC: '#f2b705', boothC: '#c8102e', tableM: 'plastic', tableC: '#f4f1ea', menuC: '#ffd23a',
    menus: [['PLATTERS', [['Chicken over rice', '10.99'], ['Lamb gyro over rice', '11.99'], ['Combo over rice', '12.49'], ['Falafel over rice', '9.99'], ['Chicken gyro wrap', '9.49'], ['Philly cheesesteak', '10.99']]], ['SIDES', [['Fries', '3.99'], ['Hummus & pita', '4.99'], ['Baklava', '2.99'], ['Extra white sauce', 'free'], ['Extra red sauce', 'careful']]]],
    staff: { top: 2, say: ['Chicken over rice? White sauce, red sauce?', 'A little red goes a long way, my friend. A LITTLE.', 'Everything here is halal. Everything here is also enormous.', 'Open late on weekends. The line at 2 am goes around the corner.'] },
    regular: ['Combo over rice, extra white sauce, one line of red. I have ordered this ninety times.', 'It is the best ten dollars on Green Street and it is two meals.', 'My friend did three lines of red sauce. We do not talk about that night.'],
    dress: (t) => { if (t.occ) { ik.cyl('metal', t.x, t.y, t.z - 0.2, 0.14, 0.12, 0.04, { color: '#d5d8dc', seg: 14 }); ik.cyl('matte', t.x, t.y + 0.035, t.z - 0.2, 0.13, 0.13, 0.012, { color: '#f2c94c', seg: 14 }); ik.geo('matte', new THREE.SphereGeometry(0.05, 7, 5), t.x + 0.03, t.y + 0.05, t.z - 0.2, { color: '#c98f45', scale: [1.3, 0.5, 1] }); cup(ik, t.x + 0.24, t.y, t.z - 0.05, '#1f63c6'); } } });
  ik.box('matte', x0 + 0.6, 0.92, z1 - 0.8, x1 - 1.6, 0.95, z1 - 0.2, { color: '#26272b' });
  for (let i = 0; i < 10; i++) ik.boxC('matte', x0 + 0.9 + r() * (W - 3.2), 0.95, z1 - 0.7 + r() * 0.4, 0.07, 0.02, 0.05, { color: ['#c98f45', '#8a5a36', '#d9a85a'][i % 3], ry: r() * 3 });
  steam(ik, [[x0 + 1.4, 1.0, z1 - 0.5], [0, 1.0, z1 - 0.5], [x0 + 2.4, 1.0, z1 - 0.55]]);
  for (let i = 0; i < 6; i++) { const x = S.payX - 0.55 - i * 0.14; ik.cyl('plastic', x, 1.05, S.cz - 0.18, 0.03, 0.035, 0.17, { color: i % 2 ? '#c0392b' : '#f4f1ea', seg: 8 }); ik.cyl('plastic', x, 1.22, S.cz - 0.18, 0.006, 0.02, 0.05, { color: i % 2 ? '#c0392b' : '#f4f1ea', seg: 6 }); }
  neon(ik, 'HALAL  ·  OVER RICE', 0, 2.8, 0.08, 0, '#ffd23a', 2.4, 0.36, { glow: 3 });
  pic(ik, x0 + 0.03, 2.0, 3.2, Math.PI / 2, 1.6, 0.9, { bg: '#13294b', draw: (g, Wc, Hc) => { g.fillStyle = '#f2b705'; for (let i = 0; i < 9; i++) { const h = Hc * (0.25 + ((i * 37) % 50) / 100); g.fillRect(Wc * (0.04 + i * 0.105), Hc * 0.85 - h, Wc * 0.085, h); } g.fillStyle = '#f4ead8'; g.font = `800 ${Hc * 0.1}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('STREET CART CLASSICS', Wc / 2, Hc * 0.95); } });
  const px = S.payX - 1.2;
  const plat = dish(ik, px, 1.05, S.cz - 0.1, [['c', 0.17, 0.15, 0.04, '#d5d8dc'], ['c', 0.16, 0.16, 0.012, '#f2c94c', 0, 0.035], ['s', 0.07, '#c98f45', 0.04, 0.06, 0.02, 0.5], ['s', 0.06, '#3c8d3a', -0.07, 0.055, -0.04, 0.4], ['b', 0.2, 0.006, 0.015, '#f4f1ea', 0.02, 0.085, 0.02], ['b', 0.2, 0.006, 0.015, '#f4f1ea', 0.02, 0.085, -0.03]]);
  const reds = [0, 1, 2].map(i => dyn(ik, new THREE.BoxGeometry(0.2, 0.006, 0.012), '#c0392b', 0.02, 0.09, 0.05 - i * 0.045, { parent: plat, hide: true }));
  order(ik, 'hl-order', px, S.cz - 0.85, 'Order chicken over rice', { title: nm, flag: 'sa.hl.o', show: [plat],
    lines: ['Chopped on the flat-top, piled on yellow rice, a zigzag of white sauce. It weighs as much as a textbook.', 'Another platter. You could have saved half of the first one. You did not.', 'The cook starts chopping when you walk in now.'], after: () => { for (const m of reds) m.visible = false; } });
  const sb = board(ik, x1 - 0.03, 2.05, S.cz - 1.6, -Math.PI / 2, 1.5, 0.72, { fg: '#ffd23a', bg: '#3a0d0d' });
  dare(ik, 'hl-red', x1 - 1.5, S.cz - 1.6, 'Add the red sauce (dare)', { x: x1 - 0.04, y: 1.4, z: S.cz - 1.6, ry: -Math.PI / 2, w: 1.0, title: 'RED SAUCE', flag: 'sa.hl.red', board: sb, stop: 'Squeeze',
    levels: ['One dot', 'One line', 'Two lines', 'Three lines', 'The whole bottle'],
    win: ['you barely notice. Confidence rises.', 'a proper kick. Nice.', 'your scalp is sweating. Still smiling.', 'the cashier watches you with concern.', 'the cook takes off his hat. Nobody has done that since 2019.'],
    burn: ['The bottle sneezed. That was not one line. Find milk.', 'You touched your eye. Never touch your eye.', 'You cough so hard the line steps back.'] });
  let whites = 0;
  ik.spot('hl-white', px - 1.1, S.cz - 0.85, 'Ask for extra white sauce', (g, s, I) => { whites++; const L = Math.min(3, I.flags['sa.hl.red'] || 0); reds.forEach((m, i) => { m.visible = plat.visible && i < L; }); toast(g, nm, ['Extra white sauce. Of course. It is free and it is the whole point.', 'More white sauce. The rice is swimming now.', `White sauce request number ${whites}. The cashier just hands you the bottle.`, 'You are drinking it. That is fine. No one is judging. Everyone is judging.'][Math.min(3, whites - 1)], 3400); snd(g, 'blip', 600, 0.08); reward(g, I, 'sa.hl.white', 4, 'Extra white sauce'); }, { r: 1.0 });
}

// ---- Shawarma Joint: two spits turning in front of the heat, pickled turnips, garlic sauce you can smell from the Quad
function shawarma(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 11.2), 'tile', '#2a6a6a'), { x0, x1, z1, W, r } = T, nm = 'Shawarma Joint';
  const S = serviceLine(ik, T, { guard: true, pans: ['#e86a9a', '#3c8d3a', '#c0392b', '#f4f1ea', '#d9b06a', '#7a3fa0', '#f2e8c8'], body: 'tile', bodyC: '#2a6a6a', top: 'wood', topC: '#8a5a36', boothC: '#b5562a', boothFC: '#5b3a24', menuC: '#ffcf7a', hood: false,
    menus: [['SHAWARMA', [['Chicken shawarma wrap', '9.99'], ['Beef shawarma wrap', '10.99'], ['Falafel wrap', '8.99'], ['Shawarma plate', '13.99'], ['Mixed grill', '16.99'], ['Lentil soup', '4.50']]], ['MEZZE', [['Hummus', '5.50'], ['Baba ghanoush', '5.99'], ['Garlic sauce (toum)', '0.75'], ['Fries with za\'atar', '4.50'], ['Baklava', '2.99'], ['Mint lemonade', '3.99']]]],
    staff: { top: 5, say: ['Chicken or beef? Both turn all day, right behind me.', 'Garlic sauce? Say yes. Cancel your plans, but say yes.', 'The pink ones are pickled turnips. Beets make them pink.', 'We shave it thin. Thin is the whole secret.'] },
    regular: ['I can smell the garlic sauce from the Engineering Quad. It pulls me here.', 'Get the wrap pressed on the grill. Ask for it crispy.', 'I have a group project meeting in ten minutes. I ordered extra toum. They will know.'],
    dress: (t) => { if (t.occ) { ik.cyl('matte', t.x, t.y + 0.03, t.z - 0.2, 0.035, 0.035, 0.24, { color: '#e8d9b0', seg: 8, rz: Math.PI / 2 }); ik.cyl('matte', t.x - 0.06, t.y + 0.03, t.z - 0.2, 0.037, 0.037, 0.1, { color: '#f4f1ea', seg: 8, rz: Math.PI / 2 }); cup(ik, t.x + 0.24, t.y, t.z - 0.02, '#5aa83a', 0.14); } } });
  // the spits and the burners behind them
  const spits = [];
  [[x0 + W * 0.3, '#c98f45', 'chicken'], [x0 + W * 0.52, '#6b3a24', 'beef']].forEach(([x, c]) => { ik.box('steel', x - 0.35, 0.92, z1 - 0.22, x + 0.35, 1.95, z1 - 0.16, { color: '#8e9398' }); ik.box('glow', x - 0.28, 1.0, z1 - 0.23, x + 0.28, 1.85, z1 - 0.22, { color: G('#ff5a1a', 2.0) }); spits.push(spit(ik, x, 0.92, z1 - 0.5, c)); });
  for (let i = 0; i < 8; i++) ik.cyl('matte', x1 - 1.2, 0.92 + i * 0.012, z1 - 0.5, 0.13, 0.13, 0.01, { color: i % 2 ? '#e8d9b0' : '#d9c79a', seg: 12 });
  neon(ik, 'SHAWARMA', 0, 2.75, 0.08, 0, '#ffb347', 1.9, 0.4, { glow: 3 });
  pic(ik, x0 + 0.03, 2.05, 3.0, Math.PI / 2, 1.3, 0.9, { bg: '#f2ead8', frameC: '#b98a2e', draw: (g, Wc, Hc) => { g.strokeStyle = '#2a6a6a'; g.lineWidth = 3; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const cx = Wc * (0.1 + i * 0.16), cy = Hc * (0.14 + j * 0.24); g.beginPath(); for (let a = 0; a < 8; a++) { const rr = (a % 2 ? 0.45 : 1) * Hc * 0.1; g.lineTo(cx + Math.cos(a * Math.PI / 4) * rr, cy + Math.sin(a * Math.PI / 4) * rr); } g.closePath(); g.stroke(); } } });
  const go = anim(ik); let cuts = 0;
  const wrap = dish(ik, S.payX - 1.1, 1.05, S.cz - 0.1, [['c', 0.15, 0.14, 0.012, '#f4f1ea'], ['c', 0.04, 0.04, 0.26, '#e8d9b0', 0, 0.012], ['c', 0.042, 0.042, 0.11, '#f4f1ea', 0, 0.012]]);
  for (const m of wrap.children.slice(1)) { m.rotation.z = Math.PI / 2; m.position.y = 0.055; } wrap.children[2].position.x = -0.07;
  const curl = dyn(ik, new THREE.BoxGeometry(0.02, 0.22, 0.05), '#c98f45', spits[0].position.x - 0.2, 1.4, z1 - 0.62, { hide: true });
  meter(ik, 'sw-carve', spits[0].position.x + 0.2, S.cz - 0.85, 'Carve the shawarma', { x: x0 + W * 0.78, y: 1.75, z: z1 - 0.1, ry: Math.PI, w: 1.0, title: 'CARVE IT THIN', stop: 'Slice!',
    onResult: (grade, u, g, I) => {
      cuts++; const sp = spits[cuts % 2 ? 0 : 1]; curl.position.x = sp.position.x - 0.2; curl.material.color.copy(sp.material.color); curl.scale.set(grade === 2 ? 0.3 : grade === 1 ? 1 : 2.4, 1, 1); curl.visible = true;
      go(0.6, (k) => { curl.position.y = 1.4 - k * 0.42; curl.rotation.z = k * 1.2; }, () => { curl.visible = false; curl.rotation.z = 0; });
      sp.scale.x = sp.scale.z = Math.max(0.6, sp.scale.x - 0.05); if (sp.scale.x <= 0.61) { sp.scale.x = sp.scale.z = 1; toast(g, nm, 'The cone is down to the rod. They slide on a fresh one, forty pounds, like it is nothing.', 3200); return; }
      if (grade === 2) { toast(g, nm, 'Paper-thin ribbons fall onto the tray. The cook hands you the long knife for keeps. (He takes it back.)'); if (!reward(g, I, 'sa.sw.carve', 10, 'Carved it thin')) give(g, 2, 'Carved it thin', true); }
      else if (grade === 1) toast(g, nm, 'A decent slice. A bit thick. "For a first day, okay."', 3000);
      else toast(g, nm, 'You hacked off a doorstop. The cook quietly puts it in his own lunch.', 3000);
    } });
  order(ik, 'sw-order', S.payX - 1.1, S.cz - 0.85, 'Order a chicken shawarma wrap', { title: nm, flag: 'sa.sw.o', show: [wrap],
    lines: ['Shaved chicken, pickles, turnips, fries inside the wrap, pressed on the grill until it crackles.', 'Beef this time, tahini, extra pickles. The foil is hot. Wait. You will not wait.', 'The usual. They know your order from your footsteps.'] });
  let toum = 0;
  ik.cyl('matte', S.ordX, 1.05, S.cz - 0.12, 0.1, 0.09, 0.08, { color: '#f4f1ea', seg: 12 }); ik.cyl('matte', S.ordX, 1.12, S.cz - 0.12, 0.09, 0.09, 0.012, { color: '#fbfaf0', seg: 12 });
  ik.spot('sw-toum', S.ordX, S.cz - 0.85, 'Try the garlic sauce (toum)', (g, s, I) => { toum++; toast(g, nm, ['One spoon of toum. It is a cloud made of garlic. You understand everything now.', 'A second spoon. Your breath could strip paint. Worth it.', 'A third. Vampires within two miles of Green Street have left town.', `Spoon ${toum}. You are 40% garlic. Your lab partners will be told.`][Math.min(3, toum - 1)], 3600); snd(g, 'crunch'); if (toum === 3) reward(g, I, 'sa.sw.toum', 8, 'Three spoons of toum'); }, { r: 1.1 });
  ik.light(x0 + W * 0.4, 1.6, z1 - 1.2, { color: '#ff7a3a', k: 3.5, dist: 6 });
}

// ---- Choong Man Chicken: Korean fried chicken, twice fried, snow onion on top, pickled radish on the side
function choongMan(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 12.5), 'plaster', '#f6c21c'), { x0, x1, z1, W, r } = T, nm = 'Choong Man Chicken';
  const S = serviceLine(ik, T, { bodyC: '#e0312b', body: 'plastic', top: 'wood', topC: '#c9a36d', boothC: '#e0312b', boothFC: '#c9a36d', menuC: '#ffd23a', heat: '#ffd27a', seatEnd: T.z1 - 2.7 - 4.7,
    menus: [['CHICKEN', [['Fried (original)', '13.99'], ['Snow onion', '15.99'], ['Garlic soy', '15.49'], ['Red hot pepper', '15.49'], ['Tikkudak (charcoal)', '16.99'], ['Half & half', '15.99']]], ['SIDES', [['Tteokbokki', '9.99'], ['Cheese balls', '6.99'], ['Fries', '4.50'], ['Pickled radish', 'free'], ['Rice', '2.00']]]],
    staff: { top: 1, say: ['Fried to order, so about fifteen minutes. Twice fried. It is worth it.', 'Snow onion is the one everybody posts. Sweet onion, white sauce, crunch underneath.', 'Radish is free. It resets your mouth between wings.', 'Tikkudak goes in the fryer and then over charcoal. Smoky.'] },
    regular: ['Half snow onion, half garlic soy. That is the correct order. I will not be taking questions.', 'We get a whole chicken for the group chat every Friday. It lasts four minutes.', 'The crunch is so loud my lecture recording picked it up.'],
    dress: (t) => { if (t.occ) { basket(ik, t.x, t.y, t.z - 0.15, r, '#c98f35', '#1c1c1f'); ik.cyl('matte', t.x - 0.25, t.y, t.z + 0.1, 0.05, 0.04, 0.035, { color: '#f4f1ea', seg: 10 }); cup(ik, t.x + 0.26, t.y, t.z + 0.05, '#f6c21c'); } } });
  // fryers on the back line
  for (let i = 0; i < 3; i++) { const x = x0 + 0.9 + i * 0.75; ik.box('steel', x - 0.3, 0.92, z1 - 0.8, x + 0.3, 1.02, z1 - 0.25, { color: '#c8ccd0' }); ik.box('matte', x - 0.25, 1.02, z1 - 0.75, x + 0.25, 1.025, z1 - 0.3, { color: '#b5852a' }); }
  steam(ik, [[x0 + 0.9, 1.05, z1 - 0.5], [x0 + 1.65, 1.05, z1 - 0.5], [x0 + 2.4, 1.05, z1 - 0.5]]);
  neon(ik, 'CHICKEN  +  BEER', 0, 2.8, 0.08, 0, '#ffd23a', 2.4, 0.36, { glow: 3 });
  pic(ik, x1 - 0.03, 2.05, 3.2, -Math.PI / 2, 1.8, 1.0, { bg: '#1a1030', frameC: '#111', glow: 1.3, draw: (g, Wc, Hc) => { const cs = ['#ff5fa2', '#5fd0ff', '#ffe14a', '#8aff8a', '#c08aff']; for (let i = 0; i < 5; i++) { g.fillStyle = cs[i]; const x = Wc * (0.14 + i * 0.18), h = Hc * (0.42 + (i % 2) * 0.06); g.beginPath(); g.arc(x, Hc * 0.82 - h, Hc * 0.06, 0, 7); g.fill(); g.fillRect(x - Hc * 0.05, Hc * 0.82 - h + Hc * 0.07, Hc * 0.1, h * 0.55); g.fillRect(x - Hc * 0.05, Hc * 0.82 - h * 0.4, Hc * 0.04, h * 0.4); g.fillRect(x + Hc * 0.01, Hc * 0.82 - h * 0.4, Hc * 0.04, h * 0.4); } g.fillStyle = '#fff'; g.font = `800 ${Hc * 0.09}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText('NOW PLAYING  ♪  M/V', Wc * 0.05, Hc * 0.94); } });
  const px = S.payX - 1.2;
  const chick = dish(ik, px, 1.05, S.cz - 0.1, [['b', 0.34, 0.05, 0.24, '#1c1c1f'], ['s', 0.06, '#c98f35', -0.09, 0.08, 0.03, 0.8], ['s', 0.06, '#c98f35', 0.03, 0.08, -0.04, 0.8], ['s', 0.06, '#b5802a', 0.1, 0.08, 0.05, 0.8], ['s', 0.055, '#c98f35', -0.02, 0.1, 0.06, 0.8], ['s', 0.09, '#fbfaf0', 0, 0.14, 0, 0.5]]);
  order(ik, 'cm-order', px, S.cz - 0.85, 'Order the snow onion chicken', { title: nm, flag: 'sa.cm.o', show: [chick],
    lines: ['Fifteen minutes later: a box of twice-fried chicken under a drift of sweet onion and white sauce. Everyone at the next table looks over.', 'Half and half this time. Garlic soy on the left, red hot on the right, no survivors.', 'The box is still warm. You are already planning the next one.'] });
  // the wing challenge at the end of the counter, bones in the bucket
  const wx = -S.cw / 2 + 1.0, bones = [];
  ik.cyl('steel', wx + 0.45, 1.05, S.cz - 0.1, 0.1, 0.08, 0.16, { color: '#c8ccd0', seg: 12 });
  for (let i = 0; i < 10; i++) bones.push(dyn(ik, new THREE.CylinderGeometry(0.008, 0.008, 0.09, 5), '#f2e8d0', wx + 0.45 + (i % 3 - 1) * 0.03, 1.2 + Math.floor(i / 3) * 0.012, S.cz - 0.1 + ((i * 7) % 5 - 2) * 0.012, { hide: true }));
  bones.forEach((b, i) => { b.rotation.z = 0.5 + i; b.rotation.x = i * 0.7; });
  const wings = []; for (let i = 0; i < 10; i++) { const m = dyn(ik, new THREE.SphereGeometry(0.04, 8, 6), i % 2 ? '#c98f35' : '#b3421e', wx - 0.2 + (i % 5) * 0.08, 1.1 + Math.floor(i / 5) * 0.05, S.cz - 0.12 + (i % 2) * 0.05); m.scale.set(1.3, 0.8, 1); wings.push(m); }
  ik.boxC('matte', wx - 0.04, 1.05, S.cz - 0.1, 0.5, 0.03, 0.26, { color: '#1c1c1f' });
  const cb = board(ik, x0 + 0.03, 2.05, S.cz - 1.5, Math.PI / 2, 1.5, 0.72, { lines: ['WING SPRINT', 'Ten wings. Nine seconds.', 'Bones in the bucket'], fg: '#ffd23a', bg: '#3a0d0d' });
  mash(ik, 'cm-wings', wx, S.cz - 0.85, 'Take the wing sprint', { n: 10, secs: 9, title: 'WING SPRINT', board: cb,
    onStart: () => { wings.forEach(m => { m.visible = true; }); bones.forEach(b => { b.visible = false; }); },
    onBite: (k) => { if (wings[k - 1]) wings[k - 1].visible = false; if (bones[k - 1]) bones[k - 1].visible = true; },
    onEnd: (win, secs, g, I) => {
      if (win) { toast(g, nm, `Ten wings, ${secs.toFixed(1)} seconds, ten clean bones. The fryer cook rings a little bell for you.`); snd(g, 'bell', 1320, 0.3); if (!reward(g, I, 'sa.cm.wings', 15, 'Wing sprint')) give(g, 2, 'Wing sprint', true); cb.set(['CLEAN BONES!', `${secs.toFixed(1)} seconds`, 'Have some radish']); }
      else { toast(g, nm, 'Time. Crunch is a commitment, and you ran out of it. Have a radish cube and regroup.'); cb.set(['OUT OF TIME', 'The crunch won', 'Press E to try again']); }
    } });
  // free radish
  const rx = x0 + 0.45, rz = S.cz - 3.2;
  ik.box('wood', x0 + 0.05, 0, rz - 0.4, x0 + 0.75, 0.9, rz + 0.4, { color: '#c9a36d', collide: true });
  ik.cyl('glass', rx, 0.9, rz, 0.14, 0.12, 0.2, { seg: 12 }); for (let i = 0; i < 14; i++) ik.boxC('matte', rx + (r() - 0.5) * 0.18, 0.91 + r() * 0.12, rz + (r() - 0.5) * 0.18, 0.03, 0.03, 0.03, { color: '#fbfaf0', ry: r() * 2 });
  sign(ik, 'RADISH: HELP YOURSELF', x0 + 0.03, 1.5, rz, Math.PI / 2, 1.0, 0.2, '#e0312b', '#ffffff');
  let rad = 0;
  ik.spot('cm-radish', x0 + 1.3, rz, 'Grab pickled radish', (g, s, I) => { rad++; toast(g, nm, ['Cold, sweet, crunchy cubes of radish. Your mouth resets to factory settings.', 'More radish. It is free and you are a student. This is your right.', `Cup ${rad} of radish. The staff refill the jar and look at you with something like awe.`][Math.min(2, rad - 1)], 3200); snd(g, 'crunch'); reward(g, I, 'sa.cm.rad', 4, 'Free radish'); }, { r: 1.1 });
}

// an animated light-up dance floor; hue(h) changes its colours, burst(s) speeds it up for a while
function danceFloor(ik, xa, za, xb, zb) {
  const nx = Math.max(4, Math.round((xb - xa) / 0.6)), nz = Math.max(4, Math.round((zb - za) / 0.6)), px = 8;
  const cv = document.createElement('canvas'); cv.width = nx * px; cv.height = nz * px; const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, zb - za), new THREE.MeshBasicMaterial({ map: tex, color: G('#ffffff', 1.4) }));
  fm.rotation.x = -Math.PI / 2; fm.position.set((xa + xb) / 2, 0.008, (za + zb) / 2); ik.root.add(fm);
  let hue = 20, beat = 0, acc = 0, fast = 0;
  const paint = () => { g2.fillStyle = '#05040a'; g2.fillRect(0, 0, cv.width, cv.height); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const wave = Math.sin(i * 0.9 + j * 0.6 - beat * 1.3), on = ((i + j + beat) % 3 === 0) || wave > 0.6; g2.fillStyle = on ? `hsl(${(hue + (((i >> 1) + (j >> 1) + beat) % 3) * 35) % 360}, 95%, ${50 + wave * 12}%)` : `hsl(${hue}, 60%, 9%)`; g2.fillRect(i * px + 1, j * px + 1, px - 2, px - 2); } tex.needsUpdate = true; };
  paint();
  ik.onUpdate((dt) => { acc += dt; fast = Math.max(0, fast - dt); if (acc > (fast > 0 ? 0.16 : 0.47)) { acc = 0; beat++; paint(); } });
  return { hue: (h) => { hue = h; paint(); }, burst: (s = 3) => { fast = s; } };
}
const tune = (g, notes, gap = 150, wave = 'triangle') => notes.forEach((n, i) => setTimeout(() => snd(g, 'blip', n, 0.2, wave, 0.12), i * gap));
// framed prints down the side walls: o.draw(g, W, H, i)
function art(ik, T, o) {
  let i = 0;
  for (const sd of o.side ? [o.side] : [-1, 1]) for (let z = o.from ?? 3; z < (o.to ?? T.z1 - 2); z += o.step || 2.6) { const k = i++; pic(ik, sd < 0 ? T.x0 + 0.03 : T.x1 - 0.03, o.y ?? 2.05, z, sd < 0 ? Math.PI / 2 : -Math.PI / 2, o.w || 0.8, o.h || 0.6, { bg: Array.isArray(o.bg) ? o.bg[k % o.bg.length] : o.bg, frameC: o.frameC, draw: (g, W, H) => o.draw(g, W, H, k) }); }
}
// a small stage across the back wall with a band on it; returns the stage lights (to pulse) and its front edge
function stage(ik, T, o = {}) {
  const { x0, x1, z1, H } = T, d = o.d || 2.6, xa = x0 + 0.4, xb = (o.xb ?? x1 - 0.4), zf = z1 - d, cols = o.cols || ['#ff3b6a', '#ffd23a', '#3ad0ff', '#8aff6a'];
  ik.box('wood', xa, 0, zf, xb, 0.4, z1 - 0.06, { color: '#2b1b12', collide: [0, 1.2] });
  ik.box('fabric', xa, 0.4, z1 - 0.12, xb, H - 0.2, z1 - 0.08, { color: o.curtain || '#5a1220' });
  ik.tube('metal', [xa, H - 0.35, zf + 0.3], [xb, H - 0.35, zf + 0.3], 0.03, 6, { color: '#1c1c1f' });
  const lamps = cols.map((c, i) => { const x = xa + (xb - xa) * (i + 0.5) / cols.length; ik.cyl('matte', x, H - 0.6, zf + 0.3, 0.09, 0.12, 0.22, { color: '#111', seg: 10 }); return dyn(ik, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12), c, x, H - 0.61, zf + 0.3, { glow: 2 }); });
  const cx = (xa + xb) / 2;
  // drums, an amp, an upright bass, mic stands
  ik.cyl('plastic', cx, 0.4, z1 - 0.9, 0.3, 0.3, 0.42, { color: '#c8102e', seg: 16 }); ik.cyl('plastic', cx - 0.5, 0.75, z1 - 0.8, 0.18, 0.18, 0.2, { color: '#f4f1ea', seg: 12 }); ik.cyl('chrome', cx + 0.5, 1.25, z1 - 0.8, 0.22, 0.22, 0.01, { color: '#c9a04a', seg: 14 }); ik.cyl('chrome', cx + 0.5, 0.4, z1 - 0.8, 0.012, 0.012, 0.85, { seg: 5 });
  ik.boxC('matte', xa + 0.6, 0.4, z1 - 0.6, 0.7, 0.6, 0.35, { color: '#1c1c1f' }); ik.boxC('fabric', xa + 0.6, 0.45, z1 - 0.79, 0.6, 0.5, 0.02, { color: '#6b5a3c' });
  ik.boxC('wood', xb - 0.7, 0.45, z1 - 0.6, 0.5, 0.95, 0.22, { color: '#8a5a36' }); ik.boxC('wood', xb - 0.7, 1.4, z1 - 0.6, 0.08, 0.7, 0.06, { color: '#2b1b12' });
  for (const x of [cx - 1.3, cx + 1.3]) { ik.cyl('chrome', x, 0.4, zf + 0.5, 0.012, 0.012, 1.15, { seg: 5 }); ik.cyl('matte', x, 1.55, zf + 0.5, 0.03, 0.025, 0.1, { color: '#111', seg: 8 }); ik.cyl('matte', x, 0.4, zf + 0.5, 0.14, 0.14, 0.02, { color: '#111', seg: 10 }); }
  (o.band || []).forEach((b, i) => ik.npc([cx - 1.3, cx + 1.3, cx][i % 3], [zf + 0.85, zf + 0.85, z1 - 1.5][i % 3], { ry: Math.PI, y: 0.4, pose: 'stand', name: b[0], say: b[1] }));
  let pulse = 0; ik.onUpdate((dt, t) => { pulse = Math.max(0, pulse - dt * 2); lamps.forEach((l, i) => { const k = 1.2 + pulse * 1.6 + Math.sin(t * 2 + i * 1.7) * 0.5; l.material.color.copy(G(cols[i], k)); }); });
  ik.light(cx, 3.0, zf - 0.6, { color: '#ffb0c0', k: 1.4, dist: 6 });
  return { zf, cx, xa, xb, hit: () => { pulse = 1; } };
}

// ---- Merry Ann's Diner: open all night, red stools, checker floor, the Stack, a clock that always says 3 am
function merryAnns(ik, T) {
  const { x0, x1, z1, W, H, r } = T, nm = 'Merry Ann\'s Diner';
  const B = barRoom(ik, T, { back: 2.8, kitchen: { potC: '#3b2416' }, body: 'plastic', bodyC: '#c8102e', top: 'steel', topC: '#d5d8dc', stoolC: '#c8102e', boothC: '#c8102e', boothFC: '#c8ccd0', tableC: '#f4f1ea', railC: '#c8ccd0', tvs: [], lightC: '#fff1dc',
    tender: { name: 'Cook', top: 1, say: ['Coffee? It is bottomless. So is the night.', 'The Stack: hash browns, eggs, sausage, gravy over all of it. Ask for it by name.', 'We never close. Not for snow, not for finals, not for anything.', 'After the bars let out, this counter is the whole campus.'] },
    regular: ['It is 3 am, I have an 8 am, and I regret nothing.', 'Every big decision of my college life was made in that corner booth.', 'Get the Stack. Then get a nap.'], regularName: 'Night owl',
    onSeat: (x, y, z, occ) => { if (occ) plate(ik, x, y, z, '#f2d16b', '#c98f45'); ik.cyl('matte', x - 0.02, y, z + 0.3, 0.04, 0.035, 0.09, { color: '#f4f1ea', seg: 10 }); },
    dress: (t) => { if (t.occ) plate(ik, t.x, t.y, t.z - 0.2, '#d9a85a', '#f2d16b'); ik.cyl('plastic', t.x - 0.28, t.y, t.z, 0.025, 0.03, 0.15, { color: '#c0392b', seg: 8 }); ik.cyl('plastic', t.x - 0.28, t.y, t.z + 0.08, 0.025, 0.03, 0.15, { color: '#f2b705', seg: 8 }); ik.boxC('chrome', t.x - 0.28, t.y, t.z - 0.12, 0.06, 0.1, 0.1, { color: '#c8ccd0' }); } });
  steam(ik, B.pots.slice(0, 2));
  const band = dyn(ik, new THREE.BoxGeometry(0.03, 0.06, z1 - 0.6), '#ff3b30', x0 + 0.04, H - 0.5, z1 / 2, { glow: 2 });
  sign(ik, 'OPEN 24 HOURS', -0.6, 2.75, z1 - 0.09, Math.PI, 2.6, 0.44, '#c8102e', '#ffffff', { glow: 1.25 });
  pic(ik, x0 + W * 0.2, 2.15, z1 - 0.09, Math.PI, 0.6, 0.6, { frame: 0.04, frameC: '#c8ccd0', bg: '#f4f1ea', draw: (g, Wc) => { const c = Wc / 2; g.strokeStyle = '#1c1c1f'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, Wc * 0.44, 0, 7); g.stroke(); for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(c + Math.cos(a * Math.PI / 6) * Wc * 0.36, c + Math.sin(a * Math.PI / 6) * Wc * 0.36); g.lineTo(c + Math.cos(a * Math.PI / 6) * Wc * 0.42, c + Math.sin(a * Math.PI / 6) * Wc * 0.42); g.stroke(); } g.lineWidth = 9; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Wc * 0.22, c); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(c, c); g.lineTo(c, c - Wc * 0.36); g.stroke(); g.fillStyle = '#c8102e'; g.font = `800 ${Wc * 0.09}px system-ui`; g.textAlign = 'center'; g.fillText('AM', c, c + Wc * 0.24); } });
  sign(ik, 'IT IS ALWAYS 3 AM HERE', x0 + W * 0.2, 1.7, z1 - 0.09, Math.PI, 1.3, 0.18, '#c8102e', '#ffffff');
  // the Stack at the last stool
  const sx = B.bx - 0.18, sz = B.zb - 0.48;
  const stack = dish(ik, sx, 1.08, sz, [['c', 0.16, 0.15, 0.014, '#f4f1ea'], ['c', 0.12, 0.12, 0.035, '#d9a85a', 0, 0.014], ['c', 0.105, 0.105, 0.03, '#7a4a2e', 0, 0.049], ['c', 0.11, 0.11, 0.02, '#fbfaf0', 0, 0.079], ['c', 0.045, 0.045, 0.014, '#f2b705', 0.02, 0.099, 0.01], ['c', 0.12, 0.1, 0.022, '#e8d9b0', 0, 0.105]]);
  const cb = board(ik, x1 - 2.6, 1.75, z1 - 0.09, Math.PI, 1.5, 0.66, { lines: ['THE STACK CHALLENGE', 'Twelve bites, nine seconds', 'Winners get a refill'], fg: '#ff5a4a' });
  order(ik, 'ma-order', B.bx - 0.85, sz - 1.5, 'Order the Stack', { title: nm, flag: 'sa.ma.o', show: [stack], after: () => stack.children.forEach(m => { m.visible = true; }),
    lines: ['Hash browns, sausage, two eggs, and gravy over the whole thing. It lands at the last stool with a thud.', 'Another Stack. The cook does not ask why. The cook never asks why.', 'You have a usual now. It is this. It will always be this.'] });
  mash(ik, 'ma-stack', B.bx - 0.85, sz, 'Take the Stack challenge', { n: 12, secs: 9, title: 'THE STACK CHALLENGE', board: cb,
    onStart: () => { stack.visible = true; stack.children.forEach(m => { m.visible = true; }); },
    onBite: (k) => { const left = 5 - Math.floor(k * 5 / 12); stack.children.forEach((m, i) => { if (i > 0) m.visible = i <= left; }); },
    onEnd: (win, secs, g, I) => {
      if (win) { toast(g, nm, `A clean plate in ${secs.toFixed(1)} seconds. The whole counter turns to look. The cook slides you a coffee.`); if (!reward(g, I, 'sa.ma.stack', 15, 'The Stack challenge')) give(g, 2, 'The Stack', true); cb.set(['CLEAN PLATE CLUB', `${secs.toFixed(1)} seconds`, 'Coffee is on the house']); }
      else { toast(g, nm, 'Time. The Stack has beaten better people than you, at later hours than this.'); cb.set(['THE STACK WINS', 'It usually does', 'Press E to try again']); }
    } });
  let cups = 0;
  ik.spot('ma-coffee', B.bx - 0.85, B.za + 0.5, 'Get a coffee refill', (g, s, I) => { cups++; snd(g, 'blip', 440 + cups * 20, 0.1); toast(g, nm, ['Hot, black, bottomless. Cup one.', 'Cup two. The night gets a little brighter.', 'Cup three. You can hear the fluorescent lights.', 'Cup four. You have outlined your entire thesis on a napkin.', `Cup ${cups}. You can see sound. The cook cuts you off, kindly, for ten minutes.`][Math.min(4, cups - 1)], 3400); if (cups === 4) reward(g, I, 'sa.ma.coffee', 8, 'Bottomless coffee'); }, { r: 1.1 });
  // the jukebox
  const jx = x0 + 0.55, jz = z1 - 0.5;
  ik.boxC('wood', jx, 0, jz, 0.8, 1.35, 0.5, { color: '#5a2a1a', collide: true }); ik.boxC('chrome', jx, 0.5, jz - 0.26, 0.6, 0.3, 0.02, { color: '#c8ccd0' });
  const arc = dyn(ik, new THREE.TorusGeometry(0.3, 0.05, 8, 18, Math.PI), '#ffd23a', jx, 1.0, jz - 0.24, { glow: 2.2 });
  const songs = [['Green Street Shuffle', '#ffd23a', [392, 494, 587, 494, 659, 587]], ['3 AM Hash Browns', '#ff5fa2', [330, 392, 440, 392, 330, 294]], ['Quad Day Sunburn', '#5fd0ff', [523, 659, 784, 659, 523, 784]], ['Unofficial Lullaby', '#8aff8a', [294, 349, 440, 523, 440, 349]]];
  let sk = 0;
  ik.spot('ma-juke', jx + 0.2, jz - 0.9, 'Play the jukebox', (g, s, I) => { const [name, c, notes] = songs[sk++ % songs.length]; arc.material.color.copy(G(c, 2.4)); band.material.color.copy(G(c, 2)); tune(g, notes); toast(g, 'Jukebox', `Now playing: "${name}". Someone in a booth starts drumming on the table.`, 3200); reward(g, I, 'sa.ma.juke', 5, 'Jukebox'); }, { r: 1.2 });
}

// ---- Black Dog Smoke & Ale House: the smoker out back, burnt ends that run out, six sauces and a long wait list
function blackDog(ik, T) {
  const { x0, x1, z1, W, H, r } = T, nm = 'Black Dog Smoke & Ale House';
  barRoom(ik, T, { back: 4.6, taps: 14, bodyC: '#2b1b12', stoolC: '#1c1c1f', boothC: '#2b1b12', glow: '#ffa040',
    tender: { top: 5, say: ['Burnt ends go fast. When the board says sold out, it means it.', 'Brisket smokes fourteen hours. We start it while you are asleep.', 'The wait is an hour on Fridays. Put your name in and take a walk.', 'Sauces are on the table. Start sweet. Work up.'] },
    regular: ['I got here at 4:45 for burnt ends. That is not early. That is strategy.', 'The sweet potato fries are a side dish the way the Quad is a lawn.', 'My out-of-town friends ask for this place by smell.'],
    dress: (t) => { for (let i = 0; i < 4; i++) ik.cyl('plastic', t.x - 0.3, t.y, t.z - 0.24 + i * 0.07, 0.022, 0.026, 0.15, { color: ['#7a2a12', '#d9a01c', '#5a1512', '#2b1b12'][i], seg: 7 }); if (t.occ) { ik.boxC('metal', t.x + 0.05, t.y, t.z - 0.15, 0.34, 0.015, 0.24, { color: '#8e9398' }); for (let i = 0; i < 5; i++) ik.boxC('matte', t.x + (r() - 0.5) * 0.2, t.y + 0.015, t.z - 0.15 + (r() - 0.5) * 0.12, 0.05, 0.04, 0.05, { color: '#3a1c10', ry: r() }); pint(ik, t.x + 0.28, t.y, t.z + 0.1, '#7a3a12'); } } });
  // the smoker
  const sx = x0 + W * 0.3, sz = z1 - 0.9;
  ik.cyl('metal', sx, 0.55, sz, 0.5, 0.5, 2.0, { color: '#141414', seg: 18, rz: Math.PI / 2, collide: false }); ik.solidBox(sx - 1.05, sz - 0.5, sx + 1.05, sz + 0.5, 0, 1.6);
  for (const s of [-1, 1]) ik.boxC('metal', sx + s * 0.7, 0, sz, 0.08, 1.0, 0.6, { color: '#1c1c1f' });
  ik.boxC('metal', sx + 1.3, 0.3, sz, 0.6, 0.7, 0.6, { color: '#141414' }); ik.boxC('glow', sx + 1.3, 0.45, sz - 0.305, 0.3, 0.2, 0.01, { color: G('#ff5a1a', 2.6) });
  ik.cyl('metal', sx - 0.7, 2.0, sz, 0.09, 0.09, H - 2.0, { color: '#141414', seg: 10 });
  const door = dyn(ik, new THREE.BoxGeometry(0.9, 0.5, 0.03), '#1c1c1f', sx - 0.1, 1.55, sz - 0.5, { metal: 0.7, rough: 0.5 }); door.geometry.translate(0, -0.25, 0); door.position.y = 1.8;
  const meat = dyn(ik, new THREE.BoxGeometry(0.7, 0.14, 0.3), '#3a1c10', sx - 0.1, 1.45, sz - 0.3, { hide: true });
  for (let i = 0; i < 7; i++) ik.cyl('wood', sx + 2.1 + (i % 3) * 0.2, 0.1 + Math.floor(i / 3) * 0.19, sz, 0.09, 0.09, 0.6, { color: '#6b4528', seg: 8, rx: Math.PI / 2 });
  steam(ik, [[sx - 0.7, H - 0.6, sz - 0.2], [sx + 1.3, 1.1, sz - 0.3], [sx, 2.1, sz - 0.4]]);
  const go = anim(ik); let open = false;
  ik.spot('bd-smoker', sx - 0.1, sz - 1.3, 'Peek in the smoker', (g, s, I) => { if (open) return; open = true; meat.visible = true; snd(g, 'thud'); go(0.5, (k) => { door.rotation.x = -k * 1.5; }, () => go(2.2, () => {}, () => go(0.5, (k) => { door.rotation.x = -(1 - k) * 1.5; }, () => { open = false; meat.visible = false; }))); toast(g, nm, ['A wall of hickory smoke. Inside: a brisket, black as the dog on the sign, fourteen hours in. Do not touch.', 'Still smoking. Still not yours. The pitmaster is watching you.', 'You just like the smell at this point. That is fair.'][Math.min(2, (s.n = (s.n || 0) + 1) - 1)], 4200); reward(g, I, 'sa.bd.smoke', 6, 'Peeked in the smoker'); }, { r: 1.3 });
  pic(ik, x1 - 0.03, 2.1, z1 - 2.0, -Math.PI / 2, 1.2, 0.9, { bg: '#d9c79a', frameC: '#1c1410', draw: (g, Wc, Hc) => { g.fillStyle = '#111'; g.beginPath(); g.ellipse(Wc * 0.48, Hc * 0.55, Wc * 0.24, Hc * 0.16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(Wc * 0.74, Hc * 0.4, Wc * 0.09, Hc * 0.11, 0, 0, 7); g.fill(); g.fillRect(Wc * 0.78, Hc * 0.4, Wc * 0.12, Hc * 0.08); g.beginPath(); g.ellipse(Wc * 0.68, Hc * 0.44, Wc * 0.035, Hc * 0.1, 0.3, 0, 7); g.fill(); g.fillRect(Wc * 0.3, Hc * 0.6, Wc * 0.05, Hc * 0.24); g.fillRect(Wc * 0.4, Hc * 0.6, Wc * 0.05, Hc * 0.24); g.fillRect(Wc * 0.56, Hc * 0.6, Wc * 0.05, Hc * 0.24); g.fillRect(Wc * 0.64, Hc * 0.6, Wc * 0.05, Hc * 0.24); g.lineWidth = Wc * 0.03; g.strokeStyle = '#111'; g.beginPath(); g.moveTo(Wc * 0.26, Hc * 0.5); g.quadraticCurveTo(Wc * 0.14, Hc * 0.4, Wc * 0.18, Hc * 0.26); g.stroke(); g.font = `800 ${Hc * 0.09}px Georgia, serif`; g.textAlign = 'center'; g.fillText('GOOD DOG. GOOD SMOKE.', Wc / 2, Hc * 0.95); } });
  // burnt ends: a board that counts down to sold out
  const bx = x1 - 2.45, bz = z1 - 3.4;
  const bb = board(ik, x0 + W * 0.72, 2.2, z1 - 0.09, Math.PI, 1.9, 0.9, { fg: '#ffb347', bg: '#1f2a24' });
  let left = 5, cool = 0; const show = () => bb.set(left > 0 ? ['BURNT ENDS', `${left} order${left === 1 ? '' : 's'} left today`, 'When they are gone, they are gone'] : ['BURNT ENDS', 'SOLD OUT', 'Next brisket is on the smoker']); show();
  const ends = dish(ik, x1 - 1.88, 1.08, z1 - 4.2, [['b', 0.36, 0.015, 0.26, '#8e9398'], ['b', 0.05, 0.045, 0.05, '#3a1c10', -0.08, 0.015, 0.02], ['b', 0.05, 0.045, 0.05, '#2b140c', 0, 0.015, -0.03], ['b', 0.05, 0.045, 0.05, '#3a1c10', 0.07, 0.015, 0.04], ['b', 0.05, 0.045, 0.05, '#4a2414', -0.02, 0.06, 0.01], ['b', 0.1, 0.03, 0.1, '#f4f1ea', 0.11, 0.015, -0.07]]);
  void bx; void bz;
  ik.onUpdate((dt, t, g) => { if (cool > 0) { cool -= dt; if (cool <= 0) { left = 5; show(); toast(g, nm, 'A fresh brisket comes off the smoker. Burnt ends are back on the board!', 3200); } } });
  ik.spot('bd-ends', x1 - 2.6, z1 - 4.2, 'Order burnt ends', (g, s, I) => {
    if (left <= 0) { toast(g, nm, 'Sold out. The bartender points at the board with real sympathy. Try again in a bit.', 3000); snd(g, 'thud'); return; }
    left--; ends.visible = true; show(); if (left === 0) cool = 25;
    toast(g, nm, left === 0 ? 'You got the LAST order of burnt ends. The person behind you makes a small, broken sound.' : `Burnt ends: bark on the outside, butter on the inside. ${left} left on the board.`);
    if (left === 0) { if (!reward(g, I, 'sa.bd.last', 12, 'The last burnt ends')) give(g, 2, 'Burnt ends', true); } else reward(g, I, 'sa.bd.ends', 6, 'Burnt ends');
  }, { r: 1.2 });
  const sb = board(ik, x0 + 0.03, 2.1, z1 - 3.0, Math.PI / 2, 1.5, 0.72, { fg: '#ffb347', bg: '#2b140c' });
  dare(ik, 'bd-sauce', x0 + 1.5, z1 - 3.0, 'Take the sauce flight dare', { x: x0 + 0.04, y: 1.42, z: z1 - 3.0, ry: Math.PI / 2, w: 1.0, title: 'SAUCE FLIGHT', flag: 'sa.bd.sauce', board: sb, stop: 'Dunk',
    levels: ['Sweet', 'Carolina mustard', 'Chipotle', 'Habanero', 'The Bite'], win: ['like barbecue candy.', 'tangy. Your jaw does a little dance.', 'smoke on smoke. Lovely.', 'your ears pop.', 'the dog on the sign nods at you. You are family now.'],
    burn: ['It went down the wrong way. A stranger pats your back.', 'You dunked the whole rib. Too much. Way too much.', 'You reach for your beer. It is empty. Disaster.'] });
}

// ---- Jupiter's Pizzeria & Billiards: pool tables under the planets, thin crust cut in squares
function jupiters(ik, T) {
  const { x0, x1, z1, W, H, r } = T, nm = 'Jupiter\'s', go = anim(ik);
  barRoom(ik, T, { back: Math.max(7.6, T.D * 0.52), seat: 'hightop', stoolC: '#f2b705', glow: '#c8a0ff', taps: 12,
    tender: { top: 2, say: ['Thin crust, cut in squares. Do not ask for wedges. We will know you are not from here.', 'Tables are free if they are open. Chalk is on the rail.', 'Planets on the ceiling are roughly to scale. Roughly.', 'The corner pocket on table two is tight. It builds character.'] },
    regular: ['Pizza, pool, and nobody asks about your GPA. Best night downtown.', 'I once ran the table here. Nobody saw. It still counts.', 'The fig and prosciutto pie. I think about it in lecture.'],
    dress: (t) => { if (t.occ) { ik.cyl('matte', t.x, t.y, t.z, 0.2, 0.2, 0.012, { color: '#d9a85a', seg: 16 }); ik.cyl('matte', t.x, t.y + 0.012, t.z, 0.18, 0.18, 0.006, { color: '#c0392b', seg: 16 }); pint(ik, t.x + 0.28, t.y, t.z - 0.1); } } });
  const pz = z1 - 3.3;
  pool(ik, 'jp-pool1', x0 + W * 0.27, pz, { go, H, title: 'TABLE ONE' });
  if (W > 7.5) pool(ik, 'jp-pool2', x0 + W * 0.68, pz, { go, H, title: 'TABLE TWO', felt: '#1f4f8a', cheer: 'The tight pocket! The bartender rings the bell.' });
  for (let i = 0; i < 5; i++) ik.cyl('wood', x0 + 0.12, 0.9, z1 - 1.4 - i * 0.12, 0.014, 0.008, 1.4, { color: '#c9a36d', seg: 6 });
  ik.box('wood', x0 + 0.02, 0.85, z1 - 2.1, x0 + 0.2, 0.95, z1 - 1.3, { color: '#2b1b12' });
  // the planets
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g2 = cv.getContext('2d');
  ['#c9a36d', '#e8d3a8', '#b5653a', '#e8c48a', '#a8763f', '#f2e2b0', '#b5562a', '#d9b06a'].forEach((c, i) => { g2.fillStyle = c; g2.fillRect(0, i * 8, 128, 8); }); g2.fillStyle = '#b3421e'; g2.beginPath(); g2.ellipse(84, 40, 12, 6, 0, 0, 7); g2.fill();
  const jt = new THREE.CanvasTexture(cv); jt.colorSpace = THREE.SRGBColorSpace;
  const jup = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ map: jt, roughness: 0.8, emissive: new THREE.Color('#5a3a1a'), emissiveMap: jt, emissiveIntensity: 0.9 })); jup.position.set(0, H - 0.85, z1 - 6.2); ik.root.add(jup);
  ik.tube('matte', [0, H, z1 - 6.2], [0, H - 0.3, z1 - 6.2], 0.006, 4, { color: '#111' });
  [['#9cc4e4', 0.16, -2.6, -4.6], ['#e85a3a', 0.12, 2.4, -7.2], ['#f2d16b', 0.22, 2.9, -4.2], ['#c9c9c9', 0.09, -1.4, -7.8], ['#5fd0c0', 0.18, -3.0, -1.6]].forEach(([c, R, dx, dz]) => { if (Math.abs(dx) < W / 2 - 0.4) { ik.geo('glow', new THREE.SphereGeometry(R, 14, 10), dx, H - 0.6 - R, z1 + dz, { color: G(c, 1.2) }); ik.tube('matte', [dx, H, z1 + dz], [dx, H - 0.6, z1 + dz], 0.005, 4, { color: '#111' }); } });
  let spin = 0.15, spins = 0; ik.onUpdate((dt) => { spin = Math.max(0.15, spin - dt * 1.2); jup.rotation.y += dt * spin; });
  ik.spot('jp-spin', 0, z1 - 6.2, 'Spin Jupiter', (g, s, I) => { spin = 6; spins++; snd(g, 'whoosh'); toast(g, nm, ['You jump and give Jupiter a spin. A day on Jupiter is ten hours; you just made it four seconds.', 'The Great Red Spot comes around again and, you swear, winks.', 'A bartender yells "Leave the gas giant alone!" with no real anger.'][Math.min(2, spins - 1)], 3600); reward(g, I, 'sa.jp.spin', 6, 'Spun Jupiter'); }, { r: 1.2 });
  neon(ik, 'PIZZA  ·  BILLIARDS', 0, H - 0.7, z1 - 0.09, Math.PI, '#ffd23a', Math.min(W - 2, 3.6), 0.42, { glow: 3 });
  const pie = dish(ik, x1 - 1.88, 1.08, 2.6, [['c', 0.2, 0.2, 0.012, '#d9a85a'], ['c', 0.185, 0.185, 0.008, '#c0392b', 0, 0.01], ['c', 0.17, 0.17, 0.006, '#f2d9a0', 0, 0.016], ['c', 0.025, 0.025, 0.006, '#8a1c12', 0.06, 0.022, 0.04], ['c', 0.025, 0.025, 0.006, '#8a1c12', -0.07, 0.022, -0.03], ['c', 0.025, 0.025, 0.006, '#8a1c12', 0.01, 0.022, -0.09]]);
  order(ik, 'jp-order', x1 - 2.6, 2.6, 'Order a thin-crust pizza', { title: nm, flag: 'sa.jp.o', show: [pie], lines: ['Cracker-thin crust, sausage, cut in squares. The corner pieces are the prize.', 'Another pie. You eat the middle squares first like a civilised person.', 'They put your order in when you chalk your cue now.'] });
}

// ---- Blind Pig Brewpub: copper kettles behind the glass, a long row of taps, and trivia night
const TRIVIA = [['What do you answer when someone yells "I-L-L"?', 'Go team!', 'I-N-I!', 'Oskee!', 1], ['The Morrow Plots, the oldest experimental field in the Americas, grow mostly what?', 'Corn', 'Soybeans', 'Pumpkins', 0], ['Which library was built underground so it would not shade the Morrow Plots?', 'Grainger', 'Main Library', 'The Undergraduate Library', 2],
  ['Mosaic, the first popular web browser, was written at which campus centre?', 'NCSA', 'Beckman Institute', 'The ARC', 0], ['Red Grange, the Galloping Ghost, wore which number?', '50', '77', '1', 1], ['In the film 2001, where does HAL 9000 say he became operational?', 'Urbana, Illinois', 'Palo Alto, California', 'Cambridge, Massachusetts', 0],
  ['Which Quad building has the big dome?', 'Lincoln Hall', 'Foellinger Auditorium', 'The English Building', 1], ['What rings out from the tower of Altgeld Hall?', 'A foghorn', 'The chimes', 'A cuckoo clock', 1], ['Which statue greets you with open arms at Green and Wright?', 'The Alma Mater', 'The Thinker', 'Red Grange', 0], ['What are the Illini colours?', 'Maroon and gold', 'Scarlet and grey', 'Orange and blue', 2]];
function blindPig(ik, T) {
  const { x0, x1, z1, W, H, r } = T, nm = 'Blind Pig Brewpub';
  barRoom(ik, T, { back: 6.6, taps: 16, bodyC: '#3b2416', topC: '#6b4a2f', stoolC: '#2f5d3a', boothC: '#2f5d3a', glow: '#ffb46a',
    tender: { top: 3, say: ['Twenty-odd taps, and the ones on the left we brewed in the back.', 'Trivia is in the back room. The host takes it very seriously.', 'A flight is four small pours. Good way to find your beer.', 'Beer garden is out back when it is warm. In Illinois that is about six days.'] },
    regular: ['Our trivia team is called "Morrow Plot Twist". We have never won.', 'The stout here got me through a Champaign winter.', 'Ask what is on cask. Then nod like you know what that means.'] });
  // the brewhouse behind glass on the back wall
  const ka = x0 + 0.5, kb = x0 + W * 0.5;
  for (let x = ka + 0.7, i = 0; x < kb - 0.4; x += 1.4, i++) { ik.cyl('metal', x, 0.3, z1 - 0.85, 0.5, 0.5, 1.7, { color: '#b5713a', seg: 18 }); ik.geo('metal', new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), x, 2.0, z1 - 0.85, { color: '#b5713a', scale: [1, 0.6, 1] }); ik.cyl('metal', x, 2.3, z1 - 0.85, 0.06, 0.06, H - 2.3, { color: '#b5713a', seg: 8 }); for (let k = 0; k < 3; k++) ik.cyl('steel', x + (k - 1) * 0.3, 0, z1 - 0.85, 0.04, 0.04, 0.3, { seg: 6 }); }
  ik.box('glass', ka, 0, z1 - 1.6, kb, H - 0.3, z1 - 1.58, { collide: true }); ik.box('wood', ka, 0, z1 - 1.62, kb, 0.12, z1 - 1.56, { color: '#3b2416' }); ik.box('wood', ka, H - 0.42, z1 - 1.62, kb, H - 0.3, z1 - 1.56, { color: '#3b2416' });
  sign(ik, 'BREWED RIGHT HERE', (ka + kb) / 2, H - 0.36, z1 - 1.63, Math.PI, 1.8, 0.2, '#3b2416', '#ffcf7a');
  ik.light((ka + kb) / 2, 2.2, z1 - 1.0, { color: '#ffb46a', k: 3, dist: 5 });
  // trivia: the host, the board, pads on the floor
  const hx = x1 - 1.3, hz = z1 - 1.2, tb = board(ik, x1 - 2.2, 2.3, z1 - 0.09, Math.PI, 3.2, 1.3, { px: 256, fg: '#ffd27a', bg: '#1f2a24' });
  ik.boxC('wood', hx, 0, hz, 0.7, 1.05, 0.45, { color: '#3b2416', collide: true });
  ik.npc(hx, hz + 0.5, { ry: Math.PI, pose: 'stand', name: 'Trivia host', look: STAFF(0, 1), say: ['Welcome to trivia night! Press E at my podium for a question.', 'No phones. I can see you. I can always see you.', 'Winner gets a pitcher and eternal glory. Mostly the pitcher.'] });
  trivia(ik, 'bp-trivia', { hx, hz: hz - 0.75, board: tb, title: 'TRIVIA NIGHT', qs: TRIVIA, pads: [[x1 - 1.4, z1 - 4.2], [x1 - 2.8, z1 - 4.2], [x1 - 4.2, z1 - 4.2]] });
  // a flight at the bar
  const fl = dish(ik, x1 - 1.88, 1.08, 2.7, [['b', 0.42, 0.02, 0.1, '#6b4a2f'], ['c', 0.03, 0.026, 0.09, '#e8c05a', -0.15, 0.02], ['c', 0.03, 0.026, 0.09, '#c47a1c', -0.05, 0.02], ['c', 0.03, 0.026, 0.09, '#7a3a12', 0.05, 0.02], ['c', 0.03, 0.026, 0.09, '#1a0f08', 0.15, 0.02]]);
  order(ik, 'bp-flight', x1 - 2.6, 2.7, 'Order a flight of four', { title: nm, flag: 'sa.bp.o', show: [fl], lines: ['Four small pours on a paddle: a pilsner, an amber, a brown and a stout as dark as a January 8 am.', 'Round two: a sour that makes your face fold in half, and you love it.', 'The bartender lines up four more and says, "These are the weird ones."'] });
  darts(ik, 'bp-darts', x0 + 0.03, 1.75, z1 - 3.2, Math.PI / 2, x0 + 2.0, z1 - 3.2, { bull: 'The trivia host pauses mid-question to clap.' });
  void r;
}

// ---- Brothers Bar & Grill: wall-to-wall screens, wings, and a dance floor that lights up
function brothers(ik, T) {
  const { x0, x1, z1, W, H } = T, nm = 'Brothers';
  const B = barRoom(ik, T, { back: 6.4, seat: 'hightop', stoolC: '#c8102e', bodyC: '#1c1c1f', topC: '#3a3d40', glow: '#ff5a4a', taps: 12, tvs: [3.2, 6.4, 9.6].filter(z => z < z1 - 6.6),
    tender: { top: 1, say: ['Wings are the thing. Wing Night, the line is out the door.', 'Dance floor opens up after ten. The DJ takes requests. Mostly.', 'Game is on every screen. Pick a direction and look.', 'You have to be 19 to get in and 21 to do anything interesting.'] },
    regular: ['We came for one drink at nine. It is now a different day.', 'Somebody always requests the same song. Tonight it is me.', 'Wings first. Then dancing. Never the other way round.'],
    dress: (t) => { if (t.occ) { ik.boxC('plastic', t.x, t.y, t.z, 0.26, 0.04, 0.18, { color: '#c8102e' }); for (let i = 0; i < 4; i++) ik.geo('matte', new THREE.SphereGeometry(0.035, 7, 5), t.x - 0.07 + i * 0.05, t.y + 0.06, t.z + (i % 2) * 0.04 - 0.02, { color: '#c0561e', scale: [1.3, 0.8, 1] }); pint(ik, t.x + 0.25, t.y, t.z - 0.12); } } });
  for (const z of [3.0, 5.6, 8.2]) if (z < z1 - 6.6) tv(ik, x0 + 0.04, 2.6, z, Math.PI / 2, 1.3, 'scores', Math.round(z) + 3);
  const fa = x0 + 0.6, fb = x1 - 0.6, fz = B.zBack + 0.5, fz1 = z1 - 1.3, F = danceFloor(ik, fa, fz, fb, fz1);
  const djx = 0; ik.boxC('matte', djx, 0, z1 - 0.7, 2.2, 1.05, 0.7, { color: '#141213', collide: true }); ik.boxC('glow', djx, 0.2, z1 - 1.06, 2.0, 0.6, 0.01, { color: G('#ff2a4a', 1.6) });
  for (const s of [-1, 1]) { ik.cyl('matte', djx + s * 0.5, 1.05, z1 - 0.7, 0.17, 0.17, 0.03, { color: '#1c1c1f', seg: 16 }); ik.boxC('matte', djx + s * 1.6, 0, z1 - 0.5, 0.6, 1.5, 0.5, { color: '#1c1c1f', collide: true }); ik.cyl('matte', djx + s * 1.6, 0.7, z1 - 0.76, 0.2, 0.2, 0.02, { color: '#333', seg: 14, rx: Math.PI / 2 }); }
  ik.npc(djx, z1 - 0.25, { ry: Math.PI, pose: 'serve', name: 'DJ', look: STAFF(0, 1), say: ['Requests? Press E at the booth. I play what I want, but I listen.', 'When the floor goes orange and blue, you have to dance. House rule.'] });
  neon(ik, 'BROTHERS', 0, H - 0.75, z1 - 0.09, Math.PI, '#ff3b30', 2.8, 0.5, { glow: 3.2 });
  const ball = dyn(ik, new THREE.IcosahedronGeometry(0.28, 1), '#dfe6ee', 0, H - 0.6, (fz + fz1) / 2, { metal: 1, rough: 0.15 }); ik.onUpdate((dt) => { ball.rotation.y += dt * 0.8; });
  const songs = [['an Illini fight-song remix', 20], ['a throwback everyone knows every word to', 300], ['something with a lot of bass', 200], ['the slow one. Phones go up.', 270], ['"the one from freshman year"', 130]];
  let sk = 0;
  ik.spot('br-dj', djx, z1 - 1.6, 'Request a song', (g, s, I) => { const [name, hue] = songs[sk++ % songs.length]; F.hue(hue); F.burst(4); tune(g, [262, 330, 392, 523, 392, 523], 120, 'square'); toast(g, 'DJ booth', `The DJ nods and drops ${name}. The floor changes colour and the room gets louder.`, 3600); reward(g, I, 'sa.br.dj', 6, 'Song request'); }, { r: 1.2 });
  meter(ik, 'br-dance', 0, (fz + fz1) / 2, 'Bust a move on the beat', { x: x0 + 0.04, y: 1.6, z: (fz + fz1) / 2, ry: Math.PI / 2, w: 1.2, title: 'HIT THE BEAT', stop: 'Now!', r: 1.6,
    onResult: (grade, u, g, I) => { F.burst(grade === 2 ? 5 : 1.5); if (grade === 2) { toast(g, nm, 'Right on the beat. A circle opens around you. Somebody yells "I-L-L!" and the whole floor answers.'); if (!reward(g, I, 'sa.br.dance', 12, 'Owned the dance floor')) give(g, 2, 'Dance floor', true); } else if (grade === 1) toast(g, nm, 'Close to the beat. Your friends cheer anyway. That is what friends are for.', 3000); else toast(g, nm, 'You danced to a different song than the one playing. Bold. Unique. Alone.', 3000); } });
  const wings = dish(ik, x1 - 1.88, 1.08, 2.7, [['b', 0.3, 0.04, 0.2, '#c8102e'], ['s', 0.04, '#c0561e', -0.08, 0.07, 0.02, 0.8], ['s', 0.04, '#b5481a', 0, 0.07, -0.03, 0.8], ['s', 0.04, '#c0561e', 0.08, 0.07, 0.03, 0.8], ['s', 0.04, '#c0561e', 0.02, 0.1, 0.02, 0.8], ['b', 0.02, 0.015, 0.12, '#5aa83a', 0.12, 0.04, -0.05]]);
  order(ik, 'br-wings', x1 - 2.6, 2.7, 'Order a basket of wings', { title: nm, flag: 'sa.br.o', show: [wings], lines: ['A basket of buffalo wings, celery nobody will eat, and a stack of napkins that will not be enough.', 'Round two: garlic parmesan. Your fingers are a lost cause.', 'The bartender just says "the usual?" and you feel seen.'] });
}

// ---- Seven Saints: sliders by the flight, a whiskey wall, seven windows to light
function sevenSaints(ik, T) {
  const { x0, x1, z1, W, H } = T, nm = 'Seven Saints';
  const B = barRoom(ik, T, { back: 3.4, glow: '#ffb040', bodyC: '#2b1b12', stoolC: '#7a1f2b', boothC: '#7a1f2b', taps: 8,
    tender: { top: 2, say: ['Sliders come by the flight. Pick three, or do not pick and get all of them.', 'The whiskey list is longer than your reading list. More fun, too.', 'Named for seven saints. We light a window for each. Go on, try it.', 'The Saint is the house burger. Start there.'] },
    regular: ['Three sliders is a snack. Six is dinner. Seven is a story.', 'I bring every visiting relative here. They all order the sweet potato fries.', 'Light all seven windows and see what happens. I am not telling.'],
    dress: (t) => { if (t.occ) { ik.boxC('wood', t.x, t.y, t.z - 0.1, 0.4, 0.02, 0.14, { color: '#8a5a36' }); for (let i = 0; i < 3; i++) { ik.cyl('matte', t.x - 0.13 + i * 0.13, t.y + 0.02, t.z - 0.1, 0.045, 0.045, 0.05, { color: '#c98a45', seg: 10 }); ik.cyl('matte', t.x - 0.13 + i * 0.13, t.y + 0.04, t.z - 0.1, 0.048, 0.048, 0.012, { color: '#5a3320', seg: 10 }); } pint(ik, t.x + 0.26, t.y, t.z + 0.15, '#a8641c'); } } });
  // seven windows down the right wall
  const cols = ['#ff5a4a', '#ffb347', '#ffe14a', '#6adf7a', '#5fd0ff', '#8a7aff', '#ff7ad0'], wins = [], z0 = 2.0, dz = Math.min(1.5, (z1 - 3.4) / 7);
  cols.forEach((c, i) => { const z = z0 + i * dz; ik.box('wood', x0 + 0.02, 1.9, z - 0.3, x0 + 0.05, 3.0, z + 0.3, { color: '#1c1410' }); const g = new THREE.PlaneGeometry(0.5, 1.0); const m = dyn(ik, g, c, x0 + 0.06, 2.45, z, { glow: 0.25 }); m.rotation.y = Math.PI / 2; wins.push(m); });
  let lit = 0;
  once(ik, (g, I) => { lit = Math.min(7, I.flags['sa.ss.lit'] || 0); wins.forEach((m, i) => m.material.color.copy(G(cols[i], i < lit ? 2.2 : 0.25))); });
  cols.forEach((c, i) => ik.spot('ss-win' + i, x0 + 1.0, z0 + i * dz, 'Light the window', (g, s, I) => {
    if (i < lit) { toast(g, nm, 'This one is already glowing.', 1800); return; }
    if (i > lit) { toast(g, nm, 'They light in order, from the door back. Find the first dark one.', 2600); return; }
    lit++; I.setFlag('sa.ss.lit', lit); wins[i].material.color.copy(G(c, 2.2)); snd(g, 'bell', 440 * Math.pow(1.122, i), 0.3);
    if (lit === 7) { toast(g, nm, 'All seven windows are lit. The whole bar goes quiet, then cheers. The bartender pours one for the saints.'); give(g, 15, 'Lit all seven saints'); snd(g, 'success'); } else { toast(g, nm, `Window ${lit} of seven glows. ${7 - lit} to go.`, 2400); give(g, 1, 'Seven Saints', true); }
  }, { r: 0.7 }));
  neon(ik, 'Seven Saints', -0.5, H - 0.8, z1 - 0.09, Math.PI, '#ffb347', 2.6, 0.5, { glow: 3, font: '"Brush Script MT", "Segoe Script", cursive' });
  // the seven-slider run at the end of the bar
  const sx = B.bx - 0.2, sz = B.zb - 0.5, sl = [];
  ik.boxC('wood', sx, 1.08, sz - 0.3, 0.16, 0.02, 1.0, { color: '#8a5a36' });
  for (let i = 0; i < 7; i++) { const grp = new THREE.Group(); grp.position.set(sx, 1.1, sz - 0.72 + i * 0.14); ik.root.add(grp); dyn(ik, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), '#c98a45', 0, 0.025, 0, { parent: grp }); dyn(ik, new THREE.CylinderGeometry(0.053, 0.053, 0.014, 10), '#5a3320', 0, 0.03, 0, { parent: grp }); sl.push(grp); }
  const cb = board(ik, x0 + W * 0.3, 1.9, z1 - 0.09, Math.PI, 1.6, 0.7, { lines: ['THE SEVEN', 'Seven sliders, ten seconds', 'One for each saint'], fg: '#ffb347' });
  mash(ik, 'ss-seven', B.bx - 0.85, sz - 0.3, 'Take on The Seven (sliders)', { n: 14, secs: 10, title: 'THE SEVEN', board: cb,
    onStart: () => sl.forEach(m => { m.visible = true; }), onBite: (k) => sl.forEach((m, i) => { m.visible = i >= Math.floor(k / 2); }),
    onEnd: (win, secs, g, I) => { if (win) { toast(g, nm, `Seven sliders in ${secs.toFixed(1)} seconds. A saintly performance. You are gently offered water.`); if (!reward(g, I, 'sa.ss.seven', 15, 'The Seven')) give(g, 2, 'The Seven', true); cb.set(['SAINTHOOD', `${secs.toFixed(1)} seconds`, 'Seven for seven']); } else { toast(g, nm, 'Time. You made it partway to sainthood. The rest go in a box.'); cb.set(['NOT TODAY', 'The sliders remain', 'Press E to try again']); } } });
}

// ---- Rose Bowl Tavern: Urbana's music bar. A band every night, and room for one more on stage
function roseBowl(ik, T) {
  const { x0, x1, z1, W, H } = T, nm = 'Rose Bowl Tavern';
  barRoom(ik, T, { back: 6.8, glow: '#ff8a6a', stoolC: '#5a1220', boothC: '#5a1220', taps: 10,
    tender: { top: 5, say: ['Live music every single night. Has been for longer than you have been alive.', 'Country, jazz, bluegrass, whatever walks in with an instrument.', 'Tip the band. They can see the jar from the stage.', 'Dance floor is right there. Nobody here is judging. Much.'] },
    regular: ['I came for one set in 1998. I am still here.', 'Monday is big band night. Seventeen horns in a room this size.', 'Best sound in Urbana is that screen door closing behind you.'] });
  const S = stage(ik, T, { band: [['Fiddle player', ['We take requests if we know it. We know about nine songs.', 'Hop up for a tune. E at the mic. We will follow you.']], ['Bass player', ['I just play the low ones.', 'If you clap, clap on two and four. Please.']], ['Drummer', ['One, two, one two three four!']]] });
  for (let x = S.xa + 0.4, i = 0; x < S.xb - 0.2; x += 0.5, i++) ik.geo('glow', new THREE.SphereGeometry(0.035, 6, 5), x, H - 0.25, S.zf - 0.1, { color: G(['#ff5a4a', '#ffe14a', '#6adf7a', '#5fd0ff'][i % 4], 2) });
  ik.box('oak', x0 + 0.8, 0.002, S.zf - 3.4, x1 - 2.6, 0.006, S.zf - 0.2, { color: '#b08a62' });
  neon(ik, 'LIVE MUSIC NIGHTLY', -0.2, H - 0.55, S.zf + 0.2, Math.PI, '#ff5a8a', 3.0, 0.36, { glow: 3 });
  riff(ik, 'rb-sit', S.cx, S.zf - 0.7, 'Sit in with the band', { title: nm, go: 'Play the next note', notes: [392, 440, 494, 587, 659, 587, 494, 587, 784, 659, 587, 392], onNote: () => S.hit(),
    cheers: ['You land the last note and the band comes in behind you. The whole bar claps on two and four. Mostly.', 'An encore! The fiddle player tips her hat at you.', 'You are in the band now. Rehearsal is never. Gigs are nightly.'] });
  ik.cyl('glass', S.xa + 1.6, 0.4, S.zf + 0.2, 0.1, 0.09, 0.22, { seg: 12 }); sign(ik, 'TIPS', S.xa + 1.6, 0.25, S.zf - 0.01, Math.PI, 0.4, 0.16, '#1c1410', '#ffd27a');
  let tips = 0;
  ik.spot('rb-tip', S.xa + 1.6, S.zf - 0.7, 'Tip the band (1 acorn)', (g, s, I) => { const f = g.fun && g.fun.s; if (f && f.pts >= 1) { f.pts -= 1; if (g.fun.save) g.fun.save(); } tips++; S.hit(); tune(g, [523, 659, 784, 1047, 784, 1047], 110); toast(g, nm, ['The acorn rattles in the jar. The band plays a flourish just for you.', 'Another acorn. The drummer does a little fill and points at you with a stick.', `Tip number ${tips}. They dedicate the next one "to our friend by the jar".`][Math.min(2, tips - 1)], 3400); reward(g, I, 'sa.rb.tip', 5, 'Tipped the band'); }, { r: 1.0 });
  const gigs = ['MON  The Morrow Plotters (big band)', 'TUE  Corn Belt Revival (bluegrass)', 'WED  Open stage: bring an instrument', 'THU  The Boneyard Creek Ramblers', 'FRI  Alma and the Otters (honky-tonk)', 'SAT  The Quad Squirrels (swing)', 'SUN  Gospel brunch, then jazz'];
  pic(ik, x0 + 0.03, 1.9, S.zf - 2.2, Math.PI / 2, 1.5, 1.2, { bg: '#1f2a24', frameC: '#3b2416', draw: (g, Wc, Hc) => { g.fillStyle = '#ffd27a'; g.textAlign = 'left'; g.font = `800 ${Hc * 0.1}px "Chalkboard SE", "Comic Sans MS", cursive`; g.fillText('THIS WEEK', Wc * 0.06, Hc * 0.12); g.font = `400 ${Hc * 0.058}px "Chalkboard SE", "Comic Sans MS", cursive`; g.fillStyle = '#efe9dc'; gigs.forEach((s, i) => g.fillText(s, Wc * 0.06, Hc * (0.26 + i * 0.105))); } });
  let gk = 0; ik.spot('rb-gigs', x0 + 1.2, S.zf - 2.2, 'Read the gig board', (g) => toast(g, 'This week at the Rose Bowl', gigs[gk++ % gigs.length], 3200), { r: 1.1 });
}

// ---- Esquire Lounge: peanuts by the barrel, shells on the floor, a pool table in the back
function esquire(ik, T) {
  const { x0, x1, z1, W, H, r } = T, nm = 'Esquire Lounge', go = anim(ik);
  barRoom(ik, T, { back: 6.2, glow: '#ffc27a', stoolC: '#3b2416', boothC: '#2f4a3a', taps: 10,
    tender: { top: 4, say: ['Peanuts are free. Shells go on the floor. Yes, really. It is tradition.', 'Pool table is in the back. Winner holds the table.', 'Professors drink here. Do not make it weird.', 'The pizza is better than it has any right to be.'] },
    regular: ['I graded forty midterms in this booth. The shells helped.', 'You have not lived in Champaign until you have crunched across this floor.', 'I taught my kid to shoot pool on that table. She beats me now.'] });
  for (let i = 0; i < 170; i++) { const x = x0 + 0.4 + r() * (W - 2.6), z = 1.4 + r() * (z1 - 2.2); if (Math.abs(x) < 0.7 && z < 2) continue; ik.boxC('matte', x, 0.001, z, 0.03 + r() * 0.02, 0.008, 0.015, { color: ['#c9a36d', '#b08a5a', '#d9b98a'][i % 3], ry: r() * 3 }); }
  pool(ik, 'eq-pool', x0 + W * 0.3, z1 - 3.0, { go, H, cheer: 'Winner holds the table. That is you.' });
  const bx = x1 - 3.0, bz = z1 - 1.2;
  ik.cyl('wood', bx, 0, bz, 0.38, 0.33, 0.9, { color: '#6b4528', seg: 16, collide: true }); for (const y of [0.15, 0.75]) ik.cyl('metal', bx, y, bz, 0.385, 0.385, 0.04, { color: '#3a3d40', seg: 16, open: true }); ik.cyl('matte', bx, 0.88, bz, 0.34, 0.34, 0.03, { color: '#c9a36d', seg: 14 });
  sign(ik, 'FREE PEANUTS · SHELLS ON THE FLOOR', bx, 1.9, z1 - 0.09, Math.PI, 2.2, 0.26, '#2b1b12', '#ffd27a');
  neon(ik, 'Esquire', x0 + W * 0.3, H - 0.8, z1 - 0.09, Math.PI, '#7ed39a', 2.0, 0.5, { glow: 3, font: '"Brush Script MT", "Segoe Script", cursive' });
  const piles = []; for (let i = 0; i < 6; i++) { const m = dyn(ik, new THREE.SphereGeometry(0.16, 8, 5), '#c9a36d', bx - 0.9 + (i % 3) * 0.35, 0.0, bz - 0.9 - Math.floor(i / 3) * 0.4, { hide: true }); m.scale.y = 0.18; piles.push(m); }
  let nuts = 0;
  ik.spot('eq-nuts', bx - 0.7, bz - 0.3, 'Grab a handful of peanuts', (g, s, I) => { nuts++; if (piles[(nuts - 1) % 6]) piles[(nuts - 1) % 6].visible = true; snd(g, 'crunch'); toast(g, nm, ['You crack a handful and drop the shells on the floor. It feels wrong. It feels great.', 'More peanuts. The crunch underfoot is the house music.', 'A professor at the bar nods at your shell technique.', `Handful ${nuts}. You have personally re-carpeted this corner.`][Math.min(3, nuts - 1)], 3200); if (nuts === 3) reward(g, I, 'sa.eq.nuts', 8, 'Shells on the floor'); }, { r: 1.1 });
  darts(ik, 'eq-darts', x0 + 0.03, 1.75, z1 - 5.4, Math.PI / 2, x0 + 2.0, z1 - 5.4, { bull: 'A professor says "statistically unlikely" and buys you a soda.' });
}

// ---- Cowboy Monkey: a band at the back, salsa night on the floor, and a monkey in a hat keeping watch
function cowboyMonkey(ik, T) {
  const { x0, x1, z1, W, H } = T, nm = 'Cowboy Monkey';
  barRoom(ik, T, { back: 7.2, seat: 'hightop', glow: '#ffb040', stoolC: '#b5562a', taps: 10,
    tender: { top: 2, say: ['Salsa night is Wednesday. The lesson is free and nobody is good at first.', 'Patio is out back. Best one downtown, when Illinois allows it.', 'Fish tacos and something with lime. That is the order.', 'Yes, there is a monkey. Yes, he has a hat. No further questions.'] },
    regular: ['I learned to salsa here. I also learned I cannot salsa here.', 'The band goes on at ten. The floor fills at ten-oh-one.', 'Count it with me: one, two, three... five, six, seven.'] });
  const S = stage(ik, T, { d: 2.2, curtain: '#7a3a12', cols: ['#ff7a2a', '#ffd23a', '#ff3b6a', '#ffb347'], band: [['Conga player', ['Listen for the clave. Two, then three.', 'If you lose the beat, just smile. Works every time.']], ['Singer', ['Everybody on the floor! Basic step!', 'You in the back: yes, you. Come dance.']]] });
  const fa = x0 + 0.8, fb = x1 - 2.6, fz0 = S.zf - 3.6, fz1 = S.zf - 0.3, fx = (fa + fb) / 2, fz = (fz0 + fz1) / 2;
  ik.box('oak', fa, 0.002, fz0, fb, 0.008, fz1, { color: '#c9a36d' });
  neon(ik, 'SALSA NIGHT', -0.2, H - 0.55, S.zf + 0.2, Math.PI, '#ffb347', 2.6, 0.36, { glow: 3 });
  pic(ik, x0 + 0.03, 2.0, fz0 - 1.3, Math.PI / 2, 1.1, 1.2, { bg: '#f2d9a0', frameC: '#3b2416', frame: 0.06, draw: (g, Wc, Hc) => {
    g.fillStyle = '#6b4528'; g.beginPath(); g.arc(Wc * 0.5, Hc * 0.55, Wc * 0.22, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(Wc * (0.5 + s * 0.24), Hc * 0.52, Wc * 0.08, 0, 7); g.fill(); }
    g.fillStyle = '#e8c9a0'; g.beginPath(); g.ellipse(Wc * 0.5, Hc * 0.6, Wc * 0.15, Hc * 0.12, 0, 0, 7); g.fill(); g.fillStyle = '#1c1410'; for (const s of [-1, 1]) { g.beginPath(); g.arc(Wc * (0.5 + s * 0.07), Hc * 0.52, Wc * 0.022, 0, 7); g.fill(); } g.lineWidth = 4; g.strokeStyle = '#1c1410'; g.beginPath(); g.arc(Wc * 0.5, Hc * 0.6, Wc * 0.08, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = '#8a5a36'; g.beginPath(); g.ellipse(Wc * 0.5, Hc * 0.36, Wc * 0.38, Hc * 0.05, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(Wc * 0.3, Hc * 0.36); g.quadraticCurveTo(Wc * 0.5, Hc * 0.02, Wc * 0.7, Hc * 0.36); g.fill();
    g.fillStyle = '#3b2416'; g.font = `800 ${Hc * 0.08}px Georgia, serif`; g.textAlign = 'center'; g.fillText('HOWDY', Wc / 2, Hc * 0.93);
  } });
  let hats = 0;
  ik.spot('cw-monkey', x0 + 1.2, fz0 - 1.3, 'Tip your hat to the monkey', (g, s, I) => { hats++; snd(g, 'chirp'); toast(g, nm, ['You tip an imaginary hat. The monkey in the painting, you are fairly sure, tips his back.', 'The monkey says nothing. The monkey has seen every dance move there is.', 'A regular whispers: "He likes you. He does not like everyone."'][Math.min(2, hats - 1)], 3400); reward(g, I, 'sa.cw.hat', 6, 'Howdy, monkey'); }, { r: 1.1 });
  const counts = ['1: left foot forward', '2: rock back on the right', '3: left foot home', '4: hold. Breathe.', '5: right foot back', '6: rock forward on the left', '7: right foot home', '8: hold. Smile.'];
  const lb = board(ik, x0 + 0.03, 2.15, fz, Math.PI / 2, 1.8, 0.8, { lines: ['SALSA LESSON', 'Press E on the dance floor', 'Eight counts, one at a time'], fg: '#ffb347' });
  riff(ik, 'cw-salsa', fx + 0.6, fz, 'Join the salsa lesson', { title: nm, go: 'Next step', notes: [523, 587, 659, 330, 523, 494, 440, 330], len: 0.16, wave: 'square', onNote: (i) => { S.hit(); lb.set(['SALSA LESSON', counts[i], `Count ${i + 1} of 8`]); },
    cheers: ['Eight counts, no collisions. The singer points at you: "That one has it!"', 'Again, faster. Your hips have filed for independence.', 'The whole floor is doing your basic step now. You are the lesson.'] });
  meter(ik, 'cw-spin', x0 + 1.9, fz + 1.0, 'Try a spin on the beat', { x: x0 + 0.04, y: 1.4, z: fz + 1.0, ry: Math.PI / 2, w: 1.1, title: 'SPIN ON THE BEAT', stop: 'Spin!',
    onResult: (grade, u, g, I) => { S.hit(); if (grade === 2) { toast(g, nm, 'A clean double spin, right on the clave. The congas answer you. Somebody whistles.'); if (!reward(g, I, 'sa.cw.spin', 12, 'Spun on the beat')) give(g, 2, 'Salsa spin', true); } else if (grade === 1) toast(g, nm, 'One and a half turns. You end up facing the bar, so you wave at the bar.', 3000); else toast(g, nm, 'You spin into a stranger. You both apologise. You are now dance partners.', 3000); } });
}

// ---- Malatang shops: take a bowl and tongs, fill it from the cold wall, pay by the pound, pick your broth
function malatang(ik, T0) {
  const T = cut(ik, T0, Math.min(T0.z1, 12), 'plaster', '#e85a1c'), { x0, x1, z1, W } = T, nm = T.name;
  const S = serviceLine(ik, T, { body: 'plastic', bodyC: '#f4f1ea', top: 'wood', topC: '#c9a36d', boothC: '#e85a1c', boothFC: '#c9a36d', menuC: '#ffb347', sides: [1], mid: false,
    menus: [['MALATANG', [['By weight, per lb', '13.99'], ['Smallest bowl', '0.5 lb'], ['Bone broth', 'free'], ['Tomato broth', 'free'], ['Mala broth', 'brave'], ['Dry pot style', '+1.00']]]],
    staff: { top: 3, say: ['Grab a bowl and tongs, fill it from the wall, bring it here. We weigh it, you pick a broth.', 'One pound is plenty. Everybody goes over. Everybody.', 'Mala broth comes mild, medium, or "I have something to prove".', 'Noodles are heavy. Mushrooms are light. That is all the advice I have.'] },
    dress: (t) => { if (t.occ) bowl(ik, t.x, t.y, t.z - 0.2, '#b3421e', { r: 0.14, c: '#f4f1ea', top: [[0.3, 0.2, '#3c8d3a'], [-0.3, -0.2, '#f2e8c8'], [-0.1, 0.4, '#d98a8a']] }); } });
  // the cold wall of ingredients
  const wa = 1.7, wb = S.cz - 1.4, wc = (wa + wb) / 2, COLS = ['#3c8d3a', '#f2e8c8', '#d98a8a', '#c9a36d', '#e8742c', '#f4f1ea', '#5a3a2a', '#f2c94c', '#8ac46a', '#b3261e'];
  ik.box('steel', x0 + 0.05, 0, wa, x0 + 0.4, 2.1, wb, { color: '#d5d8dc' }); ik.solidBox(x0, wa, x0 + 0.78, wb, 0, 2.1);
  for (let k = 0; k < 4; k++) { const y = 0.5 + k * 0.4; ik.box('glow', x0 + 0.38, y + 0.33, wa + 0.05, x0 + 0.4, y + 0.36, wb - 0.05, { color: G('#eaf6ff', 1.4) }); for (let z = wa + 0.22, i = 0; z < wb - 0.15; z += 0.36, i++) { ik.box('plastic', x0 + 0.4, y, z - 0.15, x0 + 0.76, y + 0.11, z + 0.15, { color: '#f4f1ea' }); ik.box('matte', x0 + 0.43, y + 0.11, z - 0.13, x0 + 0.73, y + 0.15, z + 0.13, { color: COLS[(i + k * 3) % COLS.length] }); } }
  sign(ik, 'PICK  ·  WEIGH  ·  SLURP', x0 + 0.42, 2.3, wc, Math.PI / 2, Math.min(2.6, wb - wa), 0.26, '#e85a1c', '#ffffff');
  const wbd = board(ik, x0 + 0.42, 2.75, wc, Math.PI / 2, Math.min(2.2, wb - wa), 0.5, { lines: ['YOUR BOWL: empty', 'Press E at the wall to add things'], fg: '#ffb347' });
  const ITEMS = [['lotus root', 0.09], ['fish balls', 0.11], ['enoki mushrooms', 0.04], ['wide potato noodles', 0.16], ['bok choy', 0.05], ['tofu skin', 0.06], ['beef slices', 0.1], ['quail eggs', 0.08], ['a brick of instant noodles', 0.14], ['wood ear mushrooms', 0.03], ['luncheon meat', 0.12], ['napa cabbage', 0.05]];
  const bx = S.payX - 1.2, mine = dish(ik, bx, 1.05, S.cz - 0.08, [['c', 0.16, 0.1, 0.09, '#f4f1ea'], ['s', 0.13, '#c9a36d', 0, 0.085, 0, 0.3], ['s', 0.05, '#3c8d3a', 0.05, 0.11, 0.03, 0.6], ['s', 0.05, '#d98a8a', -0.05, 0.11, -0.03, 0.6]]);
  ik.boxC('steel', bx, 1.05, S.cz - 0.08, 0.4, 0.03, 0.34, { color: '#c8ccd0' });
  let lb = 0, n = 0;
  ik.spot('ml-fill', x0 + 1.5, wc, 'Add something to your bowl', (g) => { const [name, w] = ITEMS[Math.floor(Math.random() * ITEMS.length)]; lb += w; n++; mine.visible = true; mine.children[1].scale.y = Math.min(1.2, 0.2 + lb * 0.6); snd(g, 'tick'); wbd.set([`YOUR BOWL: ${lb.toFixed(2)} lb`, `${n} thing${n === 1 ? '' : 's'}. Aim for exactly 1.00 lb`]); toast(g, nm, `Tongs in: ${name}. Your bowl is at ${lb.toFixed(2)} lb.` + (lb > 1.6 ? ' The bowl is now structurally a hill.' : ''), 2400); }, { r: 1.4 });
  ik.spot('ml-weigh', bx, S.cz - 0.85, 'Weigh your bowl and pay', (g, s, I) => {
    if (n === 0) { toast(g, nm, 'An empty bowl weighs nothing and costs nothing. Fill it from the cold wall first.', 2800); return; }
    const cost = (Math.max(0.5, lb) * 13.99).toFixed(2), off = Math.abs(lb - 1);
    if (off <= 0.03) { toast(g, nm, `The scale reads ${lb.toFixed(2)} lb. Exactly a pound! The cashier calls the cook over to look. $${cost}.`); if (!reward(g, I, 'sa.ml.pound', 15, 'Exactly one pound')) give(g, 3, 'Exactly one pound', true); }
    else { toast(g, nm, `${lb.toFixed(2)} lb: $${cost}. ` + (lb > 1.5 ? 'You wince. Noodles are heavy. You were warned.' : lb < 0.6 ? 'A light lunch. The broth will do the heavy lifting.' : 'Not bad. Into the broth it goes, back in four minutes.'), 4000); reward(g, I, 'sa.ml.first', 6, 'First malatang bowl'); }
    lb = 0; n = 0; wbd.set(['YOUR BOWL: empty', 'Press E at the wall to add things']); mine.children[1].scale.y = 0.3;
  }, { r: 1.2 });
  const sb = board(ik, x1 - 0.03, 2.05, S.cz - 1.5, -Math.PI / 2, 1.4, 0.7, { fg: '#ffb347', bg: '#3a0d0d' });
  dare(ik, 'ml-broth', x1 - 1.5, S.cz - 1.5, 'Take the mala broth dare', { x: x1 - 0.04, y: 1.42, z: S.cz - 1.5, ry: -Math.PI / 2, w: 0.95, title: 'MALA BROTH', flag: 'sa.ml.broth', board: sb, stop: 'Sip',
    levels: ['Not spicy', 'Mild', 'Medium', 'Hot', 'Something to prove'], win: ['it is just soup. Lovely soup.', 'a pleasant tingle.', 'your lips are humming a tune.', 'you cannot feel your face and you like it.', 'the cook comes out to shake your hand.'],
    burn: ['A peppercorn hides in a tofu puff and ambushes you.', 'You drank the broth like tea. It is not tea.', 'Soy milk. You need soy milk. Point at the fridge.'] });
  neon(ik, 'MALATANG', 0, 2.75, 0.08, 0, '#ff7a2a', 1.8, 0.36, { glow: 3 });
}

export const SPECS = [
  [/malatang/, () => base({ floor: 'tile', wallC: '#f6f3ea', accent: '#e85a1c', ceilC: '#2b2a29', feat: 'plaster', featC: '#e85a1c', wainscot: { m: 'wood', c: '#c9a36d', h: 1.0 }, shade: '#e85a1c', lightK: 3.2, ambient: BRIGHT, keyK: 0.36, trade: malatang })],
  [/cowboy monkey/, () => base({ floorColor: '#7a5a3c', wallC: '#b5562a', accent: '#ffb347', ceil: 'flat', ceilC: '#1e1410', feat: 'brick', featC: '#6e3a28', wainscot: { m: 'wood', c: '#3b2416', h: 1.2 }, shade: '#b5562a', lightK: 2.6, ambient: { sky: '#ffcf9a', ground: '#3a2a1e', k: 0.38, env: 0.34 }, keyK: 0.14, trade: cowboyMonkey })],
  [/merry ann/, () => base({ floor: 'checker', wallC: '#f4f1ea', accent: '#c8102e', ceil: 'drop', feat: 'tile', featC: '#f4f1ea', wainscot: { m: 'tile', c: '#c8102e', h: 1.1 }, lights: 'panel', lightK: 2.8, ambient: BRIGHT, keyK: 0.4, trade: merryAnns })],
  [/black dog/, () => base({ floorColor: '#5e4230', wallC: '#4a352a', accent: '#b5562a', ceilC: '#141213', feat: 'brick', featC: '#5a2e22', wainscot: { m: 'wood', c: '#2b1b12', h: 1.2 }, lightK: 2.6, ambient: { sky: '#ffc89a', ground: '#2a1c18', k: 0.36, env: 0.32 }, keyK: 0.14, trade: blackDog })],
  [/jupiter/, () => base({ H: 4.0, floorColor: '#6a4a30', wallC: '#2a2440', accent: '#f2b705', ceil: 'flat', ceilC: '#100e1a', feat: 'brick', featC: '#4a2a3a', wainscot: { m: 'wood', c: '#24160e', h: 1.2 }, lights: 'none', lightK: 2.8, ambient: { sky: '#d8c8ff', ground: '#1c1826', k: 0.36, env: 0.3 }, keyK: 0.12, trade: jupiters })],
  [/blind pig/, () => base({ floorColor: '#6a4a30', wallC: '#34483a', accent: '#2f5d3a', ceil: 'flat', ceilC: '#1e1a17', feat: 'brick', featC: '#6e3a28', wainscot: { m: 'wood', c: '#3b2416', h: 1.3 }, shade: '#2f5d3a', lightK: 2.6, ambient: { sky: '#ffcf9a', ground: '#2a2a1e', k: 0.36, env: 0.32 }, keyK: 0.14, trade: blindPig })],
  [/^brother/, () => base({ H: 4.0, floor: 'concrete', floorColor: '#4a4844', wallC: '#20242c', accent: '#c8102e', ceilC: '#0e0f12', feat: 'paint', featC: '#16181c', wainscot: { m: 'wood', c: '#141414', h: 1.1 }, lightK: 2.4, ambient: { sky: '#c8d0ff', ground: '#1a1c22', k: 0.32, env: 0.3 }, keyK: 0.1, trade: brothers })],
  [/seven saints/, () => base({ floorColor: '#7a5a3c', wallC: '#e6dccb', accent: '#7a1f2b', ceilC: '#23262c', feat: 'brick', featC: '#7a3e2c', wainscot: { m: 'wood', c: '#3b2416', h: 1.15 }, shade: '#7a1f2b', lightK: 2.8, ambient: { sky: '#ffdcb0', ground: '#3a2e26', k: 0.4, env: 0.36 }, keyK: 0.18, trade: sevenSaints })],
  [/rose bowl/, () => base({ floorColor: '#5e4230', wallC: '#5a2a22', accent: '#ff5a8a', ceil: 'flat', ceilC: '#1a1012', feat: 'wood', featC: '#2b1b12', wainscot: { m: 'wood', c: '#2b1a10', h: 1.2 }, shade: '#5a1220', lightK: 2.4, ambient: DIM, keyK: 0.12, trade: roseBowl })],
  [/esquire/, () => base({ floorColor: '#6a4a30', wallC: '#4f4030', accent: '#2f4a3a', ceil: 'flat', ceilC: '#1e1a17', feat: 'wood', featC: '#3b2416', wainscot: { m: 'wood', c: '#2b1a10', h: 1.3 }, shade: '#2f4a3a', lightK: 2.6, ambient: { sky: '#ffcf9a', ground: '#3a2a1e', k: 0.36, env: 0.32 }, keyK: 0.14, trade: esquire })],
  [/illini inn/, () => base({ floorColor: '#6a4a30', wallC: '#7a5234', accent: '#ff5f05', ceil: 'flat', ceilC: '#1c1714', feat: 'wood', featC: '#3b2416', wainscot: { m: 'wood', c: '#2f1d12', h: 1.3 }, shade: '#13294b', lightK: 2.4, ambient: { sky: '#ffd0a0', ground: '#3a2a1e', k: 0.4, env: 0.34 }, keyK: 0.14, trade: illiniInn })],
  [/papa del/, () => base({ H: 3.8, floorColor: '#6e4c32', wallC: '#e8d9bd', accent: '#b01e23', ceil: 'flat', ceilC: '#2b1b12', feat: 'brick', featC: '#7a3e2c', wainscot: { m: 'wood', c: '#4a2e1b', h: 1.2 }, shade: '#b0452a', bulb: '#ffcf8a', lightK: 2.8, ambient: { sky: '#ffe2bd', ground: '#4a3a2c', k: 0.4, env: 0.38 }, keyK: 0.2, trade: papaDels })],
  [/jimmy john/, () => base({ floor: 'tile', floorColor: '#6a6764', wallC: '#f1efe9', accent: '#c8102e', ceilC: '#151515', feat: 'tile', featC: '#f4f1ea', wainscot: { m: 'tile', c: '#f4f1ea', h: 1.3 }, lightK: 3.2, ambient: BRIGHT, keyK: 0.35, trade: jimmyJohns })],
  [/^maize|burrito king|^mo'?s burrito/, () => base({ floor: 'tile', floorColor: '#b5653a', wallC: '#f6e3a4', accent: '#2f7d5a', ceil: 'flat', ceilC: '#f1e8d0', feat: 'plaster', featC: '#e8742c', wainscot: { m: 'tile', c: '#2f7d5a', h: 1.1 }, shade: '#e8742c', lightK: 3.2, ambient: { sky: '#fff3d6', ground: '#6b5540', k: 0.5, env: 0.45 }, keyK: 0.32, trade: taqueria })],
  [/thai|siam terrace/, () => base({ floorColor: '#8a6440', wallC: '#f3e3c2', accent: '#c9952c', ceil: 'flat', ceilC: '#3b2416', feat: 'wood', featC: '#5b3a24', wainscot: { m: 'wood', c: '#6b3f26', h: 1.05 }, shade: '#c9952c', bulb: '#ffd9a0', lightK: 3.0, keyK: 0.24, trade: (ik, T) => thai(ik, { ...T, r0: T.name.length }) })],
  [/hot pot|szechuan taste/, () => base({ H: 3.7, floor: 'tile', floorColor: '#4a4541', wallC: '#5a2a24', accent: '#d4302a', ceil: 'flat', ceilC: '#151010', feat: 'wood', featC: '#2b1b12', wainscot: { m: 'wood', c: '#1c1210', h: 1.1 }, lights: 'none', lightK: 2.6, ambient: { sky: '#ffb89a', ground: '#3a2220', k: 0.46, env: 0.36 }, keyK: 0.16, trade: hotpot })],
  [/ramen|kajiken/, () => base({ floor: 'concrete', floorColor: '#6f6a64', wallC: '#e9dfcb', accent: '#b3261e', ceilC: '#1c1c1f', feat: 'wood', featC: '#8a6a48', wainscot: { m: 'wood', c: '#8a6a48', h: 1.1 }, lights: 'none', lightK: 3.0, ambient: { sky: '#ffe6c0', ground: '#4a4038', k: 0.4, env: 0.38 }, keyK: 0.2, trade: (ik, T) => ramen(ik, { ...T, r0: T.name.length }) })],
  [/signature grill|halal/, () => base({ floor: 'tile', wallC: '#fbf3dc', accent: '#f2b705', ceil: 'drop', feat: 'plaster', featC: '#c8102e', wainscot: { m: 'tile', c: '#f4f1ea', h: 1.1 }, lights: 'panel', lightK: 2.8, ambient: BRIGHT, keyK: 0.4, trade: halal })],
  [/shawarma/, () => base({ floor: 'concrete', floorColor: '#8a8580', wallC: '#f2ead8', accent: '#2a6a6a', ceilC: '#2b2a29', feat: 'tile', featC: '#2a6a6a', wainscot: { m: 'wood', c: '#8a5a36', h: 1.0 }, shade: '#b98a2e', bulb: '#ffcf8a', lightK: 3.0, trade: shawarma })],
  [/choong man/, () => base({ floorColor: '#b08a62', wallC: '#fff7e0', accent: '#e0312b', ceilC: '#1c1c1f', feat: 'plaster', featC: '#f6c21c', wainscot: { m: 'wood', c: '#c9a36d', h: 1.0 }, shade: '#f6c21c', lightK: 3.2, ambient: { sky: '#fff6e0', ground: '#6b5d4c', k: 0.5, env: 0.46 }, keyK: 0.32, trade: choongMan })],
];
