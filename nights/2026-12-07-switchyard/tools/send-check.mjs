#!/usr/bin/env node
// send-check: does the longest thing the Send button can say fit on a phone?
// Writes the highest wave and its early bonus into the built page and measures.
//
//   node tools/send-check.mjs            # against dist/

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { EARLY_BASE, EARLY_PER } from '../src/config.ts';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();

const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');
/** Far past any run: a saved best stops counting at 1000. */
const WAVE = 999;
const SAYS = [
  [`Send wave ${WAVE}`, `+${Math.ceil(EARLY_BASE + EARLY_PER * WAVE)} brass now`],
  [`Wave ${WAVE}`, '999 left'],
  ['Paused', 'Resume to send'],
];
const SIZES = [[320, 640], [360, 640], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932]];

const browser = await chromium.launch();
let failed = 0;
for (const [width, height] of SIZES) {
  const tab = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  await tab.goto(page);
  await tab.click('#depot-go');
  await tab.click('#tour-skip');
  const bad = await tab.evaluate((says) => {
    // Hold the page's own frame loop off the button while it is measured.
    window.requestAnimationFrame = () => 0;
    return new Promise((done) => setTimeout(done, 100)).then(() => says.filter(([text, sub]) => {
      document.querySelector('#send-text').textContent = text;
      document.querySelector('#send-sub').textContent = sub;
      const button = document.querySelector('#send').getBoundingClientRect();
      const small = [...document.querySelectorAll('.foot button')].some((b) => b.offsetWidth < 44 || b.offsetHeight < 44);
      return small || [...document.querySelectorAll('#send-text, #send-sub')].some((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        const rows = [...range.getClientRects()];
        return rows.length !== 1 || rows[0].left < button.left - 0.5 || rows[0].right > button.right + 0.5
          || rows[0].top < button.top - 0.5 || rows[0].bottom > button.bottom + 0.5;
      });
    }).map(([text]) => text));
  }, SAYS);
  console.log((bad.length ? 'FAIL ' : 'ok   ') + `${width}x${height}` + (bad.length ? `: ${bad.join(', ')}` : ''));
  failed += bad.length;
  await tab.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
