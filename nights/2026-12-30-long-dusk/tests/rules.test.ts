import assert from 'node:assert/strict';
import test from 'node:test';
import { HALL, PLACES, PLACE_ORDER, MOTH_HOME } from '../src/places.ts';
import { DIZZY, beside, blockedBy, closest, copyStep, fresh, ground, inHall, lamplit, mothsAt, pathTo, sceneOver, steps, tile, useCup, walkFrom } from '../src/rules.ts';
import type { XY } from '../src/places.ts';
import { REMARKS, goal, lightsOut, mothLine } from '../src/story.ts';
import type { State } from '../src/rules.ts';
import { hallSteps, solve } from '../tools/solve.ts';

const r = solve();
const late = (gift: 'wheel' | 'root'): State => ({
  ...fresh(), lantern: 3, lit: [gift === 'wheel' ? 'W' : 'R'],
  flags: { shy: true, bait: true, weir: true, copy: true, orrel: true, barefoot: true, [gift]: true },
});

test('every map is a rectangle and everything on it stands where it should', () => {
  for (const p of Object.values(PLACES)) {
    for (const row of p.rows) assert.equal(row.length, p.rows[0]!.length, `${p.id}: ${row}`);
    for (const v of p.ways) {
      assert.match(p.rows[v.at[1]]![v.at[0]]!, /\d/);
      assert.equal(tile({ ...fresh(), place: v.to, lantern: 1, flags: { orrel: true } }, ...v.land), 'walk');
    }
  }
});

test('there is no way to get stuck for good', () => assert.deepEqual(r.stuck, []));

test('the slice can be finished with either choice, and not without one', () => {
  assert.ok(r.best.wheel && r.best.root);
  assert.equal(r.best.neither, undefined);
});

test('barefoot is learned in the third place, before the choice', () => {
  assert.ok(r.first.barefoot! > r.first.orrel!);
  assert.ok(r.first.wheel! > r.first.barefoot! && r.first.root! > r.first.barefoot!);
});

test('every carving can still be reached from everywhere, after the last scene too', () => {
  assert.deepEqual(r.lost.slice(0, 5), []);
});

test('the ledge stone gives its light back once the scene is over', () => {
  const s: State = { ...late('root'), at: [9, 3] };
  const lit = useCup(s, 'Z')!;
  assert.equal(lit.lantern, 2);
  const done = sceneOver(lit);
  assert.equal(done.lantern, 3);
  assert.deepEqual(done.lit, ['R']);
  assert.ok(done.flags.seen);
  assert.equal(sceneOver(done), done);
});

test('the game can say what is in the way', () => {
  const s: State = { ...fresh(), place: 'underroot', at: [16, 14] };
  assert.equal(blockedBy({ ...s, lantern: 1 }, [9, 14]), 'snail');
  assert.equal(blockedBy({ ...s, at: [19, 1] }, [18, 14]), 'dark');
  const m: State = { ...late('root'), place: 'mill', at: [7, 29] };
  assert.equal(blockedBy(m, [7, 25]), 'moths');
  assert.equal(blockedBy({ ...m, at: [7, 20] }, [7, 28]), 'moths');
  assert.equal(mothLine(m), REMARKS.mothsBehind);
  assert.notEqual(mothLine({ ...m, at: [7, 20] }), REMARKS.mothsBehind);
});

test('an empty lantern at the door of Underroot sends you for a light, and says where they are', () => {
  const s: State = { ...fresh(), place: 'underroot', at: [19, 1], lit: ['A', 'C', 'F'], flags: { shy: true, bait: true, orrel: true, weir: true } };
  const g = goal(s, ['clearing', 'mill', 'underroot']);
  assert.match(g.now, /Fetch a light/);
  assert.match(g.hint, /sluice stone at the mill/);
  assert.match(goal({ ...s, lantern: 1 }, ['underroot']).now, /does what you do/);
});

const hall = (at: XY, copy: XY, dizzy = 0): State => ({ ...fresh(), place: 'underroot', at, copy, dizzy });

test('the copycat can be caught, but it takes a plan', () => {
  const way = hallSteps(hall(HALL.enter, HALL.light), HALL.enter);
  assert.ok(way && way.length >= 8 && way.length <= 14, `${way?.length} steps`);
});

test('the copycat slips away when you walk up to it with its wits about it', () => {
  const r = copyStep(hall([10, 23], [13, 23]), [11, 23]);
  assert.equal(r.did, 'slip');
  assert.ok(!beside(r.s.at, r.s.copy));
});

test('a copycat that walks into a pillar stands still for a few steps, and can be caught', () => {
  const bump = copyStep(hall([8, 23], [15, 25]), [9, 23]);
  assert.equal(bump.did, 'bump');
  assert.equal(bump.s.dizzy, DIZZY);
  const next = copyStep(bump.s, [10, 23]);
  assert.deepEqual(next.s.copy, [15, 25]);
  assert.equal(next.s.dizzy, DIZZY - 1);
  assert.equal(copyStep(hall([15, 23], [15, 25], 1), [15, 24]).did, 'caught');
});

test('running straight at the copycat does not work', () => {
  let s = hall(HALL.enter, HALL.light);
  for (let n = 0; n < 40; n++) {
    const w = walkFrom(s);
    const st = pathTo(w, closest(w, s.copy).at)[0];
    if (!st || !inHall(st.at)) break;
    const r = copyStep(s, st.at);
    assert.notEqual(r.did, 'caught');
    s = r.s;
  }
});

test('the hint says where the lights you put down are', () => {
  assert.equal(lightsOut({ ...fresh(), place: 'underroot', lit: ['H', 'A'] }), 'You left lights in the brook stone in the clearing and the top stone here.');
  assert.equal(lightsOut({ ...fresh(), lit: ['F'] }), 'You left one in the far bank stone at the mill.');
  assert.equal(lightsOut(late('root')), '');
});

test('a stone gives back what you put in it, but a gift stays given', () => {
  const s: State = { ...fresh(), lantern: 1 };
  assert.deepEqual(useCup(useCup(s, 'A')!, 'A'), s);
  assert.equal(useCup(s, 'W'), null, 'not before you know what it costs');
  assert.equal(useCup(late('wheel'), 'W'), null);
  assert.equal(useCup(late('wheel'), 'R'), null, 'only one of them');
});

test('giving a light away brings the others home', () => {
  const s: State = { ...late('root'), lantern: 1, lit: ['A', 'F', 'H'], flags: { barefoot: true } };
  const t = useCup(s, 'R')!;
  assert.equal(t.lantern, 3);
  assert.deepEqual(t.lit, ['R']);
});

test('moths go to the nearest lit stone, and leave when the wheel turns', () => {
  const s: State = { ...fresh(), place: 'mill' };
  assert.deepEqual(mothsAt(s), MOTH_HOME);
  assert.deepEqual(mothsAt({ ...s, lit: ['F'] }), [18, 23]);
  assert.deepEqual(mothsAt({ ...s, lit: ['E', 'F'] }), [7, 26]);
  assert.equal(mothsAt(late('wheel')), null);
});

test('the snail only moves for an empty lantern', () => {
  const s: State = { ...fresh(), place: 'underroot', lit: ['I'] };
  assert.equal(tile({ ...s, lantern: 1 }, 13, 14), 'snail');
  assert.equal(tile(s, 13, 14), 'walk');
});

test('barefoot crosses gaps as wide as the lights you carry, and no wider', () => {
  const s: State = { ...fresh(), at: [12, 19], flags: { barefoot: true } };
  assert.ok(!steps({ ...s, lantern: 2 }, s.at).some((t) => t.over.length));
  assert.ok(steps({ ...s, lantern: 3 }, s.at).some((t) => t.over.length === 3));
  assert.ok(!steps({ ...s, lantern: 3, flags: {} }, s.at).some((t) => t.over.length));
});

test('without a light you do not walk into the dark', () => {
  const s: State = { ...fresh(), place: 'underroot' };
  assert.equal(lamplit(s, 22, 13), false);
  assert.equal(tile(s, 22, 13), 'dark');
  assert.equal(tile({ ...s, lantern: 1 }, 22, 13), 'walk');
});

test('the way out is the same in both directions', () => {
  for (const id of PLACE_ORDER) for (const v of PLACES[id].ways) assert.ok(PLACES[v.to].ways.some((b) => b.to === id));
  assert.equal(ground({ ...fresh(), flags: { orrel: true } }, 22, 15), 'open');
});
