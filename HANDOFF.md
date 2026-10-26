# HANDOFF: Roblox block animations in three.js (copy Gneef's style)

Last updated: 26 Oct 2026, round r21 (see STATUS.md r18-r21 for the newest state; it overrides sections 2/6/7 below where they differ).

**26 Oct direction from Yami (overrides older notes):** r18 `mop:` hair is FROZEN as a fallback. Current hair = NEW
pure-code low-poly system `gneef3d\web\hairlp.js` ('lp:' styles; rules in STYLE.md "Hair (r19 low-poly)"), covering
hero, messy, short, long, buns, ponytail, old man, moustache, beard. Characters' faces/acting are the other priority.
Every round must make changes that are VISIBLE: progress image = `tools\round_cmp.py` crops (Gneef | old | new,
labelled, pixel diff); a row with diff < ~3 doesn't count. Critic each round, video every 2 rounds, freeze check.
Never edit shot/hair code while a video render is running (shots load modules fresh, so a mid-render edit mixes rounds).

**State at r25 (26 Oct, latest):** hair = Yami chose ready-made ONLINE models (CC0/CC-BY/commercial-OK only, logged in
`CREDITS.md`, nothing ripped from Roblox). The GLB pipeline is done and tested (`gneef3d\ASSETS.md`); waiting for Yami
to pick/download the files (Sketchfab needs his login). Current in-scene hair = 'sh:' (hairshell.js). Faces: r24
bold set (K 2.6, BOLD strokes, catalogue `renders\r24\gneef_face_catalogue.jpg`, board `renders\r24\face_board.jpg`).
Open next: textures (wood/fabric/frosting) + light/shadow depth in the sets, scene 1 shots E/F, scenes 2-3
(frames grabbed), critic round, his audio for the new scenes (Yami to supply). **Update this same file at the end of every session.**
Project root: `C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\` (Windows PC, Radeon RX 580). All paths below are relative to it.

---

## 1. Project goal
- **What we're building:** Roblox-style R6 block-character animations, made **only in three.js code** (no Roblox Studio), rendered on this PC's GPU.
- **Target look:** copy YouTube **@Gneef** (Roblox story Shorts, 1.5M subs) *exactly*: R6 avatars, catalogue hair, hand-drawn face decals, Roblox "Future" lighting, word-by-word white captions, first-person story voice-over.
- **Test bench:** a shot-for-shot recreation of the first 10.5 s of his short "We Glitched The System" (youtube.com/shorts/-USNKk7fTzA, 8 shots), compared frame by frame with his footage and scored by a separate critic agent.
- **End result:** Gneef's whole look becomes the standard for Yami's own story Shorts (pipeline already exists in `light-story-kit\`: "Everyone Has A Light Above Their Head", 65 s, Mike voice-over, SFX, music). Characters first (hair, faces, animation), then lighting and sets.

## 2. Current state
**Works / accepted by Yami**
- Backgrounds, sets, cars and lighting: Yami says these are fine. Don't spend time there now.
- GPU render pipeline (headless Chrome, D3D11): stills, videos, Gneef-vs-ours side-by-side with Gneef's audio, freeze check.
- Shot 2 camera re-timed to Gneef's 30 fps grabs (r15).
- r16 face set (brush-drawn, 22 expressions) is the right direction; the critic agrees that simple decals are right.
- r16/r17 hair system (`hairmop.js`) is "a better direction" (Yami), **but still doesn't look like Gneef's hair** (main open problem).

**Scores (critic agent, 0-10):** r12 5.9, r15 6.0, r16 6.0 (hair 4.5, face 6.0, character model 7.0, sets 6.5).

**What we were doing at the end**
- Round r17: hair v6 (fewer, thicker, brighter locks, ~20), near-black shaggy NPC hair, bigger fear/shock faces.
- r17 hair look-dev was rendered (`renders\r17\hair_vs_gneef.jpg`). After that, the top-right spike was shortened in code, so that sheet is slightly out of date.
- **NOT done for r17:** clip stills, video, side-by-side, critic. The latest full video is r16 (`renders\r16\clip10.mp4`, side-by-side `renders\side_by_side\gneef_vs_ours_10s_r16.mp4`, no frozen frames).
- Light-story-kit has NOT received the new hair/faces yet (it waits for Yami to approve the hero's look).

## 3. File structure
| Path | What it does |
|---|---|
| `HANDOFF.md` | This file. Read first. |
| `START_HERE.md` | Short orientation + Yami's rules. |
| `STATUS.md` | Per-round log ("LATEST" at the top): r16 notes, r15 audit/corrections, score history. |
| `gneef3d\STYLE.md` | Every measured Gneef rule (scale, light, **Hair (r16)**, **Faces (r16)**, camera, acting, captions). |
| `gneef3d\critic_prompt.md` | Prompt template for the separate critic agent. |
| `gneef3d\web\main.js` | Renderer, grade, bloom, captions, name tags, ground shadows; `window.boot(shot)`, `window.frame(t)`. |
| `gneef3d\web\character.js` | R6 rig (head drum R 0.62, H 1.22, corners 0.3), face patch, `makeHair(style)`, hats, props. `makeHair` routes `'mop:*'` to hairmop.js, `'plates:*'` to hairplates.js, else old ribbon styles. |
| `gneef3d\web\hairmop.js` | **Current hair system** (r16-r17). Styles `hero`, `messy` (black NPC), `short` (cop). Old versions kept as `heroV2..V4`. |
| `gneef3d\web\face.js` | **Current face set** (r16-r17). `faceTexture(emo, open, opt)`, `EMO` table. Backup of old set: `face_r15_backup.js`. |
| `gneef3d\web\cast.js` | Characters: hero `hair: 'mop:hero', hairColor '#ff7418'`; npcWhite `'mop:messy' '#161516'`; cop `'mop:short'`; noob, speedy, goblin, girl. |
| `gneef3d\web\acting.js` | Poses, R6 walk, jumps, heads locked unless talking, `act(ch, script, t)` (emos/mouth/blink schedule). |
| `gneef3d\web\shots\shot1..8.js` | The 8 recreated shots (`shot2` -> `hero.js` = hero + camera keys). `pc_kit.js` = cars, death/respawn, `cameraKeys`, `bigFace` (now a no-op). |
| `gneef3d\web\shots\hairlab2.js` | Hair look-dev: 4 head turns per style; t=0 hero, 1 messy, 2 short, 3 hero at Gneef's 3.33 s angle. |
| `gneef3d\web\shots\facelab.js` | Face look-dev: all `EMO` faces on heads; t=0 hero, 1 noob (+2/+4 = mouth states 1/2). |
| `gneef3d\web\hairplates.js` (+`_r15_backup`) | r14-r15 hair (`plates:hero`), fallback only. |
| `pc_render\clip10.mjs` | `node pc_render\clip10.mjs stills rN [shots]` -> `renders\rN\s<k>_<0..2>.jpg` + `cmp_a/b/c.jpg`; `video rN` -> `renders\rN\clip10.mp4`. |
| `pc_render\gneef_driver.mjs` | Runs any shot module: `node pc_render\gneef_driver.mjs <shot> <out_%d.jpg> --still t1,t2 --w 1080 --h 1920`. |
| `pc_render\compose_sbs.py` | Windows side-by-side: `python pc_render\compose_sbs.py <ours.mp4> <out.mp4> "LABEL"` (Gneef left, his audio). |
| `tools\shot_cmp.py` | `python tools\shot_cmp.py <shot> <old> <new>` -> Gneef \| old \| new for one shot. |
| `tools\progress_sheet.py` | `python tools\progress_sheet.py <old> <new>` -> `renders\<new>\progress.jpg` (all 8 shots). |
| `tools\yt_list.mjs` | Lists a channel's Shorts ids + titles: `node tools\yt_list.mjs @Gneef`. |
| `tools\yt_frames.mjs` | Grabs frames from a Short: `node tools\yt_frames.mjs <id> 0 150 1 720` -> `refs\gneef_video\<id>_0-150@1\`. |
| `tools\grid.py`, `tools\pick.py` | Contact sheet of grabbed frames; side-by-side crops (`file.jpg:x0,y0,x1,y1` as 0-1 fractions). |
| `refs\gneef_video\` | Gneef frames: 6 fps + 30 fps grabs of the 10 s clip, `ref_stills\` (exact instants), and r16 study sets for Yoa3OIf5qMc, s7gKFPKoMXc, NY5Ma2qKmzM, RVszt4A-ucc, J0OQXSo1chk, nEfTh1zPyLE. `refs\gneef_reference.wav` = his audio. |
| `renders\rN\` | Each round's stills/sheets/videos. `renders\side_by_side\` = Gneef vs ours MP4s. |
| `light-story-kit\` | Story video pipeline (own `src\hair.js`, `src\face.js`, `src\rig.js`, `MAKE_VIDEO.bat`, audio mix). See `COMBINED_OVERVIEW.md`, `PROJECT_CONTEXT.md`. |

**How they connect:** clip10/gneef_driver serve `gneef3d\` over local HTTP to installed Chrome, which imports `web\shots\<shot>.js`; shots build characters via `character.js` (which pulls `face.js`, `hairmop.js`) from `cast.js` specs and animate with `acting.js`; frames are posted back and saved as JPGs or piped to ffmpeg.

## 4. Key decisions (and what failed)
- **three.js only, rendered on the local GPU.** Roblox Studio was tried and dropped (can't be automated).
- **Builder + separate critic agent every round**, using stills beside Gneef's frames. Self-scores ran ~0.5 high, so trust the critic. Check critic claims against the refs before applying them, because some contradict his frames.
- **Every character uses the same R6 base.** Only colours, clothes and accessories (hair by name, hats) differ.
- **Study his real frames before changing a look** (r16: ~900 frames from 6 shorts). Rules live in STYLE.md.
- **Faces (r16):** brush-stroke decals drawn at Gneef's feature size for everyone (`K = 1.85` in face.js), asymmetric per-side specs. `bigFace` zoom is switched off because face.js now draws at full size.
- **Shot 2 camera (r15, from 30 fps grabs):** a level lens at head height, a steady push from 1.43 to 2.47 s, a hard cut at ~2.48 s to chest-up, then a slow creep. The old "still until 2.1, cut at 2.6" note was wrong.
- **Hair: what failed (don't retry):**
  - r9-r13 wavy ribbon locks (`swept`/`sweptPart`) read as noodles or a mop. A thin shell with a cut edge was rejected ("awful"). A hand-modelled flap mesh (`hairmesh.js`) was rejected ("just strands"). A rounder, bigger head was rejected ("too big, weird").
  - r14-r15 thick diamond plates (`plates:hero`) read as a helmet.
  - **Root cause of all of these:** the locks were bent over a floating ellipsoid "hair surface", so every style came out as the same dome with too few tips.
  - r16 v1-v4 (many thin plates) read as palm fronds, then a pinecone/artichoke. Flat shading on curved plates read as crumpled paper. Per-plate self-shadow gave an artichoke look, so `noSelfShadow` stays on. Thin long wisps read as wires.
  - **Current approach (v6):** ~20 thick broad locks in tiers that follow the real head profile, paths straight in the head's polar map, a cap underneath, a soft vertex-colour gradient.
- **Eyes:** the r14 note "Gneef's eyes are 15% smaller" was WRONG. They're bigger (~0.17 head width) and sit high (~38% down the head).

## 5. Yami's preferences
- Work **locally on this PC**. No cloud uploads except the ElevenLabs API for voice/SFX.
- **Short, plain replies.** Deliver **MP4s AND stills**, not long text. Send a progress image (Gneef | old | new) and score after each round.
- **Characters first.** Run a critic agent each round until it scores **> 8**.
- **Change hair in small steps** and show a still beside Gneef's before rolling anything out.
- **Don't go backwards:** check STATUS.md/HANDOFF.md before changing anything. Keep fallbacks so any change can be reverted.
- Every 5 rounds, review the clip as video for motion problems (floating characters).
- **Audio standard (every video):** ElevenLabs voice "Mike - Animation, Explainers & Gaming" loudest; SFX about voice -12.5 LU; Temporex "Numbers" music about voice -13.5 LU; master -14 LUFS; no ambience (`light-story-kit\tools\mix_final.py`).
- Always check the final MP4 for frozen frames: `ffmpeg -i out.mp4 -vf freezedetect=n=0.001:d=0.5 -map 0:v -f null -`.
- Code style: match the surrounding code (dense one-line JS, comments that say *why* plus the round tag, e.g. `// r16: ...`).
- Update the handoff/STATUS at the end of every session.

## 6. Code that matters
**Hair hook** (`character.js`, in `makeHair`):
```js
if (style.startsWith('mop:')) { grp.add(mopHair(style.slice(4), color, seed)); return grp; } // r16 hairmop.js
```
**Hair surface + plate path** (`hairmop.js`): plates follow the real head profile, offset along its normal.
```js
const HR = 0.62, HT = 0.61, CR = 0.3, A = HR - CR, YC = HT - CR; const L1 = A, L2 = CR * Math.PI / 2;
function prof(u) { // arclength u from top centre: flat top -> 0.3 corner -> straight side (continues below the head)
  if (u <= L1) return { r: u, y: HT, nr: 0, ny: 1 };
  if (u <= L1 + L2) { const a = Math.PI / 2 - (u - L1) / CR; return { r: A + Math.cos(a) * CR, y: YC + Math.sin(a) * CR, nr: Math.cos(a), ny: Math.sin(a) }; }
  return { r: HR, y: YC - (u - L1 - L2), nr: 1, ny: 0 };
}
export function surf(th, u, off = 0) { /* th deg: 0 = face, + = character's left (screen right) */ }
// plate({ th0,u0, th1,u1, off0, lift, flare, fp, w, t, shade, segs, taper, belly, curlK }):
//   path = straight line in polar map X = u sin th, Z = u cos th; offset = off0 + lift*sin(pi s) + flare*s^fp;
//   cross-section 4 verts (edges curled toward head, ridge t); width w*(1 - s^taper); vertex colour gradient.
```
**Current hero style (v6)** (`STYLES.hero`):
```js
cap: { edge: [0.62, 1.05, 1.32], off: 0.02, shade: 1.0 },
rings: [ // n plates spread over th[0..1], roots u0 -> tips u1
  { n: 7, th: [70, 290], u0: 0.9,  u1: 1.38, off0: 0.08, flare: 0.06, w: 1.0,  sweep: 4,   shade: 0.97 },
  { n: 7, th: [62, 298], u0: 0.5,  u1: 1.16, off0: 0.14, flare: 0.07, w: 1.05, sweep: 8,   shade: 1.0, phase: 0.5 },
  { n: 6, th: [0, 360],  u0: 0.18, u1: 0.86, off0: 0.19, flare: 0.05, w: 1.05, sweep: -18, shade: 1.02 },
  { n: 3, th: [0, 360],  u0: 0.0,  u1: 0.5,  off0: 0.23, flare: 0.04, w: 0.95, sweep: -24, shade: 1.05, phase: 0.4 } ],
plates: [ /* 3 fringe points swept screen-left, tips u~0.86-0.9 (eye tops); point out left; spike top-right (flare 0.2); one at back */ ],
taper: 1.6, noSelfShadow: true, plateOpts: { segs: 5, belly: 0.1, curlK: 0.14, t: 0.07 }, jitter: { th: 6, u: 0.05, w: 0.1 }
```
Useful landmarks: eye tops at y ~0.24 ≈ u 0.86 on the face; u 1.35 ≈ y -0.25 (cheek); side wall starts at u 0.79.

**Face layout + API** (`face.js`):
```js
const K = 1.85, CY = 290;                 // whole face drawn at unit size, then scaled by K about (512, CY)
const EX = 104, EY = CY + (165 - CY) / K, MY = CY + (420 - CY) / K;  // final: eyes y~165, mouth y~420 (canvas 1024x560, 823 px/stud)
// EMO.<name> = { eyes: {shared spec}, L: {screen-left eye}, R: {screen-right eye}, m: [closed, half, open], mo: {dx, dy, tilt, s}, extra: {stress, sweat} }
// eye spec: kind 'solid'|'white'|'closed'|'shut'|'x'|'spiral'|'squeeze', s, sx, sy, tilt, lid {cut, slope, bottom},
//           pupil {x, y, r}, tint, bags, under, tear, brow {dy, tilt, curve, w, len}
// mouths: smallsmile smile smirk flat frown smallfrown wavy o(red centre) O open talk shout scream wavyopen grin grinopen grit
export function faceTexture(emo, open = 0, opt = {}) // opt: blink, female, lip, look, stache
```
**Camera keys** (`pc_kit.js`): `[t, pos, target, fov, { ease | lin }]`. Without `ease`/`lin` on the NEXT key, the camera holds (a hard cut).

## 7. Next steps (priority order)
1. **Hair still doesn't look like Gneef's (Yami: better direction, needs improvement).** Work in `hairmop.js` `STYLES.hero` with `hairlab2` stills beside his frames (`renders\r17\hair_vs_gneef.jpg` pattern; refs: knocker f0068, laugh f0083-f0087, string f0096-f0101). Known gaps: his locks are bigger, flatter low-poly planes with crisp edges, and his crown/fringe sweep reads as one swoop. Ours reads rounder, and the back view still looks like an artichoke. Small steps, show stills first.
2. Render r17 fully: `node pc_render\clip10.mjs stills r17`, `python tools\shot_cmp.py 2 r15 r17`, `python tools\progress_sheet.py r16 r17`, then `video r17` + `compose_sbs.py` + freeze check. Run the critic (`gneef3d\critic_prompt.md`, images: cmp_a/b/c, s2_cmp, hair_vs_gneef, facelab). Send Yami the progress image + score.
3. Use the richer expressions in the shots: more face swaps per beat (~2/s like Gneef), asymmetric faces, white-eye fear in shot 7, big open D-mouth on the respawn (shot 8, `elated`).
4. Other hair styles to the new system: girl `buns`, grey/white old-man hair (Gneef's has painted curl lines in a texture).
5. After Yami approves the hero's look: port `hairmop.js` + the new `face.js` into `light-story-kit\src\` (hair.js hook; face.js; set `rig.js` FACE_ZOOM to 1), give Milo `hair: 'mop:hero'`, `node tools\build.mjs`, re-make the Light video (MAKE_VIDEO.bat) with the audio standard.
6. Continue the critic loop until it scores > 8 (characters first; the critic's remaining non-character notes: shot 3/8 framing ~25% closer, name tags whiter and ~1.6x bigger).

## 8. Open bugs / questions
- **Driver output naming:** `gneef_driver.mjs --still 0,1,3` names files by INDEX (`_0,_1,_2`), not by time. This caused stale images in sheets. Always map index -> time yourself or delete old files first.
- **Raised brows can clip** at the top of the face patch (patch top = y 0.32, i.e. 0.29 studs below the head top). Extend `FACEGEO` in character.js (and the canvas) if brows get cut.
- Fixed, but watch for it: `Uncaught SyntaxError: Unexpected end of input @/web/face.js:210`. It came from a `//` comment inserted mid-line that swallowed a closing brace. Check with `node --check` on a `.mjs` copy after edits.
- PC: if every command says **"Access is denied"**, 360 Total Security is blocking Claude. Re-trust `%LOCALAPPDATA%\Claude-Data\...\claude-code` in it.
- Critic vs refs disagreements: eye size, head shape. The critic wants a squatter head. Yami rejected a rounder/bigger head before, so ask him before changing the head.
- Open question for Yami: do the r16/r17 faces match what he meant by "painted, darker, deeper"? Review `renders\r16\facelab_0.jpg` vs `renders\r16\gneef_faces_ref.jpg`.
