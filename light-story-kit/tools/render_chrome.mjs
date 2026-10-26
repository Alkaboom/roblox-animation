// Zero-dependency frame renderer: drives your installed Google Chrome over the DevTools protocol (no npm install needed).
// Usage:  node tools/render_chrome.mjs [t0] [t1] [fps]        defaults: 0  <story end>  30
// env:    SCALE (1 = full quality, default 1)   WORKERS (parallel Chromes, default 2)   OUT (default frames/)
//         CHROME (path to chrome.exe; default C:\Program Files\Google\Chrome\Application\chrome.exe on Windows)
//         CHROME_ARGS (extra flags, space separated)
// Frames already on disk are skipped, so you can stop it (Ctrl+C) and run it again to resume.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.env.OUT || path.join(root, 'frames'));
fs.mkdirSync(out, { recursive: true });
const fps = +(process.argv[4] || 30), scale = process.env.SCALE || '1', workers = +(process.env.WORKERS || 2);
const CHROME = process.env.CHROME || ({
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[os.platform()] || 'google-chrome');
const GPU = { win32: ['--use-angle=d3d11'], darwin: ['--use-angle=metal'] }[os.platform()] || [];
const extra = (process.env.CHROME_ARGS || '').split(' ').filter(Boolean);
const pageUrl = pathToFileURL(path.join(root, 'dist', 'render.html')).href + `?render=1&story=1&scale=${scale}`;
if (!fs.existsSync(path.join(root, 'dist', 'render.html'))) { console.error('dist/render.html is missing. Run: node tools/build.mjs'); process.exit(1); }
if (!fs.existsSync(CHROME) && path.isAbsolute(CHROME)) { console.error('Chrome not found at ' + CHROME + ' (set CHROME=...)'); process.exit(1); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openChrome(id) {
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'lightkit-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${udd}`, '--window-size=1200,1000',
    '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--allow-file-access-from-files',
    ...GPU, ...extra, pageUrl], { stdio: 'ignore' });
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    try { port = fs.readFileSync(path.join(udd, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); }
  }
  if (!port) throw new Error('Chrome did not start');
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
    if (!target) await sleep(100);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1; const pending = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const evaluate = expression => new Promise((res, rej) => {
    const mid = nextId++; pending.set(mid, m => m.error || m.result?.exceptionDetails ? rej(new Error(JSON.stringify(m.error || m.result.exceptionDetails).slice(0, 300))) : res(m.result.result.value));
    ws.send(JSON.stringify({ id: mid, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
  });
  for (let i = 0; i < 3000; i++) { if (await evaluate('window.__ready === true').catch(() => false)) break; await sleep(100); }
  const close = () => { try { ws.close(); } catch {} proc.kill(); setTimeout(() => fs.rmSync(udd, { recursive: true, force: true }), 2000); };
  return { evaluate, close };
}

const first = await openChrome(0);
const duration = await first.evaluate('window.__duration || null');
const t0 = +(process.argv[2] || 0), t1 = +(process.argv[3] || duration || 66);
const all = []; for (let f = Math.round(t0 * fps); f < Math.round(t1 * fps); f++) all.push(f);
const name = f => path.join(out, `f_${String(f).padStart(5, '0')}.jpg`);
const todo = all.filter(f => !fs.existsSync(name(f)));
console.log(`rendering ${todo.length}/${all.length} frames (${t0}-${t1}s @${fps}fps, scale ${scale}, ${workers} Chrome) -> ${out}`);
let next = 0, done = 0; const start = Date.now();
async function worker(chrome) {
  while (next < todo.length) {
    const f = todo[next++];
    try {
      const url = await chrome.evaluate(`window.__frame(${f / fps})`);
      fs.writeFileSync(name(f) + '.tmp', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(name(f) + '.tmp', name(f));
      if (++done % 30 === 0) console.log(`${done}/${todo.length}  ${((Date.now() - start) / done / 1000).toFixed(2)} s/frame`);
    } catch (e) {
      console.error('Chrome error, restarting:', e.message); todo.push(f); chrome.close(); chrome = await openChrome(1);
    }
  }
  chrome.close();
}
const pool = [first]; for (let i = 1; i < workers; i++) pool.push(await openChrome(i));
await Promise.all(pool.map(worker));
console.log(`DONE ${done} frames in ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exit(0);
