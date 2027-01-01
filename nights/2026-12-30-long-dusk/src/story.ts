// Every word in the game. There are few, and most of them have to be asked for.

import { step } from './lead.ts';
import { flood } from './plan.ts';
import { closest, findCup, inHall, isLit, key, mothsAt, same, walkFrom } from './rules.ts';
import { BALES, HALL, MOTHS, PLACES, PLACE_ORDER, VALLEY_BANKS, VALLEY_STEPS } from './places.ts';
import type { PlaceId, XY } from './places.ts';
import type { State } from './rules.ts';

export type Who = 'orrel' | 'mirren' | 'tansy' | 'other';

// ---------------------------------------------------------------- the hints

const IN: Record<PlaceId, string> = { clearing: 'in the clearing', mill: 'at the mill', underroot: 'in Underroot', valley: 'in the valley' };

const and = (list: string[]): string => list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] ?? '';

/** Where the lights you have put down are waiting. */
export function lightsOut(s: State): string {
  const out: string[] = [];
  let many = false;
  for (const id of PLACE_ORDER) {
    const names = PLACES[id].cups.filter((c) => s.lit.includes(c.id) && !c.gift && c.id !== 'Z').map((c) => c.name);
    if (!names.length) continue;
    many ||= names.length > 1;
    // "the near bank, corner and middle stones", not the word stone three times
    const short = names.length > 1 && names.every((n) => n.endsWith(' stone'));
    out.push(`the ${and(short ? names.map((n) => n.slice(0, -6)) : names)}${short ? ' stones' : ''} ${id === s.place ? 'here' : IN[id]}`);
  }
  if (!out.length) return '';
  return `You left ${many || out.length > 1 ? 'lights' : 'one'} in ${and(out)}.`;
}

/** Which places still have a carving you haven't seen. */
export function carvingsLeft(s: State): string {
  const out = PLACE_ORDER.map((id) => [PLACES[id].carvings.filter((c) => !s.carvings.includes(c.id)).length, IN[id]] as const).filter(([n]) => n > 0);
  return `Still to find: ${out.map(([n, where]) => `${n === 1 ? 'one' : 'two'} ${where}`).join(', ')}.`;
}

/** The first thing to do about the next carving. The moths head for the same thing. */
export function firstStep(s: State): string {
  const m = step(s);
  if (!m) return '';
  if (m.kind === 'cup') return isLit(s, m.id) ? `First take the light from the ${findCup(m.id).name}.` : `First put a light in the ${findCup(m.id).name}.`;
  if (m.kind === 'way') return `Next, look ${IN[m.id as PlaceId]}.`;
  return 'You can walk to the one here.';
}

/** Can you walk to the way down from where you stand at the mill? */
const lane = (s: State): boolean => s.place === 'mill' && closest(walkFrom(s), PLACES.mill.ways[1]!.at).off < 1;

/** What Hint says, one step for each tap. The first only points at something, the ones after
 *  it tell more about that, and none of them gives the whole answer away. */
export function goal(s: State, been: readonly string[]): string[] {
  const f = s.flags;
  if (!f.shy) return ['The light by the pond is shy.', 'It runs from anyone who moves.', 'Walk close, then stand still and wait.'];
  if (!f.bait && !s.lit.includes('A')) return ['The stone by the brook has a hole for a light.', 'Tap the stone to put your light in it.'];
  if (!f.bait) return ['Somebody came to look.', 'Tap the light beside the stone.'];
  if (!f.orrel) return ['The biggest stone is asleep.', 'A light would wake it.', 'You have two lights. The moss over the brook needs one of them.'];
  if (!f.weir) {
    if (!been.includes('mill')) return ['The thorns have opened.', 'Take the path to the right of the big stone.'];
    return ['The bridge stone moves the water.', 'Lit, the ford below it dries. Dark, the one up at the weir does.', 'You can reach the stone from both banks.'];
  }
  if (!f.copy) {
    const moths = isLit(s, 'E') && !isLit(s, 'F') ? ['Now they sit on the ford.', 'They go to the lit stone that is nearest to them.', 'There is another stone, in the reeds on the right.']
      : ['Moths fill the path down.', 'They love a lit stone.', 'There are two more stones down the river.'];
    const down = !isLit(s, 'F') ? moths : lane(s) ? ['The moths have left the path.', 'Follow it down.'] : ['The moths are in the reeds now.', 'The ford stone can be reached from both banks.'];
    if (!been.includes('underroot')) return down;
    const toHall = (at: XY): boolean => closest(walkFrom({ ...s, place: 'underroot', at }), HALL.enter).off <= 1.01;
    if (s.place === 'underroot' && s.lantern === 0 && !toHall(s.at)) {
      return ['Too dark. Fetch a light.', 'A stone gives back what you put in.', lightsOut(s)].filter(Boolean);
    }
    // Nothing about the hall before you stand in it. Until then, only the way there.
    if (s.place !== 'underroot') {
      if (s.place === 'mill' && !lane(s)) return down;
      if (!PLACES.underroot.ways.some((w) => toHall(PLACES[w.to].ways.find((v) => v.to === 'underroot')!.land))) return ['Underroot is dark. Bring a light.', 'There is a stone down there to put it in.', lightsOut(s)].filter(Boolean);
      return ['Go back down to Underroot.', 'The moths have left the doorway.'];
    }
    const door = MOTHS.underroot!.home;
    if (s.at[0] >= door[0] && same(mothsAt(s)!, door)) return ['Moths again, in the small doorway.', 'They love a lit stone.'];
    if (!inHall(s.at)) return s.at[0] >= door[0] ? ['The moths have left the doorway.', 'Go on, down and to the left.'] : ['There is a way down, by the big root.', 'Go and see who lives there.'];
    return ['It is your mirror image. There are two rings.', 'When you go left, it goes right.', 'The pillar can hold it back while you walk on.'];
  }
  if (!f.barefoot) return ['Go and tell Tansy.', 'Tansy sits by the big root, on the left in Underroot.'];
  if (!f.wheel && !f.root) {
    return ['Only one can have a light: the wheel, or the root.', 'Mirren\u2019s wheel is at the mill. Tansy\u2019s root is in Underroot.',
      s.lantern < 1 && s.lit.length ? `Your lantern is empty. ${lightsOut(s)}` : 'Take a light to the one you choose.'];
  }
  if (!f.seen) {
    if (s.lantern < 3 && s.lit.length > 1) return ['The ledge above the clearing. Bring three lights.', `You carry ${['none', 'one', 'two'][s.lantern]}.`, lightsOut(s)].filter(Boolean);
    return ['There is a stone on the ledge, above the clearing.', f.wheel ? 'A flat stone shows in the pond now, below the cliff.' : 'The root has grown into the pond, below the cliff.', 'You can hop from there.'];
  }
  if (!f.end) return valleyHints(s, been);
  if (!f.ladder) return ['The ledge has a rope ladder.', 'It is rolled up at the right end of the ledge.'];
  if (s.carvings.length < 8) return [`Carvings: ${s.carvings.length} of 8. Stand still, and see where the moths go.`, carvingsLeft(s), firstStep(s)].filter(Boolean);
  return ['You found them all.', 'The way on is still being written.'];
}

/** The valley is a crossing at a time: past the gate, over the pond, up to the top. */
function valleyHints(s: State, been: readonly string[]): string[] {
  if (s.place !== 'valley') {
    return been.includes('valley') ? ['Go back to the valley.', 'The way down starts on the ledge above the clearing.']
      : ['Somebody is out there. Go after them.', 'There is a way down behind the ledge, at the left end.'];
  }
  // Which crossing it is about follows from the bank you stand on, never from the lights you
  // happen to carry: with one in a stone no crossing is in reach, not even the ones behind you.
  const part = s.at[1] > VALLEY_BANKS[0]! ? 0 : s.at[1] > VALLEY_BANKS[1]! ? 1 : s.at[1] > VALLEY_BANKS[2]! ? 2 : 3;
  if (part === 3) return ['They are waiting at the top.', 'Go and sit with them.'];
  const far = key(VALLEY_STEPS[part]!);
  const kept = s.lit.filter((id) => findCup(id).gift);
  const open = flood({ ...s, lantern: s.lantern + s.lit.length - kept.length, lit: kept }).has(far);
  if (open) {
    const first = ['The gap is free, and the brook is three wide.', 'You can land on a Bale\u2019s back.', 'The Bale lies below the way up. Its back is dry.'][part]!;
    if (!flood(s).has(far)) return [first, 'Your lights can come out of the stones again.', lightsOut(s)].filter(Boolean);
    return [first, ['You can hop that far now.', 'From there you can hop to the far side.', 'Land on it, and hop on from there.'][part]!];
  }
  const lies = s.bales[part]!;
  // A Bale sets off when a light goes in. One that was there already does nothing more.
  const last = (stone: string, line: string): string => isLit(s, stone) ? 'A Bale sets off when a light goes in. You can take one out and put it back.'
    : s.lantern === 0 ? `Your lantern is empty. ${lightsOut(s)}` : line;
  if (part === 0) return ['Somebody big sleeps in the gap.', 'Bales don\u2019t like light. They walk where it is dark.', last('K', 'A lit stone gives the tall stone beside it a long shadow.')];
  if (part === 1) {
    if (same(lies, BALES[1]!)) return ['There is a Bale in the pond. Its back is dry.', 'It lies too near this side to help you over.', last('S', 'Which shadow would fall on it?')];
    if (lies[0] < BALES[1]![0]) return ['The Bale lies at the left now. The way over is at the right.', 'It goes to the far end of a shadow.', last('P', 'Which shadow would send it back?')];
    return ['The Bale has come up the pond.', 'The two stones there throw shadows sideways.', last('P', 'Look where each shadow ends, and what you could hop to from there.')];
  }
  const [stone, line] = lies[0] >= 16 ? lies[1] < 9 ? ['B', 'One more shadow, across the top.'] : ['J', 'Which shadow goes up the right side?']
    : lies[1] < 13 ? ['N', 'The middle stone, out in the pond, can hold a light too.'] : lies[0] > 10 ? ['D', 'Which shadow goes up the middle?'] : ['V', 'Which shadow would fall on it where it lies now?'];
  return ['The way up is at the top left. The Bale could be your last step there.', 'It goes to the end of a shadow, and the next shadow has to find it there.', last(stone!, line!)];
}

// -------------------------------------------------------------- the people

/** What somebody says: one bubble, or two. Nothing, if they are asleep. */
export function talk(who: Who, s: State, met: boolean): string[] {
  const f = s.flags;
  if (who === 'orrel') {
    if (!f.orrel) return [];
    if (f.seen) return ['You saw them too.'];
    if (f.wheel) return ['It squeaks. Good.'];
    if (f.root) return ['So that is quiet.'];
    if (f.barefoot) return ['No shoes. Good.'];
    return ['Mm. Slowly.'];
  }
  if (who === 'other') return f.end ? ['Rest first.', 'Then the rope.'] : [];
  if (who === 'mirren') {
    if (f.wheel) return met ? ['Here. Still warm.'] : ['Listen to it!'];
    if (f.root) return ['Bread can wait.'];
    if (f.barefoot) return ['My wheel is cold.'];
    if (f.weir) return ['There are more below.'];
    return ['No morning, no bread.'];
  }
  if (f.root) return ['Shh\u2026'];
  if (f.wheel) return ['Shh. It hums them to sleep.'];
  if (f.barefoot) return ['They miss their night-light.'];
  if (f.copy) return ['Shoes off. The moss likes it.', 'They miss their night-light.'];
  return met ? ['It does what I do!'] : ['Shh. They can\u2019t sleep.'];
}

export const ORREL_WAKES = ['Is it morning?', 'No? Then keep it, little one.'];

/** At the top of the valley: first to you, then to the small ones who come out of the grass. */
export const TOGETHER = ['You came.', 'Oh. Hello.'];

export const GIFT = {
  ask: 'Only one of them can have a light. This one?',
  yes: 'Give',
  no: 'Not yet',
  wheel: { who: 'mirren', text: 'Oh!' },
  root: { who: 'tansy', text: 'Goodnight.' },
} as const;

export const FIRST = 'Tap where you want to go.';

// ----------------------------------------- for those who hear it read aloud

/** The pictures, in words. Only a screen reader gets to these. */
export const CARVINGS: string[] = [
  'A hooded figure with a lantern, taking a light out of a stone.',
  'Somebody in a hood, tucking a light in behind a small dam.',
  'A ring of people round one big stone, holding on to each other.',
  'Somebody in a hood sits by a small bed. The lantern is shut.',
  'The sun, halfway down, with a rope round it and many hands on the rope.',
  'Two hooded figures, facing each other. One lantern is full and one is empty.',
  'A lit stone throws a long shadow, and somebody big and shaggy walks in it.',
  'Somebody in a hood shuts their lantern. Small ones with bright eyes sit all around.',
];
/** The view from the top of the valley. */
export const TOP: string[] = [
  'You sit side by side in the grass, and the small ones sit with you.',
  'Far off, the sun lies on the edge of the world. A rope goes round it, and tiny people hold both ends.',
];
export const VALLEY: string[] = [
  'From the ledge you can see over the trees. All the stones out there are dark.',
  'All but one. Somebody in a hood stands beside it, with a lantern.',
  'They take the light out of the stone.',
  'Then they look up at you, and lift a hand. You wave back.',
];
export const TOLD = {
  asleep: 'A very old stone, fast asleep, with a hole for a light in its forehead.',
  empty: 'It has a hole for a light. Your lantern is empty.',
  dark: 'It is too dark there with an empty lantern.',
  moths: 'Moths fill the way. They like lit stones better.',
  mothsGone: 'The moths have flown to the lit stone.',
  water: 'Too wide to step over.',
  tooWide: 'Too wide, even with all your lights. A light in a stone might help.',
  keeps: 'It does not take a light now.',
  either: 'A picture: one light, between the mill wheel and Tansy\u2019s root. Whichever you give it to will keep it.',
  gaveWheel: 'You gave your light to the mill wheel.',
  gaveRoot: 'You gave your light to Tansy\u2019s root.',
  bale: 'Something big and shaggy lies in the way, eyes shut. It does not walk where it is light.',
  baleWalks: 'The tall stone throws a long shadow. Something big and shaggy gets up, walks to the end of it, and lies down.',
  shadow: 'The tall stone beside it throws a long shadow.',
  ahead: 'Somebody in a hood hurries on ahead, with a lantern full of light. The big shaggy one in the grass shuffles away from it, into the gap.',
  other: 'The other one with a lantern sits alone at the top. All around, small eyes keep away from the light.',
  other2: 'They sit beside you. Their lantern is shut, and the small ones stay close.',
  edge: 'Behind the ledge, at the left end, a way leads down the other side.',
  together: 'You sit down. They shut their lantern. It gets dark and soft, and the small ones come out of the grass.',
  all: 'You have found all eight. Eight small lights circle your lantern.',
  over: 'It hovers over the water.',
  bump: 'It walked into the pillar and stayed behind.',
  ring: 'You stand on your ring.',
  rings: 'You both stand on a ring. Its light comes over to you.',
  taken: 'Someone like you takes a light out of the stone, and runs.',
  barefoot: 'Your shoes are off. Moss grows under your feet: you can cross gaps as wide as the lights you carry.',
  wheel: 'The wheel turns, and the windows of the mill light up. Its hum goes down through the roots, and behind the small doors they fall asleep.',
  root: 'The root glows, and behind the small doors they fall asleep.',
  ladder: 'A rope ladder, rolled up at the top.',
  ladderDown: 'The rope ladder is down.',
  brambles: 'Thorns block the path.',
  open: 'The thorns open.',
  star: 'A star comes up in the water, shines round your feet, and stays.',
  waterLights: 'The water here is still, and full of small lights.',
  waterDark: 'The water here is still and dark.',
  puddleDark: 'A puddle, just big enough to stand in. It is dark.',
  puddleLight: (dx: number, dy: number): string => {
    const steps = [[Math.abs(dx), dx < 0 ? 'left' : 'right'], [Math.abs(dy), dy < 0 ? 'up' : 'down']].filter(([n]) => n).map(([n, to]) => `${n} ${to}`);
    return `A puddle, just big enough to stand in, with one small light in it${steps.length ? `: ${steps.join(', ')}` : ''}.`;
  },
  puddleStar: 'The star is still in its puddle.',
  joined: 'Three stars shine in the pond. Thin lines of light join them, and small lights come up all around.',
};
export const carry = (n: number): string => `You carry ${['no lights', 'one light', 'two lights', 'three lights', 'four lights'][n]}.`;
export const wide = (need: number, have: number): string => `That gap takes ${need} lights. You carry ${have}.`;
