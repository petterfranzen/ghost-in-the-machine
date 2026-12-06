// A smoke check for Sunhouse: serves dist/ and plays it on a 390x844 phone,
// tapping cards, holding one to read it, ending turns and taking a reward.
// Needs Playwright. Run:  NODE_PATH=/usr/local/lib/node_modules \
//   PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright node check.mjs
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = new URL('./dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((rq, rs) => {
  const rel = decodeURIComponent(rq.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = join(DIST, rel);
  if (!existsSync(file)) { rs.statusCode = 404; return rs.end(); }
  rs.setHeader('content-type', TYPES[extname(file)] || 'application/octet-stream');
  rs.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('playwright not installed; skipping smoke check'); process.exit(0); }
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); };
const base = `http://127.0.0.1:${server.address().port}/`;
await page.goto(base, { waitUntil: 'load' });
await page.waitForTimeout(400);

// Start screen -> enter.
check(await page.locator('[data-start]').isVisible(), 'start button not shown');
await tap(page.locator('[data-start]'));
await page.waitForTimeout(300);
check(await page.locator('.enemy').isVisible(), 'no enemy after entering');
check((await page.locator('[data-hand] .card').count()) === 5, 'hand is not five cards');

// A quick one-thumb tap at an element's centre (a held mouse-down would trip
// the card's long-press reader).
async function tap(locator) {
  if ((await locator.count()) === 0) return false;
  const b = await locator.boundingBox();
  if (!b) return false;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(140);
  return true;
}

// Play every card we can afford this turn (tap each ready card once).
async function playTurn() {
  for (let i = 0; i < 8; i += 1) {
    const ready = page.locator('[data-hand] .card:not(.card--dim)');
    if (!(await tap(ready.first()))) break;
  }
}

// Hold a card to inspect it.
const firstCard = page.locator('[data-hand] .card').first();
const box = await firstCard.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.waitForTimeout(650);
await page.mouse.up();
await page.waitForTimeout(200);
check(await page.locator('h1').first().isVisible(), 'hold did not open the card reader');
await page.click('[data-close]');
await page.waitForTimeout(200);

// Drag a card down to rest it for the turn.
const handBefore = await page.locator('[data-hand] .card').count();
const drag = page.locator('[data-hand] .card').last();
const db = await drag.boundingBox();
await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2);
await page.mouse.down();
await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2 + 80, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(200);
check((await page.locator('[data-hand] .card').count()) === handBefore - 1, 'dragging down did not rest a card');

// Play out the bed, taking a reward when it appears.
let reachedReward = false;
for (let turn = 0; turn < 40 && !reachedReward; turn += 1) {
  if (await page.locator('[data-end]').count() === 0) break;
  await playTurn();
  if (await page.locator('[data-end]').count() === 0) break; // the bed fell mid-turn
  await tap(page.locator('[data-end]'));
  await page.waitForTimeout(250);
  if (await page.locator('.choices').count() > 0) reachedReward = true;
  if (await page.locator('[data-restart]').count() > 0) break; // we lost this one
}
check(reachedReward, 'never reached a reward after 40 turns');
if (reachedReward) {
  check((await page.locator('.choices .card').count()) === 3, 'reward is not three cards');
  await page.screenshot({ path: 'reward.png' });
  await tap(page.locator('.choices .card').first());
  await page.waitForTimeout(300);
  check((await page.locator('.enemy').count()) > 0, 'no next bed after a reward');
}

check((await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)), 'sideways scroll');
await page.screenshot({ path: 'phone.png' });

// A desktop pass too, for the PR screenshot.
const wide = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
const widePage = await wide.newPage();
widePage.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await widePage.goto(base, { waitUntil: 'load' });
await widePage.waitForTimeout(400);
await widePage.click('[data-start]');
await widePage.waitForTimeout(300);
await widePage.screenshot({ path: 'desktop.png' });
check((await widePage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)), 'sideways scroll (desktop)');
await wide.close();
await browser.close();
server.close();

if (errors.length) { console.log('console errors:\n  ' + errors.join('\n  ')); process.exit(1); }
if (fail.length) { console.log('FAILED:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('smoke check passed: entered, played, inspected, rested, cleared a bed, took a reward');
