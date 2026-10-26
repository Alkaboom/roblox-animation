// r14 hair ('plates'): Gneef's hero hair measured on his 540x960 stills (2.40 s / 3.33 s, refs/gneef_video/ref_stills):
// - BIG: ~1.5x the head's width with the tips, top of the mass ~0.4 studs above the head, spikes ~0.6 above.
// - Low-poly catalogue mesh: a solid faceted mass plus THICK pointed plates folded like paper (flat shading),
//   never thin ribbons or strands.
// - Fringe = a ledge over the forehead whose lower edge is a saw-tooth of broad points at the eye tops, swept to
//   screen-left; the screen-left end sticks straight out sideways. Sides hang past the cheeks (longer on screen-right),
//   tips flicking out; back to the nape; two or three spikes up at the crown.
// Head space: origin = head centre, head top y = 0.61, radius 0.62, +z = face, +x = the character's left (screen right).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = Math.PI / 180;
export const PL = { A: 0.8, B: 0.58, Y0: 0.36, taper: 0.1, drop: 0.0125 }; // v4: mass 0.04 lower, fringe to the eye tops; r15: crown 0.06 lower (read as a bun)
// hair surface: a dome above the equator (y = Y0), a slightly tapering skirt below it
export function surf(thd, phd, off = 0) {
  let r, y;
  if (phd >= 0) { const ph = phd * D; r = PL.A * Math.cos(ph) + off; y = PL.Y0 + (PL.B + off) * Math.sin(ph); }
  else { // below the equator: tuck in toward the head, fast at the face (fringe hangs just in front of the brow)
    const a = Math.abs(((thd + 540) % 360) - 180), front = Math.max(0, 1 - a / 70);
    r = PL.A - (PL.taper + 0.06 * front) * Math.min(1, -phd / (60 - 40 * front)) + off; y = PL.Y0 + phd * PL.drop;
  }
  return new THREE.Vector3(Math.sin(thd * D) * r, y, Math.cos(thd * D) * r);
}
const lerp = (a, b, s) => a + (b - a) * s;

// core mass: faceted dome down to a hairline that is high at the face, lower at the sides, lowest at the nape
function bottomAt(thd) {
  const a = Math.abs(((thd + 540) % 360) - 180); // 0 = face, 180 = nape
  return a < 45 ? 14 : a < 95 ? lerp(14, -22, (a - 45) / 50) : lerp(-22, -46, Math.min(1, (a - 95) / 60));
}
function coreGeo(M = 18, T = 5) {
  const pos = [], idx = [];
  for (let i = 1; i <= T; i++) for (let k = 0; k < M; k++) {
    const thd = -180 + 360 * (k + 0.5) / M, b = bottomAt(thd), phd = 90 - (90 - b) * (i / T);
    pos.push(...surf(thd, phd, -0.005).toArray());
  }
  const top = pos.length / 3; pos.push(0, PL.Y0 + PL.B - 0.005, 0);
  for (let i = 0; i < T - 1; i++) for (let k = 0; k < M; k++) {
    const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, a + M, b, b, a + M, b + M);
  }
  for (let k = 0; k < M; k++) idx.push(top, k, (k + 1) % M);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

// one plate: a thick pointed leaf. Root buried in the core at (th0, ph0); the centre line follows the hair surface
// to (th1, ph1) lifted `out` studs at the tip, or bends straight to an explicit 3D `tip` (spikes).
// Cross-section is a flat diamond (ridge outward) so flat shading shows two big facets per plate, like folded paper.
function plateGeo({ th0, ph0, th1, ph1, out = 0.06, tip = null, w = 0.36, ridge = 0.3, belly = 0.15, segs = 3, lift = 0.05, straight = false }) {
  const C = [];
  const R0 = surf(th0, ph0, -0.04);
  const T3 = tip ? new THREE.Vector3(...tip) : null;
  const B3 = T3 && straight ? R0.clone().lerp(T3, 0.5) : T3 ? surf(lerp(th0, th1 ?? th0, 0.5), lerp(ph0, ph1 ?? ph0, 0.5), lift + 0.04) : null;
  for (let i = 0; i <= segs + 1; i++) {
    const s = i / (segs + 1);
    if (T3) { // quadratic bezier root -> bend -> tip
      C.push(R0.clone().multiplyScalar((1 - s) ** 2).add(B3.clone().multiplyScalar(2 * s * (1 - s))).add(T3.clone().multiplyScalar(s * s)));
    } else {
      const off = -0.04 + (lift + 0.04) * Math.sin(Math.PI * Math.min(1, s * 1.4)) * (1 - s) + out * s * s;
      C.push(surf(lerp(th0, th1, s), lerp(ph0, ph1, s), off));
    }
  }
  const pos = [], idx = [], n = C.length - 1; // last point = tip (single vertex)
  for (let i = 0; i < n; i++) {
    const s = i / n, P = C[i], Tn = C[i + 1].clone().sub(i ? C[i - 1] : C[i]).normalize();
    const radial = P.clone().sub(new THREE.Vector3(0, PL.Y0 * 0.6, 0)).normalize();
    const S = new THREE.Vector3().crossVectors(Tn, radial).normalize(), N = new THREE.Vector3().crossVectors(S, Tn).normalize();
    const ww = w * (1 - Math.pow(s, 2.4)) / 2; // stays wide, short point at the end
    pos.push(...P.clone().addScaledVector(S, -ww).toArray());            // 0 left edge
    pos.push(...P.clone().addScaledVector(N, ww * 2 * ridge).toArray());  // 1 outer ridge
    pos.push(...P.clone().addScaledVector(S, ww).toArray());             // 2 right edge
    pos.push(...P.clone().addScaledVector(N, -ww * 2 * belly).toArray()); // 3 inner
  }
  const tipI = pos.length / 3; pos.push(...C[n].toArray());
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
    const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4);
  }
  for (let k = 0; k < 4; k++) idx.push((n - 1) * 4 + k, (n - 1) * 4 + (k + 1) % 4, tipI);
  for (let k = 1; k < 3; k++) idx.push(0, k + 1, k); // close the buried root
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

// Gneef's hero cut. theta: 0 = face, + = character's left (screen right). Fringe sweeps toward screen-left (-theta).
export const PLATES = {
  // v3: broad, flatter plates that stay wide and end in a SHORT point (v2 read as leaves with a centre crease);
  // the fringe sweeps diagonally down to screen-left like Gneef's, not straight down
  hero: [
    // fringe: three broad points to the eye tops, swept to screen-left
    // r15: tips raised (ph1 -14..-22 -> -10..-15) because the eyes moved up 0.12 studs; points still end at the eye tops
    { th0: 52, ph0: 46, th1: 24, ph1: -10, w: 0.62, out: 0.03 },
    { th0: 26, ph0: 48, th1: -8, ph1: -15, w: 0.66, out: 0.03 },
    { th0: -2, ph0: 46, th1: -38, ph1: -14, w: 0.62, out: 0.05 },
    // screen-left end of the fringe: two broad points straight out sideways
    { th0: -40, ph0: 34, tip: [-1.0, 0.42, 0.34], th1: -76, ph1: 18, w: 0.5 },
    { th0: -62, ph0: 44, tip: [-0.98, 0.66, 0.02], th1: -88, ph1: 34, w: 0.46 },
    // screen-right (parted side): long broad points past the cheek, flicking out
    { th0: 62, ph0: 40, th1: 70, ph1: -36, w: 0.54, out: 0.1 },
    { th0: 92, ph0: 36, th1: 102, ph1: -56, w: 0.58, out: 0.18 },
    // r15: sideburn points in front of the ears so the drum's temple corners never show from the front (Gneef 3.33 s:
    // hair covers the outer ~15% of the face on both sides down to cheek level)
    { th0: 50, ph0: 30, th1: 50, ph1: -34, w: 0.42, out: 0.04 },
    { th0: -50, ph0: 30, th1: -54, ph1: -30, w: 0.42, out: 0.04 },
    // screen-left side: to the cheek
    { th0: -84, ph0: 34, th1: -96, ph1: -30, w: 0.54, out: 0.14 },
    // back, crown to nape
    { th0: 128, ph0: 44, th1: 136, ph1: -60, w: 0.64, out: 0.1 },
    { th0: 166, ph0: 46, th1: 172, ph1: -66, w: 0.66, out: 0.08 },
    { th0: -156, ph0: 46, th1: -162, ph1: -64, w: 0.66, out: 0.08 },
    { th0: -118, ph0: 42, th1: -128, ph1: -52, w: 0.62, out: 0.12 },
    // two short broad spikes above the silhouette: up-left at the top, an "ear" tuft at the back right
    // r15: the top-left spike broader and straight (it read as a curled petal)
    { th0: -18, ph0: 70, tip: [-0.46, 1.07, 0.2], th1: -40, ph1: 85, w: 0.64, straight: true },
    { th0: 112, ph0: 62, tip: [0.6, 1.06, -0.3], th1: 120, ph1: 80, w: 0.46 },
  ],
};

const cache = new Map();
// r15: upward-facing facets lean yellow (Gneef ~#f89a30 lit vs ~#e0601a in shade) via vertex colours
const TOP = new THREE.Color('#ffb040');
export function platesHair(name, color) {
  const key = name + '|' + color;
  let geo = cache.get(key);
  if (!geo) {
    geo = mergeGeometries([coreGeo(14, 4), ...PLATES[name].map(plateGeo)]); // r15: fewer small facets on top (was 18 x 5)
    geo.computeVertexNormals();
    const base = new THREE.Color(color), n = geo.attributes.normal, col = new Float32Array(n.count * 3), c = new THREE.Color();
    for (let i = 0; i < n.count; i++) {
      c.copy(base).lerp(TOP, 0.45 * Math.max(0, n.getY(i)) ** 1.5); col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); cache.set(key, geo);
  }
  // r15: smooth normals per plate (Gneef's catalogue hair shades in soft gradients with crisp edges only between
  // locks; flat shading gave a noisy faceted crown)
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, flatShading: false, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; return m;
}
