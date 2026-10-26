// r23 interior sets for the new Gneef test scenes (refs\gneef_video\a9F3W62BZF8_29-39@30 etc.). Simple Roblox-build
// blocks with Gneef's colours and layout; each function builds one set around (ox, 0, oz) and returns its group.
import * as THREE from 'three';
import { rng } from './tex.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function box(g, w, h, d, x, y, z, mat, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function checker(a, b, n = 8) { const t = canvasTex(256, 256, (x, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function woodTex(base, seed = 3) { const r = rng(seed); const t = canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`; x.fillRect(0, r() * h, w, 1 + r() * 3); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// Assembly hall (Gneef a9F3 29-34 s): red carpet, rows of dark wooden pews, cream back wall with tall gold window
// frames and glowing white panes, wooden ceiling beams. Front pew seat top at y 1.0, facing +z, centred on x = ox.
export function hall(scene, ox = 0, oz = 0) {
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M('#c3121a', { roughness: 0.95 })); carpet.rotation.x = -Math.PI / 2; carpet.receiveShadow = true; g.add(carpet);
  const pew = M('#5b2a1a', { map: woodTex('#6a3220', 5) }), gold = M('#d9a441', { roughness: 0.5 }), pane = M('#f6ecd6', { emissive: '#fff1d6', emissiveIntensity: 0.35 }); // r23: 0.85 blew out to white
  for (let row = 0; row < 6; row++) {
    const z = -row * 3.6;
    for (const x0 of [-8.5, 8.5]) { box(g, 15, 0.35, 1.7, x0, 1.0, z, pew); box(g, 15, 1.9, 0.35, x0, 1.95, z - 0.95, pew); box(g, 15, 0.9, 0.3, x0, 0.45, z - 0.6, pew); }
  }
  box(g, 60, 26, 0.5, 0, 13, -26, M('#efe2c4'));
  for (let i = -6; i <= 6; i++) { box(g, 0.9, 24, 0.6, i * 4, 12, -25.5, gold); if (i < 6) box(g, 3.1, 18, 0.1, i * 4 + 2, 13, -25.65, pane); }
  for (let k = 0; k < 4; k++) box(g, 60, 0.8, 0.8, 0, 22 - k * 0.2, -22 + k * 8, M('#7a4a26'));
  box(g, 60, 0.6, 0.6, 0, 4.3, -25.4, gold);
  return g;
}

// Classroom (a9F3 34.6-37.5 s): warm yellow walls with a pale trim, blue-grey checked carpet, orange desks with dark
// legs and wooden chairs, a bookshelf with a globe and a plant at the back wall. Desks at desks[i] = [x, z].
export function classroom(scene, ox = 100, oz = 0, desks = [[0, 0], [-4.5, 0], [4.5, 0], [0, -5], [-4.5, -5], [4.5, -5], [-3.4, 5]]) { // desks face -z (the bookshelf wall)
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const cm = checker('#7f8fa6', '#97a6bb', 8); cm.repeat.set(10, 10);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M('#ffffff', { map: cm, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wall = M('#f3c35c'), trim = M('#f5e3b0');
  box(g, 60, 16, 0.4, 0, 8, -14, wall); box(g, 0.4, 16, 60, -16, 8, 0, wall); box(g, 60, 0.8, 0.5, 0, 3.0, -13.7, trim);
  const top = M('#f4823a', { roughness: 0.6 }), leg = M('#1d1d22'), seat = M('#c8913e', { map: woodTex('#c8913e', 9) });
  for (const [x, z] of desks) {
    box(g, 3.2, 0.25, 2.2, x, 2.55, z - 1.2, top); for (const [dx, dz] of [[-1.4, -0.3], [1.4, -0.3], [-1.4, -2.1], [1.4, -2.1]]) box(g, 0.15, 2.45, 0.15, x + dx, 1.22, z + dz, leg);
    box(g, 2.0, 0.2, 1.8, x, 1.0, z + 0.2, seat); box(g, 2.0, 1.6, 0.18, x, 1.9, z + 1.1, seat); for (const dx of [-0.85, 0.85]) box(g, 0.12, 1.0, 0.12, x + dx, 0.5, z + 0.2, leg);
  }
  const shelf = M('#7a4426', { map: woodTex('#7a4426', 4) }); box(g, 7, 6, 1.4, -4, 3, -13, shelf);
  const bc = ['#d84a5a', '#3e8fd8', '#46b06a', '#e8c040', '#8a5ad0', '#e87a3a'], r = rng(12);
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) box(g, 0.55, 1.2 + r() * 0.4, 0.9, -6.9 + i * 0.68, 1.1 + s * 1.9, -12.5, M(bc[(i + s) % 6]));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), M('#3a8ad8', { roughness: 0.4 })); globe.position.set(-2.2, 7.0, -13); g.add(globe);
  const pot = box(g, 0.8, 0.8, 0.8, -5.6, 6.4, -13, M('#b86a3a'));
  for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.6, 4), M('#4a9a4a')); lf.position.set(-5.6 + Math.cos(i) * 0.3, 7.5, -13 + Math.sin(i) * 0.3); lf.rotation.z = Math.cos(i) * 0.5; lf.rotation.x = Math.sin(i) * 0.5; g.add(lf); }
  const win = M('#cfe7f6', { emissive: '#bfe0f5', emissiveIntensity: 0.5 }); box(g, 5, 6, 0.2, 7, 8.5, -13.7, win);
  const poster = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#4caf50'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.fillText('ask why!', 40, 78); });
  box(g, 2.6, 1.3, 0.1, -12, 9.5, -13.7, M('#ffffff', { map: poster }));
  return g;
}

// Chalkboard wall (a9F3 36-37 s): green board in a wood frame with chalk lines "- Group project", yellow wall, checked floor.
export function chalkboard(scene, ox = 200, oz = 0) {
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const cm = checker('#7f8fa6', '#97a6bb', 8); cm.repeat.set(10, 10);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M('#ffffff', { map: cm, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  box(g, 60, 16, 0.4, 0, 8, -4, M('#f3c35c'));
  const board = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#23543a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    x.fillStyle = 'rgba(240,240,225,0.9)'; x.font = '64px "Comic Sans MS", Arial'; x.fillText('- Chapter 7 reading', 120, 150); x.fillText('- Group project check-in', 120, 300); });
  box(g, 13, 6.5, 0.2, 0, 7.6, -3.7, M('#ffffff', { map: board, roughness: 0.9 }));
  const fr = M('#9a6a3a'); box(g, 13.6, 0.4, 0.4, 0, 4.25, -3.6, fr); box(g, 13.6, 0.3, 0.3, 0, 10.95, -3.6, fr); box(g, 0.3, 6.8, 0.3, -6.65, 7.6, -3.6, fr); box(g, 0.3, 6.8, 0.3, 6.65, 7.6, -3.6, fr);
  return g;
}

// Wall clock insert (a9F3 37.6-38.2 s): white face, black numbers, black rim, red second hand, on a cream wall.
export function wallClock(scene, ox = 300, oz = 0) {
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  box(g, 30, 30, 0.4, 0, 8, -1, M('#f5e4b8'));
  const face = canvasTex(1024, 1024, (x, w) => { const c = w / 2; x.fillStyle = '#fbf8f0'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    x.fillStyle = '#111'; x.font = 'bold 120px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; x.fillText(String(i), c + Math.sin(a) * 380, c - Math.cos(a) * 380); }
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r0 = i % 5 ? 470 : 450; x.lineWidth = i % 5 ? 4 : 10; x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * 495, c - Math.cos(a) * 495); x.strokeStyle = '#222'; x.stroke(); }
    const hand = (a, l, wd, col) => { x.strokeStyle = col; x.lineWidth = wd; x.lineCap = 'round'; x.beginPath(); x.moveTo(c - Math.sin(a) * 60, c + Math.cos(a) * 60); x.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l); x.stroke(); };
    hand(-0.95, 250, 34, '#111'); hand(1.12, 360, 22, '#111'); hand(3.6, 400, 8, '#d02020'); x.fillStyle = '#d02020'; x.beginPath(); x.arc(c, c, 22, 0, 7); x.fill(); });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(4, 64), M('#ffffff', { map: face, roughness: 0.5 })); disc.position.set(0, 8, -0.55); g.add(disc); // (a cylinder cap rotated the numbers)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.32, 16, 64), M('#151515', { roughness: 0.3 })); rim.position.set(0, 8, -0.45); g.add(rim);
  return g;
}

// Dining corner (a9F3 38.2-39 s): olive wall with a woven picture, red tablecloth, white plate with a dark cake, a
// wooden chair. Table top at y 2.6 centred on (ox, oz).
export function dining(scene, ox = 400, oz = 0) {
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M('#8a5a3a', { map: woodTex('#8a5a3a', 6) })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  box(g, 40, 16, 0.4, 0, 8, -5, M('#a5a065')); box(g, 3, 2.5, 0.2, 0, 9.6, -4.75, M('#c8a060', { map: woodTex('#c8a060', 2) }));
  box(g, 8, 0.25, 6, 0, 2.6, 0, M('#e8553a', { roughness: 0.9 })); box(g, 8.1, 1.2, 6.1, 0, 2.0, 0, M('#d8452a', { roughness: 0.9 }));
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 0.12, 32), M('#f4f4f0', { roughness: 0.3 })); plate.position.set(0, 2.8, -0.6); g.add(plate);
  box(g, 1.6, 1.0, 1.4, 0, 3.35, -0.6, M('#7a2016', { roughness: 0.6 }));
  const ch = M('#7a4426', { map: woodTex('#7a4426', 8) }); box(g, 2, 0.25, 2, -4.6, 1.2, -1.2, ch); box(g, 2, 3.4, 0.25, -4.6, 2.9, -2.1, ch);
  return g;
}

export function captionsFromList(list, t0 = 0) { return list.map(([t, w]) => [t - t0, w]); }
