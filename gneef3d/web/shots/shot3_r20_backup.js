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
    [openHood(bigFace(makeCharacter(FROGGY))), -3.8, 2, 'happy', 0],
    [bigFace(makeCharacter(CAST.speedy)), 0.0, 5, 'neutral', -4.0],
    [bigFace(makeCharacter(CAST.noob)), 3.8, 8, 'happy', -0.7],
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
      const cz = -10 + 16.5 + (t - 3.4) * 1.5; // 13 cropped the tags; 16.5 keeps the trio ~28% tall with tags in frame
      cameraKeys(camera, [
        [3.4, [0.3, 3.4, cz], [0.0, 4.6, cz - 30], 66],
      ], t, { shake: 0.05, seed: 7 });
    },
  };
}
