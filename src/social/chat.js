// Quick chat and emotes: X opens a wheel of ten preset phrases and emotes, plus a button for typed chat (text.js).
// Phrases (and typed messages) float above your head as speech bubbles for everyone; emotes animate your student.
// Also the pose layer for every avatar: throws, flinches when splatted, cheers, dances, points, spins.
// Messages: ['qc', index] (<= 2/s) · ['emo', kind] (<= 3/s).
import { isTouch } from '../config.js';
import { bubbleSprite, drawBubble, disposeObj } from './fx.js';
import * as THREE from 'three';
import { esc } from './util.js';

export const QC = [
  { k: 'wave', ic: '👋', label: 'Wave', emote: true },
  { k: 'cheer', ic: '🙌', label: 'Cheer', emote: true },
  { k: 'dance', ic: '💃', label: 'Dance', emote: true },
  { k: 'sit', ic: '🪑', label: 'Sit', emote: true },
  { k: 'point', ic: '👉', label: 'Point', emote: true },
  { k: 'follow', ic: '🚶', label: 'Follow me!', say: 'Follow me!' },
  { k: 'race', ic: '🏁', label: 'Race?', say: 'Race?' },
  { k: 'gg', ic: '🤝', label: 'GG', say: 'GG!' },
  { k: 'here', ic: '📍', label: 'Over here!', say: 'Over here!' },
  { k: 'nice', ic: '✨', label: 'Nice!', say: 'Nice!' },
];
const DUR = { throw: 0.42, flinch: 0.55, cheer: 2.4, point: 2.6, dance: 10, spin: 0.9, clap: 1.6, wave: 2 };
const NET_EMOTES = new Set(['cheer', 'dance', 'point', 'spin', 'clap', 'stop']);
const ease = (x) => x * x * (3 - 2 * x);

export class Chat {
  constructor(S) {
    this.S = S; this.g = S.g;
    this.poses = new Map(); this.bubbles = new Map(); this.wheelOpen = false; this.hot = -1;
    const w = this.wheel = document.createElement('div'); w.id = 'soc-wheel';
    w.innerHTML = `<div class="ring">${QC.map((q, i) => `<button class="it" data-i="${i}" style="animation-delay:${i * 18}ms">${isTouch ? '' : `<kbd>${(i + 1) % 10}</kbd>`}<span class="ic">${q.ic}</span>${q.label}</button>`).join('')}</div>
      <div class="mid"><b>Quick chat</b><span>${isTouch ? 'Tap one · tap outside to close' : 'Click or press 1–0 · X to close'}</span><button class="soc-btn ty" type="button">💬 Type a message${isTouch ? '' : ' <kbd>Enter</kbd>'}</button></div>`;
    document.body.appendChild(w);
    w.querySelectorAll('.it').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.choose(+b.dataset.i, true); }));
    w.addEventListener('pointerdown', (e) => { if (e.target === w) this.closeWheel(true); });
    w.querySelector('.ty').addEventListener('click', (e) => { e.stopPropagation(); this.closeWheel(false); this.S.text.open(); });
    S.mp.on('qc', (a, id, r) => {
      const i = a[0]; if (!Number.isInteger(i) || i < 0 || i >= QC.length || !QC[i].say || !r || !this.S.snow.allow(id, 'q', 2)) return;
      if (this.S.text.isMuted(id)) return;
      if (r.obj.visible) this.say(id, QC[i].say);
      const d = r.pos.distanceTo(this.g.player.pos);
      this.S.text.line(id, QC[i].say, d);
      if (QC[i].k === 'race' && !this.S.jobs.game && d < 120) this.S.feed(`<b>${esc(r.name)}</b> wants to race · open a lobby from the Online menu${isTouch ? '' : ' <kbd>N</kbd>'}`, 5000);
    });
    S.mp.on('emo', (a, id, r) => {
      const k = a[0]; if (typeof k !== 'string' || !NET_EMOTES.has(k) || !r || !this.S.snow.allow(id, 'e', 3)) return;
      if (k === 'stop') this.poses.delete(id); else this.pose(id, k, typeof a[1] === 'number' ? Math.max(0.5, Math.min(20, a[1])) : undefined);
    });
  }
  // ------------------------------------------------------------------ wheel
  toggleWheel() { if (this.wheelOpen) this.closeWheel(true); else this.openWheel(); }
  openWheel() {
    if (this.g.state !== 'play') return;
    this.wheelOpen = true; this.wheel.classList.add('on');
    // an ellipse that fits the screen (wider than tall, so the labels never overlap)
    // phones (portrait): two columns of five; otherwise an ellipse, wider than tall so the labels never overlap
    const small = innerWidth < 560, rx = innerWidth < 700 ? Math.min(innerWidth * 0.36, 170) : 250, ry = innerWidth < 700 ? Math.min(innerHeight * 0.3, 190) : 175;
    this.wheel.classList.toggle('grid', small);
    this.wheel.querySelectorAll('.it').forEach((b, i) => {
      if (small) { const col = i < 5 ? -1 : 1, row = i < 5 ? i : 9 - i; b.style.left = (col * 58).toFixed(0) + 'px'; b.style.top = ((row - 2) * 74 - 10).toFixed(0) + 'px'; return; }
      const a = -Math.PI / 2 + i / QC.length * Math.PI * 2; b.style.left = (Math.cos(a) * rx).toFixed(0) + 'px'; b.style.top = (Math.sin(a) * ry).toFixed(0) + 'px';
    });
    this.wheel.querySelectorAll('.it').forEach(b => { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; });
    if (document.pointerLockElement) document.exitPointerLock();
  }
  closeWheel(relock) {
    if (!this.wheelOpen) return;
    this.wheelOpen = false; this.wheel.classList.remove('on');
    if (relock && !isTouch && this.g.state === 'play') { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
  }
  // keydown while the wheel is open (capture phase): true when we used the key
  onKey(e) {
    if (e.code === 'Escape' || e.code === 'KeyX') { this.closeWheel(e.code === 'KeyX'); return true; }
    const m = /^(Digit|Numpad)(\d)$/.exec(e.code); if (m) { const i = (+m[2] + 9) % 10; this.choose(i, true); return true; }
    return false;
  }
  choose(i, relock) {
    const q = QC[i]; if (!q) return;
    this.closeWheel(relock);
    const g = this.g, P = g.player, mp = this.S.mp;
    if (q.k === 'wave') mp.wave();
    else if (q.k === 'sit') { if (!P.riding && !P.boarding) { P.sitting = true; P.speed = 0; } else g.hud.toast('Sit', 'Hop off first (B or V), then sit.', 2200); }
    else if (q.emote) { this.pose('me', q.k); mp.send('emo', q.k); }
    else { this.say('me', q.say); this.S.text.line('me', q.say); mp.send('qc', i); if (q.k === 'here') this.S.pings.placeAt(P.pos.x, P.pos.z, 0, true); }
    this.S.snd.pop();
  }
  // ------------------------------------------------------------------ bubbles
  say(id, text) {
    const obj = this.S.avatar(id); if (!obj) return;
    const d = this.S.decorFor(id);
    if (!d.bubble) { d.bubble = bubbleSprite(text); obj.add(d.bubble); }
    else { drawBubble(d.bubble, text); if (d.bubble.parent !== obj) obj.add(d.bubble); }
    d.bubble.position.y = this.S.isMe(id) ? 2.2 : 2.48; d.bubble.visible = true; d.bubble.material.opacity = 1;
    this.bubbles.set(id, { t: Math.min(9, 3.5 + [...text].length * 0.08) });   // longer messages stay up longer
    this.S.snd.pop();
  }
  hideBubble(id) { const d = this.S.decor.get(id); if (d && d.bubble) d.bubble.visible = false; this.bubbles.delete(id); }
  // ------------------------------------------------------------------ poses
  pose(id, k, dur) {
    if (k === 'wave') { if (this.S.isMe(id)) this.g.player.waveT = 2; else { const r = this.S.mp.peer(id); if (r) r.wave = 2; } return; }
    this.poses.set(this.S.isMe(id) ? 'me' : id, { k, t: 0, dur: dur || DUR[k] || 1 });
  }
  stop(id) { const k = this.S.isMe(id) ? 'me' : id; const st = this.poses.get(k); if (st) { st.t = st.dur; } }
  apply(C, st, mounted) {
    const R = C.arms.find(a => a.s > 0), L = C.arms.find(a => a.s < 0), t = st.t, u = Math.min(1, t / st.dur);
    const env = Math.min(1, t / 0.18, (st.dur - t) / 0.25);
    switch (st.k) {
      case 'throw': {
        if (u < 0.3) { const k = ease(u / 0.3); R.sh.rotation.x = -0.4 - 2.5 * k; R.el.rotation.x = -1.5 * k; R.sh.rotation.z = 0.25 * k; C.chest.rotation.y = 0.35 * k; }
        else { const k = ease((u - 0.3) / 0.7); R.sh.rotation.x = -2.9 + 2.3 * k; R.el.rotation.x = -1.5 + 1.4 * k; R.sh.rotation.z = 0.25 - 0.2 * k; C.chest.rotation.y = 0.35 - 0.7 * Math.sin(k * Math.PI * 0.8); }
        break;
      }
      case 'flinch': {
        const s = Math.sin(u * Math.PI);
        C.chest.rotation.x -= 0.4 * s; C.head.rotation.x = -0.35 * s;
        for (const a of C.arms) { a.sh.rotation.x = -0.7 * s; a.sh.rotation.z = a.s * 0.95 * s; a.el.rotation.x = -0.5 * s; }
        if (!mounted) C.hips.position.y -= 0.06 * s;
        break;
      }
      case 'cheer': {
        for (const a of C.arms) { a.sh.rotation.x = -2.95 * env; a.sh.rotation.z = a.s * (0.38 + Math.sin(t * 13 + a.s) * 0.12) * env; a.el.rotation.x = -0.15 * env; }
        if (!mounted) C.hips.position.y += Math.abs(Math.sin(t * 7)) * 0.09 * env;
        break;
      }
      case 'point': { R.sh.rotation.x = -1.55 * env; R.sh.rotation.z = 0.08 * env; R.el.rotation.x = -0.05; C.head.rotation.y = 0; break; }
      case 'clap': {
        for (const a of C.arms) { a.sh.rotation.x = -1.25 * env; a.sh.rotation.z = -a.s * (0.42 + Math.sin(t * 18) * 0.12) * env; a.el.rotation.x = -0.7 * env; }
        break;
      }
      case 'spin': { if (!mounted) { C.root.rotation.y = ease(u) * Math.PI * 2; for (const a of C.arms) { a.sh.rotation.z = a.s * 1.2 * Math.sin(u * Math.PI); } } break; }
      case 'dance': {
        if (mounted) break;
        // on the wall-clock beat (two steps a second) so a crowd dances in sync
        const b = (this.S.now() % 1000) / 1000 * Math.PI * 4, e = env;
        C.hips.position.x = Math.sin(b) * 0.07 * e; C.hips.position.y += Math.abs(Math.sin(b)) * 0.05 * e;
        C.chest.rotation.z = Math.sin(b) * 0.2 * e; C.chest.rotation.y = Math.sin(b * 0.5) * 0.45 * e; C.head.rotation.z = -Math.sin(b) * 0.14 * e;
        L.sh.rotation.x = (-1.7 + Math.sin(b) * 1.1) * e; R.sh.rotation.x = (-1.7 - Math.sin(b) * 1.1) * e;
        for (const a of C.arms) { a.sh.rotation.z = a.s * 0.55 * e; a.el.rotation.x = -1.2 * e; }
        for (const l of C.legs) { const k = Math.max(0, Math.sin(b + (l.s > 0 ? 0 : Math.PI))); l.hip.rotation.x = -0.45 * k * e; l.knee.rotation.x = 0.85 * k * e; }
        break;
      }
    }
  }
  resetExtras(C) { C.hips.position.x = 0; C.chest.rotation.z = 0; C.head.rotation.z = 0; C.root.rotation.y = 0; }
  update(dt) {
    const g = this.g, P = g.player;
    if (this.wheelOpen && g.state !== 'play') this.closeWheel(false);
    for (const [id, st] of this.poses) {
      const me = id === 'me', r = me ? null : this.S.mp.peer(id);
      const C = me ? P.char : r && r.obj.visible ? r.char : null;
      if (!C) { this.poses.delete(id); continue; }
      const mounted = me ? (P.riding || P.boarding) : (r.riding || r.boarding);
      const moving = me ? P.speed > 1.2 : r.speed > 1.2;
      st.t += dt;
      // dancing (and spinning) stops when you walk off
      if (st.k === 'dance' && (moving || mounted) && st.t > 0.3) { st.t = st.dur; if (me && this.g.state === 'play') this.S.mp.send('emo', 'stop'); }
      if (st.t >= st.dur) { this.resetExtras(C); this.poses.delete(id); continue; }
      if (me && g.state !== 'play' && g.state !== 'paused') continue;
      this.apply(C, st, mounted);
    }
    for (const [id, b] of this.bubbles) {
      b.t -= dt; const d = this.S.decor.get(id), sp = d && d.bubble;
      if (!sp) { this.bubbles.delete(id); continue; }
      sp.material.opacity = Math.min(1, b.t / 0.5); sp.position.y += dt * 0.02;
      // far-away bubbles grow (up to 3x) so they stay readable
      const v = this._bv || (this._bv = new THREE.Vector3()); sp.getWorldPosition(v);
      const k = Math.min(3, Math.max(1, g.camera.position.distanceTo(v) / 9)); sp.scale.set(sp.userData.w * k, sp.userData.h * k, 1);
      if (b.t <= 0) { sp.visible = false; this.bubbles.delete(id); }
    }
  }
  dispose(id) { const d = this.S.decor.get(id); if (d && d.bubble) { disposeObj(d.bubble); d.bubble = null; } }
}
