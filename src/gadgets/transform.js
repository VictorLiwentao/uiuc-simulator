// Transforms for the hoverboard and the Illini Suit (the pocket cannon unfolds on its own, see launcher.js).
//   · Hoverboard (V): a slim capsule drops from your hand to your feet and bursts; two seams of light race out to the
//     nose and the tail, and the board exists only behind them. Then the pads ignite and the beams flare. Stepping off
//     runs it backwards where the board was left: the seams close in to the middle, and the capsule flies back up to your
//     hand.
//   · Illini Suit (R): at a flash from the chest your body becomes a glowing wireframe hologram, and the real suit
//     sweeps out from the emblem over it, with a bright seam at the edge. Boosted sweeps out again in orange. Taking it
//     off pulls the suit back into the emblem, and your clothes come back.
// Both use one small shader patch on the board's and the suit's own materials (patchReveal): a reveal front (a distance
// from a point, or along the board's length), a glowing band at the front and, for the suit, the hologram beyond it.
// When nothing is transforming the front is far away, and the materials look exactly as they did before.
import * as THREE from 'three';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeIO = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const FAR = 1e4;

function revealUniforms(col) {
  return { uRev: { value: FAR }, uRevO: { value: new THREE.Vector3() }, uRevD: { value: new THREE.Vector3(0, 0, 1) }, uRevCol: { value: new THREE.Color(col) }, uRevK: { value: 0 }, uRevB: { value: 0.05 }, uRevH: { value: 0 } };
}
// axis: the front runs along uRevD from uRevO both ways and nothing past it is drawn (the board); otherwise the front is
// a sphere round uRevO and past it is the hologram (the suit; uRevH fades the hologram in)
export function patchReveal(m, U, axis) {
  if (!m || m.userData.rev) return;
  m.userData.rev = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRevW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRevW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRevW; uniform float uRev, uRevK, uRevB, uRevH; uniform vec3 uRevO, uRevD, uRevCol;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${axis ? `float revF = uRev - abs(dot(vRevW - uRevO, uRevD)); if (revF < 0.0) discard;` : `float revF = uRev - length(vRevW - uRevO);`}`)
      .replace('#include <dithering_fragment>', `${axis ? '' : `if (revF < 0.0) {
  vec3 gq = abs(fract(vRevW * 13.0) - 0.5); float ln = 1.0 - smoothstep(0.0, 0.075, min(min(gq.x, gq.y), gq.z));
  vec3 holo = mix(vec3(0.012, 0.03, 0.07), uRevCol * 2.4, ln * 0.9) + uRevCol * (0.1 + 0.08 * sin(vRevW.y * 40.0));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, holo, uRevH); gl_FragColor.a = max(gl_FragColor.a, uRevH);
}`}
gl_FragColor.rgb += uRevCol * exp(-revF * revF / (uRevB * uRevB)) * uRevK;
#include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + (axis ? '|revA' : '|revR');
  m.needsUpdate = true;
}

function capsule(col) {
  const g = new THREE.Group(); g.name = 'transform-capsule';
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 12), new THREE.MeshStandardMaterial({ color: '#1c2738', metalness: 0.75, roughness: 0.3 }));
  body.rotation.z = Math.PI / 2; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.035, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(3), toneMapped: false }));
  band.rotation.z = Math.PI / 2; g.add(band);
  g.visible = false;
  return g;
}

export class Transforms {
  constructor(H) {
    this.H = H; this.g = H.g; const P = this.g.player;
    // ---- hoverboard
    this.BU = revealUniforms('#6bdcff'); this.BU.uRevB.value = 0.05;
    this.cap = capsule('#6bdcff'); this.g.scene.add(this.cap);
    this.bt = null;                                   // { dir: 1 in | -1 out, t, ... }
    const board = P.board;
    board.traverse(o => { if (o.isMesh && o.material && o !== board.userData.beams) patchReveal(o.material, this.BU, true); });
    const setBoard = P.setBoard.bind(P), dismount = P.dismount.bind(P);
    P.setBoard = (on, snap) => { const was = P.boarding; const r = setBoard(on, snap); if (on && !was && P.boarding) this.boardIn(); return r; };
    P.dismount = (snap) => { const was = P.boarding; dismount(snap); if (was) this.boardOut(); };
    // ---- suit
    this.SU = revealUniforms('#58e0ff');
    this.st = null;                                   // { kind: 'on' | 'boost' | 'off', t, done? }
    this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
  }
  // ---------------------------------------------------------------- hoverboard
  boardIn() {
    const P = this.g.player, b = P.board;
    if (this.bt && this.bt.dir < 0) this.restoreBoard();
    const fa = P.facing;
    this.bt = { dir: 1, t: 0, from: new THREE.Vector3(P.pos.x + Math.cos(fa) * 0.3, P.pos.y + 1.25, P.pos.z + Math.sin(fa) * 0.3) };
    this.BU.uRev.value = -1; this.BU.uRevK.value = 0;
    b.userData.lens && (b.userData.lens.visible = false);
    this.H.audio.toss();
  }
  boardOut() {
    const P = this.g.player, b = P.board, sc = this.g.scene;
    if (this.bt && this.bt.dir > 0) this.bt = null;
    // leave the board where it was (in the world) while it folds away
    this.saved = { pos: b.position.clone(), quat: b.quaternion.clone(), scale: b.scale.clone(), parent: b.parent };
    b.updateMatrixWorld(true); sc.attach(b); b.visible = true;
    this.bt = { dir: -1, t: 0 };
    this.BU.uRev.value = 0.86;
    this.H.audio.packUp();
  }
  restoreBoard() {
    const P = this.g.player, b = P.board, s = this.saved;
    if (s && b.parent !== s.parent) { s.parent.add(b); b.position.copy(s.pos); b.quaternion.copy(s.quat); b.scale.copy(s.scale); }
    b.visible = P.boarding; this.saved = null;
    this.BU.uRev.value = FAR; this.BU.uRevK.value = 0; this.cap.visible = false;
    if (b.userData.lens) b.userData.lens.visible = true;
  }
  stepBoard(dt) {
    const k = this.bt, P = this.g.player, b = P.board, H = this.H, U = this.BU; k.t += dt;
    b.updateMatrixWorld(true);
    const O = U.uRevO.value.setFromMatrixPosition(b.matrixWorld), D = U.uRevD.value.set(0, 0, 1).transformDirection(b.matrixWorld);
    const ends = (s) => { for (const sd of [1, -1]) if (Math.random() < dt * 24) { const p = this._v.copy(O).addScaledVector(D, s * sd); H.fx.puff('spark', p.x, p.y, p.z, { speed: 1.4, up: 0.3, life: 0.3, size: 0.12, color: Math.random() < 0.5 ? '#9fe8ff' : '#ffffff' }); } };
    if (k.dir > 0) {
      const TD = 0.18, TR = 0.44;
      if (!P.boarding) { this.bt = null; this.restoreBoard(); return; }
      if (k.t < TD) {   // the capsule drops to your feet
        const u = k.t / TD, c = this.cap; c.visible = true;
        c.position.lerpVectors(k.from, O, u * u); c.rotation.set(0, -P.facing, u * 8);
        U.uRev.value = -1; this.dimBoard(0);
        return;
      }
      if (!k.burst) { k.burst = true; this.cap.visible = false; H.fx.ring(O.x, O.y - 0.1, O.z, 1.6, 0.35, '#9fe8ff'); H.fx.burst('spark', O.x, O.y, O.z, 14, { speed: 3, up: 0.4, color: '#bff4ff' }); H.audio.open(0.35); }
      const u = clamp((k.t - TD) / TR, 0, 1), s = 0.86 * easeOut(u);
      U.uRev.value = s; U.uRevK.value = 5; ends(s);
      this.dimBoard(clamp((u - 0.55) / 0.45, 0, 1));
      if (u >= 1) {
        if (!k.lit) { k.lit = true; H.fx.ring(O.x, O.y - 0.15, O.z, 2.2, 0.4, '#6bdcff'); }
        U.uRevK.value = Math.max(0, 5 - (k.t - TD - TR) * 25);
        if (U.uRevK.value <= 0) { this.bt = null; this.restoreBoard(); }
      }
      return;
    }
    // stepping off: the seams close in, then the capsule flies home
    const TC = 0.3, TF = 0.3;
    if (k.t < TC) { const s = 0.86 * (1 - easeIO(k.t / TC)); U.uRev.value = Math.max(0.001, s); U.uRevK.value = 5; ends(s); this.dimBoard(1 - k.t / TC); return; }
    if (!k.closed) {
      k.closed = true; U.uRev.value = -1; b.visible = false;
      H.fx.burst('spark', O.x, O.y, O.z, 10, { speed: 2, up: 0.5, color: '#bff4ff' });
      k.from = O.clone(); this.cap.visible = true;
    }
    const u = clamp((k.t - TC) / TF, 0, 1), fa = P.facing;
    const to = this._v.set(P.pos.x + Math.cos(fa) * 0.3, P.pos.y + 1.15, P.pos.z + Math.sin(fa) * 0.3);
    this.cap.position.lerpVectors(k.from, to, easeIO(u)); this.cap.position.y += Math.sin(Math.PI * u) * 0.5; this.cap.rotation.set(0, -fa, u * 9);
    if (u >= 1) { this.bt = null; this.restoreBoard(); H.audio.plunk(); }
  }
  // the pads and beams (and the glow on the ground) come up with k
  dimBoard(k) {
    const P = this.g.player, u = P.board.userData;
    if (u.beamM) u.beamM.opacity *= k;
    if (u.emisM) u.emisM.color.multiplyScalar(0.25 + 0.75 * k);
    if (P.glow) P.glow.visible = P.glow.visible && k > 0.05;
  }
  // ---------------------------------------------------------------- suit
  // after the suit (or Boosted) went on: patch its materials and sweep it out from the chest
  suitIn(boosted, kind = 'on') {
    const S = this.H.suit, M = boosted ? S.MB : S.M; if (!M) return;
    for (const m of Object.values(M)) patchReveal(m, this.SU, false);
    this.SU.uRevCol.value.set(boosted ? '#ff8a2a' : '#58e0ff');
    this.st = { kind, t: 0 };
    this.SU.uRev.value = 0; this.SU.uRevK.value = 4; this.SU.uRevH.value = 1;
  }
  // taking it off: pull the suit back into the chest, then fin() (puts the clothes back)
  suitOff(fin) {
    const S = this.H.suit, M = S.boosted ? S.MB : S.M;
    if (M) for (const m of Object.values(M)) patchReveal(m, this.SU, false);
    this.SU.uRevCol.value.set(S.boosted ? '#ff8a2a' : '#58e0ff');
    this.st = { kind: 'off', t: 0, fin };
  }
  get busy() { return !!(this.st && this.st.kind === 'off'); }
  chest(out) { const C = this.g.player.char; if (C && C.chest) return C.chest.getWorldPosition(out); const P = this.g.player.pos; return out.set(P.x, P.y + 1.25, P.z); }
  stepSuit(dt) {
    const s = this.st, U = this.SU, H = this.H; s.t += dt;
    const c = this.chest(U.uRevO.value);
    if (s.kind === 'off') {
      const T = 0.5, u = clamp(s.t / T, 0, 1);
      U.uRev.value = 1.5 * (1 - easeIO(u)); U.uRevK.value = 4; U.uRevH.value = clamp(u * 3, 0, 1);
      if (u >= 1) {
        this.st = null; U.uRev.value = FAR; U.uRevK.value = 0;
        H.fx.burst('spark', c.x, c.y, c.z, 18, { speed: 2.6, up: 0.4, color: '#bff4ff' });
        s.fin && s.fin();
      }
      return;
    }
    // a beat as a hologram first, then the sweep (slow off the chest, quick down the limbs)
    const hold = s.kind === 'boost' ? 0.1 : 0.2, T = s.kind === 'boost' ? 0.6 : 0.85, u = clamp((s.t - hold) / T, 0, 1);
    U.uRev.value = 0.02 + 1.5 * easeIO(u); U.uRevK.value = 4 * (1 - u * 0.4);
    if (u >= 1 && s.t < hold + T) return;
    if (Math.random() < dt * 14) {   // a few sparks off the seam
      const a = Math.random() * 6.283, r = U.uRev.value * 0.8;
      H.fx.puff('spark', c.x + Math.cos(a) * r * 0.5, c.y + (Math.random() - 0.5) * r * 1.6, c.z + Math.sin(a) * r * 0.5, { speed: 0.8, up: 0.2, life: 0.3, size: 0.1, color: s.kind === 'boost' ? '#ffb070' : '#bff4ff' });
    }
    if (u >= 1) { this.st = null; U.uRev.value = FAR; U.uRevK.value = 0; U.uRevH.value = 0; }
  }
  // per frame, after the player (so the board's pads can be dimmed over what the player set)
  update(dt) {
    if (this.bt) this.stepBoard(dt);
    if (this.st) this.stepSuit(dt);
  }
}
