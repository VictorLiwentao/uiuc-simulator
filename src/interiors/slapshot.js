// The slap shot at the Ice Arena (rules: slap-rules.js): five shots at a goalie who watches your stick. Look to aim, hold F to wind up,
// let go to shoot; turn your aim at the last moment and they are going the wrong way. A lit mark in the net is worth a point more.
// Records: interiors.flags ice.best (goals of five, as before) and ice.points.
import * as THREE from 'three';
import { PlayMode } from './playmode.js';
import { ACORN } from '../fun/ui.js';
import { reach } from '../player.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { NET, SHOTS, WIND, WILD, MARKS, MARK_R, POINTS, Goalie, shot, judge } from './slap-rules.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), glow = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
// k: { GS (the goal line), Z0 (where the puck lies), puck, stickG, stickM, flag, setFlag, S (the rink: gx, luck, lampS, cheer), SB (scoreboard), horn, sfx, zam() }
export function slapshot(ik, k) {
  const { GS, Z0, puck, S, SB, flag, setFlag } = k, root = ik.root, M = new PlayMode(), V = new THREE.Vector3(), vA = new THREE.Vector3();
  const mk = (geo, m, r) => { const me = new THREE.Mesh(geo, m); me.visible = false; me.renderOrder = r; root.add(me); return me; };
  // the mark in the net, your aim, and the puck's streak
  const mark = mk(new THREE.RingGeometry(MARK_R * 0.8, MARK_R, 40), glow('#ffd84d', 1), 4), dot = mk(new THREE.CircleGeometry(MARK_R * 0.32, 24), glow('#ffd84d', 0.9), 4); mark.position.z = dot.position.z = GS + 0.06;
  const aimG = new THREE.Group(); aimG.visible = false; root.add(aimG); for (const [a, b, c] of [[0.1, 0.125, '#ffffff'], [0, 0.025, '#ff5f05']]) { const m = glow(c, 1); m.depthTest = false; const me = new THREE.Mesh(new THREE.RingGeometry(a, b, 32), m); me.renderOrder = 8; aimG.add(me); } aimG.position.z = GS + 0.08;
  const trail = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffffff', 0.4), 5);
  const hold = new THREE.Group(), stick = new THREE.Mesh(k.stickG, k.stickM); hold.add(stick); hold.visible = false; root.add(hold); const HAND = [0.06, 0.95, 0.34];
  const G = { M, st: 'idle', t: 0, n: 0, goals: 0, pts: 0, res: [], ax: 0, ay: 0.5, p: 0 }; let g = null, it = null, goalie = new Goalie(), s = {}, wind = 0;
  const rest = () => { puck.position.set(0, 0.03, Z0); puck.rotation.set(0, 0, 0); trail.visible = false; };
  const show = (on) => { mark.visible = dot.visible = on; aimG.visible = on; };
  const next = () => { G.st = 'aim'; G.t = 0; G.p = wind = 0; const side = G.res.filter(r => r.goal).map(r => Math.sign(r.x)); goalie = new Goalie(G.n, side.length ? side.reduce((a, b) => a + b, 0) / side.length : 0); goalie.x = S.gx; G.goalie = goalie; rest(); show(true); const m = MARKS[G.n]; mark.position.x = dot.position.x = m[0]; mark.position.y = dot.position.y = m[1]; G.tip = G.n === 0 ? say('Look to aim. Hold F to wind up, let go to shoot', 'Drag to aim. Hold Shoot to wind up, let go to shoot') : G.n === 1 || (G.res.at(-1) && !G.res.at(-1).goal) ? 'The goalie follows your aim: switch sides at the last moment' : ''; };
  const ice = root.getObjectByName('ice'), IM = ice && ice.material, I0 = IM && [IM.roughness, IM.envMapIntensity], dull = (on) => { if (IM) { IM.roughness = on ? 0.8 : I0[0]; IM.envMapIntensity = on ? 0.45 : I0[1]; } };   // (low over the ice the windows' shine hides the net)
  const start = () => { dull(true); G.n = G.goals = G.pts = 0; G.res = []; G.ax = 0; G.ay = 0.5; hold.visible = true; if (!M.on) M.open(g, it, { leave: stop, again: () => start(), act: 'Shoot' }); M.cut = true; SB.msg = `SHOTS 0/${SHOTS}`; next(); bus.emit('slap', { phase: 'start' }); };
  const stop = () => { dull(false); M.close(); G.st = 'idle'; show(false); hold.visible = false; rest(); SB.msg = 'PUBLIC SKATE'; };
  const fire = () => { shot(G.ax, G.ay, G.p, Math.random() * 2 - 1, Math.random() * 2 - 1, s); G.st = 'fly'; G.t = 0; G.power = G.p; show(false); mark.visible = dot.visible = true; M.meter(null); M.shake = 0.03 + G.p * 0.05; g.fun.sfx.thud(); g.fun.sfx.tok(); trail.visible = true;
    // (what is coming is known when it leaves the stick: a goal, or a post, goes by slowly at the end)
    const D = Object.assign(Object.create(Goalie.prototype), goalie); for (let t = 0; t < s.T; t += 1 / 60) D.react(1 / 60, t, s.x); const r = judge(s, D, luck()); G.big = r !== 'save' || Math.abs(s.x - D.x) > 0.3; };
  const luck = () => { const m = MARKS[G.n]; return S.luck ? [m[0] + clamp(s.x - m[0], -0.06, 0.06), m[1] + clamp(s.y - m[1], -0.06, 0.06)] : m; };
  const SAVED = ['Glove save!', 'Kick save!', 'Off the pads!', 'Robbed!'];
  const land = () => {
    const F = g.fun, r = judge(s, goalie, luck()), goal = r === 'goal' || r === 'mark'; G.st = 'after'; G.t = 0; G.r = r; G.res.push({ goal, x: s.x }); G.vx = G.vy = G.vz = 0; trail.visible = false; mark.visible = dot.visible = false;
    if (goal) {
      G.goals++; G.pts += POINTS[r]; SB.you++; S.lampS = 2.2; S.cheer = 3; k.horn(); if (F.sfx.crowd) F.sfx.crowd(1.6); F.ui.countdown(r === 'mark' ? 'Top marks!' : ['GOAL!', 'It\'s in!', 'GOAL!'][G.goals % 3], true); if (r === 'mark') F.ui.callout('+3', '#ffd84d'); M.world(s.x, s.y, GS + 0.3, V); F.fx.confetti(V.x, V.y, V.z, r === 'mark' ? 120 : 70); G.vz = -s.v * 0.12; M.shake = 0.05;
      if (!flag('ice.goal')) { setFlag('ice.goal'); F.award(15, 'First goal at the Big Pond'); } F.bump('goals');
    } else if (r === 'save') { SB.goalie++; F.sfx.thunk(); F.ui.callout(G.power < 0.35 ? 'Too soft!' : Math.abs(s.x - goalie.x) > 0.3 ? 'Just got a pad to it!' : SAVED[G.n % 4], '#ff9a7a'); G.vz = s.v * 0.16; G.vx = (s.x - goalie.x) * 7 + (Math.random() - 0.5) * 2; G.vy = 1.4; }
    else if (r === 'post') { F.sfx.clank(); if (g.activities.audio.bell) g.activities.audio.bell(980, 0.25); F.ui.callout('Off the post!', '#ffd28a'); M.shake = 0.08; G.vz = s.v * 0.22; G.vx = Math.sign(s.x) * 3; G.vy = 1; }
    else { F.sfx.thud(); F.ui.callout(G.power > WILD ? 'Too much power!' : r === 'over' ? 'Over the bar!' : 'Wide!', '#ff9a7a'); G.vz = -s.v * 0.4; }
    G.n++; SB.msg = `SHOTS ${G.n}/${SHOTS}  ·  GOALS ${G.goals}`;
  };
  const card = () => {
    const F = g.fun, n = G.goals, b0 = flag('ice.points') || 0, rec = G.pts > b0; if (rec) setFlag('ice.points', G.pts); if ((flag('ice.best') || 0) < n) setFlag('ice.best', n); let pts = n * 3 + (rec ? 8 : 0); if (n >= 3 && !flag('ice.hat')) { setFlag('ice.hat'); pts += 12; } if (n >= 5 && !flag('ice.perfect')) { setFlag('ice.perfect'); pts += 25; }
    G.st = 'card'; const prev = g.state; g.state = 'paused'; F.sfx.fanfare(n >= 4 ? 'gold' : n >= 2 ? 'silver' : 'bronze'); bus.emit('slap', { phase: 'end', goals: n, points: G.pts, best: rec });
    F.ui.card(`<div class="k">Ice Arena · Slap shot</div><h2>${n >= 5 ? 'Five for five!' : n >= 3 ? 'Hat trick!' : n ? 'On the board' : 'Shut out'}</h2><div class="big">${n} of ${SHOTS}</div>${rec && b0 ? '<div class="nb">New record</div>' : ''}<div class="rows"><div><span>Points</span><b>${G.pts} of ${SHOTS * 3}</b></div><div><span>Best</span><b>${Math.max(b0, G.pts)}</b></div></div><div class="k" style="opacity:.85;margin-top:8px">${n >= 5 ? 'The goalie would like a word with your skate sharpener' : 'Show them one corner, shoot at the other'}</div>${pts ? `<div class="rew">${ACORN}+${pts}</div>` : ''}`,
      [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => start() }, { label: 'Done', key: 'Esc', code: 'Escape' }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; stop(); }); if (pts) setTimeout(() => F.award(pts, 'Slap shot'), 500);
  };
  // the stick: q 0..1 up behind you, f 0..1 down through the puck and out the front
  const swing = (q, f) => {
    const ch = g.player.char; if (!ch || !ch.arms) return; ch.pose(0, 0, G.t); hold.position.set(0.1, 0, Z0 + 1.28); hold.rotation.y = Math.PI; const up = q * (1 - f), out = f > 0.55 ? (f - 0.55) / 0.45 : 0;
    stick.position.set(0, 0, 0); stick.rotation.set(0, 0, 0); const rx = -(2.1 * up + 0.9 * out), ry = -0.9 * up + 0.5 * out; stick.rotation.set(rx, ry, 0, 'YXZ'); vA.set(...HAND).applyEuler(stick.rotation); stick.position.set(HAND[0] - vA.x, HAND[1] - vA.y, HAND[2] - vA.z);
    ch.chest.rotation.set(0.38 - 0.1 * up, -0.75 * up + 0.4 * out, 0); for (const l of ch.legs) { l.hip.rotation.x = -0.35; l.knee.rotation.x = 0.55; l.hip.rotation.z = l.s * 0.18; }
    for (const a of ch.arms) { vA.set(0.2, a.s > 0 ? 1.03 : 0.78, a.s > 0 ? 0.06 : 0.4).applyEuler(stick.rotation).add(stick.position); reach(ch, a, vA.x, vA.y, vA.z); }
  };
  ik.spot('slap', 0, Z0, 'Take a slap shot', (game) => { g = game; it = g.indoors; if (k.zam()) { g.hud.toast('Zamboni on the ice', 'Let it finish its lap. It does not stop for hockey.', 2800); return; } start(); }, { r: 2.6 });
  G.update = (dt, t, game, house) => {
    if (!M.on) { if (G.st !== 'idle') stop(); S.gt = (S.gt || 0) + dt; S.gx = 0.5 * Math.sin(S.gt * 0.9) + 0.12 * Math.sin(S.gt * 2.3 + 1); return; }
    g = game; it = house; if (!M.read() || G.st === 'card') return; G.t += dt; M.stand(0.1, 0, Z0 + 1.28, 0, -1); let f = 0;
    const hud = (tip) => M.hud(`${G.pts}`, `Shot ${Math.min(SHOTS, G.n + (G.st === 'after' ? 0 : 1))} of ${SHOTS} · ${Array.from({ length: SHOTS }, (_, i) => (i < G.res.length ? (G.res[i].goal ? '<b style="color:#7dffa8">●</b>' : '<b style="color:#ff9a7a">×</b>') : '○')).join(' ')}`, tip), tall = innerHeight > innerWidth;
    if (G.st === 'aim') {
      G.ax = clamp(G.ax + M.lx * 2.4 + M.x * dt * 2.6, -1.12, 1.12); G.ay = clamp(G.ay - M.ly * 2.4 + M.y * dt * 2.2, 0.06, 1.34); if (M.tap) wind = 0.001; if (wind > 0) { wind += dt; G.p = clamp(wind / WIND, 0, 1); M.meter(G.p > WILD ? 'Wild!' : 'Power', G.p, WILD); }
      const sh = wind > WIND + 0.4 ? Math.min(0.05, (wind - WIND - 0.4) * 0.04) : 0; aimG.position.x = G.ax + Math.sin(t * 17) * sh; aimG.position.y = G.ay + Math.sin(t * 13) * sh; aimG.scale.setScalar(1.25 - 0.35 * G.p); mark.scale.setScalar(1 + Math.sin(t * 5) * 0.07); goalie.watch(dt, G.ax); S.gx = goalie.x; hud(G.tip); swing(Math.min(1, G.p * 1.15), 0);
      if (M.up && wind > 0) { if (G.p < 0.08) { wind = G.p = 0; M.meter(null); } else { G.ax = aimG.position.x; G.ay = aimG.position.y; G.fl = 0; fire(); } }
    } else if (G.st === 'fly') {
      G.fl = (G.fl || 0) + (G.fl > s.T * 0.55 && G.big ? dt * 0.3 : dt); f = Math.min(1, G.t / 0.18); swing(1, f); const u = Math.min(1, G.fl / s.T); goalie.react(G.fl > s.T * 0.55 && G.big ? dt * 0.3 : dt, G.fl, s.x); S.gx = goalie.x; puck.position.set(s.x * u, 0.03 + (s.y - 0.03) * u + Math.sin(u * Math.PI) * 0.06, Z0 + (GS - Z0) * u); puck.rotation.y += dt * 30; puck.rotation.x = 0.25 * u;
      const L = Math.min(1.6, u * NET.far); trail.scale.set(0.09, 1, L); trail.position.set(puck.position.x * (1 - L / 2 / Math.max(0.5, u * NET.far)), puck.position.y, puck.position.z + L / 2); trail.rotation.y = Math.atan2(s.x, NET.far); hud(''); if (u >= 1) land();
    } else if (G.st === 'after') {
      swing(1, 1); S.gx = goalie.x; const P = puck.position; G.vy -= 9.8 * dt; P.x += G.vx * dt; P.z += G.vz * dt; P.y = Math.max(0.03, P.y + (G.vy || 0) * dt); if (G.r === 'goal' || G.r === 'mark') { if (P.z < GS - 0.75) { P.z = GS - 0.75; G.vz = 0; } } else if (P.z < GS - 3.1) { P.z = GS - 3.1; G.vz = 0; } G.vx *= Math.exp(-dt * 1.5); hud('');
      if (G.t > (G.r === 'goal' || G.r === 'mark' ? 1.7 : 1.15)) { if (G.n >= SHOTS) card(); else next(); return; }
    }
    // over the shoulder with the net big enough to aim at; after the puck when it flies
    const near = G.st === 'fly' || G.st === 'after'; if (near && G.big !== false) M.shot(0.75, 1.05, GS + 4.6, S.gx * 0.2 + (s.x || 0) * 0.35, 0.86, GS, tall ? 32 : 38, 9, dt); else M.shot(tall ? 0.7 : 0.95, 1.95, Z0 + 4.5, tall ? 0 : 0.05, 0.72, GS, tall ? 11 : 20, 7, dt);
  };
  // the goalie's arms and legs for the shot on its way (called after their usual stance)
  G.pose = (ch) => { if (!M.on || (G.st !== 'fly' && G.st !== 'after')) return; const go = clamp((G.st === 'after' ? 1 : (G.fl - goalie.k[1]) / 0.16), 0, 1); if (go <= 0) return; const side = Math.sign(s.x - goalie.x) || 1, hi = s.y > 0.6;   // (they face you: their left hand is on your right)
    for (const a of ch.arms) if (a.s === side) { a.sh.rotation.x = -0.4 - (hi ? 1.2 : 0.2) * go; a.sh.rotation.z = a.s * (0.75 + (hi ? 0.9 : 0.5) * go); a.el.rotation.x = -0.2; } if (!hi) for (const l of ch.legs) if (l.s === side) l.hip.rotation.z = l.s * 0.75 * go; ch.chest.rotation.z = -side * 0.22 * go; };
  return Object.assign(G, { start, stop });
}
