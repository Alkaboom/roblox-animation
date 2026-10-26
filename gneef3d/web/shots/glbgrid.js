// r26 candidate review: every downloaded Sloyd model in assets/src/sloyd_<id>/<id>.glb, normalised to the same
// height, on a grid with its id. t = 0 front, 1 three-quarter, 2 back; t = 3 + k = model k alone, close on its head.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lights } from '../world.js';
import { textCanvas } from '../tex.js';

export const IDS = ['zecvp', 'pmjrv5b5', 'c92xwje9', 'xn6hgwcd', '5pwc50te', 'juh3l5xg', 'lx2iq', '2djm9jgl', 'he58yy1d', '0va31bxo', 'dqfy0kqg', 'uebm6zfo', 'o3odgss9', 'iy613', 'z3p26yeh', 'urw6es6e', 't6zhhnze', 'vvcgrr8n'];
export async function build({ scene, camera }) {
  lights(scene, null, { sun: [-30, 60, 70], target: [0, 0, 0], area: 60 });
  const L = new GLTFLoader(), cols = 6, items = [];
  await Promise.all(IDS.map(async (id, i) => {
    const g = (await L.loadAsync(`/assets/src/sloyd_${id}/${id}.glb`)).scene, b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3());
    const k = 5 / s.y, wrap = new THREE.Group(); g.scale.setScalar(k); g.position.set(-(b.min.x + s.x / 2) * k, -b.min.y * k, -(b.min.z + s.z / 2) * k); wrap.add(g);
    wrap.position.set((i % cols) * 6, -Math.floor(i / cols) * 8, 0); scene.add(wrap);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(textCanvas(`${i} ${id}`, { size: 48 })) })); lab.scale.set(4, 0.8, 1); lab.position.set(0, 5.8, 0); wrap.add(lab);
    items[i] = wrap;
  }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#b9b2a6' })); back.position.z = -10; scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'], fog: false,
    update(t) {
      const k = Math.round(t);
      if (k < 3) { items.forEach((w) => { w.visible = true; w.children[0].rotation.y = [0, -0.8, Math.PI][k]; }); camera.position.set(15, -6, 46); camera.fov = 40; camera.updateProjectionMatrix(); camera.lookAt(15, -6, 0); return; }
      const j = k - 3; items.forEach((w, i) => { w.visible = i === j; }); const w = items[j];
      w.children[0].rotation.y = (t - k) * 10; // 3.0 front, 3.08 three-quarter-ish, 3.3 back
      camera.position.set(w.position.x, w.position.y + 4.4, w.position.z + 4); camera.fov = 40; camera.updateProjectionMatrix(); camera.lookAt(w.position.x, w.position.y + 4.2, 0);
    },
  };
}
