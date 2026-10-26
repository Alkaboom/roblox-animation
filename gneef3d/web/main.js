// Renderer + post (Roblox "Future"-ish look: ACES, soft shadows, bloom, saturation/contrast grade), captions, frame grab.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { skyDome } from './world.js';
import { preloadAssets } from './assets.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// warm: Roblox-style split tone (r9) - highlights pushed golden-yellow, deep shade nudged blue
const Grade = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.18 }, con: { value: 1.08 }, vig: { value: 0.18 }, lift: { value: 0.0 }, warm: { value: 1.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vig, lift, warm; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb *= mix(vec3(1.0), vec3(1.06, 1.01, 0.88), warm * smoothstep(0.12, 0.7, l) * (1.0 - 0.7 * smoothstep(0.78, 0.98, l))); // whites stay white
      c.rgb += warm * vec3(-0.012, 0.0, 0.022) * (1.0 - smoothstep(0.0, 0.4, l));
      c.rgb = mix(vec3(l), c.rgb, sat); c.rgb = (c.rgb-0.5)*con+0.5+lift;
      float d = distance(vUv, vec2(0.5)); c.rgb *= 1.0 - vig*smoothstep(0.35,0.85,d); gl_FragColor = c; }`,
};

let R, composer, scene, camera, shot, W, H, out2d, captions = [];
window.boot = async (name, w, h) => {
  W = w; H = h;
  await document.fonts.load('64px Cap'); await document.fonts.load('64px Tag');
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setSize(W, H); R.setPixelRatio(1);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95;
  R.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(R.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 2000);
  await preloadAssets(); // r25: GLB accessories load here, once, before the shot builds (frame(t) stays synchronous)
  const mod = await import(`/web/shots/${name}.js`);
  shot = await mod.build({ THREE, scene, camera, renderer: R, W, H });
  // IBL from the sky so glass/cars reflect it
  const envScene = new THREE.Scene(); envScene.add(skyDome(...(shot.sky || [])));
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = shot.envI ?? 0.55;
  if (!shot.noSky) scene.add(skyDome(...(shot.sky || [])));
  if (shot.fog !== false) scene.fog = new THREE.Fog(shot.fogColor || '#b8cde0', shot.fogNear || 150, shot.fogFar || 900);
  composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, camera));
  // r25: opt-in ambient occlusion (shot.ao = strength 0..1): contact darkening in corners, under tables, between
  // props (Yami: interiors looked flat). Off unless a shot asks, so older shots render exactly as before.
  if (shot.ao) { const ao = new GTAOPass(scene, camera, W, H); ao.blendIntensity = shot.ao; ao.updateGtaoMaterial({ radius: shot.aoRadius ?? 0.8, distanceExponent: 1.5, thickness: 1.2, scale: 1.0 }); composer.addPass(ao); }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), shot.bloom ?? 0.28, 0.5, 0.86));
  composer.addPass(new OutputPass());
  const g = new ShaderPass(Grade); Object.assign(g.uniforms.sat, { value: shot.sat ?? 1.18 }); Object.assign(g.uniforms.con, { value: shot.con ?? 1.08 }); g.uniforms.warm.value = shot.warm ?? 1.0;
  composer.addPass(g);
  out2d = document.createElement('canvas'); out2d.width = W; out2d.height = H;
  captions = shot.captions || [];
  return true;
};

function drawCaption(ctx, t) {
  let word = null; for (const [t0, w] of captions) if (t >= t0) word = w;
  if (!word) return;
  const size = Math.round(W * 0.075);
  ctx.font = `${size}px Cap`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x = W / 2, y = H * (shot.captionY ?? 0.68);
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText(word, x + size * 0.04, y + size * 0.07);
  ctx.strokeStyle = '#000'; ctx.lineWidth = size * 0.16; ctx.strokeText(word, x, y);
  ctx.fillStyle = '#fff'; ctx.fillText(word, x, y);
}

// Name tags: in Gneef's footage they are close to a FIXED world size, ~0.45 stud per character (noob2009 ~4.1 studs
// wide at 11 studs, FroggyFan22 ~4.8-4.9 in shots 1 and 3, r9), growing only slightly with distance. The old curve
// made them 2.4x too small in close-ups.
const _v = new THREE.Vector3();
function sizeTags() {
  scene.traverse(o => { if (o.isSprite && o.userData.tag) { const d = o.getWorldPosition(_v).distanceTo(camera.position); const h = 1.1 * Math.pow(Math.max(d, 8) / 12, 0.15); o.scale.set(h * o.userData.tag, h, 1); } });
}
// Contact shadows land on the surface below each character (r12): raycast down from the hips, skipping the
// character itself, sprites and see-through effects; the blob shrinks and fades with height above the ground.
const _ray = new THREE.Raycaster(), _down = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3(), _q = new THREE.Quaternion();
let _blockers = null;
function groundShadows() {
  const shadows = []; scene.traverse((o) => { if (o.userData.contact) shadows.push(o); });
  if (!shadows.length) return;
  if (!_blockers) { _blockers = []; scene.traverse((o) => { if (o.isMesh && !o.userData.contact && o.material && !o.material.transparent && o.receiveShadow) _blockers.push(o); }); }
  for (const s of shadows) {
    const root = s.parent; if (!root.visible) continue;
    root.updateWorldMatrix(true, false);
    root.getWorldPosition(_o); _o.y += 2.2;
    _ray.set(_o, _down); _ray.far = 200;
    const hit = _ray.intersectObjects(_blockers, false).find((h) => { let p = h.object; while (p) { if (p === root) return false; p = p.parent; } return true; });
    if (!hit) { s.visible = false; continue; }
    s.visible = true;
    const h = Math.max(0, _o.y - 2.2 - hit.point.y);
    const local = root.worldToLocal(hit.point.clone().add(new THREE.Vector3(0, 0.03, 0)));
    s.position.copy(local);
    root.getWorldQuaternion(_q); s.quaternion.copy(_q.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)));
    const k = 1 / (1 + h * 0.12); s.scale.setScalar(0.6 + 0.4 * k); s.material.opacity = 0.25 + 0.75 * k;
  }
}
window.frame = (t) => {
  shot.update(t);
  sizeTags();
  groundShadows();
  composer.render();
  const ctx = out2d.getContext('2d');
  ctx.drawImage(R.domElement, 0, 0);
  drawCaption(ctx, t);
  if (shot.overlay) shot.overlay(ctx, t, W, H);
  return out2d.toDataURL('image/jpeg', 0.93);
};
