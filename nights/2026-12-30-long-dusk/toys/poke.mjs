// node toys/poke.mjs <file.html> <outdir>: the two hidden finds, the keyboard, and a lot of careless tapping.
import { createRequire } from 'node:module';
import * as C from './cast.ts';
import * as S from './sweep.ts';
import { sweep } from './solve.ts';
const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH + '/playwright');
const [, , file, out] = process.argv;
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true })).newPage();
const bad = []; p.on('pageerror', (e) => bad.push(e.message));
await p.goto('file://' + file);
const get = () => p.evaluate(() => toy.get()); const run = (s) => p.evaluate((t) => toy.run(t), s);
const tap = async (x, y, up = 0) => { const s = await get(); await p.mouse.click((x * 16 + 8 - Math.round(s.cam[0])) * s.scale, (y * 16 + 8 - Math.round(s.cam[1])) * s.scale - up); await run(4); };
const key = async (...k) => { for (const q of k) await p.keyboard.press(q); await run(2.5); };
await p.click('#a'); await key('Space', 'ArrowUp'); await tap(5, 2); await tap(3, 8); await key('Space', 'ArrowDown'); await tap(3, 12);
let s = await get(); console.log('a at', s.at, 'have', s.have, 'lit', JSON.stringify(s.lit.map((l) => l.at)));
await tap(6, 1, 8); await key('Space', 'ArrowLeft'); await p.waitForTimeout(700); s = await get(); console.log('a found', s.found, 'have', s.have, JSON.stringify(s.lit.map((l) => l.at))); await p.screenshot({ path: out + '/find-a.png' });
await p.click('#rooms');
await p.click('#b'); const way = sweep().path.map((m) => m.split(',').map(Number)); for (const q of way.slice(0, way.findIndex((m) => m[1] < 12) + 1)) { await tap(...q); if (process.argv[4]) { const e = await get(); console.log(`${q}`, `${e.at}`, JSON.stringify(e.bales.map((z) => z.at))); } } await tap(5, 8); await tap(6, 8);
s = await get(); await p.waitForTimeout(700); console.log('b at', s.at, 'found', s.found); await p.screenshot({ path: out + '/find-b.png' }); await p.click('#rooms');
if (process.argv[4]) { console.log('errors', bad.length); await b.close(); process.exit(); }
// careless tapping: 12 rounds of each room
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const room of ['a', 'b']) {
  let wins = 0; const when = []; let wet = 0;
  for (let n = 0; n < 12; n++) {
    await p.click('#' + room);
    for (let i = 0; i < 150; i++) {
      const q = await get(); if (q.won) { wins++; when.push(i); break; }
      if (room === 'a' && rnd() < 0.35) { const x = (q.at[0] * 16 + 8 - q.cam[0]) * 2; const y = (q.at[1] * 16 + 6 - q.cam[1]) * 2; const d = C.DIRS[Math.floor(rnd() * 4)]; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + d[0] * 40, y + d[1] * 40); await p.mouse.up(); } else await p.mouse.click(10 + rnd() * 370, 80 + rnd() * 680);
      await run(0.3 + rnd() * 2);
      const e = await get();
      if (e.still) { const ok = room === 'a' ? C.canStand({ at: e.at, have: e.have, lit: e.lit, picked: true }, ...e.at) : S.land(...e.at) || e.bales.some((z) => `${z.at}` === `${e.at}`); if (!ok) { wet++; console.log('WET', JSON.stringify(e)); } }
    }
    await run(1.2); await p.waitForTimeout(750); await p.evaluate(() => document.getElementById('rooms').click());
  }
  console.log(room, 'careless wins', wins, '/ 12 after', when.join(','), 'without footing', wet);
}
await p.click('#b'); await run(1);
console.log('errors', bad.length, bad[0] ?? ''); await b.close();
