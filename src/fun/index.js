// Fun: the joy layer. Acorns (the campus currency) earned from everything, quest-giving students, hoverboard ring
// races, Chime Hero at Altgeld, Quad disc golf, a cosmetics shop, secrets and small surprises.
// Everything is procedural (geometry, canvas textures, WebAudio) and saved to localStorage ('uiuc.fun').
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
import { bus } from '../bus.js';
import { SEMESTERS } from '../progress.js';

const KEY = 'uiuc.fun';
// where you stand by lifetime acorns earned: the semesters of the credit-hour ladder (src/progress.js, which also runs
// the semester-up moment), so the shop, the quests tab and the passport all say the same thing
export const RANKS = SEMESTERS.map(S => [S.at, S.name]);

export class Fun {
  constructor(game) {
    this.g = game; this.t = 0; this.ready = false;
    this.s = this.load();
    this.ui = new UI(this);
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
    this.secrets = new Secrets(this);
    this.tabs = new Tabs(this);
    this.hook();
    game.activities.extra.push((P) => this.prompt(P));
  }
  load() {
    const d = { v: 1, pts: 0, earned: 0, quests: {}, races: {}, songs: {}, golf: { best: null, holes: {}, rounds: 0 }, owned: [], eq: {}, secrets: {}, pinto: 0, stats: {} };
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...d, ...s, golf: { ...d.golf, ...(s.golf || {}) } }; } catch { return d; }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  rank(e = this.s.earned) { let r = RANKS[0]; for (const k of RANKS) if (e >= k[0]) r = k; return r; }
  nextRank(e = this.s.earned) { return RANKS.find(k => k[0] > e) || null; }
  // add acorns with the counter pop; why is a short label shown under the "+N"
  award(n, why = '', opts = {}) {
    if (!n) return;
    this.s.pts += n; this.s.earned += n; this.save();
    this.ui.setPoints(this.s.pts, true); this.ui.pop(n, why);
    if (!opts.quiet) this.sfx.coin(n);
    const P = this.g.player.pos;
    if (n >= 25 && !opts.noFx) this.fx.burst('spark', P.x, P.y + 1.2, P.z, Math.min(40, 8 + n / 10), { speed: 3, up: 0.9 });
    // (a new semester is noticed and celebrated by src/progress.js, which watches s.earned)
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
    // toasts and a "you got it" splash never share the screen (on a phone both sit mid-screen): a toast that lands
    // during a splash waits for it to clear, and a splash moves any toast already showing to after it
    const t0 = g.hud.toast.bind(g.hud), live = [];
    // during a race or a Chime Hero song the middle of a phone screen is the race HUD / the note highway: news toasts
    // (opt.ambient: players arriving, welcomes, goals and tokens found in passing) wait until it is over, the last few
    // kept, then come one after another. A reply to something you just did ("Busy", "Not now") always shows at once
    const held = [];
    this.holdToasts = () => !!(this.races.run || this.chime.on);
    this.flushToasts = () => { held.splice(0).forEach(([a, b, c, o], i) => setTimeout(() => g.hud.toast(a, b, c, o), 1200 + i * 700)); };
    g.hud.toast = (title, text, ms = 4800, opt) => {
      if (opt && opt.ambient && this.holdToasts()) { if (!held.some(h => h[0] === title && h[1] === text)) held.push([title, text, ms, opt]); if (held.length > 3) held.shift(); return; }
      const w = (this.ui.splashUntil || 0) - performance.now();
      if (w > 0) { setTimeout(() => g.hud.toast(title, text, ms, opt), w + 150); return; }
      const box = g.hud.$('#toasts'), last = box && box.lastElementChild;
      t0(title, text, ms);
      const el = box && box.lastElementChild;
      for (let i = live.length - 1; i >= 0; i--) if (!live[i].el.isConnected) live.splice(i, 1);
      if (el && el !== last) live.push({ title, text, ms, opt, el });
    };
    const ss = this.ui.showSplash.bind(this.ui);
    this.ui.showSplash = (...a) => {
      ss(...a);
      if (!(this.ui.splashUntil > performance.now())) return;          // held until the HUD shows again
      for (const L of live.splice(0)) if (L.el.isConnected) { L.el.remove(); g.hud.toast(L.title, L.text, L.ms, L.opt); }
    };
    // discovering a new named place
    const sb = g.hud.showBanner.bind(g.hud);
    g.hud.showBanner = (title, sub, kicker) => {
      if (kicker === 'Discovered') setTimeout(() => this.award(10, 'New place', { quiet: true, noFx: true }), 700);
      if (this.races.run || this.chime.on || performance.now() < (this.ui.splashUntil || 0)) return; // keep the race timer and our splashes clear of place banners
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
  goal() { return this.golf.goal() || this.races.goal() || this.quests.goal(); }
  track() { const T = this.g.tracker; if (T) { T.sel = 'fun'; T.t = 0; } }

  // one "E" prompt for everything in the fun layer (the nearest wins inside activities)
  prompt(P) {
    if (this.g.state !== 'play') return null;
    let best = null;
    for (const m of [this.quests, this.races, this.golf, this.chime, this.secrets]) {
      const c = m.prompt && m.prompt(P); if (c && (!best || c.d < best.d)) best = c;
    }
    return best;
  }
  busy() { return !!(this.races.run || this.golf.round || this.chime.on || this.quests.timed()); }
  // a big moment (a medal, a semester, graduation: ui.splashUntil) is on screen. Cards wait for it (social card()), and
  // the interaction prompt and travel tips hide under body.splash-up (hud.js)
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
    this.quests.update(dt);
    this.races.update(dt);
    this.chime.update(dt);
    this.golf.update(dt);
    this.secrets.update(dt);
    this.shop.update(dt);
    this.fx.update(dt);
    const hold = this.holdToasts && this.holdToasts(); if (this.wasHolding && !hold) this.flushToasts(); this.wasHolding = hold;
    const sp = this.splashing(); if (sp !== this.splashUp) { this.splashUp = sp; document.body.classList.toggle('splash-up', sp); }
    this.hudLine();
  }
  // the objective panel under the goal line: disc golf and races draw their own, quests and hints go here
  hudLine() {
    const Q = this.quests, a = Q.active;
    if (this.golf.hole) return;
    if (this.races.run) { this.ui.setQuestHUD('', '', ''); return; }
    if (this.golf.round) { this.ui.setQuestHUD('Disc golf · round ' + this.golf.score(), '', '', null); return; }
    const T = this.g.tracker, onCompass = T && T.cur && T.cur.id === 'fun'; // the goal line already says it
    if (a) { const o = Q.goal(); this.ui.setQuestHUD('Quest · ' + a.def.title, onCompass ? '' : o ? o.label : a.def.brief, o && o.progress, o && o.frac); return; }
    const h = Q.goal();
    if (h && !onCompass) this.ui.setQuestHUD('Next', h.label, '', null); else this.ui.setQuestHUD('', '', '');
  }
}
