// The Ice Arena lends its rink, its stick, its lamps and its scoreboard to Break the Ice (src/rink): the way in from the ice, how
// you stand and swing, and the goalie, who takes a break while you play.
import * as THREE from 'three';
import { reach } from '../player.js';

// k: { Z0 (where you step up), puck, stickG, stickM, S (the rink's state), SB (scoreboard), horn, zam() }
export function slapshot(ik, k) {
  const { Z0, puck, S, SB } = k, root = ik.root, vA = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3();
  const hold = new THREE.Group(), stick = new THREE.Mesh(k.stickG, k.stickM); hold.add(stick); hold.visible = false; root.add(hold); const HAND = [0.06, 0.95, 0.34]; let g = null, it = null; puck.position.set(0, 0.03, Z0);
  const ice = root.getObjectByName('ice'), IM = ice && ice.material, I0 = IM && [IM.roughness, IM.envMapIntensity], dull = (on) => { if (IM) { IM.roughness = on ? 0.6 : I0[0]; IM.envMapIntensity = on ? 0.55 : I0[1]; } };   // (low over the ice the windows' shine hides what stands on it)
  // you at a place on the ice, facing the goal
  const stand = (P, x, z) => { it.root.localToWorld(V.set(x, 0, z)); it.root.localToWorld(W.set(x, 0, z - 1)); const f = Math.atan2(W.x - V.x, -(W.z - V.z)); P.pos.copy(V); P.facing = f; P.obj.position.copy(V); P.obj.rotation.set(0, Math.PI - f, 0); };
  // the stick: q 0..1 up behind you, f 0..1 down through the puck and out the front
  const swing = (q, f, Z, t) => {
    const ch = g.player.char; if (!ch || !ch.arms) return; ch.pose(0, 0, t); hold.visible = true; hold.position.set(0.1, 0, Z + 1.28); hold.rotation.y = Math.PI; const up = q * (1 - f), out = f > 0.55 ? (f - 0.55) / 0.45 : 0;
    stick.position.set(0, 0, 0); stick.rotation.set(0, 0, 0); const rx = -(2.1 * up + 0.9 * out), ry = -0.9 * up + 0.5 * out; stick.rotation.set(rx, ry, 0, 'YXZ'); vA.set(...HAND).applyEuler(stick.rotation); stick.position.set(HAND[0] - vA.x, HAND[1] - vA.y, HAND[2] - vA.z);
    ch.chest.rotation.set(0.38 - 0.1 * up, -0.75 * up + 0.4 * out, 0); for (const l of ch.legs) { l.hip.rotation.x = -0.35; l.knee.rotation.x = 0.55; l.hip.rotation.z = l.s * 0.18; }
    for (const a of ch.arms) { vA.set(0.2, a.s > 0 ? 1.03 : 0.78, a.s > 0 ? 0.06 : 0.4).applyEuler(stick.rotation).add(stick.position); reach(ch, a, vA.x, vA.y, vA.z); }
  };
  const kit = { root, S, SB, horn: k.horn, stick: (q, f, z, t) => { stand(g.player, 0.1, z + 1.28); g.player.obj.updateMatrixWorld(true); swing(q, f, z, t); }, hide: () => { hold.visible = false; dull(false); puck.visible = true; }, stand: (P) => stand(P, 0.1, Z0 + 1.28) };
  const G = { get on() { return !!(g && g.fun.rink.on && g.fun.rink.it === it); }, stop: () => { if (g && g.fun.rink.on) g.fun.rink.leave(); } };
  G.start = (game) => { g = game; it = g.indoors; dull(true); puck.visible = false; if (!g.fun.rink.enter(it, kit)) kit.hide(); };
  ik.spot('slap', 0, Z0, 'Play Break the Ice', (game) => { if (k.zam()) { game.hud.toast('Zamboni on the ice', 'Let it finish its lap. It does not stop for hockey.', 2800); return; } G.start(game); }, { r: 2.6 });
  G.update = (dt) => { S.gt = (S.gt || 0) + dt; S.gx = 0.5 * Math.sin(S.gt * 0.9) + 0.12 * Math.sin(S.gt * 2.3 + 1); };
  return G;
}
