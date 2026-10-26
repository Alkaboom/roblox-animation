// Gneef 10s clip, shot 3 (3.47-5.50 s) "You can tell them by the names above their heads": FroggyFan22, SpeedyBlox and
// noob2009 walk shoulder to shoulder down the road toward a low camera; banded glass block and a white van behind.
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, street, carModel, bigFace, openHood } from './pc_kit.js';
import { FROGGY } from './shot1.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  street(scene, 11, { endZ: -78 }); // r12: junction + navy block further back, so sky shows above it (Gneef 3a)
  // r9: sun high from the camera side, a little left (Gneef 3a: faces lit, shadows fall back-right, road sunlit)
  lights(scene, null, { sun: [-20, 120, 40], target: [0, 0, -8], area: 45, sunI: 3.0, hemiI: 1.4 });
  const van = carModel('suv', '#eef3fa'); van.position.set(-3, 0, -30); van.rotation.y = Math.PI / 2; scene.add(van);
  // staggered line (Gneef 3a: Froggy leads on the left, SpeedyBlox a step back, noob between) so the tags stack
  // r13 (6 fps grabs): shoulder to shoulder ~3.8 studs apart, centred; SpeedyBlox ~4 studs back so his tag drops a
  // line below the other two (r12's 4.5 spacing pushed Froggy and noob to the frame edges)
  const crew = [
    [openHood(bigFace(makeCharacter(FROGGY))), -3.0, 2, 'cheery', 0], // r22 faces from Gneef f0007; r21: 3.8 -> 3.0 apart (Gneef: shoulders touch)
    [bigFace(makeCharacter(CAST.speedy)), 0.0, 5, 'sly', -4.0],
    [bigFace(makeCharacter(CAST.noob)), 3.0, 8, 'cheery', -0.7],
  ];
  for (const [c] of crew) scene.add(c.root);
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      const z = -10 + (t - 3.4) * 1.9;
      for (const [c, x, seed, emo, dz] of crew) {
        c.root.position.set(x, 0, z + dz);
        c.root.rotation.y = -x * 0.03;
        act(c, { seed, walk: [[0, 99, 0.85]], emos: [[0, emo]], look: [[0, x > 0 ? -0.3 : 0.3]] }, t);
      }
      // r12 (critic: trio ~15% of frame vs Gneef's ~28%): lens ~13 studs ahead, 4 studs up, FOV 66, looking level,
      // backing away a little slower than they walk
      const cz = -10 + 18.0 + (t - 3.4) * 1.5; // r21: 18 out, FOV 58, level lens at head height, trio shoulder to shoulder (x 3.0) fills the width like Gneef 3b
      cameraKeys(camera, [
        [3.4, [0.3, 4.6, cz], [0.0, 2.6, cz - 30], 58],
      ], t, { shake: 0.05, seed: 7 });
    },
  };
}
