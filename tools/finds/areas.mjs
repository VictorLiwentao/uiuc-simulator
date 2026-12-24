// The parts of campus as the maps and the passport count them: name, middle, how far it reaches and how many stashes it
// gets. Dense where people start and walk, a few in every far corner. (place.mjs writes them into src/finds/stashes.js.)
export const AREAS = [
  ['Main Quad', 0, -30, 190, 13], ['Alma Mater corner', -60, -270, 160, 9], ['Green Street', -400, -330, 260, 14], ['Engineering Quad', 20, -500, 170, 12],
  ['North Campus', 60, -780, 240, 9], ['Goodwin Avenue', 350, -200, 260, 8], ['South Quad', 0, 420, 230, 12], ['Armory and Sixth', -380, 330, 200, 7],
  ['Ikenberry', -780, 500, 250, 8], ['Stadium', -750, 1000, 330, 7], ['Arboretum', 800, 1620, 260, 4], ['Lincoln Avenue', 580, 500, 300, 5],
  ['Research Park', -1300, 1640, 420, 3], ['Downtown Champaign', -1350, -1000, 330, 4], ['Urbana', 1450, -480, 400, 3], ['South Farms', 400, 1540, 330, 2],
].map(([name, x, z, r, n]) => ({ name, x, z, r, n }));
export const areaOf = (x, z) => { let b = -1, bd = 1; AREAS.forEach((a, i) => { const d = Math.hypot(x - a.x, z - a.z) / a.r; if (d < bd) { bd = d; b = i; } }); return b; };   // (-1: between them all)
