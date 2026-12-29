// A smoke check for Sunhouse: serves dist/ and plays it on a 390x844 phone by
// touch and on a 1280x800 desktop with a mouse and keyboard: the first-run
// walkthrough (remembered, and fine when storage throws), the glasshouses, the
// year's occasion, the seed draft and a changing crop, the plan, a saved run, explanations by tap, hold, hover and focus, sowing a seed,
// filling and delivering an order, ending days through a Gale to the end of a
// run and starting again by touch, and that every text fits its box.
// Needs Playwright. Run:
//   node check.mjs                      (with playwright resolvable)
//   PW_CHROMIUM_PATH=/path/to/chrome node check.mjs
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const HERE = new URL('./', import.meta.url).pathname;
const DIST = join(HERE, 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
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

const esbuild = require('esbuild');

const errors = [];
const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); };
const base = `http://127.0.0.1:${server.address().port}/?seed=sunhouse`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESKTOP = { viewport: { width: 1280, height: 800 } };

// What the page remembers of a player who has met every part of it.
const KNOWS = `localStorage.setItem('sunhouse.intro.v5', '["start","village","second","year","blight","stove","hedge","gale"]')`;
// A turn, a choice: a second press within a double click's time is ignored on
// purpose, so a quick player still leaves half a second between them.
const TURNS = /data-(end|choose|skip-draft|fill|deliver)|can-fill|\.held/;
const DOUBLE = 470;
async function click(page, selector) {
  if (TURNS.test(selector)) await page.waitForTimeout(DOUBLE);
  await page.click(selector);
}

// A choice takes two presses: one picks an option, the button below takes it.
async function take(page, tapFn, i = 0) {
  if (!(await count(page, '[data-pick]'))) return false;
  await tapFn(page, `[data-pick="${i}"]`);
  await tapFn(page, '[data-choose]');
  return true;
}

// End the day, and say yes if the page asks because the run would end with it or a
// Gale takes what could be saved.
let asked = 0;
let passed = 0;
async function endDay(page, tapFn) {
  await tapFn(page, '[data-end]');
  // With nothing played the button asks once on its own label.
  if (/^Skip\s\d\splays?\?$/.test(await text(page, '[data-end]'))) { passed += 1; await page.waitForTimeout(DOUBLE); await tapFn(page, '[data-end]'); }
  if (!(await count(page, '[data-end-confirm]'))) return;
  asked += 1;
  check(/Today you can still/.test(await text(page, '[data-sheet]')) && (await wholeSheet(page)) && (await page.evaluate(() => document.activeElement.matches('[data-close]'))), 'the question before a run ends does not say what could still be done, on one screen');
  await tapFn(page, '[data-end-confirm]');
}

async function open(options, init = KNOWS) {
  const context = await browser.newContext(options);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  return { context, page };
}

// A quick one-thumb tap at an element's centre.
async function tap(page, selector) {
  if (TURNS.test(selector)) await page.waitForTimeout(DOUBLE);
  const locator = page.locator(selector).first();
  if ((await locator.count()) === 0) return false;
  // The page may be redrawn under it (the message line's own timer): look again.
  await locator.scrollIntoViewIfNeeded().catch(() => locator.scrollIntoViewIfNeeded());
  const b = await locator.boundingBox();
  if (!b) return false;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(80);
  return true;
}

const count = (page, selector) => page.locator(selector).count();
const text = async (page, selector) => (await page.locator(selector).first().textContent()) ?? '';
const firstNumber = async (page, selector) => Number((await text(page, selector)).match(/-?\d+/)?.[0]);

// Every bit of text sits inside its box: no button or label spills.
async function spills(page) {
  return page.evaluate(() => [...document.querySelectorAll('button, .card__name, .bed__name, .bed__state, .ribbon__note, .hint, .order__foot, .held, .leaf__text')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return false;
      return el.scrollWidth > el.clientWidth + 1 || r.right > window.innerWidth + 1;
    })
    .map((el) => `${el.className}: ${el.textContent.trim().slice(0, 30)}`));
}

// No card or packet name wraps inside a word, except at a soft hyphen (a
// syllable break with a drawn hyphen), and no word is wider than its card.
function brokenWordsIn() {
  const out = [];
  const plain = (t) => t.replace(/\u00ad/g, '');
  for (const el of document.querySelectorAll('.card__name, .card__short')) {
    if (el.getBoundingClientRect().width === 0) continue;
    if (el.scrollWidth > el.clientWidth + 1) { out.push(`${plain(el.textContent)} (wider than its card)`); continue; }
    const node = el.firstChild;
    if (!node || node.nodeType !== 3) continue;
    const t = node.textContent;
    const range = document.createRange();
    let lastTop = null;
    for (let i = 0; i < t.length; i += 1) {
      range.setStart(node, i); range.setEnd(node, i + 1);
      const rect = [...range.getClientRects()].filter((r) => r.width > 0).pop(); // the glyph's own line, not a drawn hyphen before it
      if (!rect) continue;
      const wrapped = lastTop !== null && rect.top > lastTop + 2;
      if (wrapped && i > 0 && /\S/.test(t[i]) && /[^\s\u00ad\-→·]/.test(t[i - 1])) out.push(`${plain(t)} (breaks at "${plain(t.slice(0, i))}/")`);
      lastTop = rect.top;
    }
  }
  return out;
}
const brokenWords = (page) => page.evaluate(brokenWordsIn);
const nameSizes = (page) => page.evaluate(() => [...document.querySelectorAll('.card')].slice(0, 3).map((c) => `${c.getBoundingClientRect().width.toFixed(0)}px card, ${getComputedStyle(c.querySelector('.card__name')).fontSize} name`).join('; '));

// Every visible control hit-tests to itself at its centre (nothing drawn over it).
async function unreachable(page) {
  return page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => {
    const r = b.getBoundingClientRect();
    // Only the part of the page in view: the scrolling journal clips the rest.
    const view = b.closest('[data-scroll]')?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    const y = r.top + r.height / 2;
    if (r.width === 0 || y < view.top || y > view.bottom - 8) return false;
    const x = r.left + r.width / 2;
    const hit = document.elementFromPoint(x, y);
    return hit && !b.contains(hit) && !hit.closest('.layer, .coach');
  }).map((b) => b.getAttribute('aria-label') || b.textContent.trim().slice(0, 30)));
}

// The table as it is laid out, before anything scrolls: every planter's label
// and the hedge's, and every card in the hand, can be hit at its four corners
// and its centre; so can the larder, the regulars, their orders, the filled
// ones and End the day. On a desktop nothing needs scrolling. Also: type no
// smaller than 12px, and on a phone nothing to tap smaller than 44px.
async function layout(page, phone) {
  return page.evaluate((phone) => {
    const out = [];
    const scroller = document.querySelector('[data-scroll]');
    const was = scroller.scrollTop;
    scroller.scrollTop = 0;
    const parts = ['.bed__box', '.bed__label', '.bed__name', '.bed__state', '[data-hand] .card', '.good', '[data-end]', '.regular__who', '.order', '.held', '.day'];
    for (const el of document.querySelectorAll(parts.join())) {
      const r = el.getBoundingClientRect();
      const name = `${el.className || el.tagName} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
      if (r.top < 0 || r.left < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight) { out.push(`${name} is off the screen`); continue; }
      const at = [[0.5, 0.5], [0.04, 0.1], [0.96, 0.1], [0.04, 0.9], [0.96, 0.9]];
      if (at.some(([x, y]) => { const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !hit || !(el.contains(hit) || (hit.contains(el) && el.closest('button') === hit.closest('button'))); })) out.push(`${name} is covered`);
    }
    if (!phone && scroller.scrollHeight > scroller.clientHeight) out.push(`the page scrolls by ${scroller.scrollHeight - scroller.clientHeight}px`);
    if (phone) for (const b of document.querySelectorAll('.app button')) {
      const r = b.getBoundingClientRect();
      if (r.width && (r.width < 43.5 || r.height < 43.5)) out.push(`"${b.textContent.trim().slice(0, 20)}" is only ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
    }
    const walk = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.textContent.trim() && parseFloat(getComputedStyle(walk.currentNode.parentElement).fontSize) < 12) out.push(`"${walk.currentNode.textContent.trim()}" is under 12px`);
    scroller.scrollTop = was;
    return [...new Set(out)];
  }, phone);
}

// The dialog on top is on the screen whole and has the focus.
const wholeSheet = (page) => page.evaluate(() => {
  const s = [...document.querySelectorAll('.sheet')].pop();
  const r = s.getBoundingClientRect();
  return s.scrollHeight <= s.clientHeight + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1 && s.contains(document.activeElement);
});

// What still moves, and what a finished animation left lying about.
const moving = (page) => page.evaluate(() => document.getAnimations().length);
const leftovers = (page) => page.evaluate(() => document.querySelectorAll('.air > *, .scene__old, [data-count]').length);

// Make the opening choices: an almanac page, then a seed packet.
async function makeChoices(page, tapFn) {
  for (let i = 0; i < 3 && (await count(page, '[data-pick]')); i += 1) await take(page, tapFn);
}

// The box of a walkthrough step or a later note never hides what it explains.
const coachCovers = (page) => page.evaluate(() => {
  const a = document.querySelector('.coach').getBoundingClientRect();
  const b = document.querySelector('.coach-target')?.getBoundingClientRect();
  return !b || !(a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right);
});

// ---------------------------------------------------------------- the phone

const { context: phone, page } = await open(PHONE, 'void 0');
check((await count(page, '[data-start]')) === 1, 'no start button');
check((await count(page, '[data-house]')) === 4 && (await count(page, '[data-house]:disabled')) === 2, 'the first page does not offer two of four glasshouses');
await tap(page, '[data-house="sea"]');
check(/Salt air/.test(await text(page, '.start__rule')), 'picking a glasshouse does not tell its rule');
await tap(page, '[data-house="walled"]');
check((await spills(page)).length === 0, `text spills on the first page: ${(await spills(page)).join(' | ')}`);
await tap(page, '[data-start]');

// The walkthrough points at each part in turn.
check(await page.locator('.coach').isVisible(), 'the first-run walkthrough did not open');
const targets = [];
for (let i = 0; i < 4; i += 1) {
  targets.push(await page.$eval('.coach-target', (n) => n.dataset.coach).catch(() => null));
  check(!(await coachCovers(page)), `the walkthrough box covers its target on step ${i + 1}`);
  await tap(page, '[data-coach-next]');
}
check(targets.join() === 'bloom,frost,garden,hand', `the walkthrough pointed at ${targets.join()}`);
check((await count(page, '.coach')) === 0, 'the walkthrough did not close after its last step');
check(await page.evaluate(() => {
  const r = document.querySelector('.ribbons').getBoundingClientRect();
  const v = document.querySelector('[data-scroll]').getBoundingClientRect();
  return r.top >= v.top - 1 && r.bottom <= v.bottom + 1;
}), 'after the walkthrough the gauges are not in view');
check(/Bloom 0\/120/.test((await text(page, '.tally')).replace(/\s+/g, ' ')) && (await page.locator('.tally').isVisible()), 'no tally of the gauges under the header on a phone');

// The first morning has a hand and no choice to make, and shows only what matters yet.
check((await count(page, '[data-pick]')) === 0 && (await count(page, '[data-hand] .card')) === 5, 'the first morning does not start with a hand');
check((await count(page, '.ribbon')) === 2 && (await count(page, '[data-hedge], .occasion, [data-stoke]')) === 0 && (await count(page, '.order')) === 3, 'the first morning shows more than it needs');
for (const what of await layout(page, true)) check(false, `390px, the first morning: ${what}`);
// The rules on one page, for whoever asks.
await tap(page, '[data-help]');
check(/third Gale arrives/.test(await text(page, '.sheet--rules')) && (await wholeSheet(page)), 'the question mark does not open the rules on one screen');
await tap(page, '[data-close]');
// Day 2 brings the draft, day 3 the two occasions.
await endDay(page, tap);
check((await count(page, '.sheet--choice .card')) === 3, 'the seed draft does not offer three packets');
check((await count(page, '[data-skip-draft]')) === 1, 'the seed draft cannot be left');
await page.waitForTimeout(700);
await page.screenshot({ path: join(HERE, 'phone-draft.png') });
check(await wholeSheet(page), 'the seed draft needs scrolling at 390x844');
check((await brokenWords(page)).length === 0, `packet names break inside a word at 390px: ${(await brokenWords(page)).join(' | ')}`);
await take(page, tap);
check((await count(page, '[data-hand] .card')) === 5, 'the hand is not five cards');
await endDay(page, tap);
await page.waitForTimeout(700);
check((await count(page, '.invite')) === 2, 'the year does not open with two occasions');
await page.screenshot({ path: join(HERE, 'phone-year.png') });
check(await wholeSheet(page), 'the choice of occasion needs scrolling at 390x844');
await take(page, tap, 1);
check((await text(page, '.coach h1')) === 'The year’s occasion' && !(await coachCovers(page)), 'the occasion does not say what it is when it first shows');
await tap(page, '[data-coach-next]');
check((await count(page, '.bed[data-planter]')) === 4, 'there are not four planters');
check((await count(page, '.day')) === 4, 'the almanac strip does not show four days');

// Tapping a ribbon explains it.
await tap(page, '[data-tip="bar:frost"]');
check((await text(page, '[data-sheet] h1')) === 'Frost', 'tapping Frost did not explain it');
check(/pushes it back/.test(await text(page, '[data-sheet]')), 'the Frost explanation does not say Bloom pushes it back');
await tap(page, '[data-close]');

// Hold a card to read it; the hold must not play it.
const playsBefore = await count(page, '.plays__dots i.on');
const card = await page.locator('[data-hand] .card').first().boundingBox();
await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
await page.mouse.down();
await page.waitForTimeout(650);
await page.mouse.up();
await page.waitForTimeout(150);
check((await count(page, '[data-sheet]')) === 1, 'holding a card did not open it');
await page.click('[data-close]');
await page.waitForTimeout(100);
check((await count(page, '.plays__dots i.on')) === playsBefore, 'holding a card also played it');
check((await count(page, '[data-hand] .card.is-selected')) === 0, 'holding a card also picked it');

// Sow a seed: tap the packet, then a glowing planter.
const seedIndex = await page.$$eval('[data-hand] .card', (cards) => cards.findIndex((c) => c.classList.contains('card--seed')));
check(seedIndex >= 0, 'no seed packet in the opening hand');
const empties = await count(page, '.bed.is-empty');
await tap(page, `[data-card="${seedIndex}"]`);
check(empties > 0 && (await count(page, '.bed.is-target')) === empties, 'a picked seed does not light up the empty planters');
await tap(page, '.bed.is-target');
check((await count(page, '.bed.is-empty')) === empties - 1, 'tapping a glowing planter did not sow it');
check((await count(page, '.plays__dots i.on')) === playsBefore - 1, 'sowing did not use a play');
check((await count(page, '.toast')) === 0 && /sown/i.test(await text(page, '.hint')), 'what just happened is not told in the hint line');
await page.screenshot({ path: join(HERE, 'phone.png') });
check((await brokenWords(page)).length === 0, `card names break inside a word at 390px: ${(await brokenWords(page)).join(' | ')}`);
check((await spills(page)).length === 0, `text spills at 390px: ${(await spills(page)).join(' | ')}`);
check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
check((await unreachable(page)).length === 0, `controls covered at 390px: ${(await unreachable(page)).join(' | ')}`);

// The year's occasion opens the plan of all three years.
await tap(page, '.when');
check((await count(page, '.plan__year')) === 3, 'the date does not open the three years');
await tap(page, '[data-close]');

// Play on by touch: sow, harvest, fill and deliver an order, see a Gale shut
// the regulars in, and keep ending days until the run ends.
let filled = false;
let delivered = false;
let sawGale = false;
let ended = false;
let strain = false;
let given = false;
const notes = new Set(['The year’s occasion']);
// A part that starts to matter says so once, beside itself.
async function readNotes() {
  while (await count(page, '.coach')) {
    const title = await text(page, '.coach h1');
    check(!notes.has(title), `"${title}" is told twice`);
    notes.add(title);
    check(!(await coachCovers(page)), `the note "${title}" covers what it explains`);
    await tap(page, '[data-coach-next]');
  }
}
for (let day = 2; day < 60 && !ended; day += 1) {
  await makeChoices(page, tap);
  await readNotes();
  if (day === 5) {
    // Closing the page and coming back loses nothing.
    const table = async () => [await text(page, '.when'), await text(page, '.tally'), await text(page, '.garden'), await text(page, '.larder'), await text(page, '.hand')].join();
    const was = await table();
    await page.reload({ waitUntil: 'load' });
    await tap(page, '[data-carry-on]');
    check((await table()) === was, 'the saved run did not carry on where it was');
  }
  if (await count(page, '[data-restart]')) { ended = true; break; }
  if (day < 14) for (const what of await layout(page, true)) check(false, `390px, turn ${day + 1}: ${what}`);
  while (await count(page, '.bed.is-ripe')) {
    await tap(page, '.bed.is-ripe');
    if (await count(page, '.sheet--strain')) {
      strain = true;
      check((await count(page, '[data-pick]')) === 2 && (await wholeSheet(page)), 'a changing crop does not offer two strains on one screen');
      await take(page, tap);
    }
    await readNotes();
  }
  if (await count(page, '[data-give]')) { await tap(page, '[data-give]'); given = true; }
  await readNotes();
  for (let i = 0; i < 2; i += 1) {
    const seed = await page.$$eval('[data-hand] .card', (cards) => cards.findIndex((c) => c.classList.contains('card--seed')));
    if (seed < 0 || !(await count(page, '.bed.is-empty')) || !(await count(page, '.plays__dots i.on'))) break;
    await tap(page, `[data-card="${seed}"]`);
    await tap(page, '.bed.is-target');
  }
  // Mill, dry or press what there is.
  if (await count(page, '.plays__dots i.on')) for (const good of ['grain', 'herbs', 'blooms']) if (await firstNumber(page, `[data-good="${good}"]`)) await tap(page, `[data-tip="card:${{ grain: 'mill', herbs: 'dry', blooms: 'press' }[good]}"][data-card]`);
  await readNotes();
  if (await count(page, '[data-give]')) { await tap(page, '[data-give]'); given = true; }
  await readNotes();
  if (await count(page, '.order.can-fill')) {
    await tap(page, '.order.can-fill');
    filled = true;
    await readNotes();
    for (const what of await layout(page, true)) check(false, `390px, turn ${day + 1}, an order filled: ${what}`);
    check((await spills(page)).length === 0, `text spills at 390px, an order filled: ${(await spills(page)).join(' | ')}`);
  }
  if ((await count(page, '.held:not(.is-shut):not(.is-spent)'))) {
    const bloom = await firstNumber(page, '.ribbon--bloom .ribbon__value');
    await tap(page, '.held:not(.is-shut)');
    delivered ||= (await firstNumber(page, '.ribbon--bloom .ribbon__value')) > bloom;
    await readNotes();
  }
  if (/Gale/.test(await text(page, '.when__season'))) {
    sawGale = true;
    check(!(await count(page, '.order:not(.is-shut), .held:not(.is-shut)')) && (/Shut in/.test(await text(page, '.village')) || (await count(page, '.order.is-shut, .held.is-shut')) > 0), 'the regulars still trade in a Gale');
  }
  await endDay(page, tap);
  if (await count(page, '[data-restart]')) ended = true;
}
check(notes.size >= 5, `only ${notes.size} parts explained themselves: ${[...notes].join(', ')}`);
check(strain, 'no crop changed its strain');
check(given, 'never set goods aside for the occasion');
check(filled, 'never filled an order');
check(delivered, 'delivering a held order did not add Bloom');
check(sawGale, 'never reached a Gale');
check(ended, 'the run never ended');
if (ended) {
  await page.screenshot({ path: join(HERE, 'phone-end.png') });
  const endText = await text(page, '.sheet--end');
  check(/in flower/.test(endText) || /Bloom reached \d+ of 120/.test(endText), 'the loss page does not say how much Bloom was reached');
  await tap(page, '[data-restart]');
  check((await count(page, '[data-restart]')) === 0 && (await count(page, '.ribbons')) === 1, 'tapping "Try again" did not start a new run');
  check((await count(page, '.coach')) === 0, 'the walkthrough showed again after it was finished');
}
await phone.close();

// With storage that throws, the game still runs and shows the walkthrough.
const blocked = await open(PHONE, () => {
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } });
});
await tap(blocked.page, '[data-start]');
check(await blocked.page.locator('.coach').isVisible(), 'no walkthrough when storage is blocked');
await tap(blocked.page, '[data-coach-skip]');
check((await count(blocked.page, '.coach')) === 0, 'Skip did not close the walkthrough when storage is blocked');
check((await count(blocked.page, '[data-hand] .card')) === 5, 'no hand after skipping the walkthrough');
await blocked.context.close();

// ---------------------------------------------------------------- the desktop

const { context: wide, page: desk } = await open(DESKTOP);
await desk.click('[data-start]');
await endDay(desk, click);
for (let i = 0; i < 3 && (await count(desk, '[data-pick]')); i += 1) {
  // A choice says everything on itself, so hovering one covers nothing.
  for (const c of await desk.locator('[data-pick]').all()) { await c.hover(); check(!(await desk.locator('#tip').isVisible()), 'a tooltip opened over a choice'); }
  check(await wholeSheet(desk), 'a choice needs scrolling at 1280x800');
  await take(desk, click);
}
await desk.mouse.move(5, 5);
await desk.hover('[data-tip="bar:blight"]');
check(await desk.locator('#tip').isVisible(), 'hovering the Blight ribbon did not explain it');
await desk.hover('[data-hand] .card');
check(await desk.locator('#tip').isVisible(), 'hovering a card did not explain it');
await desk.hover('.regular__who');
check(/Mrs Pell/.test(await desk.locator('#tip').textContent()), 'hovering a regular did not name her');
// Keyboard: Tab onto a ribbon shows its explanation too, and Enter plays a card.
await desk.mouse.move(5, 5);
await desk.focus('[data-tip="bar:bloom"]');
await desk.keyboard.press('Tab');
await desk.keyboard.press('Shift+Tab');
check(await desk.locator('#tip').isVisible(), 'focusing a ribbon by keyboard did not explain it');
const seedAt = await desk.$$eval('[data-hand] .card', (cards) => cards.findIndex((c) => c.classList.contains('card--seed')));
const bare = await count(desk, '.bed.is-empty');
await desk.focus(`[data-card="${seedAt}"]`);
await desk.keyboard.press('Enter');
check(bare > 0 && (await count(desk, '.bed.is-target')) === bare, 'Enter on a seed did not pick it');
await desk.focus('.bed.is-target');
await desk.keyboard.press('Enter');
check((await count(desk, '.bed.is-empty')) === bare - 1, 'Enter on a glowing planter did not sow it');
await desk.keyboard.press('Escape');
await endDay(desk, click);
await desk.waitForTimeout(150);
check(/day 3\//.test(await text(desk, '.when__season')), 'End the day did not move to day 3');
check(await desk.evaluate(() => { document.querySelector('[data-end]').focus(); return document.activeElement.closest('[role="dialog"]') !== null; }), 'the page under a dialog can be reached');
await take(desk, click);
check(await desk.evaluate(() => document.activeElement.matches('[data-card]')), 'after a choice the focus does not go to the hand');
await desk.mouse.move(5, 5);
await desk.screenshot({ path: join(HERE, 'desktop.png') });
check((await brokenWords(desk)).length === 0, `card names break inside a word at 1280px: ${(await brokenWords(desk)).join(' | ')}`);
check(!(await desk.locator('.tally').isVisible()), 'the phone tally shows on the desktop');
check((await spills(desk)).length === 0, `text spills at 1280px: ${(await spills(desk)).join(' | ')}`);
check(await desk.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll (desktop)');
check((await unreachable(desk)).length === 0, `controls covered at 1280px: ${(await unreachable(desk)).join(' | ')}`);
// A few more days with the mouse, the layout looked at on each: planters full,
// a card picked, the hedge cut back.
check(await desk.evaluate(() => [...document.fonts].some((f) => f.family.includes('Fraunces') && f.status === 'loaded') && [...document.fonts].some((f) => f.family.includes('Alegreya') && f.status === 'loaded')), 'the two typefaces did not load');
check((await count(desk, '[data-end]')) === 1, 'there is not exactly one End the day button');
for (let day = 3; day < 15 && !(await count(desk, '[data-restart]')); day += 1) {
  while (await count(desk, '.bed.is-ripe')) { await desk.click('.bed.is-ripe'); while (await count(desk, '[data-pick]')) await take(desk, click); }
  for (let i = 0; i < 3 && (await count(desk, '[data-pick]')); i += 1) await take(desk, click);
  if (day === 7 && (await count(desk, '[data-hedge]'))) { await desk.click('[data-hedge]'); await desk.click('[data-hedge-confirm]'); check((await count(desk, '[data-planter]')) === 5, 'cutting the hedge did not add a planter'); }
  const seed = await desk.$$eval('[data-hand] .card', (cards) => cards.findIndex((c) => c.classList.contains('card--seed')));
  if (seed >= 0 && (await count(desk, '.bed.is-empty'))) {
    await desk.click(`[data-card="${seed}"]`);
    check(!(await desk.locator('#tip').isVisible()), 'a picked card\'s tooltip covers the planters');
    for (const what of await layout(desk, false)) check(false, `1280px, day ${day}, a seed picked: ${what}`);
    await desk.click('.bed.is-target');
  }
  if (await count(desk, '.order.can-fill')) await desk.click('.order.can-fill');
  await desk.mouse.move(5, 5);
  for (const what of await layout(desk, false)) check(false, `1280px, day ${day}: ${what}`);
  await endDay(desk, click);
}
await wide.close();

// ------------------------------------------- short phones, a phone on its side

for (const [width, height] of [[390, 664], [360, 740], [844, 390], [1280, 720], [1440, 900]]) {
  const { context, page: p } = await open({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900 });
  const at = `${width}x${height}`;
  const look = async (what) => {
    check((await spills(p)).length === 0, `${at}, ${what}: text spills: ${(await spills(p)).join(' | ')}`);
    check((await unreachable(p)).length === 0, `${at}, ${what}: covered: ${(await unreachable(p)).join(' | ')}`);
    check(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${at}, ${what}: scrolls sideways`);
  };
  await look('first page');
  await p.click('[data-start]');
  for (let day = 0; day < 8; day += 1) {
    while (await count(p, '[data-pick]')) { await p.waitForTimeout(DOUBLE); await p.evaluate(() => { document.querySelector('[data-pick]').click(); document.querySelector('[data-choose]').click(); }); }
    await p.waitForTimeout(1000); // the night's own time
    await look(`day ${day + 1}`);
    if (width >= 900) for (const what of await layout(p, false)) check(false, `${at}, day ${day + 1}: ${what}`);
    check(await p.evaluate(() => [...document.querySelectorAll('.bed__box, .bed__label, [data-hand] .card, [data-end]')].every((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; })), `${at}, day ${day + 1}: a planter or a card is off the screen`);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${at}-${day + 1}.png` });
    await p.evaluate(() => { const press = (x) => { const el = document.querySelector(x); el?.click(); return !!el; }; press('.bed.is-ripe'); for (let i = 0; i < 2; i += 1) if (document.querySelector('.bed.is-empty') && press('[data-hand] .card--seed')) press('.bed.is-target'); press('.can-fill'); });
    while (await count(p, '[data-pick]')) { await p.waitForTimeout(DOUBLE); await p.evaluate(() => { document.querySelector('[data-pick]').click(); document.querySelector('[data-choose]').click(); }); }
    await endDay(p, click);
  }
  await context.close();
}

// ---------------------------------------------------------------- the motion

// The same three seasons' worth of play with motion, without it, and in a
// hurry: the same page every time, nothing left behind, nothing in the way.
async function playThrough(options, { days, wait, each }) {
  const { context, page: p } = await open(options);
  await p.click('[data-start]');
  // Straight through the page's own click handler: a player faster than any.
  const press = async (sel) => { if (TURNS.test(sel) && (await count(p, sel))) await p.waitForTimeout(DOUBLE); const hit = await p.evaluate((s) => { const el = document.querySelector(s); el?.click(); return !!el; }, sel); if (hit) { if (each) await each(p, sel); if (wait) await p.waitForTimeout(wait); } return hit; };
  for (let day = 0; day < days; day += 1) {
    while ((await press('[data-pick="0"]')) && (await press('[data-choose]')));
    while (await press('.bed.is-ripe')) while ((await press('[data-pick="0"]')) && (await press('[data-choose]')));
    await press('[data-give]');
    if ((await count(p, '.bed.is-empty')) && (await count(p, '[data-hand] .card--seed'))) { await press('[data-hand] .card--seed'); await press('.bed.is-target'); }
    if (await press('.order.can-fill')) { await p.waitForTimeout(950); await press('.held:not(.is-shut)'); }
    await press('[data-end]');
    if (/^Skip/.test(await text(p, '[data-end]'))) await press('[data-end]');
    await press('[data-end-confirm]');
  }
  while ((await press('[data-pick="0"]')) && (await press('[data-choose]')));
  await p.waitForTimeout(4300); // the message line's own time
  const page = await p.evaluate(() => document.getElementById('app').innerHTML);
  check((await moving(p)) === 0, `${await moving(p)} animations never ended`);
  check((await leftovers(p)) === 0, 'an animation left something on the page');
  await context.close();
  return page;
}
let moved = 0;
const slow = await playThrough(DESKTOP, { days: 9, wait: 950, each: async (p, sel) => { if (sel === '[data-end]' && (await moving(p)) > 0) moved += 1; } });
check(moved === 9, `only ${moved} of 9 nights moved anything`);
const quick = await playThrough(DESKTOP, { days: 9, wait: 0 });
check(quick === slow, 'playing fast gives another page than playing slowly');
const still = await playThrough({ ...DESKTOP, reducedMotion: 'reduce' }, { days: 9, wait: 0, each: async (p, sel) => check((await moving(p)) === 0, `something moves under reduced motion after ${sel}`) });
check(still === slow, 'playing without motion gives another page');
// A double click ends one day, not two, and does not take the packet that
// appears under it.
{
  const { context, page: p } = await open(PHONE);
  await p.click('[data-start]');
  await p.waitForTimeout(200); // the first morning is drawn before the presses
  // With both plays unspent the first press only asks, and a double click is still one press.
  const asked = await p.evaluate(() => { for (let i = 0; i < 4; i += 1) document.querySelector('[data-end]').click(); return document.querySelector('.when__season').textContent; });
  check(/1\/5/.test(asked) && /Skip/.test(await text(p, '[data-end]')), `a double press on the first morning led to "${asked}"`);
  await p.waitForTimeout(600);
  const day = await p.evaluate(() => { for (let i = 0; i < 4; i += 1) { document.querySelector('[data-end]').click(); document.querySelector('[data-pick]')?.click(); document.querySelector('[data-choose]')?.click(); } return document.querySelector('.when__season').textContent; });
  await p.waitForTimeout(100); // the packets are drawn by now, and were not taken
  check(/2\/5/.test(day) && (await count(p, '[data-pick]')) === 3, `quick presses of End the day led to "${day}"`);
  await take(p, tap);
  await endDay(p, click);
  await take(p, tap);
  await endDay(p, click);
  // Mid-flight, every control still answers to a tap.
  check((await moving(p)) > 0 && (await unreachable(p)).length === 0, 'the moving night gets in the way of a control');
  await context.close();
}

// ------------------------------------------- the last day, and a second tab

// A run saved on the evening before the third Gale ends on a page of its own,
// also after a reload, in each of its ways.
const bundled = async (contents) => (await esbuild.build({ stdin: { contents, resolveDir: HERE, loader: 'ts' }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const saver = await bundled(`
  import { newRun } from './src/garden.ts';
  import { LAST_DAY } from './src/calendar.ts';
  import { saveRun } from './src/save.ts';
  if (!localStorage.getItem('sunhouse.run.v4')) {
    const run = newRun(25);
    Object.assign(run, { day: LAST_DAY, bloom: 119, frost: window.__frost, larder: { ...run.larder, herbs: 9 }, nextId: 90 });
    run.held.push({ id: 80, regular: 'baker', wants: { grain: 3 }, bloom: 4, filledDay: 3 });
    saveRun(localStorage, run);
  }`);
// Three filled orders and two new ones from everyone, in the Gale and after it:
// on a phone every ticket is in plain sight, and the filled ones can be delivered.
const crowd = await bundled(`
  import { newRun } from './src/garden.ts';
  import { saveRun } from './src/save.ts';
  const run = newRun(7);
  const order = (id, regular, wants, bloom) => ({ id, regular, wants, bloom });
  Object.assign(run, { day: window.__day, dealt: true, frost: 15, larder: { ...run.larder, grain: 7 }, nextId: 90 });
  run.held = [order(80, 'baker', { flour: 2 }, 5), order(81, 'apothecary', { herbs: 2 }, 6), order(82, 'apothecary', { herbs: 4 }, 9)].map((o) => ({ ...o, filledDay: 3 }));
  run.offers = { baker: [order(1, 'baker', { grain: 4 }, 7), order(2, 'baker', { flour: 3, grain: 2 }, 8)], apothecary: [order(3, 'apothecary', { herbs: 5 }, 7), order(4, 'apothecary', { dried: 3 }, 9)], florist: [order(5, 'florist', { blooms: 6 }, 7), order(6, 'florist', { pressed: 3, blooms: 1 }, 8)] };
  saveRun(localStorage, run);`);
for (const day of [13, 14]) {
  const { context, page: p } = await open(PHONE, `${KNOWS}; window.__day = ${day}; ${crowd}`);
  await tap(p, '[data-carry-on]');
  for (const what of await layout(p, true)) check(false, `390px, a full basket on day ${day + 1}: ${what}`);
  for (const what of await spills(p)) check(false, `390px, a full basket on day ${day + 1}, spills: ${what}`);
  if (day === 14) {
    check(/Basket full/.test(await text(p, '.village')), 'an order that a full basket holds back does not say so');
    for (let left = 3; left > 0; left -= 1) await tap(p, '[data-deliver]');
    check((await count(p, '[data-deliver]')) === 0 && /^Bloom\s*20\b/.test((await text(p, '[data-tip="bar:bloom"]')).trim()), 'the filled orders beside the portraits were not all delivered');
  }
  await context.close();
}

for (const [frost, win, says] of [[5, false, 'The third Gale came'], [29, false, 'Frost has reached the glass'], [5, true, 'The village is in flower']]) for (const again of [false, true]) {
  const { context, page: p } = await open(DESKTOP, `${KNOWS}; window.__frost = ${frost}; ${saver}`);
  await p.click('[data-carry-on]');
  check(/The last day/.test(await text(p, '.hint')), 'the last day does not say that it is the last');
  if (again) { await p.reload({ waitUntil: 'load' }); await p.click('[data-carry-on]'); }
  if (win) await click(p, '[data-deliver]');
  else await endDay(p, click);
  check((await count(p, '.sheet--end')) === 1 && (await text(p, '.sheet--end')).includes(says), `the last day${again ? ' after a reload' : ''} does not end with "${says}"`);
  await p.click('[data-restart]');
  check((await count(p, '[data-hand] .card')) === 5, 'no new run after the last day');
  await context.close();
}

// --------------------------------------------------- the end page on a phone

// The end page's two buttons are always on the screen — a loss and a win, at
// 390x844 and 320x568 — whatever the record above them does: it scrolls when
// it is too long, they do not. The panel also never slices the Bloom, Frost
// and Blight row behind it, and a loss at 390x844 needs no scrolling at all.
const endSheetFit = (page) => page.evaluate(() => {
  const sheet = document.querySelector('.sheet--end');
  const body = sheet.querySelector('.sheet__body') ?? sheet;
  body.scrollTop = 1e5; // how far it has to scroll to reach the bottom
  const scrolls = Math.round(body.scrollTop);
  body.scrollTop = 0;
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
  };
  const ribbons = document.querySelector('.ribbons');
  return {
    scrolls,
    top: Math.round(sheet.getBoundingClientRect().top),
    ribbons: ribbons ? Math.round(ribbons.getBoundingClientRect().bottom) : 0,
    buttons: [...sheet.querySelectorAll('.sheet__btns button')].map((b) => ({ label: b.textContent.trim(), ...box(b) })),
  };
});

for (const [width, height] of [[390, 844], [320, 568]]) for (const [frost, win] of [[29, false], [5, true]]) {
  const { context, page: p } = await open({ viewport: { width, height }, hasTouch: true, isMobile: true }, `${KNOWS}; window.__frost = ${frost}; ${saver}`);
  await p.click('[data-carry-on]');
  if (win) await click(p, '[data-deliver]');
  else await endDay(p, click);
  const fit = await endSheetFit(p);
  check(fit.buttons.length === 2, `the end page at ${width}x${height} has ${fit.buttons.length} buttons`);
  for (const b of fit.buttons) check(b.top >= -1 && b.bottom <= height + 1 && b.left >= -1 && b.right <= width + 1,
    `at ${width}x${height}, the end page's "${b.label}" is off the screen: ${b.top}-${b.bottom}`);
  check(fit.top <= 1 || fit.top >= fit.ribbons,
    `at ${width}x${height}, the panel cuts the Bloom, Frost and Blight row: panel top ${fit.top}, row ends ${fit.ribbons}`);
  if (!win && height === 844) check(fit.scrolls === 0, `the loss page at 390x844 needs ${fit.scrolls}px of scrolling`);
  await context.close();
}

// Two tabs share one run: what is done in one shows in the other, neither saves
// over the other, and a win or a loss in one does not come back from the other.
{
  const { context, page: a } = await open(DESKTOP);
  const table = async (p) => [await text(p, '.when'), await text(p, '.garden'), await text(p, '.larder'), await text(p, '.hand')].join();
  const second = async () => { const p = await context.newPage(); p.on('pageerror', (e) => errors.push(String(e))); await p.goto(base, { waitUntil: 'load' }); return p; };
  await a.click('[data-start]');
  const b = await second();
  await b.click('[data-carry-on]');
  check((await table(a)) === (await table(b)), 'a second tab does not open the same run');
  for (let turn = 0; turn < 6; turn += 1) {
    const [one, two] = turn % 2 ? [a, b] : [b, a];
    await endDay(one, click);
    while (await count(one, '[data-pick]')) await take(one, click);
    await two.waitForTimeout(150);
    check((await table(a)) === (await table(b)), `the two tabs differ after day ${turn + 1}`);
  }
  // A tab that slept through the other's day (no event reached it) finds out at
  // its first press, and does not save its old day over the new one.
  await a.evaluate(() => { const run = JSON.parse(localStorage.getItem('sunhouse.run.v4')); run.bloom = 77; Storage.prototype.setItem.call(localStorage, 'sunhouse.run.v4', JSON.stringify(run)); });
  await b.waitForTimeout(100);
  await endDay(a, click);
  check((await firstNumber(a, '.ribbon--bloom .ribbon__value')) === 77, 'a tab left behind saved over the other');
  // The run ends in one tab: the other goes back to the first page, and a new run there is not lost.
  await a.evaluate(() => localStorage.setItem('sunhouse.run.v4', 'null'));
  await b.waitForTimeout(150);
  check((await count(b, '[data-start]')) === 1 && (await count(b, '[data-carry-on]')) === 0, 'a run that ended in one tab goes on in the other');
  await b.click('[data-start]');
  await a.waitForTimeout(150);
  await endDay(a, click);
  await b.waitForTimeout(150);
  check((await table(a)) === (await table(b)), 'the tabs part after a new run');
  await context.close();
}

// Every card fits its box, in the hand and in a draft, at phone and desktop size.
// A narrow phone lays six or seven cards out in two rows (render.ts: handRows),
// so the rows to stress are the ones the game really gives them.
const bundle = await esbuild.build({
  stdin: { contents: `
    import { cardHtml, handRows, plateSize, renderShell, rowHtml } from './src/render.ts';
    import { cardAs, CARDS, PAGES, STRAINS } from './src/cards.ts';
    import { newRun } from './src/garden.ts';
    const plain = Object.values(CARDS).map((c) => [c, {}]);
    const grown = Object.entries(STRAINS).flatMap(([crop, two]) => two.map((x) => [cardAs(crop, { [crop]: x.id }), { [crop]: x.id }, crop]));
    const everyCard = [...plain, ...grown];
    // A narrow phone held upright lays a hand of six or seven out in two rows
    // (main.ts holds the same query, so the check sees what the game sees).
    const narrow = () => matchMedia('(max-width: 599px) and (min-height: 480px)').matches;
    window.__cardList = (draft) => everyCard.map(([c, strains], i) => cardHtml(c, draft ? { choice: i, strains } : { index: i, strains }));
    window.__allCards = (draft) => window.__cardList(draft).join('');
    window.__rows = rowHtml;
    window.__handRows = (n) => handRows(n, narrow());
    // The n cards with the longest names, one to a crop, to stress a narrow box.
    window.__longest = (n) => {
      const taken = new Set(), strains = {}, ids = [];
      for (const [c, st, crop = c.id] of everyCard.slice().sort((a, b) => b[0].name.length - a[0].name.length)) {
        if (taken.has(crop) || ids.length >= n) continue;
        taken.add(crop); ids.push(c.id); Object.assign(strains, st);
      }
      return { ids, strains };
    };
    // A whole play screen, so the game itself lays the hand out.
    window.__play = (hand) => {
      const run = newRun(5);
      run.pending = [];
      run.strains = hand.strains;
      run.hand = hand.ids;
      const wide = innerWidth >= 900;
      const view = { screen: 'play', run, sheet: null, toast: null, coach: null, selected: null, deckOpen: false, pulse: [],
        finePointer: wide, wide, narrow: narrow(), plate: plateSize(innerWidth, innerHeight) };
      document.getElementById('app').innerHTML = renderShell(view);
    };
    // Every two almanac pages a third year can hold (one a year, earned), in each season: which names are cut short?
    window.__cutPages = () => {
      const cut = new Set();
      const ids = Object.keys(PAGES).sort();
      const run = newRun(5);
      run.pending = [];
      const wide = innerWidth >= 900;
      const view = { screen: 'play', run, sheet: null, toast: null, coach: null, selected: null, deckOpen: false, pulse: [], finePointer: wide, wide, plate: plateSize(innerWidth, innerHeight) };
      for (run.day = 30; run.day < 42; run.day += 5) for (const a of ids) for (const b of ids) {
        if (!(a < b)) continue;
        run.pages = [a, b];
        document.getElementById('app').innerHTML = renderShell(view);
        for (const el of document.querySelectorAll('.page-chip')) if (el.scrollWidth > el.clientWidth) cut.add(el.textContent);
      }
      return [...cut];
    };`, resolveDir: HERE, loader: 'ts' },
  bundle: true, format: 'iife', write: false,
});
for (const options of [PHONE, DESKTOP, { ...PHONE, viewport: { width: 844, height: 390 } }]) {
  const { context, page: p } = await open(options);
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const cut = await p.evaluate(() => window.__cutPages());
  const width = options.viewport.width;
  check(cut.length === 0, `almanac page names cut short at ${width}px: ${cut.join(', ')}`);
  const narrow = await p.evaluate(() => window.__handRows(7).length > 1);
  // The rows a hand here really gets: five to a row where it is one row, and
  // each of the two rows where a phone splits a hand of six or seven.
  const perRows = await p.evaluate(() => [...new Set([5, 6, 7].flatMap((n) => window.__handRows(n)))]);
  for (const perRow of perRows) {
    const split = perRow < 5; // a phone splits a hand into rows of four and three
    const spill = await p.evaluate(([perRow, split]) => {
      const cards = window.__cardList(false);
      const bars = [];
      for (let i = 0; i < cards.length; i += perRow) bars.push(Math.min(perRow, cards.length - i));
      const hand = split
        ? `<div class="hand hand--split" data-hand>${window.__rows(cards, bars)}</div>`
        : bars.map((size, k) => `<div class="hand" data-hand style="--n:${size}">${cards.slice(k * perRow, k * perRow + size).join('')}</div>`).join('');
      document.getElementById('app').innerHTML = `<footer class="hand-area">${hand}</footer><div class="sheet sheet--choice"><div class="choices">${window.__allCards(true)}</div></div>`;
      // And the packets three to a row, as in a real draft.
      const choices = document.querySelector('.choices');
      const packets = [...choices.children];
      choices.replaceWith(...Array.from({ length: Math.ceil(packets.length / 3) }, (_, i) => {
        const row = document.createElement('div');
        row.className = 'choices';
        packets.slice(i * 3, i * 3 + 3).forEach((c) => row.appendChild(c));
        return row;
      }));
      return [...document.querySelectorAll('.card')].filter((c) => [...c.children].some((k) => k.scrollWidth > k.clientWidth + 1 || k.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom + 1))
        .map((c) => c.querySelector('.card__name').textContent);
    }, [perRow, split]);
    check(spill.length === 0, `cards spill at ${width}px, ${perRow} to a row: ${[...new Set(spill)].join(', ')}`);
    const broken = await brokenWords(p);
    check(broken.length === 0, `card names break inside a word at ${width}px, ${perRow} to a row: ${broken.join(' | ')} [${await nameSizes(p)}]`);
  }
  // A whole hand of five, six and seven, laid out by the game itself: it fits
  // the screen, keeps its names whole, and on a phone six or seven take two
  // rows with a card of 44px and a name of 14px apiece.
  for (const size of [5, 6, 7]) {
    const fit = await p.evaluate((size) => {
      window.__play(window.__longest(size));
      const cards = [...document.querySelectorAll('[data-hand] .card')];
      const box = (el) => el.getBoundingClientRect();
      const rects = cards.map(box);
      const names = cards.map((c) => parseFloat(getComputedStyle(c.querySelector('.card__name')).fontSize));
      return {
        cards: cards.length,
        rows: new Set(rects.map((r) => r.top.toFixed(0))).size,
        width: Math.min(...rects.map((r) => r.width)), height: Math.min(...rects.map((r) => r.height)),
        name: Math.min(...names),
        spill: cards.filter((c) => [...c.children].some((k) => k.scrollWidth > k.clientWidth + 1)).map((c) => c.querySelector('.card__name').textContent.replace(/\u00ad/g, '')),
        sideways: document.documentElement.scrollWidth - innerWidth,
      };
    }, size);
    check(fit.cards === size, `a hand of ${size} at ${width}px draws ${fit.cards} cards`);
    check(fit.spill.length === 0, `a hand of ${size} at ${width}px spills: ${[...new Set(fit.spill)].join(', ')}`);
    check(fit.sideways <= 0, `a hand of ${size} at ${width}px scrolls sideways by ${fit.sideways}px`);
    if (narrow) check(fit.rows === (size > 5 ? 2 : 1), `a hand of ${size} at ${width}px is drawn in ${fit.rows} rows`);
    if (narrow && size > 5) {
      check(fit.width >= 44 && fit.height >= 44, `a hand of ${size} at ${width}px leaves a card ${fit.width.toFixed(0)}x${fit.height.toFixed(0)}px`);
      check(fit.name >= 14, `a hand of ${size} at ${width}px sets a name at ${fit.name}px`);
    }
    const broken = await brokenWords(p);
    check(broken.length === 0, `a hand of ${size} at ${width}px breaks a name: ${broken.join(' | ')} [${await nameSizes(p)}]`);
  }
  await context.close();
}
await browser.close();
server.close();

check(passed > 0, 'End the day never asked before passing a day with nothing played');
if (errors.length) { console.log('console errors:\n  ' + errors.join('\n  ')); process.exit(1); }
if (fail.length) { console.log('FAILED:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('smoke check passed: walkthrough (never covering its target, remembered, and fine without storage), the phone tally, news in the hint line, no name broken inside a word, glasshouses, occasions, strains, the plan and the draft, a saved run carried on, explanations by tap, hold, hover and focus, sowing by touch and keyboard, an order filled and delivered, a Gale, a run to its end and a new one by touch, every text fits, six and seven cards in two rows on a phone, at both sizes every planter, card, good and order in plain sight without scrolling, and motion that changes nothing, leaves nothing behind, never blocks and stays off when asked');
