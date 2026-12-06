// The controller: holds the run and the current fight, turns gestures into
// plays, and re-renders. Small on purpose — the rules live in combat.ts.
import { CARDS } from './cards.ts';
import { canPlay, endTurn, makeCombat, playCard } from './combat.ts';
import type { CombatState } from './combat.ts';
import { hashSeed, mulberry32 } from './rng.ts';
import type { Rng } from './rng.ts';
import { advance, checkBloom, isLastBed, newRun } from './run.ts';
import type { Run } from './run.ts';
import { pileHtml, renderShell } from './render.ts';
import type { Screen, View } from './render.ts';

const root = document.getElementById('app') as HTMLElement;

let run: Run;
let rng: Rng;
let combat: CombatState | null = null;
let screen: Screen = 'start';
let inspect: string | null = null;
let toast: string | null = null;
let pulse: string[] = [];
let shake = -1;
let pile: 'draw' | 'discard' | null = null;
let holdTimer = 0;
let fxSeq = 0;

const seedFromUrl = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed');
  return raw ? hashSeed(raw) : null;
};

const view = (): View => ({ screen, run, combat, inspect, toast, pulse, shake });

function render(): void {
  root.innerHTML = pile && combat ? pileHtml(view(), pile) : renderShell(view());
  bind();
  if (shake >= 0 || pulse.length) scheduleFxClear();
}

// One clear timer, and only the newest one wins, so a run of renders cannot
// pin a pulse or a toast on screen.
function scheduleFxClear(): void {
  fxSeq += 1;
  const mine = fxSeq;
  window.setTimeout(() => {
    if (mine !== fxSeq) return;
    pulse = [];
    shake = -1;
    render();
  }, 420);
}

let toastTimer = 0;

function setToast(message: string | null): void {
  toast = message;
  window.clearTimeout(toastTimer);
  if (message) toastTimer = window.setTimeout(() => { toast = null; render(); }, 1900);
}

function begin(): void {
  const seed = seedFromUrl() ?? (Date.now() & 0xffffffff);
  rng = mulberry32(seed);
  run = newRun(seed, rng);
  startBed();
}

function startBed(): void {
  combat = makeCombat(run.beds[run.bed], run.deck, run.vitality, rng, run.baseSun);
  screen = 'combat';
  inspect = null;
  pile = null;
  render();
}

const effectPulse: Record<string, string[]> = {
  sun: ['stat--sun'], growth: ['stat--growth'], guard: ['stat--block'], prune: ['stat--vitality'],
};

function playAt(index: number): void {
  if (!combat || screen !== 'combat') return;
  const card = CARDS[combat.hand[index]];
  if (!card) return;
  if (!canPlay(combat, index)) {
    shake = index;
    setToast(`Not enough sun for ${card.name}`);
    render();
    return;
  }
  playCard(combat, index);
  run.vitality = combat.vitality;
  if (checkBloom(run, combat.growth)) setToast('The sunflower opens \u2014 one more Sun each turn.');
  pulse = effectPulse[card.kind] ?? [];
  render();
  if (combat.phase === 'won') finishBed();
}

function finishBed(): void {
  if (isLastBed(run)) { screen = 'won'; render(); return; }
  screen = 'reward';
  render();
}

function discardAt(index: number): void {
  if (!combat || screen !== 'combat') return;
  const [id] = combat.hand.splice(index, 1);
  combat.discard.push(id);
  setToast(`${CARDS[id].name} rested for the turn`);
  render();
}

function doEndTurn(): void {
  if (!combat || screen !== 'combat') return;
  const before = combat.vitality;
  endTurn(combat);
  run.vitality = combat.vitality;
  if (combat.vitality < before) pulse = ['stat--vitality'];
  render();
  if (combat.phase === 'lost') { screen = 'lost'; render(); }
}

function chooseReward(id: string): void {
  advance(run, id, rng);
  startBed();
}

function bind(): void {
  const click = (selector: string, fn: () => void): void => {
    const node = root.querySelector(selector);
    if (node) node.addEventListener('click', fn);
  };
  click('[data-start]', begin);
  click('[data-restart]', begin);
  click('[data-end]', doEndTurn);
  click('[data-close]', () => { inspect = null; pile = null; render(); });
  root.querySelectorAll('[data-pile]').forEach((b) => b.addEventListener('click', () => {
    pile = (b as HTMLElement).dataset.pile as 'draw' | 'discard';
    render();
  }));
  root.querySelectorAll<HTMLButtonElement>('.choices [data-id]').forEach((b) => b.addEventListener('click', () => {
    if (screen === 'reward') chooseReward(b.dataset.id as string);
    else { inspect = b.dataset.id as string; render(); }
  }));
  if (screen === 'combat') bindHand();
}

function bindHand(): void {
  const hand = root.querySelector('[data-hand]');
  if (hand) hand.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  root.querySelectorAll<HTMLButtonElement>('[data-hand] .card').forEach((btn) => {
    const index = Number(btn.dataset.i);
    let startY = 0;
    let drag = 0;
    let held = false;
    btn.addEventListener('pointerdown', (e) => {
      startY = e.clientY;
      drag = 0;
      held = false;
      btn.setPointerCapture(e.pointerId);
      holdTimer = window.setTimeout(() => {
        held = true;
        inspect = CARDS[combat?.hand[index] ?? 'prune'].id;
        render();
      }, 450);
    });
    btn.addEventListener('pointermove', (e) => { drag = startY - e.clientY; });
    btn.addEventListener('pointerup', () => {
      window.clearTimeout(holdTimer);
      if (held) return;
      if (drag < -40) discardAt(index);
      else playAt(index);
    });
    btn.addEventListener('pointercancel', () => window.clearTimeout(holdTimer));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playAt(index); }
    });
  });
}

render();
