// Gadgets: the Illini Suit and the human cannon (see air.js, cannon.js). Hooked into the game at runtime:
//   · the player's update: while a flying mode runs it owns the player; on foot in the suit, Space is a super jump,
//     the right mouse button (or Swing on phones) swings straight off the ground, left click point-launches, and
//     sprinting into a building runs up its wall
//   · fast travel (spawns.travel): rides the cannon unless that's off, too short a hop, or something else is going on
//   · the interaction prompt: climb into a campus cannon
//   · landmarks built after the load (built.js): their drawn roofs replace the plain blocks in the skyline, someone on
//     such a roof is put on it as drawn, and a cannon flight in the air re-plans its way down (cannon.js built())
// R (or Suit on the travel dock) cycles: off, the Illini Suit, Boosted (sky webs, more power, a glowing look), off.
// K (or Cannon on the dock) pulls out the pocket cannon.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { Skyline } from './skyline.js';
import { GadgetAudio } from './audio.js';
import { GadgetFX } from './fx.js';
import { Suit, BOOST, auraMaterial } from './suit.js';
import { suitUniforms } from './suitbody.js';
import { Air, COM } from './air.js';
import { Cannons } from './cannon.js';
import { GadgetUI } from './ui.js';
import { Transforms, patchReveal } from './transform.js';
import { findTarget, findAnchor } from './web.js';
import { onBuilt, batchIds } from './built.js';
import { bus } from '../bus.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Gadgets {
  constructor(game) {
    this.g = game; const P = game.player;
    this.sky = new Skyline(game.buildings.records);
    this.audio = new GadgetAudio(game);
    this.fx = new GadgetFX(game);
    this.suit = new Suit();
    this.air = new Air(this);
    this.ui = new GadgetUI(this);
    this.cannon = new Cannons(this);
    this.tf = new Transforms(this);   // the board and the suit materialising (and going away)
    this.reh = null;                  // what is left of the rehearsal behind the title
    this.target = null; this.tgT = 0; this.findAnchor = findAnchor;   // (handle for tests)
    this.mouse = { r: false, l: false, lPress: false };
    this.prevSwing = false; this.wish = new THREE.Vector3(); this.camFwd = new THREE.Vector3(); this.last = new THREE.Vector3();
    this.ctlObj = { wish: this.wish, camFwd: this.camFwd, ax: 0, ay: 0, camYaw: 0, sprint: false, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
    game.rig.ext = this.air.cam;
    // ---- mouse buttons (the canvas; pointer lock or not)
    const cv = game.renderer.domElement;
    cv.addEventListener('mousedown', (e) => { if (e.button === 2) this.mouse.r = true; if (e.button === 0) { this.mouse.l = true; if (document.pointerLockElement === cv) this.mouse.lPress = true; } });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.mouse.r = false; if (e.button === 0) this.mouse.l = false; });
    addEventListener('blur', () => { this.mouse.r = this.mouse.l = false; });
    // ---- the player
    const orig = P.update.bind(P);
    P.update = (dt, input, camYaw, ext) => this.playerUpdate(orig, dt, input, camYaw, ext);
    // a dressed-up rebuild (new clothes) keeps the suit
    const ob = P.char.onBuild;
    P.char.onBuild = (c) => {
      ob && ob(c);
      if (this.suit.on && !this.suit.rebuilding) {
        const S = this.suit; S.forget();
        if (S.ready(c)) S.dress(c, () => P.chestLens); else S.prepare(c).then(() => { if (S.on && !S.char) { S.dress(P.char, () => P.chestLens); if (this.air.mode) { this.air.poser.bind(P.char); this.air.poser.sync(); } } });
      }
      if (this.air.mode) { this.air.poser.bind(c); this.air.poser.sync(); }   // new bones mid-flight
    };
    // ---- fast travel by cannon
    const S = game.spawns, travel = S.travel.bind(S);
    S.travel = (s, then) => { if (!this.cannon.travel(s, then)) travel(s, then); };
    // ---- prompts
    game.activities.extra.push((p) => this.cannon.prompt(p));
    // ---- landmarks built after the load: their drawn roofs replace the plain blocks (skyline.js), in place
    onBuilt(game, (batch) => this.built(batch));
  }
  built(batch) {
    const changed = this.sky.refresh(batchIds(batch));
    if (changed.length) {
      this.tgT = 0;   // (the crosshair's target is looked for again)
      // standing (or landing) on a roof that was a plain block until now: onto the roof as it's drawn (lower: you just
      // drop onto it)
      const A = this.air;
      if (A.mode === 'roof' || (A.mode === 'land' && A.landing && A.landing.roof)) {
        const x = A.com.x, z = A.com.z, feet = A.com.y - COM; let top = feet;
        for (const b of changed) if (b.live && this.sky.inside(b, x, z)) { const t = this.sky.topAt(b, x, z); if (t > top && t < feet + 40) top = t; }
        if (top > feet + 0.05) { A.com.y = top + COM; this.g.player.pos.copy(A.com).y -= COM; this.last.copy(this.g.player.pos); }
      }
    }
    try { this.cannon.built(batch, changed); } catch (e) { console.warn('cannon re-plan skipped', e); }
  }
  // the first suit-up used to compile four shader programs mid-game (a 0.1-0.2 s hitch, longer on phones): make the suit's
  // materials ahead, patched exactly as the transform will patch them, and compile them in the background
  warm() {
    const c = this.g.player.char; if (this.suit.ready(c)) this.warmNow(c); else this.suit.prepare(c).then(() => this.warmNow(c));
  }
  warmNow(char) {
    const g = this.g, R = g.renderer, done = () => { this.warmed = true; }, body = this.suit.bodyFor(char), skel = body && char.rig.skel;
    try {
      const ms = this.suit.warm(char); for (const m of ms) patchReveal(m, this.tf.SU, false);
      const grp = new THREE.Group(), geo = new THREE.SphereGeometry(0.1, 8, 6);
      const mesh = (m) => { if (!body) return new THREE.Mesh(geo, m); const o = new THREE.SkinnedMesh(body.geo, m); o.bind(skel, new THREE.Matrix4()); return o; };
      for (const m of ms) { const o = mesh(m); o.castShadow = true; o.receiveShadow = true; grp.add(o); for (const t of [m.map, m.bumpMap, m.emissiveMap]) if (t) R.initTexture(t); }
      // the web line and the wings too: they are first drawn in the middle of a flight (the wings alone stopped it for 0.4 s)
      for (const o of [this.air.lines[0].mesh, this.air.wings.mesh]) { const m = new THREE.Mesh(geo, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.frustumCulled = false; grp.add(m); if (o.material.map) R.initTexture(o.material.map); }
      grp.add(mesh(auraMaterial())); if (body) R.initTexture(suitUniforms().tMarks.value);
      g.warmCompile(grp, g.scene).then(done, done).then(() => geo.dispose());
    } catch (e) { done(); console.warn('suit warm-up skipped', e); }
  }
  // Rehearse the board, the bike and the Illini Suit once. A first draw uploads meshes and textures and finishes shaders,
  // and the suit rebuilds the body both ways: left to play, the first pull-out would stall 70-110 ms. The title need not
  // wait for that (main.js asks for it at the end of the load): it is done behind it, one thing at a time and well apart,
  // or behind "Getting ready…" when Play is pressed straight away. The sound engine starts there too, if no tap has
  // started it by then: it holds a phone up for 0.2 s or more.
  rehearse() { this.reh = { t: 1.2, todo: [() => { const a = this.g.activities.audio; if (a.ensure) a.ensure(); }, () => this.warm(), () => this.tryRide(), () => this.trySuit(false), () => this.trySuit(true)] }; }
  rehearsal(dt) {
    const R = this.reh, g = this.g, P = g.player;
    if (!(g.state === 'title' || g.arriving) || (R.t -= g.arriving ? 1 : dt) > 0) return;   // (the wardrobe is open, or play is on: the rest waits)
    if (P.obj.parent !== g.scene || this.suit.on || P.boarding || P.riding || (R.todo.length < 3 && !this.warmed)) return;
    R.t = 0.6;
    try { R.todo.shift()(); } catch (e) { console.warn('gadget rehearsal skipped', e); }
    if (!R.todo.length) this.reh = null;
  }
  tryRide() {
    const P = this.g.player, L = [P.board, P.bike, P.glow].filter(Boolean), was = L.map(o => o.visible);
    for (const o of L) o.visible = true;
    try { this.drawPlayer(); } finally { L.forEach((o, i) => { o.visible = was[i]; }); }
  }
  trySuit(boosted) {
    const P = this.g.player, S = this.suit, was = S.boosted; if (!P.char) return;
    try { S.dress(P.char, () => P.chestLens, boosted); this.drawPlayer(); } finally { if (S.on) S.undress(); S.boosted = was; }
  }
  // One picture of the player alone, a step in front of the camera, into the buffer every picture is drawn into first
  // (postfx.js; without that, the screen): the frame that is drawn next takes its place, and that of its shadow map.
  drawPlayer() {
    const { player: { obj: o }, renderer: R, scene, camera: cam, post } = this.g, rt = R.getRenderTarget(), pos = o.position.clone(), vis = o.visible;
    const others = scene.children.filter(c => c.visible && c !== o && !c.isLight);
    cam.getWorldDirection(o.position).multiplyScalar(4).add(cam.position); o.position.y -= 1; o.visible = true;
    for (const c of others) c.visible = false;
    try { R.shadowMap.needsUpdate = true; R.setRenderTarget(post && post.enabled && post.composer ? post.composer.readBuffer : null); R.render(scene, cam); }
    finally { R.setRenderTarget(rt); for (const c of others) c.visible = true; o.position.copy(pos); o.visible = vis; R.shadowMap.needsUpdate = true; }
  }
  // can the suit do things right now?
  canAct() {
    const g = this.g;
    return g.state === 'play' && !(g.interiors && g.interiors.inside) && !g.indoors && !this.cannon.busy && !g.player.sitting && !g.activities.chimeUI && !g.hud.modalOpen && !(g.fun && g.fun.chime && g.fun.chime.on);
  }
  cycleSuit() {
    if (this.tf.busy) return;   // (still coming off)
    if (!this.suit.on) this.setSuit(true);
    else if (!this.suit.boosted) this.setBoosted(true);
    else this.setSuit(false);
  }
  setBoosted(b) {
    const P = this.g.player;
    if (!this.suit.on || !!this.suit.boosted === b) return;
    this.suit.dress(P.char, () => P.chestLens, b); this.air.wings.boosted = b;
    this.tf.suitIn(b, 'boost');
    bus.emit('suit', { on: true, boosted: b });
    if (this.air.mode) { this.air.poser.bind(P.char); this.air.poser.sync(); }
    const p = this.air.mode ? this.air.com : P.pos, y0 = this.air.mode ? p.y - COM : p.y;
    if (b) {
      this.audio.boost(); this.ui.perfect('Boosted!');
      for (let i = 0; i < 34; i++) this.fx.puff('spark', p.x, y0 + 0.2 + Math.random() * 1.7, p.z, { speed: 4.5, up: 0.6, color: i % 3 ? '#ff8a2a' : '#ffd28a' });
      this.fx.ring(p.x, y0 + 0.05, p.z, 4.5, 0.45, '#ff9a40');
      if (!this.air.mode) this.spinT = 0.45;
    } else this.audio.suitOn();
  }
  setSuit(on, boosted = false) {
    const P = this.g.player;
    if (on === this.suit.on) return;
    if (on && !this.suit.ready(P.char)) { if (!this.suitWait) { this.suitWait = true; this.suit.prepare(P.char).then(() => { this.suitWait = false; if (!this.suit.on && this.canAct()) this.setSuit(true, boosted); }); } return; }
    if (on) {
      if (P.boarding) { const r = P.setBoard(false, true); if (r !== 'off') return; }
      if (P.riding) P.setBike(false);
      this.suit.dress(P.char, () => P.chestLens, boosted); this.air.wings.boosted = boosted;
      this.tf.suitIn(boosted);
      this.audio.suitOn();
      const p = P.pos; for (let i = 0; i < 26; i++) this.fx.puff('spark', p.x, p.y + 0.3 + Math.random() * 1.6, p.z, { speed: 3, up: 0.4, color: i % 2 ? '#ffb070' : '#9fe8ff' });
      this.fx.ring(p.x, p.y + 0.05, p.z, 3, 0.4, '#ffd8a0');
      P.waveT = 0; this.spinT = 0.45;
      this.ui.showCard();
      bus.emit('suit', { on: true, boosted });
    } else {
      if (this.air.active && this.air.mode !== 'roof') return;   // not mid-swing
      if (this.tf.busy) return;
      this.audio.suitOff();
      this.tf.suitOff(() => { if (!this.suit.on) return; this.suit.undress(); this.suit.boosted = false; this.air.wings.boosted = false; });
      bus.emit('suit', { on: false, boosted: false });
    }
  }
  ctl(input, camYaw) {
    const C = this.ctlObj, I = input, air = this.air;
    const [ax, ay] = I.axis();
    const fx = Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = Math.sin(camYaw);
    this.wish.set(fx * ay + rx * ax, 0, fz * ay + rz * ax);
    this.g.camera.getWorldDirection(this.camFwd);
    const shift = I.keys.has('ShiftLeft') || I.keys.has('ShiftRight');
    const airborne = air.mode && air.mode !== 'roof' && air.mode !== 'land' && air.mode !== 'wall';   // (Shift is sprint on walls)
    // (the Shift you ran up the wall with is still a run as you come over the top: let go of it, or land, before it swings.
    // It used to throw you off the very roof you had climbed)
    if (!shift || air.mode === 'roof' || !air.mode) this.ranUp = false; else if (air.mode === 'wall') this.ranUp = true;
    // (a race with its own hooks, the balloons of src/fun/swing-rules.js: one button, any of them, from anywhere)
    const race = this.hooks, held = this.mouse.r || this.ui.touch.swing || (race ? shift || this.mouse.l || I.keys.has('Space') : shift && !!airborne && !this.ranUp);
    C.ax = ax; C.ay = ay; C.camYaw = camYaw; C.sprint = I.isSprint();
    C.jump = I.wasPressed('Space'); C.jumpHeld = I.keys.has('Space');
    C.swingHeld = held; C.swingPress = held && !this.prevSwing; this.prevSwing = held;
    C.launch = this.mouse.lPress || this.ui.touch.launch;
    C.dive = I.keys.has('KeyC') || I.keys.has('ControlLeft') || I.keys.has('ControlRight');
    if (race) { C.jump = C.launch = false; race.steer(C, air.mode ? air.com : this.g.player.pos, air.vel); }
    return C;
  }
  playerUpdate(orig, dt, input, camYaw, ext) {
    this.g.player.camY = undefined;   // (the walk's steady eye height, set again below if it is the walk that moves you: camera.js)
    const P = this.g.player, air = this.air;
    const can = this.suit.on && this.canAct();
    const C = this.ctl(input, camYaw);
    air.easeCam(dt);
    if (!can) { C.swingPress = C.launch = false; if (!this.cannon.busy) C.swingHeld = false; }
    // up on a roof the suit walks its own way; without the suit it is the ordinary moves on foot (onfoot.js), and back
    if (air.mode === 'roof' && !this.suit.on && !this.tf.busy && !this.cannon.busy && !P.boarding) this.toFeet();
    else if (can && !air.mode && !P.boarding && !P.riding && P.onGround && P.pos.y > 2.5 && !(this.g.interiors && this.g.interiors.inside)) { air.take(); air.setMode('roof'); this.last.copy(P.pos); }
    if (air.mode) {
      // someone moved the player (a teleport, a quest, a door), or the hoverboard came out: hand back
      if (air.mode !== 'hidden' && air.mode !== 'puppet' && P.pos.distanceToSquared(this.last) > 4) { air.com.set(P.pos.x, COM, P.pos.z); air.vel.set(0, 0, 0); air.toGround(); }
      else if (P.boarding) { this.toBoard(); }
      else if (this.g.interiors && this.g.interiors.inside) { air.com.y = COM; air.toGround(); }
      else {
        if (P.riding) P.setBike(false);
        const r = air.update(dt, C);
        this.last.copy(P.pos);
        return r;
      }
    }
    if (can && !P.boarding && !P.riding && !(P.stun > 0)) {   // (not while held still: a race countdown, a knock)
      if (C.jump && P.onGround) { input.pressed.delete('Space'); air.jump(this.suit.boosted ? 15 : 10.5); const r = air.update(dt, C); this.last.copy(P.pos); return r; }
      if (C.swingPress || (this.hooks && C.swingHeld)) { air.swingFromGround(C); const r = air.update(dt, C); this.last.copy(P.pos); return r; }
      if (C.launch && this.target) { air.take(); air.pointLaunch(this.target); const r = air.update(dt, C); this.last.copy(P.pos); return r; }
    }
    const b = P.boost, BM = 2.8;   // Boosted on foot: about 20 m/s flat out (the suit alone: x1.55)
    if (can && !P.boarding && !P.riding) {
      P.boost = b * (this.suit.boosted ? BM : 1.55);
      // Boosted takes off like a sprinter: extra push toward its top speed on top of the player's own acceleration
      const m = Math.min(1, Math.hypot(C.ax, C.ay));
      if (this.suit.boosted && m > 0.02 && P.onGround && !(P.stun > 0)) { const want = (C.sprint ? 7 : 3) * P.boost * m; if (P.speed < want) P.speed = Math.min(want, P.speed + 30 * dt); }
    }
    const r = orig(dt, input, camYaw, ext);
    P.boost = b;
    // sprinting into a building in the suit: run up the wall
    if (can && !P.boarding && !P.riding && !(P.stun > 0) && C.sprint && P.speed > 5 && Math.hypot(this.wish.x, this.wish.z) > 0.5) {
      const d = new THREE.Vector3(Math.sin(P.facing), 0, -Math.cos(P.facing)), o = new THREE.Vector3(P.pos.x, P.pos.y + 1.0, P.pos.z);
      const hit = this.sky.ray(o, d, 0.85);
      if (hit && Math.abs(hit.n.y) < 0.3 && hit.top > 3.5 && -(hit.n.x * d.x + hit.n.z * d.z) > 0.6) air.wallRun([hit.n.x, hit.n.z], hit.top, P.speed + 4);
    }
    if (this.spinT > 0) {   // a quick spin as the suit goes on
      this.spinT -= dt; this.spinA = (this.spinA || 0) + dt * 28 * Math.max(0, this.spinT / 0.45);
      P.obj.rotation.y += this.spinA; if (this.spinT <= 0) this.spinA = 0;
    }
    this.last.copy(P.pos);
    return r;
  }
  toFeet() {
    const P = this.g.player, A = this.air, y = A.com.y - COM, f = P.foot.floor(A.com.x, A.com.z, y, 0.6); if (Math.abs(f - y) > 0.6) return false;
    A.toGround(); P.pos.y = f; P.obj.position.copy(P.pos); P.foot.sync(); this.last.copy(P.pos); return true;
  }
  // the hoverboard came out in mid-air: it takes over where you are
  toBoard() {
    const P = this.g.player, air = this.air;
    for (const l of air.lines) l.release();
    P.pos.set(air.com.x, air.com.y - COM, air.com.z); P.vy = air.vel.y; P.bvel.set(air.vel.x, 0, air.vel.z); P.speed = Math.hypot(air.vel.x, air.vel.z);
    P.facing = air.facing; P.obj.rotation.set(0, Math.PI - P.facing, 0); P.leanG.quaternion.identity(); P.leanG.position.set(0, 0, 0);
    air.mode = null; air.flip = null; air.landing = null; air.cam.follow = 1; air.slip.set(0, 0, 0);
  }
  // after the player and camera moved
  update(dt) {
    const g = this.g, I = g.input, air = this.air;
    if (this.reh) this.rehearsal(dt);
    if (g.state === 'play') {
      // K (or Cannon on the travel dock): the pocket cannon out, or (in it, aiming) climb out and pack it up
      if (I.wasPressed('KeyK') && !g.activities.chimeUI && !(g.fun && ((g.fun.chime && g.fun.chime.on) || (g.fun.races && g.fun.races.run)))) {
        const st = this.cannon.st;
        if (st && st.kind === 'aim' && st.phase === 'aim') this.cannon.climbOut(); else if (!st) this.cannon.pullOut();
      }
      if (I.wasPressed('KeyR') && !(g.fun && g.fun.busy && g.fun.busy()) && !this.cannon.busy && !g.activities.chimeUI && !(g.interiors && g.interiors.inside)) this.cycleSuit();
      // what a point launch would reach
      this.tgT -= dt;
      if (this.suit.on && !this.hooks && this.canAct() && !g.player.boarding && !g.player.riding && (!air.mode || air.mode === 'air' || air.mode === 'roof' || air.mode === 'swing')) {
        if (this.tgT <= 0) {
          this.tgT = 0.08;
          const com = air.mode ? air.com : new THREE.Vector3(g.player.pos.x, g.player.pos.y + COM, g.player.pos.z);
          const t = findTarget(this.sky, g.camera, com);
          this.target = t && t.p.distanceTo(com) > 5 && t.p.y > com.y - COM + 1.5 ? t : null;
        }
      } else this.target = null;
      this.cannon.update(dt);
      air.lateUpdate(dt);
    }
    // Boosted energy: the clock, and the glow fades in once the suit has finished sweeping on (out with it coming off)
    BOOST.uBT.value += dt;
    const bk = this.suit.on && this.suit.boosted && !this.tf.st ? 1 : 0;
    BOOST.uBK.value += (bk - BOOST.uBK.value) * Math.min(1, dt * (bk ? 2.5 : 10));
    // Boosted on foot at a run: an afterglow streak and embers off the feet
    const Pl = g.player;
    if (bk && !air.mode && Pl.onGround && !Pl.riding && !Pl.boarding && Pl.speed > 9 && Pl.char) {
      this.streakT = (this.streakT || 0) - dt;
      if (this.streakT <= 0) {
        this.streakT = 0.012; const C = Pl.char, v = this._ev || (this._ev = new THREE.Vector3());
        const k = Math.min(1, (Pl.speed - 9) / 9), h = 0.35 + Math.random() * 1.15;   // a ribbon of afterglow, ankle to shoulder
        this.fx.puff('flash', Pl.pos.x, Pl.pos.y + h, Pl.pos.z, { life: 0.22, size: 0.42, grow: -1.4, alpha: 0.3 + 0.25 * k, color: Math.random() < 0.75 ? '#ff7a1a' : '#ffc27a' });
        const f = C.legs[(Math.random() * C.legs.length) | 0].foot; f.getWorldPosition(v);
        this.fx.puff('spark', v.x, v.y + 0.05, v.z, { speed: 1.2, up: 0.5, life: 0.4, size: 0.16, color: Math.random() < 0.6 ? '#ff8a2a' : '#ffe0a0' });
      }
    }
    // Boosted: an ember trail off the hands and feet at speed
    if (this.suit.on && this.suit.boosted && air.active && air.speedG > 15 && g.player.char) {
      this.emberT = (this.emberT || 0) - dt;
      if (this.emberT <= 0) {
        this.emberT = 0.03; const C = g.player.char, v = new THREE.Vector3();
        const pts = [...C.arms.map(a => a.el), ...C.legs.map(l => l.foot)];
        const o = pts[(Math.random() * pts.length) | 0]; o.getWorldPosition(v);
        this.fx.puff('spark', v.x, v.y, v.z, { speed: 0.4, up: 0.1, life: 0.45, size: 0.22, rise: -1, color: Math.random() < 0.7 ? '#ff8a2a' : '#ffd28a' });
      }
    }
    this.suit.tidy();
    this.tf.update(dt);
    const sp = air.active && air.mode !== 'hidden' && air.mode !== 'puppet' ? air.speedG : 0;
    const runK = bk && !air.mode && Pl.onGround ? smooth(12, 20, Pl.speed) * 0.7 : 0;   // (speed lines at a Boosted run too)
    this.fx.update(dt, air.mode === 'guided' ? 0.9 : Math.max(runK, smooth(22, 46, sp)));
    this.audio.wind(air.mode === 'guided' ? 0.85 : smooth(5, 50, sp));
    this.ui.update(dt);
    this.mouse.lPress = false; this.ui.touch.launch = false;
  }
}
