# The Gneef look: our standard

Gneef's style is the standard for every video we make. The 10-second recreation (`pc_render/clip10.mjs`) is only the
test bench: each rule below was measured against his frames, and goes into the **shared kit** (`web/world.js`,
`web/tex.js`, `web/face.js`, `web/character.js`, `web/shots/pc_kit.js`) so any new story gets it for free.
Add to this file every round. Numbers are in Roblox studs (an R6 avatar is ~5 studs tall).

## Scale
- Windows are about avatar-sized. Stone and tan blocks: ~5-stud bays, 8-stud floors, windows ~3 x 5 studs (r8).
- Glass towers: ~4-stud square panes with **thick dark navy mullions** (`#1a2438`), not light ones (r8).
- Small windows read as wallpaper and break the illusion at once.

## Light and colour
- Sun high (~65-75 degrees) and roughly along the street axis, so roads stay sunlit. Shadows sit short and straight
  under characters, and a tower's shadow never covers the whole road (r8).
- Roblox "Future" daylight (r9): deep warm-yellow sun `#ffd9a0` over a cooler blue sky fill. A split-tone grade
  pushes highlights golden and deep shade slightly blue, but pure whites stay white (`warm` in main.js).
  LOOK: saturation 1.12, contrast 1.02, bloom 0.4.
- Facade colours: tan `#bf9f7c`, stone `#cdb796`, brick `#b98a6a`. Street-end blocks are navy glass (~`#2b4f86`)
  with thin teal ledges every other floor. Plaza towers are mid-blue (`#2f6cb8`-`#3a7ccc`). All glass has dark
  navy mullions.
- Shop brick (r9): mixed orange/tan/salmon bricks (2.3:1) with pale mortar, ~0.31 stud per course, rust grime
  along the foot, windows set back in a recess under a projecting brick header (`brickTex`, `shopFront`).

## Cars (r9)
- Catalogue-style, never toys: one smooth profile with cut wheel arches, a greenhouse that tapers above the belt,
  body-colour roof and pillars, dark tinted glass laid on top, glossy clear-coat paint, mirrors and handles,
  light silver split-spoke alloys (`carModel('sedan'|'suv', colour)`).

## Hair (r9 reboot, from Gneef's hero close-ups)
- One chunky mass, ~1.3x the head's width, crown ~0.23 studs above the head; hair is ~45% of head-plus-hair height.
- Built from fewer, bigger, solid locks: wide ribbons that WAVE along their length (S-bend) and taper to sharp
  tips, never straight spikes or thin shards. Smooth soft shading; layer overlaps give the darker crevices.
- The swept fringe: dense big blades sweeping to one side, tips at the eye tops, the longest covering a third of
  one eye. Crown "flames" lie across the top with their tips out past the silhouette. Sides hang past the ears
  and flick outward. Two small tufts kick up at the top back.
- No scalp may show between locks. No straight helmet lines: skirts stop above the lock tips.
- Current hero setting (r10): r9 ribbon locks (`hair: 'swept'`) at `hairScale [0.93, 0.9, 0.93]`, slightly slimmer
  and with a lower crown.
- Tried in r10 and REJECTED by Yami, so don't repeat them blindly: a thin smooth shell with a cut edge ("awful,
  sitting too low"), shell plus thin flaps, a hand-modelled flap mesh (`hairmesh.js`, "just strands"), and a rounder,
  wider head ("too big, weird"). Gneef's hair is thinner than r9's with a side part, but every big rebuild so far read
  worse. Change it in small steps from r9 and show the turnaround (`hairdev`) beside his frames
  (`tools/hair_compare.py`) before rolling it out.
- The engine rule: every character is the SAME R6 base (head, torso, limbs). Only colours, clothing textures and
  accessories (hair styles by name, hats) differ. Hair is an accessory library any character can wear.

## Faces
- Flat 2D decals: big solid black eyes with no highlight, and a small thick mouth. Emotion lives in the eye shape.
- Gneef draws the features ~1.5x larger than our base set. When zooming the decal, centre the zoom on the eyes and
  mouth (canvas y ~350 of 560), or the mouth gets cropped off (the r7 bug, fixed in `bigFace`, r8).

## Camera and framing
- Studio-style handheld drift (`cameraKeys` shake 0.04-0.07). Hard cuts, no eased moves unless the shot calls for one.
- Street shots: the lens is out on the road, a little left of the street axis, so kerb clutter (sign, cart,
  umbrellas, hydrant) fills the left edge. Jumpers hang high over the road, with their shadows far below (r8).
- Car shots: the lens is at car-roof height (~4.4 studs), ~13 studs from the flank, pitched up only ~8 degrees, with the
  horizon ~62% down the frame. Never a worm's-eye view from the kerb (r8).
- A foreground element (tree trunk, pole) at one frame edge frames the action; it must never cover the characters.

## Acting and camera motion (r9, from the 30 fps grabs; check with `tools/motion30.py`)
- Characters reacting under voice-over DON'T talk, gesture or turn. They hold a pose with small head tilts and a
  held face, e.g. the worried one-brow look with a small "o" (`mouth: [[t, 1]]` in `act`).
- No big nods or head pitches. The r8 "recoil" pitched the hero's head down and read as a glitch.
- Emotional beats get a camera PUSH-IN: still wide, then a smooth push, a cut closer, then a slow creep to a
  head-and-shoulders close-up with headroom. Not a cut straight into an extreme close-up.
- Heads stay LOCKED to the torso unless the character is speaking (Roblox default animations). Walkers, jumpers and
  bystanders show no head wobble, and torso sway is tiny. The r10 `act()` only adds head motion when talking.
- Dizzy before a death: the whole body rocks side to side (about +-8 degrees, ~0.42 s period), the head lolling against it.
- Roblox death (r10 `breakApart`): within 1-2 frames the legs kick out sideways into a V, the arms fling up and out,
  and the torso tips ~20 degrees. Then slow, almost gravity-free drift: limbs keep spreading at knee/shoulder height,
  the head floats up about a head-height in 0.4 s. The flash is a small white glow on the torso. Respawn:
  a rain of coloured cubes across the frame converges, the avatar pops in arms down, then throws its arms up inside a
  sparkle bubble.

## Captions and name tags
- One word on screen at a time, white heavy rounded font with a black outline, ~68% down the frame. Lowercase, except
  "NPCs".
- Time each word from its audio onset. Check against exact-instant stills, because a 6 fps sheet can't resolve it (r8).
- Name tags (r9): a fixed world size of ~0.45 stud per character, floating ~2.3 studs above the head top, white,
  crisp (kept under the bloom threshold), with a soft dark outline and shadow.

## Open gaps (next rounds)
- Hair: closer to Gneef's thinner side-part look, in small steps (see Hair above).
- Animation still to match: the dizzy head should loll more, and the respawn's white chest glow is missing. Walk
  cycles and jump arcs only checked at 6 fps.
- Shot 6's car is still a bit big at the wall. The image is still crisper than Gneef's softer YouTube footage.
