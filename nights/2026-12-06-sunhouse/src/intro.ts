// The first-run walkthrough: seven short steps, each pointing at the thing it
// explains. Whether it has been seen is remembered in localStorage when the
// browser allows it; every storage call is wrapped, so a private window, a
// blocked storage or a throwing accessor just means it shows again next time.
// The key changes when the rules do, so a returning player sees it once more.
export const INTRO_KEY = 'sunhouse.intro.v4';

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
  { target: 'bloom', title: 'Bloom: the goal', body: 'The village’s goodwill. Fill it before the third winter. The marks show where to be when each Gale comes.' },
  { target: 'frost', title: 'Frost: the clock', body: 'It creeps up every day and leaps when a Gale comes. Each Bloom you earn pushes it back. If it fills, the run is lost.' },
  { target: 'blight', title: 'Blight: the catch', body: 'Every delivery adds 1. Too much shrinks your harvests and lets more of the Gale in.' },
  { target: 'year', title: 'The year’s occasion', body: 'You take on one a year. Tap it to set goods aside for it. Finish before the Gale and it pays Bloom and a rule in your favour.' },
  { target: 'garden', title: 'Your planters', body: 'Crops grow each evening with the weather above. Tap a ripe one to pick it. Pick the same crop twice and you choose what it becomes.' },
  { target: 'village', title: 'The regulars', body: 'Fill orders from your larder; the basket holds three. The walk to deliver takes a play, however many you carry.' },
  { target: 'hand', title: 'Two plays a day', body: 'Play a card, walk to the village or light the stove. Tap a card, then a planter. Hold anything to read it. Then end the day.' },
];

// Returns null when the page may not touch storage at all.
export function getStorage(source: () => StorageLike | null | undefined): StorageLike | null {
  try {
    return source() ?? null;
  } catch {
    return null;
  }
}

export function introSeen(storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

// True when it was remembered; false when storage refused (the game carries on).
export function markIntroSeen(storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(INTRO_KEY, '1');
    return true;
  } catch {
    return false;
  }
}
