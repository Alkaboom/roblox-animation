// Gneef 10s clip, shot 7 (8.80-9.73 s) "and they die, they just": dizzy noob2009 sways in front of the crashed car,
// then at 9.27 s his joints pop: a white forcefield flash, and every part drifts slowly outward (head floats up,
// torso tips and spins, limbs splay) - timing and motion measured on 30 fps grabs of the real short.
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv, POSES } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, glassWall, carModel, makeDebris, breakApart, bigFace, sparkles } from './pc_kit.js';

// local pose (page-only addition): arms hanging ~20 degrees out, slight slump
POSES.dazed = POSES.dazed || { armR: [0.1, 0.35], armL: [0.1, 0.35], headZ: 0.1, torsoZ: 0.04 };

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  glassWall(scene, 6);
  lights(scene, null, { sun: [-50, 85, 60], target: [8, 0, 0], area: 20, sunI: 3.0, hemiI: 1.3 });
  // crashed sedan behind noob on the right, nose into the wall; the brick pillar sits to noob's left (Gneef 7a)
  const red = carModel('sedan', '#d8141c'); red.position.set(13.5, 0.6, 0.8); red.rotation.y = Math.PI + 0.5; scene.add(red);
  const NX = 7.6, NZ = 1.6;
  const noob = bigFace(makeCharacter(CAST.noob), 1.8); noob.root.position.set(NX, 0.6, NZ); scene.add(noob.root);
  const deb = makeDebris(scene, noob);
  // r12: Gneef's pop is ONE small white star on the chest and a few sparkles; a bubble read as a glass ball
  const flash = sparkles(scene, [NX, 3.0, NZ + 0.75], 1, 21, [0, 0.01, 0]);
  const spark = sparkles(scene, [NX, 0.6, NZ], 10, 8, [5, 6, 2]);
  const DIE = 9.22; // the 9.26 s ref still is already mid-break (X eyes, torso tipping)
  let snapped = false;
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      if (t < DIE) {
        noob.root.visible = true; deb.show(false);
        // r10: Gneef's dizzy noob ROCKS side to side (~+-8 degrees, ~0.42 s period) with the head lolling against it
        noob.root.rotation.set(0, Math.sin(t * 6) * 0.1, Math.sin(t * 15) * 0.14);
        POSES.dazed.headZ = 0.1 - Math.sin(t * 15 - 0.6) * 0.28; // r11: head lolls harder, lagging the body
        POSES.dazed.headX = 0.08 + Math.sin(t * 15 + 0.4) * 0.1;
        act(noob, { seed: 6, base: 'dazed', emos: [[0, 'dizzy']] }, t);
      } else {
        if (!snapped) {
          noob.root.rotation.set(0, 0.05, 0.06);
          act(noob, { seed: 6, base: 'dazed', emos: [[0, 'dead']] }, DIE); noob.setFace('dead', 1);
          deb.snapshot(); snapped = true;
        }
        noob.root.visible = false; deb.show(true);
        breakApart(deb, t - DIE, { seed: 5, floor: 0.6 });
      }
      const f = t - DIE;
      flash(f > 0 && f < 0.12 ? 3.2 * Math.sin(f / 0.12 * Math.PI) : 0, t);
      spark(f > 0 && f < 0.5 ? 1 - f * 2 : 0, t);
      cameraKeys(camera, [
        [8.78, [NX + 0.3, 4.4, 10.2], [NX, 3.3, 0.5], 58, { move: [0, 0, -0.3] }], // r13: noob centred, ~45% of frame tall
      ], t, { shake: 0.04, seed: 19 });
    },
  };
}
