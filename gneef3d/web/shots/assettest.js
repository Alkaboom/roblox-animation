// r25 asset-pipeline test: the hero wearing a GLB hair from assets/manifest.json on the HairAttachment socket.
// ?asset / globalThis.TESTHAIR picks the hair (default 'asset:test_shell_hero'). Timeline:
//  0-2 s head turns left/right, 2-4 s nods + tilts, 4-8 s walks across (camera follows), 10-13 = turntable stills
//  (front, 3/4, side, back) of the head alone at Gneef's close-up framing.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights, cityPlaza } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { LOOK, cameraKeys } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  cityPlaza(scene, 3);
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const hair = globalThis.TESTHAIR || 'asset:test_shell_hero';
  const hero = makeCharacter({ ...CAST.hero, hair, ring: false, tag: null }); scene.add(hero.root);
  return {
    ...LOOK, sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      if (t < 4) {
        hero.root.position.set(0, 0, 0); hero.root.rotation.y = 0;
        act(hero, { seed: 2, emos: [[0, 'happy'], [2, 'confused']] }, t);
        if (t < 2) hero.neck.rotation.y = Math.sin(t * Math.PI) * 0.8; // turn
        else { hero.neck.rotation.x = Math.sin((t - 2) * Math.PI * 2) * 0.35; hero.neck.rotation.z = Math.sin((t - 2) * Math.PI) * 0.3; } // nod + tilt
        cameraKeys(camera, [[0, [0, 4.6, 7], [0, 4.4, 0], 40]], t, { shake: 0 });
      } else if (t < 9) {
        const x = -6 + (t - 4) * 2.4; hero.root.position.set(x, 0, 0); hero.root.rotation.y = Math.PI / 2;
        act(hero, { seed: 2, walk: [[4, 9]], emos: [[0, 'happy']] }, t);
        cameraKeys(camera, [[0, [x, 4.2, 9], [x, 3.4, 0], 45]], t, { shake: 0 });
      } else {
        const k = Math.round(t) - 10; hero.root.position.set(0, 0, 0); hero.root.rotation.y = [0, -0.75, -1.5, Math.PI][k] ?? 0;
        act(hero, { seed: 2, emos: [[0, 'confused']], mouth: [[0, 1]] }, 0); hero.neck.rotation.set(0, 0, 0);
        cameraKeys(camera, [[0, [0, 4.75, 4.6], [0, 4.55, 0], 30]], t, { shake: 0 });
      }
    },
  };
}
