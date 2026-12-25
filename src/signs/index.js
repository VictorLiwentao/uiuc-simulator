// Signs over the games: whatever you see from wherever you stand, one of them is something you could walk, swing or fly
// to. Each game (fun.games.list) has one big enamel badge hanging over its roof or start pad (model.js), in full colour
// until it is won, then gold, with laurel for honors; its bulbs are what glows over the skyline after dark. Near by it
// folds away and a small standing sign of the same make (and a medallion in the paving) shows the very door or pad.
// Look at one and its name comes up. Where, how high, how big and when: rules.js (npm run signs).
//   game.signs.list        [{ e: the game, x, z, roof, spot: [x, z], ... }]
//   game.signs.on, set(v)  the switch in Settings, 'uiuc.signs'
import * as THREE from 'three';
import { U } from '../env.js';
import { bus } from '../bus.js';
import { onLandmarks } from '../lmwatch.js';
import { COLORS } from '../fun/games.js';
import { WORLDS, pieces } from '../planets/world/list.js';
import { SIGNS, DEFAULT, MARK, LABEL, size, foot, shown, turn, wideOf, spotOf, anchor, standAt, news, clear } from './rules.js';
import { badgeGeometry, badgeMaterial, drawingAtlas, haloPoints, UNIT_POST, UNIT_FLAT, POST, HIGH } from './model.js';

const KEY = 'uiuc.signs', SOON = 1.2, ASIDE = 44;   // (SOON: s after play starts that they are made: nothing at load. ASIDE: px a name may stand off its sign)
const NOTES = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98];   // each game's own bell, a scale on which any two sound well together
const CSS = `
#signs-ui { position: fixed; inset: 0; pointer-events: none; z-index: 6; overflow: hidden; font-family: var(--ui); color: #f4ead8; }
#signs-ui .sg { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .28s; max-width: min(calc(300px * var(--s)), 74vw); box-sizing: border-box; padding: calc(8px * var(--s)) calc(15px * var(--s)) calc(9px * var(--s)); border-radius: 13px; background: linear-gradient(rgba(16,27,48,.9), rgba(11,20,37,.9)); border: 1px solid rgba(226,176,92,.75); box-shadow: 0 6px 22px rgba(4,10,24,.34), inset 0 0 0 2px rgba(11,20,37,.8), inset 0 0 0 3px rgba(226,176,92,.22); text-align: center; }
#signs-ui .sg.on { opacity: 1; }
#signs-ui .sg b { display: block; font-size: calc(16.5px * var(--s)); line-height: 1.2; font-weight: 800; letter-spacing: .005em; white-space: nowrap; }
#signs-ui .sg p { margin: 2px 0 0; font-size: calc(13px * var(--s)); line-height: 1.3; font-weight: 500; opacity: .9; }
#signs-ui .sg i { display: block; margin-top: 3px; font-style: normal; font-size: calc(12px * var(--s)); font-weight: 750; color: #f0c06a; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
#signs-ui .sg.bare { display: none; }
`;
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color(), _v = new THREE.Vector3();
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), dist = (a, b) => Math.sqrt(a * a + b * b);   // (not Math.hypot: it allocates)

export class Signs {
  constructor(game) {
    this.g = game; this.list = []; this.t = 0; this.playT = 0; this.placeT = 0; this.k = 0; this.mesh = null; this.look = { s: null, t: 0, on: null }; this.lookT = 0; this.near = null; this.markK = 0;
    this.on = localStorage.getItem(KEY) !== '0'; this.stale = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const ui = this.ui = document.createElement('div'); ui.id = 'signs-ui'; ui.innerHTML = '<div class="sg" aria-hidden="true"><b></b><p></p><i></i></div>'; document.body.appendChild(ui);
    this.tag = ui.firstChild; this.tag._off = true; this.tag.style.visibility = 'hidden';
    this.banner = document.querySelector('#banner') || ui;   // (a place's name has that part of the screen)
    bus.on('class', () => { this.stale = true; }); bus.on('space', () => { this.stale = true; this.hush(); }); bus.on('race', () => { this.stale = true; });
    onLandmarks(game, (batch, ch) => { for (const s of this.list) if (ch.near(s.x, s.z, 40) || ch.near(s.spot[0], s.spot[1], 12)) { s.old = true; s.stand = undefined; } }, 50);
  }
  set(v) { this.on = !!v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ } if (!v) this.hush(); }
  hush() { this.look.on = null; this.look.s = null; this.tag.classList.remove('on'); this.g.hud.layout.unpin(this.tag); }

  // ------------------------------------------------------------------ which, and where
  // the games as they stand now: their places (the next race's pad), and what is won. Now and then, and when something was won
  place() {
    this.stale = false; const g = this.g, G = g.fun.games, D = g.degree; let same = this.list.length === G.list.length;
    if (!same) this.list = G.list.map((e, i) => ({ e, i, k: 0, lift: (SIGNS[e.id] || DEFAULT).lift, spot: [0, 0], x: NaN, z: NaN, roof: 0, top: undefined, stand: undefined, won: -1, news: null, d: 1e9, ds: 1e9, y: 0, S: 0 }));
    for (const s of this.list) {
      const p = spotOf(G.spots(s.e)); s.there = !!p; if (!p) continue;
      const a = anchor(s.e.id, p); if (a[0] !== s.x || a[1] !== s.z) { s.x = a[0]; s.z = a[1]; s.spot = p; s.top = undefined; s.stand = undefined; }
      const won = D ? D.game(s.e.id) : 0, nw = s.e.id === 'planet' ? news(WORLDS, g.fun.s.worlds, pieces(g.fun.s)) : null;
      if (won !== s.won || nw !== s.news) { s.won = won; s.news = nw; same = false; }
    }
    if (!same && this.mesh) this.dress();
  }
  // what is under a sign: the highest drawn roof or tree top it could touch
  topUnder(x, z) {
    const g = this.g, R = g.roof, C = g.collision; let m = 0;
    for (let i = -8; i <= 8; i += 2) for (let j = -8; j <= 8; j += 2) { if (i * i + j * j > 68) continue; const f = C.floorAt(x + i, z + j, 1e4)[0]; if (f > m) m = f; const r = R && R.at(Math.round((x + i) / 1.5), Math.round((z + j) / 1.5)); if (r !== null && r !== undefined && r > m) m = r; }
    g.trees.forEachNear(x, z, 16, (tx, tz, h) => { if (dist(tx - x, tz - z) < 5 + h * 0.3 && h * 0.96 > m) m = h * 0.96; });
    return m;
  }
  stand(s) {
    const g = this.g, C = g.collision, c = SIGNS[s.e.id] || DEFAULT, I = g.interiors, d = s.e.door && I && I.doors.find(d => d.key === s.e.door);
    const free = (x, z) => { if (C.inside(x, z, 0.8) || g.surface.road(x, z, 0.4) >= 0 && g.surface.road(x, z, 0.4) <= 2) return false; let ok = C.floorAt(x, z, 3)[0] < 0.3; g.trees.forEachNear(x, z, 3, (tx, tz) => { if (dist(tx - x, tz - z) < 1.3) ok = false; }); return ok && !C.resolve(x, z, 0.5, 0)[2]; };
    s.stand = c.mark === 'own' ? null : standAt(s.spot, d ? [d.nx || 0, d.nz || 0] : null, free); s.flat = c.mark === 'door' || c.mark === 'spot'; s.yaw = d ? Math.atan2(d.nx || 0, d.nz || 0) : 0;   // (to be read by whoever comes up to the door)
  }
  // ------------------------------------------------------------------ the one mesh
  make() {
    const g = this.g, low = g.quality.key === 'low', icons = [...new Set(g.fun.games.list.map(e => e.icon))], n = g.fun.games.list.length + 2;
    this.uT = { value: 0 }; this.icons = icons;
    const geo = badgeGeometry(low); this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.aIs = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aCol', this.aCol); geo.setAttribute('aIs', this.aIs);
    const M = this.mesh = new THREE.InstancedMesh(geo, badgeMaterial(drawingAtlas(icons), this.uT), n); M.name = 'game-signs'; M.frustumCulled = false; M.castShadow = M.receiveShadow = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.visible = false;
    for (let i = 0; i < n; i++) M.setMatrixAt(i, _m.makeScale(0, 0, 0));
    this.halo = haloPoints(n); this.n = n; g.scene.add(M, this.halo); this.dress();
    this.ready = false; const go = () => { this.ready = true; }; M.visible = true; g.warmCompile(M).then(go, go); g.warmCompile(this.halo); M.visible = false;   // (its shader is made ready in the background: no hitch when the first one shows)
  }
  // colours and states into the instances
  dress() { for (const s of this.list) this.paint(s.i, s, 0); if (this.near) { this.paint(this.n - 2, this.near, 1); this.paint(this.n - 1, this.near, 2); } this.aCol.needsUpdate = this.aIs.needsUpdate = true; }
  paint(i, s, what) { const w = s.news ? 0 : Math.max(0, s.won); _c.set(s.e.color || COLORS[s.e.icon] || '#c23f7c'); this.aCol.setXYZ(i, _c.r, _c.g, _c.b); this.aIs.setXYZW(i, this.icons.indexOf(s.e.icon), w, what, w ? 0 : s.news ? 2 : 1); }

  // all of them for the first time (Orientation, from a roof): one after another, the nearest first, each with its bell
  reveal() {
    if (!this.mesh) return; this.big = 8; const P = this.g.player.pos, far = (s) => dist(P.x - s.x, P.z - s.z), L = this.list.filter(s => s.there).sort((a, b) => far(a) - far(b)), hz = (n) => 440 * Math.pow(2, (n - 69) / 12), f = this.g.fun.sfx; this.k = 1;
    L.forEach((s, i) => { s.k = 0; s.wait = 0.25 + i * 0.15; f.bell(hz(NOTES[Math.min(i, NOTES.length - 1)]), 0.05, s.wait); });
  }
  // nothing over your head while you play something, watch something or are not out on the campus
  quiet() { const g = this.g, f = g.fun; return !this.on || !!(g.guide && g.guide.plain) || (g.state !== 'play' && g.state !== 'paused') || !!g.indoors || !!g.space || !!g.arriving || f.busy() || !!f.hands() || !!(g.activities && g.activities.pp) || f.splashing() || !!(g.gadgets && g.gadgets.air.mode === 'hidden'); }

  update(dt) {
    const g = this.g; this.t += dt; if (g.state === 'play') this.playT += dt;
    if (!this.mesh) { if (!this.on || this.playT < SOON || g.indoors || g.space || this.making) return; this.making = true; const me = this; if (g.chores) g.chores.add(function* () { me.place(); yield; me.make(); }); else { this.place(); this.make(); } return; }
    const quiet = this.quiet(); this.k = cl(this.k + (quiet ? -dt / 0.45 : this.ready ? dt / 0.9 : 0));
    if (this.k <= 0 || g.indoors) { if (this.mesh.visible) { this.mesh.visible = this.halo.visible = false; } if (this.look.on || this.look.s) this.hush(); if (quiet) return; }
    if ((this.placeT -= dt) <= 0 || this.stale) { this.placeT = 1.5; this.place(); }
    this.big = Math.max(0, (this.big || 0) - dt); const boom = 1 + 1.4 * Math.min(1, this.big / 2);   // (pointed out: more than twice their size for a few seconds)
    const M = this.mesh, P = g.player, cam = g.camera, night = U.uNight.value, H = this.halo, hp = H.geometry.attributes.position, hs = H.geometry.attributes.aS, wide = wideOf(g.rig.fovBase && cam.aspect < 0.85 ? 75 : 55), dark = cl((night - 0.12) / 0.5);
    this.uT.value = this.t % 1000; let any = false, near = null, nd = MARK.out, work = 1;
    for (const s of this.list) {
      if (!s.there) { M.setMatrixAt(s.i, _m.makeScale(0, 0, 0)); hs.setX(s.i, 0); continue; }
      if ((s.top === undefined || s.old) && work-- > 0) { s.old = false; s.top = this.topUnder(s.x, s.z); if (!(s.k > 0)) s.roof = s.top; }
      if (s.top !== undefined) s.roof += (s.top - s.roof) * Math.min(1, dt * 1.5);
      const ds = dist(P.pos.x - s.spot[0], P.pos.z - s.spot[1]), da = dist(P.pos.x - s.x, P.pos.z - s.z), d = Math.min(ds, da); s.ds = ds; s.d = da;
      if (ds < nd) { nd = ds; near = s; }
      if (s.wait > 0) s.wait -= dt;
      const want = s.top === undefined || s.wait > 0 ? 0 : shown(d, s.won, !!s.news); s.k += (want - s.k) * Math.min(1, dt * 5); const k = s.k * this.k;
      this.arrive(s, d);
      if (k < 0.004) { s.S = 0; M.setMatrixAt(s.i, _m.makeScale(0, 0, 0)); hs.setX(s.i, 0); continue; }
      any = true;
      // up out of the way as it goes, a little beyond its size as it comes
      const S = size(Math.max(da, 1), wide) * boom, pop = k + 0.16 * Math.sin(k * Math.PI) * k, up = foot(da, s.roof, s.lift) + (1 - k) * 7, y = up + S * 0.56 + Math.sin(this.t * 0.8 + s.i) * S * 0.018;
      s.y = y; s.S = S * pop; const cx = cam.position.x - s.x, cz = cam.position.z - s.z, l = dist(cx, cz), gy = g.terrain ? g.terrain.warp(s.x, s.z) : 0;
      _e.set(-Math.atan2(cam.position.y - gy - y, l) * 0.55 + Math.sin(this.t * 0.63 + s.i * 2) * 0.03, Math.atan2(cx, cz) + turn(this.t, s.i) + (1 - k) * 3 + (s.spin || 0), 0); if (s.spin) s.spin = Math.max(0, s.spin - dt * (2 + s.spin * 2.2));
      M.setMatrixAt(s.i, _m.compose(_p.set(s.x, y + S * 0.06, s.z), _q.setFromEuler(_e), _s.setScalar(S * pop / HIGH)));
      hp.setXYZ(s.i, s.x, y, s.z); hs.setXY(s.i, S * pop, s.won && !s.news ? 0.5 : 1);
    }
    any = this.marks(near, dt, hp, hs) || any;
    M.visible = any && this.k > 0; M.instanceMatrix.needsUpdate = true;
    H.visible = M.visible && dark > 0.01; if (H.visible) { hp.needsUpdate = hs.needsUpdate = true; H.material.uniforms.uK.value = dark * 0.42 * this.k; H.material.uniforms.uScale.value = g.renderer.domElement.height * cam.projectionMatrix.elements[5] * 0.5; }
    this.name(dt);
  }
  // the standing sign and the medallion at the nearest game: one of each, they go where you go
  marks(near, dt, hp, hs) {
    const M = this.mesh, a = this.n - 2, b = this.n - 1, g = this.g;
    if (near !== this.near && this.markK <= 0.01) { this.near = near; if (near) { if (near.stand === undefined) this.stand(near); this.paint(a, near, 1); this.paint(b, near, 2); this.aCol.needsUpdate = this.aIs.needsUpdate = true; } }
    // (down while somebody talks to you, and when the camera is about to walk into it)
    const s = this.near, cp = g.camera.position, shut = g.fun.dlg.on || (s && s.stand && dist(cp.x - s.stand[0], cp.z - s.stand[1]) < (this.markK > 0.5 ? 3.4 : 4));
    this.markK = cl(this.markK + (s && s === near && !shut && s.stand !== undefined && s.ds < MARK.in + (this.markK > 0 ? 10 : 0) ? dt / 0.5 : -dt / 0.35)); const k = this.markK * this.k;
    if (s && s === near && s.stand === undefined) this.stand(s);
    if (!s || k <= 0.01) { M.setMatrixAt(a, _m.makeScale(0, 0, 0)); M.setMatrixAt(b, _m.makeScale(0, 0, 0)); hs.setX(a, 0); hs.setX(b, 0); return false; }
    const e = 1 - (1 - k) * (1 - k);
    if (s.stand) {
      const [x, z] = s.stand, y = Math.max(0, g.surface.height(x, z)), cam = g.camera.position, u = UNIT_POST * e;
      M.setMatrixAt(a, _m.compose(_p.set(x, y + POST * e, z), _q.setFromEuler(_e.set(0, Math.atan2(cam.x - x, cam.z - z) + 0.24 * Math.sin(this.t * 0.6), 0)), _s.setScalar(u)));
      hp.setXYZ(a, x, y + POST * e, z); hs.setXY(a, 1.1 * e, 0.5);
    } else { M.setMatrixAt(a, _m.makeScale(0, 0, 0)); hs.setX(a, 0); }
    if (s.flat) { const [x, z] = s.spot, y = Math.max(0, g.surface.height(x, z)); M.setMatrixAt(b, _m.compose(_p.set(x, y + 0.012, z), _q.setFromEuler(_e.set(-Math.PI / 2, s.yaw, 0)), _s.set(UNIT_FLAT * e, UNIT_FLAT * e, 0.09))); } else M.setMatrixAt(b, _m.makeScale(0, 0, 0));
    hs.setX(b, 0); return true;
  }
  // you come to its place by air: it turns on its heel, sheds a few sparks and rings its bell
  arrive(s, d) {
    if (d > 130) s.fresh = true; if (!s.fresh || d > 48 || this.k < 0.9) return; const g = this.g, P = g.player, air = g.gadgets && g.gadgets.air.mode;
    s.fresh = false; if (P.pos.y < 5 || P.onGround && !air && !P.boarding) return;
    s.spin = Math.PI * 4; const f = g.fun, m = NOTES[s.i % NOTES.length], hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
    f.fx.burst('spark', s.x, s.y || s.roof + 6, s.z, g.quality.key === 'low' ? 14 : 26, { speed: 4.5, up: 0.5, spread: 1.6, size: 0.9, life: 1.5, grav: 0.6 });
    f.sfx.bell(hz(m), 0.09); f.sfx.bell(hz(m + 7), 0.05, 0.14);
  }

  // ------------------------------------------------------------------ the name of the one you look at
  seen(s) { const g = this.g, T = g.terrain, C = g.collision, c = g.camera.position, gh = (x, z) => (T ? T.warp(x, z) : 0); return clear([c.x, c.y, c.z], [s.x, gh(s.x, s.z) + s.y, s.z], gh, (x, z) => C.floorAt(x, z, 1e4)[0]); }
  name(dt) {
    const g = this.g, L = this.look, cam = g.camera, W = innerWidth, H = innerHeight, lay = g.hud.layout, A = g.gadgets && g.gadgets.air, fast = A && A.mode && A.mode !== 'roof' && A.vel && A.vel.lengthSq() > 900;
    let best = null, bd = 1e9; const say = this.k > 0.9 && !g.hud.modalOpen && !g.hud.holdNews() && !lay.covered() && !this.banner.classList.contains('show');
    if (say) for (const s of this.list) {
      if (!s.S || s.k < 0.7 || s.d < LABEL.near || s.d > LABEL.far) continue;
      _v.set(s.x, s.y + (g.terrain ? g.terrain.warp(s.x, s.z) : 0), s.z).project(cam); if (_v.z > 1) continue;
      const x = _v.x * cam.aspect * 0.5, y = _v.y * 0.5, a = dist(x, y * 0.62), top = L.on === s ? LABEL.keep : LABEL.aim;   // (a sign over the middle counts as looked at sooner than one beside it: they hang high)
      if (a < top && a < bd) { bd = a; best = s; }
    }
    if (best !== L.s) { L.s = best; L.t = 0; this.lookT = 0; } L.t += dt;
    if (L.s && (this.lookT -= dt) <= 0) { this.lookT = 0.4; L.ok = this.seen(L.s); }
    const on = L.s && L.ok && (L.on === L.s || (L.t > LABEL.wait && !fast)) ? L.s : null, el = this.tag;
    if (on !== L.on) { L.on = on; if (on) { const c = SIGNS[on.e.id] || DEFAULT; el.children[0].textContent = on.e.name; el.children[1].textContent = on.news ? `New: ${on.news.name} is open` : c.say || on.e.blurb || ''; L.key = -1; el._d = 0; } el.classList.toggle('on', !!on); if (!on) L.out = 0.3; }
    if (!on) { if (el._off !== true && (L.out -= dt) <= 0) lay.unpin(el); lay.fading(el); return; }
    const m = Math.round(on.d / 5) * 5; if (m !== L.key || W !== L.W || !L.w) { L.key = m; L.W = W; el.children[2].textContent = (on.news ? '' : on.won === 2 ? 'Won with honors · ' : on.won === 1 ? 'Won · ' : '') + `${m} m`; L.w = el.offsetWidth; L.h = el.offsetHeight; }
    if (!L.w) { lay.unpin(el); return; }   // (not laid out: a size of nothing would fit anywhere)
    // over its sign, or under it if something is in the way there: never on the sign itself, nor so far off that it names nothing
    const at = (up) => { _v.set(on.x, on.y + on.S * 0.55 * up + (g.terrain ? g.terrain.warp(on.x, on.z) : 0), on.z).project(cam); return (-_v.y * 0.5 + 0.5) * H - 10 * up + (up < 0 ? L.h : 0); };
    const fits = (up) => { const y = at(up), x = (_v.x * 0.5 + 0.5) * W; if (up > 0 && y - L.h < H * 0.13) return false; const d = lay.dodge({ x0: x - L.w / 2, y0: y - L.h, x1: x + L.w / 2, y1: y }, ASIDE, el._d); return d !== null && d * up <= 8; };
    const was = L.side || 1, side = fits(was) ? was : fits(-was) ? -was : 0;
    if (!side) { lay.unpin(el); return; }
    if (side !== was) { L.side = side; lay.unpin(el); }   // (it fades in anew on the other side)
    const y = at(side); lay.pin(el, (_v.x * 0.5 + 0.5) * W, y, L.w, L.h);
  }
}
