// Everything is built as an HTML string and set once; main.ts then rewires the
// few listeners each screen needs. Keeps the DOM in one place, easy to read.
import { CARDS } from './cards.ts';
import type { CardDef } from './cards.ts';
import { currentIntent } from './combat.ts';
import type { CombatState } from './combat.ts';
import type { Intent } from './enemies.ts';
import { isLastBed } from './run.ts';
import type { Run } from './run.ts';

export type Screen = 'start' | 'combat' | 'reward' | 'won' | 'lost';

// A short-lived number that rises where it happened: what a blow did.
export interface FloatText {
  text: string;
  where: 'enemy' | 'self';
}

export interface View {
  screen: Screen;
  run: Run;
  combat: CombatState | null;
  inspect: string | null;
  toast: string | null;
  pulse: string[];
  shake: number;
  enemyPulse: boolean;
  float: FloatText | null;
}

const esc = (text: string): string => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

const kindLabel: Record<string, string> = { sun: 'sun', growth: 'grow', prune: 'prune', guard: 'guard', draw: 'dig', junk: '' };

export function cardHtml(card: CardDef, opts: { index?: number; id?: string; ready?: boolean; shake?: boolean } = {}): string {
  const data = opts.index !== undefined ? ` data-i="${opts.index}"` : ` data-id="${esc(card.id)}"`;
  const classes = ['card'];
  if (card.rare && card.kind !== 'junk') classes.push('card--rare');
  if (card.kind === 'junk') classes.push('card--junk');
  if (opts.ready === false) classes.push('card--dim');
  if (opts.shake) classes.push('shake');
  return `<button class="${classes.join(' ')}" type="button"${data} aria-label="${esc(card.name)}. ${esc(card.text)}">
    <span class="card__top"><span class="card__cost">${card.cost}</span><span class="card__kind">${kindLabel[card.kind]}</span></span>
    <span class="card__name">${esc(card.name)}</span>
    <span class="card__text">${esc(card.text)}</span>
  </button>`;
}

const PETALS = [0, 60, 120, 180, 240, 300];

function bloom(body: string, flower: string, centre: string): string {
  const petals = PETALS.map((a) => `<ellipse cx="50" cy="26" rx="10" ry="16" fill="${flower}" transform="rotate(${a} 50 50)"/>`).join('');
  return `${petals}<circle cx="50" cy="50" r="13" fill="${centre}"/><rect x="47" y="58" width="6" height="30" rx="3" fill="${body}"/>`;
}

const ART: Record<string, () => string> = {
  aphid: () => `<circle cx="52" cy="52" r="20" fill="#8bc46a"/><circle cx="40" cy="40" r="5" fill="#5a8f42"/><path d="M40 34 L30 24 M64 34 L74 24" stroke="#3f7038" stroke-width="3" fill="none"/>`,
  hopper: () => `<ellipse cx="52" cy="50" rx="24" ry="16" fill="#a9d07f"/><circle cx="30" cy="46" r="9" fill="#7fb35a"/><path d="M46 64 L38 80 M58 64 L66 80" stroke="#5a8f42" stroke-width="3" fill="none"/>`,
  thistle: () => bloom('#5a8f42', '#a874c9', '#f0d27a'),
  mildew: () => `<ellipse cx="50" cy="44" rx="30" ry="20" fill="#bfc3ad"/><ellipse cx="50" cy="60" rx="24" ry="16" fill="#d6d8c8"/><circle cx="40" cy="40" r="4" fill="#9a9e88"/><circle cx="60" cy="46" r="4" fill="#9a9e88"/>`,
  vine: () => `<path d="M20 78 C40 70 30 44 48 40 C68 36 60 20 74 18" stroke="#5a8f42" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="48" cy="40" r="8" fill="#8bc46a"/><circle cx="74" cy="18" r="7" fill="#8bc46a"/>`,
  queen: () => `<circle cx="52" cy="54" r="26" fill="#6f9c4a"/><path d="M32 30 L40 18 L52 30 L64 18 L72 30 Z" fill="#f0b429"/><circle cx="42" cy="48" r="5" fill="#3f7038"/><circle cx="62" cy="48" r="5" fill="#3f7038"/>`,
  blight: () => bloom('#5a3f6b', '#7b4a8f', '#e0b84d'),
};

export const enemyArt = (id: string): string => `<svg viewBox="0 0 100 100" aria-hidden="true">${(ART[id] ?? ART.aphid)()}</svg>`;

// An idle visitor: if you leave the greenhouse alone, a butterfly drifts
// across the glass, behind the plant. main.ts keeps its place, so a re-render
// does not send it back to the start.
const butterfly = (): string => `<span class="butterfly" aria-hidden="true">
  <svg viewBox="0 0 32 24"><ellipse class="wing" cx="9" cy="12" rx="8" ry="10" fill="#eaa327"/>
  <ellipse class="wing" cx="23" cy="12" rx="8" ry="10" fill="#f0b429"/>
  <rect x="15" y="4" width="2" height="16" rx="1" fill="#4a4a3a"/></svg></span>`;

const intentText: Record<string, (v: number) => string> = {
  attack: (v) => `will strike for ${v}`,
  grow: (v) => `will grow (+${v} strength)`,
  block: (v) => `will harden (+${v} shield)`,
  spread: () => 'will sow a weed in your deck',
  heal: (v) => `will heal ${v}`,
};

export function intentHtml(intent: Intent, growth: number): string {
  const shown = intent.kind === 'attack' ? intent.value + growth : intent.value;
  const glyph = { attack: '\u2694', grow: '\u{1F33F}', block: '\u{1F6E1}', spread: '\u{1F331}', heal: '\u271A' }[intent.kind];
  return `<span class="glyph">${glyph}</span>${intentText[intent.kind](shown)}`;
}

function enemyPanel(view: View, last: boolean): string {
  const combat = view.combat as CombatState;
  const e = combat.enemy;
  const pct = Math.round((e.hp / e.maxHp) * 100);
  const note = last ? '<div class="enemy__note">the last bed</div>' : '';
  const shield = e.block > 0 ? `<span class="enemy__shield" aria-label="shield ${e.block}">\u{1F6E1} ${e.block}</span>` : '';
  const float = view.float && view.float.where === 'enemy' ? `<span class="float" data-float>${esc(view.float.text)}</span>` : '';
  return `<section class="field">${butterfly()}<div class="enemy${view.enemyPulse ? ' pulse' : ''}">
    <div class="enemy__art">${enemyArt(e.def.art)}</div>
    <div class="enemy__name">${esc(e.def.name)}</div>
    <div class="enemy__hp"><span>${e.hp}/${e.maxHp}</span>${shield}<span class="enemy__bar"><span class="enemy__fill" style="width:${pct}%"></span></span></div>
    <div class="enemy__intent">${intentHtml(currentIntent(combat), e.growth)}</div>
    ${note}${float}</div></section>`;
}

const pulseClass = (name: string, pulse: string[]): string => (pulse.includes(name) ? ' pulse' : '');

function stat(value: string | number, name: string, modifier: string, pulse: string[]): string {
  return `<div class="stat ${modifier}${pulseClass(modifier, pulse)}"><div class="stat__value">${value}</div><div class="stat__name">${name}</div></div>`;
}

function statsRow(view: View): string {
  const combat = view.combat as CombatState;
  const float = view.float && view.float.where === 'self' ? `<span class="float float--self" data-float>${esc(view.float.text)}</span>` : '';
  return `<section class="stats">
    ${stat(combat.vitality, 'vitality', 'stat--vitality', view.pulse)}
    ${stat(combat.sun, 'sun', 'stat--sun', view.pulse)}
    ${stat(combat.growth, 'growth', 'stat--growth', view.pulse)}
    ${stat(combat.block, 'block', 'stat--block', view.pulse)}
    ${float}
  </section>`;
}

function handRow(view: View): string {
  const combat = view.combat as CombatState;
  const cards = combat.hand
    .map((id, i) => cardHtml(CARDS[id], { index: i, ready: CARDS[id].cost <= combat.sun, shake: view.shake === i }))
    .join('');
  return `<section class="hand" data-hand>${cards}</section>`;
}

function hud(view: View): string {
  const bloom = view.run.bloomed ? ' \u{1F33B}' : '';
  return `<header class="hud"><div class="hud__title">Sunhouse${bloom}</div>
    <div class="hud__bed">Bed ${view.run.bed + 1} / ${view.run.beds.length}</div></header>`;
}

function combatScreen(view: View): string {
  const combat = view.combat as CombatState;
  return `${hud(view)}${enemyPanel(view, isLastBed(view.run))}${statsRow(view)}
  ${handRow(view)}
  <footer class="bar">
    <button class="pile" type="button" data-pile="draw" aria-label="Your draw pile, ${combat.draw.length} cards">Draw ${combat.draw.length}</button>
    <button class="end" type="button" data-end>End Turn</button>
    <button class="pile" type="button" data-pile="discard" aria-label="Your discard pile, ${combat.discard.length} cards">Rest ${combat.discard.length}</button>
  </footer>`;
}

function overlay(inner: string, extra = ''): string {
  return `<div class="overlay" role="dialog" aria-modal="true" ${extra}>${inner}</div>`;
}

const startScreen = (): string => overlay(`<h1>Sunhouse</h1>
  <p>Seven plants guard the greenhouse. Grow your deck, out-last each one.</p>
  <p>Tap a card to play it, hold a card to read it, tap End Turn when you are done.</p>
  <button class="primary" type="button" data-start>Enter the greenhouse</button>`);

const lostScreen = (): string => overlay(`<h1>Wilted</h1>
  <p>The blight got the better of you this time. Nothing lost: a new greenhouse is already growing.</p>
  <button class="primary" type="button" data-restart>Grow again</button>`);

const wonScreen = (): string => overlay(`<h1>In bloom</h1>
  <p>Every bed is yours. The whole greenhouse is warm and green.</p>
  <button class="primary" type="button" data-restart>Another greenhouse</button>`);

const rewardScreen = (view: View): string => overlay(`<h1>Bed cleared</h1>
  <p>Choose a card to take to the next bed.</p>
  <div class="choices">${view.run.rewards.map((id) => cardHtml(CARDS[id], { id })).join('')}</div>`);

const inspectScreen = (view: View): string => overlay(`<h1>${esc(CARDS[view.inspect as string].name)}</h1>
  <div class="choices">${cardHtml(CARDS[view.inspect as string], { id: view.inspect as string })}</div>
  <p>${esc(CARDS[view.inspect as string].text)}</p>
  <button class="primary" type="button" data-close>Close</button>`);

function pileScreen(view: View, pile: 'draw' | 'discard'): string {
  const combat = view.combat as CombatState;
  const ids = pile === 'draw' ? combat.draw : combat.discard;
  const counts = new Map<string, number>();
  ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  const list = [...counts].map(([id, n]) => `<p>${esc(CARDS[id].name)} \u00D7 ${n}</p>`).join('') || '<p>Empty.</p>';
  return overlay(`<h1>${pile === 'draw' ? 'To draw' : 'Rested'}</h1>${list}<button class="primary" type="button" data-close>Back</button>`);
}

export function renderShell(view: View): string {
  const toast = view.toast ? `<div class="toast show" data-toast>${esc(view.toast)}</div>` : '';
  if (view.screen === 'start') return startScreen() + toast;
  if (view.screen === 'lost') return lostScreen() + toast;
  if (view.screen === 'won') return wonScreen() + toast;
  let base = combatScreen(view);
  if (view.screen === 'reward') base += rewardScreen(view);
  if (view.inspect) base += inspectScreen(view);
  return base + toast;
}

export function pileHtml(view: View, pile: 'draw' | 'discard'): string {
  return pileScreen(view, pile);
}
