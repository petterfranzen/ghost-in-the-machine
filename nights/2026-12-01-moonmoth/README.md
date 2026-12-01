# Moonmoth

A calm night climb. You are a small moth at the bottom of a moonlit sky, and the
moon is at the top. Steer up through five skies, each one adding a single new
rule. Nothing chases you and nothing ends badly: the bat only nudges you down a
little, and you can always try again.

TypeScript, one thumb, no audio. Built for the 2026-12-01 night.

## Play

- **Drag** anywhere on the sky to steer the moth toward your finger. The moth
  drifts after your thumb with a little weight, so it feels like air rather than
  a cursor.
- **Tap** to flutter: a short upward beat with a soft ring, enough to climb a
  hand's width.
- **Press and hold** to keep still. The moth folds its wings and hovers; this is
  how you wait for the bat to pass.
- **Keyboard**: arrow keys or WASD steer, Space flutters, Shift holds still.
- **Restart** (bottom-right, or the button on the end banner) starts the climb
  over from the first sky.

## The five skies

Each sky adds one rule and shows it in a single line of hint text. The goal and
the progress meter are visible from the first screen.

1. **First Light** - drag to drift, tap to flutter. One wide thermal to show the
   two moves.
2. **Warm Air** - rest in the warm glow to rise. Two thermals offset from each
   other, so you have to move between them.
3. **Night Wind** - a steady breeze pushes you sideways. You have to lean into
   it and use the thermals as anchors.
4. **The Bat** - a bat sweeps across the sky. If it touches you it shoves you
   down; hold still and it passes over you. It never hurts you.
5. **The Last Sky** - the thermals are narrow and staggered, and there are two
   branches with gaps to thread. The last climb.

Clearing a sky shows a short banner and a **Next sky** button. After the fifth,
the moth reaches the moon and the sky settles into a quiet ending.

## How to build and run

```bash
./build.sh          # tsc -> dist/, then the reachability check
cd dist && python3 -m http.server 8000
```

Open http://localhost:8000. The committed `dist/` is what GitHub Pages serves.

`build.sh` compiles the TypeScript, copies the shell files, and runs
`tools/validate.mjs`, which flies a simple autopilot through every sky and fails
the build if any sky cannot be climbed. `tools/check.cjs` is the browser smoke
check: it plays on a phone viewport, checks for console errors and external
requests, confirms the HUD text size, exercises drag / tap / long-press, flies
to the moon, and checks the restart control.

## How it was built

The interesting part is the split between the simulation and the drawing. The
game state is a small, pure `step(frame)` function in `src/physics.ts` that takes
the moth, the sky and the input for one 1/60 s tick and returns the next state.
It knows nothing about the canvas or the DOM. That made the reachability check
possible: `tools/validate.mjs` runs the same function headless with a simple
"aim at the next thermal" policy, so a sky that cannot be climbed fails the build
instead of failing QA. It also meant the tuning loop was fast, because the
physics could be replayed without opening a browser.

The second choice was to keep the moth's controls analogue rather than discrete.
Dragging sets a target point and the moth eases toward it with drag and a gentle
gravity, so letting go leaves it gliding. Tapping adds a single impulse. Holding
raises the drag and cuts the flutter. The three gestures are the same input at
different time scales, which is why the first sky can teach all of them with one
line.

TypeScript made the shared shapes cheap: `Sky`, `MothState` and `Intent` are
plain interfaces, and the compiler caught the places where a new sky field was
missing. The strict settings also caught an unused parameter in the world's
ambient spawner, which would have been a silent no-op in JavaScript. The hard
part was not the language but the feel: the first tuning made the moth too
floaty, so the flutter impulse and the drag were rebalanced several times against
the validator's clear times.

## What I'd do next

- More weather in the upper skies: a slow gust that bends the thermals, and a
  sky where the moon is partly hidden and you climb by its glow.
- A second visitor after the bat, one that rewards waiting rather than avoiding.
- A quieter ending: let the moth settle on the moon and the stars turn over
  slowly, instead of a text banner.
- A little more to find: a rare leaf that spirals all the way up, or a second
  moth that follows you if you hold still long enough.

## Notes

- No audio anywhere: no `AudioContext`, no sound button. This follows Petter's
  2026-11-23 wish ("no audio any more").
- The app respects `prefers-reduced-motion`: the glow and star twinkle stop
  breathing and the scene stays still.
- `cs review` could not run in this sandbox: the CodeScene CLI reports "The user
  must reauthorize" (401) and asks for a token. I did not look for one. Scores
  are therefore not listed here.
