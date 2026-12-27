// The first page in a browser: every glasshouse at every level, with and
// without a run to carry on, on phones of every height, a phone on its side and
// at 1280x800, and the page of a player who has won nothing yet. All of it fits
// without scrolling, no words lie behind the buttons, every rule can be read and
// Tab stays in the open rules.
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
const look = (page) => page.evaluate(() => {
  const start = document.querySelector('.start');
  const top = document.querySelector('.start__btns').getBoundingClientRect().top;
  return {
    over: Math.max(start.scrollHeight - start.clientHeight, start.scrollWidth - start.clientWidth),
    hidden: [...start.children].filter((n) => !n.matches('.start__btns') && n.getBoundingClientRect().bottom > top + 1).map((n) => n.className),
    small: [...start.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5 || r.left < 0 || r.right > window.innerWidth; }).map((b) => b.textContent),
  };
});
const judge = (where, { over, hidden, small }) => {
  if (over > 0 || hidden.length) wrong.push(`${where}: ${over}px too big, behind the buttons: ${hidden.join(', ') || 'nothing'}`);
  if (small.length) wrong.push(`${where}: too small or off the side: ${small.join(', ')}`);
};
const SIZES = [[390, 844], [412, 780], [390, 664], [375, 667], [360, 640], [320, 568], [844, 390], [1280, 800]];
await Promise.all(SIZES.flatMap((size) => [false, true].map(async (carry) => {
  const page = await (await browser.newContext({ viewport: { width: size[0], height: size[1] } })).newPage();
  page.on('pageerror', (e) => wrong.push(String(e)));
  await page.goto(url);
  if (!carry) { judge(`${size.join('x')}, nothing won yet`, await look(page)); pages += 1; }
  await page.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, { 'sunhouse.best.v1': best, ...(carry ? store : {}) });
  await page.reload();
  if (carry && !(await page.locator('[data-carry-on]').count())) wrong.push('the saved run is not offered');
  for (const house of HOUSE_IDS) for (let level = 1; level <= topLevel(house); level += 1) {
    const where = `${size.join('x')}${carry ? ', carry on' : ''}, ${house} ${level}`;
    await page.click(`[data-house="${house}"]`);
    await page.click(`[data-level="${level}"]`);
    pages += 1;
    judge(where, await look(page));
    const rules = settingsAt(house, level);
    if (rules.length > 1) {
      await page.click('[data-level-rules]');
      const sheet = await page.locator('[data-sheet]').textContent();
      for (const r of rules) if (!sheet.includes(r.text)) wrong.push(`${where}: the sheet leaves out ${r.name}`);
      if (house !== 'walled' && !sheet.includes(HOUSES[house].rule)) wrong.push(`${where}: the sheet leaves out the glasshouse's own rule`);
      for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await page.keyboard.press(key);
        if (await page.evaluate(() => { const a = document.activeElement; return a !== document.body && !a.closest('[data-sheet]'); })) { wrong.push(`${where}: ${key} leaves the open rules`); break; }
      }
      await page.click('[data-close]');
      if (!(await page.evaluate(() => document.activeElement?.hasAttribute('data-level-rules')))) wrong.push(`${where}: closing the sheet loses the focus`);
    }
  }
})));
await browser.close();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log(`ok: ${pages} first pages fit and tell their rules`);
