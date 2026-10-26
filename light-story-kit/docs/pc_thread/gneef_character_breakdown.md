# Gneef character breakdown vs ours (24 Oct 2026)

Evidence: 1,004 frames (1 every 2 s) from all 15 Gneef videos (`research/gneef_frames/v01–v15`, index in `index.txt`),
15 full-quality face close-ups (`closeups/`), and 4 frame-by-frame dialogue clips at 6 fps (`sheets/seq_*.jpg`).
Ours: snap shots 22–23 at 6 fps (`sheets/seq_OURS_snap22_23.jpg`). Side-by-side: `research/gneef_vs_ours_faces.jpg`.
Frame refs are written as v13 64s = video 13 at 64 seconds.

## 1. How his are made (verdict)
| Hypothesis | Verdict | Evidence |
|---|---|---|
| Real Roblox avatars made in Roblox Studio, with keyframe animation | MATCHES | Catalog hair meshes, classic face decals, Roblox lighting and water, usernames over heads (v13 0–8s) |
| Hair = bought catalog hair meshes, a different one for each character | MATCHES | 15+ distinct styles across 15 videos (list in §3) |
| Faces = flat 2D face decals swapped often (not 3D faces) | MATCHES | Faces stay flat on the head as it turns; whole expressions swap between frames (v13 62–68s) |
| Our three.js rig can reach this look | YES, with 3 rebuilds | Same R6 body and same flat faces; we lack the hair meshes, the face set and the "acting" layer |

Switching to Roblox Studio itself is NOT recommended: it's manual and we can't automate or render it from code (see §6).

## 2. Faces
| Feature | Gneef | Ours |
|---|---|---|
| Eyes | Big solid black ovals, **no white highlight**, set low and close together | Smaller ovals **with a white highlight**, set higher |
| Emotion | The eye shape itself changes: top cut at an angle (worried/angry), one eye shut (wince v13 62.8s), closed arcs, spirals (dizzy v01 88s), huge round eyes (shock v03 72.8s) | Mostly the same eye shape; separate brow lines for emotion |
| Brows | Usually none; a thin curved line only on some faces (v13 64s) | Thick straight bars |
| Mouths | Small and thick: "o", frown arc, wide toothy grin (v13 28s), big shout with dark purple or red inside plus top teeth (v03 73s, v06 52s), gritted wavy mouth (v09 36s) | Smile arc, small "o", open smile with tongue |
| Women | Separate face set: lashes, side glance, lips (v10 76s, v15 52s) | Same face as everyone |
| Expression vs line | Matches the words: shock, worry, grin, frown inside one sentence | Pip smiles while saying "It's not enough" (snap 23) |

**How often faces change (measured, v13 62–68s):** about 13 face swaps in 6 s, so **~2 per second**. The emotion (eyes) changes
**every 1–1.5 s** (6 different emotions in 6 s). Talking = swapping between an open shout and a small "o" ~2–3 times a second.
**Ours (snap 22–23):** the mouth flaps 3 times a second, but the **eyes never change and there are no blinks**, so it reads as one emotion per shot.

## 3. Hair
| | Gneef | Ours |
|---|---|---|
| Build | Big smooth-shaded **blades** of hair, about 25% wider than the head; the fringe covers the forehead down to the eyes; sweeps sideways; slightly glossy | Small dark **cone spikes** in a ring on top; forehead bare; matte; looks like a crown |
| Variety | 15+ styles: hero orange swept fringe; orange double buns (Nova v03); long straight brown; long wavy blonde; blonde pigtails; red double buns (v10); white grandma bun and bob; black curly; slick black emo (v13 44s); bald + moustache (v06 76s); bald yellow "noob"; ponytail; beards (v11 28s); plus hats: captain, top hat, beanie, helmets, bucket hat, lifeguard cap | 2 styles (spiky, messy) + an optional bun, on 78 outfits |

**The hero:** orange swept hair (about `#ec6a10`, darker orange in the shadow), fringe over the eyes, warm peach-orange skin, cream cable-knit
sweater with orange cuffs, brown trousers (v13, v05 48s, v10 4s). Our `kid` outfit already has the same colours; the hair is the gap.

## 4. Movement
| | Gneef | Ours |
|---|---|---|
| Head while talking | Moves every frame: nods, tilts, turns ~10–15°, leans in on shock (v13 64–68s, v03 72.7–73.2s) | Still (the rig has nod/look/tilt controls but stories rarely use them) |
| Arms/body | Arms gesture on most lines, the body sways; actions run through shots (pickaxe swings v03 73–75s) | Mostly set poses held for the whole shot |
| Reactions | Shock = face swap + head pulls back + camera jolt, all on the same frame | Face swap only |

## 5. Rebuild plan (after your OK)
1. **Hair system:** new hair made of shaped "blade" locks (data per style), smooth shading, fringe over the forehead. Build **12+ styles**: the hero
   swept fringe, buns, long, ponytail, pigtails, bob, curly, slick, bald, beard and moustache add-ons. Plus more hats. Check each with a 4-angle turnaround.
2. **Face set:** redraw faces Gneef-style (no highlights, eye shapes carry the emotion, thick small mouths with dark interiors and teeth),
   about 16 emotions × 3 mouth states, + a women's face set with lashes. Add **blinks** every 2–4 s and eyes that look where the head turns.
3. **Acting layer:** per line, an emotion picked from the words (shock words → shock face + head jerk); emotion changes every ~1–1.5 s;
   automatic head nods/tilts that follow the voice's loudness; gesture poses on stressed words. Same for every story, no hand work per shot.
4. **Test:** rebuild the hero and 5 other characters, render the same close-ups as `gneef_vs_ours_faces.jpg` side by side,
   then a 10 s talking clip measured with the same 6 fps count (target ~2 face swaps/s, head never still).

## 6. Not adopted, and why
| Idea | Why not |
|---|---|
| Make the videos in Roblox Studio like Gneef | Manual work in Studio, can't be scripted or batch-rendered from our pipeline |
| Download ready-made hair models | Licences are unclear and every download needs your OK; building our own hair in code keeps it ours |
| Real lip-sync | Gneef doesn't do it either; mouth swaps on loudness are what he does |
