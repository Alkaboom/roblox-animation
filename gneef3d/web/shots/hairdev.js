// Hair turnaround for look-dev: the hero's head at 0 / 35 / 90 / 180 degrees under the shot lighting.
// Top row = the cast hero as-is (A). Bottom row = a variant to compare (B, set VARIANT below).
// Render wide: node pc_render/gneef_driver.mjs hairdev out_%d.jpg --still 0 --w 1600 --h 900
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act } from '../acting.js';
import { CAST } from '../cast.js';
import { LOOK, cameraKeys } from './pc_kit.js';

const VARIANT = { ...CAST.hero, hair: 'sweptPart' }; // B (r11): small step toward Gneef's side part

export async function build({ scene, camera }) {
  lights(scene, null, { sun: [-50, 80, 60], target: [0, 4, 0], area: 20 });
  const row = (spec, y, angles) => angles.map((a, i) => {
    const c = makeCharacter({ ...spec, tag: null }); c.root.position.set((i - (angles.length - 1) / 2) * 2.6, y, 0); c.root.rotation.y = a; scene.add(c.root); return c;
  });
  // two rows of HEADS only: bodies hidden so row A never covers row B
  const A = row(CAST.hero, 0, [0, 0.6, 1.57, 3.14]);
  const B = row(VARIANT, -2.6, [0, 0.6, 1.57, 3.14]);
  for (const c of [...A, ...B]) { c.root.traverse((o) => { if (o.isMesh) o.visible = false; }); c.head.traverse((o) => { if (o.isMesh) o.visible = true; }); }
  return {
    ...LOOK, noSky: false,
    update(t) {
      for (const c of [...A, ...B]) act(c, { seed: 2, emos: [[0, 'neutral']] }, 0);
      cameraKeys(camera, [[0, [0, 3.6, 12.5], [0, 3.35, 0], 26]], t, { shake: 0 });
    },
  };
}
