// Gneef-style 2D face decals: solid black ovals (no highlight), emotion carried by eye shape, small thick mouths.
// Canvas maps onto a cylinder patch on the head (see character.js): W spans 112deg of arc, H spans the straight part.
import * as THREE from 'three';
import { canvas } from './tex.js';

export const FW = 1024, FH = 560;
// r15: Gneef's eyes sit ~0.12 studs higher (~99 px at 823 px/stud); the mouth moves up with them.
// The "15% smaller" note from r14 was WRONG: on the 3.33 s close-up (refs ref_stills f0005) his hero's eyes are ~0.17
// of the head width (ours r14 ~0.15) and a little wider apart, so r15 makes them ~10% BIGGER than r14 instead.
const FDY = -99;
const EX = 140, EY = 300 + FDY, ERX = 46, ERY = 81, MY = 470 + FDY, INK = '#111014';

function eyeShape(ctx, cx, cy, rx, ry) { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); }

// side: -1 = character's right (screen left), +1 = screen right. lid: {inner, outer} = how far down (0..1 of height) the top is cut
function eye(ctx, side, o = {}) {
  const cx = 512 + side * (EX + (o.dx || 0)) , cy = EY + (o.dy || 0);
  const rx = ERX * (o.s || 1) * (o.sx || 1), ry = ERY * (o.s || 1) * (o.sy || 1);
  const L = document.createElement('canvas'); L.width = FW; L.height = FH; const l = L.getContext('2d');
  if (o.kind === 'closed') { // happy closed arc ^
    l.strokeStyle = INK; l.lineWidth = 17; l.lineCap = 'round';
    l.beginPath(); l.arc(cx, cy + 14, rx * 1.05, Math.PI * 1.12, Math.PI * 1.88); l.stroke();
  } else if (o.kind === 'shut') { // blink / relaxed line
    l.strokeStyle = INK; l.lineWidth = 15; l.lineCap = 'round';
    l.beginPath(); l.moveTo(cx - rx * 1.05, cy + 8); l.quadraticCurveTo(cx, cy + 22, cx + rx * 1.05, cy + 8); l.stroke();
  } else if (o.kind === 'squeeze') { // > <
    l.strokeStyle = INK; l.lineWidth = 16; l.lineCap = 'round'; l.lineJoin = 'round';
    const d = -side;
    l.beginPath(); l.moveTo(cx - d * rx, cy - 34); l.lineTo(cx + d * rx, cy); l.lineTo(cx - d * rx, cy + 34); l.stroke();
  } else if (o.kind === 'x') {
    // r15 (critic + Gneef 7b): X eyes and spirals bigger and bolder
    l.strokeStyle = INK; l.lineWidth = 21; l.lineCap = 'round';
    l.beginPath(); l.moveTo(cx - 46, cy - 46); l.lineTo(cx + 46, cy + 46); l.moveTo(cx + 46, cy - 46); l.lineTo(cx - 46, cy + 46); l.stroke();
  } else if (o.kind === 'spiral') {
    l.strokeStyle = INK; l.lineWidth = 12; l.beginPath();
    for (let a = 0; a < 18; a += 0.15) { const r = 4 + a * 3.4; l.lineTo(cx + Math.cos(a * side) * r, cy + Math.sin(a * side) * r * 1.25); }
    l.stroke();
  } else {
    l.fillStyle = INK; eyeShape(l, cx, cy, rx, ry); l.fill();
    const lid = o.lid;
    if (lid) { // cut the top with a slanted line: inner/outer are fractions of eye height removed
      l.globalCompositeOperation = 'destination-out';
      const yi = cy - ry + 2 * ry * lid.inner, yo = cy - ry + 2 * ry * lid.outer;
      const xi = cx - side * rx * 1.4, xo = cx + side * rx * 1.4;
      l.beginPath(); l.moveTo(xi, yi); l.lineTo(xo, yo); l.lineTo(xo, cy - ry - 60); l.lineTo(xi, cy - ry - 60); l.fill();
      if (lid.bottom) { l.fillRect(cx - rx - 5, cy + ry - 2 * ry * lid.bottom, rx * 2 + 10, ry); }
      l.globalCompositeOperation = 'source-over';
    }
    if (o.lash) { // women's face set
      l.strokeStyle = INK; l.lineWidth = 8; l.lineCap = 'round';
      const tx = cx + side * rx * 0.55, ty = cy - ry * 0.8;
      for (let k = 0; k < 3; k++) { l.beginPath(); l.moveTo(tx + side * k * 12, ty + k * 14); l.lineTo(tx + side * (k * 12 + 26), ty + k * 14 - 22); l.stroke(); }
    }
  }
  if (o.brow) { // thin curved brow; brow = tilt (+ = inner raised / worried, - = angry)
    l.strokeStyle = INK; l.lineWidth = 9; l.lineCap = 'round';
    const by = cy - ry - 26 + (o.browY || 0), t = o.brow * 22;
    l.beginPath(); l.moveTo(cx - side * 40, by - t); l.quadraticCurveTo(cx, by - 12, cx + side * 40, by + t * 0.6); l.stroke();
  }
  ctx.drawImage(L, 0, 0);
}

function mouth(ctx, kind, o = {}) {
  const cx = 512 + (o.dx || 0), cy = MY + (o.dy || 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = INK;
  const lip = o.lip;
  switch (kind) {
    case 'smile': ctx.lineWidth = 15; ctx.beginPath(); ctx.arc(cx, cy - 46, 52, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke(); break;
    case 'smallsmile': ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy - 30, 32, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); break;
    case 'flat': ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx - 26, cy); ctx.lineTo(cx + 26, cy); ctx.stroke(); break;
    case 'frown': ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(cx, cy + 42, 44, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
    case 'smallfrown': ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy + 30, 28, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke(); break;
    case 'smirk': ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx - 30, cy + 4); ctx.quadraticCurveTo(cx + 10, cy + 10, cx + 36, cy - 12); ctx.stroke(); break;
    case 'wavy': ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 44, cy + 4);
      for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(cx - 44 + (i - 0.5) * 22, cy + (i % 2 ? -12 : 14), cx - 44 + i * 22, cy + 2); ctx.stroke(); break;
    case 'o': ctx.beginPath(); ctx.ellipse(cx, cy + 2, 17, 23, 0, 0, 7); ctx.fill(); break; // r15: Gneef's "o" ~1.35x bigger
    case 'O': ctx.beginPath(); ctx.ellipse(cx, cy + 6, 24, 32, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5a1020'; ctx.beginPath(); ctx.ellipse(cx, cy + 12, 14, 18, 0, 0, 7); ctx.fill(); break;
    case 'talk': case 'shout': case 'grin': case 'grinopen': case 'grit': case 'scream': {
      const big = kind === 'shout' || kind === 'scream', grin = kind.startsWith('grin');
      // r9: Gneef's open grins and shouts are big, ~40% of the head's width (8c respawn grin); talk stays small
      const w = grin ? 96 : big ? 70 : 34, hT = grin ? 10 : big ? 22 : 12, hB = grin ? (kind === 'grinopen' ? 66 : 44) : big ? 64 : 30;
      ctx.beginPath();
      if (grin) { ctx.moveTo(cx - w, cy - hT); ctx.quadraticCurveTo(cx, cy - hT + 6, cx + w, cy - hT); ctx.quadraticCurveTo(cx + w * 0.8, cy + hB, cx, cy + hB); ctx.quadraticCurveTo(cx - w * 0.8, cy + hB, cx - w, cy - hT); }
      else if (kind === 'grit') { ctx.roundRect(cx - 50, cy - 18, 100, 40, 16); }
      else { ctx.moveTo(cx - w, cy - hT); ctx.quadraticCurveTo(cx, cy - hT - (big ? 12 : 6), cx + w, cy - hT); ctx.quadraticCurveTo(cx + w * 0.95, cy + hB, cx, cy + hB); ctx.quadraticCurveTo(cx - w * 0.95, cy + hB, cx - w, cy - hT); }
      ctx.closePath();
      ctx.fillStyle = lip ? lip : INK; ctx.fill();
      ctx.save(); ctx.clip();
      if (kind === 'grit') { ctx.fillStyle = '#fff'; ctx.fillRect(cx - 50, cy - 18, 100, 40); ctx.strokeStyle = INK; ctx.lineWidth = 5; for (let x = -25; x <= 25; x += 25) { ctx.beginPath(); ctx.moveTo(cx + x, cy - 18); ctx.lineTo(cx + x, cy + 22); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(cx - 50, cy + 2); ctx.lineTo(cx + 50, cy + 2); ctx.stroke(); }
      else {
        ctx.fillStyle = '#3a0c18'; ctx.fillRect(cx - w, cy - hT, w * 2, hB + hT + 10);
        ctx.fillStyle = '#b8343f'; ctx.beginPath(); ctx.ellipse(cx, cy + hB, w * 0.55, hB * 0.42, 0, 0, 7); ctx.fill(); // tongue
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - w, cy - hT - 20, w * 2, (grin ? 26 : big ? 30 : 22)); // top teeth
        if (grin) { ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 3; for (let x = -w; x < w; x += 18) { ctx.beginPath(); ctx.moveTo(cx + x, cy - hT); ctx.lineTo(cx + x, cy - hT + 16); ctx.stroke(); } }
      }
      ctx.restore();
      ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
      break;
    }
  }
}

// Emotion = eyes + three mouth states [closed, half-open, open]
export const EMO = {
  neutral:  { eyes: {}, m: ['smallsmile', 'o', 'talk'] },
  happy:    { eyes: {}, m: ['smile', 'grin', 'grinopen'] },
  joy:      { eyes: { kind: 'closed' }, m: ['smile', 'grin', 'grinopen'] },
  excited:  { eyes: { s: 1.1 }, m: ['grin', 'grinopen', 'shout'] },
  shock:    { eyes: { s: 1.12, sx: 1.25, sy: 0.92 }, m: ['o', 'O', 'scream'] },
  worried:  { eyes: { lid: { inner: 0.08, outer: 0.38 }, brow: 1 }, m: ['wavy', 'talk', 'shout'] },
  sad:      { eyes: { lid: { inner: 0.1, outer: 0.42 } }, m: ['frown', 'smallfrown', 'talk'] },
  angry:    { eyes: { lid: { inner: 0.45, outer: 0.1 } }, m: ['frown', 'grit', 'shout'] },
  determined:{ eyes: { lid: { inner: 0.35, outer: 0.15 } }, m: ['flat', 'talk', 'shout'] },
  smug:     { eyes: { lid: { inner: 0.42, outer: 0.42 } }, m: ['smirk', 'smirk', 'talk'] },
  suspicious:{ eyes: { lid: { inner: 0.4, outer: 0.4, bottom: 0.25 } }, m: ['flat', 'smallfrown', 'talk'] },
  confused: { eyes: { brow: -0.6 }, asym: true, m: ['wavy', 'o', 'talk'] },
  wince:    { eyes: {}, wince: true, m: ['grit', 'grit', 'shout'] },
  dizzy:    { eyes: { kind: 'spiral' }, m: ['wavy', 'O', 'O'] },
  dead:     { eyes: { kind: 'x' }, m: ['smallfrown', 'smallfrown', 'O'] }, // r15: Gneef 7b "die" = X eyes + small frown
  scared:   { eyes: { s: 0.82, lid: { inner: 0.0, outer: 0.2 }, brow: 1.2 }, m: ['wavy', 'grit', 'scream'] },
  evil:     { eyes: { lid: { inner: 0.48, outer: 0.08 } }, m: ['grin', 'grin', 'grinopen'] },  // LootGoblin's angry grin (r12)
  elated:   { eyes: { s: 1.15, brow: 0.15, browY: -16 }, m: ['grinopen', 'grinopen', 'shout'] }, // respawn ":D" with raised brows (r12)
};

const cache = new Map();
export function faceTexture(emo, open = 0, opt = {}) {
  const key = [emo, open, opt.blink ? 1 : 0, opt.female ? 1 : 0, opt.lip || '', opt.look || 0, opt.stache ? 1 : 0].join('|');
  if (cache.has(key)) return cache.get(key);
  const c = canvas(FW, FH), ctx = c.getContext('2d');
  const E = EMO[emo] || EMO.neutral;
  const look = (opt.look || 0) * 16;
  for (const side of [-1, 1]) {
    let o = { ...E.eyes, dx: look * side, lash: opt.female };
    o.dx = look; // both eyes shift together
    if (E.asym && side === 1) o = { ...o, s: 1.15, brow: 0.8, browY: -14 };
    if (E.asym && side === -1) o = { ...o, s: 0.92, brow: 0 };
    if (E.wince && side === -1) o = { kind: 'squeeze' };
    if (opt.blink && !o.kind) o = { ...o, kind: 'shut' };
    // sx >1 on our "dx" usage: re-center
    eye(ctx, side, { ...o, dx: 0, dy: 0, ...(look ? { dx: look * side } : {}) });
  }
  if (opt.stache) { ctx.save(); ctx.translate(0, FDY); ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.moveTo(512 - 78, 418); ctx.quadraticCurveTo(512 - 40, 360, 512, 392); ctx.quadraticCurveTo(512 + 40, 360, 512 + 78, 418); ctx.quadraticCurveTo(512 + 40, 402, 512, 410); ctx.quadraticCurveTo(512 - 40, 402, 512 - 78, 418); ctx.fill(); ctx.restore(); }
  mouth(ctx, E.m[Math.max(0, Math.min(2, open))], { lip: opt.lip, dy: opt.stache ? 16 : 0 });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}
