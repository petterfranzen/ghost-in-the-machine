// The harder settings: one more rule at each step up. Every rule asks for a
// different plan and none takes a control away: whom to serve next, when to
// walk, what to have in the ground when the Gale comes, when to turn a harvest
// into goods that keep, and how clean to keep the beds. Each glasshouse climbs
// a ladder of its own, without a rule it already has, and level 1 is always
// the house as it came.
import type { HouseId } from './houses.ts';

export interface Setting {
  id: SettingId;
  name: string;
  text: string;
}

// The numbers the rules below turn on.
export const TURNS_LOSS = 5; // Bloom an order loses when the same regular was served last
export const PANES_FROST = 6; // Frost a level of Blight lets in at a Gale (3 as the house came)
export const BARE_FROST = 3; // Frost an empty planter lets in at a Gale

const SETTING_LIST = [
  { id: 'longwalk', name: 'The long walk', text: 'Every delivery is its own walk to the village.' },
  { id: 'salt', name: 'Salt in the air', text: 'Fresh goods spoil when the Thaw ends and halfway through High summer too, not only when a Gale comes.' },
  { id: 'turns', name: 'Fair shares', text: `Deliver to the same regular twice in a row and the second order earns ${TURNS_LOSS} less Bloom.` },
  { id: 'panes', name: 'Loose panes', text: `When a Gale comes, every Blight adds ${PANES_FROST} Frost, not 3.` },
  { id: 'bare', name: 'Bare beds', text: `Every planter standing empty when a Gale comes adds ${BARE_FROST} Frost.` },
] as const;

export type SettingId = (typeof SETTING_LIST)[number]['id'];

export const SETTINGS = Object.fromEntries(SETTING_LIST.map((s) => [s.id, s])) as Record<SettingId, Setting>;
export const SETTING_IDS = SETTING_LIST.map((s) => s.id);

// Each glasshouse's own steps, in the order they are unlocked, the gentler
// ones first. How many there are is measured (tools/levels.ts), not a matter
// of taste: each step has to be harder than the one before, and the top still
// has to be won about every other time by a player who looks ahead.
//
//   Walled garden  the gentlest house, so it carries all five
//   Sea wall       the salt is its own rule already, and after the panes
//                  there is no room left for a fourth step
//   North slope    the nights take the plays there, so the Blight is left as it was
//   Old ruin       three planters: they are quick to fill, and the panes would finish it
export const LADDERS: Record<HouseId, SettingId[]> = {
  walled: ['turns', 'longwalk', 'salt', 'bare', 'panes'],
  sea: ['turns', 'longwalk', 'panes'],
  north: ['turns', 'longwalk', 'salt', 'bare'],
  ruin: ['longwalk', 'turns', 'salt', 'bare'],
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
