// Small faults in what a finger does to this page, checked on the built
// page with real taps. Run against dist/ (open the browser as the README says):
//
//   node tools/taps-check.mjs
//
// 1. A double tap on Take must not leave its second tap on Sound, Pause or 2x
//    once the page has closed under the finger, nor on Ledger or Depot, while a
//    press meant for one of them goes through at once.
// 2. Closing the Depot over a finished single yard must leave keyboard focus on
//    a visible button, not the page body.
// 3. Send pressed within a moment of a page closing must be shown as not ready,
//    not just dropped.
// 4. Take pressed by keyboard must leave focus on Send, at once and once the page
//    has settled, and Enter there must then send the wave.
// 5. Reading a machine must never spend brass: taps in random order on squares,
//    rails, cards, panels, the Ledger and Escape, by finger and by mouse, buy only
//    where a square or a card was asked for twice, or a card is in hand.
// 6. The machine cards can be tapped the moment a panel over them closes.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { openYards } from './open-yards.mjs';
import { dirname, join } from 'node:path';
import { fieldOf } from '../src/field.ts';
import { YARD_ORDER } from '../src/yards.ts';

const require = createRequire(import.meta.url);
const { chromium } = await import('playwright').catch(() => require('playwright'));
const site = `file://${join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html')}?seed=check`;
// A shift just past its first yard, at the Depot, with a ticket to take.
const SHIFT = { v: 1, seed: 'x', levers: [], order: YARD_ORDER, leg: 1, stage: 'choose', more: 0, picks: [], learned: { shoe: 0, crane: 0, brake: 0, caps: 0 }, habits: [], used: ['shoe'], offer: ['skip', 'racks', 'longbeams'], rerolls: 1, waves: 5, clean: 0 };

// Three free squares of the first single yard, and a square of its rails.
const free = fieldOf(YARD_ORDER[0]);
const SQUARES = free.plots().slice(0, 3).map((c) => [c.col, c.row]);
const RAIL = [0, 1, 2, 3, 4, 5, 6].flatMap((col) => [2, 3, 4, 5].map((row) => [col, row])).find(([col, row]) => !free.canPlant(col, row));

let failed = 0;
const ok = (good, what) => { if (!good) failed += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); };
const text = (tab, sel) => tab.locator(sel).textContent();

const browser = openYards(await chromium.launch());
async function open(w, h) {
  const tab = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  tab.on('pageerror', (e) => { console.log('  page error:', e.message); failed += 1; });
  await tab.clock.install();
  await tab.goto(site);
  await tab.evaluate(() => localStorage.setItem('switchyard.toured', '1'));
  return tab;
}
/** Put a shift at the Depot, open it and pick the first ticket, so Take is live. */
async function atDepot(tab) {
  await tab.evaluate((s) => localStorage.setItem('switchyard.shift', JSON.stringify(s)), SHIFT);
  await tab.reload();
  await tab.click('#depot-go');
  await tab.click('.ticket >> nth=0');
}
const aria = (tab) => tab.evaluate(() => ({
  paused: document.querySelector('#paused').textContent,
  sound: document.querySelector('#sound').getAttribute('aria-pressed'),
  speed: document.querySelector('#speed').getAttribute('aria-checked'),
}));

/** Put away by the game. It may still be fading, and a tap must go through it then. */
const shut = (tab, sel) => tab.locator(sel).evaluate((n) => n.hidden);

// 1. A second tap left over from a double tap on Take (phone).
{
  const at = '390x844 double tap: ';
  const tab = await open(390, 844);
  await atDepot(tab);
  const take = await tab.locator('#between-take').boundingBox();
  const pause = await tab.locator('#pause').boundingBox();
  const x = (Math.max(take.x, pause.x) + Math.min(take.x + take.width, pause.x + pause.width)) / 2;
  const y = (Math.max(take.y, pause.y) + Math.min(take.y + take.height, pause.y + pause.height)) / 2;
  const before = await aria(tab);
  await tab.mouse.dblclick(x, y, { delay: 30 });
  await tab.waitForTimeout(80);
  ok(await shut(tab, '#between'), `${at}the page closes under the second tap`);
  const after = await aria(tab);
  // The page holds the clock behind it, and lets go as it closes: a tap on Pause would hold it still.
  ok(before.paused === 'Paused' && after.paused === '' && before.sound === after.sound && before.speed === after.speed, `${at}Sound, Pause and 2x are untouched (${JSON.stringify(before)} -> ${JSON.stringify(after)})`);
  await tab.close();
}

// A single yard picked with a double tap, where Ledger or Depot lies under it.
for (const button of ['#ledger-btn', '#yards-btn']) {
  const at = `390x844 double tap over ${button}: `;
  const tab = await open(390, 844);
  await tab.reload();
  const spot = await tab.evaluate((sel) => {
    const b = document.querySelector(sel).getBoundingClientRect();
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    const depot = document.querySelector('#depot');
    for (const plan of document.querySelectorAll('.plan')) {
      const p = plan.getBoundingClientRect();
      depot.scrollTop += p.y + p.height / 2 - y;
      if (document.elementFromPoint(x, y)?.closest('.plan')) return { x, y };
      depot.scrollTop = 0;
    }
    return null;
  }, button);
  ok(spot !== null, `${at}a yard can lie over it`);
  if (spot) {
    await tab.mouse.dblclick(spot.x, spot.y, { delay: 30 });
    await tab.waitForTimeout(80);
    ok(await shut(tab, '#depot') && await shut(tab, '#ledger'), `${at}the yard opens and nothing opens over it`);
    await tab.clock.runFor(700);
    await tab.mouse.click(spot.x, spot.y);
    ok(await tab.isVisible('#depot') || await tab.isVisible('#ledger'), `${at}a tap there a moment later opens it`);
  }
  await tab.close();
}

// A press that is meant, right after a page closes, is not lost.
for (const [sel, name] of [['#sound', 'sound'], ['#pause', 'paused'], ['#speed', 'speed']]) {
  const tab = await open(390, 844);
  await atDepot(tab);
  const { x, y, width, height } = await tab.locator('#between-take').boundingBox();
  await tab.mouse.click(x + width - 10, y + height / 2);
  const before = await aria(tab);
  await tab.click(sel);
  const soon = await tab.locator('#send').getAttribute('aria-disabled') === 'true' || sel === '#pause';
  await tab.waitForTimeout(80);
  const after = await aria(tab);
  ok(soon && before[name] !== after[name], `390x844 ${sel} pressed at once after Take still works (${before[name]} -> ${after[name]})`);
  await tab.close();
}

// 2. Send right after a page closes is shown as not ready (phone). It is only
// aria-disabled, never really disabled, so it can still take and keep focus.
{
  const at = '390x844 Send: ';
  const tab = await open(390, 844);
  await atDepot(tab);
  await tab.click('#between-take');
  const label = await tab.locator('#send').innerText();
  ok(/wave 1 in \d+ s\s+send now/i.test(label), `${at}still says what comes and that it can be sent (${label.replace(/\s+/g, ' ')})`);
  const deaf = await tab.locator('#send').getAttribute('aria-disabled');
  ok(deaf === 'true', `${at}is shown as not ready in the moment after the page closes`);
  const really = await tab.evaluate(() => document.querySelector('#send').disabled);
  ok(really === false, `${at}is not really disabled, so it can take focus`);
  await tab.clock.runFor(700);
  const ready = await tab.locator('#send').getAttribute('aria-disabled');
  ok(ready === 'false', `${at}is ready again a moment later`);
  await tab.close();
}

// 3. Take pressed by keyboard leaves focus on Send at once and once it settles,
// and Enter then sends the wave (a wave on the rails, not just a ready button).
{
  const at = '1280x800 keyboard Take: ';
  const tab = await open(1280, 800);
  await atDepot(tab);
  await tab.locator('#between-take').focus();
  await tab.keyboard.press('Enter');
  const atOnce = await tab.evaluate(() => document.activeElement?.id || '-');
  ok(atOnce === 'send', `${at}focus lands on Send at once (got ${atOnce})`);
  await tab.clock.runFor(700);
  const settled = await tab.evaluate(() => document.activeElement?.id || '-');
  ok(settled === 'send', `${at}focus stays on Send once it settles (got ${settled})`);
  const before = await tab.locator('#send-sub').textContent();
  await tab.keyboard.press('Enter');
  const after = await tab.locator('#send-sub').textContent();
  ok(before !== after && /left$/.test(after), `${at}Enter then sends the wave (${before} -> ${after})`);
  await tab.close();
}

// 4. The Depot closed over a finished single yard (phone).
{
  const at = '390x844 depot close: ';
  const tab = await open(390, 844);
  await tab.reload();
  await tab.click('.plan');
  await tab.clock.runFor(700); // let the board settle before reaching for a control
  await tab.click('#speed');
  const t0 = Date.now();
  for (let i = 0; i < 5000 && await shut(tab, '#over'); i += 1) {
    // Press Send in the page itself: a frozen clock makes Playwright's own
    // actionability wait for an enabled button that will never come.
    await tab.evaluate(() => { const b = document.querySelector('#send'); if (b && !b.disabled) b.click(); });
    await tab.clock.runFor(2000);
  }
  ok(await tab.isVisible('#over'), `${at}a single yard is finished (${Math.round((Date.now() - t0) / 1000)}s)`);
  await tab.click('#over-yards');
  ok(await tab.isVisible('#depot'), `${at}the Depot opens over it`);
  await tab.click('#depot-close');
  const focus = await tab.evaluate(() => {
    const a = document.activeElement;
    return { tag: a?.tagName || '', id: a?.id || '', visible: !!(a && a.getClientRects().length > 0) };
  });
  ok(focus.tag === 'BUTTON' && focus.visible, `${at}focus lands on a visible button (got ${focus.tag}#${focus.id || '-'})`);
  await tab.close();
}

// 5. Random taps, held against what was tapped and never against the game's own state.
// A page that closed takes no second tap for a moment. Send shows it, so wait for that, not a time.
const settled = (tab) => tab.waitForFunction(() => document.querySelector('#send').getAttribute('aria-disabled') !== 'true');
let seed = 134;
const rng = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
const pick = (from) => from[Math.floor(rng() * from.length)];
for (const [w, h, finger] of [[390, 844, true], [390, 844, false], [1280, 800, false]]) {
  const at = `${w}x${h} ${finger ? 'finger' : 'mouse'} random taps: `;
  const tab = finger ? await open(w, h) : await browser.newPage({ viewport: { width: w, height: h } });
  if (!finger) {
    tab.on('pageerror', (e) => { console.log('  page error:', e.message); failed += 1; });
    await tab.goto(site);
    await tab.evaluate(() => localStorage.setItem('switchyard.toured', '1'));
  }
  const press = (x, y) => (finger ? tab.touchscreen.tap(x, y) : tab.mouse.click(x, y));
  const middle = async (sel) => { const b = await tab.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const brassNow = async () => Number(await tab.locator('#hud-brass').getAttribute('data-is'));
  let taps = 0;
  let bought = 0;
  const wrong = [];
  // The first round is the way in that a reviewer found: square, card, rail, square.
  for (let round = 0; round < 12; round += 1) {
    await tab.reload();
    await tab.click('.plan');
    if (finger) await tab.clock.runFor(700); else await settled(tab);
    const s = await tab.locator('#stage').boundingBox();
    const wide = s.width > s.height;
    const unit = s.width / (wide ? 692 : 452);
    const spot = ([col, row]) => { const [p, q] = wide ? [row, col] : [col, row]; return [s.x + (46 + 60 * p) * unit, s.y + (46 + 60 * q) * unit]; };
    const say = await tab.evaluate(() => getComputedStyle(document.querySelector('.card__brief')).display === 'none');
    const taken = new Set();
    let square = null; let read = null; let hand = null;
    const down = () => { square = null; read = null; hand = null; };
    const did = [];
    const plan = round === 0 ? [['square', 0], ['card', 'shoe'], ['rail'], ['square', 1]] : Array.from({ length: 10 }, () => [pick(['square', 'square', 'square', 'card', 'card', 'card', 'rail', 'escape', 'ledger'])]);
    for (const [what, which] of plan) {
      const before = await brassNow();
      let may = false;
      if (what === 'square') {
        const n = which ?? Math.floor(rng() * 3);
        did.push(`square ${n}`);
        if (taken.has(n)) down();
        else if (hand || (read && square === n)) may = true;
        else square = n;
        await press(...spot(SQUARES[n]));
        if (await brassNow() < before) { taken.add(n); down(); }
      } else if (what === 'card') {
        const key = which ?? pick(['shoe', 'crane', 'brake', 'caps']);
        // An open panel lies over the cards.
        if (await tab.locator('.palette.is-away').count()) continue;
        did.push(`card ${key}`);
        const on = square;
        if (square !== null && (say || read)) { may = read === key; read = key; }
        else if (square !== null) { may = true; square = null; hand = key; }
        else hand = hand === key ? null : key;
        await press(...await middle(`.card[data-key=${key}]`));
        if (await brassNow() < before) { taken.add(on); down(); }
      } else if (what === 'rail') {
        did.push('rail');
        await press(...spot(RAIL));
        square = null; read = null;
      } else if (what === 'escape') {
        did.push('Escape');
        await tab.keyboard.press('Escape');
        down();
      } else {
        did.push('Ledger');
        await tab.click('#ledger-btn');
        await tab.click('#ledger-close');
        if (finger) await tab.clock.runFor(700); else await settled(tab);
        // It holds the yard, and what was in hand or being read is still so after it.
      }
      taps += 1;
      const spent = await brassNow() < before;
      if (spent) bought += 1;
      if (spent && !may) wrong.push(did.join(', '));
    }
  }
  ok(wrong.length === 0, `${at}${taps} taps, ${bought} machines bought, none unasked${wrong.length ? `: ${wrong[0]}` : ''}`);
  ok(bought >= 4, `${at}and a machine asked for is bought`);
  await tab.close();
}

// 6. A tap on a card right after a panel closes counts (phones, with movement on).
for (const [w, h] of [[390, 844], [360, 640]]) {
  const at = `${w}x${h} card after panel: `;
  const tab = await open(w, h);
  await tab.reload();
  await tab.click('.plan');
  await tab.clock.runFor(700);
  const s = await tab.locator('#stage').boundingBox();
  const wide = s.width > s.height;
  const unit = s.width / (wide ? 692 : 452);
  const [col, row] = SQUARES[0];
  const [p, q] = wide ? [row, col] : [col, row];
  const spot = [s.x + (46 + 60 * p) * unit, s.y + (46 + 60 * q) * unit];
  await tab.locator('#palette .card').first().click();
  await tab.mouse.click(...spot);
  await tab.keyboard.press('Escape');
  await tab.clock.runFor(700);
  await tab.mouse.click(...spot);
  await tab.clock.runFor(700);
  await tab.waitForTimeout(400); // the page's own fades keep real time
  const got = await tab.evaluate(() => {
    const cards = document.querySelector('#palette');
    const b = cards.querySelector('.card').getBoundingClientRect();
    const under = () => document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('#palette') != null;
    const before = { open: !document.querySelector('#inspect').hidden, under: under() };
    return new Promise((done) => {
      new MutationObserver((_, seen) => {
        if (cards.matches('.is-away')) return;
        seen.disconnect();
        done({ ...before, after: under() });
      }).observe(cards, { attributes: true });
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      setTimeout(() => done({ ...before, after: null }), 1000);
    });
  });
  ok(got.open && !got.under && got.after === true, `${at}the card is there at once (${JSON.stringify(got)})`);
  await tab.close();
}

await browser.close();
console.log(failed ? `FAILED ${failed}` : 'all ok');
process.exit(failed ? 1 : 0);
