// The harder settings: one more rule at each step up. Each glasshouse climbs a
// ladder of its own, because a rule that is a fair test in one house is the
// house's own rule in another, or takes away the one thing it cannot do
// without. So no ladder repeats a house's own rule, none contains the same
// three steps in the same order, and level 1 is always the house as it came.
import type { HouseId } from './houses.ts';

export interface Setting {
  id: SettingId;
  name: string;
  text: string;
}

// Ordered here from the gentlest step to the hardest.
const SETTING_LIST = [
  { id: 'longwalk', name: 'The long walk', text: 'Every delivery is its own walk to the village.' },
  { id: 'salt', name: 'Salt in the air', text: 'Fresh goods spoil at every turn of the season, not only in a Gale.' },
  { id: 'onehold', name: 'One order at a time', text: 'The basket takes one order: walk it to the village before filling another.' },
  { id: 'nofuel', name: 'No fuel', text: 'The stove will not light. Frost is held off by Bloom alone.' },
] as const;

export type SettingId = (typeof SETTING_LIST)[number]['id'];

export const SETTINGS = Object.fromEntries(SETTING_LIST.map((s) => [s.id, s])) as Record<SettingId, Setting>;
export const SETTING_IDS = SETTING_LIST.map((s) => s.id);

// Each glasshouse's own three or four steps, in the order they are unlocked:
//
//   Walled garden  the gentlest house, so it gets every rule, in order
//   Sea wall       its own rule is the salt, so it never gets that one again
//   North slope    a day has to hold its stove, so no fuel never comes here
//   Old ruin       three planters already: no fuel would finish it off
export const LADDERS: Record<HouseId, SettingId[]> = {
  walled: ['longwalk', 'salt', 'onehold', 'nofuel'],
  sea: ['onehold', 'longwalk', 'nofuel'],
  north: ['onehold', 'salt', 'longwalk'],
  ruin: ['longwalk', 'onehold', 'salt'],
};

export const ladderFor = (house: HouseId): SettingId[] => LADDERS[house];
// The hardest level a glasshouse has: level 1 plus one per step.
export const topLevel = (house: HouseId): number => LADDERS[house].length + 1;
// The settings in force at a level (level 1 has none of them).
const stepsAt = (house: HouseId, level: number): SettingId[] => LADDERS[house].slice(0, Math.max(0, level - 1));
export const settingOn = (run: { house: HouseId; level: number }, id: SettingId): boolean => stepsAt(run.house, run.level).includes(id);
export const settingOnAt = (house: HouseId, level: number, id: SettingId): boolean => stepsAt(house, level).includes(id);
export const settingsAt = (house: HouseId, level: number): Setting[] => stepsAt(house, level).map((id) => SETTINGS[id]);

export const levelName = (level: number): string => (level <= 1 ? 'The usual setting' : `Level ${level}`);

// What a level adds to the one below it: the one new rule, in words.
export const levelNews = (house: HouseId, level: number): string => {
  const steps = ladderFor(house);
  return level >= 2 && level <= steps.length + 1 ? SETTINGS[steps[level - 2]].text : '';
};

// A win opens exactly one harder step, and never past the house's hardest.
export const levelToTry = (house: HouseId, best: number): number => Math.min(topLevel(house), Math.max(1, Math.floor(best) + 1));
// Every level a glasshouse has open to a player whose best is `best`.
export const levelsOpen = (house: HouseId, best: number): number[] => Array.from({ length: levelToTry(house, best) }, (_, i) => i + 1);
