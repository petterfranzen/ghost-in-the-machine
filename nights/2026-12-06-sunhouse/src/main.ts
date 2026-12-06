// The controller: holds the run and the current fight, turns gestures into
// calls on the pure modules, and re-renders. The rules live in combat.ts and
// run.ts; the words live in glossary.ts.
import { CARDS } from './cards.ts';
import { canPlay, currentIntent, endTurn, makeCombat, playCard, swapCard } from './combat.ts';
import type { CombatState, HitReport } from './combat.ts';
import { BED_INFO, cardTipById, intentTip, KEYWORDS, statTip } from './glossary.ts';
import type { StatName, Tip } from './glossary.ts';
import { getStorage, INTRO_STEPS, introSeen, markIntroSeen } from './intro.ts';
import type { BedType } from './map.ts';
import { driftStep } from './motion.ts';
import { hashSeed } from './rng.ts';
import {
  buyCard, checkBloom, enemyFor, enterNode, newRun, removeCard, restHeal, takeReward, upgradeCard, winFight,
} from './run.ts';
import type { Run } from './run.ts';
import { esc, renderShell } from './render.ts';
import type { FloatText, Picker, Screen, View } from './render.ts';

const root = document.getElementById('app') as HTMLElement;
const tipBox = document.getElementById('tip') as HTMLElement;

let run: Run = newRun(1);
let combat: CombatState | null = null;
let screen: Screen = 'start';
let sheet: View['sheet'] = null;
let toast: string | null = null;
let pulse: string[] = [];
let enemyPulse = false;
let float: FloatText | null = null;
let shake = -1;
let pile: 'draw' | 'discard' | null = null;
let picker: Picker = null;
let selected: string | null = null;
let coach: number | null = null;
let lastSeeds = 0;
let fxSeq = 0;
let drift = 0;

// The walkthrough is remembered when storage allows; otherwise only for this
// visit, and the game works the same.
const storage = getStorage(() => window.localStorage);
let introDone = introSeen(storage);

const seedFromUrl = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed');
  return raw ? hashSeed(raw) : null;
};

const view = (): View => ({
  screen, run, combat, sheet, toast, pulse, shake, enemyPulse, float, coach, picker, selected, pile, lastSeeds,
  finePointer: finePointer.matches,
});

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

// ---- rendering, keeping focus and the map's scroll where they were

let lastDialog = '';

function focusSelector(el: Element | null): string | null {
  if (!el || !root.contains(el)) return null;
  for (const attr of ['data-i', 'data-node', 'data-deck', 'data-id', 'data-tip', 'data-pile']) {
    const v = el.getAttribute(attr);
    if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
  }
  for (const attr of ['data-end', 'data-go', 'data-heal', 'data-tend', 'data-leave', 'data-remove', 'data-help', 'data-deck-list']) {
    if (el.hasAttribute(attr)) return `[${attr}]`;
  }
  return null;
}

function render(): void {
  const wasHand = document.activeElement?.closest('[data-hand]') != null;
  const focusSel = focusSelector(document.activeElement);
  const scroller = root.querySelector('[data-map-scroll]') as HTMLElement | null;
  const scrollTop = scroller ? scroller.scrollTop : -1;
  root.innerHTML = renderShell(view());
  placeButterfly();
  if (shake >= 0 || pulse.length || enemyPulse || float) scheduleFxClear();
  hideTip();
  if (coach !== null && screen === 'combat' && !sheet) {
    root.querySelector(`[data-coach="${INTRO_STEPS[coach].target}"]`)?.classList.add('coach-target');
  }
  const newScroller = root.querySelector('[data-map-scroll]') as HTMLElement | null;
  if (newScroller) {
    if (scrollTop >= 0) newScroller.scrollTop = scrollTop;
    else centreMap(newScroller);
  }
  // A dialog that just appeared takes focus; otherwise focus returns to the
  // control it was on, so a keyboard player never falls back to the page top.
  const dialogs = root.querySelectorAll('[role="dialog"]');
  const dialog = dialogs[dialogs.length - 1] as HTMLElement | undefined;
  const dialogKey = dialog ? `${screen}|${dialog.querySelector('h1,h2')?.textContent ?? ''}` : '';
  if (dialog && dialogKey !== lastDialog) {
    const first = dialog.querySelector<HTMLElement>('.primary:not([disabled])') ?? dialog.querySelector<HTMLElement>('button:not([disabled])');
    first?.focus({ preventScroll: true });
  } else if (focusSel) {
    const target = root.querySelector(focusSel) as HTMLButtonElement | null;
    const fallback = wasHand ? (root.querySelector('[data-hand] .card') ?? root.querySelector('[data-end]')) : null;
    const next = target && !target.disabled ? target : (fallback as HTMLElement | null);
    next?.focus({ preventScroll: true });
  }
  lastDialog = dialogKey;
}

function centreMap(scroller: HTMLElement): void {
  const target = (scroller.querySelector('.bed.is-open') ?? scroller.querySelector('.bed.is-here')) as HTMLElement | null;
  if (target) scroller.scrollTop = Math.max(0, target.offsetTop - scroller.clientHeight * 0.4);
}

// ---- the butterfly

function placeButterfly(): void {
  const node = root.querySelector('.butterfly') as HTMLElement | null;
  if (node) node.style.left = `${(drift * 116 - 8).toFixed(2)}%`;
}

// Reduced motion is read live. The wings stop by CSS, but the drift is JS, so
// it must be stopped here too.
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
motionQuery.addEventListener('change', (e) => { reduced = e.matches; });
window.setInterval(() => { drift = driftStep(drift, reduced); placeButterfly(); }, 140);

// One clear timer, and only the newest one wins.
function scheduleFxClear(): void {
  fxSeq += 1;
  const mine = fxSeq;
  window.setTimeout(() => {
    if (mine !== fxSeq) return;
    pulse = [];
    enemyPulse = false;
    float = null;
    shake = -1;
    render();
  }, 900);
}

let toastTimer = 0;
function setToast(message: string | null): void {
  toast = message;
  window.clearTimeout(toastTimer);
  if (message) toastTimer = window.setTimeout(() => { toast = null; render(); }, 2200);
}

// ---- explanations: hover or focus shows a tooltip, hold or tap a sheet

function tipFor(key: string): (Tip & { card?: string }) | null {
  const [kind, value] = key.split(':');
  if (kind === 'card') return { ...cardTipById(value), card: value };
  if (kind === 'stat') return statTip(value as StatName);
  if (kind === 'bed') return BED_INFO[value as BedType];
  if (kind === 'kw') return { title: value, body: KEYWORDS[value] };
  if (kind === 'intent' && combat) return intentTip(currentIntent(combat), combat.enemy.strength);
  return null;
}

function showTip(el: HTMLElement): void {
  const tip = tipFor(el.dataset.tip as string);
  if (!tip) return;
  const kws = (tip.keywords ?? []).map(([k, v]) => `<li><strong>${esc(k)}</strong>: ${esc(v)}</li>`).join('');
  tipBox.innerHTML = `<strong>${esc(tip.title)}</strong><span>${esc(tip.body)}</span>${kws ? `<ul>${kws}</ul>` : ''}`;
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

root.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = tipTarget(e);
  if (el) showTip(el);
});
root.addEventListener('pointerout', (e) => {
  const el = tipTarget(e);
  if (el && !el.contains(e.relatedTarget as Node | null)) hideTip();
});
root.addEventListener('focusin', (e) => {
  const el = tipTarget(e);
  if (el && el.matches(':focus-visible')) showTip(el); else hideTip();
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
// The click that ends a long press must not also play, buy or close anything.
root.addEventListener('click', (e) => {
  if (!longPressed) return;
  longPressed = false;
  e.preventDefault();
  e.stopPropagation();
}, true);

function openSheet(key: string): void {
  const tip = tipFor(key);
  if (!tip) return;
  sheet = tip;
  render();
}

// ---- the run

function begin(): void {
  const seed = seedFromUrl() ?? (Date.now() & 0xffffffff);
  run = newRun(seed >>> 0);
  combat = null;
  selected = null;
  picker = null;
  sheet = null;
  screen = 'map';
  render();
}

function selectNode(id: string): void {
  selected = id;
  render();
}

function goTo(id: string): void {
  const node = enterNode(run, id);
  if (!node) return;
  selected = null;
  if (node.type === 'rest') screen = 'rest';
  else if (node.type === 'shop') screen = 'shop';
  else {
    combat = makeCombat(enemyFor(node), run.deck, run.vitality, run.rng, 3, run.vitalityMax);
    screen = 'combat';
    if (!introDone) coach = 0;
  }
  render();
}

function backToMap(message?: string): void {
  screen = 'map';
  picker = null;
  combat = null;
  if (message) setToast(message);
  render();
}

// ---- the fight

const effectPulse: Record<string, string[]> = {
  sun: ['stat--sun'], growth: ['stat--growth'], guard: ['stat--shield'],
};

const hitText = (h: HitReport): string => {
  if (h.dealt > 0 && h.absorbed > 0) return `−${h.dealt} (−${h.absorbed} blocked)`;
  if (h.dealt > 0) return `−${h.dealt}`;
  return `${h.absorbed} blocked`;
};

function playAt(index: number): void {
  if (!combat || screen !== 'combat' || coach !== null) return;
  const card = CARDS[combat.hand[index]];
  if (!card) return;
  if (!canPlay(combat, index)) {
    shake = index;
    setToast(`Not enough Sun for ${card.name} (costs ${card.cost})`);
    render();
    return;
  }
  const before = combat.vitality;
  playCard(combat, index);
  enemyPulse = false;
  float = null;
  pulse = [...(effectPulse[card.kind] ?? [])];
  if (card.damage !== undefined && combat.lastPlayerHit) {
    enemyPulse = true;
    float = { text: hitText(combat.lastPlayerHit), where: 'enemy' };
  }
  if (combat.vitality < before) {
    pulse.push('stat--vitality');
    if (!float) float = { text: `−${before - combat.vitality}`, where: 'self' };
    if (combat.pricked > 0) setToast(`The thorns prick you for ${before - combat.vitality}`);
  }
  if (card.compost) setToast(`${card.name} composted: gone for this fight`);
  if (checkBloom(combat)) setToast('A sunflower opens: +1 Sun each turn for the rest of this fight.');
  render();
  if (combat.phase === 'won') finishFight();
  else if (combat.phase === 'lost') { screen = 'lost'; render(); }
}

function finishFight(): void {
  if (!combat) return;
  lastSeeds = winFight(run, combat.vitality);
  setToast(null); // a fight's last toast must not sit over the reward
  if (run.rewards.length === 0) { screen = 'won'; render(); return; }
  screen = 'reward';
  render();
}

function swapAt(index: number): void {
  if (!combat || screen !== 'combat' || coach !== null) return;
  if (combat.swaps <= 0) { setToast('You have swapped a card this turn already'); render(); return; }
  const id = swapCard(combat, index);
  if (!id) return;
  const drawn = combat.hand[combat.hand.length - 1];
  setToast(`${CARDS[id].name} swapped${drawn && drawn !== id ? ` for ${CARDS[drawn].name}` : ''}`);
  render();
}

function doEndTurn(): void {
  if (!combat || screen !== 'combat' || coach !== null) return;
  const before = combat.vitality;
  const growth = combat.growth;
  endTurn(combat);
  if (growth > 0) setToast(`Growth halves as the turn ends: ${growth} \u2192 ${combat.growth}`);
  pulse = [];
  enemyPulse = false;
  float = null;
  const hit = combat.lastEnemyHit;
  if (combat.vitality < before) {
    pulse = ['stat--vitality'];
    float = { text: `−${before - combat.vitality}`, where: 'self' };
  } else if (hit && hit.absorbed > 0) {
    pulse = ['stat--shield'];
    float = { text: `${hit.absorbed} blocked`, where: 'self' };
  }
  render();
  if (combat.phase === 'lost') { screen = 'lost'; render(); }
}

// ---- the walkthrough

function finishCoach(): void {
  coach = null;
  introDone = true;
  markIntroSeen(storage);
  render();
}

function help(): void {
  if (screen === 'combat') { coach = 0; render(); return; }
  sheet = {
    title: 'How a run works',
    body: 'Each step down the greenhouse you choose one bed. Fights give seeds and a card; the walkthrough of Sun, Vitality, Shield, Growth and the plant’s next move plays in a fight (tap ? there).',
    keywords: (['fight', 'tough', 'rest', 'shop', 'final'] as BedType[]).map((t) => [BED_INFO[t].title, BED_INFO[t].body]),
  };
  render();
}

// ---- wiring: one delegated click handler for the whole page

function closeLayer(): void {
  if (sheet) sheet = null;
  else if (pile) pile = null;
  else if (picker) picker = null;
  else if (coach !== null) { finishCoach(); return; }
  else return;
  render();
}

function onClick(e: MouseEvent): void {
  const el = (e.target as Element).closest('button');
  if (!el || el.disabled) return;
  const has = (attr: string): boolean => el.hasAttribute(attr);
  if (has('data-close')) return closeLayer();
  if (has('data-start') || has('data-restart')) return begin();
  if (has('data-coach-next')) { if (coach !== null && coach < INTRO_STEPS.length - 1) { coach += 1; render(); } else finishCoach(); return; }
  if (has('data-coach-back')) { if (coach) { coach -= 1; render(); } return; }
  if (has('data-coach-skip')) return finishCoach();
  if (has('data-help')) return help();
  if (has('data-deck-list')) { picker = 'deck'; render(); return; }
  if (has('data-node')) return selectNode(el.dataset.node as string);
  if (has('data-go') && selected) return goTo(selected);
  if (has('data-end')) return doEndTurn();
  if (has('data-pile')) { pile = el.dataset.pile as 'draw' | 'discard'; render(); return; }
  if (has('data-heal')) { const n = restHeal(run); return backToMap(`You rest in the shade: +${n} Vitality`); }
  if (has('data-tend')) { picker = 'upgrade'; render(); return; }
  if (has('data-remove')) { picker = 'remove'; render(); return; }
  if (has('data-leave')) return backToMap();
  if (has('data-skip')) { takeReward(run, null); return backToMap('You passed: the deck stays lean'); }
  if (has('data-deck')) return pickDeckCard(Number(el.dataset.deck));
  if (el.closest('[data-buy]')) return buyAt(Number((el.closest('[data-buy]') as HTMLElement).dataset.buy));
  if (screen === 'reward' && has('data-id')) {
    const id = el.dataset.id as string;
    takeReward(run, id);
    return backToMap(`${CARDS[id].name} joins your deck`);
  }
  if (has('data-tip') && !el.closest('[data-hand]')) openSheet(el.dataset.tip as string);
}

function pickDeckCard(index: number): void {
  const id = run.deck[index];
  if (picker === 'upgrade' && upgradeCard(run, index)) return backToMap(`${CARDS[id].name} tended: now ${CARDS[run.deck[index]].name}`);
  if (picker === 'remove' && removeCard(run, index)) {
    picker = null;
    setToast(`${CARDS[id].name} taken out of your deck`);
    render();
  }
}

function buyAt(index: number): void {
  const item = run.shop?.stock[index];
  if (!item || !buyCard(run, index)) return;
  setToast(`${CARDS[item.id].name} bought`);
  render();
}

root.addEventListener('click', onClick);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLayer();
});

// The hand: tap to play, swipe down to swap, hold to read (handled above).
root.addEventListener('touchstart', (e) => {
  if ((e.target as Element).closest('[data-hand]') && e.cancelable) e.preventDefault();
}, { passive: false });

let dragStartY = 0;
let dragCard: HTMLElement | null = null;
root.addEventListener('pointerdown', (e) => {
  const card = (e.target as Element).closest('[data-hand] .card') as HTMLElement | null;
  dragCard = card;
  if (!card) return;
  dragStartY = e.clientY;
  card.setPointerCapture(e.pointerId);
});
root.addEventListener('pointerup', (e) => {
  const card = dragCard;
  dragCard = null;
  if (!card || longPressed || !card.isConnected) return;
  const index = Number(card.dataset.i);
  if (e.clientY - dragStartY > 40) swapAt(index);
  else if (Math.abs(e.clientY - dragStartY) < 30) playAt(index);
});
// S (or the down arrow) swaps the focused card, or with a mouse the card under it.
document.addEventListener('keydown', (e) => {
  const focused = (e.target as Element).closest?.('[data-hand] .card') as HTMLElement | null;
  if (focused && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); playAt(Number(focused.dataset.i)); return; }
  const card = focused ?? root.querySelector<HTMLElement>('[data-hand] .card:hover');
  if (card && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) { e.preventDefault(); swapAt(Number(card.dataset.i)); }
});

render();
