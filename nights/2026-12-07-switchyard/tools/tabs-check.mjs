#!/usr/bin/env node
// tabs-check: the game open in two tabs. Whichever is played last has the shift, and
// neither may take tokens, levers, open yards or a best away from the other.
//
//   node tools/tabs-check.mjs            # against dist/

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
let failed = 0;
const pass = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed += 1; };

// The same game with paper wagons in every yard of a shift, so that they can be defended quickly.
const paper = mkdtempSync(join(tmpdir(), 'switchyard-'));
cpSync(dist, paper, { recursive: true });
const app = readFileSync(join(dist, 'app.js'), 'utf8');
const thin = app.replace(/hp: ([\d.]+), engines: \d, brass: \d+/g, 'hp: 0.01, engines: 0, brass: 900');
pass(thin !== app, 'the paper yards could be made');
writeFileSync(join(paper, 'app.js'), thin);

const browser = await chromium.launch();
const errors = [];
/** Two tabs over one store. With `deaf` the browser says nothing to the other tab, as when it was frozen. */
async function twoTabs(deaf) {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  if (deaf) await context.addInitScript(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true));
  const open = async () => {
    const tab = await context.newPage();
    tab.on('pageerror', (e) => errors.push(e.message));
    await tab.clock.install();
    await tab.goto(`file://${join(paper, 'index.html')}?seed=check`);
    return tab;
  };
  const a = await open();
  await a.evaluate(() => localStorage.setItem('switchyard.toured', '1'));
  await a.reload();
  return { context, a, open };
}
const kept = (tab) => tab.evaluate(() => {
  const read = (key) => JSON.parse(localStorage.getItem(`switchyard.${key}`) ?? 'null');
  const [career, shift] = [read('career'), read('shift')];
  return { tokens: career?.tallies ?? 0, yards: career?.yards ?? 0, levers: career?.levers ?? [], leg: shift?.leg, stage: shift?.stage, open: (localStorage.getItem('switchyard.endless') ?? '').split(',').filter(Boolean) };
});
const build = async (tab) => {
  const b = await tab.locator('#stage').boundingBox();
  const u = b.width / 452;
  let built = 0;
  for (let i = 0; i < 40 && built < 6; i += 1) {
    const [col, row] = [1 + (i % 5), 1 + 2 * Math.floor(i / 5)];
    const key = built % 2 ? 'shoe' : 'crane';
    if (await tab.locator(`.card[data-key=${key}]`).getAttribute('aria-disabled') === 'true') break;
    const before = await tab.textContent('#hud-brass');
    await tab.click(`.card[data-key=${key}]`);
    await tab.mouse.click(b.x + (46 + 60 * col) * u, b.y + (46 + 60 * row) * u);
    await tab.keyboard.press('Escape');
    await tab.clock.runFor(100);
    if (await tab.textContent('#hud-brass') !== before) built += 1;
  }
};
/** Play the open yard until its page comes up. */
const defend = async (tab) => {
  await build(tab);
  for (let i = 0; i < 260 && await tab.isHidden('#between') && await tab.isHidden('#end') && await tab.isHidden('#depot'); i += 1) {
    if (await tab.isEnabled('#send')) await tab.click('#send');
    await tab.clock.runFor(2500);
  }
};
const choose = async (tab) => {
  await tab.clock.runFor(1500);
  for (let i = 0; i < 6 && (await kept(tab)).stage === 'choose'; i += 1) {
    await tab.locator('#between button.ticket, #between .ticket button, #between [data-key]').first().click();
    await tab.clock.runFor(1500);
  }
};

for (const deaf of [false, true]) {
  const how = deaf ? 'unheard: ' : 'heard: ';
  const { context, a, open } = await twoTabs(deaf);
  await a.click('#depot-go');
  await build(a);
  await a.click('#send');
  await a.clock.runFor(4000);
  const b = await open();
  await b.click('#depot-go');
  if (await b.isVisible('#pause')) await b.click('#pause');
  await defend(b);
  const one = await kept(b);
  pass(one.yards === 1 && one.tokens > 0 && one.open.length === 1, `${how}the newer tab defends the first yard: ${JSON.stringify(one)}`);
  // The older tab plays on in the same yard to its end, if it is let.
  for (let i = 0; i < 40; i += 1) {
    if (await a.isVisible('#send') && await a.isHidden('#depot') && await a.isEnabled('#send')) await a.click('#send', { timeout: 1000 }).catch(() => {});
    await a.clock.runFor(2500);
  }
  const two = await kept(a);
  pass(JSON.stringify(two) === JSON.stringify(one), `${how}the older one takes nothing away and is not paid twice`);
  pass(await a.isVisible('#depot') && await a.isVisible('#depot-moved'), `${how}it is back at the depot and says why: ${await a.locator('#depot-moved').textContent()}`);
  await a.screenshot({ path: process.env.SHOT ? `${process.env.SHOT}-${deaf}.png` : join(paper, 'a.png') });
  // It goes on from there, and now the other one lets go.
  await a.click('#depot-go');
  pass(await a.isVisible('#between') || (await kept(a)).leg === 1, `${how}it carries on where the newer one was`);

  // A lever in each tab, from the same purse.
  await a.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('switchyard.career'));
    localStorage.setItem('switchyard.career', JSON.stringify({ ...c, tallies: 20, yards: 20, shifts: 9, levers: ['whistle'] }));
    localStorage.setItem('switchyard.best2.hairpin', '25');
    localStorage.setItem('switchyard.endless', 'hairpin,flyover,roads');
  });
  await b.clock.runFor(8000);
  await b.reload();
  const last = await kept(b);
  pass(last.tokens >= 20 && last.levers.includes('whistle') && last.open.length === 3, `${how}tokens, a lever and open yards are all kept: ${JSON.stringify(last)}`);

  // A best from another tab, with a yard in Endless under way here.
  await b.locator('.plan:not(:disabled)').first().click();
  await b.clock.runFor(500);
  await b.evaluate(() => localStorage.setItem('switchyard.best2.hairpin', '31'));
  await build(b);
  for (let i = 0; i < 60 && await b.isHidden('#over'); i += 1) {
    if (await b.isEnabled('#send')) await b.click('#send');
    await b.clock.runFor(2500);
  }
  pass(await b.evaluate(() => localStorage.getItem('switchyard.best2.hairpin')) === '31', `${how}a smaller best does not replace a bigger one`);
  await context.close();
}
pass(errors.length === 0, `no errors ${errors.join('; ')}`);
await browser.close();
console.log(failed === 0 ? 'tabs-check: all good' : `tabs-check: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
