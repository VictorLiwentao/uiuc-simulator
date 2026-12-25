// Ollie, who fell asleep on his feet against the lamp post at the Main Library's door, thesis due at five. The way to wake him is a very
// full cup from the coffee cart by Foellinger, carried across the lawns without spilling it: corners, jumps, landings and hurry all
// send some over the rim (Cup in folk2-rules.js). Any way of getting there will do; two sips are enough.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { reach } from '../player.js';
import { bus } from '../bus.js';
import { say as K } from '../input.js';
import { GROUND } from '../layers.js';
import { Moment } from './moment.js';
import { Folk, Sewn, tube, lathe, painted, paintedMat, trouble, quitBtn, sound, clamp, sm, UI_FONT } from './folk2-npc.js';
import { Cup, Shaker, SIPS, ENOUGH, CUP } from './folk2-rules.js';

const HOME = { x: -79.98, z: 292.02, yaw: Math.PI / 2 }, CART = { x: -32.6, z: 160.4 }, NEAR = 130;
const ORANGE = '#ff5f05', NAVY = '#13294b', CREAM = '#f4ead8', COFFEE = '#3a1c0c';

// ---------------------------------------------------------------- how he looks: hoodie, blanket, neck pillow, and a sleep mask with its eyes wide open
function dress(ch, T, me) {
  const s = new Sewn();
  s.add('cloth', '#5f7fa6', new THREE.TorusGeometry(0.108, 0.052, 12, 26, 5.2).rotateZ(Math.PI / 2 + 0.54).rotateX(Math.PI / 2), 0, 0.325, 0.012, 0.18);
  // his notes to himself
  for (const [x, y, z, a, c] of [[-0.07, 0.15, 0.158, 0.1, '#ffe14d'], [0.075, 0.1, 0.166, -0.16, '#ffe14d'], [0.02, 0.0, 0.176, 0.06, '#ff9ec0'], [-0.085, -0.04, 0.168, -0.08, '#9be58a']]) s.add('cloth', c, new THREE.BoxGeometry(0.066, 0.066, 0.002), x, y, z, -0.12, x * 2, a);
  s.into(ch.chest);
  // the thesis so far, under one arm
  const w = new Sewn(); for (const x of [-0.032, 0.032]) w.add('gloss', NAVY, new THREE.BoxGeometry(0.006, 0.31, 0.235), x, -0.2, 0.05); w.add('gloss', NAVY, new THREE.BoxGeometry(0.07, 0.31, 0.006), 0, -0.2, -0.066);
  for (let i = 0; i < 9; i++) w.add('cloth', i % 2 ? '#fbf8ef' : '#ddd5c0', new THREE.BoxGeometry(0.0045, 0.285, 0.215), -0.024 + i * 0.006, -0.198 + ((i * 7) % 5) * 0.007, 0.056 + ((i * 3) % 4) * 0.008);
  me.papers = new THREE.Group(); w.into(me.papers); ch.arms[0].el.add(me.papers); me.papers.position.set(-0.035, -0.1, 0.02);
  // the blanket hangs from his shoulders and is open in front
  const cloak = me.cloak = new THREE.Group(); ch.chest.add(cloak);
  const plaid = me.plaid || (me.plaid = paintedMat(painted(256, 256, (c) => {
    c.fillStyle = '#c4491a'; c.fillRect(0, 0, 256, 256);
    for (const [col, at, wd] of [['rgba(19,41,75,.72)', 20, 46], ['rgba(19,41,75,.72)', 148, 46], ['rgba(244,234,216,.75)', 92, 9], ['rgba(244,234,216,.75)', 220, 9], ['rgba(255,200,90,.6)', 112, 5]]) { c.fillStyle = col; c.fillRect(at, 0, wd, 256); c.fillRect(0, at, 256, wd); }
    c.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 256; i += 3) c.fillRect(0, i, 256, 1);
  }), { side: THREE.DoubleSide, roughness: 0.95 })); plaid.map.wrapS = plaid.map.wrapT = THREE.RepeatWrapping; plaid.map.repeat.set(3, 2);
  const bl = new THREE.LatheGeometry([[0.12, 0.3], [0.2, 0.275], [0.262, 0.2], [0.285, 0.05], [0.292, -0.15], [0.315, -0.4], [0.335, -0.62]].map(p => new THREE.Vector2(...p)), 44, 0.62, Math.PI * 2 - 1.24), A = bl.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), a = Math.atan2(x, z), k = sm((0.2 - y) / 0.7), f = 1 + 0.075 * k * Math.sin(a * 11); A.setXYZ(i, x * f, y - (Math.abs(a) < 1 ? 0.05 * k * Math.cos(a * 2) : 0), z * f * 0.78 - 0.02); } bl.computeVertexNormals();
  const cm = new THREE.Mesh(bl, plaid); cm.castShadow = cm.receiveShadow = true; cloak.add(cm);
  // the mask
  const mask = me.mask = new THREE.Group(); ch.head.add(mask); const mt = me.maskMat || (me.maskMat = paintedMat(painted(512, 160, (c, W, H) => {
    c.fillStyle = '#2b2f55'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8f9ad8'; c.lineWidth = 7; c.setLineDash([16, 10]); c.strokeRect(10, 10, W - 20, H - 20); c.setLineDash([]);
    for (const x of [166, 346]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 82, 58, 60, 0, 0, 7); c.fill(); c.fillStyle = '#7a4a1c'; c.beginPath(); c.arc(x + 4, 84, 31, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(x + 4, 84, 18, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 14, 70, 9, 0, 7); c.fill(); }
  }), { side: THREE.DoubleSide }));
  const mg = new THREE.CylinderGeometry(0.114, 0.114, 0.082, 26, 1, true, -1.12, 2.24); mask.add(new THREE.Mesh(mg, mt)); new Sewn().add('cloth', '#2b2f55', new THREE.TorusGeometry(0.112, 0.006, 6, 34).rotateX(Math.PI / 2)).into(mask);
  mask.position.set(-0.002, 0.108, 0.018); mask.scale.set(0.81, 1, 1.14); me.maskAt = mask.position.clone();
  // the bubble at his nose
  const bub = me.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14).translate(0, -0.75, 0.75), me.bubMat || (me.bubMat = new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.1, depthWrite: false }))); ch.head.add(bub); bub.position.set(0.008, 0.058, 0.128); me.bare = [bub];
  me.cartAt = me.cartAt || new Cart(me);
  if (!me.zs) { const m = new THREE.SpriteMaterial({ map: painted(64, 64, (c) => { c.font = `900 56px ${UI_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = NAVY; c.strokeText('Z', 32, 35); c.fillStyle = '#eaf3ff'; c.fillText('Z', 32, 35); }), transparent: true, depthWrite: false, toneMapped: false, fog: false }); me.zs = [0, 1, 2].map(() => { const z = new THREE.Sprite(m.clone()); me.obj.add(z); return z; }); }
}
// asleep: slumped back, chin down, breathing; awake: humming with it
function after(me, ch, dt) {
  const up = me.awake, t = me.t, br = Math.sin(t * 1.5), W = me.wakeT; me.k = me.k === undefined ? (up ? 1 : 0) : me.k + clamp((up ? 1 : 0) - me.k, -dt * 3, dt * 6); const z = 1 - me.k;
  me.cloak.visible = me.mask.visible = !up || W > 0; me.bubble.visible = !up; for (const s of me.zs) s.visible = !up && me.dist < 45;
  if (z > 0) {
    ch.head.quaternion.identity(); ch.head.rotation.set((0.5 + br * 0.05) * z, 0.12 * z, 0.16 * z);
    ch.root.rotation.x = (-0.1 + br * 0.012) * z; ch.root.position.set(0, 0, -0.02 * z); ch.chest.rotateX((0.13 + br * 0.03) * z);
    const s = 0.012 + 0.036 * (0.5 + 0.5 * Math.sin(t * 1.5 - 0.6)); me.bubble.scale.setScalar(s);
    me.zs.forEach((s, i) => { const k = (t * 0.32 + i / 3) % 1; s.position.set(0.22 + k * 0.42 + Math.sin(k * 7) * 0.07, 1.72 + k * 0.85, 0.16); s.scale.setScalar(0.1 + 0.2 * k); s.material.opacity = Math.min(1, k * 5) * (1 - sm((k - 0.6) / 0.4)); });
  } else { ch.root.rotation.x = 0; ch.root.position.set(0, 0, 0); if (me.v < 0.1) { ch.root.position.y = Math.abs(Math.sin(t * 13)) * 0.022; ch.head.rotateY(Math.sin(t * 23) * 0.03); me.hand(0, -0.1, 0.0 + Math.sin(t * 31) * 0.012, 0.33); me.hand(1, 0.1, 0.0 + Math.cos(t * 29) * 0.012, 0.33); } }
  if (me.v < 0.1) me.lock = !up || W > 0;
}
function live(me, dt, P, done) {
  if (!me.cartAt && me.char && me.cloak) me.cartAt = new Cart(me); Cart.near(me, P);
  if (me.wakeT > 0) return; if (me.awake !== done) { me.awake = done; me.k = undefined; }
}

// ---------------------------------------------------------------- the coffee cart: help yourself
class Cart {
  static near(me, P) { const d = Math.hypot(P.x - CART.x, P.z - CART.z); if (d < NEAR && !me.cartAt) me.cartAt = new Cart(me); if (me.cartAt) me.cartAt.grp.visible = d < NEAR; }
  constructor(me) {
    const g = me.fun.g, G = this.grp = new THREE.Group(); G.name = 'folk-cart'; G.position.set(CART.x, 0, CART.z); G.rotation.y = Math.PI / 2; g.scene.add(G); const y0 = g.surface ? g.surface.height(CART.x, CART.z) : 0; G.position.y = y0;
    const s = new Sewn(), wood = '#8a5a30', dark = '#5e3a1c';
    s.add('cloth', CREAM, new THREE.BoxGeometry(1.7, 0.62, 0.74), 0, 0.66, 0); s.add('cloth', ORANGE, new THREE.BoxGeometry(1.72, 0.09, 0.76), 0, 0.375, 0); s.add('cloth', wood, new THREE.BoxGeometry(1.86, 0.05, 0.88), 0, 0.995, 0);
    for (const x of [-0.8, 0.8]) for (const z of [-0.33, 0.33]) s.add('cloth', dark, new THREE.BoxGeometry(0.06, 0.62, 0.06), x, 0.66, z);
    // two big wheels at one end, a leg and a push bar at the other
    for (const z of [-0.45, 0.45]) { s.add('cloth', dark, new THREE.TorusGeometry(0.24, 0.026, 8, 30), 0.6, 0.265, z); s.add('shiny', '#e0b050', new THREE.CylinderGeometry(0.05, 0.05, 0.08, 14).rotateX(Math.PI / 2), 0.6, 0.265, z); for (let i = 0; i < 5; i++) s.add('cloth', wood, new THREE.BoxGeometry(0.46, 0.022, 0.022), 0.6, 0.265, z, 0, 0, i * Math.PI / 5); }
    s.add('cloth', dark, new THREE.BoxGeometry(0.06, 0.4, 0.6), -0.72, 0.2, 0); s.add('shiny', '#c9ccd0', tube([[-0.86, 0.9, -0.34], [-1.08, 0.98, -0.32], [-1.1, 0.98, 0.32], [-0.86, 0.9, 0.34]], 0.016, 24, 8));
    // the urn, its tap, and the cups
    s.add('shiny', '#e2a94a', lathe([[0, 0], [0.14, 0], [0.15, 0.03], [0.125, 0.07], [0.155, 0.16], [0.16, 0.3], [0.13, 0.4], [0.06, 0.44], [0.055, 0.47], [0.02, 0.49], [0.028, 0.53], [0, 0.545]], 30), -0.42, 1.02, -0.06);
    s.add('shiny', '#e2a94a', tube([[-0.42, 1.13, 0.08], [-0.42, 1.14, 0.17], [-0.42, 1.09, 0.19]], 0.014, 10, 8)); s.add('gloss', '#1b1b1f', new THREE.SphereGeometry(0.022, 10, 8), -0.42, 1.165, 0.15);
    for (const x of [-0.585, -0.255]) s.add('shiny', '#e2a94a', new THREE.TorusGeometry(0.045, 0.009, 6, 14), x, 1.22, -0.06);
    const cup = (x, z, h, full) => { s.add('gloss', '#fdfbf5', lathe([[0, 0], [0.034, 0], [0.047, h], [0.043, h]], 18), x, 1.02, z); s.add('cloth', ORANGE, lathe([[0.0375, 0.03], [0.0435, 0.08]], 18), x, 1.02, z); if (full) s.add('gloss', COFFEE, new THREE.CircleGeometry(0.043, 18).rotateX(-Math.PI / 2), x, 1.02 + h - 0.004, z); };
    for (let i = 0; i < 4; i++) cup(0.02 + i * 0.135, 0.2, 0.13, true); for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) s.add('gloss', k % 2 ? '#fdfbf5' : '#ece6d6', lathe([[0.034, 0], [0.047, 0.13]], 14), 0.1 + i * 0.13, 1.02 + k * 0.022, -0.2);
    s.add('gloss', '#7a1f2b', new THREE.BoxGeometry(0.2, 0.15, 0.14), 0.66, 1.095, -0.12); s.add('gloss', '#1b1b1f', new THREE.BoxGeometry(0.09, 0.008, 0.02), 0.66, 1.172, -0.12);   // (the money box: pay what you think)
    // the parasol
    s.add('cloth', wood, new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10), 0.78, 1.72, -0.3); const n = 10; for (let i = 0; i < n; i++) s.add('cloth', i % 2 ? CREAM : ORANGE, new THREE.ConeGeometry(1.18, 0.42, 4, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n), 0.34, 2.48, -0.05);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; s.add('cloth', i % 2 ? ORANGE : CREAM, new THREE.BoxGeometry(0.7, 0.13, 0.012), 0.34 + Math.sin(a) * 1.122, 2.215, -0.05 + Math.cos(a) * 1.122, 0, a, 0); }
    s.add('cloth', wood, tube([[0.78, 2.42, -0.3], [0.62, 2.62, -0.2], [0.34, 2.71, -0.05]], 0.02, 10, 8)); s.add('shiny', '#e2a94a', new THREE.SphereGeometry(0.04, 12, 10), 0.34, 2.72, -0.05); s.into(G);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), paintedMat(painted(768, 240, (c, w, h) => { c.fillStyle = NAVY; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffcf5a'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREAM; c.font = `900 82px ${UI_FONT}`; c.fillText('VERY FULL COFFEE', w / 2, 96, w - 70); c.fillStyle = '#ffcf5a'; c.font = `700 44px ${UI_FONT}`; c.fillText('One size. No lids. Good luck.', w / 2, 176, w - 70); }))); sign.position.set(0, 0.69, 0.379); sign.receiveShadow = true; G.add(sign);
    const C = g.collision; if (C.addBox) C.addBox(CART.x, CART.z, 1.0, 1.95, 0, 1.0); if (g.warmCompile) { G.visible = false; g.warmCompile(G).catch(() => {}); }
  }
}

// ---------------------------------------------------------------- the cup in your hand, and on the screen
class Mug {
  constructor(g) {
    this.g = g; const G = this.grp = new THREE.Group(); G.name = 'folk-cup'; const H = 0.185;
    new Sewn().add('gloss', '#fdfbf5', lathe([[0, 0], [0.042, 0], [0.044, 0.004], [0.061, H], [0.064, H + 0.003], [0.061, H + 0.006], [0.057, H], [0.041, 0.02]], 30)).add('cloth', ORANGE, lathe([[0.0475, 0.04], [0.0555, 0.12]], 30)).into(G);
    this.top = new THREE.Mesh(new THREE.CircleGeometry(0.0575, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: COFFEE, roughness: 0.12 })); this.top.position.y = H; G.add(this.top); this.H = H;
    this.steam = [0, 1].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex(), transparent: true, opacity: 0, depthWrite: false, fog: false })); G.add(m); return m; }); this.t = 0; g.scene.add(G); this.v = new THREE.Vector3();
  }
  // after the body's own pose: the right hand holds it out in front, level, however you travel
  hold(cup, dt) {
    const P = this.g.player, ch = P.char, a = ch.arms.find(x => x.s > 0), v = this.v, up = ch.root.parent; if (!a || !up) return; this.t += dt;
    ch.chest.updateWorldMatrix(true, false); v.set(0.13, 0.02 + cup.lean * 0.05, 0.37).applyMatrix4(ch.chest.matrixWorld); up.worldToLocal(v); reach(ch, a, v.x, v.y, v.z);
    a.el.updateWorldMatrix(true, false); v.set(0, -a.fore - 0.075, 0.035); a.el.localToWorld(v); this.grp.position.copy(v); this.grp.position.y -= 0.09; this.grp.rotation.y = Math.PI - P.facing; this.grp.visible = P.obj.visible;
    const k = cup.fill / SIPS; this.top.position.y = this.H * (0.3 + 0.7 * k); this.top.scale.setScalar(0.8 + 0.2 * k); this.top.rotation.set(clamp(-cup.x * 3.2, -0.6, 0.6), 0, clamp(cup.y * 3.2, -0.6, 0.6));
    this.steam.forEach((s, i) => { const u = (this.t * 0.55 + i * 0.5) % 1; s.position.set(Math.sin(u * 6 + i * 2) * 0.025, this.H + 0.04 + u * 0.3, 0); s.scale.setScalar(0.07 + u * 0.17); s.material.opacity = 0.42 * Math.sin(u * Math.PI); });
  }
  free() { this.g.scene.remove(this.grp); this.grp.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); }); this.top.material.dispose(); for (const s of this.steam) s.material.dispose(); }
}
let STEAM = null; const steamTex = () => STEAM || (STEAM = painted(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
// the cup at the top of the screen: what is in it, how it swings, and how it feels about that
const SVG = `<svg class="folk-cup" viewBox="0 0 150 104" style="height:2.35em;overflow:visible;display:block;margin:0 auto -.05em;filter:drop-shadow(0 2px 6px rgba(0,0,0,.45))"><defs><clipPath id="folk-cup-in"><path d="M37 8 L113 8 L103 96 Q102 100 98 100 L52 100 Q48 100 47 96 Z"/></clipPath></defs>
<path d="M34 6 L116 6 L105.500 97 Q105 103 99 103 L51 103 Q45 103 44.500 97 Z" fill="#fffaf0"/><g clip-path="url(#folk-cup-in)"><rect x="30" y="0" width="90" height="104" fill="#e9dcc6"/><path class="w" fill="#5a2d14"/><path class="s" fill="none" stroke="#c98a4e" stroke-width="4" stroke-linecap="round"/></g>
<g class="f" stroke="#13294b" stroke-linecap="round" fill="#13294b"><circle class="e" cx="63" cy="60" r="4.500" stroke="none"/><circle class="e" cx="87" cy="60" r="4.500" stroke="none"/><path class="m" fill="none" stroke-width="4"/></g><g class="d" fill="#7a4220"></g></svg>`;
class Dial {
  constructor() { this.el = null; this.t = 0; this.drops = []; }
  draw(cup, dt) {
    if (!this.el || !this.el.isConnected) { this.el = document.querySelector('#fun-race .folk-cup'); if (!this.el) return; this.q = (s) => this.el.querySelector(s); this.p = { w: this.q('.w'), s: this.q('.s'), m: this.q('.m'), f: this.q('.f'), d: this.q('.d') }; }
    this.t += dt; if (this.t < 1 / 32) return; const T = this.t; this.t = 0; const y = 96 - 84 * (cup.fill / SIPS), k = clamp(cup.y / CUP.brim, -3, 3) * 5 + clamp(cup.x / CUP.brim, -3, 3) * 2.4, b = clamp(Math.abs(cup.x) / CUP.brim, 0, 2) * 3, f = (n) => n.toFixed(1), q = this.p;
    const line = `M28 ${f(y - k)} Q52 ${f(y - k * 0.5 - b)} 75 ${f(y)} T122 ${f(y + k)}`; q.w.setAttribute('d', line + ' V110 H28 Z'); q.s.setAttribute('d', line);
    const fear = clamp(cup.lean / cup.rim, 0, 1.3), dark = y < 52; q.f.setAttribute('stroke', dark ? '#ffe9c9' : '#13294b'); q.f.setAttribute('fill', dark ? '#ffe9c9' : '#13294b'); q.m.setAttribute('d', fear > 0.75 ? 'M70 76 Q75 68 80 76 Q75 84 70 76' : `M68 ${f(73 + fear * 4)} Q75 ${f(81 - fear * 12)} 82 ${f(73 + fear * 4)}`); q.f.setAttribute('transform', `rotate(${f(clamp(k, -8, 8))} 75 62)`);
    for (const e of q.f.querySelectorAll('.e')) e.setAttribute('r', f(4.5 + fear * 2));
    for (const d of this.drops) { d.vy += 420 * T; d.x += d.vx * T; d.y += d.vy * T; } this.drops = this.drops.filter(d => d.y < 125); const h = this.drops.map(d => `<circle cx="${f(d.x)}" cy="${f(d.y)}" r="${f(d.r)}"/>`).join(''); if (h !== this.last) q.d.innerHTML = this.last = h;
  }
  drip(side) { for (let i = 0; i < 3; i++) if (this.drops.length < 14) this.drops.push({ x: side > 0 ? 114 : 36, y: 8, vx: side * (20 + Math.random() * 50), vy: -60 - Math.random() * 70, r: 2.5 + Math.random() * 3 }); }
}

// ---------------------------------------------------------------- the request
const def = (Q) => {
  const fun = Q.fun, g = Q.g, me = () => Q.npcs.ollie, H = fun.gameHud;
  const back = (st, big, text) => { st.phase = 'fetch'; st.spills++; if (st.mug) { st.mug.free(); st.mug = null; } st.say = text; st.sayT = 9; fun.sfx.wrong(); fun.ui.callout(big, '#ffb27a'); fun.track(); };
  const def = {
    title: 'Coffee, Urgently', where: 'the Main Library', reward: 65, brief: 'Bring Ollie a full cup from the cart by Foellinger. Do not spill it.', timed: true,
    intro: ['Zzz. Thesis. Due at five. Zzz.', 'Forty pages. I have the title. Zzz.', 'Coffee. Cart. By Foellinger. Fill it... to the... top. Two sips and I\'m a person. Zzz.'],
    accept: 'Zzz. No lid. They don\'t... believe in... lids.',
    remind: ['Zzz. Is it five? Don\'t tell me. Zzz.'],
    done: ['I can hear COLORS.'], after: ['Forty pages. It\'s mostly about coffee now.', 'I blinked once. Tuesday, I think.'],
    canStart: () => (fun.busy() ? 'Zzz. You look busy. Zzz.' : true),
    begin(st) {
      st.phase = 'fetch'; st.spills = 0; st.away = 0; st.sayT = 0; st.shake = new Shaker(); st.at = g.player.pos.clone(); st.dial = new Dial(); H.open(st, [quitBtn(Q)]); Cart.near(me(), g.player.pos);
      st.off = bus.on('move', (e) => { if (st.phase !== 'carry' || e.planet) return; if (e.k === 'land' || e.k === 'stompland' || e.k === 'slide') { const d = st.cup.bump(e.k === 'stompland' ? 22 : e.k === 'slide' ? 14 : e.hard); if (d) this.slop(st, d, 1); } });
    },
    // some went over the rim
    slop(st, d, side) {
      st.lost = (st.lost || 0) + d; st.dial.drip(side); if (st.lost < 0.3) return; const P = st.mug ? st.mug.grp.position : g.player.pos; sound.drip(fun.sfx); if (st.lost > 0.7) sound.splash(fun.sfx, 0.3);
      for (let i = 0; i < 7; i++) fun.fx.emit('confetti', P.x, P.y + 0.18, P.z, { colors: ['#5a2d14', '#7a4220', '#3a1c0c'], size: 0.05, speed: 1.8, up: 0.9, life: 0.7, grav: 9, drag: 0.3 }); if (st.lost > 0.9) fun.ui.callout('Splosh!', '#ffb27a'); st.lost = 0;
    },
    tick(st, dt) {
      const P = g.player, n = me(), why = trouble(fun, -58, 224, 330); st.away = why ? st.away + dt : 0; if (st.away > 40) { Q.fail('The coffee went cold, somewhere far from Ollie. He is still asleep. There is more in the cart.'); return; }
      st.sayT -= dt;
      if (st.phase === 'wake') { this.wake(st, dt, n); return; }
      if (st.phase === 'fetch') { H.set('', 'Take a cup at the cart by Foellinger', st.sayT > 0 ? st.say : '', true); return; }
      const c = st.cup; if (why === 'inside') { st.shake.reset(); st.at.copy(P.pos); st.mug.grp.visible = false; return; }
      const far = st.shake.step(P.pos.x - st.at.x, P.pos.z - st.at.z, dt, P.facing), dy = P.pos.y - st.at.y; st.at.copy(P.pos);
      if (far) { c.empty(); back(st, 'All gone', 'Coffee can\'t be mailed. The cart has more.'); return; }
      if (!P.onGround && P.boarding === undefined && dy < -1) c.bump(-dy / dt);
      const d = c.step(dt, st.shake.ax, st.shake.ay, P.riding || P.boarding || !P.onGround ? 0 : P.speed); if (d > 0) this.slop(st, d, c.y < 0 ? -1 : 1); else st.lost = Math.max(0, (st.lost || 0) - dt * 0.05);
      st.mug.hold(c, dt); st.t += dt;
      H.set(SVG, `${c.sips} sip${c.sips === 1 ? '' : 's'}`, st.t < 7 ? 'Slow corners. Soft feet. Nobody is chasing you' : c.sips <= 4 ? 'Two sips will do it' : '', true); st.dial.draw(c, dt);
      if (c.sips < ENOUGH) back(st, 'All gone', c.fill > 0.02 ? 'One sip isn\'t coffee, it\'s a rumor. The cart has more.' : 'An empty cup. He\'d weep, if he were awake. The cart has more.');
    },
    // one spectacular second (and what comes of it)
    wake(st, dt, n) {
      const t0 = st.t; st.t += dt; const t = st.t, P = g.player, cross = (x) => t0 < x && t >= x, hx = n.home.x, hz = n.home.z; n.wakeT = 1;
      // the picture: him and you with the cup, a little to the side; up with him as he goes; then the whole of his lap
      if (!st.view) { st.view = new Moment(g); st.view.at(hx, 1.45, hz, 4.4, 0.35, Math.atan2(P.pos.x - hx, P.pos.z - hz) + 0.85); } if (cross(2.0)) st.view.at(hx + 4.4, 0.9, hz + 0.4, 9.5, 3.4, Math.PI / 2 - 0.5); if (t < 2.0) st.view.hold(dt, hx + 0.2, 1.4 + (st.up || 0) * 0.62, hz, 4.5); else st.view.hold(dt, hx + 4.4 + (n.x - hx - 4.4) * 0.25, 1, hz + 0.4 + (n.z - hz - 0.4) * 0.25);
      if (t < 1.05) {   // the smell of it
        n.solid(false); if (st.mug) { const k = sm(t / 0.5), v = st.mug.grp.position; v.lerp(st.v.set(hx + 0.42, 1.42, hz), k); }
        if (cross(0.35)) sound.page(fun.sfx); if (cross(0.55)) { fun.ui.callout('Sniff', '#f4ead8'); fun.sfx.noise(0, 0.3, 900, 2400, 0.06, 'bandpass', 1.5); } if (cross(0.85)) fun.sfx.noise(0, 0.16, 1400, 3000, 0.08, 'bandpass', 1.5); return;
      }
      if (cross(1.05)) {
        n.awake = true; n.k = 0.01; if (st.mug) { st.mug.free(); st.mug = null; } fun.ui.callout('AWAKE!', '#ffd06a'); fun.sfx.noise(0, 0.7, 300, 5200, 0.22, 'bandpass', 0.8); fun.sfx.fanfare('silver'); fun.sfx.tone(180, 0, 0.7, 'sawtooth', 0.05, 0.01, null, 1500); fun.sfx.tone(60, 0, 0.6, 'sine', 0.3, 0.002, null, 32);
        const V = new THREE.Vector3(0, 7, 0); for (let i = 0; i < 90; i++) fun.fx.emit('confetti', hx + 0.3, 1.2 + Math.random(), hz, { colors: ['#ffffff', '#f7f2e4', '#efe8d4', '#ffe14d'], size: 0.27, speed: 7, up: 0.9, spread: 1.2, vel: V, life: 4.5, grav: 2.6, drag: 1.1 });
        fun.fx.burst('star', hx, 1.5, hz, 34, { speed: 9 }); st.ring.visible = true; (g.rig.ext || (g.rig.ext = {})).shake = 0.05;
      }
      const u = t - 1.05; st.ring.scale.setScalar(0.5 + 16 * sm(u / 0.7)); st.ring.material.opacity = 0.8 * (1 - sm(u / 0.7)); if (u > 0.3 && g.rig.ext) g.rig.ext.shake = 0;
      // the mask and the blanket leave him, he leaves the ground
      if (u < 1.1) { n.mask.position.y = n.maskAt.y + u * 5; n.mask.rotation.x = u * 14; n.cloak.scale.setScalar(Math.max(0.01, 1 - u * 2.2)); n.cloak.position.set(0, u * 2, -u * 3); n.obj.position.x = hx + 0.5 * sm(u / 0.4); st.up = Math.max(0, 7.2 * u - 6.9 * u * u); n.lock = false; }
      if (cross(2.15)) { n.x = hx + 0.5; n.mask.visible = n.cloak.visible = false; n.wakeT = 0.01; n.stand(); st.up = 0; sound.boom(fun.sfx, false); const L = []; for (let i = 0; i <= 26; i++) { const a = Math.PI + i / 26 * Math.PI * 4; L.push([hx + 4.6 + Math.cos(a) * 3.9, hz + 0.4 + Math.sin(a) * 3.1]); } n.walk(L, 9.5, {}); n.v = 9; }
      if (u >= 1.1 && u < 5 && Math.random() < dt * 22) fun.fx.emit('confetti', n.x, 1.3, n.z, { colors: ['#ffffff', '#f7f2e4'], size: 0.24, speed: 1.5, up: 1, life: 2.4 });
      n.up = st.up; if (u > 1.2 && !n.path && !st.fin) { st.fin = true; Q.byId.ollie.done = [`I can hear COLORS. ${st.sips >= 9 ? 'You brought it FULL. Nobody brings it full.' : st.sips <= 3 ? `${st.sips} sips! I felt every one.` : ''}`.trim(), 'Forty pages. Done. While I was running. Don\'t ask how, I wasn\'t there.', 'I won\'t blink until Thursday. Thank you.']; Q.complete(n.dist > 14); }
    },
    prompt(st, P) {
      if (st.phase === 'fetch') { const d = Math.hypot(P.x - CART.x, P.z - CART.z); return d < 2.8 && P.y < 1.5 ? { d: -4, label: 'Take a very full cup', onInteract: () => { st.phase = 'carry'; st.cup = new Cup(); st.mug = new Mug(g); st.shake.reset(); st.at.copy(P); st.t = 0; st.lost = 0; fun.sfx.pickup(); sound.splash(fun.sfx, 0.25); fun.track(); } } : null; }
      if (st.phase === 'carry') { const n = me(), d = Math.hypot(P.x - n.x, P.z - n.z); return d < 2.9 && P.y < 1.5 ? { d: -6, label: 'Hold the coffee under his nose', onInteract: () => {
        st.phase = 'wake'; st.t = 0; st.v = new THREE.Vector3(); st.sips = st.cup.sips; g.player.speed = 0; H.set('', '', '');
        st.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, depthWrite: false, toneMapped: false })); st.ring.position.set(n.x, GROUND.mark, n.z); st.ring.visible = false; g.scene.add(st.ring); } } : null; }
      return null;
    },
    objective: (st) => (st.phase === 'fetch' ? { label: 'Take a cup from the coffee cart', x: CART.x + 1.2, z: CART.z } : { label: 'Bring Ollie his coffee', x: HOME.x, z: HOME.z }),
    cleanup(st) {
      if (st.off) st.off(); if (st.view) st.view.end(); H.close(st); if (st.mug) { st.mug.free(); st.mug = null; } if (st.ring) { g.scene.remove(st.ring); st.ring.geometry.dispose(); st.ring.material.dispose(); } if (g.rig.ext) g.rig.ext.shake = 0;
      const n = me(); if (st.phase === 'wake') { n.wakeT = 0; n.up = 0; if (!st.fin) { n.awake = false; n.goHome(); } else { n.home = { x: HOME.x + 0.5, z: HOME.z, yaw: HOME.yaw }; } if (n.mask) { n.mask.position.copy(n.maskAt); n.mask.rotation.x = 0; n.cloak.scale.setScalar(1); n.cloak.position.set(0, 0, 0); } }
    },
  };
  return def;
};
export default {
  id: 'ollie',
  cast: { name: 'Ollie', role: 'Asleep, mostly', place: 'the Main Library', ...HOME, voice: 2, markUp: 0.35, look: look(0, 0, 0, 0, 0, 0, false, { av: 'm20', body: 1, face: 0 }), dress, after, live, make: (fun, d) => new Folk(fun, d) },
  def,
};
