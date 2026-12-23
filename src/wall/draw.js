// What a wall level looks like: everything is cut paper on the building's wall. One atlas and two draw calls hold it all
// (Quads: plain rectangles written anew each frame, in the order they are painted); your own character is drawn from the
// side into a small picture, given a paper edge, and stuck on between the two.
import * as THREE from 'three';
import { letterW, GAP } from './play.js';

const INK = '#101d36', CREAM = '#fff6e2', ORANGE = '#ff5f05', COPPER = '#d98a4e';
const W = 2048, H = 2048, EM = 104, PAD = 14;   // (a word's letters are EM pixels tall)

// ------------------------------------------------------------------ the atlas
export function makeAtlas(words) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), at = {};
  let X = 4, Y = 4, row = 0;
  const cell = (id, w, h, draw) => {
    if (X + w + 4 > W) { X = 4; Y += row + 4; row = 0; }
    c.save(); c.translate(X, Y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore();
    at[id] = { u0: X / W, u1: (X + w) / W, v0: 1 - (Y + h) / H, v1: 1 - Y / H, w, h }; X += w + 4; row = Math.max(row, h);
  };
  cell('dot', 8, 8, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); });
  at.dot.u0 += 2 / W; at.dot.u1 -= 2 / W; at.dot.v0 += 2 / H; at.dot.v1 -= 2 / H;
  // heavy poster letters, each stretched to its own box: flat tops to run on, and the same widths on every machine
  for (const s of new Set(words)) {
    let w = 0; for (const ch of s) w += letterW(ch) + GAP; w = Math.round((w - GAP) * EM);
    cell('w:' + s, w + PAD * 2, EM + PAD * 2 + 10, (c) => {
      c.font = `900 ${EM * 1.36}px Rockwell, "Roboto Slab", "Arial Black", "Helvetica Neue", Arial, sans-serif`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      const each = (f) => { let x = PAD; for (const ch of s) { const bw = letterW(ch) * EM, m = c.measureText(ch), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent; c.save(); c.translate(x, PAD); c.scale(bw / (l + r), EM / (a + d)); f(ch, l, a, (l + r) / bw); c.restore(); x += bw + GAP * EM; } };
      c.strokeStyle = c.fillStyle = INK;
      for (const [o, lw] of [[9, 13], [5, 14], [0, 15]]) { c.save(); c.translate(o * 0.35, o); each((ch, l, a, k) => { c.lineWidth = lw * k; c.strokeText(ch, l, a); }); c.restore(); }
      c.fillStyle = '#fff'; each((ch, l, a) => c.fillText(ch, l, a));
      // a little shade at the feet of the letters, and the grain of the paper
      c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, PAD, 0, PAD + EM); g.addColorStop(0, 'rgba(120,80,40,0)'); g.addColorStop(0.55, 'rgba(120,80,40,0)'); g.addColorStop(1, 'rgba(120,70,30,0.2)'); c.fillStyle = g; c.fillRect(0, 0, w + 40, EM + 40);
    });
  }
  const edge = (c, path, w = 9) => { c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = CREAM; path(); c.stroke(); };
  // a penny, with a tall hat on it
  const penny = (gold) => (c, w) => {
    const r = w / 2; c.translate(r, r);
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r - 1, 0, 7); c.fill();
    const g = c.createLinearGradient(-r, -r, r, r); if (gold) { g.addColorStop(0, '#fff3b8'); g.addColorStop(0.5, '#ffc93c'); g.addColorStop(1, '#e08a12'); } else { g.addColorStop(0, '#ffcf9a'); g.addColorStop(0.5, COPPER); g.addColorStop(1, '#a8562a'); }
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.88, 0, 7); c.fill();
    c.strokeStyle = gold ? 'rgba(140,80,0,.55)' : 'rgba(100,40,10,.5)'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, 0, r * 0.72, 0, 7); c.stroke();
    c.fillStyle = gold ? '#9a5a06' : '#7c3a18'; c.fillRect(-r * 0.25, -r * 0.44, r * 0.5, r * 0.62); c.beginPath(); c.roundRect(-r * 0.46, r * 0.14, r * 0.92, r * 0.15, r * 0.06); c.fill();
    c.fillStyle = gold ? '#ffe588' : '#ffc48e'; c.fillRect(-r * 0.25, r * 0.0, r * 0.5, r * 0.1);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * 0.8, 3.5, 4.4); c.stroke();
  };
  cell('penny', 96, 96, penny(false)); cell('gold', 256, 256, penny(true));
  // a stovepipe hat to bounce on
  cell('hat', 220, 190, (c) => {
    const p = () => { c.beginPath(); c.moveTo(52, 18); c.quadraticCurveTo(110, 6, 168, 18); c.lineTo(160, 142); c.quadraticCurveTo(200, 146, 208, 150); c.quadraticCurveTo(210, 172, 110, 174); c.quadraticCurveTo(10, 172, 12, 150); c.quadraticCurveTo(20, 146, 60, 142); c.closePath(); };
    edge(c, p, 14); c.fillStyle = '#1b2740'; p(); c.fill(); c.save(); p(); c.clip();
    c.fillStyle = ORANGE; c.beginPath(); c.moveTo(50, 108); c.quadraticCurveTo(110, 120, 170, 108); c.lineTo(170, 138); c.quadraticCurveTo(110, 150, 50, 138); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(66, 0, 18, 150); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(136, 0, 40, 150);
    c.fillStyle = '#31415f'; c.beginPath(); c.ellipse(110, 17, 57, 8, 0, 0, 7); c.fill(); c.restore();
  });
  // a pigeon: walking (2), flying (2)
  for (let k = 0; k < 4; k++) cell('bird' + k, 170, 150, (c) => {
    const fly = k > 1, by = fly ? 78 : 74;
    const body = () => { c.beginPath(); c.moveTo(20, by + 14); c.quadraticCurveTo(50, by - 26, 96, by - 24); c.quadraticCurveTo(100, by - 50, 122, by - 50); c.quadraticCurveTo(138, by - 48, 138, by - 34); c.lineTo(152, by - 27); c.lineTo(138, by - 22); c.quadraticCurveTo(140, by + 26, 92, by + 34); c.quadraticCurveTo(50, by + 34, 20, by + 14); c.closePath(); };
    if (!fly) { c.strokeStyle = CREAM; c.lineWidth = 13; c.lineCap = 'round'; const L = () => { for (const s of [-1, 1]) { const o = (k ? s : -s) * 9; c.beginPath(); c.moveTo(90, by + 28); c.lineTo(90 + o, by + 58); c.lineTo(100 + o, by + 60); c.stroke(); } }; L(); c.strokeStyle = '#e2683c'; c.lineWidth = 6; L(); }
    const wing = () => { c.beginPath(); if (!fly) { c.moveTo(106, by - 8); c.quadraticCurveTo(70, by - 22, 26, by + 12); c.quadraticCurveTo(70, by + 30, 106, by - 8); } else if (k === 2) { c.moveTo(104, by - 4); c.quadraticCurveTo(80, by - 74, 30, by - 70); c.quadraticCurveTo(44, by - 20, 70, by + 4); } else { c.moveTo(104, by - 4); c.quadraticCurveTo(80, by + 56, 34, by + 62); c.quadraticCurveTo(44, by + 16, 70, by - 6); } c.closePath(); };
    edge(c, body, 13); if (fly) edge(c, wing, 13);
    c.fillStyle = '#7f8ea6'; body(); c.fill(); c.save(); body(); c.clip(); c.fillStyle = '#4f7f86'; c.fillRect(98, by - 32, 50, 22); c.fillStyle = '#5b6a84'; c.fillRect(0, by - 60, 60, 120); c.fillStyle = '#5c6b88'; c.beginPath(); c.arc(120, by - 42, 26, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#9fb0c8'; wing(); c.fill(); c.strokeStyle = '#46546e'; c.lineWidth = 3; wing(); c.stroke();
    c.fillStyle = '#ffb14a'; c.beginPath(); c.arc(124, by - 38, 5.5, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(125, by - 38, 2.6, 0, 7); c.fill();
  });
  // you, folded
  cell('plane', 256, 140, (c) => {
    const o = () => { c.beginPath(); c.moveTo(246, 62); c.lineTo(14, 18); c.lineTo(52, 72); c.lineTo(44, 122); c.lineTo(92, 90); c.closePath(); };
    c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = INK; o(); c.stroke();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(246, 62); c.lineTo(14, 18); c.lineTo(52, 72); c.fill();
    c.fillStyle = '#d9cdb4'; c.beginPath(); c.moveTo(246, 62); c.lineTo(52, 72); c.lineTo(44, 122); c.fill();
    c.fillStyle = '#f3e8cf'; c.beginPath(); c.moveTo(246, 62); c.lineTo(60, 80); c.lineTo(92, 90); c.fill();
    c.strokeStyle = ORANGE; c.lineWidth = 7; c.beginPath(); c.moveTo(46, 30); c.lineTo(206, 59); c.stroke();
  });
  // soft things: a round glow, a streak of wind, a puff, rays
  cell('glow', 128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  cell('streak', 32, 256, (c) => { for (let x = 0; x < 32; x++) { const a = Math.pow(Math.sin(x / 31 * Math.PI), 2), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, 0, 1, 256); } });
  cell('puff', 96, 96, (c) => { c.fillStyle = CREAM; for (const [x, y, r] of [[34, 56, 24], [58, 44, 28], [68, 64, 20]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
  cell('rays', 256, 256, (c) => { c.translate(128, 128); for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); const g = c.createLinearGradient(0, 0, 0, 126); g.addColorStop(0.3, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-17, 126); c.lineTo(17, 126); c.lineTo(6, 0); c.fill(); } });
  cell('lawn', 192, 64, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 64); c.lineTo(0, 34); for (let i = 0; i < 24; i++) { const x = i * 8, h = 9 + ((i * 7) % 5) * 4; c.lineTo(x + 3 + (i % 3), 34 - h); c.lineTo(x + 8, 34); } c.lineTo(192, 64); c.fill(); });
  cell('fulcrum', 120, 110, (c) => { const p = () => { c.beginPath(); c.moveTo(60, 14); c.lineTo(106, 98); c.lineTo(14, 98); c.closePath(); }; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = INK; p(); c.stroke(); c.fillStyle = ORANGE; p(); c.fill(); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.userData.shared = true;
  return { tex, at };
}

// ------------------------------------------------------------------ rectangles
const _c = new THREE.Color(), COL = new Map();
const rgb = (s) => { let c = COL.get(s); if (!c) { _c.set(s); COL.set(s, c = [_c.r, _c.g, _c.b]); } return c; };
export class Quads {
  constructor(atlas, max, order, z) {
    this.at = atlas.at; this.n = 0; this.max = max; this.z = z;
    const g = this.g = new THREE.BufferGeometry(), ix = new Uint16Array(max * 6);
    this.P = new Float32Array(max * 12); this.T = new Float32Array(max * 8); this.C = new Float32Array(max * 16);
    for (let i = 0; i < max; i++) { const v = i * 4; ix.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6); }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    for (const [n, a, k] of [['position', this.P, 3], ['uv', this.T, 2], ['color', this.C, 4]]) g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: atlas.tex, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = 'wall-paper';
  }
  begin() { this.n = 0; }
  // the picture id, centred at (x, y), w by h metres, turned by a, tinted, with opacity o
  put(id, x, y, w, h, col = '#ffffff', o = 1, a = 0, z = this.z) {
    if (this.n >= this.max || o <= 0.003) return; const i = this.n++, c = this.at[id], P = this.P, T = this.T, C = this.C, k = rgb(col);
    const ca = Math.cos(a), sa = Math.sin(a), hw = w / 2, hh = h / 2;
    let p = i * 12, t = i * 8, q = i * 16;
    for (let j = 0; j < 4; j++) {
      const dx = j === 0 || j === 3 ? -hw : hw, dy = j < 2 ? -hh : hh;
      P[p++] = x + dx * ca - dy * sa; P[p++] = y + dx * sa + dy * ca; P[p++] = z;
      T[t++] = j === 0 || j === 3 ? c.u0 : c.u1; T[t++] = j < 2 ? c.v0 : c.v1;
      C[q++] = k[0]; C[q++] = k[1]; C[q++] = k[2]; C[q++] = o;
    }
  }
  end() {
    this.g.setDrawRange(0, this.n * 6); this.mesh.visible = this.n > 0; if (!this.n) return;
    for (const [n, k] of [['position', 12], ['uv', 8], ['color', 16]]) { const a = this.g.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; }
  }
}
export const wordPad = (h) => [PAD / EM * h, (PAD + 10) / EM * h, PAD / EM * h];   // the edge round a word: sides, below, above

// ------------------------------------------------------------------ you, cut out of paper
const SEEN = 2.9, LOW = 0.45;                                   // metres of the picture's height
export class Cutout {
  constructor(renderer, px) {
    this.r = renderer; this.scene = new THREE.Scene(); this.at = new THREE.Group(); this.scene.add(this.at);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8a7462', 1.25)); const d = new THREE.DirectionalLight('#fff4e2', 1.7); d.position.set(1.2, 2.2, 3); this.scene.add(d, d.target); this.sun = d;
    this.cam = new THREE.OrthographicCamera(-SEEN / 2, SEEN / 2, SEEN - LOW, -LOW, 0.1, 12); this.scene.add(this.cam);
    this.rt = new THREE.WebGLRenderTarget(px, px, { samples: 4, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SEEN, SEEN), new THREE.ShaderMaterial({
      uniforms: { map: { value: this.rt.texture }, px: { value: 1 / px }, op: { value: 1 }, flash: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // a wide cream edge like a paper cut-out's, a thin dark one round it, and the colours a little flatter than life
      fragmentShader: `uniform sampler2D map; uniform float px, op, flash; varying vec2 u;
        float ring(float r) { float a = 0.0; for (int i = 0; i < 16; i++) { float t = float(i) * 0.3927; a = max(a, texture2D(map, u + vec2(cos(t), sin(t)) * r * px).a); } return a; }
        void main() {
          vec4 c = texture2D(map, u); vec3 k = c.rgb / max(c.a, 0.001);
          float l = dot(k, vec3(0.3, 0.59, 0.11)); k = mix(vec3(l), k, 1.35); k = mix(k, floor(k * 7.0 + 0.5) / 7.0, 0.5);
          float n = ring(2.0), e = max(ring(6.0), ring(9.5)), o = max(e, ring(13.0)); vec3 edge = mix(vec3(0.005, 0.012, 0.037), vec3(1.0, 0.92, 0.76), e); edge = mix(edge, vec3(0.02, 0.03, 0.07), n * 0.85);
          vec3 f = mix(mix(edge, k, c.a), vec3(1.0, 0.95, 0.8), flash); gl_FragColor = vec4(f, max(o, c.a) * op);
          if (gl_FragColor.a < 0.01) discard;
          #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 62; this.mesh.name = 'wall-you'; this.turn = 1; this.wasAlpha = 0; this.col = new THREE.Color();
  }
  // take the character out of the campus (and put it back)
  take(player) { this.player = player; this.home = player.char.root.parent; this.at.add(player.char.root); player.obj.visible = false; }
  give() { const p = this.player; if (!p) return; const R = p.char.root; (this.home || p.leanG).add(R); R.position.set(0, 0, 0); R.rotation.set(0, 0, 0); R.scale.set(1, 1, 1); p.obj.visible = true; this.player = null; }
  // (drawn where you really are: the ground's bend follows the place)
  draw(dt, world, dir, pose) {
    const R = this.player.char.root; this.turn += (dir - this.turn) * Math.min(1, dt * 16);
    this.at.position.copy(world); R.position.set(0, 0, 0); R.rotation.set(0, this.turn * 1.28, 0); pose(this.player.char);
    this.cam.position.set(world.x, world.y, world.z + 6); this.sun.position.set(world.x + 1.2, world.y + 2.2, world.z + 3); this.sun.target.position.copy(world);
    const r = this.r, rt = r.getRenderTarget(), a = r.getClearAlpha(), auto = r.autoClear; r.getClearColor(this.col);
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.autoClear = true; r.render(this.scene, this.cam);
    r.setRenderTarget(rt); r.setClearColor(this.col, a); r.autoClear = auto;
  }
  // feet at (x, y); sx, sy: squashed and stretched
  place(x, y, z, sx, sy, a) { this.mesh.scale.set(sx, sy, 1); const up = SEEN / 2 - LOW; this.mesh.position.set(x - Math.sin(a) * up * sy, y + Math.cos(a) * up * sy, z); this.mesh.rotation.z = a; }
  dispose() { this.rt.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
