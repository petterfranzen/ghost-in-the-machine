// The first-run walkthrough: six short steps, each pointing at the thing it
// explains. Whether it has been seen is remembered in localStorage when the
// browser allows it; every storage call is wrapped, so a private window, a
// blocked storage or a throwing accessor just means it shows again next time.
export const INTRO_KEY = 'sunhouse.intro.v1';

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
  { target: 'sun', title: 'Sun', body: 'Sun pays for cards. You get 3 each turn, and the number in a card’s corner is its cost. Unspent Sun is lost.' },
  { target: 'vitality', title: 'Vitality', body: 'Your health for the whole run. It carries from bed to bed. Reach zero and the run wilts.' },
  { target: 'shield', title: 'Shield', body: 'Shield soaks up the plant’s strike before your Vitality does. It falls away when your next turn starts.' },
  { target: 'growth', title: 'Growth', body: 'Growth adds to every hit you deal. It halves when your turn ends, so build it and spend it in the same turn.' },
  { target: 'intent', title: 'The plant’s next move', body: 'This is what the plant does when you end your turn. A strike? Shield up. Growing? Race it. Hardening or bristling? A safe turn to grow.' },
  { target: 'hand', title: 'Your cards', body: 'Tap a card to play it. Hold it, hover it or focus it to read it. Swipe one down to swap it, once a turn. Then End Turn.' },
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
