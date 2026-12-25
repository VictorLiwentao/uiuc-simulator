// Break the Ice: old 31 himself. One welded shape for each part play.js can break off him, arms that stretch from his shoulders to
// his hands, and a face that follows where you point: bored in the first period, cross in the second, furious in the third.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { iceMat, dye, weld, UNDER } from './ice.js';
import { BODY, ORDER } from './play.js';

const ICE = '#a9dcff', ORG = '#ff5f05', NAVY = '#17346b', WHITE = '#f3f8ff', DARK = '#182338', PI = Math.PI;
const box = (w, h, d, r, x = 0, y = 0, z = 0) => new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y, z), ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 24, 16).scale(sx, sy, sz).translate(x, y, z), rod = (r, l) => new THREE.CylinderGeometry(r, r, l, 14);
export const TINT = ['#a8dcff', '#9fb6ff', '#e0a2ff'], GLOW = [0.12, 0.2, 0.34];   // (bigger, angrier: bluer, then violet)
const SHAPE = {
  // a leg pad: rolls across it, an orange stripe, a skate under it
  pad: (s) => [dye(box(0.94, 1.78, 0.46, 0.2, 0, 0.06, 0), ICE), ...[0.62, 0.3, -0.02, -0.34].map(y => dye(box(0.86, 0.24, 0.24, 0.11, 0, y, 0.24), ICE)), dye(box(0.98, 0.15, 0.52, 0.06, 0, 0.8, 0.02), ORG, 0), dye(box(0.98, 0.15, 0.52, 0.06, 0, -0.56, 0.02), ORG, 0), dye(box(0.2, 1.5, 0.12, 0.05, s * 0.4, 0.06, 0.24), NAVY, 0), dye(box(0.72, 0.2, 0.74, 0.08, 0, -0.84, 0.1), DARK, 0)],
  chest: () => [dye(ball(0.92, 0, 0, 0, 1, 0.82, 0.62), ICE), dye(box(1.5, 0.95, 0.9, 0.36, 0, -0.18, 0.02), ICE), dye(ball(0.42, -0.84, 0.34, 0, 1, 0.95, 0.95), ICE), dye(ball(0.42, 0.84, 0.34, 0, 1, 0.95, 0.95), ICE), dye(box(1.62, 0.17, 0.98, 0.07, 0, -0.5, 0.02), ORG, 0), dye(box(1.58, 0.1, 0.97, 0.05, 0, -0.68, 0.02), NAVY, 0), dye(box(0.9, 0.2, 0.7, 0.1, 0, 0.66, 0.02), ORG, 0)],
  hips: () => [dye(box(1.5, 0.62, 0.8, 0.26, 0, 0, 0), NAVY, 0)],
  // the blocker, square, on the hand with the stick
  hand0: () => [dye(box(0.88, 1.08, 0.24, 0.1, 0, 0, 0.12), ICE), dye(box(0.94, 0.16, 0.28, 0.06, 0, 0.42, 0.12), ORG, 0), dye(box(0.94, 0.16, 0.28, 0.06, 0, -0.42, 0.12), ORG, 0), dye(ball(0.25, 0, 0, -0.08), NAVY, 0)],
  // the glove, a big round mitt with a web
  hand1: () => [dye(ball(0.52, 0, 0, 0, 1, 1, 0.45), ICE), dye(new THREE.TorusGeometry(0.42, 0.13, 12, 26).translate(0, 0, 0.12), ORG, 0), dye(ball(0.24, -0.34, -0.36, 0.05), ICE), dye(box(0.3, 0.3, 0.12, 0.05, 0.2, 0.42, 0.06), NAVY, 0)],
  // the mask: a shell with a window for the face, and a cage over it
  mask: () => { const G = [], shell = (a, b, c, d) => new THREE.SphereGeometry(0.61, 30, 18, a, b, c, d).scale(1, 1.02, 1), W = 0.98; G.push(dye(shell(PI / 2 + W, 2 * PI - 2 * W, 0, PI), ICE), dye(shell(0, 2 * PI, 0, PI * 0.29), ORG, 0), dye(shell(0, 2 * PI, PI * 0.72, PI * 0.28), ICE)); for (const x of [-0.27, 0, 0.27]) G.push(dye(new THREE.TorusGeometry(Math.sqrt(0.4 - x * x), 0.026, 8, 18, PI * 0.5).rotateZ(-PI / 4).rotateY(-PI / 2).translate(x, 0, 0), DARK, 0)); for (const y of [-0.2, 0.1]) G.push(dye(new THREE.TorusGeometry(Math.sqrt(0.4 - y * y), 0.026, 8, 22, PI * 0.66).rotateZ(PI * 0.17).rotateX(PI / 2).translate(0, y, 0), DARK, 0)); G.push(dye(box(0.13, 0.5, 0.1, 0.04, 0, 0.42, 0.45).rotateX(-0.28), NAVY, 0)); return G; },
  // under it: a round head, ears, a tuft of icicles
  head: () => [dye(ball(0.5, 0, 0, 0, 1, 1.02, 0.95), ICE), dye(ball(0.13, -0.5, -0.02, 0), ICE), dye(ball(0.13, 0.5, -0.02, 0), ICE), ...[[-0.17, 0.3, 0.5], [0.02, 0, 0.66], [0.2, -0.35, 0.46]].map(([x, r, h]) => dye(new THREE.ConeGeometry(0.1, h, 7).translate(0, h / 2, 0).rotateZ(r).translate(x, 0.44, 0), WHITE)), dye(new THREE.ConeGeometry(0.1, 0.4, 10).rotateX(PI / 2).translate(0, -0.06, 0.6), ORG, 0)],
  stick: () => [dye(box(0.09, 1.7, 0.06, 0.025, 0, 0.5, 0), '#e9b368', 0), dye(box(0.22, 1.2, 0.07, 0.03, 0, -0.9, 0), WHITE, 0), dye(box(0.95, 0.24, 0.08, 0.035, 0.4, -1.5, 0), NAVY, 0), dye(box(0.24, 0.16, 0.085, 0.03, 0, -0.5, 0), ORG, 0)],
  arm: () => [dye(new THREE.CylinderGeometry(0.24, 0.29, 1, 16).translate(0, 0.5, 0), ICE), dye(new THREE.CylinderGeometry(0.262, 0.275, 0.16, 16).translate(0, 0.62, 0), ORG, 0)],
};
// the number on his back is on his front as well: 31, orange with a navy edge
function number() { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.font = '900 168px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 26; x.lineJoin = 'round'; x.strokeStyle = '#13294b'; x.strokeText('31', 128, 100); x.fillStyle = '#ff6a10'; x.fillText('31', 128, 100); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const flat = (color) => new THREE.MeshBasicMaterial({ color }), ease = (k, dt) => 1 - Math.exp(-k * dt), UP = new THREE.Vector3(0, 1, 0);

export class Old31 {
  constructor() {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.part = {}; this.under = new THREE.Group(); this.twins = []; this.v = new THREE.Vector3(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.look = [0, 0]; this.sq = 0; this.mouth = 0;
    const mk = (name, geo, on = this.body, mirror = true) => { const m = new THREE.Mesh(geo, iceMat()); m.name = 'old-31'; m.castShadow = true; on.add(m); this.part[name] = m; if (mirror) { const t = new THREE.Mesh(geo, m.material.under); t.matrixAutoUpdate = false; t.frustumCulled = false; t.renderOrder = UNDER; t.name = 'old-31'; this.under.add(t); this.twins.push([m, t]); } return m; };
    mk('pad0', weld(SHAPE.pad(1))); mk('pad1', weld(SHAPE.pad(-1))); mk('chest', weld(SHAPE.chest())); mk('hips', weld(SHAPE.hips())); mk('hand0', weld(SHAPE.hand0())); mk('hand1', weld(SHAPE.hand1())); const arm = weld(SHAPE.arm()); mk('arm0', arm); mk('arm1', arm); mk('stick', weld(SHAPE.stick()), this.part.hand0, false); this.part.stick.position.set(0.02, -0.15, 0.32); this.part.stick.rotation.z = -0.32;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.84), new THREE.MeshBasicMaterial({ map: number(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); { const p = n.geometry.attributes.position; void p; } n.position.set(0, 0.02, 0.6); n.name = 'old-31'; this.part.chest.add(n); this.num = n;
    // the head turns, with the mask on it or without
    const H = this.head = new THREE.Group(); this.body.add(H); mk('head', weld(SHAPE.head()), H); mk('mask', weld(SHAPE.mask()), H); const F = this.face = new THREE.Group(); H.add(F); const eye = new THREE.SphereGeometry(0.19, 18, 14).scale(1, 1.15, 0.6), pup = new THREE.SphereGeometry(0.088, 14, 10).scale(1, 1.1, 0.5), white = this.white = flat('#ffffff'), dark = flat('#0b1322'), browM = this.browM = flat('#13294b'); this.eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 0.2, 0.12, 0.4); const w = new THREE.Mesh(eye, white), p = new THREE.Mesh(pup, dark), b = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.1, 0.12, 2, 0.04), browM), l = new THREE.Mesh(new THREE.SphereGeometry(0.203, 18, 8, 0, PI * 2, 0, PI / 2).scale(1, 1.12, 0.66), this.part.head.material); l.geometry = dye(l.geometry, ICE); b.position.set(0, 0.2, 0.08); e.add(w, p, b, l); F.add(e); return { e, w, p, b, l, s }; });
    this.lips = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12).scale(1, 0.55, 0.3), dark); this.lips.position.set(0, -0.28, 0.42); F.add(this.lips); F.traverse(o => { o.name = 'old-31'; });
  }
  // a new period: frozen together again
  form(i) { this.i = i; for (const k in this.part) { const m = this.part[k].material; m.own.uTint.value.set(TINT[i]).multiply(this._w || (this._w = new THREE.Color('#ffffff'))); m.own.uGlow.value = GLOW[i]; m.own.uHot.value.setRGB(i === 2 ? 1.6 : 0, i === 2 ? 0.35 : 0, 0); } this.white.color.set(i === 2 ? '#ffd23a' : '#ffffff'); this.grow = 0; }
  update(dt, play, t, Z0, intro) {
    const g = play.g, R = this.root; if (!g) { R.visible = this.under.visible = false; return; } R.visible = true; const A = g.parts, s = g.s, P = this.part, body = this.body, end = play.phase === 'break' || play.phase === 'end', mood = this.i; this.grow = Math.min(1, (this.grow ?? 1) + dt * 1.6);
    if (g.hurt > 0 || ORDER.some(k => A[k].hurt > 0.2)) this.sq = 1; this.sq *= Math.exp(-9 * dt); const pop = this.grow < 1 ? 1 - Math.pow(1 - this.grow, 3) * Math.cos(this.grow * 8) : 1, dance = end && g.alive ? Math.abs(Math.sin(t * 6)) * 0.3 : 0;
    body.position.set(g.x, 0, Z0 - BODY); body.scale.set(s * (1 + this.sq * 0.05), s * Math.max(0.01, pop) * (1 - this.sq * 0.06), s); body.rotation.z = end && g.alive ? Math.sin(t * 6) * 0.13 : -g.v * 0.035; const y0 = (g.y + dance) / s, br = Math.sin(t * 2.2) * 0.025;
    const place = (k, x, y, z) => { const p = A[k], m = P[k]; m.visible = !p.gone; if (p.gone) return; m.position.set(x, y, z); m.material.own.uDmg.value = 1 - p.hp / p.full; m.material.own.uFlash.value = p.hurt > 0.13 ? 0.85 : 0; };
    for (const k of ['pad0', 'pad1']) { const p = A[k]; place(k, p.x / s, p.y / s + dance / s * 0.5, 0.3); P[k].rotation.z = -(p.x - p.bx) / s * 0.3; } const legs = !A.pad0.gone || !A.pad1.gone;
    place('chest', 0, A.chest.y / s + y0 + br, 0); P.hips.visible = P.chest.visible; P.hips.position.set(0, 1.62 + y0, 0); P.hips.material.own.uFlash.value = 0; void legs;
    for (const i of [0, 1]) { const k = 'hand' + i, p = A[k], side = i ? 1 : -1; place(k, p.x / s, p.y / s + y0 + (end ? Math.sin(t * 12 + i * 3) * 0.12 : 0), 0.55); const arm = P['arm' + i]; arm.visible = !p.gone && P.chest.visible; if (arm.visible) { const a = this.a.set(side * 0.86, 2.62 + y0 + br, 0.05), b = this.v.copy(P[k].position); b.z -= 0.15; const l = a.distanceTo(b); arm.position.copy(a); arm.scale.set(1, l, 1); arm.quaternion.setFromUnitVectors(UP, this.b.copy(b).sub(a).normalize()); arm.material.own.uDmg.value = P[k].material.own.uDmg.value; } }
    if (!A.hand1.gone) P.hand1.rotation.set(0, 0, -A.hand1.x / s * 0.25 + 0.4); if (!A.hand0.gone) { P.hand0.rotation.set(0, 0, -(A.hand0.x / s + 1.55) * 0.3 + (g.wind > 0 && g.arm === 'hand0' ? 0.9 : 0)); }
    // the head: on his shoulders, or by itself on the ice
    const H = this.head, h = g.head, dizzy = g.dizzy > 0; if (g.alive || !h) { H.visible = true; H.position.set(0, 3.5 + y0 + br * 1.6, 0.08); H.scale.setScalar(1.24); H.rotation.set(0, 0, dizzy ? Math.sin(t * 7) * 0.3 : 0); } else { H.visible = h.on || h.t < 0.35; H.scale.setScalar(1.3); const f = h.on ? 0 : h.t / 0.35; H.position.set((h.x - g.x) / s, (h.y + f * 0.5) / s, f * -2.2); H.rotation.set(f * -6, 0, h.on ? Math.sin(t * 5) * 0.22 : 0); body.rotation.z = 0; body.scale.setScalar(s); }
    const m = A.mask; P.mask.visible = !m.gone; P.mask.material.own.uDmg.value = 1 - Math.max(0, m.hp) / m.full; P.mask.material.own.uFlash.value = m.hurt > 0.13 ? 0.85 : 0; P.head.material.own.uFlash.value = 0;
    // the face: it watches your aim
    const tx = Math.max(-1, Math.min(1, (play.ax - g.x) / 3.2)), ty = Math.max(-1, Math.min(1, (play.ay - 2.6) / 2.4)), L = this.look; L[0] += (tx - L[0]) * ease(9, dt); L[1] += (ty - L[1]) * ease(9, dt); if (g.alive && !dizzy) { H.rotation.y = L[0] * 0.5; H.rotation.x = -L[1] * 0.22; } const wide = g.hurt > 0 || !g.alive, sad = g.sad !== undefined && play.t - g.sad < 0.9;
    for (const e of this.eyes) { const a = t * 11 * e.s; e.p.position.set(dizzy ? Math.cos(a) * 0.07 : L[0] * 0.07, dizzy ? Math.sin(a) * 0.08 : L[1] * 0.07, 0.085); const lid = dizzy ? 0.5 : wide || sad || intro === false ? 0 : mood === 0 ? 0.55 + Math.sin(t * 0.9) * 0.12 : mood === 1 ? 0.25 : 0.1; e.l.visible = lid > 0.02; e.l.rotation.x = -1.35 + lid * 1.5; e.b.rotation.z = (sad || (!g.alive && play.phase === 'play') ? 0.45 : [0.02, -0.42, -0.62][mood]) * -e.s * -1; e.b.position.y = (wide ? 0.3 : mood ? 0.17 : 0.23) + (sad ? 0.06 : 0); }
    const open = wide || sad ? 1 : g.wind > 0 ? 0.9 : end && g.alive ? 0.7 + 0.3 * Math.sin(t * 12) : mood === 2 ? 0.6 : 0.2; this.mouth += (open - this.mouth) * ease(14, dt); this.lips.scale.set(1 + (1 - this.mouth) * 0.25, 0.3 + this.mouth * 1.25, 1);
    this.mirror();
  }
  // the same shapes upside down under the rink
  mirror() { this.root.updateMatrixWorld(true); this.under.visible = true; for (const [m, t] of this.twins) { let v = true; for (let o = m; o && o !== this.root; o = o.parent) if (!o.visible) v = false; t.visible = v; if (v) { t.matrixWorld.copy(m.matrixWorld); t.matrixWorldAutoUpdate = false; } } }
}
