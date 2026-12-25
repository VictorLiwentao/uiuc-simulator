// The Ice Arena lends its rink, its stick, its lights and its Zamboni to Break the Ice (src/rink): the way in from the ice, how you
// stand and swing, the dark hall with the lamps on the ice, and who drives the Zamboni while you play.
import * as THREE from 'three';
import { reach } from '../player.js';

// k: { Z0 (where you step up), puck, stickG, stickM, S (the rink's state), SB (scoreboard), Z (the Zamboni's), PARK, crowd (places for people) }
export function slapshot(ik, k) {
  const { Z0, puck, S, SB, Z, PARK } = k, root = ik.root, vA = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), c1 = new THREE.Color(), PI = Math.PI;
  const hold = new THREE.Group(), stick = new THREE.Mesh(k.stickG, k.stickM); hold.add(stick); hold.visible = false; root.add(hold); const HAND = [0.06, 0.95, 0.34]; let g = null, it = null, dark = null; puck.position.set(0, 0.03, Z0);
  const ice = root.getObjectByName('ice'), IM = ice && ice.material, I0 = IM && [IM.roughness, IM.envMapIntensity];
  // you at a place on the ice, facing the goal
  const stand = (P, x, z) => { it.root.localToWorld(V.set(x, 0, z)); it.root.localToWorld(W.set(x, 0, z - 1)); const f = Math.atan2(W.x - V.x, -(W.z - V.z)); P.pos.copy(V); P.facing = f; P.obj.position.copy(V); P.obj.rotation.set(0, PI - f, 0); };
  // the stick: q 0..1 up behind you, f 0..1 down through the puck and out the front; x: how far across you stand, v: how fast you glide
  const swing = (q, f, x, Z, t, v) => {
    const ch = g.player.char; if (!ch || !ch.arms) return; ch.pose(0, 0, t); hold.visible = true; hold.position.set(x, 0, Z + 1.28); hold.rotation.y = PI; const up = q * (1 - f), out = f > 0.55 ? (f - 0.55) / 0.45 : 0;
    stick.position.set(0, 0, 0); stick.rotation.set(0, 0, 0); const rx = -(2.1 * up + 0.9 * out), ry = -0.9 * up + 0.5 * out; stick.rotation.set(rx, ry, 0, 'YXZ'); vA.set(...HAND).applyEuler(stick.rotation); stick.position.set(HAND[0] - vA.x, HAND[1] - vA.y, HAND[2] - vA.z);
    const push = Math.min(1, Math.abs(v) * 0.5); ch.chest.rotation.set(0.38 - 0.1 * up, -0.75 * up + 0.4 * out, v * 0.07); for (const l of ch.legs) { l.hip.rotation.x = -0.35 + push * 0.3 * Math.sin(t * 8 + l.s * 1.5); l.knee.rotation.x = 0.55 + push * 0.2; l.hip.rotation.z = l.s * (0.18 + push * 0.16); }
    for (const a of ch.arms) { vA.set(0.2, a.s > 0 ? 1.03 : 0.78, a.s > 0 ? 0.06 : 0.4).applyEuler(stick.rotation).add(stick.position); reach(ch, a, vA.x, vA.y, vA.z); }
  };
  // a night game: the hall goes dark, the lamps come down over the ice (the same lamps, moved: no new ones, so nothing is built again).
  // k 0..1; siren 0..1: the red light; z: where the goal is
  const LAMPS = [[0, 7.4, 6, '#f4f8ff', 130, 19, 0.36], [0, 7, 13, '#fff6e8', 120, 19, 0.2], [0, 5.4, 1.2, '#ff2a18', 0, 30, 0.5], [-13, 7.4, 6, '#ff8a3a', 42, 24], [13, 7.4, 6, '#5aa2ff', 42, 24], [0, 8.6, 24, '#dfe9ff', 26, 34]];
  const night = (a, siren, z) => {
    const I = g.interiors, A = ik.ambient, B = g.quality.key === 'low';   // (Low draws straight to the screen: the same lamps burn the ice white)
    I.hemi.color.set(A.sky).lerp(c1.set('#5f7fc4'), a); I.hemi.groundColor.set(A.ground).lerp(c1.set('#2c3550'), a); I.hemi.intensity = A.k * (1 - 0.84 * a); I.scene.environmentIntensity = A.env * (1 - 0.6 * a);
    I.pool.forEach((l, i) => { const d = ik.lights[i], n = LAMPS[i]; if (!d || !l.visible) return; if (!n) { l.intensity = d.k * (1 - a); return; } if (a > 0.02) { l.position.set(n[0], n[1], z + n[2]).applyMatrix4(root.matrixWorld); l.color.set(n[3]); l.distance = n[5]; } l.intensity = a > 0.02 ? (i === 2 ? 95 * siren : n[4] * a) * (B ? n[6] : 1) : d.k; });
    if (!dark) dark = root.children.filter(m => m.material && m.material.userData && m.material.userData.window); for (const m of dark) m.material.color.lerp(c1.setRGB(0.012, 0.02, 0.05), a);
    if (IM) { IM.roughness = I0[0] + 0.16 * a; IM.envMapIntensity = I0[1] * (1 - 0.6 * a); ice.renderOrder = -2; }
  };
  const kit = {
    root, S, SB, crowd: k.crowd, night, stick: (q, f, x, z, t, v = 0) => { stand(g.player, x, z + 1.28); g.player.obj.updateMatrixWorld(true); swing(q, f, x, z, t, v); },
    // the Zamboni at a place (null: back in its garage)
    zam: (x, z, h) => { if (x === null) { Z.x = PARK[0]; Z.z = PARK[1]; Z.h = -PI / 2; } else { Z.x = x; Z.z = z; Z.h = h; } },
    hide: () => { hold.visible = false; puck.visible = true; if (IM) { [IM.roughness, IM.envMapIntensity] = I0; ice.renderOrder = 0; } kit.zam(null); Z.st = 'park'; Z.t = Math.max(Z.t, 25); if (g.interiors.inside) g.interiors.lightUp(it); }, stand: (P) => stand(P, 0.1, Z0 + 1.28),
  };
  const G = { get on() { return !!(g && g.fun.rink.on && g.fun.rink.it === it); }, stop: () => { if (g && g.fun.rink.on) g.fun.rink.leave(); } };
  // (a Zamboni out on its lap is no reason to wait: the lights go down, and it has been sent home)
  G.start = (game) => { g = game; it = g.indoors; puck.visible = false; Z.st = 'park'; Z.i = 0; Z.t = Math.max(Z.t, 25); kit.zam(null); if (!g.fun.rink.enter(it, kit)) kit.hide(); };
  ik.spot('slap', 0, Z0, 'Play Break the Ice', (game) => G.start(game), { r: 2.6 });
  G.update = (dt) => { S.gt = (S.gt || 0) + dt; S.gx = 0.5 * Math.sin(S.gt * 0.9) + 0.12 * Math.sin(S.gt * 2.3 + 1); };
  return G;
}
