// Out of the building around you, at once and where you stand: for whatever starts something under the open sky (a game, a trip to a
// friend). False while a door is opening: its room would be put over whatever comes next.
export function outside(I) {
  if (!I) return true; if (I.inside && !I.busy) I.exit({ instant: true, keepPos: true });
  return !I.inside && !(I.busy && !I.dawn);
}
