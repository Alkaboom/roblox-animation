// Harness smoke test: soft sun shadows + bloom on the GPU.
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export async function setup({ THREE, renderer, width, height }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#5aa0ff');
  const cam = new THREE.PerspectiveCamera(40, width / height, 0.1, 500);
  cam.position.set(0, 3, 9);
  cam.lookAt(0, 2, 0);
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#8a7a60', 1.2));
  const sun = new THREE.DirectionalLight('#fff4e0', 3);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#eee4d0' }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 1), new THREE.MeshStandardMaterial({ color: '#ec6a10', roughness: 0.4 }));
  box.position.y = 2; box.castShadow = true; scene.add(box);
  const comp = new EffectComposer(renderer);
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.4, 0.6, 0.85));
  comp.addPass(new OutputPass());
  return {
    render(t) { box.rotation.y = t * 1.5; comp.render(); },
  };
}
