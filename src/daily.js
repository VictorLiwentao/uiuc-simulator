// The daily challenge: one small thing to do on campus, the same for everyone on the same Champaign calendar day
// (America/Chicago), so players can talk about it. The date is the only seed: it picks a template from TEMPLATES and
// the template makes it concrete from the game's own content (a race, three places, a roof, a song...). Finishing it
// pays acorns, grows a streak of consecutive days (with a bonus), shows a splash and emits bus 'daily'.
// Saved in localStorage 'uiuc.daily'. On dev builds ?day=2026-12-20 pretends it is that day (tests).
import { bus } from './bus.js';
import { COURSES, MODES, modeOf } from './fun/races.js';
import { SONGS } from './fun/chimehero.js';
import { HOLES } from './fun/discgolf.js';
import { fmtTime } from './fun/ui.js';
import { shortName } from './spawns.js';
import { FEEDER_DAILY } from './sill-data.js';   // (offered only to players with a squirrel feeder)
import { rhythm } from './rhythm.js';
import { isTouch } from './config.js';
import { touchWords } from './input.js';

const KEY = 'uiuc.daily';
const DEV = typeof __DEV__ === 'undefined' || __DEV__;

// ------------------------------------------------------------------ Champaign's calendar
const TZ = 'America/Chicago';
let FMT = null;
try { FMT = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); } catch { /* no time zones: fall back below */ }
// { day: 'YYYY-MM-DD', h, m, s } in Champaign right now
export function chicago(ms = Date.now()) {
  if (FMT) { try { const p = {}; for (const x of FMT.formatToParts(new Date(ms))) p[x.type] = x.value; return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute, s: +p.second }; } catch { /* below */ } }
  const d = new Date(ms - 6 * 3600e3); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() };
}
export const addDays = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dayParts = (day) => { const d = new Date(day + 'T12:00:00Z'), o = (k) => d.toLocaleDateString('en-US', { [k]: 'short', timeZone: 'UTC' }); return { wd: o('weekday'), mo: o('month'), d: d.getUTCDate(), y: d.getUTCFullYear() }; };
export const dayLabel = (day) => { const p = dayParts(day); return `${p.wd} ${p.mo} ${p.d}`; };
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T12:00:00Z'));

// ------------------------------------------------------------------ the day's random numbers
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, int: (n) => Math.floor(f() * n), pick: (a) => a[Math.floor(f() * a.length)] };
}

// ------------------------------------------------------------------ content the templates draw on (checked against the
// world when a challenge is made: a name that is not there any more is skipped, never shown)
// roofs the Illini Suit lands on (each was landed on in a test)
const ROOFS = ['Illini Union', 'Main Library', 'Altgeld Hall', 'Foellinger Auditorium', 'Lincoln Hall', 'English Building', 'Gregory Hall',
  'Noyes Laboratory', 'Henry Administration Building', 'Grainger Engineering Library', 'Siebel Center for Computer Science',
  'Electrical and Computer Engineering Building', 'Engineering Hall', 'Talbot Laboratory', 'Natural History Building',
  'Krannert Center for the Performing Arts', 'Armory', 'Smith Memorial Hall', 'Davenport Hall', 'Business Instructional Facility',
  'Campus Instructional Facility', 'Activities and Recreation Center', 'Beckman Institute', 'Spurlock Museum', 'Digital Computer Laboratory'];
// flights from one place to another over buildings to swing from (200-550 m)
const FLIGHTS = [['Alma Mater', 'Grainger Engineering Library'], ['Altgeld Hall', 'Lincoln Hall'], ['Illini Union', 'Foellinger Auditorium'],
  ['Engineering Hall', 'Siebel Center for Computer Science'], ['Grainger Engineering Library', 'Beckman Institute'], ['Main Library', 'Krannert Art Museum'],
  ['Electrical and Computer Engineering Building', 'Talbot Laboratory'], ['Lincoln Hall', 'Main Library']];
// hero interiors to step into (src/interiors: the module id, the name on the door); not the steam tunnels, a secret
const ENTER = [['siebel-cs', 'Siebel Center for Computer Science'], ['illini-union', 'Illini Union'], ['altgeld', 'Altgeld Hall'], ['english', 'English Building'],
  ['grainger', 'Grainger Engineering Library'], ['eceb', 'ECE Building'], ['cif', 'Campus Instructional Facility'], ['main-library', 'Main Library'],
  ['foellinger', 'Foellinger Auditorium'], ['crce', 'Campus Recreation Center East'], ['lincoln-hall', 'Lincoln Hall'], ['arc', 'Activities and Recreation Center'],
  ['state-farm-center', 'State Farm Center'], ['armory', 'Armory'], ['union-bookstore', 'Illini Union Bookstore'], ['krannert-center', 'Krannert Center for the Performing Arts'],
  ['bif', 'Business Instructional Facility'], ['ice-arena', 'Ice Arena'], ['memorial-stadium', 'Memorial Stadium']];
// Chime Hero: the first three songs are open from the start (chimehero.js unlocked())
const OPEN_SONGS = 3;

const hyp = (P, x, z) => Math.hypot(P.x - x, P.z - z);
const short = (n) => ({ 'Electrical and Computer Engineering Building': 'ECEB', 'Siebel Center for Computer Science': 'the Siebel Center for Computer Science',
  'Activities and Recreation Center': 'the ARC', 'Campus Recreation Center East': 'CRCE', 'Krannert Center for the Performing Arts': 'Krannert Center',
  'Grainger Engineering Library': 'Grainger', 'Henry Administration Building': 'Henry Admin', 'Krannert Art Museum': 'Krannert Art Museum' })[n] || shortName(n);
const list3 = (a) => `${a[0]}, ${a[1]} and ${a[2]}`;

// ------------------------------------------------------------------ the templates
// One entry per kind of challenge: { id, w (how often, relative), reward (acorns), make(R, C) }. make() may use only R
// (the day's random numbers) and C (the game's content: see context()), never the player's own progress, so everyone
// gets the same challenge; it returns null if the content it needs is missing. A challenge:
//   key                    names this exact challenge (progress resets if the build changes it mid-day)
//   kick, title, text      a kicker ('Ring race'), what to do in a few words, and one or two short sentences
//   need                   steps to finish (default 1)
//   where(st, rt)          the compass target { x, z, label } (st: today's saved progress; rt: this session's)
//   go(st, rt)             where "Go there" takes you: a spawn { x, z, yaw, name } (default: the compass target)
//   on: { event(d, st) }   bus events (and 'fun:<event>' for the fun layer's own): true for a step done, or
//                          { bonus, note } for a step that also earns a bonus
//   poll(st, rt, dt)       for what no event says, a few times a second; returns like an event handler
//   hint()                 an extra line when the world is in the way right now (the squirrels asleep at night)
export const TEMPLATES = [
  { id: 'race', w: 3, reward: 200, make(R) {
    const c = R.pick(COURSES), m = modeOf(c), how = { board: 'on the hoverboard', suit: 'in the Illini Suit', bike: 'on the bike' }[m];
    return { key: 'race:' + c.id, kick: MODES[m].kick, title: c.name, text: `Finish the ${c.name} ${how}. Under ${fmtTime(c.medals[1])} (silver) earns a bonus.`,
      where: () => ({ x: c.pad[0], z: c.pad[1], label: `${c.name} start pad` }),
      go: () => ({ x: c.pad[0], z: c.pad[1] + 3, yaw: 0, name: c.name }),
      on: { race: (d) => d.phase === 'finish' && d.id === c.id && { bonus: d.t <= c.medals[1] ? 75 : 0, note: d.t <= c.medals[1] ? 'Silver time beaten' : '' } } };
  } },
  { id: 'tour', w: 3, reward: 120, make(R, C) {
    // three well-known places close enough to walk between: an anchor, then two more 80-450 m from it and each other
    const big = C.places.filter(p => p.rank <= 45), any = C.places.filter(p => p.rank <= 60);
    for (let k = 0; k < 12; k++) {
      const a = R.pick(big), near = any.filter(p => p !== a && hyp(p, a.x, a.z) > 80 && hyp(p, a.x, a.z) < 450);
      const b = near.length ? R.pick(near) : null; if (!b) continue;
      const rest = near.filter(p => p !== b && hyp(p, b.x, b.z) > 60 && hyp(p, b.x, b.z) < 450);
      const c = rest.length ? R.pick(rest) : null; if (!c) continue;
      const P = [a, b, c], names = P.map(p => p.name);
      return { key: 'tour:' + names.join('|'), kick: 'Campus tour', title: `${short(a.name)} and friends`, text: `Visit ${list3(names.map(short))} today.`, need: 3,
        where: (st) => { const left = P.filter(p => !(st.seen || []).includes(p.name)), me = C.g.player.pos; left.sort((u, v) => hyp(u, me.x, me.z) - hyp(v, me.x, me.z)); return left[0] ? { x: left[0].x, z: left[0].z, label: short(left[0].name) } : null; },
        go: (st) => { const w = P.find(p => !(st.seen || []).includes(p.name)); return w ? C.g.spawns.find(w.name) : null; },
        // arriving counts (the place banner); standing in one when the day starts counts too (the poll)
        on: { place: (d, st) => seen(st, names, d.name) },
        poll: (st) => { const p = C.g.hud.curPlace; return !!p && seen(st, names, p.name); },
        steps: (st) => P.map(p => ({ label: short(p.name), done: (st.seen || []).includes(p.name) })) };
    }
    return null;
  } },
  { id: 'feed', w: 2, reward: 120, make(R, C) {
    const q = C.place('Main Quad'); if (!q || !C.g.activities.squirrels) return null;
    return { key: 'feed', kick: 'Squirrel snacks', title: 'Feed three squirrels', text: touchWords('Walk up slowly, stand still and press E to offer a pecan. The Main Quad is full of them.'), need: 3,
      where: () => ({ x: q.x, z: q.z, label: 'Main Quad squirrels' }), go: () => C.g.spawns.find('Main Quad'),
      on: { feed: () => true },
      hint: () => { let r = 1, wet = 0; try { r = rhythm(C.g).squirrel; const k = C.g.weather.cur; wet = k ? Math.max(k.snow || 0, k.rain || 0) : 0; } catch { /* no rhythm yet */ }
        return r < 0.25 ? `The squirrels are tucked away ${wet > 0.2 ? 'in this weather' : 'at this hour'}. Golden hour brings them out.` : ''; },
      fix: () => ({ label: 'Golden hour', run: () => { try { C.g.env.setClock('golden'); localStorage.setItem('uiuc.clock', 'golden'); const w = C.g.weather, k = w.cur; if (k && (k.snow > 0.2 || k.rain > 0.2)) w.set('fair'); } catch { /* settings */ } } }) };
  } },
  { id: 'blocki', w: 2, reward: 120, make(R, C) {
    const it = C.g.collect && C.g.collect.items.length ? R.pick(C.g.collect.items) : null; if (!it) return null;
    return { key: 'blocki:' + it.id, kick: 'Block I', title: `The Block I by ${short(it.id)}`, text: `A spinning Block I waits by ${short(it.id)}. Pick it up (already have it? Just stop by the spot).`,
      where: () => ({ x: it.x, z: it.z, label: `Block I by ${short(it.id)}` }), go: () => C.g.spawns.find(it.id),
      on: { collect: (d) => d.id === it.id },
      poll: () => C.g.collect.got.has(it.id) && hyp(C.g.player.pos, it.x, it.z) < 3 && C.g.player.pos.y < 3 };
  } },
  { id: 'roof', w: 2, reward: 180, make(R, C) {
    const ok = ROOFS.filter(n => C.block(n)); if (!ok.length) return null;
    const n = R.pick(ok), b = C.block(n), p = C.place(n), x = p ? p.x : (b.x0 + b.x1) / 2, z = p ? p.z : (b.z0 + b.z1) / 2;
    return { key: 'roof:' + n, kick: 'Rooftop', title: `Land on ${short(n)}`, text: `Suit up (${isTouch ? 'Suit on the dock' : 'R'}) and land on the roof of ${short(n)} in the Illini Suit. Sprint into a wall to run up it.`,
      where: () => ({ x, z, label: `the roof of ${short(n)}` }), go: () => (p ? C.g.spawns.find(n) : { x, z: z + 40, yaw: 0, name: n }),
      poll: () => {
        const G = C.g.gadgets, A = G && G.air; if (!A || !G.suit.on) return false;
        if (!(A.mode === 'roof' || (A.mode === 'land' && A.landing && A.landing.roof))) return false;
        const P = C.g.player.pos, [h, blk] = A.floorAt(P.x, P.z, P.y + 0.5); return h > 0.5 && !!blk && blk.name === n;
      } };
  } },
  { id: 'flight', w: 2, reward: 200, make(R, C) {
    const ok = FLIGHTS.filter(([a, b]) => C.place(a) && C.place(b)); if (!ok.length) return null;
    let [a, b] = R.pick(ok); if (R.f() < 0.5) [a, b] = [b, a];
    const A = C.place(a), B = C.place(b), RA = 70, RB = 50;
    return { key: `flight:${a}|${b}`, kick: 'Sky commute', title: `${short(a)} to ${short(b)}`, text: `In the Illini Suit, take off near ${short(a)} and reach ${short(b)} without touching the ground. Roofs and walls are fine.`,
      where: (st, rt) => (rt.run ? { x: B.x, z: B.z, label: `fly to ${short(b)}` } : { x: A.x, z: A.z, label: `take off from ${short(a)}` }),
      go: () => C.g.spawns.find(a),
      poll: (st, rt) => {
        const g = C.g, G = g.gadgets, AR = G && G.air, P = g.player.pos, m = AR && AR.mode;
        const cannon = m === 'ball' || m === 'guided' || m === 'puppet' || m === 'hidden';   // (a cannon ride is not flying)
        const up = !!(G && G.suit.on && m && !cannon && !(m === 'land' && !(AR.landing && AR.landing.roof)) && !g.player.riding && !g.player.boarding);
        if (!rt.run) {
          if (up && hyp(P, A.x, A.z) < RA) { rt.run = true; g.hud.toast('Sky commute', `Off the ground at ${short(a)}. Now reach ${short(b)} without touching down.`, 3800); }
          return false;
        }
        if (hyp(P, B.x, B.z) < RB) return true;      // (landing at the far end counts)
        if (!up) { rt.run = false; if (!cannon) g.hud.toast('Touched down', `Take off near ${short(a)} to try again.`, 3000); }
        return false;
      } };
  } },
  { id: 'chime', w: 2, reward: 150, make(R, C) {
    const s = R.pick(SONGS.slice(0, OPEN_SONGS)), ch = C.g.fun && C.g.fun.chime; if (!s || !ch) return null;
    const x = ch.door.x + 2.6, z = ch.door.z - 3.2;
    return { key: 'chime:' + s.id, kick: 'Chime Hero', title: s.name, text: `Ring "${s.name}" to the end on the Altgeld chimes. The Chime Hero songbook stands by the tower door.`,
      where: () => ({ x, z, label: 'the Altgeld songbook' }), go: () => ({ x: x + 1.5, z: z + 3, yaw: 0, name: 'Altgeld Hall' }),
      on: { chime: (d) => d.song === s.id } };
  } },
  { id: 'golf', w: 2, reward: 150, make(R) {
    const i = R.int(HOLES.length), h = HOLES[i];
    return { key: 'golf:' + (i + 1), kick: 'Quad disc golf', title: `Par on Hole ${i + 1}`, text: `Play Hole ${i + 1}, ${h.name}, in ${h.par} throws or fewer. ${isTouch ? 'Hold Throw' : 'Hold F'} to wind up at the tee.`,
      where: () => ({ x: h.tee[0], z: h.tee[1], label: `Hole ${i + 1} tee` }), go: () => ({ x: h.tee[0] + 2, z: h.tee[1] - 3, yaw: 0, name: 'Main Quad' }),
      on: { 'fun:golf-hole': (d) => d.hole === i + 1 && d.strokes <= d.par } };
  } },
  { id: 'enter', w: 3, reward: 100, make(R, C) {
    const [id, name] = R.pick(ENTER);
    const door = () => C.door(id), at = () => { const d = door(); if (d) return { x: d.x + d.nx * 3, z: d.z + d.nz * 3 }; const p = C.place(name); return p ? { x: p.x, z: p.z } : null; };
    return { key: 'enter:' + id, kick: 'Step inside', title: `Step inside ${short(name)}`, text: touchWords(`Go inside ${short(name)} and look around. Walk up to the door and press E.`),
      where: () => { const p = at(); return p ? { ...p, label: `the door of ${short(name)}` } : null; },
      go: () => { const d = door(); return d ? { x: d.x + d.nx * 5, z: d.z + d.nz * 5, yaw: Math.atan2(-d.nx, d.nz), name } : C.place(name) ? C.g.spawns.find(name) : null; },
      on: { interior: (d) => d.on && d.key === id } };
  } },
  { id: 'event', w: 1, reward: 150, make(R, C) {
    const E = C.g.social && C.g.social.events; if (!E) return null;
    const next = () => { try { return E.schedule(1)[0]; } catch { return null; } };
    return { key: 'event', kick: 'Campus event', title: 'Join a campus event', text: 'One starts every 15 minutes: a snowball fight, a hoverboard rally, tag or a flash mob. Be in the zone when it goes live.',
      where: () => { const n = next(); return n ? { x: n.ev.c[0], z: n.ev.c[1], label: n.ev.name } : null; },
      go: () => { const n = next(); if (n) E.goThere(n.ev); return null; },
      hint: () => { const n = next(); if (!n) return ''; if (n.live) return `${n.ev.name} is live now at ${n.ev.where}!`; const s = Math.max(0, Math.round((n.start - C.g.social.now()) / 1000)); return `Next: ${n.ev.name} at ${n.ev.where} in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.`; },
      on: { event: () => true } };
  } },
  FEEDER_DAILY,   // check on your squirrel feeder (sill-data.js): only for players who hung one before today
  { id: 'streak', w: 2, reward: 180, make(R, C) {
    const p = C.place('Green Street'); if (!C.g.gadgets) return null;   // (made before game.streak exists: its bus events count)
    return { key: 'streak:4', kick: 'Combo', title: 'Bank a ×4 combo', text: `Do one trick after another until the meter reads ×4: jumps and dives, leaf piles, rail slides, the hoverboard, the Illini Suit. Every new kind of trick counts most. Then stop to bank it. ×6 earns a bonus.`,
      where: () => (p ? { x: p.x, z: p.z, label: 'the Green Street towers' } : null), go: () => (p ? C.g.spawns.find('Green Street') : null),
      on: { streak: (d) => d.phase === 'bank' && d.mult >= 4 && { bonus: d.mult >= 6 ? 75 : 0, note: d.mult >= 6 ? `Banked at ×${d.mult}` : '' } } };
  } },
];
function seen(st, names, n) { if (!names.includes(n)) return false; st.seen = st.seen || []; if (st.seen.includes(n)) return false; st.seen.push(n); return true; }

// what the templates may read: the world's content, the same for every player
function context(g) {
  const byName = new Map(g.hud.places.map(p => [p.name, p]));
  return {
    g, places: g.hud.places.slice().sort((a, b) => a.rank - b.rank || (a.name < b.name ? -1 : 1)),
    place: (n) => byName.get(n) || null,
    block: (n) => { const S = g.gadgets && g.gadgets.sky; return S ? S.blocks.find(b => b.name === n) || null : null; },
    door: (id) => { const I = g.interiors; return I ? I.doors.find(d => d.kind === 'hero' && d.key === id && d.door === 0) || null : null; },
  };
}

// The challenge for a day: a weighted pick seeded by the date only, never the same kind as the day before, and a
// template whose content is missing hands over to the next one. (Whether yesterday's pick was moved depends on the day
// before it, so the chain runs from a fixed first day: still the date alone, and cheap.)
function raw(day) { const R = rng(hash('uiuc-daily:' + day)), W = TEMPLATES.reduce((a, t) => a + t.w, 0); let x = R.f() * W; for (let i = 0; i < TEMPLATES.length; i++) { x -= TEMPLATES[i].w; if (x < 0) return i; } return 0; }
const EPOCH = '2026-12-01', KIND = new Map();
function kindFor(day) {
  if (KIND.has(day)) return KIND.get(day);
  let d = day, n = 0; const back = [];
  while (d > EPOCH && !KIND.has(addDays(d, -1)) && n++ < 20000) { back.push(d); d = addDays(d, -1); }
  let prev = d > EPOCH ? KIND.get(addDays(d, -1)) : -1; back.push(d);
  for (const x of back.reverse()) {
    if (KIND.has(x)) { prev = KIND.get(x); continue; }
    let i = raw(x); if (i === prev) i = (i + 1 + rng(hash('uiuc-daily:' + x) ^ 0x5bd1e995).int(TEMPLATES.length - 1)) % TEMPLATES.length;
    KIND.set(x, i); prev = i;
  }
  return KIND.get(day);
}
export function challengeFor(day, C) {
  const i = kindFor(day);
  for (let k = 0; k < TEMPLATES.length; k++) {
    const T = TEMPLATES[(i + k) % TEMPLATES.length];
    let c = null; try { c = T.make(rng(hash(`uiuc-daily:${day}:${T.id}`)), C); } catch (e) { console.warn('daily: template failed', T.id, e); }
    if (c) return { need: 1, ...c, kind: T.id, reward: T.reward, day };
  }
  return null;
}

// streak bonus: +25 acorns a day after the first (up to +150), and +200 on every seventh day in a row
export const streakBonus = (n) => Math.min(Math.max(0, n - 1), 6) * 25 + (n > 0 && n % 7 === 0 ? 200 : 0);

export class Daily {
  constructor(game, passport) {
    this.g = game; this.pp = passport; this.rt = {}; this.pollT = 0; this.checkT = 0; this.playT = 0; this.retryT = 0;
    this.s = this.load();
    try { const q = new URLSearchParams(location.search).get('day'); if (DEV && isDay(q)) this.fake = q; } catch { /* no URL */ }
    this.C = context(game);
    this.roll();
    bus.on('*', (d, ev) => this.hear(ev, d));
    try { game.fun && game.fun.on('golf-hole', (d) => this.hear('fun:golf-hole', d)); } catch { /* no fun layer */ }
    bus.on('play', (d) => { this.firstPlay = !!(d && d.first); this.playT = 0; });
    bus.on('guide', (d) => { if (d && (d.phase === 'finish' || d.phase === 'skip')) this.guideAt = this.playT; });
    // the compass: Track (on the card or the passport) points it at today's challenge. Only then: as one of the nearest
    // goals it would take the compass from a first-timer's journal goals without being asked.
    const T = game.tracker;
    if (T && T.defs) T.defs.unshift(['daily', () => this.label(), () => { const w = T.sel === 'daily' && this.target(); return w ? [w.x, w.z] : null; }]);
  }
  load() {
    const d = { v: 1, day: '', key: '', prog: {}, done: false, streak: 0, last: '', best: 0, total: 0, card: '', hist: [] };
    try { return { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return d; }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  today() { return this.fake || chicago().day; }
  // (tests) pretend it is another day
  setDay(day) { if (isDay(day)) { this.fake = day; this.roll(); } }
  // today's challenge; a new day (or a changed challenge) starts fresh progress
  roll() {
    const day = this.today();
    this.cur = challengeFor(day, this.C); this.rt = {};
    const key = this.cur ? this.cur.key : '';
    if (this.s.day !== day || this.s.key !== key) { this.s.day = day; this.s.key = key; this.s.prog = {}; this.s.done = false; this.save(); }
  }
  // the streak as it stands: it counts if you finished yesterday's (or today's) challenge
  streak() { const t = this.today(); return this.s.last === t || this.s.last === addDays(t, -1) ? this.s.streak : 0; }
  done() { return !!this.s.done; }
  n() { return Math.min(this.cur ? this.cur.need : 1, this.s.prog.n || 0); }
  label() { const c = this.cur; if (!c || this.s.done) return ''; return `Daily: ${c.title}${c.need > 1 ? ` (${this.n()}/${c.need})` : ''}`; }
  target() { const c = this.cur; if (!c || this.s.done || !c.where) return null; try { return c.where(this.s.prog, this.rt); } catch { return null; } }
  hint() { const c = this.cur; try { return (c && !this.s.done && c.hint && c.hint()) || ''; } catch { return ''; } }
  // seconds until the next challenge (Champaign midnight)
  nextIn() { const c = chicago(); return 86400 - (c.h * 3600 + c.m * 60 + c.s); }
  track(quiet) {
    const T = this.g.tracker, w = this.target(); if (!T || !w) return false;
    T.sel = 'daily'; T.t = 0;
    if (!quiet) this.g.hud.toast('Daily challenge', `Follow the compass to ${w.label}.`, 2800);
    return true;
  }
  go() {
    const c = this.cur; if (!c || this.s.done) return;
    let s = null; try { s = c.go ? c.go(this.s.prog, this.rt) : null; } catch { s = null; }
    if (!s && c.kind !== 'event') { const w = this.target(); if (w) s = { x: w.x, z: w.z + 4, yaw: 0, name: w.label }; }
    this.track(true);
    if (s) this.g.spawns.travel(s);
  }

  // ------------------------------------------------------------------ progress
  hear(ev, d) {
    const c = this.cur; if (!c || this.s.done || !c.on || !c.on[ev]) return;
    if (this.s.day !== this.today()) return;       // (the day turned over; update() rolls it)
    let r = false; try { r = c.on[ev](d || {}, this.s.prog, this.rt); } catch (e) { console.warn('daily', e); }
    if (r) this.step(r);
  }
  step(r) {
    const c = this.cur, st = this.s.prog;
    if (r && typeof r === 'object' && r.bonus) { st.bonus = Math.max(st.bonus || 0, r.bonus); st.note = r.note || st.note; }
    st.n = Math.min(c.need, (st.n || 0) + 1); this.save();
    if (st.n >= c.need) { this.complete(); return; }
    this.g.hud.toast('Daily challenge', `${c.title}: ${st.n} of ${c.need}.`, 2600, { ambient: true });
    this.g.hud.refreshJournal && this.g.hud.refreshJournal();
  }
  complete() {
    const g = this.g, s = this.s, c = this.cur, day = this.today();
    s.done = true;
    s.streak = s.last === addDays(day, -1) ? (s.streak || 0) + 1 : s.last === day ? s.streak || 1 : 1;
    s.last = day; s.best = Math.max(s.best || 0, s.streak); s.total = (s.total || 0) + 1;
    s.hist = (s.hist || []).filter(h => h.day !== day).concat([{ day, kind: c.kind, title: c.title }]).slice(-60);
    const bonus = streakBonus(s.streak), extra = s.prog.bonus || 0, sum = c.reward + bonus + extra;
    s.paid = sum; this.save();
    if (g.social && g.social.closeCard) g.social.closeCard(false, 'daily');   // (its card, still up or waiting its turn, has nothing left to ask)
    bus.emit('daily', { id: c.kind, phase: 'done' });
    const line = [`+${sum} acorns`, s.streak > 1 ? `${s.streak}-day streak` : 'Day 1 of a streak', s.prog.note].filter(Boolean).join(' · ');
    // the splash and the acorns wait for a results card (a race, a song) to be closed: never two moments at once
    this.splash = { title: c.title, line, sum, streak: s.streak };
    const T = g.tracker; if (T && T.sel === 'daily') { T.sel = null; T.t = 0; }
    g.hud.refreshJournal && g.hud.refreshJournal();
  }
  showSplash() {
    const g = this.g, fun = g.fun, o = this.splash; this.splash = null;
    try {
      if (fun) {
        fun.ui.showSplash('Daily challenge complete', o.title, `${o.line}. A new one tomorrow.`, '<span style="font-size:46px;color:#ffd28a">✦</span>');
        fun.sfx.fanfare('gold');
        setTimeout(() => fun.award(o.sum, o.streak > 1 ? `Daily · ${o.streak}-day streak` : 'Daily challenge'), 700);
      } else g.hud.toast('Daily challenge complete', `${o.title} · ${o.line}`, 5000);
    } catch (e) { console.warn('daily splash', e); }
  }

  // ------------------------------------------------------------------ the morning card
  // a first-time player's guided start comes first: wait while it runs (and give it a moment to begin)
  guideBusy() {
    const gd = this.g.guide;
    try { if (gd && (gd.active || gd.running || (typeof gd.busy === 'function' && gd.busy()))) return true; } catch { /* a guide without these */ }
    const last = bus.last.get('guide');
    if (last && last.phase !== 'finish' && last.phase !== 'skip') return true;
    if (this.guideAt != null && this.playT - this.guideAt < 5) return true;    // (a breath after it ends)
    return this.firstPlay && !last && this.playT < 30;
  }
  busy() {
    const g = this.g, f = g.fun;
    return !!(this.g.hud.holdNews && this.g.hud.holdNews()) || g.hud.modalOpen || !!(f && (f.taken(true) || (f.dlg && f.dlg.on))) || !!(g.social && g.social.resCur) || !!g.activities.chimeUI || !!(g.sill && g.sill.busy && g.sill.busy());
  }
  showCard() {
    const g = this.g, c = this.cur; if (!c || this.s.done) return true;
    const sk = this.streak(), text = `${c.text} <b style="color:#ffd28a">+${c.reward} acorns</b>${sk ? ` · ${sk}-day streak, keep it going` : ''}`;
    const S = g.social;
    if (S && S.card) return S.card({ id: 'daily', kicker: `Daily challenge · ${dayLabel(this.today())}`, title: c.title, text, yes: 'Track', no: 'Later', onYes: () => this.track(), ttl: 16, prio: 0 });
    g.hud.toast(`Daily challenge · ${c.kick}`, `${c.title}. ${c.text}`, 7000); return true;
  }
  update(dt) {
    const g = this.g;
    // a new Champaign day while playing: a new challenge
    if ((this.checkT -= dt) <= 0) { this.checkT = 5; if (this.today() !== this.s.day) this.roll(); }
    if (g.state !== 'play' || !this.cur) return;
    this.playT += dt;
    if (this.splash) {
      // after any results card is closed, and once a place banner or another splash has had its moment (10 s at most)
      const ui = g.fun && g.fun.ui, w = this.splashWait = (this.splashWait || 0) + dt;
      const quiet = !(g.hud.bannerTimer > 0) && !(ui && performance.now() < (ui.splashUntil || 0));
      if (!document.querySelector('.fun-card') && !g.hud.modalOpen && (quiet || w > 10)) { this.splashWait = 0; this.showSplash(); }
    }
    if (!this.s.done && this.cur.poll && (this.pollT -= dt) <= 0) {
      this.pollT = 0.2;
      let r = false; try { r = this.cur.poll(this.s.prog, this.rt, dt); } catch (e) { console.warn('daily poll', e); this.pollT = 5; }
      if (r) this.step(r);
    }
    if (!this.s.done && this.s.card !== this.s.day && this.playT > 6 && (this.retryT -= dt) <= 0) {
      this.retryT = 4;
      if (!this.guideBusy() && !this.busy() && this.showCard()) { this.s.card = this.s.day; this.save(); }
    }
  }
}
