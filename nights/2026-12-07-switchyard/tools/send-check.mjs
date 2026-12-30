#!/usr/bin/env node
// send-check: does the longest thing the Send button can say fit on a phone, and
// does the machine's message under the board fit on the smallest one? Writes the
// highest wave and its early bonus into the built page and measures; then picks
// each machine card in turn at 320x568 and reads the hint.
//
//   node tools/send-check.mjs            # against dist/

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openYards } from './open-yards.mjs';
import { dirname, join } from 'node:path';
import { EARLY_BASE, EARLY_PER } from '../src/config.ts';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();

const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');
/** Far past any run: the simulator's strongest player ends around wave 23. */
const WAVE = 99;
const SAYS = [
  [`Wave ${WAVE} next`, `Send now: +${Math.ceil(EARLY_BASE + EARLY_PER * WAVE)}`],
  // With Whistle up, on the last wave of a shift's longest yard.
  ['Wave 5 next', '+99, +99 if clean'],
  ['Wave 5 in 38 s', '+99, +99 if clean'],
  [`Wave ${WAVE} next`, '99 left'],
  ['Send wave 1', 'Build first'],
  ['Paused', `Wave ${WAVE} next`],
  ['Paused', 'Resume to go on'],
];
const SIZES = [[320, 640], [360, 640], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932]];

const browser = openYards(await chromium.launch());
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
    }).map((lines) => lines.join(' / ')));
  }, SAYS);
  console.log((bad.length ? 'FAIL ' : 'ok   ') + `${width}x${height}` + (bad.length ? `: ${bad.join(', ')}` : ''));
  failed += bad.length;
  await tab.close();
}

// Every yard's idea fits on a short phone, in two lines at 16px.
{
  const tab = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });
  await tab.goto(page);
  const plans = await tab.locator('.plan').count();
  const cut = [];
  for (let i = 0; i < plans; i += 1) {
    await tab.goto(page);
    await tab.evaluate(() => localStorage.setItem('switchyard.toured', '1'));
    await tab.reload();
    await tab.locator('.plan').nth(i).click();
    await tab.waitForTimeout(100);
    const seen = await tab.evaluate(() => { const h = document.querySelector('#hint'); return { text: h.textContent, cut: h.scrollWidth > h.clientWidth + 1 || h.scrollHeight > h.clientHeight + 1, font: parseFloat(getComputedStyle(h).fontSize) }; });
    if (seen.cut || seen.font < 16) cut.push(seen.text);
  }
  const ok = plans > 5 && cut.length === 0;
  console.log(`${ok ? 'ok   ' : 'FAIL '}360x640: the ideas of ${plans} yards show in full${cut.map((c) => ` | ${c}`).join('')}`);
  failed += Number(!ok);
  await tab.close();
}

// The message under the board on the smallest phone: with each machine in turn
// its brief must show in full, in two lines at 16px, and the board, the cards
// and Send must not move under it.
{
  const tab = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.goto(page);
  await tab.click('.plan');
  await tab.click('#tour-skip');
  const pass = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); failed += Number(!ok); };
  const box = (sel) => tab.locator(sel).boundingBox();
  const same = (a, b) => Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y)
    && Math.round(a.width) === Math.round(b.width) && Math.round(a.height) === Math.round(b.height);
  const held = { yard: await box('.yard'), palette: await box('#palette'), send: await box('#send') };

  const keys = await tab.locator('#palette .card').evaluateAll((nodes) => nodes.map((n) => n.dataset.key));
  for (const key of keys) {
    await tab.click(`.card[data-key="${key}"]`);
    const seen = await tab.evaluate((key) => {
      const hint = document.querySelector('#hint');
      const brief = document.querySelector(`.card[data-key="${key}"] .card__brief`).textContent;
      const frame = hint.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(hint);
      const rows = [...range.getClientRects()];
      return {
        whole: hint.textContent.includes(brief),
        font: parseFloat(getComputedStyle(hint).fontSize),
        lines: new Set(rows.map((r) => Math.round(r.top))).size,
        inside: rows.every((r) => r.left >= frame.left - 2 && r.right <= frame.right + 2
          && r.top >= frame.top - 2 && r.bottom <= frame.bottom + 2),
        clipped: hint.scrollWidth > hint.clientWidth + 1 || hint.scrollHeight > hint.clientHeight + 1,
      };
    }, key);
    const still = same(await box('.yard'), held.yard) && same(await box('#palette'), held.palette) && same(await box('#send'), held.send);
    pass(seen.whole, `320x568 ${key}: the hint carries the machine's brief`);
    pass(seen.inside && !seen.clipped && seen.lines <= 2, `320x568 ${key}: the brief shows whole, in ${seen.lines} line${seen.lines === 1 ? '' : 's'}`);
    pass(seen.font >= 14, `320x568 ${key}: the hint type is ${seen.font}px`);
    pass(still, `320x568 ${key}: board, cards and Send hold still`);
    await tab.click(`.card[data-key="${key}"]`);
  }
  pass(errors.length === 0, `320x568: no page errors ${errors.join(' | ')}`);
  await tab.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
