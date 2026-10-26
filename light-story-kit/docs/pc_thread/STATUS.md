# Where we are (read this first)

Last updated: 2026-10-25, end of the session on Yami's first account. Yami is moving to another Claude account;
this file is the full handoff. Also read `gneef3d/STYLE.md` (the style rules) and `renders/scores.md` (every round).

## The job
Recreate the first ~10.5 s of a Gneef Roblox short ("We Glitched The System", 8 shots) in three.js, rendered on this
Windows PC, in a builder/critic loop. Each round renders stills at Gneef's exact timestamps, puts them under Gneef's
frames and gets a 0-10 score for how close the look and motion are.
The real goal is bigger: **Gneef's whole look becomes our standard for all of Yami's own stories** (later also his
pacing, transitions and scripts). Every fix goes into the shared kit; every measured rule goes into `gneef3d/STYLE.md`.

## Yami's latest direction (25 Oct, most recent first)
1. **Focus on the CHARACTERS, less on the cars** (and sets). Character look + animation is what matters most.
2. Run builder + **separate critic agent** every round; keep going until the critic scores **over 8**, then stop.
   Don't end the turn while the critic is running: keep building.
3. **Every 5 rounds render the clip and review it as video** for motion problems (characters "flying all over",
   floating with nowhere to land). The score comes first.
4. Hair is **frozen** as a workaround (current: `sweptPart`); improve it later in SMALL steps only.
5. After every round send Yami the progress image (Gneef | previous | new) + score + a few plain bullets.
6. Every character uses the SAME R6 base; only colours, clothing and accessories (hair by name, hats) differ.
7. Don't cut corners. Keep replies short and plain.

## Score history (details in renders/scores.md)
| Round | Score | Who scored | Main change |
|---|---|---|---|
| r1 / r3 / r5 | 3.9 / 4.9 / 5.3 | critic | early look-dev |
| r7 | 5.5 | self | |
| r8 | 5.9 | self | windows at avatar scale, mouths fixed, captions re-timed, shots 1/4/7 restaged |
| r9 | 6.3 | self | catalogue-style cars, warm Roblox lighting, wavy ribbon hair, hero acting + push-in, brick shop, name tags |
| r10 | 6.4 | self | animation: heads locked unless speaking, R6 walk, death splay, dizzy rock, respawn timing |
| r11 | **5.8** | critic | side-part hair, dizzy loll, shot 6 car smaller (critic is stricter than self-scores) |
| r12 | **5.9** | critic | ground-snapped shadows, real jump arcs, gravity death, SUV bug fixed, lighter skyline, cart, outfits |
| r13 | not scored | - | stills rendered (`renders/r13/`), video NOT rendered yet |

Self-scores (r7-r10) ran ~0.5 high. Trust the critic numbers.

## What was done this session (25 Oct)
- Fixed the PC: "Access is denied" on every command came from **360 Total Security**; Yami trusted Claude in it.
- Rounds 7-13 of the loop. Shared-kit changes (all in `gneef3d/web/`):
  - **Engine**: contact shadows raycast onto whatever is under each character every frame (main.js `groundShadows`);
    heads stay locked to the torso unless the character speaks (acting.js); `mouth: [[t, 0|1|2]]` schedule for held
    faces; hairScale per character; hats take a band colour; new faces `evil` and `elated` (face.js).
  - **Characters**: SpeedyBlox = green beanie with blue band, white sleeves; LootGoblin = red skin, black cap, grey
    shirt, evil grin; hero holds the hot dog horizontally; hero hair `sweptPart` at hairScale [0.93, 0.9, 0.93].
  - **Motion**: real ballistic jumps that land (shot 1 Froggy, shot 4 noob/Speedy); death = pop then gravity, parts
    land and skid (pc_kit `breakApart`); dizzy rock + head loll; respawn cubes in a column, pop at 10.18 s.
  - **Look**: warm Roblox sun `#ffd9a0` + split-tone grade (main.js `warm`); windows at avatar scale; lighter glass;
    brick shop with recess and grime; catalogue-style cars (`carModel`); hot-dog cart; fixed-size crisp name tags.
- Tools: `tools/progress_sheet.py`, `tools/motion30.py`, `tools/hair_compare.py`, `gneef3d/web/shots/hairdev.js`.
- Bug found and fixed: in r10 a comment swallowed the line that added the shot 4 SUV (it was missing in r10-r11).

## What was found out
- The critic is much stricter than self-scoring: real level is ~5.9/10. Biggest remaining gaps (critic r12, ranked):
  1. Skyline: a low flat glass band + empty sky; Gneef has separate light-cyan towers filling the frame to the top.
  2. Shot 6 camera/car (Yami says de-prioritise cars).
  3. Shot 2 push-in (critic wants one continuous push; Gneef's 6 fps grabs suggest a cut near 2.6 s - verify).
  4. Shot 3 characters too small (r13 already tightened).
  5. Death physics: head hangs too long, torso ends upright; dizzy wobble before death too weak, spiral eyes small.
  6-10. Shot 4 camera, shot 5 goblin path, shot 8 slab + framing, shot 1 drop shadow, hero face/hair.
- The critic's numbers sometimes contradict Gneef's frames (e.g. spacing, speeds). Check each against the refs
  (`refs/gneef_video/...`) before applying.
- Hair: every big rebuild (shell, hand-modelled flaps `hairmesh.js`, rounder head) was rejected by Yami. The r9
  ribbon hair, slimmed, is the accepted base. Gneef's hero hair is thinner with a side part.
- Gneef animation facts (30 fps grabs): non-speaking characters keep the head still; the hero under voice-over holds
  a worried "o" face with tiny head tilts; push-in on emotional beats; Roblox death pops in 1-2 frames.

## Next steps (for the next session)
1. Render r13 video + motion sheets:
   `node pc_render/clip10.mjs video r13`, `python tools/motion_sheet.py renders/r13/clip10.mp4 renders/r13/motion`,
   `python tools/motion30.py renders/r13/clip10.mp4 "-USNKk7fTzA_8.8-10.7@30" 8.8 10.6 2 renders/r13/motion_death.jpg`,
   `python tools/motion30.py renders/r13/clip10.mp4 "-USNKk7fTzA_1.4-3.5@30" 2.1 3.37 2 renders/r13/motion_hero.jpg 0.1,0.3,0.9,0.75`
2. Spawn a fresh critic agent with the prompt pattern in `gneef3d/critic_prompt.md` (images: cmp_a/b/c, motion_1-3,
   motion_hero, motion_death of the round). Fix its ranked issues, CHARACTERS FIRST (death physics, dizzy wobble,
   faces with brows/eye size, character framing/size per shot), then sets. Repeat until > 8.
3. Round 15 = the next 5-round video review (watch for floating characters).

## Files
- Renderer: `pc_render/clip10.mjs` (→ `pc_render/gneef_driver.mjs`, headless Chrome on the GPU; scenes in `gneef3d/web/`)
  - `node pc_render/clip10.mjs stills rN [shots]` → `renders/rN/s<shot>_<0..2>.jpg` + `cmp_a/b/c.jpg`
  - `node pc_render/clip10.mjs video rN` → `renders/rN/clip10.mp4` (with Gneef's audio, for timing)
- Shared kit: `gneef3d/web/main.js` (renderer, grade, captions, tags, ground shadows), `character.js` (R6 rig, hair,
  hats), `face.js`, `acting.js`, `world.js`, `tex.js`, `cast.js`, `shots/pc_kit.js`; one file per shot in `shots/`.
- Refs: `refs/gneef_video/ref_stills/` (exact-instant stills; shot k still i = f{(k-1)*3+i}), 30 fps grab folders
  `-USNKk7fTzA_1.4-3.5@30` and `-USNKk7fTzA_8.8-10.7@30`, 6 fps `-USNKk7fTzA_0-12@6`, `refs/ref_hero_sheet.jpg`.

## PC notes
- If "Access is denied" comes back on every command, it's 360 Total Security again (often after a Claude update):
  re-trust `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc\claude-code`, or run commands via the Terminal panel.
- node 24, ffmpeg 9, Python 3.12 (Pillow) on PATH. GPU: Radeon RX 580.
