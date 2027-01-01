// node toys/play.mjs <file.html> <outdir> <w> <h> [calm]: plays both rooms by touch, along the solver's way.
import { createRequire } from 'node:module';
import { cast, sweep } from './solve.ts';
const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH + '/playwright');
const [, , file, out, w, h, calm] = process.argv;
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH });
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' })).newPage();
const bad = []; p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.goto('file://' + file); await p.waitForTimeout(400);
let n = 0; const shot = (name) => p.screenshot({ path: `${out}/${w}-${String(n++).padStart(2, '0')}-${name}.png` });
await shot('title');
const get = () => p.evaluate(() => toy.get());
const px = (s, [x, y]) => [(x * 16 + 8 - Math.round(s.cam[0])) * s.scale, (y * 16 + 8 - Math.round(s.cam[1])) * s.scale];
const settle = async () => { for (let i = 0; i < 80; i++) { await p.evaluate(() => toy.run(0.2)); const s = await get(); if (s.still && !s.flying && !s.bales.some((q) => q.to)) return s; } throw new Error('never settles ' + JSON.stringify(await get())); };
const D = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
for (const [room, way] of [['a', cast().path], ['b', sweep().path]]) {
  await p.click('#' + room); await p.waitForTimeout(room === 'a' ? 900 : 300); await shot(`${room}-start`);
  for (const move of way) {
    const s = await settle(); const [verb, arg] = move.split(' ');
    if (verb === 'THROW') {
      const [x, y] = px(s, s.at); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + D[arg][0] * 45, y + D[arg][1] * 45, { steps: 4 });
      await p.waitForTimeout(60); await shot(`a-aim-${arg}`); await p.mouse.up(); await p.waitForTimeout(190); await shot(`a-fly-${arg}`);
    } else {
      const to = (verb === 'CALL' ? arg : verb).split(',').map(Number); const [x, y] = px(s, to); if (verb === 'CALL' && y < 70) await p.click('#lantern'); else await p.mouse.click(x, y - (verb === 'CALL' ? 8 : 0));
      const e = await settle(); if (verb !== 'CALL' && `${e.at}` !== `${to}`) throw new Error(`${room}: wanted ${to}, at ${e.at} ${JSON.stringify([e, x, y, await p.evaluate(([a, c]) => document.elementFromPoint(a, c)?.id, [x, y])])}`);
      if (room === 'b' && ['10,17', '4,14', '4,13', '9,11', '3,10', '1,5', '7,4'].includes(move)) { await p.waitForTimeout(300); await shot(`b-${move}`); }
      if (room === 'a' && ['7,12', '5,2'].includes(move)) await shot(`a-${move}`);
    }
  }
  const s = await settle(); await p.waitForTimeout(900); await shot(`${room}-end`); console.log(w, room, 'won', s.won, 'found', s.found);
  await p.click('#rooms');
}
console.log('errors', bad.length, bad.slice(0, 3)); await b.close();
