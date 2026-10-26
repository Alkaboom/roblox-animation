// r25 asset library: GLB/glTF accessories (hair, hats, props) described in /assets/manifest.json and attached to the
// R6 rig's Roblox-named attachment sockets (character.js `ch.att`). Loading is async and happens ONCE in main.js boot()
// (preloadAssets) before the shot is built, so makeCharacter / frame(t) stay synchronous and deterministic.
// Manifest entry: { id, file, kind: 'hair'|'hat'|'prop'|'face', attachment: 'HairAttachment', offset: [x,y,z],
//   rotation: [x,y,z] (deg), scale: n | [x,y,z], recolor: { "<material name or *>": "hair"|"#hex"|"keep" },
//   painted: true (soft painted look: roughness 0.65, no metal, faint emissive lift), source, author, licence }
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader(), cache = new Map();
export let MANIFEST = {};

export async function preloadAssets(ids) {
  try { const list = await (await fetch('/assets/manifest.json', { cache: 'no-store' })).json(); MANIFEST = Object.fromEntries(list.map((e) => [e.id, e])); }
  catch { MANIFEST = {}; return; } // no manifest = no assets; every procedural style still works
  const want = ids || Object.keys(MANIFEST);
  await Promise.all(want.filter((id) => MANIFEST[id] && !cache.has(id)).map(async (id) => {
    const e = MANIFEST[id], g = await loader.loadAsync('/assets/' + e.file);
    cache.set(id, e.extract ? extractPart(g.scene, e) : g.scene);
  }));
}

// r25: cut one part (e.g. the hair) out of a model that is a single combined mesh, by the colour of its texture under
// each triangle (HSV window) and its height in the model (`minY`, 0..1 of the model's height); then auto-fit it to
// the R6 head: `fit.width` studs wide, top at `fit.top` above the attachment, centred. The painted texture is turned
// into a normalised grey map, so material colour = the character's hairColor keeps all the painted strand detail.
function extractPart(root, e) {
  const X = e.extract, keep = [], box0 = new THREE.Box3().setFromObject(root), H0 = box0.max.y - box0.min.y;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    const img = o.material.map?.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0); const px = ctx.getImageData(0, 0, img.width, img.height).data;
    const P = geo.attributes.position, U = geo.attributes.uv, c = new THREE.Color(), hsl = {}, tris = [], loose = new Set();
    for (let i = 0; i < P.count; i += 3) {
      let u = 0, v = 0, y = 0; for (let k = 0; k < 3; k++) { u += U.getX(i + k) / 3; v += U.getY(i + k) / 3; y += P.getY(i + k) / 3; }
      const yf = (y - box0.min.y) / H0; if (yf < (X.minY ?? 0) || yf > (X.maxY ?? 1)) continue; // r26: height band
      const tx = Math.min(img.width - 1, Math.max(0, Math.floor((u - Math.floor(u)) * img.width))), ty = Math.min(img.height - 1, Math.max(0, Math.floor((v - Math.floor(v)) * img.height)));
      const q = (ty * img.width + tx) * 4; c.setRGB(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255); c.getHSL(hsl);
      // r26: hue window (wraps if hue[0] > hue[1]; omit for grey/black hair) + saturation and lightness limits
      const h = hsl.h * 360, hue = X.hue ? (X.hue[0] <= X.hue[1] ? h >= X.hue[0] && h <= X.hue[1] : h >= X.hue[0] || h <= X.hue[1]) : true;
      if (hue && hsl.s >= (X.minSat ?? 0) && hsl.s <= (X.maxSat ?? 1) && hsl.l >= (X.minL ?? 0) && hsl.l <= (X.maxL ?? 1)) tris.push(i);
      else { const hw = X.hue ? (X.hue[0] <= X.hue[1] ? h >= X.hue[0] - 15 && h <= X.hue[1] + 15 : h >= X.hue[0] - 15 || h <= X.hue[1] + 15) : true; // r26 loose window for fill
        if (hw && hsl.s >= (X.minSat ?? 0) * 0.5 && hsl.s <= Math.min(1, (X.maxSat ?? 1) + 0.12) && hsl.l >= (X.minL ?? 0) - 0.15 && hsl.l <= Math.min(1, (X.maxL ?? 1) + 0.18)) loose.add(i / 3); }
    }
    // r26: `whole` = keep CONNECTED PIECES of the mesh whose triangles are mostly hair-coloured (>= `share`), instead of
    // single triangles. Hair is usually its own shell, so this keeps it intact (no holes where highlights fall outside
    // the colour window) and drops stray eye/face bits that happen to match.
    let pick = tris;
    if (X.fill) { // r26/r29: close small holes (see fillHoles below), only near-hair colours, only above fillMinY
      const T = P.count / 3, on = new Uint8Array(T); tris.forEach((i) => { on[i / 3] = 1; });
      const okT = (t) => loose.has(t) && ((P.getY(3 * t) + P.getY(3 * t + 1) + P.getY(3 * t + 2)) / 3 - box0.min.y) / H0 >= (X.fillMinY ?? X.minY ?? 0);
      fillHoles(P, on, okT, X.fill);
      pick = []; for (let t = 0; t < T; t++) if (on[t]) pick.push(3 * t);
    }
    if (X.whole) {
      const key = (i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
      const vid = new Map(), par = [], find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
      const V = (i) => { const k = key(i); if (!vid.has(k)) { vid.set(k, par.length); par.push(par.length); } return vid.get(k); };
      const T = P.count / 3, tv = new Int32Array(T);
      for (let t = 0; t < T; t++) { const a = V(3 * t), b = V(3 * t + 1), c2 = V(3 * t + 2); par[find(b)] = find(a); par[find(c2)] = find(a); tv[t] = a; }
      const tot = new Map(), hit = new Map(); for (let t = 0; t < T; t++) { const r = find(tv[t]); tot.set(r, (tot.get(r) || 0) + 1); }
      for (const i of tris) { const r = find(tv[i / 3]); hit.set(r, (hit.get(r) || 0) + 1); }
      const ok = new Set([...hit].filter(([r, n]) => n / tot.get(r) >= (X.share ?? 0.5) && tot.get(r) >= (X.minTris ?? 20)).map(([r]) => r));
      pick = []; for (let t = 0; t < T; t++) if (ok.has(find(tv[t]))) { const yf = ((P.getY(3 * t) + P.getY(3 * t + 1) + P.getY(3 * t + 2)) / 3 - box0.min.y) / H0; if (yf >= (X.minY ?? 0) - 0.05) pick.push(3 * t); }
    }
    const pos = [], uv = [];
    for (const i of pick) for (let k = 0; k < 3; k++) { pos.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); uv.push(U.getX(i + k), U.getY(i + k)); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.computeVertexNormals();
    // grey map normalised to the hair's mean brightness, so recolouring keeps the painted strands
    const d = ctx.getImageData(0, 0, img.width, img.height), a = d.data; let sum = 0, n = 0;
    for (let q = 0; q < a.length; q += 4) { const L = 0.3 * a[q] + 0.59 * a[q + 1] + 0.11 * a[q + 2]; a[q] = a[q + 1] = a[q + 2] = L; sum += L; n++; }
    const k = 200 / (sum / n || 1); for (let q = 0; q < a.length; q += 4) a[q] = a[q + 1] = a[q + 2] = Math.min(255, a[q] * k);
    ctx.putImageData(d, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = o.material.map.flipY;
    keep.push(new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ name: 'Hair', map: tex, roughness: 0.6, side: THREE.DoubleSide })));
  });
  const grp = new THREE.Group(); keep.forEach((m) => grp.add(m));
  if (e.fit) { // scale to fit.width, centre in x/z, top at fit.top
    const b = new THREE.Box3().setFromObject(grp), sz = b.getSize(new THREE.Vector3()), s = e.fit.width / sz.x, ctr = b.getCenter(new THREE.Vector3());
    for (const m of keep) { m.geometry.translate(-ctr.x, -b.max.y, -ctr.z); m.geometry.scale(s, s, e.fit.depth ? e.fit.depth / sz.z : s); /* depth fitted separately: source heads are shallower than R6 */ m.geometry.translate(0, e.fit.top ?? 0, e.fit.dz ?? 0); }
  }
  return grp;
}
export const hasAsset = (id) => cache.has(id);

// a fresh copy of asset `id`, placed for its attachment socket and recoloured; `color` = the character's colour for
// materials marked "hair" (hairColor) or "main"
export function instanceAsset(id, color) {
  const e = MANIFEST[id], src = cache.get(id);
  const outer = new THREE.Group(); outer.name = 'asset:' + id;
  if (!e || !src) { console.warn('asset not preloaded:', id); return outer; }
  const obj = SkeletonUtils.clone(src);
  const s = e.scale ?? 1; Array.isArray(s) ? obj.scale.set(...s) : obj.scale.setScalar(s);
  if (e.rotation) obj.rotation.set(...e.rotation.map((d) => d * Math.PI / 180));
  if (e.offset) obj.position.set(...e.offset);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
      const rule = e.recolor?.[m.name] ?? e.recolor?.['*'] ?? 'keep', n = m.clone();
      if ((rule === 'hair' || rule === 'main') && color) { n.color = new THREE.Color(color); if (n.map && e.tintMap !== true && !e.extract) n.map = null; } // extracted parts keep their grey painted map
      else if (rule && rule.startsWith?.('#')) n.color = new THREE.Color(rule);
      if (e.painted !== false && n.isMeshStandardMaterial) { n.roughness = 0.65; n.metalness = 0; n.emissive = n.color.clone().multiplyScalar(0.1); }
      return n;
    });
    o.material = Array.isArray(o.material) ? mats : mats[0];
    o.castShadow = e.castShadow ?? false; o.receiveShadow = false; // hair never shades the face (r18)
  });
  outer.add(obj); outer.userData.attachment = e.attachment || 'HairAttachment'; return outer;
}

// r29: welded-vertex key: triangles touching at the same position share a key (positions rounded to 1e-4 studs).
// r28 found this had become the constant ',,' (shell ate the ${}), which made every triangle every other's neighbour.
export const vkey = (P, i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
// Hole filling on a non-indexed triangle soup: `on` = picked flags per triangle (modified in place); repeat `iters`
// times: add every unpicked triangle allowed by okT(t) that shares a welded vertex with >= 2 picked triangles.
// Returns the number of triangles added. Pure (no DOM), unit-tested by gneef3d/tools/test_fill.mjs.
export function fillHoles(P, on, okT, iters) {
  const T = P.count / 3, byV = new Map(); let added = 0;
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const kk = vkey(P, 3 * t + k); if (!byV.has(kk)) byV.set(kk, []); byV.get(kk).push(t); }
  for (let it = 0; it < iters; it++) {
    const add = [];
    for (let t = 0; t < T; t++) { if (on[t] || !okT(t)) continue;
      const nb = new Set(); for (let k = 0; k < 3; k++) for (const u of byV.get(vkey(P, 3 * t + k))) if (u !== t && on[u]) nb.add(u); if (nb.size >= 2) add.push(t); }
    add.forEach((t) => { on[t] = 1; }); added += add.length; if (!add.length) break;
  }
  return added;
}