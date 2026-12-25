// Reasons to come back every week: the weekly race boards and the Hall Cup (src/compete/rules.js has the rules, the
// stats server keeps the boards and the cup: workers/stats/src/boards.js, cup.js).
//  · Race boards: a finished race goes to the server (races.js asks postRun), which answers where it places this week;
//    the results card says so. Every course's board (top ten, your own rank, last week's winner) is in the Hall Cup
//    tab, in the Games tab's race cards, and on a small panel when you stand on a start pad.
//  · Hall Cup: pick a side (a college, or Visitors, Alumni and Friends). Credit hours you earn (progress.js) are tallied
//    here and reported about once a minute; the server caps a day's worth and ranks sides by study hours per player.
//    Standings: the Hall Cup tab, the passport, and a small card on the title screen.
// Nothing shows until the server has answered once (a copy that doesn't read it, api.js, or no server: nothing at all).
// Saved in localStorage: uiuc.cup { side, base (study hours already tallied), pend (tallied, not yet reported), next
// (when the side may change again), asked (the one-time invitation to pick a side) } and uiuc.boardname ('0': race as
// "A visitor").
import { API, REPORT, READ } from '../api.js';
import { SIDES, SIDE, CUP } from './rules.js';
import { CSS, CUP_ICON, FLAG, disc, ordinal, who, ch1, weekLabel, left, dayName, boardRows, sideRow, pickGrid, lastWeek, nameNote, cupNote, padHint, ranks } from './view.js';
import { studyHours } from './rules.js';
import { COURSES, MODES, modeOf, netId } from '../fun/races.js';
import { fmtTime, esc } from '../fun/ui.js';
import { isTouch } from '../config.js';

const SAVE = 'uiuc.cup', SHOW = 'uiuc.boardname';
const READ_EVERY = 120;   // seconds between reads of the boards and the cup while playing
const SEND_EVERY = 60;    // seconds between credit-hour reports
const PAD_R = 7;          // metres from a start pad where its board shows
const r2 = (v) => Math.round(v * 100) / 100;

// one request to the stats server: { ok, status, d } or null (offline, blocked, too slow)
async function call(path, body, ms = 6000) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(API + path, body === undefined ? { cache: 'no-store', signal: ac.signal } : { method: 'POST', body: JSON.stringify(body), signal: ac.signal });
    let d = null; try { d = await r.json(); } catch { /* not JSON */ }
    return { ok: r.ok, status: r.status, d };
  } catch { return null; } finally { clearTimeout(to); }
}

export class Compete {
  constructor(game) {
    this.g = game; this.board = null; this.cup = null; this.up = false; this.busy = false;
    this.readT = READ_EVERY; this.sendT = SEND_EVERY; this.tallyT = 0; this.padT = 0; this.playT = 0; this.titleT = 0; this.pad = null; this.sel = null; this.picking = false; this.showAll = false; this.lastRank = 0;
    this.s = this.load();
    try { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); } catch { /* no styles */ }
    if (!READ) return;   // (a copy that doesn't read the server shows none of this)
    this.refresh();
    addEventListener('pagehide', () => this.flush(true));
  }
  load() {
    const d = { side: null, base: null, pend: 0, next: 0, asked: false };
    try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s && typeof s === 'object') { const o = { ...d, ...s }; if (!Object.hasOwn(SIDE, o.side)) o.side = null; if (!(o.pend >= 0)) o.pend = 0; return o; } } catch { /* corrupt: start over */ }
    return d;
  }
  save() { try { localStorage.setItem(SAVE, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  id() { const S = this.g.stats; let id = S && S.id; if (!id) try { id = localStorage.getItem('uiuc.sid'); } catch { /* none */ } return id || ''; }
  nameOn() { try { return localStorage.getItem(SHOW) !== '0'; } catch { return true; } }
  ch() { const F = this.g.fun; return F && F.s ? studyHours(F.s.earned || 0) : 0; }

  // ------------------------------------------------------------------ the server
  // read both boards and the cup (with this browser's id, on a copy that reports, so the answers include its own)
  // (cupOnly: just the cup, after a report of study hours. A read asked for during another waits for it)
  async refresh(cupOnly) {
    if (!READ || this.gone) return;
    if (this.busy) { this.again = this.again === false || !cupOnly ? false : true; return; }   // (again: false = both, true = the cup)
    this.busy = true; this.again = null;
    const id = REPORT ? this.id() : '';
    const [b, c] = await Promise.all([cupOnly ? null : call('/board', id ? { id } : undefined), call('/cup', id ? { id } : undefined)]);
    this.busy = false;
    if (this.again !== null) { const a = this.again; setTimeout(() => this.refresh(a), 0); }
    let got = false;
    if (b && b.ok && b.d && b.d.courses) { this.board = b.d; got = true; }
    if (c && c.ok && c.d && Array.isArray(c.d.sides)) { this.cup = c.d; got = true; this.syncMe(c.d.me); }
    if (!got) { if (b && b.status === 404 && c && c.status === 404) this.gone = true; return; }   // (a server from before the boards: stop asking)
    this.readAt = performance.now();
    if (!this.up) { this.up = true; this.mount(); }
    this.paint();
  }
  // what the server knows about this browser's side, against what the game remembers
  syncMe(me) {
    if (!REPORT || me === undefined) return;
    if (me === null) { if (this.s.side) call('/cup/side', { id: this.id(), side: this.s.side }); return; }   // (forgotten: pick it again, free)
    if (me.side !== this.s.side && Object.hasOwn(SIDE, me.side)) { this.s.side = me.side; this.s.base = this.ch(); }
    this.s.next = me.next || 0; this.save();
  }
  // your hours this week and today: the server's count plus what's tallied and not yet reported (within today's cap)
  mine() {
    const me = (this.cup && this.cup.me) || {}, today = me.today || 0, add = Math.min(this.s.pend || 0, Math.max(0, CUP.dayCap - today));
    return { week: (me.week || 0) + add, today: today + add };
  }
  myRow() { const C = this.cup; return C && this.s.side ? C.sides.find(r => r.id === this.s.side) : null; }
  // a finished race: to the server for the ghosts and this week's board. A promise of its answer, or null
  postRun(c, r, t) {
    if (!REPORT) return null;
    const id = this.id(); if (!id) return null;
    const body = JSON.stringify({ id, mode: r.mode, t, rec: r.rec, n: this.nameOn() && this.g.mp ? this.g.mp.name : '' });
    return (async () => {
      try {
        let res = await fetch(`${API}/board/${netId(c)}`, { method: 'POST', body });
        if (res.status === 404) { fetch(`${API}/ghost/${netId(c)}`, { method: 'POST', body }).catch(() => {}); return null; }   // (a server from before the boards)
        const d = res.ok ? await res.json() : null;
        if (d && d.week && this.board && this.board.courses[netId(c)]) { this.board.courses[netId(c)].me = { t: d.week.t, rank: d.week.rank }; this.refresh(); }
        return d && d.week ? d : null;
      } catch { return null; }
    })();
  }
  // pick or change side
  async pick(side) {
    const g = this.g;
    if (!REPORT || !Object.hasOwn(SIDE, side)) return false;
    if (this.s.side && this.s.pend >= 0.05) await this.flush();   // (what you earned so far counts for the side you earned it on)
    const r = await call('/cup/side', { id: this.id(), side });
    if (!r) { g.hud.toast('Hall Cup', 'Couldn\'t reach the Hall Cup just now. Try again in a moment.', 4000); return false; }
    if (r.status === 429 && r.d && r.d.next) { this.s.next = r.d.next; this.save(); g.hud.toast('Hall Cup', `You can change side again on ${dayName(r.d.next)}.`, 4500); return false; }
    if (!r.ok || !r.d) { g.hud.toast('Hall Cup', 'That didn\'t work. Try again in a moment.', 4000); return false; }
    const was = this.s.side;
    this.s.side = side; this.s.base = this.ch(); this.s.pend = 0; this.s.next = r.d.next || 0; this.s.asked = true; this.save();
    if (this.cup) this.cup.me = { side, week: r.d.week || 0, today: r.d.today || 0, next: this.s.next };
    g.hud.toast('Hall Cup', `${was ? 'You switched to' : 'You\'re playing for'} ${esc(SIDE[side].short)}. Study hours you earn now count for it.`, 5000);
    this.lastRank = 0;
    this.refresh();
    return true;
  }
  // report the study hours tallied since the last report (leaving: sendBeacon, and the tally is spent either way)
  async flush(leaving) {
    const s = this.s; if (!REPORT || !this.up || !s.side || s.pend < 0.05) return;
    const ch = r2(Math.min(s.pend, CUP.maxAdd)), body = { id: this.id(), side: s.side, ch };
    if (leaving) { try { if (navigator.sendBeacon(API + '/cup/add', JSON.stringify(body))) { s.pend = r2(s.pend - ch); this.save(); } } catch { /* gone anyway */ } return; }
    const r = await call('/cup/add', body);
    if (!r || !r.d) return;                                    // (offline: kept for the next report)
    if (r.ok) {
      s.pend = Math.max(0, r2(s.pend - ch)); this.save();
      if (this.cup) this.cup.me = { side: r.d.side, week: r.d.week, today: r.d.today, next: r.d.next || 0 };
      if (r.d.side && r.d.side !== s.side) { s.side = r.d.side; this.save(); }
      if (r.d.added > 0) this.refresh(true);   // (the standings with these hours in them)
    } else if (r.status === 400) { s.pend = 0; this.save(); }   // (refused: not worth sending again)
  }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    if (!READ) return;
    const g = this.g, playing = g.state === 'play';
    if (playing) this.playT += dt;
    // tally study hours for your side (spending acorns never lowers them; a reset save starts the tally again)
    if ((this.tallyT -= dt) <= 0) {
      this.tallyT = 1;
      const s = this.s;
      if (s.side) {
        const c = this.ch();
        if (s.base == null || c < s.base) { s.base = c; this.save(); }
        else if (c - s.base >= 0.01) { s.pend = Math.min(CUP.dayCap, r2(s.pend + c - s.base)); s.base = c; this.save(); }
      }
    }
    if (!document.hidden && (this.readT -= dt) <= 0) { this.readT = playing || g.state === 'title' ? READ_EVERY : READ_EVERY * 2; this.refresh(); }
    if (!this.up) return;
    if ((this.sendT -= dt) <= 0) { this.sendT = SEND_EVERY; this.flush(); }
    if ((this.padT -= dt) <= 0) { this.padT = 0.25; this.padPanel(); }
    if ((this.titleT -= dt) <= 0) { this.titleT = 1; this.paintTitle(); }
    // the one invitation to pick a side: a few minutes into play, once ever
    const S = g.social;
    if (REPORT && !this.s.side && !this.s.asked && !this.asking && this.cup && this.playT > 240 && playing && S && S.card && !(S.busy && S.busy()) && !(g.fun && g.fun.races && g.fun.races.run)) {
      this.asking = true;   // (asked once it has been on the screen: it may have to wait its turn)
      S.card({ id: 'hallcup', onShow: () => { this.s.asked = true; this.save(); }, kicker: 'Hall Cup', title: 'Pick your college', text: 'Study hours you earn count for its side in this week\'s Hall Cup. Visitors and alumni have a side too.', yes: 'Choose', no: 'Later', onYes: () => g.hud.menu.open('cup'), ttl: 16, prio: 0 });
    }
  }

  // ------------------------------------------------------------------ once the server has answered
  mount() {
    const g = this.g, menu = g.hud && g.hud.menu;
    if (menu && menu.addTab) menu.addTab('cup', 'Hall Cup', (root) => this.render(root), { after: 'games', title: true });
    // the passport: your side this week (not part of campus completion)
    const P = g.passport;
    if (P && P.add) P.add({ id: 'cup', title: 'Hall Cup', short: 'Hall Cup', icon: CUP_ICON.replace(/ stroke="currentColor"| stroke-width="[^"]*"| fill="none"/g, ''), ink: '#9a7420', count: false,
      total: () => CUP.dayCap, done: () => Math.floor(this.mine().today), view: () => this.passportPage() });
    // the pad's board
    const el = this.padEl = document.createElement('div'); el.id = 'hc-pad'; el.setAttribute('role', 'button');
    el.addEventListener('click', (e) => { e.stopPropagation(); if (this.pad) this.openBoard(this.pad); });
    (g.hud && g.hud.root ? g.hud.root : document.body).appendChild(el);
  }
  paint() {
    const m = this.g.hud && this.g.hud.menu;
    if (m && m.isOpen && m.tab === 'cup' && !(document.activeElement && document.activeElement.id === 'hc-name')) this.rerender();   // (never under someone typing)
    if (this.pad) this.padPanel(true);
    this.paintTitle(true);
    // your side moved up the standings: a quiet word (while playing, not in a menu)
    const r = this.myRow();
    if (r && r.rank) {
      if (this.lastRank && r.rank < this.lastRank && this.g.state === 'play') this.g.hud.toast('Hall Cup', `${esc(SIDE[r.id].short)} ${r.rank === 1 ? 'leads the Hall Cup this week!' : `is up to ${ordinal(r.rank)} this week.`}`, 4500, { ambient: true });
      this.lastRank = r.rank;
    }
  }
  rerender() {
    const m = this.g.hud.menu, b = m.$('.gm-body'), y = b ? b.scrollTop : 0, inner = m.$('.gm-inner');
    if (!inner) return; this.render(inner); if (b) b.scrollTop = y;
  }
  openBoard(course) {
    const m = this.g.hud.menu;
    if (m.isOpen) m.show('cup'); else m.open('cup');
    requestAnimationFrame(() => { const el = m.$('#hc-b-' + course); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); } });
  }

  // ------------------------------------------------------------------ the tab
  render(root) {
    const g = this.g, C = this.cup, B = this.board;
    if (performance.now() - (this.readAt || 0) > 20000) this.refresh();   // (opening the tab reads fresh standings)
    const mine = this.s.side, myRow = this.myRow(), me = this.mine();
    const rows = C ? C.sides : [], live = rows.filter(r => r.n > 0), quiet = rows.filter(r => !r.n);
    const shown = this.showAll ? rows : live.length ? [...live, ...quiet.filter(r => r.id === mine)] : quiet.filter(r => r.id === mine);
    const W = C || B || {};
    const can = !this.s.next || this.s.next <= Date.now();
    const youCard = !C ? '' : mine && !this.picking ? `<div class="gm-card"><h3>Your side</h3>
        <div class="hc-you">${disc(mine, true)}<div class="nm"><b>${esc(SIDE[mine].name)}</b><span>${myRow && myRow.rank ? `${ordinal(myRow.rank)} of ${live.length} side${live.length > 1 ? 's' : ''} this week` : 'No study hours for it yet this week'}</span></div></div>
        <div class="hc-stats"><div class="hc-stat"><b>${ch1(me.week)}</b><span>Your hours this week</span></div><div class="hc-stat"><b>${ch1(me.today)}<small style="font-size:.55em;opacity:.6"> / ${CUP.dayCap}</small></b><span>Today</span></div></div>
        <div class="gm-bar"><i style="width:${Math.min(100, me.today / CUP.dayCap * 100).toFixed(1)}%"></i></div>
        <div class="gm-note">${REPORT ? `Keep playing: quests, races, the Illini Suit, squirrels and everything else that earns acorns earns study hours for ${esc(SIDE[mine].short)}.` : 'Study hours count on illinoissimulator.com.'}</div>
        <div class="hc-acts">${REPORT ? (can ? '<button class="gm-btn" data-change>Change side</button>' : `<span class="gm-note" style="margin:0">You can change side again on ${dayName(this.s.next)}.</span>`) : ''}</div></div>`
      : `<div class="gm-card"><h3>${mine ? 'Change side' : 'Pick your side'}</h3>
        <div class="gm-note" style="margin-top:2px">${mine ? `Credit hours you already earned stay with ${esc(SIDE[mine].short)}. After a change, the next one has to wait a week.` : 'Your college, or Visitors, Alumni and Friends. You can change your mind once now, and after that once a week.'}</div>
        ${pickGrid(mine, this.sel)}
        <div class="hc-join">${REPORT ? `<button class="gm-btn gold" data-join ${this.sel ? '' : 'disabled style="opacity:.45"'}>${this.sel ? `Join ${esc(SIDE[this.sel].short)}` : 'Choose a side above'}</button>${mine ? '<button class="gm-btn" data-cancel>Keep my side</button>' : ''}` : '<span class="gm-note">Picking a side works on illinoissimulator.com.</span>'}</div></div>`;
    const stand = !C ? '' : `<div class="gm-card"><h3>Standings · ${esc(weekLabel(C.week))}</h3>
      ${shown.length ? shown.map(r => sideRow(r, mine, r.rank)).join('') : '<div class="gm-note" style="font-size:calc(15px*var(--s));opacity:.85;margin:10px 0">No study hours yet this week. The first side to score leads the cup.</div>'}
      ${quiet.length && (live.length || this.showAll) ? `<button class="gm-btn hc-more" data-all>${this.showAll ? 'Only sides with players' : `Show all ${rows.length} sides`}</button>` : !live.length && !this.showAll ? `<button class="gm-btn hc-more" data-all>Show all ${rows.length} sides</button>` : ''}
      <div class="gm-note" style="margin-top:12px">${cupNote()}</div></div>`;
    const lw = C && C.last;
    const lastCard = lw && lw.win ? `<div class="gm-card"><h3>Last week's cup · ${esc(weekLabel(lw.week).replace('Week of ', ''))}</h3>
      ${lw.sides.slice(0, 3).map((r, i) => `<div class="hc-row${i === 0 ? ' first' : ''}" title="${esc(SIDE[r.id].name)}"><span class="rk">${i === 0 ? CUP_ICON.replace('<svg', '<svg style="width:1.2em;height:1.2em;vertical-align:-3px"') : i + 1}</span>${disc(r.id)}<span class="nm"><b>${esc(SIDE[r.id].short)}</b><span>${ch1(r.pts)} study hours · ${r.n} player${r.n > 1 ? 's' : ''}</span></span><span class="sc"><b>${ch1(r.score)}</b><span>per player</span></span></div>`).join('')}</div>` : '';
    const boards = !B ? '' : `<h2 class="gm-h hc-h2">Race boards</h2><div class="gm-sub">This week's fastest on every course${B.ends ? ` · ${left(B.ends)}` : ''}. Races count when you finish them, whatever ghost you chase.</div>
      <div class="hc-boards">${COURSES.map(c => { const X = B.courses[netId(c)]; if (!X) return ''; const M = MODES[modeOf(c)], L = X.last && X.last.top && X.last.top[0];
        return `<div class="hc-board" id="hc-b-${c.id}" style="--mc:${M.col}"><div class="k">${esc(M.kick)}</div><h4>${esc(c.name)}</h4>
          ${X.top.length ? `<div class="of">${X.of} racer${X.of > 1 ? 's' : ''} this week</div>${boardRows(X)}` : `<div class="none">Nobody has raced it this week. Be the first name on the board.</div>${X.me ? boardRows(X) : ''}`}
          ${L ? `<div class="lw">${CUP_ICON}<span>Last week: ${who(L.n)} · ${fmtTime(L.t)}</span></div>` : ''}
          <button class="gm-btn" data-pad="${c.id}">Go to the start pad</button></div>`; }).join('')}</div>`;
    const nm = g.mp ? g.mp.name : '';
    const nameCard = !B ? '' : `<div class="gm-card" style="margin-top:16px"><h3>Your name on the boards</h3><div class="gm-note">${nameNote()}</div>
      <div class="hc-name-row"><input id="hc-name" maxlength="18" autocomplete="off" spellcheck="false" aria-label="Your player name" value="${esc(nm)}"><button class="gm-btn" data-name>Save name</button></div>
      <div class="opts" id="hc-show"><button class="chip ${this.nameOn() ? 'on' : ''}" data-v="1">Show my name</button><button class="chip ${this.nameOn() ? '' : 'on'}" data-v="0">Show me as "A visitor"</button></div></div>`;
    root.innerHTML = `<div class="hc">
      <div class="hc-top"><div><h2 class="gm-h">Hall Cup</h2><div class="gm-sub">${esc(weekLabel(W.week))}${W.ends ? ` · ${left(W.ends)}` : ''} · your college against the rest of campus</div></div>${lastWeek(lw)}</div>
      ${C ? `<div class="hc-grid"><div class="hc-col">${stand}</div><div class="hc-col">${youCard}${lastCard}</div></div>` : '<div class="gm-card"><div class="gm-note">The Hall Cup standings aren\'t available right now.</div></div>'}
      ${boards}${nameCard}</div>`;
    this.bind(root);
  }
  bind(root) {
    const g = this.g, q = (s) => root.querySelector(s);
    root.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { this.sel = b.dataset.side; this.rerender(); });
    const j = q('[data-join]'); if (j) j.onclick = async () => { if (!this.sel) return; j.disabled = true; const ok = await this.pick(this.sel); if (ok) { this.picking = false; this.sel = null; } this.rerender(); };
    const ch = q('[data-change]'); if (ch) ch.onclick = () => { this.picking = true; this.sel = null; this.rerender(); };
    const ca = q('[data-cancel]'); if (ca) ca.onclick = () => { this.picking = false; this.sel = null; this.rerender(); };
    const al = q('[data-all]'); if (al) al.onclick = () => { this.showAll = !this.showAll; this.rerender(); };
    root.querySelectorAll('[data-pad]').forEach(b => b.onclick = () => this.goPad(b.dataset.pad));
    const nb = q('[data-name]'), ni = q('#hc-name');
    if (nb && ni) {
      const save = () => { if (!g.mp) return; const before = g.mp.name; g.mp.setName(ni.value); if (g.mp.name !== before) { g.hud.toast('Name saved', `Other players and the boards now see ${esc(g.mp.name)}.`, 3500); } ni.value = g.mp.name; };
      nb.onclick = save; ni.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); ni.blur(); } };
    }
    root.querySelectorAll('#hc-show .chip').forEach(b => b.onclick = () => {
      try { localStorage.setItem(SHOW, b.dataset.v); } catch { /* private mode */ }
      root.querySelectorAll('#hc-show .chip').forEach(x => x.classList.toggle('on', x === b));
    });
  }
  goPad(id) {
    const g = this.g, c = COURSES.find(x => x.id === id); if (!c) return;
    const spot = { x: c.pad[0], z: c.pad[1] + 3, yaw: 0, name: c.name };
    const m = g.hud.menu, title = m.title; m.close();
    if (title) g.hud.startPlay(spot); else g.spawns.travel(spot);
  }

  // ------------------------------------------------------------------ the Games tab's race cards
  raceRow(c) {
    const X = this.up && this.board && this.board.courses[netId(c)]; if (!X) return '';
    const L = X.top[0];
    return `<div class="rw"><span>This week</span><span>${L ? `${fmtTime(L.t)} · ${who(L.n)}` : '<span class="hc-muted">Nobody yet</span>'}</span></div>
      ${X.me ? `<div class="rw"><span>Your rank this week</span><b>${ordinal(X.me.rank)} of ${X.of}</b></div>` : ''}
      <div style="margin-top:6px"><button class="gm-btn" data-wk="${c.id}">This week's board</button></div>`;
  }

  // ------------------------------------------------------------------ the results card
  finishCard(card, c, p) {
    if (!p || !card || !card.el) return;
    p.then((d) => {
      if (!d || !d.week || !card.el.isConnected) return;
      const w = d.week, X = this.board && this.board.courses[netId(c)], el = document.createElement('div');
      el.className = 'hc-fin' + (w.rank <= 3 ? ' top' : '');
      el.innerHTML = `<div class="fk">This week's board</div><div class="fr"><b>${ordinal(w.rank)}</b> of ${w.of} racer${w.of > 1 ? 's' : ''}</div>
        <div class="fs">${w.pb ? (w.rank === 1 ? 'The fastest on campus this week!' : 'Your best this week') : `Your best this week is ${fmtTime(w.t)}`}${!this.nameOn() ? ' · shown as "A visitor"' : ''}</div>
        <button>See the board</button>`;
      el.querySelector('button').onclick = (e) => { e.stopPropagation(); card.close(); this.openBoard(c.id); };
      const btns = card.el.querySelector('.btns'); card.el.insertBefore(el, btns || null);
      if (X) { X.me = { t: w.t, rank: w.rank }; if (w.of > X.of) X.of = w.of; }
    }).catch(() => { /* no board line */ });
  }

  // ------------------------------------------------------------------ the board by a start pad
  padPanel(force) {
    const g = this.g, el = this.padEl; if (!el) return;
    let near = null;
    const races = g.fun && g.fun.races, P = g.player && g.player.pos;
    if (this.board && g.state === 'play' && P && !(races && races.run) && !g.hud.modalOpen) {
      for (const c of COURSES) if (Math.hypot(P.x - c.pad[0], P.z - c.pad[1]) < PAD_R) { near = c; break; }
    }
    if (!near) { if (this.pad) { this.pad = null; el.classList.remove('on'); } return; }
    if (this.pad === near.id && !force) return;
    this.pad = near.id;
    const X = this.board.courses[netId(near)]; if (!X) { el.classList.remove('on'); return; }
    el.innerHTML = `<div class="k">${FLAG}This week</div><h4>${esc(near.name)}</h4>
      ${X.top.length ? boardRows(X, 5) : '<div class="none">Nobody has raced it this week yet. Finish it and your name tops the board.</div>'}
      <div class="f">${X.of ? `${X.of} racer${X.of > 1 ? 's' : ''} · ` : ''}${left(this.board.ends)} · ${padHint()}</div>`;
    el.classList.add('on');
  }

  // ------------------------------------------------------------------ the title screen
  paintTitle(force) {
    const g = this.g, C = this.cup, cur = document.getElementById('curtain');
    if (!C || !cur) return;
    let el = document.getElementById('hc-title');
    if (g.state !== 'title') { if (el && !force) return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'hc-title'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Hall Cup standings');
      el.onclick = () => g.hud.menu.open('cup');
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); g.hud.menu.open('cup'); } };
      cur.appendChild(el); force = true;
    }
    const key = JSON.stringify([C.week, C.sides.slice(0, 3), C.last && C.last.win, this.s.side]);
    if (!force && key === this.titleKey) return; this.titleKey = key;
    const live = C.sides.filter(r => r.n > 0).slice(0, 3), mine = this.myRow(), lw = C.last && C.last.win && SIDE[C.last.win];
    el.innerHTML = `<div class="k">${CUP_ICON}Hall Cup<em>${esc(weekLabel(C.week).replace('Week of ', 'week of '))}</em></div>
      ${live.length ? live.map(r => `<div class="r"><span class="p">${r.rank}</span>${disc(r.id)}<span class="n">${esc(SIDE[r.id].short)}</span><span class="s">${ch1(r.score)}</span></div>`).join('')
        : '<div class="r" style="grid-template-columns:1fr"><span class="n" style="white-space:normal;font-weight:500">A new week: no study hours yet. Pick your college and put it on top.</span></div>'}
      <div class="f">${mine ? `Your side: <b>${esc(SIDE[mine.id].short)}</b>${mine.rank ? ` · ${ordinal(mine.rank)}` : ''}` : lw ? `Last week's cup: <b>${esc(lw.short)}</b>` : `${isTouch ? 'Tap' : 'Click'} to pick your college`}</div>`;
  }

  // ------------------------------------------------------------------ the passport
  passportPage() {
    const C = this.cup; if (!C) return { html: '<div class="pp-p">Not available right now.</div>' };
    const mine = this.s.side, r = this.myRow(), me = this.mine(), top = C.sides.filter(x => x.n > 0).slice(0, 5), lw = C.last && C.last.win && SIDE[C.last.win];
    const head = mine ? `<div class="pr">${disc(mine, true)}<div><b>${esc(SIDE[mine].name)}</b><span>${r && r.rank ? `${ordinal(r.rank)} this week` : 'No study hours for it yet this week'} · you: ${ch1(me.week)} this week, ${ch1(me.today)} of ${CUP.dayCap} today</span></div></div>`
      : '<div class="pp-p" style="margin-bottom:8px">Pick your college (or Visitors, Alumni and Friends). The study hours you earn count for its side.</div>';
    const list = top.length ? `<ol>${top.map(x => `<li class="${x.id === mine ? 'me' : ''}"><span class="p">${x.rank}</span>${disc(x.id)}<span class="n">${esc(SIDE[x.id].short)}</span><span class="s">${ch1(x.score)}</span></li>`).join('')}</ol>` : '<div class="pp-p">No side has scored yet this week.</div>';
    return { html: `<div class="hc-pp">${head}${list}${lw ? `<div class="lw">${CUP_ICON}Last week's cup: <b>${esc(lw.short)}</b></div>` : ''}</div>`,
      actions: [{ label: mine ? 'Hall Cup' : 'Pick a side', gold: true, run: () => this.g.hud.menu.show('cup') }] };
  }
}
