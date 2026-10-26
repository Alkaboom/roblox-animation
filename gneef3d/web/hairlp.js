// r19 low-poly hair system ('lp:<style>[+<style>...]'), pure code, generated procedurally (Yami 26 Oct: freeze the
// r18 hairmop.js hair as a fallback and start a new system that reads like a Roblox catalogue mesh).
//
// Rules (also in STYLE.md "Hair (r19 low-poly)"):
//   - ONE solid fused mass per hairdo: a low-poly SHELL hugging the head (few facets) + 8-12 big chunky CLUMPS that
//     grow out of it. Clumps are solid wedges (real thickness, 3 segments, one sharp tip), never thin plates/ribbons.
//   - Flat shading in 3 tones (toon ramp: shade / mid / light), no gradients, no self-shadow, no shadow on the face.
//   - Every style is DATA: shell coverage + clump generators (fringe, ring, list) + extras (bun, tail). Facial hair
//     (stache, beard) uses the same clumps on the lower face. Styles combine with '+', e.g. 'lp:old+stache'.
// Head space: origin = head centre, top y 0.61, radius 0.62, +z = face, +x = the character's left (screen right).
// Polar map (from hairmop.js): th deg (0 = face), u = arclength from the top centre (top 0..0.32, corner ..0.79, side
// wall below: y = 0.31 - (u - 0.79)). Landmarks on the face (th 0): eye tops u ~0.86, eyes u ~0.98, mouth u ~1.3.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { surf } from './hairmop.js';

const D = Math.PI / 180, lerp = (a, b, s) => a + (b - a) * s;
function nrm(th, u) { const e = 0.01, a = surf(th, u - e), b = surf(th, u + e), c = surf(th + 1, u); // outward normal from the surface
  const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); return n.dot(surf(th, u)) < 0 ? n.negate() : n; }
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }
function geo(pos) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; } // non-indexed = flat facets

// SHELL: a coarse grid over the polar map (M around x T down) to a hairline edge(th), offset `off` (+ `top` at the crown)
function shell({ edge = [0.7, 1.0, 1.25], off = 0.07, top = 0.08, M = 12, T = 4, from = -180, to = 180, u0 = 0 }) { // u0 > 0: a band (beard)
  const pts = [], E = (th) => { const a = Math.abs(th); return a < 40 ? edge[0] : a < 100 ? lerp(edge[0], edge[1], (a - 40) / 60) : lerp(edge[1], edge[2], (a - 100) / 80); };
  for (let i = 0; i <= T; i++) { const row = []; for (let k = 0; k <= M; k++) { const th = lerp(from, to, k / M), u = Math.max(0.001, lerp(u0, E(th), i / T));
    row.push(surf(th, u, off + top * Math.cos(Math.min(1, u / 0.9) * Math.PI / 2))); } pts.push(row); }
  const pos = [], q = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < T; i++) for (let k = 0; k < M; k++) { const a = pts[i][k], b = pts[i][k + 1], c = pts[i + 1][k], d = pts[i + 1][k + 1];
    if (i > 0 || u0 > 0) q(a, c, b); q(b, c, d); } // row 0 is the crown point (unless it's a band)
  return geo(pos);
}

// CLUMP: a solid wedge from root (th0,u0) to tip (th1,u1) along a straight polar-map path, `off` above the head,
// rising `flare` studs at the tip (fp = how late). Cross-section = a fat diamond `w` wide, `t` thick; 3 segments.
function clump({ th0, u0, th1, u1, off = 0.1, flare = 0.1, fp = 1.6, w = 0.45, t = 0.12, taper = 1.3, twist = 0, segs = 3 }) {
  const X0 = u0 * Math.sin(th0 * D), Z0 = u0 * Math.cos(th0 * D), X1 = u1 * Math.sin(th1 * D), Z1 = u1 * Math.cos(th1 * D);
  const P = [], N = [];
  for (let i = 0; i <= segs; i++) { const s = i / segs, X = lerp(X0, X1, s), Z = lerp(Z0, Z1, s), u = Math.max(0.001, Math.hypot(X, Z)), th = Math.atan2(X, Z) / D;
    P.push(surf(th, u, off + flare * Math.pow(s, fp))); N.push(nrm(th, u)); }
  const rings = [];
  for (let i = 0; i < segs; i++) {
    const T = P[i + 1].clone().sub(P[i]).normalize(), S = new THREE.Vector3().crossVectors(T, N[i]).normalize(), Nn = new THREE.Vector3().crossVectors(S, T).normalize();
    const s = i / segs, ww = w * (1 - Math.pow(s, taper) * 0.85) / 2, tt = t * (1 - s * 0.6), tw = twist * s;
    const Sx = S.clone().multiplyScalar(Math.cos(tw)).addScaledVector(Nn, Math.sin(tw)), Nx = Nn.clone().multiplyScalar(Math.cos(tw)).addScaledVector(S, -Math.sin(tw));
    rings.push([P[i].clone().addScaledVector(Sx, -ww), P[i].clone().addScaledVector(Nx, tt), P[i].clone().addScaledVector(Sx, ww), P[i].clone().addScaledVector(Nx, -tt * 0.7)]);
  }
  const tip = P[segs], pos = [], q = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < segs - 1; i++) for (let k = 0; k < 4; k++) { const a = rings[i][k], b = rings[i][(k + 1) % 4], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % 4]; q(a, b, c); q(b, d, c); }
  for (let k = 0; k < 4; k++) q(rings[segs - 1][k], rings[segs - 1][(k + 1) % 4], tip);
  const r = rings[0]; q(r[0], r[2], r[1]); q(r[0], r[3], r[2]);
  return geo(pos);
}

// a low-poly ball (bun) or a chain of clumps (ponytail) in plain head space
function bun({ at, r = 0.3, detail = 0 }) { const g = new THREE.IcosahedronGeometry(r, detail).toNonIndexed(); g.deleteAttribute('uv'); g.translate(...at); g.computeVertexNormals(); return g; } // uv dropped so mergeGeometries matches
function tail({ at, dir = [0, -1, -0.4], len = 1.1, r = 0.22, sides = 5 }) {
  const g = new THREE.ConeGeometry(r, len, sides, 2).toNonIndexed(); g.translate(0, -len / 2, 0);
  const d = new THREE.Vector3(...dir).normalize(); g.deleteAttribute('uv'); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d)); g.translate(...at); g.computeVertexNormals(); return g;
}

// generators -> clump specs. fringe: n points across the forehead, tips on the eye tops from th tips[0] to tips[1];
// `sweep` = how far (studs, + = toward screen-left) each root sits from its tip, so the fringe reads as one swoop.
function fringe({ n, tips, u1 = 0.9, u0 = 0.35, sweep = 0.3, w = 0.5, t = 0.12, off = 0.12, flare = 0.04, du = 0.04 }, j) {
  const out = [];
  for (let i = 0; i < n; i++) { const th1 = lerp(tips[0], tips[1], n === 1 ? 0.5 : i / (n - 1)) + j(4), uu = u1 + (i % 2 ? -du : du) + j(0.02);
    const X1 = uu * Math.sin(th1 * D), Z1 = uu * Math.cos(th1 * D), X0 = X1 + sweep, Z0 = Math.max(0.05, u0 - 0.1);
    out.push({ th0: Math.atan2(X0, Z0) / D, u0: Math.hypot(X0, Z0), th1, u1: uu, off, flare, w, t }); }
  return out;
}
function ring({ n, th, u0, u1, uj = 0.05, off = 0.1, flare = 0.15, fp = 1.6, w = 0.5, t = 0.12, sweep = 0, phase = 0 }, j) {
  const out = [], full = th[1] - th[0] >= 359;
  for (let i = 0; i < n; i++) { const f = full ? (i + phase) / n : (n === 1 ? 0.5 : i / (n - 1)), a = lerp(th[0], th[1], f) + j(5);
    out.push({ th0: a, u0: u0 + j(0.03), th1: a + sweep + j(5), u1: u1 + j(uj), off, flare: flare * (1 + j(0.3)), fp, w: w * (1 + j(0.12)), t }); }
  return out;
}

// STYLES: data only. tones = [shade, mid, light] multipliers of the hair colour; ramp = where the toon steps fall.
export const LP = {
  // spiky male hero (Gneef's orange mop): fringe of 4 big points swept to screen-left onto the eye tops, a ring of
  // 7 chunky clumps round the back/sides flicking out, one point straight out to screen-left, an "ear" spike top-right
  hero: { shell: { edge: [0.86, 1.05, 1.3], off: 0.1, top: 0.2 }, // r20: crown dome +0.08; r21: shell covers the forehead (no skin between fringe points)
    fringe: [{ n: 6, tips: [40, -44], u1: 1.0, sweep: 0.28, w: 0.74, t: 0.17, off: 0.16 }], // r21: wider, overlapping // r20: 6 points down to the brow line (was 4 at u 0.9)
    rings: [{ n: 7, th: [62, 298], u0: 0.5, u1: 1.36, off: 0.12, flare: 0.24, w: 0.66, t: 0.16, sweep: 6 },
            { n: 4, th: [0, 360], u0: 0.0, u1: 0.62, off: 0.2, flare: 0.1, w: 0.85, t: 0.22, sweep: -30, phase: 0.6 }], // chunky top (0.62 read as thin flags)
    clumps: [{ th0: -20, u0: 0.4, th1: -88, u1: 0.78, off: 0.18, flare: 0.36, fp: 1.4, w: 0.55, t: 0.14 },   // out to screen-left
             { th0: 50, u0: 0.25, th1: 80, u1: 0.5, off: 0.2, flare: 0.3, fp: 1.2, w: 0.42, t: 0.12 },       // "ear" spike top-right
             { th0: 74, u0: 0.55, th1: 80, u1: 1.55, off: 0.13, flare: 0.22, w: 0.5, t: 0.13 } ],           // long lock to the jaw, screen-right
  },
  // messy black NPC (Gneef's Theo): shaggy fringe down over the eye tops, sides past the jaw, close to the head
  messy: { shell: { edge: [0.86, 1.05, 1.32], off: 0.08, top: 0.14 }, // r20 rounder crown (r20 gloss read as a bald patch: removed)
    fringe: [{ n: 5, tips: [40, -42], u1: 1.08, sweep: 0.12, w: 0.56, t: 0.1, off: 0.1, du: 0.07 }], // r20: locks reach into the eyes
    rings: [{ n: 9, th: [55, 305], u0: 0.5, u1: 1.48, off: 0.08, flare: 0.1, w: 0.5, t: 0.11 },
            { n: 4, th: [0, 360], u0: 0.0, u1: 0.55, off: 0.14, flare: 0.12, w: 0.5, t: 0.1, sweep: -20, phase: 0.3 }],
    clumps: [{ th0: 150, u0: 0.1, th1: 160, u1: 0.42, off: 0.14, flare: 0.22, fp: 1.2, w: 0.25, t: 0.07 }] },
  // short tidy (cop): close crop, tiny clumps only at the hairline
  short: { shell: { edge: [0.62, 0.95, 1.18], off: 0.05, top: 0.05, M: 14 },
    fringe: [{ n: 3, tips: [24, -24], u1: 0.72, u0: 0.4, sweep: 0.1, w: 0.42, t: 0.07, off: 0.07, flare: 0.02 }],
    rings: [{ n: 8, th: [70, 290], u0: 0.6, u1: 1.16, off: 0.05, flare: 0.04, w: 0.42, t: 0.07 }] },
  // female long: straight-cut bangs, long locks down the back to the shoulders
  long: { shell: { edge: [0.72, 1.2, 1.5], off: 0.08, top: 0.1 },
    fringe: [{ n: 5, tips: [38, -38], u1: 0.88, sweep: 0.05, w: 0.48, t: 0.1, off: 0.11, du: 0.01 }],
    rings: [{ n: 6, th: [60, 300], u0: 0.6, u1: 2.15, uj: 0.25, off: 0.1, flare: 0.12, fp: 2, w: 0.85, t: 0.15 }] }, // r20: 6 broad uneven locks (9 read as teeth)
  // two buns on top (Gneef's girl)
  buns: { shell: { edge: [0.72, 1.05, 1.25], off: 0.07, top: 0.08 },
    fringe: [{ n: 4, tips: [34, -34], u1: 0.86, sweep: 0.08, w: 0.5, t: 0.1, off: 0.1 }],
    rings: [{ n: 7, th: [70, 290], u0: 0.6, u1: 1.3, off: 0.08, flare: 0.08, w: 0.55, t: 0.11 }],
    buns: [{ at: [-0.5, 0.72, -0.1], r: 0.3 }, { at: [0.5, 0.72, -0.1], r: 0.3 }] },
  ponytail: { shell: { edge: [0.68, 1.05, 1.28], off: 0.06, top: 0.06 },
    fringe: [{ n: 3, tips: [30, -30], u1: 0.8, sweep: 0.15, w: 0.5, t: 0.09, off: 0.08 }],
    rings: [{ n: 7, th: [70, 290], u0: 0.6, u1: 1.2, off: 0.06, flare: 0.04, w: 0.5, t: 0.09 }],
    buns: [{ at: [0, 0.35, -0.78], r: 0.18 }], tails: [{ at: [0, 0.32, -0.85], dir: [0, -1, -0.35], len: 1.2, r: 0.24 }] },
  // old man (grey/white): bald-ish top, big puffy swept clumps over the ears and the back
  old: { shell: { edge: [0.0, 0.95, 1.2], off: 0.05, top: 0, from: 60, to: 300, M: 10 },
    rings: [{ n: 8, th: [62, 298], u0: 0.7, u1: 1.25, off: 0.14, flare: 0.2, fp: 1.2, w: 0.5, t: 0.18, sweep: 10 }],
    clumps: [{ th0: 160, u0: 0.2, th1: 40, u1: 0.62, off: 0.08, flare: 0.12, w: 0.5, t: 0.1 }] },
  // facial hair, worn with '+': moustache = two clumps from under the nose outward; beard = jaw ring + chin point
  stache: { clumps: [{ th0: 4, u0: 1.18, th1: 34, u1: 1.28, off: 0.03, flare: 0.04, w: 0.2, t: 0.06, fp: 1 },
                     { th0: -4, u0: 1.18, th1: -34, u1: 1.28, off: 0.03, flare: 0.04, w: 0.2, t: 0.06, fp: 1 }] },
  beard: { shell: { edge: [1.62, 1.55, 0], off: 0.04, top: 0, from: -85, to: 85, M: 8, T: 3, u0: 1.12 }, rings: [{ n: 5, th: [-76, 76], u0: 1.2, u1: 1.66, uj: 0.08, off: 0.06, flare: 0.08, w: 0.6, t: 0.12 }],
           clumps: [{ th0: 0, u0: 1.4, th1: 0, u1: 1.85, off: 0.06, flare: 0.12, w: 0.42, t: 0.1 }] },
};

// 3-step toon ramp shared by all low-poly hair
let RAMP = null;
// r19: 8 steps = dark below 0.25, mid to 0.75, light above (an even 3-step ramp put almost every facet in the light tone)
const STEPS = [95, 95, 165, 165, 165, 165, 255, 255];
function ramp() { if (!RAMP) { RAMP = new THREE.DataTexture(new Uint8Array(STEPS.flatMap((v) => [v, v, v, 255])), STEPS.length, 1, THREE.RGBAFormat); RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true; } return RAMP; }

const cache = new Map();
export function lpHair(name, color, seed = 5) {
  const key = name + '|' + seed;
  let g = cache.get(key);
  if (!g) {
    const r = rng(seed * 7919 + 13), j = (a) => (r() - 0.5) * 2 * a, parts = [];
    for (const nm of name.split('+')) {
      const S = LP[nm] || LP.hero;
      if (S.shell) parts.push(shell(S.shell));
      const specs = [...(S.fringe || []).flatMap((f) => fringe(f, j)), ...(S.rings || []).flatMap((f) => ring(f, j)), ...(S.clumps || [])];
      for (const c of specs) parts.push(clump(c));
      for (const b of S.buns || []) parts.push(bun(b));
      for (const t of S.tails || []) parts.push(tail(t));
    }
    // r21: smooth normals within each part (critic r20: lit flat facets read as broken glass; Gneef's catalogue hair has a
    // low-poly silhouette but soft smooth shading). Style lat: true keeps facets.
    const flat = name.split('+').some((n) => LP[n]?.flat);
    g = mergeGeometries(flat ? parts : parts.map((p) => { p.deleteAttribute('normal'); const q = mergeVertices(p, 1e-4); q.computeVertexNormals(); return q; })); cache.set(key, g);
  }
  // r20: lit flat facets by default (critic r19: the toon ramp saturated under our strong sun into flat neon "cut
  // paper"); toon kept as an option per style (`toon: true`). r22: emissive 0.28 x colour keeps the shadow side the
  // same hue (critic r21: shadows went deep red #a00000; Gneef's darkest stays orange-brown)
  const toon = name.split('+').some((n) => LP[n]?.toon);
  const m = new THREE.Mesh(g, toon ? new THREE.MeshToonMaterial({ color, gradientMap: ramp(), side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.28), roughness: Math.min(...name.split('+').map((n) => LP[n]?.rough ?? 0.7)), metalness: 0, flatShading: name.split('+').some((n) => LP[n]?.flat), side: THREE.DoubleSide }));
  m.castShadow = false; m.receiveShadow = false; // r19: faces stay evenly lit (Gneef)
  return m;
}
