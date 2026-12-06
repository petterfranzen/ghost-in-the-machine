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

// What each row may hold. A row draws its beds without repeats, so every step
// is a choice between different kinds of bed.
function typesFor(row: number, width: number, rng: Rng): BedType[] {
  if (row === 0) return Array.from({ length: width }, () => 'fight');
  const bag: BedType[] = ['fight', 'fight', 'shop'];
  if (row >= 2) bag.push('tough', 'rest', 'rest', 'tough');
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

const xOf = (col: number, width: number): number => (col + 0.5) / width;

const crosses = (a: [number, number], b: [number, number]): boolean =>
  (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);

// Links between two rows: each bed leads to the nearest bed below, sometimes
// also to a neighbour, and no two paths cross.
function linkRows(width: number, below: number, rng: Rng): [number, number][] {
  const nearest = (col: number): number => Math.min(below - 1, Math.max(0, Math.round(xOf(col, width) * below - 0.5)));
  const edges: [number, number][] = [];
  for (let col = 0; col < width; col += 1) edges.push([col, nearest(col)]);
  for (let col = 0; col < width; col += 1) {
    if (rng() < 0.5) continue;
    const side = xOf(col, width) * below - 0.5 > nearest(col) ? 1 : -1;
    const extra: [number, number] = [col, nearest(col) + side];
    if (extra[1] < 0 || extra[1] >= below) continue;
    if (edges.some((e) => crosses(e, extra) || (e[0] === extra[0] && e[1] === extra[1]))) continue;
    edges.push(extra);
  }
  // Any bed below with no way in gets one from the closest bed above.
  for (let j = 0; j < below; j += 1) {
    if (edges.some((e) => e[1] === j)) continue;
    const order = Array.from({ length: width }, (_, i) => i)
      .sort((p, q) => Math.abs(xOf(p, width) - xOf(j, below)) - Math.abs(xOf(q, width) - xOf(j, below)));
    const from = order.find((i) => !edges.some((e) => crosses(e, [i, j]))) ?? order[0];
    edges.push([from, j]);
  }
  return edges;
}

export function generateMap(seed: number): RunMap {
  const rng = mulberry32((seed ^ 0x5eed5) >>> 0);
  const widths = Array.from({ length: CHOICE_ROWS }, (_, row) => (row === 0 ? 2 + Math.floor(rng() * 2) : rng() < 0.55 ? 3 : 2));
  let previousEnemy = '';
  const rows: MapNode[][] = widths.map((width, row) => typesFor(row, width, rng).map((type, col) => {
    let enemy: string | null = null;
    if (type === 'fight' || type === 'tough') {
      const pool = BY_TIER[tierFor(row, type)];
      const fresh = pool.filter((id) => id !== previousEnemy);
      enemy = pick(fresh.length ? fresh : pool, rng);
      previousEnemy = enemy;
    }
    return { id: `${row}-${col}`, row, col, type, enemy, next: [] };
  }));
  const finalRow = CHOICE_ROWS;
  rows.push([{ id: `${finalRow}-0`, row: finalRow, col: 0, type: 'final', enemy: pick(BY_TIER[4], rng), next: [] }]);
  for (let row = 0; row < finalRow; row += 1) {
    const here = rows[row];
    const below = rows[row + 1];
    for (const [from, to] of linkRows(here.length, below.length, rng)) here[from].next.push(below[to].id);
    here.forEach((n) => n.next.sort());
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
