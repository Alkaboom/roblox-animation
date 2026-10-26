// r24 face board: one hero head per still (t = index into PAIRS), front-on, plaza light, for tools\face_board.py
// (Gneef's catalogue crop | ours). PAIRS: [catalogue name, our EMO name, mouth state, skin, hair, hair colour].
import * as THREE from 'three';
import { makeCharacter } from '../character.js';
import { lights } from '../world.js';
import { loadEnv } from '../acting.js';
import { CAST, SKIN } from '../cast.js';

export const PAIRS = [
  ['shock', 'gape', 0], ['squeeze', 'squeezeM', 0], ['smug', 'smug', 0], ['scream', 'terror', 0], ['o', 'confused', 1], ['o_red', 'confused', 1],
  ['tired', 'squeezeM', 0], ['frown', 'frownBig', 0, SKIN.peach, 'sh:messy', '#161414'], ['oldman_o', 'Obig', 0, SKIN.pale, 'sh:old', '#e2e2e6'],
  ['cry', 'cry', 0], ['squint_sad', 'squeezeM', 0], ['O_big', 'Obig', 0], ['pout', 'pout', 0], ['grumpy', 'frownBig', 0], ['worried', 'worried', 0],
  ['annoyed', 'annoyed', 0], ['mom_shock', 'shock', 0, SKIN.peach, 'sh:long', '#b8341a'], ['angry_cry', 'fury', 0], ['blank', 'pout', 0], ['gasp', 'Obig', 0],
  ['fury', 'fury', 0], ['terror', 'terror', 0], ['beam', 'beam', 0], ['sweat_fear', 'sweatFear', 0, SKIN.brown, 'sh:short', '#1c1410'],
  ['nervous', 'sad', 0, SKIN.light, 'sh:short', '#111'], ['sad_old', 'frownPlain', 0, SKIN.pale, 'sh:old+beard', '#e2e2e6'], ['blush', 'happy', 0], ['aghast', 'gape', 0],
];

export async function build({ scene, camera }) {
  await loadEnv('gneef');
  lights(scene, null, { sun: [-30, 60, 70], target: [0, 0, 0], area: 20 });
  const heads = PAIRS.map(([, emo, open, skin, hair, hc], i) => {
    const ch = makeCharacter({ ...CAST.hero, skin: skin || SKIN.peach, hair: hair || CAST.hero.hair, hairColor: hc || CAST.hero.hairColor, tag: null, ring: false });
    const h = ch.head; h.parent.remove(h); h.position.set(i * 10, 0, 0); h.visible = false; scene.add(h); ch.setFace(emo, open, false, 0); return h;
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(600, 100), new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 1 })); back.position.set(140, 0, -6); scene.add(back);
  return {
    sky: ['#1356c9', '#3f8cea', '#b8daf6'],
    update(t) {
      const k = Math.round(t); heads.forEach((h, i) => { h.visible = i === k; });
      camera.position.set(k * 10, 0.05, 4.4); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(k * 10, -0.05, 0);
    },
  };
}
