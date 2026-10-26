// Gneef 10s clip, shot 4 (5.47-6.30 s) "they jump everywhere": worm's-eye view at the front 3/4 of a white SUV;
// noob2009 and SpeedyBlox spring up over it, arms flung up, and noob drifts toward the lens (~29% -> ~46% tall).
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, street, carModel, bigFace, roundTree } from './pc_kit.js';

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  street(scene, 14, { endZ: -80 });
  lights(scene, null, { sun: [-40, 90, 50], target: [0, 0, 0], area: 40, sunI: 3.0, hemiI: 1.3 });
  // r8, re-measured on the 5.93 s ref still: the lens is at the SUV's ROOF height (~4.4 studs), ~13 studs from its
  // flank and pitched up only ~8 degrees (horizon at 62% down). The SUV is broadside, nose out of frame left, roof
  // line at 60% and rear wheel at bottom right; the skyline sits low and far, so sky fills the upper half.
  // cool white: the warm sun turns neutral white paint cream (r10)
  const s = carModel('suv', '#eef3fa'); s.position.set(-1.6, 0, -1.0); s.rotation.y = -Math.PI / 2 + 0.12; scene.add(s);
  // r12: REAL jumps, not keyed floating (critic + Yami). Each leaps from the road behind the SUV, arcs over it and
  // comes DOWN toward the lens, landing on the road in front of the car just after the cut. Ballistic: launch point,
  // landing point, launch time, landing time, apex height. noob passes the frame's top-left at 5.93 and fills it by 6.27.
  const jump = (A, B, t0, t1, apex) => (t) => {
    const s = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))), T = t1 - t0, g = 8 * apex / (T * T), u = s * T;
    return new THREE.Vector3(A[0] + (B[0] - A[0]) * s, Math.max(0, g * u * (T - u) / 2), A[2] + (B[2] - A[2]) * s);
  };
  // apexes 10.5 / 12.5 (r13): noob stays in the top half and is whole in frame at 6.17, like Gneef's 4c
  const NOOB = jump([-5.2, 0, -16], [-2.4, 0, 9], 5.05, 6.55, 10.5), SPEEDY = jump([-1.2, 0, -21], [0.4, 0, 1], 4.95, 6.7, 12.5);
  // tall foreground tree ~10 studs out: trunk up the left edge, canopy only in the top-left corner (Gneef 4b), so
  // it frames the jumpers instead of covering them
  const tr = roundTree(0, 0, 1.0, 3); tr.position.set(-4.4, 6.0, 5.0); scene.add(tr);
  tr.children.forEach((o, i) => { if (i === 0) { o.scale.set(1.15, 2.1, 1.15); o.position.y = 7.35; } else o.position.y += 6.0; });
  const noob = bigFace(makeCharacter(CAST.noob)); scene.add(noob.root);
  const sp = bigFace(makeCharacter(CAST.speedy)); scene.add(sp.root);
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      const pn = NOOB(t), ps = SPEEDY(t);
      noob.root.position.copy(pn); noob.root.rotation.set(0.1, 0.1, 0.06 + (t - 5.4) * 0.1);
      act(noob, { seed: 6, base: 'armsUp', jump: [[0, 99]], emos: [[0, 'excited']] }, t);
      sp.root.position.copy(ps); sp.root.rotation.set(0.05, -0.4, -0.12);
      act(sp, { seed: 9, base: 'armsUp', jump: [[0, 99]], emos: [[0, 'excited']] }, t);
      cameraKeys(camera, [
        [5.45, [-1.0, 4.4, 15.0], [-0.6, 8.7, -8.5], 64, { tmove: [0, 0.6, 0] }],
      ], t, { shake: 0.07, seed: 11 });
    },
  };
}
