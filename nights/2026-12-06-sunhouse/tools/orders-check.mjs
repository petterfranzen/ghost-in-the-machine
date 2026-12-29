// A regular's two orders on a phone, at every width they have to hold: both in
// view at once, each at least 44px tall, and their words inside their column.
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
  const bad = await page.evaluate(() => {
    const bad = [];
    for (const regular of document.querySelectorAll('.regular')) {
      const orders = [...regular.querySelectorAll('.order')];
      if (orders.length !== 2) bad.push(`${orders.length} orders are shown, not 2`);
      for (const o of orders) {
        const box = o.getBoundingClientRect();
        if (box.width < 43.5 || box.height < 43.5) bad.push(`an order is only ${box.width.toFixed(0)}x${box.height.toFixed(0)}`);
        const words = document.createRange();
        words.selectNodeContents(o);
        for (const r of words.getClientRects()) if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) bad.push(`"${o.textContent.trim().replace(/\s+/g, ' ')}" is larger than its ticket`);
      }
    }
    return bad;
  });
  for (const b of new Set(bad)) wrong.push(`${at}: ${b}`);
}));
await browser.close();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log('ok: both orders of every regular show at 320 to 430px');
