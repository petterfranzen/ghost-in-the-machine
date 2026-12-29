// Everything is built as an HTML string and set once; main.ts then handles
// the taps through one delegated listener. Keeps the DOM in one place.
import { basketSvg, flameSvg, goodSvg, hedgeSvg, pageSvg, portraitSvg, pressedFlowerSvg, toolSvg, weatherSvg } from './art.ts';
import { glasshouse } from './house.ts';
import { plantSvg } from './plants.ts';
import { cardAs, CARDS, counted, cropAs, CROPS, GOOD_NAME, GOODS, PAGES, PROCESSED_FROM, STRAIN_AT, strainLoses, STRAINS } from './cards.ts';
import type { CardDef, Good, Strains } from './cards.ts';
import { dayInfo, daysToGale, forecast, LAST_DAY, SEASON_NAME, WEATHER_NAME, YEARS } from './calendar.ts';
import {
  BASKET_MAX, bareFrost, basketFull, blockedReason, BLIGHT_MAX, BLIGHT_SAFE, BLOOM_GOAL, canStoke, canTrade, cropOf, deliveryBloom, digging, frostRelief, FROST_MAX, galeBase,
  galePerBlight, giveable, harvestYield, hedgeLeft, HEDGE_POLLEN, hedgeStands, isRipe, orderBloom, PACE, planAhead, planYear, playCost, playsLeft, playsPerDay,
  showBloom, STOVE_WARMTH, supply, targetsFor, thisYear, today, tonight, walkCost, walkIsEach,
} from './garden.ts';
import type { Planter, Run, YearPlan } from './garden.ts';
import { HOUSE_IDS, HOUSES } from './houses.ts';
import type { HouseId } from './houses.ts';
import { goodsText, inRun, ruleLines } from './glossary.ts';
import type { Tip } from './glossary.ts';
import { freezesTonight, frostSays, tonightAdds } from './forecast.ts';
import { INTRO_STEPS } from './intro.ts';
import type { IntroStep } from './intro.ts';
import { canFill, REGULAR_INFO, REGULARS } from './orders.ts';
import type { Order, RegularId, Wants } from './orders.ts';
import { isOpen, levelFor, winsOf } from './save.ts';
import type { Best } from './save.ts';
import { BARE_FROST, levelName, levelNews, levelsOpen, settingOn, settingsAt, topLevel } from './levels.ts';
import { OCCASIONS, YEAR_RULES } from './year.ts';
import type { OccasionOffer } from './year.ts';

export type Screen = 'start' | 'play' | 'won' | 'lost';

export interface View {
  screen: Screen;
  run: Run;
  sheet: (Tip & { action?: string; actionLabel?: string; back?: string; art?: string }) | null; // back: the words of the way out, which then leads; art: the tip key whose print heads the sheet
  toast: string | null;
  coach: { step: IntroStep; at: number | null } | null; // a walkthrough step (its place in the first four) or a later note
  hidden?: string[]; // the parts a new player does not see yet (intro.ts)
  rulesOpen?: boolean; // the rules on one page
  picked: number | null; // the option picked in a choice, not yet taken
  selected: number | null; // the hand card waiting for its planter (or, for Compost, its card)
  deckOpen: boolean;
  planOpen?: boolean; // the three years, laid out
  house?: HouseId; // the glasshouse picked on the first page
  best?: Best; // the best level won in each glasshouse, nothing for one never won
  saved?: Run | null; // a run to carry on with
  pulse: string[]; // bars that just moved
  finePointer: boolean; // a mouse: say "click", not "tap"
  wide?: boolean; // a desktop-width viewport: village beside the garden, one row of planters
  narrow?: boolean; // a narrow phone in portrait: a hand of six or seven takes two rows
  plate?: [number, number]; // the glasshouse plate in px, as the window allows (plateSize)
  level?: number; // the level picked on the first page
  passing?: boolean; // End the day was pressed once with every play unspent
}

// The plate gets what the window has left once the header, the almanac and the
// hand have theirs, so the planters are never behind the hand. 824x416 at
// 1280x800, 358x256 at 390x844; bigger windows get a bigger plate. A phone's
// share also leaves the larder and all three regulars in view.
export function plateSize(iw: number, ih: number): [number, number] {
  const clamp = (lo: number, n: number, hi: number): number => Math.round(Math.max(lo, Math.min(hi, n)));
  if (iw >= 900) {
    const w = Math.min(iw, 1320) - 48 - 24 - (iw < 1200 ? 340 : 384);
    return [w, clamp(280, ih - 384, w * 0.6)];
  }
  // A phone on its side: the plate on the left, one low row of planters.
  if (ih < 480) return [Math.round((iw - 32) * 0.56), clamp(140, ih - 234, 240)];
  const w = iw - 32;
  return [w, clamp(248, ih - 588, w < 620 ? w * 0.9 : w * 0.5)];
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

export function cardShort(card: CardDef, strains: Strains = {}): string {
  if (card.crop) {
    // A number and the word it counts stay on one line: a non-breaking space
    // (\u00A0) keeps them together when a narrow card wraps its subtitle.
    const c = cropAs(card.crop, strains);
    const yields = Object.entries(c.yields).map(([g, n]) => counted(n ?? 0, g, NB)).join(' + ');
    return `${c.days}\u00A0growth · ${yields}`;
  }
  return SHORT[card.id] ?? '';
}

// Where a long card name may break if its card is narrow: a soft hyphen at a
// syllable, never in the middle of one.
const NAME_BREAKS: Record<string, string> = { Chamomile: 'Chamo\u00admile', Marigold: 'Mari\u00adgold', Lavender: 'Laven\u00adder', Compost: 'Com\u00adpost', Cloche: 'Clo\u00adche', Millwheat: 'Mill\u00adwheat', Longstraw: 'Long\u00adstraw', 'Scented pea': 'Scen\u00adted pea', 'Low lavender': 'Low laven\u00adder', 'Tall lavender': 'Tall laven\u00adder' };
const cardName = (name: string): string => esc(NAME_BREAKS[name] ?? name);

export function cardHtml(card: CardDef, opts: { index?: number; choice?: number; picked?: boolean; selected?: boolean; dim?: boolean; target?: boolean; strains?: Strains } = {}): string {
  const strains = opts.strains ?? {};
  let data = '';
  if (opts.index !== undefined) data = ` data-card="${opts.index}"`;
  if (opts.choice !== undefined) data = ` data-pick="${opts.choice}" aria-pressed="${Boolean(opts.picked)}"`;
  const classes = ['card', `card--${card.kind}`];
  if (opts.selected) classes.push('is-selected');
  if (opts.picked) classes.push('is-picked');
  if (opts.dim) classes.push('is-dim');
  if (opts.target) classes.push('is-target');
  const art = card.crop ? plantSvg(card.crop, 99, true, strains) : toolSvg(card.id);
  const label = `${card.name}. ${card.text}`;
  // In a draft nothing hovers over the packets, so each prints its whole text.
  const says = opts.choice === undefined
    ? `<span class="card__short">${esc(cardShort(card, strains))}</span>`
    : `<span class="card__text">${esc(card.crop ? `${card.text} ${cropAs(card.crop, strains).uses}` : card.text)}</span>`;
  return `<button class="${classes.join(' ')}" type="button"${data} data-tip="card:${esc(card.id)}" aria-label="${esc(label)}"${opts.selected ? ' aria-current="true"' : ''}>
    <span class="card__art">${art}</span>
    <span class="card__name">${cardName(card.name)}</span>
    ${says}
  </button>`;
}

const hides = (v: View, part: string): boolean => v.hidden?.includes(part) ?? false;

function ribbon(name: 'bloom' | 'frost' | 'blight', label: string, value: number, max: number, note: string, pulse: boolean, extra = ''): string {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return `<button class="ribbon ribbon--${name}${pulse ? ' pulse' : ''}" type="button" data-tip="bar:${name}" data-coach="${name}" aria-label="${label}: ${value} of ${max}. ${esc(note)}">
    <span class="ribbon__head"><span class="ribbon__label">${label}</span> <span class="ribbon__value"><b>${value}</b>/${max}</span></span>
    <span class="ribbon__track"><span class="ribbon__fill" style="transform:scaleX(${(pct / 100).toFixed(4)})"></span>${extra}</span>
    <span class="ribbon__note">${esc(note)}</span>
  </button>`;
}

// The three gauges: in the header on a desktop, and on a phone a row of their
// own (.tally) that stays put while the page scrolls under it.
function ribbons(v: View): string {
  const r = v.run;
  const info = today(r);
  const last = info.year === YEARS;
  // Blight does two things: above the line it cuts harvests, and all of it feeds the Gale.
  const feeds = r.blight && !last ? `Gale +${r.blight * galePerBlight(r)}` : '';
  const blightNote = r.blight > BLIGHT_SAFE ? [`Harvests −${r.blight - BLIGHT_SAFE}`, feeds].filter(Boolean).join(', ') : feeds || `Harvests safe to ${BLIGHT_SAFE}`;
  // From High summer on, the Frost gauge shows where the year's Gale will leave
  // it. forecast.ts tries the basket out on paper before the note names it.
  const f = frostSays(r);
  const coming = f.ahead === null ? '' : `<span class="ribbon__ahead${f.fatal ? ' is-fatal' : ''}" style="left:${((r.frost / FROST_MAX) * 100).toFixed(1)}%;width:${(Math.max(0, Math.min(f.end, FROST_MAX) - r.frost) / FROST_MAX * 100).toFixed(1)}%"></span>`;
  // The two marks on Bloom: where a winning run stands as each Gale arrives.
  const due = PACE[info.year - 1];
  const bloomNote = last ? `${due} before the Gale` : r.bloom >= due ? `${due} by this Gale: there` : `${due} by this Gale`;
  const pace = PACE.slice(0, -1).map((n) => `<span class="ribbon__pace${r.bloom >= n ? ' is-past' : ''}" style="left:${((n / BLOOM_GOAL) * 100).toFixed(1)}%"></span>`).join('');
  const floor = r.blightFloor ? `<span class="ribbon__floor" style="width:${((r.blightFloor / BLIGHT_MAX) * 100).toFixed(1)}%"></span>` : '';
  const safe = `<span class="ribbon__safe" style="left:${((BLIGHT_SAFE / BLIGHT_MAX) * 100).toFixed(1)}%"></span>`;
  return `<section class="ribbons${v.wide ? '' : ' tally'}" aria-label="The gauges">
    ${ribbon('bloom', 'Bloom', r.bloom, BLOOM_GOAL, bloomNote, v.pulse.includes('bloom'), pace)}
    ${ribbon('frost', 'Frost', r.frost, FROST_MAX, f.text, v.pulse.includes('frost'), coming)}
    ${hides(v, 'blight') ? '' : ribbon('blight', 'Blight', r.blight, BLIGHT_MAX, blightNote, v.pulse.includes('blight'), floor + safe)}
  </section>`;
}

// A day with nothing played is passed on the second press; the first turns the label.
const endButton = (v: View): string => `<button class="primary" type="button" data-end>${v.passing ? `Skip ${plural(playsLeft(v.run), 'play')}?` : 'End the day'}</button>`;

// Ending the day belongs to the calendar, so on a desktop its button closes the
// almanac's row. On a phone it sits under the thumb, below the hand.
function almanacStrip(v: View): string {
  const r = v.run;
  const days = forecast(r.weather, r.day).map((f, i) => {
    const label = i === 0 ? 'Today' : `Day ${f.day + 1}`;
    const season = f.info.dayOfSeason === 0 && i > 0 ? `<span class="day__season">${SEASON_NAME[f.info.season]}</span>` : '';
    return `<button class="day day--${f.weather} day--in-${f.info.season}${i === 0 ? ' day--today' : ''}${season ? ' day--turn' : ''}" type="button" data-tip="weather:${f.day}" aria-label="${label}: ${WEATHER_NAME[f.weather]}, ${SEASON_NAME[f.info.season]}">
      ${weatherSvg(f.weather)}<span class="day__when">${label}${season}</span><span class="day__what">${WEATHER_NAME[f.weather]}</span>
    </button>`;
  }).join('');
  return `<section class="almanac" data-coach="almanac" aria-label="The almanac: the weather ahead">${days}${v.wide ? endButton(v) : ''}</section>`;
}

// The almanac pages you hold: tags in the header on a desktop, in the village's
// column where the header has no room for them, and the last row on a phone.
const tagsInHeader = (v: View): boolean => v.wide === true && (v.plate?.[0] ?? 824) >= 824;
function pageTags(r: Run): string {
  if (!r.pages.length) return '';
  return `<div class="pages" role="group" aria-label="Your almanac pages">${r.pages.map((p) => `<button class="page-chip" type="button" data-tip="page:${p}">${esc(PAGES[p].name)}</button>`).join('')}</div>`;
}

function planterHtml(r: Run, p: Planter, i: number, targets: number[], fate: '' | 'rots' | 'withers' | 'risk', dig = false): string {
  const target = targets.includes(i);
  const ripe = isRipe(r, p);
  const classes = ['bed'];
  if (p.hedge) classes.push('bed--hedge');
  if (ripe) classes.push('is-ripe');
  if (target) classes.push('is-target');
  if (!p.crop) classes.push('is-empty');
  if (fate === 'rots' || fate === 'withers') classes.push('is-doomed');
  // An empty planter shows no plant. A growing crop is a pale print; a ripe one
  // carries its colour. Mulch lays straw along the box top, a cloche a dome over
  // the plant, feed a "+1" tag.
  let art = '';
  let name = 'Empty';
  let state = target ? 'Sow here' : 'Ready to sow';
  let stateHtml = '';
  let label = `Planter ${i + 1}${p.hedge ? ' (hedge ground)' : ''}: empty.`;
  const boxMarks = `${p.mulch || p.straw ? '<span class="mark mark--mulch" aria-hidden="true"></span>' : ''}${p.fed ? `<span class="mark mark--feed" aria-hidden="true">+${p.fed}</span>` : ''}`;
  if (p.crop) {
    const crop = cropOf(r, p.crop);
    const show = showBloom(r, p);
    const flags = [p.mulch && 'mulch', p.cloche && 'cloche', p.fed && `fed +${p.fed}`].filter(Boolean).join(' · ');
    const yields = Object.entries(harvestYield(r, p)).map(([g, n]) => counted(n ?? 0, g)).join(' + ');
    name = crop.name;
    // Two goods do not fit in words, so each count takes its good's mark.
    if (ripe && Object.keys(crop.yields).length > 1) stateHtml = `Harvest ${Object.entries(harvestYield(r, p)).map(([g, n]) => `${n}${goodSvg(g as Good)}`).join(' ')}`;
    if (ripe && show) stateHtml = `${yields.replace(' ', NB)}, +${show}${NB}Bloom`;
    state = ripe ? `Harvest ${yields}${show ? ` and ${show} Bloom` : ''}` : `${Math.min(p.growth, crop.days)} of ${crop.days} growth`;
    // Blight can take the whole of a Balm daisy; picking it still cleans.
    if (ripe && crop.cleans && !Object.values(harvestYield(r, p)).some(Boolean)) stateHtml = `Pick it: Blight${NB}−${crop.cleans}`;
    if (target && dig) { stateHtml = 'Dig in: +1'; state += ', dig the seed in here: it grows 1'; }
    else if (fate === 'rots') { stateHtml = 'Rots tonight'; state += ', rots tonight when the Gale lands'; }
    else if (fate) { stateHtml = fate === 'withers' ? 'Withers tonight' : 'May wither'; state += `, ${fate === 'withers' ? 'withers' : 'may wither'} tonight of Blight when the Gale lands`; }
    art = `<span class="bed__art">${plantSvg(p.crop, p.growth, ripe, r.strains)}${p.cloche ? '<span class="mark mark--cloche" aria-hidden="true"></span>' : ''}</span>`;
    label = `Planter ${i + 1}${p.hedge ? ' (hedge ground)' : ''}: ${crop.name}, ${state}${flags ? `, ${flags}` : ''}.`;
  }
  return `<button class="${classes.join(' ')}" type="button" data-planter="${i}" data-tip="planter:${i}" aria-label="${esc(label)}">${art}<span class="bed__box">${boxMarks}<span class="bed__name">${esc(name)}</span><span class="bed__state">${stateHtml || esc(state)}</span></span></button>`;
}

// The planters are one picture now: a glasshouse plate with the sky outside and
// the frost on the panes, and the beds laid over it. Built as a string, cached
// by its arguments, so a re-render that changes nothing leaves it alone.
// Six planters in a row on a phone on its side: the words that the yellow rim
// and the hedge already say are left out.
const short = (html: string): string => html.replace(/bed__state">Harvest /g, 'bed__state">').replace('Clear for a planter', 'Clear it').replace('Cut back this year', 'Cut back');
let sceneKey = '';
let sceneHtml = '';
function garden(v: View): string {
  const r = v.run;
  const [w, h] = v.plate ?? (v.wide ? [824, 416] : [358, 288]);
  const targets = v.selected !== null && CARDS[r.hand[v.selected]]?.target !== 'hand' ? targetsFor(r, v.selected) : [];
  const { rots, withers, growing } = tonight(r);
  const fate = (i: number) => (rots.includes(i) ? 'rots' : withers && growing.includes(i) ? (withers === growing.length ? 'withers' : 'risk') : '');
  const dig = v.selected !== null && digging(r, v.selected);
  const beds = r.planters.map((p, i) => planterHtml(r, p, i, targets, fate(i), dig)).join('');
  let hedge = '';
  if (hedgeLeft(r) && !hides(v, 'hedge')) {
    const open = r.clearedYear < today(r).year;
    hedge = `<button class="bed bed--wild${open ? '' : ' is-done'}" type="button" data-hedge data-coach="hedge" data-tip="hedge" aria-label="The hedge. ${open ? `${r.stats.cleared === 0 ? `Its wildlife adds ${HEDGE_POLLEN} to every harvest. ` : ''}Clear it for one more planter, raising Blight.` : 'Already cleared this year.'}">
      <span class="bed__art bed__art--hedge">${hedgeSvg(r.clearedYear === today(r).year)}</span><span class="bed__label"><span class="bed__name">The hedge</span><span class="bed__state">${hedgeStands(r) ? `Harvests +${HEDGE_POLLEN}` : open ? 'Clear for a planter' : 'Cut back this year'}</span></span></button>`;
  }
  // One row of planters where they have room for their names, else three
  // columns in two rows, each row on its own shelf.
  const cells = r.planters.length + (hedge ? 1 : 0);
  const low = h < 245; // a phone on its side
  const oneRow = low || (w - 32) / cells >= 104;
  const row = oneRow ? h - 24 : Math.floor((h - 16) / 2);
  const box = oneRow && !low ? 54 : 42, foot = oneRow ? 8 : 13;
  const art = Math.min(row - box - foot - 4, Math.round((h - 58) * 0.486));
  const weather = r.weather[r.day];
  const key = `${r.house}|${w}|${h}|${weather}|${r.frost}|${beds}${hedge}`;
  if (key !== sceneKey) {
    sceneKey = key;
    const plate = oneRow ? glasshouse(w, h, weather, r.frost / FROST_MAX, 'sky', low ? 46 : 58, 0, r.house) : glasshouse(w, h, weather, r.frost / FROST_MAX, 'sky', 13, h - row - 13, r.house);
    sceneHtml = `<section class="garden" data-coach="garden" aria-label="The planters">
      <div class="scene" style="height:${h}px">${plate}<div class="scene__night"></div>
        <div class="beds${oneRow ? '' : ' beds--two'}" style="--cols:${oneRow ? cells : 3};--row:${row}px;--art:${art}px;--box:${box}px;--foot:${foot}px">${low && cells > 5 ? short(beds + hedge) : beds + hedge}</div>
      </div></section>`;
  }
  return sceneHtml;
}

// What an order wants, good by good: what you have of what it needs.
function orderHtml(r: Run, o: Order): string {
  const ok = canFill(r.larder, o.wants);
  const want = Object.entries(o.wants).map(([g, n]) => {
    const have = r.larder[g as Good];
    return `<span class="want${have >= (n ?? 0) ? ' is-met' : ''}">${goodSvg(g as Good)}<b>${have}${NB}of${NB}${n}</b></span>`;
  }).join('');
  const pays = orderBloom(r, o);
  const open = canTrade(r); // the Thaw's orders come ahead, in the Gale's last post
  const fill = ok && open && !basketFull(r);
  return `<button class="order${fill ? ' can-fill' : ''}${open ? '' : ' is-shut'}" type="button" data-fill="${o.id}" data-tip="order:${o.id}" aria-label="${esc(`Order: ${goodsText(o.wants)} for ${pays} Bloom. ${!open ? 'You can fill it from the Thaw.' : ok ? (basketFull(r) ? 'The basket is full.' : 'Tap to fill.') : 'Not enough in the larder yet.'}`)}">
    <span class="order__wants">${want}</span><span class="order__foot"><span class="order__pay">${ok && open && !fill ? 'Basket full' : `${pays} Bloom`}</span>${fill ? '<span class="order__act">Fill</span>' : ''}</span>
  </button>`;
}

function heldHtml(r: Run, o: Run['held'][number], wide: boolean): string {
  const bloom = deliveryBloom(r, o);
  const relief = frostRelief(bloom, r.frost);
  const trading = canTrade(r);
  // The first delivery of a day is the walk, and a walk is one play: it wears the same dot.
  const walk = trading && walkCost(r) > 0;
  const act = `<span class="held__act">${wide ? '' : basketSvg()}${trading ? 'Deliver' : 'After the Gale'}${walk ? '<i class="play-dot" aria-hidden="true"></i>' : ''}</span>`;
  const effects = wide ? `+${bloom}${NB}Bloom, Frost${NB}−${relief}, Blight${NB}+1` : `+${bloom}${NB}Bloom${trading ? `<br><small>Frost${NB}−${relief} Blight${NB}+1</small>` : ''}`;
  return `<button class="held${trading ? '' : ' is-shut'}${walk && playsLeft(r) === 0 ? ' is-spent' : ''}" type="button" data-deliver="${o.id}" data-tip="held:${o.id}" aria-label="${esc(`Held for ${REGULAR_INFO[o.regular].name}: deliver for ${bloom} Bloom, Frost minus ${relief}, Blight plus 1.${walk ? ' Takes one play.' : ''}`)}">
    ${wide ? `<span class="held__who">${esc(REGULAR_INFO[o.regular].name)}</span>` : act}<span class="held__fx">${effects}</span>${wide ? act : ''}
  </button>`;
}

// On a phone a regular's column holds two tickets above the hand. With more than
// that, or in the Gale, the filled ones move up beside the portrait: a button that
// delivers them one after the other, or, while the regulars are shut in, a word
// on the regular's own button.
function upTop(r: Run, id: RegularId, held: Run['held']): string {
  const info = REGULAR_INFO[id];
  if (!canTrade(r)) {
    const sum = held.reduce((n, o) => n + deliveryBloom(r, o), 0);
    return `<button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. ${plural(held.length, 'filled order')} to deliver after the Gale, for ${sum} Bloom`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__name">${esc(info.name)}</span><span class="regular__title is-waiting">${basketSvg()}+${sum}</span></span></button>`;
  }
  const bloom = deliveryBloom(r, held[0]);
  const walk = walkCost(r) > 0;
  return `<button class="regular__who is-held${walk && playsLeft(r) === 0 ? ' is-spent' : ''}" type="button" data-deliver="${held[0].id}" data-tip="held:${held[0].id}" aria-label="${esc(`Held for ${info.name}: deliver for ${bloom} Bloom, Frost minus ${frostRelief(bloom, r.frost)}, Blight plus 1.${walk ? ' Takes one play.' : ''}${held.length > 1 ? ` ${held.length} orders are waiting.` : ''}`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__act">Deliver${walk ? '<i class="play-dot" aria-hidden="true"></i>' : ''}</span><span class="regular__title">+${bloom}${held.length > 1 ? `, 1${NB}of${NB}${held.length}` : `${NB}Bloom`}</span></span></button>`;
}

// ---- the year's occasion: a line of what it wants, always in view. On a
// desktop it heads the village, on a phone it sits in the header.

const chips = (wants: Wants, given: Wants | null): string => Object.entries(wants).map(([g, n]) => {
  const have = given?.[g as Good] ?? 0;
  return `<span class="want${given && have >= (n ?? 0) ? ' is-met' : ''}">${goodSvg(g as Good)}<b>${given ? `${have}/${n}` : n}</b></span>`;
}).join('');

const YEAR_STATE: Record<YearPlan['state'], string> = { open: '', done: 'Done', missed: 'Missed' };

export function occasionHtml(r: Run, wide: boolean): string {
  // Once the village has planned the next year, a Gale shows that one.
  const ahead = today(r).season === 'gale' ? planAhead(r) : null;
  const y = ahead ?? thisYear(r);
  if (!y) return `<button class="occasion" type="button" data-plan data-coach="year"><span class="occasion__name">The year’s occasion</span><span class="occasion__wants">${r.pending.some((c) => c.kind === 'occasion') ? 'You choose one now' : 'You choose one on day 3'}</span></button>`;
  const can = Object.keys(giveable(r)).length > 0;
  const name = OCCASIONS[y.id].name;
  const prize = y.prize ? PAGES[y.prize].name : '';
  const pays = `${y.bloom}${NB}Bloom${prize ? ` + ${prize}` : ''}`;
  const state = YEAR_STATE[y.state];
  const label = `${ahead ? 'Next' : 'This'} year’s occasion: ${name}. ${y.state === 'open' ? `Wants ${goodsText(y.wants)}; ${goodsText(y.given) || 'nothing'} set aside. ${can ? 'Tap to set aside what you have.' : 'Tap to read it.'}` : state}`;
  return `<button class="occasion is-${y.state}${can ? ' can-give' : ''}" type="button" ${can ? 'data-give' : 'data-plan'} data-tip="occasion" data-coach="year" aria-label="${esc(label)}">
    <span class="occasion__name">${ahead ? '<small>Next<i> year</i></small> ' : ''}${esc(name)}</span>${wide ? `<span class="occasion__pays">${esc(pays)}</span>` : ''}
    <span class="occasion__wants">${y.state === 'open' ? chips(y.wants, y.given) : `<b>${state}</b>`}</span>${wide && can ? '<span class="order__act">Set aside</span>' : ''}</button>`;
}

// What the Gale took, for as long as its first day lasts. The message line has
// room for one line only, and the regulars are shut in, so it goes here.
function galeReport(r: Run, wide: boolean): string {
  const info = today(r);
  if (info.season !== 'gale' || info.dayOfSeason !== 0) return '';
  // A phone is short of room, and its message line and Frost bar have told the arrival.
  const lines = r.notes.filter((n) => (wide ? /^(The Gale|Blight withered|\d+ (ripe|fresh))|not enough set aside/ : /^(Blight withered|\d+ (ripe|fresh))/).test(n));
  return lines.length ? `<p class="report">${esc(lines.join(' '))}</p>` : '';
}

// Desktop: a row for each regular, the larder, and the basket below. Phone: a
// column for each regular, with a filled order waiting in the place it had, so
// everything you can fill or deliver is in view at once.
function village(v: View): string {
  const r = v.run;
  const gale = today(r).season === 'gale';
  const regs = REGULARS.map((id) => {
    const info = REGULAR_INFO[id];
    const list = r.offers[id].slice(0, hides(v, 'second') ? 1 : 2);
    const orders = list.map((o) => orderHtml(r, o));
    const theirs = v.wide ? [] : r.held.filter((o) => o.regular === id);
    const up = theirs.length > 0 && (gale || theirs.length + orders.length > 2);
    const waiting = up ? [] : theirs.map((o) => heldHtml(r, o, false));
    const note = gale ? (waiting.length || orders.length ? '' : r.day < LAST_DAY ? 'Shut in. Orders come on the Gale’s last day.' : 'Shut in by the Gale.') : orders.length || waiting.length ? '' : 'Nothing more this season.';
    return `<article class="regular">
      ${up ? upTop(r, id, theirs) : `<button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. Likes ${info.likes}${orders.length && ordersGo(r) ? '. Last day for these orders' : ''}`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__name">${esc(info.name)}</span><span class="regular__title">${settingOn(r, 'turns') && r.lastServed === id ? 'served last' : orders.length && ordersGo(r) ? '<b>last day</b>' : esc(info.title.replace('the ', ''))}</span></span></button>`}
      <div class="regular__orders">${note ? `<p class="regular__note">${note}</p>` : ''}${waiting.join('')}${orders.join('')}</div>
    </article>`;
  }).join('');
  const goods = GOODS.map((g) => `<button class="good${r.larder[g] ? '' : ' is-none'}" type="button" data-tip="good:${g}" data-good="${g}" aria-label="${r.larder[g]} ${GOOD_NAME[g]}">${goodSvg(g)}<b>${r.larder[g]}</b><span>${g}</span></button>`).join('');
  const regulars = `<div class="regulars">${regs}</div>`;
  const larder = `<div class="larder"><h2 class="heading">Larder</h2><div class="larder__goods">${goods}</div></div>`;
  const report = galeReport(r, v.wide === true);
  if (!v.wide) return `<section class="village" data-coach="village" aria-label="The village">${larder}${report}${regulars}</section>`;
  const held = r.held.map((o) => heldHtml(r, o, true)).join('');
  const basket = `<div class="basket"><h2 class="heading">Basket <span class="heading__count">${r.held.length} of ${BASKET_MAX}</span></h2><div class="basket__list">${held || `<p class="basket__empty">Filled orders wait here. ${walkIsEach(r) ? 'Each delivery' : 'The walk to deliver them'} takes a play.</p>`}</div></div>`;
  return `<section class="village" data-coach="village" aria-label="The village">${hides(v, 'year') ? '' : occasionHtml(r, true)}${regulars}${larder}${tagsInHeader(v) ? '' : pageTags(r)}${report}${basket}</section>`;
}

// The last day of a season: what is still on offer tomorrow is something else.
const ordersGo = (r: Run): boolean => canTrade(r) && today(r).dayOfSeason === today(r).seasonLength - 1 && REGULARS.some((id) => r.offers[id].length > 0);

// What this evening will cost, said in time to do something about it.
function warning(r: Run): string {
  if (r.day >= LAST_DAY && today(r).season !== 'gale') return `The last day: ${BLOOM_GOAL} Bloom before you end it.`;
  if (freezesTonight(r)) return `Tonight adds ${tonightAdds(r)} Frost: at ${FROST_MAX} the run is lost.`;
  const { rots, spoils, withers } = tonight(r);
  const gale = daysToGale(r.day) === 1;
  const bare = gale ? bareFrost(r) : 0;
  // One line of a phone: alone a loss is told in words, together in short.
  const few = [bare, rots.length, withers, spoils].filter(Boolean).length < 2;
  const lost = [
    bare && (few ? `empty planters add ${bare}${NB}Frost` : `bare beds +${bare}${NB}Frost`),
    rots.length && (few ? `${plural(rots.length, 'crop')} ${rots.length === 1 ? 'rots' : 'rot'}` : `${rots.length} ${rots.length === 1 ? 'rots' : 'rot'}`),
    withers && (few ? `Blight withers ${plural(withers, 'crop')}` : `${withers} ${withers === 1 ? 'withers' : 'wither'}`),
    spoils && (few ? `${plural(spoils, 'fresh good')} ${spoils === 1 ? 'spoils' : 'spoil'}` : `${plural(spoils, 'good')} ${spoils === 1 ? 'spoils' : 'spoil'}`),
  ].filter(Boolean).join(', ');
  if (!lost && ordersGo(r)) return `Unfilled orders go tonight, with ${gale ? 'High summer' : 'the Thaw'}.`;
  return lost && `${gale ? 'Gale' : 'Salt air'} tonight: ${lost}.`;
}

// The rows a hand is laid out in. On a narrow phone six or seven cards take
// two rows, so every card keeps its print, its name and a tap target of its
// own; five or fewer stay the one row they have always been.
export const handRows = (n: number, narrow: boolean): number[] =>
  (narrow && n > 5 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [Math.max(5, n)]);

// The cards of a hand, in the rows handRows gives, or one row as they came.
export function rowHtml(cards: string[], rows: number[]): string {
  if (rows.length === 1) return cards.join('');
  let at = 0;
  return rows.map((size) => {
    const row = cards.slice(at, at + size);
    at += size;
    return `<div class="hand__row" style="--n:${size}">${row.join('')}</div>`;
  }).join('');
}

function handArea(v: View): string {
  const r = v.run;
  const left = playsLeft(r);
  const sel = v.selected !== null ? CARDS[r.hand[v.selected]] : null;
  const compostPick = sel?.target === 'hand';
  const cards = r.hand.map((id, i) => cardHtml(cardAs(id, r.strains, r.pages), {
    strains: r.strains, index: i, selected: v.selected === i, target: compostPick && i !== v.selected,
    dim: v.selected === null && left < playCost(r, id),
  }));
  const rows = handRows(cards.length, Boolean(v.narrow));
  const tap = v.finePointer ? 'Click' : 'Tap';
  let hint: string;
  const dig = v.selected !== null && digging(r, v.selected);
  const spare = left > 0 && r.hand.some((_, i) => digging(r, i) && !blockedReason(r, i));
  if (sel && dig) hint = `${tap} a glowing planter to dig the seed in: its crop grows 1.`;
  else if (sel) hint = compostPick ? `${tap} a card to compost it for good${v.wide ? ', or Compost again to cancel' : ''}.` : `${tap} a glowing planter for ${cardAs(sel.id, r.strains).name}${v.wide ? ', or the card again to cancel' : ''}.`;
  else if (warning(r)) hint = warning(r);
  else if (left === 0) hint = 'No plays left. End the day when ready.';
  else if (spare) hint = 'Planters full: dig a seed in, and a crop grows 1.';
  else hint = `${tap} a card to play it, hold it to read it.`;
  // What just happened takes the hint line for a moment, so it never covers the page.
  const news = Boolean(v.toast) && !r.pending.length && v.coach === null && v.screen === 'play';
  const away = v.coach !== null && v.coach.step.target !== 'hand';
  const dots = Array.from({ length: playsPerDay(r) }, (_, k) => `<i class="${k < left ? 'on' : ''}"></i>`).join('');
  return `<footer class="hand-area${away ? ' is-away' : ''}" data-coach="hand">
    <p class="hint${news ? ' hint--news' : !sel && warning(r) ? ' hint--warn' : ''}" aria-live="polite">${esc(news ? v.toast ?? '' : hint)}</p>
    <div class="hand${rows.length > 1 ? ' hand--split' : r.hand.length > 6 ? ' hand--full' : ''}" data-hand style="--n:${rows[0]}">${cards.length ? rowHtml(cards, rows) : `<p class="hand__empty">${r.pending.length ? '' : 'No cards left in hand.'}</p>`}</div>
    <div class="actions">
      <span class="plays" aria-label="${plural(left, 'play')} left today"><span class="plays__dots" aria-hidden="true">${dots}</span><span class="plays__text">${plural(left, 'play')}<span class="plays__left"> left</span></span></span>
      ${hides(v, 'stove') ? '' : `<button class="stove${canStoke(r) ? '' : ' is-out'}" type="button" data-stoke data-tip="stove" aria-label="Light the stove: takes one play, Frost minus ${STOVE_WARMTH}. Once a day.">${flameSvg()}<span class="stove__words"><b>Stove</b><span>Frost${NB}−${STOVE_WARMTH}</span></span></button>`}
      ${v.wide ? '' : endButton(v)}
    </div>
  </footer>`;
}

function header(v: View): string {
  const r = v.run;
  const info = dayInfo(r.day);
  const season = `${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1}/${info.seasonLength}`;
  const short = `${info.season === 'summer' ? 'Summer' : SEASON_NAME[info.season]} ${info.dayOfSeason + 1}/${info.seasonLength}`;
  const lvl = r.level > 1 ? `, level ${r.level}` : '';
  return `<header class="top">
    ${v.wide ? '<span class="title">Sunhouse</span>' : ''}
    <button class="when" type="button" data-plan data-tip="season:${info.season}" aria-label="Year ${info.year}, ${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1} of ${info.seasonLength}. See all three years.">
      <span class="when__year">Year ${info.year} of 3${v.wide ? `, ${HOUSES[r.house].name}` : ''}${lvl}</span><span class="when__season">${v.wide ? season : short}</span>
    </button>
    ${v.wide || hides(v, 'year') ? '' : occasionHtml(r, false)}
    ${tagsInHeader(v) ? pageTags(r) : ''}${v.wide ? ribbons(v) : ''}
    <span class="top__btns">
      <button class="top__btn" type="button" data-deck-list aria-label="Your seed tin: ${r.deck.length} cards">Tin <b>${r.deck.length}</b></button>
      <button class="top__btn" type="button" data-help aria-label="How to play">?</button>
    </span>
  </header>`;
}

// ---- layers

// What the night brought (a Gale's damage, a new season), at the top of a choice.
const notes = (r: Run): string => (r.notes.length ? `<p class="sheet__note">${esc(r.notes.join(' '))}</p>` : '');

// The crops an occasion's goods come from, standing ripe as its print.
const CROPS_FOR: Record<string, string[]> = { grain: ['wheat', 'rye'], herbs: ['chamomile', 'sage'], blooms: ['sweetpea', 'poppy'] };
function occasionArt(o: OccasionOffer): string {
  const raw = (g: string): string => Object.keys(PROCESSED_FROM).find((x) => PROCESSED_FROM[x] === g) ?? g;
  const families = [...new Set(Object.keys(o.wants).map(raw))];
  const crops = families.length === 1 ? [...CROPS_FOR[families[0]], CROPS_FOR[families[0]][0]] : families.length === 2 ? families.flatMap((f) => CROPS_FOR[f]).slice(0, 3) : families.map((f) => CROPS_FOR[f][0]);
  return crops.map((c) => plantSvg(c, 99, true)).join('');
}

// What an occasion says of itself: what it wants, what the year is like, what it earns.
function occasionFacts(o: OccasionOffer, gets?: Set<Good>): string {
  const rule = YEAR_RULES[o.rule];
  // Before you take it on: a good that nothing you have can give yet.
  const none = gets ? (Object.keys(o.wants) as Good[]).filter((g) => !gets.has(g)).map((g) => GOOD_NAME[g]) : [];
  return `<span class="fact"><b>Wants</b><span class="fact__wants">${Object.entries(o.wants).map(([g, n]) => `<span class="want">${goodSvg(g as Good)}<b>${n}</b> ${esc(GOOD_NAME[g as Good])}</span>`).join('')}${none.length ? `<span class="cost">Nothing you grow now gives ${esc(none.join(' or '))}.</span>` : ''}</span></span>
    <span class="fact"><b>The year</b><span><strong>${esc(rule.name)}.</strong> ${esc(rule.text)}</span></span>
    <span class="fact"><b>${'state' in o && o.state === 'done' ? 'Earned' : 'Earns'}</b><span><strong>${o.bloom}${NB}Bloom.</strong>${o.prize ? ` <strong>${esc(PAGES[o.prize].name)}:</strong> ${esc(PAGES[o.prize].text)}` : ''}</span></span>`;
}

// Every choice here is for good, so a tap only picks and the button below takes.
const takeButton = (picked: number | null, name: (i: number) => string, ask: string): string => (picked === null
  ? `<button class="primary" type="button" disabled>${esc(ask)}</button>`
  : `<button class="primary" type="button" data-choose="${picked}">Take ${esc(name(picked).replace(/^The /, 'the '))}</button>`);

function choiceLayer(r: Run, picked: number | null): string {
  const choice = r.pending[0];
  if (!choice) return '';
  const post = today(r).season === 'gale'; // the choices a Gale's post brings
  if (choice.kind === 'occasion') {
    const gets = supply(r);
    return `<div class="layer"><div class="sheet sheet--choice sheet--occasion" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      ${notes(r)}<h1 id="choice-title">Year ${planYear(r)}: which occasion?</h1>
      <p>${post ? 'The post brings the village’s plans for next year. Take one on: from the Thaw you can set its goods aside.' : 'Take one on. Set its goods aside before the Gale to earn it.'}</p>
      <div class="invites">${choice.options.map((o, i) => `<button class="invite${picked === i ? ' is-picked' : ''}" type="button" data-pick="${i}" aria-pressed="${picked === i}">
        <span class="invite__art">${occasionArt(o)}</span><span class="invite__name">${esc(OCCASIONS[o.id].name)}</span><span class="invite__facts">${occasionFacts(o, gets)}</span></button>`).join('')}</div>
      <div class="sheet__btns">${takeButton(picked, (i) => OCCASIONS[choice.options[i].id].name, 'Tap one to pick it')}</div></div></div>`;
  }
  if (choice.kind === 'strain') {
    const base = CROPS[choice.crop];
    return `<div class="layer"><div class="sheet sheet--choice sheet--strain" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      <h1 id="choice-title">Your ${esc(base.name.toLowerCase())} is changing</h1>
      <p>You have picked it ${STRAIN_AT} times. Choose what all of it becomes, sown or still to sow.</p>
      <div class="choices choices--two">${choice.options.map((id, i) => {
    const as = { [choice.crop]: id };
    const strain = STRAINS[choice.crop].find((x) => x.id === id)!;
    const loses = strainLoses(choice.crop, strain).map((g) => GOOD_NAME[g]).join(' or ');
    return `<button class="card card--seed${picked === i ? ' is-picked' : ''}" type="button" data-pick="${i}" aria-pressed="${picked === i}"><span class="card__art">${plantSvg(choice.crop, 99, true)}<span class="becomes" aria-hidden="true">→</span>${plantSvg(choice.crop, 99, true, as)}</span>
        <span class="card__name">${esc(strain.name)}</span><span class="card__text">${esc(strain.text)}${loses ? ` <b class="cost">No more ${esc(loses)} from it.</b>` : ''}<small>${cardShort(CARDS[choice.crop], as)}</small></span></button>`;
  }).join('')}</div>
      <div class="sheet__btns">${takeButton(picked, (i) => STRAINS[choice.crop].find((x) => x.id === choice.options[i])!.name, 'Tap one to pick it')}</div></div></div>`;
  }
  const info = dayInfo(r.day);
  const packets = choice.options.map((id, i) => cardHtml(cardAs(id, r.strains, r.pages), { choice: i, picked: picked === i, strains: r.strains })).join('');
  return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
    ${notes(r)}<h1 id="choice-title">${post ? 'The Gale post: a seed catalogue' : `${SEASON_NAME[info.season]} seed draft`}</h1>
    <p>Pick one packet for your tin. It goes straight into your hand.${post ? ' What you sow now waits in the ground for the Thaw.' : ''}</p>
    <div class="choices">${packets}</div>
    <div class="sheet__btns"><button class="quiet" type="button" data-skip-draft>Leave them</button>${takeButton(picked, (i) => cardAs(choice.options[i], r.strains, r.pages).name, 'Tap one to pick it')}</div></div></div>`;
}

const cardPrint = (id: string, strains: Strains = {}): string => `<span class="print print--${CARDS[id].kind}">${CARDS[id].crop ? plantSvg(CARDS[id].crop as string, 99, true, strains) : toolSvg(id)}</span>`;

// The print at the head of an explanation, for the things that have one.
function sheetArt(key: string, r: Run): string {
  const [kind, value] = key.split(':');
  if (kind === 'card') return cardPrint(value, r.strains);
  if (kind === 'planter') { const crop = r.planters[Number(value)]?.crop; return crop ? cardPrint(crop, r.strains) : ''; }
  if (kind === 'page') return `<span class="print print--seed">${pageSvg(value)}</span>`;
  if (kind === 'regular') return `<span class="print">${portraitSvg(value as RegularId)}</span>`;
  if (kind === 'good') return `<span class="print print--paper">${goodSvg(value as Good)}</span>`;
  if (kind === 'weather') return `<span class="print print--paper">${weatherSvg(r.weather[Number(value)])}</span>`;
  return '';
}

function sheetLayer(v: View): string {
  const s = v.sheet;
  if (!s) return '';
  const kws = (s.keywords ?? []).map(([k, d]) => `<li><strong>${esc(k)}</strong>: ${esc(d)}</li>`).join('');
  const action = s.action ? `<button class="${s.back ? 'quiet' : 'primary'}" type="button" ${s.action}>${esc(s.actionLabel ?? 'OK')}</button>` : '';
  return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-sheet>
    <div class="sheet__head">${s.art ? sheetArt(s.art, v.run) : ''}<div><h1 id="sheet-title">${esc(s.title)}</h1><p>${esc(s.body)}</p></div></div>${kws ? `<ul class="kw">${kws}</ul>` : ''}
    <div class="sheet__btns">${action}<button class="${action && !s.back ? 'quiet' : 'primary'}" type="button" data-close>${esc(s.back ?? (action ? 'Not now' : 'Close'))}</button></div></div></div>`;
}

// The rules on one page, for whoever wants them all at once.
function rulesLayer(v: View): string {
  const r = v.run;
  const mine = settingsAt(r.house, r.level);
  const level = mine.length ? `<div class="rules__level"><h2>${esc(levelName(r.level))} in the ${esc(HOUSES[r.house].name.toLowerCase())}</h2><ul>${mine.map((set) => `<li><b>${esc(set.name)}.</b> ${esc(set.text)}</li>`).join('')}</ul><p>Level 1 is the glasshouse as it came. The level is picked on the glasshouses page.</p></div>` : '';
  return `<div class="layer" data-close-backdrop><div class="sheet sheet--rules" role="dialog" aria-modal="true" aria-labelledby="rules-title">
    <h1 id="rules-title">How to play</h1>
    ${level}
    <dl class="rules">${ruleLines(r).map(([k, d]) => `<div><dt>${esc(k)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <p>${v.finePointer ? 'Hover anything to read it, or click a gauge, a day or a planter.' : 'Hold anything to read it.'}</p>
    <div class="sheet__btns"><button class="quiet" type="button" data-coach-start>Show me round</button><button class="primary" type="button" data-close>Close</button></div></div></div>`;
}

function deckLayer(r: Run): string {
  const counts = new Map<string, number>();
  for (const id of r.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  const order = ['seed', 'practice', 'process'];
  const prints = [...counts.entries()].sort((a, b) => order.indexOf(CARDS[a[0]].kind) - order.indexOf(CARDS[b[0]].kind) || a[0].localeCompare(b[0]))
    .map(([id, n]) => `<li><button class="tin__card" type="button" data-tip="card:${id}" aria-label="${esc(`${n} × ${cardAs(id, r.strains).name}. ${cardAs(id, r.strains, r.pages).text}`)}">${cardPrint(id, r.strains)}${n > 1 ? `<span class="tin__count">×${n}</span>` : ''}<span class="tin__name">${esc(cardAs(id, r.strains).name)}</span></button></li>`).join('');
  return `<div class="layer" data-close-backdrop><div class="sheet sheet--tin" role="dialog" aria-modal="true" aria-labelledby="deck-title">
    <h1 id="deck-title">Your seed tin</h1><p>${plural(r.deck.length, 'card')}: ${r.draw.length} still to draw, ${r.discard.length} used. Pick one to read it.</p>
    <ul class="tin">${prints}</ul><div class="sheet__btns"><button class="primary" type="button" data-close>Close</button></div></div></div>`;
}

// Where the run is going: three years side by side, each with its occasion, its
// rule, how far Bloom should be and how hard its Gale lands.
function planLayer(r: Run): string {
  const now = dayInfo(r.day);
  const y0 = thisYear(r);
  const rows = Array.from({ length: YEARS }, (_, i) => {
    const y = r.years.find((x) => x.year === i + 1);
    const here = now.year === i + 1;
    const head = y ? esc(OCCASIONS[y.id].name) : here ? 'You choose an occasion on day 3' : 'Its occasions come by post in the Gale before';
    const state = y && !here && i + 1 < now.year ? `<span class="plan__state is-${y.state}">${YEAR_STATE[y.state]}</span>` : here ? `<span class="plan__state">${y && y.state !== 'open' ? `${YEAR_STATE[y.state]}. ` : ''}Now: ${SEASON_NAME[now.season]}</span>` : '';
    const gale = i < YEARS - 1 ? `Gale: Frost +${galeBase(r, i + 1)}, ${settingOn(r, 'bare') ? '' : 'and '}${galePerBlight(r)} per Blight${settingOn(r, 'bare') ? ` and ${BARE_FROST} per empty planter` : ''}.` : 'The third Gale ends the run.';
    const aim = i < YEARS - 1 ? `Aim for ${PACE[i]} Bloom by then.` : `${BLOOM_GOAL} Bloom before it arrives.`;
    const been = i + 1 < now.year;
    return `<li class="plan__year${here ? ' is-now' : ''}${been ? ' is-past' : ''}"><h2>Year ${i + 1}: ${head}${state}</h2>
      ${y && i + 1 >= now.year ? `<div class="plan__facts">${here && y.state === 'open' ? `<span class="plan__given">Set aside: ${chips(y.wants, y.given)}</span>` : ''}${occasionFacts(y)}</div>` : ''}
      <p>${been ? `${r.stats.bloomByYear[i]} Bloom that year.${y?.state === 'done' && y.prize ? ` <strong>${esc(PAGES[y.prize].name)}:</strong> ${esc(PAGES[y.prize].text)}` : ''}` : `${gale} ${aim}`}</p></li>`;
  }).join('');
  const give = y0 && Object.keys(giveable(r)).length ? '<button class="quiet" type="button" data-give>Set aside what you have</button>' : '';
  const house = HOUSES[r.house];
  const level = r.level > 1 ? `<p class="plan__level"><b>${esc(levelName(r.level))}</b> · ${settingsAt(r.house, r.level).map((x) => `<b>${esc(x.name)}</b>: ${esc(x.text)}`).join(' ')}</p>` : '';
  return `<div class="layer" data-close-backdrop><div class="sheet sheet--plan" role="dialog" aria-modal="true" aria-labelledby="plan-title">
    <h1 id="plan-title">Three years at the ${esc(house.name.toLowerCase())}</h1>
    <p>Bring Bloom to ${BLOOM_GOAL} before the third Gale arrives, and keep Frost under ${FROST_MAX}.${r.house === 'walled' ? '' : ` ${esc(house.rule)}`}</p>
    ${level}
    <ol class="plan">${rows}</ol><div class="sheet__btns">${give}<button class="primary" type="button" data-close>Close</button></div></div></div>`;
}

function coachLayer(v: View): string {
  if (v.coach === null) return '';
  const { step, at } = v.coach;
  const last = at === null || at === INTRO_STEPS.length - 1;
  // Top targets put the box low. The planters are scrolled to the top with the
  // box at the foot; the regulars are scrolled to the foot with the box on top
  // (the hand steps aside until its own step), so the box never hides its target.
  const place = ['bloom', 'frost', 'blight', 'year'].includes(step.target) ? ' coach--low'
    : ['garden', 'hedge'].includes(step.target) ? ' coach--foot' : step.target === 'village' ? ' coach--village' : '';
  return `<div class="coach${place}" role="dialog" aria-modal="true" aria-labelledby="coach-title">
    ${at === null ? '' : `<p class="coach__count caption">${at + 1} of ${INTRO_STEPS.length}</p>`}
    <h1 id="coach-title">${esc(step.title)}</h1><p>${esc(inRun(step.body, v.run))}</p>
    <div class="coach__btns">
      ${at === null ? '' : '<button class="quiet" type="button" data-coach-skip>Skip</button>'}
      ${at ? '<button class="quiet" type="button" data-coach-back>Back</button>' : ''}
      <button class="primary" type="button" data-coach-next>${at === null ? 'Got it' : last ? 'Start gardening' : 'Next'}</button>
    </div></div>`;
}

// One line per regular: how many orders they took, and which produce they were for.
function regularTally(r: Run, id: RegularId): string {
  const info = REGULAR_INFO[id];
  const who = `<span class="tally-row__who">${esc(info.name)}, ${esc(info.title)}</span>`;
  const t = r.stats.deliveredTo[id];
  if (!t.count) return `<li class="tally-row is-none">${who}<span class="tally-row__count">no orders</span></li>`;
  const goods = GOODS.filter((g) => (t.goods[g] ?? 0) > 0).map((g) => esc(counted(t.goods[g] ?? 0, GOOD_NAME[g], NB))).join(' · ');
  return `<li class="tally-row">${who}<span class="tally-row__count">${plural(t.count, 'order')}</span><span class="tally-row__goods">${goods}</span></li>`;
}

// Bloom by year: one pressed column a year, the bar as tall as the Bloom
// banked and a broken Frost line across it. Both axes run full-height = the
// whole ribbon (Bloom 120, Frost 30), so the marks read against each other.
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
        <span class="year__mark" style="bottom:${bar.toFixed(1)}%">${pressedFlowerSvg()}</span>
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

// The glasshouse as the run left it: its last sky, its frost and what stood in it.
function lastPlate(r: Run): string {
  const w = 504, h = 132;
  const plants = r.planters.map((p) => `<span>${p.crop ? plantSvg(p.crop, p.growth, isRipe(r, p), r.strains) : ''}</span>`).join('');
  return `<div class="last">${glasshouse(w, h, r.weather[r.day], r.frost / FROST_MAX, 'last', 13, 0, r.house)}<div class="last__bench">${plants}</div></div>`;
}

// What a win opened, or what is still to win.
function nextHouse(r: Run, best: Best): string {
  const left = HOUSE_IDS.filter((id) => !winsOf(best).includes(id));
  if (!left.length) return 'Every glasshouse is in flower. Each one opens a harder setting now.';
  const open = left.filter((id) => isOpen(id, best));
  return `${HOUSES[r.house].name} is won. ${open.length ? `Next: ${open.map((id) => HOUSES[id].name).join(' or ')}.` : ''}`.trim();
}

function endLayer(v: View): string {
  const r = v.run;
  const won = v.screen === 'won';
  const info = dayInfo(r.day);
  const kept = r.years.filter((y) => y.state === 'done').map((y) => OCCASIONS[y.id].name);
  const strains = Object.keys(r.strains).map((c) => cropAs(c, r.strains).name);
  const lines = [
    kept.length ? `Occasions kept: ${kept.join(', ')}` : 'No occasion kept',
    strains.length ? `Grown into: ${strains.join(', ')}` : 'No crop changed its strain',
    `${plural(r.stats.withered + r.stats.rotted, 'crop')} lost to Gales, ${plural(r.stats.spoiled, 'fresh good')} spoiled`,
  ].map((l) => `<li>${esc(l)}</li>`).join('');
  return `<div class="layer"><div class="sheet sheet--end" role="dialog" aria-modal="true" aria-labelledby="end-title">
    <div class="sheet__body">${lastPlate(r)}<h1 id="end-title">${won ? 'The village is in flower' : 'The sunhouse sleeps'}</h1>
    <p>${won ? `Bloom reached ${BLOOM_GOAL} in year${NB}${info.year}, ${SEASON_NAME[info.season]}.` : esc(r.notes[r.notes.length - 1] ?? 'Frost reached the glass.')}</p>
    ${won ? '' : `<p class="end__score">Bloom reached <b>${r.bloom}</b> of ${BLOOM_GOAL}: ${BLOOM_GOAL - r.bloom}${NB}short.</p>`}
    ${endSummary(r)}
    <ul class="kw">${lines}</ul>
    ${won ? `<p class="end__next">${esc(nextHouse(r, v.best ?? {}))}</p>` : ''}
    ${won && r.level < topLevel(r.house) ? `<p class="end__next">${levelName(r.level + 1)} adds one rule: ${esc(levelNews(r.house, r.level + 1))}</p>` : ''}
    </div>
    <div class="sheet__btns"><button class="quiet" type="button" data-houses>The glasshouses</button><button class="primary" type="button" data-restart>${won ? (r.level < topLevel(r.house) ? `Try level ${r.level + 1}` : 'Play it again') : 'Try again'}</button></div></div></div>`;
}

// The first page: the plate on a sunny day with every crop ripe, seen from the
// glasshouse you have picked, and the four of them to pick from below it.
function startScreen(v: View): string {
  const [w, h] = v.plate ?? (v.wide ? [1280, 360] : [390, 300]);
  const best = v.best ?? {};
  const wins = winsOf(best);
  const at = v.house ?? 'walled';
  const house = HOUSES[at];
  // What the glasshouse opens at, and the level the player has picked to play.
  const opens = levelFor(at, best);
  const level = Math.min(Math.max(1, v.level ?? opens), opens);
  // The page tells the newest rule; the rest are one press away (levelSheet).
  const rules = settingsAt(at, level);
  const news = rules[rules.length - 1];
  const crops = ['wheat', 'chamomile', 'poppy', 'lavender', 'sweetpea', 'marigold', 'sage', 'rye'];
  const cols = w < 760 ? 4 : 8; // no planters where the plate is only a strip of sky
  const row = h - 30;
  const art = Math.round(Math.min(row - 60, (w / cols) * 1.6));
  const beds = crops.slice(0, cols).map((id) => `<span class="bed is-ripe"><span class="bed__art">${plantSvg(id, 99, true)}</span><span class="bed__box"><span class="bed__name">${CROPS[id].name}</span></span></span>`).join('');
  const picks = HOUSE_IDS.map((id, i) => {
    const open = isOpen(id, best);
    const need = HOUSES[id].needs - wins.length;
    const state = wins.includes(id) ? `Level ${levelFor(id, best)} · best ${best[id]}` : open ? ['First', 'Hard', 'Harder', 'Hardest'][i] : `Win ${need} more`;
    return `<button class="pick${id === at ? ' is-picked' : ''}${wins.includes(id) ? ' is-won' : ''}" type="button" data-house="${id}"${open ? '' : ' disabled'}${id === at ? ' aria-current="true"' : ''}><span class="pick__name">${HOUSES[id].name}</span><span class="pick__state">${state}</span></button>`;
  }).join('');
  const s = v.saved;
  const carry = s ? `<button class="primary" type="button" data-carry-on>Carry on: ${HOUSES[s.house].name}, year ${dayInfo(s.day).year}</button>` : '';
  // The rules sheet over this page is a dialog, so the page behind it is inert.
  return `<main class="start${wins.length ? ' start--levels' : ''}"${v.sheet ? ' inert' : ''}>
    <div class="start__art" style="height:${h}px;--art:${art}px;--row:${row}px;--cols:${cols}">${glasshouse(w, Math.max(h, 120), 'sun', 0, 'sky', cols === 8 ? 58 : 13, 0, at)}${h >= 120 ? `<div class="start__bench" aria-hidden="true">${beds}</div>` : ''}</div>
    <h1 class="start__title">Sunhouse</h1>
    <p class="start__lede">Three years in a glasshouse. Grow for the village and keep the Frost off the glass.</p>
    <div class="picks" role="group" aria-label="Which glasshouse?">${picks}</div>
    ${opens > 1 ? `<div class="levels" role="group" aria-label="Which level?"><span class="levels__word" aria-hidden="true">Level</span>${levelsOpen(at, best[at] ?? 0).map((n) => `<button class="level${n === level ? ' is-picked' : ''}" type="button" data-level="${n}" aria-pressed="${n === level}" aria-label="Level ${n}"><span class="level__word">Level&nbsp;</span>${n}</button>`).join('')}</div>` : ''}
    <p class="start__rule">${esc(house.line)}${at !== 'walled' || level === 1 ? ` <b>${esc(house.rule)}</b>` : ''}</p>
    ${news ? `<p class="start__new"><b>${esc(news.name)}.</b> ${esc(news.text)}</p>` : ''}
    ${rules.length > 1 ? `<button class="quiet start__all" type="button" data-level-rules>Read all ${rules.length} rules of level ${level}</button>` : ''}
    <div class="start__btns${carry ? ' start__btns--two' : ''}">${carry}<button class="${carry ? 'quiet' : 'primary'}" type="button" data-start>${carry ? 'Start afresh here' : 'Open the journal'}</button></div>
  </main>`;
}

export function renderShell(v: View): string {
  if (v.screen === 'start') return startScreen(v) + sheetLayer(v);
  const r = v.run;
  const layers = (v.screen === 'won' || v.screen === 'lost') ? endLayer(v)
    : v.coach !== null ? coachLayer(v)
      : r.pending.length ? choiceLayer(r, v.picked) : v.rulesOpen ? rulesLayer(v) : v.deckOpen ? deckLayer(r) : v.planOpen ? planLayer(r) : '';
  // Desktop: one page, the hand under the garden and the village its full height.
  // Phone: the header and the hand hold still, and the page scrolls between them.
  const table = v.wide
    ? `${header(v)}<main class="page" data-scroll><div class="page__col">${almanacStrip(v)}${garden(v)}${handArea(v)}</div>${village(v)}</main>`
    : `${header(v)}<main class="page" data-scroll>${ribbons(v)}${almanacStrip(v)}${garden(v)}${village(v)}</main>${handArea(v)}`;
  // What lies under a dialog is inert, so Tab and a stray press stay in the dialog.
  const over = sheetLayer(v);
  return `<div class="table${v.wide ? ' table--wide' : ''}"${layers || over ? ' inert' : ''}>${table}</div>${over && layers ? `<div inert>${layers}</div>` : layers}${over}`;
}
