#!/usr/bin/env node
// shift-check — play the first yard of a shift on the built page with real clicks and a
// quick clock, take a ticket with the keyboard, see that the shift is still there
// after a reload, and throw a lever or two.   node tools/shift-check.mjs   (needs Playwright and a Chromium)

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html') + '?seed=check';
let failed = 0;
const pass = (ok, what) => { failed += Number(!ok); console.log((ok ? 'ok   ' : 'FAIL ') + what); };

const browser = await chromium.launch();
for (const [width, height] of [[390, 844], [844, 390], [1280, 800]]) {
  const tab = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.clock.install();
  await tab.goto(page);
  const text = (sel) => tab.locator(sel).textContent();
  pass(await tab.isVisible('#depot-go') && await tab.isHidden('#depot-close'), `${width}x${height}: it opens at the depot`);
  await tab.click('#depot-go');
  await tab.click('#tour-skip');
  pass((await text('#hud-best')) === '1/6' && (await text('#hud-wave')) === '1/5', 'the first yard of six, the first wave of five');

  /** Build on a square of the board, whichever way it lies. */
  const place = async (key, col, row) => {
    if (await tab.locator(`.card[data-key=${key}]`).getAttribute('aria-disabled') === 'true') return;
    if (await tab.locator('#inspect').isVisible()) await tab.keyboard.press('Escape');
    await tab.click(`.card[data-key=${key}]`);
    const b = await tab.locator('#stage').boundingBox();
    const wide = b.width > b.height;
    const u = b.width / (wide ? 692 : 452);
    const [x, y] = wide ? [row, col] : [col, row];
    await tab.mouse.click(b.x + (46 + 60 * x) * u, b.y + (46 + 60 * y) * u);
    await tab.keyboard.press('Escape');
  };
  const squares = [['shoe', 3, 1], ['caps', 4, 1], ['shoe', 2, 3], ['crane', 3, 3], ['shoe', 4, 3], ['caps', 2, 1], ['shoe', 3, 5], ['crane', 4, 5], ['caps', 2, 5], ['shoe', 5, 1], ['shoe', 1, 3], ['crane', 2, 7]];
  await tab.click('#speed');
  for (let i = 0; i < 60 && await tab.isHidden('#between') && await tab.isHidden('#end'); i += 1) {
    if (squares.length > 0) {
      const [next] = squares;
      const before = await text('#hud-brass');
      await place(...next);
      if ((await text('#hud-brass')) !== before) squares.shift();
    }
    if (await tab.isEnabled('#send') && /When ready/.test(await text('#send-sub'))) await tab.click('#send');
    await tab.clock.runFor(2500);
  }
  pass(await tab.isVisible('#between'), 'holding it turns to the tickets');
  const promoted = [];
  for (let i = 0; i < 4 && await tab.isHidden('#between-reroll'); i += 1) {
    promoted.push(await text('#between-ask'));
    await tab.click('.ticket >> nth=1');
    await tab.click('#between-take');
  }
  pass((await tab.locator('.ticket').count()) === 3, `three tickets${promoted.length ? ` after: ${promoted.join('; ')}` : ''}`);
  const names = () => tab.locator('.ticket__name').allTextContents();
  const first = await names();
  await tab.click('#between-reroll');
  const second = await names();
  pass(second.every((n) => !first.includes(n)) && await tab.isDisabled('#between-reroll'), 'dealing again gives three others, once');

  await tab.reload();
  pass(/Carry on in yard 2/.test(await text('#depot-go')), 'the shift is still there after a reload');
  await tab.click('#depot-go');
  pass(JSON.stringify(await names()) === JSON.stringify(second), 'and so are the same tickets');
  await tab.keyboard.press('ArrowRight');
  pass((await tab.locator('.ticket[aria-checked=true]').count()) === 1, 'an arrow key picks one');
  await tab.keyboard.press('Enter');
  pass((await text('#hud-best')) === '2/6' && await tab.isHidden('#between'), 'Enter takes it, and the next yard opens');

  // The lever frame, with what a few shifts would have earned.
  await tab.evaluate(() => localStorage.setItem('switchyard.career', JSON.stringify({ v: 1, shifts: 2, wins: 0, furthest: 14, yards: 5, levers: [] })));
  await tab.reload();
  pass((await text('#depot-levers')) === '2 to throw', 'the depot says two levers are free');
  await tab.click('#depot-frame');
  await tab.click('.lever[data-key=swept]');
  pass(await tab.isDisabled('#frame-throw') && /Whistle up/.test(await text('#frame-words')), 'a lever further on is locked, and says what it needs');
  for (const key of ['whistle', 'swept']) {
    await tab.click(`.lever[data-key=${key}]`);
    await tab.click('#frame-throw');
  }
  pass((await tab.locator('.lever.is-thrown').count()) === 2, 'two levers thrown');
  const small = await tab.locator('#frame button').evaluateAll((all) => all.filter((b) => b.offsetHeight < 44 || b.offsetWidth < 44 || b.scrollWidth > b.clientWidth + 1).length);
  pass(small === 0 && await tab.evaluate(() => document.querySelector('#frame').scrollWidth <= innerWidth), 'every lever can be tapped and read, nothing runs off the side');
  await tab.keyboard.press('Escape');
  pass(await tab.isVisible('#depot') && await tab.evaluate(() => document.activeElement?.id === 'depot-frame'), 'Escape goes back to the depot');
  await tab.reload();
  pass((await text('#depot-levers')) === '2 thrown', 'and they are kept');
  await tab.click('#depot-drop');
  await tab.click('#depot-drop');
  pass((await text('#depot-levers')) === '1 to throw', 'giving a shift up still counts the yard it held');
  await tab.click('#depot-go');
  for (let i = 0; i < 60 && await tab.isHidden('#end'); i += 1) {
    if (await tab.isEnabled('#send')) await tab.click('#send');
    await tab.clock.runFor(4000);
  }
  pass(/^1 lever to throw/.test(await text('#end-levers-say')), `a lost shift ends with: ${await text('#end-levers-say')}`);
  await tab.click('#end-frame');
  await tab.click('#frame-clear');
  pass((await tab.locator('.lever.is-thrown').count()) === 0, 'they can all be put back');
  await tab.click('#frame-close');
  pass(await tab.isVisible('#end'), 'Back goes to the page it came from');
  pass(errors.length === 0, `no errors${errors.length ? `: ${errors[0]}` : ''}`);
  await tab.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
