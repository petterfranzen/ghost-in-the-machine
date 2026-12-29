// What a first run explains, and when. Four short steps on the first morning:
// the goal, the clock, the planters and the hand. Every other part of the page
// waits until it starts to matter, then shows itself with one short note. What
// has been shown is remembered in localStorage when the browser allows it;
// every storage call is wrapped, so a private window, a blocked storage or a
// throwing accessor just means it shows again next time.
import { daysToGale, FORECAST_DAYS } from './calendar.ts';
import { canTrade, today, thisYear } from './garden.ts';
import type { Run } from './garden.ts';
import { canFill } from './orders.ts';

export const INTRO_KEY = 'sunhouse.intro.v5';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface IntroStep {
  target: string; // the data-coach value of the element to point at
  title: string;
  body: string;
}

export const INTRO_STEPS: IntroStep[] = [
  { target: 'bloom', title: 'Bloom: the goal', body: 'The village’s goodwill. Grow crops, fill orders and deliver them. Fill this bar before the third Gale comes and you win.' },
  { target: 'frost', title: 'Frost: the clock', body: 'It rises every day and leaps when a Gale comes. Each Bloom you earn pushes it back 1. If it fills, the run is lost.' },
  { target: 'garden', title: 'Your planters', body: 'Crops grow each evening with the weather above. The yellow rim means ripe: tap it to pick it.' },
  { target: 'hand', title: 'Two plays a day', body: 'Tap a card, then a planter. Hold a card to read it. What you do not play is put away tonight, and you draw five new cards tomorrow.' },
];

// The parts of the page that come later. `hides` parts are not drawn until then;
// a part without words just appears.
export interface Part {
  id: string;
  when: (run: Run) => boolean;
  hides: boolean;
  step?: IntroStep;
}
const canFillOne = (run: Run): boolean => canTrade(run) && Object.values(run.offers).flat().some((o) => canFill(run.larder, o.wants));
export const PARTS: Part[] = [
  { id: 'village', hides: false, when: canFillOne,
    step: { target: 'village', title: 'An order you can fill', body: 'Tap it and it waits in your basket. The walk to deliver takes a play, however many you carry. Fresh goods spoil when a Gale comes; filled orders keep.' } },
  { id: 'second', hides: true, when: (run) => run.stats.delivered + run.held.length > 0 || canFillOne(run) },
  { id: 'year', hides: true, when: (run) => thisYear(run) !== null,
    step: { target: 'year', title: 'The year’s occasion', body: 'It wants these goods before the Gale. Tap here to set aside what you have: it takes no play.' } },
  { id: 'blight', hides: true, when: (run) => run.blight > 0,
    step: { target: 'blight', title: 'Blight: the catch', body: 'Every delivery adds 1. Above 2 it shrinks your harvests, and all of it makes the Gale worse. It fades a little each season.' } },
  { id: 'stove', hides: true, when: (run) => run.frost >= 6 },
  { id: 'hedge', hides: true, when: (run) => run.stats.delivered > 0 && run.walkedDay < run.day,
    step: { target: 'hedge', title: 'The hedge', body: 'Its wildlife adds 1 to every harvest. You can clear it for one more planter on rich ground, but the wildlife goes and some Blight stays for good.' } },
  { id: 'gale', hides: false, when: (run) => today(run).season === 'summer' && daysToGale(run.day) < FORECAST_DAYS,
    step: { target: 'frost', title: 'A Gale is coming', body: 'The striped part is where Frost will stand when it has passed. As it lands, ripe crops rot and fresh goods spoil. Dried, milled and pressed goods keep.' } },
];

// What a new player does not see yet.
export const hiddenParts = (run: Run, seen: string[]): string[] =>
  PARTS.filter((p) => p.hides && !seen.includes(p.id) && !p.when(run)).map((p) => p.id);
// The parts whose moment has come.
export const newParts = (run: Run, seen: string[]): Part[] => PARTS.filter((p) => !seen.includes(p.id) && p.when(run));

// Returns null when the page may not touch storage at all.
export function getStorage(source: () => StorageLike | null | undefined): StorageLike | null {
  try {
    return source() ?? null;
  } catch {
    return null;
  }
}

// What this player has been shown: 'start' for the first four steps, 'quiet' if
// they skipped them (the parts still appear one by one, without notes), and the
// id of every part since.
export function loadSeen(storage: StorageLike | null): string[] {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(INTRO_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// True when it was remembered; false when storage refused (the game carries on).
export function saveSeen(storage: StorageLike | null, seen: string[]): boolean {
  if (!storage) return false;
  try {
    storage.setItem(INTRO_KEY, JSON.stringify(seen));
    return true;
  } catch {
    return false;
  }
}
