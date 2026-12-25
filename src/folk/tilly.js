// Tilly, a one-person marching band. The rest of the band went to the wrong stadium, so she wants a drum, and that is you: a drum
// lies on the plaza at the west front of Memorial Stadium, a ring closes on its rim with the tune, and you jump (or stomp) as they
// meet. Once she has had her drum she marches there for good, with whoever was passing falling in behind her.
// (The tune and what counts as on the beat: folk2-rules.js.)
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { look } from '../fun/npc.js';
import { bus } from '../bus.js';
import { byHand, say as K } from '../input.js';
import { Moment } from './moment.js';
import { Folk, Sewn, tube, taper, lathe, painted, paintedMat, extras, steer, mutter, trouble, quitBtn, hush, sound, hear, clamp, sm, wrap, UI_FONT } from './folk2-npc.js';
import { Drum, TUNE, SONG, BEAT, BEATS, COUNT_IN, NEED, beatAt } from './folk2-rules.js';

const HOME = { x: -857.6, z: 874.6, yaw: -Math.PI / 2 }, DRUM = [-861.6, 874.6], R = 1.25, LOW = 34;   // (LOW: her low B flat)
const RING = { x: -860.6, z: 875.4, rx: 4.4, rz: 6 };   // where the parade goes round
const GOLD = '#ffd06a', ORANGE = '#ff5f05', NAVY = '#13294b', CREAM = '#f4ead8';
const FOLLOW = 6;

// ---------------------------------------------------------------- how she looks: a black dress uniform and a very large tuba
function dress(ch, T, me) {
  const s = new Sewn(), brass = '#f0b84a', hoop = new THREE.TorusGeometry(0.37, 0.042, 12, 44).rotateX(-Math.PI / 2).rotateZ(-0.8);
  s.add('shiny', brass, hoop, 0.03, 0.02, 0.02);
  s.add('shiny', brass, taper([[-0.2, 0.26, -0.24], [-0.27, 0.46, -0.31], [-0.28, 0.7, -0.29], [-0.24, 0.88, -0.17], [-0.2, 0.95, 0]], 0.045, 0.072));
  s.add('shiny', brass, tube([[0.24, -0.08, 0.31], [0.24, 0.1, 0.36], [0.14, 0.29, 0.33], [0.03, 0.375, 0.22], [-0.015, 0.385, 0.15]], 0.013, 26, 8));
  s.add('shiny', '#fff0c8', lathe([[0.0, 0], [0.02, 0.004], [0.026, 0.02], [0.012, 0.045]], 14), -0.02, 0.385, 0.135, Math.PI / 2);
  for (let i = 0; i < 3; i++) { s.add('shiny', brass, new THREE.CylinderGeometry(0.021, 0.021, 0.13, 12), 0.2 + i * 0.05, -0.12, 0.33 - i * 0.012); s.add('shiny', '#fff3d6', new THREE.CylinderGeometry(0.017, 0.017, 0.02, 12), 0.2 + i * 0.05, -0.036, 0.33 - i * 0.012); }
  for (const [y, z] of [[-0.15, 0.31], [-0.09, 0.325]]) s.add('shiny', brass, tube([[0.17, y, z], [0.25, y - 0.012, z + 0.02], [0.33, y, z - 0.03]], 0.012, 10, 8));
  // orange chest with two rows of buttons, gold cords and epaulettes
  s.add('cloth', ORANGE, new THREE.CylinderGeometry(0.128, 0.142, 0.27, 20, 3, true, -0.8, 1.6), 0, 0.075, 0.006, 0, 0, 0, [1, 1, 0.98]);
  for (let i = 0; i < 4; i++) for (const x of [-0.062, 0.062]) s.add('shiny', GOLD, new THREE.SphereGeometry(0.0115, 10, 8), x, 0.18 - i * 0.068, 0.133 + i * 0.002, 0, 0, 0, [1, 1, 0.6]);
  for (let i = 0; i < 4; i++) s.add('gloss', GOLD, tube([[-0.06, 0.18 - i * 0.068, 0.137 + i * 0.002], [0, 0.168 - i * 0.068, 0.141 + i * 0.002], [0.06, 0.18 - i * 0.068, 0.137 + i * 0.002]], 0.0045, 8, 6));
  for (const x of [-1, 1]) {
    s.add('gloss', GOLD, new THREE.CylinderGeometry(0.058, 0.066, 0.018, 18), x * 0.158, 0.257, -0.055, 0, 0, -x * 0.3, [1.15, 1, 1]);
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; s.add('gloss', '#e8b040', new THREE.CylinderGeometry(0.007, 0.0045, 0.062, 5), x * (0.163 + Math.cos(a) * 0.064), 0.216 - Math.cos(a) * 0.018, -0.055 + Math.sin(a) * 0.058); }
  }
  s.into(ch.chest);
  // the bell swells with every note, so it is a thing of its own
  const bell = me.bell = new THREE.Group(); bell.position.set(-0.2, 0.95, 0); bell.rotation.x = -0.12; ch.chest.add(bell);
  new Sewn().add('shiny', brass, lathe([[0.07, -0.02], [0.082, 0.08], [0.108, 0.17], [0.165, 0.25], [0.25, 0.305], [0.335, 0.335], [0.362, 0.343], [0.366, 0.352], [0.358, 0.355], [0.33, 0.345]], 40).rotateX(Math.PI / 2)).into(bell);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.325, 40), me.faceMat || (me.faceMat = paintedMat(painted(256, 256, (c, w) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, w); c.lineWidth = 20; c.strokeStyle = ORANGE; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 12, 0, 7); c.stroke();
    c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 84px ${UI_FONT}`; c.fillText('THE', w / 2, 82); c.font = `900 82px ${UI_FONT}`; c.fillText('BAND', w / 2, 160);
  }))));
  face.position.z = 0.338; face.receiveShadow = true; bell.add(face);
  me.world = me.world || new Stage(me);
}
// the pose: one hand on the valves, one steadying the pipe, the rest is marching
function after(me, ch) {
  me.hand(1, 0.25, -0.01, 0.37, [0.9, -0.7, -0.1]); me.hand(0, -0.24, 0.2, 0.16, [0.9, -0.9, 0.1]);
  const S = me.world, b = S.beat; ch.hips.rotation.order = 'XYZ';
  if (S.playing) {
    const k = b * Math.PI; ch.chest.rotateZ(Math.sin(k) * 0.05); ch.head.rotateX(-0.05);
    if (me.v < 0.05) { const up = Math.max(0, Math.sin(k)), L = Math.floor(b) % 2; for (let i = 0; i < 2; i++) if (i === L) { ch.legs[i].hip.rotateX(-0.95 * Math.abs(up || Math.sin(k))); ch.legs[i].knee.rotateX(1.35 * Math.abs(Math.sin(k))); } }
  }
  S.puff *= Math.exp(-me._dt * 9); if (me.bell) me.bell.scale.set(1 + S.puff * 0.13, 1 + S.puff * 0.13, 1 - S.puff * 0.1);
}

// ---------------------------------------------------------------- the drum on the ground, the rings, the tune and the parade
class Stage {
  constructor(me) {
    this.me = me; this.g = me.fun.g; this.t = -1; this.k = 0; this.puff = 0; this.playing = false; this.list = []; this.a = 0; this.glow = 0;
    const G = this.grp = new THREE.Group(); G.name = 'folk-drum'; G.position.set(DRUM[0], 0, DRUM[1]); this.g.scene.add(G);
    const tex = painted(512, 512, (c, w) => {
      const m = w / 2; c.fillStyle = '#f7efdf'; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill();
      const g = c.createRadialGradient(m, m, 40, m, m, m); g.addColorStop(0, 'rgba(120,90,50,.10)'); g.addColorStop(0.7, 'rgba(120,90,50,0)'); g.addColorStop(1, 'rgba(120,90,50,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
      c.lineWidth = 44; c.strokeStyle = NAVY; c.beginPath(); c.arc(m, m, m - 22, 0, 7); c.stroke(); c.lineWidth = 12; c.strokeStyle = ORANGE; c.beginPath(); c.arc(m, m, m - 50, 0, 7); c.stroke();
      c.fillStyle = CREAM; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.arc(m + Math.cos(a) * (m - 22), m + Math.sin(a) * (m - 22), 8, 0, 7); c.fill(); }
      c.save(); c.translate(m, m); c.rotate(-Math.PI / 2); c.fillStyle = ORANGE;   // (read from where you stand, facing her)
      for (const x of [-52, 52]) { c.beginPath(); c.ellipse(x, 6, 34, 62, 0, 0, 7); c.fill(); c.fillStyle = ORANGE; c.beginPath(); c.ellipse(x, 92, 24, 20, 0, 0, 7); c.fill(); }
      c.restore();
    });
    const skin = new THREE.Mesh(new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2), paintedMat(tex, { roughness: 0.6, emissive: '#ffb060', emissiveIntensity: 0, emissiveMap: tex })); skin.position.y = GROUND.mark; skin.receiveShadow = true; this.skin = skin; G.add(skin);
    new Sewn().add('gloss', NAVY, new THREE.TorusGeometry(R, 0.055, 10, 60).rotateX(Math.PI / 2), 0, GROUND.mark, 0).into(G);
    const ring = (col, op) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); m.position.y = GROUND.mark + 0.02; m.renderOrder = 3; m.visible = false; G.add(m); return m; };
    this.rings = [ring('#ff7a1a', 1), ring('#ffd9a0', 0.55)];
    if (this.g.warmCompile) this.g.warmCompile(G).catch(() => {});
  }
  get beat() { return this.t / BEAT; }
  // the tune goes on from here: notes are handed to the sound card a moment ahead of when they sound
  tune(from, gain) {
    const S = this.me.fun.sfx, b = this.beat - from, ahead = b + 0.2 / BEAT;
    while (this.k < TUNE.length && TUNE[this.k][0] <= ahead) { const [at, n, len] = TUNE[this.k++]; if (at > b - 0.5) { sound.tuba(S, LOW + n, (at - b) * BEAT, len * BEAT, gain * 0.34); this.blow = this.blow || []; this.blow.push((at + from) * BEAT); } }
    while (this.blow && this.blow.length && this.blow[0] <= this.t) { this.blow.shift(); this.puff = 1; }
  }
  start() { this.t = 0; this.k = 0; this.playing = true; this.blow = []; }
  stop() { this.playing = false; this.t = -1; this.k = 0; for (const r of this.rings) r.visible = false; this.glow = 0; this.skin.material.emissiveIntensity = 0; }
  // the two rings on their way in to beats t0, t1 (seconds from now)
  show(t0, t1, dt) {
    [t0, t1].forEach((t, i) => { const m = this.rings[i], on = t != null && t < 2 * BEAT * 1.35 && t > -0.12; m.visible = on; if (on) { m.scale.setScalar(R * (1 + Math.max(0, t) * 1.15)); m.material.opacity = (i ? 0.5 : 1) * sm(1.4 - t / (2 * BEAT)); } });
    this.glow *= Math.exp(-dt * 6); this.skin.material.emissiveIntensity = this.glow * 0.9;
  }
  // ---- the parade: she goes round and round, they keep a step behind each other. lead: 0..1 how much of it is there yet
  spot(a) { return [RING.x + Math.cos(a) * RING.rx, RING.z + Math.sin(a) * RING.rz]; }
  join(n) {
    while (this.list.length < n) {
      const i = this.list.length, from = [[-857.5, 852], [-866, 906], [-855, 911], [-866.5, 856], [-859, 846], [-863, 914]][i % 6];
      this.list.push(extras(this.g).add({ x: from[0] + (i % 3) * 0.7, z: from[1], yaw: 0, late: i * 0.9 }));
    }
  }
  leave() { for (const e of this.list) extras(this.g).drop(e); this.list = []; }
  parade(dt, moving) {
    const me = this.me, w = moving ? 1.35 : 0; if (moving) this.a += dt * 1.35 / Math.hypot(Math.sin(this.a) * RING.rx, Math.cos(this.a) * RING.rz);
    const [x, z] = this.spot(this.a); me.lock = moving; me.v += (w - me.v) * Math.min(1, dt * 5);
    if (moving) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * (d > 0.6 ? 2.4 : 1.6)); if (d > 1e-3) { me.x += dx / d * s; me.z += dz / d * s; me.yaw0 = Math.atan2(dx, dz); if (d < 0.6) me.yaw0 = Math.atan2(-Math.sin(this.a) * RING.rx, Math.cos(this.a) * RING.rz); } me.phase += s / 1.45 * Math.PI * 2; me.stand(); }
    this.list.forEach((e, i) => {
      if (e.late > 0) { e.late -= dt; return; }
      const b = this.a - (i + 1) * 0.29 - 0.08, [ex, ez] = this.spot(b), yaw = Math.atan2(-Math.sin(b) * RING.rx, Math.cos(b) * RING.rz), d = Math.hypot(ex - e.x, ez - e.z);
      steer(e, ex, ez, d > 1.2 ? 3.4 : 1.8, dt, d < 1.2 ? yaw : null); if (d < 1.2 && moving) e.go = Math.max(e.go, 1.2);
      if (!e.in && d < 1) { e.in = true; if (this.cheer) mutter(this.g, e, ['Are we a parade?', 'I had a lecture.', 'I play the recorder. Badly.', 'Left, left, left.', 'No idea. Keep walking.', 'My legs just joined.'][i % 6]); }
    });
  }
}
// what she does when nothing is asked of her: before, she waits beside the drum; after, she marches
function live(me, dt, P, done) {
  const W = me.world, q = me.fun.quests; if (!W) return; const on = me.within(110); W.grp.visible = on; if (q && q.active && q.active.def.giver === 'tilly') return;
  if (!done || !on || me.fun.g.state === 'title') { if (W.list.length || W.playing) { W.leave(); W.stop(); me.goHome(); hush(me.fun.g, false); } return; }
  if (me.fun.g.state !== 'play') { me.v = 0; return; }
  const close = me.dist < 3.4 && me.dist > 0; if (me.solidNow !== close) { me.solidNow = close; me.solid(close); }
  if (!W.playing) { W.start(); W.a = 0; W.cheer = false; } W.join(me.fun.g.quality && me.fun.g.quality.props < 0.6 ? 4 : FOLLOW);
  if (close) { me.lock = false; W.t = Math.floor(W.beat / SONG) * SONG * BEAT; W.k = 0; W.parade(dt, false); return; }
  if (!W.t) W.k = 0; const b0 = W.beat; W.t += dt; const v = hear(me.dist) * 0.55;
  if (Math.floor(W.beat / 2) !== Math.floor(b0 / 2) && v > 0.02) me.fun.sfx.tone(92, 0, 0.3, 'sine', 0.2 * v, 0.002, null, 46);
  if (W.beat >= SONG + 1) { W.t = 0; W.k = 0; } W.tune(0, v); W.parade(dt, true);
}

// ---------------------------------------------------------------- the request
const dots = (d) => d.got.map((g, i) => `<i style="display:inline-block;width:.36em;height:.36em;margin:0 .07em;border-radius:50%;vertical-align:middle;background:${g === 2 ? '#ffd06a' : g === 1 ? '#ff8a3c' : g < 0 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.55)'};transform:scale(${i === d.next ? 1.5 : 1})"></i>`).join('');
const def = (Q) => {
  const fun = Q.fun, g = Q.g, me = () => Q.npcs.tilly, W = () => me().world;
  const song = (st) => { st.d.reset(); W().start(); st.over = 0; st.phase = 'song'; };
  return {
    title: 'One-Person Marching Band', where: 'Memorial Stadium', reward: 70, brief: 'Be Tilly\'s drum. Jump on the beat.', timed: true,
    intro: ['Three hundred of us in this band. Two hundred and ninety-nine went to the wrong stadium.', 'I can do the tuba. I can do the marching. I can\'t do the drum, because it is over there and I am over here.', 'Stand on it. When the ring closes, jump. That\'s all a drum is.'],
    accept: 'You\'re the drum section. All of it. Stand on the drum when you\'re ready.',
    remind: ['The ring closes, you jump. Boom. That is the whole job.'],
    done: ['Did you see? People FOLLOWED us. Nobody has ever followed a tuba.', 'The others just texted. They are winning, wherever they are.', 'I\'m keeping the parade.'],
    after: ['Can\'t stop. If I stop, they\'ll ask where we\'re going.', 'The band found the right stadium. I told them we\'re full.'],
    fail: 'The drum went home. Talk to Tilly for another go.',
    canStart: () => (fun.busy() ? 'You look busy. A drum has to be all there.' : !W() ? 'One moment. My valves are stuck.' : true),
    begin(st) {
      st.d = new Drum(byHand()); st.phase = 'walk'; st.away = 0; st.tries = 0; me().goHome(); W().leave(); W().stop();
      fun.gameHud.open(st, [quitBtn(Q)]);
      st.off = bus.on('move', (e) => {
        if (st.phase !== 'song' || !(e.k === 'stompland' || /^jump|^stompjump|^flip|^leap/.test(e.k)) || e.planet || Math.hypot(e.x - DRUM[0], e.z - DRUM[1]) > 3.2) return;
        const r = st.d.hit(); if (!r) { sound.rim(fun.sfx, 0, 0.03); return; }
        sound.boom(fun.sfx, r === 'great'); W().glow = r === 'great' ? 1 : 0.6; st.word = r === 'great' ? 'BOOM!' : 'Boom'; st.wordT = 0.55;
        const P = g.player.pos; fun.fx.burst(r === 'great' ? 'star' : 'spark', P.x, 0.3, P.z, r === 'great' ? 16 : 8, { speed: 4, up: 0.5, spread: 0.4 });
      });
    },
    tick(st, dt) {
      const w = W(), n = me(), H = fun.gameHud, P = g.player.pos; if (!w) return;
      const why = trouble(fun, DRUM[0], DRUM[1], 9, true); st.away = why === 'inside' || why === 'away' ? st.away + dt : 0; if (st.away > 25) { Q.fail(); return; }
      if (st.phase === 'parade') {
        w.t += dt; if (w.beat >= SONG + 1) { w.t = 0; w.k = 0; } const b0 = Math.floor((w.beat - dt / BEAT) / 2); if (b0 !== Math.floor(w.beat / 2)) sound.boom(fun.sfx, false);
        w.tune(0, 1); w.parade(dt, true); st.t += dt;
        // the picture: the whole ring, her and everybody behind her, and you in the middle on the drum
        if (why === 'inside') { if (st.view) st.view.end(); } else { const V = st.view || (st.view = new Moment(g)); if (!V.on) V.at(RING.x, 1, RING.z, 10.5, 3.6, -Math.PI / 2 - 0.35); V.hold(dt, RING.x + (n.x - RING.x) * 0.2, 1, RING.z + (n.z - RING.z) * 0.2, 2.6); }
        if (st.t > 11.5 && !st.fin) { st.fin = true; if (why === 'inside') { st.fin = false; return; } n.lock = false; Q.complete(n.dist > 14); } return;
      }
      if (st.phase === 'walk') {
        const d = Math.hypot(P.x - DRUM[0], P.z - DRUM[1]); w.show(null, null, dt); w.glow = 0.35 + 0.25 * Math.sin(fun.t * 4);
        H.set('', why === 'riding' ? 'Drums have feet. Hop off first' : d < R + 0.1 ? '' : 'Stand on the drum', '', true);
        if (d < R + 0.1 && !why) { hush(g, true); song(st); g.rig.yaw = Math.PI / 2; } return;
      }
      if (st.phase === 'again') { st.t -= dt; w.show(null, null, dt); if (st.t <= 0) { if (Math.hypot(P.x - DRUM[0], P.z - DRUM[1]) < R + 0.6 && !why) song(st); else st.phase = 'walk'; } return; }
      if (why || Math.hypot(P.x - DRUM[0], P.z - DRUM[1]) > 3.4) { w.stop(); hush(g, false); st.phase = 'walk'; return; }
      // the song: her clock is the game's, so a slow phone slows the tune, not you
      const b0 = Math.floor(w.beat + 1e-6); w.t += dt; const miss = st.d.step(dt), b = Math.floor(w.beat + 1e-6);
      if (b !== b0 && b < COUNT_IN) { sound.rim(fun.sfx, 0, 0.1); fun.ui.countdown(String(COUNT_IN - b)); } else if (b !== b0 && b % 2) sound.rim(fun.sfx, 0, 0.022);
      if (b0 < 0 || (b === 0 && !st.said)) { st.said = true; sound.rim(fun.sfx, 0, 0.1); fun.ui.countdown('4'); }
      if (w.beat >= COUNT_IN - 0.4) w.tune(COUNT_IN, 1); if (miss) { st.word = '...'; st.wordT = 0.55; } st.wordT = (st.wordT || 0) - dt;
      const i = st.d.next; w.show(i < 0 ? null : beatAt(i) - st.d.t, i < 0 || i + 1 >= BEATS ? null : beatAt(i + 1) - st.d.t, dt);
      H.set(dots(st.d), K('<kbd>Space</kbd> when the ring meets the drum', 'Jump when the ring meets the drum'), st.wordT > 0 ? `<b style="font-size:1.7em;line-height:1">${st.word}</b>` : st.d.hits >= NEED ? 'You are a drum' : '&nbsp;', true);   // (under the dots, never over them)
      if (st.d.over) {
        w.stop(); st.said = false;
        if (st.d.won) { st.phase = 'parade'; st.t = 0; w.start(); w.a = 0; w.cheer = true; w.join(g.quality.props < 0.6 ? 4 : FOLLOW); n.solid(false); n.solidNow = false; H.set('Fall in!', 'The parade is on', '', true); fun.sfx.crowd(3); fun.fx.confetti(DRUM[0], 1.6, DRUM[1], 90); }
        else { st.phase = 'again'; st.t = 2.6; st.tries++; fun.sfx.wrong(); H.set(`${st.d.hits} of ${BEATS}`, ['From the top! Watch the ring', 'Again! The ring, not my face', 'Again! Bend your knees and believe'][Math.min(2, st.tries - 1)], `${NEED} will do`, true); }
      }
    },
    objective: (st) => ({ label: st.phase === 'parade' ? 'March with Tilly' : st.phase === 'song' ? 'Jump on the beat' : 'Stand on the drum', x: DRUM[0], z: DRUM[1] }),
    cleanup(st) { if (st.off) st.off(); if (st.view) st.view.end(); fun.gameHud.close(st); hush(g, false); const w = W(); if (!w) return; if (st.phase === 'parade') { w.t = 0; w.k = 0; } else { w.stop(); w.leave(); me().goHome(); } },
  };
};
export default {
  id: 'tilly',
  cast: { name: 'Tilly', role: 'The marching band', place: 'Memorial Stadium', ...HOME, voice: 1, markUp: 0.75, look: look(0, 0, 0, 0, 2, 1, false, { av: 'f21', body: 0, face: 0 }), dress, after, live, make: (fun, d) => new Folk(fun, d) },
  def,
};
