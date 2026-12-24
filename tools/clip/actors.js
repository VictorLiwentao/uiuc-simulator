// The players in front of the camera (bundled by takes.mjs, run in the page): robots of the game's own checks.
import { Bot } from '../../src/planets/world/bot.js';
import WAYS from '../../src/planets/world/quad-ways.js';
import { player, PLAYERS } from '../tower-check.mjs';
const wait = (ms) => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('waited too long: ' + f); await wait(100); } };
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const A = window.__act = {
  async suit(id, flock) {
    const g = game, C = g.cardinals, G = g.gadgets, all = C.routes, r = all.find(q => q.id === id), inp = g.input, q = [0, 0, 0]; all.filter(o => o.id !== id).slice(0, flock).forEach(o => { C.got[o.id] = 5; });
    const yaw = Math.atan2(r.p[6] - r.p[0], -(r.p[8] - r.p[2])); g.player.pos.set(r.from[0] / 10 - Math.sin(yaw) * 14, 0, r.from[2] / 10 + Math.cos(yaw) * 14); g.player.facing = g.rig.yaw = yaw; g.rig.pitch = 0.1; if (!G.suit.on) G.setSuit(true); await g.landmarks.buildAll(); await wait(2500);
    let prev = false, on = false; const ctl0 = G.ctl.bind(G), air = G.air; g.rig.first && g.rig.setFirst && g.rig.setFirst(false);
    G.ctl = (I, y) => {
      const K = ctl0(I, y), c = C.chase; if (!on) return K; const P = g.player.pos; let to = c ? c.pos : r.p.slice(0, 3).map(v => v / 10); if (c && (c.state === 'fly' || c.state === 'wait')) for (let i = 0; i < c.F.length; i++) if (c.fx[i] === 1 && c.F[i] > c.at + 3) { C.pt(c.T, c.F[i], q); if (Math.hypot(q[0] - P.x, q[2] - P.z) >= 5) { to = q; break; } }
      const l = Math.hypot(to[0] - P.x, to[2] - P.z) || 1, wx = (to[0] - P.x) / l, wz = (to[2] - P.z) / l, v = air.vel, hs = Math.hypot(v.x, v.z), m = air.mode; g.rig.yaw += ang(Math.atan2(wx, -wz) - g.rig.yaw) * 0.05; inp.lastLook = performance.now();
      G.wish.set(wx, 0, wz); K.ax = 0; K.ay = 1; K.sprint = true; const h = m === 'swing' ? !(air.mt > 0.3 && Math.atan2(v.y, hs) > 0.35) : m === 'air' ? air.mt > 0.2 && v.y < 6 && l > 9 : m === 'glide' && l > 9; K.jump = !m && g.player.speed > 9 || (m === 'roof' && l > 12 && G.sky.floor(P.x + wx * 3.2, P.z + wz * 3.2, P.y, 0.5)[0] < P.y - 2.5); K.swingHeld = h; K.swingPress = h && !prev; prev = h; return K;
    };
    const ax0 = inp.axis.bind(inp), sp0 = inp.isSprint.bind(inp); inp.axis = () => (on ? [0, 1] : ax0()); inp.isSprint = () => on || sp0(); return () => { on = true; };
  },
  async world(id) {
    const P = game.fun.planets; game.debugWorlds = true; P.enter('quad'); await until(() => P.on && !P.busy && P.W && P.W.id === 'quad' && P.W.mode === 'run', 40000); await wait(1500); const W = P.W, w = W.w; w.reset(); const B = new Bot(w), it = WAYS[id](B, w); W.bot = () => B.inp(); it.next(); await wait(1200);
    return () => { W.bot = () => { const r = it.next(); return r.value || B.inp(); }; };
  },
  async room(id, bot, mode = 'run') { game.activities.prompt = null; const f = game.fun, o = f[{ bowl: 'lane', climb: 'tide', slap: 'rink', tower: 'tower' }[id]]; o.enter(); await until(() => o.on && o.mode === mode, 20000); bot(o); return () => {}; },
  tower() { return A.room('tower', (T) => { let r = 9; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let pl = null, p0 = null; T.bot = (dt) => { if (p0 !== T.play) { p0 = T.play; pl = player(p0, { ...PLAYERS.careful, think: 0.12, key: 0.05 }, rnd); } pl(dt); }; }); },
  lane() { return A.room('bowl', (L) => { L.bot = (p) => { const a = L.aim(p); p.x = Math.max(-1, Math.min(1, (a.u - p.b.u) * 1.3)); if (a.hop) p.jump(); }; }); },
  tide() { return A.room('climb', (T) => { let w = 0.4, pl = null; T.bot = (p, dt) => { w -= dt; if (p.at && w < 0.45 && !pl) pl = T.choose(p); if (pl) T.show = { ...pl, q: Math.min(pl.q, pl.q * (1 - Math.max(0, w) / 0.45)) }; if (p.at && w <= 0) { T.show = null; if (pl) p.leap(pl.dx, pl.dy, pl.q); pl = null; w = 0.7; } }; }); },
};
