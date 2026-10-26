// r16 hair look-dev: one head in four turns (front, 3/4 screen-left, 3/4 screen-right, back) on a 2x2 grid, plaza light.
// t=0 hero 'mop:hero', t=1 'mop:messy' (black), t=2 'mop:short', t=3 hero at Gneef's 3.33 s angle (single, large).
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST } from '../cast.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 0, 0], area: 30 });
  const specs = [CAST.hero, { ...CAST.npcWhite }, { ...CAST.cop, hat: null }];
  const turns = [0, -0.75, 0.75, Math.PI];
  const sets = specs.map((spec) => {
    const g = new THREE.Group();
    turns.forEach((ry, i) => {
      const ch = makeCharacter({ ...spec, tag: null, ring: false }); const h = ch.head; h.parent.remove(h);
      h.rotation.set(0, ry, 0); h.position.set((i % 2 - 0.5) * 2.4, -Math.floor(i / 2) * 2.5, 0); g.add(h);
      ch.setFace(i === 0 ? 'confused' : 'neutral', i === 0 ? 1 : 0, false, 0);
    });
    scene.add(g); return g;
  });
  const solo = makeCharacter({ ...CAST.hero, tag: null, ring: false }); const sh = solo.head; sh.parent.remove(sh);
  sh.position.set(30, 0, 0); sh.rotation.y = -0.17; scene.add(sh); solo.setFace('confused', 1, false, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), new THREE.MeshStandardMaterial({ color: '#c9c3b8', roughness: 1 }));
  back.position.z = -6; scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      const k = Math.round(t);
      sets.forEach((g, i) => { g.visible = i === k; });
      if (k < 3) { camera.position.set(0, -1.25 + 0.3, 13); camera.fov = 26; camera.updateProjectionMatrix(); camera.lookAt(0, -1.25, 0); }
      else { camera.position.set(31.0, 0.35, 4.6); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(30, 0.05, 0); }
    },
  };
}
