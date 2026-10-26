# Paste this into the next Claude chat on this PC

```
You're continuing my Roblox animation project on this Windows PC. Everything is in:
C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\

First read, in order: START_HERE.md, STATUS.md (start at the "LATEST" section, round r14), gneef3d\STYLE.md,
light-story-kit\COMBINED_OVERVIEW.md. Then tell me in 5 short lines where we are and what's next.

Where we left off (25 Oct):
- Goal: copy Gneef's Roblox Shorts style exactly in three.js. Characters first (hair, faces, animation), then lighting and sets.
- Side-by-side of Gneef's first 10.5 s vs ours: renders\side_by_side\gneef_vs_ours_10s_r13.mp4
- Hero hair rebuilt to Gneef's measurements (r14): gneef3d\web\hairplates.js; the hero in gneef3d\web\cast.js uses
  hair 'plates:hero'. Comparison: renders\r14\s2_cmp14d.jpg (Gneef | old r13 | new r14). Hair test scene: gneef3d\web\shots\hairlab.js
- NOT done yet: the 10 s clip hasn't been re-rendered with the new hair.

Do next, in order:
1. Render round r14 on the GPU: node pc_render\clip10.mjs stills r14, then node pc_render\clip10.mjs video r14.
2. Make a new side-by-side (Gneef left, ours right, Gneef's audio) the same way as pc_render\cloud\compose_sbs.py
   (that script was written for Linux: point it at this PC's refs\ folder and a Windows font). Save it as
   renders\side_by_side\gneef_vs_ours_10s_r14.mp4, check for frozen frames, and send it to me.
3. Keep fixing, characters first, in small steps, with a still beside Gneef's before each change:
   (a) the small hair refinements listed in STATUS.md, (b) faces: eyes ~0.12 studs higher and ~15% smaller,
   (c) shot 2 camera closer at 1.45 s and 2.40 s. Run a separate critic agent each round (gneef3d\critic_prompt.md)
   until it scores over 8. Send me the progress image after each round.
4. Once I approve the hero's look, port hairplates.js into light-story-kit\src\hair.js (same hook), give Milo
   hair 'plates:hero', rebuild, and re-make the Light video.

Rules: work locally on this PC. Short, plain replies. Deliver MP4s. Don't go backwards: check STATUS.md before
changing anything. If I don't like the new hair, revert the hero to hair 'sweptPart', hairScale [0.93, 0.9, 0.93].
Audio standard: Mike voice loudest, SFX about voice -12.5 LU, Temporex "Numbers" music about voice -13.5 LU,
-14 LUFS master, no ambience. Update STATUS.md at the end of every session.
```
