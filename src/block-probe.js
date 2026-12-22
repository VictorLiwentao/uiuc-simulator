// What the rich street's windows reflect: a small picture of the street all around, taken from the middle of it near the
// player, a side a frame, and again when the player has moved on or the light has changed. The panes look it up where
// their reflected ray meets the fronts across the way (block-tex.js blkReflect).
import * as THREE from 'three';
import { U } from './env.js';
import { RICH, RICH_ZONE, inRich } from './block.js';
import { blockTex } from './block-tex.js';

const SIZE = 256, STEP = 14, FAR = 260, MID_Z = -322.5, EYE = 3.2;   // px a side; metres along the street before a new one; the street's middle
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], UP = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const black = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })); black.needsUpdate = true;
U.uBlkCube.value = black;

export class BlockProbe {
  constructor(game) {
    this.g = game; this.on = RICH; this.at = new THREE.Vector3(1e9, 0, 0); this.sun = new THREE.Vector3(); this.night = -1; this.face = -1; this.shots = 0;
    this.cam = new THREE.PerspectiveCamera(90, 1, 0.3, FAR);
  }
  mk() { return new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  // moving things would freeze in the glass, the player above all
  hidden() { return this.g.scene.children.filter(o => o.visible && /^(player|crowd|remote|cannon|gadget|sill|contact|block-shops)|traffic|squirrel|pigeon|marks?$|ghost/i.test(o.name || '')); }
  update() {
    if (!this.on || !blockTex.on) return; const g = this.g, p = g.player.pos;
    if (g.indoors || !inRich(p.x, p.z, 30)) return;
    const x = Math.min(RICH_ZONE[2] - 8, Math.max(RICH_ZONE[0] + 8, p.x)), S = U.uSunDir.value, n = U.uNight.value;
    if (this.face < 0) {
      if (Math.abs(x - this.at.x) < STEP && S.distanceToSquared(this.sun) < 1.2e-3 && Math.abs(n - this.night) < 0.03) return;
      this.next = new THREE.Vector3(Math.round(x / 4) * 4, EYE, MID_Z); this.sunN = S.clone(); this.nightN = n; this.face = 0;
      this.back = this.back || this.mk(); this.front = this.front || this.mk();
    }
    const all = !this.shots; do { this.shoot(this.face++); } while (all && this.face < 6);      // (the first one at once)
    if (this.face < 6) return;
    [this.back, this.front] = [this.front, this.back]; this.face = -1; this.shots++; this.at.copy(this.next); this.sun.copy(this.sunN); this.night = this.nightN;
    U.uBlkCube.value = this.front.texture; U.uBlkCubeP.value.set(this.at.x, this.at.y, this.at.z, 1);
  }
  shoot(i) {
    const g = this.g, r = g.renderer, c = this.cam, rt = r.getRenderTarget(), sm = r.shadowMap.needsUpdate, hid = this.hidden();
    c.position.copy(this.next); if (g.terrain && g.terrain.k) c.position.y += g.terrain.warp(c.position.x, c.position.z);
    c.up.fromArray(UP[i]); c.lookAt(c.position.x + DIR[i][0], c.position.y + DIR[i][1], c.position.z + DIR[i][2]); c.updateMatrixWorld();
    for (const o of hid) o.visible = false;
    r.shadowMap.needsUpdate = false; const w = U.uBlkCubeP.value.w; U.uBlkCubeP.value.w = 0;      // (no glass in the glass)
    r.setRenderTarget(this.back, i); r.clear(); r.render(g.scene, c); r.setRenderTarget(rt);
    U.uBlkCubeP.value.w = w; r.shadowMap.needsUpdate = sm; for (const o of hid) o.visible = true;
  }
}
