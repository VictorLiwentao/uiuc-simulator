// Multiplayer: see other people walking the campus. Peer-to-peer over WebRTC (Trystero); public Nostr relays only
// introduce browsers to each other. No server, no accounts. Positions go straight between players, so players can see
// each other's IP addresses: the setting explains this and turns it off.
// Names go through the chat filter on both ends (a rude or contact-info name shows as "A visitor").
// Besides positions ('st'), profiles ('pf') and emotes ('em'), one generic channel ('so') carries social play
// (src/social): compact arrays [type, ...args], validated, rate-limited per peer, unknown types ignored. Private rooms
// (?room=CODE) put friends in their own room, encrypted with the code.
import * as THREE from 'three';
import { U } from './env.js';
import { params, isTouch } from './config.js';
import { BY as SHOP, buildHat } from './fun/shop.js';
import { okName, cleanName } from './social/filter.js';
import { Character, buildBike, buildBoard, poseBoard, resetBoardPose, animateBoard, makeGlowDisc, loadLook, waveArm, Leaner, poseRider, footDims } from './player.js';
import { cleanLook, fitHat } from './people.js';
import { plantFeet } from './footing.js';
import { importRetry } from './net.js';
import { Seen } from './social/seen.js';

const APP_ID = 'uiuc-simulator.victorliwentao.github.io';
// bump when the message format changes; local copies (development, tests) use their own room
const ROOM = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith('.localhost') ? 'campus-dev' : 'campus-v1';
const PRIVATE_SIZE = 16;      // private rooms (friends): one room, no sharding
// private room codes: 5 letters, no look-alikes (0/O, 1/I/L)
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function cleanCode(s) { const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length >= 4 && c.length <= 6 && [...c].every(ch => CODE_ABC.includes(ch)) ? c : null; }
export function newCode() { return Array.from(crypto.getRandomValues(new Uint8Array(5)), b => CODE_ABC[b % CODE_ABC.length]).join(''); }
// social messages: [type, ...args]; each arg a finite number, a short string, a boolean, null, or a short list of those
const okArg = (v) => v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 64);
function okMsg(a) {
  if (!Array.isArray(a) || a.length < 1 || a.length > 24 || typeof a[0] !== 'string' || a[0].length > 8) return false;
  for (let i = 1; i < a.length; i++) { const v = a[i]; if (Array.isArray(v)) { if (v.length > 32 || !v.every(okArg)) return false; } else if (!okArg(v)) return false; }
  return true;
}
const RATE = 24, BURST = 48; // social messages per second per peer (token bucket); more are dropped
// Public Nostr relays that introduce players (from Trystero's vetted list; all reachable when chosen, Dec 2026)
const RELAYS = ['wss://relay.primal.net', 'wss://fanfares.nostr1.com', 'wss://relay.nostr.net', 'wss://relay.ditto.pub', 'wss://nostr.sathoarder.com', 'wss://bucket.coracle.social'];
const SHARD_SIZE = 24;        // full mesh: keep rooms small; overflow goes to campus-v1-2, -3...
const ADJ = ['Sleepy', 'Orange', 'Quiet', 'Brave', 'Lucky', 'Late', 'Curious', 'Swift', 'Cozy', 'Bold', 'Chilly', 'Sunny', 'Busy', 'Wandering'];
const NOUN = ['Squirrel', 'Owl', 'Scholar', 'Engineer', 'Freshman', 'Bean', 'Cardinal', 'Senior', 'Walker', 'Biker', 'Reader', 'Maple', 'Chime', 'Illini'];

export function randomName() { return ADJ[Math.random() * ADJ.length | 0] + ' ' + NOUN[Math.random() * NOUN.length | 0]; }
export { cleanName };   // (the name rules live with the filter: social/filter.js)
export const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function nameTag(text) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const g = cv.getContext('2d');
  g.font = '600 44px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(500, g.measureText(text).width + 44);
  g.fillStyle = 'rgba(13,26,48,0.62)'; g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 68, 34); g.fill();
  g.fillStyle = '#f4ead8'; g.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.scale.set(1.9, 0.36, 1); s.position.y = 2.25; s.renderOrder = 6;
  return s;
}

class Remote {
  constructor(scene, peerId) {
    this.peerId = peerId; this.name = ''; this.scene = scene;
    this.obj = new THREE.Group(); this.obj.name = 'remote'; this.obj.visible = false; scene.add(this.obj);
    this.leanG = new THREE.Group(); this.obj.add(this.leanG); this.leaner = new Leaner();
    this.char = new Character(loadLook()); this.leanG.add(this.char.root);
    this.bike = buildBike(); this.bike.visible = false; this.leanG.add(this.bike);
    this.board = buildBoard(); this.board.visible = false; this.leanG.add(this.board);
    this.glow = makeGlowDisc(); this.glow.visible = false; this.obj.add(this.glow);
    this.boarding = false; this.wasBoarding = false; this.pitch = 0; this.seen_ = new Seen();   // (their tricks: social/tricks.js)
    this.pos = new THREE.Vector3(); this.target = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.facing = 0; this.tFacing = 0; this.speed = 0; this.phase = 0; this.ride = 0; this.t = 0;
    this.riding = false; this.sitting = false; this.playing = false; this.wave = 0; this.seen = 0; this.has = false;
  }
  setProfile(p) {
    const c = cleanName(p && p.n), n = c && okName(c) ? c : 'A visitor';
    if (n !== this.name) {
      this.name = n;
      if (this.tag) { this.obj.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }
      this.tag = nameTag(n); this.obj.add(this.tag);
    }
    this.char.setLook(cleanLook(p && p.l));
  }
  setState(a, now) {
    if (!Array.isArray(a) || a.length < 6 || !a.every(Number.isFinite)) return;
    const x = a[0] / 10, z = a[1] / 10, y = Math.max(0, Math.min(160, a[2] / 100)); // up to the hoverboard ceiling
    if (Math.abs(x) > 30000 || Math.abs(z) > 30000) return;
    const dtm = this.seen ? Math.max(0.03, (now - this.seen) / 1000) : 0;
    if (this.has && dtm) this.vel.set((x - this.target.x) / dtm, (y - this.target.y) / dtm, (z - this.target.z) / dtm).clampLength(0, 32);
    this.target.set(x, y, z); this.tFacing = a[3] / 1000; this.speed = a[4] / 10;
    this.riding = !!(a[5] & 1); this.sitting = !!(a[5] & 2); this.playing = !!(a[5] & 4); this.boarding = !!(a[5] & 8);
    if (!this.has || this.pos.distanceTo(this.target) > 25) { this.pos.copy(this.target); this.facing = this.tFacing; this.vel.set(0, 0, 0); }
    this.has = true; this.seen = now;
  }
  // S: the drawn ground (surface.js), as they send where they are on the flat plane
  update(dt, now, S = null, eye = null) {
    this.obj.visible = this.has && this.playing && now - this.seen < 30000;
    if (!this.obj.visible) return;
    this.t += dt;
    // smooth toward the last report, nudged along its velocity so movement doesn't stutter between packets
    const lead = Math.min(0.15, (now - this.seen) / 1000);
    const gx = this.target.x + this.vel.x * lead, gz = this.target.z + this.vel.z * lead;
    const k = 1 - Math.exp(-dt * 12), px = this.pos.x, pz = this.pos.z;
    this.pos.x += (gx - px) * k; this.pos.z += (gz - pz) * k; this.pos.y += (this.target.y - this.pos.y) * k;
    let d = this.tFacing - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); this.facing += d * Math.min(1, dt * 10);
    const moved = Math.hypot(this.pos.x - px, this.pos.z - pz);
    this.obj.position.copy(this.pos); this.obj.rotation.y = Math.PI - this.facing;
    const board = this.boarding;
    if (S && !board) {   // (as in player.js: on top of paths and kerbs, eased; on a roof or in the air, where they say)
      const fx = Math.sin(this.facing), fz = -Math.cos(this.facing), h = this.riding ? (S.height(this.pos.x + fx * 0.52, this.pos.z + fz * 0.52) + S.height(this.pos.x - fx * 0.52, this.pos.z - fz * 0.52)) / 2 : S.stand(this.pos.x, this.pos.z, fx, fz);
      this.gy = this.gy === undefined ? h : this.gy + (h - this.gy) * Math.min(1, dt * (h > this.gy ? 24 : 12)); if (this.pos.y < 2) this.obj.position.y += this.gy;
    }
    this.bike.visible = this.riding && !board; this.board.visible = board;
    this.leaner.update(dt, this.facing, moved / Math.max(dt, 1e-3), this.riding || board, this.leanG, this.riding && !board ? this.bike.userData.wheels[1] : null);
    const C = this.char;
    if (this.wasBoarding !== board) this.seen_.off(this);
    if (this.wasBoarding && !board) { resetBoardPose(C); this.leanG.rotation.x = 0; }
    this.wasBoarding = board;
    this.glow.visible = false;
    if (board) {
      // nose up when climbing, down when diving
      this.pitch += (Math.max(-0.15, Math.min(0.15, -this.vel.y * 0.02)) - this.pitch) * Math.min(1, dt * 4);
      this.leanG.rotation.x = this.pitch;
      const sp01 = Math.min(1, this.speed / 28), boost = Math.max(0, Math.min(1, (this.speed - 17) / 10));
      poseBoard(C, { t: this.t, crouch: 0.3 + 0.4 * boost + Math.min(0.3, Math.abs(this.leaner.a) * 0.6), lean: this.leaner.a, boost });
      if (this.wave > 0) { this.wave -= dt; waveArm(C, Math.max(0, this.wave)); }
      animateBoard(this.board, this.t, { speed01: sp01, alt: this.pos.y }); this.seen_.board(dt, this);
      // glow on the ground when low (their roof height isn't sent, so only over open ground)
      const k = Math.max(0, 1 - (this.pos.y - 0.4) / 5);
      if (k > 0.01) { this.glow.visible = true; this.glow.position.set(0, -this.pos.y + 0.05, 0); this.glow.scale.setScalar(1.5 + this.pos.y * 0.5); this.glow.material.opacity = k * (0.26 + 0.45 * (U.uNight.value || 0)); }
    } else if (this.riding) {
      this.ride += moved / 0.34;
      for (const w of this.bike.userData.wheels) w.rotation.x = this.ride;
      poseRider(C, this.ride, this.t);
    } else {
      this.phase += moved / (this.speed > 3.5 ? 2.3 : 1.45) * Math.PI * 2;
      const walk = 3.0, run = 7.0, s = this.speed;
      const s01 = Math.min(2, s / walk > 1 ? 1 + (s - walk) / (run - walk) : s / walk);
      C.root.position.set(0, 0, 0); const act = this.seen_.foot(dt, C, this.vel.y, this.t, () => C.pose(this.phase, s01, this.t, this.pos.y > 0.05 ? 1 : 0, this.sitting ? 1 : 0));
      if (this.wave > 0) { this.wave -= dt; waveArm(C, Math.max(0, this.wave)); }
      if (!act && S && eye && this.pos.y < 2 && eye.distanceToSquared(this.pos) < 400) plantFeet(C, footDims(C), S, this.feet || (this.feet = new Float32Array(2)));
    }
  }
  dispose() {
    this.scene.remove(this.obj); this.char.release();
    this.obj.traverse(o => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      // a person's materials are an array, shared by everyone who looks like them: those stay
      for (const m of [].concat(o.material || [])) {
        if (m.userData.shared) continue;
        for (const k of ['map', 'roughnessMap', 'metalnessMap', 'bumpMap']) { const t = m[k]; if (t && !t.userData.shared) t.dispose(); }
        m.dispose();
      }
    });
  }
}

export class Multiplayer {
  constructor(game) {
    this.g = game;
    this.enabled = localStorage.getItem('uiuc.mp') !== '0';
    const saved = cleanName(localStorage.getItem('uiuc.name'));
    this.name = saved && okName(saved) ? saved : randomName();
    localStorage.setItem('uiuc.name', this.name);
    this.peers = new Map(); this.room = null; this.status = 'off'; this.shard = 1;
    this.sendT = 0; this.lastSent = null; this.idleT = 0;
    // social channel: handlers by message type, per-peer rate buckets, join/leave listeners, our own peer id
    this.handlers = new Map(); this.buckets = new Map(); this.joinFns = []; this.leaveFns = []; this.roomFns = []; this.selfId = null;
    this.sendSocial = null;
    // a private room from an invite link (?room=CODE)
    this.code = cleanCode(params.get('room'));
    addEventListener('pagehide', () => this.leave());
  }
  // ---------------------------------------------------------------- social channel
  // on('sb', (args, peerId, remote) => ...): args are the message without its type, already shape-checked
  on(type, fn) { this.handlers.set(type, fn); }
  onPeerJoin(fn) { this.joinFns.push(fn); }
  onPeerLeave(fn) { this.leaveFns.push(fn); }
  onRoomChange(fn) { this.roomFns.push(fn); }
  send(type, ...args) { if (this.sendSocial) this.sendSocial([type, ...args]); }
  sendTo(peerId, type, ...args) { if (this.sendSocial && peerId) this.sendSocial([type, ...args], peerId); }
  dispatch(a, peerId) {
    if (!okMsg(a)) return;
    const fn = this.handlers.get(a[0]); if (!fn) return; // unknown (newer or older client): ignore
    const now = performance.now(); let b = this.buckets.get(peerId);
    if (!b) this.buckets.set(peerId, b = { n: BURST, t: now });
    b.n = Math.min(BURST, b.n + (now - b.t) / 1000 * RATE); b.t = now;
    if (b.n < 1) return; b.n--;
    try { fn(a.slice(1), peerId, this.peers.get(peerId) || null); } catch (e) { console.warn('social message', a[0], e); }
  }
  peer(id) { return this.peers.get(id) || null; }
  // ---------------------------------------------------------------- private rooms
  roomId() { return this.code ? `${ROOM}-p-${this.code}` : this.shard === 1 ? ROOM : `${ROOM}-${this.shard}`; }
  roomLabel() { return this.code ? `Private room ${this.code}` : this.shard === 1 ? 'Public campus' : `Public campus ${this.shard}`; }
  // (with where you are: whoever opens it starts there, share.js; and is brought to you if you have gone on, social/room.js)
  inviteLink(code = this.code) {
    const base = `${location.origin}${location.pathname}`, P = this.g.player, d = this.g.interiors && this.g.interiors.inside && this.g.interiors.inside.door, x = d ? d.x + d.nx * 3 : P.pos.x, z = d ? d.z + d.nz * 3 : P.pos.z;
    return code ? `${base}?room=${code}&at=${Math.round(x)},${Math.round(z)},${(Math.atan2(Math.sin(P.facing), Math.cos(P.facing))).toFixed(1)}` : base;
  }
  // switch rooms: a code joins (or creates) that private room, null goes back to the public campus
  setRoom(code) {
    code = code ? cleanCode(code) : null;
    if (code === this.code) return;
    this.code = code; this.shard = 1;
    try { const u = new URL(location.href); if (code) u.searchParams.set('room', code); else u.searchParams.delete('room'); history.replaceState(history.state, '', u); } catch {}
    if (this.room) { this.leave(true); this.join(); }
    for (const fn of this.roomFns) fn(code);
  }
  count() { let n = 0; for (const r of this.peers.values()) if (r.obj.visible) n++; return n; }

  // The first RTCPeerConnection in a page starts the browser's WebRTC machinery: ~90 ms on the main thread in Chrome
  // (later ones take 1-2 ms), and it landed in the first frames of play, when the room made its first offer. Make one,
  // and close it at once, behind the loading screen. It sends nothing.
  warmUp() {
    if (!this.enabled || typeof RTCPeerConnection !== 'function') return;
    try { new RTCPeerConnection().close(); } catch (e) { /* no WebRTC here: multiplayer will say so when it joins */ }
  }
  async join() {
    if (!this.enabled || this.room || this.joining) return;
    this.joining = true; this.status = 'connecting';
    try {
      const { joinRoom } = params.has('debug') && window.__wire ? window.__wire : await importRetry(() => import('trystero'));   // (__wire: several players in one test, tools/friends/players.mjs)
      if (!this.enabled) { this.joining = false; this.status = 'off'; return; }
      const id = this.roomId();
      const cfg = { appId: APP_ID, identity: 'none', maxUsers: this.code ? PRIVATE_SIZE : SHARD_SIZE, relayConfig: { urls: RELAYS } };
      if (this.code) cfg.password = 'uiuc-room-' + this.code; // only people with the code can read the handshake
      const room = this.room = joinRoom(cfg, id);
      this.selfId = null; room.getSelf().then(s => { if (this.room === room && s) this.selfId = s.peerId; }).catch(() => {});
      const st = room.makeAction('st'), pf = room.makeAction('pf'), em = room.makeAction('em'), so = room.makeAction('so');
      this.sendSocial = (a, target) => so.send(a, target ? { target } : undefined).catch(() => {});
      so.onMessage((a, { peerId }) => this.dispatch(a, peerId));
      this.sendState = (a) => st.send(a).catch(() => {});
      this.sendProfileRaw = (p, target) => pf.send(p, target ? { target } : undefined).catch(() => {});
      this.sendEmote = (k) => em.send({ k }).catch(() => {});
      room.onPeerJoin(({ peerId }) => {
        this.get(peerId); this.sendProfileRaw(this.profile(), peerId); this.lastSent = null;
        for (const fn of this.joinFns) { try { fn(peerId); } catch (e) { console.warn(e); } }
      });
      room.onPeerLeave(({ peerId }) => {
        this.buckets.delete(peerId);
        const r = this.peers.get(peerId); if (!r) return;
        for (const fn of this.leaveFns) { try { fn(peerId, r); } catch (e) { console.warn(e); } }
        if (r.name && r.playing) this.g.hud.toast(escapeHTML(r.name), 'left campus.', 3000, { ambient: true });
        r.dispose(); this.peers.delete(peerId);
      });
      st.onMessage((a, { peerId }) => this.get(peerId).setState(a, performance.now()));
      pf.onMessage((p, { peerId }) => {
        const r = this.get(peerId), first = !r.name; r.setProfile(p); r.ver = p && Number.isInteger(p.v) ? Math.min(99, p.v) : 1; this.cosmetics(r, p && p.c);
        if (first) this.g.hud.toast(escapeHTML(r.name), isTouch ? 'is on campus too. Tap Wave to say hi.' : 'is on campus too. Press H to wave.', 3600, { ambient: true });
      });
      em.onMessage((m, { peerId }) => {
        const r = this.peers.get(peerId); if (!r || !m) return;
        if (m.k === 'wave') r.wave = 2;
        if (m.k === 'bell') { const d = r.pos.distanceTo(this.g.player.pos); if (d < 45) this.g.activities.audio.bikeBell(Math.max(0.15, 1 - d / 45)); }
      });
      room.onError((e) => {
        if (e && e.code === 'room-full' && this.code) this.g.hud.toast('Room full', `Private room ${this.code} already has ${PRIVATE_SIZE} players.`, 5000);
        else if (e && e.code === 'room-full' && this.shard < 8) { this.shard++; this.leave(true); this.join(); }
      });
      this.status = 'on';
    } catch (e) {
      console.warn('multiplayer unavailable', e); this.status = 'error'; this.room = null;
    }
    this.joining = false;
  }
  leave(keepEnabled) {
    if (this.room) { try { this.room.leave(); } catch {} }
    this.room = null; this.status = keepEnabled ? 'connecting' : 'off'; this.sendSocial = null; this.selfId = null;
    for (const [id, r] of this.peers) { for (const fn of this.leaveFns) { try { fn(id, r); } catch {} } r.dispose(); }
    this.peers.clear(); this.buckets.clear();
  }
  setEnabled(on) {
    this.enabled = on; localStorage.setItem('uiuc.mp', on ? '1' : '0');
    if (!on) { this.leave(); for (const fn of this.roomFns) fn(this.code); } else if (this.g.state !== 'title') this.join();
  }
  get(peerId) {
    let r = this.peers.get(peerId);
    if (!r) { r = new Remote(this.g.scene, peerId); this.peers.set(peerId, r); }
    return r;
  }
  bell() { if (this.room) this.sendEmote('bell'); }
  wave() { this.g.player.waveT = 2; if (this.room) this.sendEmote('wave'); }
  // v: social protocol version (older clients ignore it, and ignore the 'so' channel; 3 = typed chat)
  profile() {
    const eq = this.g.fun && this.g.fun.shop && this.g.fun.shop.s.eq;
    return { n: this.name, l: this.g.player.char.look, v: 3, c: eq ? { h: eq.hat, d: eq.deck } : undefined };
  }
  // shop cosmetics on another player: their hat and board deck (ids checked against the shop's list)
  cosmetics(r, c) {
    const shop = this.g.fun && this.g.fun.shop; if (!shop) return;
    const ok = (id, cat) => typeof id === 'string' && Object.hasOwn(SHOP, id) && SHOP[id].cat === cat;
    const hat = c && ok(c.h, 'hat') ? c.h : 'nohat', deck = c && ok(c.d, 'deck') ? c.d : 'classic';
    if (r.hatId !== hat || r.hatFor !== r.char.body) {
      if (r.hat && r.hat.parent) r.hat.parent.remove(r.hat);
      r.hat = hat !== 'nohat' ? buildHat(hat) : null; r.hatId = hat; r.hatFor = r.char.body;
      if (r.hat) { fitHat(r.char, r.hat); r.char.head.add(r.hat); }
    }
    const dm = r.board.userData.deck && r.board.userData.deck.material;
    if (dm && r.deckId !== deck) {
      if (r.origMap === undefined) r.origMap = dm.map;
      dm.map = deck === 'classic' ? r.origMap : shop.deckTex(deck); dm.needsUpdate = true; r.deckId = deck;
    }
  }
  setName(n) {
    n = cleanName(n) || this.name; if (n === this.name) return;
    if (!okName(n)) { this.g.hud.toast('Name not saved', "Pick another name: no rude words, handles, links or numbers.", 4000); return; }
    this.name = n; localStorage.setItem('uiuc.name', n); this.profileChanged();
  }
  profileChanged() { if (this.room) this.sendProfileRaw(this.profile()); }

  update(dt) {
    const g = this.g, P = g.player, now = performance.now();
    if (g.state === 'play' && g.input.wasPressed('KeyH')) { if (P.riding && P.onBell) P.onBell(); else this.wave(); }   // (on the bike H is the bell)
    for (const r of this.peers.values()) r.update(dt, now, g.indoors ? null : g.surface, g.camera.position);
    if (!this.room) return;
    // send ~10 times a second while moving, once a second while still
    this.sendT -= dt;
    if (this.sendT > 0) return;
    this.sendT = 0.1;
    const playing = g.state === 'play' || g.state === 'paused' || g.state === 'photo';
    const a = [Math.round(P.pos.x * 10), Math.round(P.pos.z * 10), Math.round(P.pos.y * 100), Math.round(P.facing * 1000), Math.round(P.speed * 10),
      (P.riding ? 1 : 0) | (P.sitting ? 2 : 0) | (playing ? 4 : 0) | (P.boarding ? 8 : 0)];
    const same = this.lastSent && a.every((v, i) => v === this.lastSent[i]);
    this.idleT -= 0.1;
    if (same && this.idleT > 0) return;
    this.idleT = 1; this.lastSent = a; this.sendState(a);
  }
}
