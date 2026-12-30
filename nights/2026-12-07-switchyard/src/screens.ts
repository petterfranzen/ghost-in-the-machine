// The pages between yards: the depot where a shift starts, the tickets and promotions
// you choose from, and the end of a shift. They show what shift.ts says and hand every
// choice back to main.ts; nothing here decides a rule.

import { MACHINES, MACHINE_ORDER, SHED_CONDITION } from './config.ts';
import { CREW_HABITS, RANKS, progress, rankOf } from './crews.ts';
import { GRADES, TOP_GRADE, rulesOf } from './grades.ts';
import { LAST, LEVERS, LINES, before, earned, leversOf, lockedBy, putBack, throwLever, toNext } from './levers.ts';
import { EDGE, machinePicture, scenePicture, yardMap } from './pictures.ts';
import { LEGS, engineWord, goesWith, promotions, shedsAt } from './shift.ts';
import { CLASS_NAMES, UPGRADES } from './upgrades.ts';
import { YARDS } from './yards.ts';
import type { Lever } from './levers.ts';
import type { Promotion, Shift } from './shift.ts';
import type { MachineKey } from './types.ts';

export const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

/** A node with a class, some words, and children. */
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  n.append(...children);
  return n;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number>, ...children: Node[]): SVGElement {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...children);
  return n;
}

/** The plural a crew goes by. */
export const CREW: Record<MachineKey, string> = { shoe: 'Drag shoes', crane: 'Cranes', brake: 'Brakes', caps: 'Rail caps' };

// ---- the line: six stations on one track

/** How the shift stands, as a stretch of line with a station for each yard. */
export function lineMap(shift: Shift | null, lost = false): HTMLElement {
  const n = LEGS.length;
  const held = !shift ? 0 : shift.stage === 'won' ? n : shift.leg;
  const box = node('ol', 'line');
  const said = !shift ? `${n} yards` : shift.stage === 'won' ? `All ${n} yards held` : `${held} of ${n} yards held`;
  box.setAttribute('aria-label', said);
  for (let i = 0; i < n; i += 1) {
    const here = shift !== null && i === held;
    const stop = node('li', `line__stop${i < held ? ' is-held' : ''}${here ? (lost ? ' is-lost' : ' is-here') : ''}`);
    // The order is not told before a shift starts: it is dealt.
    const name = shift ? YARDS[shift.order[i]].name : '';
    stop.append(node('span', 'line__lamp', i < held ? '\u2713' : lost && here ? '\u00d7' : String(i + 1)), node('span', 'line__name', name));
    stop.setAttribute('aria-label', `Yard ${i + 1}${name ? `, ${name}` : ''}${i < held ? ', held' : here ? (lost ? ', lost' : ', next') : ''}`);
    if (here) stop.setAttribute('aria-current', 'step');
    box.append(stop);
  }
  return box;
}

// ---- tickets

interface Ticket {
  key: string;
  /** The strip along its head. */
  head: [string, string];
  tone: string;
  name: string;
  text: string;
  but?: string;
  with?: string;
}

const upgradeTicket = (shift: Shift, key: string): Ticket => {
  const u = UPGRADES[key];
  const goes = goesWith(shift, key).map((k) => UPGRADES[k].name);
  return {
    key, head: [CLASS_NAMES[u.class], u.kind ? MACHINES[u.kind].name : 'Whole yard'], tone: `class-${u.class}`, name: u.name, text: u.text, but: u.but,
    with: goes.length > 0 ? `Goes with ${goes.slice(0, 2).join(' and ')}` : undefined,
  };
};

const habitTicket = (p: Promotion, key: string): Ticket => {
  const h = CREW_HABITS[key];
  return { key, head: [RANKS[p.rank], MACHINES[p.kind].name], tone: `crew-${p.kind}`, name: h.name, text: h.text };
};

let picked: string | null = null;

function ticket(t: Ticket, choose: (key: string) => void, take: () => void): HTMLButtonElement {
  const button = node('button', `ticket ticket--${t.tone}`);
  button.type = 'button';
  button.dataset.key = t.key;
  button.setAttribute('role', 'radio');
  const card = node('span', 'ticket__card');
  const head = node('span', 'ticket__head', '', node('span', '', t.head[0]), node('span', '', t.head[1]));
  const words = node('span', 'ticket__words', '', node('b', 'ticket__name', t.name), node('span', 'ticket__text', t.text));
  if (t.but) words.append(node('span', 'ticket__but', t.but));
  if (t.with) words.append(node('span', 'ticket__with', t.with));
  card.append(head, scenePicture(t.key), words);
  button.append(card);
  button.addEventListener('click', () => choose(t.key));
  button.addEventListener('dblclick', take);
  return button;
}

export interface Choices {
  promote: (key: string) => void;
  take: (key: string) => void;
  reroll: () => void;
}

/** What the choosing page says about the yard behind you. */
export interface Behind {
  sheds: number;
  /** What they held when whole. */
  full: number;
}

export function paintChoices(shift: Shift, behind: Behind | null, on: Choices): void {
  const [promotion] = promotions(shift);
  const hard = shift.grade > 0;
  const next = YARDS[shift.order[shift.leg]];
  const last = YARDS[shift.order[shift.leg - 1]];
  picked = null;
  el('#between-title').textContent = `Yard ${shift.leg} is held`;
  const mended = !behind || behind.sheds >= behind.full ? '' : hard ? ` A third of what they lost is mended: ${shedsAt(shift)} for the next one.` : shedsAt(shift) >= SHED_CONDITION ? ' They are whole again in the next one.' : ` They are mended to ${shedsAt(shift)} for the next one.`;
  el('#between-note').textContent = !behind ? '' : `${last.name}, with ${behind.sheds >= behind.full ? 'the sheds untouched' : `${behind.sheds} of the sheds left`}.${mended}`;
  el('#between-line').replaceChildren(lineMap(shift));

  const more = promotions(shift).length;
  el('#between-ask').textContent = promotion ? `Your ${CREW[promotion.kind].toLowerCase()} crew are ${RANKS[promotion.rank].toLowerCase()} now` : 'Take one ticket for the rest of the shift';
  const aside = document.createElement('span');
  aside.className = 'between__idea';
  aside.textContent = promotion ? '' : ` ${next.idea}`;
  el('#between-step').replaceChildren(promotion ? `Choose what they are known for${more > 1 ? `. ${more - 1} more to come` : ''}` : `Next: ${next.name}.${engineWord(shift.leg, shift.order[shift.leg])}${hard ? ` Sheds start at ${shedsAt(shift)}.` : ''}`, aside);
  const list = promotion ? promotion.options.map((h) => habitTicket(promotion, h.key)) : shift.offer.map((k) => upgradeTicket(shift, k));
  const take = el<HTMLButtonElement>('#between-take');
  const reroll = el<HTMLButtonElement>('#between-reroll');
  const go = (): void => {
    if (!picked) return;
    if (promotion) on.promote(picked);
    else on.take(picked);
  };
  const paint = (): void => {
    for (const b of tickets) {
      const sel = b.dataset.key === picked;
      b.setAttribute('aria-checked', String(sel));
      b.tabIndex = sel || (!picked && b === tickets[0]) ? 0 : -1;
    }
    take.disabled = !picked;
    const name = picked ? (promotion ? CREW_HABITS[picked].name : UPGRADES[picked].name) : '';
    take.textContent = !picked ? (promotion ? 'Choose one of the two' : 'Choose a ticket') : promotion ? `Take ${name}` : `Take it to ${next.name}`;
  };
  const tickets = list.map((t) => ticket(t, (key) => { picked = key; paint(); }, go));
  const row = el('#between-tickets');
  row.replaceChildren(...tickets);
  row.classList.toggle('tickets--two', list.length === 2);
  row.setAttribute('aria-labelledby', 'between-ask');
  row.onkeydown = (event) => {
    const at = tickets.indexOf(document.activeElement as HTMLButtonElement);
    const by = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
    if (by && at >= 0) {
      event.preventDefault();
      const to = tickets[(at + by + tickets.length) % tickets.length];
      picked = to.dataset.key ?? null;
      paint();
      to.focus();
    } else if (event.key === 'Enter' && at >= 0 && picked === tickets[at].dataset.key) {
      // Enter on the one already picked takes it.
      event.preventDefault();
      go();
    }
  };
  reroll.hidden = Boolean(promotion);
  reroll.disabled = shift.rerolls === 0;
  reroll.textContent = shift.rerolls === 0 ? 'No more deals' : shift.rerolls > 1 ? `Deal again \u00b7 ${shift.rerolls}` : 'Deal again, once';
  reroll.onclick = on.reroll;
  take.onclick = go;
  paint();
  tickets[0].focus({ preventScroll: true });
}

// ---- the kit and the crews, for the ledger and the end of a shift

/** Every ticket and habit of a shift, each with what it does. */
export function kitList(shift: Shift): HTMLElement {
  const list = node('ul', 'kit');
  for (const key of [...shift.picks, ...shift.habits]) {
    const u = UPGRADES[key] ?? CREW_HABITS[key];
    if (!u) continue;
    const item = node('li', 'kit__item', '', scenePicture(key, 96));
    item.append(node('b', '', u.name), node('span', '', 'but' in u && u.but ? `${u.text} ${u.but}` : u.text));
    list.append(item);
  }
  return list;
}

/** Each crew, its rank, and how far it is to the next. */
export function crewList(shift: Shift, learned: Record<MachineKey, number> = shift.learned): DocumentFragment {
  const list = node('ul', 'crews');
  for (const kind of MACHINE_ORDER) {
    const rank = rankOf(learned[kind]);
    const bar = node('span', 'crews__bar');
    const fill = node('span', 'crews__fill');
    fill.style.transform = `scaleX(${progress(learned[kind]).toFixed(3)})`;
    fill.style.background = EDGE[kind];
    bar.append(fill);
    const item = node('li', 'crews__one', '', machinePicture(kind, 44), node('b', '', CREW[kind]), node('span', 'crews__rank', RANKS[rank]), bar);
    list.append(item);
  }
  const both = document.createDocumentFragment();
  both.append(list, node('p', 'crews__how', 'Crews learn from the wagons their machines help to wreck. As fitters and as masters you choose what they are known for. Once they are foremen, the first machine of their kind in each new yard is built at mark 2.'));
  return both;
}

/** A lever of the frame: upright, or thrown over. */
function leverPicture(thrown: boolean): SVGElement {
  return svg('svg', { viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true', class: `handle${thrown ? ' is-thrown' : ''}` },
    svg('path', { class: 'handle__arm', d: 'M12 19V5' }), svg('circle', { class: 'handle__knob', cx: 12, cy: 5, r: 3 }), svg('path', { class: 'handle__foot', d: 'M5 20h14' }));
}

const wordsOn = (l: Lever): string => (l.but ? `${l.text} ${l.but}` : l.text);

/** The levers a shift is played with. */
export function leverList(keys: string[]): HTMLElement {
  return node('ul', 'levers', '', ...keys.map((k) => node('li', '', '', leverPicture(true), node('b', '', LEVERS[k].name), node('span', '', wordsOn(LEVERS[k])))));
}

/** A grade, and every rule that is in force on it. */
function gradeSay(grade: number): Node[] {
  const rules = rulesOf(grade);
  if (rules.length === 0) return [node('p', '', '', node('b', '', GRADES[grade].name), '. The plain shift. The sheds are whole again in every yard.')];
  if (rules.length === 1) return [node('p', '', '', node('b', '', GRADES[grade].name), `. ${rules[0].rule}`)];
  return [node('p', '', '', node('b', '', GRADES[grade].name), ', which asks:'), node('ul', '', '', ...rules.map((g) => node('li', '', g.rule)))];
}

/** The same for the ledger. */
export function gradeList(grade: number): HTMLElement {
  return node('div', 'grades__say', '', ...gradeSay(grade));
}

export interface EndPage {
  /** The grade this win opened, or null. */
  opened: number | null;
  /** The grade the button starts. */
  next: number;
  /** What the end of this shift did for the lever frame, in words. */
  levers: string;
  /** What broke through, in a sentence or two; nothing for a win. */
  lost: string[];
  shift: Shift;
  /** Waves cleared in the yard where it ended. */
  record: boolean;
  worker: { name: string; text: string; pic: HTMLCanvasElement } | null;
}

export function paintEnd({ shift, record, worker, levers, lost, opened, next }: EndPage): void {
  const won = shift.stage === 'won';
  const here = YARDS[shift.order[shift.leg]].name;
  el('#end').classList.toggle('is-won', won);
  el('#end-title').textContent = won ? 'The whole line is held' : `The sheds are full at ${here}`;
  const waves = `${shift.waves} ${shift.waves === 1 ? 'wave' : 'waves'} cleared`;
  const yards = won ? `All ${LEGS.length} yards held` : `${shift.leg} of ${LEGS.length} yards held`;
  const { name } = GRADES[shift.grade];
  el('#end-note').textContent = `${name}. ${yards}, ${waves}.${record ? ' Your furthest yet.' : ''}`;
  const why = el('#end-why');
  why.hidden = won;
  why.replaceChildren(...lost.map((line) => node('p', '', line)));
  el('#end-grade').replaceChildren(...(opened !== null ? [node('p', '', '', node('b', '', `You opened the ${GRADES[opened].name}.`), ` It adds one rule. ${GRADES[opened].rule}`)]
    : won && shift.grade === TOP_GRADE ? [node('p', '', '', node('b', '', `The ${name} is the hardest there is,`), ' and you held it.')]
      : shift.grade > 0 ? gradeSay(shift.grade) : []));
  el('#end-again').textContent = next > 0 || shift.grade > 0 ? `Start a ${GRADES[next].name}` : 'Start a new shift';
  el('#end-line').replaceChildren(lineMap(shift, !won));
  el('#end-levers-say').textContent = levers;
  el('#end-crews').replaceChildren(crewList(shift));
  const kit = kitList(shift);
  el('#end-kit').replaceChildren(shift.picks.length + shift.habits.length > 0 ? kit : node('p', 'panel__p', 'No tickets yet. The first comes when a yard is held.'),
    ...(shift.levers.length > 0 ? [node('h3', 'panel__h', 'Levers thrown'), leverList(shift.levers)] : []));
  const work = el('#end-worker');
  work.hidden = el('#end-worker-h').hidden = !worker;
  if (worker) work.replaceChildren(worker.pic, node('b', '', worker.name), node('span', '', worker.text));
}

// ---- the depot

export interface DepotPage {
  shift: Shift | null;
  shifts: number;
  wins: number;
  furthest: number;
  yards: number;
  levers: string[];
  /** The hardest grade that is open, and the one chosen. */
  opened: number;
  grade: number;
  choose: (grade: number) => void;
  /** A single yard is being played: starting a shift ends it. */
  busy: boolean;
}

/** One grade to choose: a radio button with its name as the label. */
function gradeChoice(i: number, name: string, open: boolean, on: boolean, choose: (grade: number) => void): HTMLElement {
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'grade', value: String(i), checked: on, disabled: !open });
  input.addEventListener('change', () => choose(i));
  return node('label', 'grade', '', input, node('span', '', name, ...(open ? [] : [node('small', '', `Win a ${GRADES[i - 1].name}`)])));
}

export function paintDepot({ shift, shifts, wins, furthest, yards, levers, busy, opened, grade, choose }: DepotPage): void {
  const yard = shift ? shift.order[shift.leg] : 'hairpin';
  const hero = yardMap(yard, true, 1.3);
  hero.className = 'depot__view';
  el('#depot-view').replaceChildren(hero);
  el('#depot-line').replaceChildren(lineMap(shift));
  el('#depot-go').textContent = shift ? `Carry on in yard ${shift.leg + 1}` : opened > 0 ? `Start a ${GRADES[grade].name}` : shifts > 0 ? 'Start a new shift' : 'Start your first shift';
  el('#depot-say').textContent = shift
    ? `Next is ${YARDS[yard].name}. ${shift.stage === 'choose' ? 'A ticket is waiting for you first.' : 'The yard starts from its first wave.'}`
    : `Hold ${LEGS.length} yards in a row, five waves in each. Take a ticket after every yard, and your crews learn as they work.`;
  const picker = el('#depot-grades');
  picker.hidden = Boolean(shift) || opened === 0;
  picker.querySelectorAll('label').forEach((n) => n.remove());
  if (!picker.hidden) picker.append(...GRADES.map(({ name }, i) => gradeChoice(i, name, i <= opened, i === grade, choose)));
  el('#depot-rules').replaceChildren(...(opened > 0 || (shift && shift.grade > 0) ? gradeSay(shift ? shift.grade : grade) : []));
  el('#depot-drop').hidden = !shift;
  const free = earned(yards) - levers.length;
  el('#depot-levers').textContent = free > 0 ? `${free} to throw` : levers.length > 0 ? `${levers.length} thrown` : 'Earned by holding yards';
  el('#depot-frame').classList.toggle('has-free', free > 0);
  const best = shifts === 0 ? '' : `${shifts} ${shifts === 1 ? 'shift' : 'shifts'}, ${wins} won. Furthest: ${furthest} of ${LEGS.length * 5} waves.${opened === 0 ? ` Win one to open the ${GRADES[1].name}, which is harder.` : ''}`;
  el('#depot-best').textContent = best;
  el('#depot-note').textContent = busy ? 'Going to another yard ends the one you are in.' : 'As many waves as you can, with nothing carried over. Each yard keeps its own best.';
}


// ---- the lever frame

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What is thrown, what is free, and how far it is to the next lever. */
export function leversSay(yards: number, thrown: number): string {
  const free = earned(yards) - thrown;
  const next = toNext(yards);
  const more = next === null ? 'You have every lever there is to earn.' : `Hold ${plural(next, next === yards ? 'yard' : 'more yard')} in shifts for ${earned(yards) === 0 ? 'your first' : 'the next'}.`;
  return `${free > 0 ? `${plural(free, 'lever')} to throw. ` : earned(yards) > 0 ? `All ${earned(yards)} thrown. ` : ''}${more}`;
}

export interface FramePage {
  yards: number;
  levers: string[];
  /** A shift is under way, and keeps the levers it began with. */
  going: boolean;
}

let looking = LINES[0] ? leversOf(LINES[0].key)[0].key : '';

/** Where a lever stands in the drawing of its line, 100 by 100 for each step. */
const spot = (l: Lever): [number, number] => [l.at * 100 + 50, l.at === 1 ? (l.track === 0 ? 25 : 75) : 50];

export function paintFrame({ yards, levers, going }: FramePage, change: (levers: string[]) => void): void {
  const most = earned(yards);
  el('#frame-note').textContent = `${leversSay(yards, levers.length)}${going ? ' The shift under way keeps the levers it began with.' : ''}`;
  const cells: HTMLButtonElement[] = [];
  const paintWords = (): void => {
    for (const c of cells) c.toggleAttribute('data-looking', c.dataset.key === looking);
    const l = LEVERS[looking];
    const on = levers.includes(looking);
    const lock = on ? null : lockedBy(levers, looking, most);
    const after = on ? putBack(levers, looking) : throwLever(levers, looking, most);
    const along = levers.filter((k) => k !== looking && on && !after.includes(k)).map((k) => LEVERS[k].name);
    const words = el('#frame-words');
    words.replaceChildren(node('b', '', l.name), node('span', '', l.text));
    if (l.but) words.append(node('span', 'frame__but', l.but));
    if (l.bars) words.append(node('span', 'frame__lock', `Not dealt beside it: ${l.bars.map((k) => UPGRADES[k].name).join(', ')}.`));
    if (lock) words.append(node('span', 'frame__lock', lock));
    if (along.length > 0) words.append(node('span', 'frame__lock', `${along.join(' and ')} ${along.length === 1 ? 'goes' : 'go'} back with it.`));
    const button = el<HTMLButtonElement>('#frame-throw');
    button.textContent = on ? 'Put it back' : 'Throw it';
    button.disabled = lock !== null;
    button.onclick = () => change(after);
  };
  el('#frame-lines').replaceChildren(...LINES.map((line) => {
    const list = leversOf(line.key);
    const rails = list.flatMap((l) => before(l).map((b) => {
      const [x1, y1] = spot(b);
      const [x2, y2] = spot(l);
      return { lit: levers.includes(b.key) && levers.includes(l.key), d: `M${x1} ${y1}L${x2} ${y2}` };
    })).sort((a, b) => Number(a.lit) - Number(b.lit));
    const track = svg('svg', { viewBox: '0 0 400 100', preserveAspectRatio: 'none', class: 'frame__track', 'aria-hidden': 'true' },
      ...rails.map((r) => svg('path', { d: r.d, class: r.lit ? 'is-lit' : '' })));
    const grid = node('div', 'frame__grid');
    grid.append(track, ...list.map((l) => {
      const on = levers.includes(l.key);
      const lock = on ? null : lockedBy(levers, l.key, most);
      const cell = node('button', `lever${on ? ' is-thrown' : lock ? ' is-locked' : ''}${l.at === LAST ? ' lever--last' : ''}`, '', leverPicture(on), node('span', '', l.name));
      cell.type = 'button';
      cell.dataset.key = l.key;
      cell.style.gridColumn = String(l.at + 1);
      cell.style.gridRow = l.at === 1 ? String(l.track + 1) : '1 / 3';
      cell.setAttribute('aria-label', `${l.name}, ${on ? 'thrown' : lock ? 'locked' : 'can be thrown'}`);
      cell.addEventListener('click', () => { looking = l.key; paintWords(); });
      cells.push(cell);
      return cell;
    }));
    const box = node('section', `frame__line frame__line--${line.key}`, '', node('h3', 'frame__h', line.name), node('p', 'frame__idea', line.idea), grid);
    return box;
  }));
  const clear = el<HTMLButtonElement>('#frame-clear');
  clear.disabled = levers.length === 0;
  clear.onclick = () => change([]);
  paintWords();
}
