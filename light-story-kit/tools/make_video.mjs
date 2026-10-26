// One command for the whole video (Windows, Mac or Linux): render every frame on the GPU, then encode with the final mix.
// Needs only Node 18+, Google Chrome and ffmpeg on PATH. Uses the prebuilt dist/render.html (run tools/build.mjs after code changes).
//   node tools/make_video.mjs            -> output/Light_FINAL_HQ.mp4  (full quality, SCALE=1)
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const END = +(process.env.END || 65.4), FPS = 30, name = process.env.NAME || 'Light_FINAL_HQ.mp4';
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: root, env: { ...process.env, ...env } }); if (r.status !== 0) { console.error(`\n${cmd} failed.`); process.exit(1); } };
console.log('1/3 rendering frames (first run takes a few minutes)...');
run(process.execPath, ['tools/render_chrome.mjs', '0', String(END), String(FPS)], { SCALE: process.env.SCALE || '1' });
const frames = fs.readdirSync(path.join(root, 'frames')).filter(f => /^f_\d{5}\.jpg$/.test(f)).length;
if (frames < Math.round(END * FPS)) { console.error(`only ${frames} frames rendered; run again to resume`); process.exit(1); }
console.log('2/3 encoding video + audio...');
fs.mkdirSync(path.join(root, 'output'), { recursive: true });
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', 'frames/f_%05d.jpg', '-i', 'audio/Light_FINAL_mix.wav',
  '-t', String(END), '-vf', `fade=t=out:st=${END - 0.4}:d=0.4`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-map', '0:v', '-map', '1:a', '-movflags', '+faststart', `output/${name}`]);
console.log('3/3 checking for frozen frames...');
const chk = spawnSync('ffmpeg', ['-hide_banner', '-i', `output/${name}`, '-vf', 'freezedetect=n=0.001:d=0.5', '-map', '0:v', '-f', 'null', '-'], { cwd: root, encoding: 'utf8' });
console.log(/freeze_start/.test(chk.stderr) ? 'WARNING: frozen section found' : 'no frozen frames');
console.log(`\nDone -> ${path.join(root, 'output', name)}`);
