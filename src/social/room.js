// A friends' room (a private room, ?room=CODE): one sky for everybody in it, and arriving next to each other.
//   · Whoever has been in the room longest is its host. Their clock and weather are everyone's; when they go, the sky stays
//     as it is and the next one keeps it. Your own setting comes back when you leave the room (it is never saved over).
//   · ['sk', age, clock, hour, sky, label, °F, cover, rain, snow, fog, wind, storm, wet, ground]   every 6 s, on any change, and to whoever comes in
//   · Someone who came by a friend's link is set down beside them as soon as they meet (once; not in the middle of anything).
// On the public campus everyone keeps their own sky, as before. The rules (who is host, what a message may say) are plain
// functions, checked by npm run friends.
import { esc, clamp } from './util.js';
import { isTouch } from '../config.js';
import { say } from '../input.js';
import { PRESETS, SKIES } from '../weather.js';

export const CLOCKS = ['real', 'golden', 'pass'], KEYS = ['cover', 'rain', 'snow', 'fog', 'wind', 'storm', 'wet', 'ground'], TOP = { fog: 30 };
// who has been here longest (ages in s; within a second the lower id, so everyone picks the same)
export function hostOf(list) { let h = null; for (const p of list) if (!h || p.age > h.age + 1 || (Math.abs(p.age - h.age) <= 1 && p.id < h.id)) h = p; return h; }
// a message as a sky, or null if it is not one
export function readSky(a) {
  if (!Array.isArray(a) || a.length < 14) return null; const [age, clock, hour, mode, label, temp, ...w] = a, num = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!num(age) || age < 0 || !CLOCKS.includes(clock) || !num(hour) || !(mode === 'live' || Object.hasOwn(PRESETS, mode)) || !w.slice(0, KEYS.length).every(num)) return null;
  return { age: Math.min(age, 1e7), clock, hour: ((hour % 24) + 24) % 24, mode, label: SKIES.has(label) ? label : '', temp: num(temp) ? clamp(Math.round(temp), -60, 130) : null, params: Object.fromEntries(KEYS.map((k, i) => [k, clamp(w[i], 0, TOP[k] || 1)])) };
}
const r2 = (v) => Math.round(v * 100) / 100, BEAT = 6, MOVE = 3.5;

export class Room {
  constructor(S) {
    this.S = S; this.g = S.g; this.mp = S.mp; this.since = 0; this.ages = new Map(); this.t = 0; this.sent = ''; this.mine = null; this.following = null; this.meet = 0; this.told = new Set();
    this.mp.on('sk', (a, id) => this.heard(a, id)); this.mp.onPeerJoin((id) => { if (this.on) setTimeout(() => this.beat(id), 60); }); this.mp.onPeerLeave((id) => { this.ages.delete(id); this.told.delete(id); this.pick(); });
    this.mp.onRoomChange(() => this.changed()); this.enter();
  }
  get on() { return !!this.mp.code && this.mp.enabled; }
  now() { return performance.now() / 1000; }
  enter() { this.since = this.now(); this.ages.clear(); this.told.clear(); this.sent = ''; this.t = 0; }
  changed() { this.enter(); this.release(); }
  // a ceremony or a film has its own light for a while (src/commence): nobody else's business
  busy() { const c = this.g.progress && this.g.progress.cm; return !!(c && c.was); }
  hostId() {
    if (!this.on) return null; const now = this.now(), me = this.mp.selfId || '~', l = [{ id: me, age: now - this.since }]; for (const [id, s] of this.ages) if (this.mp.peer(id)) l.push({ id, age: now - s.at }); const h = hostOf(l); return h.id === me ? null : h.id;
  }
  state() {
    const E = this.g.env, W = this.g.weather, L = W.mode === 'live' ? W.live : null, p = W.target; return [r2(this.now() - this.since), E.clockMode(), r2(E.hour), W.mode, L ? L.params.label : '', L ? Math.round(L.temp) : null, ...KEYS.map((k) => r2(p[k] || 0))];
  }
  // everyone says how long they have been here; only the host's sky is used
  beat(to) { const a = this.state(); if (to) this.mp.sendTo(to, 'sk', ...a); else this.mp.send('sk', ...a); }
  heard(a, id) { const s = readSky(a); if (!s || !this.on) return; s.got = this.now(); s.at = s.got - s.age; const old = this.ages.get(id); if (old && Math.abs(old.at - s.at) < 3) s.at = old.at; this.ages.set(id, s); this.pick(); }
  pick() {
    const h = this.hostId(); if (!h) { if (this.following) this.following = null; return; }
    if (this.busy()) return; const s = this.ages.get(h); if (!s) return; const g = this.g, E = g.env, W = g.weather, first = this.following !== h; if (!this.mine) this.mine = { clock: E.clockMode(), hour: E.hour, wx: W.mode }; this.following = h;
    const hour = s.clock === 'pass' ? s.hour + (this.now() - s.got) * E.clockSpeed : s.hour, off = (h) => Math.abs((hour - h + 60) % 24 - 12), far = off(E.hour), same = E.clockMode() === s.clock && (s.clock === 'real' || off(E.goal ? E.goal.b.hour : E.hour) < 0.05);
    if (!same) E.follow(s.clock, hour, far > 0.02 ? MOVE : 0); W.follow(s); this.look = `${s.clock} ${s.mode}`;
    if (first && !this.told.has('sky') && (far > 0.4 || this.mine.wx !== s.mode)) { this.told.add('sky'); g.hud.toast('One sky', `This room has the time and weather of ${esc(this.S.name(h))}. Yours come back when you leave.`, 4600, { ambient: true }); }
  }
  // out of the room, or alone in it as its host: your own again
  release() { this.following = null; const m = this.mine, E = this.g.env, W = this.g.weather; this.mine = null; W.follow(null); if (!m) { W.set(W.mode, false, false); return; } W.set(m.wx, false, false); E.follow(m.clock, m.hour, MOVE); }
  hostName() { return this.following ? this.S.name(this.following) : ''; }

  // ------------------------------------------------------------------ meeting
  // by: you came for somebody (their link, or their code typed in)
  expect(by) { this.meet = by === 'link' ? 90 : 25; this.by = by; }
  arrive(dt) {
    const g = this.g, S = this.S, P = g.player; if (this.meet > 0 && g.state === 'play') {
      this.meet -= dt; const r = [...S.others()].map(([id, r]) => ({ id, r, d: Math.hypot(r.pos.x - P.pos.x, r.pos.z - P.pos.z) })).filter((o) => o.r.name && performance.now() - o.r.seen < 4000).sort((a, b) => (a.id === this.following ? -1 : b.id === this.following ? 1 : a.d - b.d))[0];
      if (r && !S.jobs.game && !(g.fun && g.fun.busy && g.fun.busy()) && !g.indoors) { this.meet = 0; this.told.add(r.id); if (r.d > 14) S.online.goTo(r.id, true); else this.hello(r.id); }
    }
    // the ones who were here: somebody has come
    if (g.state === 'play') for (const [id, r] of S.others()) if (r.name && !this.told.has(id)) { this.told.add(id); if (this.meet <= 0) this.hello(id); }
  }
  hello(id) {
    const S = this.S, n = esc(S.name(id)); S.snd.invite(); this.g.hud.toast(`${n} is here`, say('H waves, Enter types. F throws the frisbee.', 'Wave and Chat are at the edge of your screen.'), 4200, { ambient: true });
    if (!this.hostId() && !S.jobs.game && !S.jobs.lobby && !this.g.indoors) S.card({ id: 'friend-game', kicker: 'Together', title: `Play tag with ${n}?`, text: `Right where you are, two minutes. More games: ${isTouch ? 'Menu › Online' : 'N'}.`, yes: 'Play tag', no: 'Later', ttl: 16, onYes: () => S.jobs.create('tag', '') });
  }
  update(dt) {
    if (!this.on) return; if (this.mp.room && this.joined !== this.mp.room) { this.joined = this.mp.room; this.since = this.now(); }
    this.arrive(dt); this.t -= dt; const s = this.state(), k = s.slice(1).filter((_, i) => i !== 1).join('|') + (this.g.env.hold ? s[2] : ''); if (this.t > 0 && (k === this.sent || this.following)) return; if (this.busy()) return;
    if (this.mine && !this.following && this.look !== `${s[1]} ${s[3]}`) this.mine = null;   // (the room is yours by now, and you have chosen another)
    this.t = BEAT; this.sent = k; if (this.mp.peers.size) this.beat();
  }
}
