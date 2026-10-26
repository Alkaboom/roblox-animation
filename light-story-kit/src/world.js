// Environments: day suburb, night suburb (+ clock), bedroom. All geometry procedural.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  rng, concreteTex, asphaltTex, grassTex, brickTex, sidingTex, roofTex, woodTex, stripesTex,
  clockFaceTex, softDotTex, cloudTex, smokeTex, windowTex,
} from './tex.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
const shadowAll = (obj, cast = true, recv = true) => obj.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } });

let _env = null;
export function envMap(renderer) { // studio-style env, still used indoors (bedroom)
  if (_env) return _env;
  const pm = new THREE.PMREMGenerator(renderer);
  _env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  return _env;
}
// PC thread (main.js): outdoor IBL is PMREM'd from the sky itself, so plastic and glass reflect the real sky colour
const _skyEnv = {};
function skyEnv(renderer, night) {
  if (_skyEnv[night]) return _skyEnv[night];
  const s = new THREE.Scene(); s.add(night ? nebulaSky() : daySky());
  const pm = new THREE.PMREMGenerator(renderer);
  _skyEnv[night] = pm.fromScene(s, 0.02).texture;
  return _skyEnv[night];
}

// ---------------- skies ----------------
export function daySky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#1356c9') }, mid: { value: new THREE.Color('#3f8cea') }, hor: { value: new THREE.Color('#b8daf6') }, sunDir: { value: new THREE.Vector3(0.4, 0.7, -0.2).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 top, mid, hor, sunDir; varying vec3 vDir;
      void main(){ vec3 d=normalize(vDir); float h=clamp(d.y,0.0,1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0,0.25,h)); c = mix(c, top, smoothstep(0.25,0.9,h));
        float s = max(dot(d,sunDir),0.0); c += vec3(1.0,0.95,0.85)*pow(s,64.0)*0.6 + vec3(1.0,0.9,0.7)*pow(s,6.0)*0.08;
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), m);
  s.frustumCulled = false; s.renderOrder = -10; s.userData.noDepth = true;
  return s;
}

export function nebulaSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform float time; varying vec3 vDir;
      float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=0.5,s=0.0; for(int i=0;i<6;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float n1 = fbm(d*2.0 + vec3(3.1,1.7,0.0));
        float n2 = fbm(d*3.6 + vec3(n1*2.2, n1*1.3, 0.0));
        float neb = smoothstep(0.42, 0.78, n2);
        vec3 base = mix(vec3(0.015,0.012,0.05), vec3(0.07,0.04,0.17), smoothstep(-0.1,0.9,d.y));
        float m = fbm(d*1.4 + 7.0);
        vec3 c1 = vec3(0.50,0.20,0.85), c2 = vec3(0.95,0.25,0.55), c3 = vec3(0.22,0.32,1.0);
        vec3 nc = mix(mix(c3,c1,smoothstep(0.35,0.55,m)), c2, smoothstep(0.55,0.72,m));
        vec3 col = base + nc*neb*0.95 + nc*pow(n2,3.0)*0.9;
        col *= mix(1.0, 0.25, smoothstep(0.55,0.72,fbm(d*7.0+11.0))*neb);
        // bright core glow
        col += vec3(0.9,0.6,1.0) * pow(max(dot(d, normalize(vec3(-0.3,0.55,0.75))),0.0), 40.0) * 0.8;
        vec3 sp = d*380.0; vec3 id = floor(sp); float h = hash(id); vec3 f = fract(sp)-0.5;
        float star = step(0.982,h) * smoothstep(0.32,0.0,length(f)) * (0.4+0.9*hash(id+3.0));
        col += vec3(0.9,0.92,1.0)*star*2.2;
        col *= (smoothstep(-0.25, 0.05, d.y)*0.85+0.15) * 0.62;
        gl_FragColor = vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), m);
  s.frustumCulled = false; s.renderOrder = -10; s.userData.noDepth = true;
  return s;
}

// ---------------- props ----------------
function pineTree(r, s = 1, night = false) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 5, 7), std({ color: '#5a3b26' })); trunk.position.y = 2.5; g.add(trunk);
  const col = new THREE.Color().setHSL(0.36 + r() * 0.04, 0.45, 0.2 + r() * 0.06);
  if (night) col.multiplyScalar(0.8);
  const m = std({ color: col, flatShading: true });
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(5.2 - i * 1.15, 6.5, 9, 1), m);
    cone.position.y = 5.5 + i * 3.6; cone.rotation.y = r() * 3; g.add(cone);
  }
  g.scale.setScalar(s); shadowAll(g); return g;
}
function leafTree(r, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 7, 7), std({ color: '#6a4a33' })); trunk.position.y = 3.5; g.add(trunk);
  const m = std({ color: new THREE.Color().setHSL(0.27 + r() * 0.05, 0.5, 0.3 + r() * 0.06), flatShading: true });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 + r() * 1.4, 1), m);
    b.position.set((r() - 0.5) * 5, 8 + r() * 4, (r() - 0.5) * 5); g.add(b);
  }
  g.scale.setScalar(s); shadowAll(g); return g;
}

function house(r, night, style = 0) {
  const g = new THREE.Group();
  const W = 16, D = 12, H = 9;
  const wallTex = style === 1 ? sidingTex(['#e9dcc4', '#d9e2ea', '#efe2b8'][Math.floor(r() * 3)], 55 + style) : brickTex(['#9a5b45', '#a8674f', '#8a4e3c'][Math.floor(r() * 3)], '#cbbfae', 51 + Math.floor(r() * 9));
  wallTex.repeat.set(style === 1 ? 4 : 2, style === 1 ? 2.5 : 1.2);
  const wallMat = std({ map: wallTex });
  const body = new THREE.Mesh(new THREE.BoxGeometry(D, H, W), wallMat); body.position.y = H / 2; g.add(body);
  // gable roof along z
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 1, 0); sh.lineTo(D / 2 + 1, 0); sh.lineTo(0, 5.5); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: W + 1.6, bevelEnabled: false }); rg.translate(0, 0, -(W + 1.6) / 2);
  const rt = roofTex(['#4b4d55', '#5a3d33', '#3d4a5a'][Math.floor(r() * 3)]); rt.repeat.set(0.08, 0.08);
  const roof = new THREE.Mesh(rg, std({ map: rt, roughness: 0.8 })); roof.position.y = H; g.add(roof);
  const gableMat = std({ color: '#efe9df' });
  // chimney
  const ch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5, 1.6), std({ map: brickTex('#8a4e3c', '#bfb3a2', 59) })); ch.position.set(-2, H + 3.5, -W / 4); g.add(ch);
  // windows on +x face (street side), and door
  const wt = windowTex(false), wl = windowTex(true);
  const winMat = night
    ? std({ map: wl, emissive: new THREE.Color('#ffd27a'), emissiveMap: wl, emissiveIntensity: 2.2, roughness: 0.4 })
    : std({ map: wt, roughness: 0.15, metalness: 0.1 });
  const trim = std({ color: '#f6f3ee' });
  const addWin = (z, y, lit = true) => {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.9, 2.5), trim); fr.position.set(D / 2 + 0.05, y, z); g.add(fr);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.5), lit || !night ? winMat : std({ map: wt, color: '#334' }));
    w.rotation.y = Math.PI / 2; w.position.set(D / 2 + 0.22, y, z); g.add(w);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 2.9), trim); sill.position.set(D / 2 + 0.2, y - 1.5, z); g.add(sill);
  };
  addWin(-4.5, 6.3, r() > 0.25); addWin(4.5, 6.3, r() > 0.25); addWin(-4.5, 2.8, r() > 0.2);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 2.4), std({ color: ['#2f4f8f', '#7a1f1f', '#2b2b2b'][Math.floor(r() * 3)], roughness: 0.6 }));
  door.position.set(D / 2 + 0.1, 2.1, 4); g.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 3.4), std({ color: '#9a9690' })); step.position.set(D / 2 + 1, 0.2, 4); g.add(step);

  // foundation band
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(D + 0.3, 0.8, W + 0.3), std({ color: '#7d7a74' })); fnd.position.y = 0.4; g.add(fnd);
  shadowAll(g);
  return g;
}

function streetLamp(night, lit = true) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 11, 8), std({ color: '#3a3d44', metalness: 0.6, roughness: 0.4 })); pole.position.y = 5.5; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), pole.material); arm.position.set(-1.1, 10.9, 0); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.8), pole.material); head.position.set(-2.1, 10.7, 0); g.add(head);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.6), new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(4, 2.8, 1.4) : new THREE.Color('#dddddd'), toneMapped: !night }));
  bulb.position.set(-2.1, 10.42, 0); g.add(bulb);
  if (night && lit) { const l = new THREE.SpotLight('#ffbf6b', 260, 30, 0.95, 0.6, 2); l.position.set(-2.1, 10.3, 0); l.target.position.set(-2.1, 0, 0); g.add(l, l.target); }
  shadowAll(g, true, false);
  return g;
}

function mailbox() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), std({ color: '#f1f1f1' })); post.position.y = 1.6; g.add(post);
  const box = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2, 14, 1, false, 0, Math.PI), std({ color: '#c41d1d', roughness: 0.5 }));
  box.rotation.z = Math.PI / 2; box.rotation.y = Math.PI / 2; box.position.y = 3.2; g.add(box);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 2), box.material); bot.position.y = 3.2; g.add(bot);
  shadowAll(g); return g;
}
function hydrant() {
  const g = new THREE.Group(); const m = std({ color: '#f2c21b', roughness: 0.5 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 10), m); b.position.y = 0.9; g.add(b);
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.47, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); t.position.y = 1.8; g.add(t);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.4, 8), m); n.rotation.z = Math.PI / 2; n.position.y = 1.2; g.add(n);
  shadowAll(g); return g;
}

function mountains(r, night) {
  const g = new THREE.Group();
  const col = night ? '#2a2640' : '#4a5468';
  for (let i = 0; i < 11; i++) {
    const rad = 140 + r() * 140, h = 110 + r() * 120;
    const geo = new THREE.ConeGeometry(rad, h, 28, 10);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k); const f = (y + h / 2) / h; if (f > 0.98) continue;
      const nx = p.getX(k), nz = p.getZ(k);
      const n = (Math.sin(nx * 0.05 + i) + Math.sin(nz * 0.07 + i * 2) + Math.sin((nx + nz) * 0.11)) * 0.33;
      const s = 1 + n * 0.18 * (1 - f) + (r() - 0.5) * 0.06;
      p.setX(k, nx * s); p.setZ(k, nz * s); p.setY(k, y + (r() - 0.5) * 2 * (1 - f));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, std({ color: new THREE.Color(col).offsetHSL(0, 0, (r() - 0.5) * 0.06), roughness: 1 }));
    const a = (i / 11) * Math.PI * 2 + r() * 0.3, d = 700 + r() * 200;
    m.position.set(Math.sin(a) * d, h / 2 - 25, Math.cos(a) * d + 60);
    g.add(m);
  }
  return g;
}

// floating motes / snow-like dust (reference has soft bokeh motes everywhere)
export function motes(count, box, color = '#ffffff', size = 0.25, opacity = 0.55) {
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(count * 3), pos = new Float32Array(count * 3);
  const r = rng(1234);
  for (let i = 0; i < count; i++) {
    base[i * 3] = box.min.x + r() * (box.max.x - box.min.x);
    base[i * 3 + 1] = box.min.y + r() * (box.max.y - box.min.y);
    base[i * 3 + 2] = box.min.z + r() * (box.max.z - box.min.z);
  }
  pos.set(base);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: softDotTex(), color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.noDepth = true;
  pts.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.4 + i) * 0.6;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.3 + i * 1.7) * 0.5 - ((t * 0.25 + i * 0.37) % 1) * 0.0;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.35 + i * 0.5) * 0.6;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// ---------------- suburb ----------------
export function buildSuburb(renderer, night = false) {
  const scene = new THREE.Scene();
  const r = rng(night ? 77 : 42);
  // COMBINED lighting. Day = the PC thread's Roblox "Future" daylight measured on Gneef: deep warm-yellow sun #ffd9a0
  // over a cooler blue sky fill (lit faces go golden, shade stays blue-grey), sun high (~65 deg) so the street stays lit,
  // sky-based IBL, distance haze. Night = the Light kit's purple nebula night (Gneef's night look), unchanged.
  scene.environment = skyEnv(renderer, night);
  scene.environmentIntensity = night ? 0.15 : 0.55;
  scene.fog = night ? new THREE.Fog('#151026', 140, 800) : new THREE.Fog('#c6d9ee', 150, 1000);
  scene.add(night ? nebulaSky() : daySky());

  // lights
  const hemi = night ? new THREE.HemisphereLight('#a6b0ec', '#262040', 1.7) : new THREE.HemisphereLight('#b9d2ff', '#c9a57c', 1.45);
  scene.add(hemi);
  const SUN = night ? [-40, 70, -35] : [35, 85, -20];
  const sun = new THREE.DirectionalLight(night ? '#b8c2ff' : '#ffd9a0', night ? 1.9 : 2.7); // night: cool moonlight keeps skin readable (Gneef nights are blue-lavender, faces still warm)
  sun.position.set(...SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 260;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  if (night) { const rim = new THREE.DirectionalLight('#c06bff', 0.7); rim.position.set(30, 20, 60); scene.add(rim); }

  // ground
  const grass = grassTex(41, night ? '#3d5a3a' : '#5a9a3c'); grass.repeat.set(80, 80);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), std({ map: grass })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);
  const ct = concreteTex(); ct.repeat.set(1, 300 / 6);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 300), std({ map: ct, roughness: 0.95 })); walk.position.set(0, -0.3, 80); walk.receiveShadow = true; scene.add(walk);
  const at = asphaltTex(); at.repeat.set(2, 300 / 10);
  const road = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 300), std({ map: at, roughness: night ? 0.55 : 0.9 })); road.position.set(13.5, -0.5, 80); road.receiveShadow = true; scene.add(road);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 300), std({ color: '#b9b7b1' })); curb.position.set(3.3, -0.3, 80); shadowAll(curb); scene.add(curb);
  const lineMat = std({ color: '#f2c84b', roughness: 0.6 });
  for (let z = -60; z < 230; z += 9) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 4.5), lineMat); l.position.set(13.5, -0.24, z); scene.add(l); }
  // crosswalk
  for (let x = 5; x < 23; x += 2.2) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 6), std({ color: '#e8e8e8' })); l.position.set(x, -0.23, 52); scene.add(l); }
  const walk2 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 300), std({ map: ct.clone(), roughness: 0.95 })); walk2.position.set(27, -0.3, 80); walk2.receiveShadow = true; scene.add(walk2);

  // houses
  const houses = [];
  for (let i = 0; i < 9; i++) {
    const h = house(r, night, i % 2); h.position.set(-20 - r() * 3, -0.3, -30 + i * 28); h.rotation.y = 0; scene.add(h); houses.push(h);
    const h2 = house(r, night, (i + 1) % 2); h2.position.set(46 + r() * 3, -0.3, -16 + i * 28); h2.rotation.y = Math.PI; scene.add(h2);
  }
  // trees
  for (let i = 0; i < 70; i++) {
    const side = r() > 0.5 ? -1 : 1;
    const x = side < 0 ? -32 - r() * 70 : 58 + r() * 70; const z = -60 + r() * 300;
    const t = r() > 0.35 ? pineTree(r, 0.9 + r() * 0.8, night) : leafTree(r, 0.9 + r() * 0.5);
    t.position.set(x, -0.3, z); scene.add(t);
  }
  for (let i = 0; i < 8; i++) { const t = leafTree(r, 0.8 + r() * 0.3); t.position.set(-7.5, -0.3, -10 + i * 28 + 14); scene.add(t); }
  // big backdrop forest rows
  for (let i = 0; i < 60; i++) { const t = pineTree(r, 1.4 + r() * 1.2, night); const a = r() * Math.PI * 2, d = 160 + r() * 140; t.position.set(Math.sin(a) * d, -0.3, Math.cos(a) * d + 80); scene.add(t); }
  scene.add(mountains(r, night));
  // street furniture
  for (let z = -20; z < 220; z += 32) { const l = streetLamp(night, z > 40 && z < 120); l.position.set(2.4, -0.3, z); l.rotation.y = Math.PI; scene.add(l); }
  const mb = mailbox(); mb.position.set(-3.8, -0.3, 22); scene.add(mb);
  const mb2 = mailbox(); mb2.position.set(-3.8, -0.3, 50); scene.add(mb2);
  const hy = hydrant(); hy.position.set(2.4, 0, 34); scene.add(hy);

  // clouds (day)
  const clouds = [];
  if (!night) {
    const ctex = cloudTex();
    // Roblox clouds as Gneef films them: scattered white puffs in a clear deep-blue sky (Studio Clouds Cover ~0.4),
    // not an overcast layer (PC thread hero sky #1356c9 / #3f8cea / #b8daf6)
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }));
      const a = r() * Math.PI * 2, d = 600 + r() * 600;
      sp.position.set(Math.sin(a) * d, 260 + r() * 360, Math.cos(a) * d + 60);
      sp.scale.set(300 + r() * 200, 120 + r() * 60, 1); sp.userData.noDepth = true; sp.renderOrder = -5;
      scene.add(sp); clouds.push(sp);
    }
    // a few right overhead for the tilt-up shot
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }));
      sp.position.set((r() - 0.5) * 300, 380 + r() * 150, 20 + (r() - 0.5) * 300); sp.scale.set(300, 140, 1); sp.userData.noDepth = true; sp.renderOrder = -5;
      scene.add(sp);
    }
  }

  // night: clock post + ground mist
  let clock = null; const mist = [];
  if (night) {
    clock = buildClock(); clock.group.position.set(-4.6, -0.3, 74); clock.group.rotation.y = Math.PI * 0.85; scene.add(clock.group);
    const st = smokeTex();
    for (let i = 0; i < 26; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: '#6a5aa0', transparent: true, depthWrite: false, opacity: 0.55 }));
      sp.position.set(-12 + r() * 30, 0.3 + r() * 0.8, 86 + r() * 30); sp.scale.setScalar(5 + r() * 5); sp.material.opacity = 0.1; sp.userData.noDepth = true; sp.userData.base = sp.position.clone(); sp.userData.ph = r() * 6;
      scene.add(sp); mist.push(sp);
    }
  }
  const dust = motes(night ? 900 : 500, new THREE.Box3(new THREE.Vector3(-25, 0, -20), new THREE.Vector3(35, 30, 140)), night ? '#d9c8ff' : '#ffffff', night ? 0.28 : 0.18, night ? 0.6 : 0.35);
  scene.add(dust);

  return {
    scene, sun, clock, houses,
    update(t) {
      dust.userData.update(t);
      for (const m of mist) { m.position.x = m.userData.base.x + Math.sin(t * 0.3 + m.userData.ph) * 2; m.material.rotation = t * 0.05 + m.userData.ph; }
      if (scene.children[0].material.uniforms?.time) scene.children[0].material.uniforms.time.value = t;
    },
    focusShadow(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x + SUN[0], y + SUN[1], z + SUN[2]); },
    look: night ? { sat: 1.1, con: 1.04, warm: 0.35, vig: 0.26 } : { sat: 1.12, con: 1.02, warm: 1.0, vig: 0.18, bloomK: 0.7 },
  };
}

function buildClock() {
  const group = new THREE.Group();
  const metal = std({ color: '#1d2742', metalness: 0.5, roughness: 0.45 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 12, 12), metal); pole.position.y = 6; group.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.2, 12), metal); base.position.y = 0.6; group.add(base);
  const head = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 1.8), metal); head.position.y = 14.4; group.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.6, 1.4, 4), metal); cap.rotation.y = Math.PI / 4; cap.position.y = 17.6; group.add(cap);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), std({ color: '#d8b04a', metalness: 0.8, roughness: 0.3 })); finial.position.y = 18.5; group.add(finial);
  const faceMat = new THREE.MeshBasicMaterial({ map: clockFaceTex(), color: new THREE.Color(1.05, 1.05, 1.15), toneMapped: false });
  const hands = [];
  for (const side of [1, -1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), faceMat);
    face.position.set(0, 14.4, side * 0.92); if (side < 0) face.rotation.y = Math.PI; group.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 8, 48), std({ color: '#c9a646', metalness: 0.8, roughness: 0.3 })); rim.position.copy(face.position); rim.rotation.y = face.rotation.y; group.add(rim);
    const hm = std({ color: '#1a1d2a', metalness: 0.3, roughness: 0.5 });
    const hourPivot = new THREE.Group(); hourPivot.position.set(0, 14.4, side * 0.97); group.add(hourPivot);
    const hour = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.05), hm); hour.position.y = 0.5; hourPivot.add(hour);
    const minPivot = new THREE.Group(); minPivot.position.set(0, 14.4, side * 1.0); group.add(minPivot);
    const min = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, 0.05), hm); min.position.y = 0.75; minPivot.add(min);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), hm); hub.rotation.x = Math.PI / 2; hub.position.set(0, 14.4, side * 1.02); group.add(hub);
    hands.push({ hourPivot, minPivot, side });
  }
  const glow = new THREE.PointLight('#e8e4ff', 25, 14, 2); glow.position.set(0, 14.4, 2.5); group.add(glow);
  shadowAll(group, true, true);
  return {
    group,
    setTime(hours) { // e.g. 8.98 -> hands
      for (const h of hands) {
        const hr = (hours % 12) / 12, mn = (hours % 1);
        h.hourPivot.rotation.z = -hr * Math.PI * 2 * h.side;
        h.minPivot.rotation.z = -mn * Math.PI * 2 * h.side;
      }
    },
  };
}

// ---------------- bedroom ----------------
export function buildBedroom(renderer) {
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer); scene.environmentIntensity = 0.25;
  scene.add(nebulaSky());
  const W = 18, D = 16, H = 11;
  const wood = woodTex('#8a4a22', 71, 28); wood.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), std({ map: wood, roughness: 0.55 })); floor.position.y = -0.2; scene.add(floor);
  const upper = std({ color: '#f3c99a', roughness: 0.95 }), lower = std({ color: '#7a1c1c', roughness: 0.8 });
  const wall = (w, h, x, y, z, ry, m) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), m); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p); return p; };
  // left (+x) wall & right wall
  wall(D, H - 3.5, W / 2, 3.5 + (H - 3.5) / 2, 0, Math.PI / 2, upper); wall(D, 3.5, W / 2, 1.75, 0, Math.PI / 2, lower);
  wall(D, H - 3.5, -W / 2, 3.5 + (H - 3.5) / 2, 0, Math.PI / 2, upper); wall(D, 3.5, -W / 2, 1.75, 0, Math.PI / 2, lower);
  // back (-z) wall with window hole x∈[-1.5,4.5], y∈[4,9]
  const bz = -D / 2;
  wall(W, 4, 0, 2, bz, 0, upper); wall(W, 2, 0, 10, bz, 0, upper);
  wall(W / 2 - 1.5, 5, (-W / 2 - 1.5) / 2, 6.5, bz, 0, upper); wall(W / 2 - 4.5, 5, (W / 2 + 4.5) / 2, 6.5, bz, 0, upper);
  wall(W, 3.5, 0, 1.75, bz + 0.05, 0, lower);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), std({ color: '#e9c39b' })); ceil.position.y = H; scene.add(ceil);
  const trim = std({ color: '#3b1c10', roughness: 0.6 });
  // window frame + curtains
  for (const [w, h, x, y] of [[6.6, 0.4, 1.5, 9.1], [6.6, 0.5, 1.5, 3.95], [0.35, 5.4, -1.6, 6.5], [0.35, 5.4, 4.6, 6.5], [0.2, 5, 1.5, 6.5]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), trim); f.position.set(x, y, bz + 0.1); scene.add(f); }
  const curtainMat = std({ color: '#8f1414', roughness: 0.9 });
  for (const x of [-2.6, 5.6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 0.4), curtainMat); c.position.set(x, 6.3, bz + 0.5); scene.add(c); }
  // outside: a couple of dark tree silhouettes and rooftops
  const sil = std({ color: '#1a1530' });
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(4, 12, 7), sil); t.position.set(-6 + i * 5, 2, bz - 20 - i * 5); scene.add(t); }
  // bed
  const bed = new THREE.Group(); bed.position.set(-3.2, 0, -2.5);
  const frameMat = std({ map: woodTex('#5a2a14', 73, 64), roughness: 0.6 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); bed.add(b); return b; };
  box(7, 1.2, 10, 0, 1.2, 0, frameMat);
  box(7.4, 4.6, 0.5, 0, 2.3, -5.1, frameMat); box(7.4, 2.6, 0.5, 0, 1.3, 5.1, frameMat);
  for (const [x, z, h] of [[-3.6, -5.1, 5.4], [3.6, -5.1, 5.4], [-3.6, 5.1, 3.2], [3.6, 5.1, 3.2]]) box(0.7, h, 0.7, x, h / 2, z, frameMat);
  box(6.6, 1.0, 9.6, 0, 2.3, 0, std({ color: '#f1efe9' }));
  const st = stripesTex('#2d8ad8', '#eef3f8', 12); st.repeat.set(1, 1);
  const blanket = box(6.9, 0.5, 6.4, 0, 2.95, 1.6, std({ map: st, roughness: 0.95 }));
  const sheetFold = box(6.9, 0.55, 0.8, 0, 3.0, -1.6, std({ color: '#f4f4f4' }));
  box(4.6, 0.8, 2, 0, 3.15, -3.8, std({ color: '#ffffff', roughness: 0.95 }));
  scene.add(bed);
  // nightstand + lamp
  const ns = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), frameMat); ns.position.set(1.6, 1.3, -6.4); scene.add(ns);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.4, 12), std({ color: '#c9a646', metalness: 0.7, roughness: 0.3 })); lampBase.position.set(1.6, 3.3, -6.4); scene.add(lampBase);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 1.1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffb860', emissiveIntensity: 1.1, side: THREE.DoubleSide })); shade.position.set(1.6, 4.4, -6.4); scene.add(shade);
  const lamp = new THREE.PointLight('#ffb36b', 22, 30, 1.6); lamp.position.set(1.6, 4.6, -5.9); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; scene.add(lamp);
  // rug, dresser, wall clock
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.06, 40), std({ color: '#6b2440', roughness: 1 })); rug.position.set(3.6, 0.03, 3.5); scene.add(rug);
  const dresser = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5, 5), frameMat); dresser.position.set(7.6, 2.5, 3); scene.add(dresser);
  const clk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 32), std({ map: clockFaceTex(), emissive: '#ffffff', emissiveIntensity: 0.05 })); clk.rotation.x = Math.PI / 2; clk.scale.setScalar(0.8); clk.position.set(-6.5, 8.2, bz + 0.35); scene.add(clk);
  // lights
  scene.add(new THREE.HemisphereLight('#ffb98f', '#4a1d12', 1.1));
  const moon = new THREE.DirectionalLight('#b48cff', 1.6); moon.position.set(1.5, 8, -30); moon.target.position.set(-2, 0, 2); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  const fill = new THREE.PointLight('#ff9a6b', 25, 30, 1.8); fill.position.set(6, 8, 6); scene.add(fill);
  scene.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } });
  const dust = motes(220, new THREE.Box3(new THREE.Vector3(-8, 0.5, -7), new THREE.Vector3(8, 10, 7)), '#ffd9b0', 0.09, 0.45);
  scene.add(dust);
  return { scene, bed, blanket, look: { sat: 1.1, con: 1.03, warm: 0.7, vig: 0.24 }, update(t) { dust.userData.update(t); } };
}
