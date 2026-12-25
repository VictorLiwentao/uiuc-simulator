// What every real game inside a building shares: it takes the player's hands and the camera while it runs and gives them back.
// Look (mouse, or a finger on the right half) aims, the stick or W A S D moves, and one button does it: F, or Throw on a phone.
//   const M = new PlayMode(); M.open(g, it, { off: DX, leave: () => ..., again: () => ... });
//   every frame: M.read(dt) -> M.x M.y (stick) M.lx M.ly (look, radians) M.held M.tap M.up;  M.stand(...); M.shot(...); M.hud(...)
// Points are the interior's own (its build frame plus `off` in x).
import * as THREE from 'three';
import { ACORN } from '../fun/ui.js';

const v = new THREE.Vector3(), w = new THREE.Vector3();
export class PlayMode {
  constructor() { this.on = false; this.o = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 55 }; this.x = this.y = this.lx = this.ly = 0; this.held = this.tap = this.up = false; }
  open(g, it, { off = 0, leave, again, act = 'Throw' }) {
    if (g.fun.room && g.fun.room !== this) g.fun.room.close();
    this.g = g; this.it = it; this.off = off; this.on = true; this.cut = true; this.armed = false; this.held = this.tap = this.up = false; this.leave = leave; g.fun.room = this; this.shake = 0;
    const b = g.input.touchRoot && g.input.touchRoot.querySelector('[data-role="throw"]'); if (b) { this.btn = b; this.was = b.textContent; b.textContent = act; }
    const B = []; if (again) B.push({ id: 'retry', label: 'Restart', key: 'R', code: 'KeyR', fn: again }); B.push({ id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => { this.close(); if (leave) leave(); } });
    g.fun.gameHud.open(this, B);
  }
  close() {
    if (!this.on) return; this.on = false; const g = this.g; if (g.fun.room === this) g.fun.room = null; g.fun.gameHud.close(this); this.meter(null);
    if (this.btn) { this.btn.textContent = this.was; this.btn = null; }
    if (g.rig.ext && g.rig.ext.override === this.o) g.rig.ext.override = null; g.rig.hasHead = false; g.player.stun = 0;
  }
  // false: the game is not running (paused, left the building)
  read() {
    const g = this.g, I = g.input; if (!this.on) return false; if (!g.indoors || (this.it && g.indoors !== this.it)) { this.close(); if (this.leave) this.leave(); return false; } if (g.state !== 'play') return false;
    const s = 0.0024 * I.sens, a = I.axis(); this.x = a[0]; this.y = a[1]; this.lx = I.look.dx * s; this.ly = I.look.dy * s * (I.invert ? -1 : 1);
    const h = I.keys.has('KeyF') || I.keys.has('Space'); if (!h) this.armed = true; this.tap = h && !this.held && this.armed; this.up = !h && this.held; this.held = h && this.armed; g.player.stun = Math.max(g.player.stun, 0.1); g.player.speed = 0; return true;
  }
  world(x, y, z, out = v) { return this.it.root.localToWorld(out.set(x + this.off, y, z)); }
  // the player at a point, facing a way
  stand(x, y, z, dx, dz) {
    const P = this.g.player; this.world(x, y, z); this.world(x + dx, y, z + dz, w); const f = Math.atan2(w.x - v.x, -(w.z - v.z)); P.pos.copy(v); P.vy = 0; P.facing = f; P.obj.position.copy(v); P.obj.rotation.set(0, Math.PI - f, 0); if (this.it.coll) this.it.coll.cur = v.y; this.yaw = f;
  }
  // the camera glides there (k: how eagerly; big for a cut)
  shot(px, py, pz, lx, ly, lz, fov, k, dt) {
    const g = this.g, o = this.o, f = this.cut ? 1 : 1 - Math.exp(-dt * k); if (!g.rig.ext) g.rig.ext = {}; if (innerHeight > innerWidth) fov += 14;
    this.world(px, py, pz); o.pos.lerp(v, f); this.world(lx, ly, lz); o.look.lerp(v, f); o.fov += (fov - o.fov) * f; this.cut = false; g.rig.ext.override = o; g.rig.yaw = this.yaw || g.rig.yaw; g.rig.pitch = 0.15;
    // (this frame too: the rig has been already)
    const c = g.camera; c.position.copy(o.pos); if (this.shake > 0.002) { c.position.x += (Math.random() - 0.5) * this.shake; c.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-dt * 7); } c.lookAt(o.look); if (Math.abs(c.fov - o.fov) > 0.01) { c.fov = o.fov; c.updateProjectionMatrix(); }
  }
  // the card at the end: { place, title, big, of, rec, rows: [[what, how much]], pts, why }, then again() or leave
  card({ place, title, big, of = '', rec = false, rows = [], pts = 0, why = place }, again) {
    const g = this.g, prev = g.state; g.state = 'paused'; const back = () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; };
    g.fun.ui.card(`<div class="k">${place}</div><h2>${title}</h2><div class="big">${big}</div>${of ? `<div class="k" style="opacity:.8">${of}</div>` : ''}${rec ? '<div class="nb">New record</div>' : ''}<div class="rows">${rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>${pts ? `<div class="rew">${ACORN}+${pts}</div>` : ''}`,
      [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: again }, { label: 'Done', key: 'Esc', code: 'Escape' }], () => { back(); this.close(); if (this.leave) this.leave(); });
    if (pts) setTimeout(() => g.fun.award(pts, why), 500);
  }
  hud(big, line, small) { this.g.fun.gameHud.set(big, line, small || '', true); }
  // the bar at the bottom: text, how full (0..1), a mark on it (0..1, or null)
  meter(text, q = 0, mark = null) {
    const m = this.g.fun.ui.meter; if (text === null) { if (this._m) { m.classList.remove('on'); this._m = false; } return; } if (!this._m) { this._m = true; m.classList.add('on'); }
    m.querySelector('.lb').textContent = text; m.querySelector('i').style.width = (q * 100).toFixed(1) + '%'; const b = m.querySelector('b'); b.style.display = mark === null ? 'none' : ''; if (mark !== null) b.style.left = `calc(${(mark * 100).toFixed(1)}% - 1px)`; else b.style.left = '';
  }
}
