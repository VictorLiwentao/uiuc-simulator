// The Online tab in the game menu (N): who's in your room and what they're doing (with "Go to"), games to start or
// join, the campus event schedule, and private rooms for friends (a code and a link that drops them into your room).
import { isTouch } from '../config.js';
import { newCode, cleanCode } from '../multiplayer.js';
import { esc, fmtD, peerColor } from './util.js';
import { qrSVG } from './qr.js';
import { COURSES, MODES } from './jobs.js';

export class Online {
  constructor(S) {
    this.S = S; this.g = S.g; this.course = 'quad'; this.mode = null; this.t = 0; this.keys = {};
    S.g.hud.menu.addTab('online', 'Online', (root) => this.render(root), { after: 'journal' });
  }
  menuOn() { const m = this.g.hud._menu; return m && m.isOpen && m.tab === 'online' ? m : null; }
  render(root) {
    const S = this.S, mp = S.mp;
    root.innerHTML = `<h2 class="gm-h">Online</h2><div class="gm-sub" id="soc-on-sub"></div>
      <div class="gm-cols" style="grid-template-columns: repeat(auto-fit, minmax(330px, 1fr))">
        <div class="gm-card soc-card"><h3>Play with friends</h3><div id="soc-on-room"></div></div>
        <div class="gm-card soc-card"><h3>Players here</h3><div id="soc-on-pl"></div></div>
        <div class="gm-card soc-card"><h3>Play together</h3><div id="soc-on-games"></div></div>
        <div class="gm-card soc-card"><h3>Campus events</h3><div id="soc-on-ev"></div></div>
        <div class="gm-card soc-card"><h3>Social controls</h3><div class="gm-keys" style="grid-template-columns:1fr">${(isTouch
          ? [['Snow / Throw', 'Throw a snowball (when it snows) or the frisbee'], ['Chat', 'Quick chat, emotes and typing'], ['Ping', 'Mark a spot for everyone'], ['Wave', 'Wave']]
          : [['Enter', 'Type a message · accept an invite · start your lobby'], ['X', 'Quick chat and emotes'], ['G', 'Throw a snowball (when it snows) or the frisbee'], ['Z', 'Ping where you look'], ['N', 'This menu'], ['H', 'Wave']]).map(([k, v]) => `<div class="gm-key"><span>${v}</span><span><kbd>${k}</kbd></span></div>`).join('')}</div></div>
      </div>`;
    this.keys = {};
    this.refresh(root, true);
  }
  refresh(root, all) {
    const S = this.S, mp = S.mp, $ = (s) => root.querySelector(s);
    const n = S.othersCount();
    const sub = `${mp.enabled ? (mp.room ? esc(mp.roomLabel()) : 'Connecting…') : 'Offline ("See other players" is off in Settings)'} · ${n ? `${n} other player${n > 1 ? 's' : ''} here` : 'nobody else here yet'} · peer-to-peer`;
    if (this.keys.sub !== sub) { this.keys.sub = sub; $('#soc-on-sub').innerHTML = sub; }
    this.set($('#soc-on-pl'), 'pl', this.playersHTML(), () => this.bindPlayers(root));
    this.set($('#soc-on-games'), 'games', this.gamesHTML(), () => this.bindGames(root));
    this.set($('#soc-on-ev'), 'ev', this.eventsHTML(), () => this.bindEvents(root));
    if (all) this.set($('#soc-on-room'), 'room', this.roomHTML(), () => this.bindRoom(root));
  }
  set(el, k, html, bind) { if (!el || this.keys[k] === html) return; this.keys[k] = html; el.innerHTML = html; bind(); }
  // ------------------------------------------------------------------ players
  playersHTML() {
    const S = this.S, P = this.g.player.pos, rows = [];
    for (const [id, r] of S.others()) rows.push({ id, r, d: Math.hypot(r.pos.x - P.x, r.pos.z - P.z) });
    rows.sort((a, b) => a.d - b.d);
    if (!rows.length) return `<div class="soc-empty">${S.mp.enabled ? "Nobody's here yet. Invite a friend: make a private room and send them the link." : 'Turn on "See other players" in Settings to meet people on campus.'}</div>
      ${S.mp.enabled ? `<div class="soc-opts"><button class="soc-btn gold" data-mk="1">Invite a friend</button></div>` : '<div class="soc-opts"><button class="soc-btn gold" data-mpon="1">Turn on multiplayer</button></div>'}`;
    return rows.map(({ id, r, d }) => `<div class="soc-pl"><div class="av" style="background:${peerColor(id)}">${esc((r.name || '?')[0].toUpperCase())}</div>
      <div class="nm"><b>${esc(r.name || 'A visitor')}</b><span>${S.text.isMuted(id) ? 'Muted · ' : ''}${esc(S.activity(id, r))} · ${fmtD(d)}${S.peerData(id).combo ? ` · best combo ${S.peerData(id).combo.toLocaleString('en-US')}` : ''}${r.ver >= 3 ? '' : r.ver >= 2 ? ' · older version (no typed chat)' : ' · older version'}</span></div>
      <button class="soc-btn soc-mute" data-mute="${esc(id)}" title="${S.text.isMuted(id) ? 'Unmute' : 'Mute their chat'}">${S.text.isMuted(id) ? 'Unmute' : 'Mute'}</button><button class="soc-btn" data-go="${esc(id)}">Go to</button></div>`).join('');
  }
  bindPlayers(root) {
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => this.goTo(b.dataset.go));
    root.querySelectorAll('[data-mute]').forEach(b => b.onclick = () => { this.S.text.toggleMute(b.dataset.mute); this.keys.pl = null; this.refresh(root); });
    const mk = root.querySelector('#soc-on-pl [data-mk]'); if (mk) mk.onclick = () => this.makeRoom();
    const on = root.querySelector('[data-mpon]'); if (on) on.onclick = () => { this.S.mp.setEnabled(true); this.keys = {}; this.refresh(root, true); };
  }
  goTo(id, quiet) {
    const S = this.S, r = S.mp.peer(id); if (!r) return;
    if (!quiet) this.g.hud.menu.close();
    const f = r.facing, x = r.pos.x - Math.sin(f) * 2.5 + Math.cos(f) * 1.2, z = r.pos.z + Math.cos(f) * 2.5 + Math.sin(f) * 1.2;
    S.travel(x, z, f, () => this.g.hud.toast(esc(r.name), r.boarding && r.pos.y > 3 ? "They're up on a hoverboard: press V to follow them up." : isTouch ? 'Say hi! Chat to type or for quick chat, Wave to wave.' : 'Say hi! Enter to type, X for quick chat, H to wave.', 3500));
  }
  // ------------------------------------------------------------------ games
  gamesHTML() {
    const S = this.S, J = S.jobs, L = J.lobby, G = J.game;
    let h = '';
    if (G) h += `<div class="soc-empty">You're in ${G.event ? `the ${G.kind === 'race' ? 'Hoverboard Rally' : 'Quad Tag'} event` : `a ${G.kind === 'race' ? 'race' : G.kind === 'tag' ? 'game of tag' : 'frisbee game'}`}.</div>${G.event ? '' : '<div class="soc-opts"><button class="soc-btn" data-quit="1">Leave game</button></div>'}`;
    else if (L) h += `<div class="soc-empty">In ${S.isMe(L.host) ? 'your' : esc(S.name(L.host)) + "'s"} lobby: ${esc(J.describe(L))} · ${L.roster.length} in.</div><div class="soc-opts">${S.isMe(L.host) ? '<button class="soc-btn gold" data-start="1">Start now</button>' : ''}<button class="soc-btn" data-leave="1">${S.isMe(L.host) ? 'Cancel lobby' : 'Leave lobby'}</button></div>`;
    const open = [...J.lobbies.values()].filter(x => !L || x.id !== L.id);
    if (open.length) h += `<div style="margin:8px 0 4px;font-weight:700;opacity:.8">Open games</div>` + open.map(x => `<div class="soc-ev"><span><b>${esc(S.name(x.host))}</b> · ${esc(J.describe(x))} · ${x.roster.length} in</span>${x.st === 'open' && !G ? `<button class="soc-btn gold" data-join="${esc(x.id)}">Join</button>` : '<span class="when">in progress</span>'}</div>`).join('');
    if (!G && !L) {
      const c = COURSES.find(x => x.id === this.course) || COURSES[0], mode = this.mode || c.mode;
      h += `<div style="margin:12px 0 4px;font-weight:700">Start a race</div>
        <div class="soc-opts">${COURSES.map(x => `<button class="chip ${x.id === c.id ? 'on' : ''}" data-course="${x.id}">${x.name}</button>`).join('')}</div>
        <div class="gm-note" style="margin:2px 0 6px">${esc(c.blurb)} · ${fmtD(J.courseLength(c, mode))}</div>
        <div class="soc-opts">${Object.keys(MODES).map(m => `<button class="chip ${m === mode ? 'on' : ''}" data-mode="${m}">${m === 'foot' ? 'On foot' : m === 'bike' ? 'Bike' : 'Hoverboard'}</button>`).join('')}</div>
        <div class="soc-opts"><button class="soc-btn gold" data-new="race">Open race lobby</button></div>
        <div style="margin:12px 0 4px;font-weight:700">Right here</div>
        <div class="soc-opts"><button class="soc-btn" data-new="tag">Start tag</button><button class="soc-btn" data-new="fris">Start frisbee catch</button></div>
        <div class="gm-note">Everyone in your room gets an invite and can join from anywhere.${S.othersCount() ? '' : ' Nobody else is here yet: races work solo (a time trial), tag and frisbee need a friend.'}</div>`;
    }
    return h;
  }
  bindGames(root) {
    const S = this.S, J = S.jobs, q = (s) => root.querySelectorAll(s), again = () => { this.keys.games = null; this.refresh(root); };
    q('[data-course]').forEach(b => b.onclick = () => { this.course = b.dataset.course; this.mode = null; again(); });
    q('[data-mode]').forEach(b => b.onclick = () => { this.mode = b.dataset.mode; again(); });
    q('[data-new]').forEach(b => b.onclick = () => {
      const k = b.dataset.new; const c = COURSES.find(x => x.id === this.course) || COURSES[0];
      this.g.hud.menu.close(); J.create(k, k === 'race' ? `${c.id}:${this.mode || c.mode}` : '');
    });
    q('[data-join]').forEach(b => b.onclick = () => { this.g.hud.menu.close(); J.join(b.dataset.join); });
    q('[data-quit]').forEach(b => b.onclick = () => { J.quit(); again(); });
    q('[data-leave]').forEach(b => b.onclick = () => { J.leave(); again(); });
    q('[data-start]').forEach(b => b.onclick = () => { this.g.hud.menu.close(); J.start(); });
  }
  // ------------------------------------------------------------------ events
  eventsHTML() {
    const E = this.S.events, now = this.S.now();
    return E.schedule(4).map(({ ev, start, live, slot }) => {
      const mins = Math.max(0, Math.round((start - now) / 60000)), at = new Date(start - this.S.offset).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const when = live ? 'Live now' : mins < 1 ? 'Starting' : `in ${mins} min · ${at}`;
      const soon = live || start - now < 5 * 60000;
      return `<div class="soc-ev ${live ? 'live' : ''}"><span>${ev.icon} <b>${ev.name}</b><br><span style="opacity:.7;font-size:.9em">${ev.where}</span></span><span style="display:flex;gap:10px;align-items:center"><span class="when">${when}</span>${soon ? `<button class="soc-btn ${live ? 'gold' : ''}" data-evgo="${slot}">Go</button>` : ''}</span></div>`;
    }).join('') + `<div class="gm-note">Every 15 minutes a 3-minute event starts for everyone online at the same moment.</div>`;
  }
  bindEvents(root) {
    root.querySelectorAll('[data-evgo]').forEach(b => b.onclick = () => { const s = this.S.events.schedule(4).find(x => String(x.slot) === b.dataset.evgo); if (s) { this.g.hud.menu.close(); this.S.events.goThere(s.ev, s.slot); } });
  }
  // ------------------------------------------------------------------ private rooms
  roomHTML() {
    const mp = this.S.mp;
    if (mp.code) return `<div class="soc-inv"><div class="qr">${qrSVG(mp.inviteLink())}</div><div><div class="gm-note" style="margin:0">Your room</div><div class="soc-code">${esc(mp.code)}</div>
      <div class="soc-opts"><button class="soc-btn gold" data-copy="1">${navigator.share && isTouch ? 'Send the link' : 'Copy the link'}</button></div></div></div>
      <div class="gm-note">Send the link, or have a friend point their phone at the square. They start right next to you, under the same sky. Up to 16 people; only with the code.</div>
      <div class="soc-opts"><button class="soc-btn" data-pub="1">Back to the public campus</button></div>
      <div style="margin:12px 0 6px;font-weight:700">Another room?</div>
      <div class="soc-opts" style="align-items:center"><input class="soc-in" maxlength="6" placeholder="CODE" autocomplete="off" spellcheck="false"><button class="soc-btn" data-joincode="1">Join room</button><button class="soc-btn" data-mk="1">New room</button></div>`;
    return `<div class="soc-opts" style="margin-top:0"><button class="soc-btn gold" data-mk="1">Invite a friend</button></div>
      <div class="gm-note" style="margin:0 0 8px">One tap makes a room of your own and ${navigator.share && isTouch ? 'opens your messages with' : 'copies'} the link. Whoever opens it starts right next to you.</div>
      <div style="margin:12px 0 6px;font-weight:700">Have a code?</div>
      <div class="soc-opts" style="align-items:center"><input class="soc-in" maxlength="6" placeholder="CODE" autocomplete="off" spellcheck="false"><button class="soc-btn" data-joincode="1">Join room</button></div>
      <div class="gm-note">Players connect directly to each other (peer-to-peer), so people in your room can see your IP address.</div>`;
  }
  bindRoom(root) {
    const S = this.S, mp = S.mp, el = root.querySelector('#soc-on-room'), again = () => { this.keys = {}; this.refresh(root, true); };
    const mk = el.querySelector('[data-mk]'); if (mk) mk.onclick = () => { this.makeRoom(); again(); };
    const cp = el.querySelector('[data-copy]'); if (cp) cp.onclick = () => this.share();
    const pub = el.querySelector('[data-pub]'); if (pub) pub.onclick = () => { mp.setRoom(null); this.g.hud.toast('Public campus', 'Back in the public campus room.', 2500); again(); };
    const jc = el.querySelector('[data-joincode]'), inp = el.querySelector('.soc-in');
    if (inp) inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') jc.click(); });
    if (jc) jc.onclick = () => {
      const c = cleanCode(inp.value); if (!c) { this.g.hud.toast('Room code', 'Codes are 4 to 6 letters and numbers, like K7PQX.', 3000); return; }
      if (!mp.enabled) mp.setEnabled(true);
      mp.setRoom(c); this.S.room.expect('code'); this.g.hud.toast('Room ' + c, 'Looking for your friends…', 3500); again();
    };
  }
  makeRoom() {
    const mp = this.S.mp, code = newCode();
    if (!mp.enabled) mp.setEnabled(true);
    mp.setRoom(code);
    this.share(); const m = this.g.hud._menu; if (m && m.isOpen) m.show('online'); else this.g.hud.menu.open('online');
  }
  async share() {
    const mp = this.S.mp, link = mp.inviteLink();
    try {
      if (navigator.share && isTouch) { await navigator.share({ title: 'UIUC Simulator', text: `Walk campus with me! Room ${mp.code}`, url: link }); return; }
      await navigator.clipboard.writeText(link); this.g.hud.toast('Link copied', 'Paste it to a friend. They start right next to you.', 3400);
    } catch { this.g.hud.toast('Your link', esc(link), 6000); }
  }
  tick(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = 1;
    const m = this.menuOn(); if (!m) return;
    const root = m.$('.gm-inner'); if (root && root.querySelector('#soc-on-pl')) this.refresh(root);
  }
}
