// Headless three.js render driver: serves ./ over a fake origin, renders frames, pipes to ffmpeg or saves stills.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = __dirname;
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.otf': 'font/otf', '.ttf': 'font/ttf' };

async function open(width, height) {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.route('http://local/**', route => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    const f = p.startsWith('/fonts/') ? path.join('/usr/share/fonts', p.slice(7)) : path.join(ROOT, p);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
  });
  await page.goto('http://local/web/index.html');
  return { browser, page };
}

// usage: node driver.js <shotModule> <out> [--still t1,t2,..] [--w 1080 --h 1920] [--fps 30 --dur 10 --t0 0] [--audio file]
(async () => {
  const a = process.argv.slice(2);
  const opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
  const shot = a[0], out = a[1];
  const W = +(opt('w') || 1080), H = +(opt('h') || 1920);
  const { browser, page } = await open(W, H);
  await page.evaluate(async ([s, W, H]) => await window.boot(s, W, H), [shot, W, H]);
  const grab = async t => Buffer.from((await page.evaluate(t => window.frame(t), t)).split(',')[1], 'base64');
  if (opt('still')) {
    const ts = opt('still').split(',').map(Number);
    for (let i = 0; i < ts.length; i++) {
      const t0 = Date.now();
      fs.writeFileSync(out.replace('%d', i), await grab(ts[i]));
      console.log('still', ts[i], Date.now() - t0, 'ms');
    }
  } else {
    const fps = +(opt('fps') || 30), dur = +(opt('dur') || 10), t0 = +(opt('t0') || 0);
    const args = ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
    if (opt('audio')) args.push('-ss', String(t0), '-t', String(dur), '-i', opt('audio'));
    args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium');
    if (opt('audio')) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
    args.push(out);
    const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'inherit'] });
    const n = Math.round(fps * dur), st = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await grab(t0 + i / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 30 === 0) console.log(`frame ${i}/${n} ${((Date.now() - st) / (i + 1)).toFixed(0)}ms/f`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
