# Projects (from 8 Dec 2026)

Petter, 8 Dec: "Let's retask overnight jobs. Keep working on more focused projects
like flight tracker, kwin, the card game, the tower defence. Would be fun to see an
alternative to 'here comes the horde'."

So the nightly build is no longer **a new game every night**. Each night takes
**one iteration of one project** further, in that project's existing folder. This
file overrides the nightly brief wherever they disagree: the "new genre, mechanic and
setting every night" rule and the step that creates a new night folder. Everything
else still applies: QA, night-a11y, visual QA at 390x844 and 1280x800, no audio,
one-handed, code quality, the README's "How it was built" section.

The Major keeps this file current: the **Next up** line, the backlogs and Petter's
verdicts. Agents don't edit it.

## Next up

**Next up: Sunhouse, its next backlog item.** After that, the rotation is
Switchyard → Honeywatch → Sunhouse. If the project named here already has an open
PR, take the next one in the rotation instead.

## How an iteration works

1. Read this file, the project's README and `night.json`, and its open board tasks.
2. Take the **top one or two backlog items** of the project, no more. A finished,
   polished item beats three half-done ones.
3. Branch `night/YYYY-MM-DD-<slug>`, with tonight's date and the project's slug
   (for example `night/2026-12-10-sunhouse`), and work only inside the project's
   folder. Open a PR titled `Night YYYY-MM-DD: <Name>, <what this iteration adds>`.
   This keeps the brief's claim search and CI's lane check working.
4. In the README, add a dated line under a `## Iterations` heading saying what
   changed and why. Keep `night.json`'s date (the project's first night). Set its
   verdict back to `"pending review"` and keep the previous verdict text in the
   README's iteration notes.
5. Keep the project's language and idea. The brief's "new genre, mechanic,
   setting and language every night" rules are for new projects only.
6. Playtest at both sizes, then run night-a11y and `visual-qa`. Note the screenshots
   you opened in the PR.
7. Don't change the core idea or the name without the Major. The backlog is the
   plan; if something on it turns out wrong, say so in the PR instead of
   improvising a different game.

## Keep it original

These are our own games. Genres are fair game (deck-builder, tower defence,
horde survival). Don't copy any specific existing game's name, characters, art,
levels, card names or look. Check every new name for unfortunate meanings in
English and Swedish.

---

## Sunhouse: garden deck-builder

- **Folder:** `nights/2026-12-06-sunhouse/`
- **What it is now:** iteration 2, "Bloom against Frost". It's a race against the
  Frost over a seasonal calendar: four planters and a hedge, seed, practice and
  processing cards, seasonal drafts, almanac pages, and three village regulars
  with orders. It's drawn as a field journal.
- **Petter's direction:** keep the garden theme and the deck-building. No card duel,
  no node map, no lanes or edge pests. More decisions, clear explanations, and a
  visible sense of where the run is going.
- **Backlog, in order:**
  1. Words stay with their numbers in card subtitles. This is board task #540,
     which includes the Water card's `SHORT.water`.
  2. A run summary on the end page: orders delivered per regular, and Bloom by
     year.
  3. A fourth regular who arrives in year 2 with mixed orders that need two
     kinds of produce.
  4. A pressed-flower margin that fills in as you deliver, as a record of the run.
  5. Rebalance with the simulator after 3: thoughtful play wins 60-75%, and no
     one-note strategy above 25%.

## Switchyard: rail-yard tower defence

- **Folder:** `nights/2026-12-07-switchyard/`
- **What it is now:** wagons roll down a daylight yard toward the sheds. You build
  track brakes (chocks, magnet crane, sand drags, fog signals) and send waves when
  you're ready. "Best" counts the most waves held.
- **Backlog, in order:**
  1. The visual QA fixes in board task #545: the palette doesn't wrap, the ledger
     is opaque, the tour dims the yard, the last tour step says "Start", and
     controls get visible focus.
  2. Sand and chocks work together: a sanded wagon takes more damage from
     chocks. Show it on the wagon.
  3. A lever frame: signals you set that hold a wagon until you release it. The
     wave becomes something you conduct.
  4. A scrap yard: some stopped wagons stay on the ballast as obstacles, so the
     yard slowly fills with what you beat.
  5. A brass-dropping trailing wagon mid-wave, so there's a small decision in the
     middle of a wave.

## Honeywatch: meadow horde survival (new)

- **Folder:** `nights/2026-12-09-honeywatch/`. Iteration 1 creates it (the build
  that starts at 01:00 CET on 9 Dec), with its claim as in the brief's step 2.
- **The idea:** a summer meadow, seen from above. You're a beekeeper; your three
  hives sit in the middle. Swarms of pests come in from the field edges in
  growing waves: aphid clouds, beetles, hornets, and at the end of each month a
  big one. You move the keeper with one thumb (drag anywhere; the keeper follows).
  Your bees orbit you and sting whatever is near, automatically. Flowers you walk
  past bloom and drop nectar. Collecting nectar fills a jar, and each full jar
  offers **three upgrades to choose one from**: new bee kinds (guard bees that
  stay at a hive, scout bees that fly ahead), a smoker that slows a swarm,
  clover beds that pests avoid, and a bigger orbit. A run is one summer:
  June, July and August, about 12-15 minutes. Pests that reach a hive eat its
  honey; when all three hives are empty the run ends.
- **The genre:** the horde-survival genre Petter asked for: auto-attack, move to
  dodge and collect, pick one of three upgrades. It's our own world and names:
  no vampires, no skulls, no copied upgrades.
- **This project's own rules:** real-time action is fine here. Pressure comes from
  the swarm, never from a countdown. A **pause** button is always visible and
  works at any time. No audio. One thumb. A run that ends shows a short summer
  summary (days survived, honey saved, upgrades taken) with one "New summer"
  button. There's no game-over wall and nothing to dismiss first. The swarms stay
  readable on a phone: no more than about 150 pests on screen, and clear
  silhouettes per kind.
- **Tech:** TypeScript with Phaser 3 or PixiJS (pinned, bundled into `dist/`).
  Use a spatial grid for collisions. Hold 60 fps on a mid-range phone with 150
  pests.
- **Backlog, in order:**
  1. ~~**Core loop (iteration 1):**~~ done 10 Dec (#109): the meadow, the keeper, three hives, orbiting bees,
     two pest kinds, waves that grow, nectar, a jar with a three-choice pick from
     six upgrades, pause, and the end-of-run summary. A short first-run hint
     (two lines, dismissible, remembered).
  2. Months: June, July and August, each with its own pest mix, plus a month-end
     swarm. A visible summer bar (progress, not a countdown).
  3. Upgrade depth: pairs that combine (for example guard bees + clover = a
     clover hive), and upgrades that level up 1-3.
  4. Balance: a headless simulation of 200 runs per strategy. A thoughtful build
     survives the summer about 50-70% of the time; standing still loses.
  5. Look and feel: blooming trails, pollen puffs, and pests that scatter when
     stung (reduced-motion variant included).
