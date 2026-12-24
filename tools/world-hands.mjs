// How hard is every piece of glass for a person? npm run world only proves that each can be had, with perfect hands. Here the same
// robot gets a person's: it sees late, steers crookedly, and presses a little early or late. Many tries of each piece, each with other
// mistakes: how many are won, after how many falls and how long.
//   node tools/world-hands.mjs [world] [--only id,id] [--n 24] [--hand new|used]
import { WORLDS } from '../src/planets/world/list.js';
import { World } from '../src/planets/world/play.js';
import { Bot } from '../src/planets/world/bot.js';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, N = +opt('--n', 24), only = (opt('--only', '') || '').split(',').filter(Boolean), ids = A[0] && !A[0].startsWith('-') ? [A[0]] : WORLDS.map(w => w.id);
// (rest: after landing somewhere high they stop and look before they go on)
// late: seconds until the hands do what the eyes want; aim: how crooked [radians]; time: how early or late a press is [s]; let: how unevenly a jump is held
export const HANDS = { new: { late: 0.14, aim: 0.26, time: 0.12, let: 0.3, rest: 0.4 }, used: { late: 0.13, aim: 0.13, time: 0.07, let: 0.15, rest: 0.15 } };
const H = HANDS[opt('--hand', 'new')];
const rnd = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a person's hands between the robot and the game
class Hands {
  constructor(h, r) { this.h = h; this.r = r; this.q = []; this.t = 0; this.a = 0; this.w = 0; this.p = []; }
  gauss() { return (this.r() + this.r() + this.r() - 1.5) / 0.87; }
  do(inp, b, dt) {
    const h = this.h; this.t += dt; this.w -= dt; if (this.w <= 0) { this.w = 0.35 + this.r() * 0.5; this.to = this.gauss() * h.aim; } this.a += ((this.to || 0) - this.a) * Math.min(1, dt * 6);
    this.q.push({ t: this.t, inp }); const wait = h.late; let out = null; while (this.q.length && this.q[0].t <= this.t - wait) out = this.q.shift().inp; out = out || this.last || { ...inp, dir: null, mag: 0, press: false, held: false, duckPress: false, duck: false }; this.last = { ...out, press: false, duckPress: false };
    // presses come from what the robot wants now (people press ahead of what they see), but early or late
    if (inp.press) { this.p.push({ k: 'press', at: this.t + Math.abs(this.gauss()) * h.time }); this.hold = (0.32 + this.gauss() * h.let * 0.5); } if (inp.duckPress) this.p.push({ k: 'duckPress', at: this.t + Math.abs(this.gauss()) * h.time });
    const o = { ...out, press: false, duckPress: false }; for (const x of this.p) if (x.at <= this.t) { o[x.k] = true; x.done = true; if (x.k === 'press') this.until = this.t + Math.max(0.05, this.hold); } this.p = this.p.filter(x => !x.done); o.held = this.t < (this.until || 0) || o.press || (b.m.airborne && b.m.vy < 0 && !!out.held);   // (the tail: whoever wants to glide keeps it held)
    if (o.duckPress) o.duck = true;
    { const up = !b.m.airborne && b.on && b.h > b.land.gd(b.up) + 1; if (up && this.air) this.stop = this.t + h.rest * (0.6 + 0.8 * this.r()); this.air = b.m.airborne; if (up && this.t < (this.stop || 0) && !b.on.move) { o.dir = null; o.mag = 0; o.press = false; if (this.p.length === 0 && out.press) this.p.push({ k: 'press', at: this.stop }); } }
    if (o.dir) o.dir = o.dir.clone().applyAxisAngle(b.up, this.a); return o;
  }
}
const LIMIT = 100, why = {};
export function play(w, id, way, seed, hand) {
  const r = rnd(seed * 7919 + 13), dt = 1 / 60, b = w.body; w.save.got = {}; w.save.leaves = 0; w.reset(); for (let i = 0; i < 40; i++) w.step(dt, { dir: null, mag: 0 }); let falls = 0, hurt = 0, tries = 0, t = 0; w.on = {}; w.on.back = () => falls++; w.on.hurt = () => hurt++; const g = w.find(id), hands = new Hands(hand, r);
  while (t < LIMIT && !g.got && tries < 40) {
    tries++; const B = new Bot(w); B.early = 0.7 * r();   // (people jump before the edge, some a good deal before)
    w.on.back = () => falls++; let it; try { it = way(B, w); while (t < LIMIT && !g.got) { const s = it.next(); if (s.done) break; w.step(dt, hands.do(s.value, b, dt)); t += dt; } if (!g.got && t < LIMIT) for (const inp of B.take(id)) { w.step(dt, hands.do(inp, b, dt)); t += dt; if (g.got || t >= LIMIT) break; } } catch (e) { why[`${e.message.replace(/[\d.]+ m/g, '').slice(0, 40)} (h ${b.h.toFixed(0)}, ${B.log.slice(-4).join(' ')})`] = (why[`${e.message.replace(/[\d.]+ m/g, '').slice(0, 40)} (h ${b.h.toFixed(0)}, ${B.log.slice(-4).join(' ')})`] || 0) + 1; }
    if (!g.got) { if (!g.out) w.wind0(g); b.ride = null; }
  }
  return { ok: g.got, t, falls, hurt, tries };
}
if (process.argv[1].endsWith('world-hands.mjs')) for (const id of ids) {
  const { rules } = await import(new URL(`../src/planets/world/${id}.js`, import.meta.url)), ways = (await import(new URL(`../src/planets/world/${id}-ways.js`, import.meta.url))).default, w = new World(rules, {}), rows = [];
  for (const g of w.goals) { if (only.length && !only.includes(g.id) || !ways[g.id]) continue; const R = []; for (let i = 0; i < N; i++) R.push(play(w, g.id, ways[g.id], i + 1, H)); const med = (k) => R.map(q => q[k]).sort((a, b) => a - b)[N >> 1]; rows.push({ id: g.id, name: g.name, first: R.filter(q => q.ok && q.tries === 1).length / N, ok: R.filter(q => q.ok).length / N, t: med('t'), tries: med('tries') }); }
  console.log(`\n${rules.name}: ${N} tries each`); for (const q of rows) console.log(`${(q.first * 100).toFixed(0).padStart(4)}% first go  ${(q.ok * 100).toFixed(0).padStart(4)}% in ${LIMIT} s   ${q.t.toFixed(0).padStart(3)} s  ${String(q.tries).padStart(2)} tries  ${q.id.padEnd(9)} ${q.name}`);
}
if (A.includes('--why')) for (const [k, n] of Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(String(n).padStart(4), k);
