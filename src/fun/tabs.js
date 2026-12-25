// Menu tabs (Quests, Games, Shop) and the fun layer's icons on the minimap and the big map.
import { TOWER } from './spots.js';
import { ACORN, fmtTime, esc } from './ui.js';
import { COURSES, modeOf } from './races.js';
import { SONGS } from './chimehero.js';
import { HOLES, PAR } from './discgolf.js';
import { SECRETS } from './secrets.js';
import { isTouch } from '../config.js';
import { drawBadge } from './games.js';

const CSS = `
.fq-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
.fq-stats { display: flex; gap: 10px; flex-wrap: wrap; }
.fq-stat { background: rgba(244,234,216,.05); border: 1px solid rgba(244,234,216,.12); border-radius: 12px; padding: 8px 14px; min-width: 92px; }
.fq-stat b { display: block; font-size: calc(22px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
.fq-stat span { font-size: calc(11.5px * var(--s)); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; opacity: .7; }
.fq-stat .acorn { width: 1em; height: 1em; vertical-align: -2px; }
.fq-q { display: flex; gap: 12px; align-items: flex-start; padding: 11px 2px; border-bottom: 1px solid rgba(244,234,216,.08); }
.fq-q .ic { flex: none; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; background: #0d1a30; border: 2px solid #ffcf5a; color: #ffcf5a; }
.fq-q.done .ic { background: var(--gold); color: #0d1a30; border-color: var(--gold); }
.fq-q .tx { flex: 1; } .fq-q .tx b { display: block; font-size: calc(15.5px * var(--s)); } .fq-q .tx span { font-size: calc(13px * var(--s)); opacity: .75; }
.fq-q .gm-btn { padding: 6px 12px; font-size: calc(11.5px * var(--s)); }
.fq-sec { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.fq-sec div { border-radius: 12px; padding: 10px 12px; border: 1px dashed rgba(244,234,216,.22); font-size: calc(13px * var(--s)); line-height: 1.4; }
.fq-sec div.f { border: 1px solid rgba(201,163,92,.7); background: rgba(201,163,92,.1); }
.fq-sec b { display: block; font-size: calc(14.5px * var(--s)); margin-bottom: 2px; }
.fq-album { display: flex; gap: 14px; flex-wrap: wrap; }
.fq-album figure { margin: 0; background: #f7f3ea; padding: 7px 7px 24px; border-radius: 3px; width: 150px; transform: rotate(var(--r)); box-shadow: 0 8px 20px rgba(0,0,0,.35); color: #333; font-family: var(--font); font-style: italic; font-size: 13px; text-align: center; }
.fq-album img { width: 100%; display: block; }
.fg-races { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
.fg-race { background: rgba(244,234,216,.05); border: 1px solid rgba(244,234,216,.12); border-radius: 14px; padding: 14px 16px; }
.fg-race h4 { margin: 0; font-size: calc(17px * var(--s)); } .fg-race p { margin: 4px 0 10px; font-size: calc(13px * var(--s)); opacity: .75; line-height: 1.4; }
.fg-race .rw { display: flex; justify-content: space-between; font-size: calc(13.5px * var(--s)); padding: 3px 0; }
.fg-medal { display: inline-block; width: 18px; height: 18px; border-radius: 50%; vertical-align: -3px; margin-right: 6px; }
.fg-holes { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; text-align: center; font-variant-numeric: tabular-nums; }
.fg-holes div { background: rgba(244,234,216,.06); border-radius: 8px; padding: 6px 0; font-size: calc(12px * var(--s)); }
.fg-holes b { display: block; font-size: calc(17px * var(--s)); }

.fg-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 12px; margin-bottom: 20px; }
.fg-c { display: flex; gap: 14px; align-items: center; background: rgba(244,234,216,.06); border: 1px solid rgba(244,234,216,.14); border-radius: 16px; padding: 12px 14px 12px 12px; }
.fg-c canvas { width: 62px; height: 62px; flex: none; } .fg-c .tx { flex: 1; min-width: 0; } .fg-c h4 { margin: 0; font-size: calc(16.5px * var(--s)); line-height: 1.2; } .fg-c .pl { font-size: calc(12px * var(--s)); opacity: .7; font-weight: 600; } .fg-c p { margin: 3px 0 4px; font-size: calc(13px * var(--s)); line-height: 1.35; opacity: .85; }
.fg-c .bst { font-size: calc(12.5px * var(--s)); font-weight: 800; color: #ffd28a; } .fg-c .bst.no { color: inherit; opacity: .5; font-weight: 600; } .fg-c .gm-btn { padding: 9px 15px; min-height: 40px; }
.fg-song { display: flex; justify-content: space-between; gap: 10px; padding: 7px 0; border-bottom: 1px solid rgba(244,234,216,.07); font-size: calc(14px * var(--s)); }
.fg-song .g { font-weight: 900; width: 26px; text-align: center; color: #ffcf5a; }
`;
const MC = { gold: '#e0a92b', silver: '#b9c2cc', bronze: '#c07a46' };

// squirrel stashes found in a part of campus (src/finds): an acorn and "7/12"
function stashPill(c, a) {
  const t = `${a.n}/${a.of}`, full = a.n === a.of; c.font = '800 16px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; const w = c.measureText(t).width + 34;
  c.fillStyle = full ? '#8a5a12' : 'rgba(58,36,14,.88)'; c.strokeStyle = '#ffd28a'; c.lineWidth = 2; c.beginPath(); c.roundRect(-w / 2, -13, w, 26, 13); c.fill(); c.stroke();
  c.save(); c.translate(-w / 2 + 14, 1); c.fillStyle = '#ffc24a'; c.beginPath(); c.moveTo(-5, -1); c.quadraticCurveTo(-4.5, 6, 0, 8.5); c.quadraticCurveTo(4.5, 6, 5, -1); c.closePath(); c.fill(); c.fillStyle = '#c98a3c'; c.beginPath(); c.ellipse(0, -2.4, 6.4, 4, 0, Math.PI, 0); c.closePath(); c.fill(); c.fillRect(-0.9, -9, 1.8, 4); c.restore();
  c.fillStyle = '#fff4dc'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, -w / 2 + 24, 1);
}

// a cardinal that has not joined your flock yet (src/cardinals): its crested head
function birdDot(c) {
  c.fillStyle = '#fff4ea'; c.strokeStyle = '#8f1720'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#d8202c'; c.beginPath(); c.moveTo(-8, -9); c.quadraticCurveTo(1, -8, 4, -2.5); c.quadraticCurveTo(5, 5, -1, 8); c.quadraticCurveTo(-8, 7, -7.5, 0); c.quadraticCurveTo(-7, -4, -8, -9); c.closePath(); c.fill();
  c.fillStyle = '#1a1214'; c.beginPath(); c.arc(3, 0.5, 2.6, 0, 7); c.fill(); c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(4.5, -2); c.lineTo(10, 1); c.lineTo(4.5, 3.6); c.closePath(); c.fill();
}

export class Tabs {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const menu = g.hud.menu;
    menu.addTab('quests', 'Quests', (root) => this.quests(root), { after: 'journal' });
    menu.addTab('games', 'Games', (root) => this.games(root), { after: 'quests' });
    menu.addTab('shop', 'Shop', (root) => fun.shop.render(root), { after: 'games' });
  }
  credit(...ids) { const D = this.g.degree; return D ? D.ui.credit(...ids) : ''; }   // (what it counts toward your degree)
  go(x, z, name) { const g = this.g; g.hud.menu.close(); g.spawns.travel({ x, z, yaw: 0, name }); }
  quests(root) {
    const fun = this.fun, Q = fun.quests, S = fun.s, P = this.g.player.pos, rank = fun.standing().S.name;
    const st = (k) => S.stats[k] || 0;
    const rows = Q.defs.filter(d => !d.hidden || Q.isDone(d.id)).map(d => {
      const n = Q.npcs[d.giver], done = Q.isDone(d.id), act = Q.active && Q.active.def === d, dist = Math.hypot(n.x - P.x, n.z - P.z);
      return { d, n, done, act, dist };
    });
    const active = rows.find(r => r.act), open = rows.filter(r => !r.done && !r.act).sort((a, b) => a.dist - b.dist), done = rows.filter(r => r.done);
    const fmtD = (d) => d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
    let album = []; try { album = JSON.parse(localStorage.getItem('uiuc.fun.album') || '[]'); } catch { /* none */ }
    root.innerHTML = `<div class="fq-top"><div><h2 class="gm-h">Quests</h2><div class="gm-sub" style="margin:4px 0 0">Students around campus need a hand. Look for the bouncing <b style="color:#ffcf5a">!</b></div></div>
      <div class="fq-stats"><div class="fq-stat"><b>${ACORN} ${S.pts.toLocaleString()}</b><span>${rank}</span></div><div class="fq-stat"><b>${Q.doneCount()}/${Q.total()}</b><span>Quests</span></div><div class="fq-stat"><b>${fun.secrets.count()}/${SECRETS.length}</b><span>Secrets</span></div></div></div>
      <div class="gm-cols" style="grid-template-columns:minmax(320px,1.3fr) minmax(280px,1fr)"><div style="display:flex;flex-direction:column;gap:16px">
        ${active ? `<div class="gm-card" style="border-color:rgba(255,207,90,.6)"><h3>Active quest</h3><div style="font-size:calc(20px*var(--s));font-weight:700;margin:4px 0">${esc(active.d.title)}</div><div class="gm-note" style="margin-bottom:10px">${esc(active.d.brief)} · for ${active.n.name}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gm-btn gold" data-track>Track on compass</button><button class="gm-btn" data-drop>Drop quest</button></div></div>` : ''}
        <div class="gm-card"><h3>Available · nearest first</h3>${open.length ? open.map(r => `<div class="fq-q"><div class="ic">${r.d.id === 'legend' ? '★' : '!'}</div><div class="tx"><b>${esc(r.d.title)}</b><span>${r.n.name}, ${esc(r.n.role.toLowerCase())} · ${esc(r.d.where)} · ${fmtD(r.dist)}</span>${this.credit('q:' + r.d.id, 'f:' + r.d.id)}</div><button class="gm-btn" data-hint="${r.d.giver}">Track</button></div>`).join('') : '<div class="gm-note">Nobody else needs help right now. Legend.</div>'}</div>
        ${done.length ? `<div class="gm-card"><h3>Completed</h3>${done.map(r => `<div class="fq-q done"><div class="ic">✓</div><div class="tx"><b>${esc(r.d.title)}</b><span>${r.n.name} · ${r.d.reward} acorns</span></div></div>`).join('')}</div>` : ''}
      </div><div style="display:flex;flex-direction:column;gap:16px">
        <div class="gm-card"><h3>Secrets · ${fun.secrets.count()} of ${SECRETS.length}</h3><div class="fq-sec">${SECRETS.map(s => S.secrets[s.id] ? `<div class="f"><b>${esc(s.name)}</b>${esc(s.text)}</div>` : `<div><b>???</b>${esc(s.hint)}</div>`).join('')}</div></div>
        ${album.length ? `<div class="gm-card"><h3>Photo album</h3><div class="fq-album">${album.map((a, i) => `<figure style="--r:${(i % 2 ? 1 : -1) * (2 + i % 3)}deg"><img src="${a.url}" alt=""><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div></div>` : ''}
        <div class="gm-card"><h3>Campus record</h3><div class="fq-stats" style="margin-top:8px"><div class="fq-stat"><b>${st('fed')}</b><span>Pecans given</span></div><div class="fq-stat"><b>${st('rings')}</b><span>Rings flown</span></div><div class="fq-stat"><b>${st('throws')}</b><span>Discs thrown</span></div><div class="fq-stat"><b>${st('songs')}</b><span>Songs rung</span></div><div class="fq-stat"><b>${st('acorns') + st('golden')}</b><span>Acorns found</span></div><div class="fq-stat"><b>${S.earned.toLocaleString()}</b><span>Acorns earned</span></div></div></div>
      </div></div>`;
    root.querySelectorAll('[data-hint]').forEach(b => b.onclick = () => { Q.setHint(b.dataset.hint); this.g.hud.menu.close(); this.g.hud.toast('Tracking', `Follow the compass to ${Q.npcs[b.dataset.hint].name}.`, 2600); });
    const tr = root.querySelector('[data-track]'); if (tr) tr.onclick = () => { fun.track(); this.g.hud.menu.close(); };
    const dr = root.querySelector('[data-drop]'); if (dr) dr.onclick = () => { Q.abandon(); this.quests(root); };
  }
  games(root) {
    const fun = this.fun, S = fun.s, G = S.golf;
    const medal = (m) => m ? `<span class="fg-medal" style="background:${MC[m]}"></span>${m[0].toUpperCase() + m.slice(1)}` : '<span style="opacity:.6">No medal yet</span>';
    const P = this.g.player.pos, GM = fun.games, L = GM.list.filter(e => GM.spots(e).length), far = (e) => { const p = GM.spots(e)[0], d = Math.hypot(p[0] - P.x, p[1] - P.z); return d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'; };
    root.innerHTML = `<h2 class="gm-h">Games</h2><div class="gm-sub">Look for these badges on the map. Go takes you there.</div>
      <div class="fg-cards">${L.map(e => { const r = e.record ? e.record() : ''; return `<div class="fg-c"><canvas width="124" height="124" data-ic="${e.id}"></canvas><div class="tx"><h4>${esc(e.name)}</h4><div class="pl">${esc(e.place)} · ${far(e)}</div><p>${esc(e.blurb)}</p><div class="bst${r ? '' : ' no'}">${r ? esc(r) : 'Not played yet'}</div>${this.credit(e.id === 'planet' ? 'w1:quad' : 'g:' + e.id, 'g+:' + e.id)}</div><button class="gm-btn gold" data-game="${e.id}">Go</button></div>`; }).join('')}</div>
      ${[['board', 'Hoverboard ring races'], ['suit', 'Illini Suit races'], ['bike', 'Bike races']].map(([m, h]) => `<div class="gm-card" style="margin-bottom:16px"><h3>${h}</h3><div class="fg-races">${COURSES.filter(c => modeOf(c) === m).map(c => { const R = S.races[c.id] || {}; return `<div class="fg-race"><h4>${c.name} <span style="opacity:.6;font-size:.75em">${'●'.repeat(c.diff)}${'○'.repeat(3 - c.diff)}</span></h4><p>${c.blurb}</p>
        <div class="rw"><span>Best</span><b>${R.best ? fmtTime(R.best) : '–'}</b></div><div class="rw"><span>Medal</span><span>${medal(R.medal)}</span></div><div class="rw"><span>Gold / silver / bronze</span><span>${c.medals.map(m => Math.round(m) + 's').join(' / ')}</span></div>
        ${this.g.compete ? this.g.compete.raceRow(c) : ''}
        <div style="margin-top:10px"><button class="gm-btn" data-go="${c.pad[0]},${c.pad[1]}" data-n="${c.name}">Go to the start pad</button></div></div>`; }).join('')}</div></div>`).join('')}
      <div class="gm-cols"><div class="gm-card"><h3>Chime Hero · the Altgeld Songbook</h3><div class="gm-note" style="margin-bottom:8px">Climb the Altgeld tower (or use the songbook stand by its door) and open the Songbook. ${isTouch ? 'Tap the bells.' : 'Bells are A S D F G H J K L, low to high.'}</div>
        ${SONGS.map(s => { const r = S.songs[s.id] || {}; return `<div class="fg-song"><span class="g">${r.grade || '·'}</span><span style="flex:1">${s.name}</span><span style="opacity:.7">${r.best ? r.best.toLocaleString() : ''}</span></div>`; }).join('')}
        <div style="margin-top:12px"><button class="gm-btn" data-go="-80.5,-246" data-n="Altgeld Hall">Go to Altgeld</button></div></div>
      <div class="gm-card"><h3>The Full Peal · the bell tower</h3><div class="gm-note" style="margin-bottom:8px">Bricks fall from the bells into the gap of the tower on the South Quad. Fill rows to ring them, and land the little gold bells where the tower asks to keep its song going.</div>
        <div class="fg-song"><span style="flex:1">Best score</span><b>${((S.tower || {}).best || 0).toLocaleString()}</b></div><div class="fg-song"><span style="flex:1">Most rows</span><b>${(S.tower || {}).rows || 0}</b></div><div class="fg-song"><span style="flex:1">Medal</span><span>${medal((S.tower || {}).medal)}</span></div>
        <div style="margin-top:12px"><button class="gm-btn" data-go="${TOWER.x},${TOWER.z}" data-n="McFarland Bell Tower">Go to the bell tower</button></div></div>
      <div class="gm-card"><h3>Quad disc golf · par ${PAR}</h3><div style="display:flex;gap:16px;margin:6px 0 12px"><div><div class="gm-big">${G.best ?? '–'}</div><div class="gm-note" style="margin:0">Course record</div></div><div><div class="gm-big">${G.rounds || 0}</div><div class="gm-note" style="margin:0">Rounds</div></div></div>
        <div class="fg-holes">${HOLES.map((h, i) => `<div><span>${i + 1}</span><b>${G.holes[i + 1] ?? '–'}</b><span style="opacity:.6">par ${h.par}</span></div>`).join('')}</div>
        <div class="gm-note">Hold ${isTouch ? 'Throw' : 'F or the mouse button'}, let go, and ride the disc: ${isTouch ? 'the stick steers' : 'A / D steer'}. Brush the elms and it flies on.</div>
        <div style="margin-top:12px"><button class="gm-btn" data-go="${HOLES[0].tee[0] + 2},${HOLES[0].tee[1] - 3}" data-n="Main Quad">Go to Hole 1</button></div>
        ${S.stats.bikeBest ? `<div class="gm-note" style="margin-top:14px">Coach Bea's bike trial best: <b>${S.stats.bikeBest.toFixed(2)} s</b></div>` : ''}</div></div>`;
    root.querySelectorAll('[data-ic]').forEach(cv => { const e = GM.get(cv.dataset.ic); drawBadge(cv.getContext('2d'), e.icon, 62, 62, 3.9, e.color); });
    root.querySelectorAll('[data-game]').forEach(b => b.onclick = () => GM.go(b.dataset.game));
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [x, z] = b.dataset.go.split(',').map(Number); this.go(x, z + 3, b.dataset.n); });
    root.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => this.g.compete.openBoard(b.dataset.wk));   // this week's board (src/compete)
  }
  // ------------------------------------------------------------------ map icons
  icons() {
    const fun = this.fun, now = performance.now(); let out = this._icons;   // (asked for every frame by the minimap: people and games are looked up twice a second)
    if (!out || now > this._iconsT) {
      out = this._icons = []; this._iconsT = now + 500; this._goal = { x: 0, z: 0, k: 'goal' };
      if (this.g.finds) for (const a of this.g.finds.areas()) out.push({ x: a.x, z: a.z, k: 'stash', e: a });   // (how many stashes are found in each part of campus)
      if (this.g.cardinals) for (const b of this.g.cardinals.homes()) out.push(b);   // (the cardinals not followed yet)
      for (const e of fun.games.list) if (e.map !== false) for (const p of fun.games.spots(e)) out.push({ x: p[0], z: p[1], k: 'game', e });
      for (const n of Object.values(fun.quests.npcs)) if (n.mark) out.push({ x: n.x, z: n.z, k: n.mark });
      this._n = out.length;
    }
    out.length = this._n; const goal = fun.goal(); if (goal) { this._goal.x = goal.x; this._goal.z = goal.z; out.push(this._goal); }
    return out;
  }
  drawIcon(c, k, X, Y, s = 1, e = null) {
    if (k === 'game') { drawBadge(c, e.icon, X, Y, s * 0.95, e.color); return; }
    c.save(); c.translate(X, Y); c.scale(s, s);
    if (k === 'bird') { birdDot(c); c.restore(); return; }
    if (k === 'stash') { stashPill(c, e); c.restore(); return; }
    if (k === 'goal') { c.rotate(Math.PI / 4); c.fillStyle = '#ffcf5a'; c.strokeStyle = '#0d1a30'; c.lineWidth = 3; c.fillRect(-8, -8, 16, 16); c.strokeRect(-8, -8, 16, 16); }
    else { c.fillStyle = '#0d1a30'; c.strokeStyle = k === '?' ? '#e8f0ff' : '#ffcf5a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); c.fillStyle = c.strokeStyle; c.font = '900 17px -apple-system, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 0, 1); }
    c.restore();
  }
  drawMinimap(c) {
    const g = this.g; if (g.state !== 'play' || !c) return;
    const M = g.hud.map, P = g.player.pos, H = 204, scale = 2.4, yaw = g.rig.yaw, R = (H - 14) / (scale * M.sx);
    const cs = Math.cos(-yaw), sn = Math.sin(-yaw);
    c.save(); c.beginPath(); c.roundRect(0, 0, 2 * H, 2 * H, 40); c.clip();
    for (const ic of this.icons()) {
      let dx = ic.x - P.x, dz = ic.z - P.z; const d = Math.hypot(dx, dz);
      if (d > R) { if (ic.k !== 'goal') continue; dx *= R / d; dz *= R / d; }
      const px = dx * M.sx * scale, py = dz * M.sz * scale;
      this.drawIcon(c, ic.k, H + px * cs - py * sn, H + px * sn + py * cs, ic.k === 'goal' ? 1 : 0.95, ic.e);
    }
    c.restore();
  }
  drawBigMap(root, menu) {
    const cv = root.querySelector('canvas'), V = menu.view; if (!cv || !V) return;
    const c = cv.getContext('2d'), half = V.span / 2, mpp = V.span / 1400;
    const s = V.span > 4000 ? 0.9 : 1.25;
    for (const ic of this.icons()) { const X = (ic.x - (V.cx - half)) / mpp, Y = (ic.z - (V.cz - half)) / mpp; if (X < 0 || Y < 0 || X > 1400 || Y > 1400) continue; this.drawIcon(c, ic.k, X, Y, s, ic.e); }
    const lg = root.querySelector('.gm-legend');
    if (lg) lg.insertAdjacentHTML('beforeend', `<span><i style="background:#0d1a30;border:2px solid #ffcf5a"></i>Quest</span><span><i style="background:#1590b8;border:2px solid #fff8ea;border-radius:4px"></i>Game (see the Games tab)</span><span><i style="background:#3a240e;border:2px solid #ffd28a"></i>Squirrel stashes found</span>`);
  }
}
