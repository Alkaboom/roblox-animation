// Procedural canvas textures — everything is generated in code so the scene
// needs zero external image assets.
import * as THREE from 'three';

export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true, mips = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

export function grain(g, w, h, amt, seed = 7) {
  const r = rng(seed);
  const id = g.getImageData(0, 0, w, h); const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(id, 0, 0);
}

// soft blotches for large-scale variation
function blotches(g, w, h, n, color, rMin, rMax, alpha, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, color.replace('A', String(alpha * (0.4 + r() * 0.6))));
    gr.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

// ---------- clothing ----------
export function knitTex(base = '#efefef', shade = '#cfcfcf', band = '#e2e2e2', seed = 3) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // soft horizontal banding like the reference sweater
    for (let y = 0; y < h; y += 64) { g.fillStyle = band; g.globalAlpha = 0.55; g.fillRect(0, y + 34, w, 22); }
    g.globalAlpha = 1;
    // cable-knit braids
    g.lineCap = 'round';
    for (let cx = 32; cx < w; cx += 64) {
      for (let y = -16; y < h + 16; y += 16) {
        g.strokeStyle = shade; g.lineWidth = 5;
        g.beginPath(); g.moveTo(cx - 12, y); g.bezierCurveTo(cx - 12, y + 8, cx + 12, y + 8, cx + 12, y + 16); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - 10, y); g.bezierCurveTo(cx - 10, y + 7, cx + 10, y + 7, cx + 10, y + 15); g.stroke();
        g.strokeStyle = shade; g.lineWidth = 5;
        g.beginPath(); g.moveTo(cx + 12, y); g.bezierCurveTo(cx + 12, y + 8, cx - 12, y + 8, cx - 12, y + 16); g.stroke();
      }
      // purl channels between cables
      g.strokeStyle = 'rgba(0,0,0,0.06)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx + 30, 0); g.lineTo(cx + 30, h); g.stroke();
    }
    // tiny stitch rows
    g.strokeStyle = 'rgba(0,0,0,0.035)'; g.lineWidth = 1;
    for (let y = 0; y < h; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    grain(g, w, h, 10, seed);
  });
}

export function fabricTex(color, { folds = true, seed = 5, collar = null } = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 18, 'rgba(0,0,0,A)', 20, 60, 0.12, seed);
    blotches(g, w, h, 10, 'rgba(255,255,255,A)', 20, 50, 0.07, seed + 1);
    if (folds) {
      const r = rng(seed + 2);
      for (let i = 0; i < 7; i++) {
        const x = r() * w; g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 2 + r() * 4;
        g.beginPath(); g.moveTo(x, r() * h * 0.4); g.quadraticCurveTo(x + (r() - 0.5) * 30, h * 0.6, x + (r() - 0.5) * 20, h * (0.7 + r() * 0.3)); g.stroke();
      }
    }
    if (collar) { g.fillStyle = collar; g.beginPath(); g.ellipse(w / 2, 0, 46, 26, 0, 0, Math.PI); g.fill(); }
    grain(g, w, h, 14, seed + 3);
  });
}

// legs: pants -> white sock band -> shoe
export function legTex(pants, shoe = '#3a2418', band = '#f4f4f4', seed = 9) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = pants; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 12, 'rgba(0,0,0,A)', 10, 40, 0.15, seed);
    const r = rng(seed);
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2 + r() * 3; const x = r() * w; g.beginPath(); g.moveTo(x, h * 0.3); g.lineTo(x + (r() - .5) * 20, h * 0.85); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h * 0.84, w, 3);
    g.fillStyle = band; g.fillRect(0, h * 0.855, w, h * 0.085);
    g.fillStyle = shoe; g.fillRect(0, h * 0.94, w, h * 0.06);
    grain(g, w, h, 12, seed + 1);
  });
}

// arms with a short sleeve over skin
export function sleeveArmTex(shirt, skin, sleeve = 0.32, seed = 11) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = skin; g.fillRect(0, 0, w, h);
    g.fillStyle = shirt; g.fillRect(0, 0, w, h * sleeve);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, h * sleeve - 3, w, 3);
    grain(g, w, h, 8, seed);
  });
}

// ---------- environment ----------
export function concreteTex(seed = 21) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a9a8a4'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 40, 'rgba(60,60,55,A)', 20, 90, 0.10, seed);
    blotches(g, w, h, 30, 'rgba(255,255,250,A)', 20, 80, 0.10, seed + 1);
    // expansion joints (tile = whole texture)
    g.strokeStyle = 'rgba(50,50,48,0.55)'; g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
    g.strokeRect(6, 6, w - 12, h - 12);
    // cracks
    const r = rng(seed + 2);
    for (let c = 0; c < 3; c++) {
      let x = r() * w, y = r() * h; g.strokeStyle = 'rgba(40,40,38,0.45)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 9; i++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 40; g.lineTo(x, y); }
      g.stroke();
    }
    grain(g, w, h, 22, seed + 3);
  });
}

export function asphaltTex(seed = 31) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4a4b4f'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 'rgba(0,0,0,A)', 30, 100, 0.12, seed);
    const r = rng(seed);
    for (let i = 0; i < 9000; i++) { const v = 60 + r() * 90; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    grain(g, w, h, 16, seed + 1);
  });
}

export function grassTex(seed = 41, base = '#5a9a3c') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 50, 'rgba(20,60,10,A)', 20, 80, 0.25, seed);
    blotches(g, w, h, 30, 'rgba(180,220,90,A)', 20, 70, 0.15, seed + 1);
    const r = rng(seed);
    for (let i = 0; i < 7000; i++) {
      const x = r() * w, y = r() * h; const l = 3 + r() * 6;
      g.strokeStyle = r() > 0.5 ? 'rgba(30,80,20,0.5)' : 'rgba(150,210,90,0.45)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke();
    }
  });
}

export function brickTex(base = '#9a5b45', mortar = '#cbbfae', seed = 51) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const r = rng(seed); const bh = 21.33, bw = 64;
    for (let row = 0; row < 24; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let x = -bw; x < w + bw; x += bw) {
        const k = 0.8 + r() * 0.35;
        const c = new THREE.Color(base).multiplyScalar(k);
        g.fillStyle = '#' + c.getHexString();
        g.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
    grain(g, w, h, 18, seed + 1);
  });
}

export function sidingTex(base = '#e9dcc4', seed = 55) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y, w, 2); }
    grain(g, w, h, 10, seed);
  });
}

export function roofTex(base = '#4b4d55', seed = 61) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let row = 0; row < 16; row++) {
      const off = row % 2 ? 16 : 0;
      for (let x = -32; x < w; x += 32) {
        const k = 0.75 + r() * 0.45; const c = new THREE.Color(base).multiplyScalar(k);
        g.fillStyle = '#' + c.getHexString(); g.fillRect(x + off + 1, row * 16 + 1, 30, 14);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + off, row * 16 + 14, 32, 2);
      }
    }
    grain(g, w, h, 12, seed);
  });
}

export function woodTex(base = '#7a4524', seed = 71, plankH = 32) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed);
    for (let y = 0; y < h; y += plankH) {
      const k = 0.78 + r() * 0.4; const c = new THREE.Color(base).multiplyScalar(k);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(0, y, w, plankH);
      for (let i = 0; i < 14; i++) {
        g.strokeStyle = `rgba(30,12,4,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2;
        const yy = y + r() * plankH; g.beginPath(); g.moveTo(0, yy);
        g.bezierCurveTo(w * 0.3, yy + (r() - .5) * 8, w * 0.6, yy + (r() - .5) * 8, w, yy + (r() - .5) * 6); g.stroke();
      }
      g.fillStyle = 'rgba(20,8,2,0.6)'; g.fillRect(0, y, w, 2);
      const sx = r() * w; g.fillRect(sx, y, 2, plankH);
    }
    grain(g, w, h, 10, seed + 1);
  });
}

export function stripesTex(a = '#2f7fd6', b = '#eef3f8', n = 10) {
  return canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, (i * h) / n, w, h / n); }
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < n; i += 2) g.fillRect(0, (i * h) / n + h / n * 0.45, w, 2);
    grain(g, w, h, 10, 81);
  });
}

export function clockFaceTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 250);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.8, '#f3f0ff'); gr.addColorStop(1, '#d8d4f0');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 250, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#8a86a8';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2; const big = i % 5 === 0;
      g.lineWidth = big ? 9 : 3;
      const r0 = big ? 196 : 212, r1 = 232;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); g.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.stroke();
    }
  }, { mips: true });
}

export function softDotTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

export function cloudTex(seed = 91) {
  return canvasTex(512, 256, (g, w, h) => {
    const r = rng(seed);
    for (let i = 0; i < 70; i++) {
      const x = w * (0.15 + r() * 0.7), y = h * (0.35 + r() * 0.4) - Math.sin((x / w) * Math.PI) * h * 0.15;
      const rad = 30 + r() * 60;
      const gr = g.createRadialGradient(x, y - rad * 0.2, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(250,252,255,0.35)'); gr.addColorStop(1, 'rgba(235,242,255,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
}

export function smokeTex(seed = 95) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed);
    for (let i = 0; i < 40; i++) {
      const x = w * (0.25 + r() * 0.5), y = h * (0.25 + r() * 0.5), rad = 30 + r() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
}

export function sparkTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 60);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(7);
    g.strokeStyle = 'rgba(255,245,215,0.9)'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, l = 40 + r() * 80; g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke();
    }
  });
}

export function windowTex(lit = false) {
  return canvasTex(128, 128, (g, w, h) => {
    if (lit) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe9a0'); gr.addColorStop(1, '#ffc24a');
      g.fillStyle = gr;
    } else {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9fc3e6'); gr.addColorStop(0.5, '#5b7fa8'); gr.addColorStop(1, '#2d4566');
      g.fillStyle = gr;
    }
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h / 2 - 4, w, 8);
    g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.strokeRect(0, 0, w, h);
  });
}

// (faces moved to face.js: Gneef's decal set from the PC thread, applied as a patch in rig.js)
