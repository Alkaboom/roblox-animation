# Prompts (copy and paste)

## Where everything is (this Windows PC)
```
Desktop\CLAUDE USE THIS\roblox animation\
├── light-story-kit\            ← COMBINED kit: the Light story + the PC chat's hair, faces and rules
│   ├── MAKE_VIDEO.bat          ← double-click: renders the full video on your GPU -> output\Light_FINAL_HQ.mp4
│   ├── PROJECT_CONTEXT.md      ← memory of BOTH Claude chats (read first)
│   ├── CLAUDE.md, START_HERE.md, PROMPTS.md
│   ├── src\  tools\  audio\  dist\  docs\  skills\
├── STATUS.md                   ← the PC chat's own handoff (10 s Gneef recreation loop, round 13)
├── gneef3d\  pc_render\  renders\  refs\  tools\  studio\   ← the PC chat's engine and renders
```
Start Claude Code in the kit folder so it sees everything:
```
cd "%USERPROFILE%\Desktop\CLAUDE USE THIS\roblox animation\light-story-kit"
claude
```

## 1. Load the context
```
Read PROJECT_CONTEXT.md (section 0 first), CLAUDE.md, START_HERE.md, docs\pc_thread\STYLE.md and the skills in skills\.
Then tell me in 5 lines what this project is, what's finished and what's next.
```

## 2. Make the video
```
Run node tools\make_video.mjs, then watch for errors. When it's done, show me 8 stills from across the video
and confirm there are no frozen frames.
```

## 3. Bring in more from the PC chat's engine (one step at a time)
```
Read ..\STATUS.md and ..\gneef3d\STYLE.md. Pick the ONE change from the PC chat's engine (..\gneef3d\web\) that would
make the Light story look most like Gneef (e.g. the warm Roblox sun + split-tone grade, or heads locked unless speaking).
Port just that into light-story-kit, rebuild, and show me before/after stills at 5, 15, 30, 45 and 60 seconds.
```

## 4. Continue the PC chat's 10-second Gneef loop
```
Read ..\STATUS.md and continue its "Next steps": render round 13 video and motion sheets, run a fresh critic agent,
fix the characters first, and keep going until the critic scores over 8. Send me the progress image each round.
```

## 5. Next video
```
Use the gneef-script-writing skill to give me 3 new world-rule ideas (hook line + one-line summary each).
```
then
```
Write the full script for idea <number>, then follow the roblox-story-video skill: Mike voiceover, word timings,
animation with the combined kit (new hair + faces + STYLE.md rules), soft SFX + my Temporex music, render on the GPU,
verify, give me the MP4.
```

## Handy fixes
- "Show me stills from every shot of the story before rendering."
- "The <thing> looks wrong at <time>. Fix it and show me a still at that time."
- "Change <character>'s hair to <style> (sweptPart, swept, messy, short, long, slick, curly) and show me a still."
- "Make the SFX softer / the music louder by 2 dB and re-mix." (tools\mix_final.py)
