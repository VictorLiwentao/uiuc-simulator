// The computer players: a few students with names who race you (races.js) and play tag with you (../tag). One
// shared set, each built the first time a game wants them, off to the side, and shown once their shaders are ready.
//   const a = g.fun.actors.get(i); a.show('board' | 'bike' | null); a.at(x, y, z, facing); a.hide()
import * as THREE from 'three';
import { Character, buildBoard, buildBike, poseBoard, poseRider, animateBoard, footDims, waveArm } from '../player.js';
import { plantFeet } from '../footing.js';
import { look } from './npc.js';

export const PLAYERS = [
  { name: 'Remy', col: '#ff8a5c', look: look(2, 1, 3, 1, 1, 0, false, { av: 'm06', body: 1 }) },
  { name: 'Kit', col: '#8dff9a', look: look(1, 5, 2, 1, 1, 1, false, { av: 'f23', body: 0 }) },
  { name: 'Dara', col: '#c79bff', look: look(3, 0, 1, 1, 1, 1, false, { av: 'f14', body: 0 }) },
  { name: 'Jules', col: '#ffd84d', look: look(0, 2, 4, 2, 1, 0, false, { av: 'm12', body: 1 }) },
  { name: 'Nico', col: '#7fd4ff', look: look(2, 0, 5, 1, 1, 0, false, { av: 'm20', body: 1 }) },
  { name: 'Suki', col: '#ff9ec7', look: look(1, 0, 3, 1, 1, 1, false, { av: 'f30', body: 0 }) },
  { name: 'Theo', col: '#ff5a46', look: look(2, 0, 2, 1, 1, 0, false, { av: 'm29', body: 1 }) },
  { name: 'Ace', col: '#ffcf3a', look: look(1, 1, 4, 1, 1, 0, false, { av: 'f28', body: 0 }) },
];
const TAG = 30, F = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';   // px high on the screen

class Actor {
  constructor(g, def) {
    this.g = g; this.def = def; this.name = def.name; this.col = def.col;
    this.obj = new THREE.Group(); this.obj.name = 'actor'; this.obj.visible = false; this.lean = new THREE.Group(); this.obj.add(this.lean); g.scene.add(this.obj);
    this.pos = this.obj.position; this.facing = 0; this.a = 0; this.t = Math.random() * 9; this.phase = 0; this.ready = false; this.on = false; this.shadow = null; this.feet = new Float32Array(2); this.waveT = 0;
  }
  // built (and its shaders compiled) without being drawn; safe to call any time before it is needed
  prepare(ride) {
    if (!this.char) { this.char = new Character(this.def.look); this.lean.add(this.char.root); this.drawTag(); this.warm(); }
    if (ride === 'board' && !this.board) { this.board = buildBoard(); this.board.visible = false; this.lean.add(this.board); this.warm(); }
    if (ride === 'bike' && !this.bike) { this.bike = buildBike({ lite: true }); this.bike.visible = false; this.lean.add(this.bike); this.warm(); }
    return this;
  }
  warm() { const g = this.g; this.ready = false; const k = this._w = (this._w || 0) + 1, done = () => { if (this._w === k) this.ready = true; }; if (g.warmCompile) g.warmCompile(this.obj).then(done, done); else done(); }
  drawTag(text = this.name, sub = '') {
    if (!this.tag) {
      const cv = this.cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false, sizeAttenuation: false })); this.tag.center.set(0.5, 0); this.tag.position.y = 2.05; this.tag.renderOrder = 6; this.obj.add(this.tag);
    }
    const key = text + '|' + sub; if (key === this._tag) return; this._tag = key;
    const x = this.cv.getContext('2d'); x.clearRect(0, 0, 256, 64); x.font = `800 30px ${F}`; const s = sub ? `${text} · ${sub}` : text, w = Math.min(248, x.measureText(s).width + 44);
    x.fillStyle = 'rgba(13,26,48,.8)'; x.beginPath(); x.roundRect(128 - w / 2, 8, w, 48, 24); x.fill(); x.strokeStyle = this.tagCol || this.col; x.lineWidth = 3; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = this.tagCol || this.col; x.fillText(s, 128, 33); this.tag.material.map.needsUpdate = true;
  }
  show(ride = null) {
    this.prepare(ride); this.on = true; this.ride = ride; if (this.board) this.board.visible = ride === 'board'; if (this.bike) this.bike.visible = ride === 'bike';
    const R = this.char.root; R.position.set(0, 0, 0); R.rotation.set(0, 0, 0); this.lean.rotation.set(0, 0, 0); this.lean.position.set(0, 0, 0); this.a = 0; this.waveT = 0; this.last = null;
    for (const g of this.char.legs) { g.hip.rotation.set(0, 0, 0, 'XYZ'); g.knee.rotation.set(0, 0, 0); g.foot.rotation.set(0, 0, 0, 'XYZ'); }
    return this;
  }
  hide() { this.on = false; this.obj.visible = false; }
  // d metres from the camera: how much of them is drawn, their shadow, and their name (fine: a game with many of them, seen from
  // above, asks for the finest body only that close by)
  near(d) {
    const cam = this.g.camera; this.char.setLod(d < (this.fine || 26) ? 0 : d < 55 ? 1 : 2); const sh = d < 30; if (sh !== this.shadow) { this.shadow = sh; this.obj.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
    const T = this.tag; T.visible = d > 3 && d < (this.tagFar || 90) && !this.quiet;
    if (T.visible) { const h = TAG * 2 * Math.tan(cam.fov * Math.PI / 360) / ((cam.zoom || 1) * innerHeight); T.scale.set(h * 4, h, 1); T.material.opacity = Math.min(1, (d - 2.5) / 3) * (d > 60 ? 0.6 : 1); }
  }
  // put them somewhere, moving at v m/s, turning rate (rad/s) leans them. tagFar: the name shows from here to there
  at(dt, x, y, z, facing, v = 0, turn = 0, air = 0) {
    const g = this.g, cam = g.camera, C = this.char; this.t += dt; this.facing = facing;
    this.obj.visible = this.on && this.ready; if (!this.obj.visible) { this.pos.set(x, y, z); return; }
    const d = Math.hypot(cam.position.x - x, cam.position.y - y, cam.position.z - z); this.near(d);
    this.pos.set(x, y, z); this.obj.rotation.y = Math.PI - facing;
    this.a += (Math.max(-0.5, Math.min(0.5, turn * v * 0.045)) - this.a) * Math.min(1, dt * 6); this.lean.rotation.z = this.a;
    if (this.ride === 'board') { const s = Math.min(1, v / 28); poseBoard(C, { t: this.t, crouch: 0.35 + 0.35 * s + Math.abs(this.a) * 0.5, lean: this.a, accel: 0, boost: s }); animateBoard(this.board, this.t, { speed01: s, alt: 3 }); }
    else if (this.ride === 'bike') { this.phase += v * dt / 0.34; poseRider(C, this.phase, this.t, v > 13 ? 1 : 0); for (const w of this.bike.userData.wheels || []) w.rotation.x = this.phase; if (g.surface) this.pos.y = y + g.surface.height(x, z); }
    else {
      // on foot: the player's own strides (3 m/s a walk, 7 a run)
      const s01 = v < 3 ? v / 3 : Math.min(2, 1 + (v - 3) / 4); this.phase += v * dt / (v > 3.5 ? 2.3 : 1.45) * Math.PI * 2;
      C.pose(this.phase, s01, this.t, air); if (this.waveT > 0) { this.waveT -= dt; waveArm(C, Math.max(0, this.waveT)); }
      const S = g.surface; if (S && !air) { this.pos.y = y + S.stand(x, z, Math.sin(this.obj.rotation.y), Math.cos(this.obj.rotation.y)); if (d < 25) plantFeet(C, footDims(C), S, this.feet); }
    }
  }
}
export class Actors {
  constructor(g) { this.g = g; this.all = []; }
  get(i) { return this.all[i] || (this.all[i] = new Actor(this.g, PLAYERS[i % PLAYERS.length])); }
}
