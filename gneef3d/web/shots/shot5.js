// Gneef 10s clip, shot 5 (6.30-7.47 s) "steal from shops": LootGoblin scurries out of the CORNER MART, hunched over a
// cardboard box, while the white-shirted shopkeeper stands by the lamp post. Daylit brick, kerb + road below.
// Frame (Gneef 5a): sign ~15% across, goblin ~35%, lamp post ~62%, shopkeeper ~78%; kerb + road in the bottom third.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv, POSES } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, shopFront, bigFace } from './pc_kit.js';

// page-only pose: hunched forward, both arms wrapped round a box held at the belly
POSES.hugBox = POSES.hugBox || { armR: [-1.05, -0.28], armL: [-1.05, -0.28], torsoX: 0.32, headX: -0.22, bob: -0.25 };

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  shopFront(scene, 5, { signX: -1.9 });
  // sun high in front of the shop so the brick reads warm and daylit
  lights(scene, null, { sun: [25, 75, 70], target: [0, 0, 0], area: 30, sunI: 2.6, hemiI: 1.8 });
  const gob = bigFace(makeCharacter(CAST.goblin)); scene.add(gob.root);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 1.25), new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.85 }));
  const tape = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 1.27), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 0.6 }));
  box.add(tape); box.position.set(0, 0.75, 1.05); box.castShadow = true; gob.torsoPivot.add(box);
  const keeper = bigFace(makeCharacter({ ...CAST.npcWhite, tag: null })); scene.add(keeper.root);
  return {
    ...LOOK,
    envI: 0.6,
    captions: CAPTIONS,
    update(t) {
      // r12/13: he scurries out of the shop toward camera-left, hunched over the box, ~4.5 studs/s (6 fps grabs: still
      // in frame at 7.33, reaching the left edge as the shot ends; r12's 7.5 studs/s left frame by 7.0)
      // r13: the lens is on the LEFT looking along the wall to the right (window's left edge nearer, as in Gneef 5a),
      // so he runs along the wall toward the lens side (-x), slightly out from it
      const k = t - 6.3, D = new THREE.Vector3(-0.98, 0, 0.19);
      gob.root.position.set(1.6 + D.x * 4.5 * k, 0.6, -2.4 + D.z * 4.5 * k);
      gob.root.rotation.y = Math.atan2(D.x, D.z);
      act(gob, { seed: 3, base: 'hugBox', walk: [[0, 99, 2.6]], emos: [[0, 'evil']] }, t);
      keeper.root.position.set(4.4, 0.6, -0.2); keeper.root.rotation.y = -1.0;
      act(keeper, { seed: 12, emos: [[0, 'neutral'], [7.0, 'shock']], look: [[0, -0.4]] }, t);
      // r12: Gneef's 3/4 view: lens ~40 degrees off the wall, ~6 studs up, pitched down ~9 degrees
      cameraKeys(camera, [
        [6.28, [-6.5, 6.0, 22.0], [3.0, 3.6, -5.0], 52, { move: [0.3, 0, -0.2] }], // ~20 deg off the wall, goblin ~20% tall
      ], t, { shake: 0.05, seed: 13 });
    },
  };
}
