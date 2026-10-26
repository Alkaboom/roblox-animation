// r16 hair system ('mop:<style>'), rebuilt after studying ~900 frames of six Gneef shorts (STYLE.md "Hair").
//
// Why every earlier hair failed (r9-r15): the locks were bent over a fixed ellipsoid "hair surface" floating above
// the head, so every style came out as the same dome: wavy ribbons read as noodles, thick plates as a helmet, and
// there were too few tips. Gneef's catalogue hair is the opposite:
//   - MANY (35-50) flat, paper-thin, pointed plates, layered like feathers from the crown downward;
//   - each plate hugs the head near its root and FLARES OUT toward its tip, so the outline is a ring of 15-20 points;
//   - it covers the whole head top down to the eye line and wraps the sides to the cheeks/jaw (no temples showing);
//   - soft smooth shading with a baked gradient: darker at the roots and on the inner layers, lighter at the tips
//     and on top, never noisy facets.
// Here plates follow the real R6 head profile (flat top, 0.3 corner, straight side; see character.js) offset outward,
// so every layer sits ON the head instead of on a bubble, and a thin cap under them hides the scalp.
// Head space: origin = head centre, top y = 0.61, radius 0.62, +z = face, +x = the character's left (screen right).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = Math.PI / 180, lerp = (a, b, s) => a + (b - a) * s;
const HR = 0.62, HT = 0.61, CR = 0.3, A = HR - CR, YC = HT - CR; // head radius, top, corner radius, flat-top radius, corner centre y
const L1 = A, L2 = CR * Math.PI / 2;
// head profile by arclength u from the top centre: flat top -> corner -> straight side (continues straight below the head)
function prof(u) {
  if (u <= L1) return { r: u, y: HT, nr: 0, ny: 1 };
  if (u <= L1 + L2) { const a = Math.PI / 2 - (u - L1) / CR; return { r: A + Math.cos(a) * CR, y: YC + Math.sin(a) * CR, nr: Math.cos(a), ny: Math.sin(a) }; }
  return { r: HR, y: YC - (u - L1 - L2), nr: 1, ny: 0 };
}
// point on the head surface offset `off` along its normal; th in degrees (0 = face, + = character's left)
export function surf(th, u, off = 0) {
  const p = prof(Math.max(0, u)), s = Math.sin(th * D), c = Math.cos(th * D), r = p.r + p.nr * off;
  return new THREE.Vector3(s * r, p.y + p.ny * off, c * r);
}
function normalAt(th, u) { const p = prof(Math.max(0.001, u)); return new THREE.Vector3(Math.sin(th * D) * p.nr, p.ny, Math.cos(th * D) * p.nr); }

// one plate: root (th0, u0) -> tip (th1, u1) along the head, `off0` above it at the root, bulging `lift` mid-way and
// flaring `flare` studs outward at the tip. Flat cross-section `w` wide and `t` thick, edges curled toward the head.
// Vertex colours: `shade` (layer brightness) x root-to-tip gradient.
function plate({ th0, u0, th1, u1, off0 = 0.06, lift = 0.03, flare = 0.15, fp = 2.2, w = 0.4, t = 0.03, shade = 1, segs = 9, taper = 1.25, belly = 0.15, curlK = 0.18 }, base, top) {
  const P = [], N = [];
  // v3: the path is a straight line in the head's "polar map" (X = u sin th, Z = u cos th from the top centre), so a
  // plate can run OVER the top from a crown whorl at the back to the forehead, and down the sides radially
  const X0 = u0 * Math.sin(th0 * D), Z0 = u0 * Math.cos(th0 * D), X1 = u1 * Math.sin(th1 * D), Z1 = u1 * Math.cos(th1 * D);
  for (let i = 0; i <= segs; i++) {
    const s = i / segs, X = lerp(X0, X1, s), Z = lerp(Z0, Z1, s), u = Math.hypot(X, Z), th = Math.atan2(X, Z) / D;
    P.push(surf(th, u, off0 + lift * Math.sin(Math.PI * s) + flare * Math.pow(s, fp))); N.push(normalAt(th, u));
  }
  const pos = [], col = [], idx = [], c = new THREE.Color();
  // gentle root-to-tip gradient (v1's 0.74..1.1 striped the mop; Gneef's reads as one bright mass with soft shading)
  const tint = (s, ny) => { c.copy(base).multiplyScalar(shade * (0.92 + 0.12 * Math.pow(s, 0.8))); c.lerp(top, 0.3 * Math.max(0, ny)); return [c.r, c.g, c.b]; };
  for (let i = 0; i < segs; i++) {
    const s = i / segs, Tn = P[i + 1].clone().sub(P[Math.max(0, i - 1)]).normalize();
    const S = new THREE.Vector3().crossVectors(Tn, N[i]).normalize(), Nn = new THREE.Vector3().crossVectors(S, Tn).normalize();
    // broad triangle that stays wide, then points (v1's (1 - s) taper read as palm fronds)
    const ww = w * (1 - Math.pow(s, taper)) * (1 + belly * Math.sin(Math.PI * s)) / 2, curl = ww * curlK;
    const ring = [
      P[i].clone().addScaledVector(S, -ww).addScaledVector(Nn, -curl),
      P[i].clone().addScaledVector(Nn, t),
      P[i].clone().addScaledVector(S, ww).addScaledVector(Nn, -curl),
      P[i].clone().addScaledVector(Nn, -t * 0.6),
    ];
    for (const v of ring) { pos.push(v.x, v.y, v.z); col.push(...tint(s, Nn.y)); }
  }
  const tip = P[segs]; pos.push(tip.x, tip.y, tip.z); col.push(...tint(1, N[segs].y));
  const n = segs, tipI = n * 4;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
  for (let k = 0; k < 4; k++) idx.push((n - 1) * 4 + k, (n - 1) * 4 + (k + 1) % 4, tipI);
  idx.push(0, 2, 1, 0, 3, 2); // close the root
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

// thin scalp cap under the plates, down to a hairline uEdge(th) (high at the face, low at the nape)
function cap(edge, off, base, shade, top = 0) { // r18: `top` = extra lift at the crown, easing to 0 by u 0.9 (a smooth dome)
  const M = 48, T = 10, pos = [], col = [], idx = [], c = new THREE.Color().copy(base).multiplyScalar(shade);
  for (let i = 0; i <= T; i++) for (let k = 0; k < M; k++) {
    const th = -180 + 360 * k / M, a = Math.abs(th), ue = a < 40 ? edge[0] : a < 100 ? lerp(edge[0], edge[1], (a - 40) / 60) : lerp(edge[1], edge[2], (a - 100) / 80);
    const u = ue * i / T, v = surf(th, u, off + top * Math.cos(Math.min(1, u / 0.9) * Math.PI / 2)); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < T; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }

// A style = a cap + rings of plates (+ hand-placed plates). Ring: n plates with roots spread th[0]..th[1] at u0,
// tips at u1, each tip swept `sweep` degrees; per-plate jitter so the edge is irregular like a sculpted mesh.
// `fringe` plates hang over the forehead with tips at the eye tops (u ~0.85-0.95 on the face = y ~0.2-0.27).
export const STYLES = {
  // Gneef's hero (laugh / knocker / string close-ups): a big round mop, ~1.45x the head's width, fringe swept to
  // screen-left over the eye tops, sides to the cheeks with flicked-out tips, two or three short spikes at the crown.
  // v3 (after v1 "palm fronds" / v2 "hangs straight down"): Gneef's mop radiates from a crown WHORL at the back of
  // the top: the top plates lie flat and run FORWARD over the head to the forehead and temples, the back ones fall to
  // the nape, and the side ones hang to the cheeks. Widest at temple/ear level, no spikes standing up.
  // v4 "pinecone": Gneef's mop is a DOME of big, broad, low-poly SCALES in four tiers, all pointing down, each tier
  // covering ~0.35-0.5 studs and overlapping its neighbours by ~60%; top ~0.3 above the head, ~1.45x the head's width
  // at temple level with the tips flaring a little; a fringe of 3-4 broad points swept to screen-left, tips on the
  // eye tops (u ~0.86 = y 0.24; eyes are at y 0.12 +- 0.115 since r16 face.js).
  // v6 (r17, critic r16: "40 thin plates read as a pinecone/feather duster, noisy at medium distance, too wide, dark
  // seams"): ~20 THICK broad locks, width ~1.3x the head, side locks hang DOWN, bright clean orange, thick short spikes.
  // v7 (r18, critic r17 "artichoke petals in rows"): Gneef's locks are LONG flat sheets that start at the crown and run
  // all the way to their tips (no short tiers), so the head reads as a few big planes: a fringe swoop from the back
  // of the crown to the eye tops, long locks fanning down the back/sides, narrow long locks hanging to the jaw on
  // screen-right, and 3 sharp points in the outline (out screen-left, "ear" top-right, one at the back).
  hero: {
    // v7b: more volume (Gneef's top sits ~0.3 above the head, ~1.45x wide): a raised cap and higher, bulging sheets
    // (a lower front edge 0.78 drew a helmet line); top 0.16 = smooth dome that hides the fan roots at the crown
    cap: { edge: [0.62, 1.05, 1.3], off: 0.11, top: 0.13, shade: 1.02 }, // v7h: a bigger dome = a solid mass at medium distance (v7i: lower, read too tall)
    rings: [
      // r18 v7d: ONE fan from the crown centre down the back and sides (a second short top ring made a second row
      // of points = artichoke); taper 3 keeps the sheets wide so the nape shows no diamond gaps
      // v7g: roots at u 0.45 tuck under the cap dome (a fan from the crown centre crossed into a wicker lattice when wide)
      { n: 8, th: [70, 290], u0: 0.45, u1: 1.34, off0: 0.15, lift: 0.06, flare: 0.22, w: 1.1, sweep: 6, shade: 0.99, taper: 3 }, // v7i: tips flick OUT (hanging flat they read as wig strips)
    ],
    plates: [
      // top-side sheets over the corners to the temples
      { th0: 130, u0: 0.45, th1: 100, u1: 0.98, off0: 0.22, lift: 0.06, flare: 0.08, w: 1.0, shade: 1.03 },
      { th0: 230, u0: 0.45, th1: -100, u1: 0.98, off0: 0.22, lift: 0.06, flare: 0.08, w: 1.0, shade: 1.03 },
      // the fringe swoop: a saw-tooth of 5 points over the forehead, tips staggered on the eye tops (Gneef laugh
      // f0087 / knocker f0068). Roots sit ~0.27 studs to screen-RIGHT of their tips (X = u sin th in the polar map;
      // v7d's roots at the crown centre made the tips sweep the wrong way), so it reads upper-right -> lower-left
      { th0: 79, u0: 0.78, th1: 38, u1: 0.84, off0: 0.25, lift: 0.07, flare: 0.05, w: 0.85, shade: 1.03 },
      { th0: 73, u0: 0.52, th1: 16, u1: 0.9, off0: 0.3, lift: 0.07, flare: 0.04, w: 0.9, shade: 1.05 },
      { th0: 59, u0: 0.39, th1: 4, u1: 0.93, off0: 0.305, lift: 0.07, flare: 0.04, w: 0.9, shade: 1.04 }, // centre of the forehead
      { th0: 39, u0: 0.19, th1: -8, u1: 0.95, off0: 0.32, lift: 0.07, flare: 0.04, w: 0.9, shade: 1.06 },
      { th0: -11, u0: 0.25, th1: -18, u1: 0.96, off0: 0.315, lift: 0.07, flare: 0.04, w: 0.9, shade: 1.05 },
      { th0: -53, u0: 0.25, th1: -34, u1: 0.9, off0: 0.31, lift: 0.07, flare: 0.05, w: 0.85, shade: 1.04 },
      { th0: -62, u0: 0.4, th1: -52, u1: 0.86, off0: 0.29, lift: 0.07, flare: 0.07, w: 0.8, shade: 1.02 },
      // long locks hanging to the jaw at both temples (screen-right longer, flicking out)
      { th0: 58, u0: 0.5, th1: 66, u1: 1.46, off0: 0.2, lift: 0.05, flare: 0.26, fp: 1.8, w: 0.72, shade: 1.0 },
      { th0: 76, u0: 0.5, th1: 90, u1: 1.4, off0: 0.2, lift: 0.05, flare: 0.3, fp: 1.8, w: 0.72, shade: 0.99 },
      { th0: -60, u0: 0.5, th1: -68, u1: 1.36, off0: 0.2, lift: 0.05, flare: 0.14, fp: 2, w: 0.66, shade: 1.0 },
      // signature points: out to screen-left at the forehead, "ear" spike top-right, one at the back
      { th0: -10, u0: 0.3, th1: -86, u1: 0.74, off0: 0.3, flare: 0.42, fp: 1.5, w: 0.8, shade: 1.05 },
      { th0: 60, u0: 0.22, th1: 86, u1: 0.46, off0: 0.34, flare: 0.24, fp: 1.3, w: 0.62, shade: 1.07 },
      { th0: 200, u0: 0.14, th1: 216, u1: 0.38, off0: 0.3, flare: 0.18, fp: 1.3, w: 0.62, shade: 1.06 }, // v7i: shorter (read as an antenna from the front)
    ],
    taper: 1.8, noSelfShadow: true, castShadow: false, // r18: Gneef's faces are evenly lit, no hard hair shadow
    plateOpts: { segs: 6, belly: 0.04, curlK: 0.06, t: 0.06 }, // flat-ish sheets (v6 curl 0.14 read as petals; v7g t 0.035 read as streaks in the shot)
    jitter: { th: 6, u: 0.05, w: 0.1 },
  },
  heroV6: {
    cap: { edge: [0.62, 1.05, 1.32], off: 0.02, shade: 1.0 },
    rings: [
      { n: 7, th: [70, 290], u0: 0.9, u1: 1.38, off0: 0.08, flare: 0.06, w: 1.0, sweep: 4, shade: 0.97 },              // tier 1: nape + sides, hanging down
      { n: 7, th: [62, 298], u0: 0.5, u1: 1.16, off0: 0.14, flare: 0.07, w: 1.05, sweep: 8, shade: 1.0, phase: 0.5 },     // tier 2
      { n: 6, th: [0, 360], u0: 0.18, u1: 0.86, off0: 0.19, flare: 0.05, w: 1.05, sweep: -18, shade: 1.02 },            // tier 3 (front ones join the fringe)
      { n: 3, th: [0, 360], u0: 0.0, u1: 0.5, off0: 0.23, flare: 0.04, w: 0.95, sweep: -24, shade: 1.05, phase: 0.4 },   // tier 4: the top
    ],
    plates: [
      // fringe: three broad thick points swept diagonally to screen-left, tips on the eye tops
      { th0: 34, u0: 0.4, th1: 14, u1: 0.86, off0: 0.2, flare: 0.04, w: 0.72, shade: 1.03 },
      { th0: 6, u0: 0.4, th1: -18, u1: 0.9, off0: 0.21, flare: 0.03, w: 0.74, shade: 1.05 },
      { th0: -22, u0: 0.43, th1: -46, u1: 0.9, off0: 0.2, flare: 0.05, w: 0.68, shade: 1.02 },
      // signature points, short and thick: out to screen-left at the forehead, "ear" spike top-right, one at the back
      { th0: -20, u0: 0.42, th1: -84, u1: 0.68, off0: 0.22, flare: 0.26, fp: 1.5, w: 0.6, shade: 1.04 },
      { th0: 66, u0: 0.26, th1: 88, u1: 0.44, off0: 0.24, flare: 0.2, fp: 1.3, w: 0.62, shade: 1.06 },
      { th0: 196, u0: 0.16, th1: 214, u1: 0.4, off0: 0.24, flare: 0.26, fp: 1.3, w: 0.52, shade: 1.06 },
    ],
    taper: 1.6, noSelfShadow: true,
    plateOpts: { segs: 5, belly: 0.1, curlK: 0.14, t: 0.07 },
    jitter: { th: 6, u: 0.05, w: 0.1 },
  },
  heroV4: {
    cap: { edge: [0.62, 1.05, 1.32], off: 0.02, shade: 0.85 },
    rings: [
      { n: 12, th: [62, 298], u0: 0.9, u1: 1.34, off0: 0.1, flare: 0.1, w: 0.78, sweep: 4, shade: 0.92 },                // tier 1: nape + sides
      { n: 11, th: [64, 296], u0: 0.5, u1: 1.12, off0: 0.18, flare: 0.1, w: 0.84, sweep: 8, shade: 0.97, phase: 0.5 },     // tier 2 (from 48 deg it hung across the cheek)
      { n: 10, th: [0, 360], u0: 0.18, u1: 0.84, off0: 0.24, flare: 0.07, w: 0.86, sweep: -18, shade: 1.02 },             // tier 3 (front ones join the fringe)
      { n: 6, th: [0, 360], u0: 0.0, u1: 0.52, off0: 0.28, flare: 0.05, w: 0.82, sweep: -24, shade: 1.06, phase: 0.4 },    // tier 4: the top
    ],
    plates: [
      { th0: 38, u0: 0.42, th1: 20, u1: 0.84, off0: 0.24, flare: 0.04, w: 0.62, shade: 1.03 },
      { th0: 14, u0: 0.4, th1: -8, u1: 0.88, off0: 0.25, flare: 0.03, w: 0.64, shade: 1.05 },
      { th0: -10, u0: 0.42, th1: -32, u1: 0.87, off0: 0.25, flare: 0.04, w: 0.62, shade: 1.03 },
      { th0: -34, u0: 0.45, th1: -54, u1: 0.92, off0: 0.23, flare: 0.08, w: 0.56, shade: 1.0 },
      // flicks at the temples and one tuft at the back of the crown
      { th0: 96, u0: 0.6, th1: 108, u1: 1.15, off0: 0.2, flare: 0.2, fp: 1.6, w: 0.48, shade: 1.0 },
      { th0: -92, u0: 0.58, th1: -104, u1: 1.1, off0: 0.2, flare: 0.22, fp: 1.6, w: 0.48, shade: 1.0 },
      // the hero's signature points (Gneef knocker 68 s / laugh 86 s): one broad point sticking straight out to
      // screen-left at forehead level, and an "ear" spike up at the top right
      { th0: -18, u0: 0.42, th1: -88, u1: 0.74, off0: 0.26, flare: 0.36, fp: 1.5, w: 0.52, shade: 1.04 },
      { th0: 66, u0: 0.26, th1: 96, u1: 0.52, off0: 0.28, flare: 0.34, fp: 1.3, w: 0.58, shade: 1.06 },
    ],
    taper: 1.7, noSelfShadow: true, // each scale shadowing the next read as an artichoke; Gneef's mop shades softly
    // v5: straight-edged, angular low-poly plates like a catalogue mesh (v4's curved bellies read as leaves/scales)
    // (flat shading tried in v5: the curved plates broke into noisy triangles like crumpled paper, so smooth stays)
    plateOpts: { segs: 5, belly: 0.0, curlK: 0.1 },
    jitter: { th: 8, u: 0.07, w: 0.12 },
  },
  heroV3: {
    cap: { edge: [0.62, 1.05, 1.32], off: 0.02, shade: 0.92 },
    fans: [
      { n: 9, root: [180, 0.3], spread: [36, 0.05], tipTh: [100, 260], tipU: [1.3, 1.3], off0: 0.06, flare: 0.12, w: 0.6, shade: 0.9 },   // back, to the nape
      { n: 3, root: [118, 0.42], spread: [10, 0.04], tipTh: [62, 112], tipU: [1.12, 1.3], off0: 0.1, flare: 0.16, w: 0.6, shade: 0.95 }, // screen-right side
      { n: 3, root: [-118, 0.42], spread: [10, 0.04], tipTh: [-62, -112], tipU: [1.12, 1.3], off0: 0.1, flare: 0.16, w: 0.6, shade: 0.95 },
      { n: 7, root: [172, 0.3], spread: [44, 0.05], tipTh: [-84, 84], tipU: [1.0, 0.98], off0: 0.17, flare: 0.1, lift: 0.06, w: 0.68, shade: 1.04 }, // top, over the head to the front
      { n: 4, root: [176, 0.2], spread: [30, 0.04], tipTh: [-40, 50], tipU: [0.55, 0.5], off0: 0.24, flare: 0.08, lift: 0.04, w: 0.6, shade: 1.08 }, // crown layer, lying flat
    ],
    rings: [],
    plates: [
      // fringe: broad points swept to screen-left, tips on the eye tops (the longest over the screen-left eye)
      { th0: 40, u0: 0.4, th1: 22, u1: 0.92, off0: 0.17, flare: 0.05, w: 0.56, shade: 1.03 },
      { th0: 16, u0: 0.38, th1: -6, u1: 0.97, off0: 0.17, flare: 0.04, w: 0.58, shade: 1.05 },
      { th0: -8, u0: 0.4, th1: -30, u1: 0.99, off0: 0.17, flare: 0.05, w: 0.56, shade: 1.03 },
      // flicks at the temples, sticking out a little sideways
      { th0: 80, u0: 0.55, th1: 98, u1: 1.12, off0: 0.14, flare: 0.24, fp: 1.6, w: 0.44, shade: 1.0 },
      { th0: -76, u0: 0.5, th1: -96, u1: 1.06, off0: 0.14, flare: 0.26, fp: 1.6, w: 0.44, shade: 1.0 },
      // one small cowlick at the whorl
      { th0: 170, u0: 0.18, th1: 150, u1: 0.42, off0: 0.24, flare: 0.16, fp: 1.4, w: 0.3, shade: 1.06 },
    ],
    jitter: { th: 6, u: 0.05, w: 0.12 },
  },
  heroV2: {
    cap: { edge: [0.62, 1.05, 1.35], off: 0.02 },
    // v2: broader, shorter plates; sides end at the cheeks (u 1.35 = y -0.25), flatter crown, smaller flares
    rings: [
      { n: 9, th: [75, 285], u0: 0.85, u1: 1.36, off0: 0.05, flare: 0.12, w: 0.64, sweep: 0, shade: 0.9 },           // nape + back of the sides
      { n: 11, th: [55, 305], u0: 0.5, u1: 1.2, off0: 0.1, flare: 0.14, w: 0.68, sweep: 6, shade: 0.95, phase: 0.5 },  // mid layer, all but the face
      { n: 9, th: [0, 360], u0: 0.22, u1: 0.88, off0: 0.16, flare: 0.14, w: 0.7, sweep: -14, shade: 1.0 },             // upper layer over the whole head
      { n: 5, th: [0, 360], u0: 0.04, u1: 0.46, off0: 0.22, flare: 0.08, w: 0.62, sweep: -20, shade: 1.05, phase: 0.3 }, // crown layer, lying flat
    ],
    plates: [
      // fringe: broad points swept to screen-left, tips on the eye tops (the longest over the screen-left eye)
      { th0: 46, u0: 0.42, th1: 26, u1: 0.9, off0: 0.15, flare: 0.06, w: 0.56, shade: 1.03 },
      { th0: 22, u0: 0.4, th1: -2, u1: 0.95, off0: 0.15, flare: 0.05, w: 0.58, shade: 1.05 },
      { th0: -2, u0: 0.4, th1: -26, u1: 0.98, off0: 0.15, flare: 0.06, w: 0.58, shade: 1.03 },
      { th0: -26, u0: 0.42, th1: -48, u1: 0.95, off0: 0.15, flare: 0.08, w: 0.54, shade: 1.0 },
      { th0: 60, u0: 0.5, th1: 54, u1: 1.08, off0: 0.12, flare: 0.1, w: 0.5, shade: 0.98 },      // screen-right temple, to the cheek
      { th0: -58, u0: 0.5, th1: -64, u1: 1.1, off0: 0.12, flare: 0.11, w: 0.5, shade: 0.98 },    // screen-left temple, to the cheek
      // tips that stick OUT of the silhouette: sideways flicks at both sides, two short spikes at the crown
      { th0: 92, u0: 0.55, th1: 104, u1: 1.15, off0: 0.14, flare: 0.28, fp: 1.6, w: 0.42, shade: 1.0 },
      { th0: -88, u0: 0.5, th1: -100, u1: 1.08, off0: 0.14, flare: 0.3, fp: 1.6, w: 0.42, shade: 1.0 },
      { th0: 150, u0: 0.14, th1: 160, u1: 0.44, off0: 0.22, flare: 0.26, fp: 1.4, w: 0.34, shade: 1.06 },
      { th0: -24, u0: 0.1, th1: -38, u1: 0.4, off0: 0.23, flare: 0.22, fp: 1.4, w: 0.34, shade: 1.08 },
    ],
    jitter: { th: 7, u: 0.06, w: 0.15 },
  },
  // Gneef's black-haired NPCs (Theo, the cart / shop guys): smaller and closer to the head, soft clumps, a fringe
  // over the eye tops and a few thin wisps poking out.
  messy: { // v6: Gneef's Theo hair: shaggy, near-black, fringe down over the eyes, sides past the jaw, few thick locks
    cap: { edge: [0.66, 1.0, 1.3], off: 0.015, shade: 1.0 },
    rings: [
      { n: 8, th: [62, 298], u0: 0.82, u1: 1.52, off0: 0.06, flare: 0.07, w: 0.9, sweep: 0, shade: 0.95 },
      { n: 8, th: [52, 308], u0: 0.45, u1: 1.2, off0: 0.11, flare: 0.08, w: 0.95, sweep: 6, shade: 1.0, phase: 0.5 },
      { n: 6, th: [0, 360], u0: 0.12, u1: 0.84, off0: 0.15, flare: 0.05, w: 0.95, sweep: -14, shade: 1.03 },
      { n: 3, th: [0, 360], u0: 0.0, u1: 0.45, off0: 0.18, flare: 0.04, w: 0.9, sweep: -20, shade: 1.06, phase: 0.4 },
    ],
    taper: 1.5, noSelfShadow: true, plateOpts: { segs: 5, belly: 0.1, curlK: 0.14, t: 0.06 },
    plates: [
      { th0: 30, u0: 0.42, th1: 14, u1: 0.98, off0: 0.16, flare: 0.03, w: 0.62, shade: 1.0 },   // fringe over the eye tops
      { th0: 4, u0: 0.4, th1: -14, u1: 1.02, off0: 0.17, flare: 0.03, w: 0.64, shade: 1.02 },
      { th0: -22, u0: 0.42, th1: -40, u1: 0.98, off0: 0.16, flare: 0.04, w: 0.6, shade: 1.0 },
      // short thick flicks (thin long wisps read as wires)
      { th0: 120, u0: 0.12, th1: 130, u1: 0.34, off0: 0.17, flare: 0.18, fp: 1.4, w: 0.3, shade: 1.04 },
      { th0: -64, u0: 0.4, th1: -80, u1: 0.78, off0: 0.12, flare: 0.16, fp: 1.4, w: 0.3, shade: 1.0 },
    ],
    jitter: { th: 6, u: 0.05, w: 0.15 },
  },
  // short / tidy (cop): close to the head, small flicks only at the edge
  short: {
    cap: { edge: [0.6, 0.95, 1.2], off: 0.015 },
    rings: [
      { n: 14, th: [60, 300], u0: 0.7, u1: 1.18, off0: 0.03, flare: 0.04, w: 0.3, sweep: 0, shade: 0.88 },
      { n: 12, th: [0, 360], u0: 0.15, u1: 0.78, off0: 0.06, flare: 0.04, w: 0.36, sweep: -10, shade: 1.0, phase: 0.5 },
    ],
    plates: [
      { th0: 20, u0: 0.35, th1: 0, u1: 0.72, off0: 0.07, flare: 0.03, w: 0.4, shade: 1.02 },
      { th0: -10, u0: 0.35, th1: -30, u1: 0.74, off0: 0.07, flare: 0.03, w: 0.4, shade: 1.02 },
    ],
    jitter: { th: 5, u: 0.04, w: 0.1 },
  },
};

const cache = new Map();
export function mopHair(name, color, seed = 5) {
  const key = name + '|' + color + '|' + seed;
  let geo = cache.get(key);
  if (!geo) {
    const S = STYLES[name] || STYLES.hero, r = rng(seed * 7919 + 13), J = S.jitter, j = (a) => (r() - 0.5) * 2 * a;
    const base = new THREE.Color(color), top = base.clone().lerp(new THREE.Color('#ffd27a'), 0.35);
    const parts = [cap(S.cap.edge, S.cap.off, base, S.cap.shade || 0.9, S.cap.top || 0)];
    // fans: n plates from a common root region (a whorl) to an arc of tips; the root of the first plate sits on the
    // far side of the whorl so neighbouring plates never cross
    for (const F of S.fans || []) for (let i = 0; i < F.n; i++) {
      const f = F.n === 1 ? 0.5 : i / (F.n - 1);
      parts.push(plate({ th0: F.root[0] - F.spread[0] * (2 * f - 1) + j(J.th * 0.5), u0: F.root[1] + j(F.spread[1]),
        th1: lerp(F.tipTh[0], F.tipTh[1], f) + j(J.th), u1: lerp(F.tipU[0], F.tipU[1], f) + j(J.u),
        off0: F.off0, lift: F.lift ?? 0.03, flare: F.flare * (1 + j(0.3)), w: F.w * (1 + j(J.w)), shade: F.shade * (1 + j(0.04)), taper: S.taper, ...S.plateOpts }, base, top));
    }
    for (const R of S.rings) {
      const full = R.th[1] - R.th[0] >= 359;
      for (let i = 0; i < R.n; i++) {
        const f = full ? (i + (R.phase || 0)) / R.n : (R.n === 1 ? 0.5 : i / (R.n - 1));
        const th = R.th[0] + (R.th[1] - R.th[0]) * f + j(J.th);
        // plates on the face side of a full ring sweep toward screen-left; the rest fall straight with jitter
        const front = Math.cos(th * D) > 0.5;
        parts.push(plate({ th0: th, u0: R.u0 + j(J.u), th1: th + (front ? R.sweep : R.sweep * 0.3) + j(J.th), u1: R.u1 + j(J.u * 1.5),
          off0: R.off0, lift: R.lift ?? 0.03, flare: R.flare * (1 + j(0.3)), w: R.w * (1 + j(J.w)), shade: R.shade * (1 + j(0.04)), taper: R.taper ?? S.taper, ...S.plateOpts }, base, top));
      }
    }
    for (const p of S.plates) parts.push(plate({ taper: S.taper, ...S.plateOpts, ...p }, base, top));
    geo = mergeGeometries(parts); geo.computeVertexNormals(); cache.set(key, geo);
  }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0, side: THREE.DoubleSide, flatShading: !!(STYLES[name] || STYLES.hero).flat }));
  m.castShadow = (STYLES[name] || STYLES.hero).castShadow !== false; m.receiveShadow = !(STYLES[name] || STYLES.hero).noSelfShadow; return m;
}
