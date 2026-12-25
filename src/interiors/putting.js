// The Dean's putting strip, putted for real (rules: room-rules.js). Look to aim along the dots, hold F for power, let go at the mark.
// Three balls, each from further back; the last two bend. Record: interiors.flags bif.putt (balls in, of three).
import * as THREE from 'three';
import { PlayMode } from './playmode.js';
import { reach } from '../player.js';
import { say } from '../input.js';
import { PUTT, HOLES, puttQ, putt, stepPutt, puttPath } from './room-rules.js';

const DOTS = 14, H = 1 / 240, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SAID = [['A learning opportunity', '"A learning opportunity," says the Dean, kindly.'], ['One for the report', '"One in three beats most quarters," says the Dean.'], ['A sound strategy', '"Two of three. I would fund that," says the Dean.'], ['That is called execution', '"Three for three," says the Dean, and writes it down.']];
// k: { id, x, z (the cup), y (the floor), wall (x you can stand back to), F, setF, first(key, points, why), sunk(n) }
export function putting(ik, k) {
  const { x: CX, z: CZ, y: Y, F, setF } = k, M = new PlayMode(), root = ik.root, std = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), X = (x) => CX + x, Z = (z) => CZ + z, TOP = Y + 0.036;
  ik.box('matte', X(PUTT.x0) - 0.06, Y + 0.02, Z(-PUTT.half) - 0.06, X(PUTT.x1) + 0.06, TOP, Z(PUTT.half) + 0.06, { color: '#3f8a45' });
  for (const s of [-1, 1]) ik.box('metal', X(PUTT.x0) - 0.09, Y, Z(s * (PUTT.half + 0.045)) - 0.015, X(PUTT.x1) + 0.09, TOP + 0.022, Z(s * (PUTT.half + 0.045)) + 0.015, { color: '#c9a94a' });
  for (const x of [X(PUTT.x0) - 0.075, X(PUTT.x1) + 0.075]) ik.box('metal', x - 0.015, Y, Z(-PUTT.half - 0.045), x + 0.015, TOP + 0.022, Z(PUTT.half + 0.045), { color: '#c9a94a' });
  ik.cyl('matte', CX, TOP, CZ, 0.075, 0.075, 0.002, { color: '#0c0d0f', seg: 24 }); ik.geo('paint', new THREE.TorusGeometry(0.077, 0.005, 4, 28), CX, TOP + 0.002, CZ, { rx: Math.PI / 2, color: '#f4f1ea' });
  ik.tube('steel', [CX, Y, CZ], [CX, Y + 0.95, CZ], 0.007, 6); ik.boxC('plastic', CX + 0.14, Y + 0.76, CZ, 0.26, 0.17, 0.008, { color: '#ff5f05' });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), std('#ffffff', 0.3)); ball.castShadow = true; root.add(ball);
  const club = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.9, 8).translate(0, -0.45, 0), std('#c9ced4', 0.25, 0.9)), blade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.035, 0.12), std('#13294b', 0.35, 0.5)), grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.24, 8), std('#ff5f05', 0.8));
  shaft.rotation.x = -0.3; blade.position.set(0, -0.86, 0.275); grip.position.set(0, -0.03, 0.01); grip.rotation.x = -0.3; club.add(shaft, blade, grip); club.visible = false; root.add(club);
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.02, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }), DOTS); dots.frustumCulled = false; dots.visible = false; dots.renderOrder = 3; root.add(dots);
  const pts = new Float32Array(DOTS * 2), o = new THREE.Object3D(), at = new THREE.Vector3(), b = { live: false }, G = { st: 'idle', t: 0, i: 0, a: 0, q: 0, p: 0, hold: false, sunk: 0, tip: '' }; let g = null, it = null, acc = 0, hum = 0;
  const rest = () => { ball.position.set(X(-HOLES[0].d), TOP + 0.03, Z(HOLES[0].z)); ball.visible = true; };
  const stop = () => { G.st = 'idle'; M.close(); club.visible = dots.visible = false; rest(); };
  const next = () => { const h = HOLES[G.i]; G.st = 'aim'; G.t = 0; G.q = G.p = 0; G.hold = false; G.a = Math.atan2(-h.z, h.d) * 0.5; ball.visible = true; ball.position.set(X(-h.d), TOP + 0.03, Z(h.z)); G.tip = G.i === 0 ? say('Aim the dots at the cup, hold F, let go at the mark', 'Drag the dots to the cup, hold Putt, let go at the mark') : G.i === 1 ? 'Further back, and the strip leans. The dots show the bend.' : 'The long one. It leans the other way.'; };
  const start = () => { G.i = G.sunk = 0; if (!M.on) M.open(g, it, { leave: stop, again: start, act: 'Putt' }); club.visible = true; next(); };
  const finish = () => {
    const best = F('bif.putt') || 0, n = G.sunk, rec = n > best; if (rec) setF('bif.putt', n); G.st = 'card'; M.hud(`${n} of 3`, 'All three balls putted', ''); const [title, line] = SAID[n];
    g.fun.sfx.fanfare(n === 3 ? 'gold' : n === 2 ? 'silver' : n ? 'bronze' : 'none'); if (k.sunk) k.sunk(n); const pts = n + (n === 3 && !F('bif.putt3') ? 10 : 0); if (n === 3) setF('bif.putt3', true);
    M.card({ place: "The Dean's putting strip", title, big: `${n} of 3`, of: line, rec: rec && best > 0, rows: [['Best', `${Math.max(best, n)} of 3`]], pts, why: "Putting for the Dean" }, start);
  };
  // the putter: th < 0 back, > 0 through
  const swing = (th, x, z, t) => {
    M.stand(x - 0.03, Y + 0.02, z - 0.56, 0, 1); club.position.set(x - 0.045, Y + 0.93, z - 0.28); club.rotation.z = th; const P = g.player, ch = P.char; if (!ch || !ch.arms) return; P.obj.updateMatrixWorld(true);
    ch.pose(0, 0, t); ch.chest.rotation.set(0.42, 0.1 * th, 0); ch.head.rotation.x = 0.25; for (const l of ch.legs || []) { l.hip.rotation.x = -0.16; l.knee.rotation.x = 0.3; l.hip.rotation.z = l.s * 0.1; } for (const m of ch.arms) reach(ch, m, m.s * 0.035 + 0.1 * th, 0.93 - (m.s > 0 ? 0 : 0.08), 0.27);
  };
  ik.spot(k.id, X(-HOLES[0].d - 0.6), CZ - 0.2, 'Putt on the strategy strip', (game) => { g = game; it = g.indoors; start(); }, { r: 1.7, y: Y });
  ik.onUpdate((dt, t, game, house) => {
    if (!M.on) { if (G.st !== 'idle') stop(); return; } g = game; it = house; if (!M.read() || G.st === 'card') return; dt = Math.min(dt, 0.05); G.t += dt; const h = HOLES[G.i], bx = X(-h.d), bz = Z(h.z), back = Math.min(3, bx - k.wall - 0.3), tall = innerHeight > innerWidth;
    const hud = (tip) => M.hud(`${G.sunk} in`, `Ball ${G.i + 1} of 3`, tip), view = (kk) => M.shot(bx - back, Y + 1.5, bz + 0.34, bx + back * 0.68, Y + 0.1, bz * 0.5 + Z(0.05) * 0.5, tall ? 44 : 48, kk, dt);   // (you, the ball above the hint, and the cup, wherever the ball lies)
    if (G.st === 'aim') {
      if (!G.hold || M.lx) G.a += M.lx * 0.2; G.a = clamp(G.a + M.x * dt * 0.14, -0.4, 0.4); if (M.tap) { G.hold = true; G.p = 0; }
      if (G.hold) { G.p += dt / PUTT.fill; G.q = G.p % 2 < 1 ? G.p % 2 : 2 - G.p % 2; M.meter('Let go at the mark', G.q, puttQ(h.d)); } else M.meter(null);
      const n = puttPath(h, G.a, G.hold ? G.q : puttQ(h.d), 0.62, DOTS, pts); dots.count = Math.max(0, n - 1); for (let i = 1; i < n; i++) { o.position.set(X(pts[i * 2]), TOP + 0.004, Z(pts[i * 2 + 1])); o.scale.setScalar(1.15 - 0.6 * i / DOTS); o.updateMatrix(); dots.setMatrixAt(i - 1, o.matrix); } dots.instanceMatrix.needsUpdate = true; dots.visible = true;
      swing(-0.5 * G.q * (G.hold ? 1 : 0), bx, bz, t); hud(G.tip); view(6);
      if (M.up && G.hold) { if (G.q < 0.03) { G.hold = false; G.q = 0; } else { G.st = 'hit'; G.t = 0; dots.visible = false; M.meter(null); } }
    } else if (G.st === 'hit') {   // through the ball
      swing(-0.5 * G.q * (1 - G.t / 0.13), bx, bz, t); hud(''); view(6); if (G.t >= 0.13) { putt(h, G.a, G.q, b); G.st = 'roll'; G.t = acc = 0; g.fun.sfx.tok(); }
    } else if (G.st === 'roll') {
      swing(Math.min(0.55, G.t * 3.4), bx, bz, t); hud(''); acc += dt; while (acc >= H && b.live) { acc -= H; const e = stepPutt(b, H); if (e === 'lip') { g.fun.sfx.clank(); M.shake = 0.02; } else if (e === 'edge') g.fun.sfx.tok(); }
      const v = Math.hypot(b.vx, b.vz); ball.position.set(X(b.x), TOP + 0.03, Z(b.z)); ball.rotation.z -= v * dt / 0.03; if (v > 0.3 && t - hum > 0.12) { hum = t; g.fun.sfx.tone(90 + v * 22, 0, 0.13, 'sine', 0.02); }
      M.shot(Math.min(X(b.x) - 1.35, CX - 1.5), Y + 0.72, Z(b.z * 0.5) + 0.3, CX - 0.1, Y + 0.06, CZ, 38, 3.5, dt);
      if (!b.live) {
        G.st = 'after'; G.t = 0; const u = g.fun.ui; if (b.in) { G.sunk++; ball.visible = false; g.fun.sfx.thunk(); g.fun.sfx.coin(); M.world(CX, Y + 0.3, CZ, at); if (G.sunk === 3) { u.countdown('Three for three!', true); g.fun.sfx.crowd && g.fun.sfx.crowd(2); g.fun.fx.confetti(at.x, at.y + 0.6, at.z, 90); } else { u.callout('In the cup!', '#7dffa8'); g.fun.fx.confetti(at.x, at.y, at.z, 36); } }
        else u.callout(b.lip ? 'Lipped out! A touch too hard' : b.near < 0.2 ? 'So close!' : b.x < -0.25 ? 'A little short' : 'Just past it', '#ffcf5a');
      }
    } else if (G.st === 'after') { swing(0.35 * Math.max(0, 1 - G.t), bx, bz, t); hud(''); M.shot(CX - 1.5, Y + 0.72, CZ + 0.3, CX - 0.1, Y + 0.06, CZ, 38, 4, dt); if (G.t > (b.in ? 1.6 : 1.4)) { G.i++; if (G.i >= 3) finish(); else { M.cut = true; next(); } } }
  });
  rest(); G.start = start; G.stop = stop; G.M = M; G.b = b; return G;
}
