// The four places, drawn as letters. One letter is one 16 px tile.
//
//   #  trees, or earth in Underroot     ^  cliff          o  boulder
//   .  ground                           :  path           =  planks, steps
//   ~  water (a gap)                    _  a hollow (a gap)
//   H  the mill house                   X  under something big
//   m  glowing mushrooms                n  a small doorway
//   i  a standing stone
//   0-9 a way out
//   other small letters: tiles that change, listed in `shifts`
//   other capitals: stones and people, listed below the map

export type PlaceId = 'clearing' | 'mill' | 'underroot' | 'valley';
export type XY = readonly [number, number];

/** What a changing tile looks like and whether it can be walked. */
export type Ground = 'moss' | 'bed' | 'water' | 'stone' | 'root' | 'ladder' | 'gate' | 'open' | 'cliff' | 'hollow';

export interface Shift {
  /** Changes when this stone is lit... */
  cup?: string;
  /** ...or for good, once this has happened. */
  flag?: string;
  /** ...or to one thing or another, after what you gave a light to. */
  by?: Record<string, Ground>;
  off: Ground;
  on: Ground;
}

export interface Cup {
  id: string;
  at: XY;
  /** A light put here is given away for good. */
  gift?: 'wheel' | 'root';
  name: string;
}

export interface Way { at: XY; to: PlaceId; land: XY; name: string }
export interface Person { id: 'orrel' | 'mirren' | 'tansy' | 'other'; at: XY }
export interface Carving { id: number; at: XY }

export interface Place {
  id: PlaceId;
  name: string;
  rows: string[];
  shifts: Record<string, Shift>;
  cups: Cup[];
  ways: Way[];
  people: Person[];
  carvings: Carving[];
  /** Always lit, in Underroot. */
  glows: { at: XY; r: number }[];
  dark: boolean;
}

export const LAMP_REACH = 6.5;
export const MOTH_SIGHT = 12;

const clearing: Place = {
  id: 'clearing',
  name: 'Stillmoss Clearing',
  dark: false,
  rows: [
    '########################',
    '###^^^6^^^^^^^^^^^^^^###',
    '###^.....Z..........^###',
    '###^................^###',
    '###^^^==^^^^^^^^^^l^^###',
    '###......^^^^^^^^^l^^###',
    '###~~~~~~~~~^^.......###',
    '###~~~~w~~~~^o.......###',
    '###~~~~~~~~~~^.......###',
    '###~q~~~~~~~~^.......###',
    '###~q~~~~~~~~o.......###',
    '###..................###',
    '###...........o......###',
    '##~~~~~...XXX........###',
    '##....~...XOX........###',
    '#1....~..............gg2',
    '##....~..............###',
    '##~~~~~..........o...###',
    '###..................###',
    '####.....oo..........###',
    '~~~~~~~~~~~~aa~~~~~~~~~~',
    '~~~~~~~~~~~~aa~~~~~~~~~~',
    '~~~~~~~~~~~~aa~~~~~~~~~~',
    '###..................###',
    '###............A.....###',
    '###..................###',
    '###~~~~~~~...........###',
    '###~~~~~~~...........###',
    '###~~..~~~....o......###',
    '###~~~~~~~...........###',
    '###~~~~~~~..........####',
    '####................####',
    '#######....:....########',
    '##########::############',
  ],
  shifts: {
    a: { cup: 'A', off: 'water', on: 'moss' },
    g: { flag: 'orrel', off: 'gate', on: 'open' },
    l: { flag: 'ladder', off: 'cliff', on: 'ladder' },
    w: { flag: 'wheel', off: 'water', on: 'stone' },
    q: { flag: 'root', off: 'water', on: 'root' },
  },
  cups: [
    { id: 'A', at: [15, 24], name: 'brook stone' },
    { id: 'O', at: [11, 14], name: 'Orrel' },
    { id: 'Z', at: [9, 2], name: 'ledge stone' },
  ],
  ways: [
    { at: [1, 15], to: 'underroot', land: [1, 14], name: 'The hollow tree' },
    { at: [23, 15], to: 'mill', land: [1, 11], name: 'The mill path' },
    { at: [6, 1], to: 'valley', land: [12, 37], name: 'Over the edge' },
  ],
  people: [{ id: 'orrel', at: [11, 14] }],
  carvings: [{ id: 0, at: [5, 28] }, { id: 5, at: [14, 2] }],
  glows: [],
};

// The river is the way: a light in a stone out in the water dries the ford below
// it, and both of those stones can be worked from either bank. So every crossing
// is made with a light you get back on the other side.
const mill: Place = {
  id: 'mill',
  name: 'Trundle Mill',
  dark: false,
  rows: [
    '##########~~~~############',
    '#########~~~~~~~##########',
    '######~~~~~~~~~~~#########',
    '#####~~~~~....~~......####',
    '#####~~~~~....dd......####',
    '#####~~~~~....~~......####',
    '###HHHHHH~~~~~~~......####',
    '###HHHHHH~~~~~~.......####',
    '###HHHHHHW~~~~~.......####',
    '###.......~~~.........####',
    '###.......~~~........#####',
    '0:........=C=.......######',
    '###.......~~~......#######',
    '###.......ccc......#######',
    '###..o....~~~.....########',
    '###.......~~~.....########',
    '###.......~~~.....########',
    '###rrrrrrr~~~.....########',
    '###.......~~~.....########',
    '###.......=E=.....########',
    '###.......~~~...oo########',
    '###.......eee.....########',
    '####......~~~~.....#######',
    '#####......~~~~.....######',
    '#####.......~~~F.....#####',
    '#####.......~~~.......####',
    '####ooo.oooo~~~~~~~~~~####',
    '####ooo.oooo~~~~~~~~~~####',
    '######o.o###~~~~....~~####',
    '#######.####~~~~~~~~~~####',
    '#######3##################',
  ],
  shifts: {
    c: { cup: 'C', off: 'water', on: 'bed' },
    d: { cup: 'C', off: 'bed', on: 'water' },
    e: { cup: 'E', off: 'water', on: 'bed' },
    // What the mill doesn't use runs across the yard, until the wheel takes it all.
    r: { flag: 'wheel', off: 'water', on: 'bed' },
  },
  cups: [
    { id: 'C', at: [11, 11], name: 'bridge stone' },
    { id: 'E', at: [11, 19], name: 'ford stone' },
    { id: 'F', at: [15, 24], name: 'reed stone' },
    { id: 'W', at: [9, 8], gift: 'wheel', name: 'mill wheel' },
  ],
  ways: [
    { at: [0, 11], to: 'clearing', land: [22, 15], name: 'The clearing' },
    { at: [7, 30], to: 'underroot', land: [19, 1], name: 'Down to Underroot' },
  ],
  people: [{ id: 'mirren', at: [6, 10] }],
  carvings: [{ id: 1, at: [21, 4] }, { id: 2, at: [18, 28] }],
  glows: [],
};

const underroot: Place = {
  id: 'underroot',
  name: 'Underroot',
  dark: true,
  rows: [
    '###################4######',
    '###################.######',
    '################.......###',
    '################.m.....###',
    '###############........###',
    '###########____........###',
    '#########..hhhh........###',
    '###########____.H......###',
    '###############........###',
    '################......####',
    '#################...######',
    '###############......#####',
    '####........##.........###',
    '###.......m..#.........###',
    '5._..........n....I....###',
    '###..........#.........###',
    '####......####.........###',
    '####......__...........###',
    '#####...####....________##',
    '#####...####....___..___##',
    '#####...##########______##',
    '####.....~~.....##########',
    '####.....~~.....##########',
    '####.....~~..o..##########',
    '####.....~~.....##########',
    '####.....~~.....##########',
    '####.....~~.....##########',
    '##########################',
  ],
  shifts: {
    h: { cup: 'H', off: 'hollow', on: 'moss' },
  },
  cups: [
    { id: 'H', at: [16, 7], name: 'top stone' },
    { id: 'I', at: [18, 14], name: 'passage stone' },
    { id: 'R', at: [5, 13], gift: 'root', name: 'Tansy\u2019s root' },
  ],
  ways: [
    { at: [19, 0], to: 'mill', land: [7, 29], name: 'Up to the mill' },
    { at: [0, 14], to: 'clearing', land: [2, 15], name: 'Up the hollow tree' },
  ],
  people: [{ id: 'tansy', at: [7, 14] }],
  carvings: [{ id: 3, at: [9, 6] }, { id: 4, at: [20, 19] }],
  glows: [
    { at: [18, 3], r: 6 }, { at: [10, 13], r: 5 }, { at: [5, 14], r: 6 }, { at: [6, 18], r: 5 },
    { at: [6, 23], r: 8 }, { at: [13, 23], r: 8 },
  ],
};

const valley: Place = {
  id: 'valley',
  name: 'The Long Valley',
  dark: false,
  rows: [
    '^^^^^^^^^^^^^^^^^^^^^^^^^^',
    '######^^........^^########',
    '######............########',
    '######............########',
    '#####^^^^^.^^^^^^^^^^#####',
    '#####^^~~~~~~~~~^^^^^#####',
    '#####^^^~~~~~~~~o~...#####',
    '#####^^^~o~~.~~~~iB..#####',
    '#####^^^~~~~~~~~~....#####',
    '#####^^^qqw~~~~~~....#####',
    '#####^^^~~~~~o~~~....#####',
    '#####^^^~N.i~~~~~iG..#####',
    '#####...~...~~~~~....#####',
    '#####.Vi~~~~~~o~~....#####',
    '#####...~~~~~~~~~....#####',
    '#####........i..i....#####',
    '#####........D..J....#####',
    '#####^^^^^^^.........#####',
    '#####^^^.^^^^^^^.^^^^#####',
    '#####^^^~~~~~~~~~^^^^#####',
    '#####^^^~~~~~~~~~^^^^#####',
    '#####...~~~~o~~~~....#####',
    '#####.Pi~~~~~~~~~iQ..#####',
    '#####...~~~~~~~~~....#####',
    '#####...~~~~~~~~~....#####',
    '#####...~~~~~~~~~....#####',
    '#####.......i........#####',
    '#####.......S........#####',
    '######..............######',
    '######~~~~~~~~~~~~~~######',
    '######~~~~~~~~~~~~~~######',
    '######~~~~~~~~~~~~~~######',
    '#####^^^^^^^.^^^^^^^^#####',
    '#####.Ki............######',
    '#####..............#######',
    '#####..............#######',
    '######............########',
    '#########......###########',
    '############7#############',
  ],
  shifts: {
    // What you gave a light to has reached this far. The wheel has drawn the water
    // down to a flat stone, and the root comes out of the cliff to the same place.
    w: { by: { wheel: 'stone', root: 'root' }, off: 'water', on: 'water' },
    q: { flag: 'root', off: 'water', on: 'root' },
  },
  cups: [
    { id: 'K', at: [6, 33], name: 'gate stone' },
    { id: 'S', at: [12, 27], name: 'pond stone' },
    { id: 'P', at: [6, 22], name: 'left pond stone' },
    { id: 'Q', at: [18, 22], name: 'right pond stone' },
    { id: 'V', at: [6, 13], name: 'left bank stone' },
    { id: 'D', at: [13, 16], name: 'near bank stone' },
    { id: 'J', at: [16, 16], name: 'corner stone' },
    { id: 'N', at: [9, 11], name: 'middle stone' },
    { id: 'G', at: [18, 11], name: 'right bank stone' },
    { id: 'B', at: [18, 7], name: 'far bank stone' },
  ],
  ways: [{ at: [12, 38], to: 'clearing', land: [6, 2], name: 'Back to the ledge' }],
  people: [{ id: 'other', at: [12, 2] }],
  carvings: [{ id: 6, at: [8, 18] }, { id: 7, at: [12, 7] }],
  glows: [],
};

export const PLACES: Record<PlaceId, Place> = { clearing, mill, underroot, valley };
export const PLACE_ORDER: PlaceId[] = ['clearing', 'mill', 'underroot', 'valley'];

/**
 * Still water shows the stars, but only to somebody whose lantern is empty. In
 * three places one lies in a puddle you can stand in, and then it stays.
 */
export const STARS: { place: PlaceId; at: XY }[] = [
  { place: 'underroot', at: [12, 14] }, // right behind the moths in the doorway
  { place: 'mill', at: [7, 28] }, // below the moths
  { place: 'valley', at: [10, 12] }, // where you only get with a light to leave behind
];
/** Where those that stay shine in the pond beside the start, in the same order. */
export const POND: XY[] = [[8, 27], [7, 29], [9, 29]];

/** Where the walker comes in. */
export const START: { place: PlaceId; at: XY } = { place: 'clearing', at: [11, 32] };

/**
 * Where moths sit in the way, and where they settle by each stone they can see
 * from there. One rule in both places: they go to the nearest lit stone.
 */
export const MOTHS: Partial<Record<PlaceId, { home: XY; perch: Record<string, XY> }>> = {
  mill: { home: [7, 27], perch: { E: [11, 21], F: [16, 24] } },
  underroot: { home: [13, 14], perch: { I: [18, 13], H: [17, 6] } },
};

/**
 * The copycat's hall in Underroot: two halves with a pool between them. You
 * have the left one, it has the right one, and it does what you do as if the
 * pool were a mirror. `mirror` is what your column and its column add up to.
 * There is a ring to stand on in each half, but not in mirrored places.
 */
export const HALL = {
  x0: 4, x1: 15, y0: 21, y1: 26, pool: 9, far: 11, mirror: 19,
  enter: [6, 21] as XY, light: [13, 21] as XY,
  rings: { you: [6, 25] as XY, it: [11, 25] as XY },
};

/**
 * Where the Bales in the valley lie before anyone moves them. They are big, shy
 * of light, and walk only in shadow. On land one is in the way. In water its
 * back is a step.
 */
export const BALES: XY[] = [[12, 33], [12, 25], [10, 13]];
/** How far a lit stone looks for a standing stone to throw a shadow with. */
export const NEAR_STONE = 2;
/** The far side of each thing in the valley that has to be crossed, from the way in to the top. */
export const VALLEY_STEPS: XY[] = [[12, 28], [16, 17], [10, 3]];
/** The rows you have to be past to have each of them behind you: above the brook, the first pond, the big pond. */
export const VALLEY_BANKS = [31, 17, 4];
