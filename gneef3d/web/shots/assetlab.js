// r26 imported-hair look-dev: each candidate in LIST on the hero's head (bald head + face), 4 turns per hair.
// still t = 4 * index + turn (turn 0 front, 1 three-quarter, 2 side, 3 back), Gneef close-up framing.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST, SKIN } from '../cast.js';

export const LIST = [['asset:hair_hero_adv', '#ff6410', SKIN.peach], ['asset:hair_messy_chibi', '#221d1d', SKIN.light], ['asset:hair_bun_gran', '#cfcac4', SKIN.peach],
  ['asset:hair_old_puffy', '#e2e2e6', SKIN.pale], ['asset:hair_long_red', '#b8341a', SKIN.light], ['asset:hair_long_sloyd', '#6b3a1e', SKIN.light]];

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-30, 60, 70], target: [0, 0, 0], area: 20 });
  const heads = LIST.map(([hair, hairColor, skin], i) => {
    const ch = makeCharacter({ ...CAST.hero, hair, hairColor, skin, tag: null, ring: false }); const h = ch.head; h.parent.remove(h);
    h.position.set(i * 10, 0, 0); scene.add(h); ch.setFace('neutral', 0, false, 0); return h;
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(400, 100), new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 1 })); back.position.set(30, 0, -6); scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'], fog: false,
    update(t) {
      const k = Math.floor(t / 4 + 1e-6), a = Math.round(t - k * 4);
      heads.forEach((h, i) => { h.visible = i === k; h.rotation.y = [0, -0.75, -1.5, Math.PI][a]; });
      camera.position.set(k * 10, 0.35, 4.8); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(k * 10, 0.1, 0);
    },
  };
}
