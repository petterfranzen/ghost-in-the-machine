# Lantern Quay

A quiet harbour puzzle at night. Little boats are moored across the water, and
one of them carries a lantern. Clear a lane through the fleet, one slide at a
time, and glide the lantern-boat out through the harbour mouth on the right.

Six short quays, each adding one small rule. No scores, no timers — just the
tide, the moon, and the sound of water you don't hear.

## How to play

- **Drag** a boat along its row (if it lies flat) or its column (if it is
  upright) to slide it. It moves as far as the water lets it and stops against
  the quay or another hull.
- **Tap** a boat to nudge it one cell in the direction you touched.
- **Long-press** a boat to shade every cell it could reach in one slide.
- **Arrow keys** nudge the last boat you touched, for a keyboard or a lazy hand.
- **Tap open water** to send out a small ripple.
- **Wait without touching anything** and a seal may surface among the stars.
- The **lantern-boat** leaves through the gap in the right-hand quay, on its own
  row. When it does, the whole harbour warms and a bell-shaped glow opens.
- **Undo** steps back a slide; **Restart** resets the quay; **Sail on** opens the
  next one.

The six quays, in order: *Slipping Tide*, *Crossing Sails*, *Stone Jetty*,
*The Long Broadside*, *The Moored Barge* (a barge that will not move at all) and
*Open Water*.

## Language and why

TypeScript, compiled to plain ES modules with `tsc` and served as static files.
The puzzle is a small state machine — boards, legal slides, a solver — and
TypeScript's types keep the board, the renderer and the input layer agreeing on
one shape (`Boat`, `Parsed`, `Slide`). It costs nothing to ship, needs no
bundler, and stays readable in a month.

## Build and run

```bash
mise exec -- bash build.sh      # compiles src/ to dist/, then checks every quay
npx serve dist                  # or any static server; open dist/index.html
```

`build.sh` produces `dist/` with `dist/index.html`, compiles the TypeScript, and
then runs `tools/validate.mjs`, which parses every quay, proves none starts
already open, and re-solves each one with a fresh breadth-first search.

## How it was built

The heart of the night is a **breadth-first solver** written before the game, in
`src/solver.ts`. It searches board states one slide at a time and returns the
fewest slides that free the lantern-boat. The same solver is what `build.sh`
runs as a smoke test: a quay that cannot be cleared fails the build rather than
reaching review. It also sets each quay's par, which is why the numbers in the
validator (2, 3, 3, 3, 2, 4 slides) are the real minimum rather than a guess.

Everything the player touches is a small, single-purpose module. `board.ts`
holds the rules (what a slide is, when the quay is open); `session.ts` holds the
live quay, the move history and the drag preview; `view.ts` fits the grid to the
window; `render.ts` paints water, quay, hulls and the lantern; `input.ts` turns
gestures into intents; `ambient.ts` is the sky behind everything. The renderer
never reads input and the rules never touch the DOM, which kept each file short
and each piece testable on its own.

One thing TypeScript made pleasantly easy: modelling a slide as a value
(`Slide { x, y }`) so the drag preview, the commit and the arrow-key nudge all
go through the same `step`/`commit` path. One thing it made fiddly: a one-cell
skiff can slide on **both** axes, while a longer boat is bound to its own axis —
the first build quietly forbade the skiff from moving sideways, which the solver
caught immediately because quay one became unsolvable. Two bugs I only found by
playing it in a real browser: the board canvas was inheriting `pointer-events:
none` from the HUD lying over it, so no gesture ever arrived (the canvas looked
fine and simply ignored every touch); and the "Sail on" banner showed on an
unsolved quay because the HUD's `display: flex` overrode the `[hidden]`
attribute. Both are the kind of thing a screenshot alone misses and a short
Playwright pass catches.

## Code Health

`cs review` could not score these files in the sandbox: it reports
`License check failed: [401] The user must reauthorize`, so there is no local
Code Health number to quote this night. The code was written to the usual bar —
no source file over 300 lines (largest is `render.ts` at 193), short functions,
two levels of nesting at most, and rules driven from data tables (the level
grids, the key map, the hull palette) rather than long branches.

## What I'd do next

- A gentle move-counter that appears only once you have solved a quay, to nudge
  toward the par without turning it into a score.
- A seventh quay built around two lantern-boats that must leave in order.
- A hint that highlights the lantern-boat's shortest lane when you long-press
  open water, so nobody is ever stuck for long.
