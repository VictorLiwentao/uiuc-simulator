// Interior mapping shared by the generic facades (buildings.js) and landmark glass (materials.js): a fake room behind
// each window (floor, ceiling, walls, furniture, a shop's goods by trade, lit at night). Needs hash12 (GLSL_NOISE),
// a uniform float uNight and a FQ define (0 flat, 1 rooms, 2 rooms with furniture and shop fittings; SHOP_ROOMS: the
// fittings on every setting).
export const GLSL_ROOMS = /* glsl */`
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 hash32(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }

// Store shelving seen face on: rows of goods in brand blocks (runs of the same pack), shadow above each row, a shelf
// lip with its price strip. q in metres on the shelf face; sv: how colourful the packaging is.
vec3 goods(vec2 q, float rid, float sv) {
  float row = floor(q.y / 0.4), ly = fract(q.y / 0.4) * 0.4;
  if (ly < 0.035) return ly > 0.022 ? vec3(0.82, 0.82, 0.78) : vec3(0.5, 0.51, 0.52);
  float sx = q.x + row * 0.37, bw = 0.3 + 0.5 * hash12(vec2(row, rid + 9.0));
  vec3 bc = hash32(vec2(floor(sx / bw), row + rid * 3.0));
  float iw = 0.06 + 0.09 * bc.z, fx = fract(sx / iw), ih = 0.035 + 0.17 + 0.14 * bc.x;
  if (ly > ih) return vec3(0.035, 0.032, 0.03) * (1.0 + 2.0 * step(0.36, ly));
  vec3 col = mix(vec3(0.72, 0.7, 0.64), bc * bc * 1.3, sv) * (0.6 + 0.4 * bc.y);
  if (fx < 0.07 || fx > 0.93) col *= 0.5;
  if (abs(ly - 0.035 - (ih - 0.035) * 0.5) < 0.025) col = mix(col, vec3(0.9, 0.88, 0.82), 0.45);
  return col;
}

// A room behind a window. o: entry point (x across the room from its centre, y above its floor, z = 0 at the glass),
// d: view ray in the same frame (z into the room). Returns radiance. sc: shop category for kind 2 (0 cafe 1 restaurant
// 2 fast food 3 bar 4 retail 5 grocery/pharmacy 6 service 7 venue), so each storefront is furnished for its trade.
vec3 roomColor(vec3 o, vec3 d, float hw, float H, float D, float rid, float kind, float lit, vec3 lamp, float dayL, float sc) {
  if (o.y > H || o.y < 0.0) return vec3(0.006) + lamp * lit * 0.05;     // slab / plenum zone
  d.x = abs(d.x) < 1e-3 ? 1e-3 : d.x; d.y = abs(d.y) < 1e-3 ? 1e-3 : d.y;
  vec3 inv = 1.0 / d;
  float tz = (D - o.z) * inv.z;
  float tx = (sign(d.x) * hw - o.x) * inv.x;
  float ty = ((d.y > 0.0 ? H : 0.0) - o.y) * inv.y;
  float t = min(tz, min(tx, ty));
  vec3 p = o + d * t;
  vec3 h = hash32(vec2(rid * 13.1, rid * 7.7 + 1.0));
  bool sk = kind > 1.5 && kind < 2.5;
  bool dine = sk && (sc < 1.5 || (sc > 2.5 && sc < 3.5)), fast = sk && sc > 1.5 && sc < 2.5, bar = sk && sc > 2.5 && sc < 3.5;
  vec3 wallC, floorC, ceilC = vec3(0.62, 0.62, 0.6), glow = vec3(0.0);
  if (kind < 0.5) { wallC = mix(vec3(0.42, 0.42, 0.38), vec3(0.5, 0.52, 0.46), h.x); floorC = mix(vec3(0.09, 0.1, 0.11), vec3(0.2, 0.18, 0.15), h.y); }
  else if (kind < 1.5) { wallC = mix(mix(vec3(0.55, 0.47, 0.36), vec3(0.38, 0.44, 0.48), h.x), vec3(0.6, 0.57, 0.52), h.z); floorC = h.y < 0.6 ? vec3(0.19, 0.1, 0.045) : vec3(0.3, 0.27, 0.22); }
  else if (sk) {
    if (sc < 0.5)      { wallC = mix(vec3(0.5, 0.36, 0.24), vec3(0.6, 0.58, 0.54), h.x); floorC = vec3(0.3, 0.19, 0.1); ceilC = vec3(0.16, 0.15, 0.14); }   // cafe: wood, exposed dark ceiling
    else if (sc < 1.5) { wallC = mix(vec3(0.34, 0.18, 0.12), vec3(0.5, 0.44, 0.36), h.x); floorC = vec3(0.2, 0.12, 0.07); ceilC = vec3(0.14, 0.12, 0.11); }
    else if (sc < 2.5) { wallC = mix(vec3(0.72, 0.7, 0.66), vec3(0.6, 0.14, 0.1), step(0.55, h.x)); floorC = vec3(0.46, 0.43, 0.39); ceilC = vec3(0.72); }
    else if (sc < 3.5) { wallC = vec3(0.15, 0.1, 0.07); floorC = vec3(0.08, 0.06, 0.05); ceilC = vec3(0.04); }
    else if (sc < 4.5) { wallC = mix(vec3(0.8, 0.78, 0.74), vec3(0.36, 0.38, 0.4), step(0.72, h.x)); floorC = mix(vec3(0.5, 0.47, 0.42), vec3(0.28, 0.2, 0.13), h.y); ceilC = vec3(0.75); }
    else if (sc < 5.5) { wallC = vec3(0.76, 0.76, 0.74); floorC = vec3(0.56, 0.56, 0.54); ceilC = vec3(0.8); }
    else if (sc < 6.5) { wallC = mix(vec3(0.8, 0.79, 0.76), vec3(0.5, 0.58, 0.62), step(0.65, h.x)); floorC = vec3(0.34, 0.33, 0.32); ceilC = vec3(0.78); }
    else               { wallC = vec3(0.28, 0.22, 0.18); floorC = vec3(0.11, 0.09, 0.08); ceilC = vec3(0.18); }
  }
  else { wallC = vec3(0.45, 0.46, 0.45); floorC = vec3(0.11, 0.12, 0.14); }
  float face = t == ty ? (d.y > 0.0 ? 3.0 : 2.0) : t == tx ? 1.0 : 0.0;
  vec3 c = face > 2.5 ? ceilC : face > 1.5 ? floorC : wallC * (face > 0.5 ? 0.82 : 1.0);
  if (face > 1.5 && face < 2.5 && sk && (sc > 1.5 && sc < 2.5 || sc > 4.5 && sc < 5.5)) c *= 0.9 + 0.1 * step(0.04, min(fract(p.x / 0.6), fract(p.z / 0.6)));  // floor tiles
  // lamp: a ceiling light somewhere in the room, or (homes) a low table lamp to one side
  float side = h.x < 0.5 ? 1.0 : -1.0;
  vec3 lp = vec3(-side * hw * 0.35, H - 0.12, D * (0.35 + 0.3 * h.y));
  if (kind > 0.5 && kind < 1.5 && h.z > 0.55) lp = vec3(-side * (hw - 0.4), 1.1, D * 0.75);
  if (dine) lp.y = H - 0.9;
#if FQ >= 2 || defined(SHOP_ROOMS)
  if (face < 0.5 && sk) {          // the back wall of a shop, by trade
    if (dine || fast) {
      if (p.y < 1.05) {            // service counter / bar along the back
        c = fast ? mix(vec3(0.55, 0.56, 0.57), vec3(0.7, 0.12, 0.08), step(0.5, h.z)) : mix(vec3(0.14, 0.08, 0.05), vec3(0.3, 0.2, 0.12), h.y);
        if (p.y > 0.98) c = fast ? vec3(0.75) : vec3(0.1, 0.08, 0.07);
      } else if (bar && p.y > 1.2 && p.y < 2.5) {    // back bar: lit shelves of bottles
        float sy = fract((p.y - 1.2) / 0.43), bx = fract(p.x / 0.11);
        vec3 bc = hash32(floor(vec2(p.x / 0.11, (p.y - 1.2) / 0.43)) + rid);
        bool bottle = sy > 0.06 && sy < 0.06 + (0.55 + 0.3 * bc.x) * (bx > 0.3 && bx < 0.7 ? 1.0 : 0.55) && bc.z > 0.15;
        c = sy < 0.06 ? vec3(0.3, 0.22, 0.12) : vec3(0.05, 0.04, 0.03);
        if (bottle) { c = mix(vec3(0.35, 0.2, 0.05), vec3(0.08, 0.25, 0.1), step(0.6, bc.y)); glow += c * 0.4; }
        glow += vec3(1.0, 0.6, 0.25) * 0.08 * (1.0 - sy);
      } else if (!bar && p.y > 1.85 && p.y < 2.6 && abs(p.x) < hw - 0.4) {   // menu boards above the counter
        float mx = fract(p.x / 1.2);
        if (mx > 0.05 && mx < 0.95) {
          bool line = fract((p.y - 1.85) / 0.09) < 0.35 && abs(fract(p.x / 1.2) - 0.5) < 0.38 && hash12(floor(vec2(p.x / 0.3, p.y / 0.09)) + rid) > 0.25;
          if (fast) { c = line ? vec3(0.95, 0.9, 0.8) : mix(vec3(0.6, 0.1, 0.06), vec3(0.15, 0.12, 0.1), step(0.5, h.y)); glow += c * 0.9; }
          else c = line ? vec3(0.7, 0.68, 0.62) : vec3(0.06, 0.06, 0.055);
        }
      } else if (!fast && p.y > 1.4 && p.y < 2.1) {     // framed pictures on the dining room wall
        vec2 q = vec2(fract(p.x / 1.7) - 0.5, p.y - 1.75);
        if (abs(q.x) < 0.22 && abs(q.y) < 0.3) c = abs(q.x) > 0.19 || abs(q.y) > 0.27 ? vec3(0.06) : mix(vec3(0.5, 0.4, 0.3), vec3(0.3, 0.38, 0.4), hash12(vec2(floor(p.x / 1.7), rid)));
      }
    } else if (sc > 4.5 && sc < 5.5 || sc > 3.5 && sc < 4.5 && h.z < 0.5) {   // shelving with goods (grocery: brighter packs)
      if (p.y > 0.1 && p.y < 2.1) c = goods(vec2(p.x, p.y - 0.1), rid + 5.0, sc > 4.5 ? 0.75 : 0.4);
      else if (p.y <= 0.1) c = vec3(0.08);
    } else if (sc > 3.5 && sc < 4.5) {        // apparel: wall rails of hanging clothes above shelves of folded stock
      if (p.y > 1.0 && p.y < 2.0) {
        float gx = p.x / 0.07; vec3 gc = hash32(vec2(floor(gx), rid + floor(p.x / 1.4)));
        bool g = fract(gx) > 0.12 && p.y > 1.15 + 0.35 * gc.y * step(0.6, gc.z) && p.y < 1.92;
        c = g ? mix(vec3(0.15), gc * 0.8 + 0.1, 0.35 + 0.4 * step(0.5, h.y)) * (0.8 + 0.2 * fract(gx)) : p.y > 1.92 && p.y < 1.95 ? vec3(0.6) : wallC;
      } else if (p.y < 0.9) { vec3 gc = hash32(floor(vec2(p.x / 0.3, p.y / 0.18)) + rid); c = fract(p.y / 0.3) < 0.08 ? vec3(0.4, 0.3, 0.2) : mix(wallC * 0.6, gc * 0.7, 0.4); }
    } else if (sc > 5.5 && sc < 6.5) {        // service: a logo panel and a counter
      if (abs(p.x) < 0.9 && abs(p.y - 1.9) < 0.3) { c = mix(vec3(0.1, 0.2, 0.35), vec3(0.4, 0.1, 0.12), h.y); glow += c * 0.15; }
      else if (p.y < 1.0 && abs(p.x) < hw * 0.6) c = p.y > 0.95 ? vec3(0.8) : vec3(0.55, 0.45, 0.35);
    } else if (abs(p.x - side * hw * 0.3) < 0.5 && abs(p.y - 1.6) < 0.7) {   // venue: posters
      c = hash32(vec2(rid, 3.0)) * 0.6; glow += c * 0.2;
    }
  } else if (face < 0.5) {   // back wall: a doorway into the corridor, or a picture / whiteboard
    if (h.y > 0.6 && abs(p.x - side * hw * 0.45) < 0.45 && p.y < 2.05) c = vec3(0.03);
    else { vec2 q = p.xy - vec2(-side * hw * 0.3, 1.5); if (abs(q.x) < 0.4 + 0.35 * h.x && abs(q.y) < 0.3) c = kind < 0.5 ? vec3(0.72) : mix(vec3(0.12, 0.09, 0.07), vec3(0.32, 0.22, 0.15), h.y); }
  }
  // furniture standing in the room: a plane parallel to the glass part way in
  float zf = D * (sk ? 0.3 + 0.2 * h.z : 0.45 + 0.3 * h.z);
  float tf = (zf - o.z) * inv.z;
  if (tf > 0.0 && tf < t) {
    vec2 q = (o + d * tf).xy;
    bool hit = false; vec3 fc = vec3(0.07, 0.065, 0.06);
    if (sk && (dine || fast)) {
      if (bar && h.y < 0.6) {                 // bar counter with stools
        hit = q.y < 1.08 && abs(q.x) < hw - 0.3;
        fc = q.y > 1.02 ? vec3(0.08, 0.05, 0.03) : vec3(0.18, 0.11, 0.06) * (0.8 + 0.2 * step(0.5, fract(q.x / 0.12)));
      } else {                                // tables (pedestal) with a chair either side
        float per = fast ? 1.6 : 1.9, cx = (fract(q.x / per + h.x) - 0.5) * per;
        float top = fast ? 0.76 : 0.74;
        bool tbl = abs(cx) < 0.36 && abs(q.y - top) < 0.025 || abs(cx) < 0.03 && q.y < top || abs(cx) < 0.22 && q.y < 0.03;
        float ax = abs(cx) - 0.55;
        bool chair = abs(ax) < 0.2 && abs(q.y - 0.46) < 0.025 || abs(ax - 0.17) < 0.02 && q.y < 0.92 || abs(ax + 0.17) < 0.02 && q.y < 0.46;
        if (fast) chair = abs(ax) < 0.22 && q.y < 0.47 && q.y > 0.4 || abs(ax - 0.2) < 0.05 && q.y < 1.0;
        hit = (tbl || chair) && abs(q.x) < hw - 0.3;
        fc = tbl ? (fast ? vec3(0.7, 0.68, 0.64) : mix(vec3(0.22, 0.13, 0.07), vec3(0.08, 0.07, 0.06), h.z)) : fast ? vec3(0.65, 0.12, 0.08) * (0.6 + 0.6 * step(0.5, h.z)) : vec3(0.06, 0.05, 0.045);
      }
      // pendant lamps over the tables (cafes, restaurants, bars)
      if (!fast && !hit) {
        float px = (fract(q.x / 1.9 + h.x) - 0.5) * 1.9, py = q.y - (H - 0.9);
        if (abs(px) < 0.008 && py > 0.0) { hit = true; fc = vec3(0.02); }
        else if (py < 0.0 && py > -0.2 && abs(px) < 0.18 * (1.0 + py * 2.5) + 0.04) { hit = true; fc = vec3(0.04, 0.035, 0.03); if (py < -0.15) { fc = vec3(1.0, 0.75, 0.45); glow += fc * lit * 2.0; } }
      }
    } else if (sk && sc > 3.5 && sc < 4.5) {  // apparel: a free-standing rail and a display table
      float rx = q.x + side * hw * 0.25;
      if (abs(rx) < hw * 0.32) {
        float gx = rx / 0.06; vec3 gc = hash32(vec2(floor(gx), rid * 3.0));
        if (abs(q.y - 1.42) < 0.015) { hit = true; fc = vec3(0.55); }
        else if (q.y < 1.4 && q.y > 0.6 + 0.35 * gc.x * step(0.55, gc.z) && fract(gx) > 0.1) { hit = true; fc = mix(vec3(0.12), gc * 0.75 + 0.08, 0.3 + 0.4 * step(0.5, h.y)) * (0.75 + 0.25 * fract(gx)); }
        else if (abs(abs(rx) - hw * 0.32) < 0.02 && q.y < 1.42) { hit = true; fc = vec3(0.5); }
      } else if (abs(q.x - side * hw * 0.55) < 0.6 && q.y < 0.8) { hit = true; fc = q.y > 0.74 ? vec3(0.75, 0.73, 0.7) : vec3(0.3, 0.22, 0.15); if (q.y > 0.8 - 0.06 && q.y < 0.8) fc = hash32(vec2(floor(q.x / 0.25), rid)) * 0.6; }
    } else if (sk && sc > 5.5 && sc < 6.5) {  // service: a front desk and a waiting chair
      if (q.y < 1.05 && abs(q.x + side * hw * 0.2) < hw * 0.35) { hit = true; fc = q.y > 1.0 ? vec3(0.82) : vec3(0.5, 0.42, 0.33); }
      else if (abs(q.x - side * hw * 0.6) < 0.25 && (q.y < 0.45 && q.y > 0.4 || q.y < 0.85 && abs(q.x - side * hw * 0.6 - 0.22) < 0.03)) { hit = true; fc = vec3(0.1); }
    } else if (sk && sc > 6.5) {
      hit = false;
    } else if (sk) {                          // grocery / general retail: gondola shelving with goods
      hit = abs(q.x) < hw - 0.5 && q.y < 1.55;
      fc = q.y < 0.1 ? vec3(0.08) : goods(vec2(q.x, q.y - 0.1), rid, sc > 4.5 && sc < 5.5 ? 0.75 : 0.4);
      if (q.y > 1.5) fc = vec3(0.6);
    } else {
      float tw = 0.6 + 0.5 * h.y, tc = (fract(rid * 7.3) - 0.5) * 1.6 * max(hw - tw * 0.5, 0.0);  // tall piece somewhere in view
      float th = kind < 0.5 ? 1.35 + 0.5 * h.z : 1.75 + 0.3 * h.z;
      if (fract(rid * 3.7) > 0.3 && abs(q.x - tc) < tw * 0.5 && q.y < th) {
        hit = true;
        fc = kind < 0.5 ? vec3(0.32, 0.32, 0.3) : mix(vec3(0.16, 0.1, 0.06), vec3(0.35, 0.3, 0.24), h.x);
        if (kind > 0.5 && h.y > 0.45) {   // bookshelf: rows of coloured spines
          vec3 bk = hash32(floor(vec2(q.x / 0.05, q.y / 0.38)) + rid);
          if (fract(q.y / 0.38) > 0.12 && fract(q.y / 0.38) < 0.85) fc = bk * bk * 0.45 + 0.03;
        }
        if (kind < 0.5 && fract(q.y / 0.44) < 0.04) fc *= 0.5;            // cabinet drawers
      }
      float fx = q.x + side * hw * 0.25, fwid = hw * 0.45;
      if (!hit) {
        if (kind > 0.5 && kind < 1.5) { hit = abs(fx) < fwid && q.y < (abs(fx) < fwid - 0.22 ? 0.85 : 0.6); fc = mix(vec3(0.2, 0.12, 0.08), vec3(0.12, 0.15, 0.22), h.x); }
        else hit = (abs(fx) < fwid && abs(q.y - 0.74) < 0.03) || (abs(abs(fx) - fwid + 0.05) < 0.03 && q.y < 0.74) || (abs(fx) < 0.26 && q.y > 0.8 && q.y < 1.12);
      }
    }
    if (hit) { c = fc; p = o + d * tf; face = 4.0; }
  }
#endif
  vec3 col = c * dayL * mix(1.2, 0.25, sat(p.z / D)) * (face > 2.5 && face < 3.5 ? 0.5 : 1.0);
  if (lit > 0.5) {
    vec3 dv = p - lp;
    col += c * lamp * (0.05 + 1.5 / (1.0 + 1.1 * dot(dv, dv)));
    if (sk && !dine) col += c * lamp * 0.35;   // shops are evenly lit
    if (face > 2.5 && face < 3.5 && !dine) {   // the fittings themselves
      vec2 q = vec2(p.x - lp.x, p.z - lp.z);
      float fit = kind > 1.5 ? step(abs(fract(p.z / 2.2) - 0.5), 0.09) * step(abs(p.x), hw * 0.7)
                : kind < 0.5 ? step(abs(q.x), 0.3) * step(abs(q.y), 0.6) : step(length(q), 0.2) * step(1.5, lp.y);
      col += lamp * fit * 2.5;
    }
  }
  // after dark the picture is exposed for the street: a bright room eases off toward white instead of burning out
  col /= 1.0 + 0.35 * uNight * max(col.r, max(col.g, col.b));
  return col + glow * (0.25 + 0.75 * lit) * mix(0.35, 1.0, uNight);
}
`;
