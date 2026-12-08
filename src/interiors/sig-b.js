// Signature places, pack B: the cafes, bubble tea, sweets, shops, pharmacies, markets, services and venues students
// know by name. Same spec shape as signature.js (palette and shell switches read by shop.js, plus trade(ik, T) for the
// fit-out); every place here also has things to DO with E. No logos: names are plain lettering, art is generic.
// Local frame: door at x = 0 on the street wall (z = 0), +z into the shop. A wall picture faces the room with
// ry = PI/2 on the x0 wall, -PI/2 on the x1 wall, PI on the back wall.
import * as THREE from 'three';

const PI = Math.PI;
const G = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const STAFF = (top = 4, bottom = 1) => ({ top, bottom, style: 1, hairStyle: 3, backpack: false });
function staff(ik, x, z, ry, name, say, top, bottom) { ik.npc(x, z, { ry, pose: 'serve', name, say, look: STAFF(top, bottom) }); }
function neon(ik, str, x, y, z, ry, color, w, h, o = {}) { return ik.text(str, x, y, z, { w, h, ry, bg: null, fg: color, glow: o.glow ?? 3, weight: o.weight || 800, font: o.font, lines: o.lines }); }
function pic(ik, x, y, z, ry, w, h, o = {}) {
  const side = Math.abs(Math.sin(ry)) > 0.5, f = o.frame ?? 0.04, t = 0.02;
  if (f > 0) {
    if (side) ik.box('wood', x - t, y - h / 2 - f, z - w / 2 - f, x + t, y + h / 2 + f, z + w / 2 + f, { color: o.frameC || '#1c1a18' });
    else ik.box('wood', x - w / 2 - f, y - h / 2 - f, z - t, x + w / 2 + f, y + h / 2 + f, z + t, { color: o.frameC || '#1c1a18' });
  }
  return ik.text(o.str || '', x + Math.sin(ry) * 0.026, y, z + Math.cos(ry) * 0.026, { w, h, ry, bg: o.bg ?? '#f4ead8', fg: o.fg, lines: o.lines, size: o.size, draw: o.draw, glow: o.glow, px: o.px, font: o.font, weight: o.weight, align: o.align });
}
const flat = (me, y, rz = 0) => { me.rotation.set(-PI / 2, 0, rz); me.position.y = y; return me; };
const srand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); };
const pickR = (a) => a[Math.floor(Math.random() * a.length)];
const blip = (g, f, d = 0.12, type = 'sine', gain = 0.08) => { try { g.acts.audio.blip(f, d, type, gain); } catch { /* silent */ } };
const toast = (g, a, b, ms = 4800) => g.hud.toast(a, b, ms);
// a one-off reward, remembered across reloads
function once(I, g, key, n, why) { if (I.flags['sb:' + key]) return false; I.setFlag('sb:' + key, 1); try { g.fun.award(n, why); } catch { /* no fun */ } return true; }
const tip = (g, n, why) => { try { g.fun.award(n, why, { quiet: true, noFx: true }); } catch { /* no fun */ } };

// ---------------------------------------------------------------------------------------------- moving parts
// tweens for one interior: A.add(seconds, fn(k 0..1), done)
function anim(ik) {
  if (ik._sbA) return ik._sbA;
  const A = { tw: [] };
  A.add = (dur, fn, done) => A.tw.push({ t: 0, dur, fn, done });
  ik.onUpdate((dt) => { for (let i = A.tw.length - 1; i >= 0; i--) { const w = A.tw[i]; w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(k); if (k >= 1) { A.tw.splice(i, 1); if (w.done) w.done(); } } });
  return (ik._sbA = A);
}
// a mesh outside the merged buckets, so it can move
function dmesh(ik, geo, color, o = {}) {
  const m = o.glow ? new THREE.MeshBasicMaterial({ color: G(color, o.glow) }) : new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0 });
  const me = new THREE.Mesh(geo, m); (o.parent || ik.root).add(me); if (o.at) me.position.set(...o.at); return me;
}
// a canvas sign that can be redrawn: me.redraw((g, W, H) => ...)
function board(ik, x, y, z, ry, w, h, draw, o = {}) {
  const me = ik.text('', x, y, z, { w, h, ry, bg: o.bg || '#111', px: o.px || 256, glow: o.glow, draw });
  me.redraw = (fn) => { const cv = me.material.map.image, g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'middle'; fn(g, cv.width, cv.height); me.material.map.needsUpdate = true; };
  return me;
}
// a gauge with a sweeping marker: stop() reads it. zone [a, b] in 0..1 is the green part
function gauge(ik, x, y, z, ry, w, o = {}) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; ik.root.add(grp);
  const h = o.h || 0.12, zn = o.zone || [0.4, 0.6];
  dmesh(ik, new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.02), '#15161a', { parent: grp });
  dmesh(ik, new THREE.BoxGeometry(w, h, 0.024), o.barC || '#5a2a2a', { parent: grp, glow: 0.9 });
  dmesh(ik, new THREE.BoxGeometry(w * (zn[1] - zn[0]), h, 0.028), o.zoneC || '#3bd16f', { parent: grp, glow: 1.5, at: [(-0.5 + (zn[0] + zn[1]) / 2) * w, 0, 0] });
  const mk = dmesh(ik, new THREE.BoxGeometry(0.035, h + 0.07, 0.034), '#ffffff', { parent: grp, glow: 2.4 });
  const S = { p: 0, hold: 0, speed: o.speed || 1 };
  ik.onUpdate((dt, t) => { if (S.hold > 0) { S.hold -= dt; return; } S.p = 0.5 + 0.5 * Math.sin(t * S.speed * 2.4 + (o.phase || 0)); mk.position.x = (S.p - 0.5) * w; });
  S.stop = () => { S.hold = o.hold ?? 1.3; return { p: S.p, hit: S.p >= zn[0] && S.p <= zn[1], err: Math.abs(S.p - (zn[0] + zn[1]) / 2) }; };
  return S;
}
// a prize wheel on a wall: spin(i, done) turns it so segment i stops under the pointer
function wheel(ik, x, y, z, ry, rad, segs, cols) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; ik.root.add(grp);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), n = segs.length;
  for (let i = 0; i < n; i++) {
    const a0 = -PI / 2 + i * 2 * PI / n, a1 = a0 + 2 * PI / n;
    g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 250, a0, a1); g.fill();
    g.save(); g.translate(256, 256); g.rotate((a0 + a1) / 2); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.font = '800 30px system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.strokeText(segs[i], 236, 0); g.fillText(segs[i], 236, 0); g.restore();
  }
  g.fillStyle = '#1c1c1f'; g.beginPath(); g.arc(256, 256, 26, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  dmesh(ik, new THREE.CylinderGeometry(rad + 0.05, rad + 0.05, 0.04, 40), '#1c1c1f', { parent: grp }).rotation.x = PI / 2;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(rad, 48), new THREE.MeshBasicMaterial({ map: tex })); disc.position.z = 0.025; grp.add(disc);
  const ptr = dmesh(ik, new THREE.ConeGeometry(0.06, 0.16, 4), '#ffd23f', { parent: grp, glow: 2, at: [0, rad + 0.04, 0.05] }); ptr.rotation.x = PI;
  const A = anim(ik), S = { busy: false };
  S.spin = (i, done, game) => {
    if (S.busy) return false; S.busy = true;
    const th0 = disc.rotation.z, th1 = (Math.floor(th0 / (2 * PI)) + 4) * 2 * PI + (i + 0.5) * 2 * PI / n; let last = -1;
    A.add(3.2, k => { const e = 1 - Math.pow(1 - k, 3); disc.rotation.z = th0 + (th1 - th0) * e; const c = Math.floor(disc.rotation.z / (2 * PI / n)); if (c !== last) { last = c; if (game) blip(game, 900, 0.03, 'square', 0.03); } }, () => { S.busy = false; done(); });
    return true;
  };
  return S;
}
// a claw machine against a side wall (side +1: on the x0 wall, front facing +x)
function claw(ik, cx, cz, side, o = {}) {
  const c = o.color || '#ff5fa2', A = anim(ik), R = srand(Math.round(cx * 31 + cz * 17) + 5);
  ik.boxC('plastic', cx, 0, cz, 0.9, 0.85, 0.9, { color: c, collide: [0, 2.1] });
  ik.boxC('glass', cx, 0.85, cz, 0.86, 0.95, 0.86, {});
  ik.boxC('plastic', cx, 1.8, cz, 0.9, 0.28, 0.9, { color: c });
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ik.boxC('plastic', cx + dx * 0.43, 0.85, cz + dz * 0.43, 0.04, 0.95, 0.04, { color: c });
  ik.text(o.title || 'CLAW', cx + side * 0.46, 1.94, cz, { w: 0.82, h: 0.22, ry: side * PI / 2, bg: '#1c1c1f', fg: '#fff36b', glow: 1.7 });
  ik.boxC('glow', cx + side * 0.455, 0.55, cz, 0.012, 0.12, 0.3, { color: G('#fff36b', 1.6) });
  const cols = ['#ffd23f', '#6ec6ff', '#ff8fb3', '#9be37a', '#c9a0ff', '#f4f1ea'];
  for (let i = 0; i < 16; i++) ik.geo('matte', new THREE.SphereGeometry(0.075 + R() * 0.03, 8, 6), cx + (R() - 0.5) * 0.66, 0.9 + R() * 0.06, cz + (R() - 0.5) * 0.66, { color: cols[i % cols.length] });
  const S = { p: 0, busy: false, pz: 0 };
  const prize = dmesh(ik, new THREE.SphereGeometry(0.09, 12, 8), o.prizeC || '#ff5f05');
  const place = () => { S.pz = (Math.random() - 0.5) * 0.5; prize.position.set(cx, 1.03, cz + S.pz); };
  place();
  const cl = new THREE.Group(); ik.root.add(cl);
  dmesh(ik, new THREE.CylinderGeometry(0.012, 0.012, 0.8, 6), '#c8ccd0', { parent: cl, metal: 0.8, at: [0, 0.4, 0] });
  for (let i = 0; i < 3; i++) { const f = dmesh(ik, new THREE.BoxGeometry(0.02, 0.14, 0.02), '#c8ccd0', { parent: cl, metal: 0.8, at: [Math.cos(i * 2.094) * 0.05, -0.06, Math.sin(i * 2.094) * 0.05] }); f.rotation.set(Math.sin(i * 2.094) * 0.35, 0, -Math.cos(i * 2.094) * 0.35); }
  ik.onUpdate((dt, t) => { if (!S.busy) { S.p = Math.sin(t * 1.25) * 0.3; cl.position.set(cx, 1.62, cz + S.p); } });
  ik.spot(o.id || 'claw', cx + side * 1.0, cz, 'Drop the claw', (game, s, I) => {
    if (S.busy) return; S.busy = true; const hit = Math.abs(S.p - S.pz) < 0.085;
    blip(game, 300, 0.3, 'square', 0.04);
    A.add(1.6, k => { const d = k < 0.5 ? k * 2 : 2 - k * 2; cl.position.y = 1.62 - d * 0.45; if (hit && k > 0.5) prize.position.y = 1.03 + (1 - d) * 0.45; }, () => {
      S.busy = false;
      if (hit) { place(); blip(game, 1047, 0.2); toast(game, 'Claw machine', pickR(o.wins || ['It actually grabbed it! An orange plush squirrel drops into the chute.', 'A winner! The whole shop turns round. You hold the plush up like a trophy.']), 4600); if (!once(I, game, (o.key || 'claw') + ':win', 15, 'Beat the claw machine')) tip(game, 3, 'Claw win'); }
      else toast(game, 'Claw machine', pickR(['The claw closes on thin air, with total confidence.', 'So close. It stroked the plush gently and let go.', 'The claw has the grip strength of a wet noodle. Line it up over the orange one.', 'Missed. The orange one is the prize: drop when the claw is right above it.']), 3600);
    });
  }, { r: 1.3 });
}
// an instrument: every press plays the next note of a tune
function instrument(ik, id, x, z, label, place, tune, o = {}) {
  const A = anim(ik); let i = 0;
  const note = dmesh(ik, new THREE.SphereGeometry(0.05, 8, 6), o.color || '#ffd23f', { glow: 2 }); note.visible = false;
  ik.spot(id, x, z, label, (game, s, I) => {
    const f = tune[i % tune.length]; blip(game, f, 0.5, o.wave || 'triangle', 0.12); if (o.wave2) blip(game, f / 2, 0.6, o.wave2, 0.06);
    note.visible = true; const nx = (o.nx ?? x) + (Math.random() - 0.5) * 0.5, nz = o.nz ?? z;
    A.add(0.8, k => { note.position.set(nx + Math.sin(k * 6) * 0.08, (o.ny || 1.4) + k * 0.9, nz); note.scale.setScalar(1.3 - k); }, () => { note.visible = false; });
    i++; if (o.onNote) o.onNote(game, i);
    if (i % tune.length === 0) { toast(game, place, pickR(o.done || ['That was the whole tune. Somebody claps. It might be sarcastic, but it is clapping.']), 4600); if (!once(I, game, o.key || id, o.pts || 12, o.why || 'Played a tune')) tip(game, 2, 'Encore'); }
    else if (i % tune.length === 1) toast(game, place, o.start || 'Keep pressing E to play the next note.', 2600);
  }, { r: o.r || 1.5, y: o.y || 0 });
}
// order something: a silly order in a toast, and a cup that pops up on the counter
function orderSpot(ik, id, x, z, label, place, gen, o = {}) {
  const A = anim(ik); let cup = null, n = 0;
  if (o.cup) {
    cup = new THREE.Group(); cup.position.set(...o.cup); ik.root.add(cup); cup.visible = false;
    dmesh(ik, new THREE.CylinderGeometry(0.047, 0.036, 0.17, 12), o.cupC || '#f4f1ea', { parent: cup, at: [0, 0.085, 0] });
    dmesh(ik, new THREE.CylinderGeometry(0.049, 0.049, 0.016, 12), o.lidC || '#2f5d3a', { parent: cup, at: [0, 0.178, 0] });
    if (o.straw) dmesh(ik, new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), o.straw, { parent: cup, at: [0.012, 0.25, 0] });
  }
  ik.spot(id, x, z, label, (game, s, I) => {
    n++; toast(game, place, gen(n), o.ms || 5600); blip(game, 660, 0.08); setTimeout(() => blip(game, 880, 0.1), 110);
    if (cup) { cup.visible = true; A.add(0.5, k => { const e = 1 + 0.4 * Math.sin(k * PI); cup.scale.set(e, 0.2 + 0.8 * k * e, e); }, () => cup.scale.set(1, 1, 1)); }
    if (!once(I, game, o.key || id, o.pts || 8, o.why || 'First order at ' + place) && n % 3 === 0) tip(game, 1, 'Regular');
  }, { r: o.r || 1.6 });
}
// read / flip through a list, one line per press
function cycleSpot(ik, id, x, z, label, title, lines, o = {}) {
  let i = o.random ? Math.floor(Math.random() * lines.length) : 0, n = 0;
  ik.spot(id, x, z, label, (game, s, I) => {
    const ln = lines[i % lines.length]; i += o.random ? 1 + Math.floor(Math.random() * (lines.length - 1)) : 1; n++;
    toast(game, typeof title === 'function' ? title(n) : title, ln, o.ms || 4600); blip(game, o.f || 520, 0.05, 'triangle', 0.05);
    if (o.onPick) o.onPick(game, I, n, ln);
    if (o.key && n >= (o.after || 1)) once(I, game, o.key, o.pts || 6, o.why || title);
  }, { r: o.r || 1.5 });
}
// small props
function lap(ik, x, y, z, s = 1) { ik.boxC('metal', x, y, z, 0.3, 0.014, 0.21, { color: '#b9bdc2' }); ik.boxC('metal', x, y + 0.014, z + s * 0.1, 0.3, 0.2, 0.012, { color: '#b9bdc2' }); ik.boxC('glow', x, y + 0.03, z + s * 0.092, 0.27, 0.17, 0.003, { color: G('#bcd8ff', 1.2) }); }
function mug(ik, x, y, z, c = '#f4f1ea', drink = '#3b2416') { ik.cyl('matte', x, y, z, 0.04, 0.035, 0.09, { color: c, seg: 12 }); ik.cyl('matte', x, y + 0.085, z, 0.034, 0.034, 0.008, { color: drink, seg: 10 }); }
function tcup(ik, x, y, z, c) { ik.cyl('glass', x, y, z, 0.045, 0.038, 0.16, { seg: 10 }); ik.cyl('matte', x, y + 0.005, z, 0.04, 0.034, 0.12, { color: c, seg: 10 }); ik.tube('plastic', [x + 0.01, y + 0.1, z], [x + 0.02, y + 0.25, z], 0.006, 5, { color: '#1c1c1f' }); }
function hang(ik, str, x, y, z, ry, w, h, bg, fg, H) { ik.text(str, x, y, z, { w, h, ry, bg, fg, weight: 800 }); ik.text(str, x - Math.sin(ry) * 0.012, y, z - Math.cos(ry) * 0.012, { w, h, ry: ry + PI, bg, fg, weight: 800 }); if (H) for (const s of [-0.4, 0.4]) ik.tube('metal', [x + Math.cos(ry) * w * s, y + h / 2, z - Math.sin(ry) * w * s], [x + Math.cos(ry) * w * s, H, z - Math.sin(ry) * w * s], 0.005, 4, { color: '#888' }); }
// a head in a mirror, for trying on hats and haircuts: style(g, W, H) draws on top
function face(g, W, H, style, shirt = '#ff5f05') {
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d6e6ec'); gr.addColorStop(1, '#9fb7c2'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(W * 0.1, 0); g.lineTo(W * 0.3, 0); g.lineTo(W * 0.05, H * 0.5); g.lineTo(0, H * 0.3); g.fill();
  g.fillStyle = shirt; g.beginPath(); g.ellipse(W / 2, H * 1.0, W * 0.4, H * 0.22, 0, PI, 0); g.fill();
  g.fillStyle = '#c99873'; g.fillRect(W * 0.44, H * 0.62, W * 0.12, H * 0.2);
  g.beginPath(); g.ellipse(W / 2, H * 0.48, W * 0.2, H * 0.19, 0, 0, 7); g.fill();
  g.fillStyle = '#2b1b12'; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * W * 0.075, H * 0.47, W * 0.018, 0, 7); g.fill(); }
  g.strokeStyle = '#2b1b12'; g.lineWidth = W * 0.012; g.beginPath(); g.arc(W / 2, H * 0.53, W * 0.07, 0.2, PI - 0.2); g.stroke();
  if (style) style(g, W, H);
}

// ============================================================================================== coffee houses
// one bar down the x1 wall (order at the till, pick up at the far end), two-tops down the other wall, a lounge at
// the back with the house speciality: C.act names it
const SIZES = ['Tall', 'Grande', 'Venti', 'Trenta'];
const CUPNAMES = ['"Lenny"', '"Illy-Nye"', '"Eleanor"', '"Alma M."', '"Ullini"', '"Bill E. Nye"', '"???" with a smiley', '"Chief Illiniwrek"', '"Squirrel Person"'];
function coffee(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T;
  const bx = x1 - 1.55, za = 3.0, zb = Math.min(z1 - 4.4, za + 6), zc = (za + zb) / 2;
  ik.counter(bx, zc, zb - za, PI / 2, { body: 'wood', bodyColor: C.body, top: C.top || 'marble', topColor: C.topC, h: 1.02 });
  ik.box('wood', x1 - 0.55, 0, za - 0.2, x1 - 0.04, 0.92, zb + 0.2, { color: C.body, collide: true });
  ik.box(C.top || 'marble', x1 - 0.58, 0.92, za - 0.2, x1 - 0.04, 0.95, zb + 0.2, { color: C.topC });
  const ez = za + 1.5;   // the espresso machine, grinders, syrups, cup stacks
  ik.boxC('steel', x1 - 0.32, 0.95, ez, 0.42, 0.4, 0.95, { color: C.machine || '#c8ccd0' });
  ik.boxC('matte', x1 - 0.32, 1.35, ez, 0.44, 0.05, 0.97, { color: '#1c1c1f' });
  for (const dz of [-0.28, 0, 0.28]) { ik.cyl('chrome', x1 - 0.5, 1.1, ez + dz, 0.035, 0.03, 0.06, { seg: 10 }); ik.tube('matte', [x1 - 0.5, 1.1, ez + dz], [x1 - 0.66, 1.08, ez + dz], 0.012, 6, { color: '#1c1c1f' }); }
  for (const dz of [0.75, 0.98]) { ik.cyl('matte', x1 - 0.3, 0.95, ez + dz, 0.07, 0.08, 0.3, { color: '#1c1c1f', seg: 12 }); ik.cyl('glass', x1 - 0.3, 1.25, ez + dz, 0.1, 0.06, 0.2, { seg: 12 }); ik.cyl('matte', x1 - 0.3, 1.26, ez + dz, 0.085, 0.055, 0.12, { color: '#3b2416', seg: 12 }); }
  for (let k = 0; k < 7; k++) { const z = zb - 0.3 - k * 0.13; ik.cyl('glass', x1 - 0.25, 0.95, z, 0.035, 0.035, 0.2, { seg: 8 }); ik.cyl('matte', x1 - 0.25, 0.955, z, 0.03, 0.03, 0.15, { color: ['#7a3d12', '#c9a04a', '#f4ead8', '#c8553d', '#5b3a7a', '#8a5a36', '#2f6b34'][k], seg: 8 }); }
  for (let k = 0; k < 4; k++) ik.cyl('plastic', x1 - 0.3, 0.95, za + 0.15 + k * 0.12, 0.045, 0.04, 0.3, { color: '#f4f1ea', seg: 10 });
  ik.boxC('glass', bx, 1.02, za + 0.6, 0.52, 0.42, 1.0, {});   // pastry case
  ik.boxC('matte', bx, 1.22, za + 0.6, 0.5, 0.012, 0.98, { color: '#e9e4d8' });
  for (let k = 0; k < 10; k++) ik.geo('matte', new THREE.SphereGeometry(0.055, 8, 6), bx + (r() - 0.5) * 0.2, 1.05 + (k % 2) * 0.2, za + 0.2 + Math.floor(k / 2) * 0.2, { color: ['#c58a4a', '#8a4b26', '#e8c48a', '#d9a05c', '#f2d9a8'][k % 5], scale: [1.2, 0.6, 1] });
  ik.menuBoard(x1 - 0.05, H - 1.05, zc, Math.min(3.4, zb - za - 0.3), 1.15, C.menuT, C.menu, -PI / 2, { accent: C.neon, bg: C.menuBg });
  for (let i = 0; i < 3; i++) ik.pendant(bx, H, za + (i + 0.5) * (zb - za) / 3, { shade: C.shade, drop: H - 2.2, r: 0.17, k: 3 });
  staff(ik, bx + 0.62, za + 1.3, -PI / 2, C.barista || 'Barista', C.lines, C.apron, 1);
  staff(ik, bx + 0.62, zb - 0.9, -PI / 2, null, null, C.apron, 1);
  orderSpot(ik, 'order', bx - 0.95, za + 1.3, C.orderL || 'Order a drink', T.name, C.gen, { cup: [bx - 0.05, 1.02, zb - 0.4], cupC: C.cupC, lidC: C.lidC, key: C.key + ':order' });
  hang(ik, 'PICK UP', bx, 2.3, zb - 0.4, -PI / 2, 0.8, 0.2, C.signBg || C.body, C.signFg || '#fff', H);
  hang(ik, 'ORDER', bx, 2.3, za + 1.3, -PI / 2, 0.8, 0.2, C.signBg || C.body, C.signFg || '#fff', H);
  ik.npc(bx - 0.9, zb - 0.9, { ry: PI / 2, pose: 'stand', name: 'Waiting customer', say: C.waiting || ['I ordered eleven minutes ago. I am at peace with it.', 'Mobile orders keep cutting the line. I respect the hustle.'] });
  // two-tops down the other wall
  const sx = x0 + 0.72;
  for (let z = 2.4; z < z1 - 5.2; z += 1.75) {
    ik.table(sx, z, 0.62, 0.62, { top: 'wood', topColor: C.tableC, leg: 'metal', legColor: '#1c1c1f', pedestal: true });
    ik.chair(sx, z - 0.52, 0, { mat: 'wood', color: C.chairC }); ik.chair(sx, z + 0.52, PI, { mat: 'wood', color: C.chairC });
    if (r() < 0.75) { ik.npc(sx, z - 0.52, { ry: 0, pose: r() < 0.6 ? 'type' : 'sit' }); lap(ik, sx - 0.08, 0.74, z - 0.08, 1); mug(ik, sx + 0.2, 0.74, z - 0.12, C.cupC); }
    if (r() < 0.4) { ik.npc(sx, z + 0.52, { ry: PI, pose: 'sit' }); mug(ik, sx - 0.15, 0.74, z + 0.18, C.cupC); }
  }
  // window bar at the front
  if (-0.95 - (x0 + 0.3) > 0.9) { ik.box('wood', x0 + 0.3, 1.02, 0.12, -0.95, 1.06, 0.5, { color: C.tableC, collide: [0, 1.06] }); for (let x = x0 + 0.65; x < -1.1; x += 0.65) { ik.stool(x, 0.85, { h: 0.76, color: C.chairC }); if (r() < 0.45) { ik.npc(x, 0.85, { ry: PI, pose: 'sit' }); mug(ik, x + 0.15, 1.06, 0.3, C.cupC); } } }
  // the lounge at the back
  ik.sofa(x0 + 0.52, z1 - 2.5, 1.9, PI / 2, { color: C.sofaC, mat: C.sofaM || 'leather' });
  ik.roundTable(x0 + 1.4, z1 - 2.5, 0.32, { h: 0.45, top: 'wood', topColor: C.tableC });
  ik.npc(x0 + 0.58, z1 - 2.9, { ry: PI / 2, pose: r() < 0.5 ? 'read' : 'sit', name: C.regular || 'Regular', say: C.regularSay });
  mug(ik, x0 + 1.4, 0.45, z1 - 2.4, C.cupC);
  ik.plant(x0 + 0.4, z1 - 0.5, { s: 1.2 });
  if (C.neonT) neon(ik, C.neonT, x0 + 0.04, 2.45, Math.min(z1 - 6, 5.5), PI / 2, C.neon, C.neonW || 2.2, 0.42, { glow: 3, font: C.neonF });
  ACTS[C.act](ik, T, C, x1 - 1.5, z1);
  ik.light(bx, 2.5, zc, { color: '#ffd9a8', k: 3.2, dist: 8 });
}
const ACTS = {
  // Starbucks: the hunt for a free outlet
  outlet(ik, T, C, ax, z1) {
    ik.table(ax, z1 - 1.0, 2.0, 0.8, { h: 1.05, top: 'wood', topColor: C.tableC, leg: 'metal', legColor: '#1c1c1f' });
    for (const dx of [-0.6, 0, 0.6]) { ik.stool(ax + dx, z1 - 1.7, { h: 0.78, color: C.chairC }); ik.boxC('plastic', ax + dx, 0.35, z1 - 0.075, 0.08, 0.12, 0.02, { color: '#f4f4f2' }); }
    ik.npc(ax - 0.6, z1 - 1.7, { ry: 0, pose: 'type' }); lap(ik, ax - 0.6, 1.05, z1 - 1.15, 1); lap(ik, ax + 0.6, 1.05, z1 - 1.15, 1);
    ik.tube('matte', [ax - 0.6, 1.05, z1 - 0.9], [ax - 0.6, 0.4, z1 - 0.09], 0.008, 5, { color: '#f4f4f2' }); ik.tube('matte', [ax + 0.6, 1.05, z1 - 0.9], [ax + 0.6, 0.4, z1 - 0.09], 0.008, 5, { color: '#f4f4f2' });
    const plug = dmesh(ik, new THREE.BoxGeometry(0.06, 0.06, 0.06), '#ffd23f', { glow: 2, at: [ax, 0.41, z1 - 0.1] }); plug.visible = false; let n = 0;
    ik.spot('outlet', ax, z1 - 1.75, 'Hunt for a free outlet', (game, s, I) => {
      n++; const win = n % 4 === 3; plug.visible = win;
      if (win) { blip(game, 988, 0.2); toast(game, 'A free outlet!', 'The middle one. Nobody noticed it. You plug in at 3% and feel like you won the lottery.', 5200); if (!once(I, game, C.key + ':outlet', 12, 'Found a free outlet')) tip(game, 2, 'Outlet'); }
      else toast(game, 'Outlet hunt', pickR(['Taken: a laptop with forty stickers and no owner in sight.', 'Taken: a phone charging with a note that says "back in 5". The note looks old.', 'This one is free! ...and dead. Somebody wrote "LIES" on the cover plate.', 'A power strip, daisy-chained to another power strip. All full.']), 4200);
    }, { r: 1.3 });
  },
  // Espresso Royale: the community cork board
  cork(ik, T, C, ax, z1) {
    pic(ik, ax - 0.2, 1.6, z1 - 0.09, PI, 2.2, 1.3, { bg: '#b98a56', frameC: '#3b2416', frame: 0.06, px: 320, draw: (g, W, H) => {
      const R = srand(41), cols = ['#f4ead8', '#ffe46b', '#9fd3ff', '#ffb3c7', '#b8f0a8', '#ffffff', '#ffc27a'];
      for (let i = 0; i < 26; i++) { const x = W * (0.04 + R() * 0.84), y = H * (0.05 + R() * 0.72), w = W * (0.07 + R() * 0.06), h = H * (0.14 + R() * 0.12); g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.3); g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,30,30,0.7)'; for (let k = 0; k < 4; k++) g.fillRect(w * 0.1, h * (0.15 + k * 0.17), w * (0.4 + R() * 0.4), h * 0.05); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(w / 2, 4, 4, 0, 7); g.fill(); g.restore(); }
    } });
    cycleSpot(ik, 'cork', ax - 0.2, z1 - 1.0, 'Read the cork board', 'Cork board', [
      'ROOMMATE WANTED. Must tolerate trombone. Trombone is non-negotiable.',
      'LOST: one glove, left hand, sentimental. Last seen waving goodbye on the 22 Illini.',
      'GUITAR LESSONS. I know four chords. That is all the chords you need.',
      'SUBLEASE: studio on Green, May to August. Comes with a cat. The cat is in charge.',
      'CS 225 STUDY GROUP. Thursdays. We mostly stare at the wall, but we do it together.',
      'OPEN MIC here Friday. Poetry, songs, one guy who does bird calls. He is very good.',
      'Take what you need: tear-off tabs that say PATIENCE, A NAP, and PARTIAL CREDIT. All the PARTIAL CREDIT tabs are gone.',
      'FOR SALE: organic chemistry textbook. Never opened. Draw your own conclusions.',
    ], { key: C.key + ':cork', after: 3, pts: 8, why: 'Read the whole board' });
    ik.table(ax - 0.2, z1 - 2.6, 1.6, 0.8, { top: 'wood', topColor: C.tableC, leg: 'wood', legColor: '#2b1a10' });
    for (const [dx, ry] of [[-0.45, 0], [0.45, 0]]) ik.chair(ax - 0.2 + dx, z1 - 3.2, ry, { mat: 'wood', color: C.chairC });
    ik.npc(ax - 0.65, z1 - 3.2, { ry: 0, pose: 'read' });
  },
  // Caffe Bene: the wall of books
  books(ik, T, C, ax, z1) {
    for (const dx of [-1.0, 0.95]) ik.shelf(ax - 0.2 + dx, z1 - 0.3, 1.9, PI, { kind: 'books', h: 2.4, levels: 6, frame: '#6b4a2f' });
    cycleSpot(ik, 'books', ax - 0.2, z1 - 1.2, 'Pull a book off the wall', 'The book wall', [
      '"Calculus III: Early Transcendentals". Somebody has written "why" on every page of chapter 14.',
      'A Korean cookbook with a waffle recipe bookmarked. The bookmark is a boarding pass, ICN to ORD.',
      '"The Complete Guide to Corn" (1974). It is complete. It is 600 pages.',
      'A travel guide to Seoul. Every cafe in it is circled.',
      'A mystery novel with the last page torn out. The real mystery was this.',
      'A decorative book. It is a box. There is a gift card inside with $0.38 on it.',
      '"How to Finish Your Thesis". The spine is not even cracked.',
    ], { random: true, key: C.key + ':books', after: 3, pts: 8, why: 'Bookworm' });
    ik.sofa(ax + 0.2, z1 - 2.6, 1.6, PI, { color: C.sofaC });
  },
  // Caffe Paradiso: the upright piano
  piano(ik, T, C, ax, z1) {
    const pz = z1 - 0.42;
    ik.boxC('wood', ax, 0, pz, 1.5, 1.25, 0.6, { color: '#2b1a10', collide: true });
    ik.boxC('wood', ax, 0.68, pz - 0.4, 1.4, 0.06, 0.26, { color: '#2b1a10' });
    ik.boxC('matte', ax, 0.74, pz - 0.42, 1.3, 0.012, 0.16, { color: '#f4f1ea' });
    for (let k = 0; k < 20; k++) if (![2, 6, 9, 13, 16].includes(k)) ik.boxC('matte', ax - 0.62 + k * 0.065, 0.752, pz - 0.38, 0.03, 0.012, 0.09, { color: '#111' });
    ik.boxC('wood', ax, 0, pz - 0.95, 0.9, 0.48, 0.34, { color: '#3b2416', collide: [0, 0.5] });
    pic(ik, ax, 1.75, z1 - 0.09, PI, 0.5, 0.36, { bg: '#f4ead8', frame: 0.02, lines: ['OPEN MIC', 'FRIDAYS'], size: 0.3, fg: '#5b2a3a', weight: 800 });
    instrument(ik, 'piano', ax, pz - 1.45, 'Play the piano', T.name, [392, 440, 494, 587, 494, 440, 392, 330, 392, 494, 587, 784], { nx: ax, nz: pz - 0.4, ny: 1.3, key: C.key + ':piano', pts: 15, why: 'Open mic at ' + T.name,
      done: ['The whole cafe goes quiet, then one grad student claps without looking up from a dissertation.', 'A barista shouts "one more!" You have no more. You play the same one again.'], start: 'It is slightly out of tune, which is correct. Keep pressing E.' });
  },
  // BrewLab: the pour-over bench
  lab(ik, T, C, ax, z1) {
    const bz = z1 - 0.5;
    ik.box('steel', ax - 1.1, 0, bz - 0.35, ax + 1.1, 0.92, bz + 0.3, { color: '#c8ccd0', collide: true });
    for (let k = 0; k < 4; k++) { const x = ax - 0.8 + k * 0.5; ik.cyl('glass', x, 0.92, bz, 0.07, 0.09, 0.16, { seg: 12 }); ik.cyl('matte', x, 0.925, bz, 0.06, 0.08, 0.08, { color: '#3b2416', seg: 12 }); ik.geo('glass', new THREE.ConeGeometry(0.08, 0.1, 12, 1, true), x, 1.2, bz, { rx: PI }); ik.tube('metal', [x - 0.1, 0.92, bz + 0.12], [x - 0.1, 1.32, bz + 0.12], 0.006, 4); ik.tube('metal', [x - 0.1, 1.2, bz + 0.12], [x, 1.2, bz], 0.005, 4); }
    ik.geo('glass', new THREE.SphereGeometry(0.11, 12, 8), ax + 0.95, 1.03, bz, {}); ik.cyl('glass', ax + 0.95, 1.1, bz, 0.03, 0.03, 0.16, { seg: 8 });
    const gz = gauge(ik, ax, 1.75, z1 - 0.1, PI, 1.5, { zone: [0.42, 0.6], speed: 0.9 });
    pic(ik, ax, 2.0, z1 - 0.09, PI, 1.5, 0.2, { frame: 0, bg: '#1f6f78', fg: '#fff', str: 'EXTRACTION  ·  stop it in the green', size: 0.55 });
    ik.spot('lab', ax, bz - 1.2, 'Run a pour-over experiment', (game, s, I) => {
      const res = gz.stop();
      if (res.hit) { blip(game, 880, 0.2); toast(game, 'BrewLab result', `Extraction ${(18 + res.p * 5).toFixed(1)}%. Notes of blueberry, graham cracker and peer review. Publishable.`, 5000); if (!once(I, game, C.key + ':lab', 15, 'A publishable pour-over')) tip(game, 2, 'Good pour'); }
      else toast(game, 'BrewLab result', res.p < 0.42 ? 'Under-extracted. Sour, thin, and it knows it. Hypothesis rejected. Try again.' : 'Over-extracted. Bitter enough to grade your lab report. Try again.', 4200);
    }, { r: 1.5 });
  },
};

// ============================================================================================== bubble tea
// the counter across the back with the machines, photo menus above, booths down one wall; the shop's own toy is C.decor
function teaBar(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  const cz = z1 - 2.5, cw = Math.min(W - 1.3, 5);
  ik.counter(0, cz, cw, 0, { body: C.bodyM || 'wood', bodyColor: C.body, top: 'marble', topColor: C.topC });
  ik.box('steel', -cw / 2, 0, z1 - 0.75, cw / 2, 0.95, z1 - 0.1, { color: '#b9bdc2', collide: true });
  for (let k = 0; k < Math.floor(cw / 0.9) - 1; k++) {
    const x = -cw / 2 + 0.45 + k * 0.9;
    if (k % 3 === 0) for (const dx of [-0.15, 0.15]) { ik.cyl('steel', x + dx, 0.95, z1 - 0.42, 0.13, 0.13, 0.48, { color: '#c8ccd0', seg: 16 }); ik.cyl('matte', x + dx, 1.43, z1 - 0.42, 0.135, 0.135, 0.03, { color: '#1c1c1f', seg: 16 }); }
    else if (k % 3 === 1) { ik.boxC('plastic', x, 0.95, z1 - 0.42, 0.34, 0.42, 0.4, { color: '#f4f4f2' }); ik.cyl('plastic', x, 1.37, z1 - 0.42, 0.11, 0.11, 0.06, { color: C.accent, seg: 14 }); }
    else { ik.cyl('steel', x, 0.95, z1 - 0.42, 0.2, 0.18, 0.28, { color: '#9aa0a6', seg: 18 }); ik.cyl('matte', x, 1.2, z1 - 0.42, 0.17, 0.17, 0.02, { color: '#2a1a10', seg: 18 }); }
  }
  ik.boxC('steel', cw / 2 - 0.45, 0.95, z1 - 0.42, 0.36, 0.2, 0.4, { color: '#9aa0a6' });   // the shaker
  const shaker = dmesh(ik, new THREE.CylinderGeometry(0.06, 0.05, 0.22, 12), '#d8dce0', { metal: 0.8, rough: 0.3, at: [cw / 2 - 0.45, 1.27, z1 - 0.42] });
  for (let k = 0; k < 6; k++) ik.cyl('plastic', -cw / 2 + 0.25 + k * 0.12, 1.05, cz + 0.1, 0.045, 0.04, 0.34, { color: '#f4f1ea', seg: 10 });
  const drinks = C.drinks;
  for (let b = 0; b < 3; b++) {
    const bw = Math.min(1.5, (cw - 0.4) / 3), x = -bw - 0.1 + b * (bw + 0.1);
    pic(ik, x, H - 1.3, z1 - 0.09, PI, bw, 0.95, { frame: 0.03, frameC: '#1c1c1f', bg: C.menuBg || C.accent, glow: 1.15, px: 320, draw: (g, Wc, Hc) => {
      for (let i = 0; i < 3; i++) {
        const [nm, c] = drinks[(b * 3 + i) % drinks.length], cx = Wc * (0.18 + i * 0.32), top = Hc * 0.14;
        g.fillStyle = '#fff4ea'; g.beginPath(); g.moveTo(cx - Wc * 0.1, top); g.lineTo(cx + Wc * 0.1, top); g.lineTo(cx + Wc * 0.08, Hc * 0.72); g.lineTo(cx - Wc * 0.08, Hc * 0.72); g.fill();
        g.fillStyle = c; g.fillRect(cx - Wc * 0.095, top + Hc * 0.08, Wc * 0.19, Hc * 0.5);
        g.fillStyle = '#2a1a10'; for (let p = 0; p < 9; p++) { g.beginPath(); g.arc(cx - Wc * 0.07 + (p % 5) * Wc * 0.035, Hc * (0.66 - (p >= 5) * 0.04), Wc * 0.014, 0, 7); g.fill(); }
        g.fillStyle = C.menuFg || '#ffffff'; g.font = `800 ${Hc * 0.06}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(nm, cx, Hc * 0.82);
        g.fillStyle = C.priceFg || '#ffd27a'; g.fillText(`$${(5.25 + ((b * 3 + i) % 4) * 0.5).toFixed(2)}`, cx, Hc * 0.92);
      }
    } });
  }
  staff(ik, -cw / 4, cz + 0.75, PI, C.maker || 'Tea maker', C.lines, C.apron ?? 5, 1);
  staff(ik, cw / 4, z1 - 1.3, PI, null, null, C.apron ?? 5, 1);
  // build a drink: four choices, then the shaker
  const STEPS = [['Tea', drinks.map(d => d[0])], ['Sugar', ['0% sugar (brave)', '30% sugar', '50% sugar', '70% sugar', '100% sugar', '120% sugar (off-menu)']], ['Ice', ['no ice', 'less ice', 'regular ice', 'extra ice', 'ice on the side, somehow']], ['Topping', C.tops]];
  let step = 0, got = [];
  const cup = new THREE.Group(); cup.position.set(0.5, 1.05, cz - 0.1); ik.root.add(cup); cup.visible = false;
  const body = dmesh(ik, new THREE.CylinderGeometry(0.05, 0.04, 0.18, 12), '#e8d3b0', { parent: cup, at: [0, 0.09, 0] });
  dmesh(ik, new THREE.CylinderGeometry(0.044, 0.038, 0.05, 10), '#2a1a10', { parent: cup, at: [0, 0.03, 0.001] }).scale.set(1.04, 1, 1.04);
  dmesh(ik, new THREE.CylinderGeometry(0.007, 0.007, 0.2, 5), C.accent, { parent: cup, at: [0.012, 0.24, 0] });
  ik.spot('build', 0, cz - 0.95, C.orderL || 'Build a drink', (game, s, I) => {
    if (step < 4) { const [nm, opts] = STEPS[step], v = pickR(opts); got.push(v); step++; blip(game, 420 + step * 120, 0.1); toast(game, `${nm}  (${step} of 4)`, v + (step < 4 ? '. Press E for the next choice.' : '. Press E to shake it.'), 3400); return; }
    const [a, b, c, d] = got; step = 0; got = [];
    body.material.color.set((drinks.find(q => q[0] === a) || drinks[0])[1]);
    A.add(1.3, k => { shaker.position.y = 1.27 + Math.abs(Math.sin(k * 28)) * 0.1; shaker.rotation.z = Math.sin(k * 44) * 0.3; if ((k * 14 | 0) % 2) blip(game, 200 + Math.random() * 80, 0.03, 'square', 0.02); }, () => {
      shaker.position.y = 1.27; shaker.rotation.z = 0; cup.visible = true; A.add(0.45, q => { const e = 1 + 0.4 * Math.sin(q * PI); cup.scale.set(e, 0.2 + 0.8 * q * e, e); }, () => cup.scale.set(1, 1, 1));
      toast(game, T.name, `${a}, ${b}, ${c}, with ${d}. ${pickR(C.outro)}`, 6000);
      if (!once(I, game, C.key + ':build', 10, 'First drink at ' + T.name)) tip(game, 1, 'Bubble tea');
    });
  }, { r: 1.5 });
  // booths with small tables down the x0 wall
  for (let z = 2.2; z < cz - 2.2; z += 1.9) {
    const x = x0 + 0.6;
    ik.table(x, z, 0.72, 0.85, { top: 'wood', topColor: C.tableC, leg: 'metal', legColor: '#1c1c1f' });
    ik.booth(x, z - 0.72, 0.95, 0, { mat: C.boothM || 'leather', color: C.boothC, frame: 'wood', frameColor: C.body }); ik.booth(x, z + 0.72, 0.95, PI, { mat: C.boothM || 'leather', color: C.boothC, frame: 'wood', frameColor: C.body });
    if (r() < 0.75) { ik.npc(x, z - 0.7, { ry: 0, pose: 'sit' }); tcup(ik, x + 0.2, 0.74, z - 0.2, drinks[Math.floor(r() * drinks.length)][1]); }
    if (r() < 0.6) { ik.npc(x, z + 0.7, { ry: PI, pose: 'sit' }); tcup(ik, x - 0.18, 0.74, z + 0.2, drinks[Math.floor(r() * drinks.length)][1]); }
  }
  ik.npc(0.9, cz - 1.3, { ry: 0, pose: 'stand', name: 'Customer', say: C.customer || ['I come here to study. I have not studied here once.', 'Order the pearls warm. Trust me.'] });
  for (const dx of [-cw / 4, cw / 4]) ik.pendant(dx, H, cz - 0.3, { shade: C.accent, drop: H - 2.3, r: 0.16, k: 3 });
  if (C.neonT) neon(ik, C.neonT, x1 - 0.04, 2.5, Math.min(cz - 3, 5), -PI / 2, C.neon || C.accent, C.neonW || 2.4, 0.42, { glow: 3, font: C.neonF });
  if (C.decor) C.decor(ik, T, C, cz);
  ik.light(0, 2.5, cz - 0.5, { color: '#fff1dc', k: 3, dist: 8 });
}
const TEA_DECOR = {
  // Moge Tee: fresh fruit crates and the lucky wheel
  wheel(ik, T, C, cz) {
    const { x1, r } = T, z = 4.6;
    for (let k = 0; k < 3; k++) { const zz = 2.3 + k * 0.7; ik.boxC('wood', x1 - 0.45, 0, zz, 0.6, 0.4 + (k % 2) * 0.25, 0.6, { color: '#c9a36d', collide: [0, 1] }); for (let i = 0; i < 9; i++) ik.geo('matte', new THREE.SphereGeometry(0.07, 8, 6), x1 - 0.62 + (i % 3) * 0.17, 0.46 + (k % 2) * 0.25, zz - 0.17 + Math.floor(i / 3) * 0.17, { color: ['#ff8a1f', '#f2c12e', '#e84a5f'][k] }); }
    const SEG = ['FREE PEARLS', 'TRY AGAIN', '10% OFF', 'CHEESE FOAM', 'TRY AGAIN', 'FREE HUG', 'UPSIZE', 'A STICKER'];
    const wh = wheel(ik, x1 - 0.06, 1.7, z + 1.6, -PI / 2, 0.62, SEG, ['#ff8a1f', '#3a3a3a', '#f2c12e', '#e84a5f', '#3a3a3a', '#6ec6ff', '#9be37a', '#c9a0ff']);
    ik.spot('wheel', x1 - 1.0, z + 1.6, 'Spin the lucky wheel', (game, s, I) => {
      const i = Math.floor(Math.random() * SEG.length);
      wh.spin(i, () => { const lose = SEG[i] === 'TRY AGAIN'; blip(game, lose ? 220 : 988, 0.25); toast(game, 'Lucky wheel', lose ? 'TRY AGAIN. The wheel has spoken, and it said no.' : `${SEG[i]}! ${{ 'FREE PEARLS': 'They add a second scoop of pearls. Your straw is now a workout.', '10% OFF': 'That is fifty-two cents. You feel rich.', 'CHEESE FOAM': 'Salty, sweet, cloud on top. Do not stir it.', 'FREE HUG': 'The plush orange on the counter is pressed into your arms.', UPSIZE: 'Your drink is now the size of a traffic cone.', 'A STICKER': 'It is a smiling grapefruit. It goes on the laptop.' }[SEG[i]]}`, 5000); if (!lose && !once(I, game, C.key + ':wheel', 10, 'Lucky wheel')) tip(game, 2, 'Lucky'); }, game);
    }, { r: 1.4 });
  },
  // Teamoji: a claw machine and a wall of faces
  claw(ik, T, C, cz) {
    const { x1 } = T;
    claw(ik, x1 - 0.55, 3.4, -1, { color: '#ffd23f', title: 'PLUSH CLAW', key: C.key });
    pic(ik, x1 - 0.03, 1.9, 6.0, -PI / 2, 2.4, 1.2, { bg: '#1c1c1f', frame: 0.03, px: 256, draw: (g, W, H) => { const R = srand(9); for (let i = 0; i < 8; i++) { const cx = W * (0.07 + (i % 4) * 0.25 + 0.05), cy = H * (0.27 + Math.floor(i / 4) * 0.46), rr = H * 0.17; g.fillStyle = ['#ffd23f', '#ff8fb3', '#6ec6ff', '#9be37a'][i % 4]; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); g.fillStyle = '#1c1c1f'; const m = Math.floor(R() * 4); for (const s of [-1, 1]) { g.beginPath(); if (m === 1) g.fillRect(cx + s * rr * 0.4 - rr * 0.14, cy - rr * 0.22, rr * 0.28, rr * 0.08); else g.arc(cx + s * rr * 0.4, cy - rr * 0.2, rr * 0.1, 0, 7); g.fill(); } g.lineWidth = 5; g.strokeStyle = '#1c1c1f'; g.beginPath(); if (m === 2) g.arc(cx, cy + rr * 0.25, rr * 0.18, 0, 7); else if (m === 3) { g.moveTo(cx - rr * 0.4, cy + rr * 0.3); g.lineTo(cx + rr * 0.4, cy + rr * 0.3); } else g.arc(cx, cy + rr * 0.1, rr * 0.45, 0.3, PI - 0.3); g.stroke(); } } });
  },
  // Latea: a lounge with a wall of sticky notes you can add to
  notes(ik, T, C, cz) {
    const { x1, r } = T, z = 4.4;
    ik.sofa(x1 - 0.55, 2.6, 1.8, -PI / 2, { color: C.boothC }); ik.roundTable(x1 - 1.4, 2.6, 0.3, { h: 0.45, top: 'marble' }); ik.npc(x1 - 0.6, 2.3, { ry: -PI / 2, pose: 'sit' });
    const NOTES = ['passed orgo!!', 'J + M', 'send help (and boba)', 'I-L-L', '4.0 loading...', 'hi mom', 'taro supremacy', 'day 3 of finals', 'she said yes!', 'need sleep', 'ur doing great', 'CS 124 survivor', 'go illini', 'call ur grandma'];
    const cols = ['#ffe46b', '#ffb3c7', '#9fd3ff', '#b8f0a8', '#ffc27a', '#e0c3ff'];
    const stick = (g, W, H, R, txt) => { const x = W * (0.03 + R() * 0.82), y = H * (0.05 + R() * 0.72), s = H * 0.2; g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.35); g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(0, 0, s, s); g.fillStyle = '#333'; g.font = `600 ${s * 0.2}px "Comic Sans MS", "Marker Felt", cursive`; g.textAlign = 'center'; const w = txt.split(' '), half = Math.ceil(w.length / 2); g.fillText(w.slice(0, half).join(' '), s / 2, s * 0.38, s * 0.92); g.fillText(w.slice(half).join(' '), s / 2, s * 0.64, s * 0.92); g.restore(); };
    const bd = board(ik, x1 - 0.04, 1.65, z + 2.2, -PI / 2, 2.6, 1.4, (g, W, H) => { g.fillStyle = '#f7efe6'; g.fillRect(0, 0, W, H); const R = srand(5); for (let i = 0; i < 16; i++) stick(g, W, H, R, NOTES[i % NOTES.length]); }, { bg: '#f7efe6', px: 320 });
    const MINE = ['you were here', 'boba > sleep', 'I talked to the Alma Mater. She listened.', 'squirrels know', 'future me: you passed', 'the 22 will come', 'extra pearls forever'];
    let n = 0;
    ik.spot('notes', x1 - 1.1, z + 2.2, 'Leave a sticky note', (game, s, I) => { const t = MINE[n++ % MINE.length]; bd.redraw((g, W, H) => stick(g, W, H, Math.random, t)); blip(game, 700, 0.06); toast(game, 'Sticky note wall', `You write "${t}" and press it on with your thumb. It is part of the wall now.`, 4200); if (!once(I, game, C.key + ':note', 8, 'Left your mark')) if (n % 3 === 0) tip(game, 1, 'Note'); }, { r: 1.4 });
  },
  // Matcha En: whisk a bowl at the tea table
  whisk(ik, T, C, cz) {
    const { x1, H } = T, z = 4.2, x = x1 - 0.5;
    ik.box('wood', x - 0.35, 0, z - 0.8, x + 0.3, 0.8, z + 0.8, { color: '#b08a62', collide: true });
    ik.cyl('matte', x - 0.05, 0.8, z, 0.11, 0.07, 0.08, { color: '#2b2d30', seg: 16 }); ik.cyl('matte', x - 0.05, 0.86, z, 0.095, 0.095, 0.012, { color: '#7fa650', seg: 16 });
    const wk = dmesh(ik, new THREE.CylinderGeometry(0.012, 0.04, 0.16, 10), '#d9c08a', { at: [x - 0.05, 0.96, z] });
    ik.cyl('matte', x - 0.05, 0.8, z + 0.5, 0.05, 0.05, 0.09, { color: '#1c1c1f', seg: 12 }); ik.cyl('matte', x - 0.05, 0.8, z - 0.5, 0.06, 0.06, 0.02, { color: '#7fa650', seg: 12 });
    for (let k = 0; k < 3; k++) { ik.box('fabric', x1 - 0.06, H - 1.5, z - 0.75 + k * 0.52, x1 - 0.045, H - 0.5, z - 0.27 + k * 0.52, { color: '#3d5a2c' }); }
    const gz = gauge(ik, x1 - 0.06, 1.5, z, -PI / 2, 1.2, { zone: [0.4, 0.6], speed: 1.25, zoneC: '#9be37a', barC: '#2b3a22' });
    const A = anim(ik);
    ik.spot('whisk', x - 1.0, z, 'Whisk a bowl of matcha', (game, s, I) => {
      const res = gz.stop(); A.add(1.0, k => { wk.position.x = x - 0.05 + Math.sin(k * 50) * 0.04; wk.position.z = z + Math.cos(k * 37) * 0.04; }, () => wk.position.set(x - 0.05, 0.96, z));
      if (res.hit) { blip(game, 784, 0.2); toast(game, 'Matcha En', 'A fine jade foam, no lumps, tiny bubbles. Bow to the bowl. The bowl has earned it.', 4800); if (!once(I, game, C.key + ':whisk', 15, 'Perfect matcha foam')) tip(game, 2, 'Good whisk'); }
      else toast(game, 'Matcha En', pickR(['Lumpy. The whisk goes in a W, not a circle. Stop the marker in the green.', 'More froth on your sleeve than in the bowl. Try again.', 'Too slow: it is now just very expensive pond water.']), 4000);
    }, { r: 1.4 });
  },
};

// ============================================================================================== Yummy Future (the robot barista)
function robotCafe(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  const gz = z1 - 3.3, zr = z1 - 1.85, a = x0 + 0.35, b = x1 - 0.35;
  ik.box('plastic', a, 0, gz, b, 0.95, gz + 0.5, { color: '#f4f4f8', collide: [0, 2.6] });
  ik.box('glass', a, 0.95, gz + 0.22, b, 2.35, gz + 0.26, {});
  ik.box('plastic', a, 2.35, gz, b, 2.62, gz + 0.5, { color: C.accent });
  ik.box('glow', a, 2.33, gz - 0.005, b, 2.35, gz + 0.5, { color: G('#c9b8ff', 1.8) });
  ik.box('plastic', a, 0, z1 - 0.8, b, 0.92, z1 - 0.1, { color: '#e9e9f0', collide: true });
  for (const sx of [a, b]) ik.box('plastic', Math.min(sx, sx + Math.sign(-sx) * 0.08), 0, gz, Math.max(sx, sx + Math.sign(-sx) * 0.08), 2.62, z1 - 0.1, { color: '#f4f4f8' });
  // machines along the back, cup towers at one side
  ik.boxC('steel', -0.9, 0.92, z1 - 0.45, 0.6, 0.45, 0.45, { color: '#c8ccd0' }); ik.boxC('matte', -0.9, 1.37, z1 - 0.45, 0.62, 0.05, 0.47, { color: '#1c1c1f' });
  ik.boxC('plastic', 0.2, 0.92, z1 - 0.45, 0.4, 0.6, 0.4, { color: '#f4f4f8' }); ik.boxC('glow', 0.2, 1.25, z1 - 0.66, 0.24, 0.16, 0.01, { color: G('#8fd0ff', 1.5) });
  for (let k = 0; k < 4; k++) { ik.cyl('glass', 1.0 + k * 0.16, 0.92, z1 - 0.45, 0.045, 0.045, 0.28, { seg: 8 }); ik.cyl('matte', 1.0 + k * 0.16, 0.925, z1 - 0.45, 0.04, 0.04, 0.2, { color: ['#7a3d12', '#f4ead8', '#7fa650', '#c8553d'][k], seg: 8 }); }
  for (const dz of [-0.2, 0.15]) ik.cyl('plastic', b - 0.45, 0, zr + dz, 0.05, 0.05, 1.5, { color: '#f4f1ea', seg: 10 });
  // the arm: shoulder turns, elbow dips
  ik.cyl('plastic', 0, 0, zr, 0.2, 0.26, 0.95, { color: '#f4f4f8', collide: true });
  const sh = new THREE.Group(); sh.position.set(0, 0.95, zr); sh.scale.setScalar(1.35); ik.root.add(sh);
  dmesh(ik, new THREE.CylinderGeometry(0.13, 0.15, 0.22, 16), '#f4f4f8', { parent: sh, rough: 0.3, at: [0, 0.11, 0] });
  const up = new THREE.Group(); up.position.y = 0.24; up.rotation.z = -0.5; sh.add(up);
  dmesh(ik, new THREE.BoxGeometry(0.12, 0.62, 0.12), '#f4f4f8', { parent: up, rough: 0.3, at: [0, 0.31, 0] });
  dmesh(ik, new THREE.SphereGeometry(0.085, 12, 8), C.accent, { parent: up, at: [0, 0.62, 0] });
  const fo = new THREE.Group(); fo.position.y = 0.62; fo.rotation.z = -1.2; up.add(fo);
  dmesh(ik, new THREE.BoxGeometry(0.09, 0.5, 0.09), '#f4f4f8', { parent: fo, rough: 0.3, at: [0, 0.25, 0] });
  for (const s of [-1, 1]) dmesh(ik, new THREE.BoxGeometry(0.02, 0.12, 0.06), '#2b2d30', { parent: fo, at: [s * 0.05, 0.56, 0] });
  const held = dmesh(ik, new THREE.CylinderGeometry(0.04, 0.033, 0.13, 10), '#f4f1ea', { parent: fo, at: [0, 0.57, 0] }); held.visible = false;
  dmesh(ik, new THREE.SphereGeometry(0.03, 8, 6), '#7dffa0', { parent: sh, glow: 2.5, at: [0.13, 0.15, 0] });
  const S = { busy: false };
  ik.onUpdate((dt, t) => { if (!S.busy) { sh.rotation.y += (0.4 + Math.sin(t * 0.5) * 0.6 - sh.rotation.y) * Math.min(1, dt * 2); fo.rotation.z = -1.2 + Math.sin(t * 1.3) * 0.08; } });
  const go = (to, dur, then, dip) => { const from = sh.rotation.y; A.add(dur, k => { const e = k * k * (3 - 2 * k); sh.rotation.y = from + (to - from) * e; fo.rotation.z = -1.2 - (dip ? Math.sin(k * PI) * 0.4 : 0); }, then); };
  // the status screen over the glass, and the order kiosks
  const scr = board(ik, 0, 2.49, gz - 0.012, PI, Math.min(3.2, b - a - 0.4), 0.22, (g, Wc, Hc) => { g.fillStyle = '#fff'; g.font = `800 ${Hc * 0.5}px system-ui`; g.textAlign = 'center'; g.fillText('ROBOT BARISTA  ·  ORDER AT THE KIOSK', Wc / 2, Hc / 2); }, { bg: C.accent, glow: 1.3, px: 96 });
  const say = (s2, col = '#fff') => scr.redraw((g, Wc, Hc) => { g.fillStyle = C.accent; g.fillRect(0, 0, Wc, Hc); g.fillStyle = col; g.font = `800 ${Hc * 0.5}px system-ui`; g.textAlign = 'center'; g.fillText(s2, Wc / 2, Hc / 2); });
  for (const kx of [-1.1, 1.1]) { ik.cyl('metal', kx, 0, gz - 1.1, 0.03, 0.03, 1.1, { color: '#c8ccd0' }); ik.cyl('metal', kx, 0, gz - 1.1, 0.18, 0.2, 0.02, { color: '#c8ccd0' }); ik.boxC('plastic', kx, 1.1, gz - 1.1, 0.34, 0.26, 0.03, { color: '#1c1c1f' }); ik.screen('menu', kx, 1.23, gz - 1.12, 0.3, 0.22, { ry: PI, title: 'Tap to order' }); }
  const cup = new THREE.Group(); cup.position.set(0.55, 0.95, gz + 0.1); ik.root.add(cup); cup.visible = false;
  dmesh(ik, new THREE.CylinderGeometry(0.047, 0.036, 0.17, 12), '#f4f1ea', { parent: cup, at: [0, 0.085, 0] }); dmesh(ik, new THREE.CylinderGeometry(0.049, 0.049, 0.016, 12), C.accent, { parent: cup, at: [0, 0.178, 0] });
  let n = 112;
  ik.spot('robot-order', -1.1, gz - 1.75, 'Order from the robot', (game, s, I) => {
    if (S.busy) { toast(game, T.name, 'The arm is busy. It does not rush. It has never once been late for class.', 3000); return; }
    S.busy = true; n++; cup.visible = false; const d = C.gen(n);
    say(`NOW MAKING  A${n}`, '#ffe46b'); toast(game, T.name, `Order A${n} sent. Watch the arm.`, 2600); blip(game, 520, 0.08, 'square', 0.05);
    go(0.1, 0.7, () => { held.visible = true; blip(game, 700, 0.05, 'square', 0.04); go(-PI / 2, 0.9, () => go(-PI / 2, 1.1, () => go(PI / 2, 1.1, () => {
      held.visible = false; cup.visible = true; A.add(0.4, q => { const e = 1 + 0.4 * Math.sin(q * PI); cup.scale.set(e, 0.2 + 0.8 * q * e, e); }, () => cup.scale.set(1, 1, 1));
      say(`A${n} READY  ·  ENJOY`, '#7dffa0'); blip(game, 988, 0.2); toast(game, `Order A${n}`, d, 5600); S.busy = false;
      if (!once(I, game, C.key + ':robot', 12, 'Served by a robot')) tip(game, 1, 'Robot coffee');
    }), true)); });
  }, { r: 1.4 });
  ik.spot('robot-wave', 1.1, gz - 1.0, 'Wave at the robot', (game, s, I) => {
    if (S.busy) return; S.busy = true; const y0 = sh.rotation.y;
    A.add(1.6, k => { sh.rotation.y = y0 + (PI / 2 - y0) * Math.min(1, k * 3); fo.rotation.z = -0.4 + Math.sin(k * 22) * 0.45; }, () => { S.busy = false; });
    toast(game, T.name, pickR(['It waves back. The wave is statistically indistinguishable from a human one (p < 0.05).', 'It waves, then points at the tip jar. There is no tip jar. It is pointing at where one could go.', 'It gives you a little salute. An ECE senior project somewhere just got an A.']), 4600); blip(game, 880, 0.08, 'square', 0.04); setTimeout(() => blip(game, 1175, 0.1, 'square', 0.04), 120);
    once(I, game, C.key + ':wave', 6, 'Made a robot friend');
  }, { r: 1.3 });
  // seats: white high tops and a bench
  for (let z = 2.6; z < gz - 2.6; z += 2.0) for (const sx of [x0 + 0.8, x1 - 0.8]) { ik.roundTable(sx, z, 0.36, { h: 1.05, top: 'marble', leg: 'metal', legColor: '#c8ccd0' }); ik.stool(sx, z - 0.6, { h: 0.78, color: C.accent }); ik.stool(sx, z + 0.6, { h: 0.78, color: C.accent }); if (r() < 0.6) { ik.npc(sx, z - 0.6, { ry: 0, pose: 'sit' }); mug(ik, sx + 0.1, 1.05, z - 0.1, '#f4f1ea', C.matcha ? '#7fa650' : '#3b2416'); } }
  ik.npc(-0.2, gz - 1.5, { ry: 0, pose: 'stand', name: 'Engineering student', say: ['Six axes, half-millimetre repeatability, and it draws a better rosetta than I do.', 'The founders were Illinois students. The robot still has not graduated.', 'I asked it for a job reference. It handed me a latte.'] });
  neon(ik, C.neonT, x0 + 0.04, 2.5, 5.0, PI / 2, C.accent, 2.8, 0.4, { glow: 3 });
  pic(ik, x1 - 0.03, 1.8, 4.6, -PI / 2, 1.6, 1.0, { bg: '#f4f4f8', frame: 0.02, frameC: C.accent, draw: (g, Wc, Hc) => { g.strokeStyle = C.accent; g.lineWidth = 6; g.beginPath(); g.moveTo(Wc * 0.2, Hc * 0.8); g.lineTo(Wc * 0.2, Hc * 0.55); g.lineTo(Wc * 0.45, Hc * 0.3); g.lineTo(Wc * 0.7, Hc * 0.45); g.stroke(); g.fillStyle = C.accent; for (const [px, py] of [[0.2, 0.55], [0.45, 0.3], [0.7, 0.45]]) { g.beginPath(); g.arc(Wc * px, Hc * py, 10, 0, 7); g.fill(); } g.fillRect(Wc * 0.12, Hc * 0.8, Wc * 0.16, Hc * 0.06); g.fillStyle = '#333'; g.font = `700 ${Hc * 0.09}px system-ui`; g.textAlign = 'center'; g.fillText('Humans drink it. Robots make it. For now.', Wc / 2, Hc * 0.94); } });
  ik.light(0, 2.2, zr, { color: '#e8e0ff', k: 3.5, dist: 7 });
}

// ============================================================================================== record shops
const ALBUMS = [
  ['The Quad Squirrels', 'Acorn Economy'], ['Boneyard Creek Revival', 'Flood Stage'], ['The Morrow Plots', 'Do Not Shade the Corn'], ['Altgeld Chimes', 'A Quarter Past'],
  ['Late Bus 22', 'Illini Limited'], ['Corn Desert', 'Flat Horizon'], ['Green Street Midnight', 'Open Till Three'], ['Section AL1', 'Curve the Final'],
  ['Wind Chill Factor', 'February on the Quad'], ['The South Farms', 'Smells Like Tuesday'], ['Kneeling Bus', 'Please Hold On'], ['Prairie Fire', 'Controlled Burn'],
  ['Eternal Flame', 'Kiss Under the Lamp'], ['The Pre-Reqs', 'Waitlisted Again'], ['Unofficial', 'Green Shirt, Grey Morning'], ['Pizza FM', 'Live From the Basement'],
];
function cover(g, x, y, s, R) {
  const cols = ['#e94f37', '#1f6f78', '#f2c12e', '#13294b', '#ff5f05', '#5b3a7a', '#2f5d3a', '#f4ead8', '#1c1c1f', '#e0a030'];
  const c1 = cols[Math.floor(R() * cols.length)], c2 = cols[Math.floor(R() * cols.length)], c3 = cols[Math.floor(R() * cols.length)];
  g.fillStyle = c1; g.fillRect(x, y, s, s); g.fillStyle = c2; const m = Math.floor(R() * 5);
  if (m === 0) { g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.32, 0, 7); g.fill(); g.fillStyle = c3; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.12, 0, 7); g.fill(); }
  else if (m === 1) for (let i = 0; i < 5; i++) g.fillRect(x, y + s * (0.1 + i * 0.18), s, s * 0.08);
  else if (m === 2) { g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + s / 2, y + s * 0.2); g.lineTo(x + s, y + s); g.fill(); g.fillStyle = c3; g.beginPath(); g.arc(x + s * 0.75, y + s * 0.25, s * 0.1, 0, 7); g.fill(); }
  else if (m === 3) { g.fillRect(x + s * 0.15, y + s * 0.15, s * 0.7, s * 0.7); g.fillStyle = c3; g.fillRect(x + s * 0.3, y + s * 0.3, s * 0.4, s * 0.4); }
  else for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + s * (0.2 + (i % 3) * 0.3), y + s * (0.2 + Math.floor(i / 3) * 0.3), s * 0.09, 0, 7); g.fill(); }
}
function records(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  const sleeves = ['#e94f37', '#1f6f78', '#f2c12e', '#13294b', '#ff5f05', '#5b3a7a', '#2f5d3a', '#f4ead8', '#1c1c1f', '#e0a030', '#c9c2b2'];
  // a record bin: a wooden trough on legs, sleeves standing in it (along z)
  const bin = (x, za, zb, d = 0.6) => {
    ik.box('wood', x - d / 2, 0.55, za, x + d / 2, 0.8, zb, { color: C.wood, collide: [0, 1.15] });
    ik.box('wood', x - d / 2 + 0.04, 0, za + 0.04, x + d / 2 - 0.04, 0.55, zb - 0.04, { color: C.wood2 || '#3b2a1e' });
    for (let z = za + 0.05; z < zb - 0.05; z += 0.045) { if (r() < 0.12) continue; ik.box('matte', x - 0.155, 0.8, z, x + 0.155, 1.09 + r() * 0.03, z + 0.03, { color: sleeves[Math.floor(r() * sleeves.length)] }); }
    for (let z = za + 0.6; z < zb - 0.3; z += 0.9) ik.box('plastic', x - 0.17, 0.8, z, x + 0.17, 1.16, z + 0.008, { color: '#f4f1ea' });
  };
  bin(x0 + 0.36, 2.2, z1 - 3.4);
  const ix = -1.15; bin(ix - 0.31, 4.2, z1 - 4.2); bin(ix + 0.31, 4.2, z1 - 4.2);
  for (const [lbl, z] of [['ROCK', 4.6], ['JAZZ', 6.6], ['LOCAL', 8.6], ['SOUL', 10.6]]) if (z < z1 - 4.4) hang(ik, lbl, ix, 2.25, z, 0, 0.7, 0.2, C.accent, '#fff', H);
  // album covers on the wall above the bins
  for (let k = 0; k < 3; k++) { const z = 3.4 + k * 3.0; if (z > z1 - 3.6) break; pic(ik, x0 + 0.03, 2.1, z, PI / 2, 2.4, 0.62, { frame: 0.02, bg: C.wallDark || '#22201e', px: 160, draw: (g, Wc, Hc) => { const R = srand(60 + k * 9); for (let i = 0; i < 4; i++) cover(g, Wc * (0.02 + i * 0.247), Hc * 0.05, Hc * 0.9, R); } }); }
  // the counter by the door, with the dollar bin in front
  const cx = x1 - 1.0;
  ik.counter(cx, 3.1, 2.4, PI / 2, { body: 'wood', bodyColor: C.wood, top: 'wood', topColor: '#2b1a10', h: 1.0 });
  staff(ik, cx + 0.6, 3.1, -PI / 2, C.clerk || 'Record clerk', C.lines, C.apron ?? 2, 1);
  ik.boxC('wood', cx - 0.7, 0, 1.5, 0.6, 0.45, 0.8, { color: '#c9a36d', collide: [0, 0.8] });
  for (let z = 1.18; z < 1.85; z += 0.045) ik.box('matte', cx - 0.86, 0.45, z, cx - 0.54, 0.76, z + 0.03, { color: sleeves[Math.floor(r() * sleeves.length)] });
  pic(ik, cx - 0.7, 0.3, 1.09, PI, 0.5, 0.22, { frame: 0, bg: '#ffe46b', fg: '#1c1c1f', str: 'ALL $1', size: 0.7, weight: 900 });
  cycleSpot(ik, 'dollar', cx - 1.3, 1.6, 'Dig through the dollar bin', 'Dollar bin', [
    'A polka record. The accordionist on the cover is having the best day of his life.',
    '"Relaxing Sounds of the Interstate, Vol. 2". Somebody loved it enough to buy volume two.',
    'A self-help LP: "Speak With Confidence". The sleeve is empty. It left with confidence.',
    'A marching band album, 1971. You can hear the hats.',
    'A Christmas record, in July, with a coffee ring exactly on Santa.',
    'Whale songs. Side B is the same whale, but annoyed.',
  ], { random: true, key: C.key + ':dollar', after: 2, pts: 5, why: 'Dollar bin diver' });
  // tapes and CDs on the far wall, posters
  for (let z = 5.4; z < z1 - 3.6; z += 1.95) ik.shelf(x1 - 0.24, z + 0.95, 1.9, -PI / 2, { kind: 'books', h: 2.0, levels: 6, frame: C.wood, d: 0.4 });
  ik.poster(x1 - 0.03, 1.9, 4.75, 0.6, 0.85, -PI / 2, { title: 'LIVE', sub: 'in the basement', colors: ['#1c1c1f', C.accent, '#f4ead8'] });
  // flipping through the crates
  let found = 0;
  ik.spot('crate', ix + 1.1, 6.2, 'Flip through the records', (game, s, I) => {
    const rare = Math.random() < 0.18, [band, album] = pickR(ALBUMS); blip(game, 300 + Math.random() * 200, 0.04, 'triangle', 0.05); found++;
    if (rare) { blip(game, 988, 0.25); toast(game, 'A rare find!', `${band}, "${album}": first pressing, orange vinyl, still sealed. You hold it like a baby bird.`, 5200); if (!once(I, game, C.key + ':rare', 15, 'Crate digger')) tip(game, 3, 'Rare find'); }
    else toast(game, `Record ${found}`, `${band}: "${album}". ${pickR(['Good condition. Someone wrote "Dave" on it. Thanks, Dave.', 'The clerk nods at you. It is a good one.', 'Ring wear, a little warp. It has lived.', 'You have never heard of them. That is the point.', 'Gatefold. There is a poster inside. The poster is of corn.'])}`, 4400);
  }, { r: 1.6 });
  // the listening station at the back
  const tx = Math.min(1.3, x1 - 1.6), tz = z1 - 0.55;
  ik.box('wood', tx - 0.8, 0, tz - 0.35, tx + 0.8, 0.9, tz + 0.3, { color: C.wood, collide: true });
  ik.boxC('matte', tx - 0.25, 0.9, tz, 0.5, 0.07, 0.42, { color: '#1c1c1f' });
  const plat = new THREE.Group(); plat.position.set(tx - 0.3, 0.985, tz); ik.root.add(plat);
  dmesh(ik, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 28), '#111', { parent: plat, rough: 0.3 });
  dmesh(ik, new THREE.CylinderGeometry(0.06, 0.06, 0.014, 16), C.accent, { parent: plat });
  dmesh(ik, new THREE.BoxGeometry(0.03, 0.016, 0.02), '#f4f1ea', { parent: plat, at: [0.04, 0, 0] });
  const arm = new THREE.Group(); arm.position.set(tx - 0.06, 1.0, tz + 0.15); ik.root.add(arm);
  dmesh(ik, new THREE.BoxGeometry(0.012, 0.012, 0.26), '#c8ccd0', { parent: arm, metal: 0.8, at: [0, 0, -0.13] }); arm.rotation.y = -0.5;
  for (const dx of [0.3, 0.55]) { ik.boxC('matte', tx + dx, 0.9, tz, 0.2, 0.34, 0.24, { color: '#2b1a10' }); ik.cyl('matte', tx + dx, 1.02, tz - 0.125, 0.07, 0.07, 0.01, { color: '#111', seg: 14, rx: PI / 2 }); }
  ik.tube('matte', [tx - 0.7, 1.5, tz + 0.28], [tx - 0.5, 1.5, tz + 0.28], 0.012, 6, { color: '#1c1c1f' });
  for (const dx of [-0.7, -0.5]) ik.cyl('matte', tx + dx, 1.42, tz + 0.26, 0.05, 0.05, 0.04, { color: '#1c1c1f', seg: 12, rx: PI / 2 });
  const S = { on: false };
  ik.onUpdate((dt) => { if (S.on) plat.rotation.y -= dt * 3.5; });
  const RIFFS = [[330, 392, 494, 392, 440, 523, 440, 392, 330, 294, 330, 392], [262, 330, 392, 523, 494, 392, 330, 294, 262, 196, 262, 330], [440, 440, 523, 440, 392, 330, 392, 440, 523, 587, 523, 440]];
  ik.spot('needle', tx - 0.2, tz - 1.2, 'Drop the needle', (game, s, I) => {
    if (S.on) return; S.on = true; const riff = pickR(RIFFS), [band, album] = pickR(ALBUMS); let last = -1; arm.rotation.y = -0.15;
    blip(game, 120, 0.15, 'sawtooth', 0.03); toast(game, 'Listening station', `Now playing: ${band}, "${album}". A little crackle, then it kicks in.`, 4400);
    A.add(4.2, k => { const i = Math.floor(k * riff.length); if (i !== last && i < riff.length) { last = i; blip(game, riff[i], 0.3, 'triangle', 0.1); blip(game, riff[i] / 2, 0.3, 'sine', 0.06); } }, () => { S.on = false; arm.rotation.y = -0.5; if (!once(I, game, C.key + ':needle', 10, 'Needle drop')) tip(game, 1, 'Side B'); });
  }, { r: 1.5 });
  ik.npc(ix + 1.05, 8.4, { ry: -PI / 2, pose: 'stand', name: 'Crate digger', say: C.digger || ['I only buy records I already own. For safety.', 'Vinyl sounds warmer. I cannot prove it. Do not ask me to prove it.', 'I found a first pressing here once. I think about it every day.'] });
  ik.npc(x0 + 1.0, 4.0, { ry: -PI / 2, pose: 'stand' });
  if (C.neonT) neon(ik, C.neonT, 0, 2.9, 0.07, 0, C.neon || C.accent, C.neonW || 2.2, 0.42, { glow: 3, font: C.neonF });
  ik.light(tx, 2.3, tz - 1, { color: '#ffd9a8', k: 3, dist: 7 });
}

// ============================================================================================== Gameday Spirit (Illini gear)
const HATS = [
  ['Block I snapback', (g, W, H) => { g.fillStyle = '#13294b'; g.beginPath(); g.ellipse(W / 2, H * 0.36, W * 0.21, H * 0.13, 0, PI, 0); g.fill(); g.fillRect(W * 0.29, H * 0.345, W * 0.5, H * 0.03); g.fillStyle = '#ff5f05'; g.font = `900 ${H * 0.1}px Georgia, serif`; g.textAlign = 'center'; g.fillText('I', W / 2, H * 0.3); }, 'Clean. You look like you have opinions about the two-deep.'],
  ['Orange bucket hat', (g, W, H) => { g.fillStyle = '#ff5f05'; g.beginPath(); g.ellipse(W / 2, H * 0.36, W * 0.3, H * 0.045, 0, 0, 7); g.fill(); g.fillRect(W * 0.32, H * 0.22, W * 0.36, H * 0.14); g.beginPath(); g.ellipse(W / 2, H * 0.22, W * 0.18, H * 0.04, 0, 0, 7); g.fill(); }, 'Tailgate dad energy. You suddenly know how to grill.'],
  ['Foam corn cob', (g, W, H) => { g.fillStyle = '#f2c12e'; g.beginPath(); g.ellipse(W / 2, H * 0.2, W * 0.1, H * 0.19, 0, 0, 7); g.fill(); g.fillStyle = '#d9a41c'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(W * (0.45 + (i % 3) * 0.05), H * (0.08 + Math.floor(i / 3) * 0.06), W * 0.016, 0, 7); g.fill(); } g.fillStyle = '#3d7d3a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * W * 0.1, H * 0.3, W * 0.05, H * 0.1, s * 0.5, 0, 7); g.fill(); } }, 'It is a metre of foam corn. Nobody behind you can see the game. Worth it.'],
  ['Pom-pom beanie', (g, W, H) => { g.fillStyle = '#ff5f05'; g.beginPath(); g.ellipse(W / 2, H * 0.37, W * 0.21, H * 0.14, 0, PI, 0); g.fill(); g.fillStyle = '#13294b'; g.fillRect(W * 0.29, H * 0.33, W * 0.42, H * 0.05); g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(W / 2, H * 0.2, W * 0.06, 0, 7); g.fill(); }, 'For the November games, when the wind comes straight from Canada.'],
  ['Coach visor', (g, W, H) => { g.fillStyle = '#f4f1ea'; g.fillRect(W * 0.3, H * 0.33, W * 0.4, H * 0.04); g.fillStyle = '#13294b'; g.beginPath(); g.ellipse(W * 0.62, H * 0.37, W * 0.2, H * 0.03, 0.1, 0, 7); g.fill(); }, 'You fold your arms without meaning to. Somebody hands you a clipboard.'],
  ['Orange cowboy hat', (g, W, H) => { g.fillStyle = '#ff5f05'; g.beginPath(); g.ellipse(W / 2, H * 0.34, W * 0.36, H * 0.05, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(W / 2, H * 0.27, W * 0.16, H * 0.1, 0, PI, 0); g.fill(); g.fillRect(W * 0.34, H * 0.26, W * 0.32, H * 0.08); g.fillStyle = '#13294b'; g.fillRect(W * 0.34, H * 0.3, W * 0.32, H * 0.025); }, 'Yee-haw, but make it Big Ten.'],
];
function gear(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  // folded tees and hoodies down one wall, jerseys on the other
  for (let z = 2.2; z < z1 - 2.4; z += 1.95) ik.shelf(x0 + 0.25, z + 0.95, 1.9, PI / 2, { kind: 'clothes', h: 2.3, levels: 6, frame: '#13294b' });
  const nums = ['77', '50', '1', '11', '5', '45', '25'];
  ik.tube('chrome', [x1 - 0.12, 1.95, 5.2], [x1 - 0.12, 1.95, z1 - 2.6], 0.014, 6);
  for (let k = 0, z = 5.6; z < z1 - 2.8; z += 1.15, k++) pic(ik, x1 - 0.1, 1.5, z, -PI / 2, 0.85, 0.95, { frame: 0, bg: '#f4f1ea', px: 200, draw: (g, Wc, Hc) => {
    const a = k % 2 ? '#13294b' : '#ff5f05', b = k % 2 ? '#ff5f05' : '#13294b';
    g.fillStyle = a; g.beginPath(); g.moveTo(Wc * 0.3, Hc * 0.08); g.lineTo(Wc * 0.42, Hc * 0.04); g.quadraticCurveTo(Wc * 0.5, Hc * 0.13, Wc * 0.58, Hc * 0.04); g.lineTo(Wc * 0.7, Hc * 0.08); g.lineTo(Wc * 0.96, Hc * 0.26); g.lineTo(Wc * 0.84, Hc * 0.4); g.lineTo(Wc * 0.74, Hc * 0.32); g.lineTo(Wc * 0.74, Hc * 0.96); g.lineTo(Wc * 0.26, Hc * 0.96); g.lineTo(Wc * 0.26, Hc * 0.32); g.lineTo(Wc * 0.16, Hc * 0.4); g.lineTo(Wc * 0.04, Hc * 0.26); g.closePath(); g.fill();
    g.fillStyle = b; g.font = `900 ${Hc * 0.34}px Georgia, serif`; g.textAlign = 'center'; g.fillText(nums[k % nums.length], Wc / 2, Hc * 0.6); g.font = `800 ${Hc * 0.08}px system-ui`; g.fillText('ILLINOIS', Wc / 2, Hc * 0.3);
  } });
  // round racks down the middle
  for (let k = 0, z = 4.4; z < z1 - 4.4; z += 2.5, k++) {
    const x = k % 2 ? 1.25 : -1.2;
    ik.cyl('chrome', x, 0, z, 0.03, 0.03, 1.45, { seg: 8 }); ik.cyl('chrome', x, 0, z, 0.25, 0.28, 0.03, { seg: 14 }); ik.geo('chrome', new THREE.TorusGeometry(0.55, 0.014, 6, 28), x, 1.45, z, { rx: PI / 2 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; ik.boxC('fabric', x + Math.cos(a) * 0.55, 0.62, z + Math.sin(a) * 0.55, 0.42, 0.8, 0.03, { ry: -a + PI / 2, color: ['#ff5f05', '#13294b', '#f4f1ea', '#ff5f05', '#9aa0a6'][i % 5] }); }
    ik.solidCircle(x, z, 0.62, 0, 1.5);
  }
  // checkout by the door, foam fingers in a bin
  const cx = x1 - 1.0;
  ik.counter(cx, 3.0, 2.4, PI / 2, { body: 'wood', bodyColor: '#13294b', top: 'wood', topColor: '#c9a36d', h: 1.0 });
  staff(ik, cx + 0.6, 3.0, -PI / 2, 'Gear expert', ['Hoodies are buy one, think about a second one.', 'We sell more orange in one Saturday than a paint store does all year.', 'The foam corn cob hat? Yes, people buy it. Yes, on purpose.', 'Size up. You are going to wear it over three other layers in November.'], 0, 1);
  ik.cyl('plastic', cx - 0.75, 0, 1.5, 0.3, 0.26, 0.6, { color: '#13294b', seg: 16, collide: [0, 1.2] });
  for (let i = 0; i < 6; i++) { const a = i * 1.05, fx = cx - 0.75 + Math.cos(a) * 0.14, fz = 1.5 + Math.sin(a) * 0.14; ik.boxC('matte', fx, 0.5, fz, 0.22, 0.42, 0.05, { color: '#ff5f05', ry: a }); ik.boxC('matte', fx, 0.92, fz, 0.06, 0.26, 0.05, { color: '#ff5f05', ry: a }); }
  // hats along the back wall around the mirror
  const mx = 0;
  for (const sx of [-1, 1]) for (let lv = 0; lv < 4; lv++) { const y = 0.9 + lv * 0.42; ik.box('wood', mx + sx * 0.75, y - 0.03, z1 - 0.38, mx + sx * (W / 2 - 0.3), y, z1 - 0.07, { color: '#c9a36d' }); for (let x = 0.95; x < W / 2 - 0.45; x += 0.34) { const c = ['#ff5f05', '#13294b', '#f4f1ea', '#9aa0a6'][Math.floor(r() * 4)]; ik.geo('fabric', new THREE.SphereGeometry(0.11, 10, 6, 0, PI * 2, 0, PI / 2), mx + sx * x, y, z1 - 0.22, { color: c }); ik.boxC('fabric', mx + sx * x, y, z1 - 0.34, 0.2, 0.012, 0.12, { color: c }); } }
  ik.box('wood', mx - 0.56, 0.75, z1 - 0.1, mx + 0.56, 2.25, z1 - 0.07, { color: '#c9a36d' });
  let hi = -1;
  const mir = board(ik, mx, 1.5, z1 - 0.12, PI, 1.0, 1.4, (g, Wc, Hc) => face(g, Wc, Hc, null), { bg: '#cfe3ea', px: 320 });
  ik.spot('hat', mx, z1 - 1.2, 'Try on a hat', (game, s, I) => {
    hi = (hi + 1) % HATS.length; const [nm, draw, line] = HATS[hi]; mir.redraw((g, Wc, Hc) => face(g, Wc, Hc, draw)); blip(game, 600 + hi * 60, 0.08);
    toast(game, nm, line, 4400); if (hi === HATS.length - 1) once(I, game, C.key + ':hats', 12, 'Tried on every hat');
  }, { r: 1.5 });
  // the chant
  const sign = board(ik, 0, H - 0.75, 6.5, PI, 2.6, 0.6, (g, Wc, Hc) => { g.fillStyle = '#ff5f05'; g.font = `900 ${Hc * 0.7}px Georgia, serif`; g.textAlign = 'center'; g.fillText('I-L-L', Wc / 2, Hc * 0.52); }, { bg: '#13294b', glow: 1.4, px: 128 });
  for (const s of [-1.1, 1.1]) ik.tube('metal', [s, H, 6.5], [s, H - 0.45, 6.5], 0.006, 4, { color: '#888' });
  const show = (txt, bg, fg) => sign.redraw((g, Wc, Hc) => { g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc); g.fillStyle = fg; g.font = `900 ${Hc * 0.7}px Georgia, serif`; g.textAlign = 'center'; g.fillText(txt, Wc / 2, Hc * 0.52); });
  let chants = 0, busy = false;
  ik.spot('chant', 0, 7.6, 'Shout "I-L-L!"', (game, s, I) => {
    if (busy) return; busy = true; chants++; show('I-L-L!', '#13294b', '#ff5f05'); toast(game, 'You', 'I-L-L!', 1400); blip(game, 392, 0.25, 'sawtooth', 0.06);
    setTimeout(() => { show('I-N-I!', '#ff5f05', '#13294b'); blip(game, 523, 0.3, 'sawtooth', 0.08); blip(game, 659, 0.3, 'sawtooth', 0.05);
      toast(game, 'Everyone in the shop', chants % 3 === 0 ? 'I-N-I!!! A dad in a bucket hat wipes away a tear. The clerk rings a cowbell from under the counter.' : 'I-N-I!', 3600);
      if (!once(I, game, C.key + ':chant', 10, 'Started the chant')) if (chants % 3 === 0) tip(game, 2, 'Oskee wow-wow');
      setTimeout(() => { show('I-L-L', '#13294b', '#ff5f05'); busy = false; }, 1500); }, 800);
  }, { r: 1.4 });
  ik.npc(-1.9, 6.0, { ry: -PI / 2, pose: 'stand', name: 'Parent on a campus visit', say: ['We are buying matching quarter-zips. All five of us. It is happening.', 'Do you know where the Alma Mater statue is? We need the photo.', 'I graduated in 1994. Green Street had a record store right here.'] });
  ik.npc(1.9, z1 - 3.0, { ry: PI / 2, pose: 'stand' });
  // pennants across the ceiling
  for (let z = 2.0; z < z1 - 1; z += 2.2) { ik.tube('matte', [x0 + 0.1, H - 0.25, z], [x1 - 0.1, H - 0.25, z], 0.006, 4, { color: '#f4f1ea' }); for (let x = x0 + 0.4, i = 0; x < x1 - 0.3; x += 0.5, i++) { const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.38, 0, 0.18, 0, 0, -0.18, 0, 0, 0, -0.38, 0], 3)); g3.computeVertexNormals(); ik.geo('matte', g3, x, H - 0.25, z, { color: i % 2 ? '#13294b' : '#ff5f05' }); } }
  ik.light(0, 2.6, z1 - 1.5, { color: '#fff1dc', k: 3, dist: 7 });
}

// ============================================================================================== pharmacies
function aisles(ik, T, za, zb, o = {}) {
  const { x0, x1, H } = T, n = Math.max(2, Math.floor((x1 - x0 - (o.margin ?? 2.6)) / 2.2)), names = o.names, xa = x0 + (o.left ?? 1.5), xb = x1 - (o.right ?? 1.5);
  for (let i = 0; i < n; i++) {
    const x = xa + (xb - xa) * (i + 0.5) / n, kind = (o.kinds || ['grocery', 'boxes', 'drinks', 'grocery'])[i % 4];
    for (let z = za; z < zb - 1.8; z += 1.9) { ik.shelf(x - 0.24, z + 0.95, 1.9, -PI / 2, { kind, h: 1.7, levels: 5, frame: '#f2f2f0' }); ik.shelf(x + 0.24, z + 0.95, 1.9, PI / 2, { kind: kind === 'grocery' ? 'drinks' : 'grocery', h: 1.7, levels: 5, frame: '#f2f2f0', collide: false }); }
    ik.shelf(x, za - 0.25, 0.9, PI, { kind: 'grocery', h: 1.4, levels: 4, frame: o.accent, d: 0.4 });
    hang(ik, `${i + 1}  ${names[i % names.length]}`, x, H - 0.95, za + 0.4, PI, 1.3, 0.3, o.accent, '#fff', H);
  }
}
function pharmacy(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), RED = C.accent;
  for (const xw of [x0 + 0.02, x1 - 0.02]) ik.box('paint', xw - 0.01, H - 0.8, 0.1, xw + 0.01, H - 0.5, z1, { color: RED });
  aisles(ik, T, 5.0, z1 - 3.6, { names: ['COLD & FLU', 'SNACKS', 'VITAMINS', 'HAIR CARE', 'CARDS', 'CANDY'], accent: RED, left: 1.6, right: 1.6 });
  // the pharmacy counter across the back
  const pw = Math.min(W - 3.4, 7), pz = z1 - 2.0;
  ik.counter(0.6, pz, pw, 0, { body: 'plastic', bodyColor: '#f4f4f2', top: 'plastic', topColor: '#dfe3e6', h: 1.1 });
  for (let x = 0.6 - pw / 2 + 1; x < 0.6 + pw / 2 - 0.2; x += 1.95) ik.shelf(x, z1 - 0.3, 1.9, PI, { kind: 'boxes', h: 2.2, levels: 7, frame: '#f2f2f0', d: 0.35 });
  ik.text('PHARMACY', 0.6, H - 0.62, z1 - 0.1, { w: Math.min(pw, 5), h: 0.5, ry: PI, bg: RED, fg: '#fff', weight: 900 });
  hang(ik, 'DROP OFF', 0.6 - pw / 4, 2.35, pz, PI, 1.1, 0.24, '#13294b', '#fff', H); hang(ik, 'PICK UP', 0.6 + pw / 4, 2.35, pz, PI, 1.1, 0.24, '#13294b', '#fff', H);
  staff(ik, 0.6 - pw / 4, pz + 0.75, PI, 'Pharmacist', C.pharm, 4, 1);
  cycleSpot(ik, 'pickup', 0.6 + pw / 4, pz - 0.95, 'Pick up a prescription', 'Pharmacy', [
    'Name and date of birth? ...It will be ready in fifteen to twenty minutes. It is always fifteen to twenty minutes.',
    'Your prescription: one (1) full night of sleep. Insurance does not cover it during finals.',
    'They hand you a paper bag stapled shut with four pages of warnings. The first warning is about the staples.',
    'Flu shot? It takes two minutes and you get a sticker. The sticker has a squirrel on it.',
  ], { key: C.key + ':pickup', pts: 6, why: 'Picked up a prescription' });
  // blood pressure chair in the back corner
  const bx = x0 + 0.8, bz = z1 - 2.6;
  ik.boxC('plastic', bx, 0, bz, 0.7, 0.45, 0.7, { color: '#3b6ea5', collide: [0, 1] }); ik.boxC('plastic', bx - 0.3, 0.45, bz, 0.1, 0.6, 0.7, { color: '#3b6ea5' });
  ik.boxC('plastic', bx, 0.45, bz + 0.5, 0.5, 0.5, 0.3, { color: '#e9ecee' }); ik.cyl('matte', bx + 0.05, 0.6, bz + 0.3, 0.09, 0.09, 0.2, { color: '#2b2d30', seg: 12, rx: PI / 2 });
  const bp = gauge(ik, x0 + 0.05, 1.45, bz, PI / 2, 1.2, { zone: [0.38, 0.62], speed: 1.1, zoneC: '#3bd16f' });
  pic(ik, x0 + 0.03, 1.72, bz, PI / 2, 1.3, 0.22, { frame: 0, bg: '#3b6ea5', fg: '#fff', str: 'FREE BLOOD PRESSURE CHECK', size: 0.5 });
  ik.spot('bp', bx + 0.9, bz, 'Check your blood pressure', (game, s, I) => {
    const res = bp.stop(), sys = Math.round(95 + res.p * 60);
    if (res.hit) { blip(game, 784, 0.2); toast(game, 'Blood pressure', `${sys} over ${Math.round(sys * 0.66)}. Textbook. The machine prints a tiny gold star.`, 4600); if (!once(I, game, C.key + ':bp', 10, 'Healthy as a squirrel')) tip(game, 1, 'Healthy'); }
    else toast(game, 'Blood pressure', res.p > 0.62 ? `${sys} over ${Math.round(sys * 0.66)}. The machine asks, gently, whether it is midterm week.` : `${sys} over ${Math.round(sys * 0.66)}. The machine asks if you have eaten anything today besides iced coffee.`, 4600);
  }, { r: 1.3 });
  // fridges down one side wall
  for (let z = 4.6; z < z1 - 4.2; z += 0.82) ik.fridge(x1 - 0.4, z, 0.8, -PI / 2);
  // checkout by the door
  const cx = x1 - 1.7, cz = 2.5;
  ik.counter(cx, cz, 2.6, PI / 2, { body: 'plastic', bodyColor: '#f4f4f2', top: 'plastic', topColor: RED, h: 1.0 });
  staff(ik, cx + 0.65, cz, -PI / 2, 'Cashier', C.cashier, C.apron ?? 3, 1);
  ik.shelf(cx - 0.55, cz - 1.75, 0.9, PI / 2, { kind: 'grocery', h: 1.1, levels: 3, frame: '#f2f2f0', d: 0.3 });
  C.special(ik, T, C, { cx, cz, A });
  ik.npc(x0 + 2.2, 6.2, { ry: PI / 2, pose: 'stand', name: 'Shopper', say: C.shopper });
  ik.npc(0.2, pz - 1.0, { ry: 0, pose: 'stand' });
  ik.light(0, H - 0.8, 3, { color: '#f3f6ff', k: 3, dist: 10 });
}
const PHARM = {
  // CVS: the receipt
  receipt(ik, T, C, { cx, cz, A }) {
    const x = cx - 0.36, y = 1.02, zr = cz - 0.8, max = Math.min(8.5, cx - T.x0 - 1.2);
    ik.boxC('plastic', cx - 0.1, 1.0, zr, 0.22, 0.16, 0.2, { color: '#2b2c30' });
    const drop = dmesh(ik, new THREE.BoxGeometry(0.012, 1, 0.08), '#fdfdf8', { at: [x - 0.01, y - 0.5, zr] });
    const run = dmesh(ik, new THREE.BoxGeometry(1, 0.006, 0.08), '#fdfdf8', { at: [x, 0.012, zr] }); run.scale.x = 0.001;
    let len = 0, n = 0; drop.scale.y = 0.06; drop.position.y = y - 0.03;
    const set = (L) => { const d = Math.min(L, 1.0); drop.scale.y = Math.max(0.06, d); drop.position.y = y - Math.max(0.06, d) / 2; const f = Math.max(0.001, L - 1.0); run.scale.x = f; run.position.x = x - f / 2; };
    ik.spot('receipt', cx - 1.0, cz - 0.8, 'Buy one pack of gum', (game, s, I) => {
      n++; const from = len, to = Math.min(max + 1, len + 1.3); len = to; blip(game, 1200, 0.05, 'square', 0.03);
      A.add(0.9, k => { set(from + (to - from) * k); if ((k * 12 | 0) % 2) blip(game, 1500, 0.02, 'square', 0.015); });
      const ft = Math.round(to * 3.3);
      toast(game, 'Your receipt', to >= max + 1 ? `The receipt has reached the far wall: ${ft} feet for one pack of gum. Coupon 41 of 41 is $2 off a receipt organiser.` : pickR([`${ft} feet and still printing. Coupon: $3 off $15 of vitamins you were not going to buy.`, `${ft} feet. Coupon: 20% off one regular-price item (exclusions: all of them).`, `${ft} feet. It thanks you by name. It knows your name. It knows a lot of things.`, `${ft} feet. There is a survey. The survey also has a coupon.`]), 4800);
      if (to >= max + 1) { if (!once(I, game, C.key + ':receipt', 20, 'The longest receipt in Champaign')) tip(game, 2, 'Receipt'); len = 0; setTimeout(() => set(0), 5000); }
    }, { r: 1.3 });
  },
  // Walgreens: the photo kiosk
  photo(ik, T, C, { A }) {
    const { x0 } = T, kx = x0 + 0.55, kz = 2.6;
    ik.boxC('plastic', kx, 0, kz, 0.7, 1.0, 1.3, { color: '#e9ecee', collide: [0, 1.8] });
    for (const dz of [-0.33, 0.33]) { ik.boxC('plastic', kx + 0.05, 1.0, kz + dz, 0.08, 0.45, 0.5, { color: '#2b2c30' }); ik.screen('web', kx + 0.1, 1.24, kz + dz, 0.42, 0.3, { ry: PI / 2, title: 'Print your photos' }); }
    pic(ik, x0 + 0.03, 2.25, kz, PI / 2, 1.5, 0.34, { frame: 0, bg: C.accent, fg: '#fff', str: 'PHOTO  ·  prints in minutes', size: 0.5 });
    const SHOTS = [
      ['A squirrel holding a whole slice of pizza', (g, W, H) => { g.fillStyle = '#7fb069'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a6a3c'; g.beginPath(); g.ellipse(W * 0.45, H * 0.6, W * 0.14, H * 0.2, 0, 0, 7); g.fill(); g.beginPath(); g.arc(W * 0.5, H * 0.35, W * 0.09, 0, 7); g.fill(); g.beginPath(); g.ellipse(W * 0.3, H * 0.45, W * 0.07, H * 0.25, -0.5, 0, 7); g.fill(); g.fillStyle = '#f2c12e'; g.beginPath(); g.moveTo(W * 0.55, H * 0.5); g.lineTo(W * 0.8, H * 0.45); g.lineTo(W * 0.62, H * 0.72); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(W * 0.66, H * 0.55, W * 0.02, 0, 7); g.fill(); }],
      ['The Alma Mater, in a rain poncho', (g, W, H) => { g.fillStyle = '#9fb7c2'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a6b5a'; g.fillRect(W * 0.3, H * 0.7, W * 0.4, H * 0.3); g.fillStyle = '#ffe46b'; g.beginPath(); g.moveTo(W * 0.5, H * 0.2); g.lineTo(W * 0.72, H * 0.72); g.lineTo(W * 0.28, H * 0.72); g.fill(); g.fillStyle = '#4a6b5a'; g.beginPath(); g.arc(W * 0.5, H * 0.22, W * 0.06, 0, 7); g.fill(); g.fillRect(W * 0.2, H * 0.36, W * 0.6, H * 0.03); }],
      ['The Quad at sunrise, completely empty', (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffb07a'); gr.addColorStop(0.6, '#ffe2bd'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#7fb069'; g.fillRect(0, H * 0.62, W, H * 0.38); g.fillStyle = '#8f4f3a'; g.fillRect(W * 0.38, H * 0.4, W * 0.24, H * 0.22); g.fillStyle = '#4a8a7a'; g.beginPath(); g.arc(W * 0.5, H * 0.4, W * 0.07, PI, 0); g.fill(); g.fillStyle = '#e8dcc0'; g.fillRect(W * 0.47, H * 0.62, W * 0.06, H * 0.38); }],
      ['Your own thumb, mostly', (g, W, H) => { g.fillStyle = '#6ec6ff'; g.fillRect(0, 0, W, H); g.fillStyle = '#c99873'; g.beginPath(); g.ellipse(W * 0.3, H * 0.6, W * 0.45, H * 0.6, 0.4, 0, 7); g.fill(); }],
      ['Forty students crossing Green against the light', (g, W, H) => { g.fillStyle = '#5e5a52'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4f1ea'; for (let i = 0; i < 6; i++) g.fillRect(W * (0.05 + i * 0.16), H * 0.55, W * 0.09, H * 0.4); const R = srand(4); for (let i = 0; i < 22; i++) { const x = W * R(), y = H * (0.3 + R() * 0.4); g.fillStyle = ['#ff5f05', '#13294b', '#1c1c1f', '#c0392b'][i % 4]; g.fillRect(x, y, W * 0.03, H * 0.14); g.beginPath(); g.arc(x + W * 0.015, y - H * 0.03, W * 0.016, 0, 7); g.fill(); } g.fillStyle = '#c0392b'; g.beginPath(); g.arc(W * 0.9, H * 0.12, W * 0.04, 0, 7); g.fill(); }],
    ];
    const print = board(ik, x0 + 0.04, 1.55, kz + 1.6, PI / 2, 0.9, 0.68, (g, W, H) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#9aa0a6'; g.font = `700 ${H * 0.1}px system-ui`; g.textAlign = 'center'; g.fillText('your print appears here', W / 2, H / 2); }, { bg: '#f4f1ea', px: 200 });
    let n = 0;
    ik.spot('photo', kx + 1.0, kz, 'Print a photo from your phone', (game, s, I) => {
      const [nm, draw] = SHOTS[n++ % SHOTS.length]; blip(game, 1000, 0.05, 'square', 0.03);
      print.redraw((g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(W * 0.05, H * 0.06, W * 0.9, H * 0.76); g.clip(); g.translate(W * 0.05, H * 0.06); draw(g, W * 0.9, H * 0.76); g.restore(); g.fillStyle = '#333'; g.font = `600 ${H * 0.065}px "Comic Sans MS", cursive`; g.textAlign = 'center'; g.fillText(nm, W / 2, H * 0.91, W * 0.9); });
      toast(game, 'Photo kiosk', `Printing: "${nm}". It is warm. It is glossy. It is going on the fridge.`, 4400);
      if (n >= SHOTS.length) once(I, game, C.key + ':photo', 12, 'Printed the whole camera roll');
    }, { r: 1.4 });
  },
};

// ============================================================================================== barbers and nail salons
const CUTS = [
  ['The Freshman Fade', (g, W, H) => { g.fillStyle = '#2b1b12'; g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.2, H * 0.12, 0, PI, 0); g.fill(); }, 'Tight on the sides, sharp on top. You look like your i-card photo, but on a good day.'],
  ['The Bowl', (g, W, H) => { g.fillStyle = '#2b1b12'; g.beginPath(); g.ellipse(W / 2, H * 0.44, W * 0.23, H * 0.17, 0, PI, 0); g.fill(); g.fillRect(W * 0.27, H * 0.42, W * 0.46, H * 0.03); }, 'Perfectly level all the way round. Your mum would be proud. She used the same bowl.'],
  ['The Mullet', (g, W, H) => { g.fillStyle = '#2b1b12'; g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.21, H * 0.13, 0, PI, 0); g.fill(); for (const s of [-1, 1]) g.fillRect(W / 2 + s * W * 0.2 - W * 0.04, H * 0.4, W * 0.08, H * 0.36); }, 'Business on the Quad, party on Green Street.'],
  ['The Finals Week', (g, W, H) => { g.fillStyle = '#2b1b12'; for (let i = 0; i < 11; i++) { const a = PI + i * PI / 10; g.beginPath(); g.moveTo(W / 2 + Math.cos(a - 0.16) * W * 0.19, H * 0.45 + Math.sin(a - 0.16) * H * 0.17); g.lineTo(W / 2 + Math.cos(a) * W * (0.3 + (i % 3) * 0.04), H * 0.45 + Math.sin(a) * H * (0.3 + (i % 2) * 0.05)); g.lineTo(W / 2 + Math.cos(a + 0.16) * W * 0.19, H * 0.45 + Math.sin(a + 0.16) * H * 0.17); g.fill(); } }, 'Every hair points a different way. "I did nothing," says the barber. "You came in like this."'],
  ['The Orange Mohawk', (g, W, H) => { g.fillStyle = '#ff5f05'; g.beginPath(); g.moveTo(W * 0.43, H * 0.33); g.lineTo(W * 0.46, H * 0.08); g.lineTo(W * 0.5, H * 0.2); g.lineTo(W * 0.54, H * 0.06); g.lineTo(W * 0.57, H * 0.33); g.fill(); }, 'Illini orange, twenty centimetres tall. It will not fit under a graduation cap. Worth it.'],
  ['The Buzz', (g, W, H) => { g.fillStyle = 'rgba(43,27,18,0.55)'; g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.195, H * 0.11, 0, PI, 0); g.fill(); }, 'Number two all over. Aerodynamic. You will get to class four seconds faster.'],
];
const POLISH = [['Illini Orange', '#ff5f05', 'Loud, proud, visible from Memorial Stadium.'], ['Midterm Blue', '#1f3a7a', 'Deep, serious, slightly worried.'], ['Quad Grass', '#5aa64a', 'The colour of the first warm day in April.'], ['Chambana Sunset', '#f26d7d', 'Pink over the cornfields, with a top coat.'], ['Alma Bronze', '#9a7a4c', 'Dignified. Arms outstretched. Welcoming.'], ['Boneyard Glitter', '#6ec6ff', 'Sparkles like the creek does not.']];
function hand(g, W, H, c) {
  g.fillStyle = '#f7efe6'; g.fillRect(0, 0, W, H); g.fillStyle = '#c99873'; g.fillRect(W * 0.3, H * 0.52, W * 0.4, H * 0.5);
  for (const [x, y] of [[0.3, 0.3], [0.405, 0.2], [0.51, 0.17], [0.615, 0.24]]) { g.fillStyle = '#c99873'; g.fillRect(W * x, H * y, W * 0.085, H * 0.4); g.beginPath(); g.arc(W * (x + 0.0425), H * y, W * 0.0425, 0, 7); g.fill(); g.fillStyle = c; g.fillRect(W * (x + 0.012), H * (y - 0.04), W * 0.061, H * 0.1); }
  g.save(); g.translate(W * 0.3, H * 0.7); g.rotate(-0.8); g.fillStyle = '#c99873'; g.fillRect(-W * 0.04, -H * 0.3, W * 0.09, H * 0.32); g.fillStyle = c; g.fillRect(-W * 0.028, -H * 0.31, W * 0.066, H * 0.09); g.restore();
}
function barber(ik, T, C) {
  const { x0, x1, z1, H, r } = T, A = anim(ik), nails = C.mode === 'nails', cx = x1 - 1.45, zs = [], mine = z1 - 3.2 > 5.3 ? 1 : 0;
  for (let k = 0, z = 3.0; z < z1 - 3.2 && k < 4; z += 2.3, k++) {
    zs.push(z);
    ik.box('wood', x1 - 0.48, 0, z - 0.8, x1 - 0.05, 0.88, z + 0.8, { color: C.wood, collide: true });
    for (let i = 0; i < 5; i++) ik.cyl('plastic', x1 - 0.26, 0.88, z - 0.6 + i * 0.28, 0.03, 0.035, 0.14 + (i % 3) * 0.04, { color: ['#1f6f78', '#f4f1ea', '#c8102e', '#13294b', '#e0a030'][i], seg: 8 });
    if (k !== mine) { ik.box('wood', x1 - 0.06, 1.05, z - 0.56, x1 - 0.03, 2.27, z + 0.56, { color: C.frame || '#2b1a10' }); ik.box('chrome', x1 - 0.07, 1.1, z - 0.5, x1 - 0.06, 2.22, z + 0.5, { color: '#dfeef2' }); }
    ik.cyl('chrome', cx, 0, z, 0.3, 0.34, 0.06, { seg: 18 }); ik.cyl('chrome', cx, 0.06, z, 0.06, 0.06, 0.36, { seg: 10 });
    ik.boxC('leather', cx, 0.42, z, 0.6, 0.14, 0.58, { color: C.chairC }); ik.boxC('leather', cx - 0.3, 0.56, z, 0.12, 0.72, 0.54, { color: C.chairC });
    for (const s of [-1, 1]) ik.boxC('chrome', cx, 0.56, z + s * 0.31, 0.5, 0.2, 0.05, { color: '#c8ccd0' });
    ik.boxC('chrome', cx + 0.45, 0.22, z, 0.24, 0.03, 0.4, { color: '#c8ccd0' }); ik.solidCircle(cx, z, 0.42, 0, 1.2);
    for (let i = 0; i < 9; i++) ik.cyl('matte', cx + (r() - 0.5) * 1.6, 0.004, z + (r() - 0.5) * 1.4, 0.03 + r() * 0.04, 0.03, 0.004, { color: ['#2b1b12', '#6b4a2f', '#c9a36d'][i % 3], seg: 6 });
    if (k !== mine) ik.npc(cx, z, { ry: PI / 2, pose: 'sit' });
    ik.npc(cx - 0.75, z + (k === mine ? 0.75 : 0.25), { ry: PI / 2, pose: 'stand', name: k === mine ? (C.who || 'Barber') : undefined, say: k === mine ? C.lines : undefined, look: STAFF(C.apron ?? 2, 1) });
  }
  const mz = zs[mine] ?? zs[0];
  ik.box('wood', x1 - 0.06, 1.0, mz - 0.6, x1 - 0.03, 2.3, mz + 0.6, { color: C.frame || '#2b1a10' });
  let hi = -1, busy = false;
  const mir = board(ik, x1 - 0.075, 1.65, mz, -PI / 2, 1.05, 1.2, nails ? (g, Wc, Hc) => hand(g, Wc, Hc, '#f2d9c8') : (g, Wc, Hc) => face(g, Wc, Hc, null, '#1c1c1f'), { bg: '#cfe3ea', px: 300 });
  ik.spot('cut', cx - 0.2, mz, nails ? 'Get your nails done' : 'Get a haircut', (game, s, I) => {
    if (busy) return; busy = true;
    toast(game, T.name, nails ? 'Hand under the lamp. "Pick a colour," she says. You point at one without thinking.' : 'The cape goes on. Bzzzzz. "Just a little off the top," you say. Famous last words.', 2600);
    A.add(2.2, k => { if ((k * 30 | 0) % 2) blip(game, nails ? 900 : 140 + Math.random() * 30, 0.03, nails ? 'sine' : 'sawtooth', 0.025); }, () => {
      busy = false; blip(game, 988, 0.2);
      if (nails) { hi = (hi + 1) % POLISH.length; const [nm, c, line] = POLISH[hi]; mir.redraw((g, Wc, Hc) => hand(g, Wc, Hc, c)); toast(game, nm, line, 4800); }
      else { hi = (hi + 1) % CUTS.length; const [nm, draw, line] = CUTS[hi]; mir.redraw((g, Wc, Hc) => face(g, Wc, Hc, draw, '#1c1c1f')); toast(game, nm, line, 5200); }
      if (!once(I, game, C.key + ':cut', 10, nails ? 'Fresh set' : 'Fresh cut') && hi === 0) tip(game, 3, 'Tried them all');
    });
  }, { r: 1.3 });
  // the waiting chairs with a pile of magazines, the price board, the pole
  for (let k = 0; k < 4; k++) { ik.chair(x0 + 0.42, 2.6 + k * 0.72, PI / 2, { mat: 'leather', color: C.chairC, collide: true }); if (k === 0 || k === 3) ik.npc(x0 + 0.42, 2.6 + k * 0.72, { ry: PI / 2, pose: k ? 'read' : 'sit' }); }
  ik.table(x0 + 0.5, 6.0, 0.7, 0.9, { h: 0.45, top: 'wood', topColor: C.wood });
  for (let i = 0; i < 5; i++) ik.boxC('matte', x0 + 0.5 + (r() - 0.5) * 0.2, 0.45 + i * 0.012, 6.0 + (r() - 0.5) * 0.3, 0.22, 0.012, 0.29, { color: ['#c8102e', '#f4f1ea', '#1f6f78', '#f2c12e', '#13294b'][i], ry: r() });
  cycleSpot(ik, 'mags', x0 + 1.2, 6.0, 'Pick up a magazine', 'Waiting-room magazine', C.mags || ['A sports magazine from 2009. The cover predicts a championship. It was wrong.', 'A car magazine. Every page has been read so many times it is soft like cloth.', '"Illinois Alumni" quarterly. Somebody circled their own name in the class notes.', 'A puzzle book. All the crosswords are done, in pen, confidently, and incorrectly.'], { key: C.key + ':mags', after: 2, pts: 5, why: 'Caught up on 2009' });
  pic(ik, x0 + 0.03, 1.9, 3.7, PI / 2, 1.5, 1.0, { bg: '#1c1c1f', frameC: C.wood, px: 256, draw: (g, Wc, Hc) => { g.textAlign = 'left'; g.fillStyle = C.neon || '#ffd27a'; g.font = `800 ${Hc * 0.13}px Georgia, serif`; g.fillText(nails ? 'MENU' : 'PRICES', Wc * 0.07, Hc * 0.14); g.font = `500 ${Hc * 0.085}px Georgia, serif`; (C.prices || [['Haircut', '22'], ['Student cut', '18'], ['Beard trim', '12'], ['Hot towel shave', '28'], ['Bangs you will regret', 'free advice']]).forEach(([a, b], i) => { g.fillStyle = '#f4ead8'; g.textAlign = 'left'; g.fillText(a, Wc * 0.07, Hc * (0.32 + i * 0.135)); g.textAlign = 'right'; g.fillStyle = C.neon || '#ffd27a'; g.fillText(b, Wc * 0.93, Hc * (0.32 + i * 0.135)); }); } });
  if (!nails) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 64, 128); for (let i = -2; i < 6; i++) { g.fillStyle = i % 2 ? '#c8102e' : '#1f3a9a'; g.beginPath(); g.moveTo(0, i * 32); g.lineTo(64, i * 32 + 48); g.lineTo(64, i * 32 + 64); g.lineTo(0, i * 32 + 16); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 16, 1, true), new THREE.MeshBasicMaterial({ map: tex })); pole.position.set(x0 + 0.16, 1.9, 1.3); ik.root.add(pole);
    for (const y of [1.5, 2.25]) ik.cyl('chrome', x0 + 0.16, y, 1.3, 0.1, 0.1, 0.06, { seg: 14 });
    ik.onUpdate((dt) => { pole.rotation.y += dt * 1.6; });
  } else for (let lv = 0; lv < 4; lv++) { ik.box('plastic', x0 + 0.03, 1.0 + lv * 0.3, 7.2, x0 + 0.16, 1.02 + lv * 0.3, z1 - 1.5, { color: '#f4f1ea' }); for (let z = 7.3; z < z1 - 1.6; z += 0.09) ik.cyl('plastic', x0 + 0.1, 1.02 + lv * 0.3, z, 0.022, 0.026, 0.09, { color: `hsl(${Math.floor(r() * 360)}, 70%, ${45 + Math.floor(r() * 25)}%)`, seg: 6 }); }
  if (C.neonT) neon(ik, C.neonT, 0, 2.9, 0.07, 0, C.neon || '#ff6b6b', C.neonW || 2.2, 0.4, { glow: 3 });
  ik.light(cx, 2.5, mz, { color: '#fff1dc', k: 3, dist: 7 });
}

// ============================================================================================== tattoo parlours
const INK = [
  (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.35); g.bezierCurveTo(x - s * 0.6, y - s * 0.1, x - s * 0.25, y - s * 0.5, x, y - s * 0.15); g.bezierCurveTo(x + s * 0.25, y - s * 0.5, x + s * 0.6, y - s * 0.1, x, y + s * 0.35); g.stroke(); },
  (g, x, y, s) => { g.beginPath(); for (let i = 0; i < 11; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? s * 0.18 : s * 0.42; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); },
  (g, x, y, s) => { g.beginPath(); g.moveTo(x + s * 0.1, y - s * 0.42); g.lineTo(x - s * 0.2, y + s * 0.02); g.lineTo(x + s * 0.02, y + s * 0.02); g.lineTo(x - s * 0.1, y + s * 0.42); g.lineTo(x + s * 0.22, y - s * 0.08); g.lineTo(x, y - s * 0.08); g.closePath(); g.stroke(); },
  (g, x, y, s) => { g.beginPath(); g.arc(x, y - s * 0.1, s * 0.25, PI, 0); g.lineTo(x - s * 0.25, y - s * 0.1); g.stroke(); g.beginPath(); g.ellipse(x, y + s * 0.08, s * 0.2, s * 0.26, 0, 0, PI); g.stroke(); g.beginPath(); g.moveTo(x, y - s * 0.35); g.lineTo(x, y - s * 0.45); g.stroke(); },
  (g, x, y, s) => { g.beginPath(); g.arc(x, y, s * 0.35, 0.6, PI * 2 - 0.6); g.arc(x + s * 0.18, y, s * 0.26, PI * 2 - 0.9, 0.9, true); g.stroke(); },
  (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s * 0.4); g.lineTo(x, y + s * 0.35); g.moveTo(x - s * 0.18, y - s * 0.22); g.lineTo(x + s * 0.18, y - s * 0.22); g.stroke(); g.beginPath(); g.arc(x, y + s * 0.05, s * 0.3, 0.15, PI - 0.15); g.stroke(); g.beginPath(); g.arc(x, y - s * 0.42, s * 0.06, 0, 7); g.stroke(); },
];
function tattoo(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  for (let k = 0; k < 3; k++) { const z = 3.0 + k * 1.6; if (z > z1 - 5) break; pic(ik, x0 + 0.03, 1.75, z, PI / 2, 1.2, 1.5, { bg: '#efe6d2', frameC: '#1c1c1f', px: 256, draw: (g, Wc, Hc) => { const R = srand(20 + k * 7); g.lineWidth = 4; for (let i = 0; i < 12; i++) { g.strokeStyle = R() < 0.3 ? '#b3261e' : '#1c1c1f'; INK[Math.floor(R() * INK.length)](g, Wc * (0.2 + (i % 3) * 0.3), Hc * (0.14 + Math.floor(i / 3) * 0.24), Wc * 0.24); } } }); }
  // the front counter with the flash books
  ik.counter(x1 - 1.3, 2.4, 2.0, PI / 2, { body: 'wood', bodyColor: '#1c1c1f', top: 'wood', topColor: '#3b2416', h: 1.05 });
  for (let i = 0; i < 3; i++) ik.boxC('leather', x1 - 1.3, 1.05 + i * 0.03, 2.9, 0.3, 0.03, 0.4, { color: ['#1c1c1f', '#7a1f2b', '#2b2d30'][i], ry: i * 0.2 });
  staff(ik, x1 - 0.65, 2.4, -PI / 2, C.who || 'Tattoo artist', C.lines, 1, 1);
  cycleSpot(ik, 'flash', x1 - 2.2, 2.6, 'Flip through the flash book', 'Flash book', [
    'A swallow, a dagger, an anchor. Page after page of things sailors wanted in 1940.', 'A full back piece of the Alma Mater with the caption "Learning and Labor". The artist says three people have it.',
    'A tiny corn cob, ankle-sized. "Most popular design in the county," says the artist.', 'The Block I, in every font known to humankind.',
    'A squirrel wearing sunglasses. There is a waiting list.', 'Somebody\'s ex\'s name, with a line through it, and a new name underneath. That one also has a line through it.',
  ], { key: C.key + ':flash', after: 3, pts: 6, why: 'Studied the flash' });
  // two stations: a bed, a stool, a lamp, a tray
  const beds = [];
  for (let k = 0, z = 5.4; z < z1 - 4 && k < 2; z += 3.0, k++) {
    const bx = x1 - 1.0; beds.push(z);
    ik.boxC('leather', bx, 0.5, z, 0.7, 0.14, 1.9, { color: '#1c1c1f' }); ik.boxC('metal', bx, 0, z, 0.5, 0.5, 1.5, { color: '#2b2d30', collide: [0, 0.9] }); ik.boxC('leather', bx, 0.64, z + 0.75, 0.6, 0.1, 0.36, { color: '#1c1c1f' });
    ik.stool(bx - 0.8, z + 0.2, { h: 0.55, color: '#7a1f2b' }); ik.cyl('metal', bx - 0.7, 0, z - 0.7, 0.2, 0.2, 0.02, { color: '#2b2d30' }); ik.tube('metal', [bx - 0.7, 0, z - 0.7], [bx - 0.7, 1.5, z - 0.7], 0.012, 5, { color: '#2b2d30' }); ik.tube('metal', [bx - 0.7, 1.5, z - 0.7], [bx - 0.3, 1.35, z - 0.3], 0.012, 5, { color: '#2b2d30' }); ik.geo('glow', new THREE.SphereGeometry(0.07, 10, 6), bx - 0.3, 1.33, z - 0.3, { color: G('#fff1dc', 3) });
    ik.boxC('steel', bx - 0.85, 0.75, z + 0.75, 0.4, 0.02, 0.3, { color: '#c8ccd0' }); ik.cyl('metal', bx - 0.85, 0, z + 0.75, 0.02, 0.02, 0.75, { color: '#888' }); for (let i = 0; i < 5; i++) ik.cyl('plastic', bx - 0.97 + i * 0.06, 0.77, z + 0.75, 0.015, 0.015, 0.04, { color: ['#111', '#b3261e', '#1f3a9a', '#2f6b34', '#f2c12e'][i], seg: 6 });
    ik.box('paint', x1 - 2.0, 0, z + 1.35, x1 - 0.05, 1.7, z + 1.4, { color: '#2b2d30', collide: true });
    if (k === 1) { ik.npc(bx - 0.8, z + 0.2, { ry: PI / 2, pose: 'sit', look: STAFF(1, 1) }); }
  }
  ik.spot('stencil', x1 - 1.9, beds[0], 'Sit for a tattoo', (game, s, I) => {
    A.add(1.6, k => { if ((k * 40 | 0) % 2) blip(game, 180, 0.03, 'sawtooth', 0.03); });
    toast(game, T.name, pickR(['Bzzzz. It tickles. It is only the stencil: purple, washes off by Thursday. Your mum never has to know.', 'The artist draws a perfect Block I freehand in marker. "Think about it for a week," they say. Responsible.', 'One tiny acorn, in pen. "First one is on the house. It is a pen."']), 5200);
    once(I, game, C.key + ':stencil', 8, 'Stencil only, promise');
  }, { r: 1.3 });
  // the wheel: get what you get
  const SEG = ['CORN COB', 'SQUIRREL', 'ANCHOR', 'ACORN', '"MOM"', 'THE 22 BUS', 'PIZZA SLICE', 'BLOCK I'];
  const wh = wheel(ik, 0, 1.75, z1 - 0.1, PI, 0.7, SEG, ['#b3261e', '#1c1c1f', '#e0a030', '#1f3a5a', '#7a1f2b', '#2b2d30', '#c9762a', '#13294b']);
  pic(ik, 0, 2.7, z1 - 0.09, PI, 2.2, 0.26, { frame: 0, bg: '#1c1c1f', fg: '#ffd27a', str: 'GET WHAT YOU GET  ·  temporary, we promise', size: 0.5 });
  ik.spot('wheel', 0, z1 - 1.3, 'Spin "Get What You Get"', (game, s, I) => {
    const i = Math.floor(Math.random() * SEG.length);
    wh.spin(i, () => { blip(game, 988, 0.25); toast(game, 'Get What You Get', `${SEG[i]}. ${{ 'CORN COB': 'On the forearm, kernels and all. Peak Illinois.', SQUIRREL: 'It is flexing. On your bicep. So now your bicep is flexing twice.', ANCHOR: 'A classic, in a county with no coast.', ACORN: 'Small, tasteful, and the campus squirrels will respect you.', '"MOM"': 'In a heart, with a banner. Call her.', 'THE 22 BUS': 'Life-size detail, including the "Illini" destination sign. It is always late, even on your arm.', 'PIZZA SLICE': 'One pepperoni for every all-nighter.', 'BLOCK I': 'Orange and blue, right over the heart.' }[SEG[i]]} It is a press-on. Wet sponge, thirty seconds.`, 5600); if (!once(I, game, C.key + ':wheel', 12, 'Got what you got')) tip(game, 2, 'Fresh ink'); }, game);
  }, { r: 1.5 });
  ik.sofa(x0 + 0.52, z1 - 2.6, 1.8, PI / 2, { color: '#7a1f2b', mat: 'leather' }); ik.npc(x0 + 0.58, z1 - 2.9, { ry: PI / 2, pose: 'sit', name: 'Nervous first-timer', say: ['I have been "about to get one" for three semesters.', 'It is going to say "no regrets". I have checked the spelling nine times.', 'Does it hurt? Do not tell me. Tell me. No, do not.'] });
  neon(ik, 'TATTOO', 0, 2.95, 0.07, 0, C.neon || '#ff3b3b', 2.0, 0.45, { glow: 3.4 });
  ik.light(x1 - 1.4, 2.4, beds[0] || 5, { color: '#ffd9c0', k: 3, dist: 7 });
}

// ============================================================================================== banks
function bank(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), tz = Math.min(z1 - 5.2, 8.8), tl = W - 1.9, tx = x1 - tl / 2;
  // the teller line: a counter with a glass screen, a gap at the far side for the staff (and for the curious)
  ik.counter(tx, tz, tl, 0, { body: 'wood', bodyColor: C.wood, top: 'marble', h: 1.1, register: false });
  ik.box('glass', x1 - tl, 1.1, tz - 0.03, x1, 2.2, tz + 0.01, {}); for (let x = x1 - tl; x <= x1; x += tl / 3) ik.box('chrome', x - 0.02, 1.1, tz - 0.04, x + 0.02, 2.2, tz + 0.02, { color: '#c9a04a' });
  for (let k = 0; k < 3; k++) { const x = x1 - tl + (k + 0.5) * tl / 3; hang(ik, `TELLER ${k + 1}`, x, 2.5, tz, PI, 0.9, 0.2, C.accent, '#fff', H); if (k < 2) staff(ik, x, tz + 0.8, PI, k ? null : 'Teller', k ? null : C.lines, 4, 1); }
  for (let k = 0; k < 4; k++) { const x = x1 - tl + 0.6 + k * 0.9, z = tz - 1.6; ik.cyl('chrome', x, 0, z, 0.025, 0.025, 0.95, { color: '#c9a04a', seg: 8 }); ik.cyl('chrome', x, 0, z, 0.15, 0.17, 0.03, { color: '#c9a04a', seg: 12 }); if (k < 3) ik.tube('fabric', [x, 0.9, z], [x + 0.9, 0.9, z], 0.02, 6, { color: '#7a1f2b' }); }
  ik.npc(x1 - tl / 2, tz - 0.9, { ry: 0, pose: 'stand', name: 'Customer', say: ['I am depositing a cheque from my grandmother. It is for eleven dollars. She wrote "pizza" on the memo line.', 'I only came in for the free pen.'] });
  // lollipops
  const lx = x1 - tl + 0.5; ik.cyl('glass', lx, 1.1, tz - 0.1, 0.11, 0.07, 0.12, { seg: 14 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; ik.tube('matte', [lx, 1.14, tz - 0.1], [lx + Math.cos(a) * 0.08, 1.3, tz - 0.1 + Math.sin(a) * 0.08], 0.004, 4, { color: '#f4f1ea' }); ik.geo('plastic', new THREE.SphereGeometry(0.022, 8, 6), lx + Math.cos(a) * 0.08, 1.31, tz - 0.1 + Math.sin(a) * 0.08, { color: ['#c8102e', '#f2c12e', '#2e9e5b', '#7a3fa0', '#ff7a1a'][i % 5] }); }
  cycleSpot(ik, 'lolly', lx, tz - 0.85, 'Take a lollipop', 'Free lollipop', ['Cherry. The good one. Somebody already took all the others like it.', 'Mystery flavour. The mystery is whether it is blue raspberry or cleaning product.', 'Root beer. An acquired taste. You have not acquired it.', 'Butterscotch, the lollipop of bank lobbies since 1962.'], { random: true, key: C.key + ':lolly', pts: 4, why: 'Free lollipop' });
  // the ATM by the door
  const ax = x0 + 0.4, az = 2.6;
  ik.boxC('plastic', ax, 0, az, 0.6, 1.9, 0.8, { color: C.accent, collide: true }); ik.boxC('matte', ax + 0.26, 0.85, az, 0.12, 0.08, 0.5, { color: '#2b2d30' });
  const scr = board(ik, ax + 0.305, 1.35, az, PI / 2, 0.5, 0.4, (g, Wc, Hc) => { g.fillStyle = '#9fe0ff'; g.font = `800 ${Hc * 0.16}px system-ui`; g.textAlign = 'center'; g.fillText('WELCOME', Wc / 2, Hc * 0.35); g.font = `600 ${Hc * 0.1}px system-ui`; g.fillText('press E for your balance', Wc / 2, Hc * 0.65); }, { bg: '#0b2a4a', glow: 1.3, px: 160 });
  ik.spot('atm', ax + 1.0, az, 'Check your balance', (game, s, I) => {
    const n = (game.fun && game.fun.s && game.fun.s.pts) || 0; blip(game, 1200, 0.06, 'square', 0.04); setTimeout(() => blip(game, 1500, 0.06, 'square', 0.04), 90);
    scr.redraw((g, Wc, Hc) => { g.fillStyle = '#0b2a4a'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#9fe0ff'; g.textAlign = 'center'; g.font = `600 ${Hc * 0.11}px system-ui`; g.fillText('ACORN CHECKING', Wc / 2, Hc * 0.2); g.fillStyle = '#ffe46b'; g.font = `900 ${Hc * 0.26}px system-ui`; g.fillText(n.toLocaleString(), Wc / 2, Hc * 0.52); g.fillStyle = '#9fe0ff'; g.font = `600 ${Hc * 0.09}px system-ui`; g.fillText('interest rate: 0.01 acorns / century', Wc / 2, Hc * 0.82); });
    toast(game, 'ATM', `Balance: ${n.toLocaleString()} acorns. ${n < 50 ? 'The machine dispenses a small, sympathetic beep.' : n < 1000 ? 'Solid. The squirrels would call that a good autumn.' : 'The machine addresses you as "sir or madam" now.'} Out-of-network fee: none. Acorns are their own network.`, 5200);
    once(I, game, C.key + ':atm', 5, 'Financially responsible');
  }, { r: 1.3 });
  // the banker's desk
  ik.desk(x1 - 0.8, 3.2, -PI / 2, { topColor: C.wood }); ik.npc(x1 - 0.6, 3.2, { ry: -PI / 2, pose: 'type', name: 'Personal banker', say: C.banker || ['A student account has no fees. It also has no money in it, usually.', 'Would you like to open a savings account? What is there to save? Fair.', 'Sign here, here, here, initial here, and here. And the back.'] });
  ik.chair(x1 - 2.1, 3.2, PI / 2, { mat: 'leather', color: '#3b2416' });
  // the vault, behind the line
  const vz = z1 - 0.1;
  ik.geo('steel', new THREE.CylinderGeometry(1.15, 1.15, 0.16, 36), 0, 1.4, vz - 0.06, { rx: PI / 2, color: '#b9bdc2' }); ik.geo('steel', new THREE.TorusGeometry(1.2, 0.08, 8, 36), 0, 1.4, vz - 0.12, { color: '#8a8f94' });
  for (let i = 0; i < 12; i++) ik.geo('chrome', new THREE.SphereGeometry(0.05, 8, 6), Math.cos(i * PI / 6) * 0.98, 1.4 + Math.sin(i * PI / 6) * 0.98, vz - 0.15, {});
  const wg = new THREE.Group(); wg.position.set(0, 1.4, vz - 0.22); ik.root.add(wg);
  dmesh(ik, new THREE.TorusGeometry(0.4, 0.03, 8, 28), '#c9a04a', { parent: wg, metal: 0.9, rough: 0.3 }); for (let i = 0; i < 3; i++) dmesh(ik, new THREE.BoxGeometry(0.8, 0.04, 0.04), '#c9a04a', { parent: wg, metal: 0.9, rough: 0.3 }).rotation.z = i * PI / 3;
  const vg = gauge(ik, 1.9, 1.5, vz - 0.02, PI, 1.1, { zone: [0.43, 0.57], speed: 1.3, zoneC: '#ffd23f', barC: '#2b2d30' });
  const dots = [0, 1, 2].map(i => dmesh(ik, new THREE.SphereGeometry(0.05, 10, 6), '#3a3a3a', { glow: 1, at: [1.6 + i * 0.3, 1.78, vz - 0.04] }));
  let prog = 0;
  ik.spot('vault', 0.9, vz - 1.3, 'Crack the vault', (game, s, I) => {
    const res = vg.stop(); const from = wg.rotation.z;
    if (res.hit) { prog++; blip(game, 600 + prog * 200, 0.15); dots[prog - 1].material.color.set(G('#3bd16f', 2)); A.add(0.6, k => { wg.rotation.z = from + k * 1.2; });
      if (prog >= 3) { prog = 0; A.add(1.6, k => { wg.rotation.z = from + k * 9; }, () => dots.forEach(d => d.material.color.set('#3a3a3a'))); toast(game, 'The vault', 'Click. Click. CLUNK. It swings open. Inside: one acorn on a velvet cushion, and a sign that says "FDIC insured up to 250,000 acorns". You close it again. You were never here.', 7000); if (!once(I, game, C.key + ':vault', 25, 'Cracked the vault')) tip(game, 3, 'Safecracker'); }
      else toast(game, 'The vault', `Click. Tumbler ${prog} of 3. Stop the dial in the gold again.`, 2600); }
    else { prog = 0; dots.forEach(d => d.material.color.set('#3a3a3a')); blip(game, 160, 0.25, 'square', 0.05); toast(game, 'The vault', pickR(['Clunk. The tumblers reset. A teller glances over. You pretend to tie your shoe.', 'Wrong. Somewhere, a very small alarm goes "ahem".', 'No. Three in a row, in the gold. Start again.']), 3600); }
  }, { r: 1.5 });
  pic(ik, x0 + 0.03, 1.9, 5.4, PI / 2, 1.6, 0.9, { bg: C.accent, frame: 0.03, lines: ['STUDENT CHECKING', 'no fees · no minimum · no judgement'], fg: '#fff', size: 0.3 });
  ik.plant(x0 + 0.45, 7.0, { s: 1.3 }); ik.plant(x1 - 0.45, 5.2, { s: 1.1 });
  ik.light(0, H - 0.8, tz - 1, { color: '#fff6ea', k: 3, dist: 9 });
}

// ============================================================================================== bike shops
function bike(ik, x, y, z, c, s = 1, ax = false) {
  const P = (h, u) => (ax ? [x + u * s, y + h, z] : [x, y + h, z + u * s]);
  for (const u of [-0.52, 0.52]) { const p = P(0.35, u); ik.geo('matte', new THREE.TorusGeometry(0.33, 0.022, 6, 22), p[0], p[1], p[2], { ry: ax ? 0 : PI / 2, color: '#1c1c1f' }); ik.geo('chrome', new THREE.TorusGeometry(0.3, 0.007, 4, 18), p[0], p[1], p[2], { ry: ax ? 0 : PI / 2 }); }
  const L = (a, b, rr = 0.017) => ik.tube('metal', P(a[0], a[1]), P(b[0], b[1]), rr, 6, { color: c });
  L([0.35, -0.52], [0.66, -0.14]); L([0.66, -0.14], [0.33, 0.02]); L([0.33, 0.02], [0.35, -0.52], 0.012); L([0.33, 0.02], [0.8, 0.36]); L([0.66, -0.14], [0.84, 0.34]); L([0.9, 0.33], [0.35, 0.52], 0.014); L([0.66, -0.14], [0.9, -0.18], 0.012);
  const sp = P(0.9, -0.19), hp = P(0.94, 0.33);
  ik.boxC('leather', sp[0], sp[1], sp[2], ax ? 0.24 : 0.1, 0.04, ax ? 0.1 : 0.24, { color: '#1c1c1f' });
  ik.tube('metal', ax ? [hp[0], hp[1], hp[2] - 0.22] : [hp[0] - 0.22, hp[1], hp[2]], ax ? [hp[0], hp[1], hp[2] + 0.22] : [hp[0] + 0.22, hp[1], hp[2]], 0.012, 6, { color: '#2b2d30' });
}
function bikes(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), cols = ['#c8102e', '#1f6f78', '#f2c12e', '#13294b', '#ff5f05', '#2f6b34', '#f4f1ea', '#5b3a7a'];
  let k = 0;
  for (let z = 2.6; z < z1 - 5.2; z += 0.62, k++) { const x = x0 + 1.05; bike(ik, x, 0, z, cols[k % cols.length], k % 2 ? 1 : -1, true); }
  ik.solidBox(x0 + 0.15, 2.2, x0 + 1.75, z1 - 5.0, 0, 1.1);
  for (let z = 3.2, j = 0; z < z1 - 5.4; z += 1.9, j++) { bike(ik, x0 + 0.2, 1.75, z, cols[(j + 3) % cols.length]); ik.tube('metal', [x0 + 0.02, 2.5, z], [x0 + 0.3, 2.5, z], 0.012, 5, { color: '#2b2d30' }); }
  // counter, helmets and locks on the other wall
  ik.counter(x1 - 1.0, 2.8, 2.2, PI / 2, { body: 'wood', bodyColor: C.wood, top: 'wood', topColor: '#c9a36d', h: 1.0 });
  staff(ik, x1 - 0.4, 2.8, -PI / 2, C.who || 'Mechanic', C.lines, 2, 1);
  const bell = dmesh(ik, new THREE.SphereGeometry(0.045, 12, 8, 0, PI * 2, 0, PI / 2), '#d8dce0', { metal: 1, rough: 0.15, at: [x1 - 1.05, 1.0, 2.2] });
  cycleSpot(ik, 'bell', x1 - 1.9, 2.2, 'Ring the bike bell', 'Ding!', ['Ding ding! Four pedestrians on the Quad instinctively step left.', 'Ding! A squirrel on the windowsill does not move. Squirrels do not yield.', 'Ding ding ding! "They are five dollars," says the mechanic, not looking up.', 'Ding! Somewhere, a student with headphones on does not hear it. They never do.'], { f: 2093, key: C.key + ':bell', pts: 4, why: 'Ding!', onPick: (game) => { blip(game, 2093, 0.5, 'sine', 0.1); blip(game, 3136, 0.4, 'sine', 0.05); A.add(0.3, q => bell.scale.setScalar(1 + Math.sin(q * PI) * 0.4)); } });
  for (let z = 4.6; z < z1 - 5.4; z += 1.95) { ik.shelf(x1 - 0.24, z + 0.95, 1.9, -PI / 2, { kind: 'boxes', h: 1.2, levels: 3, frame: '#2b2d30', d: 0.4 }); for (let i = 0; i < 4; i++) ik.geo('plastic', new THREE.SphereGeometry(0.14, 10, 6, 0, PI * 2, 0, PI / 2), x1 - 0.26, 1.2, z + 0.3 + i * 0.45, { color: cols[(i + Math.floor(z)) % cols.length], scale: [1, 0.8, 1.2] }); }
  // the workshop at the back: stand, truing wheel, pump, pegboard
  const wz = z1 - 2.6;
  pic(ik, 0, 1.85, z1 - 0.09, PI, Math.min(W - 1.2, 4.6), 1.1, { bg: '#c9a36d', frameC: '#2b1a10', px: 200, draw: (g, Wc, Hc) => { g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) for (let j = 0; j < 9; j++) g.fillRect(Wc * (0.02 + i * 0.0245), Hc * (0.08 + j * 0.1), 3, 3); g.strokeStyle = '#2b2d30'; g.lineWidth = 9; g.lineCap = 'round'; const R = srand(8); for (let i = 0; i < 14; i++) { const x = Wc * (0.05 + i * 0.066), y = Hc * (0.2 + R() * 0.15), l = Hc * (0.3 + R() * 0.3); g.strokeStyle = ['#2b2d30', '#c8102e', '#1f6f78', '#8a8f94'][i % 4]; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); if (i % 3 === 0) { g.beginPath(); g.arc(x, y, Hc * 0.06, 0, 7); g.stroke(); } else if (i % 3 === 1) { g.beginPath(); g.moveTo(x - Hc * 0.06, y); g.lineTo(x + Hc * 0.06, y); g.stroke(); } } } });
  ik.box('wood', -2.0, 0, z1 - 0.75, 2.0, 0.9, z1 - 0.1, { color: '#6b4a2f', collide: true });
  // repair stand with a frame, and the truing stand with a spinning wheel on the bench
  const sx = -0.2, sz = wz - 0.2;
  ik.cyl('metal', sx, 0, sz, 0.03, 0.03, 1.5, { color: '#1f3a9a' }); ik.cyl('metal', sx, 0, sz, 0.3, 0.34, 0.03, { color: '#1f3a9a' }); ik.tube('metal', [sx, 1.45, sz], [sx + 0.3, 1.45, sz], 0.025, 6, { color: '#1f3a9a' });
  bike(ik, sx + 0.3, 0.6, sz, '#ff5f05'); ik.solidCircle(sx, sz, 0.35, 0, 1.6);
  const tw = new THREE.Group(); tw.position.set(1.3, 1.35, z1 - 0.45); ik.root.add(tw);
  dmesh(ik, new THREE.TorusGeometry(0.33, 0.02, 6, 28), '#1c1c1f', { parent: tw }); for (let i = 0; i < 8; i++) dmesh(ik, new THREE.BoxGeometry(0.64, 0.006, 0.006), '#c8ccd0', { parent: tw, metal: 0.9 }).rotation.z = i * PI / 8;
  dmesh(ik, new THREE.BoxGeometry(0.04, 0.02, 0.01), '#ff5f05', { parent: tw, glow: 2, at: [0.3, 0, 0.02] });
  for (const s of [-1, 1]) ik.box('metal', 1.3 + s * 0.06 - 0.015, 0.9, z1 - 0.47, 1.3 + s * 0.06 + 0.015, 1.4, z1 - 0.43, { color: '#1f3a9a' });
  const S = { v: 0 };
  ik.onUpdate((dt) => { if (S.v > 0.01) { tw.rotation.z -= S.v * dt; S.v *= Math.pow(0.55, dt); } });
  ik.spot('true', 1.3, z1 - 1.5, 'Spin the wheel in the truing stand', (game, s, I) => { S.v = 14 + Math.random() * 8; blip(game, 500, 0.3, 'triangle', 0.05); toast(game, 'Truing stand', pickR(['Whirrrr. tick. tick. tick. It wobbles once per turn. "Half a turn on the nipple opposite," says the mechanic. You nod like you knew.', 'It spins for ages. Freshly packed bearings. You watch it longer than you meant to.', 'Dead true. Not a flicker at the caliper. You have never been this proud of a circle.']), 5000); once(I, game, C.key + ':true', 8, 'Wheel builder'); }, { r: 1.4 });
  // floor pump with a gauge
  const px = -1.5, pz = wz - 0.4;
  ik.cyl('metal', px, 0, pz, 0.035, 0.035, 0.6, { color: '#c8102e' }); ik.boxC('metal', px, 0, pz, 0.3, 0.02, 0.1, { color: '#2b2d30' }); ik.tube('metal', [px - 0.12, 0.66, pz], [px + 0.12, 0.66, pz], 0.014, 6, { color: '#2b2d30' });
  const handle = dmesh(ik, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), '#c8ccd0', { at: [px, 0.6, pz], metal: 0.9 });
  ik.geo('matte', new THREE.TorusGeometry(0.33, 0.03, 6, 22), px - 0.6, 0.36, pz, { color: '#1c1c1f' });
  const pg = gauge(ik, px - 0.3, 1.35, z1 - 0.8, PI, 1.2, { zone: [0.55, 0.72], speed: 1.15, zoneC: '#3bd16f' });
  pic(ik, px - 0.3, 1.55, z1 - 0.78, PI, 1.2, 0.16, { frame: 0, bg: '#1c1c1f', fg: '#fff', str: 'PSI  ·  stop in the green', size: 0.6 });
  ik.spot('pump', px + 0.1, pz - 0.7, 'Pump up the tyre', (game, s, I) => {
    const res = pg.stop(), psi = Math.round(20 + res.p * 70); A.add(0.8, k => { handle.position.y = 0.6 + Math.abs(Math.sin(k * PI * 3)) * 0.2; });
    if (res.hit) { blip(game, 880, 0.2); toast(game, 'Floor pump', `${psi} psi. Firm like a ripe avocado. You could ride to Urbana on that.`, 4400); if (!once(I, game, C.key + ':pump', 10, 'Perfect pressure')) tip(game, 1, 'Pumped'); }
    else if (res.p > 0.72) { blip(game, 90, 0.4, 'sawtooth', 0.15); toast(game, 'Floor pump', `${psi} psi... BANG. Everyone in the shop ducks. The mechanic slides a new tube across the counter without a word.`, 4800); }
    else toast(game, 'Floor pump', `${psi} psi. Squishy. That is a pinch flat waiting on the Sixth Street kerb. Keep going.`, 4200);
  }, { r: 1.3 });
  ik.npc(0.9, 5.4, { ry: -PI / 2, pose: 'stand', name: 'Bike commuter', say: C.customer || ['My bike has been "at the racks by Grainger" since freshman year. I am scared to check on it.', 'I need a lock that says "do not even think about it".', 'Flat again. The goathead thorns on the bike path have a personal grudge.'] });
  if (C.neonT) neon(ik, C.neonT, 0, 2.95, 0.07, 0, C.neon || '#7de0e6', C.neonW || 2.6, 0.4, { glow: 3 });
  ik.light(0, 2.6, wz, { color: '#fff1dc', k: 3.2, dist: 8 });
}

// ============================================================================================== comics and games
const COMICS = ['"Captain Corn" #1: he is all ears.', '"The Incredible Squirrel": bitten by a radioactive student.', '"Alma Mater: Bronze Age", variant cover, arms extra outstretched.', '"Tales from the Steam Tunnels" #13. The cover is just darkness and two eyes.', '"Morrow Plot Twist": a detective story set in a cornfield.', '"The 22 Illini" #404: Bus Not Found.', '"Night of the Geese", graded 9.8, sealed in plastic, staring at you.', '"Professor Infinity vs. The Curve".'];
function comics(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), cols = ['#c8102e', '#1f3a9a', '#f2c12e', '#2f6b34', '#ff5f05', '#5b3a7a', '#1c1c1f', '#6ec6ff'];
  for (let z = 2.2; z < z1 - 4.6; z += 1.95) ik.shelf(x0 + 0.24, z + 0.95, 1.9, PI / 2, { kind: 'books', h: 2.2, levels: 6, frame: '#1c1c1f', d: 0.4 });
  // long boxes on tables down the middle
  const tx = -0.95;
  for (let z = 4.2; z < z1 - 5.6; z += 1.5) {
    ik.box('wood', tx - 0.5, 0, z, tx + 0.5, 0.75, z + 1.3, { color: '#6b4a2f', collide: [0, 1.1] });
    for (const dx of [-0.24, 0.24]) { ik.box('matte', tx + dx - 0.16, 0.75, z + 0.08, tx + dx + 0.16, 1.0, z + 1.22, { color: '#f4f1ea' }); for (let q = z + 0.12; q < z + 1.18; q += 0.05) ik.box('matte', tx + dx - 0.13, 1.0, q, tx + dx + 0.13, 1.04 + r() * 0.03, q + 0.03, { color: cols[Math.floor(r() * cols.length)] }); }
  }
  cycleSpot(ik, 'longbox', tx + 1.1, 5.0, 'Flip through the long box', 'Back issues', COMICS, { random: true, key: C.key + ':box', after: 3, pts: 8, why: 'Long box diver' });
  // counter with a glass case of figures and dice
  ik.counter(x1 - 1.0, 2.9, 2.4, PI / 2, { body: 'wood', bodyColor: '#1c1c1f', top: 'wood', topColor: '#3b2416', h: 1.0 });
  staff(ik, x1 - 0.4, 2.9, -PI / 2, C.who || 'Shopkeeper', C.lines, 1, 1);
  for (let z = 5.0; z < z1 - 5.6; z += 1.3) { ik.box('wood', x1 - 0.6, 0, z, x1 - 0.06, 0.9, z + 1.2, { color: '#1c1c1f', collide: true }); ik.box('glass', x1 - 0.6, 0.9, z, x1 - 0.06, 1.5, z + 1.2, {}); for (let i = 0; i < 5; i++) { const c = cols[Math.floor(r() * cols.length)]; ik.boxC('plastic', x1 - 0.33, 0.9, z + 0.15 + i * 0.22, 0.08, 0.16, 0.08, { color: c }); ik.geo('plastic', new THREE.SphereGeometry(0.045, 8, 6), x1 - 0.33, 1.11, z + 0.15 + i * 0.22, { color: '#e8c9a0' }); } }
  for (let k = 0; k < 3; k++) ik.poster(x1 - 0.03, 2.2, 5.6 + k * 1.3, 0.7, 1.0, -PI / 2, { title: ['CAPTAIN CORN', 'NIGHT OF THE GEESE', 'SQUIRREL!'][k], colors: [['#1f3a9a', '#f2c12e', '#fff'], ['#1c1c1f', '#c8102e', '#fff'], ['#ff5f05', '#13294b', '#fff']][k] });
  // the giant d20 on a pedestal
  const dx = Math.min(1.2, x1 - 1.8), dz = z1 - 5.0;
  ik.cyl('wood', dx, 0, dz, 0.3, 0.36, 0.8, { color: '#1c1c1f', seg: 8, collide: true });
  const die = dmesh(ik, new THREE.IcosahedronGeometry(0.3, 0), C.dieC || '#ff5f05', { rough: 0.35, at: [dx, 1.15, dz] }); die.material.flatShading = true;
  const res = board(ik, dx, 1.9, dz, PI, 0.5, 0.36, (g, Wc, Hc) => { g.fillStyle = '#ffe46b'; g.font = `900 ${Hc * 0.7}px Georgia, serif`; g.textAlign = 'center'; g.fillText('20', Wc / 2, Hc * 0.54); }, { bg: '#1c1c1f', glow: 1.5, px: 128 });
  res.material.side = THREE.DoubleSide;
  ik.onUpdate((dt) => { die.rotation.y += dt * 0.4; });
  let rolling = false;
  ik.spot('d20', dx - 0.9, dz, 'Roll the giant d20', (game, s, I) => {
    if (rolling) return; rolling = true; const n = 1 + Math.floor(Math.random() * 20);
    A.add(1.4, k => { die.rotation.x += (1 - k) * 0.5; die.rotation.z += (1 - k) * 0.37; die.position.y = 1.15 + Math.abs(Math.sin(k * PI * 3)) * (1 - k) * 0.5; if ((k * 12 | 0) % 2) blip(game, 300 + Math.random() * 300, 0.03, 'square', 0.03); }, () => {
      rolling = false; res.redraw((g, Wc, Hc) => { g.fillStyle = '#1c1c1f'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = n === 20 ? '#7dffa0' : n === 1 ? '#ff6b6b' : '#ffe46b'; g.font = `900 ${Hc * 0.7}px Georgia, serif`; g.textAlign = 'center'; g.fillText(String(n), Wc / 2, Hc * 0.54); });
      if (n === 20) { blip(game, 1047, 0.3); toast(game, 'NATURAL 20!', 'The whole shop cheers. You persuade the dragon, pass the exam and find parking on Green Street, all in one roll.', 5600); if (!once(I, game, C.key + ':nat20', 20, 'Natural 20')) tip(game, 5, 'Nat 20'); }
      else if (n === 1) { blip(game, 110, 0.4, 'sawtooth', 0.08); toast(game, 'Natural 1', 'Critical fail. You trip over your own backpack. The backpack takes 2 damage. So do you.', 4800); }
      else toast(game, `You rolled ${n}`, n >= 15 ? 'A solid hit. The goblin (your 8 a.m. lecture) staggers.' : n >= 8 ? 'It... sort of works. The dungeon master sighs and allows it.' : 'A miss. Your sword hits the vending machine. Nothing comes out.', 4200);
    });
  }, { r: 1.4 });
  // game tables at the back
  for (const gx of [x0 + 1.5, x1 - 1.6]) { const gz = z1 - 2.0; ik.table(gx, gz, 1.5, 0.9, { top: 'wood', topColor: '#2f5d3a', leg: 'wood', legColor: '#1c1c1f' }); for (const [ddx, dz2, ry] of [[-0.4, -0.7, 0], [0.4, -0.7, 0], [-0.4, 0.7, PI], [0.4, 0.7, PI]]) { ik.chair(gx + ddx, gz + dz2, ry, { color: '#2b2d30' }); if (r() < 0.7) ik.npc(gx + ddx, gz + dz2, { ry, pose: 'sit' }); } for (let i = 0; i < 8; i++) ik.boxC('matte', gx + (r() - 0.5) * 1.1, 0.741, gz + (r() - 0.5) * 0.6, 0.063, 0.003, 0.088, { color: cols[i % cols.length], ry: r() * 3 }); ik.geo('plastic', new THREE.IcosahedronGeometry(0.02, 0), gx + 0.1, 0.76, gz, { color: '#c8102e' }); }
  cycleSpot(ik, 'table', 0, z1 - 2.9, 'Watch the game night', 'Game night', C.table || ['"I attack the darkness." "...Roll for it." The table has been at this since Tuesday.', 'A card game. One player has been "thinking" for four minutes. Everyone else is on their phone.', '"You all meet in a tavern." "Is it Murphy\'s?" "...Yes, it is Murphy\'s."', 'Somebody plays a card. Three people groan. One person stands up and walks around the room.'], { key: C.key + ':table', after: 2, pts: 5, why: 'Game night regular' });
  if (C.neonT) neon(ik, C.neonT, 0, 2.95, 0.07, 0, C.neon || '#7dffa0', C.neonW || 2.6, 0.4, { glow: 3 });
  ik.light(dx, 2.6, dz, { color: '#ffe9c0', k: 3, dist: 7 });
}

// ============================================================================================== the Virginia Theater
function movieFrame(g, W, H, t) {
  g.textAlign = 'center'; const ft = (str, x, y) => g.fillText(str, x, y, W * 0.92);
  if (t < 0) { g.fillStyle = '#14100e'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8c9a0'; g.font = `700 ${H * 0.16}px Georgia, serif`; ft('TONIGHT:  THE GREAT ACORN HEIST', W / 2, H * 0.42); g.font = `500 ${H * 0.1}px Georgia, serif`; ft('take a seat and press E to roll the film', W / 2, H * 0.64); return; }
  if (t < 3) { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d8d2c0'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, H * 0.42, 0, 7); g.stroke(); const a = -PI / 2 + (t % 1) * 2 * PI; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a) * H * 0.42, H / 2 + Math.sin(a) * H * 0.42); g.stroke(); g.fillStyle = '#d8d2c0'; g.font = `900 ${H * 0.5}px Georgia, serif`; ft(String(3 - Math.floor(t)), W / 2, H * 0.54); return; }
  if (t < 5.5) { g.fillStyle = '#0e0c0a'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8dcc0'; g.font = `700 ${H * 0.2}px Georgia, serif`; ft('THE GREAT ACORN HEIST', W / 2, H * 0.44); g.font = `italic 500 ${H * 0.1}px Georgia, serif`; ft('a Main Quad picture', W / 2, H * 0.66); return; }
  if (t < 15.5) {
    const u = t - 5.5, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a2f5a'); gr.addColorStop(1, '#e8915a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f4e9c0'; g.beginPath(); g.arc(W * 0.82, H * 0.2, H * 0.09, 0, 7); g.fill();
    g.fillStyle = '#1c1a2a'; for (let i = 0; i < 7; i++) { const x = ((i * W * 0.22 - u * W * 0.12) % (W * 1.54) + W * 1.54) % (W * 1.54) - W * 0.2, bh = H * (0.22 + (i % 3) * 0.1); g.fillRect(x, H * 0.72 - bh, W * 0.13, bh); if (i % 3 === 1) { g.beginPath(); g.moveTo(x + W * 0.04, H * 0.72 - bh); g.lineTo(x + W * 0.065, H * 0.72 - bh - H * 0.16); g.lineTo(x + W * 0.09, H * 0.72 - bh); g.fill(); } }
    g.fillStyle = '#243a22'; g.fillRect(0, H * 0.72, W, H * 0.28);
    const hop = Math.abs(Math.sin(u * 7)) * H * 0.08, sx = W * (0.55 + Math.sin(u * 0.7) * 0.08), sy = H * 0.7 - hop;
    g.fillStyle = '#8a5a36'; g.beginPath(); g.ellipse(sx, sy, H * 0.09, H * 0.06, 0, 0, 7); g.fill(); g.beginPath(); g.arc(sx + H * 0.09, sy - H * 0.05, H * 0.045, 0, 7); g.fill(); g.beginPath(); g.ellipse(sx - H * 0.1, sy - H * 0.08, H * 0.04, H * 0.1, -0.5, 0, 7); g.fill();
    g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(sx + H * 0.15, sy - H * 0.02, H * 0.03, 0, 7); g.fill();
    const gx = sx - W * (0.3 - Math.sin(u * 0.9) * 0.05), gy = H * 0.7 - Math.abs(Math.sin(u * 5)) * H * 0.03;
    g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(gx, gy, H * 0.1, H * 0.06, 0, 0, 7); g.fill(); g.fillRect(gx + H * 0.06, gy - H * 0.2, H * 0.03, H * 0.18); g.fillStyle = '#1c1c1f'; g.beginPath(); g.arc(gx + H * 0.08, gy - H * 0.21, H * 0.03, 0, 7); g.fill(); g.fillStyle = '#e0a030'; g.fillRect(gx + H * 0.1, gy - H * 0.215, H * 0.04, H * 0.015);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, H * 0.84, W, H * 0.16); g.fillStyle = '#fff'; g.font = `600 ${H * 0.085}px Georgia, serif`;
    ft(['"The acorn was buried under the Morrow Plots."', '"Nobody shades the corn, Hazel. Nobody."', '"The goose knows. THE GOOSE KNOWS."', '"Run! To the Alma Mater! She will hide us!"'][Math.min(3, Math.floor(u / 2.5))], W / 2, H * 0.92); return;
  }
  g.fillStyle = '#0e0c0a'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8dcc0'; g.font = `700 ${H * 0.26}px Georgia, serif`; ft('THE END', W / 2, H * 0.44); g.font = `500 ${H * 0.085}px Georgia, serif`; ft('no squirrels were harmed. one goose was mildly inconvenienced.', W / 2, H * 0.7);
}
function cinema(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, lz = 3.5, RED = '#7a1420', GOLD = '#c9a04a';
  // lobby: concessions, posters, and the wall with the doors to the house
  for (const [a, b] of [[x0, -1.3], [1.3, x1]]) ik.box('paint', a, 0, lz, b, H, lz + 0.18, { color: '#3a1218', collide: true });
  ik.box('paint', -1.3, 2.7, lz, 1.3, H, lz + 0.18, { color: '#3a1218' }); ik.box('wood', -1.38, 0, lz - 0.03, -1.3, 2.78, lz + 0.21, { color: GOLD }); ik.box('wood', 1.3, 0, lz - 0.03, 1.38, 2.78, lz + 0.21, { color: GOLD }); ik.box('wood', -1.38, 2.7, lz - 0.03, 1.38, 2.78, lz + 0.21, { color: GOLD });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ik.box('fabric', s * (1.28 - i * 0.14) - 0.06, 0, lz + 0.2, s * (1.28 - i * 0.14) + 0.06, 2.7, lz + 0.3 + (i % 2) * 0.05, { color: RED });
  ik.text('AUDITORIUM', 0, 2.98, lz - 0.02, { w: 2.0, h: 0.3, ry: PI, bg: '#3a1218', fg: '#ffd27a', glow: 1.6, weight: 800 });
  const cx = x1 - 1.3;
  ik.counter(cx, 1.85, 2.4, PI / 2, { body: 'wood', bodyColor: RED, top: 'marble', h: 1.05 });
  ik.boxC('glass', cx, 1.05, 2.5, 0.5, 0.7, 0.6, {}); ik.boxC('plastic', cx, 1.75, 2.5, 0.56, 0.16, 0.66, { color: '#c8102e' }); ik.boxC('glow', cx, 1.72, 2.5, 0.48, 0.02, 0.56, { color: G('#ffd27a', 2.5) });
  for (let i = 0; i < 30; i++) ik.geo('matte', new THREE.SphereGeometry(0.04 + r() * 0.02, 6, 5), cx + (r() - 0.5) * 0.4, 1.08 + r() * 0.22, 2.5 + (r() - 0.5) * 0.5, { color: r() < 0.5 ? '#f6e7a8' : '#f2d77a' });
  for (let i = 0; i < 5; i++) ik.boxC('plastic', cx, 1.05, 1.0 + i * 0.16, 0.12, 0.2, 0.12, { color: ['#f2c12e', '#c8102e', '#6ec6ff', '#2e9e5b', '#7a3fa0'][i] });
  staff(ik, cx + 0.65, 1.85, -PI / 2, 'Concessions', ['The popcorn is popped fresh. The butter is real. The pump is "self-serve", which is dangerous.', 'This theatre opened in 1921. Vaudeville, silents, talkies, and now you.', 'The film critic\'s festival fills every seat each April. Tonight you get your pick.'], 3, 1);
  orderSpot(ik, 'popcorn', cx - 0.95, 1.85, 'Buy popcorn', 'Concessions', () => `${pickR(['A small popcorn (it is a bucket)', 'A medium popcorn (it is a bigger bucket)', 'A large popcorn, free refill, which nobody in history has claimed', 'A box of candy that costs more than the ticket'])}, with ${pickR(['four pumps of butter', 'butter in the middle AND on top, like a professional', 'no butter, like a liar', 'a drink the size of a fire extinguisher'])}. ${pickR(['Half of it is gone before the trailers.', 'You will find kernels in your coat until March.', 'It rustles. You are now That Person.'])}`, { cup: [cx - 0.1, 1.05, 1.5], cupC: '#c8102e', lidC: '#f6e7a8', key: 'virginia:popcorn' });
  for (let k = 0; k < 2; k++) ik.poster(x0 + 0.03, 1.8, 1.0 + k * 1.3, 0.8, 1.15, PI / 2, { title: ['ACORN HEIST', 'CORN NOIR'][k], sub: ['now showing', 'coming soon'][k], colors: [['#2a2f5a', '#e8915a', '#fff'], ['#1c1c1f', '#f2c12e', '#fff']][k] });
  ik.box('fabric', -0.9, 0.004, 0.3, 0.9, 0.012, z1 - 2.4, { color: RED });
  // the house: rows of red seats either side of the aisle
  const rows = [];
  for (let z = 5.0; z < z1 - 4.4; z += 1.15) {
    rows.push(z);
    for (const [a, b] of [[x0 + 0.5, -1.0], [1.0, x1 - 0.5]]) {
      ik.box('fabric', a, 0.28, z, b, 0.46, z + 0.5, { color: RED }); ik.box('fabric', a, 0.3, z - 0.1, b, 1.02, z + 0.02, { color: '#8f1a28', collide: [0, 1.0] }); ik.box('wood', a, 0, z + 0.05, b, 0.28, z + 0.4, { color: '#2b1a10' });
      for (let x = a; x <= b + 0.01; x += (b - a) / Math.round((b - a) / 0.58)) ik.box('wood', x - 0.03, 0.3, z, x + 0.03, 0.62, z + 0.48, { color: GOLD });
      const n = Math.round((b - a) / 0.58); for (let i = 0; i < n; i++) if (r() < 0.3) ik.npc(a + (i + 0.5) * (b - a) / n, z + 0.28, { ry: 0, pose: 'sit' });
    }
  }
  // the screen in its gilded arch, the stage, the curtains
  const sw = W - 3.0, sh = sw / 2.35, sy = 1.3 + sh / 2 + 0.5;
  ik.box('wood', x0 + 0.3, 0, z1 - 1.3, x1 - 0.3, 0.7, z1 - 0.06, { color: '#2b1a10', collide: true });
  ik.box('wood', -sw / 2 - 0.2, sy - sh / 2 - 0.2, z1 - 0.2, sw / 2 + 0.2, sy + sh / 2 + 0.2, z1 - 0.1, { color: GOLD });
  const scr = board(ik, 0, sy, z1 - 0.21, PI, sw, sh, (g, Wc, Hc) => movieFrame(g, Wc, Hc, -1), { bg: '#14100e', glow: 1.25, px: 144 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ik.box('fabric', s * (sw / 2 + 0.25 + i * 0.16) - 0.08, 0.7, z1 - 0.3 - (i % 2) * 0.06, s * (sw / 2 + 0.25 + i * 0.16) + 0.08, H - 0.2, z1 - 0.12, { color: i % 2 ? RED : '#8f1a28' });
  ik.box('fabric', x0 + 0.3, H - 0.9, z1 - 0.34, x1 - 0.3, H - 0.1, z1 - 0.14, { color: RED }); for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.5) ik.geo('fabric', new THREE.SphereGeometry(0.26, 8, 6), x, H - 0.9, z1 - 0.24, { color: GOLD, scale: [1, 0.5, 0.4] });
  const S = { t: -1, acc: 0 };
  ik.onUpdate((dt, t, game) => { if (S.t < 0) return; S.t += dt; S.acc += dt; if (S.acc > 0.085) { S.acc = 0; const tt = S.t; scr.redraw((g, Wc, Hc) => movieFrame(g, Wc, Hc, tt)); } if (S.t > 19) { S.t = -1; scr.redraw((g, Wc, Hc) => movieFrame(g, Wc, Hc, -1)); } });
  ik.spot('film', 0, rows[Math.floor(rows.length / 2)] ?? 7, 'Roll the film', (game, s, I) => {
    if (S.t >= 0) { toast(game, 'Shhh', 'The picture is running. Somebody three rows back shushes you, and they are right.', 2800); return; }
    S.t = 0; blip(game, 220, 0.4, 'sawtooth', 0.04); toast(game, 'The Virginia', 'The projector clatters up in the booth. The house lights are imaginary and so they dim perfectly.', 4200);
    setTimeout(() => { try { if (!once(I, game, 'virginia:film', 20, 'A night at the Virginia')) tip(game, 2, 'Movie night'); } catch { /* left */ } }, 16000);
  }, { r: 2.2 });
  // the Wurlitzer by the stage
  const ox = x1 - 1.7, oz = z1 - 2.3;
  ik.boxC('wood', ox, 0, oz, 1.5, 1.15, 0.9, { color: '#efe6d2', collide: true }); ik.boxC('wood', ox, 1.15, oz + 0.2, 1.5, 0.3, 0.5, { color: '#efe6d2' }); for (const [y, dz] of [[0.82, -0.52], [0.95, -0.42], [1.08, -0.32]]) ik.boxC('matte', ox, y, oz + dz, 1.1, 0.03, 0.16, { color: '#fdfdf8' });
  ik.box('wood', ox - 0.78, 0, oz - 0.5, ox - 0.72, 1.3, oz + 0.45, { color: GOLD }); ik.box('wood', ox + 0.72, 0, oz - 0.5, ox + 0.78, 1.3, oz + 0.45, { color: GOLD }); for (let i = 0; i < 14; i++) ik.boxC('plastic', ox - 0.6 + i * 0.092, 1.22, oz - 0.08, 0.05, 0.1, 0.02, { color: ['#c8102e', '#f2c12e', '#f4f1ea', '#1f3a9a'][i % 4] });
  ik.boxC('wood', ox, 0, oz - 1.0, 1.0, 0.5, 0.35, { color: '#efe6d2', collide: [0, 0.6] });
  instrument(ik, 'organ', ox, oz - 1.5, 'Play the Wurlitzer', 'The mighty Wurlitzer', [262, 330, 392, 523, 494, 392, 440, 349, 294, 392, 330, 262], { wave: 'sawtooth', wave2: 'square', nx: ox, nz: oz - 0.3, ny: 1.5, key: 'virginia:organ', pts: 15, why: 'Played the Wurlitzer', start: 'Three keyboards, a hundred stop tabs, and pipes hidden in the walls. Keep pressing E.', done: ['The last chord rattles the chandelier. The 1921 pipe organ still has it. A ghost in the balcony applauds.', 'You finish with a flourish. An usher gives you a slow, respectful nod.'] });
  ik.npc(-2.2, 2.7, { ry: PI * 0.8, pose: 'stand', name: 'Usher', say: ['Welcome to the Virginia. Any seat you like. Mind the popcorn on the carpet.', 'The organ rises out of the floor on show nights. Tonight it is just sitting there. Go on, try it.', 'Balcony is closed. It is always the balcony.'], look: STAFF(1, 1) });
  for (let i = 0; i < 2; i++) ik.pendant((i ? 1 : -1) * W * 0.22, H, 1.8, { shade: GOLD, drop: 1.2, r: 0.3, k: 3.4 });
  ik.light(0, 2.8, 1.7, { color: '#ffd9a0', k: 6.5, dist: 9 }); ik.light(0, H - 1.5, (lz + z1) / 2, { color: '#ffb890', k: 2.2, dist: 14 }); ik.light(0, 3, z1 - 2.5, { color: '#ffe2c0', k: 2.4, dist: 9 });
}

// ============================================================================================== music venues (a stage you can get on)
function venue(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), zs = z1 - 4.4, SY = 0.8, sx0 = x0 + 1.8, cx = (sx0 + x1) / 2;
  ik.floor('oak', sx0, zs, x1 - 0.05, z1 - 0.07, SY, { thick: SY, color: '#3b2a1e' });
  ik.solidBox(sx0, zs - 0.06, x1, zs + 0.06, 0, SY - 0.15); ik.solidBox(sx0 - 0.06, zs, sx0 + 0.06, zs + 0.4, 0, SY - 0.15); ik.solidBox(sx0 - 0.06, zs + 1.7, sx0 + 0.06, z1, 0, SY - 0.15);
  ik.stairs(x0 + 0.25, zs + 0.4, sx0, zs + 1.7, 0, SY, '+x', { mat: 'wood', color: '#2b1a10', rail: false });
  ik.box('matte', sx0, 0, zs - 0.02, x1 - 0.05, SY, zs, { color: '#111' });
  ik.box('fabric', x0 + 0.1, 0, z1 - 0.12, x1 - 0.1, H, z1 - 0.07, { color: '#14121a' });
  if (C.back) pic(ik, cx, SY + 2.3, z1 - 0.13, PI, Math.min(5, x1 - sx0 - 1), 1.3, { frame: 0, bg: '#14121a', fg: C.neon, str: C.back, glow: 2.2, size: 0.6, weight: 900 });
  // backline: drums, amps, mic, monitors
  const dz = z1 - 1.5, dx = cx + 0.4;
  ik.cyl('plastic', dx, SY, dz, 0.3, 0.3, 0.45, { color: C.accent, seg: 18, rx: 0 }); ik.cyl('matte', dx, SY + 0.45, dz, 0.3, 0.3, 0.01, { color: '#f4f1ea', seg: 18 });
  for (const [ax, az, rr, hh] of [[-0.5, -0.3, 0.17, 0.6], [0.5, -0.25, 0.2, 0.5], [-0.25, -0.55, 0.15, 0.75], [0.2, -0.6, 0.15, 0.75]]) { ik.cyl('plastic', dx + ax, SY + hh, dz + az, rr, rr, 0.16, { color: C.accent, seg: 14 }); ik.cyl('chrome', dx + ax, SY, dz + az, 0.012, 0.012, hh, { seg: 6 }); }
  for (const [ax, az, hh] of [[-0.75, -0.1, 1.2], [0.8, -0.5, 1.3]]) { ik.cyl('chrome', dx + ax, SY, dz + az, 0.01, 0.01, hh, { seg: 6 }); ik.cyl('metal', dx + ax, SY + hh, dz + az, 0.22, 0.22, 0.012, { color: '#c9a04a', seg: 16 }); }
  for (const ax of [sx0 + 0.8, x1 - 0.9]) { ik.boxC('fabric', ax, SY, z1 - 0.6, 0.75, 1.0, 0.4, { color: '#1c1c1f' }); ik.boxC('metal', ax, SY + 1.0, z1 - 0.6, 0.7, 0.25, 0.36, { color: '#2b2d30' }); ik.geo('glow', new THREE.SphereGeometry(0.02, 6, 4), ax + 0.25, SY + 1.12, z1 - 0.8, { color: G('#ff3b3b', 3) }); }
  ik.cyl('chrome', cx - 0.5, SY, zs + 0.9, 0.012, 0.012, 1.45, { seg: 6 }); ik.cyl('metal', cx - 0.5, SY, zs + 0.9, 0.16, 0.18, 0.02, { color: '#2b2d30' }); ik.geo('matte', new THREE.SphereGeometry(0.04, 8, 6), cx - 0.5, SY + 1.48, zs + 0.88, { color: '#2b2d30' });
  for (const ax of [cx - 1.6, cx + 1.0]) ik.boxC('fabric', ax, SY, zs + 0.4, 0.6, 0.3, 0.4, { color: '#1c1c1f' });
  for (const ax of [sx0 + 0.45, x1 - 0.5]) { ik.boxC('fabric', ax, 0, zs - 0.5, 0.8, 1.9, 0.7, { color: '#1c1c1f', collide: true }); for (const y of [0.5, 1.35]) ik.cyl('matte', ax, y, zs - 0.86, 0.26, 0.26, 0.02, { color: '#2b2d30', seg: 16, rx: PI / 2 }); }
  // the lighting truss
  ik.tube('metal', [x0 + 0.2, H - 0.5, zs - 0.4], [x1 - 0.2, H - 0.5, zs - 0.4], 0.04, 6, { color: '#8a8f94' }); ik.tube('metal', [x0 + 0.2, H - 0.25, zs - 0.4], [x1 - 0.2, H - 0.25, zs - 0.4], 0.04, 6, { color: '#8a8f94' });
  const cans = []; for (let i = 0; i < 7; i++) { const x = x0 + 0.9 + i * (W - 1.8) / 6; ik.cyl('matte', x, H - 0.85, zs - 0.4, 0.1, 0.13, 0.3, { color: '#1c1c1f', seg: 10 }); cans.push(dmesh(ik, new THREE.SphereGeometry(0.11, 10, 8), '#ff5f05', { glow: 3, at: [x, H - 0.9, zs - 0.4] })); }
  const beams = cans.map((c, i) => { const b = new THREE.Mesh(new THREE.ConeGeometry(0.9, H - 1.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })); b.position.set(c.position.x, (H - 0.9) / 2 + 0.15, zs + 0.9); ik.root.add(b); return b; });
  const PAL = [['#ff5f05', '#13294b', '#ffd23f'], ['#ff3b8a', '#6a4cff', '#3bd1ff'], ['#3bd16f', '#ffe46b', '#ff5f05'], ['#ffffff', '#ff3b3b', '#ffffff']]; const S = { pal: 0, hot: 0 };
  const col = new THREE.Color();
  ik.onUpdate((dt, t) => { S.hot = Math.max(0, S.hot - dt); const sp = S.hot > 0 ? 7 : 1.2; cans.forEach((c, i) => { const p = PAL[S.pal], k = Math.floor(t * sp + i * 0.7) % p.length, pulse = 1.6 + 1.4 * Math.abs(Math.sin(t * sp + i)); col.set(p[k]); c.material.color.copy(col).multiplyScalar(pulse); beams[i].material.color.set(p[k]); beams[i].material.opacity = S.hot > 0 ? 0.13 : 0.06; beams[i].rotation.z = Math.sin(t * (S.hot > 0 ? 2.2 : 0.6) + i) * 0.18; }); });
  // on the stage
  instrument(ik, 'song', cx - 0.5, zs + 1.3, 'Play to the crowd', T.name, [330, 330, 392, 440, 392, 330, 294, 330, 392, 494, 440, 392, 330, 294, 262, 330], { y: SY, wave: 'sawtooth', wave2: 'square', nx: cx - 0.5, nz: zs + 0.8, ny: SY + 1.6, key: C.key + ':song', pts: 20, why: 'Headlined ' + T.name, r: 1.3, color: C.neon,
    start: 'One, two, three, four! Keep pressing E: every press is the next note.', done: ['The last note rings out. The crowd loses it. Someone throws a single glove on stage. You keep the glove.', 'ENCORE! ENCORE! You only know the one song. You play it again. Nobody minds.', 'Feedback squeals, the drummer (there is no drummer) hits the crash, and the room goes off.'], onNote: () => { S.hot = 1.2; } });
  ik.spot('dive', cx + 1.2, zs + 0.45, 'Stage dive', (game, s, I) => {
    const it = I.inside && I.inside.it; if (!it) return; const [wx, wz] = it.T([cx + 1.2, zs - 2.2]); const P = game.player; P.pos.set(wx, 0, wz); P.vy = 0; it.coll.cur = 0; S.hot = 2.5; blip(game, 150, 0.5, 'sawtooth', 0.08);
    toast(game, 'STAGE DIVE', pickR(['You leap. For one perfect second you are a rock star. Then eleven strangers carry you to the back like a couch on moving day.', 'The crowd catches you! Well, three of them do. It is enough.', 'You jump. The crowd parts politely. You land on your feet and pretend that was the plan.']), 5600);
    if (!once(I, game, C.key + ':dive', 15, 'Stage dive')) tip(game, 2, 'Crowd surfer');
  }, { y: SY, r: 1.1 });
  // the room: crowd, sound desk, bar, merch
  for (let i = 0; i < 12; i++) { const x = sx0 - 0.6 + r() * (x1 - sx0 - 0.4), z = zs - 1.5 - r() * 4.2; if (Math.abs(x) < 0.65 || z < 4.3) continue; ik.npc(x, z, { ry: (r() - 0.5) * 0.5, pose: 'stand', name: i === 0 ? 'Fan at the barrier' : undefined, say: i === 0 ? ['I have been at the barrier since doors. My knees are a problem for tomorrow.', 'Get up there! The stairs are on the left. Nobody is checking.', 'The opener was better. I say that every show.'] : undefined }); }
  const bz = 3.1, bdx = Math.max(x0 + 1.5, -2.6); ik.box('metal', bdx - 1.0, 0, bz - 0.35, bdx + 1.0, 0.95, bz + 0.35, { color: '#1c1c1f', collide: [0, 1.3] }); ik.box('metal', bdx - 0.95, 0.95, bz - 0.3, bdx + 0.95, 1.08, bz + 0.3, { color: '#2b2d30', ry: 0 });
  for (let i = 0; i < 16; i++) { ik.boxC('plastic', bdx - 0.85 + i * 0.113, 1.08, bz - 0.05 + ((i * 7) % 5) * 0.04, 0.03, 0.03, 0.05, { color: '#f4f1ea' }); ik.boxC('glow', bdx - 0.85 + i * 0.113, 1.085, bz + 0.22, 0.02, 0.004, 0.02, { color: G(i % 3 ? '#3bd16f' : '#ff3b3b', 2.5) }); }
  ik.npc(bdx - 0.3, bz - 0.8, { ry: 0, pose: 'stand', name: 'Sound engineer', say: ['Everything is too loud and I can fix exactly none of it.', 'Push the faders if you want. The lights are on channel 12. Do not touch channel 9.', 'More vocals in the monitor? Everybody wants more vocals in the monitor.'], look: STAFF(1, 1) });
  ik.spot('faders', bdx + 0.6, bz - 0.8, 'Ride the faders', (game, s, I) => { S.pal = (S.pal + 1) % PAL.length; S.hot = 1.5; blip(game, 440 + S.pal * 110, 0.15, 'square', 0.05); toast(game, 'Lighting desk', ['Scene 1: orange and blue. Home colours.', 'Scene 2: pink, purple, cyan. The synth band look.', 'Scene 3: green and gold, like a jungle with a budget.', 'Scene 4: strobe. The engineer says "easy" without turning round.'][S.pal], 3400); once(I, game, C.key + ':faders', 6, 'Lighting designer'); }, { r: 1.2 });
  const bxw = x0 + 0.75; ik.counter(bxw, zs - 4.6, 3.0, -PI / 2, { body: 'wood', bodyColor: '#1c1c1f', top: 'wood', topColor: '#3b2416', h: 1.08, register: false });
  ik.npc(x0 + 0.3, zs - 4.6, { ry: PI / 2, pose: 'serve', name: 'Bartender', say: ['Water is free. Hydrate. You will thank me at 1 a.m.', 'Earplugs are a dollar. Tinnitus is forever.'], look: STAFF(1, 1) });
  for (let i = 0; i < 6; i++) ik.cyl('glass', bxw + 0.1, 1.08, zs - 5.7 + i * 0.4, 0.04, 0.035, 0.14, { seg: 10 });
  const mxm = x1 - 0.6; ik.table(mxm, 2.6, 0.8, 2.0, { top: 'wood', topColor: '#1c1c1f' });
  for (let i = 0; i < 4; i++) ik.boxC('fabric', mxm, 0.745, 1.9 + i * 0.45, 0.5, 0.03, 0.36, { color: ['#1c1c1f', '#f4f1ea', C.accent, '#7a1f2b'][i] });
  pic(ik, x1 - 0.03, 2.0, 2.6, -PI / 2, 1.6, 0.9, { bg: '#1c1c1f', frame: 0.02, lines: ['MERCH', 'shirts 25 · stickers 2', 'vinyl 30 · high fives free'], fg: '#f4ead8', size: 0.2 });
  cycleSpot(ik, 'merch', mxm - 1.0, 2.6, 'Look at the merch', 'Merch table', ['A tour shirt with forty dates on the back. Champaign is spelled "Champagne". Collector\'s item.', 'A sticker that just says "I SAW THE OPENER". Honest.', 'A tote bag. Every show has a tote bag. You own nine tote bags.', 'A setlist somebody peeled off the stage. Song 6 is "new one???".'], { key: C.key + ':merch', after: 2, pts: 5, why: 'Bought the shirt' });
  neon(ik, C.neonT || 'LIVE', 0, 3.2, 0.07, 0, C.neon, 2.4, 0.5, { glow: 3.4 });
  ik.light(cx, SY + 2.6, zs + 1.2, { color: '#ffb890', k: 4.5, dist: 9 }); ik.light(0, 3.2, 4.5, { color: '#b890ff', k: 2.2, dist: 10 }); ik.light(x0 + 1, 2.5, zs - 4.6, { color: '#ffd9a0', k: 2.4, dist: 6 });
}

// ============================================================================================== the arcade
function arcade(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), NC = ['#ff3b8a', '#3bd1ff', '#7dffa0', '#ffd23f', '#b890ff', '#ff5f05'];
  const cab = (x, z, side, col) => {
    ik.boxC('plastic', x, 0, z, 0.7, 1.75, 0.72, { color: '#17171c', collide: true }); ik.boxC('plastic', x, 1.75, z, 0.72, 0.22, 0.74, { color: col });
    ik.boxC('glow', x + side * 0.356, 1.05, z, 0.01, 0.5, 0.56, { color: G(col, 1.3) }); ik.boxC('glow', x + side * 0.358, 1.2, z, 0.01, 0.12, 0.3, { color: G('#ffffff', 1.5) });
    ik.boxC('plastic', x + side * 0.45, 0.82, z, 0.22, 0.06, 0.64, { color: '#2b2d30' }); ik.cyl('plastic', x + side * 0.45, 0.88, z - 0.14, 0.012, 0.012, 0.1, { color: '#c8102e', seg: 6 }); ik.geo('plastic', new THREE.SphereGeometry(0.03, 8, 6), x + side * 0.45, 1.0, z - 0.14, { color: '#c8102e' });
    for (let i = 0; i < 3; i++) ik.cyl('plastic', x + side * 0.45, 0.88, z + 0.02 + i * 0.09, 0.022, 0.022, 0.015, { color: NC[(i + Math.floor(z)) % 6], seg: 8 });
  };
  let i = 0;
  for (let z = 3.4; z < z1 - 5.0; z += 0.95, i++) { cab(x0 + 0.5, z, 1, NC[i % 6]); if (r() < 0.4) ik.npc(x0 + 1.3, z, { ry: -PI / 2, pose: 'stand' }); }
  const ix = x0 + W * 0.3;
  for (let z = 5.2; z < z1 - 6.0; z += 0.95, i++) { cab(ix - 0.38, z, -1, NC[i % 6]); cab(ix + 0.38, z, 1, NC[(i + 3) % 6]); }
  for (const [a, b, c, d, col] of [[x0 + 0.02, 0.3, x0 + 0.05, z1 - 0.3, '#ff3b8a'], [x1 - 0.05, 0.3, x1 - 0.02, z1 - 0.3, '#3bd1ff']]) ik.box('glow', a, 2.7, b, c, 2.76, d, { color: G(col, 2.4) });
  ik.box('glow', x0 + 0.3, 2.7, z1 - 0.1, x1 - 0.3, 2.76, z1 - 0.07, { color: G('#b890ff', 2.4) });
  // gaming PCs down the other wall
  for (let z = 4.6, k = 0; z < z1 - 4.4 && k < 5; z += 1.6, k++) { ik.desk(x1 - 0.62, z, PI / 2, { topColor: '#17171c', chair: true, monitors: 1 }); ik.boxC('glow', x1 - 0.2, 0.74, z + 0.5, 0.2, 0.42, 0.42, { color: G(NC[k % 6], 0.7) }); if (r() < 0.7) ik.npc(x1 - 0.87, z, { ry: PI / 2, pose: 'type', name: k === 0 ? 'Ranked grinder' : undefined, say: k === 0 ? ['One more match. I said that at noon.', 'My teammates are the problem. All four of them. Every game.', 'I have a midterm tomorrow. This IS studying. Reaction time.'] : undefined }); }
  // tickets
  const S = { tix: 0, combo: 0 };
  const tb = board(ik, 0, 2.95, z1 - 0.09, PI, 2.4, 0.42, (g, Wc, Hc) => { g.fillStyle = '#ffe46b'; g.font = `900 ${Hc * 0.6}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText('TICKETS  000', Wc / 2, Hc * 0.54); }, { bg: '#17171c', glow: 1.6, px: 96 });
  const tix = (game, n) => { S.tix += n; tb.redraw((g, Wc, Hc) => { g.fillStyle = '#17171c'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#ffe46b'; g.font = `900 ${Hc * 0.6}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText('TICKETS  ' + String(S.tix).padStart(3, '0'), Wc / 2, Hc * 0.54); }); };
  // the light stopper on the back wall
  const lg = gauge(ik, 0, 1.9, z1 - 0.1, PI, 3.4, { zone: [0.46, 0.54], speed: 1.9, zoneC: '#ffe46b', barC: '#3a1a4a', h: 0.2, hold: 1.0 });
  pic(ik, 0, 2.3, z1 - 0.09, PI, 3.4, 0.28, { frame: 0, bg: '#17171c', fg: '#ff3b8a', str: 'LIGHT STOPPER  ·  hit the gold for the jackpot', size: 0.5, glow: 1.6 });
  ik.spot('stopper', 0, z1 - 1.4, 'Stop the light', (game, s, I) => {
    const res = lg.stop();
    if (res.err < 0.012) { tix(game, 50); blip(game, 1047, 0.15); setTimeout(() => blip(game, 1319, 0.15), 120); setTimeout(() => blip(game, 1568, 0.3), 240); toast(game, 'JACKPOT!', 'Dead centre. Fifty tickets pour out in one long ribbon. A kid nearby says "whoa" with real respect.', 4800); if (!once(I, game, C.key + ':jackpot', 20, 'Jackpot')) tip(game, 3, 'Jackpot'); }
    else if (res.hit) { tix(game, 10); blip(game, 880, 0.15); toast(game, 'Light Stopper', 'In the gold! Ten tickets.', 2400); }
    else { tix(game, 1); blip(game, 200, 0.15, 'square', 0.04); toast(game, 'Light Stopper', pickR(['One ticket. A pity ticket.', 'Just past it. The machine plays a sad trombone. One ticket.', 'So close. One ticket, and a lesson about hubris.']), 2400); }
  }, { r: 1.5 });
  // the dance pad
  const px = Math.min(1.6, x1 - 3.2), pz = z1 - 4.6;
  ik.boxC('metal', px, 0, pz, 1.7, 0.04, 1.7, { color: '#2b2d30' }); ik.box('metal', px - 0.85, 0, pz + 0.9, px + 0.85, 1.0, pz + 0.96, { color: '#2b2d30' });
  const pads = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]].map(([ax, az], k) => dmesh(ik, new THREE.BoxGeometry(0.46, 0.02, 0.46), NC[k], { glow: 0.5, at: [px + ax, 0.05, pz + az] }));
  const db = board(ik, px, 1.5, pz + 0.9, PI, 1.4, 0.8, (g, Wc, Hc) => { g.fillStyle = '#7dffa0'; g.font = `900 ${Hc * 0.24}px system-ui`; g.textAlign = 'center'; g.fillText('STEP UP', Wc / 2, Hc * 0.4); g.font = `700 ${Hc * 0.14}px system-ui`; g.fillText('press E on the beat', Wc / 2, Hc * 0.7); }, { bg: '#17171c', glow: 1.5, px: 128 });
  const ARW = ['▲', '▶', '▼', '◀'];
  ik.spot('dance', px, pz, 'Dance', (game, s, I) => {
    const k = Math.floor(Math.random() * 4); S.combo++; blip(game, [523, 659, 784, 988][k], 0.15, 'square', 0.06);
    A.add(0.35, q => pads[k].material.color.copy(G(NC[k], 0.5 + 3 * (1 - q))));
    db.redraw((g, Wc, Hc) => { g.fillStyle = '#17171c'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = NC[k]; g.font = `900 ${Hc * 0.5}px system-ui`; g.textAlign = 'center'; g.fillText(ARW[k], Wc / 2, Hc * 0.4); g.fillStyle = '#fff'; g.font = `800 ${Hc * 0.16}px system-ui`; g.fillText('COMBO ' + S.combo, Wc / 2, Hc * 0.82); });
    if (S.combo === 1) toast(game, 'Dance pad', 'The arrows light up under your feet. Keep pressing E: every eight steps pays out tickets.', 3600);
    if (S.combo % 8 === 0) { tix(game, 8); toast(game, `Combo ${S.combo}!`, pickR(['Feet of fury. A small crowd has formed. One of them is filming.', 'Perfect! Your calves will file a complaint tomorrow. Eight tickets.', 'The machine says "AMAZING". The machine has never said that to anyone.']), 3600); if (S.combo === 16) once(I, game, C.key + ':dance', 12, 'Dance floor hero'); }
  }, { r: 1.2 });
  // claw machine and the prize counter by the door
  claw(ik, x0 + 0.55, 1.9, 1, { color: '#b890ff', title: 'PLUSH PIT', key: C.key });
  const cx = x1 - 1.3;
  ik.counter(cx, 2.3, 2.6, PI / 2, { body: 'plastic', bodyColor: '#17171c', top: 'plastic', topColor: '#3bd1ff', h: 1.0 }); ik.boxC('glass', cx, 1.0, 2.9, 0.6, 0.4, 1.2, {});
  for (let k = 0; k < 8; k++) ik.geo('plastic', new THREE.SphereGeometry(0.06, 8, 6), cx + (r() - 0.5) * 0.3, 1.07, 2.4 + k * 0.13, { color: NC[k % 6] });
  for (let lv = 0; lv < 3; lv++) { ik.box('plastic', x1 - 0.4, 1.4 + lv * 0.45, 1.0, x1 - 0.05, 1.43 + lv * 0.45, 3.6, { color: '#2b2d30' }); for (let k = 0; k < 6; k++) ik.boxC('plastic', x1 - 0.22, 1.43 + lv * 0.45, 1.2 + k * 0.42, 0.2, 0.22 + (k % 2) * 0.1, 0.24, { color: NC[(k + lv) % 6] }); }
  staff(ik, cx + 0.65, 2.3, -PI / 2, 'Prize counter', ['Ten tickets gets you something from the bin. A hundred gets you the lava lamp. Nobody has ever won the lava lamp.', 'The Light Stopper pays fifty if you hit it dead centre. It is all timing.', 'PCs are by the hour. The record is fourteen hours. We made him go home.'], 5, 1);
  ik.spot('prize', cx - 1.0, 2.3, 'Trade in your tickets', (game, s, I) => {
    if (S.tix >= 100) { tix(game, -100); blip(game, 1319, 0.4); toast(game, 'THE LAVA LAMP', 'A hush falls. The clerk gets the step-ladder. The lava lamp nobody has ever won comes down from the top shelf, dusty and glorious. It is yours.', 7000); if (!once(I, game, C.key + ':lamp', 25, 'Won the lava lamp')) tip(game, 5, 'Top shelf'); }
    else if (S.tix >= 10) { tix(game, -10); blip(game, 784, 0.15); toast(game, 'Prize bin', pickR(['A plastic spider ring. You put it on immediately.', 'A finger trap. You are now stuck. Worth it.', 'A bouncy ball that leaves the building on the first bounce.', 'A sheet of temporary tattoos of a dolphin. Classy.', 'A tiny slinky. It tangles before you reach the door.']) + ` (${S.tix} tickets left.)`, 4400); once(I, game, C.key + ':prize', 6, 'Prize bin'); }
    else toast(game, 'Prize counter', `You have ${S.tix} tickets. Ten for the bin, a hundred for the lava lamp. Go and earn some: the Light Stopper and the dance pad both pay out.`, 4600);
  }, { r: 1.3 });
  neon(ik, 'INSERT COIN', 0, 3.3, 0.07, 0, '#ff3b8a', 3.0, 0.5, { glow: 3.4 });
  ik.light(0, 2.8, z1 - 2, { color: '#b890ff', k: 3, dist: 9 }); ik.light(px, 2.4, pz, { color: '#3bd1ff', k: 2.6, dist: 7 }); ik.light(0, 2.8, 3, { color: '#ff8ab8', k: 2.4, dist: 9 });
}

// ============================================================================================== hotels
function hotel(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  // front desk at the back, with a wall of key cubbies behind
  const dw = Math.min(4.4, W * 0.4), dx = x1 - 0.8 - dw / 2, dz = z1 - 2.6;
  ik.counter(dx, dz, dw, 0, { body: 'wood', bodyColor: C.wood, top: 'marble', h: 1.1, register: false });
  ik.box('wood', dx - dw / 2, 0.9, z1 - 0.3, dx + dw / 2, 2.5, z1 - 0.07, { color: C.wood });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { ik.box('matte', dx - dw / 2 + 0.2 + i * (dw - 0.4) / 9, 1.15 + j * 0.32, z1 - 0.34, dx - dw / 2 + 0.2 + (i + 0.85) * (dw - 0.4) / 9, 1.4 + j * 0.32, z1 - 0.3, { color: '#1c1410' }); if (r() < 0.6) ik.boxC('metal', dx - dw / 2 + 0.2 + (i + 0.42) * (dw - 0.4) / 9, 1.17 + j * 0.32, z1 - 0.36, 0.05, 0.1, 0.01, { color: '#c9a04a' }); }
  staff(ik, dx - 0.8, dz + 0.8, PI, 'Front desk', C.lines, 4, 1); staff(ik, dx + 0.9, dz + 0.8, PI, null, null, 4, 1);
  ik.cyl('metal', dx - 0.8, 1.1, dz - 0.12, 0.07, 0.08, 0.012, { color: '#2b2d30', seg: 14 });
  const bell = dmesh(ik, new THREE.SphereGeometry(0.06, 14, 8, 0, PI * 2, 0, PI / 2), '#d8dce0', { metal: 1, rough: 0.12, at: [dx - 0.8, 1.11, dz - 0.12] });
  let rings = 0;
  ik.spot('bell', dx - 0.8, dz - 0.95, 'Ring the desk bell', (game, s, I) => {
    rings++; blip(game, 1568, 0.7, 'sine', 0.12); blip(game, 3136, 0.5, 'sine', 0.05); A.add(0.25, q => bell.scale.set(1 + Math.sin(q * PI) * 0.2, 1 - Math.sin(q * PI) * 0.3, 1 + Math.sin(q * PI) * 0.2));
    toast(game, 'Ding!', rings % 5 === 0 ? 'Ding. Ding. Ding. Ding. DING. "I am standing right here," says the clerk.' : pickR(C.bell || ['"Checking in? Name? ...I have you down for a king room facing the car park. Our finest car park."', '"Late checkout is noon. Very late checkout is a conversation."', '"The wifi password is on the key sleeve. It does not work. Nothing I can do."', '"Parents\' weekend? We have been full since last year\'s parents\' weekend."']), 4600);
    once(I, game, C.key + ':bell', 6, 'Service, please');
  }, { r: 1.3 });
  // the lifts
  const ex = x0 + 2.2, ez = z1 - 0.07;
  ik.box('steel', ex - 1.05, 0, ez - 0.07, ex + 1.05, 2.45, ez, { color: '#8a8f94' }); ik.box('glow', ex - 0.82, 0.02, ez - 0.075, ex + 0.82, 2.2, ez - 0.07, { color: G('#ffd9a0', 0.9) });
  const doors = [-1, 1].map(s => dmesh(ik, new THREE.BoxGeometry(0.82, 2.2, 0.03), '#b9bdc2', { metal: 0.85, rough: 0.3, at: [ex + s * 0.41, 1.1, ez - 0.1] }));
  const ind = board(ik, ex, 2.62, ez - 0.02, PI, 0.6, 0.24, (g, Wc, Hc) => { g.fillStyle = '#ff9a3b'; g.font = `900 ${Hc * 0.7}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText('▼ 4', Wc / 2, Hc * 0.54); }, { bg: '#111', glow: 1.6, px: 96 });
  ik.boxC('glow', ex + 1.25, 1.1, ez - 0.02, 0.06, 0.06, 0.02, { color: G('#ffd27a', 2) });
  let lift = false;
  ik.spot('lift', ex, z1 - 1.4, 'Call the lift', (game, s, I) => {
    if (lift) return; lift = true; let last = -1; blip(game, 660, 0.1);
    A.add(2.4, k => { const f = 4 - Math.min(3, Math.floor(k * 4)); if (f !== last) { last = f; ind.redraw((g, Wc, Hc) => { g.fillStyle = '#111'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#ff9a3b'; g.font = `900 ${Hc * 0.7}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText((f > 1 ? '▼ ' : '● ') + f, Wc / 2, Hc * 0.54); }); } }, () => {
      blip(game, 1047, 0.4); const mv = (k) => doors.forEach((d, i) => { const s2 = i ? 1 : -1; d.scale.x = 1 - 0.9 * k; d.position.x = ex + s2 * (0.41 + 0.37 * k); });
      A.add(0.7, mv, () => { toast(game, 'The lift', pickR(C.lift || ['Ding. The doors open on a family of six in matching orange shirts, a luggage cart and a dog. "Going up?" There is no room. There will never be room.', 'Ding. It is empty and smells faintly of the pool. This hotel has no pool.', 'Ding. A man in a towel says "wrong floor" and the doors close again.', 'Ding. A wedding party pours out, shoes in hand. It is 2 p.m.']), 5600); once(I, game, C.key + ':lift', 6, 'Going up');
        setTimeout(() => A.add(0.7, k => mv(1 - k), () => { lift = false; ind.redraw((g, Wc, Hc) => { g.fillStyle = '#111'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#ff9a3b'; g.font = `900 ${Hc * 0.7}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText('▲ 4', Wc / 2, Hc * 0.54); }); }), 2600); });
    });
  }, { r: 1.5 });
  // the lounge: a fire, sofas, a rug
  const fz = 6.0, fx = x0 + 0.22;
  ik.box('brick', x0 + 0.02, 0, fz - 1.3, x0 + 0.45, 2.4, fz + 1.3, { color: C.stone || '#8a8782', collide: true }); ik.box('matte', x0 + 0.44, 0.15, fz - 0.7, x0 + 0.47, 1.0, fz + 0.7, { color: '#0e0c0a' }); ik.box('wood', x0 + 0.02, 1.25, fz - 1.45, x0 + 0.6, 1.33, fz + 1.45, { color: C.wood });
  for (const dzz of [-0.3, 0.1, 0.35]) ik.tube('wood', [x0 + 0.52, 0.22, fz - 0.5 + dzz], [x0 + 0.52, 0.22 + 0.06, fz + 0.5 + dzz * 0.5], 0.05, 6, { color: '#3b2416' });
  const flames = [0, 1, 2, 3].map(i => dmesh(ik, new THREE.ConeGeometry(0.12, 0.45, 6), '#ff8a1f', { glow: 2.6, at: [x0 + 0.52, 0.5, fz - 0.4 + i * 0.27] }));
  ik.onUpdate((dt, t) => flames.forEach((f, i) => { const s = 0.7 + 0.5 * Math.abs(Math.sin(t * (5 + i) + i * 2)); f.scale.set(1, s, 1); f.position.y = 0.28 + 0.225 * s; }));
  ik.box('fabric', x0 + 1.0, 0.004, fz - 1.6, x0 + 4.2, 0.014, fz + 1.6, { color: C.rug || '#7a1f2b' });
  ik.sofa(x0 + 3.6, fz, 2.2, -PI / 2, { color: C.sofa || '#3b4a5a' }); ik.sofa(x0 + 2.2, fz - 1.9, 1.7, 0, { color: C.sofa || '#3b4a5a' });
  ik.table(x0 + 2.2, fz, 1.0, 0.6, { h: 0.42, top: 'wood', topColor: C.wood });
  ik.npc(x0 + 3.55, fz + 0.4, { ry: -PI / 2, pose: 'read', name: 'Visiting parent', say: C.guest || ['We drove four hours for a twenty-minute lunch with our son. He brought laundry.', 'Is the Quad the one with the statue? We keep finding other quads.', 'Our daughter says she is "at the library". At 11 p.m. on a Saturday. We choose to believe her.'] });
  cycleSpot(ik, 'fire', x0 + 1.4, fz, 'Warm up by the fire', 'The lobby fire', ['It is a gas fire behind glass. It is still the best seat in Champaign in February.', 'Your glasses fog. Your shoes steam. You have not felt your ears since the Quad.', 'A laminated sign says "Please do not toast marshmallows". Somebody clearly tried.'], { key: C.key + ':fire', pts: 5, why: 'Thawed out' });
  // breakfast bar: the waffle iron
  const wx = x1 - 0.5, wz = 3.4;
  ik.box('wood', x1 - 0.85, 0, wz - 1.6, x1 - 0.05, 0.92, wz + 1.6, { color: C.wood, collide: true }); ik.box('marble', x1 - 0.88, 0.92, wz - 1.6, x1 - 0.05, 0.96, wz + 1.6, {});
  ik.cyl('metal', wx, 0.96, wz, 0.2, 0.2, 0.06, { color: '#2b2d30', seg: 18 });
  const lid = new THREE.Group(); lid.position.set(wx + 0.2, 1.03, wz); ik.root.add(lid); dmesh(ik, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18), '#2b2d30', { parent: lid, metal: 0.6, at: [-0.2, 0.025, 0] });
  const waf = dmesh(ik, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 18), '#e0a84a', { at: [wx, 1.035, wz] }); waf.visible = false;
  for (let k = 0; k < 3; k++) { ik.cyl('glass', wx + 0.05, 1.2, wz - 1.3 + k * 0.3, 0.1, 0.1, 0.45, { seg: 12 }); ik.cyl('matte', wx + 0.05, 1.21, wz - 1.3 + k * 0.3, 0.09, 0.09, 0.3, { color: ['#e0a84a', '#c8553d', '#f2d77a'][k], seg: 10 }); ik.cyl('metal', wx + 0.05, 0.96, wz - 1.3 + k * 0.3, 0.05, 0.08, 0.24, { color: '#2b2d30', seg: 10 }); }
  for (let k = 0; k < 2; k++) { ik.cyl('glass', wx, 0.96, wz + 0.8 + k * 0.35, 0.11, 0.11, 0.4, { seg: 12 }); ik.cyl('matte', wx, 0.97, wz + 0.8 + k * 0.35, 0.1, 0.1, 0.3, { color: ['#f6a83b', '#c8102e'][k], seg: 10 }); }
  const wg = gauge(ik, x1 - 0.06, 1.75, wz, -PI / 2, 1.3, { zone: [0.5, 0.66], speed: 0.95, zoneC: '#e0a84a', barC: '#3a2a1a' });
  pic(ik, x1 - 0.05, 2.0, wz, -PI / 2, 1.5, 0.22, { frame: 0, bg: C.wood, fg: '#fff', str: 'MAKE YOUR OWN WAFFLE  ·  flip at golden', size: 0.5 });
  ik.spot('waffle', x1 - 1.6, wz, 'Make a waffle', (game, s, I) => {
    const res = wg.stop(); waf.visible = true; waf.material.color.set(res.hit ? '#e0a84a' : res.p < 0.5 ? '#f2e2b0' : '#3a2416');
    A.add(0.9, k => { lid.rotation.z = -Math.sin(k * PI) * 1.3; });
    if (res.hit) { blip(game, 880, 0.2); toast(game, 'Waffle station', 'Golden. Crisp. And the iron is shaped like the state of Illinois: you eat Chicago first, as is tradition.', 5200); if (!once(I, game, C.key + ':waffle', 12, 'Illinois-shaped waffle')) tip(game, 2, 'Waffle'); }
    else toast(game, 'Waffle station', res.p < 0.5 ? 'Pale and floppy. Southern Illinois falls off. The timer beeps at you with disappointment.' : 'Smoke. A dad in a quarter-zip says "ooh, bit long" as he walks past. Try again.', 4600);
  }, { r: 1.3 });
  for (let k = 0; k < 2; k++) { const tx = x1 - 2.6, tz2 = 2.2 + k * 2.0; ik.roundTable(tx, tz2, 0.4, { top: 'wood', topColor: C.wood }); ik.chair(tx, tz2 - 0.62, 0, { color: '#3b4a5a' }); ik.chair(tx, tz2 + 0.62, PI, { color: '#3b4a5a' }); if (k) ik.npc(tx, tz2 - 0.62, { ry: 0, pose: 'sit' }); }
  // luggage cart by the door
  const lx = x0 + 1.4, lzz = 1.6;
  ik.boxC('fabric', lx, 0.16, lzz, 0.7, 0.05, 1.2, { color: '#7a1f2b' }); for (const [a, b] of [[-0.32, -0.55], [0.32, -0.55], [0.32, 0.55], [-0.32, 0.55]]) { ik.tube('chrome', [lx + a, 0.1, lzz + b], [lx + a, 1.7, lzz + b], 0.016, 6, { color: '#c9a04a' }); ik.geo('matte', new THREE.SphereGeometry(0.05, 8, 6), lx + a, 0.05, lzz + b, { color: '#111' }); }
  for (const a of [-0.32, 0.32]) ik.tube('chrome', [lx + a, 1.7, lzz - 0.55], [lx + a, 1.7, lzz + 0.55], 0.016, 6, { color: '#c9a04a' }); ik.tube('chrome', [lx - 0.32, 1.7, lzz], [lx + 0.32, 1.7, lzz], 0.016, 6, { color: '#c9a04a' });
  ik.boxC('leather', lx, 0.21, lzz - 0.2, 0.5, 0.36, 0.7, { color: '#3b2416' }); ik.boxC('fabric', lx, 0.57, lzz - 0.2, 0.44, 0.24, 0.6, { color: '#13294b' }); ik.boxC('fabric', lx, 0.21, lzz + 0.38, 0.4, 0.5, 0.26, { color: '#ff5f05' }); ik.solidBox(lx - 0.4, lzz - 0.65, lx + 0.4, lzz + 0.65, 0, 1.7);
  ik.plant(x1 - 0.5, 6.4, { s: 1.4 }); ik.plant(x0 + 0.5, 2.6, { s: 1.3 });
  ik.light(dx, 2.8, dz - 0.6, { color: '#ffe2bd', k: 3.4, dist: 9 }); ik.light(x0 + 2, 2.4, fz, { color: '#ffb070', k: 3, dist: 8 }); ik.light(x1 - 2, 2.8, 3.2, { color: '#fff1dc', k: 2.8, dist: 8 });
}

// ============================================================================================== ice cream and custard
const FLAV_C = ['#fdf3d8', '#5a3320', '#f29bb0', '#a8e0c0', '#e8cfa0', '#8a6a5a', '#b8d68a', '#ffb347', '#f2a0d0', '#d9a86a', '#7a5230', '#d8d2c8', '#fff0a8', '#c98a45', '#fff36b', '#7a1f3a'];
function scoops(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), F = C.flavs;
  const cz = Math.min(z1 - 2.7, 7.6), cw = Math.min(W - 1.3, 4.6);
  ik.box('plastic', -cw / 2, 0, cz - 0.42, cw / 2, 0.85, cz + 0.42, { color: C.cab, collide: [0, 1.4] });
  ik.box('glass', -cw / 2, 0.85, cz - 0.42, cw / 2, 1.3, cz - 0.39, {}); ik.box('glass', -cw / 2, 1.3, cz - 0.42, cw / 2, 1.32, cz + 0.05, {}); ik.box('steel', -cw / 2, 0.85, cz + 0.2, cw / 2, 1.0, cz + 0.42, { color: '#c8ccd0' });
  const nT = Math.floor((cw - 0.1) / 0.3); for (let i = 0; i < nT; i++) for (let j = 0; j < 2; j++) { const x = -cw / 2 + 0.2 + i * 0.3, z = cz - 0.2 + j * 0.3; ik.cyl('steel', x, 0.86, z, 0.13, 0.13, 0.06, { color: '#c8ccd0', seg: 12 }); ik.geo('matte', new THREE.SphereGeometry(0.115, 10, 6, 0, PI * 2, 0, PI / 2), x, 0.9, z, { color: FLAV_C[(i * 2 + j) % FLAV_C.length], scale: [1, 0.45, 1] }); }
  ik.box('plastic', -cw / 2, 0, z1 - 0.7, cw / 2, 0.92, z1 - 0.1, { color: C.cab, collide: true });
  for (let k = 0; k < 5; k++) ik.geo('matte', new THREE.ConeGeometry(0.05, 0.3, 10), -cw / 2 + 0.3 + k * 0.03, 1.07 + k * 0.03, z1 - 0.4, { color: '#d9a86a', rx: PI });
  for (let k = 0; k < 6; k++) { ik.cyl('glass', -0.4 + k * 0.22, 0.92, z1 - 0.4, 0.07, 0.07, 0.16, { seg: 10 }); ik.cyl('matte', -0.4 + k * 0.22, 0.925, z1 - 0.4, 0.06, 0.06, 0.11, { color: ['#c8102e', '#5a3320', '#f2c12e', '#f4f1ea', '#2e9e5b', '#f29bb0'][k], seg: 8 }); }
  ik.menuBoard(0, H - 1.1, z1 - 0.09, Math.min(cw, 3.6), 1.1, C.menuT, C.menu, PI, { accent: C.accent, bg: C.menuBg || '#2b1a22' });
  staff(ik, -cw / 4, cz + 0.95, PI, C.who || 'Scooper', C.lines, C.apron ?? 5, 1);
  // samples: collect every flavour
  const tried = new Set(); let fi = 0;
  const pb = board(ik, x1 - 0.04, 1.9, cz - 1.2, -PI / 2, 1.5, 0.6, (g, Wc, Hc) => { g.fillStyle = '#fff'; g.font = `800 ${Hc * 0.26}px system-ui`; g.textAlign = 'center'; g.fillText('FLAVOURS TRIED', Wc / 2, Hc * 0.3); g.font = `900 ${Hc * 0.4}px system-ui`; g.fillText(`0 / ${F.length}`, Wc / 2, Hc * 0.7); }, { bg: C.accent, px: 128 });
  ik.spot('sample', -cw / 4, cz - 1.0, 'Try a sample', (game, s, I) => {
    const f = F[fi % F.length]; fi++; tried.add(f); blip(game, 700 + (fi % 5) * 60, 0.08);
    pb.redraw((g, Wc, Hc) => { g.fillStyle = C.accent; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#fff'; g.font = `800 ${Hc * 0.26}px system-ui`; g.textAlign = 'center'; g.fillText('FLAVOURS TRIED', Wc / 2, Hc * 0.3); g.font = `900 ${Hc * 0.4}px system-ui`; g.fillText(`${tried.size} / ${F.length}`, Wc / 2, Hc * 0.7); });
    if (tried.size === F.length) { toast(game, `All ${F.length} flavours!`, 'The scooper slow-claps with a tiny spoon in each hand. "Nobody does all of them," they whisper. "Nobody."', 6000); if (!once(I, game, C.key + ':all', 25, `All ${F.length} flavours`)) tip(game, 3, 'Sampler'); tried.clear(); }
    else toast(game, `Sample ${tried.size} of ${F.length}`, `${f}, on a tiny ${C.spoon || 'pink'} spoon. ${pickR(['"Still deciding," you say. That is spoon number ' + tried.size + '.', 'Good. But you should try one more, to be sure.', 'The scooper\'s smile is getting thinner.', 'It is a spoonful. It is gone. You need more data.'])}`, 3800);
    once(I, game, C.key + ':sample', 5, 'Free sample');
  }, { r: 1.3 });
  // stack a cone
  const kx = cw / 4 + 0.3, cone = new THREE.Group(); cone.position.set(kx, 1.34, cz - 0.2); ik.root.add(cone);
  dmesh(ik, new THREE.ConeGeometry(0.075, 0.26, 12), '#d9a86a', { parent: cone, at: [0, 0.13, 0] }).rotation.x = PI;
  const balls = [0, 1, 2, 3, 4].map(i => { const b = dmesh(ik, new THREE.SphereGeometry(0.085, 12, 8), '#f29bb0', { parent: cone, at: [0, 0.3 + i * 0.12, 0] }); b.visible = false; return b; });
  const cg = gauge(ik, kx, 2.2, cz - 0.43, PI, 1.3, { zone: [0.38, 0.62], speed: 1.2, zoneC: C.accent });
  ik.tube('metal', [kx - 0.6, 2.2, cz - 0.4], [kx - 0.6, H, cz - 0.4], 0.006, 4, { color: '#888' }); ik.tube('metal', [kx + 0.6, 2.2, cz - 0.4], [kx + 0.6, H, cz - 0.4], 0.006, 4, { color: '#888' });
  let nb = 0;
  ik.spot('stack', kx, cz - 1.0, 'Stack a scoop', (game, s, I) => {
    const res = cg.stop(); cg.speed = 1.2 + nb * 0.28;
    if (res.hit) { balls[nb].visible = true; balls[nb].material.color.set(FLAV_C[Math.floor(Math.random() * FLAV_C.length)]); const b = balls[nb]; A.add(0.3, k => b.scale.setScalar(0.4 + 0.6 * k + 0.3 * Math.sin(k * PI))); nb++; blip(game, 500 + nb * 120, 0.12);
      if (nb >= 5) { toast(game, 'FIVE SCOOPS', 'A tower. A monument. It leans like a certain building in Pisa. You have about forty seconds before physics notices.', 5600); if (!once(I, game, C.key + ':five', 18, 'Five-scoop tower')) tip(game, 3, 'Tower'); setTimeout(() => { balls.forEach(q => { q.visible = false; }); nb = 0; cg.speed = 1.2; }, 4000); }
      else toast(game, `${nb} scoop${nb > 1 ? 's' : ''}`, nb === 1 ? 'One scoop, dead centre. Go again: it gets faster.' : 'It holds! Go again.', 2200); }
    else { blip(game, 140, 0.3, 'sawtooth', 0.06); toast(game, 'Splat', nb ? `Off-centre. All ${nb} scoops slide off in slow motion. A child nearby gasps.` : 'It rolls off the cone and across the counter. The scooper watches it go.', 3800); balls.forEach(q => { q.visible = false; }); nb = 0; cg.speed = 1.2; }
  }, { r: 1.3 });
  // little tables, the cake freezer
  for (let z = 2.4; z < cz - 2.6; z += 1.9) { const x = x0 + 0.85; ik.roundTable(x, z, 0.34, { top: 'plastic', topColor: '#f4f1ea', leg: 'metal', legColor: C.accent }); ik.chair(x, z - 0.55, 0, { color: C.accent }); ik.chair(x, z + 0.55, PI, { color: C.accent }); if (r() < 0.7) { ik.npc(x, z - 0.55, { ry: 0, pose: 'sit' }); ik.geo('matte', new THREE.ConeGeometry(0.035, 0.12, 8), x + 0.1, 0.8, z - 0.1, { color: '#d9a86a', rx: PI }); ik.geo('matte', new THREE.SphereGeometry(0.045, 8, 6), x + 0.1, 0.89, z - 0.1, { color: FLAV_C[Math.floor(r() * 16)] }); } }
  if (W > 5.6) for (let k = 0; k < 2; k++) ik.fridge(x1 - 0.4, 2.6 + k * 0.82, 0.8, -PI / 2);
  ik.npc(cw / 4 + 0.3 + 0.9, cz - 1.5, { ry: 0, pose: 'stand', name: 'Indecisive customer', say: C.customer || ['I have narrowed it down to nine.', 'I always get the same thing. I am just looking. I will get the same thing.'] });
  if (C.neonT) neon(ik, C.neonT, x0 + 0.04, 2.5, Math.min(cz - 2, 4.6), PI / 2, C.neon || C.accent, C.neonW || 2.4, 0.42, { glow: 3, font: C.neonF });
  ik.light(0, 2.6, cz - 0.6, { color: '#fff1dc', k: 3, dist: 8 });
}

// ============================================================================================== supermarkets
const PRODUCE = [['#d9412b', '#7fb03a'], ['#f2c12e', '#f08a2a'], ['#7a3fa0', '#3c8d3a'], ['#e8d27a', '#c0392b'], ['#5aa64a', '#f4e3a8']];
function market(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik);
  aisles(ik, T, 5.6, z1 - 3.8, { names: C.aisles, accent: C.accent, left: 2.6, right: 1.4, kinds: C.kinds, margin: 4.2 });
  for (let z = 4.4, k = 0; z < z1 - 3.6; z += 1.8, k++) {
    ik.box('wood', x0 + 0.1, 0, z, x0 + 1.25, 0.68, z + 1.65, { color: '#8a6440', collide: [0, 1.2] }); const [c1, c2] = PRODUCE[k % PRODUCE.length];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) ik.geo('matte', new THREE.SphereGeometry(0.078, 7, 5), x0 + 0.24 + i * 0.21, 0.74 + (4 - i) * 0.03, z + 0.12 + j * 0.2, { color: j < 4 ? c1 : c2 });
    pic(ik, x0 + 0.03, 1.5, z + 0.82, PI / 2, 1.3, 0.3, { frame: 0, bg: '#2f5d3a', fg: '#fff', str: (C.produce || ['APPLES  1.49/lb', 'CITRUS  0.89 ea', 'EGGPLANT  1.99/lb', 'POTATOES  3.99 bag', 'LIMES  5 for 2'])[k % 5], size: 0.5 });
  }
  hang(ik, 'FRESH PRODUCE', x0 + 1.6, H - 0.9, 5.2, PI, 1.8, 0.32, '#2f5d3a', '#fff', H);
  // samples
  ik.roundTable(x0 + 2.3, 3.0, 0.4, { h: 0.95, top: 'plastic', topColor: C.accent }); for (let i = 0; i < 7; i++) { const a = i * 0.9; ik.cyl('plastic', x0 + 2.3 + Math.cos(a) * 0.22, 0.95, 3.0 + Math.sin(a) * 0.22, 0.03, 0.025, 0.04, { color: '#f4f1ea', seg: 8 }); }
  staff(ik, x0 + 2.3, 3.75, PI, 'Sample lady', C.sampleSay || ['Try one, honey. Try two. I do not count.', 'You have been past four times. I am proud of you.'], 3, 1);
  cycleSpot(ik, 'sample', x0 + 2.3, 2.2, 'Take a free sample', 'Free sample', C.samples, { key: C.key + ':sample', after: 2, pts: 6, why: 'Lunch, technically' });
  C.special(ik, T, C, A);
  // checkouts by the door: a staffed lane and the self-checkout
  const lx = x1 - 3.4;
  ik.counter(lx, 2.6, 2.6, PI / 2, { body: 'plastic', bodyColor: '#e9ecee', top: 'plastic', topColor: '#2b2d30', h: 0.95 }); staff(ik, lx + 0.65, 2.6, -PI / 2, 'Cashier', C.cashier, 3, 1);
  hang(ik, 'LANE 1', lx, 2.5, 2.6, PI, 0.8, 0.24, C.accent, '#fff', H);
  const kx = x1 - 0.5, kz = 2.4;
  ik.boxC('plastic', kx, 0, kz, 0.7, 0.95, 1.4, { color: '#e9ecee', collide: [0, 1.7] }); ik.boxC('plastic', kx + 0.1, 0.95, kz - 0.2, 0.25, 0.5, 0.5, { color: '#2b2c30' }); ik.screen('web', kx - 0.03, 1.22, kz - 0.2, 0.42, 0.3, { ry: -PI / 2, title: 'Scan your first item' });
  ik.boxC('glow', kx - 0.1, 0.955, kz + 0.35, 0.3, 0.004, 0.3, { color: G('#ff3b3b', 1.4) });
  const sg = gauge(ik, x1 - 0.06, 1.85, kz, -PI / 2, 1.2, { zone: [0.36, 0.64], speed: 1.35, zoneC: '#3bd16f' });
  hang(ik, 'SELF CHECKOUT', kx - 0.4, 2.5, kz, PI, 1.2, 0.24, C.accent, '#fff', H);
  let streak = 0;
  ik.spot('scan', kx - 1.0, kz, 'Scan your groceries', (game, s, I) => {
    const res = sg.stop();
    if (res.hit) { streak++; blip(game, 1319, 0.08, 'square', 0.05); if (streak >= 4) { streak = 0; toast(game, 'Self checkout', 'Beep. Beep. Beep. Beep. Four items, no errors, no attendant. People in the queue behind you nod. You are a legend of lane 2.', 5200); if (!once(I, game, C.key + ':scan', 15, 'Flawless self-checkout')) tip(game, 2, 'Beep'); } else toast(game, 'Beep.', pickR(C.items || ['Instant noodles, 12-pack.', 'One (1) lime.', 'Frozen pizza, family size, for one.', 'Energy drinks. Plural.', 'A vegetable, for balance.']) + ` (${streak} of 4)`, 2000); }
    else { streak = 0; blip(game, 180, 0.3, 'square', 0.06); toast(game, 'Self checkout', pickR(['"Unexpected item in the bagging area." You have not bagged anything. You have not even exhaled.', '"Please wait. Help is on the way." Help is restocking yoghurt. Help has not looked up.', '"Item not recognised." It is a banana. It is the most recognisable item there is.']), 4400); }
  }, { r: 1.3 });
  ik.npc(lx - 0.9, 3.4, { ry: PI / 2, pose: 'stand', name: 'Shopper', say: C.shopper || ['I came for milk. I have a full cart and no milk.', 'Sunday night, the whole campus is in here. It is a reunion with shopping baskets.'] });
  ik.light(0, H - 0.8, 3, { color: '#f3f6ff', k: 3, dist: 10 });
}
const MKT = {
  // live fish tanks along the back wall
  tank(ik, T, C, A) {
    const { z1, W, H } = T, tw = Math.min(W - 4, 6), tz = z1 - 0.55;
    ik.box('steel', -tw / 2, 0, tz - 0.4, tw / 2, 0.8, tz + 0.45, { color: '#8a8f94', collide: [0, 2] }); ik.box('glow', -tw / 2 + 0.05, 0.8, tz + 0.38, tw / 2 - 0.05, 1.9, tz + 0.42, { color: G('#3b9ad1', 1.1) }); ik.box('glass', -tw / 2, 0.8, tz - 0.4, tw / 2, 1.9, tz - 0.36, {}); ik.box('steel', -tw / 2, 1.9, tz - 0.4, tw / 2, 2.0, tz + 0.45, { color: '#8a8f94' });
    const fish = []; for (let i = 0; i < 7; i++) { const f = dmesh(ik, new THREE.SphereGeometry(0.11, 10, 6), ['#c8ccd0', '#e8873a', '#8a8f94', '#f4f1ea', '#d9412b'][i % 5], { rough: 0.3 }); f.scale.set(1.8, 0.7, 0.45); const tl = dmesh(ik, new THREE.ConeGeometry(0.07, 0.12, 4), f.material.color.getHex(), { parent: f, at: [-0.13, 0, 0] }); tl.rotation.z = -PI / 2; fish.push({ f, ph: i * 1.7, y: 1.0 + (i % 4) * 0.2, sp: 0.35 + (i % 3) * 0.15 }); }
    ik.onUpdate((dt, t) => { for (const q of fish) { const a = t * q.sp + q.ph, x = Math.sin(a) * (tw / 2 - 0.4); q.f.position.set(x, q.y + Math.sin(t * 1.3 + q.ph) * 0.06, tz + Math.sin(q.ph) * 0.2); q.f.scale.x = Math.cos(a) >= 0 ? 1.8 : -1.8; } });
    ik.text('LIVE SEAFOOD', 0, H - 0.65, z1 - 0.1, { w: Math.min(tw, 4), h: 0.5, ry: PI, bg: C.accent, fg: '#fff', weight: 900 });
    cycleSpot(ik, 'tank', 0, tz - 1.3, 'Look in the fish tank', 'Live seafood', ['A tilapia swims up and stares. You stare back. Neither of you has anywhere to be.', 'The lobsters have rubber bands on. One has somehow got its band off. The others look impressed.', 'A crab is standing on another crab to see out. Teamwork.', 'One fish is swimming upside-down, by choice. "He is fine," says the fishmonger. "He is just like that."'], { key: C.key + ':tank', after: 2, pts: 6, why: 'Fish watcher' });
  },
  // a bakery case with the doughnuts
  bakery(ik, T, C, A) {
    const { z1, W, H, r } = T, bw = Math.min(W - 4, 6), bz = z1 - 1.4;
    ik.box('wood', -bw / 2, 0, bz - 0.35, bw / 2, 0.9, bz + 0.35, { color: '#c9a36d', collide: [0, 1.5] }); ik.box('glass', -bw / 2, 0.9, bz - 0.35, bw / 2, 1.4, bz + 0.3, {});
    for (let x = -bw / 2 + 0.2; x < bw / 2 - 0.1; x += 0.2) for (const dz of [-0.15, 0.1]) { ik.geo('matte', new THREE.TorusGeometry(0.05, 0.03, 6, 12), x, 0.94, bz + dz, { rx: PI / 2, color: ['#d9a05c', '#5a3320', '#f29bb0', '#f4f1ea', '#c98a45'][Math.floor(r() * 5)] }); }
    for (let x = -bw / 2 + 1; x < bw / 2; x += 1.95) ik.shelf(x, z1 - 0.3, 1.9, PI, { kind: 'boxes', h: 2.0, levels: 5, frame: '#c9a36d', d: 0.4 });
    ik.text('BAKERY  ·  DELI', 0, H - 0.65, z1 - 0.1, { w: Math.min(bw, 4.4), h: 0.5, ry: PI, bg: C.accent, fg: '#fff', weight: 900 });
    staff(ik, 0.8, bz + 0.75, PI, 'Baker', ['Doughnuts come out at six. By nine the good ones are gone. Students learn this by junior year.', 'Sheet cakes for any occasion. We did one last week that said "Sorry about the group project".'], 5, 1);
    cycleSpot(ik, 'donut', -0.6, bz - 1.0, 'Pick a doughnut', 'Bakery case', ['A glazed ring, still warm. It weighs nothing. It is gone in two bites.', 'An orange-and-blue sprinkle doughnut. Game-day special. The sprinkles get everywhere.', 'A long john the length of your forearm, filled with custard. A commitment.', 'The last apple fritter. A stranger was reaching for it. You were faster. You will not make eye contact.'], { key: C.key + ':donut', after: 2, pts: 6, why: 'Doughnut run' });
  },
};

// ============================================================================================== smoke shops (glass cases and incense)
function smoke(ik, T, C) {
  const { x0, x1, z1, W, H, r } = T, A = anim(ik), zc = Math.min(z1 - 2.2, 7);
  // glass cases down one side, the counter
  for (let z = 2.2; z < zc - 0.4; z += 1.5) { ik.box('wood', x1 - 0.75, 0, z, x1 - 0.1, 0.5, z + 1.4, { color: '#2b1a10', collide: [0, 1.2] }); ik.box('glass', x1 - 0.75, 0.5, z, x1 - 0.1, 1.05, z + 1.4, {}); ik.box('glow', x1 - 0.73, 0.5, z + 0.02, x1 - 0.12, 0.52, z + 1.38, { color: G('#b890ff', 0.9) }); for (let i = 0; i < 6; i++) { const c = ['#3bd1ff', '#ff3b8a', '#7dffa0', '#ffd23f', '#b890ff', '#ff5f05'][i]; ik.cyl('glass', x1 - 0.42, 0.52, z + 0.15 + i * 0.22, 0.03, 0.05, 0.2 + (i % 3) * 0.08, { seg: 8 }); ik.geo('plastic', new THREE.SphereGeometry(0.04, 8, 6), x1 - 0.42, 0.56, z + 0.15 + i * 0.22, { color: c }); } }
  staff(ik, x1 - 0.42, zc + 0.3, -PI / 2, C.who || 'Shopkeeper', C.lines, 1, 1);
  // tapestries and a shelf of candles and incense boxes on the other wall
  for (let k = 0; k < 2; k++) { const z = 3.0 + k * 2.6; if (z > z1 - 2) break; pic(ik, x0 + 0.03, 1.85, z, PI / 2, 1.8, 1.5, { frame: 0, bg: ['#3a1a5a', '#0f3a4a'][k], px: 256, draw: (g, Wc, Hc) => { const cx = Wc / 2, cy = Hc / 2; for (let ring = 7; ring > 0; ring--) { g.fillStyle = ['#ff3b8a', '#ffd23f', '#3bd1ff', '#7dffa0', '#ff5f05', '#b890ff', '#f4f1ea'][(ring + k) % 7]; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * PI * 2, rr = Hc * 0.065 * ring * (1 + 0.14 * Math.cos(a * (6 + ring % 3 * 2))); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); } } }); }
  ik.shelf(x0 + 0.22, Math.min(z1 - 1.6, 8.3), 1.9, PI / 2, { kind: 'boxes', h: 1.9, levels: 5, frame: '#2b1a10', d: 0.36 });
  // lava lamps on a table
  const lx = x0 + 0.6, lz = Math.min(z1 - 3.4, 5.4) + 0.0;
  ik.table(lx, lz - 0.9 + 0.9, 0.7, 1.4, { h: 0.8, top: 'wood', topColor: '#2b1a10' });
  const blobs = [];
  for (let k = 0; k < 3; k++) { const z = lz - 0.45 + k * 0.45, c = ['#ff3b8a', '#7dffa0', '#ffd23f'][k]; ik.cyl('metal', lx, 0.8, z, 0.07, 0.09, 0.12, { color: '#c8ccd0', seg: 12 }); ik.cyl('glass', lx, 0.92, z, 0.045, 0.085, 0.42, { seg: 12 }); ik.cyl('metal', lx, 1.34, z, 0.03, 0.045, 0.08, { color: '#c8ccd0', seg: 12 }); ik.cyl('glow', lx, 0.92, z, 0.02, 0.06, 0.4, { color: G(c, 0.45), seg: 8 }); for (let b = 0; b < 3; b++) blobs.push({ m: dmesh(ik, new THREE.SphereGeometry(0.03, 8, 6), c, { glow: 2 }), x: lx, z, ph: k * 2 + b * 2.1, sp: 0.35 + b * 0.12 }); }
  ik.onUpdate((dt, t) => { for (const q of blobs) { const u = 0.5 + 0.5 * Math.sin(t * q.sp + q.ph); q.m.position.set(q.x, 0.97 + u * 0.3, q.z); q.m.scale.set(1, 1 + 0.6 * Math.abs(Math.cos(t * q.sp + q.ph)), 1); } });
  cycleSpot(ik, 'lava', lx + 0.9, lz, 'Stare into the lava lamp', 'Lava lamp', ['A blob rises. A blob falls. You think about your major. A blob rises.', 'Two blobs merge. You feel happy for them.', 'You have been here six minutes. The shopkeeper says that is about average.', 'One small blob is stuck at the top. It will come down when it is ready. So will you.'], { key: C.key + ':lava', after: 2, pts: 6, why: 'Deep thoughts' });
  // the incense burner
  const ix = 0.2, iz = Math.min(z1 - 1.4, zc + 2.4);
  ik.cyl('wood', ix, 0, iz, 0.28, 0.32, 0.85, { color: '#2b1a10', seg: 10, collide: true }); ik.cyl('metal', ix, 0.85, iz, 0.14, 0.1, 0.05, { color: '#c9a04a', seg: 14 }); ik.tube('matte', [ix, 0.9, iz], [ix + 0.05, 1.18, iz], 0.004, 4, { color: '#5a3320' });
  const ember = dmesh(ik, new THREE.SphereGeometry(0.012, 6, 4), '#ff5f05', { glow: 4, at: [ix + 0.05, 1.18, iz] }); ember.visible = false;
  const puffs = [0, 1, 2, 3, 4, 5].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8e4f0, transparent: true, opacity: 0, depthWrite: false })); ik.root.add(m); return m; });
  const S = { lit: 0 };
  ik.onUpdate((dt, t) => { S.lit = Math.max(0, S.lit - dt); ember.visible = S.lit > 0; puffs.forEach((m, i) => { const u = ((t * 0.35 + i / 6) % 1); m.position.set(ix + 0.05 + Math.sin(u * 7 + i) * 0.1 * u, 1.2 + u * 1.3, iz + Math.cos(u * 5 + i) * 0.08 * u); m.scale.setScalar(0.5 + u * 2); m.material.opacity = S.lit > 0 ? 0.28 * (1 - u) * Math.min(1, S.lit) : 0; }); });
  ik.spot('incense', ix, iz - 0.9, 'Light a stick of incense', (game, s, I) => { S.lit = 25; blip(game, 300, 0.2, 'sine', 0.04); toast(game, 'Incense', `${pickR(['Sandalwood', 'Nag champa', 'Dragon\'s blood (no dragons involved)', '"Midnight Rain"', '"Library Basement" (limited edition)', 'Patchouli, the smell of every dorm room on the third floor'])}. A thin grey ribbon curls up to the ceiling. The whole shop exhales.`, 4800); once(I, game, C.key + ':incense', 8, 'Good vibes'); }, { r: 1.3 });
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.09) ik.tube('plastic', [x, H - 0.05, z1 - 0.5], [x, H - 1.9 - (Math.sin(x * 9) * 0.2), z1 - 0.5], 0.008, 4, { color: ['#ff3b8a', '#ffd23f', '#3bd1ff', '#7dffa0'][Math.floor((x - x0) * 11) % 4] });
  ik.npc(x0 + 1.5, 3.2, { ry: -PI / 2, pose: 'stand', name: 'Browser', say: ['I only came in for a lighter for my candle. It is a very nice candle.', 'That tapestry is going over my lofted bed. The RA can deal with it.'] });
  neon(ik, C.neonT || 'OPEN LATE', 0, 2.9, 0.07, 0, C.neon || '#7dffa0', 2.4, 0.42, { glow: 3.2 });
  ik.light(0, 2.4, zc - 2, { color: '#d8b8ff', k: 2.8, dist: 8 });
}

// ============================================================================================== the list
const slug = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16);
const BANK_SPEC = (c) => ({ H: 4.0, floor: 'marble', wallC: '#ece8de', accent: c, ceil: 'drop', feat: 'plaster', featC: '#dcd6c8', wainscot: { m: 'wood', c: '#5a4a3a', h: 1.1 }, prints: false, lights: 'panel', lightK: 2.2,
  sign: { bg: c, fg: '#ffffff' }, ambient: { sky: '#fbf6ea', ground: '#6a665e', k: 0.46, env: 0.42 }, keyK: 0.28 });
const BANK_LINES = ['Next, please. Deposit or withdrawal? ...A withdrawal of four dollars. Certainly.', 'Do you want that in ones? Laundry day, got it.', 'The vault? It is just a big door, honey. Nothing back there but paperwork. Do not go back there.'];
const MKT_SPEC = (c) => ({ H: 4.4, floor: 'tile', floorColor: '#b4b1a9', wallC: '#f4f2ec', accent: c, ceil: 'drop', feat: 'plaster', featC: '#f4f2ec', wainscot: false, prints: false, lights: 'panel', lightK: 2.4, sign: false,
  ambient: { sky: '#f6f9ff', ground: '#8a8a86', k: 0.5, env: 0.46 }, keyK: 0.36 });
const SB_GEN = (n) => `${pickR(SIZES)} ${pickR(['iced brown-sugar oat shaken espresso', 'caramel macchiato, upside down', 'pumpkin cold brew (it is always the season)', 'pink drink', 'flat white', 'matcha latte with strawberry cold foam', 'black coffee, "just black, please"'])}, ${pickR(['three pumps of vanilla', 'light ice', 'extra shot for the midterm', 'no whip', 'half-caf', 'extra hot', 'two pumps, not three, the app says three'])}, ${pickR(['oat milk', 'almond milk', 'whole milk, living dangerously', 'with a cake pop you did not plan on'])}. The cup says ${pickR(CUPNAMES)}.`;
export const SPECS = [
  [/^starbucks/, () => ({ H: 3.6, floor: 'oak', floorColor: '#6b4a33', wallC: '#efe9df', accent: '#1e3932', ceil: 'open', ceilC: '#2a2a28', feat: 'wood', featC: '#3b2a1e', wainscot: false, prints: false, lights: 'pendant', shade: '#1e3932', lightK: 3.0,
    sign: { bg: '#1e3932', fg: '#ffffff' }, ambient: { sky: '#fff1dc', ground: '#4f463c', k: 0.45, env: 0.42 }, keyK: 0.28,
    trade: (ik, T) => coffee(ik, T, { key: 'sbux', act: 'outlet', body: '#2b2019', topC: '#e9e4d8', shade: '#1e3932', apron: 3, cupC: '#f4f1ea', lidC: '#f4f1ea', tableC: '#7a5a3c', chairC: '#3b2a1e', sofaC: '#4a3a2c', neon: '#7ed39a', menuBg: '#1e3932', menuT: 'ESPRESSO & MORE',
      menu: [['Caffe latte', '4.95'], ['Caramel macchiato', '5.45'], ['Cold brew', '4.75'], ['Shaken espresso', '5.95'], ['Matcha latte', '5.65'], ['Refresher', '5.25'], ['Cake pop', '3.25'], ['Name spelled right', 'n/a']],
      gen: SB_GEN, lines: ['Can I get a name for the order? ...I am going to spell it my way.', 'Mobile order for... "Batman"? Three of them? Okay.', 'We are out of oat milk. I am so sorry. I know. I know.', 'Finals week hours: we open before the sun and close after your hopes.'],
      regularSay: ['This is my office. I pay rent in lattes.', 'I have had this seat since 8 a.m. I am not leaving. I have an outlet.'] }) })],
  [/espresso royale/, () => ({ H: 3.6, floor: 'oak', floorColor: '#5e4230', wallC: '#b5452c', accent: '#e0a030', ceil: 'open', ceilC: '#2b2422', feat: 'brick', featC: '#7a3e2c', wainscot: { m: 'wood', c: '#3b2416', h: 1.0 }, prints: false, lights: 'pendant', shade: '#e0a030', lightK: 2.8,
    sign: { bg: '#3b2416', fg: '#f2d16b' }, ambient: { sky: '#ffd9a8', ground: '#4a3226', k: 0.4, env: 0.36 }, keyK: 0.22,
    trade: (ik, T) => coffee(ik, T, { key: 'eroyale', act: 'cork', body: '#3b2416', top: 'wood', topC: '#8a6440', shade: '#e0a030', apron: 2, cupC: '#f4ead8', lidC: '#3b2416', tableC: '#6b4a2f', chairC: '#2b1a10', sofaC: '#7a1f2b', neon: '#ffb347', neonT: 'espresso', neonF: '"Brush Script MT", "Segoe Script", cursive', menuBg: '#2b1a10', menuT: 'ESPRESSO ROYALE',
      menu: [['Espresso', '2.75'], ['Cafe au lait', '3.95'], ['Royale mocha', '4.95'], ['Chai', '4.50'], ['Italian soda', '3.75'], ['Bagel + schmear', '3.50'], ['Scone', '3.25'], ['Punch card', 'free']],
      gen: (n) => `${pickR(['A bowl-sized cafe au lait', 'A double espresso in a tiny cup with a tiny spoon', 'A Royale mocha with a mountain of whipped cream', 'A chai so spicy it has a syllabus', 'An Italian soda, extremely red'])}, ${pickR(['for here, in a real mug', 'and they stamp your punch card (stamp ' + (n % 10 || 10) + ' of 10)', 'with a bagel that is mostly schmear', 'and the barista draws a leaf, or possibly a squirrel'])}. ${pickR(['Generations of students wrote their theses on this exact caffeine.', 'You sit down "for an hour". It is dark when you leave.', 'A professor two tables over is grading with a red pen and a frown.'])}`,
      lines: ['Punch card? Tenth one is free. People have framed these.', 'For here or to go? "For here" means you get the good mug.', 'We have been fuelling all-nighters since before your professors were students.'],
      regular: 'Grad student', regularSay: ['Year six. The dissertation is "nearly done". It has been nearly done since year four.', 'I know every flyer on that cork board by heart. Ask me about the trombone one.'] }) })],
  [/caffe bene/, () => ({ H: 3.6, floor: 'oak', floorColor: '#8a6a48', wallC: '#e8dcc8', accent: '#6b4a2f', ceil: 'open', ceilC: '#2b2a29', feat: 'wood', featC: '#8a6a48', wainscot: false, prints: false, lights: 'pendant', shade: '#3b2a1e', lightK: 3.0,
    sign: { bg: '#3b2a1e', fg: '#f4ead8' }, ambient: { sky: '#fff0d8', ground: '#5e4f40', k: 0.46, env: 0.42 }, keyK: 0.28,
    trade: (ik, T) => coffee(ik, T, { key: 'bene', act: 'books', body: '#6b4a2f', top: 'wood', topC: '#c9a36d', shade: '#3b2a1e', apron: 1, cupC: '#f4f1ea', lidC: '#6b4a2f', tableC: '#b08a62', chairC: '#6b4a2f', sofaC: '#8a6a48', sofaM: 'fabric', neon: '#ffd27a', menuBg: '#3b2a1e', menuT: 'COFFEE · WAFFLES · BINGSU', orderL: 'Order at the counter',
      menu: [['Americano', '3.95'], ['Sweet potato latte', '5.75'], ['Misugaru latte', '5.75'], ['Honey bread', '8.50'], ['Belgian waffle', '6.95'], ['Strawberry bingsu', '11.95'], ['Injeolmi bingsu', '11.95'], ['Gelato', '4.50']],
      gen: (n) => `${pickR(['Strawberry bingsu the size of a bicycle helmet', 'Honey bread: a loaf, a lake of honey, a hat of whipped cream', 'A waffle with gelato sliding slowly off the edge', 'Injeolmi bingsu, dusted in roasted soybean powder (do not inhale)', 'A sweet potato latte, purple and proud'])}, with ${pickR(['two spoons, optimistically', 'four spoons, realistically', 'a buzzer that will scare you when it goes off', 'a tray you carry like it is a newborn'])}. ${pickR(['The buzzer goes off like a fire drill. Everyone checks theirs.', 'It was meant to be shared. It was not shared.', 'You study here until closing and remember only the bingsu.'])}`,
      lines: ['Here is your buzzer. It vibrates hard. Hold on to the table.', 'The bingsu is for two to three people. Or one person with a deadline.', 'Upstairs is quieter. Everybody says that, so now it is not.'],
      regularSay: ['Group project meeting. I am the only one here. As usual.', 'We ordered one bingsu for four. There was a fight over the last strawberry.'] }) })],
  [/paradiso/, () => ({ H: 3.6, floor: 'checker', wallC: '#d9b382', accent: '#5b2a3a', ceil: 'flat', ceilC: '#3a2a2e', feat: 'plaster', featC: '#7a2f3a', wainscot: { m: 'wood', c: '#3b2416', h: 1.0 }, prints: false, lights: 'pendant', shade: '#5b2a3a', lightK: 2.8,
    sign: { bg: '#5b2a3a', fg: '#f2d9a8' }, ambient: { sky: '#ffe2bd', ground: '#4a3a2c', k: 0.42, env: 0.38 }, keyK: 0.24,
    trade: (ik, T) => coffee(ik, T, { key: 'paradiso', act: 'piano', body: '#3b2416', topC: '#e9e0d0', shade: '#5b2a3a', apron: 1, cupC: '#f4ead8', lidC: '#5b2a3a', tableC: '#6b4a2f', chairC: '#2b1a10', sofaC: '#5b2a3a', neon: '#ffb3a0', neonT: 'caffe', neonF: '"Brush Script MT", "Segoe Script", cursive', menuBg: '#3a2a2e', menuT: 'CAFFE PARADISO',
      menu: [['Espresso', '2.90'], ['Cortado', '3.90'], ['Cappuccino', '4.40'], ['Mexican mocha', '5.20'], ['Loose-leaf tea', '3.75'], ['Almond croissant', '4.25'], ['Quiche', '6.50'], ['Biscotti', '2.25']],
      gen: (n) => `${pickR(['A cappuccino with a rosetta so crisp you feel bad drinking it', 'A cortado, small and serious', 'A Mexican mocha with a cinnamon kick', 'A pot of loose-leaf tea with its own tiny hourglass'])}, and ${pickR(['an almond croissant shedding flakes on your notes', 'a biscotti that could survive a fall from Altgeld tower', 'a slice of quiche you will claim was lunch'])}. ${pickR(['Three music majors are arguing about Mahler at the next table.', 'The sun through the corner windows lands exactly on your table. You are not moving.', 'A professor is holding office hours here. Nobody came. He seems relieved.'])}`,
      lines: ['Nevada and Lincoln, best corner in Urbana. I will not be taking questions.', 'The piano is for anybody. Fridays it gets competitive.', 'For here? I will bring it out. Find a sunny table.'],
      regular: 'Music major', regularSay: ['I come here between rehearsals. Krannert is that way. The good coffee is this way.', 'Play the piano. Go on. We only judge a little.'] }) })],
  [/brewlab/, () => ({ H: 3.6, floor: 'concrete', floorColor: '#5e5c58', wallC: '#f4f4f2', accent: '#1f6f78', ceil: 'open', ceilC: '#2b2d30', feat: 'tile', featC: '#f4f4f2', wainscot: { m: 'tile', c: '#f4f4f2', h: 1.1 }, prints: false, lights: 'pendant', shade: '#1f6f78', lightK: 3.2,
    sign: { bg: '#1f6f78', fg: '#ffffff' }, ambient: { sky: '#f4f8ff', ground: '#6a6f76', k: 0.5, env: 0.46 }, keyK: 0.34,
    trade: (ik, T) => coffee(ik, T, { key: 'brewlab', act: 'lab', body: '#2b2d30', top: 'steel', topC: '#c8ccd0', shade: '#1f6f78', apron: 5, cupC: '#f4f4f2', lidC: '#1f6f78', tableC: '#c9b79a', chairC: '#2b2d30', sofaC: '#1f6f78', sofaM: 'fabric', neon: '#7de0e6', neonT: 'C8H10N4O2', menuBg: '#1c2a2e', menuT: 'BREWLAB  ·  THE SCIENCE OF COFFEE',
      menu: [['Pour-over', '5.25'], ['Siphon brew', '6.50'], ['Nitro cold brew', '5.50'], ['Lavender latte', '5.75'], ['Espresso tonic', '5.50'], ['Liquid nitrogen ice cream', '6.25']],
      gen: (n) => `${pickR(['A siphon brew, bubbling in glassware like a chem lab', 'A pour-over timed to the second', 'Nitro cold brew, cascading like a tiny waterfall', 'An espresso tonic that fizzes when you look at it'])}, ${pickR(['served in a beaker', 'with the brew ratio written on the cup (1:16.5)', 'with a lab report on tasting notes', 'weighed to a tenth of a gram, twice'])}. ${pickR(['Your sample ID is ' + (400 + n) + '. Please cite it properly.', 'The barista is wearing safety goggles. You do not ask.', 'Conclusion: delicious. Further research is needed.'])}`,
      lines: ['Water at 96 degrees, 40 second bloom. We do not guess here.', 'The bench at the back is open. Stop the extraction in the green zone.', 'Yes, it comes in a beaker. No, you cannot take the beaker.'],
      regular: 'Chem major', regularSay: ['This is the only lab I have never been late to.', 'The neon is the caffeine formula. I checked it. It is right.'] }) })],
  [/moge tee/, () => ({ H: 3.6, floor: 'terrazzo2', wallC: '#fbf7f0', accent: '#ff8a1f', ceil: 'open', ceilC: '#f1efe9', feat: 'plaster', featC: '#ff8a1f', wainscot: false, prints: false, lights: 'pendant', shade: '#ff8a1f', lightK: 3.0,
    sign: { bg: '#ff8a1f', fg: '#ffffff' }, ambient: { sky: '#fffaf0', ground: '#8a857a', k: 0.58, env: 0.52 }, keyK: 0.42,
    trade: (ik, T) => teaBar(ik, T, { key: 'moge', accent: '#ff8a1f', body: '#f4f1ea', bodyM: 'plastic', topC: '#f4f1ea', tableC: '#e8d9b0', boothC: '#ff8a1f', decor: TEA_DECOR.wheel, neonT: 'fresh fruit, real tea', neon: '#ffb347', neonW: 3.0, menuBg: '#fff4e2', menuFg: '#3a2a1a', priceFg: '#e0601a',
      drinks: [['Cheese foam mango', '#f6b93b'], ['Grapefruit green tea', '#f08a7a'], ['Strawberry slush', '#f26d7d'], ['Peach oolong', '#f5b98a'], ['Durian smoothie', '#e9df8a'], ['Brown sugar milk', '#b98a5a'], ['Lychee jasmine', '#f4e3e6'], ['Kiwi yakult', '#a8d66b'], ['Purple rice yogurt', '#9a7ab8']],
      tops: ['cheese foam', 'crystal boba', 'aloe', 'real fruit chunks', 'purple rice', 'extra pearls'],
      outro: ['It is the colour of a sunset and tastes like one too.', 'There is half an actual mango in there.', 'You poke the straw through on the first try. People notice.'],
      lines: ['Cheese foam: sip it from the rim, do not use the straw. It matters.', 'All the fruit is fresh. We go through a crate of mangoes before noon.', 'Spin the wheel while you wait.'] }) })],
  [/teamoji/, () => ({ H: 3.6, floor: 'concrete', floorColor: '#5a5854', wallC: '#fbfbf6', accent: '#ffd23f', ceil: 'open', ceilC: '#1c1c1f', feat: 'plaster', featC: '#ffd23f', wainscot: false, prints: false, lights: 'pendant', shade: '#ffd23f', lightK: 3.0,
    sign: { bg: '#1c1c1f', fg: '#ffd23f' }, ambient: { sky: '#fffbe8', ground: '#7a7770', k: 0.52, env: 0.48 }, keyK: 0.36,
    trade: (ik, T) => teaBar(ik, T, { key: 'teamoji', accent: '#ffd23f', body: '#1c1c1f', topC: '#f4f1ea', tableC: '#f4f1ea', boothC: '#1c1c1f', decor: TEA_DECOR.claw, menuBg: '#1c1c1f',
      drinks: [['Signature milk tea', '#c99a6b'], ['Oreo creme brulee', '#d8cbb0'], ['Thai tea', '#e8873a'], ['Taro slush', '#b79ad6'], ['Mango pomelo', '#f6b93b'], ['Tiger sugar', '#8a5a36'], ['Matcha strawberry', '#9cc46b'], ['Lychee soda', '#f4e3e6'], ['Coffee jelly latte', '#6b4a2f']],
      tops: ['creme brulee foam', 'egg pudding', 'grass jelly', 'popping boba', 'extra pearls', 'a whole torched marshmallow'],
      outro: ['The lid has a face on it. It looks proud of you.', 'You take the photo before the first sip, like everyone else in here.', 'The cup sleeve says "you got this". You do.'],
      lines: ['The claw machine is rigged. In your favour. Probably.', 'Open late on weekends: the post-library rush is real.', 'Buy ten, get one free. Somebody hit ten in one week once.'],
      customer: ['I have spent more on that claw machine than on textbooks.', 'The orange plush is the one to get. Wait until the claw is right over it.'] }) })],
  [/latea/, () => ({ H: 3.6, floor: 'oak', floorColor: '#b99a78', wallC: '#f6e3e1', accent: '#d98a9a', ceil: 'flat', ceilC: '#f1e6e2', feat: 'plaster', featC: '#e9b9c0', wainscot: false, prints: false, lights: 'pendant', shade: '#c9a04a', lightK: 2.8,
    sign: { bg: '#d98a9a', fg: '#ffffff' }, ambient: { sky: '#fff0ec', ground: '#7a6a66', k: 0.52, env: 0.48 }, keyK: 0.34,
    trade: (ik, T) => teaBar(ik, T, { key: 'latea', accent: '#d98a9a', body: '#f4ead8', bodyM: 'plastic', topC: '#f4f1ea', tableC: '#e8d9c8', boothC: '#e9b9c0', boothM: 'fabric', decor: TEA_DECOR.notes, neonT: 'but first, tea', neon: '#ff9ec7', neonF: '"Brush Script MT", "Segoe Script", cursive', menuBg: '#fbeff0', menuFg: '#5a3a40', priceFg: '#c0607a',
      drinks: [['Rose milk tea', '#f2b6c0'], ['Lavender latte', '#c9b6e0'], ['Honeydew milk', '#bfe3a8'], ['Classic pearl', '#c99a6b'], ['Peach fizz', '#f5b98a'], ['Strawberry matcha', '#9cc46b'], ['Okinawa milk tea', '#b98a5a'], ['Butterfly pea lemonade', '#8aa0e0'], ['Mango sago', '#f6b93b']],
      tops: ['rose petals', 'sago', 'lychee jelly', 'salted cream', 'extra pearls', 'heart-shaped jelly'],
      outro: ['It changes colour when you stir it. You stir it four times.', 'The couch has claimed you. Class is a rumour.', 'It is almost too pretty to drink. Almost.'],
      lines: ['Board games are on the shelf. Nobody ever finishes one.', 'Leave a note on the wall. Everybody does before finals.', 'Stay as long as you like. That is the "lounge" part.'] }) })],
  [/matcha en/, () => ({ H: 3.6, floor: 'oak', floorColor: '#b99a6a', wallC: '#eef0e2', accent: '#6f8f4e', ceil: 'flat', ceilC: '#e6e2d2', feat: 'wood', featC: '#c9a36d', wainscot: { m: 'wood', c: '#c9a36d', h: 0.9 }, prints: false, lights: 'pendant', shade: '#f4ead8', bulb: '#ffe9c0', lightK: 2.8,
    sign: { bg: '#3d5a2c', fg: '#f4ead8' }, ambient: { sky: '#f6faea', ground: '#6a6f5a', k: 0.52, env: 0.48 }, keyK: 0.34,
    trade: (ik, T) => teaBar(ik, T, { key: 'matchaen', accent: '#6f8f4e', body: '#c9a36d', topC: '#f4f1ea', tableC: '#d9c08a', boothC: '#6f8f4e', boothM: 'fabric', decor: TEA_DECOR.whisk, menuBg: '#3d5a2c', orderL: 'Build a matcha drink', maker: 'Matcha maker',
      drinks: [['Ceremonial matcha', '#7fa650'], ['Matcha latte', '#a8c97a'], ['Strawberry matcha', '#c9d68a'], ['Hojicha latte', '#b08a62'], ['Matcha einspanner', '#9cc46b'], ['Yuzu matcha soda', '#c9e06b'], ['Black sesame latte', '#8a8782'], ['Mango matcha', '#d6d06b'], ['Matcha float', '#b8d68a']],
      tops: ['salted cream cap', 'red bean', 'warabi mochi', 'a scoop of matcha soft serve', 'shiratama dango', 'kinako dust'],
      outro: ['Whisked to order: you can hear it from the door.', 'It is extremely green. Your tongue will be too.', 'Earthy, sweet, calm. Your heart rate drops to "Sunday".'],
      lines: ['We whisk every bowl by hand. Try it yourself at the tea table.', 'Ceremonial grade, stone-ground, from Uji. It is not a "flavour". It is a tea.', 'Hojicha is the roasted one. Start there if matcha scares you.'] }) })],
  [/yummy future/, () => ({ H: 3.6, floor: 'terrazzo2', floorColor: '#8f8ca0', wallC: '#e9e8f2', accent: '#6a4cff', ceil: 'drop', feat: 'plaster', featC: '#d9d6ec', wainscot: false, prints: false, lights: 'panel', lightK: 1.9,
    sign: false, ambient: { sky: '#f4f2ff', ground: '#6a6a7a', k: 0.44, env: 0.4 }, keyK: 0.26,
    trade: (ik, T) => robotCafe(ik, T, { key: /matcha/i.test(T.name) ? 'yfm' : 'yf', accent: /matcha/i.test(T.name) ? '#4f9a4a' : '#6a4cff', matcha: /matcha/i.test(T.name), neonT: /matcha/i.test(T.name) ? 'matcha by robot' : 'coffee by robot',
      gen: /matcha/i.test(T.name) ? (n) => `${pickR(['Iced strawberry matcha', 'Matcha cloud latte', 'Mango matcha', 'Hojicha oat latte'])}, layered in three perfect stripes by a machine with no hands. ${pickR(['Poured to the millilitre.', 'The robot did not ask for your name. It already assigned you a number.', 'It took 58 seconds. It always takes 58 seconds.'])}`
        : (n) => `${pickR(['Vanilla oat latte', 'Iced caramel latte', 'Spanish latte', 'Ube latte', 'Americano'])}, made by a six-axis arm that has never called in sick. ${pickR(['Latte art: a perfect heart, every time. It is a little unsettling.', 'It took 58 seconds. It always takes 58 seconds.', 'No small talk, no misspelled name. Just coffee.'])}` }) })],
  [/record swap/, () => ({ H: 3.4, floor: 'oak', floorColor: '#6b4a33', wallC: '#d8cfb8', accent: '#b5562a', ceil: 'flat', ceilC: '#2b2422', feat: 'wood', featC: '#6b4a2f', wainscot: false, prints: false, lights: 'pendant', shade: '#b5562a', lightK: 2.8,
    sign: { bg: '#2b1a10', fg: '#f2d16b' }, ambient: { sky: '#ffe2bd', ground: '#4a3a2c', k: 0.42, env: 0.38 }, keyK: 0.24,
    trade: (ik, T) => records(ik, T, { key: 'rswap', accent: '#b5562a', wood: '#8a6440', neonT: 'BUY · SELL · TRADE', neon: '#ffb347', neonW: 2.8,
      lines: ['We have been trading records in this town since the seventies. Half of these have been sold here twice.', 'Bring in a box, I will make you an offer. It will hurt your feelings.', 'The good stuff is never in the front bin. Dig.'] }) })],
  [/exile on main/, () => ({ H: 3.6, floor: 'oak', floorColor: '#4a3226', wallC: '#1f2430', accent: '#e0a030', ceil: 'flat', ceilC: '#14161c', feat: 'brick', featC: '#5a2a22', wainscot: false, prints: false, lights: 'pendant', shade: '#e0a030', lightK: 2.6,
    sign: { bg: '#14161c', fg: '#ffcf6b', glow: 1.5 }, ambient: { sky: '#ffcf9a', ground: '#2a2630', k: 0.34, env: 0.3 }, keyK: 0.16,
    trade: (ik, T) => records(ik, T, { key: 'exile', accent: '#e0a030', wood: '#3b2a1e', wood2: '#1c1410', wallDark: '#14161c', neonT: 'records · games · movies', neon: '#ff6b6b', neonW: 3.2, clerk: 'Shop owner',
      lines: ['Downtown Champaign, new and used. If we do not have it, it probably did not chart.', 'Record Store Day line starts at 5 a.m. Bring a chair and a friend you can stand.', 'Local bands go in the LOCAL bin. Buy one. They need it.'],
      digger: ['I came in for one record. That was three hours ago.', 'The LOCAL bin is where you find the band your TA is in.'] }) })],
  [/see you cd/, () => ({ H: 3.4, floor: 'checker', wallC: '#e9e4d8', accent: '#2f5d3a', ceil: 'drop', feat: 'plaster', featC: '#2f5d3a', wainscot: false, prints: false, lights: 'panel', lightK: 2.6,
    sign: { bg: '#2f5d3a', fg: '#ffffff' }, ambient: { sky: '#f6f9f0', ground: '#6a6f66', k: 0.5, env: 0.46 }, keyK: 0.36,
    trade: (ik, T) => records(ik, T, { key: 'seeyou', accent: '#2f5d3a', wood: '#c9a36d', neonT: 'CDs & VINYL', neon: '#7ed39a',
      lines: ['CDs are back. I have been saying it for twenty years and now I am right.', 'Everything is alphabetical except the stuff I like, which is by the till.', 'Trade-ins Tuesday. Scratched discs go in the dollar bin.'] }) })],
  [/polyvinyl/, () => ({ H: 3.6, floor: 'concrete', floorColor: '#7a7772', wallC: '#fbfbf8', accent: '#e94f37', ceil: 'open', ceilC: '#f1efe9', feat: 'plaster', featC: '#e94f37', wainscot: false, prints: false, lights: 'panel', lightK: 2.8,
    sign: { bg: '#e94f37', fg: '#ffffff' }, ambient: { sky: '#fbfbff', ground: '#8a8a88', k: 0.56, env: 0.5 }, keyK: 0.42,
    trade: (ik, T) => records(ik, T, { key: 'polyvinyl', accent: '#e94f37', wood: '#e2d6bf', wood2: '#c9b79a', wallDark: '#f1efe9', neonT: 'made in Champaign', neon: '#ff7a66', neonW: 2.8, clerk: 'Label staffer',
      lines: ['An independent label, born right here in a dorm room zine. The warehouse is in the back.', 'Every colour of vinyl you see was argued about for a week.', 'We pack the mail orders by hand. With stickers. Always stickers.'] }) })],
  [/gameday spirit/, () => ({ H: 3.8, floor: 'concrete', floorColor: '#66635e', wallC: '#f4f1ea', accent: '#ff5f05', ceil: 'open', ceilC: '#13294b', feat: 'plaster', featC: '#13294b', wainscot: false, prints: false, lights: 'panel', lightK: 3.0,
    sign: { bg: '#13294b', fg: '#ff7a2a' }, ambient: { sky: '#fff6ea', ground: '#6b6a68', k: 0.48, env: 0.44 }, keyK: 0.3, trade: (ik, T) => gear(ik, T, { key: 'gameday' }) })],
  [/^cvs/, () => ({ H: 4.0, floor: 'tile', floorColor: '#e2e0da', wallC: '#f6f6f4', accent: '#cc0000', ceil: 'drop', feat: 'plaster', featC: '#f6f6f4', wainscot: false, prints: false, lights: 'panel', lightK: 3.0, sign: false,
    ambient: { sky: '#f6f9ff', ground: '#9a9a98', k: 0.55, env: 0.48 }, keyK: 0.42,
    trade: (ik, T) => pharmacy(ik, T, { key: 'cvs', accent: '#cc0000', special: PHARM.receipt, apron: 3,
      pharm: ['Fifteen to twenty minutes. You can wait in the chair with the blood pressure cuff.', 'Do you have your insurance card? The other insurance card. No, the other one.'],
      cashier: ['Do you have your rewards card? Phone number works. So does guessing.', 'Would you like your receipt? I have to warn you about the receipt.', 'The coupons print whether you want them or not. It is out of my hands.'],
      shopper: ['I came in for shampoo. I am leaving with shampoo, a birthday card and a scarf of receipts.', 'Aisle 2 has every snack known to science. I did a survey.'] }) })],
  [/^walgreens/, () => ({ H: 4.0, floor: 'tile', floorColor: '#e6e4de', wallC: '#f6f6f4', accent: '#e31837', ceil: 'drop', feat: 'plaster', featC: '#f6f6f4', wainscot: false, prints: false, lights: 'panel', lightK: 3.0, sign: false,
    ambient: { sky: '#f6f9ff', ground: '#9a9a98', k: 0.55, env: 0.48 }, keyK: 0.42,
    trade: (ik, T) => pharmacy(ik, T, { key: 'walg', accent: '#e31837', special: PHARM.photo, apron: 4,
      pharm: ['Flu shots, no appointment. You get a sticker. People come back for the sticker.', 'It will be about fifteen minutes. Feel free to browse the aisle of things you forgot you needed.'],
      cashier: ['Corner of Green and... well, a corner. We are always on a corner.', 'Photos print in the front. Somebody printed four hundred pictures of one squirrel last week.', 'We are open late. The 1 a.m. cough drop crowd keeps us going.'],
      shopper: ['It is midnight and I need poster board for an 8 a.m. presentation. This is the only place.', 'The seasonal aisle is already two holidays ahead.'] }) })],
  // ---- services
  [/barber ?shop|campus barber|barber company/, () => ({ H: 3.4, floor: 'checker', wallC: '#e9e2d2', accent: '#7a1f2b', ceil: 'flat', ceilC: '#2b2422', feat: 'brick', featC: '#7a3e2c', wainscot: { m: 'wood', c: '#3b2416', h: 1.0 }, prints: false, lights: 'pendant', shade: '#1c1c1f', lightK: 3.0,
    sign: { bg: '#1c1c1f', fg: '#f2d16b' }, ambient: { sky: '#fff0d8', ground: '#4f463c', k: 0.46, env: 0.42 }, keyK: 0.3,
    trade: (ik, T) => barber(ik, T, { key: slug(T.name), wood: '#3b2416', chairC: '#7a1f2b', neonT: 'WALK-INS WELCOME', neon: '#ff6b6b', neonW: 3.0,
      lines: ['Same as last time? You say that, but last time you said "surprise me".', 'I have cut hair for three generations of Illini. The grandfathers tipped better.', 'Big interview? Career fair? I can tell. Everybody comes in the day before.', 'You want it shorter on the sides. Everybody wants it shorter on the sides.'] }) })],
  [/nails?\b/, () => ({ H: 3.4, floor: 'terrazzo2', floorColor: '#b8b0a8', wallC: '#f6e9e6', accent: '#d98a9a', ceil: 'drop', feat: 'plaster', featC: '#e9c9cf', wainscot: false, prints: false, lights: 'panel', lightK: 2.2,
    sign: { bg: '#d98a9a', fg: '#ffffff' }, ambient: { sky: '#fff4f0', ground: '#7a706c', k: 0.48, env: 0.44 }, keyK: 0.3,
    trade: (ik, T) => barber(ik, T, { key: slug(T.name), mode: 'nails', wood: '#f4ead8', frame: '#d98a9a', chairC: '#e9b9c0', apron: 5, who: 'Nail tech', neon: '#ff9ec7',
      prices: [['Manicure', '25'], ['Gel manicure', '40'], ['Pedicure', '38'], ['Nail art (per nail)', '5'], ['Formal week rush', 'book early']],
      mags: ['A celebrity magazine. Every couple in it has since broken up.', 'A bridal magazine, 400 pages, weighs as much as a textbook and costs less.', 'A home magazine. Somebody tore out one recipe. You will never know which.'],
      lines: ['Pick a colour, honey. Take your time. Not too much time.', 'Formal season, I do forty sets of the same pale pink. Be brave. Go orange.', 'Sit still. Phone down. This is the only twenty minutes this week you will not be typing.'] }) })],
  [/hair|great clips|cost cutters|salon xpression|haircut/, () => ({ H: 3.4, floor: 'terrazzo2', floorColor: '#a8a49c', wallC: '#f1efe9', accent: '#2b2d30', ceil: 'open', ceilC: '#2b2a29', feat: 'plaster', featC: '#2b2d30', wainscot: false, prints: false, lights: 'pendant', shade: '#f4f1ea', lightK: 2.6,
    sign: { bg: '#2b2d30', fg: '#ffffff' }, ambient: { sky: '#fbf8f2', ground: '#6a6a68', k: 0.48, env: 0.44 }, keyK: 0.3,
    trade: (ik, T) => barber(ik, T, { key: slug(T.name), wood: '#e2d6bf', frame: '#2b2d30', chairC: '#2b2d30', apron: 1, who: 'Stylist', neonT: 'good hair day', neon: '#ffb3c7', neonW: 2.6,
      prices: [['Cut & style', '35'], ['Student cut', '25'], ['Colour', '80+'], ['Blowout', '30'], ['Fixing a home bleach job', 'we need to talk']],
      lines: ['So what are we doing today? ...And what did the internet tell you to ask for?', 'You cut your own fringe, did you. It is fine. I have seen worse. Once.', 'Graduation photos next week? Sit down. I have got you.'] }) })],
  [/tattoo/, () => ({ H: 3.5, floor: 'concrete', floorColor: '#4a4844', wallC: '#1e1c20', accent: '#b3261e', ceil: 'open', ceilC: '#141214', feat: 'brick', featC: '#3a1a18', wainscot: false, prints: false, lights: 'pendant', shade: '#1c1c1f', lightK: 3.0,
    sign: { bg: '#141214', fg: '#ff6b5a', glow: 1.6 }, ambient: { sky: '#ffcfb0', ground: '#2a2226', k: 0.34, env: 0.3 }, keyK: 0.16,
    trade: (ik, T) => tattoo(ik, T, { key: slug(T.name), lines: ['First one? Everybody says "something small". Then they come back for the sleeve.', 'Yes, I can do the Block I. I can do the Block I with my eyes closed. I will not, but I could.', 'Think about it for a week. If you still want it, I am here. If you do not, I just saved you a cover-up.', 'Spin the wheel. Whatever it lands on, you wear it. They are press-ons. Relax.'] }) })],
  [/^chase$/, () => ({ ...BANK_SPEC('#117aca'), trade: (ik, T) => bank(ik, T, { key: slug(T.name), accent: '#117aca', wood: '#3b4a5a', lines: BANK_LINES }) })],
  [/pnc bank/, () => ({ ...BANK_SPEC('#ef6a00'), trade: (ik, T) => bank(ik, T, { key: slug(T.name), accent: '#ef6a00', wood: '#5a4a3a', lines: BANK_LINES }) })],
  [/\bbank\b|bankchampaign|credit union/, () => ({ ...BANK_SPEC('#00539b'), trade: (ik, T) => bank(ik, T, { key: slug(T.name), accent: '#00539b', wood: '#6b4a2f', lines: BANK_LINES }) })],
  // ---- shops
  [/neutral cycle|campus bike center|bike project|durst cycle|ittybittybike/, () => ({ H: 3.8, floor: 'concrete', floorColor: '#5e5c58', wallC: '#ecebe6', accent: '#1f6f78', ceil: 'open', ceilC: '#2b2d30', feat: 'plaster', featC: '#2b2d30', wainscot: false, prints: false, lights: 'panel', lightK: 2.4,
    sign: { bg: '#2b2d30', fg: '#7de0e6' }, ambient: { sky: '#f4f8ff', ground: '#5e5e5c', k: 0.46, env: 0.42 }, keyK: 0.3,
    trade: (ik, T) => bikes(ik, T, { key: slug(T.name), wood: '#2b2d30', neonT: 'SALES · SERVICE · AIR IS FREE', neonW: 3.6,
      lines: /bike project|bike center/i.test(T.name) ? ['We do not fix it for you. We show you how and hand you the wrench. That is the deal.', 'Build-a-bike: pick a frame from the pile, put in the hours, ride it home.', 'Lefty loosey, except the left pedal. The left pedal is a liar.'] : ['Tune-up is a week out. Everybody remembers they own a bike on the first warm day.', 'A U-lock, through the frame AND the wheel. Not a cable. A cable is a suggestion.', 'Your chain is orange. Chains are not meant to be orange. Have you ever oiled it? Ever?'] }) })],
  [/dark tower|titan games|live action games/, () => ({ H: 3.5, floor: 'carpet', floorColor: '#4a4f5a', wallC: '#d9d4c8', accent: '#5b3a7a', ceil: 'drop', feat: 'plaster', featC: '#2a2038', wainscot: false, prints: false, lights: 'panel', lightK: 2.2,
    sign: { bg: '#2a2038', fg: '#ffe46b' }, ambient: { sky: '#f6f2ff', ground: '#5a566a', k: 0.44, env: 0.4 }, keyK: 0.26,
    trade: (ik, T) => comics(ik, T, { key: slug(T.name), neonT: /comic/i.test(T.name) ? 'NEW COMICS WEDNESDAY' : 'GAME NIGHT TONIGHT', neonW: 3.2, dieC: /titan/i.test(T.name) ? '#3bd1ff' : '#ff5f05',
      lines: /comic/i.test(T.name) ? ['New books every Wednesday. Your pull list is in the box. It has been in the box since March.', 'Bag and board? Of course bag and board. We are not animals.', 'That one is going to be worth something. I say that about all of them. I have been right twice.'] : ['Open play tables are free. Bring snacks, not crumbs.', 'Friday night is cards, Saturday is miniatures, Sunday we recover.', 'That die on the pedestal? Roll it. A natural 20 gets your name on the wall.'] }) })],
  [/smoke shop|smoke & vape|evergreen tobacco|jon's pipe/, () => ({ H: 3.4, floor: 'oak', floorColor: '#4a3226', wallC: '#2a2038', accent: '#7dffa0', ceil: 'flat', ceilC: '#14101c', feat: 'plaster', featC: '#3a1a5a', wainscot: false, prints: false, lights: 'pendant', shade: '#b890ff', bulb: '#e0c8ff', lightK: 2.4,
    sign: { bg: '#14101c', fg: '#7dffa0', glow: 1.6 }, ambient: { sky: '#e0c8ff', ground: '#2a2038', k: 0.36, env: 0.32 }, keyK: 0.16,
    trade: (ik, T) => smoke(ik, T, { key: slug(T.name), lines: ['Glass is in the cases, incense by the door, tapestries on the wall. ID if you look under forty.', 'The lava lamps are not for sale. People ask every day. They are load-bearing for the vibe.', 'Incense is five for a dollar. Light one. See if your roommate notices.'] }) })],
  // ---- grocery
  [/^schnucks/, () => ({ ...MKT_SPEC('#c8102e'), trade: (ik, T) => market(ik, T, { key: 'schnucks', accent: '#c8102e', special: MKT.bakery, aisles: ['CEREAL', 'CHIPS', 'PASTA', 'FROZEN', 'SODA', 'BAKING'], kinds: ['grocery', 'grocery', 'boxes', 'drinks'],
      samples: ['A cube of cheddar on a toothpick. Then another. The sample lady looks away on purpose.', 'A thimble of soup. It is the best soup you have had all semester. It was four millilitres.', 'Half a meatball. You walk the loop and come back for the other half, in a different jacket.'],
      cashier: ['Did you find everything okay? Do you have your rewards number? It is fine, nobody does.', 'Paper or plastic? You brought your own bag! Look at you.'] }) })],
  [/^h mart/, () => ({ ...MKT_SPEC('#d81e2c'), trade: (ik, T) => market(ik, T, { key: 'hmart', accent: '#d81e2c', special: MKT.tank, aisles: ['RAMYUN', 'SNACKS', 'SAUCES', 'RICE', 'KIMCHI', 'TEA'], kinds: ['grocery', 'grocery', 'drinks', 'boxes'],
      produce: ['NAPA CABBAGE  0.99/lb', 'ASIAN PEARS  2.49 ea', 'KOREAN RADISH  0.79/lb', 'GARLIC  3.99 bag', 'PERILLA  1.99'],
      samples: ['A dumpling, pan-fried in front of you on a tiny electric skillet. You would follow this skillet anywhere.', 'A paper cup of japchae. The noodles are slippery. You win, eventually.', 'A cube of kimchi so fresh it squeaks. Your sinuses clear. Your midterm stress clears.'],
      items: ['Ramyun, the 5-pack. Then another 5-pack.', 'A kilo of kimchi.', 'Choco pies, family box.', 'Banana milk, six.', 'One enormous Korean pear, in its own foam jacket.'],
      cashier: ['Did you bring a bag? The boxes by the door are free.', 'You bought forty ramyun. Finals? Finals.'],
      shopper: ['The whole wall of ramyun. I need a minute. This is an important decision.', 'I came for kimchi and I am leaving with a rice cooker.'] }) })],
  [/far east grocery|asian supermarket/, () => ({ ...MKT_SPEC('#2f6b34'), trade: (ik, T) => market(ik, T, { key: slug(T.name), accent: '#2f6b34', special: MKT.tank, aisles: ['NOODLES', 'SNACKS', 'SAUCES', 'RICE', 'FROZEN DUMPLINGS', 'TEA'], kinds: ['grocery', 'boxes', 'drinks', 'grocery'],
      produce: ['BOK CHOY  1.29/lb', 'DRAGON FRUIT  3.99 ea', 'LOTUS ROOT  2.99/lb', 'GINGER  2.49/lb', 'LYCHEE  4.99/lb'],
      samples: ['A slice of dragon fruit. It looks like a firework and tastes like polite water. You love it.', 'A hot soup dumpling. You know the rule: nibble, sip, then eat. You forget the rule. Ow.', 'A square of mango mochi, dusted and soft. You take the box.'],
      cashier: ['Cash or card? The lucky cat by the till waves at everybody. Do not take it personally.', 'Twenty-five pound bag of rice? You want help to the bus stop?'] }) })],
  [/niemann|harvest market/, () => ({ ...MKT_SPEC('#2f5d3a'), trade: (ik, T) => market(ik, T, { key: slug(T.name), accent: '#2f5d3a', special: MKT.bakery, aisles: ['LOCAL', 'COFFEE', 'PANTRY', 'DAIRY', 'SNACKS', 'FROZEN'], kinds: ['grocery', 'boxes', 'grocery', 'drinks'],
      samples: ['Butter churned in the shop, on a cracker. You did not know butter could have a personality.', 'A wedge of Illinois apple, cut by a farmer who tells you the tree\'s name.', 'A warm cube of sourdough. It is still breathing a little.'],
      cashier: ['The sweet corn came in this morning, from eleven miles away. I know the guy.', 'Round up for the food bank? You are a good egg.'] }) })],
  // ---- sweets
  [/baskin/, () => ({ H: 3.4, floor: 'checker', wallC: '#fbf3f6', accent: '#e6399b', ceil: 'drop', feat: 'plaster', featC: '#e6399b', wainscot: { m: 'tile', c: '#f4f1ea', h: 1.0 }, prints: false, lights: 'panel', lightK: 2.2,
    sign: false, ambient: { sky: '#fff4fa', ground: '#7a707a', k: 0.48, env: 0.44 }, keyK: 0.3,
    trade: (ik, T) => scoops(ik, T, { key: 'baskin', accent: '#e6399b', cab: '#f4f1ea', menuT: '31 FLAVOURS', neonT: 'one for every day of the month', neon: '#ff7ac8', neonW: 3.2,
      menu: [['Single scoop', '3.99'], ['Double scoop', '5.79'], ['Sundae', '6.49'], ['Milkshake', '6.29'], ['Ice cream cake', '34.99'], ['Tiny pink spoon', 'free']],
      flavs: ['Vanilla', 'Chocolate', 'Strawberry', 'Mint Chip', 'Cookie Dough', 'Rocky Road', 'Pistachio', 'Orange Sherbet', 'Cotton Candy', 'Butter Pecan', 'Coffee', 'Cookies and Cream', 'Birthday Cake', 'Peanut Butter Cup', 'Lemon Sorbet', 'Black Cherry', 'Caramel Swirl', 'Rainbow Sherbet', 'Coconut', 'Banana Split', 'Blueberry Cheesecake', 'Maple Walnut', 'Fudge Brownie', 'Peach', 'Raspberry Ripple', 'Toffee Crunch', 'S\'mores', 'Bubblegum', 'Pumpkin Pie', 'Illini Orange Cream', 'Sweet Corn (seasonal, brave)'],
      lines: ['You can sample as many as you like. People test that. The record is all thirty-one.', 'Cone or cup? Cone is the right answer. Cup is the safe answer.', 'Stack them straight or they go over. It gets faster every scoop.'] }) })],
  [/custard cup/, () => ({ H: 3.3, floor: 'checker', wallC: '#fff6d8', accent: '#c8102e', ceil: 'drop', feat: 'plaster', featC: '#f2c12e', wainscot: { m: 'tile', c: '#f4f1ea', h: 1.1 }, prints: false, lights: 'panel', lightK: 2.2,
    sign: false, ambient: { sky: '#fffbe8', ground: '#7a766a', k: 0.48, env: 0.44 }, keyK: 0.3,
    trade: (ik, T) => scoops(ik, T, { key: 'custardcup', accent: '#c8102e', cab: '#fff6d8', spoon: 'red', who: 'Custard maker', menuT: 'FROZEN CUSTARD', neonT: 'since 1949', neon: '#ffd23f', neonF: '"Brush Script MT", "Segoe Script", cursive',
      menu: [['Cone', '2.75'], ['Sundae', '4.95'], ['Snowstorm', '5.75'], ['Cold fudge', '5.25'], ['Shake', '5.25'], ['Pint to go', '6.50']],
      flavs: ['Vanilla custard', 'Chocolate custard', 'Lemon custard', 'Strawberry custard', 'Cookie Snowstorm', 'Peanut butter Snowstorm', 'Cold fudge sundae', 'Turtle sundae', 'Cherry dip', 'Butterscotch dip', 'Twist', 'Orange-vanilla twist'],
      lines: ['Open March to November. The line on the first warm night goes round the block, and everybody in it is happy.', 'A Snowstorm? Thick enough to hold upside down. I will prove it. See?', 'Lemon is the one the regulars fight about. Try it.'],
      customer: ['My grandparents had their first date in this line. I have heard the story a hundred times. It is a good story.', 'Lemon custard. I drove from Urbana for it. That is eleven minutes. Worth every one.'] }) })],
  // ---- venues
  [/virginia theat/, () => ({ H: 6.6, floor: 'carpet', floorColor: '#3a1218', wallC: '#6a3a2e', accent: '#c9a04a', ceil: 'flat', ceilC: '#1e1412', feat: 'plaster', featC: '#2a1412', wainscot: { m: 'wood', c: '#2b1a10', h: 1.2 }, prints: false, lights: 'none', sign: false,
    ambient: { sky: '#ffcf9a', ground: '#3a241c', k: 0.42, env: 0.34 }, keyK: 0.12, trade: (ik, T) => cinema(ik, T, {}) })],
  [/^the city center$|the venue cu/, () => ({ H: 5.6, floor: 'concrete', floorColor: '#2e2c30', wallC: '#1c1a20', accent: '#ff3b8a', ceil: 'open', ceilC: '#0e0d10', feat: 'plaster', featC: '#14121a', wainscot: false, prints: false, lights: 'none', sign: false,
    ambient: { sky: '#b890ff', ground: '#1a1420', k: 0.26, env: 0.24 }, keyK: 0.08,
    trade: (ik, T) => venue(ik, T, { key: slug(T.name), accent: /venue/i.test(T.name) ? '#3bd1ff' : '#ff3b8a', neon: /venue/i.test(T.name) ? '#3bd1ff' : '#ff3b8a', neonT: 'LIVE TONIGHT', back: T.name.toUpperCase() }) })],
  [/hidden level/, () => ({ H: 3.8, floor: 'carpet', floorColor: '#2a2440', wallC: '#1a1826', accent: '#ff3b8a', ceil: 'flat', ceilC: '#0e0d14', feat: 'plaster', featC: '#14121c', wainscot: false, prints: false, lights: 'none', sign: false,
    ambient: { sky: '#b890ff', ground: '#1a1426', k: 0.3, env: 0.26 }, keyK: 0.1, trade: (ik, T) => arcade(ik, T, { key: 'hiddenlevel' }) })],
  [/towneplace|hyatt place|hampton inn|hotel royer|ihotel|homewood suites|holiday inn/, () => ({ H: 4.2, floor: 'marble', wallC: '#ece4d6', accent: '#3b4a5a', ceil: 'flat', ceilC: '#f1ece2', feat: 'wood', featC: '#6b4a2f', wainscot: { m: 'wood', c: '#6b4a2f', h: 1.0 }, prints: true, lights: 'pendant', shade: '#c9a04a', bulb: '#ffe2bd', lightK: 2.4,
    sign: { bg: '#3b2a1e', fg: '#f2d9a8' }, ambient: { sky: '#fff0d8', ground: '#5e5248', k: 0.44, env: 0.4 }, keyK: 0.26,
    trade: (ik, T) => hotel(ik, T, { key: slug(T.name), wood: /royer|ihotel/i.test(T.name) ? '#3b2416' : '#6b4a2f', sofa: /royer/i.test(T.name) ? '#5b2a3a' : '#3b4a5a', rug: /royer/i.test(T.name) ? '#2f4a3a' : '#7a1f2b',
      lines: /royer/i.test(T.name) ? ['Welcome to the Hotel Royer. The building is from 1923. The lift is from slightly later.', 'Lincoln Square is through the back. Yes, the hotel is attached to a mall. It is very Urbana.', 'Breakfast is until ten. The waffle iron is the main event.'] : /ihotel/i.test(T.name) ? ['Welcome to the I Hotel. Conference check-in is down the hall: follow the lanyards.', 'Research Park is next door. Half our guests are here to interview the other half.', 'Game weekend? We have been full for that since the schedule came out.'] : ['Checking in? Welcome to Champaign. The corn is that way. So is everything else.', 'Graduation weekend books up a year ahead. Some parents book at orientation.', 'Breakfast is until ten. Make your own waffle. People get competitive.'] }) })],
];
