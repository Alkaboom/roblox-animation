// Turnaround of one character in the plaza light: t=0 front close, 1 three-quarter, 2 side, 3 back, 4 full body, 5 low close-up
import { makeCharacter } from '../character.js';
import { cityPlaza, lights } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { HERO } from './hero.js';
export async function build({ scene, camera }) {
  await loadEnv('gneef');
  cityPlaza(scene, 3); lights(scene, null, { sun: [-50, 80, 60], area: 9 });
  const ch = makeCharacter(window.LOOK || HERO); scene.add(ch.root);
  const views = [[0, 4.9, 4.2, 4.7], [3.2, 5.0, 3.0, 4.7], [4.3, 5.0, 0.2, 4.7], [-0.5, 5.2, -4.2, 4.7], [0, 5.2, 13, 3.4], [1.0, 3.9, 3.6, 4.8]];
  const emos = ['neutral', 'happy', 'shock', 'worried', 'angry', 'excited'];
  return { update(t) {
    const i = Math.floor(t); act(ch, { emos: [[0, emos[i]]], talk: [] }, 0.5);
    const v = views[i]; camera.fov = 50; camera.updateProjectionMatrix();
    camera.position.set(v[0], v[1], v[2]); camera.lookAt(0, v[3], 0);
  } };
}
