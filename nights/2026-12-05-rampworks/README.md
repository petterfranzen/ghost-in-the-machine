# Rampworks — Night 2026-12-05

A one-thumb physics toy: **draw wooden ramps on a sunny hillside to guide a
rolling pebble down into its hollow.** Freehand lines you sketch become real
solid planks in a matter.js world, so every hill is solved by feel as much as
by planning.

## Which wish this follows

- **2026-12-02 (experiment).** New genre (a drawing/physics toy, not a lantern
  puzzle), new core mechanic (your stroke *is* the level geometry), new setting
  (daylight hills, no night, no lanterns, no grid). It differs from each of the
  last seven nights — pebble, rotatable mirrors, sapling, jar-sorting, flower
  blooming, seed nudging, mossy shelves, hedge-maze roguelike — in all three of
  genre, mechanic and setting.
- **2026-11-19 (structure).** A one-line hint per hill, every rule answers
  immediately, an ink bar you can see, Undo/Clear/Reset, steady integer-pixel
  drawing, a soft palette, reduced-motion respected.
- **2026-11-23.** TypeScript, sound-free, bundled static build.

## How to play

- **Hold and drag** on the hillside to draw a ramp (a preview follows your thumb;
  let go to lay it).
- **Tap a ramp** to rub it out. **Undo** removes the last one, **Clear** wipes
  them all.
- **Release** drops the pebble; **Reset** puts it back at the start with your
  ramps kept — it works even while the pebble is still rolling.
- The **ink bar** is your budget: the total length of ramps you may draw on a
  hill. While you drag, the bar shows the draft's cost live; past the ink left,
  the draft turns the warning colour and is trimmed to fit when you let go.
  Win by landing the pebble in the hollow.

## Goal, challenge, progress

The goal is the hollow on each hill; it is visible from the first frame. Clear
all **8 hills**, then keep going: each further pass gives you **less ink**
(5% per pass, floored at 90%) for the same hills, so the last third is about
economy and precision rather than new rules. Progress is the `Hill N` label and
the ink you used, shown when the pebble lands home; your best hill and pass are
remembered locally.

## Build and run

```sh
mise install        # node 24.22.2, typescript 5.7.2, esbuild 0.24.2
bash build.sh       # bundles to dist/ and runs the headless check
python3 -m http.server -d dist 8000   # then open http://localhost:8000
```

`build.sh` produces a static `dist/` (committed, since Pages serves it as is).
`dist/` must be opened over http (ES modules do not load from `file://`).

## Interactions

1. Hold and drag to draw a ramp — live ghost preview while you drag.
2. Tap a ramp to erase it.
3. Undo — remove the last ramp.
4. Clear — remove every ramp.
5. Release / Reset — drop the pebble, or return it and keep drawing.
6. `?` — the how-to-play card.
7. Idle: the pebble hovers with a dashed ring until you release it.

## How it was built

The interesting choice is that **the player's stroke becomes static collision
geometry**. A drag from A to B is turned into a static rectangle whose *top
surface* is the A–B line, so the pebble rolls along exactly the line you drew.
The subtle part: a rotated slab must be pushed **perpendicular** to its own
segment (by `thickness/2`) to put its surface on the line — offsetting by `+y`
in world space instead misplaces every slope while still looking plausible, and
the pebble quietly lands somewhere else. (Added to the log's Lessons.)

matter.js made the rolling, restitution and stacking easy; what it made hard was
*proving* a hill is beatable. So the level file carries, for each hill, a
**solution stroke**, and `tools/validate.mjs` replays that stroke headlessly in
node through the real `Game` class (bundled by `build.sh`, fixed 60 Hz step): no hill ships unless a stored solution actually
drives the pebble into the hollow (it prints the closest approach in pixels).
That is the substitute for a puzzle solver — the game is physics, so the honest
proof is "this drawing wins". The browser build then re-checks the real thing:
`tools/check.cjs` draws hill 1 with a genuine touch drag, releases, and asserts
the pebble gets home with no console errors and no sideways scroll.

Levels are pure data (`src/levels.json`): terrain polylines, stone pillars, an
ink budget and the solution stroke. Adding a hill is adding a row, not code.

## What I'd do next

- A moving platform or two, so timing joins geometry (the engine supports it;
  the hard part is proving a timed solution, so it was left out this night).
- A gentle "par ink" mark per hill, and a shareable seed for generated hills.

## Code Health

`cs review` could not run here: the sandbox's CodeScene CLI returns
`401 The user must reauthorize` (no valid token). Self-audit: every source file
is under 300 lines (largest `src/game.ts`, 231), functions are short with at most
two levels of nesting, the hills are data not code, and no block is duplicated.
