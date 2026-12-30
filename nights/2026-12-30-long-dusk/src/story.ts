// Every word in the game, and which of them are true right now.

import { closest, mothsAt, walkFrom } from './rules.ts';
import { HALL, PLACES, PLACE_ORDER } from './places.ts';
import type { PlaceId } from './places.ts';
import type { LooseLight, State } from './rules.ts';

export type Who = 'orrel' | 'mirren' | 'tansy' | 'carving' | '';
export interface Line { who: Who; text: string }
export const NAMES: Record<Who, string> = { orrel: 'Orrel', mirren: 'Mirren', tansy: 'Tansy', carving: 'A carving', '': '' };

const say = (who: Who, ...t: string[]): Line[] => t.map((text) => ({ who, text }));

// ---------------------------------------------------------------- the goal

/** Where the lights you have put down are waiting. */
export function lightsOut(s: State): string {
  const out: string[] = [];
  for (const id of PLACE_ORDER) for (const c of PLACES[id].cups) if (s.lit.includes(c.id) && !c.gift && c.id !== 'Z') out.push(`the ${c.name} ${id === s.place ? 'here' : IN[id]}`);
  if (!out.length) return '';
  return `You left ${out.length === 1 ? 'one' : 'lights'} in ${out.length > 1 ? `${out.slice(0, -1).join(', ')} and ${out[out.length - 1]}` : out[0]}.`;
}
const IN: Record<PlaceId, string> = { clearing: 'in the clearing', mill: 'at the mill', underroot: 'in Underroot' };

/** Which places still have a carving you haven't read. */
export function carvingsLeft(s: State): string {
  const out = PLACE_ORDER.map((id) => [PLACES[id].carvings.filter((c) => !s.carvings.includes(c.id)).length, IN[id]] as const).filter(([n]) => n > 0);
  return `Still to find: ${out.map(([n, where]) => `${n === 1 ? 'one' : 'two'} ${where}`).join(', ')}.`;
}

/** The line at the top, and the plainer one you get by tapping it. */
export function goal(s: State, been: readonly string[]): { now: string; hint: string } {
  const f = s.flags;
  if (!f.shy) return { now: 'Find a light for your empty lantern', hint: 'The light by the pond is shy. It backs away when you walk at it, and gets curious when you stand still.' };
  if (!f.bait && !s.lit.includes('A')) return { now: 'Find out what the stone by the brook is for', hint: 'The stone has a hollow the size of a light. Tap it to put yours in.' };
  if (!f.bait) return { now: 'Another light has come to look', hint: 'It settled beside the lit stone. Tap it.' };
  if (!f.orrel) return { now: 'Cross the brook and wake the old stone', hint: 'One light stays behind and holds the bridge. Carry the other to the biggest stone in the clearing.' };
  if (!f.weir) {
    if (!been.includes('mill')) return { now: 'Take the path to the mill', hint: 'The brambles east of Orrel have opened.' };
    return { now: 'Reach the light in the middle of the mill race', hint: 'The sluice stone dries the ford but floods the weir. It can be reached from both banks, so you can take your light back on the other side.' };
  }
  if (!f.copy) {
    if (!been.includes('underroot')) return { now: 'Find the way down to Underroot', hint: 'Moths cover the lane south of the mill. They sit by the nearest lit stone they can see, and there is one on each bank.' };
    if (s.place === 'underroot' && s.lantern === 0 && closest(walkFrom(s), HALL.enter).off > 1.01) {
      return { now: 'Fetch a light to carry through the dark', hint: `Any stone gives back the light you put in it. ${lightsOut(s)}` };
    }
    return { now: 'Find the light that does what you do', hint: s.lantern > 0 ? 'The snail in the doorway lets nobody by with a light. Leave yours in a stone.' : 'It steps left when you step right. It never lets you touch it, but it doesn\u2019t look where it is going. Get it to walk into a pillar, then go to it while it sees stars.' };
  }
  if (!f.barefoot) return { now: 'Tell Tansy you have the copycat', hint: 'She is by the big root, on the west side of Underroot.' };
  if (!f.wheel && !f.root) return { now: 'Give one light away: to the mill wheel, or to Tansy\u2019s root', hint: s.lantern < 1 && s.lit.length
    ? `Your lantern is empty, and either of them needs a light. ${lightsOut(s)}`
    : `You only get to do one of them. The hollow tree, the way out at the far left of Underroot, is one hop from the clearing.${s.lit.length ? ` ${lightsOut(s)}` : ''}` };
  if (!f.seen) {
    if (s.lantern < 3 && s.lit.length > 1) return { now: 'Reach the stone on the ledge above the clearing', hint: `The way up takes three lights, and you carry ${['none', 'one', 'two'][s.lantern]}. ${lightsOut(s)}` };
    return {
      now: 'Reach the stone on the ledge above the clearing',
      hint: f.wheel ? 'The wheel runs again and the pond has dropped. One flat stone is showing below the cliff.' : 'The root has grown up into the pond, below the cliff. Three lights carry you across three tiles of water.',
    };
  }
  if (!f.ladder) return { now: 'Let the rope ladder down', hint: 'It is rolled up at the east end of the ledge.' };
  if (s.carvings.length < 6) return { now: `Carvings found: ${s.carvings.length} of 6`, hint: `${carvingsLeft(s)} Islands and corners you could not reach before are worth another look.` };
  return { now: 'All six carvings found', hint: 'The way on is still being written.' };
}

// -------------------------------------------------------------- the people

export function talk(who: 'orrel' | 'mirren' | 'tansy', s: State, met: boolean): Line[] {
  const f = s.flags;
  if (who === 'orrel') {
    if (!f.orrel) {
      return say('', s.lantern > 0 ? 'A very old stone, fast asleep.' : 'A very old stone, fast asleep. There is a hollow in its brow, just the size of a light.');
    }
    if (f.seen) return say('orrel', 'You saw someone out there. With a full lantern.', 'I won\u2019t say who. I\u2019ll say I\u2019m glad you met them from a distance.', 'Go gently, Lantern. I\u2019d like one more evening. I always would.');
    if (f.wheel) return say('orrel', 'I can hear the wheel. I\u2019d forgotten that it squeaks.', 'Bread in the air, and still no morning. Well. Mirren never did wait for permission.', 'There\u2019s a stone on the ledge above me. We haven\u2019t spoken for a hundred years. Wake it, would you? Don\u2019t say it was my idea.');
    if (f.root) return say('orrel', 'They\u2019ve gone quiet below. Properly quiet.', 'So that is what sleeping sounds like. I had been picturing something worse.', 'There\u2019s a stone on the ledge above me. We haven\u2019t spoken for a hundred years. Wake it, would you? Don\u2019t say it was my idea.');
    if (f.barefoot) return say('orrel', 'Where are your shoes?', 'Hm. The last one went barefoot too, by the end.');
    if (s.lit.includes('A') && s.lantern < 2) return say('orrel', 'The brambles east of me have let go. They only held on because I asked them to.', 'Mind the moss, it\u2019s older than manners.');
    return say('orrel', 'I\u2019m not sleeping. I\u2019m resting loudly.', 'Bring them home, if you must. Slowly.');
  }
  if (who === 'mirren') {
    if (f.wheel) return say('mirren', 'Listen to that! Round and round, like it never sulked.', met ? 'Your bun. It\u2019s a hundred years late, so it had time to rise.' : 'You\u2019ll have a bun. Everybody will have a bun.', 'The pond up your way will be dropping, now the water has somewhere to go.');
    if (f.root) return say('mirren', 'You gave it to the little ones. I heard them stop.', 'No, no. I\u2019d have done it too, if I were nicer. Bread can wait. Bread is good at it.');
    if (f.barefoot) return say('mirren', 'Barefoot! In my mill!', 'Put a light in my wheel and it will turn, night or no night. You won\u2019t get it back. I would like to be honest about that.');
    if (f.weir) return say('mirren', 'You got the one on the weir. I\u2019ve been looking at that for years. My legs are long, but my nerve is short.', 'More of them below, in Underroot. The lane goes down behind the mill, if the moths will have you.');
    if (met) return say('mirren', 'The stone in the race works the sluice. Lit, the ford runs dry and the weir floods. Unlit, the other way about.', 'I\u2019ve been about to open for a hundred years.');
    return say('mirren', 'Closed! No night, no morning. No morning, no bread.', 'The sun stopped halfway down and my wheel stopped with it. I\u2019ve been about to open for a hundred years.', 'If it\u2019s lights you want, there is one out on the weir. The stone in the race works the sluice.');
  }
  if (f.root) return say('tansy', 'Shh.', 'They\u2019re asleep. Really asleep. Pip is snoring and it\u2019s the best thing I ever heard.', 'You can go up through the hollow tree. The root has grown all the way into your pond, I think it wanted to see out.');
  if (f.wheel) return say('tansy', 'I heard the wheel start.', 'It\u2019s all right. It goes round and round, and it\u2019s a bit like a song. Pip is nearly asleep. Pip is always nearly asleep.');
  if (f.barefoot) return say('tansy', 'The root wants a light and it keeps it. So does Mirren\u2019s wheel.', 'You\u2019ve got one to spare. Not two. I counted.');
  if (f.copy) {
    return say('tansy',
      'You caught it! It never lets me. It did everything I did, but smug.',
      'You should take your shoes off. No, really. That\u2019s how the one in the carving did it. The moss can\u2019t feel you through shoes.',
      'Now it grows under you, one step for every light you carry. If you leave them all in stones, you\u2019ll just get wet feet.',
      'And if you have a light to spare... the big root here used to be our night-light. It would keep it, though. For always. Mirren\u2019s wheel is the same.');
  }
  if (met) return say('tansy', 'It\u2019s in the hall below. When you go left it goes right. When you go up it goes up.', 'I got it to bump into a pillar once. It saw stars, and it stood still for ages. But I was laughing too much to catch it.');
  return say('tansy',
    'Shh. They\u2019re almost asleep. They\u2019ve been almost asleep forever.',
    'Are you the one from the carving? You\u2019re shorter.',
    'There\u2019s a light in the hall below us that does everything I do, the wrong way round. If you catch it, come and tell me how.');
}

export const ORREL_WAKES: Line[] = say('orrel',
  'Mm. Is it morning?',
  'No. No, it wouldn\u2019t be. We saw to that.',
  'Oh. You\u2019re bringing them back. Was that wise?',
  'Keep it, dear, I only wanted a look at you. There are more at the mill. I\u2019ll have a word with the brambles.');

export const GIFT: Record<'wheel' | 'root', { ask: string; yes: string; no: string; done: Line[] }> = {
  wheel: {
    ask: 'The hub has a hollow the size of a light. If you give it one, the wheel turns again, and the light stays here for good. You need the other three to cross the wide water, so Tansy\u2019s root would go without.',
    yes: 'Give it to the wheel',
    no: 'Not yet',
    done: [
      { who: '', text: 'The wheel shudders, thinks it over, and turns. Somewhere behind the wall an oven sighs.' },
      { who: 'mirren', text: 'Oh. Oh, I\u2019ll have to find my apron. I\u2019m wearing my apron. I\u2019ll have to find some flour!' },
    ],
  },
  root: {
    ask: 'The root is cold, with a hollow in it the size of a light. If you give it one, it glows again, and the light stays here for good. You need the other three to cross the wide water, so Mirren\u2019s wheel would go without.',
    yes: 'Give it to the root',
    no: 'Not yet',
    done: [
      { who: '', text: 'The glow goes down into the root, and along it, and round every small door. One by one, the voices behind them stop.' },
      { who: 'tansy', text: '...Pip? Pip!' },
      { who: 'tansy', text: 'They\u2019re asleep. You did it. Now go away, please. Quietly. Thank you. Go away.' },
    ],
  },
};

/** What the other lights do, once one is given away. */
export const HOME = {
  away: 'The lights you had left in stones saw it from where they were, and have come home to the lantern. You carry three.',
  moths: ' Over at the mill, the moths have nothing left to look at. They will be back across the lane.',
  here: 'The other three lean out of the lantern to look. Then they settle down again, closer together.',
};

/** What somebody says when you ask the same thing twice. */
export const AGAIN: Record<string, Line[]> = {
  'Where are your shoes?': say('orrel', 'Still no shoes.', 'The moss doesn\u2019t mind. It would have said.'),
};

export const ENOUGH = 'It would take another light, and keep it. With fewer than three you could never cross the wide water. You leave it be.';
export const NOT_YET = 'It has a hollow the size of a light, but something tells you it wouldn\u2019t give it back. Better to ask somebody first.';
export const EMPTY = 'A hollow the size of a light. Your lantern is empty.';

export const LIGHTS: Record<LooseLight, string> = {
  shy: 'It climbs into the lantern as if it had been its own idea. You carry one light.',
  bait: 'It only wanted company.',
  weir: 'It smells of river. It holds on tight.',
  copy: 'It holds up a lantern of its own, sees yours, and gives in.',
};

export const CARVINGS: string[] = [
  'A hooded figure with a lantern. They are not putting a light into the stone. They are taking it out.',
  'Somebody in a hood, tucking a light in behind a weir, the way you would hide a present.',
  'A ring of people round one big stone, holding on to each other. Everyone is awake. Nobody looks tired yet.',
  'Somebody in a hood sits by a small bed. The lantern is shut, so as not to wake anyone. It didn\u2019t help.',
  'The sun, halfway down, with a rope round it. A great many hands are on the rope.',
  'Two hooded figures, facing each other. One lantern is full and one is empty. Someone has worn the empty one smooth, by touching it.',
];

export const VALLEY: Line[] = [
  { who: '', text: 'From up here you can see over the trees. The stones go on and on, all of them dark.' },
  { who: '', text: 'No. Not all of them. Far off, one is lit, and somebody is standing by it. A hood. A lantern.' },
  { who: '', text: 'They reach in and take the light out. Their lantern is very bright. It must be nearly full.' },
  { who: '', text: 'Then they look up, straight at you, and lift a hand.' },
];

export const mothLine = (s: State): string =>
  s.place === 'mill' && s.at[1] > 27 ? REMARKS.mothsBehind : mothsAt(s) && s.lit.some((k) => k === 'E' || k === 'F')
    ? 'They have settled in the glow, wing to wing. They always choose the lit stone nearest the lane.'
    : 'Moths, hundreds of them, asleep across the lane. A few lean towards your lantern, but it won\u2019t hold still for them.';

export const REMARKS = {
  after: 'Your light climbs back into the lantern. The stone stays awake. At the east end of the ledge there is a rope ladder, rolled up.',
  afterAgain: 'Your light climbs back into the lantern.',
  taken: 'It took its light back out of the stone, and the moss went with it.',
  takenEmpty: 'It took its light back out of the stone, and the moss went with it. Yours is empty, and it is too dark in there to follow.',
  mothsBehind: 'With no stone lit at the mill, the moths have settled across the lane again. The other way out is the hollow tree, on the far left of Underroot.',
  snail: 'A snail the size of a door, in the door. It draws in its eyes at your lantern. It isn\u2019t moving for anything that bright.',
  dark: 'It is too dark to walk there with an empty lantern.',
  ladder: 'A rope ladder, rolled up at the top. Of course it is.',
  ladderDown: 'You kick it over the edge. It unrolls all the way down, with a very satisfying clatter.',
  brambles: 'Brambles, wound so tight that they must be doing it on purpose.',
  water: 'Too wide to step over.',
  bump: 'It walked straight into a pillar! It is seeing stars. Quick, before it has its wits back.',
  slip: 'You almost had it. It ducks under your arm and is off to the other end of the hall.',
  slipAgain: 'Gone again, and quite pleased with itself. It would have to walk into something first.',
  turned: 'You went one way, so it went the other. It never looks where it is going, though.',
  back: 'That is the way you came in. You aren\u2019t done here yet.',
  mothsLane: 'The moths lift, all at once, and settle by the lane stone. That puts them right in the gap.',
  mothsFar: 'The moths lift, all at once, and pour across the water to the lit stone. The lane is clear.',
  mothsBack: 'With no lit stone to look at, the moths drift back to the lane.',
  over: 'It hovers over the water, watching you. It looks as if it would like company.',
  weir: 'It has settled out on the weir.',
};

export const wide = (need: number, have: number): string => {
  const n = ['no lights', 'one light', 'two lights', 'three lights', 'four lights', 'five lights', 'six lights'];
  return `That gap takes ${n[need]}. You carry ${n[have]}.`;
};
