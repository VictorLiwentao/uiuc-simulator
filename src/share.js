// Shared links, to bring friends in: "beat my time" race challenges (?race=<course>&beat=<seconds>, from the race
// finish card), "beat my score" in a game (?game=<id>&beat=<score>: DARES) and "meet me here" spots (?at=<x>,<z>,<yaw>, from the Map tab). Phones hand the link to the share sheet;
// elsewhere it goes on the clipboard. Links point at the live site, or at this server when run locally.
// Opening one: the title shows a short card with a Play button (title.js asks titleInfo() and calls play()), the start
// picker lists a shared spot first (spot() / arrived()), and a challenge puts the time to beat in the race HUD and on the
// finish card for the rest of the visit (races.js reads challenge). Every parameter is checked (known courses only,
// finite numbers kept on the map), then taken out of the address bar so a reload doesn't open the link again.
import { MODES, modeOf, netId, byNet } from './fun/races.js';
import { fmtTime } from './fun/ui.js';
import { shortName } from './spawns.js';
import { isTouch } from './config.js';
import { bus } from './bus.js';

const SITE = 'https://illinoissimulator.com/';
const LIVE = /(^|\.)illinoissimulator\.com$|\.github\.io$/.test(location.hostname);
const KEYS = ['race', 'game', 'beat', 'at'], ALSO = ['v', 'on'];   // (ALSO: mean nothing alone)
// the games a friend can be dared to: where you start (as near as the campus is loaded first), the most anyone can score, and
// what the friend did. One line here is all a game needs; its results card offers the button (ui.dare). v: goes up when a game
// counts its score another way (a link with an older score opens the game without it); daily: a new course every day, and the link
// says which day it was, so that a friend who opens it tomorrow gets the same one
export const DARES = {
  bowl: { at: [5.5, -156.5], yaw: Math.PI, max: 300, did: (n) => `rolled ${n}` }, slap: { at: [-446.4, 193.4], yaw: Math.PI, v: 2, max: 99999, did: (n) => `scored ${n.toLocaleString('en-US')}` },
  tag: { at: [1, -67.5], yaw: 0, v: 2, max: 20000, did: (n) => `scored ${n}` },
  climb: { at: [-791.5, 667.5], yaw: 0, daily: true, max: 100, did: (n) => (n >= 100 ? 'rang the bell at the top' : `climbed ${n} m`) }, tower: { at: [0.8, 506.5], yaw: 0, max: 2000000, did: (n) => `scored ${n.toLocaleString()}` },
};
// where a link this page was opened with will start you, roughly (main.js builds the landmarks there first); null if none
export function linkedSpot(search = location.search) {
  const q = new URLSearchParams(search), race = q.get('race'), at = q.get('at'), D = DARES[q.get('game')];
  if (D) return { x: D.at[0], z: D.at[1] };
  if (race != null) { const c = byNet(race); return c ? { x: c.pad[0], z: c.pad[1] } : null; }
  if (at != null) { const v = at.split(',').map(Number); return v.length >= 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]) ? { x: v[0], z: v[1] } : null; }
  return null;
}
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const RIDE = { board: 'on the board', bike: 'on a bike', suit: 'in the Illini Suit' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

const CSS = `
#share-toast { position: fixed; z-index: 60; left: 50%; top: 30%; width: max-content; max-width: min(340px, calc(100vw - 24px)); padding: 10px 18px 11px; border-radius: 14px;
  background: rgba(13,26,48,0.96); border: 1px solid rgba(201,163,92,0.85); box-shadow: 0 14px 34px rgba(0,0,0,0.5); color: #f4ead8; font-family: var(--ui); text-align: center;
  opacity: 0; pointer-events: none; transform: translate(-50%, -100%) translateY(6px); transition: opacity 0.18s, transform 0.22s cubic-bezier(.2,1.3,.4,1); }
#share-toast.below { transform: translate(-50%, 0) translateY(-6px); }
#share-toast.on { opacity: 1; transform: translate(-50%, -100%); }
#share-toast.below.on { transform: translate(-50%, 0); }
/* over the button that was pressed (it covers nothing else): a gold pill */
#share-toast.over { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 18px; border-radius: 999px; background: var(--gold); border-color: var(--gold); color: #0d1a30;
  box-shadow: 0 0 0 4px rgba(201,163,92,0.25), 0 10px 26px rgba(0,0,0,0.4); transform: translate(-50%, -50%) scale(0.9); }
#share-toast.over.on { transform: translate(-50%, -50%) scale(1); }
#share-toast.over b { color: #0d1a30; font-size: calc(13.5px * var(--s)); }
#share-toast.over svg { width: 18px; height: 18px; flex: none; }
#share-toast.keep { pointer-events: auto; }
#share-toast b { display: block; font-size: calc(14px * var(--s)); font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold); }
#share-toast span { display: block; font-size: calc(13.5px * var(--s)); opacity: 0.85; margin-top: 3px; }
#share-toast input { display: block; width: min(300px, calc(100vw - 60px)); margin-top: 8px; font: 500 14px var(--ui); color: #f4ead8; background: rgba(244,234,216,0.08);
  border: 1px solid rgba(244,234,216,0.25); border-radius: 8px; padding: 7px 9px; -webkit-user-select: text; user-select: text; }
`;

export class Share {
  constructor(game) {
    this.g = game;
    this.challenge = null;   // { id, beat }: a friend's time on a course, for this visit
    this.bringing = false;   // on the way from Play on a friend's link to the start of its game (the guide waits)
    this.pending = null;     // the link this visit was opened with, until it is used: { kind: 'race', c, beat } or { kind: 'place', x, z, yaw }
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    try { this.read(); } catch (e) { console.warn('shared link ignored', e); }
  }
  update(dt) {}   // (nothing per frame)

  // ------------------------------------------------------------------ opening a link
  read() {
    const q = new URLSearchParams(location.search);
    if (!KEYS.some(k => q.has(k))) return;
    const race = q.get('race'), at = q.get('at'), id = q.get('game');
    if (id != null) {
      if (Object.hasOwn(DARES, id)) { const D = DARES[id], b = Math.floor(Number(q.get('beat'))), beat = q.has('beat') && (Number(q.get('v')) || 1) === (D.v || 1) && b > 0 && b <= D.max ? b : null, day = q.get('on'), on = D.daily && /^20\d\d-\d\d-\d\d$/.test(day || '') && Number.isFinite(Date.parse(day)) ? day : null; this.challenge = { id, beat, on }; this.pending = { kind: 'game', id, beat }; }
    } else if (race != null) {
      const c = byNet(race);
      if (c) {
        // (a time from an older layout of the course says nothing about this one.) A time no one could do (under half of gold) or over the five-minute limit is left out; the race still stands
        const b = Number(q.get('beat')), beat = q.has('beat') && race === netId(c) && Number.isFinite(b) && b >= c.medals[0] * 0.5 && b <= 300 ? Math.round(b * 100) / 100 : null;
        this.challenge = { id: c.id, beat };
        this.pending = { kind: 'race', c, beat };
      }
    } else if (at != null) {
      const v = at.split(',').map(s => s.trim() === '' ? NaN : Number(s));
      if (v.length >= 2 && v.length <= 3 && v.every(Number.isFinite)) {
        const [x0, z0, x1, z1] = this.bounds();
        this.pending = { kind: 'place', x: clamp(v[0], x0, x1), z: clamp(v[1], z0, z1), yaw: v.length > 2 ? Math.atan2(Math.sin(v[2]), Math.cos(v[2])) : 0 };
      }
    }
    for (const k of [...KEYS, ...ALSO]) q.delete(k);
    const s = q.toString();
    history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }
  // the mapped area, a little inside its edge
  bounds() {
    const B = this.g.world && this.g.world.bounds;
    return B ? [B[0] / 10 + 30, B[1] / 10 + 30, B[2] / 10 - 30, B[3] / 10 - 30] : [-2900, -1900, 2000, 2600];
  }
  // the named place nearest a point, for "near ..."
  near(x, z) {
    let best = null, bd = 1e9;
    for (const p of (this.g.hud && this.g.hud.places) || []) { const d = Math.hypot(p.x - x, p.z - z) * (p.rank <= 60 ? 1 : 1.6); if (d < bd) { bd = d; best = p; } }
    return best && bd < 600 ? shortName(best.name) : '';
  }
  // somewhere to stand at or next to (x, z): a roof, a doorway or the middle of a street moves to the nearest free walk
  stand(x, z) {
    const S = this.g.spawns;
    try {
      if (S.ok(x, z)) return [x, z];
      const q = S.settle(x, z, 40); if (S.ok(q[0], q[1])) return q;
      const L = S.legacy({ x, z }, ''); return [L.x, L.z];
    } catch { return [x, z]; }
  }
  // the shared spot, ready to start at (null if this visit didn't come from one)
  spot() {
    const p = this.pending; if (!p || p.kind !== 'place') return null;
    if (!p.spawn) { const [x, z] = this.stand(p.x, p.z); p.spawn = { x, z, yaw: p.yaw, name: this.near(x, z) }; }
    return p.spawn;
  }
  // what the title card says
  titleInfo() {
    const p = this.pending; if (!p) return null;
    if (p.kind === 'race') {
      const c = p.c, mode = modeOf(c);
      return { kick: `A challenge · ${MODES[mode].kick}`, text: p.beat ? `A friend finished ${c.name} in ${fmtTime(p.beat)}. Beat it!` : `A friend sent you a race: ${c.name}.`, play: 'Play', sub: `To the start pad, ${RIDE[mode]}` };
    }
    if (p.kind === 'game') { const e = this.g.fun.games.get(p.id); return { kick: `A challenge · ${e.name}`, text: p.beat ? `A friend ${DARES[p.id].did(p.beat)}. Beat it!` : `A friend sent you a game: ${e.name}.`, play: 'Play', sub: e.place }; }
    const s = this.spot();
    if (this.g.mp && this.g.mp.code) return { kick: 'A friend is waiting', text: `Come along! Your friend is ${s.name ? 'near ' + (/^(Main|South|Bardeen) Quad|Union$|^Alma Mater|^Main Library|Plots$|Arboretum$/.test(s.name) ? 'the ' : '') + s.name : 'on campus'}.`, play: 'Join them', sub: 'You start right next to each other' };
    return { kick: 'A shared spot', text: `A friend sent you a spot ${s.name ? 'near ' + s.name : 'on campus'}.`, play: 'Play', sub: 'Start right where they were' };
  }
  // the title card's Play: start at the race pad (and the race starts) or at the spot
  play() {
    const p = this.pending, g = this.g; if (!p) return;
    if (p.kind === 'place') { const s = this.spot(); g.hud.startPlay(s); this.arrived(s); return; }
    if (p.kind === 'game') { this.dared(p.id); return; }
    const c = p.c, f = c.rings[0], s = { x: c.pad[0], z: c.pad[1], yaw: Math.atan2(f[0] - c.pad[0], -(f[2] - c.pad[1])), name: c.name };
    this.bringing = true; g.hud.startPlay(s); this.arrived(s);
    // the countdown starts a moment later, once the campus is on screen
    const R = g.fun && g.fun.races;
    setTimeout(() => { this.bringing = false; try { if (g.state === 'play' && R && !R.run) R.start(c); } catch (e) { console.warn(e); } }, 900);
  }
  // a dare: start beside the game, and it opens by itself as soon as it can be played (its own prompt does it)
  async dared(id) {
    const g = this.g, D = DARES[id], e = g.fun.games.get(id), s = { x: D.at[0], z: D.at[1], yaw: D.yaw, name: e.place }, wait = (ms) => new Promise(r => setTimeout(r, ms)); this.bringing = true; try { g.hud.startPlay(s); this.arrived(s); await wait(900); if (e.door) g.fun.games.go(id);
    for (let i = 0; i < 300; i++) { const q = g.activities.prompt; if (g.state !== 'play' && i > 8 && g.fun.busy()) return; if (g.state === 'play' && q && q.onInteract && q.label.includes(e.name)) { q.onInteract(); return; } await wait(120); } } finally { this.bringing = false; }
  }
  // a link brought the player somewhere (the title card, or the picker's "Shared spot")
  arrived(s) {
    this.pending = null;
    bus.emit('travel', { name: s.name || '', x: s.x, z: s.z, via: 'link' });
  }

  // ------------------------------------------------------------------ making a link
  base() { return LIVE ? SITE : location.origin + location.pathname; }
  // a finished race: "beat my time"
  race(c, t, anchor) {
    const url = `${this.base()}?race=${encodeURIComponent(netId(c))}&beat=${(+t).toFixed(2).replace(/\.?0+$/, '')}`;
    return this.send('race', url, `I finished ${c.name} in ${fmtTime(t)} in UIUC Simulator. Beat it!`, anchor);
  }
  // a finished game: "beat my score"
  game(id, n, anchor) { const D = DARES[id], on = D.daily && this.playedOn; return this.send('game', `${this.base()}?game=${id}&beat=${Math.floor(n)}${D.v ? '&v=' + D.v : ''}${on ? '&on=' + on : ''}`, `I ${DARES[id].did(Math.floor(n))} in ${this.g.fun.games.get(id).name} in UIUC Simulator. Beat it!`, anchor); }
  // the day whose course a game is to lay out: the one of the link you came with, or today
  dayOf(id, today) { const c = this.challenge; return this.playedOn = c && c.id === id && c.on || today; }
  // your friend's line on the results card of a game they dared you to: [[name, value]], and whether you beat it
  versus(id, n) { const c = this.challenge; return !c || c.id !== id || !c.beat ? null : { beat: c.beat, won: n > c.beat || n >= DARES[id].max }; }
  // where you are now (indoors: the building's door)
  place(anchor) {
    const s = this.here();
    const url = `${this.base()}?at=${s.x.toFixed(1)},${s.z.toFixed(1)},${s.yaw.toFixed(2)}`;
    return this.send('place', url, `Meet me ${s.name ? (s.inside ? 'at ' : 'near ') + s.name : 'on campus'} in UIUC Simulator`, anchor);
  }
  here() {
    const g = this.g, I = g.interiors, IN = I && I.inside;
    if (IN) {
      const d = IN.door.kind === 'hero' ? (I.doorOf(IN.door.key, 0) || IN.door) : IN.door, s = g.spawns.atDoor(d, IN.it.name);
      return { x: s.x, z: s.z, yaw: s.yaw, name: shortName(IN.it.name) || IN.it.name, inside: true };
    }
    const P = g.player.pos, [x, z] = this.stand(P.x, P.z), yaw = Math.atan2(Math.sin(g.rig.yaw), Math.cos(g.rig.yaw));
    return { x, z, yaw, name: this.near(x, z) };
  }
  // the share sheet on phones, else the clipboard; resolves 'shared', 'copied', 'shown' (couldn't copy: the link is
  // shown to copy by hand) or 'cancelled'
  async send(kind, url, text, anchor) {
    let how = null;
    if (isTouch && navigator.share) {
      try { await navigator.share({ title: 'UIUC Simulator', text, url }); how = 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    if (!how && await copy(url)) { how = 'copied'; this.toast('Link copied', 'Paste it to a friend', anchor); }
    if (!how) { this.toast('Copy this link', '', anchor, url); return 'shown'; }
    bus.emit('share', { kind });
    return how;
  }
  // A short note, above any menu or card. Given the button that made the link, it sits right over that button (so it
  // covers nothing else); a link that couldn't be copied is shown beside it, to copy by hand.
  toast(title, text, anchor, url) {
    let el = this.tEl; if (!el) { el = this.tEl = document.createElement('div'); el.id = 'share-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const r = anchor && anchor.isConnected ? anchor.getBoundingClientRect() : null, over = !!r && !url, below = !!r && !over && r.top < 140;
    el.innerHTML = over ? `${CHECK}<b>${esc(title)}</b>` : `<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}${url ? `<input readonly value="${esc(url)}" aria-label="Link">` : ''}`;
    el.classList.toggle('keep', !!url); el.classList.remove('on');
    el.classList.toggle('over', over); el.classList.toggle('below', below);
    el.style.minWidth = over ? r.width + 'px' : ''; el.style.height = over ? r.height + 'px' : '';
    const w = el.offsetWidth, cx = r ? r.left + r.width / 2 : innerWidth / 2;
    el.style.left = clamp(cx, w / 2 + 10, innerWidth - w / 2 - 10) + 'px';
    el.style.top = (over ? r.top + r.height / 2 : r ? (below ? r.bottom + 10 : r.top - 10) : innerHeight * 0.3) + 'px';
    void el.offsetWidth; el.classList.add('on');
    const inp = el.querySelector('input'); if (inp) { inp.focus({ preventScroll: true }); inp.select(); }
    clearTimeout(this.tT); this.tT = setTimeout(() => el.classList.remove('on', 'keep'), url ? 9000 : 2400);
  }
}

async function copy(s) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(s); return true; } } catch { /* fall back */ }
  try {
    const t = document.createElement('textarea'); t.value = s; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  } catch { return false; }
}
