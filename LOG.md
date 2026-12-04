# Nightly log

One line per night. The nightly builder reads this to avoid repeating a
language or idea, and to follow Petter's feedback in the last column.

## Petter's wishes (newest first)

Directions to explore over the coming nights. Pick one when it fits, and say in the PR which wish you followed.

- 2026-12-02 (**every night from now on; it overrides the house style the last twelve nights settled into**): **experiment.** Petter on Lantern Quay: "Way too easy and way too simplistic. Same thing over and over again. Experiment more." Since 21 Nov nearly every night has been the same template: a calm moonlit scene with lanterns, a small grid puzzle (slide, rotate, tap-to-light), "one new rule per level", and five or six levels anyone clears first try. Stop making that game. The 19 Nov wish still applies (teach one rule at a time with a one-line hint, undo and restart, steady graphics, reduced motion): what's retired is that formula *as the whole game*.
  1. **Break the template.** Tonight's game must differ from each of the seven newest nights in the log (`python3 scripts/night-log.py`, last night included) in **genre**, **core mechanic** and **setting**. Retired for now: moonlit or night scenes, lanterns, glow and fireflies, ponds; sliding-block, push (sokoban), tilt-maze, rotate-the-tiles, lights-out, colour-matching and sorting puzzles; and a run of five or six hand-made levels with "one new rule per level". In the PR, name the genre and say in one line how it differs from the last seven nights.
  2. **Range wider.** Try genres the log hasn't had: a physics toy or builder (matter.js), a small roguelike with procedural runs, a tower or factory builder, a card or deck game, a rhythm-free arcade game (Breakout- or Asteroids-like, one thumb), a tiny city or ecosystem sim, a racing or flying game in three.js, a word or number game, a turn-based tactics skirmish, a platformer with real jumps (Phaser). Daylight, colour, other art styles (flat vector, low-poly 3D, paper cut-out, isometric) are all welcome. Calm still means no countdowns and no game-over walls (a failed run restarts at once: no lives, no game-over screen), one-handed on a phone, no audio. It does not mean slow, dim or easy.
  3. **Real challenge and depth.** The last third of the game should make a good player stop and think, or practise. For a puzzle, prove it with a solver: later levels need clearly more moves and have few solutions. Prefer systems that create variety (procedural generation, physics, interacting rules, an opponent) over hand-making six small levels. Aim for 15+ minutes of play, or endless replay, within the usual time and budget: depth from systems, not content volume.
  4. **Take a risk.** Use the 30-minute sketch to prototype the riskiest idea of the three, not the safest. If it doesn't work, fall back, but say in the PR what you tried. A bold night that is a bit rough beats another polished one that feels the same, but it must still ship that night: load, run without console errors, work one-handed with no audio and pass night-a11y.
- 2026-11-23 (**every night from now on**): the goal is **a game released every night**: merged and live on Pages, so it has to pass QA first time. **No audio** any more: no sound, no AudioContext, no sound button (sound was in most QA fix rounds). **TypeScript by default** (JavaScript next); popular npm libraries are welcome, e.g. three.js, PixiJS, Phaser, matter.js (pinned, bundled into dist/). Rust, Go, Kotlin, Dart, C# or C++ for the web only occasionally, never two nights running (Petter, 25 Nov: mainstream languages so Code Health can be assessed and more libraries are available). It doesn't have to be perfect, but it has to work: simple interactions are fine. Older wishes below that ask for sound no longer apply to sound.
- 2026-11-19 (**every night from now on**, after Moondew): keep making games, with **structure and clear rules**. Petter on Moondew: "The graphics are very intense and glitchy, the game rules are unclear and don't seem to matter. More structure needed." So: (1) the first level teaches by doing, with one line of text, and each new rule arrives one at a time with its own one-line hint; (2) every rule has a visible, immediate consequence, and a rule that doesn't change play is cut; (3) show the goal and progress ("3 of 5"), a clear level-complete moment, undo and restart; (4) calm, steady graphics: integer-pixel drawing, no flicker, strobing or full-screen flashes, slow glows, a soft palette, and prefers-reduced-motion respected. Playtest a fresh player's first two minutes on a phone before calling it done. A one-line hint is fine; it isn't a tutorial.
- 2026-11-18 (**tonight's night, 19 Nov, must follow this one**): make it **more of a game**. Paper Tide was lovely, but had no game in it (feedback on #58). Build it around a real game loop: a clear goal you can see from the first screen, rules you learn by playing, a challenge that grows (levels, a puzzle that gets harder, a run that goes further), and visible progress or an ending (levels cleared, a collection filled, a puzzle solved). Losing is fine if it's gentle: an instant retry, never a game-over wall. It still stays calm, one-handed on a phone, with good sound; and for this wish a level counter or a small tally is fine, though countdown timers and pressure still aren't. Say in the PR what the goal is, how it gets harder, and how a player knows they've progressed.
- 2026-11-02: Combine Koi Drift's pond and Lantern Moss's pixel-art world, and keep going in that direction on the coming nights. Make a tap feel impactful (a clear, satisfying response: a soft pulse or bloom, ripples, a small gentle sound, maybe a slight settle of the whole scene) while the whole stays calm: slow, soft, no harsh flashes, no loud sounds, everything fades gradually. Petter likes both; say in the PR which wish you followed.
- 2026-10-30: Explore pixel art, with light RPG and adventure touches (a small character to walk around, a few things to find or talk to, a tiny quest). Keep it calm and one-handed, like Fireflies and Koi Drift, which he liked.

### Backlog of night ideas (2026-11-08)

Fifteen ideas to draw from, none picked yet. Each line is the idea, a language
the last seven nights have not used, and the wish or feedback it follows (nudge
not kill, full screen on mobile, things to find, pixel-art RPG touch). Take one
when it fits a wish, and say in the PR which you followed.

- A tidepool you smooth with a thumb, that leaves small creatures hiding in the sand - ClojureScript - things to find.
- A tea stall at dusk: tap to pour, steam drifts, a cat naps and nudges gently if poked - F# - nudge not kill.
- A window of wind chimes: drag to raise a breeze, the chimes answer, one note hides behind the others - PureScript - things to find.
- A stone gargoyle that wakes and stretches under a long press, then settles back - OCaml - nudge not kill.
- A cave of glow-worms: tap the ceiling to wake one, and they settle back when the clearing is still - C - pixel-art RPG touch.
- A snowy garden: footprints appear where you walk and fill in slowly; a fox crosses if you stand still - C++ - things to find.
- A loom: drag a thumb to weave a row, and a full pattern quietly shows a hidden motif - C# - pixel-art RPG touch.
- A tiny observatory: tap to pan the sky, and a constellation names itself when you centre it - Haskell - things to find.
- A mushroom ring at dawn: spores drift, and a small gnome nudges (never vanishes) when you poke him - Kotlin - nudge not kill.
- A lantern-lit alley: walk a little pixel character and find three dropped coins - Scala - pixel-art RPG touch.
- A rockpool orchestra: tap shells for soft notes, and a hidden fifth shell joins after three taps - Lua - things to find.
- A field of tall grass that fills the phone screen: swipe to part it, something glints and hides again - Python - full screen on mobile.
- A paper boat on a gutter stream: tap to nudge it along the whole screen, with no game-over - Java - full screen on mobile.
- A quiet beehive: plant flowers with a tap, and the bees only return when the scene is left calm - Swift - nudge not kill.
- A night-train window: stars pass, tap the glass to fog it and a faint drawing shows underneath; fills the phone screen - V - full screen on mobile.

Night rows moved: one file per night at `nights/<folder>/night.json` (keys `date`, `language`, `idea`, `verdict`); print the table with `python3 scripts/night-log.py`.

## Lessons (newest first)

Hard-won rules for the next night. Keep them short and general.

| Date | Lesson | Source |
|---|---|---|
| 2026-12-04 | Scope flex growth to the container you mean. A shared `button { flex: 1 1 0 }` (fine for a toolbar row) also stretches a button placed in any *other* flex column — an end-of-run banner whose only button grew to full screen height. Give overlay buttons `flex: 0 0 auto`, and check the terminal screen with a screenshot, not just the play screen. | Sunberry, 4 Dec |
| 2026-12-03 | A control that looks tappable must be hit-testable: a `pointer-events:none` overlay makes its buttons inert — taps fall through to the canvas and launch a shot instead — so give the controls `pointer-events:auto` and verify with `document.elementFromPoint()`, not a screenshot (which shows nothing wrong). | Blossombough, 3 Dec |
| 2026-12-03 | Test every terminal state with touch only: if the way on is a button or a hardware key, a dead control turns the win screen into a soft-lock, so tap the win/clear button in a real touch session and confirm it advances. | Blossombough, 3 Dec |
| 2026-12-03 | A trajectory preview must run the same code as the real shot (gravity, wind and collisions); a preview that ignores bounces promises a lane the pollen won't take, so it actively misleads. | Blossombough, 3 Dec |
| 2026-12-03 | Proving a physics field is winnable: never trust a screenshot for reachability — a target wedged behind an obstacle looks fine but can never be hit, so gate it with a headless aim fan. And the fan must be fine enough: 41 aims reported a knife-edge target as "unreachable" when 81 aims hit it, so sample densely and only fail on a target that *no* aim touches. | Blossombough, 3 Dec |
| 2026-12-02 | A canvas that is a child of a `pointer-events:none` HUD overlay **inherits** `none` and silently receives no gestures, while still painting normally — give it `pointer-events:auto` explicitly. And `[hidden]` is only a UA rule: an author `display:flex` on the same element overrides it, so add `<sel>[hidden]{display:none}`. A screenshot shows neither bug; a real drag in Playwright shows both. | Lantern Quay, 2 Dec |
| 2026-11-27 | Give every tappable control `touch-action: manipulation` (iOS Safari double-tap-zooms quick repeated taps); it is *not* inherited, so `html`/`body` alone won't reach the buttons, and keep `touch-action: none` on drag canvases. | Seedfall, 27 Nov |
| 2026-11-15 | Dart's `dart:js_interop`: an `external` member with no declared return type is inferred `dynamic` and rejected — write `external void`. And a `@JS('AudioContext')` annotation on the extension type is what maps `external factory` to the real JS global; without it the factory compiles to `new <YourTypeName>()`, so every call throws one uncaught `Error` and nothing else happens — the app still runs and looks fine. | Steam Spring, 15 Nov |
| 2026-11-15 | In this SDK's `dart:html`, `MouseEvent` has hidden `clientX`/`clientY` behind `_clientX` (use the public `.client` Point), and `dart:web_audio` is stale (its nodes have no `start()`). Web Audio in Dart means declaring the API by hand over `dart:js_interop`. | Steam Spring, 15 Nov |
| 2026-11-08 | Long-press interactions need `touch-action:none` + `user-select:none` + `-webkit-touch-callout:none`, or iOS selects/magnifies. Use pointer events with `setPointerCapture` and non-passive `preventDefault()` on `pointerdown`/`touchstart`; never `user-scalable=no` (it hurts accessibility). | Dune Drift, 8 Nov |
| 2026-11-14 | Canvas *silently ignores* an invalid `fillStyle` and keeps the last one, so a broken colour helper paints the previous colour over everything with no error anywhere. Format each channel as two hex digits, and print one shaded colour into a debug line before trusting the palette. | Threadloom |
| 2026-11-08 | Secrets should be discovered, not shown. Gate a hidden reward on a gesture or timing (a slow press, several taps over time, or a height reached), and show no hint until it is nearly there. | Dune Drift 4/10 |
