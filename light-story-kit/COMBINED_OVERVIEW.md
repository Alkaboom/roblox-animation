# Combined engine: what each Claude did, what was kept, what every file does

One goal: **replicate Gneef's style** (lighting, characters, animation, captions, pacing, sound) in three.js,
rendered on this PC. Two Claude threads worked on it. This page explains both, compares them aspect by aspect,
and records which approach the combined kit (`light-story-kit\`) now uses. Last updated 25 Oct 2026.

## 1. The two threads in one paragraph each
- **Cowork thread (Mac → this kit).** Built a full *production* pipeline. It studied Gneef's scripts (the 8-beat formula) and wrote an
  original 65 s story, "Everyone Has A Light Above Their Head". It made the Mike voiceover with word timings, cut-synced SFX and a Temporex
  music mix. The story has 31 shots, a purple nebula night, glowing orbs, a jar, fireworks and a bedroom. The renderer is frame-exact and the
  final MP4 is checked for frozen frames.
  *Weak spots:* characters (spiky shell hair Yami rejected, small faces with highlights, plain clothes), a studio-lit look, a CPU renderer.
- **PC thread (this PC, `gneef3d\`, `pc_render\`).** Built a *look-matching* lab. It recreated Gneef's 10.5 s "We Glitched The System" shot for
  shot, compared it frame-by-frame with Gneef's real frames, and had a separate critic agent score each round (13 rounds, best 5.9/10).
  It measured Gneef's characters (catalog-style ribbon hair, decal face set, clothing templates), lighting (warm Roblox sun + split-tone grade),
  acting rules (heads locked unless speaking, blinks, R6 walk, death/respawn) and city sets. It renders on the RX 580 GPU.
  *Weak spots:* only a 10 s clip with Gneef's own audio; no story, voice, SFX or music pipeline; city sets only.

## 2. Aspect-by-aspect: Gneef vs the two threads → what the combined kit uses
| Aspect | Gneef (measured) | Cowork thread | PC thread | Combined kit uses |
|---|---|---|---|---|
| **Hair** | Catalog hair: chunky glossy blades ~1.3x head width, fringe to the eyes, side sweep | Shell + cone tufts (rejected: gaps, covered face) | Ribbon locks `sweptPart` (accepted, frozen) | **PC hair**, unchanged shapes; a touch glossier (roughness 0.4). Hair rule: small steps only |
| **Head** | Classic R6 drum | Rounded cylinder R 0.6 | R6 drum R 0.62 / H 1.22 | **PC head** |
| **Faces** | Flat decals: solid black eyes, no highlight, emotion in eye shape, small thick mouths, ~1.5x size, ~2 swaps/s, blinks | Painted into the head texture, eyes with highlights, brows | 18-emotion decal set x 3 mouth states, blink, look, lashes for women, `bigFace` 1.55 | **PC face set** on a separate patch, 1.5x zoom, flat (no reflections), auto-blink every 2-4 s |
| **Clothes** | Roblox clothing templates with baked shading, knit textures | Simple fabric/knit textures | Templates with baked seams/hems/folds, collars, zips, buttons, belts, knit, stripes | **PC templates** (+ short sleeves added); materials shared per outfit for speed |
| **Body / rig** | R6, Motor6D joints | Exact Roblox joint offsets, friendly pose API | Pivots at arm centres | **Cowork rig** (joints + API that all 31 story shots use), dressed with the PC parts |
| **Acting** | Heads still unless speaking; held poses + faces under voice-over; stiff R6 walk; push-ins on emotional beats | Constant idle head drift, walk with twist/roll | Head lock, R6 walk, talk nods/turns, blinks, death splay, respawn cubes | **PC rules**: idle = breathing only, R6 walk (no twist), talking heads nod/turn ~10-15 deg |
| **Daylight** | Roblox "Future": warm-yellow sun, blue-grey shade, deep-blue sky, scattered clouds | Near-white sun, studio-room reflections | Sun #ffd9a0, sky-fill hemi, sky-based reflections, haze | **PC daylight**, sun raised to ~65 deg, deep-blue sky, fewer clouds (no overcast) |
| **Night** | Blue/lavender (some videos purple nebula), characters still readable | Purple nebula, dark faces | (no night) | **Cowork nebula night** with brighter, bluer fill so faces stay warm |
| **Grade / post** | Saturated, warm highlights, soft (YouTube), mild DOF, glow | S-curve + film grain, strong DOF | Split-tone warm grade (sat 1.12 con 1.02), bloom, no DOF | **PC split-tone grade** + a soft-focus pass + **half-strength DOF** + bloom per shot; grain removed |
| **Contact shadows** | Characters sit on the ground | Sun shadows only | Raycast blob under each character | **PC raycast shadows** |
| **Captions** | One word, white heavy rounded font, black stroke, ~68% down, lowercase | Word-timed from the real VO, pop-in, capitals | Measured size/stroke, lowercase | **Both**: Cowork word timing + pop-in, PC size/stroke/shadow, lowercase except "I" and names |
| **Framing** | Close-ups are head-and-shoulders, camera always drifting, cut every ~1.3-1.8 s | Extreme close-ups, shake | Measured camera keys, push-ins | Close-ups **reframed to head-and-shoulders**; Cowork cut-on-the-phrase timing kept |
| **Sets** | Dense real Roblox maps | Suburb day/night, bedroom, clock | City plaza, streets, catalogue cars, brick shops | Cowork suburb (the story needs it) under PC lighting; PC city pieces available for future stories |
| **Story / script** | 8-beat formula, first person, ~4.3-5 words/s | Formula + original script + skill | (copied Gneef's clip) | **Cowork** |
| **Voice / SFX / music** | Fast narration, SFX on actions, music bed | Mike VO, Scribe word timings, ElevenLabs SFX, Temporex at Yami's levels | Gneef's own audio for timing only | **Cowork** |
| **Rendering** | 2160x3840, 60 fps | Frame-exact, CPU (slow) | GPU Chrome D3D11 (~0.15 s/frame) | **GPU Chrome** via `tools\render_chrome.mjs` / `MAKE_VIDEO.bat` |
| **Quality check** | - | Freeze + loudness check, contact sheets | Gneef-vs-ours sheets, motion strips, separate critic agent | Both: see `docs\combined\cmp_gneef_vs_ours.jpg`; the PC critic loop is the next step |

## 3. Forward vs backward (so nothing regresses)
**Yami's rule (25 Oct):** the base is the PC folder's work. From the Cowork ("spiky hair") version we take only the camera angles and
camera moves of the story shots, plus the story, voice, SFX, music and caption timing. Everything about how characters and the world
LOOK comes from the PC folder. `src\gneef_face.js` in the kit is a leftover from an earlier step and is no longer used.

- **Forward, keep:** PC hair `sweptPart` and its siblings, PC faces, PC clothes, PC lighting and grade, PC acting rules, Cowork story,
  audio, captions timing, frame-exact GPU render, freeze check.
- **Backward, removed:** the Cowork shell-and-spike hair, the Cowork painted faces with highlights, studio-room reflections outdoors,
  film grain, the over-strong DOF, the extreme close-ups, idle head wobble.
- **Rejected before (don't repeat):** the PC thread's thin shell hair, hand-modelled hair mesh, rounder/bigger head (STYLE.md).

## 4. What every file does

### Combined kit: `light-story-kit\`
| File | What it does | From |
|---|---|---|
| `MAKE_VIDEO.bat` | One click: render every frame on the GPU, add the final audio, check for frozen frames → `output\Light_FINAL_HQ.mp4` | Combined |
| `src\story.js` | The Light story: 31 script lines, one shot per line (cameras, characters, orbs, jar, fireworks, fade), caption words | Cowork |
| `src\rig.js` | R6 character builder (`makeR6`), cast outfits, pose API, face expressions + blinks, animation library (walk/idle/talk...) | Cowork rig + PC parts/acting |
| `src\hair.js` | Ribbon-lock hair styles (sweptPart, swept, messy, short, long, slick, curly) | PC (`character.js`) |
| `src\face.js` | Gneef decal face set: 18 emotions x 3 mouth states, blink, look, lashes | PC (`face.js`) |
| `src\cloth.js` | Roblox clothing templates with baked shading (knit, stripes, collars, zips, buttons, short sleeves...) | PC (`tex.js`) + short sleeves |
| `src\world.js` | Day/night suburb, street clock, bedroom; daylight, night light, skies, clouds, haze | Cowork sets + PC daylight |
| `src\main.js` | Renderer: DOF, bloom, split-tone grade + softness, contact shadows, captions | Combined |
| `src\tex.js` | Environment textures (grass, asphalt, brick, siding, wood, windows, clock face, sparks) | Cowork |
| `src\shots.js` | The 13 s "String" test scene (older) | Cowork |
| `src\app.js` | Page bootstrap: preview player or frame-exact render mode (`window.__frame(t)`) | Cowork |
| `src\vo_words.json` | 259 word timings of the Mike voiceover | Cowork |
| `tools\render_chrome.mjs` | Drives installed Chrome on the GPU, writes `frames\f_00000.jpg...` (resumable, no npm needed) | Combined |
| `tools\make_video.mjs` | Render + encode + freeze check | Combined |
| `tools\build.mjs` | Bundles `src\` into `dist\render.html` and `dist\player.html` (needs `npm install` once) | Cowork |
| `tools\mix_final.py` | Audio mix: voice + soft SFX + Temporex music at Yami's levels, −14 LUFS | Cowork |
| `audio\` | Mike voiceover, 18 SFX, Temporex music, final mix | Cowork |
| `dist\` | Prebuilt pages (render + player with audio) | built |
| `docs\pc_thread\` | The PC thread's STATUS, STYLE rules, scores, character breakdown | PC |
| `docs\combined\` | Gneef-vs-ours comparison and contact sheets for this round | Combined |
| `skills\` | gneef-script-writing, roblox-story-video | Cowork |

### PC thread folder (next to the kit): `roblox animation\`
| Path | What it does |
|---|---|
| `STATUS.md` | The PC thread's handoff: score history, Yami's directions, next steps (now also points to the kit) |
| `gneef3d\STYLE.md` | Every measured Gneef rule (scale, light, hair, faces, camera, acting, captions) |
| `gneef3d\web\` | The PC engine: `character.js` (rig, hair, hats, props, tags), `face.js`, `acting.js`, `world.js` (city), `tex.js`, `cast.js`, `main.js`, `shots\shot1-8.js` + `pc_kit.js` (cars, streets, brick shops, death/respawn, camera keys) |
| `pc_render\clip10.mjs`, `gneef_driver.mjs` | GPU renderer for the 10 s clip; `stills rN` / `video rN` |
| `renders\r1-r13\` | Every round's stills, Gneef-vs-ours sheets (`cmp_*.jpg`), `progress.jpg`, `clip10.mp4`; `scores.md` = critic scores |
| `refs\` | Gneef reference frames (6 fps / 30 fps grabs, exact stills), hero sheet across 15 videos, Gneef audio |
| `tools\` | Frame grabber (`yt_frames.mjs`), comparison/motion/progress sheet builders, catalog hair search + thumbnail sheets, face-texture maker |
| `studio\` | Roblox Studio experiment (lighting script, face textures). Dropped by Yami's call: can't be automated |

## 5. Biggest remaining gaps to Gneef (next rounds, ranked)
1. **Hair volume and shine.** Gneef's catalog hair is bigger, spikier and brighter. Do it in small steps on `sweptPart` only, with a still beside Gneef's every time.
2. **Sets.** Gneef uses dense, real-looking Roblox maps. Our suburb is low-poly (triangle-textured mountains, simple trees). Bring in the PC thread's city pieces
   (catalogue cars, brick shops, kerb clutter) and denser, realistic Roblox props.
3. **Clothes detail.** Gneef's hero wears textured knit with cuffs. Give the Light cast more template detail (cuffs, prints, layers).
4. **Night.** Gneef's nights also use blue-teal palettes and sparkle particles. Try a blue variant for some night shots.
5. **Resolution / fps.** Gneef is 2160x3840 at 60 fps. The GPU makes this possible: double OUT_W/OUT_H in `src\main.js` and render at 60.
6. **Critic loop.** Run the PC thread's critic (`gneef3d\critic_prompt.md`) on `docs\combined\cmp_gneef_vs_ours.jpg` each round and fix the top issues, characters first.
