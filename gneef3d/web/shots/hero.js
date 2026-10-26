// Gneef shot 2 recreation: the orange-haired hero in the plaza, "players / us / NPCs", camera pushes in to a low close-up.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { cityPlaza, lights } from '../world.js';
import { act, loadEnv, POSES } from '../acting.js';
import { CAST } from '../cast.js';
import { hotdogStand } from '../world.js';
import { cameraKeys } from './pc_kit.js';

export const HERO = { ...CAST.hero, hold: 'hotdog' };

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  cityPlaza(scene, 3);
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const hero = makeCharacter(HERO);
  scene.add(hero.root);
  const cart = hotdogStand(5.5, -1.5, -0.5); scene.add(cart);
  const npc = makeCharacter({ ...CAST.npcWhite, tag: 'LootGoblin' }); npc.root.position.set(9, 1, -12); npc.root.rotation.y = -0.6; scene.add(npc.root);
  const sp = makeCharacter(CAST.speedy); sp.root.position.set(-7, 0, -20); sp.root.rotation.y = 0.4; scene.add(sp.root);
  // r9 acting, measured on Gneef's 30 fps grabs (1.40-3.40 s): the hero is NOT the speaker (narration is voice-over),
  // so no talking mouth, no gestures and no body turns. He stands holding the hot dog, a neutral face that becomes a
  // worried one-brow look with a small held "o" mouth as the camera pushes in; only small head tilts.
  const script = {
    seed: 2,
    // r15 (30 fps grabs): the small "o" is already on at 1.40; the one-brow worried look comes in ~2.13
    emos: [[0, 'neutral'], [2.13, 'confused']],
    mouth: [[0, 1]],
    base: 'hold', gestures: [[2.55, 'holdLook', 9]],
  };
  // camera (30 fps grabs): still wide until ~2.1 s, pushes in to a medium shot by ~2.58 s, cuts closer at 2.6 s and
  // keeps creeping in to a head-and-shoulders close-up with headroom by 3.4 s
  // r12 (critic: head grew only 1.4x): the push ends ~2.2x closer, the lens at head height pitched DOWN ~8 deg so
  // the white plaza fills the background behind the head (not the skyline)
  // r15, CORRECTED from the 30 fps grabs (r9-r14 had it wrong: "still until 2.1, cut at 2.6"). Gneef's lens is LEVEL at
  // about head height. 1.43-2.47: one steady push (hero hair-top-to-feet 33% -> 51% of frame height); hard CUT at
  // ~2.48 to a chest-up medium (head hair-top-to-chin ~19% of frame), then a slow creep to ~25% by 3.33.
  const keys = [
    [0.0, [0.5, 4.6, 13.0], [0, 4.5, 0], 70],
    [1.43, [0.5, 4.6, 13.0], [0, 4.5, 0], 70],
    [2.47, [0.45, 4.4, 7.7], [0, 4.4, 0], 70, { lin: true }],
    [2.49, [0.4, 4.6, 6.2], [0, 4.5, 0], 70],
    [3.4, [0.4, 4.6, 5.0], [0, 4.5, 0], 70, { lin: true }],
  ];
  POSES.holdLook = { ...POSES.hold, headY: -0.17 }; // head yawed ~10 deg toward screen-left during the push
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    captions: [[1.45, 'players'], [2.4, 'us'], [3.33, 'NPCs']],
    update(t) {
      act(hero, script, t);
      act(npc, { seed: 5, walk: [[0, 9]] }, t); npc.root.position.x = 9 - t * 1.6;
      act(sp, { seed: 8, jump: [[0, 9]], emos: [[0, 'happy']] }, t); sp.root.position.y = 1 + Math.abs(Math.sin(t * 2.6)) * 3;
      cameraKeys(camera, keys, t, { shake: 0.04, seed: 1 });
    },
  };
}
