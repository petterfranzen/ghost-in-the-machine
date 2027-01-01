# Two rooms

Two rough tries at a new core for the light, to be played and chosen between. Not part of the game.

- **Room A**: press the walker, pull, let go. The light flies straight and stays in the first thing that can hold it, and moss grows over the water under its path for as long as it stays.
- **Room B**: only walk. The lantern you carry throws a tall stone's shade away from you, and a Bale goes where the shade ends.

`bash toys/build.sh out.html` makes one file. `node toys/solve.ts` proves that both rooms can be finished, that nothing you do leaves you stuck, and that room A needs its second light. `toys/play.mjs` plays both by touch, and `toys/poke.mjs` checks the keyboard, the finds and careless tapping.
