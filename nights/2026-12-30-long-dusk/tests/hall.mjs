// The copycat's hall in the real game: it must never be solved by just walking in.
//   node tests/hall.mjs [seconds of tapping about in each run] [folder for pictures]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , secs = '60', out = ''] = process.argv;
const browser = await chromium.launch();
const url = `file://${fileURLToPath(new URL('../dist/index.html', import.meta.url))}`;
const before = { shy: true, bait: true, orrel: true, weir: true };

async function open(state) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.goto(url);
  await page.evaluate((s) => localStorage.setItem('long-dusk:save', s), JSON.stringify({ v: 1, maps: 2, been: ['clearing', 'mill', 'underroot'], met: ['tansy'], seconds: 500, state: { place: 'underroot', at: [6, 17], copy: [13, 21], lantern: 0, lit: ['A', 'F', 'H'], carvings: [], flags: before, ...state } }));
  await page.reload();
  await page.locator('#begin').click();
  await page.waitForTimeout(200);
  if ((await page.evaluate(() => window.longDusk.state())).mode === 'scene') await page.touchscreen.tap(200, 400);
  await page.waitForTimeout(400);
  const now = () => page.evaluate(() => window.longDusk.state());
  const tap = async (x, y) => { const [a, b] = await page.evaluate(([p, q]) => window.longDusk.screen(p, q), [x, y]); await page.touchscreen.tap(Math.max(6, Math.min(384, a)), Math.max(90, Math.min(770, b))); };
  const settle = async () => { for (let i = 0; i < 200 && (await now()).busy; i++) await page.waitForTimeout(40); await page.waitForTimeout(60); };
  return { page, now, tap, settle, done: () => ctx.close() };
}
const caught = async (t) => !!(await t.now()).flags.copy;

// One tap far away, at each place somebody would tap first: rings, corners, the pool, the copycat, the pillar.
const FIRST = [[6, 25], [4, 26], [8, 26], [8, 21], [4, 21], [9, 24], [11, 25], [13, 21], [13, 23], [15, 26]];
const jobs = FIRST.flatMap((to) => [0, 1, 2, 3, 4].map((lantern) => async () => {
  const t = await open({ lantern, lit: ['A', 'F', 'H', 'C'].slice(0, 4 - lantern) });
  await t.tap(...to);
  await t.settle();
  assert.equal(await caught(t), false, `one tap at ${to} with ${lantern} lights`);
  await t.tap(6, 25); // and then straight to the ring
  await t.settle();
  assert.equal(await caught(t), false, `${to}, then the ring, with ${lantern} lights`);
  await t.done();
}));
// Tapping about, fast and slow, from the door and from an old save in the middle of the hall.
let seed = 11;
const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const luck = [];
for (let i = 0; i < 24; i++) jobs.push(async () => {
  const t = await open(i % 3 === 2 ? { at: [10, 24], copy: [18, 23], dizzy: 4 } : {});
  const pace = [180, 450, 1100][i % 3 === 2 ? 1 : i % 2 ? 0 : 2];
  const end = Date.now() + +secs * 1000;
  let taps = 0;
  while (Date.now() < end && !(await caught(t))) { await t.tap(4 + rand(12), 21 + rand(6)); taps++; await t.page.waitForTimeout(pace); }
  luck.push([pace, taps, await caught(t)]);
  await t.done();
});
// And the way it is meant to be done.
jobs.push(async () => {
  const t = await open({});
  await t.tap(6, 21); await t.settle();
  for (const at of [[7, 23], [4, 22], [6, 25]]) {
    assert.equal(await caught(t), false);
    await t.tap(...at); await t.settle();
    if (out) await t.page.screenshot({ path: `${out}/hall-${at.join('-')}.png` });
  }
  assert.ok(await caught(t));
  assert.equal((await t.now()).lantern, 1);
  await t.done();
});
const queue = [...jobs];
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await queue.shift()(); }));
await browser.close();
const lucky = luck.filter((l) => l[2]);
console.log(`${FIRST.length * 5} first taps, none of them solves it. Tapping about: ${lucky.length} of ${luck.length} runs of up to ${secs} s got there${lucky.length ? `, after ${lucky.map((l) => l[1]).sort((a, b) => a - b).join(', ')} taps` : ''} (${luck.reduce((n, l) => n + l[1], 0)} taps in all).`);
assert.ok(lucky.every((l) => l[1] > 3));
assert.ok(lucky.length <= luck.length / 4, 'too easy to do by accident');
