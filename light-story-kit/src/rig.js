// R6 avatar rig: 6 parts with Roblox's Motor6D joint offsets (1 three.js unit = 1 stud).
// COMBINED ENGINE (25 Oct 2026):
//   - joint hierarchy + pose API (setPose with intuitive angles) + animation library: Light kit (Cowork thread)
//   - head shape, face decal patch, Gneef face set, ribbon hair, clothing templates with baked shading,
//     contact shadows and the acting rules (heads locked unless speaking, blinks every 2-4 s, R6 walk):
//     PC thread (gneef3d/web character.js / face.js / acting.js / tex.js, round 13)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeHair } from './hair.js';
import { faceTexture } from './face.js';
import { clothTexture } from './cloth.js';

// ---------- head (PC thread): the classic R6 drum, R 0.62, H 1.22, corners 0.3 ----------
const HEAD_R = 0.62, HEAD_H = 1.22, HEAD_CT = 0.3, HEAD_CB = 0.3;
function headProfile(y) {
  const yb = -HEAD_H / 2 + HEAD_CB, yt = HEAD_H / 2 - HEAD_CT;
  if (y < yb) { const d = Math.min(1, (yb - y) / HEAD_CB); return HEAD_R - HEAD_CB + Math.sqrt(1 - d * d) * HEAD_CB; }
  if (y > yt) { const d = Math.min(1, (y - yt) / HEAD_CT); return HEAD_R - HEAD_CT + Math.sqrt(1 - d * d) * HEAD_CT; }
  return HEAD_R;
}
function headGeometry() {
  const pts = [], H = HEAD_H, yb = -H / 2 + HEAD_CB, yt = H / 2 - HEAD_CT;
  pts.push(new THREE.Vector2(0, -H / 2));
  for (let i = 1; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - HEAD_CB + Math.cos(a) * HEAD_CB, yb + Math.sin(a) * HEAD_CB)); }
  for (let i = 1; i < 8; i++) { const y = yb + (yt - yb) * i / 8; pts.push(new THREE.Vector2(headProfile(y), y)); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - HEAD_CT + Math.cos(a) * HEAD_CT, yt + Math.sin(a) * HEAD_CT)); }
  pts.push(new THREE.Vector2(0, H / 2));
  const g = new THREE.LatheGeometry(pts, 64); g.computeVertexNormals(); return g;
}
const HEADGEO = headGeometry();
// face patch: y -0.36..0.32 (the 0.68 height the decal canvas is drawn for), +-56 degrees round the front
const FACEGEO = (() => {
  const pts = []; for (let i = 0; i <= 24; i++) { const y = -0.36 + 0.68 * i / 24; pts.push(new THREE.Vector2(Math.max(headProfile(y), HEAD_R) + 0.004, y)); }
  return new THREE.LatheGeometry(pts, 48, -Math.PI / 3.2, 2 * Math.PI / 3.2);
})();
// Gneef draws the features ~1.5x larger than the base decal set (PC thread `bigFace`, eyes ~13% of head width).
// Zoom centred on the eyes+mouth group (canvas y ~356 of 560) so the mouth is never cropped.
const FACE_ZOOM = 1.5;
const zoomCache = new WeakMap();
function zoomed(tex) {
  let z = zoomCache.get(tex);
  if (!z) { const k = FACE_ZOOM; z = tex.clone(); z.repeat.set(1 / k, 1 / k); z.offset.set((1 - 1 / k) / 2, 0.364 - 0.5 / k); z.needsUpdate = true; zoomCache.set(tex, z); }
  return z;
}

// ---------- body parts (PC thread): bevelled boxes, one Roblox clothing template per face ----------
const MATS = new Map(); // one material set per outfit/part/side, shared by every copy of that outfit
function partMats(spec, part, side) {
  const key = `${spec.outfit}|${part}|${side}`;
  if (MATS.has(key)) return MATS.get(key);
  const faces = ['right', 'left', 'top', 'bottom', 'front', 'back']; // BoxGeometry group order +x,-x,+y,-y,+z,-z
  const m = faces.map(f => new THREE.MeshStandardMaterial({ map: clothTexture(spec, part, f, side), roughness: 0.82, metalness: 0 }));
  MATS.set(key, m); return m;
}
const partGeo = new Map();
function part(w, h, d, mats) {
  const key = `${w}x${h}x${d}`;
  if (!partGeo.has(key)) partGeo.set(key, new RoundedBoxGeometry(w, h, d, 3, 0.07));
  const m = new THREE.Mesh(partGeo.get(key), mats); m.castShadow = m.receiveShadow = true; return m;
}

// soft blob under the feet; main.js drops it onto whatever surface is below the character every frame
let CS = null;
function contactShadow() {
  if (!CS) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); CS = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ map: CS, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.userData.contact = true; m.userData.noDepth = true; return m;
}

// ---------- cast: PC-thread clothing spec format ----------
// torso/arm/leg: { color, pattern: 'knit'|'stripes', hem, collar, vneck, zip, buttons, pockets, belt, strap, hand, handFrom,
// sleeveTo + skin (short sleeves), cuff, shoe, sole }. hair: style name from hair.js. female: lashes face set.
const sleeves = (color, skin, kind) => kind === 'short' ? { color, sleeveTo: 0.32, skin, hand: skin, handFrom: 0.88 }
  : kind === 'none' ? { color: skin, noise: 0.02 } : { color, hand: skin, handFrom: 0.88 };
const fit = (o) => ({ ...o, torso: { color: o.shirt, ...(o.torsoX || {}) }, arm: { ...sleeves(o.shirt, o.skin, o.sleeves), ...(o.armX || {}) },
  leg: { color: o.pants, shoe: o.shoe || '#f2f2f2', sole: o.sole || '#3a2a22', ...(o.legX || {}) } });
export const OUTFITS = {
  // the String test's hero (Gneef's hero colours: orange swept hair, cream cable-knit, brown trousers)
  kid: fit({ skin: '#f08a48', shirt: '#eee7d8', sleeves: 'long', pants: '#6a3f22', shoe: '#c78f7e', hair: 'sweptPart', hairColor: '#f07a20', hairScale: [0.93, 0.9, 0.93],
    torsoX: { pattern: 'knit', hem: '#e4dac6' }, armX: { pattern: 'knit', handFrom: 0.8 } }),
  theo: fit({ skin: '#e9917f', shirt: '#1f5fd6', sleeves: 'short', pants: '#1c2230', hair: 'swept', hairSeed: 11, hairColor: '#17171b', torsoX: { collar: '#1a4fb4' } }),
  classic: fit({ skin: '#f5cd30', shirt: '#1f6fd0', sleeves: 'none', pants: '#8bc540', shoe: '#8bc540', sole: '#6a9a30', hair: null }),
  baker: fit({ skin: '#d98c6c', shirt: '#e35d6a', sleeves: 'short', pants: '#e35d6a', hair: 'messy', hairSeed: 9, hairColor: '#7a4524', torsoX: { pockets: true } }),
  mailman: fit({ skin: '#c88a64', shirt: '#2a49c4', sleeves: 'long', pants: '#2a49c4', hair: 'short', hairColor: '#2b1c14', torsoX: { buttons: true, belt: '#16161a' } }),
  farmer: fit({ skin: '#a8714f', shirt: '#7a5134', sleeves: 'short', pants: '#2c2016', hair: null, torsoX: { strap: '#3a2414' } }),
  milo: fit({ skin: '#ee9a5e', shirt: '#2f4a7a', sleeves: 'long', pants: '#686d78', hair: 'sweptPart', hairColor: '#6b3f22', hairScale: [0.93, 0.9, 0.93], torsoX: { hem: '#26406e' } }),
  dad: fit({ skin: '#d99a74', shirt: '#6f8a52', sleeves: 'short', pants: '#33333d', hair: 'short', hairColor: '#3a2418', torsoX: { collar: '#5f7a44' } }),
  teacher: fit({ skin: '#f0b896', shirt: '#8a3a5a', sleeves: 'long', pants: '#2a2a33', hair: 'long', hairColor: '#cfc8bf', female: true, torsoX: { vneck: '#f4e8ea' } }),
  bully: fit({ skin: '#c98a62', shirt: '#d9692b', sleeves: 'short', pants: '#2b3550', hair: 'sweptPart', hairColor: '#e8c85a', torsoX: { zip: '#b8521c' } }),
  coat: fit({ skin: '#e9e4dc', shirt: '#16161c', sleeves: 'long', pants: '#101014', shoe: '#0b0b0e', hair: null, hat: true, coat: true, torsoX: { buttons: true } }),
};

// ---------- acting clock (story.evaluate sets it every frame) + helpers ----------
let ACT_T = 0;
export function setActingTime(T) { ACT_T = T; }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const ss = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, a = hash(i + seed * 97), b = hash(i + 1 + seed * 97); return (a + (b - a) * ss(f)) * 2 - 1; }
// blinks every 2-4 s, 0.11 s long (PC thread acting.js)
function blinking(seed, t) {
  let tb = hash(seed) * 2, i = 0;
  while (tb < t + 0.2 && i < 400) { if (t >= tb && t < tb + 0.11) return true; tb += 2 + hash(seed * 7 + i++) * 2; }
  return false;
}
// story face names -> Gneef emotion + mouth state (0 closed, 1 half, 2 open)
const FACE_MAP = {
  smile: ['happy', 0], happy: ['happy', 1], talk: ['neutral', 2], talk2: ['neutral', 1], worried: ['worried', 0],
  shock: ['shock', 1], scream: ['shock', 2], sleep: ['blank', 0, true], flat: ['blank', 0], sad: ['sad', 0],
  angry: ['angry', 1], smirk: ['smug', 0], laugh: ['joy', 2], curious: ['neutral', 1], neutral: ['neutral', 0],
  determined: ['determined', 0], scared: ['scared', 1], evil: ['evil', 1], elated: ['elated', 2], dizzy: ['dizzy', 1], dead: ['dead', 1],
};
const NO_BLINK = new Set(['joy', 'dizzy', 'dead', 'wince']);

function mat(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...opts }); }

export function makeR6(outfitName = 'kid', seed = 1) {
  const o = OUTFITS[outfitName];
  const spec = { ...o, seed: 7, outfit: outfitName };
  const root = new THREE.Group(); root.name = 'R6_' + outfitName;
  const hip = new THREE.Group(); hip.position.y = 3; root.add(hip);
  const skinMat = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.62 });

  const torso = part(2, 2, 1, partMats(spec, 'torso', 0)); hip.add(torso);
  const neck = new THREE.Group(); neck.position.set(0, 1, 0); hip.add(neck);
  const head = new THREE.Group(); head.position.set(0, HEAD_H / 2 - 0.02, 0); neck.add(head);
  const headMesh = new THREE.Mesh(HEADGEO, skinMat); headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  // flat decal: fully rough and no environment reflection, so black ink never picks up a sky highlight
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 1, metalness: 0, envMapIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const faceMesh = new THREE.Mesh(FACEGEO, faceMat); faceMesh.renderOrder = 2; head.add(faceMesh);
  if (o.hair) {
    const hair = makeHair(o.hair, o.hairColor, o.hairSeed || 5);
    if (o.hairScale) hair.scale.set(...o.hairScale);
    head.add(hair);
  }
  // Roblox joints: shoulder C0 (+-1, 0.5, 0) on the torso, hip C0 (+-1, -1, 0)
  const shL = new THREE.Group(); shL.position.set(1, 0.5, 0); hip.add(shL);
  const shR = new THREE.Group(); shR.position.set(-1, 0.5, 0); hip.add(shR);
  const hpL = new THREE.Group(); hpL.position.set(1, -1, 0); hip.add(hpL);
  const hpR = new THREE.Group(); hpR.position.set(-1, -1, 0); hip.add(hpR);
  const armL = part(1, 2, 1, partMats(spec, 'arm', 1)); armL.position.set(0.5, -0.5, 0); shL.add(armL);
  const armR = part(1, 2, 1, partMats(spec, 'arm', 0)); armR.position.set(-0.5, -0.5, 0); shR.add(armR);
  const legL = part(1, 2, 1, partMats(spec, 'leg', 1)); legL.position.set(-0.5, -1, 0); hpL.add(legL);
  const legR = part(1, 2, 1, partMats(spec, 'leg', 0)); legR.position.set(0.5, -1, 0); hpR.add(legR);

  if (o.hat) { // top hat with a dark red band (the man in the coat)
    const hm = mat({ color: '#0d0d10', roughness: 0.5 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 28), hm); brim.position.y = 0.6; head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 1.15, 28), hm); crown.position.y = 1.2; head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.625, 0.635, 0.18, 28), mat({ color: '#5a1220', roughness: 0.6 })); band.position.y = 0.75; head.add(band);
  }
  if (o.coat) { // long coat tails hanging from the torso over the upper legs
    const cm = mat({ color: '#16161c', roughness: 0.7 });
    const tail = new THREE.Mesh(new RoundedBoxGeometry(2.12, 1.5, 1.12, 3, 0.07), cm); tail.position.set(0, -1.65, 0); hip.add(tail);
    const lap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.9, 0.02), mat({ color: '#2a2a33' })); lap.position.set(0, -0.95, 0.57); hip.add(lap);
  }
  root.traverse(m => { if (m.isMesh && m !== faceMesh) { m.castShadow = true; m.receiveShadow = true; } });
  root.add(contactShadow());

  let curKey = '';
  const ch = {
    root, hip, torso, neck, head, shL, shR, hpL, hpR, armL, armR, legL, legR, outfit: o, name: outfitName, faceMat,
    handPoint(side = 'R', out = new THREE.Vector3()) { root.updateMatrixWorld(true); return (side === 'R' ? armR : armL).localToWorld(out.set(0, -1.15, 0)); },
    setOpacity(k) {
      root.traverse(m => { if (m.isMesh && !m.userData.contact) { const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mm of ms) { if (mm === faceMat) { mm.opacity = k; continue; } mm.transparent = k < 1; mm.opacity = k; mm.depthWrite = k > 0.5; } } });
    },
    // Gneef face decal: emotion (eye shape) + mouth state; blinks automatically every 2-4 s
    setExpr(emo, open = 0, { blink = null, look = 0 } = {}) {
      const b = blink ?? (!NO_BLINK.has(emo) && blinking(seed * 13 + 7, ACT_T));
      const key = `${emo}|${open}|${b}|${look}`; if (key === curKey) return; curKey = key;
      faceMat.map = zoomed(faceTexture(emo, open, { blink: b, female: o.female, look })); faceMat.needsUpdate = true;
    },
    setFace(kind) { const [emo, open, shut] = FACE_MAP[kind] || ['neutral', 0]; ch.setExpr(emo, open, shut ? { blink: true } : {}); },
    // pose: angles in radians, intuitive signs (f = forward raise, o = outward raise)
    setPose(p = {}) {
      hip.position.set(p.hx || 0, 3 + (p.bob || 0), p.hz || 0);
      hip.rotation.set(p.lean || 0, p.twist || 0, p.roll || 0, 'YXZ');
      neck.rotation.set(p.nod || 0, p.look || 0, p.tilt || 0, 'YXZ');
      shL.rotation.set(-(p.aLf || 0), p.aLt || 0, (p.aLo || 0), 'XZY');
      shR.rotation.set(-(p.aRf || 0), p.aRt || 0, -(p.aRo || 0), 'XZY');
      hpL.rotation.set(-(p.lLf || 0), 0, (p.lLo || 0));
      hpR.rotation.set(-(p.lRf || 0), 0, -(p.lRo || 0));
    },
    backPoint(out = new THREE.Vector3()) { root.updateMatrixWorld(true); return torso.localToWorld(out.set(0, 0.55, -0.52)); },
    headPoint(out = new THREE.Vector3()) { root.updateMatrixWorld(true); return head.localToWorld(out.set(0, 0, 0)); },
  };
  ch.setPose({}); ch.setFace('smile');
  return ch;
}

// ---------- procedural animation library ----------
// Acting rules measured on Gneef's 30 fps footage by the PC thread (STYLE.md, acting.js):
//  - heads stay LOCKED to the torso unless the character is speaking (Roblox default animations);
//  - non-speaking characters hold a pose with almost no sway; no big nods;
//  - the R6 walk is stiff limbs swinging +-0.8 rad from shoulder/hip, arms opposite legs, a small step bob,
//    no torso twist or roll;
//  - speaking characters nod on the voice, turn ~10-15 degrees and tilt.
export const A = {
  walk(t, speed = 1, amp = 0.8) {
    const ph = t * 7 * speed, s = Math.sin(ph);
    return { aLf: s * amp * 0.95, aRf: -s * amp * 0.95, lLf: -s * amp, lRf: s * amp, bob: Math.abs(Math.cos(ph)) * 0.1 - 0.04 };
  },
  idle(t, seed = 0) { // breathing only: tiny bob, arms barely move, head locked
    const b = Math.sin(t * 2.4 + seed) * 0.5 + 0.5;
    return { bob: b * 0.02, aLo: 0.03 + b * 0.015, aRo: 0.03 + b * 0.015 };
  },
  // yanked upward: arms flail overhead, legs kick
  yanked(t, seed = 0) {
    const k = t * 9 + seed;
    return {
      aLo: 2.3 + Math.sin(k) * 0.35, aRo: 2.3 + Math.sin(k + 1.7) * 0.35, aLf: 0.3 + Math.sin(k * 0.7) * 0.3, aRf: 0.3 + Math.cos(k * 0.8) * 0.3,
      lLf: Math.sin(k * 1.1) * 0.7, lRf: -Math.sin(k * 1.1 + 0.6) * 0.7, lLo: 0.12, lRo: 0.12,
      lean: -0.18 + Math.sin(k * 0.5) * 0.06, nod: -0.25, tilt: Math.sin(k * 0.6) * 0.1,
    };
  },
  // gently carried: limp, swaying like a marionette
  carried(t, seed = 0) {
    const s = Math.sin(t * 1.6 + seed);
    return {
      aLo: 0.5 + s * 0.08, aRo: 0.5 - s * 0.08, aLf: 0.25, aRf: 0.25,
      lLf: 0.1 + s * 0.12, lRf: 0.05 - s * 0.12, lLo: 0.05, lRo: 0.05,
      nod: 0.45, tilt: s * 0.12, lean: 0.1, roll: s * 0.05,
    };
  },
  // speaking: the only time the head moves on its own (nods, ~10-15 deg turns, tilts) + a small arm gesture
  talk(t, seed = 0) {
    return {
      nod: noise1(t * 2.6, seed) * 0.07 + 0.03, look: noise1(t * 0.9, seed + 3) * 0.2, tilt: noise1(t * 1.1, seed + 7) * 0.09,
      lean: noise1(t * 0.6, seed + 11) * 0.03, aRf: 0.25 + noise1(t * 1.4, seed + 19) * 0.2, aRo: 0.12, aLo: 0.04, aLf: 0.05,
    };
  },
};

export function mix(a, b, k) {
  const out = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) out[key] = (a[key] || 0) * (1 - k) + (b[key] || 0) * k;
  return out;
}
export function add(...ps) {
  const out = {};
  for (const p of ps) for (const k in p) out[k] = (out[k] || 0) + p[k];
  return out;
}
