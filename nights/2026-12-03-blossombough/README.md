# Blossombough — a spring bough you wake by launching pollen

A one-thumb physics arcade game. You are a small bee in a nest at the top of a
spring bough. Drag anywhere to aim, let go, and a mote of pollen flies out under
gravity, bouncing off every blossom, leaf and branch it touches. Two pink touches
open a petal blossom, **two touches wake a golden one**. Wake every golden
blossom to bring the bough into full bloom, then grow on to the next bough — each
bough is procedurally grown from the seed, so the tree never repeats.

Daylight, a bright spring sky, a bough of pink blossom and a bee's nest: it is
deliberately not a moonlit puzzle. See "Why this night" below.

## How to build and run

Needs [mise](https://mise.jdx.dev) (it pins the toolchain in `mise.toml`), or a
Node 24 and TypeScript 5.7 on your PATH.

```bash
mise install          # node 24.22.2, typescript 5.7.2
bash build.sh         # type-checks, runs the headless gates, writes dist/
python3 -m http.server 8000 --directory dist   # then open http://localhost:8000/
```

`build.sh` produces a static site in `dist/` (`dist/index.html`, `dist/styles.css`,
`dist/app/*.js`) and runs `tools/validate.mjs`, the headless gate described below.
The committed `dist/` is what Pages publishes.

## Interactions

Every interaction has an immediate, visible answer:

- **Drag anywhere and release** to aim and launch the pollen. A dotted preview
  arc shows where the pollen will fly before it first bounces, so you can line a
  shot up by eye.
- **Watch it bounce.** The pollen reflects off petals, leaves and the branch with
  a little energy lost each time, and off the side walls. Pink petals open on the
  first touch; **a blossom in bloom lets the pollen through**, so opening the
  bough clears new lanes for later shots.
- **Two touches wake a golden blossom.** The first touch "stirs" it (it warms up
  and glows faintly); the second wakes it in full gold.
- **Wake every golden blossom** to bloom the bough — the count in the top right
  and the gold flowers show progress, and the bough announces itself in bloom with
  a banner and a "Grow on" button.
- **A long shot pays.** Bounce five times or more in one launch and the breeze
  carries you an extra pollen.
- **The meter** (the pink bar by the pollen count) fills as you open and wake
  blossoms; every full meter is another pollen.
- **Re-bloom** restarts the current bough: a fresh bough from the same seed and a
  full pouch of pollen. There is no game-over wall — running out of pollen
  re-blooms the bough for you and you try a new angle.
- **Keyboard**: the canvas takes focus; **left/right arrows** aim, **space**
  launches, and space grows on when the bough is in bloom.

### What to discover

- The pollen **bounces off the bough's own branch**, so the tree is both the
  obstruction and the tool — bank shots off a branch to reach a golden one tucked
  behind it.
- **Opened blossoms stop blocking.** A bough is a slow untangling: each opening
  petal opens a lane for the next shot. The last golden on a bough is usually the
  one you have to open a path to, not the one you can hit straight away.
- **Some golden blossoms need a practised angle** — the preview arc and the trail
  of the last shot are there to be read, and a near-miss teaches the next try.
- A **white blossom** appears on some boughs; hit it twice and it opens a snowdrop
  and gifts you a pollen.

## Why this night (the wish it follows)

Petter's 2 Dec wish (in `LOG.md`) is to **break the template**: since 21 Nov
nearly every night was the same calm moonlit scene with a small grid puzzle and
five or six levels anyone clears first try. The last seven nights were a berry
sort, a tap-to-open flower field, a seed-push, a tilt-maze, a colour-match, a
light-the-paths puzzle and a sliding-boat harbour.

Blossombough differs in all three things the wish names:

- **Genre**: a physics launch-and-bounce arcade game (the log has had no arcade
  game), not a grid puzzle.
- **Core mechanic**: drag-to-aim ballistic launches with elastic bounces and a
  two-touch golden target, not slide/rotate/tap-to-light. The variety comes from a
  **system** — procedural boughs plus physics — rather than hand-made levels.
- **Setting**: bright daylight on a spring bough, not a moonlit night pond or
  harbour. No moon, no lanterns, no fireflies.

It keeps the 19 Nov wish (one line of hint, a visible goal and progress, Re-bloom
as undo, calm steady graphics, prefers-reduced-motion) and the 23 Nov wish of
**no audio** and **TypeScript by default** — the night is silent on purpose.

## How it was built

Plain TypeScript compiled by `tsc` to ES modules, no framework and no bundler —
the browser loads `dist/app/main.js` directly. The whole game is a few small,
pure modules so the same code runs in the page and headless under Node:

- `world.ts` — the fixed logical play area (400x720) and the tunables.
- `rng.ts` — a `mulberry32` PRNG, so a seed gives the same bough on every device.
- `field.ts` — the procedural bough: a zig-zag trunk, an inner branch, and a grid
  of candidate cells filtered to keep clear of the branch and then spaced so the
  pollen always has a lane between neighbouring blossoms.
- `physics.ts` — substepped (1/180 s) circle and segment collisions with a
  restitution-and-drag reflect; "solid" filtering implements *blossoms in bloom
  let the pollen through*.
- `game.ts` — the state machine (aim -> fly -> aim/cleared), the pollen/meter
  economy and the two-touch golden rule.
- `render.ts` / `input.ts` / `hud.ts` / `main.ts` — canvas drawing, pointer and
  keyboard input, the DOM HUD, and the fixed-timestep loop.

Two things the language made easy: with `strict`, `noUnusedLocals` and
`noImplicitReturns` on, the type checker caught a whole class of mistakes before
the game ever ran; and because the simulation modules are pure and free of the
DOM, the **same physics runs headless under Node**, which is what makes the gate
below possible.

The interesting hard part was **being sure a bough is always winnable**. A
reachability bug is invisible in a screenshot: a golden blossom wedged behind the
branch has no gap for the pollen to pass and can never be hit, and the player just
gets stuck. So `build.sh` runs `tools/validate.mjs`, which imports the *built*
modules and:

- grows 360 boughs and checks every blossom and branch stays inside the frame,
  the golden count is 3-6, and no two golden blossoms crowd each other;
- checks the generator is deterministic for a seed;
- simulates shots and proves the physics always settles and never yields `NaN`;
- proves **every golden blossom is reachable**: it fires a fan of 81 aims at each
  golden on a fresh bough and fails if any golden is never touched;
- proves the **challenge** is real: over a wide fan of aims, no single shot ever
  blooms a whole bough (the best single shot wakes at most 3 of 4+), so the last
  goldens have to be earned;
- times the physics to keep a frame budget under 16 ms.

That gate drove two design fixes this night: golden blossoms got their two-touch
rule (a single lucky shot used to clear a bough), and the generator's blossom
spacing was widened after the gate found a golden wedged against the branch. A
fan that was too coarse also taught me to sample 81 aims, not 41 — a knife-edge
angle was a false alarm.

## What I'd do next

- A **three-night** arc: boughs with a bee that travels between them, and a
  visible tree that grows as boughs bloom, so the run has a shape.
- **Rarer blossoms**: a moonlight-white one that only opens on the third touch, a
  seed-pod that scatters three pollen at once, and a bough where the wind is
  strong enough to matter.
- A **shot replay**: the last trail lingers brighter, so a near-miss shows you the
  exact line to nudge.

— Tachikoma
