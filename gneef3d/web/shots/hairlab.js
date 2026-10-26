// r14 hair look-dev: the hero (shot-2 pose, face and lighting) seen from several cameras, one per integer second:
// t=0 Gneef's 3.33 s close-up angle, 1 front, 2 three-quarter (screen-left), 3 side, 4 back, 5 three-quarter from above.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv, POSES } from '../acting.js';
import { HERO } from './hero.js';
import { cameraKeys } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: 0.9 }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  const hero = makeCharacter(HERO); scene.add(hero.root);
  POSES.holdLook = { ...POSES.hold, headY: -0.17 };
  const script = { seed: 2, emos: [[0, 'neutral'], [2.55, 'confused']], mouth: [[0, 0], [2.55, 1]], base: 'hold', gestures: [[2.55, 'holdLook', 9]] };
  const H = 4.5; // head height
  const views = [
    [[1.3, 4.65, 6.2], [0, 4.42, 0], 30], // Gneef's 3.33 s angle, head-and-shoulders
    [[0, 4.6, 6.5], [0, H, 0], 40],
    [[-4.6, 4.8, 4.6], [0, H, 0], 40],
    [[-6.5, 4.6, 0], [0, H, 0], 40],
    [[0, 4.8, -6.5], [0, H, 0], 40],
    [[3.6, 7.2, 4.4], [0, H, 0], 40],
  ];
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      act(hero, script, 3.33);
      const v = views[Math.min(views.length - 1, Math.round(t))];
      cameraKeys(camera, [[0, v[0], v[1], v[2]]], 0, { shake: 0 });
    },
  };
}
