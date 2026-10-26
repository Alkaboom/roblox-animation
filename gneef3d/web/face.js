// r16 face set, rebuilt from ~900 frames of six Gneef shorts (refs/gneef_video/<id>_0-150@1, see STYLE.md "Faces").
// What his decals are: hand-drawn with a BRUSH (every line swells and tapers, lids are heavier than the rest of the eye),
// and almost never symmetric (one brow up, one lid lower, the mouth off-centre and tilted). Calm faces use solid black
// ovals; fear and sadness switch to WHITE eyes with a heavy outline and a small pupil (sad ones tinted pale blue);
// the small "o" has a red centre; open mouths are dark red with a tongue and white teeth; fear adds soft dark smudges
// under the eyes and stress lines. The old r15 set is in face_r15_backup.js.
// Canvas maps onto a cylinder patch on the head (see character.js): W spans 112deg of arc, H spans the straight part.
import * as THREE from 'three';
import { canvas } from './tex.js';

export const FW = 1024, FH = 560, FPAD = 107; // r19: FPAD px of canvas above the old top (patch top y 0.32 -> 0.45, 823 px/stud)
// Layout. Features are drawn at "unit" size and the whole face is then scaled by K about (512, CY): Gneef's
// features are ~1.6x our r9-r15 base set (solid eyes ~0.17 of head width, "o" ~0.08, strokes ~0.024). Final
// positions (canvas px, 823 px/stud, patch top = 0.29 studs below the head top): eyes y ~165, mouth y ~390,
// eye centres ~0.37 head widths apart (measured on his noob and hero close-ups, r16).
const FDY = -99, K = 2.6, CY = 290; // r24: 1.85 -> 2.6 (face board: Gneef's eyes ~0.2 head widths tall, ours were 0.14)
const EX = 104, EY = CY + (165 - CY) / K, MY = CY + (420 - CY) / K;
// r24 (face catalogue renders\r24\gneef_face_catalogue.jpg): Gneef's whites are a cool lavender-grey, teeth lavender,
// mouths dark purple inside, ink pure black
const INK = '#0b0809', SCLERA = '#dcdbe8', SAD = '#cfd6ee', MOUTH_IN = '#3a1430', TONGUE = '#b8569a', O_RED = '#e0141c', TEETH = '#cfc3ee';
// r24: Gneef's strokes are THICK and nearly uniform with round ends (ours tapered to hairlines): every brush width is
// flattened toward its peak and scaled up. BOLD.k = overall weight, BOLD.flat = 0 (old taper) .. 1 (uniform).
export const BOLD = { k: 1.45, flat: 0.6 };

// ---------- brush primitives ----------
const lerp = (a, b, s) => a + (b - a) * s;
// width profile: start, middle, end widths (px), eased
const taper = (a, b, c) => (s) => { const k = s < 0.5 ? s * 2 : (s - 0.5) * 2, e = k * k * (3 - 2 * k); return s < 0.5 ? lerp(a, b, e) : lerp(b, c, e); };
const qb = (p0, c, p1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n; return [(1 - s) ** 2 * p0[0] + 2 * s * (1 - s) * c[0] + s * s * p1[0], (1 - s) ** 2 * p0[1] + 2 * s * (1 - s) * c[1] + s * s * p1[1]]; });
const arc = (cx, cy, rx, ry, a0, a1, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
// fill a variable-width stroke along pts; w(s) in px. Round caps at both ends.
function brush(ctx, pts, w0, color = INK) {
  const pk = Math.max(w0(0.25), w0(0.5), w0(0.75)), w = (s) => BOLD.k * lerp(w0(s), pk, BOLD.flat);
  const n = pts.length - 1, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const hw = w(i / n) / 2; L.push([pts[i][0] - ty * hw, pts[i][1] + tx * hw]); R.push([pts[i][0] + ty * hw, pts[i][1] - tx * hw]);
  }
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...L[0]); for (const p of L) ctx.lineTo(...p);
  for (let i = n; i >= 0; i--) ctx.lineTo(...R[i]); ctx.closePath(); ctx.fill();
  for (const [p, s] of [[pts[0], 0], [pts[n], 1]]) { const r = w(s) / 2; if (r > 0.6) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); } }
}
function blob(ctx, pts, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); }
// soft painted shading (eye bags, blush): a blurred ellipse
function smudge(ctx, cx, cy, rx, ry, color, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.filter = `blur(${Math.round(Math.min(rx, ry) * 0.45)}px)`; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore();
}
const rot = (p, c, a) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; };

// ---------- eyes ----------
// side: -1 = character's right (screen left), +1 = screen right. Spec (per side, merged): kind, s (scale), sx, sy,
// dx, dy, tilt (rad, + = outer corner down), lid {cut: 0..1 of the height removed, slope: + = outer end lower},
// pupil {x, y (-1..1 inside the eye), r}, tint, bags (alpha), brow {dy, tilt (+ = inner end up), curve, w, len}
function eye(ctx, side, o) {
  const cx = 512 + side * EX + (o.dx || 0) * side + (o.shift || 0), cy = EY + (o.dy || 0);
  const s = o.s || 1, rx = 37 * s * (o.sx || 1), ry = 51 * s * (o.sy || 1), tilt = (o.tilt || 0) * side;
  const L = document.createElement('canvas'); L.width = FW; L.height = FH; const l = L.getContext('2d');
  const k = o.kind || 'solid';
  if (o.bags) { smudge(ctx, cx, cy + ry * 0.95, rx * 1.25, ry * 0.42, '#3a1c10', o.bags); }
  if (k === 'closed') { // happy ^ arc, thick in the middle
    brush(l, arc(cx, cy + ry * 0.35, rx * 1.1, ry * 0.75, Math.PI * 1.1, Math.PI * 1.9), taper(5, 19, 5));
  } else if (k === 'shut') { // blink / relaxed: a downward lid arc
    brush(l, arc(cx, cy - ry * 0.1, rx * 1.1, ry * 0.4, Math.PI * 0.08, Math.PI * 0.92), taper(5, 17, 5));
  } else if (k === 'squeeze') { // > < (direction points to the nose)
    const d = -side;
    brush(l, [[cx - d * rx, cy - 36], [cx + d * rx * 0.9, cy - 2], [cx - d * rx, cy + 34]], taper(6, 19, 6));
  } else if (k === 'paren') { // r24 Gneef 'went'/'right': tight-shut eyes drawn as thick ) ( arcs bulging outward
    // big C arcs set close to the nose, bulging toward the middle: ) (  (r24 face board #2)
    const px = cx - side * rx * 0.35; brush(l, arc(px, cy + ry * 0.2, rx * 1.25, ry * 1.4, side > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, side > 0 ? Math.PI * 1.4 : Math.PI * 0.4, 24), taper(8, 13, 8));
  } else if (k === 'x') {
    brush(l, [[cx - 44, cy - 44], [cx + 44, cy + 44]], taper(10, 21, 10)); brush(l, [[cx + 44, cy - 44], [cx - 44, cy + 44]], taper(10, 21, 10));
  } else if (k === 'spiral') {
    const pts = []; for (let a = 0; a < 17; a += 0.12) { const r = 4 + a * 3.5; pts.push([cx + Math.cos(a * side) * r, cy + Math.sin(a * side) * r * 1.2]); }
    brush(l, pts, taper(4, 11, 13));
  } else if (k === 'white') { // sclera + heavy outline (thickest along the top lid) + small pupil
    const er = rx * 1.25, eh = ry * (o.sy2 || 1.02); // white eyes read bigger than the solid ones (Gneef)
    l.save(); l.translate(cx, cy); l.rotate(tilt); l.fillStyle = o.tint || SCLERA; l.beginPath(); l.ellipse(0, 0, er, eh, 0, 0, 7); l.fill();
    const p = o.pupil || { x: 0, y: 0.1, r: 14 };
    l.fillStyle = INK; l.beginPath(); l.ellipse(p.x * er * 0.55, p.y * eh * 0.55, p.r, p.r * 1.12, 0, 0, 7); l.fill();
    l.restore();
    // outline as a brush ring: ~7 px at the bottom, up to ~17 px on top
    const ring = arc(cx, cy, er, eh, -Math.PI * 1.02, Math.PI * 1.02, 60).map((q) => rot(q, [cx, cy], tilt));
    brush(l, ring, (u) => { const a = lerp(-Math.PI * 1.02, Math.PI * 1.02, u); return 9 + 10 * Math.max(0, -Math.sin(a)); });
  } else { // solid black oval, optionally cut by a slanted lid (D-shape) with a heavy lid stroke
    l.save(); l.translate(cx, cy); l.rotate(tilt); l.fillStyle = INK; l.beginPath(); l.ellipse(0, 0, rx, ry, 0, 0, 7); l.fill(); l.restore();
  }
  // lid cut (solid + white eyes): remove the top above a slanted line, then paint a heavy lid stroke along it
  if (o.lid && (k === 'solid' || k === 'white')) {
    const er = k === 'white' ? rx * 1.25 : rx, eh = k === 'white' ? ry * (o.sy2 || 1.02) : ry;
    const h = cy - eh + 2 * eh * o.lid.cut, sl = (o.lid.slope || 0) * eh * side; // + slope: outer end lower
    const xi = cx - side * er * 1.35, xo = cx + side * er * 1.35, yi = h - sl, yo = h + sl;
    l.globalCompositeOperation = 'destination-out'; blob(l, [[xi, yi], [xo, yo], [xo, cy - eh - 80], [xi, cy - eh - 80]], '#000');
    l.globalCompositeOperation = 'source-over';
    if (o.lid.line !== false) {
      const ex = er * 1.18, ly = (x) => yi + (yo - yi) * (x - xi) / (xo - xi);
      const a = [cx - side * ex, ly(cx - side * ex)], b = [cx + side * ex, ly(cx + side * ex)];
      brush(l, qb(a, [cx, lerp(a[1], b[1], 0.5) - 6], b, 16), side < 0 ? taper(16, 15, 6) : taper(6, 15, 16));
    }
    if (o.lid.bottom) l.globalCompositeOperation = 'destination-out', l.fillRect(cx - er - 8, cy + eh - 2 * eh * o.lid.bottom, er * 2 + 16, eh + 10), l.globalCompositeOperation = 'source-over';
  }
  if (o.under) brush(l, arc(cx, cy + ry * 0.2, rx * 1.05, ry * 1.0, Math.PI * 0.2, Math.PI * 0.8, 20), taper(3, 8, 3)); // lower lid line
  if (o.lash) for (let i = 0; i < 2; i++) { const bx = cx + side * rx * (0.55 + i * 0.3), by = cy - ry * (0.85 - i * 0.25); brush(l, [[bx, by], [bx + side * 20, by - 18]], taper(9, 6, 1)); }
  if (o.tear) { blob(l, qb([cx + side * rx * 0.5, cy + ry * 0.6], [cx + side * rx * 1.3, cy + ry * 2.2], [cx + side * rx * 0.2, cy + ry * 1.9], 12).concat(qb([cx + side * rx * 0.2, cy + ry * 1.9], [cx + side * rx * 0.1, cy + ry * 1.2], [cx + side * rx * 0.5, cy + ry * 0.6], 8)), '#7fc4f0'); }
  ctx.drawImage(L, 0, 0);
  // brow: a tapered stroke, thick at the inner end; tilt + = inner end raised (worried), - = angry V
  const b = o.brow; if (b) {
    const len = (b.len || 1) * 46, w = b.w || 15, by = cy - ry - 30 + (b.dy || 0), t = (b.tilt || 0) * 24, cv = b.curve ?? 10;
    const pi = [cx - side * len, by - t], po = [cx + side * len, by + t * 0.5];
    brush(ctx, qb(pi, [cx, lerp(pi[1], po[1], 0.5) - cv], po, 18), side < 0 ? taper(w * 0.5, w, w * 0.25) : taper(w * 0.25, w, w * 0.5));
  }
}

// ---------- mouths ----------
// o: { dx, dy, tilt (rad, + = screen-right end lower), s (scale) }
function mouth(ctx, kind, o = {}) {
  const cx = 512 + (o.dx || 0), cy = MY + (o.dy || 0), s = o.s || 1, tl = o.tilt || 0;
  const R = (pts) => pts.map((p) => rot(p, [cx, cy], tl));
  const shape = (outline, fill) => { blob(ctx, R(outline), fill); brush(ctx, R(outline.concat([outline[0]])), () => 9 * s); };
  switch (kind) {
    case 'smallsmile': brush(ctx, R(qb([cx - 30 * s, cy - 6], [cx + 2, cy + 20 * s], [cx + 32 * s, cy - 10])), taper(5, 13, 4)); break;
    case 'smile': brush(ctx, R(qb([cx - 56 * s, cy - 24], [cx, cy + 46 * s], [cx + 58 * s, cy - 26])), taper(6, 17, 6)); break;
    case 'smirk': brush(ctx, R(qb([cx - 42 * s, cy + 2], [cx + 6, cy + 18 * s], [cx + 46 * s, cy - 18])), taper(4, 14, 9)); break;
    case 'flat': brush(ctx, R([[cx - 30 * s, cy], [cx + 2, cy + 3], [cx + 30 * s, cy - 1]]), taper(5, 12, 5)); break;
    case 'frown': brush(ctx, R(qb([cx - 44 * s, cy + 22], [cx - 4, cy - 34 * s], [cx + 42 * s, cy + 18])), taper(6, 17, 7)); break;
    case 'smallfrown': brush(ctx, R(qb([cx - 30 * s, cy + 14], [cx, cy - 20 * s], [cx + 28 * s, cy + 12])), taper(5, 14, 5)); break;
    case 'wavy': { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24; p.push([cx + (u - 0.5) * 92 * s, cy + Math.sin(u * Math.PI * 3) * 9 * s]); } brush(ctx, R(p), taper(4, 11, 4)); break; }
    case 'o': { // small black ring, red inside (Gneef's held "o")
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy + 2, 17 * s, 22 * s, tl, 0, 7); ctx.fill();
      ctx.fillStyle = O_RED; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 8 * s, 11 * s, tl, 0, 7); ctx.fill(); break;
    }
    case 'O': case 'open': case 'talk': case 'shout': case 'scream': case 'wavyopen': {
      const big = { O: [30, 38], open: [44, 34], talk: [30, 22], shout: [56, 52], scream: [70, 70], wavyopen: [46, 30] }[kind], w = big[0] * s, h = big[1] * s;
      const top = cy - h * 0.35, bot = cy + h * 0.65;
      const out = kind === 'O' ? arc(cx, cy + 6, w * 0.75, h * 0.6, 0, Math.PI * 2, 30)
        : qb([cx - w, top + 4], [cx, top - 10 * s], [cx + w, top]).concat(qb([cx + w, top], [cx + w * 0.9, bot + h * 0.1], [cx, bot]).slice(1), qb([cx, bot], [cx - w * 0.9, bot + h * 0.1], [cx - w, top + 4]).slice(1));
      ctx.save(); const ro = R(out); ctx.beginPath(); ctx.moveTo(...ro[0]); for (const p of ro) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = MOUTH_IN; ctx.fill(); ctx.clip();
      ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(cx + 4, bot, w * 0.6, h * 0.38, tl, 0, 7); ctx.fill();
      if (kind !== 'O') { ctx.fillStyle = TEETH; ctx.beginPath(); ctx.ellipse(cx, top - h * 0.1, w * 1.1, h * 0.28, tl, 0, 7); ctx.fill(); } // top teeth
      if (kind === 'scream' || kind === 'shout') { ctx.fillStyle = TEETH; ctx.beginPath(); ctx.ellipse(cx, bot + h * 0.12, w * 0.9, h * 0.2, tl, 0, 7); ctx.fill(); }
      ctx.restore(); brush(ctx, ro.concat([ro[0]]), () => 9 * s); break;
    }
    case 'D': { // r19 Gneef respawn (f0023): wide flat-topped D, black inside, red tongue blob low in it, no teeth
      const w = 100 * s, h = 70 * s * (o.h || 1), top = cy - h * 0.3, bot = cy + h * 0.7;
      const out = [[cx - w, top + 2], [cx + w, top - 2]].concat(qb([cx + w, top - 2], [cx + w * 0.95, bot + h * 0.15], [cx, bot], 14).slice(1), qb([cx, bot], [cx - w * 0.95, bot + h * 0.15], [cx - w, top + 2], 14).slice(1));
      const ro = R(out); ctx.save(); ctx.beginPath(); ctx.moveTo(...ro[0]); for (const p of ro) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); ctx.clip();
      ctx.fillStyle = O_RED; ctx.beginPath(); ctx.ellipse(cx, bot - h * 0.12, w * 0.55, h * 0.32, tl, 0, 7); ctx.fill();
      ctx.restore(); brush(ctx, ro.concat([ro[0]]), () => 10 * s); break;
    }
    case 'W': { // r24 Gneef 'tink'/aghast: a pale gaping mouth, rounded trapezoid, very thick outline
      const w = 54 * s, h = 92 * s * (o.h || 1), top = cy - h * 0.5, bot = cy + h * 0.5;
      const out = qb([cx - w * 0.6, top], [cx, top - 18 * s], [cx + w * 0.7, top + 4], 12).concat(qb([cx + w * 0.7, top + 4], [cx + w * 1.15, bot - 4], [cx + w * 0.2, bot], 12).slice(1), qb([cx + w * 0.2, bot], [cx - w * 1.05, bot + 6], [cx - w * 0.6, top], 12).slice(1));
      const ro = R(out); blob(ctx, ro, '#e2e0ee'); brush(ctx, ro.concat([ro[0]]), () => 13 * s); break;
    }
    case 'm': brush(ctx, R([[cx - 26 * s, cy + 6], [cx - 14 * s, cy - 8], [cx, cy + 4], [cx + 14 * s, cy - 8], [cx + 26 * s, cy + 6]]), taper(6, 8, 6)); break; // r24 squeeze 'm'
    case 'dot': ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy, 10 * s, 13 * s, 0, 0, 7); ctx.fill(); break; // r24 pout
    case 'teeth': { // r24 Gneef terror 'I' (6GQ8 64 s): huge open mouth, lavender top AND bottom teeth, purple inside
      const w = 62 * s, h = 92 * s, top = cy - h * 0.5, bot = cy + h * 0.5; // r26: taller than wide (a scream)
      // r26: corners pulled DOWN below the top arch (a scream, not a grin: face board #22/#4)
      const out = qb([cx - w, top + h * 0.45], [cx, top - 30 * s], [cx + w, top + h * 0.45], 16).concat(qb([cx + w, top + h * 0.45], [cx + w * 0.9, bot + 6], [cx, bot + 10], 12).slice(1), qb([cx, bot + 10], [cx - w * 0.9, bot + 6], [cx - w, top + h * 0.45], 12).slice(1));
      const ro = R(out); ctx.save(); ctx.beginPath(); ctx.moveTo(...ro[0]); for (const p of ro) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = MOUTH_IN; ctx.fill(); ctx.clip();
      ctx.fillStyle = TEETH; ctx.fillRect(cx - w * 1.2, top - 20, w * 2.4, h * 0.42); ctx.fillRect(cx - w * 1.2, bot - h * 0.22, w * 2.4, h * 0.4);
      ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(cx, bot - h * 0.25, w * 0.5, h * 0.18, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; for (let x = -w; x <= w; x += 30 * s) { ctx.beginPath(); ctx.moveTo(cx + x, top - 20); ctx.lineTo(cx + x, top + h * 0.38); ctx.moveTo(cx + x + 15, bot - h * 0.22); ctx.lineTo(cx + x + 15, bot + 10); ctx.stroke(); }
      ctx.restore(); brush(ctx, ro.concat([ro[0]]), () => 12 * s); break;
    }
    case 'grin': case 'grinopen': { // wide toothy grin: white teeth in a black outline, tooth lines
      const w = 70 * s, h = (kind === 'grinopen' ? 58 : 42) * s, top = cy - h * 0.3;
      const out = qb([cx - w, top], [cx, top + 8], [cx + w, top - 2]).concat(qb([cx + w, top - 2], [cx + w * 0.75, cy + h * 0.85], [cx, cy + h * 0.8]).slice(1), qb([cx, cy + h * 0.8], [cx - w * 0.75, cy + h * 0.85], [cx - w, top]).slice(1));
      const ro = R(out); ctx.save(); ctx.beginPath(); ctx.moveTo(...ro[0]); for (const p of ro) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
      if (kind === 'grinopen') { ctx.fillStyle = MOUTH_IN; ctx.fillRect(cx - w, cy + h * 0.05, w * 2, h); ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.7, w * 0.5, h * 0.25, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 5 * s; for (let x = -w; x <= w; x += 23 * s) { ctx.beginPath(); ctx.moveTo(cx + x, top - 10); ctx.lineTo(cx + x * 0.96, cy + (kind === 'grinopen' ? h * 0.05 : h)); ctx.stroke(); }
      if (kind === 'grin') { ctx.beginPath(); ctx.moveTo(cx - w, cy + h * 0.22); ctx.quadraticCurveTo(cx, cy + h * 0.32, cx + w, cy + h * 0.2); ctx.stroke(); }
      ctx.restore(); brush(ctx, ro.concat([ro[0]]), () => 10 * s); break;
    }
    case 'grit': { // clenched teeth: a white bar, outline, tooth lines, wavering
      const w = 54 * s, h = 22 * s, out = qb([cx - w, cy - h], [cx, cy - h - 6], [cx + w, cy - h + 4]).concat(qb([cx + w, cy + h], [cx, cy + h + 8], [cx - w, cy + h]));
      const ro = R(out); blob(ctx, ro, '#ffffff'); ctx.save(); ctx.beginPath(); ctx.moveTo(...ro[0]); for (const p of ro) ctx.lineTo(...p); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; for (let x = -w + 18; x < w; x += 18 * s) { ctx.beginPath(); ctx.moveTo(cx + x, cy - h - 8); ctx.lineTo(cx + x, cy + h + 8); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - w, cy + 2); ctx.lineTo(cx + w, cy); ctx.stroke(); ctx.restore(); brush(ctx, ro.concat([ro[0]]), () => 9 * s); break;
    }
  }
}

// ---------- extras ----------
function stress(ctx, k) { // short tapered wrinkle lines under the eyes / beside the mouth (fear, effort)
  for (const side of [-1, 1]) {
    const x = 512 + side * EX, y = EY + 82;
    brush(ctx, qb([x - side * 34, y], [x, y + 10], [x + side * 30, y - 2], 10), taper(2, 6 * k, 2));
    brush(ctx, qb([512 + side * 70, MY - 26], [512 + side * 84, MY - 4], [512 + side * 74, MY + 18], 10), taper(2, 5 * k, 2));
  }
}
function sweat(ctx) { blob(ctx, qb([512 + 240, EY - 110], [512 + 290, EY - 30], [512 + 250, EY - 20], 10).concat(qb([512 + 250, EY - 20], [512 + 210, EY - 30], [512 + 240, EY - 110], 10)), '#8fd0f5'); }

// Emotion = per-side eye specs + three mouth states [closed, half-open, open] + mouth placement + extras.
// eyes: shared spec; L / R: overrides for the screen-left (-1) / screen-right (+1) eye.
export const EMO = {
  neutral:   { eyes: {}, L: { s: 0.96 }, m: ['smallsmile', 'o', 'talk'], mo: { dx: 6 } },
  happy:     { eyes: { s: 1.02 }, R: { dy: -3 }, m: ['smile', 'open', 'open'], mo: { dx: 4, tilt: -0.05 } },
  joy:       { eyes: { kind: 'closed' }, m: ['smile', 'open', 'open'], mo: { s: 1.1 } },
  excited:   { eyes: { s: 1.1 }, R: { s: 1.16 }, m: ['grinopen', 'open', 'shout'] },
  surprised: { eyes: { s: 0.86, sy: 1.12 }, L: { s: 0.8 }, m: ['o', 'o', 'O'], mo: { dx: -6 } },
  // r17 (critic r16 + Gneef knocker 147 s / anger 6 s): strong faces go BIG: white eyes ~0.3 head widths, tiny pupils,
  // mouths up to ~0.45 head widths with teeth and tongue
  shock:     { eyes: { kind: 'white', s: 1.32, pupil: { x: 0, y: 0, r: 9 }, bags: 0.3 }, R: { s: 1.42 }, m: ['O', 'O', 'scream'], mo: { s: 1.5 }, extra: { sweat: true } },
  worried:   { eyes: { kind: 'white', tint: SAD, pupil: { x: 0.1, y: 0.35, r: 14 }, lid: { cut: 0.18, slope: 0.28 }, brow: { tilt: 0.9, dy: -6 } }, L: { lid: { cut: 0.24, slope: 0.34 } }, m: ['frown', 'wavyopen', 'shout'], mo: { dx: 8, tilt: 0.08 } },
  sad:       { eyes: { kind: 'white', tint: SAD, pupil: { x: 0, y: 0.45, r: 15 }, lid: { cut: 0.3, slope: 0.4 }, under: true }, R: { lid: { cut: 0.36, slope: 0.46 } }, m: ['frown', 'frown', 'open'], mo: { dx: -8, tilt: 0.12, s: 1.05 } },
  cry:       { eyes: { kind: 'white', tint: SAD, pupil: { x: 0, y: 0.45, r: 15 }, lid: { cut: 0.3, slope: 0.4 }, under: true, tear: true }, m: ['frown', 'wavyopen', 'scream'], mo: { tilt: 0.1 } },
  angry:     { eyes: { lid: { cut: 0.38, slope: -0.5 }, brow: { tilt: -1.1, dy: 18, w: 17 } }, R: { lid: { cut: 0.44, slope: -0.55 } }, m: ['frown', 'grit', 'shout'], mo: { dx: 6, tilt: -0.06 } },
  determined:{ eyes: { lid: { cut: 0.3, slope: -0.25 }, brow: { tilt: -0.5, dy: 12 } }, m: ['flat', 'talk', 'shout'] },
  smug:      { eyes: { lid: { cut: 0.42, slope: 0.1 } }, R: { brow: { tilt: -0.2, dy: -10, curve: 14 } }, L: { lid: { cut: 0.5, slope: 0.12 } }, m: ['smirk', 'smirk', 'talk'], mo: { dx: 14, tilt: -0.08 } },
  suspicious:{ eyes: { lid: { cut: 0.42, slope: -0.08, bottom: 0.22 } }, L: { brow: { tilt: -0.4, dy: 6 } }, m: ['flat', 'smallfrown', 'talk'], mo: { dx: 10, tilt: 0.06 } },
  confused:  { eyes: {}, R: { s: 1.06, brow: { tilt: 0.25, dy: -12, curve: 16, w: 13 } }, L: { s: 0.9, lid: { cut: 0.16, slope: -0.2 } }, m: ['wavy', 'o', 'talk'], mo: { dx: 8 } },
  wince:     { eyes: { brow: { tilt: -0.6, dy: 10 } }, L: { kind: 'squeeze', brow: null }, m: ['grit', 'grit', 'shout'], mo: { tilt: 0.05 } },
  dizzy:     { eyes: { kind: 'spiral' }, m: ['wavy', 'O', 'O'], mo: { tilt: 0.1 } },
  dead:      { eyes: { kind: 'x' }, m: ['smallfrown', 'smallfrown', 'O'], mo: { tilt: -0.08 } },
  scared:    { eyes: { kind: 'white', s: 1.3, pupil: { x: 0, y: -0.05, r: 8 }, bags: 0.5, brow: { tilt: 1.1, dy: -6, w: 13 } }, R: { s: 1.4 }, m: ['wavy', 'grit', 'scream'], extra: { stress: 1.2 }, mo: { dx: 4, s: 1.5 } },
  terrified: { eyes: { kind: 'white', s: 1.42, pupil: { x: 0, y: 0, r: 7 }, bags: 0.6, under: true }, L: { s: 1.32 }, m: ['wavyopen', 'scream', 'scream'], mo: { s: 1.7 }, extra: { stress: 1.5, sweat: true } },
  evil:      { eyes: { lid: { cut: 0.46, slope: -0.45 }, brow: { tilt: -1.0, dy: 22 } }, m: ['grin', 'grin', 'grinopen'], mo: { dx: 8, tilt: -0.07 } },
  // r19 (Gneef respawn f0023): ROUND solid eyes, thin high arched brows, wide D mouth just under the eyes (~0.37 head widths)
  elated:    { eyes: { s: 1.24, sx: 1.18, sy: 0.9, brow: { tilt: 0, dy: -20, curve: 24, w: 14, len: 1.0 } }, m: ['D', 'D', 'D'], mo: { dy: -18, s: 1.05, h: 1.45 } },
  // r22 (Gneef shot 3, f0007): walking-crowd faces are never plain dots + smile. noob: arched brows close above the
  // eyes + a small open red D smile; SpeedyBlox: one half-lidded eye, one round, smirk pushed to one side
  cheery:    { eyes: { s: 1.15, brow: { tilt: 0.05, dy: 24, curve: 20, w: 28, len: 0.9 } }, R: { dy: -3, brow: { tilt: 0.15, dy: 18, curve: 22, w: 28, len: 0.9 } }, m: ['D', 'D', 'D'], mo: { dx: 6, dy: -10, s: 0.7, h: 1.0, tilt: -0.05 } },
  sly:       { eyes: { s: 1.15 }, L: { lid: { cut: 0.42, slope: 0.08 } }, R: { s: 1.2 }, m: ['smirk', 'smirk', 'talk'], mo: { dx: 22, s: 1.35, tilt: -0.1 } },
  // r23 (Gneef a9F3 f0110 'never', f0285 grandma): closed happy eyes + red D smile; laugh = same, mouth wide open
  beam:      { eyes: { kind: 'closed' }, R: { dy: -4 }, m: ['D', 'D', 'D'], mo: { dx: 4, dy: -14, s: 0.8, h: 0.9 } },
  laugh:     { eyes: { kind: 'closed', s: 0.9 }, m: ['D', 'D', 'D'], mo: { dy: -10, s: 1.0, h: 1.5 } },
  // r24 from the face catalogue (renders\r24\gneef_face_catalogue.jpg; name in brackets = the catalogue cell)
  squeezeM:  { eyes: { kind: 'paren', dy: 26, brow: { tilt: 0.7, dy: 10, len: 0.55, w: 10, curve: 4 } }, m: ['m', 'm', 'm'], mo: { dy: -26, s: 1.0 } }, // r26: 1.6x arcs + small sad brows                                             // [squeeze/tired/squint_sad]
  gape:      { eyes: { s: 1.05 }, L: { s: 0.8, lid: { cut: 0.35, slope: 0.5 } }, R: { s: 1.15 }, m: ['W', 'W', 'W'], mo: { dx: -10, dy: -10, tilt: 0.06 } }, // [shock/aghast]
  pout:      { eyes: { s: 0.66 }, L: { brow: { tilt: -0.35, dy: 8, w: 13, len: 0.7 } }, R: { dy: 4 }, m: ['dot', 'dot', 'dot'], mo: { dx: -10, dy: -6 } }, // [pout]
  annoyed:   { eyes: { lid: { cut: 0.5, slope: 0.12 } }, L: { lid: { cut: 0.56, slope: -0.1 } }, m: ['frown', 'frown', 'frown'], mo: { dx: 10, s: 1.2, tilt: 0.06 } }, // [annoyed]
  fury:      { eyes: { kind: 'white', s: 1.15, pupil: { x: 0, y: 0.15, r: 10 }, lid: { cut: 0.32, slope: -0.55 } }, R: { lid: { cut: 0.36, slope: -0.6 } }, m: ['frown', 'frown', 'shout'], mo: { s: 1.45, dy: 6 } }, // [fury/angry_cry]
  terror:    { eyes: { kind: 'white', s: 1.25, pupil: { x: 0, y: 0, r: 6 }, bags: 0.4, brow: { tilt: 1.2, dy: -8, w: 16 } }, L: { s: 1.05, lid: { cut: 0.2, slope: -0.4 } }, R: { s: 1.4 }, m: ['teeth', 'teeth', 'teeth'], mo: { s: 1.15, dy: 10, tilt: 0.06 }, extra: { stress: 1.2 } }, // [terror/scream] r26: brows up, uneven eyes
  sweatFear: { eyes: { kind: 'white', s: 1.1, pupil: { x: 0, y: 0.35, r: 9 }, lid: { cut: 0.34, slope: 0.45 }, brow: { tilt: 1.1, dy: -4, w: 15 } }, L: { lid: { cut: 0.34, slope: -0.45 } }, m: ['D', 'D', 'D'], mo: { s: 0.62, h: 1.25, dy: 4, tilt: Math.PI } /* upside-down D (Gneef a9F3 15 s) */, extra: { sweat: true } }, // [sweat_fear] r26
  frownPlain:{ eyes: { s: 1.12, sy: 1.18 }, m: ['frown', 'frown', 'frown'], mo: { s: 1.45, dy: -22 } }, // [sad_old] r26: plain tall ovals, no brows
  frownBig:  { eyes: { s: 1.05 }, L: { lid: { cut: 0.22, slope: 0.35 } }, m: ['frown', 'frown', 'frown'], mo: { s: 1.55, dx: 6, dy: 6 } }, // [frown/worried/grumpy]
  Obig:      { eyes: { s: 1.12, sy: 1.15 }, m: ['o', 'o', 'o'], mo: { s: 1.6 } },                                                      // [O_big/gasp]
  elatedOld: { eyes: { s: 1.16, brow: { tilt: 0.25, dy: -14 } }, m: ['open', 'open', 'shout'], mo: { s: 1.55 } }, // r16-r18
  skeptical: { eyes: {}, R: { brow: { tilt: 0.1, dy: -16, curve: 18 } }, L: { lid: { cut: 0.4, slope: -0.15 }, brow: { tilt: -0.5, dy: 10 } }, m: ['flat', 'smirk', 'talk'], mo: { dx: -10, tilt: 0.1 } },
};

const cache = new Map();
export function faceTexture(emo, open = 0, opt = {}) {
  const key = [emo, open, opt.blink ? 1 : 0, opt.female ? 1 : 0, opt.lip || '', opt.look || 0, opt.stache ? 1 : 0].join('|');
  if (cache.has(key)) return cache.get(key);
  const c = canvas(FW, FH + FPAD), ctx = c.getContext('2d');
  const E = EMO[emo] || EMO.neutral, look = (opt.look || 0) * 16;
  ctx.translate(0, FPAD); ctx.translate(512, CY); ctx.scale(K, K); ctx.translate(-512, -CY);
  for (const side of [-1, 1]) {
    let o = { ...E.eyes, ...(side < 0 ? E.L : E.R), lash: opt.female, shift: look };
    if (opt.blink && (!o.kind || o.kind === 'solid' || o.kind === 'white')) o = { kind: 'shut', brow: o.brow };
    eye(ctx, side, o);
  }
  if (E.extra?.stress) stress(ctx, E.extra.stress);
  if (E.extra?.sweat) sweat(ctx);
  const dy = opt.stache ? 16 : 0;
  if (opt.stache) { ctx.save(); ctx.translate(0, MY - 462); /* stache centre ~70 px (unit size) above the mouth */ ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.moveTo(512 - 78, 418); ctx.quadraticCurveTo(512 - 40, 360, 512, 392); ctx.quadraticCurveTo(512 + 40, 360, 512 + 78, 418); ctx.quadraticCurveTo(512 + 40, 402, 512, 410); ctx.quadraticCurveTo(512 - 40, 402, 512 - 78, 418); ctx.fill(); ctx.restore(); }
  mouth(ctx, E.m[Math.max(0, Math.min(2, open))], { ...(E.mo || {}), dy: (E.mo?.dy || 0) + dy });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}
