// Gneef 10s clip, shot 8 (9.73-10.57 s) "just respawn": cracked spawn slab on the plaza; ~150 coloured cubes rain in
// (9.87-10.13 s), noob2009 pops back at 10.13 s arms down, raises them by ~10.4 s inside a forcefield bubble + sparkles.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights, cityPlaza } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, crackDecal, respawnCubes, sparkles, fountain, roundTree, clamp01, bigFace, bubble } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  cityPlaza(scene, 5);
  lights(scene, null, { sun: [-50, 85, 60], target: [0, 0, -14], area: 30, sunI: 3.0, hemiI: 1.3 });
  // raised spawn slab in the foreground of the plaza, with the impact crack
  // r12 (critic): a clearly raised GREY spawn slab, 12 x 10 x 0.8, darker than the cream plaza, crack across it
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 10), new THREE.MeshStandardMaterial({ color: '#9e9c98', roughness: 0.7 }));
  slab.position.set(0, 1.4, -12.5); slab.receiveShadow = slab.castShadow = true; scene.add(slab);
  const crack = crackDecal(0, -12.3, 10, 7); crack.position.y = 1.82; crack.scale.y = 0.75; scene.add(crack);
  const f = fountain(-1, -27); f.position.y = 1.0; scene.add(f);
  for (const [x, z, sd] of [[-12, -30, 2], [9, -33, 5], [16, -24, 8]]) { const tr = roundTree(x, z, 1.0, sd); tr.position.y = 1.0; scene.add(tr); }
  const C = [0, 1.8, -12.5];
  const noob = bigFace(makeCharacter(CAST.noob), 1.5); noob.root.position.set(...C); scene.add(noob.root);
  const cubes = respawnCubes(scene, ['#f5cd30', '#1f6fd0', '#8bc540', '#3fe8ff', '#f5cd30', '#ff3fd0'], C, 9, 150);
  const spark = sparkles(scene, C, 50, 4, [5, 7, 3]);
  const field = bubble(scene, 2.9);
  const glow = bubble(scene, 0.38); // r11: Gneef 10.20 s - a small white glow on the chest as the avatar pops in
  const IN = 9.86, POP = 10.18; // r10: the 10.13 grab is still all cubes; noob is there by 10.20
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      cubes(clamp01((t - IN) / (POP - IN)), t);
      noob.root.visible = t >= POP;
      // arms come up from the sides 0.12-0.3 s after the pop
      const up = clamp01((t - POP - 0.12) / 0.18);
      act(noob, { seed: 6, base: 'idle', emos: [[0, 'elated']], gestures: up > 0 ? [[POP + 0.12, 'armsUp', 9]] : [] }, t);
      noob.setFace('elated', 1); // ":D" open grin with raised brows (Gneef 8c)
      spark(t >= POP ? 1 : 0, t);
      field(t >= POP + 0.12 ? 0.12 : 0, [C[0], C[1] + 2.8, C[2]]);
      glow(0); // r12: Gneef has no chest glow on respawn (the 10.18 spot is a last landing cube); kept off
      cameraKeys(camera, [
        // r9: Gneef holds noob full-body on the slab (~40% of frame tall, ~11 studs out), eye near chest height
        // looking very slightly down, so the cracked slab edge fills the foreground and the plaza reads behind him
        // r12 (critic: noob ~30% of frame vs ~50%): ~7.5 studs out, low over the slab edge
        [9.72, [0.3, 3.5, -2.0], [0, 3.7, -16], 60, { move: [0, 0, -0.4] }], // slab front edge in the lower frame
      ], t, { shake: 0.04, seed: 23 });
    },
  };
}
