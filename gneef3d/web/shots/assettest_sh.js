// r29: assettest (turn, nod, walk) with the hero's default hair
import { build as b } from './assettest.js';
export async function build(a) { globalThis.TESTHAIR = 'sh:hero'; return b(a); }
