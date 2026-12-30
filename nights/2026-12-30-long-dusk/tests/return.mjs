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
  const told = () => page.locator('#told').textContent();
  const tap = async (x, y) => { const [a, b] = await page.evaluate(([p, q]) => window.longDusk.screen(p, q), [x, y]); await page.touchscreen.tap(a, b); };
  const settle = async () => { for (let i = 0; i < 200; i++) { const s = await now(); if (!s.busy && s.mode === 'play') break; await page.waitForTimeout(50); } await page.waitForTimeout(100); };
  const look = async (n) => { if (out) await page.screenshot({ path: `${out}/${n}.png` }); };
  return { page, now, note, told, tap, settle, look, done: () => ctx.close() };
}
const readAll = async (page) => { for (let i = 0; i < 200 && !(await page.locator('#end-close').isVisible()); i++) { await page.touchscreen.tap(200, 300); await page.waitForTimeout(120); } };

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
  if (how === 'outside') await t.page.waitForTimeout(750); // quick taps through the pictures don't close it
  if (how === 'outside') await t.page.mouse.click(5, 5);
  await t.page.waitForTimeout(450);
  const s = await t.now();
  assert.equal(s.mode, 'play', how);
  assert.equal(s.lantern, 3, how);
  assert.ok(await t.page.locator('#open-map').isVisible(), how);
  await t.tap(9, 2);
  await t.page.waitForTimeout(2400);
  assert.equal((await t.now()).mode, 'valley', 'the ledge stone shows it again');
  await t.done();
}
// After the ending every stone still answers at once, however long the walk took before it.
{
  const t = await open({ place: 'clearing', at: [9, 3], lantern: 3, lit: ['R'], flags: { ...flags, seen: true } });
  await t.page.waitForTimeout(6000); // long enough for a clock that goes back to show
  await t.tap(9, 2);
  await t.page.waitForTimeout(2400);
  await readAll(t.page);
  await t.page.locator('#end-close').click();
  await t.page.waitForTimeout(450);
  await t.tap(9, 2);
  await t.page.waitForTimeout(500);
  assert.ok((await t.now()).lit.includes('Z'), 'the stone takes the light again straight away');
  await t.done();
}
// Water you stand by talks about water, not about the snail further on.
{
  const { root, ...before } = flags;
  const t = await open({ place: 'underroot', at: [9, 17], lantern: 1, lit: ['H', 'I'], flags: before });
  await t.tap(10, 17);
  await t.page.waitForTimeout(200);
  assert.match(await t.told(), /light/i);
  assert.doesNotMatch(await t.told(), /snail/i);
  assert.deepEqual((await t.now()).at, [9, 17]);
  await t.look('water-answers');
  await t.done();
}
// Giving the light away shows what it did to the lake, and then you are back where you stood.
for (const calm of [false, true]) {
  const { root, ...before } = flags;
  const t = await open({ place: 'underroot', at: [5, 14], lantern: 3, lit: [], flags: before }, { calm });
  await t.tap(5, 13);
  await t.page.locator('#talk-yes').click();
  let cut = false;
  for (let i = 0; i < 100 && !cut; i++) { await t.page.waitForTimeout(100); cut = (await t.now()).place === 'clearing'; }
  assert.ok(cut, 'the picture goes to the lake');
  await t.page.waitForTimeout(500);
  await t.look(`lake-before${calm ? '-calm' : ''}`);
  await t.page.waitForTimeout(2000);
  await t.look(`lake-after${calm ? '-calm' : ''}`);
  await t.page.waitForTimeout(2200);
  const s = await t.now();
  assert.equal(s.place, 'underroot');
  assert.deepEqual([s.at, s.me, s.mode, s.lantern], [[5, 14], [5, 14], 'play', 2]);
  await t.look(`lake-back${calm ? '-calm' : ''}`);
  await t.done();
}
// After the root the moths are back in the lane.
{
  const t = await open({ place: 'underroot', at: [19, 2] });
  await t.tap(19, 0);
  await t.page.waitForTimeout(1300);
  await t.page.waitForTimeout(300);
  await t.tap(7, 24);
  await t.settle();
  assert.match(await t.told(), /Moths fill the path/);
  assert.equal(await t.note(), '', 'a picture, not a sentence');
  await t.look('moths-behind');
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
  assert.match(await t.told(), /takes a light out of the stone/);
  assert.equal(await t.note(), '');
  await t.look(`empty-after${calm ? '-calm' : ''}`);
  await t.page.locator('#goal').click();
  assert.match(await t.note(), /Fetch a light/);
  await t.page.locator('#goal').click();
  assert.equal(await t.note(), 'A stone gives back what you put in.');
  await t.look(`empty-hint${calm ? '-calm' : ''}`);
  await t.page.locator('#goal').click();
  assert.match(await t.note(), /river stone/);
  assert.equal(await t.page.locator('#note .is-found').count(), 3);
  await t.page.locator('#goal').click();
  assert.match(await t.note(), /Fetch a light/, 'and round again');
  assert.deepEqual((await t.now()).lit, ['A', 'C', 'F']);
  await t.done();
}
// Coming back goes on from where you stood: after a walk, in the middle of one, and
// when the page was killed without a word.
for (const how of ['stood', 'walking', 'killed']) {
  const t = await open({ place: 'clearing', at: [9, 31], lantern: 0, lit: [], flags: {} });
  const begun = (await t.now()).at;
  await t.tap(9, 26);
  if (how === 'walking') await t.page.waitForTimeout(500); else await t.settle();
  const was = await t.now();
  assert.notDeepEqual(was.at, begun);
  assert.equal(was.busy, how === 'walking');
  let page = t.page;
  if (how === 'killed') {
    // Nothing gets to say goodbye here: only what was written on the way counts.
    const kept = await page.evaluate(() => localStorage.getItem('long-dusk:save'));
    page = await page.context().newPage();
    await page.goto(url);
    assert.deepEqual(JSON.parse(kept).state.at, was.at);
  } else await page.reload();
  const is = await page.evaluate(() => window.longDusk.state());
  assert.ok(Math.hypot(is.at[0] - was.at[0], is.at[1] - was.at[1]) <= (how === 'walking' ? 1.5 : 0), `${how}: ${was.at} and then ${is.at}`);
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
  assert.match(await t.told(), /snail/);
  await t.look('snail');
  await t.done();
}
// Every picture of what is missing or in the way.
for (const [name, at, tap, more, text] of [
  ['wide', [12, 19], [12, 23], { lantern: 2, lit: ['R', 'F'] }, /takes 3 lights. You carry 2/],
  ['too wide', [12, 19], [12, 23], { lantern: 2 }, /even with all your lights/],
  ['empty', [15, 25], [15, 24], { lantern: 0, lit: [], flags: { shy: true } }, /Your lantern is empty/],
  ['stone', [11, 25], [9, 21], { lantern: 1, lit: [], flags: { shy: true } }, /hovers over the water/],
]) for (const calm of [false, true]) {
  const t = await open({ place: 'clearing', at, ...more }, { calm });
  await t.tap(...tap);
  await t.settle();
  await t.page.waitForTimeout(200);
  assert.match(await t.told(), text, name);
  assert.equal(await t.note(), '');
  await t.look(`why-${name}${calm ? '-calm' : ''}`);
  await t.done();
}
// After Hint or Map, walking on with the arrows gives Enter back to the forest.
for (const by of ['goal', 'open-map']) {
  const t = await open({ place: 'clearing', at: [7, 28], lantern: 3, lit: ['R'] });
  await t.page.locator(`#${by}`).click();
  if (by === 'open-map') await t.page.keyboard.press('Escape');
  await t.page.waitForTimeout(450);
  await t.page.keyboard.press('ArrowLeft', { delay: 60 });
  await t.settle();
  await t.page.keyboard.press('Enter');
  await t.settle();
  const s = await t.now();
  assert.deepEqual(s.carvings, [0], by);
  assert.equal(s.mode, 'talk', by);
  await t.done();
}
// Left in the last step onto the rings: coming back finishes it.
{
  const t = await open({ place: 'underroot', at: [6, 25], copy: [11, 25], lantern: 0, lit: ['A', 'F', 'H'], flags: { shy: true, bait: true, orrel: true, weir: true } });
  await t.page.waitForTimeout(2500);
  const s = await t.now();
  assert.equal(s.flags.copy, true);
  assert.equal(s.lantern, 1);
  assert.equal(s.mode, 'play');
  await t.look('rings-after-reload');
  await t.done();
}
// Sound is offered once.
{
  const t = await open({ place: 'clearing', at: [12, 16] });
  await t.page.reload();
  assert.ok(!(await t.page.locator('#begin-loud').isVisible()));
  await t.page.evaluate(() => localStorage.removeItem('long-dusk:sound'));
  await t.page.reload();
  assert.ok(await t.page.locator('#begin-loud').isVisible());
  await t.look('title');
  await t.page.locator('#begin-loud').click();
  assert.equal(await t.page.evaluate(() => localStorage.getItem('long-dusk:sound')), 'on');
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
