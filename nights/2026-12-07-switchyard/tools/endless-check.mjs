#!/usr/bin/env node
// endless-check: which yards the Depot opens in Endless, for a new player and for an
// old save, and that a yard opens as soon as it has been defended in a shift.
//
//   node tools/endless-check.mjs            # against dist/

import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const browser = await chromium.launch();
let failed = 0;
const pass = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed += 1; };

// The same game with paper wagons in the first yard, so that it can be defended quickly.
const paper = mkdtempSync(join(tmpdir(), 'switchyard-'));
cpSync(dist, paper, { recursive: true });
const app = readFileSync(join(dist, 'app.js'), 'utf8');
const thin = app.replace(/hp: 0\.9, engines: 1, brass: 180/, 'hp: 0.01, engines: 0, brass: 900');
pass(thin !== app, 'the paper yard could be made');
writeFileSync(join(paper, 'app.js'), thin);

for (const [width, height] of [[390, 844], [360, 640], [1280, 800]]) {
  const at = `${width}x${height}: `;
  const tab = await browser.newPage({ reducedMotion: 'reduce', viewport: { width, height } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.clock.install();
  await tab.goto(`file://${join(paper, 'index.html')}?seed=check`);
  const open = () => tab.locator('.plan:not(:disabled) .plan__name').allTextContents();
  pass((await open()).length === 0 && (await tab.locator('.plan').count()) === 6, `${at}a new player finds all six yards, none open`);
  pass(/Defend it in a shift/.test(await tab.locator('.plan').first().textContent()), `${at}and is told how to open one`);
  await tab.evaluate(() => localStorage.setItem('switchyard.toured', '1'));
  await tab.reload();
  pass((await open()).length === 0, `${at}and still none after coming back`);

  await tab.click('#depot-go');
  const name = await tab.evaluate(() => JSON.parse(localStorage.getItem('switchyard.shift')).order[0]);
  const b = await tab.locator('#stage').boundingBox();
  const wide = b.width > b.height;
  const u = b.width / (wide ? 692 : 452);
  for (const [key, col, row] of [['crane', 1, 1], ['shoe', 3, 1], ['shoe', 1, 3], ['shoe', 3, 3], ['shoe', 1, 5]]) {
    const [x, y] = wide ? [row, col] : [col, row];
    await tab.click(`.card[data-key=${key}]`);
    await tab.mouse.click(b.x + (46 + 60 * x) * u, b.y + (46 + 60 * y) * u);
    await tab.keyboard.press('Escape');
  }
  for (let i = 0; i < 260 && await tab.isHidden('#between') && await tab.isHidden('#end'); i += 1) {
    if (await tab.isEnabled('#send')) await tab.click('#send');
    await tab.clock.runFor(2500);
  }
  const note = await tab.locator('#between-note').textContent();
  pass(/now open in Endless/.test(note), `${at}a defended yard says: ${note}`);
  pass((await tab.evaluate(() => localStorage.getItem('switchyard.endless'))) === name, `${at}and it is kept`);
  await tab.reload();
  pass((await open()).length === 1, `${at}the depot has it open: ${(await open()).join()}`);
  await tab.locator('.plan:not(:disabled)').click();
  await tab.clock.runFor(700);
  pass(await tab.isHidden('#depot') && /180/.test(await tab.locator('#hud-brass').textContent()), `${at}and it can be played`);

  // Whoever has played a version without the list keeps all six yards.
  await tab.evaluate(() => { localStorage.clear(); localStorage.setItem('switchyard.best2.tunnel', '17'); });
  await tab.reload();
  pass((await open()).length === 6 && /Best 17/.test(await tab.locator('.plan').nth(2).textContent()), `${at}an old best keeps all six open, and is still there`);
  pass(errors.length === 0, `${at}no errors ${errors.join('; ')}`);
  await tab.close();
}
await browser.close();
console.log(failed === 0 ? 'endless-check: all good' : `endless-check: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
