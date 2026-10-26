// R6 Roblox-style character: bevelled parts with baked-shading clothing, rounded classic head, face decal patch,
// faceted glossy "blade" hair, hats, name tag. Pose is applied per frame by acting.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clothTexture, textCanvas, rng, shade } from './tex.js';
import { faceTexture } from './face.js';
import { HAIR, handHair } from './hairmesh.js';
import { PLATES, platesHair } from './hairplates.js';
import { mopHair } from './hairmop.js';
import { lpHair } from './hairlp.js';
import { shellHair } from './hairshell.js';
import { instanceAsset } from './assets.js';
import { sdfHair } from './hairsdf.js';

// Head: the classic R6 drum (R 0.62, H 1.22, corners 0.3). r10 tried a rounder, wider "blob" head (R 0.64, bottom
// corner 0.44); Yami judged it too big and weird, so it is back to the r9 shape. The face patch stays a lathe of the
// head profile (identical to the old cylinder patch on this shape).
const HEAD_R = 0.62, HEAD_H = 1.22, HEAD_CT = 0.3, HEAD_CB = 0.3, HEAD_BARREL = 0;
function headProfile(y) { // head radius at height y (head-local, -H/2..H/2)
  const yb = -HEAD_H / 2 + HEAD_CB, yt = HEAD_H / 2 - HEAD_CT;
  if (y < yb) { const d = Math.min(1, (yb - y) / HEAD_CB); return HEAD_R - HEAD_CB + Math.sqrt(1 - d * d) * HEAD_CB; }
  if (y > yt) { const d = Math.min(1, (y - yt) / HEAD_CT); return HEAD_R - HEAD_CT + Math.sqrt(1 - d * d) * HEAD_CT; }
  return HEAD_R + HEAD_BARREL * Math.sin(Math.PI * (y - yb) / (yt - yb));
}
function headGeometry() {
  const pts = [], H = HEAD_H, yb = -H / 2 + HEAD_CB, yt = H / 2 - HEAD_CT;
  pts.push(new THREE.Vector2(0, -H / 2));
  for (let i = 1; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - HEAD_CB + Math.cos(a) * HEAD_CB, yb + Math.sin(a) * HEAD_CB)); }
  for (let i = 1; i < 8; i++) { const y = yb + (yt - yb) * i / 8; pts.push(new THREE.Vector2(headProfile(y), y)); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - HEAD_CT + Math.cos(a) * HEAD_CT, yt + Math.sin(a) * HEAD_CT)); }
  pts.push(new THREE.Vector2(0, H / 2));
  const g = new THREE.LatheGeometry(pts, 64); g.computeVertexNormals(); return g;
}
const HEADGEO = headGeometry();
// face patch: y -0.36..0.32 (the 0.68 height the decal canvas was drawn for), +-56 degrees round the front
const FACEGEO = (() => {
  // r19: top raised 0.32 -> 0.45 (onto the curved corner) so high brows don't clip; face.js pads its canvas to match
  const pts = []; for (let i = 0; i <= 30; i++) { const y = -0.36 + 0.81 * i / 30; pts.push(new THREE.Vector2(Math.max(headProfile(y), y > 0.25 ? 0 : HEAD_R) + 0.004, y)); }
  return new THREE.LatheGeometry(pts, 48, -Math.PI / 3.2, 2 * Math.PI / 3.2);
})();

function partMats(spec, part, side) {
  // BoxGeometry group order: +x, -x, +y, -y, +z(front), -z(back)
  const faces = ['right', 'left', 'top', 'bottom', 'front', 'back'];
  return faces.map(f => new THREE.MeshStandardMaterial({ map: clothTexture(spec, part, f, side), roughness: 0.82, metalness: 0 }));
}
function part(w, h, d, mats) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.07), mats);
  m.castShadow = m.receiveShadow = true; return m;
}

// ---------- hair ----------
// Locks follow a "hair surface" around the head (dome on top, cylinder below the equator so tips never cut into
// the face/head), from a root (th0,ph0) to a tip (th1,ph1). Cross-section is a chunky triangle (ridge outward),
// flat-shaded so it reads like Roblox catalog low-poly hair with glossy facets.
// r9 (Gneef shot 2 close-up): catalogue hair is a CHUNKY mass ~1.3x the head's width with ~0.3 studs of volume on top,
// equator at the brow, and below that it tucks in toward the head so fringe/side tips hug the face.
const HS = { a: 0.8, b: 0.62, y: 0.22 }; // crown ~0.23 above the head top: hair ~45% of head+hair height (Gneef)
const D = Math.PI / 180;
function hairSurf(th, ph, off) {
  const rh = (ph >= 0 ? HS.a * Math.cos(ph) : HS.a - 0.13 * Math.min(1, -ph / 0.5)) + off, y = HS.y + Math.sin(Math.max(ph, -1.2)) * HS.b + (ph >= 0 ? Math.sin(ph) * off : 0);
  return new THREE.Vector3(Math.sin(th) * rh, y, Math.cos(th) * rh);
}
// r9 reboot (Gneef hero close-ups): locks are wide, THIN, curved ribbons, not tubes. wave = S-bend across the lock's
// path in degrees of theta, curl = outward flick of the tip (studs), shape: wide just after the root, sharp tip.
function lockGeo({ th0, ph0, th1, ph1, w = 0.16, lift = 0.08, bulge = 0.05, thick = 0.55, segs = 12, root = 0, wave = 0, curl = 0, surf = hairSurf }) {
  const P = [], N = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs, th = (th0 + (th1 - th0) * s + wave * Math.sin(Math.PI * 1.5 * s)) * D, ph = (ph0 + (ph1 - ph0) * s) * D;
    const off = root + bulge * Math.sin(Math.PI * Math.min(1, s * 1.3)) + lift * s * s * s + curl * Math.pow(Math.max(0, (s - 0.6) / 0.4), 2);
    P.push(surf(th, ph, off));
    const n = surf(th, ph, off + 0.05).sub(P[i]).normalize(); N.push(n);
  }
  // lens-shaped cross-section (6 verts), indexed so normals are smooth like catalog hair
  const pos = [], idx = [], K = 6;
  for (let i = 0; i <= segs; i++) {
    const s = i / segs, T = (i < segs ? P[i + 1].clone().sub(P[i]) : P[i].clone().sub(P[i - 1])).normalize();
    const S = new THREE.Vector3().crossVectors(T, N[i]).normalize();
    const taper = (1 - Math.pow(s, 1.5)) * (0.78 + 0.22 * Math.sin(Math.PI * Math.min(1, s * 2.2))) + 0.001;
    const ww = w * taper, tt = w * thick * taper;
    for (let k = 0; k < K; k++) {
      const an = k / K * Math.PI * 2, sn = Math.sin(an);
      pos.push(...P[i].clone().addScaledVector(S, Math.cos(an) * ww).addScaledVector(N[i], sn > 0 ? sn * tt : sn * tt * 0.3).toArray());
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < K; k++) {
    const a = i * K + k, b2 = i * K + (k + 1) % K, c = a + K, d = b2 + K;
    idx.push(a, c, b2, b2, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

// Styles: lists of locks in degrees. theta 0 = face front (+z), +theta = character's left (screen right from the front).
function styleLocks(style, seed) {
  const r = rng(seed), L = [], j = a => (r() - 0.5) * a;
  // fan: n locks with roots spread th0..th1 at ph0, tips shifted by dth, ending at ph1
  const fan = (n, a0, a1, ph0, ph1, o = {}) => { for (let i = 0; i < n; i++) { const th = a0 + (a1 - a0) * (n === 1 ? 0.5 : i / (n - 1)) + j(o.jit ?? 6);
    L.push({ th0: th, ph0: ph0 + j(6), th1: th + (o.dth || 0) + j(8), ph1: ph1 + j(o.jph ?? 8), w: (o.w || 0.17) * (1 + j(0.25)), lift: (o.lift ?? 0.08) * (1 + j(0.6)), bulge: o.bulge ?? 0.05, thick: o.thick ?? 0.55,
      wave: (o.wave ?? 5) * (1 + j(0.6)) * (r() < 0.5 ? -1 : 1), curl: (o.curl ?? 0) * (1 + j(0.5)) }); } };
  if (style === 'swept' || style === 'messy' || style === 'sweptPart') {
    // Gneef's hero, rebuilt from his close-ups (r9): layered wide flat ribbons that wave along their length.
    // theta: 0 = face, + = character's left (screen right). Draw order matters little; layers overlap like shingles.
    // sweptPart (r11, a small step toward his side part): fringe roots gathered toward a part at ~+50 deg and swept
    // further across, two short locks falling the other way from the part, all locks ~15% thinner.
    const m = style === 'messy' ? 1.4 : 1, P = style === 'sweptPart', tk = P ? 0.85 : 1;
    // fewer, bigger, solid locks (thin ribbons read as paper shards); fringe tips reach the eye tops
    fan(5, 115, 245, 52, -42, { w: 0.46, lift: 0.08, bulge: 0.05, thick: 0.45 * tk, wave: 6, curl: 0.1 });             // back, to the nape, tips flicked
    fan(3, 60, 104, 50, -46, { w: 0.4, lift: 0.06, bulge: 0.05, thick: 0.45 * tk, dth: 16, wave: 7, curl: 0.2 * m });   // screen-right side: past the ear, flaring out
    fan(2, -104, -66, 50, -34, { w: 0.4, lift: 0.06, bulge: 0.05, thick: 0.45 * tk, dth: -14, wave: 7, curl: 0.18 * m }); // screen-left side: to the cheek, flaring
    if (P) {
      fan(6, -30, 46, 70, -15, { w: 0.42, lift: -0.04, bulge: 0.08, thick: 0.4 * tk, dth: -44, wave: 8, jph: 5 });      // fringe from the part, swept to screen-left
      fan(2, 54, 72, 58, -8, { w: 0.34, lift: -0.02, bulge: 0.06, thick: 0.38 * tk, dth: 18, wave: 6, jph: 4 });       // parted side: short locks falling away to screen-right (start below the crown so they don't read as debris on top)
    } else fan(7, -48, 56, 66, -15, { w: 0.42, lift: -0.04, bulge: 0.08, thick: 0.4, dth: -34, wave: 8, jph: 5 });    // fringe: dense big blades sweeping to screen-left, tips at the eye tops
    fan(1, -18, -18, 60, -25, { w: 0.44, lift: -0.03, bulge: 0.07, thick: 0.4 * tk, dth: -40, wave: 6 });               // longest fringe blade, over a third of the screen-left eye
    fan(2, P ? 32 : 20, 60, 86, 30, { w: 0.42, lift: 0.14 * m, bulge: 0.04, thick: 0.45 * tk, dth: -105, wave: 3, jit: 6 }); // crown "flames": laid across the top, tips out past the left
    fan(2, 116, 150, 72, 64, { w: 0.26, lift: 0.34, bulge: 0.0, thick: 0.4 * tk, dth: 12, wave: 3 });                    // two tufts kicking up at the top back
  } else if (style === 'short') {
    fan(12, 90, 270, 75, -15, { w: 0.2, lift: 0.03, bulge: 0.03 });
    fan(4, 50, 90, 70, -5, { w: 0.18, lift: 0.03, bulge: 0.03 }); fan(4, -90, -50, 70, -5, { w: 0.18, lift: 0.03, bulge: 0.03 });
    fan(7, -45, 45, 80, 30, { w: 0.17, lift: 0.04, bulge: 0.05, dth: 10 });
    fan(8, 0, 330, 90, 60, { w: 0.2, lift: 0.04, jit: 20 });
  } else if (style === 'long' || style === 'pigtails' || style === 'buns' || style === 'ponytail') {
    const lo = style === 'long' ? -95 : -35;
    fan(14, 75, 285, 72, lo, { w: 0.2, lift: 0.1, bulge: 0.05 });
    fan(3, -78, -55, 64, lo, { w: 0.17, lift: 0.08 }); fan(3, 55, 78, 64, lo, { w: 0.17, lift: 0.08 });
    fan(7, -48, 48, 80, 18, { w: 0.15, lift: 0.04, bulge: 0.07, dth: 8 });
    fan(8, 0, 330, 90, 60, { w: 0.2, lift: 0.04, jit: 20 });
  } else if (style === 'slick') {
    fan(12, 80, 280, 80, -20, { w: 0.2, lift: 0.02, bulge: 0.02, thick: 0.35 });
    fan(8, -75, 75, 40, 85, { w: 0.18, lift: -0.02, bulge: 0.05, thick: 0.35 });
    fan(2, -40, -20, 70, 10, { w: 0.13, lift: 0.04, dth: -20 });
  } else if (style === 'curly') {
    for (let i = 0; i < 40; i++) { const th = r() * 360, ph = -10 + r() * 95; if (Math.abs(((th + 180) % 360) - 180) < 55 && ph < 40) continue; L.push({ th0: th, ph0: ph, th1: th + 25, ph1: ph - 18, w: 0.16, lift: 0.16, bulge: 0.08, thick: 0.9 }); }
  }
  return L;
}

// ---------- shell hair (r10) ----------
// Gneef's hero across six videos (refs/ref_hero_sheet.jpg): the hair is THIN and PLAIN, one smooth shell hugging the
// skull (~1.1x the head's width, ~0.1 stud on top) like a catalogue hair mesh. A side part on the character's left
// (screen right) sends the hair across the top and forehead toward screen-left. The detail is in the cut bottom
// edge: pointed fringe tips skewed to one side at the eye tops, tips over the ears and at the nape. Faint flow
// grooves bend away from the part and end in the tips, plus two or three small tufts at the crown/back.
const SH = { a: 0.7, b: 0.54, y: 0.2 }; // clears the rounder r10 head everywhere by >= 0.03
function shellSurf(th, ph, off) { // th, ph in radians
  const lo = ph < 0, r = (lo ? SH.a - 0.03 * Math.min(1, -ph / 0.6) : SH.a * Math.cos(ph)) + off;
  const y = SH.y + Math.sin(Math.max(ph, -1.2)) * SH.b + (lo ? 0 : Math.sin(ph) * off);
  return new THREE.Vector3(Math.sin(th) * r, y, Math.cos(th) * r);
}
const lerpKeys = (keys, x) => { for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) { const [x0, y0] = keys[i - 1], [x1, y1] = keys[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return keys[keys.length - 1][1]; };
const sstep = (e0, e1, x) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
// edge: hairline latitude (deg) by |theta| (0 = face, 180 = nape); part: theta of the parting (deg) or null;
// sweep: how far the flow lines bend (deg) from crown to tip, sweepPart on the far side of the part;
// period/amp: tip spacing and depth (deg) front -> back; skew: where the point sits in each tip (<0.5 = to screen-left)
// The shell is the scalp layer only; its edge sits a little ABOVE where the flaps end, so the flaps make the tips.
// (r10 shell experiment for the hero, kept under 'sweptShell'; the hero is back on the r9 ribbon-lock 'swept')
const SHELL = {
  sweptShell: { edge: [[0, -12], [40, -14], [62, -28], [110, -34], [150, -52], [180, -56]], part: 48, sweep: 35, sweepPart: -20, period: [17, 24], amp: [4, 3], skew: 0.28, groove: 0.008 },
  short: { edge: [[0, -2], [50, -8], [70, -30], [110, -36], [180, -55]], part: null, sweep: 10, sweepPart: 10, period: [15, 18], amp: [6, 5], skew: 0.5, groove: 0.012 },
};
// Hair FLAPS: thin pointed cards laid on the shell along the flow from the part, overlapping like shingles, each
// tip a little free of the surface. [th0, ph0, th1, ph1, halfWidth, curl] in degrees / studs; theta 0 = face,
// + = character's left (screen right). This list is the hero's cut (Gneef ref_hero_sheet + shot 2 close-ups).
const FLAPS = {
  swept: [
    // fringe: from the part (theta ~48) sweeping to screen-left, tips at the eye tops, longest over the left eye.
    // FEW BROAD flaps: each one reads as a single flat plane
    [62, 58, 40, -12, 0.2, 0], [46, 64, 8, -24, 0.3, 0], [24, 68, -22, -32, 0.3, 0], [2, 70, -50, -18, 0.26, 0.03],
    // parted side (screen right): shorter flaps falling away from the part, flicking out
    [60, 60, 86, -32, 0.24, 0.06], [86, 48, 112, -44, 0.22, 0.07],
    // screen-left side: over the ear to the cheek, tips flaring
    [-46, 68, -84, -40, 0.26, 0.06], [-80, 56, -112, -50, 0.24, 0.08],
    // back: crown to nape
    [132, 74, 140, -60, 0.28, 0.05], [168, 76, 172, -68, 0.3, 0.04], [206, 76, 200, -64, 0.28, 0.05], [-118, 70, -134, -58, 0.26, 0.06],
    // crown layer: across the top from the part, so the sweep reads from above too
    [80, 82, 14, 44, 0.28, 0], [-24, 84, -76, 48, 0.26, 0],
    // spikes that stand OUT of the silhouette (7th value = tip lift): two flicking out past the upper left of the
    // fringe, one flaring off the parted side, one at the back
    [20, 80, -70, 26, 0.15, 0, 0.2], [0, 82, -88, 34, 0.13, 0, 0.24], [84, 62, 116, -6, 0.14, 0, 0.16], [200, 70, 214, -20, 0.15, 0, 0.14],
  ],
};
function shellGeo(style, seed) {
  // low-poly on purpose (r10): catalogue hair is a few big flat-shaded planes, a fine grid read as straw
  const S = SHELL[style], M = 72, T = 9, pos = [], idx = [], phase = rng(seed)() * 10;
  for (let i = 1; i <= T; i++) {
    const t = i / T;
    for (let k = 0; k < M; k++) {
      const thd = -180 + 360 * k / M, a = Math.abs(thd);
      const sw = S.part != null && thd > S.part ? S.sweepPart : S.sweep;
      const P = S.period[0] + (S.period[1] - S.period[0]) * a / 180, A = S.amp[0] + (S.amp[1] - S.amp[0]) * a / 180;
      const v = (thd - sw * (1 - t) - phase) / P, u = v - Math.floor(v);
      const drop = u < S.skew ? u / S.skew : (1 - u) / (1 - S.skew); // 1 at each tip's point
      let edge = lerpKeys(S.edge, a); if (S.part != null && thd > 50 && thd < 130) edge *= 0.86; // parted side a bit shorter
      edge -= A * drop;
      const ph = 90 - (90 - edge) * t;
      let off = 0.012 + S.groove * Math.sqrt(Math.max(0, Math.sin(Math.PI * u))) * sstep(0.15, 0.5, t) + 0.035 * Math.pow(t, 4) * drop;
      if (S.part != null) off -= 0.03 * Math.exp(-(((thd - S.part) / 6) ** 2)) * (1 - sstep(0.35, 0.65, t));
      pos.push(...shellSurf(thd * D, ph * D, off).toArray());
    }
  }
  const top = pos.length / 3; pos.push(...shellSurf(0, Math.PI / 2, 0.012).toArray());
  for (let i = 0; i < T - 1; i++) for (let k = 0; k < M; k++) {
    const a = i * M + k, b = i * M + (k + 1) % M, c = a + M, d = b + M;
    idx.push(a, c, b, b, c, d);
  }
  for (let k = 0; k < M; k++) idx.push(top, k, (k + 1) % M);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (style === 'sweptShell') { // flaps + small tufts (two kicking up at the back of the crown, one at the parting)
    const rr = rng(seed + 11), jt = (a) => (rr() - 0.5) * a;
    // few segments: flaps are angular planes with creases, like the catalogue mesh (flat-shaded material below)
    const flaps = FLAPS.swept.map(([th0, ph0, th1, ph1, w, curl, lift = 0.03]) => lockGeo({
      th0: th0 + jt(4), ph0, th1: th1 + jt(4), ph1: ph1 + jt(3), w: w * (1 + jt(0.15)), lift, bulge: 0.015, thick: 0.3,
      root: 0.022, wave: 4 * (rr() < 0.5 ? -1 : 1), curl, segs: 5, surf: shellSurf }));
    const tufts = [
      { th0: 150, ph0: 66, th1: 166, ph1: 84, w: 0.2, lift: 0.26, bulge: 0, thick: 0.4, surf: shellSurf },
      { th0: 122, ph0: 60, th1: 132, ph1: 76, w: 0.17, lift: 0.2, bulge: 0, thick: 0.4, surf: shellSurf },
      { th0: 44, ph0: 66, th1: 30, ph1: 84, w: 0.15, lift: 0.14, bulge: 0, thick: 0.4, surf: shellSurf },
    ].map(lockGeo);
    return mergeGeometries([g, ...flaps, ...tufts]);
  }
  return g;
}

const hairGeoCache = new Map();
export function makeHair(style, color, seed = 5, params = null) { // r29: params = per-section shape controls (hairshell.js)
  const grp = new THREE.Group();
  if (style === 'bald' || !style) return grp;
  const key = style + seed;
  let geo = hairGeoCache.get(key);
  if (style.startsWith('sdf:')) { grp.add(sdfHair(style.slice(4), color)); return grp; } // r28 sculpted SDF hair (hairsdf.js)
  if (style.startsWith('asset:')) return instanceAsset(style.slice(6), color); // r25 GLB from assets/manifest.json (preloaded in boot)
  if (style.startsWith('sh:')) { grp.add(shellHair(style.slice(3), color, seed, params)); return grp; } // r23 smooth shell + tips only on the rim (hairshell.js)
  if (style.startsWith('lp:')) { grp.add(lpHair(style.slice(3), color, seed)); return grp; } // r19 low-poly fused clumps (hairlp.js)
  if (style.startsWith('mop:')) { grp.add(mopHair(style.slice(4), color, seed)); return grp; } // r16 layered flat plates (hairmop.js)
  if (style.startsWith('plates:')) { grp.add(platesHair(style.slice(7), color)); return grp; } // r14 catalogue plates (hairplates.js)
  if (HAIR[style]) { grp.add(handHair(style, color)); return grp; } // r10 hand-modelled styles (hairmesh.js)
  if (SHELL[style]) { // r10 shell hair: one smooth thin mesh, no caps or skirts
    if (!geo) { geo = shellGeo(style, seed); hairGeoCache.set(key, geo); }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide, flatShading: true }));
    m.castShadow = true; m.receiveShadow = true; grp.add(m);
    return grp;
  }
  // r9: locks ~30% wider so neighbours overlap (no scalp showing between them, as in r8)
  const wk = style === 'swept' || style === 'messy' || style === 'sweptPart' ? 1 : 1.3; // the rebuilt swept styles set widths directly
  if (!geo) { geo = mergeGeometries(styleLocks(style, seed).map((l) => lockGeo({ ...l, w: l.w * wk }))); geo.computeVertexNormals(); hairGeoCache.set(key, geo); }
  // smooth soft shading with a gentle sheen; the layers' overlaps and self-shadow give the darker crevices (Gneef close-ups)
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.0 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
  // low-poly volume under the locks: dome down to the brow, a skirt round the back/sides to the nape, and a short
  // fringe band across the forehead so the jagged lock tips hang from solid hair, never from bare scalp
  const capMat = mat;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
  cap.scale.set(HS.a - 0.015, HS.b - 0.015, HS.a - 0.015); cap.position.y = HS.y; cap.castShadow = true; cap.receiveShadow = true; grp.add(cap);
  // skirt stops above the lock tips (r9) so the nape line is jagged points, not a straight cut
  const back = new THREE.Mesh(new THREE.CylinderGeometry(HS.a - 0.015, HS.a - 0.11, 0.42, 32, 1, true, Math.PI * 0.42, Math.PI * 1.16), capMat);
  back.position.y = HS.y - 0.21; back.castShadow = true; grp.add(back);
  // no separate forehead band for the swept style: it showed as a flat ledge; its dense fringe covers the forehead
  if (style !== 'swept' && style !== 'messy' && style !== 'sweptPart') {
    const fringe = new THREE.Mesh(new THREE.CylinderGeometry(HS.a - 0.015, HS.a - 0.06, 0.14, 28, 1, true, -Math.PI * 0.42, Math.PI * 0.84), capMat);
    fringe.position.y = HS.y - 0.07; grp.add(fringe);
  }
  if (style === 'buns' || style === 'pigtails') {
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(style === 'buns' ? new THREE.IcosahedronGeometry(0.32, 1) : new THREE.ConeGeometry(0.2, 0.9, 6), mat);
      b.position.set(s * 0.62, style === 'buns' ? 0.55 : -0.1, -0.15); if (style === 'pigtails') b.rotation.z = s * 2.6;
      b.castShadow = true; grp.add(b);
    }
  }
  if (style === 'ponytail') { const b = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 6), mat); b.position.set(0, 0.0, -0.8); b.rotation.x = -2.6; b.castShadow = true; grp.add(b); }
  return grp;
}

// ---------- hats / accessories ----------
function makeHat(kind, color, band) {
  const g = new THREE.Group(), mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const add = (geo, m, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); o.castShadow = true; g.add(o); return o; };
  if (kind === 'police') {
    add(new THREE.CylinderGeometry(0.74, 0.7, 0.32, 32), mat(color || '#1d2f6b'), 0.62);
    add(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 32), mat('#121a33'), 0.44);
    const v = add(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), mat('#0d0d12'), 0.4, 0.28); v.rotation.x = 0.25;
    add(new THREE.BoxGeometry(0.2, 0.2, 0.04), mat('#e8c656'), 0.56, 0.72);
  } else if (kind === 'frog') {
    const m = mat('#3fae49');
    add(new THREE.SphereGeometry(0.86, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), m, 0.05);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 14), m); e.position.set(s * 0.36, 0.78, 0.35); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), mat('#ffffff')); p.position.set(s * 0.38, 0.84, 0.52); g.add(p); const q = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), mat('#111')); q.position.set(s * 0.38, 0.86, 0.64); g.add(q); }
  } else if (kind === 'beanie') {
    add(new THREE.SphereGeometry(0.74, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(color || '#2b5fa8'), 0.18);
    add(new THREE.CylinderGeometry(0.76, 0.76, 0.22, 28), mat(band || shade(color || '#2b5fa8', -0.08)), 0.22);
  } else if (kind === 'cap') {
    add(new THREE.SphereGeometry(0.7, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(color || '#c0302a'), 0.22);
    const b = add(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 24, 1, false, -Math.PI / 2.2, Math.PI / 1.1), mat(color || '#c0302a'), 0.24, 0.35);
  } else if (kind === 'tophat') {
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 28), mat('#16161a'), 1.0);
    add(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 28), mat('#16161a'), 0.56);
  }
  return g;
}

export function makeProp(kind) {
  const g = new THREE.Group(), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
  if (kind === 'hotdog') {
    const bun = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.32, 1.7, 3, 0.14), M('#e2a24c')); g.add(bun);
    const dog = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.6, 4, 10), M('#c2432c', { roughness: 0.4 })); dog.rotation.x = Math.PI / 2; dog.position.y = 0.17; g.add(dog);
    const mus = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.4), M('#f2d026')); mus.position.y = 0.33; g.add(mus);
  } else if (kind === 'bag') {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.0, 0.5, 3, 0.12), M('#8a5a2c')); b.position.y = -0.4; g.add(b);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

let CS = null;
function contactShadow() {
  if (!CS) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); CS = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ map: CS, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m;
}

function nameTag(text) {
  const c = textCanvas(text, { size: 72, font: 'Tag', shadow: 'rgba(0,0,0,0.6)', stroke: 'rgba(0,0,0,0.45)', sw: 6 });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // colour 0.84 keeps the white text under the bloom threshold: Gneef's tags are crisp, not glowing (r9)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, color: new THREE.Color(0.84, 0.84, 0.84) }));
  s.userData.tag = c.width / c.height; s.renderOrder = 10; return s;
}

// ---------- character ----------
export function makeCharacter(spec) {
  const root = new THREE.Group(); root.name = spec.name || 'char';
  const skin = spec.skin || '#f3b27a';
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.62 });
  const hips = new THREE.Group(); hips.position.y = 2; root.add(hips);
  const torsoPivot = new THREE.Group(); hips.add(torsoPivot);
  const torso = part(2, 2, 1, partMats(spec, 'torso', 0)); torso.position.y = 1; torsoPivot.add(torso);
  const neck = new THREE.Group(); neck.position.y = 2; torsoPivot.add(neck);
  const head = new THREE.Group(); head.position.y = HEAD_H / 2 - 0.02; neck.add(head);
  const headMesh = new THREE.Mesh(HEADGEO, skinMat); headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const faceMesh = new THREE.Mesh(FACEGEO, faceMat); faceMesh.renderOrder = 2; head.add(faceMesh);
  // r25: Roblox-named attachment sockets (empty Object3Ds) so imported accessories follow the animation. Head space
  // origin = head centre; HairAttachment/HatAttachment sit on the top of the head like Roblox's.
  const att = {}, sock = (name, parent, x, y, z) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); att[name] = o; return o; };
  sock('HairAttachment', head, 0, HEAD_H / 2, 0); sock('HatAttachment', head, 0, HEAD_H / 2, 0);
  sock('FaceFrontAttachment', head, 0, 0, HEAD_R); sock('FaceCenterAttachment', head, 0, 0, 0);
  sock('NeckAttachment', torsoPivot, 0, 2, 0); sock('BodyFrontAttachment', torsoPivot, 0, 1, 0.5); sock('BodyBackAttachment', torsoPivot, 0, 1, -0.5);
  sock('WaistCenterAttachment', hips, 0, 0, 0);
  if (spec.hair) { const h = makeHair(spec.hair, spec.hairColor || '#ec6a10', spec.hairSeed || 5, spec.hairParams); if (spec.hairScale) h.scale.set(...spec.hairScale); (att[h.userData.attachment] || head).add(h); }
  for (const a of spec.accessories || []) { const o = instanceAsset(a.asset, a.color); (att[o.userData.attachment] || head).add(o); } // r25 cast.js accessories
  if (spec.hat) { const h = makeHat(spec.hat, spec.hatColor, spec.hatBand); head.add(h); }
  if (spec.beard) { const b = new THREE.Mesh(new THREE.CylinderGeometry(HEAD_R + 0.04, HEAD_R - 0.05, 0.5, 32, 1, true, -Math.PI / 1.8, Math.PI / 0.9), new THREE.MeshStandardMaterial({ color: spec.beard, roughness: 0.8, flatShading: true, side: THREE.DoubleSide })); b.position.y = -0.38; head.add(b); }

  const limb = (x, y, w, h, partName, side, off) => {
    const pv = new THREE.Group(); pv.position.set(x, y, 0);
    const m = part(w, h, 1, partMats(spec, partName, side)); m.position.y = off; pv.add(m); return pv;
  };
  const armR = limb(-1.5, 1.5, 1, 2, 'arm', 0, -0.5), armL = limb(1.5, 1.5, 1, 2, 'arm', 1, -0.5);
  torsoPivot.add(armR, armL);
  sock('RightShoulderAttachment', armR, 0, 0, 0); sock('LeftShoulderAttachment', armL, 0, 0, 0); // r25 (shoulder pivots)
  sock('RightGripAttachment', armR, 0, -1.5, 0); sock('LeftGripAttachment', armL, 0, -1.5, 0); // hand end of the 2-stud arm
  const legR = limb(-0.5, 0, 1, 2, 'leg', 0, -1), legL = limb(0.5, 0, 1, 2, 'leg', 1, -1);
  hips.add(legR, legL);
  // held prop lies HORIZONTAL across the front when the arm is raised forward ~86 deg (pose 'hold'): its long axis
  // runs along the arm's x (sideways), its top faces the arm's +z, which points up in that pose (Gneef 2a, r12)
  if (spec.hold) {
    const prop = makeProp(spec.hold); prop.position.set(-0.2, -1.8, 0.3);
    prop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    armR.add(prop);
  }
  // Gneef's tags float ~2-2.5 studs above the top of the head (shots 1/3/7/8, r9), not just above the hair
  if (spec.tag) { const t = nameTag(spec.tag); t.position.y = 2.85 + (spec.hat === 'tophat' ? 0.6 : 0); head.add(t); }

  if (spec.ring) {
    const rm = new THREE.MeshBasicMaterial({ color: '#e5cf3a', transparent: true, opacity: 0.95, depthWrite: false });
    for (const [r0, r1] of [[1.52, 1.6], [1.36, 1.4]]) { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 72), rm); r.rotation.x = -Math.PI / 2; r.position.y = 0.04; root.add(r); }
  }
  // contact shadow: main.js drops it onto whatever surface is under the character every frame (raycast), so a
  // jumping character's shadow stays on the ground and shrinks/fades with height instead of flying with him
  const cs = contactShadow(); cs.userData.contact = true; root.add(cs);
  const ch = { root, hips, torsoPivot, neck, head, armR, armL, legR, legL, faceMat, spec, att, emo: 'neutral', open: 0, blink: false, look: 0 };
  ch.setFace = (emo, open = 0, blink = false, look = 0) => {
    faceMat.map = faceTexture(emo, open, { blink, female: spec.female, lip: spec.lip, look, stache: spec.stache });
    faceMat.needsUpdate = true;
  };
  ch.setFace('neutral');
  return ch;
}

// pose: angles in radians. { hipY, hipX, torsoX, torsoY, torsoZ, headX, headY, headZ, armR:[x,z], armL:[x,z], legR, legL, bob }
export function applyPose(ch, p) {
  ch.hips.position.y = 2 + (p.bob || 0);
  ch.hips.rotation.set(p.hipX || 0, p.hipY || 0, p.hipZ || 0);
  ch.torsoPivot.rotation.set(p.torsoX || 0, p.torsoY || 0, p.torsoZ || 0);
  ch.neck.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
  const ar = p.armR || [0, 0], al = p.armL || [0, 0];
  ch.armR.rotation.set(ar[0], ar[2] || 0, -(ar[1] || 0));
  ch.armL.rotation.set(al[0], al[2] || 0, al[1] || 0);
  ch.legR.rotation.set(p.legR || 0, 0, p.legRz || 0); ch.legL.rotation.set(p.legL || 0, 0, p.legLz || 0);
}
