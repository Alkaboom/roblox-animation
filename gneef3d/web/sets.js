// r23 interior sets for the new Gneef test scenes (refs\gneef_video\a9F3W62BZF8_29-39@30 etc.). Simple Roblox-build
// blocks with Gneef's colours and layout; each function builds one set around (ox, 0, oz) and returns its group.
import * as THREE from 'three';
import { rng } from './tex.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function box(g, w, h, d, x, y, z, mat, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function checker(a, b, n = 8) { const t = canvasTex(256, 256, (x, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// r25 painted-material library (Yami: tables, chairs, cakes, walls were flat colour): canvas colour map + the same
// pattern as a bump map, so every surface catches the light. kind: wood | fabric | plaster | carpet | frosting.
const _mc = new Map();
export function surfaceMat(kind, base, { rep = [1, 1], seed = 3, rough } = {}) {
  const key = [kind, base, rep, seed].join('|'); if (_mc.has(key)) return _mc.get(key);
  const r = rng(seed), S = 512, col = document.createElement('canvas'), bmp = document.createElement('canvas'); col.width = col.height = bmp.width = bmp.height = S;
  const x = col.getContext('2d'), b = bmp.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, S, S); b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
  const both = (fn) => { fn(x, true); fn(b, false); };
  if (kind === 'wood') { // long grain lines with slow waves + a few knots, planks every 128 px
    for (let i = 0; i < 140; i++) { const y0 = r() * S, a = 0.05 + r() * 0.12, amp = 2 + r() * 6, ph = r() * 9, wd = 1 + r() * 3;
      both((c, isC) => { c.strokeStyle = isC ? `rgba(40,20,8,${a})` : `rgba(0,0,0,${a * 2})`; c.lineWidth = wd; c.beginPath(); for (let X = 0; X <= S; X += 16) c.lineTo(X, y0 + Math.sin(X / 70 + ph) * amp); c.stroke(); }); }
    for (let i = 0; i < 4; i++) { const kx = r() * S, ky = r() * S; both((c, isC) => { c.fillStyle = isC ? 'rgba(50,25,10,0.35)' : 'rgba(0,0,0,0.5)'; c.beginPath(); c.ellipse(kx, ky, 10, 5, 0, 0, 7); c.fill(); }); }
    for (let y = 0; y < S; y += 128) both((c, isC) => { c.fillStyle = isC ? 'rgba(30,15,5,0.45)' : 'rgba(0,0,0,0.9)'; c.fillRect(0, y, S, 3); });
  } else if (kind === 'fabric') { // fine weave + soft folds
    for (let y = 0; y < S; y += 4) for (let X = 0; X < S; X += 4) { const v = ((X / 4 + y / 4) % 2) * 0.06; both((c, isC) => { c.fillStyle = isC ? `rgba(0,0,0,${v})` : `rgba(0,0,0,${v * 3})`; c.fillRect(X, y, 4, 4); }); }
    for (let i = 0; i < 6; i++) { const X = r() * S; both((c, isC) => { const g = c.createLinearGradient(X - 30, 0, X + 30, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, isC ? 'rgba(0,0,0,0.10)' : 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - 30, 0, 60, S); }); }
  } else if (kind === 'plaster' || kind === 'carpet') { // speckle noise; carpet denser and darker
    const n = kind === 'carpet' ? 26000 : 9000, a = kind === 'carpet' ? 0.12 : 0.05;
    for (let i = 0; i < n; i++) { const X = r() * S, y = r() * S, d = r() < 0.5; both((c, isC) => { c.fillStyle = isC ? (d ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.8})`) : (d ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.5)'); c.fillRect(X, y, 2, 2); }); }
  } else if (kind === 'frosting') { // swirls of piped icing with light ridges
    for (let i = 0; i < 40; i++) { const X = r() * S, y = r() * S, rr = 12 + r() * 30; both((c, isC) => { c.strokeStyle = isC ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.8)'; c.lineWidth = 5; c.beginPath(); c.arc(X, y, rr, r() * 6, r() * 6 + 4); c.stroke(); }); }
  }
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
  const m = new THREE.MeshStandardMaterial({ map: mk(col, true), bumpMap: mk(bmp, false), bumpScale: kind === 'fabric' ? 1.2 : kind === 'wood' ? 1.6 : 2.0, roughness: rough ?? (kind === 'frosting' ? 0.45 : kind === 'wood' ? 0.55 : 0.9), color: '#ffffff' });
  _mc.set(key, m); return m;
}
function woodTex(base, seed = 3) { const r = rng(seed); const t = canvasTex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`; x.fillRect(0, r() * h, w, 1 + r() * 3); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// Assembly hall (Gneef a9F3 29-34 s): red carpet, rows of dark wooden pews, cream back wall with tall gold window
// frames and glowing white panes, wooden ceiling beams. Front pew seat top at y 1.0, facing +z, centred on x = ox.
export function hall(scene, ox = 0, oz = 0) {
  const g = new THREE.Group(); g.position.set(ox, 0, oz); scene.add(g);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), surfaceMat('carpet', '#c3121a', { rep: [12, 12], seed: 21 })); carpet.rotation.x = -Math.PI / 2; carpet.receiveShadow = true; g.add(carpet);
  const pew = surfaceMat('wood', '#6a3220', { seed: 5 }), gold = M('#d9a441', { roughness: 0.5 }), pane = M('#f6ecd6', { emissive: '#fff1d6', emissiveIntensity: 0.35 }); // r23: 0.85 blew out to white
  for (let row = 0; row < 6; row++) {
    const z = -row * 3.6;
    for (const x0 of [-8.5, 8.5]) { box(g, 15, 0.35, 1.7, x0, 1.0, z, pew); box(g, 15, 1.9, 0.35, x0, 1.95, z - 0.95, pew); box(g, 15, 0.9, 0.3, x0, 0.45, z - 0.6, pew); }
  }
  box(g, 60, 26, 0.5, 0, 13, -26, surfaceMat('plaster', '#efe2c4', { rep: [6, 3], seed: 22 }));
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
  const wall = surfaceMat('plaster', '#f3c35c', { rep: [6, 2], seed: 23 }), trim = surfaceMat('wood', '#f5e3b0', { seed: 24 });
  box(g, 60, 16, 0.4, 0, 8, -14, wall); box(g, 0.4, 16, 60, -16, 8, 0, wall); box(g, 60, 0.8, 0.5, 0, 3.0, -13.7, trim);
  const top = surfaceMat('wood', '#f4823a', { seed: 25, rough: 0.45 }), leg = M('#1d1d22', { roughness: 0.4, metalness: 0.3 }), seat = surfaceMat('wood', '#c8913e', { seed: 9 });
  for (const [x, z] of desks) {
    box(g, 3.2, 0.25, 2.2, x, 2.55, z - 1.2, top); for (const [dx, dz] of [[-1.4, -0.3], [1.4, -0.3], [-1.4, -2.1], [1.4, -2.1]]) box(g, 0.15, 2.45, 0.15, x + dx, 1.22, z + dz, leg);
    box(g, 2.0, 0.2, 1.8, x, 1.0, z + 0.2, seat); box(g, 2.0, 1.6, 0.18, x, 1.9, z + 1.1, seat); for (const dx of [-0.85, 0.85]) box(g, 0.12, 1.0, 0.12, x + dx, 0.5, z + 0.2, leg);
  }
  const shelf = surfaceMat('wood', '#7a4426', { seed: 4 }); box(g, 7, 6, 1.4, -4, 3, -13, shelf);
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
  box(g, 60, 16, 0.4, 0, 8, -4, surfaceMat('plaster', '#f3c35c', { rep: [6, 2], seed: 26 }));
  const board = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#23543a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    x.fillStyle = 'rgba(240,240,225,0.9)'; x.font = '40px "Comic Sans MS", Arial'; x.fillText('- Chapter 7 reading', 120, 110); x.fillText('- Group project check-in', 120, 190); /* r27: smaller (critic: text cropped the teacher) */ });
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
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), surfaceMat('wood', '#8a5a3a', { rep: [6, 6], seed: 6 })); floor.receiveShadow = true; floor.rotation.x = -Math.PI / 2; g.add(floor);
  box(g, 40, 16, 0.4, 0, 8, -5, surfaceMat('plaster', '#a5a065', { rep: [4, 2], seed: 27 })); box(g, 3, 2.5, 0.2, 0, 9.6, -4.75, M('#c8a060', { map: woodTex('#c8a060', 2) }));
  box(g, 8, 0.25, 6, 0, 2.6, 0, surfaceMat('fabric', '#e8553a', { seed: 28 })); box(g, 8.1, 1.2, 6.1, 0, 2.0, 0, surfaceMat('fabric', '#d8452a', { seed: 29 }));
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 0.12, 32), M('#f4f4f0', { roughness: 0.3 })); plate.position.set(0, 2.8, -0.6); g.add(plate);
  box(g, 1.6, 1.0, 1.4, 0, 3.35, -0.6, surfaceMat('frosting', '#7a2016', { seed: 30 })); box(g, 1.62, 0.12, 1.42, 0, 3.9, -0.6, surfaceMat('frosting', '#f2e6dc', { seed: 31 })); // cake + icing top
  const ch = surfaceMat('wood', '#7a4426', { seed: 8 }); box(g, 2, 0.25, 2, -4.6, 1.2, -1.2, ch); box(g, 2, 3.4, 0.25, -4.6, 2.9, -2.1, ch);
  return g;
}

export function captionsFromList(list, t0 = 0) { return list.map(([t, w]) => [t - t0, w]); }
