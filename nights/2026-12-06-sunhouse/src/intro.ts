// The first-run walkthrough: seven short steps, each pointing at the thing it
// explains. Whether it has been seen is remembered in localStorage when the
// browser allows it; every storage call is wrapped, so a private window, a
// blocked storage or a throwing accessor just means it shows again next time.
export const INTRO_KEY = 'sunhouse.intro.v2';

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
  { target: 'bloom', title: 'Bloom: the goal', body: 'The village’s goodwill. Every order you deliver adds to it. Fill this ribbon before the third winter.' },
  { target: 'frost', title: 'Frost: the clock', body: 'It creeps up every day and leaps when a Gale comes. Each Bloom you deliver pushes it back. If it fills, the sunhouse sleeps.' },
  { target: 'blight', title: 'Blight: the catch', body: 'Every delivery feeds it. Too much and harvests shrink, and the Gale hits harder. So deliver when you need the warmth, not all at once.' },
  { target: 'almanac', title: 'The almanac strip', body: 'Today’s weather and the next three days. Watch for the Gale: ripe crops left out rot, and fresh goods spoil.' },
  { target: 'garden', title: 'Your planters', body: 'Sow seeds here. Crops grow each evening with the weather. Tap a ripe one to harvest it. Left standing, the hedge’s wildlife adds to every harvest; cleared, it gives one more bed.' },
  { target: 'village', title: 'The regulars', body: 'Fill an order from your larder and it goes in your basket. Deliver it now, or hold it for when Frost presses.' },
  { target: 'hand', title: 'Your hand', body: 'Play up to two cards a day: tap one, then the planter it goes on. Hold any card, bar or order to read it. Then end the day.' },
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
