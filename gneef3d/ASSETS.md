# Imported assets (GLB accessories) - how the engine takes them (r25)

## 1. Engine facts (inspected 26 Oct)
- **three.js 0.169.0**, served locally from `gneef3d/node_modules/three` through the import map in `web/index.html`
  (`three` -> `/node_modules/three/build/three.module.js`, `three/addons/` -> `/node_modules/three/examples/jsm/`).
  GLTFLoader, SkeletonUtils and GLTFExporter come from that same install: no CDN at render time.
- `pc_render/gneef_driver.mjs` serves the whole `gneef3d/` folder over local HTTP to installed Chrome (D3D11), with
  `Cache-Control: no-store`. So `gneef3d/assets/x.glb` is fetched as `/assets/x.glb`.
- **boot / frame:** `window.boot(name)` (web/main.js) is async: renderer setup -> `await preloadAssets()` (new) ->
  `await import(shots/<name>.js)` -> `await build()`. `window.frame(t)` is synchronous: `shot.update(t)`, tags,
  contact shadows, render, captions. All loading therefore happens in boot; frames stay deterministic.
- **Rig (character.js `makeCharacter`)**: `root` -> `hips` (y 2, legs pivot here) -> `torsoPivot` -> `neck` (y 2) ->
  `head` (group, origin = head centre, head is 1.22 tall, radius 0.62) holding the head mesh, face decal patch and
  hair. Arms are pivots on `torsoPivot` at (+-1.5, 1.5); legs are pivots on `hips` at (+-0.5, 0).
  Old procedural hair/hats are added straight to `head`.
- **acting.js** only writes rotations/positions on those pivots (`applyPose`: hips.position.y + rotation,
  torsoPivot, neck, armR/L, legR/L) and swaps the face texture. Anything parented under a pivot follows it.

## 2. What was added (r25)
- `web/assets.js`: `preloadAssets()` (reads `assets/manifest.json`, loads every GLB once with GLTFLoader, caches the
  scene), `instanceAsset(id, color)` (SkeletonUtils.clone, so skinned meshes work too; applies offset/rotation/scale;
  recolours materials; "painted" material settings; hair never casts shadow on the face).
- **Roblox-named sockets** (empty Object3Ds in `ch.att`): head: `HairAttachment`, `HatAttachment` (head top, y 0.61),
  `FaceFrontAttachment` (z 0.62), `FaceCenterAttachment`; torso: `NeckAttachment`, `BodyFrontAttachment`,
  `BodyBackAttachment`; hips: `WaistCenterAttachment`; arms: `Right/LeftShoulderAttachment` (pivot) and
  `Right/LeftGripAttachment` (y -1.5, the hand end).
- `makeHair('asset:<id>')` returns the GLB instance; `makeCharacter` puts it on its manifest socket. New optional cast
  field `accessories: [{ asset: '<id>', color }]`. `mop:`, `plates:`, `lp:`, `sh:` and old styles are unchanged.
- No manifest = no assets (preload fails quietly). Regression: the 10 s clip with no assets is pixel-identical to r24
  (24 stills, mean diff 0.000).
- Test: `assets/test_shell_hero.glb` (our own `sh:hero` exported with `gneef3d/tools/export_glb.mjs`), shot
  `web/shots/assettest.js` (turn 0-2 s, nod/tilt 2-4 s, walk 4-9 s, turntable stills at t 10-13).
  Results: `renders/r25/asset_motion_test.mp4`, `renders/r25/asset_board.jpg`, stills `renders/r25/at_*.jpg`.
  The hair stays locked to the head in every move. Known issue: vertex colours exported by GLTFExporter come back
  pale (colour-space), irrelevant for real assets that use materials/textures.

## 3. Manifest schema (`gneef3d/assets/manifest.json`, an array)
```json
{ "id": "hero_spiky", "file": "hair/hero_spiky.glb", "kind": "hair|hat|face|prop",
  "attachment": "HairAttachment", "offset": [0, -0.61, 0], "rotation": [0, 0, 0], "scale": 1,
  "recolor": { "<material name>|*": "hair|main|#hex|keep" }, "tintMap": false, "painted": true, "castShadow": false,
  "source": "<URL>", "author": "<name>", "licence": "CC0|CC-BY-4.0|..." }
```
`hair` = takes the character's `hairColor`; `main` = the accessory `color`; `tintMap: true` keeps the texture and
multiplies it by the colour (otherwise the map is dropped for a clean flat recolour).

## 4. Importing ready-made animations (investigation only; acting.js untouched)
- **What maps well:** our R6 is 6 rigid parts with 5 joints (neck, shoulders x2, hips x2 + a torso pivot). A humanoid
  clip (Mixamo FBX, CC0 Quaternius/Kenney glTF anims) can be retargeted by reading per-frame WORLD rotations of
  Hips, Spine2 (-> torsoPivot), Neck/Head (-> neck), UpperArm (-> armR/L), UpperLeg (-> legR/L) and converting them
  to our pivots' local rotations (rest-pose difference + axis remap). Root motion (Hips translation) -> root position.
  Walks, runs, jumps, idles, waves, pointing, sitting, falling, dancing read fine on R6 because Roblox R6 itself only
  has those joints.
- **What doesn't:** elbows, knees, wrists, fingers, spine bending and twisting are lost. Forearm-driven gestures
  (clapping, holding a phone, crossed arms) break or need hand-made poses. Bent-knee poses (crouch, kneel) need
  the leg pivot moved down or a tilted torso faked. R6 legs/arms are 2 studs long, so foot-sliding needs a stride
  scale. Gneef's own movement is Roblox R6 default animations, which are stiffer than Mixamo mocap; the clip may
  need a "stiffen" filter (quantise to a few keys, drop secondary motion).
- **Plan if wanted:** a `retarget.js` that bakes an FBX/GLB clip into our existing pose objects
  (`{ headX, armR: [x, z], ... }` per frame), so acting.js can play them as a new `clip` track without changing its
  current behaviour.
- **Licensing:** Mixamo animations are free to use in commercial projects (games, videos) per Adobe's terms, but
  you must download them with your own Adobe account (Claude can't create accounts); the raw files can't be
  redistributed. Quaternius/Kenney animation packs are CC0/free-commercial. Roblox's own animation assets must
  not be ripped.

## 5. Recommendation: growing this into a reusable library
- **Folders:** `gneef3d/assets/<kind>/<id>.glb` (hair, hat, face, prop), plus `assets/src/<id>/` for the original
  download and its licence text (kept, never served), and `assets/manifest.json` as the single index.
- **Naming:** `<kind>_<style>_<variant>` lowercase (`hair_spiky_hero`, `hair_buns_a`, `beard_full`), material names
  inside the GLB `Hair`, `HairDark`, `Band`, so recolour rules are by name.
- **Fit/calibration tool:** a look-dev shot that loads one asset on a bald R6 head with the head's silhouette
  outlined and sliders (URL params) for offset/rotation/scale, writing the numbers back into the manifest entry;
  render 4 angles + the turn/nod/walk test automatically.
- **Recolour conventions:** hair materials take `hairColor`; secondary materials keep their colour unless the preset
  overrides them; always strip metalness, roughness ~0.6, a faint emissive lift (painted look under our light).
- **Preset library:** named looks in cast.js (`hero`, `npcBlack`, `gran`, ...) referencing asset ids + colours, so
  scenes never hard-code files.
- **Licence log:** `CREDITS.md` row for every file BEFORE it is used (URL, author, licence, credit line). CC0 or CC-BY
  (or another commercial-OK licence) only; nothing ripped from Roblox.
- **QA board per asset:** Gneef | current | candidate at 4 angles (`tools/round_cmp.py` rows like
  `renders/r25/asset_rows.json`) + the motion MP4 + a no-asset regression diff. Adopt only when clearly better.
