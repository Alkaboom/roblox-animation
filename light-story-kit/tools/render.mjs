// Frame-exact renderer. Usage:
//   node tools/render.mjs [t0] [t1] [fps]        defaults: 0  <story end>  30
// env: SCALE (internal render scale, 1 = full 1080x1920 quality; 0.55 was used on CPU), WORKERS (parallel browsers, default 2), OUT (default frames/)
// Skips frames that already exist, so you can stop and resume any time.
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import os from 'os';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.env.OUT || path.join(root, 'frames'));
fs.mkdirSync(out, { recursive: true });
const fps = +(process.argv[4] || 30);
const scale = process.env.SCALE || '1';
const workers = +(process.env.WORKERS || 2);
const gpuArgs = os.platform() === 'darwin'
  ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const url = 'file://' + path.join(root, 'dist/render.html') + `?render=1&story=1&scale=${scale}`;

async function openPage() {
  const browser = await chromium.launch({ headless: process.env.HEADED ? false : true, args: gpuArgs });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
  page.on('pageerror', e => console.error('PAGEERROR', e.message));
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction('window.__ready === true', null, { timeout: 300000 });
  return { browser, page };
}
const probe = await openPage();
const duration = await probe.page.evaluate(() => window.__duration || null);
await probe.browser.close();
const t0 = +(process.argv[2] || 0), t1 = +(process.argv[3] || duration || 66);
const all = []; for (let f = Math.round(t0 * fps); f < Math.round(t1 * fps); f++) all.push(f);
const todo = all.filter(f => !fs.existsSync(path.join(out, `f_${String(f).padStart(5, '0')}.jpg`)));
console.log(`rendering ${todo.length}/${all.length} frames, ${t0}s–${t1}s @${fps}fps, scale ${scale}, ${workers} workers → ${out}`);
let next = 0, done = 0; const start = Date.now();
async function worker() {
  let { browser, page } = await openPage();
  while (next < todo.length) {
    const f = todo[next++];
    try {
      const data = await page.evaluate(t => window.__frame(t), f / fps);
      const file = path.join(out, `f_${String(f).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file + '.tmp', Buffer.from(data.split(',')[1], 'base64')); fs.renameSync(file + '.tmp', file);
      if (++done % 30 === 0) console.log(`${done}/${todo.length}  ${((Date.now() - start) / done / 1000).toFixed(2)} s/frame`);
    } catch (e) {            // browser crashed → restart it and retry this frame
      console.error('worker error, restarting:', e.message); todo.push(f);
      try { await browser.close(); } catch {}
      ({ browser, page } = await openPage());
    }
  }
  await browser.close();
}
await Promise.all(Array.from({ length: workers }, worker));
console.log('DONE', done, 'frames in', ((Date.now() - start) / 1000).toFixed(0), 's');
