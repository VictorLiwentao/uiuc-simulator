# Contributor notes

## Budgets (judge every change against these)

| Item | Budget |
|---|---|
| Whole frame, spawn view, High, recent laptop, dpr 2 | ~10 ms |
| One feature or change | at most ~0.5 ms |
| One landmark | ~20k triangles (stadium ~35k), aim 3 meshes, cap 5 |
| Whole scene at spawn | ~150-200 draw calls, 1-2 M triangles |
| First load | a few MB (currently ~1.9 MB built) |

Measure with `sim.bench()` from the same view on the same preset before and after; note machine load.
Headless numbers from `tools/snap.mjs` (1280x720, dpr 1) are useful for relative comparisons only.

## Gotchas found so far

- Every patched material needs its own `customProgramCacheKey` (done in `fogify`), or three.js reuses one
  compiled program for all `onBeforeCompile` materials whose wrapper source text matches.
- Do not paint footpaths into the ground canvas: at 1.3 m/px the blurry copy halos out from under the crisp
  ribbon. Only streets are painted (narrower than the ribbon) for the far view.
- Leaf cards must fade when seen edge-on (`aFace` in trees.js) or they show as long thin lines.
- `requestPointerLock()` returns a promise that rejects inside embedded browsers; always catch it.

## Landmark corrections from photo research

- Main Library: main front faces east (onto the Undergrad Library plaza / Morrow Plots), slate roof with dormers.
- Foellinger: a loggia between brick bays (no pediment); the dome reads blue-grey metal, copper only at the cornice.
- Altgeld: grey-brown rough stone with tan trim (not pink); terracotta roofs; tower at the NE of the north front.
