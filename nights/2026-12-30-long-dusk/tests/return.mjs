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

async function open(state, { size = [390, 844], met = [], calm = false, been = ['clearing', 'mill', 'underroot'] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.goto(url);
  await page.evaluate((s) => {
    localStorage.setItem('long-dusk:save', s);
  }, JSON.stringify({ v: 1, maps: 2, been, met, seconds: 700, state: { copy: [15, 23], lantern: 3, lit: ['R'], carvings: [], flags, ...state } }));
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
/** Taps through the view from the ledge until it is over. */
const lookOut = async (t) => { for (let i = 0; i < 200 && (await t.now()).mode !== 'play'; i++) { await t.page.touchscreen.tap(200, 300); await t.page.waitForTimeout(120); } await t.page.waitForTimeout(450); };
const readAll = async (page) => { for (let i = 0; i < 200 && !(await page.locator('#end-close').isVisible()); i++) { await page.touchscreen.tap(200, 300); await page.waitForTimeout(120); } };

// The first version kept a light in the ledge stone for good.
{
  const t = await open({ place: 'mill', at: [5, 12], lantern: 2, lit: ['R', 'Z'], flags: { ...flags, seen: true } });
  assert.equal((await t.now()).lantern, 3);
  assert.equal((await t.now()).mode, 'play');
  await t.done();
}
// The view from the ledge: leaving in the middle of it is no loss, it gives the light
// back by itself, and the stone shows it again at once, however long the walk took before.
{
  const t = await open({ place: 'clearing', at: [9, 3], lantern: 2, lit: ['R', 'Z'], flags: { ...flags, seen: true } });
  assert.equal((await t.now()).mode, 'valley');
  await t.page.waitForTimeout(6000); // long enough for a clock that goes back to show
  await t.page.reload();
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(100);
  assert.equal((await t.now()).mode, 'valley');
  await lookOut(t);
  let s = await t.now();
  assert.deepEqual([s.mode, s.lantern, s.place], ['play', 3, 'clearing']);
  assert.ok(!(await t.page.locator('#end-close').isVisible()), 'no card here any more');
  assert.match(await t.told(), /a way leads down/);
  await t.tap(9, 2);
  await t.page.waitForTimeout(500);
  assert.ok((await t.now()).lit.includes('Z'), 'the stone takes the light again straight away');
  await t.page.waitForTimeout(1900);
  assert.equal((await t.now()).mode, 'valley', 'and shows it again');
  await t.done();
}
// Saves from before there was a valley, past the last scene: the way over the edge is there,
// wherever they stand, and the hint says so.
for (const [place, at] of [['clearing', [9, 3]], ['mill', [5, 12]], ['underroot', [9, 17]]]) {
  const t = await open({ place, at, carvings: [0, 1, 2, 3, 4, 5], flags: { ...flags, seen: true, ladder: true } });
  let s = await t.now();
  assert.deepEqual([s.mode, s.place, s.lantern, s.bales.length], ['play', place, 3, 3]);
  await t.page.locator('#goal').click();
  assert.match(await t.note(), /Go after them/, place);
  if (place === 'clearing') {
    await t.page.waitForTimeout(2600);
    await t.tap(6, 1);
    for (let i = 0; i < 60 && (await t.now()).place !== 'valley'; i++) await t.page.waitForTimeout(100);
    await t.page.waitForTimeout(900);
    s = await t.now();
    assert.deepEqual([s.place, s.mode], ['valley', 'scene']);
    await t.page.touchscreen.tap(200, 500);
    await t.page.waitForTimeout(100);
    assert.equal((await t.now()).mode, 'play', 'a tap skips the one ahead');
  }
  await t.done();
}
// Every way of closing the last card goes back to playing.
const top = { place: 'valley', at: [13, 2], lantern: 3, lit: ['R'], bales: [[19, 33], [16, 22], [10, 7]], flags: { ...flags, seen: true, end: true } };
const all = ['clearing', 'mill', 'underroot', 'valley'];
for (const how of ['button', 'escape', 'outside']) {
  const t = await open(top, { been: all, met: ['ahead'] });
  assert.equal((await t.now()).mode, 'valley', how);
  await readAll(t.page);
  await t.page.reload(); // and leaving at the card is no loss either
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(100);
  await readAll(t.page);
  if (how === 'button') await t.page.locator('#end-close').click();
  if (how === 'escape') await t.page.keyboard.press('Escape');
  if (how === 'outside') await t.page.waitForTimeout(750); // quick taps through the picture don't close it
  if (how === 'outside') await t.page.mouse.click(5, 5);
  await t.page.waitForTimeout(450);
  const s = await t.now();
  assert.deepEqual([s.mode, s.lantern], ['play', 3], how);
  assert.ok(await t.page.locator('#open-map').isVisible(), how);
  await t.page.reload();
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(150);
  assert.equal((await t.now()).mode, 'play', 'once is enough');
  await t.done();
}
// Left while a Bale is on its way: it has arrived when you come back, and the light is where you put it.
for (const calm of [false, true]) {
  const t = await open({ ...top, at: [6, 34], bales: [[12, 33], [12, 25], [10, 13]], flags: { ...flags, seen: true } }, { been: all, met: ['ahead'], calm });
  await t.tap(6, 33);
  await t.page.waitForTimeout(500);
  await t.page.reload();
  await t.page.locator('#begin').click();
  await t.page.waitForTimeout(200);
  const s = await t.now();
  assert.deepEqual([s.bales[0], s.lit.includes('K'), s.lantern], [[19, 33], true, 2]);
  await t.look(`bale-after-reload${calm ? '-calm' : ''}`);
  await t.done();
}
// By the keyboard alone: up to the gate stone, a light in, and the light out again.
{
  const t = await open({ ...top, at: [6, 35], bales: [[12, 33], [12, 25], [10, 13]], flags: { ...flags, seen: true } }, { been: all, met: ['ahead'] });
  await t.page.keyboard.press('ArrowUp', { delay: 60 });
  await t.settle();
  await t.page.keyboard.press('Enter');
  for (let i = 0; i < 80 && ((await t.now()).lantern !== 2 || await t.page.evaluate(() => window.longDusk.herding())); i++) await t.page.waitForTimeout(100);
  assert.deepEqual((await t.now()).bales[0], [19, 33]);
  await t.page.waitForTimeout(300);
  await t.page.keyboard.press('Enter');
  await t.page.waitForTimeout(600);
  assert.equal((await t.now()).lantern, 3);
  await t.done();
}
// Water you stand by talks about water, not about the moths further on.
{
  const { root, ...before } = flags;
  const t = await open({ place: 'underroot', at: [9, 17], lantern: 1, lit: ['H', 'I'], flags: before });
  await t.tap(10, 17);
  await t.page.waitForTimeout(200);
  assert.match(await t.told(), /light/i);
  assert.doesNotMatch(await t.told(), /moth/i);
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
// The moths are back in the lane if their stone goes dark behind you.
{
  const t = await open({ place: 'underroot', at: [19, 2], lantern: 2, lit: ['A'], flags: { shy: true, bait: true, orrel: true, weir: true } }, { met: ['stone'] });
  await t.tap(19, 0);
  await t.page.waitForTimeout(1300);
  await t.page.waitForTimeout(300);
  await t.tap(7, 24);
  await t.settle();
  assert.match(await t.told(), /Moths fill the way/);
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
  assert.match(await t.note(), /bridge and reed stones at the mill/);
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
// Moths in the small doorway of Underroot.
{
  const t = await open({ place: 'underroot', at: [16, 14], lantern: 1, lit: ['A', 'F'], flags: { shy: true, bait: true, orrel: true, weir: true } });
  await t.tap(12, 15);
  await t.settle();
  assert.match(await t.told(), /Moths fill the way/);
  await t.look('doorway');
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
  const t = await open({ place: 'clearing', at: [12, 16], flags: { ...flags, seen: true, end: true } }, { size, been: all, met: ['ahead', 'top'] });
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
// The stars: only with an empty lantern, also when it goes empty where you stand,
// kept over a reload, and nothing else in the walk changes.
{
  const stars = (t) => t.now().then((s) => s.stars);
  for (const calm of [false, true]) {
    const t = await open({ place: 'mill', at: [7, 26], lantern: 1, lit: ['R', 'F'], flags: { ...flags, seen: true } }, { calm });
    await t.tap(7, 28); await t.settle();
    assert.deepEqual((await t.now()).at, [7, 28]);
    assert.deepEqual(await stars(t), [], 'a light of your own outshines it');
    await t.done();
    const u = await open({ place: 'mill', at: [7, 26], lantern: 0, lit: ['R', 'C', 'F'], flags: { ...flags, seen: true } }, { calm });
    assert.equal((await u.now()).stars.length, 0);
    await u.tap(7, 28); await u.settle();
    assert.deepEqual(await stars(u), ['mill']);
    assert.match(await u.told(), /A star/);
    assert.equal(await u.note(), '', 'nothing explains it');
    const was = await u.now();
    assert.deepEqual([was.lantern, was.lit, was.carvings], [0, ['R', 'C', 'F'], []]);
    await u.page.reload(); await u.page.locator('#begin').click(); await u.page.waitForTimeout(200);
    assert.deepEqual(await stars(u), ['mill']);
    await u.look(`star-${calm ? 'calm' : 'mill'}`);
    await u.done();
  }
  // The last light goes into the stone in the middle of the pond.
  const v = await open({ place: 'valley', at: [10, 12], lantern: 1, lit: ['R', 'V', 'D'], bales: [[19, 33], [16, 22], [13, 11]], flags: { ...flags, seen: true, ladder: true } }, { been: ['clearing', 'mill', 'underroot', 'valley'], met: ['ahead', 'top', 'hop'] });
  assert.deepEqual(await stars(v), []);
  await v.tap(9, 11); await v.settle();
  assert.equal((await v.now()).lantern, 0);
  if ((await v.now()).at.join() !== '10,12') { await v.tap(10, 12); await v.settle(); }
  assert.deepEqual(await stars(v), ['valley']);
  await v.look('star-valley');
  await v.done();
  // Somebody new hears about the pond beside the start, which the eye sees at once.
  const fresh = await browser.newPage();
  await fresh.goto(v.page.url());
  await fresh.locator('#begin').click();
  await fresh.waitForTimeout(300);
  assert.match(await fresh.locator('#told').textContent(), /full of small lights/);
  await fresh.close();
  // What the water shows is also said, only when it changes. All three: the pond answers, whatever you carry.
  for (const calm of [false, true]) {
    const p = await open({ place: 'clearing', at: [11, 30], lantern: 0, lit: ['R'], flags: { ...flags, seen: true } }, { calm });
    await p.tap(11, 28); await p.settle();
    assert.match(await p.told(), /full of small lights/);
    await p.done();
    const q = await open({ place: 'clearing', at: [11, 30], lantern: 2, lit: ['R'], flags: { ...flags, seen: true } }, { calm });
    await q.tap(11, 28); await q.settle();
    assert.match(await q.told(), /still and dark/);
    await q.done();
    const all = await open({ place: 'clearing', at: [11, 28], lantern: 3, lit: ['R'], stars: ['underroot', 'mill', 'valley'], flags: { ...flags, seen: true } }, { calm });
    await all.page.waitForTimeout(300);
    assert.match(await all.told(), /lines of light/);
    const is = await all.now();
    assert.deepEqual([is.lantern, is.lit, is.stars.length], [3, ['R'], 3], 'only something to look at');
    await all.done();
  }
}
await browser.close();
console.log('coming back, stars, old saves, hints, boxes and the map: fine');
