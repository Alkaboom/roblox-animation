---
name: roblox-story-video
description: Make a Gneef-style Roblox R6 story short (script → ElevenLabs Mike voiceover → three.js animation → SFX + Temporex music mix → finished 1080x1920 MP4) using this repo's pipeline.
---

# Roblox story short: end-to-end pipeline

Use this for every new video. It reproduces the competitor's (Gneef) format. See docs/competitor_breakdown.md.

## 1. Script (≈ 60–90 s, 250–380 words)
- Follow the 8-beat formula in docs/competitor_breakdown.md. First line states the world rule.
- First person, short punchy sentences, kid/teen narrator, 1 line per shot (≈1.3–2 s each).
- Write it as the `SCRIPT` array in a new `src/<story>.js` (copy `src/story.js` as the template).
  Each array entry = one line = one shot.

## 2. Voiceover (ElevenLabs, voice "Mike - Animation, Explainers & Gaming")
- Find the voice_id by name via the ElevenLabs voices API (or the ElevenLabs MCP `list_voices`); needs ELEVENLABS_API_KEY.
- Model: eleven_multilingual_v2 (or v3), stability ~0.4, similarity ~0.8, style ~0.3. Generate 2 takes and pick the cleaner one.
- Light processing only (heavy stretching made the old voice sound "not clean"):
  ```
  ffmpeg -i take.mp3 -af "silenceremove=stop_periods=-1:stop_duration=0.16:stop_threshold=-42dB:stop_silence=0.11" vo_tight.wav
  ffmpeg -i vo_tight.wav -af "rubberband=tempo=1.18:formant=preserved:pitchq=quality:transients=crisp:detector=compound,highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=100:makeup=1.5,loudnorm=I=-16:TP=-1.5:LRA=6" vo_final.wav
  ```
  Target ~4.0–4.4 words/s. Check by transcription.

## 3. Word timings
- Transcribe vo_final with ElevenLabs Scribe (speech-to-text, word timestamps).
- Save as `src/vo_words.json`: `[[text, start, end], …]`, word count must equal the SCRIPT word count exactly
  (fix contractions/numbers in SCRIPT if needed). Shots, captions and lip-sync all derive from this.

## 4. Animation (three.js)
- Each shot: `shot(name, lineIndexA, lineIndexB, (t, T, d) => {...})`. t = time in shot, T = global time, d = shot length.
  Return `{scene, world, focus, aperture, bloom}`. Use `place()`, `A.walk/idle/talk/...`, faces from tex.js, `look()` for camera.
- Camera always moving (push-in, tilt, handheld `shake()`), DOF + bloom, one-word captions are automatic.
- Check: `node tools/build.mjs`, then render stills at each shot midpoint and LOOK at them (contact sheet with PIL) before a full render.

## 5. Sound effects (ElevenLabs text-to-sound)
- Short, punchy, clean: whoosh/swish on cuts, sparkle/twinkle for magic, impact + smash on the climax,
  footsteps/run for movement, one-shot diegetic sounds for key nouns. No ambience beds.
- Peak-normalise each clip, then place cues on word start times (see `cues` in tools/mix_final.py).

## 6. Mix (always the same standard)
- Music: `audio/bg_music_temporex_numbers.mp3`, always included, starting at 0, 0.25 s fade-in, 1.4 s fade-out.
- Levels relative to the voice's integrated loudness Lv:
  SFX bus = Lv − 12.5 LU, music = Lv − 13.5 LU with ~3 dB dip under speech, master −14 LUFS, limiter ≈ −1.5 dBTP.
- `cd audio && python3 ../tools/mix_final.py`

## 7. Render + encode + verify
```
SCALE=1 WORKERS=2 node tools/render.mjs 0 <end> 30
ffmpeg -framerate 30 -i frames/f_%05d.jpg -i audio/Light_FINAL_mix.wav -t <end> -vf "fade=t=out:st=<end-0.4>:d=0.4" \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -map 0:v -map 1:a -movflags +faststart output/<name>.mp4
```
- Video end = last word end + ~1.3 s (don't hold a static frame; the camera should still be moving).
- Verify: frame count = end×fps, `freezedetect` finds nothing, loudness ≈ −14 LUFS, watch the first and last 5 s.
