// r25 GLB inspector: loads globalThis.GLB (default the Sloyd test file) and shows it from 4 sides (t = 0..3),
// auto-framed on its bounding box. For checking downloaded assets before they go into the manifest.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lights } from '../world.js';

export async function build({ scene, camera }) {
  lights(scene, null, { sun: [-30, 60, 70], target: [0, 0, 0], area: 20 });
  const g = (await new GLTFLoader().loadAsync(globalThis.GLB || '/assets/src/sloyd_zecvp/zecvp.glb')).scene; scene.add(g);
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const back = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#b9b2a6' })); back.position.z = c.z - s.length() * 2; scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'], fog: false,
    update(t) {
      const a = Math.round(t) * Math.PI / 2, r = Math.max(s.x, s.y) * 1.6;
      g.rotation.y = a; camera.position.set(c.x, c.y + s.y * 0.1, c.z + r); camera.fov = 40; camera.updateProjectionMatrix(); camera.lookAt(c);
      back.visible = true;
    },
  };
}
