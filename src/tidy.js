// What the map has wrong, put right before anything reads it (x, z in decimetres):
const IN_WALK = [[3343, 1357]];   // trees in the entrance walk a landmark lays: the Music Building's south door
const TWICE = [[711, 5253]];      // hydrants mapped twice, a step apart: Agricultural Engineering Sciences Building
const OFFICE = /^(state |u\.?s\.? )?(senator|representative|congress\w*) /i;   // an office signed with a politician's name: out of date soon, and not for a game to show
export function tidy(w) {
  const drop = (flat, n, bad) => { for (let i = flat.length - n; i >= 0; i -= n) if (bad.some(([x, z]) => Math.abs(flat[i] - x) < 5 && Math.abs(flat[i + 1] - z) < 5)) flat.splice(i, n); };
  drop(w.trees, 4, IN_WALK); drop(w.street.hydrants, 3, TWICE);
  w.street.names = w.street.names.map((n) => OFFICE.test(n) ? 'Legislative Office' : n);
}
