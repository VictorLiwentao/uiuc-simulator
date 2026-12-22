// Soft edges for patterns drawn inside a flat surface (painted windows, shop fronts), where multisampling cannot smooth
// anything: each function gives the share of a pixel that a shape covers, for a box as wide as the pixel, so an edge is
// one pixel soft and a bar thinner than a pixel fades to its average instead of breaking into dashes.
export const GLSL_EDGES = /* glsl */`
// How much of a pixel w wide, centred on x, lies past an edge at 0 / between a and b / under bars reaching h to either
// side of every multiple of p / in a..b of the cells of a row (n cells, each p long, from 0 on; two kinds at once).
float past(float x, float w) { return clamp(x / w + 0.5, 0.0, 1.0); }
float span(float x, float w, float a, float b) { return max(min(x + 0.5 * w, b) - max(x - 0.5 * w, a), 0.0) / w; }
float bars(float x, float w, float p, float h) { vec2 e = (x + h + vec2(-0.5, 0.5) * w) / p, c = floor(e), f = c * 2.0 * h + min((e - c) * p, 2.0 * h); return (f.y - f.x) / w; }
vec2 comb(float x, float w, float p, float n, vec2 a, vec2 b) {
  float e0 = clamp(x - 0.5 * w, 0.0, n * p) / p, e1 = clamp(x + 0.5 * w, 0.0, n * p) / p, c0 = floor(e0), c1 = floor(e1);
  a = max(a, 0.0); vec2 d = max(min(b, p) - a, 0.0);
  return ((c1 - c0) * d + min(max((e1 - c1) * p - a, 0.0), d) - min(max((e0 - c0) * p - a, 0.0), d)) / w;
}
`;
