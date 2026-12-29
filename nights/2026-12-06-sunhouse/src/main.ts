// The controller: holds the run, turns taps into calls on the pure rules in
// garden.ts, and re-renders. The words live in glossary.ts, the drawing in
// render.ts and art.ts.
import { cardAs, CARDS, PAGES, STRAINS } from './cards.ts';
import type { Good } from './cards.ts';
import { dayInfo } from './calendar.ts';
import {
  basketFull, BASKET_MAX, blockedReason, choose, clearHedge, cropOf, deliver, deliveryBloom, digging, endDay, fillOrder, frostRelief, give, giveable, harvest, harvestYield,
  hedgeAvailable, HEDGE_FLOOR, HEDGE_GROWTH, HEDGE_POLLEN, HEDGE_YIELD, isRipe, needsTarget, newRun, orderBloom, planAhead, playCard, playsLeft, playsPerDay, processMax, showBloom, stoke, STOVE_WARMTH, targetsFor, thisYear, today, walkCost, yearRule,
} from './garden.ts';
import type { Choice, Run } from './garden.ts';
import {
  barTip, cardTipById, cropTip, GOOD_TIP, goodsText, HEDGE_TIP, levelSheet, occasionTip, orderTip, pageTip, regularTip, SEASON_TIP, STOVE_TIP, tipIn, weatherTip,
} from './glossary.ts';
import type { BarName, Tip } from './glossary.ts';
import { getStorage, hiddenParts, INTRO_STEPS, loadSeen, newParts, saveSeen } from './intro.ts';
import { missing } from './orders.ts';
import type { RegularId } from './orders.ts';
import { hashSeed } from './rng.ts';
import { endsTonight, frostSays, galeTakes, lastChance, waysToday } from './forecast.ts';
import { levelToTry } from './levels.ts';
import { FxLayer } from './motion.ts';
import { esc, plateSize, renderShell } from './render.ts';
import type { Screen, View } from './render.ts';
import type { Season } from './calendar.ts';
import { HOUSES } from './houses.ts';
import type { HouseId } from './houses.ts';
import { addBest, isOpen, levelFor, loadBest, loadRun, RUN_KEY, savedText, saveRun, winsOf } from './save.ts';
import { OCCASIONS } from './year.ts';

const root = document.getElementById('app') as HTMLElement;
const tipBox = document.getElementById('tip') as HTMLElement;

let run: Run = newRun(1);
let screen: Screen = 'start';
let sheet: View['sheet'] = null;
let toast: string | null = null;
let coach: View['coach'] = null;
let selected: number | null = null;
let pick: number | null = null; // the option picked, not yet taken, in the choice `offered`
let offered: Choice | null = null;
let deckOpen = false;
let planOpen = false;
let rulesOpen = false;
let pulse: string[] = [];
// The level picked on the glasshouses page, and which order each regular's list
// is showing on a phone.
let passing = -1; // the day End the day was pressed on with every play unspent

// The walkthrough is remembered when storage allows; otherwise only for this
// visit, and the game works the same.
const storage = getStorage(() => window.localStorage);
let seen = loadSeen(storage);
let best = loadBest(storage); // the best level won in each glasshouse
let saved = loadRun(storage);
let slot = savedText(storage); // the saved run as this tab last saw it
let house: HouseId = saved?.house ?? 'walled';
let picked = levelFor(house, best); // the level the next run opens at

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
// The glasshouse plate is drawn to fit the window; a resize re-lays it.
const wideView = window.matchMedia('(min-width: 900px)');
// A narrow phone held upright: six or seven cards take two rows, so each keeps
// its name and a tap target of its own (render.ts: handRows).
const narrowView = window.matchMedia('(max-width: 599px) and (min-height: 480px)');
// The first page's plate. After a win the page has levels and rules to tell, so
// the plate gives them room (tools/start-check.mjs measures that all of it fits).
const startShare = (): number => {
  const won = winsOf(best).length > 0;
  if (window.innerHeight < 480) return 0.36;
  return wideView.matches ? (won ? 0.4 : 0.45) : won ? 0.25 : 0.35;
};
// What the words and buttons below the plate need at most, so that on a short
// screen the plate gives way and nothing lies behind the buttons.
const startWords = (): number => {
  if (wideView.matches) return 0;
  if (window.innerHeight < 480) return 350;
  return window.innerWidth < 360 ? 470 : 460;
};
const startPlate = (): [number, number] => [window.innerWidth, Math.round(Math.max(36, Math.min(420, window.innerHeight * startShare(), window.innerHeight - startWords())))];
const plate = (): [number, number] => (screen === 'start' ? startPlate() : plateSize(window.innerWidth, window.innerHeight));
let laidOut = '';
window.addEventListener('resize', () => { if (`${wideView.matches}|${plate()}` !== laidOut) render(); });

const seedFromUrl = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed');
  return raw ? hashSeed(raw) : null;
};

const view = (): View => ({ screen, run, sheet, toast, coach, selected, picked: pick !== null && run.pending[0] === offered ? pick : null, deckOpen, planOpen, rulesOpen, hidden: hiddenParts(run, seen), house, saved, pulse, best, level: picked, passing: passing === run.day, finePointer: finePointer.matches, wide: wideView.matches, narrow: narrowView.matches, plate: plate() });

// ---- rendering, keeping focus and scroll where they were

let lastDialog = '';
let returnTo: string | null = null; // where the focus was when a dialog opened

function focusSelector(el: Element | null): string | null {
  if (!el || !root.contains(el)) return null;
  for (const attr of ['data-card', 'data-planter', 'data-fill', 'data-deliver', 'data-pick', 'data-choose', 'data-house', 'data-level', 'data-tip']) {
    const v = el.getAttribute(attr);
    if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
  }
  for (const attr of ['data-end', 'data-stoke', 'data-hedge', 'data-help', 'data-deck-list', 'data-plan', 'data-give', 'data-level-rules']) if (el.hasAttribute(attr)) return `[${attr}]`;
  return null;
}

function render(): void {
  newcomerNotes();
  const focusSel = focusSelector(document.activeElement);
  const scroller = root.querySelector('[data-scroll]') as HTMLElement | null;
  const scrollTop = scroller ? scroller.scrollTop : 0;
  const sheets = root.querySelectorAll('[role="dialog"]');
  const sheetTop = sheets[sheets.length - 1]?.scrollTop ?? 0;
  const strips = [...root.querySelectorAll('.regular__orders')].map((el) => el.scrollLeft);
  laidOut = `${wideView.matches}|${narrowView.matches}|${plate()}`;
  fx.before();
  root.innerHTML = renderShell(view());
  hideTip();
  const newScroller = root.querySelector('[data-scroll]') as HTMLElement | null;
  if (newScroller) newScroller.scrollTop = backToTop ? 0 : scrollTop;
  root.querySelectorAll('.regular__orders').forEach((el, i) => { el.scrollLeft = strips[i] ?? 0; });
  backToTop = false;
  if (coach !== null && screen === 'play') {
    const target = root.querySelector(`[data-coach="${coach.step.target}"]`) as HTMLElement | null;
    if (target) {
      target.classList.add('coach-target');
      const at = target.dataset.coach;
      target.scrollIntoView({ block: at === 'garden' ? 'start' : at === 'village' ? 'end' : 'nearest' });
    }
  }
  // A dialog that just appeared takes focus; otherwise focus returns to the
  // control it was on, so a keyboard player never falls back to the page top.
  const dialogs = root.querySelectorAll('[role="dialog"]');
  const dialog = dialogs[dialogs.length - 1] as HTMLElement | undefined;
  const dialogKey = dialog ? `${screen}|${dialog.querySelector('h1')?.textContent ?? ''}` : '';
  if (dialog && dialogKey === lastDialog) dialog.scrollTop = sheetTop; // picking an option leaves the sheet where it was
  if (dialog && !lastDialog) returnTo = focusSel;
  if (!dialog && lastDialog) {
    // Back to where it was; after a day's end, to the new hand.
    const back = returnTo && returnTo !== '[data-end]' ? root.querySelector<HTMLElement>(returnTo) : null;
    (back ?? root.querySelector<HTMLElement>('[data-card="0"]') ?? root.querySelector<HTMLElement>('[data-end]'))?.focus({ preventScroll: true });
  } else if (dialog && dialogKey !== lastDialog) {
    (dialog.querySelector<HTMLElement>('.primary:not(:disabled)') ?? dialog.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  } else if (focusSel) {
    ((dialog ?? root).querySelector(focusSel) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  lastDialog = dialogKey;
  fx.after();
  if (pulse.length) {
    const mine = pulse;
    window.setTimeout(() => { if (pulse === mine) { pulse = []; root.querySelectorAll('.pulse').forEach((n) => n.classList.remove('pulse')); } }, 900);
  }
}

// What moves after a render: it compares the page with the one before it.
const fx = new FxLayer(root, () => (screen === 'start' ? null : run), () => selected);

let toastTimer = 0;
let backToTop = false;
function setToast(message: string | null): void {
  toast = message;
  window.clearTimeout(toastTimer);
  if (message) toastTimer = window.setTimeout(() => { toast = null; render(); }, 3200);
}

// ---- explanations: hover or focus shows a tooltip, hold or tap a sheet

// What the thing under the finger is, said as this run's level has it.
function tipFor(key: string): Tip | null {
  const tip = plainTip(key);
  return tip && tipIn(tip, run);
}
function plainTip(key: string): Tip | null {
  const [kind, value] = key.split(':');
  const n = Number(value);
  switch (kind) {
    case 'card': return cardTipById(value, run.strains, run.pages);
    case 'stove': return STOVE_TIP;
    case 'occasion': { const y = (today(run).season === 'gale' && planAhead(run)) || thisYear(run); return y ? occasionTip(y) : null; }
    case 'bar': {
      const tip = barTip(value as BarName);
      const says = value === 'frost' ? frostSays(run).how : '';
      return says ? { ...tip, body: says, keywords: [[tip.title, tip.body], ...(tip.keywords ?? [])] } : tip;
    }
    case 'season': return SEASON_TIP[value as Season];
    case 'weather': {
      const w = run.weather[n];
      const tip = weatherTip(w, dayInfo(n).season, n === run.day ? 'Today' : `Day ${n + 1}`);
      // What this run changes about it.
      const more = [
        w === 'sun' && yearRule(run, 'lowsun') && 'Low sun: 1 less.',
        w === 'sun' && run.pages.includes('bees') && 'Bee skeps: 1 more.',
        (w === 'frost' || w === 'drought') && run.pages.includes('coldframe') && 'Cold frames: every crop grows 1.',
        (w === 'frost' || w === 'drought') && yearRule(run, 'hard') && 'Hard weather: 2 more Frost.',
      ].filter(Boolean).join(' ');
      return more ? { ...tip, body: `${tip.body} ${more}` } : tip;
    }
    case 'regular': return regularTip(value as RegularId);
    case 'good': return GOOD_TIP(value as Good, processMax(run));
    case 'page': return pageTip(value);
    case 'hedge': return HEDGE_TIP;
    case 'order': {
      const o = Object.values(run.offers).flat().find((x) => x.id === n);
      return o ? orderTip({ ...o, bloom: orderBloom(run, o) }, false) : null;
    }
    case 'held': {
      const o = run.held.find((x) => x.id === n);
      return o ? orderTip({ ...o, bloom: deliveryBloom(run, o) }, true) : null;
    }
    case 'planter': {
      const p = run.planters[n];
      if (!p) return null;
      const where = p.hedge ? ' Hedge ground: grows faster and yields more.' : '';
      if (!p.crop) return { title: `Planter ${n + 1}`, body: `Empty. Play a seed card, then tap this planter to sow it.${where}` };
      const tip = cropTip(p.crop, run.strains);
      const flags = [p.mulch && 'Mulched.', p.cloche && 'Under a cloche.', p.fed && `Fed: +${p.fed} of each good.`, p.dug && 'A seed is dug in.', p.tired && yearRule(run, 'tired') && 'Tired soil: 1 less of each good.'].filter(Boolean).join(' ');
      return { ...tip, body: `${tip.body} ${flags}${where}`.trim() };
    }
  }
  return null;
}

function showTip(el: HTMLElement): void {
  // With a card picked, a hand card's tooltip would cover the planters it goes on.
  if (selected !== null && el.dataset.card !== undefined) return;
  // A dialog prints its whole text; a tooltip would only cover its choices.
  if (el.closest('.layer')) return;
  const tip = tipFor(el.dataset.tip as string);
  if (!tip) return;
  tipBox.innerHTML = `<strong>${esc(tip.title)}</strong><span>${esc(tip.body)}</span>`;
  tipBox.hidden = false;
  el.setAttribute('aria-describedby', 'tip');
  const box = el.getBoundingClientRect();
  const w = tipBox.offsetWidth;
  const h = tipBox.offsetHeight;
  const left = Math.min(window.innerWidth - w - 8, Math.max(8, box.left + box.width / 2 - w / 2));
  const above = box.top - h - 8;
  const top = above >= 8 ? above : Math.min(window.innerHeight - h - 8, box.bottom + 8);
  tipBox.style.left = `${left}px`;
  tipBox.style.top = `${top}px`;
}

function hideTip(): void {
  tipBox.hidden = true;
}

const tipTarget = (e: Event): HTMLElement | null => (e.target as Element | null)?.closest?.('[data-tip]') as HTMLElement | null;

// A render can put something new under a mouse that has not moved. That is not
// a hover, and a tooltip then would cover what just happened, so it waits for
// the mouse to move.
let mouseX = -1;
let mouseY = -1;
let waiting = false;
root.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = tipTarget(e);
  if (!el) return;
  waiting = e.clientX === mouseX && e.clientY === mouseY;
  if (!waiting) showTip(el);
});
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || (e.clientX === mouseX && e.clientY === mouseY)) return;
  mouseX = e.clientX;
  mouseY = e.clientY;
  const el = waiting ? tipTarget(e) : null;
  waiting = false;
  if (el) showTip(el);
});
root.addEventListener('pointerout', (e) => {
  const el = tipTarget(e);
  if (el && !el.contains(e.relatedTarget as Node | null)) hideTip();
});
// Focus shows the tooltip only for a keyboard player, not after a tap.
let keyboard = false;
document.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) keyboard = true; });
document.addEventListener('pointerdown', () => { keyboard = false; }, true);
root.addEventListener('focusin', (e) => {
  const el = tipTarget(e);
  if (el && keyboard) showTip(el); else hideTip();
});
root.addEventListener('focusout', hideTip);

// Hold anything with an explanation for half a second to open it as a sheet.
let pressTimer = 0;
let longPressed = false;
let pressX = 0;
let pressY = 0;
root.addEventListener('pointerdown', (e) => {
  longPressed = false;
  const el = tipTarget(e);
  if (!el || sheet) return;
  pressX = e.clientX;
  pressY = e.clientY;
  window.clearTimeout(pressTimer);
  pressTimer = window.setTimeout(() => {
    longPressed = true;
    openSheet(el.dataset.tip as string);
  }, 450);
});
root.addEventListener('pointermove', (e) => {
  if (Math.hypot(e.clientX - pressX, e.clientY - pressY) > 12) window.clearTimeout(pressTimer);
});
const endPress = (): void => window.clearTimeout(pressTimer);
root.addEventListener('pointerup', endPress);
root.addEventListener('pointercancel', endPress);
// The click that ends a long press must not also play, harvest or close anything.
root.addEventListener('click', (e) => {
  if (!longPressed) return;
  longPressed = false;
  e.preventDefault();
  e.stopPropagation();
}, true);
// iOS: a press on a hand card must not select, magnify or start a drag, so
// its touchstart is cancelled and the tap is replayed as a click on release.
let touchCard: HTMLElement | null = null;
let touchX = 0;
let touchY = 0;
root.addEventListener('touchstart', (e) => {
  const card = (e.target as Element).closest('[data-hand] .card') as HTMLElement | null;
  if (!card || !e.cancelable || e.touches.length !== 1) return;
  e.preventDefault();
  touchCard = card;
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: false });
root.addEventListener('touchend', (e) => {
  const card = touchCard;
  touchCard = null;
  const t = e.changedTouches[0];
  if (!card || longPressed || !t || Math.hypot(t.clientX - touchX, t.clientY - touchY) > 12) return;
  card.click();
});

function openSheet(key: string): void {
  const tip = tipFor(key);
  if (!tip) return;
  sheet = { ...tip, art: key };
  render();
}

// ---- the run

function begin(): void {
  const seed = seedFromUrl() ?? (Date.now() & 0xffffffff);
  enter(newRun(seed >>> 0, house, picked));
  keep();
}

function enter(next: Run): void {
  run = next;
  house = run.house;
  saved = null;
  screen = 'play';
  planOpen = false;
  selected = null;
  sheet = null;
  deckOpen = false;
  rulesOpen = false;
  coach = seen.includes('start') ? null : { step: INTRO_STEPS[0], at: 0 };
  setToast(null);
  render();
}

// The run is kept after every change, so closing the page loses nothing.
function keep(): void {
  saveRun(storage, run);
  slot = savedText(storage);
}

// One run, however many tabs: the tab you last played in is right. When another
// tab has written to the slot since this one did, take up what is there instead
// of saving over it. True when that happened, and the press that found it out
// is dropped.
function caughtUp(): boolean {
  const now = savedText(storage);
  if (now === slot || now === null) return false; // null: storage was cleared or refused, so this run is the only copy
  slot = now;
  best = loadBest(storage);
  saved = loadRun(storage);
  if (screen === 'play' && saved) { enter(saved); setToast('Carried on from your other tab.'); } else screen = 'start';
  sheet = null;
  render();
  return true;
}
window.addEventListener('storage', (e) => { if (e.key === RUN_KEY && (screen === 'play' || screen === 'start')) caughtUp(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && (screen === 'play' || screen === 'start')) caughtUp(); });

// Remember which bars moved, so they can pulse once.
function withPulse(action: () => void): void {
  const before = { bloom: run.bloom, frost: run.frost, blight: run.blight };
  action();
  pulse = (['bloom', 'frost', 'blight'] as const).filter((k) => run[k] !== before[k]);
  if (run.phase !== 'play') screen = run.phase;
  if (run.phase === 'won') best = addBest(storage, best, run.house, run.level);
  render();
  keep(); // after the page is drawn, so a fault in drawing it never costs the run
}

function tapCard(i: number): void {
  if (run.pending.length || coach !== null) return;
  const card = CARDS[run.hand[i]];
  if (!card) return;
  // Choosing the card to compost.
  if (selected !== null && CARDS[run.hand[selected]].target === 'hand' && i !== selected) {
    const gone = CARDS[run.hand[i]].name;
    const sel = selected;
    selected = null;
    withPulse(() => { if (playCard(run, sel, i)) setToast(`${gone} composted for good. Blight −1.`); });
    return;
  }
  if (selected === i) { selected = null; render(); return; }
  const reason = blockedReason(run, i);
  if (reason) { selected = null; setToast(reason); render(); return; }
  if (needsTarget(card, run, i)) { selected = i; render(); return; }
  selected = null;
  withPulse(() => {
    const notes = run.notes.length;
    if (playCard(run, i)) setToast(run.notes.length > notes ? run.notes[run.notes.length - 1] : `${card.name} played.`);
  });
}

function tapPlanter(i: number): void {
  if (run.pending.length || coach !== null) return;
  const p = run.planters[i];
  if (selected !== null) {
    const card = CARDS[run.hand[selected]];
    if (card.target === 'hand') { setToast('Pick a card in your hand to compost.'); render(); return; }
    if (!targetsFor(run, selected).includes(i)) {
      setToast(card.target === 'empty' ? digging(run, selected) ? (p.dug ? 'This crop has had its seed.' : 'Dig it in beside a growing crop.') : 'Seeds go in an empty planter.' : `${card.name} goes on a growing crop.`);
      render();
      return;
    }
    const sel = selected;
    const dig = digging(run, sel);
    selected = null;
    withPulse(() => {
      playCard(run, sel, i);
      const grown = dig ? cropOf(run, p.crop as string) : null;
      setToast(grown ? `${cardAs(card.id, run.strains).name} dug in: ${grown.name} ${isRipe(run, p) ? 'is ripe' : 'grows 1'}.` : card.crop ? `${cardAs(card.id, run.strains).name} sown.` : `${card.name}: ${cropOf(run, p.crop as string).name}.`);
    });
    return;
  }
  if (isRipe(run, p)) {
    const got = goodsText(harvestYield(run, p));
    const name = cropOf(run, p.crop as string).name;
    const show = showBloom(run, p);
    withPulse(() => { if (harvest(run, i)) setToast(got ? `Harvested ${got}${show ? `, Bloom +${show}` : ''}.` : `${name} harvested: Blight took it all.`); });
    return;
  }
  openSheet(`planter:${i}`);
}

// Its Deliver button lands where Fill was: a second tap there must not start the walk.
const SETTLE = 900; // ms
let filledAt = -SETTLE;
function tapFill(id: number): void {
  if (run.pending.length || coach !== null) return;
  const o = Object.values(run.offers).flat().find((x) => x.id === id);
  if (!o) return;
  if (today(run).season === 'gale') { setToast('The lanes are shut. You can fill it from the Thaw.'); render(); return; }
  if (basketFull(run)) { setToast(`The basket is full. Deliver first: it holds ${BASKET_MAX}.`); render(); return; }
  if (!fillOrder(run, id)) {
    const short = missing(run.larder, o.wants);
    setToast(Object.keys(short).length ? `Still need ${goodsText(short)}.` : 'Not now.');
    render();
    return;
  }
  filledAt = performance.now();
  setToast(`In the basket. Deliver it for ${orderBloom(run, o)} Bloom.`);
  render();
  keep();
}

function tapDeliver(id: number): void {
  if (run.pending.length || coach !== null) return;
  const o = run.held.find((x) => x.id === id);
  if (!o || performance.now() - filledAt < SETTLE) return;
  if (today(run).season === 'gale') { setToast('Nobody trades in a Gale. Deliver it in the Thaw.'); render(); return; }
  if (playsLeft(run) < walkCost(run)) { setToast('No plays left. The walk takes one.'); render(); return; }
  const bloom = deliveryBloom(run, o);
  const relief = frostRelief(bloom, run.frost);
  withPulse(() => {
    if (deliver(run, id)) setToast(`Delivered: Bloom +${bloom}, Frost −${relief}${relief < bloom ? ' to 0' : ''}, Blight +1.`);
  });
}

function tapGive(): void {
  if (run.pending.length || coach !== null) return;
  const y = thisYear(run);
  const goods = goodsText(giveable(run));
  if (!y || !goods) return;
  planOpen = false;
  withPulse(() => {
    if (!give(run)) return;
    setToast(y.state === 'done' ? `${OCCASIONS[y.id].name}: Bloom +${y.bloom}${y.prize ? `, and ${PAGES[y.prize].name}` : ''}.` : `Set aside ${goods}.`);
  });
}

function tapStove(): void {
  if (run.pending.length || coach !== null) return;
  const why = run.stokedDay === run.day ? 'The stove is lit already today.' : run.frost === 0 ? 'There is no Frost to melt.' : playsLeft(run) === 0 ? 'No plays left today. End the day.' : '';
  if (why) { setToast(why); render(); return; }
  const was = run.frost;
  withPulse(() => { if (stoke(run)) setToast(`The stove takes off ${Math.min(was, STOVE_WARMTH)} Frost.`); });
}

function askHedge(): void {
  if (run.pending.length || coach !== null) return;
  if (!hedgeAvailable(run)) { openSheet('hedge'); return; }
  const floor = HEDGE_FLOOR[run.stats.cleared];
  sheet = {
    ...HEDGE_TIP,
    title: 'Clear the hedge?',
    body: `You gain a planter where crops grow ${HEDGE_GROWTH} faster a day and yield ${HEDGE_YIELD} more of each good. Blight rises 1 now, and its floor rises ${floor} for the rest of the run.${run.stats.cleared === 0 ? ` The hedge’s wildlife leaves for good: harvests lose their +${HEDGE_POLLEN}.` : ''} Once a year.`,
    action: 'data-hedge-confirm', actionLabel: 'Clear it',
  };
  render();
}

// A stray press should not cost a day: with every play unspent and a card to
// play, the button asks on its own label first. A Gale's days are often let pass.
const untouched = (r: Run): boolean => playsLeft(r) === playsPerDay(r) && today(r).season !== 'gale' && r.hand.some((_, i) => !blockedReason(r, i));

// The last evening of a run is never a surprise, nor what a Gale takes: if
// something could still be done about it, say what, and ask.
function askEndDay(): void {
  if (run.pending.length || coach !== null) return;
  selected = null;
  const ends = endsTonight(run) && waysToday(run).length > 0;
  const takes = ends || endsTonight(run) ? null : galeTakes(run);
  if (ends) sheet = { title: 'Tonight ends the run', body: lastChance(run), action: 'data-end-confirm', actionLabel: 'End it anyway', back: 'Back to today' };
  else if (takes) sheet = { title: 'Before the Gale', body: takes, action: 'data-end-confirm', actionLabel: 'End the day', back: 'Back to today' };
  else if (passing !== run.day && untouched(run)) passing = run.day;
  else { doEndDay(); return; }
  render();
}

function doEndDay(): void {
  if (run.pending.length || coach !== null) return;
  selected = null;
  const day = run.day;
  withPulse(() => {
    endDay(run);
    if (run.phase !== 'play' || run.day === day) return;
    // One line here; the whole of what a Gale took is told beside the regulars.
    const info = dayInfo(run.day);
    const head = info.dayOfSeason === 0 && info.season !== 'gale' ? `Year ${info.year}: ${info.season === 'summer' ? 'High summer' : 'Thaw'} begins.` : '';
    setToast(head || run.notes[0] || null);
  });
}

// ---- the walkthrough: four steps at the start, then one note for each part of
// the page as it first matters (intro.ts)

function learn(...ids: string[]): void {
  const more = ids.filter((id) => !seen.includes(id));
  if (more.length) saveSeen(storage, seen = [...seen, ...more]);
}

function newcomerNotes(): void {
  if (screen !== 'play' || coach || run.phase !== 'play' || run.pending.length || sheet || selected !== null || !seen.includes('start')) return;
  const parts = newParts(run, seen);
  const note = seen.includes('quiet') ? undefined : parts.find((p) => p.step);
  learn(...parts.filter((p) => !p.step || !note).map((p) => p.id));
  if (note?.step) { coach = { step: note.step, at: null }; learn(note.id); }
}

function step(at: number): void {
  coach = { step: INTRO_STEPS[at], at };
  render();
}

function finishCoach(skipped = false): void {
  if (coach?.at != null) backToTop = true; // the first real view starts at the gauges
  if (skipped && !seen.includes('start')) learn('quiet');
  learn('start');
  coach = null;
  render();
}

// ---- wiring: one delegated click handler for the whole page

function closeLayer(): void {
  if (sheet) sheet = null;
  else if (rulesOpen) rulesOpen = false;
  else if (deckOpen) deckOpen = false;
  else if (planOpen) planOpen = false;
  else if (selected !== null) selected = null;
  else if (coach !== null) { finishCoach(true); return; }
  else return;
  render();
}

const DOUBLE = 450; // ms: the longest usual double click
let turned = -DOUBLE;
function onClick(e: MouseEvent): void {
  const el = (e.target as Element).closest('button');
  if (!el) {
    if ((e.target as Element).matches('[data-close-backdrop]')) closeLayer();
    return;
  }
  if (el.disabled) return;
  const has = (attr: string): boolean => el.hasAttribute(attr);
  const num = (attr: string): number => Number(el.getAttribute(attr));
  if (caughtUp()) return;
  if (!has('data-end')) passing = -1;
  // The second press of a double click must not end another day, nor take the
  // packet, the order or the button that has just appeared under it.
  if (['data-end', 'data-choose', 'data-skip-draft', 'data-fill', 'data-deliver'].some(has)) {
    const now = performance.now();
    const again = now - turned < DOUBLE;
    turned = now;
    if (again) return;
  }
  if (has('data-close')) { turned = performance.now(); return closeLayer(); }
  if (has('data-start')) return begin();
  if (has('data-restart')) { house = run.house; picked = run.phase === 'won' ? levelToTry(house, run.level) : run.level; return begin(); }
  if (has('data-carry-on')) { if (saved) enter(saved); return; }
  if (has('data-houses')) { screen = 'start'; saved = null; picked = levelFor(house, best); render(); return; }
  if (has('data-house')) { const id = el.getAttribute('data-house') as HouseId; if (HOUSES[id] && isOpen(id, best)) { house = id; picked = levelFor(id, best); render(); } return; }
  if (has('data-level')) { picked = Math.min(Math.max(1, num('data-level')), levelFor(house, best)); render(); return; }
  if (has('data-level-rules')) { sheet = levelSheet(house, picked); render(); return; }
  if (has('data-coach-next')) { if (coach?.at != null && coach.at < INTRO_STEPS.length - 1) step(coach.at + 1); else finishCoach(); return; }
  if (has('data-coach-back')) { if (coach?.at) step(coach.at - 1); return; }
  if (has('data-coach-skip')) return finishCoach(true);
  if (has('data-coach-start')) { rulesOpen = false; step(0); return; }
  if (coach !== null) return;
  if (has('data-hedge-confirm')) { sheet = null; withPulse(() => { if (clearHedge(run)) setToast('Hedge cut back: a new planter on rich ground.'); }); return; }
  if (has('data-end-confirm')) { sheet = null; return doEndDay(); }
  if (sheet) return;
  if (has('data-give')) return tapGive();
  if (has('data-stoke')) return tapStove();
  if (has('data-plan')) { planOpen = true; render(); return; }
  if (has('data-help')) { rulesOpen = true; selected = null; render(); return; }
  if (has('data-deck-list')) { deckOpen = true; render(); return; }
  if (has('data-pick')) { offered = run.pending[0] ?? null; pick = num('data-pick'); render(); return; }
  if (has('data-choose')) {
    const i = num('data-choose');
    const choice = run.pending[0];
    const said = choice?.kind === 'draft' ? `${cardAs(choice.options[i], run.strains).name} is in your hand.`
      : choice?.kind === 'strain' ? `All your ${cropOf(run, choice.crop).name.toLowerCase()} is now ${STRAINS[choice.crop][i].name}.` : null;
    withPulse(() => { if (choose(run, i) && said) setToast(said); });
    return;
  }
  if (has('data-skip-draft')) { withPulse(() => { choose(run, null); }); return; }
  if (has('data-card')) return tapCard(num('data-card'));
  if (has('data-planter')) return tapPlanter(num('data-planter'));
  if (has('data-fill')) return tapFill(num('data-fill'));
  if (has('data-deliver')) return tapDeliver(num('data-deliver'));
  if (has('data-hedge')) return askHedge();
  if (has('data-end')) return askEndDay();
  // Anything else with an explanation opens it on a tap.
  if (el.dataset.tip) openSheet(el.dataset.tip);
}

root.addEventListener('click', onClick);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLayer();
});

render();
