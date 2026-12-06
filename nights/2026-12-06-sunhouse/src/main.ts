// The controller: holds the run and the current fight, turns gestures into
// plays, and re-renders. Small on purpose — the rules live in combat.ts.
import { CARDS } from './cards.ts';
import { canPlay, endTurn, makeCombat, playCard, restCard } from './combat.ts';
import type { CombatState, HitReport } from './combat.ts';
import { driftStep } from './motion.ts';
import { hashSeed, mulberry32 } from './rng.ts';
import type { Rng } from './rng.ts';
import { advance, checkBloom, isLastBed, newRun } from './run.ts';
import type { Run } from './run.ts';
import { pileHtml, renderShell } from './render.ts';
import type { FloatText, Screen, View } from './render.ts';

const root = document.getElementById('app') as HTMLElement;

let run: Run;
let rng: Rng;
let combat: CombatState | null = null;
let screen: Screen = 'start';
let inspect: string | null = null;
let toast: string | null = null;
let pulse: string[] = [];
let enemyPulse = false;
let float: FloatText | null = null;
let shake = -1;
let pile: 'draw' | 'discard' | null = null;
let holdTimer = 0;
let fxSeq = 0;
let drift = 0;

const seedFromUrl = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed');
  return raw ? hashSeed(raw) : null;
};

const view = (): View => ({ screen, run, combat, inspect, toast, pulse, shake, enemyPulse, float });

function render(): void {
  root.innerHTML = pile && combat ? pileHtml(view(), pile) : renderShell(view());
  bind();
  placeButterfly();
  if (shake >= 0 || pulse.length || enemyPulse || float) scheduleFxClear();
}

// The butterfly lives in JS, so a re-render keeps it where it had drifted to
// instead of putting it back on the left edge.
function placeButterfly(): void {
  const node = root.querySelector('.butterfly') as HTMLElement | null;
  if (node) node.style.left = `${(drift * 116 - 8).toFixed(2)}%`;
}

// Reduced motion is read live. The wings stop by CSS, but the drift is JS, so
// it must be stopped here too or the butterfly keeps moving against the wish.
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
motionQuery.addEventListener('change', (e) => { reduced = e.matches; });

function driftTick(): void {
  drift = driftStep(drift, reduced);
  placeButterfly();
}
window.setInterval(driftTick, 140);

// One clear timer, and only the newest one wins, so a run of renders cannot
// pin a pulse or a toast on screen. It runs for the whole of the hit number's
// 0.9 s rise, so the number is never cut off part way up.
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

// Which of your own stats lights up when a card lands. A prune does not touch
// your vitality: it lights the plant instead, and says what it did.
const effectPulse: Record<string, string[]> = {
  sun: ['stat--sun'], growth: ['stat--growth'], guard: ['stat--block'],
};

const hitText = (h: HitReport): string => {
  if (h.dealt > 0 && h.absorbed > 0) return `\u2212${h.dealt} (\u2212${h.absorbed} blocked)`;
  if (h.dealt > 0) return `\u2212${h.dealt}`;
  return `${h.absorbed} blocked`;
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
  enemyPulse = false;
  float = null;
  if (card.kind === 'prune' && combat.lastPlayerHit) {
    enemyPulse = true;
    float = { text: hitText(combat.lastPlayerHit), where: 'enemy' };
  }
  if (checkBloom(run, combat.growth, combat)) setToast('The sunflower opens \u2014 one more Sun each turn, from now.');
  pulse = effectPulse[card.kind] ?? [];
  render();
  if (combat.phase === 'won') finishBed();
}

function finishBed(): void {
  if (isLastBed(run)) { screen = 'won'; render(); return; }
  screen = 'reward';
  render();
}

// Drag a card down: it rests and you draw the next one, so a card you cannot
// use still buys you a fresh draw.
function restAt(index: number): void {
  if (!combat || screen !== 'combat') return;
  const id = restCard(combat, index);
  if (!id) return;
  const drawn = combat.hand[combat.hand.length - 1];
  const tail = drawn && drawn !== id ? ` \u2014 drew ${CARDS[drawn].name}` : '';
  setToast(`${CARDS[id].name} rested${tail}`);
  render();
}

function doEndTurn(): void {
  if (!combat || screen !== 'combat') return;
  const before = combat.vitality;
  endTurn(combat);
  run.vitality = combat.vitality;
  pulse = [];
  enemyPulse = false;
  float = null;
  if (combat.vitality < before) {
    pulse = ['stat--vitality'];
    float = { text: `\u2212${before - combat.vitality}`, where: 'self' };
  }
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
      if (drag < -40) restAt(index);
      else playAt(index);
    });
    btn.addEventListener('pointercancel', () => window.clearTimeout(holdTimer));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playAt(index); }
    });
  });
}

render();
