import { homedir as _localHomeDir } from 'node:os';
import { join as _localHomeJoin } from 'node:path';
// Cloud version of pc_render/gneef_driver.mjs: serves the PC thread's engine (web/) and renders frames with
// Playwright Chromium (SwiftShader). Usage:
//   node cdriver.mjs <shot> <outDir> <w> <h> <t0,t1,...|range:a:b:fps>   -> outDir/f_<global frame>.jpg or still_<i>.jpg
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const [shot, outDir, W, H, spec, prefix = ''] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
let jobs; // [ [t, filename] ]
if (spec.startsWith('range:')) {
  const [, a, b, fps] = spec.split(':').map(Number);
  jobs = []; for (let f = a; f < b; f++) jobs.push([f / fps, `f${String(f).padStart(5, '0')}.jpg`]);
} else jobs = spec.split(',').map((t, i) => [+t, `${prefix}still_${i}.jpg`]);
jobs = jobs.filter(([, n]) => !fs.existsSync(path.join(outDir, n)));

const WEB = process.env.WEB || 'web';
const PAGE = fs.readFileSync(path.join(HERE, WEB, 'index.html'), 'utf8');
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = null;
  if (p === '/page.html') { res.setHeader('Content-Type', 'text/html'); return res.end(PAGE); }
  if (p.startsWith('/web/')) f = path.join(HERE, WEB, p.slice(5));
  else if (p.startsWith('/node_modules/three/')) f = path.join(_localHomeJoin(_localHomeDir(), "threejs"), p.slice('/node_modules/three/'.length));
  else if (p.startsWith('/fonts/')) f = path.join('/usr/share/fonts', p.slice('/fonts/'.length));
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('nf'); }
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/page.html`);
await page.waitForFunction('typeof window.boot === "function"', null, { timeout: 120000 });
await page.evaluate(([s, w, h]) => window.boot(s, w, h), [shot, +W, +H]);
const st = Date.now();
for (let i = 0; i < jobs.length; i++) {
  const [t, name] = jobs[i];
  const url = await page.evaluate((t) => window.frame(t), t);
  fs.writeFileSync(path.join(outDir, name), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 20 === 0) console.log(`${shot} ${i}/${jobs.length} ${((Date.now() - st) / (i + 1) / 1000).toFixed(2)}s/f`);
}
if (errs.length) console.log([...new Set(errs)].slice(0, 10).join('\n'));
console.log('DONE', shot, jobs.length);
await browser.close(); server.close();
