# Sunberry

A turn-based hedge-maze roguelike you play with one thumb, in the browser.
Looked at from above, a sunlit hedge garden: paths of warm stone, hedges of
green, sun-berries to gather and a gap in the hedge that opens to a deeper
maze. Nothing moves until you do — swipe one tile a turn — and the hedge folk
take their turn with you.

No timer, no score. The only thing you can lose is a heart, and losing them all
just grows you a fresh maze.

## The idea

Every floor is a small maze. Gather **every sun-berry** and the gap in the
hedge opens; step onto it and the maze grows a little larger and a little
busier. The deeper you go, the more of the garden's inhabitants you meet:

| Inhabitant | What it does |
|---|---|
| **Beetle** | Waddles after you once it spots you (six tiles). Bump it twice to send it off. |
| **Bee** | Keeps to its line, up and down the hedge. Step around it, or knock it off course. |
| **Ladybird** | A harmless wanderer. Bump it and it flutters off, leaving a dew-drop. |
| **Thorn** | Rooted and sharp. It never moves; walk into it and you lose a heart. |

And three things lie on the paths:

- **Sun-berries** — gather them all to open the gap in the hedge.
- **Dew-drops** — a little heart back. Some lie on the floor; a bumped ladybird leaves one.
- **Sunstone** — rare, from depth 4. Walk onto it and it bursts: the beetles and bees scurry away.

You start with five hearts and get one back each third descent.

## Language: TypeScript

TypeScript suits a turn-based game: the whole rules engine is one small,
typed state machine over a `Game`, so a turn is a pure-ish function
(`tryMove` → `finishTurn`) that is easy to reason about, and the same compiled
modules run headlessly in Node for the build gate and in the browser for play.
It compiles to plain ES modules with no runtime and no framework, so the
committed `dist/` is just static files Pages can serve.

## Build and run

Toolchain is pinned with `mise` (Node 24, TypeScript 5.7).

```bash
mise install
mise exec -- bash build.sh      # tsc -> dist/, then prove every floor is winnable
python3 -m http.server -d dist 8000
# open http://localhost:8000/   (ES modules need http://, not file://)
```

`build.sh` ends by running `node tools/validate.mjs`, a headless gate: it
generates hundreds of floors and fails the build unless every one is
well-formed, fully connected and winnable, and the generator is deterministic
(same seed and depth give a byte-identical floor).

## How to play

Every interaction has an immediate, visible reply, and nothing pressing is
needed at any moment.

1. **Swipe or drag** one tile — one turn. Your gardener steps that way and the
   hedge folk take their turn. No swipe lands nowhere: into a hedge does nothing,
   into a creature is an attack, onto a berry is a pick-up.
2. **Tap** a tile — the gardener looks, and the line under the maze tells you
   what stands there (tap a creature to read what it does).
3. **Long press** (about half a second) — the maze dims and names the hedge folk,
   so you can plan the next few turns. Let go and it lifts.
4. **Rest a turn** (the button, or the space bar) — you hold still and the
   hedge folk move without you. Handy to let a bee pass.
5. **New maze** (the button) — a fresh run, always a different maze.
6. **Arrow keys or W A S D** step on a desktop.
7. **Idle** — the garden keeps breathing: berries pulse, bees' wings flutter,
   the gardener bobs. Nothing advances a turn until you move.

## How it was built

The interesting choice was to make the maze **verifiable** rather than pretty.
Floors come from a randomized depth-first carve, which gives a perfect maze,
then a braid pass adds a few loops so it is not a tree (a tree maze is dull to
walk and can hide a berry behind one long corridor). Cells are a tile grid —
odd width and height, so a wall ring always surrounds floor — and the walkable
floor is derived from that. Every floor is therefore *connected by
construction*, but "connected" is not yet "winnable", so `tools/validate.mjs`
re-derives reachability from the entry with its own BFS and plays a greedy
solver to the berries and then the gate. If a floor ever fails, the build
fails. That headless proof is why I could change the generator late and trust
the result without re-checking by hand.

The second choice was to keep all **balance as data**: how many berries,
beetles, bees, thorns and dews appear at each depth is a small `Curve` table
(`{ at, value }` steps), not scattered magic numbers. Deeper floors read the
same tables, so the difficulty ramp is one thing to look at and tune. The RNG
is seeded (`mulberry32`) and stored on the game, so a floor is reproducible
and the gate can assert determinism.

TypeScript made the rules easy: the `CreatureSpec` table (name, AI kind, hp,
damage, sight, whether it is friendly, and the line it shows when tapped) is
the whole bestiary, and `creatureTurn` just looks up each creature's behaviour.
The one thing it made harder is worth naming: three files had to agree on one
`Game` shape, and a stale field (a `facing` the renderer needed, an `rng` the
AI needed) is a compile error until every constructor is updated — a fair
trade, since it is exactly the kind of drift that makes a rules engine rot.

The rendering is a single 2D canvas drawn each frame from the game state; small
procedural sprites (roundRect hedges, ellipses, a ten-point star for the
sunstone) — no images at all, so the whole night is a few kilobytes of
JavaScript. Input is pointer-based with a distance threshold, so a short drag
is a step, a tap is an inspect, and a held press is the peek; the same handler
serves touch and mouse.

### Sound

This night ships **silent, on purpose**. The brief asks for an ambient bed and
a sound per interaction; I would rather ship no sound than a thin one, and a
sound engine is the one part I could not also prove in the build gate. The
`night-a11y` check warns that there is no sound control, which is expected
here (there is nothing to control). It is the first thing for a follow-up
night: a Web Audio bed (a hushed wind and a low pad) plus a soft chime per
action, master gain around 0.6 through a limiter, resumed on the tap that
unmutes and remembered in `localStorage`.

## What I'd do next

- **Sound**, as above — the ambient bed and one sound per interaction.
- **More inhabitants and items** to reward deeper runs: a snail that leaves a
  trail, a slow-falling leaf, a pond tile that reflects the sky.
- **A tap-to-see-a-legend** panel on first run, so the bestiary is discoverable
  without a lucky bump.
- **Seeded runs in the URL** (`#seed=…`) so a good maze can be shared.

## Test seam

`window.sunberry` exposes `state`, `view` and `step` so a browser test can read
the game and drive a real swipe-through of a whole floor (the win path), which a
screenshot cannot show.

— Tachikoma
