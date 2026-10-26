// Render the 10-second Gneef recreation on this PC's GPU.
//   node clip10.mjs stills <round>   -> renders/<round>/s<k>_<i>.jpg at the Gneef sheet timestamps + compare sheets
//   node clip10.mjs video  <round>   -> renders/<round>/clip10.mp4 (shots cut on the 30 fps grid, Gneef audio)
//   optional third arg: comma list of shot numbers to limit the run (e.g. 1,4)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const [mode = 'stills', round = 'r1', only = ''] = process.argv.slice(2);
const OUT = path.join(ROOT, 'renders', round);
fs.mkdirSync(OUT, { recursive: true });
const FPS = 30;

// shot -> [module, first frame, end frame (exclusive), sheet timestamps]
const SHOTS = [
  // cut frames measured on 30 fps grabs of the real short (refs/gneef_video)
  [1, 'shot1', 0, 39, [0.08, 0.68, 1.27]],
  [2, 'shot2', 39, 102, [1.45, 2.40, 3.33]],
  [3, 'shot3', 102, 164, [3.51, 4.47, 5.40]],
  [4, 'shot4', 164, 189, [5.58, 5.93, 6.27]],
  [5, 'shot5', 189, 224, [6.45, 6.92, 7.37]],
  [6, 'shot6', 224, 264, [7.55, 8.13, 8.70]],
  [7, 'shot7', 264, 292, [8.88, 9.26, 9.67]],
  [8, 'shot8', 292, 317, [9.85, 10.18, 10.50]],
];
const sel = only ? only.split(',').map(Number) : null;
const run = (args) => {
  const r = spawnSync('node', [path.join(HERE, 'gneef_driver.mjs'), ...args], { encoding: 'utf8' });
  const log = (r.stdout || '') + (r.stderr || '');
  if (/ERROR|REJECT|TIMEOUT/.test(log)) console.log(log.trim());
  return log;
};

if (mode === 'stills') {
  for (const [k, mod, , , ts] of SHOTS) {
    if (sel && !sel.includes(k)) continue;
    const log = run([mod, path.join(OUT, `s${k}_%d.jpg`), '--still', ts.join(','), '--w', '1080', '--h', '1920']);
    console.log(`shot ${k}: ${log.split('\n').filter((l) => l.startsWith('total')).join('')}`);
  }
  spawnSync('python', [path.join(ROOT, 'tools', 'compare_sheet.py'), OUT], { stdio: 'inherit' });
} else {
  // frame-exact: every shot renders its own frames (global index) as JPEGs, then one encode for the whole clip
  // (concatenating separately encoded segments drifted the cuts by a few frames)
  const FR = path.join(OUT, 'frames');
  fs.mkdirSync(FR, { recursive: true });
  for (const [k, mod, f0, f1] of SHOTS) {
    if (sel && !sel.includes(k)) continue;
    const ts = []; for (let f = f0; f < f1; f++) ts.push((f / FPS).toFixed(4));
    const tmp = path.join(FR, `s${k}_%d.jpg`);
    const log = run([mod, tmp, '--still', ts.join(','), '--w', '1080', '--h', '1920']);
    for (let i = 0; i < ts.length; i++) fs.renameSync(tmp.replace('%d', i), path.join(FR, `f${String(f0 + i).padStart(5, '0')}.jpg`));
    console.log(`shot ${k}: ${log.split('\n').filter((l) => l.startsWith('total')).join('')}`);
  }
  const out = path.join(OUT, 'clip10.mp4');
  const audio = path.join(ROOT, 'refs', 'gneef_reference.wav');
  spawnSync('ffmpeg', ['-y', '-framerate', String(FPS), '-i', path.join(FR, 'f%05d.jpg'), '-i', audio,
    '-filter_complex', '[1:a]apad[a]', '-map', '0:v', '-map', '[a]', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', out], { stdio: 'ignore' });
  console.log('wrote', out);
  // 6 fps contact strips of the finished clip, for the motion critic
  spawnSync('ffmpeg', ['-y', '-i', out, '-vf', 'fps=6,scale=180:320,tile=12x6', '-frames:v', '1', path.join(OUT, 'motion_6fps.jpg')], { stdio: 'ignore' });
}
