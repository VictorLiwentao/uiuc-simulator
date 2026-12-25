// Quest-giver students: a Character (one of the realistic people) standing on campus with a bobbing "!" (quest
// available) or "?" (come back to me) marker. They idle in motion capture and do their own thing (a call, music, a
// chat) until you come close; then they turn to face you; whoever you have helped waves when you pass. Hidden when far away.
import * as THREE from 'three';
import { Character, waveArm, footDims } from '../player.js';
import { plantFeet } from '../footing.js';

const NEAR = 30;    // the full mesh within this distance
const FAR = 110;    // lighter ones out to here, the lightest past 60 m (the marker carries further still)
const SHADOW = 20;  // cast shadows within this distance
const MARK_ALL = 40;   // [m] within this every '!' shows; further off the two nearest only
const WAVE = 14;    // see you coming, and wave, from here (once you have helped them)

export class NPC {
  constructor(fun, def) {
    this.fun = fun; this.def = def; this.id = def.id; this.name = def.name; this.role = def.role; this.voice = def.voice || 1;
    this.x = def.x; this.z = def.z; this.yaw0 = def.yaw ?? 0; this.yaw = this.yaw0;
    this.obj = new THREE.Group(); this.obj.name = 'npc'; this.obj.visible = false;
    this.obj.position.set(this.x, 0, this.z);
    this.char = null; // built the first time the player comes near
    this.marker = fun.fx.marker('!'); this.marker.position.set(this.x, 2.05, this.z); this.marker.visible = false; fun.g.scene.add(this.marker); // shown once play starts (not in the title flyover)
    fun.g.scene.add(this.obj);
    this.t = Math.random() * 10; this.waveT = 0; this.greeted = false; this.shadow = null; this.mark = '!';
    this.up = def.up || 0; this.tall = def.tall || 2.05;   // (standing on something this high; the marker's height over the feet)
    this.block();
  }
  // stand in people's way, here (June of Orientation moves about: orient/june.js)
  block() {
    const C = this.fun.g.collision; if (!C.addCircle) return;
    if (this.cid != null) C.remove(this.cid); C.polys[this.cid = C.addCircle(this.x, this.z, this.def.r || 0.32, this.up || 1.8)].bare = !this.up;   // (bare: contact.js shades the shoes)
  }
  build() {
    this.char = new Character(this.def.look);
    this.char.root.name = 'npc-body';
    this.obj.add(this.char.root);
    // (someone whose data is still on its way gets a new body when it comes: dressed then, or the costume would go with the old one)
    const dress = () => { if (this.def.prop) this.def.prop(this.char, THREE); this.shadow = null; };
    this.char.onBuild = dress; if (!this.char.wanting) dress();
  }
  setMark(k) { this.mark = k; if (k) this.marker.setKind(this.goal && k === '!' ? 'goal' : k); }
  update(dt, P, doneHere) {
    const d = Math.hypot(P.x - this.x, P.z - this.z);
    const vis = d < FAR, near = d < NEAR;
    this.obj.visible = vis; this.dist = d;
    // markers read from much further away than the body
    // (a row of them says nothing: the two nearest, whoever is within MARK_ALL, and the one the compass points at, in orange)
    const F = this.fun, T = F.g.tracker && F.g.tracker.cur, goal = !!T && Math.hypot(T.x - this.x, T.z - this.z) < 2.5; if (goal !== !!this.goal) { this.goal = goal; this.setMark(this.mark); }
    if (this.mark && !this.hidden) F.markNear(d);
    this.markK = Math.max(0, Math.min(1, (this.markK || 0) + (goal || d < MARK_ALL || d <= F.markD + 0.5 ? dt : -dt) * 2.5));
    this.marker.visible = !!this.mark && d < 260 && !this.hidden && !F.had && this.markK > 0.02;   // (not while a game has your hands)
    this.marker.position.y = this.up + this.tall + Math.abs(Math.sin(this.fun.t * 3.2 + this.x)) * 0.18; // a Nintendo bounce
    this.marker.material.opacity = this.markK; if (!vis) return d;
    if (!this.char) {
      this.build();
      // compile the new body's shaders in the background and show it once they are done (a few frames, at the edge of
      // view): drawn straight away, the frame waited for them (~50 ms at the start of play)
      const g = this.fun.g;
      if (g.warmCompile) { const done = () => { this.warming = null; }; this.warming = g.warmCompile(this.char.root).then(done, done); }
    }
    if (this.warming) { this.obj.visible = false; return d; }
    this.char.setLod(near ? 0 : d < 60 ? 1 : 2);
    this.t += dt; this.near = near;
    const sh = d < SHADOW; if (sh !== this.shadow) { this.shadow = sh; this.char.root.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
    // someone you have helped waves whenever you pass, however you travel
    if (doneHere && d < WAVE && !this.greeted && !this.fun.dlg.on) { this.greeted = true; this.waveT = 2; }
    if (d > WAVE + 12) this.greeted = false;
    this.animate(dt, d, P, doneHere);
    this.marker.material.opacity = this.markK * Math.min(1, Math.max(0.3, (d - 1.8) / 2.5));
    return d;
  }
  // how they stand and what they do, each frame they are in sight (a character of src/folk may have its own)
  animate(dt, d, P) {
    // face the player when close, otherwise drift back to the home heading
    const want = d < 7 ? Math.atan2(P.x - this.x, P.z - this.z) : this.yaw0;
    let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 4);
    this.obj.rotation.y = this.yaw;
    const S = this.fun.g.surface; if (S) this.obj.position.y = S.stand(this.x, this.z, Math.sin(this.yaw), Math.cos(this.yaw));   // on the ground as drawn
    // their own thing while nobody is near; full attention (and their idle) when you walk up
    if (this.char.isAvatar) this.char.setAct(d > 8 && !this.waveT ? this.def.act : null);
    this.char.pose(0, 0, this.t + this.id.length);
    if (!this.char.isAvatar) {
      // idle personality for the stylised figure: a little head turn and weight shift
      this.char.head.rotation.y = Math.sin(this.t * 0.6 + this.x) * 0.25 * (d < 7 ? 0.2 : 1);
      this.char.hips.rotation.z = Math.sin(this.t * 0.9) * 0.02;
    } else if (d < 7) {
      // look at you: the head turns the rest of the way (the body is already turning)
      let hy = Math.atan2(P.x - this.x, P.z - this.z) - this.yaw; hy = Math.atan2(Math.sin(hy), Math.cos(hy));
      this.char.head.rotateY(Math.max(-0.7, Math.min(0.7, hy)) * 0.8);
    }
    if (this.def.idle) this.def.idle(this.char, this.t);
    if (this.waveT > 0) { this.waveT -= dt; waveArm(this.char, Math.max(0, this.waveT)); }
    if (S && this.near && !this.up) plantFeet(this.char, footDims(this.char), S, this.feet || (this.feet = new Float32Array(2)));
  }
}

// Looks: indices into LOOKS (skin, hair, top, bottom, style 0 hoodie / 1 tee / 2 blazer, hairStyle 0 short / 1 long / 2 bun / 3 cap),
// then any of the newer keys (body, face, lower, shoes, extra, bag, or a different style / hairStyle) in `more`
export const look = (skin, hair, top, bottom, style, hairStyle, backpack = false, more = {}) => ({ skin, hair, top, bottom, style, hairStyle, backpack, bag: backpack ? 1 : 0, ...more });
