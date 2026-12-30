#!/usr/bin/env node
// pause-check: does the yard hold while the Ledger or the Depot lies over it, does
// P work in the Ledger, and does the hint let go of a card when the player does?
//
//   node tools/pause-check.mjs            # against dist/

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openYards } from './open-yards.mjs';
import { dirname, join } from 'node:path';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');

const browser = openYards(await chromium.launch());
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed += 1; };

for (const [width, height] of [[390, 844], [1280, 800]]) {
  const tab = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.goto(page);
  await tab.click('.plan');
  await tab.click('#tour-skip');
  const at = `${width}x${height}: `;
  const read = () => tab.locator('#stage').evaluate((c) => c.toDataURL());
  /** Does the picture change by itself? */
  const rolls = async () => { const a = await read(); await tab.waitForTimeout(500); return (await read()) !== a; };
  const paused = () => tab.locator('#paused').textContent();
  const hint = () => tab.locator('#hint').textContent();

  await tab.click('.card[data-key="shoe"]');
  await tab.keyboard.press('Escape');
  await tab.waitForTimeout(50);
  check((await hint()).includes('Nothing in hand'), `${at}Escape clears the hint`);
  await tab.click('.card[data-key="shoe"]');
  await tab.mouse.click(5, 5, { button: 'right' });
  check((await hint()).includes('Nothing in hand'), `${at}a right click clears the hint`);

  // The first yard waits for a machine; then the clock on Send runs, and everything that
  // holds a rolling yard holds it too.
  const clock = async () => Number(/ in (\d+) s$/.exec(`${await tab.locator('#send-text').textContent()} ${await tab.locator('#send-sub').textContent()}`.replace(/ Send now$/, ''))?.[1] ?? NaN);
  await tab.waitForTimeout(1200);
  check(Number.isNaN(await clock()) && /first|Build/.test(await tab.locator('#send-sub').textContent()), `${at}with no machine the first wave waits, and Send says so`);
  const b = await tab.locator('#stage').boundingBox();
  const wide = b.width > b.height;
  const u = b.width / (wide ? 692 : 452);
  await tab.click('.card[data-key="shoe"]');
  await tab.mouse.click(b.x + (46 + 60 * (wide ? 1 : 3)) * u, b.y + (46 + 60 * (wide ? 3 : 1)) * u);
  await tab.keyboard.press('Escape');
  await tab.waitForTimeout(100);
  const began = await clock();
  await tab.waitForTimeout(1300);
  check(began >= 10 && await clock() < began, `${at}with one the clock runs (${began} s, then ${await clock()})`);
  /** Does the clock stand still? */
  const held = async () => { await tab.waitForTimeout(100); const a = await clock(); await tab.waitForTimeout(1300); return a > 0 && await clock() === a; };
  await tab.click('#ledger-btn');
  check(await held(), `${at}the Guide holds the clock`);
  await tab.click('#ledger-close');
  await tab.click('#yards-btn');
  check(await held(), `${at}so does the Depot`);
  await tab.click('#depot-close');
  check((await paused()) === '' && !(await held()), `${at}and it runs on after them`);
  await tab.keyboard.press('p');
  check((await paused()) === 'Paused' && await held(), `${at}Pause holds it`);
  await tab.keyboard.press('p');
  await tab.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.away });
    window.away = true;
    document.dispatchEvent(new Event('visibilitychange'));
    window.away = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check((await paused()) === 'Paused' && await held(), `${at}and so does a tab that was away`);
  await tab.keyboard.press('p');

  await tab.waitForTimeout(700); // Send is deaf for a moment after a page closes
  await tab.click('#send');
  await tab.waitForTimeout(150);
  check(/^Wave 2 next$/.test(await tab.locator('#send-text').textContent()) && /left$/.test(await tab.locator('#send-sub').textContent()), `${at}while wave 1 rolls on, Send says when wave 2 comes`);
  await tab.waitForTimeout(1500);
  check(await rolls(), `${at}the wave rolls`);
  {
    const name = 'ledger';
    const note = () => tab.locator('#ledger .panel__wait').textContent();
    await tab.click(`#${name}-btn`);
    await tab.waitForTimeout(50);
    check(!(await rolls()) && (await note()).includes('waits'), `${at}${name} holds the yard and says so`);
    await tab.click(`#${name}-close`);
    check((await paused()) === '' && await rolls(), `${at}closing ${name} lets it roll`);
    await tab.click(`#${name}-btn`);
    await tab.keyboard.press('p');
    check((await note()).startsWith('Paused'), `${at}P in ${name} is answered`);
    await tab.keyboard.press('Escape');
    check((await paused()) === 'Paused' && !(await rolls()), `${at}and it stays paused after ${name}`);
    await tab.click(`#${name}-btn`);
    await tab.click(`#${name}-close`);
    check((await paused()) === 'Paused', `${at}${name} leaves the player's own pause alone`);
    await tab.keyboard.press('p');
    check((await paused()) === '' && await rolls(), `${at}P resumes`);
  }
  await tab.click('#yards-btn');
  await tab.waitForTimeout(50);
  check(!(await rolls()), `${at}the Depot holds the yard`);
  await tab.keyboard.press('p');
  await tab.keyboard.press('Escape');
  check((await paused()) === '' && await rolls(), `${at}closing the Depot lets it roll, P or no P`);
  await tab.click('#yards-btn');
  await tab.click('.plan:not([aria-current])');
  check((await paused()) === '', `${at}a new yard starts unpaused`);
  check(errors.length === 0, `${at}no page errors ${errors.join(' | ')}`);
  await tab.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
