// The two arrows under a regular's orders on a phone, at every width it has to
// hold: the count stays on one line inside its column, the arrows are centred
// in targets of at least 44px, and they turn the orders.
// Run after ./build.sh: node tools/orders-check.mjs
import { createRequire } from 'node:module';
import { choose, endDay, newRun } from '../src/garden.ts';
import { SEASON_DAYS } from '../src/calendar.ts';
import { saveRun } from '../src/save.ts';

const { chromium } = createRequire('/')('playwright');
const url = new URL('../dist/index.html?seed=check', import.meta.url).href;

// The first morning of High summer: every regular shows two orders.
const run = newRun(5, 'walled', 1);
const choices = () => { while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0); };
choices();
while (run.day < SEASON_DAYS.thaw) { endDay(run); choices(); }
const store = { 'sunhouse.intro.v5': '["start","village","second","year","blight","stove","hedge","gale"]' };
saveRun({ getItem: () => null, setItem: (k, v) => { store[k] = v; } }, run);

const browser = await chromium.launch();
const wrong = [];
await Promise.all([[320, 568], [360, 740], [375, 667], [390, 844], [430, 932]].map(async ([width, height]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
  const at = `${width}x${height}`;
  page.on('pageerror', (e) => wrong.push(`${at}: ${e}`));
  await page.goto(url);
  await page.evaluate((o) => { for (const k in o) localStorage.setItem(k, o[k]); }, store);
  await page.reload();
  await page.click('[data-carry-on]');
  const { pagers, bad } = await page.evaluate(() => {
    const bad = [];
    const words = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r; };
    const pagers = [...document.querySelectorAll('.orders__steps')];
    for (const p of pagers) {
      const column = p.getBoundingClientRect();
      const count = p.querySelector('.orders__count');
      const text = words(count).getBoundingClientRect();
      if (text.height > parseFloat(getComputedStyle(count).fontSize) * 1.6) bad.push(`"${count.textContent}" is ${text.height.toFixed(0)}px tall, more than one line`);
      if (text.left < column.left - 1 || text.right > column.right + 1) bad.push(`"${count.textContent}" is wider than its column`);
      for (const b of p.querySelectorAll('button')) {
        const box = b.getBoundingClientRect();
        const sign = words(b).getBoundingClientRect();
        if (box.width < 43.5 || box.height < 43.5) bad.push(`an arrow is only ${box.width.toFixed(0)}x${box.height.toFixed(0)}`);
        if (Math.abs((sign.left + sign.right - box.left - box.right) / 2) > 1.5) bad.push('an arrow is not centred');
      }
    }
    return { pagers: pagers.length, bad };
  });
  if (pagers !== 3) wrong.push(`${at}: ${pagers} regulars show arrows, not 3`);
  for (const b of bad) wrong.push(`${at}: ${b}`);
  await page.locator('[data-onward]').first().click();
  if ((await page.locator('.orders__count').first().textContent()) !== '2 of 2') wrong.push(`${at}: the arrow does not turn the order`);
}));
await browser.close();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log('ok: the order arrows hold at 320 to 430px');
