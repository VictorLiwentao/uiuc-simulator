// Quality presets and an Auto mode that steers render scale from measured frame times.
import { isTouch, params } from './config.js';

export const PRESETS = {
  low:    { name: 'Low',    dpr: isTouch ? 1.5 : 1, maxPx: 1.0e6, shadow: 1024, shadowEvery: 3, treeNear: 110, treeFar: 700,  treeNearCap: 1200, groundTex: 2048, aniso: 2, props: 0.45, aa: false },
  medium: { name: 'Medium', dpr: 2, maxPx: 2.3e6, shadow: 2048, shadowEvery: 2, treeNear: 160, treeFar: 1400, treeNearCap: 2000, groundTex: isTouch ? 2048 : 4096, aniso: 4, props: 0.7, aa: true },
  high:   { name: 'High',   dpr: 2, maxPx: 3.7e6, shadow: isTouch ? 2048 : 4096, shadowEvery: 1, treeNear: 220, treeFar: 2400, treeNearCap: 3200, groundTex: isTouch ? 2048 : 4096, aniso: 8, props: 1.0, aa: true },
};

export function initialQuality() {
  const q = params.get('q') || localStorage.getItem('uiuc.quality') || 'auto';
  const auto = q === 'auto';
  const key = auto ? (isTouch ? 'medium' : 'high') : (PRESETS[q] ? q : 'high');
  return { key, auto, ...PRESETS[key] };
}

export class AutoScaler {
  constructor(renderer, quality) { this.r = renderer; this.q = quality; this.scale = 1; this.acc = 0; this.n = 0; this.cool = 2; }
  pixelRatioFor(w, h) {
    const dpr = Math.min(devicePixelRatio || 1, this.q.dpr);
    const px = w * h * dpr * dpr;
    const cap = px > this.q.maxPx ? Math.sqrt(this.q.maxPx / px) : 1;
    return dpr * cap * this.scale;
  }
  sample(dtMs) {
    if (!this.q.auto) return false;
    this.acc += dtMs; this.n++;
    this.cool -= dtMs / 1000;
    if (this.n < 45 || this.cool > 0) return false;
    const avg = this.acc / this.n; this.acc = 0; this.n = 0;
    let changed = false;
    if (avg > 19 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.1); changed = true; }
    else if (avg < 13 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.05); changed = true; }
    if (changed) this.cool = 1.5;
    return changed;
  }
}
