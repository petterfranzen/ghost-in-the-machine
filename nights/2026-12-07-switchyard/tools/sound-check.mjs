#!/usr/bin/env node
// sound-check — tap through the built page and check the sound the house rules
// ask for: off at load, one gesture turns it on, nothing plays in a hidden tab,
// and the choice is remembered. Drives a real Chromium at 390x844 with touch, if
// Playwright and a Chromium are available (PLAYWRIGHT_BROWSERS_PATH, the usual
// install at /opt/ms-playwright).
//
//   node tools/sound-check.mjs            # against dist/
//
// The taps are real touch taps; the notes are counted by wrapping the page's
// createOscillator before it loads, so "nothing was played" is what the browser
// was asked for, not what the page said it did.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openYards } from './open-yards.mjs';
import { dirname, join } from 'node:path';

/** Put away by the game. It may still be fading, and a tap must go through it then. */
const shut = (tab, sel) => tab.locator(sel).evaluate((n) => n.hidden);

/** Playwright, however this machine has it: a plain import, or where NODE_PATH
 *  points (ES modules ignore that themselves, so ask require as well). */
async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();

const here = dirname(fileURLToPath(import.meta.url));
const page = 'file://' + join(here, '..', 'dist', 'index.html');
const pass = (ok, what) => console.log((ok ? 'ok   ' : 'FAIL ') + what);

const browser = openYards(await chromium.launch());
const tab = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errors = [];
tab.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
tab.on('pageerror', (e) => errors.push('pageerror ' + e.message));
await tab.addInitScript(() => {
  window.__notes = 0;
  const proto = window.AudioContext.prototype;
  const make = proto.createOscillator;
  proto.createOscillator = function counted(...args) {
    window.__notes += 1;
    return make.apply(this, args);
  };
});

const open = async () => {
  await tab.goto(page);
  await tab.waitForTimeout(400);
  await tab.click('#depot-go');
  if (await tab.isVisible('#tour')) await tab.click('#tour-skip');
};
const notes = () => tab.evaluate(() => window.__notes);
const pressed = () => tab.locator('#sound').getAttribute('aria-pressed');

/** Play a little: arm a card, tap a square, send the wave. Best effort — a tap
 *  that misses is not what this checks. */
const play = async () => {
  await tab.evaluate(() => document.querySelector('.palette .card')?.click());
  await tab.mouse.click(60, 500);
  await tab.waitForTimeout(150);
  await tab.click('#send').catch(() => {});
  await tab.waitForTimeout(1200);
};

await open();
pass(await shut(tab, '#tour'), 'the walkthrough is out of the way');
pass((await pressed()) === 'false', 'sound is off at load');
pass(await tab.locator('.sound__off').isVisible(), 'the button shows it is off');
pass((await notes()) === 0, 'nothing has been played');

await play();
pass((await notes()) === 0, 'still silent while the sound is off');

await tab.locator('#sound').tap();
await tab.waitForTimeout(300);
pass((await pressed()) === 'true', 'one tap turns it on');
pass(await tab.locator('.sound__on').isVisible(), 'and the button shows so');

await play();
const heard = await notes();
pass(heard > 0, `the yard is heard while it is played (${heard} notes)`);

const away = await tab.evaluate(() => {
  Object.defineProperty(document, 'hidden', { get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  return window.__notes;
});
await tab.waitForTimeout(1500);
pass((await notes()) === away, 'a hidden tab plays nothing');

await open();
pass((await pressed()) === 'true', 'the choice is remembered after a reload');
await tab.locator('#sound').tap();
await tab.waitForTimeout(200);
await open();
const offAgain = (await pressed()) === 'false';
pass(offAgain, 'and remembered again when turned off');

// Changing yard while paused must not leave the new run silent.
await tab.locator('#sound').tap();
await play();
await tab.locator('#pause').tap();
await tab.locator('#yards-btn').tap();
await tab.locator('.plan:not([aria-current])').first().tap();
await tab.waitForTimeout(700); // Send is deaf for a moment after a page closes
const moved = await notes();
await play();
const after = (await notes()) - moved;
pass(after > 0, `a yard changed to while paused is heard (${after} notes)`);
await tab.locator('#sound').tap();

pass(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close();
process.exit(errors.length === 0 && offAgain && after > 0 ? 0 : 1);
