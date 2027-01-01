# Projects

Four games are being taken further, one iteration at a time: **Sunhouse**,
**Switchyard**, **Honeywatch** and **The Long Dusk**. There are no nightly builds
and no other new games for now. Every other folder in `nights/` is finished and stays as it is.

This file says how the work goes and what is next. What a game is today, its
numbers and its history are in that game's README.

## How it works

```mermaid
flowchart LR
  A[Play the game fresh] --> B[Pick at most three changes]
  B --> C[Build, simulate, look at it on phone and desktop]
  C --> D[One pull request]
  D --> E[Tested by someone who did not build it]
  E -->|works| F[Merged and live]
  E -->|does not| C
  F --> A
```

1. **Start by playing.** Somebody who has not seen the code plays the game on a
   phone and a desktop and says where they would stop. That decides more than the
   backlog does.
2. **One pull request per game, at most three changes.** Small and finished
   beats big. A game has one open pull request at a time.
3. **Check it before anyone else does.** The game's own tests, simulators and
   browser checks (its README lists them), then
   `node scripts/night-a11y.mjs nights/<folder>`, then your own eyes at 390x844
   and 1280x800. Put screenshots in the pull request.
4. **Commit the build.** `dist/` is what the site serves.
5. **Write it down.** The README says what the game is now, `night.json` keeps
   the date of the first version, and finished items leave this file.

Whoever builds a change does not merge it. Changing a game's core idea or its
name is Petter's choice.

## For every game

- **More decisions, clear explanations, and a sense of where the run is going.**
  It should be a real challenge, and thinking ahead should beat a rule of thumb.
- **Keep it original.** Genres are fair game. Don't copy any existing game's
  name, characters, art, levels, card names or look. Check new names for
  unfortunate meanings in English and Swedish.
- **Calm and one-handed.** 44 px tap targets, 16 px text on phones, reduced
  motion respected, sound only when asked for.
- **Old saves keep working.**

## Sunhouse: garden deck-builder

`nights/2026-12-06-sunhouse/`

**Petter's direction:** keep the garden theme and the deck-building. No card
duel, no node map, no lanes or edge pests.

**Next, in order:**

1. A fourth regular who arrives in year 2 with mixed orders that need two kinds
   of produce. Run the level table again afterwards.
2. A pressed-flower margin that fills in as you deliver, as a record of the run.

**Balance to hold:** each level harder than the one before, and the top level of
each glasshouse won 35 to 60% of the time by the player who looks ahead.

## Switchyard: rail-yard tower defence

`nights/2026-12-07-switchyard/`

**Petter's direction** (23 Dec): "very fun now, slightly on the more difficult
side", with more roguelike growth between levels. The shift, its tickets, the
crews and the levers came from that. (30 Dec): "it shouldn't pause between
waves", and "go for 12 waves, 5 is not enough time to upgrade towers (endless mode
should also be added with some more rare trains at later levels)". All three are in:
a shift is four yards of twelve waves that come by themselves, a defended yard opens
in Endless, and five rare wagons turn up there and late in a shift.

**Next, in order:**

1. Hear how twelve waves play, from Petter and a blind tester. Waves 1 to 4 were the
   quiet part before. They follow closer now, but the rails are still empty for about
   a quarter of that time for an average player. Look at the cap layer in the same
   round: a tester guessed that it is too strong.
2. Levers with fewer steps that change a rule, in place of three small ones. After
   twelve waves have been played for a while.
3. A sanded wagon takes more damage from drag shoes, shown on the wagon, so
   that two machines work together.
4. Signals you set: a machine that holds a wagon until you let it go.
5. A scrap yard: some stopped wagons stay on the ballast as obstacles.
6. A trailing wagon that drops brass, for a small decision in the middle of a
   wave.

**Balance to hold:** without levers, a beginner sometimes wins a shift, an
average player about every other time and a strong one usually does.

## Honeywatch: meadow horde survival

`nights/2026-12-09-honeywatch/`

**Petter's direction** (8 Dec): "Would be fun to see an alternative to 'here comes
the horde'." Move to dodge and collect, bees sting by themselves, pick one of
three upgrades. The pressure comes from the swarm, never from a countdown, and
pause always works.

**Next, in order:**

1. Upgrades that combine, such as guard bees and clover beds into a clover hive,
   and the rest of the upgrade level ladder.
2. Two more kinds of pest: hornets, and scouts that fly ahead.
3. A big swarm you can see coming, so that August feels like August.
4. Blooming trails, pollen puffs, and pests that scatter when stung (today only
   the stung one puffs).

**Balance to hold:** a thoughtful build survives the summer 50 to 70% of the
time (60% over 200 runs today), and standing still loses.

## The Long Dusk: exploration RPG

`nights/2026-12-30-long-dusk/`

**Petter's direction** (30 Dec): "Expand on lantern moss, make it into an rpg
exploration." Keep the pixel art. It grew out of `nights/2026-11-01-lantern-moss/`,
which stays as it is. The game's `DESIGN.md` holds the whole plan on one page.
After playing it (30 Dec): "The story goes on a bit too much, less is more. Think
Ori." So it is told almost without words, and nothing is copied from Ori.

**Next, in order:**

1. Petter plays the first four places: fewer words, a new puzzle in Underroot, a
   trail to the carvings, and the valley.
2. The choice between the wheel and the root has to matter in the valley too.
3. The last place, where the sun is tied, and the choice of whether to let it go
   down.

**To hold:** every new ability opens something in a place you have already seen,
no state of the game is a dead end (the solver checks all of them), and nothing
chases you or counts down. No puzzle solves itself.
