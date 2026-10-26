# PROJECT CONTEXT: everything from both Claude chats (read this first)

You are continuing Yami's project from a previous Claude chat. This file is the full memory of that chat:
the goal, what was learned about the competitor and their scripts, every decision and piece of feedback,
what was built, and where everything lives. Read it fully, then CLAUDE.md, START_HERE.md and the skills in
`skills/`. Then tell Yami in 3–4 lines what you understand and ask what he wants next.


---

## 0. COMBINED KIT (25 Oct 2026): read this section first

There were two Claude threads working on this:
- **Cowork thread (Mac):** made the finished 65 s story video "Everyone Has A Light Above Their Head"
  (script, Mike voiceover, soft SFX, Temporex music, 31 shots). That's this kit.
- **PC thread (this Windows PC, `Desktop\CLAUDE USE THIS\roblox animation\`):** a builder/critic loop recreating the first
  10.5 s of Gneef's "We Glitched The System" shot for shot, scored by a critic agent (best 5.9/10 at round 12, round 13 rendered).
  It renders on the GPU (RX 580, ~0.15 s/frame) and measured Gneef's look very carefully. See `docs/pc_thread/`.

**What was taken from the PC thread into this kit:**
1. **Hair**: its r9/r11 ribbon-lock hair (`src/hair.js`, copied 1:1 from `gneef3d/web/character.js`). Yami preferred it.
   Milo (hero) wears `sweptPart` at hairScale [0.93, 0.9, 0.93], the PC thread's current hero setting. Theo has `swept`, dad and mailman `short`,
   teacher `long`, baker `slick`, bully and kid `sweptPart`. Change per character in `src/rig.js` (OUTFITS: hairStyle / hairScale / hairSeed).
2. **Faces**: Gneef's measured decal set (`src/gneef_face.js`, from `gneef3d/web/face.js`): solid black eyes with no highlight, emotion in
   the eye shape, small thick mouths, drawn 1.45x ("bigFace"). Our face names map onto theirs in `src/tex.js` (FACE_MAP). The sad tear is kept.
3. **GPU rendering on Windows**: `tools/render_chrome.mjs` drives the installed Google Chrome with D3D11 like the PC thread's driver.
   No npm install is needed. `MAKE_VIDEO.bat` renders all frames and encodes `output/Light_FINAL_HQ.mp4` with the final mix.
4. **Rules** in `docs/pc_thread/STYLE.md` (scale, light, hair, faces, camera, acting, captions). Use them for the next videos.
   Key acting rules: heads stay locked unless the character speaks; reacting characters hold a pose and a face; push-in on emotional beats.

**Not yet merged (next steps, ask Yami):**
- The PC thread's world/lighting (warm Roblox sun `#ffd9a0`, split-tone grade, city sets, catalogue cars) and acting.js (mouth schedules,
  head lock, death/respawn physics). These would replace parts of `src/world.js` / `src/main.js` and need a look-check per shot.
- Its critic loop (`gneef3d/critic_prompt.md`, `tools/progress_sheet.py`) could score the Light story against Gneef frames too.
- Long term: ONE shared engine. Simplest path is to move the Light story's 31 shots onto the PC thread's `gneef3d/web` kit
  (it has more measured detail), keeping this kit's audio pipeline, word-timed captions and MAKE_VIDEO flow.


**Round 2 of combining (25 Oct, later): the kit now runs on the best of both engines. See `COMBINED_OVERVIEW.md`.**
Characters are fully PC-thread: head, faces with auto-blink, clothing templates, hair, contact shadows and acting rules
(heads locked unless speaking, stiff R6 walk). The rig joints and pose API stay Cowork's, so all 31 story shots work unchanged.
Daylight and grade are the PC thread's Roblox "Future" warm sun + split tone, with a deep-blue sky, a soft-focus pass and half-strength DOF.
Night is the Cowork nebula with brighter fill. Captions are lowercase, and close-ups are reframed to head-and-shoulders.
Comparison with Gneef: `docs/combined/cmp_gneef_vs_ours.jpg` (before: `..._before.jpg`).

**Audio on this PC:** the SFX were re-downloaded from ElevenLabs and the mix was rebuilt with `tools/mix_final.py`.
It's identical in level to the Mac version (−14.0 LUFS, peak −1.4 dB).

---

## 1. Who / what / why
- **Yami** runs a YouTube Shorts channel of **Roblox-style R6 story animations**.
- **Competitor to match:** **Gneef** (youtube.com/@Gneef/shorts). Huge views with first-person "In this world…" stories.
- **Goal:** produce videos at Gneef's level (script, pacing, look, sound) using **three.js**, rendered **on Yami's own laptop**,
  then make it a repeatable pipeline for many videos.
- Folders: **this PC**: `Desktop\CLAUDE USE THIS\roblox animation\` (light-story-kit = this kit, plus the PC thread's gneef3d/, pc_render/, renders/, refs/).
  **Mac** (older copy plus the competitor MP4s): `~/roblox animation/compatitor vids/` (yes, "compatitor" is spelled that way).
  - 3 competitor videos (4K MP4s): *Everyone Has A String On Their Back*, *My Grandma's Strange Secret*,
    *I Was The Only One Without Wings*.
  - `_analysis/`: shot-cut lists (`*_cuts.txt`), contact sheets and stills of those videos, competitor audio.
  - `light-story-kit/`: THIS repo (code + audio + docs).
  - `Light_FINAL.mp4`: our first finished video.

## 2. What we learned about the competitor (Gneef)

### Format
| Thing | Gneef |
|---|---|
| Resolution / fps | 2160x3840 vertical, 60 fps |
| Length | 1:28–2:29 (550–700 words) |
| Narration speed | ~4.3–5 words/s (~280 wpm), sped-up, near-zero pauses (~0.1 s gaps) |
| Audio | continuous music bed + SFX, total ≈ −15 to −18 LUFS |
| Captions | ONE word at a time, white heavy rounded sans, black outline + shadow, ~68% down the frame, small pop-in, ~0.2–0.3 s each |

### Pacing (measured with ffmpeg scene-cut detection)
| Video | Length | Shots | Mean shot | Median | Shots < 1.5 s | Longest |
|---|---|---|---|---|---|---|
| Everyone Has A String | 2:29 | 89 | 1.68 s | 1.62 s | 45% | 5.6 s |
| Only One Without Wings | 2:13 | 72 | 1.84 s | 1.42 s | 53% | 9.9 s |
| Grandma's Strange Secret | 1:28 | 64 | 1.36 s | 1.31 s | 69% | 6.1 s |

- Cut roughly once per narration phrase, on the noun/verb that changes the picture ("9:00" → clock, "pull" → people rising, "into bed" → bedroom).
- Long holds only on an emotional beat or big reveal, never during setup.

### Script formula: all six transcripts follow these 8 beats
1. **Hook rule (0–3 s).** "In this world, every person…" or a mystery fact ("a door with 47 locks"). Then "You see," explains it.
2. **Funny examples (3–25 s).** Three quick, visual consequences of the rule (grandpa backstroking across the kitchen, cats telling on everybody). One shot each.
3. **The exception / secret.** The narrator is different (no wings, a goldfish that forgets) or there's a forbidden object (grandma's scissors, the locked door).
4. **Threat escalates.** "Until this summer…" People vanish, money disappears, hunters arrive.
5. **Personal stake.** The best friend or a parent is taken (Theo, Nia, Mom in handcuffs).
6. **Forbidden act + showdown.** The narrator breaks the rule from beat 3 and wins using the world's own logic (humming steers the house, the goldfish is the witness).
7. **Reversal.** The villain is beaten by the same mechanic (the puppeteer's own string is cut).
8. **Callback ending.** The last line repeats an early line with new meaning ("Flying's overrated", the knock from the other side, "Hi, who are you?"). Often + "Subscribe if you love Bertha."

**Constants:** first-person child narrator; a named best friend; a grandparent figure; dialogue in short quoted bursts;
one emoji in the title naming the hook object (e.g. "I Was The Only One Without Wings 🪽").

**Scripting lessons (what makes them work):**
- The rule must be *visual* (strings, wings, lights). Every line should be drawable as one shot.
- Funny examples come before danger, which buys goodwill and teaches the rule.
- The hero's weakness becomes the win (in ours: no light → the villain can't see him coming).
- Short sentences, concrete nouns and verbs. Every key verb gets a visual event (VFX/SFX).
- End on a callback, ideally a 2–4 word last line.

### Visual / animation language
- R6 avatars (6 parts, no elbows/knees). Emotion comes from face-decal swaps *on the word* plus big arm silhouettes.
- Warm key light, soft shadows, strong bloom, ACES-like tone, saturated grade, shallow depth of field on most shots.
- Night = purple/magenta nebula skybox, glowing elements, mist, dust motes.
- Camera grammar: low follow-cam behind the hero for intros; whip-tilt up when the line goes up; front two-shot for dialogue;
  extreme close-ups on faces/objects; wide establishing shot when a new set appears; constant small handheld drift.
- Poses over motion: near-static pose + slow camera push; motion saved for the verb (yanked, slammed, climbed).
- Inserts as punctuation (signs, clocks, hands), about 1 s each.
- Gneef likely uses real Roblox avatars + Moon Animator/Blender. We rebuild procedurally. The biggest remaining visual gap is avatar detail
  (hair/clothes); fix by exporting real Roblox avatars to .glb and loading with GLTFLoader.

## 3. What we made

### a) "String" test (13.4 s): proof three.js can do it
Rebuilt 0:00–0:13 of Gneef's String video shot-for-shot (cuts at 2.30, 4.00, 5.87, 7.52, 9.25, 11.30 s).
File: `../threejs_renders/string_test_threejs_v2.mp4`. Code: `src/shots.js`.
**Feedback → fixes:** hair had gaps at the back and covered the front, so it was rebuilt as a head-shaped shell + tufts with the hairline above the eyes.
Mouth moved too much, so talking swaps slowed from 9/s to ~3/s.

### b) Original story: "Everyone Has A Light Above Their Head" (our first real video)
Hero **Milo** (no light), best friend **Theo**, villain **the man in the long black coat** with a glass jar. These are original designs, not Gneef's.
31 lines / 259 words / 31 shots (~2 s each). Full SCRIPT array in `src/story.js`.

| Beat | Lines |
|---|---|
| Hook rule | In this world, everyone is born with a little light floating above their head. You see, it glows when you're happy and dims when you're sad, so nobody can ever lie about how they feel. |
| Examples | When my dad tells a bad joke, his light flickers. When my teacher says she's fine, everyone sees it go grey. |
| Exception | And mine? Mine has never glowed. Not once. The kids call me Lights Out. But my best friend, Theo, says it's just shy. |
| Threat | Then the lights started going missing. People woke up with nothing above their heads, and they couldn't smile anymore. Not even a little. Every night at midnight, a man in a long black coat walked down our street carrying a glass jar. |
| Stake | Last night, he stopped at Theo's window. … He reached through the window and plucked Theo's light like an apple off a tree. |
| Showdown | I ran outside. He didn't even look at me, because when you don't have a light, nobody sees you coming. I grabbed the jar. It was so heavy, hundreds of lights, all buzzing like bees. He spun around. "Give it back, kid. You don't even have one." |
| Reversal | I lifted the jar over my head and smashed it on the street. Every light in town shot into the sky like fireworks and flew home. The man in the coat just faded, like a candle blown out. |
| Callback | Theo's light floated right back above his head. Then he looked at me and started laughing. "Dude, look up." Above my head, for the first time ever, a tiny light. Glowing. |

### c) Sound: history of decisions
1. First voice: ElevenLabs **"Andersen"** (warm male storyteller, eleven_v4 with tags), stretched 1.32x. **Rejected: "doesn't sound clean."**
2. Yami chose **"Mike - Animation, Explainers & Gaming"** (ElevenLabs). Processing kept light: pause trim + 1.18x rubberband
   (formant preserved) + gentle compression + loudnorm −16 → 64.1 s, ~4.0 words/s. **Approved.**
3. First SFX set had ambience beds. Yami: **no background noise/ambience**, only SFX + voice.
4. New SFX (ElevenLabs text-to-sound, `audio/sfx/`), cut-synced: whoosh/swish on scene changes, sparkle/twinkle for the lights,
   flicker, power-down for "grey", kids laughing on "Lights Out", midnight bell, riser + footsteps for the coat man, running,
   jar clink + buzz, whoosh on "spun around", riser → glass smash + bass impact on "smashed", fireworks, poof on "faded",
   twinkle on the final "glowing". (pop.mp3 came out silent and isn't used.)
5. Yami: **SFX must be a lot softer than the voice**, and **add his music** (`audio/bg_music_temporex_numbers.mp3`,
   Temporex "Numbers" instrumental) as a background bed, **in every future video**.
6. Final standard (approved): voice loudest; SFX bus ≈ voice −12.5 LU; music ≈ voice −13.5 LU with ~3 dB dip under speech,
   0.25 s fade-in, 1.4 s fade-out; master −14 LUFS, peaks ≈ −1.3 dB. Script: `tools/mix_final.py`.

### d) Rendering + delivery: lessons
- Yami was confused when he got an HTML player instead of an MP4. **Always deliver an MP4 file.**
- A preview had **frozen frames at the end**. Always check the tail (`freezedetect`) and end ~1.3 s after the last word, while the camera is still moving.
- The Cowork chat had no GPU (CPU SwiftShader ~2–4 s/frame). On the Mac use the GPU (`tools/render.mjs` uses ANGLE/Metal on macOS).
- **Finished:** `output/Light_FINAL.mp4`: 1080x1920, 30 fps, 65.4 s, AAC 256k, −14 LUFS, no frozen frames.
  Rendered at internal scale 0.55 (CPU), so a GPU re-render at `SCALE=1` will look sharper.

## 4. Yami's preferences (follow always)
- Do the work **on his laptop** (local files, local rendering). He dislikes cloud round-trips.
- **Just give the finished files** (MP3/MP4). No HTML players or extras unless asked. Keep explanations short and plain.
- Voice = Mike. Music = Temporex bed. SFX soft. No ambience. Match Gneef's quality: "don't cut corners."
- Check every second of the output before calling it done.

## 5. Ideas / next steps (ask which he wants)
1. Re-render Light on the Mac GPU at full quality (SCALE=1), optionally 60 fps or 4K like Gneef.
2. Next video: write a new script with the 8-beat formula (skill: `gneef-script-writing`), then run the pipeline (skill: `roblox-story-video`).
3. Visual upgrades: export real Roblox avatars (.glb) → GLTFLoader; SSAO for depth; more face decals; keyframed accents.
4. Longer videos closer to Gneef's 90–150 s / 550–700 words.

## 6. Tools Yami has connected
- ElevenLabs (voice, SFX, Scribe transcription). In Claude Code you'll need his API key (ELEVENLABS_API_KEY) or the ElevenLabs MCP.
- Old ElevenLabs flow with all takes: "Light Above Their Head — VO + SFX" (flow id hQEAtR6EQBmkoUjSsEyg).
