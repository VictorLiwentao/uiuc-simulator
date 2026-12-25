// Lincoln Hall's Main Quad front as a level: "Four Score and Seven". The ledges are the building's own (the numbers in
// src/landmarks/lincoln-hall.js: sills, belt course, window frames, the portal, the copper eave), and the path between
// them is the first sentence of the Gettysburg Address (1863), thirty words, picking up four score and seven pennies.
// x runs along the wall from its south end as you face it, y up, in metres.
const B = [4.39, 10.742, 17.094, 23.446, 29.798, 36.15, 42.502, 48.854, 55.206, 61.558, 67.91], DOOR = 5;   // the eleven bays
// [x0, x1, y, from which phrase on]: the upper floors' own ledges only count once the path has come up there (before that
// they would catch every high jump from the line below); the eave last of all
const ledges = [[-9, 82, 0, -1]];                                      // (the ground: nothing under it to drop to)
B.forEach((u, i) => {
  if (i !== DOOR) ledges.push([u - 1.72, u + 1.72, 1.85, 0], [u - 1.84, u + 1.84, 10.32, 2]);
  ledges.push([u - 2.0, u + 2.0, 13.43, 2]);
});
ledges.push([-0.15, 32.0, 5.45, 0], [40.3, 72.45, 5.45, 0], [31.5, 40.8, 9.4, 0], [33.5, 38.8, 10.44, 0], [-0.9, 73.2, 16.02, 4]);

const arc = (x0, y0, x1, y1, h, n) => Array.from({ length: n }, (_, i) => { const k = n > 1 ? i / (n - 1) : 0.5; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + h * 4 * k * (1 - k)]; });
const wave = (x0, x1, y, a, waves, n) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return [x0 + (x1 - x0) * k, y + a * Math.sin(k * waves * Math.PI * 2)]; });

export const LINCOLN = {
  id: 'lincoln', name: 'Four Score and Seven', place: 'Lincoln Hall', w: 72.3, top: 24, start: [2.2, 0], ledges,
  building: 'r11741953', door: [1.45, 0],
  medals: [60, 85, 130],
  // the first two lines of the "Battle Hymn of the Republic" (1862), a note a word (midi)
  tune: [67, 67, 67, 67, 65, 64, 67, 72, 74, 76, 76, 76, 74, 72, 72, 71, 69, 69, 69, 71, 72, 71, 72, 69, 67, 69, 67, 74, 71, 72],
  // words-check: say (each tip is a pair: with keys, on a phone)
  phrases: [
    // 1: along the ground floor. Run and jump
    { tip: ['<b>Touch every word.</b> <kbd>A</kbd> <kbd>D</kbd> run, <kbd>Space</kbd> jumps. Hold it to jump higher.', '<b>Touch every word.</b> Run with the left side, jump with the right. Hold to jump higher.'],
      words: [{ s: 'FOUR', x: 10.0, y: 3.0 }, { s: 'SCORE', x: 15.4, y: 6.6 }, { s: 'AND', x: 20.2, y: 8.0 }, { s: 'SEVEN', x: 24.7, y: 7.1 }, { s: 'YEARS', x: 29.4, y: 8.3, h: 0.86 }, { s: 'AGO', x: 36.15, y: 12.1 }],
      pennies: [...arc(4.4, 2.9, 6.8, 1.6, 0.5, 4), ...arc(12.4, 5.6, 13.2, 6.8, 0.1, 2), ...arc(17.6, 8.4, 18.6, 9.2, 0.2, 2), ...arc(22.0, 9.2, 22.8, 8.8, 0.2, 2), ...arc(32.4, 10.4, 34.0, 11.4, 0.2, 3), ...arc(17.4, 1.0, 23.4, 1.0, 0, 6)] },
    // 2: out over the right half. Top hats throw you up; one word slides
    { tip: ['Bounce on a top hat to go much higher.', 'Bounce on a top hat to go much higher.'],
      words: [{ s: 'OUR', x: 41.4, y: 9.7 }, { s: 'FATHERS', x: 46.0, y: 7.9, h: 0.86, move: [1.0, 0, 1.2] }, { s: 'BROUGHT', x: 54.4, y: 10.8, h: 0.86 }, { s: 'FORTH', x: 59.5, y: 9.3, h: 0.86 }, { s: 'ON', x: 62.9, y: 7.8 }, { s: 'THIS', x: 65.4, y: 9.9, h: 0.86 }, { s: 'CONTINENT', x: 69.1, y: 8.3, h: 0.72 }],
      hats: [[50.6, 5.45]], birds: [[54.0, 63.5, 5.45]],
      pennies: [...arc(38.4, 12.6, 39.4, 11.8, 0.3, 2), ...arc(50.6, 8.4, 50.6, 11.7, 0, 4), ...arc(56.9, 11.6, 57.7, 10.9, 0.2, 2), ...arc(61.3, 10.0, 62.0, 9.4, 0.2, 2), ...arc(66.6, 11.2, 67.4, 10.3, 0.2, 2)],
      gust: { x: 4.4, lo: 11.2, hi: 15.4, cp: 13.43 } },
    // 3: the next line, on the upper floors. Paper folds into a plane, and wind from an open window lifts it
    { floor: 8.6, tip: ['Press <kbd>Space</kbd> again in the air to fold into a paper plane. Hold it to glide.', 'Tap again in the air to fold into a paper plane. Hold to glide.'],
      words: [{ s: 'A', x: 7.57, y: 14.4, h: 1.15 }, { s: 'NEW', x: 13.92, y: 12.0 }, { s: 'NATION', x: 23.8, y: 15.0 }, { s: 'CONCEIVED', x: 31.6, y: 14.4, h: 0.84 }, { s: 'IN', x: 39.4, y: 14.9 }, { s: 'LIBERTY', x: 47.4, y: 14.9 }],
      winds: [[15.5, 18.7, 10.3, 16.2], [42.0, 44.7, 10.3, 16.2]],
      pennies: [...wave(60, 9, 13.5, 1.7, 2.5, 14), ...arc(17.1, 12.6, 17.1, 16.2, 0, 4), ...arc(35.6, 15.2, 37.4, 14.2, 0.3, 3), ...arc(42.5, 12.8, 42.5, 15.8, 0, 3), ...arc(20.0, 16.8, 20.8, 16.6, 0.1, 2)] },
    // 4: on to the corner. These words let go a moment after you land
    { floor: 8.6, tip: ['These words fall. Keep moving!', 'These words fall. Keep moving!'],
      words: [{ s: 'AND', x: 52.0, y: 12.2, falls: 1 }, { s: 'DEDICATED', x: 57.2, y: 14.6, h: 0.76, falls: 1 }, { s: 'TO', x: 61.9, y: 15.6, falls: 1 }, { s: 'THE', x: 64.3, y: 13.9, falls: 1 }, { s: 'PROPOSITION', x: 69.2, y: 14.5, h: 0.65 }],
      pennies: [...arc(49.9, 14.6, 50.7, 13.8, 0.2, 2), ...arc(60.2, 16.2, 60.8, 16.7, 0.1, 2), ...arc(63.4, 15.2, 64.0, 14.4, 0.1, 2), ...arc(66.0, 14.2, 66.4, 15.0, 0.1, 2)],
      gust: { x: 4.5, lo: 16.3, hi: 21.6, cp: 16.02 } },
    // 5: over the copper eave, against the sky. The last two words hang on one beam
    { floor: 12, tip: ['The last two words balance. Stand on one, and the other goes up.', 'The last two words balance. Stand on one, and the other goes up.'],
      words: [{ s: 'THAT', x: 10.2, y: 18.6 }, { s: 'ALL', x: 15.0, y: 20.4 }, { s: 'MEN', x: 20.4, y: 21.6, move: [0, 1.0, 1.5] }, { s: 'ARE', x: 26.0, y: 23.0 }, { s: 'CREATED', x: 33.0, y: 21.8, with: 'EQUAL' }, { s: 'EQUAL', x: 41.6, y: 21.8, with: 'CREATED' }],
      hats: [[23.4, 16.02], [37.4, 16.02], [46.6, 16.02]], birds: [[12.0, 19.0, 16.02], [27.0, 34.0, 16.02]],
      pennies: [...wave(60, 9, 19.6, 1.9, 2.5, 12), ...arc(23.4, 20.4, 23.4, 23.4, 0, 3), ...arc(28.0, 24.4, 29.4, 23.6, 0.3, 3), ...arc(36.6, 23.4, 38.6, 23.4, 0.8, 4)] },
  ],
  finish: { x: 48.6, y: 24.7, r: 1.5 },
};
if (LINCOLN.phrases.reduce((n, f) => n + f.words.length, 0) !== LINCOLN.tune.length) throw new Error('a note for every word');
