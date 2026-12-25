// How a trick on the hoverboard looks: the board turns under you, or you turn with it. On anyone's figure: yours
// (play/index.js) and other players' (multiplayer.js). T: { id, t, T: TRICKS[id] } or null; P: { leanG, board, char }, already posed.
const TAU = Math.PI * 2, CM = 0.95, ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));   // (CM: the hips, what a somersault turns about)
export function flipPose(T, P) {
  const L = P.leanG; if (!T) { if (L.rotation.y) { L.rotation.y = 0; L.position.set(0, 0, 0); } return; } const u = Math.min(1, T.t / T.T.dur), e = ease(u), arc = Math.sin(Math.PI * u);
  if (T.id === 'kick' || T.id === 'shuv') { const q = P.board; if (T.id === 'kick') q.rotation.z = -TAU * e; else q.rotation.y = TAU * e; q.position.y = 0.1 * arc; P.char.root.position.y = 0.34 * arc; for (const g of P.char.legs) { g.hip.rotation.x -= 0.75 * arc; g.knee.rotation.x += 1.25 * arc; } for (const a of P.char.arms) a.sh.rotation.z += a.s * 0.4 * arc; }
  else if (T.id === 'spinL' || T.id === 'spinR') { L.rotation.y = (T.id === 'spinL' ? 1 : -1) * TAU * e; P.char.chest.rotation.y += (T.id === 'spinL' ? 0.5 : -0.5) * arc; }
  else { const a = (T.id === 'back' ? -1 : 1) * TAU * e, c = Math.cos(a), s = Math.sin(a), r0 = L.rotation.x; L.rotation.x = r0 * (1 - arc) + a; L.position.set(0, CM - CM * c, -CM * s); for (const g of P.char.legs) { g.hip.rotation.x -= 0.5 * arc; g.knee.rotation.x += 0.7 * arc; } }
}
export function flipEnd(P) { P.leanG.position.set(0, 0, 0); P.leanG.rotation.y = 0; P.board.rotation.set(0, 0, 0); P.board.position.set(0, 0, 0); }
