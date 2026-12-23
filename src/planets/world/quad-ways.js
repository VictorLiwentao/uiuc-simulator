// Ways the robot (bot.js) fetches every piece of glass of Quad Kingdom. Not part of the game
import { dir, V } from './land.js';
const D = Math.PI / 180;
export default {
  *morning(B, w) { const [a, b, c] = w.solids; const g = w.find('morning'); B.put(w.start.p(0, 0, 0), g.p); yield* B.jump(() => B.top(a, 0, -3.4)); yield* B.jump(() => B.top(b, 0, -2)); yield* B.jump(c); },
  *first(B, w) { yield* B.chase(w.find('first')); },
  *class(B, w) { const g = w.find('class'); B.put(w.start.p(0, 0, 0)); yield* B.walk(g.from, 0.6); for (const n of g.notes) { if (B.h(n) - w.land.gd(n.clone().normalize()) > 1.6) yield* B.jump(n, { at: 3 }); else yield* B.walk(n, 1.0); } },
  *shop(B, w) { w.wallet = 60; B.put(w.S.lawn.p(0, 0, -20)); const g = w.find('shop'); yield* B.walk(g.p, 1.5); },
  *moons(B, w) { w.show('moons'); B.put(w.moons.p(6, 0, 0)); yield* B.still(0.7); },
  *nest(B, w) { const s = w.solids.filter(q => q.look === 'bough' && q.d === 3.5); B.put(() => B.top(s[0]).multiplyScalar(1).addScaledVector(s[0].e2, 3.4).setLength(w.land.R + 0.3)); for (const q of s) yield* B.jump(q, { at: 3 }); const n = w.solids.find(q => q.look === 'nest'); yield* B.jump(() => B.top(n, 0, 0), { at: 9 }); },
  *vines(B, w) { const s = w.solids.filter(q => q.look === 'bough' && q.d === 3), pl = w.solids.filter(q => q.look === 'plank' && q.w < 2 && q.h > 8), f = s[0]; B.put(() => B.top(f).addScaledVector(f.e2, 3.2)); for (const q of s) yield* B.jump(q, { at: 3 }); yield* B.jump(pl[0]); yield* B.walk(() => B.top(pl[0], 0, 0.4), 0.5); yield* B.vine(w.vines[0], () => w.vines[1].end.clone(), { then: false }); while (!w.body.ride && w.body.m.airborne) { const v = B.to(w.vines[1].end); yield B.inp({ dir: v.clone().normalize(), mag: 1, held: true }); } yield* B.vine(w.vines[1], pl[1]); },
};
void D; void dir; void V;
