// PC-thread helpers for the 10-second Gneef recreation (shots 1, 3-8). Built only on the shared kit
// (character/world/tex/acting); nothing here edits those modules. Convention: characters face +z,
// cameras sit at +z looking toward -z where the city is.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { building, slabTree, lamp, umbrella, car, palm, bench } from '../world.js';
import { asphalt, concrete, tiles, toTex, rng, canvas, glassFacade } from '../tex.js';
import { noise1 } from '../acting.js';

const STD = (o) => new THREE.MeshStandardMaterial(o);
export const SKY = ['#2a6fd6', '#5c9ce6', '#bcd9f2']; // Gneef's sky is a little paler than the hero shot's
// Shared grade for the PC shots: Gneef's footage is softer than a clean render (YouTube encode, Roblox haze):
// neutral saturation, slightly lower contrast, mild bloom, distance haze so far towers lose contrast.
// r9: richer and warmer (Yami: "we don't have the Roblox deep yellow lighting"): more saturation and bloom, warm grade.
export const LOOK = { sky: SKY, sat: 1.12, con: 1.02, bloom: 0.4, warm: 1.0, fogColor: '#c6d9ee', fogNear: 70, fogFar: 520 };
export const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Word-by-word captions of the reference short ("We Glitched The System", youtube.com/shorts/-USNKk7fTzA),
// read off 6 fps frame grabs (refs/gneef_video). Gneef writes them lowercase except "NPCs".
// r8: re-timed against the exact-instant ref stills (1.27 'are', 2.40 'are', 5.93 'everywhere', 6.45 'they',
// 8.13 'cars', 8.88 'when'), which the 6 fps sheet alone could not resolve.
export const CAPTIONS = [
  [0.0, 'in'], [0.12, 'this'], [0.45, 'world'], [0.8, 'some'], [1.1, 'people'], [1.24, 'are'], [1.45, 'players'],
  [1.8, 'the'], [1.95, 'rest'], [2.05, 'of'], [2.12, 'us'], [2.37, 'are'], [2.62, 'NPCs'],
  [3.45, 'you'], [3.62, 'see'], [3.8, 'players'], [3.95, 'have'], [4.3, 'names'], [4.62, 'floating'], [4.95, 'their'],
  [5.12, 'heads'], [5.45, 'they'], [5.62, 'jump'], [5.88, 'everywhere'], [6.4, 'they'], [6.48, 'steal'], [6.8, 'from'], [6.95, 'shops'],
  [7.45, 'crash'], [7.8, 'cars'], [8.15, 'into'], [8.45, 'buildings'], [8.8, 'and'], [8.86, 'when'], [8.95, 'they'], [9.12, 'die'],
  [9.45, 'they'], [9.62, 'just'], [10.12, 'respawn'], [10.62, 'NPCs'],
];

// Camera from keys [t, pos, target, fov, {move:[dx,dy,dz] per second, ease:true}] with hard cuts between keys
// unless the next key has ease:true (then it interpolates). Handheld drift like Gneef's Studio camera.
export function cameraKeys(camera, keys, t, { shake = 0.05, seed = 1 } = {}) {
  let i = 0; for (let k = 0; k < keys.length; k++) if (t >= keys[k][0]) i = k;
  const [t0, p, tg, fov, o = {}] = keys[i];
  let P = new THREE.Vector3(...p), T = new THREE.Vector3(...tg), F = fov;
  const nx = keys[i + 1];
  if (nx && nx[4] && (nx[4].ease || nx[4].lin)) { // ease = smoothstep, lin = steady move (r15)
    const u = (t - t0) / (nx[0] - t0), k = nx[4].lin ? u : ss(u);
    P.lerp(new THREE.Vector3(...nx[1]), k); T.lerp(new THREE.Vector3(...nx[2]), k); F += (nx[3] - F) * k;
  }
  if (o.move) P.add(new THREE.Vector3(...o.move).multiplyScalar(t - t0));
  if (o.tmove) T.add(new THREE.Vector3(...o.tmove).multiplyScalar(t - t0));
  P.x += noise1(t * 0.9, seed) * shake; P.y += noise1(t * 0.8, seed + 2) * shake;
  camera.position.copy(P);
  camera.fov = F; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.lookAt(T.x + noise1(t * 0.7, seed + 4) * shake, T.y + noise1(t * 0.6, seed + 6) * shake, T.z);
  if (o.roll) camera.rotateZ(o.roll);
}

// Gneef's decal features are ~1.35x larger on the head than the shared face set draws them (eyes ~25% of head
// width on noob2009). Zoom the face texture on this character only, until the kit's face.js is rescaled.
const zoomed = new WeakMap();
// r16: face.js now draws every face at Gneef's feature scale (K in face.js) for ALL characters, hero included, so
// this per-character zoom is switched off (kept so the shot files don't change).
export function bigFace(ch, k = 1.55) {
  if (!bigFace.legacy) return ch;
  const set = ch.setFace;
  ch.setFace = (...a) => {
    set(...a);
    const m = ch.faceMat.map; if (!m) return;
    let z = zoomed.get(m);
    // centre the zoom on the eyes+mouth group (canvas y ~356 of 560), not the canvas middle, or the mouth
    // (y 420-540) falls outside the visible window and every face loses its mouth
    // r15: face.js moved the features up 99 px (group centre now canvas y ~257, v 0.541). Centre at v 0.484 so the
    // zoomed features sit ~0.06 studs higher on the head than before (the full 0.12 would push the brows off the patch)
    if (!z) { z = m.clone(); z.repeat.set(1 / k, 1 / k); z.offset.set((1 - 1 / k) / 2, 0.484 - 0.5 / k); z.needsUpdate = true; zoomed.set(m, z); }
    ch.faceMat.map = z;
  };
  return ch;
}
// Froggy's hood should frame the face (Gneef 1a): swap the kit's full frog dome for a hood with a face opening.
export function openHood(ch) {
  ch.head.traverse((o) => {
    if (o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.geometry.parameters.radius - 0.86) < 1e-3) {
      const m = o.material, hood = new THREE.Group();
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.9, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), m);
      // sides/back: leave a ~110 degree opening at the front (+z is phi = PI/2 in three's sphere param)
      const side = new THREE.Mesh(new THREE.SphereGeometry(0.9, 36, 16, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.36, Math.PI * 0.36), m);
      side.material = m.clone(); side.material.side = THREE.DoubleSide;
      for (const s of [top, side]) { s.castShadow = true; hood.add(s); }
      hood.position.copy(o.position); hood.position.y += 0.08;
      o.parent.add(hood); o.visible = false;
    }
  });
  return ch;
}

// ---------- characters in flight / breaking apart / respawning ----------
// Ballistic offset for a flung character: p0 + v*dt + g*dt^2/2, tumbling with spin (rad/s)
export function ballistic(p0, v, dt, g = -38) {
  return new THREE.Vector3(p0[0] + v[0] * dt, p0[1] + v[1] * dt + 0.5 * g * dt * dt, p0[2] + v[2] * dt);
}

// Pieces of an R6 character as stand-alone clones (sharing materials), positioned from a posed snapshot.
function partsOf(ch) {
  return [
    ['head', ch.head], ['torso', ch.torsoPivot.children[0]], ['armR', ch.armR], ['armL', ch.armL], ['legR', ch.legR], ['legL', ch.legL],
  ];
}
export function makeDebris(scene, ch) {
  const pieces = partsOf(ch).map(([name, obj]) => {
    const c = obj.clone(true);
    c.traverse((o) => { if (o.isSprite) o.visible = false; });
    // drop child limbs that the clone dragged along (the torso mesh has none; head keeps hair/hat/face)
    c.matrixAutoUpdate = false; c.visible = false; scene.add(c);
    return { name, src: obj, obj: c, m0: new THREE.Matrix4() };
  });
  return {
    pieces,
    // capture world matrices of the live (posed) character
    snapshot() { ch.root.updateMatrixWorld(true); for (const p of pieces) p.m0.copy(p.src.matrixWorld); },
    show(v) { for (const p of pieces) p.obj.visible = v; },
  };
}
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
// Roblox death as Gneef films it (r10, 30 fps grabs 9.27-9.70 s). Within 1-2 frames the joints POP: legs kick out
// sideways into a V, arms fling up and out, the torso tips ~20 degrees. Then everything DRIFTS slowly with almost
// no gravity: limbs keep spreading to the frame edges at about knee/shoulder height (they do NOT drop to the
// floor), the torso keeps tipping and turning, the head floats up about a head-height by 9.67 s.
// pop = studs moved in the pop, drift = studs/s afterwards, rot = pop rotation (rad), spin = rad/s afterwards.
// Character faces +z, so its right side is -x (screen left).
// r12 (critic: parts froze mid-air): after the pop each part is a real projectile - velocity `vel` (studs/s),
// gravity -26, spin `spin` (rad/s) - and comes to rest on the floor (half its thickness above it), so within ~0.45 s
// the legs and arms are down and tumbling, the torso falls and turns, the head arcs up then drops.
const BREAK = {
  head:  { pop: [0, 0.3, 0.1], vel: [0.3, 8.5, 0.6], rot: [0.15, 0, 0.2], spin: [1.5, 2.0, 2.5], rest: 0.6 },
  torso: { pop: [0, 0, 0.1], vel: [0.2, 3.0, 0.8], rot: [0, 0.3, 0.35], spin: [2.2, 3.5, 2.6], rest: 0.5 },
  armR:  { pop: [-1.1, 0.6, 0.25], vel: [-5.5, 5.0, 1.0], rot: [0, 0, -1.9], spin: [3.0, 0, -4.5], rest: 0.5 },
  armL:  { pop: [1.1, 0.6, 0.25], vel: [5.5, 5.0, 1.0], rot: [0, 0, 1.9], spin: [3.0, 0, 4.5], rest: 0.5 },
  legR:  { pop: [-1.0, -0.15, 0.2], vel: [-4.5, 3.5, 1.2], rot: [0, 0, -0.7], spin: [2.0, 0, -3.5], rest: 0.5 },
  legL:  { pop: [1.0, -0.15, 0.2], vel: [4.5, 3.5, 1.2], rot: [0, 0, 0.7], spin: [2.0, 0, 3.5], rest: 0.5 },
};
export function breakApart(debris, dt, { seed = 3, floor = 0, g = -26 } = {}) {
  const r = rng(seed);
  for (const p of debris.pieces) {
    p.m0.decompose(_p, _q, _s);
    const b = BREAK[p.name], jit = 0.85 + r() * 0.3;
    const pop = dt <= 0 ? 0 : 1 - Math.exp(-dt * 30), d = Math.max(0, dt);
    const pos = new THREE.Vector3(...[0, 1, 2].map((i) => _p.getComponent(i) + b.pop[i] * pop + b.vel[i] * d * jit));
    pos.y += 0.5 * g * d * d;
    const rest = floor + b.rest, landed = pos.y <= rest;
    if (landed) pos.y = rest;
    // spin slows once a part is on the floor (it skids rather than keeps twirling)
    const sd = landed ? Math.min(d, 0.5) : d;
    _e.set(...[0, 1, 2].map((i) => b.rot[i] * pop + b.spin[i] * sd * jit));
    const q = _q.clone().premultiply(new THREE.Quaternion().setFromEuler(_e));
    p.obj.matrix.compose(pos, q, _s);
  }
}
// Translucent forcefield bubble with a bright rim (Roblox spawn/death flash, Gneef 9.30 and 10.27-10.40 s)
export function bubble(scene, radius = 3.2) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { a: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float a; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(vN,vV)), 2.5); gl_FragColor = vec4(vec3(0.75,0.9,1.0)*(0.12+0.9*f)*a, 1.0); }',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), m); s.renderOrder = 6; scene.add(s);
  return (amt, pos) => { s.visible = amt > 0.01; m.uniforms.a.value = amt; if (pos) s.position.set(...pos); };
}
// Respawn: cubes in the character's colours swirl down onto the spawn point (Gneef 10.18 s), then the avatar pops in.
// Respawn (Gneef 9.87-10.13 s): ~150 small cubes rain in over a wide area, then swirl into the avatar's shape.
export function respawnCubes(scene, colors, center, seed = 9, n = 150) {
  const r = rng(seed), cubes = [];
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
  for (let i = 0; i < n; i++) {
    const s = 0.22 + r() * 0.22, col = colors[i % colors.length];
    const m = new THREE.Mesh(geo, STD({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: col === '#ff3fd0' || col === '#3fe8ff' ? 0.9 : 0.2 }));
    m.scale.setScalar(s); m.castShadow = true; scene.add(m);
    // start high and spread wide; end inside the body volume (2 x 5 x 1 studs)
    // r13: Gneef's cubes rain down in a COLUMN over the spawn point (~7 studs wide), not across the whole sky
    cubes.push({ m, s0: [(r() - 0.5) * 7, 5 + r() * 9, (r() - 0.5) * 4], e: [(r() - 0.5) * 3.2, 0.3 + r() * 4.8, (r() - 0.5) * 1.0], lag: r() * 0.35, spin: 3 + r() * 6, ph: r() * 6 });
  }
  return (k, t) => { // k: 0 -> 1 progress (rain in, swirl, land)
    for (const c of cubes) {
      // stay spread across the frame most of the time, then snap together at the end (Gneef 10.00 vs 10.13 s)
      const kk = clamp01((k - c.lag * 0.5) / (1 - c.lag * 0.5)), e = Math.pow(kk, 2.6);
      c.m.visible = k > 0 && k < 1;
      const sw = (1 - e) * 1.6, a = t * 6 + c.ph;
      c.m.position.set(center[0] + c.s0[0] + (c.e[0] - c.s0[0]) * e + Math.cos(a) * sw, center[1] + c.s0[1] + (c.e[1] - c.s0[1]) * e, center[2] + c.s0[2] + (c.e[2] - c.s0[2]) * e + Math.sin(a) * sw);
      c.m.rotation.set(t * c.spin + c.ph, t * c.spin * 0.7, 0);
    }
  };
}
let STAR = null;
function starTex() {
  if (STAR) return STAR;
  const c = canvas(64, 64), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(190,230,255,0.9)'); g.addColorStop(1, 'rgba(120,190,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = i % 2 ? 7 : 30; x.lineTo(32 + Math.cos(a) * R, 32 + Math.sin(a) * R); }
  x.fill();
  STAR = new THREE.CanvasTexture(c); STAR.colorSpace = THREE.SRGBColorSpace; return STAR;
}
// twinkling forcefield sparkles around a point (Roblox spawn forcefield look)
export function sparkles(scene, center, n = 40, seed = 4, spread = [3, 6, 3]) {
  const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: i % 3 ? '#9fd8ff' : '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.renderOrder = 5; scene.add(s);
    list.push({ s, o: [(r() - 0.5) * spread[0], r() * spread[1], (r() - 0.5) * spread[2]], ph: r() * 6, sz: 0.25 + r() * 0.35, up: 0.4 + r() * 0.8 });
  }
  return (amt, t) => {
    for (const p of list) {
      const tw = 0.5 + 0.5 * Math.sin(t * 9 + p.ph);
      p.s.visible = amt > 0.01;
      p.s.position.set(center[0] + p.o[0], center[1] + ((p.o[1] + t * p.up) % spread[1]), center[2] + p.o[2]);
      p.s.scale.setScalar(p.sz * amt * (0.4 + tw));
      p.s.material.opacity = amt * (0.35 + 0.65 * tw);
    }
  };
}

// ---------- props ----------
export function crackDecal(x, z, size = 7, seed = 2) {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(seed);
  g.strokeStyle = '#0c0c0e'; g.lineCap = 'round'; g.lineJoin = 'miter';
  // thick black star crack: tapered wedges radiating from a dark core (Gneef 8a-c)
  g.fillStyle = '#0c0c0e';
  for (let i = 0; i < 10; i++) {
    let a = i / 10 * Math.PI * 2 + (r() - 0.5) * 0.4, x0 = 256, y0 = 256, w = 30;
    for (let k = 0; k < 4; k++) {
      a += (r() - 0.5) * 0.6; const d = 30 + r() * 26;
      const x1 = x0 + Math.cos(a) * d, y1 = y0 + Math.sin(a) * d, nx = -Math.sin(a), ny = Math.cos(a);
      g.beginPath(); g.moveTo(x0 + nx * w / 2, y0 + ny * w / 2); g.lineTo(x1 + nx * w * 0.3, y1 + ny * w * 0.3); g.lineTo(x1 - nx * w * 0.3, y1 - ny * w * 0.3); g.lineTo(x0 - nx * w / 2, y0 - ny * w / 2); g.fill();
      x0 = x1; y0 = y1; w *= 0.6;
    }
  }
  g.beginPath(); g.ellipse(256, 256, 62, 50, 0, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true; return m;
}
export function signTex(lines, { bg = '#c8202a', fg = '#ffffff', w = 256, h = 160 } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(h / (lines.length + 1.2))}px Tag`;
  lines.forEach((l, i) => g.fillText(l, w / 2, h * (i + 1) / (lines.length + 1)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function streetSign(x, z, text = 'MAIN ST', rot = 0) {
  const g = new THREE.Group(), m = STD({ color: '#3a3f44', metalness: 0.5, roughness: 0.5 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 8), m); p.position.y = 4.5; p.castShadow = true; g.add(p);
  const s = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 0.08), [m, m, m, m, STD({ map: signTex([text], { bg: '#1f7a3a', w: 360, h: 80 }) }), STD({ map: signTex([text], { bg: '#1f7a3a', w: 360, h: 80 }) })]);
  s.position.set(1.6, 8.6, 0); g.add(s);
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}
export function suv(x, z, color = '#f4f4f2', rot = 0) { // white SUV from shot 4 (taller, rounder than the sedan)
  const g = new THREE.Group();
  const paint = STD({ color, metalness: 0.45, roughness: 0.18, envMapIntensity: 1.6 });
  const glass = STD({ color: '#10161f', metalness: 0.85, roughness: 0.06, envMapIntensity: 1.4 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(5.6, 2.2, 12, 5, 0.9), paint); body.position.y = 2.1; body.castShadow = body.receiveShadow = true; g.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(5.0, 1.9, 7.2, 5, 0.8), glass); cab.position.set(0, 3.6, -0.6); cab.castShadow = true; g.add(cab);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.3, 5.8, 2, 0.14), paint); roof.position.set(0, 4.55, -0.8); g.add(roof);
  const tire = STD({ color: '#111', roughness: 0.85 }), rim = STD({ color: '#2a2d33', metalness: 0.9, roughness: 0.25 });
  for (const [tx, tz] of [[-2.55, 3.8], [2.55, 3.8], [-2.55, -3.9], [2.55, -3.9]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.9, 28), tire); t.rotation.z = Math.PI / 2; t.position.set(tx, 1.25, tz); t.castShadow = true; g.add(t);
    const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.94, 10), rim); rr.rotation.z = Math.PI / 2; rr.position.set(tx, 1.25, tz); g.add(rr);
  }
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}
// Catalogue-style Roblox car (r9; Gneef's maps use detailed sedans/SUVs, e.g. the red Fusion in shot 6): ONE smooth
// side profile with cut wheel arches, extruded with rounded edges; the greenhouse tapers in above the belt line;
// roof and pillars stay body colour with dark tinted glass laid over the side windows, windscreen and rear window;
// light silver split-spoke alloys; clear-coat paint. Front = +z, like world.car. Wheels touch y = 0.
const CAR = {
  sedan: {
    W: 4.9, R: 1.15, AX: 3.45, y0: 0.75, belt: 2.6, top: 3.9, arch: 1.62, start: -5.35,
    path: (s) => { s.lineTo(5.3, 0.75); s.quadraticCurveTo(5.72, 0.8, 5.72, 1.3); s.lineTo(5.66, 1.85); s.quadraticCurveTo(5.6, 2.12, 5.2, 2.2);
      s.quadraticCurveTo(3.6, 2.45, 2.0, 2.6); s.lineTo(0.35, 3.72); s.quadraticCurveTo(-1.1, 3.92, -2.6, 3.75); s.lineTo(-4.5, 2.78);
      s.quadraticCurveTo(-5.2, 2.72, -5.45, 2.5); s.lineTo(-5.62, 2.0); s.quadraticCurveTo(-5.7, 1.0, -5.35, 0.75); },
    shield: [[2.0, 2.6], [0.35, 3.72]], rear: [[-2.6, 3.75], [-4.5, 2.78]],
    win: [[[1.78, 2.72], [0.42, 3.6], [-0.85, 3.66], [-0.85, 2.72]], [[-1.1, 2.72], [-1.1, 3.66], [-2.5, 3.62], [-4.2, 2.82]]],
    seams: [1.55, -0.97, -3.45], handles: [0.75, -1.75], head: [5.95, 1.95], tail: [-5.9, 2.25],
  },
  suv: {
    W: 5.4, R: 1.35, AX: 3.9, y0: 0.95, belt: 3.45, top: 4.95, arch: 1.85, start: -5.9,
    path: (s) => { s.lineTo(5.75, 0.95); s.quadraticCurveTo(6.2, 1.0, 6.2, 1.6); s.lineTo(6.15, 2.6); s.quadraticCurveTo(6.1, 2.95, 5.6, 3.05);
      s.quadraticCurveTo(4.0, 3.3, 2.3, 3.45); s.lineTo(0.6, 4.75); s.quadraticCurveTo(-1.5, 5.0, -3.0, 4.75); s.lineTo(-5.3, 3.55);
      s.quadraticCurveTo(-5.9, 3.45, -6.1, 3.1); s.lineTo(-6.2, 2.0); s.quadraticCurveTo(-6.25, 1.1, -5.9, 0.95); },
    shield: [[2.3, 3.45], [0.6, 4.75]], rear: [[-3.0, 4.75], [-5.3, 3.55]],
    win: [[[2.1, 3.57], [0.68, 4.62], [-1.0, 4.68], [-1.0, 3.57]], [[-1.25, 3.57], [-1.25, 4.68], [-2.9, 4.64], [-5.0, 3.62]]],
    seams: [1.85, -1.12, -3.9], handles: [0.9, -2.0], head: [6.42, 2.75], tail: [-6.48, 2.9],
  },
};
export function carModel(kind = 'sedan', color = '#d8141c') {
  const P = CAR[kind] || CAR.sedan, { W, R, AX, y0, belt, top } = P, bs = 0.3, depth = W - 2 * bs;
  const f = (y) => (y <= belt ? 1 : 1 - 0.17 * (y - belt) / (top - belt)); // greenhouse taper
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.15, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#151b24', metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const trim = STD({ color: '#141518', roughness: 0.55 }), chrome = STD({ color: '#dcdfe4', metalness: 0.35, roughness: 0.3 });
  // body: profile with arches cut around both axles (arch radius minus the bevel still clears the tyre)
  const s = new THREE.Shape(); s.moveTo(P.start, y0);
  for (const ax of [-AX, AX]) { s.lineTo(ax - P.arch, y0); s.lineTo(ax - P.arch, R); s.absarc(ax, R, P.arch, Math.PI, 0, true); s.lineTo(ax + P.arch, y0); }
  P.path(s);
  let geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bs, bevelThickness: bs, bevelSegments: 5, curveSegments: 20 });
  geo.rotateY(-Math.PI / 2); geo.translate(depth / 2, 0, 0);
  const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) * f(pa.getY(i)));
  geo.deleteAttribute('uv'); geo = mergeVertices(geo, 1e-4); geo.computeVertexNormals(); // smooth shading, not facets
  const body = new THREE.Mesh(geo, paint); body.castShadow = body.receiveShadow = true; g.add(body);
  // side windows on the (tapered) flat flanks, split by a body-colour B pillar
  for (const poly of P.win) for (const sg of [-1, 1]) {
    const wg = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([a, b]) => new THREE.Vector2(a, b)))), wp = wg.attributes.position;
    for (let i = 0; i < wp.count; i++) { const a = wp.getX(i), b = wp.getY(i); wp.setXYZ(i, sg * ((W / 2) * f(b) + 0.03), b, a); }
    wg.computeVertexNormals(); g.add(new THREE.Mesh(wg, glass));
  }
  // windscreen and rear window: quads lying on the extruded top surface (offset out past the bevel)
  const pane = ([ax, ay], [bx, by], shrink = 0.18) => {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L, o = bs + 0.03;
    const a = [ax + dx / L * shrink + nx * o, ay + dy / L * shrink + ny * o], b = [bx - dx / L * shrink + nx * o, by - dy / L * shrink + ny * o];
    const ha = (depth / 2 - 0.12) * f(a[1]), hb = (depth / 2 - 0.12) * f(b[1]);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-ha, a[1], a[0], ha, a[1], a[0], hb, b[1], b[0], -hb, b[1], b[0]], 3));
    q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); g.add(new THREE.Mesh(q, glass));
  };
  pane(...P.shield); pane(...P.rear);
  // door shut lines, handles, mirrors
  for (const sg of [-1, 1]) {
    for (const z of P.seams) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, belt - y0 - 0.45, 0.05), trim); m.position.set(sg * (W / 2 + 0.01), (belt + y0 + 0.25) / 2, z); g.add(m); }
    for (const z of P.handles) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.5), chrome); m.position.set(sg * (W / 2 + 0.03), belt - 0.32, z); g.add(m); }
    const mir = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.55, 2, 0.1), paint); mir.position.set(sg * (W / 2 + 0.18), belt + 0.2, P.shield[0][0] - 0.35); mir.castShadow = true; g.add(mir);
  }
  // alloys: dark tyre with a rounded sidewall, light silver 5 x 2 split spokes, rim lip, hub cap
  const tyre = STD({ color: '#1a1a1c', roughness: 0.9 }), rimM = STD({ color: '#d4d7dc', metalness: 0.35, roughness: 0.3 }), well = STD({ color: '#2b2d31', roughness: 0.6 });
  for (const zx of [AX, -AX]) for (const sg of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sg * (W / 2 - 0.45), R, zx); g.add(w);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.85, 32), tyre); t.rotation.z = Math.PI / 2; t.castShadow = true; w.add(t);
    const side = new THREE.Mesh(new THREE.TorusGeometry(R * 0.84, R * 0.15, 10, 32), tyre); side.rotation.y = Math.PI / 2; side.position.x = sg * 0.33; w.add(side);
    const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.7, 32), well); face.rotation.y = sg * Math.PI / 2; face.position.x = sg * 0.4; w.add(face);
    for (let k = 0; k < 10; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, R * 0.6, 0.12), rimM); sp.geometry.translate(0, R * 0.36, 0);
      sp.position.x = sg * 0.43; sp.rotation.x = Math.floor(k / 2) * Math.PI * 2 / 5 + (k % 2 ? 0.13 : -0.13); w.add(sp);
    }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.69, 0.05, 6, 32), rimM); lip.rotation.y = Math.PI / 2; lip.position.x = sg * 0.42; w.add(lip);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 16), rimM); cap.rotation.z = Math.PI / 2; cap.position.x = sg * 0.45; w.add(cap);
  }
  // lamps and grille
  for (const sg of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 0.12), STD({ color: '#f4f4f0', emissive: '#fff4dc', emissiveIntensity: 0.5, roughness: 0.2 })); hl.position.set(sg * (W / 2 - 0.8), P.head[1], P.head[0]); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 0.12), STD({ color: '#8e0c10', emissive: '#d81010', emissiveIntensity: 0.45, roughness: 0.25 })); tl.position.set(sg * (W / 2 - 0.8), P.tail[1], P.tail[0]); g.add(tl);
  }
  const gr = new THREE.Mesh(new THREE.BoxGeometry(W * 0.45, 0.45, 0.1), trim); gr.position.set(0, P.head[1] - 0.55, P.head[0] - 0.02); g.add(gr);
  return g;
}
function carModelV1(kind = 'sedan', color = '#d8141c') { // r8 and earlier; unused, kept until r9 is confirmed better
  const suvK = kind === 'suv';
  const L = suvK ? 12 : 11, W = suvK ? 5.4 : 4.9, R = suvK ? 1.28 : 1.1, AX = suvK ? 3.9 : 3.5;
  const body = suvK
    ? [[-6.0, 1.3], [6.0, 1.3], [6.15, 1.6], [6.15, 2.6], [5.6, 3.05], [2.7, 3.3], [-5.5, 3.3], [-6.1, 3.0], [-6.15, 1.5]]
    : [[-5.5, 0.9], [5.5, 0.9], [5.75, 1.2], [5.78, 1.9], [5.3, 2.3], [2.0, 2.68], [-4.4, 2.78], [-5.35, 2.65], [-5.65, 2.2], [-5.65, 1.1]];
  const cabin = suvK
    ? [[2.7, 3.2], [0.9, 4.85], [-5.1, 4.92], [-5.55, 3.2]]
    : [[2.0, 2.58], [-0.1, 4.08], [-2.4, 4.12], [-4.45, 2.7]]; // long raked windscreen, fastback rear
  // smooth=true runs a spline through the upper points (rounded hood/roof); the first edge stays straight
  const ext = (pts, depth, bevel, smooth = false) => {
    const V = pts.map(([x, y]) => new THREE.Vector2(x, y));
    let s;
    if (smooth) { s = new THREE.Shape(); s.moveTo(V[0].x, V[0].y); s.lineTo(V[1].x, V[1].y); s.splineThru(V.slice(2)); s.closePath(); }
    else s = new THREE.Shape(V);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 24 });
    g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); g.computeVertexNormals(); return g;
  };
  const g = new THREE.Group();
  // clear-coat paint and sky-reflecting tinted glass (never pure black)
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 2.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#46586c', metalness: 0.5, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.6 });
  const trim = STD({ color: '#15171b', roughness: 0.5 });
  // shape the extrusions: body sides bulge slightly at the shoulder, greenhouse tapers inward toward the roof
  const bodyGeo = ext(body, W - 1.0, 0.5, true), cabGeo = ext(cabin, W - 1.3, 0.25, !suvK);
  const yBelt = suvK ? 3.2 : 2.6, yRoof = suvK ? 4.95 : 4.0, yMid = suvK ? 2.3 : 1.8;
  const shape = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * fn(p.getY(i))); geo.computeVertexNormals(); };
  shape(bodyGeo, (y) => 1 - 0.07 * Math.pow((y - yMid) / 1.2, 2));
  shape(cabGeo, (y) => 1 - 0.2 * Math.max(0, (y - yBelt) / (yRoof - yBelt)));
  const b = new THREE.Mesh(bodyGeo, paint); b.castShadow = b.receiveShadow = true; g.add(b);
  const c = new THREE.Mesh(cabGeo, glass); c.castShadow = true; g.add(c);
  // roof panel + B pillars in body colour over the glass
  const roofPts = suvK ? [[0.95, 4.82], [-5.1, 4.9], [-5.12, 5.02], [0.9, 4.96]] : [[-0.05, 3.94], [-2.3, 3.96], [-2.34, 4.08], [-0.1, 4.06]];
  const rf = new THREE.Mesh(ext(roofPts, W - 1.0, 0.12), paint); g.add(rf);
  for (const s of [-1, 1]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.12, suvK ? 1.6 : 1.15, suvK ? 0.45 : 0.4), paint);
    bp.position.set(s * (W - 1.2) / 2 + s * 0.2, suvK ? 4.05 : 3.3, suvK ? -1.4 : -1.2); g.add(bp);
  }
  // body detail that sells a "real" catalogue car: chrome window line, door seams, mirrors, sills
  const chrome = STD({ color: '#d8dce2', metalness: 1, roughness: 0.2 });
  const cab0 = cabin[cabin.length - 1][0], cab1 = cabin[0][0], cabL = cab1 - cab0, cabZ = (cab0 + cab1) / 2;
  for (const s of [-1, 1]) {
    const xw = s * ((W - 1.3) / 2 + 0.24);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, cabL * 0.98), chrome); cl.position.set(xw, yBelt - 0.06, cabZ); g.add(cl);
    for (const dz of suvK ? [1.6, -1.2, -3.8] : [1.4, -1.1]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, yBelt - (suvK ? 1.6 : 1.2), 0.05), trim);
      seam.position.set(s * ((W - 1.0) / 2 + 0.47), (yBelt + (suvK ? 1.6 : 1.2)) / 2, dz); g.add(seam);
    }
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), paint); mir.position.set(s * (W / 2 + 0.1), yBelt + 0.15, cab1 - 0.5); g.add(mir);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, L * 0.55), trim); sill.position.set(s * ((W - 1.0) / 2 + 0.47), (suvK ? 1.5 : 1.08), 0); g.add(sill);
  }
  // wheel arches (dark), tyres, 5-spoke rims
  const tyre = STD({ color: '#141414', roughness: 0.85 }), rim = STD({ color: '#c3c6cb', metalness: 0.95, roughness: 0.25 });
  for (const zx of [AX, -AX]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * (W / 2 - 0.35), R, zx); g.add(w);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.85, 28), tyre); t.rotation.z = Math.PI / 2; t.castShadow = true; w.add(t);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.66, 0.1, 28), STD({ color: '#2a2c30', metalness: 0.6, roughness: 0.4 })); disc.rotation.z = Math.PI / 2; disc.position.x = s * 0.4; w.add(disc);
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, R * 0.62, 0.16), rim); sp.geometry.translate(0, R * 0.31, 0);
      sp.position.x = s * 0.47; sp.rotation.x = k * Math.PI * 2 / 5; w.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.66, 0.06, 28, 1, true), rim); hub.rotation.z = Math.PI / 2; hub.position.x = s * 0.47; w.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), rim); cap.rotation.z = Math.PI / 2; cap.position.x = s * 0.5; w.add(cap);
  }
  // lights, grille, plate
  const front = suvK ? 6.18 : 5.74, rear = suvK ? -6.18 : -5.64, ly = suvK ? 2.55 : 1.85;
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.12), STD({ color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 0.7 })); hl.position.set(s * (W / 2 - 0.9), ly, front); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.12), STD({ color: '#9a0d10', emissive: '#e01010', emissiveIntensity: 0.5 })); tl.position.set(s * (W / 2 - 0.9), ly + 0.25, rear); g.add(tl);
  }
  const gr = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.45, 0.1), trim); gr.position.set(0, ly - 0.45, front); g.add(gr);
  for (const [z, sgn] of [[rear - 0.02, -1], [front + 0.02, 1]]) {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.06), STD({ color: '#f2f2f2', roughness: 0.6 })); pl.position.set(0, ly - (sgn < 0 ? 0.35 : 0.85), z); g.add(pl);
  }
  return g;
}
export function hydrant(x, z) {
  const g = new THREE.Group(), m = STD({ color: '#c8231e', roughness: 0.45, metalness: 0.2 });
  const add = (geo, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.42, 0.5, 1.6, 14), 0.8); add(new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 1.6);
  const n = add(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 10), 1.1); n.rotation.z = Math.PI / 2;
  g.position.set(x, 0, z); return g;
}
// round leafy canopy (Gneef's plaza trees): clustered smooth spheres in two greens
export function roundTree(x, z, s = 1, seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 7, 8), STD({ color: '#6b4a2e', roughness: 0.9 })); t.position.y = 3.5; t.castShadow = true; g.add(t);
  const ms = [STD({ color: '#4f7a2a', roughness: 0.85 }), STD({ color: '#5f8c34', roughness: 0.85 }), STD({ color: '#436c24', roughness: 0.85 })];
  for (let i = 0; i < 11; i++) {
    const rad = 1.6 + r() * 1.3, a = r() * Math.PI * 2, d = r() * 2.4;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 2), ms[i % 3]);
    b.position.set(Math.cos(a) * d, 7.4 + r() * 2.6, Math.sin(a) * d); b.scale.y = 0.8; b.castShadow = true; b.receiveShadow = true; g.add(b);
  }
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
export function mailbox(x, z, rot = 0) {
  const g = new THREE.Group(), m = STD({ color: '#1f4fa8', roughness: 0.45, metalness: 0.2 });
  const b = new THREE.Mesh(new RoundedBoxGeometry(2.2, 3.0, 2.0, 4, 0.5), m); b.position.y = 2.3; b.castShadow = true; g.add(b);
  for (const s of [-0.8, 0.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 1.6), STD({ color: '#183c80' })); l.position.set(s, 0.45, 0); g.add(l); }
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}
export function fountain(x, z) {
  const g = new THREE.Group(), s = STD({ color: '#cbb48c', roughness: 0.7 }), w = STD({ color: '#7fb7d8', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.85 });
  const add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(4, 4.2, 1.0, 32), s, 0.5); add(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 32), w, 0.95);
  add(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 16), s, 2.0); add(new THREE.CylinderGeometry(2.0, 1.2, 0.5, 24), s, 3.3);
  add(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 12), s, 4.2); add(new THREE.CylinderGeometry(1.1, 0.7, 0.35, 20), s, 5.0);
  g.position.set(x, 0, z); return g;
}

// mid-grey Roblox asphalt: flat #626367 with fine grain and a few soft darker patches
export function greyRoad(seed) {
  const w = 512, c = canvas(w, w), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#56585e'; g.fillRect(0, 0, w, w); // r12: neutral-cool so the warm grade lands on Gneef's ~#4b4b4d, not brown
  const img = g.getImageData(0, 0, w, w), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(30,30,34,0.09)'; g.beginPath(); g.ellipse(r() * w, r() * w, 40 + r() * 70, 14 + r() * 30, r() * 3, 0, 7); g.fill(); }
  return c;
}
const roadMat = (seed, rep) => STD({ map: toTex(greyRoad(seed), { repeat: rep }), roughness: 0.9 });

// ---------- sets ----------
// City street from shots 1/3/4: road running away from the camera (-z) to a T-junction, sidewalks, glass blocks
// with horizontal bands lining both sides and closing the end, slab trees, umbrella cart, MAIN ST sign.
export function street(scene, seed = 11, { endZ = -70 } = {}) {
  const r = rng(seed);
  // Gneef's road is mid-grey (~#5f6266 in sun), lighter than the shared asphalt texture
  const roadM = (rep) => STD({ map: toTex(greyRoad(seed), { repeat: rep }), roughness: 0.9 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(26, 260), roadM([2.6, 26]));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -60); road.receiveShadow = true; scene.add(road);
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(400, 24), roadM([40, 2.4]));
  cross.rotation.x = -Math.PI / 2; cross.position.set(0, 0.005, endZ + 6); cross.receiveShadow = true; scene.add(cross);
  const yel = STD({ color: '#e8c330', roughness: 0.7 });
  for (let z = 30; z > endZ + 20; z -= 8) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.6), yel); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.02, z); scene.add(l); }
  const swM = STD({ map: toTex(concrete(seed), { repeat: [2, 30] }), roughness: 0.9 });
  const kerbM = STD({ color: '#a9a69e', roughness: 0.85 });
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 220), swM); sw.position.set(s * 20, 0.25, -50 + (endZ + 70)); sw.receiveShadow = true; scene.add(sw);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 220), kerbM); k.position.set(s * 13.1, 0.27, -50 + (endZ + 70)); k.receiveShadow = true; scene.add(k);
  }
  const far = new THREE.Mesh(new THREE.BoxGeometry(400, 0.5, 18), swM); far.position.set(0, 0.25, endZ - 13); far.receiveShadow = true; scene.add(far);
  // end of the street (r9, Gneef 1b/3a): a big navy banded-glass block CLOSES the street just past the junction,
  // tan/stone mid-rises flank it, taller glass towers rise behind
  // r12 (critic: one flat navy grid filled 50-70% of frame, no sky): the closing block is LOW (36), and the towers
  // behind are separate masses at different depths with gaps, so sky shows over the right half and between towers
  scene.add(bandedGlass(84, 36, 30, 2, endZ - 30, seed));
  scene.add(bandedGlass(40, 100, 30, -26, endZ - 120, seed + 3));
  scene.add(bandedGlass(40, 95, 24, -62, endZ - 40, seed + 5));
  scene.add(building('stone', 34, 46, 24, -26, endZ - 32, 61));
  scene.add(building('tan', 30, 34, 24, 30, endZ - 30, 77));
  scene.add(building('tan', 26, 52, 24, 22, endZ - 70, 79));
  scene.add(building('glass', 30, 150, 26, 74, endZ - 150, 41));
  scene.add(building('glass', 26, 120, 26, -54, endZ - 170, 42, { round: true }));
  // blocks along both sides of the road: tan/brick on the left, glass on the right, alternating further back
  let i = 0;
  for (const s of [-1, 1]) for (let z = 10; z > endZ - 6; z -= 32, i++) {
    const kind = (s < 0) === (i % 2 === 0) ? (r() < 0.5 ? 'tan' : 'stone') : 'glass';
    const h = 30 + r() * 70;
    scene.add(building(kind, 28, h, 30, s * 42, z - 14, Math.floor(r() * 1000), { rot: s * Math.PI / 2 }));
  }
  for (let z = 14; z > endZ; z -= 18) for (const s of [-1, 1]) { const tr = (z / 18) % 2 ? slabTree(s * 16, z + r() * 4, 1.05 + r() * 0.25, Math.floor(r() * 50)) : roundTree(s * 16.5, z + r() * 4, 0.9, Math.floor(r() * 50)); tr.position.y = 0.5; scene.add(tr); }
  for (let z = 4; z > endZ; z -= 36) for (const s of [-1, 1]) { const l = lamp(s * 14.2, z); l.rotation.y = s > 0 ? Math.PI : 0; l.position.y = 0.5; scene.add(l); }
  // street clutter within ~15 studs of the usual camera spots (Gneef's maps are dense)
  const onSW = (o) => { o.position.y = 0.5; scene.add(o); return o; };
  onSW(umbrella(-17, -22)); onSW(umbrella(-19, -8, '#2a6fd6'));
  onSW(streetSign(-14, -12));
  onSW(hydrant(-14.2, -2)); onSW(hydrant(14.2, -30));
  const stand = hotdogStandLite(-19, -15); onSW(stand);
  onSW(palm(18, -4, 0.9, 3)); onSW(palm(-17.5, 6, 0.9, 5));
  onSW(bench(19, -16, -Math.PI / 2));
  return { endZ };
}
// glass block with the light horizontal floor bands seen in shots 1 and 3
function hotdogStandLite(x, z) { // small cart with striped umbrella (left kerb in Gneef 1b)
  const g = new THREE.Group();
  const cart = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.4, 2, 3, 0.2), STD({ color: '#e8e2d4', roughness: 0.5 })); cart.position.y = 1.6; cart.castShadow = true; g.add(cart);
  const band = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.6, 2.05), STD({ color: '#d8322a' })); band.position.y = 2.2; g.add(band);
  for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16), STD({ color: '#222' })); wh.rotation.x = Math.PI / 2; wh.position.set(s * 1.1, 0.4, 1.05); g.add(wh); }
  const u = umbrella(0, 0, '#d8322a', '#ffffff'); u.scale.setScalar(0.6); g.add(u);
  g.position.set(x, 0, z); return g;
}
export function bandedGlass(w, h, d, x, z, seed) {
  // one texture tile = 2 floors x 6 bays: blue window strip with sky gradient + darker reflections,
  // teal-green spandrel band with a light lip, slim dark navy mullions (Gneef 1b/3a office block)
  const c = canvas(512, 512), g = c.getContext('2d'), rr = rng(seed);
  for (let f = 0; f < 2; f++) {
    const y0 = f * 256;
    for (let b = 0; b < 6; b++) {
      const x0 = b * 512 / 6, gr = g.createLinearGradient(0, y0, 0, y0 + 180);
      const k = rr();
      // r12: lighter, sky-reflecting panes (critic: Gneef's glass runs ~#6fa3d6 at the bottom to #a9d2f0 at the top)
      gr.addColorStop(0, k < 0.3 ? '#a9d2f0' : '#86b6e4'); gr.addColorStop(1, k < 0.6 ? '#4f86c6' : '#5e94d0');
      g.fillStyle = gr; g.fillRect(x0, y0, 512 / 6, 184);
      if (rr() < 0.25) { g.fillStyle = 'rgba(20,40,80,0.35)'; g.fillRect(x0 + 6, y0 + 40, 512 / 6 - 12, 140); }
    }
    // dark navy spandrels; a thin teal ledge with a light lip only every other floor (Gneef 3a)
    g.fillStyle = '#2d4f7c'; g.fillRect(0, y0 + 184, 512, 72);
    if (f === 0) { g.fillStyle = '#3f8f86'; g.fillRect(0, y0 + 184, 512, 26); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, y0 + 184, 512, 5); }
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y0 + 250, 512, 6);
  }
  g.fillStyle = '#16233a'; for (let b = 0; b <= 6; b++) g.fillRect(b * 512 / 6 - 6, 0, 12, 512);
  // lit, mid-blue glass (Gneef 1b/3a): mostly diffuse so the sunlit facade reads light, a little sky reflection
  const mat = (rw, rh) => { const m = STD({ map: toTex(c, { repeat: [rw, rh] }), metalness: 0.15, roughness: 0.3, envMapIntensity: 1.0 }); m.color.setScalar(1.15); return m; };
  const sx = Math.max(1, Math.round(w / 18)), sz = Math.max(1, Math.round(d / 18)), sy = Math.max(1, Math.round(h / 9));
  const roof = STD({ color: '#8e98a4', roughness: 0.9 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat(sz, sy), mat(sz, sy), roof, roof, mat(sx, sy), mat(sx, sy)]);
  m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  const hut = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 6), STD({ color: '#b07a5a', roughness: 0.8 })); hut.position.set(x + w * 0.2, h + 2, z); grp.add(hut);
  return grp;
}

// Roblox brick (r9, Gneef 5a): 2.3:1 bricks in mixed orange / tan / salmon with pale mortar, ~0.31 stud per course.
// One 512 px tile = 16 courses x 8 bricks = 5 x 5 studs.
export function brickTex(seed, { palette = ['#d08a5c', '#c7764a', '#e0a072', '#b8683f', '#e5b98f', '#cf9466', '#d99a6c'], mortar = '#e9dccb' } = {}) {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) {
    const x = i * 64 + (row % 2) * 32, y = row * 32, col = palette[Math.floor(r() * palette.length)];
    const gr = g.createLinearGradient(0, y, 0, y + 28); gr.addColorStop(0, col); gr.addColorStop(1, shadeHex(col, -0.08 - r() * 0.06));
    g.fillStyle = gr; g.fillRect(x + 2, y + 2, 60, 27);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 2, y + 2, 60, 3);
  }
  return c;
}
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
// rust/grime band along the foot of a wall (Gneef 5a), transparent at the top
function grimeTex(seed) {
  const c = canvas(512, 128), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, y = 40 + r() * 88, rr = 4 + r() * 16;
    g.fillStyle = `rgba(${150 + r() * 50},${70 + r() * 30},${30 + r() * 20},${0.25 + r() * 0.45})`;
    g.beginPath(); g.ellipse(x, y, rr * 1.6, rr, 0, 0, 7); g.fill();
  }
  const fade = g.createLinearGradient(0, 0, 0, 70); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 512, 70);
  return c;
}

// Shop front from shot 5 (r9): orange brick wall, dark fascia on top, light teal windows set back in a recessed bay
// under a projecting brick header (soffit in shade), rust grime along the foot, dark paving, kerb + road below.
export function shopFront(scene, seed = 5, { signX = -8.6 } = {}) {
  const brickM = STD({ map: toTex(brickTex(seed), { repeat: [12, 4.4] }), roughness: 0.9 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 22, 2), brickM); wall.position.set(0, 11, -6); wall.receiveShadow = wall.castShadow = true; scene.add(wall);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(60, 2.4, 3.6), STD({ color: '#3b3029', roughness: 0.7 })); fascia.position.set(0, 18.6, -3.4); fascia.castShadow = true; scene.add(fascia);
  const winM = STD({ color: '#78b4bc', metalness: 0.2, roughness: 0.1, envMapIntensity: 1.2 }), frM = STD({ color: '#2a3333', roughness: 0.5 });
  const brickPiece = (w, h, d, x, y, z, rep) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), STD({ map: toTex(brickTex(seed + 1), { repeat: rep }), roughness: 0.9 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); };
  for (const wx of [-2, 12]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 0.3), winM); w.position.set(wx, 8.5, -4.9); scene.add(w);
    for (const fx of [-5, -1.6, 1.6, 5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10.4, 0.5), frM); f.position.set(wx + fx, 8.5, -4.8); scene.add(f); }
    for (const fy of [3.4, 13.6]) { const f = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.5, 0.5), frM); f.position.set(wx, fy, -4.8); scene.add(f); }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.2, 0.6), brickM); sill.position.set(wx, 1.6, -4.7); sill.castShadow = true; scene.add(sill);
    // recess: brick jambs either side and a deep header above, projecting 1.4 studs in front of the glass
    for (const sx of [-1, 1]) brickPiece(1.4, 14.6, 1.4, wx + sx * 5.7, 7.3, -4.3, [0.28, 2.9]);
    brickPiece(12.8, 3.0, 1.4, wx, 15.1, -4.3, [2.6, 0.6]);
  }
  const grime = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.2), new THREE.MeshStandardMaterial({ map: toTex(grimeTex(seed), { repeat: [6, 1] }), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  grime.position.set(0, 1.7, -4.98); scene.add(grime);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 0.15), [STD({ color: '#8a1a1e' }), STD({ color: '#8a1a1e' }), STD({ color: '#8a1a1e' }), STD({ color: '#8a1a1e' }), STD({ map: signTex(['CORNER', 'MART']) }), STD({ map: signTex(['CORNER', 'MART']) })]);
  sign.position.set(signX, 8.4, -2.8); sign.castShadow = true; scene.add(sign);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(80, 0.6, 12), STD({ map: toTex(concrete(seed), { repeat: [10, 1.5] }), roughness: 0.9 })); sw.material.color.set('#7a7b7f'); sw.position.set(0, 0.3, 1); sw.receiveShadow = true; scene.add(sw);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(80, 0.65, 0.7), STD({ color: '#d8d4cc', roughness: 0.8 })); kerb.position.set(0, 0.32, 7.2); kerb.receiveShadow = true; scene.add(kerb);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), roadMat(seed, [20, 4])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 27); road.receiveShadow = true; scene.add(road);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(200, 0.5), STD({ color: '#f2f0ea' })); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.02, 9.5); scene.add(line);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 24, 10), STD({ color: '#24302a', metalness: 0.5, roughness: 0.5 })); pole.position.set(2.9, 12, 1.6); pole.castShadow = true; scene.add(pole);
  // upper storeys + neighbours so a tilted-up camera still sees a street
  const up = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 14), brickM); up.position.set(0, 37, -12); scene.add(up);
}

// Glass storefront wall from shots 6/7: dark mullion grid over bright blue glass, tan brick pillars, hanging baskets.
export function glassWall(scene, seed = 6) {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(seed);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    // mid-blue glass, fairly flat (Gneef 6a-c reads ~#3c7cc0 -> #2a5d9e; r8's #1f4570 was too dark)
    const gr = g.createLinearGradient(0, j * 128, 0, j * 128 + 128); gr.addColorStop(0, '#4a8ad0'); gr.addColorStop(1, '#2a62a8');
    g.fillStyle = gr; g.fillRect(i * 128, j * 128, 128, 128);
    g.save(); g.globalAlpha = 0.08 + r() * 0.14; g.fillStyle = '#cfe6ff';
    g.beginPath(); const sx = i * 128 + 20 + r() * 40; g.moveTo(sx, j * 128); g.lineTo(sx + 30, j * 128); g.lineTo(sx - 10, j * 128 + 128); g.lineTo(sx - 40, j * 128 + 128); g.fill(); g.restore();
  }
  g.fillStyle = '#1b2433'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 9, 0, 18, 512); g.fillRect(0, i * 128 - 9, 512, 18); }
  // r13: Gneef 6a/7a panes are ~3.75 wide x 4.7 tall studs, bright mid-blue, between thick dark mullions
  const glassM = STD({ map: toTex(c, { repeat: [4, 1.6] }), metalness: 0.1, roughness: 0.18, envMapIntensity: 0.9 }); glassM.color.setScalar(1.2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 1), glassM); wall.position.set(0, 16, -6); wall.receiveShadow = true; scene.add(wall);
  const brick = canvas(128, 512), b = brick.getContext('2d');
  b.fillStyle = '#c9a36a'; b.fillRect(0, 0, 128, 512);
  for (let y = 0, row = 0; y < 512; y += 12, row++) for (let x = -(row % 2) * 16; x < 128; x += 32) { const k = r(); b.fillStyle = `rgb(${215 + k * 30},${175 + k * 30},${105 + k * 30})`; b.fillRect(x + 1, y + 1, 30, 10); }
  const pM = STD({ map: toTex(brick, { repeat: [1, 3] }), roughness: 0.9 });
  for (const px of [-18, 3, 24]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 30, 2.2), pM); p.position.set(px, 15, -5.4); p.castShadow = p.receiveShadow = true; scene.add(p); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(60, 1.6, 1.6), pM); base.position.set(0, 0.8, -5.2); base.receiveShadow = true; scene.add(base);
  // hanging baskets: wicker bowl on chains, leafy mound and trailing vines
  const leafs = [STD({ color: '#3f6f2a', roughness: 0.85 }), STD({ color: '#55862f', roughness: 0.85 })];
  const wick = STD({ color: '#9a6a32', roughness: 0.9 }), chain = STD({ color: '#2a2a2a', metalness: 0.6, roughness: 0.4 });
  for (const [bx, by, trail] of [[-6, 17.5, 1], [5.6, 16, 0], [-14, 18, 1]]) {
    const pot = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wick); pot.position.set(bx, by, -3.4); pot.castShadow = true; scene.add(pot);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 4), chain); ch.position.set(bx, by + 1.2, -3.4); scene.add(ch);
    for (let i = 0; i < 10; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + r() * 0.3, 1), leafs[i % 2]); l.position.set(bx + (r() - 0.5) * 1.8, by + 0.25 + r() * 0.5, -3.4 + (r() - 0.5) * 1.6); l.castShadow = true; scene.add(l); }
    if (trail) for (let v = 0; v < 6; v++) { const vx = bx + (r() - 0.5) * 1.8; for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + r() * 0.15, 1), leafs[(v + k) % 2]); l.position.set(vx + (r() - 0.5) * 0.3, by - 0.3 - k * 0.55 - v % 3 * 0.4, -3.2 + (r() - 0.5) * 0.8); scene.add(l); } }
  }
  const sw = new THREE.Mesh(new THREE.BoxGeometry(100, 0.6, 12), STD({ map: toTex(tiles(seed, { base: '#efe9dc', grout: '#d2cabb', n: 2 }), { repeat: [16, 2] }), roughness: 0.7 })); sw.position.set(0, 0.3, 0.5); sw.receiveShadow = true; scene.add(sw);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(100, 0.65, 0.8), STD({ color: '#bcb8b0', roughness: 0.8 })); kerb.position.set(0, 0.32, 6.6); scene.add(kerb);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), roadMat(seed, [20, 4])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 27); road.receiveShadow = true; scene.add(road);
  const up = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 10), glassM); up.position.set(0, 46, -10); scene.add(up);
}

export { car, building, slabTree, lamp, umbrella, hotdogStandLite };
