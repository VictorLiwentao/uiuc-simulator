// Thomas M. Siebel Center for Computer Science: the hero interior (entered from the main Springfield Avenue entrance,
// mid-facade, as in src/landmarks/siebel-cs.js).
//
// What it models (local frame, see kit.js: +z runs north into the building, +x is west):
//  - Lobby off Springfield with the building and Grainger / Siebel School signage and a directory screen.
//  - The east-west first-floor corridor: slate floor, maple panelling, oxide-red built-up steel columns, closed classroom
//    doors with room-number signs (1302, 1304), lifts and stairs, exit signs.
//  - The atrium, under the building's verdigris copper drum (which really is the atrium's upper wall: teal standing-seam
//    panels with slot windows, a glazed skylight crossed by red steel struts). First floor: slate tile, maple walls,
//    museum cases (ILLIAC I, ILLIAC II, a PLATO terminal, HAL 9000), café tables and black lounge chairs; a straight
//    red-stringer stair with stainless mesh rails climbing beside a dark ground-face block wall; the courtyard curtain
//    wall to the north. Second floor (walkable): a balcony ring around the opening with red steel edge beams, mesh
//    railings, a bridge across the middle, study tables, couches, whiteboards and doors to 2405 / 2406 / 2407.
//  - Espresso Royale (the café now in the building) on the atrium's west side: counter, espresso bar, pastry case,
//    menu boards.
//  - Lecture hall 1404: entered at the top of the rake from the corridor, nine tiers of long grey-topped tables with
//    maple fronts and black task chairs, three projection screens (a big centre one and two angled side ones), a curved
//    maple lectern with a grey top, maple wainscot, beige walls, cylindrical pendants, patterned brown carpet.
//  - A computer lab with rows of Linux workstations (light maple desks, black monitors, task chairs, teal carpet).
//  - A collaboration lounge (whiteboard wall, couches) between the atrium and the lab.
//
// Photo sources (by page title):
//  - "Siebel Center: UIHistories Project Virtual Tour at the University of Illinois" (University Archives): the atrium
//    view with the red steel stair, mesh rails, red columns, maple panels, slate floor, metal-panel ceilings, café
//    tables and lounge chairs; courtyard views of the drum and curtain wall. It also names the original café (Bevande).
//  - "Thomas M. Siebel Center for Computer Science" (The Grainger College of Engineering, Self-Guided Tour): the
//    photo of the atrium drum (verdigris copper, skylight, red struts) and the museum cases in the first-floor atrium
//    (ILLIAC I and II components, a PLATO terminal, the HAL birthday display).
//  - "Technology Enhanced Classrooms, Siebel Center For Computer Science 1404" (Illinois Answers KB 57412): room view
//    and open-lectern photos. "... 1304" (KB 57409): classroom finishes.
//  - "Siebel 0403" (Computer-Based Testing Facility): lab workstation photo (maple desks, Dell monitors, teal carpet).
//  - Café name: Espresso Royale store locator ("Espresso Royale Cafe - Siebel Center for Computing Science",
//    201 N Goodwin Ave), Smile Politely "Espresso Royale now open in Siebel Center for Computing Science", The Daily
//    Illini "6 UI coffee shops that are worth the stop" (2026). Its exact spot in the atrium is not verified.
//  - Engineering IT "Instructional Linux Support Changes" (2022): the basement Linux labs 0218-0224 were repurposed, so
//    the lab here is a generic first-floor lab (no room number) rather than a claim about a real room.
//
// Mission hooks (ik.spot ids, visible): 'siebel-1404' (lectern of 1404), 'siebel-lab' (front of the lab),
// 'siebel-cafe' (the café counter). Each shows a flavour toast; missions listen for 'spot:<id>'.
import * as THREE from 'three';

export const meta = { id: 'siebel-cs', name: 'Siebel Center for Computer Science', osm: 'w138519998', doors: [{ at: [199.8, -700.6] }] };

export function build(ik, ctx) {
  const PI = Math.PI;
  const hc = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  ik.ambient = { sky: '#f3f5fa', ground: '#7a756c', k: 0.6, env: 0.55 };
  ik.keyK = 0.5;

  // ------------------------------------------------------------------ levels and plan (metres, local frame)
  const H1 = 4.4, SL = 0.35, H2 = 8.6, CH = 3.2;              // second floor, slab, upper ceiling, corridor ceiling
  const AX0 = -20, AX1 = -2, AZ0 = 12.5, AZ1 = 31;             // atrium hall
  const VX0 = -16, VX1 = -7, VZ0 = 17.5, VZ1 = 29, CF = 1.6;   // the opening (void), chamfer
  const BZ0 = 22.5, BZ1 = 24.5;                                // bridge across the void
  const DCX = -11.5, DCZ = 23.25, DR = 7.2, DY1 = 15.4;        // copper drum
  const LX0 = -37, LX1 = -21.5, LZ0 = 12.5, LZ1 = 31;          // lecture hall 1404
  const C = {
    red: '#a8372c', redD: '#7c271f', maple: hc('#ffcf98', 1.7), mapleL: hc('#ffd9a8', 1.85), slate: '#88919a', white: '#eeeeea',
    beige: '#ddd0b8', cmu: '#55595e', teal: '#6c9a8d', steelC: '#b9bec2', dark: '#202226', ceilW: '#f2f2ef',
  };
  const SLATE = { preset: 'tile', tile: 2.4 };
  const REDP = { preset: 'paint', color: C.red };   // tubes take their colour from the spec

  // ------------------------------------------------------------------ one texture atlas for every sign, screen and board
  // (two materials share it: lit for signs and boards, unlit for screens), so ~100 labels cost two draw calls.
  // Cells are declared first, then packed (tallest first) into a canvas just big enough, then drawn.
  const AW = 2048, cv = document.createElement('canvas'), cells = [];
  function cell(w, h, draw) { const c = { w, h, draw, u0: 0, u1: 0, v0: 0, v1: 0 }; cells.push(c); return c; }
  function packAtlas() {
    let x = 0, y = 0, row = 0;
    for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (x + c.w > AW) { x = 0; y += row + 4; row = 0; } c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h); }
    const AH = Math.ceil((y + row) / 4) * 4; cv.width = AW; cv.height = AH;
    const g = cv.getContext('2d');
    for (const c of cells) {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); c.draw(g, c.w, c.h); g.restore();
      c.u0 = (c.x + 1) / AW; c.u1 = (c.x + c.w - 1) / AW; c.v0 = 1 - (c.y + c.h - 1) / AH; c.v1 = 1 - (c.y + 1) / AH;
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const SIGN = { map: tex, rough: 0.6 }, GLOW = { glow: true, map: tex };
  const F = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif', MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';
  const MARK = '"Marker Felt", "Comic Sans MS", "Segoe Print", cursive';
  function T(g, s, x, y, px, color = '#fff', weight = 700, align = 'left', font = F, maxW = 0) {
    g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${font}`; } }
    g.fillText(s, x, y);
  }
  // a textured quad facing ry (0: faces +z, PI/2: +x, -PI/2: -x, PI: -z), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0, color) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    ik.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), color, () => U[k++]);
  }
  const glowK = (k) => hc('#ffffff', k);

  // ---- atlas content
  const blockI = (g, x, y, s, fill, stroke) => {   // the Illinois block I
    const p = [[0, 0], [1, 0], [1, 0.22], [0.75, 0.22], [0.75, 0.78], [1, 0.78], [1, 1], [0, 1], [0, 0.78], [0.25, 0.78], [0.25, 0.22], [0, 0.22]];
    g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo : g.moveTo).call(g, x + a * s * 0.72, y + b * s)); g.closePath();
    g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = s * 0.04; g.strokeStyle = stroke; g.stroke(); }
  };
  const A = {};
  A.siebel = cell(1100, 260, (g, w, h) => {
    g.fillStyle = '#2a2e33'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(0, h - 16, w, 16);
    T(g, 'THOMAS M. SIEBEL CENTER', w / 2, h * 0.36, 90, '#f4f1ea', 600, 'center', F, w * 0.92);
    T(g, 'FOR COMPUTER SCIENCE', w / 2, h * 0.72, 60, '#c8ccd1', 500, 'center', F, w * 0.9);
  });
  A.grainger = cell(960, 366, (g, w, h) => {
    g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h);
    blockI(g, 52, 60, 244, '#ff5f05', '#ffffff');
    T(g, 'THE GRAINGER COLLEGE', 288, 104, 58, '#ffffff', 700, 'left', F, w - 314);
    T(g, 'OF ENGINEERING', 288, 170, 58, '#ffffff', 700, 'left', F, w - 314);
    g.fillStyle = '#ff5f05'; g.fillRect(288, 209, w - 330, 5);
    T(g, 'Siebel School of Computing', 288, 257, 44, '#dfe6f0', 500, 'left', F, w - 314);
    T(g, 'and Data Science', 288, 310, 44, '#dfe6f0', 500, 'left', F, w - 314);
  });
  A.dir = cell(560, 360, (g, w, h) => {
    g.fillStyle = '#0f1c33'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(0, 0, w, 54);
    T(g, 'SIEBEL CENTER  ·  FIRST FLOOR', 20, 28, 28, '#fff', 700, 'left', F, w - 40);
    [['Atrium · Espresso Royale', 'ahead'], ['1404 Lecture Hall', 'right'], ['1302 · 1304 Classrooms', 'right'], ['Computer Lab', 'left'], ['Collaboration lounge', 'left'], ['Second floor 2405–2407', 'atrium stair']]
      .forEach(([a, b], i) => { T(g, a, 22, 88 + i * 44, 24, '#e9eef6', 600, 'left', F, w * 0.6); T(g, b, w - 22, 88 + i * 44, 22, '#ffb27a', 600, 'right', F, w * 0.32); });
  });
  const roomSign = (num, sub) => cell(180, 220, (g, w, h) => {
    g.fillStyle = '#3a3d42'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(0, 0, w, 10);
    T(g, num, w / 2, h * 0.42, num.length > 4 ? 40 : 72, '#ffffff', 700, 'center', F, w * 0.9);
    if (sub) T(g, sub, w / 2, h * 0.78, 22, '#d5d8dc', 500, 'center', F, w * 0.9);
  });
  A.r1404 = roomSign('1404', 'Lecture Hall'); A.r1302 = roomSign('1302', 'Classroom'); A.r1304 = roomSign('1304', 'Classroom');
  A.r2405 = roomSign('2405', 'Classroom'); A.r2406 = roomSign('2406', 'Classroom'); A.r2407 = roomSign('2407', 'Classroom');
  A.rLab = roomSign('LAB', 'Computer Lab'); A.rRest = roomSign('WC', 'Restrooms'); A.rLift = roomSign('LIFT', 'Elevators'); A.rStair = roomSign('STAIR', 'Exit stair');
  A.exit = cell(200, 80, (g, w, h) => { g.fillStyle = '#1a0d0d'; g.fillRect(0, 0, w, h); T(g, 'EXIT', w / 2, h / 2 + 2, 58, '#ff3b30', 800, 'center'); });
  A.er = cell(1000, 180, (g, w, h) => {
    g.fillStyle = '#2b1d16'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a45c'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
    T(g, 'ESPRESSO ROYALE', w / 2, h / 2 + 4, 92, '#f1e6cf', 600, 'center', 'Georgia, "Times New Roman", serif', w * 0.88);
  });
  const menu = (title, items) => cell(560, 340, (g, w, h) => {
    g.fillStyle = '#1d1f21'; g.fillRect(0, 0, w, h);
    T(g, title, w / 2, 40, 40, '#e8c27a', 800, 'center', F, w * 0.9);
    items.forEach((it, i) => T(g, it, 34 + (i % 2) * (w / 2), 104 + Math.floor(i / 2) * 50, 28, '#f1efe9', 500, 'left', F, w / 2 - 44));
  });
  A.menu1 = menu('COFFEE & ESPRESSO', ['Brewed coffee', 'Cold brew', 'Espresso', 'Americano', 'Latte', 'Cappuccino', 'Mocha', 'Macchiato']);
  A.menu2 = menu('TEA · CHAI · MATCHA', ['Chai latte', 'Matcha latte', 'Hot tea', 'Iced tea', 'Hot chocolate', 'Steamer', 'Pastries', 'Snacks']);
  const label = (a, b) => cell(420, 110, (g, w, h) => {
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); T(g, a, 16, 34, 34, '#13294b', 800, 'left', F, w - 30); T(g, b, 16, 80, 20, '#44474c', 500, 'left', F, w - 30);
  });
  A.lIlliac1 = label('ILLIAC I · 1952', 'Built and owned by the University of Illinois');
  A.lIlliac2 = label('ILLIAC II · 1962', 'Transistorised successor to ILLIAC I');
  A.lPlato = label('PLATO', 'Computer-based teaching system, Illinois, from 1960');
  A.lHal = label('HAL 9000', '"2001": the fictional HAL was born in Urbana');
  A.plato = cell(256, 200, (g, w, h) => {
    g.fillStyle = '#1b0b00'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8c1a';
    T(g, 'PLATO', w / 2, 34, 30, '#ffa040', 700, 'center', MONO);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 14; k++) if ((i * 7 + k * 3) % 5) g.fillRect(24 + k * 15, 70 + i * 16, 10, 6);
    g.strokeStyle = '#ff8c1a'; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16);
  });
  A.hal = cell(140, 300, (g, w, h) => {
    g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#8d9096'; g.fillRect(14, 16, w - 28, 34);
    T(g, 'HAL 9000', w / 2, 33, 22, '#111', 800, 'center');
    const gr = g.createRadialGradient(w / 2, 170, 4, w / 2, 170, 52); gr.addColorStop(0, '#ffe36b'); gr.addColorStop(0.18, '#ff2a14'); gr.addColorStop(0.7, '#5a0404'); gr.addColorStop(1, '#120202');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, 170, 52, 0, PI * 2); g.fill();
    g.strokeStyle = '#9ea2a8'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 170, 56, 0, PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) { g.fillStyle = '#2a2b2e'; g.fillRect(24, 240 + i * 8, w - 48, 4); }
  });
  A.clock = cell(160, 160, (g, w, h) => {
    g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(80, 80, 70, 0, PI * 2); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.lineWidth = 4; g.beginPath(); g.moveTo(80 + Math.cos(a) * 54, 80 + Math.sin(a) * 54); g.lineTo(80 + Math.cos(a) * 64, 80 + Math.sin(a) * 64); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(80, 80); g.lineTo(80 + 30, 80 - 18); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(80, 80); g.lineTo(80 - 8, 80 - 54); g.stroke();
  });
  // whiteboards: marker on white
  const board = (lines, doodle) => cell(576, 270, (g, w, h) => {
    g.fillStyle = '#f7f7f3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a3a8ad'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
    const ink = ['#1f4fbf', '#c62828', '#1b5e20', '#222'];
    lines.forEach((s, i) => T(g, s, 26, 42 + i * 42, 29, ink[i % 4], 600, 'left', MARK, w * 0.62));
    if (doodle) doodle(g, w, h);
  });
  const tree = (g, x, y, s, labels) => {   // a little binary tree
    const P = [[0, 0], [-1, 1], [1, 1], [-1.5, 2], [-0.5, 2], [1.5, 2]];
    g.strokeStyle = '#1f4fbf'; g.lineWidth = 3;
    [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]].forEach(([a, b]) => { g.beginPath(); g.moveTo(x + P[a][0] * s, y + P[a][1] * s); g.lineTo(x + P[b][0] * s, y + P[b][1] * s); g.stroke(); });
    P.forEach(([a, b], i) => { g.fillStyle = '#f7f7f3'; g.beginPath(); g.arc(x + a * s, y + b * s, s * 0.32, 0, PI * 2); g.fill(); g.stroke(); T(g, String(labels[i]), x + a * s, y + b * s + 1, s * 0.34, '#c62828', 700, 'center', MARK); });
  };
  A.wb = [
    board(['CS 225  MP: due Mon 11:59 pm', 'AVL: |balance| <= 1', 'rotateLeft(t->right) ??', 'h = O(log n)'], (g, w, h) => tree(g, w * 0.8, 60, 52, [8, 4, 12, 2, 6, 14])),
    board(['T(n) = 2T(n/2) + n', '=> O(n log n)', 'BFS: queue   DFS: stack', 'git pull BEFORE git push'], (g, w) => { g.strokeStyle = '#1b5e20'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w * 0.74 + (i % 3) * 60, 70 + Math.floor(i / 3) * 90, 18, 0, PI * 2); g.stroke(); } }),
    board(['OH queue  ->  #38', 'segfault = check nullptr', 'valgrind is your friend', 'make clean && make'], null),
    board(['Group meeting 4pm', 'TODO: tests, README', 'hash(k) % m', 'load factor < 0.7'], (g, w) => { g.strokeStyle = '#222'; g.lineWidth = 3; for (let i = 0; i < 6; i++) g.strokeRect(w * 0.7, 30 + i * 38, 120, 30); }),
    board(['Dijkstra: PQ by dist', 'P vs NP (not today)', 'regex: ^a(b|c)*$', 'DO NOT ERASE'], (g, w) => tree(g, w * 0.8, 60, 48, [5, 3, 9, 1, 4, 11])),
  ];
  // terminals and editors
  const term = (title, rows) => cell(384, 228, (g, w, h) => {
    g.fillStyle = '#0f1113'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2e33'; g.fillRect(0, 0, w, 18);
    for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5f56', '#ffbd2e', '#27c93f'][i]; g.beginPath(); g.arc(12 + i * 14, 9, 4, 0, PI * 2); g.fill(); }
    T(g, title, w / 2, 10, 11, '#c9cdd2', 600, 'center', MONO);
    rows.forEach(([s, c], i) => T(g, s, 8, 32 + i * 15, 11.5, c || '#d4d4d4', 500, 'left', MONO, w - 14));
  });
  const G = '#3fd16a', Y = '#e5c07b', R = '#ff6b6b', B = '#61afef', P = '#c678dd';
  A.scr = [
    term('bash', [['$ make test', G], ['clang++ -std=c++14 -g -O0 -Wall -c tests.cpp'], ['linking test ...'], ['$ ./test', G], ['==============================='], ['All tests passed (42 assertions', G], ['in 9 test cases)', G], ['$ _', G]]),
    term('vim mp_lists/List.hpp', [['template <typename T>', P], ['void List<T>::reverse(ListNode *& start,', B], ['                      ListNode *& end) {', B], ['  if (start == end) return;'], ['  ListNode * cur = start;'], ['  while (cur != end) {', P], ['    std::swap(cur->next, cur->prev);'], ['    cur = cur->prev;  // TODO ?', '#7f848e'], ['  }'], ['}']]),
    term('bash', [['$ ./test', G], ['Segmentation fault (core dumped)', R], ['$ gdb ./test', G], ['(gdb) run'], ['Program received signal SIGSEGV', R], ['(gdb) bt'], ['#0  BST<int>::insert (node=0x0)', Y], ['#1  main () at main.cpp:27', Y]]),
    term('bash', [['$ valgrind --leak-check=full ./test', G], ['==4127== HEAP SUMMARY:'], ['==4127==   in use at exit: 64 bytes', Y], ['==4127== definitely lost: 64 bytes', R], ['==4127==    in 1 blocks', R], ['$ git diff --stat', G], [' List.hpp | 12 ++++++------'], ['$ _', G]]),
    term('autograder', [['MP submission #7', B], ['Compiled ........ OK', G], ['test_insert ..... PASS', G], ['test_remove ..... PASS', G], ['test_rotate ..... FAIL', R], ['test_big_tree ... TIMEOUT', Y], ['Score: 87 / 100', Y], ['(it worked on my machine)', '#7f848e']]),
    term('python3', [['>>> import numpy as np', B], ['>>> X = np.loadtxt("data.csv")'], ['>>> X.shape'], ['(10000, 3)'], ['>>> model.fit(X, y)', B], ['Epoch 1/10  loss 0.693'], ['Epoch 2/10  loss 0.541'], ['Epoch 3/10  loss 0.437', G]]),
  ];
  const slide = (w0, h0, title, bullets, draw) => cell(w0, h0, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h * 0.17); g.fillStyle = '#ff5f05'; g.fillRect(0, h * 0.17, w, h * 0.02);
    T(g, title, w * 0.04, h * 0.09, h * 0.09, '#ffffff', 700, 'left', F, w * 0.92);
    bullets.forEach((b, i) => T(g, '•  ' + b, w * 0.05, h * (0.32 + i * 0.12), h * 0.06, '#222', 500, 'left', F, w * (draw ? 0.5 : 0.9)));
    if (draw) draw(g, w, h);
  });
  A.slide = slide(768, 432, 'CS 225: AVL Trees', ['Balance factor: height(R) - height(L)', 'Insert, then fix with rotations', 'Four cases: L, R, LR, RL', 'Every operation O(log n)', 'MP due Monday 11:59 pm'],
    (g, w, h) => { const s = h * 0.1; const x = w * 0.78, y = h * 0.3; const T2 = (a, b, l) => { g.fillStyle = '#e8eef8'; g.strokeStyle = '#13294b'; g.lineWidth = 3; g.beginPath(); g.arc(x + a * s, y + b * s, s * 0.34, 0, PI * 2); g.fill(); g.stroke(); T(g, l, x + a * s, y + b * s + 1, s * 0.36, '#13294b', 700, 'center'); };
      g.strokeStyle = '#13294b'; g.lineWidth = 3; [[0, 0, -1, 1.2], [0, 0, 1, 1.2], [-1, 1.2, -1.6, 2.4], [-1, 1.2, -0.4, 2.4], [1, 1.2, 1.6, 2.4]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(x + a * s, y + b * s); g.lineTo(x + c * s, y + d * s); g.stroke(); });
      T2(0, 0, '50'); T2(-1, 1.2, '25'); T2(1, 1.2, '75'); T2(-1.6, 2.4, '10'); T2(-0.4, 2.4, '30'); T2(1.6, 2.4, '90'); });
  A.slideR = cell(512, 320, (g, w, h) => {
    g.fillStyle = '#1e1e1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#252526'; g.fillRect(0, 0, w, 26); T(g, 'avltree.cpp', 12, 13, 14, '#cfcfcf', 600, 'left', MONO);
    [['void rotateLeft(Node*& t) {', P], ['  Node* y = t->right;', '#d4d4d4'], ['  t->right = y->left;', '#d4d4d4'], ['  y->left = t;', '#d4d4d4'], ['  updateHeight(t);', B], ['  updateHeight(y);', B], ['  t = y;', '#d4d4d4'], ['}', P]]
      .forEach(([s, c], i) => T(g, s, 16, 48 + i * 32, 21, c, 500, 'left', MONO, w - 24));
  });
  A.pastry = cell(256, 96, (g, w, h) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = ['#c98d4a', '#a8652e', '#e3b678', '#7b4a2a'][i % 4]; g.beginPath(); g.ellipse(18 + i * 27, 60, 12, 9, 0, 0, PI * 2); g.fill(); } T(g, 'PASTRIES', w / 2, 20, 18, '#5a3a22', 800, 'center'); });
  A.banner = cell(1200, 190, (g, w, h) => {
    g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5f05'; g.fillRect(0, h - 20, w, 20);
    blockI(g, 34, 26, 128, '#ff5f05', '#ffffff');
    T(g, 'SIEBEL SCHOOL OF COMPUTING AND DATA SCIENCE', 156, 86, 54, '#ffffff', 700, 'left', F, w - 220);
  });
  packAtlas();

  // ------------------------------------------------------------------ small builders
  const beam = (m, x0, z0, x1, z1, y0, y1, wd, color) => {    // a straight box between two plan points
    const L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    ik.box(m, cx - L / 2, y0, cz - wd / 2, cx + L / 2, y1, cz + wd / 2, { color, ry: Math.atan2(-(z1 - z0), x1 - x0) });
  };
  const redColumn = (x, z, y0, y1) => {                        // built-up steel column, bolted splice plates
    ik.box('paint', x - 0.17, y0, z - 0.17, x + 0.17, y1, z + 0.17, { color: C.red });
    for (const s of [-1, 1]) ik.box('paint', x - 0.25, y0, z + s * 0.17, x + 0.25, y1, z + s * 0.2, { color: C.red });
    for (let y = y0 + 2.8; y < y1 - 0.5; y += 4.2) ik.box('paint', x - 0.27, y, z - 0.22, x + 0.27, y + 0.5, z + 0.22, { color: C.redD });
    ik.solidBox(x - 0.27, z - 0.22, x + 0.27, z + 0.22, y0, y1);
  };
  // a closed door drawn on a wall face: face is the wall's face plane, n = +1/-1 which way it faces, along x or z
  const door = (axis, at, face, n, y = 0, w = 1.0, sign) => {
    const h = 2.25, t = 0.06;
    if (axis === 'x') {   // wall runs along x, door faces n*z
      ik.box('wood', at - w / 2 - 0.06, y, face, at + w / 2 + 0.06, y + h + 0.06, face + n * 0.045, { color: '#4a4c50' });
      ik.box('wood', at - w / 2, y, face, at + w / 2, y + h, face + n * t, { color: C.maple });
      ik.box('chrome', at + w / 2 - 0.16, y + 1.0, face + n * t, at + w / 2 - 0.06, y + 1.04, face + n * (t + 0.06), { color: '#c9ccd0' });
      ik.box('glass', at - w / 2 + 0.12, y + 1.3, face + n * (t + 0.002), at - w / 2 + 0.26, y + 2.0, face + n * (t + 0.004));
      if (sign) panel(SIGN, sign, at + w / 2 + 0.3, y + 1.55, face + n * 0.04, 0.18, 0.22, n > 0 ? 0 : PI);
    } else {              // wall runs along z, door faces n*x
      ik.box('wood', face, y, at - w / 2 - 0.06, face + n * 0.045, y + h + 0.06, at + w / 2 + 0.06, { color: '#4a4c50' });
      ik.box('wood', face, y, at - w / 2, face + n * t, y + h, at + w / 2, { color: C.maple });
      ik.box('chrome', face + n * t, y + 1.0, at + w / 2 - 0.16, face + n * (t + 0.06), y + 1.04, at + w / 2 - 0.06, { color: '#c9ccd0' });
      if (sign) panel(SIGN, sign, face + n * 0.04, y + 1.55, at + w / 2 + 0.3, 0.18, 0.22, n > 0 ? PI / 2 : -PI / 2);
    }
  };
  // kit railings only stop the camera; this stops people too
  const railSolid = (x0, z0, x1, z1, y, h = 1.07) => {
    const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * 0.12, nz = (x1 - x0) / L * 0.12;
    ik.solid([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], y - 0.3, y + h);
  };
  const downlights = (x0, z0, x1, z1, y, step = 2.4) => {
    for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) ik.lightPanel(x, y, z, 0.2, 0.2, { k: 3.4, color: '#fff4e6' });
  };
  // maple wall panelling with dark reveals on a wall face (axis: wall along 'x' or 'z'; n: which way the face points)
  const maple = (axis, a0, a1, face, n, y0, y1, pw = 1.2) => {
    if (axis === 'x') ik.box('wood', a0, y0, face, a1, y1, face + n * 0.03, { color: C.maple });
    else ik.box('wood', face, y0, a0, face + n * 0.03, y1, a1, { color: C.maple });
    for (let a = a0 + pw; a < a1 - 0.1; a += pw) {
      if (axis === 'x') ik.box('matte', a - 0.008, y0, face + n * 0.03, a + 0.008, y1, face + n * 0.034, { color: '#6f5434' });
      else ik.box('matte', face + n * 0.03, y0, a - 0.008, face + n * 0.034, y1, a + 0.008, { color: '#6f5434' });
    }
  };
  // a slab piece over a polygon (convex, plan points), top at y: top, underside and edges; walkable
  const slabPoly = (ring, y, t = SL) => {
    const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const R0 = area < 0 ? ring : [...ring].reverse();   // order with the top facing up in this frame
    for (let i = 1; i < R0.length - 1; i++) {
      const a = R0[0], b = R0[i], c = R0[i + 1];
      ik.quad(SLATE, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [c[0], y, c[1]], C.slate);
      ik.quad('paint', [a[0], y - t, a[1]], [c[0], y - t, c[1]], [b[0], y - t, b[1]], [b[0], y - t, b[1]], C.ceilW);
    }
    ik.floorZone(ring, y); ik.ceilZone(ring, y - t);
  };

  // ------------------------------------------------------------------ floors and ceilings (first floor)
  ik.floor(SLATE, -5, 0, 5, 9, 0, { color: C.slate });                    // lobby
  ik.floor(SLATE, -37, 9, 20, 12.5, 0, { color: C.slate });               // corridor
  ik.floor(SLATE, AX0, AZ0, AX1, AZ1, 0, { color: C.slate });             // atrium
  ik.floor('carpet', -2, AZ0, 6, 20, 0, { color: '#6d7783' });            // lounge
  ik.ceiling('paint', -5, 0, 5, 9, H1, { color: C.ceilW });
  ik.ceiling('ceiling', -37, 9, 20, 12.5, CH);
  ik.ceiling('ceiling', -2, AZ0, 6, 20, CH);
  ik.box('paint', -5, CH, 8.9, 5, H1, 9.0, { color: C.ceilW });              // bulkheads
  ik.box('paint', AX0, CH, 12.4, AX1, H1 - SL, 12.5, { color: C.ceilW });
  ik.box('paint', -2.1, CH, AZ0, -2, H1 - SL, 20, { color: C.ceilW });
  for (let x = -35.5; x < 20; x += 3) ik.lightPanel(x, CH - 0.01, 10.75, 1.2, 0.18, { k: 3.2 });
  downlights(-5, 0, 5, 9, H1 - 0.01, 2.5);

  // ------------------------------------------------------------------ walls (first floor)
  const W = (x0, z0, x1, z1, y0, y1, o = {}) => ik.wall(o.m || 'plaster', x0, z0, x1, z1, y0, y1, { thick: 0.25, color: o.color || C.white, ...o });
  // Springfield facade: doors in the middle, a big window each side
  W(-5, -0.125, 5, -0.125, 0, H1, { color: '#e7e3da', window: 'window',
    openings: [{ at: 0.35, w: 3.3, y0: 0.15, y1: 3.7 }, { at: 3.8, w: 2.4, y0: 0, y1: 2.6 }, { at: 6.35, w: 3.3, y0: 0.15, y1: 3.7 }] });
  for (const x of [-3.3, 3.3]) ik.box('metal', x - 0.04, 0.15, -0.14, x + 0.04, 3.7, -0.08, { color: '#3a3c40' });
  ik.entrance({ w: 2.4, h: 2.6, frameColor: '#4b4237' });
  W(-5, 0, -5, 9, 0, H1); W(5, 0, 5, 9, 0, H1);
  maple('z', 0.2, 8.8, -4.875, 1, 0, 2.6); maple('z', 0.2, 8.8, 4.875, -1, 0, 2.6);
  // corridor: south wall in two runs, end walls, the bit between 1404 and the atrium
  W(-37, 9, -5, 9, 0, CH + 0.3); W(5, 9, 20, 9, 0, CH + 0.3);
  W(-37, 9, -37, 12.5, 0, CH + 0.3); W(20, 9, 20, 12.5, 0, CH + 0.3);
  W(LX1, 12.5, AX0, 12.5, 0, CH + 0.3);
  maple('x', -36.8, -5.2, 9.125, 1, 0, 1.1, 2.4); maple('x', 5.2, 19.8, 9.125, 1, 0, 1.1, 2.4);
  door('x', -33.5, 9.125, 1, 0, 1.0, A.r1304); door('x', -27.5, 9.125, 1, 0, 1.0, A.r1302);
  door('x', -17.5, 9.125, 1, 0, 1.0, A.rRest); door('x', 16.5, 9.125, 1, 0, 1.0, A.rStair);
  // lifts: two brushed-steel doors
  for (const x of [8.5, 10.5]) { ik.box('chrome', x - 0.55, 0, 9.125, x + 0.55, 2.2, 9.16, { color: '#aeb3b8' }); ik.box('matte', x - 0.005, 0, 9.16, x + 0.005, 2.2, 9.17, { color: '#55595e' }); }
  panel(SIGN, A.rLift, 12.0, 1.55, 9.14, 0.18, 0.22, 0);
  panel(GLOW, A.exit, 19.86, 2.75, 10.75, 0.4, 0.16, -PI / 2, glowK(1.4));
  door('z', 10.75, 19.875, -1, 0, 1.6);
  panel(GLOW, A.exit, -36.86, 2.75, 10.75, 0.4, 0.16, PI / 2, glowK(1.4));
  // red columns along the corridor's north side
  for (const x of [-30.5, -24.5, AX0, -8, AX1, 12, 18.6]) redColumn(x, 12.5, 0, x >= AX0 && x <= AX1 ? H2 : CH);
  // lobby signage, directory
  panel(SIGN, A.siebel, -4.83, 2.95, 4.5, 4.3, 1.0, PI / 2);
  panel(SIGN, A.grainger, 4.83, 3.0, 4.5, 3.2, 1.22, -PI / 2);
  ik.box('plastic', -4.86, 0.9, 6.9, -4.78, 2.0, 8.6, { color: '#17191c' });
  panel(GLOW, A.dir, -4.77, 1.45, 7.75, 1.6, 1.03, PI / 2, glowK(1.1));
  ik.plant(4.1, 2.0, { s: 1.2 }); ik.plant(-4.1, 2.0, { s: 1.2 });
  ik.bin(4.3, 8.3, { color: '#2e5c3a' });

  // ------------------------------------------------------------------ the atrium: first floor
  W(AX0, AZ0, AX0, AZ1, 0, H1, { color: C.white });                 // east wall (museum side)
  W(AX1, 20, AX1, AZ1, 0, H1, { color: C.white });                  // west wall (café)
  maple('z', AZ0 + 0.2, AZ1 - 0.2, AX0 + 0.125, 1, 0, 3.4);
  // courtyard curtain wall: glazing, deep light-grey mullions, the slab band
  ik.quad('window', [AX1, 0, AZ1 + 0.06], [AX0, 0, AZ1 + 0.06], [AX0, H2, AZ1 + 0.06], [AX1, H2, AZ1 + 0.06]);
  for (let x = AX0; x <= AX1 + 0.01; x += 1.5) ik.box('metal', x - 0.05, 0, AZ1 - 0.14, x + 0.05, H2, AZ1 + 0.04, { color: '#c4c8cb' });
  for (const y of [0.05, 2.7, 6.7]) ik.box('metal', AX0, y, AZ1 - 0.12, AX1, y + 0.08, AZ1 + 0.04, { color: '#c4c8cb' });
  ik.box('paint', AX0, H1 - SL - 0.1, AZ1 - 0.2, AX1, H1, AZ1 + 0.04, { color: C.red });
  ik.solidBox(AX0, AZ1, AX1, AZ1 + 0.3, 0, H2);
  // second-floor slab with the opening: four strips, three chamfer triangles, the bridge
  const slab = (x0, z0, x1, z1) => ik.floor(SLATE, x0, z0, x1, z1, H1, { thick: SL, color: C.slate, skip: 'b', under: 'paint', underColor: C.ceilW });
  slab(AX0, AZ0, AX1, VZ0); slab(AX0, VZ1, AX1, AZ1); slab(AX0, VZ0, VX0, VZ1); slab(VX1, VZ0, AX1, VZ1);
  slab(VX0, BZ0, VX1, BZ1);
  slabPoly([[VX0, VZ0], [VX0 + CF, VZ0], [VX0, VZ0 + CF]], H1);
  slabPoly([[VX1, VZ0], [VX1, VZ0 + CF], [VX1 - CF, VZ0]], H1);
  slabPoly([[VX1, VZ1], [VX1 - CF, VZ1], [VX1, VZ1 - CF]], H1);
  downlights(AX0, AZ0, AX1, VZ0, H1 - SL - 0.01, 2.6); downlights(AX0, VZ1, AX1, AZ1, H1 - SL - 0.01, 2.4);
  downlights(AX0, VZ0, VX0, VZ1, H1 - SL - 0.01, 2.6); downlights(VX1, VZ0, AX1, VZ1, H1 - SL - 0.01, 2.6);
  // the opening's edge: red steel edge beams and stainless mesh railings (a gap where the stair arrives)
  const STZ0 = 27.15, STZ1 = 28.85, STX0 = VX0, STX1 = -8.6;   // stair: climbs west->east (toward -x)
  const edges = [
    [VX0, VZ0 + CF, VX0, BZ0], [VX0, BZ1, VX0, STZ0], [VX0, VZ1, VX1 - CF, VZ1], [VX1 - CF, VZ1, VX1, VZ1 - CF], [VX1, VZ1 - CF, VX1, BZ1],
    [VX1, BZ0, VX1, VZ0 + CF], [VX1, VZ0 + CF, VX1 - CF, VZ0], [VX1 - CF, VZ0, VX0 + CF, VZ0], [VX0 + CF, VZ0, VX0, VZ0 + CF],
    [VX0, BZ0, VX1, BZ0], [VX1, BZ1, VX0, BZ1],
  ];
  for (const [x0, z0, x1, z1] of edges) { beam('paint', x0, z0, x1, z1, H1 - 0.85, H1 - 0.01, 0.3, C.red); ik.railing(x0, z0, x1, z1, H1, { h: 1.07, mat: 'steel' }); railSolid(x0, z0, x1, z1, H1); }
  beam('paint', VX0, STZ1 + 0.05, VX0, VZ1, H1 - 0.85, H1 - 0.05, 0.3, C.red);
  // red columns at the opening
  for (const [x, z] of [[VX0 - 0.35, VZ0 + CF + 0.6], [VX1 + 0.35, VZ0 + CF + 0.6], [VX0 - 0.35, BZ1 + 1.4], [VX1 + 0.35, BZ1 + 1.4]]) redColumn(x, z, 0, H2);
  // the stair: red stringers, grey treads, mesh rail on the open side, a ground-face block wall on the other
  ik.stairs(STX0, STZ0, STX1, STZ1, 0, H1, '-x', { mat: 'steel', color: '#6c7076', rail: 'left', railMat: 'steel' });
  {
    const L = STX1 - STX0, ang = Math.atan2(H1, L);
    for (const z of [STZ0 - 0.04, STZ1 + 0.02]) ik.geo('paint', new THREE.BoxGeometry(Math.hypot(L, H1) + 0.2, 0.42, 0.07), (STX0 + STX1) / 2, H1 / 2 - 0.12, z, { rz: -ang, color: C.red });
    ik.quad('glass', [STX1, 0.15, STZ0 + 0.05], [STX0, H1 + 0.15, STZ0 + 0.05], [STX0, H1 + 0.98, STZ0 + 0.05], [STX1, 0.98, STZ0 + 0.05], '#c6ccd0');
    // nothing walks under the flight: stepped solids beneath it
    for (let k = 1; k < 6; k++) { const xa = STX1 - (k + 1) * L / 6 - 0.05, xb = STX1 - k * L / 6, hmin = H1 * k / 6; ik.solidBox(xa, STZ0 - 0.05, xb, STZ1, 0, hmin - 0.3); }
    ik.solid([[STX0, STZ0 - 0.14], [STX1 + 0.1, STZ0 - 0.14], [STX1 + 0.1, STZ0 - 0.02], [STX0, STZ0 - 0.02]], 0.3, H1 + 1.1);
  }
  W(STX0, VZ1, STX1, VZ1, 0, H1 - SL, { thick: 0.2, color: C.cmu, m: 'paint' });
  for (let y = 0.2; y < H1 - SL; y += 0.2) ik.box('matte', STX0, y, VZ1 - 0.106, STX1, y + 0.012, VZ1 - 0.1, { color: '#3e4145' });
  ik.box('matte', STX1 - 1.3, 0, STZ0 - 1.0, STX1 - 0.5, 0.95, STZ0 - 0.55, { color: '#1d1e20' });   // recycling station
  // museum cases along the east wall: ILLIAC I, ILLIAC II, PLATO, HAL 9000
  const vitrine = (z, lab, fill) => {
    const x0 = AX0 + 0.15, x1 = AX0 + 1.0;
    ik.box('wood', x0, 0, z - 0.95, x1, 0.8, z + 0.95, { color: '#3b3330', collide: true });
    ik.box('glass', x0, 0.8, z - 0.95, x1, 2.25, z + 0.95, { collide: [0.8, 2.25] });
    ik.box('glow', x0 + 0.05, 2.22, z - 0.9, x1 - 0.05, 2.24, z + 0.9, { color: hc('#fff6e8', 2.2) });
    ik.box('matte', x0, 2.25, z - 0.95, x1, 2.35, z + 0.95, { color: '#2a2b2e' });
    panel(SIGN, lab, x1 + 0.005, 0.62, z, 0.62, 0.16, PI / 2);
    fill(x0, x1, z);
  };
  vitrine(14.6, A.lIlliac1, (x0, x1, z) => {   // a chassis of vacuum tubes
    ik.box('metal', x0 + 0.15, 0.8, z - 0.55, x0 + 0.55, 2.1, z + 0.55, { color: '#5d6166' });
    for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) ik.cyl('glow', x0 + 0.58, 0.95 + r * 0.19, z - 0.45 + k * 0.15, 0.025, 0.025, 0.1, { seg: 6, color: hc('#ffb066', 1.2 + ((r + k) % 3) * 0.3) });
  });
  vitrine(17.8, A.lIlliac2, (x0, x1, z) => {   // transistor boards in a rack
    ik.box('metal', x0 + 0.1, 0.8, z - 0.6, x0 + 0.3, 2.05, z + 0.6, { color: '#4a4e53' });
    for (let k = 0; k < 8; k++) ik.box('plastic', x0 + 0.3, 0.9 + k * 0.14, z - 0.5, x0 + 0.33, 1.0 + k * 0.14, z + 0.5, { color: k % 2 ? '#2f6b3a' : '#3f7d45' });
  });
  vitrine(21.0, A.lPlato, (x0, x1, z) => {     // a PLATO terminal with its orange plasma panel
    ik.box('plastic', x0 + 0.15, 0.8, z - 0.45, x0 + 0.75, 1.5, z + 0.45, { color: '#cbbf9f' });
    panel(GLOW, A.plato, x0 + 0.755, 1.2, z, 0.62, 0.48, PI / 2, glowK(1.3));
    ik.box('plastic', x0 + 0.45, 0.8, z - 0.42, x0 + 0.8, 0.86, z + 0.42, { color: '#bdb194' });
  });
  vitrine(24.2, A.lHal, (x0, x1, z) => {       // HAL 9000's panel
    ik.box('matte', x0 + 0.2, 0.8, z - 0.2, x0 + 0.3, 2.1, z + 0.2, { color: '#151516' });
    panel(GLOW, A.hal, x0 + 0.305, 1.45, z, 0.32, 0.68, PI / 2, glowK(1.4));
  });
  // Espresso Royale: counter facing east, espresso bar against the wall, pastry case, menu boards
  ik.counter(-3.75, 23.9, 5.6, PI / 2, { body: 'wood', bodyColor: '#4b3326', top: 'marble', topColor: '#e8e4dc', h: 1.05 });
  ik.box('wood', AX1 - 0.6, 0, 20.6, AX1 - 0.125, 0.92, 27.4, { color: '#4b3326', collide: true });
  ik.box('marble', AX1 - 0.63, 0.92, 20.6, AX1 - 0.125, 0.96, 27.4, { color: '#e8e4dc' });
  ik.box('chrome', AX1 - 0.56, 0.96, 22.3, AX1 - 0.15, 1.42, 23.6, { color: '#c9ccd0' });          // espresso machine
  for (const z of [22.6, 23.0, 23.4]) ik.box('matte', AX1 - 0.62, 1.2, z - 0.04, AX1 - 0.56, 1.28, z + 0.04, { color: '#151515' });
  for (const z of [24.3, 24.8]) { ik.cyl('chrome', AX1 - 0.45, 0.96, z, 0.09, 0.1, 0.32, { color: '#b9bdc1' }); ik.cyl('glass', AX1 - 0.45, 1.28, z, 0.08, 0.1, 0.2, {}); }   // grinders
  for (let i = 0; i < 4; i++) ik.cyl('plastic', AX1 - 0.4, 0.96, 25.6 + i * 0.12, 0.045, 0.04, 0.42, { color: '#f3f1ec', seg: 8 });   // cup stacks
  ik.box('glass', -4.06, 1.05, 25.6, -3.44, 1.5, 26.6, {});
  ik.box('glow', -4.02, 1.06, 25.65, -3.48, 1.08, 26.55, { color: hc('#fff1dc', 1.6) });
  panel(SIGN, A.pastry, -4.075, 1.27, 26.1, 0.9, 0.34, -PI / 2);
  panel(GLOW, A.er, AX1 - 0.14, 3.55, 23.9, 3.4, 0.61, -PI / 2, glowK(1.25));
  panel(GLOW, A.menu1, AX1 - 0.14, 2.45, 22.6, 1.55, 0.94, -PI / 2, glowK(1.05));
  panel(GLOW, A.menu2, AX1 - 0.14, 2.45, 25.2, 1.55, 0.94, -PI / 2, glowK(1.05));
  for (let i = 0; i < 3; i++) ik.pendant(-4.75, H1 - SL, 22.4 + i * 1.5, { drop: 1.3, r: 0.18, shade: '#1f2326', k: 4 });
  // café tables under the drum, lounge chairs by the courtyard glass
  const tableSet = (x, z, n, y = 0, o = {}) => {
    ik.roundTable(x, z, 0.42, { y, top: 'wood', topColor: '#c9a06c', leg: 'metal', legColor: '#222' });
    for (let i = 0; i < n; i++) { const a = (o.a0 ?? 0.4) + i / n * PI * 2, dx = Math.sin(a) * 0.72, dz = Math.cos(a) * 0.72; ik.chair(x + dx, z + dz, Math.atan2(-dx, -dz), { y, color: o.color || '#2a2b2e', mat: 'plastic' }); }
  };
  tableSet(-13.2, 19.4, 3); tableSet(-9.9, 19.4, 2, 0, { a0: PI / 2 }); tableSet(-14.4, 22.6, 3, 0, { a0: 1.2 }); tableSet(-10.4, 22.4, 3);
  tableSet(-12.4, 25.6, 2, 0, { a0: PI / 2 });
  for (const x of [-18.6, -17.5, -7.5, -6.2, -5.0]) ik.sofa(x, 30.0, 0.95, PI, { mat: 'leather', color: '#1c1c1e', d: 0.8 });
  ik.table(-18.0, 28.8, 0.9, 0.5, { h: 0.42, top: 'wood', topColor: '#c9a06c' });
  ik.plant(-18.9, 26.6, { s: 1.3 }); ik.plant(-3.4, 29.8, { s: 1.2 }); ik.bin(-4.0, 19.5, { color: '#1d1e20' });

  // ------------------------------------------------------------------ the copper drum, skylight and the second floor's ceiling
  {
    const NS = 36, P3 = (a, y, r = DR) => [DCX + r * Math.cos(a), y, DCZ + r * Math.sin(a)];
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < NS; i++) {
      const a0 = i / NS * PI * 2, a1 = (i + 1) / NS * PI * 2;
      for (let k = 0; k < 4; k++) {
        const y0 = H2 + k * (DY1 - H2) / 4, y1 = y0 + (DY1 - H2) / 4, v = rnd();
        const colr = v < 0.05 ? '#66705a' : v < 0.35 ? '#4f7b70' : v < 0.8 ? '#5b8a7d' : '#6c9c8e';
        ik.quad('matte', P3(a0, y0), P3(a1, y0), P3(a1, y1), P3(a0, y1), colr);
      }
      const [sx, , sz] = P3(a0, 0, DR - 0.03);
      ik.boxC('matte', sx, H2, sz, 0.05, DY1 - H2, 0.05, { color: '#3f5f56' });
      for (const f of [1 / 3, 2 / 3]) { const [mx, , mz] = P3(a0 + (a1 - a0) * f, 0, DR - 0.025); ik.boxC('matte', mx, H2, mz, 0.035, DY1 - H2, 0.035, { color: '#466a60' }); }
      if (i % 5 === 2) { const b0 = a0 + (a1 - a0) * 0.36, b1 = a0 + (a1 - a0) * 0.64; ik.quad('window', P3(b0, 10.4, DR - 0.02), P3(b1, 10.4, DR - 0.02), P3(b1, 13.8, DR - 0.02), P3(b0, 13.8, DR - 0.02)); }
      ik.tube(REDP, P3(a0, H2 + 0.1, DR - 0.12), P3(a1, H2 + 0.1, DR - 0.12), 0.14, 6);   // red ring beam at the drum's foot
      // skylight: glazing up to a shallow apex
      ik.quad('window', P3(a0, DY1), P3(a1, DY1), [DCX, 16.8, DCZ], [DCX, 16.8, DCZ], '#9fb8cf');
      if (i % 2 === 0) ik.tube('steel', P3(a0, DY1 - 0.02), [DCX, 16.78, DCZ], 0.035, 5);
    }
    for (let i = 0; i < NS; i++) { const a0 = i / NS * PI * 2, a1 = (i + 1) / NS * PI * 2; ik.tube('steel', P3(a0, DY1 - 0.01), P3(a1, DY1 - 0.01), 0.05, 5); for (const f of [0.3, 0.55, 0.78]) ik.tube('steel', [DCX + DR * f * Math.cos(a0), DY1 + (1 - f) * 1.4 - 0.02, DCZ + DR * f * Math.sin(a0)], [DCX + DR * f * Math.cos(a1), DY1 + (1 - f) * 1.4 - 0.02, DCZ + DR * f * Math.sin(a1)], 0.03, 5); }
    // red steel struts across the skylight, and a raking V from the drum's foot (as in the photos)
    for (const dz of [-3.2, 0, 3.2]) { const hw = Math.sqrt(DR * DR - dz * dz) - 0.1; ik.box('paint', DCX - hw, DY1 - 0.55, DCZ + dz - 0.13, DCX + hw, DY1 - 0.05, DCZ + dz + 0.13, { color: C.redD }); }
    ik.tube(REDP, [DCX - 5.0, H2 + 0.2, DCZ - 4.9], [DCX - 0.6, DY1 - 0.4, DCZ - 0.2], 0.15, 8);
    ik.tube(REDP, [DCX - 5.0, H2 + 0.2, DCZ - 4.9], [DCX - 4.6, DY1 - 0.4, DCZ + 3.0], 0.15, 8);
    // the second floor's ceiling: a flat plane with the drum's round opening
    const sh = new THREE.Shape([new THREE.Vector2(AX0, AZ0), new THREE.Vector2(AX1, AZ0), new THREE.Vector2(AX1, AZ1), new THREE.Vector2(AX0, AZ1)]);
    sh.holes.push(new THREE.Path().absarc(DCX, DCZ, DR, 0, PI * 2, true));
    ik.geo({ preset: 'paint', noShadow: true }, new THREE.ShapeGeometry(sh, 24), 0, H2, 0, { rx: PI / 2, color: C.ceilW });
    for (const [x0, z0, x1, z1] of [[AX0, AZ0, AX1, DCZ - DR], [AX0, DCZ + DR, AX1, AZ1], [AX0, AZ0, DCX - DR, AZ1], [DCX + DR, AZ0, AX1, AZ1]]) ik.ceilZone([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H2);
    for (const [x, z] of [[-18.9, 14], [-15, 14], [-8, 14], [-4, 14], [-18.9, 30], [-4, 30], [-3.1, 20], [-3.1, 26], [-19, 20], [-19, 26]]) ik.lightPanel(x, H2 - 0.01, z, 0.22, 0.22, { k: 3.2 });
  }

  // ------------------------------------------------------------------ the second floor (balcony ring)
  W(AX0, AZ0, AX1, AZ0, H1, H2, { color: C.white }); W(AX0, AZ0, AX0, AZ1, H1, H2, { color: C.white }); W(AX1, AZ0, AX1, AZ1, H1, H2, { color: C.white });
  door('x', -17.6, AZ0 + 0.125, 1, H1, 1.0, A.r2405); door('x', -4.6, AZ0 + 0.125, 1, H1, 1.0, A.r2406); door('z', 14.6, AX0 + 0.125, 1, H1, 1.0, A.r2407);
  panel(SIGN, A.wb[1], -11.0, H1 + 1.6, AZ0 + 0.14, 3.2, 1.5, 0); ik.box('steel', -12.6, H1 + 0.8, AZ0 + 0.125, -9.4, H1 + 0.83, AZ0 + 0.22);
  panel(SIGN, A.wb[2], AX0 + 0.14, H1 + 1.6, 21.0, 3.0, 1.4, PI / 2);
  panel(SIGN, A.wb[3], AX1 - 0.14, H1 + 1.6, 22.5, 3.0, 1.4, -PI / 2);
  panel(SIGN, A.banner, AX0 + 0.14, H1 + 3.1, 25.5, 5.2, 0.82, PI / 2);
  ik.table(-15.2, 14.9, 1.8, 0.9, { y: H1, top: 'wood', topColor: C.mapleL, leg: 'metal', legColor: '#2b2d30' });
  for (const [dx, dz, r] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, PI], [0.45, 0.75, PI]]) ik.chair(-15.2 + dx, 14.9 + dz, r, { y: H1, color: '#33373d' });
  ik.table(-8.2, 14.9, 1.8, 0.9, { y: H1, top: 'wood', topColor: C.mapleL, leg: 'metal', legColor: '#2b2d30' });
  for (const [dx, dz, r] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [0.45, 0.75, PI]]) ik.chair(-8.2 + dx, 14.9 + dz, r, { y: H1, color: '#33373d' });
  ik.sofa(-19.2, 20.6, 1.9, PI / 2, { y: H1, color: '#4e5a68' }); ik.sofa(-19.2, 26.4, 1.9, PI / 2, { y: H1, color: '#4e5a68' });
  ik.table(-17.9, 20.6, 0.55, 1.1, { y: H1, h: 0.42, top: 'wood', topColor: C.mapleL });
  for (const z of [19.4, 25.5]) { ik.table(-4.4, z, 0.9, 1.6, { y: H1, top: 'wood', topColor: C.mapleL, leg: 'metal', legColor: '#2b2d30' }); ik.chair(-3.5, z - 0.4, -PI / 2, { y: H1, color: '#33373d' }); ik.chair(-3.5, z + 0.4, -PI / 2, { y: H1, color: '#33373d' }); ik.chair(-5.3, z, PI / 2, { y: H1, color: '#33373d' }); }
  ik.box('wood', AX0 + 0.6, H1 + 0.98, AZ1 - 0.55, AX1 - 0.6, H1 + 1.03, AZ1 - 0.15, { color: C.mapleL });   // counter at the glass
  for (let x = -18.6; x < -3; x += 1.4) ik.stool(x, AZ1 - 0.85, { y: H1, h: 0.75 });
  ik.solidBox(AX0 + 0.6, AZ1 - 0.55, AX1 - 0.6, AZ1 - 0.15, H1, H1 + 1.03);
  ik.plant(-19.1, 13.4, { y: H1, s: 1.1 }); ik.plant(-2.9, 13.4, { y: H1, s: 1.1 });

  // ------------------------------------------------------------------ lecture hall 1404
  {
    const STEP = 1.6 / 9, RD = 1.05, ZF = 23.5;                           // nine tiers down to the stage at -1.6
    W(LX0, LZ0, LX0, LZ1, -1.6, 4.2, { color: C.beige }); W(LX1, LZ0, LX1, LZ1, -1.6, 4.2, { color: C.beige }); W(LX0, LZ1, LX1, LZ1, -1.6, 4.2, { color: C.beige });
    W(LX0, LZ0, LX1, LZ0, 0, 4.2, { color: C.beige, openings: [{ at: 0.7, w: 1.5, y0: 0, y1: 2.3 }, { at: 13.3, w: 1.5, y0: 0, y1: 2.3 }] });
    maple('x', -34.6, -23.9, LZ0 - 0.125, -1, 0, 1.1, 2.4);
    panel(SIGN, A.r1404, LX0 + 2.5, 1.55, LZ0 - 0.165, 0.18, 0.22, PI); panel(SIGN, A.r1404, LX1 - 2.45, 1.55, LZ0 - 0.165, 0.18, 0.22, PI);
    ik.ceiling('ceiling', LX0, LZ0, LX1, LZ1, 4.2);
    ik.floor('carpet', LX0, ZF, LX1, LZ1, -1.6, { color: '#8a6a4f' });
    // wainscot, steel band, pendants
    maple('z', LZ0, LZ1, LX0 + 0.125, 1, -1.6, 0.75); maple('z', LZ0, LZ1, LX1 - 0.125, -1, -1.6, 0.75);
    maple('x', LX0, LX1, LZ1 - 0.125, -1, -1.6, 0.75);
    for (const x of [LX0 + 0.13, LX1 - 0.16]) ik.box('steel', x, 2.15, LZ0, x + 0.03, 2.2, LZ1);
    for (const x of [LX0 + 0.45, LX1 - 0.45]) for (const z of [15.0, 18.4, 21.8, 25.2]) { ik.tube('metal', [x, 4.2, z], [x, 2.75, z], 0.006, 4); ik.cyl('glow', x, 2.25, z, 0.085, 0.085, 0.5, { seg: 12, color: hc('#fff4e2', 2.6) }); ik.cyl('steel', x, 2.72, z, 0.09, 0.09, 0.04, { seg: 12 }); }
    for (const z of [15.2, 18.2, 21.2, 24.2, 27.4]) ik.lightPanel((LX0 + LX1) / 2, 4.19, z, 14.4, 0.1, { k: 3.0 });
    panel(SIGN, A.clock, LX0 + 0.14, 2.9, 25.5, 0.36, 0.36, PI / 2);
    // tiers: carpeted risers, long tables with maple fronts, black task chairs, aisle rails
    const SECT = [[-36.75, -33.55], [-32.55, -26.25], [-25.25, -21.75]];
    for (let i = 0; i < 9; i++) {
      const zb = ZF - RD * i, za = i === 8 ? LZ0 : zb - RD, y = -1.6 + STEP * (i + 1);
      ik.box({ preset: 'carpet' }, LX0, -1.6, za, LX1, y, zb, { color: '#8a6a4f', skip: 'b' });
      ik.box('matte', LX0, y - 0.03, zb - 0.02, LX1, y + 0.005, zb + 0.004, { color: '#5b4635' });   // nosing
      ik.floorZone([[LX0, za], [LX1, za], [LX1, zb], [LX0, zb]], y);
      for (const [x0, x1] of SECT) {
        const tz0 = zb - 0.5, tz1 = zb - 0.06;
        ik.box('plastic', x0, y + 0.71, tz0, x1, y + 0.75, tz1, { color: '#b3b0a9' });
        ik.box('wood', x0 + 0.02, y, tz1 - 0.03, x1 - 0.02, y + 0.71, tz1, { color: C.maple });
        for (const ex of [x0 + 0.02, x1 - 0.05]) ik.box('wood', ex, y, tz0, ex + 0.03, y + 0.71, tz1, { color: C.maple });
        ik.solidBox(x0, tz0, x1, tz1, y, y + 0.75);
        for (let x = x0 + 0.42; x < x1 - 0.3; x += 0.8) {   // simple task chair (seat, back, post, base)
          const cz = zb - 0.82;
          ik.box('fabric', x - 0.25, y + 0.42, cz - 0.23, x + 0.25, y + 0.49, cz + 0.23, { color: '#232427' });
          ik.box('fabric', x - 0.23, y + 0.58, cz - 0.31, x + 0.23, y + 1.06, cz - 0.24, { color: '#2a2b2f' });
          ik.box('metal', x - 0.03, y + 0.49, cz - 0.3, x + 0.03, y + 0.6, cz - 0.25, { color: '#2b2c2e' });
          ik.box('metal', x - 0.025, y + 0.05, cz - 0.025, x + 0.025, y + 0.42, cz + 0.025, { color: '#2b2c2e' });
          ik.box('metal', x - 0.28, y, cz - 0.03, x + 0.28, y + 0.05, cz + 0.03, { color: '#2b2c2e' }); ik.box('metal', x - 0.03, y, cz - 0.28, x + 0.03, y + 0.05, cz + 0.28, { color: '#2b2c2e' });
        }
      }
    }
    for (const x of [-33.5, -26.2]) { const y0 = -1.6 + STEP, y8 = 0; ik.tube('steel', [x, y8 + 0.9, 13.6], [x, y0 + 0.9, ZF - 0.4], 0.025); for (let k = 0; k < 5; k++) { const f = k / 4, z = 13.6 + (ZF - 0.4 - 13.6) * f, yy = y8 + (y0 - y8) * f; ik.tube('steel', [x, yy, z], [x, yy + 0.9, z], 0.02); } ik.solidBox(x - 0.04, 13.6, x + 0.04, ZF - 0.4, -1.6, 1.0); }
    // screens: the big centre one and two angled side ones; whiteboard; lectern; projectors
    const SCX = (LX0 + LX1) / 2;
    ik.box('matte', SCX - 3.05, 0.55, LZ1 - 0.2, SCX + 3.05, 3.95, LZ1 - 0.125, { color: '#d9d9d6' });
    panel(GLOW, A.slide, SCX, 2.25, LZ1 - 0.21, 5.9, 3.32, PI, glowK(1.0));
    for (const s of [-1, 1]) {
      const cx = SCX + s * 5.25, ry = PI + s * 0.26, cz = LZ1 - 0.55;
      ik.box('matte', cx - 1.95, 1.3, cz - 0.03, cx + 1.95, 3.85, cz + 0.02, { color: '#d9d9d6', ry: s * 0.26 });
      panel(GLOW, s < 0 ? A.slide : A.slideR, cx + Math.sin(ry) * 0.04, 2.55, cz + Math.cos(ry) * 0.04, s < 0 ? 3.7 : 3.7, s < 0 ? 2.08 : 2.31, ry, glowK(0.95));
    }
    panel(SIGN, A.wb[4], SCX, -0.1, LZ1 - 0.175, 5.0, 1.1, PI);
    ik.box('steel', SCX - 2.5, -0.7, LZ1 - 0.22, SCX + 2.5, -0.67, LZ1 - 0.13);
    {
      const lx = SCX + 2.0, lz = 27.0, Rr = 1.25;           // curved maple lectern, grey top, the presenter inside the curve
      for (let k = 0; k < 5; k++) {
        const f0 = -0.95 + k * 0.38, f1 = f0 + 0.38, fm = (f0 + f1) / 2, chord = 2 * Rr * Math.sin(0.19) + 0.04;
        const px = lx + Rr * Math.sin(fm), pz = lz - Rr * Math.cos(fm);
        ik.boxC('wood', px, -1.6, pz, chord, 0.95, 0.55, { ry: -fm, color: C.maple });
        ik.boxC('plastic', px, -0.65, pz, chord + 0.04, 0.05, 0.62, { ry: -fm, color: '#8f9399' });
        ik.boxC('matte', px - Math.sin(fm) * 0.28, -1.5, pz + Math.cos(fm) * 0.28, chord * 0.7, 0.6, 0.02, { ry: -fm, color: '#1a1b1d' });
      }
      ik.solidCircle(lx, lz - 0.9, 0.75, -1.6, -0.6);
      ik.box('plastic', lx - 0.32, -0.6, lz - 1.05, lx + 0.32, -0.25, lz - 1.0, { color: '#141518', ry: 0.2 });
      panel(GLOW, A.scr[1], lx, -0.42, lz - 0.99, 0.58, 0.32, 0.2, glowK(1.0));
      ik.box('plastic', lx - 0.85, -0.6, lz - 1.2, lx - 0.55, -0.15, lz - 1.15, { color: '#e8e8e8' });   // document camera arm
      ik.light(SCX, 3.6, 24.5, { k: 5, dist: 14 });
    }
    ik.box('matte', SCX - 0.35, 3.65, 20.6, SCX + 0.35, 3.95, 21.2, { color: '#1b1c1f' }); ik.box('matte', SCX - 0.04, 3.95, 20.86, SCX + 0.04, 4.2, 20.94, { color: '#1b1c1f' });
    for (const s of [-1, 1]) ik.box('plastic', SCX + s * 3.6 - 0.25, 3.85, 26.0, SCX + s * 3.6 + 0.25, 4.0, 26.4, { color: '#f0f0ee' });
    ik.light(SCX, 3.6, 16.0, { k: 4, dist: 12 });
    ik.spot('siebel-1404', lx0404(SCX), 25.0, 'Lecture hall 1404', (game) => game.hud.toast('Siebel 1404', 'The big one. Three screens, a few hundred seats, and a lecture that is recorded, so the back rows are mostly laptops.', 4600), { y: -1.6, r: 1.8 });
  }
  function lx0404(scx) { return scx + 1.2; }

  // ------------------------------------------------------------------ computer lab
  {
    const X0 = 6, X1 = 20, Z0 = AZ0, Z1 = 26;
    ik.room(X0, Z0, X1, Z1, { h: CH, floor: 'carpet', floorColor: '#5f7b77', walls: 'plaster', wallColor: '#e3d8c2', ceil: 'ceiling', doors: { s: [{ at: 20.1 - 8.6, w: 1.6, h: 2.3 }] } });
    panel(SIGN, A.rLab, 9.1, 1.55, Z0 - 0.215, 0.18, 0.22, PI);
    for (let z = Z0 + 1.6; z < Z1; z += 2.4) for (const x of [9, 13, 17]) ik.lightPanel(x, CH - 0.01, z, 1.2, 0.3, { k: 3.0 });
    panel(SIGN, A.wb[0], X1 - 0.015, 1.6, 19.2, 3.4, 1.6, -PI / 2);
    ik.box('steel', X1 - 0.1, 0.78, 17.5, X1, 0.81, 20.9);
    ik.box('plastic', X0 + 0.15, 0, Z1 - 1.0, X0 + 0.85, 1.05, Z1 - 0.2, { color: '#d9dadc', collide: true });   // printer
    ik.box('plastic', X0 + 0.2, 1.05, Z1 - 0.95, X0 + 0.8, 1.15, Z1 - 0.3, { color: '#3a3c40' });
    let n = 0;
    for (const rz of [15.0, 17.8, 20.6, 23.4]) {
      ik.box('wood', 7.0, 0.71, rz - 0.38, 19.0, 0.75, rz + 0.38, { color: C.mapleL });
      for (const x of [7.05, 12.95, 18.9]) ik.box('metal', x, 0, rz - 0.35, x + 0.05, 0.71, rz + 0.35, { color: '#2b2d30' });
      ik.box('matte', 7.0, 0.2, rz + 0.34, 19.0, 0.71, rz + 0.37, { color: '#c9ae86' });
      ik.solidBox(7.0, rz - 0.38, 19.0, rz + 0.38, 0, 0.75);
      for (let k = 0; k < 8; k++) {
        const x = 7.75 + k * 1.5, mz = rz + 0.2;
        ik.box('plastic', x - 0.1, 0.75, mz - 0.06, x + 0.1, 0.77, mz + 0.08, { color: '#141518' });
        ik.box('plastic', x - 0.025, 0.77, mz + 0.02, x + 0.025, 0.95, mz + 0.06, { color: '#141518' });
        ik.box('plastic', x - 0.3, 0.9, mz - 0.02, x + 0.3, 1.25, mz + 0.02, { color: '#121315' });
        panel(GLOW, A.scr[(n++ * 5 + 1) % 6], x, 1.075, mz - 0.023, 0.56, 0.31, PI, glowK(1.05));
        ik.box('plastic', x - 0.22, 0.75, rz - 0.22, x + 0.22, 0.77, rz - 0.08, { color: '#25262a' });
        ik.box('plastic', x + 0.3, 0.75, rz - 0.18, x + 0.36, 0.77, rz - 0.1, { color: '#25262a' });
        ik.box('plastic', x - 0.1, 0, rz + 0.05, x + 0.1, 0.42, rz + 0.33, { color: '#1b1c1f' });   // tower
        ik.officeChair(x, rz - 0.75, 0, { color: '#26282c' });
      }
    }
    ik.light(13, 2.9, 19, { k: 5, dist: 12 });
    ik.spot('siebel-lab', 9.0, 13.6, 'Computer lab', (game) => game.hud.toast('Computer lab', 'Rows of Linux workstations. One terminal has been running make since last night, and nobody dares touch it.', 4600), { r: 1.8 });
  }

  // ------------------------------------------------------------------ collaboration lounge
  W(AX1, 20, 6, 20, 0, CH + 0.3, { color: C.white });
  panel(SIGN, A.wb[0], 2.0, 1.55, 19.86, 3.6, 1.7, PI); ik.box('steel', 0.2, 0.68, 19.8, 3.8, 0.71, 19.88);
  panel(SIGN, A.wb[4], 5.86, 1.55, 16.2, 2.6, 1.22, -PI / 2);
  ik.sofa(0.0, 14.4, 2.0, 0, { color: '#c15a2a' }); ik.sofa(3.8, 14.4, 2.0, 0, { color: '#13294b' });
  ik.table(1.9, 15.6, 1.0, 0.6, { h: 0.42, top: 'wood', topColor: C.mapleL });
  tableSet(-0.4, 17.9, 3, 0, { color: '#33373d' });
  ik.light(2.0, 2.9, 15.5, { k: 4, dist: 10 });

  // ------------------------------------------------------------------ lights
  ik.light(0, 3.9, 4.5, { k: 5, dist: 12 });
  ik.light(-11.5, 3.6, 21.5, { k: 6, dist: 15 });
  ik.light(-4.6, 3.3, 24.0, { color: '#ffe2bd', k: 4, dist: 8 });
  ik.light(DCX, 9.6, DCZ, { color: '#f3f6ff', k: 5, dist: 16 });

  // ------------------------------------------------------------------ spots
  ik.spot('siebel-cafe', -4.75, 23.9, 'Espresso Royale', (game) => game.hud.toast('Espresso Royale', 'The line before a morning lecture reaches halfway across the atrium. Everyone is ordering cold brew.', 4600), { r: 1.6 });

  // ------------------------------------------------------------------ people
  ik.npc(-3.0, 23.3, { pose: 'serve', ry: -PI / 2, name: 'Barista', say: ['Large cold brew? Let me guess: MP due at 11:59.', 'If your tests are red, the espresso is on the house. Kidding. Mostly.'] });
  ik.npc(-4.95, 22.7, { pose: 'stand', ry: PI / 2 });
  ik.npc(-13.2 + Math.sin(0.4) * 0.72, 19.4 + Math.cos(0.4) * 0.72, { pose: 'sit', ry: Math.atan2(-Math.sin(0.4), -Math.cos(0.4)) });
  ik.npc(7.75 + 1.5 * 2, 17.8 - 0.75, { pose: 'type', ry: 0, name: 'Kevin', say: ['My MP passes every test on my machine. The autograder and I are no longer speaking.', 'Score went from 87 to 86 after my fix. Progress is not linear.'] });
  ik.npc(7.75 + 1.5 * 5, 23.4 - 0.75, { pose: 'type', ry: 0 });
  ik.npc(-29.25 + 2.0, 26.75, { pose: 'stand', ry: PI, y: -1.6 });
  ik.npc(-29.73, ZROW(2) - 0.82, { pose: 'sit', ry: 0, y: -1.6 + (1.6 / 9) * 3 });
  ik.npc(-24.03, ZROW(5) - 0.82, { pose: 'sit', ry: 0, y: -1.6 + (1.6 / 9) * 6 });
  ik.npc(18, 10.6, { pose: 'walk', path: [[18, 10.6], [-34, 10.6], [-34, 11.2], [18, 11.2]], speed: 1.2 });
  ik.npc(-5.6, 11.4, { pose: 'walk', path: [[-5.6, 11.4], [-5.6, 18.0], [-17.2, 18.0], [-17.2, 27.6], [-17.2, 14.0], [-5.6, 14.0]], speed: 1.0 });
  ik.npc(-11.3, 23.1, { pose: 'stand', ry: -PI / 2 + 0.3, y: H1 });
  ik.npc(-12.4, 23.9, { pose: 'stand', ry: PI / 2 + 0.3, y: H1 });
  ik.npc(-19.2, 26.4, { pose: 'read', ry: PI / 2, y: H1, name: 'Jordan', say: ['The office hours queue says I am #38. I have been #38 for forty minutes.', 'I said "quick question" at office hours. That was in September.'] });
  ik.npc(2.0, 19.2, { pose: 'stand', ry: 0, name: 'Ana', say: ['CS 225 ruined trees for me. I see a maple and wonder if it is balanced.', 'Draw the rotation on the board. It only makes sense on a whiteboard.'] });
  function ZROW(i) { return 23.5 - 1.05 * i; }
}
