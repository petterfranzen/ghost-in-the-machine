# Lantern Moss: The Long Dusk

The sun stopped halfway down, a hundred years ago. You have a hood, an empty
lantern and a clearing full of dark stones. Walk around, find the lights that
wandered off, and work out what the stones are for.

This is the first four of five places in a small exploration RPG that grew out of
[Lantern Moss](../2026-11-01-lantern-moss/). The original stays as it was.
[DESIGN.md](DESIGN.md) says where it's heading.

## How it plays

Tap where you want to go, or hold your thumb down to lead. Tap a stone, a person
or a light to walk up and use it. Arrow keys, Enter, M and Escape work on a
keyboard. The forest mostly tells you things without words. If you want them, Hint
at the top points at what you're after. Each tap more tells a bit more, up to three
steps, and none of them gives the whole answer away. Close the page whenever you like:
you come back to the tile you stood on.

One rule carries the whole game: **a light left in a stone changes the place
around it, and a light you carry is your own reach.**

```mermaid
flowchart TD
  A[Stillmoss Clearing<br>two lights, a bridge, Orrel wakes] --> B[Trundle Mill<br>a stone that moves the river, moths, a light on the dam]
  B --> C[Underroot<br>the light that copies you]
  C --> D[Barefoot<br>moss grows under you on still water]
  D -->|the hollow tree is now a shortcut| A
  D -->|ponds you passed earlier| E[Carvings on the islands]
  D --> F{Give one light away for good}
  F -->|Mirren's wheel| G[The pond drops, a stepping stone shows]
  F -->|Tansy's root| H[A root grows up through the pond]
  G --> I[The ledge above the clearing]
  H --> I
  I --> J[What you see from up there]
  J --> K[The Long Valley<br>tall stones, and shadows the Bales follow]
  K -->|move them out of the way, or into the water as steps| L[The other Lantern, at the top]
  L --> M[The lights go out, and you see where the sun is tied]
```

Four places, four people to talk to, four lights, eight carvings and one choice
that stays made. Nothing chases you and nothing counts down. The walk is saved on
the device after every step. Sound is off until you turn it on. The first page asks
once, and after that it's in the menu. Reduced motion is respected.

The light in Underroot stands across a pool and is your mirror image. There
are two rings on the floor, one on each side, and the light comes over when both of
you stand on yours. The rings are not mirror images, so walking straight to your own
never does it. The pillar on its side is what can put you out of step.

In the valley, tall stones stand next to some of the small ones. Leave a light in a
small stone and the tall one throws a long shadow. The Bales, big shy grass-eaters,
like the shade. One that stands in it walks to its far end, and stays there when you take
the light back. On land a Bale is in the way. In still water its back is a step. The first
one stands in a gap and shows you this, one pond needs its Bale moved around a corner,
and the big pond needs one Bale moved five times, each from where the last shadow left it.
What you gave a light to has reached the big pond too: the wheel has drawn the water down
to a flat stone, or the root has grown out of the cliff. Both are the same step on the way
up. If you finished the game before the valley was there, your walk carries on: go up to
the ledge and over the edge.

For the carvings, the map shows how many each place holds and how many you've seen.
Stand still for a while and moths gather and drift the way to go. They only lead to what
can be done now, one step at a time: to the stone first, if the carving behind it needs
a light there. Until you have hopped once, the nearest water you could cross barefoot
shows how: moss grows from bank to bank and a pale you goes over. Close to a carving
the moss starts to glimmer, in a ring that gets smaller the longer you look.

There is one more thing, which nothing in the game mentions, and nothing needs. If you'd
rather find it yourself, stop here; `DESIGN.md` gives it away.

## How it's made

TypeScript on a plain canvas, no runtime dependencies. All pixel art is drawn in
code and all sounds are made in code. The font is Alegreya (SIL Open Font
Licence).

| File | What it does |
| --- | --- |
| `src/places.ts` | The four maps as text, with stones, ways, people, carvings and stars |
| `src/rules.ts` | Every rule, with no screen or clock in it |
| `src/story.ts` | Every word in the game |
| `src/plan.ts` | What can be done from here, and the shortest way to what comes next |
| `src/lead.ts` | Where the moths drift and the moss glimmers |
| `src/main.ts` | Walking, camera, talking, menus |
| `src/art.ts`, `src/valley-art.ts`, `src/pixels.ts`, `src/map.ts` | The drawing |
| `src/save.ts`, `src/sound.ts` | Saving, sound |

## Build and check

```sh
bash build.sh                         # writes dist/, which is what the site serves
node --test tests/*.test.ts           # rules and saves
node tools/solve.ts                   # walks every state, fails on a dead end, a lost carving or star, or a trail that misleads
node tests/play.mjs root              # plays it through by touch, one choice
node tests/play.mjs wheel out 1280 800  # the other, on a desktop, with pictures
node tests/return.mjs                 # old saves, the last scene after a reload, stars, hints, keys, boxes, the map
node tests/hall.mjs                   # the light that copies you: ordinary ways in, and tapping about
node tests/luck.mjs                   # how far tapping at random gets you with each puzzle
```

The `.mjs` tests need Playwright and a Chromium. Add `calm` last to play
with reduced motion. The solver looks past the endings too. It finds 14,322 states, 2,104
of them in the valley, no dead end, and all eight carvings and three stars within
reach from every one of them. It also follows the moths from each state, 28,703 with the places they pass, to see
that every step can be done. The shortest way to the ledge is 18 moves with the root and 20
with the wheel. The valley takes 17 more with either.
