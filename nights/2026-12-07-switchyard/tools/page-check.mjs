#!/usr/bin/env node
// page-check: what happens where the yard and its pages meet. A double tap on a page
// must not send a wave, a tab that was away must not let the yard roll, the page after a
// yard must not turn up over the next one, and Tab must stay on what lies on top.
//
//   node tools/page-check.mjs            # against dist/, or another folder given after it

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

import { UPGRADES } from '../src/upgrades.ts';
import { YARD_ORDER } from '../src/yards.ts';

/** Put away by the game. It may still be fading, and a tap must go through it then. */
const shut = (tab, sel) => tab.locator(sel).evaluate((n) => n.hidden);

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const dist = process.argv[2] ? resolve(process.argv[2]) : join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const page = `file://${join(dist, 'index.html')}?seed=check`;
let failed = 0;
const pass = (ok, what) => { failed += Number(!ok); console.log((ok ? 'ok   ' : 'FAIL ') + what); };

/** A shift with a ticket to take before its second yard. */
const CHOOSING = {
  v: 1, seed: 'x', levers: [], order: YARD_ORDER, leg: 1, stage: 'choose', more: 0, picks: [],
  learned: { shoe: 0, crane: 0, brake: 0, caps: 0 }, habits: [], used: ['shoe'], offer: ['skip', 'racks', 'longbeams'], rerolls: 1, waves: 5, clean: 0,
};

const browser = await chromium.launch();
async function check(width, height) {
  const at = `${width}x${height}: `;
  const context = await browser.newContext({ viewport: { width, height } });
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.clock.install();
  await tab.goto(page);
  const text = (sel) => tab.locator(sel).textContent();
  const store = (key, value) => tab.evaluate(([k, v]) => localStorage.setItem(k, v), [key, typeof value === 'string' ? value : JSON.stringify(value)]);
  const order = await tab.evaluate(() => [...document.querySelectorAll('.plan__name')].length);
  pass(order === 6, `${at}six yards at the depot`);
  await store('switchyard.toured', '1');

  // A double tap on the page before must not send the first wave.
  await store('switchyard.shift', CHOOSING);
  await tab.reload();
  await tab.click('#depot-go');
  await tab.click('.ticket >> nth=0');
  const take = await tab.locator('#between-take').boundingBox();
  // Where Send will be: measured on the yard, then the page is opened anew.
  await tab.click('#between-take');
  const send = await tab.locator('#send').boundingBox();
  const x = (Math.max(take.x, send.x) + Math.min(take.x + take.width, send.x + send.width)) / 2;
  // On a wide window they no longer lie over each other; then it is a double tap on Take itself.
  const top = Math.max(take.y, send.y);
  const low = Math.min(take.y + take.height, send.y + send.height);
  const over = top < low;
  const y = over ? (top + low) / 2 : take.y + take.height / 2;
  await store('switchyard.shift', CHOOSING);
  await tab.reload();
  await tab.click('#depot-go');
  await tab.click('.ticket >> nth=0');
  await tab.mouse.dblclick(x, y, { delay: 20 });
  await tab.waitForTimeout(100);
  pass(await shut(tab, '#between') && /^Send now/.test(await text('#send-sub')), `${at}a double tap on Take leaves the first wave unsent`);
  await tab.clock.runFor(700);
  await tab.mouse.click(x, over ? y : send.y + send.height / 2);
  await tab.waitForTimeout(50);
  pass(/left$/.test(await text('#send-sub')), `${at}and a tap after that sends it`);

  // The tab goes away while the Depot lies over a rolling wave.
  const away = (hidden) => tab.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await tab.click('#yards-btn');
  await tab.click('#depot-close');
  pass((await text('#paused')) === '', `${at}the yard rolls on after the Depot`);
  await tab.click('#yards-btn');
  await away(true);
  await away(false);
  await tab.click('#depot-close');
  pass((await text('#paused')) === 'Paused', `${at}but not when the tab was away meanwhile`);
  if ((await text('#paused')) !== '') await tab.click('#pause');

  /** Lose the yard, and stop just as its last page is on the way. */
  const lose = async () => {
    for (let i = 0; i < 4000 && await tab.isEnabled('#pause'); i += 1) {
      if (await tab.isEnabled('#send')) await tab.click('#send');
      await tab.clock.runFor(300);
    }
    return shut(tab, '#end');
  };
  pass(await lose(), `${at}the yard is lost, and its page not up yet`);
  await tab.click('#ledger-btn');
  await tab.clock.runFor(2000);
  pass(await tab.isVisible('#ledger') && await shut(tab, '#end'), `${at}an open Guide is not covered by the end of the shift`);
  if (await shut(tab, '#end')) await tab.click('#ledger-close');
  pass(await tab.isVisible('#end') && await shut(tab, '#ledger'), `${at}closing it turns to the end of the shift`);
  await tab.click('#end-again');
  await tab.clock.runFor(700);
  pass(await lose(), `${at}lost again`);
  await tab.click('#yards-btn');
  await tab.click('#depot-go');
  await tab.clock.runFor(2000);
  pass(await shut(tab, '#end') && (await text('#hud-best')) === '1/4', `${at}a new shift is not covered by the end of the old one`);

  // Tab and Shift+Tab stay on what lies on top.
  const inside = async (sel, key, times) => {
    for (let i = 0; i < times; i += 1) {
      await tab.keyboard.press(key);
      if (!await tab.evaluate((s) => document.activeElement === document.body || Boolean(document.activeElement?.closest(s)), sel)) return false;
    }
    return true;
  };
  await tab.click('#ledger-btn');
  pass(await inside('#ledger', 'Shift+Tab', 6) && await inside('#ledger', 'Tab', 6), `${at}Tab stays in the Guide`);
  await tab.keyboard.press('Escape');
  pass(await tab.evaluate(() => document.activeElement?.id === 'ledger-btn'), `${at}and goes back to its button`);

  // Going back through the lever frame, no lever may sit under the foot of the page.
  await tab.click('#yards-btn');
  await tab.click('#depot-frame');
  await tab.waitForTimeout(100);
  // One lever of the frame is a stop for Tab, and the arrows go from there. A phone shows one line at a time.
  const lines = await tab.locator('#frame-chips button').evaluateAll((all) => all.map((b) => b.dataset.line));
  const met = new Set();
  const hid = [];
  for (const line of lines) {
    if (await tab.isVisible('#frame-chips')) await tab.click(`#frame-chips [data-line=${line}]`);
    await tab.locator(`[data-line=${line}] .lever`).first().click();
    const steps = [0, 1, 2, 3].flatMap(() => ['ArrowRight', 'ArrowLeft', 'ArrowDown']);
    for (const key of steps) {
      await tab.keyboard.press(key);
      const [name, under] = await tab.evaluate(() => {
        const a = document.activeElement;
        if (!a?.matches('#frame .lever')) return ['', false];
        const [box, side] = [a.getBoundingClientRect(), document.querySelector('.frame__side').getBoundingClientRect()];
        return [a.dataset.key, side.left < box.right && box.bottom > side.top + 1];
      });
      if (name) met.add(name);
      else hid.push('nothing');
      if (under) hid.push(name);
    }
  }
  const all = await tab.locator('#frame .lever').count();
  pass(met.size === all && hid.length === 0, `${at}every lever can be reached with the arrows and is in sight: ${met.size} of ${all}${hid.length ? `, but not ${hid.join()}` : ''}`);
  pass(errors.length === 0, `${at}no errors${errors.length ? `: ${errors[0]}` : ''}`);
  await context.close();
}

/** Every ticket there is, three at a time, below a long report: all the words in sight without a scroll. */
async function tickets(width, height) {
  const context = await browser.newContext({ viewport: { width, height } });
  const tab = await context.newPage();
  await tab.goto(page);
  const keys = Object.keys(UPGRADES);
  const hid = [];
  for (let i = 0; i < keys.length; i += 3) {
    const offer = [0, 1, 2].map((n) => keys[(i + n) % keys.length]);
    await tab.evaluate((shift) => {
      localStorage.setItem('switchyard.career', JSON.stringify({ v: 1, notches: true, shifts: 2, wins: 0, furthest: 14, yards: 7, tallies: 9, firsts: [], levers: ['whistle', 'coupled', 'steam', 'sanded'] }));
      localStorage.setItem('switchyard.shift', JSON.stringify(shift));
    }, { ...CHOOSING, order: YARD_ORDER.slice(0, 4), leg: 3, offer });
    await tab.reload();
    await tab.click('#depot-go');
    hid.push(...await tab.evaluate(() => {
      // As a yard that paid ends: many tallies, and the longest a lever has to say.
      const head = document.querySelector('#between-paid .paid__head');
      head.querySelector('.paid__got').innerHTML = `<b class="paid__sum">+1 tally</b><span class="paid__have"><span class="discs">${'<i class="is-on"></i>'.repeat(12)}</span>12 to spend</span>`;
      head.insertAdjacentHTML('beforeend', '<p class="paid__why">1 for defending the yard.</p><button class="paid__did paid__tell"><span class="paid__gift is-idle"><b>Coupled up</b> did nothing: no two different machines that hit stood side by side <span class="paid__more">2 more</span></span></button>');
      const foot = document.querySelector('#between .page__foot').getBoundingClientRect().top;
      const buy = [...document.querySelectorAll('#between .lever')];
      const low = buy.length === 3 && buy.every((e) => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().bottom <= foot && e.querySelector('.lever__name').scrollWidth <= e.querySelector('.lever__name').clientWidth) ? [] : ['the levers to buy'];
      return [...low, ...[...document.querySelectorAll('#between .ticket')].filter((t) => {
        const card = t.getBoundingClientRect();
        return [...t.querySelectorAll('.ticket__name, .ticket__text, .ticket__but')].some((e) => {
          const r = e.getBoundingClientRect();
          return r.height === 0 || r.top < card.top || r.bottom > Math.min(foot, card.bottom) + 0.5 || parseFloat(getComputedStyle(e).fontSize) < 16;
        });
      }).map((t) => t.dataset.key)];
    }));
  }
  pass(hid.length === 0, `${width}x${height}: the words of all ${keys.length} tickets are in sight, and three levers to buy${hid.length ? `, but not ${hid.join()}` : ''}`);
  await context.close();
}

await Promise.all([[390, 844], [1280, 800]].map(([w, h]) => check(w, h)));
await Promise.all([[390, 844], [360, 640], [844, 390], [1280, 800]].map(([w, h]) => tickets(w, h)));
await browser.close();
process.exit(failed ? 1 : 0);
