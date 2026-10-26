// r28 sculpted hair ('sdf:<style>'): ONE solid described as a signed distance field (a dome cut at the hairline, pointed
// locks on the rim, a fringe swoop, a few top spikes, blended with smooth unions) and meshed by three's MarchingCubes.
// Why: every earlier system glued separate pieces together (ribbons, plates, clumps, shells) and read as petals or
// shards; Gneef's catalogue hair is one sculpted mass with soft joins and sharp tips (STYLE.md "Hair DIAGNOSIS").
// Head space: origin = head centre, top y 0.61, half-width 0.62, +z = face, +x = screen right.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const len = (x, y, z) => Math.hypot(x, y, z);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// ellipsoid (approximate distance)
const sdEll = (x, y, z, r) => { const k0 = len(x / r[0], y / r[1], z / r[2]), k1 = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k0 * (k0 - 1) / k1; };
// round cone from a (radius ra) to b (radius rb) - iq
function sdRoundCone(px, py, pz, a, b, ra, rb) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], l2 = bax * bax + bay * bay + baz * baz, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2], y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const qx = pax * l2 - bax * y, qy = pay * l2 - bay * y, qz = paz * l2 - baz * y, x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - ra;
}
const D = Math.PI / 180;
// a lock: root on the dome at angle th (deg, 0 = face) and height y, pointing out/down, swept sideways by `sw` (deg)
function lockAt(th, y, r0, len0, drop, out, sw = 0) {
  const a = [Math.sin(th * D) * r0, y, Math.cos(th * D) * r0], t = (th + sw) * D;
  return [a, [a[0] + Math.sin(t) * out, y - drop, a[2] + Math.cos(t) * out], len0];
}

export const SDF = {
  // Gneef's hero (board renders\r23\gneef_hair_board.jpg): puffy dome, hairline high at the face and low at the nape,
  // fringe of 4 broad points swept to screen-left onto the eye tops, wisps past the cheeks, short points at the nape,
  // 2-3 small spikes on top. Numbers in studs (head space).
  hero: {
    dome: { c: [0, 0.28, -0.04], r: [0.74, 0.44, 0.75] }, hairline: [0.38, -0.12], k: 0.05, flat: 2.6,
    // broad flat locks lying over the dome from a crown whorl at the back of the top (the big planes on Gneef's hero)
    over: [[0, 0.8, 0.3], [40, 0.82, 0.28], [-40, 0.82, 0.28], [80, 0.82, 0.28], [-80, 0.82, 0.28], [120, 0.8, 0.26], [-120, 0.8, 0.26], [160, 0.72, 0.24], [-160, 0.72, 0.24]],
    locks: [
      // fringe (roots up on the dome, tips at the eye tops y ~0.2, swept to screen-left)
      [[0.36, 0.52, 0.48], [0.08, 0.12, 0.76], 0.22], [[0.14, 0.54, 0.5], [-0.18, 0.14, 0.76], 0.22],
      [[-0.1, 0.54, 0.48], [-0.42, 0.18, 0.72], 0.2], [[-0.32, 0.5, 0.42], [-0.66, 0.22, 0.6], 0.18],
      // out-point to screen-left at forehead level, wisps past the cheeks
      [[-0.55, 0.42, 0.2], [-0.98, 0.34, 0.24], 0.13], [[0.62, 0.3, 0.32], [0.84, -0.18, 0.44], 0.12], [[-0.64, 0.26, 0.26], [-0.82, -0.12, 0.34], 0.11],
      // top spikes ("ears")
    ],
    spikes: [[[0.24, 0.72, 0.0], [0.44, 0.98, -0.06], 0.12], [[0.42, 0.64, -0.24], [0.7, 0.88, -0.34], 0.11], [[-0.22, 0.72, -0.14], [-0.4, 0.96, -0.24], 0.11]],
    rim: [ // [th, y, drop, out, sweep] round the sides and back
      [70, 0.22, 0.32, 0.2, 10], [95, 0.12, 0.34, 0.22, 8], [120, 0.02, 0.3, 0.2, 6], [145, -0.06, 0.28, 0.18, 0], [170, -0.1, 0.26, 0.16, 0],
      [195, -0.1, 0.26, 0.16, 0], [220, -0.06, 0.28, 0.18, 0], [245, 0.02, 0.3, 0.2, -6], [270, 0.12, 0.34, 0.22, -8], [292, 0.2, 0.3, 0.22, -10],
    ],
    rimR: 0.8, rimW: 0.2,
  },
};

// v2: every lock is a flattened blade: distance measured in a space squashed along the lock's 'thin' axis (the head
// normal at its root), so locks read as flat flaps like catalogue hair, not round carrots
function blade(a, b, r, flat) {
  const n = [a[0], a[1] * 0.4, a[2]], nl = Math.hypot(...n) || 1; n[0] /= nl; n[1] /= nl; n[2] /= nl;
  return (x, y, z) => { const dx = x - a[0], dy = y - a[1], dz = z - a[2], dn = (dx * n[0] + dy * n[1] + dz * n[2]) * (flat - 1);
    return sdRoundCone(x + dn * n[0], y + dn * n[1], z + dn * n[2], a, b, r, 0.006) / Math.sqrt(flat); };
}
function fieldFn(S) {
  const F = S.flat ?? 2.6, crown = S.crown || [0, 0.8, -0.18];
  const locks = [...S.locks.map(([a, b, r]) => blade(a, b, r, F)),
    ...(S.rim || []).map(([th, y, drop, out, sw]) => { const [a, b] = lockAt(th, y, S.rimR, 0, drop, out, sw); return blade(a, b, S.rimW, F); }),
    ...(S.over || []).map(([th, u, w]) => { const t = th * D, b = [Math.sin(t) * u, 0.66 - u * 0.62, Math.cos(t) * u - 0.05]; return blade(crown, b, w, F); }), // v3: tips drop over the dome edge (v2 stuck out like a brim)
    ...(S.spikes || []).map(([a, b, r]) => blade(a, b, r, 1))]; // spikes stay round (flattening laid them down as plates)
  const [hf, hb] = S.hairline;
  return (x, y, z) => {
    // dome, kept only above the hairline (high at the face z+, low at the back z-)
    let d = sdEll(x - S.dome.c[0], y - S.dome.c[1], z - S.dome.c[2], S.dome.r);
    const hl = hb + (hf - hb) * (z + 0.8) / 1.6; d = Math.max(d, hl - y);
    for (const L of locks) d = smin(d, L(x, y, z), S.k);
    return d;
  };
}

const cache = new Map();
export function sdfHair(name, color, res = 120) {
  const key = name + '|' + res;
  let geo = cache.get(key);
  if (!geo) {
    const S = SDF[name] || SDF.hero, f = fieldFn(S), E = 1.25; // field cube spans [-E, E] studs
    const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 200000); mc.isolation = 0; mc.reset();
    for (let k = 0; k < res; k++) for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const x = (i / (res - 1) * 2 - 1) * E, y = (j / (res - 1) * 2 - 1) * E, z = (k / (res - 1) * 2 - 1) * E;
      mc.field[i + j * res + k * res * res] = -f(x, y, z) * 50; // positive inside
    }
    mc.update();
    const n = mc.count, src = mc.geometry.attributes.position.array.slice(0, n * 3);
    // MarchingCubes positions are in [-1, 1] over the field: scale to studs
    const pos = new Float32Array(src.length); for (let i = 0; i < src.length; i++) pos[i] = src[i] * E;
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // painted shading baked into vertex colours: lighter on top, darker toward the tips/underside (Gneef board)
    const col = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1], v = Math.max(0, Math.min(1, (y + 0.3) / 1.0)); const s = 0.8 + 0.25 * v; col[i] = col[i + 1] = col[i + 2] = s; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals(); cache.set(key, geo);
  }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.6, metalness: 0, emissive: new THREE.Color(color).multiplyScalar(0.12) }));
  m.castShadow = false; m.receiveShadow = false; return m;
}
