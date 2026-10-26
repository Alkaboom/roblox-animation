# Gneef-style renderer (three.js, headless)
Setup: `npm i three@0.169.0 playwright` (Playwright needs Chromium: `npx playwright install chromium`).
Stills: `node driver.js hero out/hero_%d.jpg --still 1.6,2.6,3.5 --w 540 --h 960`
Video:  `node driver.js hero out/hero.mp4 --fps 30 --dur 4 --audio ../0_GNEEF.wav`
On a real GPU drop the `--use-angle=swiftshader` flag in driver.js.
- web/main.js: renderer, ACES + bloom + grade, captions, name-tag sizing
- web/character.js: R6 rig, rounded head, face decal patch, spike hair, hats, props
- web/face.js: Gneef face set (16 emotions x 3 mouth states, blink, women's lashes)
- web/acting.js: voice-driven mouth/head, emotion schedule, blinks, gestures, walk
- web/world.js + tex.js: city plaza set, facades, trees, cars, sky, lights
- web/cast.js: recurring avatars; web/shots/*.js: one file per shot
