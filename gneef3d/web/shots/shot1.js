// Gneef 10s clip, shot 1 (0.00-1.30 s) "in this world some people": FroggyFan22 leaps from right under the lens and
// sails away down the city street (huge -> small), landing far off; noob2009 and SpeedyBlox hop about behind.
// Measured on 30 fps grabs of the real short: the first frame is a tilted extreme close-up, the camera then holds.
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { act, loadEnv } from '../acting.js';
import { CAST } from '../cast.js';
import { CAPTIONS, LOOK, cameraKeys, street, bigFace, openHood, streetSign, hotdogStandLite, umbrella, hydrant } from './pc_kit.js';

export const FROGGY = { ...CAST.froggy, skin: '#a8db8c', hair: 'short', hairColor: '#f1f1ef' };

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  street(scene, 11);
  // r8: sun high and from behind the lens, along the street: the road is sunlit with short shadows straight under
  // the jumpers (Gneef 1b), instead of a tower's shadow covering the whole road
  lights(scene, null, { sun: [-8, 120, 45], target: [0, 0, -20], area: 45, sunI: 3.0, hemiI: 1.3 });
  const frog = openHood(bigFace(makeCharacter(FROGGY))); scene.add(frog.root);
  const noob = bigFace(makeCharacter(CAST.noob)); scene.add(noob.root);
  const speedy = bigFace(makeCharacter(CAST.speedy)); scene.add(speedy.root);
  const hop = (t, t0, per, h) => { const s = ((t - t0) % per + per) % per / per; return 4 * h * s * (1 - s); };
  // Real short (6 fps sheet 0.17-1.17 s): he sails up and away from the lens, then hangs HIGH over the road, ~22 studs
  // out, feet ~6 studs up, about a fifth of the frame tall and a touch right of centre, bobbing with arms up; his
  // shadow lies on the road far below. noob2009 (~46 studs) and SpeedyBlox (~39 studs) hop to the right of him.
  // Gneef's lens sits out on the road looking slightly left of the street axis, so the left kerb clutter
  // (MAIN ST sign, hot-dog cart, umbrella) fills the left edge of frame: place a set of it where this camera sees it.
  for (const o of [streetSign(-13, -24), hotdogStandLite(-15.5, -28.5), umbrella(-15, -34, '#d8322a', '#ffffff'), hydrant(-13.6, -19)]) { o.position.y = 0.5; scene.add(o); }
  // r11: ONE real jump, not a hover (Yami: characters "flying all over" with nowhere to land). Launched by the lens,
  // he sails away fast, peaks (~6 studs, feet) at ~0.55 s and comes down to land on the road at ~1.38 s
  // (Gneef's 6 fps grabs: high 0.5-0.67, lower by 1.0-1.17). Gravity -17.4 studs/s^2 fits those times.
  const P0 = new THREE.Vector3(-6.5, 0, -3), L = new THREE.Vector3(-5.0, 0, -25), T0 = 0.12, TL = 1.38, TA = 0.55, YA = 6.0;
  const G = -2 * YA / Math.pow(TL - TA, 2);
  return {
    ...LOOK,
    captions: CAPTIONS,
    update(t) {
      const p = new THREE.Vector3();
      if (t < T0) p.set(-2.2, 3.4, 3.5); // first frame: tilted extreme close-up
      else {
        const s = Math.min(1, (t - T0) / (TL - T0));
        p.lerpVectors(P0, L, 1 - Math.pow(1 - s, 2.5));
        p.y = Math.max(0, YA + 0.5 * G * Math.pow(Math.min(t, TL) - TA, 2));
      }
      const air = t < TL;
      frog.root.position.copy(p);
      frog.root.rotation.set(air ? 0.08 : 0, 0.15, air ? 0.06 : 0); // keeps facing the lens while sailing backwards
      act(frog, { seed: 4, base: air ? 'armsUp' : 'idle', emos: [[0, 'excited']], jump: [[0, TL]] }, t);
      frog.setFace('excited', 2); // big open grin (Gneef 1a)
      // the two behind hop on the spot and land on the road each time (feet at y = 0, not floating)
      noob.root.position.set(-3.9, hop(t, 0.1, 0.62, 2.4), -42 + t * 1.2);
      act(noob, { seed: 6, base: 'armsUp', jump: [[0, 9]], emos: [[0, 'happy']] }, t);
      speedy.root.position.set(0.8, hop(t, 0.35, 0.7, 2.8), -34.7 + t * 1.0);
      act(speedy, { seed: 9, base: 'armsUp', jump: [[0, 9]], emos: [[0, 'excited']] }, t);
      cameraKeys(camera, [
        [0.0, [-3.2, 6.8, 8.6], [-2.0, 7.4, 3.0], 66, { roll: -0.35 }],
        // from the left kerb looking down the street: sign, cart, umbrellas and palms fill the left third (Gneef 1b)
        [0.12, [-4.0, 5.2, 4.0], [-7.0, 5.0, -30], 60, { move: [0.2, 0, -0.3] }],
      ], t, { shake: 0.05, seed: 3 });
    },
  };
}
