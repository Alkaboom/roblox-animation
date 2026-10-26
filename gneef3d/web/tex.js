// Canvas texture painters: clothing templates, building facades, ground. All procedural, seeded.
import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = aniso;
  return t;
}
const C = c => new THREE.Color(c);
export function shade(hex, k) { const c = C(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); }
export function mix(a, b, k) { return '#' + C(a).lerp(C(b), k).getHexString(); }

function noise(ctx, w, h, amt, seed = 1, size = 2) {
  const r = rng(seed);
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const v = (r() - 0.5) * amt;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    ctx.fillRect(x, y, size, size);
  }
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
  else if (p.pattern === 'floral') { ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 9; ctx.fillStyle = (p.colors || ['#d8553a', '#f0b0a0', '#e8d6b0'])[i % 3]; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.26) * s * 0.6, y + Math.sin(k * 1.26) * s * 0.6, s * 0.45, 0, 7); ctx.fill(); } } } // r23 grandma dress
  else { ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, p.noise ?? 0.05, seed, 2); }
  if (face === 'top' || face === 'bottom') { ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(0, 0, w, h); if (part === 'arm' && face === 'bottom' && p.hand) { ctx.fillStyle = p.hand; ctx.fillRect(0, 0, w, h); } return toTex(c); }

  if (part === 'torso') {
    if (spec.torso.hem) { ctx.fillStyle = spec.torso.hem; ctx.fillRect(0, h * 0.88, w, h * 0.12); for (let x = 0; x < w; x += 8) { ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, h * 0.88, 3, h * 0.12); } }
    if (spec.torso.collar && face === 'front') { ctx.fillStyle = spec.torso.collar; ctx.beginPath(); ctx.ellipse(w / 2, 0, w * 0.22, h * 0.1, 0, 0, Math.PI); ctx.fill(); }
    if (spec.torso.vneck && face === 'front') { ctx.fillStyle = spec.torso.vneck; ctx.beginPath(); ctx.moveTo(w * 0.32, 0); ctx.lineTo(w / 2, h * 0.28); ctx.lineTo(w * 0.68, 0); ctx.fill(); }
    if (spec.torso.tie && face === 'front') { ctx.fillStyle = spec.torso.tie; ctx.beginPath(); ctx.moveTo(w / 2 - 10, h * 0.2); ctx.lineTo(w / 2 + 10, h * 0.2); ctx.lineTo(w / 2 + 14, h * 0.58); ctx.lineTo(w / 2, h * 0.66); ctx.lineTo(w / 2 - 14, h * 0.58); ctx.fill(); } // r23 teacher
    if (spec.torso.zip && face === 'front') { ctx.fillStyle = spec.torso.zip; ctx.fillRect(w / 2 - 3, 0, 6, h); }
    if (spec.torso.buttons && face === 'front') { ctx.fillStyle = shade(base, -0.2); ctx.fillRect(w / 2 - 2, 0, 4, h); for (let y = 30; y < h; y += 45) { ctx.fillStyle = '#d8c070'; ctx.beginPath(); ctx.arc(w / 2 + 12, y, 6, 0, 7); ctx.fill(); } }
    if (spec.torso.belt) { ctx.fillStyle = spec.torso.belt; ctx.fillRect(0, h * 0.86, w, h * 0.1); if (face === 'front') { ctx.fillStyle = '#c8b060'; ctx.fillRect(w / 2 - 14, h * 0.86, 28, h * 0.1); } }
    if (spec.torso.strap && (face === 'front' || face === 'back')) { ctx.save(); ctx.strokeStyle = spec.torso.strap; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(face === 'front' ? w * 0.15 : w * 0.85, 0); ctx.lineTo(face === 'front' ? w * 0.9 : w * 0.1, h * 0.9); ctx.stroke(); ctx.restore(); }
    if (spec.torso.badge && face === 'front') { ctx.fillStyle = spec.torso.badge; ctx.beginPath(); ctx.moveTo(w * 0.7, h * 0.22); ctx.lineTo(w * 0.8, h * 0.18); ctx.lineTo(w * 0.8, h * 0.32); ctx.lineTo(w * 0.75, h * 0.38); ctx.lineTo(w * 0.7, h * 0.32); ctx.fill(); }
    if (spec.torso.pockets && face === 'front') { ctx.fillStyle = shade(base, -0.08); ctx.fillRect(w * 0.15, h * 0.22, w * 0.22, h * 0.16); ctx.fillRect(w * 0.63, h * 0.22, w * 0.22, h * 0.16); ctx.fillStyle = shade(base, -0.18); ctx.fillRect(w * 0.15, h * 0.22, w * 0.22, 5); ctx.fillRect(w * 0.63, h * 0.22, w * 0.22, 5); }
    bakeShading(ctx, w, h, { sides: 0.16, bottom: 0.12, folds: 0, seed });
  } else if (part === 'arm') {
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

// ---- environment textures ----
export function glassFacade(seed, { cols = 8, rows = 16, tint = '#1d58a8', mull = '#c9d7e6', band = 0, mw = 4 } = {}) {
  const w = 512, h = 1024, c = canvas(w, h), ctx = c.getContext('2d'), r = rng(seed);
  const pw = w / cols, ph = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = r();
    const g = ctx.createLinearGradient(0, j * ph, 0, (j + 1) * ph);
    const a = mix(tint, '#8fb4d8', 0.1 + 0.45 * k + 0.25 * (1 - j / rows)), b = mix(tint, '#0a2a58', 0.2 + 0.2 * r());
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.fillRect(i * pw, j * ph, pw, ph);
    if (r() < 0.12) { ctx.fillStyle = 'rgba(255,240,200,0.18)'; ctx.fillRect(i * pw + 3, j * ph + 3, pw - 6, ph - 6); }
  }
  ctx.fillStyle = mull;
  for (let i = 0; i <= cols; i++) ctx.fillRect(i * pw - mw / 2, 0, mw, h);
  for (let j = 0; j <= rows; j++) ctx.fillRect(0, j * ph - (band && j % band === 0 ? 7 : mw / 2), w, band && j % band === 0 ? 14 : mw);
  return c;
}
export function stoneFacade(seed, { base = '#d8c6a4', win = '#24384e', frame = '#f2ead8', cols = 5, rows = 8, arch = false, brick = false } = {}) {
  const w = 512, h = 1024, c = canvas(w, h), ctx = c.getContext('2d'), r = rng(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  if (brick) {
    for (let y = 0, row = 0; y < h; y += 14, row++) for (let x = -(row % 2) * 14; x < w; x += 28) {
      ctx.fillStyle = mix(base, r() < 0.5 ? '#5a2416' : '#c86a4a', r() * 0.35); ctx.fillRect(x + 1, y + 1, 26, 12);
    }
  } else noise(ctx, w, h, 0.07, seed, 3);
  const cw = w / cols, rh = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw + cw * 0.22, y = j * rh + rh * 0.2, ww = cw * 0.56, hh = rh * 0.6;
    ctx.fillStyle = frame; ctx.fillRect(x - 6, y - 6, ww + 12, hh + 12);
    const g = ctx.createLinearGradient(x, y, x + ww, y + hh); g.addColorStop(0, mix(win, '#8ab8e0', 0.35 * r())); g.addColorStop(1, win);
    ctx.fillStyle = g;
    if (arch) { ctx.beginPath(); ctx.moveTo(x, y + hh); ctx.lineTo(x, y + ww / 2); ctx.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(x + ww, y + hh); ctx.fill(); }
    else ctx.fillRect(x, y, ww, hh);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y, ww, 5); ctx.fillRect(x, y, 4, hh); // recess
    ctx.fillStyle = frame; ctx.fillRect(x + ww / 2 - 2, y, 4, hh); ctx.fillRect(x, y + hh * 0.45, ww, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 6, y + hh + 6, ww + 12, 6);
  }
  for (let j = 1; j < rows; j++) { ctx.fillStyle = shade(base, 0.06); ctx.fillRect(0, j * rh - 4, w, 6); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, j * rh + 2, w, 3); }
  return c;
}
export function tiles(seed, { base = '#e8dcc4', grout = '#bfb29a', n = 4, accent = null } = {}) {
  const w = 512, c = canvas(w, w), ctx = c.getContext('2d'), r = rng(seed), s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    ctx.fillStyle = mix(base, accent && (i + j) % 2 ? accent : '#ffffff', accent && (i + j) % 2 ? 0.6 : r() * 0.12); ctx.fillRect(i * s, j * s, s, s);
  }
  noise(ctx, w, w, 0.05, seed, 2);
  ctx.fillStyle = grout; for (let i = 0; i <= n; i++) { ctx.fillRect(i * s - 2, 0, 4, w); ctx.fillRect(0, i * s - 2, w, 4); }
  return c;
}
export function asphalt(seed) {
  const w = 512, c = canvas(w, w), ctx = c.getContext('2d');
  ctx.fillStyle = '#3d3e42'; ctx.fillRect(0, 0, w, w); noise(ctx, w, w, 0.12, seed, 2);
  const r = rng(seed); for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(r() * w, r() * w, 30 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); ctx.fill(); }
  return c;
}
export function concrete(seed) { // 8-stud grey slabs with cracks (one texture tile = 8x8 studs)
  const w = 256, c = canvas(w, w), ctx = c.getContext('2d'), r = rng(seed);
  ctx.fillStyle = '#8c8c88'; ctx.fillRect(0, 0, w, w); noise(ctx, w, w, 0.08, seed, 2);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; ctx.beginPath(); ctx.ellipse(r() * w, r() * w, 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(40,40,38,0.55)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) { let x = r() * w, y = r() * w; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 40; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.fillStyle = '#6e6e6a'; ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, 0, 3, w);
  return c;
}
export function grassTex(seed) {
  const w = 256, c = canvas(w, w), ctx = c.getContext('2d');
  ctx.fillStyle = '#5c9a3a'; ctx.fillRect(0, 0, w, w); noise(ctx, w, w, 0.12, seed, 3); return c;
}
export function textCanvas(text, { font = 'Tag', size = 64, fill = '#fff', stroke = null, sw = 0, shadow = 'rgba(0,0,0,0.55)', pad = 16 } = {}) {
  const c0 = canvas(8, 8).getContext('2d'); c0.font = `${size}px ${font}`;
  const tw = Math.ceil(c0.measureText(text).width) + pad * 2, th = Math.ceil(size * 1.35) + pad;
  const c = canvas(tw, th), ctx = c.getContext('2d');
  ctx.font = `${size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(text, tw / 2 + size * 0.04, th / 2 + size * 0.05); }
  if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(text, tw / 2, th / 2); }
  ctx.fillStyle = fill; ctx.fillText(text, tw / 2, th / 2);
  return c;
}
