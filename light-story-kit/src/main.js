import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { makeShots, captionWords, clamp } from './shots.js';
import { makeStory, storyWords } from './story.js';

const OUT_W = 1080, OUT_H = 1920;

export async function createPlayer(stageCanvas, { scale = 0.5, render = false, story = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95; // PC thread value (Roblox Future-ish)
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const prod = story ? makeStory(renderer) : makeShots(renderer);
  const words = story ? storyWords() : captionWords();
  const cam = prod.camera;

  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, rt);
  const rp = new RenderPass(new THREE.Scene(), cam);
  const bokeh = new BokehPass(new THREE.Scene(), cam, { focus: 10, aperture: 0.002, maxblur: 0.008 });
  const _r = bokeh.render.bind(bokeh);
  bokeh.render = (...a) => { // depth prepass must skip sprites/particles/sky
    const hidden = [];
    bokeh.scene.traverse(o => { if (o.userData.noDepth && o.visible) { o.visible = false; hidden.push(o); } });
    _r(...a); hidden.forEach(o => (o.visible = true));
  };
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.9);
  const output = new OutputPass();
  // COMBINED grade: the PC thread's Roblox split tone (highlights golden, deep shade nudged blue, whites stay white;
  // sat/con from its LOOK) + a soft-focus pass (Gneef's footage is softer than a clean render: YouTube encode + Roblox
  // haze, the PC critic's open gap) + vignette. Film grain removed: Gneef's footage has none.
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, con: { value: 1.02 }, warm: { value: 1.0 }, vig: { value: 0.2 }, soft: { value: 0.35 }, texel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, warm, vig, soft; uniform vec2 texel; varying vec2 vUv;
      void main(){ vec4 c=texture2D(tDiffuse,vUv);
        vec3 b=(texture2D(tDiffuse,vUv+vec2(texel.x,0.0)).rgb+texture2D(tDiffuse,vUv-vec2(texel.x,0.0)).rgb
               +texture2D(tDiffuse,vUv+vec2(0.0,texel.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.0,texel.y)).rgb)*0.25;
        c.rgb=mix(c.rgb,b,soft);
        float l=dot(c.rgb,vec3(0.299,0.587,0.114));
        c.rgb*=mix(vec3(1.0),vec3(1.06,1.01,0.88),warm*smoothstep(0.12,0.7,l)*(1.0-0.7*smoothstep(0.78,0.98,l)));
        c.rgb+=warm*vec3(-0.012,0.0,0.022)*(1.0-smoothstep(0.0,0.4,l));
        c.rgb=mix(vec3(l),c.rgb,sat); c.rgb=(c.rgb-0.5)*con+0.5;
        vec2 d=vUv-0.5; d.x*=0.5625; c.rgb*=1.0-vig*smoothstep(0.2,0.62,length(d));
        gl_FragColor=c; }`,
  });
  composer.addPass(rp); composer.addPass(bokeh); composer.addPass(bloom); composer.addPass(output); composer.addPass(grade);

  const ctx = stageCanvas.getContext('2d');
  stageCanvas.width = OUT_W; stageCanvas.height = OUT_H;
  const opts = { captions: true, fx: true };

  function setScale(s) {
    scale = s;
    const w = Math.round(OUT_W * s), h = Math.round(OUT_H * s);
    renderer.setSize(w, h, false); composer.setSize(w, h);
    prod.res.set(w, h);
    grade.uniforms.texel.value.set(1 / w, 1 / h);
  }
  setScale(scale);

  // Captions: one word, Gneef style as measured by the PC thread: white heavy rounded font, black stroke 0.16 x size,
  // hard drop shadow, ~68% down, lowercase except "I" and names (story.js), small pop-in.
  function drawCaption(T) {
    const w = words.find(w => T >= w.t0 && T < w.t1); if (!w) return;
    const age = T - w.t0;
    const k = clamp(age / 0.12);
    const s = 0.82 + 0.18 * (1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2));
    let size = Math.round(OUT_W * 0.078);
    ctx.save();
    ctx.translate(OUT_W / 2, OUT_H * 0.68); ctx.scale(s, s);
    ctx.font = `700 ${size}px Caption, Poppins, Arial Black, sans-serif`;
    if (ctx.measureText(w.text).width > OUT_W * 0.86) { size = Math.round(size * 0.78); ctx.font = `700 ${size}px Caption, Poppins, Arial Black, sans-serif`; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillText(w.text, size * 0.05, size * 0.08);
    ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#000'; ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillText(w.text, 0, 0);
    ctx.restore();
  }

  // Contact shadows (PC thread r12): each character's blob is raycast onto whatever is under its hips every frame,
  // shrinking and fading with height, so jumpers keep a shadow on the ground. Hidden or lying-down characters get none.
  const _ray = new THREE.Raycaster(), _down = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(-Math.PI / 2, 0, 0);
  const blockersOf = new WeakMap();
  const isChar = (o) => { for (let p = o; p; p = p.parent) if (p.name && p.name.startsWith('R6_')) return true; return false; };
  function groundShadows(scene) {
    const shadows = []; scene.traverse(o => { if (o.userData.contact) shadows.push(o); });
    if (!shadows.length) return;
    let blockers = blockersOf.get(scene);
    if (!blockers) { blockers = []; scene.traverse(o => { if (o.isMesh && !o.userData.contact && o.material && !Array.isArray(o.material) && !o.material.transparent && o.receiveShadow && !isChar(o)) blockers.push(o); }); blockersOf.set(scene, blockers); }
    for (const s of shadows) {
      const root = s.parent; root.updateWorldMatrix(true, false); root.getWorldPosition(_o);
      if (!root.visible || _o.y < -100 || Math.abs(root.rotation.x) > 0.3 || Math.abs(root.rotation.z) > 0.3) { s.visible = false; continue; }
      _o.y += 2.2 * root.scale.y; _ray.set(_o, _down); _ray.far = 60;
      const hit = _ray.intersectObjects(blockers, false)[0];
      if (!hit) { s.visible = false; continue; }
      s.visible = true;
      const h = Math.max(0, _o.y - 2.2 * root.scale.y - hit.point.y);
      s.position.copy(root.worldToLocal(hit.point.clone().add(new THREE.Vector3(0, 0.03, 0))));
      root.getWorldQuaternion(_q); s.quaternion.copy(_q.invert()).multiply(new THREE.Quaternion().setFromEuler(_e));
      const kk = 1 / (1 + h * 0.12); s.scale.setScalar(0.6 + 0.4 * kk); s.material.opacity = 0.25 + 0.75 * kk;
    }
  }

  function renderAt(T) {
    const st = prod.evaluate(T);
    rp.scene = st.scene; bokeh.scene = st.scene;
    bokeh.uniforms.focus.value = st.focus;
    // Gneef's depth of field is mild (Roblox DOF FarIntensity ~0.18, PC thread Studio script): ~half our old aperture
    bokeh.uniforms.aperture.value = st.aperture * 0.55;
    bokeh.uniforms.maxblur.value = 0.009;
    bokeh.enabled = opts.fx; bloom.enabled = opts.fx; grade.enabled = true;
    const look = { sat: 1.12, con: 1.02, warm: 1.0, vig: 0.2, bloomK: 1, ...(st.world && st.world.look), ...(st.look || {}) };
    grade.uniforms.sat.value = look.sat * (st.grade ?? 1); grade.uniforms.con.value = look.con;
    grade.uniforms.warm.value = look.warm; grade.uniforms.vig.value = look.vig;
    bloom.strength = (st.bloom ?? 0.5) * (look.bloomK ?? 1);
    groundShadows(st.scene);
    composer.render();
    ctx.drawImage(renderer.domElement, 0, 0, OUT_W, OUT_H);
    if (opts.captions) drawCaption(T);
    return st;
  }

  return { renderAt, duration: prod.duration, shots: prod.shots, setScale, opts, renderer };
}
