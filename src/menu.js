// Full-screen game menu in the style of big open-world games: tabs across the top (Map, Passport, Travel, Settings,
// Controls), Q/E or clicks to switch, Esc to resume. The title screen opens it with Travel, Settings and Controls only.
// Travel hands over to the place picker (title.js, the same one the title uses); Esc there comes back to the tab you were on.
import { MODES as WX_MODES } from './weather.js';
import { STARTS, shortName } from './spawns.js';
import { isTouch } from './config.js';
import { say } from './input.js';
import { NIGHT_VIS } from './env.js';
import { freeMouse, resumeMouse } from './mouse.js';

const TABS = [['map', 'Map'], ['journal', 'Passport'], ['travel', 'Travel'], ['settings', 'Settings'], ['controls', 'Controls']];
const TITLE_TABS = new Set(['travel', 'settings', 'controls']);

const CSS = `
#gmenu { position: fixed; inset: 0; z-index: 48; display: flex; flex-direction: column; font-family: var(--ui); color: var(--ink);
  background: radial-gradient(ellipse at 50% -10%, rgba(25,52,92,0.95), rgba(8,14,28,0.975) 72%);
  opacity: 0; pointer-events: none; transition: opacity 0.22s ease; }
#gmenu.open { opacity: 1; pointer-events: auto; }
.gm-top { display: flex; align-items: center; gap: 24px; padding: calc(18px + var(--sat)) 4vw 0; }
.gm-brand { font-family: var(--font); font-size: calc(26px * var(--s)); white-space: nowrap; letter-spacing: 0.01em; }
.gm-brand em { font-style: italic; opacity: 0.9; }
.gm-tabs { display: flex; gap: 4px; flex: 1; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.gm-tabs::-webkit-scrollbar { display: none; }
.gm-tab:first-child { margin-left: auto; } .gm-tab:last-child { margin-right: auto; }   /* centred when they fit, scrollable from the start when not */
.gm-tab { font-size: calc(14px * var(--s)); font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; padding: 12px 16px 15px; opacity: 0.55; position: relative; white-space: nowrap; transition: opacity 0.15s; }
.gm-tab:hover { opacity: 0.9; } .gm-tab.on { opacity: 1; }
.gm-tab.on::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 5px; height: 3px; border-radius: 3px; background: var(--gold); box-shadow: 0 0 14px rgba(201,163,92,0.75); }
.gm-qe { font-size: calc(12px * var(--s)); opacity: 0.55; white-space: nowrap; }
.gm-btn { font-weight: 700; font-size: calc(13px * var(--s)); letter-spacing: 0.12em; text-transform: uppercase; padding: 9px 16px; border-radius: 999px; border: 1px solid rgba(244,234,216,0.25); background: rgba(244,234,216,0.06); white-space: nowrap; transition: background 0.15s, border-color 0.15s; }
.gm-btn:hover { border-color: rgba(201,163,92,0.85); }
.gm-btn.gold { background: var(--gold); color: #0d1a30; border-color: var(--gold); }
.gm-btn.gold:hover { filter: brightness(1.08); }
#gmenu kbd { font-family: var(--ui); font-weight: 700; font-size: 0.86em; background: rgba(244,234,216,0.12); border: 1px solid rgba(244,234,216,0.28); border-bottom-width: 2px; border-radius: 6px; padding: 1px 7px; margin: 0 2px; }
.gm-btn.gold kbd { background: rgba(13,26,48,0.15); border-color: rgba(13,26,48,0.3); color: #0d1a30; }
.gm-rule { height: 1px; margin: 8px 4vw 0; background: linear-gradient(90deg, transparent, rgba(201,163,92,0.65), transparent); }
.gm-body { flex: 1; overflow: auto; padding: 24px 4vw 18px; }
.gm-inner { max-width: 1200px; margin: 0 auto; }
.gm-h { font-family: var(--font); font-weight: 400; font-size: calc(34px * var(--s)); margin: 0; }
.gm-sub { opacity: 0.72; margin: 4px 0 20px; font-size: calc(15px * var(--s)); }
.gm-foot { display: flex; justify-content: space-between; gap: 16px; padding: 10px 4vw calc(14px + var(--sab)); font-size: calc(13px * var(--s)); opacity: 0.85; border-top: 1px solid rgba(244,234,216,0.08); }
.gm-foot .live { color: #ffb27a; font-weight: 600; }
.gm-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 16px; align-items: start; }
.gm-card { background: rgba(244,234,216,0.05); border: 1px solid rgba(244,234,216,0.12); border-radius: 14px; padding: 16px 20px; }
.gm-card h3 { margin: 0 0 6px; font-size: calc(12px * var(--s)); font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #ffb27a; }
.gm-card .row { margin: 12px 0; }
.gm-card .row:has(.opts) { flex-direction: column; align-items: flex-start; gap: 8px; }
.gm-card .row:has(.opts) .opts { justify-content: flex-start; }
.gm-vol { display: flex; align-items: center; gap: 12px; }
.gm-mute { flex: none; width: calc(38px * var(--s)); height: calc(38px * var(--s)); border-radius: 50%; display: grid; place-items: center; background: var(--gold); border: 1px solid var(--gold); color: #0d1a30; transition: background 0.2s, color 0.2s; }
.gm-mute svg { width: 60%; height: 60%; } .gm-mute .sl { display: none; }
.gm-mute.off { background: rgba(244,234,216,0.05); border-color: rgba(244,234,216,0.3); color: rgba(244,234,216,0.85); } .gm-mute.off .sl { display: inline; }
.gm-mute.off + input { opacity: 0.4; }
.gm-note { font-size: calc(13px * var(--s)); opacity: 0.72; line-height: 1.45; margin-top: 6px; }
/* map */
.gm-map { display: flex; gap: 22px; align-items: flex-start; justify-content: center; }
.gm-map canvas { border-radius: 14px; border: 1px solid rgba(201,163,92,0.55); box-shadow: 0 16px 50px rgba(0,0,0,0.45); cursor: pointer; max-width: 100%; }
.gm-places { width: 280px; flex: none; display: flex; flex-direction: column; gap: 6px; }
.gm-place { text-align: left; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(244,234,216,0.12); background: rgba(244,234,216,0.04); font-size: calc(14.5px * var(--s)); display: flex; justify-content: space-between; gap: 10px; }
.gm-place:hover { border-color: rgba(201,163,92,0.8); background: rgba(201,163,92,0.12); }
.gm-place span { opacity: 0.6; font-size: 0.85em; white-space: nowrap; }
.gm-legend { display: flex; gap: 16px; flex-wrap: wrap; font-size: calc(13px * var(--s)); opacity: 0.85; margin-top: 10px; }
.gm-legend i { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
/* journal */
.gm-goals { list-style: none; margin: 0; padding: 0; }
.gm-goals li { display: flex; gap: 12px; align-items: flex-start; padding: 11px 4px; border-bottom: 1px solid rgba(244,234,216,0.08); font-size: calc(15.5px * var(--s)); line-height: 1.35; opacity: 0.78; }
.gm-goals li.done { opacity: 1; }
.gm-goals li b { flex: none; width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgba(244,234,216,0.4); display: inline-flex; align-items: center; justify-content: center; font-size: 13px; }
.gm-goals li.done b { background: var(--gold); border-color: var(--gold); color: #0d1a30; }
.gm-big { font-size: calc(40px * var(--s)); font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1; }
.gm-bar { height: 6px; border-radius: 6px; background: rgba(244,234,216,0.12); overflow: hidden; margin-top: 10px; }
.gm-bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--gold), #ff8a3d); border-radius: 6px; }
/* travel */
.gm-spots { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.gm-spots .spot { padding: 14px 16px; }
/* controls */
.gm-keys { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 4px 28px; }
.gm-key { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 10px 0; border-bottom: 1px solid rgba(244,234,216,0.08); font-size: calc(15.5px * var(--s)); }
.gm-key kbd { min-width: 30px; text-align: center; }
@media (max-width: 1500px) {
  .gm-top { gap: 16px; }
  .gm-tab { letter-spacing: 0.12em; padding: 12px 10px 15px; }
  .gm-tab.on::after { left: 9px; right: 9px; }
  .gm-qe { display: none; }
}
@media (max-width: 1180px) { .gm-brand { display: none; } }
.gm-top.tight { gap: 6px 14px; flex-wrap: wrap; justify-content: flex-end; }
.gm-top.tight .gm-tabs { order: 3; flex-basis: 100%; }
.gm-top.tight .gm-brand { margin-right: auto; }
@media (max-width: 760px) {
  .gm-brand, .gm-qe { display: none; }
  .gm-top { gap: 6px 10px; padding-left: 10px; padding-right: 10px; flex-wrap: wrap; justify-content: flex-end; }
  .gm-tabs { justify-content: flex-start; order: 3; flex-basis: 100%; }
  .gm-tab { padding: 12px 11px 15px; letter-spacing: 0.12em; }
  .gm-body { padding: 16px 12px; }
  .gm-map { flex-direction: column; align-items: center; } .gm-places { width: 100%; }
  .gm-cols { grid-template-columns: minmax(0, 1fr) !important; } .gm-card .gm-btn { white-space: normal; }   /* (0: a card is never wider than the phone, whatever is in it) */
  .gm-foot { flex-direction: column; gap: 4px; }
}
`;

// what Auto graphics is doing right now, in words
function autoNote(g) {
  const st = g.scaler.status(), name = { low: 'Low', medium: 'Medium', high: 'High' }[g.quality.key];
  if (!st.level) return `Auto: ${name} quality at full detail.`;
  return `Auto: ${name} quality, eased for a smooth frame rate (${st.active.slice(-2).join(', ')}).`;
}

export class GameMenu {
  constructor(game) {
    this.g = game; this.tab = 'map'; this.isOpen = false; this.title = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'gmenu';
    el.innerHTML = `<div class="gm-top"><div class="gm-brand">UIUC <em>Simulator</em></div><nav class="gm-tabs"></nav>
      <span class="gm-qe">${isTouch ? '' : '<kbd>Q</kbd><kbd>E</kbd> switch'}</span><button class="gm-btn gm-dress">Dress for class</button><button class="gm-btn gold gm-resume"></button></div>
      <div class="gm-rule"></div><div class="gm-body"><div class="gm-inner"></div></div><div class="gm-foot"><span class="gm-left"></span><span class="gm-right"></span></div>`;
    document.body.appendChild(el);
    this.$ = (s) => el.querySelector(s);
    this.$('.gm-resume').onclick = () => this.close();
    this.$('.gm-dress').onclick = () => this.dress();
    addEventListener('resize', () => this.fitTabs());
    addEventListener('keydown', (e) => {
      if (!this.isOpen || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }; // keep the HUD from reopening on the same key
      if (e.code === 'Escape') { stop(); this.close(); }
      else if (e.code === 'KeyQ' || e.code === 'KeyE') { stop(); const t = this.tabs(), i = t.indexOf(this.tab); this.show(t[(i + (e.code === 'KeyE' ? 1 : t.length - 1)) % t.length]); }
      else if (e.code === 'KeyM' || e.code === 'KeyJ' || e.code === 'Tab') { stop(); const want = e.code === 'KeyM' ? 'map' : 'journal'; if (this.tab === want) this.close(); else if (this.tabs().includes(want)) this.show(want); }
    }, true);
  }
  // other modules add tabs: addTab('quests', 'Quests', (root) => { ... }, { after: 'journal' })
  addTab(id, label, render, opts = {}) {
    if (TABS.some(t => t[0] === id)) return;
    const i = opts.after ? TABS.findIndex(t => t[0] === opts.after) + 1 : TABS.length;
    TABS.splice(i || TABS.length, 0, [id, label]); this['tab_' + id] = render;
    if (opts.title) TITLE_TABS.add(id);
  }
  // tabs go to their own row when they don't fit beside the buttons (never a silently clipped first tab)
  fitTabs() {
    const top = this.$('.gm-top'), bar = this.$('.gm-tabs'); if (!this.isOpen) return;
    top.classList.remove('tight');
    if (bar.scrollWidth > bar.clientWidth + 1) top.classList.add('tight');
  }
  tabs() { return TABS.map(t => t[0]).filter(t => !this.title || TITLE_TABS.has(t)); }
  open(tab) {
    const g = this.g;
    this.title = g.state === 'title' || g.state === 'custom';
    if (!this.isOpen) {
      freeMouse();
      this.prev = g.state; if (g.state === 'play') g.state = 'paused';
      this.isOpen = true; g.hud.modalOpen = true; this.el.classList.add('open'); this.fresh = true;
      clearInterval(this.footT); this.footT = setInterval(() => this.foot(), 1000);
    }
    this.$('.gm-resume').innerHTML = (this.title ? 'Back' : 'Resume') + say(' <kbd>Esc</kbd>', '');
    this.$('.gm-dress').style.display = this.title ? 'none' : '';   // (the title screen has its own button)
    this.show(this.tabs().includes(tab) ? tab : this.tabs()[0]);
  }
  // change clothes mid-game: off the bike or board and out of the Illini Suit first, so you see what you're wearing
  dress() {
    const g = this.g, P = g.player, G = g.gadgets;
    if (G && G.air && G.air.active && G.air.mode && G.air.mode !== 'roof') { g.hud.toast('Dress for class', 'Land first, then change.', 2400); this.close(); return; }
    this.close();
    if (P.riding) P.setBike(false);
    if (P.boarding) P.setBoard(false, true);
    const open = () => g.hud.openCustomize();
    if (G && G.suit && G.suit.on) {
      g.hud.toast('Illini Suit', `Suit off to change. ${say('Press R', 'Tap Suit')} to suit up again.`, 2600);
      G.setSuit(false);
      const wait = () => { if (G.suit.on || G.tf.busy) requestAnimationFrame(wait); else open(); };
      requestAnimationFrame(wait);
    } else open();
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false; this.g.hud.modalOpen = false; this.el.classList.remove('open'); clearInterval(this.footT);
    if (this.g.state === 'paused') { this.g.state = 'play'; resumeMouse(); }
  }
  show(tab) {
    this.from = this.fresh ? null : this.tab; this.fresh = false;   // the tab you came from (Travel returns to it)
    this.tab = tab;
    this.$('.gm-tabs').innerHTML = TABS.filter(([t]) => this.tabs().includes(t)).map(([t, l]) => `<button class="gm-tab ${t === tab ? 'on' : ''}" data-t="${t}">${l}</button>`).join('');
    this.$('.gm-tabs').querySelectorAll('.gm-tab').forEach(b => b.onclick = () => this.show(b.dataset.t));
    this.fitTabs();
    { const on = this.$('.gm-tab.on'), bar = this.$('.gm-tabs'); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; }
    const inner = this.$('.gm-inner'); inner.innerHTML = '';
    this['tab_' + tab](inner);
    this.$('.gm-body').scrollTop = 0;
    this.foot();
  }
  foot() {
    const g = this.g, st = g.stats && g.stats.data, wx = g.weather && g.weather.label();
    this.$('.gm-left').innerHTML = [g.env.real ? `Champaign now · ${g.env.timeLabel()}` : g.env.timeLabel(), wx && wx.replace(/^./, c => c.toUpperCase())].filter(Boolean).join(' · ');
    const bits = []; if (st && st.online) bits.push(`<span class="live">● ${st.online} playing now</span>`); if (st && st.total) bits.push(`${st.total.toLocaleString()} players so far`);
    this.$('.gm-right').innerHTML = bits.length ? bits.join(' · ') : 'illinoissimulator.com';
  }

  // ------------------------------------------------------------------ Map
  tab_map(root) {
    const g = this.g, hud = g.hud, M = hud.map;
    if (!this.view) this.view = { span: 2600 };
    const P0 = g.player.pos; this.view.cx = Math.max(-1400, Math.min(1500, P0.x)); this.view.cz = Math.max(-1600, Math.min(2200, P0.z));
    root.innerHTML = `<div class="gm-map"><div style="position:relative"><canvas width="1400" height="1400"></canvas>
      <div style="position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px"><button class="gm-btn gm-zin" style="padding:6px 13px;background:rgba(12,22,40,0.88);font-size:18px">+</button><button class="gm-btn gm-zout" style="padding:6px 13px;background:rgba(12,22,40,0.88);font-size:18px">−</button></div>
      ${g.share ? `<button class="gm-btn gm-share" style="position:absolute;left:12px;top:12px;display:inline-flex;align-items:center;gap:8px;padding:8px 15px 8px 12px;background:rgba(12,22,40,0.88)"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/></svg>Share this spot</button>` : ''}
      <div class="gm-legend"><span><i style="background:#ff5f05"></i>You</span><span><i style="background:#13294b;border:2px solid #ffb27a"></i>Other players</span><span><i style="background:#ff5f05;border-radius:2px;transform:rotate(45deg) scale(.8)"></i>Current goal</span><span style="opacity:.75">${isTouch ? 'Tap' : 'Click'} a place to travel there</span></div></div>
      <div class="gm-places"><h3 class="gm-card" style="margin:0;padding:10px 14px;font-size:calc(12px*var(--s));letter-spacing:.2em;text-transform:uppercase;color:#ffb27a;border:0;background:none">Landmarks</h3></div></div>`;
    const cv = root.querySelector('canvas'), c = cv.getContext('2d'), k = 1400 / M.S, P = g.player.pos;
    const avail = Math.max(320, Math.min(innerHeight - 250, innerWidth - (innerWidth > 760 ? 400 : 30)));
    cv.style.width = cv.style.height = avail + 'px';
    // the visible window: span metres across, centred on the player (kept on campus)
    const V = this.view, half = V.span / 2, mpp = V.span / 1400; // metres per canvas px
    const XY = (x, z) => [(x - (V.cx - half)) / mpp, (z - (V.cz - half)) / mpp];
    c.fillStyle = '#c9c2a8'; c.fillRect(0, 0, 1400, 1400);
    c.drawImage(M.cv, (V.cx - half - M.x0) * M.sx, (V.cz - half - M.z0) * M.sz, V.span * M.sx, V.span * M.sz, 0, 0, 1400, 1400);
    c.textAlign = 'center';
    const major = hud.places.filter(p => p.rank <= (V.span > 4000 ? 20 : 45));
    const taken = [];
    for (const p of major) {
      const [X, Y] = XY(p.x, p.z); if (X < 0 || Y < 0 || X > 1400 || Y > 1400) continue;
      const fs = p.rank <= 12 ? 30 : 23, w = p.name.length * fs * 0.55;
      if (taken.some(([a, b, cc, d]) => X - w / 2 < cc && X + w / 2 > a && Y - 8 - fs < d && Y - 8 > b)) { c.fillStyle = 'rgba(19,41,75,0.9)'; c.beginPath(); c.arc(X, Y, 3.5, 0, 6.3); c.fill(); continue; }
      taken.push([X - w / 2, Y - 8 - fs, X + w / 2, Y - 8]);
      c.fillStyle = 'rgba(19,41,75,0.9)'; c.beginPath(); c.arc(X, Y, 3.5, 0, 6.3); c.fill();
      c.font = `${p.rank <= 12 ? '700 30px' : '600 23px'} -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
      c.fillStyle = '#13294b'; c.strokeStyle = 'rgba(246,241,228,0.94)'; c.lineWidth = 6;
      c.strokeText(p.name, X, Y - 8); c.fillText(p.name, X, Y - 8);
    }
    if (g.mp) for (const r of g.mp.peers.values()) if (r.obj.visible) {
      const [X, Y] = XY(r.pos.x, r.pos.z);
      c.fillStyle = '#13294b'; c.beginPath(); c.arc(X, Y, 7, 0, 6.3); c.fill(); c.strokeStyle = '#ffb27a'; c.lineWidth = 2.5; c.stroke();
    }
    const goal = g.tracker && g.tracker.cur;
    if (goal) { const [X, Y] = XY(goal.x, goal.z); c.save(); c.translate(X, Y); c.rotate(Math.PI / 4); c.fillStyle = '#ff5f05'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.restore(); }
    { const [X, Y] = XY(P.x, P.z); c.save(); c.translate(X, Y); c.rotate(g.player.facing); c.fillStyle = '#ff5f05'; c.strokeStyle = '#fff'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 11); c.lineTo(0, 5); c.lineTo(-11, 11); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = '#13294b'; c.font = '13px -apple-system, Arial, sans-serif'; c.textAlign = 'right'; c.fillText('© OpenStreetMap contributors', 1390, 1390);
    // a link that starts a friend where you are (share.js: indoors, at the building's door)
    const sb = root.querySelector('.gm-share'); if (sb) sb.onclick = () => g.share.place(sb);
    root.querySelector('.gm-zin').onclick = () => { V.span = Math.max(900, V.span / 1.5); this.show('map'); };
    root.querySelector('.gm-zout').onclick = () => { V.span = Math.min(9000, V.span * 1.5); this.show('map'); };
    cv.onwheel = (e) => { e.preventDefault(); V.span = Math.max(900, Math.min(9000, V.span * (e.deltaY > 0 ? 1.25 : 0.8))); this.show('map'); };
    const go = (name) => { if (this.title) { this.close(); g.hud.startPlay(g.spawns.find(name)); } else { this.close(); g.spawns.travel(g.spawns.find(name)); } };
    cv.onclick = (e) => {
      const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 1400, my = (e.clientY - r.top) / r.height * 1400;
      let best = null, bd = 36; for (const p of major) { const [X, Y] = XY(p.x, p.z), d = Math.hypot(X - mx, Y - my); if (d < bd) { bd = d; best = p; } }
      if (best) go(best.name);
    };
    const list = root.querySelector('.gm-places');
    for (const p of major.filter(p => p.rank <= 16).sort((a, b) => a.rank - b.rank)) {
      const d = Math.hypot(p.x - P.x, p.z - P.z), b = document.createElement('button'); b.className = 'gm-place';
      b.innerHTML = `${shortName(p.name)}<span>${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'}</span>`;
      b.onclick = () => go(p.name); list.appendChild(b);
    }
  }

  // ------------------------------------------------------------------ Passport (the tab keeps its old id, 'journal': J, Tab
  // and refreshJournal still open it). passport.js draws it; if that ever fails, the plain journal below stands in.
  tab_journal(root) {
    const g = this.g;
    if (g.passport && g.passport.render) { try { g.passport.render(root, this); return; } catch (e) { console.error('passport failed', e); } }
    const A = g.activities, tmp = document.createElement('div'); tmp.innerHTML = A.journalHTML();
    const items = [...tmp.querySelectorAll('li')].map(li => ({ done: li.classList.contains('done'), text: li.textContent }));
    const n = items.filter(i => i.done).length, st = g.stats && g.stats.data, col = g.collect;
    const best = A.state.ppBest ? `${Math.floor(A.state.ppBest / 60)}:${String(Math.floor(A.state.ppBest % 60)).padStart(2, '0')} to spare` : 'Not yet';
    const goal = g.tracker && g.tracker.cur;
    root.innerHTML = `<h2 class="gm-h">Journal</h2><div class="gm-sub">Things to do around campus · ${n} of ${items.length} done</div>
      <div class="gm-cols" style="grid-template-columns: minmax(320px, 1.4fr) minmax(280px, 1fr)">
        <div class="gm-card"><h3>Goals</h3><ul class="gm-goals">${items.map(i => `<li class="${i.done ? 'done' : ''}"><b>${i.done ? '✓' : ''}</b><span>${i.text}</span></li>`).join('')}</ul></div>
        <div style="display:flex;flex-direction:column;gap:16px">
          ${goal ? `<div class="gm-card"><h3>Current goal</h3><div style="font-size:calc(18px*var(--s));font-weight:600;margin:6px 0 12px">${goal.label}</div><button class="gm-btn gm-next">Next goal ${isTouch ? '' : '<kbd>T</kbd>'}</button></div>` : ''}
          <div class="gm-card"><h3>Progress</h3><div class="gm-big">${n}<span style="font-size:.45em;opacity:.6"> / ${items.length}</span></div><div class="gm-bar"><i style="width:${Math.round(n / items.length * 100)}%"></i></div></div>
          <div class="gm-cols" style="grid-template-columns:1fr 1fr;gap:16px">
            <div class="gm-card"><h3>Block I</h3><div class="gm-big">${col ? col.count() : 0}<span style="font-size:.45em;opacity:.6"> / ${col ? col.total : 16}</span></div></div>
            <div class="gm-card"><h3>Overheard</h3><div class="gm-big">${Math.min(20, A.state.heard || 0)}<span style="font-size:.45em;opacity:.6"> / 20</span></div></div>
          </div>
          <div class="gm-card"><h3>Best passing period</h3><div style="font-size:calc(20px*var(--s));font-weight:600">${best}</div></div>
          ${st && st.total ? `<div class="gm-card"><h3>On campus</h3><div class="gm-big" style="color:#ffb27a">${st.online || 0}</div><div class="gm-note">playing right now · ${(st.total || 0).toLocaleString()} players so far</div></div>` : ''}
        </div></div>`;
    const nb = root.querySelector('.gm-next'); if (nb) nb.onclick = () => { g.tracker.cycle(); this.show('journal'); };
  }

  // ------------------------------------------------------------------ Travel
  tab_travel(root) {
    const g = this.g, S = g.spawns, last = S.last();
    if (g.title) {   // the picker: list, live camera fly-to, start inside
      const from = this.from && this.from !== 'travel' ? this.from : null;
      root.innerHTML = ''; this.close();
      g.title.openPicker({ back: from ? () => this.open(from) : null });
      return;
    }
    root.innerHTML = `<h2 class="gm-h">${this.title ? 'Where to start' : 'Travel'}</h2><div class="gm-sub">Pick a spot on campus${this.title ? ' to begin' : ''}.</div>
      <div class="gm-spots">${last ? `<button class="spot hi" data-last="1"><b>Where you left off</b><span>${last.name ? 'Near ' + String(last.name).replace(/[<>&]/g, '') : 'Your last spot'}</span></button>` : ''}
      ${STARTS.map(([n, d]) => `<button class="spot" data-n="${n}"><b>${shortName(n)}</b><span>${d}</span></button>`).join('')}
      <button class="spot" data-rand="1"><b>Surprise me</b><span>Somewhere on campus</span></button></div>`;
    root.querySelectorAll('.spot').forEach(b => b.onclick = () => {
      const s = b.dataset.last ? { x: last.x, z: last.z, yaw: last.yaw, name: last.name } : b.dataset.rand ? S.random() : S.find(b.dataset.n);
      this.close(); if (this.title) g.hud.startPlay(s); else S.travel(s);
    });
  }

  // ------------------------------------------------------------------ Settings
  tab_settings(root) {
    const room = this.g.social && this.g.social.room, guest = room ? room.hostName().replace(/[&<>"']/g, '') : '';   // (in a friends' room the sky is its host's)
    const g = this.g, env = g.env, q = localStorage.getItem('uiuc.quality') || 'auto';
    const chips = (id, opts, cur) => `<div class="opts" id="${id}">${opts.map(([v, l]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
    root.innerHTML = `<h2 class="gm-h">Settings</h2><div class="gm-sub">Changes apply right away${this.title ? '' : ' and are saved on this device'}.</div><div class="gm-cols">
      <div class="gm-card"><h3>Display</h3>
        <div class="row"><span>Text size</span>${chips('s-text', [['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Extra large']], localStorage.getItem('uiuc.text') || '1')}</div>
        <div class="row"><span>Quality</span>${chips('s-q', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], q)}</div>
        ${g.quality && g.quality.auto && g.scaler ? `<div class="gm-note" id="s-auto">${autoNote(g)}</div>` : ''}
        ${g.post && g.post.available ? `<div class="row"><span>Bloom and color</span>${chips('s-fx', [[1, 'On'], [0, 'Off']], g.post.fx ? 1 : 0)}</div>
        <div class="row"><span>Ambient shadows</span>${chips('s-ao', [[1, 'On'], [0, 'Off']], g.post.aoOn ? 1 : 0)}</div>` : ''}
        <div class="row"><span>Speed units</span>${chips('s-units', [['mph', 'mph'], ['kmh', 'km/h']], localStorage.getItem('uiuc.units') || 'mph')}</div>
        ${g.signs ? `<div class="row"><span>Signs over the games</span>${chips('s-signs', [[1, 'On'], [0, 'Off']], g.signs.on ? 1 : 0)}</div>` : ''}</div>
      ${g.install ? g.install.settingsCard() : ''}
      <div class="gm-card"><h3>Time and weather</h3>
        ${guest ? `<div class="gm-note" style="margin:0 0 8px">This room has the time and weather of ${guest}. Your own come back when you leave it.</div>` : ''}<div class="row"${guest ? ' inert style="opacity:.45"' : ''}><span>Clock</span>${chips('s-clock', [['real', 'Champaign now'], ['golden', 'Golden hour'], ['pass', 'Let it pass']], env.clockMode())}</div>
        <div class="row"${guest ? ' inert style="opacity:.45"' : ''}><span>Time of day</span><input type="range" id="s-time" min="0" max="23.95" step="0.05" value="${env.hour}"></div>
        <div class="row" style="align-items:flex-start${guest ? ';opacity:.45" inert' : '"'}><span>Weather</span>${chips('s-wx', WX_MODES, g.weather.mode)}</div>
        <div class="row"><span>Winter wind</span>${chips('s-wind', [[1, 'On'], [0, 'Off']], g.activities.windOn ? 1 : 0)}</div></div>
      <div class="gm-card"><h3>After dark</h3>
        <div class="row"><span>Night visibility</span>${chips('s-nv', Object.entries(NIGHT_VIS).map(([k, v]) => [k, v.label]), env.nightVis)}</div>
        <div class="row"><span>Your light</span>${chips('s-light', [[1, 'On at dusk'], [0, isTouch ? 'Only when I tap Light' : 'Only when I press L']], g.nightLight && g.nightLight.auto ? 1 : 0)}</div>
        <div class="gm-note">Natural keeps nights dark and moody; Bright lifts the shadows so you can always see where you're going. Your light is a clip-on lamp on foot and a headlight on the bike and the hoverboard${isTouch ? '' : ' (<kbd>L</kbd> turns it on and off)'}.</div></div>
      <div class="gm-card"><h3>Controls and camera</h3>
        <div class="row"><span>Look sensitivity</span><input type="range" id="s-sens" min="0.3" max="2.5" step="0.05" value="${g.input.sens}"></div>
        <div class="row"><span>Invert look</span>${chips('s-inv', [[0, 'Off'], [1, 'On']], g.input.invert ? 1 : 0)}</div>
        <div class="row"><span>Camera follows you</span>${chips('s-follow', [[1, 'On'], [0, 'Off']], g.rig.follow ? 1 : 0)}</div>
        <div class="row"><span>View on the bike</span>${chips('s-bars', [[0, 'From behind'], [1, 'Over the handlebars']], g.handlebar.want ? 1 : 0)}</div></div>
      <div class="gm-card"><h3>Audio</h3>
        <div class="row"><span>Sound</span>${chips('s-sound', [[1, 'On'], [0, 'Off']], g.activities.audio.muted ? 0 : 1)}</div>
        <div class="row"><span>Music</span><span class="gm-vol"><button id="s-musicon" class="gm-mute${g.music.off ? ' off' : ''}" aria-label="Music" aria-pressed="${!g.music.off}" title="Music on / off"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path class="sl" d="M3 3l18 18"/></svg></button><input type="range" id="s-music" min="0" max="1" step="0.05" value="${g.music.volume}"></span></div>
        <div class="row"><span>Sound effects</span><input type="range" id="s-vol" min="0" max="1" step="0.05" value="${g.activities.audio.volume}"></div></div>
      <div class="gm-card"><h3>Online</h3>
        <div class="row"><span>See other players</span>${chips('s-mp', [[1, 'On'], [0, 'Off']], g.mp.enabled ? 1 : 0)}</div>
        ${g.social && g.social.text ? `<div class="row" style="align-items:flex-start"><span>Text chat</span>${chips('s-chat', [['near', 'Nearby players'], ['private', 'Private rooms only'], ['off', 'Off']], g.social.text.mode)}</div>
        <div class="row"><span>Muted players</span><span id="s-muted" style="display:flex;gap:10px;align-items:center">${g.social.text.mutedCount() ? `${g.social.text.mutedCount()} <button class="chip" id="s-unmute">Unmute all</button>` : 'None'}</span></div>
        <div class="gm-note">Typed messages are filtered (no rude words, links, handles, phone numbers or addresses). On the public campus only players within 100 m see them. ${isTouch ? 'Tap' : 'Click'} a name in the chat to mute someone.</div>` : ''}
        <div class="gm-note">Players connect directly to each other (peer-to-peer), so other players can see your IP address. Turn this off to walk alone. The "playing now" count uses an anonymous random ID, nothing personal. Visits are counted by country and device with Cloudflare Web Analytics, without cookies.</div></div>
      <div class="gm-card"><h3>About</h3><div class="gm-note" style="margin:0"><b>UIUC Simulator</b> is made by <b>Victor Li</b>. Map data © OpenStreetMap contributors (ODbL). Live weather by Open-Meteo.com (CC BY 4.0). Unofficial fan project; not affiliated with the University of Illinois.</div></div>
    </div>`;
    const m = root;
    const bindChips = (id, fn) => m.querySelectorAll(`#${id} .chip`).forEach(b => b.onclick = () => { m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.v); });
    const setChip = (id, v) => m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.toggle('on', x.dataset.v === v));
    bindChips('s-text', (v) => { localStorage.setItem('uiuc.text', v); document.documentElement.style.setProperty('--s', v); });
    bindChips('s-q', (v) => { localStorage.setItem('uiuc.quality', v); g.hud.toast('Quality', 'Reload the page to apply.'); });
    if (g.post && g.post.available) { bindChips('s-fx', (v) => g.post.setEnabled(v === '1')); bindChips('s-ao', (v) => g.post.setAO(v === '1')); }
    bindChips('s-units', (v) => localStorage.setItem('uiuc.units', v));
    if (g.signs) bindChips('s-signs', (v) => g.signs.set(v === '1'));
    if (g.install) g.install.bindSettings(m);   // Add to Home Screen (src/install.js)
    bindChips('s-clock', (v) => { env.setClock(v); localStorage.setItem('uiuc.clock', v); m.querySelector('#s-time').value = env.hour; });
    bindChips('s-wx', (v) => {
      g.weather.set(v);
      if (v === 'live' && !env.real) { env.setClock('real'); localStorage.setItem('uiuc.clock', 'real'); setChip('s-clock', 'real'); m.querySelector('#s-time').value = env.hour; }
    });
    bindChips('s-wind', (v) => { g.activities.windOn = v === '1'; });
    bindChips('s-nv', (v) => env.setNightVis(v));
    bindChips('s-light', (v) => g.nightLight && g.nightLight.setAuto(v === '1'));
    bindChips('s-mp', (v) => g.mp.setEnabled(v === '1'));
    if (g.social && g.social.text) {
      bindChips('s-chat', (v) => g.social.text.setMode(v));
      const um = m.querySelector('#s-unmute'); if (um) um.onclick = () => { g.social.text.unmuteAll(); m.querySelector('#s-muted').textContent = 'None'; };
    }
    bindChips('s-inv', (v) => { g.input.invert = v === '1'; localStorage.setItem('uiuc.invert', v); });
    bindChips('s-follow', (v) => { g.rig.follow = v === '1'; localStorage.setItem('uiuc.follow', v); });
    bindChips('s-bars', (v) => g.handlebar.set(v === '1', false, true));
    bindChips('s-sound', (v) => { g.activities.audio.setMuted(v === '0'); });
    m.querySelector('#s-time').oninput = (e) => {
      if (env.real) { env.setClock('pass'); localStorage.setItem('uiuc.clock', 'pass'); setChip('s-clock', 'pass'); }
      env.setHour(+e.target.value);
    };
    m.querySelector('#s-sens').oninput = (e) => { g.input.sens = +e.target.value; localStorage.setItem('uiuc.sens', e.target.value); };
    m.querySelector('#s-vol').oninput = (e) => { g.activities.audio.setVolume(+e.target.value); };
    const mb = m.querySelector('#s-musicon'), showMusic = () => { mb.classList.toggle('off', g.music.off); mb.setAttribute('aria-pressed', String(!g.music.off)); };
    mb.onclick = () => { // one tap: background music off / on (sound effects keep playing)
      g.music.setOff(!g.music.off);
      if (!g.music.off && g.music.volume < 0.05) { g.music.setVolume(0.5); m.querySelector('#s-music').value = 0.5; }
      showMusic();
    };
    m.querySelector('#s-music').oninput = (e) => { // dragging the volume brings the music back on
      g.music.setVolume(+e.target.value);
      if (g.music.off && +e.target.value > 0) { g.music.setOff(false); showMusic(); }
    };
  }

  // ------------------------------------------------------------------ Controls
  tab_controls(root) {
    const K = isTouch
      ? [['Left thumb', 'Walk (push past the rim to run)'], ['Drag right side', 'Look around'], ['Pinch', 'Zoom the camera · all the way in on the bike: over the handlebars'], ['Hand', 'Enter, talk, sit, pick up: whatever the prompt says'], ['Jump', 'Jump, again as you land for higher ones, off a wall · bell on the bike'], ['Leap / Dive', 'A long leap at a run, a dive in the air (Wave becomes Leap and Dive)'], ['Up / Down', 'Climb / drop on the board (Jump and Throw become Up and Down)'], ['Walk / Bike / Board', 'Switch how you travel (the switch above the buttons; Walk becomes Land while flying)'], ['Throw', 'Throw the frisbee'], ['Wave', 'Wave to other players'], ['Snow / Throw', 'Snowball or frisbee (when available)'], ['Chat', 'Quick chat, emotes and typing a message'], ['Ping', 'Mark a spot for everyone'], ['Light', 'Your light on or off (it comes on by itself after dark)'], ['Map', 'Map and menu']]
      : [['W A S D', 'Move'], ['Shift', 'Run · boost'], ['Mouse', 'Look (click to capture, or drag)'], ['Wheel', 'Zoom the camera · all the way in on the bike: over the handlebars'], ['Space', 'Jump, again as you land for higher ones, off a wall · bike bell · climb on the board'], ['C', 'Long leap at a run · dive or stomp in the air · hold it and jump for a backflip · view over the handlebars on the bike · descend on the board'], ['E', 'Interact'], ['B', 'Bike on or off'], ['V', 'Hoverboard on or off'], ['R', 'Illini Suit · Boosted · off'], ['K', 'Pocket cannon'], ['L', 'Light on or off (comes on by itself after dark)'], ['F', 'Throw the frisbee'], ['H', 'Wave'], ['G', 'Throw a snowball · the frisbee'], ['Enter', 'Type a message · accept an invite'], ['X', 'Quick chat and emotes'], ['Z', 'Ping a spot'], ['N', 'Online: players, games, events'], ['T', 'Next goal'], ['M', 'Map'], ['J', 'Passport'], ['Q / E', 'Switch menu tabs'], ['Esc', 'Menu']];
    const gd = this.g.guide;
    root.innerHTML = `<h2 class="gm-h">Controls</h2><div class="gm-sub">${isTouch ? 'Touch controls' : 'Keyboard and mouse'}</div>
      ${gd && gd.replay ? `<div class="gm-card"><h3>Orientation</h3><div class="gm-note" style="margin:0 0 12px">UIUC 100, with June: the Illini Suit, a rooftop, your first win and a look through the telescope. About ten minutes, and 15 credit hours the first time.</div><button class="gm-btn gold gm-guide">${gd.run ? 'Start Orientation over' : gd.s.st === 'done' ? 'Take Orientation again' : 'Start Orientation'}</button></div>` : ''}
      <div class="gm-card"><div class="gm-keys">${K.map(([k, v]) => `<div class="gm-key"><span>${v}</span><span>${k.split(' / ').map(x => `<kbd>${x}</kbd>`).join(' ')}</span></div>`).join('')}</div></div>`;
    const gb = root.querySelector('.gm-guide'); if (gb) gb.onclick = () => { try { gd.replay(); } catch (e) { console.warn('guide', e); } };
  }
}
