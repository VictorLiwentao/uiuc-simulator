// Generated interiors for the campus buildings without a hand-built one (about a hundred of them). Everything follows
// from the hall spec H that hall-doors.js works out from the map:
//   H = { type: 'classroom' | 'lab' | 'research' | 'library' | 'museum' | 'dining' | 'admin' | 'arts' | 'health' | 'gym'
//         | 'chapel', name, bi, floors, height, width, depth, area, seed, dept, rooms: [...], facts: [...] }
// The era (old collegiate: terrazzo, wood wainscot, pendants; or modern: concrete, glass, panels), the palette and the
// layout switches come from the seed, the name and the dept, so a building is the same on every visit and two
// buildings do not look alike. Local frame as in kit.js: door at the origin on the z = 0 wall, +z into the building.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HP = Math.PI / 2;
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; }

// ---------------------------------------------------------------------------------------------- game hooks
const audio = (game) => game.activities && game.activities.audio;
function blip(game, f, d = 0.2, type = 'sine', gain = 0.1) { try { const A = audio(game); if (A && A.blip) A.blip(f, d, type, gain); } catch { /* silent */ } }
function bell(game, f, gain = 0.2) { try { const A = audio(game); if (A && A.bell) A.bell(f, gain); } catch { /* silent */ } }
function sfx(game, k) { try { const A = audio(game); if (A && A[k]) A[k](); } catch { /* silent */ } }
function give(game, n, why) { try { if (game.fun && game.fun.award) game.fun.award(n, why); } catch { /* no points system */ } }
function first(I, key, game, n, why) { if (I.flags[key]) return false; I.setFlag(key, 1); give(game, n, why); return true; }
function pay(game, n) { const s = game.fun && game.fun.s; if (!s || (s.pts || 0) < n) return false; s.pts -= n; try { game.fun.save(); } catch { /* fine */ } return true; }
const say = (game, a, b, ms = 4200) => game.hud.toast(a, b, ms);
// the placed copy of a spot (index.js copies spots when it places the interior), to change its label while playing
function label(it, id, text) { const s = it && it.spotsW && it.spotsW.find(p => p.id === id); if (s) s.label = text; }

// ---------------------------------------------------------------------------------------------- drawing helpers
function wrapText(g, text, x, y, maxW, lh) {
  let line = '';
  for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
  if (line) g.fillText(line, x, y);
  return y + lh;
}
const sign = (ik, x, y, z, w, h, ry, draw, o = {}) => ik.text('', x, y, z, { w, h, ry, lines: [''], bg: o.bg ?? '#13294b', px: o.px || 256, glow: o.glow, draw });
// a canvas that is redrawn while you play (lecture slides, scoreboards, a whiteboard you write on)
function dyn(ik, x, y, z, w, h, ry, o = {}) {
  const cv = document.createElement('canvas'); cv.width = o.pw || 512; cv.height = o.ph || Math.max(32, Math.round((o.pw || 512) * h / w));
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = o.lit ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }) : new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(o.k ?? 1.15) });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); me.position.set(x, y, z); me.rotation.y = ry; me.name = 'text:dyn';
  ik.root.add(me); ik.textMeshes.push(me);
  return { cv, g, W: cv.width, H: cv.height, tex, me, up() { tex.needsUpdate = true; } };
}
// a mesh of its own (something that moves): not merged into the buckets
function part(ik, geo, color, o = {}) {
  const m = o.glow ? new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(o.glow === true ? 1.6 : o.glow), transparent: o.opacity != null, opacity: o.opacity ?? 1 })
    : new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
  const me = new THREE.Mesh(geo, m); me.position.set(o.x || 0, o.y || 0, o.z || 0); if (o.ry) me.rotation.y = o.ry;
  (o.parent || ik.root).add(me); return me;
}

// ---------------------------------------------------------------------------------------------- theme
function theme(H) {
  const r = rng(((H.seed | 0) + 1) * 7919 + hash(H.name) % 100003), pick = (a) => a[Math.floor(r() * a.length)];
  const n = H.name.toLowerCase();
  const pOld = /center|institute|complex|facility|pavilion|commons|plant|studio/.test(n) ? 0.2 : /hall|gymnasium|chapel|library|annex|house|armory/.test(n) ? 0.7 : 0.45;
  const old = r() < pOld, dh = hash(H.dept || H.name);
  const accents = old ? ['#13294b', '#7a1f2b', '#2f5d3a', '#6b4a1c', '#3d3566', '#1f4e5a'] : ['#ff5f05', '#1f6f78', '#5b3a7a', '#2b6cb0', '#b5562a', '#2e9e5b', '#c2185b', '#13294b'];
  return { r, pick, old, accent: accents[(dh + (H.seed | 0)) % accents.length],
    floor: old ? pick(['terrazzo', 'checker', 'marble', 'terrazzo2']) : pick(['concrete', 'terrazzo2', 'tile', 'terrazzo']),
    roomFloor: old ? 'oak' : 'carpet', roomFloorC: old ? pick(['#ffffff', '#ead9bf', '#dcc09a']) : pick(['#7d8590', '#5d6b7a', '#6f7a6a', '#8a7f8f']),
    wallC: old ? pick(['#ece3d0', '#e6dcc6', '#e3d9c8', '#efe6d6']) : pick(['#f1f2f2', '#e9ecee', '#f4f1ea', '#eef0ec']),
    wood: old ? pick(['#6b4a2f', '#7a5636', '#5a3d28', '#8a6a48']) : '#c9b79a', ceilC: old ? '#f6f0e4' : '#ffffff', gold: '#e6c98a' };
}
function discipline(H) {
  const s = ((H.dept || '') + ' ' + (H.name || '')).toLowerCase(), has = (...k) => k.some(w => s.includes(w));
  if (has('physic', 'astronom', 'optic', 'nuclear')) return 'physics';
  if (has('chem', 'material', 'noyes')) return 'chemistry';
  if (has('comput', 'data', 'informat', 'software', 'supercomput', 'digital')) return 'computing';
  if (has('bio', 'life', 'plant', 'animal', 'veterin', 'agri', 'crop', 'natural', 'entomol', 'genom', 'medic', 'food', 'psych', 'neuro', 'ecolog', 'nutrition')) return 'biology';
  if (has('engineer', 'mechan', 'civil', 'aero', 'electr', 'transport', 'hydro', 'robot', 'manufact', 'ceramic', 'metall', 'architec')) return 'engineering';
  return ['physics', 'chemistry', 'engineering', 'biology', 'computing'][(H.seed | 0) % 5];
}
function fieldOf(H) {
  const s = ((H.dept || '') + ' ' + (H.name || '')).toLowerCase(), has = (...k) => k.some(w => s.includes(w));
  if (has('math', 'statistic')) return 'math';
  if (has('physic', 'astronom', 'nuclear')) return 'physics';
  if (has('chem', 'material')) return 'chemistry';
  if (has('comput', 'data', 'informat', 'software')) return 'computing';
  if (has('bio', 'life', 'plant', 'animal', 'veterin', 'agri', 'crop', 'natural', 'entomol', 'genom', 'medic', 'food', 'psych', 'neuro')) return 'biology';
  if (has('engineer', 'mechan', 'civil', 'aero', 'electr', 'transport', 'architec')) return 'engineering';
  return H.type === 'classroom' ? 'general' : discipline(H);
}
// lecture content per field: slides, the lecturer's lines, an in-class question (answers, index of the right one),
// whiteboard lines, what is in the display cases, things students say
const FIELDS = {
  physics: { course: 'PHYS 211', slides: [['Newton\'s Second Law', 'F = ma, every single time', 'Draw the free-body diagram first', 'Friction opposes sliding'], ['Energy', 'Work = force x distance', 'Kinetic energy = ½ m v²', 'It is conserved. Promise.'], ['Today\'s demo', 'Bowling ball pendulum', 'Let go. Do NOT push.', 'Trust the physics']],
    lec: ['"Draw the free-body diagram. Always the free-body diagram."', '"The ball will come back to my nose and stop. Probably."', '"Clickers out, everyone."'],
    quiz: [['Which Illinois professor won the Nobel Prize in Physics twice?', ['Enrico Fermi', 'John Bardeen', 'Niels Bohr', 'Max Planck'], 1], ['The SI unit of force is the...', ['joule', 'watt', 'newton', 'pascal'], 2]],
    board: ['F = ma', 'KE = ½mv²', 'p = mv', 'ΣF = 0  (statics, phew)', 'v = v₀ + at', 'E = hf'], cases: ['An early transistor under glass. Small thing, big century.', 'A cloud chamber. Tiny trails of things you cannot see.'],
    chat: ['Is the pendulum demo today? I only came for the pendulum demo.', 'My free-body diagram has eleven arrows. That seems like too many.', 'I heard the final is curved. I heard that every year.'] },
  chemistry: { course: 'CHEM 102', slides: [['Moles', '6.022 x 10²³ of anything', 'Grams -> moles -> molecules', 'Units are your friends'], ['Acids and bases', 'pH = -log[H+]', 'Strong acids dissociate fully', 'Add acid to water, never the reverse'], ['Lab this week', 'Titration', 'Goggles ON', 'Pink means stop']],
    lec: ['"A mole is just a number. A very, very large number."', '"Add acid to water. Say it with me."', '"Clickers out. This one is free points."'],
    quiz: [['Which gas makes up most of the air you are breathing?', ['oxygen', 'carbon dioxide', 'nitrogen', 'argon'], 2], ['The chemical symbol for gold is...', ['Go', 'Gd', 'Ag', 'Au'], 3]],
    board: ['PV = nRT', 'pH = -log[H+]', '2 H₂ + O₂ -> 2 H₂O', 'n = m / M', 'ΔG = ΔH - TΔS', 'goggles!!'], cases: ['A row of antique glassware. One retort looks like a sleeping swan.', 'Mineral samples with handwritten labels older than the building.'],
    chat: ['My titration went pink, then VERY pink.', 'Do goggles count as a personality? Asking for me.', 'Significant figures have ruined my life.'] },
  biology: { course: 'IB 150', slides: [['The cell', 'Membrane, nucleus, organelles', 'Mitochondria make ATP', 'Yes, the powerhouse'], ['DNA', 'A pairs with T, G with C', 'Transcription, then translation', 'Codons come in threes'], ['Field notes', 'Squirrels of the Quad', 'Eastern gray and fox squirrels', 'Do not feed the TA']],
    lec: ['"Say it once and never again: the powerhouse of the cell."', '"A with T, G with C. Tattoo it somewhere."', '"Clickers out, please."'],
    quiz: [['Which organelle is the "powerhouse of the cell"?', ['ribosome', 'nucleus', 'Golgi body', 'mitochondrion'], 3], ['The Morrow Plots on campus are a famous experimental...', ['crop field', 'fish pond', 'wind tunnel', 'bee hive'], 0]],
    board: ['A-T   G-C', 'DNA -> RNA -> protein', 'ATP!', 'p² + 2pq + q² = 1', 'mitosis: PMAT', 'water the ferns'], cases: ['Pressed prairie plants from a century ago, still faintly green.', 'A drawer of pinned beetles, each with a label in tiny perfect handwriting.'],
    chat: ['I named my fruit flies. That was a mistake.', 'The corn in the Morrow Plots has seniority over all of us.', 'My plant died over break. It is now "data".'] },
  computing: { course: 'CS 124', slides: [['Loops', 'for, while, do-while', 'Off-by-one errors are tradition', 'Test the edges'], ['Big-O', 'Constants do not matter (much)', 'Binary search: O(log n)', 'Nested loops: be suspicious'], ['MP due Friday', 'Start early', 'No, earlier than that', 'Office hours are packed']],
    lec: ['"It works on my machine" is not a proof.', '"Start the MP early. I say this every week. Nobody does."', '"Clickers out. Yes, it counts."'],
    quiz: [['Binary search on n sorted items takes about...', ['O(n²)', 'O(n)', 'O(log n)', 'O(1), if you believe'], 2], ['Which pioneering web browser was built at Illinois in 1993?', ['Mosaic', 'Lynx', 'Opera', 'Gopher'], 0]],
    board: ['O(n log n)', 'while (!done) { coffee(); }', 'int mid = lo + (hi - lo) / 2;', 'git push --force  (NO)', '0-indexed!!', 'P = NP ?'], cases: ['A circuit board from an early campus computer, wires like spaghetti.', 'A stack of punch cards. One is labelled "DO NOT DROP".'],
    chat: ['My code compiles. I am afraid to run it.', 'The autograder and I are no longer on speaking terms.', 'It was a missing semicolon. It is always a missing semicolon.'] },
  engineering: { course: 'TAM 211', slides: [['Statics', 'Sum of forces = 0', 'Sum of moments = 0', 'That is the whole course'], ['Stress and strain', 'Stress = force / area', 'Strain = stretch / length', 'Steel forgives, concrete does not'], ['Design project', 'Balsa bridge', 'Test day is Friday', 'Bring safety glasses']],
    lec: ['"Sum of forces. Sum of moments. Go home."', '"If your bridge holds, you over-built it. If it breaks, you learned something."', '"Clickers out, engineers."'],
    quiz: [['Stress is force divided by...', ['length', 'area', 'mass', 'time'], 1], ['The first practical visible LED was invented by which Illinois alumnus and professor?', ['Nick Holonyak Jr.', 'Thomas Edison', 'Nikola Tesla', 'Alexander Bell'], 0]],
    board: ['ΣF = 0   ΣM = 0', 'σ = F / A', 'ε = ΔL / L', 'FS = 2 (trust issues)', 'V = IR', 'check units!'], cases: ['A cutaway engine with every part painted a different colour.', 'A concrete canoe paddle. The canoe is said to float. Mostly.'],
    chat: ['Our bridge held 40 pounds. Then it held zero pounds.', 'I can hear the difference between a 10 mm and a 12 mm wrench now.', 'Units. Always check the units.'] },
  math: { course: 'MATH 241', slides: [['Partial derivatives', 'Hold everything else still', '∂f/∂x, ∂f/∂y', 'The gradient points uphill'], ['Double integrals', 'Slice it, then slice it again', 'Order of integration matters', 'Draw the region'], ['Midterm 2', 'Thursday, 7 pm', 'One page of notes', 'Both sides. Small handwriting.']],
    lec: ['"The gradient points uphill. Like the walk to class in January."', '"Draw the region. Draw it. I will wait."', '"Clickers out."'],
    quiz: [['The derivative of x² is...', ['x', '2x', 'x³ / 3', '2'], 1], ['A triangle\'s interior angles (in a flat plane) add up to...', ['90°', '180°', '270°', '360°'], 1]],
    board: ['∇f = (∂f/∂x, ∂f/∂y)', '∫∫ f dA', 'e^(iπ) + 1 = 0', 'lim (1 + 1/n)^n = e', 'QED', 'proof: trivial (it was not)'], cases: ['Plaster models of curved surfaces, strangely beautiful.', 'A slide rule the length of a canoe.'],
    chat: ['The proof is left as an exercise. To me, apparently.', 'I understood it in lecture. Then I got home.', 'One page of notes, both sides, 4-point font.'] },
  general: { course: 'GEN 101', slides: [['Today', 'Reading response due', 'Thesis first, then evidence', 'Cite your sources'], ['Discussion', 'What is the author really arguing?', 'Who is left out?', 'Disagree politely'], ['Paper 2', '1500 words', 'Due Friday at 5', 'The Writers Workshop is free']],
    lec: ['"There are no wrong answers. There are, however, unsupported ones."', '"Did anyone do the reading? Anyone? ...One person. Thank you."', '"Clickers out, please."'],
    quiz: [['The University of Illinois was founded in...', ['1818', '1867', '1901', '1945'], 1], ['The school colors of Illinois are...', ['red and white', 'green and gold', 'orange and blue', 'purple and black'], 2], ['The welcoming bronze statue on campus is called the...', ['Alma Mater', 'Thinker', 'Founder', 'Prairie Mother'], 0]],
    board: ['Thesis -> evidence -> so what?', 'Reading for Thurs: ch. 4', 'Office hours: Tu 2-4', 'cite!!', 'Group 3 presents Monday', 'NO laptops (ok, some laptops)'], cases: ['Old yearbooks, open to a page of very serious hats.', 'A trophy from a debate won long before anyone here was born.'],
    chat: ['I did the reading. Well, I did A reading.', 'Is participation graded? Then I have a question.', 'My paper is 1,498 words and I am out of ideas.'] },
};
const DISC = {
  physics: { lab: 'Physics Teaching Lab' }, chemistry: { lab: 'Chemistry Teaching Lab' }, engineering: { lab: 'Fabrication Lab' },
  biology: { lab: 'Biology Teaching Lab' }, computing: { lab: 'Machine Room' },
};

// ---------------------------------------------------------------------------------------------- walls
// X(z, xa, xb, openings, o): a wall along x at z; Z(x, za, zb, ...): along z at x. Openings give their centre (x or z),
// w, y0 (0: a door) and y1, heights above the wall's own floor. o: { y0, y1, wains: sides to panel in wood on old
// buildings ('n' / 's' for X walls, 'e' (-x) / 'w' (+x) for Z walls) }
function mkWalls(ik, T) {
  const run = (ax, az, bx, bz, ops, o) => {
    const y0 = o.y0 || 0, y1 = o.y1, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    ik.wall(o.m || 'plaster', ax, az, bx, bz, y0, y1, { thick: 0.2, color: o.color || T.wallC, window: 'window',
      openings: ops.map(p => ({ at: p.at, w: p.w, y0: y0 + (p.y0 || 0), y1: y0 + (p.y1 ?? 2.3), glass: p.glass })) });
    if (o.wains && T.old) {
      const cuts = ops.filter(p => (p.y0 || 0) < 1.1).map(p => [p.at, p.at + p.w]).sort((a, b) => a[0] - b[0]);
      let a = 0; const runs = []; for (const [ca, cb] of cuts) { runs.push([a, ca]); a = cb; } runs.push([a, L]);
      for (const sd of o.wains) for (const [ra, rb] of runs) {
        if (rb - ra < 0.25) continue;
        const m = (ra + rb) / 2, cx = ax + ux * m + nx * sd * 0.115, cz = az + uz * m + nz * sd * 0.115, hl = (rb - ra) / 2, ry = Math.atan2(-uz, ux);
        ik.box('wood', cx - hl, y0 + 0.02, cz - 0.015, cx + hl, y0 + 1.1, cz + 0.015, { color: T.wood, ry });
        ik.box('wood', cx - hl, y0 + 1.1, cz - 0.03, cx + hl, y0 + 1.16, cz + 0.03, { color: '#3a2a1c', ry });
      }
    }
  };
  return {
    X: (z, xa, xb, ops = [], o = {}) => run(xa, z, xb, z, ops.map(p => ({ ...p, at: p.x - p.w / 2 - xa })), { ...o, wains: o.wains ? [...o.wains].map(c => c === 'n' ? 1 : -1) : null }),
    Z: (x, za, zb, ops = [], o = {}) => run(x, za, x, zb, ops.map(p => ({ ...p, at: p.z - p.w / 2 - za })), { ...o, wains: o.wains ? [...o.wains].map(c => c === 'e' ? 1 : -1) : null }),
  };
}
// a closed door on a wall face (offices, restrooms): on an X wall at (x, z), facing dz (+1: toward +z)
function fakeDoor(ik, T, x, z, dz, plate, y = 0) {
  const zf = z + dz * 0.125;
  ik.box('wood', x - 0.46, y + 0.02, zf - 0.02, x + 0.46, y + 2.1, zf + 0.02, { color: T.old ? T.wood : '#b9a58a' });
  ik.box('wood', x - 0.54, y, zf - 0.03, x - 0.46, y + 2.18, zf + 0.03, { color: '#3a2a1c' }); ik.box('wood', x + 0.46, y, zf - 0.03, x + 0.54, y + 2.18, zf + 0.03, { color: '#3a2a1c' });
  ik.box('wood', x - 0.54, y + 2.1, zf - 0.03, x + 0.54, y + 2.18, zf + 0.03, { color: '#3a2a1c' });
  ik.boxC('chrome', x + 0.36 * dz, y + 1.0, zf + dz * 0.04, 0.05, 0.05, 0.06, {});
  if (plate) ik.text(plate, x, y + 1.62, zf + dz * 0.025, { w: 0.62, h: 0.17, ry: dz > 0 ? 0 : Math.PI, bg: T.old ? '#2a1d12' : '#2b2d30', fg: T.old ? T.gold : '#ffffff' });
}
function lamps(ik, T, xa, za, xb, zb, y, nx, nz, o = {}) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = xa + (xb - xa) * (i + 0.5) / nx, z = za + (zb - za) * (j + 0.5) / nz;
    if (o.skip && o.skip(x, z)) continue;
    if (T.old && !o.panel) ik.pendant(x, y, z, { drop: o.drop ?? 0.7, r: 0.26, shade: '#e9dfc8', shadeMat: 'matte', bulb: '#ffe2b0', k: 3.4 });
    else ik.lightPanel(x, y, z, o.w || 1.2, o.d || 0.6, { k: 2.6 });
  }
}
// a light fixed seat (3 boxes instead of the kit chair's 7), for rooms with a hundred of them
function seat(ik, x, z, ry, y, color) {
  const C = Math.cos(ry), S = Math.sin(ry);
  ik.boxC('fabric', x, y + 0.4, z, 0.46, 0.07, 0.44, { ry, color }); ik.boxC('fabric', x - 0.21 * S, y + 0.47, z - 0.21 * C, 0.46, 0.45, 0.06, { ry, color }); ik.boxC('metal', x, y, z, 0.08, 0.4, 0.08, { ry, color: '#2b2d30' });
}
// a double-sided library stack: books as blocks (a fraction of the boxes of the kit's shelf)
function bookStack(ik, x, z, w, T, y = 0) {
  const fr = T.old ? T.wood : '#d8d4cc', h = 2.1, d = 0.56, PAL = ['#7a1f2b', '#13294b', '#2f5d3a', '#c9a35c', '#4a4f57', '#a8763f', '#e7dcc4', '#5b3a7a'];
  let s = Math.abs(Math.round(x * 131 + z * 71)) + 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ik.box('wood', x - w / 2, y, z - 0.02, x + w / 2, y + h, z + 0.02, { color: fr });
  for (const sd of [-1, 1]) ik.box('wood', x + sd * w / 2 - 0.02, y, z - d / 2, x + sd * w / 2 + 0.02, y + h, z + d / 2, { color: fr });
  for (let i = 0; i <= 5; i++) ik.box('wood', x - w / 2, y + 0.08 + i * 0.39, z - d / 2, x + w / 2, y + 0.11 + i * 0.39, z + d / 2, { color: fr, skip: 'b' });
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { let u = -w / 2 + 0.04; while (u < w / 2 - 0.1) { const bw = 0.07 + rnd() * 0.16, bh = 0.24 + rnd() * 0.1; if (u + bw > w / 2 - 0.03) break; if (rnd() > 0.06) ik.box('plastic', x + u, y + 0.11 + i * 0.39, z + sd * 0.03, x + u + bw, y + 0.11 + i * 0.39 + bh, z + sd * (d / 2 - 0.03), { color: PAL[Math.floor(rnd() * PAL.length)], skip: 'b' }); u += bw + 0.006; } }
  ik.solidBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + h);
}
// small things on a shelf or in a case, by discipline
function curio(ik, disc, x, y, z, k) {
  if (disc === 'physics') { ik.geo('chrome', new THREE.SphereGeometry(0.11, 14, 10), x, y + 0.2, z); ik.cyl('wood', x, y, z, 0.09, 0.11, 0.09, { color: '#3a2a1c' }); for (let i = 0; i < 3; i++) ik.geo('metal', new THREE.TorusGeometry(0.17, 0.006, 5, 24), x, y + 0.2, z, { rx: i * 1.05, ry: i * 0.9, color: '#c9a35c' }); }
  else if (disc === 'chemistry') { for (let i = 0; i < 3; i++) { const c = ['#3aa0d8', '#e0762a', '#5ec26a'][(i + k) % 3]; ik.cyl('glass', x + (i - 1) * 0.2, y, z, 0.03, 0.07, 0.2 + i * 0.04, { seg: 10 }); ik.cyl('plastic', x + (i - 1) * 0.2, y, z, 0.027, 0.063, 0.1, { color: c, seg: 10 }); } }
  else if (disc === 'engineering') { for (let i = 0; i < 3; i++) ik.geo('metal', new THREE.CylinderGeometry(0.1 - i * 0.02, 0.1 - i * 0.02, 0.04, 12), x + (i - 1) * 0.17, y + 0.12 + (i % 2) * 0.05, z, { rx: HP, color: ['#c9a35c', '#9aa0a6', '#b5562a'][i] }); }
  else if (disc === 'biology') { ik.geo('matte', new THREE.SphereGeometry(0.1, 12, 9), x - 0.14, y + 0.1, z, { scale: [1, 0.85, 1.25], color: '#e8dfc9' }); ik.cyl('glass', x + 0.16, y, z, 0.06, 0.06, 0.22, { seg: 12 }); ik.cyl('matte', x + 0.16, y, z, 0.05, 0.05, 0.15, { color: '#c9b46a', seg: 10 }); }
  else if (disc === 'computing') { ik.boxC('plastic', x, y, z, 0.34, 0.22, 0.2, { color: '#d8d2c0' }); ik.boxC('glow', x, y + 0.05, z + 0.101, 0.2, 0.13, 0.004, { color: new THREE.Color('#58e08a').multiplyScalar(0.9) }); }
  else { ik.cyl('metal', x - 0.12, y, z, 0.05, 0.07, 0.04, { color: '#c9a35c' }); ik.cyl('metal', x - 0.12, y + 0.04, z, 0.02, 0.02, 0.1, { color: '#c9a35c' }); ik.geo('metal', new THREE.SphereGeometry(0.07, 10, 8), x - 0.12, y + 0.2, z, { color: '#e0b84a' }); ik.boxC('leather', x + 0.14, y, z, 0.2, 0.05, 0.14, { color: '#7a1f2b' }); }
}

// ============================================================================================== the entry point
export function build(ik, ctx) {
  const h = ctx.hall || {};
  const H = { type: 'classroom', name: 'University Hall', floors: 2, width: 30, depth: 22, seed: 1, dept: '', ...h, rooms: h.rooms || [], facts: h.facts || [] };
  H.name = String(H.name || 'University Hall'); H.dept = String(H.dept || '');
  const T = theme(H);
  const C = { game: ctx.game, I: ctx.interiors, K: 'hl' + (H.bi ?? hash(H.name) % 99991) };
  ik.ambient = T.old ? { sky: '#fbeed8', ground: '#7d7266', k: 0.78, env: 0.55 } : { sky: '#f3f6fb', ground: '#7f7b74', k: 0.82, env: 0.6 };
  ik.keyK = 0.3;
  const fn = { classroom: academic, lab: academic, research: academic, library, museum, dining, admin, arts, health, gym, chapel }[H.type] || academic;
  fn(ik, H, T, C);
}

// ============================================================================================== classroom / lab / research
// Ground floor: a lobby (z 0..8) opening onto a cross corridor (z 8..11); a classroom on each side of the lobby; behind
// the corridor a tiered lecture hall (+x) and a teaching lab or study commons (-x). A stair up the lobby's side to a
// study loft and an upper corridor of offices.
function academic(ik, H, T, C) {
  const { r, pick, old, accent, wallC } = T, { K } = C;
  const W = clamp(H.width || 30, 28, 40), D = clamp(H.depth || 22, 21, 27), two = (H.floors || 1) > 1;
  const x0 = -W / 2, x1 = W / 2, hF = old ? 4.0 : 3.6, y1 = hF + 0.3, hU = 3.2, topY = two ? y1 + hU : hF;
  const lx0 = -6, lx1 = 6, zc0 = 8, zc1 = 11, sx0 = lx1 - 2.0, hL = two ? Math.min(5.6, topY - 0.1) : hF, gy = two ? y1 : hF;
  const disc = discipline(H), F = FIELDS[fieldOf(H)] || FIELDS.general, isLab = H.type !== 'classroom';
  const short = H.name.split(/[\s,]+/)[0], base = 100 + Math.floor(r() * 4) * 10, num = (k) => `${base + k}`;
  const lecName = H.rooms[0] || `${short} ${base + 41}`, labName = isLab ? DISC[disc].lab : 'Study Commons';
  const course = fieldOf(H) === 'general' && H.dept ? `${H.dept} 100` : F.course;
  const Wl = mkWalls(ik, T), dark = old ? '#2a1d12' : accent, lite = old ? T.gold : '#ffffff';
  ik.floorZone([[x0, -0.05], [x1, -0.05], [x1, D], [x0, D]], 0);

  // ---- floors
  const nf = { walk: false };
  ik.floor(T.floor, lx0, 0, lx1, zc0, 0, nf); ik.floor(T.floor, x0, zc0, x1, zc1, 0, nf);
  ik.floor(T.roomFloor, lx1, 0, x1, zc0, 0, { ...nf, color: T.roomFloorC }); ik.floor(T.roomFloor, x0, 0, lx0, zc0, 0, { ...nf, color: T.roomFloorC });
  ik.floor('carpet', 0, zc1, x1, D, 0, { ...nf, color: '#4a5260' });
  ik.floor(isLab ? (old ? 'checker' : 'tile') : T.roomFloor, x0, zc1, 0, D, 0, { ...nf, color: isLab ? (old ? '#d9d2c4' : '#b9bec4') : T.roomFloorC });

  // ---- outer walls (a ground band and, with a second storey, an upper band), then the partitions
  const cxA = (lx1 + x1) / 2, cxB = (x0 + lx0) / 2, wCl = Math.min(5, x1 - lx1 - 2.6), zL = (zc1 + D) / 2;
  Wl.X(-0.1, x0 - 0.2, x1 + 0.2, [{ x: 0, w: 1.8, y1: 2.4 }, { x: -3.5, w: 2.6, y0: 0.5, y1: hF - 0.7 }, { x: 3.5, w: 2.6, y0: 0.5, y1: hF - 0.7 },
    { x: cxA, w: wCl, y0: 0.9, y1: hF - 0.8 }, { x: cxB, w: wCl, y0: 0.9, y1: hF - 0.8 }], { y1: gy });
  Wl.Z(x1 + 0.1, -0.2, D + 0.2, [{ z: 9.5, w: 1.6, y0: 0.8, y1: 2.8 }], { y1: gy });
  Wl.Z(x0 - 0.1, -0.2, D + 0.2, [{ z: 9.5, w: 1.6, y0: 0.8, y1: 2.8 }, { z: zL + 0.6, w: Math.min(4, D - zc1 - 5), y0: 1.5, y1: hF - 0.6 }], { y1: gy });
  Wl.X(D + 0.1, x0 - 0.2, x1 + 0.2, [{ x: x0 / 2, w: Math.min(5, -x0 - 6), y0: 1.6, y1: hF - 0.6 }], { y1: topY });
  if (two) {
    Wl.X(-0.1, x0 - 0.2, x1 + 0.2, [{ x: -3.4, w: 3.4, y0: 0.8, y1: 2.5 }, { x: 1.4, w: 3.4, y0: 0.8, y1: 2.5 }], { y0: y1, y1: topY });
    Wl.Z(x1 + 0.1, -0.2, D + 0.2, [{ z: 9.5, w: 1.6, y0: 0.8, y1: 2.6 }], { y0: y1, y1: topY });
    Wl.Z(x0 - 0.1, -0.2, D + 0.2, [{ z: 9.5, w: 1.6, y0: 0.8, y1: 2.6 }], { y0: y1, y1: topY });
  }
  Wl.Z(lx0, 0, zc0, [], { y1: topY, wains: 'ew' });
  Wl.Z(lx1, 0, zc0, [], { y1: topY, wains: two ? 'w' : 'ew' });
  Wl.X(zc0, x0, lx0, [{ x: lx0 - 1.4, w: 1.1 }], { y1: topY, wains: 'ns' });
  Wl.X(zc0, lx1, x1, [{ x: lx1 + 1.4, w: 1.1 }], { y1: topY, wains: 'ns' });
  Wl.X(zc1, x0, x1, [{ x: lx0 - 1.6, w: 1.3 }, { x: x1 - 2.6, w: 1.5 }], { y1: topY, wains: 's' });
  Wl.Z(0, zc1, D, [], { y1: topY });

  // ---- ceilings, the upper floor slab and the stair
  const ceil = (xa, za, xb, zb, y, o) => ik.ceiling('ceiling', xa, za, xb, zb, y, { color: T.ceilC, ...o });
  ceil(lx1, 0, x1, zc0, hF); ceil(x0, 0, lx0, zc0, hF); ceil(x0, zc1, 0, D, hF); ceil(0, zc1, x1, D, hL);
  if (two) {
    const slab = (xa, za, xb, zb) => { ik.floor(old ? 'oak' : 'carpet', xa, za, xb, zb, y1, { thick: 0.3, skip: 'b', color: T.roomFloorC }); ceil(xa, za, xb, zb, y1 - 0.3, { stop: false }); };
    slab(lx0, 0, sx0, zc0); slab(x0, zc0, x1, zc1);
    ceil(lx0, 0, lx1, zc0, topY); ceil(x0, zc0, x1, zc1, topY);
    ik.stairs(sx0 + 0.1, 1.6, lx1 - 0.1, zc0, 0, y1, '+z', { mat: old ? 'terrazzo' : 'concrete', rail: 'left' });
    ik.solidBox(sx0 - 0.06, 2.2, sx0 + 0.1, zc0, 0, y1 + 1.05);
    ik.railing(sx0, 0.1, sx0, zc0 - 0.05, y1, { glass: !old });
    ik.text('STUDY LOFT  ↑', lx1 - 0.115, 2.5, 0.95, { w: 1.5, h: 0.26, ry: -HP, bg: dark, fg: lite });
  } else { ceil(lx0, 0, lx1, zc0, hF); ceil(x0, zc0, x1, zc1, hF); }
  ik.entrance({ w: 1.8, h: 2.4, frameColor: old ? '#3a2a1c' : '#2b2d30' });

  // ---- lights (the first three matter most: lobby, lecture hall, lab)
  const warm = old ? '#ffe2b8' : '#f6f8ff';
  ik.light(0, hF - 0.7, 4.5, { color: warm, k: 7, dist: 15 });
  ik.light(x1 / 2, hL - 0.8, zL, { color: warm, k: 8, dist: 20 });
  ik.light(x0 / 2, hF - 0.6, zL, { color: '#f6f8ff', k: 4.5, dist: 18 });
  ik.light(x1 * 0.62, hF - 0.6, 9.5, { color: warm, k: 5, dist: 13 }); ik.light(x0 * 0.62, hF - 0.6, 9.5, { color: warm, k: 5, dist: 13 });
  ik.light(cxA, hF - 0.6, 4, { color: warm, k: 5, dist: 12 }); ik.light(cxB, hF - 0.6, 4, { color: warm, k: 5, dist: 12 });
  if (two) ik.light(-1, y1 + 2.5, 5, { color: warm, k: 6, dist: 14 });
  lamps(ik, T, lx0, 0.5, two ? sx0 : lx1, zc0, hF, 2, 2);
  lamps(ik, T, x0, zc0, x1, zc1, hF, Math.round(W / 5), 1);
  lamps(ik, T, lx1, 0, x1, zc0, hF, 2, 2, { panel: true }); lamps(ik, T, x0, 0, lx0, zc0, hF, 2, 2, { panel: true });
  lamps(ik, T, x0, zc1, 0, D, hF, 2, 2, { panel: true, w: 1.8 }); lamps(ik, T, 0.5, zc1, x1 - 3, D, hL, 2, 2, { panel: true, w: 1.8 });

  // ================================================================== the lobby
  const nameW = Math.min(10.5, Math.max(4.2, H.name.length * 0.3));
  if (!old) ik.box('wood', lx0 + 0.1, 0, zc1 - 0.128, lx1 - 0.1, hF, zc1 - 0.1, { color: '#b99a6e' });   // a timber feature wall
  ik.text(H.name, 0, hF - 0.48, zc1 - 0.135, { w: nameW, h: 0.56, ry: Math.PI, bg: dark, fg: lite });
  if (H.dept) ik.text(H.dept.toUpperCase(), 0, hF - 0.98, zc1 - 0.135, { w: Math.min(3.8, 0.17 * H.dept.length + 1.4), h: 0.24, ry: Math.PI, bg: dark, fg: old ? '#ffffff' : '#13294b' });
  // a seal in the floor
  ik.cyl('marble', 0, 0, 4.0, 1.7, 1.7, 0.012, { color: accent, seg: 40 }); ik.cyl('marble', 0, 0.002, 4.0, 1.45, 1.45, 0.012, { color: '#efe7d6', seg: 40 }); ik.cyl('marble', 0, 0.004, 4.0, 0.55, 0.55, 0.012, { color: old ? '#c9a35c' : '#ff5f05', seg: 6 });
  // directory board
  const dirRows = [[lecName.replace(short + ' ', ''), 'Lecture Hall'], [num(3), 'Classroom'], [num(7), 'Seminar Room'], [num(12), labName],
    ...H.rooms.slice(1, 3).map(n => [String(n).replace(short + ' ', ''), 'Classroom']),
    ...(two ? [[`${base + 100}`, 'Study Loft'], [`${base + 104}`, `${H.dept || 'Department'} Office`], [`${base + 110}-${base + 138}`, 'Faculty Offices']] : []), ['', 'Restrooms  →']];
  sign(ik, -3.4, 1.85, zc1 - 0.137, 1.4, 1.6, Math.PI, (g, w, h) => {
    g.fillStyle = accent; g.fillRect(0, 0, w, h * 0.13); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${h * 0.06}px system-ui, sans-serif`; g.fillText('DIRECTORY', w / 2, h * 0.065);
    g.fillStyle = '#c9ced6'; g.font = `600 ${h * 0.038}px system-ui, sans-serif`; g.fillText(H.dept || H.name, w / 2, h * 0.17);
    dirRows.forEach(([n, t], i) => { const y = h * (0.25 + i * 0.082); g.textAlign = 'left'; g.fillStyle = '#ffd08a'; g.font = `800 ${h * 0.044}px system-ui, sans-serif`; g.fillText(n, w * 0.07, y); g.fillStyle = '#f1efe9'; g.font = `500 ${h * 0.04}px system-ui, sans-serif`; g.fillText(t.length > 22 ? t.slice(0, 21) + '…' : t, w * 0.36, y); });
  }, { bg: '#1b1e24', px: 512 });
  ik.spot('h-dir', -3.3, zc1 - 1.2, 'Check the directory', (game) => say(game, 'Directory', `${lecName}: far end of the hall on your left. ${labName}: down the hall on your right.${two ? ' Study loft and offices: up the stairs.' : ''}`, 5200), { r: 1.5 });
  // donor wall
  const DON = ['Class of 1957', 'Class of 1968', 'Class of 1984', 'Class of 2003', 'The Orange & Blue Fund', `Friends of ${H.dept || short}`, 'Prairie State Foundation', 'Anonymous', 'Anonymous (again)', 'The Corn Belt Society', `Alumni of Room ${num(3)}`, 'Illini Parents Circle', 'In memory of a great TA', 'The 8 a.m. Survivors', 'Boneyard Creek Trust', 'Green Street Regulars', 'Quad Day Volunteers', 'A grateful squirrel'];
  sign(ik, 3.4, 1.85, zc1 - 0.137, 2.2, 1.45, Math.PI, (g, w, h) => {
    g.fillStyle = T.gold; g.textAlign = 'center'; g.font = `700 ${h * 0.075}px Georgia, serif`; g.fillText('WITH GRATITUDE TO OUR DONORS', w / 2, h * 0.1);
    g.font = `600 ${h * 0.045}px Georgia, serif`;
    DON.forEach((n, i) => { const c = i % 3, rw = Math.floor(i / 3), px = w * (0.04 + c * 0.32), py = h * (0.2 + rw * 0.13); g.fillStyle = i % 2 ? '#c9a35c' : '#d9b872'; g.fillRect(px, py, w * 0.28, h * 0.1); g.fillStyle = '#3a2a12'; g.fillText(n, px + w * 0.14, py + h * 0.052, w * 0.26); });
  }, { bg: '#2a1d12', px: 384 });
  let donI = 0;
  ik.spot('h-donor', 3.3, zc1 - 1.2, 'Read the donor wall', (game, s, I) => {
    const n = DON[(donI++ * 5 + 17) % DON.length];
    if (n === 'A grateful squirrel' && first(I, K + 'sq', game, 5, 'A grateful squirrel')) return say(game, 'Donor wall', '"A grateful squirrel." Someone has taped five acorns under the plate. Finders keepers.');
    say(game, 'Donor wall', `"${n}." ${pick(['A small brass plate, polished by thumbs.', 'Gave generously. Asked only for a parking spot. Did not get one.', 'The plate is slightly crooked. It has been for decades.', 'Thank you, whoever you are.'])}`);
  }, { r: 1.5 });
  // bronze plaques with the building's facts
  const facts = H.facts.length ? H.facts.slice(0, 3) : [`${H.name}. University of Illinois Urbana-Champaign.${H.dept ? ' Home of ' + H.dept + '.' : ''}`];
  const plq = [[lx0 + 0.115, 1.55, HP], [0, zc1 - 0.137, Math.PI], [lx0 + 0.115, 7.0, HP]];
  facts.forEach((f, i) => {
    const [px, pz, ry] = plq[i];
    sign(ik, px, 1.65, pz, 1.05, 0.62, ry, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8a6a36'); gr.addColorStop(0.5, '#b08a4a'); gr.addColorStop(1, '#6b4f26'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4a3516'; g.lineWidth = h * 0.03; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
      g.fillStyle = '#2e2008'; g.textAlign = 'center'; g.font = `700 ${h * 0.1}px Georgia, serif`; wrapText(g, f, w / 2, h * 0.24, w * 0.84, h * 0.13);
    }, { bg: '#8a6a36', px: 256 });
    ik.spot('h-plq' + i, px + (ry === HP ? 0.9 : 0), pz - (ry === HP ? 0 : 1.1), 'Read the plaque', (game, s, I) => { say(game, 'Bronze plaque', f, 6500); first(I, K + 'p' + i, game, 3, 'Read the plaque'); }, { r: 1.3 });
  });
  // display cases along the right-hand wall
  [3.3, 5.3].forEach((z, k) => {
    ik.box('wood', lx0 + 0.12, 0, z - 0.8, lx0 + 0.72, 0.9, z + 0.8, { color: T.wood, collide: true });
    ik.box('glass', lx0 + 0.14, 0.9, z - 0.78, lx0 + 0.7, 1.9, z + 0.78); ik.box('wood', lx0 + 0.12, 1.9, z - 0.8, lx0 + 0.72, 1.96, z + 0.8, { color: T.wood });
    ik.box('glow', lx0 + 0.2, 1.88, z - 0.7, lx0 + 0.62, 1.895, z + 0.7, { color: new THREE.Color('#fff0d0').multiplyScalar(1.6) });
    ik.box('fabric', lx0 + 0.15, 0.9, z - 0.77, lx0 + 0.69, 0.92, z + 0.77, { color: accent });
    curio(ik, isLab || fieldOf(H) !== 'general' ? disc : 'none', lx0 + 0.42, 0.92, z - 0.35, k); curio(ik, k ? 'none' : (isLab ? disc : 'none'), lx0 + 0.42, 0.92, z + 0.35, k + 1);
    ik.spot('h-case' + k, lx0 + 1.3, z, 'Look in the display case', (game) => say(game, 'Display case', F.cases[k % F.cases.length], 5000), { r: 1.2 });
  });
  ik.sofa(0, zc1 - 0.62, 2.2, Math.PI, { mat: old ? 'leather' : 'fabric', color: old ? '#5a2a22' : accent });
  ik.npc(0.5, zc1 - 0.6, { ry: Math.PI, pose: 'read', name: 'Student', say: F.chat });
  ik.plant(-2.1, 0.55); ik.plant(2.1, 0.55);
  ik.npc(-2.6, 5.6, { ry: 1.2, name: 'Student', say: [F.chat[1], `Do you know where ${lecName} is? ...Oh. It is right there.`] }); ik.npc(-1.6, 6.0, { ry: -1.9 });

  // ================================================================== the corridor
  ik.npc(0, 9.6, { pose: 'walk', path: [[x0 + 3.4, 9.7], [x1 - 4.2, 9.7], [x1 - 4.2, 9.2], [x0 + 3.4, 9.2]], speed: 1.25 });
  // vending nook at the far right end
  ik.box('metal', x0 + 0.8, 0, zc0 + 0.1, x0 + 1.8, 1.9, zc0 + 0.85, { color: '#22252a', collide: true });
  sign(ik, x0 + 1.3, 1.0, zc0 + 0.86, 0.9, 1.7, 0, (g, w, h) => {
    g.fillStyle = '#ff5f05'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${h * 0.06}px system-ui`; g.fillText('SNACKS', w / 2, h * 0.065);
    const cs = ['#d9412b', '#f2b134', '#3b7dd8', '#2e9e5b', '#7a3fa0', '#e96f2c', '#f4f1ea'];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { g.fillStyle = cs[(i * 3 + j * 5) % cs.length]; g.fillRect(w * (0.08 + j * 0.2), h * (0.17 + i * 0.13), w * 0.15, h * 0.09); }
    g.fillStyle = '#0c0d0f'; g.fillRect(w * 0.15, h * 0.85, w * 0.7, h * 0.1);
  }, { bg: '#1a1c20', px: 384, glow: 1.2 });
  ik.fridge(x0 + 2.75, zc0 + 0.47, 0.8, 0);
  let stuck = false;
  ik.spot('h-vend', x0 + 1.5, zc0 + 1.6, 'Buy a snack (2 acorns)', (game, s, I) => {
    if (stuck) { stuck = false; sfx(game, 'thud'); give(game, 3, 'Vending machine justice'); return say(game, 'Vending machine', 'You give it a firm shove. TWO bags drop. The universe owes you nothing further.'); }
    if (!pay(game, 2)) return say(game, 'Vending machine', 'It wants 2 acorns. You have lint.');
    blip(game, 520, 0.08, 'square', 0.05);
    if (r() < 0.3) { stuck = true; return say(game, 'Vending machine', 'The bag is stuck on the spiral. Classic. Press E to negotiate.'); }
    say(game, 'Vending machine', `Clunk. ${pick(['Pretzels. The responsible choice.', 'Sour gummy worms for the lecture.', 'A granola bar from the Coolidge administration.', 'Hot chips. Your fingers are orange now, on brand.', 'Peanut butter crackers: six tiny sandwiches.'])}`);
    first(I, K + 'v', game, 4, 'Brain food');
  }, { r: 1.4 });
  ik.sofa(x0 + 0.56, 9.95, 1.5, HP, { color: accent }); ik.npc(x0 + 0.62, 9.95, { ry: HP, pose: 'read' });   // (no lines: the vending machine's prompt is right here)
  ik.sofa(x1 - 0.56, 9.7, 1.5, -HP, { color: accent }); ik.npc(x1 - 0.62, 9.7, { ry: -HP, pose: 'read', name: 'Student', say: [F.chat[2], `Waiting for ${course}. Got here early for the good seat.`, 'This bench has the only outlet on the floor. I live here now.'] });
  // restrooms and a drinking fountain on the lecture hall's wall
  fakeDoor(ik, T, lx1 + 1.2, zc1, -1, 'RESTROOM'); fakeDoor(ik, T, lx1 + 3.0, zc1, -1, 'RESTROOM');
  ik.box('steel', lx1 + 1.85, 0.72, zc1 - 0.5, lx1 + 2.35, 0.98, zc1 - 0.1, { color: '#c9ced3' }); ik.box('steel', lx1 + 2.0, 0, zc1 - 0.32, lx1 + 2.2, 0.72, zc1 - 0.1, { color: '#aeb3b8' });
  ik.spot('h-rest', lx1 + 1.2, zc1 - 0.9, 'Try the restroom door', (game) => say(game, 'Restroom', pick(['Occupied. It is always occupied.', 'Locked. A voice inside says "one minute!" It will not be one minute.', 'Closed for cleaning. The sign has been there since Tuesday.'])), { r: 0.9 });
  ik.spot('h-fount', lx1 + 2.1, zc1 - 0.9, 'Drink from the fountain', (game, s, I) => { blip(game, 300, 0.25, 'sine', 0.04); say(game, 'Drinking fountain', pick(['Cold, clean Mahomet Aquifer water. Champaign-Urbana\'s finest.', 'The arc is two centimetres high. You make it work.', 'Refreshing. A bottle-filler counter nearby reads 48,112.'])); first(I, K + 'f', game, 2, 'Hydrated'); }, { r: 0.8 });
  // bulletin board
  const FLY = ['TUTORING: will trade for pizza', `${course} study group, Thursdays, bring snacks`, 'LOST: one glove. Left. Sentimental.', 'Quad Day volunteers needed', 'Roommate wanted: must like quiet (I play drums)', 'FOUND: iClicker. Come describe it.', 'Free couch. You haul. It is heavy.', 'Squirrel Watching Club: new members welcome'];
  if (x1 - lx1 > 7.5) {
    sign(ik, lx1 + 4.4, 1.75, zc0 + 0.115, 2.2, 1.2, 0, (g, w, h) => {
      g.strokeStyle = '#6b4a2f'; g.lineWidth = h * 0.05; g.strokeRect(0, 0, w, h);
      const cs = ['#fff7c2', '#ffd9d0', '#d6ecff', '#e2f6d5', '#ffffff', '#ffe6b8'];
      FLY.forEach((t, i) => { const fx = w * (0.04 + (i % 4) * 0.24), fy = h * (0.08 + Math.floor(i / 4) * 0.46); g.save(); g.translate(fx + w * 0.1, fy + h * 0.19); g.rotate((i % 3 - 1) * 0.05); g.fillStyle = cs[i % cs.length]; g.fillRect(-w * 0.1, -h * 0.19, w * 0.2, h * 0.38); g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -h * 0.16, h * 0.018, 0, 7); g.fill(); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = `700 ${h * 0.045}px system-ui`; wrapText(g, t, 0, -h * 0.09, w * 0.18, h * 0.055); g.restore(); });
    }, { bg: '#b98a55', px: 384 });
    let fi = 0; ik.spot('h-board', lx1 + 4.4, zc0 + 1.1, 'Read the bulletin board', (game) => say(game, 'Bulletin board', FLY[fi++ % FLY.length]), { r: 1.3 });
  }
  if (lx0 - x0 > 7.2) { ik.poster(lx0 - 2.9, 1.8, zc0 + 0.115, 0.7, 1.0, 0, { title: course, sub: 'Enroll now', colors: [accent, '#f4ead8', '#ffffff'] }); ik.poster(lx0 - 3.9, 1.8, zc0 + 0.115, 0.7, 1.0, 0, { title: 'SEMINAR', sub: 'Fridays 4 pm, cookies', colors: ['#2b2d30', '#ff5f05', '#f4ead8'] }); }
  // door signs
  ik.text(lecName, x1 - 2.6, 2.62, zc1 - 0.11, { w: 1.7, h: 0.3, ry: Math.PI, bg: dark, fg: lite });
  ik.text(`${num(12)}  ${labName}`, lx0 - 1.6, 2.62, zc1 - 0.11, { w: 2.2, h: 0.28, ry: Math.PI, bg: dark, fg: lite });
  ik.text(`${num(3)}  Classroom`, lx1 + 1.4, 2.62, zc0 + 0.11, { w: 1.5, h: 0.26, bg: dark, fg: lite });
  ik.text(`${num(7)}  Seminar`, lx0 - 1.4, 2.62, zc0 + 0.11, { w: 1.5, h: 0.26, bg: dark, fg: lite });

  // ================================================================== classroom A (on the left of the lobby)
  {
    const wb = dyn(ik, lx1 + 0.135, 1.8, 4.0, 3.8, 1.3, HP, { pw: 640, k: 1.0 });
    const ink = ['#1f4fbf', '#c62828', '#1b5e20', '#222222'];
    let nW = 0;
    const draw = () => { const g = wb.g; g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, wb.W, wb.H); g.strokeStyle = '#9aa0a6'; g.lineWidth = 8; g.strokeRect(4, 4, wb.W - 8, wb.H - 8); g.font = `600 ${wb.H * 0.11}px "Comic Sans MS", "Marker Felt", "Segoe Print", cursive`; g.textAlign = 'left';
      for (let i = 0; i < Math.min(nW, 12); i++) { g.fillStyle = ink[i % 4]; g.fillText(i < 6 ? F.board[i] : ['YOU WERE HERE', 'I-L-L!', 'go Illini', '(do not erase)', '♥ ' + short, 'Q.E.D.'][i - 6], wb.W * (0.05 + (i % 2) * 0.48), wb.H * (0.17 + Math.floor(i / 2) * 0.15)); } wb.up(); };
    nW = 2; draw();
    ik.box('steel', lx1 + 0.1, 1.06, 2.1, lx1 + 0.2, 1.09, 5.9, { color: '#aeb3b8' });
    ik.spot('h-wb', lx1 + 1.1, 4.0, 'Write on the whiteboard', (game, s, I) => {
      if (nW >= 12) { nW = 0; draw(); return say(game, 'Whiteboard', 'You erase everything, including the part that said DO NOT ERASE.'); }
      nW++; draw(); blip(game, 900 + nW * 30, 0.05, 'triangle', 0.03);
      if (nW === 12) { say(game, 'Whiteboard', 'The board is full. It is, objectively, a masterpiece.'); first(I, K + 'w', game, 8, 'Filled the whiteboard'); }
    }, { r: 1.3 });
    const xs = []; for (let x = lx1 + 3.0; x < x1 - 0.7; x += 1.25) xs.push(x);
    let n = 0;
    for (const x of xs) for (const z of [1.3, 2.4, 3.5, 4.6, 5.7, 6.8]) {
      if (z > 6.5 && x < lx1 + 3.6) continue;
      ik.chair(x, z, -HP, { color: accent }); ik.boxC('wood', x - 0.34, 0.68, z + 0.16, 0.34, 0.025, 0.3, { color: '#d8c2a0' });
      if (r() < 0.3 && n < 5) { n++; ik.npc(x, z, { ry: -HP, pose: r() < 0.5 ? 'sit' : 'type' }); }
    }
    ik.table(lx1 + 1.5, 1.5, 0.7, 1.4, { top: 'wood', topColor: T.wood });
    ik.npc(lx1 + 1.5, 2.9, { ry: HP - 0.3, name: 'TA', say: ['Discussion section starts in five. Did you bring the worksheet?', `Office hours are in the loft upstairs. Bring questions, not just "I am lost".`, F.lec[0]] });
  }
  // ================================================================== classroom B: the seminar room (on the right)
  {
    const tw = Math.min(5.5, lx0 - x0 - 3.4);
    ik.table(cxB, 4.0, tw, 1.5, { top: 'wood', topColor: old ? T.wood : '#d8c2a0' });
    const nS = Math.max(2, Math.floor(tw / 0.95));
    for (let i = 0; i < nS; i++) { const x = cxB - tw / 2 + (i + 0.5) * tw / nS; ik.chair(x, 2.9, 0, { color: '#2b2d30' }); ik.chair(x, 5.1, Math.PI, { color: '#2b2d30' }); if (i % 2 === 0) ik.npc(x, i % 4 ? 2.9 : 5.1, { ry: i % 4 ? 0 : Math.PI, pose: i % 4 ? 'read' : 'sit' }); }
    ik.whiteboard(lx0 - 0.135, 1.85, 4.0, 3.2, 1.25, -HP, { lines: F.board.slice(0, 4) });
    ik.shelf(x0 + 0.33, 4.0, 2.6, HP, { kind: 'books', frame: T.wood });
    ik.boxC('wood', lx0 - 0.7, 0, 1.0, 0.7, 0.45, 0.5, { color: '#b48a5a', collide: true }); ik.text('LOST & FOUND', lx0 - 0.7, 0.25, 1.26, { w: 0.6, h: 0.14, ry: 0, bg: '#f4ead8', fg: '#222' });
    const LOST = ['One left glove. There is never a right glove.', 'An iClicker with "PLEASE RETURN" in marker and no name.', 'A water bottle covered in stickers from clubs that no longer exist.', 'A single wireless earbud, still playing faintly.', 'A calculus notebook. Page one is very neat. Page two is blank.', 'A scarf in orange and blue. Somebody is cold right now.'];
    let li = 0;
    ik.spot('h-lost', lx0 - 0.9, 1.5, 'Dig through the lost and found', (game, s, I) => {
      if (li === 3 && first(I, K + 'l', game, 6, 'Lost and found')) { li++; return say(game, 'Lost and found', 'Under everything: six acorns in a sandwich bag. Nobody is coming back for these.'); }
      say(game, 'Lost and found', LOST[li++ % LOST.length]);
    }, { r: 1.2 });
  }

  // ================================================================== the lecture hall
  lectureHall(ik, H, T, C, { xa: 0.1, xb: x1, za: zc1 + 0.1, zb: D, hL, two, F, lecName, course });

  // ================================================================== the lab, or a study commons
  const R = { xa: x0, xb: -0.1, za: zc1 + 0.1, zb: D, h: hF, doorX: lx0 - 1.6, wx: lx0 - 1.6 + 2.9, F, labName };
  if (isLab) ({ physics: labPhysics, chemistry: labChem, engineering: labEng, biology: labBio, computing: labComp }[disc])(ik, H, T, C, R);
  else commons(ik, H, T, C, R);

  // ================================================================== upstairs: the study loft and the office corridor
  if (two) {
    const y = y1;
    let k = 0;
    for (let x = x0 + 2; x < x1 - 1.5; x += 3.1) { if (Math.abs(x - 0) > 0.1) fakeDoor(ik, T, x, zc1, -1, `${base + 110 + 2 * k++}`, y); }
    for (let x = x0 + 2.6; x < lx0 - 1; x += 3.1) fakeDoor(ik, T, x, zc0, 1, `${base + 111 + 2 * k++}`, y);
    for (let x = lx1 + 1.6; x < x1 - 1; x += 3.1) fakeDoor(ik, T, x, zc0, 1, x < lx1 + 2 ? 'OFFICE HOURS' : `${base + 111 + 2 * k++}`, y);
    ik.text(`${H.dept || short} Office`.toUpperCase(), 0, y + 2.55, zc1 - 0.11, { w: 3.4, h: 0.3, ry: Math.PI, bg: dark, fg: lite });
    const KN = ['"Come in! ...Actually, can you email me instead?"', '"Office hours were yesterday." (They are right now. The sign says so.)', 'Silence. Then, faintly, a microwave beeps.', '"Is this about the regrade? It is always about the regrade."', 'The door opens a crack. A hand passes out a syllabus. The door closes.'];
    let kn = 0;
    ik.spot('h-knock', lx1 + 1.6, zc0 + 0.9, 'Knock on the office door', (game, s, I) => { sfx(game, 'thud'); say(game, 'Office hours', KN[kn++ % KN.length]); if (kn === KN.length) first(I, K + 'k', game, 6, 'Persistent'); }, { r: 1.0, y });
    // the loft
    ik.sofa(-3.6, 1.2, 2.2, 0, { y, color: accent }); ik.sofa(-5.3, 3.6, 2.0, HP, { y, color: '#5b6470' });
    ik.roundTable(-3.4, 3.4, 0.5, { y, top: 'wood', topColor: '#d8c2a0' });
    ik.table(0.6, 3.0, 2.4, 1.0, { y, top: 'wood', topColor: '#d8c2a0' });
    for (const [cx, cz, cr] of [[0, 2.2, 0], [1.2, 2.2, 0], [0, 3.8, Math.PI], [1.2, 3.8, Math.PI]]) ik.chair(cx, cz, cr, { y, color: accent });
    ik.npc(-3.3, 1.25, { y, ry: 0, pose: 'read', name: 'Grad student', say: ['I have been "almost done" with this chapter since October.', `The loft is the best study spot in ${short}. Do not tell anyone.`, 'My advisor replied "ok". Just "ok". What does it MEAN?'] });
    ik.npc(0, 2.2, { y, ry: 0, pose: 'type' }); ik.npc(1.2, 3.8, { y, ry: Math.PI, pose: 'type', name: 'Student', say: [F.chat[0], F.chat[2]] });
    ik.plant(lx0 + 0.6, 0.6, { y }); ik.plant(sx0 - 0.6, 0.6, { y });
    ik.whiteboard(lx0 + 0.115, y + 1.7, 5.8, 2.6, 1.2, HP, { lines: [F.board[0], F.board[2], 'STUDY GROUP 7 pm', 'who took my marker'] });
    // the department mascot on a shelf
    ik.box('wood', lx0 + 0.11, y + 1.05, 1.4, lx0 + 0.45, y + 1.09, 2.4, { color: T.wood });
    ik.geo('fabric', new THREE.SphereGeometry(0.13, 12, 9), lx0 + 0.28, y + 1.22, 1.9, { color: '#9a6a3a', scale: [1, 1.1, 1] }); ik.geo('fabric', new THREE.SphereGeometry(0.09, 10, 8), lx0 + 0.3, y + 1.42, 1.9, { color: '#9a6a3a' });
    ik.geo('fabric', new THREE.SphereGeometry(0.1, 10, 8), lx0 + 0.2, y + 1.3, 1.72, { color: '#b5804a', scale: [0.6, 1.5, 0.8] });
    ik.boxC('fabric', lx0 + 0.3, y + 1.31, 1.9, 0.2, 0.05, 0.2, { color: '#ff5f05' });
    ik.spot('h-mascot', lx0 + 1.0, 1.9, 'Pet the department squirrel', (game, s, I) => {
      if (first(I, K + 'm', game, 10, `${short} mascot`)) return say(game, `${short} mascot`, 'A plush squirrel in a tiny orange scarf. You pat its head. It approves of your academic journey.', 5200);
      say(game, `${short} mascot`, pick(['Still soft. Still judging nobody.', 'Someone has given it a tiny graduation cap since you were last here. No, wait, that is a bottle cap.', 'It has seen every all-nighter in this loft.']));
    }, { r: 1.2, y });
  }
}

// ---------------------------------------------------------------------------------------------- the lecture hall
// Screen and lecturer at the +x end; tiers of fixed seats climb toward -x; a stepped aisle along the corridor wall.
function lectureHall(ik, H, T, C, o) {
  const { r, accent } = T, { K } = C, { xa, xb, za, zb, hL, F, lecName, course } = o;
  const zm = (za + zb) / 2, xT = xb - 5.0, nT = clamp(Math.floor((xT - xa) / 1.1), 3, o.two ? 9 : 5), td = clamp((xT - xa) / nT, 1.1, 1.45), rise = 0.22;
  const seats = [];
  for (let i = 0; i < nT; i++) {
    const fx = xT - i * td, bx = i === nT - 1 ? xa : fx - td, h = (i + 1) * rise;
    ik.box('carpet', bx, 0, za, fx, h, zb, { color: i % 2 ? '#444c5a' : '#4a5260', skip: 'b' }); ik.floorZone([[bx, za], [fx, za], [fx, zb], [bx, zb]], h);
    ik.box('glow', fx - 0.03, h - 0.03, za + 0.1, fx + 0.005, h - 0.01, za + 1.5, { color: new THREE.Color('#ffb060').multiplyScalar(1.3) });   // aisle step light
    ik.box('wood', fx - 0.36, h + 0.68, za + 1.9, fx - 0.08, h + 0.72, zb - 0.3, { color: T.old ? T.wood : '#d8c2a0' }); ik.box('wood', fx - 0.12, h, za + 1.9, fx - 0.08, h + 0.68, zb - 0.3, { color: T.old ? T.wood : '#b9a58a' });
    ik.solidBox(fx - 0.98, za + 1.75, fx - 0.04, zb - 0.2, h, h + 0.9);
    for (let z = za + 2.25; z < zb - 0.55; z += 0.62) { seat(ik, fx - 0.7, z, HP, h, i % 2 ? accent : '#2b2f38'); seats.push([fx - 0.7, z, h, i]); }
  }
  // students (never more than 14), a few of them talkative
  const taken = new Set(); let nS = 0;
  for (let guard = 0; guard < 80 && nS < Math.min(14, seats.length * 0.4); guard++) {
    const k = Math.floor(r() * seats.length); if (taken.has(k)) continue; taken.add(k); const [sx, sz, sy] = seats[k];
    ik.npc(sx, sz, { y: sy, ry: HP, pose: r() < 0.45 ? 'read' : 'sit' }); nS++;
  }
  // the front: screen, lectern, lecturer, chalk tray
  const sw = Math.min(6.4, zb - za - 3), sh = sw / 2;
  ik.box('matte', xb - 0.06, 1.15 - 0.08, zm - sw / 2 - 0.08, xb - 0.02, 1.15 + sh + 0.08, zm + sw / 2 + 0.08, { color: '#1b1c1f' });
  const scr = dyn(ik, xb - 0.07, 1.15 + sh / 2, zm, sw, sh, -HP, { pw: 640, ph: 320, k: 0.92 });
  for (let x = xa + 1.2; x < xb - 2.2; x += 2.5) { ik.box('fabric', x, Math.min(hL - 2.4, 2.6), zb - 0.06, x + 1.7, hL - 0.5, zb, { color: T.old ? '#6b4a2f' : accent }); if (x < xb - 7) ik.box('fabric', x, Math.min(hL - 2.4, 2.6), za, x + 1.7, hL - 0.5, za + 0.06, { color: T.old ? '#6b4a2f' : accent }); }
  ik.text(`${lecName}`, xb - 0.03, 1.15 + sh + 0.45, zm, { w: 2.4, h: 0.32, ry: -HP, bg: T.old ? '#2a1d12' : accent, fg: '#ffffff' });
  ik.box('wood', xb - 2.3, 0, zm + sw / 2 - 0.2, xb - 1.7, 1.12, zm + sw / 2 + 0.4, { color: T.old ? T.wood : '#3a3f47', collide: true });
  ik.npc(xb - 1.9, zm + sw / 2 - 0.75, { ry: -HP - 0.5, name: 'Professor', say: F.lec });
  ik.table(xb - 1.6, zm - 1.2, 0.8, 2.2, { top: 'wood', topColor: '#2b2d30' }); curio(ik, discipline(H), xb - 1.6, 0.75, zm - 1.2, 1);
  // slides and the in-class question
  const st = { phase: 'idle', t: 0, slide: 0, q: null, hi: 0, done: 0 };
  const drawSlide = (i) => { const g = scr.g, w = scr.W, h = scr.H, S = F.slides[i % F.slides.length]; g.fillStyle = '#e9e9e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, 58); g.fillStyle = '#ff5f05'; g.fillRect(0, 58, w, 6);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = '700 30px system-ui, sans-serif'; g.fillText(`${course}: ${S[0]}`, 20, 30, w - 40); g.fillStyle = '#111'; g.font = '600 27px system-ui, sans-serif';
    S.slice(1).forEach((t, j) => g.fillText('•  ' + t, 36, 112 + j * 52, w - 60)); g.fillStyle = '#9aa0a6'; g.font = '500 16px system-ui'; g.textAlign = 'right'; g.fillText(`${(i % F.slides.length) + 1} / ${F.slides.length}`, w - 16, h - 16); scr.up(); };
  const drawQuiz = (res) => { const g = scr.g, w = scr.W, h = scr.H, [q, ans, ok] = st.q; g.fillStyle = '#0f1b33'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#ffb347'; g.font = '800 20px system-ui'; g.fillText('CLICKER QUESTION', w / 2, 22);
    g.fillStyle = '#ffffff'; g.font = '700 24px system-ui'; wrapText(g, q, w / 2, 58, w - 50, 28);
    ans.forEach((a, j) => { const bx = 30 + (j % 2) * (w / 2 - 15), by = 138 + Math.floor(j / 2) * 84, bw = w / 2 - 45, on = j === st.hi; g.fillStyle = res != null ? (j === ok ? '#2e9e5b' : j === res ? '#c62828' : '#22304f') : on ? '#ff5f05' : '#22304f'; g.fillRect(bx, by, bw, 68); g.fillStyle = '#ffffff'; g.font = '700 24px system-ui'; g.fillText(`${'ABCD'[j]}.  ${a}`, bx + bw / 2, by + 34, bw - 16); }); scr.up(); };
  drawSlide(0);
  const seatX = xT - 1 * td - 0.5, seatY = 2 * rise;
  ik.spot('h-lec', seatX, za + 0.9, 'Sit in on the lecture', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (st.phase === 'idle') { st.phase = 'talk'; st.t = 0; st.slide = 0; drawSlide(0); say(game, `${course} in ${lecName}`, `You slide into an aisle seat. ${F.lec[0]}`, 4200); label(it, 'h-lec', 'Keep listening…'); }
    else if (st.phase === 'quiz') {
      const [, ans, ok] = st.q, pickd = st.hi; st.phase = 'result'; st.t = 0; drawQuiz(pickd); label(it, 'h-lec', 'Sit in on the lecture');
      if (pickd === ok) { sfx(game, 'success'); const big = first(I, K + 'q', game, 12, `Aced the ${course} clicker question`); if (!big) give(game, 2, 'Clicker point'); say(game, 'Correct!', `${'ABCD'[ok]}: ${ans[ok]}. The professor nods. Participation points secured.`, 5000); }
      else { blip(game, 180, 0.3, 'sawtooth', 0.06); say(game, 'Not quite', `You clicked ${'ABCD'[pickd]}. It was ${'ABCD'[ok]}: ${ans[ok]}. Half the room got it wrong too. Sit in again for another go.`, 5200); }
    }
  }, { r: 1.5, y: seatY });
  ik.onUpdate((dt, t, game, it) => {
    if (st.phase === 'idle') { st.t += dt; if (st.t > 9) { st.t = 0; st.slide++; drawSlide(st.slide); } return; }
    st.t += dt;
    if (st.phase === 'talk') {
      const want = Math.min(2, Math.floor(st.t / 3.2));
      if (want !== st.slide) { st.slide = want; drawSlide(want); blip(game, 660, 0.05, 'sine', 0.03); if (want === 1) say(game, 'Professor', F.lec[1], 3200); }
      if (st.t > 9.6) { st.phase = 'quiz'; st.t = 0; st.q = F.quiz[st.done++ % F.quiz.length]; st.hi = 0; drawQuiz(); say(game, 'Clicker question', `${F.lec[2]} Press E when your answer is lit.`, 4200); label(it, 'h-lec', 'Click your answer'); }
    } else if (st.phase === 'quiz') {
      const hi = Math.floor(st.t / 0.85) % 4; if (hi !== st.hi) { st.hi = hi; drawQuiz(); blip(game, 440 + hi * 60, 0.04, 'triangle', 0.03); }
      if (st.t > 40) { st.phase = 'idle'; st.t = 0; drawSlide(0); label(it, 'h-lec', 'Sit in on the lecture'); }
    } else if (st.phase === 'result' && st.t > 5) { st.phase = 'idle'; st.t = 0; drawSlide(st.slide = 0); }
  });
}

// ---------------------------------------------------------------------------------------------- labs
// R = { xa, xb, za, zb, h, doorX, F, labName }: the room behind the corridor on the -x side; its door is on the za wall.
function benches(ik, R, n = 2, o = {}) {
  const out = [], w = clamp(R.xb - R.xa - 7.5, 4, 9); n = Math.max(n, R.zb - R.za > 11.6 ? 3 : 2);
  for (let i = 0; i < n; i++) {
    const z = R.za + 2.6 + i * 2.8, x = (R.xa + R.xb) / 2 - 0.6;
    ik.box('wood', x - w / 2 + 0.1, 0, z - 0.4, x + w / 2 - 0.1, 0.86, z + 0.4, { color: o.body || '#8a8f96', collide: true });
    ik.box('plastic', x - w / 2, 0.86, z - 0.5, x + w / 2, 0.92, z + 0.5, { color: o.top || '#1b1c1f' });
    for (let k = 0; k < Math.floor(w / 1.1); k++) { ik.stool(x - w / 2 + 0.6 + k * 1.1, z - 0.85, { h: 0.62 }); if (i < n - 1 || o.both) ik.stool(x - w / 2 + 0.6 + k * 1.1, z + 0.85, { h: 0.62 }); }
    out.push({ x, z, w });
  }
  return out;
}
function labShell(ik, T, R, title) {
  ik.text(title, R.xb - 0.02, R.h - 0.5, (R.za + R.zb) / 2, { w: 4.2, h: 0.36, ry: -HP, bg: T.accent, fg: '#ffffff' });
  // safety station by the door: eyewash, goggles cabinet
  ik.box('plastic', R.doorX - 1.7, 0.9, R.za + 0.02, R.doorX - 1.2, 1.25, R.za + 0.3, { color: '#f2c200' }); ik.text('EYE WASH', R.doorX - 1.45, 1.5, R.za + 0.03, { w: 0.5, h: 0.16, bg: '#1b7a3a', fg: '#fff' });
}

function labPhysics(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb } = R, cx = (xa + xb) / 2;
  labShell(ik, T, R, R.labName);
  const B = benches(ik, R, 2);
  // optics bench on the first bench: a laser, lenses, a turning mirror; the beam sweeps a target on the far wall
  const b0 = B[0], lx = b0.x - b0.w / 2 + 0.4, ly = 1.1;
  ik.box('steel', b0.x - b0.w / 2 + 0.2, 0.92, b0.z - 0.06, b0.x + b0.w / 2 - 0.2, 0.96, b0.z + 0.06, { color: '#6d7278' });
  ik.boxC('metal', lx, 0.96, b0.z, 0.34, 0.2, 0.12, { color: '#2b2d30' });
  for (let i = 1; i <= 3; i++) { const px = lx + i * (b0.w - 1.2) / 4; ik.cyl('steel', px, 0.96, b0.z, 0.012, 0.012, 0.1); ik.geo('glass', new THREE.CylinderGeometry(0.07, 0.07, 0.015, 16), px, ly, b0.z, { rz: HP }); }
  const mx = b0.x + b0.w / 2 - 0.4;
  const mirror = part(ik, new THREE.BoxGeometry(0.02, 0.16, 0.18), '#dfe6ea', { metal: 1, rough: 0.1, x: mx, y: ly, z: b0.z });
  const beam1 = part(ik, new THREE.BoxGeometry(mx - lx - 0.17, 0.012, 0.012), '#ff2a2a', { glow: 3, x: (mx + lx + 0.17) / 2, y: ly, z: b0.z });
  const L2 = zb - b0.z, beam2 = part(ik, new THREE.BoxGeometry(0.012, 0.012, 1), '#ff2a2a', { glow: 3, x: mx, y: ly, z: b0.z });
  const dot = part(ik, new THREE.SphereGeometry(0.035, 8, 6), '#ff5a5a', { glow: 4, x: mx, y: ly, z: zb - 0.03 });
  beam1.visible = beam2.visible = dot.visible = false;
  // target on the far wall
  const tx = mx - 1.2;
  sign(ik, tx, ly, zb - 0.02, 0.4, 0.4, Math.PI, (g, w, h) => { for (let i = 4; i > 0; i--) { g.fillStyle = i % 2 ? '#ff5f05' : '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.11 * i, 0, 7); g.fill(); } }, { bg: '#13294b', px: 128 });
  const las = { on: false, t: 0, hit: 0 };
  ik.spot('h-laser', lx + 0.3, b0.z - 1.0, 'Fire the laser', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (!las.on) { las.on = true; las.t = 0; beam1.visible = beam2.visible = dot.visible = true; blip(game, 1400, 0.08, 'square', 0.04); label(it, 'h-laser', 'Stop the mirror on the target'); return say(game, 'Optics bench', 'The beam runs down the rail and off a turning mirror. Press E when the red dot is on the bullseye.', 4600); }
    const off = Math.abs(dot.position.x - tx); las.on = false; label(it, 'h-laser', 'Fire the laser');
    if (off < 0.2) { las.hit++; sfx(game, 'success'); if (!first(I, K + 'ls', game, 12, 'Bullseye on the optics bench')) give(game, 2, 'Bullseye'); say(game, 'Bullseye!', `Dead centre. ${las.hit > 1 ? `That is ${las.hit} today. ` : ''}Somewhere, a TA sheds a single proud tear.`); }
    else say(game, 'Missed', `Off by ${(off * 100).toFixed(0)} cm. The beam is now warming a ceiling tile. Try again.`);
    setTimeout(() => { if (!las.on) beam1.visible = beam2.visible = dot.visible = false; }, 1500);
  }, { r: 1.3 });
  // Van de Graaff generator
  const vx = xa + 1.6, vz = zb - 1.8;
  ik.cyl('plastic', vx, 0, vz, 0.3, 0.34, 0.12, { color: '#2b2d30' }); ik.cyl('plastic', vx, 0.12, vz, 0.09, 0.09, 1.15, { color: '#d9e3ea' });
  ik.geo('chrome', new THREE.SphereGeometry(0.34, 24, 16), vx, 1.55, vz); ik.solidCircle(vx, vz, 0.4, 0, 1.9);
  const sparks = []; for (let i = 0; i < 5; i++) { const s = part(ik, new THREE.BoxGeometry(0.02, 0.02, 0.7), '#bfe0ff', { glow: 5, x: vx, y: 1.55, z: vz }); s.visible = false; sparks.push(s); }
  const vg = { t: 0 };
  ik.spot('h-vdg', vx + 0.9, vz, 'Touch the Van de Graaff generator', (game, s, I) => {
    vg.t = 1.6; for (let i = 0; i < 4; i++) setTimeout(() => blip(game, 1800 + i * 500, 0.04, 'sawtooth', 0.05), i * 90);
    if (first(I, K + 'vg', game, 10, 'Hair-raising')) return say(game, 'ZAP!', 'A fat blue spark jumps to your knuckle. Hundreds of thousands of volts, almost no current. Your hair is now a physics demo.', 5200);
    say(game, 'ZAP!', T.pick(['Your hair stands straight up. Again.', 'You knew it would do that. You touched it anyway. That is science.', 'The spark is the width of a pencil lead and feels like a rubber band snap.']));
  }, { r: 1.3 });
  // a row of pendulums along the window wall
  const pend = [];
  for (let i = 0; i < 6; i++) { const pz = za + 2.2 + i * 0.55, g = new THREE.Group(); g.position.set(xa + 0.9, 2.3, pz); ik.root.add(g); part(ik, new THREE.CylinderGeometry(0.004, 0.004, 1.0 - i * 0.07, 4), '#555555', { parent: g, y: -(1.0 - i * 0.07) / 2 }); part(ik, new THREE.SphereGeometry(0.06, 10, 8), i % 2 ? '#ff5f05' : '#13294b', { parent: g, y: -(1.0 - i * 0.07), metal: 0.6, rough: 0.3 }); pend.push(g); }
  ik.box('steel', xa + 0.86, 2.3, za + 2.0, xa + 0.94, 2.33, za + 5.2, { color: '#6d7278' }); ik.box('steel', xa + 0.86, 0, za + 2.0, xa + 0.94, 2.3, za + 2.06); ik.box('steel', xa + 0.86, 0, za + 5.14, xa + 0.94, 2.3, za + 5.2);
  ik.spot('h-pend', xa + 1.7, za + 3.6, 'Watch the pendulum wave', (game) => say(game, 'Pendulum wave', 'Six pendulums, six lengths. They drift out of step, make a wave, and every so often line up again. You stay longer than you meant to.', 5200), { r: 1.3 });
  ik.whiteboard(R.wx, 1.8, za + 0.02, 3, 1.2, 0, { lines: ['θ(t) = θ₀ cos(√(g/L) t)', 'n₁ sin θ₁ = n₂ sin θ₂', 'V = kQ / r', 'DO NOT look into the laser'] });
  ik.npc(b0.x + 0.6, b0.z + 0.85, { ry: Math.PI, pose: 'stand', name: 'Lab TA', say: ['Laser goggles are on the hook. The dot goes on the target, not on your lab partner.', 'Bardeen worked in this department. No pressure.', 'Error bars. I want to see error bars.'] });
  ik.npc(B[1].x - 1.1, B[1].z - 0.85, { ry: 0, pose: 'type' }); ik.npc(B[1].x + 0.6, B[1].z - 0.85, { ry: 0, pose: 'read' });
  ik.onUpdate((dt, t) => {
    pend.forEach((g, i) => { g.rotation.z = Math.sin(t * (2.2 + i * 0.16)) * 0.42; });
    if (las.on) { las.t += dt; const dx = tx + Math.sin(las.t * 1.3) * 1.2 - mx, a = Math.atan2(dx, L2); mirror.rotation.y = a / 2 + 0.785; dot.position.x = mx + dx; beam2.scale.z = Math.hypot(dx, L2); beam2.position.set(mx + dx / 2, ly, b0.z + L2 / 2); beam2.rotation.y = a; }
    if (vg.t > 0) { vg.t -= dt; sparks.forEach((s, i) => { s.visible = vg.t > 0 && Math.sin(t * 60 + i * 2.1) > 0; const a = t * 7 + i * 1.3, e = Math.sin(t * 5 + i) * 0.8; s.position.set(vx + Math.cos(a) * Math.cos(e) * 0.6, 1.55 + Math.sin(e) * 0.6, vz + Math.sin(a) * Math.cos(e) * 0.6); s.lookAt(ik.root.localToWorld(new THREE.Vector3(vx, 1.55, vz))); }); }
  });
}

function labChem(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb } = R, cx = (xa + xb) / 2;
  labShell(ik, T, R, R.labName);
  const B = benches(ik, R, 2, { both: true });
  // glassware on the benches
  for (const b of B) for (let i = 0; i < 5; i++) { const x = b.x - b.w / 2 + 0.5 + i * (b.w - 1) / 4, c = ['#3aa0d8', '#e0762a', '#5ec26a', '#c94f9a', '#e8d44a'][i]; ik.cyl('glass', x, 0.92, b.z, 0.035, 0.08, 0.2, { seg: 10 }); ik.cyl('plastic', x, 0.92, b.z, 0.03, 0.072, 0.09, { color: c, seg: 10 }); ik.cyl('steel', x + 0.25, 0.92, b.z + 0.1, 0.02, 0.03, 0.12, { color: '#6d7278' }); }
  // fume hoods along the far wall
  const hoods = [];
  for (let i = 0; i < 3; i++) {
    const hx = xa + 2.0 + i * 2.1; if (hx > xb - 1.6) break; hoods.push(hx);
    ik.box('metal', hx - 0.95, 0, zb - 0.9, hx + 0.95, 0.9, zb - 0.02, { color: '#e3e5e6', collide: true });
    ik.box('metal', hx - 0.95, 0.9, zb - 0.12, hx + 0.95, 2.5, zb - 0.02, { color: '#e3e5e6' }); ik.box('metal', hx - 0.95, 2.1, zb - 0.9, hx + 0.95, 2.5, zb - 0.12, { color: '#e3e5e6' });
    ik.box('metal', hx - 0.95, 0.9, zb - 0.9, hx - 0.9, 2.1, zb - 0.12, { color: '#cfd3d6' }); ik.box('metal', hx + 0.9, 0.9, zb - 0.9, hx + 0.95, 2.1, zb - 0.12, { color: '#cfd3d6' });
    ik.box('glass', hx - 0.9, 1.45, zb - 0.9, hx + 0.9, 2.1, zb - 0.88); ik.box('glow', hx - 0.8, 2.08, zb - 0.8, hx + 0.8, 2.095, zb - 0.3, { color: new THREE.Color('#f2fbff').multiplyScalar(1.5) });
  }
  // elephant toothpaste in hood 0
  const ex = hoods[0], ez = zb - 0.5;
  ik.cyl('glass', ex, 0.9, ez, 0.07, 0.11, 0.34, { seg: 14 });
  const foam = part(ik, new THREE.CylinderGeometry(0.1, 0.07, 1, 14), '#ffb347', { rough: 0.9, x: ex, y: 1.2, z: ez }); foam.scale.set(1, 0.001, 1); foam.visible = false;
  const blob = part(ik, new THREE.SphereGeometry(0.2, 12, 9), '#ffd08a', { rough: 0.9, x: ex, y: 1.2, z: ez }); blob.visible = false;
  const et = { t: -1 };
  ik.spot('h-foam', ex, zb - 1.7, 'Run the elephant toothpaste reaction', (game, s, I) => {
    if (et.t >= 0 && et.t < 6) return;
    et.t = 0; foam.visible = blob.visible = true; foam.material.color.set(T.pick(['#ffb347', '#7fd0ff', '#ff8fc0', '#9be28a'])); blob.material.color.copy(foam.material.color);
    sfx(game, 'whoosh');
    if (first(I, K + 'et', game, 10, 'Elephant toothpaste')) return say(game, 'FOOOM', 'Peroxide, soap, a pinch of catalyst: a warm column of foam erupts out of the flask and keeps going. 2 H₂O₂ → 2 H₂O + O₂.', 5600);
    say(game, 'FOOOM', T.pick(['Still the best demo in chemistry.', 'The foam reaches the sash. The TA pretends not to see.', 'It is warm! Exothermic. Do not eat it.']));
  }, { r: 1.3 });
  // flame tests in hood 1
  const fx = hoods[1] ?? ex + 1.2, fz = zb - 0.5;
  ik.cyl('steel', fx, 0.9, fz, 0.03, 0.05, 0.16, { color: '#6d7278' });
  const flame = part(ik, new THREE.ConeGeometry(0.05, 0.24, 10), '#5aa0ff', { glow: 2.4, x: fx, y: 1.18, z: fz });
  const SALT = [['Copper', '#3ee08a', 'blue-green'], ['Strontium', '#ff3a3a', 'crimson'], ['Sodium', '#ffd23a', 'bright yellow-orange'], ['Potassium', '#c79aff', 'pale lilac'], ['Lithium', '#ff4f7a', 'carmine red']];
  const seen = new Set(); let fi = 0, ft = 0;
  ik.spot('h-flame', fx, zb - 1.7, 'Do a flame test', (game, s, I) => {
    const [n, c, d] = SALT[fi++ % SALT.length]; flame.material.color.set(c).multiplyScalar(2.6); ft = 3; seen.add(n); blip(game, 240, 0.3, 'sawtooth', 0.03);
    if (seen.size === SALT.length && first(I, K + 'fl', game, 10, 'All five flame tests')) return say(game, 'Flame tests', `${n}: ${d}. That is all five metals. You could identify a firework by eye now.`, 5000);
    say(game, 'Flame test', `${n} salt on the loop, into the burner: ${d}. (${seen.size} of ${SALT.length} seen.)`);
  }, { r: 1.3 });
  // periodic table on the corridor wall
  sign(ik, R.wx, 1.9, za + 0.02, 3.2, 1.6, 0, (g, w, h) => {
    g.fillStyle = '#13294b'; g.textAlign = 'center'; g.font = `800 ${h * 0.07}px system-ui`; g.fillText('PERIODIC TABLE OF THE ELEMENTS', w / 2, h * 0.07);
    const cw = w / 19, ch = h * 0.1, col = (c, rw) => rw > 6 ? '#f2b8d0' : c === 0 ? '#ffb38a' : c === 1 ? '#ffd88a' : c === 17 ? '#b9d8ff' : c > 11 ? (rw < 5 && c > 12 ? '#c8ebb0' : '#d6d6d6') : '#ffe9a8';
    for (let rw = 0; rw < 7; rw++) for (let c = 0; c < 18; c++) { if (rw === 0 && c > 0 && c < 17) continue; if (rw < 3 && c > 1 && c < 12) continue; g.fillStyle = col(c, rw); g.fillRect(cw * (0.5 + c) + 1, h * 0.14 + rw * ch + 1, cw - 2, ch - 2); }
    for (let rw = 7; rw < 9; rw++) for (let c = 3; c < 17; c++) { g.fillStyle = col(c, rw); g.fillRect(cw * (0.5 + c) + 1, h * 0.17 + rw * ch + 1, cw - 2, ch - 2); }
    g.fillStyle = '#ff5f05'; g.fillRect(cw * 6.5 + 1, h * 0.17 + 7 * ch + 1, cw - 2, ch - 2); g.fillStyle = '#fff'; g.font = `800 ${ch * 0.5}px system-ui`; g.fillText('Il', cw * 7, h * 0.17 + 7.55 * ch);
  }, { bg: '#f7f7f4', px: 384 });
  ik.spot('h-ptable', R.wx, za + 1.1, 'Study the periodic table', (game) => say(game, 'Periodic table', 'Someone has coloured one square orange and written "Il: Illinium". It was a real claim made here in 1926 for element 61. It did not hold up. The sticker stays.', 6500), { r: 1.4 });
  ik.npc(B[0].x - 0.8, B[0].z - 0.85, { ry: 0, pose: 'stand', name: 'Lab TA', say: ['Goggles on. Hair tied back. No, coffee is not a reagent.', 'Add acid to water. Never the other way around.', 'If it turns pink, stop. If it turns green, come get me. If it glows, run.'] });
  ik.npc(B[1].x + 0.7, B[1].z + 0.85, { ry: Math.PI, pose: 'stand' }); ik.npc(B[1].x - 1.4, B[1].z - 0.85, { ry: 0, pose: 'read' });
  ik.onUpdate((dt, t) => {
    flame.scale.set(1 + Math.sin(t * 23) * 0.08, 1 + Math.sin(t * 17) * 0.15, 1 + Math.cos(t * 19) * 0.08);
    if (ft > 0) { ft -= dt; if (ft <= 0) flame.material.color.set('#5aa0ff').multiplyScalar(2.4); }
    if (et.t >= 0) { et.t += dt; const k = et.t < 1.4 ? et.t / 1.4 : Math.max(0, 1 - (et.t - 4) / 2.5), hh = 0.95 * Math.min(1, k); foam.scale.set(1 + hh * 0.5, Math.max(0.001, hh), 1 + hh * 0.5); foam.position.y = 1.2 + hh / 2; blob.position.y = 1.2 + hh; blob.scale.setScalar(0.2 + Math.min(1, k) * 1.1 + Math.sin(t * 9) * 0.04); if (et.t > 6.5) { et.t = -1; foam.visible = blob.visible = false; } }
  });
}

function labEng(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb } = R, cx = (xa + xb) / 2, short = H.name.split(/[\s,]+/)[0];
  labShell(ik, T, R, R.labName);
  ik.box('paint', xa + 0.3, 0.004, za + 1.6, xb - 0.3, 0.008, za + 1.72, { color: '#f2c200' }); ik.box('paint', xa + 0.3, 0.004, zb - 2.6, xb - 0.3, 0.008, zb - 2.48, { color: '#f2c200' });
  // 3D printers on a bench by the corridor wall
  const px = cx + 1.5, pz = (za + zb) / 2 - 0.6;
  ik.box('wood', px - 1.6, 0, pz - 0.4, px + 1.6, 0.86, pz + 0.4, { color: '#8a8f96', collide: true }); ik.box('plastic', px - 1.7, 0.86, pz - 0.45, px + 1.7, 0.92, pz + 0.45, { color: '#1b1c1f' });
  const heads = [];
  for (let i = 0; i < 2; i++) {
    const x = px - 0.8 + i * 1.6;
    for (const [dx, dz] of [[-0.3, -0.28], [0.3, -0.28], [0.3, 0.28], [-0.3, 0.28]]) ik.boxC('metal', x + dx, 0.92, pz + dz, 0.03, 0.62, 0.03, { color: '#2b2d30' });
    ik.boxC('metal', x, 1.52, pz, 0.66, 0.04, 0.62, { color: '#2b2d30' }); ik.boxC('glow', x, 0.925, pz, 0.5, 0.008, 0.46, { color: new THREE.Color('#3a6fd8').multiplyScalar(0.7) });
    heads.push(part(ik, new THREE.BoxGeometry(0.08, 0.07, 0.08), '#ff5f05', { x, y: 1.0, z: pz }));
  }
  const prn = part(ik, new THREE.BoxGeometry(0.16, 0.2, 0.06), '#ff5f05', { x: px - 0.8, y: 0.94, z: pz }); prn.scale.y = 0.001; prn.visible = false;
  const pt = { t: -1 };
  ik.spot('h-print', px - 0.8, pz - 1.1, 'Start a 3D print', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (pt.t >= 0 && pt.t < 6) return say(game, '3D printer', `Printing… ${Math.round(pt.t / 6 * 100)}%. Watching it does not make it faster. Everyone watches anyway.`, 2200);
    if (pt.t >= 6) { pt.t = -1; prn.visible = false; label(it, 'h-print', 'Start a 3D print'); if (!first(I, K + 'pr', game, 10, 'Printed a tiny block I')) give(game, 1, 'Another print'); return say(game, '3D printer', 'You pop a tiny orange block I off the bed. It is still warm. It goes in your pocket forever.'); }
    pt.t = 0; prn.visible = true; prn.scale.y = 0.001; say(game, '3D printer', 'The bed heats, the head homes with a happy little tune, and the first layer goes down.', 3600); [523, 659, 784].forEach((f, i) => setTimeout(() => blip(game, f, 0.1, 'square', 0.04), i * 120));
  }, { r: 1.3 });
  // robot arm on a pedestal
  const rx = xa + 2.4, rz = zb - 2.2;
  ik.cyl('metal', rx, 0, rz, 0.45, 0.5, 0.5, { color: '#f2c200', collide: true });
  const base = new THREE.Group(); base.position.set(rx, 0.5, rz); ik.root.add(base);
  part(ik, new THREE.CylinderGeometry(0.2, 0.24, 0.3, 14), '#ff5f05', { parent: base, y: 0.15, metal: 0.4 });
  const a1 = new THREE.Group(); a1.position.y = 0.3; base.add(a1); part(ik, new THREE.BoxGeometry(0.16, 0.9, 0.16), '#ff5f05', { parent: a1, y: 0.45, metal: 0.4 });
  const a2 = new THREE.Group(); a2.position.y = 0.9; a1.add(a2); part(ik, new THREE.BoxGeometry(0.12, 0.75, 0.12), '#e9ecee', { parent: a2, y: 0.37, metal: 0.4 }); part(ik, new THREE.SphereGeometry(0.11, 10, 8), '#2b2d30', { parent: a2 });
  const hand = new THREE.Group(); hand.position.y = 0.75; a2.add(hand); part(ik, new THREE.BoxGeometry(0.2, 0.05, 0.05), '#2b2d30', { parent: hand }); part(ik, new THREE.BoxGeometry(0.03, 0.14, 0.05), '#2b2d30', { parent: hand, x: -0.09, y: 0.07 }); part(ik, new THREE.BoxGeometry(0.03, 0.14, 0.05), '#2b2d30', { parent: hand, x: 0.09, y: 0.07 });
  const arm = { t: -1, mode: 0 };
  ik.spot('h-arm', rx + 1.3, rz, 'Run the robot arm', (game, s, I) => {
    if (arm.t >= 0) return; arm.t = 0; arm.mode = (arm.mode + 1) % 3; blip(game, 220, 0.5, 'sawtooth', 0.03);
    const first1 = first(I, K + 'ar', game, 8, 'Robot arm operator');
    say(game, 'Robot arm', ['The arm swings round, bows, and offers you a high five. You accept. It is a firm, 6-axis high five.', 'It does the wave. One arm, whole wave. Efficient.', 'It draws an invisible block I in the air with great seriousness.'][arm.mode] + (first1 ? '' : ''), 4600);
  }, { r: 1.4 });
  // the testing machine: crush a concrete cylinder
  const mx = xb - 2.2, mz = zb - 1.6;
  ik.box('metal', mx - 0.8, 0, mz - 0.6, mx + 0.8, 0.4, mz + 0.6, { color: '#2f5d3a', collide: true }); ik.box('metal', mx - 0.8, 2.6, mz - 0.6, mx + 0.8, 3.0, mz + 0.6, { color: '#2f5d3a' });
  for (const [dx, dz] of [[-0.65, -0.45], [0.65, -0.45], [0.65, 0.45], [-0.65, 0.45]]) ik.cyl('chrome', mx + dx, 0.4, mz + dz, 0.06, 0.06, 2.2);
  const ram = part(ik, new THREE.CylinderGeometry(0.25, 0.25, 1.2, 16), '#9aa0a6', { metal: 0.8, rough: 0.3, x: mx, y: 2.0, z: mz });
  const cylr = part(ik, new THREE.CylinderGeometry(0.15, 0.15, 0.6, 14), '#b9b6ae', { rough: 0.95, x: mx, y: 0.7, z: mz });
  const gauge = dyn(ik, mx, 2.8, mz - 0.61, 1.0, 0.3, Math.PI, { pw: 256, ph: 76 });
  const drawG = (v, msg) => { const g = gauge.g; g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 256, 76); g.fillStyle = '#58e08a'; g.font = '700 34px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(msg || `${v.toLocaleString()} lb`, 128, 40); gauge.up(); };
  drawG(0);
  const cr = { t: -1 };
  ik.spot('h-crush', mx, mz - 1.5, 'Crush a concrete cylinder', (game, s, I) => {
    if (cr.t >= 0) return; cr.t = 0; cr.max = 60000 + Math.floor(T.r() * 70000); cr.game = game;
    say(game, 'Testing machine', 'You load a fresh cylinder and open the valve. The ram comes down. The needle climbs…', 3400);
    first(I, K + 'cr', game, 10, 'Materials testing');
  }, { r: 1.4 });
  // a lathe and a drill press for dressing
  if (xb - xa > 15) for (const bx of [xa + 3.6, xa + 6.1]) for (const bz of [za + 2.7, za + 5.3]) { ik.table(bx, bz, 1.8, 0.8, { h: 0.9, top: 'wood', topColor: '#b48a5a', legColor: '#2b2d30' }); ik.boxC('metal', bx - 0.6, 0.9, bz, 0.16, 0.14, 0.22, { color: '#3d5a80' }); ik.boxC('metal', bx + 0.5, 0.9, bz + 0.1, 0.42, 0.2, 0.22, { color: '#c62828' }); ik.stool(bx, bz - 0.75, { h: 0.6 }); }
  ik.box('metal', xa + 0.5, 0, za + 2.4, xa + 1.3, 0.8, za + 5.0, { color: '#3d5a80', collide: true }); ik.box('metal', xa + 0.6, 0.8, za + 2.5, xa + 1.2, 1.25, za + 3.2, { color: '#3d5a80' }); ik.geo('chrome', new THREE.CylinderGeometry(0.06, 0.06, 1.5, 10), xa + 0.9, 1.05, za + 4.0, { rx: HP });
  ik.whiteboard(R.wx, 1.8, za + 0.02, 2.6, 1.2, 0, { lines: ['σ = F / A', 'SAFETY GLASSES', 'bridge test: FRI', 'who broke the 10 mm?'] });
  ik.npc(px + 0.9, pz - 0.95, { ry: 0, pose: 'stand', name: 'Shop supervisor', say: ['Safety glasses. Closed-toe shoes. Then we talk.', `Everything in ${short} gets built here first, and broken here second.`, 'The printer on the left is the good one. Do not tell the printer on the right.'] });
  ik.npc(rx + 1.6, rz - 1.4, { ry: 2.4, pose: 'stand' }); ik.npc(xa + 2.0, za + 3.6, { ry: -HP, pose: 'stand' });
  ik.onUpdate((dt, t) => {
    heads.forEach((h, i) => { const on = i === 0 ? pt.t >= 0 && pt.t < 6 : true; if (on) { h.position.x = px - 0.8 + i * 1.6 + Math.sin(t * (3 + i)) * 0.18; h.position.z = pz + Math.cos(t * (2.3 + i)) * 0.14; } });
    if (pt.t >= 0 && pt.t < 6) { pt.t += dt; const k = Math.min(1, pt.t / 6); prn.scale.y = Math.max(0.001, k); prn.position.y = 0.94 + 0.1 * k; heads[0].position.y = 0.98 + 0.2 * k; if (pt.t >= 6) { const I = C.I, it = I.inside && I.inside.it; label(it, 'h-print', 'Take your print'); C.game.hud.toast('3D printer', 'Ding! Your print is done.', 2400); } }
    if (arm.t >= 0) { arm.t += dt; const u = arm.t / 3.4, e = Math.sin(Math.min(1, u) * Math.PI); base.rotation.y = e * 1.9; a1.rotation.z = arm.mode === 1 ? Math.sin(arm.t * 5) * 0.5 * e : -0.6 * e; a2.rotation.z = arm.mode === 1 ? Math.sin(arm.t * 5 + 1) * 0.8 * e : 1.2 * e; hand.rotation.y = arm.t * 4; if (u >= 1) { arm.t = -1; } }
    else { base.rotation.y = Math.sin(t * 0.4) * 0.3; a1.rotation.z = Math.sin(t * 0.6) * 0.12 - 0.2; a2.rotation.z = 0.7 + Math.sin(t * 0.8) * 0.1; }
    if (cr.t >= 0) { cr.t += dt; const k = Math.min(1, cr.t / 3.5); ram.position.y = 2.0 - 0.4 * Math.min(1, cr.t / 1.0) - 0.06 * k;
      if (cr.t < 3.5) { if (Math.floor(cr.t * 8) !== Math.floor((cr.t - dt) * 8)) drawG(Math.round(cr.max * k * k)); }
      else if (!cr.pop) { cr.pop = true; cylr.scale.set(1.35, 0.55, 1.35); cylr.position.y = 0.57; drawG(cr.max, `PEAK ${cr.max.toLocaleString()}`); sfx(cr.game, 'crunch'); sfx(cr.game, 'thud'); cr.game.hud.toast('BANG', `The cylinder lets go at ${cr.max.toLocaleString()} pounds. Everyone in the lab cheers, as is tradition.`, 4800); }
      if (cr.t > 7) { cr.t = -1; cr.pop = false; cylr.scale.set(1, 1, 1); cylr.position.y = 0.7; ram.position.y = 2.0; drawG(0); } }
  });
}

function labBio(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb } = R, cx = (xa + xb) / 2;
  labShell(ik, T, R, R.labName);
  const B = benches(ik, R, 2, { both: true });
  // microscopes: three different slides, see them all
  const SL = [['Pond water', 'A tardigrade lumbers past on eight stubby legs, entirely unbothered by you.'], ['Onion skin', 'Neat brick-wall cells, each with a dot of a nucleus. The classic.'], ['Your own cheek cell', 'A wobbly blob with a nucleus. That is you. Hello, you.'], ['Corn leaf', 'Rows of tiny green mouths, the stomata, opening and closing. Very Illinois.']];
  const seen = new Set();
  SL.forEach(([n, d], i) => {
    const b = B[i % 2], x = b.x - b.w / 2 + 0.8 + Math.floor(i / 2) * (b.w - 1.6), z = b.z;
    ik.boxC('metal', x, 0.92, z, 0.18, 0.03, 0.24, { color: '#2b2d30' }); ik.boxC('metal', x, 0.95, z + 0.08, 0.05, 0.3, 0.05, { color: '#e9ecee' }); ik.geo('metal', new THREE.CylinderGeometry(0.025, 0.03, 0.22, 10), x, 1.26, z, { rx: -0.5, color: '#2b2d30' }); ik.boxC('glow', x, 0.955, z - 0.02, 0.08, 0.006, 0.08, { color: new THREE.Color('#fff7d0').multiplyScalar(1.6) });
    ik.spot('h-scope' + i, x, z - 1.0, 'Look into the microscope', (game, s, I) => {
      seen.add(i); blip(game, 700 + i * 80, 0.06, 'sine', 0.03);
      if (seen.size === SL.length && first(I, K + 'ms', game, 12, 'Saw every slide')) return say(game, n, `${d} That is all four slides. You have now seen more than most people look at in a year.`, 6000);
      say(game, `Slide: ${n}`, `${d} (${seen.size} of ${SL.length} slides seen.)`, 5200);
    }, { r: 0.9 });
  });
  // seedlings under grow lights on the far wall: water them and they grow
  const gx = cx - 0.5, gz = zb - 0.5, sprouts = [];
  ik.box('metal', gx - 1.6, 0, gz - 0.35, gx + 1.6, 0.9, gz + 0.35, { color: '#e3e5e6', collide: true }); ik.box('matte', gx - 1.5, 0.9, gz - 0.3, gx + 1.5, 0.98, gz + 0.3, { color: '#3b2a1d' });
  ik.box('glow', gx - 1.5, 1.9, gz - 0.25, gx + 1.5, 1.92, gz + 0.25, { color: new THREE.Color('#ff5ad0').multiplyScalar(2.0) }); ik.box('metal', gx - 1.6, 1.92, gz - 0.35, gx + 1.6, 1.97, gz + 0.35, { color: '#2b2d30' });
  for (let i = 0; i < 10; i++) { const s = part(ik, new THREE.ConeGeometry(0.07, 0.5, 6), i % 3 ? '#3d9a3a' : '#57b84a', { rough: 0.9, x: gx - 1.3 + i * 0.29, y: 0.98, z: gz + ((i % 2) - 0.5) * 0.2 }); s.scale.set(1, 0.15, 1); sprouts.push(s); }
  const gw = { lv: 1, target: 0.15 };
  ik.spot('h-water', gx, gz - 1.1, 'Water the seedlings', (game, s, I) => {
    blip(game, 500, 0.25, 'sine', 0.03);
    if (gw.lv >= 6) { gw.lv = 1; gw.target = 0.15; return say(game, 'Grow rack', 'The TA harvests the tray for the next lab and plants a fresh one. The circle of life, on a two-week schedule.'); }
    gw.lv++; gw.target = 0.15 + gw.lv * 0.17;
    if (gw.lv === 6) { first(I, K + 'gr', game, 10, 'Green thumb'); return say(game, 'Grow rack', 'Under the pink lights the seedlings stretch right up to the lamp. Corn, of course. It is always corn.', 5000); }
    say(game, 'Grow rack', T.pick(['A careful splash each. They perk up almost at once.', 'You water. They grow. Science is occasionally this simple.', 'The tray drinks it in.']));
  }, { r: 1.3 });
  // specimen shelf and a skeleton
  ik.table(xa + 0.6, za + 2.75, 0.7, 2.2, { h: 0.92, top: 'plastic', topColor: '#1b1c1f' });
  for (let i = 0; i < 6; i++) { ik.cyl('glass', xa + 0.6, 0.92, za + 2.0 + i * 0.3, 0.07, 0.07, 0.22, { seg: 12 }); ik.cyl('matte', xa + 0.6, 0.92, za + 2.0 + i * 0.3, 0.06, 0.06, 0.15, { color: ['#c9b46a', '#9ab86a', '#b98a6a'][i % 3], seg: 10 }); }
  const sx = xb - 0.9, sz = zb - 1.0;
  ik.cyl('metal', sx, 0, sz, 0.25, 0.28, 0.04, { color: '#2b2d30' }); ik.cyl('metal', sx, 0, sz + 0.12, 0.012, 0.012, 1.9, { color: '#6d7278' });
  ik.geo('matte', new THREE.SphereGeometry(0.1, 12, 9), sx, 1.62, sz, { color: '#efe8d6', scale: [1, 1.15, 1.1] }); ik.boxC('matte', sx, 1.05, sz, 0.3, 0.42, 0.14, { color: '#efe8d6' }); ik.boxC('matte', sx, 0.92, sz, 0.26, 0.1, 0.14, { color: '#efe8d6' });
  for (const sd of [-1, 1]) { ik.tube('matte', [sx + sd * 0.19, 1.45, sz], [sx + sd * 0.24, 0.85, sz], 0.02, 6, { color: '#efe8d6' }); ik.tube('matte', [sx + sd * 0.09, 0.92, sz], [sx + sd * 0.1, 0.05, sz], 0.025, 6, { color: '#efe8d6' }); }
  ik.spot('h-skel', sx - 0.9, sz, 'Shake hands with the skeleton', (game) => say(game, 'The lab skeleton', T.pick(['"Mr. Bones" says the name tag. His handshake is surprisingly firm.', 'Someone has given him a lanyard. He has been a first-year for sixty years.', 'He is missing one small toe bone. Nobody will say who lost it.'])), { r: 1.1 });
  ik.npc(B[0].x + 1.0, B[0].z - 0.85, { ry: 0, pose: 'stand', name: 'Lab TA', say: ['Coarse focus first, THEN fine focus. I have replaced nine slides this week.', 'The seedlings are for next week\'s lab. Water, yes. Snack, no.', 'If your specimen is moving, that is good. If your lab partner is not, poke them.'] });
  ik.npc(B[1].x - 0.6, B[1].z + 0.85, { ry: Math.PI, pose: 'stand' }); ik.npc(B[1].x + 1.6, B[1].z - 0.85, { ry: 0, pose: 'read' });
  ik.onUpdate((dt, t) => { sprouts.forEach((s, i) => { const k = gw.target * (0.8 + (i % 4) * 0.09); s.scale.y += (k - s.scale.y) * Math.min(1, dt * 2); s.position.y = 0.98 + 0.25 * s.scale.y; s.rotation.z = Math.sin(t * 1.3 + i) * 0.04; }); });
}

function labComp(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb } = R, cx = (xa + xb) / 2;
  labShell(ik, T, R, R.labName);
  // racks along the far wall behind a glass partition feel: fronts share one blinking canvas
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) });
  const st = { mode: 0, t: 0, job: -1 };
  const drawR = () => { g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 64, 128); for (let y = 0; y < 20; y++) { g.fillStyle = '#1b1d21'; g.fillRect(3, 3 + y * 6.2, 58, 4.6); for (let x = 0; x < 8; x++) { const on = st.job >= 0 ? (y <= st.job * 20) : Math.random() < 0.6; g.fillStyle = !on ? '#12301c' : st.job >= 0 ? '#ff7a1a' : Math.random() < 0.12 ? '#ffb000' : '#33e07a'; g.fillRect(6 + x * 4, 4.2 + y * 6.2, 2.4, 2.2); } } tex.needsUpdate = true; };
  drawR();
  const nR = Math.max(3, Math.min(7, Math.floor((xb - xa - 3) / 0.75)));
  for (let i = 0; i < nR; i++) {
    const x = cx - (nR - 1) * 0.375 + i * 0.75, z = zb - 0.75;
    ik.box('metal', x - 0.34, 0, z - 0.5, x + 0.34, 2.1, z + 0.5, { color: '#1b1c1f' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.9), mat); m.position.set(x, 1.1, z - 0.51); m.rotation.y = Math.PI; ik.root.add(m); ik.textMeshes.push(m);
  }
  ik.solidBox(cx - nR * 0.375 - 0.1, zb - 1.3, cx + nR * 0.375 + 0.1, zb, 0, 2.2);
  ik.box('glow', cx - nR * 0.375, 0.004, zb - 1.5, cx + nR * 0.375, 0.01, zb - 1.42, { color: new THREE.Color('#3a8fff').multiplyScalar(1.6) });
  // operator console
  const dx = cx, dz = (za + zb) / 2 - 0.4;
  for (let i = -1; i <= 1; i++) ik.desk(dx + i * 1.6, dz, 0, { monitors: 2, screen: i ? 'code' : 'terminal' });
  const con = dyn(ik, R.wx, 2.2, za + 0.02, 3.4, 1.0, 0, { pw: 512, ph: 150 });
  const drawC = (lines) => { const q = con.g; q.fillStyle = '#0c0d0f'; q.fillRect(0, 0, 512, 150); q.font = '600 20px ui-monospace, Menlo, monospace'; q.textAlign = 'left'; q.textBaseline = 'middle'; lines.forEach((l, i) => { q.fillStyle = i === lines.length - 1 ? '#ffb347' : '#3fd16a'; q.fillText(l, 14, 24 + i * 26); }); con.up(); };
  drawC(['$ squeue', 'JOBID  USER      STATE', '4126   illini    RUNNING', '4127   (you?)    --']);
  const JOBS = ['Result: 42. You did not record the question.', 'Result: a very detailed picture of a cat. It was supposed to be weather.', 'Result: the 10 millionth digit of pi is 7. Verified at enormous expense.', 'Result: your model is 99.9% accurate at predicting that it will snow in January.'];
  let jn = 0;
  ik.spot('h-job', dx, dz - 1.2, 'Submit a job to the cluster', (game, s, I) => {
    if (st.job >= 0) return say(game, 'Cluster', `Job running: ${Math.round(st.job * 100)}%. Refreshing the queue does not help. Refresh anyway.`, 2200);
    st.job = 0; st.game = game; st.I = I; drawC(['$ sbatch thesis_final_v7_REAL.sh', 'Submitted batch job 4127', 'STATE: RUNNING on 512 nodes']); blip(game, 880, 0.06, 'square', 0.04);
    say(game, 'Cluster', 'Submitted. The racks roar up a note and every light turns orange, row by row.', 3600);
  }, { r: 1.3 });
  ik.spot('h-rack', cx - nR * 0.375 + 0.4, zb - 2.0, 'Listen to the racks', (game) => say(game, 'Machine room', T.pick(['A steady roar of fans. Somewhere in there, someone\'s thesis is 61% done.', 'It is 18 °C in here and every surface hums.', 'One drive light blinks out of time with the others. It knows something.'])), { r: 1.2 });
  // the bug: three presses to fix it
  let bug = 0;
  ik.spot('h-bug', dx + 1.6, dz - 1.2, 'Debug the segfault', (game, s, I) => {
    bug++; blip(game, 300 + bug * 90, 0.07, 'square', 0.04);
    if (bug === 1) return say(game, 'Terminal', 'Segmentation fault (core dumped). You add a print statement.');
    if (bug === 2) return say(game, 'Terminal', 'The print statement fixes it. You remove the print statement. It breaks again.');
    if (bug === 3) return say(game, 'Terminal', 'You read the line out loud to a rubber duck. The duck says nothing. Suddenly you see it.');
    bug = 0; if (!first(I, K + 'bg', game, 10, 'Fixed the segfault')) give(game, 2, 'Bug squashed'); sfx(game, 'success'); say(game, 'Terminal', 'Off-by-one. It was an off-by-one. All tests pass. You are, briefly, a genius.');
  }, { r: 1.2 });
  ik.geo('plastic', new THREE.SphereGeometry(0.06, 10, 8), dx + 1.6 + 0.5, 0.8, dz + 0.1, { color: '#ffd23a' }); ik.geo('plastic', new THREE.SphereGeometry(0.04, 10, 8), dx + 1.6 + 0.5, 0.88, dz + 0.13, { color: '#ffd23a' });
  ik.npc(dx - 1.6, dz - 0.2, { ry: 0, pose: 'type', name: 'Sysadmin', say: ['Have you tried turning it off and on again? No, do NOT do that here.', 'Your job is in the queue behind a 9,000-hour climate run. Bring a book.', 'Mosaic was written down the street. We have been patching things ever since.'] });
  ik.npc(dx, dz - 0.2, { ry: 0, pose: 'type' });
  ik.onUpdate((dt) => {
    st.t += dt; if (st.t > 0.3) { st.t = 0; drawR(); }
    if (st.job >= 0) { st.job += dt / 7; if (st.job >= 1) { st.job = -1; const res = JOBS[jn++ % JOBS.length]; drawC(['$ cat slurm-4127.out', res.slice(0, 40), 'Elapsed: 00:00:07   (in game hours: 9,000)']); sfx(st.game, 'success'); if (!first(st.I, K + 'jb', st.game, 10, 'Ran a job on the cluster')) give(st.game, 2, 'Job finished'); st.game.hud.toast('Job 4127 finished', res, 5200); } }
  });
}

// a study commons for buildings without a teaching lab: tables, sofas, a printer that jams
function commons(ik, H, T, C, R) {
  const { K } = C, { xa, xb, za, zb, F } = R, cx = (xa + xb) / 2, { r, accent } = T;
  ik.text('STUDY COMMONS', xb - 0.02, R.h - 0.5, (za + zb) / 2, { w: 3.6, h: 0.36, ry: -HP, bg: accent, fg: '#ffffff' });
  let n = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < Math.max(1, Math.floor((xb - xa - 4) / 3.4)); j++) {
    const x = xa + 2.4 + j * 3.4, z = za + 2.6 + i * Math.max(3, (zb - za - 5.2));
    if (x > xb - 2.2) continue;
    ik.table(x, z, 1.8, 0.9, { top: 'wood', topColor: '#d8c2a0' });
    for (const [dx, dz, ry] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]]) { ik.chair(x + dx, z + dz, ry, { color: accent }); if (r() < 0.32 && n < 6) { n++; ik.npc(x + dx, z + dz, { ry, pose: r() < 0.5 ? 'type' : 'read', name: 'Student', say: n % 2 ? F.chat : undefined }); } }
  }
  ik.sofa(xb - 0.7, (za + zb) / 2, 2.2, -HP, { color: '#5b6470' }); ik.plant(xb - 0.6, zb - 0.7); ik.plant(xa + 0.6, zb - 0.7);
  ik.whiteboard(xb - 0.02, 1.75, (za + zb) / 2, 3.2, 1.2, -HP, { lines: F.board.slice(2, 6) });
  // printer
  const px = xa + 0.6, pz = za + 1.2;
  ik.box('plastic', px - 0.4, 0, pz - 0.4, px + 0.4, 1.0, pz + 0.4, { color: '#e3e5e6', collide: true }); ik.box('plastic', px - 0.36, 1.0, pz - 0.36, px + 0.36, 1.12, pz + 0.36, { color: '#2b2d30' }); ik.boxC('glow', px + 0.2, 1.125, pz - 0.2, 0.2, 0.004, 0.12, { color: new THREE.Color('#7fd0ff').multiplyScalar(1.3) });
  let pj = 0;
  ik.spot('h-printer', px + 1.0, pz, 'Print your essay', (game, s, I) => {
    pj++; blip(game, 400, 0.3, 'sawtooth', 0.03);
    if (pj % 4 === 1) return say(game, 'Printer', 'PC LOAD LETTER. Nobody alive knows what that means.');
    if (pj % 4 === 2) return say(game, 'Printer', 'Paper jam in tray 2. There is no tray 2.');
    if (pj % 4 === 3) return say(game, 'Printer', 'It prints page 1 of 9, sideways, in magenta only.');
    first(I, K + 'pn', game, 8, 'Beat the printer'); say(game, 'Printer', 'All nine pages, warm and in order. You hold them like a newborn.');
  }, { r: 1.2 });
  // a study timer: stay at the quiet table to finish a problem set
  const tx = xa + 2.4, tz = za + 2.6; const stt = { t: -1 };
  ik.spot('h-pset', tx, tz - 1.4, 'Start the problem set', (game, s, I) => { if (stt.t >= 0) return; stt.t = 0; stt.game = game; stt.I = I; say(game, 'Problem set', 'Problem 1 of 5. Stay at the table until it is done. Wandering off is how problem sets win.', 4200); }, { r: 1.3 });
  ik.onUpdate((dt, t, game, it) => {
    if (stt.t < 0) return; const [wx, wz] = it.T([tx, tz - 1.4]), P = game.player;
    if (Math.hypot(P.pos.x - wx, P.pos.z - wz) > 2.6) { stt.t = -1; return game.hud.toast('Problem set', 'You wandered off at problem ' + (1 + Math.floor(stt.t / 2.4)) + '. It will still be there tomorrow. It will be worse.', 4200); }
    const a = Math.floor(stt.t / 2.4); stt.t += dt; const b = Math.floor(stt.t / 2.4);
    if (b !== a && b < 5) { blip(game, 600 + b * 80, 0.08, 'triangle', 0.04); game.hud.toast('Problem set', `Problem ${b + 1} of 5. ${['', 'This one is suspiciously easy.', 'Ah. This is why problem 2 was easy.', 'You check the answer in the back. The back says "see solution manual".', 'Last one. You can taste freedom.'][b]}`, 2300); }
    if (b >= 5) { stt.t = -1; sfx(game, 'success'); if (!first(stt.I, K + 'ps', game, 12, 'Finished the problem set')) give(game, 3, 'Problem set'); game.hud.toast('Problem set', 'Done, with eleven minutes to the deadline. A personal best.', 4600); }
  });
}

// ============================================================================================== the other kinds
// One great room W x D, with (floors > 1) a gallery across the back reached by a stair along the +x wall.
function greatRoom(ik, H, T, o = {}) {
  const W = clamp(H.width || 26, o.minW || 20, o.maxW || 34), D = clamp(H.depth || 20, o.minD || 18, o.maxD || 28), two = (H.floors || 1) > 1 && o.gallery !== false;
  const x0 = -W / 2, x1 = W / 2, y1 = 3.6, h = two ? 7.0 : (o.h || 4.6), gz = D - 5.5, Wl = mkWalls(ik, T);
  ik.floor(o.floor || T.floor, x0, 0, x1, D, 0, { color: o.floorC }); ik.floorZone([[x0, -0.05], [x1, -0.05], [x1, 0.05], [x0, 0.05]], 0);
  ik.ceiling(o.ceil || 'ceiling', x0, 0, x1, D, h, { color: o.ceilC || T.ceilC });
  const wy = { y0: 0.9, y1: Math.min(h - 0.8, 3.0) }, win = o.windows !== false, glass = o.glass;
  const nWin = Math.max(1, Math.floor((W / 2 - 2.5) / 3.2));
  const sOps = [{ x: 0, w: 1.8, y1: 2.4 }]; if (win) for (let i = 0; i < nWin; i++) for (const sd of [-1, 1]) sOps.push({ x: sd * (2.9 + i * 3.2), w: 2.2, ...wy, glass });
  Wl.X(-0.1, x0 - 0.2, x1 + 0.2, sOps, { y1: h, wains: o.wains ? 'n' : null, color: o.wallC });
  const zOps = []; if (win) for (let z = 3; z < (two ? gz - 1 : D - 2); z += 4) zOps.push({ z, w: 2.2, ...wy, glass });
  Wl.Z(x0 - 0.1, -0.2, D + 0.2, zOps.filter(p => p.z > 5), { y1: h, wains: o.wains ? 'w' : null, color: o.wallC }); Wl.Z(x1 + 0.1, -0.2, D + 0.2, two ? [] : zOps, { y1: h, wains: o.wains ? 'e' : null, color: o.wallC });
  Wl.X(D + 0.1, x0 - 0.2, x1 + 0.2, [], { y1: h, wains: o.wains ? 's' : null, color: o.wallC });
  ik.entrance({ w: 1.8, h: 2.4, frameColor: T.old ? '#3a2a1c' : '#2b2d30' });
  if (two) {
    ik.floor(T.old ? 'oak' : 'carpet', x0, gz, x1, D, y1, { thick: 0.3, skip: 'b', color: T.roomFloorC }); ik.ceiling('ceiling', x0, gz, x1, D, y1 - 0.3, { stop: false, color: T.ceilC });
    ik.stairs(x1 - 1.9, gz - 6.4, x1 - 0.1, gz, 0, y1, '+z', { mat: T.old ? 'terrazzo' : 'concrete', rail: 'left' });
    ik.solidBox(x1 - 2.06, gz - 5.5, x1 - 1.9, gz, 0, y1 + 1.05);
    ik.railing(x0, gz, x1 - 2.0, gz, y1, { glass: !T.old });
    for (let x = x0 + 4; x < x1 - 3; x += 6) ik.box(T.old ? 'marble' : 'concrete', x - 0.2, 0, gz - 0.05, x + 0.2, y1 - 0.3, gz + 0.35, { color: T.old ? '#e9e2d2' : '#b9b6ae', collide: true });
  }
  return { W, D, x0, x1, h, two, y1, gz, Wl };
}
function nameSign(ik, H, T, S, y) { ik.text(H.name, 0, y ?? Math.min(S.h - 0.6, S.two ? 5.6 : 3.9), S.D - 0.02, { w: Math.min(S.W - 4, Math.max(4.2, H.name.length * 0.3)), h: 0.6, ry: Math.PI, bg: T.old ? '#2a1d12' : T.accent, fg: T.old ? T.gold : '#ffffff' }); }
function factPlaques(ik, H, T, C, x, z, ry) {
  const facts = H.facts.length ? H.facts.slice(0, 2) : [`${H.name}. University of Illinois Urbana-Champaign.`];
  facts.forEach((f, i) => {
    const px = x + (ry === 0 ? i * 1.3 : 0), pz = z + (ry === 0 ? 0 : i * 1.3);
    sign(ik, px, 1.65, pz, 1.05, 0.62, ry, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8a6a36'); gr.addColorStop(0.5, '#b08a4a'); gr.addColorStop(1, '#6b4f26'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3516'; g.lineWidth = h * 0.03; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); g.fillStyle = '#2e2008'; g.textAlign = 'center'; g.font = `700 ${h * 0.1}px Georgia, serif`; wrapText(g, f, w / 2, h * 0.24, w * 0.84, h * 0.13); }, { bg: '#8a6a36' });
    ik.spot('h-plq' + i, px + (ry === 0 ? 0 : Math.sin(ry) * 0.9), pz + (ry === 0 ? 0.9 : 0), 'Read the plaque', (game, s, I) => { say(game, 'Bronze plaque', f, 6500); first(I, C.K + 'p' + i, game, 3, 'Read the plaque'); }, { r: 1.2 });
  });
}
// stay near a point for a while (study, eat, sit quietly): o = { title, start, quit, steps: [...], secs, done(game, I) }
function stay(ik, id, x, z, lbl, o) {
  const st = { t: -1 };
  ik.spot(id, x, z, lbl, (game, s, I) => { if (st.t >= 0) return; st.t = 0; st.I = I; say(game, o.title, o.start, 3400); }, { r: o.r || 1.3, y: o.y || 0 });
  ik.onUpdate((dt, t, game, it) => {
    if (st.t < 0) return; const [wx, wz] = it.T([x, z]), P = game.player;
    if (Math.hypot(P.pos.x - wx, P.pos.z - wz) > (o.leave || 2.6)) { st.t = -1; return say(game, o.title, o.quit, 3400); }
    const n = o.steps.length, per = o.secs / (n + 1), a = Math.floor(st.t / per); st.t += dt; const b = Math.floor(st.t / per);
    if (b !== a && b >= 1 && b <= n) { blip(game, 520 + b * 60, 0.07, 'triangle', 0.035); say(game, o.title, o.steps[b - 1], per * 1000 - 150); }
    if (st.t >= o.secs) { st.t = -1; o.done(game, st.I); }
  });
}
const ART = [
  ['Prairie, 6 a.m.', 'Corn to the horizon and a sun that has not decided yet. The artist grew up forty minutes from here and never quite left.'],
  ['Composition in Orange and Blue', 'Two colours, argued over for a century, finally agreeing to share a rectangle.'],
  ['Three Circles Who Are Not Speaking', 'The label says it is about communication. The circles decline to comment.'],
  ['The Quad at Night', 'A tower, a moon, one lit window. Someone is still studying in there.'],
  ['Untitled (Finals Week)', 'Mixed media: coffee, highlighter, despair. The artist received a B+.'],
  ['Still Life with Dining Hall Oranges', 'Three oranges carried out of a dining hall in a coat pocket, immortalised. Technically stolen art.'],
  ['Portrait of a Squirrel, Unimpressed', 'He sat for this for eleven seconds. It shows.'],
  ['Snow on Green Street', 'Blue shadows, orange windows, and one person carrying far too much pizza.'],
];
function art(g, w, h, k, seed) {
  const r = rng(seed * 977 + k * 131 + 7), disc = (c, x, y, rad) => { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * y, h * rad, 0, 7); g.fill(); };
  if (k === 0) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2b77a'); gr.addColorStop(0.58, '#f4e6c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); disc('#ff9a3a', 0.68, 0.5, 0.11); g.fillStyle = '#6f8f3a'; g.fillRect(0, h * 0.58, w, h * 0.42); g.strokeStyle = '#4f6f2a'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(w * 0.5, h * 0.58); g.lineTo(w * (i / 13 * 1.6 - 0.3), h); g.stroke(); } }
  else if (k === 1) { g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(w * 0.12, h * 0.14, w * 0.5, h * 0.72); g.fillStyle = '#f4ead8'; g.fillRect(w * 0.66, h * 0.3, w * 0.2, h * 0.4); }
  else if (k === 2) { g.fillStyle = '#efe7d6'; g.fillRect(0, 0, w, h); disc('#c62828', 0.25, 0.4, 0.17); disc('#1f4fbf', 0.55, 0.58, 0.17); disc('#f2b134', 0.8, 0.3, 0.17); }
  else if (k === 3) { g.fillStyle = '#0b1836'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = '#ffffff'; g.fillRect(r() * w, r() * h * 0.6, 2, 2); } disc('#f4ead8', 0.75, 0.22, 0.08); g.fillStyle = '#050b1c'; g.fillRect(0, h * 0.7, w, h * 0.3); g.fillRect(w * 0.3, h * 0.3, w * 0.1, h * 0.45); g.beginPath(); g.moveTo(w * 0.28, h * 0.3); g.lineTo(w * 0.35, h * 0.14); g.lineTo(w * 0.42, h * 0.3); g.fill(); g.fillStyle = '#ffcf6a'; g.fillRect(w * 0.335, h * 0.5, w * 0.03, h * 0.05); }
  else if (k === 4) { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = ['#3a2a1c', '#f2e23a', '#c62828', '#222222', '#8a5a2c'][i % 5]; g.lineWidth = 2 + r() * 10; g.beginPath(); g.moveTo(r() * w, r() * h); g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); g.stroke(); } }
  else if (k === 5) { g.fillStyle = '#3a2f2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b4a2f'; g.fillRect(0, h * 0.66, w, h * 0.34); g.fillStyle = '#d9d2c4'; g.beginPath(); g.ellipse(w * 0.5, h * 0.68, w * 0.3, h * 0.1, 0, 0, 7); g.fill(); for (const [x, y] of [[0.4, 0.56], [0.58, 0.55], [0.5, 0.42]]) { disc('#ff8a1a', x, y, 0.1); disc('#ffc070', x - 0.02, y - 0.03, 0.03); } }
  else if (k === 6) { g.fillStyle = '#7a8f6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5a2c'; g.beginPath(); g.ellipse(w * 0.7, h * 0.5, w * 0.08, h * 0.27, 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.5, h * 0.64, w * 0.17, h * 0.25, 0, 0, 7); g.fill(); disc('#8a5a2c', 0.5, 0.33, 0.13); disc('#111111', 0.47, 0.31, 0.018); disc('#111111', 0.54, 0.31, 0.018); g.fillStyle = '#111'; g.fillRect(w * 0.45, h * 0.265, w * 0.035, h * 0.012); g.fillRect(w * 0.525, h * 0.265, w * 0.035, h * 0.012); }
  else { g.fillStyle = '#22345a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.fillStyle = '#1a2440'; g.fillRect(w * (0.04 + i * 0.2), h * (0.25 + r() * 0.15), w * 0.15, h * 0.5); g.fillStyle = '#ffb347'; for (let j = 0; j < 3; j++) g.fillRect(w * (0.06 + i * 0.2 + (j % 2) * 0.06), h * (0.45 + j * 0.08), w * 0.035, h * 0.05); } g.fillStyle = '#e8eef6'; g.fillRect(0, h * 0.74, w, h * 0.26); for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.fillRect(r() * w, r() * h, 2, 2); } }
}
function painting(ik, x, y, z, w, h, ry, k, seed) {
  const nx = Math.sin(ry), nz = Math.cos(ry);
  ik.boxC('wood', x + nx * 0.02, y - h / 2 - 0.06, z + nz * 0.02, w + 0.12, h + 0.12, 0.04, { ry, color: '#c9a35c' });
  sign(ik, x + nx * 0.045, y, z + nz * 0.045, w, h, ry, (g, W, Hh) => art(g, W, Hh, k % 8, seed), { bg: '#222222', px: 256 });
}
function lightRoom(ik, T, S, k = 7) {
  ik.light(0, Math.min(S.h - 0.8, 4.2), 4, { k, dist: 17 }); ik.light(S.x0 / 2, Math.min(S.h - 0.8, 4.2), S.D * 0.55, { k, dist: 17 }); ik.light(S.x1 / 2, Math.min(S.h - 0.8, 4.2), S.D * 0.55, { k, dist: 17 });
  if (S.two) ik.light(0, S.y1 + 2.6, S.D - 2.6, { k: 6, dist: 15 });
}

// ---------------------------------------------------------------------------------------------- museum
function museum(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: T.old ? 'marble' : 'oak', windows: false, h: 5, minW: 24, wallC: T.old ? '#ebe4d4' : '#f1f1ee' }), { x0, x1, D, W, two, gz, y1 } = S, K = C.K, seed = H.seed | 0;
  nameSign(ik, H, T, S); lightRoom(ik, T, S); lamps(ik, T, x0, 0, x1, two ? gz : D, S.h, 3, 2, { panel: true });
  const zw0 = 5.5, zw1 = (two ? gz : D) - 3.2, zm = (zw0 + zw1) / 2, xs = [-W / 6, W / 6];
  for (const x of xs) S.Wl.Z(x, zw0, zw1, [], { y1: 3.1, color: T.accent });
  const slots = [[x0 + 0.01, 7.5, HP], [x0 + 0.01, 11.5, HP], [xs[0] - 0.11, zm, -HP], [xs[0] + 0.11, zm, HP], [xs[1] - 0.11, zm, -HP], [xs[1] + 0.11, zm, HP], [x1 - 0.01, 3.6, -HP], [x0 / 2, D - 0.01, Math.PI]];
  const seen = new Set();
  slots.forEach(([x, z, ry], i) => {
    const k = (i + seed) % 8, up = i === 7 && two, y = up ? y1 : 0, nx = Math.sin(ry), nz = Math.cos(ry);
    painting(ik, x, y + 1.8, z, i % 3 === 1 ? 1.2 : 1.7, i % 3 === 1 ? 1.5 : 1.15, ry, k, seed);
    ik.text(ART[k][0], x + nx * 0.03 + nz * 1.25, y + 1.2, z + nz * 0.03 - nx * 1.25, { w: 0.62, h: 0.15, ry, bg: '#f4f1ea', fg: '#222222' });
    ik.boxC('leather', x + nx * 2.4, y, z + nz * 2.4, 1.5, 0.42, 0.45, { ry, color: '#2b2d30', collide: true });
    ik.spot('h-art' + i, x + nx * 1.3, z + nz * 1.3, `Look at "${ART[k][0]}"`, (game, s, I) => {
      seen.add(i); blip(game, 660, 0.05, 'sine', 0.03);
      if (seen.size === slots.length && first(I, K + 'art', game, 20, 'Saw the whole collection')) return say(game, ART[k][0], `${ART[k][1]} That is every piece in the building. The docent stamps your imaginary card.`, 7000);
      say(game, ART[k][0], `${ART[k][1]} (${seen.size} of ${slots.length} seen${i !== 7 && two && !seen.has(7) ? '; one hangs upstairs' : ''}.)`, 6500);
    }, { r: 1.25, y });
  });
  // the centrepiece: a bronze that turns
  ik.cyl('marble', 0, 0, zm, 0.7, 0.8, 0.9, { color: '#e9e2d2', collide: true, seg: 24 });
  const knot = part(ik, new THREE.TorusKnotGeometry(0.42, 0.12, 90, 10), '#b08a4a', { metal: 0.9, rough: 0.3, x: 0, y: 1.6, z: zm }); let spin = 0.25;
  ik.spot('h-sculpt', 0, zm - 1.5, 'Give the sculpture a spin', (game, s, I) => { spin = Math.min(9, spin + 3); blip(game, 300 + spin * 60, 0.2, 'sine', 0.04); first(I, K + 'sc', game, 5, 'Hands-on art'); say(game, '"Möbius Homework", bronze', spin > 8 ? 'It is a bronze blur. The label says KINETIC, so this is technically what the artist wanted.' : 'It turns on a hidden bearing, heavier than it looks, and takes a long time to slow down.'); }, { r: 1.4 });
  // a vase you must not touch
  ik.cyl('marble', -3.4, 0, 3.2, 0.4, 0.45, 1.0, { color: '#e9e2d2', collide: true }); ik.geo('matte', new THREE.LatheGeometry([[0.08, 0], [0.2, 0.1], [0.24, 0.3], [0.12, 0.5], [0.1, 0.58], [0.15, 0.62]].map(p => new THREE.Vector2(p[0], p[1])), 18), -3.4, 1.0, 3.2, { color: '#b5562a' });
  ik.text('PLEASE DO NOT TOUCH', -3.4, 0.6, 2.74, { w: 0.6, h: 0.12, ry: Math.PI, bg: '#f4f1ea', fg: '#c62828' });
  let touch = 0;
  ik.spot('h-vase', -3.4, 2.2, 'Touch the ancient vase', (game) => { touch++; for (let i = 0; i < 3; i++) setTimeout(() => blip(game, 1200, 0.09, 'square', 0.05), i * 160); say(game, 'BEEP BEEP BEEP', ['"Please do not touch the two-thousand-year-old vase."', 'The docent has moved two steps closer without appearing to walk.', 'The vase is fine. You, however, are now on a list.', '"It survived an empire. Let it survive you."'][Math.min(3, touch - 1)]); }, { r: 1.1 });
  // guest book and docent
  ik.boxC('wood', 3.2, 0, 1.6, 0.6, 1.0, 0.45, { color: T.wood, collide: true }); ik.boxC('matte', 3.2, 1.0, 1.6, 0.5, 0.03, 0.36, { color: '#f4f1ea' });
  const GB = ['"Came in to get out of the rain. Stayed two hours." - a sophomore', '"The squirrel portrait SEES me." - anonymous', '"My kid touched the vase. Sorry." - a dad', '"Better than my 9 a.m." - illegible', '"I cried at the orange one. Unclear why." - J.'];
  let gb = 0;
  ik.spot('h-guest', 3.2, 2.4, 'Sign the guest book', (game, s, I) => { if (first(I, K + 'gb', game, 5, 'Signed the guest book')) return say(game, 'Guest book', 'You sign with a flourish and add a small drawing of a squirrel. The entry above yours reads: ' + GB[0], 6000); say(game, 'Guest book', 'You flip back a page. ' + GB[++gb % GB.length], 5200); }, { r: 1.1 });
  ik.npc(2.2, 4.4, { ry: Math.PI + 0.4, name: 'Docent', say: [`Welcome to ${H.name}. Eight works on view today${two ? ', one of them upstairs' : ''}. See them all and I will be impressed.`, 'Take your time. The paintings are not going anywhere. We checked.', 'Yes, you may spin the bronze. No, you may not touch the vase.', H.facts[0] || 'Admission is free. It always has been.'] });
  ik.npc(xs[0] - 2.2, zm + 0.6, { ry: HP, name: 'Visitor', say: ['I have been looking at this one for ten minutes. I think it is looking back.', 'My art history paper is on whichever one has a bench.'] }); ik.npc(xs[1] + 2.0, zm - 0.8, { ry: -HP }); ik.npc(x0 + 2.2, 7.2, { ry: -HP });
  factPlaques(ik, H, T, C, x0 + 0.02, 1.6, HP);
  if (two) { ik.sofa(2, D - 1.2, 2.2, Math.PI, { y: y1, color: T.accent }); ik.plant(x0 + 0.8, D - 0.8, { y: y1 }); ik.npc(2.3, D - 1.15, { y: y1, ry: Math.PI, pose: 'sit', name: 'Visitor', say: ['The best painting is always the one upstairs that nobody climbs to.'] }); }
}

// ---------------------------------------------------------------------------------------------- dining hall
function dining(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: T.old ? 'checker' : 'tile', floorC: T.old ? undefined : '#d6d2c8', h: 4.8, minW: 26, minD: 20 }), { x0, x1, D, two, gz, y1 } = S, K = C.K, { r, accent } = T;
  nameSign(ik, H, T, S); lightRoom(ik, T, S, 6.5); lamps(ik, T, x0 + 3, 2, x1, two ? gz : D, S.h, 3, 2);
  const tray = { on: false, items: [], dirty: false };
  // swipe desk and trays by the door
  ik.counter(2.6, 2.2, 1.6, HP, { body: 'wood', bodyColor: T.wood, top: 'marble' }); ik.npc(3.4, 2.2, { ry: -HP, pose: 'serve', name: 'Checker', say: ['Swipe in! Classic meal or Dining Dollars?', 'Tonight: stir-fry, pizza, and the soft-serve machine is WORKING. Go, go.', 'Trays are on your right. Dish return is on the left wall on your way out.'] });
  ik.spot('h-swipe', 1.5, 2.2, 'Swipe your i-card', (game, s, I) => { blip(game, 988, 0.09, 'square', 0.05); first(I, K + 'sw', game, 3, 'Swiped in'); say(game, 'Beep', `Welcome to ${H.name}. All you care to eat. You have 9 meals left this week and no intention of pacing yourself.`, 4800); }, { r: 1.0 });
  ik.boxC('steel', -2.6, 0, 2.2, 0.7, 0.9, 0.9, { color: '#b9bdc2', collide: true }); for (let i = 0; i < 6; i++) ik.boxC('plastic', -2.6, 0.9 + i * 0.025, 2.2, 0.5, 0.02, 0.38, { color: i % 2 ? '#13294b' : '#ff5f05' });
  ik.spot('h-tray', -1.7, 2.2, 'Take a tray', (game) => { if (tray.on) return say(game, 'Trays', tray.dirty ? 'You already have a tray, and it has seen things. Take it to the dish return.' : 'You already have a tray. One per customer; two if you are ambitious and have long arms.'); tray.on = true; tray.items = []; tray.dirty = false; sfx(game, 'tick'); say(game, 'Tray acquired', 'Slightly damp, as is tradition. Now go and visit the stations.'); }, { r: 1.0 });
  // stations down the right-hand wall
  const ST = [['GRILL', 'a cheeseburger', '#b5562a', ['Burger', 'Grilled cheese', 'Fries', 'Veggie burger']], ['PIZZA', 'two slices of pizza', '#c62828', ['Cheese', 'Pepperoni', 'Veggie', 'Breadsticks']], ['STIR-FRY', 'stir-fry with too much sriracha', '#2e9e5b', ['Chicken', 'Tofu', 'Lo mein', 'Rice']], ['SALAD BAR', 'a salad (for balance)', '#5c8a2e', ['Greens', 'Chickpeas', 'Croutons', 'Ranch']]];
  const zs0 = 4.6, zs1 = (two ? gz : D) - 0.6, sl = (zs1 - zs0) / ST.length;
  const add = (game, what, st) => { if (!tray.on) return say(game, st, 'You hold out your hands. The server looks at them, then at you. Trays are by the door.'); if (tray.dirty) return say(game, st, 'Your tray is a crime scene. Dish return first, then seconds.'); if (tray.items.includes(what)) return say(game, st, `You already have ${what}. Thirds are for after you sit down.`); if (tray.items.length >= 6) return say(game, st, 'Your tray has reached structural capacity.'); tray.items.push(what); blip(game, 500 + tray.items.length * 70, 0.07, 'triangle', 0.04); say(game, st, `On your tray: ${tray.items.join(', ')}.`); };
  ST.forEach(([nm, what, c, menu], i) => {
    const za = zs0 + i * sl + 0.2, zb = zs0 + (i + 1) * sl - 0.2, zc = (za + zb) / 2;
    ik.box('steel', x0 + 1.5, 0, za, x0 + 2.2, 0.92, zb, { color: '#b9bdc2', collide: true }); ik.box('glass', x0 + 1.9, 1.1, za + 0.1, x0 + 1.93, 1.55, zb - 0.1); ik.box('steel', x0 + 1.5, 1.55, za, x0 + 2.2, 1.6, zb, { color: '#8a8f96' });
    ik.box('glow', x0 + 1.55, 1.53, za + 0.2, x0 + 1.85, 1.545, zb - 0.2, { color: new THREE.Color('#ffb060').multiplyScalar(1.6) });
    for (let k = 0; k < 4; k++) { const pz = za + 0.3 + k * (zb - za - 0.6) / 4; ik.box('steel', x0 + 1.56, 0.92, pz, x0 + 1.86, 0.96, pz + (zb - za - 0.6) / 4 - 0.08, { color: '#d5d8dc' }); ik.box('matte', x0 + 1.58, 0.955, pz + 0.02, x0 + 1.84, 0.975, pz + (zb - za - 0.6) / 4 - 0.1, { color: [c, '#e8c48a', '#f2b134', '#d9d2c4'][k] }); }
    ik.menuBoard(x0 + 0.02, 2.75, zc, Math.min(2.6, zb - za), 1.0, nm, menu.map(m => [m, '']), HP, { accent: '#ffb347' });
    ik.npc(x0 + 0.9, zc, { ry: HP, pose: 'serve', name: 'Server', say: i === 0 ? ['Burger? They are fresh. Fresh-ish.', 'Fries are up in two minutes. They are always up in two minutes.'] : i === 2 ? ['Spice level? "Illinois hot" or actually hot?', 'Extra noodles, you got it.'] : undefined });
    ik.spot('h-st' + i, x0 + 3.0, zc, `Get ${what.split(' (')[0]} at the ${nm.toLowerCase()}`, (game) => add(game, what, nm), { r: 1.3 });
  });
  // soft-serve, cereal and drinks on an island near the back
  const ix = 2, iz = (two ? gz : D) - 2.2;
  ik.box('steel', ix - 2.6, 0, iz - 0.4, ix + 2.6, 0.92, iz + 0.4, { color: '#b9bdc2', collide: true });
  ik.boxC('metal', ix - 1.8, 0.92, iz, 0.6, 0.8, 0.6, { color: '#e3e5e6' }); ik.boxC('glow', ix - 1.8, 1.5, iz - 0.305, 0.4, 0.14, 0.01, { color: new THREE.Color('#ff8fc0').multiplyScalar(1.4) }); ik.cyl('chrome', ix - 1.8, 1.2, iz - 0.36, 0.03, 0.02, 0.1);
  const cone = part(ik, new THREE.ConeGeometry(0.05, 0.14, 12), '#d8a860', { x: ix - 1.8, y: 1.0, z: iz - 0.36 }); cone.rotation.x = Math.PI;
  const swirl = part(ik, new THREE.ConeGeometry(0.06, 1, 12), '#fff8ec', { rough: 0.5, x: ix - 1.8, y: 1.08, z: iz - 0.36 }); swirl.scale.y = 0.001;
  const ss = { t: -1, h: 0, fall: 0 };
  ik.spot('h-soft', ix - 1.8, iz - 1.2, 'Pull the soft-serve lever', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (ss.t < 0) { ss.t = 0; ss.h = 0; ss.fall = 0; swirl.rotation.z = 0; label(it, 'h-soft', 'Let go of the lever!'); return say(game, 'Soft-serve', 'It is WORKING. Press E again to stop when the swirl is tall, but not too tall.', 3600); }
    const h = ss.h; ss.t = -1; label(it, 'h-soft', 'Pull the soft-serve lever');
    if (h < 0.16) return say(game, 'Soft-serve', 'A shy little dollop. The cone looks embarrassed for you.');
    if (h > 0.34) { ss.fall = 1; return say(game, 'Soft-serve', 'Too tall. It leans, considers its options, and topples onto the counter.'); }
    sfx(game, 'success'); if (!first(I, K + 'ss', game, 12, 'The perfect swirl')) give(game, 2, 'Soft-serve'); if (tray.on && !tray.dirty && !tray.items.includes('a perfect soft-serve cone')) tray.items.push('a perfect soft-serve cone');
    say(game, 'The perfect swirl', `${(h * 100).toFixed(0)} cm with a curl on top. People at the next station actually applaud.`);
  }, { r: 1.2 });
  for (let i = 0; i < 4; i++) { ik.cyl('glass', ix + 0.2 + i * 0.5, 1.05, iz, 0.15, 0.15, 0.6, { seg: 12 }); ik.cyl('matte', ix + 0.2 + i * 0.5, 1.06, iz, 0.14, 0.14, 0.3 + (i % 3) * 0.1, { color: ['#e8c48a', '#c9804a', '#f2d24a', '#d86a8a'][i], seg: 12 }); ik.cyl('steel', ix + 0.2 + i * 0.5, 0.92, iz, 0.05, 0.08, 0.13); }
  ik.spot('h-cereal', ix + 1.0, iz - 1.2, 'Get cereal from the dispensers', (game) => add(game, 'a bowl of cereal', 'Cereal wall'), { r: 1.2 });
  // tables
  const seats = []; let n = 0;
  for (let x = x0 + 6; x < x1 - (two ? 3.6 : 2.4); x += 3.3) for (let z = 5.2; z < iz - 2.6; z += 3.0) {
    ik.table(x, z, 1.7, 0.85, { top: 'wood', topColor: T.old ? T.wood : '#d8c2a0' });
    for (const [dx, dz, ry] of [[-0.42, -0.72, 0], [0.42, -0.72, 0], [-0.42, 0.72, Math.PI], [0.42, 0.72, Math.PI]]) { ik.chair(x + dx, z + dz, ry, { color: accent }); if (r() < 0.3 && n < 9) { n++; ik.npc(x + dx, z + dz, { ry, pose: 'sit', name: 'Student', say: n % 3 === 0 ? ['I came for one plate. This is plate four.', 'The trick is cereal for dessert AND for the walk home.', 'If the soft-serve machine is working, tell NO ONE.'] : undefined }); ik.boxC('plastic', x + dx, 0.74, z + dz * 0.45, 0.4, 0.02, 0.3, { color: '#13294b' }); ik.cyl('matte', x + dx, 0.76, z + dz * 0.45, 0.1, 0.08, 0.03, { color: '#f4f1ea' }); } else seats.push([x + dx, z + dz]); }
  }
  const [ex, ez] = seats[Math.floor(seats.length / 2)] || [0, 8];
  ik.spot('h-eat', ex, ez, 'Sit down and eat', (game, s, I) => {
    if (!tray.on || !tray.items.length) return say(game, 'Empty-handed', tray.on ? 'You sit with an empty tray and watch other people eat. Bold. Go visit a station.' : 'You sit with nothing. People assume you are waiting for someone. Get a tray by the door.');
    if (tray.dirty) return say(game, 'Full', 'You are done. The tray is not going to return itself.');
    const k = tray.items.length, it = tray.items; tray.dirty = true; sfx(game, 'crunch');
    const verdict = k >= 5 ? 'The full tour. You will need to be rolled to class.' : it.includes('a bowl of cereal') && it.some(x => x.includes('pizza')) ? 'Pizza AND cereal: the freshman special.' : it.length === 1 && it[0].includes('salad') ? 'Just the salad. Who are you trying to impress?' : k >= 3 ? 'A respectable plate. Your swipe has been honoured.' : 'A light meal. You will be back in an hour.';
    if (!first(I, K + 'eat', game, 10, 'Dinner at the dining hall')) give(game, Math.min(4, k), 'A good meal');
    say(game, 'Nom', `You eat ${it.join(', ')}. ${verdict} Now return your tray.`, 6500);
  }, { r: 1.0 });
  // dish return on the left wall by the door
  const dz0 = 2.6, dz1 = 6.2;
  ik.box('steel', x1 - 0.9, 0, dz0, x1 - 0.1, 0.9, dz1, { color: '#b9bdc2', collide: true }); ik.box('matte', x1 - 0.8, 0.9, dz0 + 0.1, x1 - 0.2, 0.92, dz1 - 0.1, { color: '#2b2d30' }); ik.box('steel', x1 - 0.9, 1.5, dz0, x1 - 0.1, 2.2, dz1, { color: '#8a8f96' });
  ik.text('DISH RETURN', x1 - 0.92, 1.85, (dz0 + dz1) / 2, { w: 2.2, h: 0.4, ry: -HP, bg: '#13294b', fg: '#ffffff' });
  const dish = part(ik, new THREE.BoxGeometry(0.34, 0.03, 0.46), '#ff5f05', { x: x1 - 0.5, y: 0.94, z: dz0 + 0.5 }); dish.visible = false; let dt0 = -1;
  ik.spot('h-dish', x1 - 1.7, (dz0 + dz1) / 2, 'Return your tray', (game, s, I) => {
    if (!tray.on) return say(game, 'Dish return', 'The belt hums along, empty. A voice behind the wall is singing along to the radio.');
    const was = tray.dirty; tray.on = false; tray.dirty = false; tray.items = []; dish.visible = true; dish.position.z = dz0 + 0.5; dt0 = 0; sfx(game, 'thud');
    if (was) { give(game, 2, 'Returned the tray'); say(game, 'Dish return', 'Your tray rides the belt into the mist. "THANK YOU," says the wall. You are a good citizen.'); } else say(game, 'Dish return', 'You return a perfectly clean tray. The belt accepts it without judgement.');
  }, { r: 1.3 });
  ik.onUpdate((dt, t) => {
    if (ss.t >= 0) { ss.t += dt; ss.h = Math.min(0.5, ss.t * 0.11); if (ss.h >= 0.5) ss.t = 99; swirl.scale.y = Math.max(0.001, ss.h); swirl.position.y = 1.08 + ss.h / 2; swirl.rotation.y = t * 6; }
    if (ss.fall > 0) { ss.fall += dt; swirl.rotation.z = Math.min(1.5, (ss.fall - 1) * 3); if (ss.fall > 3) { ss.fall = 0; swirl.scale.y = 0.001; swirl.rotation.z = 0; } }
    if (dt0 >= 0) { dt0 += dt; dish.position.z = dz0 + 0.5 + dt0 * 0.9; if (dish.position.z > dz1 - 0.4) { dish.visible = false; dt0 = -1; } }
  });
  factPlaques(ik, H, T, C, x0 + 0.02, 1.6, HP);
  if (two) { for (let x = x0 + 3; x < x1 - 4; x += 4) { ik.roundTable(x, D - 2.6, 0.5, { y: y1 }); ik.chair(x - 0.8, D - 2.6, HP, { y: y1, color: accent }); ik.chair(x + 0.8, D - 2.6, -HP, { y: y1, color: accent }); } ik.npc(x0 + 3 - 0.8, D - 2.6, { y: y1, ry: HP, pose: 'sit', name: 'Student', say: ['The balcony is where you go to eat in peace and judge the soft-serve line.'] }); }
}

// ---------------------------------------------------------------------------------------------- library
function library(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: T.old ? 'oak' : 'carpet', floorC: T.old ? '#e3cfae' : '#6f7a86', wains: true, h: 5, minW: 26, minD: 22 }), { x0, x1, D, two, gz, y1 } = S, K = C.K, { r, accent } = T;
  nameSign(ik, H, T, S); lightRoom(ik, T, S, 6); lamps(ik, T, x0, 1, x1, two ? gz : D, S.h, 3, 2);
  // circulation desk
  ik.counter(4.2, 3.0, 3.0, 0, { body: 'wood', bodyColor: T.wood, top: 'wood', topColor: '#3a2a1c', register: false }); ik.text('CIRCULATION', 4.2, 0.6, 2.66, { w: 1.6, h: 0.22, ry: Math.PI, bg: '#2a1d12', fg: T.gold });
  const dept = H.dept || 'General';
  const BOOKS = [[`An Unreasonably Thorough History of ${dept}`, 'A'], ['Corn: A Love Story in Seven Harvests', 'B'], ['How to Read 400 Pages by Thursday', 'C'], [`${dept} for People Who Skipped Lecture`, 'D'], ['The Squirrels of the Main Quad: A Field Guide', 'A'], ['Proofs That Are "Left to the Reader", Finally Done', 'C']];
  const RANGES = ['A - F', 'G - M', 'N - R', 'S - Z'];
  const hunt = { book: null, row: -1, n: 0 };
  ik.npc(4.2, 3.7, { ry: Math.PI, pose: 'serve', name: 'Librarian' });
  ik.spot('h-lib', 4.2, 2.0, 'Ask the librarian for a book', (game) => {
    if (hunt.book) return say(game, 'Librarian', `"${hunt.book}" is in the ${RANGES[hunt.row]} stacks. Look at the signs on the ends of the shelves, dear.`, 5200);
    const b = BOOKS[hunt.n++ % BOOKS.length]; hunt.book = b[0]; hunt.row = (hunt.n * 3 + (H.seed | 0)) % RANGES.length;
    say(game, 'Librarian', `She whispers: "You want '${hunt.book}'. Stacks ${RANGES[hunt.row]}. Go on, quietly."`, 6200);
  }, { r: 1.3 });
  // reading tables with green lamps
  let n = 0;
  for (let x = x0 + 4.5; x < x1 - 5; x += 4.2) for (const z of [6.2]) {
    ik.table(x, z, 2.8, 1.1, { top: 'wood', topColor: T.old ? T.wood : '#c9b79a' });
    for (const sd of [-0.7, 0.7]) { ik.cyl('metal', x + sd, 0.74, z, 0.05, 0.07, 0.03, { color: '#8a6a2c' }); ik.cyl('metal', x + sd, 0.77, z, 0.012, 0.012, 0.26, { color: '#8a6a2c' }); ik.geo('glow', new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), x + sd, 1.06, z, { rz: HP, color: new THREE.Color('#3fbf6a').multiplyScalar(1.5) }); }
    for (const [dx, dz, ry] of [[-0.7, -0.85, 0], [0.7, -0.85, 0], [-0.7, 0.85, Math.PI], [0.7, 0.85, Math.PI]]) { ik.chair(x + dx, z + dz, ry, { mat: 'wood', color: T.wood }); if (r() < 0.45 && n < 6) { n++; ik.npc(x + dx, z + dz, { ry, pose: 'read', name: 'Reader', say: n % 2 ? ['Shhh.', '(whispering) The outlets by the windows work. The ones by the stacks are decorative.', '(whispering) I have had this table since 9 a.m. I am never leaving.'] : undefined }); } }
  }
  // the stacks: rows across the back half, range signs on the aisle ends
  const zs = 9.4, zEnd = (two ? gz : D) - 1.2, rows = Math.max(2, Math.min(4, Math.floor((zEnd - zs) / 1.9) + 1)), sx0 = Math.max(x0 + 4.6, -8), sx1 = Math.min(x1 - 3.4, 8), segs = Math.max(1, Math.round((sx1 - sx0) / 3.2)), sw = (sx1 - sx0) / segs;
  for (let i = 0; i < rows; i++) {
    const z = zs + i * 1.9;
    for (let k = 0; k < segs; k++) bookStack(ik, sx0 + (k + 0.5) * sw, z, sw - 0.04, T);
    ik.box('wood', sx0 - 0.06, 0, z - 0.3, sx0, 2.15, z + 0.3, { color: T.old ? T.wood : '#b9a58a' }); ik.text(RANGES[i % 4], sx0 - 0.07, 1.6, z, { w: 0.6, h: 0.3, ry: -HP, bg: accent, fg: '#ffffff' });
    ik.spot('h-row' + i, sx0 - 0.9, z, `Search the ${RANGES[i % 4]} shelves`, (game, s, I) => {
      if (!hunt.book) return say(game, `Stacks ${RANGES[i % 4]}`, T.pick(['Thousands of spines. Without a call number you are just admiring them.', 'You pull one at random: "Drainage Tile Quarterly, 1911". Riveting.', 'It smells of old paper and deadlines.']));
      if (hunt.row !== i % 4) return say(game, `Stacks ${RANGES[i % 4]}`, `No sign of "${hunt.book}" here. Wrong range.`);
      const b = hunt.book; hunt.book = null; sfx(game, 'success'); if (!first(I, K + 'bk', game, 12, 'Found the book')) give(game, 3, 'Found the book');
      say(game, 'Found it', `"${b}", exactly where it should be. It has been checked out twice: 1974 and now.`, 5600);
    }, { r: 1.1 });
  }
  // carrels along the right wall: stay and study
  for (let z = 7.2; z < Math.min(zEnd, 13); z += 1.9) { ik.table(x0 + 0.75, z, 0.8, 1.2, { top: 'wood', topColor: '#c9b79a' }); ik.box('wood', x0 + 0.3, 0.74, z - 0.62, x0 + 1.15, 1.25, z - 0.58, { color: T.wood }); ik.box('wood', x0 + 0.3, 0.74, z + 0.58, x0 + 1.15, 1.25, z + 0.62, { color: T.wood }); ik.chair(x0 + 1.5, z, -HP, { mat: 'wood', color: T.wood }); }
  ik.npc(x0 + 1.5, 9.1, { ry: -HP, pose: 'read' });
  stay(ik, 'h-carrel', x0 + 1.9, 7.2, 'Study in the carrel', { title: 'Carrel', start: 'You open the book. Stay put. Your phone is in your bag. Your phone is IN your bag.', quit: 'You got up "for a quick break". It has been forty minutes.', secs: 9, steps: ['Page 12. You have read this paragraph four times.', 'Page 30. Something clicks. Oh. OH.', 'Page 55. You are a machine.'],
    done: (game, I) => { sfx(game, 'success'); if (!first(I, K + 'cr', game, 12, 'An honest hour in the carrel')) give(game, 3, 'Studied'); say(game, 'Carrel', 'A whole chapter, actually understood. This has never happened before and may never happen again.', 5000); } });
  // globe and book drop
  ik.cyl('wood', -3.6, 0, 3.0, 0.3, 0.36, 0.7, { color: T.wood, collide: true }); const globe = part(ik, new THREE.SphereGeometry(0.34, 20, 14), '#2b6cb0', { rough: 0.5, x: -3.6, y: 1.1, z: 3.0 }); part(ik, new THREE.SphereGeometry(0.345, 9, 6), '#4a9a4a', { rough: 0.9, parent: globe }).scale.set(0.99, 0.7, 0.6); let gs = 0.2;
  ik.spot('h-globe', -3.6, 1.9, 'Spin the globe', (game) => { gs = 7; blip(game, 420, 0.15, 'sine', 0.04); say(game, 'Globe', T.pick(['Your finger lands in the Pacific. Again.', 'It stops on central Illinois. Suspicious.', 'Round and round. Some of these countries no longer exist.'])); }, { r: 1.1 });
  ik.box('metal', -0.4 + 5.6, 0, 0.1, 0.4 + 5.6, 1.2, 0.6, { color: '#13294b', collide: true }); ik.text('BOOK RETURN', 5.6, 1.0, 0.61, { w: 0.7, h: 0.14, bg: '#f4ead8', fg: '#13294b' });
  ik.spot('h-drop', 5.6, 1.4, 'Return the overdue book', (game, s, I) => { sfx(game, 'thud'); first(I, K + 'dr', game, 4, 'Returned it at last'); say(game, 'Book return', T.pick(['Thunk. It was due in 2019. The fine was waived; the guilt was not.', 'Thunk. Somewhere, a database sighs with relief.', 'Thunk. You feel four years lighter.'])); }, { r: 1.0 });
  ik.onUpdate((dt) => { globe.rotation.y += gs * dt; gs = Math.max(0.2, gs - dt * 1.6); });
  factPlaques(ik, H, T, C, x0 + 0.04, 1.6, HP);
  if (two) { for (let x = x0 + 3; x < x1 - 4; x += 4.2) bookStack(ik, x, D - 0.32, 3.6, T, y1); ik.sofa(0, D - 3.2, 2.2, Math.PI, { y: y1, color: accent }); ik.npc(0.3, D - 3.15, { y: y1, ry: Math.PI, pose: 'read', name: 'Reader', say: ['(whispering) Nobody ever comes up here. That is the point.'] }); }
}

// ---------------------------------------------------------------------------------------------- arts: a recital room
function arts(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: 'oak', windows: false, h: 5.5, minW: 24, minD: 20 }), { x0, x1, D, two, gz, y1 } = S, K = C.K, { accent } = T, zEnd = two ? gz : D - 4.5, zm = (3 + zEnd) / 2;
  nameSign(ik, H, T, S); lightRoom(ik, T, S, 5.5); lamps(ik, T, x0 + 6, 1, x1, zEnd, S.h, 2, 2);
  // the stage along the right-hand wall, with a curtain
  const sx = x0 + 5.2, sy = 0.44;
  ik.box('oak', x0, 0, 3, sx, sy, zEnd - 1, { color: '#d9b98c', skip: 'b' }); ik.floorZone([[x0, 3], [sx, 3], [sx, zEnd - 1], [x0, zEnd - 1]], sy);
  for (let z = 3; z < zEnd - 1; z += 0.5) ik.box('fabric', x0 + 0.02, sy, z, x0 + 0.14 + (Math.round(z * 2) % 2) * 0.06, 4.6, z + 0.5, { color: Math.round(z * 2) % 2 ? '#6e1420' : '#7a1f2b' });
  // grand piano
  const px = x0 + 2.8, pz = zm + 1.2;
  ik.box('plastic', px - 0.75, sy + 0.72, pz - 1.0, px + 0.75, sy + 1.0, pz + 0.3, { color: '#0d0d0f' }); ik.cyl('plastic', px, sy + 0.72, pz - 1.0, 0.75, 0.75, 0.28, { color: '#0d0d0f', seg: 20 }); ik.solidBox(px - 0.8, pz - 1.7, px + 0.8, pz + 0.5, sy, sy + 1.1);
  ik.box('plastic', px - 0.75, sy + 0.66, pz + 0.3, px + 0.75, sy + 0.76, pz + 0.55, { color: '#0d0d0f' }); ik.box('matte', px - 0.68, sy + 0.762, pz + 0.33, px + 0.68, sy + 0.772, pz + 0.52, { color: '#f7f5ee' });
  for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) ik.box('plastic', px - 0.65 + i * 0.066, sy + 0.772, pz + 0.33, px - 0.62 + i * 0.066, sy + 0.785, pz + 0.45, { color: '#111111' });
  for (const [dx, dz] of [[-0.65, 0.2], [0.65, 0.2], [0, -1.5]]) ik.cyl('plastic', px + dx, sy, pz + dz, 0.05, 0.04, 0.72, { color: '#0d0d0f' });
  ik.geo('plastic', new THREE.BoxGeometry(1.45, 0.03, 1.6), px, sy + 1.3, pz - 0.75, { rz: 0.35, color: '#0d0d0f' });
  ik.boxC('leather', px, sy, pz + 1.0, 0.8, 0.48, 0.36, { color: '#1b1c1f' });
  const ODE = [330, 330, 349, 392, 392, 349, 330, 294, 262, 262, 294, 330, 330, 294, 294]; let ni = 0;
  ik.spot('h-piano', px, pz + 1.1, 'Play the piano', (game, s, I) => {
    blip(game, ODE[ni], 0.5, 'triangle', 0.12); blip(game, ODE[ni] * 2, 0.35, 'sine', 0.04); ni++;
    if (ni >= ODE.length) { ni = 0; setTimeout(() => sfx(game, 'success'), 500); if (!first(I, K + 'pn', game, 12, 'Played the whole phrase')) give(game, 2, 'Encore'); return say(game, 'Bravo', 'The last note hangs in the room. Someone in the back row claps, then everyone does. It was only fifteen notes, but they were YOUR fifteen notes.', 5600); }
    if (ni === 1) say(game, 'Grand piano', 'Keep pressing E: one note at a time. You know this tune.', 2600);
  }, { r: 1.2, y: sy });
  // spotlight and a bow
  const cone = part(ik, new THREE.ConeGeometry(1.5, 5.2, 24, 1, true), '#fff2c8', { glow: 1.2, opacity: 0.16, x: x0 + 2.6, y: sy + 2.6, z: zm - 1.6 }); cone.material.side = THREE.DoubleSide; cone.material.depthWrite = false; cone.visible = false;
  const pool = part(ik, new THREE.CircleGeometry(1.5, 28), '#fff2c8', { glow: 1.1, opacity: 0.5, x: x0 + 2.6, y: sy + 0.012, z: zm - 1.6 }); pool.rotation.x = -HP; pool.visible = false; let bows = 0, lt = 0;
  const HUES = ['#fff2c8', '#ff9a6a', '#8ac6ff', '#d59aff'];
  ik.spot('h-bow', x0 + 2.6, zm - 1.6, 'Take a bow', (game, s, I) => { cone.visible = pool.visible = true; lt = 6; cone.material.color.set(HUES[bows % 4]).multiplyScalar(1.2); pool.material.color.copy(cone.material.color); bows++; sfx(game, 'whoosh'); first(I, K + 'bw', game, 6, 'Stage presence'); say(game, 'Spotlight', ['The follow-spot finds you. You bow. Four people and a custodian give you a standing ovation.', 'A second bow. Slightly deeper. The custodian whistles.', 'A third bow is pushing it. The light turns a pointed shade of blue.', 'You are now just a person bowing alone on a stage. It is still wonderful.'][Math.min(3, bows - 1)]); }, { r: 1.2, y: sy });
  // audience
  let n = 0;
  for (let x = sx + 2.2; x < Math.min(x1 - 3, sx + 10); x += 1.1) for (let z = 4; z < zEnd - 1.6; z += 0.7) { if (Math.abs(z - zm) < 0.6) continue; seat(ik, x, z, -HP, 0, accent); if (T.r() < 0.12 && n < 6) { n++; ik.npc(x, z, { ry: -HP, pose: 'sit', name: 'Audience', say: n % 2 ? ['Is it the interval yet?', 'My roommate is performing at eight. I was told there would be snacks.'] : undefined }); } }
  // the community canvas near the door
  const cv = dyn(ik, x1 - 0.03, 1.7, 3.2, 2.4, 1.6, -HP, { pw: 384, ph: 256, k: 1.0 }); ik.boxC('wood', x1 - 0.02, 0.84, 3.2, 0.05, 1.72, 2.52, { color: '#3a2a1c' });
  cv.g.fillStyle = '#f7f4ec'; cv.g.fillRect(0, 0, 384, 256); cv.up(); let strokes = 0; const pr = rng((H.seed | 0) + 99);
  ik.text('COMMUNITY CANVAS: add a stroke', x1 - 0.03, 0.7, 3.2, { w: 1.9, h: 0.16, ry: -HP, bg: '#f4f1ea', fg: '#222222' });
  const TITLES = ['"Thursday, Probably"', '"What the Squirrel Saw"', '"Group Project"', '"Corn, Deconstructed"', '"Self-Portrait at 3 a.m."'];
  ik.spot('h-paint', x1 - 1.3, 3.2, 'Add a brush stroke', (game, s, I) => {
    const g = cv.g; g.strokeStyle = ['#ff5f05', '#13294b', '#c62828', '#2e9e5b', '#f2b134', '#7a3fa0'][Math.floor(pr() * 6)]; g.lineWidth = 6 + pr() * 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(pr() * 384, pr() * 256); g.bezierCurveTo(pr() * 384, pr() * 256, pr() * 384, pr() * 256, pr() * 384, pr() * 256); g.stroke(); cv.up(); strokes++; blip(game, 500 + pr() * 400, 0.08, 'sine', 0.03);
    if (strokes % 9 === 0) { if (!first(I, K + 'pt', game, 10, 'Finished a painting')) give(game, 2, 'Another masterpiece'); say(game, 'Finished', `You step back. It is done. You title it ${TITLES[(strokes / 9) % TITLES.length | 0]}. A fresh canvas goes up.`, 5200); setTimeout(() => { g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, 384, 256); cv.up(); }, 3500); }
  }, { r: 1.3 });
  // practice rooms across the back (under the balcony when there is one)
  const pz0 = two ? gz : D - 4.5, nP = 3, pw = (x1 - x0 - (two ? 2.2 : 0)) / nP;
  S.Wl.X(pz0 + 0.1, x0, x0 + nP * pw, Array.from({ length: nP }, (_, i) => ({ x: x0 + (i + 0.5) * pw, w: 1.2 })), { y1: two ? y1 - 0.3 : 3.0 });
  for (let i = 1; i < nP; i++) S.Wl.Z(x0 + i * pw, pz0 + 0.2, D, [], { y1: two ? y1 - 0.3 : 3.0 });
  if (two) S.Wl.Z(x0 + nP * pw, pz0 + 0.2, D, [], { y1: y1 - 0.3 });
  for (let i = 0; i < nP; i++) ik.text(`PRACTICE ROOM ${i + 1}`, x0 + (i + 0.5) * pw, 2.55, pz0 - 0.02, { w: 1.5, h: 0.2, ry: Math.PI, bg: '#2b2d30', fg: '#ffffff' });
  // room 1: drums
  const dx = x0 + pw / 2, dzc = (pz0 + D) / 2 + 0.6;
  ik.cyl('plastic', dx, 0, dzc, 0.36, 0.36, 0.45, { color: '#7a1f2b', seg: 18 }); ik.cyl('matte', dx, 0.45, dzc, 0.36, 0.36, 0.01, { color: '#f4f1ea', seg: 18 }); ik.cyl('plastic', dx - 0.6, 0.5, dzc - 0.1, 0.2, 0.2, 0.18, { color: '#7a1f2b' }); ik.cyl('chrome', dx - 0.6, 0, dzc - 0.1, 0.02, 0.02, 0.5); ik.cyl('metal', dx + 0.65, 1.05, dzc, 0.26, 0.26, 0.012, { color: '#c9a35c' }); ik.cyl('chrome', dx + 0.65, 0, dzc, 0.015, 0.015, 1.05); ik.stool(dx, dzc + 0.7, { h: 0.5 });
  let hits = 0;
  ik.spot('h-drum', dx, dzc - 1.0, 'Play the drums', (game, s, I) => { hits++; const k = hits % 4; if (k === 0 || k === 2) sfx(game, 'thud'); else blip(game, 220, 0.08, 'square', 0.07); if (hits % 4 === 3) blip(game, 3000, 0.05, 'square', 0.03); if (hits === 8) { first(I, K + 'dm', game, 8, 'Kept the beat'); say(game, 'Drums', 'Boom, tak, boom-boom, tak. Someone in the next practice room knocks on the wall, in time. You are a band now.', 5000); } else if (hits === 1) say(game, 'Drums', 'Keep pressing E: kick, snare, kick, snare.', 2400); }, { r: 1.2 });
  // room 2: a cello on a stand, room 3: music stands and a metronome
  const cx2 = x0 + 1.5 * pw; ik.geo('wood', new THREE.SphereGeometry(0.3, 14, 10), cx2, 0.55, dzc, { scale: [1, 1.5, 0.35], color: '#8a4b26' }); ik.box('wood', cx2 - 0.04, 0.9, dzc - 0.03, cx2 + 0.04, 1.55, dzc + 0.03, { color: '#3a2a1c' }); ik.cyl('chrome', cx2, 0, dzc, 0.01, 0.01, 0.14);
  const CEL = [131, 147, 165, 175, 196, 220, 247, 262]; let ci = 0;
  ik.spot('h-cello', cx2, dzc - 1.0, 'Bow the cello', (game) => { blip(game, CEL[ci % 8], 0.7, 'sawtooth', 0.06); ci++; if (ci % 8 === 0) say(game, 'Cello', 'A full scale, only slightly seasick. The cello forgives you.'); }, { r: 1.2 });
  const cx3 = x0 + 2.5 * pw; ik.cyl('metal', cx3, 0, dzc, 0.015, 0.015, 1.1, { color: '#222' }); ik.geo('metal', new THREE.BoxGeometry(0.5, 0.34, 0.02), cx3, 1.2, dzc, { rx: -0.3, color: '#222222' }); ik.npc(cx3 + 0.6, dzc + 0.4, { ry: Math.PI, name: 'Music major', say: ['I have played these four bars two hundred times today. They are getting worse.', 'Practice room 3 has the good acoustics. And the bad radiator.', 'If you hear a tuba at midnight, that is just Greg.'] });
  ik.npc(sx + 1.2, 4.2, { ry: 0.8, name: 'Stage manager', say: [`Welcome to ${H.name}. The piano is tuned, the spotlight works, and nobody is using the stage until seven.`, 'Go on up. Everybody should take one bow in their life.'] });
  ik.onUpdate((dt) => { if (lt > 0) { lt -= dt; if (lt <= 0) cone.visible = pool.visible = false; } });
  factPlaques(ik, H, T, C, -3.5, 0.02, 0);
  if (two) { for (let x = x0 + 2; x < x1 - 4; x += 1.1) seat(ik, x, gz + 1.4, Math.PI, y1, accent); ik.npc(x0 + 4.2, gz + 1.4, { y: y1, ry: Math.PI, pose: 'sit', name: 'Balcony regular', say: ['Best seat in the house. You can see the whole stage and nobody can see you eating.'] }); }
}

// ---------------------------------------------------------------------------------------------- admin: take a number
function admin(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: T.old ? T.floor : 'carpet', floorC: T.old ? undefined : '#6f7a86', wains: true, h: 4.2, minW: 24, minD: 20 }), { x0, x1, D, two, gz, y1 } = S, K = C.K, { accent } = T, zw = Math.min(11, (two ? gz : D) - 5);
  nameSign(ik, H, T, S); lightRoom(ik, T, S, 6); lamps(ik, T, x0, 1, x1, two ? gz : D, S.h, 3, 2, { panel: true });
  // reception
  ik.counter(0, 5.2, 3.2, 0, { body: 'wood', bodyColor: T.wood, top: 'marble', register: false }); ik.text((H.dept || 'RECEPTION').toUpperCase(), 0, 0.6, 4.86, { w: 2.2, h: 0.24, ry: Math.PI, bg: accent, fg: '#ffffff' });
  ik.npc(0, 5.95, { ry: Math.PI, pose: 'serve', name: 'Receptionist', say: ['Take a number from the red dispenser, please, and have a seat.', 'The windows are down the hall on your right. They are serving... let me see... not you yet.', H.facts[0] || 'If this is about a hold on your account: yes, everyone has one.'] });
  ik.cyl('metal', 0.9, 1.05, 5.1, 0.06, 0.07, 0.03, { color: '#c9a35c' }); ik.geo('metal', new THREE.SphereGeometry(0.05, 10, 6, 0, 7, 0, 1.6), 0.9, 1.08, 5.1, { color: '#c9a35c' });
  ik.spot('h-bell', 0.9, 4.3, 'Ring the desk bell', (game) => { bell(game, 1568, 0.25); say(game, 'Ding', T.pick(['The receptionist is standing right there. She looks at the bell. She looks at you.', '"Yes?" "...Nothing. I just wanted to ring it." "Everyone does."', 'A clear, satisfying ding.'])); }, { r: 0.9 });
  // the windows: a counter wall on the right, clerks behind it
  const wxs = [x0 + 2.2, x0 + 4.8, x0 + 7.4];
  S.Wl.X(zw, x0, x0 + 9.2, wxs.map(x => ({ x, w: 1.5, y0: 1.05, y1: 2.2, glass: 'glass' })), { y1: S.two ? y1 - 0.3 : S.h });
  S.Wl.Z(x0 + 9.2, zw, zw + 3.2, [], { y1: 2.4 });
  wxs.forEach((x, i) => { ik.box('wood', x - 0.85, 1.0, zw - 0.3, x + 0.85, 1.05, zw + 0.3, { color: '#3a2a1c' }); ik.text(`WINDOW ${i + 1}`, x, 2.5, zw - 0.11, { w: 1.1, h: 0.24, ry: Math.PI, bg: '#13294b', fg: '#ffffff' }); ik.npc(x, zw + 0.8, { ry: Math.PI, pose: 'serve' }); });
  const disp = dyn(ik, x0 + 4.8, 3.1, zw - 0.12, 2.4, 0.6, Math.PI, { pw: 384, ph: 96, k: 1.3 });
  const q = { serving: 40 + ((H.seed | 0) % 30), mine: 0, t: 0, stage: 0 };
  const drawQ = () => { const g = disp.g; g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 384, 96); g.fillStyle = '#ff3b30'; g.font = '800 44px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`NOW SERVING  ${q.serving}`, 192, 50); disp.up(); };
  drawQ();
  ik.boxC('plastic', 2.4, 0, 2.0, 0.3, 1.1, 0.3, { color: '#c62828', collide: true }); ik.text('TAKE A NUMBER', 2.4, 1.25, 2.0, { w: 0.6, h: 0.14, ry: Math.PI, bg: '#f4f1ea', fg: '#c62828' });
  ik.spot('h-num', 2.4, 1.2, 'Take a number', (game) => { if (q.mine && q.serving < q.mine) return say(game, 'Ticket', `You already hold number ${q.mine}. They are on ${q.serving}. Patience.`); if (q.mine) return say(game, 'Ticket', `Your number ${q.mine} has been called. Go to Window 2 before they give up on you.`); q.mine = q.serving + 3; q.stage = 0; sfx(game, 'tick'); say(game, 'Ticket', `Number ${q.mine}. Now serving ${q.serving}. Have a seat; it will not be long. (It will be about ten seconds.)`, 4600); }, { r: 1.0 });
  const NEED = [1, 2, 0, 2, 1];   // which window each stage wants (0-based)
  const LINE = ['"You need Form 27-B, stamped by Window 3. Next!"', '"I can stamp it. Once Window 1 has initialed it."', '"Initialed. Take it back to Window 3."', 'STAMP. "There. Window 2 will file it."', ''];
  wxs.forEach((x, i) => ik.spot('h-win' + i, x, zw - 1.0, `Go up to Window ${i + 1}`, (game, s, I) => {
    if (!q.mine) return say(game, `Window ${i + 1}`, '"Do you have a number? Please take a number."');
    if (q.serving < q.mine) return say(game, `Window ${i + 1}`, `"We are serving ${q.serving}. You are ${q.mine}. Please have a seat."`);
    if (NEED[q.stage] !== i) return say(game, `Window ${i + 1}`, `"That would be Window ${NEED[q.stage] + 1}."`);
    if (q.stage < 4) { if (q.stage === 3) sfx(game, 'thud'); else blip(game, 700, 0.06, 'square', 0.04); say(game, `Window ${i + 1}`, LINE[q.stage], 4200); q.stage++; return; }
    q.stage = 0; q.mine = 0; sfx(game, 'success'); if (!first(I, K + 'frm', game, 15, 'Paperwork champion')) give(game, 3, 'Filed'); say(game, 'Filed!', '"Your form has been filed. It will be processed in six to eight business semesters." You have beaten the system.', 6000);
  }, { r: 1.0 }));
  // waiting chairs, people, a suggestion box
  let n = 0; for (let x = 3.2; x < x1 - 2.6; x += 0.62) for (const z of [7.2, 8.6]) { ik.chair(x, z, Math.PI, { color: accent, mat: 'fabric' }); if (T.r() < 0.25 && n < 5) { n++; ik.npc(x, z, { ry: Math.PI, pose: n % 2 ? 'sit' : 'read', name: 'Waiting', say: n === 1 ? ['I have number 12. They were on 11 when I sat down. That was Tuesday.', 'Window 3 sent me to Window 1. Window 1 sent me to Window 3. I live here now.'] : undefined }); } }
  ik.boxC('wood', -3.2, 0, 1.2, 0.4, 1.0, 0.4, { color: T.wood, collide: true }); ik.text('SUGGESTIONS', -3.2, 0.8, 1.41, { w: 0.38, h: 0.1, bg: '#f4f1ea', fg: '#222' });
  const SUG = ['"More windows. Or fewer forms. Either."', '"Please make the 27-B shorter than the 27-A."', '"The pen on the chain has been out of ink since spring."', '"A second chair with arms." (unsigned)'];
  let sg = 0; ik.spot('h-sug', -3.2, 2.0, 'Read the suggestion box', (game, s, I) => { say(game, 'Suggestion box', `You fish one out: ${SUG[sg++ % SUG.length]}`); first(I, K + 'sg', game, 3, 'Nosy'); }, { r: 1.0 });
  // cubicles behind the windows
  for (let x = x0 + 1.6; x < x0 + 8.4; x += 2.4) { ik.desk(x, zw + 2.9, 0, {}); ik.box('fabric', x - 1.15, 0, zw + 2.2, x - 1.1, 1.35, zw + 3.6, { color: '#8a8f96' }); if (T.r() < 0.7) ik.npc(x, zw + 2.7, { ry: 0, pose: 'type' }); }
  ik.plant(x1 - 0.7, 0.7); ik.plant(-2.2, 0.55);
  ik.onUpdate((dt, t, game) => { q.t += dt; if (q.t > 3.4) { q.t = 0; if (!q.mine || q.serving < q.mine) { q.serving++; drawQ(); blip(game, 880, 0.1, 'sine', 0.03); if (q.mine && q.serving === q.mine) game.hud.toast(`Now serving ${q.mine}`, 'That is you. Go up to Window 2.', 4200); } } });
  factPlaques(ik, H, T, C, x0 + 0.04, 1.6, HP);
  if (two) { for (let x = x0 + 2; x < x1 - 4; x += 3.2) { ik.desk(x, D - 1.6, 0, { y: y1 }); } ik.npc(x0 + 2, D - 1.8, { y: y1, ry: 0, pose: 'type', name: 'Administrator', say: ['If you have made it up here, you either work here or you are very lost.', 'The form you want is downstairs. The form you NEED does not exist yet.'] }); }
}

// ---------------------------------------------------------------------------------------------- health: a clinic
function health(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: 'tile', floorC: '#d9dde0', h: 3.8, minW: 22, maxW: 28, minD: 18, maxD: 24, wallC: '#eef3f2' }), { x0, x1, D, two, gz, y1 } = S, K = C.K, zb = D, zw = Math.min(9.5, (two ? gz : D) - 4.5);
  nameSign(ik, H, T, S, two ? undefined : 3.2); lightRoom(ik, T, S, 6); lamps(ik, T, x0, 1, x1, two ? gz : D, S.h, 3, 2, { panel: true });
  ik.counter(-3.5, 4.2, 3.0, 0, { body: 'plastic', bodyColor: '#e9ecee', top: 'marble', register: false }); ik.text('CHECK IN', -3.5, 0.6, 3.86, { w: 1.4, h: 0.24, ry: Math.PI, bg: '#1f6f78', fg: '#ffffff' });
  ik.npc(-3.5, 4.95, { ry: Math.PI, pose: 'serve', name: 'Front desk', say: ['Name and UIN? The nurse will call you. Help yourself to hand sanitizer.', 'Flu shots are free today in bay 3. You get a sticker.', 'No, "finals" is not a diagnosis. I am sorry.'] });
  let n = 0; for (let x = 1.6; x < x1 - 1; x += 0.65) for (const z of [3.2, 5.0]) { ik.chair(x, z, z < 4 ? 0 : Math.PI, { color: '#1f6f78', mat: 'fabric' }); if (T.r() < 0.22 && n < 4) { n++; ik.npc(x, z, { ry: z < 4 ? 0 : Math.PI, pose: n % 2 ? 'read' : 'sit', name: 'Patient', say: n === 1 ? ['I looked up my symptoms. It is either a cold or I have been cursed.', 'I am only here for the free sticker.'] : undefined }); } }
  ik.cyl('plastic', 1.2, 0, 1.0, 0.12, 0.14, 1.0, { color: '#e9ecee' }); ik.boxC('plastic', 1.2, 1.0, 1.0, 0.16, 0.24, 0.12, { color: '#1f6f78' });
  ik.spot('h-san', 1.2, 1.7, 'Use the hand sanitizer', (game) => { blip(game, 1500, 0.05, 'sine', 0.03); say(game, 'Squirt', T.pick(['Far too much comes out. You rub your hands together for the next five minutes.', 'It finds the paper cut you did not know you had.', 'Clean hands. You are a public health hero.'])); }, { r: 0.9 });
  // three exam bays behind a partition
  const bw = (x1 - x0) / 3;
  S.Wl.X(zw, x0, x1, [0, 1, 2].map(i => ({ x: x0 + (i + 0.5) * bw, w: 1.4 })), { y1: two ? y1 - 0.3 : S.h, color: '#e3ecea' });
  for (let i = 1; i < 3; i++) S.Wl.Z(x0 + i * bw, zw, zb, [], { y1: two ? y1 - 0.3 : S.h, color: '#e3ecea' });
  ['EYE EXAM', 'WEIGH-IN', 'NURSE'].forEach((t, i) => ik.text(`BAY ${i + 1}: ${t}`, x0 + (i + 0.5) * bw, 2.6, zw - 0.11, { w: 1.8, h: 0.22, ry: Math.PI, bg: '#1f6f78', fg: '#ffffff' }));
  // bay 1: the eye chart
  const ex = x0 + 0.5 * bw; const ROWS = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D', 'I L L I N I'];
  sign(ik, ex, 1.75, zb - 0.02, 0.9, 1.4, Math.PI, (g, w, h) => { g.fillStyle = '#111'; g.textAlign = 'center'; ROWS.forEach((t, i) => { g.font = `800 ${h * (0.15 - i * 0.016)}px Georgia, serif`; g.fillText(t, w / 2, h * (0.1 + i * 0.118)); }); g.fillStyle = '#2e9e5b'; g.fillRect(w * 0.1, h * 0.865, w * 0.8, 3); }, { bg: '#fbfbf7', px: 384 });
  let er = 0;
  ik.spot('h-eye', ex, zw + 1.4, 'Read the eye chart', (game, s, I) => { const rdn = ROWS[er]; blip(game, 500 + er * 50, 0.06, 'sine', 0.03); er++; if (er >= ROWS.length) { er = 0; if (!first(I, K + 'ey', game, 10, '20/20')) give(game, 1, 'Still 20/20'); return say(game, 'Line 8', '"I... L... L... I... N... I." Perfect. The optometrist writes "20/20, suspiciously loyal".', 5200); } say(game, `Line ${er}`, `"${rdn.split(' ').join('... ')}." ${er > 5 ? 'It is getting small. You squint with dignity.' : 'Easy.'}`, 2600); }, { r: 1.3 });
  ik.box('leather', ex + 1.6, 0.5, zb - 2.2, ex + 2.3, 0.62, zb - 0.4, { color: '#2b6cb0' }); ik.box('steel', ex + 1.65, 0, zb - 2.15, ex + 2.25, 0.5, zb - 0.45, { color: '#c9ced3', collide: true }); ik.stool(ex - 1.4, zb - 1.0, { h: 0.5 });
  for (let i = 0; i < 3; i++) { const cxb = x0 + (i + 0.5) * bw; ik.box('plastic', cxb - bw / 2 + 0.3, 0, zw + 0.3, cxb - bw / 2 + 0.8, 0.9, zw + 1.5, { color: '#e9ecee', collide: true }); ik.box('steel', cxb - bw / 2 + 0.28, 0.9, zw + 0.28, cxb - bw / 2 + 0.82, 0.93, zw + 1.52, { color: '#c9ced3' }); ik.cyl('glass', cxb - bw / 2 + 0.55, 0.93, zw + 0.6, 0.06, 0.06, 0.16, { seg: 10 }); ik.boxC('plastic', cxb - bw / 2 + 0.55, 0.93, zw + 1.1, 0.2, 0.1, 0.2, { color: '#7fb8d8' }); }
  ik.poster(x0 + 1.5 * bw + 1.4, 1.8, zb - 0.02, 0.8, 1.1, Math.PI, { title: 'EAT A VEGETABLE', sub: 'Pizza sauce does not count', colors: ['#2e9e5b', '#f4ead8', '#ffffff'] });
  // bay 2: the scale
  const wx = x0 + 1.5 * bw, wz = zb - 1.6;
  ik.box('steel', wx - 0.3, 0, wz - 0.3, wx + 0.3, 0.08, wz + 0.3, { color: '#8a8f96' }); ik.floorZone([[wx - 0.3, wz - 0.3], [wx + 0.3, wz - 0.3], [wx + 0.3, wz + 0.3], [wx - 0.3, wz + 0.3]], 0.08); ik.box('steel', wx - 0.03, 0, wz + 0.3, wx + 0.03, 1.4, wz + 0.36, { color: '#8a8f96' });
  const sc = dyn(ik, wx, 1.5, wz + 0.29, 0.5, 0.22, Math.PI, { pw: 256, ph: 112, k: 1.3 });
  const drawS = (t) => { const g = sc.g; g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#58e08a'; g.font = '800 50px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 58); sc.up(); }; drawS('0.0');
  ik.spot('h-scale', wx, wz - 0.5, 'Step on the scale', (game, s, I) => { const pts = (game.fun && game.fun.s && game.fun.s.pts) || 0, kg = (pts * 0.004).toFixed(1); drawS(`${kg} kg`); blip(game, 660, 0.1, 'square', 0.04); first(I, K + 'wt', game, 4, 'Weighed in'); say(game, 'Scale', `The display ignores you entirely and weighs your acorns: ${pts} acorns, ${kg} kg. ${pts > 500 ? 'The nurse suggests a wheelbarrow.' : 'Light enough to carry. For now.'}`, 5200); }, { r: 1.0 });
  // bay 3: reflex test and the flu shot
  const nx = x0 + 2.5 * bw, nz = zb - 1.4;
  ik.box('leather', nx - 0.4, 0.5, nz - 0.9, nx + 0.4, 0.62, nz + 0.9, { color: '#2b6cb0' }); ik.box('steel', nx - 0.36, 0, nz - 0.85, nx + 0.36, 0.5, nz + 0.85, { color: '#c9ced3', collide: true });
  const lamp = part(ik, new THREE.SphereGeometry(0.09, 12, 8), '#552222', { glow: 1.0, x: nx - 0.9, y: 1.7, z: zb - 0.12 }); ik.boxC('plastic', nx - 0.9, 1.5, zb - 0.1, 0.3, 0.4, 0.1, { color: '#2b2d30' });
  const rf = { t: -1, go: 0, at: 0 };
  ik.spot('h-reflex', nx - 0.9, nz - 0.6, 'Test your reflexes', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (rf.t < 0) { rf.t = 0; rf.go = 1.5 + T.r() * 2.5; rf.at = 0; lamp.material.color.set('#aa2222').multiplyScalar(1.5); label(it, 'h-reflex', 'Press when the lamp turns green!'); return say(game, 'Reflex test', 'Watch the lamp. Press E the instant it turns green. Not before.', 3000); }
    label(it, 'h-reflex', 'Test your reflexes'); lamp.material.color.set('#552222');
    if (!rf.at) { rf.t = -1; return say(game, 'Too soon', 'You pressed on red. The nurse writes "optimistic".'); }
    const ms = Math.round(performance.now() - rf.at); rf.t = -1;
    if (ms < 450) { sfx(game, 'success'); if (!first(I, K + 'rf', game, 10, 'Quick reflexes')) give(game, 2, 'Reflexes'); }
    say(game, `${ms} ms`, ms < 250 ? 'Cat-like. The nurse checks whether you are part squirrel.' : ms < 450 ? 'Quick. Entirely adequate for dodging bikes on the Quad.' : 'Leisurely. Perhaps do not take up goalkeeping.');
  }, { r: 1.2 });
  ik.npc(nx + 1.2, nz - 0.4, { ry: -2.2, name: 'Nurse', say: ['Sleeve up. Look at the poster of the kitten. Done. See? You did not even notice.', 'Drink water, sleep eight hours, and no, energy drinks are not a food group.'] });
  ik.spot('h-shot', nx + 0.4, nz - 1.3, 'Get your flu shot', (game, s, I) => { blip(game, 1200, 0.04, 'sine', 0.04); if (first(I, K + 'fs', game, 8, 'Got the flu shot')) return say(game, 'Flu shot', 'A tiny pinch. You get an orange sticker that says "I GOT MY SHOT" and wear it like a medal.', 5000); say(game, 'Flu shot', 'You are already vaccinated. The nurse gives you a second sticker anyway, because you asked nicely.'); }, { r: 1.0 });
  ik.onUpdate((dt) => { if (rf.t >= 0) { rf.t += dt; if (!rf.at && rf.t >= rf.go) { rf.at = performance.now(); lamp.material.color.set('#22ff66').multiplyScalar(2.4); } if (rf.t > 12) { rf.t = -1; lamp.material.color.set('#552222'); } } });
  ik.plant(x1 - 0.7, 0.7); ik.poster(x1 - 0.02, 1.8, 3.4, 0.8, 1.1, -HP, { title: 'WASH YOUR HANDS', sub: '20 seconds. Sing the fight song.', colors: ['#1f6f78', '#f4ead8', '#ffffff'] });
  factPlaques(ik, H, T, C, x0 + 0.02, 1.6, HP);
  if (two) { ik.sofa(0, D - 1.2, 2.2, Math.PI, { y: y1, color: '#1f6f78' }); ik.npc(0.3, D - 1.15, { y: y1, ry: Math.PI, pose: 'read', name: 'Counselor', say: ['The quiet room is up here. Sit as long as you like. Nobody will ask you about your thesis.'] }); ik.plant(x0 + 0.8, D - 0.8, { y: y1 }); }
}

// ---------------------------------------------------------------------------------------------- gym
function gym(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: 'oak', floorC: '#e3c79a', h: 7.5, minW: 24, minD: 22 }), { x0, x1, D, two, gz, y1 } = S, K = C.K, zb = two ? gz : D, zm = (2.5 + zb) / 2;
  nameSign(ik, H, T, S); lightRoom(ik, T, S, 7); lamps(ik, T, x0, 1, x1, zb, S.h, 3, 2, { panel: true, w: 1.8 });
  // court lines and the hoop on the right-hand wall
  const ln = (xa, za, xb, zbb) => ik.box('paint', xa, 0.003, za, xb, 0.007, zbb, { color: '#13294b' });
  ln(x0 + 1, 2.4, x0 + 1.08, zb - 1); ln(x0 + 6.8, zm - 1.8, x0 + 6.88, zm + 1.8); ln(x0 + 1, zm - 1.8, x0 + 6.8, zm - 1.72); ln(x0 + 1, zm + 1.72, x0 + 6.8, zm + 1.8);
  ik.geo('paint', new THREE.TorusGeometry(1.8, 0.045, 4, 44), x0 + 6.8, 0.006, zm, { rx: HP, color: '#13294b' }); ik.box('paint', x0 + 1.08, 0.002, zm - 1.72, x0 + 6.8, 0.005, zm + 1.72, { color: '#ff5f05' });
  ln(x0 + 1, 2.4, x1 - 1, 2.48); ln(x0 + 1, zb - 1.08, x1 - 1, zb - 1); ln(x1 - 1.08, 2.4, x1 - 1, zb - 1); ik.geo('paint', new THREE.TorusGeometry(1.8, 0.045, 4, 44), 0, 0.006, zm, { rx: HP, color: '#13294b' });
  ['I-L-L', 'I-N-I', 'FIGHTING ILLINI', 'INTRAMURAL CHAMPS'].forEach((t, i) => ik.text(t, x0 + (i + 0.5) * (x1 - x0) / 4, two ? 6.2 : 5.6, D - 0.02, { w: Math.min(3.4, (x1 - x0) / 4 - 0.6), h: 0.9, ry: Math.PI, bg: i % 2 ? '#13294b' : '#ff5f05', fg: '#ffffff' }));
  for (let i = 0; i < 6; i++) ik.geo('matte', new THREE.SphereGeometry(0.12, 10, 8), x0 + 9 + (i % 3) * 0.28, 0.5 + Math.floor(i / 3) * 0.3, 2.9, { color: '#d9671e' }); ik.box('steel', x0 + 8.8, 0, 2.75, x0 + 9.8, 0.38, 3.05, { color: '#2b2d30', collide: true });
  if (!two) for (let i = 0; i < 3; i++) { ik.box('wood', x1 - 1.0 - i * 0.0 - (2 - i) * 0.6 - 0.6, 0, 11, x1 - 0.1, 0.35 + i * 0.35, zb - 2, { color: '#c9a36d', skip: 'b' }); } if (!two) ik.solidBox(x1 - 2.8, 11, x1 - 0.1, zb - 2, 0, 1.4);
  const hx = x0 + 1.6, hy = 3.05;
  ik.box('plastic', x0 + 1.18, 2.9, zm - 0.9, x0 + 1.22, 3.95, zm + 0.9, { color: '#f4f4f0' }); ik.box('plastic', x0 + 1.225, 3.0, zm - 0.3, x0 + 1.23, 3.45, zm + 0.3, { color: '#ff5f05' }); ik.box('steel', x0 + 0.02, 3.3, zm - 0.06, x0 + 1.18, 3.42, zm + 0.06, { color: '#2b2d30' });
  ik.geo('metal', new THREE.TorusGeometry(0.23, 0.014, 6, 24), hx, hy, zm, { rx: HP, color: '#ff5f05' }); ik.geo('matte', new THREE.CylinderGeometry(0.23, 0.14, 0.4, 12, 1, true), hx, hy - 0.2, zm, { color: '#f4f4f0' });
  const ball = part(ik, new THREE.SphereGeometry(0.12, 14, 10), '#d9671e', { rough: 0.8, x: x0 + 6.8, y: 0.12, z: zm });
  const mt = dyn(ik, x0 + 0.03, 2.2, zm + 2.6, 0.5, 2.2, HP, { pw: 64, ph: 256, k: 1.3 }), sb = dyn(ik, x0 + 0.03, 4.9, zm, 3.2, 1.0, HP, { pw: 384, ph: 120, k: 1.3 });
  const g1 = { made: 0, shots: 0, streak: 0, best: 0, ph: 'idle', t: 0, m: 0, ok: false };
  const drawSB = () => { const g = sb.g; g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 384, 120); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb000'; g.font = '800 22px system-ui'; g.fillText('FREE THROWS', 192, 20); g.fillStyle = '#ff3b30'; g.font = '800 54px ui-monospace, Menlo, monospace'; g.fillText(`${g1.made} / ${g1.shots}`, 120, 76); g.fillStyle = '#58e08a'; g.font = '800 26px system-ui'; g.fillText(`STREAK ${g1.streak}`, 290, 62); g.fillStyle = '#9aa0a6'; g.font = '700 18px system-ui'; g.fillText(`BEST ${g1.best}`, 290, 94); sb.up(); };
  const drawM = () => { const g = mt.g; g.fillStyle = '#16181c'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#c62828'; g.fillRect(8, 8, 48, 240); g.fillStyle = '#f2b134'; g.fillRect(8, 78, 48, 100); g.fillStyle = '#2e9e5b'; g.fillRect(8, 108, 48, 40); if (g1.ph === 'meter') { g.fillStyle = '#ffffff'; g.fillRect(2, 248 - g1.m * 240 - 4, 60, 8); } mt.up(); };
  drawSB(); drawM();
  ik.spot('h-shoot', x0 + 6.8, zm, 'Shoot a free throw', (game, s, I) => {
    const it = I.inside && I.inside.it;
    if (g1.ph === 'idle') { g1.ph = 'meter'; g1.t = 0; label(it, 'h-shoot', 'Release!'); if (!g1.shots) say(game, 'Free throw', 'Watch the meter on the wall by the hoop. Press E when the bar is in the green.', 3600); return; }
    if (g1.ph !== 'meter') return;
    const off = Math.abs(g1.m - 0.5); g1.ok = off < 0.085; g1.close = off < 0.2; g1.ph = 'fly'; g1.t = 0; g1.I = I; g1.game = game; label(it, 'h-shoot', 'Shoot a free throw'); sfx(game, 'whoosh');
  }, { r: 1.3 });
  // speed bag and pull-up bar on the left
  const bx = x1 - (two ? 3.2 : 1.6), bz = 4.2;
  ik.box('steel', bx - 0.4, 2.2, bz - 0.4, bx + 0.4, 2.26, bz + 0.4, { color: '#2b2d30' }); ik.cyl('steel', bx + 0.45, 0, bz, 0.04, 0.04, 2.26, { color: '#2b2d30' });
  const bag = new THREE.Group(); bag.position.set(bx, 2.2, bz); ik.root.add(bag); part(ik, new THREE.SphereGeometry(0.16, 12, 10), '#7a1f2b', { parent: bag, y: -0.32 }).scale.set(1, 1.5, 1);
  const sp = { t: -1, n: 0, v: 0, best: 0 };
  ik.spot('h-bag', bx - 0.9, bz, 'Hit the speed bag', (game, s, I) => { sp.v = 14; blip(game, 160, 0.05, 'square', 0.08); if (sp.t < 0) { sp.t = 0; sp.n = 1; sp.I = I; return say(game, 'Speed bag', 'Five seconds. Press E as fast as you can!', 2000); } sp.n++; }, { r: 1.2 });
  const ux = x1 - (two ? 3.2 : 1.6), uz = 8.2;
  for (const dz of [-0.7, 0.7]) ik.cyl('steel', ux, 0, uz + dz, 0.04, 0.04, 2.5, { color: '#2b2d30' }); ik.tube('chrome', [ux, 2.45, uz - 0.7], [ux, 2.45, uz + 0.7], 0.02);
  let pu = 0;
  ik.spot('h-pull', ux - 0.9, uz, 'Do a pull-up', (game, s, I) => { pu++; blip(game, 300 + pu * 40, 0.12, 'triangle', 0.05); if (game.player) game.player.vy = 3.2; if (pu >= 10) { pu = 0; sfx(game, 'success'); if (!first(I, K + 'pu', game, 10, 'Ten pull-ups')) give(game, 2, 'Ten more'); return say(game, 'TEN', 'Ten clean pull-ups. Your arms file a formal complaint. A stranger says "nice set".'); } say(game, `${pu}`, pu < 4 ? 'Easy.' : pu < 8 ? 'The bar is getting further away.' : 'One... more...', 1300); }, { r: 1.2 });
  ik.npc(0, zm, { pose: 'walk', path: [[x0 + 9, 3.5], [x1 - 5, 3.5], [x1 - 5, zb - 2], [x0 + 9, zb - 2]], speed: 2.4 });
  ik.npc(x0 + 5.2, zm + 3.2, { ry: -2.2, name: 'Rec regular', say: ['Green on the meter. Do not think. Thinking is how you brick it.', 'Three in a row and the gym goes quiet. Five and you are a legend until dinner.', H.facts[0] || 'This floor has more dead spots than my phone plan.'] }); ik.npc(x0 + 8.6, zm - 3.0, { ry: -1.2 });
  ik.onUpdate((dt, t, game, it) => {
    if (g1.ph === 'meter') { g1.t += dt; g1.m = 0.5 + 0.5 * Math.sin(g1.t * 4.2 - HP); drawM(); if (g1.t > 12) { g1.ph = 'idle'; label(it, 'h-shoot', 'Shoot a free throw'); drawM(); } }
    else if (g1.ph === 'fly') { g1.t += dt; const u = Math.min(1, g1.t / 1.05), sx = x0 + 6.8, tx = g1.ok ? hx : hx + (g1.close ? 0.26 : 0.8), y0 = 2.0; ball.position.set(sx + (tx - sx) * u, y0 + (hy + 0.05 - y0) * u + 2.2 * 4 * u * (1 - u) * 0.5, zm + (g1.ok ? 0 : (g1.close ? 0.08 : 0.5) * u)); ball.rotation.z -= dt * 9;
      if (u >= 1) { g1.ph = 'drop'; g1.t = 0; g1.shots++; const game2 = g1.game, I = g1.I; if (g1.ok) { g1.made++; g1.streak++; g1.best = Math.max(g1.best, g1.streak); blip(game2, 1320, 0.12, 'sine', 0.06); give(game2, 1, 'Swish'); if (g1.streak === 3) { if (!first(I, K + 'ft', game2, 15, 'Three in a row')) give(game2, 3, 'Hot hand'); sfx(game2, 'success'); game2.hud.toast('THREE IN A ROW', 'Nothing but net, three times. The whole gym pretends not to be watching.', 4600); } else game2.hud.toast('Swish', ['Nothing but net.', 'Wet.', 'The net barely moves.'][g1.made % 3], 1800); } else { g1.streak = 0; sfx(game2, 'thud'); game2.hud.toast(g1.close ? 'Rim out' : 'Brick', g1.close ? 'In, around, and out. Cruel.' : 'It hits the backboard like a dropped textbook.', 1800); } drawSB(); } }
    else if (g1.ph === 'drop') { g1.t += dt; ball.position.y = Math.max(0.12, ball.position.y - dt * (3 + g1.t * 9)); if (!g1.ok) ball.position.x += dt * 1.5; if (g1.t > 1.1) { g1.ph = 'idle'; ball.position.set(x0 + 6.8, 0.12, zm); } }
    bag.rotation.z = Math.sin(t * 22) * Math.min(1, sp.v / 10) * 0.9; sp.v = Math.max(0, sp.v - dt * 14);
    if (sp.t >= 0) { sp.t += dt; if (sp.t >= 5) { sp.t = -1; const nH = sp.n; sp.best = Math.max(sp.best, nH); if (nH >= 12) { if (!first(sp.I, K + 'sp', game, 10, 'Speed bag flurry')) give(game, 2, 'Flurry'); sfx(game, 'success'); } game.hud.toast('Speed bag', `${nH} hits in five seconds. ${nH >= 20 ? 'The bag files for a restraining order.' : nH >= 12 ? 'A proper rattle. Best today: ' + sp.best + '.' : 'A gentle pat. Try pressing E faster.'}`, 4200); } }
  });
  factPlaques(ik, H, T, C, x0 + 0.02 + 0, 1.6, HP);
  if (two) { ik.box('paint', x0 + 0.5, y1 + 0.003, gz + 1.2, x1 - 2.4, y1 + 0.007, gz + 1.28, { color: '#ff5f05' }); ik.npc(0, D - 2, { y: y1, pose: 'walk', path: [[x0 + 1.5, D - 1.2], [x1 - 3.4, D - 1.2], [x1 - 3.4, D - 3.6], [x0 + 1.5, D - 3.6]], speed: 2.6 }); ik.sofa(x0 + 3, gz + 0.9, 2.0, 0, { y: y1, color: T.accent, collide: false }); }
}

// ---------------------------------------------------------------------------------------------- chapel
function chapel(ik, H, T, C) {
  const S = greatRoom(ik, H, T, { floor: T.old ? 'oak' : 'terrazzo', windows: false, h: 8, minW: 20, maxW: 26, minD: 22, wallC: '#ece3d0' }), { x0, x1, D, two, gz, y1 } = S, K = C.K, zb = two ? gz : D, zm = (3 + zb) / 2;
  ik.ambient = { sky: '#ffe2b8', ground: '#5a4a3a', k: 0.5, env: 0.4 }; ik.keyK = 0.12;
  ik.light(x0 + 3, 3.4, zm, { color: '#ffd9a0', k: 6, dist: 15 }); ik.light(0, 4, zm, { color: '#ffe2b8', k: 6, dist: 18 }); ik.light(x1 - 4, 3.6, 4, { color: '#ffd9a0', k: 4, dist: 14 }); if (two) ik.light(0, y1 + 2.4, D - 2.6, { color: '#ffd9a0', k: 5, dist: 12 });
  for (let z = 4; z < zb; z += 4.5) for (const x of [-3.5, 3.5]) ik.pendant(x, S.h, z, { drop: 3.2, r: 0.3, shade: '#3a2a1c', bulb: '#ffd08a', k: 4 });
  // chancel on the right: a step up, a table, a lectern, three stained glass lancets
  const sx = x0 + 4.2;
  ik.box('marble', x0, 0, 3.5, sx, 0.3, zb - 1.5, { color: '#e9e2d2', skip: 'b' }); ik.floorZone([[x0, 3.5], [sx, 3.5], [sx, zb - 1.5], [x0, zb - 1.5]], 0.3);
  ik.box('wood', x0 + 1.0, 0.3, zm - 1.1, x0 + 1.9, 1.25, zm + 1.1, { color: T.wood, collide: [0.3, 1.3] }); ik.box('fabric', x0 + 0.95, 1.25, zm - 1.15, x0 + 1.95, 1.27, zm + 1.15, { color: '#f4f1ea' });
  ik.box('wood', sx - 1.0, 0.3, zm + 2.2, sx - 0.5, 1.4, zm + 2.8, { color: T.wood, collide: [0.3, 1.5] });
  const glass = (z, k) => sign(ik, x0 + 0.02, 4.0, z, 1.3, 4.2, HP, (g, w, h) => {
    const rr = rng(k * 733 + (H.seed | 0)), cs = ['#c62828', '#1f4fbf', '#f2b134', '#2e9e5b', '#7a3fa0', '#ff5f05', '#13294b', '#e8d44a'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 5; x++) { g.fillStyle = cs[Math.floor(rr() * cs.length)]; g.fillRect(x * w / 5 + 2, y * h / 16 + 2, w / 5 - 4, h / 16 - 4); }
    g.fillStyle = '#ffdf7a'; g.beginPath(); g.arc(w / 2, h * 0.28, w * 0.3, 0, 7); g.fill(); g.fillStyle = k === 1 ? '#ff5f05' : '#f4f1ea'; g.beginPath(); g.arc(w / 2, h * 0.28, w * 0.17, 0, 7); g.fill();
    g.fillStyle = '#1b1208'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, h * 0.14); g.quadraticCurveTo(w * 0.05, h * 0.02, w / 2, 0); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h * 0.14); g.quadraticCurveTo(w * 0.95, h * 0.02, w / 2, 0); g.fill();
  }, { bg: '#1b1208', px: 384, glow: 1.5 });
  glass(zm - 2.2, 0); glass(zm, 1); glass(zm + 2.2, 2);
  // pews facing the chancel, an aisle down the middle
  let n = 0;
  for (let x = sx + 2.2; x < x1 - (two ? 3.2 : 1.6); x += 1.25) for (const [za, zc] of [[4, zm - 0.9], [zm + 0.9, zb - 2]]) {
    if (zc - za < 1.2) continue;
    ik.box('wood', x - 0.22, 0.4, za, x + 0.22, 0.46, zc, { color: T.wood }); ik.box('wood', x + 0.18, 0, za, x + 0.24, 0.95, zc, { color: T.wood }); ik.box('wood', x - 0.22, 0, za, x + 0.24, 0.4, za + 0.06, { color: T.wood }); ik.box('wood', x - 0.22, 0, zc - 0.06, x + 0.24, 0.4, zc, { color: T.wood }); ik.solidBox(x - 0.22, za, x + 0.26, zc, 0, 0.95);
    if (T.r() < 0.3 && n < 4) { n++; ik.npc(x, (za + zc) / 2 + (n % 2 ? 0.5 : -0.4), { ry: -HP, pose: 'sit', name: 'Visitor', say: n === 1 ? ['I come here before every exam. It is the quietest room on campus.', 'You do not have to believe anything to sit in a pew for five minutes.'] : undefined }); }
  }
  stay(ik, 'h-pew', sx + 1.4, zm, 'Sit for a quiet minute', { title: 'Quiet', start: 'You sit. The room hums very faintly, the way big rooms do.', quit: 'You get up. The quiet stays where it was, for next time.', secs: 8, leave: 2.2, steps: ['Dust turns in the coloured light.', 'Somewhere far off, a door closes. Nothing else happens. It is lovely.'],
    done: (game, I) => { bell(game, 523, 0.12); if (!first(I, K + 'pw', game, 10, 'A quiet minute')) give(game, 2, 'Calm'); say(game, 'Quiet', 'A whole minute of nothing. Your shoulders come down from around your ears.', 4600); } });
  // candles
  const cxr = x1 - (two ? 3.4 : 1.2), cz = 3.4, flames = [];
  ik.box('metal', cxr - 0.7, 0.85, cz - 0.3, cxr + 0.7, 0.9, cz + 0.3, { color: '#3a2a1c' }); ik.box('metal', cxr - 0.05, 0, cz - 0.05, cxr + 0.05, 0.85, cz + 0.05, { color: '#3a2a1c' }); ik.solidBox(cxr - 0.7, cz - 0.3, cxr + 0.7, cz + 0.3, 0, 1);
  for (let i = 0; i < 12; i++) { const fx = cxr - 0.55 + (i % 6) * 0.22, fz = cz - 0.12 + Math.floor(i / 6) * 0.24; ik.cyl('matte', fx, 0.9, fz, 0.025, 0.025, 0.12 + (i % 3) * 0.03, { color: '#f4ead8', seg: 8 }); const f = part(ik, new THREE.ConeGeometry(0.022, 0.07, 8), '#ffb347', { glow: 3, x: fx, y: 1.08 + (i % 3) * 0.03, z: fz }); f.visible = i < 3; flames.push(f); }
  let lit = 3;
  ik.spot('h-candle', cxr, cz + 1.0, 'Light a candle', (game, s, I) => { if (lit >= 12) { lit = 3; flames.forEach((f, i) => { f.visible = i < 3; }); return say(game, 'Candles', 'The rack is full and glowing. The caretaker gently clears it for the next visitors, leaving three burning.'); } flames[lit++].visible = true; blip(game, 880, 0.3, 'sine', 0.02); first(I, K + 'cd', game, 5, 'Lit a candle'); say(game, 'Candle', T.pick(['For a friend back home.', 'For everyone with an exam tomorrow.', 'For the squirrels, in winter.', 'For no reason. It is just a nice thing to do.'])); }, { r: 1.1 });
  // the organ: in the loft when there is one
  const oy = two ? y1 : 0, ox = two ? 0 : x1 - 2.2, oz = two ? D - 1.2 : zb - 1.2;
  ik.box('wood', ox - 0.9, oy, oz - 0.3, ox + 0.9, oy + 1.2, oz + 0.5, { color: T.wood, collide: [oy, oy + 1.3] }); ik.box('matte', ox - 0.75, oy + 0.86, oz - 0.5, ox + 0.75, oy + 0.9, oz - 0.3, { color: '#f7f5ee' }); ik.box('wood', ox - 0.8, oy + 0.8, oz - 0.52, ox + 0.8, oy + 0.86, oz - 0.3, { color: '#3a2a1c' }); ik.boxC('wood', ox, oy, oz - 1.0, 1.0, 0.5, 0.3, { color: T.wood });
  for (let i = 0; i < 13; i++) { const hgt = 1.6 + (6 - Math.abs(i - 6)) * 0.34; ik.cyl('metal', ox - 1.5 + i * 0.25, oy + 1.2, oz + 0.55, 0.08, 0.08, Math.min(hgt, S.h - oy - 1.5), { color: i % 2 ? '#c9a35c' : '#b9b6ae', seg: 10 }); }
  const ORG = [[262, 330, 392], [294, 349, 440], [330, 392, 494], [349, 440, 523], [392, 494, 587], [349, 440, 523], [330, 392, 494], [294, 349, 440], [262, 330, 392], [196, 247, 392], [262, 330, 392]]; let oi = 0;
  ik.spot('h-organ', ox, oz - 1.2, 'Play the organ softly', (game, s, I) => { for (const f of ORG[oi]) { blip(game, f / 2, 1.6, 'sine', 0.05); blip(game, f, 1.4, 'triangle', 0.025); } oi++; if (oi >= ORG.length) { oi = 0; if (!first(I, K + 'og', game, 12, 'Played the organ')) give(game, 2, 'Postlude'); return say(game, 'Amen', 'The last chord settles into the rafters and takes a long time to leave. Someone below looks up and smiles.', 5600); } if (oi === 1) say(game, 'Organ', 'Soft stops only. Keep pressing E: one chord at a time, up the hill and back down.', 3200); }, { r: 1.2, y: oy });
  // the bell rope by the door
  ik.tube('fabric', [-2.6, S.h, 1.0], [-2.6, 1.1, 1.0], 0.025, 6, { color: '#c9a35c' }); ik.cyl('fabric', -2.6, 0.95, 1.0, 0.05, 0.05, 0.3, { color: '#7a1f2b' });
  let rung = 0;
  ik.spot('h-rope', -2.6, 1.7, 'Ring the chapel bell', (game, s, I) => { bell(game, 392, 0.3); setTimeout(() => bell(game, 392, 0.14), 900); rung++; first(I, K + 'bl', game, 5, 'Rang the bell'); say(game, 'BONG', rung > 3 ? 'That is enough bell for one afternoon. The squirrels outside have opinions.' : 'One slow note rolls out over the rooftops. A second later, quieter, it comes back.'); }, { r: 1.0 });
  ik.npc(sx + 0.6, zm + 3.4, { ry: 2.4, name: 'Caretaker', say: [`Welcome to ${H.name}. Sit, light a candle, ring the bell once if you must.`, two ? 'The organ is up in the loft. Soft stops only, please. The pigeons are sensitive.' : 'You may try the organ. Soft stops only, please.', H.facts[0] || 'People come in here all hours. Mostly just to breathe.'] });
  nameSign(ik, H, T, S, two ? undefined : 5.2);
  factPlaques(ik, H, T, C, 2.6, 0.02, 0);
}
