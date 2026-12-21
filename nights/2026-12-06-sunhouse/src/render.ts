// Everything is built as an HTML string and set once; main.ts then handles
// the taps through one delegated listener. Keeps the DOM in one place.
import { basketSvg, goodSvg, hedgeSvg, portraitSvg, pressedFlowerSvg, toolSvg, weatherSvg } from './art.ts';
import { glasshouse } from './house.ts';
import { plantSvg } from './plants.ts';
import { CARDS, CROPS, GOOD_NAME, GOODS, PAGES } from './cards.ts';
import type { CardDef, Good } from './cards.ts';
import { dayInfo, forecast, RUN_DAYS, SEASON_NAME, WEATHER_NAME, YEARS } from './calendar.ts';
import {
  BLIGHT_MAX, BLIGHT_SAFE, BLOOM_GOAL, canTrade, deliveryBloom, frostRelief, FROST_MAX, frostToday, galeJump, harvestYield,
  hedgeAvailable, HEDGE_POLLEN, hedgeStands, isRipe, PLANTERS_MAX, playsLeft, playsPerDay, targetsFor, today,
} from './garden.ts';
import type { Planter, Run } from './garden.ts';
import { goodsText } from './glossary.ts';
import type { Tip } from './glossary.ts';
import { INTRO_STEPS } from './intro.ts';
import { canFill, missing, REGULAR_INFO, REGULARS } from './orders.ts';
import type { Order, RegularId } from './orders.ts';

export type Screen = 'start' | 'play' | 'won' | 'lost';

export interface View {
  screen: Screen;
  run: Run;
  sheet: (Tip & { action?: string; actionLabel?: string }) | null;
  toast: string | null;
  coach: number | null; // the walkthrough step on show
  selected: number | null; // the hand card waiting for its planter (or, for Compost, its card)
  deckOpen: boolean;
  pulse: string[]; // bars that just moved
  finePointer: boolean; // a mouse: say "click", not "tap"
  wide?: boolean; // a desktop-width viewport: the glasshouse opens to its widest plate
}

export const esc = (text: string): string => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// A count and its noun never split across a line: a non-breaking space.
const NB = '\u00a0';
const plural = (n: number, word: string): string => `${n}${NB}${word}${n === 1 ? '' : 's'}`;

// ---- small pieces

const SHORT: Record<string, string> = {
  water: '+1\u00A0growth, +2\u00A0in rain', mulch: 'beats cold and drought', cloche: 'shelter from blight', feed: '+1\u00A0of each good',
  prune: 'Blight\u00A0−2', compost: 'Blight\u00A0−1, lose a card', mill: 'grain → flour', dry: 'herbs → dried', press: 'blooms → pressed',
};

export function cardShort(card: CardDef): string {
  if (card.crop) {
    // A number and the word it counts stay on one line: a non-breaking space
    // (\u00A0) keeps them together when a narrow card wraps its subtitle.
    const c = CROPS[card.crop];
    const yields = Object.entries(c.yields).map(([g, n]) => `${n}\u00A0${g}`).join(' + ');
    return `${c.days}\u00A0growth · ${yields}`;
  }
  return SHORT[card.id] ?? '';
}

// Where a long card name may break if its card is narrow: a soft hyphen at a
// syllable, never in the middle of one.
const NAME_BREAKS: Record<string, string> = { Chamomile: 'Chamo\u00admile', Marigold: 'Mari\u00adgold', Lavender: 'Laven\u00adder', Compost: 'Com\u00adpost', Cloche: 'Clo\u00adche' };
const cardName = (name: string): string => esc(NAME_BREAKS[name] ?? name);

export function cardHtml(card: CardDef, opts: { index?: number; choice?: number; selected?: boolean; dim?: boolean; target?: boolean } = {}): string {
  let data = '';
  if (opts.index !== undefined) data = ` data-card="${opts.index}"`;
  if (opts.choice !== undefined) data = ` data-choose="${opts.choice}"`;
  const classes = ['card', `card--${card.kind}`];
  if (opts.selected) classes.push('is-selected');
  if (opts.dim) classes.push('is-dim');
  if (opts.target) classes.push('is-target');
  let art = '';
  if (card.crop) art = plantSvg(card.crop, 99, true);
  else if (card.process) art = goodSvg(card.process === 'grain' ? 'flour' : card.process === 'herbs' ? 'dried' : 'pressed');
  else art = toolSvg(card.id);
  const label = `${card.name}. ${card.text}`;
  return `<button class="${classes.join(' ')}" type="button"${data} data-tip="card:${esc(card.id)}" aria-label="${esc(label)}"${opts.selected ? ' aria-current="true"' : ''}>
    <span class="card__art">${art}</span>
    <span class="card__name">${cardName(card.name)}</span>
    <span class="card__short">${esc(cardShort(card))}</span>
  </button>`;
}

function ribbon(name: 'bloom' | 'frost' | 'blight', label: string, value: number, max: number, note: string, pulse: boolean, extra = ''): string {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const wash = { bloom: 'sage', frost: 'slate', blight: 'rust' }[name];
  return `<button class="ribbon ribbon--${name}${pulse ? ' pulse' : ''}" type="button" data-tip="bar:${name}" data-coach="${name}" aria-label="${label}: ${value} of ${max}. ${esc(note)}">
    <span class="ribbon__head"><span class="ribbon__label">${label}</span><span class="ribbon__value">${value}<small> / ${max}</small></span></span>
    <span class="ribbon__track">${extra}<span class="ribbon__fill" style="width:${pct.toFixed(1)}%"></span><span class="ribbon__flower" style="left:${pct.toFixed(1)}%">${pressedFlowerSvg(wash)}</span></span>
    <span class="ribbon__note">${esc(note)}</span>
  </button>`;
}

function ribbons(v: View): string {
  const r = v.run;
  const info = today(r);
  const nextGale = r.weather.findIndex((w, d) => d >= r.day && w === 'gale');
  const frostNote = info.season === 'gale' ? `The Gale blows: +${frostToday(r, 'gale')} a day` : nextGale > 0 ? `Gale in ${plural(nextGale - r.day, 'day')}: +${galeJump(r)} on arrival` : `+${frostToday(r, 'fair')} a day`;
  const blightNote = r.blight > BLIGHT_SAFE ? `Harvests −${r.blight - BLIGHT_SAFE} each` : r.blightFloor ? `Floor ${r.blightFloor} · safe up to ${BLIGHT_SAFE}` : `Safe up to ${BLIGHT_SAFE}`;
  const floor = r.blightFloor ? `<span class="ribbon__floor" style="width:${((r.blightFloor / BLIGHT_MAX) * 100).toFixed(1)}%"></span>` : '';
  const safe = `<span class="ribbon__safe" style="left:${((BLIGHT_SAFE / BLIGHT_MAX) * 100).toFixed(1)}%"></span>`;
  return `<section class="ribbons" aria-label="The three bars">
    ${ribbon('bloom', 'Bloom', r.bloom, BLOOM_GOAL, `${BLOOM_GOAL - r.bloom} to go`, v.pulse.includes('bloom'))}
    ${ribbon('frost', 'Frost', r.frost, FROST_MAX, frostNote, v.pulse.includes('frost'))}
    ${ribbon('blight', 'Blight', r.blight, BLIGHT_MAX, blightNote, v.pulse.includes('blight'), floor + safe)}
  </section>`;
}

function almanacStrip(r: Run): string {
  const days = forecast(r.weather, r.day).map((f, i) => {
    const label = i === 0 ? 'Today' : `Day ${f.day + 1}`;
    const season = f.info.dayOfSeason === 0 && i > 0 ? `<span class="day__season">${SEASON_NAME[f.info.season]}</span>` : '';
    return `<button class="day day--${f.weather}${i === 0 ? ' day--today' : ''}" type="button" data-tip="weather:${f.day}" aria-label="${label}: ${WEATHER_NAME[f.weather]}, ${SEASON_NAME[f.info.season]}">
      ${season}<span class="day__when">${label}</span>${weatherSvg(f.weather)}<span class="day__what">${WEATHER_NAME[f.weather]}</span>
    </button>`;
  }).join('');
  const pages = r.pages.map((p) => `<button class="page-chip" type="button" data-tip="page:${p}">${esc(PAGES[p].name)}</button>`).join('');
  return `<section class="almanac" data-coach="almanac" aria-label="The almanac: the weather ahead">
    <div class="almanac__days">${days}</div>
    ${pages ? `<div class="almanac__pages"><span class="caption">Almanac pages</span>${pages}</div>` : ''}
  </section>`;
}

function planterHtml(r: Run, p: Planter, i: number, targets: number[]): string {
  const target = targets.includes(i);
  const ripe = isRipe(p);
  const classes = ['bed'];
  if (p.hedge) classes.push('bed--hedge');
  if (ripe) classes.push('is-ripe');
  if (target) classes.push('is-target');
  if (!p.crop) classes.push('is-empty');
  // An empty planter shows no plant. A growing crop is a pale print; a ripe one
  // carries its colour. Mulch lays straw along the box top, a cloche a dome over
  // the plant, feed a "+1" tag.
  let art = '';
  let name = 'Empty';
  let state = target ? 'Sow here' : 'Ready to sow';
  let label = `Planter ${i + 1}${p.hedge ? ' (hedge ground)' : ''}: empty.`;
  const boxMarks = `${p.mulch ? '<span class="mark mark--mulch" aria-hidden="true"></span>' : ''}${p.fed ? `<span class="mark mark--feed" aria-hidden="true">+${p.fed}</span>` : ''}`;
  if (p.crop) {
    const crop = CROPS[p.crop];
    const flags = [p.mulch && 'mulch', p.cloche && 'cloche', p.fed && `fed +${p.fed}`].filter(Boolean).join(' · ');
    const yields = Object.entries(harvestYield(r, p)).map(([g, n]) => `${n} ${g}`).join(' + ');
    name = crop.name;
    state = ripe ? `Harvest ${yields}` : `${Math.min(p.growth, crop.days)} of ${crop.days} growth`;
    art = `<span class="bed__art">${plantSvg(p.crop, p.growth, ripe)}${p.cloche ? '<span class="mark mark--cloche" aria-hidden="true"></span>' : ''}</span>`;
    label = `Planter ${i + 1}${p.hedge ? ' (hedge ground)' : ''}: ${crop.name}, ${state}${flags ? `, ${flags}` : ''}.`;
  }
  return `<button class="${classes.join(' ')}" type="button" data-planter="${i}" data-tip="planter:${i}" aria-label="${esc(label)}">${art}<span class="bed__box">${boxMarks}<span class="bed__name">${esc(name)}</span><span class="bed__state">${esc(state)}</span></span></button>`;
}

// The planters are one picture now: a glasshouse plate with the sky outside and
// the frost on the panes, and the beds laid over it. Built as a string, cached
// by its arguments, so a re-render that changes nothing leaves it alone.
let sceneKey = '';
let sceneHtml = '';
function garden(v: View): string {
  const r = v.run;
  const wide = v.wide === true;
  const w = wide ? 824 : 358, h = wide ? 416 : 288;
  const targets = v.selected !== null && CARDS[r.hand[v.selected]]?.target !== 'hand' ? targetsFor(r, v.selected) : [];
  const beds = r.planters.map((p, i) => planterHtml(r, p, i, targets)).join('');
  let hedge = '';
  if (r.planters.length < PLANTERS_MAX) {
    const open = hedgeAvailable(r);
    hedge = `<button class="bed bed--wild${open ? '' : ' is-done'}" type="button" data-hedge data-tip="hedge" aria-label="The hedge. ${open ? `${r.stats.cleared === 0 ? `Its wildlife adds ${HEDGE_POLLEN} to every harvest. ` : ''}Clear it for one more planter, raising Blight.` : 'Already cleared this year.'}">
      <span class="bed__art bed__art--hedge">${hedgeSvg()}</span><span class="bed__label"><span class="bed__name">The hedge</span><span class="bed__state">${hedgeStands(r) ? `Uncut: harvests +${HEDGE_POLLEN}` : open ? 'Clear for a planter' : 'Cut back this year'}</span></span></button>`;
  }
  const cols = r.planters.length + (hedge ? 1 : 0);
  const weather = r.weather[r.day];
  const key = `${w}|${h}|${weather}|${r.frost}|${beds}${hedge}`;
  if (key !== sceneKey) {
    sceneKey = key;
    sceneHtml = `<section class="garden" data-coach="garden" aria-label="The planters"><h2 class="heading">The sunhouse</h2>
      <div class="scene" style="width:${w}px;height:${h}px">${glasshouse(w, h, weather, r.frost / FROST_MAX)}
        <div class="beds" style="--cols:${cols}">${beds}${hedge}</div>
      </div></section>`;
  }
  return sceneHtml;
}

function orderHtml(r: Run, o: Order): string {
  const ok = canFill(r.larder, o.wants);
  const want = Object.entries(o.wants).map(([g, n]) => {
    const short = (missing(r.larder, o.wants)[g as Good] ?? 0) > 0;
    return `<span class="want${short ? ' want--short' : ''}">${goodSvg(g as Good)}<span>${n}</span></span>`;
  }).join('');
  return `<button class="order${ok ? ' can-fill' : ''}" type="button" data-fill="${o.id}" data-tip="order:${o.id}" aria-label="${esc(`Order: ${goodsText(o.wants)} for ${o.bloom} Bloom. ${ok ? 'Tap to fill.' : 'Not enough in the larder yet.'}`)}">
    <span class="order__wants">${want}</span><span class="order__foot"><span class="order__pay">${o.bloom} Bloom</span><span class="order__act">${ok ? 'Fill' : 'need more'}</span></span>
  </button>`;
}

function village(v: View): string {
  const r = v.run;
  const trading = canTrade(r);
  const gale = today(r).season === 'gale';
  const regs = REGULARS.map((id) => {
    const info = REGULAR_INFO[id];
    const orders = r.offers[id];
    const body = gale
      ? '<p class="regular__note">Shut in by the Gale.</p>'
      : orders.length
        ? orders.map((o) => orderHtml(r, o)).join('')
        : '<p class="regular__note">Nothing more this season.</p>';
    return `<article class="regular">
      <button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. Likes ${info.likes}`)}">${portraitSvg(id)}<span class="regular__name">${esc(info.name)}</span><span class="regular__title">${esc(info.title)}</span></button>
      <div class="regular__orders">${body}</div>
    </article>`;
  }).join('');
  const held = r.held.map((o) => {
    const bloom = deliveryBloom(r, o);
    const relief = frostRelief(bloom, r.frost);
    return `<button class="held${trading ? '' : ' is-shut'}" type="button" data-deliver="${o.id}" data-tip="held:${o.id}" aria-label="${esc(`Held for ${REGULAR_INFO[o.regular].name}: deliver for ${bloom} Bloom, Frost minus ${relief}, Blight plus 1.`)}">
      <span class="held__who">${esc(REGULAR_INFO[o.regular].name)}</span><span class="held__pay">+${bloom} Bloom</span><span class="held__fx">Frost −${relief} · Blight +1</span><span class="held__act">${trading ? 'Deliver' : 'After the Gale'}</span>
    </button>`;
  }).join('');
  const larder = GOODS.map((g) => `<button class="good${r.larder[g] ? '' : ' is-none'}" type="button" data-tip="good:${g}" aria-label="${r.larder[g]} ${GOOD_NAME[g]}">${goodSvg(g)}<span>${r.larder[g]}</span></button>`).join('');
  return `<section class="village" data-coach="village" aria-label="The village">
    <h2 class="heading">The regulars</h2>
    <div class="regulars">${regs}</div>
    <div class="store">
      <div class="basket"><h3 class="subheading">${basketSvg()} Basket</h3>${held || '<p class="basket__empty">Filled orders wait here until you deliver them.</p>'}</div>
      <div class="larder"><h3 class="subheading">Larder</h3><div class="larder__goods">${larder}</div></div>
    </div>
  </section>`;
}

function handArea(v: View): string {
  const r = v.run;
  const left = playsLeft(r);
  const sel = v.selected !== null ? CARDS[r.hand[v.selected]] : null;
  const compostPick = sel?.target === 'hand';
  const cards = r.hand.map((id, i) => cardHtml(CARDS[id], {
    index: i, selected: v.selected === i, target: compostPick && i !== v.selected,
    dim: v.selected === null && left === 0 && !(id === 'water' && r.pages.includes('barrel')),
  })).join('');
  const tap = v.finePointer ? 'Click' : 'Tap';
  let hint: string;
  if (sel) hint = compostPick ? `${tap} a card to compost it for good, or ${tap.toLowerCase()} Compost again to cancel.` : `${tap} a glowing planter for ${sel.name}, or ${tap.toLowerCase()} the card again to cancel.`;
  else if (left === 0) hint = 'No plays left. End the day when ready.';
  else hint = `${tap} a card to play it · hold it to read it`;
  // What just happened takes the hint line for a moment, so it never covers the page.
  const news = Boolean(v.toast) && !r.pending.length && v.coach === null && v.screen === 'play';
  const away = v.coach !== null && INTRO_STEPS[v.coach].target !== 'hand';
  const dots = Array.from({ length: playsPerDay(r) }, (_, k) => `<i class="${k < left ? 'on' : ''}"></i>`).join('');
  return `<footer class="hand-area${away ? ' is-away' : ''}" data-coach="hand">
    <p class="hint${news ? ' hint--news' : ''}" aria-live="polite">${esc(news ? v.toast ?? '' : hint)}</p>
    <div class="hand" data-hand>${cards || '<p class="hand__empty">No cards left in hand.</p>'}</div>
    <div class="actions">
      <span class="plays" aria-label="${plural(left, 'play')} left today"><span class="plays__dots" aria-hidden="true">${dots}</span><span class="caption">${plural(left, 'play')} left</span></span>
      <button class="primary" type="button" data-end>End the day</button>
    </div>
  </footer>`;
}

// The three numbers, always in sight on a phone while the ribbons scroll away.
function tally(r: Run): string {
  return `<p class="tally" aria-hidden="true"><span class="tally__bloom">Bloom <b>${r.bloom}</b>/${BLOOM_GOAL}</span><span class="tally__frost">Frost <b>${r.frost}</b>/${FROST_MAX}</span><span class="tally__blight">Blight <b>${r.blight}</b>/${BLIGHT_MAX}</span></p>`;
}

function header(r: Run): string {
  const info = dayInfo(r.day);
  return `<header class="top">
    <span class="title">Sunhouse</span>
    <button class="when" type="button" data-tip="season:${info.season}" aria-label="Year ${info.year}, ${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1} of ${info.seasonLength}">
      <span class="when__year">Year ${info.year} of 3</span><span class="when__season">${SEASON_NAME[info.season]} · day ${info.dayOfSeason + 1}/${info.seasonLength}</span>
    </button>
    <span class="top__btns">
      <button class="top__btn" type="button" data-deck-list aria-label="Your seed tin: ${r.deck.length} cards">Tin ${r.deck.length}</button>
      <button class="top__btn" type="button" data-help aria-label="How to play">?</button>
    </span>
  </header>`;
}

// ---- layers

// What the night brought (a Gale's damage, a new season), at the top of a choice.
const notes = (r: Run): string => (r.notes.length ? `<p class="sheet__note">${esc(r.notes.join(' '))}</p>` : '');

function choiceLayer(r: Run): string {
  const choice = r.pending[0];
  if (!choice) return '';
  if (choice.kind === 'almanac') {
    const year = dayInfo(r.day).year;
    const pages = choice.options.map((id, i) => `<button class="leaf" type="button" data-choose="${i}" data-tip="page:${id}">
      <span class="leaf__name">${esc(PAGES[id].name)}</span><span class="leaf__text">${esc(PAGES[id].text)}</span></button>`).join('');
    return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      ${notes(r)}<h1 id="choice-title">Year ${year}: an almanac page</h1>
      <p>Choose one rule for the rest of the run. Some carry a cost.</p>
      <div class="leaves">${pages}</div></div></div>`;
  }
  const info = dayInfo(r.day);
  const packets = choice.options.map((id, i) => cardHtml(CARDS[id], { choice: i })).join('');
  return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
    ${notes(r)}<h1 id="choice-title">${SEASON_NAME[info.season]} seed draft</h1>
    <p>Pick one packet for your tin. It goes on top, so you draw it today.</p>
    <div class="choices">${packets}</div>
    <button class="quiet" type="button" data-skip-draft>Leave them</button></div></div>`;
}

function sheetLayer(v: View): string {
  const s = v.sheet;
  if (!s) return '';
  const kws = (s.keywords ?? []).map(([k, d]) => `<li><strong>${esc(k)}</strong>: ${esc(d)}</li>`).join('');
  const action = s.action ? `<button class="primary" type="button" ${s.action}>${esc(s.actionLabel ?? 'OK')}</button>` : '';
  return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-sheet>
    <h1 id="sheet-title">${esc(s.title)}</h1><p>${esc(s.body)}</p>${kws ? `<ul class="kw">${kws}</ul>` : ''}
    <div class="sheet__btns">${action}<button class="${action ? 'quiet' : 'primary'}" type="button" data-close>${action ? 'Not now' : 'Close'}</button></div></div></div>`;
}

function deckLayer(r: Run): string {
  const counts = new Map<string, number>();
  for (const id of r.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  const rows = [...counts.entries()].sort((a, b) => CARDS[a[0]].kind.localeCompare(CARDS[b[0]].kind) || a[0].localeCompare(b[0]))
    .map(([id, n]) => `<li><strong>${n} × ${esc(CARDS[id].name)}</strong> <span>${esc(CARDS[id].text)}</span></li>`).join('');
  return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="deck-title">
    <h1 id="deck-title">Your seed tin</h1><p>${plural(r.deck.length, 'card')}: ${r.draw.length} still to draw, ${r.discard.length} used.</p>
    <ul class="tin">${rows}</ul><div class="sheet__btns"><button class="primary" type="button" data-close>Close</button></div></div></div>`;
}

function coachLayer(v: View): string {
  if (v.coach === null) return '';
  const step = INTRO_STEPS[v.coach];
  const last = v.coach === INTRO_STEPS.length - 1;
  // Top targets put the box low. The planters are scrolled to the top with the
  // box at the foot; the regulars are scrolled to the foot with the box on top
  // (the hand steps aside until its own step), so the box never hides its target.
  const place = ['bloom', 'frost', 'blight', 'almanac'].includes(step.target) ? ' coach--low'
    : step.target === 'garden' ? ' coach--foot' : step.target === 'village' ? ' coach--village' : '';
  return `<div class="coach${place}" role="dialog" aria-modal="true" aria-labelledby="coach-title">
    <p class="coach__count caption">${v.coach + 1} of ${INTRO_STEPS.length}</p>
    <h1 id="coach-title">${esc(step.title)}</h1><p>${esc(step.body)}</p>
    <div class="coach__btns">
      <button class="quiet" type="button" data-coach-skip>Skip</button>
      ${v.coach > 0 ? '<button class="quiet" type="button" data-coach-back>Back</button>' : ''}
      <button class="primary" type="button" data-coach-next>${last ? 'Start gardening' : 'Next'}</button>
    </div></div>`;
}

// One line per regular: how many orders they took, and which produce they were for.
function regularTally(r: Run, id: RegularId): string {
  const info = REGULAR_INFO[id];
  const who = `<span class="tally-row__who">${esc(info.name)}, ${esc(info.title)}</span>`;
  const t = r.stats.deliveredTo[id];
  if (!t.count) return `<li class="tally-row is-none">${who}<span class="tally-row__count">no orders</span></li>`;
  const goods = GOODS.filter((g) => (t.goods[g] ?? 0) > 0).map((g) => `${t.goods[g]}${NB}${esc(GOOD_NAME[g])}`).join(' · ');
  return `<li class="tally-row">${who}<span class="tally-row__count">${plural(t.count, 'order')}</span><span class="tally-row__goods">${goods}</span></li>`;
}

// Bloom by year: one pressed column a year, the bar as tall as the Bloom
// banked and a broken Frost line across it. Both axes run full-height = the
// whole ribbon (Bloom 96, Frost 30), so the marks read against each other.
function yearChart(r: Run): string {
  const years = Array.from({ length: YEARS }, (_, i) => {
    const bloom = r.stats.bloomByYear[i] ?? 0;
    const frost = r.stats.frostByYear[i] ?? 0;
    const bar = Math.max(0, Math.min(100, (bloom / BLOOM_GOAL) * 100));
    const line = Math.max(0, Math.min(100, (frost / FROST_MAX) * 100));
    const label = `Year${NB}${i + 1}: ${bloom}${NB}Bloom banked, Frost ${frost}.`;
    return `<div class="year" role="img" aria-label="${esc(label)}">
      <span class="year__track" aria-hidden="true">
        <span class="year__bar" style="height:${bar.toFixed(1)}%"></span>
        <span class="year__mark" style="bottom:${bar.toFixed(1)}%">${pressedFlowerSvg('rose')}</span>
        <span class="year__frost" style="bottom:${line.toFixed(1)}%"></span>
      </span>
      <span class="year__label" aria-hidden="true">Year${NB}${i + 1}</span>
      <span class="year__value" aria-hidden="true">${bloom}${NB}Bloom</span>
    </div>`;
  }).join('');
  return `<div class="years">${years}</div>`;
}

// The run's record, in the journal's own hand: the orders each regular took,
// and the Bloom against the Frost, year by year.
function endSummary(r: Run): string {
  return `<section class="summary" aria-label="The run's summary">
    <h2 class="summary__head">Orders delivered</h2>
    <ul class="tally-rows">${REGULARS.map((id) => regularTally(r, id)).join('')}</ul>
    <h2 class="summary__head">Bloom by year</h2>
    ${yearChart(r)}
    <p class="summary__key">The bars: Bloom banked each year. The broken line: how high the Frost stood.</p>
  </section>`;
}

function endLayer(v: View): string {
  const r = v.run;
  const won = v.screen === 'won';
  const info = dayInfo(Math.min(r.day, RUN_DAYS - 1));
  const lines = [
    r.stats.cleared ? `Hedge cleared ${r.stats.cleared === 1 ? 'once' : 'twice'}` : 'Hedge never cleared',
    `${plural(r.stats.withered, 'crop')} withered, ${plural(r.stats.spoiled, 'fresh good')} spoiled`,
  ].map((l) => `<li>${esc(l)}</li>`).join('');
  return `<div class="layer"><div class="sheet sheet--end" role="dialog" aria-modal="true" aria-labelledby="end-title">
    <h1 id="end-title">${won ? 'The village is in flower' : 'The sunhouse sleeps'}</h1>
    <p>${won ? `Bloom reached ${BLOOM_GOAL} in year${NB}${info.year}, ${SEASON_NAME[info.season]}.` : esc(r.notes[r.notes.length - 1] ?? 'Frost reached the glass.')}</p>
    ${won ? '' : `<p class="end__score">Bloom reached <b>${r.bloom}</b> of ${BLOOM_GOAL}: ${BLOOM_GOAL - r.bloom}${NB}short.</p>`}
    ${endSummary(r)}
    <ul class="kw">${lines}</ul>
    <div class="sheet__btns"><button class="primary" type="button" data-restart>New season</button></div></div></div>`;
}

function startScreen(): string {
  return `<main class="start">
    <div class="start__art">${plantSvg('lavender', 9, true)}${plantSvg('wheat', 9, true)}${plantSvg('poppy', 9, true)}</div>
    <h1 class="start__title">Sunhouse</h1>
    <p class="start__lede">A field journal of three years in a small glasshouse. Grow for the village, keep the Frost off the glass, and mind the Blight.</p>
    <p class="start__how">Bloom against Frost: every order you deliver warms the sunhouse, and feeds the blight.</p>
    <button class="primary" type="button" data-start>Open the journal</button>
  </main>`;
}

export function renderShell(v: View): string {
  if (v.screen === 'start') return startScreen() + sheetLayer(v);
  const r = v.run;
  const layers = (v.screen === 'won' || v.screen === 'lost') ? endLayer(v)
    : v.coach !== null ? coachLayer(v)
      : r.pending.length ? choiceLayer(r) : v.deckOpen ? deckLayer(r) : '';
  return `${header(r)}${tally(r)}<main class="page" data-scroll><div class="page__col">${ribbons(v)}${almanacStrip(r)}${garden(v)}</div><div class="page__col">${village(v)}</div></main>${handArea(v)}${layers}${sheetLayer(v)}`;
}
