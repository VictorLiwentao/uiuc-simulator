// The land's heights as numbers (USGS lidar, baked by tools/bake_terrain.py): terrain.js draws them, and the ground is laid on
// them (groundlay.js), in a background thread too, where there is no three.js.
export class Relief {
  constructor(data) {
    this.on = false; this.k = 0;
    if (!data || !data.grid) return;
    const g = data.grid, nx = g.nx, nz = g.nz, res = new Int16Array(data.buf), u = g.unit;
    // undo the planar predictor (see bake_terrain.py)
    const q = new Int32Array(nx * nz);
    for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
      const i = r * nx + c;
      const p = r && c ? q[i - nx] + q[i - 1] - q[i - nx - 1] : c ? q[i - 1] : r ? q[i - nx] : 0;
      q[i] = res[i] + p;
    }
    const h = this.h = new Float32Array(nx * nz);
    for (let i = 0; i < h.length; i++) h[i] = q[i] * u;
    Object.assign(this, { x0: g.x0, z0: g.z0, dx: g.dx, nx, nz, h0: g.h0 });
    this.on = true;
  }
  // real height (m above the Main Quad), bilinear like the GPU
  height(x, z) {
    if (!this.on) return 0;
    const { nx, nz, h } = this;
    let fx = (x - this.x0) / this.dx - 0.5, fz = (z - this.z0) / this.dx - 0.5;
    fx = Math.min(Math.max(fx, 0), nx - 1.001); fz = Math.min(Math.max(fz, 0), nz - 1.001);
    const c = fx | 0, r = fz | 0, tx = fx - c, tz = fz - r, i = r * nx + c;
    const a = h[i] + (h[i + 1] - h[i]) * tx, b = h[i + nx] + (h[i + nx + 1] - h[i + nx]) * tx;
    return a + (b - a) * tz;
  }
}
