// How far does tapping about get you? Each thing to work out, from just before it, with taps at random.
//   node tests/luck.mjs [runs of each] [taps in each] [only those with this in their name]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , runs = '12', taps = '60', only = ''] = process.argv;
const url = `file://${fileURLToPath(new URL('../dist/index.html', import.meta.url))}`;
const f = (...on) => Object.fromEntries(on.map((k) => [k, true]));
const most = ['shy', 'bait', 'orrel', 'weir', 'copy', 'barefoot'];
const over = { place: 'valley', lantern: 3, lit: ['R'], flags: f(...most, 'root', 'seen') };
const THINGS = [
  ['the light that shies away', { at: [11, 30], lantern: 0 }, (s) => s.flags.shy],
  ['the light over the brook', { at: [13, 26], lantern: 1, flags: f('shy') }, (s) => s.flags.bait],
  ['waking Orrel', { at: [16, 25], lantern: 1, lit: ['A'], flags: f('shy', 'bait') }, (s) => s.flags.orrel],
  ['the light on the weir', { place: 'mill', at: [3, 11], lantern: 1, lit: ['A'], flags: f('shy', 'bait', 'orrel') }, (s) => s.flags.weir],
  ['the fords and the moths', { place: 'mill', at: [11, 5], lantern: 2, lit: ['A'], flags: f('shy', 'bait', 'orrel', 'weir') }, (s) => s.place === 'underroot'],
  ['the moths in the doorway', { place: 'underroot', at: [18, 9], lantern: 1, lit: ['A', 'F'], flags: f('shy', 'bait', 'orrel', 'weir') }, (s) => s.place === 'underroot' && s.at[0] < 13 && s.at[1] > 11],
  ['the light that copies you', { place: 'underroot', at: [6, 17], lantern: 0, lit: ['A', 'F', 'H'], flags: f('shy', 'bait', 'orrel', 'weir') }, (s) => s.flags.copy],
  ['the choice', { place: 'underroot', at: [7, 15], lantern: 4, flags: f(...most) }, (s) => s.flags.root || s.flags.wheel],
  ['the ledge', { place: 'clearing', at: [12, 16], lantern: 3, lit: ['R'], flags: f(...most, 'root') }, (s) => s.flags.seen],
  ['a carving on an island', { place: 'clearing', at: [10, 30], lantern: 3, lit: ['R'], flags: f(...most, 'root') }, (s) => s.carvings.length > 0],
  ['valley, the Bale in the gap', { ...over, at: [12, 36] }, (s) => s.place === 'valley' && s.at[1] < 29],
  ['valley, the first pond', { ...over, at: [12, 28], bales: [[19, 33], [12, 25], [10, 13]] }, (s) => s.at[1] < 18],
  ['valley, the big pond', { ...over, at: [12, 17], bales: [[19, 33], [16, 22], [10, 13]] }, (s) => s.at[1] < 5],
  ['valley, the carving in the cliff', { ...over, at: [12, 28], bales: [[19, 33], [12, 25], [10, 13]] }, (s) => s.carvings.includes(6)],
  ['valley, the carving in the water', { ...over, at: [12, 17], bales: [[19, 33], [16, 22], [10, 13]] }, (s) => s.carvings.includes(7)],
].filter(([name]) => name.includes(only));
const browser = await chromium.launch();
let seed = 5;
const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
async function once(state, done) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(url);
  await page.evaluate((s) => localStorage.setItem('long-dusk:save', s), JSON.stringify({ v: 1, maps: 2, been: ['clearing', 'mill', 'underroot'], met: ['orrel', 'mirren', 'tansy', 'ahead'], seconds: 500, state: { place: 'clearing', copy: [13, 21], lit: [], carvings: [], flags: {}, ...state } }));
  await page.reload();
  await page.locator('#begin').click();
  await page.clock.runFor(4000);
  let n = 0;
  const now = () => page.evaluate(() => window.longDusk.state());
  while (n < +taps && !done(await now())) {
    n++;
    await page.touchscreen.tap(10 + rand(370), 70 + rand(690));
    await page.clock.runFor(1500);
    // Boxes are answered at random too.
    for (const id of ['#talk-yes', '#talk-close', '#map-close', '#menu-close', '#end-close']) if (await page.locator(id).isVisible()) { await page.locator(id === '#talk-yes' && rand(2) ? '#talk-no' : id).click(); await page.clock.runFor(500); }
  }
  const won = !!done(await now());
  await ctx.close();
  return won ? n : 0;
}
const out = THINGS.map(() => []);
const jobs = THINGS.flatMap(([, state, done], i) => Array.from({ length: +runs }, () => async () => out[i].push(await once(state, done))));
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
THINGS.forEach(([name], i) => {
  const won = out[i].filter(Boolean).sort((a, b) => a - b);
  console.log(`${name}: ${won.length} of ${runs} within ${taps} taps${won.length ? `, middle ${won[won.length >> 1]}, first ${won[0]}` : ''}`);
});
