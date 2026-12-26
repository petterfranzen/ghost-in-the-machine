// The first page in a browser: every glasshouse at every level, with and
// without a run to carry on, on a phone and at 1280x800. All of it fits without
// scrolling, no words lie behind the buttons, and every rule can be read.
// Run after ./build.sh: node tools/start-check.mjs
import { createRequire } from 'node:module';
import { newRun } from '../src/garden.ts';
import { HOUSE_IDS, HOUSES } from '../src/houses.ts';
import { settingsAt, topLevel } from '../src/levels.ts';
import { saveRun } from '../src/save.ts';

const { chromium } = createRequire('/')('playwright');
const url = new URL('../dist/index.html?seed=check', import.meta.url).href;
const best = JSON.stringify(Object.fromEntries(HOUSE_IDS.map((h) => [h, topLevel(h)])));
const store = {};
saveRun({ getItem: () => null, setItem: (k, v) => { store[k] = v; } }, newRun(5, 'walled', 6));

const browser = await chromium.launch();
const wrong = [];
let pages = 0;
await Promise.all([[390, 844], [1280, 800]].flatMap((size) => [false, true].map(async (carry) => {
  const page = await (await browser.newContext({ viewport: { width: size[0], height: size[1] } })).newPage();
  page.on('pageerror', (e) => wrong.push(String(e)));
  await page.goto(url);
  await page.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, { 'sunhouse.best.v1': best, ...(carry ? store : {}) });
  await page.reload();
  if (carry && !(await page.locator('[data-carry-on]').count())) wrong.push('the saved run is not offered');
  for (const house of HOUSE_IDS) for (let level = 1; level <= topLevel(house); level += 1) {
    const where = `${size.join('x')}${carry ? ', carry on' : ''}, ${house} ${level}`;
    await page.click(`[data-house="${house}"]`);
    await page.click(`[data-level="${level}"]`);
    pages += 1;
    const { over, hidden } = await page.evaluate(() => {
      const start = document.querySelector('.start');
      const top = document.querySelector('.start__btns').getBoundingClientRect().top;
      return {
        over: start.scrollHeight - start.clientHeight,
        hidden: [...start.children].filter((n) => !n.matches('.start__btns') && n.getBoundingClientRect().bottom > top + 1).map((n) => n.className),
      };
    });
    if (over > 0 || hidden.length) wrong.push(`${where}: ${over}px too tall, behind the buttons: ${hidden.join(', ') || 'nothing'}`);
    const rules = settingsAt(house, level);
    if (rules.length > 1) {
      await page.click('[data-level-rules]');
      const sheet = await page.locator('[data-sheet]').textContent();
      for (const r of rules) if (!sheet.includes(r.text)) wrong.push(`${where}: the sheet leaves out ${r.name}`);
      if (house !== 'walled' && !sheet.includes(HOUSES[house].rule)) wrong.push(`${where}: the sheet leaves out the glasshouse's own rule`);
      await page.click('[data-close]');
      if (!(await page.evaluate(() => document.activeElement?.hasAttribute('data-level-rules')))) wrong.push(`${where}: closing the sheet loses the focus`);
    }
  }
})));
await browser.close();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log(`ok: ${pages} first pages fit and tell their rules`);
