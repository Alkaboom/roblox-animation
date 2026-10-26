import { chromium } from 'playwright';
import fs from 'fs';
const [html, out, list] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 1000 } });
await p.goto('file://' + html + '?render=1' + (process.env.NOSTORY ? '' : '&story=1') + '&scale=' + (process.env.SCALE||'0.4') + '', { timeout: 120000 });
await p.waitForFunction('window.__ready === true', null, { timeout: 300000 });
for (const t of list.split(',').map(Number)) {
  const d = await p.evaluate(t => window.__frame(t), t);
  fs.writeFileSync(`${out}/t_${t.toFixed(2)}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
}
await b.close(); console.log('done');
