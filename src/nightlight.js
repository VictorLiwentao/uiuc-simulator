// After dark: the player's light (a clip-on light on foot, a headlight on the bike and on the hoverboard), a soft light
// around the player so they stay readable from the camera, and the campus lamps nearest the player lighting the
// ground around them.
//
// Real three.js lights, all created at load and only ever dimmed: adding or removing a light (or turning its shadow
// on or off) recompiles every material, so the count never changes. Per tier:
//   · every tier: the light's beam (a spotlight) and the soft light (a small point light), about +5% frame time;
//   · Medium and High: the 3 / 4 lamps nearest the player also light the ground, walls and people around them;
//   · High on a computer: the beam casts shadows, but only renders them while it is on.
// L (or the Light button on phones) turns it on and off; "Auto" also turns it on at dusk and off at dawn.
import * as THREE from 'three';
import { U } from './env.js';
import { isTouch } from './config.js';

const BEAM = new THREE.Color('#fff1dc');   // a warm-white LED
const LAMP = new THREE.Color('#ffc485');   // the acorn globes' warm light
const FILL = new THREE.Color('#dfe6ff');   // a cool, soft fill
// the phone button (it sits in the touch-button grid, see input.js): shown once it gets dark, lit while the light is on
const CSS = `
#tbtns .tb[data-role="light"] { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding: 0; font-size: 11.5px; letter-spacing: .02em; color: #f4ead8; transition: opacity .5s, background .2s, color .2s, border-color .2s, box-shadow .2s; }
#tbtns .tb[data-role="light"] svg { width: 22px; height: 22px; }
#tbtns .tb[data-role="light"].lit { background: rgba(255,228,176,.94); color: #0d1a30; border-color: #ffe4b0; box-shadow: 0 0 18px rgba(255,214,140,.7); }
#tbtns .tb[data-role="light"].day { opacity: 0; pointer-events: none; }
`;
const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// per way of travelling: how far ahead the beam's centre lands (m), cone half-angle, penumbra, falloff, strength, reach.
// A light carried low meets the ground ahead at a grazing angle (little light lands there), so the cone's core aims well
// ahead and the ground at your feet only gets its soft edge; walls, people and trees facing you catch it fully.
export const MOUNT = {
  foot: { aim: 11, angle: 0.52, pen: 0.6, decay: 1, I: 55, reach: 34 },
  bike: { aim: 15, angle: 0.44, pen: 0.6, decay: 1, I: 110, reach: 46 },
  board: { aim: 15, angle: 0.48, pen: 0.6, decay: 1, I: 110, reach: 46 },
};

// A faint shaft of light from the lens (additive, fades along its length, at its edges and near the ground). Barely
// there on a clear night; it shows up in fog, rain and snow, as a real beam does.
function beamMesh() {
  const L = 11, g = new THREE.CylinderGeometry(0.03, 1, L, 24, 8, true);
  g.translate(0, -L / 2, 0); g.rotateX(-Math.PI / 2);           // apex at the origin, opening along +z
  const m = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uCol: { value: BEAM.clone() }, uGround: { value: 0 }, uL: { value: L } },
    vertexShader: `uniform float uL; varying float vT; varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vT = position.z / uL; vY = w.y; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uI; uniform vec3 uCol; uniform float uGround; varying float vT; varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        float t = clamp(vT, 0.0, 1.0);                 // (pow of a negative is NaN, and bloom would smear it)
        float a = pow(1.0 - t, 1.7) * smoothstep(0.0, 0.06, t);
        float f = abs(dot(normalize(vN + 1e-5), normalize(vV + 1e-5))); a *= f * f;
        a *= smoothstep(0.0, 0.9, vY - uGround);
        gl_FragColor = vec4(uCol * a * uI, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // add colour only; alpha marks the sky for the post pass and must survive
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'flashlight-beam'; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;
  return mesh;
}

export class NightLight {
  constructor(game) {
    this.g = game;
    const q = game.quality.key, scene = game.scene;
    this.auto = localStorage.getItem('uiuc.lightauto') !== '0';
    this.on = false; this.k = 0; this.dark = null; this.tipPending = false;
    // the beam
    const s = this.spot = new THREE.SpotLight(BEAM, 0, 30, 0.44, 0.8, 1.25);
    s.name = 'flashlight';
    this.shadows = q === 'high' && !isTouch;
    if (this.shadows) {
      s.castShadow = true; s.shadow.mapSize.set(1024, 1024);
      s.shadow.camera.near = 0.3; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03;
      s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;   // render once so the map exists
    }
    scene.add(s, s.target);
    this.beam = beamMesh(); scene.add(this.beam);
    // the soft light around the player
    this.fill = new THREE.PointLight(FILL, 0, 12, 2); this.fill.name = 'player-fill'; scene.add(this.fill);
    // lamps that light their surroundings (nearest few to the player)
    this.lampN = q === 'low' ? 0 : q === 'medium' ? (isTouch ? 2 : 3) : 4;
    this.lamps = [];
    for (let i = 0; i < this.lampN; i++) { const l = new THREE.PointLight(LAMP, 0, 22, 2); l.name = 'lamp-light'; scene.add(l); this.lamps.push({ l, id: -1 }); }
    this.lampPts = game.world.props.lamp.map(p => [p[0] / 10, p[1] / 10]);
    this.lampT = 0; this.near = [];
    this._o = new THREE.Vector3(); this._d = new THREE.Vector3();
    // the player's chest light (foot); the bike and board carry their own lens
    const P = game.player;
    this.lens = { foot: P.chestLens, bike: P.bike.userData.lens, board: P.board.userData.lens };
    this.btn = game.input.touchRoot ? game.input.touchRoot.querySelector('[data-role="light"]') : null;
    if (this.btn) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    this.btnState = '';
  }

  setAuto(on) { this.auto = on; localStorage.setItem('uiuc.lightauto', on ? '1' : '0'); if (on && this.dark !== null) this.set(this.dark); }
  set(on, sound = false) {
    if (on === this.on) return;
    this.on = on;
    const a = sound && this.g.activities && this.g.activities.audio;
    if (a) { a.blip(on ? 2300 : 1700, 0.022, 'square', 0.035); setTimeout(() => a.blip(on ? 3100 : 1300, 0.02, 'square', 0.025), 45); }
  }
  toggle() {
    this.set(!this.on, true);
    if (this.g.travel) this.g.travel.learn('light');
  }
  // the key shows in the control line once it is dark (or while the light is on)
  showKey() { return this.on || U.uNight.value > 0.3; }

  update(dt) {
    const g = this.g, P = g.player, night = U.uNight.value, nv = g.env.nv || { fill: 1 };
    if (g.state === 'play' && g.input.wasPressed('KeyL')) this.toggle();
    // dusk and dawn (with a little hysteresis so it doesn't flicker at the threshold)
    const dark = this.dark ? night > 0.42 : night > 0.6;
    if (dark !== this.dark) {
      const first = this.dark === null; this.dark = dark;
      if (this.auto) { this.set(dark, !first && g.state === 'play'); if (dark) this.tipPending = true; }
    }
    if (this.tipPending && g.state === 'play' && this.on && g.travel && !g.travel.tip) {
      this.tipPending = false;
      if (!g.travel.learned.has('light')) g.travel.coach('light');
    }
    // (on the title screen the player stands unseen at the start point: keep the light off there)
    this.k += ((this.on && g.state !== 'title' ? 1 : 0) - this.k) * Math.min(1, dt * 14);
    if (this.btn) {
      const st = (this.on ? 'lit' : '') + (this.showKey() ? '' : ' day');
      if (st !== this.btnState) { this.btnState = st; this.btn.className = 'tb ' + st; }
    }
    const k = this.k, mode = P.boarding ? 'board' : P.riding ? 'bike' : 'foot', M = MOUNT[mode];

    // ---- the beam, from whichever lens is in use, along the way the player faces, aimed at the ground ahead
    this.lens.foot = P.chestLens;   // rebuilt when the player changes clothes
    for (const m in this.lens) if (this.lens[m]) this.lens[m].userData.lamp = m === mode ? k : 0;
    const lens = this.lens[mode], o = this._o, d = this._d;
    if (lens) { lens.updateWorldMatrix(true, false); lens.getWorldPosition(o); }
    else o.set(P.pos.x, P.pos.y + 1.3, P.pos.z);
    const fx = Math.sin(P.facing), fz = -Math.cos(P.facing);
    const ground = mode === 'board' ? P.surfY : 0, h = Math.max(0.3, o.y - ground);
    d.set(fx * M.aim, -Math.min(h, 30), fz * M.aim).normalize();       // high on the board it points down, like a searchlight
    const s = this.spot, lit = k > 0.005;
    s.visible = true; // never toggled (that would recompile every material); dark by intensity
    s.intensity = lit ? M.I * k : 0;
    s.angle = M.angle; s.penumbra = M.pen; s.decay = M.decay; s.distance = M.reach + Math.min(h, 40);
    s.position.copy(o).addScaledVector(d, -0.05);
    s.target.position.copy(o).addScaledVector(d, 10); s.target.updateMatrixWorld();
    if (this.shadows) s.shadow.autoUpdate = lit;
    // the visible shaft: stronger in fog, rain and snow
    const wx = g.weather && g.weather.cur, haze = wx ? Math.min(1, Math.max(0, (wx.fog - 1) / 5) * 0.7 + wx.rain * 0.5 + wx.snow * 0.7) : 0;
    const bi = k * (0.045 + 0.3 * haze) * ss(night, 0.3, 0.8) * (h > 6 ? 0.5 : 1);
    this.beam.visible = bi > 0.002;
    if (this.beam.visible) {
      this.beam.position.copy(o); this.beam.lookAt(o.x + d.x, o.y + d.y, o.z + d.z);
      const r = Math.tan(M.angle * 0.72); this.beam.scale.set(r, r, 1);
      const bm = this.beam.material.uniforms; bm.uI.value = bi; bm.uGround.value = ground;
    }

    // ---- the soft light: above and a little behind the player (towards the camera), always on after dark, brighter
    // with the light on (its spill)
    const cam = g.camera.position;
    let bx = cam.x - P.pos.x, bz = cam.z - P.pos.z; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    this.fill.position.set(P.pos.x + bx * 0.9, P.pos.y + 3.2, P.pos.z + bz * 0.9);
    this.fill.intensity = g.state === 'title' ? 0 : ss(night, 0.25, 0.85) * (2.2 + 2.4 * k) * nv.fill;

    // ---- lamps: the nearest few light up; each fades as it nears the cut-off set by the next-nearest, so a lamp
    // trading places with another is dark at that moment and nothing pops
    if (this.lampN) this.updateLamps(dt, night);
  }

  updateLamps(dt, night) {
    const g = this.g, f = g.state === 'title' || g.state === 'free' ? g.camera.position : g.player.pos;
    this.lampT -= dt;
    if (this.lampT <= 0) {
      this.lampT = 0.2;
      const R = 70, near = [];
      for (let i = 0; i < this.lampPts.length; i++) {
        const p = this.lampPts[i], dx = p[0] - f.x, dz = p[1] - f.z, d2 = dx * dx + dz * dz;
        if (d2 < R * R) near.push([d2, i]);
      }
      near.sort((a, b) => a[0] - b[0]);
      this.near = near.slice(0, this.lampN + 1).map(([d2, i]) => [Math.sqrt(d2), i]);
      // keep a lamp in the slot it already has, so its light doesn't jump
      const want = this.near.slice(0, this.lampN).map(n => n[1]);
      const free = this.lamps.filter(L => !want.includes(L.id));
      for (const id of want) if (!this.lamps.some(L => L.id === id)) { const L = free.shift(); if (L) L.id = id; }
      for (const L of free) L.id = -1;
    }
    const on = ss(night, 0.35, 0.7), cut = this.near.length > this.lampN ? this.near[this.lampN][0] : 70;
    const T = g.terrain;
    for (const L of this.lamps) {
      if (L.id < 0 || on <= 0) { L.l.intensity = 0; continue; }
      const p = this.lampPts[L.id], d = Math.hypot(p[0] - f.x, p[1] - f.z);
      const w = ss(cut - d, 0, 8) * ss(70 - d, 0, 20);
      L.l.position.set(p[0], 4.1 + (T ? T.warp(p[0], p[1]) : 0), p[1]);
      L.l.intensity = 60 * on * w;
    }
  }
}
