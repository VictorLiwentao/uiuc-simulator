// Building identification signs for the Main Quad and Engineering campus buildings that had none.
// The university standard (brand.illinois.edu, "Building signage"; the Sidney Lu Mechanical Engineering Building's
// sign on Green Street, university photo 2023): one freestanding sign at the main entrance, a navy panel in a dark
// bronze frame on two bronze posts, a header row with the orange block I and "University of Illinois", the
// building's full name in white below (wrapped, never abbreviated) and the street address at the foot (shown here
// only where verified from a photo: Sidney Lu, 1206 W Green St, Urbana).
// Placement (scratchpad r13/t35/tools/signs.py): beside the walk to each building's main door, 1.8-4 m off the walk
// edge on the lawn, 5 m or more to the side of the door, facing out from the door, clear of other doors, lamps, trees,
// benches and colliders. Signs that already exist elsewhere are not repeated (Grainger, Siebel Center for Computer
// Science, DCL and Beckman monuments, the uniSign signs of campus-fill-south, the cultural centres).
// Cost: two draws (two 512x512 canvas atlases of eight 256x120 faces; frames and posts use a white strip of the
// same atlas with vertex colours), about 1,100 triangles.
import { fogify } from '../env.js';

export const meta = { name: 'Building signs', osm: [], detail: true };

// [full name as printed (lines), x, z, yaw (mrad: the face looks along (sin yaw, cos yaw)), address or null]
const SIGNS = [
  [['Lincoln Hall'], -47.6, 76.0, 1571],
  [['Gregory Hall'], -72.0, 215.7, 0],
  [['English Building'], -52.8, -47.1, 1571],
  [['Henry Administration', 'Building'], -49.8, -126.2, 1571],
  [['Noyes Laboratory'], 54.2, -115.0, -1571],
  [['Davenport Hall'], 43.7, 19.9, -1571],
  [['Natural History', 'Building'], 70.8, -258.6, -1571],
  [['Harker Hall'], 38.4, -170.1, 0],
  [['Smith Memorial Hall'], 134.0, 175.8, 1571],
  [['Foellinger Auditorium'], 4.5, 115.7, 3142],
  [['Talbot Laboratory'], -47.8, -505.7, 1571],
  [['Everitt Laboratory'], -85.0, -361.6, 0],
  [['Mechanical Engineering', 'Laboratory'], 46.1, -477.3, -1571],
  [['Materials Science and', 'Engineering Building'], 98.3, -363.7, 0],
  [['Loomis Laboratory', 'of Physics'], 290.4, -385.9, -1571],
  [['Sidney Lu', 'Mechanical Engineering', 'Building'], 200.0, -365.7, 0, '1206 W Green St, Urbana'],
];

const CW = 256, CH = 120, PER = 8;          // cell size (px), cells per atlas
const PW = 2.2, PH = PW * CH / CW, Y0 = 0.62; // panel size (m) and its bottom edge
const BRONZE = '#3a3128', NAVY = '#13294b', ORANGE = '#e84a27';

function drawCell(g, cx, cy, s) {
  const [lines, , , , addr] = s;
  g.save(); g.translate(cx, cy);
  g.fillStyle = NAVY; g.fillRect(0, 0, CW, CH);
  // header: block I, a thin rule, the university's name
  const hh = 24;
  g.fillStyle = ORANGE;
  const ix = 12, iy = 5, iw = 11, ih = 14;
  g.fillRect(ix, iy, iw, 3.5); g.fillRect(ix, iy + ih - 3.5, iw, 3.5); g.fillRect(ix + 3.4, iy, iw - 6.8, ih);
  g.fillStyle = '#ffffff'; g.fillRect(ix + iw + 6, iy, 1.4, ih);
  g.font = '600 13px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillText('University of Illinois', ix + iw + 13, iy + ih - 2);
  // divider in the frame colour
  g.fillStyle = BRONZE; g.fillRect(0, hh, CW, 4);
  // the name, as large as fits
  const top = hh + 4, bot = CH - (addr ? 20 : 8), avail = bot - top, n = lines.length;
  let fs = Math.min(n === 1 ? 30 : n === 2 ? 24 : 19, avail / (n * 1.12));
  g.textAlign = 'center'; g.fillStyle = '#ffffff';
  const fontOf = (f) => `700 ${f}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.font = fontOf(fs);
  const wmax = Math.max(...lines.map(l => g.measureText(l).width));
  if (wmax > CW - 18) { fs *= (CW - 18) / wmax; g.font = fontOf(fs); }
  const lh = fs * 1.12, y0 = top + (avail - lh * n) / 2 + fs * 0.86;
  lines.forEach((l, i) => g.fillText(l, CW / 2, y0 + i * lh));
  if (addr) { g.font = '500 12px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.fillText(addr, CW / 2, CH - 7); }
  g.restore();
}

export function build(kit) {
  const { THREE } = kit;
  const object = new THREE.Group();
  const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const FR = col(BRONZE), FRD = col('#2c251e'), WH = [1, 1, 1];
  const WU = [0.5, 0.03];   // uv of the white strip at the foot of each atlas
  for (let a = 0; a * PER < SIGNS.length; a++) {
    const list = SIGNS.slice(a * PER, a * PER + PER);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    list.forEach((s, i) => drawCell(g, (i % 2) * CW, (i >> 1) * CH, s));
    const P = [], N = [], C = [], UV = [];
    const nrm = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
    list.forEach((s, i) => {
      const x = s[1], z = s[2], yaw = s[3] / 1000, c = Math.cos(yaw), sn = Math.sin(yaw);
      // local (u right, y up, w out of the face) -> world: rotation about y by yaw (front = +w = (sin, cos))
      const W = (u, y, w) => [x + u * c + w * sn, y, z - u * sn + w * c];
      const quad = (A, B, Cc, D, cc, uv) => {
        const n = nrm(A, B, Cc), U4 = uv || [WU, WU, WU, WU];
        [[A, 0], [B, 1], [Cc, 2], [A, 0], [Cc, 2], [D, 3]].forEach(([v, k]) => { P.push(...v); N.push(...n); C.push(...cc); UV.push(...U4[k]); });
      };
      const box = (u0, u1, y0, y1, w0, w1, cc, top = true) => {
        quad(W(u0, y0, w1), W(u1, y0, w1), W(u1, y1, w1), W(u0, y1, w1), cc);
        quad(W(u1, y0, w0), W(u0, y0, w0), W(u0, y1, w0), W(u1, y1, w0), cc);
        quad(W(u1, y0, w1), W(u1, y0, w0), W(u1, y1, w0), W(u1, y1, w1), cc);
        quad(W(u0, y0, w0), W(u0, y0, w1), W(u0, y1, w1), W(u0, y1, w0), cc);
        if (top) quad(W(u0, y1, w1), W(u1, y1, w1), W(u1, y1, w0), W(u0, y1, w0), cc);
      };
      const hw = PW / 2, y1 = Y0 + PH, f = 0.06;
      // posts, frame, the panel's body
      for (const sg of [-1, 1]) box(sg * (hw + f) - 0.055, sg * (hw + f) + 0.055, 0, y1 + f + 0.02, -0.055, 0.055, FR);
      box(-hw - f, hw + f, y1, y1 + f, -0.05, 0.05, FR);
      box(-hw - f, hw + f, Y0 - f, Y0, -0.05, 0.05, FR);
      // the panel's edges only: its front and back would sit 2 mm under the printed faces and fight them at a distance
      quad(W(hw, Y0, 0.037), W(hw, Y0, -0.037), W(hw, y1, -0.037), W(hw, y1, 0.037), FRD);
      quad(W(-hw, Y0, -0.037), W(-hw, Y0, 0.037), W(-hw, y1, 0.037), W(-hw, y1, -0.037), FRD);
      // the two faces (the back reads the right way round from behind)
      const cx = (i % 2) * CW, cy = (i >> 1) * CH, u0 = (cx + 0.5) / 512, u1 = (cx + CW - 0.5) / 512, vT = 1 - (cy + 0.5) / 512, vB = 1 - (cy + CH - 0.5) / 512;
      quad(W(-hw, Y0, 0.037), W(hw, Y0, 0.037), W(hw, y1, 0.037), W(-hw, y1, 0.037), WH, [[u0, vB], [u1, vB], [u1, vT], [u0, vT]]);
      quad(W(hw, Y0, -0.037), W(-hw, Y0, -0.037), W(-hw, y1, -0.037), W(hw, y1, -0.037), WH, [[u0, vB], [u1, vB], [u1, vT], [u0, vT]]);
      kit.collideBox(x, z, PW + 0.35, 0.3, -yaw, y1); kit.signLight(x, z, sn, c);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = fogify(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.55, metalness: 0.1 }));
    const m = new THREE.Mesh(geo, mat); m.name = 'building-signs-' + a; m.castShadow = true; m.receiveShadow = true;
    m.userData.noSplit = true;
    object.add(m);
  }
  object.userData.signs = SIGNS.length;
  return { object };
}
