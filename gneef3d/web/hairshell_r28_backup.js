// r23 hair system ('sh:<style>[+<style>...]'), pure code. Built from the r23 diagnosis (STYLE.md "Hair DIAGNOSIS"):
// Gneef's catalogue hair is ONE smooth puffy shell whose upper surface has no tips; every point sits on the shell's
// bottom edge (a saw-tooth rim of thin flaps that continue the surface and flare out), plus 2-3 small spikes pulled
// out of the dome. Every earlier system (ribbons, plates, mop, low-poly clumps) put tips all over the surface, which is
// what read as petals / artichoke / pineapple.
// A style = layers (shells) + spikes. Layer: stand-off `off` (+ `top` at the crown), base hairline `edge`
// [front, side, back] in arclength u, a rim of tips (`tips` [[th, len, sweep]] or `n` evenly + `phase`), tip lengths
// `len` [front, side, back], outward `flare` at the tips, `sweep` (deg the front tips twist toward screen-left),
// `from`/`to` (partial layers, e.g. side wisps), `shade`. Head space + polar map as in hairmop.js (th 0 = face,
// + = screen right; u from the top centre: top 0..0.32, corner ..0.79, side wall below; eye tops on the face u ~0.86).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surf } from './hairmop.js';

const D = Math.PI / 180, lerp = (a, b, s) => a + (b - a) * s;
const sect = (th, A) => { const a = Math.abs(((th + 540) % 360) - 180); return a < 45 ? A[0] : a < 110 ? lerp(A[0], A[1], (a - 45) / 65) : lerp(A[1], A[2], (a - 110) / 70); };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }

function layer(L, base, top, j) {
  const { off = 0.12, lift = 0.1, edge = [0.75, 1.0, 1.2], len = [0.2, 0.3, 0.15], flare = 0.08, sweep = 0, from = -180, to = 180, shade = 1, Td = 8, Tt = 3, valley = 0.03, puff = 0, ridges = 0, rid = 0.04, rph = 0, bump = 0 } = L;
  const full = to - from >= 359;
  // rim tips: explicit [[th, len, sweep]] or n evenly spaced
  let tips = L.tips ? L.tips.map((t) => ({ th: t[0], len: t[1], sw: t[2] ?? 0 }))
    : Array.from({ length: L.n }, (_, i) => { const th = from + (to - from) * (i + (L.phase || 0) + (full ? 0 : 0.5)) / L.n + j(4); return { th, len: sect(th, len) * (1 + j(L.jit ?? 0.25)), sw: 0 }; });
  tips.sort((a, b) => a.th - b.th);
  // the ring of columns: tip, 2 between, valley, 2 between ... (straight-edged triangles between tips and valleys)
  const cols = [], push = (th, k) => cols.push({ th, k }); // k = 1 at a tip, 0 at a valley
  const n = tips.length, wrap = full;
  for (let i = 0; i < n; i++) {
    const a = tips[i], b = tips[(i + 1) % n], bth = i + 1 < n ? b.th : b.th + 360;
    if (!wrap && i === n - 1) { push(a.th, 1); break; }
    const SEG = L.seg || 4; // r23e: 4 columns per tooth (was 6): coarser = bigger soft planes like a catalogue mesh
    for (let s = 0; s < SEG; s++) { const f = s / SEG, k = f <= 0.5 ? 1 - f * 2 : (f - 0.5) * 2; push(lerp(a.th, bth, f), k); }
  }
  if (!wrap) { cols.unshift({ th: Math.max(from, tips[0].th - 8), k: 0 }); cols.push({ th: Math.min(to, tips[n - 1].th + 8), k: 0 }); }
  const tipAt = (th) => { let best = tips[0], bd = 999; for (const t of tips) { const d = Math.abs(((th - t.th + 540) % 360) - 180); if (d < bd) { bd = d; best = t; } } return best; };
  const T = Td + Tt, rows = [];
  for (let i = 0; i <= T; i++) {
    const row = [];
    for (const c of cols) {
      const t = tipAt(c.th), e = sect(c.th, edge), vl = Array.isArray(valley) ? sect(c.th, valley) : valley, toothL = vl + (t.len - vl) * c.k; // valley [front, side, back]
      const v = i <= Td ? i / Td : 1, s = i <= Td ? 0 : (i - Td) / Tt; // s = progress down the tooth
      const u = Math.max(0.002, lerp(L.startU || 0, e, v) + toothL * s); // startU > 0: a band (moustache / beard)
      const front = Math.max(0, Math.cos(c.th * D)) ** 2, tw = (sweep * front + t.sw) * s * s * c.k; // tips twist sideways
      // r23b: puff = rounds the head's top corner (a flat-topped shell read as a helmet); ridges = a few broad lock
      // planes running from the crown toward the rim (Gneef's dome has big soft creases, not stripes); bump = unevenness
      const dome = Math.min(1, u / 0.85), rr = ridges ? c.k * c.k : 0; // r23c: ridges follow the rim tips, so each flap continues up the dome as a lock
      const bk = L.back ? sect(c.th, [1, 1, L.back]) : 1; // r23g: lower/flatter toward the nape (the back read as a pumpkin)
      const o = off * bk + lift * bk * Math.cos(dome * Math.PI / 2) + puff * bk * Math.sin(Math.min(1, u / 1.1) * Math.PI) + rid * rr * Math.sin(dome * Math.PI) * (1 - s)
        + bump * (Math.sin(c.th * 0.09 + u * 7) * Math.cos(c.th * 0.05 - u * 5)) + flare * s ** 1.5 * (0.4 + 0.6 * c.k);
      row.push({ p: surf(c.th - tw, u, o), s, k: c.k });
    }
    rows.push(row);
  }
  const pos = [], col = [], idx = [], C = cols.length, cc = new THREE.Color();
  for (const row of rows) for (const q of row) {
    pos.push(q.p.x, q.p.y, q.p.z);
    // smooth: lighter on the dome, a little darker down the flaps (Gneef's creases/undersides read darker)
    const y = Math.max(0, Math.min(1, (q.p.y + 0.2) / 1.0)); cc.copy(base).multiplyScalar(shade * (0.86 + 0.14 * y - 0.06 * q.s)); cc.lerp(top, 0.18 * y * y);
    col.push(cc.r, cc.g, cc.b);
  }
  const W = wrap ? C : C - 1;
  for (let i = 0; i < T; i++) for (let k = 0; k < W; k++) { const a = i * C + k, b = i * C + (k + 1) % C; idx.push(a, a + C, b, b, a + C, b + C); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

// small spike pulled out of the dome: a 4-sided pyramid whose base sits in the shell
function spike({ th, u, len = 0.3, w = 0.18, tilt = [0, 0], off = 0.15 }, base, top) {
  const c = surf(th, u, off), n = surf(th, u, off + 1).sub(c).normalize();
  const tipDir = n.clone().add(new THREE.Vector3(tilt[0], 0, tilt[1])).normalize(), tip = c.clone().addScaledVector(tipDir, len);
  const a = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0.01)).normalize(), b = new THREE.Vector3().crossVectors(n, a).normalize();
  const ring = [a, b, a.clone().negate(), b.clone().negate()].map((d, i) => c.clone().addScaledVector(d, w * (i % 2 ? 0.35 : 1)).addScaledVector(n, -0.05));
  const pos = [], col = [], cc = new THREE.Color().copy(base).lerp(top, 0.2);
  for (let i = 0; i < 4; i++) for (const p of [ring[i], ring[(i + 1) % 4], tip]) { pos.push(p.x, p.y, p.z); col.push(cc.r, cc.g, cc.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}

export const SH = {
  // Gneef's hero (board 1-19): big puffy dome, fringe of 4 wide flaps swept to screen-left over the eye tops, two
  // layers of narrow side wisps past the cheeks, one row of short points at the nape, 2 small "ear" spikes on top
  hero: {
    layers: [
      { off: 0.1, lift: 0.12, puff: 0.1, back: 0.55, ridges: 1, rid: 0.03, bump: 0, edge: [0.58, 0.8, 1.02], flare: 0.12, sweep: 18, valley: [0.24, 0.08, 0.02], Tt: 5, // shallow front notches: forehead covered
        // r23c: deep notches (hairline 0.58 at the front, flaps ~0.4 long) so the rim is big flaps, not a bowl edge with teeth
        tips: [[-150, 0.3], [-122, 0.34], [-96, 0.52], [-70, 0.48], [-44, 0.36, 8], [-16, 0.38, 8], [12, 0.4, 10], [38, 0.36, 10],
               [62, 0.5], [86, 0.6], [110, 0.5], [134, 0.38], [158, 0.28], [180, 0.3]] },
      // r23f: an UPPER layer over the front/top whose own rim of 4 big swept flaps lies over the main shell, so the
      // fringe reads as overlapping locks with a visible edge (Gneef board 1, 11, 12), not one smooth helmet
      { off: 0.15, lift: 0.13, puff: 0.11, ridges: 1, rid: 0.05, edge: [0.42, 0.55, 0.6], from: -110, to: 110, flare: 0.08, sweep: 24, valley: [0.12, 0.06, 0.04], Tt: 4,
        tips: [[-92, 0.42], [-58, 0.44, 6], [-24, 0.5, 10], [10, 0.5, 12], [44, 0.46, 10], [80, 0.48]] },
      { off: 0.1, lift: 0, edge: [0.9, 1.05, 1.2], from: 50, to: 130, flare: 0.05, shade: 0.9, tips: [[64, 0.5], [86, 0.56], [110, 0.42]] }, // inner side wisps, screen-right
      { off: 0.1, lift: 0, edge: [0.9, 1.05, 1.2], from: -130, to: -50, flare: 0.05, shade: 0.9, tips: [[-112, 0.36], [-88, 0.46], [-64, 0.4]] },
    ],
    // r23d: the TOP outline breaks into points too (board 1, 4, 11): 5 short spikes out of the dome, leaning back/out
    spikes: [{ th: 40, u: 0.3, len: 0.4, w: 0.34, tilt: [0.5, 0.2] }, { th: 75, u: 0.42, len: 0.34, w: 0.3, tilt: [0.7, -0.2] },
             { th: -30, u: 0.36, len: 0.22, w: 0.24, tilt: [-0.6, 0.3] }, { th: 160, u: 0.25, len: 0.24, w: 0.24, tilt: [0.2, -0.7] },
             { th: -150, u: 0.4, len: 0.2, w: 0.22, tilt: [-0.4, -0.6] }],
  },
  // Gneef's Theo (board 20-22): close glossy black helmet, long shaggy fringe hanging INTO the eyes, sides past the jaw
  messy: { gloss: 0.32,
    layers: [{ off: 0.07, lift: 0.1, puff: 0.07, ridges: 9, rid: 0.035, bump: 0.015, edge: [0.78, 1.0, 1.22], flare: 0.06, sweep: 6, n: 17, len: [0.3, 0.42, 0.24], jit: 0.35 }],
    spikes: [{ th: 160, u: 0.12, len: 0.22, w: 0.08, tilt: [0.2, -0.6] }] },
  short: { layers: [{ off: 0.05, lift: 0.04, edge: [0.62, 0.92, 1.16], flare: 0.02, n: 20, len: [0.07, 0.07, 0.06] }] },
  long: { layers: [{ off: 0.1, lift: 0.1, edge: [0.78, 1.2, 1.4], flare: 0.12, n: 12, len: [0.12, 0.9, 1.0], jit: 0.2 }] },
  buns: { layers: [{ off: 0.08, lift: 0.08, edge: [0.76, 1.05, 1.2], flare: 0.05, n: 14, len: [0.12, 0.2, 0.12] }], buns: [[-0.48, 0.72, -0.1, 0.3], [0.48, 0.72, -0.1, 0.3]] },
  bun: { layers: [{ off: 0.07, lift: 0.08, puff: 0.04, edge: [0.7, 0.98, 1.12], flare: 0.02, n: 20, len: [0.06, 0.08, 0.05], valley: 0.02 }], buns: [[0, 0.82, -0.14, 0.36]] }, // r23 grandma
  ponytail: { layers: [{ off: 0.06, lift: 0.05, edge: [0.72, 1.0, 1.16], flare: 0.02, n: 16, len: [0.1, 0.12, 0.06] }], buns: [[0, 0.38, -0.76, 0.17]], tails: [[0, 0.3, -0.84, 0, -1, -0.35, 1.2, 0.22]] },
  // r23: Gneef's old man (board 24): bald top, BIG puffy swept masses over the ears and round the back, two layers
  old: { layers: [{ off: 0.24, lift: 0, puff: 0.1, edge: [0.0, 0.85, 1.05], from: 50, to: 310, flare: 0.3, n: 10, len: [0.2, 0.42, 0.3], jit: 0.3 },
                  { off: 0.12, lift: 0, edge: [0.0, 0.95, 1.15], from: 60, to: 300, flare: 0.14, n: 12, len: [0.15, 0.3, 0.22], shade: 0.9, phase: 0.5 }] },
  stache: { layers: [{ off: 0.03, lift: 0, edge: [1.2, 1.2, 1.2], from: -40, to: 40, Td: 1, flare: 0.02, tips: [[-26, 0.1], [-8, 0.06], [8, 0.06], [26, 0.1]], startU: 1.12 }] },
  beard: { layers: [{ off: 0.05, lift: 0, edge: [1.62, 1.45, 1.3], from: -88, to: 88, flare: 0.06, n: 7, len: [0.26, 0.14, 0.1], startU: 1.38 }] }, // r27: starts below the mouth (u 1.38), Gneef sad_old
};

const cache = new Map();
export function shellHair(name, color, seed = 5) {
  const key = name + '|' + color + '|' + seed;
  let g = cache.get(key);
  const base = new THREE.Color(color), top = base.clone().lerp(new THREE.Color('#ffd9a0'), 0.5);
  if (!g) {
    const r = rng(seed * 7919 + 13), j = (a) => (r() - 0.5) * 2 * a, parts = [];
    for (const nm of name.split('+')) {
      const S = SH[nm] || SH.hero;
      for (const L of S.layers || []) parts.push(L.startU ? band(L, base, top, j) : layer(L, base, top, j));
      for (const s of S.spikes || []) parts.push(spike(s, base, top));
      for (const [x, y, z, rr] of S.buns || []) { const b = new THREE.IcosahedronGeometry(rr, 1); b.deleteAttribute('uv'); b.translate(x, y, z); paint(b, base); parts.push(b.toNonIndexed()); }
      for (const [x, y, z, dx, dy, dz, l, rr] of S.tails || []) { const t = new THREE.ConeGeometry(rr, l, 7, 2); t.deleteAttribute('uv'); t.translate(0, -l / 2, 0); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx, dy, dz).normalize())); t.translate(x, y, z); paint(t, base); parts.push(t.toNonIndexed()); }
    }
    g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); cache.set(key, g); // keep each part's smooth normals (recomputing after toNonIndexed flat-shaded every triangle = speckle)
  }
  const S0 = name.split('+').map((n) => SH[n] || {});
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: Math.min(...S0.map((s) => s.gloss ?? 0.62)), metalness: 0,
    emissive: base.clone().multiplyScalar(0.1), side: THREE.DoubleSide })); // r23d: 0.22 flattened the form shading
  m.castShadow = false; m.receiveShadow = false; return m;
}
function paint(g, base) { const n = g.attributes.position.count, c = []; for (let i = 0; i < n; i++) c.push(base.r, base.g, base.b); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); }
// a band on the lower face (moustache / beard): the same rim logic, starting at u = startU instead of the crown
function band(L, base, top, j) { return layer({ Td: 2, ...L }, base, top, j); }
