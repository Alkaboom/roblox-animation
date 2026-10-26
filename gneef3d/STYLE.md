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

## Hair DIAGNOSIS (r23, from the 26-crop board `renders\r23\gneef_hair_board.jpg`; READ THIS before any hair code)
What Gneef's catalogue hair has that ours never had:
- ONE smooth, puffy SHELL (a dome standing off the head: ~0.3 studs above the top, ~0.15 beyond each side), shaded
  smoothly with a few big low-poly planes and darker creases. Its upper surface has NO tips on it.
- ALL the points are on the shell's BOTTOM EDGE (the rim): a saw-tooth of thin pointed flaps that continue the shell
  surface downward and flare out a little. Front rim = the fringe: 3-5 big flat triangular flaps swept to one side,
  tips on/over the eye tops. Sides: 2 layers of narrow flaps hanging past the cheeks (side view f0114). Back: ONE row
  of short points at the nape (f0061, f0107). Plus 2-3 small spikes pulled up out of the dome on top ("ears").
- Flaps are thin (thickness only visible at the edges); undersides/inner layer slightly darker.
- No painted strand lines on the hero's or Theo's hair (old man / grandma hair DO have curl texture). Black hair has a
  strong glossy highlight band on top (f0121).
WHY every version r9-r22 failed: we built hair from separate locks/plates/clumps that each end in a point, so the
SURFACE is covered in tips -> petals / pinecone / artichoke / pineapple / "broken glass", whatever the shading.
The fix is structural: smooth shell + tips only on the rim (`web\hairshell.js`, r23).

## Hair (r19 low-poly system, superseded by r23 hairshell.js; Yami 26 Oct: simple, clean, catalogue-like, pure code)
Built in `web\hairlp.js`, style names `lp:<style>`, combine with `+` (e.g. `lp:old+stache`, `lp:short+beard`).
The r18 `mop:*` hair (hairmop.js) is frozen as the fallback; don't tune it further.
- ONE solid fused mass per hairdo: a coarse low-poly SHELL hugging the head (12 x 4 facets, offset 0.05-0.1, a
  little extra lift at the crown) + 8-12 big chunky CLUMPS growing out of it. Clumps are solid wedges (diamond
  section, thickness 0.1-0.22, 3 segments, one sharp tip), never thin plates or ribbons (those read as petals,
  artichokes, wigs of strips, or wires).
- Flat shading in 3 tones (MeshToonMaterial, 8-step ramp: dark < 0.25, mid to 0.75, light above). No gradients,
  no self-shadow, and hair never casts a shadow on the face (Gneef's faces are evenly lit).
- Every style is DATA (`LP` table): shell coverage (hairline edge [front, side, back] in arclength u) + generators:
  `fringe` (n points across the forehead, tips on the eye tops u ~0.86-0.98; `sweep` = how far each root sits to
  screen-RIGHT of its tip so the fringe swoops upper-right -> lower-left), `rings` (n clumps round th range, roots
  u0 -> tips u1, `flare` = tips flick out), `clumps` (hand-placed: out-points, "ear" spikes, long locks), `buns`
  (low-poly icosahedra), `tails` (5-sided cones). Facial hair uses the same clumps on the lower face (moustache
  u ~1.18-1.28, beard jaw ring u 1.15-1.62 + chin point).
- Polar map gotcha: X = u sin th, so a root near the crown centre sweeps the tip the WRONG way; put roots beside the
  tip on the side it should come from.
- Look-dev: `shots\hairlab3.js` (t 0 front grid of 8 styles, 1 three-quarter, 2 back, 3 hero at Gneef's 3.33 s angle,
  4 hero 3/4): `node pc_render\gneef_driver.mjs hairlab3 renders\rN\lp_%d.jpg --still 0,1,2,3,4`.

## Progress images (r19, Yami: "the stills all look the same")
- Every round's progress image = `tools\round_cmp.py <old> <new> renders\<new>\rows.json` -> `renders\<new>\changes.jpg`:
  one row per change, cropped and enlarged, labelled, GNEEF | old | new, with the old->new pixel change printed.
  A row with pixel change < ~3 is not a visible change: make a bigger step before reporting.

## Hair (r16, from ~900 frames of six shorts; supersedes the r9 notes below)
Frames: `refs\gneef_video\<id>_0-150@1\` for Yoa3OIf5qMc (anger), s7gKFPKoMXc (laugh), NY5Ma2qKmzM (string),
RVszt4A-ucc (knocker), J0OQXSo1chk (awake), nEfTh1zPyLE (door). Best hero hair views: knocker f0068, laugh f0083-f0087,
string f0096-f0101. Reference sheet: `renders\r16\gneef_hair_refs.jpg`.
- Catalogue hair = MANY (35-50) flat, thin, pointed plates layered like feathers/scales from a crown downward. Each
  plate hugs the head at its root and flares out at the tip, so the outline is a ring of ~15-20 points.
- Hero mop: ~1.45x the head's width at temple level, top ~0.3 studs above the head, covers the head top down to the
  eye line and the sides to the cheeks; fringe = 3-4 broad points swept to screen-left with tips ON the eye tops
  (they overlap the eyes a little); one broad point sticks straight out to screen-left at forehead level, one short
  "ear" spike up at the top right. Soft smooth shading, one bright saturated orange (#f8701a, lighter on top), only
  mild darkening between plates. No noisy facets, no spikes standing straight up.
- Black NPC hair (Theo, cart/shop guys): the same structure closer to the head, a fringe over the eye tops, a few
  thin wisps. Grey/white old-man hair has painted curl lines in its texture (not built yet).
- WHY the r9-r15 hairs failed (don't go back): locks were bent over a floating ellipsoid "hair surface", so every
  style came out as the same dome; ribbons read as noodles, thick plates as a helmet, too few tips.
- Built in `web\hairmop.js` ('mop:hero', 'mop:messy', 'mop:short'): plates follow the real R6 head profile (flat top,
  0.3 corner, straight side) offset outward; paths are straight lines in the head's polar map so plates can cross the
  top; thin cap underneath; vertex-colour gradient; no self-shadow (scale shadows read as an artichoke). Look-dev:
  `shots\hairlab2.js` (`node pc_render\gneef_driver.mjs hairlab2 renders\rN\hair_%d.jpg --still 0,1,2,3`).

## Hair (r9 reboot, from Gneef's hero close-ups) - HISTORY, superseded by r16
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

## Faces (r16, from the same six shorts; reference sheet `renders\r16\gneef_faces_ref.jpg`)
- Hand-drawn with a BRUSH: every line swells and tapers; lids are drawn heavier than the rest of the eye.
- Almost never symmetric: one brow up, one lid lower, eyes slightly different sizes, the mouth off-centre and tilted
  (a sad mouth is lower on one side).
- Calm faces: solid black ovals (~0.17 of the head's width tall), ~0.37 head widths apart, often D-cut by a lid.
- Fear / sadness: WHITE eyes with a heavy black outline (thickest on top) and a small pupil; sad ones pale blue
  with the pupil low and a slanted heavy lid; terror adds soft dark smudges under the eyes and stress lines.
- Mouths: the small "o" is a black ring with a RED centre; open mouths are dark red inside with a tongue and white
  top teeth; grins are white teeth with tooth lines in a thick outline; frowns are thick tapered arcs.
- Features sit high: eyes ~38% down the head, mouth ~62%. Gneef's features are ~1.6-1.85x our r9-r15 base set.
- Built in `web\face.js` (r16, 22 emotions; per-side overrides L/R; K = 1.85 global scale so `bigFace` zoom is off).
  Look-dev: `shots\facelab.js` (`node pc_render\gneef_driver.mjs facelab renders\rN\facelab_%d.jpg --still 0,1`).

- r19 respawn joy (Gneef f0023, shot 8): ROUND solid eyes (~0.155 head widths), thin arched brows well above
  them, and a wide flat-topped D mouth (~0.3-0.37 head widths, ~0.15 tall) just under the eyes: black inside with a
  red tongue blob, NO teeth (`EMO.elated`, mouth kind 'D'). Face patch now reaches y 0.45 (`FPAD` in face.js) so
  raised brows don't clip.
- Shot 7 (Gneef 7a-7c): spiral dizzy eyes, then X eyes + small frown. Gneef does NOT use white-eye fear there.

## Faces (r8-r15) - HISTORY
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
