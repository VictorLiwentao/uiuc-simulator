// Secrets and small delights. Eight hidden discoveries (each with its own moment), plus things that just happen:
// acorns dropping from the Quad's trees, a rare golden acorn, a squirrel that steals your pecan, the Boneyard duck.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { ACORN } from './ui.js';
import { bus } from '../bus.js';

export const SECRETS = [
  { id: 'tower', name: 'Bell Tower Summit', hint: 'The chimes have the best seat on the Quad. Land beside them.', text: 'You parked your hoverboard on top of the Altgeld chime tower. The pigeons are furious.' },
  { id: 'midnight', name: 'The Midnight Flame', hint: 'The flame burns brightest as one day turns into the next.', text: 'At midnight, under the Eternal Flame, campus feels like it\'s holding its breath. Then the sky sparkles.' },
  { id: 'duck', name: 'The Boneyard Duck', hint: 'Something small and yellow floats where the engineers cross the creek.', text: 'A rubber duck, bobbing in the Boneyard Creek. Someone wrote "CS 225" on it. It has seen things.' },
  { id: 'pinto', name: 'Pinto\'s Gift', hint: 'Some friendships take ten pecans.', text: 'Pinto Bean drops something at your feet: a tiny painted hoverboard deck. The Pinto Bean deck is in the Shop.' },
  { id: 'cloud', name: 'Cloud Nine', hint: 'How high can a hoverboard go?', text: 'The ceiling of the sky. The whole campus is a map below you, and the Morrow Plots look like a postage stamp.' },
  { id: 'byear', name: 'Played by Ear', hint: 'Play the tower\'s own tune on the free chimes, by hand.', text: 'B, A, G, D. The Westminster Quarters, played from memory. The chimes approve.' },
  { id: 'touchdown', name: 'Touchdown!', hint: 'The full hundred yards in Memorial Stadium, on foot, in under fifteen seconds.', text: 'Goal line to goal line in Memorial Stadium. Sixty thousand imaginary fans lose their minds.' },
  { id: 'dome', name: 'Dome Sweet Dome', hint: 'The biggest roof on campus looks like a spaceship. Land on it.', text: 'You landed on the State Farm Center dome. Somewhere below, a basketball bounces in awe.' },
  { id: 'tunnels', name: 'Under the Quad', hint: 'Steam drifts up through the trees on the west side of the Quad. Something down there is hot.', text: 'A steel hatch, a ladder and miles of hot, humming dark. Steam tunnels have heated campus since the 1930s, and they are strictly off-limits. You were never here.' },
  { id: 'wumpus', name: 'Something in the Dark', hint: 'Something rustles in the steam tunnels. Find where it sleeps.', text: "Shredded Daily Illinis, a heap of acorn shells and claw marks on the old brick. Whatever lives down here squeezed out through a gap you can't follow. You smell a Wumpus." },
];
const BOX = { tower: [-90.7, -240.9], sfc: [-751, 1222], flame: [-46, 30.9], duck: [-112, -428.5], field: [-745.5, 897.5] };
const WEST = [9, 8, 7, 4]; // B5 A5 G5 D5 on the bells

export class Secrets {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    this.s = fun.s.secrets;
    this.holdT = {}; this.seq = [];
    // the Boneyard duck
    const duck = this.duck = new THREE.Group(); duck.name = 'fun-duck';
    const y = fogify(new THREE.MeshStandardMaterial({ color: '#ffd23a', roughness: 0.35 })), o = fogify(new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.4 }));
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), y); body.scale.set(1, 0.75, 1.25); duck.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), y); head.position.set(0, 0.14, 0.12); duck.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 8), o); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.13, 0.24); duck.add(beak);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), new THREE.MeshBasicMaterial({ color: '#111' })); e.position.set(s * 0.05, 0.17, 0.2); duck.add(e); }
    duck.position.set(BOX.duck[0], 0.08, BOX.duck[1]); duck.scale.setScalar(1.6);
    duck.traverse(m => { if (m.isMesh) m.castShadow = true; });
    g.scene.add(duck);
    // golden acorn + falling acorns share one little mesh
    this.acornGeo = acornGeo();
    this.golden = new THREE.Mesh(this.acornGeo, new THREE.MeshStandardMaterial({ color: '#ffcf5a', metalness: 0.9, roughness: 0.2, emissive: '#5a3a00' }));
    this.golden.scale.setScalar(3.2); this.golden.visible = false; g.scene.add(this.golden);
    this.drops = []; this.dropMat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    this.goldT = 120 + Math.random() * 120; this.dropT = 25; this.td = null;
    // played by ear: listen to the free chimes (keys and taps)
    const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyY'];
    addEventListener('keydown', (e) => { if (g.activities.chimeUI && !e.repeat) { const i = KEYS.indexOf(e.code); if (i >= 0) this.bell(i); } });
    document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('#chimes [data-i]'); if (b) this.bell(+b.dataset.i); }, true);
    // squirrels: Pinto Bean's ten pecans, and the occasional thief
    fun.on('feed', ({ sq }) => {
      if (sq.pinto) { fun.s.pinto = (fun.s.pinto || 0) + 1; fun.save(); if (fun.s.pinto >= 10) this.found('pinto', () => fun.shop.unlock('pinto')); else if (fun.s.pinto > 1) g.hud.toast('Pinto Bean', `${fun.s.pinto} pecans shared. She's starting to trust you${fun.s.pinto >= 7 ? ' completely' : ''}.`, 3000); }
      else if (Math.random() < 0.14) this.thief(sq);
    });
  }
  count() { return SECRETS.filter(s => this.s[s.id]).length; }
  found(id, after) {
    if (this.s[id]) return;
    const fun = this.fun, def = SECRETS.find(s => s.id === id);
    this.s[id] = true; fun.save();
    bus.emit('secret', { id, n: this.count(), total: SECRETS.length });
    fun.ui.showSplash(`Secret found · ${this.count()} of ${SECRETS.length}`, def.name, def.text, '<span style="font-size:46px;color:#ffd28a">✦</span>');
    fun.sfx.secret();
    const P = this.g.player.pos; fun.fx.burst('star', P.x, P.y + 1.5, P.z, 40, { speed: 4 });
    setTimeout(() => fun.award(200, 'Secret: ' + def.name), 1500);
    if (after) after();
    if (this.count() === SECRETS.length) setTimeout(() => { this.g.hud.toast('Every secret', 'You found them all. You might know this campus better than the squirrels.', 7000); fun.award(500, 'All secrets'); }, 5000);
  }
  bell(i) {
    this.seq.push(i); if (this.seq.length > 4) this.seq.shift();
    if (this.seq.length === 4 && this.seq.every((v, k) => v === WEST[k])) this.found('byear');
  }
  // a nearby squirrel wants that pecan: a chase across the lawn (uses the squirrels' own chase behaviour)
  thief(sq) {
    const S = this.g.activities.squirrels; if (!S || !S.list || !S.startChase) return;
    setTimeout(() => {
      try {
        let best = null, bd = 12;
        for (const s of S.list) { if (s === sq || s.hidden || !s.active || s.surf !== 'ground' || s.mode !== 'forage' || s.follow || s.lead) continue; const d = Math.hypot(s.x - sq.x, s.z - sq.z); if (d < bd) { bd = d; best = s; } }
        if (!best || sq.surf !== 'ground' || sq.follow || sq.lead) return;
        S.startChase(sq, best);
        this.g.hud.toast('Pecan thief!', `${best.name} the ${best.type && best.type.label ? best.type.label : 'squirrel'} wants ${sq.name}'s pecan. A chase is on!`, 4200);
        this.fun.sfx.tone(1800, 0, 0.12, 'sine', 0.05, 0.005, null, 2600);
      } catch { /* the squirrels changed: skip the gag */ }
    }, 1400);
  }
  prompt(P) {
    if (!this.s.duck && Math.hypot(P.x - BOX.duck[0], P.z - BOX.duck[1]) < 4) return { d: 1, label: 'A rubber duck?', onInteract: () => { this.found('duck'); this.fun.sfx.tone(700, 0, 0.18, 'square', 0.05, 0.01, null, 520); this.duckSq = 1.5; } };
    return null;
  }
  hold(id, ok, dt, need = 1) { this.holdT[id] = ok ? (this.holdT[id] || 0) + dt : 0; return this.holdT[id] >= need; }
  update(dt) {
    const g = this.g, fun = this.fun, P = g.player, p = P.pos, t = fun.t;
    // the duck bobs (and squeaks when found)
    this.duck.position.y = 0.06 + Math.sin(t * 1.7) * 0.025; this.duck.rotation.y = Math.sin(t * 0.4) * 0.6; this.duck.rotation.z = Math.sin(t * 1.3) * 0.08;
    if (this.duckSq > 0) { this.duckSq -= dt; this.duck.scale.set(1.6, 1.6 * (1 - Math.sin(this.duckSq * 12) * 0.15), 1.6); }
    if (g.state !== 'play') return;
    // tower top: hovering low over the pyramid roof
    if (!this.s.tower && this.hold('tower', P.boarding && p.y > 33 && p.y < 44 && Math.hypot(p.x - BOX.tower[0], p.z - BOX.tower[1]) < 5.5, dt, 0.8)) this.found('tower'); // the roof peaks at 38.6 m
    if (!this.s.dome && this.hold('dome', P.boarding && p.y > 25 && Math.hypot(p.x - BOX.sfc[0], p.z - BOX.sfc[1]) < 45 && p.y - (P.surfY || 0) < 3, dt, 1)) this.found('dome');
    if (!this.s.cloud && P.boarding && p.y > 148) this.found('cloud');
    // midnight at the flame
    const h = g.env.hour;
    if (!this.s.midnight && (h > 23.75 || h < 0.25) && Math.hypot(p.x - BOX.flame[0], p.z - BOX.flame[1]) < 5) this.found('midnight', () => this.fireworks(BOX.flame[0], BOX.flame[1]));
    // touchdown: goal line to goal line in Memorial Stadium, on foot
    this.touchdown(dt);
    // falling acorns under the Quad's trees, a rare golden one anywhere
    this.acorns(dt);
  }
  touchdown(dt) {
    const P = this.g.player, p = P.pos, [cx, cz] = BOX.field, fun = this.fun;
    const onField = Math.abs(p.x - cx) < 34 && Math.abs(p.z - cz) < 60 && !P.boarding && !P.riding && p.y < 1;
    const gl = [cz - 45.7, cz + 45.7];
    if (!onField) { this.td = null; return; }
    const side = p.z < gl[0] ? 0 : p.z > gl[1] ? 1 : -1;
    if (!this.td) { this.td = { from: side, t: 0, run: false }; return; }
    const T = this.td;
    if (!T.run) { if (T.from >= 0 && side === -1) { T.run = true; T.t = 0; T.dir = T.from; fun.ui.callout('Go! Go! Go!', '#ffd28a'); } else T.from = side; return; }
    T.t += dt;
    if (side === 1 - T.dir) {
      if (T.t < 15) { if (!this.s.touchdown) this.found('touchdown'); else fun.ui.countdown('TOUCHDOWN!', true); fun.sfx.crowd(3.2); this.fireworks(p.x, p.z, 4); }
      else fun.ui.callout(`${T.t.toFixed(1)} s. Faster!`, '#9fd8ff');
      this.td = { from: side, t: 0, run: false };
    } else if (side === T.dir || T.t > 30) this.td = { from: side, t: 0, run: false };
  }
  fireworks(x, z, n = 6) {
    const fun = this.fun, cols = [['#ff5f05', '#ffcf5a'], ['#7dd6ff', '#ffffff'], ['#ff7aa8', '#ffe2a0'], ['#9dff4a', '#ffffff']];
    for (let i = 0; i < n; i++) setTimeout(() => {
      const bx = x + (Math.random() - 0.5) * 40, by = 30 + Math.random() * 25, bz = z + (Math.random() - 0.5) * 40;
      fun.fx.burst('spark', bx, by, bz, 60, { speed: 14, up: 0, spread: 3.2, life: 1.6, size: 0.9, grav: 2, drag: 1.4, colors: cols[i % cols.length] });
      fun.sfx.noise(0, 0.6, 400, 120, 0.25, 'lowpass'); fun.sfx.noise(0.05, 1.2, 4000, 2000, 0.04, 'highpass');
    }, i * 420);
  }
  acorns(dt) {
    const g = this.g, P = g.player, p = P.pos, fun = this.fun;
    // the golden acorn: every few minutes, somewhere ahead of you on open ground
    this.goldT -= dt;
    if (this.goldT <= 0 && !this.golden.visible && !fun.busy() && !P.boarding) {
      this.goldT = 240 + Math.random() * 200;
      for (let k = 0; k < 12; k++) {
        const a = P.facing + (Math.random() - 0.5) * 1.6, r = 18 + Math.random() * 22, x = p.x + Math.sin(a) * r, z = p.z - Math.cos(a) * r;
        if (!g.collision.inside(x, z, 0.5) && !g.collision.inside(x + 1, z, 0.5) && !g.collision.inside(x, z + 1, 0.5)) { this.golden.position.set(x, 0.9, z); this.golden.visible = true; this.goldLife = 60; fun.sfx.sparkle(); g.hud.toast('Something glints', 'A golden acorn, just up ahead!', 3000); break; }
      }
    }
    if (this.golden.visible) {
      const G = this.golden; this.goldLife -= dt; G.rotation.y += dt * 2.4; G.position.y = 0.9 + Math.sin(fun.t * 3) * 0.12;
      if (Math.random() < dt * 8) fun.fx.emit('spark', G.position.x + (Math.random() - 0.5), G.position.y + Math.random(), G.position.z + (Math.random() - 0.5), { speed: 0.6, up: 1.4 });
      if (Math.hypot(p.x - G.position.x, p.z - G.position.z) < 1.4 && p.y < 3) { G.visible = false; fun.fx.burst('star', G.position.x, 1, G.position.z, 30, { speed: 4 }); fun.ui.showSplash('You got', 'A golden acorn', 'Shiny. Possibly edible. Definitely valuable.', ACORN); fun.sfx.itemGet(); setTimeout(() => fun.award(50, 'Golden acorn'), 500); fun.bump('golden'); }
      else if (this.goldLife <= 0) G.visible = false;
    }
    // ordinary acorns plink down from big trees now and then while you walk on grass
    this.dropT -= dt;
    if (this.dropT <= 0) {
      this.dropT = 35 + Math.random() * 50;
      if (!P.boarding && !P.riding && g.surface && g.surface.kind(p.x, p.z) === 'grass') {
        let tree = null; g.trees.forEachNear(p.x, p.z, 9, (tx, tz, th) => { if (!tree && th > 8 && Math.hypot(tx - p.x, tz - p.z) > 2) tree = [tx, tz, th]; });
        if (tree) {
          const m = new THREE.Mesh(this.acornGeo, this.dropMat); m.scale.setScalar(1.6);
          const x = tree[0] + (p.x - tree[0]) * 0.6, z = tree[1] + (p.z - tree[1]) * 0.6;
          m.position.set(x, tree[2] * 0.6, z); g.scene.add(m);
          this.drops.push({ m, vy: 0, life: 25, landed: false });
        }
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i], m = d.m; d.life -= dt;
      if (!d.landed) { d.vy -= 9.8 * dt; m.position.y += d.vy * dt; m.rotation.x += dt * 8; if (m.position.y <= 0.08) { m.position.y = 0.08; d.landed = true; fun.sfx.tok(); m.rotation.set(Math.PI / 2, 0, Math.random() * 6); } }
      const near = Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.1;
      if ((d.landed && near) || d.life <= 0) {
        if (near) { fun.sfx.pickup(); fun.award(5, 'Acorn', { quiet: true, noFx: true }); fun.bump('acorns'); }
        g.scene.remove(m); this.drops.splice(i, 1);
      }
    }
  }
}

export function acornGeo(fine = 1) {   // (fine: how many times rounder, for a giant one)
  const parts = [], col = (geo, c) => { const C = new THREE.Color(c), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
  parts.push(col(new THREE.SphereGeometry(0.06, 12 * fine, 10 * fine).scale(1, 1.25, 1).translate(0, 0.0, 0), '#c98a3c'));
  parts.push(col(new THREE.SphereGeometry(0.066, 12 * fine, 8 * fine, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(0, 0.03, 0), '#6b4423'));
  parts.push(col(new THREE.CylinderGeometry(0.008, 0.01, 0.04, 6 * fine).translate(0, 0.1, 0), '#5a3a1c'));
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); cl.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  return out;
}
