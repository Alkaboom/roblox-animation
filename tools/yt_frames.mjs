// Grab exact-time frames from a YouTube Short with the installed Chrome (headless, driven over the DevTools protocol),
// for studying Gneef's motion, face swaps and camera. Frames go to refs/gneef_video/<id>/f<i>.jpg (+ times.json).
//   node yt_frames.mjs <shortId> <start> <end> <fps> [width=540]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// or: node yt_frames.mjs <shortId> list <t1,t2,...> <folderName> [width]   (exact instants)
const argv = process.argv.slice(2);
const listMode = argv[1] === 'list';
const [id, start = '0', end = '10', fps = '6', width = '540'] = listMode ? [argv[0], '0', '0', '1', argv[4] || '540'] : argv;
const OUT = path.join(HERE, '..', 'refs', 'gneef_video', listMode ? argv[3] : `${id}_${start}-${end}@${fps}`);
fs.mkdirSync(OUT, { recursive: true });
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(HERE, '.chrome-yt')}`,
  '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--window-size=600,1000', '--no-first-run', '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });

let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (targets.length) break; } catch {} await sleep(250); }
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++seq; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: `https://www.youtube.com/shorts/${id}` });
await sleep(4000);
// cookie consent: take the privacy-preserving option
const href = await evaluate('location.href');
if (href.includes('consent.')) {
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => /reject all/i.test(b.innerText)); b && b.click(); return !!b; })()`);
  await sleep(4000);
}
const info = await evaluate(`(async () => {
  for (let i = 0; i < 30; i++) {
    const p = document.querySelector('#shorts-player') || document.querySelector('.html5-video-player');
    if (p && p.playVideo) { p.mute(); p.setPlaybackQualityRange('hd1080', 'hd1080'); p.playVideo(); }
    const v = [...document.querySelectorAll('video')].find(v => v.readyState >= 2 && v.videoWidth);
    if (v) { await new Promise(r => setTimeout(r, 1500)); v.pause(); window.__v = v; return { w: v.videoWidth, h: v.videoHeight, dur: v.duration, title: document.title }; }
    await new Promise(r => setTimeout(r, 1000));
  }
  return null;
})()`);
console.log('video', JSON.stringify(info));
if (!info) { chrome.kill(); process.exit(1); }

const W = +width, H = Math.round(W * info.h / info.w);
const times = [];
if (listMode) times.push(...argv[2].split(',').map(Number));
else for (let t = +start; t < +end - 1e-6; t += 1 / +fps) times.push(+t.toFixed(3));
for (let i = 0; i < times.length; i++) {
  const d = await evaluate(`(async () => {
    const v = window.__v;
    await new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = ${times[i]}; });
    await new Promise(r => setTimeout(r, 60));
    const c = window.__c || (window.__c = document.createElement('canvas')); c.width = ${W}; c.height = ${H};
    c.getContext('2d').drawImage(v, 0, 0, ${W}, ${H});
    return c.toDataURL('image/jpeg', 0.88);
  })()`);
  fs.writeFileSync(path.join(OUT, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
}
fs.writeFileSync(path.join(OUT, 'times.json'), JSON.stringify({ id, info, times }));
console.log('wrote', times.length, 'frames to', OUT);
ws.close(); chrome.kill(); process.exit(0);
