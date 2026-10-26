# Cloud copies of the renderer (Linux, from the Cowork chat, 25 Oct)
These ran the PC engine (`gneef3d\web\`) inside a Linux cloud sandbox when the PC couldn't be driven directly.
On this PC use `pc_render\clip10.mjs` / `gneef_driver.mjs` instead (GPU). They are kept as reference.
- `cdriver.mjs` – serves `web\` and renders frames with Playwright Chromium. `WEB=web14 node cdriver.mjs <shot> <outDir> <w> <h> <t0,t1,..|range:a:b:fps>`
- `run_clip.sh` – renders all 8 shots of the 10 s clip at 720x1280/30 fps (frame ranges per shot inside).
- `compose_sbs.py` – builds the Gneef | ours side-by-side MP4 with Gneef's audio (`refs\gneef_reference.wav`).
  Gneef frames: 30 fps grabs where they exist (1.4-3.47 s, 8.8-10.67 s), else the 6 fps grabs (held).
- `labsheet.py` – hair look-dev sheet: Gneef's hero zoomed (3.33 s, 2.40 s) next to the 6 `hairlab` views.
On Windows, the same scripts work with paths changed (python + ffmpeg are on PATH); a PC version of compose_sbs is the
quickest way to re-make `renders\side_by_side\gneef_vs_ours_10s_rN.mp4` after each round.
