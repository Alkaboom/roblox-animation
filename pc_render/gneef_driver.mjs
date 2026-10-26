// PC (real GPU) version of gneef3d/driver.js: same CLI, but runs the cloud renderer in the installed
// Chrome with hardware WebGL (ANGLE/D3D11) instead of Playwright + SwiftShader.
//
//   node gneef_driver.mjs <shot> <out> [--still t1,t2,..] [--w 1080 --h 1920] [--fps 30 --dur 10 --t0 0] [--audio file]
//   (<out> uses %d for stills, e.g. out/hero_%d.jpg; for video an .mp4 path)
//
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, '..', 'gneef3d');           // cloud renderer source, synced from project files
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FONTS = { 'Inter-ExtraBold.otf': 'C:\\Windows\\Fonts\\ariblk.ttf', 'Inter-Bold.otf': 'C:\\Windows\\Fonts\\arialbd.ttf' };
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.otf': 'font/otf', '.ttf': 'font/ttf' };

const a = process.argv.slice(2);
const opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
const shot = a[0], out = path.resolve(a[1]);
const W = +(opt('w') || 1080), H = +(opt('h') || 1920);
const stills = opt('still') ? opt('still').split(',').map(Number) : null;
const fps = +(opt('fps') || 30), dur = +(opt('dur') || 10), t0 = +(opt('t0') || 0);
const times = stills || Array.from({ length: Math.round(fps * dur) }, (_, i) => t0 + i / fps);
fs.mkdirSync(path.dirname(out), { recursive: true });

// controller page: same as web/index.html, plus a script that boots the shot and posts frames back
const PAGE = fs.readFileSync(path.join(SRC, 'web', 'index.html'), 'utf8').replace('</body>', `<script type="module">
const post = (p, b) => fetch(p, { method: 'POST', body: b });
window.onerror = (m, s, l) => post('/log', 'ERROR ' + m + ' @' + s + ':' + l);
window.onunhandledrejection = (e) => post('/log', 'REJECT ' + (e.reason && (e.reason.stack || e.reason)));
while (!window.boot) await new Promise((r) => setTimeout(r, 20));
await window.boot(${JSON.stringify(shot)}, ${W}, ${H});
const gl = document.querySelector('canvas').getContext('webgl2');
const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
await post('/log', 'GPU: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'));
const times = ${JSON.stringify(times)};
for (let i = 0; i < times.length; i++) {
  const url = window.frame(times[i]);
  const bin = Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0));
  await post('/frame?i=' + i, bin);
}
await post('/done', 'ok');
</script></body>`);

let ff = null;
if (!stills) {
  const args = ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
  if (opt('audio')) args.push('-ss', String(t0), '-t', String(dur), '-i', path.resolve(opt('audio')));
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium');
  if (opt('audio')) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push(out);
  ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'ignore'] });
}

let finish; const done = new Promise((r) => (finish = r));
const st = Date.now(); let last = st;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const body = Buffer.concat(chunks);
      if (url.pathname === '/frame') {
        const i = +url.searchParams.get('i');
        if (stills) {
          fs.writeFileSync(out.replace('%d', i), body);
          console.log('still', times[i], Date.now() - last, 'ms'); last = Date.now();
        } else {
          if (!ff.stdin.write(body)) await new Promise((r) => ff.stdin.once('drain', r));
          if (i % 30 === 0) console.log(`frame ${i}/${times.length} ${((Date.now() - st) / (i + 1)).toFixed(0)}ms/f`);
        }
      } else if (url.pathname === '/log') console.log('[page]', body.toString());
      else if (url.pathname === '/done') finish();
      res.end('ok');
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/__pc.html') { res.setHeader('Content-Type', 'text/html'); return res.end(PAGE); }
  let f = p.startsWith('/fonts/') ? (FONTS[path.basename(p)] || '') : path.join(SRC, p);
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('nf'); }
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(f).pipe(res);
});
server.listen(0, () => {
  const port = server.address().port;
  const chrome = spawn(CHROME, [
    '--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox',
    '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    `--user-data-dir=${path.join(HERE, '.chrome-profile')}`, `--window-size=${W},${H}`,
    `http://localhost:${port}/__pc.html`,
  ], { stdio: 'ignore' });
  const kill = setTimeout(() => { console.log('TIMEOUT'); finish(); }, +(opt('timeout') || 1800) * 1000);
  done.then(async () => {
    clearTimeout(kill);
    chrome.kill();
    server.close();
    if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('wrote', out); }
    console.log(`total ${((Date.now() - st) / 1000).toFixed(1)}s`);
    process.exit(0);
  });
});
