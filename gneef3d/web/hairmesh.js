// Hand-modelled Roblox catalogue hair, written as data (r10). A style = a low-poly scalp cap + a list of FLAPS.
// Each flap is placed like a 3D artist would place it: a root edge on the cap, a bend point and a tip point given
// directly in head space, so tips can hang over an eye, flare off a temple or stick out of the silhouette as spikes.
// Head space: origin = head centre, +y up (head top at 0.6), +z = face, +x = the character's LEFT (screen right
// when it faces the camera). Head radius ~0.64. Flat-shaded, like the catalogue meshes in Gneef's videos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = Math.PI / 180;
// scalp cap: ellipsoid over the skull; hairline height by angle (front higher, nape lowest)
// sized to clear the rounder r10 head everywhere (it poked through a tighter cap near the crown)
const CAP = { c: [0, 0.16, -0.02], r: [0.74, 0.62, 0.76] };
function capPoint(thd, y, off = 0) { // point on the cap at angle thd (0 = face, + = char's left) and height y
  const k = Math.max(-0.999, Math.min(0.999, (y - CAP.c[1]) / CAP.r[1])), s = Math.sqrt(1 - k * k);
  const rx = CAP.r[0] * s + off, rz = CAP.r[2] * s + off;
  return new THREE.Vector3(CAP.c[0] + Math.sin(thd * D) * rx, y, CAP.c[2] + Math.cos(thd * D) * rz);
}
function capGeo(hairline) {
  const M = 28, T = 6, pos = [], idx = [];
  const top = CAP.c[1] + CAP.r[1];
  for (let i = 1; i <= T; i++) for (let k = 0; k < M; k++) {
    const thd = -180 + 360 * k / M, a = Math.abs(thd), yl = hairline(a, thd);
    const y = top - (top - yl) * (i / T);
    pos.push(...capPoint(thd, y).toArray());
  }
  const ti = pos.length / 3; pos.push(CAP.c[0], top, CAP.c[2]);
  for (let i = 0; i < T - 1; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  for (let k = 0; k < M; k++) idx.push(ti, k, (k + 1) % M);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g.toNonIndexed();
}
// one flap: a leaf-shaped card that WRAPS the head. Its centre line runs root -> bend -> tip (quadratic curve); the
// root edge spans angles a0..a1 at height y on the cap; width swells to `w` x the root half-width mid-way, then comes
// to a point. Every point is pushed out to sit just above the cap, so wide flaps hug the skull instead of cutting
// through it, while a tip placed outside (a spike) stays free. ridge = crease height along the centre line.
const C0 = new THREE.Vector3(...CAP.c);
function hug(p, off) { // keep p at least `off` (relative) outside the cap ellipsoid
  const d = p.clone().sub(C0), s = Math.hypot(d.x / CAP.r[0], d.y / CAP.r[1], d.z / CAP.r[2]);
  return s >= 1 + off ? p : C0.clone().add(d.multiplyScalar((1 + off) / s));
}
function flapGeo({ a0, a1, y, bend, tip, w = 1.25, ridge = 0.03, off = 0.025 }) {
  const NU = 4, NV = 7; // 5 columns across (centre = crease), 8 rows along
  const r0 = capPoint(a0, y), r1 = capPoint(a1, y), R = r0.clone().add(r1).multiplyScalar(0.5);
  const B = new THREE.Vector3(...bend), T = new THREE.Vector3(...tip), W = r0.distanceTo(r1) / 2;
  const at = (v) => R.clone().multiplyScalar((1 - v) ** 2).add(B.clone().multiplyScalar(2 * v * (1 - v))).add(T.clone().multiplyScalar(v * v));
  const rows = [];
  for (let j = 0; j <= NV; j++) {
    const v = j / NV, c = at(v), tan = at(Math.min(1, v + 0.02)).sub(at(Math.max(0, v - 0.02))).normalize();
    const n = c.clone().sub(C0).normalize(), lat = new THREE.Vector3().crossVectors(n, tan).normalize();
    // stays wide to ~70% of its length, then comes to a point (Gneef's fringe covers the forehead, points at the eyes)
    const wid = W * (1 - Math.pow(v, 3.5)) * (1 + (w - 1) * Math.sin(Math.PI * Math.min(1, v * 1.3)));
    const row = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1;
      let p = c.clone().addScaledVector(lat, u * wid).addScaledVector(n, ridge * (1 - Math.abs(u)) * (1 - v));
      if (j === 0) p = (u < 0 ? r1 : r0).clone().lerp(R, 1 - Math.abs(u)); // root edge sits on the cap
      row.push(hug(p, off * (1 - 0.4 * v)));
    }
    rows.push(row);
  }
  const pos = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i], d = rows[j + 1][i + 1];
    pos.push(...a.toArray(), ...c.toArray(), ...b.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray());
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}

// ---------- styles ----------
// gneefHero: Gneef's orange-haired hero (refs/ref_hero_sheet.jpg, shot 2 close-ups). Side part on the character's
// left (screen right); from the part the hair LIFTS a little and falls across to screen-left. Fringe tips at the eye
// tops, the longest over the screen-left eye; two spikes stick out past the upper left; the parted side shows a
// little forehead and its flaps fall to the temple and over the ear; tips at the nape; two tufts up at the back.
export const HAIR = {
  gneefHero: {
    hairline: (a, thd) => (a < 50 ? 0.22 + (thd > 0 ? 0.04 : 0) : a < 110 ? 0.1 : -0.2 + 0.3 * Math.max(0, (180 - a) / 70)),
    flaps: [
      // fringe, from the part (~+45 deg) sweeping to screen-left: WIDE flaps (30-40 deg roots) that overlap
      { a0: 66, a1: 34, y: 0.62, bend: [0.16, 0.6, 0.68], tip: [-0.24, 0.07, 0.76] },
      { a0: 46, a1: 12, y: 0.67, bend: [-0.06, 0.62, 0.68], tip: [-0.52, 0.16, 0.66] },
      { a0: 24, a1: -10, y: 0.71, bend: [-0.32, 0.64, 0.58], tip: [-0.82, 0.34, 0.44], off: 0.04 },   // spike out past the left
      { a0: 6, a1: -24, y: 0.74, bend: [-0.46, 0.72, 0.42], tip: [-0.92, 0.5, 0.2], off: 0.04 },      // upper spike out past the left
      { a0: 76, a1: 50, y: 0.56, bend: [0.38, 0.46, 0.62], tip: [0.08, 0.14, 0.78] },
      // parted side (screen right): temple, over the ear, behind the ear; tips flare out
      { a0: 88, a1: 58, y: 0.55, bend: [0.62, 0.34, 0.44], tip: [0.76, -0.02, 0.44] },
      { a0: 112, a1: 78, y: 0.48, bend: [0.78, 0.1, 0.1], tip: [0.83, -0.3, 0.12] },
      { a0: 142, a1: 104, y: 0.47, bend: [0.72, 0.04, -0.32], tip: [0.78, -0.34, -0.34] },
      // screen-left side: over the ear to the cheek
      { a0: -20, a1: -58, y: 0.63, bend: [-0.64, 0.3, 0.42], tip: [-0.78, -0.1, 0.42] },
      { a0: -56, a1: -96, y: 0.53, bend: [-0.78, 0.04, 0.06], tip: [-0.84, -0.3, 0.1] },
      { a0: -94, a1: -134, y: 0.48, bend: [-0.73, 0.0, -0.32], tip: [-0.79, -0.35, -0.36] },
      // back: crown to nape
      { a0: 168, a1: 124, y: 0.58, bend: [0.5, 0.12, -0.66], tip: [0.46, -0.42, -0.64] },
      { a0: -164, a1: 150, y: 0.6, bend: [0.0, 0.12, -0.82], tip: [0.0, -0.48, -0.74] },
      { a0: -124, a1: -168, y: 0.58, bend: [-0.5, 0.12, -0.66], tip: [-0.48, -0.42, -0.64] },
      // crown: across the top from the part toward the front-left, so the sweep reads from above
      { a0: 120, a1: 60, y: 0.7, bend: [0.18, 0.8, 0.1], tip: [-0.3, 0.72, 0.4], ridge: 0.05 },
      { a0: -10, a1: -70, y: 0.72, bend: [-0.44, 0.72, 0.04], tip: [-0.78, 0.48, -0.02] },
      { a0: 170, a1: 110, y: 0.7, bend: [0.0, 0.8, -0.3], tip: [-0.5, 0.62, -0.42] },
      // tufts standing up at the back of the crown
      { a0: 160, a1: 138, y: 0.7, bend: [0.32, 0.86, -0.42], tip: [0.36, 1.02, -0.5], w: 1.1, ridge: 0.02, off: 0.03 },
      { a0: 134, a1: 112, y: 0.68, bend: [0.5, 0.82, -0.26], tip: [0.58, 0.96, -0.28], w: 1.1, ridge: 0.02, off: 0.03 },
    ],
  },
};

const cache = new Map();
export function handHair(name, color) {
  let geo = cache.get(name);
  if (!geo) { const S = HAIR[name]; geo = mergeGeometries([capGeo(S.hairline), ...S.flaps.map(flapGeo)]); geo.computeVertexNormals(); cache.set(name, geo); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, flatShading: true }));
  m.castShadow = true; m.receiveShadow = true; return m;
}
