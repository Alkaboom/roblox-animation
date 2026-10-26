// Receives video frames grabbed in the browser pane (canvas JPEGs) and saves them for motion analysis.
//   node frame_server.mjs   -> listens on http://localhost:8799, writes refs/gneef_video/<vid>/f<i>.jpg
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'refs', 'gneef_video');
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Private-Network': 'true' };
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  const url = new URL(req.url, 'http://localhost');
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const vid = (url.searchParams.get('vid') || 'x').replace(/[^\w-]/g, '');
    const dir = path.join(OUT, vid); fs.mkdirSync(dir, { recursive: true });
    const body = Buffer.concat(chunks);
    if (url.pathname === '/frame') {
      const i = String(+url.searchParams.get('i')).padStart(4, '0');
      const b64 = body.toString().split(',')[1] || '';
      fs.writeFileSync(path.join(dir, `f${i}.jpg`), Buffer.from(b64, 'base64'));
    } else if (url.pathname === '/meta') fs.writeFileSync(path.join(dir, 'meta.json'), body);
    res.writeHead(200, cors); res.end('ok');
  });
}).listen(8799, () => console.log('frame server on 8799 ->', OUT));
