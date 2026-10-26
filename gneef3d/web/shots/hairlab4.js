// r23 shell-hair look-dev (hairshell.js). t=0 front grid of 8 styles, 1 grid 3/4, 2 grid back; hero alone at the
// hair board's angles: 3 front, 4 three-quarter, 5 side, 6 back 3/4, 7 back, 8 from above, 9 Gneef's 3.33 s angle.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST, SKIN } from '../cast.js';

// the hair system under test: hairlab4lp.js sets globalThis.HAIRPRE = 'lp:' to render r19-r22 hair at the same angles
export const LOOKS = [
  ['hero', '#ff6410', SKIN.peach, 'neutral'], ['messy', '#221d1d', SKIN.light, 'neutral'],
  ['short', '#2a1a12', SKIN.light, 'neutral'], ['long', '#6b3a1e', SKIN.light, 'happy'],
  ['buns', '#d6461f', SKIN.light, 'happy'], ['ponytail', '#1d1a1a', SKIN.tan, 'neutral'],
  ['old+stache', '#d9d9de', SKIN.pale, 'neutral'], ['short+beard', '#3a2414', SKIN.light, 'neutral'],
];

export async function build({ scene, camera }) {
  const PRE = globalThis.HAIRPRE || 'sh:';
  await loadEnv('gneef');
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const heads = LOOKS.map(([hair, hairColor, skin, emo], i) => {
    const ch = makeCharacter({ ...CAST.hero, hair: PRE + hair, hairColor, skin, tag: null, ring: false }); const h = ch.head; h.parent.remove(h);
    h.position.set((i % 2 - 0.5) * 2.7, -Math.floor(i / 2) * 2.9, 0); scene.add(h); ch.setFace(emo, 0, false, 0); return h;
  });
  const solo = makeCharacter({ ...CAST.hero, hair: PRE + 'hero', tag: null, ring: false }); const sh = solo.head; sh.parent.remove(sh);
  sh.position.set(30, 0, 0); scene.add(sh); solo.setFace('confused', 1, false, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), new THREE.MeshStandardMaterial({ color: '#c9c3b8', roughness: 1 }));
  back.position.z = -6; scene.add(back);
  const ANG = { 3: [0, 0.35], 4: [-0.7, 0.35], 5: [-1.45, 0.35], 6: [-2.4, 0.6], 7: [Math.PI, 0.5], 8: [-0.2, 3.2], 9: [-0.17, 0.35], 10: [1.45, 0.35] }; // r29: 10 = other side
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      const k = Math.round(t);
      heads.forEach((h) => { h.rotation.y = [0, -0.75, Math.PI][k] ?? 0; });
      if (k < 3) { camera.position.set(0, -4.35 + 0.3, 21); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(0, -4.35, 0); return; }
      const [ry, cy] = ANG[k]; sh.rotation.y = ry;
      camera.position.set(30, cy, k === 8 ? 2.2 : 5.2); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(30, 0.1, 0);
    },
  };
}
