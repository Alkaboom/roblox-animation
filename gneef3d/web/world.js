// Sets: Roblox-city plaza like Gneef's (glass towers, beige stone blocks, palms, umbrellas, lamps, cars),
// gradient sky with clouds, warm sun with soft shadows, IBL for glass reflections.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glassFacade, stoneFacade, tiles, asphalt, grassTex, concrete, toTex, rng, shade } from './tex.js';

export function skyDome(top = '#2f78d2', mid = '#5e9be0', horizon = '#a8cceb') {
  const g = new THREE.SphereGeometry(900, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(horizon) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP;
      void main(){ float h = clamp(vP.y,0.0,1.0); vec3 c = mix(hor, mid, smoothstep(0.0,0.18,h)); c = mix(c, top, smoothstep(0.18,0.7,h));
      if(vP.y<0.0) c = hor; gl_FragColor = vec4(c,1.0);
      #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(g, m); s.renderOrder = -10; return s;
}
function cloudSprites(scene, seed) {
  const r = rng(seed), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(128 + (r() - 0.5) * 120, 140 + (r() - 0.5) * 40, 0, 128 + (r() - 0.5) * 120, 140, 60 + r() * 30); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.55 + r() * 0.3, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 500 + r() * 200; s.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); s.scale.set(260 + r() * 200, 90 + r() * 60, 1); scene.add(s);
  }
}

const STD = (o) => new THREE.MeshStandardMaterial(o);
function box(w, h, d, mat, x, y, z, cast = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; }

// Roblox scale (r8): an R6 avatar is ~5 studs tall and Gneef's windows are about avatar-sized. One texture tile now
// covers 32 x 64 studs of glass (4-stud panes, thick dark navy mullions) or 26 x 64 studs of stone (5 x 8 windows,
// ~5-stud bays, 8-stud floors). The old 12 x 24-stud tiles drew 2-stud windows that read as wallpaper.
function facadeMats(kind, w, h, d, seed) {
  let c, side, mat, tw, th;
  if (kind === 'glass') {
    // plaza towers read mid-blue in Gneef's shot 2/8 (#3d7fd0-ish); the navy look is for the street-end blocks
    c = glassFacade(seed, { cols: 8, rows: 16, band: seed % 3 ? 4 : 0, mull: '#1a2438', mw: 9, tint: ['#2f6cb8', '#3473c0', '#2a64ad', '#3a7ccc'][seed % 4] });
    mat = (rw, rh) => STD({ map: toTex(c, { repeat: [rw, rh] }), metalness: 0.55, roughness: 0.12, envMapIntensity: 1.3 });
    tw = 32; th = 64;
  } else {
    c = stoneFacade(seed, kind === 'brick' ? { base: '#b98a6a', frame: '#e9dcc4', win: '#1f2f4a', cols: 5, rows: 8, arch: true } : kind === 'tan' ? { base: '#bf9f7c', frame: '#e8dcc2', win: '#1d2c48', arch: seed % 2 === 0, cols: 5, rows: 8 } : { base: '#cdb796', frame: '#f2e8d4', win: '#22324e', cols: 5, rows: 8 });
    mat = (rw, rh) => STD({ map: toTex(c, { repeat: [rw, rh] }), roughness: 0.85, envMapIntensity: 0.6 });
    tw = 26; th = 64;
  }
  const sx = Math.max(1, Math.round(w / tw)), sz = Math.max(1, Math.round(d / tw)), sy = Math.max(1, Math.round(h / th));
  const roof = STD({ color: kind === 'glass' ? '#9aa6b4' : '#b9ab90', roughness: 0.9 });
  return [mat(sz, sy), mat(sz, sy), roof, roof, mat(sx, sy), mat(sx, sy)];
}
export function building(kind, w, h, d, x, z, seed, { round = false, rot = 0 } = {}) {
  const g = new THREE.Group();
  if (round) {
    const c = glassFacade(seed, { cols: 8, rows: 16, band: 4, mull: '#1a2438', mw: 9 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, h, 40), STD({ map: toTex(c, { repeat: [Math.max(2, Math.round(Math.PI * w / 32)), Math.max(1, Math.round(h / 64))] }), metalness: 0.55, roughness: 0.12, envMapIntensity: 1.3 }));
    m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + 0.6, w / 2 + 0.6, 1.2, 40), STD({ color: '#d8dde4', roughness: 0.6 })); cap.position.y = h; g.add(cap);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats(kind, w, h, d, seed)); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const trim = STD({ color: kind === 'glass' ? '#dfe5ec' : '#f2ead8', roughness: 0.7 });
    g.add(box(w + 0.8, 1.0, d + 0.8, trim, 0, h + 0.5, 0));
    if (kind !== 'glass') { g.add(box(w + 0.6, 0.6, d + 0.6, trim, 0, h * 0.5, 0)); g.add(box(w + 0.4, 4, d + 0.4, STD({ color: shade('#cdb48a', -0.15), roughness: 0.9 }), 0, 2, 0)); }
    if (h > 60 && seed % 2) { const t = box(w * 0.6, h * 0.25, d * 0.6, facadeMats(kind, w * 0.6, h * 0.25, d * 0.6, seed + 1), 0, h + h * 0.125, 0); g.add(t); }
  }
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}

export function palm(x, z, s = 1, seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  const trunkM = STD({ color: '#8a6a44', roughness: 0.9, flatShading: true });
  let px = 0, py = 0;
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.38 - i * 0.03, 0.42 - i * 0.03, 1.6, 6), trunkM); px += (r() - 0.3) * 0.15; seg.position.set(px, py + 0.8, 0); seg.castShadow = true; g.add(seg); py += 1.55; }
  const leafM = STD({ color: '#4f8a2f', roughness: 0.75, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + r() * 0.3, leaf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 4.2), leafM);
    leaf.geometry.translate(0, 0, 2.0); leaf.position.set(px, py, 0); leaf.rotation.set(0.35 + r() * 0.3, a, 0); leaf.castShadow = true; g.add(leaf);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 1.8), leafM); tip.geometry.translate(0, 0, 0.9); tip.position.set(0, 0, 4.0); tip.rotation.x = 0.5; leaf.add(tip);
  }
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
export function slabTree(x, z, s = 1, seed = 1) { // Gneef's city trees: thin trunk, flat layered leaf pads
  const g = new THREE.Group(), r = rng(seed);
  const tm = STD({ color: '#6e5238', roughness: 0.9, flatShading: true });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 7, 6), tm); t.position.y = 3.5; t.castShadow = true; g.add(t);
  const lm = STD({ color: ['#5f8a3c', '#6b9444', '#567f36'][seed % 3], roughness: 0.85, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, d = 0.5 + r() * 2.2, y = 5.8 + r() * 3.2;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, d + 0.5, 5), tm); br.position.set(Math.cos(a) * d / 2, y - 0.6, Math.sin(a) * d / 2); br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(br);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.4 + r() * 1.6, 0.55 + r() * 0.3, 2.2 + r() * 1.6), lm);
    pad.position.set(Math.cos(a) * d, y, Math.sin(a) * d); pad.rotation.set((r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25); pad.castShadow = true; pad.receiveShadow = true; g.add(pad);
  }
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
export function tree(x, z, s = 1, seed = 1) { // Roblox low-poly deciduous
  const g = new THREE.Group(), r = rng(seed);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 5, 6), STD({ color: '#7a5434', flatShading: true })); t.position.y = 2.5; t.castShadow = true; g.add(t);
  const lm = STD({ color: ['#4e8f35', '#5a9a3c', '#447f2c'][seed % 3], roughness: 0.8, flatShading: true });
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + r() * 1.2, 0), lm); b.position.set((r() - 0.5) * 3, 5.5 + r() * 2.5, (r() - 0.5) * 3); b.castShadow = true; g.add(b); }
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
export function lamp(x, z) {
  const g = new THREE.Group(), m = STD({ color: '#2b2f36', roughness: 0.5, metalness: 0.6 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 12, 10), m); p.position.y = 6; p.castShadow = true; g.add(p);
  const arm = box(2.4, 0.2, 0.2, m, 1.1, 11.8, 0); g.add(arm);
  const head = box(1.1, 0.35, 0.6, m, 2.2, 11.6, 0); g.add(head);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.45), STD({ color: '#fff6d8', emissive: '#fff0c0', emissiveIntensity: 1.5 })); bulb.position.set(2.2, 11.4, 0); g.add(bulb);
  g.position.set(x, 0, z); return g;
}
export function umbrella(x, z, c1 = '#d8322a', c2 = '#ffffff') {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.5, 8), STD({ color: '#ddd' })); pole.position.y = 3.25; g.add(pole);
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.4, 8, 1, true, i * Math.PI / 4, Math.PI / 4), STD({ color: i % 2 ? c1 : c2, side: THREE.DoubleSide, roughness: 0.7 })); s.position.y = 6.7; s.castShadow = true; g.add(s); }
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.15, 20), STD({ color: '#f4f4f4' })); tb.position.y = 2.6; tb.castShadow = true; g.add(tb);
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), STD({ color: '#888' })); tl.position.y = 1.3; g.add(tl);
  g.position.set(x, 0, z); return g;
}
export function car(x, z, color = '#d81c22', rot = 0) {
  const g = new THREE.Group();
  const paint = STD({ color, metalness: 0.6, roughness: 0.22, envMapIntensity: 1.5 });
  const glass = STD({ color: '#1a2230', metalness: 0.8, roughness: 0.08 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(5.2, 1.5, 11, 4, 0.55), paint); body.position.y = 1.55; body.castShadow = body.receiveShadow = true; g.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(4.6, 1.5, 5.6, 4, 0.6), glass); cab.position.set(0, 2.75, -0.6); cab.castShadow = true; g.add(cab);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.25, 4.4, 2, 0.1), paint); roof.position.set(0, 3.5, -0.8); g.add(roof);
  const tireM = STD({ color: '#141414', roughness: 0.8 }), rimM = STD({ color: '#c8ccd2', metalness: 0.9, roughness: 0.3 });
  for (const [tx, tz] of [[-2.3, 3.4], [2.3, 3.4], [-2.3, -3.6], [2.3, -3.6]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.8, 20), tireM); t.rotation.z = Math.PI / 2; t.position.set(tx, 1.0, tz); t.castShadow = true; g.add(t);
    const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.82, 12), rimM); rr.rotation.z = Math.PI / 2; rr.position.set(tx, 1.0, tz); g.add(rr);
  }
  for (const s of [-1, 1]) { const l = box(1.0, 0.35, 0.1, STD({ color: '#fff', emissive: '#fff7e0', emissiveIntensity: 0.6 }), s * 1.8, 1.8, 5.5, false); g.add(l); const b = box(1.0, 0.3, 0.1, STD({ color: '#a00', emissive: '#f00', emissiveIntensity: 0.4 }), s * 1.8, 1.9, -5.5, false); g.add(b); }
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}
export function bench(x, z, rot = 0) {
  const g = new THREE.Group(), w = STD({ color: '#8b5a2b', roughness: 0.8 }), m = STD({ color: '#2a2a2a', metalness: 0.5, roughness: 0.5 });
  g.add(box(5, 0.25, 1.6, w, 0, 1.6, 0)); g.add(box(5, 1.2, 0.2, w, 0, 2.4, -0.75));
  for (const s of [-2, 2]) g.add(box(0.2, 1.6, 1.4, m, s, 0.8, 0));
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}
export function planter(x, z, s = 1) {
  const g = new THREE.Group();
  g.add(box(4, 1.4, 4, STD({ color: '#d9cdb5', roughness: 0.9 }), 0, 0.7, 0));
  const lm = STD({ color: '#3f7f2a', flatShading: true, roughness: 0.8 }); const r = rng(Math.round(x * 13 + z));
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 + r() * 0.4, 0), lm); b.position.set((r() - 0.5) * 2, 1.9, (r() - 0.5) * 2); b.castShadow = true; g.add(b); }
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
// r12 (Gneef 2a): stainless cart on wheels, yellow "HOT DOGS" sign panels, red/white umbrella (was a plain red box)
function hotdogSign(w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  x.fillStyle = '#f4c21c'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#c8202a'; x.lineWidth = 14; x.strokeRect(10, 10, c.width - 20, c.height - 20);
  x.fillStyle = '#c8202a'; x.font = `bold ${Math.round(c.height * 0.38)}px Tag`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HOT DOGS', c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function hotdogStand(x, z, rot = 0) {
  const g = new THREE.Group(), steel = STD({ color: '#c9ced4', metalness: 0.75, roughness: 0.28, envMapIntensity: 1.3 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(6, 2.6, 3, 3, 0.18), steel); body.position.y = 2.1; body.castShadow = body.receiveShadow = true; g.add(body);
  const sign = STD({ map: hotdogSign(5.4, 1.4), roughness: 0.6 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.4), sign); p.position.set(0, 2.2, s * 1.52); p.rotation.y = s < 0 ? Math.PI : 0; g.add(p); }
  g.add(box(6.3, 0.18, 3.3, STD({ color: '#e8eaee', metalness: 0.6, roughness: 0.3 }), 0, 3.45, 0));
  for (const [wx, wz] of [[-2.2, 1.55], [2.2, 1.55], [-2.2, -1.55], [2.2, -1.55]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 18), STD({ color: '#1c1c1e', roughness: 0.8 })); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.42, wz); g.add(wh); }
  const u = umbrella(0, 0, '#d8322a', '#ffffff'); u.scale.setScalar(0.9); u.position.y = 1.0; g.add(u);
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}

// The plaza from Gneef's "players / us / NPCs" shot: cream tile plaza, road behind, wall of glass + stone towers.
export function cityPlaza(scene, seed = 1) {
  const r = rng(seed);
  // foreground: grey cracked concrete slabs with a kerb; behind it a raised white marble plaza with steps
  const conc = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), STD({ map: toTex(concrete(seed), { repeat: [50, 25] }), roughness: 0.9 }));
  conc.rotation.x = -Math.PI / 2; conc.position.z = 96; conc.receiveShadow = true; scene.add(conc);
  const marbleM = STD({ map: toTex(tiles(seed, { base: '#eceae4', grout: '#c9c4ba', n: 2 }), { repeat: [40, 4] }), roughness: 0.55, envMapIntensity: 0.6 });
  const kerbM = STD({ color: '#b9b5ad', roughness: 0.85 });
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(400, 0.3, 0.8), kerbM); kerb.position.set(0, 0.15, -4.4); kerb.receiveShadow = true; kerb.castShadow = true; scene.add(kerb);
  for (let i = 0; i < 2; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(400, 0.5 * (i + 1), 1.4), STD({ color: '#e4e1da', roughness: 0.6 })); st.position.set(0, 0.25 * (i + 1), -6.0 - i * 1.4); st.receiveShadow = st.castShadow = true; scene.add(st); }
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(400, 1.0, 24), marbleM); plaza.position.set(0, 0.5, -19.5); plaza.receiveShadow = true; scene.add(plaza);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 22), STD({ map: toTex(asphalt(seed), { repeat: [40, 2.2] }), roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, -42); road.receiveShadow = true; scene.add(road);
  for (let x = -200; x < 200; x += 10) { const l = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.4), STD({ color: '#f2d24a' })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.05, -42); scene.add(l); }
  for (const zz of [-30.5, -53.5]) { const c = new THREE.Mesh(new THREE.BoxGeometry(400, 0.6, 1), STD({ color: '#cfc8ba' })); c.position.set(0, 0.3, zz); c.receiveShadow = true; scene.add(c); }
  const sw = new THREE.Mesh(new THREE.BoxGeometry(400, 0.5, 14), STD({ map: toTex(tiles(seed + 3, { base: '#d6d0c4', grout: '#aaa294', n: 4 }), { repeat: [60, 2] }), roughness: 0.85 })); sw.position.set(0, 0.25, -61); sw.receiveShadow = true; scene.add(sw);
  // skyline: tan/stone midrises behind the road, taller glass towers (some round) behind them
  let x = -140;
  while (x < 140) {
    const w = 20 + r() * 18, h = 22 + r() * 16, kind = ['tan', 'stone', 'tan', 'brick', 'glass'][Math.floor(r() * 5)];
    scene.add(building(kind, w, h, 22, x + w / 2, -92 - r() * 8, Math.floor(r() * 1000)));
    x += w + 2 + r() * 4;
  }
  x = -200;
  while (x < 200) { const w = 24 + r() * 22, h = 70 + r() * 120; scene.add(building(r() < 0.8 ? 'glass' : 'tan', w, h, 26, x + w / 2, -150 - r() * 50, Math.floor(r() * 1000), { round: r() < 0.3 })); x += w + 3 + r() * 6; }
  // side blocks so wide/turned cameras still see a city
  for (const s of [-1, 1]) for (let z = -40; z < 120; z += 30) { const h = 40 + r() * 60; scene.add(building(r() < 0.5 ? 'glass' : 'tan', 22, h, 26, s * (75 + r() * 10), z, Math.floor(r() * 1000), { rot: s * Math.PI / 2 })); }
  for (let i = -6; i <= 6; i++) { scene.add(slabTree(i * 16 + r() * 4, -60 - r() * 2, 1.0 + r() * 0.3, i + 20)); if (i % 2 === 0) scene.add(lamp(i * 16 + 8, -56)); }
  const onPlaza = o => { o.position.y = 1.0; scene.add(o); };
  for (const [px, pz] of [[-26, -14], [24, -18], [-12, -26], [12, -25], [40, -12], [-40, -20]]) onPlaza(slabTree(px, pz, 0.95 + r() * 0.3, Math.abs(Math.floor(px * 3 + pz))));
  for (const [px, pz] of [[-18, -10], [19, -11], [-32, -12], [31, -24]]) onPlaza(planter(px, pz));
  onPlaza(umbrella(-9, -16)); onPlaza(umbrella(14, -20, '#2a6fd6'));
  onPlaza(bench(9, -12, 0)); onPlaza(bench(-24, -24, 0.4));
  for (const [px, pz] of [[-30, 14], [30, 20]]) scene.add(slabTree(px, pz, 1.0, 7));
  scene.add(car(-24, -46, '#e01d24', Math.PI / 2)); scene.add(car(18, -38, '#f2f2f2', -Math.PI / 2)); scene.add(car(55, -46, '#1e3f8a', Math.PI / 2));
  cloudSprites(scene, seed);
}

// r9: Roblox "Future" daylight as Gneef films it: a deep warm-yellow sun (#ffd9a0, was a near-white #fff1dc) over a
// cooler sky fill, so lit faces go golden and shade stays blue-grey. The grade in main.js warms highlights further.
export function lights(scene, renderer, { sun = [-60, 90, 50], sunColor = '#ffd9a0', sunI = 2.7, hemiI = 1.7, target = [0, 0, 0], area = 40 } = {}) {
  const d = new THREE.DirectionalLight(sunColor, sunI);
  d.position.set(sun[0] + target[0], sun[1], sun[2] + target[2]); d.target.position.set(...target);
  d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -0.0004; d.shadow.normalBias = 0.04; d.shadow.radius = 4;
  const c = d.shadow.camera; c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.near = 1; c.far = 400;
  scene.add(d, d.target);
  scene.add(new THREE.HemisphereLight('#b9d2ff', '#c9a57c', hemiI * 0.85));
  return d;
}
