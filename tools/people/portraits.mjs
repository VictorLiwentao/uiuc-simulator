// node tools/people/portraits.mjs <port> <outDir> : a head-and-shoulders portrait of every person (W x H each), for the
// picker, rendered by the game itself (serve the working tree first: node tools/serve.mjs <port> .). Then faces.py.
// The merch people (people.json "face") are left out: their faces are other people's, on the Face page already.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [port, outDir, W = '192', H = '224'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: +W, height: +H, deviceScaleFactor: 1 });
const logs = []; page.on('pageerror', e => logs.push('[pageerror] ' + e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
await page.goto(`http://localhost:${port}/?snap&debug&t=10.2&pos=0,20,0`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 180000 });
const ids = await page.evaluate(async () => {
  const A = await import('/src/avatars.js'); const ix = await A.peopleIndex(), who = ix.avatars.filter(a => !a.face);
  await Promise.all(who.map(a => A.loadAvatar(a.id)));
  return who.map(a => a.id);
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
    // face the sun, a little to one side, so the face is lit with some modelling
    const s = game.env.sun.position.clone().sub(game.env.sun.target.position); const yaw = Math.atan2(s.x, s.z) + 0.45;
    c.root.position.set(0, 0, 20); c.root.rotation.y = yaw;
    c.setAct(null); for (let k = 0; k <= 30; k++) c.pose(0, 0, 2 + k / 30);
    c.root.updateMatrixWorld(true);
    const h = c.head.getWorldPosition(new THREE.Vector3());
    const f = new THREE.Vector3(Math.sin(yaw - 0.25), 0, Math.cos(yaw - 0.25));
    sim.cam(h.x + f.x * 1.15, h.y + 0.06, h.z + f.z * 1.15, h.x, h.y - 0.02, h.z);
    game.camera.fov = 24; game.camera.updateProjectionMatrix();
    sim.step(1, 1 / 60);
    await new Promise(r => setTimeout(r, 900));
  }, id);
  const d = await page.evaluate(() => window.sim.snap());
  fs.writeFileSync(`${outDir}/${id}.png`, Buffer.from(d.split(',')[1], 'base64'));
}
console.log(ids.length, 'portraits');
for (const l of [...new Set(logs)].slice(0, 10)) console.log(l);
await browser.close();
