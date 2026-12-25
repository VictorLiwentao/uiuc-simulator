// Ping-pong against somebody who has been down here for years (rules: room-rules.js). The ball comes, a ring closes on the place you
// meet it, and you hit as it closes. Four clean hits and they pop one up: smash it. Record: interiors.flags pong.best.
import * as THREE from 'three';
import { PlayMode } from './playmode.js';
import { reach } from '../player.js';
import { say } from '../input.js';
import { PONG, Rally } from './room-rules.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ME = 1.55, YOU = 1.5, UPY = 0.3;   // (metres from the net to where each side meets the ball, and how high over the table)
// k: { id, cx, cz (the net), y (the floor), top (the table), back (how far behind you the camera may stand, as x), who (the def of the npc across the table), name, F, setF, first(points, why) -> true the first time }
export function pingpong(ik, k) {
  const { cx, cz, y: YB, top: TY, F, setF } = k, M = new PlayMode(), root = ik.root, std = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), lit = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false, toneMapped: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), std('#ff8a1e', 0.5)); ball.castShadow = true; root.add(ball); ball.material.emissive = new THREE.Color('#ff7a10'); ball.material.emissiveIntensity = 0.45;
  const bat = (c) => { const G = new THREE.Group(), d = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 22).rotateZ(Math.PI / 2), std(c, 0.7)), h = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.028).translate(0, -0.125, 0), std('#b98a5e', 0.8)); d.castShadow = true; G.add(d, h); root.add(G); return G; }, mine = bat('#ff5f05'), theirs = bat('#13294b');
  const goal = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.09, 36).rotateY(-Math.PI / 2), lit('#ffffff', 0.9)), ring = new THREE.Mesh(new THREE.RingGeometry(0.086, 0.1, 40).rotateY(-Math.PI / 2), lit('#ffffff')); for (const m of [goal, ring]) { m.visible = false; m.renderOrder = 6; root.add(m); }
  const trail = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: 0.4 - i * 0.05, depthWrite: false, toneMapped: false })); m.visible = false; root.add(m); return m; }), tp = Array.from({ length: 7 }, () => new THREE.Vector3()), at = new THREE.Vector3();
  const G = { st: 'idle', t: 0, z: 0.35, zm: 0, sw: 9, os: 9, oz: 0, zf: 0, zt: 0, mark: 0, bounce: 0, M }; let g = null, it = null, R = new Rally(), opp = null;
  const rest = () => { ball.position.set(cx + 0.5, TY + 0.028, cz - 0.3); ball.scale.setScalar(1); mine.position.set(cx - 1.0, TY + 0.012, cz + 0.3); mine.rotation.set(0, 0.5, Math.PI / 2); theirs.position.set(cx + 1.1, TY + 0.012, cz - 0.2); theirs.rotation.set(0, -0.4, Math.PI / 2); goal.visible = ring.visible = false; for (const m of trail) m.visible = false; if (opp) opp.holder.position.z = G.home; };
  const stop = () => { G.st = 'idle'; M.close(); rest(); };
  const pick = () => { G.zf = G.zt; G.zt = clamp((Math.random() - 0.5) * 0.9, -0.42, 0.42); };
  const start = () => { R = new Rally(); G.st = 'play'; G.t = 0; G.sw = G.os = 9; G.oz = G.zt = 0; G.mark = 0; opp = opp || it.npcs.find(n => n.def === k.who) || null; if (opp && G.home === undefined) G.home = opp.holder.position.z; if (!M.on) M.open(g, it, { leave: stop, again: start, act: 'Hit' }); mine.rotation.set(0, 0, 0); theirs.rotation.set(0, 0, 0); };
  const finish = () => {
    const n = R.best, best = F('pong.best') || 0, rec = n > best, [a, b, c] = PONG.goals; if (rec) setF('pong.best', n); G.st = 'card'; M.hud(String(n), 'Longest rally', ''); g.fun.sfx.fanfare(n >= c ? 'gold' : n >= b ? 'silver' : n >= a ? 'bronze' : 'none'); let pts = (rec && n >= a ? 3 : 0) + (n >= c ? 5 : n >= b ? 3 : n >= a ? 1 : 0); if (n >= 10 && k.first()) pts += 5;
    M.card({ place: k.place, title: n >= c ? `${k.name} bows` : n >= b ? 'A monster rally' : n >= a ? 'A proper rally' : 'Good warm-up', big: n, of: 'hits in a row', rec: rec && best > 0, rows: [['Smashes', R.smashes], ['Best', Math.max(best, n)], ['Next goal', n >= c ? 'Beat your best' : `${n >= b ? c : n >= a ? b : a} in a row`]], pts, why: 'Ping-pong' }, start);
  };
  // the ball's way: f 0..1 from one side to the other, over the net (H metres of arc), a bounce at 0.62 of the way
  const fly = (f, x0, x1, z0, z1, h, out) => { const xb = x0 + (x1 - x0) * 0.72, u = f < 0.62 ? f / 0.62 : (f - 0.62) / 0.38; out.z = cz + z0 + (z1 - z0) * f; if (f < 0.62) { out.x = x0 + (xb - x0) * u; out.y = TY + UPY + (0.03 - UPY) * u + 4 * h * u * (1 - u); } else { out.x = xb + (x1 - xb) * u; out.y = TY + 0.03 + (UPY - 0.03) * u + 0.32 * u * (1 - u); } return out; };
  const sfx = () => g.fun.sfx, hitSnd = (f, v = 0.08) => { sfx().tok(); sfx().tone(f, 0, 0.05, 'square', v * 0.4); };
  const hit = (r) => {
    G.sw = 0; if (r === null || r === 'early') { sfx().whoosh(); if (r) g.fun.ui.callout('Too early', '#ffcf5a'); return; }
    M.world(ball.position.x, ball.position.y, ball.position.z, at); hitSnd(r === 'good' ? 760 : 940 + Math.min(4, R.hot) * 90); pick();
    if (r === 'smash') { g.fun.ui.countdown('SMASH!', true); sfx().thud(); sfx().crowd && sfx().crowd(1.6); g.fun.fx.confetti(at.x, at.y, at.z, 60); M.shake = 0.07; G.zt = Math.random() < 0.5 ? -0.62 : 0.62; }
    else if (r === 'clean') { g.fun.fx.burst('spark', at.x, at.y, at.z, 6 + R.hot * 4, { speed: 2, up: 0.4 }); if (R.hot > 1 && R.hot < PONG.hot) g.fun.ui.callout(`Clean x${R.hot}`, '#7dffa8'); }
    for (const n of PONG.goals) if (R.hits >= n && G.mark < n) { G.mark = n; g.fun.ui.callout(`${n} in a row!`, '#ffcf5a'); sfx().fanfare(n === PONG.goals[2] ? 'gold' : 'silver'); }
  };
  ik.spot(k.id, cx - 1.9, cz, 'Play ping-pong', (game) => { g = game; it = g.indoors; start(); }, { r: 1.3, y: YB });
  ik.onUpdate((dt, t, game, house) => {
    if (!M.on) { if (G.st !== 'idle') stop(); return; } g = game; it = house; if (!M.read() || G.st === 'card') return; dt = Math.min(dt, 0.05); G.t += dt; G.sw += dt; G.os += dt;
    if (M.tap) hit(R.swing());
    const was = R.ph, e = R.step(dt);
    if (e === 'serve') { G.zf = G.oz; G.zt = (Math.random() - 0.5) * 0.4; G.os = 0; hitSnd(620); } else if (e === 'back') { pick(); G.os = 0; hitSnd(620); } else if (e === 'lob') { pick(); G.zt *= 0.4; G.os = 0; hitSnd(420); g.fun.ui.callout('A high one. Smash it!', '#ffcf5a'); sfx().sparkle(); }
    else if (e === 'free') { g.fun.ui.callout('That one was free. Again!', '#f4ead8'); sfx().thunk(); } else if (e === 'lost') { g.fun.ui.callout(R.last ? `Out after ${R.last}` : 'Missed', '#ff9a7a'); sfx().thunk(); } else if (e === 'over') { finish(); return; }
    if (e === 'lost' || e === 'free') G.mark = 0;
    // the ball
    const u = R.t / R.T, ph = R.ph; ball.visible = true; ball.scale.setScalar(1);
    if (ph === 'in' || ph === 'by') { if (u <= 1) fly(u, cx + YOU, cx - ME, G.zf, G.zt, R.lob ? 1.25 : 0.24, ball.position); else { ball.position.x = cx - ME - (R.t - R.T) * 4.2; ball.position.y = TY + UPY + (R.t - R.T) * 0.5 - (R.t - R.T) ** 2 * 6; } }
    else if (ph === 'out') fly(Math.min(1, u), cx - ME, cx + YOU, G.zf, G.zt, 0.2, ball.position);
    else if (ph === 'smash') { const s = R.t / 0.26, w = k.wall || cx + 2.8; if (s < 1) fly(s, cx - ME, cx + YOU, G.zf, G.zt, 0.02, ball.position); else { const q = R.t - 0.26; ball.position.x = Math.min(w, cx + YOU + q * 7) - Math.max(0, q - (w - cx - YOU) / 7) * 1.6; ball.position.y = Math.max(YB + 0.03, TY + UPY + 1.1 * q - 5 * q * q); } }
    else { ball.visible = R.balls > 0; ball.position.set(cx + YOU - 0.12, TY + UPY + 0.12 * Math.abs(Math.sin(G.t * 5)), cz + G.oz); }
    const f = ph === 'smash' ? R.t / 0.26 : u; if ((ph === 'in' || ph === 'out' || ph === 'smash') && G.was < 0.62 && f >= 0.62) { sfx().tone(1050, 0, 0.035, 'sine', 0.05, 0.002, null, 700); } G.was = ph === was || !e ? f : 0;
    const hot = ph === 'smash' || (R.hot >= 2 && ph !== 'rest'); for (let i = tp.length - 1; i > 0; i--) tp[i].copy(tp[i - 1]); tp[0].copy(ball.position); trail.forEach((m, i) => { m.visible = hot && i > 0; m.position.copy(tp[i]); m.scale.setScalar(1 - i * 0.1); });
    // where and when to hit it
    const near = ph === 'in' && u <= 1.12; goal.visible = ring.visible = near; if (near) { goal.position.set(cx - ME, TY + UPY, cz + G.zt); ring.position.copy(goal.position); const left = R.T - R.t; ring.scale.setScalar(1 + Math.max(0, left) * 4.2); const now = Math.abs(left) <= R.win; ring.material.color.set(now ? '#7dffa8' : '#ffffff'); goal.material.color.set(now ? '#7dffa8' : R.lob ? '#ffcf5a' : '#ffffff'); ring.material.opacity = clamp(u * 3, 0, 1); }
    // you: beside the line of the ball, the bat back and then through it
    const want = ph === 'in' || ph === 'by' ? G.zt : 0; G.zm += (want - G.zm) * (1 - Math.exp(-dt * 7)); M.stand(cx - ME - 0.42, YB, cz + G.zm - 0.36, 1, 0); const P = g.player, ch = P.char; P.obj.updateMatrixWorld(true);
    const s = clamp(G.sw / 0.24, 0, 1), rd = ph === 'in' ? clamp((u - 0.3) * 2.2, 0, 1) : 0, j = Math.sin(s * Math.PI), hz = 0.42 - 0.24 * rd * (s < 1 ? 0 : 1) + 0.24 * j, hy = 1.05 + (R.lob && ph === 'in' ? 0.35 : 0) + 0.16 * (s < 1 ? s : 0), hx = 0.36 + 0.12 * rd - 0.3 * (s < 1 ? s : 0);
    if (ch && ch.arms) { ch.chest.rotation.y += 0.35 * rd - 0.5 * (s < 1 ? j : 0); const m = ch.arms.find(a => a.s < 0) || ch.arms[0]; reach(ch, m, -hx, hy, hz); m.el.updateWorldMatrix(true, false); at.set(0, -m.fore - 0.07, 0).applyMatrix4(m.el.matrixWorld); root.worldToLocal(at); mine.position.set(at.x + 0.05, at.y + 0.1, at.z); mine.rotation.set(0.5 - s * 0.5, 0, -0.15); }
    // the other side: slides along to the ball; after a smash, too late
    const zz = ph === 'smash' ? -G.zt * 0.5 : ph === 'out' ? G.zt : 0; G.oz += (zz - G.oz) * (1 - Math.exp(-dt * (ph === 'smash' ? 3 : 6))); const os = Math.sin(clamp(G.os / 0.25, 0, 1) * Math.PI); theirs.position.set(cx + YOU + 0.1 - 0.16 * os, TY + UPY - 0.02, cz + G.oz); theirs.rotation.set(-0.4, 0, 0.12);
    if (opp) { opp.holder.position.z = cz + G.oz + 0.34; const c = opp.ch, m = c.arms && (c.arms.find(a => a.s < 0) || c.arms[0]); if (m) { opp.holder.updateMatrixWorld(true); reach(c, m, -0.34, TY - YB + UPY - 0.12, 0.34 + 0.14 * os); } }
    const lives = Math.max(0, R.balls); M.hud(String(R.hits), `Balls left: ${lives} · Best ${Math.max(F('pong.best') || 0, R.best)}`, R.best < 3 ? say('Press F as the ring closes on the ball', 'Tap Hit as the ring closes on the ball') : '');
    M.shot(Math.max(k.back, cx - 3.9), YB + 1.98, cz + 0.62, cx + 0.7, TY + 0.2, cz + 0.04, 50, 6, dt);
  });
  rest(); G.start = start; G.stop = stop; Object.defineProperty(G, 'R', { get: () => R }); return G;
}
