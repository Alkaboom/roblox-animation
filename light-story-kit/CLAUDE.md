# Claude Code instructions for this repo

Read `PROJECT_CONTEXT.md` first (full memory of both previous chats; section 0 = the combined kit), then `START_HERE.md`
and `docs/pc_thread/STYLE.md` (the measured Gneef look rules). `COMBINED_OVERVIEW.md` says which engine piece came from which thread
and what counts as forward vs backward progress. Never bring back the old Cowork shell/spike hair or painted faces.
For a new script use `skills/gneef-script-writing`; for the full video pipeline use `skills/roblox-story-video`.

## User preferences (Yami)
- Work locally on this laptop. Don't upload to cloud services except the ElevenLabs API for voice and SFX.
- Voice: ElevenLabs **"Mike - Animation, Explainers & Gaming"**, natural and clean (light processing only), ~4 words/s.
- Every video gets: voiceover (loudest) + soft sound effects + the background music `audio/bg_music_temporex_numbers.mp3`
  at bed level (see levels in START_HERE §3). No ambience/noise beds.
- Deliver finished MP4s (1080x1920 vertical), checked end to end: no frozen frames, no black gaps, audio in sync.
- Keep explanations short. Put finished files in `output/`.

## Conventions
- three.js r169 (`three@0.169.0`), bundled by esbuild into single-file HTML (`tools/build.mjs`).
- Rendering is deterministic per time `t` (`window.__frame(t)`), so frames can be rendered in any order or in parallel.
- Timeline: `src/story.js` SCRIPT lines ↔ `src/vo_words.json` word timings (1:1 word count). Retime by replacing vo_words.json.
- After changing a scene, render stills at shot midpoints and look at them before a full render.
- Verify a final video with `ffmpeg -i out.mp4 -vf freezedetect=n=0.001:d=0.5 -f null -` and ebur128 loudness.

## This PC (Windows)
- Kit: `Desktop\CLAUDE USE THIS\roblox animation\light-story-kit\`. The PC thread's own engine is next to it in `gneef3d\`, `pc_render\`.
- Render with the GPU: `node tools\make_video.mjs` (or MAKE_VIDEO.bat). No SwiftShader on this PC.
- If every command says "Access is denied", it's 360 Total Security: re-trust Claude in it (see docs/pc_thread/STATUS.md).
- Hair rule from Yami: every big hair rebuild was rejected. Change hair only in SMALL steps and show a still before rolling it out.
