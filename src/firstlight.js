// A first visit opens in the sun. Whoever comes at five on a December morning used to meet a dark title and a dark, cold
// Quad, so until someone has been through (or past) the guided start (guide.js) the campus has one warm, fair afternoon,
// title included. Then Champaign's own time and weather come in, gently: the sun moves over in a little more than a minute.
//   · FIRST is that afternoon, and first.on says whether it is on. Nothing is saved while it is, so a reload half way
//     through the guided start opens in the same light; what the light would otherwise be is saved once it is let go.
//   · A clock or a weather of your own, saved or in the address (?t, ?wx), always wins, whenever you pick it, each for itself.
//   · Everyone's clock is their own (nothing about the light goes over the wire), so people online are not touched by it.
import { bus } from './bus.js';

export const FIRST = { hour: 16.4, doy: 268, sky: 'fair' };   // a late September afternoon, a few clouds (after five the Union's shadow is over the Quad)
const GLIDE = 75, SOFT = 60;   // s the sun takes to where it really is; s the weather changes slowly for
const saved = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const passed = () => { try { return /^(done|skip)$/.test(JSON.parse(saved('uiuc.guide') || '{}').st); } catch { return false; } };

export const first = {
  // (?noguide and ?snap: the guided start never comes by itself, so nothing would end it)
  on: !/[?&](t|wx|noguide|snap)\b/.test(location.search) && saved('uiuc.clock') === null && saved('uiuc.weather') === null && !passed(),
  start(env) { env.setClock('golden'); env.setHour(FIRST.hour); },
  // main.js, once there is a game
  attach(g) {
    if (!this.on) return; this.g = g;
    bus.on('guide', (d) => { if (d.phase === 'finish' || d.phase === 'skip') this.end(); });
    bus.on('play', () => setTimeout(() => { if (!(g.guide && g.guide.run)) this.end(); }, 4000));   // (an old hand on a new browser: no guided start, nothing to wait for)
  },
  end() {
    if (!this.on) return; this.on = false; const { env, weather } = this.g, R = this.g.social && this.g.social.room;
    if (R && R.following) { R.mine = { clock: 'real', hour: env.hour, wx: 'live' }; return; }   // (a friend's sky by now: yours, once you leave their room, is Champaign's)
    if (saved('uiuc.clock') === null && env.hold && Math.abs(env.hour - FIRST.hour) < 0.01) env.glide(GLIDE);
    if (saved('uiuc.weather') === null && weather.mode === FIRST.sky) { weather.soft = SOFT; weather.set('live'); }
  },
};
