// ORIGINAL story in the Gneef formula: "Everyone Has A Light Above Their Head".
// Timeline is generated from the narration lines (word-rate pacing ≈ 4.4 words/s), and every shot
// is pinned to the line(s) it illustrates — the same cut-on-the-phrase rhythm measured in the reference.
import * as THREE from 'three';
import { makeR6, A, add, mix, setActingTime } from './rig.js';
import { buildSuburb, buildBedroom } from './world.js';
import { softDotTex, sparkTex } from './tex.js';
import { clamp, seg, lerp, eio, eo, ei, back, talkFace } from './shots.js';

export const TITLE = 'Everyone Has A Light Above Their Head';
export const SCRIPT = [
  'In this world, everyone is born with a little light',
  'floating above their head. You see, it glows',
  "when you're happy and dims when you're sad.",
  'So nobody can ever lie about how they feel.',
  'When my dad tells a bad joke, his light flickers.',
  "When my teacher says she's fine, everyone sees it go grey.",
  'And mine? Mine has never glowed. Not once.',
  'The kids call me Lights Out. But my best friend,',
  "Theo, says it's just shy.",
  'Then, the lights started going missing.',
  'People woke up with nothing above their heads,',
  "and they couldn't smile anymore. Not even a little.",
  'Every night at midnight, a man in a long black coat',
  'walked down our street carrying a glass jar.',
  "Last night, he stopped at Theo's window.",
  "I ran outside. He didn't even look at me,",
  "because when you don't have a light, nobody sees you coming.",
  "He reached through the window and plucked Theo's light",
  'like an apple off a tree.',
  'I grabbed the jar. It was so heavy,',
  'hundreds of lights, all buzzing like bees.',
  'He spun around. "Give it back, kid.',
  'You don\'t even have one."',
  'I lifted the jar over my head and smashed it on the street.',
  'Every light in town shot into the sky like fireworks',
  'and flew home. The man in the coat just faded,',
  'like a candle blown out.',
  "Theo's light floated right back above his head.",
  'Then he looked at me and started laughing. "Dude, look up."',
  'Above my head, for the first time ever,',
  'a tiny light. Glowing.',
];

// ---- timing from the real narration (ElevenLabs Scribe word timestamps of the edited VO) ----
import VO from './vo_words.json';
function buildTimeline() {
  const lines = [], words = [];
  let k = 0;
  // Gneef writes captions lowercase with no punctuation (PC thread, measured): lowercase a word when it is only
  // capitalised because it starts a sentence; keep "I" forms and mid-sentence capitals (names: Theo, Lights Out).
  let prev = '.';
  const caption = (w) => {
    const bare = w.replace(/[",.?!]/g, '');
    const start = /[.?!]["']?$/.test(prev) || w.startsWith('"');
    prev = w;
    if (/^I('|$)/.test(bare) || /^(Theo|Milo)/.test(bare)) return bare; // "I" forms and names keep their capital
    return start ? bare.charAt(0).toLowerCase() + bare.slice(1) : bare;
  };
  SCRIPT.forEach((line, li) => {
    const ws = line.split(' ');
    const first = VO[k];
    ws.forEach((w) => {
      const v = VO[k] || VO[VO.length - 1];
      words.push({ text: caption(w), t0: Math.max(0, v[1] - 0.04), t1: 0 });
      k++;
    });
    lines.push({ t0: li === 0 ? 0 : Math.max(0, first[1] - 0.12), t1: 0, text: line });
  });
  for (let i = 0; i < words.length; i++) {
    const v = VO[i];
    const next = i + 1 < words.length ? words[i + 1].t0 : v[2] + 0.6;
    words[i].t1 = Math.min(next, v[2] + 0.35);
  }
  for (let i = 0; i < lines.length; i++) lines[i].t1 = i + 1 < lines.length ? lines[i + 1].t0 : VO[VO.length - 1][2];
  return { lines, words, end: VO[VO.length - 1][2] + 1.9 };
}
export const TL = buildTimeline();

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const shake = (t, amp = 1, f = 1) => v3(
  (Math.sin(t * 1.3 * f) * 0.6 + Math.sin(t * 2.9 * f + 1) * 0.3 + Math.sin(t * 6.1 * f + 2) * 0.1) * amp,
  (Math.sin(t * 1.7 * f + 3) * 0.6 + Math.sin(t * 3.3 * f + 2) * 0.3 + Math.sin(t * 5.7 * f) * 0.1) * amp, 0);

// ---- the light orb ----
const WARM = new THREE.Color(1.0, 0.8, 0.42), GREY = new THREE.Color(0.42, 0.45, 0.52);
let DOT = null;
class Orb {
  constructor(scene, size = 0.28) {
    DOT = DOT || softDotTex();
    this.g = new THREE.Group();
    this.coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.core = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), this.coreMat);
    this.haloMat = new THREE.SpriteMaterial({ map: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.halo = new THREE.Sprite(this.haloMat); this.halo.scale.setScalar(size * 5.5); this.halo.userData.noDepth = true;
    this.g.add(this.core, this.halo); scene.add(this.g); this.g.visible = false;
  }
  set(pos, { k = 1, grey = 0, scale = 1 } = {}) {
    this.g.visible = scale > 0.01; this.g.position.copy(pos);
    const c = WARM.clone().lerp(GREY, grey);
    this.coreMat.color.copy(c).multiplyScalar(0.5 + 1.7 * k);
    this.haloMat.color.copy(c).multiplyScalar(0.15 + 0.85 * k * (1 - grey * 0.7));
    this.haloMat.opacity = 0.2 + 0.45 * k;
    this.g.scale.setScalar(scale);
  }
  hide() { this.g.visible = false; }
}

function glowPoints(scene, n, size, color) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: DOT || (DOT = softDotTex()), color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noDepth = true; p.visible = false; scene.add(p);
  return { p, pos, geo, mat };
}

function makeJar(scene) {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#d8ecff', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 1.6, 28, 1, true), glass); g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.68, 28), glass); bottom.rotation.x = -Math.PI / 2; bottom.position.y = -0.8; g.add(bottom);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 24), new THREE.MeshStandardMaterial({ color: '#8a5a2e', roughness: 0.8 })); lid.position.y = 0.92; g.add(lid);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 28), glass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; g.add(rim);
  scene.add(g);
  const N = 110; const gp = glowPoints(scene, N, 0.26, new THREE.Color(1.5, 1.1, 0.55));
  const seeds = []; for (let i = 0; i < N; i++) seeds.push([Math.random() * 6.28, Math.random(), Math.random() * 6.28, Math.random()]);
  // deterministic seeds
  let s = 7; for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { s = (s * 16807) % 2147483647; seeds[i][j] = (s / 2147483647) * (j % 2 ? 1 : 6.28); }
  const light = new THREE.PointLight('#ffc070', 14, 9, 2); g.add(light);
  return {
    g, lid,
    set(pos, t, { fill = 1, visible = true, shakeAmt = 0.02 } = {}) {
      g.visible = visible; gp.p.visible = visible; light.visible = visible;
      if (!visible) return;
      g.position.copy(pos); g.updateMatrixWorld(true);
      const n = Math.round(N * fill);
      for (let i = 0; i < N; i++) {
        const [a, r, ph, h] = seeds[i];
        const rr = Math.sqrt(r) * 0.55;
        const lp = v3(Math.cos(a + t * 0.6) * rr + Math.sin(t * 13 + ph) * shakeAmt, -0.68 + h * 1.35 + Math.sin(t * 11 + ph) * shakeAmt, Math.sin(a + t * 0.6) * rr + Math.cos(t * 12 + ph) * shakeAmt);
        const w = g.localToWorld(lp);
        gp.pos[i * 3] = w.x; gp.pos[i * 3 + 1] = i < n ? w.y : -999; gp.pos[i * 3 + 2] = w.z;
      }
      gp.geo.attributes.position.needsUpdate = true;
      light.intensity = 3 + 6 * fill;
    },
  };
}

function makeShards(scene) {
  const m = new THREE.MeshStandardMaterial({ color: '#e4f3ff', transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2 });
  const list = []; let s = 11;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 34; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12 + rnd() * 0.25, 0.02, 0.1 + rnd() * 0.3), m);
    mesh.userData.v = v3((rnd() - 0.5) * 9, 2 + rnd() * 6, (rnd() - 0.5) * 9); mesh.userData.w = v3(rnd() * 12, rnd() * 12, rnd() * 12);
    mesh.visible = false; scene.add(mesh); list.push(mesh);
  }
  return {
    set(origin, tt) {
      for (const sh of list) {
        sh.visible = tt >= 0 && tt < 2.5;
        if (!sh.visible) continue;
        const v = sh.userData.v; let y = origin.y + v.y * tt - 9.8 * tt * tt; let bounce = false;
        if (y < 0.05) { y = 0.05; bounce = true; }
        sh.position.set(origin.x + v.x * tt * (bounce ? 0.6 : 1), y, origin.z + v.z * tt * (bounce ? 0.6 : 1));
        if (!bounce) sh.rotation.set(sh.userData.w.x * tt, sh.userData.w.y * tt, sh.userData.w.z * tt);
      }
    },
    hide() { list.forEach(s => (s.visible = false)); },
  };
}

export function makeStory(renderer) {
  const day = buildSuburb(renderer, false);
  const night = buildSuburb(renderer, true);
  const room = buildBedroom(renderer);
  const res = new THREE.Vector2(1080, 1920);
  const cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.1, 4000);
  const tmp = new THREE.Vector3();

  // ---------- casts ----------
  const D = {
    milo: makeR6('milo', 31), theo: makeR6('theo', 32), dad: makeR6('dad', 33), teacher: makeR6('teacher', 34),
    bully: makeR6('bully', 35), baker: makeR6('baker', 36), farmer: makeR6('farmer', 37), classic: makeR6('classic', 38), mailman: makeR6('mailman', 39),
  };
  Object.values(D).forEach(c => day.scene.add(c.root));
  const dayOrbs = new Map(Object.values(D).map(c => [c, new Orb(day.scene)]));

  const N = { milo: makeR6('milo', 41), theo: makeR6('theo', 42), coat: makeR6('coat', 43), baker: makeR6('baker', 44), dad: makeR6('dad', 45) };
  N.coat.root.scale.setScalar(1.22);
  Object.values(N).forEach(c => night.scene.add(c.root));
  const nightOrbs = new Map(Object.values(N).map(c => [c, new Orb(night.scene)]));
  const flyOrb = new Orb(night.scene, 0.24);
  const jar = makeJar(night.scene);
  const shards = makeShards(night.scene);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: new THREE.Color(4, 3.4, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.userData.noDepth = true; flash.visible = false; night.scene.add(flash);
  // fireworks: 240 lights with short streaks
  const FW = 240; const fw = glowPoints(night.scene, FW, 0.55, new THREE.Color(2.6, 2.0, 1.0));
  const trailGeo = new THREE.BufferGeometry(); const trailPos = new Float32Array(FW * 6);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trails = new THREE.LineSegments(trailGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.6), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  trails.frustumCulled = false; trails.visible = false; trails.userData.noDepth = true; night.scene.add(trails);
  const fwSeed = []; { let s = 99; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < FW; i++) fwSeed.push({ a: r() * 6.28, sp: 0.3 + r() * 0.9, up: 9 + r() * 16, delay: r() * 0.35, home: v3(-30 + r() * 80, 2 + r() * 8, 40 + r() * 140) }); }
  const fade = glowPoints(night.scene, 120, 0.25, new THREE.Color(0.7, 0.7, 0.85));

  const sleeper = makeR6('classic', 51), theoBed = makeR6('theo', 52);
  room.scene.add(sleeper.root, theoBed.root);
  const roomOrb = new Orb(room.scene);

  const allChars = [...Object.values(D), ...Object.values(N), sleeper, theoBed];
  const allOrbs = [...dayOrbs.values(), ...nightOrbs.values(), flyOrb, roomOrb];
  let coatFaded = false;

  const place = (c, x, z, yaw, pose, face) => { c.root.position.set(x, 0, z); c.root.rotation.set(0, yaw, 0); c.setPose(pose); if (face) c.setFace(face); };
  const above = (c, t, seed = 0, h = 1.6) => c.headPoint(new THREE.Vector3()).add(v3(0, h + Math.sin(t * 2.2 + seed) * 0.08, 0));
  const lightOn = (orbs, c, t, opt = {}, seed = 0) => orbs.get(c).set(above(c, t, seed), opt);
  const look = (p, target, fov = 50) => { cam.up.set(0, 1, 0); cam.position.copy(p); cam.fov = fov; cam.lookAt(target); };
  const run = (t, sp = 1) => add(A.walk(t, 1.6 * sp, 1.05), { lean: 0.22, aLo: 0.15, aRo: 0.15 });
  const D_ORBS = dayOrbs, N_ORBS = nightOrbs;

  // background townsfolk on the day street, all with lights
  const dayExtras = (T, lit = true) => {
    place(D.baker, -5.2, 44, Math.PI * 0.5, A.idle(T, 1), 'happy');
    place(D.mailman, -4.6, 48, -Math.PI * 0.5, add(A.idle(T, 2), A.talk(T, 2)), talkFace(T, 1));
    place(D.classic, -0.6, 54, Math.PI, add(A.idle(T, 3)), 'smile');
    place(D.farmer, 27, 60 - (T % 20) * 2.2, Math.PI, A.walk(T, 0.75), 'smile');
    if (lit) for (const [c, k, s] of [[D.baker, 1, 1], [D.mailman, 0.85, 2], [D.classic, 0.9, 3], [D.farmer, 0.8, 4]]) lightOn(D_ORBS, c, T, { k }, s);
  };

  const shots = [];
  const L = TL.lines;
  const shot = (name, a, b, fn, extra = 0) => shots.push({ name, t0: L[a].t0, t1: b === L.length - 1 ? TL.end : L[b + 1].t0, fn });

  // 1 — establishing: a street where everyone has a light
  shot('Lights everywhere', 0, 0, (t, T, d) => {
    dayExtras(T);
    place(D.milo, 0.4, 30, 0, A.walk(T, 0.85), 'smile'); D.milo.root.position.z = 26 + T * 3.2;
    place(D.theo, -60, -60, 0, {}, 'smile');
    place(D.bully, 1.8, 41, Math.PI, A.idle(T, 4), 'happy'); lightOn(D_ORBS, D.bully, T, { k: 1 }, 5);
    place(D.teacher, -2.4, 55, Math.PI * 0.8, A.idle(T, 5), 'smile'); lightOn(D_ORBS, D.teacher, T, { k: 0.9 }, 6);
    const k = eio(seg(t, 0, d));
    look(v3(5, lerp(22, 9, k), lerp(14, 22, k)).add(shake(T, 0.08)), v3(-0.5, lerp(3, 6, k), 44), 52);
    day.focusShadow(0, 0, 40);
    return { scene: day.scene, world: day, focus: 22, aperture: 0.0008, bloom: 0.45 };
  });
  // 2 — close on a happy face, tilt up to the light
  shot('Tilt to the light', 1, 1, (t, T, d) => {
    dayExtras(T);
    const k = eio(seg(t, 0.1, d * 0.8));
    const h = D.baker.headPoint(new THREE.Vector3()), o = above(D.baker, T, 1);
    look(h.clone().add(v3(6.5, lerp(-0.6, 0.4, k), 1.2)).add(shake(T, 0.03)), h.clone().lerp(o, 0.25 + 0.6 * k), 40);
    D.baker.setFace('happy');
    return { scene: day.scene, world: day, focus: 6.6, aperture: 0.0022, bloom: 0.45 };
  });
  // 3 — truck from a happy kid (bright) to a sad one (dim)
  shot('Happy vs sad', 2, 2, (t, T, d) => {
    dayExtras(T, false);
    place(D.bully, -1.6, 30, 0.25, add(A.idle(T, 1), { aLo: 0.5 + Math.sin(T * 9) * 0.1, aRo: 0.5 }), 'laugh');
    place(D.classic, 1.8, 30, -0.25, add(A.idle(T, 2), { nod: 0.3, aLo: 0.02, aRo: 0.02 }), 'sad');
    lightOn(D_ORBS, D.bully, T, { k: 1.15 }, 1);
    lightOn(D_ORBS, D.classic, T, { k: 0.15, grey: 0.4 }, 2);
    const k = eio(seg(t, 0, d));
    look(v3(lerp(-1.6, 1.8, k), 5.6, 38.5).add(shake(T, 0.04)), v3(lerp(-1.6, 1.8, k), 5.6, 30), 46);
    day.focusShadow(0, 0, 30);
    return { scene: day.scene, world: day, focus: 8.5, aperture: 0.002, bloom: 0.4 };
  });
  // 4 — nobody can lie: a fake smile, the light betrays it
  shot('No lying', 3, 3, (t, T, d) => {
    dayExtras(T, false);
    place(D.mailman, 0, 30, 0, add(A.idle(T, 1), { aLo: 0.1, aRo: 0.1 }), t < d * 0.45 ? 'smile' : 'worried');
    lightOn(D_ORBS, D.mailman, T, { k: lerp(0.9, 0.2, eio(seg(t, d * 0.3, d * 0.7))), grey: lerp(0, 0.85, seg(t, d * 0.3, d * 0.7)) }, 1);
    const k = eio(seg(t, 0, d));
    look(v3(0.4, 5.6, lerp(38, 36, k)).add(shake(T, 0.03)), v3(0, 6.0, 30), 44);
    return { scene: day.scene, world: day, focus: 7, aperture: 0.0024, bloom: 0.4 };
  });
  // 5 — dad's bad joke
  shot("Dad's joke", 4, 4, (t, T, d) => {
    dayExtras(T, false);
    const punch = seg(t, d * 0.55, d * 0.7);
    place(D.dad, -1.0, 30, 0.2, add(A.idle(T, 1), A.talk(T, 1), { aRf: 0.6 * (1 - punch) + 1.3 * punch, aRo: 0.3, aLo: 0.15 }), t < d * 0.6 ? talkFace(T) : 'happy');
    place(D.milo, 1.9, 30.5, -0.45, add(A.idle(T, 2), { nod: 0.05 }), 'flat');
    const flick = t > d * 0.6 ? (Math.sin(T * 40) > 0.1 ? 1 : 0.12) : 0.9;
    lightOn(D_ORBS, D.dad, T, { k: flick }, 2);
    look(v3(0.2, 5.0, 39).add(shake(T, 0.04)), v3(0.4, 5.2, 30), 46);
    return { scene: day.scene, world: day, focus: 9, aperture: 0.002, bloom: 0.45 };
  });
  // 6 — the teacher says she's fine; her light goes grey
  shot('Teacher grey', 5, 5, (t, T, d) => {
    dayExtras(T, false);
    place(D.teacher, 0, 34, Math.PI, add(A.idle(T, 1), A.talk(T, 1)), t < d * 0.5 ? talkFace(T) : 'smile');
    place(D.bully, -1.4, 28.2, 0.1, add(A.idle(T, 3), { nod: -0.2 }), 'curious');
    place(D.milo, 1.5, 28.4, -0.1, add(A.idle(T, 4), { nod: -0.25 }), 'curious');
    const g = eio(seg(t, d * 0.45, d * 0.85));
    lightOn(D_ORBS, D.teacher, T, { k: lerp(1, 0.25, g), grey: g }, 1);
    look(v3(0.3, 6.3, 22.5).add(shake(T, 0.03)), v3(0, 5.6, 34), 40);
    return { scene: day.scene, world: day, focus: 10, aperture: 0.0022, bloom: 0.45 };
  });
  // 7 — "And mine? Never glowed." Tilt up to empty air
  shot('Mine never glowed', 6, 6, (t, T, d) => {
    dayExtras(T);
    place(D.milo, 0, 30, 0, add(A.idle(T, 1), { nod: lerp(0, -0.45, eio(seg(t, d * 0.4, d * 0.8))) }), t < d * 0.5 ? 'flat' : 'sad');
    const k = eio(seg(t, d * 0.3, d * 0.9));
    const h = D.milo.headPoint(new THREE.Vector3());
    look(h.clone().add(v3(0.3, -0.7 + k * 0.4, 6.2)).add(shake(T, 0.025)), h.clone().add(v3(0, -0.3 + k * 2.0, 0)), 42);
    return { scene: day.scene, world: day, focus: 6.3, aperture: 0.0026, bloom: 0.4 };
  });
  // 8 — kids laughing: "Lights Out"
  shot('Lights Out', 7, 7, (t, T, d) => {
    dayExtras(T);
    place(D.milo, 0, 30, Math.PI, add(A.idle(T, 1), { nod: 0.25 }), 'sad');
    place(D.bully, -1.3, 24, 0.15, add(A.idle(T, 2), { aRf: 1.5, aRo: 0.1, lean: Math.abs(Math.sin(T * 8)) * 0.08 }), t < d * 0.6 ? 'laugh' : 'smirk');
    place(D.classic, 1.6, 24.5, -0.2, add(A.idle(T, 3), { aLo: 0.6, aRo: 0.6, lean: Math.abs(Math.sin(T * 7 + 1)) * 0.1 }), 'laugh');
    lightOn(D_ORBS, D.bully, T, { k: 1.1 }, 1); lightOn(D_ORBS, D.classic, T, { k: 1.0 }, 2);
    look(v3(3.6, 6.6, 34.5).add(shake(T, 0.04)), v3(0.0, 4.8, 24), 46);
    return { scene: day.scene, world: day, focus: 8, aperture: 0.002, bloom: 0.45 };
  });
  // 9 — Theo: "it's just shy"
  shot('Theo', 8, 8, (t, T, d) => {
    dayExtras(T);
    place(D.milo, 1.4, 30, -0.25, add(A.idle(T, 1), { look: -0.3 }), t < d * 0.5 ? 'flat' : 'smile');
    place(D.theo, -1.4, 30, 0.3, add(A.idle(T, 2), A.talk(T, 2), { aLo: 1.35, aLf: 0.2, look: 0.25 }), talkFace(T));
    lightOn(D_ORBS, D.theo, T, { k: 1.0 }, 3);
    const k = eio(seg(t, 0, d));
    look(v3(0, 4.9, lerp(39.5, 38.3, k)).add(shake(T, 0.03)), v3(0, 4.9, 30), 46);
    return { scene: day.scene, world: day, focus: 9, aperture: 0.0022, bloom: 0.45 };
  });
  // 10 — morning: lights gone
  shot('Lights missing', 9, 9, (t, T, d) => {
    dayExtras(T, false);
    place(D.dad, -1.2, 30, Math.PI * 0.1, add(A.idle(T, 1), { nod: -0.35 }), 'worried');
    place(D.teacher, 1.6, 34, -Math.PI * 0.15, add(A.idle(T, 2), { nod: -0.3 }), 'flat');
    place(D.mailman, -3.8, 38, 0.6, add(A.idle(T, 3), { nod: -0.3 }), 'worried');
    const k = eio(seg(t, 0, d));
    look(v3(1.5, lerp(9, 7, k), 20).add(shake(T, 0.05)), v3(-0.5, 4, 34), 50);
    return { scene: day.scene, world: day, focus: 12, aperture: 0.0014, bloom: 0.4, grade: 0.75 };
  });
  // 11 — waking up with nothing above
  shot('Woke up empty', 10, 10, (t, T, d) => {
    sleeper.root.position.set(-3.2, 3.35, -1.0); sleeper.root.rotation.set(-Math.PI / 2, 0, 0);
    sleeper.setPose({ aLo: 0.12, aRo: 0.12, nod: lerp(0, -0.25, seg(t, 0.3, 0.9)) }); sleeper.setFace(t < d * 0.35 ? 'sleep' : 'worried');
    theoBed.root.position.set(0, -50, 0);
    room.update(T);
    const k = eio(seg(t, 0, d));
    look(v3(-3.0, lerp(8.8, 8.2, k), lerp(7.2, 6.0, k)).add(shake(T, 0.02)), v3(-3.2, 3.4, -3.6), 50);
    return { scene: room.scene, world: room, focus: 7, aperture: 0.0022, bloom: 0.55 };
  });
  // 12 — can't smile
  shot("Can't smile", 11, 11, (t, T, d) => {
    dayExtras(T, false);
    const tries = Math.floor(t * 2.4) % 3 === 1;
    place(D.dad, 0, 30, 0, add(A.idle(T, 1), { nod: 0.08 }), tries && t < d * 0.6 ? 'worried' : 'flat');
    const h = D.dad.headPoint(new THREE.Vector3());
    look(h.clone().add(v3(0.1, -0.2, lerp(5.6, 4.9, eio(seg(t, 0, d))))).add(shake(T, 0.02)), h.clone().add(v3(0, -0.45, 0)), 40);
    return { scene: day.scene, world: day, focus: 5.2, aperture: 0.003, bloom: 0.4, grade: 0.7 };
  });
  // 13 — midnight
  shot('Midnight', 12, 12, (t, T, d) => {
    const tick = seg(t, 0.55, 0.72);
    night.clock.setTime(11 + 59 / 60 + back(tick, 3) / 60);
    const g = night.clock.group; g.updateMatrixWorld(true);
    const k = eio(seg(t, 0, d));
    const target = g.localToWorld(v3(0, 14.4, 1));
    const kick = t > 0.55 ? Math.exp(-(t - 0.55) * 9) * 0.12 : 0;
    look(g.localToWorld(v3(lerp(-2.6, -1.2, k), lerp(10, 12, k), lerp(16, 12.5, k))).add(shake(T, 0.03)).add(v3(0, kick, 0)), target, 46);
    return { scene: night.scene, world: night, focus: 13, aperture: 0.002, bloom: 0.55 };
  });
  // night geography
  const theoHouse = night.houses[5]; theoHouse.updateMatrixWorld(true);
  const win = theoHouse.localToWorld(v3(6.22, 2.8, -4.5));
  const miloHouse = night.houses[4]; miloHouse.updateMatrixWorld(true);
  const door = miloHouse.localToWorld(v3(7.0, 0, 4));
  const coatStop = v3(win.x + 3.2, 0, win.z);
  const jarInHand = (c) => c.handPoint('R', new THREE.Vector3()).add(v3(0, -0.75, 0));

  // 14 — the man in the coat walks down the street
  shot('Man in the coat', 13, 13, (t, T, d) => {
    const z = 70 + T * 0 + t * 2.4;
    place(N.coat, 1.0, z, 0, add(A.walk(t, 0.55, 0.45), { aRf: 0.35, aRo: 0.05, nod: 0.08 }), 'smirk');
    jar.set(jarInHand(N.coat), T, { fill: 0.7 });
    const k = eio(seg(t, 0, d));
    look(v3(lerp(2.6, 2.2, k), 1.2, z + 9.5).add(shake(T, 0.04)), v3(1.0, lerp(5.2, 6.4, k), z), 54);
    night.focusShadow(1, 0, z);
    return { scene: night.scene, world: night, focus: 9.5, aperture: 0.0016, bloom: 0.6 };
  });
  // 15 — he stops at Theo's window
  shot("Theo's window", 14, 14, (t, T, d) => {
    const k = eo(seg(t, 0, d * 0.6));
    place(N.coat, coatStop.x + 0.6, coatStop.z + lerp(-5, 0, k), lerp(0, -Math.PI / 2, eio(seg(t, d * 0.4, d * 0.8))), mix(A.walk(t, 0.55, 0.45), A.idle(T, 1), k), 'smirk');
    N.coat.setPose(add(mix(A.walk(t, 0.55, 0.45), A.idle(T, 1), k), { aRf: 0.35, nod: 0.1 }));
    jar.set(jarInHand(N.coat), T, { fill: 0.7 });
    look(v3(coatStop.x + 8, 3.5, coatStop.z + 7).add(shake(T, 0.03)), v3(coatStop.x - 1, 4.0, coatStop.z), 50);
    night.focusShadow(coatStop.x, 0, coatStop.z);
    return { scene: night.scene, world: night, focus: 10, aperture: 0.0016, bloom: 0.6 };
  });
  // 16 — I ran outside
  shot('Ran outside', 15, 15, (t, T, d) => {
    place(N.coat, coatStop.x, coatStop.z, -Math.PI / 2, add(A.idle(T, 1), { aRf: 0.35, nod: 0.1 }), 'smirk');
    jar.set(jarInHand(N.coat), T, { fill: 0.7 });
    const p = door.clone().add(v3(1 + t * 5.5, 0, t * 2.2));
    place(N.milo, p.x, p.z, Math.PI * 0.35, run(T), 'worried'); N.milo.root.position.set(p.x, 0, p.z);
    look(v3(door.x + 15, 3.2, door.z + 9).add(shake(T, 0.06)), v3(p.x, 4, p.z), 50);
    night.focusShadow(p.x, 0, p.z);
    return { scene: night.scene, world: night, focus: 7, aperture: 0.0018, bloom: 0.55 };
  });
  // 17 — no light = nobody sees you coming
  shot('Unseen', 16, 16, (t, T, d) => {
    place(N.coat, coatStop.x, coatStop.z, -Math.PI / 2, add(A.idle(T, 1), { aRf: 0.35, nod: 0.1 }), 'smirk');
    jar.set(jarInHand(N.coat), T, { fill: 0.7 });
    const sneak = add(A.walk(T, 0.5, 0.5), { bob: -0.35, lean: 0.35, aLf: 0.3, aRf: 0.3 });
    place(N.milo, coatStop.x + lerp(9, 4.2, eo(seg(t, 0, d))), coatStop.z + 2.2, -Math.PI / 2, sneak, 'curious');
    look(v3(coatStop.x + 3.5, 2.6, coatStop.z + 17).add(shake(T, 0.03)), v3(coatStop.x + 2.6, 3.8, coatStop.z), 50);
    return { scene: night.scene, world: night, focus: 13, aperture: 0.0015, bloom: 0.6 };
  });
  // 18 — he plucks Theo's light
  shot('Plucked', 17, 17, (t, T, d) => {
    const reach = eio(seg(t, 0, d * 0.4));
    place(N.coat, coatStop.x, coatStop.z, -Math.PI / 2, add(A.idle(T, 1), { aLf: 1.45 * reach, aLo: 0.1, aRf: 0.35, lean: 0.12 * reach }), 'smirk');
    jar.set(jarInHand(N.coat), T, { fill: 0.7 });
    place(N.milo, coatStop.x + 4.2, coatStop.z + 2.2, -Math.PI / 2, add(A.idle(T, 2), { bob: -0.35, lean: 0.35 }), 'shock');
    const hand = N.coat.handPoint('L', new THREE.Vector3());
    const pluck = eio(seg(t, d * 0.45, d * 0.85));
    flyOrb.set(win.clone().add(v3(0.3, 0.4, 0)).lerp(hand.clone().add(v3(0, -0.2, 0)), pluck), { k: 1.1, scale: 1.15 });
    look(v3(win.x + 8.5, 3.8, win.z + 11).add(shake(T, 0.03)), v3(win.x + 1.8, 3.8, win.z), 46);
    return { scene: night.scene, world: night, focus: 8.8, aperture: 0.002, bloom: 0.6 };
  });
  // 19 — into the jar
  shot('Into the jar', 18, 18, (t, T, d) => {
    place(N.coat, coatStop.x, coatStop.z, -Math.PI / 2, add(A.idle(T, 1), { aLf: lerp(1.2, 0.6, seg(t, 0, d * 0.5)), aRf: 0.6 }), 'smirk');
    const jp = jarInHand(N.coat);
    jar.set(jp, T, { fill: 0.7 + 0.03 * seg(t, d * 0.55, d * 0.6) });
    const drop = eio(seg(t, 0.05, d * 0.55));
    flyOrb.set(jp.clone().add(v3(0, lerp(2.0, 0.2, drop), 0)), { k: 1.1, scale: lerp(1, 0.5, drop) * (t < d * 0.58 ? 1 : 0) });
    look(jp.clone().add(v3(-0.8, 1.0, -3.4)).add(shake(T, 0.02)), jp.clone().add(v3(0, 0.6, 0)), 46);
    return { scene: night.scene, world: night, focus: 3.3, aperture: 0.003, bloom: 0.7 };
  });
  // 20 — I grabbed the jar; it's heavy
  shot('Grab', 19, 19, (t, T, d) => {
    const g = seg(t, 0, 0.35), stumble = eo(seg(t, 0.35, d));
    place(N.coat, coatStop.x, coatStop.z, -Math.PI / 2, add(A.idle(T, 1), { aRf: 0.6 * (1 - g), lean: 0.05 }), t < 0.4 ? 'smirk' : 'shock');
    const mx = coatStop.x + lerp(1.8, 4.5, stumble);
    place(N.milo, mx, coatStop.z + lerp(1.6, 2.4, stumble), -Math.PI / 2, add(A.idle(T, 2), { aLf: 1.2, aRf: 1.2, lean: -0.25 * stumble, bob: -0.15 * Math.sin(stumble * Math.PI) }), 'shock');
    N.milo.root.updateMatrixWorld(true);
    const hands = N.milo.handPoint('L', new THREE.Vector3()).lerp(N.milo.handPoint('R', new THREE.Vector3()), 0.5).add(v3(-0.4, -0.1, 0));
    jar.set(t < 0.3 ? jarInHand(N.coat) : hands, T, { fill: 0.73, shakeAmt: 0.04 });
    look(v3(coatStop.x + 3.4, 4.2, coatStop.z + 10).add(shake(T, 0.06, 1.4)), v3(coatStop.x + 2.6, 3.8, coatStop.z + 1), 48);
    return { scene: night.scene, world: night, focus: 10, aperture: 0.0018, bloom: 0.65 };
  });
  // 21 — hundreds of lights buzzing
  shot('Buzzing', 20, 20, (t, T, d) => {
    place(N.milo, coatStop.x + 4.5, coatStop.z + 2.4, -Math.PI / 2, add(A.idle(T, 2), { aLf: 1.2, aRf: 1.2, lean: -0.15 }), 'shock');
    const hands = N.milo.handPoint('L', new THREE.Vector3()).lerp(N.milo.handPoint('R', new THREE.Vector3()), 0.5).add(v3(-0.4, -0.1, 0));
    jar.set(hands, T, { fill: 1, shakeAmt: 0.06 });
    const k = eio(seg(t, 0, d));
    look(hands.clone().add(v3(-2.4, 0.5, lerp(1.4, 0.9, k))).add(shake(T, 0.03, 2)), hands.clone().add(v3(0, 0.3, 0)), 46);
    return { scene: night.scene, world: night, focus: 2.6, aperture: 0.0028, bloom: 0.45 };
  });
  // 22 — he spun around
  shot('Spun around', 21, 21, (t, T, d) => {
    const spin = eo(seg(t, 0, 0.45));
    place(N.coat, coatStop.x, coatStop.z, lerp(-Math.PI / 2, Math.PI / 2, spin), add(A.idle(T, 1), A.talk(T, 1), { aRf: 0.5, lean: 0.1 }), t < 0.5 ? 'shock' : (t > d * 0.5 ? talkFace(T * 1.2) === 'smile' ? 'angry' : 'angry' : 'angry'));
    const h = N.coat.headPoint(new THREE.Vector3());
    look(h.clone().add(v3(5.2, -1.2, 0.8)).add(shake(T, 0.04)), h.clone().add(v3(0, -0.3, 0)), 42);
    return { scene: night.scene, world: night, focus: 5.4, aperture: 0.0026, bloom: 0.55 };
  });
  // 23 — "You don't even have one."
  shot('Menace', 22, 22, (t, T, d) => {
    place(N.coat, coatStop.x + 1.6, coatStop.z + 0.6, Math.PI / 2, add(A.idle(T, 1), A.talk(T, 1), { lean: 0.32, aLf: 0.9, aLo: 0.2 }), t % 0.62 < 0.31 ? 'angry' : 'smirk');
    place(N.milo, coatStop.x + 4.5, coatStop.z + 0.6, -Math.PI / 2, add(A.idle(T, 2), { aLf: 1.2, aRf: 1.2, lean: -0.15, nod: -0.3 }), 'worried');
    const hands = N.milo.handPoint('L', new THREE.Vector3()).lerp(N.milo.handPoint('R', new THREE.Vector3()), 0.5).add(v3(-0.4, -0.1, 0));
    jar.set(hands, T, { fill: 1 });
    look(v3(coatStop.x + 3.2, 1.8, coatStop.z + 11.5).add(shake(T, 0.03)), v3(coatStop.x + 3.0, 5.2, coatStop.z + 0.6), 50);
    return { scene: night.scene, world: night, focus: 6, aperture: 0.0022, bloom: 0.55 };
  });
  // 24 — smash
  shot('Smash', 23, 23, (t, T, d) => {
    place(N.coat, coatStop.x + 1.6, coatStop.z + 0.6, Math.PI / 2, add(A.idle(T, 1), { lean: 0.1, aLf: 0.3 }), t > d * 0.62 ? 'shock' : 'angry');
    const lift = eio(seg(t, 0, d * 0.5)), slam = ei(seg(t, d * 0.5, d * 0.62));
    const armUp = lerp(1.2, 3.0, lift) - 2.6 * slam;
    place(N.milo, coatStop.x + 4.5, coatStop.z + 0.6, -Math.PI / 2, add(A.idle(T, 2), { aLf: armUp, aRf: armUp, lean: -0.15 * lift + 0.45 * slam }), slam > 0 ? 'angry' : 'worried');
    const hands = N.milo.handPoint('L', new THREE.Vector3()).lerp(N.milo.handPoint('R', new THREE.Vector3()), 0.5);
    const bt = t - d * 0.62;
    const impact = v3(coatStop.x + 2.6, 0.5, coatStop.z + 0.6);
    jar.set(hands.add(v3(0, lift > 0.6 && slam === 0 ? 0.8 : -0.2, 0)), T, { fill: 1, visible: bt < 0 });
    shards.set(impact, bt);
    flash.visible = bt > 0 && bt < 0.35; flash.position.copy(impact).add(v3(0, 1, 0)); flash.scale.setScalar(2 + bt * 22); flash.material.opacity = 1 - bt / 0.35;
    const kick = bt > 0 ? Math.exp(-bt * 8) * 0.35 : 0;
    look(v3(coatStop.x + 9.5, 2.8 + kick, coatStop.z + 7.5).add(shake(T, 0.05 + kick * 0.6, 3)), v3(coatStop.x + 3.4, 3.8, coatStop.z + 0.6), 52);
    return { scene: night.scene, world: night, focus: 9.5, aperture: 0.0016, bloom: bt > 0 ? 0.9 : 0.55 };
  });
  const burst = v3(coatStop.x + 2.6, 0.8, coatStop.z + 0.6);
  const fwSet = (tt, homeK = 0) => {
    fw.p.visible = true; trails.visible = homeK < 1;
    for (let i = 0; i < FW; i++) {
      const s = fwSeed[i]; const lt = Math.max(0, tt - s.delay);
      const up = v3(Math.cos(s.a) * s.sp * lt * 4, s.up * lt - 1.6 * lt * lt, Math.sin(s.a) * s.sp * lt * 4).add(burst);
      const p = up.clone().lerp(s.home, eio(homeK));
      const pp = v3(Math.cos(s.a) * s.sp * (lt - 0.07) * 4, s.up * (lt - 0.07), Math.sin(s.a) * s.sp * (lt - 0.07) * 4).add(burst).lerp(s.home, eio(homeK));
      fw.pos.set([p.x, tt < s.delay ? -999 : p.y, p.z], i * 3);
      trailPos.set([p.x, p.y, p.z, pp.x, tt < s.delay ? p.y : pp.y, pp.z], i * 6);
    }
    fw.geo.attributes.position.needsUpdate = true; trailGeo.attributes.position.needsUpdate = true;
  };
  // 25 — fireworks into the sky
  shot('Fireworks', 24, 24, (t, T, d) => {
    shards.set(v3(coatStop.x + 2.6, 0.5, coatStop.z + 0.6), 0.62 + t);
    place(N.milo, coatStop.x + 4.5, coatStop.z + 0.6, -Math.PI / 2, add(A.idle(T, 2), { nod: -0.5, aLo: 0.3, aRo: 0.3 }), 'shock');
    place(N.coat, coatStop.x + 1.6, coatStop.z + 0.6, Math.PI / 2, add(A.idle(T, 1), { nod: -0.5 }), 'shock');
    fwSet(t + 0.15);
    const k = eio(seg(t, 0, d));
    look(v3(coatStop.x + 11, 1.4, coatStop.z - 6).add(shake(T, 0.05)), v3(coatStop.x + 2, lerp(8, 30, k), coatStop.z + 2), 60);
    return { scene: night.scene, world: night, focus: 20, aperture: 0.0008, bloom: 0.9 };
  });
  // 26 — and flew home
  shot('Flew home', 25, 25, (t, T, d) => {
    const dd = L[25].t1 - L[25].t0;
    const homeK = seg(t, 0, Math.min(d, 1.6));
    fwSet(L[24].t1 - L[24].t0 + 0.15 + t, homeK);
    place(N.baker, -8, 98, Math.PI * 0.5, add(A.idle(T, 3), { nod: -0.3 }), 'happy');
    place(N.dad, 6.5, 100, -Math.PI * 0.5, add(A.idle(T, 4), { nod: -0.3 }), 'happy');
    nightOrbs.get(N.baker).set(above(N.baker, T, 1), { k: 1, scale: seg(t, d * 0.6, d) });
    nightOrbs.get(N.dad).set(above(N.dad, T, 2), { k: 1, scale: seg(t, d * 0.65, d) });
    const k = eio(seg(t, 0, d));
    look(v3(4, lerp(30, 16, k), lerp(150, 140, k)).add(shake(T, 0.06)), v3(0, 6, 98), 52);
    return { scene: night.scene, world: night, focus: 45, aperture: 0.0006, bloom: 0.8 };
  });
  // 27 — the man in the coat fades like a candle
  shot('Fades', 26, 26, (t, T, d) => {
    const f = eio(seg(t, 0.1, d));
    place(N.coat, coatStop.x + 1.6, coatStop.z + 0.6, Math.PI / 2, add(A.idle(T, 1), { aLo: 0.4 * f, aRo: 0.4 * f, nod: -0.2 }), 'shock');
    N.coat.setOpacity(1 - f); coatFaded = true;
    const h = N.coat.headPoint(new THREE.Vector3());
    fade.p.visible = true;
    for (let i = 0; i < 120; i++) { const a = i * 2.39, r = 0.4 + (i % 7) * 0.2; fade.pos.set([h.x + Math.cos(a) * r * (0.5 + f), h.y - 4 + (i % 13) * 0.45 + f * 3 * ((i % 5) / 5), h.z + Math.sin(a) * r * (0.5 + f)], i * 3); }
    fade.geo.attributes.position.needsUpdate = true; fade.mat.opacity = Math.sin(f * Math.PI) * 0.9;
    look(h.clone().add(v3(9.5, -3.2, 3.5)).add(shake(T, 0.03)), h.clone().add(v3(0, -2.2, 0)), 46);
    return { scene: night.scene, world: night, focus: 10, aperture: 0.0018, bloom: 0.55 };
  });
  // 28 — Theo's light comes home
  shot('Theo gets it back', 27, 27, (t, T, d) => {
    theoBed.root.position.set(-3.2, 3.35, -1.0); theoBed.root.rotation.set(-Math.PI / 2, 0, 0);
    theoBed.setPose({ aLo: 0.12, aRo: 0.12 }); theoBed.setFace(t < d * 0.55 ? 'sleep' : 'happy');
    sleeper.root.position.set(0, -50, 0);
    const head = theoBed.headPoint(new THREE.Vector3());
    const k = eo(seg(t, 0, d * 0.7));
    roomOrb.set(v3(lerp(1.5, head.x, k), lerp(8.5, head.y + 1.3, k) + Math.sin(T * 2) * 0.06, lerp(-7.5, head.z, k)), { k: 1.1 });
    room.update(T);
    look(v3(1.2, 7.4, 5.6).add(shake(T, 0.02)), v3(-2.6, 4.4, -3.6), 48);
    return { scene: room.scene, world: room, focus: 9.5, aperture: 0.0018, bloom: 0.75 };
  });
  // 29 — "Dude, look up."
  shot('Look up', 28, 28, (t, T, d) => {
    place(N.milo, 0.8, 120, -0.5, add(A.idle(T, 1), { look: -0.2 }), 'flat');
    const point = seg(t, d * 0.5, d * 0.65);
    place(N.theo, -1.6, 121, 0.6, add(A.idle(T, 2), { aRf: 2.9 * point, aRo: 0.1, lean: t < d * 0.5 ? Math.abs(Math.sin(T * 8)) * 0.1 : 0 }), t < d * 0.5 ? 'laugh' : talkFace(T));
    nightOrbs.get(N.theo).set(above(N.theo, T, 3), { k: 1.1 });
    look(v3(-0.2, 4.6, 129.5).add(shake(T, 0.03)), v3(-0.3, 4.8, 120.5), 46);
    night.focusShadow(0, 0, 120);
    return { scene: night.scene, world: night, focus: 9, aperture: 0.0022, bloom: 0.6 };
  });
  // 30 — he looks up
  shot('Looks up', 29, 29, (t, T, d) => {
    place(N.milo, 0.8, 120, -0.5, add(A.idle(T, 1), { nod: lerp(0, -0.55, eio(seg(t, 0.1, d))) }), 'curious');
    place(N.theo, -1.6, 121, 0.6, add(A.idle(T, 2), { aRf: 2.9 }), 'happy');
    nightOrbs.get(N.theo).set(above(N.theo, T, 3), { k: 1.1 });
    const h = N.milo.headPoint(new THREE.Vector3());
    look(h.clone().add(v3(-1.9, -1.9, 4.6)).add(shake(T, 0.02)), h.clone().add(v3(0, 0.2, 0)), 42);
    night.focusShadow(0, 0, 120);
    return { scene: night.scene, world: night, focus: 5.3, aperture: 0.003, bloom: 0.6 };
  });
  // 31 — a tiny light. Glowing.
  shot('Glowing', 30, 30, (t, T, d) => {
    place(N.milo, 0.8, 120, -0.5, add(A.idle(T, 1), { nod: -0.5 + 0.45 * eio(seg(t, 1.2, 2.2)) }), t < 1.0 ? 'shock' : 'happy');
    place(N.theo, -1.6, 121, 0.6, add(A.idle(T, 2), { aLo: 0.8 * seg(t, 0.8, 1.2), aRo: 0.8 * seg(t, 0.8, 1.2) }), 'laugh');
    nightOrbs.get(N.theo).set(above(N.theo, T, 3), { k: 1.0 });
    const grow = eo(seg(t, 0.15, 1.6));
    nightOrbs.get(N.milo).set(above(N.milo, T, 4, 1.45), { k: 0.3 + 0.9 * grow, scale: 0.15 + 0.55 * grow + 0.05 * Math.sin(T * 6) * grow });
    const h = N.milo.headPoint(new THREE.Vector3());
    const k = eio(seg(t, 0, d));
    look(h.clone().add(v3(lerp(0.2, -1.0, k), lerp(0.4, 0.0, k), lerp(5.2, 8.0, k))).add(shake(T, 0.02)), h.clone().add(v3(-0.4 * k, 0.7 - 0.6 * k, 0)), 44);
    night.focusShadow(0, 0, 120);
    return { scene: night.scene, world: night, focus: lerp(5.3, 8.1, k), aperture: 0.0026, bloom: 0.75 };
  });

  return {
    shots, duration: TL.end, camera: cam, res,
    evaluate(T) {
      setActingTime(T);
      const s = shots.find(s => T >= s.t0 && T < s.t1) || shots[shots.length - 1];
      for (const c of allChars) c.root.position.set(0, -200, 0);
      for (const o of allOrbs) o.hide();
      jar.set(null, 0, { visible: false }); shards.hide(); flash.visible = false; fw.p.visible = false; trails.visible = false; fade.p.visible = false;
      if (coatFaded) { N.coat.setOpacity(1); coatFaded = false; }
      const out = s.fn(T - s.t0, T, s.t1 - s.t0);
      if (out.world.update) out.world.update(T);
      cam.aspect = 9 / 16; cam.updateProjectionMatrix();
      out.shot = s; return out;
    },
  };
}

export function storyWords() { return TL.words.map(w => ({ ...w })); }
