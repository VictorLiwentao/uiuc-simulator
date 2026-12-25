// Fun: the joy layer. Acorns (the campus currency) earned from everything, quest-giving students, hoverboard ring
// races, Chime Hero at Altgeld, Quad disc golf, a cosmetics shop, secrets and small surprises.
// Everything is procedural (geometry, canvas textures, WebAudio) and saved to localStorage ('uiuc.fun').
import { GameHud } from './gamehud.js';
import { Actors } from './actors.js';
import { UI, Dialogue } from './ui.js';
import { Sfx } from './sfx.js';
import { FX } from './fx.js';
import { Quests } from './quests.js';
import { Races } from './races.js';
import { ChimeHero } from './chimehero.js';
import { DiscGolf } from './discgolf.js';
import { Shop } from './shop.js';
import { Secrets } from './secrets.js';
import { Tabs } from './tabs.js';
import { Games } from './games.js';
import { WallRun } from '../wall/index.js';
import { Planets } from '../planets/index.js';
import { Soon, LATER, fetchGames } from './soon.js';
import { bus } from '../bus.js';
import { LADDER } from '../degree/ladder.js';

const KEY = 'uiuc.fun';
export class Fun {
  constructor(game) {
    this.g = game; this.t = 0; this.ready = false;
    this.s = this.load();
    this.ui = new UI(this); this.gameHud = new GameHud(this.g); this.actors = new Actors(this.g);
    this.sfx = new Sfx(this);
    this.fx = new FX(this);
    this.dlg = new Dialogue(this);
    this.ui.setPoints(this.s.pts, false);
    this.listeners = {};
    this.shop = new Shop(this);
    this.quests = new Quests(this);
    this.races = new Races(this);
    this.chime = new ChimeHero(this);
    this.golf = new DiscGolf(this);
    this.room = null;   // (room: the game inside a building that has your hands, ../interiors/playmode.js)
    this.secrets = new Secrets(this);
    this.wall = new WallRun(this); this.planets = new Planets(this); for (const id in LATER) this[id] = new Soon(this, id);
    this.stages = [this.wall, this.tower, this.lane, this.tide, this.rink, this.tag, this.planets];   // games that take the whole screen: each has on, prompt(P), update(dt)
    this.markD = 1e9; this.n1 = this.n2 = 1e9;
    this.games = new Games(this); bus.on('interior', (d) => this.games.star(!!(d && d.on)));   // (every game with its badge, record and way there: one entry each)
    this.tabs = new Tabs(this);
    this.hook();
    game.activities.extra.push((P) => this.prompt(P));
  }
  load() {
    const d = { v: 1, pts: 0, earned: 0, quests: {}, races: {}, songs: {}, golf: { best: null, holes: {}, rounds: 0 }, owned: [], eq: {}, secrets: {}, pinto: 0, stats: {} };
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...d, ...s, golf: { ...d.golf, ...(s.golf || {}) } }; } catch { return d; }
  }
  fetchGames() { return fetchGames(this); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  // where you stand on the way to your degree (src/degree), so the shop, the quests tab and the passport all say the same
  standing() { return this.g.degree ? this.g.degree.stand() : { n: 1, S: LADDER[0], next: LADDER[1], left: LADDER[1].h, k: 0 }; }
  // add acorns with the counter pop; why is a short label shown under the "+N"
  award(n, why = '', opts = {}) {
    if (!n) return;
    this.s.pts += n; this.s.earned += n; this.save();
    this.ui.setPoints(this.s.pts, true); this.ui.pop(n, why);
    if (!opts.quiet) this.sfx.coin(n);
    const P = this.g.player.pos;
    if (n >= 25 && !opts.noFx) this.fx.burst('spark', P.x, P.y + 1.2, P.z, Math.min(40, 8 + n / 10), { speed: 3, up: 0.9 });
  }
  spend(n) { if (this.s.pts < n) return false; this.s.pts -= n; this.save(); this.ui.setPoints(this.s.pts, true); return true; }
  on(ev, fn) { (this.listeners[ev] || (this.listeners[ev] = [])).push(fn); }
  emit(ev, data) { for (const fn of this.listeners[ev] || []) fn(data); }
  // stats counters (squirrels fed, rings flown, songs played ...)
  bump(k, n = 1) { this.s.stats[k] = (this.s.stats[k] || 0) + n; }

  // ---------------------------------------------------------------- hooks into the rest of the game (runtime wraps; no file edits)
  hook() {
    const g = this.g, A = g.activities;
    // journal goals: 100 acorns the first time each is completed
    const done = A.done;
    A.done = (id, title, text) => {
      const first = !A.isDone(id);
      done.call(A, id, title, text);
      if (first) setTimeout(() => this.award(id === 'pinto' ? 200 : 100, 'Journal goal'), 900);
      this.emit('journal', id);
    };
    // Block I tokens
    if (g.collect) {
      const c0 = g.collect.collect.bind(g.collect);
      g.collect.collect = (it) => { c0(it); const all = g.collect.count() === g.collect.total; this.award(all ? 300 : 25, all ? 'Every Block I!' : 'Block I'); };
    }
    // overheard conversations
    if (g.chatter && g.chatter.onHeard) { const h = g.chatter.onHeard; g.chatter.onHeard = () => { h(); this.award(5, 'Overheard', { quiet: true, noFx: true }); }; }
    // during a race or a Chime Hero song the news waits: place names, the next splash, and toasts about things in
    // passing (opt.ambient: players arriving, welcomes, goals and tokens found), the last few of those kept. A reply to
    // something you just did ("Busy", "Not now") always shows at once. (A splash and a toast at the same time: the
    // toast waits, hudlayout.js)
    const t0 = g.hud.toast.bind(g.hud), held = this.heldToasts = []; this.newsT = 0;
    g.hud.holdNews = () => !!(this.hands() || this.gameHud.owner || this.chime.on || this.stages.some(m => m.on) || (g.cardinals && g.cardinals.news));   // (and while you follow a cardinal)
    g.hud.toast = (title, text, ms = 4800, opt) => {
      if (opt && opt.ambient && (g.hud.holdNews() || !g.hud.turn(''))) { if (!held.some(h => h[0] === title && h[1] === text)) held.push([title, text, ms, opt, performance.now()]); if (held.length > 4) held.shift(); return; }
      t0(title, text, ms, opt);
    };
    // (and the big "Goal complete")
    const c0 = g.hud.celebrate.bind(g.hud), waits = this.heldGoals = []; this.goalT = 0; g.hud.celebrate = (a, b) => { if (g.hud.holdNews() || this.goalT > 0 || this.splashing()) waits.push([a, b]); else { this.goalT = 4.5; this.lastGoal = [a, b]; c0(a, b); } };
    // discovering a new named place
    const sb = g.hud.showBanner.bind(g.hud);
    g.hud.showBanner = (title, sub, kicker, late) => {   // (late: found before, but it could not be said)
      if (kicker === 'Discovered' && !late) setTimeout(() => this.award(10, 'New place', { quiet: true, noFx: true }), 700);
      sb(title, sub, kicker);
    };
    // squirrels (fed: 5, new friend: 25, Pinto Bean counts toward a secret)
    // (credit() is the moment the pecan changes paws; older builds credited inside feed())
    const S = A.squirrels, fn = S && (S.credit ? 'credit' : S.feed ? 'feed' : null);
    if (fn) {
      const f0 = S[fn].bind(S);
      S[fn] = (sq) => {
        const st = A.state, key = sq.pinto ? 'pinto' : 'sq' + sq.id, isNew = !(st.fed || []).includes(key);
        f0(sq);
        this.bump('fed');
        this.emit('feed', { sq, isNew }); bus.emit('feed', { pinto: !!sq.pinto, first: isNew });
        if (!sq.pinto) this.award(isNew ? 25 : 5, isNew ? 'New friend' : 'Snack time', { quiet: true });
      };
    }
    // minimap icons (quest givers, race pads, the songbook, disc golf) drawn over the HUD minimap
    const dm = g.hud.drawMinimap.bind(g.hud);
    g.hud.drawMinimap = () => { dm(); if (g.hud.miniOverride) return; try { this.tabs.drawMinimap(g.hud.miniCtx); } catch (e) { /* never break the HUD */ } };   // none underground
    // the same icons on the big map in the menu
    const menu = g.hud.menu;
    if (menu.tab_map) { const tm = menu.tab_map.bind(menu); menu.tab_map = (root) => { tm(root); try { this.tabs.drawBigMap(root, menu); } catch (e) { /* ignore */ } }; }
  }
  // the compass goal line (the Tracker exists only after us): one entry that follows the active quest or race
  hookTracker() {
    const T = this.g.tracker; if (!T || this.tracked) return; this.tracked = true;
    T.defs.unshift(['fun', () => this.goal() ? this.goal().label : '', () => { const q = this.goal(); return q ? [q.x, q.z] : null; }]);
    if (this.s.earned === 0 && !Object.keys(this.s.quests).length) this.track(); // new players: the compass points at Wren first
  }
  goal() { return this.g.activities.classGoal() || this.golf.goal() || this.races.goal() || this.quests.goal(); }
  track() { const T = this.g.tracker; if (T) { T.sel = 'fun'; T.t = 0; } }

  // one "E" prompt for everything in the fun layer (the nearest wins inside activities)
  prompt(P) {
    if (this.g.state !== 'play') return null;
    let best = null;
    for (const m of [this.quests, this.races, this.golf, this.chime, ...this.stages, this.secrets]) {
      const c = m.prompt && m.prompt(P); if (c && (!best || c.d < best.d)) best = c;
    }
    return best;
  }
  busy() { return !!(this.room || this.races.run || this.races.finale || this.golf.round || this.chime.on || this.stages.some(m => m.on) || this.quests.timed()); }
  // are you taken: in a game (online ones too, if online is asked for), indoors or underground, or late for class? Then what the campus
  // outside has to offer (event cards and markers, travel tips, the daily card) waits
  taken(online) { const g = this.g, A = g.activities, J = g.social && g.social.jobs; return this.busy() || !!g.indoors || !!(g.space && g.space.on) || !!(A && A.pp) || !!(online && J && J.busy()); }
  // which game has your hands this moment, if any: 'room' (one inside a building), 'race bike' (or board, suit), 'golf'.
  // The screen goes quiet for it (body class in-game + g-room, g-race ...: what that hides is one list, gamehud.js) and
  // whatever wants to say something waits (holdNews)
  hands() { const r = this.races; return this.room ? 'room' : r.run ? `race ${r.run.mode}` : r.finale ? 'race' : this.golf.hole ? 'golf' : ''; }
  quiet() {
    const h = this.hands(); if (h === this.had) return; const was = this.had; this.had = h;
    const C = document.body.classList; for (const c of [...C]) if (c === 'in-game' || c.startsWith('g-')) C.remove(c); if (h) C.add('in-game', ...h.split(' ').map(x => 'g-' + x)); if (h && !was) this.ui.clear();
  }
  // a big moment (a medal, a semester, graduation: ui.splashUntil) is on screen: cards wait for it (social card())
  splashing() { return performance.now() < ((this.ui && this.ui.splashUntil) || 0); }

  // the equipped deck, bike paint and hat go on (main.js calls this before the shader warm-up, so their shader
  // variants are compiled while loading rather than on the first ride)
  prime() { if (!this.ready) { this.ready = true; this.hookTracker(); this.shop.apply(); } }
  update(dt) {
    const g = this.g; this.t += dt;
    this.prime();
    this.dlg.update(dt);
    this.ui.update(dt);
    if (g.state === 'title') return;
    this.markD = this.n2; this.n1 = this.n2 = 1e9; this.quests.update(dt);
    this.races.update(dt);
    this.chime.update(dt);
    for (const m of this.stages) m.update(dt);
    this.fx.quiet(!!(this.stages.some(m => m.on) || this.chime.on || this.races.run || this.golf.round));   // (no "!" over campus while a game is on)
    this.golf.update(dt);
    this.secrets.update(dt);
    this.shop.update(dt);
    this.fx.update(dt);
    if (this.heldToasts.length) for (let i = this.heldToasts.length - 1; i >= 0; i--) { const o = this.heldToasts[i][3]; if (o.here && !o.here()) this.heldToasts.splice(i, 1); }   // (a word about a thing you have left behind: dropped)
    if (this.newsT > 0) this.newsT -= dt; else if (this.heldToasts.length && !g.hud.holdNews() && g.hud.saying() !== 'toast' && g.hud.turn('toast', this.heldToasts[0][4])) { const h = this.heldToasts.shift(), [a, b, ms] = h; g.hud.toast(a, b, ms, { ...h[3], ambient: false }); this.newsT = Math.min(3.5, h[2] / 1000); }   // (what waited comes one after the other, not all at once)
    if (this.goalT > 0) this.goalT -= dt; else if (this.heldGoals.length && !g.hud.holdNews() && !this.splashing()) g.hud.celebrate(...this.heldGoals.shift());
    this.quiet(); this.hudLine();
  }
  // the objective panel under the goal line: disc golf and races draw their own, quests and hints go here
  markNear(d) { if (d < this.n1) { this.n2 = this.n1; this.n1 = d; } else if (d < this.n2) this.n2 = d; }   // (how far the second nearest '!' is: npc.js)
  hudLine() {
    const Q = this.quests, a = Q.active;
    const T = this.g.tracker, onCompass = T && T.cur && T.cur.id === 'fun'; // the goal line already says it
    if (this.golf.hole) { this.ui.setQuestHUD('', '', ''); return; }
    if (this.races.run || a && onCompass && this.gameHud.owner) { this.ui.setQuestHUD('', '', ''); return; }   // (a request with its own score on the screen says it there)
    if (a) { const o = Q.goal(); this.ui.setQuestHUD('Quest · ' + a.def.title, onCompass ? '' : o ? o.label : a.def.brief, o && o.progress, o && o.frac); return; }
    this.ui.setQuestHUD('', '', '');
  }
}
