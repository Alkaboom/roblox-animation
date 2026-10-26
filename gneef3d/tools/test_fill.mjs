// r29 unit test for assets.js vkey/fillHoles (run: node gneef3d/tools/test_fill.mjs). Needs no browser.
// Mesh: a 6x6-cell plane (72 triangles, non-indexed). Picked = every triangle except one "hole" in the middle and a
// far-away "island" triangle in the corner; both are allowed by okT. Correct behaviour: the hole is filled (it touches
// many picked triangles); the island is filled too only if it touches >= 2 picked ones, so we also cut the island
// loose by unpicking its whole neighbourhood. A constant key (the r28 bug) would fill everything allowed.
import * as THREE from 'three';
import { vkey, fillHoles } from '../web/assets.js';

const P = new THREE.PlaneGeometry(6, 6, 6, 6).toNonIndexed().attributes.position, T = P.count / 3;
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
// 1) welding: 7x7 = 49 distinct grid positions
const keys = new Set(); for (let i = 0; i < P.count; i++) keys.add(vkey(P, i));
ok(keys.size === 49, `welded vertices = ${keys.size} (expect 49)`);
// pick all, then open a hole at the centre and clear the bottom-left 2x2 cells (8 triangles) apart from one island
const cen = (t) => [0, 1, 2].reduce((s, k) => [s[0] + P.getX(3 * t + k) / 3, s[1] + P.getY(3 * t + k) / 3], [0, 0]);
const on = new Uint8Array(T).fill(1); let hole = -1, island = -1, cleared = [];
const near = (px, py) => { let b = -1, bd = 1e9; for (let t = 0; t < T; t++) { const [x, y] = cen(t), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = t; } } return b; };
hole = near(0.3, 0.3); island = near(-2.7, -2.7);
for (let t = 0; t < T; t++) { const [x, y] = cen(t); if (x < -1 && y < -1) cleared.push(t); }
on[hole] = 0; cleared.forEach((t) => { on[t] = 0; });
const allowed = new Set([hole, island]);
const holesBefore = T - on.reduce((a, b) => a + b, 0);
const added = fillHoles(P, on, (t) => allowed.has(t), 4);
ok(on[hole] === 1, 'centre hole filled');
ok(on[island] === 0, 'isolated island NOT filled (no picked neighbours) - the r28 constant key would fill it');
ok(added === 1, `triangles added = ${added} (expect 1); holes before ${holesBefore}, after ${T - on.reduce((a, b) => a + b, 0)}`);
console.log(fail ? `${fail} FAILED` : 'ALL PASS'); process.exit(fail ? 1 : 0);
