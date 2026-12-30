# Design: The Long Dusk

**What it is.** A calm pixel-art exploration game, grown out of Lantern Moss.
The sun stopped halfway down a hundred years ago. You wear the hood of the
Lantern and collect the small lights that would let the night, and then the
morning, come. Along the way you learn that someone stopped the sun on purpose.

**The one rule.** *A light left in a stone changes the place around it. A light
you carry is your own reach.* A lit stone grows a bridge, dries a ford, draws the
moths. Every light left behind is one you don't have with you, so each place asks
the same small question in a new way: what stays, and what comes along?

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
out on the weir. Six carvings, two in each place, tell what the last Lantern did.

**Who you meet.** Orrel, a boulder who rests loudly and knows more than they say.
Mirren, a heron and baker who has been about to open for a hundred years. Tansy,
an acorn-hatted minder of small doors, whose charges have almost been asleep
forever.

**What you decide.** One light has to be given away for good: to Mirren's wheel,
or to the root that was Underroot's night-light. Either opens a different way up
to the ledge, the place looks and sounds different afterwards, and people
remember. There is no right answer and no wrong one.

**Pace.** This first part is meant to take 15 to 20 minutes. The whole game is
planned as three parts of about that length. A visit can be two minutes: it saves
after every step, on the device.

**What it will never do.** Chase you, count down, end the walk, let you get
stuck, or put something out of reach for good. The solver in `tools/solve.ts` walks
every state the game can be in, after the last scene too, and checks that the ending
and all six carvings can be reached from each one.

**Later parts, in one line each.** The valley, with the other Lantern who is ahead
of you and nearly full. Then the place where the sun was stopped, and the choice
of whether to let it go down.
