// Everything is built as an HTML string and set once; main.ts then rewires the
// few listeners each screen needs. Keeps the DOM in one place, easy to read.
import { CARDS, upgradeOf } from './cards.ts';
import type { CardDef } from './cards.ts';
import { currentIntent, SWAPS_PER_TURN } from './combat.ts';
import type { CombatState } from './combat.ts';
import { ENEMIES, HEAVY_STRIKE } from './enemies.ts';
import { BED_INFO, intentSummary } from './glossary.ts';
import type { Tip } from './glossary.ts';
import { INTRO_STEPS } from './intro.ts';
import type { BedType, MapNode } from './map.ts';
import { canBuy, canRemove, deckCounts, nextChoices, PRICE_REMOVE, restHealAmount, stepNumber, totalSteps } from './run.ts';
import type { Run } from './run.ts';

export type Screen = 'start' | 'map' | 'combat' | 'reward' | 'rest' | 'shop' | 'won' | 'lost';
export type Picker = 'upgrade' | 'remove' | 'deck' | null;

// A short-lived number that rises where it happened: what a blow did.
export interface FloatText {
  text: string;
  where: 'enemy' | 'self';
}

export interface View {
  screen: Screen;
  run: Run;
  combat: CombatState | null;
  sheet: (Tip & { card?: string }) | null;
  toast: string | null;
  pulse: string[];
  shake: number;
  enemyPulse: boolean;
  float: FloatText | null;
  coach: number | null; // the walkthrough step on show
  picker: Picker;
  selected: string | null; // the map bed picked but not yet entered
  pile: 'draw' | 'discard' | null;
  lastSeeds: number;
  finePointer: boolean; // a mouse: say "drag" and "press S", not "swipe"
}

export const esc = (text: string): string => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

const kindLabel: Record<string, string> = { sun: 'sun', growth: 'grow', prune: 'prune', guard: 'shield', draw: 'dig', junk: 'weed' };

// Names this long get the smaller title size; the CSS still wraps anything
// longer, so a title can never spill out of its card.
export const LONG_NAME = 11;

// A soft hyphen in the middle of any very long word, so the browser has a
// clean place to break it ("Photo-synthesis") on the narrowest card.
export const softHyphenate = (name: string): string =>
  name.split(' ').map((w) => (w.length >= 12 ? `${w.slice(0, 5)}\u00AD${w.slice(5)}` : w)).join(' ');

export function cardHtml(card: CardDef, opts: { index?: number; id?: string; deck?: number; ready?: boolean; shake?: boolean; disabled?: boolean; price?: string } = {}): string {
  let data = ` data-id="${esc(card.id)}"`;
  if (opts.index !== undefined) data = ` data-i="${opts.index}"`;
  if (opts.deck !== undefined) data = ` data-deck="${opts.deck}"`;
  const classes = ['card'];
  if (card.rare) classes.push('card--rare');
  if (card.upgraded) classes.push('card--up');
  if (card.kind === 'junk') classes.push('card--junk');
  if (opts.ready === false) classes.push('card--dim');
  if (opts.shake) classes.push('shake');
  const nameClass = card.name.length >= LONG_NAME ? 'card__name card__name--long' : 'card__name';
  const price = opts.price ? `<span class="card__price">${esc(opts.price)}</span>` : '';
  const label = `${card.name}. Costs ${card.cost} Sun. ${card.text}${opts.price ? ` ${opts.price}.` : ''}`;
  return `<button class="${classes.join(' ')}" type="button"${data} data-tip="card:${esc(card.id)}"${opts.disabled ? ' disabled' : ''} aria-label="${esc(label)}">
    <span class="card__top"><span class="card__cost" aria-hidden="true">${card.cost}</span><span class="card__kind">${kindLabel[card.kind]}</span></span>
    <span class="${nameClass}">${esc(softHyphenate(card.name))}</span>
    <span class="card__text">${esc(card.text)}</span>${price}
  </button>`;
}

// ---- plant art

const PETALS = [0, 60, 120, 180, 240, 300];

function bloom(body: string, flower: string, centre: string): string {
  const petals = PETALS.map((a) => `<ellipse cx="50" cy="26" rx="10" ry="16" fill="${flower}" transform="rotate(${a} 50 50)"/>`).join('');
  return `${petals}<circle cx="50" cy="50" r="13" fill="${centre}"/><rect x="47" y="58" width="6" height="30" rx="3" fill="${body}"/>`;
}

const ART: Record<string, () => string> = {
  aphid: () => `<circle cx="52" cy="52" r="20" fill="#8bc46a"/><circle cx="40" cy="40" r="5" fill="#5a8f42"/><path d="M40 34 L30 24 M64 34 L74 24" stroke="#3f7038" stroke-width="3" fill="none"/>`,
  hopper: () => `<ellipse cx="52" cy="50" rx="24" ry="16" fill="#a9d07f"/><circle cx="30" cy="46" r="9" fill="#7fb35a"/><path d="M46 64 L38 80 M58 64 L66 80" stroke="#5a8f42" stroke-width="3" fill="none"/>`,
  nettle: () => `<path d="M50 90 L50 30" stroke="#4f7d3a" stroke-width="5"/><path d="M50 40 L28 26 L34 46 Z M50 40 L72 26 L66 46 Z M50 60 L26 50 L36 68 Z M50 60 L74 50 L64 68 Z" fill="#6c9e4c"/><path d="M30 30 l-4 -3 M70 30 l4 -3 M28 52 l-5 -1 M72 52 l5 -1" stroke="#2f5426" stroke-width="2"/>`,
  thistle: () => bloom('#5a8f42', '#a874c9', '#f0d27a'),
  mildew: () => `<ellipse cx="50" cy="44" rx="30" ry="20" fill="#bfc3ad"/><ellipse cx="50" cy="60" rx="24" ry="16" fill="#d6d8c8"/><circle cx="40" cy="40" r="4" fill="#9a9e88"/><circle cx="60" cy="46" r="4" fill="#9a9e88"/>`,
  vine: () => `<path d="M20 78 C40 70 30 44 48 40 C68 36 60 20 74 18" stroke="#5a8f42" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="48" cy="40" r="8" fill="#8bc46a"/><circle cx="74" cy="18" r="7" fill="#8bc46a"/>`,
  bramble: () => `<path d="M18 80 C30 40 70 60 82 22" stroke="#7a4b5c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M34 56 l-8 -6 M50 52 l2 -10 M66 42 l8 2 M42 66 l6 8" stroke="#5a3344" stroke-width="3"/><circle cx="82" cy="22" r="8" fill="#5b2a4a"/><circle cx="74" cy="28" r="6" fill="#6e3a5c"/>`,
  queen: () => `<circle cx="52" cy="54" r="26" fill="#6f9c4a"/><path d="M32 30 L40 18 L52 30 L64 18 L72 30 Z" fill="#f0b429"/><circle cx="42" cy="48" r="5" fill="#3f7038"/><circle cx="62" cy="48" r="5" fill="#3f7038"/>`,
  dodder: () => `<path d="M14 70 C30 20 50 90 62 40 S86 30 88 60" stroke="#e39a3b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22 50 C40 70 56 20 80 46" stroke="#f0b459" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="62" cy="40" r="6" fill="#fff1d6"/><circle cx="30" cy="40" r="5" fill="#fff1d6"/>`,
  hogweed: () => `<rect x="47" y="40" width="6" height="52" rx="3" fill="#5a8f42"/><path d="M50 40 L20 22 M50 40 L35 14 M50 40 L50 10 M50 40 L65 14 M50 40 L80 22" stroke="#5a8f42" stroke-width="3"/><g fill="#f4f1e0"><circle cx="20" cy="22" r="8"/><circle cx="35" cy="14" r="8"/><circle cx="50" cy="10" r="8"/><circle cx="65" cy="14" r="8"/><circle cx="80" cy="22" r="8"/></g>`,
  blight: () => bloom('#5a3f6b', '#7b4a8f', '#e0b84d'),
  fig: () => `<path d="M30 92 C26 60 40 40 36 14 M50 92 C52 64 46 40 54 12 M70 92 C76 60 60 40 66 14" stroke="#7c5a3a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M30 60 C44 52 56 66 70 56 M34 36 C46 30 56 42 66 34" stroke="#9a7650" stroke-width="4" fill="none"/><ellipse cx="50" cy="16" rx="22" ry="12" fill="#5a8f42"/>`,
};

export const enemyArt = (id: string): string => `<svg viewBox="0 0 100 100" aria-hidden="true">${(ART[id] ?? ART.aphid)()}</svg>`;

// An idle visitor: if you leave the greenhouse alone, a butterfly drifts
// across the glass, behind the plant. main.ts keeps its place.
const butterfly = (): string => `<span class="butterfly" aria-hidden="true">
  <svg viewBox="0 0 32 24"><ellipse class="wing" cx="9" cy="12" rx="8" ry="10" fill="#eaa327"/>
  <ellipse class="wing" cx="23" cy="12" rx="8" ry="10" fill="#f0b429"/>
  <rect x="15" y="4" width="2" height="16" rx="1" fill="#4a4a3a"/></svg></span>`;

// ---- small icons, drawn here so nothing is borrowed

const ICON: Record<string, string> = {
  attack: '<path d="M4 20 L16 8 M12 4 L20 12 M14 6 L18 2 L22 6 L18 10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  grow: '<path d="M12 22 V10 M12 14 C6 14 4 10 4 6 C9 6 12 9 12 14 M12 11 C12 6 15 3 20 3 C20 8 17 11 12 11" stroke="currentColor" stroke-width="2" fill="none"/>',
  block: '<path d="M12 2 L20 6 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V6 Z" stroke="currentColor" stroke-width="2" fill="none"/>',
  heal: '<path d="M12 5 V19 M5 12 H19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  bristle: '<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1 V5 M12 19 V23 M1 12 H5 M19 12 H23 M4 4 L7 7 M17 17 L20 20 M20 4 L17 7 M4 20 L7 17" stroke="currentColor" stroke-width="2"/>',
  spread: '<path d="M6 20 C8 12 10 10 12 4 C14 10 16 12 18 20 M12 4 V22" stroke="currentColor" stroke-width="2" fill="none"/>',
  fight: '<path d="M12 22 V8 M12 12 C7 12 5 8 5 4 C10 4 12 8 12 12 M12 10 L17 5 M16 9 L20 8" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  tough: '<path d="M12 22 V9 M6 6 L12 9 L18 6 M8 2 L12 6 L16 2 M9 14 L5 12 M15 14 L19 12" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="12" cy="7" r="2.5" fill="currentColor"/>',
  rest: '<path d="M3 14 H21 M5 14 V19 M19 14 V19 M6 14 C6 8 18 8 18 14" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 3 C10 6 14 6 12 9" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  shop: '<path d="M6 3 H18 V21 H6 Z" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="10" r="3" fill="currentColor"/><path d="M9 16 H15" stroke="currentColor" stroke-width="2"/>',
  final: '<path d="M3 21 V11 C3 5 21 5 21 11 V21 Z M12 5 V21 M3 13 H21" stroke="currentColor" stroke-width="2" fill="none"/>',
};

const icon = (name: string, cls = 'icon'): string => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] ?? ''}</svg>`;

// ---- the plant

function enemyPanel(view: View): string {
  const combat = view.combat as CombatState;
  const e = combat.enemy;
  const intent = currentIntent(combat);
  const pct = Math.round((e.hp / e.maxHp) * 100);
  const shield = e.block > 0 ? `<span class="enemy__shield" aria-label="shield ${e.block}">${icon('block', 'icon icon--sm')} ${e.block}</span>` : '';
  const strength = e.strength > 0 ? `<span class="enemy__strength chip" data-tip="kw:Strength">+${e.strength} strength</span>` : '';
  const float = view.float && view.float.where === 'enemy' ? `<span class="float" data-float>${esc(view.float.text)}</span>` : '';
  const heavy = intent.kind === 'attack' && intent.value + e.strength >= HEAVY_STRIKE ? ' intent--heavy' : '';
  return `<section class="field">${butterfly()}<div class="enemy${view.enemyPulse ? ' pulse' : ''}">
    <div class="enemy__art">${enemyArt(e.def.art)}</div>
    <div class="enemy__name">${esc(e.def.name)} ${strength}</div>
    <div class="enemy__hp"><span class="enemy__label">${e.hp}/${e.maxHp}</span>${shield}<span class="enemy__bar"><span class="enemy__fill" style="width:${pct}%"></span></span></div>
    <button class="intent intent--${intent.kind}${heavy}" type="button" data-tip="intent" data-coach="intent" aria-label="Next move: ${esc(intentSummary(intent, e.strength))}. Tap to read.">
      ${icon(intent.kind === 'attack' ? 'attack' : intent.kind, 'icon')}<span>${esc(intentSummary(intent, e.strength))}</span><span class="intent__q" aria-hidden="true">?</span>
    </button>
    ${float}</div></section>`;
}

// ---- your stats

const pulseClass = (name: string, pulse: string[]): string => (pulse.includes(name) ? ' pulse' : '');

function stat(value: string, name: string, key: string, pulse: string[]): string {
  return `<button class="stat stat--${key}${pulseClass(`stat--${key}`, pulse)}" type="button" data-tip="stat:${key}" data-coach="${key}" aria-label="${name}: ${value.replace(/<[^>]+>/g, '')}. Tap to read.">
    <span class="stat__value">${value}</span><span class="stat__name">${name}</span></button>`;
}

function statsRow(view: View): string {
  const c = view.combat as CombatState;
  const float = view.float && view.float.where === 'self' ? `<span class="float float--self" data-float>${esc(view.float.text)}</span>` : '';
  return `<section class="stats">
    ${stat(`${c.vitality}<small>/${c.vitalityMax}</small>`, 'Vitality', 'vitality', view.pulse)}
    ${stat(`${c.sun}${c.sunBase > 3 ? '<small> \u{1F33B}</small>' : ''}`, 'Sun', 'sun', view.pulse)}
    ${stat(`${c.growth}`, 'Growth', 'growth', view.pulse)}
    ${stat(`${c.block}`, 'Shield', 'shield', view.pulse)}
    ${float}
  </section>`;
}

function handRow(view: View): string {
  const c = view.combat as CombatState;
  const cards = c.hand
    .map((id, i) => cardHtml(CARDS[id], { index: i, ready: CARDS[id].cost <= c.sun, shake: view.shake === i }))
    .join('');
  return `<section class="hand" data-hand data-coach="hand" aria-label="Your hand">${cards}</section>`;
}

function hud(view: View, title: string): string {
  const run = view.run;
  return `<header class="hud"><div class="hud__title">${esc(title)}</div>
    <div class="hud__right"><span class="hud__chip">Step ${Math.max(1, stepNumber(run))} / ${totalSteps(run)}</span>
    <span class="hud__chip" data-tip="stat:seeds">${run.seeds} seeds</span>
    <button class="hud__btn" type="button" data-deck-list aria-label="Your deck, ${run.deck.length} cards">Deck ${run.deck.length}</button>
    <button class="hud__btn" type="button" data-help aria-label="How to play">?</button></div></header>`;
}

function combatScreen(view: View): string {
  const c = view.combat as CombatState;
  const how = view.finePointer ? 'drag one down or press S to swap' : 'swipe one down to swap';
  const swapHint = c.swaps > 0 ? `${how}${SWAPS_PER_TURN > 1 ? ` (${SWAPS_PER_TURN})` : ''}` : 'swap used';
  return `${hud(view, 'Sunhouse')}${enemyPanel(view)}${statsRow(view)}
  ${handRow(view)}
  <p class="hint">${view.finePointer ? 'Hover' : 'Hold'} a card to read it · ${swapHint}</p>
  <footer class="bar">
    <button class="pile" type="button" data-pile="draw" aria-label="Draw pile, ${c.draw.length} cards">Draw ${c.draw.length}</button>
    <button class="end" type="button" data-end>End Turn</button>
    <button class="pile" type="button" data-pile="discard" aria-label="Spent pile, ${c.discard.length} cards">Spent ${c.discard.length}</button>
  </footer>`;
}

// ---- the map

export const ROW_H = 68;

function mapScreen(view: View): string {
  const run = view.run;
  const rows = run.map.rows;
  const open = new Set(nextChoices(run).map((n) => n.id));
  const past = new Set(run.path);
  const height = rows.length * ROW_H;
  const pos = (n: MapNode): [number, number] => [((n.col + 0.5) / rows[n.row].length) * 100, n.row * ROW_H + ROW_H / 2];
  const lines: string[] = [];
  rows.flat().forEach((n) => n.next.forEach((id) => {
    const to = rows.flat().find((m) => m.id === id) as MapNode;
    const [x1, y1] = pos(n);
    const [x2, y2] = pos(to);
    const cls = past.has(n.id) && past.has(id) ? 'taken' : n.id === run.at && open.has(id) ? 'open' : '';
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`);
  }));
  const nodes = rows.flat().map((n) => {
    const [x, y] = pos(n);
    const state = n.id === run.at ? 'here' : open.has(n.id) ? 'open' : past.has(n.id) ? 'past' : n.row <= stepNumber(run) - 1 ? 'gone' : 'ahead';
    const info = BED_INFO[n.type];
    const where = state === 'here' ? 'you are here' : state === 'open' ? 'you can go here' : state === 'past' ? 'visited' : state === 'ahead' ? 'ahead' : 'passed by';
    const sel = view.selected === n.id ? ' is-selected' : '';
    return `<button class="bed bed--${n.type} is-${state}${sel}" type="button" data-node="${n.id}" style="left:${x}%;top:${y}px"
      ${state === 'open' ? '' : 'disabled'} data-tip="bed:${n.type}" aria-label="Step ${n.row + 1}: ${info.title}, ${where}">${icon(n.type)}</button>`;
  }).join('');
  const short: Record<BedType, string> = { fight: 'Fight', tough: 'Tough', rest: 'Rest', shop: 'Shop', final: 'Final' };
  const legend = (Object.keys(short) as BedType[])
    .map((t) => `<span class="legend__label bed--${t}" data-tip="bed:${t}">${icon(t, 'icon icon--sm')}${short[t]}</span>`).join('');
  return `${hud(view, 'Sunhouse')}
  <div class="legend">${legend}</div>
  <section class="map-scroll" data-map-scroll><div class="map" style="height:${height}px">
    <svg class="map__paths" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>
    ${nodes}</div></section>
  ${mapPanel(view)}`;
}

function mapPanel(view: View): string {
  const run = view.run;
  const node = view.selected ? nextChoices(run).find((n) => n.id === view.selected) : undefined;
  const vit = `<span class="panel__vit">Vitality ${run.vitality}/${run.vitalityMax}</span>`;
  if (!node) {
    const first = run.at === null ? 'Your path through the greenhouse. ' : '';
    return `<footer class="panel" aria-live="polite"><p>${first}Pick one of the glowing beds; the lines show where each one leads. ${vit}</p></footer>`;
  }
  const info = BED_INFO[node.type];
  const plant = node.enemy ? `<strong>${esc(ENEMIES[node.enemy].name)}</strong>, ${ENEMIES[node.enemy].hp} health. ` : '';
  return `<footer class="panel" aria-live="polite"><h2>${icon(node.type, 'icon icon--sm')} ${esc(info.title)}</h2>
    <p>${plant}${esc(info.body)} ${vit}</p>
    <button class="primary" type="button" data-go>Go to this bed</button></footer>`;
}

// ---- overlays

function overlay(inner: string, extra = ''): string {
  return `<div class="overlay" role="dialog" aria-modal="true" ${extra}>${inner}</div>`;
}

const startScreen = (): string => overlay(`<h1>Sunhouse</h1>
  <p>Walk a winding path of greenhouse beds. Prune back the plants that have run wild, gather seeds, grow your deck, and clear the final bed.</p>
  <button class="primary" type="button" data-start>Enter the greenhouse</button>`);

const lostScreen = (view: View): string => overlay(`<h1>Wilted</h1>
  <p>You reached step ${stepNumber(view.run)} of ${totalSteps(view.run)}. Nothing lost: a new greenhouse is already growing.</p>
  <button class="primary" type="button" data-restart>Grow again</button>`);

const wonScreen = (view: View): string => overlay(`<h1>In bloom</h1>
  <p>The final bed is yours, with ${view.run.vitality} Vitality to spare. The whole greenhouse is warm and green.</p>
  <button class="primary" type="button" data-restart>Another greenhouse</button>`);

const rewardScreen = (view: View): string => overlay(`<h1>Bed cleared</h1>
  <p>+${view.lastSeeds} seeds (${view.run.seeds} in all). Tap a card to take it (hold to read it), or pass to keep your deck lean.</p>
  <div class="choices">${view.run.rewards.map((id) => cardHtml(CARDS[id], { id })).join('')}</div>
  <button class="secondary" type="button" data-skip>Pass</button>`);

const restScreen = (view: View): string => overlay(`<h1>Rest bed</h1>
  <p>A bench in the shade. Choose one.</p>
  <div class="options">
    <button class="option" type="button" data-heal><strong>Rest</strong><span>Heal ${restHealAmount(view.run)} Vitality (now ${view.run.vitality}/${view.run.vitalityMax})</span></button>
    <button class="option" type="button" data-tend><strong>Tend a card</strong><span>Upgrade one card for the rest of the run</span></button>
  </div>`);

function shopScreen(view: View): string {
  const run = view.run;
  const shop = run.shop;
  if (!shop) return '';
  const stock = shop.stock.map((item, i) => {
    const price = item.sold ? 'Sold' : `${item.price} seeds`;
    return `<div class="stock" data-buy="${i}">${cardHtml(CARDS[item.id], { id: item.id, disabled: item.sold || !canBuy(run, i), price })}</div>`;
  }).join('');
  const removeText = shop.removed ? 'Already took one out here' : `Take a card out — ${PRICE_REMOVE} seeds`;
  return overlay(`<h1>Seed shop</h1>
    <p>You have <strong>${run.seeds} seeds</strong>. Tap a card to buy it.</p>
    <div class="choices">${stock}</div>
    <div class="options">
      <button class="secondary" type="button" data-remove ${canRemove(run) ? '' : 'disabled'}>${removeText}</button>
      <button class="primary" type="button" data-leave>Leave the shop</button>
    </div>`);
}

function pickerScreen(view: View): string {
  const run = view.run;
  if (view.picker === 'deck') {
    const list = deckCounts(run.deck).map(([id, n]) => `<li>${esc(CARDS[id].name)} × ${n}</li>`).join('');
    return overlay(`<h1>Your deck</h1><ul class="list">${list}</ul><button class="primary" type="button" data-close>Back</button>`);
  }
  const upgrading = view.picker === 'upgrade';
  // One of each card is enough: copies are the same choice.
  const cards = run.deck.map((id, i) => {
    const up = upgrading ? upgradeOf(id) : id;
    return up && run.deck.indexOf(id) === i ? cardHtml(CARDS[up], { deck: i }) : '';
  }).join('');
  const title = upgrading ? 'Tend a card' : 'Take a card out';
  const help = upgrading ? 'Each card is shown upgraded. Tap the one to keep.' : `Tap the card to take out of your deck (${PRICE_REMOVE} seeds).`;
  return overlay(`<h1>${title}</h1><p>${help}</p><div class="choices choices--deck">${cards || '<p>Nothing left to upgrade.</p>'}</div>
    <button class="secondary" type="button" data-close>Back</button>`);
}

const sheetScreen = (view: View): string => {
  const sheet = view.sheet as Tip & { card?: string };
  const card = sheet.card ? `<div class="choices">${cardHtml(CARDS[sheet.card], { id: sheet.card, disabled: true })}</div>` : '';
  const kws = (sheet.keywords ?? []).map(([k, v]) => `<li><strong>${esc(k)}</strong>: ${esc(v)}</li>`).join('');
  return overlay(`<h1>${esc(sheet.title)}</h1>${card}<p>${esc(sheet.body)}</p>${kws ? `<ul class="list list--kw">${kws}</ul>` : ''}
    <button class="primary" type="button" data-close>Close</button>`, 'data-sheet');
};

function pileScreen(view: View): string {
  const c = view.combat as CombatState;
  const ids = view.pile === 'draw' ? c.draw : c.discard;
  const list = deckCounts(ids).map(([id, n]) => `<li>${esc(CARDS[id].name)} × ${n}</li>`).join('') || '<li>Empty.</li>';
  const composted = view.pile === 'discard' && c.composted.length
    ? `<p>Composted this fight: ${deckCounts(c.composted).map(([id, n]) => `${esc(CARDS[id].name)} × ${n}`).join(', ')}</p>` : '';
  const note = view.pile === 'draw' ? '<p>Shown in no particular order.</p>' : '<p>Shuffled back in when the draw pile runs out.</p>';
  return overlay(`<h1>${view.pile === 'draw' ? 'To draw' : 'Spent'}</h1>${note}<ul class="list">${list}</ul>${composted}
    <button class="primary" type="button" data-close>Back</button>`);
}

function coachHtml(step: number): string {
  const s = INTRO_STEPS[step];
  const last = step === INTRO_STEPS.length - 1;
  const top = s.target === 'hand' ? ' coach--top' : '';
  return `<div class="coach-layer" role="dialog" aria-modal="true" aria-labelledby="coach-title"><div class="coach-dim" aria-hidden="true"></div>
  <div class="coach${top}" data-coach-box>
    <div class="coach__count">${step + 1} of ${INTRO_STEPS.length}</div>
    <h2 id="coach-title">${esc(s.title)}</h2><p>${esc(s.body)}</p>
    <div class="coach__buttons">
      <button class="secondary" type="button" data-coach-skip>Skip</button>
      ${step > 0 ? '<button class="secondary" type="button" data-coach-back>Back</button>' : ''}
      <button class="primary" type="button" data-coach-next>${last ? 'Start' : 'Next'}</button>
    </div></div></div>`;
}

export function renderShell(view: View): string {
  const toast = view.toast ? `<div class="toast show" data-toast role="status">${esc(view.toast)}</div>` : '';
  let base = '';
  if (view.screen === 'start') base = startScreen();
  else if (view.screen === 'lost') base = lostScreen(view);
  else if (view.screen === 'won') base = wonScreen(view);
  else if (view.screen === 'map') base = mapScreen(view);
  else if (view.screen === 'rest') base = restScreen(view);
  else if (view.screen === 'shop') base = shopScreen(view);
  else {
    base = combatScreen(view);
    if (view.screen === 'reward') base += rewardScreen(view);
  }
  if (view.picker) base += pickerScreen(view);
  if (view.pile && view.combat) base += pileScreen(view);
  if (view.sheet) base += sheetScreen(view);
  else if (view.coach !== null && view.screen === 'combat') base += coachHtml(view.coach);
  return base + toast;
}
