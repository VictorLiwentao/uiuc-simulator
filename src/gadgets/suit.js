// The Illini Suit's look, dressed over whatever character model the player has (it only uses the shared handles: hips,
// chest, head, arms [{sh, el, s}], legs [{hip, knee, foot, s}]). Our own design: a navy weave body, Illini orange
// gloves, boots, belt and side stripes, a full mask with white eye lenses and an orange crest, an acorn on the chest
// (the campus currency), and a web shooter on each wrist with a cyan glow. Taking it off puts every original material
// and mesh back. A rebuilt body (Dress for class) gets the suit again.
import * as THREE from 'three';
import { fogify } from '../env.js';

let _tex = null;
function textures() {
  if (_tex) return _tex;
  // fine diagonal weave on navy (colour) with a matching bump
  const N = 128, col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = N;
  const c = col.getContext('2d'), b = bmp.getContext('2d');
  c.fillStyle = '#17264d'; c.fillRect(0, 0, N, N); b.fillStyle = '#808080'; b.fillRect(0, 0, N, N);
  for (let i = -N; i < N * 2; i += 6) {
    for (const [ctx, s1, s2] of [[c, 'rgba(40,62,110,0.55)', 'rgba(8,14,32,0.5)'], [b, '#b0b0b0', '#505050']]) {
      ctx.strokeStyle = s1; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + N, N); ctx.stroke();
      ctx.strokeStyle = s2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(i + 3, 0); ctx.lineTo(i + 3 - N, N); ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3);
  const bump = new THREE.CanvasTexture(bmp); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 3);
  // the chest emblem: an acorn in a ring
  const E = document.createElement('canvas'); E.width = E.height = 128; const e = E.getContext('2d');
  e.fillStyle = '#ff6a10'; e.beginPath(); e.arc(64, 64, 60, 0, 6.283); e.fill();
  e.fillStyle = '#13294b'; e.beginPath(); e.arc(64, 64, 50, 0, 6.283); e.fill();
  e.fillStyle = '#f4ead8'; e.beginPath(); e.ellipse(64, 74, 22, 27, 0, 0, 6.283); e.fill();                 // the nut
  e.fillStyle = '#ff6a10'; e.beginPath(); e.ellipse(64, 50, 29, 15, 0, Math.PI, 0); e.lineTo(93, 52); e.quadraticCurveTo(64, 62, 35, 52); e.closePath(); e.fill();   // the cap
  e.strokeStyle = '#13294b'; e.lineWidth = 2; for (let x = 42; x <= 86; x += 7) { e.beginPath(); e.moveTo(x, 40); e.lineTo(x + 4, 55); e.stroke(); }
  e.fillStyle = '#ff6a10'; e.fillRect(61, 26, 6, 12);                                                        // stem
  const emb = new THREE.CanvasTexture(E); emb.colorSpace = THREE.SRGBColorSpace;
  // Boosted: a deeper navy weave with glowing orange circuit lines (pinstripe pairs with ticks), as colour and glow maps
  const BC = document.createElement('canvas'), BL = document.createElement('canvas'); BC.width = BC.height = BL.width = BL.height = N;
  const bc = BC.getContext('2d'), bl = BL.getContext('2d');
  bc.drawImage(col, 0, 0); bc.fillStyle = 'rgba(4,8,22,0.38)'; bc.fillRect(0, 0, N, N);
  bl.fillStyle = '#000'; bl.fillRect(0, 0, N, N);
  for (const ctx of [bc, bl]) {
    ctx.strokeStyle = ctx === bl ? '#ffffff' : '#ff8a3a'; ctx.lineWidth = 1.6;
    for (let x = 14; x < N; x += 64) for (const dx of [0, 6]) { ctx.beginPath(); ctx.moveTo(x + dx, 0); ctx.lineTo(x + dx, N); ctx.stroke(); }
    for (let y = 10; y < N; y += 32) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(28, y); ctx.moveTo(78, y + 16); ctx.lineTo(92, y + 16); ctx.stroke(); }
  }
  const mapB = new THREE.CanvasTexture(BC); mapB.colorSpace = THREE.SRGBColorSpace; mapB.wrapS = mapB.wrapT = THREE.RepeatWrapping; mapB.repeat.set(3, 3);
  const glowB = new THREE.CanvasTexture(BL); glowB.wrapS = glowB.wrapT = THREE.RepeatWrapping; glowB.repeat.set(3, 3);
  return (_tex = { map, bump, emb, mapB, glowB });
}

function mats(boost) {
  const T = textures();
  if (boost) return {
    navy: fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.mapB, bumpMap: T.bump, bumpScale: 0.35, emissive: '#ff6a10', emissiveMap: T.glowB, emissiveIntensity: 1.1, roughness: 0.45, metalness: 0.2 })),
    orange: fogify(new THREE.MeshStandardMaterial({ color: '#ff7414', emissive: '#ff5200', emissiveIntensity: 0.55, roughness: 0.32, metalness: 0.2 })),
    dark: fogify(new THREE.MeshStandardMaterial({ color: '#0b1022', roughness: 0.5, metalness: 0.3 })),
    lens: fogify(new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffa53a', emissiveIntensity: 1.3, roughness: 0.15, metalness: 0.1 })),
    steel: fogify(new THREE.MeshStandardMaterial({ color: '#e0b764', roughness: 0.25, metalness: 0.9 })),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a2a').multiplyScalar(2.4), toneMapped: false }),
    emb: fogify(new THREE.MeshStandardMaterial({ map: T.emb, transparent: true, emissive: '#ff6a10', emissiveMap: T.emb, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 })),
  };
  return {
    navy: fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.map, bumpMap: T.bump, bumpScale: 0.35, roughness: 0.55, metalness: 0.12 })),
    orange: fogify(new THREE.MeshStandardMaterial({ color: '#ff6a10', roughness: 0.38, metalness: 0.15 })),
    dark: fogify(new THREE.MeshStandardMaterial({ color: '#0b1022', roughness: 0.6, metalness: 0.2 })),
    lens: fogify(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfe9ff', emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.1 })),
    steel: fogify(new THREE.MeshStandardMaterial({ color: '#c7ccd4', roughness: 0.3, metalness: 0.85 })),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color('#58e0ff').multiplyScalar(2.2), toneMapped: false }),
    emb: fogify(new THREE.MeshStandardMaterial({ map: T.emb, transparent: true, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 })),
  };
}

// how far a bone's own meshes reach along an axis (sign +1/-1) around height y, in the bone's space; def if none
function ext(bone, y, axis, sign, def) {
  let best = null;
  for (const o of bone.children) {
    if (!o.isMesh || !o.name.startsWith('person-')) continue;
    const a = o.geometry.attributes.position; if (!a) continue;
    const k = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    for (let i = 0; i < a.count; i++) {
      if (Math.abs(a.getY(i) - y) > 0.025) continue;
      const v = a.array[i * 3 + k] * sign; if (best === null || v > best) best = v;
    }
  }
  return best === null ? def : best * sign;
}

export class Suit {
  constructor() { this.on = false; this.saved = []; this.added = []; this.M = null; this.char = null; }
  // both looks' materials, made ahead (the game compiles their shaders while it loads; see Gadgets.warm)
  warm() { this.M = this.M || mats(false); this.MB = this.MB || mats(true); return [...Object.values(this.M), ...Object.values(this.MB)]; }
  under(o, root) { for (let p = o; p; p = p.parent) if (p === root) return true; return false; }
  dress(char, lamp, boosted = this.boosted) {
    if (this.char) this.undress();
    this.boosted = !!boosted;
    const M = boosted ? (this.MB || (this.MB = mats(true))) : (this.M || (this.M = mats(false)));
    this.char = char;
    // a body built for the suit: a plain tee and leggings, no bag, so no hood or backpack shows through. The saved look
    // (what the game stores and shares) stays as it is; taking the suit off builds it again.
    this.rebuilt = false;
    if (char.build && char.look) {
      const real = char.look;
      char.look = { ...real, bag: 0, backpack: false, style: 1, lower: 4, extra: 0 };
      this.rebuilding = true; try { char.build(); } finally { char.look = real; this.rebuilding = false; }
      this.rebuilt = true;
    }
    if (typeof lamp === 'function') lamp = lamp();   // (a rebuild fits a new chest lamp)
    const add = (parent, mesh) => { mesh.castShadow = true; parent.add(mesh); this.added.push(mesh); return mesh; };
    const hands = new Set(), feet = new Set();
    for (const a of char.arms) a.el.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry') hands.add(o); });
    for (const l of char.legs) l.foot.traverse(o => { if (o.isMesh) feet.add(o); });
    char.root.traverse(o => {
      if (!o.isMesh || (lamp && this.under(o, lamp))) return;
      if (o === lamp || o.userData.suitKeep) return;
      this.saved.push([o, o.material, o.visible]);
      if (this.under(o, char.head)) { o.visible = false; return; }
      // hoods and backpacks sit behind the torso: put them away
      if (o.parent === char.chest && o.position.z < -0.08) { o.visible = false; return; }
      if (hands.has(o)) { o.material = M.orange; return; }
      if (feet.has(o)) { const c = o.material.color; o.material = c && c.r + c.g + c.b < 0.5 ? M.dark : M.orange; return; }
      o.material = M.navy;
    });
    // mask
    const H = char.head;
    const mask = add(H, new THREE.Mesh(new THREE.SphereGeometry(0.121, 24, 18), M.navy)); mask.scale.set(0.97, 1.1, 1.04);
    const crest = add(H, new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.011, 6, 22, Math.PI), M.orange)); crest.rotation.y = Math.PI / 2; crest.scale.set(1, 1.1, 1.04);
    for (const s of [-1, 1]) {
      const rim = add(H, new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), M.dark)); rim.scale.set(1.25, 0.82, 0.3); rim.position.set(0.043 * s, 0.022, 0.106); rim.rotation.set(0, 0.42 * s, -0.32 * s);
      const lens = add(H, new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), M.lens)); lens.scale.set(1.25, 0.8, 0.3); lens.position.set(0.044 * s, 0.022, 0.111); lens.rotation.set(0, 0.42 * s, -0.32 * s);
    }
    // chest emblem, belt, stripes, shooters, gloves: fitted to the body's own surface
    const chestZ = ext(char.chest, 0.3, 'z', 1, 0.128);   // (left of the chest lamp)
    const emb = add(char.chest, new THREE.Mesh(new THREE.CircleGeometry(0.068, 28), M.emb)); emb.position.set(-0.015, 0.3, chestZ + 0.004); emb.rotation.x = -0.12;
    const bx = ext(char.hips, 0.06, 'x', 1, 0.17), bz = Math.max(ext(char.hips, 0.06, 'z', 1, 0.12), -ext(char.hips, 0.06, 'z', -1, -0.12));
    const belt = add(char.hips, new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 6, 32), M.orange)); belt.rotation.x = Math.PI / 2; belt.position.y = 0.06; belt.scale.set(bx + 0.006, bz + 0.006, 1);
    const buckle = add(char.hips, new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.036, 0.012), M.steel)); buckle.position.set(0, 0.06, bz + 0.016);
    for (const a of char.arms) {
      const ax = Math.abs(ext(a.sh, -0.15, 'x', a.s, a.s * 0.045));
      const st = add(a.sh, new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.17, 3, 6), M.orange)); st.position.set(a.s * (ax + 0.002), -0.15, 0);
      const gv = add(a.el, new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), M.orange)); gv.scale.set(1, 1.28, 0.95); gv.position.set(0, -0.252, 0.006);
      const sh = add(a.el, new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.05, 0.065, 14), M.steel)); sh.position.y = -0.19;
      const gl = add(a.el, new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.007, 5, 18), M.glow)); gl.rotation.x = Math.PI / 2; gl.position.y = -0.165; gl.castShadow = false;
      a.shooter = sh;
    }
    if (boosted) {   // Boosted extras: a glowing ring round the emblem, side crests, shoulder caps
      const ring = add(char.chest, new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 6, 32), M.glow)); ring.position.set(-0.015, 0.3, chestZ + 0.006); ring.rotation.x = -0.12; ring.castShadow = false;
      for (const sd of [-1, 1]) { const c2 = add(H, new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.006, 5, 20, Math.PI * 0.8), M.orange)); c2.rotation.set(0, Math.PI / 2 + sd * 0.42, 0.3 * sd); c2.scale.set(1, 1.08, 1.03); }
      for (const a of char.arms) { const cap = add(a.sh, new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.orange)); cap.position.set(a.s * 0.012, 0.01, 0); cap.scale.set(1.05, 0.7, 1.05); }
    }
    for (const l of char.legs) { const lx = Math.abs(ext(l.hip, -0.2, 'x', l.s, l.s * 0.07)); const st = add(l.hip, new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.3, 3, 6), M.orange)); st.position.set(l.s * (lx + 0.001), -0.21, 0); }
    this.on = true;
  }
  undress() {
    for (const [o, m, v] of this.saved) { o.material = m; o.visible = v; }
    for (const m of this.added) { m.parent && m.parent.remove(m); m.geometry.dispose(); }
    const ch = this.char, rebuilt = this.rebuilt;
    if (ch) for (const a of ch.arms) delete a.shooter;
    this.saved = []; this.added = []; this.char = null; this.on = false; this.rebuilt = false;
    if (ch && rebuilt) ch.build();   // the real clothes again
  }
  // where a web line leaves the wrist (world space)
  wrist(char, arm, out) {
    const a = char.arms[arm];
    return out.set(0, -0.26, 0.02).applyMatrix4(a.el.matrixWorld);
  }
}
