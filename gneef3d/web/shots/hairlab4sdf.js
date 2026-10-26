// r28: hairlab4 angles with the sculpted SDF hair
import { build as b } from './hairlab4.js';
export async function build(a) { globalThis.HAIRPRE = 'sdf:'; return b(a); }
