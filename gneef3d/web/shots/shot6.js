// Gneef 10s clip, shot 6 (7.50-8.80 s) "crash cars into buildings": a red sedan swerves across the pavement and noses
// into the glass storefront. Static camera out on the road; car starts big at frame left and ends small at the wall.
import * as THREE from 'three';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAPTIONS, LOOK, cameraKeys, glassWall, carModel, clamp01 } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  glassWall(scene, 6);
  lights(scene, null, { sun: [-50, 85, 60], target: [0, 0, 0], area: 30 });
  const red = carModel('sedan', '#d8141c'); scene.add(red);
  // dust puff on impact
  const puff = new THREE.Group(); scene.add(puff);
  const pm = new THREE.MeshStandardMaterial({ color: '#d9d2c4', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + (i % 3) * 0.4, 1), pm); b.userData.d = [Math.cos(i * 2.1) * 2, 0.6 + (i % 4) * 0.5, Math.sin(i * 1.3)]; puff.add(b); }
  // real short: the car fills the left of frame at 7.50 s and is nosed into the wall by ~8.0 s, then smokes
  // r9: at 7.58 s the car is ~19-21 studs from the lens (about a quarter of the frame tall), not 9: start it further out
  // (6 fps sheet: big at frame left 7.50-7.67, then it races ~20 studs AWAY to the wall by 8.0, ending small there)
  // r12 (Gneef 6a-c): the car comes in from frame left already about the size it ends at (~40% of frame wide),
  // driving ALONG the road, then swerves across the pavement and noses into the glass. Quadratic path, heading
  // follows the path tangent. Lens ~34 studs out, 3 up, FOV 70.
  // r13 (6 fps grabs): at 7.50 the car is BIG at frame left (~12 studs from the lens), then races diagonally away
  // to the right and noses into the glass by ~7.9; at the wall it still spans ~60% of the frame (lens ~20 studs out)
  const P0 = new THREE.Vector3(-9, 0, 12.5), PC = new THREE.Vector3(-2, 0, 8.5), P1 = new THREE.Vector3(3, 0, -0.6), HIT = 7.92;
  const at = (k) => P0.clone().multiplyScalar((1 - k) ** 2).add(PC.clone().multiplyScalar(2 * k * (1 - k))).add(P1.clone().multiplyScalar(k * k));
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      const k = clamp01((t - 7.42) / (HIT - 7.42)), ke = 1 - (1 - k) * (1 - k) * 0.25 - 0.75 * (1 - k);
      const p = at(ke), d = at(Math.min(1, ke + 0.02)).sub(at(Math.max(0, ke - 0.02)));
      const after = Math.max(0, t - HIT);
      if (after > 0) p.add(new THREE.Vector3(-0.3, 0, 0.6).multiplyScalar(Math.sin(Math.min(after * 9, Math.PI)) * 0.6));
      red.position.copy(p); red.position.y = p.z < 6.6 ? 0.6 : 0;
      const head = k < 1 ? Math.atan2(d.x, d.z) : Math.PI - 0.55;
      red.rotation.set(after > 0 ? -0.04 * Math.sin(after * 20) * Math.exp(-after * 5) : 0, head, 0);
      puff.visible = after > 0;
      puff.position.set(P1.x + 3.0, 1.5, -3.4);
      puff.children.forEach((b) => { const d = b.userData.d, s = Math.min(1, after * 4); b.position.set(d[0] * s, d[1] * s + after * 1.2, d[2] * s); b.scale.setScalar(0.4 + s + after * 0.5); });
      pm.opacity = 0.55 * Math.max(0, 1 - after * 0.7);
      cameraKeys(camera, [
        [7.45, [-1.0, 4.0, 22], [1.5, 3.2, -2], 70, { move: [0.12, 0, 0] }],
      ], t, { shake: 0.04, seed: 17 });
    },
  };
}
