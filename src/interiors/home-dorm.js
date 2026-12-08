// Residence halls, Greek houses and ordinary houses: interiors generated from ctx.home (see home.js / home-doors.js).
//   H = { kind: 'dorm' | 'greek' | 'house', name, floors, height, width, depth, area, seed, sub }
// Local frame as in kit.js: the door is at the origin on the z = 0 wall, +z runs into the building, +x is on your left.
// Everything follows from H: the seed picks the palette, the names on the doors, the floor you live on, the letters
// over the fireplace and the surprises; big halls get a longer corridor and a late-night snack bar.
import * as THREE from 'three';
import { U } from '../env.js';
import { mergeGeometries } from './kit.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
const any = (a) => a[Math.floor(Math.random() * a.length)];
const isNight = () => U.uNight.value > 0.5;
const audio = (g) => (g.activities && g.activities.audio) || (g.acts && g.acts.audio) || null;
const blip = (g, f, d, type, gain) => { try { const A = audio(g); if (A && A.blip) A.blip(f, d, type, gain); } catch { /* silent */ } };
const bell = (g, f, gain = 0.2) => { try { const A = audio(g); if (A && A.bell) A.bell(f, gain); } catch { /* silent */ } };
const toast = (g, a, b, ms = 4200) => { try { g.hud.toast(a, b, ms); } catch { /* no hud */ } };
function once(g, I, flag, n, why) { if (!I || I.flags[flag]) return false; I.setFlag(flag, true); try { g.fun.award(n, why); } catch { /* no points */ } return true; }
function give(g, n, why) { try { g.fun.award(n, why, { quiet: true }); } catch { /* no points */ } }
function charge(g, n) { try { const s = g.fun.s; if (s.pts >= n) { s.pts -= n; g.fun.save(); return true; } } catch { /* no points */ } return false; }
const MARK = '"Marker Felt", "Comic Sans MS", "Segoe Print", cursive', SANS = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';

// ---------------------------------------------------------------------------------------------- shared helpers
// a room with openings in absolute coordinates: doors { s | n: [[xa, xb, h]], e | w: [[za, zb, h]] }, windows
// { side: [[a, b, y0, y1, glass]] } (heights above the room's floor)
function rm(ik, x0, z0, x1, z1, o = {}) {
  const t = o.thick ?? 0.2, d = {}, w = {};
  const at = (k, a, b) => k === 's' ? (x1 + t / 2) - Math.max(a, b) : k === 'n' ? Math.min(a, b) - (x0 - t / 2) : k === 'w' ? (z1 + t / 2) - Math.max(a, b) : Math.min(a, b) - (z0 - t / 2);
  for (const k of Object.keys(o.doors || {})) d[k] = o.doors[k].map(([a, b, h]) => ({ at: at(k, a, b), w: Math.abs(b - a), h: h || 2.2 }));
  for (const k of Object.keys(o.windows || {})) w[k] = o.windows[k].map(([a, b, y0, y1, glass]) => ({ at: at(k, a, b), w: Math.abs(b - a), y0: y0 ?? 0.9, y1: y1 ?? 2.3, glass }));
  ik.room(x0, z0, x1, z1, { ...o, doors: d, windows: w });
}
const loc = (x, z, ry) => { const C = Math.cos(ry), S = Math.sin(ry); return (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C]; };
// a sign whose canvas stays small whatever its shape
function sign(ik, str, x, y, z, w, h, ry, o = {}) { return ik.text(str, x, y, z, { w, h, ry, px: clamp(Math.round(1100 * h / w), 48, 256), ...o }); }
// a canvas panel you can draw again later (whiteboards, timers, scoreboards)
function panel(ik, x, y, z, w, h, ry, draw, o = {}) {
  const me = ik.text('', x, y, z, { w, h, ry, px: o.px || 256, bg: o.bg === undefined ? '#ffffff' : o.bg, glow: o.glow, lines: [''], draw: (g, W, Hh) => { g.textBaseline = 'middle'; draw(g, W, Hh); } });
  const cv = me.material.map.image;
  me.redraw = (fn) => { const g = cv.getContext('2d'); g.textBaseline = 'middle'; (fn || draw)(g, cv.width, cv.height); me.material.map.needsUpdate = true; };
  return me;
}
function wrapText(g, text, x, y, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy);
  return yy;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function localOf(it, P) { const c = Math.cos(it.ry), s = Math.sin(it.ry), dx = P.pos.x - it.root.position.x, dz = P.pos.z - it.root.position.z; return [dx * c - dz * s, dx * s + dz * c]; }
function tp(g, it, x, y, z) { const [wx, wz] = it.T([x, z]); const P = g.player; P.pos.set(wx, y, wz); P.vy = 0; it.coll.cur = y; }
function glowMesh(ik, geo, color, x, y, z) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); ik.root.add(m); return m; }

// fairy lights along a polyline of [x, y, z] points; returns { set(on) }
function stringLights(ik, pts, o = {}) {
  const geos = [], cols = o.colors || ['#ffd27a', '#ff8a5c', '#7ad1ff', '#b6ff8a', '#ff9be0'];
  let n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.max(1, Math.round(L / (o.gap || 0.3)));
    ik.tube('matte', a, b, 0.004, 4, { color: '#26221f' });
    for (let j = 0; j < k; j++) {
      const f = (j + 0.5) / k, g = new THREE.SphereGeometry(o.r || 0.028, 6, 4).toNonIndexed();
      g.translate(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 0.03, a[2] + (b[2] - a[2]) * f);
      const c = new THREE.Color(cols[n++ % cols.length]), arr = new Float32Array(g.attributes.position.count * 3);
      for (let q = 0; q < arr.length; q += 3) { arr[q] = c.r; arr[q + 1] = c.g; arr[q + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); geos.push(g);
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ vertexColors: true }));
  for (const g of geos) g.dispose();
  ik.root.add(mesh);
  const api = { mesh, on: true, set(on) { api.on = on; mesh.material.color.setScalar(on ? 1.9 : 0.1); } };
  api.set(o.on !== false);
  return api;
}

// a lofted bed over x0..x1, z0..z1 (mattress about 1.7 m up) with a ladder at the z0 end
function loftBed(ik, x0, z0, x1, z1, y, o = {}) {
  const top = o.top ?? 1.68, c = o.frame || '#b98d5a';
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) ik.boxC('wood', px + (px === x0 ? 0.035 : -0.035), y, pz + (pz === z0 ? 0.035 : -0.035), 0.07, top + 0.42, 0.07, { color: c });
  ik.box('wood', x0, y + top - 0.14, z0, x1, y + top, z1, { color: c });
  ik.box('fabric', x0 + 0.05, y + top, z0 + 0.05, x1 - 0.05, y + top + 0.15, z1 - 0.05, { color: '#f3f0ea' });
  ik.box('fabric', x0 + 0.03, y + top + 0.15, z0 + 0.6, x1 - 0.03, y + top + 0.22, z1 - 0.04, { color: o.duvet || '#3d5a80' });
  ik.box('fabric', x0 + 0.16, y + top + 0.15, z0 + 0.1, x1 - 0.16, y + top + 0.27, z0 + 0.5, { color: '#ffffff' });
  const ax = o.open === 'x0' ? x0 : x1;                                           // the open (aisle) side
  ik.box('wood', ax - 0.02, y + top + 0.22, z0 + 0.5, ax + 0.02, y + top + 0.4, z1, { color: c });   // guard rail
  for (const lx of [-0.2, 0.2]) ik.tube('wood', [ax, y, z0 + 0.3 + lx], [ax, y + top + 0.3, z0 + 0.3 + lx], 0.02, 6, { color: c });
  for (let k = 1; k <= 5; k++) ik.tube('wood', [ax, y + k * 0.3, z0 + 0.1], [ax, y + k * 0.3, z0 + 0.5], 0.016, 6, { color: c });
}
// an ordinary bed, head against local -z; w wide, 2 m long
function bed(ik, x, z, w, ry, o = {}) {
  const y = o.y || 0, L = loc(x, z, ry), c = o.frame || '#6e4a34';
  ik.boxC('wood', x, y + 0.12, z, w + 0.08, 0.22, 2.06, { ry, color: c });
  ik.boxC('fabric', x, y + 0.34, z, w, 0.2, 2.0, { ry, color: '#f3f0ea' });
  const [dx, dz] = L(0, 0.28); ik.boxC('fabric', dx, y + 0.54, dz, w + 0.04, 0.07, 1.45, { ry, color: o.duvet || '#3d5a80' });
  for (const s of (w > 1.3 ? [-1, 1] : [0])) { const [px, pz] = L(s * w * 0.24, -0.72); ik.boxC('fabric', px, y + 0.54, pz, Math.min(0.62, w * 0.42), 0.12, 0.38, { ry, color: o.pillow || '#ffffff' }); }
  const [hx, hz] = L(0, -1.05); ik.boxC('wood', hx, y, hz, w + 0.1, o.head ?? 1.05, 0.07, { ry, color: c });
  const p = [[-w / 2, -1.05], [w / 2, -1.05], [w / 2, 1.03], [-w / 2, 1.03]].map(([a, b]) => L(a, b)); ik.solid(p, y, y + 0.6);
}
// a heap of clothes
function clothesPile(ik, x, y, z, s = 1, seed = 3) {
  const r = rng(seed * 977 + 5), C = ['#3d5a80', '#e8632a', '#f2efe8', '#2f2f33', '#7a1f2b', '#8fb8de', '#6b8f71', '#f2b134'];
  for (let i = 0; i < 9; i++) {
    const a = r() * PI * 2, d = r() * 0.3 * s, g = new THREE.SphereGeometry(0.2 * s, 7, 5); g.scale(1 + r() * 0.5, 0.35 + r() * 0.3, 0.8 + r() * 0.5); g.rotateY(a);
    ik.geo('fabric', g, x + Math.cos(a) * d, y + 0.07 * s + i * 0.035 * s * (1 - d), z + Math.sin(a) * d, { color: C[Math.floor(r() * C.length)] });
  }
}
// a snack machine (front faces local +z)
function vending(ik, x, z, ry, o = {}) {
  const L = loc(x, z, ry), w = 0.95, d = 0.8, h = 1.85, y = o.y || 0;
  ik.boxC('metal', x, y, z, w, h, d, { ry, color: o.color || '#1f2a44' });
  ik.solid([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)), y, y + h);
  const [gx, gz] = L(-0.13, d / 2 + 0.006); ik.boxC('glow', gx, y + 0.52, gz, 0.62, 1.18, 0.008, { ry, color: new THREE.Color('#f4f8ff').multiplyScalar(0.85) });
  const r = rng(Math.abs(Math.round(x * 31 + z * 17)) + 9), C = ['#d9412b', '#f2b134', '#3b7dd8', '#2e9e5b', '#7a3fa0', '#e96f2c', '#f4f1ea'];
  for (let row = 0; row < 5; row++) {
    const [sx, sz] = L(-0.13, d / 2 + 0.03); ik.boxC('matte', sx, y + 0.56 + row * 0.225, sz, 0.62, 0.012, 0.04, { ry, color: '#3a3d42' });
    for (let k = 0; k < 5; k++) { const [px, pz] = L(-0.13 - 0.24 + k * 0.12, d / 2 + 0.025); ik.boxC('plastic', px, y + 0.575 + row * 0.225, pz, 0.085, 0.15, 0.02, { ry, color: C[Math.floor(r() * C.length)] }); }
  }
  const [kx, kz] = L(0.33, d / 2 + 0.006); ik.boxC('plastic', kx, y + 0.95, kz, 0.16, 0.3, 0.012, { ry, color: '#0e0f11' });
  const [lx, lz] = L(0.33, d / 2 + 0.012); ik.boxC('glow', lx, y + 1.32, lz, 0.14, 0.05, 0.006, { ry, color: new THREE.Color('#ff8a1e').multiplyScalar(1.6) });
  const [tx, tz] = L(-0.13, d / 2 + 0.006); ik.boxC('plastic', tx, y + 0.18, tz, 0.5, 0.22, 0.012, { ry, color: '#0c0c0e' });
}
// a front-loading washer or dryer body (front faces local +z); returns where its porthole is
function washer(ik, x, z, ry, o = {}) {
  const L = loc(x, z, ry), y = o.y || 0, w = 0.68, d = 0.66, h = o.h || 0.94;
  ik.boxC('plastic', x, y, z, w, h, d, { ry, color: o.color || '#f1f2f3' });
  ik.solid([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => L(a, b)), y, y + h);
  const [cx, cz] = L(0, d / 2 + 0.006); ik.boxC('plastic', cx, y + h - 0.14, cz, w - 0.04, 0.12, 0.012, { ry, color: '#2a2d33' });
  const [px, pz] = L(0, d / 2 + 0.012);
  const ring = new THREE.TorusGeometry(0.215, 0.03, 8, 22); ik.geo('chrome', ring, px, y + 0.44, pz, { ry, color: '#c9ced4' });
  return [px, y + 0.44, pz];
}

// ---------------------------------------------------------------------------------------------- entry
export async function build(ik, ctx) {
  const H = ctx.home || {};
  if (H.kind === 'greek') return greek(ik, ctx, H);
  if (H.kind === 'house') return house(ik, ctx, H);
  return dorm(ik, ctx, H);
}

// ============================================================================================== RESIDENCE HALL
const PALS = [
  { wall: '#ece6da', accent: '#e8632a', accent2: '#13294b', carpet: '#3c5270', carpet2: '#566a85', sofa: '#c8551f', door: '#b08a62', rug: '#27406a' },
  { wall: '#e4e8de', accent: '#c9a35c', accent2: '#2f5d4a', carpet: '#566b58', carpet2: '#6f8370', sofa: '#3f6f63', door: '#c29a6c', rug: '#33574a' },
  { wall: '#e9e1d2', accent: '#d08a2e', accent2: '#8c3a26', carpet: '#6c5a4c', carpet2: '#857365', sofa: '#2d4a5e', door: '#8f6646', rug: '#7a3a2a' },
  { wall: '#e3e7ec', accent: '#f2b134', accent2: '#235a94', carpet: '#4b5563', carpet2: '#65707f', sofa: '#2a6fb0', door: '#c4baa8', rug: '#28507c' },
  { wall: '#ebe3e6', accent: '#f2b134', accent2: '#5d3a7a', carpet: '#5a4a63', carpet2: '#75647e', sofa: '#7a3fa0', door: '#a3845f', rug: '#4a3360' },
];
const NAMES = ['Maya', 'Jordan', 'Priya', 'Diego', 'Hannah', 'Wei', 'Aaliyah', 'Noah', 'Sofia', 'Ethan', 'Mei', 'Lucas', 'Zoe', 'Arjun', 'Grace', 'Mateo', 'Chloe', 'Kwame', 'Emma', 'Jin', 'Nia', 'Owen', 'Camila', 'Raj', 'Ella', 'Tyler', 'Yuki', 'Ben', 'Lena', 'Sam', 'Ava', 'Marcus', 'Isha', 'Cole'];
const NOTES = ['gone to Grainger. back never', 'late night snack run @ 10?', 'WHO took my tupperware', 'lab due 11:59. do not knock', 'knock if you have snacks', 'at the ARC. yes, really', 'floor dinner 6 pm!!', 'I-L-L ...', 'I-N-I !!!', 'squirrel got in again', 'nap in progress zzz', '8 ams attended:  ||', 'free ramen. ask inside', 'LOST: one grey sock', 'the 22 bus was full AGAIN', 'corn.', 'do NOT microwave fish', 'movie night: you pick', 'quiet hrs = quiet', 'be back after my exam (pray)'];
const THEMES = ['The Cornfield', 'Squirrel Sanctuary', 'Quad Squad', "Alma's Attic", 'The Morrow Plot', 'Late Night Crew', 'North of Green', 'Bus 22 Survivors', 'The Bell Tower'];
const RA_DIAL = ['In class', 'On rounds', 'Napping', 'Dining hall', 'Studying', 'Right behind you'];

function drawTag(g, shape, s, color) {
  g.fillStyle = color;
  if (shape === 0) { rrect(g, -s, -s * 0.55, s * 2, s * 1.1, s * 0.2); g.fill(); }
  else if (shape === 1) { g.beginPath(); g.ellipse(0, 0, s, s * 0.62, 0, 0, PI * 2); g.fill(); }
  else if (shape === 2) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? s * 0.62 : s * 1.08; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } g.closePath(); g.fill(); }
  else { g.fillStyle = '#4c8a3a'; g.beginPath(); g.ellipse(-s * 0.75, 0, s * 0.5, s * 0.5, 0.5, 0, PI * 2); g.ellipse(s * 0.75, 0, s * 0.5, s * 0.5, -0.5, 0, PI * 2); g.fill(); g.fillStyle = '#f2c230'; g.beginPath(); g.ellipse(0, 0, s, s * 0.52, 0, 0, PI * 2); g.fill(); }   // an ear of corn
}
function drawDoorDecor(g, W, Hh, d) {
  g.clearRect(0, 0, W, Hh);
  g.fillStyle = '#26282c'; rrect(g, W * 0.34, Hh * 0.015, W * 0.32, Hh * 0.095, 6); g.fill();
  g.fillStyle = '#f2efe8'; g.textAlign = 'center'; g.font = `700 ${Hh * 0.066}px ${SANS}`; g.fillText(d.num, W / 2, Hh * 0.066);
  d.names.forEach((n, i) => {
    g.save(); g.translate(W * (d.names.length === 1 ? 0.5 : 0.27 + i * 0.46), Hh * 0.245); g.rotate((i ? 1 : -1) * 0.07);
    drawTag(g, d.shape, W * 0.2, d.colors[i % d.colors.length]);
    g.fillStyle = d.shape === 3 ? '#3a2a05' : '#ffffff'; g.font = `700 ${Hh * 0.058}px ${MARK}`; g.fillText(n, 0, 2); g.restore();
  });
  const bx = W * 0.1, by = Hh * 0.42, bw = W * 0.8, bh = Hh * 0.54;
  if (d.ra) {                                                                    // "where is your RA?" dial
    g.fillStyle = '#fdf7e6'; g.beginPath(); g.arc(W / 2, by + bh * 0.52, bh * 0.47, 0, PI * 2); g.fill(); g.strokeStyle = d.colors[0]; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#26282c'; g.font = `700 ${Hh * 0.034}px ${SANS}`;
    RA_DIAL.forEach((s, i) => { const a = -PI / 2 + i * PI / 3; g.fillText(s, W / 2 + Math.cos(a) * bh * 0.3, by + bh * 0.52 + Math.sin(a) * bh * 0.33); });
    const a = -PI / 2 + d.dial * PI / 3; g.strokeStyle = '#c62828'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2, by + bh * 0.52); g.lineTo(W / 2 + Math.cos(a) * bh * 0.2, by + bh * 0.52 + Math.sin(a) * bh * 0.2); g.stroke();
    g.fillStyle = '#c62828'; g.beginPath(); g.arc(W / 2, by + bh * 0.52, 7, 0, PI * 2); g.fill();
    g.fillStyle = d.colors[0]; g.font = `800 ${Hh * 0.04}px ${SANS}`; g.fillText('YOUR RA IS…', W / 2, by - Hh * 0.012);
    return;
  }
  g.fillStyle = '#b9bdc3'; g.fillRect(bx - 5, by - 5, bw + 10, bh + 10); g.fillStyle = '#fbfbf8'; g.fillRect(bx, by, bw, bh);
  g.fillStyle = d.ink; g.textAlign = 'center'; g.font = `800 ${Hh * 0.074}px ${MARK}`;
  g.save(); g.translate(W / 2, by + bh * 0.3); g.rotate(d.tilt); wrapText(g, d.note, 0, 0, bw * 0.88, Hh * 0.088); g.restore();
  if (d.note2) { g.fillStyle = d.ink2; g.font = `600 ${Hh * 0.05}px ${MARK}`; g.fillText(d.note2, W / 2, by + bh * 0.84); }
}
// a closed, decorated door in a wall along x: slab proud of the face at zf, seen from the `face` side (+1: from +z)
function closedDoor(ik, x, zf, face, y, o) {
  const z1 = zf + face * 0.045;
  ik.box('wood', x - 0.46, y, zf, x + 0.46, y + 2.06, z1, { color: o.color });
  ik.box('wood', x - 0.55, y, zf, x - 0.46, y + 2.15, zf + face * 0.06, { color: o.frame }); ik.box('wood', x + 0.46, y, zf, x + 0.55, y + 2.15, zf + face * 0.06, { color: o.frame });
  ik.box('wood', x - 0.55, y + 2.06, zf, x + 0.55, y + 2.15, zf + face * 0.06, { color: o.frame });
  ik.boxC('chrome', x + face * 0.36, y + 0.98, zf + face * 0.08, 0.12, 0.03, 0.05, { color: '#c8ccd0' });
  if (!o.decor) return null;
  const p = panel(ik, x, y + 1.42, zf + face * 0.052, 0.84, 1.0, face > 0 ? 0 : PI, (g, W, Hh) => drawDoorDecor(g, W, Hh, o.decor), { bg: null, px: 400 });
  p.decor = o.decor; return p;
}

function dorm(ik, ctx, H) {
  const I = ctx.interiors;
  const r = rng(((H.seed | 0) + 11) * 2654435761), pick = (a) => a[Math.floor(r() * a.length)];
  const name = H.name || 'Residence Hall';
  const floors = clamp((H.floors | 0) || 4, 2, 30);
  const big = floors >= 6 || (H.area || 0) >= 1400 || (H.width || 0) >= 45;
  const F = clamp(2 + Math.floor(r() * Math.min(floors - 1, 11)), 2, floors);      // the floor you live on
  const Y1 = 3.8, CH = 2.8, GH = 3.4, hw = 12, LZ = 11, Lc = big ? 18 : 14;
  const PAL = pick(PALS), lobbyFloor = pick(['terrazzo', 'terrazzo2', 'tile', 'oak']), theme = pick(THEMES);
  const day = Math.floor(Date.now() / 864e5);
  const names = NAMES.slice().sort(() => r() - 0.5);
  const raName = names.pop(), mate = names.pop(), rival = names.pop();
  ik.ambient = { sky: '#fff4e6', ground: '#6b5d4c', k: 0.66, env: 0.62 };

  // ================================================================== GROUND: lobby, front desk, lounge
  rm(ik, -hw, 0, hw, LZ, { h: GH, floor: lobbyFloor, walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling',
    doors: { s: [[-1, 1, 2.4]], n: [[6.4, 8.0, 2.3], [2.5, 4.3, 2.3], [-0.85, 0.85, 2.2], [-9.5, -4.5, 2.6]] },
    windows: { s: [[-10.5, -2.6, 0.7, 2.9], [2.6, 10.5, 0.7, 2.9]] } });
  ik.entrance({ w: 2.0, h: 2.4 });
  ik.box('paint', -hw, 2.66, LZ - 0.02, hw, 3.02, LZ, { color: PAL.accent2 });
  sign(ik, name.toUpperCase(), 0, 2.84, LZ - 0.03, clamp(name.length * 0.26 + 0.8, 3, 9), 0.3, PI, { bg: PAL.accent2, fg: '#ffffff' });
  for (const x of [-8, -4, 0, 4, 8]) for (const z of [2.6, 6, 9.2]) ik.lightPanel(x, GH - 0.01, z, 1.2, 0.6);
  // front desk (on your left as you come in)
  ik.counter(7.0, 4.2, 4.6, PI / 2, { body: 'wood', bodyColor: PAL.door, top: 'marble', register: false });
  ik.counter(9.4, 6.75, 4.6, 0, { body: 'wood', bodyColor: PAL.door, top: 'marble', register: false, d: 0.5 });
  ik.shelf(11.6, 3.6, 4.4, -PI / 2, { kind: 'boxes', h: 2.3 });
  sign(ik, /private/i.test(H.sub || '') ? 'CONCIERGE' : 'FRONT DESK', 6.6, 2.75, 4.2, 2.6, 0.34, -PI / 2, { bg: PAL.accent2 });
  ik.box('matte', 6.58, 2.92, 2.9, 6.62, GH, 2.94, { color: '#333' }); ik.box('matte', 6.58, 2.92, 5.46, 6.62, GH, 5.5, { color: '#333' });
  ik.boxC('plastic', 6.78, 1.05, 2.6, 0.14, 0.2, 0.2, { color: '#1c1d20' });
  const tapLamp = glowMesh(ik, new THREE.BoxGeometry(0.03, 0.05, 0.14), '#ff8a1e', 6.7, 1.2, 2.6);
  ik.cyl('chrome', 6.85, 1.05, 5.3, 0.06, 0.07, 0.04, { color: '#d9b25a' }); ik.cyl('chrome', 6.85, 1.09, 5.3, 0.012, 0.012, 0.03, { color: '#d9b25a' });
  ik.boxC('plastic', 7.25, 1.05, 3.9, 0.42, 0.3, 0.05, { ry: PI / 2 + 0.2, color: '#17181b' });
  ik.npc(8.0, 4.2, { ry: -PI / 2, pose: 'serve', name: 'the front desk clerk', say: ['Tap your i-card on the reader, please.', 'Guests have to be signed in. Yes, even your mom.', 'Packages come in around three. The line starts at 2:59.', 'Locked out again? The first one is free. This is not your first.'] });
  let taps = 0, tapT = 0;
  ik.spot('dorm-tap', 6.15, 2.6, 'Tap your i-card', (g) => {
    taps++; const bad = taps % 4 === 2; tapLamp.material.color.set(bad ? '#ff2a1a' : '#3fe06a'); tapT = 1.8;
    blip(g, bad ? 220 : 1320, 0.12, bad ? 'square' : 'sine', 0.1);
    if (bad) toast(g, 'i-card reader', 'BEEP. "Please try again." You tap it exactly the same way and it works.');
    else { toast(g, name, any(['Green light. Welcome home.', 'Beep! You live here. Probably.', `Tapped in. Floor ${F} is waiting for you.`])); once(g, I, 'dorm.tap', 5, 'Tapped in'); }
  }, { r: 1.15 });
  const PKGS = ['a single phone charger in a box the size of a microwave', 'a care package from home: mostly socks, one very good cookie', 'a textbook you ordered in week two. It is week fourteen.', 'a box marked FRAGILE that rattles in a worrying way', "your roommate's twenty-kilo bag of rice. They owe you.", 'an air fryer. The housing contract has opinions about this.', 'twelve posters, for a room with wall space for two'];
  let pk = Math.floor(r() * PKGS.length);
  ik.spot('dorm-pkg', 6.15, 5.3, 'Ring for a package', (g) => {
    bell(g, 1568, 0.22);
    toast(g, 'Package pickup', `The clerk checks the shelf, then the other shelf, and comes back with ${PKGS[pk++ % PKGS.length]}.`, 5600);
    once(g, I, 'dorm.pkg', 8, 'Package picked up');
  }, { r: 1.2 });
  // lobby lounge (on your right)
  ik.box('fabric', -10.6, 0, 2.0, -4.4, 0.014, 8.6, { color: PAL.rug });
  ik.sofa(-7.5, 2.9, 2.6, 0, { color: PAL.sofa }); ik.sofa(-7.5, 7.7, 2.6, PI, { color: PAL.sofa });
  ik.sofa(-4.9, 5.3, 1.9, -PI / 2, { color: PAL.accent2 });
  ik.table(-7.5, 5.3, 1.5, 0.75, { h: 0.42, top: 'wood' });
  ik.boxC('plastic', -7.8, 0.42, 5.2, 0.34, 0.03, 0.26, { ry: 0.3, color: '#b7262b' }); ik.boxC('plastic', -7.15, 0.42, 5.4, 0.2, 0.05, 0.28, { ry: -0.4, color: '#f2efe8' });
  ik.boxC('plastic', -11.9, 1.25, 5.3, 0.07, 1.0, 1.7, { color: '#141518' });
  ik.screen('scores', -11.855, 1.75, 5.3, 1.58, 0.88, { ry: PI / 2 });
  ik.plant(-11.2, 1.0, { s: 1.2 }); ik.plant(-11.2, 9.9, { s: 1.1 }); ik.plant(11.2, 9.9, { s: 1.2 }); ik.plant(1.7, 0.7);
  ik.npc(-8.0, 2.95, { pose: 'sit', ry: 0, say: ['I came down here to study. That was two hours of people-watching ago.', 'The lobby TV gets one channel and it is always the score from last week.'] });
  ik.npc(-7.0, 7.65, { pose: 'read', ry: PI });
  ik.npc(-2, 2.5, { pose: 'walk', speed: 1.0, path: [[-2.5, 2.2], [1.2, 8.6], [4.6, 9.2], [1.0, 3.0]] });
  // the upright piano
  {
    const px = -2.75, pz = 10.6;
    ik.box('wood', px - 0.75, 0, pz - 0.25, px + 0.75, 1.22, pz + 0.3, { color: '#2a1c14', collide: true });
    ik.box('wood', px - 0.72, 0.62, pz - 0.5, px + 0.72, 0.72, pz - 0.25, { color: '#2a1c14' });
    ik.box('plastic', px - 0.66, 0.72, pz - 0.48, px + 0.66, 0.74, pz - 0.3, { color: '#f6f3ea' });
    for (let k = 0; k < 26; k++) if (![2, 6].includes(k % 7)) ik.box('plastic', px - 0.63 + k * 0.05, 0.74, pz - 0.4, px - 0.6 + k * 0.05, 0.755, pz - 0.3, { color: '#111' });
    ik.box('wood', px - 0.45, 0, pz - 1.15, px + 0.45, 0.46, pz - 0.82, { color: '#2a1c14', collide: [0, 0.46] });
    ik.poster(px, 1.95, LZ - 0.03, 0.9, 0.62, PI, { title: 'PLAY ME', sub: 'quietly after 11', colors: [PAL.accent2, PAL.accent, '#f4ead8'] });
    const TUNE = [659, 784, 880, 784, 659, 587, 523, 587, 659, 784, 1047, 880, 784, 659, 587, 523]; let ni = 0;
    ik.spot('dorm-piano', px, pz - 1.3, 'Play the lobby piano', (g) => {
      bell(g, TUNE[ni % TUNE.length], 0.22); ni++;
      if (ni === TUNE.length) { toast(g, 'Lobby piano', 'The whole lobby pretends not to listen. Someone claps anyway.'); once(g, I, 'dorm.piano', 8, 'Lobby recital'); }
    }, { r: 1.0 });
  }
  // bulletin board between the stair door and the mail room
  panel(ik, 5.35, 1.6, LZ - 0.03, 1.5, 1.1, PI, (g, W, Hh) => {
    g.fillStyle = '#b98d5a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c9a36d'; g.fillRect(8, 8, W - 16, Hh - 16);
    const fly = [['FLOOR MEETING', 'ask your RA', '#fff6c9'], ['LOST', 'one grey sock. beloved.', '#ffffff'], ['QUIET HOURS', '11 pm to 8 am', '#cfe6ff'], ['BROOMBALL', 'sign-ups at the desk', '#ffd9c4'], ['MOVIE NIGHT', 'floor lounge, Friday', '#dff5d0'], ['FREE', 'couch. you carry it.', '#f1dcff']];
    fly.forEach(([t, s, c], i) => { const x = 18 + (i % 3) * (W - 36) / 3, y = 18 + Math.floor(i / 3) * (Hh - 36) / 2, w = (W - 36) / 3 - 10, h = (Hh - 36) / 2 - 10;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(((i * 37) % 7 - 3) * 0.012); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#1d2733'; g.textAlign = 'center'; g.font = `800 ${Hh * 0.062}px ${SANS}`; g.fillText(t, 0, -h * 0.18); g.font = `500 ${Hh * 0.045}px ${SANS}`; wrapText(g, s, 0, h * 0.12, w * 0.9, Hh * 0.055);
      g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -h / 2 + 8, 5, 0, PI * 2); g.fill(); g.restore(); });
  }, { px: 300 });

  // ================================================================== GROUND: mail room
  rm(ik, 5.2, 11.2, hw, 17.8, { h: GH, noWalls: 's', floor: 'tile', walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling' });
  panel(ik, hw - 0.02, 1.45, 14.5, 5.6, 1.75, -PI / 2, (g, W, Hh) => {
    g.fillStyle = '#5c4a2c'; g.fillRect(0, 0, W, Hh);
    const cols = 24, rows = 7, cw = W / cols, ch = Hh / rows, q = rng((H.seed | 0) + 5);
    for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) {
      const v = 150 + Math.floor(q() * 40); g.fillStyle = `rgb(${v + 30},${v},${Math.floor(v * 0.45)})`; g.fillRect(b * cw + 2, a * ch + 2, cw - 4, ch - 4);
      g.fillStyle = '#3a2d14'; g.font = `700 ${ch * 0.3}px ${SANS}`; g.textAlign = 'center'; g.fillText(String(100 + a * cols + b), b * cw + cw / 2, a * ch + ch * 0.32);
      g.beginPath(); g.arc(b * cw + cw / 2, a * ch + ch * 0.68, ch * 0.09, 0, PI * 2); g.fill();
      if (q() < 0.08) { g.fillStyle = '#ffe14a'; g.fillRect(b * cw + cw * 0.2, a * ch + ch * 0.5, cw * 0.6, ch * 0.3); }
    }
  }, { px: 256 });
  sign(ik, 'MAIL ROOM', 7.2, 2.5, 11.22, 1.5, 0.26, 0, { bg: PAL.accent2 });
  ik.table(8.4, 14.6, 1.8, 0.9, { top: 'wood' });
  { const q = rng((H.seed | 0) + 91); for (let k = 0; k < 6; k++) { const s = 0.2 + q() * 0.25; ik.boxC('matte', 7.7 + q() * 1.4, 0.74, 14.3 + q() * 0.6, s, 0.12 + q() * 0.2, s * 0.8, { ry: q(), color: ['#b48a5a', '#c9a36d', '#a07a4d'][k % 3] }); } }
  for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) ik.box('metal', 5.6 + k * 0.92, 0.1 + j * 0.62, 17.25, 6.46 + k * 0.92, 0.66 + j * 0.62, 17.8, { color: ['#2e6da4', '#e8632a', '#8a8f96'][(k + j) % 3] });
  ik.solidBox(5.5, 17.2, 9.4, 17.8, 0, 2);
  sign(ik, 'PACKAGE LOCKERS', 7.4, 2.25, 17.78, 2.6, 0.26, PI, { bg: '#26282c' });
  ik.bin(5.7, 12.0, { color: '#2e6da4' });
  const MAIL = ['A flyer from a club you signed up for on Quad Day and never attended. They have not given up on you.', 'A postcard from home. The dog signed it.', 'Empty. As is tradition.', 'A package slip! For your neighbour. Wrong box.', 'A credit card offer addressed to "Current Resident or Squirrel".', 'The receipt for your replacement i-card. You found the old one yesterday.'];
  let mi = Math.floor(r() * MAIL.length);
  ik.spot('dorm-mail', 11.0, 14.5, 'Check your mailbox', (g) => { blip(g, 600, 0.05, 'square', 0.05); toast(g, 'Mailbox ' + (100 + (H.seed | 0) % 160), MAIL[mi++ % MAIL.length], 5200); once(g, I, 'dorm.mail', 5, 'Checked the mail'); }, { r: 1.3 });

  // ================================================================== GROUND: vending and (big halls) late-night snack bar
  rm(ik, -hw, 11.2, -1.75, 17.8, { h: GH, noWalls: 's', floor: 'checker', walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling' });
  vending(ik, -11.55, 12.6, PI / 2, { color: '#1f2a44' });
  vending(ik, -11.55, 13.7, PI / 2, { color: '#7a1f2b' });
  ik.boxC('metal', -11.55, 0, 14.8, 0.8, 1.85, 0.95, { color: '#1757a6', collide: true });
  ik.text('', -11.14, 1.0, 14.8, { w: 0.82, h: 1.5, ry: PI / 2, bg: '#1757a6', glow: 1.1, lines: ['COLD', 'DRINKS', ''], size: 0.2 });
  sign(ik, 'VENDING ROULETTE: IT MIGHT WORK', -11.97, 2.3, 13.2, 3.0, 0.26, PI / 2, { bg: '#26282c', fg: PAL.accent });
  ik.roundTable(-4.3, 13.4, 0.5); ik.chair(-4.3, 12.6, 0); ik.chair(-4.3, 14.2, PI); ik.chair(-3.5, 13.4, -PI / 2);
  ik.roundTable(-8.2, 13.2, 0.5); ik.chair(-8.2, 12.4, 0); ik.chair(-9.0, 13.2, PI / 2);
  ik.npc(-4.3, 12.6, { pose: 'sit', ry: 0, say: ['The left machine owes me three acorns and an apology.', 'Shake it? No. Well. Maybe press E again.'] });
  const drop = glowMesh(ik, new THREE.BoxGeometry(0.03, 0.14, 0.1), '#f2b134', -11.11, 1.6, 12.73); drop.visible = false;
  const vend = { t: 0, mode: null, stuck: false, n: 0 };
  ik.spot('dorm-vend', -10.55, 12.6, 'Try the snack machine (1 acorn)', (g) => {
    if (vend.t > 0) return;
    charge(g, 1); vend.n++;
    const q = Math.random(); drop.material.color.set(any(['#f2b134', '#d9412b', '#3b7dd8', '#2e9e5b']));
    vend.mode = vend.stuck ? 'double' : q < 0.05 ? 'jackpot' : q < 0.27 ? 'stuck' : q < 0.37 ? 'eaten' : q < 0.5 ? 'change' : 'snack';
    vend.t = vend.mode === 'eaten' || vend.mode === 'change' ? 0.6 : 1.4; drop.visible = vend.mode !== 'eaten' && vend.mode !== 'change';
    blip(g, 300, 0.25, 'sawtooth', 0.05);
  }, { r: 1.15 });
  const SNACKS = ['Hot crunchy things', 'A granola bar (2019 vintage)', 'Gummy squirrels', 'Trail mix (all raisins)', 'Cheese crackers', 'A cookie the size of your face', 'Mystery jerky'];
  const vendDone = (g) => {
    const m = vend.mode; vend.stuck = m === 'stuck';
    if (m === 'snack') { toast(g, 'Snack machine', `Clunk. ${any(SNACKS)}. Dinner is served.`); give(g, 2, 'Snack'); }
    else if (m === 'stuck') toast(g, 'Snack machine', 'It is stuck. Dangling. Mocking you. Try again?');
    else if (m === 'double') { toast(g, 'Snack machine', 'The stuck one drops and takes a friend with it. Two snacks!'); give(g, 4, 'Double snack'); once(g, I, 'dorm.vend2', 8, 'Beat the snack machine'); }
    else if (m === 'eaten') toast(g, 'Snack machine', 'The machine takes your acorn and says nothing. It hums, smugly.');
    else if (m === 'change') { toast(g, 'Snack machine', 'No snack, but the coin return coughs up three acorns that were never yours.'); give(g, 3, 'Coin return'); }
    else { toast(g, 'JACKPOT', 'Every spiral turns at once. It rains snacks. A crowd forms. You are a legend on this floor.', 6000); give(g, 12, 'Snack jackpot'); once(g, I, 'dorm.jackpot', 15, 'Vending jackpot'); bell(g, 1047, 0.25); }
    drop.visible = false;
  };
  if (big) {
    ik.counter(-6.2, 16.3, 5.2, 0, { body: 'wood', bodyColor: PAL.accent2, top: 'marble' });
    ik.menuBoard(-6.2, 2.5, 17.78, 4.6, 1.25, 'LATE NIGHT', [['Mozzarella sticks', '5'], ['Quesadilla', '6'], ['Chicken tenders', '7'], ['Milkshake', '4'], ['Pizza slice', '3'], ['Curly fries', '4'], ['Breakfast sandwich', '5'], ['Open till 1 am', '']], PI, { accent: PAL.accent });
    ik.npc(-6.2, 17.2, { pose: 'serve', ry: PI, name: 'the late-night cook', say: ['Order at the counter. Your number gets called. Probably.', 'We close at one. The fryer never truly sleeps.'] });
    ik.boxC('metal', -8.2, 1.05, 16.4, 0.5, 0.35, 0.4, { color: '#c9ced4' }); ik.boxC('glow', -8.2, 1.4, 16.4, 0.4, 0.04, 0.3, { color: new THREE.Color('#ff9a4a').multiplyScalar(2) });
    const ORD = ['mozzarella sticks', 'a quesadilla the size of a hubcap', 'chicken tenders and curly fries', 'a milkshake at 1 am, as nature intended', 'a slice of pizza, folded', 'a breakfast sandwich (it is not breakfast)'];
    let on = 40 + Math.floor(r() * 50), oi = 0;
    ik.spot('dorm-snackbar', -6.2, 15.5, 'Order late-night food', (g) => { on++; blip(g, 990, 0.08, 'sine', 0.08); toast(g, `Order ${on}!`, `You get ${ORD[oi++ % ORD.length]}. ${isNight() ? 'The line behind you is thirty people deep.' : 'No line. Come back after midnight for the full experience.'}`, 5200); once(g, I, 'dorm.latenight', 8, 'Late-night snack'); }, { r: 1.3 });
  } else {
    ik.counter(-6.2, 17.3, 3.2, 0, { body: 'wood', bodyColor: PAL.door, top: 'marble', register: false, h: 0.92, d: 0.6 });
    ik.boxC('plastic', -6.9, 0.92, 17.35, 0.5, 0.3, 0.38, { color: '#e9e9e9' }); ik.boxC('plastic', -7.0, 0.97, 17.15, 0.28, 0.2, 0.01, { color: '#15161a' });
    ik.poster(-6.2, 2.1, 17.78, 1.2, 0.8, PI, { title: 'MICROWAVE RULES', sub: 'no fish. we mean it.', colors: ['#f4ead8', PAL.accent, PAL.accent2] });
  }

  // ================================================================== the stairs and the lift
  ik.wall('plaster', 1.75, 11.2, 1.75, 18.0, 0, Y1 + CH, { color: PAL.wall });
  ik.wall('plaster', 4.95, 11.2, 4.95, 18.0, 0, Y1 + CH, { color: PAL.wall });
  ik.floor('terrazzo2', 1.85, 11.2, 4.85, 11.95, 0);
  ik.stairs(2.0, 11.9, 4.7, 17.9, 0, Y1, '+z', { mat: 'terrazzo2' });
  ik.ceiling('ceiling', 1.85, 11.2, 4.85, 18, Y1 + CH);
  ik.wall('plaster', 1.85, 11.1, 4.85, 11.1, GH, Y1 + CH, { color: PAL.wall });
  sign(ik, `STAIRS  ·  FLOOR ${F}`, 3.4, 2.5, 11.22, 1.5, 0.24, 0, { bg: '#1f6b3a' });
  sign(ik, `FLOOR ${F}`, 1.86, Y1 + 1.2, 15.5, 1.4, 0.4, PI / 2, { bg: PAL.accent2 });
  ik.lightPanel(3.35, Y1 + CH - 0.01, 14.5, 1.2, 0.4);
  // lift car, ground and upstairs (the same car: riding it carries you between the two)
  const CARW = '#c5c9ce';
  rm(ik, -1.3, 11.2, 1.3, 13.5, { h: 2.5, noWalls: 's', floor: 'tile', walls: 'metal', wallColor: CARW, ceil: 'ceiling' });
  rm(ik, -1.3, 11.2, 1.3, 13.5, { y: Y1, h: 2.5, floor: 'tile', walls: 'metal', wallColor: CARW, ceil: 'ceiling', slab: 0.3, doors: { n: [[-0.85, 0.85, 2.2]] } });
  for (const y of [0, Y1]) {
    ik.lightPanel(0, y + 2.49, 12.35, 1.2, 1.0, { k: 2.4 });
    ik.tube('chrome', [-1.25, y + 0.95, 11.5], [-1.25, y + 0.95, 13.2], 0.022); ik.tube('chrome', [1.25, y + 0.95, 11.5], [1.25, y + 0.95, 13.2], 0.022);
    panel(ik, 1.285, y + 1.3, 12.9, 0.3, 0.62, -PI / 2, (g, W, Hh) => {
      g.fillStyle = '#2b2e33'; g.fillRect(0, 0, W, Hh); g.textAlign = 'center'; g.font = `700 ${Hh * 0.07}px ${SANS}`;
      const n = Math.min(floors, 12); for (let k = 0; k < n; k++) { const cx = W * (0.3 + (k % 2) * 0.4), cy = Hh * (0.9 - Math.floor(k / 2) * 0.13); g.fillStyle = k + 1 === F ? '#ff8a1e' : k === 0 ? '#3fe06a' : '#9aa0a6'; g.beginPath(); g.arc(cx, cy, W * 0.13, 0, PI * 2); g.fill(); g.fillStyle = '#16181b'; g.fillText(k === 0 ? 'L' : String(k + 1), cx, cy + 1); }
    }, { px: 256 });
  }
  const liftMat = new THREE.MeshStandardMaterial({ color: '#b4b9bf', metalness: 0.85, roughness: 0.32 });
  const mkDoors = (z, y) => { const a = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.2, 0.05), liftMat); m.position.set(s * 0.43, y + 1.1, z); ik.root.add(m); return m; }); return (open) => { a[0].position.x = -0.43 - 0.84 * open; a[1].position.x = 0.43 + 0.84 * open; }; };
  const doors0 = mkDoors(11.1, 0), doors1 = mkDoors(13.6, Y1);
  const drawInd = (n, dir) => (g, W, Hh) => { g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#ff8a1e'; g.textAlign = 'center'; g.font = `800 ${Hh * 0.7}px ${SANS}`; g.fillText(n <= 1 ? 'L' : String(n), W * 0.6, Hh * 0.54);
    if (dir) { g.beginPath(); const x = W * 0.22, y = Hh * 0.5, s = Hh * 0.22 * dir; g.moveTo(x, y - s); g.lineTo(x + Hh * 0.2, y + s); g.lineTo(x - Hh * 0.2, y + s); g.closePath(); g.fill(); } };
  const ind0 = panel(ik, 0, 2.42, LZ - 0.03, 0.6, 0.26, PI, drawInd(1, 0), { glow: 1.5, px: 96 });
  const ind1 = panel(ik, 0, Y1 + 2.42, 13.73, 0.6, 0.26, 0, drawInd(1, 0), { glow: 1.5, px: 96 });
  const lift = { ride: null, o0: 0, o1: 0, shown: 1, dir: 0, rides: 0 };
  const showFloor = (n, dir) => { if (n === lift.shown && dir === lift.dir) return; lift.shown = n; lift.dir = dir; ind0.redraw(drawInd(n, dir)); ind1.redraw(drawInd(n, dir)); };
  const ride = (up) => (g) => { if (lift.ride) return; lift.ride = { t: 0, up, T: 1.1 + 0.22 * Math.min(F, 10), fromY: up ? 0 : Y1 }; blip(g, 520, 0.1, 'sine', 0.08); };
  ik.spot('dorm-lift-up', 0, 12.45, `Ride the lift to floor ${F}`, ride(true), { r: 1.0 });
  ik.spot('dorm-lift-down', 0, 12.45, 'Ride the lift to the lobby', ride(false), { r: 1.0, y: Y1 });

  // ================================================================== UPSTAIRS: the floor you live on
  // walkable area (everything but the stairwell), so door thresholds never drop you through the floor
  ik.floorZone([[-Lc - 0.3, 17.75], [Lc + 0.3, 17.75], [Lc + 0.3, 26], [-Lc - 0.3, 26]], Y1);
  ik.floorZone([[-Lc - 0.3, 11.2], [1.7, 11.2], [1.7, 17.8], [-Lc - 0.3, 17.8]], Y1);
  ik.floorZone([[5.0, 12.4], [Lc + 0.3, 12.4], [Lc + 0.3, 17.8], [5.0, 17.8]], Y1);
  const up = { y: Y1, h: CH, walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling', slab: 0.3 };
  // lift lobby
  rm(ik, -1.5, 13.7, 1.5, 17.8, { ...up, noWalls: 'sn', floor: 'carpet', floorColor: PAL.carpet });
  panel(ik, -1.49, Y1 + 1.55, 15.8, 1.7, 1.0, PI / 2, (g, W, Hh) => {
    g.fillStyle = PAL.accent2; g.fillRect(0, 0, W, Hh); g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.font = `800 ${Hh * 0.3}px ${SANS}`; g.fillText(`FLOOR ${F}`, W / 2, Hh * 0.28);
    g.fillStyle = PAL.accent; g.font = `700 ${Hh * 0.13}px ${MARK}`; g.fillText(`"${theme}"`, W / 2, Hh * 0.56);
    g.fillStyle = '#ffffff'; g.font = `500 ${Hh * 0.085}px ${SANS}`; g.fillText('← lounge · study room      bathroom · laundry →', W / 2, Hh * 0.8);
  }, { px: 256 });
  ik.plant(1.1, 17.2, { y: Y1 });
  // the corridor
  const nOpen = [[-0.5, 0.5, 2.15], [-Lc + 1.3, -Lc + 2.4, 2.15]];
  const sOpen = [[-7.6, -5.0, 2.4], [-1.2, 1.2, 2.4], [2.3, 4.4, 2.3], [6.8, 7.8, 2.15], [11.2, 12.3, 2.15]];
  rm(ik, -Lc, 18, Lc, 20.2, { ...up, floor: 'carpet', floorColor: PAL.carpet, doors: { n: nOpen, s: sOpen }, windows: { e: [[18.5, 19.7, 0.9, 2.2]] } });
  for (let x = -Lc + 2; x < Lc; x += 4) ik.lightPanel(x + 2 > Lc ? x : x + 1.0, Y1 + CH - 0.01, 19.1, 1.2, 0.3, { k: 2.6 });
  const stripe = (ops, z0, z1) => { let x = -Lc; for (const [a, b] of ops.map(o => [Math.min(o[0], o[1]), Math.max(o[0], o[1])]).sort((p, q) => p[0] - q[0]).concat([[Lc, Lc]])) { if (a - x > 0.05) ik.box('paint', x, Y1 + 0.86, z0, a, Y1 + 0.94, z1, { color: PAL.accent }); x = b; } };
  stripe(nOpen, 20.185, 20.2); stripe(sOpen, 18.0, 18.015);
  sign(ik, 'QUIET HOURS  11 PM – 8 AM', 9.4, Y1 + 1.9, 18.02, 1.9, 0.3, 0, { bg: '#26282c', fg: '#ffe14a' });
  sign(ik, 'EXIT', 3.35, Y1 + 2.5, 18.03, 0.5, 0.2, 0, { bg: '#0d3d1e', fg: '#7dff9a', glow: 1.6 });
  ik.cyl('plastic', -1.6, Y1 + 0.5, 18.12, 0.07, 0.07, 0.45, { color: '#c62828' });
  // the doors: each with name tags and a whiteboard
  const INK = ['#0d2f8f', '#a01313', '#0f4a17', '#4a0f78', '#111111'], TAGC = [PAL.accent, PAL.accent2, '#2e9e5b', '#d9412b', '#3b7dd8', '#7a3fa0'];
  const boards = [];
  let num = F * 100 + 1 + Math.floor(r() * 6);
  const mkDecor = (ra) => ({ num: String(num++), names: ra ? ['RA ' + raName] : [names.pop() || 'Sam', names.pop() || 'Alex'], shape: Math.floor(r() * 4), colors: [TAGC[Math.floor(r() * TAGC.length)], TAGC[Math.floor(r() * TAGC.length)]], ink: pick(INK), ink2: pick(INK), tilt: (r() - 0.5) * 0.12, note: NOTES[Math.floor(r() * 1e6 + day) % NOTES.length], note2: r() < 0.3 ? pick(['<3', 'lol', 'same', '+1', 'ok but why']) : '', ra, dial: Math.floor(r() * 6) });
  let raPanel = null;
  for (let x = -Lc + 2; x < Lc; x += 4) {
    if (x === -Lc + 2 || Math.abs(x) < 0.1) continue;
    const ra = x === -4, p = closedDoor(ik, x, 20.2, -1, Y1, { color: PAL.door, frame: '#efe9dd', decor: mkDecor(ra) });
    if (ra) raPanel = p; else boards.push(p);
  }
  for (const x of big ? [-16, 16] : []) boards.push(closedDoor(ik, x, 18.0, 1, Y1, { color: PAL.door, frame: '#efe9dd', decor: mkDecor(false) }));
  const myDecor = { ...mkDecor(false), names: ['You', mate], note: 'welcome home!' };
  const myBoard = panel(ik, 1.02, Y1 + 1.42, 20.19, 0.84, 1.0, PI, (g, W, Hh) => drawDoorDecor(g, W, Hh, myDecor), { bg: null, px: 400 });
  const MYNOTES = ['I-L-L !', 'out. feed the fish (we have no fish)', 'will trade notes for snacks', 'knock twice if you are pizza', 'gone to class. really.'];
  let mn = 0;
  ik.spot('dorm-board', 1.0, 19.6, 'Write on your whiteboard', (g) => {
    myDecor.note = MYNOTES[mn % MYNOTES.length]; myDecor.note2 = mn % MYNOTES.length === 0 ? 'I-N-I !!' : ''; mn++; myBoard.redraw();
    blip(g, 1800, 0.05, 'triangle', 0.04); toast(g, 'Whiteboard', myDecor.note2 ? 'You write I-L-L. Before the marker is capped, someone has added I-N-I.' : `You write: "${myDecor.note}"`, 3200);
    once(g, I, 'dorm.board', 5, 'Left a note');
  }, { r: 0.9, y: Y1 });
  // the RA
  const raIdx = ik.npcs.length;
  ik.npc(-4.0, 19.85, { y: Y1, ry: PI, name: 'RA ' + raName });
  const meet = { t: -1, said: 0, talks: 0 };
  const RAL = ['Hey! My door is always open. Well, it is closed. But knock.', 'Quiet hours start at eleven. Courtesy hours are always.', 'Want a floor meeting? Ask me again and I will call one. There will be pizza.'];
  ik.spot('dorm-ra', -4.0, 19.3, `Talk to RA ${raName}`, (g) => {
    if (meet.t >= 0) return toast(g, 'RA ' + raName, 'Meeting is in the lounge. Go, go, go.');
    if (meet.talks % 3 === 2) { meet.t = 0; meet.said = 0; if (raPanel) { raPanel.decor.dial = 5; raPanel.redraw(); } toast(g, 'FLOOR MEETING', `RA ${raName} knocks on every door. "Lounge! Two minutes! There is pizza!"`, 4600); blip(g, 880, 0.2, 'triangle', 0.1); }
    else toast(g, 'RA ' + raName, RAL[meet.talks % 3]);
    meet.talks++;
  }, { r: 1.4, y: Y1 });
  ik.npc(6, 19.4, { y: Y1, pose: 'walk', speed: 1.1, path: [[-Lc + 1.5, 18.7], [Lc - 1.5, 18.7]] });

  // ---- your room: a lofted double
  const roomWall = pick(['#efe7d8', '#e6ebe4', '#ebe6ee', '#e8ecf1']);
  rm(ik, -2, 20.4, 2, 25.6, { ...up, wallColor: roomWall, noWalls: 's', floor: pick(['oak', 'carpet', 'tile']), floorColor: undefined, windows: { n: [[-0.9, 0.9, 0.95, 2.25]] } });
  ik.box('wood', -0.55, Y1, 20.42, -0.5, Y1 + 2.06, 21.3, { color: PAL.door });
  const duv = [pick(['#3d5a80', '#7a1f2b', '#2f5d4a', '#5d3a7a', '#e8632a']), pick(['#8fb8de', '#f2b134', '#c9d6c2', '#f1a7b5', '#3a3f47'])];
  loftBed(ik, 1.0, 22.3, 1.96, 24.4, Y1, { duvet: duv[0], open: 'x0' });
  loftBed(ik, -1.96, 22.3, -1.0, 24.4, Y1, { duvet: duv[1], open: 'x1' });
  ik.desk(1.62, 23.5, PI / 2, { y: Y1, w: 1.3, d: 0.6 });
  ik.desk(-1.62, 23.5, -PI / 2, { y: Y1, w: 1.3, d: 0.6, chair: false });
  ik.chair(-1.12, 23.5, -PI / 2, { y: Y1 });
  ik.npc(-1.12, 23.5, { y: Y1, pose: 'type', ry: -PI / 2, name: 'your roommate ' + mate, say: ['Hey roomie. I borrowed your charger. And your snacks. And then the charger again.', 'Lab report due at 11:59. Do not perceive me.', 'If you nap in my loft again I am telling the RA.'] });
  ik.box('wood', 1.2, Y1, 20.5, 1.97, Y1 + 2.0, 21.1, { color: '#b98d5a', collide: true }); ik.box('chrome', 1.56, Y1 + 0.9, 20.49, 1.6, Y1 + 1.1, 20.5, {});
  ik.box('plastic', 1.42, Y1, 21.3, 1.95, Y1 + 0.85, 21.85, { color: '#1b1c1f', collide: true });
  ik.box('plastic', 1.5, Y1 + 0.85, 21.36, 1.94, Y1 + 1.13, 21.8, { color: '#e9e9e9' }); ik.box('plastic', 1.49, Y1 + 0.9, 21.4, 1.5, Y1 + 1.08, 21.68, { color: '#15161a' });
  ik.box('wood', -1.97, Y1, 20.5, -1.2, Y1 + 1.1, 21.1, { color: '#b98d5a', collide: true });
  clothesPile(ik, -1.45, Y1, 21.7, 1.0, H.seed | 0);
  ik.box('fabric', -0.85, Y1, 22.0, 0.85, Y1 + 0.012, 24.8, { color: pick(['#27406a', '#7a3a2a', '#33574a', '#4a3360', '#3a3f47']) });
  ik.shelf(0, 25.36, 1.3, PI, { y: Y1, h: 0.9, kind: 'books', levels: 2, frame: '#b98d5a' });
  ik.plant(0.4, 25.35, { y: Y1 + 0.9, s: 0.45 });
  const POST = [['CORN', 'it is everywhere'], ['THE SQUIRRELS', 'live on the Quad'], ['8 AM', 'never again'], ['MORROW PLOTS', 'do not shade the corn'], ['I-L-L', 'I-N-I'], ['BUS 22', 'a survival story'], ['FINALS', 'we ride at dawn'], ['QUAD DAY', 'free pens forever']];
  const pc = [[PAL.accent2, PAL.accent, '#f4ead8'], ['#1d1f21', '#f2b134', '#ffffff'], ['#7a1f2b', '#f4ead8', '#ffffff'], ['#2f5d4a', '#f2c230', '#ffffff']];
  const ps = POST.slice().sort(() => r() - 0.5);
  ik.poster(1.975, Y1 + 1.75, 21.55, 0.6, 0.85, -PI / 2, { title: ps[0][0], sub: ps[0][1], colors: pc[Math.floor(r() * 4)] });
  ik.poster(-1.975, Y1 + 1.75, 21.2, 0.6, 0.85, PI / 2, { title: ps[1][0], sub: ps[1][1], colors: pc[Math.floor(r() * 4)] });
  ik.poster(1.45, Y1 + 1.6, 25.575, 0.6, 0.85, PI, { title: ps[2][0], sub: ps[2][1], colors: pc[Math.floor(r() * 4)] });
  ik.poster(-1.45, Y1 + 1.6, 25.575, 0.6, 0.85, PI, { title: ps[3][0], sub: ps[3][1], colors: pc[Math.floor(r() * 4)] });
  const yL = Y1 + 2.5;
  const fairy = stringLights(ik, [[-1.97, yL, 21.2], [-1.97, yL, 25.57], [1.97, yL, 25.57], [1.97, yL, 21.2]]);
  ik.spot('dorm-fairy', 0.55, 21.0, 'Flip the string lights', (g) => { fairy.set(!fairy.on); blip(g, fairy.on ? 1200 : 700, 0.05, 'square', 0.05); toast(g, 'String lights', fairy.on ? 'Cozy mode: on. This is technically a fire code grey area.' : 'Off. The room looks like a room again.', 2800); }, { r: 0.8, y: Y1 });
  const FRIDGE = ['Half a deep-dish pizza from Green Street. A treasure. Your roommate has written their name on the box.', 'Three energy drinks and one sad carrot.', 'A water filter jug with no filter in it. It is just a jug.', 'Dining hall cookies, wrapped in a napkin like contraband.', 'Milk. The date says last month. You close the fridge gently.'];
  let fi = Math.floor(r() * 5);
  ik.spot('dorm-fridge', 0.95, 21.6, 'Open the mini fridge', (g) => { blip(g, 240, 0.1, 'sine', 0.06); toast(g, 'Mini fridge', FRIDGE[fi++ % FRIDGE.length], 4600); }, { r: 0.75, y: Y1 });
  let pokes = 0;
  ik.spot('dorm-pile', -0.95, 21.7, 'Dig through the laundry pile', (g) => {
    pokes++;
    if (pokes === 1) toast(g, 'Laundry pile', 'The pile shifts. Something in there is still damp.');
    else if (pokes === 2) toast(g, 'Laundry pile', 'You find a hoodie you thought you lost in September.');
    else if (pokes === 3) { toast(g, 'Laundry pile', 'Under it all: the grey sock from the LOST flyer in the lobby. Reunited.', 5000); once(g, I, 'dorm.sock', 12, 'Found the lost sock'); }
    else toast(g, 'Laundry pile', 'The pile has reached structural maturity. Best not to disturb it.');
  }, { r: 0.8, y: Y1 });
  ik.spot('dorm-nap', 0, 23.4, 'Nap in your loft', (g) => { toast(g, 'Nap', any(['You nap for twenty minutes. It was three hours.', 'You lie down "just for a second". The ceiling has a glow-in-the-dark star someone left in 2011.', 'Power nap. You wake up not knowing what year it is.']), 4600); once(g, I, 'dorm.nap', 5, 'Loft nap'); }, { r: 0.8, y: Y1 });

  // ---- the study room (east end)
  const sx0 = -Lc + 0.2, sx1 = -Lc + 3.8, scx = (sx0 + sx1) / 2;
  rm(ik, sx0, 20.4, sx1, 25.4, { ...up, noWalls: 's', floor: 'carpet', floorColor: PAL.carpet2, windows: { n: [[sx0 + 0.8, sx1 - 0.8, 0.95, 2.25]] } });
  sign(ik, 'STUDY ROOM', scx + 0.05, Y1 + 2.32, 20.18, 1.2, 0.22, PI, { bg: PAL.accent2 });
  ik.table(scx, 23.2, 1.2, 2.3, { y: Y1 });
  for (const [dx, dz, ry] of [[-0.95, -0.5, PI / 2], [-0.95, 0.5, PI / 2], [0.95, -0.5, -PI / 2], [0.95, 0.5, -PI / 2]]) ik.chair(scx + dx, 23.2 + dz, ry, { y: Y1 });
  ik.npc(scx - 0.95, 22.7, { y: Y1, pose: 'read', ry: PI / 2, say: ['Shh.', 'Quiet hours are for the hallway. Panic hours are in here.', 'Do you understand eigenvalues? Blink twice if no.'] });
  ik.npc(scx + 0.95, 23.7, { y: Y1, pose: 'type', ry: -PI / 2 });
  ik.boxC('plastic', scx + 0.4, Y1 + 0.74, 23.7, 0.24, 0.015, 0.34, { color: '#9aa0a6' }); ik.boxC('plastic', scx + 0.27, Y1 + 0.75, 23.7, 0.015, 0.22, 0.34, { color: '#9aa0a6' });
  ik.boxC('plastic', scx - 0.3, Y1 + 0.74, 22.8, 0.3, 0.05, 0.22, { ry: 0.3, color: '#7a1f2b' }); ik.boxC('plastic', scx - 0.2, Y1 + 0.74, 23.4, 0.3, 0.03, 0.22, { ry: -0.2, color: '#13294b' });
  ik.whiteboard(sx0 + 0.03, Y1 + 1.5, 23.2, 2.2, 1.1, PI / 2, { lines: ['EXAM 2: Thursday (!!)', 'F = ma  (probably)', 'office hours Tue 3 to 5', 'who has the study guide', 'do NOT erase'] });
  const STUDY = ['You read one page. You have read this page before.', 'You highlight a sentence. Then the whole paragraph. Then the page.', 'Something clicks. It is the radiator.', 'You finally get it. You could teach this. Do not ask you to teach this.'];
  let st = 0;
  ik.spot('dorm-study', scx, 21.5, 'Study for ten minutes', (g) => { toast(g, 'Study room', STUDY[Math.min(st, 3)]); st++; if (st === 4) once(g, I, 'dorm.study', 10, 'Actually studied'); }, { r: 1.0, y: Y1 });

  // ---- the floor lounge: TV, kitchenette and the ping-pong table
  rm(ik, -13.8, 12.6, -1.9, 17.8, { ...up, noWalls: 'n', floor: 'carpet', floorColor: PAL.carpet2, windows: { s: [[-13, -9.3, 0.95, 2.3], [-8.3, -4.6, 0.95, 2.3]] } });
  for (const x of [-11, -7.5, -4]) ik.lightPanel(x, Y1 + CH - 0.01, 15.2, 1.2, 0.6);
  const TY = Y1 + 0.76, tx0 = -11.97, tx1 = -9.23;
  ik.box('paint', tx0, TY - 0.04, 14.24, tx1, TY, 15.76, { color: '#1f5fa8' });
  ik.box('paint', tx0, TY, 14.99, tx1, TY + 0.002, 15.01, { color: '#ffffff' }); ik.box('paint', tx0, TY, 14.24, tx1, TY + 0.002, 14.27, { color: '#ffffff' }); ik.box('paint', tx0, TY, 15.73, tx1, TY + 0.002, 15.76, { color: '#ffffff' });
  ik.box('matte', -10.61, TY, 14.16, -10.59, TY + 0.15, 15.84, { color: '#e8e8e8' });
  for (const [lx, lz] of [[tx0 + 0.3, 14.5], [tx1 - 0.3, 14.5], [tx0 + 0.3, 15.5], [tx1 - 0.3, 15.5]]) ik.boxC('metal', lx, Y1, lz, 0.05, 0.72, 0.05, { color: '#2b2d30' });
  ik.solidBox(tx0, 14.24, tx1, 15.76, Y1, Y1 + 0.8);
  const oppIdx = ik.npcs.length;
  ik.npc(-12.8, 15.0, { y: Y1, ry: PI / 2, name: rival, say: ['Ping-pong? Stand at the far end and press E right as the ball reaches you.', 'The floor record is on the board. I hold it. For now.'] });
  const ball = glowMesh(ik, new THREE.SphereGeometry(0.035, 10, 8), '#ff9a2e', -10.6, TY + 0.04, 15.0);
  const padM = new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.7 });
  const pad0 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), padM); pad0.rotation.z = PI / 2; pad0.position.set(tx0 - 0.15, TY + 0.22, 15.0); ik.root.add(pad0);
  const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), new THREE.MeshStandardMaterial({ color: '#1f5fa8', roughness: 0.7 })); pad1.rotation.z = PI / 2; pad1.position.set(tx1 + 0.15, TY + 0.22, 15.0); ik.root.add(pad1);
  const pp = { on: false, u: 0, dir: 1, spd: 0.8, rally: 0, best: (I && I.flags['dorm.pp.best']) || 0, z0: 15, z1: 15, lock: 0, swing: 0, spot: null, idle: 0 };
  const drawRec = (g, W, Hh) => { g.fillStyle = '#1d1f21'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f1efe9'; g.textAlign = 'center'; g.font = `700 ${Hh * 0.2}px ${MARK}`; g.fillText('FLOOR RALLY RECORD', W / 2, Hh * 0.2);
    g.fillStyle = PAL.accent; g.font = `800 ${Hh * 0.42}px ${MARK}`; g.fillText(String(Math.max(pp.best, 7)), W / 2, Hh * 0.56); g.fillStyle = '#f1efe9'; g.font = `600 ${Hh * 0.13}px ${MARK}`; g.fillText(pp.best > 7 ? 'held by: YOU' : `held by: ${rival}   ·   you: ${pp.best}`, W / 2, Hh * 0.86); };
  const rec = panel(ik, -10.6, Y1 + 1.6, 17.78, 1.5, 0.75, PI, drawRec, { px: 256 });
  const ppEnd = (g, won) => {
    pp.on = false; if (pp.spot) pp.spot.label = 'Play ping-pong';
    const n = pp.rally; let msg = won ? `${rival} sends it into the ceiling. Your point, after a rally of ${n}!` : n === 0 ? 'Whiff. The ball rolls under the couch, where balls go.' : `Rally of ${n}. ${n >= 8 ? 'The lounge applauds.' : 'Not bad.'}`;
    if (n > pp.best) { pp.best = n; if (I) I.setFlag('dorm.pp.best', n); rec.redraw(); if (n >= 3) { msg += ' New personal best!'; give(g, 2, 'Rally best'); } }
    if (won) give(g, 3, 'Won the point');
    if (n >= 5) once(g, I, 'dorm.pp5', 10, 'Ping-pong rally of 5');
    toast(g, 'Ping-pong', msg, 4200);
  };
  ik.spot('dorm-pong', -8.45, 15.0, 'Play ping-pong', (g, s) => {
    pp.spot = s;
    if (meet.t >= 0) return toast(g, 'Ping-pong', `${rival} is at the floor meeting. Pizza beats ping-pong.`);
    if (!pp.on) { pp.on = true; pp.u = 0; pp.dir = 1; pp.spd = 0.72; pp.rally = 0; pp.lock = 0; pp.z0 = 15; pp.z1 = 14.6 + Math.random() * 0.8; s.label = 'Hit the ball!'; blip(g, 1500, 0.03, 'square', 0.05); return; }
    if (pp.lock > 0 || pp.dir < 0) return;
    if (pp.u >= 0.7) { pp.dir = -1; pp.u = Math.min(pp.u, 1); pp.rally++; pp.spd = Math.min(2.0, pp.spd * 1.07); pp.z0 = pp.z1; pp.z1 = 14.6 + Math.random() * 0.8; pp.swing = 0.25; blip(g, 1500, 0.03, 'square', 0.06); }
    else { pp.lock = 0.45; pp.swing = 0.25; }                                     // swung too early
  }, { r: 1.25, y: Y1 });
  ik.shelf(-8.8, 12.86, 0.9, 0, { y: Y1, h: 1.25, kind: 'boxes', levels: 3 });
  ik.poster(-13.77, Y1 + 1.7, 14.0, 0.7, 1.0, PI / 2, { title: 'GAME NIGHT', sub: 'losers do the dishes', colors: [PAL.accent2, PAL.accent, '#f4ead8'] });
  ik.poster(-3.2, Y1 + 1.7, 17.775, 0.7, 1.0, PI, { title: theme.toUpperCase(), sub: `floor ${F} forever`, colors: ['#1d1f21', PAL.accent, '#ffffff'] });
  // TV corner
  ik.boxC('plastic', -1.96, Y1 + 1.0, 15.2, 0.07, 0.86, 1.5, { color: '#141518' });
  ik.screen('scores', -2.0, Y1 + 1.43, 15.2, 1.4, 0.76, { ry: -PI / 2 });
  ik.sofa(-4.7, 15.2, 2.3, PI / 2, { y: Y1, color: PAL.sofa });
  ik.table(-3.5, 15.2, 0.6, 1.1, { y: Y1, h: 0.4 });
  ik.npc(-4.65, 14.7, { y: Y1, pose: 'sit', ry: PI / 2, say: ['We have been "picking a movie" since eight.', 'Whoever microwaved fish in here: we will find you.'] });
  for (const [bx, bz, c] of [[-3.2, 13.3, PAL.accent], [-3.9, 17.0, PAL.accent2]]) { const g = new THREE.SphereGeometry(0.42, 12, 8); g.scale(1, 0.55, 1); ik.geo('fabric', g, bx, Y1 + 0.2, bz, { color: c }); ik.solidCircle(bx, bz, 0.35, Y1, Y1 + 0.4); }
  ik.counter(-13.45, 16.5, 2.2, -PI / 2, { y: Y1, body: 'wood', bodyColor: PAL.door, top: 'marble', register: false, h: 0.92, d: 0.6 });
  ik.boxC('plastic', -13.5, Y1 + 0.92, 16.9, 0.38, 0.28, 0.5, { color: '#e9e9e9' }); ik.boxC('plastic', -13.3, Y1 + 0.96, 16.83, 0.01, 0.2, 0.3, { color: '#15161a' });
  ik.cyl('chrome', -13.5, Y1 + 0.92, 15.9, 0.012, 0.012, 0.22, {}); ik.boxC('metal', -13.45, Y1 + 0.9, 15.9, 0.34, 0.025, 0.4, { color: '#8a8f96' });
  // ---- the bathroom
  rm(ik, 5.2, 12.6, 9.4, 17.8, { ...up, noWalls: 'n', floor: 'tile', walls: 'tile', wallColor: '#dfe9ea' });
  ik.lightPanel(7.3, Y1 + CH - 0.01, 15.2, 1.2, 0.6);
  sign(ik, 'BATHROOM', 7.3, Y1 + 2.32, 18.02, 1.0, 0.2, 0, { bg: PAL.accent2 });
  for (let k = 0; k < 3; k++) {
    const z = 12.6 + k * 1.1;
    ik.box('matte', 5.2, Y1 + 0.2, z + 1.08, 6.7, Y1 + 2.0, z + 1.12, { color: '#8fa3ad' });
    ik.box('matte', 6.68, Y1 + 0.2, z + 0.1, 6.72, Y1 + 2.0, z + 1.0, { color: '#9db1bb' });
    ik.boxC('glow', 6.73, Y1 + 1.05, z + 0.9, 0.012, 0.05, 0.05, { color: new THREE.Color(k === 1 ? '#ff3b30' : '#3fe06a').multiplyScalar(1.5) });
  }
  ik.solidBox(5.2, 12.6, 6.75, 15.95, Y1, Y1 + 2.1);
  ik.box('wood', 8.85, Y1, 14.7, 9.4, Y1 + 0.82, 17.5, { color: '#d9dee2', collide: true }); ik.box('marble', 8.82, Y1 + 0.82, 14.67, 9.4, Y1 + 0.87, 17.53, {});
  for (const z of [15.2, 16.1, 17.0]) { ik.boxC('matte', 9.1, Y1 + 0.868, z, 0.36, 0.006, 0.5, { color: '#b9c2c8' }); ik.tube('chrome', [9.3, Y1 + 0.87, z], [9.3, Y1 + 1.05, z], 0.012); ik.tube('chrome', [9.3, Y1 + 1.05, z], [9.16, Y1 + 1.03, z], 0.012); }
  ik.box('chrome', 9.37, Y1 + 1.1, 14.8, 9.39, Y1 + 2.05, 17.4, { color: '#dfe6ea' });
  ik.box('tile', 7.95, Y1, 14.3, 9.4, Y1 + 2.1, 14.38, { color: '#cfdcde' });
  const curt = pick(['#2a9d8f', '#e76f51', '#457b9d', '#e9c46a']);
  for (let k = 0; k < 8; k++) ik.box('fabric', 7.93 + (k % 2) * 0.05, Y1 + 0.18, 12.66 + k * 0.2, 7.98 + (k % 2) * 0.05, Y1 + 2.0, 12.86 + k * 0.2, { color: curt });
  ik.tube('chrome', [7.97, Y1 + 2.03, 12.6], [7.97, Y1 + 2.03, 14.3], 0.012);
  ik.solidBox(7.9, 12.6, 8.02, 14.38, Y1, Y1 + 2.1);
  for (const s of [-1, 1]) ik.geo('plastic', new THREE.BoxGeometry(0.3, 0.62, 0.02), 7.4, Y1 + 0.3, 16.6 + s * 0.09, { rx: s * 0.28, color: '#f2c200' });
  let sing = 0;
  ik.spot('dorm-shower', 7.3, 13.4, 'Sing in the shower', (g) => { const N = [523, 659, 784, 1047, 784, 659]; bell(g, N[sing % N.length], 0.2); sing++; if (sing % 6 === 0) { toast(g, 'Shower concert', 'Acoustics: incredible. Audience: the entire floor, whether they like it or not.'); once(g, I, 'dorm.sing', 6, 'Shower concert'); } }, { r: 0.9, y: Y1 });
  ik.spot('dorm-mirror', 8.3, 16.1, 'Check the mirror', (g) => toast(g, 'Mirror', any(['You look ready for an 8 am. That is a lie, but a kind one.', 'Bedhead: a bold choice. You make it work.', 'Someone has written "you got this" on the mirror in dry-erase. You do got this.'])), { r: 0.9, y: Y1 });
  // ---- the laundry room
  rm(ik, 9.6, 12.6, 13.8, 17.8, { ...up, noWalls: 'n', floor: 'checker', wallColor: '#e6ecef' });
  ik.lightPanel(11.7, Y1 + CH - 0.01, 15.2, 1.2, 0.6);
  sign(ik, 'LAUNDRY', 11.75, Y1 + 2.32, 18.02, 1.0, 0.2, 0, { bg: PAL.accent2 });
  const drumTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#20242a'; g.beginPath(); g.arc(64, 64, 64, 0, PI * 2); g.fill();
    const C = ['#3d5a80', '#e8632a', '#f2efe8', '#7a1f2b', '#8fb8de', '#f2b134', '#6b8f71']; for (let k = 0; k < 9; k++) { const a = k * 0.7, rr = 14 + (k * 13) % 34; g.fillStyle = C[k % C.length]; g.beginPath(); g.ellipse(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr, 22, 12, a * 1.7, 0, PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const drumMat = new THREE.MeshBasicMaterial({ map: drumTex, color: new THREE.Color(0.85, 0.9, 1.0) }), drumGeo = new THREE.CircleGeometry(0.2, 22);
  const drums = [];
  const mkDrum = ([x, y, z], ry, spd) => { const m = new THREE.Mesh(drumGeo, drumMat); m.position.set(x, y, z); m.rotation.set(0, ry, 0); ik.root.add(m); drums.push({ m, spd, a: Math.random() * 6 }); return drums[drums.length - 1]; };
  const wd = [13.25, 14.05, 14.85].map((z, k) => mkDrum(washer(ik, 13.45, z, -PI / 2, { y: Y1 }), -PI / 2, k === 0 ? 5 : 0));
  [10.05, 10.85, 11.65].forEach((x, k) => mkDrum(washer(ik, x, 12.95, 0, { y: Y1, h: 1.05, color: '#e3e6e9' }), 0, k === 1 ? 0 : 2.4));
  ik.table(10.55, 16.2, 1.6, 0.8, { y: Y1 });
  for (let k = 0; k < 4; k++) ik.boxC('fabric', 10.05 + (k % 2) * 0.45, Y1 + 0.74 + Math.floor(k / 2) * 0.05, 16.2, 0.36, 0.05, 0.3, { color: ['#3d5a80', '#f2efe8', '#e8632a', '#6b8f71'][k] });
  clothesPile(ik, 11.05, Y1 + 0.74, 16.2, 0.55, 11);
  ik.cyl('plastic', 12.9, Y1, 16.9, 0.28, 0.22, 0.45, { color: '#e9e4d8', seg: 12 }); clothesPile(ik, 12.9, Y1 + 0.35, 16.9, 0.55, 23);
  sign(ik, 'LAUNDRY IS FREE. TIME IS NOT.', 11.7, Y1 + 2.0, 12.62, 2.6, 0.26, 0, { bg: '#f4ead8', fg: '#26282c' });
  const drawTimer = (s) => (g, W, Hh) => { g.fillStyle = '#07130a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#5dff8a'; g.textAlign = 'center'; g.font = `800 ${Hh * 0.62}px ui-monospace, Menlo, monospace`; g.fillText(s, W / 2, Hh * 0.54); };
  const timer = panel(ik, 13.77, Y1 + 1.45, 14.05, 0.9, 0.3, -PI / 2, drawTimer('READY'), { glow: 1.5, px: 96 });
  const wash = { t: -1, shown: '' };
  ik.npc(12.3, 13.3, { y: Y1, ry: PI / 2, say: ['It has said "one minute left" for twenty minutes.', 'Someone moved my clothes. I respect the hustle, but I am upset.', 'Pro tip: Tuesday, 2 am. Nobody is here. It is beautiful.'] });
  const washIdx = ik.npcs.length - 1;
  ik.spot('dorm-wash', 12.55, 14.3, 'Start a load of laundry', (g) => {
    if (wash.t >= 0) return toast(g, 'Washer 2', wash.t < 12 ? 'Still going. Staring at it does not help. Everyone stares anyway.' : 'ONE MINUTE LEFT, it says. It has said that for a while.');
    wash.t = 0; wd[1].spd = 9; blip(g, 660, 0.1, 'sine', 0.08); toast(g, 'Washer 2', 'In go the clothes. The display promises twelve minutes.', 3000);
  }, { r: 1.0, y: Y1 });

  // ---- the button you should not press (west end of the corridor)
  panel(ik, Lc - 0.02, Y1 + 1.5, 19.1, 0.62, 0.62, -PI / 2, (g, W, Hh) => {
    g.fillStyle = '#f2c200'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#15161a'; for (let k = -4; k < 12; k++) { g.beginPath(); g.moveTo(k * W / 6, 0); g.lineTo(k * W / 6 + W / 12, 0); g.lineTo(k * W / 6 + W / 12 + Hh * 0.2, Hh * 0.2); g.lineTo(k * W / 6 + Hh * 0.2, Hh * 0.2); g.fill(); }
    g.fillStyle = '#15161a'; g.textAlign = 'center'; g.font = `800 ${Hh * 0.14}px ${SANS}`; g.fillText('DO NOT PRESS', W / 2, Hh * 0.34); g.font = `600 ${Hh * 0.075}px ${MARK}`; g.fillText('(seriously)  — your RA', W / 2, Hh * 0.9);
  }, { px: 256 });
  ik.cyl('plastic', Lc - 0.05, Y1 + 1.36, 19.1, 0.085, 0.085, 0.07, { rz: PI / 2, color: '#c62828', seg: 18 });
  const btnGlow = glowMesh(ik, new THREE.TorusGeometry(0.11, 0.012, 6, 24), '#ff3b30', Lc - 0.03, Y1 + 1.395, 19.1); btnGlow.rotation.y = PI / 2;
  const alarm = { t: -1, n: 0, flip: false };
  const ALARM = ['FIRE DRILL. The whole floor shuffles out in pajamas. One person is somehow holding a rice cooker.', `Again? RA ${raName} writes your name down. RA ${raName} already knew your name.`, 'The button has been reported to Housing. So have you.'];
  const startAlarm = (g, why) => { if (alarm.t >= 0) return; alarm.t = 0; toast(g, 'BEEEEP BEEEEP', why, 6000); };
  ik.spot('dorm-button', Lc - 0.9, 19.1, 'Press the button', (g) => { if (alarm.t >= 0) return; startAlarm(g, ALARM[Math.min(alarm.n, 2)]); alarm.n++; once(g, I, 'dorm.button', 5, 'Pressed the button'); }, { r: 1.0, y: Y1 });
  ik.spot('dorm-popcorn', -12.7, 16.8, 'Microwave some popcorn', (g) => {
    if (Math.random() < 0.3) startAlarm(g, 'You burnt the popcorn. The smoke detector has opinions. Everyone on the floor now knows your face.');
    else { blip(g, 1900, 0.3, 'sine', 0.06); toast(g, 'Microwave', any(['Pop. Pop pop. Popopopop. Perfect. The lounge smells like a movie theatre.', 'Two minutes thirty. You stood guard the whole time, like a responsible adult.'])); give(g, 1, 'Popcorn'); }
  }, { r: 1.0, y: Y1 });

  // ================================================================== lights (a set per storey) and the per-frame life
  const LG = {
    0: [[0, 3.0, 5.5, 7, 16], [7, 3.0, 4.2, 5, 10], [-7.5, 3.0, 5.3, 5, 10], [-6.5, 3.0, 14.5, 5, 10], [8.5, 3.0, 14.5, 5, 10], [3.35, 3.2, 14, 4, 9], [0, 2.3, 12.3, 3, 4]],
    1: [[0, Y1 + 2.4, 19.1, 6, 12], [0, Y1 + 2.3, 23, 5, 7], [-8, Y1 + 2.4, 15.2, 6, 11], [9.5, Y1 + 2.4, 15.2, 6, 9], [-Lc + 3, Y1 + 2.4, 20.5, 5, 10], [Lc - 5, Y1 + 2.4, 19.1, 5, 10], [0, Y1 + 2.3, 12.3, 3, 4], [-10, Y1 + 2.4, 19.1, 4, 9]],
  };
  const setLights = (lv, red) => { ik.lights.length = 0; for (const [x, y, z, k, d] of LG[lv]) ik.light(x, y, z, { k: red ? k * 1.3 : k, dist: d, color: red ? '#ff2414' : '#fff1dc' }); };
  setLights(0, false);
  let level = 0, quietT = 0, noteT = 30, tapBase = false;
  const home = [];   // where the meeting-goers normally stand
  ik.onUpdate((dt, t, g, it) => {
    const P = g.player, [px, pz] = localOf(it, P), py = P.pos.y, lv = py > 2 ? 1 : 0;
    if (lv !== level) { level = lv; setLights(lv, false); if (I && I.lightUp) I.lightUp(it); }
    it.ik.exposure = lv === 1 && isNight() && alarm.t < 0 ? 0.8 : 1;
    // i-card lamp
    if (tapT > 0) { tapT -= dt; tapBase = false; } else if (!tapBase) { tapBase = true; tapLamp.material.color.set('#ff8a1e'); }
    // snack machine
    if (vend.t > 0) {
      vend.t -= dt; const total = 1.4, f = clamp(1 - vend.t / total, 0, 1);
      if (drop.visible) { const end = vend.mode === 'stuck' ? 0.45 : 1; const k = Math.min(f / 0.6, 1) * end; drop.position.y = 1.62 - (1.62 - 0.26) * k * k + (vend.mode === 'stuck' && f > 0.3 ? Math.sin(t * 30) * 0.006 : 0); drop.rotation.x = k * 5; }
      if (vend.t <= 0) vendDone(g);
    }
    // the lift
    const inCar = Math.abs(px) < 1.3 && pz > 11.0 && pz < 13.62;
    let w0 = lv === 0 && (inCar || Math.hypot(px, pz - 11.1) < 3.6) ? 1 : 0, w1 = lv === 1 && (inCar || Math.hypot(px, pz - 13.6) < 3.8) ? 1 : 0;
    if (lift.ride) {
      const R = lift.ride; R.t += dt; w0 = w1 = 0;
      if (!R.go && R.t > 0.85) {
        if (inCar && Math.abs(py - R.fromY) < 0.6) R.go = true;
        else { lift.ride = null; toast(g, 'Lift', 'The doors close on an empty car. It leaves without you, looking smug.', 3200); }
      } else if (R.go) {
        const f = clamp((R.t - 0.85) / R.T, 0, 1), n = Math.round(1 + (F - 1) * (R.up ? f : 1 - f)); showFloor(n, R.up ? 1 : -1);
        if (!inCar) { lift.ride = null; showFloor(lv ? F : 1, 0); toast(g, 'Lift', 'You stepped through a closed lift door. The lift is too impressed to move.', 3600); }
        else if (f >= 1) {
          tp(g, it, px, R.up ? Y1 : 0, pz); bell(g, 1175, 0.18); lift.ride = null; lift.rides++; showFloor(R.up ? F : 1, 0);
          if (R.up) toast(g, `Floor ${F}: "${theme}"`, F > 8 ? `Ding. ${F} floors. Somebody pressed every button on the way up.` : 'Ding. Home sweet hallway.', 3600);
          else toast(g, 'Lobby', 'Ding. The lobby smells faintly of microwave popcorn.', 2600);
          once(g, I, 'dorm.lift', 5, 'Rode the lift');
        }
      }
    }
    lift.o0 += clamp(w0 - lift.o0, -dt * 1.5, dt * 1.5); lift.o1 += clamp(w1 - lift.o1, -dt * 1.5, dt * 1.5); doors0(lift.o0); doors1(lift.o1);
    if (py < 0.3) lift.stairs = false; else if (lv === 0 && !lift.ride && py > 1.5 && pz > 14) lift.stairs = true;
    if (lv === 1 && lift.stairs && pz > 17.9) { lift.stairs = false; if (F > 3) toast(g, `Floor ${F}`, `You took the stairs to floor ${F}. Your legs have filed a complaint.`, 3600); }
    // laundry: drums spin, and the timer lies
    for (const d of drums) if (d.spd) { d.a += d.spd * dt; d.m.rotation.z = d.a; }
    if (wash.t >= 0) {
      wash.t += dt;
      const s = wash.t < 11 ? `${12 - Math.floor(wash.t)} MIN` : wash.t < 19 ? '1 MIN' : 'DONE';
      if (s !== wash.shown) { wash.shown = s; timer.redraw(drawTimer(s)); }
      if (wash.t >= 19) { wash.t = -1; wd[1].spd = 0; bell(g, 880, 0.2); if (lv === 1) toast(g, 'Laundry done', 'That last minute took eight. Someone has already moved your clothes onto the table. Warm, at least.', 5600); once(g, I, 'dorm.laundry', 10, 'Did the laundry'); setTimeout(() => { wash.shown = 'READY'; try { timer.redraw(drawTimer('READY')); } catch { /* gone */ } }, 4000); }
    }
    // ping-pong
    if (pp.on) {
      pp.lock = Math.max(0, pp.lock - dt); pp.u += pp.dir * pp.spd * dt;
      const u = pp.u, k = pp.dir > 0 ? u : 1 - u;
      ball.position.set(tx0 + 0.1 + (tx1 - tx0 - 0.2) * clamp(u, -0.1, 1.15), TY + 0.04 + 0.3 * Math.abs(Math.sin(1.5 * PI * clamp(k, 0, 1))), pp.z0 + (pp.z1 - pp.z0) * clamp(k, 0, 1));
      if (pp.dir > 0 && u > 1.16) ppEnd(g, false);
      else if (pp.dir < 0 && u <= 0) {
        if (Math.random() < Math.min(0.4, 0.03 + pp.rally * 0.022)) ppEnd(g, true);
        else { pp.dir = 1; pp.u = 0; pp.z0 = pp.z1; pp.z1 = 14.55 + Math.random() * 0.9; blip(g, 1250, 0.03, 'square', 0.05); }
      }
      if (pp.on && Math.hypot(px + 8.45, pz - 15) > 3.2) { pp.on = false; if (pp.spot) pp.spot.label = 'Play ping-pong'; }
      pad0.position.z += (ball.position.z - pad0.position.z) * Math.min(1, dt * 10);
    } else { pp.idle += dt; ball.position.set(-10.2, TY + 0.035, 15.3); }
    pp.swing = Math.max(0, pp.swing - dt); pad1.position.set(tx1 + 0.15 - Math.sin(pp.swing / 0.25 * PI) * 0.25, TY + 0.22, pp.on ? ball.position.z : 15);
    const opp = it.npcs[oppIdx]; if (opp && meet.t < 0) pad0.position.x = tx0 - 0.15 + (pp.on && pp.dir < 0 && pp.u < 0.2 ? 0.12 : 0);
    // floor meeting: the RA rounds everyone up in the lounge
    if (meet.t >= 0) {
      const who = [raIdx, oppIdx, washIdx].map(i => it.npcs[i]).filter(Boolean);
      const at = [[-3.0, 16.9, -PI / 2], [-5.6, 16.5, PI / 2], [-6.0, 17.3, PI / 2]];
      if (!home.length) who.forEach((n, i) => { home[i] = [n.holder.position.x, n.holder.position.z, n.holder.rotation.y]; n.holder.position.set(at[i][0], Y1, at[i][1]); n.holder.rotation.y = at[i][2]; });
      meet.t += dt;
      const SAY = [[4, `RA ${raName}: "Item one. Whoever keeps microwaving fish, we are not angry, we just want to talk."`], [9, `RA ${raName}: "Item two. The floor record at ping-pong is real and ${rival} will not stop mentioning it."`], [14, `RA ${raName}: "Item three. There is pizza. Meeting adjourned."`]];
      if (meet.said < SAY.length && meet.t > SAY[meet.said][0]) { if (lv === 1) toast(g, 'Floor meeting', SAY[meet.said][1], 4600); meet.said++; if (meet.said === 3) { once(g, I, 'dorm.meeting', 10, 'Went to the floor meeting'); give(g, 2, 'Meeting pizza'); } }
      if (meet.t > 20) { who.forEach((n, i) => { n.holder.position.set(home[i][0], Y1, home[i][1]); n.holder.rotation.y = home[i][2]; }); home.length = 0; meet.t = -1; if (raPanel) { raPanel.decor.dial = Math.floor(Math.random() * 5); raPanel.redraw(); } }
    }
    // the alarm
    btnGlow.material.color.setScalar(0.6 + 0.4 * Math.sin(t * 4)); btnGlow.material.color.g = btnGlow.material.color.b = 0.1;
    if (alarm.t >= 0) {
      alarm.t += dt; const fl = Math.floor(alarm.t / 0.4) % 2 === 0;
      if (fl !== alarm.flip) { alarm.flip = fl; setLights(lv, fl); if (I && I.lightUp) I.lightUp(it); blip(g, fl ? 880 : 660, 0.3, 'square', 0.05); }
      it.ik.exposure = fl ? 0.7 : 0.95;
      if (alarm.t > 7) { alarm.t = -1; alarm.flip = false; setLights(lv, false); if (I && I.lightUp) I.lightUp(it); toast(g, 'All clear', 'False alarm. Everyone files back in. Nobody makes eye contact with you.', 4200); }
    }
    // quiet hours
    quietT -= dt;
    if (lv === 1 && quietT <= 0 && isNight() && P.speed > 4.2 && pz > 18 && pz < 20.2) { quietT = 14; toast(g, 'Quiet hours', `RA ${raName}, from behind a door: "It is quiet hours! Walk like a person with an 8 am!"`, 4200); }
    // whiteboards change while you are not looking
    noteT -= dt;
    if (noteT <= 0 && boards.length) { noteT = 35 + Math.random() * 20; const b = any(boards); if (b && b.decor) { b.decor.note = any(NOTES); b.decor.note2 = Math.random() < 0.3 ? any(['<3', 'lol', 'same', '+1', 'who wrote this']) : ''; b.redraw(); } }
  });
}

// ============================================================================================== GREEK HOUSE
const GL = { alpha: 'Α', beta: 'Β', gamma: 'Γ', delta: 'Δ', epsilon: 'Ε', zeta: 'Ζ', eta: 'Η', theta: 'Θ', iota: 'Ι', kappa: 'Κ', lambda: 'Λ', mu: 'Μ', nu: 'Ν', xi: 'Ξ', omicron: 'Ο', pi: 'Π', rho: 'Ρ', sigma: 'Σ', tau: 'Τ', upsilon: 'Υ', phi: 'Φ', chi: 'Χ', psi: 'Ψ', omega: 'Ω' };
function greekLetters(name, r) {
  const found = String(name || '').toLowerCase().split(/[^a-z]+/).filter(w => GL[w]);
  const keys = Object.keys(GL);
  const words = found.length >= 2 ? found.slice(0, 3) : [0, 1, 2].map(() => keys[Math.floor(r() * keys.length)]);
  return { glyphs: words.map(w => GL[w]).join(' '), words: words.map(w => w[0].toUpperCase() + w.slice(1)).join(' ') };
}
const SERIF = 'Georgia, "Times New Roman", serif';
function drawComposite(g, W, Hh, o) {
  g.fillStyle = '#17191d'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f3efe4'; g.fillRect(9, 9, W - 18, Hh - 18);
  const q = rng(o.seed + 17), cols = 11, rows = 5, cw = (W - 36) / cols, ch = (Hh - 36) / rows;
  const SK = ['#f1c9a5', '#e0ac85', '#c68b62', '#9a6643', '#6e4630', '#f6d7b8'], HR = ['#2a1c14', '#4a3222', '#7a5a34', '#c9a35c', '#151515', '#8a3b1e'];
  for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) {
    if (a === 2 && b >= 3 && b <= 7) continue;
    const cx = 18 + b * cw + cw / 2, cy = 18 + a * ch + ch * 0.44;
    g.save(); g.beginPath(); g.ellipse(cx, cy, cw * 0.36, ch * 0.4, 0, 0, PI * 2); g.clip();
    g.fillStyle = '#b9c4d4'; g.fillRect(cx - cw, cy - ch, cw * 2, ch * 2);
    const hair = HR[Math.floor(q() * 6)], long = q() < (o.soro ? 0.85 : 0.1);
    const TOP = o.soro ? ['#f4f1ea', '#1f2a44', '#b5456a', '#2f6b5a', '#6a4c93', '#e9d8a6'] : ['#1f2a44'];
    g.fillStyle = TOP[Math.floor(q() * TOP.length)]; g.beginPath(); g.ellipse(cx, cy + ch * 0.42, cw * 0.34, ch * 0.24, 0, 0, PI * 2); g.fill();
    if (long) { g.fillStyle = hair; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * cw * 0.13, cy + ch * 0.1, cw * 0.06, ch * 0.2, sd * 0.15, 0, PI * 2); g.fill(); } }
    if (!o.soro) { g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(cx - cw * 0.06, cy + ch * 0.18); g.lineTo(cx + cw * 0.06, cy + ch * 0.18); g.lineTo(cx, cy + ch * 0.36); g.fill(); }
    g.fillStyle = SK[Math.floor(q() * 6)]; g.beginPath(); g.ellipse(cx, cy, cw * 0.13, ch * 0.17, 0, 0, PI * 2); g.fill();
    g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy - ch * 0.1, cw * 0.14, ch * 0.1, 0, PI, PI * 2); g.fill();
    g.restore();
    g.fillStyle = '#6b6b6b'; g.fillRect(cx - cw * 0.28, cy + ch * 0.46, cw * 0.56, 2);
  }
  g.textAlign = 'center'; g.fillStyle = o.accent; g.font = `700 ${ch * 0.62}px ${SERIF}`; g.fillText(o.glyphs, W / 2, 18 + ch * 2.36);
  g.fillStyle = '#26282c'; g.font = `600 ${ch * 0.17}px ${SERIF}`; g.fillText(`${o.words}  ·  University of Illinois  ·  ${o.year}`, W / 2, 18 + ch * 2.82);
}

function greek(ik, ctx, H) {
  const I = ctx.interiors;
  const r = rng(((H.seed | 0) + 29) * 2654435761), pick = (a) => a[Math.floor(r() * a.length)];
  const soro = /soror/i.test(H.sub || '') || (!/frat/i.test(H.sub || '') && r() < 0.5);
  const LT = greekLetters(H.name, r), name = H.name || LT.words;
  const PAL = soro ? pick([{ wall: '#f1e6e4', wall2: '#e9dfe6', accent: '#b5456a', dark: '#2a2f4a', wood: '#a57850', sofa: '#c98a9b' }, { wall: '#eef0e8', wall2: '#e3ebe4', accent: '#2f6b5a', dark: '#1f3d36', wood: '#b08458', sofa: '#7fa896' }, { wall: '#f2ecdc', wall2: '#ebe4f0', accent: '#6a4c93', dark: '#2d2545', wood: '#a57850', sofa: '#a08cc0' }])
    : pick([{ wall: '#e9e1d2', wall2: '#e2dccb', accent: '#7a1f2b', dark: '#2a1a1a', wood: '#96683f', sofa: '#a04a3e' }, { wall: '#e6e8e2', wall2: '#dde3dc', accent: '#1f4d3a', dark: '#16261f', wood: '#96683f', sofa: '#4f8068' }, { wall: '#e4e7ec', wall2: '#dbe0e8', accent: '#1f3a6b', dark: '#141f33', wood: '#a57850', sofa: '#4a69a8' }]);
  const GH = 3.3, Y1 = 3.7, CH = 2.8, YB = -3.0, year = 2019 + Math.floor(r() * 7);
  const NG = clamp(H.floors | 0, 2, 4), FH = CH + 0.3, YG = (k) => Y1 + (k - 2) * FH;   // every storey of the house, up a stair tower
  const members = NAMES.slice().sort(() => r() - 0.5);
  const AMB = { sky: '#fff1dc', ground: '#6b5d4c', k: 0.62, env: 0.6 };
  ik.ambient = AMB;

  // ================================================================== the grand foyer and staircase
  rm(ik, -4, 0, 4, 10, { h: Y1 + CH, noWalls: 'n', floor: pick(['checker', 'marble', 'oak']), walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling',
    doors: { s: [[-0.9, 0.9, 2.4]], w: [[3, 6.5, 2.6]], e: [[3, 6.5, 2.6]] }, windows: { s: [[-3.4, -1.6, 0.9, 2.5], [1.6, 3.4, 0.9, 2.5]] } });
  ik.entrance({ w: 1.8, h: 2.4 });
  ik.wall('plaster', -4.1, 10.1, 4.1, 10.1, 0, Y1, { color: PAL.wall, openings: [{ at: 6.0, w: 1.6, y0: 0, y1: 2.2 }] });
  ik.wall('plaster', -4.1, 10.1, 4.1, 10.1, Y1, Y1 + CH, { color: PAL.wall, openings: [{ at: 2.8, w: 2.6, y0: Y1, y1: Y1 + 2.4 }] });
  ik.stairs(-1.3, 3.6, 1.3, 9.5, 0, Y1, '+z', { mat: 'wood', color: PAL.wood, railMat: 'wood' });
  ik.box('wood', -1.3, 0, 9.5, 1.3, Y1, 10.0, { color: PAL.wood }); ik.floorZone([[-1.3, 9.45], [1.3, 9.45], [1.3, 10.0], [-1.3, 10.0]], Y1);
  ik.box('fabric', -0.7, 0.002, 1.2, 0.7, 0.012, 3.6, { color: PAL.accent });
  for (const sx of [-1.3, 1.3]) { ik.boxC('wood', sx, 0, 3.55, 0.16, 1.15, 0.16, { color: PAL.wood }); ik.geo('wood', new THREE.SphereGeometry(0.11, 12, 8), sx, 1.24, 3.55, { color: PAL.wood }); }
  ik.solidBox(-1.36, 3.6, -1.28, 10.0, 0, Y1 + 1); ik.solidBox(1.28, 3.6, 1.36, 10.0, 0, Y1 + 1);
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; ik.pendant(Math.cos(a) * 0.5, Y1 + CH, 2.6 + Math.sin(a) * 0.5, { drop: 1.5 + (k % 2) * 0.25, r: 0.16, shade: '#c9a35c', k: 5 }); }
  ik.box('wood', -4, 0, 0, 4, 1.0, 0.02, { color: PAL.wood, skip: 'tbews' });
  ik.box('wood', -4, 0.0, 9.98, -1.36, 1.0, 10.0, { color: PAL.wood });
  ik.poster(3.975, 4.7, 5.0, 1.3, 1.8, -PI / 2, { title: LT.glyphs, sub: LT.words, colors: [PAL.accent, '#e3c36a', '#ffffff'] });
  ik.poster(-3.975, 4.7, 5.0, 1.3, 1.8, PI / 2, { title: 'FOUNDERS', sub: 'they would be so confused by the basement', colors: [PAL.dark, '#e3c36a', '#ffffff'] });
  // the composite (canvas-drawn)
  panel(ik, -2.68, 1.95, 9.955, 2.45, 1.5, PI, (g, W, Hh) => drawComposite(g, W, Hh, { seed: H.seed | 0, soro, glyphs: LT.glyphs, words: LT.words, year, accent: PAL.accent }), { px: 420 });
  ik.box('wood', -3.95, 1.16, 9.965, -1.41, 2.74, 9.99, { color: '#3a2618' });
  ik.spot('greek-composite', -2.7, 8.9, 'Study the composite', (g) => { toast(g, `${LT.words}, ${year}`, any([`Row three, fourth from the left: ${members[0]} blinked. It is the best photo on the wall.`, `Somebody in row two is clearly ${members[1]}'s dog in a blazer. Nobody has ever mentioned it.`, 'Fifty-one people, one photographer, eleven retakes. Everyone looks slightly haunted.'])); once(g, I, 'greek.composite', 5, 'Found the composite'); }, { r: 1.3 });
  // trophy case
  ik.box('wood', 3.55, 0, 0.5, 4.0, 2.15, 2.7, { color: PAL.wood, skip: 'e' }); ik.box('glass', 3.53, 0.5, 0.55, 3.55, 2.1, 2.65, {});
  ik.solidBox(3.5, 0.5, 4, 2.7, 0, 2.2);
  for (let j = 0; j < 3; j++) { ik.box('wood', 3.56, 0.52 + j * 0.52, 0.52, 3.98, 0.55 + j * 0.52, 2.68, { color: '#2a1c14' });
    for (let k = 0; k < 3; k++) { const z = 0.9 + k * 0.7, y = 0.55 + j * 0.52, hgt = 0.16 + r() * 0.2; ik.cyl('chrome', 3.78, y, z, 0.06, 0.07, 0.03, { color: '#d9b25a', seg: 10 }); ik.cyl('chrome', 3.78, y + 0.03, z, 0.015, 0.015, hgt * 0.4, { color: '#d9b25a', seg: 6 }); ik.cyl('chrome', 3.78, y + 0.03 + hgt * 0.4, z, 0.075, 0.03, hgt * 0.6, { color: r() < 0.3 ? '#cfd3d8' : '#e3c36a', seg: 12 }); } }
  const TROPHY = ['Intramural Broomball Champions, 1987. The ice has not forgiven them.', 'Greek Week Tug-of-War, second place. The result is still disputed.', 'Homecoming Banner Contest: "Most Glitter". Awarded four years running.', 'Highest House GPA, one semester, long ago. It is polished weekly.', 'Dance Marathon: 12 hours, zero sitting. One shoe was lost.', 'Quad Day Bake Sale: "Structural Integrity (Cupcakes)".'];
  let ti = Math.floor(r() * 6);
  ik.spot('greek-trophy', 2.9, 1.6, 'Read the trophies', (g) => { toast(g, 'Trophy case', TROPHY[ti++ % 6], 5000); if (ti % 6 === 0 || ti > 8) once(g, I, 'greek.trophy', 6, 'Trophy historian'); }, { r: 1.2 });
  ik.npc(-1.9, 2.4, { ry: 0.6, name: `${members[2]}, the house president`, say: [`Welcome to ${name}. Shoes are fine. Feet on the chapter room sofas are not.`, 'Dinner bell is by the dining room. Ring it and thirty people appear from nowhere.', 'The basement comes alive after dark. By day it mostly smells like the night before.'] });

  // ================================================================== chapter room (left): fireplace, letters, podium
  rm(ik, 4.2, 0, 12, 10, { h: GH, noWalls: 'e', floor: 'oak', walls: 'plaster', wallColor: PAL.wall2, ceil: 'ceiling', windows: { s: [[5.4, 7.4, 0.9, 2.5], [8.8, 10.8, 0.9, 2.5]] } });
  ik.box('wood', 4.2, 0, 0, 12, 0.95, 0.02, { color: PAL.wood, skip: 'tbews' }); ik.box('wood', 11.98, 0, 0, 12, 0.95, 10, { color: PAL.wood });
  ik.box('brick', 11.55, 0, 2.7, 12, 1.35, 4.9, { color: '#7a4636', collide: true }); ik.box('brick', 11.2, 0, 3.0, 11.55, 0.06, 4.6, { color: '#5a3a30' }); ik.box('matte', 11.53, 0.1, 3.3, 11.56, 0.95, 4.3, { color: '#0e0b0a' });
  ik.box('wood', 11.45, 1.35, 2.6, 12, 1.43, 5.0, { color: PAL.wood });
  ik.text(LT.glyphs, 11.965, 2.25, 3.8, { w: 2.3, h: 0.95, ry: -PI / 2, bg: '#241812', fg: '#e3c36a', font: SERIF, px: 200 });
  ik.box('wood', 11.97, 1.72, 2.6, 11.99, 2.78, 5.0, { color: '#3a2618' });
  for (const z of [2.9, 4.7]) ik.cyl('chrome', 11.72, 1.43, z, 0.05, 0.06, 0.22, { color: '#d9b25a', seg: 10 });
  const flames = [0, 1, 2].map(k => { const m = glowMesh(ik, new THREE.ConeGeometry(0.13, 0.5, 7), k === 1 ? '#ffd26a' : '#ff7a1e', 11.45, 0.4, 3.55 + k * 0.25); return m; });
  ik.box('fabric', 6.2, 0, 1.6, 10.9, 0.014, 6.0, { color: PAL.dark });
  ik.sofa(8.9, 2.4, 2.4, 0, { color: PAL.sofa }); ik.sofa(8.9, 5.2, 2.4, PI, { color: PAL.sofa });
  ik.table(8.9, 3.8, 1.3, 0.7, { h: 0.42 });
  ik.boxC('wood', 8, 0, 9.3, 0.62, 1.12, 0.46, { color: PAL.wood, collide: true }); ik.boxC('wood', 8.1, 1.12, 9.25, 0.22, 0.05, 0.07, { ry: 0.5, color: '#8a5a2b' });
  panel(ik, 8, 2.15, 9.98, 1.3, 1.6, PI, (g, W, Hh) => { g.fillStyle = PAL.accent; g.fillRect(0, 0, W, Hh); g.fillStyle = '#e3c36a'; g.beginPath(); g.moveTo(W * 0.2, Hh * 0.16); g.lineTo(W * 0.8, Hh * 0.16); g.lineTo(W * 0.8, Hh * 0.5); g.quadraticCurveTo(W * 0.8, Hh * 0.78, W / 2, Hh * 0.88); g.quadraticCurveTo(W * 0.2, Hh * 0.78, W * 0.2, Hh * 0.5); g.closePath(); g.fill();
    g.fillStyle = PAL.dark; g.textAlign = 'center'; g.font = `700 ${Hh * 0.17}px ${SERIF}`; g.fillText(LT.glyphs, W / 2, Hh * 0.42); g.font = `600 ${Hh * 0.05}px ${SERIF}`; g.fillText(`EST. ${1890 + Math.floor(r() * 60)}`, W / 2, Hh * 0.62); }, { px: 320 });
  for (let a = 0; a < 2; a++) for (let b = 0; b < 5; b++) ik.chair(6 + b * 1.0, 6.9 + a * 0.9, 0, { mat: 'wood', color: PAL.wood });
  ik.npc(8.4, 2.45, { pose: 'read', ry: 0 }); ik.npc(7, 7.8, { pose: 'sit', ry: 0, say: ['Chapter is Sunday at six. It runs long. Bring a snack.', `We have voted on the thermostat nine times this year.`] });
  const GAVEL = ['Meeting called to order! First item: who keeps leaving dishes in the sink.', 'Motion to rename the vacuum. Seconded. The vacuum is now "Gerald".', 'Point of order: you are not an officer. The room respects the confidence, though.', 'Motion to adjourn for snacks passes unanimously, as it always does.'];
  let gv = 0;
  ik.spot('greek-gavel', 8, 8.5, 'Bang the gavel', (g) => { blip(g, 180, 0.08, 'square', 0.12); setTimeout(() => blip(g, 170, 0.08, 'square', 0.1), 160); toast(g, 'Chapter room', GAVEL[gv++ % 4]); if (gv === 4) once(g, I, 'greek.gavel', 8, 'Ran the meeting'); }, { r: 1.1 });

  // ================================================================== dining room (right): long tables, buffet, the bell
  rm(ik, -12, 0, -4.2, 10, { h: GH, noWalls: 'w', floor: 'oak', walls: 'plaster', wallColor: PAL.wall2, ceil: 'ceiling', windows: { s: [[-10.8, -8.8, 0.9, 2.5], [-7.4, -5.4, 0.9, 2.5]] } });
  for (const tx of [-6.4, -9.6]) {
    ik.table(tx, 4.6, 1.0, 6.0, { top: 'wood', topColor: '#c9b79a' });
    for (let k = 0; k < 5; k++) { const z = 2.2 + k * 1.2; ik.chair(tx - 0.8, z, PI / 2, { mat: 'wood', color: PAL.wood }); ik.chair(tx + 0.8, z, -PI / 2, { mat: 'wood', color: PAL.wood });
      for (const s of [-1, 1]) ik.cyl('plastic', tx + s * 0.28, 0.74, z, 0.11, 0.09, 0.015, { color: '#f4f1ea', seg: 12 }); }
    for (const z of [3.2, 6.0]) ik.cyl('glass', tx, 0.74, z, 0.06, 0.05, 0.2, { seg: 10 });
  }
  ik.counter(-8, 9.45, 5.4, 0, { body: 'wood', bodyColor: PAL.wood, top: 'marble', register: false, h: 0.95, d: 0.7 });
  for (let k = 0; k < 4; k++) { ik.boxC('metal', -9.8 + k * 1.2, 0.95, 9.45, 0.7, 0.16, 0.45, { color: '#c9ced4' }); ik.boxC('plastic', -9.8 + k * 1.2, 1.11, 9.45, 0.62, 0.03, 0.38, { color: ['#c8551f', '#e3c36a', '#6b8f3a', '#f4ead8'][k] }); }
  const MEALS = ['Taco Tuesday', 'Breakfast for dinner', 'Pasta night', 'Grilled cheese & tomato soup', 'Stir-fry Friday'];
  const meal = MEALS[(Math.floor(Date.now() / 864e5) + (H.seed | 0)) % 5];
  ik.menuBoard(-8, 2.35, 9.98, 3.2, 1.1, 'TONIGHT', [[meal, ''], ['Salad bar', ''], ['Cookies (guard yours)', ''], ['Dinner at 5:30 sharp', '']], PI, { accent: '#e3c36a' });
  ik.npc(-11.2, 8.9, { pose: 'serve', ry: PI / 2, name: 'the house chef', say: [`Tonight is ${meal.toLowerCase()}. Line starts at the bell.`, 'I cook for sixty. Fifty-eight say thank you. I know who the two are.'] });
  ik.npc(-7.2, 3.4, { pose: 'sit', ry: PI / 2 }); ik.npc(-5.6, 4.6, { pose: 'sit', ry: -PI / 2, say: ['Sit anywhere. Not there. That is a senior seat. Do not ask how you can tell.'] }); ik.npc(-10.4, 5.8, { pose: 'sit', ry: PI / 2 });
  ik.cyl('chrome', -4.42, 1.5, 7.4, 0.03, 0.14, 0.2, { color: '#d9b25a', seg: 14 }); ik.box('wood', -4.3, 1.68, 7.3, -4.2, 1.74, 7.5, { color: PAL.wood });
  let rings = 0;
  ik.spot('greek-bell', -5.1, 7.4, 'Ring the dinner bell', (g) => { bell(g, 660, 0.3); rings++; toast(g, 'Dinner bell', rings === 1 ? 'DING. Doors open on every floor. Thirty people materialise. Dinner is not for two hours.' : any(['DING. "It is NOT dinner yet!" shouts the chef. Everyone comes anyway.', 'DING. A stampede upstairs. You have great power. Use it wisely.'])); once(g, I, 'greek.bell', 6, 'Rang the dinner bell'); }, { r: 1.0 });

  // ================================================================== upstairs hall and a bedroom
  ik.floorZone([[-4.2, 9.95], [4.2, 9.95], [4.2, 12.75], [-4.2, 12.75]], Y1);
  const up = { y: Y1, h: CH, walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling', slab: 0.3 };
  rm(ik, -4, 10.2, 4, 12.4, { ...up, noWalls: 's', floor: 'oak', doors: { n: [[-2.7, -1.7, 2.1]], ...(NG >= 3 ? { w: [[10.4, 12.2, 2.2]] } : {}) } });
  ik.box('fabric', -3.6, Y1, 10.7, 3.6, Y1 + 0.012, 11.9, { color: PAL.accent });
  closedDoor(ik, 2.2, 12.4, -1, Y1, { color: PAL.wood, frame: '#efe9dd', decor: { num: 'PRES', names: [members[2]], shape: 2, colors: ['#e3c36a', PAL.accent], ink: '#111', ink2: '#a01313', tilt: 0.03, note: soro ? 'big/little reveal Thursday!!' : 'house cleanup Saturday. yes, you.', note2: '' } });
  closedDoor(ik, 0.4, 12.4, -1, Y1, { color: PAL.wood, frame: '#efe9dd', decor: { num: '2B', names: [members[3], members[4]], shape: soro ? 1 : 0, colors: [PAL.accent, PAL.dark], ink: '#0d2f8f', ink2: '#111', tilt: -0.04, note: 'do not wake before noon', note2: '(or after)' } });
  rm(ik, -4, 12.6, 0.5, 17.4, { ...up, noWalls: 's', floor: 'carpet', floorColor: soro ? '#b9a3ad' : '#59606b', wallColor: PAL.wall2, windows: { n: [[-2.9, -0.9, 0.9, 2.2]] } });
  bed(ik, -3.3, 15.2, 1.1, PI, { y: Y1, duvet: PAL.accent, frame: PAL.wood }); bed(ik, -0.25, 15.2, 1.1, PI, { y: Y1, duvet: PAL.sofa, frame: PAL.wood });
  ik.desk(-1.8, 16.95, 0, { y: Y1, w: 1.2, d: 0.6 });
  ik.box('wood', -0.4, Y1, 12.7, 0.48, Y1 + 1.2, 13.25, { color: PAL.wood, collide: true });
  panel(ik, -3.975, Y1 + 1.6, 14.0, 0.5, 1.1, PI / 2, (g, W, Hh) => { g.clearRect(0, 0, W, Hh); g.fillStyle = '#b98d5a'; rrect(g, W * 0.2, Hh * 0.02, W * 0.6, Hh * 0.66, W * 0.25); g.fill(); g.fillRect(W * 0.42, Hh * 0.66, W * 0.16, Hh * 0.32);
    g.fillStyle = PAL.accent; g.textAlign = 'center'; g.font = `700 ${Hh * 0.13}px ${SERIF}`; LT.glyphs.split(' ').forEach((c, i) => g.fillText(c, W / 2, Hh * (0.14 + i * 0.16))); g.font = `700 ${Hh * 0.05}px ${MARK}`; g.fillStyle = '#26282c'; g.fillText('BIG ♥ LITTLE', W / 2, Hh * 0.6); }, { bg: null, px: 320 });
  const fairy = stringLights(ik, [[-3.97, Y1 + 2.45, 12.7], [-3.97, Y1 + 2.45, 17.37], [0.47, Y1 + 2.45, 17.37], [0.47, Y1 + 2.45, 12.7]], { colors: soro ? ['#ffd27a', '#ffb3c7', '#fff1dc'] : ['#ffd27a', '#7ad1ff', '#ff8a5c'] });
  ik.spot('greek-paddle', -3.2, 13.6, 'Read the paddle', (g) => { toast(g, 'Big / Little paddle', `"To ${members[3]}, love your big, ${members[5]}." There is glitter on it. There is glitter on everything in this room. There will be glitter here in a hundred years.`, 5600); once(g, I, 'greek.paddle', 5, 'Found the paddle'); }, { r: 1.0, y: Y1 });
  ik.spot('greek-fairy', -1.8, 15.9, 'Flip the string lights', (g) => { fairy.set(!fairy.on); blip(g, fairy.on ? 1200 : 700, 0.05, 'square', 0.05); }, { r: 0.8, y: Y1 });

  // ================================================================== the storeys above: a stair tower off the upstairs hall
  const UPL = {}, FLN = { 3: ['Quiet floor', 'Study room on the left. The bathroom line on the right.'], 4: ['The cold dorm', 'Bunks, open windows in December, and the attic boxes.'] };
  let upK = null;
  if (NG >= 3) {
    const SA = 5.2, SB = 8.2, SX1 = 9.6, ZA = 10.2, ZM = 12.0, ZB = 13.8, hm = FH / 2, topG = YG(NG) + CH;
    const st = { mat: 'wood', color: PAL.wood, railMat: 'wood', under: 0.38 };
    const wl = (x0, z0, x1, z1, o = {}) => ik.wall('plaster', x0, z0, x1, z1, Y1, topG, { color: PAL.wall, ...o });
    wl(4.0, ZA - 0.1, SX1 + 0.2, ZA - 0.1); wl(4.0, ZB + 0.1, SX1 + 0.2, ZB + 0.1); wl(4.1, 12.5, 4.1, ZB + 0.1);
    wl(SX1 + 0.1, ZA - 0.1, SX1 + 0.1, ZB + 0.1, { window: 'window', openings: Array.from({ length: NG - 2 }, (_, i) => ({ at: 1.0, w: 1.8, y0: YG(i + 2) + hm + 0.9, y1: YG(i + 2) + hm + 2.3 })) });
    for (let k = 2; k < NG; k++) ik.box('plaster', 4.0, YG(k) + CH, ZA - 0.2, 4.2, YG(k + 1), 12.5, { color: PAL.wall });   // between the corridor walls
    ik.ceiling('ceiling', 4.0, ZA, SX1, ZB, topG);
    // up a half flight along the outside wall, turn on the landing, up the other half: on every storey
    for (let k = 2; k < NG; k++) {
      const y = YG(k);
      ik.stairs(SA, ZA + 0.1, SB, ZM - 0.08, y, y + hm, '+x', { ...st, rail: 'left' });
      ik.floor('oak', SB, ZA + 0.1, SX1, ZB - 0.1, y + hm, { thick: 0.16, color: PAL.wood });
      ik.stairs(SA, ZM + 0.08, SB, ZB - 0.1, y + hm, YG(k + 1), '-x', { ...st, rail: 'right' });
      ik.lightPanel(SB + 0.7, k + 1 < NG ? YG(k + 1) + hm - 0.17 : topG - 0.01, ZM, 0.45, 0.45, { k: 2.0 });
    }
    ik.box('plaster', SA, Y1, ZM - 0.08, SB, YG(NG) + 1.0, ZM + 0.08, { color: PAL.wall, collide: true });
    ik.box('wood', SA - 0.03, YG(NG) + 1.0, ZM - 0.11, SB + 0.03, YG(NG) + 1.05, ZM + 0.11, { color: PAL.wood });
    ik.box('plaster', SA - 0.06, Y1, ZM + 0.08, SA + 0.06, Y1 + 2.55, ZB - 0.1, { color: PAL.wall2 }); ik.solidBox(SA - 0.15, ZM, SA + 0.15, ZB, Y1, Y1 + 1.3);   // under the stairs
    for (let k = 2; k <= NG; k++) {
      ik.floor('oak', 3.95, ZA, SA, ZB, YG(k), { thick: k > 2 ? 0.3 : 0, color: PAL.wood });
      sign(ik, String(k), 4.215, YG(k) + 1.7, 13.2, 0.44, 0.44, PI / 2, { bg: PAL.accent, fg: '#ffffff', font: SERIF });
    }
    ik.railing(SA + 0.05, ZA + 0.1, SA + 0.05, ZM - 0.08, YG(NG), { glass: false, mat: 'wood' });
    sign(ik, `FLOORS 3${NG > 3 ? '–' + NG : ''} ↑`, 3.985, Y1 + 2.48, 11.3, 1.5, 0.26, -PI / 2, { bg: PAL.dark, fg: '#e3c36a' });

    const DN = ['quiet hours start at 10. we mean it', 'borrowed your charger. sorry. not sorry', 'formal date: still looking', 'LOST: one (1) letter jacket', 'nap in progress', 'knock 3x for snacks', 'do NOT ring the dinner bell at 3 am', 'chapter at 6. bring a snack', 'who ate my leftovers. i know.', 'philanthropy pancakes sun 9am!'];
    for (let k = 3; k <= NG; k++) {
      const y = YG(k), U = { y, h: CH, walls: 'plaster', wallColor: PAL.wall, ceil: 'ceiling', slab: 0.3 }, cold = k === 4;
      rm(ik, -4, 10.2, 4, 12.4, { ...U, floor: 'oak', doors: { n: [[-2.7, -1.7, 2.1], [1.6, 2.6, 2.1]], w: [[10.4, 12.2, 2.2]] }, windows: { e: [[10.7, 11.9, 0.9, 2.2]] } });
      ik.box('fabric', -3.6, y, 10.7, 3.6, y + 0.012, 11.9, { color: k % 2 ? PAL.dark : PAL.accent });
      for (const x of [-2, 2]) ik.lightPanel(x, y + CH - 0.01, 11.3, 0.5, 0.5, { k: 2.0 });
      [-2.6, -0.2, 2.2].forEach((x, i) => { const m = (k * 5 + i * 2) % members.length;
        closedDoor(ik, x, 10.2, 1, y, { color: PAL.wood, frame: '#efe9dd', decor: { num: `${k}${'ABC'[i]}`, names: [members[m], members[(m + 1) % members.length]], shape: (k + i) % 4, colors: [PAL.accent, PAL.dark], ink: '#111', ink2: '#a01313', tilt: (i - 1) * 0.04, note: DN[(k * 3 + i) % DN.length], note2: '' } }); });
      ik.plant(3.6, 12.0, { y, s: 0.9 });
      UPL[k] = [[0, y + 2.5, 11.3, 4, 9, '#fff1dc'], [-1.8, y + 2.4, 15, 5, 8, cold ? '#d6e6ff' : '#fff1dc'], [2.3, y + 2.4, 15, 4, 7, '#fff1dc'], [6.9, y + 2.6, 12, 4, 8, '#fff1dc'], [8.9, y + hm + 2.2, 12, 3, 6, '#fff1dc']];
      if (!cold) {
        ik.npc(1.0, 11.4, { y, ry: -PI / 2, name: members[9], say: ['Quiet floor. Whisper, or the study room comes for you.', 'The bathroom line moves faster if you bring a towel and look hopeful.', `Floor ${k}. The good wifi is in the study room.`] });
        // ---- the study room
        rm(ik, -4, 12.6, 0.5, 17.4, { ...U, noWalls: 's', floor: 'carpet', floorColor: soro ? '#9a8a9e' : '#4f5966', wallColor: PAL.wall2, windows: { n: [[-2.9, -0.9, 0.9, 2.2]] } });
        ik.lightPanel(-1.8, y + CH - 0.01, 15, 0.7, 0.7, { k: 2.2 });
        ik.desk(-3.1, 16.95, 0, { y, w: 1.3, d: 0.6 }); ik.desk(-0.6, 16.95, 0, { y, w: 1.3, d: 0.6 });
        ik.table(-1.7, 14.4, 2.2, 1.0, { y, top: 'wood', topColor: '#c9b79a' });
        for (const [cx, cz, ry] of [[-2.4, 13.75, 0], [-1.0, 13.75, 0], [-2.4, 15.05, PI], [-1.0, 15.05, PI]]) ik.chair(cx, cz, ry, { y, mat: 'wood', color: PAL.wood });
        for (let b = 0; b < 5; b++) ik.boxC('plastic', -2.5 + b * 0.38, y + 0.74, 14.3 + (b % 2) * 0.2, 0.22, 0.04 + (b % 3) * 0.02, 0.3, { ry: b * 0.4, color: ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#e8632a'][b] });
        ik.shelf(-3.76, 14.4, 1.8, PI / 2, { y, kind: 'books', h: 1.9 });
        panel(ik, 0.485, y + 1.55, 15.0, 2.2, 1.1, -PI / 2, (g, W, Hh) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, Hh); g.textAlign = 'center';
          g.fillStyle = '#c62828'; g.font = `800 ${Hh * 0.17}px ${MARK}`; g.fillText('QUIET HOURS', W / 2, Hh * 0.2);
          g.fillStyle = '#1f3a6b'; g.font = `600 ${Hh * 0.085}px ${MARK}`; g.fillText('finals week: 24/7. yes, even you.', W / 2, Hh * 0.4);
          g.fillStyle = '#26282c'; g.font = `600 ${Hh * 0.075}px ${MARK}`; g.fillText('∫ 1/x dx = ln|x| + C   (DO NOT FORGET THE C)', W / 2, Hh * 0.6); g.fillText(`study buddies: ${members[7]} + ${members[8]}`, W / 2, Hh * 0.76);
          g.fillStyle = PAL.accent; g.fillText('♥ coffee ♥', W / 2, Hh * 0.9); }, { px: 360 });
        ik.npc(-2.4, 15.05, { y, pose: 'read', ry: PI, name: members[7], say: ['Shh. Midterm tomorrow. Quiz me if you want to help.', 'I have read this page nine times. It is still a page.'] });
        const CARDS = ['"Mitochondria?" "The powerhouse of the cell." They nod gravely, like it is news.', '"Integral of 1/x?" "ln|x| plus C." "You forgot the C last time." "I will never forget the C again."', '"Define opportunity cost." "This. Right now. Quizzing you instead of napping."', '"Which bus goes to the ARC?" That is not on the exam. You argue about it for ten minutes anyway.', `"Last card. What is the best house on campus?" "${name}." Correct. Full marks.`];
        let fc = 0;
        ik.spot('greek-flash', -0.4, 13.6, `Quiz ${members[7]} with flashcards`, (g) => { toast(g, `Flashcards ${fc % CARDS.length + 1}/${CARDS.length}`, CARDS[fc % CARDS.length], 5200); fc++; blip(g, 880, 0.05, 'triangle', 0.05); if (fc === CARDS.length) once(g, I, 'greek.flash', 6, 'Study buddy'); }, { r: 1.1, y });
        let sd = 0;
        ik.spot('greek-snack', -0.6, 16.3, 'Open the snack drawer', (g) => { sd++; if (sd === 1) { toast(g, 'Snack drawer', 'One granola bar, slightly crushed, under a note: "FOR FINALS ONLY". It is not finals. You eat it anyway.'); give(g, 1, 'Granola bar'); } else toast(g, 'Snack drawer', any(['Empty, except for crumbs and a very old fortune cookie: "You will study soon."', 'A sticky note: "WHO ATE THE GRANOLA BAR". You close the drawer quietly.', 'Three loose coffee beans. Somebody was desperate.'])); }, { r: 0.9, y });
        // ---- the bathroom (there is always a line)
        rm(ik, 0.7, 12.6, 4, 17.4, { ...U, noWalls: 'sew', floor: 'tile', floorColor: '#e9ecef', wallColor: '#e8eef0', windows: { n: [[1.2, 2.0, 1.6, 2.3]] } });
        ik.wall('plaster', 4.1, ZB + 0.1, 4.1, 17.5, y, y + CH, { color: '#e8eef0' });
        ik.lightPanel(2.3, y + CH - 0.01, 14.6, 0.6, 0.6, { k: 2.2 });
        ik.box('tile', 0.7, y, 13.0, 4.0, y + 1.2, 13.02, { color: '#d7e3e8', skip: 'tb' });
        ik.box('wood', 0.72, y, 13.05, 1.25, y + 0.82, 15.35, { color: PAL.wood, collide: true }); ik.box('marble', 0.7, y + 0.82, 13.0, 1.32, y + 0.88, 15.4, { color: '#f0f0ec' });
        for (const z of [13.7, 14.7]) { ik.cyl('chrome', 1.0, y + 0.885, z, 0.17, 0.14, 0.01, { color: '#dfe3e6', seg: 16 }); ik.tube('chrome', [0.78, y + 0.88, z], [0.78, y + 1.08, z], 0.015, 6); ik.tube('chrome', [0.78, y + 1.08, z], [0.92, y + 1.08, z], 0.012, 6); }
        ik.box('chrome', 0.7, y + 1.15, 13.05, 0.715, y + 2.1, 15.35, { color: '#e9eef3' });
        ik.geo('plastic', new THREE.SphereGeometry(0.05, 10, 8), 1.15, y + 0.93, 15.15, { color: '#ffd23b' }); ik.geo('plastic', new THREE.SphereGeometry(0.032, 8, 6), 1.15, y + 0.99, 15.1, { color: '#ffd23b' });
        ik.box('tile', 2.3, y, 15.7, 2.36, y + 2.1, 17.4, { color: '#dfe7ea', collide: true });
        ik.box('fabric', 0.75, y + 0.25, 15.66, 2.3, y + 2.0, 15.7, { color: PAL.accent }); ik.box('fabric', 2.36, y + 0.25, 15.66, 3.98, y + 2.0, 15.7, { color: '#cfe3ef' });
        ik.tube('chrome', [0.72, y + 2.02, 15.68], [3.98, y + 2.02, 15.68], 0.012, 6); ik.solidBox(0.7, 15.6, 4.0, 17.4, y, y + 2.1);
        for (let t = 0; t < 3; t++) ik.box('fabric', 3.94, y + 1.05, 13.3 + t * 0.55, 4.0, y + 1.65, 13.7 + t * 0.55, { color: [PAL.accent, '#f4ead8', PAL.sofa][t] });
        let sh = 0;
        ik.spot('greek-shower', 2.6, 15.0, 'Wait for a shower', (g) => { sh++;
          if (sh === 1) toast(g, 'Occupied', 'Somebody is singing the fight song in there. Badly. With feeling.');
          else if (sh === 2) toast(g, 'Still occupied', 'The singing has reached the key change. There is no key change in the fight song.');
          else if (sh === 3) { toast(g, 'Free!', 'The hot water lasts eleven glorious seconds. Worth every one.'); bell(g, 990, 0.12); once(g, I, 'greek.shower', 5, 'Got a hot shower'); }
          else toast(g, 'Shower', any(['Cold. Of course it is cold.', 'Occupied again. The line is a way of life up here.'])); }, { r: 1.0, y });
        ik.spot('greek-mirror', 1.6, 14.2, 'Wipe the fogged mirror', (g) => { toast(g, 'Fogged mirror', `Somebody wrote in the steam: ${any(['"YOU GOT THIS :)"', `"${LT.glyphs} > everyone"`, '"call your mom"', '"who keeps using my shampoo"'])}`); once(g, I, 'greek.mirror', 3, 'Mirror message'); }, { r: 0.9, y });
      } else {
        // ---- the cold dorm: bunks, windows open all winter, everyone asleep
        rm(ik, -4, 12.6, 0.5, 17.4, { ...U, noWalls: 's', floor: 'oak', wallColor: '#e6ecf2', windows: { e: [[13.0, 14.6, 0.9, 2.3]] } });
        ik.pendant(-1.8, y + CH, 14.2, { drop: 0.6, r: 0.16, shade: '#cfd8e0', k: 3 });
        ik.box('plaster', -4.0, y + 0.9, 13.0, -3.8, y + 0.96, 14.6, { color: '#ffffff' });
        [-3.3, -1.75, -0.2].forEach((x, i) => { const du = [PAL.accent, PAL.dark, PAL.sofa][i];
          bed(ik, x, 16.35, 0.95, PI, { y, duvet: du, frame: PAL.wood }); loftBed(ik, x - 0.5, 15.3, x + 0.5, 17.35, y, { duvet: i === 1 ? PAL.accent : PAL.dark, frame: PAL.wood, open: 'x0' });
          if (i !== 2) ik.boxC('fabric', x, y + 0.6, 16.0, 0.55, 0.22, 1.2, { color: du }); });
        sign(ik, 'COLD DORM  ·  WHISPER', -1.75, y + 2.45, 12.62, 2.2, 0.3, 0, { bg: '#1d2a3a', fg: '#cfe3ff' });
        ik.npc(-2.8, 13.4, { y, ry: PI / 2, name: members[10], say: ['Welcome to the cold dorm. It is cold. That is the whole name.', 'Nobody has closed that window since 1962. Please do not be the one.'] });
        let cw = 0;
        ik.spot('greek-coldwin', -3.4, 13.8, 'Close the window', (g) => { cw++; toast(g, 'Cold dorm', cw === 1 ? 'A voice from under a blanket: "Tradition." You leave it cracked open.' : any(['You touch the window. Three people hiss at you in their sleep.', 'Snow drifts onto the sill. Somebody sighs happily.'])); once(g, I, 'greek.coldwin', 2, 'Respected the cold dorm'); }, { r: 1.0, y });
        ik.spot('greek-nap', -1.75, 14.8, 'Take a nap in a bunk', (g) => { toast(g, 'Power nap', any(['You sleep eleven minutes. It feels like a full night. The cold air is doing something.', 'You wake up with somebody else\'s blanket and no regrets.', 'zzz... You dream about the dinner bell. You wake up. It was the dinner bell.']), 4600); once(g, I, 'greek.nap', 5, 'Napped in the cold dorm'); }, { r: 1.1, y });
        // ---- storage: forty years of formals in boxes
        rm(ik, 0.7, 12.6, 4, 17.4, { ...U, noWalls: 'sew', floor: 'oak', floorColor: '#8a6a4a', wallColor: '#d9cfbf', ceilColor: '#bfb4a2' });
        ik.wall('plaster', 4.1, ZB + 0.1, 4.1, 17.5, y, y + CH, { color: '#d9cfbf' });
        ik.pendant(2.3, y + CH, 15.0, { drop: 0.7, r: 0.12, shade: '#3a3a3a', k: 2 });
        ik.shelf(3.77, 15.4, 2.6, -PI / 2, { y, kind: 'boxes', h: 2.0 });
        for (const [bx, bz, bh, ry] of [[1.2, 16.9, 0.5, 0.1], [1.25, 16.85, 0.4, -0.2], [2.0, 17.0, 0.45, 0.3], [1.1, 15.9, 0.35, 0]]) ik.boxC('plastic', bx, y + (bz === 16.85 ? 0.5 : 0), bz, 0.6, bh, 0.5, { ry, color: ['#b48a5a', '#c9a36d', '#a07a4d'][Math.floor(bx * 3) % 3] });
        ik.solidBox(0.8, 15.6, 2.4, 17.4, y, y + 1.0);
        ik.tube('chrome', [2.6, y + 1.6, 16.95], [3.5, y + 1.6, 16.95], 0.015, 6);
        for (let gmt = 0; gmt < 6; gmt++) ik.box('fabric', 2.65 + gmt * 0.14, y + 0.7, 16.75, 2.75 + gmt * 0.14, y + 1.58, 17.15, { color: [PAL.accent, '#1c1c1f', '#e3c36a', PAL.sofa, '#13294b', '#f4ead8'][gmt] });
        const old = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshStandardMaterial({ color: '#9aa0a8', metalness: 0.8, roughness: 0.5, flatShading: true })); old.position.set(1.25, y + 0.68, 16.85 + 0.0); ik.root.add(old);
        panel(ik, 0.72, y + 1.35, 14.4, 1.6, 1.0, PI / 2, (g, W, Hh) => drawComposite(g, W, Hh, { seed: (H.seed | 0) + 78, soro, glyphs: LT.glyphs, words: LT.words, year: 1978, accent: '#8a6a3a' }), { px: 300 });
        const DIG = ['Forty plastic champagne flutes, one of them glued to a tiara.', 'A banner: "FORMAL 2009: A NIGHT IN PARIS". The Eiffel Tower is made of foil and hope.', 'At the very bottom, wrapped in a sash: the old chapter gavel, missing for years. Somebody downstairs is going to cry.'];
        let dg = 0;
        ik.spot('greek-boxes', 2.0, 15.0, 'Dig through the formal boxes', (g) => { const t = DIG[Math.min(dg, 2)]; dg++; toast(g, dg >= 3 ? 'The lost gavel!' : 'Formal boxes', dg > 3 ? 'Nothing but tinsel now. So much tinsel.' : t, 5200);
          if (dg === 3) { bell(g, 1180, 0.18); once(g, I, 'greek.oldgavel', 10, 'Found the lost gavel'); } }, { r: 1.0, y });
        ik.spot('greek-oldcomp', 1.3, 14.3, 'Study the 1978 composite', (g) => { toast(g, `${LT.words}, 1978`, soro ? 'Feathered hair as far as the eye can see. One person is clearly wearing a sleeping bag as a dress.' : 'Every single person has the same moustache. Including, somehow, the house dog.'); once(g, I, 'greek.oldcomp', 3, 'Old composite'); }, { r: 0.9, y });
      }
    }
  }

  // ================================================================== the basement social room
  ik.floor('oak', 1.8, 10.2, 3.6, 10.95, 0);
  ik.wall('plaster', 1.7, 10.2, 1.7, 16.2, YB, GH, { color: PAL.wall }); ik.wall('plaster', 3.7, 10.2, 3.7, 16.2, YB, GH, { color: PAL.wall });
  ik.stairs(1.9, 10.9, 3.5, 16.0, YB, 0, '-z', { mat: 'wood', color: PAL.wood });
  ik.ceiling('ceiling', 1.8, 10.2, 3.6, 16.2, GH - 0.1);
  sign(ik, 'THE BASEMENT ↓', 2.7, 2.42, 9.98, 1.5, 0.26, PI, { bg: '#17191d', fg: '#ff5fa2', glow: 1.5 });
  rm(ik, -7, 16.2, 7, 25, { y: YB, h: 2.7, floor: 'concrete', floorColor: '#6f6c68', walls: 'brick', wallColor: '#7a4a3c', ceil: 'ceiling', ceilColor: '#3a3a40', doors: { s: [[1.9, 3.5, 2.2]] } });
  const DF = { x0: -4.6, z0: 18.6, x1: 0.2, z1: 23.0 };
  const dcv = document.createElement('canvas'); dcv.width = 96; dcv.height = 88; const dg = dcv.getContext('2d');
  const dtex = new THREE.CanvasTexture(dcv); dtex.colorSpace = THREE.SRGBColorSpace; dtex.magFilter = THREE.NearestFilter;
  const dfloor = new THREE.Mesh(new THREE.PlaneGeometry(DF.x1 - DF.x0, DF.z1 - DF.z0), new THREE.MeshBasicMaterial({ map: dtex })); dfloor.rotation.x = -PI / 2; dfloor.position.set((DF.x0 + DF.x1) / 2, YB + 0.02, (DF.z0 + DF.z1) / 2); ik.root.add(dfloor);
  const PC = ['#ff3b8d', '#3bd1ff', '#ffd23b', '#7dff6a', '#b06aff', '#ff7a1e'];
  const drawFloor = (on, beat) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { dg.fillStyle = on ? ((a + b + beat) % 3 === 0 ? PC[(a * 3 + b + beat) % 6] : '#1a1420') : ((a + b) % 2 ? '#2a2a30' : '#33333a'); dg.fillRect(b * 12, a * 11, 12, 11); dg.strokeStyle = '#0a0a0c'; dg.strokeRect(b * 12 + 0.5, a * 11 + 0.5, 11, 10); } dtex.needsUpdate = true; };
  drawFloor(false, 0);
  const discoM = new THREE.MeshStandardMaterial({ color: '#dfe6ee', metalness: 1, roughness: 0.12, flatShading: true });
  const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), discoM); disco.position.set(-2.2, YB + 2.3, 20.8); ik.root.add(disco);
  ik.tube('metal', [-2.2, YB + 2.7, 20.8], [-2.2, YB + 2.54, 20.8], 0.008, 4);
  // DJ booth and speakers
  ik.counter(-2.2, 24.0, 2.6, 0, { y: YB, body: 'wood', bodyColor: '#17191d', top: 'metal', topColor: '#2a2d33', register: false, h: 1.0, d: 0.7 });
  for (const s of [-1, 1]) { ik.cyl('plastic', -2.2 + s * 0.6, YB + 1.0, 24.0, 0.2, 0.2, 0.03, { color: '#111', seg: 18 }); ik.box('matte', -2.2 + s * 2.2 - 0.35, YB, 24.2, -2.2 + s * 2.2 + 0.35, YB + 1.5, 24.85, { color: '#121214', collide: true });
    for (const y of [0.45, 1.1]) ik.cyl('matte', -2.2 + s * 2.2, YB + y, 24.17, 0.2, 0.2, 0.04, { rx: PI / 2, color: '#2c2c31', seg: 16 }); }
  const djIdx = ik.npcs.length; ik.npc(-2.2, 24.6, { y: YB, pose: 'serve', ry: PI, name: `DJ ${members[6]}` });
  // the root beer bar
  ik.counter(-5.9, 17.6, 2.0, 0, { y: YB, body: 'wood', bodyColor: PAL.wood, top: 'wood', register: false });
  ik.cyl('wood', -6.2, YB + 1.05, 17.6, 0.2, 0.2, 0.42, { color: '#8a5a2b', seg: 14 }); ik.cyl('chrome', -6.2, YB + 1.2, 17.38, 0.015, 0.015, 0.1, { rx: PI / 2 });
  sign(ik, 'ROOT BEER ON TAP', -5.9, YB + 2.15, 16.22, 1.9, 0.3, 0, { bg: '#241812', fg: '#ffd27a', glow: 1.3 });
  ik.sofa(6.3, 20.5, 2.6, -PI / 2, { y: YB, color: PAL.sofa }); ik.sofa(4.9, 24.4, 2.2, PI, { y: YB, color: PAL.dark });
  ik.npc(6.25, 20.0, { y: YB, pose: 'sit', ry: -PI / 2, say: ['By day this room is a couch and an echo.', 'After dark: lights, root beer, and one playlist everybody pretends to hate.'] });
  const partyLights = stringLights(ik, [[-6.95, YB + 2.5, 16.3], [-6.95, YB + 2.5, 24.95], [6.95, YB + 2.5, 24.95], [6.95, YB + 2.5, 16.3]], { colors: PC, gap: 0.45, on: false });
  sign(ik, soro ? "MOMS WEEKEND  ·  WELCOME" : "DADS WEEKEND  ·  WELCOME", 4.4, YB + 2.1, 24.98, 3.4, 0.4, PI, { bg: PAL.accent, fg: '#ffffff' });
  ik.poster(6.97, YB + 1.6, 18.0, 0.7, 1.0, -PI / 2, { title: LT.glyphs, sub: 'formal: bring a tie and a snack', colors: [PAL.dark, '#e3c36a', '#ffffff'] });
  ik.poster(-6.97, YB + 1.6, 22.5, 0.7, 1.0, PI / 2, { title: 'KARAOKE', sub: 'every other Thursday. be brave.', colors: ['#1d1f21', '#ff5fa2', '#ffffff'] });
  ik.poster(-6.97, YB + 1.6, 20.6, 0.7, 1.0, PI / 2, { title: 'PHILANTHROPY', sub: 'pancakes for a cause, Sunday', colors: [PAL.accent, '#ffd27a', '#ffffff'] });
  // foosball
  ik.box('wood', 3.2, YB + 0.72, 18.0, 4.6, YB + 0.92, 18.8, { color: '#8a5a2b' }); ik.box('paint', 3.28, YB + 0.86, 18.08, 4.52, YB + 0.865, 18.72, { color: '#2f8f4a' });
  for (const [lx, lz] of [[3.3, 18.1], [4.5, 18.1], [3.3, 18.7], [4.5, 18.7]]) ik.boxC('wood', lx, YB, lz, 0.08, 0.72, 0.08, { color: '#3a2618' });
  for (let k = 0; k < 4; k++) ik.tube('chrome', [3.45 + k * 0.3, YB + 0.98, 17.8], [3.45 + k * 0.3, YB + 0.98, 19.0], 0.01, 5);
  ik.solidBox(3.2, 18.0, 4.6, 18.8, YB, YB + 0.95);
  ik.box('glow', 3.75, YB + 0.866, 18.3, 4.05, YB + 0.868, 18.5, { color: new THREE.Color('#fff7a8').multiplyScalar(1.3) });
  const foos = { on: false, t: 0, score: [0, 0], spot: null };
  ik.spot('greek-foos', 3.9, 19.4, 'Play foosball', (g, s) => {
    foos.spot = s;
    if (!foos.on) { foos.on = true; foos.t = 0; s.label = 'Spin the rod!'; blip(g, 900, 0.04, 'square', 0.05); return; }
    const ph = (foos.t * 0.8) % 1, good = ph > 0.36 && ph < 0.64;                 // the marker sweeps; stop it in the middle
    foos.on = false; s.label = 'Play foosball';
    if (good) { foos.score[0]++; blip(g, 1320, 0.15, 'triangle', 0.1); toast(g, 'GOAL!', `A clean wrist shot. You ${foos.score[0]}, the house ${foos.score[1]}.`); give(g, 2, 'Foosball goal'); if (foos.score[0] >= 3) once(g, I, 'greek.foos', 10, 'Foosball hat-trick'); }
    else { foos.score[1]++; toast(g, 'Foosball', `You spin the rod like a helicopter. That is illegal and also it missed. You ${foos.score[0]}, the house ${foos.score[1]}.`); }
  }, { r: 1.1, y: YB });
  const marker = glowMesh(ik, new THREE.SphereGeometry(0.03, 8, 6), '#ffffff', 3.9, YB + 0.9, 18.4);
  const dancers = [[-3.4, 20.0], [-1.2, 19.6], [-2.6, 21.8], [-0.8, 21.6]].map(([x, z], i) => { const idx = ik.npcs.length; ik.npc(x, z, { y: YB, ry: i * 1.7 }); return { idx, x, z, ph: i * 1.3 }; });
  const party = { on: false, forced: null, beat: 0, t: 0, bpm: 118, drops: 0 };
  ik.spot('greek-switch', 2.7, 16.9, 'Flip the party switch', (g) => { party.forced = !(party.forced ?? isNight()); toast(g, 'Basement', party.forced ? (isNight() ? 'Lights down, floor on. The basement wakes up.' : 'It is the middle of the day. The disco ball does not care.') : 'House lights up. Everyone squints and pretends they were just leaving.'); blip(g, 500, 0.08, 'square', 0.06); once(g, I, 'greek.party', 8, 'Started the party'); }, { r: 0.9, y: YB });
  ik.box('plastic', 3.62, YB + 1.2, 16.85, 3.66, YB + 1.36, 16.97, { color: '#f2efe8' });
  ik.spot('greek-dj', -2.2, 23.2, 'Ask the DJ to drop the beat', (g) => {
    if (!party.on) return toast(g, `DJ ${members[6]}`, 'Sound check. Flip the switch by the stairs, or come back after dark.');
    party.drops++; party.bpm = [118, 128, 140, 100][party.drops % 4]; party.jump = 1; blip(g, 60, 0.5, 'sine', 0.2);
    toast(g, `DJ ${members[6]}`, any(['"This one is for the house!" The floor goes off.', '"Requests are a dollar. Good requests are free." The beat changes.', 'An air horn. Nobody knows where the air horn came from.'])); once(g, I, 'greek.dj', 8, 'Dropped the beat');
  }, { r: 1.2, y: YB });
  ik.spot('greek-dance', -2.2, 20.8, 'Bust a move', (g) => { if (!party.on) return toast(g, 'Dance floor', 'You dance alone in an empty basement at ' + (isNight() ? 'night' : 'two in the afternoon') + '. Honestly? Iconic.'); party.jump = 1; toast(g, 'Dance floor', any(['A circle opens. You commit fully. The circle approves.', 'You attempt the worm. It is more of a caterpillar. Cheers anyway.', 'Somebody yells "I-L-L!" The whole basement answers "I-N-I!"'])); give(g, 1, 'Dance'); once(g, I, 'greek.dance', 8, 'Danced in the basement'); }, { r: 1.3, y: YB });

  // ================================================================== lights and life
  const LG = {
    0: [[0, 4.6, 3, 8, 14, '#fff1dc'], [8, 2.9, 5, 6, 11, '#fff1dc'], [-8, 2.9, 5, 6, 11, '#fff1dc'], [10.5, 0.9, 3.8, 3, 5, '#ff8a3a'], [0, Y1 + 2.4, 11.3, 5, 8, '#fff1dc'], [-1.8, Y1 + 2.4, 15, 5, 8, '#fff1dc'], [2.7, 2.6, 12.5, 4, 8, '#fff1dc']],
    b: [[-2.2, YB + 2.4, 20.8, 7, 12, '#fff1dc'], [4.5, YB + 2.4, 20, 5, 10, '#fff1dc'], [2.7, YB + 2.4, 17, 4, 8, '#fff1dc'], [-5.5, YB + 2.4, 18, 4, 8, '#fff1dc']],
  };
  for (const k in UPL) LG['u' + k] = UPL[k];
  if (NG >= 3) LG[0].push([6.9, Y1 + 2.6, 12, 4, 8, '#fff1dc']);
  const upOf = (py) => clamp(Math.floor((py - Y1 + 0.6) / FH) + 2, 3, NG);
  const setLights = (k, c1, c2) => { ik.lights.length = 0; LG[k].forEach(([x, y, z, kk, d, c], i) => ik.light(x, y, z, { k: c1 ? kk * 1.5 : kk, dist: d, color: c1 ? (i % 2 ? c2 : c1) : c })); };
  setLights(0);
  let zone = 0;
  ik.onUpdate((dt, t, g, it) => {
    const P = g.player, [px, pz] = localOf(it, P), py = P.pos.y, z = py < -1.4 ? 'b' : NG >= 3 && py > Y1 + FH - 0.6 ? 'u' + upOf(py) : 0;
    if (NG >= 3) { const kf = py > Y1 + FH - 0.6 ? upOf(py) : py > Y1 - 0.6 ? 2 : py < -1.4 ? 0 : 1;
      if (kf !== upK) { const was = upK; upK = kf; if (was !== null && kf >= 3 && kf > was) { const [t1, t2] = FLN[kf] || ['', ''];
        if (kf === NG && once(g, I, `greek.top:${H.seed | 0}`, 4, `Top floor of ${name}`)) toast(g, `Floor ${kf}: the top`, `${t1}. ${t2}`, 3800); else toast(g, `Floor ${kf} · ${t1}`, t2, 2600); } } }
    flames.forEach((f, k) => { f.scale.y = 0.8 + 0.35 * Math.sin(t * (9 + k * 2.3) + k); f.position.y = 0.2 + 0.25 * f.scale.y; });
    const want = party.forced ?? isNight();
    let relight = false;
    if (z !== zone) { zone = z; relight = true; }
    if (want !== party.on) { party.on = want; partyLights.set(want); drawFloor(want, 0); relight = true; }
    party.t += dt;
    const beatLen = 60 / party.bpm, beat = Math.floor(party.t / beatLen);
    if (party.on && beat !== party.beat) { party.beat = beat; drawFloor(true, beat); if (z === 'b') { blip(g, beat % 2 ? 95 : 70, 0.12, 'sine', 0.14); if (beat % 2 === 0) relight = true; } }
    if (relight) { const dark = z === 'b' && party.on; if (dark) setLights('b', PC[beat % 6], PC[(beat + 3) % 6]); else setLights(z);
      ik.keyK = dark ? 0.1 : 0.9; ik.ambient = dark ? { sky: '#8a7ad0', ground: '#2a2030', k: 0.3, env: 0.3 } : AMB; if (I && I.lightUp) I.lightUp(it); }
    it.ik.exposure = z === 'b' && party.on ? 0.9 : 1;
    disco.rotation.y += dt * (party.on ? 1.4 : 0.1);
    party.jump = Math.max(0, (party.jump || 0) - dt * 1.5);
    const ph = party.t / beatLen * PI;
    for (const d of dancers) { const n = it.npcs[d.idx]; if (!n) continue;
      if (party.on) { n.holder.position.set(d.x + Math.sin(ph * 0.5 + d.ph) * 0.18, YB + Math.abs(Math.sin(ph + d.ph)) * (0.07 + party.jump * 0.3), d.z + Math.cos(ph * 0.25 + d.ph) * 0.15); n.holder.rotation.y += dt * (0.8 + party.jump * 6) * (d.ph > 2 ? -1 : 1); }
      else n.holder.position.set(d.x * 0.3 + 4.4, YB, 22.6 + (d.z - 20.8) * 0.5); }
    const dj = it.npcs[djIdx]; if (dj) dj.holder.position.y = YB + (party.on ? Math.abs(Math.sin(ph)) * 0.04 : 0);
    if (foos.on) { foos.t += dt; marker.visible = true; marker.position.x = 3.35 + (((foos.t * 0.8) % 1)) * 1.1; if (foos.t > 8 || Math.hypot(px - 3.9, pz - 19.4) > 3) { foos.on = false; if (foos.spot) foos.spot.label = 'Play foosball'; } } else marker.visible = false;
  });
}

// ============================================================================================== HOUSE
function house(ik, ctx, H) {
  const I = ctx.interiors;
  const r = rng(((H.seed | 0) + 3) * 2654435761), pick = (a) => a[Math.floor(r() * a.length)];
  const wallC = pick(['#ece6da', '#e4e8de', '#e9e1d2', '#e3e7ec', '#efe3d6']), accent = pick(['#7a1f2b', '#2f5d4a', '#27406a', '#c8551f', '#5d3a7a']), wood = pick(['#6e4a34', '#8f6646', '#4a3222']);
  const sofaC = pick(['#5b6470', '#7a4a3a', '#3f6f63', '#6a5a8a', '#8a6a3a']);
  const GH = 2.7, Y1 = 3.05, CH = 2.5, YS = -2.8;
  const siding = pick(['#d9cdb4', '#b9c4c9', '#c9b8a0', '#cfd6c4', '#d6c1b4']);
  const surprise = pick(['train', 'squirrel', 'band']);
  const mates = NAMES.slice().sort(() => r() - 0.5);
  ik.ambient = { sky: '#fff1dc', ground: '#6b5d4c', k: 0.64, env: 0.6 };
  // ================================================================== the porch (yes, there is a couch)
  rm(ik, -4.5, 0, 4.5, 2.4, { h: 2.6, floor: 'oak', floorColor: '#b9b2a6', walls: 'plaster', wallColor: siding, ceil: 'plaster', ceilColor: '#cfe0e6',
    doors: { s: [[-0.6, 0.6, 2.15]], n: [[-0.5, 0.5, 2.1]] }, windows: { s: [[-4.2, -1.2, 0.85, 2.2], [1.2, 4.2, 0.85, 2.2]], e: [[0.3, 2.1, 0.85, 2.2]], w: [[0.3, 2.1, 0.85, 2.2]] } });
  ik.entrance({ w: 1.2, h: 2.15 });
  ik.sofa(-2.9, 1.75, 2.2, PI, { color: pick(['#7a6a3a', '#8a4a3a', '#5a6a4a', '#6a5a70']) });
  ik.boxC('wood', -1.5, 0, 1.8, 0.4, 0.45, 0.4, { color: wood }); ik.cyl('plastic', -1.5, 0.45, 1.8, 0.04, 0.035, 0.11, { color: '#c62828', seg: 8 });
  ik.plant(3.9, 1.9, { s: 0.9 }); ik.boxC('fabric', 3.0, 0, 1.9, 0.9, 0.02, 0.5, { color: accent });
  for (let k = 0; k < 3; k++) ik.boxC('matte', 2.6 + k * 0.35, 0.02, 1.9, 0.11, 0.1, 0.28, { ry: 0.2 * k, color: ['#2b2d30', '#f2efe8', '#7a4a3a'][k] });
  const porchL = stringLights(ik, [[-4.45, 2.4, 0.05], [4.45, 2.4, 0.05]], { colors: ['#ffd27a', '#fff1dc'], gap: 0.4 });
  let sits = 0;
  ik.spot('house-couch', -2.9, 1.0, 'Sit on the porch couch', (g) => { sits++; toast(g, 'Porch couch', ['It has been outside since 2014. It has seen things. It is extremely comfortable.', 'A neighbour waves. A squirrel judges. A bus goes by. This is the good life.', 'You sink a little further. The couch has accepted you as one of its own.'][(sits - 1) % 3]); once(g, I, 'house.couch', 5, 'Porch sitter'); }, { r: 1.0 });
  // ================================================================== living room and kitchen
  rm(ik, -4.5, 2.6, 1, 8.6, { h: GH, noWalls: 's', floor: 'oak', walls: 'plaster', wallColor: wallC, ceil: 'ceiling', doors: { w: [[4.2, 6.4, 2.2]] }, windows: { e: [[4.2, 6.6, 0.9, 2.2]] } });
  ik.box('fabric', -3.6, 0, 3.6, -0.2, 0.014, 7.4, { color: accent });
  ik.sofa(-1.9, 7.9, 2.3, PI, { color: sofaC }); ik.sofa(-3.9, 5.4, 1.5, PI / 2, { color: sofaC });
  ik.table(-1.9, 6.2, 1.2, 0.6, { h: 0.42 });
  ik.box('wood', -3.0, 0, 2.62, -0.9, 0.5, 3.05, { color: wood, collide: true }); ik.boxC('plastic', -1.95, 0.5, 2.8, 1.5, 0.88, 0.06, { color: '#141518' });
  ik.screen('scores', -1.95, 0.96, 2.84, 1.42, 0.8, {});
  ik.shelf(0.75, 4.0, 1.6, -PI / 2, { kind: 'books', h: 1.9, frame: wood });
  ik.poster(-2.6, 1.75, 8.575, 0.7, 0.95, PI, { title: pick(['CORN', 'GREEN ST', 'ILLINOIS']), sub: pick(['est. forever', 'open late', 'flat and proud']), colors: [accent, '#f2b134', '#f4ead8'] });
  ik.poster(-1.2, 1.75, 8.575, 0.7, 0.95, PI, { title: pick(['THE QUAD', 'BUS 22', 'HOUSE RULES']), sub: pick(['touch grass', 'it will come', '1. dishes  2. see rule 1']), colors: ['#1d1f21', accent, '#ffffff'] });
  ik.plant(0.4, 8.0, { s: 1.1 }); ik.lightPanel(-1.8, GH - 0.01, 5.6, 0.5, 0.5, { k: 2.6, color: '#ffe9c4' }); ik.lightPanel(2.85, GH - 0.01, 5.4, 0.5, 0.5, { k: 2.6 });
  sign(ik, String(100 + ((H.seed | 0) * 37) % 900), 1.0, 1.9, 2.38, 0.5, 0.2, PI, { bg: '#26282c' });
  ik.npc(-1.5, 7.85, { pose: 'sit', ry: PI, name: mates[0], say: ['Rent is due on the first. The landlord answers email on the never.', 'We have four roommates and one working burner. It builds character.', surprise === 'squirrel' ? 'Have you heard something scratching upstairs? Because I have.' : surprise === 'train' ? `Do not ask ${mates[1]} about the basement unless you have an hour.` : 'Band practice is Thursday. Bring earplugs or a tambourine.'] });
  // a cat on the armchair
  const catC = pick(['#d98a3a', '#f2efe8', '#e0a060', '#2b2b2e']);
  { const b = new THREE.SphereGeometry(0.16, 10, 8); b.scale(1.5, 0.75, 1); ik.geo('fabric', b, -3.9, 0.56, 5.3, { color: catC }); ik.geo('fabric', new THREE.SphereGeometry(0.095, 10, 8), -3.72, 0.66, 5.48, { color: catC });
    for (const s of [-1, 1]) ik.geo('fabric', new THREE.ConeGeometry(0.03, 0.06, 4), -3.72 + s * 0.05, 0.76, 5.48, { color: catC }); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 6).translate(0, 0.15, 0), new THREE.MeshStandardMaterial({ color: catC, roughness: 1 })); tail.position.set(-4.1, 0.56, 5.2); ik.root.add(tail);
  let pets = 0;
  ik.spot('house-cat', -3.2, 5.4, 'Pet the cat', (g) => { pets++; for (let k = 0; k < 4; k++) setTimeout(() => blip(g, 62 + k * 3, 0.18, 'sawtooth', 0.04), k * 180); toast(g, 'The cat', pets % 4 === 0 ? 'Too many pets. You receive The Look. Then a headbutt. Mixed signals.' : any(['Purrrrr. The cat allows it.', 'The cat is technically not on the lease. The cat runs this house.', 'A slow blink. You have been approved.'])); once(g, I, 'house.cat', 6, 'Cat approved'); }, { r: 0.9 });
  rm(ik, 1.2, 2.6, 4.5, 8.6, { h: GH, noWalls: 'se', floor: 'checker', walls: 'plaster', wallColor: wallC, ceil: 'ceiling', doors: { n: [[1.6, 2.6, 2.1]] }, windows: { w: [[4.4, 6.4, 1.1, 2.2]] } });
  ik.wall('plaster', 1.1, 2.5, 1.1, 8.7, 0, GH, { color: wallC, openings: [{ at: 1.7, w: 2.2, y0: 0, y1: 2.2 }] });
  ik.counter(4.15, 5.4, 4.6, -PI / 2, { body: 'wood', bodyColor: '#e9e4d8', top: 'marble', register: false, h: 0.92, d: 0.62 });
  ik.boxC('metal', 4.15, 0.92, 6.9, 0.5, 0.02, 0.55, { color: '#2b2d30' }); for (const [a, b] of [[-0.12, -0.14], [0.12, -0.14], [-0.12, 0.14], [0.12, 0.14]]) ik.cyl('matte', 4.15 + a, 0.94, 6.9 + b, 0.07, 0.07, 0.01, { color: '#111', seg: 10 });
  ik.boxC('metal', 4.15, 0.9, 4.4, 0.42, 0.03, 0.6, { color: '#9aa0a6' }); for (let k = 0; k < 5; k++) ik.cyl('plastic', 4.12 + (k % 2) * 0.06, 0.93 + k * 0.018, 4.4 + (k % 3) * 0.05 - 0.05, 0.11, 0.09, 0.016, { color: '#f4f1ea', seg: 10 });
  ik.box('metal', 3.75, 0, 2.7, 4.45, 1.8, 3.4, { color: '#e9e9e9', collide: true }); ik.box('chrome', 3.73, 0.9, 2.78, 3.75, 1.5, 2.81, {});
  for (let k = 0; k < 5; k++) ik.boxC('plastic', 3.74, 1.0 + (k % 3) * 0.22, 2.95 + (k % 2) * 0.22, 0.006, 0.12, 0.12, { color: ['#ffe14a', '#ff9be0', '#7ad1ff', '#b6ff8a', '#ffb347'][k] });
  ik.roundTable(2.2, 4.3, 0.5); ik.chair(2.2, 3.55, 0); ik.chair(2.95, 4.3, -PI / 2); ik.chair(2.2, 5.05, PI);
  const FR = [`A shelf labelled "${mates[1]}". A shelf labelled "${mates[2]}". A shelf labelled "NOT YOURS". You get the door.`, 'One jar of pickles, owned by nobody, older than the lease.', 'Leftover pad thai with a sticky note: "I counted the noodles."', 'Seven kinds of hot sauce and no food.'];
  let fr = 0, dishes = 0;
  ik.spot('house-fridge', 3.2, 3.2, 'Check the fridge', (g) => { blip(g, 240, 0.1, 'sine', 0.06); toast(g, 'Fridge', FR[fr++ % 4], 4800); }, { r: 0.9 });
  ik.spot('house-dishes', 3.4, 4.5, 'Wash one dish', (g) => { dishes++; blip(g, 1500 + dishes * 40, 0.08, 'sine', 0.05); if (dishes < 5) toast(g, 'The sink', `You wash one dish. ${5 - dishes} to go. The chore wheel on the fridge has not been spun since August.`); else { toast(g, 'The sink', 'The sink is EMPTY. A roommate gasps from the next room. You are a hero. By tomorrow it will be full again.', 5200); once(g, I, 'house.dishes', 12, 'Did all the dishes'); dishes = 0; } }, { r: 0.9 });
  // ================================================================== back hall, stairs up, bedroom
  rm(ik, -4.5, 8.8, 4.5, 9.9, { h: Y1 + CH, floor: 'oak', walls: 'plaster', wallColor: wallC, ceil: 'ceiling', noWalls: 's', doors: { n: [[3.2, 4.2, 2.1]] } });
  ik.stairs(-3.5, 8.85, 1.0, 9.85, 0, Y1, '-x', { mat: 'wood', color: wood, rail: 'right' });
  ik.floorZone([[-4.6, 8.5], [-3.45, 8.5], [-3.45, 9.9], [-4.6, 9.9]], Y1);
  ik.box('oak', -4.5, Y1 - 0.2, 8.8, -3.5, Y1, 9.9, {});
  ik.wall('plaster', -4.6, 8.7, 1.1, 8.7, GH, Y1, { color: wallC });
  ik.wall('plaster', -4.6, 8.7, 1.1, 8.7, Y1, Y1 + CH, { color: wallC, openings: [{ at: 0.2, w: 0.9, y0: Y1, y1: Y1 + 2.05 }] });
  ik.wall('plaster', 1.1, 8.7, 4.6, 8.7, GH, Y1 + CH, { color: wallC });
  rm(ik, -4.5, 2.6, 1, 8.6, { y: Y1, h: CH, noWalls: 'n', floor: 'carpet', floorColor: '#8a8478', walls: 'plaster', wallColor: pick(['#e6ebe4', '#ebe6ee', '#efe7d8']), ceil: 'ceiling', slab: 0.3, windows: { s: [[-3.2, -0.6, 0.9, 2.1]], e: [[4.4, 6.4, 0.9, 2.1]] } });
  bed(ik, -1.4, 3.75, 1.5, 0, { y: Y1, duvet: accent, frame: wood });
  ik.desk(0.6, 6.4, PI / 2, { y: Y1, w: 1.2, d: 0.6 });
  ik.box('wood', -4.45, Y1, 3.0, -3.9, Y1 + 1.1, 4.4, { color: wood, collide: true });
  clothesPile(ik, -3.6, Y1, 6.9, 1.0, (H.seed | 0) + 2);
  ik.poster(-4.47, Y1 + 1.7, 6.0, 0.6, 0.85, PI / 2, { title: pick(['CORN', 'BUS 22', 'QUAD DAY']), sub: pick(['a love story', 'never again', 'free pens forever']), colors: ['#13294b', '#e8632a', '#f4ead8'] });
  const fairy = stringLights(ik, [[-4.47, Y1 + 2.2, 2.65], [0.97, Y1 + 2.2, 2.65], [0.97, Y1 + 2.2, 8.5]]);
  ik.spot('house-nap', -1.4, 5.2, 'Flop onto the bed', (g) => { toast(g, 'Your room', any(['The ceiling fan clicks on every third turn. You have learned to love it.', 'You can hear a roommate\'s music through the wall. It is the same song. It is always the same song.', 'Five more minutes, you say, to nobody.'])); fairy.set(!fairy.on); }, { r: 1.0, y: Y1 });
  // ================================================================== the surprise
  const down = surprise !== 'squirrel', SY = down ? YS : Y1 + CH + 0.4, sx0 = 6.5, sz0 = 3, sx1 = 13, sz1 = 9.5;
  rm(ik, sx0, sz0, sx1, sz1, { y: SY, h: down ? 2.4 : 2.1, floor: down ? 'concrete' : 'oak', walls: down ? 'brick' : 'wood', wallColor: down ? '#8a6a5a' : '#b9976a', ceil: down ? 'ceiling' : 'wood', ceilColor: down ? '#5a5a60' : '#a8865a' });
  const label = down ? 'Go down to the basement' : 'Climb the attic ladder';
  ik.box('wood', 3.2, 0, 9.92, 4.2, 2.1, 9.96, { color: wood });
  sign(ik, down ? 'BASEMENT' : 'ATTIC', 3.7, 1.6, 9.9, 0.7, 0.16, PI, { bg: '#f4ead8', fg: '#26282c', font: MARK });
  ik.spot('house-secret', 3.7, 9.4, label, (g, s, mgr) => { const it = mgr.inside.it; tp(g, it, sx0 + 0.9, SY, sz0 + 0.9); blip(g, 330, 0.15, 'triangle', 0.08); toast(g, down ? 'The basement' : 'The attic', surprise === 'train' ? `${mates[1]} has built the entire campus in miniature. With a train. There was never a train. There is now.` : surprise === 'band' ? 'Egg cartons on the walls, a drum kit, an amp that goes to eleven. The house band lives here.' : 'Dust, rafters, a round window... and a very large pile of acorns that was not here last year.', 6000); once(g, I, 'house.secret.' + surprise, 12, 'Found the surprise'); }, { r: 1.0 });
  ik.spot('house-secret-back', sx0 + 0.9, sz0 + 0.9, down ? 'Go back upstairs' : 'Climb back down', (g, s, mgr) => { tp(g, mgr.inside.it, 3.7, 0, 9.3); }, { r: 0.9, y: SY });
  ik.boxC('wood', sx0 + 0.3, SY, sz0 + 0.3, 0.5, 2.0, 0.08, { color: wood });
  const cx = (sx0 + sx1) / 2, cz = (sz0 + sz1) / 2;
  let train = null, squirrel = null, drumFx = [];
  if (surprise === 'train') {
    ik.table(cx + 0.4, cz, 4.2, 3.2, { y: SY, h: 0.8, top: 'paint', topColor: '#5f9a4a' });
    ik.geo('matte', new THREE.TorusGeometry(1.25, 0.025, 4, 40), cx + 0.4, SY + 0.81, cz, { rx: PI / 2, color: '#3a3a3a', scale: [1.4, 1, 1] });
    for (const [bx, bz, w, h, c] of [[0, 0, 0.5, 0.35, '#9a5a43'], [-0.6, 0.3, 0.3, 0.5, '#b98d5a'], [0.6, -0.2, 0.4, 0.25, '#9a5a43'], [0.1, 0.5, 0.25, 0.2, '#e9e4d8']]) ik.boxC('matte', cx + 0.4 + bx, SY + 0.8, cz + bz, w, h, w * 0.7, { color: c });
    ik.cyl('matte', cx + 0.4 - 0.6, SY + 1.3, cz + 0.3, 0.02, 0.06, 0.2, { color: '#5a7a5a', seg: 6 });
    for (let k = 0; k < 8; k++) ik.geo('matte', new THREE.ConeGeometry(0.07, 0.2, 6), cx + 0.4 + Math.cos(k * 2.4) * (0.6 + (k % 3) * 0.3), SY + 0.9, cz + Math.sin(k * 2.4) * 0.8, { color: '#2f6b34' });
    const tg = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.09), new THREE.MeshStandardMaterial({ color: k === 0 ? '#e8632a' : '#13294b', roughness: 0.5 })); m.position.set(-k * 0.26, 0.06, 0); tg.add(m); } ik.root.add(tg);
    train = { tg, a: 0, spd: 1.2 };
    ik.poster(cx, SY + 1.5, sz0 + 0.02, 1.4, 0.9, 0, { title: 'ILLINI EXPRESS', sub: 'departs: whenever. arrives: the same place.', colors: ['#13294b', '#e8632a', '#f4ead8'] });
    ik.spot('house-train', cx - 2.2, cz, 'Blow the train whistle', (g) => { blip(g, 740, 0.5, 'triangle', 0.1); setTimeout(() => blip(g, 620, 0.6, 'triangle', 0.1), 180); train.spd = train.spd > 3 ? 1.2 : train.spd + 1.2; toast(g, 'Model railway', train.spd > 3 ? 'Full steam! The tiny Illini Express is breaking several tiny laws.' : 'Toot toot. Next stop: a very small Main Quad.'); once(g, I, 'house.train', 8, 'Conductor'); }, { r: 1.2, y: SY });
    ik.npc(cx + 0.4, sz1 - 0.6, { y: SY, ry: PI, name: mates[1], say: ['That is the Main Quad. The scale is 1 to 160. The squirrels are not to scale; I made them bigger out of respect.', 'There is no train on campus. I know. Let me have this.'] });
  } else if (surprise === 'band') {
    for (const [dx, dz, rr, hh] of [[0, 0, 0.3, 0.45], [-0.55, 0.35, 0.2, 0.62], [0.55, 0.35, 0.2, 0.62], [0, 0.6, 0.18, 0.75]]) ik.cyl('plastic', cx + dx, SY, cz + 1 + dz, rr, rr, hh, { color: accent, seg: 16 });
    for (const s of [-1, 1]) { ik.cyl('metal', cx + s * 0.85, SY, cz + 1.2, 0.012, 0.012, 1.1, {}); ik.cyl('chrome', cx + s * 0.85, SY + 1.1, cz + 1.2, 0.22, 0.22, 0.008, { color: '#d9b25a', seg: 16 }); }
    ik.stool(cx, cz + 2.0, { y: SY, h: 0.5 });
    ik.box('matte', sx1 - 1.0, SY, cz - 0.5, sx1 - 0.3, SY + 0.8, cz + 0.4, { color: '#17191d', collide: true });
    ik.npc(sx1 - 1.5, cz - 1.5, { y: SY, ry: -PI / 2, name: mates[1], say: ['We are called "Bus 22". We have one song. It is eleven minutes long.', 'Hit the drums. Go on. The neighbours already hate us.'] });
    ik.poster(cx, SY + 1.5, sz1 - 0.02, 1.0, 1.3, PI, { title: 'BUS 22', sub: 'live in this basement. one night only. every night.', colors: ['#1d1f21', accent, '#ffffff'] });
    let hits = 0; const PAT = [70, 180, 70, 70, 180, 300, 70, 180];
    ik.spot('house-drums', cx, cz + 0.1, 'Hit the drums', (g) => { const f = PAT[hits % 8]; blip(g, f, f > 200 ? 0.05 : 0.14, f > 150 ? 'square' : 'sine', 0.16); hits++; if (hits === 16) { toast(g, 'House band', 'Sixteen bars, perfectly adequate. You are in the band now. Practice is Thursday.'); once(g, I, 'house.drums', 10, 'Joined the band'); } }, { r: 1.1, y: SY });
    stringLights(ik, [[sx0 + 0.05, SY + 2.2, sz0 + 0.05], [sx1 - 0.05, SY + 2.2, sz0 + 0.05], [sx1 - 0.05, SY + 2.2, sz1 - 0.05]], { colors: ['#ff3b8d', '#3bd1ff', '#ffd23b'] });
  } else {
    const q = rng((H.seed | 0) + 404);
    ik.geo('wood', new THREE.ConeGeometry(0.95, 0.5, 14), cx + 1, SY + 0.25, cz, { color: '#b98d5a' });
    for (let k = 0; k < 130; k++) { const a = q() * PI * 2, d = Math.sqrt(q()) * 1.05, g2 = new THREE.SphereGeometry(0.055, 6, 5); g2.scale(1, 1.25, 1); ik.geo('wood', g2, cx + 1 + Math.cos(a) * d, SY + 0.05 + Math.max(0, 1 - d / 0.95) * 0.5, cz + Math.sin(a) * d, { color: ['#c9955a', '#b07a3f', '#d9a86a'][k % 3] }); }
    ik.solidCircle(cx + 1, cz, 0.8, SY, SY + 0.6);
    ik.text('', sx1 - 0.02, SY + 1.25, cz, { w: 1.0, h: 1.0, ry: -PI / 2, bg: '#b9976a', lines: [''], draw: (g, W, Hh) => { g.fillStyle = '#dfeaf5'; g.beginPath(); g.arc(W / 2, Hh / 2, W * 0.42, 0, PI * 2); g.fill(); g.strokeStyle = '#6e4a34'; g.lineWidth = 12; g.stroke(); g.beginPath(); g.moveTo(W / 2, Hh * 0.08); g.lineTo(W / 2, Hh * 0.92); g.moveTo(W * 0.08, Hh / 2); g.lineTo(W * 0.92, Hh / 2); g.stroke(); } });
    const sg = new THREE.Group(), sm = new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 1 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), sm); body.scale.set(0.8, 1.1, 1.2); body.position.y = 0.13; sg.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), sm); head.position.set(0, 0.26, 0.12); sg.add(head);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), sm); tl.scale.set(0.8, 2.1, 0.9); tl.position.set(0, 0.26, -0.17); sg.add(tl);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 5), sm); e.position.set(sd * 0.04, 0.34, 0.11); sg.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), new THREE.MeshBasicMaterial({ color: '#111' })); ey.position.set(sd * 0.035, 0.28, 0.185); sg.add(ey); }
    sg.position.set(cx + 1, SY + 0.52, cz); ik.root.add(sg); squirrel = { sg, t: 0, mad: 0 };
    let took = 0;
    ik.spot('house-hoard', cx - 0.1, cz, 'Borrow an acorn', (g) => { took++; squirrel.mad = 1.2; for (let k = 0; k < 3; k++) setTimeout(() => blip(g, 2400 + k * 300, 0.05, 'square', 0.05), k * 70);
      if (took <= 3) { give(g, 3, 'Borrowed acorn'); toast(g, 'The hoard', ['You take one acorn. The squirrel watches. The squirrel is doing maths.', 'A second acorn. The squirrel has stopped blinking.', 'A third. The squirrel makes a small sound like a kettle.'][took - 1]); }
      else { charge(g, 2); toast(g, 'The hoard', 'The squirrel takes two back, with interest. You have been audited.', 4600); once(g, I, 'house.audit', 8, 'Audited by a squirrel'); took = 0; } }, { r: 1.2, y: SY });
  }
  // ================================================================== lights and life
  const LG = { 0: [[-1.8, 2.5, 5.6, 7, 10], [2.8, 2.5, 5.4, 6, 9], [0, 2.3, 1.2, 5, 8], [-1.8, Y1 + 2.2, 5.6, 6, 10], [-1, 2.6, 9.3, 4, 8]], s: [[cx, SY + (down ? 2.1 : 1.8), cz, 8, 12], [sx0 + 1, SY + 1.8, sz0 + 1, 4, 6]] };
  const setLights = (k) => { ik.lights.length = 0; for (const [x, y, z, kk, d] of LG[k]) ik.light(x, y, z, { k: kk, dist: d, color: k === 's' && !down ? '#ffd9a0' : '#fff1dc' }); };
  setLights(0);
  let zone = 0;
  ik.onUpdate((dt, t, g, it) => {
    const P = g.player, [px] = localOf(it, P), z = px > 5.8 ? 's' : 0;
    if (z !== zone) { zone = z; setLights(z); if (I && I.lightUp) I.lightUp(it); }
    tail.rotation.z = 1.2 + Math.sin(t * 1.6) * 0.35; tail.rotation.y = Math.sin(t * 0.9) * 0.5;
    if (train) { train.a += dt * train.spd * 0.5; const a = train.a; train.tg.position.set(cx + 0.4 + Math.cos(a) * 1.75, SY + 0.8, cz + Math.sin(a) * 1.25); train.tg.rotation.y = -Math.atan2(Math.cos(a) * 1.25, -Math.sin(a) * 1.75); }
    if (squirrel) { squirrel.t += dt; squirrel.mad = Math.max(0, squirrel.mad - dt); const s = squirrel.sg; s.position.y = SY + 0.52 + Math.abs(Math.sin(squirrel.t * (squirrel.mad ? 14 : 2))) * (squirrel.mad ? 0.12 : 0.02); s.rotation.y = Math.atan2(px - (cx + 1), (localOf(it, P)[1]) - cz); }
    void porchL;
  });
}
