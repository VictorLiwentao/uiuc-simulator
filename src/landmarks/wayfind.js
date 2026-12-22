// The face of the campus wayfinding signs (streets-union-quad.js, streets-ikenberry.js, streets-south-campus.js,
// streets-stadium.js): a navy panel under an orange heading, up to four places with arrows, the university's name at the
// foot. Drawn into box b = {x, y, w, h} (256 x 512 px) of a module's sign atlas. Not a landmark itself.
const NAVY = '#13294b', ORANGE = '#e84a27', font = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;

// rows: [{ n: the place's name, a: which way it lies, clockwise from straight ahead of the reader }], in drawing order
export function wayfindFace(g, b, title, rows) {
  const wrap = (t, w) => { const out = []; let cur = ''; for (const s of t.split(' ')) { const c = cur ? cur + ' ' + s : s; if (cur && g.measureText(c).width > w) { out.push(cur); cur = s; } else cur = c; } out.push(cur); return out; };
  const mid = b.x + b.w / 2, put = (t, x, y, w, px, col, align, maxW) => { g.font = font(w, px); g.fillStyle = col; g.textAlign = align; g.fillText(t, x, y, maxW); };
  g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.textBaseline = 'middle';
  g.fillStyle = NAVY; g.fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle = ORANGE; g.fillRect(b.x, b.y, b.w, 78);
  g.font = font(800, 30); const head = wrap(title, 230);
  head.forEach((t, i) => put(t, mid, b.y + 41 + (i - (head.length - 1) / 2) * 30, 800, head.length > 1 ? 26 : 33, '#ffffff', 'center', 240));
  // the places: the largest type at which no word is wider than its line and all the rows end above the foot; what
  // room is left over is shared out between them (at a fixed size, three long names ran into the foot)
  const X = 62, W = b.w - X - 26, top = b.y + 88, room = b.y + b.h - 62 - top;
  let px = 25, lines, lh;
  for (; ; px--) {
    g.font = font(700, px); lines = rows.map(r => wrap(r.n, W)); lh = Math.round(px * 1.12);
    if (px <= 14 || (lines.every(l => l.every(t => g.measureText(t).width <= W)) && lines.reduce((s, l) => s + Math.max(36, l.length * lh) + 14, 0) <= room)) break;
  }
  const need = lines.map(l => Math.max(36, l.length * lh)), gap = Math.min(36, (room - need.reduce((s, h) => s + h, 0)) / rows.length);
  let y = top;
  rows.forEach((r, k) => {
    const h = need[k] + gap, c = y + h / 2, s = 16;
    if (k) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(b.x + 18, Math.round(y) - 1, b.w - 36, 2); }
    g.save(); g.translate(b.x + 33, c); g.rotate(Math.round(r.a / (Math.PI / 4)) * (Math.PI / 4)); g.fillStyle = ORANGE;
    g.beginPath(); [[0, -1], [0.78, -0.12], [0.28, -0.12], [0.28, 1], [-0.28, 1], [-0.28, -0.12], [-0.78, -0.12]].forEach(([u, v], i) => (i ? g.lineTo(u * s, v * s) : g.moveTo(u * s, v * s))); g.closePath(); g.fill(); g.restore();
    lines[k].forEach((t, i) => put(t, b.x + X, c + (i - (lines[k].length - 1) / 2) * lh, 700, px, '#ffffff', 'left', W));
    y += h;
  });
  g.fillStyle = ORANGE; g.fillRect(b.x + 18, b.y + b.h - 56, b.w - 36, 4);
  put('University of Illinois', mid, b.y + b.h - 35, 600, 15, '#c9d2e3', 'center'); put('Urbana-Champaign', mid, b.y + b.h - 17, 600, 15, '#c9d2e3', 'center');
  g.restore();
}
