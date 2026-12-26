#!/usr/bin/env node
// pause-check: does the yard hold while the Ledger or the Depot lies over it, does
// P work in the Ledger, and does the hint let go of a card when the player does?
//
//   node tools/pause-check.mjs            # against dist/

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');

const browser = await chromium.launch();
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

  await tab.waitForTimeout(700); // Send is deaf for a moment after a page closes
  await tab.click('#send');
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
