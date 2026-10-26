// r16 face look-dev: every emotion in face.js on a grid of heads (heads only), lit like the plaza.
// t=0 hero (with hair), t=1 noob (bald, bigFace zoom like in the clip); t+2 / t+4 = the same with mouth state 1 / 2.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { EMO } from '../face.js';
import { textCanvas } from '../tex.js';
import { bigFace } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-20, 60, 80], target: [0, 0, 0], area: 40 });
  const names = Object.keys(EMO), cols = 4, gx = 1.75, gy = 1.95;
  const rows = Math.ceil(names.length / cols);
  const sets = [CAST.hero, CAST.noob];
  const groups = sets.map((spec, k) => {
    const g = new THREE.Group(), heads = {};
    names.forEach((n, i) => {
      const ch = makeCharacter({ ...spec, tag: null, ring: false });
      if (k === 1) bigFace(ch);
      const h = ch.head; h.parent.remove(h); h.rotation.set(0, 0, 0);
      h.position.set((i % cols - (cols - 1) / 2) * gx, -Math.floor(i / cols) * gy, 0); g.add(h); heads[n] = ch;
      const tc = textCanvas(n, { size: 48 }), lw = 0.22 * tc.width / tc.height;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(lw, 0.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc), transparent: true }));
      lab.position.set(h.position.x, h.position.y - 0.88, 0.7); g.add(lab);
    });
    g.userData.heads = heads; scene.add(g); return g;
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#6f8099', roughness: 1 }));
  back.position.z = -3; scene.add(back);
  const cy = -(rows - 1) * gy / 2;
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      const which = Math.round(t) % 2, open = Math.floor(Math.round(t) / 2);
      groups.forEach((g, k) => { g.visible = k === which; });
      for (const n of names) groups[which].userData.heads[n].setFace(n, open, false, 0);
      camera.position.set(0, cy + 0.6, 30); camera.fov = 23; camera.updateProjectionMatrix(); camera.lookAt(0, cy, 0);
    },
  };
}
