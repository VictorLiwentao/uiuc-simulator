// node tools/people/outfits.mjs <port> <outDir> : every outfit (each person data/people has whose clothes are their own,
// people.json entries without "outfit"), shoulders to shoes, for the Clothes page of the picker, rendered by the game
// itself (serve the working tree first: node tools/serve.mjs <port> .). Then faces.py with "outfits".
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [port, outDir, W = '200', H = '352'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: +W, height: +H, deviceScaleFactor: 1 });
const logs = []; page.on('pageerror', e => logs.push('[pageerror] ' + e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
await page.goto(`http://localhost:${port}/?snap&debug&t=10.2&pos=0,20,0`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 180000 });
const ids = await page.evaluate(async () => {
  const A = await import('/src/avatars.js'); const ix = await A.peopleIndex();
  const own = ix.avatars.filter(a => !a.outfit);
  await Promise.all(own.map(a => A.preparePerson(a.id, true)));
  return own.map(a => a.id);
});
fs.mkdirSync(outDir, { recursive: true });
// ($ONLY=id,id,...: just those, to touch up their tiles in the sheet: faces.py with ONLY too)
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const id of ids) {
  if (only && !only.includes(id)) continue;
  await page.evaluate(async (id) => {
    const P = await import('/src/people.js'); const { sim, game } = window; const THREE = game.THREE;
    sim.weather && sim.weather('clear'); game.player.obj.visible = false;
    if (window.__pc) { game.scene.remove(window.__pc.root); }
    const c = window.__pc = new P.Character({ av: id }, { hi: true, seed: 0.5 }); game.scene.add(c.root);
    // lit from the front, turned a little, as the portraits
    const s = game.env.sun.position.clone().sub(game.env.sun.target.position); const yaw = Math.atan2(s.x, s.z) + 0.45;
    c.root.position.set(0, 0, 20); c.root.rotation.y = yaw;
    c.setAct(null); for (let k = 0; k <= 30; k++) c.pose(0, 0, 2 + k / 30);
    c.root.updateMatrixWorld(true);
    // from just under the chin to the shoes, from far off (little perspective)
    const top = c.head.getWorldPosition(new THREE.Vector3()).y - 0.1, mid = top / 2 - 0.01, fov = 16;
    const d = (top / 2 + 0.05) / Math.tan(fov / 2 * Math.PI / 180), f = new THREE.Vector3(Math.sin(yaw - 0.25), 0, Math.cos(yaw - 0.25));
    sim.cam(c.root.position.x + f.x * d, mid + 0.25, c.root.position.z + f.z * d, c.root.position.x, mid, c.root.position.z);
    game.camera.fov = fov; game.camera.updateProjectionMatrix();
    sim.step(1, 1 / 60);
    await new Promise(r => setTimeout(r, 900));
  }, id);
  const d = await page.evaluate(() => window.sim.snap());
  fs.writeFileSync(`${outDir}/${id}.png`, Buffer.from(d.split(',')[1], 'base64'));
}
console.log(ids.length, 'outfits');
for (const l of [...new Set(logs)].slice(0, 10)) console.log(l);
await browser.close();
