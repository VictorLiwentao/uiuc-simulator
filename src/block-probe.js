// What the rich street's windows reflect: a small picture of the street all around, taken from the middle of it near the
// player, a side a frame, and again when the player has moved on or the light has changed. The panes look it up where
// their reflected ray meets the fronts across the way (block-tex.js blkReflect).
import * as THREE from 'three';
import { U } from './env.js';
import { RICH, ZONES, TOWN, CAMPUS, inTown, inRich, FRONTS, SIGNS } from './block.js';
import { blockTex, putShops } from './block-tex.js';

const SIZE = 256, STEP = 14, FAR = 120, MID_Z = -322.5, EYE = 3.2;   // px a side; metres along the street before a new one; the street's middle
const BOX = { town: [90, 60, 28], campus: [75, 60, 110] };      // metres from a pane to what it faces: across, up, along (the Quad is wide)
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], UP = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
const black = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })); black.needsUpdate = true;
U.uBlkCube.value = black;

export class BlockProbe {
  constructor(game) {
    this.g = game; this.on = RICH; this.at = new THREE.Vector3(1e9, 0, 0); this.sun = new THREE.Vector3(); this.night = -1; this.face = -1; this.shots = 0; this.beat = 0;
    this.cam = new THREE.PerspectiveCamera(90, 1, 0.3, FAR);
  }
  mk() { return new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  // What the glass can do without: moving things (they would freeze in it, the player above all), small stuff, and every
  // building with nothing within 70 m of the street (the picture is 256 px a side; drawing the whole campus six times
  // over would cost more than the street itself).
  hidden() {
    const C = this.g.scene.children; if (this.farN !== C.length) { this.farN = C.length; this.far = new Set(C.filter(o => /^landmark:/.test(o.name) && !this.close(o))); }
    const out = C.filter(o => o.visible && (o === this.g.player.obj || this.far.has(o) || /^(npc|fun-|social|walker|koi|corn|soybeans|shop-trail|player|crowd|remote|cannon|gadget|sill|contact|block-shops|block-green|grass|props|courts|water)|traffic|squirrel|pigeon|marks?$|ghost/i.test(o.name || '')));
    // Lamps stay on, though: every shader is made for the number of lights there are, and with one fewer (the glow of the
    // player's suit) three.js made a second one for all that stands along the street, half a minute's worth of freezes.
    for (let i = out.length - 1; i >= 0; i--) { const o = out[i]; let lit = false; o.traverseVisible(q => { if (q.isLight) lit = true; }); if (lit) { out.splice(i, 1); o.traverseVisible(q => { if (q.isMesh || q.isSprite || q.isPoints || q.isLine) { let has = false; q.traverse(c => { if (c.isLight) has = true; }); if (!has) out.push(q); } }); } }
    return out;
  }
  close(o) {
    const box = new THREE.Box3(), M = 70;
    let hit = false; o.traverse(q => { if (hit || !q.isMesh || !q.geometry) return; if (q.isInstancedMesh || !q.geometry.boundingBox && !q.geometry.attributes.position?.array) { hit = !q.geometry.boundingSphere && !q.isInstancedMesh; return; }
      if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); box.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); hit = ZONES.some(Z => box.max.x > Z[0] - M && box.min.x < Z[2] + M && box.max.z > Z[1] - M && box.min.z < Z[3] + M); });
    return hit;
  }
  update() {
    if (!this.on || !blockTex.on) return; const g = this.g, p = g.player.pos;
    putShops(FRONTS.length * 1000 + SIGNS.length);
    if (g.indoors || !inRich(p.x, p.z, 30)) return;
    // on the street from its middle; on the Quad from the middle of the lawn; else from where you are
    const town = inTown(p.x, p.z, 0), quad = !town && Math.abs(p.x) < 75 && p.z > -205 && p.z < 160, S = U.uSunDir.value, n = U.uNight.value, on = (v, a, b) => Math.min(b, Math.max(a, v));
    const x = town ? on(p.x, TOWN[0] + 8, TOWN[2] - 8) : quad ? 0 : on(p.x, CAMPUS[0] + 6, CAMPUS[2] - 6), z = town ? MID_Z : on(p.z, CAMPUS[1] + 6, CAMPUS[3] - 6);
    if (this.face < 0) {
      if (Math.hypot(x - this.at.x, z - this.at.z) < (town ? STEP : 24) && S.distanceToSquared(this.sun) < 1.2e-3 && Math.abs(n - this.night) < 0.03) return;
      this.next = new THREE.Vector3(Math.round(x / 4) * 4, EYE, town ? MID_Z : z); this.box = town ? BOX.town : quad ? BOX.campus : BOX.town; this.sunN = S.clone(); this.nightN = n; this.face = 0;
      this.back = this.back || this.mk(); this.front = this.front || this.mk();
    }
    if (this.beat ^= 1) return;      // (a side every other frame: no frame does much more than its neighbours)
    // (what was left out of a side because its shader is not ready yet (gate.js) is there in the picture after)
    const G = g.renderer.gate, h = G ? G.held : 0; this.shoot(this.face++); if (G && G.held > h) this.miss = true;
    if (this.face < 6) return;
    [this.back, this.front] = [this.front, this.back]; this.face = -1; this.shots++; this.at.copy(this.next); if (this.miss && (this.tries = (this.tries || 0) + 1) < 8) this.at.x = 1e9; else this.tries = 0; this.miss = false; this.sun.copy(this.sunN); this.night = this.nightN;
    U.uBlkCube.value = this.front.texture; U.uBlkCubeP.value.set(this.next.x, this.next.y, this.next.z, 1); U.uBlkBox.value.fromArray(this.box);
  }
  shoot(i) {
    const g = this.g, r = g.renderer, c = this.cam, rt = r.getRenderTarget(), sm = r.shadowMap.needsUpdate, hid = this.hidden();
    c.position.copy(this.next); if (g.terrain && g.terrain.k) c.position.y += g.terrain.warp(c.position.x, c.position.z);
    c.up.fromArray(UP[i]); c.lookAt(c.position.x + DIR[i][0], c.position.y + DIR[i][1], c.position.z + DIR[i][2]); c.updateMatrixWorld();
    for (const o of hid) o.visible = false;
    r.shadowMap.needsUpdate = false; const w = U.uBlkCubeP.value.w; U.uBlkCubeP.value.w = 0;      // (no glass in the glass)
    const mw = g.scene.matrixWorldAutoUpdate; g.scene.matrixWorldAutoUpdate = false;      // (the frame's own draw has just seen to them)
    r.setRenderTarget(this.back, i); r.clear(); r.render(g.scene, c); r.setRenderTarget(rt); g.scene.matrixWorldAutoUpdate = mw;
    U.uBlkCubeP.value.w = w; r.shadowMap.needsUpdate = sm; for (const o of hid) o.visible = true;
  }
}
