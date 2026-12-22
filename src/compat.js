// What browsers a few years old do not have yet, for the code that uses it. Imported first by main.js.

// CanvasRenderingContext2D.roundRect: missing on the iPhones that stop at iOS 15 (6s, 7 and the first SE), in Chrome
// before 99 and in Firefox before 112. The street signs are painted with it, so without it no title ever came up there.
const C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
if (C && !C.roundRect) C.roundRect = function (x, y, w, h, r = 0) {
  r = Math.max(0, Math.min(+r || 0, w / 2, h / 2));
  this.moveTo(x + r, y);
  this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
  this.closePath();
};
