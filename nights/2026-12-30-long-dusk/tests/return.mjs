// Coming back to a saved walk, and the odd corners: old saves, the moths behind
// you, the empty lantern in Underroot, the keyboard inside boxes, the map sideways.
//   node tests/return.mjs [folder for pictures]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? '';
const browser = await chromium.launch();
const url = `file://${fileURLToPath(new URL('../dist/index.html', import.meta.url))}`;
const flags = { shy: true, bait: true, orrel: true, weir: true, copy: true, barefoot: true, root: true };

async function open(state, { size = [390, 844], met = [], calm = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.goto(url);
  await page.evaluate((s) => {
    localStorage.setItem('long-dusk:save', s);
  }, JSON.stringify({ v: 1, been: ['clearing', 'mill', 'underroot'], met, seconds: 700, state: { copy: [15, 23], lantern: 3, lit: ['R'], carvings: [], flags, ...state } }));
  // The page keeps its own walk when it is hidden, so come back with a clean start.
  await page.reload();
  await page.locator('#begin').click();
  await page.waitForTimeout(150);
  const now = () => page.evaluate(() => window.longDusk.state());
  const note = async () => ((await page.locator('#note.is-on').count()) ? page.locator('#note').textContent() : '');
  const tap = async (x, y) => { const [a, b] = await page.evaluate(([p, q]) => window.longDusk.screen(p, q), [x, y]); await page.touchscreen.tap(a, b); };
  const settle = async () => { for (let i = 0; i < 200; i++) { const s = await now(); if (!s.busy && s.mode === 'play') break; await page.waitForTimeout(50); } await page.waitForTimeout(100); };
  const look = async (n) => { if (out) await page.screenshot({ path: `${out}/${n}.png` }); };
  return { page, now, note, tap, settle, look, done: () => ctx.close() };
}
const readAll = async (page) => { while (await page.locator('#talk').isVisible()) { await page.locator('#talk-next').click(); await page.waitForTimeout(40); } };

// The first version kept a light in the ledge stone for good.
{
  const t = await open({ place: 'mill', at: [5, 12], lantern: 2, lit: ['R', 'Z'], flags: { ...flags, seen: true } });
  assert.equal((await t.now()).lantern, 3);
  assert.equal((await t.now()).mode, 'play');
  await t.done();
}
// Every way of closing the last card ends the scene, and it can be seen again.
for (const how of ['button', 'escape', 'outside']) {
  const t = await open({ place: 'clearing', at: [9, 3], lantern: 2, lit: ['R', 'Z'], flags: { ...flags, seen: true } });
  assert.equal((await t.now()).mode, 'valley', how);
  await readAll(t.page);
  await t.page.reload(); // and leaving at the card is no loss either
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(100);
  await readAll(t.page);
  if (how === 'button') await t.page.locator('#end-close').click();
  if (how === 'escape') await t.page.keyboard.press('Escape');
  if (how === 'outside') await t.page.mouse.click(5, 5);
  await t.page.waitForTimeout(450);
  const s = await t.now();
  assert.equal(s.mode, 'play', how);
  assert.equal(s.lantern, 3, how);
  assert.ok(await t.page.locator('#open-map').isVisible(), how);
  await t.tap(9, 2);
  await t.page.waitForTimeout(1500);
  assert.equal((await t.now()).mode, 'valley', 'the ledge stone shows it again');
  await t.done();
}
// After the root the moths are back, and say so from the side you come from.
{
  const t = await open({ place: 'underroot', at: [19, 2] });
  await t.tap(19, 0);
  await t.page.waitForTimeout(1300);
  assert.match(await t.note(), /hollow tree/);
  await t.look('moths-behind');
  await t.page.waitForTimeout(300);
  await t.tap(7, 24);
  await t.settle();
  assert.match(await t.note(), /hollow tree/);
  await t.done();
}
// Down with an empty lantern: the copycat shows how it is done, then the hint helps.
for (const calm of [false, true]) {
  const some = { shy: true, bait: true, orrel: true, weir: true };
  const t = await open({ place: 'mill', at: [7, 29], lantern: 0, lit: ['A', 'C', 'F'], flags: some }, { calm });
  await t.tap(7, 30);
  await t.page.waitForTimeout(1300);
  assert.equal((await t.now()).mode, 'scene');
  await t.look(`empty-before${calm ? '-calm' : ''}`);
  await t.page.waitForTimeout(1500);
  await t.look(`empty-took${calm ? '-calm' : ''}`);
  await t.settle();
  assert.match(await t.note(), /Yours is empty/);
  await t.look(`empty-after${calm ? '-calm' : ''}`);
  assert.match(await t.page.locator('#goal-text').textContent(), /Fetch a light/);
  await t.page.locator('#goal').click();
  assert.match(await t.note(), /gives back.*sluice stone/);
  await t.look(`empty-hint${calm ? '-calm' : ''}`);
  assert.deepEqual((await t.now()).lit, ['A', 'C', 'F']);
  await t.done();
}
// Skipping it with a tap, and it doesn't play twice.
{
  const some = { shy: true, bait: true, orrel: true, weir: true };
  const t = await open({ place: 'underroot', at: [19, 1], lantern: 1, lit: ['A', 'F'], flags: some });
  assert.equal((await t.now()).mode, 'scene');
  await t.page.touchscreen.tap(200, 500);
  await t.page.waitForTimeout(100);
  assert.equal((await t.now()).mode, 'play');
  await t.page.reload();
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(150);
  assert.equal((await t.now()).mode, 'play');
  await t.done();
}
// Behind the snail.
{
  const t = await open({ place: 'underroot', at: [16, 14], lantern: 1, lit: ['A', 'F'], flags: { shy: true, bait: true, orrel: true, weir: true } });
  await t.tap(12, 15);
  await t.settle();
  assert.match(await t.note(), /snail/);
  await t.done();
}
// Tab stays in the open box, and the names on the map stay apart.
for (const size of [[844, 390], [667, 375], [568, 320], [390, 844], [360, 640], [320, 568], [1280, 800]]) {
  const t = await open({ place: 'clearing', at: [12, 16] }, { size });
  for (const which of ['map', 'menu']) {
    await t.page.locator(`#open-${which}`).click();
    for (let i = 0; i < 6; i++) {
      await t.page.keyboard.press(i < 4 ? 'Tab' : 'Shift+Tab');
      assert.ok(await t.page.evaluate(() => !!document.activeElement.closest('#panel')), `${which} ${size}`);
    }
    if (which === 'map') {
      const r = await t.page.evaluate(() => [...document.querySelectorAll('#map-names span')].map((e) => e.getBoundingClientRect().toJSON()));
      for (const [i, a] of r.entries()) {
        assert.ok(a.left >= 0 && a.right <= size[0] && a.top >= 0, `a name is off the screen at ${size}`);
        for (const b of r.slice(i + 1)) assert.ok(a.right + 4 <= b.left || b.right + 4 <= a.left || a.bottom <= b.top || b.bottom <= a.top, `names overlap at ${size}`);
      }
      await t.look(`map-${size.join('x')}`);
    }
    await t.page.keyboard.press('Escape');
    await t.page.waitForTimeout(400);
  }
  await t.done();
}
await browser.close();
console.log('coming back, old saves, hints, boxes and the map: fine');
