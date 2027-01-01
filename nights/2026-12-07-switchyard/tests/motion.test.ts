import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILD, Count, Glide, WORK_SECONDS, Works, easeOut, falling, part, settling } from '../src/motion.ts';

const plan = (id: number, level = 1, look = 'shoe') => ({ id, look, level, m: { level, look } });

test('the curves start at nothing and end where they should', () => {
  for (const f of [easeOut, falling]) {
    assert.equal(f(0), 0);
    assert.equal(f(1), 1);
    assert.equal(f(-1), 0);
    assert.equal(f(2), 1);
  }
  assert.equal(part(0.5, 0, 1), 0.5);
  assert.equal(settling(0), 0);
  assert.equal(settling(1), 0);
});

test('what stood there already is not put up again', () => {
  const works = new Works<{ level: number; look: string }>();
  works.adopt([plan(1)]);
  works.follow([plan(1)], 0.016);
  assert.equal(works.going.length, 0);
});

test('a machine goes up, gets better, turns into another and goes', () => {
  const works = new Works<{ level: number; look: string }>();
  works.adopt([]);
  works.follow([plan(1)], 0);
  assert.deepEqual(works.going.map((w) => w.kind), ['raise']);
  works.follow([plan(1)], BUILD / 2);
  assert.ok(!works.done);
  works.follow([plan(1)], BUILD);
  assert.ok(works.done);
  works.clear();
  assert.equal(works.going.length, 0);
  works.follow([plan(1, 2)], 0);
  assert.equal(works.going[0].kind, 'better');
  works.follow([plan(1, 3, 'twin')], 0);
  assert.deepEqual(works.going.map((w) => w.kind), ['turn'], 'the newest work takes the place of the last');
  works.follow([], 0);
  assert.deepEqual(works.going.map((w) => w.kind), ['gone']);
});

test('a machine changed where it stands is still noticed', () => {
  const works = new Works<{ level: number; look: string }>();
  const m = { level: 1, look: 'shoe' };
  works.adopt([{ id: 1, look: m.look, level: m.level, m }]);
  m.level = 2;
  m.look = 'twin';
  works.follow([{ id: 1, look: m.look, level: m.level, m }], 0);
  assert.equal(works.going[0].was?.look, 'shoe');
});

test('no work takes longer than a good half second', () => {
  for (const s of Object.values(WORK_SECONDS)) assert.ok(s <= 0.55);
});

test('a number runs to its new value and lands on it', () => {
  const c = new Count();
  assert.equal(c.show(100, 0), 100);
  assert.equal(c.show(50, 1000), 100);
  const mid = c.show(50, 1080);
  assert.ok(mid < 100 && mid > 50);
  assert.equal(c.show(80, 1080), mid, 'a new goal starts from what is showing');
  assert.equal(c.show(80, 2000), 80);
  assert.equal(c.show(10, 2001, false), 10);
});

test('a range slides, and then there is nothing left to draw', () => {
  const g = new Glide();
  g.step(new Map([['a', 10]]), Infinity);
  assert.ok(g.still);
  g.step(new Map([['a', 20]]), 0.016);
  assert.ok(!g.still);
  for (let i = 0; i < 120; i += 1) g.step(new Map([['a', 20]]), 0.016);
  assert.ok(g.still);
  for (let i = 0; i < 30; i += 1) g.step(new Map(), 0.016);
  assert.equal(g.all().length, 0);
});
