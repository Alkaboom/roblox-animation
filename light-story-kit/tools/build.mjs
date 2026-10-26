// Bundles src/ into self-contained HTML pages in dist/.
//   dist/render.html  – used by tools/render.mjs (frame-exact capture: ?render=1&story=1&scale=…)
//   dist/player.html  – interactive player with the final audio mix baked in (open in Chrome)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (...p) => path.join(root, ...p);
fs.mkdirSync(r('dist'), { recursive: true });
await esbuild.build({ entryPoints: [r('src/app.js')], bundle: true, format: 'iife', minify: true, outfile: r('dist/bundle.js'), logLevel: 'warning', preserveSymlinks: true, loader: { '.json': 'json' } });
const font = fs.readFileSync(r('assets/Poppins-Bold.ttf')).toString('base64');
const js = fs.readFileSync(r('dist/bundle.js'), 'utf8').replace(/<\/script/g, '<\\/script');
const wrap = body => '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body>' + body + '</body></html>';
const fill = t => t.replace('__FONT__', () => font).replace('__BUNDLE__', () => js);
fs.writeFileSync(r('dist/render.html'), wrap(fill(fs.readFileSync(r('templates/template.html'), 'utf8'))));
const mixMp3 = r('audio/Light_FINAL_mix.mp3');
const aud = fs.existsSync(mixMp3) ? fs.readFileSync(mixMp3).toString('base64') : '';
fs.writeFileSync(r('dist/player.html'), wrap(fill(fs.readFileSync(r('templates/template_story.html'), 'utf8')).replace('__AUDIO__', () => aud)));
console.log('built dist/render.html and dist/player.html', aud ? '(with audio)' : '(no audio/Light_FINAL_mix.mp3 found)');
