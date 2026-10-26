// node render.mjs <outDir> <fps> <t0> <t1>   (frames written as f_XXXXX.jpg by global frame index)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW);
import fs from 'fs';
const [out, fpsS, a, b] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const html = new URL('./light.html', import.meta.url).pathname;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
await page.goto('file://' + html + '?render=1&story=1&scale=' + (process.env.SCALE || '0.55'));
await page.waitForFunction('window.__ready === true', null, { timeout: 300000 });
const fps = +fpsS, f0 = Math.round(+a * fps), f1 = Math.ceil(+b * fps), step = +(process.env.STEP || 1), off = +(process.env.OFF || 0);
const start = Date.now(); let n = 0;
for (let f = f0 + off; f < f1; f += step) {
  const name = `${out}/f_${String(f).padStart(5, '0')}.jpg`;
  if (fs.existsSync(name)) continue;
  const url = await page.evaluate(t => window.__frame(t), f / fps);
  fs.writeFileSync(name + '.tmp', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(name + '.tmp', name);
  n++; if (n % 20 === 0) console.log(f, ((Date.now() - start) / n / 1000).toFixed(2) + 's/frame');
}
console.log('DONE', n);
await browser.close();
