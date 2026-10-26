// r19 low-poly hair look-dev (hairlp.js): 8 styles on a 2x4 grid of heads, plaza light.
// t=0 front, t=1 three-quarter (screen-left), t=2 back, t=3 hero alone at Gneef's 3.33 s angle, t=4 hero 3/4 big.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST, SKIN } from '../cast.js';

export const LOOKS = [
  ['lp:hero', '#ff6410', SKIN.peach, 'neutral'], ['lp:messy', '#161516', SKIN.light, 'neutral'],
  ['lp:short', '#2a1a12', SKIN.light, 'neutral'], ['lp:long', '#6b3a1e', SKIN.light, 'happy'],
  ['lp:buns', '#d6461f', SKIN.light, 'happy'], ['lp:ponytail', '#1d1a1a', SKIN.tan, 'neutral'],
  ['lp:old+stache', '#d9d9de', SKIN.pale, 'neutral'], ['lp:short+beard', '#3a2414', SKIN.light, 'neutral'],
];

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const heads = LOOKS.map(([hair, hairColor, skin, emo], i) => {
    const ch = makeCharacter({ ...CAST.hero, hair, hairColor, skin, tag: null, ring: false }); const h = ch.head; h.parent.remove(h);
    h.position.set((i % 2 - 0.5) * 2.7, -Math.floor(i / 2) * 2.9, 0); scene.add(h); ch.setFace(emo, 0, false, 0); return h;
  });
  const solo = makeCharacter({ ...CAST.hero, hair: 'lp:hero', tag: null, ring: false }); const sh = solo.head; sh.parent.remove(sh);
  sh.position.set(30, 0, 0); scene.add(sh); solo.setFace('confused', 1, false, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), new THREE.MeshStandardMaterial({ color: '#c9c3b8', roughness: 1 }));
  back.position.z = -6; scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      const k = Math.round(t), ry = [0, -0.75, Math.PI][k] ?? 0;
      heads.forEach((h) => { h.rotation.y = ry; });
      if (k < 3) { camera.position.set(0, -4.35 + 0.3, 21); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(0, -4.35, 0); }
      else { sh.rotation.y = k === 3 ? -0.17 : -0.75; camera.position.set(30, 0.35, 5.2); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(30, 0.05, 0); }
    },
  };
}
