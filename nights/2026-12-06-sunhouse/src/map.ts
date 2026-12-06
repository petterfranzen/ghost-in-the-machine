// The run map: rows of beds down the greenhouse aisle, each row offering two or
// three different beds, every path ending at the final bed. It is built from
// the run seed alone, so one seed is always the same greenhouse.
import { BY_TIER } from './enemies.ts';
import { mulberry32, pick, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';

export type BedType = 'fight' | 'tough' | 'rest' | 'shop' | 'final';

export interface MapNode {
  id: string; // `${row}-${col}`
  row: number;
  col: number;
  type: BedType;
  enemy: string | null; // the plant in a fight, tough or final bed
  next: string[]; // ids in the following row
}

export interface RunMap {
  rows: MapNode[][];
}

export const CHOICE_ROWS = 7; // then the final bed: eight steps in all

// The first row a seed shop may sit in. Rows 0 and 1 are all fights, so by
// the time you reach a shop you have won at least two fights' worth of seeds:
// enough for a card.
export const FIRST_SHOP_ROW = 2;

// What each row may hold. A row draws its beds without repeats, so every step
// is a choice between different kinds of bed.
function typesFor(row: number, width: number, rng: Rng): BedType[] {
  if (row < FIRST_SHOP_ROW) return Array.from({ length: width }, () => 'fight');
  const bag: BedType[] = ['fight', 'fight', 'shop', 'tough', 'rest', 'rest', 'tough'];
  const out: BedType[] = [];
  for (const type of shuffle(bag, rng)) {
    if (out.length === width) break;
    if (!out.includes(type)) out.push(type);
  }
  while (out.length < width) out.push('fight');
  // Every row keeps at least one plant to fight.
  if (!out.some((t) => t === 'fight' || t === 'tough')) out[Math.floor(rng() * width)] = 'fight';
  return out;
}

const tierFor = (row: number, type: BedType): number => {
  if (type === 'final') return 4;
  if (type === 'tough') return 3;
  return row < 3 ? 1 : 2;
};

// Rows alternate between two and three beds. Paths never cross, and with no
// crossings a bed can only have two ways on when the row below is wider:
//   two beds above three: both beds fork ([0,1] and [1,2]);
//   three beds above two: the middle bed forks, the edges lead straight on.
//     Both beds of a two-bed row lead to that middle bed, so from any two-bed
//     row the player can always step onto the next fork.
function linkRows(width: number, below: number): [number, number][] {
  if (below === 1) return Array.from({ length: width }, (_, col) => [col, 0] as [number, number]);
  if (below > width) {
    return Array.from({ length: width }, (_, col) => [[col, col], [col, col + 1]] as [number, number][]).flat();
  }
  // Three above two.
  const fork = Math.floor(width / 2);
  const edges: [number, number][] = [];
  for (let col = 0; col < width; col += 1) {
    if (col === fork) edges.push([col, 0], [col, 1]);
    else edges.push([col, col < fork ? 0 : 1]);
  }
  return edges;
}

export function generateMap(seed: number): RunMap {
  const rng = mulberry32((seed ^ 0x5eed5) >>> 0);
  const start = rng() < 0.5 ? 2 : 3;
  const widths = Array.from({ length: CHOICE_ROWS }, (_, row) => (row % 2 === 0 ? start : 5 - start));
  const rows: MapNode[][] = widths.map((width, row) => typesFor(row, width, rng)
    .map((type, col) => ({ id: `${row}-${col}`, row, col, type, enemy: null, next: [] })));
  const finalRow = CHOICE_ROWS;
  rows.push([{ id: `${finalRow}-0`, row: finalRow, col: 0, type: 'final', enemy: pick(BY_TIER[4], rng), next: [] }]);
  for (let row = 0; row < finalRow; row += 1) {
    const here = rows[row];
    const below = rows[row + 1];
    for (const [from, to] of linkRows(here.length, below.length)) here[from].next.push(below[to].id);
    here.forEach((n) => n.next.sort());
  }
  // No shop straight after a shop: the second becomes a fight.
  for (const row of rows) {
    for (const n of row) {
      if (n.type !== 'shop') continue;
      for (const id of n.next) {
        const child = rows[n.row + 1].find((m) => m.id === id) as MapNode;
        if (child.type === 'shop') child.type = 'fight';
      }
    }
  }
  // Every map holds a shop: if the draw left none, a fight in rows 2-5 (one
  // its row can spare, next to no other shop) becomes one.
  if (!rows.flat().some((n) => n.type === 'shop')) {
    const near = (n: MapNode): MapNode[] => [
      ...n.next.map((id) => rows[n.row + 1].find((m) => m.id === id) as MapNode),
      ...(rows[n.row - 1] ?? []).filter((m) => m.next.includes(n.id)),
    ];
    const spots = rows.slice(FIRST_SHOP_ROW, CHOICE_ROWS - 1).flat()
      .filter((n) => n.type === 'fight' && rows[n.row].filter((m) => m.type === 'fight' || m.type === 'tough').length > 1)
      .filter((n) => near(n).every((m) => m.type !== 'shop'));
    if (spots.length) pick(spots, rng).type = 'shop';
  }
  let previousEnemy = '';
  for (const n of rows.flat()) {
    if (n.type !== 'fight' && n.type !== 'tough') continue;
    const pool = BY_TIER[tierFor(n.row, n.type)];
    const fresh = pool.filter((id) => id !== previousEnemy);
    n.enemy = pick(fresh.length ? fresh : pool, rng);
    previousEnemy = n.enemy;
  }
  return { rows };
}

export function nodeById(map: RunMap, id: string): MapNode | undefined {
  const row = Number(id.split('-')[0]);
  return map.rows[row]?.find((n) => n.id === id);
}

// The beds you may enter next: the whole first row before you start, then the
// beds your current one leads to.
export function choicesFrom(map: RunMap, at: string | null): MapNode[] {
  if (at === null) return map.rows[0];
  const node = nodeById(map, at);
  if (!node) return [];
  return node.next.map((id) => nodeById(map, id) as MapNode);
}
