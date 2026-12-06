// A smoke check for Sunhouse: serves dist/ and plays it on a 390x844 phone by
// touch and on a 1280x800 desktop with a mouse: the run map, the first-run
// walkthrough (and that it is remembered, and that the game works when storage
// throws), hold-to-read, hover and focus explanations, the swap, a won fight
// and its reward, and every card title fitting its card.
// Needs Playwright. Run:
//   NODE_PATH=/usr/local/lib/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright node check.mjs
// (or PW_CHROMIUM_PATH=/path/to/chrome for an explicit browser binary).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const HERE = new URL('./', import.meta.url).pathname;
const DIST = join(HERE, 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((rq, rs) => {
  const rel = decodeURIComponent(rq.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = join(DIST, rel);
  if (!existsSync(file)) { rs.statusCode = 404; return rs.end(); }
  rs.setHeader('content-type', TYPES[extname(file)] || 'application/octet-stream');
  rs.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('playwright not installed; skipping smoke check'); process.exit(0); }
const browser = await chromium.launch({
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
});

const errors = [];
const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); };
const base = `http://127.0.0.1:${server.address().port}/?seed=sunhouse`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESKTOP = { viewport: { width: 1280, height: 800 } };

async function open(options, init) {
  const context = await browser.newContext(options);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  return { context, page };
}

// A quick one-thumb tap at an element's centre.
async function tap(page, selector) {
  const locator = page.locator(selector).first();
  if ((await locator.count()) === 0) return false;
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  if (!b) return false;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(140);
  return true;
}

const count = (page, selector) => page.locator(selector).count();

// From the start screen to the first fight, by touch.
async function intoFirstFight(page) {
  await tap(page, '[data-start]');
  check(await page.locator('.map').isVisible(), 'no run map after entering');
  const open = await count(page, '.bed.is-open');
  check(open >= 2 && open <= 3, `the first step offers ${open} beds, not 2-3`);
  check((await count(page, '.map .bed--final')) === 1, 'the map has no final bed');
  await tap(page, '.bed.is-open');
  check(await page.locator('[data-go]').isVisible(), 'picking a bed did not offer "Go"');
  await tap(page, '[data-go]');
  check(await page.locator('.enemy').isVisible(), 'no plant after going to a fight bed');
}

// ---------------------------------------------------------------- the phone

const { context: phone, page } = await open(PHONE);
await intoFirstFight(page);

// The walkthrough opens on the first fight and points at each thing in turn.
check(await page.locator('.coach').isVisible(), 'the first-run walkthrough did not open');
const targets = [];
for (let i = 0; i < 6; i += 1) {
  targets.push(await page.$eval('.coach-target', (n) => n.dataset.coach).catch(() => null));
  await tap(page, '[data-coach-next]');
}
check(targets.join() === 'sun,vitality,shield,growth,intent,hand', `the walkthrough pointed at ${targets.join()}`);
check((await count(page, '.coach')) === 0, 'the walkthrough did not close after its last step');
check((await count(page, '[data-hand] .card')) === 5, 'hand is not five cards');

// The health bar must be drawn.
const barBox = await page.locator('.enemy__bar').evaluate((n) => n.clientWidth);
const fillBox = await page.locator('.enemy__fill').evaluate((n) => n.clientWidth);
check(fillBox > 0 && fillBox >= barBox * 0.9, `health bar fill is not drawn (${fillBox}px in ${barBox}px)`);

// Tapping a stat or the intent explains it.
await tap(page, '[data-tip="stat:growth"]');
check((await page.locator('[data-sheet] h1').textContent()) === 'Growth', 'tapping Growth did not explain it');
check(/halves/.test(await page.locator('[data-sheet]').textContent()), 'the Growth explanation does not say it halves');
await tap(page, '[data-close]');
await tap(page, '[data-tip="intent"]');
check((await count(page, '[data-sheet]')) === 1, 'tapping the intent did not explain it');
await tap(page, '[data-close]');

// Hold a card to read it, keywords included; the hold must not play it.
const sunBefore = await page.locator('.stat--sun .stat__value').textContent();
const card = await page.locator('[data-hand] .card').first().boundingBox();
await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
await page.mouse.down();
await page.waitForTimeout(650);
await page.mouse.up();
await page.waitForTimeout(200);
check((await count(page, '[data-sheet] .list--kw li')) > 0, 'holding a card did not open it with its keywords');
await page.click('[data-close]');
await page.waitForTimeout(150);
check((await page.locator('.stat--sun .stat__value').textContent()) === sunBefore, 'holding a card also played it');

// Swipe a card down to swap it, once a turn.
const pileCount = async (which) => Number((await page.locator(`[data-pile="${which}"]`).textContent()).replace(/[^0-9]/g, ''));
async function swipeDown(selector) {
  const b = await page.locator(selector).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 80, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(200);
}
const spentBefore = await pileCount('discard');
await swipeDown('[data-hand] .card >> nth=-1');
check((await count(page, '[data-hand] .card')) === 5, 'swapping a card did not draw a replacement');
check((await pileCount('discard')) === spentBefore + 1, 'swapping a card did not move it to the spent pile');
await swipeDown('[data-hand] .card >> nth=-1');
check((await pileCount('discard')) === spentBefore + 1, 'a second swap in one turn was allowed');

// Play out the bed, then take a reward.
let sawFloat = false;
let reachedReward = false;
for (let turn = 0; turn < 40 && !reachedReward; turn += 1) {
  for (let i = 0; i < 8; i += 1) {
    if (!(await tap(page, '[data-hand] .card:not(.card--dim)'))) break;
    if (await count(page, '[data-float]')) sawFloat = true;
    if (await count(page, '[data-skip]')) break;
  }
  if (await count(page, '[data-skip]')) { reachedReward = true; break; }
  if (await count(page, '[data-restart]')) break;
  await tap(page, '[data-end]');
}
check(sawFloat, 'a prune never showed what it dealt');
check(reachedReward, 'never reached a reward after 40 turns');
if (reachedReward) {
  check((await count(page, '.choices .card')) === 3, 'reward is not three cards');
  check(/seeds/.test(await page.locator('.overlay p').first().textContent()), 'the reward does not say what seeds were earned');
  await tap(page, '.choices .card');
  check(await page.locator('.map').isVisible(), 'no map after taking a reward');
  check((await page.locator('.hud__btn[data-deck-list]').textContent()).includes('11'), 'the reward card did not join the deck');
  check((await count(page, '.bed.is-here')) === 1, 'the map does not show where you are');
}
check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
await page.screenshot({ path: join(HERE, 'phone.png') });

// The walkthrough is remembered: a new run in the same browser skips it.
await page.goto(base, { waitUntil: 'load' });
await page.waitForTimeout(200);
await intoFirstFight(page);
check((await count(page, '.coach')) === 0, 'the walkthrough showed again after it was finished');
await phone.close();

// With storage that throws, the game still runs and shows the walkthrough.
const blocked = await open(PHONE, () => {
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } });
});
await intoFirstFight(blocked.page);
check(await blocked.page.locator('.coach').isVisible(), 'no walkthrough when storage is blocked');
await tap(blocked.page, '[data-coach-skip]');
check((await count(blocked.page, '.coach')) === 0, 'Skip did not close the walkthrough when storage is blocked');
await blocked.context.close();

// ---------------------------------------------------------------- the desktop

const { context: wide, page: desk } = await open(DESKTOP);
await desk.click('[data-start]');
await desk.waitForTimeout(200);
await desk.hover('.legend__label.bed--rest');
check(await desk.locator('#tip').isVisible(), 'hovering a legend entry did not explain it');
await desk.click('.bed.is-open');
await desk.click('[data-go]');
await desk.waitForTimeout(200);
await desk.click('[data-coach-skip]');
await desk.hover('[data-hand] .card');
check(await desk.locator('#tip').isVisible(), 'hovering a card did not explain it');
check(/Sun/.test(await desk.locator('#tip').textContent()), 'the card tooltip does not explain its keywords');
// Keyboard: Tab onto a stat shows its explanation too.
await desk.mouse.move(5, 5);
await desk.focus('[data-tip="stat:vitality"]');
await desk.keyboard.press('Tab');
await desk.keyboard.press('Shift+Tab');
check(await desk.locator('#tip').isVisible(), 'focusing a stat by keyboard did not explain it');
await desk.screenshot({ path: join(HERE, 'desktop.png') });
check(await desk.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll (desktop)');

// Every card title fits its card, at phone and desktop size: render each card
// with the real cardHtml (bundled on the fly) into the page and measure it.
const esbuild = require('esbuild');
const bundle = await esbuild.build({
  stdin: { contents: "import { cardHtml } from './src/render.ts'; import { CARDS } from './src/cards.ts'; window.__allCards = () => Object.values(CARDS).map((c) => cardHtml(c, { id: c.id })).join('');", resolveDir: HERE, loader: 'ts' },
  bundle: true, format: 'iife', write: false,
});
for (const options of [PHONE, DESKTOP]) {
  const { context, page: p } = await open(options);
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const spill = await p.evaluate(() => {
    document.getElementById('app').innerHTML = `<div class="hand">${window.__allCards()}</div><div class="choices">${window.__allCards()}</div>`;
    return [...document.querySelectorAll('.card')].filter((c) => {
      const name = c.querySelector('.card__name');
      return name.scrollWidth > name.clientWidth + 1 || name.getBoundingClientRect().right > c.getBoundingClientRect().right - 2 || c.scrollWidth > c.clientWidth + 1;
    }).map((c) => c.querySelector('.card__name').textContent);
  });
  check(spill.length === 0, `card titles spill out at ${options.viewport.width}px: ${[...new Set(spill)].join(', ')}`);
  await context.close();
}
await wide.close();
await browser.close();
server.close();

if (errors.length) { console.log('console errors:\n  ' + errors.join('\n  ')); process.exit(1); }
if (fail.length) { console.log('FAILED:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('smoke check passed: map, walkthrough (remembered, and fine without storage), explanations by tap, hold, hover and focus, swap, a won fight and reward, every card title fits');
