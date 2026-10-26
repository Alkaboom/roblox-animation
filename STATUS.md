# Where we are (read this first)

Last updated: 2026-10-25, end of the session on Yami's first account. Yami is moving to another Claude account;
this file is the full handoff. Also read `gneef3d/STYLE.md` (the style rules) and `renders/scores.md` (every round).

## The job
Recreate the first ~10.5 s of a Gneef Roblox short ("We Glitched The System", 8 shots) in three.js, rendered on this
Windows PC, in a builder/critic loop. Each round renders stills at Gneef's exact timestamps, puts them under Gneef's
frames and gets a 0-10 score for how close the look and motion are.
The real goal is bigger: **Gneef's whole look becomes our standard for all of Yami's own stories** (later also his
pacing, transitions and scripts). Every fix goes into the shared kit; every measured rule goes into `gneef3d/STYLE.md`.

## SCORING CHANGE from r22: the critic judges hair as "clean, appealing Roblox catalogue-style low-poly hair that
fits the character", not as a match to Gneef's exact locks (critic_prompt.md). Hair scores from r22 on are not
directly comparable with r16-r21. Priority from r22: faces + acting; hair max one small cleanup per round.

## r29 (26 Oct) - LATEST: hair stabilised inside the existing sh: system (Yami's Part 1 spec)
- Snapshot before editing: `backups\r29_pre_hair_web.zip`. Backups `hairshell_r28_backup.js`, `assets_r28_backup.js`.
- ONE interface: `makeHair(style, colour, seed, params)` / cast `hairParams`. 'sh:<preset>' = procedural presets
  (hairshell.js), 'asset:<id>' = free imported meshes (assets.js + manifest + sockets). params: volume, fringeLen,
  sideLen, napeLen, crownLen, sweep, vary; seeds give bounded variation (tips +-8% length, +-3 deg, wavy edges).
  Layers carry `sec` (cap/fringe/side/nape/crown) so params target sections; `edgeJit` = wavy section edges.
- Families: short/swept/messy = hero, messy, short; long/ponytail/buns = long, buns, bun, ponytail; facial = stache,
  beard (bands with startU). Old presets kept (`heroR23`).
- Hero r29 preset: full cap + compact crown (4 uneven flaps) + chunky swept fringe (7 flaps) + uneven sides (screen-right
  longer) + 4-flap nape + 2 spikes. Board `renders\r29\hero_hair_board.jpg` (Gneef | r23 | r29, 7 angles), motion
  `renders\r29\hero_hair_motion.mp4`. Honest: fringe/side/close-up better; back still a rounded dome; "above" camera
  sits inside the hair (lab framing issue, not the hair). AWAITING Yami's review before other characters.
- assets.js hole filler: pure `vkey` + `fillHoles` exported; unit test `gneef3d\tools\test_fill.mjs` passes and FAILS
  3/4 checks when the old ',,' key is put back. Long hair re-rendered after the fix: unchanged/clean.
- `hairsdf.js` ('sdf:') = isolated experiment only, unused (it was another full generator; don't extend it).
- GitHub: Yami chose "everything (~1.24 GB)". Waiting for his OK to `winget install Git.Git GitHub.cli`, then he runs
  `gh auth login`; then create the PRIVATE repo and push. `.gitignore` ready.

## r27-r28 (26 Oct)
- r27 faces (backup `face_r25_backup.js`): squint ")m(" arcs 1.6x lower + brows; terror mouth taller with corners down;
  new `sweatFear` (droopy lids, upside-down red D) and `frownPlain` (old man); beard band moved below the mouth
  (hairshell `beard` startU 1.38). NOTE: lid `slope` comes out MIRRORED between the two eyes; give L its own slope.
  Scene 1 reframed (backup `scene_a9_r26_backup.js`); chalkboard text smaller. Critic r27: 6.4 (face 7.5, hair 6.5).
  Sheets `renders\r27\changes.jpg`, `face_board.jpg`, `a9_cmp.jpg`.
- r28 assets.js: FIXED the hole-fill vertex key (it was the constant ',,' - PowerShell ate the `${}`), so fill
  treated every triangle as every other's neighbour.
- r28 NEW `web\hairsdf.js` ('sdf:hero'): one sculpted solid (dome cut at the hairline + flattened lock blades +
  fringe + spikes, smooth-unioned) meshed with three's MarchingCubes (res 120). Board Gneef | sh:hero | sdf:hero at 7
  angles `renders\r28\hero_hair_board.jpg`, motion `renders\r28\hero_hair_motion.mp4`. Better front/3-4/close-up,
  worse side/back (round lobes). NOT rolled out; waiting for Yami's review. v1 kept as `hairsdf_v1.js`.
- No free spiky-hero source exists (Sloyd/Poly Pizza searched; Sketchfab needs login; spend no money).
- GitHub prep: git and gh are NOT installed. `.gitignore` written; secret scan clean; no file > 50 MB; repo would be
  ~1.24 GB / 3,760 files after ignoring 1.6 GB of per-frame JPG dumps + node_modules + browser profiles.

## r26 (26 Oct): imported hair survey (Sloyd free library, CC BY 4.0)
- Downloaded 17 more Sloyd characters (`gneef3d\assets\src\sloyd_<id>\`), reviewed: `renders\r26\candidate_heads.jpg`.
  Sloyd's library has NO spiky hero, messy-black, short or bun hair in Roblox style that cuts out cleanly.
- assets.js extractor (backup `assets_r25_backup.js`): hue window (wrapping) + sat/lightness limits, height band,
  `fill` (closes holes using a looser near-hair colour window, from `fillMinY`), `whole` (connected pieces; useless on
  Sloyd's single-blob meshes). Look-dev `shots\assetlab.js`, `assetlab_pick.js`, `glbgrid.js`.
- Board Gneef | code | imported: `renders\r26\hair_import_board.jpg`. ADOPTED: long hair (hair_long_sloyd; crown gap
  fixed by fit width 1.7 / depth 1.68 / top 0.2). REJECTED: old-man (tidy combed, Gneef's is wild; our code is closer),
  hero/messy/bun/long_red (broken cuts or wrong style). Manifest marks status per entry.
- Long hair in use: the student behind the hero in scene 1 (`scene_a9.js`). Scene 1 r26: `renders\r26\a9_cmp.jpg`,
  `renders\r26\scene_a9.mp4`, `renders\side_by_side\scene_a9_gneef_vs_ours_r26.mp4` (silent, no frozen frames).
  The 10 s clip has no long-hair character, so it is unchanged (r25 regression stills still valid).
- `CREDITS.md` has the ready-to-paste credit line for video descriptions.

## r25 (26 Oct): GLB asset pipeline (Yami: hair from ready-made online models)
- See `gneef3d\ASSETS.md` (engine facts, sockets, manifest schema, animation-import study, library plan).
- New: `web\assets.js`, Roblox-named sockets in character.js (`ch.att`), `makeHair('asset:<id>')`, cast field
  `accessories`, `preloadAssets()` in main.js boot, `assets\manifest.json`, `..\CREDITS.md`, `tools\export_glb.mjs`,
  test shot `shots\assettest.js`. Backups: `character_r24_backup.js`, `main_r24_backup.js`.
- Regression: clip stills with no assets = r24 pixel-identical (mean diff 0.000 on all 24).
- Test asset = our own sh:hero exported to GLB (nothing downloaded yet): `renders\r25\asset_board.jpg`,
  `renders\r25\asset_motion_test.mp4` (no frozen frames; hair stays locked to the head).
- r25 sets: `surfaceMat()` in sets.js (wood/fabric/plaster/carpet/frosting canvas maps + bump; backup
  `sets_r24_backup.js`), opt-in GTAO in main.js (`shot.ao`), warm PointLights with falloff + less hemi fill + con 1.12
  in scene_a9 (backup `scene_a9_r24_backup.js`). Sheet `renders\r25\changes.jpg`; video `renders\r25\scene_a9.mp4`,
  side-by-side `renders\side_by_side\scene_a9_gneef_vs_ours_r25.mp4` (silent, no frozen frames).
- Critic r25: 6.3 (face 7.5 up from 7, texture/depth 5, framing 5). It says Gneef's desks/cake/walls are FLAT
  SmoothPlastic (true in his frame f0189), so the wood grain moves AWAY from his look; keep AO + warm falloff.
  Asked Yami which he prefers. Worst face pairs: terror, scream, sweat_fear, sad_old, squeeze (too small).
- REAL IMPORT TEST done: Sloyd CC BY 4.0 Roblox-style character (one combined mesh) -> manifest hair_long_sloyd
  with extract (hair triangles picked by texture colour + height) and it (width/depth/top to the R6 head; the
  source head is shallower, so depth is fitted separately); painted texture turned grey so hairColor recolours it.
  Board enders\r25\import_board.jpg (Gneef | sh:long | imported): clearly better; 2 small skin gaps at the crown.
  Motion enders\r25\import_motion_test.mp4 (no frozen frames). Logged in CREDITS.md (needs a credit line).
  Viewer for any GLB: shots\glbview.js (globalThis.GLB).
- (old) WAITING on Yami: which online hair files to download (Sketchfab needs his login; OpenGameArt CC0 ones are .blend =
  need Blender, not installed; Quaternius glTF hairstyles are free-commercial but not Roblox-styled).

## r24 (26 Oct): bold faces (paused mid-round for the asset pipeline)
- Face catalogue of 30 Gneef expressions: `tools\face_cat.py` -> `renders\r24\gneef_face_catalogue.jpg` (cell 10 and
  24 are bad crops). Board Gneef | ours for 28: `shots\faceboard.js` + `tools\face_board.py r24` -> `renders\r24\face_board.jpg`.
- face.js (backup `face_r23_backup.js`): features 1.4x bigger (K 1.85 -> 2.6; Gneef's eyes ~0.2 head widths tall),
  strokes thick and near-uniform (`BOLD` k 1.45, flat 0.6 inside brush()), Gneef colours (lavender-grey whites
  #dcdbe8, lavender teeth, purple mouth inside, pure black ink). New EMO: squeezeM ")m(", gape (pale 'W' mouth),
  pout ('dot'), annoyed, fury, terror ('teeth' mouth), frownBig, Obig. Scene check `renders\r24\a9_cmp.jpg`.
- Not done yet: critic for r24, textures/depth, scenes 2-3. Hair: Yami chose online models (asset pipeline next).

## r23 (26 Oct): hair diagnosis + NEW structural hair system
- Board of 26 Gneef hair crops: `tools\hair_board.py` -> `renders\r23\gneef_hair_board.jpg`. Diagnosis written to
  STYLE.md "Hair DIAGNOSIS": smooth puffy dome, tips ONLY on the rim (+2-3 top spikes); all our earlier systems put
  tips over the whole surface (= petals/artichoke).
- NEW `gneef3d\web\hairshell.js` ('sh:' styles: hero, messy, short, long, buns, ponytail, old, stache, beard). Layers
  = shells with a saw-tooth rim (`tips` [[th, len, sweep]] or `n`), `edge`, `valley` [f,s,b], `puff`, `ridges`,
  `flare`, `sweep`; hero = main shell + overlapping upper fringe layer + 2 side-wisp layers + 5 spikes.
  Bug found+fixed: recomputing normals after toNonIndexed() flat-shaded every triangle (speckle).
  Look-dev `shots\hairlab4.js` (t 3-9 = hero at the board's angles); `hairlab4lp.js` renders the r19-r22 'lp:' hair
  at the same angles. Board vs ours: `renders\r23\hair_board_vs_ours.jpg` (Gneef | r22 | r23).
- Status: front/3-4/close-up and black hair clearly closer; back still too tall/round ("pumpkin"); old man rough.
  Not yet in cast.js (shown to Yami first). Fallbacks: 'lp:*' (r19-r22), 'mop:*' (r18).
- cast.js now uses 'sh:' hair (backup `cast_r22_backup.js`).
- NEW TEST SCENE 1 `shots\scene_a9.js` = Gneef a9F3W62BZF8 29-39 s (9 shots, breakdown in the file header), new
  interior sets `web\sets.js` (hall, classroom, chalkboard, wallClock, dining), tex.js `tie` + `floral`, faces
  `beam`/`laugh`, hair `sh:bun`, R6 sit poses. Compare: `tools\scene_cmp.py` -> `renders\r23\a9_cmp.jpg`.
  Video `renders\r23\scene_a9.mp4`, side-by-side `renders\side_by_side\scene_a9_gneef_vs_ours_r23.mp4` (SILENT:
  waiting for Yami to supply the audio; no frozen frames). Weak shots: E (classroom angle), F (teacher face/hair).
- Scenes 2-3 frames grabbed (30 fps): 2SHj45bP9nk_54-64@30, 6GQ8fmJCd_Q_35-45@30; not built yet.
- New test scenes: 1 fps grabs of 2SHj45bP9nk, 6GQ8fmJCd_Q, 2hqi5vYh7jY, a9F3W62BZF8 in refs\gneef_video\<id>_0-75@1.

## r22 (26 Oct)
- face.js: new `cheery` (arched thick brows close above the eyes, small open red D smile) and `sly` (one half-lidded
  eye, side smirk) from Gneef f0007; shot 3: Froggy + noob 'cheery', SpeedyBlox 'sly'. hairlp.js: emissive 0.28 x
  colour so hair shadows stay orange. `renders\r22\changes.jpg`.
- Critic r22: 6.4 (face 7, hair 5, acting 6). Open model issue: Gneef's SpeedyBlox has a PALE face, a blue balaclava
  round the face and a lime helmet (ours: tan face, thin band, green dome), so his smirk is hidden under our hat.
- NEXT (Yami 26 Oct 04:24): hair diagnosis board (20-30 Gneef hair crops vs ours, same angle) BEFORE any new hair
  code; test theory = sculpted SDF mesh (marching cubes) + procedural painted texture; and 3-4 NEW ~10 s test scenes
  from his latest shorts (2SHj45bP9nk, 6GQ8fmJCd_Q, 2hqi5vYh7jY, a9F3W62BZF8 are the newest) with side-by-sides.

## r21 (26 Oct)
- hairlp.js: smooth normals inside each part (mergeVertices; style `flat: true` keeps facets), hero shell front edge
  0.86 (forehead covered under the fringe), fringe w 0.74 at u 1.0; messy gloss removed (read as a bald patch).
  Backup of r20: `hairlp_r20_backup.js`.
- shot3.js (backup `shot3_r20_backup.js`): trio 3.0 apart (was 3.8), lens 18 out, 4.6 up, FOV 58, aimed lower:
  trio fills the width like Gneef 3b, less empty road.
- `renders\r21\changes.jpg`, video `renders\r21\clip10.mp4`, side-by-side `gneef_vs_ours_10s_r21.mp4`.

## r20 (26 Oct)
- hairlp.js: toon ramp -> lit flat facets (`toon: true` option kept); hero fringe 6 points to the brow line, crown
  dome +0.08; long hair 6 broad uneven locks (`uj` length jitter); beard = shell band (`u0`) + 5 locks; messy
  #221d1d. Critic r20: 6.2 (hair 4): facets read as "broken glass", gloss as a bald patch -> fixed in r21.

## r19 (26 Oct). Yami's new direction: freeze r18 hair, NEW pure-code low-poly hair, faces/acting, VISIBLE changes
- NEW `gneef3d\web\hairlp.js` ('lp:' styles, rules in STYLE.md "Hair (r19 low-poly)"): shell + chunky solid clumps,
  styles hero/messy/short/long/buns/ponytail/old/stache/beard (combine with '+'). Look-dev `shots\hairlab3.js`.
  cast.js: hero 'lp:hero', npc 'lp:messy', cop 'lp:short', girl 'lp:buns' (backup `cast_r18_backup.js`; r18 = 'mop:*').
- Shot 8 respawn face rebuilt from Gneef f0023 (`EMO.elated` round eyes + arched brows + new mouth 'D'; old = `elatedOld`).
- Face patch top y 0.32 -> 0.45 (`FACEGEO` in character.js + `FPAD` in face.js) so raised brows don't clip.
  Backups: `face_r18_backup.js`, `character_r18_backup.js`.
- NEW progress image `tools\round_cmp.py` -> `renders\r19\changes.jpg` (cropped rows, Gneef | r18 | r19, pixel diff).
- r19 video `renders\r19\clip10.mp4`, side-by-side `renders\side_by_side\gneef_vs_ours_10s_r19.mp4`, no frozen frames.
- Critic r19: 6.3 (hair 4.5, face 6.5, acting 6). Respawn face and back of head better; new hair "flat neon, unlit"
  (toon ramp saturates under our sun) -> r20 switches to lit flat facets.
- Note: the ~550-item "Gneef study" Yami mentioned = the r16 study (~900 frames, 6 shorts) in refs\gneef_video.

## r18 (26 Oct, PC session, autonomous critic loop)
- r17 finished with no code changes: stills, `progress.jpg`, `hair_vs_gneef.jpg` (new tool `tools\hair_vs.py <round>`),
  facelab, `clip10.mp4`, side-by-side `gneef_vs_ours_10s_r17.mp4` (no frozen frames). Critic r17: 6.3 (hair 4.5, face 6, model 6.5).
- r18 hair v7 (`hairmop.js` STYLES.hero; v6 kept as `heroV6`): long flat sheets (t 0.06, curl 0.06) rooted under a smooth
  raised cap dome (`cap.top`, new), ONE row of back/side locks with late taper (`ring.taper`, new) whose tips flick out,
  a 7-point fringe whose roots sit ~0.27 studs screen-RIGHT of the tips (polar-map X = u sin th: roots at the crown
  centre swept the tips the WRONG way), out-point to screen-left, shorter back spike. Hair no longer casts shadow on the
  face (`castShadow: false` style option): Gneef's faces are evenly lit.
- Colours (cast.js, backup `cast_r17_backup.js`): SKIN.peach #f08a48 -> #f7a064, hero hair #ff7418 -> #ff6410
  (Gneef knocker f0068 skin ~#fe965d, hair ~#fe5800-#fe6a00); hair and skin now separate.
- Tried and dropped in r18: a lower cap front edge (helmet line), wide fan sheets from the crown centre (wicker lattice),
  paper-thin t 0.035 sheets (streaks at medium distance).
- Critic r18: 6.4 (hair 5, face 6, model 6.5). "r18 a little closer than r17; still a busy pineapple of small sawtooth
  scales, not 8-12 big planes". Critic's "eyes too small" claim contradicts the r15 measurement (ignored).
- To go back: `hero` <- `heroV6` in hairmop.js, copy `cast_r17_backup.js` over cast.js.

## r17 (partial, end of 25 Oct session): see HANDOFF.md
Hair v6 in hairmop.js (~20 thick locks, brighter, side locks down), near-black shaggy 'messy' hair, bigger
shock/scared/terrified/elated faces. Only the hair look-dev was rendered (`renders\r17\hair_vs_gneef.jpg`); clip stills,
video and critic for r17 are NOT done. Yami: hair is "a better direction" but still doesn't look like Gneef's.
r16 critic: 6.0 (hair 4.5). Latest full video: r16.

## >>> r16 (25 Oct, PC session) <<<
**Yami's verdict on r15 (25 Oct):** backgrounds, cars and lighting are FINE. The two things holding us back are
HAIR ("every character's hair looks completely ruined") and FACIAL EXPRESSIONS ("too basic, one level; Gneef's are
painted, darker, deeper, not symmetric"). He asked to study Gneef's channel directly and find the root cause.

**Done in r16**
- Studied ~900 frames (1 fps) of six Gneef shorts with `tools\yt_list.mjs` (lists his Shorts) + `tools\yt_frames.mjs`
  -> `refs\gneef_video\<id>_0-150@1\`; contact sheets with `tools\grid.py`, crops with `tools\pick.py`.
  Rules written into `gneef3d\STYLE.md` ("Hair (r16)", "Faces (r16)").
- NEW face set `gneef3d\web\face.js` (old one in `face_r15_backup.js`): brush strokes, asymmetry, white eyes +
  pupils, red "o", teeth, smudges, 22 emotions, drawn at Gneef's size for everyone (`bigFace` zoom switched off in
  pc_kit.js). Look-dev `shots\facelab.js` -> `renders\r16\facelab_0/1.jpg`.
- NEW hair system `gneef3d\web\hairmop.js` ('mop:hero' hero, 'mop:messy' npcWhite, 'mop:short' cop); root cause of
  all earlier failures in STYLE.md. Old plates hair kept (`plates:hero`, backup `hairplates_r15_backup.js`).
  Look-dev `shots\hairlab2.js` -> `renders\r16\hair_vs_gneef.jpg` (ours | Gneef pairs).
- r16 stills + sheets in `renders\r16\` (`s2_cmp.jpg` = Gneef | r15 | r16).
- **To go back** if Yami rejects: hero `hair: 'plates:hero'` (r15) or `'sweptPart'` + hairScale [0.93,0.9,0.93];
  faces: copy `face_r15_backup.js` over `face.js` and set `bigFace.legacy = true` in pc_kit.js.

**Next**
1. Get Yami's verdict on `hair_vs_gneef.jpg` + `facelab_0.jpg`. Hair still differs: Gneef's plates are bigger,
   flatter low-poly planes with crisper edges; ours read a little rounder/fluffier.
2. Use the new expressions in the shots (more swaps per beat, asymmetric faces), then render video + side-by-side.
3. Port `hairmop.js` + new `face.js` into `light-story-kit\src\` (hair.js hook, face.js, rig.js FACE_ZOOM -> 1)
   after Yami approves the hero.

## r15 (25 Oct, PC session)
**Done this session**
- r14 rendered (stills + `renders\r14\clip10.mp4`) and side-by-side `renders\side_by_side\gneef_vs_ours_10s_r14.mp4`
  (no frozen frames). New Windows script `pc_render\compose_sbs.py <ours.mp4|frames_dir> <out.mp4> [label]`
  (refs + Arial Bold on this PC). New tool `tools\shot_cmp.py <shot> <old> <new>` = Gneef | old | new for one shot.
- r15 = `renders\r15\` (stills, `s2_cmp.jpg`, `s7_cmp.jpg`, `face_cmp.jpg`, `progress.jpg`, `clip10.mp4`),
  side-by-side `renders\side_by_side\gneef_vs_ours_10s_r15.mp4`. Critic score: see the table below.

**Audit of the r14 session: kept (it was right)**
- The `plates:hero` catalogue hair (hairplates.js) is closer to Gneef than `sweptPart`; kept and refined.
- r13 skyline towers, hero push-in idea, the side-by-side method, the eye-height measurement (eyes ~0.12 studs higher).

**Audit: CORRECTED (it was wrong; don't repeat)**
1. "Hair is frozen at sweptPart" (direction #4 below) is out of date: the hero wears `plates:hero` since r14.
2. Shot 2 camera timing was wrong since r9 ("still until 2.1 s, cut at 2.6 s"). The 30 fps grabs show: lens LEVEL at
   about head height, one steady push 1.43 -> 2.47 s (hero 33% -> 51% of frame height), hard cut at ~2.48 s to a
   chest-up medium (head ~19% of frame height), slow creep to ~25% at 3.33 s. Fixed in `shots\hero.js`
   (`cameraKeys` now takes `{ lin: true }` for a steady move). Our 3.33 s close-up was ~1.5x too big; fixed.
3. "Gneef's eyes are ~15% smaller" was WRONG. On the 3.33 s close-up (`ref_stills\f0005`, see `r15\face_cmp.jpg`)
   his hero's eyes are ~0.17 of head width and a bit wider apart. r15: eyes raised 0.12 studs (FDY -99 px in
   face.js) AND ~10% bigger than r14 (ERX 46, ERY 81, EX 140), "o" mouth 1.35x. (Yami asked for "15% smaller" from
   the old note; the frame says the opposite. Ask Yami if he disagrees.)
4. Raising the face broke `bigFace` (pc_kit.js) for the noob: the zoom window cut the X eyes into "^ ^". The zoom
   centre is now v 0.484. **When porting face.js to the Light kit, change `rig.js` FACE_ZOOM offset the same way.**
5. Hero face timing: the small "o" is already on at 1.40 s and the one-brow look starts ~2.13 s (was 2.55).

**r15 changes (all in gneef3d\web)**: hair = smooth normals per lock (flat shading read as noisy facets), yellower
upward facets (vertex colours toward #ffb040), crown 0.06 lower, fewer core facets (14x4), top-left spike broader and
straight, sideburn locks at +-50 deg, fringe tips raised with the eyes. Faces: see 3. Dead face = X + small frown;
X and spiral eyes bigger and bolder.

**Next (in order)**
1. Show Yami `renders\r15\s2_cmp.jpg`, `face_cmp.jpg` and the r15 side-by-side. If he rejects the plate hair: hero
   `hair: 'sweptPart', hairScale: [0.93, 0.9, 0.93]` in cast.js.
2. Hair, small steps: the screen-left fringe points should stick out much further sideways (Gneef 3.33 s); fringe a
   swept ledge from upper-right to lower-left; screen-right side lock thicker down to the chin.
3. Keep the critic loop (`gneef3d\critic_prompt.md`) going until > 8, characters first.
4. After Yami approves the hero: port hairplates.js + face.js changes into `light-story-kit\src\` (hair.js hook,
   face.js, rig.js zoom offset), Milo `hair: 'plates:hero'`, `node tools\build.mjs`, re-make the Light video.

## r14 notes (Cowork chat), kept for history
**Where things are now**
- Side-by-side of the first 10.5 s, Gneef left / ours (r13) right, with Gneef's audio:
  `renders\side_by_side\gneef_vs_ours_10s_r13.mp4`. Contact sheet: `renders\r14\sbs_sheet.jpg`.
- **Hair rebuilt (r14) because Yami said the hair "looks completely different from Gneef".** Measured on Gneef's
  540x960 stills (`refs\gneef_video\ref_stills\f0004/f0005`): his hero hair is ~1.5x the head's width with the tips,
  the mass top is ~0.4 studs above the head (spikes ~0.6), and it's a LOW-POLY catalogue mesh: a solid faceted mass +
  thick, broad, flat-shaded pointed plates (like folded paper). The fringe is a ledge with a saw-tooth edge of 3 broad
  points at the eye tops, swept to screen-left, and its screen-left end sticks straight out sideways. The screen-right
  side hangs to the jaw, flicking out. Two short broad spikes stick up (top-left, back-right "ear" tuft).
  Ours (r13 `sweptPart`) was 1.2x wide, 0.17 above, made of wavy ribbons: it read like a mop.
- New file `gneef3d\web\hairplates.js` (style name `plates:hero`); `character.js` got a 1-line hook; the hero in
  `cast.js` now wears `hair: 'plates:hero'` (no hairScale). Look-dev scene `shots\hairlab.js` (6 views, one per second:
  t=0 Gneef's 3.33 s angle, 1 front, 2 three-quarter, 3 side, 4 back, 5 from above).
  Progress sheets: `renders\r14\lab14a..d.jpg` (v1 -> v4) and `renders\r14\s2_cmp14d.jpg`
  (columns: Gneef | r13 | r14 at 1.45 / 2.40 / 3.33 s). v4 is clearly closer to Gneef in the close-up.
  **To go back** to the old hair: in `cast.js` hero set `hair: 'sweptPart', hairScale: [0.93, 0.9, 0.93]`.
- Yami has NOT reviewed the r14 hair yet. Show him `renders\r14\s2_cmp14d.jpg` first.

**Answers given to Yami (what we understand of Gneef)**
- Body movement: understood and built (heads still unless talking, held poses under voice-over, stiff R6 walk, real
  jump arcs, death break-apart + respawn). Weak: dizzy wobble, respawn landing, hand-held camera feel.
- Faces: understood (flat decals, solid black eyes, emotion in eye shape, ~2 swaps/s, blinks). Gneef's eyes are a bit
  smaller and sit HIGHER on the head than ours (his eyes ~0.72 studs above the chin, ours ~0.57).

**Next steps, in order**
1. Show Yami `renders\r14\s2_cmp14d.jpg`; if he likes it, render the r14 clip (`node pc_render\clip10.mjs video r14`)
   and a new side-by-side; then small hair steps only: the top-left spike broader/straighter (it reads as a curled
   petal), fewer small facets on top, colour a touch more yellow on top facets (Gneef ~#f89a30 lit, ~#e0601a shade).
2. Faces: raise the eyes/mouth ~0.12 studs and make the eyes ~15% smaller (compare with `ghair_zoom.jpg`).
3. Shot 2 framing: at 1.45 s and 2.40 s Gneef's camera is closer and lower (hero bigger in frame) - see s2_cmp14d.
4. Port `hairplates.js` into `light-story-kit\src\hair.js` (same hook) and give Milo `hair: 'plates:hero'`, rebuild
   `dist\` (`node tools\build.mjs`), make the Light video again.
5. Continue the critic loop (`gneef3d\critic_prompt.md`) until > 8.

## Yami's latest direction (25 Oct, most recent first)
1. **Focus on the CHARACTERS, less on the cars** (and sets). Character look + animation is what matters most.
2. Run builder + **separate critic agent** every round; keep going until the critic scores **over 8**, then stop.
   Don't end the turn while the critic is running: keep building.
3. **Every 5 rounds render the clip and review it as video** for motion problems (characters "flying all over",
   floating with nowhere to land). The score comes first.
4. Hair: change it in SMALL steps only, with a still beside Gneef's first. (Current since r14: `plates:hero`;
   the old "frozen at sweptPart" note is out of date.)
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
- Renderer: `pc_render/clip10.mjs` (â†’ `pc_render/gneef_driver.mjs`, headless Chrome on the GPU; scenes in `gneef3d/web/`)
  - `node pc_render/clip10.mjs stills rN [shots]` â†’ `renders/rN/s<shot>_<0..2>.jpg` + `cmp_a/b/c.jpg`
  - `node pc_render/clip10.mjs video rN` â†’ `renders/rN/clip10.mp4` (with Gneef's audio, for timing)
- Shared kit: `gneef3d/web/main.js` (renderer, grade, captions, tags, ground shadows), `character.js` (R6 rig, hair,
  hats), `face.js`, `acting.js`, `world.js`, `tex.js`, `cast.js`, `shots/pc_kit.js`; one file per shot in `shots/`.
- Refs: `refs/gneef_video/ref_stills/` (exact-instant stills; shot k still i = f{(k-1)*3+i}), 30 fps grab folders
  `-USNKk7fTzA_1.4-3.5@30` and `-USNKk7fTzA_8.8-10.7@30`, 6 fps `-USNKk7fTzA_0-12@6`, `refs/ref_hero_sheet.jpg`.

## PC notes
- If "Access is denied" comes back on every command, it's 360 Total Security again (often after a Claude update):
  re-trust `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc\claude-code`, or run commands via the Terminal panel.
- node 24, ffmpeg 9, Python 3.12 (Pillow) on PATH. GPU: Radeon RX 580.

## Update 25 Oct (Cowork chat): combined with the Light story kit
- The Cowork chat's finished story video project is now in **`light-story-kit\`** next to this file. It's "Everyone Has A Light Above Their Head",
  65 s, with the Mike voiceover, soft SFX and Temporex music.
- Taken FROM this thread into that kit: the ribbon-lock hair (`character.js` styles, hero `sweptPart` at [0.93, 0.9, 0.93]) as
  `light-story-kit\src\hair.js`, the Gneef face decals (`face.js`) as `src\gneef_face.js` at 1.45x (bigFace), the D3D11 Chrome
  GPU rendering approach (`tools\render_chrome.mjs`, no npm needed), and this thread's docs (`light-story-kit\docs\pc_thread\`).
- Taken FROM the Light kit and useful here: a word-timed audio pipeline (ElevenLabs Mike voice + Scribe word timings that drive
  captions/cuts, `tools\mix_final.py` with Yami's standard levels: SFX âˆ’12.5 LU, Temporex music âˆ’13.5 LU under the voice, âˆ’14 LUFS
  master), the 8-beat script formula and skills (`light-story-kit\.claude\skills\`), and `PROJECT_CONTEXT.md` (the full history).
- Plan: one shared engine. This thread's `gneef3d\web\` is the most measured look, so the next step is to port its world/lighting and
  acting into the Light story one piece at a time (see light-story-kit\PROMPTS.md, prompt 3), or move the story's shots onto this kit.

## Update 25 Oct, later (Cowork chat): the Light kit now runs on this thread's character + look layer
`light-story-kit\src` now uses this thread's head, face set (auto-blink, 1.5x), clothing templates, ribbon hair, contact shadows, acting
rules, warm sun + split-tone grade and sky IBL. The Cowork rig joints, story, audio and word-timed captions are kept.
The full comparison of both threads and a file-by-file overview is in `light-story-kit\COMBINED_OVERVIEW.md`.
