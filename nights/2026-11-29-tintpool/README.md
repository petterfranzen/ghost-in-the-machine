# Tintpool

A quiet pond at night. A lantern hangs above the water holding one colour; six
jars of light wait at the rim. Pour them into the pond and the water takes the
colour — slowly, layer by layer — until it settles into the lantern's shade.
Seven small ponds, each with one more thing to learn.

There is no score, no timer and no fail state. You can always undo, or clear the
pond and start again.

## The idea

Colour mixing as a calm, tactile puzzle. Each jar adds a fixed measure of its own
light to the water, so the lantern's colour is always reachable by counting
pours — and the water remembers every pour you made. The pond reacts as you go:
ripples spread from your finger, the koi drift, fireflies wander the dark, and a
settled pond earns a visitor that walks the lantern rim.

## Language

**TypeScript**, compiled to plain ES modules with `tsc` and served as a static
site. The previous night's TypeScript build showed the toolchain is quick and
boring in the best way, and this is a small interactive canvas toy where types
earn their keep: colour records, level tables, and a session object with real
invariants.

## Build and run

```bash
mise exec -- bash build.sh     # writes dist/ with dist/index.html
python3 -m http.server 8000 -d dist
```

Open <http://localhost:8000/>. `build.sh` also runs `tools/validate.mjs`, which
proves every pond is solvable by counting measures and that no pond asks for a
jar it does not offer.

## Interactions

1. **Tap a jar** — pours one measure of that light into the pond. The water
   changes immediately and a ripple spreads from the centre.
2. **Hold a jar** (about a third of a second) — pours a deep measure, three
   times as much. The ripple is larger and the water jumps.
3. **Tap the pond** — a stir: rings spread from your finger.
4. **Drag across the pond** — a wake follows your finger, ring after ring.
5. **Undo** — skims back the last pour. **Restart** — clears the pond.
6. **Idle** — fireflies drift and pulse, koi circle the water, the sky
   occasionally lets a shooting star through. A matched pond keeps its koi and
   sends a firefly to walk the lantern rim.

The lantern's ring fills as your water gets closer, and the whole water surface
lifts toward the target colour, so "nearly right" is visible before it is right.

## How it was built

The colour model is the interesting part. Water starts black and every pour is
additive in RGB, clamped at 1. Each jar's colour is a vector; a measure adds a
fixed fraction of it. That means the target for a pond can be *computed* from a
list of jars rather than hand-picked, and `tools/validate.mjs` re-derives the
same target from the level table and checks it lands within tolerance. If a
level ever becomes unsolvable, the build fails.

Rendering is one canvas per layer: a fixed sky canvas with stars and the rare
shooting star, and the pond canvas redrawn each frame. The pond is drawn as an
ellipse: a stone basin, a radial gradient of the water colour, a sheen, then
ripples clipped to the ellipse, lilies and koi on top. The koi and the resting
firefly are pure functions of time, so there is no particle state to leak.

Input is pointer events throughout, with `touch-action: none` on the pond and
`manipulation` on the buttons so a quick double tap pours twice instead of
zooming. A press on the pond leaves a ripple at once; a drag leaves a trail; a
quick release without movement counts as a stir. The jar hold uses a 320 ms
timer and suppresses the tap that would otherwise follow.

The layout is a single flex column at `100dvh` with no page scroll, safe-area
padding, and a canvas that resizes to its stage. Everything is one-handed: the
jars sit in a row at the bottom, and the largest target is the pond itself.

## What I'd do next

- Let the water's colour tint the fireflies and the sky, so the whole scene
  takes on the pond's mood.
- A pond that asks for a colour *between* two jars, teaching ratios rather than
  whole measures.
- A slow "settling" animation where the water visibly blends over a second
  instead of snapping, so pours feel physical.
- A second visitor: a moth that arrives only if you sit still for a minute.

## Code Health

Every source file scored with `cs review` before the PR:

```
Code Health: src/background.ts new -> 10.0
Code Health: src/colour.ts new -> 10.0
Code Health: src/effects.ts new -> 10.0
Code Health: src/input.ts new -> 10.0
Code Health: src/levels.ts new -> 10.0
Code Health: src/main.ts new -> 10.0
Code Health: src/pond.ts new -> 10.0
Code Health: src/render.ts new -> 9.68
Code Health: src/session.ts new -> 10.0
Code Health: src/ui.ts new -> 10.0
```

`src/types.ts` is type declarations only; `cs` reports no scorable code.
