// Where each landmark module draws: the map cells its meshes overlap, noted by the game as each module is built (the
// page must be opened with ?areas). tools/landmark-areas.mjs writes them to src/landmarks/areas.js; tools/check.mjs
// checks the build still matches. measureAreas runs in the page, after game.landmarks.buildAll().

// returns { name: [ms, cells, reads?, treeCells?] } for every built module, cells as flat [ix, iz, ...]
// (reads: 1 if it read world._lmTrees; treeCells: where it planted trees, left out when neither)
export function measureAreas() {
  const out = {};
  for (const l of window.game.landmarks.list) {
    const e = [Math.round(l.ms), l.cells || null];
    if (l.reads || (l.treeCells && l.treeCells.length)) e.push(l.reads ? 1 : 0, l.treeCells || []);
    out[l.meta.name] = e;
  }
  return out;
}

// compare a measurement with the recorded table: the cells a module draws in that it did not before, and modules missing
export function compareAreas(now, table) {
  const problems = [];
  for (const [name, [, cells, reads]] of Object.entries(now)) {
    const rec = table[name];
    if (rec && reads && !rec[2]) problems.push(`landmark module "${name}" now reads the trees earlier modules planted, so it must be built after them`);
    if (!cells) { problems.push(`landmark module "${name}" was built without noting its map cells (open the page with ?areas)`); continue; }
    if (!rec) { problems.push(`landmark module "${name}" is not in src/landmarks/areas.js, so it is built at every start`); continue; }
    const have = new Set(); for (let i = 0; i < rec[1].length; i += 2) have.add(rec[1][i] + ',' + rec[1][i + 1]);
    const extra = []; for (let i = 0; i < cells.length; i += 2) { const k = cells[i] + ',' + cells[i + 1]; if (!have.has(k)) extra.push(k); }
    const tHave = new Set(), tNow = now[name][3] || []; for (let i = 0; i < (rec[3] || []).length; i += 2) tHave.add(rec[3][i] + ',' + rec[3][i + 1]);
    for (let i = 0; i < tNow.length; i += 2) if (!tHave.has(tNow[i] + ',' + tNow[i + 1])) { problems.push(`landmark module "${name}" now plants trees outside its recorded tree cells`); break; }
    if (extra.length) problems.push(`landmark module "${name}" now draws in ${extra.length} map cell(s) outside its recorded area (${extra.slice(0, 4).join(' ')}${extra.length > 4 ? ' …' : ''}), so it may be built too late`);
  }
  for (const name of Object.keys(table)) if (!now[name]) problems.push(`src/landmarks/areas.js lists "${name}", which was not built (renamed, removed or failed?)`);
  if (problems.length) problems.push('(refresh the table: npm run areas)');
  return problems;
}
