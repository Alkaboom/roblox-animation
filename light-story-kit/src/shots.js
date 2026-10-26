// Shot list for the test scene: opening 13.4s of "Everyone Has A String On Their Back",
// cut on the same timings as the reference (scene-detect cut list: 0, 2.30, 4.00, 5.87, 7.52, 9.25, 11.30).
import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { makeR6, A, add, mix } from './rig.js';
import { buildSuburb, buildBedroom } from './world.js';
import { sparkTex, smokeTex } from './tex.js';

// ---------- easing / helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const eio = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const eo = (k) => 1 - Math.pow(1 - k, 3);
export const ei = (k) => k * k * k;
export const back = (k, s = 1.70158) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const shake = (t, amp = 1, f = 1) => v3(
  (Math.sin(t * 1.3 * f) * 0.6 + Math.sin(t * 2.9 * f + 1) * 0.3 + Math.sin(t * 6.1 * f + 2) * 0.1) * amp,
  (Math.sin(t * 1.7 * f + 3) * 0.6 + Math.sin(t * 3.3 * f + 2) * 0.3 + Math.sin(t * 5.7 * f) * 0.1) * amp,
  0);

// mouth flaps ~3 per second with closed frames between (Gneef-style, not lip-sync)
export const talkFace = (T, seed = 0) => ['talk', 'smile', 'talk2', 'smile'][Math.floor(T * 3.2 + seed) % 4];

// ---------- glowing marionette string ----------
class GlowString {
  constructor(scene, color, width = 4) {
    this.mat = new LineMaterial({ color, linewidth: width, worldUnits: false, transparent: true, depthWrite: true, fog: false });
    this.mat.toneMapped = false;
    this.line = null; this.scene = scene; this.width = width;
    this.base = new THREE.Color(color);
  }
  set(a, b, { sag = 0, sway = 0, glow = 1, res } = {}) {
    const mid = a.clone().lerp(b, 0.12);
    const ctrl = mid.add(v3(sway, -sag, 0));
    const pts = [];
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const u = Math.pow(i / N, 2.2);
      const p = new THREE.Vector3().copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(ctrl, 2 * u * (1 - u)).addScaledVector(b, u * u);
      pts.push(p.x, p.y, p.z);
    }
    const g = new LineGeometry(); g.setPositions(pts);
    if (this.line) { this.line.geometry.dispose(); this.line.geometry = g; this.line.computeLineDistances(); }
    else { this.line = new Line2(g, this.mat); this.line.frustumCulled = false; this.scene.add(this.line); }
    this.mat.color.copy(this.base).multiplyScalar(glow);
    if (res) this.mat.resolution.copy(res);
  }
  visible(v) { if (this.line) this.line.visible = v; }
}

// spark burst sprite (where the strings snap tight)
function sparkSprite(scene) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: new THREE.Color(3, 2.6, 1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.userData.noDepth = true; s.visible = false; scene.add(s); return s;
}

export function makeShots(renderer) {
  const day = buildSuburb(renderer, false);
  const night = buildSuburb(renderer, true);
  const room = buildBedroom(renderer);
  const res = new THREE.Vector2(1080, 1920);
  const cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.1, 4000);

  // ----- day cast -----
  const kid = makeR6('kid', 1), theo = makeR6('theo', 2);
  const dayFolk = [makeR6('classic', 3), makeR6('baker', 4), makeR6('farmer', 5), makeR6('mailman', 6)];
  [kid, theo, ...dayFolk].forEach(c => day.scene.add(c.root));
  const dayColor = new THREE.Color(1.0, 0.86, 0.55);
  const dStr = new Map([kid, theo, ...dayFolk].map(c => [c, new GlowString(day.scene, dayColor, 3.2)]));
  const top = (a, k = 0) => v3(a.x * 0.6 + 6 + k * 3, 800, a.z + 120 + k * 10);

  // ----- night cast -----
  const nFolk = [makeR6('classic', 13), makeR6('baker', 14), makeR6('mailman', 16), makeR6('farmer', 15), makeR6('theo', 17)];
  nFolk.forEach(c => night.scene.add(c.root));
  const nightColor = new THREE.Color(1.0, 0.72, 0.32);
  const nStr = new Map(nFolk.map(c => [c, new GlowString(night.scene, nightColor, 3.6)]));
  const sparks = nFolk.map(() => sparkSprite(night.scene));
  const puffTex = smokeTex(5);
  const puffs = [];
  for (let i = 0; i < 5 * 4; i++) {
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#8a7ac0', transparent: true, depthWrite: false, opacity: 0 }));
    p.userData.noDepth = true; night.scene.add(p); puffs.push(p);
  }

  // ----- bedroom cast -----
  const sleeper = makeR6('classic', 23); room.scene.add(sleeper.root);
  const rStr = new GlowString(room.scene, nightColor, 4);

  const kidStart = 10, kidSpeed = 3.6;
  const tmp = new THREE.Vector3();

  const placeWalker = (c, x, z, yaw, t, speed = 1, extra = {}) => {
    c.root.position.set(x, 0, z); c.root.rotation.set(0, yaw, 0);
    c.setPose(add(A.walk(t, speed), extra));
  };
  const placeIdle = (c, x, z, yaw, t, seed, extra = {}) => {
    c.root.position.set(x, 0, z); c.root.rotation.set(0, yaw, 0);
    c.setPose(add(A.idle(t, seed), extra));
  };
  const dayStrings = (t, hide = []) => {
    let k = 0;
    for (const [c, s] of dStr) {
      const a = c.backPoint(tmp.clone());
      const sway = Math.sin(t * 1.1 + k) * 0.8;
      s.set(a, top(a, k), { sag: 1.2, sway, glow: 1.0, res });
      s.visible(!hide.includes(c)); k++;
    }
  };
  // background townsfolk choreography for day shots (continuous world time T)
  const dayBackground = (T) => {
    placeWalker(dayFolk[0], -0.8, 34 + T * 2.6, 0, T + 0.4, 0.8);
    placeIdle(dayFolk[1], -5.5, 46, Math.PI * 0.4, T, 1);
    placeWalker(dayFolk[2], 27, 70 - T * 2.4, Math.PI, T + 1.1, 0.75);
    placeIdle(dayFolk[3], -4.6, 51, Math.PI * 0.5, T, 2, A.talk(T, 2));
    dayFolk[3].setFace('happy');
  };

  const shots = [];
  const shot = (name, t0, t1, fn) => shots.push({ name, t0, t1, fn });

  // S1 — back view, kid walking away, string rising out of frame
  shot('S1 · back follow', 0, 2.30, (t, T) => {
    const z = kidStart + T * kidSpeed;
    placeWalker(kid, 0, z, 0, T, 0.9); kid.setFace('smile');
    placeIdle(theo, -60, -60, 0, T, 0);
    dayBackground(T);
    dayStrings(T, [theo]);
    const k = eio(seg(t, 0, 2.3));
    const p = v3(0.8, 3.0, z - lerp(10.5, 9.0, k)).add(shake(T, 0.05));
    cam.position.copy(p); cam.fov = 50; cam.lookAt(0.2, 4.4, z + 3);
    day.focusShadow(0, 0, z + 6);
    return { scene: day.scene, world: day, focus: cam.position.distanceTo(kid.headPoint(tmp)), aperture: 0.0016, bloom: 0.35 };
  });

  // S2 — whip tilt up the string into the sky
  shot('S2 · tilt up string', 2.30, 4.00, (t, T) => {
    const z = kidStart + T * kidSpeed;
    placeWalker(kid, 0, z, 0, T, 0.9); kid.setFace('smile');
    dayBackground(T); dayStrings(T, [theo]);
    const k = eio(seg(t, 0.05, 1.45));
    const head = kid.headPoint(new THREE.Vector3());
    const back = kid.backPoint(new THREE.Vector3());
    const pos = v3(0.5, lerp(4.4, 3.4, k), z - lerp(2.6, 1.6, k)).add(shake(T, 0.03, 1.5));
    const lookUp = top(back, 0).sub(back).normalize().multiplyScalar(40).add(back);
    const look = head.clone().lerp(lookUp, k);
    cam.position.copy(pos); cam.fov = lerp(48, 66, k); cam.up.set(Math.sin(k * 0.5) * 0.25, 1, 0).normalize();
    cam.lookAt(look);
    day.focusShadow(0, 0, z);
    return { scene: day.scene, world: day, focus: lerp(2.5, 60, k), aperture: lerp(0.002, 0.0004, k), bloom: lerp(0.35, 0.6, k) };
  });

  // S3 — two friends, front medium shot, Theo talks
  shot('S3 · friends front', 4.00, 5.87, (t, T) => {
    const z = 26;
    const turn = eio(seg(t, 0.9, 1.3));
    placeIdle(kid, 1.5, z, -0.32, T, 0.5, { nod: lerp(-0.42, 0.02, turn), look: lerp(0.05, -0.35, turn), aLo: 0.08 });
    kid.setFace(t < 1.0 ? 'curious' : 'smile');
    const shrug = Math.sin(seg(t, 0.25, 1.45) * Math.PI) * 0.7;
    placeIdle(theo, -1.5, z, 0.32, T, 1.3, add(A.talk(T, 1), { aLo: 0.6 * shrug, aRo: 0.6 * shrug, aLf: 0.3 * shrug, aRf: 0.2 * shrug, tilt: 0.12 * shrug, look: 0.2 }));
    theo.setFace(t > 1.6 ? 'smile' : talkFace(T));
    dayBackground(T); dayStrings(T);
    const k = eio(seg(t, 0, 1.87));
    cam.up.set(0, 1, 0);
    cam.position.copy(v3(0.2, 4.0, z + lerp(13.5, 12.0, k)).add(shake(T, 0.04)));
    cam.fov = 46; cam.lookAt(0, 3.7, z);
    day.focusShadow(0, 0, z);
    return { scene: day.scene, world: day, focus: cam.position.distanceTo(v3(0, 4.5, z)), aperture: 0.0022, bloom: 0.35 };
  });

  // S4 — wide back shot, both walk away down the street
  shot('S4 · wide walk away', 5.87, 7.52, (t, T) => {
    const z = 30 + t * 3.4;
    placeWalker(kid, -1.3, z, 0, T, 0.85, { look: -0.25 }); kid.setFace('happy');
    placeWalker(theo, 1.3, z - 0.3, 0, T + 0.5, 0.85, { look: 0.25 }); theo.setFace('talk');
    dayBackground(T); dayStrings(T);
    const k = eio(seg(t, 0, 1.65));
    cam.up.set(0, 1, 0);
    cam.position.copy(v3(-0.6, lerp(5.2, 6.0, k), z - lerp(15, 13.5, k)).add(shake(T, 0.05)));
    cam.fov = 50; cam.lookAt(0.2, 4.2, z + 10);
    day.focusShadow(0, 0, z + 8);
    return { scene: day.scene, world: day, focus: cam.position.distanceTo(kid.headPoint(tmp)), aperture: 0.0012, bloom: 0.35 };
  });

  // S5 — the clock hits 9:00
  shot('S5 · clock 9:00', 7.52, 9.25, (t, T) => {
    const tick = seg(t, 0.55, 0.75);
    const hrs = 8 + 59 / 60 + back(tick, 3) * (1 / 60);
    night.clock.setTime(hrs);
    nFolk.forEach((c, i) => { placeIdle(c, -200, -200 - i * 10, 0, T, i); nStr.get(c).visible(false); });
    sparks.forEach(s => (s.visible = false)); puffs.forEach(p => (p.material.opacity = 0));
    const g = night.clock.group; g.updateMatrixWorld(true);
    const k = eio(seg(t, 0, 1.73));
    const target = g.localToWorld(v3(0, 14.4, 1));
    const p = g.localToWorld(v3(lerp(3.0, 1.4, k), lerp(9.5, 11.8, k), lerp(17, 13, k)));
    const kick = t > 0.55 ? Math.exp(-(t - 0.55) * 9) * 0.12 : 0;
    cam.up.set(0, 1, 0);
    cam.position.copy(p).add(shake(T, 0.03)).add(v3(0, kick, 0)); cam.fov = 46; cam.lookAt(target);
    night.focusShadow(g.position.x, 0, g.position.z);
    return { scene: night.scene, world: night, focus: cam.position.distanceTo(target), aperture: 0.002, bloom: 0.55 };
  });

  // S6 — 9pm: the strings pull, the whole town is lifted off its feet
  const liftSpots = [[-1.2, 86], [3.0, 90], [-4.2, 93], [7.5, 95], [1.0, 99]];
  shot('S6 · town lifted', 9.25, 11.30, (t, T) => {
    const pullAt = 0.25;
    nFolk.forEach((c, i) => {
      const [x, z] = liftSpots[i];
      const delay = i * 0.12;
      const lt = t - pullAt - delay;
      const lift = lt > 0 ? ei(clamp(lt / 1.6)) * 13 + clamp(lt * 4) * 0.6 : 0;
      c.root.position.set(x, lift, z);
      c.root.rotation.set(0, Math.PI + (i - 2) * 0.25 + (lt > 0 ? Math.sin(lt * 2 + i) * 0.25 : 0), lt > 0 ? Math.sin(lt * 3 + i) * 0.12 : 0);
      const startle = clamp(lt * 6);
      c.setPose(mix(A.idle(T, i), A.yanked(T, i), startle));
      c.setFace(lt > 0 ? (i % 2 ? 'scream' : 'shock') : 'smile');
      const a = c.backPoint(new THREE.Vector3());
      nStr.get(c).visible(true);
      nStr.get(c).set(a, v3(a.x * 0.5 + 2, 900, a.z + 60), { sag: lt > 0 ? 0 : 1.0, sway: 0, glow: lt > 0 ? 1.9 + Math.max(0, 1 - lt * 3) * 2.5 : 1.3, res });
      const sp = sparks[i];
      sp.visible = lt > 0 && lt < 0.45; sp.position.copy(a); const s = (1 - clamp(lt / 0.45)) * 3.2 + 0.4; sp.scale.set(s, s, 1);
      sp.material.opacity = 1 - clamp(lt / 0.45);
      for (let j = 0; j < 4; j++) {
        const p = puffs[i * 4 + j]; const pk = clamp(lt / 1.3);
        p.position.set(x + Math.cos(j * 1.7 + i) * (0.8 + pk * 3), 0.6 + pk * 1.2, z + Math.sin(j * 1.7 + i) * (0.8 + pk * 3));
        p.scale.setScalar(2 + pk * 6); p.material.opacity = lt > 0 ? Math.sin(pk * Math.PI) * 0.4 : 0; p.material.rotation = j + pk;
      }
    });
    const k = eio(seg(t, 0, 2.05));
    cam.up.set(0, 1, 0);
    cam.position.copy(v3(lerp(6.5, 5.5, k), lerp(2.0, 2.6, k), lerp(73, 75.5, k)).add(shake(T, 0.06)));
    cam.fov = 54; cam.lookAt(1.5, lerp(5.5, 11.5, eio(seg(t, 0.4, 2.05))), 92);
    night.focusShadow(1, 0, 90);
    return { scene: night.scene, world: night, focus: 26, aperture: 0.0009, bloom: 0.45 };
  });

  // S7 — carried gently into bed
  shot('S7 · into bed', 11.30, 13.40, (t, T) => {
    const k = eo(seg(t, 0, 1.55));
    const settle = t > 1.55 ? Math.sin((t - 1.55) * 14) * Math.exp(-(t - 1.55) * 6) * 0.12 : 0;
    const y = lerp(9.6, 3.35, k) - settle;
    const sw = (1 - k) * Math.sin(t * 2.2) * 0.5;
    sleeper.root.position.set(-3.2 + sw * 0.5, y, -1.0);
    sleeper.root.rotation.set(-Math.PI / 2 * lerp(0.55, 1, k), 0.0, sw * 0.12, 'XYZ');
    const relax = seg(t, 0.6, 1.7);
    sleeper.setPose(mix(A.carried(T, 1), { aLo: 0.12, aRo: 0.12, aLf: 0.02, aRf: 0.02, nod: 0.0 }, relax));
    sleeper.setFace(t > 1.75 ? 'sleep' : 'curious');
    sleeper.root.updateMatrixWorld(true);
    const a = sleeper.torso.localToWorld(v3(0, 0.3, 0.52));
    rStr.set(a, v3(a.x, 40, a.z + 1), { sag: 0, glow: lerp(3.0, 1.6, k) * (1 - seg(t, 1.6, 2.1)) + 0.0001, res });
    rStr.visible(t < 2.05);
    room.update(T);
    const ck = eio(seg(t, 0, 2.1));
    cam.up.set(0, 1, 0);
    cam.position.copy(v3(lerp(1.2, 0.2, ck), lerp(8.2, 7.0, ck), lerp(10.5, 8.6, ck)).add(shake(T, 0.035)));
    cam.fov = 50; cam.lookAt(-3.2, lerp(5.4, 3.4, ck), -3.4);
    return { scene: room.scene, world: room, focus: cam.position.distanceTo(v3(-3, 3.5, -3)), aperture: 0.0022, bloom: 0.75 };
  });

  const duration = shots[shots.length - 1].t1;
  return {
    shots, duration, camera: cam, res,
    evaluate(T) {
      const s = shots.find(s => T >= s.t0 && T < s.t1) || shots[shots.length - 1];
      const out = s.fn(T - s.t0, T);
      out.world.update?.(T);
      cam.aspect = 9 / 16; cam.updateProjectionMatrix();
      out.shot = s; return out;
    },
  };
}

// ---------- word-level captions, anchored to the reference transcript ----------
const LINES = [
  [0.0, 1.6, 'In this world, every person has a string'],
  [1.6, 3.0, 'on their back that goes all the way up'],
  [3.0, 4.4, 'into the clouds. You see, nobody knows'],
  [4.4, 6.0, "who's holding the other end. Most of the"],
  [6.0, 7.5, 'day, the strings just hang there. But'],
  [7.5, 9.6, 'every night at 9:00, they pull and the'],
  [9.6, 11.2, 'whole town gets lifted off its feet and'],
  [11.2, 13.0, 'carried gently into bed.'],
];
export function captionWords() {
  const words = [];
  for (const [a, b, line] of LINES) {
    const ws = line.split(' ');
    const wt = ws.map(w => w.replace(/[^\w:']/g, '').length + 2 + (/[,.]$/.test(w) ? 3 : 0));
    const tot = wt.reduce((x, y) => x + y, 0);
    let acc = a;
    ws.forEach((w, i) => { const d = (wt[i] / tot) * (b - a); words.push({ text: w.replace(/[,.]$/, ''), t0: acc, t1: acc + d }); acc += d; });
  }
  words[words.length - 1].t1 = 13.4;
  return words;
}
