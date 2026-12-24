// The four big worlds, in the order they open. Each loads its own file only when you go there.
export const WORLDS = [
  { id: 'quad', prize: 'kingcrown', name: 'Quad World', line: 'You are a squirrel, and it is autumn. Dive into the leaves, burst out, fly.', need: 0, total: 21, ball: ['#e9b44c', '#7d9b34', '#b4532a'], load: () => import('./quad-look.js') },
  { id: 'corn', prize: 'popcorn', name: 'Harvest World', line: 'Corn that pops, and a harvester that hunts.', need: 5, total: 20, ball: ['#ffd766', '#d98f22', '#7a9a2c'], load: () => import('./corn-look.js') },
  { id: 'bell', prize: 'topper', name: 'Clockwork World', line: 'Everything here moves on the beat.', need: 12, total: 20, ball: ['#f0c766', '#b0762c', '#2b3a78'], load: () => import('./bell-look.js') },
  { id: 'winter', prize: 'snowpal', name: 'Winter World', line: 'Roll a snowball. Then roll a bigger one.', need: 22, total: 20, ball: ['#ffffff', '#b9d9f4', '#6fa3d8'], load: () => import('./winter-look.js') },
];
export const pieces = (s) => { let n = 0; for (const w of WORLDS) n += Object.keys(((s.worlds || {})[w.id] || {}).got || {}).length; return n; };
