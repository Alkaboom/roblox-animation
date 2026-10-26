// r23: hairlab4 with the r19-r22 low-poly hair ('lp:'), for before/after boards at identical angles
import { build as b } from './hairlab4.js';
export async function build(a) { globalThis.HAIRPRE = 'lp:'; return b(a); }
