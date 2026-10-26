// Roblox-style clothing templates with baked shading (darker seams/sides, soft hems), ported 1:1 from the
// PC thread's shared kit (gneef3d/web/tex.js clothTexture, round 13). Light kit addition: arm.sleeveTo + arm.skin
// for short sleeves.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = aniso;
  return t;
}
const C = c => new THREE.Color(c);
export function shade(hex, k) { const c = C(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); }
export function mix(a, b, k) { return '#' + C(a).lerp(C(b), k).getHexString(); }

// Per-pixel noise overlay. The PC thread drew it with one fillRect per 2x2 cell (16k calls per texture); with a whole
// cast that took minutes, so the Light kit builds each overlay once with ImageData and stamps it (same look).
const NOISE = new Map();
function noise(ctx, w, h, amt, seed = 1, size = 2) {
  const n = Math.ceil(Math.max(w, h) / size), key = `${amt}|${seed % 16}|${n}`;
  let c = NOISE.get(key);
  if (!c) {
    c = canvas(n, n); const x = c.getContext('2d'), img = x.createImageData(n, n), r = rng(seed);
    for (let i = 0; i < n * n; i++) { const v = (r() - 0.5) * amt, o = i * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = v > 0 ? 255 : 0; img.data[o + 3] = Math.round(Math.abs(v) * 255); }
    x.putImageData(img, 0, 0); NOISE.set(key, c);
  }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, n * size, n * size); ctx.restore();
}
// Roblox clothing templates have baked shading: darker at seams/sides, soft folds.
function bakeShading(ctx, w, h, { sides = 0.22, top = 0.0, bottom = 0.18, folds = 0, seed = 3 } = {}) {
  let g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, `rgba(0,0,0,${sides})`); g.addColorStop(0.18, 'rgba(0,0,0,0)');
  g.addColorStop(0.82, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${sides})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(255,255,255,${top})`); g.addColorStop(0.3, 'rgba(0,0,0,0)');
  g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${bottom})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < folds; i++) {
    const x = r() * w, y = r() * h, len = h * (0.15 + r() * 0.3), ang = (r() - 0.5) * 0.9;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const gg = ctx.createLinearGradient(-8, 0, 8, 0);
    gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(0.5, 'rgba(0,0,0,0.16)'); gg.addColorStop(1, 'rgba(255,255,255,0.06)');
    ctx.fillStyle = gg; ctx.fillRect(-8, -len / 2, 16, len); ctx.restore();
  }
}

// Cable-knit sweater (the hero's cream jumper) over a soft tan check
function knit(ctx, w, h, base, seed) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const dk = shade(base, -0.1), lt = shade(base, 0.05);
  ctx.fillStyle = '#d6c6a855'; for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 14); for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 14, h);
  for (let x = 0; x < w; x += 6) { ctx.fillStyle = (x / 6) % 2 ? dk + '55' : lt + '55'; ctx.fillRect(x, 0, 3, h); }
  const cols = Math.max(2, Math.round(w / 64));
  for (let c = 0; c < cols; c++) {
    const cx = (c + 0.5) * w / cols, bw = w / cols * 0.32;
    ctx.fillStyle = dk + '66'; ctx.fillRect(cx - bw - 4, 0, 3, h); ctx.fillRect(cx + bw + 2, 0, 3, h);
    for (let y = -10; y < h + 20; y += 18) {
      for (const s of [-1, 1]) {
        ctx.strokeStyle = dk + 'aa'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - s * bw, y); ctx.bezierCurveTo(cx - s * bw, y + 9, cx + s * bw, y + 9, cx + s * bw, y + 18); ctx.stroke();
        ctx.strokeStyle = lt + 'cc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - s * bw + 2, y); ctx.bezierCurveTo(cx - s * bw + 2, y + 9, cx + s * bw + 2, y + 9, cx + s * bw + 2, y + 18); ctx.stroke();
      }
    }
  }
  noise(ctx, w, h, 0.06, seed, 2);
}
function stripes(ctx, w, h, a, b, n, seed) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? b : a; ctx.fillRect(0, i * h / n, w, h / n + 1); }
  noise(ctx, w, h, 0.05, seed, 2);
}

// face: 'front','back','left','right','top','bottom'; part: 'torso','arm','leg'
export function clothTexture(spec, part, face, side = 0) {
  const w = 256, h = 256, c = canvas(w, h), ctx = c.getContext('2d');
  const seed = (spec.seed || 7) + part.length * 13 + face.length * 7 + side * 3;
  const p = spec[part] || {};
  const base = p.color || '#888';
  if (p.pattern === 'knit') knit(ctx, w, h, base, seed);
  else if (p.pattern === 'stripes') stripes(ctx, w, h, p.color, p.color2, p.n || 8, seed);
  else { ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, p.noise ?? 0.05, seed, 2); }
  if (face === 'top' || face === 'bottom') { ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(0, 0, w, h); if (part === 'arm' && face === 'bottom' && p.hand) { ctx.fillStyle = p.hand; ctx.fillRect(0, 0, w, h); } return toTex(c); }

  if (part === 'torso') {
    if (spec.torso.hem) { ctx.fillStyle = spec.torso.hem; ctx.fillRect(0, h * 0.88, w, h * 0.12); for (let x = 0; x < w; x += 8) { ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, h * 0.88, 3, h * 0.12); } }
    if (spec.torso.collar && face === 'front') { ctx.fillStyle = spec.torso.collar; ctx.beginPath(); ctx.ellipse(w / 2, 0, w * 0.22, h * 0.1, 0, 0, Math.PI); ctx.fill(); }
    if (spec.torso.vneck && face === 'front') { ctx.fillStyle = spec.torso.vneck; ctx.beginPath(); ctx.moveTo(w * 0.32, 0); ctx.lineTo(w / 2, h * 0.28); ctx.lineTo(w * 0.68, 0); ctx.fill(); }
    if (spec.torso.zip && face === 'front') { ctx.fillStyle = spec.torso.zip; ctx.fillRect(w / 2 - 3, 0, 6, h); }
    if (spec.torso.buttons && face === 'front') { ctx.fillStyle = shade(base, -0.2); ctx.fillRect(w / 2 - 2, 0, 4, h); for (let y = 30; y < h; y += 45) { ctx.fillStyle = '#d8c070'; ctx.beginPath(); ctx.arc(w / 2 + 12, y, 6, 0, 7); ctx.fill(); } }
    if (spec.torso.belt) { ctx.fillStyle = spec.torso.belt; ctx.fillRect(0, h * 0.86, w, h * 0.1); if (face === 'front') { ctx.fillStyle = '#c8b060'; ctx.fillRect(w / 2 - 14, h * 0.86, 28, h * 0.1); } }
    if (spec.torso.strap && (face === 'front' || face === 'back')) { ctx.save(); ctx.strokeStyle = spec.torso.strap; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(face === 'front' ? w * 0.15 : w * 0.85, 0); ctx.lineTo(face === 'front' ? w * 0.9 : w * 0.1, h * 0.9); ctx.stroke(); ctx.restore(); }
    if (spec.torso.badge && face === 'front') { ctx.fillStyle = spec.torso.badge; ctx.beginPath(); ctx.moveTo(w * 0.7, h * 0.22); ctx.lineTo(w * 0.8, h * 0.18); ctx.lineTo(w * 0.8, h * 0.32); ctx.lineTo(w * 0.75, h * 0.38); ctx.lineTo(w * 0.7, h * 0.32); ctx.fill(); }
    if (spec.torso.pockets && face === 'front') { ctx.fillStyle = shade(base, -0.08); ctx.fillRect(w * 0.15, h * 0.22, w * 0.22, h * 0.16); ctx.fillRect(w * 0.63, h * 0.22, w * 0.22, h * 0.16); ctx.fillStyle = shade(base, -0.18); ctx.fillRect(w * 0.15, h * 0.22, w * 0.22, 5); ctx.fillRect(w * 0.63, h * 0.22, w * 0.22, 5); }
    bakeShading(ctx, w, h, { sides: 0.16, bottom: 0.12, folds: 0, seed });
  } else if (part === 'arm') {
    if (p.sleeveTo != null && p.skin) { ctx.fillStyle = p.skin; ctx.fillRect(0, h * p.sleeveTo, w, h); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, h * p.sleeveTo, w, 5); }
    if (p.cuff) { ctx.fillStyle = p.cuff; ctx.fillRect(0, h * 0.82, w, h * 0.18); for (let x = 0; x < w; x += 8) { ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, h * 0.82, 3, h * 0.18); } }
    if (p.hand) { ctx.fillStyle = p.hand; ctx.fillRect(0, h * (p.handFrom ?? 0.88), w, h); }
    bakeShading(ctx, w, h, { sides: 0.14, bottom: 0.0, folds: 0, seed });
  } else if (part === 'leg') {
    if (p.shoe) { ctx.fillStyle = p.shoe; ctx.fillRect(0, h * 0.84, w, h * 0.16); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, h * 0.84, w, 4); if (p.sole) { ctx.fillStyle = p.sole; ctx.fillRect(0, h * 0.95, w, h * 0.05); } }
    if (face === 'front' || face === 'back') { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(face === 'front' ? (side ? 0 : w - 10) : (side ? w - 10 : 0), 0, 10, h * 0.84); }
    bakeShading(ctx, w, h, { sides: 0.16, bottom: 0.0, folds: 0, seed });
  }
  return toTex(c);
}

