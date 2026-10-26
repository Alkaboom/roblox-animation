// r26: current procedural hair vs the imported picks, same head turntable as assetlab.js (t = 4 * index + turn)
import { build as b, LIST } from './assetlab.js';
export async function build(a) {
  LIST.length = 0;
  LIST.push(['sh:old', '#e2e2e6', '#f0d9c4'], ['asset:hair_old_puffy', '#e2e2e6', '#f0d9c4'], ['sh:long', '#6b3a1e', '#f3c49b'], ['asset:hair_long_sloyd', '#6b3a1e', '#f3c49b']);
  return b(a);
}
