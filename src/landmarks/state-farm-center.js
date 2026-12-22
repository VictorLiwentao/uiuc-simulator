// State Farm Center (Assembly Hall, 1963, Harrison & Abramovitz with Ammann & Whitney; renovated 2014-16 by AECOM).
// An edge-supported "flying saucer": a shallow white folded-plate concrete dome (60 radial folds whose ridge ends show
// as grey teeth on the ring) sitting on a thick post-tensioned concrete ring, carried by 30 outward-raking folded-plate
// fins over a faceted, outward-sloping glass concourse wall, on a raised concourse deck with tangential ramps.
// Renovation additions: low curved premium east-entry lobby and glass west-entry pavilions with sloped glass roofs.
import { doorAt } from './door-kit.js';
import { GROUND } from '../layers.js';
export const meta = {
  name: 'State Farm Center',
  osm: ['w899034633'],
  flyover: { r: 170, h: 60, y: 14, a0: -2.3 },
};

export function build(kit) {
  const { THREE } = kit;
  const fp = kit.footprint('w899034633');
  // Circle fitted to the west, north and south edges of the OSM outline (the east bulge is the 2016 lobby).
  const CX = -751.4, CZ = 1222.6;

  const mConc = kit.material({ color: '#a69d8c', top: '#b3ab9b', y0: 0, y1: 16, kind: 2, rough: 0.9 });
  const mWhite = kit.material({ color: '#eeece6', kind: 2, rough: 0.6 });
  const mGlass = kit.material({ color: '#2a3946', kind: 4 });
  const mOrange = kit.material({ color: '#e2601c', kind: 2, rough: 0.55 });
  // plaza paving: pale grey-buff concrete, tinted per slab by vertex colour; pulled forward in depth so the ground's
  // own canvas (the footprint is painted dark there) never shows through
  const mPave = kit.material({ color: '#d9d2c2', kind: 2, rough: 0.92, vertexColors: true, y0: 0, y1: 0.5 });
  mPave.polygonOffset = true; mPave.polygonOffsetFactor = -1; mPave.polygonOffsetUnits = -2;
  // In the dome's shadow and under the deck the only light is the sky map, which made pale concrete read strong blue.
  // Real paving there also takes bounce from the sunlit concrete around it: by day, grey most of the sky light toward
  // a slightly warm neutral (night keeps the shared look).
  {
    const base = mPave.onBeforeCompile, key = mPave.customProgramCacheKey();
    mPave.onBeforeCompile = function (shader, renderer) {
      base.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 id = reflectedLight.indirectDiffuse; float l = dot(id, vec3(0.2126, 0.7152, 0.0722));
          reflectedLight.indirectDiffuse = mix(id, vec3(l) * vec3(1.04, 1.0, 0.93) * 1.12, 0.65 * (1.0 - uNight)); }`);
    };
    mPave.customProgramCacheKey = () => key + ':sfc-pave';
  }

  const conc = [], white = [], glass = [], orange = [];
  const P = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];

  // Raw triangle soup builder (flat normals). Pass points in any winding; `out` gives an outward hint so faces
  // always face the viewer side.
  function soup() {
    const pos = [];
    return {
      tri(a, b, c, hint) {
        if (hint) {
          const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { const t = b; b = c; c = t; }
        }
        pos.push(...a, ...b, ...c);
      },
      quad(a, b, c, d, hint) { this.tri(a, b, c, hint); this.tri(a, c, d, hint); },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        return g;
      },
    };
  }
  const radialHint = (a, y = 0) => [Math.cos(a), y, Math.sin(a)];

  // ------------------------------------------------------------------ key dimensions (metres)
  const R_DOME = 58.6;      // dome springing radius (fold valleys meet the ring top here)
  const Y_RING_TOP = 16.4;  // top of the edge ring
  const Y_RING_BOT = 12.9;  // underside of the edge ring
  const R_RING_TOP = 61.2, R_RING_BOT = 60.7;
  const Y_APEX = 37.8;      // crown (about 125 ft above the sunken arena floor; ~38 m above grade)
  const Y_DECK = 3.8;       // concourse deck level
  const R_GLASS0 = 48.4;    // foot of the sloped glass wall at deck level
  const GLASS_LEAN = 0.3;   // outward lean of the glass (m per m)
  const rGlass = (y) => R_GLASS0 + GLASS_LEAN * (y - Y_DECK);

  // ------------------------------------------------------------------ dome: 60-fold folded plate
  {
    const s = soup(), tee = soup();
    const N = 60, H = Y_APEX - Y_RING_TOP;
    const Rs = (R_DOME * R_DOME + H * H) / (2 * H);       // spherical-cap radius
    const yb = (r) => Y_APEX - Rs + Math.sqrt(Rs * Rs - r * r);
    const A0 = 2.1;                                        // fold depth at the rim
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // deepest a little inside the rim, easing so the ridge-end teeth on the ring stay low (~1.5 m) as photographed
    const amp = (r) => A0 * Math.pow(r / R_DOME, 1.15) * (1 - 0.3 * ss(0.8 * R_DOME, R_DOME, r));
    // fold cross-section: wide shallow valley, sloping flanks, narrow flat ridge
    const prof = [[0.0, 0], [0.27, 0], [0.42, 1], [0.58, 1], [0.73, 0]];
    const ang = [], lift = [];
    for (let k = 0; k < N; k++) for (const [f, l] of prof) { ang.push((k + f) / N * Math.PI * 2 + 0.03); lift.push(l); }
    const M = ang.length;
    // radial rings, denser near the rim where the folds are deep
    const rings = [];
    const NR = 20;
    for (let i = 0; i <= NR; i++) { const t = i / NR; rings.push(R_DOME * Math.pow(t, 0.85)); }
    // rings[] goes 0..R; build from crown outward
    const vert = (r, j) => { const y = yb(r) + amp(r) * lift[j]; return P(r, ang[j], y); };
    const apex = [0, Y_APEX, 0];
    for (let i = 1; i <= NR; i++) {
      const r0 = rings[i - 1], r1 = rings[i];
      for (let j = 0; j < M; j++) {
        const j2 = (j + 1) % M;
        if (i === 1) s.tri(apex, vert(r1, j), vert(r1, j2), [0, 1, 0]);
        else s.quad(vert(r0, j), vert(r1, j), vert(r1, j2), vert(r0, j2), [0, 1, 0]);
      }
    }
    // ridge-end teeth on the ring: vertical trapezoids closing each fold at the rim
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M;
      if (lift[j] === 0 && lift[j2] === 0) continue;
      const a = vert(R_DOME, j), b = vert(R_DOME, j2);
      const a0 = P(R_DOME, ang[j], Y_RING_TOP), b0 = P(R_DOME, ang[j2], Y_RING_TOP);
      const h = radialHint((ang[j] + ang[j2]) / 2);
      if (lift[j] === 0) tee.tri(a0, b, b0, h);
      else if (lift[j2] === 0) tee.tri(a0, a, b0, h);
      else tee.quad(a0, a, b, b0, h);
    }
    white.push(s.geo());
    conc.push(tee.geo());
    // small crown ring / vent at the apex
    white.push(kit.cyl(2.6, 3.0, 0.9, 0, Y_APEX - 0.25, 0, 16));
  }

  // ------------------------------------------------------------------ edge ring
  {
    const s = soup(), SEG = 120;
    for (let i = 0; i < SEG; i++) {
      const a0 = i / SEG * Math.PI * 2, a1 = (i + 1) / SEG * Math.PI * 2, am = (a0 + a1) / 2;
      // outer fascia (leans out slightly at the top)
      s.quad(P(R_RING_BOT, a0, Y_RING_BOT), P(R_RING_TOP, a0, Y_RING_TOP), P(R_RING_TOP, a1, Y_RING_TOP), P(R_RING_BOT, a1, Y_RING_BOT), radialHint(am));
      // top of ring, out to the dome springing (a small drip lip at the edge)
      s.quad(P(R_DOME - 0.6, a0, Y_RING_TOP), P(R_RING_TOP, a0, Y_RING_TOP), P(R_RING_TOP, a1, Y_RING_TOP), P(R_DOME - 0.6, a1, Y_RING_TOP), [0, 1, 0]);
      // underside
      s.quad(P(53.5, a0, Y_RING_BOT), P(R_RING_BOT, a0, Y_RING_BOT), P(R_RING_BOT, a1, Y_RING_BOT), P(53.5, a1, Y_RING_BOT), [0, -1, 0]);
    }
    conc.push(s.geo());
  }

  // ------------------------------------------------------------------ folded-plate fins + faceted sloped glass wall
  {
    const s = soup(), g = soup(), mul = soup();
    const NB = 30, B = Math.PI * 2 / NB;
    const yFinB = 8.2, yNotchB = 11.6;           // fin bottom / glass peak in each notch
    const rFinB = 54.4, rFinT = 60.3;            // fin outer face radius at bottom / top
    const rNotchT = 58.0;                        // notch apex line at the top (shallow there)
    const w0 = 0.2 * B, w1 = 0.34 * B;           // fin half-angle at bottom / top (fins widen upward)
    const rG = rGlass;
    const mullion = (p0, p1, a, wdt = 0.16) => {
      // thin outward-facing strip from p0 to p1, offset off the glass
      const n = radialHint(a), t = [-Math.sin(a) * wdt / 2, 0, Math.cos(a) * wdt / 2], o = 0.05;
      const q = (p, sg) => [p[0] + n[0] * o + t[0] * sg, p[1], p[2] + n[2] * o + t[2] * sg];
      mul.quad(q(p0, -1), q(p0, 1), q(p1, 1), q(p1, -1), n);
    };
    for (let k = 0; k < NB; k++) {
      const c = k * B;
      const fl0 = c - w0, fr0 = c + w0, fl1 = c - w1, fr1 = c + w1;
      const nA = c + B / 2;                       // notch apex angle
      const nextFl0 = c + B - w0, nextFl1 = c + B - w1;
      // fin outer face (trapezoid, wide at top)
      const FLb = P(rFinB, fl0, yFinB), FRb = P(rFinB, fr0, yFinB), FLt = P(rFinT, fl1, Y_RING_BOT), FRt = P(rFinT, fr1, Y_RING_BOT);
      s.quad(FLb, FRb, FRt, FLt, radialHint(c, -0.6));
      // fin soffit back to the glass
      const rgb = rG(yFinB);
      const FLi = P(rgb, fl0, yFinB), FRi = P(rgb, fr0, yFinB);
      s.quad(FLi, FRi, FRb, FLb, [0, -1, 0]);
      // notch: from this fin's right edge to the apex line, and from apex line to the next fin's left edge
      // notch apex is a narrow flat strip, so the glass below it gets the clipped-gable top seen in photos
      const a1 = nA - 0.075 * B, a2 = nA + 0.075 * B;
      const N1b = P(rG(yNotchB), a1, yNotchB), N1t = P(rNotchT, a1, Y_RING_BOT);
      const N2b = P(rG(yNotchB), a2, yNotchB), N2t = P(rNotchT, a2, Y_RING_BOT);
      const GLb = P(rFinB, nextFl0, yFinB), GLt = P(rFinT, nextFl1, Y_RING_BOT), GLi = P(rgb, nextFl0, yFinB);
      s.quad(FRb, FRt, N1t, N1b, radialHint(nA));
      s.quad(N1b, N1t, N2t, N2b, radialHint(nA));
      s.quad(N2b, N2t, GLt, GLb, radialHint(nA));
      // little closing triangles under each notch side (face down and into the notch)
      s.tri(FRb, FRi, N1b, [-Math.sin(fr0), -1, Math.cos(fr0)]);
      s.tri(GLb, GLi, N2b, [Math.sin(nextFl0), -1, -Math.cos(nextFl0)]);
      // glass: strips between angular stations, bottom at deck, top following fin soffits and notch peaks
      const st = [[fl0, yFinB], [fr0, yFinB], [a1, yNotchB], [a2, yNotchB], [nextFl0, yFinB]];
      for (let i = 0; i < st.length - 1; i++) {
        const [a0, y0] = st[i], [a1_, y1] = st[i + 1];
        g.quad(P(rG(Y_DECK), a0, Y_DECK), P(rG(Y_DECK), a1_, Y_DECK), P(rG(y1), a1_, y1), P(rG(y0), a0, y0), radialHint((a0 + a1_) / 2));
      }
      // mullions: verticals at every station and halfway, one transom, sill
      const vs = [fl0, c, fr0, c + B * 0.35, a1, a2, c + B * 0.65];
      const topAt = (a) => { for (let i = 0; i < st.length - 1; i++) { const [a0, y0] = st[i], [a1, y1] = st[i + 1]; if (a >= a0 - 1e-6 && a <= a1 + 1e-6) return y0 + (y1 - y0) * (a - a0) / (a1 - a0 || 1); } return yFinB; };
      for (const a of vs) { const yt = topAt(a); mullion(P(rG(Y_DECK), a, Y_DECK), P(rG(yt), a, yt), a); }
      for (const yT of [6.3]) for (let i = 0; i < st.length - 1; i++) {
        const a0 = st[i][0], a1 = st[i + 1][0];
        const n = radialHint((a0 + a1) / 2), q = (a) => { const p = P(rG(yT) + 0.05, a, yT); return p; };
        const p0 = q(a0), p1 = q(a1);
        mul.quad([p0[0], yT - 0.09, p0[2]], [p1[0], yT - 0.09, p1[2]], [p1[0], yT + 0.09, p1[2]], [p0[0], yT + 0.09, p0[2]], n);
      }
    }
    conc.push(s.geo()); glass.push(g.geo()); white.push(mul.geo());
  }

  // ------------------------------------------------------------------ concourse deck, parapet, ground floor, columns, plaza
  {
    const s = soup(), g = soup(), SEG = 120;
    const rIn = R_GLASS0 - 0.3, rOut = 56.6, yB = 3.15, rWall = 46.6;
    for (let i = 0; i < SEG; i++) {
      const a0 = i / SEG * Math.PI * 2, a1 = (i + 1) / SEG * Math.PI * 2, am = (a0 + a1) / 2, h = radialHint(am);
      s.quad(P(rIn, a0, Y_DECK), P(rOut, a0, Y_DECK), P(rOut, a1, Y_DECK), P(rIn, a1, Y_DECK), [0, 1, 0]);
      s.quad(P(rOut, a0, yB), P(rOut, a0, Y_DECK + 1.05), P(rOut, a1, Y_DECK + 1.05), P(rOut, a1, yB), h);           // edge + parapet face
      s.quad(P(rOut - 0.25, a0, Y_DECK + 1.05), P(rOut, a0, Y_DECK + 1.05), P(rOut, a1, Y_DECK + 1.05), P(rOut - 0.25, a1, Y_DECK + 1.05), [0, 1, 0]);
      s.quad(P(rOut - 0.25, a0, Y_DECK), P(rOut - 0.25, a0, Y_DECK + 1.05), P(rOut - 0.25, a1, Y_DECK + 1.05), P(rOut - 0.25, a1, Y_DECK), [-h[0], 0, -h[2]]);
      s.quad(P(rWall, a0, yB), P(rOut, a0, yB), P(rOut, a1, yB), P(rWall, a1, yB), [0, -1, 0]);                       // deck soffit
      g.quad(P(rWall, a0, 0), P(rWall, a0, yB), P(rWall, a1, yB), P(rWall, a1, 0), h);                                  // recessed ground floor
    }
    for (let k = 0; k < 40; k++) { const a = (k + 0.5) / 40 * Math.PI * 2; conc.push(kit.box(0.7, yB, 0.7, 54.8 * Math.cos(a), 0, 54.8 * Math.sin(a), -a)); }
    conc.push(s.geo()); glass.push(g.geo());
  }

  // ------------------------------------------------------------------ plaza paving
  // Pale grey-buff concrete slabs with saw-cut joints, from the glass line out to r 68. Its own mesh: cells of about
  // 2.5 m so the GPU terrain lift (applied per vertex) follows the ground grid. One long quad sagged below the ground
  // where the land falls away to the south-west, and the mid-grey wall concrete read blue in the dome's shadow.
  const pave = [];
  {
    const R0 = 46.1, R1 = 68, NA = 144, NR = 8, JW = 0.06, Y = GROUND.over;
    const pos = [], col = [];
    // annular cell from r0 to r1 between the angles aL and aR, each edge shifted tangentially by oL / oR metres
    const quad = (r0, r1, aL, oL, aR, oR, k) => {
      const p = [P(r0, aL + oL / r0, Y), P(r1, aL + oL / r1, Y), P(r1, aR + oR / r1, Y), P(r0, aR + oR / r0, Y)];
      const u = [p[1][0] - p[0][0], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][2] - p[0][2]];
      const up = u[1] * v[0] - u[0] * v[1] > 0;      // y of u x v
      const tris = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const t of tris) { pos.push(...p[t]); col.push(k, k * 0.985, k * 0.955); }
    };
    const rr = (i) => R0 + (R1 - R0) * i / NR;
    for (let j = 0; j < NA; j++) {
      const a0 = j / NA * Math.PI * 2, a1 = (j + 1) / NA * Math.PI * 2;
      for (let i = 0; i < NR; i++) {
        const r0 = rr(i) + (i ? JW / 2 : 0), r1 = rr(i + 1) - (i < NR - 1 ? JW / 2 : 0);
        const k = 0.95 + 0.07 * (((j * 73 + i * 151) % 17) / 16);                  // slab-to-slab tone
        quad(r0, r1, a0, JW / 2, a1, -JW / 2, k);                                   // slab
        quad(r0, r1, a1, -JW / 2, a1, JW / 2, 0.84);                                // radial joint on a1
        if (i < NR - 1) quad(r1, r1 + JW, a0, 0, a1, 0, 0.84);                      // ring joint
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    pave.push(geo);
  }

  // ------------------------------------------------------------------ tangential ramps up to the concourse (four corners)
  {
    const s = soup();
    const deg = Math.PI / 180;
    const ramps = [[-92, -127], [-88, -53], [92, 127], [88, 53]];   // [foot, head] angles (north is -90)
    const r0 = 56.9, r1 = 60.0, SEGS = 14;
    for (const [fa, ha] of ramps) {
      const a0 = fa * deg, a1 = ha * deg;
      for (let i = 0; i < SEGS; i++) {
        const t0 = i / SEGS, t1 = (i + 1) / SEGS;
        const b0 = a0 + (a1 - a0) * t0, b1 = a0 + (a1 - a0) * t1;
        const y0 = Y_DECK * t0, y1 = Y_DECK * t1, pw = 1.05;
        s.quad(P(r0, b0, y0 + 0.02), P(r1, b0, y0 + 0.02), P(r1, b1, y1 + 0.02), P(r0, b1, y1 + 0.02), [0, 1, 0]);      // walking surface
        s.quad(P(r1 + 0.25, b0, 0), P(r1 + 0.25, b0, y0 + pw), P(r1 + 0.25, b1, y1 + pw), P(r1 + 0.25, b1, 0), radialHint((b0 + b1) / 2));
        s.quad(P(r1, b0, y0 + pw), P(r1 + 0.25, b0, y0 + pw), P(r1 + 0.25, b1, y1 + pw), P(r1, b1, y1 + pw), [0, 1, 0]);
        s.quad(P(r1, b0, y0), P(r1, b0, y0 + pw), P(r1, b1, y1 + pw), P(r1, b1, y1), radialHint((b0 + b1) / 2 + Math.PI));
        s.quad(P(r0, b0, 0), P(r0, b0, y0 + 0.02), P(r0, b1, y1 + 0.02), P(r0, b1, 0), radialHint((b0 + b1) / 2 + Math.PI));   // the side under the deck
      }
      // landing end wall at the head
      const sg = Math.sign(a1 - a0), out = a1 + sg * Math.PI / 2, a2 = a1 - sg * 0.004, yT = Y_DECK + 1.05;
      s.quad(P(r0, a1, 0), P(r1 + 0.25, a1, 0), P(r1 + 0.25, a1, yT), P(r0, a1, yT), [Math.cos(out), 0, Math.sin(out)]);
      s.quad(P(r0, a2, Y_DECK), P(r1, a2, Y_DECK), P(r1, a2, yT), P(r0, a2, yT), [-Math.cos(out), 0, -Math.sin(out)]);
      s.quad(P(r0, a1, yT), P(r1, a1, yT), P(r1, a2, yT), P(r0, a2, yT), [0, 1, 0]);
    }
    conc.push(s.geo());
  }

  const door = (o, at) => doorAt(o, at, (role, g) => (role === 'glass' ? glass : role === 'pull' ? conc : white).push(g));

  // ------------------------------------------------------------------ 2016 east-entry lobby (curved, from the OSM bulge)
  const toLocal = ([x, z]) => [x - CX, z - CZ];
  {
    const pts = fp ? fp.outer.map(toLocal) : [];
    const deg = Math.PI / 180;
    // collect the bulge: outline points between -44 and +53 degrees lying outside r=60
    const bulge = pts.filter(([x, z]) => { const a = Math.atan2(z, x) / deg, r = Math.hypot(x, z); return a > -44 && a < 53 && r > 60; })
      .sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
    if (bulge.length > 3) {
      const aS = Math.atan2(bulge[0][1], bulge[0][0]), aE = Math.atan2(bulge[bulge.length - 1][1], bulge[bulge.length - 1][0]);
      const ring = [...bulge];
      for (let i = 0; i <= 12; i++) { const a = aE + (aS - aE) * i / 12; ring.push([50 * Math.cos(a), 50 * Math.sin(a)]); }
      // low curved podium: concrete plinth, recessed ribbon of glass, deep concrete fascia with an orange reveal
      const H0 = 0.8, H1 = 3.9, H2 = 5.0;
      conc.push(kit.extrude(ring, 0, H0));
      glass.push(kit.extrude(kit.offset(ring, -0.45), H0, H1));
      conc.push(kit.extrude(ring, H1, H2));
      orange.push(kit.extrude(kit.offset(ring, 0.05), H1 + 0.3, H1 + 0.52));
      // vertical mullions every ~3 m along the curved front
      const m = soup();
      const inner = kit.offset(ring, -0.4);
      for (let i = 0; i < bulge.length - 1; i++) {
        const p = inner[i], q = inner[i + 1];
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 3));
        const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L;     // outward for CCW-in-screen? decide by radial
        const sgn = (nx * (p[0] + q[0]) + nz * (p[1] + q[1])) > 0 ? 1 : -1;
        for (let k = 0; k < n; k++) {
          const t = k / n, x = p[0] + (q[0] - p[0]) * t + nx * sgn * 0.06, z = p[1] + (q[1] - p[1]) * t + nz * sgn * 0.06;
          const tx = (q[0] - p[0]) / L * 0.08, tz = (q[1] - p[1]) / L * 0.08;
          m.quad([x - tx, H0, z - tz], [x + tx, H0, z + tz], [x + tx, H1, z + tz], [x - tx, H1, z - tz], [nx * sgn, 0, nz * sgn]);
        }
      }
      white.push(m.geo());
      // the east doors: a glazed porch through the base, two pairs of doors under a hood (src/interiors/state-farm-center.js door 0)
      const ex = -661.0 - CX, ez = 1222.6 - CZ, PW = 5.4, PH = 3.0, PD = 0.55;
      door({ w: PW, h: PH, leaf: 2.3, pull: 'bar' }, { x: ex + PD - 0.2, z: ez, nx: 1, nz: 0 });
      for (const s of [-1, 1]) conc.push(kit.box(PD + 1.0, H1, 0.35, ex + (PD - 1.0) / 2, 0, ez + s * (PW / 2 + 0.175)));
      conc.push(kit.box(PD + 1.0, H1 - PH, PW, ex + (PD - 1.0) / 2, PH, ez));
      orange.push(kit.box(0.04, 0.22, PW + 0.7, ex + PD + 0.02, PH + 0.34, ez));
    }
  }

  // ------------------------------------------------------------------ 2016 west-entry pavilions: glass prisms with sloped glass roofs
  {
    const deg = Math.PI / 180;
    const m = soup();
    for (const [ad, rOut, half] of [[148.5, 76.0, 7.5], [-156.5, 73.0, 7.0]]) {
      const a = ad * deg;
      const rIn = 50.5, hOut = 5.6, hIn = 9.0;
      // side profile in the radial plane (u = radius, v = height), extruded tangentially
      const shape = new THREE.Shape([new THREE.Vector2(rIn, 0), new THREE.Vector2(rOut, 0), new THREE.Vector2(rOut, hOut), new THREE.Vector2(rIn, hIn)]);
      const gG = new THREE.ExtrudeGeometry(shape, { depth: half * 2, bevelEnabled: false });
      // shape x -> radial, shape y -> up, extrude z -> tangential; rotate so radial axis points along angle a
      gG.translate(0, 0, -half);
      gG.rotateY(-a);
      glass.push(gG);
      // concrete frame: front beam along the top of the outer face, and side rafters following the roof slope
      const R = (u, w, y) => [u * Math.cos(a) - w * Math.sin(a), y, u * Math.sin(a) + w * Math.cos(a)];
      conc.push(...[-1, 1].map(sg => {
        const g = new THREE.BoxGeometry(Math.hypot(rOut - rIn, hIn - hOut), 0.5, 0.45);
        g.rotateZ(Math.atan2(hIn - hOut, rOut - rIn) * -1 + Math.PI);
        const c = R((rIn + rOut) / 2, sg * (half + 0.1), (hIn + hOut) / 2 + 0.2);
        g.rotateY(-a); g.translate(c[0], c[1], c[2]); return g;
      }));
      const beam = new THREE.BoxGeometry(0.55, 0.75, half * 2 + 0.6); beam.translate(rOut + 0.1, hOut - 0.1, 0); beam.rotateY(-a); conc.push(beam);
      const band = new THREE.BoxGeometry(0.06, 0.3, half * 2 + 0.62); band.translate(rOut + 0.4, hOut - 0.12, 0); band.rotateY(-a); orange.push(band);
      // front mullions + roof glazing bars
      const n = Math.round(half * 2 / 2.5);
      const h = [Math.cos(a), 0, Math.sin(a)];
      for (let k = 1; k < n; k++) {
        const w = -half + k * half * 2 / n, t = 0.07;
        m.quad(R(rOut + 0.05, w - t, 0), R(rOut + 0.05, w + t, 0), R(rOut + 0.05, w + t, hOut), R(rOut + 0.05, w - t, hOut), h);
        m.quad(R(rOut, w - t, hOut + 0.05), R(rOut, w + t, hOut + 0.05), R(rIn, w + t, hIn + 0.05), R(rIn, w - t, hIn + 0.05), [0, 1, 0]);
      }
      m.quad(R(rOut + 0.05, -half, 2.9), R(rOut + 0.05, half, 2.9), R(rOut + 0.05, half, 3.07), R(rOut + 0.05, -half, 3.07), h);
      // the way in: a pair of doors in each of the bays beside the middle one's mullion
      const mb = Math.round(n / 2), gap = half * 2 / n;
      for (const k of [mb - 1, mb]) { const [x, , z] = R(rOut + 0.03, -half + (k + 0.5) * gap, 0); door({ w: gap - 0.14, h: 2.9, leaf: 2.3, pull: 'bar' }, { x, z, nx: h[0], nz: h[2] }); }
    }
    white.push(m.geo());
  }

  // ------------------------------------------------------------------ collision at walking height
  // The OSM outline is the whole deck, so drop it: at grade the plaza and the covered walk under the deck are open, and
  // what is solid is the recessed ground-floor wall (r 46.6, carrying the hall and dome above), the 40 deck columns,
  // the ramps (outer parapet wall to the ground; the low run of each ramp is solid underneath), the east lobby
  // podium and the two west glass pavilions.
  if (fp) {
    kit.uncollideFootprint('w899034633');
    const W = (r, a) => [CX + r * Math.cos(a), CZ + r * Math.sin(a)];
    const TOP = Math.max(fp.h || 0, Y_DECK + 30);
    { const ring = []; for (let i = 0; i < 64; i++) ring.push(W(46.6, i / 64 * Math.PI * 2)); kit.collidePoly(ring, TOP); }
    for (let k = 0; k < 40; k++) { const a = (k + 0.5) / 40 * Math.PI * 2, [x, z] = W(54.8, a); kit.collideBox(x, z, 0.7, 0.7, a, Y_DECK); }
    const deg = Math.PI / 180, r0 = 56.9, r1 = 60.0, SEGS = 14;
    for (const [fa, ha] of [[-92, -127], [-88, -53], [92, 127], [88, 53]]) {
      const a0 = fa * deg, a1 = ha * deg;
      for (let i = 0; i < SEGS; i++) {
        const b0 = a0 + (a1 - a0) * i / SEGS, b1 = a0 + (a1 - a0) * (i + 1) / SEGS, y1 = Y_DECK * (i + 1) / SEGS;
        // outer parapet wall (r1 .. r1 + 0.25) down to the ground; the whole ramp width while it is too low to walk under
        const rin = Y_DECK * i / SEGS < 2.1 ? r0 : r1;
        kit.collidePoly([W(rin, b0), W(r1 + 0.3, b0), W(r1 + 0.3, b1), W(rin, b1)], y1 + 1.05);
      }
      const t = Math.sign(a1 - a0) * 0.25 / 58;   // the landing end wall at the head
      kit.collidePoly([W(r0, a1), W(r1 + 0.3, a1), W(r1 + 0.3, a1 + t), W(r0, a1 + t)], Y_DECK + 1.05);
    }
    // east lobby podium: the OSM bulge closed by an arc at r 50 (same outline as the model)
    {
      const pts = fp.outer.map(toLocal);
      const bulge = pts.filter(([x, z]) => { const a = Math.atan2(z, x) / deg, r = Math.hypot(x, z); return a > -44 && a < 53 && r > 60; })
        .sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
      if (bulge.length > 3) {
        const aS = Math.atan2(bulge[0][1], bulge[0][0]), aE = Math.atan2(bulge[bulge.length - 1][1], bulge[bulge.length - 1][0]);
        const ring = [...bulge]; for (let i = 0; i <= 12; i++) { const a = aE + (aS - aE) * i / 12; ring.push([50 * Math.cos(a), 50 * Math.sin(a)]); }
        kit.collidePoly(ring.map(([x, z]) => [CX + x, CZ + z]), 5.0);
      }
    }
    // west glass pavilions
    for (const [ad, rOut, half] of [[148.5, 76.0, 7.5], [-156.5, 73.0, 7.0]]) {
      const a = ad * deg, R = (u, w) => [CX + u * Math.cos(a) - w * Math.sin(a), CZ + u * Math.sin(a) + w * Math.cos(a)];
      kit.collidePoly([R(50.5, -half), R(rOut + 0.4, -half), R(rOut + 0.4, half), R(50.5, half)], 9.0);
    }
  }

  // ------------------------------------------------------------------ assemble (5 draw calls)
  const group = new THREE.Group();
  group.add(kit.merge(conc, mConc), kit.merge(white, mWhite), kit.merge(glass, mGlass), kit.merge(orange, mOrange, { shadow: false }),
    kit.merge(pave, mPave, { shadow: false }));
  group.position.set(CX, 0, CZ);
  return { object: group };
}
