Set-Location 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\pc_render'
npm install --no-audit --no-fund *> npm_install.log
node render.mjs --scene scenes/test.js --job smoke --w 1080 --h 1920 --frames 60 --fps 30 --mp4 *> out_smoke.log
