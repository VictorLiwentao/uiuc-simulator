// How loud a game's own sounds are over its music. A game's sound class writes its notes with whatever numbers come easily and hands
// them to loud(this, sfx, LEVEL): LEVEL says, by method, how many dB more (or less) they need. `node tools/sound-check.mjs --games`
// measures every one against the music it is heard over and `--games --level` prints the table to paste.
//   constructor(sfx) { loud(this, sfx, LEVEL); }     this.s is then the sfx with that volume in it, this.k the factor for nodes of your own
export function loud(me, sfx, LEVEL) {
  let k = 1; const S = me.s = {
    get ctx() { return sfx.ctx; }, get a() { return sfx.a; }, tone: (f, t, d, type, g = 0.1, ...r) => sfx.tone(f, t, d, type, g * k, ...r), noise: (t, d, a, b, g = 0.2, ...r) => sfx.noise(t, d, a, b, g * k, ...r), bell: (f, g = 0.2, w) => sfx.bell(f, g * k, w),
  };
  Object.defineProperty(me, 'k', { get: () => k });
  for (const n of Object.getOwnPropertyNames(Object.getPrototypeOf(me))) if (n in LEVEL) { const f = me[n], b = Math.pow(10, LEVEL[n] / 20); me[n] = (...a) => { const o = k; k = b; try { return f.apply(me, a); } finally { k = o; } }; }
  return S;
}
