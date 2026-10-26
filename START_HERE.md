# START HERE (any Claude chat, any account)

Yami makes Roblox story Shorts. Goal: **copy the competitor Gneef's style exactly** (YouTube @Gneef: R6 avatars,
first-person story voice-over, one-word captions, warm Roblox lighting) using **three.js on this Windows PC**,
then use that look for Yami's own stories. Everything from every Claude chat is in this folder.

## Read in this order
0. `HANDOFF.md` - the complete handoff (goal, state, files, decisions, preferences, key code, next steps, bugs).
1. `STATUS.md` - the newest state, starting at the "LATEST" section (round r16: new hair system + new face set,
   after studying ~900 frames of Gneef's shorts; earlier sessions' mistakes are listed under r15 "CORRECTED").
2. `gneef3d\STYLE.md` - every measured Gneef rule (scale, light, hair, faces, camera, acting, captions).
3. `light-story-kit\COMBINED_OVERVIEW.md` - how the two Claude threads were combined, file by file.
4. `light-story-kit\PROJECT_CONTEXT.md` - full history of the Light story video (script, voice, audio, render).

## Folder map
| Folder | What it is |
|---|---|
| `gneef3d\web\` | The look-matching engine (the best Gneef look). Characters (`character.js`, `hairplates.js`, `face.js`, `cast.js`), acting, lighting, city sets, one file per shot in `shots\`. |
| `pc_render\` | GPU renderer for the 10 s Gneef recreation: `node pc_render\clip10.mjs stills rN` / `video rN`. `cloud\` = Linux copies used from the cloud sandbox. |
| `renders\` | Every round's stills and comparisons (`r1`..`r14`), `side_by_side\` = Gneef vs ours videos, `scores.md` = critic scores. |
| `refs\` | Gneef reference frames (6 fps + 30 fps grabs, exact stills), his audio for the 10 s clip, hero sheet across 15 videos. |
| `light-story-kit\` | The finished story pipeline: "Everyone Has A Light Above Their Head" (65 s). `MAKE_VIDEO.bat` renders it on the GPU. Story, Mike voice-over, SFX, music, captions, skills. |
| `Claude outputs\` | Files handed over by Cowork chats (zips, previews, mixes, early tests). `cowork_session_backup\` = everything from the cloud/Mac session. |
| `tools\` | Frame grabber, comparison/motion/progress sheet builders, catalogue hair search. |
| `studio\` | Roblox Studio experiment. Dropped (can't be automated). |

## Yami's rules (always)
- Work **locally on this PC**. Short, plain replies. Deliver files (MP4s), don't paste long text.
- Base = this folder's PC engine. From the old Cowork "spiky hair" Light version take ONLY camera angles/moves
  (plus its story, audio and caption timing). Don't mix things up; don't go backwards. Check `STATUS.md` before changing anything.
- Hair: show stills beside Gneef's before rolling a change out. Rejected before: thin shell hair, thin hand-modelled
  flaps ("just strands"), a rounder/bigger head.
- Characters first. Builder + a separate critic agent each round until the critic scores > 8.
- Audio for every video: ElevenLabs voice **"Mike - Animation, Explainers & Gaming"** loudest; SFX soft (about
  voice -12.5 LU); music bed = **Temporex "Numbers"** (about voice -13.5 LU); master -14 LUFS; no ambience.
  (`light-story-kit\tools\mix_final.py`)
- Always check the final MP4 for frozen frames.

## Reference
- Gneef reference short: "We Glitched The System", youtube.com/shorts/-USNKk7fTzA (1080x1920, 131 s).
- PC: Windows, Radeon RX 580, node 24, ffmpeg, Python 3.12 + Pillow. If every command says "Access is denied",
  it's 360 Total Security: trust Claude's folder in it again.
