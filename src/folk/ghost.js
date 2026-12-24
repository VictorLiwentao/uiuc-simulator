// The lady by the English Building, who borrowed a book in 1912 and then, one thing leading to another, became a ghost. By day she is a
// shimmer in the air, by night she glows a little and has a lantern. She can't hold the book any more, so you carry it to the drop at
// the Main Library; the longer you hold it the lighter you both get, until it slips off upward: a landing pulls it down, a jump
// catches it (Book in folk2-rules.js). The fine is read out in full and then forgiven. She stays: she likes the students.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { reach } from '../player.js';
import { bus } from '../bus.js';
import { say as K } from '../input.js';
import { U, fogify } from '../env.js';
import { GROUND } from '../layers.js';
import { Folk, Sewn, lathe, tube, painted, paintedMat, trouble, quitBtn, sound, clamp, sm, UI_FONT } from './folk2-npc.js';
import { Book, BOOK, daysLate, fine } from './folk2-rules.js';

const HOME = { x: -46.3, z: -33.2, yaw: 1.15 }, DROP = { x: -89.85, z: 250 }, NEAR = 120;
const TEAL = '#1f5d5a', GOLD = '#ffd06a', CREAM = '#f4ead8', NAVY = '#13294b';

// ---------------------------------------------------------------- what a ghost is made of: her own shape in pale light, clearest at its edges, gone at the hem
const G = { uGone: { value: 0 }, uShine: { value: 0 }, uTime: { value: 0 } };
function mist(o = {}, cut = 0) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, side: THREE.FrontSide, ...o });
  return fogify(m, (sh) => {
    Object.assign(sh.uniforms, G); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uGone, uShine, uTime;\n#ifdef USE_MAP\n#define FROM 0.10\n#define TO 0.50\n#else\n#define FROM 0.02\n#define TO 0.60\n#endif`)
      .replace('#include <opaque_fragment>', `
  { float up = vFogWorld.y; ${cut ? `if (up < ${cut.toFixed(2)}) discard;` : ''}
    float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.7);
    float band = 0.5 + 0.5 * sin(up * 26.0 - uTime * 1.7 + sin(up * 7.0 + uTime) * 2.0);
    vec3 pale = mix(vec3(0.17, 0.31, 0.47), vec3(0.88, 0.96, 1.0), clamp(smoothstep(FROM, TO, lum) * 0.85 + rim * 0.5, 0.0, 1.0));
    outgoingLight = mix(pale * (0.55 + 0.55 * dot(outgoingLight, vec3(0.333)) / max(lum, 0.08)), pale * 0.62, uShine) + vec3(0.55, 0.8, 1.0) * rim * (0.10 + 0.30 * uShine);
    diffuseColor.a = (0.60 + 0.15 * uShine + 0.40 * rim + 0.07 * band) * smoothstep(0.03, 0.62, up) * (1.0 - uGone); if (diffuseColor.a < 0.01) discard; }
  #include <opaque_fragment>`);
  });
}
// Only the outside of her is drawn: first her depth without colour, then what lies on it. (Otherwise every layer shows through the
// next: arms through sleeves, a skull through hair, and she is a stack of glasses.) From further off nobody can tell, so there it is left out.
const SHELL = new Map();
function shell(me) {
  for (const o of me.pre || []) if (o.parent) o.parent.remove(o);
  const of = (m) => { let q = SHELL.get(m); if (!q) { q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.colorWrite = false; q.depthWrite = true; SHELL.set(m, q); } return q; };
  me.pre = [...new Set(me.bare)].map((m) => { const q = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, m.material.map(of)) : new THREE.Mesh(m.geometry, of(m.material)); if (m.isSkinnedMesh) q.bind(m.skeleton, m.bindMatrix); q.name = 'ghost'; q.renderOrder = 2.5; q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.frustumCulled = m.frustumCulled; m.parent.add(q); return q; });
}
// ---------------------------------------------------------------- how she looks: a high collar, sleeves like balloons, hair up, a skirt to the ground
function dress(ch, T, me) {
  const M = me.mats || (me.mats = { cloth: mist({ vertexColors: true }), hem: mist({ vertexColors: true, depthWrite: true }) }), put = (s, o) => { const t = new THREE.Group(); s.into(t); for (const m of [...t.children]) { m.material = M.cloth; m.renderOrder = 3; m.name = 'ghost'; me.bare.push(m); o.add(m); } }; me.bare = [];
  if (ch.rig) { const R = ch.rig.mesh; R.material = R.material.map((x) => { const k = 'av' + x.uuid; return me.mats[k] || (me.mats[k] = mist({ map: x.map, alphaTest: x.alphaTest || 0.4 }, 1.04)); }); R.renderOrder = 3; me.bare.push(R); }
  const lace = '#ffffff', silk = '#8fa6b8', dark = '#5f7688';
  let s = new Sewn(); s.add('cloth', lace, lathe([[0.07, 0.27], [0.057, 0.3], [0.054, 0.335], [0.062, 0.35]], 24), -0.012, 0, -0.03, 0.1); s.add('cloth', dark, new THREE.SphereGeometry(0.02, 12, 8), -0.012, 0.3, 0.052, 0, 0, 0, [0.85, 1, 0.5]);
  s.add('cloth', silk, lathe([[0.15, -0.215], [0.142, -0.17], [0.138, -0.08], [0.15, 0.08], [0.146, 0.17], [0.11, 0.255], [0.07, 0.3]], 26), 0, 0, 0.002, 0, 0, 0, [1.08, 1, 0.98]); for (let i = 0; i < 5; i++) s.add('cloth', lace, new THREE.SphereGeometry(0.01, 8, 6), 0, 0.22 - i * 0.06, 0.13 + (i < 3 ? i * 0.009 : 0.018 - (i - 2) * 0.012));
  put(s, ch.chest);
  for (const a of ch.arms) { const p = new THREE.SphereGeometry(0.1, 18, 14), A = p.attributes.position; for (let i = 0; i < A.count; i++) { const y = A.getY(i), an = Math.atan2(A.getX(i), A.getZ(i)), k = 1 + 0.05 * Math.sin(an * 9) * (1 - Math.abs(y) / 0.1); A.setX(i, A.getX(i) * k); A.setZ(i, A.getZ(i) * k); } p.computeVertexNormals(); put(new Sewn().add('cloth', silk, p, a.s * 0.012, -0.062, 0, 0, 0, 0, [0.88, 1.18, 0.95]).add('cloth', lace, new THREE.TorusGeometry(0.05, 0.008, 6, 18).rotateX(Math.PI / 2), 0, -0.175, 0), a.sh); put(new Sewn().add('cloth', lace, lathe([[0.046, -0.13], [0.04, -0.2], [0.052, -0.225]], 16), 0, 0, 0), a.el); }
  // (her hair is up, as was the fashion; no hat: she lost it in 1931)
  if (!me.skirt) {
    const sk = new THREE.LatheGeometry([[0.146, 0.03], [0.152, -0.05], [0.18, -0.16], [0.225, -0.36], [0.29, -0.6], [0.37, -0.82], [0.455, -0.95]].map(p => new THREE.Vector2(...p)), 60), A = sk.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), y = A.getY(i), an = Math.atan2(x, z), k = 1 + 0.055 * sm(-y / 0.7) * Math.sin(an * 13), tr = sm(-y / 0.95) * Math.max(0, -Math.cos(an)) * 0.3; A.setX(i, x * k); A.setZ(i, z * k * 0.95 - tr); } sk.computeVertexNormals();
    const h = me.skirt = new THREE.Group(); me.obj.add(h); const sw = new Sewn().add('cloth', silk, sk); const t = new THREE.Group(); sw.into(t); const m = t.children[0]; m.material = M.hem; m.renderOrder = 3; m.name = 'ghost'; h.add(m); me.skirtMesh = m; me.rest = A.array.slice ? m.geometry.attributes.position.array.slice() : null; new Sewn().add('cloth', dark, new THREE.TorusGeometry(0.146, 0.018, 8, 30).rotateX(Math.PI / 2), 0, -0.012, 0).into(t); const belt = t.children[t.children.length - 1]; belt.material = M.cloth; belt.renderOrder = 3; h.add(belt); me.halo = glow('#9fd4ff', 2.6); me.halo.position.set(0, 1.0, 0); me.obj.add(me.halo);
    // the lantern
    const L = me.lantern = new THREE.Group(); new Sewn().add('shiny', '#6d5a3a', lathe([[0, 0], [0.06, 0], [0.066, 0.015], [0.05, 0.03]], 8)).add('shiny', '#6d5a3a', lathe([[0.052, 0.17], [0.066, 0.18], [0.04, 0.215], [0.014, 0.23], [0, 0.232]], 8)).add('shiny', '#6d5a3a', new THREE.TorusGeometry(0.035, 0.005, 6, 16), 0, 0.26, 0).into(L); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 5), L.children[0].material); b.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.geometry.attributes.position.count * 3).fill(0.15), 3)); b.position.set(Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05); L.add(b); }
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false })); fl.position.y = 0.095; L.add(fl); me.flame = fl; me.lglow = glow('#ffb765', 1.5); me.lglow.position.y = 0.1; L.add(me.lglow); me.obj.add(L);
  }
  me.bare.push(me.skirtMesh); shell(me); me.book = me.book || new Volume(me); me.box = me.box || null;
}
let GLOW = null;
export function glow(col, s) { GLOW = GLOW || painted(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(0.6, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); m.scale.setScalar(s); m.renderOrder = 2; return m; }
const night = () => sm((U.uNight.value - 0.15) / 0.5);
function after(me, ch, dt) {
  const t = me.t, N = night(); me.up = 0.07 + Math.sin(t * 1.1) * 0.035; G.uTime.value = t; G.uShine.value = N;
  const v = me.v3 || (me.v3 = new THREE.Vector3()); ch.hips.getWorldPosition(v); me.obj.worldToLocal(v); me.skirt.position.set(v.x, 0.985, v.z); me.skirt.rotation.x = clamp(me.v * 0.05, 0, 0.12); me.skirt.rotation.z = Math.sin(t * 0.9) * 0.012;
  if (me.dist < 40) { const A = me.skirtMesh.geometry.attributes.position, R = me.rest; for (let i = 0; i < A.count; i++) { const y = R[i * 3 + 1], k = sm(-y / 0.95); A.setX(i, R[i * 3] + Math.sin(t * 1.5 + y * 5) * 0.022 * k); A.setZ(i, R[i * 3 + 2] + Math.cos(t * 1.2 + y * 4) * 0.03 * k); } A.needsUpdate = true; }
  for (const o of me.pre) o.visible = me.dist < 14;
  const out = 1 - G.uGone.value; me.halo.material.opacity = (0.05 + 0.2 * N) * out; me.halo.visible = out > 0.02; me.lantern.visible = N > 0.05 && out > 0.05;
  if (me.lantern.visible) { me.hand(1, 0.3, 0.02, 0.24, [0.8, -1, -0.1]); const a = ch.arms[1]; a.el.updateWorldMatrix(true, false); v.set(0, -a.fore - 0.07, 0.02); a.el.localToWorld(v); me.obj.worldToLocal(v); me.lantern.position.set(v.x, v.y - 0.27, v.z); me.lantern.rotation.z = Math.sin(t * 1.4) * 0.06; const f = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3); me.flame.scale.set(f, f * f, f); me.lglow.material.opacity = 0.75 * N * f * out; }
  else if (me.mood === 'sorry') me.hand(1, 0.02, 0.1, 0.24);
  if (me.v < 0.05) me.hand(0, -0.02, me.lantern.visible ? -0.06 : -0.09, 0.25, [0.9, -0.7, 0]); if (!me.lantern.visible) me.hand(1, 0.03, -0.075, 0.262, [0.9, -0.7, 0]);
}
function live(me, dt, P, done) {
  const q = me.fun.quests, mine = q && q.active && q.active.def.giver === 'ghost', d = Math.hypot(P.x - DROP.x, P.z - DROP.z); if (!me.drop && d < NEAR) me.drop = new Drop(me); if (me.drop) { me.drop.grp.visible = d < NEAR; me.drop.update(dt, d); }
  const V = me.book; if (V) V.wait(dt, !mine && !done && me.dist < 60);
  if (me.char && !me.fun.g.state.startsWith('t') && !mine && !me.fade) { const w = me.homeT > 0 ? (me.homeT -= dt, me.homeT < 1.5 || me.dist > 50 ? 1 : 0) : 0; G.uGone.value += clamp(w - G.uGone.value, -dt * 0.9, dt * 0.9); if (me.homeT !== undefined && me.homeT <= 0 || (me.homeT > 0 && G.uGone.value > 0.98)) { me.homeT = undefined; me.goHome(); } }
}

// ---------------------------------------------------------------- the book: loose, it flaps
class Volume {
  constructor(me) {
    this.me = me; this.g = me.fun.g; const G0 = this.grp = new THREE.Group(); G0.name = 'folk-book'; this.g.scene.add(G0); this.half = [-1, 1].map((k) => {
      const h = new THREE.Group(); new Sewn().add('gloss', TEAL, new THREE.BoxGeometry(0.17, 0.014, 0.25), k * 0.085, -0.021, 0).add('cloth', '#fff3d2', new THREE.BoxGeometry(0.155, 0.026, 0.232), k * 0.079, 0, 0).add('shiny', GOLD, new THREE.BoxGeometry(0.1, 0.004, 0.012), k * 0.085, -0.029, 0.06).add('shiny', GOLD, new THREE.BoxGeometry(0.1, 0.004, 0.012), k * 0.085, -0.029, -0.06).add('shiny', GOLD, new THREE.TorusGeometry(0.03, 0.004, 6, 20).rotateX(Math.PI / 2), k * 0.085, -0.029, 0).into(h); G0.add(h); return h; });
    this.halo = glow('#ffd27a', 1.5); G0.add(this.halo); this.t = 0; G0.visible = false; this.g.warmCompile && this.g.warmCompile(G0).catch(() => {});
  }
  // open: 0 shut .. 1 flat; flap: how hard it beats
  show(x, y, z, yaw, open, flap, bright) { this.t += this.dt || 0.016; const G0 = this.grp; G0.visible = true; G0.position.set(x, y, z); G0.rotation.set(0, yaw, 0); const a = (1 - open) * 1.5 + flap * Math.sin(this.t * 9) * 0.55 + (flap ? 0.25 : 0); this.half[0].rotation.z = -a; this.half[1].rotation.z = a; this.halo.material.opacity = bright * (0.45 + 0.1 * Math.sin(this.t * 3)); }
  hide() { this.grp.visible = false; }
  wait(dt, on) { this.dt = dt; if (this.busy) return; if (!on) { this.hide(); return; } const m = this.me, a = m.yaw + 0.75; this.show(m.x + Math.sin(a) * 0.62, 1.32 + Math.sin(this.t * 1.6) * 0.06, m.z + Math.cos(a) * 0.62, m.yaw + 0.6, 0.55, 0.25, 0.7 + 0.3 * night()); }
}
// ---------------------------------------------------------------- the book drop, and what comes out of it
class Drop {
  constructor(me) {
    this.me = me; const g = this.g = me.fun.g, B = this.grp = new THREE.Group(); B.name = 'folk-drop'; B.position.set(DROP.x, g.surface ? g.surface.height(DROP.x, DROP.z) : 0, DROP.z); B.rotation.y = Math.PI / 2; g.scene.add(B); const s = new Sewn();
    s.add('gloss', NAVY, new THREE.BoxGeometry(0.86, 1.0, 0.62), 0, 0.58, 0); s.add('gloss', NAVY, new THREE.CylinderGeometry(0.31, 0.31, 0.86, 26, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 + Math.PI / 2), 0, 1.08, 0); s.add('cloth', '#2a2d33', new THREE.BoxGeometry(0.92, 0.08, 0.68), 0, 0.04, 0);
    s.add('shiny', '#c9ccd0', new THREE.BoxGeometry(0.66, 0.16, 0.03), 0, 0.97, 0.315); s.add('cloth', '#08090c', new THREE.BoxGeometry(0.56, 0.07, 0.012), 0, 0.97, 0.334); s.add('gloss', '#ff5f05', new THREE.BoxGeometry(0.87, 0.05, 0.63), 0, 0.15, 0); s.into(B);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), paintedMat(painted(512, 256, (c, w, h) => { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 88px ${UI_FONT}`; c.fillText('BOOKS', w / 2, 78, w - 40); c.font = `800 46px ${UI_FONT}`; c.fillText('all is forgiven', w / 2, 158, w - 60); c.fillStyle = '#ff5f05'; c.font = `700 32px ${UI_FONT}`; c.fillText('(there is a fine)', w / 2, 214); }))); p.position.set(0, 0.6, 0.317); p.receiveShadow = true; B.add(p);
    if (g.collision.addBox) g.collision.addBox(DROP.x, DROP.z, 0.7, 0.92, 0, 1.4); g.warmCompile && g.warmCompile(B).catch(() => {});
  }
  // the receipt: out of the slot, down, and across the lawn. text: rows
  receipt(rows) {
    this.clear(); const W = 0.4, L = 9.2, n = 150, px = 150, cv = document.createElement('canvas'); cv.width = 256; cv.height = 2048; const c = cv.getContext('2d'), k = cv.height / L; c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 256, cv.height); c.fillStyle = '#1d222b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    rows.forEach(([t, s], i) => { c.font = `${s > 24 ? 900 : 700} ${s}px "Courier New", monospace`; c.fillText(t, 128, 60 + i * (cv.height - 100) / rows.length, 240); }); c.strokeStyle = '#1d222b'; c.setLineDash([8, 8]); c.lineWidth = 3; for (let i = 1; i < rows.length; i += 3) { const y = 60 + (i - 0.5) * (cv.height - 100) / rows.length; c.beginPath(); c.moveTo(14, y); c.lineTo(242, y); c.stroke(); }
    const tex = this.tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    // its way, by length: over the lip, down in a curve, out along the ground in small waves
    const at = (s) => { const a = 0.22, b = 0.95; if (s < a) return [0.34 + s, 0.97 + Math.sin(s / a * Math.PI / 2) * 0.03]; if (s < a + b) { const u = (s - a) / b; return [0.56 + Math.sin(u * Math.PI / 2) * 0.22 + u * u * 0.12, 1.0 - (1 - Math.cos(u * Math.PI / 2)) * (1.0 - 0.13) * 1]; } const q = s - a - b; return [0.9 + q, 0.135 + Math.max(0, Math.sin(q * 2.1)) * 0.075 * Math.exp(-q * 0.05)]; };
    const pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const s = i / n * L, [x, y] = at(s); for (const e of [-1, 1]) { pos.push(-e * -W / 2, y, x); uv.push(e < 0 ? 0 : 1, 1 - s / L); } if (i < n) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); this.n = n; this.out = 0;
    this.strip = new THREE.Mesh(geo, fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }))); this.strip.receiveShadow = true; this.strip.frustumCulled = false; this.grp.add(this.strip); geo.setDrawRange(0, 0); this.left = 70;
  }
  unroll(k) { if (this.strip) this.strip.geometry.setDrawRange(0, Math.floor(clamp(k, 0, 1) * this.n) * 6); }
  update(dt, d) { if (this.strip && (this.left -= dt) < 0 && d > 30) this.clear(); }
  clear() { if (!this.strip) return; this.grp.remove(this.strip); this.strip.geometry.dispose(); this.strip.material.dispose(); this.tex.dispose(); this.strip = null; }
}

// ---------------------------------------------------------------- the request
const bar = (k) => `<div style="width:5.2em;height:.42em;margin:.18em auto;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden"><i style="display:block;height:100%;width:${Math.round(k * 100)}%;border-radius:9px;background:${k > 0.72 ? '#ff8a5c' : k > 0.4 ? '#ffd06a' : '#a9dcff'}"></i></div>`;
const def = (Q) => {
  const fun = Q.fun, g = Q.g, me = () => Q.npcs.ghost, H = fun.gameHud, foot = () => g.player.foot;
  // lighter with the book, and exactly as heavy as before without it
  const weigh = (st, k) => { const f = foot(); if (!f) return; const t = f.m.k; st.own = st.own || { g: t.g, gFall: t.gFall, gCut: t.gCut }; for (const x in st.own) t[x] = st.own[x] * k; };
  const free = (st) => { if (st.own && foot()) Object.assign(foot().m.k, st.own); st.own = null; };
  const D = {
    title: 'Slightly Overdue', where: 'the English Building', reward: 75, brief: 'Carry the floating book to the drop at the Main Library.', timed: true,
    intro: ['Please don\'t scream. I find it so loud.', 'I borrowed a book. It was due on the fourth of May, 1912. One thing led to another, and I became a ghost.', 'My hands go straight through it now. Would you? It likes to float away. Jump, and coming down will calm it.'],
    accept: 'The book drop is at the Main Library, by the corner. If they ask, you never saw me. Most people don\'t.',
    remind: ['It isn\'t heavy, dear. That is the whole trouble with it.'],
    done: ['Forgiven? After all these years of hiding from librarians?', 'I could go now, you know. There is a light and everything.', 'But I\'d miss the students. They\'re so tired, and so loud, and so kind.'],
    after: ['I got a new card! It expires never. We both laughed.', 'A young man walked through me and said sorry. Sweet boy.', 'I read over shoulders now. Turn the page a little slower, please.'],
    fail: 'The book floated home to its lady. She is not cross, only transparent. Talk to her to try again.',
    canStart: () => (fun.busy() ? 'You look busy, dear. It has waited since 1912.' : !me().book ? 'One moment. I am not all here yet.' : true),
    begin(st) {
      const n = me(), P = g.player.pos; if (!n.drop) n.drop = new Drop(n); n.homeT = undefined; st.phase = 'go'; st.away = 0; st.t = 0; st.b = new Book(n.x + Math.sin(n.yaw) * 1.1, n.z + Math.cos(n.yaw) * 1.1); st.b.y = 1.4; st.b.loose = 9; n.book.busy = true; H.open(st, [quitBtn(Q)]);
      st.off = bus.on('move', (e) => { if (!e.planet && st.phase === 'go' && (e.k === 'land' || e.k === 'stompland') && st.b.held) { const was = st.b.lift; st.b.land(e.k === 'stompland'); if (was > 0.35) { sound.page(fun.sfx); fun.fx.burst('spark', P.x, 1.3, P.z, 6, { speed: 1.6 }); } } });
    },
    tick(st, dt) {
      const P = g.player, n = me(), b = st.b, V = n.book, why = trouble(fun, b.x, b.z, 140); V.dt = dt; st.t += dt; st.away = why ? st.away + dt : 0; if (st.away > 40) { Q.fail(); return; }
      if (st.phase === 'go') {
        if (why === 'inside') { free(st); V.hide(); if (b.held) { b.held = false; b.y = BOOK.floatMin; b.loose = 0; b.slips++; } return; }
        const ev = b.step(dt, P.pos, P.riding || P.boarding || (g.gadgets && g.gadgets.air && g.gadgets.air.mode), DROP.x + 1.6, DROP.z);
        if (ev === 'slip') { fun.sfx.throw(); fun.ui.callout('It\'s off!', '#a9dcff'); free(st); fun.track(); st.v0 = 1; } if (ev === 'catch') { fun.sfx.pickup(); fun.ui.callout(b.catches === 1 ? '' : 'Got it!', '#ffd06a'); fun.fx.burst('star', b.x, b.y + 0.2, b.z, 10, { speed: 2.4 }); fun.track(); }
        if (b.held) {
          weigh(st, b.gravity); const k = sm(b.lift), ch = P.char, y = 1.24 + 0.92 * k, f = P.facing, fw = 0.36 - 0.16 * k, tr = b.lift > 0.7 ? Math.sin(st.t * 40) * 0.012 : 0, sx = Math.sin(f), sz = -Math.cos(f), wy = P.obj.position.y;
          V.show(P.pos.x + sx * fw + tr, wy + y, P.pos.z + sz * fw, Math.PI - f, 0.1 + 0.3 * k, k * 0.6, 0.5 + 0.4 * night() + k * 0.3); const up = ch.root.parent, w = st.w || (st.w = new THREE.Vector3());
          if (up) for (const a of ch.arms) { w.set(P.pos.x + sx * fw + Math.cos(f) * a.s * -0.1, wy + y - 0.06, P.pos.z + sz * fw + Math.sin(f) * a.s * -0.1); up.updateWorldMatrix(true, false); up.worldToLocal(w); reach(ch, a, w.x, w.y, w.z); }
          H.set(bar(b.lift), b.lift > 0.72 ? 'Jump! It\'s nearly off!' : b.lift > 0.4 ? 'Getting light. Jump to bring it down' : 'Carry it to the book drop', P.riding || P.boarding ? 'It hates wheels' : '', true);
          if (Math.hypot(P.pos.x - DROP.x, P.pos.z - DROP.z) < 2.7 && P.pos.y < 1.6 && n.drop) { st.phase = 'drop'; st.t = 0; st.from = V.grp.position.clone(); free(st); H.set('', '', ''); }
        } else { V.show(b.x, b.y + Math.sin(st.t * 2.2) * 0.07, b.z, st.t * 0.8, 0.8, 1, 0.9 + 0.4 * night()); if (Math.random() < dt * 7) fun.fx.emit('spark', b.x, b.y - 0.1, b.z, { speed: 0.5, size: 0.3 }); H.set('', st.b.catches ? 'Jump and catch the book' : 'Take the book', '', true); }
        return;
      }
      // in it goes, and the machine does its sums
      const t0 = st.pt || 0, t = st.pt = t0 + dt, x = (k) => t0 <= k && t > k, box = n.drop, now = new Date(), days = daysLate(now).toLocaleString('en-US'), sum = fine(now);
      if (t < 0.6) { const k = sm(t / 0.6), X = DROP.x + 0.36; V.show(st.from.x + (X - st.from.x) * k, st.from.y + (0.99 - st.from.y) * k + Math.sin(k * Math.PI) * 0.5, st.from.z + (DROP.z - st.from.z) * k, Math.PI / 2, 0, 0, 0.9); return; }
      if (x(0.6)) { V.hide(); fun.sfx.thunk(); fun.ui.callout('Clunk', '#f4ead8'); g.player.speed = 0;
        box.receipt([['MAIN LIBRARY', 34], ['1 BOOK, SLIGHTLY OVERDUE', 17], ['due 4 May 1912', 22], [days + ' DAYS LATE', 25], ['at 2 cents a day', 20], ['FINE  ' + sum, 34], ['LESS', 24], ['returned in person', 20], ['(not her own person)', 18], ['said sorry nicely', 20], ['lost her hat, 1931', 20], ['TO PAY  $0.00', 36], ['FORGIVEN', 42], ['please borrow', 22], ['another one', 22]]); fun.sfx.noise(0, 0.5, 200, 300, 0.05, 'lowpass'); }
      const u = clamp((t - 1.5) / 3.1, 0, 1); box.unroll(u); if (t > 1.5 && u < 1 && Math.floor(t * 15) !== Math.floor(t0 * 15)) fun.sfx.tone(2200 + Math.random() * 500, 0, 0.02, 'square', 0.014, 0.001);
      if (t > 1.5) { const c = daysLate(now) * 2 * u; H.set(t < 5 ? '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(Math.floor(c % 100)).padStart(2, '0') : '$0.00', t < 5 ? `${days} days late` : 'Forgiven', '', true); }
      if (x(5)) { fun.sfx.secret(); fun.fx.burst('star', DROP.x + 0.6, 1.4, DROP.z, 26, { speed: 4 }); G.uGone.value = 1; n.place(DROP.x + 1.5, DROP.z + (g.player.pos.z > DROP.z ? -1.9 : 1.9)); n.fade = true; n.yaw0 = n.yaw = Math.atan2(g.player.pos.x - n.x, g.player.pos.z - n.z); }
      if (t > 5) G.uGone.value = clamp(1 - (t - 5.2) / 1.1, 0, 1); if (t > 6.6 && !st.fin && !why) { st.fin = true; Q.complete(n.dist > 14); }
    },
    objective: (st) => (st.b && !st.b.held && st.phase === 'go' ? { label: 'Catch the floating book', x: st.b.x, z: st.b.z } : { label: 'Carry the book to the Main Library\'s book drop', x: DROP.x + 1.6, z: DROP.z }),
    cleanup(st) { if (st.off) st.off(); free(st); H.close(st); const n = me(); if (n.book) { n.book.busy = false; n.book.hide(); } n.fade = false; if (st.fin) n.homeT = 26; else { G.uGone.value = 0; n.goHome(); if (n.drop) n.drop.clear(); } },
  };
  return D;
};
export default {
  id: 'ghost',
  cast: { name: 'Miss Quietly', role: 'Library member since 1908', place: 'the English Building', ...HOME, voice: 3, markUp: 0.12, thin: true, seed: 0.35, look: look(0, 0, 0, 0, 2, 1, false, { av: 'f17', body: 0, face: 0 }), dress, after, live, make: (fun, d) => new Folk(fun, d) },
  def,
};
