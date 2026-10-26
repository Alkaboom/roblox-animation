// Recurring cast, dressed like the avatars in Gneef's city videos.
// r18: peach '#f08a48' -> '#f7a064' and hero hair '#ff7418' -> '#ff6410' (Gneef knocker f0068: skin ~#fe965d, hair ~#fe5800-#fe6a00; ours read as one orange)
export const SKIN = { peach: '#f7a064', light: '#f3c49b', noob: '#f5cd30', tan: '#d39a6a', brown: '#8a5a3c', pale: '#f0d9c4' };

export const CAST = {
  hero: {
    // r9 ribbon-lock hair (Yami: "the previous was a lot better"), ~7% slimmer with a lower crown (r10), and the r11
    // small step toward Gneef's side part ('sweptPart': fringe swept from a part at the upper right, thinner locks)
    // r14 'plates:hero' (hairplates.js) -> r16 'mop:hero' (hairmop.js: ~45 layered flat plates, see STYLE.md "Hair")
    name: 'hero', skin: SKIN.peach, hair: 'sh:hero', hairColor: '#ff6410', // r23 shell hair (hairshell.js); fallbacks 'lp:hero' (r19-r22), 'mop:hero' (r18)
    ring: true,
    torso: { color: '#eee7d8', pattern: 'knit', hem: '#e4dac6' },
    arm: { color: '#eee7d8', pattern: 'knit', hand: SKIN.peach, handFrom: 0.8 },
    leg: { color: '#6a3f22', shoe: '#c78f7e', sole: '#3a2a22' },
  },
  froggy: {
    name: 'froggy', tag: 'FroggyFan22', skin: SKIN.light, hat: 'frog',
    torso: { color: '#f4f4f0', pattern: 'stripes', color2: '#1f6b34', n: 8 },
    arm: { color: '#f4f4f0', pattern: 'stripes', color2: '#1f6b34', n: 8, hand: SKIN.light, handFrom: 0.9 },
    leg: { color: '#2f8a3c', shoe: '#1f5a28' },
  },
  noob: {
    name: 'noob', tag: 'noob2009', skin: SKIN.noob,
    torso: { color: '#1f6fd0' }, arm: { color: SKIN.noob, noise: 0.03 }, leg: { color: '#8bc540', noise: 0.03 },
  },
  // r12 (critic + Gneef 3a/4a): green beanie with a blue band, green shirt with WHITE sleeves, blue trousers
  speedy: {
    name: 'speedy', tag: 'SpeedyBlox', skin: SKIN.light, hat: 'beanie', hatColor: '#4cae3a', hatBand: '#2456c8',
    torso: { color: '#3bb54a', zip: '#2a8a36' }, arm: { color: '#f1ede4', hand: SKIN.light, handFrom: 0.88 }, leg: { color: '#1d3f8f', shoe: '#ffffff' },
  },
  // r12 (Gneef 5a): red-skinned with a black cap, grey/white shirt, dark trousers, evil grin
  goblin: {
    name: 'goblin', tag: 'LootGoblin', skin: '#d7262a', hat: 'cap', hatColor: '#161618',
    torso: { color: '#d9d9d6', pockets: true }, arm: { color: '#d9d9d6', hand: '#d7262a', handFrom: 0.88 }, leg: { color: '#25262b', shoe: '#111' },
  },
  cop: {
    name: 'cop', tag: 'Officer_Dan', skin: SKIN.light, hair: 'sh:short', hairColor: '#2a1a12', /* r23; r19 'lp:short', r18 'mop:short' */ hat: 'police', stache: true,
    torso: { color: '#1f3c8a', buttons: true, badge: '#e8c656', belt: '#16161a', strap: '#6a3a1e' }, arm: { color: '#1f3c8a', hand: SKIN.light, handFrom: 0.88 },
    leg: { color: '#1a2c66', shoe: '#0d0d10' },
  },
  npcWhite: {
    name: 'npc1', skin: SKIN.light, hair: 'sh:messy', hairColor: '#221d1d', /* r23; r19 'lp:messy'; r20: not pure black */ /* r19; r18 'mop:messy' */ // r16 (was 'slick' ribbons); near-black like Gneef's Theo
    torso: { color: '#efefef', collar: '#dcdcdc' }, arm: { color: '#efefef', hand: SKIN.light, handFrom: 0.88 }, leg: { color: '#202024', shoe: '#0d0d0d' },
  },
  girl: {
    name: 'girl', female: true, lip: '#c2414f', skin: SKIN.light, hair: 'sh:buns', hairColor: '#d6461f', /* r23; r19 'lp:buns' */
    torso: { color: '#f2a7c3', vneck: '#ffffff' }, arm: { color: SKIN.light, noise: 0.02 }, leg: { color: '#4a6fd0', shoe: '#ffffff' },
  },
};
