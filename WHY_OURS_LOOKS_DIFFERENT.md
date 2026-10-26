# Why our Roblox shorts don't look like Gneef's, and what was changed

Source of truth: Gneef's short "We Glitched The System" (youtube.com/shorts/-USNKk7fTzA), the video behind our
10-second reference sheet. It was grabbed frame by frame on this PC (`refs/gneef_video/`: 6 fps for 0–12 s, 30 fps for the
hero shot and the death/respawn, plus exact-instant stills). Everything below was measured on those frames, not guessed.

## 1. Movement: where Gneef's "life" actually comes from

The biggest finding is that Gneef's characters don't do much limb animation. The motion comes from four other places, and
we had almost none of them.

| Source of motion | Gneef (measured) | Ours before |
|---|---|---|
| **Cuts** | A new shot every 0.8–2 s (8 shots in 10.6 s) | 1 long shot per idea |
| **Camera inside a shot** | Never still. The hero shot is one continuous dolly from a wide shot to a close-up, then a 3/4 orbit (1.33–3.40 s). Street shots creep or back away. Handheld drift is always on. | Locked-off camera, or hard cuts where Gneef moves smoothly |
| **Physical events** | Something happens in almost every shot: a leap away from the lens, a launch over a car, a car swerving into a wall with smoke, a break-apart death, a cube-rain respawn | Characters standing and talking |
| **Background extras** | NPCs never stop: LootGoblin walks through the hero shot and SpeedyBlox bounces behind it | Empty backgrounds |
| **Faces** | Expression swaps on key words (excited grin on a leap, spiral eyes when dizzy, X eyes on death, open grin on respawn) | One face per shot, small features |

Exact timings we now copy: leap 0.00–0.62 s then hops in place; car hits the wall at ~8.0 s; joints pop at 9.27 s (small
white glow, then parts *drift outward slowly*, the head floats up, the torso tips and spins; they don't drop); cut to the
plaza at 9.73 s; cubes rain in from 9.87 s and stay spread across the frame until they snap into the avatar at 10.13 s; arms
up by about 10.4 s inside faint forcefield sparkles.

## 2. Look

- **Sets are dense, real-looking Roblox maps.** Streets have depth (stone and tan mid-rises, glass towers behind, haze),
  and kerbs carry props (MAIN ST sign, hot-dog cart, umbrellas, hydrants, palms). Ours were a flat glass wall and an empty road.
- **Cars are realistic catalogue meshes**, glossy with chrome trim, 5-spoke rims and plates. Ours were blobs.
- **Grade:** his footage is softer than a clean render (YouTube encode plus Roblox haze). Saturation is neutral, the road is
  mid-grey and shadows are lighter. Ours was over-saturated with near-black asphalt.
- **Faces:** big decal features (spiral or X eyes about a quarter of the head width, wide open grins). Ours were two small dots.
- **Captions:** one word at a time, lowercase except "NPCs", white with a black stroke, at about 68% of frame height.

## 3. How we were working, and what was inefficient

| Problem | Fix |
|---|---|
| Rendering in the cloud with software WebGL (SwiftShader) was slow and lower quality, so few iterations happened | Renders run on this PC's GPU (RX 580). 1080x1920 at about 0.15 s a frame, so all 24 stills take about 40 s and the full clip about 2 min |
| Comparing against a frame sheet whose timestamps were about 0.1 s off the real video | Exact-instant grabs from the real short (`refs/gneef_video/ref_stills`) |
| Judging motion from stills only | 6 fps strips, his frames over ours at the same instants (`renders/<round>/motion_*.jpg`), scored by a separate motion critic |
| Shots cut together from separately encoded pieces, which drifted the cuts by a few frames | Every frame is rendered with a global index and encoded once |
| Two threads at risk of rebuilding the same renderer, plus a detour into Roblox Studio | The cloud thread owns the shared kit (characters, faces, hair, world). The PC owns the clip shots, GPU rendering and both critics. Studio was dropped per your call |
| Guessing what the narration says | Real transcript read off the video's captions |

## 4. Where things live (Desktop\CLAUDE USE THIS\roblox animation)

- `gneef3d/`: the three.js renderer (shared kit from the cloud thread plus `web/shots/shot1–8.js` and `pc_kit.js` from this PC)
- `pc_render/gneef_driver.mjs`: GPU renderer. `pc_render/clip10.mjs stills|video <round>` renders a round
- `renders/<round>/`: stills, Gneef-vs-ours sheets (`cmp_*.jpg`), motion strips, `clip10.mp4`. `renders/scores.md` holds every critic score
- `refs/`: Gneef reference sheets, audio and frame grabs. `tools/`: frame grabber, sheet builders and helper scripts
