// What hangs on the rich street's shop fronts: posters and opening hours inside the glass, a lit OPEN sign, door mats,
// wall lamps, a camera, a standpipe, house numbers. All of it from the bays the landmark modules noted (block.js FRONTS)
// by shared rules, merged into three meshes. No shop names, no brands: only words any shop could hang up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify, U } from './env.js';
import { RICH, FRONTS, lettered } from './block.js';
import { RIBBON } from './layers.js';

const h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// ---- the printed things: name -> [x, y, w, h] in a 1024 atlas, and how each is drawn
const A = 1024, ART = {
  open: [0, 0, 384, 192], hours: [384, 0, 192, 256], pay: [576, 0, 192, 96], pull: [576, 96, 96, 64], number: [672, 96, 96, 64], menu: [768, 0, 256, 352],
  music: [0, 256, 240, 336], hiring: [240, 256, 240, 336], lunch: [480, 256, 240, 336], coffee: [720, 352, 288, 288], late: [0, 592, 384, 144], student: [384, 592, 320, 144],
  fall: [0, 736, 240, 288], sale: [240, 736, 240, 288], art: [480, 736, 240, 288], flyers: [720, 640, 304, 384],
};
function atlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = A; const g = cv.getContext('2d');
  const sans = (s, w = 800) => `${w} ${s}px "Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`, serif = (s) => `600 ${s}px Georgia, "Times New Roman", serif`;
  const say = (t, x, y, w, font, size, col, al = 'center') => { g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; for (let s = size; ; s -= 2) { g.font = font(s); if (g.measureText(t).width <= w || s < 9) break; } g.fillText(t, x, y); };
  const at = (k, bg, f) => { const [x, y, w, h] = ART[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } f(w, h); g.restore(); };
  const lines = (x, y, w, n, dy, col, seed) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.fillRect(x, y + i * dy, w * (0.45 + 0.3 * h1(seed + i)), 3); g.fillRect(x + w * 0.88, y + i * dy, w * 0.12, 3); } };
  at('open', null, (w, h) => { g.lineWidth = 9; g.lineJoin = 'round'; for (const [b, c] of [[26, '#2a62ff'], [0, '#dfe8ff']]) { g.shadowColor = '#2a62ff'; g.shadowBlur = b; g.strokeStyle = c; g.lineWidth = b ? 11 : 4; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.44, h * 0.38, 0, 0, 7); g.stroke(); }
    g.font = sans(92, 600); g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '8px'; for (const [b, c, l] of [[24, '#ff2a1c', 9], [0, '#ffd9cf', 3]]) { g.shadowColor = '#ff2a1c'; g.shadowBlur = b; g.strokeStyle = c; g.lineWidth = l; g.strokeText('OPEN', w / 2 + 4, h / 2 + 6); } g.letterSpacing = '0px'; });
  at('hours', null, (w, h) => { g.fillStyle = 'rgba(245,245,240,0.95)'; say('HOURS', w / 2, 26, w - 20, sans, 34, '#f5f5f0'); const d = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']; d.forEach((t, i) => { say(t, 14, 66 + i * 26, 60, sans, 21, '#f5f5f0', 'left'); say(i < 4 ? '8 – 10' : i < 6 ? '8 – 12' : '9 – 9', w - 14, 66 + i * 26, 90, sans, 21, '#f5f5f0', 'right'); }); });
  at('pay', '#f4f4f2', (w, h) => { ['#27488f', '#b5402c', '#2f8f63', '#d9a12c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(10 + i * 45, 12, 38, 26); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(10 + i * 45, 19, 38, 5); }); say('CARDS WELCOME', w / 2, 68, w - 16, sans, 26, '#26282b'); });
  at('pull', '#1b1c1e', (w, h) => say('PULL', w / 2, h / 2, w - 16, sans, 38, '#f2f2ee')); at('number', '#20242a', (w, h) => { g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); say('505', w / 2, h / 2 + 2, w - 20, serif, 38, '#e2c069'); });
  at('menu', '#f3ecdb', (w, h) => { g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); say('Menu', w / 2, 44, w, serif, 40, '#4a2f1c'); for (let k = 0; k < 3; k++) { say(['Small plates', 'Mains', 'Sweets'][k], w / 2, 84 + k * 88, w - 60, serif, 19, '#8a3a20'); lines(30, 102 + k * 88, w - 60, 5, 12, '#7a6a58', k * 9); } });
  at('music', '#141a3c', (w, h) => { for (let i = 0; i < 9; i++) { g.fillStyle = ['#e8542c', '#f0a531', '#2f9db0'][i % 3]; g.beginPath(); g.moveTo(w / 2, h * 0.92); g.arc(w / 2, h * 0.92, 210, Math.PI * (1 + i / 9), Math.PI * (1 + (i + 0.55) / 9)); g.fill(); } g.fillStyle = '#141a3c'; g.fillRect(0, 0, w, 118); say('LIVE MUSIC', w / 2, 44, w - 24, sans, 58, '#f6e7c8'); say('FRIDAYS · 9 PM', w / 2, 92, w - 40, sans, 32, '#f0a531'); g.fillStyle = '#f6e7c8'; g.beginPath(); g.ellipse(w / 2 - 14, 268, 26, 20, -0.4, 0, 7); g.fill(); g.fillRect(w / 2 + 4, 156, 8, 112); g.fillRect(w / 2 + 4, 156, 44, 12); });
  at('hiring', '#f2f0ea', (w, h) => { g.fillStyle = '#c8371f'; g.fillRect(0, 0, w, 150); say('NOW', w / 2, 44, w - 30, sans, 58, '#fff'); say('HIRING', w / 2, 104, w - 30, sans, 70, '#fff'); say('all shifts', w / 2, 188, w - 40, serif, 34, '#2b2b2b'); lines(40, 226, w - 80, 4, 18, '#9a9a96', 3); say('ask inside', w / 2, 308, w - 60, serif, 28, '#c8371f'); });
  at('lunch', '#22352c', (w, h) => { g.strokeStyle = '#d9d4c0'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); say('Lunch', w / 2, 66, w - 50, serif, 62, '#f2ecd8'); say('SPECIAL', w / 2, 122, w - 50, sans, 44, '#f0b54a'); say('11 – 3', w / 2, 178, w - 60, serif, 40, '#f2ecd8'); g.strokeStyle = '#f2ecd8'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, 250, 52, 0, Math.PI); g.closePath(); g.stroke(); for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(w / 2 + i * 20, 236); g.quadraticCurveTo(w / 2 + i * 20 + 9, 224, w / 2 + i * 20, 212); g.stroke(); } });
  at('coffee', null, (w, h) => { g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.47, 0, 7); g.fill(); g.strokeStyle = '#5a3420'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, 7); g.stroke(); say('FRESH', w / 2, 76, 150, sans, 40, '#5a3420'); say('COFFEE', w / 2, 224, 160, sans, 40, '#5a3420'); g.fillStyle = '#5a3420'; g.beginPath(); g.moveTo(98, 118); g.lineTo(180, 118); g.lineTo(168, 186); g.lineTo(110, 186); g.fill(); g.lineWidth = 9; g.beginPath(); g.arc(184, 144, 17, -1.4, 1.5); g.stroke(); });
  at('late', '#101113', (w, h) => { say('OPEN LATE', w / 2, 58, w - 30, sans, 84, '#ffd45c'); say('THURSDAY – SATURDAY', w / 2, 114, w - 40, sans, 28, '#e9e9e4'); });
  at('student', '#13294b', (w, h) => { g.fillStyle = '#e84a27'; g.fillRect(0, h - 40, w, 40); say('STUDENT DEAL', w / 2, 52, w - 30, sans, 62, '#fff'); say('SHOW YOUR ID', w / 2, h - 19, w - 40, sans, 28, '#fff'); });
  at('fall', '#e9d9b6', (w, h) => { for (let i = 0; i < 46; i++) { g.save(); g.translate(h1(i) * w, h1(i + 60) * h); g.rotate(h1(i + 9) * 6); g.fillStyle = ['#b5461e', '#d98a24', '#8a3a1c', '#c9a227'][i % 4]; g.beginPath(); g.ellipse(0, 0, 17, 8, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = 'rgba(242,232,206,0.94)'; g.fillRect(24, 90, w - 48, 108); say('Fall', w / 2, 122, w - 70, serif, 56, '#7a3014'); say('FAVORITES', w / 2, 172, w - 70, sans, 32, '#7a3014'); });
  at('sale', '#d43a22', (w, h) => { say('END OF', w / 2, 62, w - 40, sans, 46, '#fff'); say('SEASON', w / 2, 112, w - 40, sans, 56, '#fff'); say('SALE', w / 2, 194, w - 30, sans, 100, '#ffe08a'); });
  at('art', '#ece8df', (w, h) => { const c = ['#1f4e5f', '#e2793a', '#f2c14e', '#7a2e2e']; for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { g.fillStyle = c[Math.floor(h1(x * 7 + y * 13) * 4)]; g.beginPath(); const a = 20 + x * 50, b = 16 + y * 44, q = Math.floor(h1(x + y * 5 + 3) * 4); g.moveTo(a + (q & 1 ? 50 : 0), b + (q & 2 ? 44 : 0)); g.arc(a + (q & 1 ? 50 : 0), b + (q & 2 ? 44 : 0), 44, [0, 0.5, 1.5, 1][q] * Math.PI, ([0, 0.5, 1.5, 1][q] + 0.5) * Math.PI); g.fill(); } say('ART WALK · SATURDAY', w / 2, 262, w - 30, sans, 26, '#26282b'); });
  at('flyers', null, (w, h) => { for (let i = 0; i < 13; i++) { const fw = 78 + 34 * h1(i), fh = fw * 1.3; g.save(); g.translate(56 + h1(i + 20) * (w - 112), 66 + (i / 13) * (h - 128)); g.rotate((h1(i + 40) - 0.5) * 0.22); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 4; g.fillStyle = ['#f4f1e6', '#f7e27a', '#a9d7c4', '#f3b7a0', '#c7d3ef', '#ffffff'][i % 6]; g.fillRect(-fw / 2, -fh / 2, fw, fh); g.shadowBlur = 0; g.fillStyle = '#25272b'; g.fillRect(-fw * 0.4, -fh * 0.42, fw * 0.8, fh * 0.13); g.fillStyle = ['#c8371f', '#1f4e8f', '#2d7a4a'][i % 3]; g.fillRect(-fw * 0.36, -fh * 0.22, fw * 0.72, fh * 0.3); g.fillStyle = '#77777a'; for (let k = 0; k < 4; k++) g.fillRect(-fw * 0.38, fh * (0.14 + k * 0.08), fw * (0.5 + 0.26 * h1(i * 5 + k)), 2); g.restore(); } });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class BlockShops {
  constructor(game) { this.g = game; this.n = 0; this.wait = 0; this.map = RICH ? atlas() : null; }
  // (built once the modules stopped adding bays for a second; again if more come)
  update(dt) {
    if (!RICH || !FRONTS.length || this.n === FRONTS.length) return;
    if (this.seen !== FRONTS.length) { this.seen = FRONTS.length; this.wait = 0; return; }
    if ((this.wait += dt || 0.016) < 1 && !this.now) return;
    this.build();
  }
  build() {
    const g = this.g; if (this.group) { g.scene.remove(this.group); for (const m of this.group.children) m.geometry.dispose(); }
    this.n = this.seen = FRONTS.length; const solid = [], paper = { p: [], n: [], u: [] }, glow = { p: [], n: [], u: [] };
    const put = (S, k, F, uc, yc, w, dep) => { const [x, y, aw, ah] = ART[k], h = w * ah / aw, P = F.fr.P, c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [a, b] of c) { S.p.push(...P(uc + a * w / 2, yc + b * h / 2, dep)); S.n.push(...F.fr.n); S.u.push((x + (a > 0 ? aw - 1 : 1)) / A, 1 - (y + (b > 0 ? 1 : ah - 1)) / A); } };
    const tint = (geo, col) => { const c = new THREE.Color(col), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
    const place = (geo, F, u, y, dep, col) => { const p = F.fr.P(u, y, dep), n = F.fr.n; geo.rotateY(Math.atan2(n[0], n[2])); geo.translate(p[0], p[1], p[2]); solid.push(tint(geo, col)); };
    const box = (F, u, y, d, w, h, t, col) => place(new THREE.BoxGeometry(w, h, t), F, u, y, d, col), cyl = (F, u, y, d, r, h, col, r2 = r, axis = 'y') => { const q = new THREE.CylinderGeometry(r, r2, h, 14); if (axis === 'z') q.rotateX(Math.PI / 2); place(q, F, u, y, d, col); };
    const big = ['music', 'hiring', 'lunch', 'fall', 'sale', 'art', 'coffee', 'menu'], wide = ['late', 'student'];
    FRONTS.forEach((F, i) => {
      const s = i * 13.7 + F.u0, L = F.u1 - F.u0, G = F.dep - 0.014, n = Math.max(1, Math.round(L / F.step)), w = L / n, D = F.door;
      if (D !== undefined && F.y0 < 0.3) {
        const lift = RIBBON.apron;      // a mat, its rim, a metal sill, a sign or two on the door
        box(F, D, lift + 0.009, F.dep - 0.62, 1.7, 0.018, 0.95, '#1d1c1b'); box(F, D, lift + 0.022, F.dep - 0.62, 1.52, 0.008, 0.78, '#3a332c'); box(F, D, lift + 0.012, F.dep - 0.05, 1.96, 0.024, 0.16, '#8f9296');
        put(paper, 'hours', F, D + 0.45, 1.62, 0.3, F.dep - 0.062); put(paper, 'pay', F, D + 0.45, 1.24, 0.24, F.dep - 0.062); if (h1(s) < 0.6) put(paper, 'pull', F, D - 0.24, 1.22, 0.12, F.dep - 0.062);
      }
      // each pane: the lit sign beside the door, a poster, or nothing
      let lit = false;
      for (let k = 0; k < n; k++) {
        const uc = F.u0 + (k + 0.5) * w, q = h1(s + k * 3.1), room = w - 0.24; if (D !== undefined && Math.abs(uc - D) < 0.98 + w / 2) continue; if (room < 0.5 || lettered(F, uc, room / 2)) continue;
        if (D !== undefined && !lit && q < 0.62) { lit = true; put(glow, 'open', F, uc, Math.min(2.2, F.y0 + F.tr - 0.4), Math.min(0.72, room), G); continue; }
        if (q < 0.3) put(paper, big[Math.floor(h1(s + k * 7.7) * big.length)], F, uc + (h1(s + k) - 0.5) * (room - 0.5), 1.5 + 0.18 * h1(s + k * 2.2), 0.5, G);
        else if (q < 0.4 && room > 0.8) put(paper, wide[k & 1], F, uc, 1.12, Math.min(1.1, room), G);
      }
      // on the pier beside the bay: a lamp that throws its light up and down, and now and then something the building needs
      const pu = F.u0 - 0.24, q = h1(s * 1.7);
      cyl(F, pu, 2.75, -0.2, 0.062, 0.34, '#17181a'); box(F, pu, 2.75, -0.05, 0.1, 0.14, 0.26, '#17181a');
      for (const y of [2.575, 2.925]) { const m = new THREE.CircleGeometry(0.05, 12).rotateX(y < 2.7 ? Math.PI / 2 : -Math.PI / 2), p = F.fr.P(pu, y, -0.2), a = m.index.array, P = m.attributes.position; for (const v of a) { glow.p.push(P.getX(v) + p[0], P.getY(v) + p[1], P.getZ(v) + p[2]); glow.n.push(0, y < 2.7 ? -1 : 1, 0); glow.u.push(WHITE[0], WHITE[1]); } }
      if (q < 0.2) { for (const e of [-0.09, 0.09]) cyl(F, pu + e, 0.72, -0.2, 0.05, 0.12, '#a8782c', 0.05, 'z'); cyl(F, pu, 0.72, -0.08, 0.13, 0.12, '#9b2418', 0.13, 'z'); cyl(F, pu, 0.42, -0.1, 0.05, 0.6, '#9b2418'); }
      else if (q < 0.45) { cyl(F, pu, 3.4, -0.16, 0.07, 0.07, '#e8e8e4'); cyl(F, pu, 3.34, -0.16, 0.052, 0.06, '#15171a', 0.03); }
      else if (q < 0.7) { box(F, pu, 1.25, -0.12, 0.22, 0.34, 0.12, '#7d8286'); box(F, pu, 0.66, -0.1, 0.035, 0.9, 0.035, '#7d8286'); }
      else if (F.fr.n[2]) put(paper, 'number', F, pu, 2.05, 0.24, -0.125);
    });
    const mesh = (S, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); return new THREE.Mesh(q, m); };
    if (!this.mats) {
      const map = this.map || (this.map = atlas());
      this.mats = [fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 })), fogify(new THREE.MeshStandardMaterial({ map, color: 0xb9b9b9, roughness: 0.35, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })),
        fogify(new THREE.MeshStandardMaterial({ map, color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.6, transparent: true, depthWrite: false, roughness: 1 }))];
    }
    const gr = this.group = new THREE.Group(); gr.name = 'block-shops';
    const s = new THREE.Mesh(mergeGeometries(solid), this.mats[0]); s.castShadow = s.receiveShadow = true; const p = mesh(paper, this.mats[1]); p.receiveShadow = true; gr.add(s, p, mesh(glow, this.mats[2]));
    for (const q of solid) q.dispose(); for (const m of gr.children) { m.matrixAutoUpdate = false; m.name = 'block-shops'; } g.scene.add(gr);
  }
}
const WHITE = [(576 + 60) / A, 1 - 50 / A];     // (a white spot of the cards sticker, for lamps)
