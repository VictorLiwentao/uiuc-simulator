// The moves on foot, checked with numbers: how high, how far and how long each one goes, at 30, 60 and 144 pictures a
// second (a slow phone has to jump as high as a fast laptop). node tools/moves-check.mjs
import { Moves, M } from '../src/moves.js';
let bad = 0; const near = (n, v, lo, hi) => { const ok = v >= lo && v <= hi; if (!ok) bad++; return `${ok ? ' ' : '!'} ${n} ${v.toFixed(2)}${ok ? '' : ` (wanted ${lo} to ${hi})`}`; };
// script(t, m, s) -> input; flat ground, an optional wall at x = wx (facing back)
function fly(fps, script, { speed = 0, wx = 1e9, T = 6, stop = null } = {}) {
  const m = new Moves(), dt = 1 / fps, s = { x: 0, y: 0, v: speed, top: 0, dir: 1, ev: [], land: 0 }; let down = false, duck = false; m.on.any = (k) => { s.ev.push(k); if (k === 'wall') s.dir *= -1; };
  for (let t = 0; t < T; t += dt) {
    const i = { mag: 0, sprint: true, jump: false, c: false, ...script(t, m, s) }, ground = s.y <= 0 && m.vy <= 0, atWall = s.dir > 0 && s.x >= wx - 0.01;
    s.v = m.step(dt, { press: i.jump && !down, held: i.jump, duckPress: i.c && !duck, duck: i.c, mag: i.mag, sprint: i.sprint }, { ground, speed: s.v, wall: atWall ? { n: -1, toward: i.mag } : null, ledge: null }); down = i.jump; duck = i.c;
    s.y = Math.max(0, s.y + m.vy * dt); s.x += s.v * s.dir * dt; if (s.dir > 0 && s.x > wx) s.x = wx; if (s.y > s.top) s.top = s.y; if (stop && stop(t, m, s)) { s.t = t; break; }
  }
  return s;
}
for (const fps of [30, 60, 144]) {
  const out = [];
  const hop = (hold) => fly(fps, (t) => ({ jump: t > 0.1 && t < 0.1 + hold }), { T: 1.6 }).top;
  out.push(near('tap', hop(0.05), 0.35, 0.75), near('hold', hop(0.6), 0.95, 1.25));
  let n = 0; const tops = []; const three = fly(fps, (t, m, s) => { if (m.airborne) { s.p = 1; s.h = Math.max(s.h || 0, s.y); } else if (s.p) { s.p = 0; tops.push(s.h); s.h = 0; } return { mag: 1, jump: t > 1 && (m.airborne ? m.vy > 0 : n++ % 2 === 0) && tops.length < 3 }; }, { T: 5 });
  out.push(near('second', tops[1] || 0, 1.65, 2.1), near('third', tops[2] || 0, 2.9, 3.5));
  const leap = fly(fps, (t, m, s) => { if (s.ev.includes('leap') && s.x0 === undefined) s.x0 = s.x; return { mag: 1, c: t > 1 && t < 1.1 }; }, { T: 4, stop: (t, m, s) => s.ev.includes('land') }); out.push(near('leap', leap.x - leap.x0, 6.8, 9));
  const dive = fly(fps, (t, m, s) => { if (s.ev.includes('jump1') && s.x0 === undefined) s.x0 = s.x; return { mag: 1, jump: t > 1 && t < 1.4, c: t > 1.3 && t < 1.4 }; }, { T: 4, stop: (t, m, s) => s.ev.includes('slide') }); out.push(near('jump and dive', dive.x - dive.x0, 6, 9.5));
  out.push(near('backflip', fly(fps, (t) => ({ c: t < 0.4, jump: t > 0.3 && t < 0.6 }), { T: 2 }).top, 2.5, 3.2));
  const wall = fly(fps, (t, m, s) => ({ mag: s.dir > 0 ? 1 : 0, jump: (t > 1 && t < 1.25) || (t > 1.34 && t < 1.6) }), { wx: 8.4, T: 3 }); out.push(near('off a wall', wall.top, 2.2, 3.8)); if (!wall.ev.includes('wall')) { bad++; out.push('! no wall jump'); }
  const st = fly(fps, (t) => ({ jump: (t > 0.1 && t < 0.5) || (t > 0.78 && t < 1.3), c: t > 0.45 && t < 0.5 }), { T: 2.5 }); out.push(near('stomp jump', st.top, 1.9, 2.6));
  console.log(`${fps} a second:${out.join('')}`);
}
void M; console.log(bad ? `FAILED (${bad})` : 'ok'); process.exit(bad ? 1 : 0);
