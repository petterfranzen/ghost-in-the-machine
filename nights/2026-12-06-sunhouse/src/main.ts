// The controller: holds the run, turns taps into calls on the pure rules in
// garden.ts, and re-renders. The words live in glossary.ts, the drawing in
// render.ts and art.ts.
import { CARDS, CROPS } from './cards.ts';
import type { Good } from './cards.ts';
import { dayInfo } from './calendar.ts';
import {
  blockedReason, choose, clearHedge, deliver, deliveryBloom, endDay, fillOrder, frostRelief, harvest, harvestYield,
  hedgeAvailable, HEDGE_FLOOR, HEDGE_POLLEN, isRipe, needsTarget, newRun, playCard, targetsFor, today,
} from './garden.ts';
import type { Run } from './garden.ts';
import {
  barTip, cardTipById, cropTip, GOOD_TIP, goodsText, HEDGE_TIP, orderTip, pageTip, regularTip, SEASON_TIP, weatherTip,
} from './glossary.ts';
import type { BarName, Tip } from './glossary.ts';
import { getStorage, INTRO_STEPS, introSeen, markIntroSeen } from './intro.ts';
import { missing } from './orders.ts';
import type { RegularId } from './orders.ts';
import { hashSeed } from './rng.ts';
import { FxLayer } from './motion.ts';
import { esc, plateSize, renderShell } from './render.ts';
import type { Screen, View } from './render.ts';
import type { Season } from './calendar.ts';

const root = document.getElementById('app') as HTMLElement;
const tipBox = document.getElementById('tip') as HTMLElement;

let run: Run = newRun(1);
let screen: Screen = 'start';
let sheet: View['sheet'] = null;
let toast: string | null = null;
let coach: number | null = null;
let selected: number | null = null;
let deckOpen = false;
let pulse: string[] = [];

// The walkthrough is remembered when storage allows; otherwise only for this
// visit, and the game works the same.
const storage = getStorage(() => window.localStorage);
let introDone = introSeen(storage);

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
// The glasshouse plate is drawn to fit the window; a resize re-lays it.
const wideView = window.matchMedia('(min-width: 900px)');
const startPlate = (): [number, number] => [window.innerWidth, Math.round(window.innerHeight * 0.55)];
const plate = (): [number, number] => (screen === 'start' ? startPlate() : plateSize(window.innerWidth, window.innerHeight));
let laidOut = '';
window.addEventListener('resize', () => { if (`${wideView.matches}|${plate()}` !== laidOut) render(); });

const seedFromUrl = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed');
  return raw ? hashSeed(raw) : null;
};

const view = (): View => ({ screen, run, sheet, toast, coach, selected, deckOpen, pulse, finePointer: finePointer.matches, wide: wideView.matches, plate: plate() });

// ---- rendering, keeping focus and scroll where they were

let lastDialog = '';

function focusSelector(el: Element | null): string | null {
  if (!el || !root.contains(el)) return null;
  for (const attr of ['data-card', 'data-planter', 'data-fill', 'data-deliver', 'data-choose', 'data-tip']) {
    const v = el.getAttribute(attr);
    if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
  }
  for (const attr of ['data-end', 'data-hedge', 'data-help', 'data-deck-list']) if (el.hasAttribute(attr)) return `[${attr}]`;
  return null;
}

function render(): void {
  const focusSel = focusSelector(document.activeElement);
  const scroller = root.querySelector('[data-scroll]') as HTMLElement | null;
  const scrollTop = scroller ? scroller.scrollTop : 0;
  laidOut = `${wideView.matches}|${plate()}`;
  fx.before();
  root.innerHTML = renderShell(view());
  hideTip();
  const newScroller = root.querySelector('[data-scroll]') as HTMLElement | null;
  if (newScroller) newScroller.scrollTop = backToTop ? 0 : scrollTop;
  backToTop = false;
  if (coach !== null && screen === 'play') {
    const target = root.querySelector(`[data-coach="${INTRO_STEPS[coach].target}"]`) as HTMLElement | null;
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
  if (dialog && dialogKey !== lastDialog) {
    (dialog.querySelector<HTMLElement>('.primary') ?? dialog.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  } else if (focusSel && !dialog) {
    (root.querySelector(focusSel) as HTMLElement | null)?.focus({ preventScroll: true });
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

function tipFor(key: string): Tip | null {
  const [kind, value] = key.split(':');
  const n = Number(value);
  switch (kind) {
    case 'card': return cardTipById(value);
    case 'bar': return barTip(value as BarName);
    case 'season': return SEASON_TIP[value as Season];
    case 'weather': return weatherTip(run.weather[n], dayInfo(n).season, n === run.day ? 'Today' : `Day ${n + 1}`);
    case 'regular': return regularTip(value as RegularId);
    case 'good': return GOOD_TIP(value as Good);
    case 'page': return pageTip(value);
    case 'hedge': return HEDGE_TIP;
    case 'order': {
      const o = Object.values(run.offers).flat().find((x) => x.id === n);
      return o ? orderTip(o, false) : null;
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
      const tip = cropTip(p.crop);
      const flags = [p.mulch && 'Mulched.', p.cloche && 'Under a cloche.', p.fed && `Fed: +${p.fed} of each good.`].filter(Boolean).join(' ');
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
  run = newRun(seed >>> 0);
  screen = 'play';
  selected = null;
  sheet = null;
  deckOpen = false;
  coach = introDone ? null : 0;
  setToast(null);
  render();
}

// Remember which bars moved, so they can pulse once.
function withPulse(action: () => void): void {
  const before = { bloom: run.bloom, frost: run.frost, blight: run.blight };
  action();
  pulse = (['bloom', 'frost', 'blight'] as const).filter((k) => run[k] !== before[k]);
  if (run.phase !== 'play') screen = run.phase;
  render();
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
      setToast(card.target === 'empty' ? 'Seeds go in an empty planter.' : `${card.name} goes on a growing crop.`);
      render();
      return;
    }
    const sel = selected;
    selected = null;
    withPulse(() => {
      playCard(run, sel, i);
      setToast(card.crop ? `${card.name} sown.` : `${card.name}: ${CROPS[p.crop as string].name}.`);
    });
    return;
  }
  if (isRipe(p)) {
    const got = goodsText(harvestYield(run, p));
    const name = CROPS[p.crop as string].name;
    withPulse(() => { if (harvest(run, i)) setToast(got ? `Harvested ${got}.` : `${name} harvested: Blight took it all.`); });
    return;
  }
  openSheet(`planter:${i}`);
}

function tapFill(id: number): void {
  if (run.pending.length || coach !== null) return;
  const o = Object.values(run.offers).flat().find((x) => x.id === id);
  if (!o) return;
  if (!fillOrder(run, id)) {
    const short = missing(run.larder, o.wants);
    setToast(Object.keys(short).length ? `Still need ${goodsText(short)}.` : 'Not now.');
    render();
    return;
  }
  setToast(`Filled. Deliver it now or later for ${o.bloom} Bloom.`);
  render();
}

function tapDeliver(id: number): void {
  if (run.pending.length || coach !== null) return;
  const o = run.held.find((x) => x.id === id);
  if (!o) return;
  if (today(run).season === 'gale') { setToast('Nobody trades in a Gale. Deliver it in the Thaw.'); render(); return; }
  const bloom = deliveryBloom(run, o);
  const relief = frostRelief(bloom, run.frost);
  withPulse(() => {
    if (deliver(run, id)) setToast(`Delivered: Bloom +${bloom}, Frost −${relief}${relief < bloom ? ' to 0' : ''}, Blight +1.`);
  });
}

function askHedge(): void {
  if (run.pending.length || coach !== null) return;
  if (!hedgeAvailable(run)) { openSheet('hedge'); return; }
  const floor = HEDGE_FLOOR[run.stats.cleared];
  sheet = {
    ...HEDGE_TIP,
    title: 'Clear the hedge?',
    body: `You gain a planter on rich hedge ground. Blight rises 1 now, and its floor rises ${floor} for the rest of the run.${run.stats.cleared === 0 ? ` The hedge’s wildlife leaves for good: harvests lose their +${HEDGE_POLLEN}.` : ''} Once a year.`,
    action: 'data-hedge-confirm', actionLabel: 'Clear it',
  };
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

// ---- the walkthrough

function finishCoach(): void {
  coach = null;
  backToTop = true; // the first real view starts at the three bars
  introDone = true;
  markIntroSeen(storage);
  render();
}

// ---- wiring: one delegated click handler for the whole page

function closeLayer(): void {
  if (sheet) sheet = null;
  else if (deckOpen) deckOpen = false;
  else if (selected !== null) selected = null;
  else if (coach !== null) { finishCoach(); return; }
  else return;
  render();
}

function onClick(e: MouseEvent): void {
  const el = (e.target as Element).closest('button');
  if (!el) {
    if ((e.target as Element).matches('[data-close-backdrop]')) closeLayer();
    return;
  }
  if (el.disabled) return;
  const has = (attr: string): boolean => el.hasAttribute(attr);
  const num = (attr: string): number => Number(el.getAttribute(attr));
  if (has('data-close')) return closeLayer();
  if (has('data-start') || has('data-restart')) return begin();
  if (has('data-coach-next')) { if (coach !== null && coach < INTRO_STEPS.length - 1) { coach += 1; render(); } else finishCoach(); return; }
  if (has('data-coach-back')) { if (coach) { coach -= 1; render(); } return; }
  if (has('data-coach-skip')) return finishCoach();
  if (coach !== null) return;
  if (has('data-hedge-confirm')) { sheet = null; withPulse(() => { if (clearHedge(run)) setToast('Hedge cut back: a new planter on rich ground.'); }); return; }
  if (sheet) return;
  if (has('data-help')) { coach = 0; selected = null; deckOpen = false; render(); return; }
  if (has('data-deck-list')) { deckOpen = true; render(); return; }
  if (has('data-choose')) {
    const i = num('data-choose');
    const choice = run.pending[0];
    const name = choice?.kind === 'draft' ? CARDS[choice.options[i]]?.name : null;
    withPulse(() => { if (choose(run, i) && name) setToast(`${name} joins your tin, on top.`); });
    return;
  }
  if (has('data-skip-draft')) { choose(run, null); render(); return; }
  if (has('data-card')) return tapCard(num('data-card'));
  if (has('data-planter')) return tapPlanter(num('data-planter'));
  if (has('data-fill')) return tapFill(num('data-fill'));
  if (has('data-deliver')) return tapDeliver(num('data-deliver'));
  if (has('data-hedge')) return askHedge();
  if (has('data-end')) return doEndDay();
  // Anything else with an explanation opens it on a tap.
  if (el.dataset.tip) openSheet(el.dataset.tip);
}

root.addEventListener('click', onClick);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLayer();
});

render();
