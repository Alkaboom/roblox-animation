> **Newest state of everything (both Claude threads): see `..\START_HERE.md` in the parent folder and `..\STATUS.md` (section LATEST).**

# START HERE: Light Story Kit (combined)

Roblox R6 story shorts in three.js, in Gneef's style. Read `PROJECT_CONTEXT.md` for the full history of both Claude chats.

## Make the video (Windows PC, one click)
Double-click **`MAKE_VIDEO.bat`**. It renders all 1,962 frames on your GPU with Chrome, adds the final audio and checks
for frozen frames. The result is **`output\Light_FINAL_HQ.mp4`** (1080x1920, 30 fps, 65.4 s).
Needs: Node 18+, Google Chrome, ffmpeg (all already on this PC). If it stops part-way, run it again and it resumes.

Same thing from a terminal:
```
cd "%USERPROFILE%\Desktop\CLAUDE USE THIS\roblox animation\light-story-kit"
node tools\make_video.mjs
```
Options: `set SCALE=0.75` (faster, softer), `set WORKERS=3` (more Chromes in parallel), `set CHROME=C:\path\to\chrome.exe`.

## Preview
Open `dist\player.html` in Chrome: the whole story with audio, a scrub bar and captions.

## After changing code in `src\`
The prebuilt pages in `dist\` must be rebuilt (one-time `npm install` needed for this):
```
npm install
node tools\build.mjs
```

## Re-mix the audio
```
cd audio
python ..\tools\mix_final.py
ffmpeg -y -i Light_FINAL_mix.wav -b:a 256k Light_FINAL_mix.mp3
```
Levels (Yami's standard, always): voice loudest; SFX bus ≈ voice −12.5 LU; Temporex music ≈ voice −13.5 LU with ~3 dB dip under
speech; master −14 LUFS. SFX cue times are in `tools/mix_final.py`, keyed to the word times in `src/vo_words.json`. Needs `pip install numpy`.

## Where things are
| Path | What |
|---|---|
| `src/story.js` | The story: SCRIPT lines (31), one shot per line, cameras, characters, VFX. Timing from `vo_words.json`. |
| `src/rig.js` | R6 rig + cast outfits (hairStyle / hairScale per character). |
| `src/hair.js` | Ribbon-lock hair from the PC thread (styles: sweptPart, swept, messy, short, long, slick, curly). |
| `src/gneef_face.js`, `src/tex.js` | Gneef face decals (PC thread) mapped onto our heads. Textures. |
| `src/world.js`, `src/main.js` | Sets (day/night suburb, bedroom), post FX (DOF, bloom, grade), one-word captions. |
| `src/vo_words.json` | 259 word timings of the Mike voiceover (ElevenLabs Scribe). |
| `tools/` | make_video.mjs, render_chrome.mjs (no-npm GPU renderer), build.mjs, render.mjs (Playwright version), mix_final.py |
| `audio/` | vo_mike_final.wav, sfx/*.mp3, bg_music_temporex_numbers.mp3, Light_FINAL_mix.wav/.mp3, mike_words.json |
| `docs/` | competitor breakdown, preferences, competitor shot analysis; `docs/pc_thread/` = the PC thread's STATUS, STYLE rules, scores |
| `skills/` | gneef-script-writing, roblox-story-video |
