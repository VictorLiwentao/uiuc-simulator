// Campus events on a shared schedule with no server: every 15 minutes of UTC wall-clock time a 3-minute event starts,
// rotating Snowball Showdown (:00) · Hoverboard Rally (:15) · Quad Tag (:30) · Flash Mob (:45). Every client computes
// the same schedule from Date.now(), so everyone online sees the same event at the same moment. A card two minutes
// before (and when it goes live) lets players gather; the zone shows on the compass, minimap and ground.
// Message: ['es', slot, score] each player's own event score (snowball points, flash-mob moves), on change.
import { isTouch } from '../config.js';
import { groundRing, disposeObj, buildSnowman, buildMound } from './fx.js';
import { esc, fmtT, fmtD, ord, rng, num } from './util.js';
import { Race, Tag, RALLY } from './jobs.js';
import { bus } from '../bus.js';
import { GROUND } from '../layers.js';

export const SLOT = 15 * 60e3, LIVE = 3 * 60e3, WARN = 120e3;
export const EVENTS = [
  { k: 'snow', name: 'Snowball Showdown', where: 'Main Quad', c: [4, -40], r: 70, icon: '❄', blurb: 'Snowballs for everyone, snow or not. Splat players for 2 points and snowmen for 1.' },
  { k: 'rally', name: 'Hoverboard Rally', where: 'Illini Union', c: [-12, -174], r: 40, icon: '🏁', blurb: 'A mass hoverboard race from the Illini Union to Memorial Stadium. Fly through every ring.' },
  { k: 'tag', name: 'Quad Tag', where: 'Main Quad', c: [4, -30], r: 55, icon: '🏃', blurb: "Tag on the Main Quad. Whoever is IT chases everyone else. Least time as IT wins." },
  { k: 'mob', name: 'Flash Mob', where: 'Alma Mater', c: [-108, -278], r: 30, icon: '💃', blurb: 'Everyone dances together at the Alma Mater. Hit the called moves on the beat.' },
];
const MOVES = [{ k: 'cheer', ic: '🙌', label: 'Cheer' }, { k: 'clap', ic: '👏', label: 'Clap' }, { k: 'point', ic: '👉', label: 'Point' }, { k: 'spin', ic: '🌀', label: 'Spin' }];
const RALLY_GO = 20e3, MOB_BEAT = 3000, MOB_LEAD = 2400, MOB_WIN = 450;
const mod = (a, n) => ((a % n) + n) % n;

const AWAY = 25;   // [m] so far outside its ring you have gone on, and it lets you be
export class Events {
  constructor(S) {
    this.S = S; this.g = S.g; this.slot = null; this.joined = false; this.score = 0; this.sentScore = -1; this.esT = 0;
    this.cards = new Set(); this.hudOwner = false; this.snowmen = []; this.mounds = [];
    this.zone = null;
    S.mp.on('es', (a, id) => {
      const slot = num(a[0], 0, 1e9), sc = num(a[1], 0, 999); if (slot === null || sc === null || !S.snow.allow(id, 's', 3)) return;
      const d = S.peerData(id); d.es = Math.round(sc); d.esSlot = slot;
    });
    // flash mob buttons
    this.movesEl = S.$('#soc-moves');
    this.movesEl.innerHTML = MOVES.map((m, i) => `<div class="mv" data-i="${i}"><div class="rg"></div><span class="ic">${m.ic}</span>${isTouch ? m.label : `<kbd>${i + 1}</kbd>`}</div>`).join('');
    this.movesEl.querySelectorAll('.mv').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.press(+b.dataset.i); }));
  }
  byKind(k) { return EVENTS.find(e => e.k === k); }
  info(now = this.S.now()) { const slot = Math.floor(now / SLOT), start = slot * SLOT; return { slot, start, end: start + LIVE, ev: EVENTS[mod(slot, EVENTS.length)], live: now < start + LIVE, now }; }
  // upcoming events: [{ ev, start, live }]
  schedule(n = 4) {
    const I = this.info(), out = []; let s = I.live ? I.slot : I.slot + 1;
    for (let i = 0; i < n; i++, s++) out.push({ ev: EVENTS[mod(s, EVENTS.length)], start: s * SLOT, live: s === I.slot && I.live, slot: s });
    return out;
  }
  cur() { const I = this.info(); return I.live ? I.ev : null; }
  // in it, and still there: walk past a flash mob and on, and it no longer holds its music, your friends' cards or the
  // small things of campus (play/meets.js) for you; come back and you go on where you were
  inside() { if (!this.joined) return false; const I = this.info(), P = this.g.player.pos; return I.live && (I.ev.k === 'rally' || Math.hypot(P.x - I.ev.c[0], P.z - I.ev.c[1]) < I.ev.r + AWAY); }
  snowballs() { const I = this.info(); return I.live && I.ev.k === 'snow'; }
  // debug: jump the event clock to sec seconds into the next event of kind k (negative: before it starts)
  debugJump(k, sec = 0) {
    const real = Date.now(); let s = Math.floor(real / SLOT) + 1;
    while (EVENTS[mod(s, EVENTS.length)].k !== k) s++;
    this.S.offset = s * SLOT + sec * 1000 - real;
  }
  goThere(ev, slot = this.slot) {
    this.asked = slot;   // (you said yes to this one)
    const P = this.g.player, a = Math.atan2(P.pos.x - ev.c[0], P.pos.z - ev.c[1]), r = ev.k === 'rally' ? 8 : ev.r * 0.6;
    this.S.travel(ev.c[0] + Math.sin(a) * r, ev.c[1] + Math.cos(a) * r, Math.atan2(ev.c[0] - P.pos.x, -(ev.c[1] - P.pos.z)));
  }
  addScore(n) { this.score += n; }
  // snowball hits during the showdown
  onSplat(thrower, victim) {
    if (!this.snowballs() || !this.joined) return;
    if (this.S.isMe(thrower) && !this.S.isMe(victim)) this.addScore(2);
  }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    const S = this.S, g = this.g, P = g.player.pos, I = this.info(), ev = I.ev, busy = (g.fun && g.fun.taken()) || (g.guide && g.guide.run);   // (in the middle of another game, indoors, underground, or in Orientation: an event waits until it's over)
    // an event that was live has ended (its 3 minutes are up, or the clock moved on)
    if (this.liveSlot != null && (!I.live || this.liveSlot !== I.slot)) { const s = this.liveSlot; this.liveSlot = null; this.end(s); }
    if (this.slot !== I.slot) { this.slot = I.slot; this.reset(); }
    if (I.live) this.liveSlot = I.slot;
    this.hudOwner = false;
    // the zone ring, on the ground, when it's soon or live
    const nx = this.schedule(1)[0], soon = (nx.start - I.now) <= WARN, zev = I.live ? ev : soon ? nx.ev : null;
    if (this.zone && this.zone.userData.k !== (zev && zev.k)) { this.g.scene.remove(this.zone); disposeObj(this.zone); this.zone = null; }
    if (zev && !this.zone) { this.zone = groundRing(zev.r, '#ffd25a', 0.22, 4); this.zone.userData.k = zev.k; this.zone.position.set(zev.c[0], GROUND.mark, zev.c[1]); this.g.scene.add(this.zone); }   // (a hand's breadth wide whatever its radius)
    if (this.zone) this.zone.visible = S.playing();
    if (zev) {
      this.zone.material.opacity = 0.3 + 0.15 * Math.sin(S.t * 2.5);
      const d = Math.hypot(P.x - zev.c[0], P.z - zev.c[1]);
      if (d > zev.r && !busy && !(I.live && this.joined && ev.k === 'rally')) S.mark({ x: zev.c[0], y: 4, z: zev.c[1], label: zev.name, color: '#ffd25a', icon: zev.icon, shape: 'diamond' });
    }
    if (!I.live) {
      const left = (nx.start - I.now) / 1000;
      if (soon && S.playing()) {
        const d = Math.hypot(P.x - nx.ev.c[0], P.z - nx.ev.c[1]);
        // two minutes out (only when others are online: alone, the "live now" card is enough)
        if (d > nx.ev.r && !this.cards.has('soon' + nx.slot) && !S.jobs.busy() && !busy && S.othersCount()) {
          this.cards.add('soon' + nx.slot);
          S.card({ id: 'ev-soon', kicker: `Campus event · in ${fmtT(left)}`, title: `${nx.ev.icon} ${nx.ev.name}`, text: `${nx.ev.where} · ${fmtD(d)} away. ${nx.ev.blurb}`, yes: 'Go there', onYes: () => this.goThere(nx.ev, nx.slot), ttl: 18, prio: 1 });
        }
        if (d < nx.ev.r + 10 && !busy) {
          this.hudOwner = true; const here = this.here(nx.ev);
          S.panel(`<div class="k"><span>Campus event</span><span>${here} here</span></div><div class="t">${nx.ev.icon} ${nx.ev.name}</div><div class="big">${fmtT(left)}</div><div class="d">${nx.ev.blurb}</div>`);
        }
      }
      return;
    }
    // ---- live
    const left = (I.end - I.now) / 1000, d = Math.hypot(P.x - ev.c[0], P.z - ev.c[1]), inZone = d < ev.r;
    if (busy && this.cards.has('live' + I.slot) && !this.joined) { S.closeCard(false, 'ev-live'); }
    const solo = ev.k === 'tag' && !S.othersCount();   // (tag with nobody else online: the computer students play, any time you like, ../tag/index.js)
    if (ev.k === 'tag' && !this.joined && g.fun && g.fun.tag.on && this.alone !== I.slot) { this.alone = I.slot; bus.emit('event', { kind: 'tag' }); }   // (that counts as having been there)
    const G = this.g.gadgets, flying = !!(G && G.air.active);   // (passing over on a line, a wing or from the cannon is not turning up: the rally used to pull you out of the air)
    if (!this.joined && inZone && !flying && S.playing() && !S.jobs.game && !S.jobs.lobby && !busy && !solo && ((ev.k !== 'rally' && !S.mp.code) || this.asked === I.slot)) this.join(I);   // (the rally puts you on its grid: only if you said yes, never for walking past the Union. In a room of your own nothing starts by itself: friends who meet on the Quad came for each other)
    if (this.joined && ev.k === 'tag' && d > ev.r + AWAY) { this.joined = false; if (S.jobs.game && S.jobs.game.event) S.jobs.finish(true); }
    const by = inZone && !flying && ev.k === 'rally' && this.asked !== I.slot, card = (by ? 'by' : 'live') + I.slot;   // (asked once wherever you are, and once more when you turn up)
    if (!this.joined && S.playing() && !this.cards.has(card) && !S.jobs.busy() && !busy && left > 30) {
      this.cards.add(card); this.cards.add('live' + I.slot);
      S.card({ id: 'ev-live', kicker: `Live now · ${fmtT(left)} left`, title: `${ev.icon} ${ev.name}`, text: `${ev.where} · ${fmtD(d)} away. ${ev.blurb}`, yes: solo ? 'Play' : 'Join', onYes: () => { if (solo) g.fun.tag.enter(); else this.goThere(ev); }, ttl: 18, prio: 1 });
    }
    if (!this.joined) return;
    if (busy && !S.jobs.game) { this.movesEl.classList.remove('on'); return; }   // (you started something else: the event keeps your place, and keeps quiet)
    if (ev.k === 'snow') this.updSnow(dt, I, left, inZone);
    else if (ev.k === 'mob') this.updMob(dt, I, left, inZone);
    else if (ev.k === 'rally') this.updRally(dt, I, left);
    else if (ev.k === 'tag') this.updTag(dt, I, left);
    // share my score
    this.esT -= dt;
    if (this.score !== this.sentScore && this.esT <= 0) { this.esT = 0.4; this.sentScore = this.score; S.mp.send('es', I.slot, this.score); }
  }
  // the event panel stays while you're around (wander far off and it gets out of the way; the marker stays)
  near(ev) { return Math.hypot(this.g.player.pos.x - ev.c[0], this.g.player.pos.z - ev.c[1]) < ev.r + AWAY; }
  solo() { return this.S.othersCount() ? '' : `<div class="d" style="opacity:.75">Nobody else here yet · invite a friend from the Online menu${isTouch ? '' : ' (N)'}</div>`; }
  here(ev) { let n = Math.hypot(this.g.player.pos.x - ev.c[0], this.g.player.pos.z - ev.c[1]) < ev.r + 10 ? 1 : 0; for (const [, r] of this.S.others()) if (Math.hypot(r.pos.x - ev.c[0], r.pos.z - ev.c[1]) < ev.r + 10) n++; return n; }
  reset() {
    this.joined = false; this.score = 0; this.sentScore = -1; this.rallyDone = false; this.mobHits = 0; this.mobN = 0; this.mobLast = -1; this.mobGot = -1;
    for (const s of this.snowmen) s.obj.visible = false; for (const m of this.mounds) m.visible = false;
    this.S.snow.targets = []; this.movesEl.classList.remove('on');
  }
  join(I) {
    const S = this.S, ev = I.ev;
    this.joined = true; S.closeCard(false, 'ev-live'); S.closeCard(false, 'ev-soon');
    bus.emit('event', { kind: ev.k });
    this.g.hud.showBanner(ev.name, `${ev.where} · ${fmtT((I.end - I.now) / 1000)} left`, `${ev.icon} Campus event`);
    S.snd.fanfare(); S.sendPresence();
    if (ev.k === 'snow') this.spawnSnowmen(I);
    if (ev.k === 'snow') this.g.hud.toast('Snowball Showdown', `${isTouch ? 'Tap Snow' : 'Press G'} to throw. Splat other players (+2) and the snowmen (+1).`, 5000);
    if (ev.k === 'mob') this.g.hud.toast('Flash Mob', `Dance with the crowd. When a move lights up, hit it as the ring closes${isTouch ? '' : ' (keys 1–4)'}.`, 5000);
  }
  // ------------------------------------------------------------------ snowball showdown
  spawnSnowmen(I) {
    const ev = I.ev, R = rng(I.slot * 7 + 3), S = this.S;
    while (this.snowmen.length < 8) { const obj = buildSnowman(); obj.visible = false; this.g.scene.add(obj); this.snowmen.push({ obj }); }
    while (this.mounds.length < 6) { const m = buildMound(); m.visible = false; this.g.scene.add(m); this.mounds.push(m); }
    S.snow.targets = [];
    this.snowmen.forEach((s, i) => {
      const a = R() * Math.PI * 2, r = 12 + R() * (ev.r - 22), [x, z] = S.freeSpot(ev.c[0] + Math.cos(a) * r, ev.c[1] + Math.sin(a) * r, 10);
      s.obj.position.set(x, 0, z); s.obj.rotation.set(0, R() * 6.28, 0); s.obj.visible = true; s.down = 0; s.fall = null;
      const t = { x, z, r: 0.62, h: 2.05, alive: true, hit: (p, v) => { t.alive = false; s.fall = { dx: v.x, dz: v.z, t: 0 }; this.addScore(1); S.feed(`<b class="me">You</b><span class="ic">❄</span>toppled a snowman <span style="opacity:.7">+1</span>`, 2500); } };
      s.t = t; S.snow.targets.push(t);
    });
    this.mounds.forEach((m, i) => { const a = R() * Math.PI * 2, r = 6 + R() * (ev.r - 14), [x, z] = S.freeSpot(ev.c[0] + Math.cos(a) * r, ev.c[1] + Math.sin(a) * r, 10); m.position.set(x, 0, z); m.rotation.y = R() * 6; m.visible = true; });
  }
  updSnow(dt, I, left, inZone) {
    const S = this.S;
    for (const s of this.snowmen) {
      if (!s.obj.visible || !s.fall) continue;
      s.fall.t += dt; const f = s.fall, k = Math.min(1, f.t / 0.45), l = Math.hypot(f.dx, f.dz) || 1;
      if (f.t < 5) { s.obj.rotation.x = f.dz / l * k * 1.5; s.obj.rotation.z = -f.dx / l * k * 1.5; s.obj.position.y = -k * 0.25; }
      else { const u = Math.min(1, (f.t - 5) / 0.5); s.obj.rotation.x = s.obj.rotation.z = 0; s.obj.position.y = 0; s.obj.scale.setScalar(Math.max(0.05, u)); if (u >= 1) { s.fall = null; s.t.alive = true; } }
    }
    this.hudOwner = !S.jobs.game && !S.jobs.lobby && this.near(I.ev);
    if (this.hudOwner) S.panel(`<div class="k"><span>❄ Showdown</span><span class="${left < 30 ? 'live' : ''}">${fmtT(left)}</span></div><div class="big">${this.score} ${this.score === 1 ? 'pt' : 'pts'}</div><div class="d">Splat players +2 · snowmen +1 · ${isTouch ? 'Snow' : '<kbd>G</kbd>'} to throw</div>${this.board(I)}${this.solo()}`);
  }
  // scoreboard of everyone who reported a score in this event
  board(I, n = 6) {
    const rows = this.rows(I);
    return `<ol>${rows.slice(0, n).map((x, i) => `<li class="${x.me ? 'me' : ''}"><span><i>${i + 1}</i>${esc(x.n)}</span><span>${x.v}</span></li>`).join('')}</ol>`;
  }
  rows(I) {
    const S = this.S, out = [{ n: 'You', v: this.score, me: true }];
    for (const [id, d] of S.data) if (d.esSlot === I.slot && S.mp.peer(id)) out.push({ n: S.name(id), v: d.es || 0 });
    return out.sort((a, b) => b.v - a.v);
  }
  // ------------------------------------------------------------------ flash mob
  press(i) {
    const I = this.info(); if (!this.joined || !I.live || I.ev.k !== 'mob') return;
    const n = Math.floor((I.now - I.start) / MOB_BEAT), hitAt = I.start + n * MOB_BEAT + MOB_LEAD, want = this.moveAt(I.slot, n);
    const S = this.S, el = this.movesEl.children[i];
    if (Math.abs(I.now - hitAt) < MOB_WIN && i === want && this.mobGot !== n) {
      this.mobGot = n; this.mobHits++; this.addScore(1); S.snd.hit();
      S.chat.pose('me', MOVES[i].k); S.mp.send('emo', MOVES[i].k); flash(el, 'good');
      S.call(Math.abs(I.now - hitAt) < 150 ? 'Perfect!' : 'Nice!', '#ffd28a');
    } else { S.snd.miss(); flash(el, 'bad'); }
  }
  moveAt(slot, n) { return Math.floor(rng(slot * 1000 + n + 1)() * MOVES.length); }
  updMob(dt, I, left, inZone) {
    const S = this.S, g = this.g, now = I.now;
    // everyone at the mob who is standing still dances on the shared beat
    const keep = (id) => { const k = S.isMe(id) ? 'me' : id, st = S.chat.poses.get(k); if (!st) S.chat.pose(id, 'dance'); else if (st.k === 'dance') st.dur = st.t + 1.5; };
    if (inZone && g.player.speed < 1 && !g.player.riding && !g.player.boarding) keep('me');
    for (const [id, r] of S.others()) { const d = S.data.get(id); if (d && d.ev === 'mob' && r.speed < 1 && Math.hypot(r.pos.x - I.ev.c[0], r.pos.z - I.ev.c[1]) < I.ev.r) keep(id); }
    // the called moves
    const show = inZone && S.playing(); this.movesEl.classList.toggle('on', show);
    const n = Math.floor((now - I.start) / MOB_BEAT), u = (now - I.start - n * MOB_BEAT) / MOB_LEAD, want = this.moveAt(I.slot, n);
    if (n !== this.mobLast) { if (this.mobLast >= 0 && this.mobGot !== this.mobLast && show) S.snd.miss(); this.mobLast = n; this.mobN++; }
    if (show) {
      [...this.movesEl.children].forEach((el, i) => {
        el.classList.toggle('want', i === want); const rg = el.firstChild;
        if (i === want && u <= 1.2 && this.mobGot !== n) { rg.style.opacity = Math.min(1, u * 3); rg.style.transform = `scale(${Math.max(0.85, 1.9 - u * 0.9)})`; } else rg.style.opacity = 0;
      });
      if (S.playing()) for (let i = 0; i < 4; i++) if (g.input.wasPressed('Digit' + (i + 1)) || g.input.wasPressed('Numpad' + (i + 1))) this.press(i);
    }
    this.hudOwner = !S.jobs.game && !S.jobs.lobby && this.near(I.ev);
    if (this.hudOwner) S.panel(`<div class="k"><span>💃 Flash Mob</span><span class="${left < 30 ? 'live' : ''}">${fmtT(left)}</span></div><div class="big">${this.mobHits} move${this.mobHits === 1 ? '' : 's'}</div><div class="d">${inZone ? `${this.here(I.ev)} dancing at the Alma Mater` : 'Back to the Alma Mater to dance!'}</div>${this.board(I, 5)}${this.solo()}`);
  }
  // ------------------------------------------------------------------ hoverboard rally (a mass race)
  updRally(dt, I, left) {
    const S = this.S, J = S.jobs, goWall = I.start + RALLY_GO, id = 'ev' + I.slot;
    if (!J.game && !this.rallyDone) {
      const toGo = goWall - I.now;
      if (toGo > 3500) {
        this.hudOwner = true;
        S.panel(`<div class="k"><span>Hoverboard Rally</span><span>${this.here(I.ev)} on the grid</span></div><div class="t">Lining up</div><div class="big">${fmtT(toGo / 1000)}</div><div class="d">Stay by the Illini Union: the race starts for everyone at once.</div>`);
        return;
      }
      // line up (mass start), or a personal start for late arrivals
      const mass = toGo > 0, me = S.selfId();
      const roster = [me]; for (const [pid, r] of S.others()) { const d = S.data.get(pid); if (d && d.ev === 'rally' && Math.hypot(r.pos.x - I.ev.c[0], r.pos.z - I.ev.c[1]) < 60) roster.push(pid); }
      roster.sort();
      const goAt = performance.now() + (mass ? toGo : 3500);
      J.startEvent(new Race(J, { id, course: RALLY, mode: 'board', roster, goAt, event: true }));
      if (!mass) S.feed('The rally already started: your clock starts at your own GO.', 4000);
    }
    const G = J.game;
    if (G && G.id === id && G.done != null && !G.endAt2) G.endAt2 = performance.now() + 6000;
    if (G && G.id === id && G.endAt2 && performance.now() > G.endAt2) { this.rallyDone = true; J.finish(); }
  }
  // ------------------------------------------------------------------ quad tag
  updTag(dt, I, left) {
    const S = this.S, J = S.jobs, id = 'ev' + I.slot;
    if (!J.game || J.game.id !== id) {
      if (J.game || J.lobby) return;
      const endAt = performance.now() + (I.end - I.now);
      J.startEvent(new Tag(J, { id, roster: [], c: I.ev.c, r: I.ev.r, goAt: performance.now() + 1500, endAt, seed: I.slot, event: true }));
    }
  }
  // ------------------------------------------------------------------ the end of an event
  end(slot) {
    const S = this.S, prev = this.info(slot * SLOT + 1), ev = prev.ev;
    this.movesEl.classList.remove('on');
    for (const s of this.snowmen) s.obj.visible = false; for (const m of this.mounds) m.visible = false; S.snow.targets = [];
    if (!this.joined) return;
    this.joined = false; S.sendPresence();
    const J = S.jobs;
    if (J.game && J.game.event) { if (ev.k === 'rally' && J.game.done == null) J.game.endAt = performance.now(); J.finish(); return; }
    // whoever only walked through the Quad during it is told nothing; whoever has gone on gets a line, not a card in the way
    if ((ev.k === 'snow' || ev.k === 'mob') && this.score > 0) {
      const rows = this.rows(prev), n1 = (n, w) => `${n} ${n === 1 ? w.slice(0, -1) : w}`, unit = ev.k === 'snow' ? 'pts' : 'moves';
      // places with ties: equal scores share a place
      rows.forEach((r, i) => { r.place = i && r.v === rows[i - 1].v ? rows[i - 1].place : i + 1; });
      const me = rows.find(r => r.me), tied = rows.filter(r => r.place === me.place).length > 1, mine = me.place;
      const title = rows.length < 2 ? n1(this.score, ev.k === 'snow' ? 'points' : 'moves') : mine === 1 ? (tied ? 'Tied for 1st!' : 'You won!') : `${ord(mine)} of ${rows.length}`;
      if (!this.near(ev)) this.g.hud.toast(ev.name, `${title}${rows.length > 1 ? ` · ${n1(this.score, unit)}` : ''}`, 5000, { ambient: true });
      else S.results({ kicker: `${ev.icon} ${ev.name}`, title,
        sub: ev.k === 'snow' ? 'Thanks for coming out. The next showdown is in an hour.' : `You hit ${this.mobHits} of ${this.mobN} moves. The Alma Mater approves.`,
        rows: rows.slice(0, 8).map(r => ({ p: ord(r.place), n: r.n, v: n1(r.v, unit), me: r.me })), buttons: [{ label: 'Close', gold: true }] });
      S.snd.fanfare(); S.award(Math.min(160, this.score * 4 + (rows.length > 1 && mine === 1 && this.score > 0 ? 50 : 0)), ev.name);
    }
  }
}
function flash(el, cls) { el.classList.remove('good', 'bad'); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 350); }
