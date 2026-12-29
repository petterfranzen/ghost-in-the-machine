// The sheets that ask for a choice for good (seed draft, occasion, strain), on
// phones of every height, on their side and at 1280x800: the button that takes it
// is always in view, the last option can be scrolled clear of it, and picking an
// option leaves the sheet where it was.
// Run after ./build.sh: node tools/choice-check.mjs
import { createRequire } from 'node:module';
import { choose, endDay, newRun } from '../src/garden.ts';
import { STRAINS } from '../src/cards.ts';
import { saveRun } from '../src/save.ts';

const { chromium } = createRequire('/')('playwright');
const url = new URL('../dist/index.html?seed=check', import.meta.url).href;
const stored = (run) => {
  const store = { 'sunhouse.intro.v5': '["start","village","second","year","blight","stove","hedge","gale"]' };
  saveRun({ getItem: () => null, setItem: (k, v) => { store[k] = v; } }, run);
  return store;
};
// One run for each kind of choice, stopped at it.
const asked = {};
{
  const run = newRun(5, 'walled', 1);
  for (let day = 0; day < 5; day += 1) {
    while (run.pending.length) {
      asked[run.pending[0].kind] ??= stored(run);
      choose(run, 0);
    }
    endDay(run);
  }
}
{
  const run = newRun(5, 'walled', 1);
  while (run.pending.length) choose(run, 0);
  run.pending.push({ kind: 'strain', crop: 'wheat', options: STRAINS.wheat.slice(0, 2).map((s) => s.id) });
  asked.strain = stored(run);
}

const browser = await chromium.launch();
const wrong = [];
for (const kind of ['draft', 'occasion', 'strain']) if (!asked[kind]) wrong.push(`no run asks for a ${kind}`);
await Promise.all([[320, 568], [360, 640], [390, 664], [390, 844], [844, 390], [1280, 800]].map(async ([width, height]) => {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  for (const kind in asked) {
    const at = `${width}x${height}, ${kind}`;
    await page.goto(url);
    await page.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, asked[kind]);
    await page.reload();
    await page.click('[data-carry-on]');
    const look = () => page.evaluate(() => {
      const sheet = document.querySelector('.sheet--choice');
      const bar = sheet.querySelector('.sheet__btns');
      const b = bar.querySelector('.primary').getBoundingClientRect();
      const options = [...sheet.querySelectorAll('[data-pick]')];
      return {
        top: sheet.scrollTop, over: sheet.scrollHeight - sheet.clientHeight, side: sheet.scrollWidth - sheet.clientWidth,
        inView: b.top >= 0 && b.bottom <= window.innerHeight && b.left >= 0 && b.right <= window.innerWidth,
        clear: options[options.length - 1].getBoundingClientRect().bottom <= bar.getBoundingClientRect().top + 1,
      };
    });
    const first = await look();
    if (!first.inView) wrong.push(`${at}: the button is out of view`);
    if (first.side > 0) wrong.push(`${at}: the sheet scrolls sideways`);
    await page.evaluate(() => { const s = document.querySelector('.sheet--choice'); s.scrollTop = s.scrollHeight; });
    const end = await look();
    if (!end.clear) wrong.push(`${at}: the last option stays behind the button`);
    await page.evaluate(() => [...document.querySelectorAll('[data-pick]')].at(-1).click());
    const picked = await look();
    if (Math.abs(picked.top - end.top) > 1) wrong.push(`${at}: picking moves the sheet from ${end.top} to ${picked.top}`);
    if (!picked.inView) wrong.push(`${at}: the button to take it is out of view`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-${kind}.png` });
  }
}));
await browser.close();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log('ok: every choice can be read and taken without the button leaving the view');
