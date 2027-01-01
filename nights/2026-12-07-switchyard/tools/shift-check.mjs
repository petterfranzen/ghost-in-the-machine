#!/usr/bin/env node
// shift-check — play the first yard of a shift on the built page with real clicks and a
// quick clock, take a ticket with the keyboard, see that the shift is still there
// after a reload, and throw a lever or two. Then the grades: win a day turn, start the
// harder one it opens, and see that its rules last.   node tools/shift-check.mjs   (needs Playwright and a Chromium)

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { openYards } from './open-yards.mjs';
import { dirname, join } from 'node:path';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}
const { chromium } = await loadPlaywright();
const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html') + '?seed=check';
let failed = 0;
const pass = (ok, what) => { failed += Number(!ok); console.log((ok ? 'ok   ' : 'FAIL ') + what); };

const browser = openYards(await chromium.launch());
/** Time on the page stands still but for `runFor`, so a busy machine sees the same shift. */
const still = async (tab) => {
  await tab.clock.install({ time: 0 });
  await tab.clock.pauseAt(1000);
};
for (const [width, height] of [[390, 844], [844, 390], [1280, 800]]) {
  const tab = await browser.newPage({ reducedMotion: 'reduce', viewport: { width, height } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await still(tab);
  await tab.goto(page);
  const text = (sel) => tab.locator(sel).textContent();
  pass(await tab.isVisible('#depot-go') && await tab.isHidden('#depot-close'), `${width}x${height}: it opens at the depot`);
  await tab.click('#depot-go');
  await tab.click('#tour-skip');
  pass((await text('#hud-best')) === '1/4' && (await text('#hud-wave')) === '1/12', 'the first yard of four, the first wave of twelve');

  /** Where a square is on the screen, whichever way the board lies. */
  const spot = async (col, row) => {
    const b = await tab.locator('#stage').boundingBox();
    const wide = b.width > b.height;
    const u = b.width / (wide ? 692 : 452);
    const [x, y] = wide ? [row, col] : [col, row];
    return [b.x + (46 + 60 * x) * u, b.y + (46 + 60 * y) * u];
  };
  /** Build on a square of the board. */
  const place = async (key, col, row) => {
    if (await tab.locator(`.card[data-key=${key}]`).getAttribute('aria-disabled') === 'true') return;
    if (await tab.locator('#inspect').isVisible()) await tab.keyboard.press('Escape');
    await tab.click(`.card[data-key=${key}]`);
    await tab.mouse.click(...await spot(col, row));
    await tab.keyboard.press('Escape');
  };
  /** Play the open yard until its page comes up. */
  const play = async () => {
    const squares = [['shoe', 3, 1], ['caps', 4, 1], ['shoe', 2, 3], ['crane', 3, 3], ['shoe', 4, 3], ['caps', 2, 1], ['shoe', 3, 5], ['crane', 4, 5], ['caps', 2, 5], ['shoe', 5, 1], ['shoe', 1, 3], ['crane', 2, 7]];
    const built = [];
    await tab.click('#speed');
    for (let i = 0; i < 500 && await tab.isHidden('#between') && await tab.isHidden('#end'); i += 1) {
      if (squares.length > 0) {
        const [next] = squares;
        const before = await text('#hud-brass');
        await place(...next);
        if ((await text('#hud-brass')) !== before) built.push(squares.shift());
      } else if (built.length > 0) {
        // All of them stand: raise one after the other to level 2, then 3.
        const [, col, row] = built[0];
        await tab.mouse.click(...await spot(col, row));
        if (await tab.isVisible('#upgrade') && await tab.isEnabled('#upgrade') && await tab.locator('#upgrade').getAttribute('aria-disabled') !== 'true') {
          await tab.click('#upgrade');
          built.push(built.shift());
        } else if (await tab.locator('.choice:visible:not(.choice--short)').count() === 2) {
          // The first tap reads, the second buys.
          await tab.locator('.choice:visible').first().click();
          await tab.locator('.choice:visible').first().click();
          built.shift();
        }
        
        await tab.keyboard.press('Escape');
      }
      // Small steps: the page must be met as it comes up.
      for (let t = 0; t < 2500 && await tab.isHidden('#between') && await tab.isHidden('#end'); t += 250) await tab.clock.runFor(250);
    }
  };
  await play();
  pass(await tab.isVisible('#between'), 'holding it turns to the tickets');
  const earned = (await tab.evaluate(() => JSON.parse(localStorage.getItem('switchyard.career')))).tallies;
  pass(earned >= 1 && /^\+\d token/.test(await text('#between-paid .paid__sum')) && /Tokens buy levers/.test(await text('#between-paid .paid__why')), `the page says what the yard paid, and what it is for: ${await text('#between-paid .paid__sum')}`);
  pass(await tab.locator('#between-paid .lever.is-free').first().isVisible(), 'and shows a lever they can buy');
  await tab.locator('#between-paid .lever.is-free').first().click();
  pass(await tab.isHidden('#frame'), 'a tap already on its way as the page comes up buys nothing');
  await tab.clock.runFor(600);
  await tab.locator('#between-paid .lever.is-free').first().click();
  const bought = await tab.locator('#frame .lever[data-looking]').getAttribute('data-key');
  await tab.click('#frame-throw');
  pass((await tab.locator('#frame .lever.has-notch').count()) === 1 && await tab.isHidden('#frame-clear'), `${bought} is thrown between two yards; nothing can be put back there`);
  await tab.click('#frame-close');
  const inShift = await tab.evaluate(() => JSON.parse(localStorage.getItem('switchyard.shift')).levers);
  pass(await tab.isVisible('#between') && inShift.join() === bought, 'Back goes to the tickets, and the shift has the lever');
  const promoted = [];
  for (let i = 0; i < 4 && await tab.isHidden('#between-reroll'); i += 1) {
    promoted.push(await text('#between-ask'));
    await tab.click('.ticket >> nth=1');
    await tab.click('#between-take');
  }
  pass((await tab.locator('.ticket').count()) === 3, `three tickets${promoted.length ? ` after: ${promoted.join('; ')}` : ''}`);
  const names = () => tab.locator('.ticket__name').allTextContents();
  const first = await names();
  await tab.click('#between-reroll');
  const second = await names();
  pass(second.every((n) => !first.includes(n)) && await tab.isDisabled('#between-reroll'), 'dealing again gives three others, once');

  await tab.reload();
  pass(/Carry on in yard 2/.test(await text('#depot-go')), 'the shift is still there after a reload');
  await tab.click('#depot-go');
  pass(JSON.stringify(await names()) === JSON.stringify(second), 'and so are the same tickets');
  await tab.keyboard.press('ArrowRight');
  pass((await tab.locator('.ticket[aria-checked=true]').count()) === 1, 'an arrow key picks one');
  await tab.keyboard.press('Enter');
  pass(/^Choose ticket 2 of 2/.test(await text('#between-ask')) && (await names()).every((n) => !second.includes(n)), 'Enter takes it, and there is a second one to choose');
  await tab.keyboard.press('ArrowRight');
  await tab.keyboard.press('Enter');
  pass((await text('#hud-best')) === '2/4' && await tab.isHidden('#between'), 'Enter takes that too, and the next yard opens');

  // Left in the middle of a wave, the yard is there again as it was, and waits.
  await tab.clock.runFor(900);
  await place('shoe', 3, 3);
  await place('shoe', 4, 3);
  await tab.click('#send');
  await tab.clock.runFor(9000);
  const left = await tab.locator('.hud').textContent();
  await tab.reload();
  pass(/at wave \d+ of 12\. The yard is saved/.test(await text('#depot-say')), `the depot says where it was left: ${await text('#depot-say')}`);
  await tab.click('#depot-go');
  pass((await text('#paused')) === 'Paused' && /Press play/.test(await text('#hint')), `it waits, and says: ${await text('#hint')}`);
  pass((await tab.locator('.hud').textContent()) === left, 'with the same brass, sheds and wave');
  await tab.click('#pause');
  await tab.clock.runFor(1000);
  pass((await text('#paused')) === '', 'and plays on');

  // A yard played with levers: the page tells of one, the rest and all that is for sale are at hand.
  if (width === 390) {
    await tab.evaluate(() => {
      localStorage.removeItem('switchyard.shift');
      localStorage.setItem('switchyard.career', JSON.stringify({ v: 1, notches: true, shifts: 2, wins: 0, furthest: 14, yards: 8, tallies: 9, firsts: [], levers: ['whistle', 'coupled', 'sanded'], newest: ['whistle', 'sanded'] }));
    });
    await tab.reload();
    await tab.click('#depot-go');
    await play();
    await tab.clock.runFor(600);
    const tell = tab.locator('#between-paid .paid__tell');
    const one = (await tab.locator('#between-paid .paid__gift:visible').count()) === 1;
    const seen = await tab.evaluate(() => {
      const foot = document.querySelector('#between .page__foot').getBoundingClientRect().top;
      const all = [...document.querySelectorAll('#between .lever, #between .ticket__words > :last-child')];
      return all.length === 5 && all.every((e) => e.getBoundingClientRect().bottom <= foot);
    });
    pass(one && seen, `after a yard with levers, one line tells of them, and two tickets and three levers are in sight: ${await tell.textContent()}`);
    const tall = (await tell.boundingBox()).height;
    await tell.click();
    const rest = await tab.locator('#between-paid .paid__rest .paid__gift:visible').allTextContents();
    await tell.click();
    pass(tall >= 44 && rest.length > 0 && await tab.isHidden('#between-paid .paid__rest'), `a tap shows the rest, and another hides it: ${rest.join('; ')}`);
  }

  // The lever frame, with what a few shifts would have earned.
  await tab.evaluate(() => localStorage.setItem('switchyard.career', JSON.stringify({ v: 1, shifts: 2, wins: 0, furthest: 14, yards: 8, levers: ['tools'] })));
  await tab.reload();
  pass((await text('#depot-levers')) === '10 tokens to spend', `an old save of eight yards has 11 tallies, enough for any three levers it could have thrown, and one is in the lever it did throw: ${await text('#depot-levers')}`);
  await tab.click('#depot-frame');
  if (await tab.isVisible('#frame-chips')) await tab.click('#frame-chips [data-line=gang]');
  await tab.click('#frame .lever[data-key=shoulder]');
  pass(await tab.isDisabled('#frame-throw') && /Spare parts/.test(await text('#frame-words')), 'a lever further on is locked, and says what it needs');
  if (await tab.isVisible('#frame-chips')) await tab.click('#frame-chips [data-line=skeleton]');
  await tab.click('#frame .lever[data-key=corner]');
  await tab.click('#frame-throw');
  pass((await tab.locator('#frame .lever.has-notch').count()) === 2, 'two levers thrown');
  const small = await tab.locator('#frame button').evaluateAll((all) => all.filter((b) => b.offsetParent && (b.offsetHeight < 44 || b.offsetWidth < 44 || [...b.querySelectorAll('.lever__name')].some((n) => n.scrollWidth > n.clientWidth + 1))).map((b) => b.dataset.key ?? b.textContent));
  pass(small.length === 0 && await tab.evaluate(() => document.querySelector('#frame').scrollWidth <= innerWidth), `every lever can be tapped and read, nothing runs off the side ${small.join()}`);
  await tab.keyboard.press('Escape');
  pass(await tab.isVisible('#depot') && await tab.evaluate(() => document.activeElement?.id === 'depot-frame'), 'Escape goes back to the depot');
  await tab.reload();
  pass((await tab.evaluate(() => JSON.parse(localStorage.getItem('switchyard.career')).levers.join())) === 'tools,corner', 'and they are kept');
  const tallies = () => tab.evaluate(() => JSON.parse(localStorage.getItem('switchyard.career')).tallies);
  const before = await tallies();
  await tab.click('#depot-drop');
  await tab.click('#depot-drop');
  pass(await tallies() === before, 'giving a shift up pays nothing twice');
  await tab.click('#depot-go');
  for (let i = 0; i < 200 && await tab.isHidden('#end'); i += 1) {
    if (await tab.isEnabled('#send')) await tab.click('#send');
    await tab.clock.runFor(4000);
  }
  pass(await tab.isVisible('#end-paid') && /All levers/.test(await text('#end-paid')), `a lost shift ends with: ${await text('#end-paid .paid__sum')}: ${await text('#end-paid .paid__head')}`);
  await tab.click('#end-paid .paid__all');
  await tab.click('#frame-clear');
  pass((await tab.locator('#frame .lever.has-notch').count()) === 0, 'they can all be put back');
  await tab.click('#frame-close');
  pass(await tab.isVisible('#end'), 'Back goes to the page it came from');
  pass(errors.length === 0, `no errors${errors.length ? `: ${errors[0]}` : ''}`);
  await tab.close();
}

// The grades, on a copy of the page whose last yard has wagons made of paper, so that a
// shift can be won here in a moment. In its second one only the engine gets through.
const paper = mkdtempSync(join(tmpdir(), 'switchyard-'));
cpSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist'), paper, { recursive: true });
const app = readFileSync(join(paper, 'app.js'), 'utf8');
const thin = app.replace(/hp: 1\.98, engines: 2/, 'hp: 0.01, engines: 0');
const paperYards = thin.replace(/hp: 1\.13, engines: 1, brass: 240/, 'hp: 0.05, engines: 1, brass: 900');
const solid = paperYards.replace(/hp: 640,/, 'hp: 12800,');
pass(thin !== app && paperYards !== thin && solid !== paperYards, 'the paper yard could be made');
writeFileSync(join(paper, 'app.js'), solid);
for (const [width, height] of [[390, 844], [360, 640], [1280, 800]]) {
  const tab = await browser.newPage({ reducedMotion: 'reduce', viewport: { width, height } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await still(tab);
  await tab.goto(`file://${join(paper, 'index.html')}?seed=check`);
  const text = (sel) => tab.locator(sel).textContent();
  const kept = (key) => tab.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
  pass(await tab.isHidden('#depot-grades'), `${width}x${height}: no grades to choose before the first win`);
  const order = ['hairpin', 'flyover', 'tunnel', 'points'];
  const last = { v: 1, seed: 'paper', levers: [], order, leg: 3, stage: 'yard', picks: [], learned: {}, habits: [], used: [], offer: [], rerolls: 0, waves: 36, clean: 0 };
  /** Come back with a career and a shift as they would have been saved. */
  const back = async (career, shift) => {
    await tab.evaluate(([c, s]) => {
      localStorage.setItem('switchyard.toured', '1');
      localStorage.setItem('switchyard.career', JSON.stringify({ v: 1, shifts: 1, wins: 0, furthest: 14, yards: 8, levers: [], ...c }));
      localStorage.setItem('switchyard.shift', s ? JSON.stringify(s) : '');
    }, [career, shift]);
    await tab.reload();
  };
  const card = async (key, col, row) => {
    const b = await tab.locator('#stage').boundingBox();
    const wide = b.width > b.height;
    const u = b.width / (wide ? 692 : 452);
    const [x, y] = wide ? [row, col] : [col, row];
    await tab.click(`.card[data-key=${key}]`);
    await tab.mouse.click(b.x + (46 + 60 * x) * u, b.y + (46 + 60 * y) * u);
    await tab.keyboard.press('Escape');
  };
  /** Send all there is until the shift turns a page. */
  const through = async () => {
    await tab.clock.runFor(700);
    for (let i = 0; i < 260 && await tab.isHidden('#end') && await tab.isHidden('#between'); i += 1) {
      if (await tab.isEnabled('#send')) await tab.click('#send');
      await tab.clock.runFor(2500);
    }
  };

  // A save from before there were grades, in its last yard.
  await back({}, last);
  await tab.click('#depot-go');
  for (const at of [['crane', 2, 4], ['shoe', 1, 4], ['shoe', 3, 4], ['crane', 2, 6], ['shoe', 1, 6], ['shoe', 3, 6], ['shoe', 1, 2], ['shoe', 3, 2]]) await card(...at);
  await through();
  pass(/all the yards/.test(await text('#end-title')) && /^Day shift\./.test(await text('#end-note')) && /opened the Late shift/.test(await text('#end-grade')), `an old save is won as a day turn, and that says: ${await text('#end-grade')}`);
  pass((await text('#end-again')) === 'Start a Late shift' && (await kept('switchyard.career')).opened === 1, 'the next one is offered and kept');
  await tab.click('#end-depot');
  pass(await tab.isChecked('.grade input[value="1"]') && await tab.isDisabled('.grade input[value="2"]'), 'the depot has it picked, and the one after it still shut');
  await tab.focus('.grade input[value="1"]');
  await tab.keyboard.press('ArrowUp');
  pass((await text('#depot-go')) === 'Start a Day shift' && /fully repaired/.test(await text('#depot-rules')), 'an arrow key goes back to the easier one');
  await tab.click('.grade >> nth=1');
  pass((await text('#depot-go')) === 'Start a Late shift' && /only a third/.test(await text('#depot-rules')), `picked again, it says: ${await text('#depot-rules')}`);
  const small = await tab.locator('.grade').evaluateAll((all) => all.filter((b) => b.offsetHeight < 44 || b.scrollWidth > b.clientWidth + 1 || parseFloat(getComputedStyle(b).fontSize) < 16).length);
  pass(small === 0 && await tab.evaluate(() => document.querySelector('#depot').scrollWidth <= innerWidth), 'every grade can be tapped and read');
  await tab.click('#depot-go');
  pass(/^Late shift: sheds/.test(await text('#hint')) && (await kept('switchyard.shift')).grade === 1, `the yard opens with: ${await text('#hint')}`);

  // Half way through one, with the sheds still short.
  await back({ wins: 1, opened: 2 }, { ...last, grade: 2, worn: 30 });
  pass(/Night shift/.test(await text('#depot-rules')) && await tab.isHidden('#depot-grades'), 'a shift under way keeps its grade over a reload');
  await tab.click('#depot-go');
  pass((await text('#hud-sheds')) === '70', 'and what its sheds were short of');
  pass(/lamp/.test(await text('#hint')), `the night's rule is said before the first machine: ${await text('#hint')}`);
  await through();
  pass(/^Night shift\./.test(await text('#end-note')) && /which asks/.test(await text('#end-grade')) && (await text('#end-again')) === 'Start a Night shift', 'lost, it says which it was and offers the same again');
  pass(/^Lost on wave \d+ of \d+\. Through in this yard: /.test(await text('#end-why')) && [2, 3].includes(await tab.locator('#end-why p').count()), `and what it was lost to: ${await text('#end-why')}`);

  // Nothing is bought unread where the cards have no room to say what they are.
  await back({ wins: 1 }, null);
  await tab.click('#depot-go');
  if (width < 700) {
    const b = await tab.locator('#stage').boundingBox();
    const u = b.width / 452;
    await tab.mouse.click(b.x + (46 + 60 * 3) * u, b.y + (46 + 60) * u);
    const brass = await text('#hud-brass');
    await tab.click('.card[data-key=caps]');
    pass((await text('#hud-brass')) === brass && /Lays small explosives/.test(await text('#hint')), `the first tap on a card says: ${await text('#hint')}`);
    await tab.clock.runFor(800); // a finger that reads first; a double tap counts once
    await tab.click('.card[data-key=caps]');
    await tab.clock.runFor(200);
    pass(Number(await text('#hud-brass')) === Number(brass) - 55, 'the second one builds it');
  }
  // While a card is only being read, other squares can be compared for nothing: by mouse
  // in a narrow window, and by finger. Where the cards say it all, one click builds.
  await back({ wins: 1 }, null);
  await tab.click('#depot-go');
  await tab.clock.runFor(800);
  const b = await tab.locator('#stage').boundingBox();
  const wide = b.width > b.height;
  const u = b.width / (wide ? 692 : 452);
  const at = (col, row) => (wide ? [row, col] : [col, row]).map((n, i) => (i ? b.y : b.x) + (46 + 60 * n) * u);
  const brass = async () => Number(await text('#hud-brass'));
  const purse = await brass();
  if (width < 700) {
    await tab.mouse.click(...at(3, 1));
    await tab.click('.card[data-key=shoe]');
    for (const spot of [[4, 1], [2, 1], [3, 1], [4, 1]]) await tab.mouse.click(...at(...spot));
    pass(await brass() === purse && /again to build/.test(await text('#hint')), `other squares can be looked at for nothing: ${await text('#hint')}`);
    await tab.mouse.click(...at(4, 1));
    pass(await brass() === purse - 25, 'and the one it stands on, tapped again, builds');
    await tab.mouse.click(...at(4, 1));
    pass(await tab.isVisible('#inspect'), 'there, and nowhere else');
  } else {
    await tab.click('.card[data-key=shoe]');
    await tab.keyboard.down('Shift');
    const left = [purse];
    for (const col of [2, 3, 4]) {
      await tab.mouse.click(...at(col, 1));
      left.push(await brass());
    }
    await tab.keyboard.up('Shift');
    pass(left.every((n, i) => i === 0 || n < left[i - 1]), `three clicks with Shift held build three: ${left.join(', ')} brass`);
  }
  // The last engine alone: quicker with hands off, at the usual pace while tapping, and
  // the same outcome either way.
  if (width === 390) {
    const crawl = async (tapping) => {
      await back({}, { ...last, order: ['flyover', 'hairpin', 'tunnel', 'points'], leg: 1, waves: 12 });
      await tab.click('#depot-go');
      await tab.clock.runFor(900);
      for (const at of [['shoe', 3, 3], ['shoe', 4, 3], ['crane', 3, 1], ['shoe', 4, 1], ['caps', 2, 1], ['shoe', 2, 3]]) await card(...at);
      let alone = -1;
      for (let i = 0; i < 500; i += 1) {
        if (await tab.isVisible('#between') || await tab.isVisible('#end')) return { alone, seconds: i - alone, note: await text('#between-note') };
        if (await tab.isEnabled('#send')) await tab.click('#send');
        await tab.clock.runFor(1000);
        if (alone < 0 && /^Only the engine/.test(await text('#hint'))) alone = i;
        if (alone >= 0 && tapping) await tab.mouse.click(width / 2, 10);
      }
      return { alone, seconds: 0, note: '' };
    };
    const [off, on] = [await crawl(false), await crawl(true)];
    pass(off.alone > 0 && on.alone > 0 && off.seconds * 3 <= on.seconds * 2, `alone, the engine takes ${off.seconds} s with hands off and ${on.seconds} s while tapping`);
    pass(off.note !== '' && off.note === on.note, `and either way: ${off.note}`);
  }
  await back({}, null);
  await tab.evaluate(() => localStorage.removeItem('switchyard.toured'));
  await tab.reload();
  await tab.click('#depot-go');
  const touring = await tab.isVisible('#tour');
  await tab.keyboard.press('Escape');
  pass(touring && await tab.isHidden('#tour'), 'Escape closes the tour');
  pass(errors.length === 0, `no errors${errors.length ? `: ${errors[0]}` : ''}`);
  await tab.close();
}
rmSync(paper, { recursive: true, force: true });
await browser.close();
process.exit(failed ? 1 : 0);
