// Social play: snowball fights, player-vs-player jobs (races, tag, frisbee) with lobbies and invites, campus events
// on a shared wall-clock schedule, a quick-chat / emote wheel, pings, and an Online tab with friends' private rooms.
// Keys: G throw · X quick chat · Enter type a message (or accept / start) · Z ping · N online menu. All networking goes through
// game.mp (src/multiplayer.js): compact arrays on one channel, validated and rate-limited there and here.
import * as THREE from 'three';
import { isTouch, params } from '../config.js';
import { CSS, Snd, esc, clamp, fmtD, peerColor } from './util.js';
import { FX, disposeObj } from './fx.js';
import { Snowballs } from './snowball.js';
import { Chat } from './chat.js';
import { TextChat, CHAT_CSS } from './text.js';
import { Pings } from './pings.js';
import { Events } from './events.js';
import { Jobs } from './jobs.js';
import { Online } from './online.js';
import { Room } from './room.js';
import { Tricks } from './tricks.js';
import { outside } from '../interiors/out.js';
import { freeMouse } from '../mouse.js';

export class Social {
  constructor(game) {
    this.g = game; this.mp = game.mp; this.t = 0;
    const st = document.createElement('style'); st.textContent = CSS + CHAT_CSS; document.head.appendChild(st);
    this.snd = new Snd(game.activities.audio);
    this.fx = new FX(game);
    this.data = new Map();      // peerId -> { act, job, jk, ev, es, esSlot, ... } what each player told us
    this.decor = new Map();     // peerId -> { bubble, it } objects we hung on their avatar
    this.offset = 0;            // debug: shifts the event clock
    this.buildUI();
    this.snow = new Snowballs(this);
    this.chat = new Chat(this);
    this.text = new TextChat(this);
    this.pings = new Pings(this);
    this.events = new Events(this);
    this.jobs = new Jobs(this);
    this.online = new Online(this); this.room = new Room(this); this.tricks = new Tricks(this);
    const mp = this.mp;
    mp.on('pr', (a, id) => this.onPresence(a, id));
    mp.onPeerJoin((id) => { this.sendPresence(id); this.jobs.onPeerJoin(id); });
    mp.onPeerLeave((id) => { this.undecorate(id); this.data.delete(id); this.jobs.onPeerLeave(id); });
    mp.onRoomChange(() => { this.jobs.onRoomChange(); });
    this.presT = 0; this.lastPres = ''; this.presAt = 0;
    // debug clock: ?evt=snow:-30 puts you 30 s before the next Snowball Showdown (kinds: snow rally tag mob)
    if (params.has('evt')) { const [k, s] = params.get('evt').split(':'); this.events.debugJump(k, +(s || 0)); }
    if (mp.code) { this.roomNote(); this.room.expect('link'); }   // (from the first moment of play: the guided start asks)
  }
  // ------------------------------------------------------------------ shared helpers
  now() { return Date.now() + this.offset; }
  selfId() { return this.mp.selfId || 'me'; }
  isMe(id) { return id === 'me' || (this.mp.selfId && id === this.mp.selfId); }
  name(id) { if (this.isMe(id)) return this.mp.name; const r = this.mp.peer(id); return (r && r.name) || 'A visitor'; }
  // other players we can see, as [id, remote]
  *others() { for (const [id, r] of this.mp.peers) if (r.obj.visible) yield [id, r]; }
  // everybody who is on campus with you, also whoever cannot be seen just now (in a game of their own, in a menu)
  company() { const now = performance.now(); let n = 0; for (const r of this.mp.peers.values()) if (r.has && now - r.seen < 30000) n++; return n; }
  othersCount() { let n = 0; for (const _ of this.others()) n++; return n; }
  // a remote's velocity for leading a throw: only while their updates are fresh (an idle player stops sending), capped
  leadVel(r) {
    if (!r || !r.vel || performance.now() - r.seen > 300) return null;
    const cap = r.boarding ? 28 : r.riding ? 15 : 8, l = Math.hypot(r.vel.x, r.vel.z);
    return l > cap ? { x: r.vel.x / l * cap, z: r.vel.z / l * cap } : r.vel;
  }
  peerData(id) { let d = this.data.get(id); if (!d) this.data.set(id, d = {}); return d; }
  award(n, why) { const f = this.g.fun; if (f && typeof f.award === 'function' && n > 0) f.award(Math.round(n), why); }
  playing() { return this.g.state === 'play'; }
  // a clear spot (not inside a building) near x, z
  freeSpot(x, z, rMax = 40) {
    const col = this.g.collision, free = (x, z) => { if (col.inside(x, z, 0.1)) return false; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; if (col.inside(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 0.1)) return false; } return true; };
    if (free(x, z)) return [x, z];
    for (let r = 1.5; r <= rMax; r += 1.5) { const n = Math.max(8, r * 2 | 0); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz)) return [px, pz]; } }
    return [x, z];
  }
  // fade-travel somewhere (steps off the board first)
  travel(x, z, yaw, then) {
    const P = this.g.player; if (!outside(this.g.interiors)) return; if (P.boarding) P.setBoard(false, true); P.sitting = false;
    const [fx, fz] = this.freeSpot(x, z);
    this.g.spawns.travel({ x: fx, z: fz, yaw: yaw ?? P.facing }, then);
  }
  // snap there now (race grids): no fade
  place(x, z, yaw) {
    const g = this.g, P = g.player; outside(g.interiors);
    if (P.boarding) P.setBoard(false, true);
    g.sim.tp(x, z, yaw); P.speed = 0; P.vy = 0; P.pos.y = 0; P.sitting = false; g.hud.curPlace = null; g.hud.placeTimer = 0;
  }
  placeName(x, z) {
    const h = this.g.hud, p = h.placeAt(x, z); if (p) return p.name;
    let bd = 40, bn = ''; for (const r of h.named) { const d = Math.hypot(r.cx - x, r.cz - z); if (d < bd) { bd = d; bn = r.name; } }
    return bn || 'campus';
  }

  // ------------------------------------------------------------------ presence: what I'm doing, for the Online tab
  myPresence() { const j = this.jobs.game; return [j ? j.kind : '', j ? j.id : '', this.events.inside() ? this.events.cur().k : '']; }
  sendPresence(to) {
    const a = this.myPresence(); this.lastPres = a.join('|'); this.presAt = this.t;
    if (to) this.mp.sendTo(to, 'pr', ...a); else this.mp.send('pr', ...a);
  }
  onPresence(a, id) {
    const d = this.peerData(id);
    d.jk = typeof a[0] === 'string' ? a[0].slice(0, 8) : ''; d.job = typeof a[1] === 'string' ? a[1].slice(0, 12) : ''; d.ev = typeof a[2] === 'string' ? a[2].slice(0, 8) : '';
  }
  activity(id, r) {
    const d = this.data.get(id) || {}, where = this.placeName(r.pos.x, r.pos.z);
    if (d.jk === 'race') return 'Racing';
    if (d.jk === 'tag') return 'Playing tag';
    if (d.jk === 'fris') return 'Playing frisbee';
    if (d.ev) { const e = this.events.byKind(d.ev); return e ? `At the ${e.name}` : 'At a campus event'; }
    if (r.boarding) return `Hoverboarding · ${where}`;
    if (r.riding) return `Biking · ${where}`;
    if (r.sitting) return `Sitting · ${where}`;
    return (r.speed > 0.5 ? 'Walking · ' : 'Hanging out · ') + where;
  }

  // ------------------------------------------------------------------ things hung on avatars
  avatar(id) { return this.isMe(id) ? this.g.player.obj : (this.mp.peer(id) || {}).obj || null; }
  decorFor(id) { let d = this.decor.get(id); if (!d) this.decor.set(id, d = {}); return d; }
  undecorate(id) { const d = this.decor.get(id); if (!d) return; for (const k in d) if (d[k] && d[k].isObject3D) disposeObj(d[k]); this.decor.delete(id); }

  // ------------------------------------------------------------------ HUD
  buildUI() {
    const root = this.root = document.createElement('div'); root.id = 'soc';
    root.innerHTML = `<div id="soc-marks"></div><div id="soc-ret"></div><div id="soc-panel" class="panel"></div><div id="soc-feed"></div>
      <div id="soc-card" class="panel"></div><div id="soc-count"></div><div id="soc-call"></div><div id="soc-moves"></div><div id="soc-res" class="panel"></div>`;
    this.g.hud.root.appendChild(root);
    this.$ = (s) => root.querySelector(s);
    this.splatEl = document.createElement('div'); this.splatEl.id = 'soc-splat'; document.body.appendChild(this.splatEl);
    this.vig = document.createElement('div'); this.vig.id = 'soc-vig'; document.body.appendChild(this.vig);
    // touch: buttons that appear only while they're useful
    if (isTouch) {
      this.tb = document.createElement('div'); this.tb.id = 'soc-tb'; document.body.appendChild(this.tb);
      this.tbState = '';
    }
    // markers over the minimap
    const box = this.g.hud.$('#mini .mapbox');
    if (box) { this.mini = document.createElement('canvas'); this.mini.width = this.mini.height = 408; this.mini.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;background:transparent;border:0;outline:none;box-shadow:none;border-radius:22px'; box.appendChild(this.mini); this.miniCtx = this.mini.getContext('2d'); }
    this.marks = []; this.markEls = [];
    this.cardCur = null; this.resCur = null; this.panelHTML = null;
    // keys that must not leak to the rest of the game while one of our overlays is up (Esc, Enter, digits)
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (this.chat.wheelOpen && this.chat.onKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      // N closes the Online tab again
      if (e.code === 'KeyN' && this.online.menuOn()) { e.preventDefault(); e.stopImmediatePropagation(); this.g.hud.menu.close(); return; }
      if (this.resCur && (e.code === 'Escape' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Enter' && this.resCur.enter) this.resCur.enter(); else this.closeResults(); }
    }, true);
  }
  // the status panel: content (re-rendered as it changes) and a row of buttons (only rebuilt when they change)
  panel(html, acts = '') {
    const p = this.$('#soc-panel');
    if (!p.firstChild) p.innerHTML = '<div class="pc"></div><div class="acts"></div>';
    if (html !== this.panelHTML) { this.panelHTML = html; if (html) { p.firstChild.innerHTML = html; p.classList.add('on'); } else p.classList.remove('on'); }
    if (html && acts !== this.panelActs) { this.panelActs = acts; p.lastChild.innerHTML = acts; }
  }
  feed(html, ms = 5000) {
    const f = this.$('#soc-feed'), d = document.createElement('div'); d.className = 'f'; d.innerHTML = html; d._left = ms / 1000; f.appendChild(d);
    while (f.children.length > 5) f.firstChild.remove();
  }
  // one invite / event card at a time: { id, kicker, title, text, yes, no, onYes, onNo, ttl, prio }
  // a big moment is on screen (fun splashing()), or a new semester's is due to show (progress.js q: it goes first,
  // right when it was earned, unless a race or other timed game is holding it back)
  // c: a card that is news, not somebody asking you, also waits its turn (hud.turn: nothing else being said, no combo going)
  holdCards(c) { const g = this.g, F = g.fun, P = g.progress, now = performance.now(); if (c && (c.prio || 0) < 2 && !g.hud.turn('card', c.since || (c.since = now))) return true; return !!(F && F.splashing && (F.splashing() || F.hands())) || !!(P && P.q && !(F && F.busy())); }
  // cards waiting their turn, the most pressing first: none is lost. An invitation or an event gone by is not worth showing any more
  hold(c) { const Q = this.held = (this.held || []).filter(h => h.id !== c.id); c.since = c.since || performance.now(); Q.push(c); Q.sort((a, b) => (b.prio || 0) - (a.prio || 0)); return true; }
  outranked(c) { const cur = this.cardCur; return !!cur && cur.id !== c.id && ((cur.prio || 0) > (c.prio || 0) || (!cur.prio && !c.prio)); }
  nextCard() {
    const Q = this.held; if (!Q || !Q.length) return; const now = performance.now();
    for (let i = 0; i < Q.length; i++) { const c = Q[i]; if (c.prio && now - c.since > 90000) { Q.splice(i--, 1); continue; } if (this.outranked(c) || this.holdCards(c)) continue; Q.splice(i, 1); this.card(c); return; }
  }
  card(c) {
    if (this.holdCards(c) || this.outranked(c)) return this.hold(c);   // the card shows once the moment is over (update)
    const cur = this.cardCur; if (cur && cur.id !== c.id && !cur.prio && cur.left > (cur.ttl || 14) * 0.6) this.hold(cur);   // (hardly seen yet: it comes again)
    this.cardCur = { ...c, left: c.ttl || 14 }; if (c.onShow) c.onShow();
    const el = this.$('#soc-card');
    el.innerHTML = `<div class="k">${c.kicker || 'Invite'}</div><div class="t">${c.title}</div><div class="d">${c.text || ''}</div>
      <div class="b">${c.yes ? `<button class="soc-btn gold" data-a="yes">${c.yes}${isTouch ? '' : ' <kbd>Enter</kbd>'}</button>` : ''}<button class="soc-btn" data-a="no">${c.no || 'Not now'}</button></div><div class="bar"><i></i></div>`;
    el.querySelector('[data-a="no"]').onclick = () => this.closeCard(true);
    const y = el.querySelector('[data-a="yes"]'); if (y) y.onclick = () => this.acceptCard();
    el.classList.add('on'); this.snd.invite();
    return true;
  }
  // the card, when it can be read (one that waits for room, or lies under a menu, is no answer to Enter; on a phone its own button takes it)
  cardUp() { return this.cardCur && !this.g.hud.layout.waiting(this.$('#soc-card')) ? this.cardCur : null; }
  acceptCard() { const c = this.cardUp(); if (!c) return false; this.closeCard(); if (c.onYes) c.onYes(); return true; }
  closeCard(declined, id) {
    if (id && this.held) this.held = this.held.filter(h => h.id !== id);
    const c = this.cardCur; if (!c || (id && c.id !== id)) return;
    this.cardCur = null; this.$('#soc-card').classList.remove('on');
    if (declined && c.onNo) c.onNo();
  }
  count(text, go = false, sub = '') {
    const el = this.$('#soc-count'); el.innerHTML = `${text}${sub ? `<small>${sub}</small>` : ''}`; el.classList.toggle('go', go);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); this.snd.beep(go);
  }
  call(html, color = '#f4ead8') { const el = this.$('#soc-call'); el.innerHTML = html; el.style.color = color; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
  // results card: { kicker, title, sub, rows: [{ p, n, v, me }], buttons: [{ label, fn, gold }] }
  results(r) {
    if (!this.playing()) { this.resHeld = r; return; }   // (you are in a full-screen game: shown when you come out)
    freeMouse();
    const el = this.$('#soc-res');
    el.innerHTML = `<div class="k">${r.kicker || 'Results'}</div><h2>${r.title}</h2><div class="sub">${r.sub || ''}</div>
      <ol>${(r.rows || []).map(x => `<li class="${x.me ? 'me' : ''}"><span class="p ${x.p === '1st' ? 'gold' : ''}">${x.p}</span><span class="n">${esc(x.n)}</span><span class="v">${x.v}</span></li>`).join('')}</ol>
      <div class="b">${(r.buttons || [{ label: 'Close' }]).map((b, i) => `<button class="soc-btn ${b.gold ? 'gold' : ''}" data-i="${i}">${b.label}${b.gold && !isTouch ? ' <kbd>Enter</kbd>' : ''}</button>`).join('')}</div>`;
    const bs = r.buttons || [{ label: 'Close' }];
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { this.closeResults(); const f = bs[+b.dataset.i].fn; if (f) f(); });
    const gold = bs.find(b => b.gold);
    this.resCur = { ...r, enter: () => { this.closeResults(); if (gold && gold.fn) gold.fn(); } };
    el.classList.add('on');
  }
  wantsMouse() { return !!(this.resCur || this.chat.wheelOpen || this.text.isOpen); }
  closeResults() { if (!this.resCur) return; this.resCur = null; this.$('#soc-res').classList.remove('on'); if (!isTouch && this.g.state === 'play') { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); } }
  // packed snow on the lens: a few lumpy clumps with flung bits and drips, shaded and grainy; they slide down as they melt
  splatScreen() {
    const el = this.splatEl;
    let cv = this.splatCv;
    if (!cv) { cv = this.splatCv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; el.appendChild(cv); }
    const W = cv.width = Math.round(innerWidth * 0.6), H = cv.height = Math.round(innerHeight * 0.6), g = cv.getContext('2d');
    g.clearRect(0, 0, W, H);
    const M = Math.min(W, H), rnd = Math.random;
    const blob = (cx, cy, R, sq = 1) => {
      const a = rnd() * 6.3, b = rnd() * 6.3, c = rnd() * 6.3;
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const t = i / 48 * Math.PI * 2, r = R * (1 + 0.2 * Math.sin(3 * t + a) + 0.1 * Math.sin(7 * t + b) + 0.06 * Math.sin(13 * t + c));
        const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r * sq;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
    };
    const paint = (cx, cy, R, sq) => {
      blob(cx, cy, R, sq);
      const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R * 1.25);
      gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(0.55, 'rgba(240,245,252,0.95)'); gr.addColorStop(1, 'rgba(196,210,230,0.92)');
      g.fillStyle = gr; g.fill();
    };
    const n = 3 + (rnd() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const cx = W * (0.08 + rnd() * 0.84), cy = H * (0.08 + rnd() * 0.6), R = M * (0.05 + rnd() * 0.08);
      g.save(); g.shadowColor = 'rgba(40,60,90,0.35)'; g.shadowBlur = R * 0.25; g.shadowOffsetY = R * 0.06;
      paint(cx, cy, R, 0.8 + rnd() * 0.3);
      // flung bits around the impact, mostly outward along one direction
      const dir = rnd() * 6.3;
      for (let j = 0; j < 9; j++) { const t = dir + (rnd() - 0.5) * 2.6, d = R * (1.15 + rnd() * 1.1); paint(cx + Math.cos(t) * d, cy + Math.sin(t) * d, R * (0.07 + rnd() * 0.16), 0.9); }
      // drips running down from the bottom edge
      for (let j = 0; j < 2; j++) { const x = cx + (rnd() - 0.5) * R * 1.1, l = R * (0.25 + rnd() * 0.5), w = R * (0.05 + rnd() * 0.05); g.beginPath(); g.ellipse(x, cy + R * 0.6 + l * 0.5, w, l * 0.5, 0, 0, 6.3); g.fillStyle = 'rgba(232,240,250,0.85)'; g.fill(); }
      g.restore();
      // grain: small cool shadows and a few glints, clipped to the clump
      g.save(); blob(cx, cy, R * 0.98, 0.9); g.clip();
      for (let j = 0; j < 60; j++) { const x = cx + (rnd() - 0.5) * R * 2, y = cy + (rnd() - 0.5) * R * 2, s = 0.6 + rnd() * 1.6; g.fillStyle = rnd() < 0.8 ? 'rgba(150,170,200,0.35)' : 'rgba(255,255,255,1)'; g.fillRect(x, y, s, s); }
      g.restore();
    }
    el.style.transition = 'none'; el.style.opacity = 1; el.style.transform = 'translateY(0)';
    clearTimeout(this._splT);
    this._splT = setTimeout(() => { el.style.transition = 'opacity 1.9s ease-in, transform 2.4s ease-in'; el.style.opacity = 0; el.style.transform = 'translateY(7vh)'; }, 500);
  }
  // world markers for this frame: { x, y, z, label, color, icon, mini }
  mark(m) { this.marks.push(m); }
  drawMarks() {
    const g = this.g, cam = g.camera, W = innerWidth, H = innerHeight, v = this._v || (this._v = new THREE.Vector3()), P = g.player.pos;
    const layer = this.$('#soc-marks'), show = this.playing();
    let i = 0;   // (all of them written, then all measured, then all placed: one layout of the page, not one a pin)
    if (show) for (const m of this.marks) {
      v.set(m.x, (m.y ?? 2) + (g.terrain ? g.terrain.warp(m.x, m.z) : 0), m.z).project(cam);
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; const behind = v.z > 1;
      const pad = 40, padT = 90; let edge = false;
      if (behind || x < pad || x > W - pad || y < padT || y > H - pad) {
        edge = true; let dx = x - W / 2, dy = y - H / 2; if (behind) { dx = -dx; dy = -dy; if (Math.abs(dy) < 1 && Math.abs(dx) < 1) dy = 1; }
        // pinned to the screen edge, in the middle band (clear of the compass, minimap and buttons)
        const hx = W / 2 - pad, hy = H * 0.3, k = Math.min(hx / Math.max(1e-3, Math.abs(dx)), hy / Math.max(1e-3, Math.abs(dy)));
        x = W / 2 + dx * k; y = H * 0.48 + dy * k;
      }
      let el = this.markEls[i]; if (!el) { el = document.createElement('div'); el.className = 'soc-mk'; el.innerHTML = '<div class="dot"><span></span></div><div class="l"></div>'; layer.appendChild(el); this.markEls[i] = el; }
      const d = Math.hypot(m.x - P.x, m.z - P.z), key = `${m.label}|${m.icon}|${m.color}|${Math.round(d / 5)}|${edge}`;
      if (el._k !== key) { el._k = key; el.querySelector('.dot').style.background = m.color; el.querySelector('span').textContent = m.icon || ''; el.querySelector('.l').textContent = m.label ? `${m.label} · ${fmtD(d)}` : fmtD(d); el.classList.toggle('edge', edge); }
      el._new = el._k !== el._wk || !el._w; if (el._new) { el._wk = el._k; el.classList.remove('bare'); el._bare = false; }
      el._x = x; el._y = y; i++;
    }
    for (let j = 0; j < i; j++) { const el = this.markEls[j]; if (el._new) { el._w = el.offsetWidth; el._h = el.offsetHeight; } }
    for (let j = 0; j < i; j++) { const el = this.markEls[j]; g.hud.layout.pin(el, el._x, el._y, el._w, el._h); }
    for (; i < this.markEls.length; i++) g.hud.layout.unpin(this.markEls[i]);
    // the same markers on the minimap
    const c = this.miniCtx;
    if (c) {
      c.clearRect(0, 0, 408, 408);
      if (show) {
        const M = g.hud.map, Hh = 204, sc = 2.4, a = -g.rig.yaw, ca = Math.cos(a), sa = Math.sin(a);
        for (const m of this.marks) {
          if (m.mini === false) continue;
          const dx = (m.x - P.x) * M.sx * sc, dz = (m.z - P.z) * M.sz * sc;
          let rx = dx * ca - dz * sa, ry = dx * sa + dz * ca; const lim = Hh - 16, out = Math.max(Math.abs(rx), Math.abs(ry)) > lim;
          if (out) { const k = lim / Math.max(Math.abs(rx), Math.abs(ry)); rx *= k; ry *= k; }
          c.save(); c.translate(Hh + rx, Hh + ry);
          c.fillStyle = m.color; c.strokeStyle = '#0d1a30'; c.lineWidth = 3;
          if (m.shape === 'diamond') { c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); }
          else { c.beginPath(); c.arc(0, 0, out ? 8 : 11, 0, 6.3); c.fill(); c.stroke(); }
          c.restore();
        }
      }
    }
    // ... and on the compass strip (pins above the heading ticks)
    if (!this.comp) { const el = document.getElementById('compass'); if (el) { this.comp = document.createElement('canvas'); this.comp.width = 920; this.comp.height = 80; this.comp.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:40px;pointer-events:none'; el.style.position = el.style.position || 'absolute'; el.appendChild(this.comp); this.compCtx = this.comp.getContext('2d'); } }
    const cc = this.compCtx;
    if (cc) {
      const T = g.tracker, W = T ? T.W : 920; if (this.comp.width !== W) this.comp.width = W;   // (as wide as the strip it lies on: tracker.js)
      cc.clearRect(0, 0, W, 80);
      if (show) {
        const mid = W / 2, span = Math.PI * 0.62, yaw = g.rig.yaw;
        for (const m of this.marks) {
          let r = Math.atan2(m.x - P.x, -(m.z - P.z)) - yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); if (Math.abs(r) > span) continue;
          const x = mid + r / span * mid, a = 0.45 + 0.55 * (1 - Math.abs(r) / span);
          cc.globalAlpha = a; cc.fillStyle = m.color; cc.strokeStyle = '#0d1a30'; cc.lineWidth = 3;
          cc.beginPath(); cc.moveTo(x, 22); cc.lineTo(x - 7, 10); cc.arc(x, 9, 7, Math.PI, 0); cc.closePath(); cc.fill(); cc.stroke();
        }
        cc.globalAlpha = 1;
      }
    }
    this.marks.length = 0;
  }
  roomNote() {
    if (this.g.share && this.g.share.pending && this.mp.enabled) { this.roomNoteEl = document.createElement('i'); return; }   // (the title's own card says it: share.js)
    const n = document.createElement('div'); n.id = 'soc-roomnote';
    n.innerHTML = `Your friend's room: <b>${esc(this.mp.code)}</b>${this.mp.enabled ? '' : ' (this turns on "See other players")'}`;
    document.body.appendChild(n); this.roomNoteEl = n;
  }
  touchButtons() {
    if (!this.tb) return;
    const want = [];
    if (this.playing() && !(this.text && this.text.isOpen)) {   // (not while you type: on a small phone the chat box needs their room)
      if (this.jobs.wantsThrow() || this.snow.available()) want.push(['KeyG', this.jobs.wantsThrow() ? 'Throw' : 'Snow', true]);
      if (this.othersCount() || this.jobs.game || this.events.inside()) want.push(['KeyX', 'Chat']);
      if (this.othersCount()) want.push(['KeyZ', 'Ping']);
    }
    const key = want.map(w => w[0] + w[1]).join();
    if (key === this.tbState) return; this.tbState = key;
    this.tb.innerHTML = want.map(([k, l, hot]) => `<button data-k="${k}" class="${hot ? 'hot' : ''}">${l}</button>`).join('');
    this.tb.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.g.input.pressed.add(b.dataset.k); }));
  }

  // ------------------------------------------------------------------ per frame
  update(dt) {
    const g = this.g, I = g.input; this.t += dt;
    this.nextCard();
    if (this.roomNoteEl && g.state === 'play') { this.roomNoteEl.remove(); this.roomNoteEl = null; if (!this.mp.enabled) this.mp.setEnabled(true); }
    this.room.update(dt); this.tricks.update(dt);
    g.hud.layout.clock(this.$('#soc-feed'), dt);
    if (this.cardCur) { this.cardCur.left = g.hud.layout.tick(this.$('#soc-card'), this.cardCur.left, dt); const bar = this.$('#soc-card .bar i'); if (bar) bar.style.width = clamp(this.cardCur.left / (this.cardCur.ttl || 14), 0, 1) * 100 + '%'; if (this.cardCur.left <= 0) this.closeCard(true); }
    if (this.playing()) {
      if (I.wasPressed('KeyG')) { if (this.jobs.wantsThrow()) this.jobs.throw(); else this.snow.tryThrow(); }
      if (I.wasPressed('KeyX')) this.chat.toggleWheel();
      if (I.wasPressed('KeyZ')) this.pings.ping();
      if (I.wasPressed('KeyN')) g.hud.menu.open('online');
      // Enter: start your lobby (its button says so), else accept the invite on screen, else type a message ( / also opens the box)
      if (I.wasPressed('Enter') || I.wasPressed('NumpadEnter')) { if (!this.jobs.enter() && !this.acceptCard() && !(g.guide && g.guide.enterKey())) this.text.open(); }
      if (I.wasPressed('Slash')) this.text.open();
    }
    this.fx.update(dt);
    this.snow.update(dt);
    if (this.resHeld && this.playing()) { const r = this.resHeld; this.resHeld = null; this.results(r); }
    this.events.update(dt);
    this.jobs.update(dt);
    this.chat.update(dt);
    this.text.tick(dt);
    this.pings.update(dt);
    this.drawMarks();
    this.touchButtons();
    // presence: on change (at most twice a second) and a refresh every 20 s
    this.presT -= dt;
    if (this.presT <= 0 && this.mp.room) { this.presT = 0.5; const a = this.myPresence().join('|'); if (a !== this.lastPres || this.t - this.presAt > 20) this.sendPresence(); }
    // the online tab keeps its list fresh
    this.online.tick(dt);
  }
}
export { peerColor };
