// GPU render harness.
// Serves this folder, opens harness.html in headless Chrome (real GPU via ANGLE/D3D11),
// receives frames over HTTP and writes them to out/<job>/, then optionally encodes an mp4.
//
//   node render.mjs --scene scenes/test.js --job test --w 1080 --h 1920 --frames 60 --fps 30 [--still 0,1.5,3] [--mp4]
//
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const job = args.job || 'test';
const outDir = path.join(ROOT, 'out', job);
fs.mkdirSync(outDir, { recursive: true });
const PORT = Number(args.port || 8787);
const CHROME = args.chrome || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };

let chrome, finished;
const done = new Promise((r) => (finished = r));
const log = fs.createWriteStream(path.join(outDir, 'log.txt'));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'POST') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (url.pathname === '/frame') {
        fs.writeFileSync(path.join(outDir, url.searchParams.get('name')), body);
      } else if (url.pathname === '/log') {
        const line = body.toString();
        log.write(line + '\n');
        console.log('[page]', line);
      } else if (url.pathname === '/done') {
        finished(body.toString());
      }
      res.end('ok');
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/harness.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404; return res.end('nf');
  }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => {
  const q = new URLSearchParams({
    scene: args.scene || 'scenes/test.js', w: args.w || 1080, h: args.h || 1920,
    frames: args.frames || 1, fps: args.fps || 30, still: args.still || '', job,
  });
  const profile = path.join(ROOT, '.chrome-profile');
  chrome = spawn(CHROME, [
    '--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader=false', '--disable-gpu-sandbox', '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    `--user-data-dir=${profile}`, `--window-size=${args.w || 1080},${args.h || 1920}`,
    `http://localhost:${PORT}/harness.html?${q}`,
  ], { stdio: 'ignore' });
});

const timeout = setTimeout(() => finished('TIMEOUT'), Number(args.timeout || 600) * 1000);
const result = await done;
clearTimeout(timeout);
try { chrome.kill(); } catch {}
server.close();
log.write('result: ' + result + '\n');
console.log('result:', result);

if (args.mp4) {
  const fps = args.fps || 30;
  const mp4 = path.join(outDir, `${job}.mp4`);
  const ff = ['-y', '-framerate', String(fps), '-i', path.join(outDir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'slow'];
  if (args.audio) ff.push('-i', args.audio, '-c:a', 'aac', '-shortest');
  ff.push(mp4);
  const r = spawnSync('ffmpeg', ff, { stdio: 'inherit' });
  console.log('mp4', r.status === 0 ? mp4 : 'FAILED');
}
log.end();
process.exit(0);
