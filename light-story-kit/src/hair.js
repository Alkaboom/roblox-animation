// Hair ported from the PC thread's shared kit (Desktop\\CLAUDE USE THIS\\roblox animation\\gneef3d\\web\\character.js,
// round 13, 25 Oct 2026): the r9 "ribbon lock" hair Yami preferred, incl. 'sweptPart' (the hero's current hair).
// Head-local coordinates, head centre at the origin, face toward +z. Their head is R 0.62 / H 1.22, ours R 0.6 / H 1.2,
// so rig.js scales the group by ~0.97.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// same generator as the PC kit's tex.js, so the locks come out identical
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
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

const hairGeoCache = new Map();
export function makeHair(style, color, seed = 5) {
  const grp = new THREE.Group();
  if (style === 'bald' || !style) return grp;
  const key = style + seed;
  let geo = hairGeoCache.get(key);
  // r9: locks ~30% wider so neighbours overlap (no scalp showing between them, as in r8)
  const wk = style === 'swept' || style === 'messy' || style === 'sweptPart' ? 1 : 1.3; // the rebuilt swept styles set widths directly
  if (!geo) { geo = mergeGeometries(styleLocks(style, seed).map((l) => lockGeo({ ...l, w: l.w * wk }))); geo.computeVertexNormals(); hairGeoCache.set(key, geo); }
  // smooth soft shading with a gentle sheen; the layers' overlaps and self-shadow give the darker crevices (Gneef close-ups)
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.0 }); // Light kit: a touch glossier, like Gneef's catalog hair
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

