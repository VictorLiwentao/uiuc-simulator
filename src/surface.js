// What is underfoot: street, footpath, paved area, lawn or snow. Used for footstep sounds and the "sit on the lawn" prompt.
import { U } from './env.js';

export class Surface {
  constructor(game) {
    const W = game.world; this.C = 16; this.grid = new Map();
    const add = (k, v) => { let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(v); };
    // road/path segments in a 16 m grid, each with its half width and class
    for (const [cls, wdm, f] of W.roads) {
      const hw = wdm / 20 + 0.2;
      for (let i = 2; i < f.length; i += 2) {
        const ax = f[i - 2] / 10, az = f[i - 1] / 10, bx = f[i] / 10, bz = f[i + 1] / 10;
        const seg = [ax, az, bx, bz, hw, cls];
        const x0 = Math.floor((Math.min(ax, bx) - hw) / this.C), x1 = Math.floor((Math.max(ax, bx) + hw) / this.C);
        const z0 = Math.floor((Math.min(az, bz) - hw) / this.C), z1 = Math.floor((Math.max(az, bz) + hw) / this.C);
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) add(x + ',' + z, seg);
      }
    }
    // land cover from the ground canvas, downsampled once (lawn = green dominant)
    const src = game.ground.canvas, N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N;
    cv.getContext('2d').drawImage(src, 0, 0, N, N);
    this.land = cv.getContext('2d').getImageData(0, 0, N, N).data; this.N = N;
    const [x0, z0, x1, z1] = W.bounds.map(v => v / 10); this.b = [x0, z0, x1 - x0, z1 - z0];
  }
  // class of the road/path under (x, z), or -1
  road(x, z) {
    const segs = this.grid.get(Math.floor(x / this.C) + ',' + Math.floor(z / this.C)); if (!segs) return -1;
    let best = -1, bd = 1e9;
    for (const [ax, az, bx, bz, hw, cls] of segs) {
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - hw;
      if (d < 0 && d < bd) { bd = d; best = cls; }
    }
    return best;
  }
  lawn(x, z) {
    const u = (x - this.b[0]) / this.b[2], v = (z - this.b[1]) / this.b[3];
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    const i = (Math.floor(v * this.N) * this.N + Math.floor(u * this.N)) * 4, L = this.land;
    return L[i + 1] > L[i] + 8 && L[i + 1] > L[i + 2] + 8;
  }
  // 'snow' | 'street' | 'path' | 'grass' | 'paved'
  kind(x, z) {
    const r = this.road(x, z);
    if (U.uSnow.value > 0.5 && (r < 0 || r > 2)) return 'snow';
    if (r >= 0) return r <= 2 || r === 5 || r === 8 ? 'street' : r === 7 ? 'grass' : 'path';
    return this.lawn(x, z) ? 'grass' : 'paved';
  }
}
