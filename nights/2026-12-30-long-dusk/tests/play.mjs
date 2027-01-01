// Plays the slice from beginning to end with taps only, in a real browser.
//   node tests/play.mjs <wheel|root> [folder for pictures] [width height]
// Needs Playwright on NODE_PATH and a built dist/.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { PLACES } = await import('../src/places.ts');
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , gift = 'root', out = '', w = '390', h = '844', calm = '', sharp = '1'] = process.argv;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, deviceScaleFactor: +sharp, reducedMotion: calm === 'calm' ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const wrong = [];
page.on('pageerror', (e) => wrong.push(e.message));
// Everything the walk puts on the screen in words, as it appears.
await page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
  window.said = [];
  for (const id of ['say', 'note', 'talk-text']) new MutationObserver(() => { const t = document.getElementById(id).textContent; if (t) window.said.push(`${id}: ${t}`); }).observe(document.getElementById(id), { childList: true, characterData: true, subtree: true });
}));
await page.goto(`file://${fileURLToPath(new URL('../dist/index.html', import.meta.url))}`);

const state = () => page.evaluate(() => window.longDusk.state());
const said = [];
let shot = 0;
const look = async (name) => { if (out) await page.screenshot({ path: `${out}/${gift}-${String(shot++).padStart(2, '0')}-${name}.png` }); };

/** Lets somebody finish, looks at a carving, or answers the one question. */
async function read(pick = '') {
  await page.waitForTimeout(150);
  const box = page.locator('#talk');
  if (await box.isVisible()) {
    const choice = await page.locator('#talk-choice').isVisible();
    await look(choice ? 'choice' : 'carving');
    await page.locator(choice ? pick || '#talk-yes' : '#talk-close').tap();
    if (choice) { await page.waitForTimeout(1500); await look('given'); await page.waitForTimeout(3200); }
  } else { await page.waitForTimeout(600); await look('say'); await page.waitForTimeout(1500); }
  await page.waitForTimeout(380); // the first moment after a box closes, taps go nowhere
}
async function rest() {
  for (let i = 0; i < 400; i++) { const s = await state(); if (!s.busy && s.mode !== 'panel' && s.mode !== 'scene') return s; await page.waitForTimeout(50); }
  throw new Error(`never came to rest: ${JSON.stringify(await state())}`);
}
/** Taps a tile. If it is off the screen, taps as near as the screen allows and tries again. */
async function tap(x, y, wait = true) {
  const lit = (await state()).lit.join();
  for (let i = 0; i < 12; i++) {
    const [sx, sy] = await page.evaluate(([a, b]) => window.longDusk.screen(a, b), [x, y]);
    // straight at it if nothing is in front, else well clear of the buttons
    const free = await page.evaluate(([a, b]) => document.elementFromPoint(a, b)?.id === 'stage', [sx, sy]);
    const cx = free ? sx : Math.max(12, Math.min(+w - 12, sx));
    let cy = free ? sy : Math.max(+h < 500 ? 62 : 100, Math.min(+h - 80, sy));
    // As near as the screen allows may be on top of a small stone, and that would light it.
    if (!free) for (const c of PLACES[(await state()).place].cups) {
      if (c.at[0] === x && c.at[1] === y) continue;
      const [px, py] = await page.evaluate(([a, b]) => window.longDusk.screen(a, b), c.at);
      if (Math.abs(px - cx) < 60 && Math.abs(py - cy) < 60) cy = py - 60 > 110 ? py - 60 : py + 60;
    }
    await page.touchscreen.tap(cx, cy);
    if (!wait) return;
    await rest();
    await page.waitForTimeout(260);
    if ((await state()).lit.join() !== lit) return; // a tap near the edge of the screen can hit the stone already
    if (await page.locator('#talk').isVisible() || (Math.abs(cx - sx) < 8 && Math.abs(cy - sy) < 8)) return;
  }
}
async function must(what, f) {
  for (let i = 0; i < 150; i++) { if (f(await state())) return; await page.waitForTimeout(100); }
  await look('failed');
  throw new Error(`${what}: ${JSON.stringify(await state())}`);
}

await page.locator('#begin').tap();
await read();
await look('start');
await tap(12, 27);
await page.waitForTimeout(6000);
await must('the shy light comes', (s) => s.flags.shy);
await tap(15, 24); await must('brook', (s) => s.lit.includes('A'));
await page.waitForTimeout(2300); await look('bridge');
await tap(16, 24); await must('bait', (s) => s.lantern === 1);
await tap(11, 16); await read(); await must('orrel', (s) => s.flags.orrel);
await tap(12, 14); await read(); await look('orrel');
await tap(23, 15); await must('mill', (s) => s.place === 'mill'); await rest();
await tap(6, 10); await read();
await look('mill');
await tap(9, 8); await read();
await tap(11, 11); await must('bridge stone', (s) => s.lit.includes('C')); await page.waitForTimeout(900); await look('ford');
await tap(15, 13); await tap(11, 11); await must('the light back', (s) => !s.lit.includes('C') && s.lantern === 1);
await tap(11, 4); await must('weir', (s) => s.flags.weir); await look('weir');
await tap(11, 19); await must('ford stone', (s) => s.lit.includes('E')); await page.waitForTimeout(1200); await look('moths-on-the-ford');
await tap(15, 24); await must('reed stone', (s) => s.lit.includes('F')); await page.waitForTimeout(1200); await look('moths-in-the-reeds');
await tap(8, 20); await tap(11, 19); await must('the light back', (s) => !s.lit.includes('E') && s.lantern === 1); await look('over');
await tap(7, 25); await tap(7, 30, false); await must('underroot', (s) => s.mode === 'scene'); await page.waitForTimeout(800); await look('copycat-before'); await page.waitForTimeout(1700); await look('copycat-took-it'); await rest(); await look('underroot');
await tap(16, 7); await must('top stone', (s) => s.lantern === 0 && s.lit.includes('H')); await page.waitForTimeout(1500); await look('doorway');
await tap(7, 14); await read(); await look('tansy');
await tap(6, 21);
// The copycat: ask the solver for the fewest taps, then tap them out.
const { hallTaps } = await import('../tools/solve.ts');
const s0 = await state();
await look('copycat');
for (const at of hallTaps(s0, s0.at)) { if ((await state()).flags.copy) throw new Error('caught too early'); await tap(...at); await look('hall'); }
await must('copycat', (s) => s.flags.copy);
await tap(7, 14); await read(); await must('barefoot', (s) => s.flags.barefoot); await look('barefoot');
if (gift === 'root') { await tap(5, 13); await read(); await must('root', (s) => s.flags.root && s.lantern === 3); await page.waitForTimeout(1200); await look('root'); await page.waitForTimeout(2600); await look('lake'); await page.waitForTimeout(2400); await rest(); }
await tap(...(await page.evaluate(() => window.longDusk.ways()))[1]); await must('clearing', (s) => s.place === 'clearing'); await rest(); await look('back');
if (gift === 'wheel') {
  await tap(17, 9); await tap(19, 16); await tap(23, 15); await must('mill', (s) => s.place === 'mill'); await rest();
  await tap(9, 8); await read(); await must('wheel', (s) => s.flags.wheel && s.lantern === 3); await page.waitForTimeout(1200); await look('wheel'); await page.waitForTimeout(2600); await look('lake'); await page.waitForTimeout(2400); await rest();
  await tap(6, 10); await read();
  await tap(...(await page.evaluate(() => window.longDusk.ways()))[0]); await must('clearing', (s) => s.place === 'clearing'); await rest();
}
await tap(11, 14); await read();
await page.locator('#open-map').tap(); await page.waitForTimeout(100); await look('map'); await page.locator('#map-close').tap(); await page.waitForTimeout(400);
await page.locator('#open-menu').tap(); await page.waitForTimeout(100); await look('menu'); await page.locator('#menu-close').tap(); await page.waitForTimeout(400);
await tap(9, 2); await must('the ledge', (s) => s.flags.seen);
await page.waitForTimeout(1600); await look('valley');
said.push(...await page.evaluate(() => window.said));
// Left in the middle of the last scene: it has to come back.
await page.reload(); await page.locator('#begin').tap(); await page.waitForTimeout(200);
if ((await state()).mode !== 'valley') throw new Error('the last scene was lost');
for (let i = 0; i < 4; i++) { await page.waitForTimeout(700); await look(`valley${i}`); await page.touchscreen.tap(200, 200); }
await must('the light comes back', (s) => s.mode === 'play' && s.lantern === 3 && !s.lit.includes('Z')); await page.waitForTimeout(900); await look('after');
await tap(14, 2); await read(); await tap(18, 3); await must('ladder', (s) => s.flags.ladder); await look('ladder');
// The carving that the first version put out of reach.
await tap(18, 8); await tap(16, 12); await tap(13, 19); await tap(12, 23); await tap(5, 28); await must('the pond', (s) => s.at[0] === 5 || s.at[0] === 6);
await read(); await must('the pond carving', (s) => s.carvings.includes(0)); await look('island');
// Over the edge, into the valley.
await tap(9, 14); await tap(12, 8); await tap(9, 3); await tap(6, 1); await must('the valley', (s) => s.place === 'valley');
await page.waitForTimeout(calm === 'calm' ? 300 : 1500); await look('ahead'); await rest(); await page.waitForTimeout(400); await look('long-valley');
/** Lights a stone, waits for the Bale to lie down, and takes the light back. */
const send = async (id, x, y, where, name) => {
  await tap(x, y); await must(`a light in ${id}`, (s) => s.lit.includes(id));
  await page.waitForTimeout(700); await look(name);
  await must(`a Bale at ${where}`, (s) => s.bales.some((q) => q.join() === where));
  for (let i = 0; i < 60 && await page.evaluate(() => window.longDusk.herding()); i++) await page.waitForTimeout(100);
  await page.waitForTimeout(300); await look(`${name}-done`);
  await tap(x, y); await must(`the light from ${id}`, (s) => s.lantern === 3);
};
await send('K', 6, 33, '19,33', 'gate');
await tap(12, 28);
await send('S', 12, 27, '12,22', 'pond');
await tap(18, 24); await send('Q', 18, 22, '8,22', 'to-the-carving');
await tap(8, 26); await tap(8, 22); await tap(8, 18); await read(); await must('the carving in the cliff', (s) => s.carvings.includes(6));
await tap(8, 26); await tap(6, 24); await send('P', 6, 22, '16,22', 'pond-across');
await tap(9, 28); await tap(14, 28); await tap(16, 26); await tap(16, 22); await tap(16, 17); await must('over the pond', (s) => s.at[1] <= 17); await look('over');
await tap(7, 14); await send('V', 6, 13, '13,13', 'big-one');
await send('D', 13, 16, '13,11', 'big-two');
// Left in the middle of it: the Bales have to be where they were.
const mid = (await state()).bales.join('|');
await page.reload(); await page.locator('#begin').tap(); await rest();
if ((await state()).bales.join('|') !== mid) throw new Error('the Bales moved while you were away');
await tap(9, 12); await must('the middle stone', (s) => s.at[0] < 12 && s.at[1] === 12);
await tap(9, 11); await must('a light in the middle stone', (s) => s.lit.includes('N')); await page.waitForTimeout(700); await look('big-middle');
await must('a Bale at the right', (s) => s.bales.some((q) => q.join() === '16,11')); await page.waitForTimeout(1500);
await tap(16, 17); await tap(16, 16); await must('the corner', (s) => s.lit.includes('J')); await must('a Bale far up', (s) => s.bales.some((q) => q.join() === '16,7'));
await page.waitForTimeout(1500); await look('big-corner'); await tap(16, 16); await must('the corner light', (s) => s.lantern === 2);
await tap(9, 12); await tap(9, 11); await must('all three', (s) => s.lantern === 3);
await tap(19, 12); await tap(18, 7); await must('the far bank', (s) => s.lit.includes('B')); await must('a Bale at the left', (s) => s.bales.some((q) => q.join() === '10,7'));
await page.waitForTimeout(1500); await look('big-last'); await tap(18, 7); await must('all three again', (s) => s.lantern === 3);
await tap(10, 7); await look('on-the-back'); await tap(12, 7); await read(); await must('the carving in the water', (s) => s.carvings.includes(7));
await tap(12, 3); await look('top');
await tap(12, 2); await page.waitForTimeout(calm === 'calm' ? 900 : 2600); await look('you-came');
await page.locator('#end-close').waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await look('end');
await must('the end of this part', (s) => s.flags.end);
await page.locator('#end-close').tap(); await must('playing on', (s) => s.mode === 'play'); await page.waitForTimeout(600); await look('after-the-end');
await tap(12, 2); await page.waitForTimeout(900); await look('rest-first'); await page.waitForTimeout(1600);
await page.locator('#open-map').tap(); await page.waitForTimeout(100); await look('map-end'); await page.locator('#map-close').tap(); await page.waitForTimeout(400);
const kept = await state();
said.push(...await page.evaluate(() => window.said.splice(0)));
await page.reload(); await page.locator('#begin').tap();
const again = await state();
if (again.place !== kept.place || again.lantern !== kept.lantern || again.at.join() !== kept.at.join() || !again.flags.ladder || !again.flags.end || again.bales.join() !== kept.bales.join()) throw new Error('the save did not hold');
said.push(...await page.evaluate(() => window.said));
await browser.close();
if (process.env.WORDS) console.log(said.join('\n'));
if (wrong.length) throw new Error(wrong.join('\n'));
console.log(`played through with the ${gift}, ${w}x${h}${calm === 'calm' ? ', reduced motion' : ''}: fine`);
