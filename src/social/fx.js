// Social visuals: snow puffs (one Points draw), snow splats on the ground and walls (one instanced draw), checkpoint
// rings, speech bubbles and labels as sprites, ground rings for arenas, and the snowmen of the Snowball Showdown.
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { fogify } from '../env.js';

const N_PUFF = 420, N_SPLAT = 40;

function dotTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  // a soft powder puff: lit from above, a cool shaded underside and a feathered edge (no hard rim, so it reads as snow, not bubbles)
  for (let k = 0; k < 5; k++) {
    const x = 32 + Math.cos(k * 1.26) * 7, y = 33 + Math.sin(k * 1.26) * 6, r = 15 + (k % 2) * 4;
    const gr = g.createRadialGradient(x - 3, y - 5, 1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.55, 'rgba(232,239,248,0.55)'); gr.addColorStop(1, 'rgba(200,214,234,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class FX {
  constructor(game) {
    this.g = game; const scene = game.scene;
    // ---- puffs
    const geo = new THREE.BufferGeometry();
    this.pp = new Float32Array(N_PUFF * 3); this.pv = new Float32Array(N_PUFF * 3); this.pl = new Float32Array(N_PUFF); this.pc = new Float32Array(N_PUFF * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.pc, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    this.puff = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.3, map: dotTexture(), transparent: true, depthWrite: false, vertexColors: true, toneMapped: false }));
    this.puff.frustumCulled = false; this.puff.name = 'social-puffs'; this.puff.renderOrder = 5; scene.add(this.puff);
    this.np = 0;
    // ---- splats
    const sg = new THREE.CircleGeometry(0.32, 14);
    const sp = sg.attributes.position; for (let i = 1; i < sp.count; i++) { const k = 0.75 + 0.5 * Math.abs(Math.sin(i * 2.7)); sp.setX(i, sp.getX(i) * k); sp.setY(i, sp.getY(i) * k); }
    this.splats = new THREE.InstancedMesh(sg, fogify(new THREE.MeshStandardMaterial({ color: '#f6f9ff', roughness: 0.9, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), N_SPLAT);
    this.splats.count = 0; this.splats.frustumCulled = false; this.splats.name = 'social-splats'; scene.add(this.splats);
    this.sl = []; this.o = new THREE.Object3D();
  }
  // a burst of snow powder
  burst(x, y, z, n = 26, o = {}) {
    const sp = o.speed ?? 3.2, up = o.up ?? 1.6, col = o.color || [1, 1, 1];
    for (let k = 0; k < n; k++) {
      if (this.np >= N_PUFF) this.kill(0);
      const i = this.np++, a = Math.random() * 6.283, r = Math.random() * sp, d = o.dir;
      this.pp[i * 3] = x + (Math.random() - 0.5) * 0.15; this.pp[i * 3 + 1] = y + (Math.random() - 0.5) * 0.15; this.pp[i * 3 + 2] = z + (Math.random() - 0.5) * 0.15;
      this.pv[i * 3] = Math.cos(a) * r + (d ? d.x * 2.2 : 0); this.pv[i * 3 + 1] = Math.random() * up * 2 + 0.3; this.pv[i * 3 + 2] = Math.sin(a) * r + (d ? d.z * 2.2 : 0);
      this.pl[i] = (o.life || 0.6) + Math.random() * 0.7;
      const s = 0.88 + Math.random() * 0.12; this.pc[i * 3] = col[0] * s; this.pc[i * 3 + 1] = col[1] * s; this.pc[i * 3 + 2] = col[2];
    }
  }
  // confetti-coloured sparks (finishes, catches)
  sparks(x, y, z, n = 40) {
    const C = [[1, 0.45, 0.1], [1, 0.82, 0.4], [0.4, 0.75, 1], [1, 1, 1]];
    for (let k = 0; k < 4; k++) this.burst(x, y, z, n / 4 | 0, { speed: 4, up: 2.4, color: C[k] });
  }
  kill(i) {
    const j = --this.np;
    if (i !== j) { for (let k = 0; k < 3; k++) { this.pp[i * 3 + k] = this.pp[j * 3 + k]; this.pv[i * 3 + k] = this.pv[j * 3 + k]; this.pc[i * 3 + k] = this.pc[j * 3 + k]; } this.pl[i] = this.pl[j]; }
  }
  // a splat that sticks to the ground (n = up) or a wall (n = horizontal normal), and fades
  splat(x, y, z, nx = 0, ny = 1, nz = 0, s = 1) {
    if (this.sl.length >= N_SPLAT) this.sl.shift();
    this.sl.push({ x, y, z, nx, ny, nz, t: 9, s: s * (0.8 + Math.random() * 0.5), r: Math.random() * 6.28 });
  }
  update(dt) {
    // puffs: drift, gravity, drag
    for (let i = 0; i < this.np; i++) {
      this.pl[i] -= dt; if (this.pl[i] <= 0 || this.pp[i * 3 + 1] < -0.2) { this.kill(i); i--; continue; }
      const v = this.pv; const dr = Math.max(0, 1 - 2.8 * dt); v[i * 3] *= dr; v[i * 3 + 2] *= dr; v[i * 3 + 1] = v[i * 3 + 1] * Math.max(0, 1 - 1.2 * dt) - 3.4 * dt;
      this.pp[i * 3] += v[i * 3] * dt; this.pp[i * 3 + 1] += v[i * 3 + 1] * dt; this.pp[i * 3 + 2] += v[i * 3 + 2] * dt;
      if (this.pp[i * 3 + 1] < 0.02) { this.pp[i * 3 + 1] = 0.02; v[i * 3 + 1] = 0; }
    }
    const geo = this.puff.geometry; geo.setDrawRange(0, this.np);
    if (this.np) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
    // splats
    let n = 0;
    for (let i = 0; i < this.sl.length; i++) {
      const s = this.sl[i]; s.t -= dt; if (s.t <= 0) { this.sl.splice(i--, 1); continue; }
      const k = Math.min(1, s.t / 2) * s.s, o = this.o;
      o.position.set(s.x, s.y, s.z); o.lookAt(s.x + s.nx, s.y + s.ny, s.z + s.nz); o.rotateZ(s.r); o.scale.set(k, k, k); o.updateMatrix();
      this.splats.setMatrixAt(n++, o.matrix);
    }
    this.splats.count = n; if (n) this.splats.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------- sprites
// Canvas-text sprites: name-style labels and speech bubbles. Each owns its texture and material.
export function textSprite(text, o = {}) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = o.bubble ? 176 : 112;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: o.depthTest ?? true, toneMapped: false, fog: false }));
  sp.material.map.colorSpace = THREE.SRGBColorSpace;
  sp.userData.cv = cv; sp.renderOrder = 7;
  drawSprite(sp, text, o);
  return sp;
}
export function drawSprite(sp, text, o = {}) {
  const cv = sp.userData.cv, g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  g.font = `${o.weight || 800} ${o.size || 54}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(cv.width - 16, g.measureText(text).width + 56), h = o.bubble ? 120 : 92, x = (cv.width - w) / 2, y = 8;
  g.fillStyle = o.bg || 'rgba(244,234,216,0.96)'; g.beginPath(); g.roundRect(x, y, w, h, 40); g.fill();
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.stroke(); }
  if (o.bubble) { g.beginPath(); g.moveTo(cv.width / 2 - 22, y + h - 2); g.lineTo(cv.width / 2, y + h + 38); g.lineTo(cv.width / 2 + 22, y + h - 2); g.closePath(); g.fill(); }
  g.fillStyle = o.color || '#13294b'; g.fillText(text, cv.width / 2, y + h / 2 + 3);
  sp.material.map.needsUpdate = true;
  const sc = o.scale || 0.0042; sp.scale.set(cv.width * sc, cv.height * sc, 1);
  sp.center.set(0.5, 0);
}
// Speech bubbles for chat: up to three wrapped lines on a fixed-size canvas (the texture never changes size), the
// tail at the bottom edge so the sprite sits on the speaker's head. userData.w / h is the base scale; the chat code
// enlarges far-away bubbles so they stay readable.
const BW = 640, BH = 256;
export function bubbleSprite(text) {
  const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  sp.material.map.colorSpace = THREE.SRGBColorSpace;
  sp.userData.cv = cv; sp.userData.wrap = true; sp.renderOrder = 7; sp.center.set(0.5, 0);
  sp.userData.w = BW * 0.0052; sp.userData.h = BH * 0.0052; sp.scale.set(sp.userData.w, sp.userData.h, 1);
  drawBubble(sp, text);
  return sp;
}
export function drawBubble(sp, text) {
  const g = sp.userData.cv.getContext('2d'), F = 46, LH = 52, maxW = BW - 90;
  g.clearRect(0, 0, BW, BH);
  g.font = `700 ${F}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  // wrap on spaces (long words break by character); at most three lines, the last one ellipsised
  const lines = []; let cur = '';
  const push = (w) => { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= maxW) { cur = t; return; } if (cur) lines.push(cur); cur = ''; for (const ch of w) { if (g.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ''; } cur += ch; } };
  for (const w of String(text).split(' ')) push(w);
  if (cur) lines.push(cur);
  if (lines.length > 3) { lines.length = 3; let l = lines[2]; while (l && g.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines[2] = l + '…'; }
  const w = Math.max(120, Math.min(BW - 16, Math.max(...lines.map(l => g.measureText(l).width)) + 60)), h = lines.length * LH + 30;
  const x = (BW - w) / 2, y = BH - 40 - h;
  g.fillStyle = 'rgba(244,234,216,0.97)'; g.beginPath(); g.roundRect(x, y, w, h, Math.min(40, h / 2)); g.fill();
  g.beginPath(); g.moveTo(BW / 2 - 20, y + h - 2); g.lineTo(BW / 2, BH - 4); g.lineTo(BW / 2 + 20, y + h - 2); g.closePath(); g.fill();
  g.fillStyle = '#13294b';
  lines.forEach((l, i) => g.fillText(l, BW / 2, y + 15 + LH / 2 + i * LH + 2));
  sp.material.map.needsUpdate = true;
}
export function disposeObj(o) {
  if (!o) return;
  if (o.parent) o.parent.remove(o);
  o.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); if (m.material) { if (m.material.map && !m.material.map.userData.shared) m.material.map.dispose(); m.material.dispose(); } });
}

// ---------------------------------------------------------------------------------------------- rings and arenas
const ringGeo = new THREE.TorusGeometry(1, 0.06, 8, 48); ringGeo.userData.shared = true;
export function checkpointRing(radius, color = '#ff7a2a') {
  const g = new THREE.Group(); g.name = 'social-cp';
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, toneMapped: false, fog: false, depthWrite: false }));
  m.scale.set(radius, radius, radius * 2.2); g.add(m);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.97, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, toneMapped: false, depthWrite: false, forceSinglePass: true }));
  g.add(inner); g.userData.ring = m; g.userData.disc = inner;
  return g;
}
// a flat ground ring marking an arena (tag) or a start pad
export function groundRing(radius, color = '#ff7a2a', width = 0.5, perM = 2) {
  const m = new THREE.Mesh(new THREE.RingGeometry(radius - width, radius, Math.max(48, radius * perM | 0)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = GROUND.mark; m.renderOrder = 2; m.name = 'social-arena';
  return m;
}
// a soft light column (pings, lobby pads)
export function beam(color = '#ff7a2a', h = 30, r = 0.45) {
  const geo = new THREE.CylinderGeometry(r, r, h, 12, 1, true);
  const cols = new Float32Array(geo.attributes.position.count * 4), c = new THREE.Color(color);
  for (let i = 0; i < geo.attributes.position.count; i++) { const t = (geo.attributes.position.getY(i) + h / 2) / h; cols.set([c.r, c.g, c.b, 0.6 * (1 - t)], i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 4));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, forceSinglePass: true }));   // one colour: a single draw looks the same
  m.position.y = h / 2; m.name = 'social-beam';
  const g = new THREE.Group(); g.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = GROUND.mark; g.add(ring); g.userData.ring = ring;
  return g;
}

// ---------------------------------------------------------------------------------------------- snowmen
let snowGeo = null;
export function buildSnowman() {
  if (!snowGeo) {
    snowGeo = { s: new THREE.SphereGeometry(1, 16, 12), c: new THREE.ConeGeometry(0.05, 0.28, 8).rotateX(Math.PI / 2), e: new THREE.SphereGeometry(0.035, 6, 5), h: new THREE.CylinderGeometry(0.17, 0.17, 0.26, 14) };
    for (const k in snowGeo) snowGeo[k].userData.shared = true;
    snowGeo.mats = { snow: fogify(new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.85 })), carrot: fogify(new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.6 })), coal: fogify(new THREE.MeshStandardMaterial({ color: '#1b1b1f', roughness: 0.5 })), hat: fogify(new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.6 })), band: fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.6 })) };
  }
  const G = snowGeo, M = G.mats, g = new THREE.Group(); g.name = 'social-snowman';
  const ball = (r, y) => { const m = new THREE.Mesh(G.s, M.snow); m.scale.setScalar(r); m.position.y = y; m.castShadow = true; g.add(m); return m; };
  ball(0.52, 0.45); ball(0.38, 1.12); const head = ball(0.27, 1.6);
  const nose = new THREE.Mesh(G.c, M.carrot); nose.position.set(0, 1.6, 0.3); g.add(nose);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(G.e, M.coal); e.position.set(0.09 * s, 1.68, 0.23); g.add(e); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(G.e, M.coal); b.position.set(0, 1.0 + i * 0.13, 0.37 - Math.abs(i - 1) * 0.02); g.add(b); }
  const hat = new THREE.Mesh(G.h, M.hat); hat.position.y = 1.9; g.add(hat);
  const band = new THREE.Mesh(G.h, M.band); band.scale.set(1.02, 0.22, 1.02); band.position.y = 1.82; g.add(band);
  g.userData.head = head;
  return g;
}
export function buildMound() {
  if (!snowGeo) buildSnowman();
  const m = new THREE.Mesh(snowGeo.s, snowGeo.mats.snow); m.scale.set(0.8, 0.26, 0.65); m.receiveShadow = true; m.name = 'social-mound';
  return m;
}
