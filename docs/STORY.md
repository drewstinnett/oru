# Story notes (for the full game; nothing here is built yet)

## What the demo is
Oru recovers Ember's **picture**: a flat image made of light that left them long ago. How much of Ember he gets
depends on how many photons he caught (silhouette first, fur and stripes next, their eyes last; at a full catch
they blink and purr). Above about 90% a faint hint of depth appears. That is the teaser.

## What the full game does with it
- **Third dimension.** The light-run rebuilds Ember as a volume, not an image: depth slabs first, then a form you
  can walk around.
- **Fourth dimension.** Ember becomes a single object across time: their whole life at once (cub, grown, the day
  they were lost), because in spacetime the past is not gone, it is elsewhere on an axis. Photons are *moments*.
  What you collect decides how much of their life you can walk along.
- **Hard-sci-fi footing.** Light cones (you can only receive light from their past), block-universe spacetime,
  and time dilation as the price: the valley ages while Oru does not.

## Where the chase leads
The chase is not a rescue that fails: it is the cause of everything. Going after Ember's light, back along the light cone and
then through the third and fourth dimension, Oru is carried toward the earliest light there is, and the earliest light is the
beginning. The pursuit and the creation are the same event. "Every star is a little old" is the plant; the oldest light is where
it ends. Never stated; the player is left to put it together.
- Seed already in the demo: the ending leaves one warm gold star among the cold ones, and the photons are moments of Ember.
- Open: is Ember the first light, or only what the first light left behind? Does Oru's arrival cause it (a loop), or witness it?
- Where to land it in the full game: the fourth-dimension levels walk Ember's life backward, and the last of them has no ground.

## Ember saved him first
In the valley Ember kills a snake that was crawling toward the sleeping Oru (see NARRATIVE.md, "Ember keeps watch"). It balances
the bond, since until then Ember only takes, and it gives the chase a second reason: he follows someone who once kept watch for him.
Open: does it echo in the 4D levels (a night in which Ember is the one who is awake)?

## Level 2: the Keepers (decided and first built 2026-12-23)
Lives in its own page, `chapter2.html`, with scenes in `src/ch2/`; level 1 is untouched. Built: one scene, `settlement.js`
(arrival at dawn, the child, the meal, the gate, the settlement, the night watch, the cord, the bare gate), `people.js` for the
characters, `src/trust.js` for the calm model shared with Ember, `capture/ch2-check.js` to play it through. Not built yet: a thin
Oru (the inversion is carried by how the child behaves), the "own" music beyond one track, a title card for the chapter. The hand-off
from the fall is wired but off: set `G.chapter.next = 'chapter2.html'` in `play.html` to send the end of level 1 there, with the
names, looks and photons in the URL. Until then chapter 2 is reached by its own link.
- **When:** far future, after our civilization. The time-dilation price from the light-run arrives: the valley aged, Oru did not.
- **Verb:** the bond inverted. Oru is the thin, wary stranger (Ember's posture set); standing still earns trust, approaching resets it.
  The player applies what Ember taught them.
- **Ember:** echoes only, never Ember: a fossil with long canines, a fire kept for no remembered reason (his home fire as custom),
  a child's drawing, a constellation drawn as a curled animal, children playing the swat-at-the-boot game.
- **Shape:** quiet, then belonging. A night watch echoes the snake (someone upright and rigid on the dark side at dawn, no thanks).
  He keeps his hide; the world adds exactly one thing to it, a cord tied on by someone.
- **The people are slightly off**, only slightly: a head a little large, one dark steady eye, limbs a little long, skin a few percent
  too cool, and they all turn to look at him together. One tunable block (`OFF`, `src/ch2/people.js`). Human first, strange on a second look.
- **The gates.** The settlement's gate is a real threshold: nothing beyond it is shown until he is under the frame, then the fog lifts and
  they all turn. The road ends at a second, bare gate, twin of the first, with nobody tending it and Ember's light in the doorway.
- **The ending: he is the one who leaves** (decided 2026-12-24). The light is planted in the night and pointed out at the cord, so he has a reason
  to go. He looks back, the child reaches out, he goes in; the child is left under one gold star, in his pose from the loss. Then black, no prompt.
- **The one word** is the animal's own name (whatever the player chose), said by the child at the cord, pointing at the light down the road. Nobody
  there could have known it. If it ever feels wrong in play, the caption goes and the level has no spoken line.
- **Decided:** the child keeps the watch (the first person he met).
- Open: how much 4D belongs here (leaning none; at most one small hint such as the fossil lying in Ember's loss pose).

## Science anchors (researched 2026-11-28)
Real physics the story can lean on. Nothing here is explained on screen (see NARRATIVE.md); it decides what the
fall and the ending *look* like so that it is true, not just neon.
- **Lensed supernovae: one event, arriving more than once.** A galaxy cluster bends light so the same explosion
  reaches us along several paths and at different times. SN Ares exploded about 8.8 billion years ago; one image was
  seen in August 2025 and two more are predicted in about 73 and 76 years, the longest delays predicted for a known
  lensed supernova ([phys.org](https://phys.org/news/2026-11-cosmic-magnifying-glass-reveal-supernova.html)).
  Maps straight onto Ember: their light can come back by several routes, each showing a different time of them.
  This is the honest basis for "photons are moments".
- **Relativistic aberration and the headlight effect.** Near light speed the whole sky bunches into a cone ahead
  (about 2.6 degrees at 99.9% of c), the light ahead is brighter and blueshifted, and what is behind is dimmer and
  redshifted ([NASA APOD](https://science.nasa.gov/image-article/apod-2011-october-18-movie-approaching-light-speed/),
  [Hamilton, JILA](https://jila.colorado.edu/~ajsh/insidebh/4dperspective.html)). The tunnel Oru falls into
  is, physically, the sky seen at speed.
- **The block universe is contested.** A June 2026 piece argues physicists may be blurring what exists with what
  occurs ([ScienceDaily](https://www.sciencedaily.com/releases/2026/06/260606075858.htm)), and the "emerging block"
  view has the present as the edge where the future becomes the past. That is the open question below, and it
  fits the ending: he may have only what the light kept.
- Caveat: several of the 2026 items surfaced were arXiv preprints or blog posts, not peer reviewed. Use the
  phenomena (lensing, aberration), which are settled, and treat any single new claim as flavour only.

## Open questions
- Does Oru ever choose to stay in the fourth dimension?
- What is on the other side of the vehicle the travelers could not drive themselves (see "Where the chase leads") ("too old to want
  anything that much")?
