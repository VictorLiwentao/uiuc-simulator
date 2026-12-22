// The slim street tree's trunk and main limbs (the rich street, block.js), as numbers: block-trees.js builds the trees on
// them and acts/squirrels.js climbs them, so both read them here. Unit height, scaled like every tree (trees.js).
// k is its species number in trees.k (after the four of world.trees); trunk: an n-sided taper r0 -> r1 up to `top`.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const SLIM_K = 4;
export const SLIM = { n: 8, r0: 0.0155, r1: 0.0118, top: 0.36, fork: 0.27, limbs: [] };
{
  const r = rng(27), N = 6;
  for (let i = 0; i < N; i++) {
    // up the trunk and the leader over it, a golden angle apart, the upper ones steeper
    const a = i * 2.39996 + r() * 0.5, y = 0.27 + 0.27 * i / (N - 1), out = 0.115 - 0.05 * i / N, up = 0.115 + r() * 0.03;
    SLIM.limbs.push({ b: [0, y, 0], e: [Math.cos(a) * out, y + up, Math.sin(a) * out], r0: 0.0078 - 0.0026 * i / N, r1: 0.0052 - 0.0016 * i / N });
  }
}
