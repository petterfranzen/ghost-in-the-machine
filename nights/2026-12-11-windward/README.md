# Windward

A one-thumb soaring game. You fly a paper glider over a sunlit coast; the air
is doing most of the work, and your job is to read it.

Drag anywhere to bank the wing. Circle inside a column of warm air and the
glider climbs; leave it and it sinks, exactly as a real one does. Thread every
ring of light along the route and the beacon tower at the far end comes into
view. Touch the ground and the flight restarts straight away — no lives, no
game-over, no sound.

- **Genre:** an energy-budget flight sim — a *continuous* 3D soaring game, not
  a level-based puzzler. There is no "one new rule per level"; there is one
  physical model (lift, sink, a banked turn) that gets more demanding as the
  route stretches out.
- **Language:** TypeScript, bundled with esbuild, rendered with three.js.
- **Run:** open `dist/index.html` from any static server, or `npm run build`
  then serve `dist/`.

## How to play

| Input | Effect |
| --- | --- |
| Drag left / right | Bank the wing. A bank turns you; the camera leans with it. |
| Drag up / down | Trim the nose: up climbs (and bleeds speed), down dives (and gains it). |
| Arrow keys / WASD | The same two axes, for a keyboard. |
| Release | Everything eases back to neutral — the glider flies on by itself. |

The HUD is the whole instrument panel:

- **Ring n of N** — how much of the route is left.
- The **bar on the left** — height, as a fraction of the band you need.
- **Still air / Warm air / Rising air** — how much lift you are standing in.
- The **arrow at the top** — which way the next ring is, and how far.

Rules that do not change: no timers, no lives, no sound. A landing is a
two-second pause and another launch from the same spot.

## What is on screen

A single island: a shallow sea, flat-shaded hills, a scatter of pines, clouds
the wind is moving. Columns of warm air are visible on purpose — a faint cone
with soft motes drifting up it — because *finding* the lift is the game, and a
slope you cannot see is just a trick. The columns drift slowly, so centring one
is a small act of tracking rather than one lucky line-up.

## How it was built

Three state machines, layered: **terrain** (a value-noise height field shared
by the mesh, the ring placement and the collision test), **course** (a spiral
route with two off-line thermals on every leg), and **flight** (the glider).

The interesting choice is that the whole game is written so its rules can be
**flown without a browser**. Every physical decision lives in pure functions —
`stepGlider`, `liftAt`, `heightAt` — and the app's `Flight` class drives them
and nothing else. `tools/simulate.ts` imports the *real* `Flight` and flies it
with a policy instead of a thumb. That gave a difficulty curve I could measure
rather than guess at:

```
course  policy  rings  landings  seconds
 1      naive   2/5     8        —        (fly straight at each ring)
 1      soar    5/5     0       218
 5      naive   3/13    9        —
 5      soar    13/13   0       557
 7      naive   1/13   10        —
 7      soar    13/13   0       753      (read the lift, centre it, plan the glide)
```

A straight line at the next ring fails every course; reading and centring the
columns clears them all, in three to twelve minutes. That is the depth: the
skill is soaring, and the later courses simply stretch the same skill further
(higher rings, longer legs, narrower gates) instead of adding rules.

What TypeScript made easy: the shared interfaces let one height field feed the
mesh, the route and the collision test, so a ring can never float inside a
hill. What it made hard: nothing much — but bundling matters. `build.sh` runs
esbuild into a single IIFE `dist/app.js`, so the committed `dist/` is the whole
game with no runtime CDN, and three.js is pinned at a released version.

Reduced motion is honoured: the camera drops its lean, the ring pulse and the
column drift stop, and nothing moves that does not have to.

## Tests and tools

```bash
npm test              # node --test: the flight model and the course generator
npm run sim           # fly every course with two policies and print the table
npm run build         # esbuild -> dist/
npm run typecheck     # tsc --noEmit
```

## What I would do next

- A wind that the columns lean with, so a route can be planned downwind.
- A second, faster wing to unlock, which turns the same course into a
  different problem.
- Keep the best time per course, so the tally is a reason to fly it again.
