// Campus rhythm: how busy campus is right now, from the clock, the season and the weather. Walkers, bikes, cars and
// squirrels read it to decide how many are out, and walkers to decide whether to hurry and open an umbrella.
// Everything is a smooth function of continuous inputs (hour, sun, weather blends), so counts never jump.
import { U } from './env.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Share of the class-day peak out on the paths at each hour (school day): almost no one before 7, a ramp into 8 and
// 9 o'clock classes, a lunchtime peak, a long afternoon, and an evening taper as people head home or to the library.
const WALK_H = [0.06, 0.04, 0.025, 0.015, 0.012, 0.015, 0.03, 0.09, 0.42, 0.72, 0.84, 0.94, 1.0, 0.96, 0.9, 0.87, 0.8, 0.7, 0.55, 0.43, 0.34, 0.26, 0.18, 0.11];
// Squirrels: up a little after first light, busiest mid-morning and late afternoon, a lull at midday when it is warm.
const SQ_H = [0, 0, 0, 0, 0, 0, 0.15, 0.55, 0.9, 1.0, 0.95, 0.85, 0.75, 0.75, 0.85, 0.95, 1.0, 0.85, 0.5, 0.15, 0, 0, 0, 0];
// smooth (Catmull-Rom) through the hourly values, wrapping at midnight
function curve(T, h) {
  h = ((h % 24) + 24) % 24;
  const i = Math.floor(h), t = h - i, p0 = T[(i + 23) % 24], p1 = T[i], p2 = T[(i + 1) % 24], p3 = T[(i + 2) % 24];
  const v = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  return clamp(v, 0, 1);
}

// Champaign air temperature (°F) when there is no live reading: seasonal mean (coldest late January, ~24 °F; warmest
// late July, ~76 °F) plus a daily swing (coolest around dawn, warmest mid-afternoon).
export function modelTemp(doy, hour) {
  const season = 50 - 26 * Math.cos(2 * Math.PI * (doy - 22) / 365);
  const day = 8 * Math.cos(2 * Math.PI * (hour - 15) / 24);
  return season + day;
}

const R = { walk: 1, bike: 1, car: 1, squirrel: 1, hurry: 1, umbrella: 0, temp: 60, rain: 0, snow: 0, t: -1 };

// One evaluation per frame (keyed on game.t); returns a shared object (no allocation).
export function rhythm(g) {
  if (R.t === g.t) return R;
  R.t = g.t;
  const env = g.env, W = g.weather, C = W ? W.cur : null;
  const hour = env ? env.hour : 12, doy = env ? env.doy : 268;
  const rain = C ? Math.max(C.rain || 0, C.storm || 0) : 0, snow = C ? C.snow || 0 : 0, storm = C ? C.storm || 0 : 0;
  // live reading when we have one; falling snow means it is below freezing whatever the calendar says
  let temp = W && W.mode === 'live' && W.live && Number.isFinite(W.live.temp) ? W.live.temp : modelTemp(doy, hour);
  temp = Math.min(temp, 200 - 170 * sstep(0.05, 0.4, Math.max(snow, C ? (C.ground || 0) * 0.5 : 0)));
  const night = U.uNight.value || 0;
  const cold = sstep(55, 5, temp);        // 0 at 55 °F and above .. 1 at 5 °F (a 38 °F December noon is about 0.4)
  const heat = sstep(88, 100, temp);

  // walkers: rain sends most people indoors (or onto the bus); snow and cold thin the crowd, but classes still happen
  const wetW = (1 - 0.62 * sstep(0.05, 0.85, rain)) * (1 - 0.45 * storm);
  const snowW = 1 - 0.42 * sstep(0.08, 0.9, snow);
  const coldW = 1 - 0.45 * cold, heatW = 1 - 0.2 * heat;
  const busy = curve(WALK_H, hour);
  R.walk = busy * wetW * snowW * coldW * heatW;
  // riders mind the weather far more than walkers
  R.bike = busy * (1 - 0.85 * sstep(0.05, 0.6, rain)) * (1 - 0.9 * sstep(0.05, 0.5, Math.max(snow, C ? C.ground || 0 : 0))) * (1 - 0.6 * cold);
  // cars: a flatter day (commuters, deliveries, late-night rides); rain puts a few more people in cars
  R.car = (0.12 + 0.88 * Math.sqrt(busy)) * (1 + 0.15 * sstep(0.1, 0.7, rain));

  // squirrels: none in the dark, sit out rain and snow in their dreys, slow down in hard cold, and in summer heat they
  // lie low at midday (in the cold, midday is their busiest time instead)
  const sun = 1 - sstep(0.12, 0.5, night);
  let sq = curve(SQ_H, hour);
  const midday = Math.exp(-Math.pow((hour - 12.5) / 2, 2));
  sq = clamp(sq + midday * (0.3 * cold - 0.35 * sstep(72, 88, temp)), 0, 1);
  R.squirrel = sq * sun * (1 - sstep(0.06, 0.45, rain)) * (1 - 0.9 * sstep(0.08, 0.55, snow)) * (1 - 0.3 * cold) * (1 - 0.9 * sstep(30, 8, temp)) * (1 - 0.3 * heat);

  // the people still out in the rain walk briskly, and most of them under an umbrella
  R.hurry = 1 + 0.38 * sstep(0.05, 0.7, rain) + 0.12 * sstep(0.1, 0.8, snow) + 0.08 * sstep(40, 5, temp);
  R.umbrella = 0.82 * sstep(0.08, 0.45, rain) * (1 - 0.6 * sstep(0.6, 1, storm));
  R.temp = temp; R.rain = rain; R.snow = snow;
  return R;
}
