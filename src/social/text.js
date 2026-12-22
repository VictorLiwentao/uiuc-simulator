// Typed chat. Enter (or "Type a message" in the quick-chat wheel) opens a box; what you send shows as a speech bubble
// over your head and in the chat log on the left. On the public campus only players within 100 m get it; in a private
// room everyone in the room does. Quick-chat phrases go in the log too.
//
// Safety, without a server: every message goes through the filter (filter.js) before it leaves and again when it
// arrives, so a modified client can't push slurs, links or phone numbers onto anyone's screen. Anyone can be muted
// (click their name in the log, or in the Online tab); mutes remember the name for a few days. Someone whose messages
// keep failing the filter on arrival is muted automatically. Settings › Online › Text chat: Nearby / Private rooms
// only / Off. Names go through the same filter (multiplayer.js).
//
// Message: ['tx', up to three 64-character pieces of one message], about one a second per player.
import { isTouch } from '../config.js';
import { check, WHY, MAX } from './filter.js';
import { esc, peerColor, fmtD } from './util.js';

const HEAR = 100;        // m, public campus
const KEEP = 40;         // lines kept in the log
const FADE = 14;         // s a line stays on screen while the box is closed
const HELD = 12000;      // ms it is kept, at most, while there is no room for the log
const SHOWN = 6;         // lines on screen while the box is closed
const MUTE_DAYS = 3;
const RATE = 0.8, BURST = 3;  // messages per second (token bucket), both ways

export const CHAT_CSS = `
#soc-chat { position: absolute; left: calc(18px + var(--sal)); bottom: calc(330px + var(--sab)); width: min(calc(430px * var(--s)), 42vw); pointer-events: none; font-family: var(--ui); z-index: 6; }
#soc-chat .log { display: flex; flex-direction: column; justify-content: flex-end; gap: 3px; overflow: hidden; }
#soc-chat .ln { font-size: calc(15px * var(--s)); line-height: 1.38; color: #f4ead8; text-shadow: 0 1px 3px rgba(0,0,0,.95), 0 0 10px rgba(0,0,0,.55); overflow-wrap: anywhere; transition: opacity .9s; }
#soc-chat .ln .nm { font: inherit; font-weight: 800; background: none; border: 0; padding: 0; margin: 0 7px 0 0; color: inherit; cursor: default; text-shadow: inherit; }
#soc-chat .ln .d { opacity: .6; font-size: .84em; margin-left: 7px; white-space: nowrap; }
#soc-chat.slim:not(.open) .ln:not(:last-child) { display: none; }
#soc-chat .ln.me .nm { color: #ffd28a; }
#soc-chat .ln.sys { color: #bfe8ff; font-style: italic; }
#soc-chat .ln.gone { opacity: 0; }
#soc-chat .box { display: none; }
#soc-chat.open .log { justify-content: flex-start; max-height: min(42vh, calc(310px * var(--s))); overflow-y: auto; pointer-events: auto; background: rgba(8,14,28,.62); border: 1px solid rgba(244,234,216,.14); border-bottom: 0; border-radius: 14px 14px 0 0; padding: 10px 14px 8px; scrollbar-width: thin; }
#soc-chat.open .log:empty { display: none; }
#soc-chat.open .ln { opacity: 1 !important; }
#soc-chat.open .ln .nm:not(.self) { cursor: pointer; text-decoration: underline dotted rgba(244,234,216,.35); text-underline-offset: 3px; }
#soc-chat.open .box { display: flex; align-items: center; gap: 8px; pointer-events: auto; background: rgba(12,22,40,.94); border: 1px solid rgba(201,163,92,.85); border-radius: 14px; padding: 6px 6px 6px 14px; box-shadow: 0 10px 30px rgba(0,0,0,.4); }
#soc-chat.open .log:not(:empty) + .box { border-radius: 0 0 14px 14px; }
#soc-chat .in { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; color: #f4ead8; font: 600 16px var(--ui); padding: 6px 0; }
#soc-chat .in::placeholder { color: rgba(244,234,216,.5); }
#soc-chat .who { font-size: calc(12px * var(--s)); opacity: .72; white-space: nowrap; display: flex; align-items: center; gap: 6px; }
#soc-chat .who i { width: 8px; height: 8px; border-radius: 50%; background: #8fe388; display: inline-block; } #soc-chat .who.none i { background: #ff8a7a; }
#soc-chat .left { font-size: 12px; opacity: .6; font-variant-numeric: tabular-nums; min-width: 2ch; text-align: right; }
#soc-chat .send { min-height: 34px; padding: 4px 16px; }
#soc-chat .x { display: none; background: none; border: 0; color: #f4ead8; font-size: 20px; padding: 4px 8px; cursor: pointer; }
#soc-wheel .mid .ty { margin-top: 12px; min-height: 36px; padding: 6px 14px; pointer-events: auto; white-space: nowrap; }
#soc-wheel.grid .mid { top: calc(50% - 266px); }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #soc-chat .ln { font-size: calc(13px * var(--s)); }
  #soc-chat.open { position: fixed; left: calc(8px + var(--sal)); right: calc(8px + var(--sar)); top: calc(8px + var(--sat)); bottom: auto; width: auto; z-index: 40; display: flex; flex-direction: column; }
  #soc-chat.open .box { order: -1; border-radius: 14px; flex-wrap: wrap; }
  #soc-chat.open .log:not(:empty) + .box { border-radius: 14px 14px 0 0; }
  #soc-chat.open .log { max-height: 34vh; border-radius: 0 0 14px 14px; border: 1px solid rgba(244,234,216,.14); border-top: 0; }
  #soc-chat .who { order: 5; width: 100%; padding: 0 0 2px; }
  #soc-chat .x { display: inline-block; }
}
@media (pointer: coarse) and (max-height: 500px) and (orientation: landscape) {   /* (a phone on its side: one row, and a short log) */
  #soc-chat.open .box { flex-wrap: nowrap; } #soc-chat.open .who { order: 0; width: auto; padding: 0; } #soc-chat.open .log { max-height: 22vh; }
}
`;

export class TextChat {
  constructor(S) {
    this.S = S; this.g = S.g; this.isOpen = false; this.lines = []; this.t = 0; this.renderKey = '';
    this.mine = { n: BURST, t: performance.now() };
    this.rx = new Map();                     // peerId -> { n, t, last, lastT, strikes }
    this.mutedIds = new Set();               // this session (peer ids change on every visit)
    this.mutedNames = this.loadMutes();      // name -> until (ms); survives reloads
    this.mode = ['near', 'private', 'off'].includes(localStorage.getItem('uiuc.chat')) ? localStorage.getItem('uiuc.chat') : 'near';
    this.build();
    S.mp.on('tx', (a, id, r) => this.receive(a, id, r));
  }
  // ------------------------------------------------------------------ UI
  build() {
    const el = this.el = document.createElement('div'); el.id = 'soc-chat';
    el.innerHTML = `<div class="log"></div><form class="box" autocomplete="off"><input class="in" maxlength="${MAX}" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" placeholder="Say something…"><span class="left"></span><span class="who"><i></i><span></span></span><button type="submit" class="soc-btn gold send">Send</button><button type="button" class="x" aria-label="Close chat">✕</button></form>`;
    this.g.hud.root.appendChild(el);
    this.log = el.querySelector('.log'); this.input = el.querySelector('.in'); this.who = el.querySelector('.who'); this.left = el.querySelector('.left');
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); this.send(); });
    el.querySelector('.x').addEventListener('click', () => this.close(false));
    // keys typed here never reach the game (Esc would open the menu, Backspace would quit a race...)
    this.input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.close(true); } });
    this.input.addEventListener('keyup', (e) => e.stopPropagation());
    this.input.addEventListener('input', () => { const n = [...this.input.value].length; this.left.textContent = n > MAX - 20 ? String(MAX - n) : ''; });
    this.log.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b && this.isOpen) this.toggleMute(b.dataset.id); });
  }
  // public campus with "Private rooms only" set, or chat off
  blocked() { return this.mode === 'off' || (this.mode === 'private' && !this.S.mp.code); }
  open() {
    if (this.isOpen || !this.S.playing()) return;
    if (this.mode === 'off') { this.g.hud.toast('Text chat is off', 'Turn it on in Settings › Online. Quick chat (X) still works.', 3500); return; }
    if (this.blocked()) { this.g.hud.toast('Private rooms only', 'Text chat is set to private rooms (Settings › Online). Quick chat (X) still works.', 3800); return; }
    if (this.S.chat.wheelOpen) this.S.chat.closeWheel(false);
    this.isOpen = true; this.el.classList.add('open');
    if (document.pointerLockElement) document.exitPointerLock();
    if (!localStorage.getItem('uiuc.chatRules')) { localStorage.setItem('uiuc.chatRules', '1'); this.system(`Chat is filtered${this.S.mp.code ? '' : ' and only players near you see it'}. Be kind, and never share personal info. ${isTouch ? 'Tap' : 'Click'} a name to mute someone.`); }
    this.updateWho(); this.render(true);
    this.input.focus({ preventScroll: true });
  }
  close(relock) {
    if (!this.isOpen) return;
    this.isOpen = false; this.el.classList.remove('open'); this.input.blur(); this.render(true);
    if (relock && !isTouch && this.g.state === 'play') { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
  }
  updateWho() {
    const S = this.S, mp = S.mp, P = this.g.player.pos; let n = 0, txt;
    if (!mp.enabled || !mp.room) txt = 'Offline: only you see this';
    else if (mp.code) { n = S.othersCount(); txt = n ? `Everyone in room ${mp.code}` : `Room ${mp.code}: just you`; }
    else { for (const [, r] of S.others()) if (r.pos.distanceTo(P) <= HEAR) n++; txt = n ? `${n} nearby can hear you` : 'Nobody within 100 m'; }
    this.who.lastChild.textContent = txt; this.who.classList.toggle('none', !n);
    this.input.placeholder = mp.code ? 'Message your room…' : 'Say something…';
  }
  // ------------------------------------------------------------------ sending
  take(b) { const now = performance.now(); b.n = Math.min(BURST, b.n + (now - b.t) / 1000 * RATE); b.t = now; if (b.n < 1) return false; b.n--; return true; }
  send() {
    const r = check(this.input.value);
    if (r.why === 'empty') { this.close(true); return; }
    if (!r.ok) { this.system(WHY[r.why]); this.input.select(); return; }           // keep the box open to fix it
    if (r.text === this.lastSent && performance.now() - this.lastSentT < 10000) { this.system('You just said that.'); return; }
    if (!this.take(this.mine)) { this.system('Slow down a little.'); return; }
    this.lastSent = r.text; this.lastSentT = performance.now();
    const t = r.text; this.S.mp.send('tx', t.slice(0, 64), t.slice(64, 128), t.slice(128, 192));
    this.S.chat.say('me', t); this.line('me', t);
    this.input.value = ''; this.left.textContent = '';
    this.close(true);
  }
  // ------------------------------------------------------------------ receiving
  peer(id) { let st = this.rx.get(id); if (!st) this.rx.set(id, st = { n: BURST, t: performance.now(), last: '', lastT: 0, strikes: 0 }); return st; }
  receive(a, id, r) {
    if (!r || this.blocked()) return;
    const parts = a.slice(0, 3).filter(x => typeof x === 'string');
    if (!parts.length || !this.take(this.peer(id))) return;
    const st = this.peer(id), res = check(parts.join(''));
    if (!res.ok) { if (res.why !== 'empty') this.strike(id, r); return; }   // a normal client never sends these
    if (this.isMuted(id)) return;
    if (res.text === st.last && performance.now() - st.lastT < 10000) return;
    st.last = res.text; st.lastT = performance.now();
    const d = r.pos.distanceTo(this.g.player.pos);
    if (!this.S.mp.code && d > HEAR) return;
    if (r.obj.visible) this.S.chat.say(id, res.text); else this.S.snd.pop();
    this.line(id, res.text, d);
  }
  strike(id, r) {
    const st = this.peer(id); st.strikes++;
    if (st.strikes >= 2 && !this.isMuted(id)) { this.mute(id); this.system(`Muted ${r.name || 'a player'} automatically: their messages broke the chat rules.`); }
  }
  // ------------------------------------------------------------------ mutes
  loadMutes() {
    let m = {}; try { m = JSON.parse(localStorage.getItem('uiuc.mutes') || '{}') || {}; } catch {}
    const now = Date.now(), out = {}; for (const k in m) if (m[k] > now) out[k] = m[k];
    return out;
  }
  saveMutes() { try { localStorage.setItem('uiuc.mutes', JSON.stringify(this.mutedNames)); } catch {} }
  nameKey(id) { const r = this.S.mp.peer(id), n = r && r.name; return n && n !== 'A visitor' ? n.toLowerCase() : null; }
  isMuted(id) { if (this.mutedIds.has(id)) return true; const k = this.nameKey(id); return !!(k && this.mutedNames[k] > Date.now()); }
  mute(id) {
    this.mutedIds.add(id); const k = this.nameKey(id);
    if (k) { this.mutedNames[k] = Date.now() + MUTE_DAYS * 864e5; this.saveMutes(); }
    this.S.chat.hideBubble(id); this.render(true);
  }
  unmute(id) { this.mutedIds.delete(id); const k = this.nameKey(id); if (k) { delete this.mutedNames[k]; this.saveMutes(); } this.render(true); }
  toggleMute(id) {
    if (this.S.isMe(id)) return;
    const n = this.S.name(id);
    if (this.isMuted(id)) { this.unmute(id); this.system(`Unmuted ${n}.`); }
    else { this.mute(id); this.system(`Muted ${n}. You won't see their messages. ${isTouch ? 'Tap' : 'Click'} the name again (or use the Online tab) to unmute.`); }
  }
  mutedCount() { return Object.keys(this.mutedNames).length + [...this.mutedIds].filter(id => !this.nameKey(id)).length; }
  unmuteAll() { this.mutedIds.clear(); this.mutedNames = {}; this.saveMutes(); this.render(true); }
  setMode(m) { this.mode = m; localStorage.setItem('uiuc.chat', m); if (this.blocked()) this.close(false); }
  // ------------------------------------------------------------------ the log
  line(id, text, d = 0) {
    this.lines.push({ id, me: this.S.isMe(id), name: this.S.name(id), text, d, t: performance.now() });
    if (this.lines.length > KEEP) this.lines.shift();
    this.render(true);
  }
  system(text) { this.lines.push({ sys: true, text, t: performance.now() }); if (this.lines.length > KEEP) this.lines.shift(); this.render(true); }
  render(force) {
    const now = performance.now(), open = this.isOpen;
    const age = (l) => now - l.t - (l.held || 0);
    const vis = this.lines.filter(l => l.sys || l.me || !this.isMuted(l.id));
    const show = open ? vis : vis.filter(l => age(l) < FADE * 1000).slice(-SHOWN);
    // re-render only when the set of lines (or which are fading) changes
    const key = open + '|' + show.map(l => l.t + (age(l) > (FADE - 1.2) * 1000 ? 'g' : '')).join(',');
    if (!force && key === this.renderKey) return; this.renderKey = key;
    this.log.innerHTML = show.map(l => {
      if (l.sys) return `<div class="ln sys">${esc(l.text)}</div>`;
      const gone = !open && age(l) > (FADE - 1.2) * 1000 ? ' gone' : '';
      if (l.me) return `<div class="ln me${gone}"><span class="nm self">${esc(l.name)}</span>${esc(l.text)}</div>`;
      return `<div class="ln${gone}"><button class="nm" data-id="${esc(l.id)}" style="color:${peerColor(l.id)}" title="Mute or unmute">${esc(l.name)}</button>${esc(l.text)}${l.d > 40 ? `<span class="d">${fmtD(l.d)}</span>` : ''}</div>`;
    }).join('');
    if (open) this.log.scrollTop = this.log.scrollHeight;
  }
  // ------------------------------------------------------------------ per frame
  tick(dt) {
    if (this.isOpen && this.g.state !== 'play') this.close(false);
    this.t -= dt; if (this.t > 0) return; this.t = 0.4;
    // (a line's time stands still while the log waits for room, for a while: then it is old news)
    if (!this.isOpen && this.g.hud.layout.waiting(this.el)) for (const l of this.lines) if ((l.held || 0) < HELD) l.held = (l.held || 0) + 400;
    if (this.isOpen) this.updateWho();
    this.render(false);
  }
}
