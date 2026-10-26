// r23 test scene 1: Gneef "Your Superpower Is Your Opposite" (a9F3W62BZF8) 29.0-39.0 s, shot for shot from the 30 fps
// grabs refs\gneef_video\a9F3W62BZF8_29-39@30 (local t = video t - 29). Breakdown (frames = local 30 fps index):
//  A 0.00-1.00  hall, hero seated in the front pew, chest-up, hands clasped; faces smile/smug swap ~2-3x
//  B 1.00-2.93  wider: hero among students in the pews, slow push-in; smug face
//  C 2.93-4.40  medium -> close-up push (by 3.4); closed-eye beam with red D smile ("I have never told a lie")
//  D 4.40-5.60  medium, hero raises his right hand (screen left), smug, sparkles ("not one, ever")
//  E 5.60-7.00  classroom, hero at his orange desk seen 3/4 from behind, smile ("in second grade I told my teacher")
//  F 7.00-8.00  teacher at the chalkboard, arms out ("I cheated on a test")
//  G 8.00-8.60  hero at the desk, 3/4 front, small "o" ("I didn't, I just")
//  H 8.60-9.20  wall clock insert ("looked at the clock")
//  I 9.20-10.0  grandma laughing behind a cake, hero's hair in the foreground ("when grandma asks")
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv, POSES } from '../acting.js';
import { CAST, SKIN } from '../cast.js';
import { LOOK, cameraKeys, sparkles } from './pc_kit.js';
import { hall, classroom, chalkboard, wallClock, dining } from '../sets.js';

export const T0 = 29.0;
const CAP = [[29.0, 'worried'], [29.3, 'about'], [29.4, 'testing'], [29.8, 'day'], [30.0, 'because'], [30.2, "there's"], [30.4, 'one'], [30.6, 'thing'],
  [30.9, 'everybody'], [31.3, 'knows'], [31.6, 'about'], [31.8, 'me'], [31.9, 'I'], [32.1, 'have'], [32.3, 'never'], [32.7, 'told'], [33.0, 'lie'],
  [33.4, 'not'], [33.6, 'one'], [34.0, 'not'], [34.4, 'ever'], [34.6, 'in'], [34.8, 'second'], [35.0, 'grade'], [35.3, 'I'], [35.4, 'told'],
  [35.6, 'my'], [35.7, 'teacher'], [36.0, 'I'], [36.1, 'cheated'], [36.3, 'on'], [36.4, 'a'], [36.5, 'test'], [36.9, 'I'], [37.0, "didn't"],
  [37.3, 'I'], [37.4, 'just'], [37.6, 'looked'], [37.7, 'at'], [37.8, 'the'], [37.9, 'clock'], [38.2, 'when'], [38.4, 'grandma'], [38.7, 'asks']].map(([t, w]) => [t - T0, w]);

// R6 sit (Roblox default seat): hips dropped onto the bench, legs straight forward, hands clasped in the lap (Gneef A/B)
POSES.sitClasp = { bob: -0.82, legR: -Math.PI / 2, legL: -Math.PI / 2, armR: [-0.8, -0.85], armL: [-0.8, -0.85] }; // - = toward the body (hands meet in the lap)
POSES.sit = { bob: -0.82, legR: -Math.PI / 2, legL: -Math.PI / 2, armR: [-0.35, 0.05], armL: [-0.35, 0.05] };
POSES.sitHandUp = { ...POSES.sitClasp, armR: [-3.0, 0.25] };
POSES.armsOut = { armR: [-0.55, 1.05], armL: [-0.55, 1.05] };

const kid = (skin, hair, hairColor, top, legs, extra = {}) => ({ name: 'kid', skin, hair, hairColor, ring: false,
  torso: { color: top }, arm: { color: top, hand: skin, handFrom: 0.85 }, leg: { color: legs, shoe: '#1a1a1a' }, ...extra });

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  const sun = lights(scene, null, { sun: [-25, 70, 45], target: [0, 0, 0], area: 26, sunI: 2.6, hemiI: 1.15 }); // r25: less flat fill
  // r25 (Yami: no light source / shadow depth indoors): warm practical lights with real falloff in every set, so walls
  // and corners fall off into shade (window glow in the hall, ceiling lamps in the classroom, a lamp over the table)
  for (const [x, y, z, c, i, d] of [[0, 14, -20, '#ffe2b0', 220, 40], [-14, 10, -6, '#ffd8a0', 90, 28], [100, 13, -2, '#fff0d0', 160, 30], [200, 11, 6, '#fff0d0', 120, 26], [300, 10, 9, '#fff0d0', 60, 22], [400, 9, 2, '#ffd9a8', 120, 22]]) {
    const p = new THREE.PointLight(c, i, d, 2); p.position.set(x, y, z); scene.add(p);
  }
  hall(scene, 0, 0); classroom(scene, 100, 0); chalkboard(scene, 200, 0); wallClock(scene, 300, 0); dining(scene, 400, 0);
  const put = (spec, x, z, ry = 0) => { const c = makeCharacter({ ...spec, tag: null }); c.root.position.set(x, 0, z); c.root.rotation.y = ry; scene.add(c.root); return c; };
  // hall: hero front pew centre; a student beside him (screen right), more kids in the rows behind (Gneef A/B)
  const heroH = put({ ...CAST.hero, ring: false }, 0, 0.2);
  const hallKids = [
    [kid('#6a4428', 'sh:short', '#1c1410', '#f0f0f0', '#3a5a8a'), 2.7, 0.2, 'sly'], [kid(SKIN.light, 'sh:messy', '#f0d070', '#e8c84a', '#2a4a8a'), -3.1, 0.4, 'happy'],
    [kid(SKIN.light, 'sh:buns', '#d83a2a', '#3a6fd0', '#22264a'), -2.4, -7.0, 'happy'], [kid('#a8714a', 'asset:hair_long_sloyd', '#1e1818', '#e85a8a', '#2a2a40'), 1.4, -7.0, 'neutral'], // r26 imported long hair (CC BY, CREDITS.md)
    [kid(SKIN.light, 'sh:short', '#e86020', '#ffffff', '#304060'), 4.6, -10.6, 'happy'], [kid('#7a4a2a', 'sh:short', '#111', '#5a8ad8', '#222'), -1.2, -10.6, 'neutral'],
    [kid(SKIN.light, 'sh:buns', '#c02820', '#ffffff', '#333'), -5.2, -14.2, 'neutral'], [kid(SKIN.tan, 'sh:messy', '#2a1a10', '#d8d8d8', '#335'), 2.2, -14.2, 'happy'],
  ].map(([s, x, z, e]) => [put(s, x, z), e]);
  const spark = sparkles(scene, [0, 6, -6], 26, 7, [12, 6, 4]);
  // classroom: hero at his desk; a red-haired girl two desks back (Gneef E/G)
  const heroC = put({ ...CAST.hero, ring: false }, 100, 0.25, Math.PI); // desks face the bookshelf wall (-z)
  const girl = put(kid(SKIN.light, 'sh:buns', '#d0302a', '#1e2f6a', '#1e2f6a', { female: true }), 104.5, -4.75, Math.PI);
  // chalkboard: the teacher (moustache, orange sweater vest over a white shirt, blue tie, pale blue trousers)
  const teacher = put({ name: 'teacher', skin: '#b07a48', hair: 'sh:messy', hairColor: '#5a3418', stache: true, ring: false,
    torso: { color: '#f4a52e', vneck: '#ffffff', tie: '#7fb4e4' }, arm: { color: '#f4a52e', hand: '#b07a48', handFrom: 0.86 }, leg: { color: '#9cc4e0', shoe: '#2a2a2a' } }, 200, 0.5);
  // dining: grandma (grey bun, floral dress) behind the table, the hero's head in the foreground (over-the-shoulder)
  const gran = put({ name: 'gran', skin: SKIN.peach, hair: 'sh:bun', hairColor: '#cfcac4', female: true, ring: false,
    torso: { color: '#3a2228', pattern: 'floral', colors: ['#d8553a', '#e8a090', '#f0e0c0'] }, arm: { color: '#f0e6d8', hand: SKIN.peach, handFrom: 0.7 }, leg: { color: '#3a2228' } }, 400, -2.7);
  const heroD = put({ ...CAST.hero, ring: false }, 403.3, 4.6, Math.PI + 0.3);

  const keys = [
    [0.0, [0.4, 4.7, 8.2], [0, 3.5, 0], 50],  // r27: chest-up with the room behind (critic: 30-40% too close)                                        // A chest-up, lens at chest height
    [1.0, [1.6, 4.4, 10.5], [0.2, 2.6, -3], 46], [2.92, [1.2, 4.3, 8.8], [0.1, 2.7, -3], 46, { lin: true }], // B wide + push
    [2.93, [0.25, 4.2, 8.0], [0, 3.6, 0], 46], [3.4, [0.1, 4.3, 5.8], [0, 3.8, 0], 46, { lin: true }],   // C push to close-up
    [4.4, [0.2, 4.0, 7.0], [0, 3.6, 0], 54],                                          // D
    [5.6, [95.2, 5.2, -5.0], [100.4, 3.4, 0.6], 54, { move: [0.1, 0, 0] }],         // E classroom, front-left, hero looking off screen-right
    [7.0, [200.3, 4.4, 12.0], [200, 4.0, 0], 50],                                      // F teacher, knees up, board top cut
    [8.0, [97.2, 4.4, -4.4], [100.2, 3.5, 0.3], 50],                                  // G hero 3/4 front, desk in front
    [8.6, [300, 8, 13], [300, 8, 0], 50], [9.2, [300, 8, 12], [300, 8, 0], 50, { lin: true }], // H clock, slow creep
    [9.2001, [401.6, 4.3, 6.2], [400, 4.0, -2.5], 50],                                  // I grandma over the hero's shoulder
  ];
  const SETS = [[0, 0], [5.6, 100], [7.0, 200], [8.0, 100], [8.6, 300], [9.2, 400]];
  return {
    ...LOOK, sky: ['#d8c8a0', '#e8dcc0', '#f0e8d8'], fog: false, bloom: 0.32, ao: 0.9, aoRadius: 0.9, con: 1.12, envI: 0.35, // r25 depth
    captions: CAP,
    update(t) {
      let ox = 0; for (const [t0, x] of SETS) if (t >= t0) ox = x;
      sun.position.set(ox - 25, 70, 45); sun.target.position.set(ox, 0, 0); sun.target.updateMatrixWorld();
      // hall acting: faces swap ~2-3 per second like Gneef (smile <-> smug), beam in the close-up, hand up in D
      act(heroH, { seed: 3, base: t >= 4.4 ? 'sitHandUp' : 'sitClasp', mouth: [[0, 0]],
        emos: [[0, 'happy'], [0.22, 'sly'], [0.55, 'happy'], [0.8, 'sly'], [1.0, 'sly'], [1.9, 'happy'], [2.35, 'sly'], [3.33, 'beam'], [4.4, 'sly']] }, t);
      heroH.neck.rotation.z += t < 1 ? Math.sin(t * 5) * 0.05 : 0; // small head tilts while the face swaps
      hallKids.forEach(([c, e], i) => act(c, { seed: 10 + i, base: 'sitClasp', emos: [[0, e]] }, t));
      spark(t >= 4.4 && t < 5.6 ? 0.7 : 0, t);
      act(heroC, { seed: 4, base: 'sit', emos: [[5.6, 'happy'], [8.0, 'surprised']], mouth: [[0, 0], [8.0, 1]], look: [[0, 0.4]] }, t);
      heroC.root.rotation.y = Math.PI + (t < 8 ? 0.45 : 0.75); // r27: E 3/4 toward the front-left lens, head turned screen-right // E: facing away, head toward screen-right; G: turned to the lens
      act(girl, { seed: 7, base: 'sit', emos: [[0, 'neutral']] }, t);
      act(teacher, { seed: 9, talk: [[7.0, 8.0]], gestures: [[7.05, 'armsOut', 0.55], [7.65, 'shrug', 0.5]], emos: [[0, 'happy']] }, t);
      act(gran, { seed: 5, talk: [[9.2, 10]], emos: [[0, 'laugh']], mouth: [[0, 2]] }, t);
      act(heroD, { seed: 2, emos: [[0, 'neutral']] }, t);
      cameraKeys(camera, keys, t, { shake: 0.03, seed: 5 });
    },
  };
}
