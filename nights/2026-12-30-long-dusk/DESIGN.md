# Design: The Long Dusk

**What it is.** A calm pixel-art exploration game, grown out of Lantern Moss.
The sun stopped halfway down a hundred years ago. You wear the hood of the
Lantern and collect the small lights that would let the night, and then the
morning, come. Along the way you learn that someone stopped the sun on purpose.

**The one rule.** *A light left in a stone changes the place around it. A light
you carry is your own reach.* A lit stone grows a bridge, dries a ford, draws the
moths. Every light left behind is one you don't have with you, so each place asks
the same small question in a new way: what stays, and what comes along?

**How it's told.** In light, movement and faces first, sound second and words last.
Whoever you meet says a line or two of a few words. Carvings are pictures. When
something won't work, the walker thinks of what is missing, in a picture. No text
repeats what you just saw. Everything the hints say is there for those who ask, in
steps: the first only points, the next ones tell more, none gives the answer away.

**What a puzzle has to do.** Show its rule before it can be solved, take more than one
deliberate step once you know it, and not be solved by walking in or tapping about.

**What grows on you.** Two things, and neither is a bigger number for its own
sake:

- **Lights.** Two in the clearing, one at the mill, one in Underroot. The lantern
  shows how many are with you.
- **Barefoot.** Tansy talks you out of your shoes. From then on moss grows under
  you on still water, one step for each light you carry. Ponds that were walls in
  the first ten minutes become ways through, and the hollow tree becomes a
  shortcut home.

**Why you want to see the next place.** You always see it before you can reach
it: a ledge with a dark stone on the first screen, an island in the pond, a light
out on the weir. Six carvings, two in each place, tell what the last Lantern did. The map says
which place still holds one, and moths and glimmering moss lead there if you wait, one
step that can be done at a time.

**Who you meet.** Orrel, a boulder who rests loudly and knows more than they say.
Mirren, a heron and baker who has been about to open for a hundred years. Tansy,
an acorn-hatted minder of small doors, whose charges have almost been asleep
forever.

**What you decide.** One light has to be given away for good: to Mirren's wheel,
or to the root that was Underroot's night-light. Either opens a different way up
to the ledge, and you see it happen. Give it to the root and the small doors sleep.
Give it to the wheel and Mirren can bake. The place looks and sounds different
afterwards. There is no right answer and no wrong one.

**Pace.** This first part takes about 7 to 10 minutes, measured with people who had
never seen it. The plan said 15 to 20, but fewer words made it shorter. The whole game
is planned as three parts. A visit can be two minutes: it saves
as you walk, on the device, and you come back to where you stood.

**What it will never do.** Chase you, count down, end the walk, let you get
stuck, or put something out of reach for good. The solver in `tools/solve.ts` walks
every state the game can be in, after the last scene too, and checks that the ending
and all six carvings can be reached from each one, by following the moths too.

**How the rest grows (planned, not built).** The strongest idea so far is that where you
leave a light changes the place, so the rest leans on that and on little else:

- **Five places in all.** The clearing, the mill and Underroot are the first
  three. The valley and the place where the sun was stopped are the last two.
- **Every new place gives the light a new use, not a new mechanic.** So far a light left in
  a stone grows moss, moves water, draws moths and wakes what sleeps. In the valley it could
  cast a shadow that others follow or hide in. Where the sun stopped, it could be the time of
  day: lit, a spot stands still, and dark, it goes on.
- **The test for a new idea:** can you show it with the same stone, the same lantern and no
  new button? If not, it belongs in another game.

**Later parts, in one line each.** The valley, with the other Lantern who is ahead
of you and nearly full. Then the place where the sun was stopped, and the choice
of whether to let it go down.
