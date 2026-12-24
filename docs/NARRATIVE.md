# Narrative principles

This game aims for **medium-to-high subtext compared to most games**. Everything on screen has to earn its place.

## Rules
1. **Show the cause, not the feeling.** Don't write "THEY ARE WARM"; show Ember curled against him at the fire.
2. **If a behaviour, a colour or a sound can carry it, cut the caption.**
3. **Leave the last step of the inference to the player.** Plant, then pay off later; never explain the payoff.
4. **At most one explicit line per scene**, and make it a good one. Whole demo: about 8 lines.
5. **No UI that explains the game's physics or feelings.** No meters, no science readout. Feedback is diegetic
   (an aura, a pitch, a colour, an animal's behaviour).
6. **Controls are taught by the title card and by a small glyph near the thing, never a caption bar.**
7. **Color is meaning.** In the grey world after the loss, their orange fur is the only saturated thing left.

## The motif: knowing is not remembering
- *Plant* (campfire): Oru points at the stars. "Every star is a little old." "Oru does not understand. But he
  remembers."
- *Echo* (loss): at the end of their tracks he looks up, in the same pose. No words.
- *Echo* (travelers): told the light is still travelling, his one word is "...stars."
- *Echo* (light run): photons are their light, warm gold. Each one caught warms Oru's silhouette and flashes a small cloud of gold motes beside him for under half a second: as many motes as photons caught so far,
  scattered, never in the order that builds Ember, and gone again between catches. It is not recognisable as anyone; only the ending shows what the light was.
- *Echo* (the fall): the valley he left hangs overhead as a dim red sphere that shrinks (the smoke thread is its last
  pixel); ahead the sky bunches into a cone and goes from red to blue-white; the flash of gathered light grows denser with each
  photon (still not a picture of anyone), and uncaught photons are seen again, fainter, farther along: the same light
  arriving by more than one path. Real physics (see STORY.md), no captions.
- *Echo* (audio): their theme in the loss track stops one note short. At the end it resolves only as far as the
  reconstruction does.
- *Inversion* (ending): at the fire he understood nothing and remembered everything; at the end he
  understands everything and has only what the light kept.
- *Seed* (ending, for the full game): the one warm gold star is the first of the oldest light. The chase for Ember leads to the beginning of
  everything (STORY.md, "Where the chase leads"); the demo only plants it and never says so.
- *Close* (ending): the picture is held, then comes apart the way it was built (eyes first). What the light kept is one warm
  gold star among the cold ones, then the dark, and the title returns on its own. No prompt, no caption.

## The thread: what the light costs
Oru's own fire is the home he gives up. It is planted, never explained, and paid off by absence.
- *Plant* (valley): a stone-ringed fire and a worn hide where he starts. A press near it feeds the fire. Its smoke
  hangs at the edge of the world however far he walks.
- *Echo* (travelers): on "the valley will not wait for you" he turns, and the only natural thing in that sky is
  the smoke.
- *Payoff* (ending): the same smoke thins and is gone before the end screen finishes. No caption.

## Ember has had it hard
Shown by posture and behaviour only: thin, a torn ear, claws (small white ticks on every pose), low on their rock.
Threats (walking at them, jumping) reset their calm; only standing still builds it. They eat only once his back is
turned, and trail far behind until bond grows.
Ember is spicy and still loved. Crowd them early and they hiss and swipe with the claws out; once they are his
friend, if he just stands there they bat at his boot, claws out, and then purr.

Being looked at: once they are his friend, if Oru stops and faces them they are shy and usually back off a step or two; about
one time in four it is too much happiness at once and they explode out with joy, hopping in circles round him, hearts and a purr.

Movement is part of who they are, so it is never faked. A pose that stands still may never travel: a crouch that moves is the
crouched gait (sneak), an upright pose that moves is the walk, in the air is a hop, and the legs advance with the ground
covered. `capture/slide-check.js` watches every mood and fails the build if a standing pose is ever seen sliding.

At the campfire they still will not rush: they creep in from the dark in stops and starts (longer if they trust him
less), sit close, and only then curl against him. The camera then rises to look straight down on the two of them
at the fire, which is where the second line of the scene lands.

## Ember keeps watch
The one beat where Ember gives instead of takes. After the overhead shot Oru's head drops and the night goes black but for the
fire; the music stops. Oru has lain down by it (seen from above first), which is why he can sleep through what follows. Ember, curled at
his feet on the dark side, lifts their head toward the dark while the fire sinks, then rises and slips out of the light. Ember uncurls and slips out of the light to the left, where they cannot be seen, so the rest is something
we saw them go to do. Only sound: a hiss out of the dark, a scuffle, a thud, a growl cut short, then a held silence. The player
never sees the fight. At dawn Ember walks back into the light dragging the dead snake and leaves it between Oru and the dark,
then sits upright and rigid, claws out, looking away; Oru wakes to it. No hearts, no purr, no caption (the text budget is unchanged). Ember does not take thanks: when he moves, they swat
at his boot, then fall in behind him. It is a plant: the one who vanishes is the one who once kept him alive, so the tracks in
the loss scene are a debt, never stated.

## Looking back, and the hint
Being looked at only happens if Oru turns round to face Ember, and a player can walk the whole valley without finding it. So after about
40 seconds of walking together with no look yet, Ember stops trailing and sits, staring at his back until he comes to them; after about 20
more, a small `<` shows over them (a glyph near the thing, like the river's `S`). The first look that lands switches both off for good.
(Chapter 2's child walks in front of him, so facing them is natural there and it needs no hint.)

## The journey shows
Oru is never aged, only worn by the road, in four steps (`G.wearOru`): the valley as drawn; the loss, dust to the knee and a torn hem; the
visitors, stubble and a patched tunic; the fall, hair grown past his shoulders, a scar, a bedroll across his back, boots bound
in hide. His chosen skin, hair and tunic colours still apply. No caption says any of it.
Chapter 2 starts him fresh again, as first drawn.

## The rift: where quantum meets Einstein
The picture is made of discrete pixels (quantum); as the rift opens, spacetime shears the cells into diamonds along the
light-cone diagonals (relativity). The far horizon goes first and the break-up works toward the viewer, so the background is
what disappears and the foreground is last. Each cell quantises as it goes (its picture falls to coarser and coarser pixels,
with a flickering ghost of it beside it, undecided where it is), cracks spread along the 45 degree lines, emptied cells show a
diamond lattice, and the lattice under the track is bent into a well by the mass standing on it. No caption.

## Why Ember runs
The mountain blows. A boom, the ground shaking, a lava fountain and an ash plume over the horizon, the sky going red and
embers and ash falling. Ember freezes and stares at it, looks back at Oru (who reaches out), and then bolts. The mountain
is still burning behind them in the grey world after, so the loss has a cause that is never explained. No caption.

## Chapter 2: the roles turned round
The child Oru meets is Ember again, and he is the one being decided about. Same rule, same patience: walking at them resets the calm,
standing still builds it (`src/trust.js`, shared). They bring food and turn their back so he can eat unwatched. When he stops and
looks at them they are shy, or one time in four overjoyed, and the people near them join in. They keep the night watch on the dark
side with a sharpened stick, upright and rigid, and take no thanks. The world gives him one thing, a cord, and the only word anyone
says is the animal's own name, whatever the player chose: a stranger saying a name nobody there could have known, while pointing at
a gold light down the road. That light is why he leaves: it goes by in the night after the scuffle, it is there when the name is said, and
it grows until it is the light in the last gate. It is the photons' gold and has their sound; nothing says whose it is but the name. No Ember, only echoes (a fossil, a drawing, a constellation, a game the children play); nobody reacts to any of them.
The people are slightly off (see STORY.md) and turn to look at him all together.

The ending is the mountain and the loss turned round. There Ember looked back, Oru reached out, and Ember ran; here Oru looks back in the
gateway, the child reaches out, and Oru goes. The light goes out behind him and the view stays with the child. The colour drains from
everything but them, one star comes out (Ember's gold, where his was cold), and they lift an arm to it as he did, over the loss track,
one note short. Then black. He has done to someone what was done to him; no caption says so.

## Line budget
Keep `capture/text-budget.js` green. If a new line is added, another has to go. Chapter 2 has a budget of its own: one word.
