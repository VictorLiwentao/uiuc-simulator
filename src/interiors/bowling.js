// Lane 13 at the Union's Rec Room, bowled for real (rules and physics: bowl-rules.js). Look to aim, step left or right, hold F for
// power and bend it with A / D, let go. Three frames, or all ten. Records: interiors.flags union:bowl3 and union:bowl10.
import * as THREE from 'three';
import { PlayMode } from './playmode.js';
import { ACORN } from '../fun/ui.js';
import { reach } from '../player.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { LANE, DT, pins as rackOf, rack, down, roll, stepBall, stepPins, still, path, sheet, marks } from './bowl-rules.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), DOTS = 16, SEEN = 11.5, CLIMB = 1.5;
const COLORS = ['#ff5f05', '#2c5bd1', '#1f7a3a', '#b2242a'];
// k: { dyn(mesh, x, y, z), lx, FZ, PZ, YB, rest: [x, y, z], pinGeo, screen, F, setF, DX, near }
export function bowling(ik, k) {
  const { lx, FZ, YB, DX, F, setF } = k, M = new PlayMode(), P = rackOf(), std = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const pinM = std('#f6f3ec', 0.32), stripe = std('#c8202a', 0.4), band = new THREE.CylinderGeometry(0.0335, 0.0365, 0.03, 12, 1, true).translate(0, 0.265, 0);
  const X = (u) => lx + u, Z = (s) => FZ - s, q0 = new THREE.Quaternion(), ax = new THREE.Vector3(), mat = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = (geo, m, n) => { const me = k.dyn(new THREE.InstancedMesh(geo, m, n), 0, 0, 0); me.frustumCulled = false; me.castShadow = true; return me; };
  const pinI = inst(k.pinGeo, pinM, 10), bandI = inst(band, stripe, 10); bandI.castShadow = false;
  // the pins of the other lanes: the same ones, standing (two draws for all of them)
  if (k.restPins && k.restPins.length) { const n = k.restPins.length / 2; for (const [geo, m] of [[k.farPin, pinM], [band, stripe]]) { const me = k.dyn(new THREE.InstancedMesh(geo, m, n), 0, 0, 0); for (let i = 0; i < n; i++) me.setMatrixAt(i, mat.makeTranslation(k.restPins[i * 2], YB + 0.03, k.restPins[i * 2 + 1])); me.computeBoundingSphere(); } }
  const ballM = std(COLORS[0], 0.16), ball = k.dyn(new THREE.Mesh(new THREE.SphereGeometry(0.108, 24, 16), ballM), ...k.rest); ball.castShadow = true;
  // (finger holes, so you see it turn)
  const hole = new THREE.CircleGeometry(0.013, 10), dark = new THREE.MeshBasicMaterial({ color: '#0b0b0d' }); for (const [a, b] of [[-0.18, 0.1], [0.18, 0.1], [0, -0.26]]) { const h = new THREE.Mesh(hole, dark), d = new THREE.Vector3(Math.sin(a), Math.sin(b), 1).normalize(); h.position.copy(d).multiplyScalar(0.1085); h.lookAt(d.multiplyScalar(2)); ball.add(h); }
  const chev = new THREE.Shape([[-0.075, 0], [0, 0.13], [0.075, 0], [0.075, -0.05], [0, 0.07], [-0.075, -0.05]].map(p => new THREE.Vector2(...p)));
  const dots = k.dyn(new THREE.InstancedMesh(new THREE.ShapeGeometry(chev).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }), DOTS), 0, 0, 0); dots.frustumCulled = false; dots.visible = false; dots.renderOrder = 3; dots.setColorAt(0, new THREE.Color(1, 1, 1));
  const sweep = k.dyn(new THREE.Mesh(new THREE.BoxGeometry(LANE.half * 2 + 0.4, 0.16, 0.05), std('#ff5f05', 0.5)), lx, YB + 0.12, Z(LANE.head - 0.5)); sweep.visible = false;
  const pts = new Float32Array(DOTS * 2), o = new THREE.Object3D(), col = new THREE.Color(), b0 = {}, b = { live: false, u: 0, s: 0 };
  const G = { st: 'idle', t: 0, u: 0.12, a: 0, q: 0, c: 0, N: 3, rolls: [], P, b, M, rnd: 0, slow: 1, pin: 0 }; let g = null, it = null, acc = 0, spin = 0, first = 0, charge = 0;
  const pose = () => {
    for (let i = 0; i < 10; i++) {
      const p = P[i], lift = p.gone && !G.lift ? -9 : p.gone ? -9 : G.lift && !p.fall ? G.lift : 0; const wob = p.wob > 0 ? Math.sin(G.t * 26) * p.wob * 0.5 : 0;
      ax.set(-p.ds, 0, -p.du); q0.setFromAxisAngle(ax.normalize(), p.tilt * Math.PI / 2 + wob); at.set(X(p.u) , YB + 0.03 + lift + 0.05 * p.tilt, Z(p.s)); mat.compose(at, q0, one); pinI.setMatrixAt(i, mat); bandI.setMatrixAt(i, mat);
    }
    pinI.instanceMatrix.needsUpdate = bandI.instanceMatrix.needsUpdate = true;
  };
  // the screen over the lane: the score sheet
  const board = () => {
    const c = k.screen.g, W = k.screen.W, H = k.screen.H, S = sheet(G.rolls, G.N), n = G.N, w = (W - 24) / n; c.fillStyle = '#0b1f4a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff5f05'; c.fillRect(0, 0, W, 46); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '800 28px system-ui, sans-serif'; c.fillText(G.st === 'idle' ? 'LANE 13 · OPEN' : `LANE 13 · ${n === 3 ? 'THREE FRAMES' : 'TEN FRAMES'}`, 14, 25);
    for (let i = 0; i < n; i++) { const x = 12 + i * w, f = S.frames[i]; c.fillStyle = i === S.frame && !S.done && G.st !== 'idle' ? '#2a55b8' : '#18397c'; c.fillRect(x + 2, 58, w - 4, 108); c.fillStyle = '#9fb6e8'; c.font = '700 16px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(String(i + 1), x + 8, 70); if (f) { c.textAlign = 'center'; c.fillStyle = '#f1d16a'; c.font = `800 ${n === 3 ? 38 : 21}px system-ui, sans-serif`; c.fillText(marks(f.balls).join(' '), x + w / 2, 98); c.fillStyle = '#fff'; c.font = `800 ${n === 3 ? 34 : 22}px system-ui, sans-serif`; if (f.sum !== null) c.fillText(String(f.sum), x + w / 2, 142); } }
    c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '800 46px system-ui, sans-serif'; c.fillText(String(S.total), 14, 212); c.textAlign = 'right'; c.fillStyle = '#9fb6e8'; c.font = '700 26px system-ui, sans-serif'; c.fillText(`BEST ${F('union:bowl' + n) || 0}`, W - 14, 212); k.screen.tex.needsUpdate = true;
  };
  // over the bowling arm: you on the left, the lane and the pins clear of you
  const view = () => { const tall = innerHeight > innerWidth; return [X(G.u * 0.7) + (tall ? 0.5 : 0.72), YB + (tall ? 2.25 : 1.95), FZ + (tall ? 4.1 : 2.9), X(G.u * 0.35 + G.a * 6) + 0.02, YB + 0.12, Z(9), tall ? 32 : 36]; };   // (a phone held upright: further back, or you and the ball are off its side)
  const sfx = () => g.fun.sfx;
  const ready = () => { G.st = 'aim'; G.t = 0; G.q = G.c = 0; G.a = clamp(G.a, -0.05, 0.05); ballM.color.set(COLORS[G.rnd % COLORS.length]); G.tip = G.rolls.length ? '' : say('Look to aim, A / D to step across, hold F for power', 'Drag to aim, the stick steps across, hold Bowl for power'); };
  const start = (N = G.N) => { G.N = N; G.rolls = []; G.said = false; rack(P, true); G.lift = 0; pose(); G.rnd++; G.u = 0.12; G.a = 0; if (!M.on) M.open(g, it, { off: DX, leave: stop, again: () => start(), act: 'Bowl' }); ready(); board(); bus.emit('bowl', { phase: 'start' }); };
  const stop = () => { M.close(); G.st = 'idle'; G.lift = 0; b.live = false; dots.visible = sweep.visible = false; rack(P, true); pose(); ball.position.set(k.rest[0] + DX, k.rest[1], k.rest[2]); if (roll0) { roll0(); roll0 = null; } board(); };
  let roll0 = null;
  const throwIt = () => { roll(G.u, G.a, G.q, G.c, b); G.st = 'roll'; G.t = 0; acc = 0; G.slow = 1; first = down(P); G.crash = false; dots.visible = false; M.meter(null); sfx().thud(); charge = 0;
    // (how it will end is known when it leaves the hand: the camera and the slow motion use it)
    const Q = P.map(p => ({ ...p })), z = { ...b }; let t = 0; while ((z.live || !still(Q)) && t < 7) { if (z.live) stepBall(z, DT); stepPins(z, Q, DT); t += DT; } G.fate = down(Q) - first; G.big = down(Q) === 10; };
  const scored = () => {
    const n = down(P) - first, S0 = sheet(G.rolls, G.N), fresh = S0.up === 10; G.rolls.push(n); const S = sheet(G.rolls, G.N), all = down(P) === 10; board(); G.st = 'after'; G.t = 0; G.done = S.done; G.wipe = all || S.ball === 0 || S.up === 10; G.hold = 1.1;
    let run = 0; for (let i = G.rolls.length - 1; i >= 0 && G.rolls[i] === 10; i--) run++;
    if (all && fresh) { G.hold = 2; const name = run === 2 ? 'Double!' : run >= 3 ? `${run} in a row!` : 'STRIKE!'; g.fun.ui.countdown(name, true); sfx().fanfare('gold'); if (sfx().crowd) sfx().crowd(1.6 + run * 0.4); M.world(lx, YB + 1.2, Z(LANE.head - 1), at); g.fun.fx.confetti(at.x, at.y, at.z, 90 + run * 30); g.fun.award(5, 'Strike', { quiet: true, noFx: true }); g.fun.bump('strikes'); if (!F('union:strike')) { setF('union:strike'); g.fun.award(10, 'First strike at the Rec Room'); } }
    else if (all) { G.hold = 1.6; g.fun.ui.countdown('Spare!', true); sfx().fanfare('silver'); }
    else if (!n) g.fun.ui.callout(b.gut ? 'Gutter ball' : 'Missed', '#ff9a7a'); else g.fun.ui.callout(S.ball || 10 - down(P) === 0 ? `${n} down, ${10 - down(P)} to go` : 10 - down(P) === 1 ? 'One pin left standing!' : `${n} down`, n >= 7 ? '#7dffa8' : '#f4ead8');
  };
  const finish = () => {
    const S = sheet(G.rolls, G.N), key = 'union:bowl' + G.N, best = F(key) || 0, t = S.total, rec = t > best, top = G.N === 3 ? 90 : 300, one = !F('union:bowled'); if (rec) setF(key, t); if (one) setF('union:bowled'); G.st = 'card';
    const good = t >= top * 0.5, pts = (one ? 10 : 0) + (rec ? 10 : 0) + Math.round(t / top * 30) + (good && !F('union:bowl70') ? 10 : 0); if (good && !F('union:bowl70')) setF('union:bowl70'); const strikes = S.frames.reduce((n, f) => n + marks(f.balls).filter(m => m === 'X').length, 0), sp = S.frames.reduce((n, f) => n + marks(f.balls).filter(m => m === '/').length, 0);
    sfx().fanfare(t >= top * 0.6 ? 'gold' : t >= top * 0.3 ? 'silver' : 'bronze'); bus.emit('bowl', { phase: 'end', total: t, best: rec }); const prev = g.state; g.state = 'paused'; const back = () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; };
    g.fun.ui.card(`<div class="k">Rec Room · Lane 13</div><h2>${t >= top ? 'A perfect game!' : good ? 'Sharp bowling' : t >= top * 0.25 ? 'A solid game' : 'The gutters were hungry'}</h2><div class="big">${t}</div><div class="k" style="opacity:.8">of ${top}</div>${rec && best ? '<div class="nb">New record</div>' : ''}<div class="rows"><div><span>Strikes</span><b>${strikes}</b></div><div><span>Spares</span><b>${sp}</b></div><div><span>Best</span><b>${Math.max(best, t)}</b></div></div><div class="rew">${ACORN}+${pts}</div>`,
      [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => start(G.N) }, { label: G.N === 3 ? 'All ten frames' : 'Three frames', fn: () => start(G.N === 3 ? 10 : 3) }, { label: 'Done', key: 'Esc', code: 'Escape' }], () => { back(); stop(); });
    setTimeout(() => g.fun.award(pts, 'Rec Room bowling'), 500);
  };
  // the arm: k 0..1 back, f 0..1 through and up
  const arm = (a, f) => { const c = g.player.char, m = c && c.arms && (c.arms.find(x => x.s < 0) || c.arms[0]); if (!m) return; const s = a * (1 - f), z = -0.62 * s + 0.62 * f + 0.12 * (1 - s) * (1 - f), y = 0.62 + 0.32 * s + 0.75 * f * f; c.body && (c.body.rotation.x = 0.12 + 0.2 * a); reach(c, m, -0.26, y, z); if (f > 0) return; m.el.updateWorldMatrix(true, false); at.set(0, -m.fore - 0.12, 0).applyMatrix4(m.el.matrixWorld); it.root.worldToLocal(at); ball.position.copy(at); };

  ik.spot('union-bowl', lx, FZ + 1.5, 'Bowl on lane 13', (game) => { g = game; it = g.indoors; start(3); }, { y: YB, r: 1.7 });
  ik.onUpdate((dt, t, game, house) => {
    if (!M.on) { if (G.st !== 'idle') stop(); return; } g = game; it = house; if (!M.read() || G.st === 'card') return; dt = Math.min(dt, 0.05); G.t += dt;
    const S = sheet(G.rolls, G.N), hud = (tip) => M.hud(String(S.total), S.done ? 'Final score' : `Frame ${S.frame + 1} of ${G.N} · Ball ${S.ball + 1} · ${S.up === 10 ? 'ten pins' : `${S.up} left`}`, tip);
    if (G.st === 'aim') {
      M.stand(lx + G.u - 0.24, YB + 0.03, FZ + 0.55, 0, -1); const c0 = charge > 0;
      G.a = clamp(G.a + M.lx * 0.22, -0.07, 0.07); if (!c0) { G.u = clamp(G.u + M.x * dt * 0.5, -0.42, 0.42); }
      if (M.tap) { charge = 0.001; G.q = 0; G.c = 0; }
      if (charge > 0) { charge += dt; if (M.y) { G.man = true; G.q += M.y * dt * 0.6; } else if (!G.man) G.q += dt / CLIMB; G.q = clamp(G.q, 0.02, 1); G.c = clamp(G.c + M.x * dt * 1.5, -1, 1); M.meter(`${Math.round((5.2 + 4.4 * G.q) * 2.237)} mph${Math.abs(G.c) > 0.08 ? ` · curves ${G.c > 0 ? 'right' : 'left'}` : ''}`, G.q); } else { G.man = false; M.meter(null); }
      const sh = clamp((charge - 2.6) / 2, 0, 1) * 0.006, a = G.a; G.a += Math.sin(G.t * 9) * sh; roll(G.u, G.a, charge > 0 ? G.q : 0.5, G.c, b0); const n = path(b0, DOTS, SEEN, pts), slide = (G.t * 0.9) % 1; dots.count = 0;
      for (let i = 0; i + 1 < n; i++) { const u = pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * slide, s = pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * slide, f = (i + slide) / DOTS; o.position.set(X(u), YB + 0.036, Z(s)); o.rotation.y = -Math.atan2(pts[i * 2 + 2] - pts[i * 2], pts[i * 2 + 3] - pts[i * 2 + 1]); o.scale.setScalar((1 + f * 1.6) * Math.min(1, (1 - f) * 3)); o.updateMatrix(); dots.setMatrixAt(dots.count, o.matrix); dots.setColorAt(dots.count++, col.setRGB(0.95, 0.2 + 0.08 * f, 0.01)); }
      dots.visible = true; dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true; hud(charge > 0 ? say('A / D curves it. Let go to bowl', 'The stick curves it. Let go to bowl') : G.tip); arm(Math.min(1, charge * 1.6), 0); 
      M.shot(...view(), 7, dt);
      if (M.up && charge > 0) { if (G.q < 0.05) charge = 0; else throwIt(); } else G.a = a;
    } else if (G.st === 'roll') {
      const close = b.live && !b.gut && b.s > LANE.head - 0.75 && b.s < LANE.head + 0.5 && G.fate >= 6; G.slow += ((close ? 0.28 : 1) - G.slow) * Math.min(1, dt * (close ? 30 : 5)); acc += dt * G.slow; let loud = 0, gut = false;
      while (acc >= DT) { acc -= DT; if (b.live) gut = stepBall(b, DT) === 'gutter' || gut; loud = Math.max(loud, stepPins(b, P, DT)); }
      if (gut) { sfx().thunk(); M.shake = 0.03; } if (loud > 1.5 && !G.crash) { G.crash = true; M.shake = 0.05 + G.fate * 0.008; const A = g.activities.audio; if (A.crunch) A.crunch(); sfx().clank(); } if (loud > 0.8 && G.t - G.pin > 0.05) { G.pin = G.t; sfx().tone(700 + Math.random() * 500, 0, 0.07, 'triangle', Math.min(0.14, loud * 0.03)); sfx().tok(); }
      if (b.live) { spin += b.vs * dt * G.slow / 0.108; ball.visible = true; ball.position.set(X(b.u) + DX, YB + (b.gut ? 0.09 : 0.14), Z(b.s)); ball.rotation.set(-spin, 0, -G.c * spin * 0.35); if (!b.gut && G.t - (G.hum || 0) > 0.11) { G.hum = G.t; sfx().tone(52 + b.vs * 3, 0, 0.14, 'sine', 0.09); } } else ball.visible = false;
      pose(); arm(1, Math.min(1, G.t / 0.3)); hud(''); const s = Math.min(b.s, LANE.head - 3.4);
      if (b.s < LANE.head - 5.5 || !b.live && b.gut) M.shot(X(b.u * 0.5), YB + 1.0, Z(s) + 2.5, X(b.u * 0.5), YB + 0.25, Z(s + 4.5), 48, 5, dt); else M.shot(X(0.42), YB + 1.05, Z(LANE.head - 2.5), X(0), YB + 0.12, Z(LANE.head + 0.35), 42, 6, dt);
      if ((!b.live && still(P) && G.t > 1) || G.t > 9) scored();
    } else if (G.st === 'after') {
      hud(''); pose(); ball.visible = false; M.shot(X(0.42), YB + 1.05, Z(LANE.head - 2.5), X(0), YB + 0.12, Z(LANE.head + 0.35), 42, 6, dt);
      if (G.t > G.hold) { if (G.done) { finish(); return; } G.st = 'sweep'; G.t = 0; sfx().whoosh(); }
    } else if (G.st === 'sweep') {   // the bar comes down and clears the deck, the standing pins go up and come back
      const u = G.t / 1.5; hud(''); sweep.visible = u > 0.05 && u < 0.85; const f = clamp((u - 0.15) / 0.4, 0, 1); G.lift = 0; for (const p of P) if (!p.gone) { if (p.fall && Z(p.s) > Z(LANE.head - 0.5 + f * 1.7)) p.gone = true; else if (!p.fall) { G.lift = Math.sin(clamp(u, 0, 1) * Math.PI) * 0.9; p.u += (p.hu - p.u) * f; p.s += (p.hs - p.s) * f; } } sweep.position.z = Z(LANE.head - 0.5 + f * 1.7); pose();
      const m = Math.min(1, u * 1.3); if (m > 0.35) M.shot(...view(), 5, dt); else M.shot(X(0.42), YB + 1.05, Z(LANE.head - 2.5), X(0), YB + 0.12, Z(LANE.head + 0.35), 42, 6, dt);
      if (u >= 1) { G.lift = 0; rack(P, G.wipe); pose(); sweep.visible = false; ball.visible = true; ready(); }
    }
  });
  pose(); board(); ik0fun(G, start); return G;
  function ik0fun(x, s) { x.start = s; x.stop = stop; }
}
