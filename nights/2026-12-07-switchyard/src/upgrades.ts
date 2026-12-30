// What you may be offered between two yards. Each changes how something works for the
// rest of the shift, and most of them are worth more next to certain others: `pairs`
// names those, the page points them out, and the simulator's strong player looks for
// them. Where there is a price, `but` says it.

import { everyKind } from './rules.ts';
import type { Rules } from './rules.ts';
import type { MachineKey } from './types.ts';

/** Third class is common, first class is rare. */
export type Class = 1 | 2 | 3;

export interface Upgrade {
  key: string;
  name: string;
  class: Class;
  /** The kind of machine it is for, or null when it is for the whole yard. */
  kind: MachineKey | null;
  text: string;
  but?: string;
  pairs: string[];
  /** Never offered together with these. */
  not?: string[];
  /** Only offered to someone who has one of these. */
  needs?: string[];
  apply: (r: Rules) => void;
}

const LIST: Upgrade[] = [
  // ---- drag shoes
  {
    key: 'skip', name: 'Skipping shoe', class: 2, kind: 'shoe', pairs: ['hotbox', 'fourth', 'rust', 'shortline'],
    text: 'Every shoe skips on to one more wagon close by, with 60% of its damage.',
    apply: (r) => { r.skip = 0.6; },
  },
  {
    key: 'hotbox', name: 'Hot boxes', class: 2, kind: 'shoe', pairs: ['flashpoint', 'skip', 'shortline'],
    text: 'Shoes also burn the wagon: 50% of the damage of each hit again, as heat. Armour does not stop heat.',
    apply: (r) => { r.heat += 0.5; },
  },
  {
    key: 'racks', name: 'Shared racks', class: 3, kind: 'shoe', pairs: ['bulk', 'bigcrew', 'trade'],
    text: 'A drag shoe works 22% faster for each other drag shoe right next to it.',
    apply: (r) => { r.rack += 0.22; },
  },
  {
    key: 'shortline', name: 'Short throw', class: 3, kind: 'shoe', pairs: ['hotbox', 'skip', 'rust'],
    text: 'Drag shoes work 50% faster.', but: 'Their reach is 0.3 squares shorter.',
    apply: (r) => { r.kind.shoe.rate += 0.5; r.kind.shoe.reach -= 0.3; },
  },
  {
    key: 'fourth', name: 'Fourth shoe', class: 2, kind: 'shoe', pairs: ['jam', 'skip', 'shortline'],
    text: 'Every fourth shoe jams a wheel and stops the wagon for a second. This works three times on each wagon.',
    apply: (r) => { r.chock = 1; },
  },
  {
    key: 'bulk', name: 'Shoes by the crate', class: 3, kind: 'shoe', pairs: ['racks', 'trade', 'bigcrew'],
    text: 'Drag shoes cost half as much to build, and reach 0.15 squares further.',
    apply: (r) => { r.kind.shoe.cost -= 0.5; r.kind.shoe.reach += 0.15; },
  },
  // ---- cranes
  {
    key: 'swing', name: 'Swing through', class: 2, kind: 'crane', pairs: ['jam', 'finish', 'secondhook'],
    text: 'When a crane drops its load, the wagons beside the target are hit too, for half the damage.',
    apply: (r) => { r.swing += 0.5; },
  },
  {
    key: 'deadweight', name: 'Dead weight', class: 3, kind: 'crane', pairs: ['finish', 'opening'],
    text: 'Cranes do 55% more damage.', but: 'They work 15% slower.',
    apply: (r) => { r.kind.crane.dmg += 0.55; r.kind.crane.rate -= 0.15; },
  },
  {
    key: 'dragback', name: 'Drag chain', class: 2, kind: 'crane', pairs: ['jam', 'secondhook', 'packed'],
    text: 'Every hit from a crane drags the wagon back 0.7 squares.',
    apply: (r) => { r.haulBack += 0.7; },
  },
  {
    key: 'finish', name: 'Breaker\u2019s hook', class: 1, kind: 'crane', pairs: ['swing', 'secondhook', 'hotbox'],
    text: 'A crane hit that leaves a wagon under 25% strength wrecks it, for 50% more brass. Not engines.',
    apply: (r) => { r.finish = 0.25; },
  },
  {
    key: 'longjib', name: 'Long jib', class: 3, kind: 'crane', pairs: ['secondhook', 'smallcrew'],
    text: 'Cranes reach 0.7 squares further.', but: 'They cost 15% more to build.',
    apply: (r) => { r.kind.crane.reach += 0.7; r.kind.crane.cost += 0.15; },
  },
  {
    key: 'secondhook', name: 'Second hook', class: 1, kind: 'crane', pairs: ['swing', 'finish', 'dragback'],
    text: 'Every crane hits two wagons at once.', but: 'Cranes work 35% slower.',
    apply: (r) => { r.kind.crane.targets += 1; r.kind.crane.rate -= 0.35; },
  },
  // ---- brakes
  {
    key: 'grinding', name: 'Grinding blocks', class: 3, kind: 'brake', pairs: ['stacked', 'longbeams', 'drysand'],
    text: 'Brakes also damage the wagons they slow: 5 a second for each level of the brake. It grows in later waves.',
    apply: (r) => { r.grind += 5; },
  },
  {
    key: 'squeal', name: 'Locked wheels', class: 2, kind: 'brake', pairs: ['longbeams', 'packed', 'drysand'],
    text: 'A wagon held in a brake takes 30% more damage from everything.',
    apply: (r) => { r.squeal += 0.3; },
  },
  {
    key: 'stacked', name: 'Double beams', class: 2, kind: 'brake', pairs: ['grinding', 'longbeams', 'squeal'],
    text: 'Every brake slows wagons a little more. Now two brakes on the same rail slow a wagon more than one.',
    apply: (r) => { r.stack = true; r.squeeze -= 0.05; },
  },
  {
    key: 'bell', name: 'Dead man\u2019s handle', class: 1, kind: 'brake', pairs: ['jam', 'squeal', 'stacked'],
    text: 'Every 4 seconds, each brake stops one wagon completely for a second. A brake can do this once to each wagon.',
    apply: (r) => { r.bell = 4; },
  },
  {
    key: 'longbeams', name: 'Long beams', class: 3, kind: 'brake', pairs: ['squeal', 'grinding', 'packed'],
    text: 'Brakes reach 0.6 squares further along the rails.', but: 'They cost 15% more to build.',
    apply: (r) => { r.kind.brake.reach += 0.6; r.kind.brake.cost += 0.15; },
  },
  {
    key: 'drysand', name: 'Dry sand', class: 3, kind: 'brake', pairs: ['squeal', 'flashpoint', 'grinding'],
    text: 'Oil no longer makes your brakes slip. An oil tank held in a brake catches fire.',
    apply: (r) => { r.grip = 1; r.oilFire = true; r.squeeze -= 0.04; },
  },
  // ---- caps
  {
    key: 'chain', name: 'Daisy chain', class: 1, kind: 'caps', pairs: ['shove', 'jam', 'loose', 'flashpoint'],
    text: 'A wagon wrecked by a blast explodes too, with 40% of its full strength as damage.',
    apply: (r) => { r.chain = 0.4; },
  },
  {
    key: 'echo', name: 'Second fuse', class: 2, kind: 'caps', pairs: ['loose', 'chain', 'packed'],
    text: 'Every blast goes off again half a second later, for 45% of the damage.',
    apply: (r) => { r.echo = 0.45; },
  },
  {
    key: 'shaped', name: 'Shaped charge', class: 3, kind: 'caps', pairs: ['packed', 'opening'], not: ['loose'],
    text: 'Blasts do 60% more damage.', but: 'They are 25% narrower.',
    apply: (r) => { r.kind.caps.dmg += 0.6; r.kind.caps.splash -= 0.25; },
  },
  {
    key: 'loose', name: 'Loose powder', class: 3, kind: 'caps', pairs: ['chain', 'echo', 'jam'], not: ['shaped'],
    text: 'Blasts are 45% wider.',
    apply: (r) => { r.kind.caps.splash += 0.45; },
  },
  {
    key: 'shove', name: 'Back blast', class: 2, kind: 'caps', pairs: ['chain', 'jam', 'packed'],
    text: 'A blast pushes every wagon it hits back 0.6 squares.',
    apply: (r) => { r.shove = 0.6; },
  },
  {
    key: 'flashpoint', name: 'Flash point', class: 1, kind: null, pairs: ['hotbox', 'drysand', 'chain'], needs: ['hotbox', 'drysand'],
    text: 'Hit a burning wagon, and its heat goes off as a blast. That blast can set off the next burning wagon.',
    apply: (r) => { r.flash = true; r.heat += 0.15; },
  },
  {
    key: 'packed', name: 'Ballast tamped', class: 2, kind: 'caps', pairs: ['squeal', 'longbeams', 'shaped'],
    text: 'Blasts do 70% more damage to a wagon held in a brake.',
    apply: (r) => { r.packed = 0.7; },
  },
  // ---- the whole yard
  {
    key: 'jam', name: 'Buffer to buffer', class: 2, kind: null, pairs: ['bell', 'fourth', 'shove', 'swing'],
    text: 'A wagon pressed against another wagon takes 35% more damage.',
    apply: (r) => { r.jam += 0.35; },
  },
  {
    key: 'opening', name: 'Flying start', class: 3, kind: null, pairs: ['deadweight', 'shaped', 'echo'],
    text: 'The first hit on a wagon that is still whole does 90% more damage.',
    apply: (r) => { r.opening += 0.9; },
  },
  {
    key: 'closing', name: 'Rotten planks', class: 3, kind: null, pairs: ['hotbox', 'finish', 'skip'],
    text: 'Wagons under half their strength take 25% more damage.',
    apply: (r) => { r.closing += 0.25; },
  },
  {
    key: 'rust', name: 'Rust', class: 3, kind: null, pairs: ['skip', 'shortline', 'echo'],
    text: 'Every hit takes 2 off a wagon\u2019s armour for good. All machines do 6% more damage.',
    apply: (r) => { r.rust += 2; everyKind(r, (k) => { k.dmg += 0.06; }); },
  },
  {
    key: 'smallcrew', name: 'Small crew', class: 1, kind: null, pairs: ['longjib', 'deadweight', 'apprentice'], not: ['bigcrew', 'mixed'],
    text: 'While you have no more than 6 machines, every one does 40% more damage.',
    apply: (r) => { r.small = 0.4; r.smallMax = 6; },
  },
  {
    key: 'bigcrew', name: 'Big crew', class: 2, kind: null, pairs: ['racks', 'bulk', 'trade', 'elbow'], not: ['smallcrew'],
    text: 'Normally each extra machine of the same kind costs more. Now the price stays the same.', but: 'Every level costs 10% more.',
    apply: (r) => { r.crowding = 0; r.markCost += 0.1; },
  },
  {
    key: 'elbow', name: 'Side by side', class: 3, kind: null, pairs: ['racks', 'bigcrew'],
    text: 'Machines work 6% faster for each machine right next to them, five at most. Brakes that only slow gain nothing.',
    apply: (r) => { r.elbow += 0.06; },
  },
  {
    key: 'mixed', name: 'All trades', class: 2, kind: null, pairs: ['elbow', 'squeal'], not: ['trade', 'smallcrew'],
    text: 'With all four kinds of machine in the yard, every one works 22% faster. Brakes that only slow gain nothing.',
    apply: (r) => { r.mixed = 0.22; },
  },
  {
    key: 'trade', name: 'One trade', class: 2, kind: null, pairs: ['bulk', 'racks', 'bigcrew'], not: ['mixed'],
    text: 'Your most common kind of machine does 10% more damage for each one you have.', but: 'All other kinds do 15% less.',
    apply: (r) => { r.trade = 0.1; },
  },
  {
    key: 'apprentice', name: 'Ready made', class: 2, kind: null, pairs: ['smallcrew', 'advance'],
    text: 'Machines are built at level 2, for less: a drag shoe costs 37 instead of 45.', but: 'You cannot build at level 1, for 25.',
    apply: (r) => { r.apprentice = true; },
  },
  {
    key: 'signalbox', name: 'New signal box', class: 2, kind: null, pairs: ['shortline', 'secondhook', 'longbeams'],
    text: 'Every machine reaches 0.25 squares further.',
    apply: (r) => { everyKind(r, (k) => { k.reach += 0.25; }); },
  },
  // ---- brass and sheds
  {
    key: 'dealer', name: 'Scrap dealer', class: 3, kind: null, pairs: ['advance', 'apprentice'],
    text: 'When you scrap a machine you get all its brass back. Each cleared wave pays 8 brass more.',
    apply: (r) => { r.refund = 1; r.wavePay += 8; },
  },
  {
    key: 'overtime', name: 'Overtime', class: 3, kind: null, pairs: ['strongbox', 'fitters'],
    text: 'Sending a wave early pays twice as much. The countdown and the bonus last 15 seconds longer.',
    apply: (r) => { r.early += 1; r.earlySeconds += 15; },
  },
  {
    key: 'strongbox', name: 'Strongbox', class: 2, kind: null, pairs: ['overtime', 'dealer'],
    text: 'Each cleared wave pays you 15% of the brass you have, 60 at most, plus 6 more.',
    apply: (r) => { r.interest = 0.15; r.interestMax = 60; r.wavePay += 6; },
  },
  {
    key: 'advance', name: 'Wages in advance', class: 3, kind: null, pairs: ['apprentice', 'dealer', 'fitters'],
    text: 'You start every yard with 90 more brass.', but: 'The sheds start with 15 less strength.',
    apply: (r) => { r.brass += 90; r.sheds -= 15; },
  },
  {
    key: 'fitters', name: 'Shed fitters', class: 3, kind: null, pairs: ['advance', 'overtime'],
    text: 'The sheds get 8 strength back after every cleared wave.',
    apply: (r) => { r.mend += 8; },
  },
  {
    key: 'buffers', name: 'New buffer stops', class: 2, kind: null, pairs: ['advance', 'overtime'],
    text: 'In each wave, the first two wagons to reach the sheds are wrecked and do no harm. Engines still get through.',
    apply: (r) => { r.buffers += 2; },
  },
  {
    key: 'specials', name: 'Brass specials', class: 3, kind: null, pairs: ['strongbox', 'dealer'],
    text: 'The brass skate, a wagon that pays well, comes in every second wave instead of every fifth.',
    apply: (r) => { r.goldenEvery = 2; },
  },
];

export const UPGRADES: Record<string, Upgrade> = Object.fromEntries(LIST.map((u) => [u.key, u]));
export const UPGRADE_ORDER: string[] = LIST.map((u) => u.key);
export const CLASS_NAMES: Record<Class, string> = { 3: 'Third class', 2: 'Second class', 1: 'First class' };
