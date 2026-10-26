// r25: export one of our procedural hairdos as a GLB, to test the asset pipeline without third-party files.
//   node gneef3d/tools/export_glb.mjs sh:hero assets/test_shell_hero.glb
// Head space is kept (origin = head centre), so the manifest offset for HairAttachment (head top) is [0, -0.61, 0].
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); this.onload?.(); }); } readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); } };
const THREE = await import('three');
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
const { shellHair } = await import('../web/hairshell.js');
const [style = 'sh:hero', out = 'assets/test_shell_hero.glb'] = process.argv.slice(2);
const mesh = shellHair(style.slice(3), '#ff6410', 5);
mesh.material = new THREE.MeshStandardMaterial({ name: 'Hair', color: '#ffffff', vertexColors: true, roughness: 0.62 });
mesh.name = 'Hair';
const scene = new THREE.Scene(); scene.add(mesh);
const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
const HERE = path.dirname(fileURLToPath(import.meta.url)), dst = path.resolve(HERE, '..', out);
fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, Buffer.from(glb)); console.log('wrote', dst, glb.byteLength);
