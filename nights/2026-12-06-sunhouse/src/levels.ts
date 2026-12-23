// The harder settings a glasshouse opens once it has been won.
//
// Level 1 is the setting a glasshouse has always had, and it stays exactly as
// it was. Each step above it adds one rule of its own, and that rule asks the
// player a different question rather than making the numbers larger: Frost is
// no harder to hold, the goods are no dearer, the crops are no slower. What
// changes is what a day can do.
export interface Setting {
  id: string;
  name: string;
  text: string;
}

export const SETTINGS: Setting[] = [
  {
    id: 'salt',
    name: 'Salt in the air',
    text: 'Fresh goods spoil at every turn of the season, not only in a Gale.',
  },
  {
    id: 'nofuel',
    name: 'No fuel',
    text: 'The stove will not light. Frost is held off by Bloom alone.',
  },
  {
    id: 'longwalk',
    name: 'The long walk',
    text: 'Every delivery is its own walk to the village.',
  },
];

// Level 1, then one level for each setting.
export const TOP_LEVEL = SETTINGS.length + 1;

const index = (id: string): number => SETTINGS.findIndex((s) => s.id === id);

// Is this setting in force at this level? Everything below the top applies.
export const settingOn = (level: number, id: string): boolean => index(id) > -1 && index(id) < level - 1;

// What the level added, in a line, for the player who has just met it.
export const levelNews = (level: number): string => (level <= 1 ? '' : SETTINGS[level - 2].text);

// What the level calls itself: level 1 is the setting the glasshouse came with.
export const levelName = (level: number): string => (level <= 1 ? 'The usual setting' : `Level ${level}`);

// The level a glasshouse is played at when it is picked: the one after the best
// won so far, so that a win opens exactly one harder step, and a house that has
// never been won is played as it came.
export const levelToTry = (best = 0): number => Math.min(TOP_LEVEL, Math.max(1, best) + (best > 0 ? 1 : 0));
