// Whose the mouse is, on a laptop: it looks around while you play, and is lent to whatever opens over the game (a menu, a
// card, somebody talking, a game of its own). When that has gone it looks around again by itself, with no click asked for.
// (The mouse freed with Esc is yours: that one waits for the click, and says so.)
import { isTouch } from './config.js';
let lent = false;
export function freeMouse() { if (document.pointerLockElement) { lent = true; document.exitPointerLock(); } }
// asked every frame of play with nothing open over it (hud.js)
export function takeMouse(canvas) {
  if (!lent || isTouch || document.pointerLockElement || !document.hasFocus()) return;
  lent = false; const r = canvas.requestPointerLock?.(); if (r && r.catch) r.catch(() => {});
}
export const resumeMouse = () => { lent = true; };   // (Resume: the mouse too, though it was free already when the menu was asked for)
