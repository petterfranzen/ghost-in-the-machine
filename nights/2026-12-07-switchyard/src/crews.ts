// The crews. Each kind of machine has one, and it learns from every wagon its machines
// help to wreck, for the whole shift. Two of its three promotions are a choice.

import type { Rules } from './rules.ts';
import type { MachineKey } from './types.ts';

export const RANKS = ['Hands', 'Fitters', 'Foremen', 'Masters'] as const;
/** What a crew has to have learned for each rank after the first. */
export const RANK_AT = [0, 45, 130, 260] as const;
/** The rank that brings the same for every crew: a head start in each yard. */
export const FOREMAN = 2;

export const rankOf = (learned: number): number => RANK_AT.filter((at) => learned >= at).length - 1;
/** How far a crew is on its way to the next rank, 0 to 1; 1 at the top. */
export function progress(learned: number): number {
  const rank = rankOf(learned);
  if (rank === RANKS.length - 1) return 1;
  return (learned - RANK_AT[rank]) / (RANK_AT[rank + 1] - RANK_AT[rank]);
}

export interface Habit {
  key: string;
  kind: MachineKey;
  rank: 1 | 3;
  name: string;
  text: string;
  apply: (r: Rules) => void;
}

const LIST: Habit[] = [
  { key: 'quick', kind: 'shoe', rank: 1, name: 'Quick hands', text: 'Drag shoes work 20% faster.', apply: (r) => { r.kind.shoe.rate += 0.2; } },
  { key: 'iron', kind: 'shoe', rank: 1, name: 'Heavy iron', text: 'Drag shoes do 12% more damage and ignore 5 armour.', apply: (r) => { r.kind.shoe.dmg += 0.12; r.pierce += 5; } },
  { key: 'tipper', kind: 'shoe', rank: 3, name: 'Tippers', text: 'Every fourth shoe also takes 6% of the wagon\u2019s full strength, whatever its armour.', apply: (r) => { r.tip = 0.06; } },
  { key: 'armful', kind: 'shoe', rank: 3, name: 'An armful', text: 'Drag shoes hit one more wagon each time.', apply: (r) => { r.kind.shoe.targets += 1; } },

  { key: 'winch', kind: 'crane', rank: 1, name: 'Fast winch', text: 'Cranes work 18% faster.', apply: (r) => { r.kind.crane.rate += 0.18; } },
  { key: 'steady', kind: 'crane', rank: 1, name: 'Steady hand', text: 'Cranes reach 0.3 squares further and do 10% more damage.', apply: (r) => { r.kind.crane.reach += 0.3; r.kind.crane.dmg += 0.1; } },
  { key: 'follow', kind: 'crane', rank: 3, name: 'Follow through', text: 'A crane that wrecks a wagon can hit again at once.', apply: (r) => { r.follow = true; } },
  { key: 'breakers', kind: 'crane', rank: 3, name: 'Breakers\u2019 yard', text: 'Wagons wrecked by a crane pay 60% more brass.', apply: (r) => { r.salvage += 0.6; } },

  { key: 'squeeze', kind: 'brake', rank: 1, name: 'Hard squeeze', text: 'Brakes slow wagons a little more.', apply: (r) => { r.squeeze -= 0.07; } },
  { key: 'warm', kind: 'brake', rank: 1, name: 'Warm blocks', text: 'Brakes also damage the wagons they slow: 4 a second for each level of the brake. The damage grows in later waves.', apply: (r) => { r.grind += 4; } },
  { key: 'dragging', kind: 'brake', rank: 3, name: 'Dragging brakes', text: 'Wagons stay slow for 1.5 seconds after they leave the brakes.', apply: (r) => { r.drag = 1.5; } },
  { key: 'vice', kind: 'brake', rank: 3, name: 'The vice', text: 'Brakes slow engines as much as other wagons. Every wagon in a brake takes 12% more damage.', apply: (r) => { r.vice = true; r.squeal += 0.12; } },

  { key: 'wide', kind: 'caps', rank: 1, name: 'Wide powder', text: 'Blasts are 18% wider.', apply: (r) => { r.kind.caps.splash += 0.18; } },
  { key: 'short', kind: 'caps', rank: 1, name: 'Short fuse', text: 'Caps are laid 18% faster.', apply: (r) => { r.kind.caps.rate += 0.18; } },
  { key: 'even', kind: 'caps', rank: 3, name: 'Even bang', text: 'A blast does full damage to every wagon it reaches, not only to the one on top of it.', apply: (r) => { r.spread = 1; } },
  { key: 'smoke', kind: 'caps', rank: 3, name: 'Powder smoke', text: 'A blast slows every wagon it hits for 1.2 seconds.', apply: (r) => { r.smoke = 1.2; } },
];

export const CREW_HABITS: Record<string, Habit> = Object.fromEntries(LIST.map((h) => [h.key, h]));
export const habitsFor = (kind: MachineKey, rank: number): Habit[] => LIST.filter((h) => h.kind === kind && h.rank === rank);
