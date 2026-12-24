// Bram, who gives campus tours walking backwards, with four visitors and complete confidence. About half of what he says is true, and he
// has lost track of which half. You walk along for three stops and pick the fact he should keep (they are checked: folk2-rules.js
// STOPS, with where each comes from). A wrong pick costs nothing but dignity, his. What he walks into at the end is a lamp post.
import * as THREE from 'three';
import { look } from '../fun/npc.js';
import { Folk, Sewn, lathe, tube, painted, paintedMat, extras, steer, mutter, trouble, quitBtn, sound, clamp, sm, UI_FONT } from './folk2-npc.js';
import { STOPS, WALK, scoreLine } from './folk2-rules.js';

const HOME = { x: WALK.from[0], z: WALK.from[1], yaw: Math.PI / 2 }, ORANGE = '#ff5f05', NAVY = '#13294b', CREAM = '#f4ead8';
// where his visitors stand and walk: ahead of him (which is behind him, the way he goes), to the side; standing, walking
const PARTY = [[2.0, -1.0, 2.1, -0.5], [2.3, 0.85, 2.4, 0.5], [3.1, -0.15, 3.4, -0.45], [3.4, 1.35, 3.8, 0.45]];
const CHAT = [['I have not looked where I am going since August.', 'Is any of this true?', 'On your left: grass. Original grass.', 'He says it so nicely.'],
  ['That squirrel is faculty.', 'I wrote down "dragon".', 'Quicker! History is gaining on us.', 'Does he ever turn round?']];

// ---------------------------------------------------------------- how he looks: straw boater, badge, and a flag you can see from the other end of the Quad
function dress(ch, T, me) {
  const hat = me.hat = new THREE.Group(); ch.head.add(hat); const s = new Sewn(), straw = '#e6c987';
  s.add('cloth', straw, lathe([[0.096, 0], [0.172, 0.002], [0.176, 0.006], [0.172, 0.011], [0.1, 0.012], [0.098, 0.085], [0.09, 0.093], [0, 0.095]], 40)); s.add('cloth', ORANGE, lathe([[0.1005, 0.013], [0.1, 0.05]], 40)); s.add('cloth', NAVY, lathe([[0.1012, 0.025], [0.1008, 0.038]], 40));
  for (const r of [0.115, 0.135, 0.155]) s.add('cloth', '#c9a865', new THREE.TorusGeometry(r, 0.0016, 4, 40).rotateX(Math.PI / 2), 0, 0.012, 0);
  s.into(hat); hat.position.set(0, 0.158, 0.012); hat.rotation.x = -0.1; hat.scale.set(1, 1, 1.12); me.hatAt = hat.position.clone();
  // the badge on its ribbon
  const b = new Sewn(); for (const x of [-1, 1]) b.add('cloth', ORANGE, tube([[x * 0.075, 0.34, 0.03], [x * 0.085, 0.26, 0.115], [x * 0.05, 0.12, 0.166], [0, 0.0, 0.187]], 0.007, 16, 6)); b.into(ch.chest);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.17), me.cardMat || (me.cardMat = paintedMat(painted(216, 272, (c, w, h) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.fillStyle = NAVY; c.fillRect(0, 0, w, 62); c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 34px ${UI_FONT}`; c.fillText('GUIDE', w / 2, 33); c.fillStyle = NAVY; c.font = `900 62px ${UI_FONT}`; c.fillText('BRAM', w / 2, 118, w - 20); c.fillStyle = ORANGE; c.font = `800 29px ${UI_FONT}`; c.fillText('ASK ME', w / 2, 182); c.fillText('ANYTHING', w / 2, 218);
  }), { side: THREE.DoubleSide }))); card.position.set(0, -0.09, 0.192); card.rotation.x = 0.06; card.castShadow = true; ch.chest.add(card);
  if (!me.flag) {
    const F = me.flag = new THREE.Group(); me.obj.add(F); new Sewn().add('gloss', '#f0ece0', new THREE.CylinderGeometry(0.011, 0.013, 1.95, 10), 0, 0.72, 0).add('shiny', '#ffd06a', new THREE.SphereGeometry(0.03, 14, 10), 0, 1.71, 0).into(F);
    const g = new THREE.PlaneGeometry(0.86, 0.5, 14, 3).translate(0.43, 0, 0), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i) / 0.86; A.setY(i, A.getY(i) * (1 - 0.55 * u)); } me.cloth = new THREE.Mesh(g, paintedMat(painted(512, 300, (c, w, h) => { c.fillStyle = ORANGE; c.fillRect(0, 0, w, h); c.fillStyle = NAVY; c.fillRect(0, 0, 20, h); c.fillRect(w - 20, 0, 20, h); c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 118px ${UI_FONT}`; c.fillText('FACTS', w / 2, h / 2 + 6, 400); }), { side: THREE.FrontSide })); me.cloth.position.set(0, 1.42, 0); me.cloth.castShadow = true; F.add(me.cloth);
    // its other side, so that it reads from both
    const b = g.clone(), U2 = b.attributes.uv, ix = b.index; b.setAttribute('position', A); for (let i = 0; i < U2.count; i++) U2.setX(i, 1 - U2.getX(i)); for (let i = 0; i < ix.count; i += 3) { const q = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, q); } me.rear = new THREE.Mesh(b, me.cloth.material); me.rear.position.copy(me.cloth.position); F.add(me.rear); me.rest = A.array.slice();
  }
  me.tour = me.tour || new Tour(me);
}
function after(me, ch, dt) {
  // flag hand up, the other one shows you things
  const wob = me.wob || 0; if (wob > 0) { me.wob = Math.max(0, wob - dt * 0.45); ch.root.rotation.x = -Math.sin((1 - wob) * 46) * 0.17 * wob * wob; ch.root.rotation.z = Math.sin((1 - wob) * 31) * 0.1 * wob * wob; } else if (ch.root.rotation.x || ch.root.rotation.z) ch.root.rotation.set(0, 0, 0);
  me.hand(1, 0.27, 0.2, 0.2, [0.9, -0.8, -0.3]); const a = ch.arms[1], v = me.v3 || (me.v3 = new THREE.Vector3()); a.el.updateWorldMatrix(true, false); v.set(0, -a.fore - 0.07, 0.03); a.el.localToWorld(v); me.obj.worldToLocal(v); me.flag.position.copy(v); me.flag.rotation.set(0.04 + Math.sin(me.t * 1.3) * 0.03 + ch.root.rotation.x * 2, 0, -0.1 + ch.root.rotation.z * 2);
  if (me.v > 0.2 && Math.sin(me.t * 0.7) > 0.1) me.hand(0, -0.42, 0.17 + Math.sin(me.t * 3) * 0.04, 0.26, [0.4, -1, -0.2]);
  if (me.dist < 60) { const A = me.cloth.geometry.attributes.position, R = me.rest, sp = 5 + me.v * 2; for (let i = 0; i < A.count; i++) { const u = R[i * 3] / 0.86; A.setZ(i, Math.sin(me.t * sp - u * 6) * 0.075 * u); A.setY(i, R[i * 3 + 1] - u * u * 0.05); } A.needsUpdate = true; me.cloth.geometry.computeVertexNormals(); me.rear.geometry.computeVertexNormals(); }
}

// ---------------------------------------------------------------- the visitors, and the tour that never ends
class Tour {
  constructor(me) { this.me = me; this.g = me.fun.g; this.list = []; this.leg = 0; this.rest = 6; this.t = 0; this.say = 0; }
  come() { const me = this.me, s = Math.sin(me.yaw0), c = Math.cos(me.yaw0); while (this.list.length < 4) { const p = PARTY[this.list.length]; this.list.push(extras(this.g).add({ x: me.x + s * p[0] + c * p[1], z: me.z + c * p[0] - s * p[1], yaw: me.yaw0 + Math.PI })); } }
  leave() { for (const e of this.list) extras(this.g).drop(e); this.list = []; }
  follow(dt) {
    const me = this.me, on = !!me.path, k = on ? 2 : 0, y = me.yaw0, s = Math.sin(y), c = Math.cos(y);
    this.list.forEach((e, i) => { const p = PARTY[i], tx = me.x + s * p[k] + c * p[k + 1], tz = me.z + c * p[k] - s * p[k + 1]; steer(e, tx, tz, on ? 3.1 : 1.9, dt, on ? y + Math.PI : Math.atan2(me.x - e.x, me.z - e.z)); });
  }
  // somebody says something now and then; it is theirs in turn, him and them
  talk(dt, leg) { if ((this.say -= dt) > 0) return; const L = CHAT[leg % 2], i = this.n = ((this.n ?? -1) + 1) % L.length; this.say = 4.6; mutter(this.g, i % 2 ? this.list[i % this.list.length] || this.me : this.me, L[i]); }
}
function live(me, dt, P, done) {
  const T = me.tour, q = me.fun.quests; if (!T) return; const on = me.within(100), mine = q && q.active && q.active.def.giver === 'bram';
  if (mine) return; if (!on || me.fun.g.state === 'title') { if (T.list.length) { T.leave(); me.goHome(); T.leg = 0; } return; }
  T.come(); if (me.fun.g.state !== 'play') return;
  if (!done) { T.follow(dt); return; }
  // afterwards the tour goes up and down the path for good, stopping where the facts are (and for you)
  const close = me.dist < 3.2; me.wait = close; me.lock = !close && !!me.path;
  if (!me.path && !close && (T.rest -= dt) < 0) { T.leg = (T.leg + 1) % 4; const i = [0, 1, 2, 1][T.leg]; me.walk([WALK.stops[i]], 1.7, { back: true, then: () => { T.rest = 7; } }); }
  if (me.path && me.dist < 18) T.talk(dt, T.leg); T.follow(dt);
}

// ---------------------------------------------------------------- the request
const def = (Q) => {
  const fun = Q.fun, g = Q.g, me = () => Q.npcs.bram, who = () => { const n = me(); return { name: n.name, role: n.role, voice: n.voice, npc: n }; };
  const D = {
    title: 'Facts, Mostly', where: 'Harker Hall', reward: 60, brief: 'Walk along with Bram\'s tour and pick the true fact at three stops.', timed: true,
    intro: ['Welcome to the tour! I\'m Bram. I walk backwards so that you can see my face, which is the best part.', 'Small trouble. About half my facts are facts. A visitor cried on Tuesday.', 'Walk with me. At each stop I\'ll say three things, and you tell me which one is true.'],
    accept: 'Stay close! And if I\'m about to walk into something, tell me. Nobody ever tells me.',
    remind: ['Three stops! You\'ll know them by the pointing.'], done: ['That lamp post was NOT on the tour.'],
    after: ['Fun fact: this tour has no end.', 'Fifteen bells! See? I kept it.', 'A visitor asked where the exit is. I said, "Of what?"'],
    fail: 'The tour went on without you. Bram is back at Harker Hall, wrong as ever.',
    canStart: () => (fun.busy() ? 'You look busy. The tour needs your full attention, or some of it.' : !me().tour ? 'One moment, I\'m finding my best side.' : true),
    begin(st) { const n = me(); st.i = 0; st.score = 0; st.phase = 'go'; st.away = 0; st.t = 0; n.tour.come(); n.wob = 0; const at = Math.hypot(n.x - WALK.stops[0][0], n.z - WALK.stops[0][1]) < 1.5; n.lock = true; st.walk = at ? 0 : 1; if (!at) n.walk([WALK.stops[0]], 2.6, { back: true }); fun.gameHud.open(st, [quitBtn(Q)]); },
    ask(st) {
      const S = STOPS[st.i], n = me(); st.phase = 'ask'; n.halt(); n.lock = false; fun.sfx.sparkle();
      fun.dlg.open(who(), [{ text: S.ask, choices: S.facts.map(f => ({ label: f.t, fn: () => {
        if (f.ok) { st.score++; fun.sfx.ring(4 + st.i * 3); } else fun.sfx.wrong();
        fun.dlg.open(who(), [f.say], () => { mutter(g, n.tour.list[st.i % 4] || n, f.ok ? ['Oh! A real one.', 'I\'m writing that down.', 'Fifteen!'][st.i] : ['I preferred that one.', 'I already told my mother.', 'I had it on a postcard.'][st.i]); st.i++; st.phase = 'go'; st.walk = 1; n.lock = true; n.tour.say = 2.5; n.tour.n = -1;
          if (st.i < 3) n.walk([WALK.stops[st.i]], WALK.speed, { back: true }); else { const [lx, lz] = WALK.lamp, dx = lx - n.x, dz = lz - n.z, l = Math.hypot(dx, dz), k = (l - 0.4) / l; st.phase = 'last'; n.walk([[n.x + dx * k, n.z + dz * k]], 1.9, { back: true, then: () => { st.phase = 'bonk'; st.t = 0; } }); mutter(g, n, 'And the grand finale is right behind me!'); } });
      } })) }]);
    },
    tick(st, dt) {
      const n = me(), T = n.tour, P = g.player.pos, H = fun.gameHud, why = trouble(fun, n.x, n.z, 55); T.follow(dt); st.away = why ? st.away + dt : 0; if (st.away > 30) { Q.fail(); return; }
      const d = Math.hypot(P.x - n.x, P.z - n.z), score = `${st.score} of ${st.i} true`;
      if (st.phase === 'go') {
        const lag = why || d > 13; if (n.path) { if (lag && !n.wait) mutter(g, n, 'Do keep up! History waits for no one. I do.'); n.wait = !!lag; if (!lag) T.talk(dt, st.i - 1); H.set('', lag ? 'Bram is waiting for you' : `Next stop: ${STOPS[st.i].name}`, st.i ? score : '', true); }
        else { H.set('', d > 7 ? 'Come closer to the tour' : STOPS[st.i].name, st.i ? score : '', true); n.lock = d > 7; if (d < 7 && !why) D.ask(st); }
      } else if (st.phase === 'last') { n.wait = !!why || d > 22; H.set('', 'The grand finale', score, true); if (!n.wait && Math.hypot(n.x - WALK.lamp[0], n.z - WALK.lamp[1]) < 1.9) D.shot(st, true); }
      else if (st.phase === 'bonk') {
        const t0 = st.t; st.t += dt; const x = (k) => t0 <= k && st.t > k, hx = n.x - Math.sin(n.yaw) * 0.2, hz = n.z - Math.cos(n.yaw) * 0.2; H.set('', '', '');
        if (x(0)) { n.wob = 1; fun.ui.callout('BONK', '#ffd06a'); fun.sfx.clank(); fun.sfx.tone(392, 0, 1.6, 'sine', 0.12, 0.002, null, 380); fun.sfx.tone(1046, 0, 1.1, 'sine', 0.05); fun.fx.burst('star', hx, 1.9, hz, 26, { speed: 5 }); }
        const u = st.t; n.hat.position.y = n.hatAt.y + Math.max(0, u < 1.15 ? 4.6 * u - 4 * u * u : 0); n.hat.rotation.y = u < 1.15 ? u * 9 : 0; n.hat.rotation.z = u >= 1.15 ? 0.3 : 0; if (u >= 1.15) n.hat.position.y = n.hatAt.y - 0.035;
        if (u < 2.4 && Math.random() < dt * 14) { const a = u * 6; fun.fx.emit('star', n.x + Math.sin(a) * 0.35, 2.0, n.z + Math.cos(a) * 0.35, { speed: 0.2, life: 0.6, size: 0.26 }); }
        if (x(0.9)) mutter(g, T.list[1] || n, 'We did see it coming.'); if (x(1.15)) fun.sfx.tok();
        if (u > 2.5 || why) D.shot(st, false);
        if (u > 2.7 && !why && !st.fin) { st.fin = true; n.lock = false; Q.byId.bram.done = ['That lamp post was NOT on the tour.', ['None right! Then I was right all along. No, wait.', 'One true fact. I\'ll frame it.', 'Two real facts! That\'s most of a history degree.', 'Three out of three! I could be a book.'][st.score], 'I\'ll keep the true ones. And the dragon.']; Q.complete(d > 14); }
      }
    },
    objective: (st) => { const n = me(); return { label: st.phase === 'go' && st.i < 3 ? `Walk with the tour to ${STOPS[st.i].name}` : 'Stay with the tour', x: n.x, z: n.z, progress: st.i ? scoreLine(st.score).replace(/ out of three|\. Magnificent/, '') + ' true so far' : null }; },
    // two seconds from the side, so that nobody misses the lamp post
    shot(st, on) {
      const X = g.rig.ext || (g.rig.ext = {}), [lx, lz] = WALK.lamp, air = g.gadgets && g.gadgets.air && g.gadgets.air.mode;
      if (!on) { if (st.shot && X.override === st.shot) { X.override = null; g.rig.hasHead = false; } st.shot = null; st.shown = true; return; }
      if (st.shot || st.shown || X.override || air) return;
      st.shot = X.override = { pos: new THREE.Vector3(lx + 2.9, 1.75, lz + 4.1), look: new THREE.Vector3(lx + 0.7, 1.45, lz), fov: innerHeight > innerWidth ? 58 : 42 };
    },
    cleanup(st) { const n = me(); D.shot(st, false); fun.gameHud.close(st); n.wait = false; n.lock = false; if (n.hat) { n.hat.position.copy(n.hatAt); n.hat.rotation.set(-0.1, 0, 0); } if (st.fin) { n.tour.rest = 9; n.tour.leg = 2; } else { n.wob = 0; n.goHome(); n.tour.leave(); n.tour.leg = 0; } },
  };
  return D;
};
export default {
  id: 'bram',
  cast: { name: 'Bram', role: 'Tour guide', place: 'Harker Hall', ...HOME, voice: 4, markUp: 1.15, look: look(0, 0, 0, 0, 2, 0, false, { av: 'm13', body: 1, face: 0 }), dress, after, live, make: (fun, d) => new Folk(fun, d) },
  def,
};
