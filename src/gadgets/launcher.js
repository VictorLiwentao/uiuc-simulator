// The pocket cannon: the Campus Express you carry. You toss a little hex capsule ahead of you; it lands, grows into a
// closed six-petal pod, and the pod opens like a flower into a launch platform. A hex hub rises from the middle, two
// yoke arms swing up off the deck, the barrel lifts out of the hub, and its sleeves telescope forward one after
// another. Last of all the light strips come on, petal by petal and then ring by ring up the barrel. Packing away
// runs the same thing backwards.
//
// It is our own design in the game's Illini navy, orange and gold. It has the same handles as the campus cannons (turn,
// pitch, recoil, fuseTip, muzzle), so the aim and travel code drive either one; deploy(u) poses it for u = 0 (a
// closed pod) to 1 (ready to fire), and charge(k) brightens the rings and the bore while it charges to fire.
import * as THREE from 'three';
import { fogify } from '../env.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = (u) => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

const SCALE = 1.3;   // the whole thing, open (a bit bigger than you)
const RI = 0.42, RO = 1.22, PL = RO - RI, FOLD = 1.98;   // petals: inner and outer apothem, length, folded-up angle
const T30 = Math.tan(Math.PI / 6);

let _m = null;
function mats() {
  if (_m) return _m;
  return (_m = {
    deck: fogify(new THREE.MeshStandardMaterial({ color: '#13294b', metalness: 0.55, roughness: 0.32 })),
    deckL: fogify(new THREE.MeshStandardMaterial({ color: '#1d3a66', metalness: 0.5, roughness: 0.3 })),
    shell: fogify(new THREE.MeshStandardMaterial({ color: '#eef0f2', metalness: 0.35, roughness: 0.22 })),
    orange: fogify(new THREE.MeshStandardMaterial({ color: '#ff5f05', metalness: 0.5, roughness: 0.28, side: THREE.DoubleSide })),
    gold: fogify(new THREE.MeshStandardMaterial({ color: '#d9ad55', metalness: 0.9, roughness: 0.22 })),
    dark: fogify(new THREE.MeshStandardMaterial({ color: '#1a1d22', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })),
    bore: new THREE.MeshBasicMaterial({ color: '#07090c' }),
  });
}
// an emissive strip material (one per group of strips, so each group can light up on its own)
function glowM() { return fogify(new THREE.MeshStandardMaterial({ color: '#2a1406', emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 0, metalness: 0.1, roughness: 0.4 })); }

function petalGeo() {
  const wi = RI * T30, wo = RO * T30, s = new THREE.Shape();
  s.moveTo(-wi + 0.015, 0); s.lineTo(wi - 0.015, 0); s.lineTo(wo - 0.02, PL); s.lineTo(-wo + 0.02, PL); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, 0.105, 0);   // flat, outward along +z, top at y 0.105
  return g;
}
// a lathed shell (profile in [r, z]), axis along +z
function lathe(pts, n = 40) { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), n); g.rotateX(Math.PI / 2); return g; }
function ringG(r, t = 0.03) { return new THREE.TorusGeometry(r, t, 8, 40); }

export function buildLauncher(bandMat) {
  const M = mats(), root = new THREE.Group(); root.name = 'pocket-cannon';
  const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const G = { petals: [], petalGlow: [], hub: glowM(), arms: glowM(), rings: [glowM(), glowM(), glowM()], coil: glowM() };
  // ---- the six petals (the deck when open, the pod when shut)
  const pg = petalGeo(), stripG = new THREE.BoxGeometry(RO * T30 * 2 * 0.8, 0.028, 0.05), chevG = new THREE.BoxGeometry(0.34, 0.026, 0.035);
  const rivG = new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10);
  const deck = new THREE.Group(); root.add(deck);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Group(); spoke.rotation.y = i * Math.PI / 3 + Math.PI / 6; deck.add(spoke);
    const hinge = new THREE.Group(); hinge.position.z = RI; spoke.add(hinge);
    const p = sh(new THREE.Mesh(pg, i % 2 ? M.deck : M.deckL)); hinge.add(p);
    const gm = glowM(); G.petalGlow.push(gm);
    const st = new THREE.Mesh(stripG, gm); st.position.set(0, 0.112, PL - 0.075); hinge.add(st);
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(chevG, gm); ch.position.set(sd * 0.2, 0.112, PL * 0.5); ch.rotation.y = sd * 0.62; hinge.add(ch); }
    for (const sd of [-1, 1]) { const r = new THREE.Mesh(rivG, M.gold); r.position.set(sd * 0.16, 0.112, 0.1); hinge.add(r); }
    // the outside of the pod (the petal's underside) is white with an orange stripe
    const under = new THREE.Mesh(new THREE.PlaneGeometry(RO * T30 * 1.55, PL * 0.8), M.shell); under.rotation.x = Math.PI / 2; under.position.set(0, -0.012, PL * 0.52); hinge.add(under);
    const us = new THREE.Mesh(new THREE.PlaneGeometry(RO * T30 * 1.2, 0.07), M.orange); us.rotation.x = Math.PI / 2; us.position.set(0, -0.016, PL * 0.62); hinge.add(us);
    G.petals.push(hinge);
  }
  // ---- the hub
  const hub = new THREE.Group(); root.add(hub);
  const hubBody = sh(new THREE.Mesh(new THREE.CylinderGeometry(RI * 0.98, RI * 1.04, 0.36, 6), M.deck)); hubBody.rotation.y = Math.PI / 6; hubBody.position.y = 0.18; hub.add(hubBody);
  const hubRing = new THREE.Mesh(ringG(0.36, 0.022), G.hub); hubRing.rotation.x = Math.PI / 2; hubRing.position.y = 0.33; hub.add(hubRing);
  const hubCap = new THREE.Mesh(ringG(RI * 0.9, 0.03), M.gold); hubCap.rotation.x = Math.PI / 2; hubCap.position.y = 0.37; hub.add(hubCap);
  // ---- the turret (yaw) on the hub
  const turn = new THREE.Group(); turn.position.y = 0.36; root.add(turn);
  const disc = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.08, 32), M.shell)); disc.position.y = 0.04; turn.add(disc);
  const discR = new THREE.Mesh(ringG(0.505, 0.018), M.orange); discR.rotation.x = Math.PI / 2; discR.position.y = 0.08; turn.add(discR);
  // yoke arms: swept plates that swing up off the deck
  const as = new THREE.Shape();
  [[-0.42, 0], [0.42, 0], [0.3, 0.2], [0.15, 0.56], [0.13, 0.7], [-0.13, 0.7], [-0.2, 0.5], [-0.42, 0.14]].forEach(([x, y], i) => i ? as.lineTo(x, y) : as.moveTo(x, y));
  const ag = new THREE.ExtrudeGeometry(as, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  ag.rotateY(-Math.PI / 2); ag.translate(0.045, 0, 0);
  const arms = [];
  for (const sd of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(sd * 0.47, 0.08, 0); turn.add(pv);
    const a = sh(new THREE.Mesh(ag, M.shell)); pv.add(a);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.04), G.arms); ln.position.set(sd * 0.075, 0.33, -0.12); ln.rotation.x = -0.34; pv.add(ln);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), M.gold); boss.rotation.z = Math.PI / 2; boss.position.set(-sd * 0.02, 0.62, 0); pv.add(boss);
    const bc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 16), G.hub); bc.rotation.z = Math.PI / 2; bc.position.set(-sd * 0.02, 0.62, 0); pv.add(bc);
    arms.push([pv, sd]);
  }
  // ---- the barrel
  const pitch = new THREE.Group(); pitch.position.set(0, 0.7, 0); turn.add(pitch);
  const recoil = new THREE.Group(); pitch.add(recoil);
  const body = new THREE.Group(); recoil.add(body);   // (scaled up out of the hub as it deploys)
  // housing: closed rounded breech, open mouth at the front
  const hous = sh(new THREE.Mesh(lathe([[0, -1.0], [0.16, -1.0], [0.3, -0.96], [0.42, -0.84], [0.46, -0.66], [0.46, 0.08], [0.43, 0.16], [0.385, 0.16], [0.385, -0.5], [0, -0.5]]), M.shell)); body.add(hous);
  if (bandMat) { const bg = new THREE.CylinderGeometry(0.466, 0.466, 0.34, 48, 1, true); bg.rotateX(Math.PI / 2); const b = new THREE.Mesh(bg, bandMat); b.position.z = -0.36; b.rotation.z = Math.PI / 2; body.add(b); }
  for (const z of [-0.6, -0.12]) { const r = new THREE.Mesh(ringG(0.468, 0.022), M.orange); r.position.z = z; body.add(r); }
  const coil = new THREE.Mesh(ringG(0.31, 0.04), G.coil); coil.position.z = -0.95; body.add(coil);
  const coil2 = new THREE.Mesh(ringG(0.2, 0.03), G.coil); coil2.position.z = -1.0; body.add(coil2);
  // a spine along the top: a gold rail with a light line
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.86), M.deck); rail.position.set(0, 0.48, -0.42); body.add(rail);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.8), G.rings[0]); railL.position.set(0, 0.52, -0.42); body.add(railL);
  for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), M.gold); t.rotation.z = Math.PI / 2; t.position.set(sd * 0.49, 0, 0); body.add(t); }
  // the two sleeves that slide out
  const sleeve = (ro, ri, len, mat) => {
    const g = new THREE.Group();
    const m = sh(new THREE.Mesh(lathe([[ri, -len / 2], [ro - 0.02, -len / 2], [ro, -len / 2 + 0.03], [ro, len / 2 - 0.03], [ro - 0.02, len / 2], [ri, len / 2], [ri, -len / 2]], 36), mat)); g.add(m);
    return g;
  };
  const mid = sleeve(0.375, 0.33, 0.86, M.orange); body.add(mid);
  const midR = new THREE.Mesh(ringG(0.385, 0.026), G.rings[1]); midR.position.z = 0.4; mid.add(midR);
  const midG = new THREE.Mesh(ringG(0.38, 0.03), M.deck); midG.position.z = 0.0; mid.add(midG);
  const front = sleeve(0.315, 0.27, 0.78, M.shell); body.add(front);
  const frR = new THREE.Mesh(ringG(0.325, 0.026), G.rings[2]); frR.position.z = 0.12; front.add(frR);
  const crown = new THREE.Mesh(ringG(0.3, 0.05), M.gold); crown.position.z = 0.39; front.add(crown);
  for (let i = 0; i < 4; i++) {   // muzzle vanes
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.26), M.deck), a = i * Math.PI / 2 + Math.PI / 4;
    v.position.set(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.24); v.rotation.z = a - Math.PI / 2; front.add(v);
  }
  const boreM = new THREE.MeshBasicMaterial({ color: '#07090c' }), bore = new THREE.Mesh(new THREE.CircleGeometry(0.27, 28), boreM); bore.position.z = 0.05; front.add(bore);
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb070').multiplyScalar(2), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), coreM); core.position.z = 0.06; front.add(core);
  // the capsule you throw (its own object; the caller adds it to the scene)
  const puck = new THREE.Group(); puck.name = 'pocket-cannon-capsule';
  const pb = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 6), M.shell)); puck.add(pb);
  const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.05, 6), M.orange); puck.add(pr);
  const pgm = glowM(); pgm.emissiveIntensity = 2.4;
  for (const y of [-0.1, 0.1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 6), pgm); c.position.y = y; puck.add(c); }
  puck.visible = false;

  const REST = { mid: 0.55, front: 1.3 }, STOW = { mid: -0.42, front: -0.42 };
  let lastU = -1;
  // u: 0 a closed pod, 1 ready to fire
  const deploy = (u) => {
    if (u === lastU) return; lastU = u;
    const grow = seg(u, 0, 0.16);
    root.scale.setScalar(SCALE * (0.16 + 0.84 * back(grow)));
    deck.rotation.y = (1 - ease(grow)) * -2.2;   // the pod spins up as it grows
    G.petals.forEach((h, i) => { const k = seg(u, 0.15 + i * 0.022, 0.38 + i * 0.022); h.rotation.x = -FOLD * (1 - back(k)); });
    const hk = seg(u, 0.32, 0.52); hub.scale.set(1, 0.05 + 0.95 * back(hk), 1); hub.visible = hk > 0;
    const tk = seg(u, 0.38, 0.55); turn.visible = tk > 0; turn.scale.setScalar(0.3 + 0.7 * back(tk)); turn.position.y = 0.36 * (0.05 + 0.95 * back(hk));
    const ak = seg(u, 0.42, 0.64); for (const [pv, sd] of arms) pv.rotation.z = sd * (Math.PI / 2) * (1 - back(ak));
    const bk = seg(u, 0.5, 0.68); body.scale.setScalar(Math.max(0.001, back(bk))); body.visible = bk > 0;
    pitch.position.y = 0.18 + 0.52 * ease(seg(u, 0.5, 0.7));
    mid.position.z = STOW.mid + (REST.mid - STOW.mid) * back(seg(u, 0.64, 0.8));
    front.position.z = STOW.front + (REST.front - STOW.front) * back(seg(u, 0.72, 0.88));
    G.petalGlow.forEach((m, i) => { m.emissiveIntensity = 2.2 * seg(u, 0.62 + i * 0.03, 0.7 + i * 0.03); });
    G.hub.emissiveIntensity = 2.6 * seg(u, 0.8, 0.86); G.arms.emissiveIntensity = 2.2 * seg(u, 0.82, 0.88);
    G.rings.forEach((m, i) => { m.emissiveIntensity = 2.4 * seg(u, 0.86 + i * 0.04, 0.9 + i * 0.04); });
    G.coil.emissiveIntensity = 1.6 * seg(u, 0.84, 0.9);
  };
  // k: 0..1 while it charges to fire (the rings pulse toward the muzzle and the bore lights up)
  const charge = (k, t = 0) => {
    G.rings.forEach((m, i) => { m.emissiveIntensity = 2.4 + k * (3.5 + 2.5 * Math.sin(t * 22 - i * 1.6)); });
    G.coil.emissiveIntensity = 1.6 + k * 5; coreM.opacity = k * 0.95; core.scale.setScalar(0.6 + 0.4 * k + 0.08 * Math.sin(t * 30));
  };
  deploy(1);
  root.userData = { turn, pitch, recoil, fuseTip: new THREE.Vector3(0, 0.2, -1.02), muzzle: new THREE.Vector3(0, 0, 1.72), size: SCALE, deploy, charge, puck, launcher: true };
  return root;
}
